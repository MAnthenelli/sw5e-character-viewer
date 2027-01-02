"use strict";
// Unified Open-Primitive Effect Engine — see docs/effect-primitives.md
let _inEvaluateMinAbility = false;
function _resolveScoresForWhen(profile, session, ctx = {}) {
 if (!ctx?.collectedEffects && !_inEvaluateMinAbility) {
 _inEvaluateMinAbility = true;
 try {
 return effectiveScores(profile, session) || {};
 } finally {
 _inEvaluateMinAbility = false;
 }
 }
 return computeEffectiveScores(profile, session, {
 collectedEffects: Array.isArray(ctx?.collectedEffects) ? ctx.collectedEffects : []
 }) || {};
 return profile?.baseScores || profile?.scores || {};
}
function _normToolProfKey(name) {
 let s = String(name || "").replace(/\s*\(Expertise\)\s*$/i, "").trim();
 if (!s) return "";
 s = s.replace(/[’']/g, "'").replace(/\bkits\b/gi, "kit").replace(/\bartificer'?s tools\b/gi, "Artificer's implements");
 return normalizeName(s);
}
function _hasToolProficiencyForWhen(toolName, profile, session, ctx = {}) {
 const want = _normToolProfKey(toolName);
 if (!want) return false;
 const checkList = list => {
 for (const raw of (list || [])) {
 if (!raw) continue;
 const k = _normToolProfKey(raw);
 if (k === want) return true;
 if (/[;,]/.test(String(raw))) {
 for (const part of String(raw).split(/[;,]/)) {
 if (_normToolProfKey(part) === want) return true;
 }
 }
 }
 return false;
 };
 if (Array.isArray(ctx?.collectedEffects)) {
 for (const e of ctx.collectedEffects) {
 if (e && e.type === "proficiency" && (e.kind === "tool" || e.kind === "skillOrTool") && e.target) {
 if (_normToolProfKey(e.target) === want) return true;
 }
 }
 }
 const clsEntries = typeof characterClasses === "function" ? characterClasses(profile, session) : [];
 for (const cEntry of clsEntries) {
 const cRec = cEntry?.record;
 if (!cRec) continue;
 if (cEntry.isStarting) {
 const clsTools = Array.isArray(cRec.toolProficiencies) ? cRec.toolProficiencies
 : (Array.isArray(cRec.toolProficienciesList) ? cRec.toolProficienciesList : (cRec.toolProficiencies ? [cRec.toolProficiencies] : []));
 const concreteClsTools = clsTools.filter(t => !isRawProficiencyPlaceholder(t));
 if (checkList(concreteClsTools)) return true;
 if (session?.startingClassToolChoice && checkList([session.startingClassToolChoice])) return true;
 } else {
 if (checkList(cRec.multiclassProficiencies)) return true;
 const mcMap = session?.multiclassProficiencyChoices || {};
 const mcKey = Object.keys(mcMap).find(k => normalizeName(k) === normalizeName(cRec.name));
 if (mcKey && Array.isArray(mcMap[mcKey]?.tools) && checkList(mcMap[mcKey].tools)) return true;
 }
 }
 const bg = backgroundRecord(profile?.background);
 if (bg) {
 const bgChoices = session?.backgroundChoices || {};
 for (const picks of Object.values(bgChoices)) {
 if (Array.isArray(picks) && checkList(picks)) return true;
 }
 if (bg.toolProficiencies && checkList([bg.toolProficiencies])) return true;
 }
 if (checkList(profile?.customProficiencies)) return true;
 for (const feat of (session?.feats || [])) {
 if (!feat) continue;
 const picks = Array.isArray(feat.multiChoice) && feat.multiChoice.length ? feat.multiChoice : (feat.choice ? [feat.choice] : []);
 if (checkList(picks)) return true;
 }
 for (const picks of Object.values(session?.classOptionChoices || {})) {
 if (Array.isArray(picks) && checkList(picks)) return true;
 }
 for (const picks of Object.values(session?.speciesTraitChoices || {})) {
 if (Array.isArray(picks) && checkList(picks)) return true;
 }
 return false;
}
function _matchesActiveEffectTarget(actualScope, requiredTarget) {
 if (!requiredTarget) return true;
 const actual = actualScope || "self";
 if (actual === requiredTarget) return true;
 if (actual === "selfAndAllies" && (requiredTarget === "self" || requiredTarget === "allies")) return true;
 return false;
}
const VALID_CA_TARGET_MODES = Object.freeze(["hostile", "ally", "self", "object", "area"]);
const BASE_CA_TARGET_MODES = Object.freeze(["hostile", "ally", "self"]);
const CA_TARGET_MODE_LABELS = Object.freeze({
 hostile: "Hostile",
 ally: "Ally",
 self: "Self",
 object: "Object",
 area: "Area"
});
function normalizeCriticalAnalysisTargetMode(mode, fallback = "hostile") {
 const m = String(mode || "").trim().toLowerCase();
 if (VALID_CA_TARGET_MODES.includes(m)) return m;
 return fallback;
}
function getActiveCriticalAnalysisEffect(session) {
 const effs = Array.isArray(session?.effects) ? session.effects : [];
 return effs.find(e => e && normalizeName(e.name) === "critical analysis") || null;
}
function getActiveCriticalAnalysisTargetMode(session) {
 const eff = getActiveCriticalAnalysisEffect(session);
 if (!eff) return "";
 return normalizeCriticalAnalysisTargetMode(eff.targetMode, "hostile");
}
function resolveCriticalAnalysisTargetModes(profile, session) {
 const modeSet = new Set(BASE_CA_TARGET_MODES);
 if (profile) {
 const defEff = resolveDefenseEffects(profile, session);
 for (const ct of (defEff?.combatTraits || [])) {
 if (!ct || ct.kind !== "criticalAnalysisTargetModes") continue;
 const rawModes = Array.isArray(ct.modes) ? ct.modes : (ct.mode ? [ct.mode] : []);
 for (const rm of rawModes) {
 const norm = normalizeCriticalAnalysisTargetMode(rm, "");
 if (norm) modeSet.add(norm);
 }
 }
 }
 return VALID_CA_TARGET_MODES.filter(m => modeSet.has(m));
}
function resolveAuraRadiusFeet(profile, session, auraName, baseFeet = 0) {
 let maxFeet = Number.isFinite(Number(baseFeet)) ? Number(baseFeet) : 0;
 const normTarget = normalizeName(auraName || "");
 if (!profile || !normTarget) return maxFeet;
 const all = collectCharacterEffects(profile, session) || [];
 for (const ef of all) {
 if (!ef || ef.type !== "combatTrait" || ef.kind !== "auraRadiusOverride") continue;
 if (normalizeName(ef.targetAura || "") !== normTarget) continue;
 const val = Number(ef.value);
 if (Number.isFinite(val) && val > maxFeet) maxFeet = val;
 }
 return maxFeet;
}
function resolveCriticalAnalysisContextSummary(profile, session = null, caMode = "") {
 const mode = caMode
 ? normalizeCriticalAnalysisTargetMode(caMode, "")
 : getActiveCriticalAnalysisTargetMode(session);
 const modeLabel = CA_TARGET_MODE_LABELS[mode] || "";
 if (!profile || !mode) {
 return { mode: mode || "", modeLabel, caAbility: "Intelligence", caMod: 0, rangeFeet: 60, baselineText: "", items: [], summaryText: "" };
 }
 const baseEffs = Array.isArray(session?.effects) ? session.effects : [];
 const otherEffs = baseEffs.filter(e => !(e && normalizeName(e.name) === "critical analysis"));
 const existingCa = baseEffs.find(e => e && normalizeName(e.name) === "critical analysis") || null;
 const evalSession = Object.assign({}, session || {}, {
 effects: [...otherEffs, Object.assign({}, existingCa || {}, { name: "Critical Analysis", targetMode: mode })]
 });
 const caAbility = scholarCriticalAnalysisAbility(profile, evalSession);
 const scores = effectiveScores(profile, evalSession);
 const caMod = Math.floor(((Number(scores[caAbility]) || 10) - 10) / 2);
 const caModSigned = caMod >= 0 ? `+${caMod}` : String(caMod);
 const all = collectCharacterEffects(profile, evalSession) || [];
 let rangeFeet = 60;
 for (const ef of all) {
 if (ef && ef.type === "combatTrait" && ef.kind === "criticalAnalysisRange" && Number(ef.value) > rangeFeet) {
 rangeFeet = Number(ef.value);
 }
 }
 let baselineText = "";
 if (mode === "hostile") {
 baselineText = `Use ${caAbility} (${caModSigned}) for finesse & blaster weapon attack and damage rolls against target`;
 } else if (mode === "ally") {
 baselineText = `Target may end Critical Analysis (no action) to add ${caModSigned} (${caAbility}) to 1 attack, check, or save (once per Short Rest)`;
 } else if (mode === "self") {
 baselineText = "You are the target of your Critical Analysis";
 } else if (mode === "object") {
 baselineText = "Analyzing an object";
 } else if (mode === "area") {
 baselineText = "Analyzing an area";
 }
 const interp = (txt, ef) => {
 const raw = String(txt || "").trim();
 if (!raw) return "";
 return interpolateRuleTokens(raw, profile, evalSession, _effectInterpOpts(ef));
 };
 const items = [];
 const seenTitles = new Set();
 for (const ef of all) {
 if (!ef || !ef.when || ef.when.caTargetMode === undefined) continue;
 const title = String(ef.title || ef.name || ef.label || ef.source?.name || "").trim();
 if (!title) continue;
 const titleKey = normalizeName(title);
 if (seenTitles.has(titleKey)) continue;
 let text = "";
 if (ef.type === "contextualNote") {
 text = interp(ef.text || ef.note || "", ef);
 } else if (ef.type === "acBonus") {
 const val = ef.formula
 ? evaluateAcBonusFormula(ef.formula, profile, evalSession)?.value
 : ef.value;
 if (ef.note) {
 text = interp(ef.note, ef);
 } else if (Number.isFinite(Number(val))) {
 text = `+${Number(val)} AC`;
 }
 if (ef.auraRadius && text) {
 const mFt = String(ef.auraRadius).match(/(\d+)/);
 const baseFt = mFt ? Number(mFt[1]) : 0;
 const resolvedFt = baseFt > 0 ? resolveAuraRadiusFeet(profile, evalSession, ef.auraRadiusTarget || title, baseFt) : 0;
 if (resolvedFt > baseFt) {
 text = text.replace(new RegExp(`\\b${baseFt}\\s*(?:ft\\.?|feet)`, "gi"), `${resolvedFt} ft.`);
 }
 }
 } else if (ef.type === "saveMod") {
 text = interp(ef.note || ef.condition || "", ef);
 if (!text && ef.mode === "abilityAdd") {
 const ab = ef.ability === "$caAbility" ? caAbility : (ef.ability || caAbility);
 const abList = Array.isArray(ef.abilities) ? ef.abilities.join("/") : (ef.abilities || "all");
 text = `Add ${ab} modifier (${caModSigned}) to ${abList} saving throws`;
 }
 } else if (ef.type === "actionGrant") {
 text = interp(ef.summary || ef.note || "", ef);
 } else if (ef.type === "attackDamageMod" || ef.type === "combatTrait" || ef.type === "weaponRule" || ef.type === "castingModifier" || ef.type === "skillAbilityOverride" || ef.type === "passiveRetaliation" || ef.type === "crossFeatureTrigger") {
 text = interp(ef.note || ef.summary || ef.condition || "", ef);
 } else if (ef.type === "conditionalCheckMod") {
 text = interp(ef.condition || ef.note || "", ef);
 }
 if (!text) continue;
 seenTitles.add(titleKey);
 items.push({
 title,
 text,
 type: ef.type,
 sourceKind: ef.source?.kind || ""
 });
 }
 const parts = [];
 if (baselineText) parts.push(baselineText);
 for (const it of items) {
 parts.push(`${it.title}: ${it.text}`);
 }
 return {
 mode,
 modeLabel,
 caAbility,
 caMod,
 rangeFeet,
 baselineText,
 items,
 summaryText: parts.join(" • ")
 };
}
let _inNoZeroHpCheck = false;
function evaluateEffectWhen(when, profile, session, ctx = {}) {
 if (!when || typeof when !== "object") return true;
 const totalLvl = Number(profile?.level || 1);
 const gateLvl = ctx.classLevel !== undefined ? Number(ctx.classLevel) : totalLvl;
 if (when.minLevel !== undefined && gateLvl < when.minLevel) return false;
 if (when.maxLevel !== undefined && gateLvl > when.maxLevel) return false;
 if (when.totalMinLevel !== undefined && totalLvl < when.totalMinLevel) return false;
 if (when.className) {
 const hasMatch = hasClass(profile, when.className);
 if (!hasMatch) return false;
 }
 if (when.minClassLevel !== undefined) {
 const targetCls = when.className || ctx.className || "";
 const clsLvl = targetCls
 ? classLevelOf(profile, targetCls)
 : (ctx.classLevel !== undefined ? Number(ctx.classLevel) : totalLvl);
 if (clsLvl < when.minClassLevel) return false;
 }
 if (when.activeEffect) {
 const canonOf = n => (lightsaberFormRule(n)?.name) || n;
 const required = Array.isArray(when.activeEffect) ? when.activeEffect : [when.activeEffect];
 const effs = session?.effects || [];
 for (const reqName of required) {
 const target = normalizeName(canonOf(reqName));
 const active = effs.some(e =>
 normalizeName(canonOf(e.name)) === target &&
 _matchesActiveEffectTarget(e.targetScope, when.activeEffectTarget)
 );
 if (!active) return false;
 }
 }
 if (when.activeEffectTarget && !when.activeEffect && ctx?.activeEffectTarget) {
 if (!_matchesActiveEffectTarget(ctx.activeEffectTarget, when.activeEffectTarget)) return false;
 }
 if (when.caTargetMode) {
 const reqModes = (Array.isArray(when.caTargetMode) ? when.caTargetMode : [when.caTargetMode])
 .map(m => normalizeCriticalAnalysisTargetMode(m, ""))
 .filter(Boolean);
 if (reqModes.length) {
 const activeMode = ctx?.caTargetMode !== undefined
 ? normalizeCriticalAnalysisTargetMode(ctx.caTargetMode, "")
 : getActiveCriticalAnalysisTargetMode(session);
 if (!activeMode || !reqModes.includes(activeMode)) return false;
 }
 }
 if (when.notActiveEffect) {
 const canonOf = n => (lightsaberFormRule(n)?.name) || n;
 const target = normalizeName(canonOf(when.notActiveEffect));
 const active = (session?.effects || []).some(e => normalizeName(canonOf(e.name)) === target);
 if (active) return false;
 }
 if (when.noShield === true && session) {
 const hasUnanchored = Boolean(equippedUnanchoredShield(session));
 if (hasUnanchored) return false;
 }
 if (when.monkMartialArts === true) {
 const isMonkCls = hasClass(profile, "Monk");
 if (!isMonkCls) return false;
 if (session) {
 const hasSh = Boolean(equippedUnanchoredShield(session));
 if (hasSh) return false;
 const eqArm = equippedRule(session, "armor");
 if (eqArm) {
 const allowedTiers = new Set();
 let hasAllowed = false;
 const scanAllowed = effs => {
 for (const ef of (effs || [])) {
 if (ef?.type === "combatTrait" && ef.kind === "monkArmorAllowed") {
 hasAllowed = true;
 for (const tr of (ef.armorTiers || ["Light", "Medium"])) allowedTiers.add(tr);
 }
 }
 };
 scanAllowed(ctx?.collectedEffects);
 for (const optName of (session.classOptions || [])) {
 scanAllowed(classOptionRule(optName)?.effects);
 }
 const clsList = typeof characterClasses === "function" ? characterClasses(profile, session) : [];
 for (const c of clsList) {
 const aName = c.archetype || session.approaches?.[c.name] || "";
 if (aName) scanAllowed(archetypeRecord(aName, c.name)?.effects);
 }
 if (!hasAllowed || !allowedTiers.has(eqArm.armor)) return false;
 }
 }
 }
 if (when.noArmor === true && session) {
 const hasArmor = (session.equipped || []).some(eq =>
 eq.equipped &&
 equipmentGroup(itemRule(eq.name, eq)) === "armor"
 );
 if (hasArmor) return false;
 }
 if (when.noHeavyArmor === true && session) {
 const hasHeavy = (session.equipped || []).some(eq => {
 if (!eq || !eq.equipped) return false;
 const r = itemRule(eq.name, eq);
 return r && equipmentGroup(r) === "armor" && r.armor === "Heavy";
 });
 if (hasHeavy) return false;
 }
 if (when.noMediumOrHeavyArmor === true && session) {
 const hasMedHeavy = (session.equipped || []).some(eq => {
 if (!eq || !eq.equipped) return false;
 const r = itemRule(eq.name, eq);
 return r && equipmentGroup(r) === "armor" && (r.armor === "Medium" || r.armor === "Heavy");
 });
 if (hasMedHeavy) return false;
 }
 if (when.noMediumOrHeavyShield === true && session) {
 const hasMedHeavyShield = (session.equipped || []).some(eq => {
 if (!eq || !eq.equipped || eq.anchored) return false;
 const r = itemRule(eq.name, eq);
 if (!r || equipmentGroup(r) !== "shield") return false;
 const tier = shieldTierOf(r);
 return tier === "Medium" || tier === "Heavy";
 });
 if (hasMedHeavyShield) return false;
 }
 if (when.state) {
 const _isRaging = Boolean(session?.rage);
 const _isFrenzied = Boolean(session?.rage?.frenzy);
 const _isSubHigh = Boolean(Array.isArray(session?.consumableEffects) && session.consumableEffects.some(ce => ce?.substance?.phase === "high"));
 const _hasTempHp = (Number(session?.temp) || 0) > 0;
 if (when.state === "raging" && !_isRaging) return false;
 if (when.state === "frenzied" && !_isFrenzied) return false;
 if (when.state === "concentrating" && !session?.concentration) return false;
 if (when.state === "concentratingForce") {
 if (!session?.concentration) return false;
 if (typeof powerRule === "function") {
 const concPwr = powerRule(session.concentration);
 if (concPwr && concPwr.type === "Tech") return false;
 }
 }
 if (when.state === "hasTempHp" && !_hasTempHp) return false;
 if (when.state === "substanceHigh" && !_isSubHigh) return false;
 if (when.state === "ragingOrSubstanceHigh" && !(_isRaging || _isSubHigh)) return false;
 if (when.state === "ragingXorSubstanceHigh" && !(_isRaging !== _isSubHigh)) return false;
 if (when.state === "ragingAndSubstanceHigh" && !(_isRaging && _isSubHigh)) return false;
 }
 if (when.forceAffinity && normalizeName(session?.forceAffinity) !== normalizeName(when.forceAffinity)) return false;
 if (Array.isArray(when.notConditions) && when.notConditions.length && session) {
 const ac = new Set((session.effects || []).map(e => normalizeName(e.name)));
 let hcp = ac.has("control pain");
 if(!hcp&&(Number(session.hp)===0||(Number(session.death?.failures)||0)>=3)&&profile&&!_inNoZeroHpCheck){if(_nzhM&&_nzhM.p===profile&&_nzhM.s===session)hcp=_nzhM.v;else{hcp=_cachedFor("nzh",profile,session,()=>{_inNoZeroHpCheck=true;try{return(resolveDefenseEffects(profile,session).combatTraits||[]).some(ct=>ct.kind==="noZeroHpUnconscious");}finally{_inNoZeroHpCheck=false;}});if(_collectEffectsDepth>0)_nzhM={p:profile,s:session,v:hcp};}}
 const uC = ac.has("unconscious") || (Number(session.hp) === 0 && !hcp);
 const dX = ac.has("dead") || (!ac.has("immune to exhaustion") && (Number(session.exhaustion) || 0) >= 6) || (!hcp && (Number(session.death?.failures) || 0) >= 3);
 const hI = ac.has("incapacitated") || ac.has("paralyzed") || ac.has("petrified") || ac.has("stunned") || uC || dX;
 for (const nc of when.notConditions) {
  const k = normalizeName(nc);
  if (ac.has(k)) return false;
  if ((k === "unconscious" || k === "prone") && uC) return false;
  if (k === "dead" && dX) return false;
  if (k === "incapacitated" && hI) return false;
  if ((k === "blinded" || k === "deafened") && (uC || dX)) return false;
 }
 }
 if (when.equipped === true && ctx.equipped === false) return false;
 if (when.carried === true && ctx.carried !== true) return false;
 if (when.proficientWithTool) {
 const targetTool = when.proficientWithTool === true ? (ctx.rule?.name || ctx.item?.name || "") : String(when.proficientWithTool);
 if (!_hasToolProficiencyForWhen(targetTool, profile, session, ctx)) return false;
 }
 if (when.minAbilityScore && typeof when.minAbilityScore === "object") {
 const sc = _resolveScoresForWhen(profile, session, ctx);
 for (const [ab, minVal] of Object.entries(when.minAbilityScore)) {
 if (!Number.isFinite(Number(minVal))) continue;
 if (Number(sc[ab] ?? 10) < Number(minVal)) return false;
 }
 }
 if (when.wieldingProficientWeaponGroup && session) {
 if (!wieldingProficientWeaponGroup(profile, session, when.wieldingProficientWeaponGroup, { noRecurse: true, collectedEffects: ctx.collectedEffects })) return false;
 }
 if (when.wieldingProficientWeapon === true) {
 if (!session || !wieldingProficientWeapon(profile, session, { noRecurse: true, collectedEffects: ctx.collectedEffects })) return false;
 }
 const choiceList = [];
 if (ctx.choice) choiceList.push(String(ctx.choice));
 if (Array.isArray(ctx.choices)) for (const ch of ctx.choices) if (ch) choiceList.push(String(ch));
 if (when.activeEffect && Array.isArray(session?.effects) && session.effects.length) {
 const canonOf = n => (lightsaberFormRule(n)?.name) || n;
 const required = Array.isArray(when.activeEffect) ? when.activeEffect : [when.activeEffect];
 for (const reqName of required) {
 const target = normalizeName(canonOf(reqName));
 const matchedEff = session.effects.find(e =>
 normalizeName(canonOf(e?.name)) === target &&
 _matchesActiveEffectTarget(e.targetScope, when.activeEffectTarget)
 );
 if (matchedEff?.choice) choiceList.push(String(matchedEff.choice));
 }
 }
 if (when.hasChoice === true && choiceList.length === 0) return false;
 if (when.choice) {
 const want = normalizeName(when.choice);
 if (!choiceList.some(c => normalizeName(c) === want)) return false;
 }
 if (when.choicePrefix) {
 const want = String(when.choicePrefix).toLowerCase();
 if (!choiceList.some(c => c.toLowerCase().startsWith(want))) return false;
 }
 const _tgt = ctx && typeof ctx.target === "object" && ctx.target ? ctx.target : null;
 if (when.selfHpHalfOrLess !== undefined) {
 let isSelfHalfOrLess = null;
 if (ctx && ctx.selfHpHalfOrLess !== undefined) {
 isSelfHalfOrLess = Boolean(ctx.selfHpHalfOrLess);
 } else if (session && Number.isFinite(Number(session.hp))) {
 const curHp = Number(session.hp);
 let maxHp = Number(ctx?.selfMaxHp);
 if (!Number.isFinite(maxHp) || maxHp <= 0) {
 const isReentrant = _collectEffectsDepth > 0 || Boolean(ctx && ctx.collectedEffects);
 if (!isReentrant && profile && profile.scores && !profile.isStatblock) {
 maxHp = Number(hitPointMaximum(profile, session));
 } else {
 const hasHpOv = profile?.hpOverride !== null && profile?.hpOverride !== undefined && Number.isFinite(Number(profile.hpOverride));
 let baseStatHp = hasHpOv
 ? Math.max(1, Number(profile.hpOverride))
 : Number(profile?.statblock?.hp?.average ?? profile?.maxHp ?? session?.maxHp);
 if ((!Number.isFinite(baseStatHp) || baseStatHp <= 0) && profile && !profile.isStatblock && Number.isFinite(Number(profile.hpDice))) {
 const conScore = Number(profile.scores?.Constitution ?? 10);
 const conMod = modifier(conScore);
 const lvl = Number(profile.level) || 1;
 const bonus = Number(profile.hpBonus) || 0;
 baseStatHp = Math.max(1, Number(profile.hpDice) + lvl * conMod + bonus);
 }
 if (Number.isFinite(baseStatHp) && baseStatHp > 0) {
 const manualHpMod = Number(session?.statModifiers?.hpMax) || 0;
 const adjusted = Math.max(1, baseStatHp + manualHpMod);
 const rawExh = Number(session?.conditions?.Exhaustion ?? session?.conditions?.exhaustion ?? 0) || 0;
 maxHp = rawExh >= 4 ? Math.max(1, Math.floor(adjusted / 2)) : adjusted;
 }
 }
 }
 if (Number.isFinite(maxHp) && maxHp > 0) {
 isSelfHalfOrLess = curHp <= Math.floor(maxHp / 2);
 }
 }
 if (when.selfHpHalfOrLess === true && isSelfHalfOrLess !== true) return false;
 if (when.selfHpHalfOrLess === false && isSelfHalfOrLess === true) return false;
 }
 if (when.targetHpBelowMax !== undefined) {
 let isBelowMax = null;
 if (ctx && ctx.targetHpBelowMax !== undefined) {
 isBelowMax = Boolean(ctx.targetHpBelowMax);
 } else if (_tgt && Number.isFinite(Number(_tgt.hp)) && Number.isFinite(Number(_tgt.maxHp)) && Number(_tgt.maxHp) > 0) {
 isBelowMax = Number(_tgt.hp) < Number(_tgt.maxHp);
 }
 if (when.targetHpBelowMax === true && isBelowMax !== true) return false;
 if (when.targetHpBelowMax === false && isBelowMax === true) return false;
 }
 if (when.targetHpHalfOrLess !== undefined) {
 let isTargetHalfOrLess = null;
 if (ctx && ctx.targetHpHalfOrLess !== undefined) {
 isTargetHalfOrLess = Boolean(ctx.targetHpHalfOrLess);
 } else if (_tgt && Number.isFinite(Number(_tgt.hp)) && Number.isFinite(Number(_tgt.maxHp)) && Number(_tgt.maxHp) > 0) {
 isTargetHalfOrLess = Number(_tgt.hp) <= Math.floor(Number(_tgt.maxHp) / 2);
 }
 if (when.targetHpHalfOrLess === true && isTargetHalfOrLess !== true) return false;
 if (when.targetHpHalfOrLess === false && isTargetHalfOrLess === true) return false;
 }
 if (when.targetConditions) {
 const reqConds = (Array.isArray(when.targetConditions) ? when.targetConditions : [when.targetConditions])
 .map(c => normalizeName(c)).filter(Boolean);
 if (reqConds.length) {
 const rawTgtConds = Array.isArray(ctx?.targetConditions)
 ? ctx.targetConditions
 : (Array.isArray(_tgt?.conditions) ? _tgt.conditions : []);
 const tgtCondSet = new Set(rawTgtConds.map(c => normalizeName(typeof c === "string" ? c : c?.name)).filter(Boolean));
 if (!reqConds.some(rc => tgtCondSet.has(rc))) return false;
 }
 }
 if (when.targetCreatureTypes) {
 const reqTypes = (Array.isArray(when.targetCreatureTypes) ? when.targetCreatureTypes : [when.targetCreatureTypes])
 .map(t => String(t || "").trim().toLowerCase()).filter(Boolean);
 if (reqTypes.length) {
 const rawTypes = [];
 if (Array.isArray(ctx?.targetCreatureTypes)) rawTypes.push(...ctx.targetCreatureTypes);
 else if (typeof ctx?.targetCreatureTypes === "string") rawTypes.push(ctx.targetCreatureTypes);
 if (Array.isArray(_tgt?.creatureTypes)) rawTypes.push(..._tgt.creatureTypes);
 if (typeof _tgt?.creatureType === "string") rawTypes.push(_tgt.creatureType);
 if (typeof _tgt?.type === "string") rawTypes.push(_tgt.type);
 const tgtTypes = rawTypes.map(t => String(t || "").trim().toLowerCase()).filter(Boolean);
 if (!tgtTypes.length || !reqTypes.some(rt => tgtTypes.some(tt => tt === rt || tt.includes(rt)))) return false;
 }
 }
 return true;
}
const _chTokC=new WeakMap();function _effHasChoiceToken(v){if(typeof v==="string")return v.includes("$choice");if(!v||typeof v!=="object")return false;let c=_chTokC.get(v);if(c===undefined){c=(Array.isArray(v)?v:Object.values(v)).some(_effHasChoiceToken);_chTokC.set(v,c);}return c;}
function _substituteChoice(val, choiceStr) {
 if (typeof val === "string") {
 if (!val.includes("$choice")) return val;
 if (choiceStr) return val.replace(/\$choice/g, choiceStr);
 return val.replace(/\s*\(\$choice\)/g, "").replace(/\$choice/g, "chosen");
 }
 if (Array.isArray(val)) return val.map(v => _substituteChoice(v, choiceStr));
 if (val && typeof val === "object") {
 const out = {};
 for (const [k, v] of Object.entries(val)) out[k] = _substituteChoice(v, choiceStr);
 return out;
 }
 return val;
}
const RUNTIME_ACTION_WHEN_KEYS = Object.freeze([
 "state",
 "activeEffect",
 "activeEffectTarget",
 "caTargetMode",
 "notActiveEffect",
 "notConditions",
 "noHeavyArmor",
 "noShield",
 "noArmor",
 "noMediumOrHeavyArmor",
 "noMediumOrHeavyShield",
 "monkMartialArts"
]);
const _RUNTIME_ACTION_WHEN_SET = new Set(RUNTIME_ACTION_WHEN_KEYS);
let _unavailableActionGrantSink = null;
let _deferredMinAbilitySink = null;
let _activeEvalCtx = null;
let _collectEffectsDepth = 0;
let _nzhM=null;
function _hasRuntimeActionWhenKeys(when) {
 if (!when || typeof when !== "object") return false;
 for (const k of RUNTIME_ACTION_WHEN_KEYS) {
 if (when[k] !== undefined) return true;
 }
 return false;
}
function _stripRuntimeActionWhenKeys(when) {
 if (!when || typeof when !== "object") return null;
 const out = {};
 let hasAny = false;
 for (const [k, v] of Object.entries(when)) {
 if (_RUNTIME_ACTION_WHEN_SET.has(k)) continue;
 out[k] = v;
 hasAny = true;
 }
 return hasAny ? out : null;
}
function _pushEffects(out, effects, source, profile, session, ctx = {}) {
 if (!Array.isArray(effects) || !effects.length) return;
 const choiceList = [];
 if (ctx.choice) choiceList.push(String(ctx.choice));
 if (Array.isArray(ctx.choices)) for (const ch of ctx.choices) if (ch) choiceList.push(String(ch));
 for (const eff of effects) {
 if (!eff || !eff.type) continue;
 let targetOut = out;
 let runtimeGateUnmet = false;
 if (eff.when) {
 const baseCtx = _activeEvalCtx ? { ..._activeEvalCtx, ...ctx } : ctx;
 const evalCtx = baseCtx.collectedEffects ? baseCtx : { ...baseCtx, collectedEffects: out };
 if (!evaluateEffectWhen(eff.when, profile, session, evalCtx)) {
 if (_deferredMinAbilitySink && eff.when?.minAbilityScore) {
 _deferredMinAbilitySink.push({ eff, source, ctx });
 continue;
 }
 if (_unavailableActionGrantSink && eff.type === "actionGrant" && _hasRuntimeActionWhenKeys(eff.when)) {
 const structuralWhen = _stripRuntimeActionWhenKeys(eff.when);
 if (evaluateEffectWhen(structuralWhen, profile, session, evalCtx)) {
 targetOut = _unavailableActionGrantSink;
 runtimeGateUnmet = true;
 } else {
 continue;
 }
 } else {
 continue;
 }
 }
 }
 if (eff.when?.choicePrefix && choiceList.length) {
 const pref = String(eff.when.choicePrefix).toLowerCase();
 const matched = choiceList.filter(c => c.toLowerCase().startsWith(pref));
 if (matched.length && _effHasChoiceToken(eff)) {
 for (const m of matched) {
 const stripped = m.slice(eff.when.choicePrefix.length).trim();
 if (!stripped) continue;
 const resolved = _substituteChoice(eff, stripped);
 if (resolved.kind === "skillOrTool" || resolved.kind === "skillOrLanguage") {
 const chKey = normalizeName(stripped);
 const isSkill = Object.keys(skills).some(sk => normalizeName(sk) === chKey);
 resolved.kind = isSkill ? "skill" : (resolved.kind === "skillOrLanguage" ? "language" : "tool");
 }
 targetOut.push(runtimeGateUnmet ? { ...resolved, source, _runtimeGateUnmet: true } : { ...resolved, source });
 }
 continue;
 }
 }
 if (eff.forEachChoice && choiceList.length) {
 const seenChoices = new Set();
 for (const ch of choiceList) {
 const chKey = normalizeName(ch);
 if (!chKey || seenChoices.has(chKey)) continue;
 seenChoices.add(chKey);
 const resolved = _substituteChoice(eff, ch);
 if (resolved.kind === "skillOrTool" || resolved.kind === "skillOrLanguage") {
 const isSkill = Object.keys(skills).some(sk => normalizeName(sk) === chKey);
 resolved.kind = isSkill ? "skill" : (resolved.kind === "skillOrLanguage" ? "language" : "tool");
 }
 if (resolved.type === "defense" && typeof resolved.damageType === "string") {
 resolved.damageType = resolved.damageType.toLowerCase();
 }
 if (resolved.type === "actionGrant" && eff.name === "$choice") {
 const stdActionMap = {
 dash: { standardActionId: "dash", targetScope: "self", actionLabel: "Dash" },
 disengage: { standardActionId: "disengage", targetScope: "self", actionLabel: "Disengage" },
 guard: { standardActionId: "guard", targetScope: "allies", actionLabel: "Guard" },
 help: { standardActionId: "help", targetScope: "any", actionLabel: "Help" },
 hide: { standardActionId: "hide", targetScope: "self", actionLabel: "Hide" },
 search: { standardActionId: "search", targetScope: "none", actionLabel: "Search" }
 };
 const stdMeta = stdActionMap[chKey];
 if (stdMeta) {
 resolved.resolutionKind = "standardAction";
 resolved.standardActionId = stdMeta.standardActionId;
 resolved.targetScope = stdMeta.targetScope;
 if (!Array.isArray(resolved.modifiesActions) || !resolved.modifiesActions.length) {
 resolved.modifiesActions = [stdMeta.actionLabel];
 }
 }
 }
 targetOut.push(runtimeGateUnmet ? { ...resolved, source, _runtimeGateUnmet: true } : { ...resolved, source });
 }
 continue;
 }
 const resolved=_effHasChoiceToken(eff)?_substituteChoice(eff,ctx.choice?String(ctx.choice):""):((((eff.kind==="skillOrTool"||eff.kind==="skillOrLanguage")&&ctx.choice)||eff.type==="combatOptionGrant")?{...eff}:eff);
 if ((resolved.kind === "skillOrTool" || resolved.kind === "skillOrLanguage") && ctx.choice) {
 const chKey = normalizeName(ctx.choice);
 const isSkill = Object.keys(skills).some(sk => normalizeName(sk) === chKey);
 resolved.kind = isSkill ? "skill" : (resolved.kind === "skillOrLanguage" ? "language" : "tool");
 }
 if (resolved.type === "combatOptionGrant") {
 if (resolved.fromChoiceCorrespondingMastery) {
 let grantedMastery = "";
 const gateNames = Array.isArray(eff.when?.activeEffect)
 ? eff.when.activeEffect.map(normalizeName).filter(Boolean)
 : (eff.when?.activeEffect ? [normalizeName(eff.when.activeEffect)] : []);
 const activeEff = gateNames.length
 ? (session?.effects || []).find(e =>
 gateNames.includes(normalizeName(e?.name)) &&
 _matchesActiveEffectTarget(e.targetScope, eff.when?.activeEffectTarget)
 )
 : null;
 if (activeEff?.choice) {
 const fallbackRule = fightingMasteryRule(activeEff.choice, { allowBare: true });
 if (fallbackRule) grantedMastery = fallbackRule.name;
 }
 if (!grantedMastery && ctx.choice) {
 const styleRule = fightingStyleRule(ctx.choice, { allowBare: true });
 if (styleRule?.correspondingMastery) grantedMastery = styleRule.correspondingMastery;
 }
 if (!grantedMastery) continue;
 resolved.option = grantedMastery;
 } else if (!resolved.option && ctx.choice) {
 if (resolved.kind === "fightingStyle") {
 const r = fightingStyleRule(ctx.choice, { allowBare: true });
 if (r) resolved.option = r.name;
 } else if (resolved.kind === "fightingMastery") {
 const r = fightingMasteryRule(ctx.choice, { allowBare: true });
 if (r) resolved.option = r.name;
 } else if (resolved.kind === "lightsaberForm") {
 const r = lightsaberFormRule(ctx.choice, { allowBare: true });
 if (r) resolved.option = r.name;
 }
 }
 }
 targetOut.push(runtimeGateUnmet ? { ...resolved, source, _runtimeGateUnmet: true } : { ...resolved, source });
 }
}
let _renderEffectCache = null;
function withEffectCache(fn) {
 if (_renderEffectCache) return fn();
 _renderEffectCache = new Map();
 try { return fn(); }
 finally { _renderEffectCache = null; }
}
function _cachedFor(key, profile, session, compute) {
 if (!_renderEffectCache) return compute();
 let byP = _renderEffectCache.get(key);
 if (!byP) { byP = new Map(); _renderEffectCache.set(key, byP); }
 const pk = profile || null;
 let byS = byP.get(pk);
 if (!byS) { byS = new Map(); byP.set(pk, byS); }
 const sk = session || null;
 if (byS.has(sk)) return byS.get(sk);
 const val = compute();
 byS.set(sk, val);
 return val;
}
function _debounceFn(fn, waitMs = 120) {
 let timer = null;
 return function(...args) {
 if (timer) clearTimeout(timer);
 timer = setTimeout(() => { timer = null; fn.apply(this, args); }, waitMs);
 };
}
let _classOptionByNorm = null;
function invalidateClassOptionCache() {
 _classOptionByNorm = null;
}
function _findClassOptionFast(optName) {
 if (typeof SW5E_CLASS_OPTIONS === "undefined") return null;
 if (!_classOptionByNorm || _classOptionByNorm.size !== SW5E_CLASS_OPTIONS.length) {
 _classOptionByNorm = new Map();
 for (const o of SW5E_CLASS_OPTIONS) _classOptionByNorm.set(normalizeName(o.name), o);
 }
 return _classOptionByNorm.get(normalizeName(optName)) || null;
}
function collectCharacterEffects(profile, session = null, evalCtx = null) {
 if (evalCtx && typeof evalCtx === "object" && Object.keys(evalCtx).length) {
 return _collectCharacterEffectsUncached(profile, session, evalCtx);
 }
 return _cachedFor("collect", profile, session, () => _collectCharacterEffectsUncached(profile, session, null));
}
function _collectCharacterEffectsUncached(profile, session = null, evalCtx = null) {
 const out = [];
 if (!profile) return out;
 const _prevDeferredMinAbility = _deferredMinAbilitySink;
 const _prevEvalCtx = _activeEvalCtx;
 let _deferredMinAbility = [];
 _deferredMinAbilitySink = _deferredMinAbility;
 _activeEvalCtx = (evalCtx && typeof evalCtx === "object") ? evalCtx : null;
 _collectEffectsDepth++;
 try {
 const _flattenChoiceMap = map => {
 const res = [];
 if (!map || typeof map !== "object") return res;
 for (const [key, val] of Object.entries(map)) {
 const items = Array.isArray(val) ? val : (val ? [val] : []);
 for (const item of items) {
 const s = String(item || "").trim();
 if (!s) continue;
 res.push(s);
 if (key && !s.toLowerCase().startsWith(String(key).toLowerCase() + ":")) {
 res.push(key + ": " + s);
 }
 }
 }
 return res;
 };
 if (typeof speciesRecord === "function") {
 const sp = speciesRecord(profile.species);
 if (sp?.effects) {
 const spMapChoices = _flattenChoiceMap(session?.speciesTraitChoices);
 const spChoice = session?.speciesChoice || profile?.speciesChoice || spMapChoices[0] || "";
 _pushEffects(out, sp.effects, { kind: "species", name: sp.name, detail: spChoice ? `Species (${spChoice})` : "Species" }, profile, session, { choice: spChoice, choices: spMapChoices });
 }
 }
 if (typeof backgroundRecord === "function") {
 const bg = backgroundRecord(profile.background);
 if (bg?.effects) {
 const bgMapChoices = _flattenChoiceMap(session?.backgroundChoices);
 const bgChoice = bgMapChoices[0] || "";
 _pushEffects(out, bg.effects, { kind: "background", name: bg.name, detail: "Background" }, profile, session, { choice: bgChoice, choices: bgMapChoices });
 }
 }
 const clsEntries = typeof characterClasses === "function" ? characterClasses(profile, session) : [];
 const clsChoice = session?.classChoice || profile?.classChoice || "";
 const clsChoices = Array.isArray(session?.classChoices) ? session.classChoices : (Array.isArray(profile?.classChoices) ? profile.classChoices : []);
 const archFeatureChoices = _flattenChoiceMap(session?.archetypeFeatureChoices);
 const baseArchChoices = Array.isArray(session?.archetypeChoices) ? session.archetypeChoices : (Array.isArray(profile?.archetypeChoices) ? profile.archetypeChoices : []);
 const archChoices = [...baseArchChoices, ...archFeatureChoices];
 const archChoice = session?.archetypeChoice || profile?.archetypeChoice || archFeatureChoices[0] || "";
 let hasUnarmoredDefense = false;
 for (const entry of clsEntries) {
 const cls = entry.record;
 const classCtx = { className: entry.name, classLevel: entry.levels, isStartingClass: entry.isStarting };
 if (cls?.effects) {
 const clsEffs = hasUnarmoredDefense
 ? cls.effects.filter(ef => !(ef?.type === "acFormula" && ef?.requiresUnarmored))
 : cls.effects;
 const beforeLen = out.length;
 _pushEffects(
 out,
 clsEffs,
 { kind: "class", name: cls.name, detail: clsChoice ? `Class (${clsChoice})` : "Class" },
 profile,
 session,
 { ...classCtx, choice: clsChoice, choices: clsChoices }
 );
 if (!hasUnarmoredDefense && out.slice(beforeLen).some(ef => ef?.type === "acFormula" && ef?.requiresUnarmored)) {
 hasUnarmoredDefense = true;
 }
 }
 const arch = entry.archetypeRecord;
 if (arch?.effects) {
 const archBefore = out.length;
 const archSrc = { kind: "archetype", name: arch.name, className: entry.name, detail: archChoice ? `Archetype (${archChoice})` : "Archetype" };
 _pushEffects(
 out,
 arch.effects,
 archSrc,
 profile,
 session,
 { ...classCtx, choice: archChoice, choices: archChoices }
 );
 const savedMap = session?.archetypeFeatureChoices || {};
 const expanded = [];
 for (let i = archBefore; i < out.length; i++) {
 const ef = out[i];
 if (ef?.type === "weaponRule" && ef.kind === "chosenMonkWeapons" && Array.isArray(ef.params?.choiceFeatureNames)) {
 for (const fn of ef.params.choiceFeatureNames) {
 const picks = Array.isArray(savedMap[fn]) ? savedMap[fn] : [];
 for (const pk of picks) {
 const wName = String(pk || "").trim();
 if (!wName) continue;
 expanded.push({ type: "proficiency", kind: "weapon", target: wName, source: archSrc });
 expanded.push({ type: "weaponRule", kind: "chosenMonkWeapons", params: { weapon: wName }, source: archSrc });
 }
 }
 }
 }
 for (const ex of expanded) out.push(ex);
 }
 }
 const featList = Array.isArray(session?.feats) ? session.feats : (profile.selectedFeats || []);
 for (let i = 0; i < featList.length; i++) {
 const f = featList[i];
 const fname = typeof f === "string" ? f : f?.name;
 if (!fname) continue;
 const rule = featRule(fname);
 if (rule?.effects) {
 const fMulti = (typeof f === "object" && Array.isArray(f?.multiChoice)) ? f.multiChoice.filter(Boolean) : [];
 const hasNonAbilityChoice = Boolean(rule?.extraChoiceSpec || rule?.choiceSpec);
 const fChoice = (typeof f === "object" && f) ? (f.choice || (fMulti.length === 1 ? fMulti[0] : (fMulti.length > 1 ? fMulti.join(", ") : "")) || (hasNonAbilityChoice ? "" : (f.abilityChoice || ""))) : "";
 const fChoices = (typeof f === "object" && Array.isArray(f?.powersChoice)) ? f.powersChoice : [];
 _pushEffects(
 out,
 rule.effects,
 { kind: "feat", name: rule.name, detail: fChoice ? `Feat (${fChoice})` : "Feat", instanceIndex: i, abilityChoice: f?.abilityChoice || "", choice: fChoice, multiChoice: fMulti },
 profile,
 session,
 { choice: fChoice, choices: fChoices }
 );
 }
 }
 if (typeof SW5E_CLASS_OPTIONS !== "undefined" && Array.isArray(session?.classOptions)) {
 const _seenClassOptNames = new Set();
 for (const optName of session.classOptions) {
 const opt = _findClassOptionFast(optName);
 const normOpt = normalizeName(opt?.name || optName);
 if (_seenClassOptNames.has(normOpt)) continue;
 _seenClassOptNames.add(normOpt);
 const rawOptChoice = session?.classOptionChoices?.[opt?.name || optName] ?? session?.classOptionChoices?.[optName];
 let optChoices = Array.isArray(rawOptChoice) ? rawOptChoice.filter(Boolean).map(String) : (rawOptChoice ? [String(rawOptChoice)] : []);
 if (!optChoices.length && opt?.choiceSpec?.kind === "damageTypes" && Array.isArray(profile?.dewback) && profile.dewback.length) {
 optChoices = profile.dewback.filter(Boolean).map(String);
 }
 const optChoice = optChoices[0] || "";
 const optSrc = { kind: "classOption", name: opt?.name || optName, ...(opt?.className ? { className: opt.className } : {}), detail: optChoice ? `Class Option (${optChoice})` : "Class Option" };
 if (opt?.effects) {
 const optClassLvl = opt?.className ? classLevelOf(profile, opt.className) : undefined;
 _pushEffects(out, opt.effects, optSrc, profile, session, {
 choice: optChoice,
 choices: optChoices,
 ...(opt?.className ? { className: opt.className } : {}),
 ...(optClassLvl !== undefined && optClassLvl > 0 ? { classLevel: optClassLvl } : {})
 });
 }
 }
 }
 if (typeof SW5E_CLASS_IMPROVEMENTS !== "undefined") {
 const ciTargets = new Map();
 const ciParents = new Map();
 const addCiTarget = (rawKey, parentSrc = null) => {
 if (!rawKey) return;
 const nk = normalizeName(rawKey);
 const rec = SW5E_CLASS_IMPROVEMENTS.find(ci => normalizeName(ci.className) === nk || normalizeName(ci.label) === nk);
 if (rec) {
 const key = normalizeName(rec.className);
 ciTargets.set(key, rec);
 if (parentSrc && !ciParents.has(key)) ciParents.set(key, parentSrc);
 }
 };
 if (session?.classImprovementEnabled && profile?.className) addCiTarget(profile.className);
 if (Array.isArray(profile?.classImprovements)) profile.classImprovements.forEach(k => addCiTarget(k));
 if (Array.isArray(session?.classImprovements)) session.classImprovements.forEach(k => addCiTarget(k));
 for (const f of featList) {
 const fRule = featRule(typeof f === "string" ? f : f?.name);
 if (fRule?.extraChoiceSpec?.kind === "classImprovement") {
 const picks = [
 ...(Array.isArray(f?.multiChoice) ? f.multiChoice : []),
 ...(f?.choice ? [f.choice] : [])
 ].filter(Boolean);
 const parentFeat = { kind: "feat", name: fRule.name };
 picks.forEach(k => addCiTarget(k, parentFeat));
 }
 }
 for (const [ciKey, ciRec] of ciTargets.entries()) {
 const ciPrereqMet = checkImprovementPrerequisite(profile, session, ciRec).met;
 if (ciPrereqMet && ciRec?.effects) {
 const ciParent = ciParents.get(ciKey) || (ciRec.className ? { kind: "class", name: ciRec.className } : null);
 _pushEffects(out, ciRec.effects, { kind: "classImprovement", name: ciRec.label || `${ciRec.className} Improvement`, detail: "Class Improvement", ...(ciParent ? { parent: ciParent } : {}) }, profile, session);
 }
 }
 }
 const mcNames = new Set([
 ...(Array.isArray(profile?.multiclassImprovements) ? profile.multiclassImprovements : []),
 ...(Array.isArray(session?.multiclassImprovements) ? session.multiclassImprovements : [])
 ]);
 const scNames = new Set([
 ...(Array.isArray(profile?.splashclassImprovements) ? profile.splashclassImprovements : []),
 ...(Array.isArray(session?.splashclassImprovements) ? session.splashclassImprovements : [])
 ]);
 const wfNames = new Set([
 ...(Array.isArray(profile?.weaponFocuses) ? profile.weaponFocuses : []),
 ...(Array.isArray(session?.weaponFocuses) ? session.weaponFocuses : [])
 ]);
 const wsNames = new Set([
 ...(Array.isArray(profile?.weaponSupremacies) ? profile.weaponSupremacies : []),
 ...(Array.isArray(session?.weaponSupremacies) ? session.weaponSupremacies : [])
 ]);
 const mcParents = new Map();
 const scParents = new Map();
 const wfParents = new Map();
 const wsParents = new Map();
 const combatOptParents = new Map();
 for (const f of featList) {
 const fn = normalizeName(typeof f === "string" ? f : f?.name);
 const ch = (typeof f === "object" && f) ? (f.choice || "") : "";
 const mChoices = (typeof f === "object" && Array.isArray(f?.multiChoice)) ? f.multiChoice.filter(Boolean) : [];
 const fRule = featRule(fn);
 const fExtraKind = fRule?.extraChoiceSpec?.kind || "";
 const fck = featChoiceKind(fRule);
 const pFeat = fRule ? { kind: "feat", name: fRule.name } : null;
 if (fExtraKind === "multiclassImprovements") {
 const picks = mChoices.length ? mChoices : (ch ? [ch] : []);
 picks.forEach(c => { mcNames.add(c); if (pFeat) mcParents.set(normalizeName(c), pFeat); });
 } else if (ch) {
 if (fck === "class") { scNames.add(ch); if (pFeat) scParents.set(normalizeName(ch), pFeat); }
 else if (fck === "weaponFocus") { wfNames.add(ch); if (pFeat) wfParents.set(normalizeName(ch), pFeat); }
 else if (fck === "weaponSupremacy") { wsNames.add(ch); if (pFeat) wsParents.set(normalizeName(ch), pFeat); }
 else if (["fightingStyle", "fightingMastery", "lightsaberForm", "maneuver"].includes(fck) && pFeat) {
 combatOptParents.set(fck + ":" + normalizeName(ch), pFeat);
 }
 }
 if (pFeat && mChoices.length && ["fightingStyle", "fightingMastery", "lightsaberForm", "maneuver"].includes(fck)) {
 mChoices.forEach(c => combatOptParents.set(fck + ":" + normalizeName(c), pFeat));
 }
 }
 if (typeof SW5E_MULTICLASS_IMPROVEMENTS !== "undefined") {
 for (const nm of mcNames) {
 const rec = SW5E_MULTICLASS_IMPROVEMENTS.find(x => normalizeName(x.className || x.name) === normalizeName(nm));
 const mcPrereqMet = !rec
 ? true
 : checkImprovementPrerequisite(profile, session, rec, { collectedEffects: out }).met;
 const mcParent = mcParents.get(normalizeName(nm)) || mcParents.get(normalizeName(rec?.className || "")) || null;
 if (mcPrereqMet && rec?.effects) _pushEffects(out, rec.effects, { kind: "multiclassImprovement", name: `${rec.className || rec.name} Multiclass Improvement`, detail: "Multiclass Improvement", ...(mcParent ? { parent: mcParent } : {}) }, profile, session);
 }
 }
 if (typeof SW5E_SPLASHCLASS_IMPROVEMENTS !== "undefined") {
 for (const nm of scNames) {
 const rec = SW5E_SPLASHCLASS_IMPROVEMENTS.find(x => normalizeName(x.className || x.name) === normalizeName(nm));
 const scPrereqMet = !rec
 ? true
 : checkImprovementPrerequisite(profile, session, rec, { collectedEffects: out }).met;
 const scParent = scParents.get(normalizeName(nm)) || scParents.get(normalizeName(rec?.className || "")) || null;
 if (scPrereqMet && rec?.effects) _pushEffects(out, rec.effects, { kind: "splashclassImprovement", name: `${rec.className || rec.name} Splashclass Improvement`, detail: "Splashclass Improvement", ...(scParent ? { parent: scParent } : {}) }, profile, session);
 }
 }
 for (const nm of wfNames) {
 const rec = weaponFocusRule(nm, { allowBare: true });
 const wfParent = wfParents.get(normalizeName(nm)) || wfParents.get(normalizeName(rec?.name || "")) || wfParents.get(normalizeName(rec?.group || "")) || null;
 if (rec?.effects) _pushEffects(out, rec.effects, { kind: "weaponFocus", name: rec.name, detail: "Weapon Focus", ...(wfParent ? { parent: wfParent } : {}) }, profile, session, { collectedEffects: out });
 }
 for (const nm of wsNames) {
 const rec = weaponSupremacyRule(nm, { allowBare: true });
 const wsParent = wsParents.get(normalizeName(nm)) || wsParents.get(normalizeName(rec?.name || "")) || wsParents.get(normalizeName(rec?.group || "")) || null;
 if (rec?.effects) _pushEffects(out, rec.effects, { kind: "weaponSupremacy", name: rec.name, detail: "Weapon Supremacy", ...(wsParent ? { parent: wsParent } : {}) }, profile, session, { collectedEffects: out });
 }
 if (typeof ownedCombatOptions === "function") {
 const _prevBusy = ownedCombatOptions._busy;
 ownedCombatOptions._busy = true;
 let co;
 try { co = ownedCombatOptions(profile, session); }
 finally { ownedCombatOptions._busy = _prevBusy; }
 const styleMap = new Map((co?.styles || []).map(x => [normalizeName(x.name), x]));
 const masteryMap = new Map((co?.masteries || []).map(x => [normalizeName(x.name), x]));
 const formMap = new Map((co?.forms || []).map(x => [normalizeName(x.name), x]));
 const tempCombatOptKeys = new Set();
 for (const e of out) {
 if (e?.type !== "combatOptionGrant" || !e.option) continue;
 const optName = String(e.option).trim();
 if (!optName) continue;
 const grantParent = e.source?.kind && e.source?.name ? { kind: e.source.kind, name: e.source.name } : null;
 if (e.kind === "fightingStyle") {
 const r = fightingStyleRule(optName, { allowBare: true });
 if (r) {
 const nk = normalizeName(r.name);
 if (!styleMap.has(nk)) {
 styleMap.set(nk, r);
 if (e.temporary) tempCombatOptKeys.add("fightingStyle:" + nk);
 } else if (!e.temporary) {
 tempCombatOptKeys.delete("fightingStyle:" + nk);
 }
 if (grantParent && !combatOptParents.has("fightingStyle:" + nk)) combatOptParents.set("fightingStyle:" + nk, grantParent);
 }
 } else if (e.kind === "fightingMastery") {
 const r = fightingMasteryRule(optName, { allowBare: true });
 if (r) {
 const nk = normalizeName(r.name);
 if (!masteryMap.has(nk)) {
 masteryMap.set(nk, r);
 if (e.temporary) tempCombatOptKeys.add("fightingMastery:" + nk);
 } else if (!e.temporary) {
 tempCombatOptKeys.delete("fightingMastery:" + nk);
 }
 if (grantParent && !combatOptParents.has("fightingMastery:" + nk)) combatOptParents.set("fightingMastery:" + nk, grantParent);
 }
 } else if (e.kind === "lightsaberForm") {
 const r = lightsaberFormRule(optName, { allowBare: true });
 if (r) {
 const nk = normalizeName(r.name);
 if (!formMap.has(nk)) {
 formMap.set(nk, r);
 if (e.temporary) tempCombatOptKeys.add("lightsaberForm:" + nk);
 } else if (!e.temporary) {
 tempCombatOptKeys.delete("lightsaberForm:" + nk);
 }
 if (grantParent && !combatOptParents.has("lightsaberForm:" + nk)) combatOptParents.set("lightsaberForm:" + nk, grantParent);
 }
 }
 }
 for (const [kind, list] of [
 ["fightingStyle", [...styleMap.values()]],
 ["fightingMastery", [...masteryMap.values()]],
 ["lightsaberForm", [...formMap.values()]],
 ["maneuver", (Array.isArray(session?.maneuvers) ? session.maneuvers : (profile?.maneuvers || [])).map(n => maneuverRule(n)).filter(Boolean)]
 ]) {
 for (const item of list) {
 if (item?.effects) {
 const itemKey = kind + ":" + normalizeName(item.name);
 const coParent = combatOptParents.get(itemKey) || null;
 const isTempOpt = tempCombatOptKeys.has(itemKey);
 const effList = isTempOpt
 ? item.effects.map(ef => (ef?.type === "combatOptionGrant" && !ef.temporary) ? { ...ef, temporary: true } : ef)
 : item.effects;
 _pushEffects(out, effList, { kind, name: item.name, detail: kind, ...(coParent ? { parent: coParent } : {}) }, profile, session);
 }
 }
 }
 }
 if (Array.isArray(session?.equipped)) {
 for (const eq of session.equipped) {
 if (eq.stored) continue;
 const { rule: r } = activeWeaponRule(eq);
 if (!r) continue;
 const itemSrc = { kind: "equipment", name: eq.name, itemId: eq.id, detail: r.category || "Equipment" };
 const itemEffects = eq.equipped ? r.effects : (r.effects || []).filter(effect => effect?.when?.carried === true);
 if (itemEffects?.length) _pushEffects(out, itemEffects, itemSrc, profile, session, { equipped: Boolean(eq.equipped), carried: true, item: eq, rule: r, collectedEffects: out });
 if (r.deployableSpec && typeof r.deployableSpec === "object") {
 _pushEffects(out, [{ type: "deployableObject", ...r.deployableSpec }], itemSrc, profile, session, { equipped: Boolean(eq.equipped), carried: true, item: eq, rule: r, collectedEffects: out });
 }
 const lookupProp = (list, name) => {
 if (!list) return null;
 if (Array.isArray(list)) return list.find(x => normalizeName(x.name) === normalizeName(name)) || null;
 return list[name] || null;
 };
 const weaponProperties = r.category === "Weapon" ? weaponPropertyProfile(r.properties) : null;
 for (const rawProp of r.properties || []) {
 const { parenthetical: parenVal, number: paramVal, name: pName } = parsePropertySpec(rawProp);
 const isArmorOrShield = r.category === "Armor" || r.armor === "Shield";
 const propRec = isArmorOrShield
 ? (lookupProp(SW5E_ARMOR_PROPERTIES, pName)
 || lookupProp(SW5E_WEAPON_PROPERTIES, pName))
 : (lookupProp(SW5E_WEAPON_PROPERTIES, pName)
 || lookupProp(SW5E_ARMOR_PROPERTIES, pName));
 const effects = eq.equipped ? propRec?.effects : propRec?.effects?.filter(effect => effect.when?.carried);
 if (effects?.length) {
 const pNorm = normalizeName(pName);
 const isIlluminationProp = propRec.effects?.some(e => e.type === "weaponRule" && e.kind === "illumination");
 if (isIlluminationProp && weaponProperties?.light?.suppress) continue;
 if (isArmorOrShield && pNorm === "bulky" && r.armor === "Medium") {
 let suppressBulky = out.some(ef => ef.type === "combatTrait" && ef.kind === "ignoreBulkyMediumArmor");
 if (!suppressBulky) {
 const progCount = out.filter(ef => ef.type === "combatTrait" && ef.kind === "armorExpertProgressive").length;
 if (progCount > 0) {
 const baseProfs = new Set();
 const clsArmorList = typeof characterClasses === "function" ? characterClasses(profile, session).flatMap(en => en.isStarting ? (en.record?.armorProficiencies || []) : (en.record?.multiclassProficiencies || [])) : [];
 for (const ap of [...clsArmorList, ...(profile?.armorProficiencies || [])]) {
 if (/all armor/i.test(ap)) { baseProfs.add("Light"); baseProfs.add("Medium"); baseProfs.add("Heavy"); }
 else if (/light/i.test(ap)) baseProfs.add("Light");
 else if (/medium/i.test(ap)) baseProfs.add("Medium");
 else if (/heavy/i.test(ap)) baseProfs.add("Heavy");
 }
 for (const ef of out) {
 if (ef.type === "proficiency" && ef.kind === "armor" && ef.target) {
 if (/all/i.test(ef.target)) { baseProfs.add("Light"); baseProfs.add("Medium"); baseProfs.add("Heavy"); }
 else if (/light/i.test(ef.target)) baseProfs.add("Light");
 else if (/medium/i.test(ef.target)) baseProfs.add("Medium");
 else if (/heavy/i.test(ef.target)) baseProfs.add("Heavy");
 }
 }
 for (let pi = 0; pi < progCount; pi++) {
 const hadLight = baseProfs.has("Light");
 const hadMed = baseProfs.has("Medium");
 if (!hadLight) baseProfs.add("Light");
 if (hadLight) {
 if (!hadMed) baseProfs.add("Medium");
 else suppressBulky = true;
 }
 }
 }
 }
 if (suppressBulky) continue;
 }
 if (isArmorOrShield && propRec.appliesTo === "armor" && r.armor === "Shield") continue;
 if (isArmorOrShield && propRec.appliesTo === "shield" && r.armor !== "Shield") continue;
 const _eqShieldAnchored = (isArmorOrShield && r.armor === "Shield") ? (isShieldItemAnchored(eq, session)) : false;
 if (isArmorOrShield && r.armor === "Shield" && _eqShieldAnchored && pNorm !== "anchor" && pNorm !== "lightweight" && pNorm !== "lambent") continue;
 const effParam = (paramVal !== null && Number.isFinite(paramVal))
 ? paramVal
 : (propRec.defaultParam !== undefined ? propRec.defaultParam : paramVal);
 const effParen = parenVal || propRec.defaultParen || "";
 const propSrc = { kind: "property", propertyKind: isArmorOrShield ? "armorProperty" : "weaponProperty", name: propRec.name, detail: eq.name + " (" + rawProp + ")", rawProperty: rawProp, itemName: eq.name, itemId: eq.id, parent: { kind: "equipment", name: eq.name, itemId: eq.id } };
 const propCtx = { equipped: Boolean(eq.equipped), carried: true, item: eq, rule: r, rawProperty: rawProp };
 if (isArmorOrShield && propRec.suitEffects) {
 const parenSuits = parenVal ? parenVal.split(/[,;/]+/).map(s => s.trim()).filter(Boolean) : [];
 const chosenSuits = !parenSuits.length && Array.isArray(eq.impermeableSuits) ? eq.impermeableSuits.filter(Boolean) : [];
 const suitList = parenSuits.length ? parenSuits : chosenSuits;
 const impEffs = [];
 const appliedKeys = new Set();
 for (const suitRaw of suitList) {
 const sn = normalizeName(suitRaw);
 for (const [suitKey, suitArr] of Object.entries(propRec.suitEffects)) {
 if (sn.includes(suitKey)) {
 if (!appliedKeys.has(suitKey)) {
 appliedKeys.add(suitKey);
 for (const se of suitArr) impEffs.push({ ...se });
 }
 break;
 }
 }
 }
 const noteText = suitList.length
 ? `Includes ${effParam} environmental suit function(s) (${suitList.join(", ")}) plus 4 hours oxygen capacity.`
 : `Includes ${effParam} GM-chosen environmental suit function(s) plus 4 hours oxygen capacity.`;
 for (const baseEff of effects) {
 if (baseEff && baseEff.type !== "contextualNote") impEffs.push(resolvePropertyTokens(baseEff, effParam, effParen));
 }
 impEffs.push({ type: "contextualNote", surface: "defenses", title: "Impermeable Environmental Suit", pillLabel: `4 hr O₂ + ${effParam} suit${effParam === 1 ? "" : "s"}`, text: noteText });
 _pushEffects(out, impEffs, propSrc, profile, session, propCtx);
 } else {
 const resolvedEffects = effects
 .map(effect => resolvePropertyTokens(effect, effParam, effParen));
 const _eqLambentOn = (isArmorOrShield && pNorm === "lambent") ? (isShieldItemLambentActive(eq, session)) : false;
 if (isArmorOrShield && pNorm === "lambent" && _eqLambentOn) {
 resolvedEffects.push(
 { type: "conditionalCheckMod", skills: ["Stealth"], mode: "disadvantage", condition: "relying on sight while shield light is active" },
 { type: "contextualNote", surface: "defenses", title: "Lambent Light Active", pillLabel: "Bright light 5 ft (+5 ft dim)", text: "Sheds bright light in a 5-foot radius and dim light for an additional 5 feet." }
 );
 }
 _pushEffects(out, resolvedEffects, propSrc, profile, session, propCtx);
 }
 }
 }
 }
 }
 if (profile?.isStatblock && profile?.statblock && typeof profile.statblock === "object") {
 const sb = profile.statblock;
 const sbName = sb.name || profile.name || "Statblock";
 const sbId = sb.id || "";
 const pushSbEntry = (entry, sectionKey, sectionLabel, sbPrefix = "", idx = -1) => {
 if (!entry || !Array.isArray(entry.effects) || !entry.effects.length) return;
 const entryName = entry.name || sbName;
 const sbKey = (sbPrefix && idx >= 0)
 ? (statblockItemKey(sbPrefix, entry.name, idx))
 : "";
 const src = {
 kind: "statblock",
 name: entryName,
 detail: `${sectionLabel} (${sbName})`,
 statblockId: sbId,
 statblockName: sbName,
 section: sectionKey,
 ...(sbKey ? { sbKey } : {})
 };
 const normalized = entry.effects.map(ef => {
 if (!ef || typeof ef !== "object") return ef;
 if (ef.type === "actionGrant" || ef.type === "conditionRule") {
 return {
 ...(entry.cadence && !ef.cadence ? { cadence: entry.cadence } : {}),
 ...(entry.reactionKind && !ef.reactionKind ? { reactionKind: entry.reactionKind } : {}),
 ...(entry.rechargeMin && !ef.rechargeMin ? { rechargeMin: entry.rechargeMin } : {}),
 ...(entry.durationSpec && !ef.durationSpec ? { durationSpec: entry.durationSpec } : {}),
 ...(Array.isArray(entry.turnTriggers) && entry.turnTriggers.length && !ef.turnTriggers ? { turnTriggers: entry.turnTriggers } : {}),
    ...(ef.type === "actionGrant" && Array.isArray(entry.standardActionIds) && entry.standardActionIds.length && !ef.standardActionIds ? { standardActionIds: entry.standardActionIds.slice() } : {}),
 ...ef
 };
 }
 return ef;
 });
 _pushEffects(out, normalized, src, profile, session, { statblock: sb, statblockEntry: entry, section: sectionKey });
 };
 if (Array.isArray(sb.effects) && sb.effects.length) {
 _pushEffects(
 out,
 sb.effects,
 { kind: "statblock", name: sbName, detail: "Statblock", statblockId: sbId, statblockName: sbName, section: "statblock" },
 profile,
 session,
 { statblock: sb, section: "statblock" }
 );
 }
 (sb.traits || []).forEach((tr, idx) => pushSbEntry(tr, "trait", "Trait", "trait", idx));
 (sb.actions || []).forEach((act, idx) => pushSbEntry(act, "action", "Action", "act", idx));
 (sb.bonusActions || []).forEach((ba, idx) => pushSbEntry(ba, "bonusAction", "Bonus Action", "bonus", idx));
 (sb.reactions || []).forEach((rx, idx) => pushSbEntry(rx, "reaction", "Reaction", "react", idx));
 (sb.legendary?.actions || []).forEach((la, idx) => pushSbEntry(la, "legendary", "Legendary Action", "leg", idx));
 (sb.lair?.actions || []).forEach((lr, idx) => pushSbEntry(lr, "lair", "Lair Action", "lair", idx));
 for (const comp of (sb.components || [])) {
 if (Array.isArray(comp?.effects) && comp.effects.length) {
 pushSbEntry(comp, "component", "Component");
 }
 for (const tr of (comp?.traits || [])) pushSbEntry(tr, "componentTrait", `${comp.name || "Component"} Trait`);
 for (const act of (comp?.actions || [])) pushSbEntry(act, "componentAction", `${comp.name || "Component"} Action`);
 }
 }
 const expandedPowers = new Set();
 const ownedManeuverSet = new Set(
 (Array.isArray(session?.maneuvers) ? session.maneuvers : (profile?.maneuvers || [])).map(n => normalizeName(n))
 );
 if (Array.isArray(session?.effects)) {
 for (const e of session.effects) {
 if (!e || typeof e !== "object") continue;
 if (Array.isArray(e.effects) && e.effects.length && (e.fromOnEnd || e.inlineEffects)) {
 const baseInlineSrc = (e.source && typeof e.source === "object" && e.source.kind)
 ? e.source
 : { kind: "custom", name: e.name || "Active Effect", detail: e.fromOnEnd ? "Effect ended" : "Active effect" };
 const inlineSrc = Number.isFinite(e.castLevel) && !Number.isFinite(baseInlineSrc.castLevel)
 ? { ...baseInlineSrc, castLevel: e.castLevel }
 : baseInlineSrc;
 _pushEffects(out, e.effects, inlineSrc, profile, session, {
 choice: e.choice || "",
 choices: Array.isArray(e.choices) ? e.choices : [],
 activeEffectTarget: e.targetScope || "self"
 });
 }
 }
 }
 if (Array.isArray(session?.effects)) {
 for (const e of session.effects) {
 if (!e || typeof e !== "object") continue;
 const p = powerRule(e.name);
 if (!p) {
 const mn = typeof maneuverRule === "function" ? maneuverRule(e.name) : null;
 if (mn && Array.isArray(mn.effects) && !ownedManeuverSet.has(normalizeName(mn.name))) {
 const activeOnly = mn.effects.filter(ef => ef && ef.type !== "actionGrant" && ef.when?.activeEffect);
 if (activeOnly.length) {
 _pushEffects(out, activeOnly, { kind: "maneuver", name: mn.name, detail: "maneuver" }, profile, session);
 }
 }
 continue;
 }
 const rawEffs = p ? getPowerEffectList(p) : [];
 if (rawEffs.length) {
 const isStandby = Boolean((e.perTurnCharges || p?.effects?.charges?.perTurn) && e.surgeActive === false);
 const isCasterTargetDebuff = Boolean(p?.effects?.targetDebuff && e.fromConcentration);
 const effTargetScope = e.targetScope || (p.targetScope && p.targetScope !== "selfOrAllies" ? p.targetScope : "") || "";
 const effAuraRadius = e.auraRadius || p.auraRadius || "";
 const srcParent = e.source?.parent || (e.source && e.source.kind && e.source.kind !== "power" && e.source.kind !== "activePower" ? e.source : null);
 let pEffs = isStandby
 ? rawEffs.filter(x => x && ((x.type === "actionGrant" && !x.weaponRider) || x.type === "resourcePool"))
 : rawEffs;
 if (isCasterTargetDebuff) {
 pEffs = pEffs.filter(x => {
 if (!x) return false;
 if ((x.type === "conditionalCheckMod" || x.type === "saveMod") && x.mode === "disadvantage") return false;
 if (x.type === "defense" || x.type === "combatTrait") return false;
 return true;
 });
 }
 if (e.targetScope === "allies" && !e.casterCombatantId && !e.fromOwnerCast) {
 pEffs = pEffs.filter(x => {
 if (!x) return false;
 if (x.when?.activeEffectTarget === "allies") return true;
 if (x.type === "actionGrant") {
 if (p.targetScope === "selfOrAllies" && (x.targetScope === "self" || x.targetScope === "hostile" || x.targetScope === "any")) return false;
 return true;
 }
 if (x.type === "resourcePool" || x.type === "conditionRule") return true;
 return false;
 });
 }
 if (effTargetScope || effAuraRadius) {
 pEffs = pEffs.map(x => {
 if (!x || typeof x !== "object") return x;
 const needsScope = Boolean(effTargetScope && !x.targetScope);
 const needsRadius = Boolean(effAuraRadius && !x.auraRadius);
 if (!needsScope && !needsRadius) return x;
 return {
 ...x,
 ...(needsScope ? { targetScope: effTargetScope } : {}),
 ...(needsRadius ? { auraRadius: effAuraRadius } : {})
 };
 });
 }
 expandedPowers.add(normalizeName(p.name));
 _pushEffects(
 out,
 pEffs,
 {
 kind: "activePower",
 name: p.name,
 detail: e.choice ? `Active power (${e.choice})` : "Active power",
 castLevel: Number.isFinite(e.castLevel) ? e.castLevel : (p.level || 0),
 ...(srcParent ? { parent: srcParent } : {})
 },
 profile,
 session,
 {
 choice: e.choice || "",
 choices: Array.isArray(e.choices) ? e.choices : [],
 activeEffectTarget: effTargetScope || "self"
 }
 );
 }
 }
 }
 if (Array.isArray(session?.consumableEffects)) {
 for (const ce of session.consumableEffects) {
 if (!ce || !Array.isArray(ce.effects) || !ce.effects.length) continue;
 const ceSrc = ce.source || { kind: "equipment", name: ce.name, detail: "Consumable" };
 _pushEffects(out, ce.effects, ceSrc, profile, session, { consumableEffect: ce });
 }
 }
 if (Array.isArray(profile.extraEffects)) {
 _pushEffects(out, profile.extraEffects, { kind: "custom", name: "Custom Effect", detail: "Custom" }, profile, session);
 }
 if (Array.isArray(session?.extraEffects)) {
 _pushEffects(out, session.extraEffects, { kind: "custom", name: "Session Effect", detail: "Custom" }, profile, session);
 }
 const innateEffects = out.filter(e => e.type === "innateActiveEffect" && e.power);
 if (innateEffects.length) {
 for (const ie of innateEffects) {
 if (!_isInnateEffectActiveNow(ie, session)) continue;
 const key = normalizeName(ie.power);
 if (!key || expandedPowers.has(key)) continue;
 expandedPowers.add(key);
 const p = powerRule(ie.power);
 let pEffs = p ? getPowerEffectList(p) : [];
 if (pEffs.length) {
 const ieScope = ie.targetScope || (p.targetScope && p.targetScope !== "selfOrAllies" ? p.targetScope : "") || "";
 const ieRadius = ie.auraRadius || p.auraRadius || "";
 if (ieScope || ieRadius) {
 pEffs = pEffs.map(x => {
 if (!x || typeof x !== "object") return x;
 const needsScope = Boolean(ieScope && !x.targetScope);
 const needsRadius = Boolean(ieRadius && !x.auraRadius);
 if (!needsScope && !needsRadius) return x;
 return {
 ...x,
 ...(needsScope ? { targetScope: ieScope } : {}),
 ...(needsRadius ? { auraRadius: ieRadius } : {})
 };
 });
 }
 _pushEffects(
 out,
 pEffs,
 { kind: "innatePower", name: p.name, detail: `Innate (${ie.source?.name || "Trait"})`, castLevel: Number.isFinite(ie.castLevel) ? ie.castLevel : (p.level || 0), ...(ie.source ? { parent: ie.source } : {}) },
 profile,
 session,
 { activeEffectTarget: ieScope || "self" }
 );
 }
 }
 }
 if (_deferredMinAbility.length) {
 let pending = _deferredMinAbility;
 for (let pass = 0; pass < 2 && pending.length; pass++) {
 const nextPending = [];
 const beforeLen = out.length;
 _deferredMinAbilitySink = pass === 0 ? nextPending : null;
 for (const item of pending) {
 _pushEffects(out, [item.eff], item.source, profile, session, item.ctx);
 }
 if (!nextPending.length) break;
 const addedAbilityEff = out.slice(beforeLen).some(e =>
 e && (e.type === "abilityBonus" || e.type === "abilityFloor" || e.type === "abilityCapRaise" || (e.type === "combatTrait" && e.kind === "scholarAbilityOverride"))
 );
 if (!addedAbilityEff && !_unavailableActionGrantSink) break;
 pending = nextPending;
 }
 }
 return out;
 } finally {
 _collectEffectsDepth = Math.max(0, _collectEffectsDepth - 1);
 if(!_collectEffectsDepth)_nzhM=null;
 _deferredMinAbilitySink = _prevDeferredMinAbility;
 _activeEvalCtx = _prevEvalCtx;
 }
}
function getPowerEffectList(power) {
 if (!power || typeof power !== "object") return [];
 const out = [];
 const seen = new Set();
 const pushArr = arr => {
 if (!Array.isArray(arr)) return;
 for (const ef of arr) {
 if (!ef || typeof ef !== "object" || seen.has(ef)) continue;
 seen.add(ef);
 out.push(ef);
 }
 };
 pushArr(power.activeEffects);
 if (Array.isArray(power.effects)) pushArr(power.effects);
 return out;
}
function _isInnateEffectActiveNow(ie, session) {
 if (!ie || !ie.power) return false;
 const permanent = ie.permanent !== false;
 const activeAtCombatStart = ie.activeAtCombatStart !== undefined ? Boolean(ie.activeAtCombatStart) : permanent;
 if (!permanent && !activeAtCombatStart) return false;
 if (ie.usesConcentration === true && session) {
 if (session.innateConcentrationEnded === true) return false;
 const key = normalizeName(ie.power);
 if (Array.isArray(session.endedInnateConcentrations) && session.endedInnateConcentrations.some(n => normalizeName(n) === key)) {
 return false;
 }
 }
 return true;
}
function resolveInnateActiveEffects(profile, session = null) {
 const all = collectCharacterEffects(profile, session);
 const seen = new Set();
 const list = [];
 for (const e of all) {
 if (e.type !== "innateActiveEffect" || !e.power) continue;
 if (!_isInnateEffectActiveNow(e, session)) continue;
 const key = normalizeName(e.power);
 if (seen.has(key)) continue;
 seen.add(key);
 const permanent = e.permanent !== false;
 const usesConcentration = e.usesConcentration === true;
 const noConcentration = e.noConcentration !== undefined ? Boolean(e.noConcentration) : !usesConcentration;
 const activeAtCombatStart = e.activeAtCombatStart !== undefined ? Boolean(e.activeAtCombatStart) : permanent;
 list.push({
 name: e.power,
 power: e.power,
 innate: true,
 permanent,
 noConcentration,
 usesConcentration,
 concentration: usesConcentration,
 activeAtCombatStart,
 source: e.source
 });
 }
 return list;
}
function resolveGrantedPowers(profile, session = null) {
 const all = collectCharacterEffects(profile, session);
 const byName = new Map();
 const force = [];
 const tech = [];
 const nonCountingSet = new Set();
 for (const e of all) {
 if (e.type !== "grantPower" || !e.power) continue;
 const key = normalizeName(e.power);
 if (!key) continue;
 const rule = powerRule(e.power);
 const pType = e.powerType
 ? (String(e.powerType).toLowerCase() === "tech" ? "Tech" : "Force")
 : (rule?.type || "Force");
 const countsAgainstKnown = e.countsAgainstKnown === true;
 if (!countsAgainstKnown) nonCountingSet.add(key);
 let resolvedCastAb = e.castingAbility || "";
 if (!resolvedCastAb && typeof e.castingAbilityFromChoice === "string" && e.castingAbilityFromChoice.trim() && session?.archetypeFeatureChoices) {
 const wantPrefix = e.castingAbilityFromChoice.trim();
 const featKey = wantPrefix.replace(/:\s*$/, "").trim();
 const chosenList = session.archetypeFeatureChoices[featKey]
 || Object.entries(session.archetypeFeatureChoices).find(([k]) => normalizeName(k) === normalizeName(featKey))?.[1]
 || [];
 const firstPick = Array.isArray(chosenList) ? chosenList.find(Boolean) : "";
 if (firstPick) {
 const rawPick = String(firstPick).trim();
 const colonIdx = rawPick.indexOf(":");
 const cleaned = colonIdx > 0 && normalizeName(rawPick.slice(0, colonIdx)) === normalizeName(featKey)
 ? rawPick.slice(colonIdx + 1).trim()
 : rawPick;
 if (["Wisdom", "Charisma", "Intelligence"].includes(cleaned)) resolvedCastAb = cleaned;
 }
 }
 if (!byName.has(key)) {
 const entry = {
 name: rule?.name || e.power,
 type: pType,
 countsAgainstKnown,
 castingAbility: resolvedCastAb,
 atWill: Boolean(e.atWill),
 freeCasts: e.freeCasts || 0,
 recharge: e.recharge || "",
 noFocusRequired: e.noFocusRequired === true,
 sources: [e.source]
 };
 byName.set(key, entry);
 if (pType === "Tech") tech.push(entry);
 else force.push(entry);
 } else {
 const existing = byName.get(key);
 if (!countsAgainstKnown) existing.countsAgainstKnown = false;
 if (e.atWill) existing.atWill = true;
 if (e.noFocusRequired === true) existing.noFocusRequired = true;
 if (resolvedCastAb && !existing.castingAbility) existing.castingAbility = resolvedCastAb;
 existing.sources.push(e.source);
 }
 }
 return { force, tech, all: [...force, ...tech], nonCountingSet, byName };
}
function resolveAbilityEffectsFromList(effectsList) {
 const all = Array.isArray(effectsList) ? effectsList : [];
 const abilityNames = abilities;
 const normFn = normalizeName;
 const isNum = v => v !== null && v !== undefined && v !== "" && typeof v !== "boolean" && Number.isFinite(Number(v));
 const bonuses = {};
 const floors = {};
 const scoreOverrides = {};
 const caps = {};
 const capDeltas = {};
 let scholarRancorAb = "";
 const _schOverride = all.find(e => e && e.type === "combatTrait" && e.kind === "scholarAbilityOverride" && e.ability);
 if (_schOverride) {
 const normAb = normFn(_schOverride.ability);
 if (normAb === "wisdom") scholarRancorAb = "Wisdom";
 else if (normAb === "charisma") scholarRancorAb = "Charisma";
 }
 const mapAb = (e, ab) => (scholarRancorAb && ab === "Intelligence" && e.source?.kind === "class" && normFn(e.source?.name) === "scholar")
 ? scholarRancorAb : ab;
 for (const e of all) {
 if (!e || !e.type) continue;
 if (e.type === "abilityBonus" && e.ability && isNum(e.value)) {
 const ab = mapAb(e, e.ability);
 bonuses[ab] = (bonuses[ab] || 0) + Number(e.value);
 } else if (e.type === "abilityFloor" && e.ability && isNum(e.floor)) {
 const ab = mapAb(e, e.ability);
 floors[ab] = Math.max(floors[ab] || 0, Number(e.floor));
 } else if (e.type === "abilityFloor" && e.ability && e.floor === "$caScore") {
 const ab = mapAb(e, e.ability);
 scoreOverrides[ab] = { target: "$caScore", exact: Boolean(e.exact) };
 } else if (e.type === "abilityCapRaise") {
 const targets = e.ability === "all" ? abilityNames : (e.ability ? [mapAb(e, e.ability)] : []);
 if (isNum(e.cap)) {
 for (const ab of targets) {
 caps[ab] = Math.max(caps[ab] || 20, Number(e.cap));
 }
 }
 if (isNum(e.capDelta)) {
 for (const ab of targets) {
 capDeltas[ab] = (capDeltas[ab] || 0) + Number(e.capDelta);
 }
 }
 }
 }
 for (const ab of Object.keys(capDeltas)) {
 caps[ab] = (caps[ab] || 20) + capDeltas[ab];
 }
 return { bonuses, floors, scoreOverrides, caps, scholarAbilityOverride: _schOverride ? _schOverride.ability : null };
}
function resolveAbilityEffects(profile, session = null) {
 return resolveAbilityEffectsFromList(collectCharacterEffects(profile, session));
}
function resolveSkillEffects(profile, session, skillName, defaultAbility, conditions = null) {
 profile = profile || { baseScores: {}, scores: {} };
 if (!defaultAbility && skills && skillName) {
 defaultAbility = skills[skillName] || Object.entries(skills).find(([k]) => normalizeName(k) === normalizeName(skillName))?.[1];
 }
 const all = collectCharacterEffects(profile, session);
 const scores = effectiveScores(profile, session);
 const modOf = ab => (conditions)
 ? effectiveModifier(profile, session, ab, conditions)
 : modifier(scores[ab]);
 let effectiveAbility = defaultAbility;
 let overrideSource = "";
 let bestMod = modOf(defaultAbility);
 let forced = false;
 const advantage = [];
 const disadvantage = [];
 const conditional = [];
 const localConditional = [];
 const bonusDice = [];
 let bonus = 0;
 let passiveBonus = 0;
 let rollFloor = 0;
 let rollFloorSource = "";
 let totalFloor = 0;
 let totalFloorSource = "";
 let profRank = 0;
 let halfProficiency = false;
 const _ignoreObtrusive = all.some(x => x.type === "combatTrait" && x.kind === "ignoreObtrusiveShield");
 for (const e of all) {
 const srcLabel = e.source?.name || "Effect";
 if (_ignoreObtrusive && e.suppressibleBy === "ignoreObtrusiveShield") continue;
 if (e.type === "skillAbilityOverride" && normalizeName(e.skill) === normalizeName(skillName) && e.ability) {
 let targetAb = e.ability;
 if (e.ability === "$caAbility") {
 targetAb = scholarCriticalAnalysisAbility(profile, session);
 } else if (e.ability === "$focusAbility") {
 targetAb = monkFocusAbility(profile, session, true);
 } else if (e.ability === "$universalForceAbility") {
 const forceCands = ["Wisdom", "Charisma"];
 for (const ce of all) {
 if (ce.type === "castingMod" && normalizeName(ce.powerType) === "force" && ce.abilityOverride && scores[ce.abilityOverride] !== undefined && !forceCands.includes(ce.abilityOverride)) {
 forceCands.push(ce.abilityOverride);
 }
 }
 targetAb = forceCands.reduce((best, ab) => (modOf(ab) > modOf(best) ? ab : best), forceCands[0]);
 }
 const altMod = modOf(targetAb);
 if (e.mode === "replace") {
 effectiveAbility = targetAb;
 overrideSource = srcLabel;
 bestMod = altMod;
 forced = true;
 } else if (!forced && altMod > bestMod) {
 effectiveAbility = targetAb;
 overrideSource = srcLabel;
 bestMod = altMod;
 }
 } else if (e.type === "conditionalCheckMod") {
 const matchesSkill = e.skills === "all" || (Array.isArray(e.skills) && e.skills.some(s => normalizeName(s) === normalizeName(skillName)));
 const matchesAb = !e.skills && e.ability && normalizeName(e.ability) === normalizeName(defaultAbility);
 if (!matchesSkill && !matchesAb) continue;
 const scaledCheckRawVal = _resolveEffectCastValue(e, profile);
 const scaledCheckNum = scaledCheckRawVal !== null ? Number(scaledCheckRawVal) : NaN;
 let sizeBonusNum = NaN;
 if (e.bonusBySize && typeof e.bonusBySize === "object") {
 const rawSz = String(profile?.statblock?.size || profile?.size || session?.size || "Medium").trim().toLowerCase();
 const hit = Object.entries(e.bonusBySize).find(([k, v]) => String(k).trim().toLowerCase() === rawSz && Number.isFinite(Number(v)));
 if (hit) sizeBonusNum = Number(hit[1]);
 }
 if (!e.condition && !e.scaledCondition) {
 if (e.mode === "advantage") advantage.push(srcLabel);
 else if (e.mode === "disadvantage") disadvantage.push(srcLabel);
 else if (e.mode === "bonus") {
 const _uf = e.valueFormula || e.bonusFormula || "";
 if (Number.isFinite(scaledCheckNum)) bonus += scaledCheckNum;
 else if (Number.isFinite(sizeBonusNum)) bonus += sizeBonusNum;
 else if (Number.isFinite(e.value)) bonus += e.value;
 else if (_uf === "halfForceMod") bonus += Math.max(1, Math.floor(Math.max(modOf("Wisdom"), modOf("Charisma")) / 2));
 else if (_uf === "wisChaMod") bonus += Math.max(1, modOf("Wisdom"), modOf("Charisma"));
 else if (_uf === "strMod") bonus += modOf("Strength");
 else if (_uf === "caMod") {
 const caAb = scholarCriticalAnalysisAbility(profile, session);
 bonus += Math.max(1, modOf(caAb));
 } else if (_uf === "halfCaMod") {
 const caAb = scholarCriticalAnalysisAbility(profile, session);
 bonus += Math.max(1, Math.floor(Math.max(1, modOf(caAb)) / 2));
 }
 } else if (e.mode === "die") {
 let dVal = (scaledCheckRawVal || e.value) ? resolveScaledDieValue(scaledCheckRawVal || String(e.value), e.scaling, e.source, profile) : "";
 if (dVal.includes("{supDie}")) dVal = dVal.replaceAll("{supDie}", (superiorityStats(profile, session)?.size) || "d4");
 if (dVal) bonusDice.push({ die: dVal, source: srcLabel });
 }
 } else {
 let bonusVal = Number.isFinite(scaledCheckNum) ? scaledCheckNum : (Number.isFinite(sizeBonusNum) ? sizeBonusNum : (e.value || 0));
 const _cf = e.valueFormula || e.bonusFormula || "";
 if (e.mode === "bonus" && _cf === "halfForceMod") {
 bonusVal = Math.max(1, Math.floor(Math.max(modOf("Wisdom"), modOf("Charisma")) / 2));
 } else if (e.mode === "bonus" && _cf === "wisChaMod") {
 bonusVal = Math.max(1, modOf("Wisdom"), modOf("Charisma"));
 } else if (e.mode === "bonus" && _cf === "strMod") {
 bonusVal = modOf("Strength");
 } else if (e.mode === "bonus" && _cf === "caMod") {
 const caAb = scholarCriticalAnalysisAbility(profile, session);
 bonusVal = Math.max(1, modOf(caAb));
 } else if (e.mode === "bonus" && _cf === "halfCaMod") {
 const caAb = scholarCriticalAnalysisAbility(profile, session);
 bonusVal = Math.max(1, Math.floor(Math.max(1, modOf(caAb)) / 2));
 }
 const rawDieSource = scaledCheckRawVal || (e.value ? String(e.value) : "");
 let dieVal = (e.mode === "die" && rawDieSource) ? resolveScaledDieValue(rawDieSource, e.scaling, e.source, profile) : "";
 let condText = _resolveEffectCastText(e, "scaledCondition", "condition", profile, session);
 if (dieVal.includes("{supDie}") || condText.includes("{supDie}")) {
 const sDie = (superiorityStats(profile, session)?.size) || "d4";
 dieVal = dieVal.replaceAll("{supDie}", sDie);
 condText = condText.replaceAll("{supDie}", sDie);
 }
 if (e.mode === "die" && dieVal && (e.source?.kind === "activePower" || Boolean(e.when?.activeEffect))) {
 bonusDice.push({ die: dieVal, source: srcLabel });
 }
 const prefix = e.mode === "advantage" ? "Advantage"
 : e.mode === "disadvantage" ? "Disadvantage"
 : e.mode === "expertise" ? "Expertise"
 : e.mode === "noDisadvantage" ? "No disadvantage"
 : e.mode === "note" ? "Note"
 : e.mode === "bonus" ? signed(bonusVal)
 : (dieVal ? `+${dieVal}` : "Modifier");
 const _isBroadSkill = isBroadSkillEffect(e);
 if (!mergePropertyModifier(conditional, prefix + ": " + condText, e, all)) {
 const msg = prefix + ": " + condText + " (" + srcLabel + ")";
 conditional.push(msg);
 if (!_isBroadSkill) localConditional.push(msg);
 } else if (!_isBroadSkill) {
 mergePropertyModifier(localConditional, prefix + ": " + condText, e, all);
 }
 }
 } else if (e.type === "proficiency" && e.kind === "skill") {
 if (e.when?.ability && normalizeName(e.when.ability) !== normalizeName(defaultAbility)) continue;
 if (e.target === "all" || normalizeName(e.target) === normalizeName(skillName)) {
 if (e.rank === 0.5) halfProficiency = true;
 else if (Number.isFinite(e.rank)) profRank = Math.max(profRank, e.rank);
 }
 } else if (e.type === "rollFloor" && (e.scope === "skill" || e.scope === "d20")) {
 if (e.ability && normalizeName(e.ability) !== normalizeName(defaultAbility)) continue;
 if (Array.isArray(e.abilities) && e.abilities.length && !e.abilities.some(a => normalizeName(a) === normalizeName(defaultAbility))) continue;
 if (Array.isArray(e.skills) && e.skills.length && !e.skills.some(sk => normalizeName(sk) === normalizeName(skillName))) continue;
 if (Number.isFinite(e.minRoll) && !e.condition) {
 if (!e.filter || normalizeName(e.filter) === normalizeName(skillName)) {
 const profOk = !e.requiresProficiency || (effectiveTraining(profile, session)?.[skillName] >= 1);
 if (profOk && e.minRoll > rollFloor) {
 rollFloor = e.minRoll;
 rollFloorSource = (e.source?.kind === "class" && e.requiresProficiency) ? "Reliable Talent" : srcLabel;
 }
 }
 } else if (e.condition) {
 const condTxt = _interp(e.condition, profile, session, _effectInterpOpts(e));
 const cleanCond = String(condTxt || "").replace(/\.+$/, "");
 const msg = (Number.isFinite(e.minRoll) && e.minRoll > 0)
 ? `Treat d20 rolls below ${e.minRoll} as ${e.minRoll} ${/^(?:while|when|if)\b/i.test(cleanCond) ? cleanCond : ("on " + cleanCond)} (${srcLabel}).`
 : `${condTxt} (${srcLabel})`;
 conditional.push(msg);
 if (!isBroadSkillEffect(e)) localConditional.push(msg);
 }
 } else if (e.type === "rollFloor" && normalizeName(e.scope) === "strength check" && normalizeName(defaultAbility) === "strength") {
 const floorVal = normalizeName(e.minRoll) === "strength score" ? Number(scores.Strength || 10) : Number(e.minRoll);
 if (Number.isFinite(floorVal) && floorVal > totalFloor) {
 totalFloor = floorVal;
 totalFloorSource = srcLabel === "Berserker" ? "Indomitable Might" : srcLabel;
 }
 } else if (e.type === "rerollRule" && (e.scope === "skill" || e.scope === "d20")) {
 const abMatches = !Array.isArray(e.abilities) || !e.abilities.length
 || e.abilities.some(a => normalizeName(a) === normalizeName(defaultAbility) || normalizeName(a) === normalizeName(effectiveAbility));
 const skMatches = !Array.isArray(e.skills) || !e.skills.length
 || e.skills.some(s => normalizeName(s) === normalizeName(skillName));
 if (abMatches && skMatches) {
 const msg = formatRerollRuleNote(e, profile, session, "ability check");
 conditional.push(msg);
 if (!isBroadSkillEffect(e)) localConditional.push(msg);
 }
 } else if (e.type === "passiveMod" && normalizeName(e.skill) === normalizeName(skillName) && Number.isFinite(e.bonus)) {
 passiveBonus += e.bonus;
 } else if (e.type === "contextualNote" && e.surface === "skills") {
 if (Array.isArray(e.skills) && e.skills.length && e.skills.some(s => normalizeName(s) === normalizeName(skillName))) {
 const txt = _interp(e.text, profile, session, _effectInterpOpts(e));
 const sameTitle = e.title && normalizeName(e.title) === normalizeName(srcLabel);
 const msg = sameTitle ? `${e.title}: ${txt}` : `${e.title ? e.title + ": " : ""}${txt} (${srcLabel})`;
 conditional.push(msg);
 if (!isBroadSkillEffect(e)) localConditional.push(msg);
 }
 }
 }
 return {
 effectiveAbility,
 overrideSource,
 bonus,
 bonusDice,
 advantage,
 disadvantage,
 conditional,
 localConditional,
 rollFloor,
 rollFloorSource,
 totalFloor,
 totalFloorSource,
 passiveBonus,
 profRank,
 halfProficiency
 };
}
function mergePropertyModifier(conditional, text, effect, all, suffix = "") {
 if (!effect.groupPropertySources || effect.source?.kind !== "property" || !effect.source.itemName) return false;
 const names = all.filter(other => other.type === effect.type && other.source?.kind === "property" &&
 other.source.name === effect.source.name && other.mode === effect.mode && other.condition === effect.condition &&
 other.value === effect.value).map(other => other.source.itemName).filter(Boolean);
 const message = text + " (" + [...new Set(names)].join(", ") + " · " + effect.source.name + ")" + suffix;
 if (!conditional.includes(message)) conditional.push(message);
 return true;
}
function resolveSaveAbilityAddMod(e, profile, session, saveAbility = "", defaultMinValue = 0) {
 if (!e || e.mode !== "abilityAdd" || !e.ability) {
 return { excluded: false, ability: "", bonus: 0 };
 }
 const effAb = e.ability === "$caAbility"
 ? (scholarCriticalAnalysisAbility(profile, session))
 : e.ability;
 if (saveAbility && e.excludeSameAbility && normalizeName(effAb) === normalizeName(saveAbility)) {
 return { excluded: true, ability: effAb, bonus: 0 };
 }
 const scSave = (profile) ? effectiveScores(profile, session) : (profile?.scores || {});
 const rawAbMod = modifier(scSave[effAb] || 10);
 const scaledMod = e.half ? Math.floor(rawAbMod / 2) : rawAbMod;
 const minV = Number.isFinite(e.minValue) ? e.minValue : defaultMinValue;
 return { excluded: false, ability: effAb, bonus: Math.max(minV, scaledMod) };
}
function resolveSaveEffects(profile, session, ability) {
 const all = collectCharacterEffects(profile, session);
 let bonus = 0;
 const bonusSources = [];
 const advantage = [];
 const disadvantage = [];
 const conditional = [];
 const localConditional = [];
 let rollFloor = 0;
 let rollFloorSource = "";
 let concentrationAdv = false;
 let concentrationBonus = 0;
 let concentrationRollFloor = 0;
 let halfPositiveMod = false;
 const swapAbilities = [];
 const saveBonusDice = [];
 const saveBonusDieEntries = [];
 let noDisadvantage = false;
 for (const e of all) {
 const srcLabel = e.source?.name || "Effect";
 if (e.type === "saveMod") {
 const matches = e.abilities === "all" || (Array.isArray(e.abilities) && e.abilities.some(a => normalizeName(a) === normalizeName(ability) || normalizeName(a) === "all"));
 if (!matches) continue;
 if (e.shieldAcBonus) {
 const arm = armorStats(profile, session);
 const shBonus = arm ? (Number(arm.shieldBonus) || 0) : (Number(equippedRule(session, "shield")?.ac) || 0);
 const cSt = conditionState(session, profile);
 if (shBonus > 0 && !(cSt && cSt.incapacitated)) {
 const msg = `${srcLabel}: +${shBonus} shield bonus to ${ability} saves vs powers and harmful effects.`;
 conditional.push(msg);
 localConditional.push(msg);
 }
 continue;
 }
 const scaledSaveRawVal = _resolveEffectCastValue(e, profile);
 const scaledSaveNum = scaledSaveRawVal !== null ? Number(scaledSaveRawVal) : NaN;
 if (!e.condition && !e.scaledCondition) {
 if (e.mode === "advantage") advantage.push(srcLabel);
 else if (e.mode === "disadvantage") disadvantage.push(srcLabel);
 else if (e.mode === "noDisadvantage") noDisadvantage = true;
 else if (e.mode === "bonus" && (Number.isFinite(scaledSaveNum) || Number.isFinite(e.value))) {
 const bv = Number.isFinite(scaledSaveNum) ? scaledSaveNum : e.value;
 bonus += bv;
 if (bv) bonusSources.push({ label: srcLabel, value: bv, source: e.source || srcLabel });
 } else if (e.mode === "abilityAdd" && e.ability) {
 const abAdd = resolveSaveAbilityAddMod(e, profile, session, ability, 0);
 if (!abAdd.excluded && abAdd.bonus !== 0) {
 bonus += abAdd.bonus;
 bonusSources.push({ label: srcLabel + " (" + abAdd.ability + ")", value: abAdd.bonus, source: e.source || srcLabel });
 }
 } else if (e.mode === "swap" && e.ability) {
 const swapAb=_resSaveAb(e.ability,profile,session);
 if (swapAb) swapAbilities.push({ ability: swapAb, source: srcLabel });
 } else if (e.mode === "die") {
 const sd = resolveScaledDieValue(scaledSaveRawVal || (e.value ? String(e.value) : ""), e.scaling, e.source, profile);
 const raw = sd ? _interp(sd, profile, session, _effectInterpOpts(e)).trim() : "";
 if (raw) {
 const neg = raw[0] === "-" || raw[0] === "−", d = raw.replace(/^[+−-]\s*/, "").trim();
 if (d) { const tok = (neg ? "−" : "+") + d; saveBonusDice.push(tok); saveBonusDieEntries.push({ die: tok, unsignedDie: d, neg, source: srcLabel }); }
 }
 }
 } else {
 const rawSaveDieSrc = scaledSaveRawVal || (e.value ? String(e.value) : "");
 const scaledSaveDie = (e.mode === "die" && rawSaveDieSrc) ? resolveScaledDieValue(rawSaveDieSrc, e.scaling, e.source, profile) : "";
 const rawDieStr = scaledSaveDie
 ? _interp(scaledSaveDie, profile, session, _effectInterpOpts(e)).trim()
 : "";
 const diePrefix = rawDieStr ? (/^[+\-−]/.test(rawDieStr) ? rawDieStr : ("+" + rawDieStr)) : "";
 if (e.mode === "halfPositiveMod") {
 halfPositiveMod = true;
 const msg = `Half positive ${ability} modifier (rounded down) on ${ability} saves (${srcLabel}).`;
 conditional.push(msg);
 localConditional.push(msg);
 continue;
 }
 let abAddPrefix = "";
 if (e.mode === "abilityAdd" && e.ability) {
 const abAdd = resolveSaveAbilityAddMod(e, profile, session, ability, 0);
 if (abAdd.excluded) continue;
 abAddPrefix = signed(abAdd.bonus);
 }
 const saveNumVal = Number.isFinite(scaledSaveNum) ? scaledSaveNum : (Number.isFinite(e.value) ? e.value : null);
 const prefix = e.mode === "advantage" ? "Advantage"
 : e.mode === "disadvantage" ? "Disadvantage"
 : e.mode === "noDisadvantage" ? "No disadvantage"
 : e.mode === "swap" ? "Substitute"
 : (abAddPrefix || diePrefix || (Number.isFinite(saveNumVal) ? signed(saveNumVal) : "Modifier"));
 const chosenType = session?.combatOptionChoices?.[srcLabel]?.[0] || "chosen-type";
 let condTxt = _resolveEffectCastText(e, "scaledCondition", "condition", profile, session, null, true).replaceAll("{choice}", chosenType);
 condTxt = _interp(condTxt, profile, session, _effectInterpOpts(e));
 const hasParen = /\([^)]+\)\s*$/.test(condTxt);
 const _isBroadSave = isBroadSaveEffect(e);
 if (!mergePropertyModifier(conditional, prefix + " on " + ability + " saves: " + condTxt, e, all, ".")) {
 const msg = prefix + " on " + ability + " saves: " + condTxt + (hasParen ? "" : " (" + srcLabel + ")") + ".";
 conditional.push(msg);
 if (!_isBroadSave) localConditional.push(msg);
 } else if (!_isBroadSave) {
 mergePropertyModifier(localConditional, prefix + " on " + ability + " saves: " + condTxt, e, all, ".");
 }
 }
 } else if (e.type === "concentrationMod" && normalizeName(ability) === "constitution") {
 if (e.advantage) {
 concentrationAdv = true;
 const msg = `Advantage on Constitution saves to maintain concentration (${srcLabel}).`;
 conditional.push(msg);
 localConditional.push(msg);
 }
 let concBonus = Number.isFinite(e.bonus) ? e.bonus : 0;
 if (!Number.isFinite(e.bonus)) {
 if (e.formula === "forceModMin1") {
 const sc = effectiveScores(profile, session);
 concBonus = Math.max(1, modifier(sc.Wisdom), modifier(sc.Charisma));
 } else if (e.formula === "intMod") {
 const sc = effectiveScores(profile, session);
 concBonus = modifier(sc.Intelligence);
 }else if(e.ability){const na=_normalizeSaveModalAbility(e.ability);if(na)concBonus=modifier(effectiveScores(profile,session)[na]??10);}
 }
 if (concBonus) {
 concentrationBonus += concBonus;
 if (!e.note) {
 const fmt = concBonus > 0 ? `+${concBonus}` : `\u2212${Math.abs(concBonus)}`;
 const msg = `${fmt} bonus on Constitution saves to maintain concentration (${srcLabel}).`;
 conditional.push(msg);
 localConditional.push(msg);
 }
 }
 if (e.note) {
 const noteTxt = _interp(e.note, profile, session, _effectInterpOpts(e));
 const msg = `${noteTxt} (${srcLabel}).`;
 conditional.push(msg);
 localConditional.push(msg);
 }
 } else if (e.type === "contextualNote" && e.surface === "saves") {
 if (Array.isArray(e.abilities) && !e.abilities.some(a => normalizeName(a) === normalizeName(ability))) continue;
 const rawTxt = _interp(e.text, profile, session, _effectInterpOpts(e));
 const cleanTxt = String(rawTxt || "").replace(/\.+\s*$/, "");
 const titleHasSrc = Boolean(e.title && normalizeName(e.title).startsWith(normalizeName(srcLabel)));
 const msg = titleHasSrc ? `${e.title}: ${cleanTxt}.` : `${e.title ? e.title + ": " : ""}${cleanTxt} (${srcLabel}).`;
 conditional.push(msg);
 if (!isBroadSaveEffect(e)) localConditional.push(msg);
 } else if (e.type === "rollFloor" && (e.scope === "save" || e.scope === "d20") && Number.isFinite(e.minRoll) && e.minRoll > 0) {
 if (Array.isArray(e.abilities) && e.abilities.length && !e.abilities.some(a => normalizeName(a) === normalizeName(ability))) continue;
 if (!e.condition) {
 if (e.minRoll > rollFloor) {
 rollFloor = e.minRoll;
 rollFloorSource = srcLabel;
 }
 } else {
 const condTxt = _interp(e.condition, profile, session, _effectInterpOpts(e));
 const cleanCond = String(condTxt || "").replace(/\.+$/, "");
 const msg = `Treat d20 rolls below ${e.minRoll} as ${e.minRoll} ${/^(?:while|when|if)\b/i.test(cleanCond) ? cleanCond : ("on " + cleanCond)} (${srcLabel}).`;
 conditional.push(msg);
 if (!isBroadSaveEffect(e)) localConditional.push(msg);
 }
 } else if (e.type === "rollFloor" && e.scope === "concentration" && normalizeName(ability) === "constitution" && Number.isFinite(e.minRoll) && e.minRoll > 0) {
 const condTxt = e.condition
 ? _interp(e.condition, profile, session, _effectInterpOpts(e))
 : "Constitution saving throws to maintain concentration";
 const cleanCond = String(condTxt || "").replace(/\.+$/, "");
 const msg = `Treat d20 rolls below ${e.minRoll} as ${e.minRoll} ${/^(?:while|when|if)\b/i.test(cleanCond) ? cleanCond : ("on " + cleanCond)} (${srcLabel}).`;
 conditional.push(msg);
 localConditional.push(msg);
 if (e.minRoll > concentrationRollFloor) concentrationRollFloor = e.minRoll;
 } else if (e.type === "rerollRule" && (e.scope === "save" || e.scope === "d20")) {
 if (Array.isArray(e.abilities) && e.abilities.length && !e.abilities.some(a => normalizeName(a) === normalizeName(ability))) continue;
 const msg = formatRerollRuleNote(e, profile, session, "saving throw") + ".";
 conditional.push(msg);
 if (!isBroadSaveEffect(e)) localConditional.push(msg);
 }
 }
 return { bonus, bonusSources, advantage, disadvantage, noDisadvantage, conditional, localConditional, rollFloor, rollFloorSource, concentrationAdv, concentrationBonus, concentrationRollFloor, halfPositiveMod, swapAbilities, saveBonusDice, saveBonusDieEntries };
}
function evaluateAcBonusFormula(formula, profile, session = null) {
 const f = String(formula || "").trim();
 if (!f || !profile) return null;
 const sc = (effectiveScores(profile, session)) || profile.scores || {};
 const modOf = ab => modifier(sc[ab] ?? 10);
 if (f === "halfForceMod") {
 return { value: Math.max(1, Math.floor(Math.max(modOf("Wisdom"), modOf("Charisma")) / 2)), abilityOptions: null };
 }
 if (f === "forceModMin1") {
 const wisVal = Math.max(1, modOf("Wisdom"));
 const chaVal = Math.max(1, modOf("Charisma"));
 return {
 value: Math.max(wisVal, chaVal),
 abilityOptions: [
 { ability: "Wisdom", value: wisVal },
 { ability: "Charisma", value: chaVal }
 ]
 };
 }
 if (f === "halfChaMod") {
 const chaHalf = Math.max(0, Math.floor(modOf("Charisma") / 2));
 return { value: chaHalf, abilityOptions: [{ ability: "Charisma", value: chaHalf }] };
 }
 if (f === "halfCaMod") {
 const caAb = scholarCriticalAnalysisAbility(profile, session);
 const val = Math.max(1, Math.floor(Math.max(1, modOf(caAb)) / 2));
 return { value: val, abilityOptions: [{ ability: caAb, value: val }] };
 }
 if (f === "caMod") {
 const caAb = scholarCriticalAnalysisAbility(profile, session);
 const val = Math.max(1, modOf(caAb));
 return { value: val, abilityOptions: [{ ability: caAb, value: val }] };
 }
 if (f === "intMod") {
 const val = Math.max(1, modOf("Intelligence"));
 return { value: val, abilityOptions: [{ ability: "Intelligence", value: val }] };
 }
 if (f === "prof") {
 return { value: Math.max(2, Number(profile?.proficiency) || 2), abilityOptions: null };
 }
 if (f === "halfProf") {
 return { value: Math.max(1, Math.floor((Number(profile?.proficiency) || 2) / 2)), abilityOptions: null };
 }
 if (f === "halfProfUp") {
 return { value: Math.max(1, Math.ceil((Number(profile?.proficiency) || 2) / 2)), abilityOptions: null };
 }
 return null;
}
function formatOrdinalLevel(n) {
 const num = Math.max(0, Math.floor(Number(n) || 0));
 const mod100 = num % 100;
 if (mod100 >= 11 && mod100 <= 13) return num + "th";
 const mod10 = num % 10;
 if (mod10 === 1) return num + "st";
 if (mod10 === 2) return num + "nd";
 if (mod10 === 3) return num + "rd";
 return num + "th";
}
function _isCantripScalingMode(mode) {
 return mode === "cantrip" || mode === "cantrip_dice" || mode === "cantrip_die" || mode === "cantrip_flat" || mode === "cantrip_tiers";
}
function _hasCantripScalingSpec(castScaling) {
 if (!castScaling || typeof castScaling !== "object") return false;
 return Object.values(castScaling).some(s => s && typeof s === "object" && _isCantripScalingMode(String(s.mode || "").trim()));
}
function _hasUpcastScalingSpec(castScaling) {
 if (!castScaling || typeof castScaling !== "object") return false;
 return Object.values(castScaling).some(s => s && typeof s === "object" && !_isCantripScalingMode(String(s.mode || "").trim()));
}
function _resolveScalingTier(tiers, refLvl) {
 if (!Array.isArray(tiers) || !tiers.length) return { matched: false, value: null };
 let matched = false;
 let chosen = null;
 for (const entry of tiers) {
 if (Array.isArray(entry) && entry.length >= 2) {
 if (refLvl >= Number(entry[0])) {
 chosen = entry[1];
 matched = true;
 }
 } else if (entry && typeof entry === "object") {
 const req = Number(entry.level ?? entry.minLevel ?? 0);
 if (refLvl >= req) {
 chosen = entry.value !== undefined ? entry.value : (entry.count !== undefined ? entry.count : (entry.dieSize !== undefined ? entry.dieSize : entry));
 matched = true;
 }
 }
 }
 return { matched, value: chosen };
}
function resolveCastScalingValues(castScaling, castLevel, profile = null) {
 if (!castScaling || typeof castScaling !== "object") return null;
 const hasCastLvl = Number.isFinite(castLevel);
 const rawProfLvl = Number(profile?.level);
 const charLvl = (Number.isFinite(rawProfLvl) && rawProfLvl > 0) ? Math.max(1, rawProfLvl) : 1;
 const cantripSteps = charLvl >= 17 ? 3 : charLvl >= 11 ? 2 : charLvl >= 5 ? 1 : 0;
 const out = {};
 for (const [key, spec] of Object.entries(castScaling)) {
 if (!spec || typeof spec !== "object") continue;
 const mode = String(spec.mode || "").trim();
 const baseLvl = Number.isFinite(spec.baseLevel) ? spec.baseLevel : 1;
 const effLvl = hasCastLvl ? Math.max(baseLvl, castLevel) : baseLvl;
 const every = Number.isFinite(spec.everyLevels) && spec.everyLevels > 0
 ? spec.everyLevels
 : (Number.isFinite(spec.stepLevels) && spec.stepLevels > 0 ? spec.stepLevels : 1);
 const steps = Math.floor(Math.max(0, effLvl - baseLvl) / every);
 if (mode === "upcast_flat") {
 let val = (Number(spec.base) || 0) + steps * (Number(spec.perStep ?? spec.flatPerLevel ?? spec.perStepFlat) || 0);
 if (Number.isFinite(spec.max)) val = Math.min(spec.max, val);
 out[key] = String(val) + (spec.suffix || "");
 } else if (mode === "upcast_ordinal") {
 let val = (Number(spec.base) || 0) + steps * (Number(spec.perStep) || 1);
 if (Number.isFinite(spec.max)) val = Math.min(spec.max, val);
 out[key] = formatOrdinalLevel(val);
 } else if (mode === "upcast_dice" || mode === "upcast") {
 const count = (Number(spec.baseCount) || 1) + steps * (Number(spec.dicePerStep ?? spec.dicePerLevel ?? spec.perStepDice) || 0);
 const die = Number(spec.dieSize) || 6;
 const flat = (Number(spec.flat) || 0) + steps * (Number(spec.flatPerStep ?? spec.flatPerLevel ?? spec.perStepFlat) || 0);
 let s = count + "d" + die;
 if (flat > 0) s += " + " + flat;
 else if (flat < 0) s += " − " + Math.abs(flat);
 out[key] = s + (spec.suffix || "");
 } else if (mode === "upcast_die") {
 const count = Number(spec.baseCount) || 1;
 let die = Number(spec.dieSize) || 4;
 const tier = _resolveScalingTier(spec.tiers, effLvl);
 if (tier.matched) {
 if (typeof tier.value === "string") {
 out[key] = tier.value + (spec.suffix || "");
 continue;
 }
 if (Number.isFinite(Number(tier.value)) && Number(tier.value) > 0) die = Number(tier.value);
 }
 out[key] = count + "d" + die + (spec.suffix || "");
 } else if (mode === "upcast_tiers") {
 const tier = _resolveScalingTier(spec.tiers, effLvl);
 const chosen = tier.matched ? tier.value : (spec.base !== undefined ? spec.base : (spec.baseCount ?? ""));
 if (typeof chosen === "string") {
 out[key] = chosen + (spec.suffix || "");
 } else if (Number.isFinite(Number(chosen))) {
 const num = Number(chosen);
 out[key] = (Number.isFinite(Number(spec.dieSize)) && Number(spec.dieSize) > 0)
 ? (num + "d" + Number(spec.dieSize) + (spec.suffix || ""))
 : (String(num) + (spec.suffix || ""));
 }
 } else if (mode === "cantrip" || mode === "cantrip_dice") {
 const die = Number(spec.dieSize) || 0;
 const tier = _resolveScalingTier(spec.tiers, charLvl);
 if (tier.matched && typeof tier.value === "string") {
 out[key] = tier.value + (spec.suffix || "");
 } else {
 const count = tier.matched && Number.isFinite(Number(tier.value))
 ? Number(tier.value)
 : (Number(spec.baseCount) || 1) + cantripSteps * (Number(spec.dicePerTier ?? spec.perTierAdd ?? spec.perStep) || 1);
 const flat = (Number(spec.flat) || 0) + cantripSteps * (Number(spec.flatPerTier ?? spec.flatPerStep) || 0);
 if (die > 0) {
 let s = count + "d" + die;
 if (flat > 0) s += " + " + flat;
 else if (flat < 0) s += " − " + Math.abs(flat);
 out[key] = s + (spec.suffix || "");
 } else {
 out[key] = String(count) + (spec.suffix || "");
 }
 }
 } else if (mode === "cantrip_die") {
 const count = Number(spec.baseCount) || 1;
 let die = Number(spec.dieSize) || 4;
 const tier = _resolveScalingTier(spec.tiers, charLvl);
 if (tier.matched) {
 if (typeof tier.value === "string") {
 out[key] = tier.value + (spec.suffix || "");
 continue;
 }
 if (Number.isFinite(Number(tier.value)) && Number(tier.value) > 0) die = Number(tier.value);
 } else {
 const dieSeq = Array.isArray(spec.dieSizes) && spec.dieSizes.length ? spec.dieSizes : [4, 6, 8, 10, 12];
 const idx = dieSeq.indexOf(die);
 die = dieSeq[Math.min(dieSeq.length - 1, Math.max(0, idx) + cantripSteps)];
 }
 out[key] = count + "d" + die + (spec.suffix || "");
 } else if (mode === "cantrip_flat") {
 const tier = _resolveScalingTier(spec.tiers, charLvl);
 let val = tier.matched && Number.isFinite(Number(tier.value))
 ? Number(tier.value)
 : (Number(spec.base) || 0) + cantripSteps * (Number(spec.perTierAdd ?? spec.flatPerTier ?? spec.perStep ?? spec.flatPerLevel) || 0);
 if (Number.isFinite(spec.max)) val = Math.min(spec.max, val);
 out[key] = String(val) + (spec.suffix || "");
 } else if (mode === "cantrip_tiers") {
 const tier = _resolveScalingTier(spec.tiers, charLvl);
 const chosen = tier.matched ? tier.value : (spec.base !== undefined ? spec.base : "");
 if (chosen !== "" && chosen !== null && chosen !== undefined) {
 out[key] = (Number.isFinite(Number(chosen)) && Number.isFinite(Number(spec.dieSize)) && Number(spec.dieSize) > 0)
 ? (Number(chosen) + "d" + Number(spec.dieSize) + (spec.suffix || ""))
 : (String(chosen) + (spec.suffix || ""));
 }
 }
 }
 return Object.keys(out).length ? out : null;
}
function formatCastScaledText(template, castScaling, castLevel, fallbackText = "", extraTokens = null, profile = null) {
 const tpl = String(template || "");
 if (!tpl) return String(fallbackText || "");
 const hasCastLvl = Number.isFinite(castLevel);
 const hasProfLvl = Number.isFinite(Number(profile?.level)) && Number(profile.level) > 0;
 const hasCantrip = _hasCantripScalingSpec(castScaling);
 const hasUpcast = _hasUpcastScalingSpec(castScaling);
 if (hasCantrip && !hasUpcast) {
 if (!hasProfLvl && fallbackText) return String(fallbackText);
 } else if (hasCantrip && hasUpcast) {
 if ((!hasCastLvl || !hasProfLvl) && fallbackText) return String(fallbackText);
 } else if (!hasCastLvl && fallbackText) {
 return String(fallbackText);
 }
 const vals = {
 ...(resolveCastScalingValues(castScaling, castLevel, profile) || {}),
 ...(extraTokens && typeof extraTokens === "object" ? extraTokens : {})
 };
 if (!Object.keys(vals).length) return tpl;
 return tpl.replace(/\{([a-zA-Z0-9_]+)\}/g, (m, k) => (Object.prototype.hasOwnProperty.call(vals, k) ? String(vals[k]) : m));
}
function _canApplyEffectCastScaling(castScaling, castLevel, profile = null, extraTokens = null) {
 if (!castScaling && !extraTokens) return false;
 const hasCastLvl = Number.isFinite(castLevel);
 const hasProfLvl = Number.isFinite(Number(profile?.level)) && Number(profile.level) > 0;
 const hasCantrip = _hasCantripScalingSpec(castScaling);
 const hasUpcast = _hasUpcastScalingSpec(castScaling);
 if (hasCantrip && !hasUpcast) return hasProfLvl;
 if (hasCantrip && hasUpcast) return hasCastLvl && hasProfLvl;
 return hasCastLvl;
}
function _resolveEffectCastLevel(e) {
 if (!e || typeof e !== "object") return null;
 if (Number.isFinite(e.source?.castLevel)) return e.source.castLevel;
 if (Number.isFinite(e.castLevel)) return e.castLevel;
 return null;
}
function _resolveEffectCastText(e, scaledField, fallbackField, profile = null, session = null, extraTokens = null, skipInterp = false) {
 const fallback = String(e?.[fallbackField] ?? "");
 const tpl = e?.[scaledField];
 const castLevel = _resolveEffectCastLevel(e);
 let raw = fallback;
 if (tpl && _canApplyEffectCastScaling(e?.castScaling || null, castLevel, profile, extraTokens)) {
 raw = formatCastScaledText(tpl, e?.castScaling || null, castLevel, fallback, extraTokens, profile);
 }
 return skipInterp ? raw : _interp(raw, profile, session, _effectInterpOpts(e));
}
function _resolveEffectCastValue(e, profile = null) {
 if (!e || typeof e !== "object" || e.scaledValue === undefined || e.scaledValue === null || !e.castScaling) return null;
 const castLevel = _resolveEffectCastLevel(e);
 if (!_canApplyEffectCastScaling(e.castScaling, castLevel, profile, null)) return null;
 const resolved = formatCastScaledText(String(e.scaledValue), e.castScaling, castLevel, "", null, profile).trim();
 return resolved || null;
}
function _resolveScaledActionGrantDamage(ag, profile = null, sess = null) {
 const dmg = ag && typeof ag === "object" && ag.damage && typeof ag.damage === "object" ? ag.damage : null;
 if (!dmg) return null;
 const castLevel = _resolveEffectCastLevel(ag);
 const out = { ...dmg };
 const cs = (dmg.castScaling && typeof dmg.castScaling === "object")
 ? dmg.castScaling
 : ((ag.castScaling && typeof ag.castScaling === "object") ? ag.castScaling : null);
 const rawTpl = (dmg.scaledFormula != null && String(dmg.scaledFormula).trim())
 ? String(dmg.scaledFormula)
 : (dmg.formula != null ? String(dmg.formula) : "");
 if (rawTpl && cs && _canApplyEffectCastScaling(cs, castLevel, profile, null)) {
 const resolvedFormula = formatCastScaledText(rawTpl, cs, castLevel, String(dmg.formula || ""), null, profile).trim();
 if (resolvedFormula) out.formula = resolvedFormula;
 }
 const sc = (dmg.scaling && typeof dmg.scaling === "object")
 ? dmg.scaling
 : ((ag.scaling && typeof ag.scaling === "object" && /^upcast/i.test(String(ag.scaling.mode || ag.scaling.kind || ""))) ? ag.scaling : null);
 if (sc && Number.isFinite(castLevel)) {
 const mode = String(sc.mode || sc.kind || "").trim();
 const baseLvl = Number.isFinite(sc.baseLevel) ? sc.baseLevel : 1;
 const effLvl = Math.max(baseLvl, castLevel);
 const every = Number.isFinite(sc.everyLevels) && sc.everyLevels > 0
 ? sc.everyLevels
 : (Number.isFinite(sc.stepLevels) && sc.stepLevels > 0 ? sc.stepLevels : 1);
 const steps = Math.floor(Math.max(0, effLvl - baseLvl) / every);
 if (mode === "upcast" || mode === "upcast_dice") {
 const perStep = Number(sc.perStepDice ?? sc.dicePerLevel ?? sc.dicePerStep ?? sc.perStep ?? 0) || 0;
 const baseDice = Number.isFinite(Number(out.diceCount)) ? Number(out.diceCount) : 0;
 if (perStep && (baseDice > 0 || Number.isFinite(Number(out.dieSize)))) {
 out.diceCount = baseDice + steps * perStep;
 if (!out.dieSize && Number.isFinite(sc.dieSize)) out.dieSize = sc.dieSize;
 }
 const perFlat = Number(sc.perStepFlat ?? sc.flatPerLevel ?? sc.flatPerStep ?? 0) || 0;
 if (perFlat) out.flat = (Number.isFinite(Number(out.flat)) ? Number(out.flat) : 0) + steps * perFlat;
 } else if (mode === "upcast_flat") {
 const perFlat = Number(sc.perStepFlat ?? sc.flatPerLevel ?? sc.flatPerStep ?? sc.perStep ?? 0) || 0;
 if (perFlat) out.flat = (Number.isFinite(Number(out.flat)) ? Number(out.flat) : 0) + steps * perFlat;
 } else if (mode === "upcast_die" && Array.isArray(sc.tiers)) {
 for (const entry of sc.tiers) {
 if (Array.isArray(entry) && entry.length >= 2 && effLvl >= Number(entry[0])) out.dieSize = Number(entry[1]);
 }
 } else if (mode === "upcast_tiers" && Array.isArray(sc.tiers)) {
 for (const entry of sc.tiers) {
 if (Array.isArray(entry) && entry.length >= 2 && effLvl >= Number(entry[0])) {
 out.formula = String(entry[1]);
 } else if (entry && typeof entry === "object" && effLvl >= Number(entry.minLevel ?? 0)) {
 if (entry.formula != null) out.formula = String(entry.formula);
 if (Number.isFinite(Number(entry.diceCount))) out.diceCount = Number(entry.diceCount);
 if (Number.isFinite(Number(entry.dieSize))) out.dieSize = Number(entry.dieSize);
 if (Number.isFinite(Number(entry.flat))) out.flat = Number(entry.flat);
 }
 }
 }
 }
 return out;
}
function resolvePassiveRetaliationDamage(pr, profile = null, session = null) {
 const dmg = pr && typeof pr === "object" ? pr.damage : null;
 if (!dmg || typeof dmg !== "object") return null;
 const sc = dmg.scaling && typeof dmg.scaling === "object" ? dmg.scaling : null;
 const mode = String(sc?.mode || sc?.kind || "").trim();
 const baseLvl = Number.isFinite(sc?.baseLevel) ? sc.baseLevel : 1;
 const castLevel = Number.isFinite(pr.source?.castLevel)
 ? pr.source.castLevel
 : (Number.isFinite(pr.castLevel) ? pr.castLevel : null);
 const effLvl = Number.isFinite(castLevel) ? Math.max(baseLvl, castLevel) : baseLvl;
 const every = Number.isFinite(sc?.everyLevels) && sc.everyLevels > 0
 ? sc.everyLevels
 : (Number.isFinite(sc?.stepLevels) && sc.stepLevels > 0 ? sc.stepLevels : 1);
 const steps = Math.floor(Math.max(0, effLvl - baseLvl) / every);
 let flat = Number.isFinite(dmg.flat) ? dmg.flat : 0;
 let diceCount = Number.isFinite(dmg.diceCount) ? dmg.diceCount : 0;
 let dieSize = Number.isFinite(dmg.dieSize) ? dmg.dieSize : 0;
 if (mode === "upcast_flat") {
 const perStep = Number.isFinite(sc.flatPerLevel) ? sc.flatPerLevel : (Number.isFinite(sc.perStepFlat) ? sc.perStepFlat : 0);
 flat += steps * perStep;
 } else if (mode === "upcast") {
 const perStep = Number.isFinite(sc.dicePerLevel) ? sc.dicePerLevel : (Number.isFinite(sc.perStepDice) ? sc.perStepDice : 0);
 diceCount += steps * perStep;
 if (!dieSize && Number.isFinite(sc.dieSize)) dieSize = sc.dieSize;
 } else if (mode === "upcast_die" && Array.isArray(sc.tiers)) {
 for (const entry of sc.tiers) {
 if (Array.isArray(entry) && entry.length >= 2 && effLvl >= Number(entry[0])) dieSize = Number(entry[1]);
 }
 } else if (mode === "cantrip" || mode === "cantrip_flat") {
 const totalLvl = Math.max(1, Number(profile?.level) || 1);
 const tierSteps = totalLvl >= 17 ? 3 : totalLvl >= 11 ? 2 : totalLvl >= 5 ? 1 : 0;
 if (mode === "cantrip_flat") flat += tierSteps * (Number(sc.flatPerStep ?? sc.flatPerLevel) || 0);
 else diceCount += tierSteps * (Number(sc.dicePerStep ?? sc.dicePerLevel) || 1);
 }
 let abMod = null;
 if (dmg.addAbilityMod && profile) {
 const scores = effectiveScores(profile, session);
 const scVal = scores && scores[dmg.addAbilityMod];
 if (Number.isFinite(scVal)) abMod = modifier(scVal);
 }
 let formula = "";
 if (diceCount > 0 && dieSize > 0) {
 const totalFlat = flat + (abMod !== null ? abMod : 0);
 formula = diceCount + "d" + dieSize + (totalFlat > 0 ? " + " + totalFlat : (totalFlat < 0 ? " − " + Math.abs(totalFlat) : ""));
 if (abMod !== null) flat = totalFlat;
 } else if (flat > 0 || (abMod !== null && !(typeof dmg.formula === "string" && dmg.formula.trim()))) {
 const totalFlat = flat + (abMod !== null ? abMod : 0);
 if (abMod !== null) flat = totalFlat;
 formula = String(totalFlat);
 } else if (typeof dmg.formula === "string" && dmg.formula.trim()) {
 formula = dmg.formula.trim();
 if (abMod !== null && abMod !== 0) {
 formula += abMod > 0 ? " + " + abMod : " − " + Math.abs(abMod);
 }
 }
 const damageType = String(dmg.damageType || "").trim();
 const label = [formula, damageType].filter(Boolean).join(" ").trim();
 return { flat, diceCount, dieSize, formula, damageType, label, castLevel };
}
function buildPassiveRetaliationPillLabel(pr) {
 if (!pr || typeof pr !== "object") return "";
 const rd = pr.resolvedDamage || resolvePassiveRetaliationDamage(pr);
 if (!rd || !rd.label) return "";
 const trig = pr.trigger === "anyHit" ? "to attackers"
 : pr.trigger === "touch" ? "on touch"
 : pr.trigger === "grappleEndOfTurn" ? "to grappler"
 : "to melee attacker";
 const rng = Number.isFinite(pr.maxRangeFeet) && pr.maxRangeFeet > 0 ? " (≤" + pr.maxRangeFeet + " ft)" : "";
 return (rd.label + " " + trig + rng).trim();
}
function _interp(s, p, sess, o = null) { const r = String(s ?? ""); return interpolateRuleTokens(r, p, sess, o); }
function _effectInterpOpts(e, x = null) {
 const s = e?.source, power = x?.power || ((s?.kind === "power" || s?.kind === "activePower") && s?.name ? powerRule(s.name) : null) || null;
 const alignment = x?.alignment || e?.alignment || power?.alignment || "", forceAbility = x?.forceAbility || e?.forceAbility || "", choice = x?.choice || e?.choice || s?.choice || "";
 return (power || alignment || forceAbility || choice) ? { power, alignment, forceAbility, choice } : null;
}
function resolveAnimatedWeaponTokens(entry = null, power = null, profile = null, session = null) {
 const rawList = Array.isArray(entry?.animatedWeapons) ? entry.animatedWeapons.filter(w => w && w.name) : [];
 const defaultWeaponName = power?.weaponSelectSpec?.filter === "lightOrVibro" ? "light-/vibroweapon" : "animated weapon";
 if (!rawList.length) {
 return {
 hasAnimatedWeapons: false,
 animatedWeaponName: defaultWeaponName,
 animatedWeaponDamageType: "weapon",
 animatedWeaponsSummary: ""
 };
 }
 const invById = new Map();
 for (const eq of (session?.equipped || [])) {
 if (eq && eq.id && !eq.stored && (eq.quantity === undefined || Number(eq.quantity) > 0)) invById.set(eq.id, eq);
 }
 const byKey = new Map();
 const dmgTypes = [];
 for (const sel of rawList) {
 const isInv = sel.source !== "adhoc";
 const liveItem = isInv ? invById.get(sel.itemId || sel.id) : null;
 const liveRule = liveItem
 ? (activeWeaponRule(liveItem)?.rule || (itemRule(liveItem.name, liveItem)))
 : (liveItem ? itemRule(liveItem.name, liveItem) : null);
 const nm = String(liveItem?.name || sel.name || "").trim();
 if (!nm) continue;
 const dt = String(liveRule?.damageType || liveRule?.damage || sel.damageType || "kinetic").trim().toLowerCase() || "kinetic";
 const normKey = (normalizeName(nm)) + "|" + dt;
 if (byKey.has(normKey)) byKey.get(normKey).count++;
 else byKey.set(normKey, { name: nm, damageType: dt, count: 1 });
 if (!dmgTypes.includes(dt)) dmgTypes.push(dt);
 }
 const groups = [...byKey.values()];
 if (!groups.length) {
 return {
 hasAnimatedWeapons: false,
 animatedWeaponName: defaultWeaponName,
 animatedWeaponDamageType: "weapon",
 animatedWeaponsSummary: ""
 };
 }
 return {
 hasAnimatedWeapons: true,
 animatedWeaponName: groups.map(g => (g.count > 1 ? g.count + "× " : "") + g.name).join(", "),
 animatedWeaponDamageType: dmgTypes.join("/"),
 animatedWeaponsSummary: groups.map(g => (g.count > 1 ? g.count + "× " : "") + g.name + " (" + g.damageType + ")").join(", ")
 };
}
function resolveTurnTriggerText(trig, profile = null, session = null, opts = null) {
 if (!trig || typeof trig !== "object") return "";
 const power = opts?.power || null;
 const entry = opts?.entry || null;
 const castLevel = Number.isFinite(opts?.castLevel)
 ? opts.castLevel
 : (Number.isFinite(entry?.castLevel) ? entry.castLevel : (Number.isFinite(power?.level) ? power.level : null));
 const animTokens = resolveAnimatedWeaponTokens(entry, power, profile, session);
 const extraTokens = {
 animatedWeaponName: animTokens.animatedWeaponName,
 animatedWeaponDamageType: animTokens.animatedWeaponDamageType,
 animatedWeaponsSummary: animTokens.animatedWeaponsSummary
 };
 const fallback = String(trig.note || "").trim();
 let raw = fallback;
 if (trig.scaledNote) {
 const canScale = trig.castScaling
 ? _canApplyEffectCastScaling(trig.castScaling, castLevel, profile, null)
 : (animTokens.hasAnimatedWeapons || Number.isFinite(castLevel));
 if (canScale) {
 raw = formatCastScaledText(trig.scaledNote, trig.castScaling || null, castLevel, fallback, extraTokens, profile);
 }
 } else if (raw.includes("{animatedWeapon")) {
 raw = formatCastScaledText(raw, trig.castScaling || null, castLevel, fallback, extraTokens, profile);
 }
 const trigOpts = trig.castScaling && !opts?.castScaling ? (opts ? { ...opts, castScaling: trig.castScaling } : { castScaling: trig.castScaling }) : opts;
 return _interp(raw, profile, session, trigOpts);
}
function resolvePowerActiveEffectReadout(power, entry = null, profile = null, session = null) {
 if (!power || typeof power !== "object") return [];
 const eff = power.effects && typeof power.effects === "object" ? power.effects : null;
 const castLevel = Number.isFinite(entry?.castLevel) ? entry.castLevel : (Number.isFinite(power.level) ? power.level : null);
 const interpOpts = _effectInterpOpts(entry, { power, alignment: power.alignment || "", choice: entry?.choice || "" });
 const animTokens = resolveAnimatedWeaponTokens(entry, power, profile, session);
 const extraTokens = {
 animatedWeaponName: animTokens.animatedWeaponName,
 animatedWeaponDamageType: animTokens.animatedWeaponDamageType,
 animatedWeaponsSummary: animTokens.animatedWeaponsSummary
 };
 if (eff?.activeNote) {
 const canScale = eff.castScaling
 ? _canApplyEffectCastScaling(eff.castScaling, castLevel, profile, null)
 : (animTokens.hasAnimatedWeapons || Number.isFinite(castLevel));
 if (canScale) {
 let txt = formatCastScaledText(eff.activeNote, eff.castScaling || null, castLevel, "", extraTokens, profile);
 txt = _interp(txt, profile, session, interpOpts);
 if (txt.trim()) return [txt.trim()];
 }
 }
 const rawNotes = Array.isArray(eff?.notes) ? eff.notes.filter(Boolean) : [];
 return rawNotes.map(n => {
 const withAnim = String(n).includes("{animatedWeapon")
 ? formatCastScaledText(String(n), null, castLevel, "", extraTokens, profile)
 : String(n);
 return _interp(withAnim, profile, session, interpOpts);
 });
}
function resolveDefenseEffects(profile, session = null) {
 const all = collectCharacterEffects(profile, session);
 const resistances = [];
 const immunities = [];
 const vulnerabilities = [];
 const damageReductions = [];
 const conditionImmunities = [];
 const conditionRules = [];
 const senses = [];
 const speeds = [];
 const acFormulas = [];
 const acBonuses = [];
 const combatTraits = [];
 const biologyRules = [];
 const passiveRetaliations = [];
 let carryMultiplier = 1;
 const weightMultipliers = [];
 for (const e of all) {
 const srcLabel = e.source?.name || "Effect";
 if (e.type === "defense" && e.damageType) {
 const defCond = _resolveEffectCastText(e, "scaledCondition", "condition", profile, session);
 const defExtra = {
 ...(e.sourceFilter ? { sourceFilter: e.sourceFilter } : {}),
 ...(Array.isArray(e.bypass) && e.bypass.length ? { bypass: [...e.bypass] } : {})
 };
 if (e.kind === "resistance") resistances.push({ damageType: e.damageType, condition: defCond, ...defExtra, source: srcLabel, sourceObj: e.source || null });
 else if (e.kind === "immunity") immunities.push({ damageType: e.damageType, condition: defCond, ...defExtra, source: srcLabel, sourceObj: e.source || null });
 else if (e.kind === "vulnerability") vulnerabilities.push({ damageType: e.damageType, condition: defCond, ...defExtra, source: srcLabel, sourceObj: e.source || null });
 } else if (e.type === "damageReduction") {
 damageReductions.push({ ...e, source: srcLabel, sourceObj: e.source || null });
 } else if (e.type === "passiveRetaliation") {
 const resolvedDamage = resolvePassiveRetaliationDamage(e, profile, session);
 const prCastLevel = Number.isFinite(e.source?.castLevel) ? e.source.castLevel : null;
 const prExtraTokens = resolvedDamage ? { retaliationDamage: resolvedDamage.formula, retaliationLabel: resolvedDamage.label } : null;
 const prNote = _resolveEffectCastText(e, "scaledNote", "note", profile, session, prExtraTokens);
 const prEntry = {
 ...e,
 trigger: e.trigger || "meleeHit",
 resolvedDamage,
 castLevel: prCastLevel,
 note: prNote,
 source: srcLabel,
 sourceObj: e.source || null
 };
 prEntry.pillLabel = buildPassiveRetaliationPillLabel(prEntry);
 passiveRetaliations.push(prEntry);
 } else if (e.type === "conditionImmunity" && e.condition) {
 conditionImmunities.push({ condition: e.condition, mode: e.mode || "immune", source: srcLabel, sourceObj: e.source || null });
 } else if (e.type === "conditionRule" && e.condition) {
 const condList = Array.isArray(e.condition) ? e.condition.filter(Boolean) : [e.condition];
 const noteTxt = _resolveEffectCastText(e, "scaledNote", "note", profile, session);
 const pillTxt = (e.scaledPillLabel || e.pillLabel)
 ? _resolveEffectCastText(e, "scaledPillLabel", "pillLabel", profile, session).trim()
 : "";
 const ruleEntry = {
 ...e,
 conditions: condList,
 note: noteTxt,
 ...(pillTxt ? { pillLabel: pillTxt } : {}),
 source: srcLabel,
 sourceObj: e.source || null
 };
 conditionRules.push(ruleEntry);
 const appliesToSelf = !e.targetScope || e.targetScope === "self" || e.targetScope === "selfOrAllies" || e.targetScope === "selfAndAllies";
 if ((e.mode === "immunity" || e.mode === "advantage") && appliesToSelf) {
 const mappedMode = e.mode === "advantage" ? "advantage" : "immune";
 for (const cName of condList) {
 conditionImmunities.push({ condition: cName, mode: mappedMode, source: srcLabel, sourceObj: e.source || null });
 }
 }
 } else if (e.type === "sense" && e.kind) {
 const senseNote = (e.scaledNote || e.note) ? _resolveEffectCastText(e, "scaledNote", "note", profile, session) : (e.note || "");
 senses.push({ kind: e.kind, range: e.range || 0, rangePerProf: e.rangePerProf || 0, extendRange: e.extendRange || 0, extend: Boolean(e.extend), halfStack: Boolean(e.halfStack), note: senseNote, source: srcLabel, sourceObj: e.source || null });
 } else if (e.type === "speed") {
 speeds.push({ ...e, source: srcLabel, sourceObj: e.source || null });
 } else if (e.type === "acFormula") {
 acFormulas.push({ ...e, source: srcLabel, sourceObj: e.source || null });
 } else if (e.type === "acBonus" && (Number.isFinite(e.value) || (e.castScaling && e.scaledValue !== undefined && e.scaledValue !== null) || e.formula === "halfForceMod" || e.formula === "forceModMin1" || e.formula === "halfChaMod" || e.formula === "halfCaMod" || e.formula === "caMod" || e.formula === "prof" || e.formula === "halfProf" || e.formula === "halfProfUp" || e.formula === "intMod" || e.valueFromEffect)) {
 const scaledAcRaw = _resolveEffectCastValue(e, profile);
 const scaledAcNum = scaledAcRaw !== null ? Number(scaledAcRaw) : NaN;
 let val = Number.isFinite(scaledAcNum) ? scaledAcNum : e.value;
 const acCondTxt = (e.scaledCondition || e.condition)
 ? _resolveEffectCastText(e, "scaledCondition", "condition", profile, session)
 : "";
 const acNoteTxt = (e.scaledNote || e.note)
 ? _resolveEffectCastText(e, "scaledNote", "note", profile, session)
 : "";
 let abilityOptions = null;
 if (!Number.isFinite(val) && e.valueFromEffect && session) {
 const effKey = normalizeName(e.valueFromEffect);
 const match = (session.effects || []).find(ef => normalizeName(ef.name) === effKey);
 if (match && !acBonuses.some(ab => ab._effectKey === effKey)) {
 val = Math.max(1, Number(match.value) || 1);
 acBonuses.push({ value: val, condition: acCondTxt, ...(acNoteTxt ? { note: acNoteTxt } : {}), source: e.label || srcLabel, sourceObj: e.source || null, _effectKey: effKey });
 }
 continue;
 }
 if (!Number.isFinite(val) && e.formula) {
 const evalRes = evaluateAcBonusFormula(e.formula, profile, session);
 if (evalRes && Number.isFinite(evalRes.value)) {
 val = evalRes.value;
 if (evalRes.abilityOptions) abilityOptions = evalRes.abilityOptions;
 }
 }
 if (Number.isFinite(val)) {
 const entry = {
 value: val,
 condition: acCondTxt,
 ...(acNoteTxt ? { note: acNoteTxt } : {}),
 source: e.label || srcLabel,
 sourceObj: e.source || null,
 ...(e.stackGroup ? { stackGroup: e.stackGroup } : {}),
 ...(e.excludeFormulaAbilities ? { excludeFormulaAbilities: true } : {}),
 ...(abilityOptions ? { abilityOptions } : {})
 };
 if (e.stackGroup) {
 const isCond = Boolean(entry.condition);
 const prevIdx = acBonuses.findIndex(b => b.stackGroup === e.stackGroup && Boolean(b.condition) === isCond);
 if (prevIdx >= 0) {
 if (val > acBonuses[prevIdx].value) acBonuses[prevIdx] = entry;
 } else {
 acBonuses.push(entry);
 }
 } else {
 acBonuses.push(entry);
 }
 }
 } else if (e.type === "combatTrait") {
 const ctNote = (e.scaledNote || e.note) ? _resolveEffectCastText(e, "scaledNote", "note", profile, session) : (e.note || "");
 combatTraits.push({ ...e, ...(ctNote ? { note: ctNote } : {}), source: srcLabel, sourceObj: e.source || null });
 } else if (e.type === "biologyRule") {
 const noteTxt = (e.note)
 ? interpolateRuleTokens(e.note, profile, session, _effectInterpOpts(e))
 : (e.note || "");
 biologyRules.push({ ...e, note: noteTxt, source: srcLabel });
 } else if (e.type === "sizeMod" && Number.isFinite(e.carryMultiplier)) {
 if (e.carryMultiplier === 2) carryMultiplier = carryMultiplier >= 2 ? 3 : 2;
 else carryMultiplier *= e.carryMultiplier;
 } else if (e.type === "weightMultiplier" && Number.isFinite(e.multiplier)) {
 weightMultipliers.push({
 target: e.target || "selfItem",
 multiplier: e.multiplier,
 maxItemWeight: Number.isFinite(e.maxItemWeight) ? e.maxItemWeight : null,
 maxCount: Number.isFinite(e.maxCount) ? e.maxCount : null,
 itemId: e.source?.itemId || "",
 itemName: e.source?.itemName || e.source?.name || "",
 source: srcLabel,
 sourceObj: e.source || null
 });
 }
 }
 const hasTinyTerror = combatTraits.some(ct => ct.kind === "tinyTerror");
 const removesUndersized = combatTraits.some(ct => ct.kind === "removeUndersized");
 let filteredCombatTraits = hasTinyTerror
 ? combatTraits.filter(ct => ct.kind !== "pintsized" && ct.kind !== "puny")
 : [...combatTraits];
 if (hasTinyTerror && !removesUndersized && !filteredCombatTraits.some(ct => ct.kind === "undersized")) {
 filteredCombatTraits.push({
 type: "combatTrait",
 kind: "undersized",
 note: "Undersized: no heavy shields or non-light two-handed martial weapons; versatile martial weapons require two hands",
 source: "Tiny Terror"
 });
 }
 if (removesUndersized) {
 filteredCombatTraits = filteredCombatTraits.filter(ct => ct.kind !== "undersized");
 }
 return {
 resistances, immunities, vulnerabilities, damageReductions, passiveRetaliations, conditionImmunities, conditionRules,
 senses, speeds, acFormulas, acBonuses, combatTraits: filteredCombatTraits, biologyRules,
 carryMultiplier, weightMultipliers
 };
}
function resolveHandCapacity(profile, session) {
 let extraHands = 0, maxActiveHands = null;
 const sources = [];
 for (const ct of ((profile || session) ? resolveDefenseEffects(profile, session)?.combatTraits : null) || []) {
 if (!ct || ct.type !== "combatTrait") continue;
 const delta = Number(ct.extraHands) > 0 ? Math.trunc(Number(ct.extraHands)) : (ct.kind === "fourArmed" ? 2 : ct.kind === "sixArmed" ? 4 : 0);
 if (delta <= 0) continue;
 extraHands += delta;
 const lim = Number(ct.maxActiveHands) > 0 ? Math.trunc(Number(ct.maxActiveHands)) : ((ct.kind === "fourArmed" || ct.kind === "sixArmed") ? 2 : null);
 if (lim) maxActiveHands = maxActiveHands === null ? lim : Math.max(maxActiveHands, lim);
 sources.push({ kind: ct.kind || "extraHands", extraHands: delta, maxActiveHands: lim, source: ct.source || "", sourceObj: ct.sourceObj || null, note: ct.note || "" });
 }
 const rawCapacity = Math.max(2, 2 + extraHands);
 const norm = normalizeHandCapacityOverride;
 const overrideValue = norm(session?.handCapacityOverride) ?? norm(profile?.handCapacityOverride);
 const bypassed = isHandLimitsBypassed(profile, session);
 return { capacity: overrideValue ?? rawCapacity, rawCapacity, base: 2, extraHands, maxActiveHands, sources, bypassed, overridden: Boolean(bypassed || overrideValue !== null), overrideValue };
}
function matchesDefenseFilter(defenseEntry, damageCtx = null) {
 if (!defenseEntry || typeof defenseEntry !== "object") return false;
 const ctx = damageCtx && typeof damageCtx === "object" ? damageCtx : {};
 const isWeapon = Boolean(ctx.isWeapon ?? ctx.weapon);
 const isEnhanced = Boolean(ctx.isEnhanced);
 const isMelee = Boolean(ctx.isMelee);
 const isForcePower = Boolean(ctx.isForcePower || ctx.sourceKind === "forcePower");
 const isTechPower = Boolean(ctx.isTechPower || ctx.sourceKind === "techPower");
 const isTrap = Boolean(ctx.isTrap || ctx.sourceKind === "trap");
 const sf = String(defenseEntry.sourceFilter || "").trim();
 if (sf && sf !== "any") {
 if (sf === "weapons" && !isWeapon) return false;
 if (sf === "unenhancedWeapons" && !(isWeapon && !isEnhanced)) return false;
 if (sf === "enhancedWeapons" && !(isWeapon && isEnhanced)) return false;
 if (sf === "forcePowers" && !isForcePower) return false;
 if (sf === "techPowers" && !isTechPower) return false;
 if (sf === "meleeWeapons" && !(isWeapon && isMelee)) return false;
 if (sf === "traps" && !isTrap) return false;
 }
 if (Array.isArray(defenseEntry.bypass) && defenseEntry.bypass.length) {
 const bypassTags = new Set(
 (Array.isArray(ctx.bypassTags) ? ctx.bypassTags : [])
 .map(t => String(t || "").trim().toLowerCase())
 .filter(Boolean)
 );
 if (isEnhanced) bypassTags.add("enhanced");
 if (isForcePower) { bypassTags.add("force"); bypassTags.add("forcepower"); }
 if (isTechPower) { bypassTags.add("tech"); bypassTags.add("techpower"); }
 if (ctx.damageType) bypassTags.add(String(ctx.damageType).trim().toLowerCase());
 for (const tag of defenseEntry.bypass) {
 const normTag = String(tag || "").trim().toLowerCase();
 if (normTag && bypassTags.has(normTag)) return false;
 }
 }
 return true;
}
function _attackerBypassesDamageType(bypassFlag, damageType) {
 if (!bypassFlag) return false;
 if (bypassFlag === true) return true;
 const dt = String(damageType || "").trim().toLowerCase();
 if (!dt) return false;
 if (typeof bypassFlag === "string") {
 const b = bypassFlag.trim().toLowerCase();
 return b === "all" || b === dt;
 }
 if (Array.isArray(bypassFlag)) {
 return bypassFlag.some(v => {
 const b = String(v || "").trim().toLowerCase();
 return b === "all" || b === dt;
 });
 }
 return false;
}
function evaluateDefenseAgainstDamage(profile, session = null, damageType = "", damageCtx = null) {
 const dt = typeof damageType === "string" ? damageType.trim().toLowerCase() : "";
 const ctx = { ...(damageCtx && typeof damageCtx === "object" ? damageCtx : {}), ...(dt ? { damageType: dt } : {}) };
 const c = (session) ? conditionState(session, profile) : null;
 const defEff = resolveDefenseEffects(profile, session);
 const defProf = defenseProfile(profile, session);
 const resList = resistanceNames(profile, session);
 const ignoreImm = _attackerBypassesDamageType(ctx.ignoresImmunity, dt);
 const ignoreRes = _attackerBypassesDamageType(ctx.ignoresResistance, dt);
 const downgradeImm = _attackerBypassesDamageType(ctx.downgradeImmunityToResistance, dt);
 const matchedImmunities = [];
 const matchedResistances = [];
 const matchedVulnerabilities = [];
 const bypassedDefenses = [];
 const matchesType = (entryType) => {
 const et = String(entryType || "").trim().toLowerCase();
 if (!et) return false;
 if (et === "all" || et === "all damage") return true;
 const exceptMatch = et.match(/^all\s*(?:\(\s*except\s+([^)]+)\)|except\s+(.+))$/);
 if (exceptMatch) {
 const excluded = String(exceptMatch[1] || exceptMatch[2] || "").trim().toLowerCase();
 return Boolean(excluded) && dt !== excluded;
 }
 return Boolean(dt && et === dt);
 };
 let immune = false;
 if (c && ((c.petrified && dt === "poison") || c.immunities?.has("all damage") || (dt && c.immunities?.has(dt)))) {
 immune = true;
 matchedImmunities.push({ damageType: dt || "all", source: "Condition" });
 }
 const baseImmSet = new Set((defProf.immunities || []).map(x => String(x || "").trim().toLowerCase()));
 if (baseImmSet.has("all") || baseImmSet.has("all damage") || (dt && baseImmSet.has(dt))) {
 immune = true;
 matchedImmunities.push({ damageType: dt || "all", source: "Base" });
 }
 for (const im of defEff.immunities || []) {
 if (!matchesType(im.damageType)) continue;
 if (im.condition && !im.sourceFilter && !(Array.isArray(im.bypass) && im.bypass.length)) continue;
 if (matchesDefenseFilter(im, ctx)) {
 immune = true;
 matchedImmunities.push(im);
 } else {
 bypassedDefenses.push({ kind: "immunity", ...im });
 }
 }
 let downgradedFromImmunity = false;
 if (immune && ignoreImm) {
 immune = false;
 bypassedDefenses.push({ kind: "immunity", damageType: dt || "all", reason: "ignoresImmunity" });
 } else if (immune && downgradeImm) {
 immune = false;
 downgradedFromImmunity = true;
 bypassedDefenses.push({ kind: "immunity", damageType: dt || "all", reason: "downgradeImmunityToResistance" });
 }
 let resisted = Boolean(
 damageType === true ||
 downgradedFromImmunity ||
 (c && c.petrified && dt !== "true") ||
 resList.some(r => matchesType(r))
 );
 if (downgradedFromImmunity) {
 matchedResistances.push({ damageType: dt || "all", source: "Downgraded Immunity" });
 }
 for (const r of defEff.resistances || []) {
 if (!matchesType(r.damageType)) continue;
 if (r.condition && !r.sourceFilter && !(Array.isArray(r.bypass) && r.bypass.length)) continue;
 if (matchesDefenseFilter(r, ctx)) {
 resisted = true;
 matchedResistances.push(r);
 } else {
 bypassedDefenses.push({ kind: "resistance", ...r });
 }
 }
 if (resisted && ignoreRes && damageType !== true) {
 resisted = false;
 bypassedDefenses.push({ kind: "resistance", damageType: dt || "all", reason: "ignoresResistance" });
 }
 let vulnerable = Boolean(dt && (defProf.vulnerabilities || []).some(v => String(v || "").trim().toLowerCase() === dt));
 for (const v of defEff.vulnerabilities || []) {
 if (!matchesType(v.damageType)) continue;
 if (v.condition && !v.sourceFilter && !(Array.isArray(v.bypass) && v.bypass.length)) continue;
 if (matchesDefenseFilter(v, ctx)) {
 vulnerable = true;
 matchedVulnerabilities.push(v);
 }
 }
 let damageThreshold = 0;
 for (const ct of defEff.combatTraits || []) {
 if (ct.kind !== "damageThreshold") continue;
 const val = Number(ct.value);
 if (!Number.isFinite(val) || val <= 0) continue;
 if (Array.isArray(ct.damageTypes) && ct.damageTypes.length) {
 const dtMatch = ct.damageTypes.some(t => matchesType(t));
 if (!dtMatch) continue;
 }
 if (val > damageThreshold) damageThreshold = val;
 }
 return {
 immune,
 resisted,
 vulnerable,
 downgradedFromImmunity,
 damageThreshold,
 matchedImmunities,
 matchedResistances,
 matchedVulnerabilities,
 bypassedDefenses
 };
}
function resolveResourceEffects(profile, session = null) {
 const all = collectCharacterEffects(profile, session);
 const pools = [];
 const multiclassScales = [];
 const actionGrants = [];
 const actionUpgrades = [];
 const pointPoolMods = [];
 for (const e of all) {
 if (e.type === "resourcePool") pools.push(e);
 else if (e.type === "multiclassScale") multiclassScales.push(e);
 else if (e.type === "actionGrant") actionGrants.push(e);
 else if (e.type === "actionUpgrade") actionUpgrades.push(e);
 else if (e.type === "pointPoolMod") pointPoolMods.push(e);
 }
 return { pools, multiclassScales, actionGrants, actionUpgrades, pointPoolMods };
}
function _formatRuntimeStateRequirement(stateKey) {
 switch (String(stateKey || "").trim()) {
 case "raging": return "Requires Rage";
 case "frenzied": return "Requires Frenzy";
 case "concentrating": return "Requires Concentration";
 case "concentratingForce": return "Requires Force Concentration";
 case "hasTempHp": return "Requires Temp HP";
 case "substanceHigh": return "Requires Substance High";
 case "ragingOrSubstanceHigh": return "Requires Rage or Substance High";
 case "ragingXorSubstanceHigh": return "Requires Rage or Substance High (not both)";
 case "ragingAndSubstanceHigh": return "Requires Rage and Substance High";
 default: return stateKey ? ("Requires " + stateKey) : "";
 }
}
function evaluateActionGrantRuntimeGate(ag, profile, session = null, ctx = {}) {
 const reasons = [];
 const addReason = msg => {
 const s = String(msg || "").trim();
 if (s && !reasons.includes(s)) reasons.push(s);
 };
 if (!ag || typeof ag !== "object") return { met: true, reasons, reason: "" };
 const when = ag.when && typeof ag.when === "object" ? ag.when : {};
 const reqStates = [];
 if (ag.requiresState) reqStates.push(String(ag.requiresState).trim());
 if (when.state && !reqStates.includes(String(when.state).trim())) reqStates.push(String(when.state).trim());
 for (const st of reqStates) {
 if (!st) continue;
 if (!evaluateEffectWhen({ state: st }, profile, session, ctx)) {
 addReason(_formatRuntimeStateRequirement(st));
 }
 }
 if (when.activeEffect) {
 const reqList = Array.isArray(when.activeEffect) ? when.activeEffect : [when.activeEffect];
 for (const reqName of reqList) {
 if (!reqName) continue;
 const singleWhen = when.activeEffectTarget
 ? { activeEffect: reqName, activeEffectTarget: when.activeEffectTarget }
 : { activeEffect: reqName };
 if (!evaluateEffectWhen(singleWhen, profile, session, ctx)) {
 addReason("Requires " + String(reqName));
 }
 }
 }
 if (when.caTargetMode) {
 if (!evaluateEffectWhen({ caTargetMode: when.caTargetMode }, profile, session, ctx)) {
 const reqList = (Array.isArray(when.caTargetMode) ? when.caTargetMode : [when.caTargetMode])
 .map(m => CA_TARGET_MODE_LABELS[normalizeCriticalAnalysisTargetMode(m, "")] || String(m || "").trim())
 .filter(Boolean);
 addReason("Requires Critical Analysis (" + (reqList.join(" / ") || "Hostile") + ")");
 }
 }
 if (when.notActiveEffect) {
 const blockedList = Array.isArray(when.notActiveEffect) ? when.notActiveEffect : [when.notActiveEffect];
 const activeBlocking = blockedList.filter(name => name && !evaluateEffectWhen({ notActiveEffect: name }, profile, session, ctx));
 if (activeBlocking.length) {
 addReason("Unavailable while " + activeBlocking.join(" / ") + " is active");
 }
 }
 if (Array.isArray(when.notConditions) && when.notConditions.length) {
 if (!evaluateEffectWhen({ notConditions: when.notConditions }, profile, session, ctx)) {
 const blocking = when.notConditions.filter(nc => !evaluateEffectWhen({ notConditions: [nc] }, profile, session, ctx));
 addReason("Unavailable while " + (blocking.length ? blocking.join(" / ") : when.notConditions.join(" / ")));
 }
 }
 if (ag.blockedByHeavyArmor || when.noHeavyArmor === true) {
 const allowsHeavyRage = ag.toggleMode === "rage" && Boolean(
 profile && session &&
 resolveDefenseEffects(profile, session).combatTraits.some(ct => ct.kind === "rageInHeavyArmor")
 );
 if (!allowsHeavyRage && !evaluateEffectWhen({ noHeavyArmor: true }, profile, session, ctx)) {
 addReason("Blocked by heavy armor");
 }
 }
 if (ag.blockedByShield || when.noShield === true) {
 if (!evaluateEffectWhen({ noShield: true }, profile, session, ctx)) {
 addReason("Blocked by equipped shield");
 }
 }
 if (when.noArmor === true && !evaluateEffectWhen({ noArmor: true }, profile, session, ctx)) {
 addReason("Requires no armor");
 }
 if (when.noMediumOrHeavyArmor === true && !evaluateEffectWhen({ noMediumOrHeavyArmor: true }, profile, session, ctx)) {
 addReason("Requires light or no armor");
 }
 if (when.noMediumOrHeavyShield === true && !evaluateEffectWhen({ noMediumOrHeavyShield: true }, profile, session, ctx)) {
 addReason("Blocked by medium or heavy shield");
 }
 if (when.monkMartialArts === true && !evaluateEffectWhen({ monkMartialArts: true }, profile, session, ctx)) {
 addReason("Requires Martial Arts");
 }
 return {
 met: reasons.length === 0,
 reasons,
 reason: reasons.join(" · ")
 };
}
function _isActionGrantActiveToggle(ag, session) {
 if (!ag || !session) return false;
 if (ag.toggleMode === "rage") return Boolean(session.rage);
 if (ag.toggleEffect && typeof ag.toggleEffect === "object" && ag.toggleEffect.name) {
 const names = [ag.toggleEffect.name, ...(Array.isArray(ag.toggleEffect.aliases) ? ag.toggleEffect.aliases : [])]
 .map(n => normalizeName(n))
 .filter(Boolean);
 if ((session.effects || []).some(e => names.includes(normalizeName(e?.name)))) return true;
 const _eqSh = (session.equipped || []).find(eq => eq && eq.equipped && equipmentGroup(itemRule(eq.name, eq)) === "shield");
 if (_eqSh) {
 if (names.includes("shield anchored") && (isShieldItemAnchored(_eqSh, session))) return true;
 if (names.includes("shields interlocked") && (isShieldItemInterlocked(_eqSh, session))) return true;
 if (names.includes("lambent shield light") && (isShieldItemLambentActive(_eqSh, session))) return true;
 }
 return false;
 }
 return false;
}
function collectUnavailableConditionalActionGrants(profile, session = null) {
 if (!profile) return [];
 return _cachedFor("unavailActionGrants", profile, session, () => {
 const sink = [];
 const prev = _unavailableActionGrantSink;
 _unavailableActionGrantSink = sink;
 try {
 _collectCharacterEffectsUncached(profile, session);
 } finally {
 _unavailableActionGrantSink = prev;
 }
 return sink;
 });
}
function actionHasRestrictionBypass(session, candidates, restrictionType = "any") {
 if (!session || !session.elementOverrides) return false;
 if (!Array.isArray(candidates)) return false;
 for (const item of candidates) {
 if (!item || !item.kind) continue;
 const key = item.key || item.name || "";
 const fb = item.fallbackName || item.name || "";
 if (!key && !fb) continue;
 if (hasElementRestrictionBypass(session, item.kind, key, fb, restrictionType)) return true;
 }
 return false;
}
function _actionGrantBypassCandidates(ag, cleanTitle = "") {
 if (!ag || typeof ag !== "object") return [];
 const src = ag.source && typeof ag.source === "object" ? ag.source : {};
 const srcName = src.name || "";
 const rawName = ag.name || srcName || "";
 const out = [];
 if (src.kind && (src.itemId || srcName || rawName)) {
 out.push({ kind: src.kind, key: src.itemId || srcName || rawName, fallbackName: srcName || rawName });
 }
 if (rawName || cleanTitle) {
 out.push({ kind: "action", key: rawName || cleanTitle, fallbackName: cleanTitle || rawName });
 out.push({ kind: "element", key: rawName || cleanTitle, fallbackName: cleanTitle || rawName });
 }
 if (srcName && srcName !== rawName) {
 out.push({ kind: "action", key: srcName, fallbackName: srcName });
 out.push({ kind: "element", key: srcName, fallbackName: srcName });
 }
 return out;
}
function resolveDisplayActionGrants(profile, session = null, opts = {}) {
 if (!profile) return [];
 const hideUnavailable = opts.hideUnavailable !== undefined
 ? Boolean(opts.hideUnavailable)
 : (getHideUnavailableConditionalActions());
 const resEff = resolveResourceEffects(profile, session);
 const activeGrants = resEff.actionGrants || [];
 const out = [];
 const seenKeys = new Set();
 const grantKey = ag => normalizeName(ag?.name || ag?.source?.name || "") + "::" + _normalizeGrantedActionZone(ag?.zone);
 for (const ag of activeGrants) {
 const gate = evaluateActionGrantRuntimeGate(ag, profile, session);
 const activeToggle = _isActionGrantActiveToggle(ag, session);
 const bypassState = actionHasRestrictionBypass(session, _actionGrantBypassCandidates(ag), "state");
 if (!gate.met && !activeToggle && !bypassState && hideUnavailable) continue;
 const key = grantKey(ag);
 seenKeys.add(key);
 out.push({
 ...ag,
 _runtimeGate: gate,
 _conditionalUnavailable: Boolean(!gate.met && !activeToggle && !bypassState)
 });
 }
 const unavail = collectUnavailableConditionalActionGrants(profile, session);
 for (const ag of unavail) {
 const key = grantKey(ag);
 if (seenKeys.has(key)) continue;
 const gate = evaluateActionGrantRuntimeGate(ag, profile, session);
 const activeToggle = _isActionGrantActiveToggle(ag, session);
 const bypassState = actionHasRestrictionBypass(session, _actionGrantBypassCandidates(ag), "state");
 if (hideUnavailable && !activeToggle && !bypassState) continue;
 seenKeys.add(key);
 out.push({
 ...ag,
 _runtimeGate: gate,
 _conditionalUnavailable: Boolean(!gate.met && !activeToggle && !bypassState)
 });
 }
 return out;
}
function canonicalActionKey(name) {
 return normalizeName(String(name || "").replace(/\s*\[[^\]]+\]\s*$/, ""));
}
function canonicalActionBaseKey(name) {
 return normalizeName(
 String(name || "")
 .replace(/\s*·.*$/g, "")
 .replace(/\s*\[[^\]]*\]/g, "")
 .replace(/\s*\([^)]*\)/g, "")
 );
}
function canonicalActionSubKey(name) {
 const raw = String(name || "").trim();
 const colonIdx = raw.indexOf(":");
 if (colonIdx <= 0) return "";
 return canonicalActionBaseKey(raw.slice(colonIdx + 1));
}
function _slugActionToken(value) {
 return normalizeName(value)
 .replace(/[^a-z0-9]+/g, "-")
 .replace(/^-+|-+$/g, "");
}
function _normalizeGrantedActionZone(rawZone) {
 const z = normalizeName(rawZone);
 if (z === "action") return "action";
 if (z === "bonus" || z === "bonusaction" || z === "bonus action") return "bonus";
 if (z === "reaction") return "reaction";
 return "free";
}
function _cleanGrantedActionTitle(rawTitle, srcName) {
 let t = String(rawTitle || srcName || "Action").trim();
 if (srcName) {
 const esc = String(srcName).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
 t = t.replace(new RegExp("\\s*\\(" + esc + "\\)\\s*$", "i"), "").trim();
 }
 return t || srcName || "Action";
}
function buildGrantedActionId(grant, effectiveZone = "") {
 const src = grant?.source && typeof grant.source === "object" ? grant.source : {};
 const srcKind = _slugActionToken(src.kind || "feature") || "feature";
 const srcToken = _slugActionToken(src.statblockId || src.name || grant?.name || "action") || "action";
 const nameToken = _slugActionToken(grant?.name || src.name || "action") || "action";
 const zone = _normalizeGrantedActionZone(effectiveZone || grant?.zone);
 const resToken = grant?.resourceId ? (":" + _slugActionToken(grant.resourceId)) : "";
 return `grant:${srcKind}:${srcToken}:${nameToken}:${zone}${resToken}`;
}
function normalizeActionFallbackCost(raw) {
 if (!raw || typeof raw !== "object") return null;
 const rawPool = String(raw.pool || "").trim().toLowerCase();
 const pool = rawPool === "focus" ? "focus"
 : (rawPool === "force" || rawPool === "forcepoints") ? "force"
 : (rawPool === "tech" || rawPool === "techpoints") ? "tech"
 : (rawPool === "hitdice") ? "hitDice"
 : "";
 if (!pool) return null;
 const amount = Math.max(0, Math.trunc(Number(raw.amount) || 0));
 const rawUntil = String(raw.reducesMaxUntil || "").trim().toLowerCase();
 const reducesMaxUntil = rawUntil === "short" ? "short" : (rawUntil === "long" ? "long" : null);
 const reducesMaxAmount = reducesMaxUntil
 ? (Number.isFinite(Number(raw.reducesMaxAmount)) ? Math.max(0, Math.trunc(Number(raw.reducesMaxAmount))) : amount)
 : 0;
 if (!(amount > 0 || reducesMaxAmount > 0)) return null;
 return { pool, amount, reducesMaxUntil, reducesMaxAmount };
}
function _fallbackPoolLabel(pool, count = 2) {
 if (pool === "focus") return count === 1 ? "Focus point" : "Focus points";
 if (pool === "force") return count === 1 ? "Force point" : "Force points";
 if (pool === "tech") return count === 1 ? "Tech point" : "Tech points";
 if (pool === "hitDice") return count === 1 ? "Hit Die" : "Hit Dice";
 return "points";
}
function applyActionFallbackCost(profile, session, grantedActionOrSpec, opts = {}) {
 if (!profile || !session || typeof session !== "object" || !grantedActionOrSpec || typeof grantedActionOrSpec !== "object") {
 return { ok: false, reason: "Invalid arguments" };
 }
 const fc = normalizeActionFallbackCost(grantedActionOrSpec.fallbackCost || grantedActionOrSpec.grant?.fallbackCost || grantedActionOrSpec);
 if (!fc) return { ok: false, reason: "No valid fallbackCost" };
 const forceSpend = Boolean(opts.force);
 const sourceName = String(opts.source || grantedActionOrSpec.source?.name || grantedActionOrSpec.name || grantedActionOrSpec.title || "Feature").trim() || "Feature";
 const sourceKind = String(opts.sourceKind || grantedActionOrSpec.source?.kind || "").trim();
 if (fc.pool === "focus") {
 const focBefore = focusStats(profile, session);
 const maxBefore = Number(focBefore.focusMax) || 0;
 const remBefore = Number(focBefore.focusRemaining) || 0;
 if (!forceSpend && (remBefore < fc.amount || (fc.reducesMaxAmount > 0 && maxBefore < fc.reducesMaxAmount))) {
 return { ok: false, reason: "Insufficient Focus points", pool: "focus", remaining: remBefore, max: maxBefore };
 }
 if (fc.reducesMaxUntil && fc.reducesMaxAmount > 0) {
 addTempMaxPoolReduction(session, { pool: "focus", amount: fc.reducesMaxAmount, until: fc.reducesMaxUntil, source: sourceName, sourceKind });
 }
 const focAfter = focusStats(profile, session);
 const maxAfter = Number(focAfter.focusMax) || 0;
 const targetRem = Math.max(0, Math.min(maxAfter, remBefore - fc.amount));
 if (!session.spent || typeof session.spent !== "object") session.spent = {};
 session.spent.focus = Math.max(0, maxAfter - targetRem);
 return { ok: true, pool: "focus", spentAmount: fc.amount, maxReducedBy: fc.reducesMaxAmount, reducesMaxUntil: fc.reducesMaxUntil, maxBefore, maxAfter, remainingAfter: targetRem };
 }
 if (fc.pool === "force" || fc.pool === "tech") {
 const isForce = fc.pool === "force";
 const castBefore = castingStats(profile, session);
 const maxBefore = Number(isForce ? castBefore.forceMax : castBefore.techMax) || 0;
 const regRemBefore = Number(isForce ? castBefore.forceRemaining : castBefore.techRemaining) || 0;
 const tempBefore = Number(isForce ? castBefore.tempForce : castBefore.tempTech) || 0;
 const totalRemBefore = regRemBefore + tempBefore;
 if (!forceSpend && (totalRemBefore < fc.amount || (fc.reducesMaxAmount > 0 && maxBefore < fc.reducesMaxAmount))) {
 return { ok: false, reason: "Insufficient " + (isForce ? "Force" : "Tech") + " points", pool: fc.pool, remaining: totalRemBefore, max: maxBefore };
 }
 const fromTemp = Math.min(fc.amount, tempBefore);
 const fromReg = fc.amount - fromTemp;
 if (isForce) session.tempForce = Math.max(0, tempBefore - fromTemp);
 else session.tempTech = Math.max(0, tempBefore - fromTemp);
 if (fc.reducesMaxUntil && fc.reducesMaxAmount > 0) {
 addTempMaxPoolReduction(session, { pool: fc.pool, amount: fc.reducesMaxAmount, until: fc.reducesMaxUntil, source: sourceName, sourceKind });
 }
 const castAfter = castingStats(profile, session);
 const maxAfter = Number(isForce ? castAfter.forceMax : castAfter.techMax) || 0;
 const targetRegRem = Math.max(0, Math.min(maxAfter, regRemBefore - fromReg));
 if (isForce) session.forceUsed = Math.max(0, maxAfter - targetRegRem);
 else session.techUsed = Math.max(0, maxAfter - targetRegRem);
 const remainingAfter = targetRegRem + (isForce ? (session.tempForce || 0) : (session.tempTech || 0));
 return { ok: true, pool: fc.pool, spentAmount: fc.amount, maxReducedBy: fc.reducesMaxAmount, reducesMaxUntil: fc.reducesMaxUntil, maxBefore, maxAfter, remainingAfter };
 }
 if (fc.pool === "hitDice") {
 const hdBefore = hitDiceState(profile, session);
 const remBefore = Number(hdBefore.totalCurrent) || 0;
 const maxBefore = Number(hdBefore.availableHitDiceMax) || 0;
 if (!forceSpend && (remBefore < fc.amount || (fc.reducesMaxAmount > 0 && maxBefore < fc.reducesMaxAmount))) {
 return { ok: false, reason: "Insufficient Hit Dice", pool: "hitDice", remaining: remBefore, max: maxBefore };
 }
 for (let i = 0; i < fc.amount; i++) {
 if (typeof spendAnyHitDie === "function") spendAnyHitDie(session, profile);
 else session.hitDice = Math.max(0, (Number(session.hitDice) || 0) - 1);
 }
 if (fc.reducesMaxUntil && fc.reducesMaxAmount > 0) {
 addTempMaxPoolReduction(session, { pool: "hitDice", amount: fc.reducesMaxAmount, until: fc.reducesMaxUntil, source: sourceName, sourceKind });
 }
 let hdAfter = hitDiceState(profile, session);
 let excessHd = Math.max(0, (Number(hdAfter.totalCurrent) || 0) - (Number(hdAfter.availableHitDiceMax) || 0));
 while (excessHd > 0) {
 if (typeof spendAnyHitDie === "function") spendAnyHitDie(session, profile);
 else session.hitDice = Math.max(0, (Number(session.hitDice) || 0) - 1);
 excessHd--;
 }
 if (typeof hitDiceState === "function") hdAfter = hitDiceState(profile, session);
 else hdAfter.totalCurrent = Math.min(Number(hdAfter.totalCurrent) || 0, Number(hdAfter.availableHitDiceMax) || 0);
 return { ok: true, pool: "hitDice", spentAmount: fc.amount, maxReducedBy: fc.reducesMaxAmount, reducesMaxUntil: fc.reducesMaxUntil, maxBefore, maxAfter: hdAfter.availableHitDiceMax, remainingAfter: hdAfter.totalCurrent };
 }
 return { ok: false, reason: "Unsupported fallback pool" };
}
const WEAPON_RIDER_ATTACK_EVENTS = Object.freeze(new Set(["onAttack", "onHit", "onDamage", "onCrit", "onMiss"]));
const WEAPON_RIDER_NON_WEAPON_EVENTS = Object.freeze(new Set([
 "onTakeDamage", "onSave", "onFailedSave", "onKill", "onRollInitiative",
 "onCombatStart", "onActionUse", "onPowerCast", "onFall"
]));
const WEAPON_RIDER_VALID_PHASES = Object.freeze(new Set(["preAttack", "replaceAttack", "onHit", "onCrit", "onMiss", "onKill", "onTradeoff"]));
const WEAPON_RIDER_VALID_TRADEOFF_KINDS = Object.freeze(new Set(["forgoProficiency", "forgoAdvantage"]));
const WEAPON_RIDER_VALID_FOLLOW_UP_KINDS = Object.freeze(new Set(["rerollSameTarget", "rerollNewTarget", "repeatAttack", "bonusWeaponAttack"]));
function _normalizeFollowUpAttack(rawFollowUp) {
  if (!rawFollowUp || typeof rawFollowUp !== "object" || Array.isArray(rawFollowUp)) return null;
  if (!WEAPON_RIDER_VALID_FOLLOW_UP_KINDS.has(rawFollowUp.kind)) return null;
  const normalized = { kind: rawFollowUp.kind };
  const targetConstraint = rawFollowUp.targetConstraint;
  if (typeof targetConstraint === "string" && targetConstraint.trim()) {
    normalized.targetConstraint = targetConstraint.trim();
  }
  for (const boolKey of ["preserveOriginalModifiers", "consumesWeaponAmmo"]) {
    if (typeof rawFollowUp[boolKey] === "boolean") normalized[boolKey] = rawFollowUp[boolKey];
  }
  if (rawFollowUp.rollMode === "advantage" || rawFollowUp.rollMode === "disadvantage" || rawFollowUp.rollMode === "normal") {
    normalized.rollMode = rawFollowUp.rollMode;
  }
  if (typeof rawFollowUp.attackBonusMod === "number" && Number.isFinite(rawFollowUp.attackBonusMod)) {
    normalized.attackBonusMod = rawFollowUp.attackBonusMod;
  }
  if (typeof rawFollowUp.rangeFeet === "number" && Number.isFinite(rawFollowUp.rangeFeet) && rawFollowUp.rangeFeet >= 0) {
    normalized.rangeFeet = rawFollowUp.rangeFeet;
  }
  return normalized;
}
const WEAPON_RIDER_VALID_SCOPES = Object.freeze(new Set([
 "any", "melee", "twoHandedMelee", "ranged", "unarmed", "finesseOrRanged", "thrown", "heavyOrStrength", "meleeStrength"
]));
const WEAPON_RIDER_TRIGGER_SCOPE_MAP = Object.freeze({
 attack: "any",
 weapon: "any",
 meleeWeapon: "melee",
 rangedWeapon: "ranged",
 any: "any",
 melee: "melee",
 ranged: "ranged",
 unarmed: "unarmed",
 finesseOrRanged: "finesseOrRanged",
 thrown: "thrown",
 heavyOrStrength: "heavyOrStrength",
 meleeStrength: "meleeStrength"
});
function _deriveWeaponRiderMeta(ag, zone, routedToCastDialog) {
 const hasExplicitWeaponRider = Boolean(ag && typeof ag === "object" && ag.weaponRider && typeof ag.weaponRider === "object" && !Array.isArray(ag.weaponRider));
 if (!ag || typeof ag !== "object" || routedToCastDialog || (zone !== "free" && !(zone === "bonus" && hasExplicitWeaponRider))) {
 return { weaponRider: null, routedToWeaponModal: false, routedBonusToWeaponModal: false };
 }
 const triggerEvents = Array.isArray(ag.triggerEvent)
 ? ag.triggerEvent.filter(Boolean)
 : (ag.triggerEvent ? [ag.triggerEvent] : []);
 const isDefensiveInterrupt = Boolean(
 ag.reactionPhase ||
 ag.reactionModifierKind ||
 triggerEvents.some(ev => WEAPON_RIDER_NON_WEAPON_EVENTS.has(ev) && !(hasExplicitWeaponRider && ev === "onKill"))
 );
 if (isDefensiveInterrupt) {
 return { weaponRider: null, routedToWeaponModal: false, routedBonusToWeaponModal: false };
 }
 if (hasExplicitWeaponRider) {
 const rawPhases = Array.isArray(ag.weaponRider.phase)
 ? ag.weaponRider.phase
 : [ag.weaponRider.phase];
 const phases = [];
 for (const p of rawPhases) {
 if (WEAPON_RIDER_VALID_PHASES.has(p) && !phases.includes(p)) phases.push(p);
 }
 if (!phases.length) phases.push("onHit");
 const phase = phases[0];
 const weaponScope = WEAPON_RIDER_VALID_SCOPES.has(ag.weaponRider.weaponScope) ? ag.weaponRider.weaponScope : "any";
 const hideInFreeAction = zone === "free" ? (ag.weaponRider.hideInFreeAction !== false) : false;
 const hideInBonusAction = zone === "bonus" ? (ag.weaponRider.hideInBonusAction !== false) : false;
 const consumesWeaponAmmo = typeof ag.weaponRider.consumesWeaponAmmo === "boolean"
 ? ag.weaponRider.consumesWeaponAmmo
 : undefined;
 const consumesBonusAction = ag.weaponRider.consumesBonusAction === true || (zone === "bonus" && ag.weaponRider.consumesBonusAction !== false);
 const requiresEnhancedShot = ag.weaponRider.requiresEnhancedShot === true;
 const enhancesShot = ag.weaponRider.enhancesShot === true;
 const sharedCadenceGroup = (typeof ag.weaponRider.sharedCadenceGroup === "string" && ag.weaponRider.sharedCadenceGroup.trim())
 ? ag.weaponRider.sharedCadenceGroup.trim()
 : "";
 const requiresTradeoffKind = WEAPON_RIDER_VALID_TRADEOFF_KINDS.has(ag.weaponRider.requiresTradeoffKind)
 ? ag.weaponRider.requiresTradeoffKind
 : null;
 const followUpAttack = _normalizeFollowUpAttack(ag.weaponRider.followUpAttack);
 const opportunityAttackOnly = ag.weaponRider.opportunityAttackOnly === true;
 return {
 weaponRider: {
 phase,
 phases,
 weaponScope,
 hideInFreeAction,
 hideInBonusAction,
 consumesBonusAction,
 requiresEnhancedShot,
 ...(enhancesShot ? { enhancesShot: true } : {}),
 ...(opportunityAttackOnly ? { opportunityAttackOnly: true } : {}),
 ...(sharedCadenceGroup ? { sharedCadenceGroup } : {}),
 ...(requiresTradeoffKind ? { requiresTradeoffKind } : {}),
 ...(consumesWeaponAmmo !== undefined ? { consumesWeaponAmmo } : {}),
 ...(followUpAttack ? { followUpAttack } : {})
 },
 routedToWeaponModal: zone === "free" ? hideInFreeAction : false,
 routedBonusToWeaponModal: zone === "bonus" ? hideInBonusAction : false
 };
 }
 if (
 ag.attackerOnly === true &&
 triggerEvents.length > 0 &&
 triggerEvents.every(ev => WEAPON_RIDER_ATTACK_EVENTS.has(ev)) &&
 Object.prototype.hasOwnProperty.call(WEAPON_RIDER_TRIGGER_SCOPE_MAP, ag.triggerScope)
 ) {
 let phase = "onHit";
 if (triggerEvents.includes("onAttack")) phase = "preAttack";
 else if (triggerEvents.includes("onCrit") && !triggerEvents.includes("onHit") && !triggerEvents.includes("onDamage")) phase = "onCrit";
 else if (triggerEvents.includes("onMiss") && !triggerEvents.includes("onHit") && !triggerEvents.includes("onDamage")) phase = "onMiss";
 const weaponScope = WEAPON_RIDER_TRIGGER_SCOPE_MAP[ag.triggerScope];
 return {
 weaponRider: { phase, phases: [phase], weaponScope, hideInFreeAction: true, hideInBonusAction: false, consumesBonusAction: false, requiresEnhancedShot: false },
 routedToWeaponModal: true,
 routedBonusToWeaponModal: false
 };
 }
 return { weaponRider: null, routedToWeaponModal: false, routedBonusToWeaponModal: false };
}
function _deriveDamageRiderMeta(ag, zone, routedToCastDialog) {
 const dr = ag && typeof ag === "object" && ag.damageRider && typeof ag.damageRider === "object" && !Array.isArray(ag.damageRider) ? ag.damageRider : null;
 const evs = dr && !ag.toggleEffect ? (Array.isArray(ag.triggerEvent) ? ag.triggerEvent : (ag.triggerEvent ? [ag.triggerEvent] : [])) : [];
 if (!dr || !evs.includes("onDamage")) return { damageRider: null, routedDamageRider: false, routedToDamageModal: false };
 const damageRider = { ...dr, hideInFreeAction: dr.hideInFreeAction !== false };
 return { damageRider, routedDamageRider: true, routedToDamageModal: Boolean(!routedToCastDialog && zone === "free" && damageRider.hideInFreeAction) };
}
function _normalizeWeaponForRiderMatch(profile, session, weapon) {
 if (!weapon || typeof weapon !== "object") return null;
 let w = weapon;
 const hasDescriptorFlags = (
 w.melee !== undefined || w.ranged !== undefined ||
 w.isMelee !== undefined || w.isRanged !== undefined ||
 w.isUnarmed !== undefined || w.unarmed !== undefined
 );
 if (!hasDescriptorFlags && profile && typeof profile === "object") {
 try {
 const computed = weaponStats(profile, weapon, false, session);
 if (computed && typeof computed === "object") w = computed;
 } catch {}
 }
 const propList = [];
 const collectProps = src => {
 if (!src) return;
 if (Array.isArray(src)) {
 for (const p of src) {
 if (typeof p === "string") propList.push(normalizeName(p));
 else if (p && typeof p === "object" && p.name) propList.push(normalizeName(p.name));
 }
 } else if (typeof src === "object") {
 for (const [k, v] of Object.entries(src)) {
 if (v) propList.push(normalizeName(k));
 }
 }
 };
 collectProps(w.properties);
 collectProps(w.weaponProperties);
 collectProps(w.effectiveProperties);
 const propSet = new Set(propList.filter(Boolean));
 const normName = normalizeName(w.name || weapon.name || "");
 const isUnarmed = Boolean(
 w.isUnarmed || w.unarmed || weapon.isUnarmed || weapon.unarmed ||
 weapon.id === "unarmed" || normName === "unarmed strike"
 );
 const isThrown = Boolean(w.isThrown || w.thrown || w.thrownMode || propSet.has("thrown"));
 const kS = normalizeName(w.kind || w.attackKind || weapon.kind || weapon.attackKind || ""), cS = normalizeName(w.category || w.type || w.weaponType || weapon.category || weapon.type || weapon.weaponType || "");
 const expR = w.isRanged ?? w.ranged ?? weapon.isRanged ?? weapon.ranged;
 const isRanged = Boolean(expR !== undefined ? expR : (w.thrownMode || weapon.thrownMode || /^ranged(?:\s*weapon)?$/.test(kS) || /ranged|blaster/.test(cS)));
 const isMelee = Boolean(isRanged && !isUnarmed ? false : (w.isMelee ?? w.melee ?? weapon.isMelee ?? weapon.melee ?? (!isRanged || isUnarmed)));
 const isFinesse = Boolean(w.isFinesse || w.finesse || propSet.has("finesse"));
 const isHeavy = Boolean(w.isHeavy || w.heavy || propSet.has("heavy"));
 const isTwoHandedGrip = Boolean(w.twoHanded || w.useTwoHands || weapon.twoHanded || weapon.useTwoHands || propSet.has("twohanded") || propSet.has("two-handed"));
 const ability = normalizeName(w.ability || weapon.ability || "");
 return { isUnarmed, isThrown, isRanged, isMelee, isFinesse, isHeavy, isTwoHandedGrip, ability };
}
function _weaponMatchesRiderScope(scope, normWeapon) {
 if (!normWeapon) return false;
 switch (scope || "any") {
 case "any": return true;
 case "melee": return Boolean(normWeapon.isMelee || normWeapon.isUnarmed || !normWeapon.isRanged);
 case "twoHandedMelee": return Boolean(normWeapon.isMelee && !normWeapon.isRanged && !normWeapon.isUnarmed && normWeapon.isTwoHandedGrip);
 case "ranged": return Boolean(normWeapon.isRanged);
 case "unarmed": return Boolean(normWeapon.isUnarmed);
 case "finesseOrRanged": return Boolean(normWeapon.isRanged || normWeapon.isFinesse);
 case "thrown": return Boolean(normWeapon.isThrown);
 case "heavyOrStrength": return Boolean(normWeapon.isHeavy || normWeapon.ability === "strength");
 case "meleeStrength": return Boolean((normWeapon.isMelee || normWeapon.isUnarmed || !normWeapon.isRanged) && normWeapon.ability === "strength");
 default: return true;
 }
}
function _formatWeaponRiderCostLabel(ga) {
 if (!ga || typeof ga !== "object") return "Free";
 const cost = ga.cost || {};
 const amt = Number(cost.amount) || 0;
 const maxAmt = Number(cost.maxAmount) || amt;
 const pool = String(cost.pool || "").toLowerCase();
 const rem = ga.remaining;
 const max = ga.max;
 const countSuffix = (rem !== null && rem !== undefined && max !== null && max !== undefined && max > 0)
 ? ` (${rem}/${max})`
 : "";
 const amtText = (cost.variable && maxAmt > amt) ? `${amt}–${maxAmt}` : String(amt);
 if (pool === "superiority" && amt > 0) return `${amtText} Superiority ${amt === 1 && !cost.variable ? "die" : "dice"}${countSuffix}`;
 if (pool === "focus" && amt > 0) return `${amtText} Focus ${amt === 1 && !cost.variable ? "point" : "points"}${countSuffix}`;
 if (pool === "force" && amt > 0) return `${amtText} Force ${amt === 1 && !cost.variable ? "point" : "points"}${countSuffix}`;
 if (pool === "tech" && amt > 0) return `${amtText} Tech ${amt === 1 && !cost.variable ? "point" : "points"}${countSuffix}`;
 if (pool === "hitdice" && amt > 0) return `${amtText} Hit ${amt === 1 && !cost.variable ? "Die" : "Dice"}${countSuffix}`;
 if (pool === "legendary" && amt > 0) return `${amtText} Legendary ${amt === 1 && !cost.variable ? "Action" : "Actions"}${countSuffix}`;
 if (ga.linkedRes && ga.linkedRes.id && amt > 0) {
 return `${amtText} ${amt === 1 && !cost.variable ? "use" : "uses"}${countSuffix}`;
 }
 if (cost.cadence === "oncePerTurn") return "1/turn";
 if (cost.cadence === "oncePerRound") return "1/round";
 return "Free";
}
function _collectKnownWeaponRiderPowers(profile, session) {
 if (!profile || typeof profile !== "object") return [];
 try {
 return (knownPowerRecords(profile, "", session) || []).filter(p => p && p.weaponRider && typeof p.weaponRider === "object");
 } catch {}
 const names = activePowerNames(profile, session) || [];
 const seen = new Set();
 const out = [];
 for (const rawName of names) {
 const k = normalizeName(rawName);
 if (!k || seen.has(k)) continue;
 seen.add(k);
 const p = powerRule(rawName);
 if (p && p.weaponRider && typeof p.weaponRider === "object") out.push(p);
 }
 return out;
}
function resolveManeuverFreeD4State(profile, session = null, baseName = "") {
 const sess = (session && typeof session === "object") ? session : {};
 const sup = superiorityStats(profile, sess);
 const schLvl = classLevelOf(profile, "Scholar");
 const hasKnowledgeUnbound = Boolean(schLvl >= 20);
 const masterySpent = sess.spent?.superiority_mastery_d4 !== undefined ? sess.spent.superiority_mastery_d4 : (sess.spent?.superiorityMasteryD4 || 0);
 const masteryFreeMax = Math.max(0, Number(sup.freeD4Max) || 0);
 const masteryFreeLeft = Math.max(0, masteryFreeMax - masterySpent);
 const masteryPicks = Array.isArray(sess.combatOptionChoices?.["Superiority Mastery: Free d4 Maneuver"])
 ? sess.combatOptionChoices["Superiority Mastery: Free d4 Maneuver"]
 : (Array.isArray(sess.combatOptionChoices?.["Superiority Mastery"]) ? sess.combatOptionChoices["Superiority Mastery"] : []);
 const hasMasteryFreeD4 = Boolean(masteryFreeLeft > 0 && baseName && masteryPicks.some(p => normalizeName(p) === normalizeName(baseName)));
 const splashMax = Math.max(0, Number(sup.splashFighterD4Max) || 0);
 const splashFighterLeft = Math.max(0, splashMax - (sess.spent?.splash_fighter_superiority || 0));
 const hasSplashFighterD4 = Boolean(splashFighterLeft > 0);
 const hasAnyFreeD4 = hasKnowledgeUnbound || hasMasteryFreeD4 || hasSplashFighterD4;
 const freeD4Source = hasKnowledgeUnbound ? "knowledgeUnbound" : (hasMasteryFreeD4 ? "superiorityMastery" : (hasSplashFighterD4 ? "splashFighter" : ""));
 const freeD4Fallback = Boolean(hasAnyFreeD4 && (Number(sup.remaining) || 0) <= 0);
 const freeD4Label = freeD4Source === "superiorityMastery"
 ? `Free d4 (Superiority Mastery · ${masteryFreeLeft}/${masteryFreeMax})`
 : (freeD4Source === "splashFighter"
 ? `Free d4 (Splashclass · ${splashFighterLeft}/${splashMax})`
 : (freeD4Source ? "Free d4 (Knowledge Unbound)" : ""));
 return {
 sup,
 hasKnowledgeUnbound,
 hasMasteryFreeD4,
 hasSplashFighterD4,
 hasAnyFreeD4,
 freeD4Source,
 freeD4Fallback,
 freeD4Label,
 masteryFreeLeft,
 masteryFreeMax,
 splashFighterLeft,
 splashMax
 };
}
function collectUsedSharedCadenceGroups(session = null, opts = {}) {
 const used = new Set();
 const addFrom = (val) => {
 if (!val) return;
 if (val instanceof Set) {
 for (const k of val) { const s = String(k || "").trim(); if (s) used.add(s); }
 } else if (Array.isArray(val)) {
 for (const k of val) { const s = String(k || "").trim(); if (s) used.add(s); }
 } else if (typeof val === "object") {
 for (const [k, v] of Object.entries(val)) {
 const s = String(k || "").trim();
 if (s && v) used.add(s);
 }
 }
 };
 const o = (opts && typeof opts === "object") ? opts : {};
 const sess = (session && typeof session === "object") ? session : {};
 addFrom(o.usedSharedCadenceGroups);
 addFrom(o.usedCadenceGroups);
 addFrom(o.combatTiming?.usedCadenceGroups);
 addFrom(sess.playerCombat?.usedCadenceGroupsThisTurn);
 if (Array.isArray(o.activeRiders)) {
 for (const r of o.activeRiders) {
 const g = typeof r?.sharedCadenceGroup === "string" ? r.sharedCadenceGroup.trim() : "";
 if (g) used.add(g);
 }
 }
 return used;
}
function isSharedCadenceGroupUsedThisTurn(session = null, groupId = "", opts = {}) {
 const g = typeof groupId === "string" ? groupId.trim() : "";
 if (!g) return false;
 return collectUsedSharedCadenceGroups(session, opts).has(g);
}
function resolveWeaponAttackRiders(profile, session = null, weapon = null, opts = {}) {
 if (!profile || typeof profile !== "object" || !weapon || typeof weapon !== "object") {
 return { preAttack: [], onHit: [], all: [] };
 }
 const sess = (session && typeof session === "object") ? session : {};
 const normWeapon = _normalizeWeaponForRiderMatch(profile, sess, weapon);
 if (!normWeapon) return { preAttack: [], onHit: [], all: [] };
 const hideUnavailable = opts.hideUnavailable !== undefined ? Boolean(opts.hideUnavailable) : false;
 const isOpportunityAttack = Boolean(opts.isOpportunityAttack);
 const attackPhase = String(opts.phase || "").trim().toLowerCase();
 const isReactionAttack = isOpportunityAttack || attackPhase === "reaction";
 const combatTiming = (opts && typeof opts === "object" && opts.combatTiming && typeof opts.combatTiming === "object")
 ? opts.combatTiming
 : null;
 const usedCadenceGroups = collectUsedSharedCadenceGroups(sess, opts);
 const granted = resolveGrantedActions(profile, sess, { hideUnavailable: false });
 const condBase = conditionState(sess);
 const isIncapBase = Boolean(condBase?.incapacitated);
 const preAttack = [];
 const onHit = [];
 const seenKeys = new Set();
 for (const ga of granted) {
 if (!ga || !ga.weaponRider) continue;
 const wr = ga.weaponRider;
 if (wr.opportunityAttackOnly === true && !isOpportunityAttack) continue;
 if (isReactionAttack && wr.opportunityAttackOnly !== true) {
 if (wr.consumesBonusAction === true) continue;
 if (wr.requiresTradeoffKind) continue;
 if (String(ga.zone || "").trim().toLowerCase() === "bonus") continue;
 if (wr.ownTurnOnly === true || ga.grant?.ownTurnOnly === true || ga.ownTurnOnly === true) continue;
 }
 if (!_weaponMatchesRiderScope(wr.weaponScope, normWeapon)) continue;
 const riderTimingMeta = {
 firstTurnOnly: Boolean(ga.firstTurnOnly || ga.grant?.firstTurnOnly),
 firstRoundOnly: Boolean(ga.firstRoundOnly || ga.grant?.firstRoundOnly),
 outOfCombatOnly: Boolean(ga.outOfCombatOnly || ga.grant?.outOfCombatOnly),
 requiresNotSurprised: Boolean(ga.requiresNotSurprised || ga.grant?.requiresNotSurprised),
 triggerEvent: ga.triggerEvent || ga.grant?.triggerEvent || null,
 triggerEvents: Array.isArray(ga.triggerEvents) ? ga.triggerEvents : (Array.isArray(ga.grant?.triggerEvents) ? ga.grant.triggerEvents : null),
 conditionKind: ga.grant?.conditionKind || ga.conditionKind || ""
 };
 if (combatTiming && typeof isCombatTimingEligible === "function" && !isCombatTimingEligible(riderTimingMeta, combatTiming)) continue;
 const cKey = ga.canonicalKey || canonicalActionKey(ga.name || ga.title || "");
 if (!cKey || seenKeys.has(cKey)) continue;
 seenKeys.add(cKey);
 let available = Boolean(ga.available);
 let disabledReason = ga.disabledReason || "";
 let cadenceGroupExhausted = false;
 let costLabel = _formatWeaponRiderCostLabel(ga);
 let freeD4Fallback = false;
 let freeD4Source = "";
 if (ga.source?.kind === "maneuver" && !available && !isIncapBase && /^Needs \d+ Superiority/i.test(disabledReason)) {
 const f4 = resolveManeuverFreeD4State(profile, sess, ga.source?.name || ga.name);
 if (f4.freeD4Fallback) {
 available = true;
 disabledReason = "";
 costLabel = f4.freeD4Label || "Free d4";
 freeD4Fallback = true;
 freeD4Source = f4.freeD4Source;
 }
 }
 const sharedCadenceGroup = (typeof wr.sharedCadenceGroup === "string" && wr.sharedCadenceGroup.trim())
 ? wr.sharedCadenceGroup.trim()
 : null;
 if (sharedCadenceGroup && usedCadenceGroups.has(sharedCadenceGroup)) {
 available = false;
 cadenceGroupExhausted = true;
 disabledReason = "Already used this turn (1/turn)";
 }
 if (hideUnavailable && !available) continue;
 const entry = {
 id: ga.id,
 kind: "actionGrant",
 canonicalKey: cKey,
 name: ga.name,
 title: ga.title,
 summary: ga.summary || "",
 phase: wr.phase,
 phases: Array.isArray(wr.phases) && wr.phases.length ? [...wr.phases] : [wr.phase],
 weaponScope: wr.weaponScope,
 hideInFreeAction: wr.hideInFreeAction !== false,
 hideInBonusAction: Boolean(wr.hideInBonusAction),
 consumesWeaponAmmo: typeof wr.consumesWeaponAmmo === "boolean" ? wr.consumesWeaponAmmo : null,
 consumesBonusAction: Boolean(wr.consumesBonusAction),
 requiresEnhancedShot: Boolean(wr.requiresEnhancedShot),
 enhancesShot: Boolean(wr.enhancesShot),
 opportunityAttackOnly: Boolean(wr.opportunityAttackOnly),
 sharedCadenceGroup,
 cadenceGroupExhausted,
 requiresTradeoffKind: wr.requiresTradeoffKind || null,
 followUpAttack: wr.followUpAttack ? { ...wr.followUpAttack } : null,
 allowPostRollBeforeOutcome: Boolean(ga.grant?.allowPostRollBeforeOutcome),
 replaceDamage: typeof ga.grant?.replaceDamage === "boolean" ? ga.grant.replaceDamage : false,
 routedToWeaponModal: Boolean(ga.routedToWeaponModal),
 routedBonusToWeaponModal: Boolean(ga.routedBonusToWeaponModal),
 firstTurnOnly: riderTimingMeta.firstTurnOnly,
 firstRoundOnly: riderTimingMeta.firstRoundOnly,
 requiresNotSurprised: riderTimingMeta.requiresNotSurprised,
 available,
 disabledReason,
 costLabel,
 freeD4Fallback,
 freeD4Source,
 cost: (ga.cost && ga.linkedRes?.id && ga.cost.pool === ga.linkedRes.id)
 ? { ...ga.cost, pool: "resource", resourceId: ga.cost.resourceId || ga.linkedRes.id }
 : (ga.cost || null),
 actionGroup: ga.actionGroup ? { ...ga.actionGroup } : null,
 remaining: ga.remaining,
 max: ga.max,
 active: Boolean(ga.active),
 damage: ga.damage || null,
 castLevel: Number.isFinite(ga.castLevel) ? ga.castLevel : (Number.isFinite(ga.source?.castLevel) ? ga.source.castLevel : null),
 sourceName: ga.source?.name || ga.name,
 sourceKind: ga.source?.kind || "feature",
 source: ga.source ? { ...ga.source } : { kind: "feature", name: ga.name, detail: "" },
 contestedCheck: ga.contestedCheck || resolveContestedCheckMeta(ga.grant?.contestedCheck, profile, sess) || null,
 actionUpgrades: Array.isArray(ga.actionUpgrades) ? ga.actionUpgrades : [],
 actionFamily: ga.actionFamily || null,
 action: ga,
 grant: ga.grant ? (ga.damage ? { ...ga.grant, damage: ga.damage } : ga.grant) : null
 };
 if (wr.phase === "preAttack" || wr.phase === "replaceAttack") preAttack.push(entry);
 else onHit.push(entry);
 }
 const riderPowers = _collectKnownWeaponRiderPowers(profile, sess);
 if (riderPowers.length) {
 const cond = conditionState(sess);
 const incapacitated = Boolean(cond?.incapacitated);
 const casting = castingStats(profile, sess);
 const raging = Boolean(sess.rage?.active);
 const defEff = resolveDefenseEffects(profile, sess);
 const noCastWhileRaging = Boolean(
 raging &&
 (defEff?.castingRestrictions || []).some(r => r && r.kind === "noCastOrConcWhileRaging")
 );
 const allResList = characterResources(profile, sess);
 for (const p of riderPowers) {
 const wr = p.weaponRider;
 const pOaOnly = wr.opportunityAttackOnly === true;
 if (pOaOnly && !isOpportunityAttack) continue;
 if (isReactionAttack && !pOaOnly) {
 const pCastTime = String(p.castingTime || p.time || "").trim().toLowerCase();
 if (pCastTime.includes("bonus") || (pCastTime.includes("action") && !pCastTime.includes("reaction"))) continue;
 }
 const phase = WEAPON_RIDER_VALID_PHASES.has(wr.phase) ? wr.phase : "replaceAttack";
 const weaponScope = WEAPON_RIDER_VALID_SCOPES.has(wr.weaponScope) ? wr.weaponScope : "any";
 if (!_weaponMatchesRiderScope(weaponScope, normWeapon)) continue;
 const cKey = canonicalActionKey(p.name);
 if (!cKey || seenKeys.has(cKey)) continue;
 seenKeys.add(cKey);
 const level = Number(p.level) || 0;
 const pointCost = level > 0
 ? (powerPointCost(level))
 : 0;
 const poolType = powerPoolType(p, casting);
 const poolState = castingPoolState(profile, sess, p, casting);
 const freeCastRes = allResList.find(r =>
 r && r.value > 0 &&
 normalizeName(r.powerName || r.name || "") === normalizeName(p.name)
 ) || null;
 const canAfford = level === 0 || Boolean(freeCastRes) || (Number(poolState.remaining) || 0) >= pointCost;
 let disabledReason = "";
 if (incapacitated) disabledReason = "Incapacitated";
 else if (noCastWhileRaging) disabledReason = "Cannot cast while raging";
 else if (!canAfford) {
 const poolWord = poolType === "tech" ? "Tech" : "Force";
 disabledReason = `Needs ${pointCost} ${poolWord} ${pointCost === 1 ? "point" : "points"} (${Number(poolState.remaining) || 0} left)`;
 }
 const available = !disabledReason;
 if (hideUnavailable && !available) continue;
 const poolWord = poolType === "tech" ? "Tech" : "Force";
 const costLabel = level === 0
 ? "At-will"
 : (freeCastRes
 ? `Free cast (${freeCastRes.value}/${freeCastRes.max})`
 : `${pointCost} ${poolWord} ${pointCost === 1 ? "pt" : "pts"} (${Number(poolState.remaining) || 0}/${Number(poolState.max) || 0})`);
 const active = (sess.effects || []).some(e => normalizeName(e?.name) === normalizeName(p.name));
 const rawSummary = formatPowerCompactSummary(p, null, profile, sess);
 const entry = {
 id: "power-rider:" + cKey,
 kind: "power",
 canonicalKey: cKey,
 name: p.name,
 title: p.name,
 summary: rawSummary,
 phase,
 weaponScope,
 opportunityAttackOnly: pOaOnly,
 hideInFreeAction: wr.hideInFreeAction !== false,
 consumesWeaponAmmo: typeof wr.consumesWeaponAmmo === "boolean" ? wr.consumesWeaponAmmo : null,
 routedToWeaponModal: wr.hideInFreeAction !== false,
 available,
 disabledReason,
 costLabel,
 cost: {
 pool: level > 0 ? poolType : null,
 amount: pointCost,
 maxAmount: pointCost,
 level
 },
 remaining: level > 0 ? Math.max(0, Number(poolState.remaining) || 0) : null,
 max: level > 0 ? Math.max(0, Number(poolState.max) || 0) : null,
 active,
 sourceName: p.name,
 sourceKind: "power",
 source: { kind: "power", name: p.name, detail: level === 0 ? "At-will" : `Level ${level} ${p.type || "Force"} Power` },
 contestedCheck: resolveContestedCheckMeta(p.contestedCheck || (Array.isArray(p.effects) ? p.effects.find(e => e && e.contestedCheck)?.contestedCheck : null), profile, sess) || null,
 power: p
 };
 if (phase === "preAttack" || phase === "replaceAttack") preAttack.push(entry);
 else onHit.push(entry);
 }
 }
 return {
 preAttack,
 onHit,
 all: [...preAttack, ...onHit]
 };
}
function bucketWeaponAttackRiders(riders) {
 const empty = { preAttack: [], replaceAttack: [], onHit: [], onCrit: [], onMiss: [], onKill: [], onTradeoff: [], all: [] };
 if (!riders) return empty;
 const list = Array.isArray(riders)
 ? riders
 : (Array.isArray(riders.all)
 ? riders.all
 : [
 ...(Array.isArray(riders.preAttack) ? riders.preAttack : []),
 ...(Array.isArray(riders.replaceAttack) ? riders.replaceAttack : []),
 ...(Array.isArray(riders.onHit) ? riders.onHit : []),
 ...(Array.isArray(riders.onCrit) ? riders.onCrit : []),
 ...(Array.isArray(riders.onMiss) ? riders.onMiss : []),
 ...(Array.isArray(riders.onKill) ? riders.onKill : []),
 ...(Array.isArray(riders.onTradeoff) ? riders.onTradeoff : [])
 ]);
 const seen = new Set();
 for (const r of list) {
 if (!r || typeof r !== "object") continue;
 const key = String(r.canonicalKey || r.id || normalizeName(r.name || ""));
 if (key && seen.has(key)) continue;
 if (key) seen.add(key);
 const rawPhases = Array.isArray(r.phases) && r.phases.length ? r.phases : [r.phase];
 const validPhases = [];
 for (const p of rawPhases) {
 if (WEAPON_RIDER_VALID_PHASES.has(p) && !validPhases.includes(p)) validPhases.push(p);
 }
 if (!validPhases.length) validPhases.push("onHit");
 for (const ph of validPhases) empty[ph].push(r);
 empty.all.push(r);
 }
 return empty;
}
function filterWeaponRidersForOutcome(ridersOrBuckets, outcome, opts = {}) {
 const o = opts && typeof opts === "object" ? opts : {};
 const buckets = bucketWeaponAttackRiders(ridersOrBuckets);
 const outKey = String(outcome || "").trim();
 let pool = [];
 if (outKey === "hit") {
 pool = o.includeKill === true ? [...buckets.onHit, ...buckets.onKill] : buckets.onHit;
 } else if (outKey === "crit") {
 pool = o.includeKill === true ? [...buckets.onHit, ...buckets.onCrit, ...buckets.onKill] : [...buckets.onHit, ...buckets.onCrit];
 } else if (outKey === "miss") {
 pool = buckets.onMiss;
 } else if (outKey === "kill") {
 pool = buckets.onKill;
 } else if (outKey === "failedSave") {
 pool = o.allowsOnHitEffects === false ? [] : (o.includeKill === true ? [...buckets.onHit, ...buckets.onKill] : buckets.onHit);
 } else if (outKey === "saved") {
 pool = o.treatSavedAsMiss === true ? buckets.onMiss : [];
 } else if (o.includeAllPostRoll === true) {
 pool = [...buckets.onHit, ...buckets.onCrit, ...buckets.onMiss, ...buckets.onKill];
 }
 const tradeoffKinds = new Set(
 (Array.isArray(o.selectedTradeoffKinds) ? o.selectedTradeoffKinds : (o.selectedTradeoffKinds instanceof Set ? Array.from(o.selectedTradeoffKinds) : []))
 .concat(o.tradeoffKind ? [o.tradeoffKind] : [])
 .map(k => String(k || "").trim())
 .filter(Boolean)
 );
 if (tradeoffKinds.size > 0) {
 pool = [...pool, ...buckets.onTradeoff.filter(r => r && (!r.requiresTradeoffKind || tradeoffKinds.has(r.requiresTradeoffKind)))];
 } else if (o.includeTradeoff === true) {
 pool = [...pool, ...buckets.onTradeoff];
 }
 if (o.isEnhancedShot !== true && o.includeAllPostRoll !== true) {
 pool = pool.filter(r => !(r && r.requiresEnhancedShot === true));
 }
 if (o.isFollowUpAttack === true || (Number(o.followUpDepth) || 0) > 0) {
 pool = pool.filter(r => !(r && r.followUpAttack));
 }
 const usedCadenceGroups = collectUsedSharedCadenceGroups(o.session || null, o);
 const activeKeys = new Set(
 (Array.isArray(o.activeRiders) ? o.activeRiders : [])
 .map(r => String(r?.canonicalKey || r?.id || normalizeName(r?.name || "")))
 .filter(Boolean)
 );
 const seen = new Set();
 const deduped = [];
 for (const r of pool) {
 if (!r) continue;
 const key = String(r.canonicalKey || r.id || normalizeName(r.name || ""));
 if (key && seen.has(key)) continue;
 if (key) seen.add(key);
 let out = r;
 const grp = typeof r.sharedCadenceGroup === "string" ? r.sharedCadenceGroup.trim() : "";
 if (grp && usedCadenceGroups.has(grp) && !activeKeys.has(key)) {
 out = { ...r, available: false, cadenceGroupExhausted: true, disabledReason: "Already used this turn (1/turn)" };
 }
 if (o.onlyAvailable === true && out.available === false) continue;
 deduped.push(out);
 }
 return deduped;
}
function _riderInterpolateString(raw, profile, sess, rider) {
 if (raw == null) return "";
 let s = String(raw).trim();
 if (!s) return "";
 if (rider?.freeD4Fallback === true && s.includes("{supDie}")) s = s.replace(/\{supDie\}/g, "d4");
 const cs = rider?.grant?.castScaling || rider?.action?.grant?.castScaling || rider?.action?.castScaling || null;
 const castLvl = Number.isFinite(rider?.castLevel)
 ? rider.castLevel
 : (Number.isFinite(rider?.source?.castLevel)
 ? rider.source.castLevel
 : (Number.isFinite(rider?.action?.source?.castLevel) ? rider.action.source.castLevel : null));
 if (s.includes("{") && cs && _canApplyEffectCastScaling(cs, castLvl, profile, null)) {
 s = formatCastScaledText(s, cs, castLvl, s, null, profile).trim();
 }
 if (s.includes("{")) s = String(interpolateRuleTokens(s, profile, sess) || "").trim();
 return s.replace(/\s+/g, " ").trim();
}
function _resolveRiderSpendAmount(rider, grant, riderSpendAmounts) {
 if (!riderSpendAmounts || typeof riderSpendAmounts !== "object") return undefined;
 const candidates = [
 rider?.canonicalKey,
 rider?.id,
 rider?.name,
 rider?.title,
 rider?.sourceName,
 grant?.name
 ].map(v => String(v || "").trim()).filter(Boolean);
 for (const key of candidates) {
 if (Object.prototype.hasOwnProperty.call(riderSpendAmounts, key)) {
 const n = Number(riderSpendAmounts[key]);
 if (Number.isFinite(n)) return Math.trunc(n);
 }
 }
 const normCandidates = new Set(candidates.map(c => normalizeName(c)).filter(Boolean));
 if (normCandidates.size > 0) {
 for (const [k, v] of Object.entries(riderSpendAmounts)) {
 if (normCandidates.has(normalizeName(k))) {
 const n = Number(v);
 if (Number.isFinite(n)) return Math.trunc(n);
 }
 }
 }
 return undefined;
}
function _parsePerPointDieSpec(rawFormula, profile, sess, rider) {
 if (rawFormula == null || rawFormula === "") return null;
 let s = _riderInterpolateString(String(rawFormula), profile, sess, rider)
 .replace(/^\+\s*/, "").replace(/\u2212/g, "-").replace(/^d(\d+)$/i, "1d$1").trim();
 if (!s) return null;
 try {
 const parsed = parseDiceFormula(s, { allowSuffix: true });
 const first = (parsed.terms || []).find(t => (Number(t.count) || 0) > 0 && (Number(t.die) || 0) > 0);
 if (first) return { dicePerPoint: Math.trunc(Number(first.count)), dieSize: Math.trunc(Number(first.die)), flatPerPoint: Math.trunc(Number(parsed.bonus) || 0) };
 } catch (_) {}
 const m = s.match(/^(\d*)d(\d+)$/i);
 if (m) return { dicePerPoint: Math.max(1, parseInt(m[1] || "1", 10) || 1), dieSize: parseInt(m[2], 10) || 0, flatPerPoint: 0 };
 return null;
}
function _riderParseDamageSpec(damageSpec, profile, sess, rider, weaponType, opts = null) {
 if (!damageSpec || typeof damageSpec !== "object") return null;
 const rawType = String(damageSpec.damageType || "").trim().toLowerCase();
 const resolvedType = (!rawType || rawType === "weapon") ? String(weaponType || "").trim().toLowerCase() : rawType;
 const kind = (String(damageSpec.kind || "").trim().toLowerCase() === "healing" || resolvedType === "healing") ? "healing" : "damage";
 const doublesOnCrit = damageSpec.doublesOnCrit !== false;
 const secondaryTargetOnly = Boolean(damageSpec.secondaryTargetOnly);
 const o = (opts && typeof opts === "object") ? opts : null;
 const grant = (o?.grant && typeof o.grant === "object") ? o.grant : ((rider?.grant && typeof rider.grant === "object") ? rider.grant : ((rider?.action?.grant && typeof rider.action.grant === "object") ? rider.action.grant : null));
 const cost = (o?.cost && typeof o.cost === "object") ? o.cost : ((rider?.cost && typeof rider.cost === "object") ? rider.cost : ((grant?.cost && typeof grant.cost === "object") ? grant.cost : null));
 const sc = (damageSpec.scaling && typeof damageSpec.scaling === "object") ? damageSpec.scaling : null;
 const isPerPointSpent = Boolean((sc && sc.mode === "perPointSpent") || (cost && cost.dicePerPoint != null && String(cost.dicePerPoint).trim() !== ""));
 let terms = [], bonus = 0, formulaStr = "", pointsSpent = null;
 if (isPerPointSpent) {
 const minAmount = Math.max(1, Math.trunc(Number(cost?.amount) || 1));
 let maxAmount = null;
 if (cost?.maxAmount != null && cost.maxAmount !== "") {
 const rawMax = (typeof cost.maxAmount === "string")
 ? Number(_riderInterpolateString(cost.maxAmount, profile, sess, rider))
 : Number(cost.maxAmount);
 if (Number.isFinite(rawMax) && rawMax > 0) maxAmount = Math.max(minAmount, Math.trunc(rawMax));
 }
 const remRaw = rider?.remaining ?? rider?.action?.remaining ?? cost?.charges?.remaining;
 if (remRaw !== null && remRaw !== undefined && Number.isFinite(Number(remRaw))) {
 const rem = Math.max(0, Math.trunc(Number(remRaw)));
 maxAmount = maxAmount === null ? rem : Math.min(maxAmount, rem);
 }
 const rawSpend = (o && o.spendAmount !== undefined) ? o.spendAmount : undefined;
 if (maxAmount !== null && maxAmount < minAmount) return null;
 if (rawSpend !== undefined && rawSpend !== null) {
 const req = Math.trunc(Number(rawSpend));
 if (!Number.isFinite(req) || req <= 0) return null;
 const hi = maxAmount !== null ? maxAmount : Math.max(minAmount, req);
 pointsSpent = Math.max(minAmount, Math.min(hi, req));
 } else {
 pointsSpent = minAmount;
 }
 let dpp = 0, ds = 0, fpp = 0;
 if (sc && Number.isFinite(Number(sc.dicePerPoint)) && Number(sc.dicePerPoint) > 0 && Number.isFinite(Number(sc.dieSize)) && Number(sc.dieSize) > 0) {
 dpp = Math.trunc(Number(sc.dicePerPoint));
 ds = Math.trunc(Number(sc.dieSize));
 } else {
 const parsedDie = _parsePerPointDieSpec(sc?.formula || cost?.dicePerPoint, profile, sess, rider);
 if (parsedDie) {
 dpp = parsedDie.dicePerPoint;
 ds = parsedDie.dieSize;
 fpp += parsedDie.flatPerPoint;
 } else if (Number(damageSpec.diceCount) > 0 && Number(damageSpec.dieSize) > 0) {
 dpp = Math.trunc(Number(damageSpec.diceCount));
 ds = Math.trunc(Number(damageSpec.dieSize));
 }
 }
 if (sc && Number.isFinite(Number(sc.flatPerPoint)) && Number(sc.flatPerPoint) !== 0) {
 fpp += Math.trunc(Number(sc.flatPerPoint));
 }
 if (dpp > 0 && ds > 0) terms.push({ count: pointsSpent * dpp, die: ds });
 if (fpp !== 0) bonus += pointsSpent * fpp;
 if (Number.isFinite(Number(damageSpec.flat))) bonus += Math.trunc(Number(damageSpec.flat));
 if (damageSpec.addAbilityMod && profile) {
 const scMap = effectiveScores(profile, sess) || {};
 const ab = String(damageSpec.addAbilityMod).trim().toLowerCase();
 const key = Object.keys(scMap).find(k => k.toLowerCase() === ab || k.slice(0, 3).toLowerCase() === ab.slice(0, 3));
 if (key) bonus += Number(modifier(scMap[key])) || 0;
 }
 } else if (damageSpec.formula != null && String(damageSpec.formula).trim()) {
 let rawF = _riderInterpolateString(damageSpec.formula, profile, sess, rider)
 .replace(/^\+\s*/, "").replace(/\u2212/g, "-").replace(/(^|[+\-\s])d(\d+)/gi, "$11d$2").trim();
 if (rawF) {
 try {
 const parsed = parseDiceFormula(rawF, { allowSuffix: true });
 terms = (parsed.terms || []).map(t => ({ count: Number(t.count) || 0, die: Number(t.die) || 0 })).filter(t => t.count > 0 && t.die > 0);
 bonus = Number(parsed.bonus) || 0;
 } catch (_) { formulaStr = rawF; }
 } else formulaStr = rawF;
 } else {
 const dc = Number(damageSpec.diceCount) || 0, ds = Number(damageSpec.dieSize) || 0;
 if (dc > 0 && ds > 0) terms.push({ count: Math.trunc(dc), die: Math.trunc(ds) });
 if (Number.isFinite(Number(damageSpec.flat))) bonus += Math.trunc(Number(damageSpec.flat));
 if (damageSpec.addAbilityMod && profile) {
 const sc = effectiveScores(profile, sess) || {};
 const ab = String(damageSpec.addAbilityMod).trim().toLowerCase();
 const key = Object.keys(sc).find(k => k.toLowerCase() === ab || k.slice(0, 3).toLowerCase() === ab.slice(0, 3));
 if (key) bonus += Number(modifier(sc[key])) || 0;
 }
 }
 const fmt = (tList, bVal) => formatGroupedDamageNotation([{ terms: tList, bonus: bVal, damageType: "" }], { includeType: false });
 if (terms.length > 0 || bonus !== 0) formulaStr = fmt(terms, bonus);
 if (!formulaStr) return null;
 const critFormula = terms.length > 0
 ? fmt(terms.map(t => ({ count: doublesOnCrit ? t.count * 2 : t.count, die: t.die })), bonus)
 : formulaStr;
 return { formula: formulaStr, critFormula, terms, bonus, damageType: resolvedType, kind, doublesOnCrit, secondaryTargetOnly, ...(pointsSpent !== null ? { pointsSpent } : {}) };
}
function _evalTradeoffPbFormula(expr, prof) {
 if (expr == null || expr === "") return 0;
 if (typeof expr === "number" && Number.isFinite(expr)) return Math.trunc(expr);
 const pb = Math.max(0, Number(prof) || 0);
 const s = String(expr).trim().toLowerCase().replace(/\s+/g, "");
 if (s === "pb" || s === "prof" || s === "{prof}") return pb;
 if (s === "2*pb" || s === "2xpb" || s === "{2xprof}") return 2 * pb;
 if (s === "1.5*pb" || s === "1.5xpb" || s === "{onehalfprof}") return Math.floor(pb * 1.5);
 if (s === "0.5*pb" || s === "pb/2" || s === "{halfprof}") return Math.max(1, Math.floor(pb / 2));
 const n = Number(s);
 return Number.isFinite(n) ? Math.trunc(n) : 0;
}
function resolveWeaponModalAttackOptions(profile, session = null, item = null, stats = null, opts = {}) {
 if (!profile || typeof profile !== "object" || !stats || typeof stats !== "object") return [];
 const sess = (session && typeof session === "object") ? session : {};
 const o = (opts && typeof opts === "object") ? opts : {};
 const combatTiming = (o.combatTiming && typeof o.combatTiming === "object") ? o.combatTiming : null;
 const hasExplicitTarget = o.targetHpBelowMax !== undefined || (o.target && typeof o.target === "object");
 const targetEvalCtx = hasExplicitTarget
  ? { ...(o.targetHpBelowMax !== undefined ? { targetHpBelowMax: Boolean(o.targetHpBelowMax) } : {}), ...(o.target && typeof o.target === "object" ? { target: o.target } : {}) }
  : { targetHpBelowMax: true };
 const cEff = resolveCombatEffects(profile, sess, targetEvalCtx);
 if (!cEff || !Array.isArray(cEff.attackDamageMods) || !cEff.attackDamageMods.length) return [];
 const phase = String(o.phase || "action").trim().toLowerCase();
 const isOpportunityAttack = o.isOpportunityAttack !== undefined
 ? Boolean(o.isOpportunityAttack)
 : (phase === "reaction" || phase === "opportunityattack");
 const rawFireMode = String(o.fireMode || o.selectedOption?.key || "").trim().toLowerCase();
 const fireMode = rawFireMode.startsWith("rapid") ? "rapid" : (rawFireMode.startsWith("burst") ? "burst" : "");
 const existingRiderKeys = o.existingRiderKeys instanceof Set
 ? new Set(Array.from(o.existingRiderKeys, k => normalizeName(k)).filter(Boolean))
 : new Set(Array.isArray(o.existingRiderKeys) ? o.existingRiderKeys.map(k => normalizeName(k)).filter(Boolean) : []);
 const rule = (item && typeof item === "object") ? itemRule(item.name, item) : null;
 const normName = normalizeName(stats.name || item?.name || "");
 const isUnarmed = Boolean(stats.isUnarmed || stats.unarmed || item === "unarmed" || item?.unarmed || normName === "unarmed strike");
 const proficient = stats.proficient !== undefined ? Boolean(stats.proficient) : isUnarmed;
 const melee = Boolean(stats.melee !== undefined ? stats.melee : (!stats.ranged || isUnarmed));
 const ranged = Boolean(stats.ranged);
 const thrownMode = Boolean(stats.thrownMode);
 const isThrown = Boolean(stats.thrown || thrownMode);
 const twoHanded = Boolean(stats.twoHanded);
 const useTwoHands = Boolean(stats.useTwoHands);
 const isTwoHandedGrip = Boolean(twoHanded || useTwoHands);
 const versatile = Boolean(stats.versatile || stats.weaponProperties?.versatile);
 const doubleProp = Boolean(stats.doubleProp || stats.weaponProperties?.double);
 const light = Boolean(stats.light || stats.weaponProperties?.light);
 const classification = String(rule?.classification || stats.classification || "");
 const isBlaster = Boolean(stats.blaster || (ranged && /blaster/i.test(classification + " " + String(stats.wepGroup || "") + " " + String(item?.name || stats.name || ""))));
 const isTwoHandedMelee = Boolean(melee && twoHanded && /Vibroweapon|Lightweapon/i.test(classification || (stats.wepGroup || "")));
 const isUnarmedOrImprovised = Boolean(isUnarmed || /unarmed|improvised/i.test(String(stats.name || item?.name || "") + " " + classification));
 const wepGroup = normalizeName(stats.wepGroup || "");
 const ability = normalizeName(stats.ability || "");
 const eqList = Array.isArray(sess.equipped) ? sess.equipped : [];
 const eqWeps = eqList.filter(it => it && it.equipped && itemRule(it.name, it)?.category === "Weapon");
 const totalEqWepCount = eqWeps.reduce((n, w) => n + Math.max(1, (w.detached ? 2 : (itemEquippedQty(w)))), 0);
 const shOffHand = eqList.find(it => it && it.equipped && itemRule(it.name, it)?.category === "Shield") || null;
 const shOccupies = shOffHand ? shieldOccupiesHand(shOffHand) : Boolean(shOffHand);
 const hasEmptyOffHand = o.hasEmptyOffHand !== undefined ? Boolean(o.hasEmptyOffHand) : (!shOccupies && totalEqWepCount <= 1);
 const dualMeleeEligible = Boolean(
 proficient && melee && !thrownMode && !isTwoHandedGrip &&
 (!session || (hasDualMeleePowerAttackEligible(profile, sess)))
 );
 const twfIgnoreLight = Boolean((cEff.weaponRules || []).some(wr => wr && (wr.kind === "twfIgnoreLight" || (wr.kind === "splitIgnoreLight" && wr.params?.twfIgnoreLight))));
 const prof = Math.max(2, Number(profile.proficiency) || 2);
 const skipItemModalScopes = new Set(["canister", "explosive", "poison", "power"]);
 const out = [];
 const seenKeys = new Set();
 const interp = s => _riderInterpolateString(String(s), profile, sess, null);
 const scopeMatches = (sc) => {
 if (!sc || sc === "weapon" || sc === "all") return true;
 if (skipItemModalScopes.has(sc)) return false;
 if (sc === "twohandedmelee") return Boolean(proficient && isTwoHandedMelee);
 if (sc === "blasterover30ft" || sc === "rangedblasterover30") return Boolean(proficient && isBlaster);
 if (sc === "blasterwithin30ft") return Boolean(proficient && isBlaster);
 if (sc === "doubleweapon") return Boolean(proficient && doubleProp && melee && !thrownMode);
 if (sc === "versatileweapon") return Boolean(proficient && melee && !thrownMode && versatile);
 if (sc === "dualmelee") return dualMeleeEligible;
 if (sc === "burstrapid") return Boolean(fireMode === "burst" || fireMode === "rapid");
 if (sc === "melee" || sc === "meleeweapon") return melee;
 if (sc === "ranged" || sc === "rangedweapon") return ranged;
 if (sc === "thrown") return isThrown;
 if (sc === "unarmed") return isUnarmed;
 if (sc === "unarmedorimprovised") return isUnarmedOrImprovised;
 if (sc === "twf") return Boolean(!isTwoHandedGrip && (light || twfIgnoreLight));
 if (sc === "dwf") return doubleProp;
 if (sc === "opportunityattack") return isOpportunityAttack;
 if (sc === "onehandedmeleeemptyoffhand") return Boolean(melee && !thrownMode && !isTwoHandedGrip && hasEmptyOffHand);
 if (sc === "onehandedsingleweapon") return Boolean(proficient && !isTwoHandedGrip && eqWeps.length <= 1 && totalEqWepCount <= 1);
 return false;
 };
 for (const am of cEff.attackDamageMods) {
 if (!am || typeof am !== "object") continue;
 if (combatTiming && typeof isCombatTimingEligible === "function" && !isCombatTimingEligible(am, combatTiming)) continue;
 if (am.source?.itemId && item?.id && am.source.itemId !== item.id) continue;
 const sc = String(am.scope || "").trim().toLowerCase();
 if (!scopeMatches(sc)) continue;
 if (am.ability && ability && normalizeName(am.ability) !== ability) continue;
 if (am.weaponGroup && (!proficient || normalizeName(am.weaponGroup) !== wepGroup)) continue;
 if (am.when?.proficient === false && proficient) continue;
 if (am.when?.proficient === true && !proficient) continue;
 const sourceName = String(am.sourceName || am.source?.name || am.label || "Feature").trim();
 const displayBase = String(am.label || sourceName).trim();
 const normDisplay = normalizeName(displayBase);
 const normSource = normalizeName(sourceName);
 const cadence = String(am.cadence || "unlimited").trim();
 const costLabel = cadence === "oncePerTurn" ? "1/turn" : (cadence === "oncePerRound" ? "1/round" : "Free");
 const mkOpt = (key, kind, label, summary, grant, extra = null) => ({
  id: key, key, canonicalKey: key, kind, tradeoffKind: extra?.tradeoffKind || kind,
  name: label, title: label, label, summary, phase: "preAttack", cadence, costLabel,
  scope: am.scope || "", available: true, disabledReason: "",
  sourceName, sourceKind: am.source?.kind || "feature",
  source: am.source ? { ...am.source } : { kind: "feature", name: sourceName, detail: "" },
  grant, ...(extra || {})
 });
 if (am.tradeoff && typeof am.tradeoff === "object" && !(am.source?.kind === "property" && am.tradeoff.trigger)) {
  const tr = am.tradeoff;
  const trKind = String(tr.kind || "").trim();
  if (trKind !== "forgoProficiency" && trKind !== "forgoAdvantage") continue;
  if (trKind === "forgoProficiency" && !proficient) continue;
  if (existingRiderKeys.has(normDisplay) || existingRiderKeys.has(canonicalActionKey(displayBase)) || (am.source?.kind === "activePower" && existingRiderKeys.has(normSource))) continue;
  const atkPen = _evalTradeoffPbFormula(tr.attackPenalty, prof);
  const dcPen = _evalTradeoffPbFormula(tr.dcPenalty, prof);
  let dmgBonus = 0, gripTag = "";
  if (fireMode === "rapid" && tr.rapidDamageBonus != null) { dmgBonus = _evalTradeoffPbFormula(tr.rapidDamageBonus, prof); gripTag = "rapid"; }
  else if (fireMode === "burst" && tr.burstDamageBonus != null) { dmgBonus = _evalTradeoffPbFormula(tr.burstDamageBonus, prof); gripTag = "burst"; }
  else if (isTwoHandedGrip && tr.damageBonusTwoHanded != null) { dmgBonus = _evalTradeoffPbFormula(tr.damageBonusTwoHanded, prof); gripTag = "2h"; }
  else if (!isTwoHandedGrip && tr.damageBonusOneHanded != null) { dmgBonus = _evalTradeoffPbFormula(tr.damageBonusOneHanded, prof); gripTag = "1h"; }
  else if (tr.damageBonus != null) { dmgBonus = _evalTradeoffPbFormula(tr.damageBonus, prof); }
  const subTag = tr.freeLightsaberForm ? "freeform" : (am.secondaryTarget ? "cleave" : (sc || trKind));
  const key = `tradeoff:${normDisplay}:${trKind.toLowerCase()}:${subTag}`;
  if (seenKeys.has(key)) continue;
  seenKeys.add(key);
  const grant = {
   name: displayBase, attackBonus: atkPen > 0 ? -atkPen : 0, dcPenalty: dcPen > 0 ? dcPen : 0,
   rollModeMod: trKind === "forgoAdvantage" ? "forgoAdvantage" : null,
   critRangeDelta: Number(tr.critRangeDelta) || 0, extraAttacks: Number(tr.extraAttacks) || 0,
   extraAttackZone: String(tr.extraAttackZone || ""), freeLightsaberForm: Boolean(tr.freeLightsaberForm)
  };
  if (dmgBonus > 0) grant.damage = { flat: dmgBonus, damageType: "weapon", doublesOnCrit: false };
  else if (am.secondaryTarget && typeof am.secondaryTarget === "object") {
   grant.damage = { formula: String(am.secondaryTarget.damageFormula || ""), damageType: String(am.secondaryTarget.damageType || "weapon"), doublesOnCrit: am.secondaryTarget.doublesOnCrit === true, secondaryTargetOnly: true };
  }
  if (tr.maximizeDamage === true) {
   grant.maximizeDamage = (am.maximizeDamage && typeof am.maximizeDamage === "object") ? { ...am.maximizeDamage } : { enabled: true, requiresForgoAdvantage: trKind === "forgoAdvantage" };
  }
  const tagMap = { "2h": "2H", "1h": "1H", burst: "Burst", rapid: "Rapid" };
  const label = tr.freeLightsaberForm ? `${displayBase} (Free Form)` : (am.secondaryTarget ? `${displayBase} (Cleave)` : (tagMap[gripTag] ? `${displayBase} (${tagMap[gripTag]})` : displayBase));
  let summary = "";
  if (dcPen > 0 && dmgBonus > 0) summary = `−${dcPen} save DC, +${dmgBonus} damage`;
  else if (atkPen > 0 && dmgBonus > 0) summary = `−${atkPen} to hit, +${dmgBonus} damage`;
  else if (tr.summary) summary = interp(tr.summary);
  else if (am.actionModNote) summary = interp(am.actionModNote);
  out.push(mkOpt(key, "tradeoff", label, summary, grant, {
   tradeoffKind: trKind, requiresAdvantage: trKind === "forgoAdvantage",
   firstTurnOnly: Boolean(am.firstTurnOnly), firstRoundOnly: Boolean(am.firstRoundOnly),
   conditionKind: String(am.conditionKind || "").trim()
  }));
  continue;
 }
 const rawRm = String(am.rollMode || "").trim().toLowerCase();
 if ((rawRm === "advantage" || rawRm === "disadvantage") && (am.optional === true || am.targetSpecific === true || am.consumeEffectOnAttack === true || Boolean(am.condition))) {
  const key = `rollmode:${normDisplay}:${rawRm}`;
  if (!seenKeys.has(key)) {
   seenKeys.add(key);
   const rmTxt = rawRm === "advantage" ? "Advantage" : "Disadvantage";
   const actEff = typeof am.when?.activeEffect === "string" ? am.when.activeEffect : "";
   const summary = am.note ? interp(am.note ): `${rmTxt} on attack roll${am.condition ? ` (${interp(am.condition)})` : ""}.`;
   out.push(mkOpt(key, "rollModeMod", `${displayBase} (${rmTxt})`, summary,
    { name: displayBase, rollModeMod: rawRm, targetSpecific: Boolean(am.targetSpecific), consumeEffectOnAttack: Boolean(am.consumeEffectOnAttack), activeEffectName: actEff },
    { tradeoffKind: rawRm, requiresAdvantage: false, targetSpecific: Boolean(am.targetSpecific), consumeEffectOnAttack: Boolean(am.consumeEffectOnAttack), activeEffectName: actEff }
   ));
  }
 }
 if (am.ignoresShieldAC === true) {
  const key = `shield-bypass:${normSource}`;
  if (seenKeys.has(key)) continue;
  seenKeys.add(key);
  const label = `${displayBase} (Shield Bypass)`;
  const summary = am.actionModNote ? interp(am.actionModNote ): "Target gains no AC benefit from its shield for this attack.";
  out.push(mkOpt(key, "ignoresShieldAC", label, summary, { name: label, ignoresShieldAC: true }, {
   requiresAdvantage: false, firstTurnOnly: Boolean(am.firstTurnOnly), firstRoundOnly: Boolean(am.firstRoundOnly),
   conditionKind: String(am.conditionKind || "").trim()
  }));
 }
 if (am.when?.targetHpBelowMax === true) {
  const rawDmg = am.extraDice || am.extraDamageFormula || "";
  const flatDmg = Number(am.damageBonus) || 0;
  if (rawDmg || flatDmg > 0) {
   const key = `conddmg:${normDisplay}`;
   if (!seenKeys.has(key) && !existingRiderKeys.has(normDisplay)) {
    seenKeys.add(key);
    const dmg = rawDmg
     ? { formula: interp(rawDmg), damageType: String(am.damageType || "weapon"), doublesOnCrit: am.doublesOnCrit !== false }
     : { flat: flatDmg, damageType: String(am.damageType || "weapon"), doublesOnCrit: am.doublesOnCrit !== false };
    const summary = am.note ? interp(am.note) : (am.condition ? interp(am.condition) : "When target is below max HP.");
    out.push(mkOpt(key, "conditionalDamage", displayBase, summary, { name: displayBase, damage: dmg }, { defaultIncluded: false, requiresTargetHpBelowMax: true }));
   }
  }
 }
 const isNonHeadlineAtk = Boolean(am.condition || cadence === "oncePerTurn" || cadence === "oncePerRound" || am.when?.activeEffect);
 if (isNonHeadlineAtk && (am.attackBonus != null || am.attackBonusDie)) {
  const atkStr = am.attackBonus != null ? interp(am.attackBonus).replace(/\u2212/g, "-") : "";
  const atkNum = atkStr !== "" ? Number(atkStr) : 0;
  const hasFlat = Number.isFinite(atkNum) && atkNum !== 0 && !(Array.isArray(stats.attackBreakdown) && stats.attackBreakdown.some(t => t && normalizeName(t.source || t.label || "") === normSource));
  const evalDie = am.attackBonusDie ? interp(am.attackBonusDie).replace(/^\+\s*/, "").trim() : "";
  const hasDie = Boolean(evalDie) && !(Array.isArray(stats.attackBonusDice) && stats.attackBonusDice.some(d => d && normalizeName(d.sourceName || d.source?.name || d.label || "") === normSource));
  if (hasFlat || hasDie) {
   const key = `atkbonus:${normDisplay}`;
   if (!seenKeys.has(key) && !existingRiderKeys.has(normDisplay)) {
    seenKeys.add(key);
    const grant = { name: displayBase, ...(hasFlat ? { attackBonus: Math.trunc(atkNum) } : {}), ...(hasDie ? { attackBonusDie: evalDie } : {}) };
    const defaultInc = Boolean(am.when?.activeEffect && !am.requiresRangersQuarryTarget && !am.optional && !am.targetSpecific);
    const valTxt = [hasFlat ? (atkNum > 0 ? `+${Math.trunc(atkNum)}` : `${Math.trunc(atkNum)}`) : "", hasDie ? `+${evalDie}` : ""].filter(Boolean).join(" ");
    const summary = am.note ? interp(am.note) : `${valTxt} to attack roll${am.requiresRangersQuarryTarget ? " vs Ranger's Quarry" : ""}.`;
    out.push(mkOpt(key, "attackRollBonus", displayBase, summary, grant, { defaultIncluded: defaultInc }));
   }
  }
 }
 }
 return out;
}
function resolveWeaponDoubleRollTriggers(profile, session = null, stats = null, opts = {}) {
 if (!stats || typeof stats !== "object" || !Array.isArray(stats.doubleRollTriggers) || !stats.doubleRollTriggers.length) return [];
 const sess = (session && typeof session === "object") ? session : {};
 const o = (opts && typeof opts === "object") ? opts : {};
 const hasContext = o.hasAttackRoll !== undefined || o.hasSaveRoll !== undefined;
 const hasAttackRoll = o.hasAttackRoll === true;
 const hasSaveRoll = o.hasSaveRoll === true;
 const forgoAdv = o.forgoAdvantageApplied === true;
 let isKnownDisadv = false;
 if (hasContext && o.rollMode !== undefined && o.rollMode !== null) {
 const rm = o.rollMode;
 if (typeof rm === "string") {
 const rml = rm.trim().toLowerCase();
 isKnownDisadv = rml === "dis" || rml === "disadvantage";
 } else if (typeof rm === "object") {
 const rml = String(rm.mode || "").trim().toLowerCase();
 if (rml === "dis" || rml === "disadvantage") isKnownDisadv = true;
 else if (Boolean(rm.disadvantage) && !Boolean(rm.advantage)) isKnownDisadv = true;
 }
 }
 const outcome = hasContext ? String(o.outcome || "").trim().toLowerCase() : "";
 const rawToHit = o.effectiveToHit !== undefined ? o.effectiveToHit : stats.toHit;
 const hasNumericToHit = rawToHit !== null && rawToHit !== undefined && rawToHit !== "" && typeof rawToHit !== "boolean" && Number.isFinite(Number(rawToHit));
 const weaponAttackDC = hasNumericToHit ? (8 + Math.trunc(Number(rawToHit))) : null;
 const dcLabel = weaponAttackDC !== null ? ("DC " + weaponAttackDC) : "DC 8 + weapon attack bonus";
 const out = [];
 const seenKeys = new Set();
 for (const drt of stats.doubleRollTriggers) {
 if (!drt || typeof drt !== "object") continue;
 const mode = String(drt.mode || "").trim();
 if (mode !== "advDoubleHit" && mode !== "disadvDoubleFail") continue;
 if (String(drt.scope || "").trim().toLowerCase() === "reaction") continue;
 if (hasContext) {
 if (mode === "advDoubleHit") {
 if (!hasAttackRoll || forgoAdv || isKnownDisadv || outcome === "miss") continue;
 } else if (mode === "disadvDoubleFail") {
 if (!hasSaveRoll || (hasAttackRoll && outcome === "miss") || outcome === "saved" || outcome === "save-pass" || outcome === "save-half" || outcome === "save-none") continue;
 }
 }
 const sourceName = String(drt.sourceName || drt.source?.name || "Weapon Supremacy").trim();
 const key = `drt:${normalizeName(sourceName)}:${mode}`;
 if (seenKeys.has(key)) continue;
 seenKeys.add(key);
 const modeLabel = mode === "advDoubleHit" ? "Double Hit" : "Double Fail";
 let note = String(drt.note || "").trim();
 if (note.includes("{weaponAttackDC}")) note = note.replace(/\{weaponAttackDC\}/g, dcLabel);
 if (note.includes("{")) {
 note = String(interpolateRuleTokens(note, profile, sess) || note).trim();
 }
 const saveObj = (drt.save && typeof drt.save === "object")
 ? {
  ability: String(drt.save.ability || "").trim(),
  dc: (drt.save.dc != null && Number.isFinite(Number(drt.save.dc)))
  ? Math.trunc(Number(drt.save.dc))
  : (String(drt.save.dcFormula || "").trim() === "weaponAttackDC" ? weaponAttackDC : null),
  dcFormula: String(drt.save.dcFormula || ""),
  saveEffect: String(drt.save.saveEffect || "none")
 }
 : null;
 out.push({
 id: key,
 key,
 canonicalKey: key,
 mode,
 modeLabel,
 sourceName,
 sourceKind: drt.source?.kind || "weaponSupremacy",
 source: drt.source ? { ...drt.source } : { kind: "weaponSupremacy", name: sourceName, detail: "" },
 damageRollMode: String(drt.damageRollMode || "").trim(),
 save: saveObj,
 condition: String(drt.condition || "").trim(),
 sizeLimit: String(drt.sizeLimit || "").trim(),
 durationSpec: drt.durationSpec || null,
 note
 });
 }
 return out;
}
function _resolveContestedSkillEntry(skillName, profile, sess, fallbackAbility = null) {
 const clean = String(skillName || "").trim();
 const canonAbs = ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"];
 const skillMap = (skills) ? skills : {};
 const matchedKey = clean ? (Object.keys(skillMap).find(k => k.toLowerCase() === clean.toLowerCase()) || clean) : "";
 const defaultAbility = matchedKey
 ? (skillMap[matchedKey] || null)
 : (fallbackAbility ? (canonAbs.find(a => a.toLowerCase() === fallbackAbility.toLowerCase()) || fallbackAbility) : null);
 if (!matchedKey && !defaultAbility) return null;
 if (!profile || typeof profile !== "object") {
 return { skill: matchedKey || null, ability: defaultAbility, bonus: null, bonusDice: [], display: "", advantage: [], disadvantage: [] };
 }
 const scores = effectiveScores(profile, sess);
 const prof = Math.max(2, Number(profile?.proficiency) || 2);
 const baseRank = matchedKey ? (Number(effectiveTraining(profile, sess)[matchedKey]) || 0) : 0;
 const skEff = resolveSkillEffects(profile, sess, matchedKey, defaultAbility || "Strength");
 const effAb = skEff.effectiveAbility || defaultAbility || "Strength";
 const effRank = Math.max(baseRank, Number(skEff.profRank) || 0, skEff.halfProficiency ? 0.5 : 0);
 const abMod = modifier(scores[effAb]);
 const effAbBonus = !matchedKey ? (Number(activeEffectModifiers(profile, sess)?.abilityCheckBonuses?.[effAb]) || 0) : 0;
 const man = Number(sess?.statModifiers?.[(matchedKey ? "skill:" + matchedKey : "check:" + effAb)]) || 0;
 const total = abMod + Math.floor(effRank * prof) + (Number(skEff.bonus) || 0) + effAbBonus + man;
 const bonusDice = Array.isArray(skEff.bonusDice) ? skEff.bonusDice.slice() : [];
 const display = formatToHitDisplay(total, bonusDice);
 return {
 skill: matchedKey || null,
 ability: effAb,
 bonus: total,
 bonusDice,
 display,
 advantage: Array.isArray(skEff.advantage) ? skEff.advantage.slice() : [],
 disadvantage: Array.isArray(skEff.disadvantage) ? skEff.disadvantage.slice() : []
 };
}
function resolveContestedCheckMeta(rawContestedCheck, profile = null, session = null) {
 if (!rawContestedCheck || typeof rawContestedCheck !== "object") return null;
 const sess = (session && typeof session === "object") ? session : {};
 const cleanStr = v => { const s = String(v ?? "").trim(); return s || null; };
 const cleanList = arr => {
 if (!Array.isArray(arr)) return null;
 const out = [], seen = new Set();
 for (const item of arr) {
 const s = String(item ?? "").trim();
 if (!s || seen.has(s.toLowerCase())) continue;
 seen.add(s.toLowerCase());
 out.push(s);
 }
 return out.length ? out : null;
 };
 const actorSkill = cleanStr(rawContestedCheck.actorSkill);
 const actorSkillChoices = cleanList(rawContestedCheck.actorSkillChoices);
 const actorAbilityRaw = cleanStr(rawContestedCheck.actorAbility);
 const opponentSkills = cleanList(rawContestedCheck.opponentSkills);
 const opponentAbility = cleanStr(rawContestedCheck.opponentAbility);
 if (!actorSkill && !actorSkillChoices && !actorAbilityRaw && !opponentSkills && !opponentAbility) return null;
 let actorAbility = actorAbilityRaw, actorBonus = null, actorBonusDice = [], actorBonusDisplay = "", actorSkillOptions = null;
 let chosen = null;
 if (actorSkill) {
 chosen = _resolveContestedSkillEntry(actorSkill, profile, sess);
 } else if (actorSkillChoices) {
 actorSkillOptions = actorSkillChoices.map(sk => _resolveContestedSkillEntry(sk, profile, sess)).filter(Boolean);
 chosen = actorSkillOptions.reduce((acc, cur) => (!acc || (cur.bonus !== null && (acc.bonus === null || cur.bonus > acc.bonus)) ? cur : acc), null);
 } else if (actorAbility) {
 chosen = _resolveContestedSkillEntry("", profile, sess, actorAbility);
 }
 if (chosen) {
 actorAbility = chosen.ability || actorAbility;
 actorBonus = chosen.bonus;
 actorBonusDice = chosen.bonusDice;
 actorBonusDisplay = chosen.display;
 }
 return {
 actorSkill,
 actorSkillChoices,
 actorSkillOptions,
 actorAbility,
 actorBonus,
 actorBonusDice,
 actorBonusDisplay,
 opponentSkills,
 opponentAbility,
 opponentLabel: opponentSkills ? opponentSkills.join(" or ") : (opponentAbility || ""),
 opponentAdvantageCondition: cleanStr(rawContestedCheck.opponentAdvantageCondition),
 onFailEffect: (rawContestedCheck.onFailEffect && typeof rawContestedCheck.onFailEffect === "object") ? ((cleanStr(rawContestedCheck.onFailEffect.name) || cleanStr(rawContestedCheck.onFailEffect.note)) ? { name: cleanStr(rawContestedCheck.onFailEffect.name) || "", ...(cleanStr(rawContestedCheck.onFailEffect.note) ? { note: cleanStr(rawContestedCheck.onFailEffect.note) } : {}), ...(rawContestedCheck.onFailEffect.durationSpec ? { durationSpec: rawContestedCheck.onFailEffect.durationSpec } : {}) } : null) : cleanStr(rawContestedCheck.onFailEffect),
 onFailCondition: cleanStr(rawContestedCheck.onFailCondition),
 onFailEndEffect: cleanStr(rawContestedCheck.onFailEndEffect),
 cooldownNote: cleanStr(rawContestedCheck.cooldownNote),
 optional: Boolean(rawContestedCheck.optional)
 };
}
function _normalizeContestOutcomeValue(raw) {
 if (raw === true) return "succeeded";
 if (raw === false) return "failed";
 if (raw == null) return null;
 const s = String(raw).trim().toLowerCase();
 if (s === "succeeded" || s === "success" || s === "won" || s === "win") return "succeeded";
 if (s === "failed" || s === "fail" || s === "lost" || s === "loss") return "failed";
 return null;
}
function _resolveRiderContestOutcome(rider, grant, contestOutcomes) {
 const direct = _normalizeContestOutcomeValue(rider?.contestOutcome);
 if (direct) return direct;
 if (!contestOutcomes) return null;
 const keys = [
 rider?.canonicalKey,
 rider?.id,
 rider?.name,
 rider?.title,
 grant?.name
 ].map(k => String(k || "").trim()).filter(Boolean);
 const isMap = contestOutcomes instanceof Map;
 for (const k of keys) {
 const val = isMap ? contestOutcomes.get(k) : contestOutcomes[k];
 const norm = _normalizeContestOutcomeValue(val);
 if (norm) return norm;
 }
 const lowerKeys = new Set(keys.map(k => k.toLowerCase()));
 const entries = isMap ? Array.from(contestOutcomes.entries()) : Object.entries(contestOutcomes);
 for (const [ek, ev] of entries) {
 if (lowerKeys.has(String(ek || "").trim().toLowerCase())) {
 const norm = _normalizeContestOutcomeValue(ev);
 if (norm) return norm;
 }
 }
 return null;
}
function computeSelectedWeaponRiderModifiers(profile, session = null, stats = null, selectedRiders = [], opts = {}) {
 const sess = (session && typeof session === "object") ? session : {};
 const o = (opts && typeof opts === "object") ? opts : {};
 const weaponType = String(stats?.type || o.weaponDamageType || "").trim().toLowerCase();
 const riderList = Array.isArray(selectedRiders)
 ? selectedRiders.filter(r => r && typeof r === "object")
 : (selectedRiders && typeof selectedRiders === "object" ? [selectedRiders] : []);
 const activeDoubleRollList = Array.isArray(o.activeDoubleRollTriggers)
 ? o.activeDoubleRollTriggers.filter(d => d && typeof d === "object")
 : [];
 let attackBonusFlat = 0, dcPenalty = 0, critRangeDelta = 0, ignoresShieldAC = false, coverReduction = 0, replaceDamage = false;
 let replaceDamageFormula = null, replaceDamageCritFormula = null, replaceDamageType = null, replaceDamageKind = null;
 let replaceDamageTerms = [], replaceDamageBonus = 0, replaceDamageDoublesOnCrit = true;
 let damageMultiplier = null, maximizeDamage = null, damageRollMode = "", overrideDamageType = "";
 const overrideDamageTypeOptions = [];
 const _pushOverrideTypeOpt = (t) => {
 const clean = String(t || "").trim().toLowerCase();
 if (clean && !overrideDamageTypeOptions.includes(clean)) overrideDamageTypeOptions.push(clean);
 };
 const _selDmgTypeRaw = String(o.selectedActionUpgradeDamageType || o.overrideDamageType || "").trim().toLowerCase();
 const _selUpgradeKeys = new Set(
 (Array.isArray(o.selectedActionUpgrades) ? o.selectedActionUpgrades : [])
 .map(k => normalizeName(String(k || "")))
 .filter(Boolean)
 );
 if (Array.isArray(stats?.overrideDamageTypeOptions)) {
 for (const t of stats.overrideDamageTypeOptions) _pushOverrideTypeOpt(t);
 }
 const attackBonusDice = [], advantageSources = [], disadvantageSources = [], forgoAdvantageSources = [];
 const extraDamageTerms = [], secondaryTargetTerms = [], provenanceTerms = [];
 const damageRollModeSources = [], activeDoubleRollEffects = [];
 const riders = [], contestResults = [], failedContests = [], pendingContests = [];
 const contestOutcomes = o.contestOutcomes || null;
 const riderContestGate = riderList.map(rider => {
 const grant = (rider.grant && typeof rider.grant === "object") ? rider.grant
 : ((rider.action?.grant && typeof rider.action.grant === "object") ? rider.action.grant : rider);
 const rawCC = rider.contestedCheck || grant.contestedCheck || rider.action?.contestedCheck || null;
 if (!rawCC) return { hasContest: false, allowed: true, status: null, entry: null };
 const sourceName = String(rider.name || rider.title || rider.sourceName || grant.name || "Rider").trim();
 const phase = String(rider.phase || rider.weaponRider?.phase || grant.weaponRider?.phase || "preAttack").trim();
 const ccMeta = (rawCC && typeof rawCC === "object" && Object.prototype.hasOwnProperty.call(rawCC, "actorBonusDisplay"))
 ? rawCC
 : resolveContestedCheckMeta(rawCC, profile, sess);
 const outcome = _resolveRiderContestOutcome(rider, grant, contestOutcomes);
 const status = outcome === "succeeded" ? "succeeded" : (outcome === "failed" ? "failed" : "pending");
 const entry = {
 key: String(rider.canonicalKey || rider.id || sourceName),
 name: sourceName,
 phase,
 status,
 contestedCheck: ccMeta,
 onFailEffect: ccMeta?.onFailEffect || null,
 onFailCondition: ccMeta?.onFailCondition || null,
 onFailEndEffect: ccMeta?.onFailEndEffect || null,
 cooldownNote: ccMeta?.cooldownNote || null
 };
 contestResults.push(entry);
 if (status === "failed") {
 failedContests.push(entry);
 const failNotes = [entry.onFailEndEffect ? ("Ends " + entry.onFailEndEffect) : null, entry.onFailCondition, entry.onFailEffect, entry.cooldownNote].filter(Boolean);
 provenanceTerms.push({ label: "Contest failed", value: failNotes.join(" · ") || "Contest failed", sourceName, phase });
 } else if (status === "pending") {
 pendingContests.push(entry);
 }
 return { hasContest: true, allowed: status === "succeeded", status, entry };
 });
 const signedVal = n => (n >= 0 ? "+" + n : "−" + Math.abs(n));
 for (let ri = 0; ri < riderList.length; ri++) {
 if (!riderContestGate[ri].allowed) continue;
 const rider = riderList[ri];
 const grant = (rider.grant && typeof rider.grant === "object") ? rider.grant
 : ((rider.action?.grant && typeof rider.action.grant === "object") ? rider.action.grant : rider);
 const sourceName = String(rider.name || rider.title || rider.sourceName || grant.name || "Rider").trim();
 const phase = String(rider.phase || rider.weaponRider?.phase || grant.weaponRider?.phase || "preAttack").trim();
 if (typeof grant.rollModeMod === "string") {
 const rm = grant.rollModeMod.trim();
 if (rm === "advantage") { advantageSources.push(sourceName); provenanceTerms.push({ label: "Roll mode", value: "Advantage", sourceName, phase }); }
 else if (rm === "disadvantage") { disadvantageSources.push(sourceName); provenanceTerms.push({ label: "Roll mode", value: "Disadvantage", sourceName, phase }); }
 else if (rm === "forgoAdvantage") forgoAdvantageSources.push(sourceName);
 }
 }
 const baseRM = o.baseRollMode;
 const baseHasAdv = Boolean(baseRM === "advantage" || baseRM === "adv" || (baseRM && typeof baseRM === "object" && (baseRM.advantage || baseRM.tone === "advantage" || baseRM.rollMode === "adv")));
 const baseHasDisadv = Boolean(baseRM === "disadvantage" || baseRM === "dis" || (baseRM && typeof baseRM === "object" && (baseRM.disadvantage || baseRM.tone === "disadvantage" || baseRM.rollMode === "dis")));
 const anyAdv = baseHasAdv || advantageSources.length > 0;
 const anyDisadv = baseHasDisadv || disadvantageSources.length > 0;
 const netBeforeForgo = (anyAdv && anyDisadv) ? "normal" : (anyAdv ? "advantage" : (anyDisadv ? "disadvantage" : "normal"));
 let rollModeMod = null, forgoAdvantageApplied = false, forgoAdvantageSource = "";
 if (forgoAdvantageSources.length > 0 && netBeforeForgo === "advantage") {
 rollModeMod = "forgoAdvantage"; forgoAdvantageApplied = true; forgoAdvantageSource = forgoAdvantageSources[0];
 provenanceTerms.push({ label: "Advantage forgone", value: "Advantage forgone (" + forgoAdvantageSource + ")", sourceName: forgoAdvantageSource, phase: "preAttack" });
 } else if (advantageSources.length > 0 && !disadvantageSources.length && !baseHasDisadv) rollModeMod = "advantage";
 else if (disadvantageSources.length > 0 && !advantageSources.length && !baseHasAdv) rollModeMod = "disadvantage";
 for (let ri = 0; ri < riderList.length; ri++) {
 if (!riderContestGate[ri].allowed) continue;
 const rider = riderList[ri];
 const grant = (rider.grant && typeof rider.grant === "object") ? rider.grant
 : ((rider.action?.grant && typeof rider.action.grant === "object") ? rider.action.grant : rider);
 const sourceName = String(rider.name || rider.title || rider.sourceName || grant.name || "Rider").trim();
 const phase = String(rider.phase || rider.weaponRider?.phase || grant.weaponRider?.phase || "preAttack").trim();
 const requiresForgoGate = String(grant.rollModeMod || "").trim() === "forgoAdvantage";
 if (grant.attackBonus != null && grant.attackBonus !== "") {
 const n = Number(_riderInterpolateString(grant.attackBonus, profile, sess, rider).replace(/−/g, "-"));
 if (Number.isFinite(n) && n !== 0) {
 const iv = Math.trunc(n);
 attackBonusFlat += iv;
 provenanceTerms.push({ label: "Attack bonus", value: signedVal(iv), sourceName, phase });
 }
 }
 if (grant.dcPenalty != null && grant.dcPenalty !== "") {
 const dp = Math.trunc(Number(grant.dcPenalty) || 0);
 if (dp > 0) {
 dcPenalty += dp;
 provenanceTerms.push({ label: "Save DC penalty", value: "−" + dp, sourceName, phase });
 }
 }
 if (grant.attackBonusDie != null && String(grant.attackBonusDie).trim()) {
 let d = _riderInterpolateString(grant.attackBonusDie, profile, sess, rider).replace(/^\+\s*/, "").trim();
 if (/^d\d+$/i.test(d)) d = "1" + d;
 if (d) { attackBonusDice.push(d); provenanceTerms.push({ label: "Attack die", value: "+" + d, sourceName, phase }); }
 }
 if (grant.ignoresShieldAC === true) { ignoresShieldAC = true; provenanceTerms.push({ label: "Shield bypass", value: "Ignores shield AC", sourceName, phase }); }
 const cr = Math.trunc(Number(grant.coverReduction) || 0);
 if (cr > 0) { coverReduction = Math.max(coverReduction, cr); provenanceTerms.push({ label: "Cover reduction", value: "−" + cr + " cover", sourceName, phase }); }
 const crd = Math.trunc(Number(grant.critRangeDelta) || 0);
 if (crd > 0 && (!requiresForgoGate || forgoAdvantageApplied)) {
 critRangeDelta += crd;
 provenanceTerms.push({ label: "Crit range", value: "+" + crd + " crit range", sourceName, phase });
 }
 const damageSpec = (grant.damage && typeof grant.damage === "object") ? grant.damage
 : ((rider.power?.combat?.damage && typeof rider.power.combat.damage === "object") ? rider.power.combat.damage : null);
 const riderSpendAmount = _resolveRiderSpendAmount(rider, grant, o.riderSpendAmounts);
 const riderDamageOpts = { spendAmount: riderSpendAmount, grant, cost: rider.cost || grant.cost || null };
 if (grant.replaceDamage === true) {
 replaceDamage = true;
 const p = damageSpec ? _riderParseDamageSpec(damageSpec, profile, sess, rider, weaponType, riderDamageOpts) : null;
 if (p && !p.secondaryTargetOnly) {
 replaceDamageFormula = p.formula; replaceDamageCritFormula = p.critFormula;
 replaceDamageType = p.damageType || null; replaceDamageKind = p.kind;
 replaceDamageTerms = p.terms; replaceDamageBonus = p.bonus; replaceDamageDoublesOnCrit = p.doublesOnCrit;
 provenanceTerms.push({ label: p.kind === "healing" ? "Healing" : "Replaces damage", value: p.formula + (p.damageType ? " " + p.damageType : ""), sourceName, phase });
 } else {
 replaceDamageFormula = null; replaceDamageCritFormula = null; replaceDamageType = null; replaceDamageKind = null;
 replaceDamageTerms = []; replaceDamageBonus = 0; replaceDamageDoublesOnCrit = false;
 provenanceTerms.push({ label: "Replaces damage", value: "No damage", sourceName, phase });
 }
 } else if (damageSpec) {
 const p = _riderParseDamageSpec(damageSpec, profile, sess, rider, weaponType, riderDamageOpts);
 if (p) {
 const tl = p.damageType ? (" " + p.damageType) : "";
 if (p.secondaryTargetOnly) {
 secondaryTargetTerms.push({ formula: p.formula, terms: p.terms, bonus: p.bonus, damageType: p.damageType, sourceName });
 provenanceTerms.push({ label: "Secondary target", value: p.formula + tl, sourceName, phase });
 } else {
 extraDamageTerms.push({ formula: p.formula, critFormula: p.critFormula, terms: p.terms, bonus: p.bonus, damageType: p.damageType, kind: p.kind, doublesOnCrit: p.doublesOnCrit, sourceName, ...(p.pointsSpent !== undefined ? { pointsSpent: p.pointsSpent } : {}) });
 provenanceTerms.push({ label: p.kind === "healing" ? "Healing" : "Extra damage", value: "+" + p.formula + tl, sourceName, phase });
 }
 }
 }
 if (grant.damageMultiplier != null && grant.damageMultiplier !== "") {
 const m = Number(grant.damageMultiplier);
 if (Number.isFinite(m) && m >= 0) {
 damageMultiplier = m === 0 ? 0 : (damageMultiplier === 0 ? 0 : (damageMultiplier === null ? m : damageMultiplier * m));
 provenanceTerms.push({ label: "Damage multiplier", value: m === 0 ? "0 damage (no damage on hit)" : "×" + m, sourceName, phase });
 }
 }
 if (grant.maximizeDamage && typeof grant.maximizeDamage === "object") {
 if (!(grant.maximizeDamage.requiresForgoAdvantage === true && !forgoAdvantageApplied)) {
 const md = Object.assign({}, grant.maximizeDamage, { sourceName });
 if (md.dieFormula) {
 let rd = _riderInterpolateString(md.dieFormula, profile, sess, rider);
 if (/^d\d+$/i.test(rd)) rd = "1" + rd;
 md.resolvedDieFormula = rd;
 }
 maximizeDamage = md;
 provenanceTerms.push({ label: "Maximize damage", value: md.note ? String(md.note) : (md.onRollMin ? "Roll " + md.onRollMin + "+ on " + (md.resolvedDieFormula || md.dieFormula || "die") + " to maximize damage" : "Maximize damage"), sourceName, phase });
 }
 }
 const _directOv = grant.overrideDamageType;
 if (typeof _directOv === "string" && _directOv.trim()) {
 overrideDamageType = _directOv.trim().toLowerCase();
 } else if (Array.isArray(_directOv)) {
 const _ovList = _directOv.map(t => String(t || "").trim().toLowerCase()).filter(Boolean);
 if (_ovList.length === 1) overrideDamageType = _ovList[0];
 else for (const t of _ovList) _pushOverrideTypeOpt(t);
 }
 const _riderUpgrades = Array.isArray(rider.actionUpgrades)
 ? rider.actionUpgrades
 : (Array.isArray(rider.action?.actionUpgrades) ? rider.action.actionUpgrades : []);
 for (const au of _riderUpgrades) {
 if (!au || typeof au !== "object") continue;
 const auSrcName = String(au.source?.name || sourceName).trim();
 const auKeys = [normalizeName(auSrcName), normalizeName(au.targetAction || "")].filter(Boolean);
 const auExplicitlySelected = auKeys.some(k => _selUpgradeKeys.has(k));
 const lc = v => typeof v === "string" ? v.trim().toLowerCase() : "";
 const auTypes = [], auOptObjs = [];
 for (const t of (Array.isArray(au.overrideDamageType) ? au.overrideDamageType : [au.overrideDamageType])) {
 const c = lc(t); if (c && !auTypes.includes(c)) auTypes.push(c);
 }
 for (const opt of (Array.isArray(au.damageTypeOptions) ? au.damageTypeOptions : [])) {
 if (opt && typeof opt === "object") {
  const o = { id: normalizeName(opt.id || ""), overrideDamageType: lc(opt.overrideDamageType), damageType: lc(opt.damageType), extraDamageFormula: typeof opt.extraDamageFormula === "string" ? opt.extraDamageFormula.trim() : "" };
  auOptObjs.push(o);
  if (o.overrideDamageType && !auTypes.includes(o.overrideDamageType)) auTypes.push(o.overrideDamageType);
 } else { const c = lc(opt); if (c && !auTypes.includes(c)) auTypes.push(c); }
 }
 auTypes.forEach(_pushOverrideTypeOpt);
 const matchedOptObj = (_selDmgTypeRaw && auOptObjs.length)
 ? auOptObjs.find(o => (o.id && o.id === normalizeName(_selDmgTypeRaw)) || o.overrideDamageType === _selDmgTypeRaw || o.damageType === _selDmgTypeRaw) || null
 : null;
 let auMatchedType = "";
 if (matchedOptObj) {
 if (matchedOptObj.overrideDamageType) {
  auMatchedType = matchedOptObj.overrideDamageType;
  overrideDamageType = auMatchedType;
  provenanceTerms.push({ label: "Damage type", value: auMatchedType, sourceName: auSrcName, phase });
 }
 } else if (auTypes.length === 1 && (!au.optional || auExplicitlySelected || (_selDmgTypeRaw && _selDmgTypeRaw === auTypes[0]))) {
 auMatchedType = auTypes[0];
 overrideDamageType = auMatchedType;
 provenanceTerms.push({ label: "Damage type", value: auMatchedType, sourceName: auSrcName, phase });
 } else if (auTypes.length > 1 && _selDmgTypeRaw && auTypes.includes(_selDmgTypeRaw)) {
 auMatchedType = _selDmgTypeRaw;
 overrideDamageType = auMatchedType;
 provenanceTerms.push({ label: "Damage type", value: auMatchedType, sourceName: auSrcName, phase });
 }
 const effExtraFormula = (matchedOptObj && matchedOptObj.extraDamageFormula) ? matchedOptObj.extraDamageFormula : au.extraDamageFormula;
 const optActivated = Boolean(matchedOptObj) || Boolean(auMatchedType);
 if (effExtraFormula && (!au.optional || auExplicitlySelected || optActivated)) {
 const auDmgType = (matchedOptObj && (matchedOptObj.damageType || matchedOptObj.overrideDamageType)) || auMatchedType || overrideDamageType || weaponType;
 const pAu = _riderParseDamageSpec({ formula: String(effExtraFormula), damageType: auDmgType }, profile, sess, rider, auDmgType);
 if (pAu) {
 const tlAu = pAu.damageType ? (" " + pAu.damageType) : "";
 extraDamageTerms.push({ formula: pAu.formula, critFormula: pAu.critFormula, terms: pAu.terms, bonus: pAu.bonus, damageType: pAu.damageType, kind: pAu.kind, doublesOnCrit: pAu.doublesOnCrit, sourceName: auSrcName });
 provenanceTerms.push({ label: "Extra damage", value: "+" + pAu.formula + tlAu, sourceName: auSrcName, phase });
 }
 }
 }
 const subRiders = Array.isArray(grant.riders) ? grant.riders : (Array.isArray(rider.riders) ? rider.riders : []);
 for (const sr of subRiders) {
 if (sr && typeof sr === "object") riders.push(Object.assign({}, sr, { sourceName }));
 }
 }
 if (!overrideDamageType && _selDmgTypeRaw && overrideDamageTypeOptions.includes(_selDmgTypeRaw)) {
 overrideDamageType = _selDmgTypeRaw;
 provenanceTerms.push({ label: "Damage type", value: overrideDamageType, sourceName: "Damage type choice", phase: "preAttack" });
 }
 for (const drt of activeDoubleRollList) {
 const mode = String(drt.mode || "").trim();
 if (mode !== "advDoubleHit" && mode !== "disadvDoubleFail") continue;
 const sourceName = String(drt.sourceName || "Weapon Supremacy").trim();
 const modeLabel = drt.modeLabel || (mode === "advDoubleHit" ? "Double Hit" : "Double Fail");
 const effEntry = {
 sourceName,
 mode,
 modeLabel,
 damageRollMode: String(drt.damageRollMode || "").trim(),
 save: drt.save ? { ...drt.save } : null,
 condition: String(drt.condition || "").trim(),
 note: String(drt.note || "").trim()
 };
 activeDoubleRollEffects.push(effEntry);
 if (effEntry.damageRollMode === "pmax") {
 damageRollMode = "pmax";
 if (!damageRollModeSources.includes(sourceName)) damageRollModeSources.push(sourceName);
 provenanceTerms.push({ label: "Damage roll", value: "Advantage on damage roll (roll twice, take higher)", sourceName, phase: "result" });
 } else if (effEntry.note) {
 provenanceTerms.push({ label: modeLabel, value: effEntry.note, sourceName, phase: "result" });
 }
 }
 const hasModifiers = Boolean(attackBonusFlat || dcPenalty > 0 || critRangeDelta > 0 || attackBonusDice.length || rollModeMod || advantageSources.length || disadvantageSources.length || ignoresShieldAC || coverReduction > 0 || replaceDamage || overrideDamageType || extraDamageTerms.length || secondaryTargetTerms.length || damageMultiplier !== null || maximizeDamage !== null || damageRollMode === "pmax" || activeDoubleRollEffects.length > 0);
 return {
 attackBonusFlat, dcPenalty, critRangeDelta, attackBonusDice, rollModeMod, advantageSources, disadvantageSources, forgoAdvantageApplied, forgoAdvantageSource,
 ignoresShieldAC, coverReduction, replaceDamage, replaceDamageFormula, replaceDamageCritFormula, replaceDamageType, replaceDamageKind,
 replaceDamageTerms, replaceDamageBonus, replaceDamageDoublesOnCrit, overrideDamageType, overrideDamageTypeOptions, extraDamageTerms, secondaryTargetTerms, damageMultiplier,
 maximizeDamage, damageRollMode, damageRollModeSources, activeDoubleRollEffects, riders, contestResults, failedContests, pendingContests, provenanceTerms, hasModifiers
 };
}
function _normalizeTriggerDamageTypes(raw) {
 if (!Array.isArray(raw) || !raw.length) return null;
 const out = [];
 const seen = new Set();
 for (const item of raw) {
 const clean = String(item || "").trim().toLowerCase();
 if (!clean || seen.has(clean)) continue;
 seen.add(clean);
 out.push(clean);
 }
 return out.length ? out : null;
}
function _resolveSecondaryTargetSpec(raw, ag, profile = null, sess = null) {
 if (!raw || typeof raw !== "object") return null;
 const interpOpts = _effectInterpOpts(ag);
 const out = { ...raw };
 out.count = Math.max(1, Math.trunc(Number(raw.count)) || 1);
 if (raw.rangeFeet !== undefined && raw.rangeFeet !== null && Number.isFinite(Number(raw.rangeFeet))) {
 out.rangeFeet = Number(raw.rangeFeet);
 }
 if (raw.damageFormula != null && String(raw.damageFormula).trim()) {
 out.damageFormula = _interp(String(raw.damageFormula), profile, sess, interpOpts).trim();
 } else if (raw.damageFormula != null) {
 out.damageFormula = "";
 }
 if (raw.damageType != null) {
 out.damageType = String(raw.damageType || "").trim().toLowerCase();
 }
 out.doublesOnCrit = Boolean(raw.doublesOnCrit);
 out.cannotRetrigger = raw.cannotRetrigger !== undefined ? Boolean(raw.cannotRetrigger) : true;
 out.differentTarget = raw.differentTarget !== undefined ? Boolean(raw.differentTarget) : true;
 if (typeof raw.note === "string" && raw.note.trim()) {
 out.note = _interp(raw.note, profile, sess, interpOpts).trim();
 }
 return out;
}
function _resolveTriggerChoices(raw, ag, profile = null, sess = null) {
 if (!raw || typeof raw !== "object" || !Array.isArray(raw.options) || !raw.options.length) return null;
 const interpOpts = _effectInterpOpts(ag);
 const mode = String(raw.mode || "single").trim().toLowerCase() === "multi" ? "multi" : "single";
 const options = [];
 for (const opt of raw.options) {
 if (!opt || typeof opt !== "object") continue;
 const id = String(opt.id || "").trim();
 if (!id) continue;
 const resolved = { ...opt, id };
 resolved.label = _interp(String(opt.label || id), profile, sess, interpOpts).trim() || id;
 if (opt.summary != null) {
 resolved.summary = _interp(String(opt.summary), profile, sess, interpOpts).trim();
 }
 if (opt.damage && typeof opt.damage === "object") {
 const dmg = _resolveScaledActionGrantDamage({ ...ag, damage: opt.damage }, profile, sess) || { ...opt.damage };
 if (dmg.formula != null && String(dmg.formula).trim()) {
 dmg.formula = _interp(String(dmg.formula), profile, sess, interpOpts).trim();
 }
 resolved.damage = dmg;
 }
 if (opt.secondaryTarget && typeof opt.secondaryTarget === "object") {
 resolved.secondaryTarget = _resolveSecondaryTargetSpec(opt.secondaryTarget, ag, profile, sess);
 }
 if (Array.isArray(opt.riders)) {
 resolved.riders = opt.riders.map(r => {
 if (!r || typeof r !== "object") return r;
 const rc = { ...r };
 if (typeof rc.note === "string" && rc.note.trim()) rc.note = _interp(rc.note, profile, sess, interpOpts).trim();
 if (typeof rc.formula === "string" && rc.formula.trim()) rc.formula = _interp(rc.formula, profile, sess, interpOpts).trim();
 if (typeof rc.damageFormula === "string" && rc.damageFormula.trim()) rc.damageFormula = _interp(rc.damageFormula, profile, sess, interpOpts).trim();
 return rc;
 });
 }
 if (opt.toggleEffect && typeof opt.toggleEffect === "object") {
 const te = { ...opt.toggleEffect };
 if (typeof te.note === "string" && te.note.trim()) te.note = _interp(te.note, profile, sess, interpOpts).trim();
 resolved.toggleEffect = te;
 }
 if (opt.activeEffect && typeof opt.activeEffect === "object") {
 const ae = { ...opt.activeEffect };
 if (typeof ae.note === "string" && ae.note.trim()) ae.note = _interp(ae.note, profile, sess, interpOpts).trim();
 resolved.activeEffect = ae;
 }
 options.push(resolved);
 }
 return options.length ? { mode, options } : null;
}
function resolveGrantedActions(profile, session = null, opts = {}) {
 if (!profile || typeof profile !== "object") return [];
 const sess = (session && typeof session === "object") ? session : {};
 const resEff = resolveResourceEffects(profile, sess);
 const displayGrants = resolveDisplayActionGrants(profile, sess, opts);
 const allResList = characterResources(profile, sess);
 const cond = conditionState(sess);
 const blocked = Boolean(cond?.incapacitated);
 const canReactNow = typeof canReact === "function" ? canReact(sess) : !blocked;
 const armor = armorStats(profile, sess);
 const casting = castingStats(profile, sess);
 const focusPoolRes = allResList.find(r => r && r.id === "focus") || null;
 const superiorityPoolRes = allResList.find(r => r && r.id === "superiority") || null;
 const legendaryPoolRes = allResList.find(r => r && r.id === "statblock:legendary") || null;
 const allowsHeavyRage = Boolean(
 (resolveDefenseEffects(profile, sess).combatTraits || []).some(ct => ct.kind === "rageInHeavyArmor")
 );
 const hasUnanchoredShield = equippedUnanchoredShield(sess);
 const _upgradeZoneRank = z => {
 const nz = _normalizeGrantedActionZone(z);
 if (nz === "special") return 4;
 if (nz === "reaction") return 3;
 if (nz === "bonus") return 2;
 return 1;
 };
 const actionUpgradeBuckets = new Map();
 const _pushUpgradeKey = (k, au) => {
 if (!k) return;
 let arr = actionUpgradeBuckets.get(k);
 if (!arr) { arr = []; actionUpgradeBuckets.set(k, arr); }
 if (!arr.includes(au)) arr.push(au);
 };
 for (const au of (resEff.actionUpgrades || [])) {
 if (!au?.targetAction) continue;
 _pushUpgradeKey(normalizeName(au.targetAction), au);
 _pushUpgradeKey(canonicalActionKey(au.targetAction), au);
 _pushUpgradeKey(canonicalActionBaseKey(au.targetAction), au);
 _pushUpgradeKey(canonicalActionSubKey(au.targetAction), au);
 }
 const _allEffsForSaveRouting = collectCharacterEffects(profile, sess);
 const _d20RerollSourceKeys = new Set();
 for (const ef of _allEffsForSaveRouting) {
 if (ef && ef.type === "rerollRule" && ef.scope === "d20" && ef.source?.name) {
 _d20RerollSourceKeys.add((ef.source.kind || "") + "|" + normalizeName(ef.source.name));
 }
 }
 const out = [];
 const seenIds = new Set();
 for (const ag of displayGrants) {
 if (!ag || typeof ag !== "object") continue;
 const srcName = ag.source?.name || "";
 const rawName = ag.name || srcName || "";
 const canonicalKey = canonicalActionKey(rawName);
 if (!canonicalKey) continue;
 const baseKey = canonicalActionBaseKey(rawName);
 const subKey = canonicalActionSubKey(rawName);
 const familyKey = ag.actionFamily ? normalizeName(ag.actionFamily) : "";
 const groupLabelKey = ag.actionGroup?.label ? normalizeName(ag.actionGroup.label) : "";
 const _matchedRawUpgrades = [];
 for (const lk of [canonicalKey, baseKey, subKey, familyKey, groupLabelKey]) {
 if (!lk) continue;
 const bucket = actionUpgradeBuckets.get(lk);
 if (!bucket) continue;
 for (const cand of bucket) {
 if (!_matchedRawUpgrades.includes(cand)) _matchedRawUpgrades.push(cand);
 }
 }
 const _isSelfUpgradeOf = (au) => Boolean(
 au &&
 au.source?.kind && ag.source?.kind &&
 au.source.kind === ag.source.kind &&
 normalizeName(au.source.name) === normalizeName(ag.source.name)
 );
 const _nonSelfUpgrades = _matchedRawUpgrades.filter(au => !_isSelfUpgradeOf(au));
 let activeUpgrade = null;
 for (const au of _nonSelfUpgrades) {
 if (!au.newZone) continue;
 if (_upgradeZoneRank(au.newZone) < _upgradeZoneRank(ag.zone || "action")) continue;
 if (!activeUpgrade || _upgradeZoneRank(au.newZone) > _upgradeZoneRank(activeUpgrade.newZone)) {
 activeUpgrade = au;
 }
 }
 const resolvedActionUpgrades = _nonSelfUpgrades.map(au => {
 const interpOpts = _effectInterpOpts(au);
 const outAu = { ...au };
 if (typeof au.summary === "string" && au.summary.includes("{")) {
 outAu.summary = _interp(au.summary, profile, sess, interpOpts);
 }
 if (typeof au.extraDamageFormula === "string" && au.extraDamageFormula.includes("{")) {
 outAu.extraDamageFormula = _interp(au.extraDamageFormula, profile, sess, interpOpts);
 }
 const _iStr = v => (typeof v === "string" && v.includes("{")) ? _interp(v, profile, sess, interpOpts) : v;
 const _lc = v => typeof v === "string" ? v.trim().toLowerCase() : v;
 if (typeof au.onHitEffect === "string") outAu.onHitEffect = _iStr(au.onHitEffect);
 else if (au.onHitEffect && typeof au.onHitEffect === "object") {
 outAu.onHitEffect = { ...au.onHitEffect, damageFormula: _iStr(au.onHitEffect.damageFormula), note: _iStr(au.onHitEffect.note), damageType: _lc(au.onHitEffect.damageType) };
 for (const k of ["damageFormula", "note", "damageType"]) if (outAu.onHitEffect[k] === undefined) delete outAu.onHitEffect[k];
 }
 if (typeof au.overrideDamageType === "string") outAu.overrideDamageType = _lc(au.overrideDamageType);
 else if (Array.isArray(au.overrideDamageType)) outAu.overrideDamageType = [...new Set(au.overrideDamageType.map(t => String(t || "").trim().toLowerCase()).filter(Boolean))];
 if (Array.isArray(au.damageTypeOptions)) {
 const seen = new Set();
 outAu.damageTypeOptions = au.damageTypeOptions.reduce((acc, opt) => {
  if (opt && typeof opt === "object") {
   const o = { ...opt };
   if (typeof o.id === "string") o.id = o.id.trim();
   if (typeof o.label === "string") o.label = _iStr(o.label);
   if (typeof o.overrideDamageType === "string") o.overrideDamageType = _lc(o.overrideDamageType);
   if (typeof o.damageType === "string") o.damageType = _lc(o.damageType);
   if (typeof o.extraDamageFormula === "string") o.extraDamageFormula = _iStr(o.extraDamageFormula);
   if (typeof o.summary === "string") o.summary = _iStr(o.summary);
   acc.push(o);
  } else { const c = String(opt || "").trim().toLowerCase(); if (c && !seen.has(c)) { seen.add(c); acc.push(c); } }
  return acc;
 }, []);
 }
 if (au.secondaryTarget && typeof au.secondaryTarget === "object") {
 outAu.secondaryTarget = _resolveSecondaryTargetSpec(au.secondaryTarget, au, profile, sess);
 }
 return outAu;
 });
 const rawZone = activeUpgrade ? activeUpgrade.newZone : (ag.zone || "special");
 const zone = _normalizeGrantedActionZone(rawZone);
 const id = buildGrantedActionId(ag, zone);
 if (seenIds.has(id)) continue;
 seenIds.add(id);
 let linkedRes = ag.resourceId ? (allResList.find(r => r && r.id === ag.resourceId) || null) : null;
 if (!linkedRes && (ag.resourceId === "calm_and_collected" || ag.resourceId === "calmAndCollected")) {
 const altResId = ag.resourceId === "calm_and_collected" ? "calmAndCollected" : "calm_and_collected";
 linkedRes = allResList.find(r => r && r.id === altResId) || null;
 }
 let linkedEff = null;
 if (!linkedRes && srcName) {
 linkedEff = (sess.effects || []).find(e => normalizeName(e?.name) === normalizeName(srcName) && Number(e?.chargesMax) > 0) || null;
 if (linkedEff) {
 linkedRes = allResList.find(r => r && r.id === "effCharge:" + linkedEff.id) || {
 id: "effCharge:" + linkedEff.id,
 value: Number(linkedEff.charges) || 0,
 max: Number(linkedEff.chargesMax) || 1
 };
 }
 }
 const secondaryRes = ag.secondaryResourceId ? (allResList.find(r => r && r.id === ag.secondaryResourceId) || null) : null;
 const isNumericLegacyCost = typeof ag.cost === "number" && Number.isFinite(ag.cost) && ag.cost > 0;
 const rawCostObj = (ag.cost && typeof ag.cost === "object")
 ? ag.cost
 : (isNumericLegacyCost
 ? { pool: (ag.reactionKind === "legendary" || rawZone === "legendary" || ag.source?.sbZone === "legendary") ? "legendary" : "resource", amount: ag.cost }
 : null);
 const agCostPoolRaw = rawCostObj ? String(rawCostObj.pool || "").trim() : "";
 const agCostPool = agCostPoolRaw.toLowerCase();
 const agCostCanonicalPool = agCostPool === "hitdice" ? "hitDice" : agCostPool;
 const agCostAmt = rawCostObj ? (Number(rawCostObj.amount) || 0) : 0;
 const rawMaxAmtVal = rawCostObj?.maxAmount;
 const resolvedMaxAmt = (typeof rawMaxAmtVal === "string")
 ? Number(interpolateRuleTokens(rawMaxAmtVal, profile, sess, _effectInterpOpts(ag)))
 : Number(rawMaxAmtVal);
 const agCostMaxAmt = rawCostObj ? Math.max(agCostAmt, (Number.isFinite(resolvedMaxAmt) ? resolvedMaxAmt : 0) || agCostAmt) : agCostAmt;
 const costResourceId = (rawCostObj?.resourceId || (agCostPool === "resource" ? (ag.resourceId || "") : "")) || "";
 const costResObj = (agCostPool === "resource" && costResourceId)
 ? (allResList.find(r => r && r.id === costResourceId) || linkedRes)
 : (agCostPool === "resource" ? linkedRes : null);
 if (!linkedRes && costResObj) linkedRes = costResObj;
 const hasPointCost = (
 agCostPool === "force" || agCostPool === "tech" || agCostPool === "focus" ||
 agCostPool === "superiority" || agCostPool === "hitdice" || agCostPool === "legendary" ||
 (agCostPool === "resource" && Boolean(costResObj))
 ) && agCostAmt > 0;
 const hasVariablePointCost = hasPointCost && agCostMaxAmt > agCostAmt;
 const legMaxFallback = Number(profile?.statblock?.legendary?.count) || 0;
 const legRemFallback = Math.max(0, legMaxFallback - (Number(sess.statblockState?.legendarySpent) || 0));
 const pointPoolRem = agCostPool === "force"
 ? (Number(casting.forceTotalRemaining) || 0)
 : (agCostPool === "tech"
 ? (Number(casting.techTotalRemaining) || 0)
 : (agCostPool === "focus"
 ? (Number(focusPoolRes?.value) || 0)
 : (agCostPool === "superiority"
 ? (Number(superiorityPoolRes?.value) || 0)
 : (agCostPool === "hitdice"
 ? Math.max(0, Number(sess.hitDice) || 0)
 : (agCostPool === "legendary"
 ? (legendaryPoolRes ? (Number(legendaryPoolRes.value) || 0) : legRemFallback)
 : (agCostPool === "resource" ? (Number(costResObj?.value) || 0) : 0))))));
 const pointPoolMax = agCostPool === "force"
 ? (Number(casting.forceMax) || 0)
 : (agCostPool === "tech"
 ? (Number(casting.techMax) || 0)
 : (agCostPool === "focus"
 ? (Number(focusPoolRes?.max) || 0)
 : (agCostPool === "superiority"
 ? (Number(superiorityPoolRes?.max) || 0)
 : (agCostPool === "hitdice"
 ? Math.max(0, Number(profile.level) || 0)
 : (agCostPool === "legendary"
 ? (legendaryPoolRes ? (Number(legendaryPoolRes.max) || 0) : legMaxFallback)
 : (agCostPool === "resource" ? (Number(costResObj?.max) || 0) : 0))))));
 const canSpend = Boolean(linkedRes && linkedRes.id);
 const isSpendHitDieClear = ag.effect === "spendHitDieClear";
 const isSpendHitDie = ag.effect === "spendHitDie";
 const isApplyTempHP = ag.effect === "applyTempHP";
 const isRegainForce = ag.effect === "regainForce";
 const isRollHeal = ag.effect === "rollHeal";
 const isRollTempExhaust = ag.effect === "rollTempHPAndReduceExhaustion";
 const clearConds = Array.isArray(ag.clearConditions) ? ag.clearConditions : [];
 const isFreeClearConds = ag.effect === "clearConditions" && !canSpend && clearConds.length > 0;
 const isPickNonProfSave = ag.effect === "pickNonProfSave";
 const cleanTitleBase = _cleanGrantedActionTitle(rawName, srcName);
 const title = typeof appendReactionKindToTitle === "function"
 ? appendReactionKindToTitle(cleanTitleBase, ag.reactionKind, false)
 : cleanTitleBase;
 const activePickSaveEff = isPickNonProfSave
 ? ((sess.effects || []).find(e => normalizeName(e?.name) === normalizeName(title)) || null)
 : null;
 const isSurgeActive = Boolean(linkedEff?.perTurnCharges && linkedEff.surgeActive);
 const isToggleRage = ag.toggleMode === "rage";
 const toggleEffNames = ag.toggleEffect?.name
 ? [ag.toggleEffect.name, ...(ag.toggleEffect.aliases || [])].map(normalizeName)
 : [];
 const isToggleEffect = toggleEffNames.length > 0;
 const toggleActive = _isActionGrantActiveToggle(ag, sess);
 const isResourceToggle = canSpend && (isToggleRage || isToggleEffect);
 const isFreeToggle = !canSpend && isToggleEffect;
 const agBypassCandidates = _actionGrantBypassCandidates(ag, cleanTitleBase);
 const bypassState = actionHasRestrictionBypass(sess, agBypassCandidates, "state");
 const bypassResources = actionHasRestrictionBypass(sess, agBypassCandidates, "resources");
 const restrictionBypassActive = Boolean(bypassState || bypassResources || actionHasRestrictionBypass(sess, agBypassCandidates, "any"));
 const itemBlockReason = (!bypassResources && !toggleActive && ag.consumesItem?.name)
 ? missingRequiredItemReason(sess, ag.consumesItem.name, ag.consumesItem.count || 1)
 : "";
 const poisonBlockReason = (!bypassResources && ag.poisonApply?.mode === "carriedPoison")
 ? missingPoisonItemReason(sess)
 : "";
 const missingItemBlocked = Boolean(itemBlockReason || poisonBlockReason);
 const heavyArmorBlocked = Boolean(!bypassState && ag.blockedByHeavyArmor && armor.heavy && !(isToggleRage && allowsHeavyRage));
 const shieldBlocked = Boolean(!bypassState && ag.blockedByShield && hasUnanchoredShield);
 const rechargeMinVal = Number(ag.rechargeMin) || 0;
 const rechargeSpent = (() => {
 if (!(rechargeMinVal > 0)) return false;
 const rMap = sess.statblockState?.rechargeSpent;
 if (!rMap || typeof rMap !== "object") return false;
 const sbKey = ag.source?.sbKey || "";
 if (sbKey && rMap[sbKey]) return true;
 if (rMap[id] || rMap[rawName] || rMap[canonicalKey]) return true;
 return false;
 })();
 const rechargeBlocked = Boolean(!bypassResources && rechargeSpent && !toggleActive);
 const runtimeGate = ag._runtimeGate || evaluateActionGrantRuntimeGate(ag, profile, sess);
 const runtimeGateBlocked = Boolean(!bypassState && (ag._conditionalUnavailable || (!runtimeGate.met && !toggleActive)));
 const runtimeGateCue = runtimeGateBlocked ? (runtimeGate.reason || "") : "";
 const zoneBlocked = Boolean(!bypassState && (zone === "reaction" ? !canReactNow : (zone === "free" ? false : blocked)));
 const hasClearableCond = isFreeClearConds
 ? (bypassResources || (sess.effects || []).some(e => clearConds.some(c => normalizeName(c) === normalizeName(e?.name))))
 : true;
 const fallbackCost = normalizeActionFallbackCost(ag.fallbackCost);
 const hdStateForFallback = (fallbackCost && fallbackCost.pool === "hitDice")
 ? hitDiceState(profile, sess)
 : null;
 const fallbackPoolRem = !fallbackCost ? 0
 : fallbackCost.pool === "force" ? (Number(casting.forceTotalRemaining) || 0)
 : fallbackCost.pool === "tech" ? (Number(casting.techTotalRemaining) || 0)
 : fallbackCost.pool === "focus" ? (Number(focusPoolRes?.value) || 0)
 : fallbackCost.pool === "hitDice" ? (hdStateForFallback ? (Number(hdStateForFallback.totalCurrent) || 0) : Math.max(0, Number(sess.hitDice) || 0))
 : 0;
 const fallbackPoolMax = !fallbackCost ? 0
 : fallbackCost.pool === "force" ? (Number(casting.forceMax) || 0)
 : fallbackCost.pool === "tech" ? (Number(casting.techMax) || 0)
 : fallbackCost.pool === "focus" ? (Number(focusPoolRes?.max) || 0)
 : fallbackCost.pool === "hitDice" ? (hdStateForFallback ? (Number(hdStateForFallback.availableHitDiceMax) || 0) : Math.max(0, Number(profile.level) || 0))
 : 0;
 const fallbackAffordable = Boolean(
 fallbackCost &&
 fallbackPoolRem >= fallbackCost.amount &&
 (fallbackCost.reducesMaxAmount <= 0 || fallbackPoolMax >= fallbackCost.reducesMaxAmount)
 );
 const primaryLinkedDepleted = Boolean(canSpend && linkedRes.value <= 0);
 const primaryLinkedAmtDepleted = Boolean(canSpend && linkedRes.value < agCostAmt);
 const usingFallbackCost = Boolean(!bypassResources && !toggleActive && fallbackCost && canSpend && (hasPointCost && !isResourceToggle ? primaryLinkedAmtDepleted : primaryLinkedDepleted));
 const lacksLinkedRes = Boolean(!bypassResources && canSpend && linkedRes.value <= 0 && !(usingFallbackCost && fallbackAffordable));
 const lacksLinkedResAmt = Boolean(!bypassResources && canSpend && linkedRes.value < agCostAmt && !(usingFallbackCost && fallbackAffordable));
 const lacksSecondaryRes = Boolean(!bypassResources && ag.secondaryResourceId && (!secondaryRes || secondaryRes.value <= 0));
 const lacksPointCost = Boolean(!bypassResources && hasPointCost && pointPoolRem < agCostAmt && !(agCostPool === "resource" && usingFallbackCost && fallbackAffordable));
 const lacksHitDice = Boolean(!bypassResources && (sess.hitDice || 0) <= 0);
 const isDisabled = (isSpendHitDie || isSpendHitDieClear)
 ? (zoneBlocked || lacksHitDice)
 : (isFreeClearConds ? (zoneBlocked || !hasClearableCond)
 : (isPickNonProfSave ? zoneBlocked
 : (isRollHeal ? (zoneBlocked || rechargeBlocked || lacksLinkedRes || lacksPointCost || missingItemBlocked)
 : (isRollTempExhaust ? (zoneBlocked || rechargeBlocked || lacksLinkedRes || missingItemBlocked)
 : ((isApplyTempHP || isRegainForce) ? (zoneBlocked || rechargeBlocked || lacksLinkedRes || lacksSecondaryRes || missingItemBlocked)
 : (isFreeToggle ? (toggleActive ? false : (zoneBlocked || rechargeBlocked || shieldBlocked || missingItemBlocked || lacksPointCost || runtimeGateBlocked))
 : (isResourceToggle
 ? (toggleActive ? zoneBlocked : (zoneBlocked || rechargeBlocked || heavyArmorBlocked || shieldBlocked || missingItemBlocked || lacksLinkedRes || lacksSecondaryRes || runtimeGateBlocked))
 : (hasPointCost && canSpend && !isResourceToggle ? (zoneBlocked || rechargeBlocked || missingItemBlocked || lacksLinkedResAmt || lacksPointCost || lacksSecondaryRes)
 : (hasPointCost && !canSpend ? (zoneBlocked || rechargeBlocked || missingItemBlocked || lacksPointCost)
 : (canSpend ? (isSurgeActive ? false : (zoneBlocked || rechargeBlocked || missingItemBlocked || runtimeGateBlocked || lacksLinkedRes || lacksSecondaryRes))
 : ((zone === "free" ? false : zoneBlocked) || rechargeBlocked || missingItemBlocked || runtimeGateBlocked)))))))))));
 const available = !(isDisabled || runtimeGateBlocked);
 let disabledReason = "";
 if (!available) {
 if (runtimeGateCue) disabledReason = runtimeGateCue;
 else if (itemBlockReason) disabledReason = itemBlockReason;
 else if (poisonBlockReason) disabledReason = poisonBlockReason;
 else if (zoneBlocked) disabledReason = zone === "reaction" ? (blocked ? "Incapacitated" : "Reaction unavailable") : "Incapacitated";
 else if (rechargeBlocked) disabledReason = `Spent (Recharge ${rechargeMinVal >= 6 ? "6" : (rechargeMinVal + "–6")})`;
 else if (heavyArmorBlocked) disabledReason = "Blocked by heavy armor";
 else if (shieldBlocked) disabledReason = "Blocked by equipped shield";
 else if ((isSpendHitDie || isSpendHitDieClear) && (sess.hitDice || 0) <= 0) disabledReason = "No Hit Dice remaining";
 else if (isFreeClearConds && !hasClearableCond) disabledReason = "No matching condition active";
 else if (hasPointCost && pointPoolRem < agCostAmt && !(agCostPool === "resource" && usingFallbackCost)) {
 if (agCostPool === "superiority") {
 disabledReason = `Needs ${agCostAmt} Superiority ${agCostAmt === 1 ? "die" : "dice"} (${pointPoolRem} left)`;
 } else if (agCostPool === "hitdice") {
 disabledReason = `Needs ${agCostAmt} Hit ${agCostAmt === 1 ? "Die" : "Dice"} (${pointPoolRem} left)`;
 } else if (agCostPool === "legendary") {
 disabledReason = `Needs ${agCostAmt} Legendary ${agCostAmt === 1 ? "Action" : "Actions"} (${pointPoolRem} left)`;
 } else if (agCostPool === "resource") {
 const rLabel = costResObj?.label || costResObj?.name || "uses";
 disabledReason = `Needs ${agCostAmt} ${rLabel} (${pointPoolRem} left)`;
 } else {
 const poolWord = agCostPool === "force" ? "Force" : (agCostPool === "tech" ? "Tech" : "Focus");
 disabledReason = `Needs ${agCostAmt} ${poolWord} ${agCostAmt === 1 ? "point" : "points"} (${pointPoolRem} left)`;
 }
 } else if (usingFallbackCost && !fallbackAffordable && fallbackCost) {
 if (fallbackCost.amount > 0 && fallbackPoolRem < fallbackCost.amount) {
 disabledReason = `No uses left; needs ${fallbackCost.amount} ${_fallbackPoolLabel(fallbackCost.pool, fallbackCost.amount)} (${fallbackPoolRem} left)`;
 } else {
 disabledReason = `No uses left; needs ${fallbackCost.reducesMaxAmount} max ${_fallbackPoolLabel(fallbackCost.pool, fallbackCost.reducesMaxAmount)} (${fallbackPoolMax} max)`;
 }
 } else if (canSpend && linkedRes.value < (hasPointCost && !isResourceToggle ? agCostAmt : 1)) {
 disabledReason = "No uses remaining";
 } else if (ag.secondaryResourceId && (!secondaryRes || secondaryRes.value <= 0)) {
 const sLabel = secondaryRes?.label || secondaryRes?.name || "secondary resource";
 disabledReason = `Needs 1 ${sLabel} (0 left)`;
 } else {
 disabledReason = "Unavailable";
 }
 }
 let remaining = null;
 let max = null;
 let spent = 0;
 if (canSpend) {
 remaining = Math.max(0, Number(linkedRes.value) || 0);
 max = Math.max(0, Number(linkedRes.max) || 0);
 spent = Math.max(0, max - remaining);
 } else if (hasPointCost) {
 remaining = Math.max(0, Number(pointPoolRem) || 0);
 max = Math.max(0, Number(pointPoolMax) || 0);
 spent = Math.max(0, max - remaining);
 } else if (isSpendHitDie || isSpendHitDieClear) {
 remaining = Math.max(0, Number(sess.hitDice) || 0);
 max = Math.max(0, Number(profile.level) || 0);
 spent = Math.max(0, max - remaining);
 } else if (rechargeMinVal > 0) {
 max = 1;
 remaining = rechargeSpent ? 0 : 1;
 spent = rechargeSpent ? 1 : 0;
 }
 const active = Boolean(
 toggleActive ||
 isSurgeActive ||
 activePickSaveEff
 );
 const isLegacyPointPool = agCostPool === "force" || agCostPool === "tech" || agCostPool === "focus";
 const cost = {
 pool: hasPointCost ? agCostCanonicalPool : (canSpend ? linkedRes.id : ((isSpendHitDie || isSpendHitDieClear) ? "hitDice" : null)),
 pointPool: (hasPointCost && isLegacyPointPool) ? agCostPool : null,
 amount: hasPointCost ? agCostAmt : (canSpend ? 1 : ((isSpendHitDie || isSpendHitDieClear) ? 1 : 0)),
 maxAmount: hasPointCost ? agCostMaxAmt : (canSpend ? 1 : ((isSpendHitDie || isSpendHitDieClear) ? 1 : 0)),
 variable: hasVariablePointCost,
 perPowerLevel: Boolean(rawCostObj?.perPowerLevel),
 dicePerPoint: rawCostObj?.dicePerPoint || null,
 resourceId: costResourceId || linkedRes?.id || ag.resourceId || null,
 secondaryResourceId: ag.secondaryResourceId || null,
 cadence: ag.cadence || null,
 recharge: linkedRes?.resetOn || linkedRes?.recharge || (ag.rechargeMin ? ("recharge:" + ag.rechargeMin) : null),
 rechargeMin: Number(ag.rechargeMin) || 0,
 charges: linkedRes ? {
 id: linkedRes.id,
 remaining: Math.max(0, Number(linkedRes.value) || 0),
 max: Math.max(0, Number(linkedRes.max) || 0),
 spent: Math.max(0, (Number(linkedRes.max) || 0) - (Number(linkedRes.value) || 0)),
 perTurn: Boolean(linkedEff?.perTurnCharges)
 } : null,
 consumesItem: ag.consumesItem?.name
 ? { name: ag.consumesItem.name, count: Math.max(1, Number(ag.consumesItem.count) || 1) }
 : null,
 fallbackCost
 };
 const routedToCastDialog = Boolean(zone === "free" && ag.triggerEvent === "onPowerCast" && ag.castModifier && typeof ag.castModifier === "object" && !ag.toggleEffect);
 const _weaponRiderMeta = _deriveWeaponRiderMeta(ag, zone, routedToCastDialog);
 const _damageRiderMeta = _deriveDamageRiderMeta(ag, zone, routedToCastDialog);
 const _normTurnCond = normalizeTurnCondition(ag.turnCondition);
 const _agTriggerActor = (typeof ag.triggerActor === "string" && VALID_TRIGGER_ACTORS.includes(ag.triggerActor.trim()))
 ? ag.triggerActor.trim()
 : null;
 const _agTriggerEventsList = Array.isArray(ag.triggerEvent) ? ag.triggerEvent.filter(Boolean) : (ag.triggerEvent ? [ag.triggerEvent] : []);
 const _isSaveOnlyTrigger = _agTriggerEventsList.length > 0 && _agTriggerEventsList.every(t => t === "onSave" || t === "onFailedSave");
 const _isMultiDomainRollMod = ag.reactionModifierKind === "rollModifier";
 const _agSourceKeyForD20 = (ag.source?.kind || "") + "|" + normalizeName(ag.source?.name || "");
 const _hasPairedD20Reroll = Boolean(ag.scope === "d20" || (ag.source?.name && _d20RerollSourceKeys.has(_agSourceKeyForD20)));
 const _smBase = !routedToCastDialog &&
 !_weaponRiderMeta.routedToWeaponModal &&
 !_damageRiderMeta.routedToDamageModal &&
 !ag.toggleEffect &&
 _isSaveOnlyTrigger &&
 ag.targetScope === "self" &&
 _agTriggerActor !== "hostile" &&
 _agTriggerActor !== "ally" &&
 !_isMultiDomainRollMod &&
 !_hasPairedD20Reroll;
 const routedToSaveModal = zone === "free" && _smBase;
 const routedReactionToSaveModal = zone === "reaction" && _smBase;
 const _isCheckOnlyTrigger = _agTriggerEventsList.length > 0 && _agTriggerEventsList.every(t => t === "onCheck" || t === "onFailedCheck");
 const routedToCheckModal = Boolean(
 zone === "free" &&
 !routedToCastDialog &&
 !_weaponRiderMeta.routedToWeaponModal &&
 !_damageRiderMeta.routedToDamageModal &&
 !routedToSaveModal &&
 !ag.toggleEffect &&
 _isCheckOnlyTrigger &&
 ag.targetScope === "self" &&
 _agTriggerActor !== "hostile" &&
 _agTriggerActor !== "ally" &&
 !_isMultiDomainRollMod &&
 !_hasPairedD20Reroll
 );
 const _resolveGrantDieStr = val => {
 if (typeof val === "string" && val.trim()) {
 const scaled = ag.scaling ? resolveScaledDieValue(val, ag.scaling, ag.source, profile) : val;
 return _interp(scaled, profile, sess, _effectInterpOpts(ag)).trim() || null;
 }
 return val || null;
 };
 const _resolveGrantBonusFlat = val => {
 if (Number.isFinite(val)) return val;
 const s = _resolveGrantDieStr(val);
 if (!s) return null;
 const n = Number(s.replace(/\u2212/g, "-").replace(/^\+\s*/, "").trim());
 return Number.isFinite(n) ? n : null;
 };
 out.push({
 id,
 canonicalKey,
 baseKey,
 sourceKey: normalizeName(srcName),
 name: rawName,
 title,
 zone,
 rawZone,
 source: ag.source ? { ...ag.source } : { kind: "feature", name: rawName, detail: "" },
 summary: _interp(_substituteSourceChoice(_resolveEffectCastText(ag, "scaledSummary", "summary", profile, sess, null, true), srcName, sess), profile, sess, _effectInterpOpts(ag)),
 cost,
 available,
 disabledReason,
 bypassState,
 bypassResources,
 restrictionBypassActive,
 remaining,
 max,
 spent,
 active,
 conditionalUnavailable: runtimeGateBlocked,
 requirementCue: runtimeGateCue,
 itemBlockReason,
 poisonBlockReason,
 zoneBlocked,
 heavyArmorBlocked,
 shieldBlocked,
 reactionKind: ag.reactionKind || (zone === "reaction" ? "standard" : ""),
 durationSpec: ag.durationSpec || null,
 turnTriggers: Array.isArray(ag.turnTriggers) ? ag.turnTriggers : [],
 resolutionKind: ag.resolutionKind || null,
 targetScope: ag.targetScope || null,
 standardActionId: ag.standardActionId || null,
   standardActionIds: (function() { const ids = normalizeStandardActionIds(ag.standardActionIds); return ids.length ? ids : null; })(),
   cunningActionOption: ag.cunningActionOption || false,
 delegateTo: ag.delegateTo || null,
 delegateActor: (ag.delegateActor || ag.delegateTo === "weaponAttack") ? normalizeDelegateActor(ag.delegateActor) : null,
 delegateWeaponScope: (ag.delegateWeaponScope || ag.delegateTo === "weaponAttack") ? normalizeDelegateWeaponScope(ag.delegateWeaponScope) : null,
 attackBonusDie: _resolveGrantDieStr(ag.attackBonusDie),
 delegateActionName: ag.delegateActionName || null,
 delegateActionNames: Array.isArray(ag.delegateActionNames) ? ag.delegateActionNames : null,
 delegatePowerFilter: ag.delegatePowerFilter || null,
 attackForgo: (ag.attackForgo && typeof ag.attackForgo === "object")
  ? {
   maxAttacks: (ag.attackForgo.maxAttacks === "remaining" || ag.attackForgo.maxAttacks === "all")
    ? ag.attackForgo.maxAttacks
    : (Number.isFinite(Number(ag.attackForgo.maxAttacks)) && Number(ag.attackForgo.maxAttacks) >= 1
     ? Math.trunc(Number(ag.attackForgo.maxAttacks))
     : "remaining"),
   movePerAttackFeet: Math.max(0, Math.trunc(Number(ag.attackForgo.movePerAttackFeet) || 0)),
   noOpportunityAttacks: Boolean(ag.attackForgo.noOpportunityAttacks),
   requiresAttackAction: ag.attackForgo.requiresAttackAction !== false
  }
  : null,
 aoe: ag.aoe || null,
 save: ag.save || null,
 damage: _resolveScaledActionGrantDamage(ag, profile, sess),
 castScaling: ag.castScaling || null,
 castLevel: _resolveEffectCastLevel(ag),
 riders: Array.isArray(ag.riders) ? ag.riders : null,
 onMiss: ag.onMiss || null,
 scaling: ag.scaling || null,
 auraRadius: ag.auraRadius || null,
 triggerEvent: ag.triggerEvent || null,
 triggerEvents: _agTriggerEventsList,
 firstTurnOnly: Boolean(ag.firstTurnOnly),
 firstRoundOnly: Boolean(ag.firstRoundOnly),
 outOfCombatOnly: Boolean(ag.outOfCombatOnly),
 requiresNotSurprised: Boolean(ag.requiresNotSurprised),
 triggerDamageTypes: _normalizeTriggerDamageTypes(ag.triggerDamageTypes),
 triggerChoices: _resolveTriggerChoices(ag.triggerChoices, ag, profile, sess),
 secondaryTarget: _resolveSecondaryTargetSpec(ag.secondaryTarget, ag, profile, sess),
 triggerScope: ag.triggerScope || null,
 triggerActor: _agTriggerActor,
 autoSucceedSave: Boolean(ag.autoSucceedSave),
 castingScope: ag.castingScope && typeof ag.castingScope === "object" ? ag.castingScope : null,
 castModifier: ag.castModifier && typeof ag.castModifier === "object" ? ag.castModifier : null,
 routedToCastDialog: Boolean(routedToCastDialog),
 contestedCheck: resolveContestedCheckMeta(ag.contestedCheck, profile, sess),
 weaponRider: _weaponRiderMeta.weaponRider,
 routedToWeaponModal: _weaponRiderMeta.routedToWeaponModal,
 routedBonusToWeaponModal: Boolean(_weaponRiderMeta.routedBonusToWeaponModal),
 damageRider: _damageRiderMeta.damageRider,
 routedDamageRider: _damageRiderMeta.routedDamageRider,
 routedToDamageModal: _damageRiderMeta.routedToDamageModal,
 ownTurnOnly: Boolean(ag.ownTurnOnly),
 maxRangeFeet: Number(ag.maxRangeFeet || _damageRiderMeta.damageRider?.maxRangeFeet) || null,
 routedToSaveModal,
 routedReactionToSaveModal,
 routedToCheckModal,
 attackerOnly: Array.isArray(ag.attackerOnly) ? ag.attackerOnly.map(x => String(x || "").trim()).filter(Boolean) : Boolean(ag.attackerOnly),
 reactionPhase: ag.reactionPhase || null,
 reactionModifierKind: ag.reactionModifierKind || null,
 bonusDie: _resolveGrantDieStr(ag.bonusDie),
 bonusFlat: _resolveGrantBonusFlat(ag.bonusFlat),
 bonusAbility: _resSaveAb(ag.bonusAbility, profile, sess),
 swapAbility: _resSaveAb(ag.swapAbility, profile, sess),
 grantAdvantage: !!ag.grantAdvantage,
 grantDisadvantage: !!ag.grantDisadvantage,
 modifierMode: ag.modifierMode || null,
 value: typeof ag.value === "string" ? _resolveGrantDieStr(ag.value) : (ag.value ?? null),
 ability: _resSaveAb(ag.ability, profile, sess),
 die: _resolveGrantDieStr(ag.die),
 damageMultiplier: typeof ag.damageMultiplier === "number" ? ag.damageMultiplier : null,
 multiplierTarget: ag.multiplierTarget || null,
 reflectMultiplier: typeof ag.reflectMultiplier === "number" ? ag.reflectMultiplier : null,
 singleAttack: !!ag.singleAttack,
 upgradedBy: activeUpgrade,
 actionUpgrades: resolvedActionUpgrades,
 actionFamily: ag.actionFamily ? String(ag.actionFamily).trim() : null,
 linkedRes,
 linkedEff,
 secondaryRes,
 pointPoolRem,
 fallbackCost,
 usingFallbackCost,
 fallbackPoolRem,
 fallbackPoolMax,
 fallbackAffordable,
 actionGroup: (ag.actionGroup && typeof ag.actionGroup === "object" && String(ag.actionGroup.id || "").trim())
 ? {
 id: String(ag.actionGroup.id).trim(),
 label: String(ag.actionGroup.label || "").trim(),
 summary: String(ag.actionGroup.summary || "").trim(),
 ...(typeof ag.actionGroup.exclusive === "boolean" ? { exclusive: ag.actionGroup.exclusive } : {}),
 sourceName: String(ag.actionGroup.sourceName || "").trim()
 }
 : null,
 exclusiveGroup: ag.toggleEffect?.exclusiveGroup ? String(ag.toggleEffect.exclusiveGroup).trim() : null,
 movementOnlyGrant: Boolean(ag.movementOnlyGrant),
 turnCondition: _normTurnCond,
 wiredBonusAttack: (zone === "bonus" && ag.delegateTo === "weaponAttack")
  ? { delegateTo: "weaponAttack", weaponScope: _normTurnCond?.weaponScope || normalizeDelegateWeaponScope(ag.delegateWeaponScope), turnCondition: _normTurnCond, routedBonusToWeaponModal: Boolean(_weaponRiderMeta.routedBonusToWeaponModal) }
  : null,
 runtimeGate,
 grant: (function() { const sd = _resolveScaledActionGrantDamage(ag, profile, sess); return sd ? { ...ag, damage: sd } : ag; })()
 });
 }
 const depOwnerActions = (Array.isArray(sess.deployables) && sess.deployables.length && typeof resolveDeployableOwnerActions === "function") ? resolveDeployableOwnerActions(profile, sess) : [];
 for (const da of depOwnerActions) {
 if (!seenIds.has(da.id)) {
 seenIds.add(da.id);
 out.push(da);
 }
 }
 return out;
}
// Step 0B Full Resolver Coverage
function isGrantedActionResourceExhausted(ga, session = null) {
 if (!ga || typeof ga !== "object" || ga.active) return false;
 const sess = (session && typeof session === "object") ? session : {};
 const ag = ga.grant || {};
 const linkedRes = ga.linkedRes || null;
 const secondaryRes = ga.secondaryRes || null;
 const canSpend = Boolean(linkedRes && linkedRes.id);
 const agCostPool = ga.cost?.pointPool || "";
 const agCostAmt = agCostPool ? (Number(ga.cost?.amount) || 0) : 0;
 const hasPointCost = Boolean(agCostPool && agCostAmt > 0);
 const isToggle = Boolean(ag.toggleMode === "rage" || ag.toggleEffect?.name);
 const isResourceToggle = canSpend && isToggle;
 const needsLinkedAmt = (hasPointCost && !isResourceToggle) ? agCostAmt : 1;
 const isSpendHitDie = ag.effect === "spendHitDie" || ag.effect === "spendHitDieClear";
 const canUseFallback = Boolean(ga.usingFallbackCost && ga.fallbackAffordable);
 return Boolean(
 (canSpend && (Number(linkedRes.value) || 0) < needsLinkedAmt && !canUseFallback) ||
 (ag.secondaryResourceId && (!secondaryRes || (Number(secondaryRes.value) || 0) <= 0)) ||
 (hasPointCost && (Number(ga.pointPoolRem) || 0) < agCostAmt) ||
 (isSpendHitDie && (Number(sess.hitDice) || 0) <= 0) ||
 ((Number(ga.cost?.rechargeMin) || 0) > 0 && ga.remaining === 0)
 );
}
function _deriveGroupedActionLabel(members, explicitGroup, groupId) {
 if (explicitGroup?.label) return explicitGroup.label;
 const prefixes = members
 .map(m => {
 const t = String(m.title || m.name || "").trim();
 const idx = t.indexOf(":");
 return idx > 0 ? t.slice(0, idx).trim() : "";
 })
 .filter(Boolean);
 if (prefixes.length === members.length && new Set(prefixes.map(normalizeName)).size === 1) {
 return prefixes[0];
 }
 const srcName = String(explicitGroup?.sourceName || members[0]?.source?.name || "").trim();
 if (srcName) return srcName;
 return String(groupId || "").replace(/[_-]+/g, " ").trim() || "Action Options";
}
function _deriveGroupedOptionShortLabel(ga, groupLabel) {
 const full = String(ga?.title || ga?.name || "").trim();
 const gl = String(groupLabel || "").trim();
 if (gl && full.toLowerCase().startsWith(gl.toLowerCase() + ":")) {
 const sub = full.slice(gl.length + 1).trim();
 if (sub) return sub;
 }
 return full;
}
function resolveGroupedActionGrants(grantedActions, profile = null, session = null) {
 const list = Array.isArray(grantedActions) ? grantedActions.filter(Boolean) : [];
 if (!list.length) return [];
 const sess = (session && typeof session === "object") ? session : {};
 const buckets = new Map();
 for (const ga of list) {
 const groupId = String(ga.actionGroup?.id || ga.exclusiveGroup || "").trim();
 if (!groupId) continue;
 const zone = String(ga.zone || "special");
 const bucketKey = zone + "::" + groupId;
 if (!buckets.has(bucketKey)) buckets.set(bucketKey, []);
 buckets.get(bucketKey).push(ga);
 }
 const emittedBuckets = new Set();
 const out = [];
 for (const ga of list) {
 const groupId = String(ga.actionGroup?.id || ga.exclusiveGroup || "").trim();
 const zone = String(ga.zone || "special");
 const bucketKey = groupId ? (zone + "::" + groupId) : "";
 const members = bucketKey ? buckets.get(bucketKey) : null;
 if (!members || members.length < 2) {
 out.push({ kind: "single", grant: ga });
 continue;
 }
 if (emittedBuckets.has(bucketKey)) continue;
 emittedBuckets.add(bucketKey);
 const first = members[0];
 const explicitGroup = members.find(m => m.actionGroup && m.actionGroup.id)?.actionGroup || null;
 const label = _deriveGroupedActionLabel(members, explicitGroup, groupId);
 const rawSummary = String(explicitGroup?.summary || "").trim();
 const interpSummary = (rawSummary && profile)
 ? interpolateRuleTokens(rawSummary, profile, sess, _effectInterpOpts(first.grant || first))
 : rawSummary;
 const optionShortNames = members.map(m => _deriveGroupedOptionShortLabel(m, label));
 const summary = interpSummary || ("Choose from " + members.length + " options: " + optionShortNames.join(", ") + ".");
 const exclusive = typeof explicitGroup?.exclusive === "boolean"
 ? explicitGroup.exclusive
 : members.some(m => Boolean(m.exclusiveGroup));
 const activeGrants = members.filter(m => Boolean(m.active));
 const activeGrant = activeGrants[0] || null;
 const allExhausted = members.every(m => isGrantedActionResourceExhausted(m, sess));
 const hasBypassResources = members.some(m => Boolean(m.bypassResources));
 const hasRestrictionBypassActive = members.some(m => Boolean(m.restrictionBypassActive));
 const anyAvailable = members.some(m => Boolean(m.available));
 const resIds = members.map(m => m.linkedRes?.id || "");
 const sharedResource = (resIds[0] && resIds.every(id => id === resIds[0])) ? first.linkedRes : null;
 const firstPool = first.cost?.pointPool || "";
 const firstAmt = firstPool ? (Number(first.cost?.amount) || 0) : 0;
 const sharedPointCost = (firstPool && firstAmt > 0 && members.every(m => (m.cost?.pointPool || "") === firstPool && (Number(m.cost?.amount) || 0) === firstAmt))
 ? {
 pool: firstPool,
 amount: firstAmt,
 maxAmount: Number(first.cost?.maxAmount) || firstAmt,
 variable: Boolean(first.cost?.variable),
 remaining: Number(first.pointPoolRem) || 0,
 max: Number(first.max) || 0
 }
 : null;
 const sourceName = String(explicitGroup?.sourceName || first.source?.name || label).trim();
 const source = first.source ? { ...first.source } : { kind: "feature", name: sourceName, detail: "" };
 out.push({
 kind: "group",
 id: groupId,
 zone,
 label,
 summary,
 exclusive,
 sourceName,
 source,
 grants: members,
 activeGrants,
 activeGrant,
 allExhausted,
 hasBypassResources,
 hasRestrictionBypassActive,
 anyAvailable,
 sharedResource,
 sharedPointCost
 });
 }
 return out;
}
const VALID_CONTEXTUAL_SURFACES = Object.freeze([
 "skills", "saves", "attacks",
 "combat.action", "combat.bonus", "combat.reaction", "combat.special",
 "defenses", "rests", "casting"
]);
const VALID_CONTEXTUAL_HANDLED_BY = Object.freeze([
 "weaponModal", "castDialog", "objectInteraction", "saveModal", "checkModal", "itemUseModal"
]);
const VALID_TRIGGER_ACTORS = Object.freeze([
 "self", "hostile", "ally"
]);
const VALID_TRIGGER_EVENTS = Object.freeze([
 "onAttack", "onMiss", "onHit", "onCrit", "onDamage",
 "onSave", "onFailedSave", "onCheck", "onFailedCheck", "onTakeDamage", "onKill", "onActionUse",
 "onRollInitiative", "onCombatStart", "onFirstTurn",
 "onFall", "onPowerCast"
]);
const VALID_TARGET_SCOPES = Object.freeze([
 "self", "allies", "selfOrAllies", "selfAndAllies", "hostile", "any", "none"
]);
const VALID_DELEGATE_WEAPON_SCOPES = Object.freeze([
 "melee", "ranged", "unarmed", "any"
]);
function normalizeDelegateWeaponScope(scope) {
 const s = String(scope || "").trim().toLowerCase();
 if (VALID_DELEGATE_WEAPON_SCOPES.includes(s)) return s;
 return "any";
}
const VALID_DELEGATE_ACTORS = Object.freeze([
 "self", "ally", "companion", "other", "self+companion", "spirit"
]);
function normalizeDelegateActor(actor) {
 const s = String(actor || "").trim().toLowerCase();
 if (VALID_DELEGATE_ACTORS.includes(s)) return s;
 return "self";
}
const VALID_TURN_CONDITION_TOKENS = Object.freeze([
 "attackActionTaken", "missedAttack", "missedEnhancedShot", "missedThrownAttack",
 "missedVersatileTwoHanded", "missedHeavyOrTwoHanded", "critScored", "killScored",
 "actionPowerCast", "actionForcePowerCast", "actionTechPowerCast", "weaponAttackPowerCast",
 "dodgeTaken", "disengageTaken", "attackTradeoffForgoProficiency", "attackTradeoffForgoAdvantage"
]);
const _EE_TURN_EVENT_KEY_SET = new Set(VALID_TURN_CONDITION_TOKENS);
const VALID_TURN_CONDITION_WEAPON_SCOPES = Object.freeze([
 "any", "melee", "ranged", "thrown", "unarmed"
]);
function normalizeTurnCondition(raw) {
 if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
 const out = {};
 const invalidTokens = [];
 const readList = list => {
  if (!Array.isArray(list)) return null;
  const seen = new Set();
  const kept = [];
  for (const item of list) {
   const tok = String(item || "").trim();
   if (!tok || seen.has(tok)) continue;
   seen.add(tok);
   if (!_EE_TURN_EVENT_KEY_SET.has(tok)) invalidTokens.push(tok);
   kept.push(tok);
  }
  return kept.length ? kept : null;
 };
 const anyOf = readList(raw.anyOf);
 const allOf = readList(raw.allOf);
 if (anyOf) out.anyOf = anyOf;
 if (allOf) out.allOf = allOf;
 if (raw.weaponScope !== undefined && raw.weaponScope !== null && String(raw.weaponScope).trim()) {
  const ws = String(raw.weaponScope).trim().toLowerCase();
  out.weaponScope = ws;
 }
 if (typeof raw.requiresUnarmedEligible === "boolean") {
  out.requiresUnarmedEligible = raw.requiresUnarmedEligible;
 }
 if (invalidTokens.length) out.invalidTokens = invalidTokens;
 return Object.keys(out).length ? out : null;
}
const _STD_ACT_META = Object.freeze({
 dash: ["Dash", "self"],
 disengage: ["Disengage", "self"],
 dodge: ["Dodge", "self"],
 guard: ["Guard", "allies"],
 help: ["Help", "any"],
 hide: ["Hide", "self"],
 grapple: ["Grapple", "hostile"],
 shove: ["Shove", "hostile"],
 "escape-grapple": ["Escape Grapple", "self"],
 search: ["Search", "none"],
 useObject: ["Use an Object", "self"],
 stabilize: ["Stabilize", "allies"]
});
const VALID_STANDARD_ACTION_IDS = Object.freeze(Object.keys(_STD_ACT_META));
const VALID_HIDE_RULE_KINDS = Object.freeze([
 "obscurementEligibility",
 "observerPenalty",
 "stealthCheckMod",
 "stayHidden",
 "onHideTrigger"
]);
const _STD_ACT_ALIASES = Object.freeze({
 "shove / trip": "shove",
 trip: "shove",
 shoving: "shove",
 tripping: "shove",
 "shoving and tripping": "shove",
 grappling: "grapple",
 "escape grapple": "escape-grapple",
 escapegrapple: "escape-grapple",
 useobject: "useObject",
 "use object": "useObject",
 "use an object": "useObject",
 "use-object": "useObject",
 "stabilizing a creature": "stabilize"
});
function normalizeStandardActionId(raw) {
 const key = String(raw || "").trim().toLowerCase().replace(/\s+/g, " ");
 return _STD_ACT_META[key] ? key : (_STD_ACT_ALIASES[key] || "");
}
function normalizeStandardActionIds(rawList) {
 if (!Array.isArray(rawList)) return [];
 return [...new Set(rawList.map(normalizeStandardActionId).filter(Boolean))];
}
const SUPPORTED_PRIMITIVE_TYPES = Object.freeze([
 "grantPower", "innateActiveEffect", "castingMod", "castingModifier", "pointPoolMod", "concentrationMod", "castingRestriction",
 "abilityBonus", "abilityFloor", "abilityCapRaise", "proficiency", "skillAbilityOverride",
 "conditionalCheckMod", "saveMod", "rollFloor", "rerollRule", "passiveMod",
 "acFormula", "acBonus", "hpMod", "zeroHpStopper", "speed", "sense", "defense", "damageReduction",
 "conditionImmunity", "conditionRule", "combatTrait", "sizeMod", "weightMultiplier", "passiveRetaliation", "biologyRule",
 "initiativeMod", "attackDamageMod", "critMod", "doubleRollTrigger", "weaponRule", "objectInteractionRule", "consumableRule", "itemUseRule", "actionGrant", "actionUpgrade", "crossFeatureTrigger", "hideRule",
 "resourcePool", "multiclassScale", "combatOptionGrant", "attunementMod", "companionGrant", "deployableObject", "containerRule",
 "contextualNote"
]);
function resolveConditionRules(profile, session = null) {
 return resolveDefenseEffects(profile, session).conditionRules || [];
}
function resolvePassiveRetaliations(profile, session = null) {
 return resolveDefenseEffects(profile, session).passiveRetaliations || [];
}
function resolveZeroHpStoppers(profile, session = null) {
 const all = collectCharacterEffects(profile, session);
 const rawStoppers = all.filter(e => e.type === "zeroHpStopper");
 if (!rawStoppers.length) return { all: [], ready: [], readyAuto: [], readyPrompt: [] };
 const hasScores = Boolean(profile && profile.scores);
 const resList = (session && hasScores) ? characterResources(profile, session) : [];
 const resById = new Map(resList.map(r => [r.id, r]));
 const cast = (session && hasScores) ? castingStats(profile, session) : null;
 const spent = session?.spent || {};
 const effs = Array.isArray(session?.effects) ? session.effects : [];
 const out = [];
 const seen = new Set();
 for (const e of all) {
 if (e.type !== "zeroHpStopper") continue;
 const srcName = e.source?.name || e.name || "Feature";
 const name = e.name || srcName;
 const key = normalizeName(name) + "|" + (e.resourceId || "") + "|" + (e.consumeEffect || "") + "|" + (e.pointPool || "");
 if (seen.has(key)) continue;
 seen.add(key);
 let ready = true;
 let remaining = null;
 let maxUses = null;
 let availablePoints = null;
 let currentSaveDC = null;
 if (e.resourceId) {
 const r = resById.get(e.resourceId);
 maxUses = r ? Math.max(0, Number(r.max) || 0) : 1;
 if (r && (String(e.resourceId).startsWith("statblock:lim:") || String(e.resourceId).startsWith("statblock:rech:"))) {
 remaining = Math.max(0, Number(r.value) || 0);
 } else {
 const used = Math.max(0, Number(spent[e.resourceId]) || 0);
 remaining = Math.max(0, maxUses - used);
 }
 ready = remaining > 0;
 } else if (e.consumeEffect) {
 ready = effs.some(ef => normalizeName(ef.name) === normalizeName(e.consumeEffect));
 } else if (e.pointPool) {
 if (e.pointPool === "force") {
 const maxP = Math.max(0, Number(cast?.forceMax) || 0);
 availablePoints = Number.isFinite(cast?.forceTotalRemaining)
 ? Math.max(0, cast.forceTotalRemaining)
 : Math.max(0, maxP - (Number(session?.forceUsed) || 0));
 } else if (e.pointPool === "tech") {
 const maxP = Math.max(0, Number(cast?.techMax) || 0);
 availablePoints = Number.isFinite(cast?.techTotalRemaining)
 ? Math.max(0, cast.techTotalRemaining)
 : Math.max(0, maxP - (Number(session?.techUsed) || 0));
 } else if (e.pointPool === "focus") {
 const fpRes = resById.get("focus") || resById.get("focusPoints");
 const monkLvl = classLevelOf(profile, "Monk");
 const maxP = fpRes ? Math.max(0, Number(fpRes.max) || 0) : (monkLvl >= 2 ? monkLvl : 0);
 const usedP = fpRes ? (Number(spent[fpRes.id]) || 0) : (Number(spent.focus) || 0);
 availablePoints = Math.max(0, maxP - usedP);
 } else {
 availablePoints = 0;
 }
 const need = e.pointCost === "all" ? 1 : Math.max(1, Number(e.pointCost) || 1);
 ready = availablePoints >= need;
 }
 if (e.saveDCBase) {
 const uses = e.saveCountKey ? (Number(spent[e.saveCountKey]) || 0) : 0;
 currentSaveDC = Number(e.saveDCBase) + uses * (Number(e.saveDCIncrement) || 5);
 }
 const mode = e.mode === "prompt" ? "prompt" : "auto";
 const priority = Number.isFinite(Number(e.priority))
 ? Number(e.priority)
 : (e.consumeEffect && mode === "auto" ? 10 : mode === "auto" ? 20 : 30);
 const note = interpolateRuleTokens(e.note || "", profile, session, _effectInterpOpts(e));
 out.push({
 name,
 mode,
 priority,
 ready,
 resourceId: e.resourceId || "",
 consumeEffect: e.consumeEffect || "",
 pointPool: e.pointPool || "",
 pointCost: e.pointCost ?? null,
 saveAbility: e.saveAbility || "",
 saveDCBase: e.saveDCBase || null,
 saveDCIncrement: e.saveDCIncrement || 5,
 saveCountKey: e.saveCountKey || "",
 currentSaveDC,
 allowMassiveDamage: Boolean(e.allowMassiveDamage),
 remaining,
 maxUses,
 availablePoints,
 note,
 source: srcName,
 sourceObj: e.source || null
 });
 }
 out.sort((a, b) => a.priority - b.priority || a.name.localeCompare(b.name));
 const ready = out.filter(s => s.ready);
 return {
 all: out,
 ready,
 readyAuto: ready.filter(s => s.mode === "auto"),
 readyPrompt: ready.filter(s => s.mode === "prompt")
 };
}
function resolveContextualNotes(profile, session = null, surface = "") {
 const all = collectCharacterEffects(profile, session);
 const want = String(surface || "").trim();
 const out = [];
 const seen = new Set();
 for (const e of all) {
 if (e.type !== "contextualNote") continue;
 if (want && e.surface !== want) continue;
 const srcLabel = e.source?.name || "Effect";
 const cnCastLevel = Number.isFinite(e.source?.castLevel) ? e.source.castLevel : null;
 const rawCnText = _resolveEffectCastText(e, "scaledText", "text", profile, session, null, true);
 const rawCnPill = _resolveEffectCastText(e, "scaledPillLabel", "pillLabel", profile, session, null, true);
 const choiceCnText = _substituteSourceChoice(rawCnText, srcLabel, session);
 const choiceCnPill = rawCnPill ? _substituteSourceChoice(String(rawCnPill), srcLabel, session) : "";
 const cnOpts = _effectInterpOpts(e);
 const evalText = _interp(choiceCnText, profile, session, cnOpts);
 const evalPillLabel = choiceCnPill
 ? _interp(choiceCnPill, profile, session, cnOpts).trim()
 : "";
 const key = `${e.surface}|${e.title || ""}|${evalText}|${evalPillLabel}|${srcLabel}`;
 if (seen.has(key)) continue;
 seen.add(key);
 out.push({
 surface: e.surface,
 title: e.title || srcLabel,
 text: evalText,
 rawText: e.text || "",
 pillLabel: evalPillLabel,
 pillTone: e.pillTone || "",
 castLevel: cnCastLevel,
 skills: e.skills || null,
 ability: e.ability || "",
 abilities: Array.isArray(e.abilities) ? e.abilities.slice() : (e.abilities || null),
 castingScope: e.castingScope || null,
 restKind: e.restKind || "",
 source: srcLabel,
 sourceKind: e.source?.kind || "",
 sourceObj: e.source || null,
 cadence: e.cadence || "",
 rechargeMin: e.rechargeMin || 0,
 durationSpec: e.durationSpec || null,
 turnTriggers: Array.isArray(e.turnTriggers) ? e.turnTriggers : null,
 triggerEvent: e.triggerEvent || null,
 triggerEvents: Array.isArray(e.triggerEvents) ? e.triggerEvents.slice() : null,
 firstTurnOnly: Boolean(e.firstTurnOnly),
 firstRoundOnly: Boolean(e.firstRoundOnly),
 outOfCombatOnly: Boolean(e.outOfCombatOnly),
 requiresNotSurprised: Boolean(e.requiresNotSurprised),
 movementOnlyGrant: Boolean(e.movementOnlyGrant),
 handledBy: (typeof e.handledBy === "string" && VALID_CONTEXTUAL_HANDLED_BY.includes(e.handledBy.trim())) ? e.handledBy.trim() : ""
 });
 }
 return out;
}
const _ABILITY_SKILL_COUNTS = { strength: 1, dexterity: 3, constitution: 0, intelligence: 5, wisdom: 5, charisma: 4 };
function isBroadSaveEffect(e) {
 if (!e || typeof e !== "object") return false;
 if (e.abilities === "all") return true;
 if (Array.isArray(e.abilities) && e.abilities.length) {
 return e.abilities.some(a => normalizeName(a) === "all") || e.abilities.length >= 3;
 }
 return !e.abilities;
}
function isBroadSkillEffect(e) {
 if (!e || typeof e !== "object") return false;
 if (e.skills === "all") return true;
 if (Array.isArray(e.skills) && e.skills.length) {
 return e.skills.some(s => normalizeName(s) === "all") || e.skills.length >= 3;
 }
 if (e.filter) return false;
 if (e.ability) return (_ABILITY_SKILL_COUNTS[normalizeName(e.ability)] || 0) >= 3;
 if (Array.isArray(e.abilities) && e.abilities.length) {
 const cnt = e.abilities.reduce((sum, a) => sum + (_ABILITY_SKILL_COUNTS[normalizeName(a)] || 0), 0);
 return cnt >= 3;
 }
 return true;
}
function isStandalonePassiveRollFloorNote(cn, allEffects) {
 if (!cn || !Array.isArray(allEffects) || !allEffects.length) return false;
 const srcName = normalizeName(cn.source || cn.sourceObj?.name || "");
 const srcKind = normalizeName(cn.sourceKind || cn.sourceObj?.kind || "");
 if (!srcName) return false;
 const sameSource = allEffects.filter(ef =>
 normalizeName(ef.source?.name || "") === srcName &&
 (!srcKind || normalizeName(ef.source?.kind || "") === srcKind)
 );
 const hasUncondSupFloor = sameSource.some(ef => ef.type === "rollFloor" && ef.scope === "superiorityDie" && !ef.condition);
 if (hasUncondSupFloor && (cn.surface === "combat.special" || cn.surface === "attacks")) {
 const hasActionable = sameSource.some(ef => ef.type === "actionGrant" || ef.type === "combatTrait" || ef.type === "attackDamageMod" || ef.type === "critMod");
 if (!hasActionable) return true;
 }
 const hasUncondSkillFloor = sameSource.some(ef => ef.type === "rollFloor" && ef.scope === "skill" && !ef.condition && Number.isFinite(ef.minRoll));
 if (hasUncondSkillFloor && cn.surface === "skills" && (!Array.isArray(cn.skills) || !cn.skills.length) && !cn.restKind) {
 return true;
 }
 return false;
}
function _stripPillDanglingTail(s) {
 let out = String(s || "").replace(/[,;:\-–—\s]+$/, "").trim();
 const tailRe = /\s+(?:of|to|in|on|at|by|for|with|from|against|vs\.?|and|or|nor|the|a|an|that|which|who|your|you|their|its|this|these|those|when|while|if|as|than|into|onto|upon|via|is|are|be|been|being|has|have|had|would|could|should|may|might|can)$/i;
 let prev = "";
 while (out && out !== prev) {
 prev = out;
 out = out.replace(tailRe, "").replace(/[,;:\-–—\s]+$/, "").trim();
 }
 return out;
}
function _compactSituationalPillLabel(prefix, condText, scopeTag = "") {
 const rawCond = String(condText || "").trim();
 const isWhileCond = /^(?:while|when|if|during)\s+/i.test(rawCond);
 let clean = rawCond;
 while (/\([^()]*\)/.test(clean)) clean = clean.replace(/\s*\([^()]*\)/g, "");
 clean = clean
 .replace(/\s+[—–-]\s+(?:proficient|expertise|see\b|until\b|rolled\b).*$/i, "")
 .replace(/^(?:against|versus|vs\.?|to resist being|to resist|to avoid being|to avoid|avoiding|on|when|while|if|made to|made|related to|attempting to|trying to|relying on|detecting the presence of)\s+/i, "")
 .replace(/^to\s+(locate|find|identify|detect|conceal|determine)\s+/i, (_, v) => (v.toLowerCase().replace(/e$/, "") + "ing "))
 .replace(/\.+$/, "")
 .trim();
 clean = clean
 .replace(/\bexhaustion due to extreme (heat|cold)(?:\s+or\s+(heat|cold))?/gi, (_, a, b) => b ? ("exhaustion (extreme " + a + "/" + b + ")") : ("exhaustion (extreme " + a + ")"))
 .replace(/\beffects dealing ([a-z]+(?: or [a-z]+)?) damage\b/gi, (_, dmg) => dmg.replace(/\s+or\s+/i, "/") + " damage")
 .replace(/\bfeet\b/gi, "ft")
 .replace(/\bor having your mind read or affected\b/gi, "or mind-affecting")
 .replace(/\bthat force you to act against your will,\s*frighten you,\s*or prevent you from attacking\b/gi, "compulsion/fear/pacify")
 .replace(/\bhumanoids and beasts within (\d+\s*ft)\b/gi, "humanoids/beasts ($1)")
 .replace(/\bproficient,\s*or expertise if already proficient\b/gi, "")
 .replace(/\s{2,}/g, " ")
 .trim();
 if (clean.length > 48) {
 const semi = clean.split(/[;]/)[0].trim();
 if (semi.length >= 10 && semi.length <= 48) clean = semi;
 else {
 const clauseTrim = clean
 .replace(/\s+(?:or seeing whether|after spending|before the end of|if you could already|while (?:wearing|wielding))\b.*$/i, "")
 .replace(/\s+while on the same planet\b/i, " (same planet)")
 .replace(/\s+and for \d+\s*minutes? after\b/i, "")
 .trim();
 if (clauseTrim.length >= 8 && clauseTrim.length < clean.length) clean = clauseTrim;
 }
 }
 if (clean.length > 58) {
 const subParts = clean.split(/\s+(?:—|–|:\s+|\s+-\s+)\s*/);
 if (subParts[0] && subParts[0].trim().length >= 8) clean = subParts[0].trim();
 }
 clean = _stripPillDanglingTail(clean).replace(/\u2026|\.{3}/g, "").trim();
 const sep = prefix.endsWith(":") ? " " : (isWhileCond ? " · " : " vs ");
 const core = clean ? (prefix + sep + clean) : prefix;
 return scopeTag ? (core + " (" + scopeTag + ")") : core;
}
function _pushMergedSituational(list, item) {
 const key = (item.tone || "neutral") + "|" + normalizeName(item.appliesTo) + "|" + normalizeName(item.detail);
 const existing = list.find(x => x._key === key);
 if (existing) {
 for (const s of (item.sources || [])) {
 if (!existing.sources.some(es => normalizeName(es.name) === normalizeName(s.name))) {
 existing.sources.push(s);
 }
 }
 return;
 }
 list.push({ ...item, _key: key });
}
function _substituteSourceChoice(raw, srcLabel, session) {
 const str = String(raw || "");
 if (!str.includes("{choice}")) return str;
 const chosen = session?.combatOptionChoices?.[srcLabel]?.[0] || "chosen-type";
 return str.replaceAll("{choice}", chosen);
}
function _interpolatePillLabel(raw, profile, session, opts = null) {
 const str = String(raw || "").trim();
 if (!str) return "";
 return _interp(str, profile, session, opts).trim();
}
function resolveRerollRuleSource(e, profile = null) {
 const s = e?.source || null, fb = s?.name || e?.sourceName || "Effect";
 if (s?.kind === "species") {
 if (e?.traitName) return { label: e.traitName, sourceObj: { kind: "speciesTrait", name: e.traitName, speciesName: s.name }, strippedTraitName: e.traitName };
 const sp = speciesRecord(s.name);
 const hay = String(e?.condition || e?.note || "").toLowerCase();
 const tr = sp?.traits?.find(t => t?.name && t.name.length >= 3 && hay.includes(t.name.toLowerCase()));
 if (tr) return { label: tr.name, sourceObj: { kind: "speciesTrait", name: tr.name, speciesName: sp.name }, strippedTraitName: tr.name };
 }
 if (s?.kind === "class") {
 const fn = e?.featureName || ((e?.scope === "save" || e?.rerollKind === "saveReroll") && (normalizeName(s.name) === "monk" ? "Diamond Soul" : normalizeName(s.name) === "fighter" ? "Indomitable" : ""));
 if (fn) return { label: fn, sourceObj: { kind: "classFeature", name: fn, className: s.name }, strippedTraitName: fn };
 }
 if (s?.kind === "archetype" && e?.featureName) {
 return { label: e.featureName, sourceObj: { kind: "archetypeFeature", name: e.featureName, archetypeName: s.name, className: s.className || profile?.className || "" }, strippedTraitName: e.featureName };
 }
 return { label: fb, sourceObj: s ? { ...s, name: fb, kind: s.kind || "" } : { name: fb, kind: "" }, strippedTraitName: "" };
}
function formatRerollRuleLabel(e, profile = null, session = null, opts = {}) {
 if (!e || typeof e !== "object") return "Reroll roll";
 const sw = opts.scopeWord || (e.scope === "save" ? "saving throw" : e.scope === "skill" ? "ability check" : /attack|melee|ranged/.test(e.scope || "") ? "attack roll" : "roll");
 const stn = opts.stripTraitName !== undefined ? opts.stripTraitName : resolveRerollRuleSource(e, profile).strippedTraitName;
 let c = e.condition ? _interp(String(e.condition), profile, session, _effectInterpOpts(e)).trim() : "";
 if (c && stn) {
 const esc = stn.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
 c = c.replace(new RegExp("\\(\\s*" + esc + "\\s*[;:,\\-–—]\\s*([^)]+)\\)", "i"), "($1)")
 .replace(new RegExp("\\(([^)]+?)\\s*[;:,\\-–—]\\s*" + esc + "\\s*\\)", "i"), "($1)")
 .replace(new RegExp("\\s*\\(\\s*" + esc + "\\s*\\)", "i"), "");
 }
 c = c.replace(/\s*;\s*/g, ", ").replace(/\s{2,}/g, " ").replace(/\.+$/, "").trim();
 const t = String(e.trigger || "").trim(), tl = t.toLowerCase(), lim = e.limit ? String(e.limit).trim() : "";
 const pm = { onattack: "On an attack roll", onroll: "On a roll", onheal: "When rolling healing", oncast: "When casting a power", ondamageroll: "When rolling damage", recklessattack: "When making a Reckless Attack", initiative: "On an initiative roll" };
 let x = "";
 if (tl === "nat1") x = !c ? "Reroll a natural 1" : /^reroll\s+(?:a\s+)?(?:natural\s+)?1\b/i.test(c) ? c.replace(/^reroll\s+(?:a\s+)?(?:natural\s+)?1\b/i, "Reroll a natural 1") : "Reroll a natural 1 " + (/^(?:on|when|if)\b/i.test(c) ? c : "on " + c);
 else if (tl === "roll7") x = c && /\b7\b/.test(c) ? c : "Reroll a natural 7" + (c ? " on " + c : "");
 else if (tl === "roll1or2") x = c && /^reroll\b/i.test(c) ? c : "Reroll 1s or 2s" + (c ? " on " + c : "");
 else if (tl === "onfail" || tl === "on fail") x = c && /^(?:reroll|on a failed)\b/i.test(c) ? c : "Reroll a failed " + sw + (c ? " (" + c + ")" : "");
 else if (tl === "advantage" || tl === "onadvantage" || tl === "alreadyadvantage") x = c && /reroll/i.test(c) ? c : "When you have advantage, reroll one d20 once" + (c ? " on " + c : "");
 else if (tl === "onmiss" || tl === "on miss") x = c && /^reroll\b/i.test(c) ? c : "On a miss, reroll the attack" + (c ? " (" + c + ")" : "");
 else if (tl === "onceperturn") x = "Once per turn, " + (c || "reroll a " + sw);
 else if (tl === "dismiss") x = c || "Dismiss to roll an additional d20";
 else if (tl === "any") x = "Roll an extra d20" + (c ? " on " + c : "");
 else if (tl === "1 die" || tl === "one die once") x = "Reroll one die once" + (c ? (/^(?:with|on|when|if)\b/i.test(c) ? " " : " on ") + c : "");
 else if (tl === "spend 1 luck point") x = "Spend 1 luck point to " + (c || "roll an extra d20");
 else if (tl === "after d20 roll") x = "After rolling a d20, " + (c || "reroll the die");
 else if (pm[tl]) x = pm[tl] + ", " + (c || "reroll");
 else x = t ? (c ? t + " — " + c : t) : (c || "Reroll " + sw);
 if (lim && !x.toLowerCase().includes(lim.toLowerCase())) x += " (" + lim + ")";
 if (e.mustUseNew && !/new roll/i.test(x)) x += " (must use new roll)";
 x = x.trim();
 return x ? x[0].toUpperCase() + x.slice(1) : "Reroll " + sw;
}
function formatRerollRuleNote(e, profile = null, session = null, scopeWord = "roll") {
 const src = resolveRerollRuleSource(e, profile);
 return src.label + ": " + formatRerollRuleLabel(e, profile, session, { scopeWord, stripTraitName: src.strippedTraitName });
}
function _rerollPillLabel(e, profile, session, scopeWord) {
 if (e && e.pillLabel) {
 const explicit = _interpolatePillLabel(e.pillLabel, profile, session, _effectInterpOpts(e));
 if (explicit) return explicit;
 }
 const trig = String(e?.trigger || "").trim();
 const trigLow = trig.toLowerCase();
 const lim = e?.limit ? (" (" + String(e.limit).trim() + ")") : "";
 if (trigLow === "nat1") return "Reroll a 1 on the d20" + lim;
 if (trigLow === "roll7") return "Reroll a 7 on the d20" + lim;
 if (trigLow === "advantage" || trigLow === "onadvantage") {
 const abTag = Array.isArray(e?.abilities) && e.abilities.length
 ? (" (" + e.abilities.map(a => a.slice(0, 3).toUpperCase()).join("/") + ")")
 : "";
 return "Reroll 1 adv die" + abTag + lim;
 }
 if (trigLow === "onfail" || /fail/i.test(trigLow)) {
 return "Reroll failed " + (scopeWord || "roll") + lim;
 }
 const cond = e?.condition ? _interpolatePillLabel(e.condition, profile, session) : "";
 if (cond) return _compactSituationalPillLabel("Reroll:", cond);
 return "Reroll " + (scopeWord || "roll") + lim;
}
function _saveNotePillLabel(e, cleanTxt, profile, session) {
 if (e && e.pillLabel) {
 const explicit = _interpolatePillLabel(e.pillLabel, profile, session, _effectInterpOpts(e));
 if (explicit) return explicit;
 }
 let fallback = String(cleanTxt || "").split(/[.;]/)[0].replace(/\s*\([^)]*\)\s*$/g, "").replace(/\u2026|\.{3}/g, "").trim();
 fallback = _stripPillDanglingTail(fallback);
 return fallback || (e?.title || "Save modifier");
}
function resolveBroadSaveModifiers(profile, session = null) {
 const all = collectCharacterEffects(profile, session);
 const out = [];
 const narrowRibbonRe = /addiction|substance|\baging\b|death saving throws|unenhanced exhaustion|extreme (?:cold|heat)/i;
 for (const e of all) {
 const srcLabel = e.source?.name || "Effect";
 const srcObj = e.source ? { ...e.source, name: srcLabel, kind: e.source.kind || "", detail: e.source.detail || "", itemName: e.source.itemName || "" } : { name: srcLabel, kind: "" };
 const effectiveSrc = (e.source?.kind === "property" && e.source.itemName)
 ? { name: e.source.name, kind: "property", ...(e.source.propertyKind ? { propertyKind: e.source.propertyKind } : {}), itemName: e.source.itemName }
 : srcObj;
 if (e.type === "saveMod" && (e.condition || e.scaledCondition) && e.mode !== "halfPositiveMod" && !e.shieldAcBonus && isBroadSaveEffect(e)) {
 const chosenType = session?.combatOptionChoices?.[srcLabel]?.[0] || "chosen-type";
 let condTxt = _resolveEffectCastText(e, "scaledCondition", "condition", profile, session, null, true).replaceAll("{choice}", chosenType);
 condTxt = _interp(condTxt, profile, session, _effectInterpOpts(e));
 if (narrowRibbonRe.test(condTxt)) continue;
 const appliesTo = (e.abilities === "all" || (Array.isArray(e.abilities) && e.abilities.some(a => normalizeName(a) === "all")))
 ? "All saving throws"
 : (Array.isArray(e.abilities) ? (e.abilities.map(a => a.slice(0, 3).toUpperCase()).join(", ") + " saving throws") : "All saving throws");
 const scopeTag = appliesTo === "All saving throws" ? "" : (Array.isArray(e.abilities) ? e.abilities.map(a => a.slice(0, 3).toUpperCase()).join("/") : "");
 const tone = (e.mode === "advantage" || e.mode === "noDisadvantage") ? "adv" : e.mode === "disadvantage" ? "disadv" : "neutral";
 const scaledBroadRawVal = _resolveEffectCastValue(e, profile);
 const scaledBroadNum = scaledBroadRawVal !== null ? Number(scaledBroadRawVal) : NaN;
 const rawBroadDieSrc = scaledBroadRawVal || (e.value ? String(e.value) : "");
 const scaledBroadSaveDie = (e.mode === "die" && rawBroadDieSrc) ? resolveScaledDieValue(rawBroadDieSrc, e.scaling, e.source, profile) : "";
 const diePrefix = scaledBroadSaveDie
 ? ("+" + _interp(scaledBroadSaveDie, profile, session, _effectInterpOpts(e)))
 : "";
 let abAddPrefix = "";
 let abAddAbilityLabel = e.ability || "";
 if (e.mode === "abilityAdd" && e.ability) {
 const abAdd = resolveSaveAbilityAddMod(e, profile, session, "", 0);
 abAddPrefix = signed(abAdd.bonus);
 abAddAbilityLabel = abAdd.ability || e.ability;
 }
 const broadSaveNum = Number.isFinite(scaledBroadNum) ? scaledBroadNum : (Number.isFinite(e.value) ? e.value : null);
 const shortPrefix = e.mode === "advantage" ? "Adv"
 : e.mode === "disadvantage" ? "Disadv"
 : e.mode === "noDisadvantage" ? "No disadv:"
 : e.mode === "swap" ? "Swap:"
 : (abAddPrefix || diePrefix || (Number.isFinite(broadSaveNum) ? signed(broadSaveNum) : "Mod:"));
 const fullPrefix = e.mode === "advantage" ? "Advantage"
 : e.mode === "disadvantage" ? "Disadvantage"
 : e.mode === "noDisadvantage" ? "No disadvantage"
 : e.mode === "swap" ? "Substitute ability"
 : (abAddPrefix ? (abAddPrefix + " (" + abAddAbilityLabel + ")") : (diePrefix || (Number.isFinite(broadSaveNum) ? signed(broadSaveNum) : "Modifier")));
 const rawSavePill = _resolveEffectCastText(e, "scaledPillLabel", "pillLabel", profile, session, null, true);
 _pushMergedSituational(out, {
 id: "save:" + out.length,
 label: _interpolatePillLabel(_substituteSourceChoice(rawSavePill, srcLabel, session), profile, session) || _compactSituationalPillLabel(shortPrefix, condTxt, scopeTag),
 tone,
 appliesTo,
 detail: fullPrefix + " — " + condTxt.replace(/\.+$/, "") + ".",
 sources: [effectiveSrc]
 });
 } else if (e.type === "rollFloor" && (e.scope === "save" || e.scope === "d20") && e.condition && Number.isFinite(e.minRoll) && e.minRoll > 0 && isBroadSaveEffect(e)) {
 const condTxt = _interp(e.condition, profile, session, _effectInterpOpts(e));
 const appliesTo = Array.isArray(e.abilities) && e.abilities.length ? (e.abilities.map(a => a.slice(0, 3).toUpperCase()).join(", ") + " saving throws") : "All saving throws";
 _pushMergedSituational(out, {
 id: "save:" + out.length,
 label: _interpolatePillLabel(e.pillLabel, profile, session) || _compactSituationalPillLabel("Min " + e.minRoll, condTxt),
 tone: "neutral",
 appliesTo,
 detail: "Treat d20 rolls below " + e.minRoll + " as " + e.minRoll + (/^(?:while|when|if)\b/i.test(condTxt) ? " " : " on ") + condTxt.replace(/\.+$/, "") + ".",
 sources: [effectiveSrc]
 });
 } else if (e.type === "rerollRule" && (e.scope === "save" || e.scope === "d20") && isBroadSaveEffect(e)) {
 const rrSrc = resolveRerollRuleSource(e, profile);
 const detStr = formatRerollRuleLabel(e, profile, session, { scopeWord: "saving throw", stripTraitName: rrSrc.strippedTraitName }).replace(/\.+$/, "") + ".";
 const appliesTo = Array.isArray(e.abilities) && e.abilities.length ? (e.abilities.map(a => a.slice(0, 3).toUpperCase()).join(", ") + " saving throws") : "All saving throws";
 _pushMergedSituational(out, {
 id: "save:" + out.length,
 label: _rerollPillLabel(e, profile, session, "save"),
 tone: "adv",
 appliesTo,
 detail: detStr,
 sources: [rrSrc.sourceObj || effectiveSrc]
 });
 } else if (e.type === "contextualNote" && e.surface === "saves" && isBroadSaveEffect(e)) {
 if (out.some(x => x.sources.some(s => normalizeName(s.name) === normalizeName(srcLabel) || (e.title && normalizeName(s.name) === normalizeName(e.title))))) continue;
 const rawTxt = _interp(e.text, profile, session, _effectInterpOpts(e));
 const cleanTxt = rawTxt.replace(/\.+\s*$/, "");
 if (!cleanTxt || narrowRibbonRe.test(cleanTxt)) continue;
 const appliesTo = Array.isArray(e.abilities) && e.abilities.length ? (e.abilities.map(a => a.slice(0, 3).toUpperCase()).join(", ") + " saving throws") : "All saving throws";
 const keepTitleAsSrc = e.source?.kind === "archetype" || e.source?.kind === "species";
 const saveNoteSrc = (e.source?.kind === "class" && e.title && normalizeName(e.title) !== normalizeName(srcLabel))
 ? { name: e.title, kind: "classFeature", className: srcLabel }
 : (e.source ? { ...e.source, name: keepTitleAsSrc ? (e.title || srcLabel) : srcLabel, kind: e.source.kind || "" } : { name: e.title || srcLabel, kind: "" });
 const noteTone = (e.pillTone === "adv" || e.pillTone === "disadv") ? e.pillTone : "neutral";
 _pushMergedSituational(out, {
 id: "save:" + out.length,
 label: _saveNotePillLabel(e, cleanTxt, profile, session),
 tone: noteTone,
 appliesTo,
 detail: cleanTxt + ".",
 sources: [saveNoteSrc]
 });
 }
 }
 return out.map(({ _key, ...rest }) => rest);
}
function resolveBroadSkillModifiers(profile, session = null) {
 const all = collectCharacterEffects(profile, session);
 const out = [];
 const c = (session) ? conditionState(session, profile) : {};
 const effMods = (profile && session) ? activeEffectModifiers(profile, session) : {};
 const sc = (profile) ? effectiveScores(profile, session) : (profile?.scores || {});
 const modOf = ab => modifier(sc[ab] || 10);
 for (const e of all) {
 const srcLabel = e.source?.name || "Effect";
 const effectiveSrc = (e.source?.kind === "property" && e.source.itemName)
 ? { name: e.source.name, kind: "property", ...(e.source.propertyKind ? { propertyKind: e.source.propertyKind } : {}), itemName: e.source.itemName }
 : (e.source ? { ...e.source, name: srcLabel, kind: e.source.kind || "" } : { name: srcLabel, kind: "" });
 if (e.type === "conditionalCheckMod" && (e.condition || e.scaledCondition) && isBroadSkillEffect(e)) {
 const scaledBroadSkRaw = _resolveEffectCastValue(e, profile);
 const scaledBroadSkNum = scaledBroadSkRaw !== null ? Number(scaledBroadSkRaw) : NaN;
 let bonusVal = Number.isFinite(scaledBroadSkNum) ? scaledBroadSkNum : (e.value || 0);
 if (e.mode === "bonus" && (e.valueFormula === "halfForceMod" || e.bonusFormula === "halfForceMod")) {
 bonusVal = Math.max(1, Math.floor(Math.max(modOf("Wisdom"), modOf("Charisma")) / 2));
 } else if (e.mode === "bonus" && (e.valueFormula === "wisChaMod" || e.bonusFormula === "wisChaMod")) {
 bonusVal = Math.max(1, modOf("Wisdom"), modOf("Charisma"));
 }
 let condTxt = _resolveEffectCastText(e, "scaledCondition", "condition", profile, session);
 const appliesTo = (e.skills === "all" || (Array.isArray(e.skills) && e.skills.some(s => normalizeName(s) === "all")))
 ? "All skill checks"
 : (Array.isArray(e.skills) && e.skills.length)
 ? (e.skills.join(", ") + " (" + e.skills.length + " skills)")
 : (e.ability ? (e.ability + " checks (" + (_ABILITY_SKILL_COUNTS[normalizeName(e.ability)] || 0) + " skills)") : "All skill checks");
 const scopeTag = (!e.skills && e.ability) ? e.ability.slice(0, 3).toUpperCase() : "";
 const tone = (e.mode === "advantage" || e.mode === "expertise" || e.mode === "noDisadvantage") ? "adv"
 : e.mode === "disadvantage" ? "disadv" : "neutral";
 const rawBroadSkDieSrc = scaledBroadSkRaw || (e.value ? String(e.value) : "");
 const scaledBroadSkDie = (e.mode === "die" && rawBroadSkDieSrc) ? resolveScaledDieValue(rawBroadSkDieSrc, e.scaling, e.source, profile) : "";
 const shortPrefix = e.mode === "advantage" ? "Adv"
 : e.mode === "disadvantage" ? "Disadv"
 : e.mode === "expertise" ? "Exp:"
 : e.mode === "noDisadvantage" ? "No disadv:"
 : e.mode === "bonus" ? signed(bonusVal)
 : (scaledBroadSkDie ? ("+" + scaledBroadSkDie) : "Mod:");
 const fullPrefix = e.mode === "advantage" ? "Advantage"
 : e.mode === "disadvantage" ? "Disadvantage"
 : e.mode === "expertise" ? "Expertise"
 : e.mode === "noDisadvantage" ? "No disadvantage"
 : e.mode === "bonus" ? signed(bonusVal)
 : (scaledBroadSkDie ? ("+" + scaledBroadSkDie) : "Modifier");
 const rawSkPill = _resolveEffectCastText(e, "scaledPillLabel", "pillLabel", profile, session, null, true);
 _pushMergedSituational(out, {
 id: "skill:" + out.length,
 label: _interpolatePillLabel(rawSkPill, profile, session) || _compactSituationalPillLabel(shortPrefix, condTxt, scopeTag),
 tone,
 appliesTo,
 detail: fullPrefix + " — " + condTxt.replace(/\.+$/, "") + ".",
 sources: [effectiveSrc]
 });
 } else if (e.type === "rollFloor" && (e.scope === "skill" || e.scope === "d20") && e.condition && isBroadSkillEffect(e)) {
 const condTxt = _interp(e.condition, profile, session, _effectInterpOpts(e));
 const abList = Array.isArray(e.abilities) && e.abilities.length ? e.abilities : (e.ability ? [e.ability] : []);
 const appliesTo = abList.length === 1
 ? (abList[0] + " checks (" + (_ABILITY_SKILL_COUNTS[normalizeName(abList[0])] || 0) + " skills)")
 : (abList.length > 1 ? (abList.join(", ") + " checks") : "All skill checks");
 const scopeTag = abList.length ? abList.map(a => a.slice(0, 3).toUpperCase()).join("/") : "";
 const hasMinNum = Number.isFinite(e.minRoll) && e.minRoll > 0;
 const cleanCond = condTxt.replace(/\.+$/, "");
 _pushMergedSituational(out, {
 id: "skill:" + out.length,
 label: _interpolatePillLabel(e.pillLabel, profile, session) || _compactSituationalPillLabel(hasMinNum ? ("Min " + e.minRoll) : "Min roll:", condTxt, scopeTag),
 tone: "neutral",
 appliesTo,
 detail: hasMinNum
 ? ("Treat d20 rolls below " + e.minRoll + " as " + e.minRoll + (/^(?:while|when|if)\b/i.test(cleanCond) ? " " : " on ") + cleanCond + ".")
 : (cleanCond + "."),
 sources: [effectiveSrc]
 });
 } else if (e.type === "rerollRule" && (e.scope === "skill" || e.scope === "d20") && isBroadSkillEffect(e)) {
 const rrSrc = resolveRerollRuleSource(e, profile);
 const detStr = formatRerollRuleLabel(e, profile, session, { scopeWord: "ability check", stripTraitName: rrSrc.strippedTraitName }).replace(/\.+$/, "") + ".";
 const appliesTo = Array.isArray(e.abilities) && e.abilities.length
 ? (e.abilities.join(", ") + " checks")
 : "All skill checks";
 _pushMergedSituational(out, {
 id: "skill:" + out.length,
 label: _rerollPillLabel(e, profile, session, "check"),
 tone: "adv",
 appliesTo,
 detail: detStr,
 sources: [rrSrc.sourceObj || effectiveSrc]
 });
 }
 }
 if (c.sightBlocked) {
 _pushMergedSituational(out, {
 id: "skill:" + out.length,
 label: "Sight checks fail",
 tone: "disadv",
 appliesTo: "All sight-based checks",
 detail: "Checks requiring sight automatically fail.",
 sources: [{ name: "Blinded", kind: "condition" }]
 });
 }
 if (c.deafened) {
 _pushMergedSituational(out, {
 id: "skill:" + out.length,
 label: "Hearing checks fail",
 tone: "disadv",
 appliesTo: "All hearing-based checks",
 detail: "Checks requiring hearing automatically fail.",
 sources: [{ name: "Deafened", kind: "condition" }]
 });
 }
 return out.map(({ _key, ...rest }) => rest);
}
function resolveGeneralSkillNotes(profile, session = null) {
 const all = collectCharacterEffects(profile, session);
 return resolveContextualNotes(profile, session, "skills")
 .filter(n => (!Array.isArray(n.skills) || !n.skills.length) && !isStandalonePassiveRollFloorNote(n, all));
}
function resolveHpEffects(profile, session = null) {
 const all = collectCharacterEffects(profile, session);
 const lvl = profile?.level || 1;
 let perLevel = 0;
 let flat = 0;
 let hitDieMin = 0;
 const hitDieAbilityOverrides = [];
 for (const e of all) {
 if (e.type === "hpMod" && Array.isArray(e.hitDieAbilityOverride)) {
 for (const ab of e.hitDieAbilityOverride) if (ab && !hitDieAbilityOverrides.includes(ab)) hitDieAbilityOverrides.push(ab);
 }
 }
 const tempHPFormulas = [];
 const healingMods = [];
 let deathSaveBonus = 0;
 const deathSaveSources = [];
 const deathSaveSourceObjs = [];
 let deathSaveAdvantage = false;
 const deathSaveAdvantageSources = [];
 const deathSaveAdvantageSourceObjs = [];
 const sources = [];
 for (const e of all) {
 if (e.type !== "hpMod") continue;
 const src = e.source?.name || "Effect";
 const kind = e.source?.kind || "";
 if (Number.isFinite(e.perLevel)) {
 if (e.perClassLevel && e.source?.className) {
 const clsLvl = classLevelOf(profile, e.source.className);
 const bonus = e.perLevel * clsLvl;
 flat += bonus;
 sources.push({ kind, name: src, flat: bonus, perClassLevel: e.perLevel, classLevel: clsLvl, sourceObj: e.source || null });
 } else {
 perLevel += e.perLevel;
 sources.push({ kind, name: src, perLevel: e.perLevel, sourceObj: e.source || null });
 }
 }
 if (Number.isFinite(e.flat)) {
 const castLvl = Number.isFinite(e.source?.castLevel) ? e.source.castLevel : (e.baseLevel || 1);
 const flatVal = e.flat + (Number.isFinite(e.flatPerUpcast) ? Math.max(0, castLvl - (e.baseLevel || 1)) * e.flatPerUpcast : 0);
 flat += flatVal;
 sources.push({ kind, name: src, flat: flatVal, sourceObj: e.source || null });
 }
 if (Number.isFinite(e.hitDieMin)) {
 hitDieMin = Math.max(hitDieMin, e.hitDieMin);
 } else if (typeof e.hitDieMin === "string" && /2\s*\*\s*CON_mod/i.test(e.hitDieMin)) {
 const scores = effectiveScores(profile, session);
 let conM = modifier(scores.Constitution || 10);
 for (const ab of hitDieAbilityOverrides) {
 const alt = modifier(scores[ab] || 10);
 if (alt > conM) conM = alt;
 }
 hitDieMin = Math.max(hitDieMin, Math.max(2, 2 * conM));
 }
 if (e.tempHPFormula) tempHPFormulas.push({ formula: e.tempHPFormula, trigger: e.trigger || "", condition: e.condition || "", source: src });
 if (e.healingMod) {
 let computedMin = 0;
 if (/(?:floor\(level\/2\)|half your level)/i.test(String(e.healingMod)) && /(?:con_mod|constitution modifier)/i.test(String(e.healingMod))) {
 const scH = effectiveScores(profile, session);
 const conMH = modifier(scH.Constitution || 10);
 computedMin = Math.max(1, Math.floor(lvl / 2) + conMH);
 }
 healingMods.push({ mod: e.healingMod, computedMin, source: src, sourceObj: e.source || null });
 }
 if (e.deathSaveAbility) {
 const scD = effectiveScores(profile, session);
 const abVal = scD[e.deathSaveAbility] || 10;
 const abMod = modifier(abVal);
 deathSaveBonus += abMod;
 deathSaveSources.push(src);
 deathSaveSourceObjs.push(e.source || { name: src });
 }
 if (e.deathSaveAdvantage) {
 deathSaveAdvantage = true;
 deathSaveAdvantageSources.push(src);
 deathSaveAdvantageSourceObjs.push(e.source || { name: src });
 }
 }
 const allSaveProfEff = all.find(e => e.type === "proficiency" && e.kind === "save" && String(e.target || "").toLowerCase() === "all");
 if (allSaveProfEff) {
 const profVal = Number(profile?.proficiency || 2);
 const rawSrc = allSaveProfEff.source?.name || "Effect";
 const isDiamondSoul = allSaveProfEff.source?.kind === "class" && normalizeName(rawSrc) === "monk";
 deathSaveBonus += profVal;
 deathSaveSources.push(isDiamondSoul ? "Diamond Soul" : rawSrc);
 deathSaveSourceObjs.push(isDiamondSoul ? { kind: "classFeature", name: "Diamond Soul", className: "Monk" } : (allSaveProfEff.source || { name: rawSrc }));
 }
 const enhancedHealingMin = healingMods.reduce((m, h) => Math.max(m, h.computedMin || 0), 0);
 return { perLevel, flat, totalBonus: perLevel * lvl + flat, hitDieMin, hitDieAbilityOverrides, tempHPFormulas, healingMods, enhancedHealingMin, deathSaveBonus, deathSaveSources, deathSaveSourceObjs, deathSaveAdvantage, deathSaveAdvantageSources, deathSaveAdvantageSourceObjs, sources };
}
function resolveInitiativeEffects(profile, session = null) {
 const all = collectCharacterEffects(profile, session);
 let bonus = 0;
 let advantage = false;
 const advantageSources = [];
 let proficiency = false;
 const proficiencySources = [];
 let halfProficiency = false;
 const halfProficiencySources = [];
 const abilityAdds = [];
 const abilityOverrides = [];
 const dice = [];
 const notes = [];
 const sources = [];
 for (const e of all) {
 if (e.type !== "initiativeMod") continue;
 const src = e.source?.name || "Effect";
 if (e.note) notes.push(`${_interp(e.note, profile, session, _effectInterpOpts(e))} (${src})`);
 if (e.cost || e.optional) continue;
 if (Number.isFinite(e.bonus)) {
 bonus += e.bonus;
 sources.push(`${src} (${signed(e.bonus)})`);
 }
 if (e.advantage) {
 advantage = true;
 const advLbl = (e.source?.kind === "class" && normalizeName(src) === "berserker") ? "Feral Impulse" : src;
 advantageSources.push(advLbl);
 sources.push(`${advLbl} (Advantage)`);
 }
 if (e.proficiency) {
 proficiency = true;
 proficiencySources.push({ label: src, source: e.source || src });
 sources.push(`${src} (Proficiency)`);
 }
 if (e.halfProficiency) {
 halfProficiency = true;
 halfProficiencySources.push({ label: src, source: e.source || src });
 sources.push(`${src} (½ Proficiency)`);
 }
 if (e.abilityAdd) {
 abilityAdds.push({ ability: e.abilityAdd, source: src, ...(Number.isFinite(e.minBonus) ? { minBonus: e.minBonus } : {}) });
 sources.push(`${src} (+${e.abilityAdd})`);
 }
 if (e.abilityOverride) {
 abilityOverrides.push({ ability: e.abilityOverride, mode: e.mode || "highest", source: src });
 sources.push(`${src} (${e.abilityOverride})`);
 }
 if (e.die) {
 dice.push(`${e.die} (${src})`);
 sources.push(`${src} (${e.die})`);
 }
 }
 return { bonus, advantage, advantageSources, proficiency, proficiencySources, halfProficiency, halfProficiencySources, abilityAdds, abilityOverrides, dice, notes, sources };
}
function resolveScaledDieValue(baseDie, scaling, source, profile) {
 const raw = String(baseDie || "").trim();
 if (!raw || !scaling || typeof scaling !== "object") return raw;
 const mode = String(scaling.mode || scaling.kind || "").trim();
 if (mode !== "upcast_die" && mode !== "cantrip_die") return raw;
 const totalLvl = Math.max(1, Number(profile?.level) || 1);
 const baseLvl = Number.isFinite(scaling.baseLevel) ? scaling.baseLevel : (mode === "cantrip_die" ? 1 : 1);
 const castLvl = Number.isFinite(source?.castLevel) ? source.castLevel : baseLvl;
 const refLvl = mode === "cantrip_die" ? totalLvl : castLvl;
 const parsed = parseDiceFormula(raw, { allowSuffix: true });
 if (!parsed || !parsed.die) return raw;
 let nextDie = parsed.die;
 if (Array.isArray(scaling.tiers) && scaling.tiers.length) {
 let chosen = null;
 for (const entry of scaling.tiers) {
 if (Array.isArray(entry) && entry.length >= 2) {
 if (refLvl >= Number(entry[0])) chosen = Number(entry[1]);
 } else if (entry && typeof entry === "object") {
 const req = Number(entry.level ?? entry.minLevel ?? 0);
 if (refLvl >= req) chosen = Number(entry.dieSize ?? entry.value);
 }
 }
 if (Number.isFinite(chosen) && chosen > 0) nextDie = chosen;
 } else {
 const dieSeq = Array.isArray(scaling.dieSizes) ? scaling.dieSizes : [4, 6, 8, 10, 12];
 const steps = mode === "cantrip_die"
 ? (totalLvl >= 17 ? 3 : totalLvl >= 11 ? 2 : totalLvl >= 5 ? 1 : 0)
 : Math.floor(Math.max(0, castLvl - baseLvl) / (Number.isFinite(scaling.everyLevels) && scaling.everyLevels > 1 ? scaling.everyLevels : (Number.isFinite(scaling.stepLevels) && scaling.stepLevels > 1 ? scaling.stepLevels : 1)));
 const idx = dieSeq.indexOf(parsed.die);
 nextDie = dieSeq[Math.min(dieSeq.length - 1, Math.max(0, idx) + steps)];
 }
 return formatDiceFormula({ ...parsed, count: parsed.count || 1, die: nextDie, bonus: parsed.bonus || 0 });
}
function evaluateAttackDamageModScaling(modItem, profile, session = null) {
 const sc = modItem?.scaling;
 if (!sc || typeof sc !== "object") return modItem;
 const mode = String(sc.mode || sc.kind || "").trim();
 if (!mode) return modItem;
 const totalLvl = Math.max(1, Number(profile?.level) || 1);
 const pb = Number(profile?.proficiency) || 2;
 const srcClass = sc.className
 || modItem.source?.className
 || (modItem.source?.kind === "class" ? modItem.source.name : "")
 || (modItem.source?.parent?.kind === "class" ? modItem.source.parent.name : "")
 || "";
 const clsLvl = (srcClass)
 ? classLevelOf(profile, srcClass)
 : totalLvl;
 const castLvl = Number.isFinite(modItem.source?.castLevel) ? modItem.source.castLevel : (Number(sc.baseLevel) || 1);
 const baseLvl = Number.isFinite(sc.baseLevel) ? sc.baseLevel : 1;
 const pointsSpent = Number.isFinite(modItem.source?.pointsSpent) ? modItem.source.pointsSpent : Math.max(0, castLvl - baseLvl);
 const resolveTierValue = (tiers, refLvl) => {
 if (!Array.isArray(tiers) || !tiers.length) return null;
 let chosen = null;
 for (const entry of tiers) {
 if (Array.isArray(entry) && entry.length >= 2) {
 if (refLvl >= Number(entry[0])) chosen = entry[1];
 } else if (entry && typeof entry === "object") {
 const req = Number(entry.level ?? entry.minLevel ?? 0);
 if (refLvl >= req) chosen = entry;
 }
 }
 return chosen;
 };
 const applyScaledExtraDice = (deltaCount, overrideCount, overrideDie, deltaBonus) => {
 if (typeof modItem.extraDice === "string" && modItem.extraDice.trim()) {
 const parsed = parseDiceFormula(modItem.extraDice, { allowSuffix: true });
 if (parsed && parsed.die > 0) {
 const nextCount = Number.isFinite(overrideCount) ? overrideCount : Math.max(1, (parsed.count || 1) + (deltaCount || 0));
 const nextDie = Number.isFinite(overrideDie) && overrideDie > 0 ? overrideDie : parsed.die;
 const nextBonus = (parsed.bonus || 0) + (deltaBonus || 0);
 modItem.extraDice = formatDiceFormula({ ...parsed, count: nextCount, die: nextDie, bonus: nextBonus });
 }
 } else if (Number.isFinite(overrideCount) && overrideCount > 0 && Number.isFinite(overrideDie) && overrideDie > 0) {
 modItem.extraDice = formatDiceFormula({ count: overrideCount, die: overrideDie, bonus: deltaBonus || 0 });
 }
 };
 if (mode === "classLevel" || mode === "characterLevel") {
 const refLvl = mode === "classLevel" ? clsLvl : totalLvl;
 const tier = resolveTierValue(sc.tiers || sc.steps, refLvl);
 if (tier !== null && tier !== undefined) {
 if (typeof tier === "number" && Number.isFinite(tier)) {
 if (Number.isFinite(sc.dieSize) && sc.dieSize > 0) applyScaledExtraDice(0, tier, sc.dieSize, 0);
 else if (Number.isFinite(modItem.damageBonus)) modItem.damageBonus = tier;
 else if (Number.isFinite(modItem.attackBonus)) modItem.attackBonus = tier;
 else modItem.damageBonus = tier;
 } else if (typeof tier === "object") {
 if (Number.isFinite(tier.attackBonus)) modItem.attackBonus = tier.attackBonus;
 if (Number.isFinite(tier.damageBonus)) modItem.damageBonus = tier.damageBonus;
 if (Number.isFinite(tier.value)) {
 if (Number.isFinite(sc.dieSize) && sc.dieSize > 0) applyScaledExtraDice(0, tier.value, sc.dieSize, 0);
 else modItem.damageBonus = tier.value;
 }
 if (Number.isFinite(tier.diceCount) || Number.isFinite(tier.dieSize)) {
 applyScaledExtraDice(0, tier.diceCount, tier.dieSize, tier.flat || 0);
 }
 }
 } else if (Number.isFinite(sc.perLevels) && sc.perLevels > 0) {
 const steps = Math.max(0, Math.floor((refLvl - baseLvl) / sc.perLevels));
 if (Number.isFinite(sc.dicePerStep) && sc.dicePerStep > 0) applyScaledExtraDice(steps * sc.dicePerStep, undefined, sc.dieSize, 0);
 if (Number.isFinite(sc.flatPerStep) && sc.flatPerStep !== 0) modItem.damageBonus = (Number(modItem.damageBonus) || 0) + steps * sc.flatPerStep;
 }
 } else if (mode === "proficiency") {
 const mult = Number.isFinite(sc.multiplier) ? sc.multiplier : 1;
 const val = Math.floor(pb * mult);
 if (sc.target === "attack") modItem.attackBonus = (Number(modItem.attackBonus) || 0) + val;
 else modItem.damageBonus = (Number(modItem.damageBonus) || 0) + val;
 } else if (mode === "perPointSpent") {
 if (pointsSpent > 0) {
 if (Number.isFinite(sc.dicePerPoint) && sc.dicePerPoint > 0 && Number.isFinite(sc.dieSize) && sc.dieSize > 0) {
 applyScaledExtraDice(0, pointsSpent * sc.dicePerPoint, sc.dieSize, 0);
 } else if (sc.formula != null && String(sc.formula).trim()) {
 const parsedPerPt = _parsePerPointDieSpec(sc.formula, profile, session, modItem);
 if (parsedPerPt && parsedPerPt.dicePerPoint > 0 && parsedPerPt.dieSize > 0) {
 applyScaledExtraDice(0, pointsSpent * parsedPerPt.dicePerPoint, parsedPerPt.dieSize, 0);
 if (parsedPerPt.flatPerPoint !== 0) modItem.damageBonus = (Number(modItem.damageBonus) || 0) + pointsSpent * parsedPerPt.flatPerPoint;
 }
 }
 if (Number.isFinite(sc.flatPerPoint) && sc.flatPerPoint !== 0) modItem.damageBonus = (Number(modItem.damageBonus) || 0) + pointsSpent * sc.flatPerPoint;
 }
 } else if (mode.startsWith("upcast")) {
 const extraLevels = Math.max(0, castLvl - baseLvl);
 if (mode === "upcast_tiers") {
 const tier = resolveTierValue(sc.tiers || sc.steps, castLvl);
 const isAtkDieOnly = typeof modItem.attackBonusDie === "string" && modItem.attackBonusDie.trim() && !modItem.extraDice;
 if (typeof tier === "number" && Number.isFinite(tier)) {
 if (isAtkDieOnly && !Number.isFinite(sc.dieSize)) {
 modItem.attackBonusDie = resolveScaledDieValue(modItem.attackBonusDie, { ...sc, mode: "upcast_die" }, modItem.source, profile);
 } else if (Number.isFinite(sc.dieSize) && sc.dieSize > 0) applyScaledExtraDice(0, tier, sc.dieSize, 0);
 else modItem.damageBonus = tier;
 } else if (typeof tier === "string" && /^[+\-\u2212]?\d+d\d+/i.test(tier.trim()) && isAtkDieOnly) {
 modItem.attackBonusDie = tier.trim();
 } else if (tier && typeof tier === "object") {
 if (typeof tier.attackBonusDie === "string" && tier.attackBonusDie.trim()) modItem.attackBonusDie = tier.attackBonusDie.trim();
 else if (isAtkDieOnly && Number.isFinite(tier.dieSize) && tier.dieSize > 0) {
 modItem.attackBonusDie = (Number.isFinite(tier.diceCount) && tier.diceCount > 0 ? tier.diceCount : 1) + "d" + tier.dieSize;
 } else if (Number.isFinite(tier.diceCount) || Number.isFinite(tier.dieSize)) {
 applyScaledExtraDice(0, tier.diceCount, tier.dieSize, tier.flat || 0);
 }
 if (Number.isFinite(tier.damageBonus)) modItem.damageBonus = tier.damageBonus;
 if (Number.isFinite(tier.attackBonus)) modItem.attackBonus = tier.attackBonus;
 }
 } else if (extraLevels > 0) {
 const rawEvery = Number.isFinite(sc.everyLevels) ? sc.everyLevels : (Number.isFinite(sc.stepLevels) ? sc.stepLevels : 1);
 const stepDiv = rawEvery > 1 ? rawEvery : 1;
 const steps = Math.floor(extraLevels / stepDiv);
 if (steps > 0) {
 if (mode === "upcast_flat") {
 const perStep = Number.isFinite(sc.flatPerLevel) ? sc.flatPerLevel : (Number.isFinite(sc.perStepFlat) ? sc.perStepFlat : (Number.isFinite(sc.value) ? sc.value : 1));
 modItem.damageBonus = (Number(modItem.damageBonus) || 0) + steps * perStep;
 } else if (mode === "upcast_die") {
 if (typeof modItem.attackBonusDie === "string" && modItem.attackBonusDie.trim() && !modItem.extraDice) {
 modItem.attackBonusDie = resolveScaledDieValue(modItem.attackBonusDie, sc, modItem.source, profile);
 } else if (typeof modItem.extraDice === "string" && modItem.extraDice.trim()) {
 modItem.extraDice = resolveScaledDieValue(modItem.extraDice, sc, modItem.source, profile);
 } else {
 const dieSeq = Array.isArray(sc.dieSizes) ? sc.dieSizes : [4, 6, 8, 10, 12];
 const nextDie = dieSeq[Math.min(dieSeq.length - 1, steps)];
 applyScaledExtraDice(0, 1, nextDie, 0);
 }
 } else {
 const dicePer = Number.isFinite(sc.dicePerLevel) ? sc.dicePerLevel : (Number.isFinite(sc.perStepDice) ? sc.perStepDice : 1);
 applyScaledExtraDice(steps * dicePer, undefined, sc.dieSize, 0);
 }
 }
 }
 } else if (mode.startsWith("cantrip")) {
 const cantripSteps = totalLvl >= 17 ? 3 : totalLvl >= 11 ? 2 : totalLvl >= 5 ? 1 : 0;
 if (cantripSteps > 0) {
 if (mode === "cantrip_flat") {
 const perStep = Number.isFinite(sc.flatPerTier) ? sc.flatPerTier : (Number.isFinite(sc.value) ? sc.value : 1);
 modItem.damageBonus = (Number(modItem.damageBonus) || 0) + cantripSteps * perStep;
 } else if (mode === "cantrip_die") {
 if (typeof modItem.attackBonusDie === "string" && modItem.attackBonusDie.trim() && !modItem.extraDice) {
 modItem.attackBonusDie = resolveScaledDieValue(modItem.attackBonusDie, sc, modItem.source, profile);
 } else if (typeof modItem.extraDice === "string" && modItem.extraDice.trim()) {
 modItem.extraDice = resolveScaledDieValue(modItem.extraDice, sc, modItem.source, profile);
 } else {
 const dieSeq = Array.isArray(sc.dieSizes) ? sc.dieSizes : [4, 6, 8, 10, 12];
 const nextDie = dieSeq[Math.min(dieSeq.length - 1, cantripSteps)];
 applyScaledExtraDice(0, 1, nextDie, 0);
 }
 } else {
 const dicePer = Number.isFinite(sc.dicePerTier) ? sc.dicePerTier : 1;
 applyScaledExtraDice(cantripSteps * dicePer, undefined, sc.dieSize, 0);
 }
 }
 }
 return modItem;
}
function resolveCombatEffects(profile, session = null, evalCtx = null) {
 const all = collectCharacterEffects(profile, session, evalCtx);
 const weaponRules = [];
 const conjuredWeapons = [];
 const attackDamageMods = [];
 const critMods = [];
 const doubleRollTriggers = [];
 const rerollRules = [];
 const combatOptionGrants = [];
 const companionGrants = [];
 const combatTraits = [];
 const deployableObjects = [];
 for (const e of all) {
 const src = e.source?.name || "Effect";
 if (e.type === "weaponRule") {
 const wr = { ...e, sourceName: src };
 weaponRules.push(wr);
 if (wr.kind === "conjuredWeapon") conjuredWeapons.push(wr);
 }
 else if (e.type === "attackDamageMod") {
 const modItem = { ...e, sourceName: src };
 if (!modItem.cadence) {
 if (e.oncePerTurn) modItem.cadence = "oncePerTurn";
 else if (e.oncePerRound) modItem.cadence = "oncePerRound";
 }
 if (Array.isArray(e.upcastSteps) && e.upcastSteps.length) {
 const cLvl = Number.isFinite(e.source?.castLevel) ? e.source.castLevel : 0;
 let stepVal = null;
 for (const [reqLvl, val] of e.upcastSteps) {
 if (cLvl >= reqLvl) stepVal = val;
 }
 if (Number.isFinite(stepVal)) {
 if (Number.isFinite(modItem.attackBonus)) modItem.attackBonus = stepVal;
 if (Number.isFinite(modItem.damageBonus)) modItem.damageBonus = stepVal;
 if (Number.isFinite(e.upcastExtraDiceSize) && e.upcastExtraDiceSize > 0 && typeof modItem.extraDice === "string") {
 const parsedExtra = parseDiceFormula(modItem.extraDice, { allowSuffix: true });
 modItem.extraDice = formatDiceFormula({
 ...parsedExtra,
 count: stepVal,
 die: e.upcastExtraDiceSize
 });
 }
 }
 }
 if (modItem.scaling && typeof modItem.scaling === "object") {
 evaluateAttackDamageModScaling(modItem, profile, session);
 }
 if (e.castScaling) {
 const scaledAtkVal = _resolveEffectCastValue(e, profile);
 if (scaledAtkVal !== null) {
 const sVal = String(scaledAtkVal).trim();
 if (/^[+\-\u2212]?\d+d\d+/i.test(sVal)) {
 if (typeof modItem.attackBonusDie === "string" && modItem.attackBonusDie.trim() && !modItem.extraDice) {
 modItem.attackBonusDie = sVal;
 } else {
 modItem.extraDice = sVal;
 }
 } else if (Number.isFinite(Number(sVal))) {
 const nVal = Number(sVal);
 if (Number.isFinite(modItem.damageBonus)) modItem.damageBonus = nVal;
 if (Number.isFinite(modItem.attackBonus)) modItem.attackBonus = nVal;
 }
 }
 if (e.scaledNote) modItem.note = _resolveEffectCastText(e, "scaledNote", "note", profile, session);
 if (e.scaledCondition) modItem.condition = _resolveEffectCastText(e, "scaledCondition", "condition", profile, session);
 }
 if (e.targetScope === "allies" && !e._fromGmAura) continue;
 attackDamageMods.push(modItem);
 }
 else if (e.type === "critMod") critMods.push({ ...e, sourceName: src });
 else if (e.type === "doubleRollTrigger") doubleRollTriggers.push({ ...e, sourceName: src });
 else if (e.type === "rerollRule") rerollRules.push({ ...e, sourceName: src });
 else if (e.type === "combatOptionGrant") combatOptionGrants.push({ ...e, sourceName: src });
 else if (e.type === "companionGrant") {
 const compItem = { ...e, sourceName: src };
 if (e.scaledScalingNote) compItem.scalingNote = _resolveEffectCastText(e, "scaledScalingNote", "scalingNote", profile, session);
 companionGrants.push(compItem);
 }
 else if (e.type === "combatTrait") combatTraits.push({ ...e, sourceName: src });
 else if (e.type === "deployableObject") deployableObjects.push(typeof resolveDeployableTemplate === "function" ? resolveDeployableTemplate(e, profile, session) : { ...e, sourceName: src });
 }
 const deployableOwnerReactions = (Array.isArray(session?.deployables) && session.deployables.length && typeof resolveDeployableOwnerActions === "function") ? resolveDeployableOwnerActions(profile, session) : [];
 return { weaponRules, conjuredWeapons, attackDamageMods, critMods, doubleRollTriggers, rerollRules, combatOptionGrants, companionGrants, combatTraits, deployableObjects, deployableOwnerReactions };
}
function resolveCastingEffects(profile, session = null) {
 const all = collectCharacterEffects(profile, session);
 let forceDCBonus = 0;
 let forceAttackBonus = 0;
 let techDCBonus = 0;
 let techAttackBonus = 0;
 const forceDCBonuses = [];
 const forceAttackBonuses = [];
 const techDCBonuses = [];
 const techAttackBonuses = [];
 let forceMaxBonus = 0;
 let techMaxBonus = 0;
 let focusMaxBonus = 0;
 const castingUnlocks = [];
 let forceAbilityOverride = "";
 let forceAbilityReplace = false;
 const forceAbilityReplaces = {};
 let techAbilityOverride = "";
 let techAbilityReplace = false;
 let maxConcurrentConcentration = 1;
 let dualConcentrationNote = "";
 let dualConcentrationSource = "";
 const dualConcentrationTriggers = [];
 let forceNoFocusRequired = false;
 let techNoFocusRequired = false;
 const noFocusRequired = [];
 const itemDCMods = [];
 const restrictions = [];
 const castingModifiers = [];
 const notes = resolveContextualNotes(profile, session, "casting");
 for (const e of all) {
 const src = e.source?.name || "Effect";
 if (e.type === "castingMod") {
 const pt = String(e.powerType || "").toLowerCase();
 if (pt === "item") {
 itemDCMods.push({ ...e, sourceName: src });
 } else {
 if (e.unlocksCasting) {
 castingUnlocks.push({ ...e, powerType: pt || "force", sourceName: src });
 }
 if (e.noFocusRequired === true) {
 noFocusRequired.push({ powerType: pt || "all", sourceName: src });
 }
 if (!pt || pt === "force" || pt === "all") {
 if (Number.isFinite(e.dcBonus)) {
 forceDCBonus += e.dcBonus;
 if (e.dcBonus !== 0) forceDCBonuses.push({ label: src, value: e.dcBonus, source: e.source || null });
 }
 if (Number.isFinite(e.attackBonus)) {
 forceAttackBonus += e.attackBonus;
 if (e.attackBonus !== 0) forceAttackBonuses.push({ label: src, value: e.attackBonus, source: e.source || null });
 }
 if (e.noFocusRequired === true) forceNoFocusRequired = true;
 if (e.abilityOverride) {
 if (e.replaces && ["Wisdom", "Charisma"].includes(e.replaces)) {
 forceAbilityReplaces[e.replaces] = e.abilityOverride;
 } else {
 forceAbilityOverride = e.abilityOverride;
 }
 if (e.replace === true) forceAbilityReplace = true;
 }
 }
 if (!pt || pt === "tech" || pt === "all") {
 if (Number.isFinite(e.dcBonus)) {
 techDCBonus += e.dcBonus;
 if (e.dcBonus !== 0) techDCBonuses.push({ label: src, value: e.dcBonus, source: e.source || null });
 }
 if (Number.isFinite(e.attackBonus)) {
 techAttackBonus += e.attackBonus;
 if (e.attackBonus !== 0) techAttackBonuses.push({ label: src, value: e.attackBonus, source: e.source || null });
 }
 if (e.noFocusRequired === true) techNoFocusRequired = true;
 if (e.abilityOverride) {
 techAbilityOverride = e.abilityOverride;
 if (e.replace === true) techAbilityReplace = true;
 }
 }
 }
 } else if (e.type === "castingModifier") {
 const evalText = (typeof e.text === "string")
 ? interpolateRuleTokens(e.text, profile, session, _effectInterpOpts(e))
 : e.text;
 castingModifiers.push({ ...e, text: evalText, sourceName: src });
 } else if (e.type === "pointPoolMod") {
 const pool = String(e.pool || "").toLowerCase();
 if (Number.isFinite(e.maxBonus)) {
 if (pool === "force") forceMaxBonus += e.maxBonus;
 else if (pool === "tech") techMaxBonus += e.maxBonus;
 else if (pool === "focus") focusMaxBonus += e.maxBonus;
 } else if (pool === "focus" && e.maxBonus === "halfForceModMin1") {
 const sc = effectiveScores(profile, session);
 const wM = modifier(sc.Wisdom ?? 10);
 const cM = modifier(sc.Charisma ?? 10);
 focusMaxBonus += Math.max(1, Math.floor(Math.max(wM, cM) / 2));
 }
 } else if (e.type === "concentrationMod" && Number.isFinite(e.maxConcurrent)) {
 maxConcurrentConcentration = Math.max(maxConcurrentConcentration, e.maxConcurrent);
 if (e.maxConcurrent >= 2) {
 if (e.note && !dualConcentrationNote) dualConcentrationNote = e.note;
 if (!dualConcentrationSource) dualConcentrationSource = src;
 if (Array.isArray(e.turnTriggers)) {
 for (const tr of e.turnTriggers) {
 if (tr && tr.note) dualConcentrationTriggers.push({ ...tr, source: src, fromDualConcentration: true });
 }
 }
 }
 } else if (e.type === "castingRestriction") {
 restrictions.push({ kind: e.kind || "restriction", permanent: Boolean(e.permanent), note: e.note || e.kind || "", source: src });
 }
 }
 const removesForceInsensitive = all.some(e => e.type === "combatTrait" && e.kind === "removeForceInsensitive");
 const removesTechImpaired = all.some(e => e.type === "combatTrait" && e.kind === "removeTechImpaired");
 const filteredRestrictions = restrictions.filter(r => {
 if (removesForceInsensitive && r.kind === "forceInsensitive" && !r.permanent) return false;
 if (removesTechImpaired && r.kind === "techInsensitive" && !r.permanent) return false;
 return true;
 });
 return {
 forceDCBonus, forceAttackBonus, techDCBonus, techAttackBonus,
 forceDCBonuses, forceAttackBonuses, techDCBonuses, techAttackBonuses,
 forceMaxBonus, techMaxBonus, focusMaxBonus, castingUnlocks,
 forceAbilityOverride, forceAbilityReplace, forceAbilityReplaces, techAbilityOverride, techAbilityReplace, maxConcurrentConcentration,
 dualConcentrationNote, dualConcentrationSource, dualConcentrationTriggers,
 forceNoFocusRequired, techNoFocusRequired, noFocusRequired,
 itemDCMods, restrictions: filteredRestrictions, castingModifiers, notes
 };
}
function resolveAttunementEffects(profile, session = null) {
 const all = collectCharacterEffects(profile, session);
 let slotDelta = 0;
 let modSlotDelta = 0;
 const sources = [];
 for (const e of all) {
 if (e.type !== "attunementMod") continue;
 const src = e.source?.name || "Effect";
 if (Number.isFinite(e.slotDelta)) {
 slotDelta += e.slotDelta;
 sources.push(`${src} (${signed(e.slotDelta)} attunement)`);
 }
 if (Number.isFinite(e.modSlotDelta)) {
 modSlotDelta += e.modSlotDelta;
 sources.push(`${src} (${signed(e.modSlotDelta)} mod slots)`);
 }
 }
 return { slotDelta, modSlotDelta, sources };
}
function resolveProficiencyEffects(profile, session = null) {
 const all = collectCharacterEffects(profile, session);
 const out = { skills: [], saves: [], weapons: [], armors: [], tools: [], languages: [] };
 const map = { skill: "skills", save: "saves", weapon: "weapons", armor: "armors", tool: "tools", language: "languages" };
 for (const e of all) {
 if (e.type !== "proficiency" || (!e.target && !e.scope)) continue;
 const bucket = map[String(e.kind || "").toLowerCase()];
 if (!bucket) continue;
 out[bucket].push({ target: e.target || "", rank: e.rank ?? 1, upgradeToExpertise: Boolean(e.upgradeToExpertise), existingOnly: Boolean(e.existingOnly), ...(e.scope ? { scope: e.scope } : {}), ...(Array.isArray(e.upgradeIfAlreadyHave) ? { upgradeIfAlreadyHave: e.upgradeIfAlreadyHave, upgradeTarget: e.upgradeTarget || "" } : {}), source: e.source?.name || "Effect", ...(e.source?.kind ? { sourceKind: e.source.kind } : {}), ...(e.source?.className ? { sourceClassName: e.source.className } : {}) });
 }
 return out;
}
function resolveConsumableRules(profile, session = null) {
 const all = collectCharacterEffects(profile, session).filter(e => e.type === "consumableRule");
 const traumakitEnhancements = all.filter(e => e.kind === "traumakitEnhancement");
 return { all, traumakitEnhancements };
}
function resolveCrossFeatureTriggers(profile, session = null, targetName = "", opts = null) {
 if (!profile) return [];
 const normTarget = targetName ? normalizeName(targetName) : "";
 const filterWhen = opts && opts.triggerWhen ? String(opts.triggerWhen).trim().toLowerCase() : "";
 const all = collectCharacterEffects(profile, session);
 const out = [];
 const seen = new Set();
 for (const e of all) {
 if (e.type !== "crossFeatureTrigger") continue;
 const targets = Array.isArray(e.triggerOn) ? e.triggerOn : (e.triggerOn ? [e.triggerOn] : []);
 if (normTarget && !targets.some(t => normalizeName(t) === normTarget)) continue;
 if (filterWhen && String(e.triggerWhen || "onUse").trim().toLowerCase() !== filterWhen) continue;
 const srcName = e.source?.name || e.label || "Feature";
 const dedupKey = [
 normalizeName(e.source?.kind || ""),
 normalizeName(srcName),
 normalizeName(e.label || ""),
 String(e.kind || "prompt").toLowerCase(),
 String(e.resourceId || "").toLowerCase(),
 String(e.triggerWhen || "onUse").toLowerCase(),
 normalizeName(e.toggleEffect?.name || e.effectName || "")
 ].join("|");
 if (seen.has(dedupKey)) continue;
 seen.add(dedupKey);
 out.push({
 ...e,
 triggerOn: targets,
 triggerWhen: e.triggerWhen || "onUse",
 kind: e.kind || "prompt",
 sourceName: srcName
 });
 }
 return out;
}
function executeCrossFeatureTrigger(profile, session, trigger, opts = null) {
 if (!profile || !session || !trigger || typeof trigger !== "object") {
 return { ok: false, reason: "invalid-args", applied: false };
 }
 const kind = String(trigger.kind || "prompt");
 const label = trigger.label || trigger.sourceName || trigger.source?.name || "Trigger";
 const trigOpts = _effectInterpOpts(trigger, opts);
 const interp = text => _interp(text || "", profile, session, trigOpts);
 if (kind === "gainResource" && trigger.resourceId) {
 const resList = characterResources(profile, session);
 const resNow = resList.find(r => r && r.id === trigger.resourceId);
 if (!resNow) {
 return { ok: false, kind, applied: false, reason: "resource-not-found", resourceId: trigger.resourceId, label };
 }
 const amt = Math.max(1, Number(trigger.amount) || 1);
 const maxNow = Number(resNow.max) || 1;
 const curVal = Number(resNow.value) || 0;
 const curSpent = Math.max(0, maxNow - curVal);
 const nextSpent = Math.max(0, curSpent - amt);
 if (trigger.resourceId === "superiority") {
 session.superiorityUsed = nextSpent;
 } else {
 session.spent = session.spent || {};
 session.spent[trigger.resourceId] = nextSpent;
 }
 const nextVal = Math.min(maxNow, maxNow - nextSpent);
 return {
 ok: true,
 kind,
 applied: nextVal > curVal,
 resourceId: trigger.resourceId,
 label,
 previousValue: curVal,
 value: nextVal,
 max: maxNow,
 gained: Math.max(0, nextVal - curVal)
 };
 }
 if (kind === "applyEffect") {
 const te = (trigger.toggleEffect && typeof trigger.toggleEffect === "object") ? trigger.toggleEffect : {};
 const effName = String(te.name || trigger.effectName || label).trim();
 if (!effName) return { ok: false, kind, applied: false, reason: "missing-effect-name", label };
 const isConc = Boolean(te.concentration || trigger.concentration);
 if (isConc) {
 const maxConc = (resolveCastingEffects(profile, session).maxConcurrentConcentration) || 1;
 if (maxConc <= 1 && session.concentration && normalizeName(session.concentration) !== normalizeName(effName)) {
 endConcentration(session, session.concentration, { reason: "concentrationBreak", profile });
 }
 if (!session.concentration || normalizeName(session.concentration) === normalizeName(effName)) {
 session.concentration = effName;
 } else if (maxConc >= 2) {
 if (session.concentration2 && normalizeName(session.concentration2) !== normalizeName(effName)) {
 endConcentration(session, session.concentration2, { reason: "concentrationBreak", profile });
 }
 session.concentration2 = effName;
 }
 }
 const effNote = interp(te.note || trigger.note || trigger.prompt || "");
 const rawEntry = {
 name: effName,
 note: effNote,
 source: trigger.source || { name: trigger.sourceName || label },
 fromCrossFeatureTrigger: true,
 ...(isConc ? { fromConcentration: true } : {}),
 ...(trigger.durationSpec || te.durationSpec ? { durationSpec: trigger.durationSpec || te.durationSpec } : {}),
 ...(Array.isArray(trigger.turnTriggers || te.turnTriggers) ? { turnTriggers: trigger.turnTriggers || te.turnTriggers } : {}),
 ...(trigger.targetScope || te.targetScope ? { targetScope: trigger.targetScope || te.targetScope } : {}),
 ...(trigger.auraRadius || te.auraRadius ? { auraRadius: trigger.auraRadius || te.auraRadius } : {}),
 ...(Number.isFinite(te.value) ? { value: te.value } : {})
 };
 const entry = { ...conditionEntry(effName, rawEntry), ...rawEntry };
 session.effects = Array.isArray(session.effects) ? session.effects : [];
 const normEff = normalizeName(effName);
 const existingIdx = session.effects.findIndex(ef => normalizeName(ef?.name) === normEff);
 if (existingIdx >= 0) session.effects[existingIdx] = entry;
 else session.effects.push(entry);
 return { ok: true, kind, applied: true, effectName: effName, label, note: effNote };
 }
 return {
 ok: true,
 kind: "prompt",
 applied: true,
 label,
 note: interp(trigger.prompt || trigger.note || "")
 };
}
function resolveRestTriggerChoices(profile, session, restKind = "") {
 if (!profile || !session || profile.isStatblock) return [];
 const kindNorm = String(restKind || "").toLowerCase();
 const out = [];
 const seen = new Set();
 const classes = typeof characterClasses === "function" ? characterClasses(profile, session) : [];
 const classLevelMap = new Map();
 for (const c of classes) {
 if (c?.name) classLevelMap.set(normalizeName(c.name), Number(c.levels || c.level) || 0);
 }
 let cachedScores = null;
 const getScores = () => {
 if (!cachedScores) cachedScores = effectiveScores(profile, session);
 return cachedScores;
 };
 const evalSwapCount = (rt) => {
 if (!rt.optionalSwap) return 0;
 if (rt.swapCountFormula === "halfIntModFloor0") {
 const sc = getScores();
 const intMod = modifier(sc.Intelligence);
 return Math.max(0, Math.floor(intMod / 2));
 }
 if (rt.swapCountByRestKind && typeof rt.swapCountByRestKind === "object") {
 if (kindNorm && Number.isFinite(Number(rt.swapCountByRestKind[kindNorm]))) {
 return Math.max(0, Number(rt.swapCountByRestKind[kindNorm]));
 }
 const vals = Object.values(rt.swapCountByRestKind).map(Number).filter(Number.isFinite);
 if (vals.length) return Math.max(0, ...vals);
 }
 if (Number.isFinite(Number(rt.swapCount))) return Math.max(0, Number(rt.swapCount));
 return 1;
 };
 const evalBonus = (rt, clsLvl) => {
 if (rt.bonusFormula === "infuseBonus") {
 return clsLvl >= 15 ? 3 : clsLvl >= 10 ? 2 : 1;
 }
 return Number.isFinite(Number(rt.bonus)) ? Number(rt.bonus) : 0;
 };
 const pushTrigger = (baseSpec, rt, meta) => {
 if (!rt || !Array.isArray(rt.restKinds) || !rt.restKinds.length) return;
 const minLvl = Number(baseSpec.unlockLevel || baseSpec.minLevel) || 1;
 const maxLvl = Number(baseSpec.maxLevel) || 0;
 if (meta.clsLvl < minLvl) return;
 if (maxLvl > 0 && meta.clsLvl > maxLvl) return;
 if (kindNorm && !rt.restKinds.some(rk => String(rk).toLowerCase() === kindNorm)) return;
 const optionalSwap = Boolean(rt.optionalSwap);
 const maxSwaps = optionalSwap ? evalSwapCount(rt) : 0;
 if (optionalSwap && maxSwaps <= 0) return;
 const rollMode = rt.rollMode || (rt.dieSides ? "rollTable" : "swap");
 const rollCount = rollMode === "recordRolls" ? Math.max(1, Number(rt.rollCount) || 1) : 0;
 const targetPool = rt.targetPool || (meta.sourceKind === "classOption" ? "classOptionChoice" : "archetypeChoice");
 const featureName = baseSpec.featureName || meta.sourceName;
 const key = normalizeName(meta.sourceName + ":" + featureName);
 if (seen.has(key)) return;
 seen.add(key);
 out.push({
 ...baseSpec,
 featureName,
 sourceKind: meta.sourceKind,
 sourceName: meta.sourceName,
 archetypeName: meta.archetypeName || meta.sourceName,
 className: meta.className || "",
 optionalSwap,
 rollMode,
 maxSwaps,
 rollCount,
 targetPool,
 infuseBonus: evalBonus(rt, meta.clsLvl),
 restTrigger: rt
 });
 };
 for (const c of classes) {
 const clsName = c.name || "";
 const clsLvl = Number(c.levels || c.level) || 0;
 const clsRec = classRecord(clsName);
 if (clsRec && Array.isArray(clsRec.restTriggers)) {
 for (const spec of clsRec.restTriggers) {
 pushTrigger(spec, spec?.restTrigger, {
 sourceKind: "class",
 sourceName: clsRec.name,
 archetypeName: clsRec.name,
 className: clsRec.name,
 clsLvl
 });
 }
 }
 const archName = (c.archetype || session.approaches?.[clsName] || "").trim();
 if (!archName) continue;
 const arch = archetypeRecord(archName, clsName);
 if (!arch) continue;
 for (const spec of (Array.isArray(arch.choiceSpecs) ? arch.choiceSpecs : [])) {
 if (spec?.restTrigger) {
 pushTrigger(spec, spec.restTrigger, {
 sourceKind: "archetype",
 sourceName: arch.name,
 archetypeName: arch.name,
 className: clsName,
 clsLvl
 });
 }
 }
 for (const spec of (Array.isArray(arch.restTriggers) ? arch.restTriggers : [])) {
 if (spec?.restTrigger) {
 pushTrigger(spec, spec.restTrigger, {
 sourceKind: "archetype",
 sourceName: arch.name,
 archetypeName: arch.name,
 className: clsName,
 clsLvl
 });
 }
 }
 }
 for (const optName of (Array.isArray(session.classOptions) ? session.classOptions : [])) {
 const opt = classOptionRule(optName);
 if (!opt) continue;
 const clsName = opt.className || "";
 const clsLvl = clsName ? (classLevelMap.get(normalizeName(clsName)) || Number(profile.level) || 1) : (Number(profile.level) || 1);
 const optMinLvl = Number(opt.minLevel) || 1;
 if (clsLvl < optMinLvl) continue;
 if (opt.choiceSpec?.restTrigger) {
 pushTrigger({ ...opt.choiceSpec, featureName: opt.name }, opt.choiceSpec.restTrigger, {
 sourceKind: "classOption",
 sourceName: opt.name,
 archetypeName: opt.name,
 className: clsName,
 clsLvl
 });
 }
 for (const spec of (Array.isArray(opt.restTriggers) ? opt.restTriggers : [])) {
 if (spec?.restTrigger) {
 pushTrigger(spec, spec.restTrigger, {
 sourceKind: "classOption",
 sourceName: opt.name,
 archetypeName: opt.name,
 className: clsName,
 clsLvl
 });
 }
 }
 }
 return out;
}
function resolveInfusedEquipmentBonus(profile, session, item) {
 if (!profile || !session || !item || profile.isStatblock) return null;
 const inf = session.infusedItem;
 if (!inf || typeof inf !== "object") return null;
 const matches = (inf.itemId != null && item.id != null && String(inf.itemId) === String(item.id))
 || (inf.itemName && item.name && normalizeName(inf.itemName) === normalizeName(item.name));
 if (!matches) return null;
 const specs = resolveRestTriggerChoices(profile, session, "");
 const spec = specs.find(s => s.targetPool === "infuseEquipment");
 if (!spec) return null;
 const bonus = Number(spec.infuseBonus) || Number(inf.bonus) || 0;
 if (bonus <= 0) return null;
 return { bonus, sourceName: spec.featureName || "Infuse Item" };
}
const SW5E_BASE_ACTION_DEFS = Object.freeze({
 action: [
 { id: "attack", name: "Attack", text: "Make one melee or ranged weapon attack (or more with **Extra Attack**). You can replace any melee attack with a **Grapple** or **Shove**." },
 { id: "cast a power", name: "Cast a Power", text: "Cast a known Force or Tech power with a casting time of **1 action**. At-will powers cost 0 points; leveled powers cost **1 + power level** points." },
 { id: "dash", name: "Dash", text: "Gain extra movement equal to your current speed for this turn (after applying any speed modifiers)." },
 { id: "disengage", name: "Disengage", text: "Your movement does not provoke opportunity attacks for the rest of this turn." },
 { id: "dodge", name: "Dodge", text: "Until the start of your next turn, attack rolls against you have **disadvantage** if you can see the attacker, and you have **advantage** on Dexterity saving throws (ends if incapacitated or speed drops to 0)." },
 { id: "guard", name: "Guard", text: "Choose an ally within 5 feet. Until the start of your next turn, attack rolls against that ally have **disadvantage** if you can see the attacker. If an attack would hit them, you can instead take the hit yourself (no action) for maximum damage." },
 { id: "help", name: "Help", text: "Give an ally **advantage** on their next ability check, or distract a creature within 5 feet so the next attack roll against it before your next turn has advantage." },
 { id: "hide", name: "Hide", text: "Make a Dexterity (Stealth) check to become hidden from creatures that cannot see you clearly." },
 { id: "ready", name: "Ready", text: "Prepare an action (or move up to your speed) to trigger as a **reaction** when a specified circumstance occurs before the start of your next turn." },
 { id: "search", name: "Search", text: "Devote your attention to finding something with a Wisdom (Perception) or Intelligence (Investigation) check." },
 { id: "use an object", name: "Use an Object", text: "Interact with a second object on your turn (your first simple object interaction is free) or use an item that requires an action." },
 { id: "stabilize", name: "Stabilize", text: "Make a **DC 10 Wisdom (Medicine)** check (or **DC 10 Intelligence (Technology)** for a droid or construct) to stabilize a creature at 0 hit points so it stops making death saving throws." },
 { id: "grapple & shove", name: "Grapple & Shove", text: "Replace one melee attack with a **Grapple** (Athletics contested by target's Athletics or Acrobatics) or **Shove** (Athletics contested to knock prone or push 5 ft)." }
 ],
 bonus: [
 { id: "one bonus action", name: "One Bonus Action", text: "You can take a bonus action only when a feature, power, weapon property, or customization says so—at most **one** per turn." },
 { id: "two-weapon fighting", name: "Two-Weapon Fighting", text: "After taking the Attack action with a **light** weapon in one hand, use a bonus action to attack with a different **light** weapon in your other hand (no ability modifier on the **damage roll** unless negative)." },
 { id: "double-weapon fighting", name: "Double-Weapon Fighting", text: "After taking the Attack action with a **light** and **double** weapon in two hands, use a bonus action to attack with the other end (no ability modifier on the **attack roll** unless negative)." },
 { id: "bonus action powers", name: "Bonus Action Powers", text: "If you cast a Force or Tech power with a casting time of 1 bonus action, you can't cast another power during the same turn except an **at-will** power with a casting time of 1 action." }
 ],
 reaction: [
 { id: "one reaction", name: "One Reaction", text: "An instant response to a trigger on your turn or another creature's. Once used, you can't take another reaction until the **start of your next turn**." },
 { id: "opportunity attack", name: "Opportunity Attack", text: "When a hostile creature you can see moves out of your reach, use your reaction to make one melee attack against it right before it leaves your reach." },
 { id: "ready & powers", name: "Ready & Powers", text: "Triggers set with the **Ready** action, plus powers and features with a **Reaction** timing, consume your reaction." }
 ],
 upgradable: [
 { id: "apply poison", name: "Apply Poison", text: "Coat a compatible weapon or up to 3 pieces of ammunition with a carried poison (normally requires 1 action)." },
 { id: "throw grenades and set mines", name: "Throw Grenades & Set Mines", text: "Throw a grenade or arm and place a mine (normally requires 1 action)." },
 { id: "use traumakit or medpac", name: "Use Traumakit or Medpac", text: "Use a traumakit or medpac to stabilize or heal a creature (normally requires 1 action)." },
 { id: "controlled beast melee attack", name: "Mount Melee Attack", text: "While mounted on a controlled beast, command your beast to make a single melee attack against a creature within its reach." },
 { id: "vehicle action", name: "Vehicle Action", text: "While mounted on a vehicle, take a vehicle action (you can't take the same action twice in one turn)." }
 ]
});
const _BASE_ACTION_ALIASES = Object.freeze({
 "grapple": "grapple & shove",
 "shove": "grapple & shove",
 "trip": "grapple & shove",
 "grapple/shove": "grapple & shove",
 "grapple & shove": "grapple & shove",
 "useobject": "use an object",
 "use-object": "use an object",
 "stabilize": "stabilize",
 "stabilizing a creature": "stabilize",
 "applying poison": "apply poison",
 "apply poison": "apply poison",
 "throw grenades": "throw grenades and set mines",
 "throwing grenades and setting mines": "throw grenades and set mines",
 "throw grenades and set mines": "throw grenades and set mines",
 "use traumakit or medpac": "use traumakit or medpac",
 "controlled beast melee attack": "controlled beast melee attack",
 "while mounted on a controlled beast, having your beast make a single melee attack against a creature within its reach": "controlled beast melee attack",
 "vehicle action": "vehicle action",
 "while mounted on a vehicle, taking a vehicle action (you can't take the same action twice in one turn)": "vehicle action"
});
const _BASE_ACTION_ORDER = [
 "dash", "disengage", "hide", "dodge", "guard", "help", "search", "use an object", "stabilize",
 "apply poison", "throw grenades and set mines", "use traumakit or medpac",
 "controlled beast melee attack", "vehicle action", "attack", "cast a power", "ready", "grapple & shove"
];
function _canonicalBaseActionId(raw) {
 const norm = normalizeName(raw);
 if (!norm) return "";
 if (_BASE_ACTION_ALIASES[norm]) return _BASE_ACTION_ALIASES[norm];
 for (const list of [SW5E_BASE_ACTION_DEFS.action, SW5E_BASE_ACTION_DEFS.bonus, SW5E_BASE_ACTION_DEFS.reaction, SW5E_BASE_ACTION_DEFS.upgradable]) {
 if (list.some(d => d.id === norm)) return norm;
 }
 return "";
}
function _baseActionDefById(id) {
 for (const list of [SW5E_BASE_ACTION_DEFS.action, SW5E_BASE_ACTION_DEFS.bonus, SW5E_BASE_ACTION_DEFS.reaction, SW5E_BASE_ACTION_DEFS.upgradable]) {
 const hit = list.find(d => d.id === id);
 if (hit) return hit;
 }
 return null;
}
function _resolveActionRuleSource(effect, profile, session) {
 const src = effect?.source || null;
 const featName = effect?.featureName || ((src?.kind === "class" || src?.kind === "archetype" || src?.kind === "species") ? (effect?.title || effect?.name || "") : "");
 const tryResolve = ref => {
 if (!ref || typeof resolveRuleElement !== "function") return null;
 try { return resolveRuleElement(ref, profile, session); } catch { return null; }
 };
 if (src?.kind === "class" && featName && normalizeName(featName) !== normalizeName(src.name)) {
 const cf = { kind: "classFeature", name: featName, className: src.name };
 if (tryResolve(cf)) return { label: featName, source: cf };
 }
 if (src?.kind === "archetype" && featName && normalizeName(featName) !== normalizeName(src.name)) {
 const af = { kind: "archetypeFeature", name: featName, archetypeName: src.name };
 if (tryResolve(af)) return { label: featName, source: af };
 }
 if (src?.kind === "species" && featName && normalizeName(featName) !== normalizeName(src.name)) {
 const sf = { kind: "speciesTrait", name: featName, speciesName: src.name };
 if (tryResolve(sf)) return { label: featName, source: sf };
 }
 if (src?.name) {
 const label = effect?.featureName || effect?.title || effect?.name || src.name;
 const displayLabel = (src.kind === "class" || src.kind === "archetype" || src.kind === "species") && label && normalizeName(label) !== normalizeName(src.name)
 ? label
 : src.name;
 return { label: displayLabel, source: src };
 }
 return { label: effect?.title || effect?.name || "Feature", source: null };
}
function resolveActionEconomyInfo(profile, session = null) {
 const cloneBase = list => list.map(d => ({ ...d, upgradedZone: null, grantedBy: [], modifiers: [] }));
 const actionItems = cloneBase(SW5E_BASE_ACTION_DEFS.action);
 const bonusBase = cloneBase(SW5E_BASE_ACTION_DEFS.bonus);
 const reactionBase = cloneBase(SW5E_BASE_ACTION_DEFS.reaction);
 if (!profile && !session) {
 return { action: actionItems, bonus: bonusBase, reaction: reactionBase, bonusUpgrades: [], reactionUpgrades: [] };
 }
 const all = collectCharacterEffects(profile, session);
 const interp = (s, eff) => _interp(String(s || ""), profile, session, eff ? _effectInterpOpts(eff) : null);
 const modMap = new Map(); // actionId -> Array<{ label, source, text }>
 const modSeen = new Set();
 const addMod = (rawAction, label, source, rawText) => {
 const id = _canonicalBaseActionId(rawAction);
 const text = interp(_substituteSourceChoice(rawText, source?.name || label, session), source ? { source } : null).trim();
 if (!id || !text) return;
 const key = id + "|" + normalizeName(label) + "|" + normalizeName(text);
 if (modSeen.has(key)) return;
 modSeen.add(key);
 if (!modMap.has(id)) modMap.set(id, []);
 modMap.get(id).push({ label: String(label || "Feature"), source: source || null, text });
 };
 const bonusPairsBySource = new Set();
 for (const e of all) {
 if (e.type !== "actionUpgrade") continue;
 const id = _canonicalBaseActionId(e.targetAction);
 if (!id || e.newZone !== "bonus") continue;
 bonusPairsBySource.add(normalizeName(e.source?.name || "") + "|" + id);
 }
 const bonusUpgradeMap = new Map();    // actionId -> { id, name, grantedBy: [] }
 const reactionUpgradeMap = new Map(); // actionId -> { id, name, grantedBy: [] }
 const pushUpgrade = (map, id, ref) => {
 const def = _baseActionDefById(id);
 if (!def) return;
 if (!map.has(id)) map.set(id, { id, name: def.name, grantedBy: [] });
 const entry = map.get(id);
 if (!entry.grantedBy.some(g => normalizeName(g.label) === normalizeName(ref.label))) {
 entry.grantedBy.push(ref);
 }
 };
 for (const e of all) {
 if (!e || !e.type) continue;
 const ref = _resolveActionRuleSource(e, profile, session);
 if (e.type === "actionUpgrade") {
 const id = _canonicalBaseActionId(e.targetAction);
 if (!id) continue;
 if (e.requiresState && !evaluateEffectWhen({ state: e.requiresState }, profile, session)) continue;
 if (e.newZone === "bonus") {
 pushUpgrade(bonusUpgradeMap, id, ref);
 addMod(id, ref.label, ref.source, e.summary || "Available as a bonus action.");
 } else if (e.newZone === "reaction") {
 const srcNorm = normalizeName(e.source?.name || "");
 const isEscalation = bonusPairsBySource.has(srcNorm + "|" + id) || e.source?.kind === "fightingStyle" || e.source?.kind === "fightingMastery";
 const eligible = !isEscalation || (hasBonusAction(profile, session, e.targetAction, e.source?.name || ""));
 if (eligible) {
 pushUpgrade(reactionUpgradeMap, id, ref);
 addMod(id, ref.label, ref.source, e.summary || "Available as a reaction on your turn.");
 }
 }
 if (Array.isArray(e.modifiesActions)) {
 for (const ma of e.modifiesActions) {
 addMod(ma, ref.label, ref.source, e.summary || e.note || "");
 }
 }
 continue;
 }
 if (Array.isArray(e.modifiesActions) && e.modifiesActions.length) {
 const txt = e.actionModNote || e.summary || e.text || e.note || e.condition || "";
 for (const ma of e.modifiesActions) {
 addMod(ma, ref.label, ref.source, txt);
 }
 }
 if (e.type === "combatTrait") {
 if (e.kind === "extraAttack" && Number(e.value) >= 2) {
 const eaLabel = Number(e.value) >= 4 ? "Master of Combat" : (Number(e.value) === 3 ? "Greater Extra Attack" : "Extra Attack");
 const eaRef = _resolveActionRuleSource({ ...e, featureName: eaLabel }, profile, session);
 addMod("attack", eaRef.label, eaRef.source, "Make " + Number(e.value) + " attacks whenever you take the Attack action on your turn.");
 } else if (e.kind === "offhandExtraAttack" && Number(e.value) >= 2) {
 const oaLabel = e.featureName || ref.label;
 const oaRef = _resolveActionRuleSource({ ...e, featureName: oaLabel }, profile, session);
 const scopes = Array.isArray(e.scopes) && e.scopes.length ? e.scopes.map(s => String(s || "").trim().toLowerCase()) : ["twf", "dwf"];
 const hasTwf = scopes.includes("twf"), hasDwf = scopes.includes("dwf");
 const oaText = "Bonus action " + (hasTwf && hasDwf ? "Double- or Two-Weapon Fighting" : (hasDwf ? "Double-Weapon Fighting" : "Two-Weapon Fighting")) + " makes " + Number(e.value) + " attacks instead of 1.";
 if (hasTwf) addMod("two-weapon fighting", oaRef.label, oaRef.source, oaText);
 if (hasDwf) addMod("double-weapon fighting", oaRef.label, oaRef.source, oaText);
 } else if (e.kind === "mobileSkirmish") {
 addMod("dash", ref.label, ref.source, "Difficult terrain does not cost extra movement on this turn.");
 addMod("opportunity attack", ref.label, ref.source, "Making a melee attack against a creature prevents it from making opportunity attacks against you for the rest of the turn.");
 } else if (e.kind === "oaDisadvantage") {
 addMod("opportunity attack", ref.label, ref.source, e.note || "Opportunity attacks against you have disadvantage.");
 } else if (e.kind === "forcedMoveAdvantage") {
 addMod("grapple & shove", ref.label, ref.source, e.note || "Advantage on ability checks and attack rolls to forcefully move a creature (+5 ft distance).");
 } else if (e.kind === "noCloseRangedDisadv") {
 addMod("attack", ref.label, ref.source, e.note || "Being within 5 feet of a hostile creature does not impose disadvantage on your ranged attack rolls.");
 } else if (e.kind === "noLongRangeDisadv") {
 addMod("attack", ref.label, ref.source, e.note || "Attacking at long range does not impose disadvantage on your ranged weapon attacks.");
 } else if (e.kind === "noCloseRangePowerDisadv") {
 addMod("cast a power", ref.label, ref.source, e.note || "Being within 5 feet of a hostile creature does not impose disadvantage on your ranged power attacks.");
 } else if (e.kind === "noUnseenAttackDisadv") {
 addMod("attack", ref.label, ref.source, e.note || "Attacking an unseen creature does not impose disadvantage.");
 } else if (e.kind === "coverReduction") {
 addMod("attack", ref.label, ref.source, e.note || ("Attacks reduce partial cover by " + (Number(e.value) || 1) + " step(s)."));
 }
 } else if (e.type === "speed" && e.ignoreDifficultTerrain) {
 const dtText = typeof e.ignoreDifficultTerrain === "string"
 ? (e.note || `Ignore ${e.ignoreDifficultTerrain} difficult terrain.`)
 : "Ignore difficult terrain.";
 addMod("dash", ref.label, ref.source, dtText);
 } else if (e.type === "castingRestriction" && e.kind === "noCastOrConcWhileRaging") {
 addMod("cast a power", ref.label, ref.source, e.note || "Cannot cast or concentrate on powers while raging.");
 }
 }
 const activeEffs = Array.isArray(session?.effects) ? session.effects : [];
 if (activeEffs.some(ef => normalizeName(ef?.name) === "hidden")) {
 addMod("hide", "Hidden", null, "Currently active: incoming attacks have disadvantage and your outgoing attacks have advantage.");
 addMod("attack", "Hidden", null, "Currently active: advantage on outgoing attack rolls against creatures that cannot see you.");
 }
 if (activeEffs.some(ef => normalizeName(ef?.name) === "dodging")) {
 addMod("dodge", "Dodging", null, "Currently active: incoming attacks have disadvantage and you have advantage on Dexterity saving throws.");
 }
 if (session && typeof canReact === "function" && !canReact(session, profile)) {
 addMod("one reaction", "Condition", null, "Reactions are currently blocked by an active condition.");
 }
 const attachMods = item => {
 item.modifiers = (modMap.get(item.id) || []).slice();
 return item;
 };
 const sortUpgrades = map => [...map.values()].sort((a, b) => {
 const ia = _BASE_ACTION_ORDER.indexOf(a.id);
 const ib = _BASE_ACTION_ORDER.indexOf(b.id);
 return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib) || a.name.localeCompare(b.name);
 });
 const bonusUpgrades = sortUpgrades(bonusUpgradeMap);
 const reactionUpgrades = sortUpgrades(reactionUpgradeMap);
 const action = actionItems.map(attachMods);
 const bonus = [
 attachMods(bonusBase[0]),
 ...bonusUpgrades.map(u => {
 const def = _baseActionDefById(u.id);
 return attachMods({ ...def, upgradedZone: "bonus", grantedBy: u.grantedBy.slice(), modifiers: [] });
 }),
 ...bonusBase.slice(1).map(attachMods)
 ];
 const reaction = [
 ...reactionBase.map(attachMods),
 ...reactionUpgrades.map(u => {
 const def = _baseActionDefById(u.id);
 return attachMods({ ...def, upgradedZone: "reaction", grantedBy: u.grantedBy.slice(), modifiers: [] });
 })
 ];
 return { action, bonus, reaction, bonusUpgrades, reactionUpgrades };
}
const _BASE_ONLY_STD_ALIASES = Object.freeze({
 attack: "attack",
 "cast a power": "castPower",
 castpower: "castPower",
 "cast-power": "castPower",
 "cast power": "castPower",
 ready: "ready"
});
const _CONSOLIDATED_ZONE_ORDER = Object.freeze(["action", "bonus", "reaction", "special"]);
const WIRED_STANDARD_ACTION_IDS = Object.freeze([
 "dash", "disengage", "dodge", "guard", "help", "hide",
 "ready", "search", "useObject", "stabilize", "grapple", "shove"
]);
const _WIRED_STANDARD_ACTION_SET = new Set(WIRED_STANDARD_ACTION_IDS);
function canonicalStandardActionId(raw) {
 if (raw === null || raw === undefined) return "";
 const norm = String(raw).trim().toLowerCase().replace(/\s+/g, " ");
 if (!norm) return "";
 return normalizeStandardActionId(norm) || _BASE_ONLY_STD_ALIASES[norm] || "";
}
function isWiredStandardActionId(raw) {
 const cid = canonicalStandardActionId(raw);
 return Boolean(cid && _WIRED_STANDARD_ACTION_SET.has(cid));
}
function resolveConsolidatedStandardActions(profile, session = null, opts = null) {
  const rawZone = String(opts?.zone || "").trim().toLowerCase();
  const filterZone = (rawZone === "action" || rawZone === "bonus" || rawZone === "reaction") ? rawZone : "";
  const records = new Map();
  const sourceKeysById = new Map();
  const isValidZone = zone => _CONSOLIDATED_ZONE_ORDER.includes(zone);

  const ensureRecord = (id, name, text, defaultZone = "action") => {
    if (!records.has(id)) {
      const initialZone = isValidZone(defaultZone) ? defaultZone : "action";
      records.set(id, {
        id,
        name: name || id,
        zones: [initialZone],
        sources: [],
        modifiers: [],
        text: text || ""
      });
      sourceKeysById.set(id, new Set());
    }
    return records.get(id);
  };

  const addZone = (record, zone) => {
    if (!isValidZone(zone) || record.zones.includes(zone)) return;
    record.zones.push(zone);
    record.zones.sort((a, b) => _CONSOLIDATED_ZONE_ORDER.indexOf(a) - _CONSOLIDATED_ZONE_ORDER.indexOf(b));
  };

  const addSource = (record, label, zone, source) => {
    const cleanLabel = String(label || "Feature").trim() || "Feature";
    const cleanZone = isValidZone(zone) ? zone : "action";
    const cleanSource = source && typeof source === "object" ? source : null;
    const dedupeKey = [
      normalizeName(cleanLabel),
      cleanZone,
      normalizeName(cleanSource?.kind || ""),
      normalizeName(cleanSource?.name || "")
    ].join("|");
    const seen = sourceKeysById.get(record.id);
    if (!seen.has(dedupeKey)) {
      seen.add(dedupeKey);
      record.sources.push({ label: cleanLabel, zone: cleanZone, source: cleanSource });
    }
  };

  const mergeModifiers = (record, mods) => {
    if (!Array.isArray(mods) || !mods.length) return;
    const seen = new Set(record.modifiers.map(mod => normalizeName(mod?.label) + "|" + normalizeName(mod?.text)));
    for (const mod of mods) {
      if (!mod?.text) continue;
      const modKey = normalizeName(mod.label) + "|" + normalizeName(mod.text);
      if (!seen.has(modKey)) {
        seen.add(modKey);
        record.modifiers.push(mod);
      }
    }
  };

  const finalizeOutput = () => {
    const all = [...records.values()];
    if (!filterZone) return all;
    if (filterZone === "action") {
      return all.filter(rec => rec.zones.includes("action") && rec.id !== "attack" && rec.id !== "castPower");
    }
    return all.filter(rec => rec.zones.includes(filterZone) && isWiredStandardActionId(rec.id));
  };

  for (const def of SW5E_BASE_ACTION_DEFS.action) {
    if (def.id === "grapple & shove") {
      ensureRecord(
        "grapple",
        "Grapple",
        "Replace one melee attack with a **Grapple** (Athletics contested by target's Athletics or Acrobatics)."
      );
      ensureRecord(
        "shove",
        "Shove",
        "Replace one melee attack with a **Shove** (Athletics contested to knock prone or push 5 ft)."
      );
    } else {
      ensureRecord(canonicalStandardActionId(def.id) || def.id, def.name, def.text);
    }
  }

  if (!profile && !session) return finalizeOutput();

  const expandActionIds = raw => {
    const key = String(raw || "").trim().toLowerCase().replace(/\s+/g, " ");
    if (key === "grapple & shove" || key === "grapple/shove") return ["grapple", "shove"];
    const canonical = canonicalStandardActionId(raw) || _canonicalBaseActionId(raw);
    return canonical ? [canonical] : [];
  };

  const econ = resolveActionEconomyInfo(profile, session);
  for (const item of (econ?.action || [])) {
    for (const cid of expandActionIds(item.id)) {
      mergeModifiers(records.get(cid) || ensureRecord(cid, item.name, item.text), item.modifiers);
    }
  }

  if (filterZone === "bonus" || filterZone === "reaction") {
    for (const item of (econ?.[filterZone] || [])) {
      for (const cid of expandActionIds(item.id)) {
        const rec = records.get(cid);
        if (rec) mergeModifiers(rec, item.modifiers);
      }
    }
  }

  const ingestUpgrade = (upgrade, zone) => {
    const cids = expandActionIds(upgrade?.id).filter(isWiredStandardActionId);
    if (!cids.length) return;
    const baseDef = _baseActionDefById(upgrade.id);
    for (const cid of cids) {
      const rec = records.get(cid) || ensureRecord(cid, upgrade.name || baseDef?.name || cid, baseDef?.text || "");
      addZone(rec, zone);
      const grants = Array.isArray(upgrade.grantedBy) ? upgrade.grantedBy : [];
      for (const grant of grants) {
        addSource(rec, grant?.label || "Feature", zone, grant?.source || null);
      }
      for (const econItem of (econ?.[zone] || [])) {
        if (expandActionIds(econItem.id).includes(cid)) {
          mergeModifiers(rec, econItem.modifiers);
        }
      }
    }
  };

  for (const upgrade of (econ?.bonusUpgrades || [])) ingestUpgrade(upgrade, "bonus");
  for (const upgrade of (econ?.reactionUpgrades || [])) ingestUpgrade(upgrade, "reaction");

  for (const effect of collectCharacterEffects(profile, session)) {
    if (effect?.type !== "actionGrant") continue;
    const rawEffectZone = String(effect.zone || "").trim().toLowerCase();
    const zone = isValidZone(rawEffectZone) ? rawEffectZone : "action";
    if ((zone === "bonus" || zone === "reaction") && !evaluateActionGrantRuntimeGate(effect, profile, session).met) {
      continue;
    }
    const rawIds = [
      effect.standardActionId,
      ...(Array.isArray(effect.standardActionIds) ? effect.standardActionIds : [])
    ].filter(Boolean);
    const cids = [...new Set(rawIds.flatMap(expandActionIds).filter(cid =>
      (zone === "bonus" || zone === "reaction") ? isWiredStandardActionId(cid) : Boolean(cid)
    ))];
    if (!cids.length) continue;

    const ruleRef = _resolveActionRuleSource(effect, profile, session);
    for (const cid of cids) {
      const meta = _STD_ACT_META[cid] || null;
      const baseDef = meta ? null : _baseActionDefById(cid);
      const rec = records.get(cid) || ensureRecord(cid, meta ? meta[0] : (baseDef?.name || cid), baseDef?.text || "", zone);
      addZone(rec, zone);
      addSource(rec, ruleRef.label, zone, ruleRef.source);
    }
  }

  return finalizeOutput();
}
/*
 Pass 5R.69g: Pure Statblock & Companion Combat Trait Surface Routing
 Zero runtime prose regex scraping, zero hardcoded trait/monster name checks.
 Driven strictly by structured effects[] primitives.
 ============================================================================ */
const _SB_TRAIT_ALWAYS_SURFACED_TYPES = new Set([
 "saveMod", "conditionalCheckMod", "skillAbilityOverride", "passiveMod", "proficiency",
 "defense", "damageReduction", "sense",
 "acFormula", "acBonus", "speed", "initiativeMod", "sizeMod", "biologyRule",
 "abilityBonus", "abilityFloor", "abilityCapRaise", "weightMultiplier", "attunementMod",
 "actionUpgrade", "innateActiveEffect", "grantPower", "pointPoolMod"
]);
const _SB_TRAIT_SURFACED_COMBAT_TRAITS = new Set([
 "oaDisadvantage", "incomingCritReduction", "regulatedRerollMaxDamage", "noIncomingAdvantage",
 "maxDexAC", "dexCap3", "ignoreHeavyArmorStr",
 "noSurprise", "fourArmed", "sixArmed", "extraHands",
 "removeUndersized", "tinyTerror", "pintsized", "undersized"
]);
function classifyStatblockTrait(trait, profile = null, session = null) {
 if (!trait || typeof trait !== "object") {
 return { placement: "special", actionGrant: null, activeEffs: [], surfacedBy: [] };
 }
 const rawEffs = Array.isArray(trait.effects) ? trait.effects.filter(e => e && e.type) : [];
 const activeEffs = [];
 for (const ef of rawEffs) {
 if (!evaluateEffectWhen(ef.when, profile, session, { statblock: profile?.statblock, statblockEntry: trait })) {
 continue;
 }
 activeEffs.push(ef);
 }
 const activeGrant = activeEffs.find(e => e.type === "actionGrant") || null;
 const declaredGrant = activeGrant || rawEffs.find(e => e.type === "actionGrant") || null;
 const grantZone = String(declaredGrant?.zone || "").toLowerCase();
 if (declaredGrant && (grantZone === "action" || grantZone === "bonus" || grantZone === "reaction")) {
 return { placement: grantZone, actionGrant: activeGrant || declaredGrant, activeEffs, surfacedBy: ["actionGrant:" + grantZone] };
 }
 const hasRecharge = Boolean(Number(declaredGrant?.rechargeMin || trait.rechargeMin) > 0);
 const hasOwnTurnTrig = Array.isArray(trait.turnTriggers) && trait.turnTriggers.length > 0;
 if (!rawEffs.length || hasRecharge || hasOwnTurnTrig) {
 return { placement: "special", actionGrant: activeGrant, activeEffs, surfacedBy: [] };
 }
 const hasZeroHp = rawEffs.some(e => e.type === "zeroHpStopper");
 const hasSavePill = rawEffs.some(e => e.type === "contextualNote" && e.surface === "saves" && Boolean(e.pillLabel));
 const hasDefensePill = rawEffs.some(e => e.type === "contextualNote" && e.surface === "defenses" && Boolean(e.pillLabel));
 const hasHiddenWeaponRider = rawEffs.some(e => e.type === "actionGrant" && e.weaponRider && e.weaponRider.hideInFreeAction !== false);
 const _isPassiveCritMod = e => e && e.type === "critMod" && (Number.isFinite(e.critMin) || (Number.isFinite(e.brutalDice) && e.brutalDice > 0));
 const hasAttackIntegratedRule = rawEffs.some(e =>
 (e.type === "weaponRule" && (Boolean(e.params?.synthesizesAction) || Boolean(e.params?.modifiesBaseAttack) || e.kind === "reloadMod" || e.kind === "modifiableWeaponry"))
 || _isPassiveCritMod(e)
 || (e.type === "combatTrait" && (e.kind === "pintsized" || e.kind === "undersized"))
 );
 const hasSurfacedBodyOrSpeed = rawEffs.some(e =>
 e.type === "speed"
 || (e.type === "combatTrait" && (e.kind === "fourArmed" || e.kind === "sixArmed" || e.kind === "extraHands"))
 );
 const surfacedBy = [];
 const allSurfaced = rawEffs.every(ef => {
 if (ef.type === "zeroHpStopper") { surfacedBy.push("defense:zeroHpStopper"); return true; }
 if (ef.type === "resourcePool") {
 if (hasZeroHp) { surfacedBy.push("resources:zeroHpStopper"); return true; }
 return false;
 }
 if (_SB_TRAIT_ALWAYS_SURFACED_TYPES.has(ef.type)) {
 surfacedBy.push(ef.type);
 return true;
 }
 if (ef.type === "weaponRule") {
 if (ef.params?.synthesizesAction || ef.params?.modifiesBaseAttack || ef.kind === "reloadMod" || ef.kind === "modifiableWeaponry") {
 surfacedBy.push("attacks:weaponRule");
 return true;
 }
 return false;
 }
 if (ef.type === "critMod") {
 if (_isPassiveCritMod(ef)) { surfacedBy.push("attacks:critMod"); return true; }
 return false;
 }
 if (ef.type === "actionGrant" && ef.weaponRider && ef.weaponRider.hideInFreeAction !== false) {
 surfacedBy.push("attacks:weaponRider");
 return true;
 }
 if (ef.type === "attackDamageMod" && hasHiddenWeaponRider) {
 surfacedBy.push("attacks:weaponRider");
 return true;
 }
 if (ef.type === "hpMod") {
 if (!(ef.turnTriggers && ef.turnTriggers.length) && !ef.healingMod && !ef.tempHPFormula) {
 surfacedBy.push("dashboard:hpMod");
 return true;
 }
 return false;
 }
 if (ef.type === "conditionImmunity") {
 if (ef.mode !== "advantage") { surfacedBy.push("defense:conditionImmunity"); return true; }
 return false;
 }
 if (ef.type === "conditionRule") {
 if (ef.mode === "immunity") { surfacedBy.push("defense:conditionRule"); return true; }
 if (hasHiddenWeaponRider && ef.mode === "inflict") { surfacedBy.push("attacks:weaponRider"); return true; }
 return false;
 }
 if (ef.type === "combatTrait") {
 if (_SB_TRAIT_SURFACED_COMBAT_TRAITS.has(ef.kind) || (ef.kind === "damageThreshold" && hasDefensePill) || (ef.kind === "evasion" && (hasSavePill || hasDefensePill))) { surfacedBy.push("defense:" + ef.kind); return true; }
 if (hasHiddenWeaponRider && ef.kind === "chargePounce") { surfacedBy.push("attacks:weaponRider"); return true; }
 return false;
 }
 if (ef.type === "passiveRetaliation") {
 if (hasDefensePill) { surfacedBy.push("defense:passiveRetaliation"); return true; }
 return false;
 }
 if (ef.type === "rerollRule") {
 if (ef.scope === "damage" || ef.scope === "attack") {
 surfacedBy.push("attacks:rerollRule");
 return true;
 }
 if (ef.pillLabel && (ef.scope === "save" || ef.scope === "skill" || ef.scope === "d20")) {
 surfacedBy.push("situational:rerollRule");
 return true;
 }
 return false;
 }
 if (ef.type === "contextualNote") {
 if (ef.surface === "saves") { surfacedBy.push("saves:contextualNote"); return true; }
 if (ef.surface === "skills" && Boolean(ef.pillLabel)) { surfacedBy.push("skills:contextualNote"); return true; }
 if (ef.surface === "rests") { surfacedBy.push("rests:contextualNote"); return true; }
 if (ef.surface === "defenses" && (Boolean(ef.pillLabel) || hasSavePill)) {
 surfacedBy.push("defense:contextualNote");
 return true;
 }
 if (ef.surface === "attacks" && hasAttackIntegratedRule) {
 surfacedBy.push("attacks:contextualNote");
 return true;
 }
 if (ef.surface === "combat.special" && hasSurfacedBodyOrSpeed) {
 surfacedBy.push("body:contextualNote");
 return true;
 }
 return false;
 }
 return false;
 });
 if (allSurfaced) {
 return { placement: "suppressed", actionGrant: null, activeEffs, surfacedBy };
 }
 return { placement: "special", actionGrant: activeGrant, activeEffs, surfacedBy: [] };
}
function formatStatblockTraitSummary(trait, profile = null, session = null) {
 if (!trait || typeof trait !== "object") return "";
 const interp = (s, eff) => {
 const str = String(s || "").trim();
 if (!str) return "";
 return _interp(str, profile, session, eff ? _effectInterpOpts(eff) : null);
 };
 const effs = Array.isArray(trait.effects) ? trait.effects.filter(e => e && e.type) : [];
 const ag = effs.find(e => e.type === "actionGrant" && e.summary);
 if (ag) return interp(ag.summary, ag);
 const cn = effs.find(e => e.type === "contextualNote" && e.text);
 if (cn) return interp(cn.text, cn);
 const hp = effs.find(e => e.type === "hpMod" && (e.healingMod || e.note));
 if (hp) return interp(hp.healingMod || hp.note, hp);
 const ct = effs.find(e => e.type === "combatTrait" && e.note);
 if (ct) return interp(ct.note, ct);
 const rr = effs.find(e => e.type === "rerollRule" && (e.note || e.pillLabel));
 if (rr) return interp(rr.note || rr.pillLabel, rr);
 const clean = String(trait.text || "").replace(/\*+/g, "").trim();
 if (clean.length <= 160) return clean;
 const cut = clean.slice(0, 157);
 const lastSpace = cut.lastIndexOf(" ");
 return (lastSpace > 100 ? cut.slice(0, lastSpace) : cut) + "…";
}
/* ---------- Declarative Effect-End Lifecycle Engine (Pass 8.F11a) ---------- */
const ON_END_FIRING_REASONS = new Set(["end", "concentrationBreak", "expired"]);
const ON_END_SUPPRESSED_REASONS = new Set(["prune", "rest", "replaced"]);
function _cloneOnEndData(val) {
 if (val === null || val === undefined || typeof val !== "object") return val;
 if (typeof structuredClone === "function") {
 try { return structuredClone(val); } catch {}
 }
 try { return JSON.parse(JSON.stringify(val)); } catch { return val; }
}
function _findOnEndInEffectsArray(arr, normName) {
 if (!Array.isArray(arr) || !normName) return null;
 for (const ef of arr) {
 if (!ef || (ef.type !== "actionGrant" && ef.type !== "combatTrait")) continue;
 const te = ef.type === "actionGrant" ? ef.toggleEffect : null;
 const spec = (te?.onEnd && typeof te.onEnd === "object")
 ? te.onEnd
 : ((ef.onEnd && typeof ef.onEnd === "object") ? ef.onEnd : null);
 if (!spec) continue;
 const names = [];
 if (te?.name) names.push(te.name);
 if (Array.isArray(te?.aliases)) names.push(...te.aliases);
 if (ef.name) names.push(ef.name);
 if (spec.effectName) names.push(spec.effectName);
 if (Array.isArray(spec.aliases)) names.push(...spec.aliases);
 if (names.some(n => normalizeName(n) === normName)) {
 return { onEnd: spec, source: ef.source || null };
 }
 }
 return null;
}
function resolveEffectOnEndSpec(profile, session, endedEntry) {
 if (!endedEntry) return null;
 const entryObj = typeof endedEntry === "string" ? { name: endedEntry } : endedEntry;
 if (!entryObj || typeof entryObj !== "object") return null;
 if (entryObj.fromOnEnd && !(entryObj.onEnd && typeof entryObj.onEnd === "object")) return null;
 const effName = String(entryObj.name || entryObj.source?.name || "").trim();
 const normEff = normalizeName(effName);
 const srcObj = entryObj.source && typeof entryObj.source === "object" ? entryObj.source : null;
 const srcKind = String(srcObj?.kind || "").trim();
 const srcName = String(srcObj?.name || "").trim();
 const castLevel = Number.isFinite(Number(entryObj.castLevel)) ? Number(entryObj.castLevel) : null;
 const choice = String(entryObj.choice || "").trim();
 let matchedPower = null;
 if (!srcKind || srcKind === "power" || srcKind === "activePower") {
 matchedPower = powerRule(srcName || effName) || (effName && srcName ? powerRule(effName) : null) || null;
 }
 if (entryObj.onEnd && typeof entryObj.onEnd === "object") {
 return {
 onEnd: entryObj.onEnd,
 source: srcObj || (matchedPower ? { kind: "power", name: matchedPower.name } : { kind: "custom", name: effName }),
 power: matchedPower,
 effectName: effName || matchedPower?.name || srcName,
 castLevel: castLevel !== null ? castLevel : (matchedPower?.level ?? null),
 choice
 };
 }
 if (matchedPower && matchedPower.onEnd && typeof matchedPower.onEnd === "object") {
 return {
 onEnd: matchedPower.onEnd,
 source: srcObj || { kind: "power", name: matchedPower.name },
 power: matchedPower,
 effectName: effName || matchedPower.name,
 castLevel: castLevel !== null ? castLevel : (matchedPower.level ?? null),
 choice
 };
 }
 if (profile && typeof profile === "object" && normEff) {
 const all = collectCharacterEffects(profile, session || null);
 const hit = _findOnEndInEffectsArray(all, normEff);
 if (hit) {
 return {
 onEnd: hit.onEnd,
 source: srcObj || hit.source || { kind: "custom", name: effName },
 power: null,
 effectName: effName,
 castLevel,
 choice
 };
 }
 }
 if (normEff && srcKind && srcName) {
 let rec = null;
 if (srcKind === "archetype" || srcKind === "archetypeFeature") rec = archetypeRecord(srcName);
 else if (srcKind === "classOption") rec = classOptionRule(srcName);
 else if (srcKind === "feat") rec = featRule(srcName);
 else if (srcKind === "maneuver") rec = maneuverRule(srcName);
 else if (srcKind === "species" || srcKind === "speciesTrait") rec = speciesRecord(srcName);
 if (rec) {
 const pools = [rec.effects];
 if (Array.isArray(rec.features)) for (const f of rec.features) if (Array.isArray(f?.effects)) pools.push(f.effects);
 if (Array.isArray(rec.traits)) for (const t of rec.traits) if (Array.isArray(t?.effects)) pools.push(t.effects);
 for (const pool of pools) {
 const hit = _findOnEndInEffectsArray(pool, normEff);
 if (hit) {
 return {
 onEnd: hit.onEnd,
 source: srcObj || hit.source || { kind: srcKind, name: srcName },
 power: null,
 effectName: effName,
 castLevel,
 choice
 };
 }
 }
 }
 }
 return null;
}
function applyEffectOnEndTriggers(profile, session, endedEntry, opts = {}) {
 const reason = String(opts?.reason || "end").trim() || "end";
 const fallbackName = typeof endedEntry === "string"
 ? endedEntry.trim()
 : String(endedEntry?.name || endedEntry?.source?.name || "").trim();
 const emptyResult = (skipped) => ({
 triggered: false,
 reason,
 skipped,
 sourceName: fallbackName,
 appliedEffects: [],
 exhaustionDelta: 0,
 savePrompts: [],
 zeroHpTriggered: false,
 zeroHpMode: "",
 notes: [],
 summary: ""
 });
 if (!session || typeof session !== "object" || !endedEntry) return emptyResult("missing-args");
 const resolved = resolveEffectOnEndSpec(profile || null, session, endedEntry);
 if (!resolved || !resolved.onEnd || typeof resolved.onEnd !== "object") {
 return emptyResult("no-onEnd");
 }
 const spec = resolved.onEnd;
 if (reason === "prune" || reason === "rest") {
 return emptyResult("reason-suppressed");
 }
 if (reason === "replaced") {
 if (spec.fireOnReplace !== true) return emptyResult("reason-suppressed");
 } else if (!ON_END_FIRING_REASONS.has(reason)) {
 return emptyResult("reason-suppressed");
 }
 const interpOpts = {
 ...(resolved.power ? { power: resolved.power, alignment: resolved.power.alignment || "" } : {}),
 ...(resolved.choice ? { choice: resolved.choice } : {}),
 ...(Number.isFinite(resolved.castLevel) ? { castLevel: resolved.castLevel } : {})
 };
 const interp = (txt) => {
 const raw = String(txt || "").trim();
 if (!raw) return "";
 return interpolateRuleTokens(raw, profile || null, session, interpOpts);
 };
 const appliedEffects = [];
 const savePrompts = [];
 const notes = [];
 let appliedExhDelta = 0;
 let zeroHpTriggered = false;
 let zeroHpMode = "";
 const applyList = Array.isArray(spec.applyEffect)
 ? spec.applyEffect
 : (spec.applyEffect && typeof spec.applyEffect === "object" ? [spec.applyEffect] : []);
 if (applyList.length) {
 if (!Array.isArray(session.effects)) session.effects = [];
 for (const ae of applyList) {
 if (!ae || typeof ae !== "object" || !ae.name) continue;
 const aeName = String(ae.name).trim();
 const aeKey = normalizeName(aeName);
 const aeNote = interp(ae.note || "");
 const aeDur = ae.durationSpec && typeof ae.durationSpec === "object" ? _cloneOnEndData(ae.durationSpec) : null;
 const aeEffs = Array.isArray(ae.effects) && ae.effects.length ? _cloneOnEndData(ae.effects) : null;
 const aeSrc = (ae.source && typeof ae.source === "object")
 ? _cloneOnEndData(ae.source)
 : (resolved.source ? _cloneOnEndData(resolved.source) : { kind: "custom", name: resolved.effectName });
 const remRounds = (typeof opts.computeRemainingRounds === "function" && aeDur)
 ? opts.computeRemainingRounds(aeDur)
 : (Number.isFinite(Number(ae.remainingRounds)) ? Number(ae.remainingRounds) : null);
 const extra = {
 id: newID(),
 note: aeNote,
 persistent: Boolean(ae.persistent),
 fromOnEnd: true,
 onEndSource: resolved.effectName,
 source: aeSrc,
 ...(aeDur ? { durationSpec: aeDur } : {}),
 ...(remRounds !== null ? { remainingRounds: remRounds } : {}),
 ...(aeEffs ? { effects: aeEffs, inlineEffects: true } : {}),
 ...(ae.blocksActions ? { blocksActions: true } : {}),
 ...(ae.isCondition ? { isCondition: true } : {}),
 ...(opts.casterCombatantId ? { casterCombatantId: opts.casterCombatantId } : {})
 };
 const newEntry = conditionEntry(aeName, Number(ae.value) || 1, Boolean(ae.context), extra);
 session.effects = session.effects.filter(ef => !(ef && ef.fromOnEnd && normalizeName(ef.name) === aeKey));
 session.effects.push(newEntry);
 appliedEffects.push(newEntry);
 notes.push(aeNote ? (aeName + ": " + aeNote) : (aeName + " applied"));
 }
 }
 if (Number.isFinite(Number(spec.exhaustionDelta)) && Number(spec.exhaustionDelta) !== 0) {
 const delta = Math.trunc(Number(spec.exhaustionDelta));
 const prevExh = Math.max(0, Math.min(6, Math.trunc(Number(session.exhaustion) || 0)));
 const nextExh = Math.max(0, Math.min(6, prevExh + delta));
 if (typeof setActorExhaustion === "function") {
 setActorExhaustion(session, nextExh);
 } else {
 session.exhaustion = nextExh;
 }
 appliedExhDelta = nextExh - prevExh;
 if (appliedExhDelta !== 0) {
 notes.push("Exhaustion " + prevExh + " → " + nextExh);
 }
 }
 const spList = Array.isArray(spec.savePrompt)
 ? spec.savePrompt
 : (spec.savePrompt && typeof spec.savePrompt === "object" ? [spec.savePrompt] : []);
 for (const sp of spList) {
 if (!sp || typeof sp !== "object") continue;
 if (sp.onlyIfExhausted && !(Number(session.exhaustion) > 0)) continue;
 const ability = String(sp.ability || "").trim();
 const dcRaw = Number.isFinite(Number(sp.dc))
 ? Number(sp.dc)
 : (sp.dcFormula ? interp(sp.dcFormula) : null);
 const dcNum = Number.isFinite(Number(dcRaw)) ? Number(dcRaw) : null;
 const spNote = interp(sp.note || "");
 const spEntry = {
 ability,
 dc: dcNum !== null ? dcNum : (dcRaw || null),
 ...(sp.dcFormula ? { dcFormula: sp.dcFormula } : {}),
 ...(sp.onlyIfExhausted ? { onlyIfExhausted: true } : {}),
 ...(Number.isFinite(Number(sp.onFailExhaustionDelta)) ? { onFailExhaustionDelta: Math.trunc(Number(sp.onFailExhaustionDelta)) } : {}),
 ...(sp.onFailDamage ? { onFailDamage: interp(sp.onFailDamage) } : {}),
 note: spNote
 };
 savePrompts.push(spEntry);
 const dcLabel = spEntry.dc ? ("DC " + spEntry.dc + " ") : "";
 const saveHead = (dcLabel + (ability ? (ability + " save") : "Saving throw")).trim();
 notes.push(spNote ? (saveHead + ": " + spNote) : saveHead);
 }
 if (spec.zeroHpCheck && typeof spec.zeroHpCheck === "object") {
 const curHp = Number.isFinite(Number(opts.currentHp))
 ? Number(opts.currentHp)
 : (session.hp !== undefined && session.hp !== null && Number.isFinite(Number(session.hp)) ? Number(session.hp) : null);
 if (curHp !== null && curHp <= 0) {
 const deathFails = Number(session.death?.failures ?? session.deathSaves?.failures) || 0;
 const reqFails = Boolean(spec.zeroHpCheck.requireFailedDeathSaves);
 zeroHpTriggered = true;
 if (reqFails && deathFails < 3) {
 zeroHpMode = "unconscious";
 const uNote = interp(spec.zeroHpCheck.unconsciousNote || "") || "At 0 HP when effect ended — fall unconscious";
 notes.push(uNote);
 } else {
 zeroHpMode = String(spec.zeroHpCheck.mode || "instantDeath").trim() || "instantDeath";
 if (zeroHpMode === "instantDeath") {
 const prevDeathSucc = Number(session.death?.successes ?? session.deathSaves?.successes) || 0;
 session.death = { successes: prevDeathSucc, failures: 3 };
 if (session.deathSaves && typeof session.deathSaves === "object") {
 session.deathSaves = { successes: Number(session.deathSaves.successes) || 0, failures: 3 };
 }
 }
 const zNote = interp(spec.zeroHpCheck.note || "") ||
 (zeroHpMode === "instantDeath" ? "At 0 HP when effect ended — instant death" : "At 0 HP when effect ended");
 notes.push(zNote);
 }
 }
 }
 if (spec.note) {
 const interpNote = interp(spec.note);
 if (interpNote && !notes.includes(interpNote)) {
 notes.push(interpNote);
 }
 }
 const triggered = Boolean(appliedEffects.length || appliedExhDelta !== 0 || savePrompts.length || zeroHpTriggered || notes.length);
 return {
 triggered,
 reason,
 skipped: triggered ? "" : "no-op",
 sourceName: resolved.effectName,
 appliedEffects,
 exhaustionDelta: appliedExhDelta,
 savePrompts,
 zeroHpTriggered,
 zeroHpMode,
 notes,
 summary: notes.join(" · ")
 };
}
const OBJECT_INTERACTION_KINDS = Object.freeze(["freeInteraction", "multiDrawStow", "reloadCost", "donDoffCost", "activateCost", "interactionTrigger"]);
const OBJECT_INTERACTION_OPERATIONS = Object.freeze(["draw", "stow", "drawOrStow", "regrip", "interlockingToggle", "switchMode", "modalSwitch", "reload", "donOrDoff", "activate", "drop", "any"]);
const _OI_COST_LABELS = Object.freeze({
 free: "Free", objectInteraction: "1 Free Object Interaction", actionOrBonus: "Action / Bonus",
 reaction: "Reaction", bonus: "Bonus Action", action: "Action",
 reactionOrObjectInteraction: "Reaction / Object Interaction", outOfCombat: "Out of Combat"
});
const _oiLow = v => String(v || "").trim().toLowerCase();
const _oiCostLabel = k => _OI_COST_LABELS[k] || "1 Free Object Interaction";
const _oiRuleKey = e => [String(e?._source?.name || e?.source?.name || e?.sourceName || "rule").trim(), String(e?.kind || "").trim(), String(e?.operation || "any").trim(), String(e?.resourceId || "").trim()].filter(Boolean).join(":").toLowerCase();
const _oiRuleSrc = r => r.source || (r.sourceName ? { name: r.sourceName } : null);
function _oiWeaponCategory(rule) {
 const c = _oiLow(rule?.classification);
 return c.includes("blaster") ? "blaster" : (c.includes("lightweapon") ? "lightweapon" : (c.includes("vibroweapon") ? "vibroweapon" : ""));
}
function _oiItemKind(rule, entry) {
 if (entry?.itemKind) return _oiLow(entry.itemKind);
 const g = equipmentGroup(rule);
 if (g === "weapon" || g === "armor" || g === "shield" || g === "focus") return g;
 const c = _oiLow(rule?.category || entry?.category);
 if (c.includes("consumable") || c.includes("medical") || rule?.effects?.some(ef => ef?.type === "consumableRule")) return "consumable";
 return c ? "gadget" : "";
}
function _oiIsAmmo(rule, entry) {
 const c = _oiLow(rule?.category || entry?.category), cl = _oiLow(rule?.classification);
 return c.includes("ammunition") || cl.includes("ammunition") || Boolean(rule?.effects?.some(ef => ef?.type === "weaponRule" && (ef.kind === "standardAmmo" || ef.kind === "specializedAmmo" || ef.kind === "areaAmmo")));
}
function _oiOpMatch(ruleOp, targetOp) {
 const r = String(ruleOp || "any").trim(), t = String(targetOp || "").trim();
 return !r || r === "any" || r === t || (r === "drawOrStow" && (t === "draw" || t === "stow"));
}
function _oiItemMatchesFilter(f, ctx) {
 if (!f || typeof f !== "object") return true;
 if (f.itemKind && f.itemKind !== "any" && _oiLow(f.itemKind) !== _oiLow(ctx.itemKind)) return false;
 if (f.weaponCategory && _oiLow(f.weaponCategory) !== _oiLow(ctx.weaponCategory)) return false;
 if (f.weaponGroup && _oiLow(f.weaponGroup) !== _oiLow(ctx.weaponGroup)) return false;
 if (Array.isArray(f.weaponProperties) && f.weaponProperties.length && (!ctx.propKeys || !f.weaponProperties.every(p => ctx.propKeys.has(_oiLow(p))))) return false;
 if (f.oneHanded === true && (ctx.itemKind !== "weapon" || !ctx.oneHanded)) return false;
 if (f.oneHanded === false && (ctx.itemKind !== "weapon" || ctx.oneHanded)) return false;
 if (Number.isFinite(Number(f.maxWeightLb)) && (!Number.isFinite(ctx.weightLb) || ctx.weightLb > Number(f.maxWeightLb))) return false;
 if (f.ammoOnly === true && !ctx.isAmmo) return false;
 return true;
}
function resolveObjectInteractionRules(profile, session = null) {
 if (!profile || typeof profile !== "object") return [];
 const sess = session && typeof session === "object" ? session : {};
 const out = [];
 for (const e of collectCharacterEffects(profile, sess)) {
 if (!e || e.type !== "objectInteractionRule" || !OBJECT_INTERACTION_KINDS.includes(e.kind)) continue;
 const src = e._source || e.source || (e.sourceName ? { name: e.sourceName } : null);
 out.push({
 type: "objectInteractionRule",
 key: _oiRuleKey(e),
 kind: e.kind,
 operation: OBJECT_INTERACTION_OPERATIONS.includes(e.operation) ? e.operation : "any",
 itemFilter: e.itemFilter && typeof e.itemFilter === "object" ? Object.assign({}, e.itemFilter) : null,
 costOverride: typeof e.costOverride === "string" ? e.costOverride.trim() : "",
 freeIfAlready: Boolean(e.freeIfAlready),
 requiresFreeHand: Boolean(e.requiresFreeHand),
 noFreeHandToReload: Boolean(e.noFreeHandToReload),
 count: Number.isFinite(Number(e.count)) ? Math.max(1, Math.trunc(Number(e.count))) : 1,
 cadence: typeof e.cadence === "string" && e.cadence.trim() ? e.cadence.trim() : "unlimited",
 resourceId: typeof e.resourceId === "string" ? e.resourceId.trim() : "",
 triggerActionName: typeof e.triggerActionName === "string" ? e.triggerActionName.trim() : "",
 note: typeof e.note === "string" && e.note ? _interp(e.note, profile, sess, _effectInterpOpts(e)) : "",
 source: src,
 sourceName: String(src?.name || e.sourceName || "").trim()
 });
 }
 return out;
}
function resolveObjectInteractions(profile, session = null, turnEconomy = null) {
 if (!profile || typeof profile !== "object") {
 return { rules: [], oiUsed: false, freeRulesRemaining: 0, canDrawTwo: false, noFreeHandToReload: false, handCapacity: 2, rawHandCapacity: 2, handsUsed: 0, handsFree: 2, handLimitsBypassed: false, handCapacityOverridden: false, handCapacityOverride: null, sections: { equipped: [], carried: [], features: [] }, totalCount: 0 };
 }
 const sess = session && typeof session === "object" ? session : {};
 const rules = resolveObjectInteractionRules(profile, sess);
 const activeTe = (turnEconomy && typeof turnEconomy === "object")
  ? turnEconomy
  : (sess?.playerCombat?.active && sess.playerCombat.turnEconomy && typeof sess.playerCombat.turnEconomy === "object" ? sess.playerCombat.turnEconomy : null);
 const oiUsed = activeTe ? Boolean(activeTe.objectInteractionUsed) : false;
 const freeUsed = (activeTe && activeTe.freeObjectInteractionsUsed && typeof activeTe.freeObjectInteractionsUsed === "object") ? activeTe.freeObjectInteractionsUsed : {};
 const canDrawTwo = rules.some(r => r.kind === "multiDrawStow" && r.count >= 2);
 const noFreeHandToReload = rules.some(r => r.noFreeHandToReload);
 const hasFreeUse = r => r.cadence !== "oncePerTurn" || (Number(freeUsed[r.key]) || 0) < 1;
 const freeRulesRemaining = rules.filter(r => (r.kind === "freeInteraction" || (r.kind === "reloadCost" && r.costOverride === "free")) && hasFreeUse(r)).length;
 const hi = resolveHandCapacity(profile, sess);
 const handCap = hi.capacity, rawHandCap = hi.rawCapacity, handLimitsBypassed = hi.bypassed, handCapacityOverridden = hi.overridden, handCapacityOverride = hi.overrideValue;
 const handsUsed = actorHandsUsed(profile, sess);
 const handsFree = Math.max(0, handCap - handsUsed);
 const resolveCost = (op, ctx, defCost = "objectInteraction") => {
 if (op === "drop") return { costKind: "free", costLabel: "Free", ruleKey: "", grantedBy: null, note: "Drop held weapon (no action)." };
 const freeM = rules.find(r => r.kind === "freeInteraction" && _oiOpMatch(r.operation, op) && _oiItemMatchesFilter(r.itemFilter, ctx) && hasFreeUse(r));
 if (freeM) return { costKind: "free", costLabel: freeM.cadence === "oncePerTurn" ? "Free (1/turn)" : "Free", ruleKey: freeM.key, grantedBy: _oiRuleSrc(freeM), note: freeM.note };
 if (op === "reload") {
 const rRules = rules.filter(r => r.kind === "reloadCost" && _oiOpMatch(r.operation, "reload") && _oiItemMatchesFilter(r.itemFilter, ctx));
 const freeReload = rRules.find(r => r.costOverride === "free" && hasFreeUse(r));
 const oiR = rRules.filter(r => r.costOverride === "reactionOrObjectInteraction" || r.costOverride === "objectInteraction");
 const freeIf = rRules.find(r => r.freeIfAlready && hasFreeUse(r));
 const reqFreeHand = !rules.some(r => r.noFreeHandToReload && _oiItemMatchesFilter(r.itemFilter, ctx));
 if (freeReload) {
 return { costKind: "free", costLabel: freeReload.cadence === "oncePerTurn" ? "Free (1/turn)" : "Free", altCostKind: "", ruleKey: freeReload.key, grantedBy: _oiRuleSrc(freeReload), note: freeReload.note, requiresFreeHand: reqFreeHand, oiReloadEligible: true };
 }
 if (freeIf && oiR.length >= 2) {
 return { costKind: "free", costLabel: "Free (1/turn)", ruleKey: freeIf.key, grantedBy: _oiRuleSrc(freeIf), note: freeIf.note, requiresFreeHand: reqFreeHand, oiReloadEligible: true };
 }
 if (oiR.length >= 1) {
 const p = oiR[0];
 const ck = oiUsed ? "actionOrBonus" : "objectInteraction";
 return { costKind: ck, costLabel: _oiCostLabel(ck), altCostKind: oiR.some(r => r.costOverride === "reactionOrObjectInteraction") ? "reaction" : "", ruleKey: p.key, grantedBy: _oiRuleSrc(p), note: p.note, requiresFreeHand: reqFreeHand, oiReloadEligible: true };
 }
 return { costKind: "actionOrBonus", costLabel: _oiCostLabel("actionOrBonus"), ruleKey: "", grantedBy: null, note: "", requiresFreeHand: reqFreeHand, oiReloadEligible: false };
 }
 if (op === "donOrDoff" || op === "activate") {
 const k = op === "donOrDoff" ? "donDoffCost" : "activateCost";
 const m = rules.find(r => r.kind === k && _oiOpMatch(r.operation, op) && _oiItemMatchesFilter(r.itemFilter, ctx) && r.costOverride);
 if (m) {
 const ck = m.costOverride === "objectInteraction" && oiUsed ? "actionOrBonus" : m.costOverride;
 return { costKind: ck, costLabel: _oiCostLabel(ck), ruleKey: m.key, grantedBy: _oiRuleSrc(m), note: m.note };
 }
 }
 const ck = defCost === "objectInteraction" && oiUsed ? "actionOrBonus" : defCost;
 return { costKind: ck, costLabel: _oiCostLabel(ck), ruleKey: "", grantedBy: null, note: "" };
 };
 const eqList = Array.isArray(sess.equipped) ? sess.equipped : [];
 const equippedRows = [], carriedRows = [];
 for (let idx = 0; idx < eqList.length; idx++) {
 const it = eqList[idx];
 if (!it || typeof it !== "object" || !it.name) continue;
 const baseRule = itemRule(it.name, it);
 const activeWep = activeWeaponRule(it);
 const rule = activeWep?.rule || baseRule || null;
 const itemKind = _oiItemKind(rule, it);
 const propsArr = Array.isArray(rule?.properties) ? rule.properties : [];
 const propProf = weaponPropertyProfile(propsArr);
 const propKeys = new Set(propsArr.map(rawP => {
 const p = parsePropertySpec(rawP);
 return _oiLow(p?.key || p?.name || rawP);
 }).filter(Boolean));
 const handsPerUnit = itemHandsPerUnit(it, profile, sess);
 const shieldTier = itemKind === "shield" ? shieldTierOf(rule) : "";
 const shieldDef = shieldTier === "Light" ? "reaction" : (shieldTier === "Heavy" ? "action" : "bonus");
 const itemCtx = {
 name: it.name,
 modalModeName: activeWep?.modalModeName || "",
 itemKind,
 weaponCategory: itemKind === "weapon" ? _oiWeaponCategory(rule) : "",
 weaponGroup: itemKind === "weapon" ? _oiLow(weaponClassOf(activeWep?.modalModeName || it.name)) : "",
 propKeys,
 oneHanded: itemKind === "weapon" && !propProf.twoHanded && !propProf.doubleProp && handsPerUnit <= 1,
 weightLb: Number.isFinite(Number(rule?.weight ?? it.weight)) ? Number(rule?.weight ?? it.weight) : NaN,
 isAmmo: _oiIsAmmo(rule, it),
 shieldTier
 };
 const totalQty = itemStackQuantity(it);
 const eqQty = itemEquippedQty(it);
 const isEquipped = Boolean(it.equipped && eqQty > 0);
 const canHold1H = Boolean(itemKind === "weapon" && canWeaponHoldOneHand(it, profile, sess));
 const isHolding1H = Boolean(canHold1H && it.holdingOneHand === true);
 const baseRow = { entryIndex: idx, entryId: it.id || null, name: it.name, itemKind, shieldTier, handsPerUnit, equippedQty: eqQty, quantity: totalQty, holdingOneHand: isHolding1H };
 if (isEquipped) {
 const actions = [];
 if (itemKind === "weapon") {
 actions.push(Object.assign({ operation: "stow", label: "Stow" }, resolveCost("stow", itemCtx)));
 actions.push(Object.assign({ operation: "drop", label: "Drop" }, resolveCost("drop", itemCtx, "free")));
 if (propProf.switchSpec) actions.push(Object.assign({ operation: "switchMode", label: "Switch Mode", currentMode: it.switchMode || "" }, resolveCost("switchMode", itemCtx)));
 if (propProf.modalModes?.length) actions.push(Object.assign({ operation: "modalSwitch", label: "Modal Switch", modes: propProf.modalModes.slice(), currentMode: it.modalMode || "" }, resolveCost("modalSwitch", itemCtx)));
 if (propProf.interlocking) actions.push(Object.assign({ operation: "interlockingToggle", label: (it.detached || it.interlockingDetached) ? "Reattach" : "Detach" }, resolveCost("interlockingToggle", itemCtx)));
 if (canHold1H) {
 if (isHolding1H) actions.push(Object.assign({ operation: "regrip", subOperation: "gripTwoHands", targetHoldingOneHand: false, label: "Grip with 2 hands", handsNeeded: 1, canFitInHands: handLimitsBypassed || handsFree >= 1 }, resolveCost("regrip", itemCtx)));
 else actions.push(Object.assign({ operation: "regrip", subOperation: "holdOneHand", targetHoldingOneHand: true, label: "Hold in 1 hand", handsNeeded: 0, canFitInHands: true }, resolveCost("regrip", itemCtx)));
 } else if (propProf.versatile || propProf.doubleProp) {
 actions.push(Object.assign({ operation: "regrip", label: "Regrip (1H ↔ 2H)" }, resolveCost("regrip", itemCtx)));
 }
 const reloadCap = Number(propProf.reload) || 0;
 if (reloadCap > 0) {
 const loaded = it.loaded !== undefined && it.loaded !== null && Number.isFinite(Number(it.loaded)) ? Math.max(0, Math.trunc(Number(it.loaded))) : (weaponLoadedShots(it, reloadCap, activeWep?.modalModeName || ""));
 if (loaded < reloadCap) actions.push(Object.assign({ operation: "reload", label: "Reload", loaded, reloadCap }, resolveCost("reload", itemCtx, "actionOrBonus")));
 }
 } else if (itemKind === "shield") {
 actions.push(Object.assign({ operation: "donOrDoff", subOperation: "doff", label: "Doff Shield" }, resolveCost("donOrDoff", itemCtx, shieldDef)));
 } else if (itemKind === "focus") {
 actions.push(Object.assign({ operation: "stow", label: "Unequip Focus" }, resolveCost("stow", itemCtx)));
 } else if (itemKind === "armor") {
 const ac = resolveCost("donOrDoff", itemCtx, "outOfCombat");
 if (ac.costKind !== "outOfCombat") actions.push(Object.assign({ operation: "donOrDoff", subOperation: "doff", label: "Doff Armor" }, ac));
 }
 if (actions.length) equippedRows.push(Object.assign({}, baseRow, { actions }));
 }
 if (!isEquipped || eqQty < totalQty) {
 const actions = [];
 if (itemKind === "weapon") {
 actions.push(Object.assign({ operation: "draw", label: "Draw", handsNeeded: handsPerUnit, canFitInHands: handLimitsBypassed || handsPerUnit <= handsFree }, resolveCost("draw", itemCtx)));
 } else if (itemKind === "shield") {
 const shHands = shieldOccupiesHand(rule) ? 1 : 0;
 actions.push(Object.assign({ operation: "donOrDoff", subOperation: "don", label: "Don Shield", handsNeeded: shHands, canFitInHands: handLimitsBypassed || shHands <= handsFree }, resolveCost("donOrDoff", itemCtx, shieldDef)));
 } else if (itemKind === "focus") {
 actions.push(Object.assign({ operation: "draw", label: "Equip Focus", handsNeeded: handsPerUnit, canFitInHands: handLimitsBypassed || handsPerUnit <= handsFree }, resolveCost("draw", itemCtx)));
 } else if (itemKind === "armor") {
 const ac = resolveCost("donOrDoff", itemCtx, "outOfCombat");
 if (ac.costKind !== "outOfCombat") actions.push(Object.assign({ operation: "donOrDoff", subOperation: "don", label: "Don Armor" }, ac));
 }
 if (actions.length) carriedRows.push(Object.assign({}, baseRow, { actions }));
 }
 }
 const featureRows = [];
 const resById = new Map(((profile.scores) ? characterResources(profile, sess) : []).map(r => [r.id, r]));
 const spentMap = sess.spent && typeof sess.spent === "object" ? sess.spent : {};
 for (const r of rules) {
 if (r.kind === "interactionTrigger") {
 const pool = r.resourceId ? resById.get(r.resourceId) : null;
 const maxUses = pool ? (Number(pool.max) || 0) : null;
 const remainingUses = maxUses !== null ? Math.max(0, maxUses - Math.max(0, Number(spentMap[pool.id]) || 0)) : null;
 featureRows.push({ ruleKey: r.key, kind: r.kind, operation: r.operation, name: r.triggerActionName || r.sourceName || "Interaction Trigger", sourceName: r.sourceName, source: r.source, resourceId: r.resourceId, remainingUses, maxUses, costKind: "free", costLabel: "Trigger", note: r.note });
 } else if (r.kind === "activateCost" && r.operation === "activate") {
 const ck = r.costOverride === "objectInteraction" && oiUsed ? "actionOrBonus" : (r.costOverride || (oiUsed ? "actionOrBonus" : "objectInteraction"));
 featureRows.push({ ruleKey: r.key, kind: r.kind, operation: r.operation, name: r.sourceName || "Activate Gear", sourceName: r.sourceName, source: r.source, resourceId: r.resourceId, remainingUses: null, maxUses: null, costKind: ck, costLabel: _oiCostLabel(ck), note: r.note });
 }
 }
 return {
 rules, oiUsed, freeRulesRemaining, canDrawTwo, noFreeHandToReload,
 handCapacity: handCap, rawHandCapacity: rawHandCap, handsUsed, handsFree,
 handLimitsBypassed, handCapacityOverridden, handCapacityOverride,
 sections: { equipped: equippedRows, carried: carriedRows, features: featureRows },
 totalCount: equippedRows.length + carriedRows.length + featureRows.length
 };
}
/* ── Pass M7p.39x2a (Audited v1741): Cunning Action Collector & Hide Attempt Profile ── */
function _slugifyRuleId(text) {
 return normalizeName(text || "").replace(/\s+/g, "_");
}
function _buildResourceLookup(profile, session) {
 const list = (profile?.scores)
 ? characterResources(profile, session)
 : [];
 return new Map(list.map(r => [r.id, r]));
}
function _resolveLinkedResourceInfo(resourceMap, resourceId) {
 const res = resourceId ? resourceMap.get(resourceId) : null;
 return {
 remaining: res ? (+res.value || 0) : null,
 max: res ? (+res.max || 0) : null,
 linkedRes: res || null
 };
}
function _cloneSource(source, fallbackName) {
 return source ? { ...source } : { kind: "feature", name: fallbackName || "Feature", detail: "" };
}
function _formatSignedInt(num) {
 const v = Math.trunc(+num || 0);
 return v < 0 ? "−" + Math.abs(v) : "+" + v;
}
function _formatEquationTerms(values, total) {
 const parts = [];
 for (const raw of values) {
 const v = Math.trunc(+raw || 0);
 if (parts.length === 0) {
 parts.push(_formatSignedInt(v));
 } else if (v !== 0) {
 parts.push((v < 0 ? " − " : " + ") + Math.abs(v));
 }
 }
 if (parts.length === 0) parts.push("+0");
 return parts.join("") + " = " + _formatSignedInt(total);
}
function resolveCunningActionOptions(profile, session = null, opts = null) {
 if (!profile || typeof profile !== "object") {
 return { containers: [], options: [], triggers: [], hasMultiOption: false };
 }
 const sess = (session && typeof session === "object") ? session : {};
 const filterGroup = String(opts?.containerGroupId || "").trim();
 const filterName = normalizeName(opts?.containerName || "");
 const granted = resolveGrantedActions(profile, sess, { hideUnavailable: false });
 const resourceMap = _buildResourceLookup(profile, sess);
 const interp = (text, ef) => (text ? _interp(text, profile, sess, _effectInterpOpts(ef)) : "");
 const cloneSrc = s => (s ? { ...s } : null);
 const containers = granted.filter(g =>
 Array.isArray(g.standardActionIds) &&
 g.standardActionIds.length >= 2 &&
 (!filterGroup || String(g.actionGroup?.id || "") === filterGroup) &&
 (!filterName || normalizeName(g.name || g.title || "") === filterName)
 );
 const acceptsCunningExtensions = Boolean(
 opts?.includeStandaloneExtensions ||
 containers.some(g => g.actionGroup?.id === "cunning_action" || g.grant?.cunningActionContainer)
 );
 const optionMap = new Map();
 const optionOrder = [];
 const upsertOption = (id, row) => {
 const existing = optionMap.get(id);
 if (!existing) {
 optionOrder.push(id);
 optionMap.set(id, row);
 } else if ((!existing.grant && row.grant) || (existing.isBaseContainer && row.isExtension && row.hasCustomGrant)) {
 optionMap.set(id, { ...existing, ...row });
 }
 };
 const makeOptionRow = (base, grant = { available: true }) => ({
 kind: "standardAction",
 standardActionId: null,
 summary: "",
 zone: "bonus",
 resolutionKind: "standardAction",
 targetScope: "self",
 source: null,
 containerName: "",
 containerGroupId: "cunning_action",
 isBaseContainer: false,
 isExtension: false,
 hasCustomGrant: false,
 grant: null,
 available: Boolean(grant.available),
 blocked: !grant.available,
 disabledReason: grant.disabledReason || "",
 conditionalUnavailable: Boolean(grant.conditionalUnavailable),
 requirementCue: grant.requirementCue || "",
 active: Boolean(grant.active),
 remaining: grant.remaining ?? null,
 max: grant.max ?? null,
 linkedRes: grant.linkedRes || null,
 ...base
 });
 const parseOptionMeta = (optVal, rawStdId, fallbackLabel, fallbackSummary, isCustom) => {
 const metaObj = (typeof optVal === "object" && optVal) ? optVal : {};
 const stdId = normalizeStandardActionId(rawStdId);
 const stdMeta = stdId ? _STD_ACT_META[stdId] : null;
 const id = metaObj.id
 ? String(metaObj.id).trim()
 : (stdId && !isCustom
 ? "std:" + stdId
 : (isCustom ? "grant:" : "upgrade:") + normalizeName(fallbackLabel || "option"));
 return {
 stdId,
 stdMeta,
 id,
 label: String(metaObj.label || fallbackLabel || stdMeta?.[0] || "Option").trim(),
 rawSummary: String(metaObj.summary || fallbackSummary || "").trim()
 };
 };
 for (const container of containers) {
 for (const stdId of normalizeStandardActionIds(container.standardActionIds)) {
 const stdMeta = _STD_ACT_META[stdId] || [stdId, "self"];
 upsertOption("std:" + stdId, makeOptionRow({
 id: "std:" + stdId,
 standardActionId: stdId,
 label: stdMeta[0],
 zone: container.zone || "bonus",
 targetScope: stdMeta[1],
 source: cloneSrc(container.source),
 sourceName: container.source?.name || container.name || stdMeta[0],
 containerName: container.name || container.title || "",
 containerGroupId: container.actionGroup?.id || "",
 isBaseContainer: true
 }, container));
 }
 }
 if (acceptsCunningExtensions) {
 for (const ef of collectCharacterEffects(profile, sess)) {
 if (ef?.type !== "actionUpgrade" || !ef.cunningActionOption) continue;
 const { stdId, stdMeta, id, label, rawSummary } = parseOptionMeta(
 ef.cunningActionOption,
 ef.targetAction,
 ef.targetAction || ef.source?.name,
 ef.summary,
 false
 );
 upsertOption(id, makeOptionRow({
 id,
 kind: stdId ? "standardAction" : "actionUpgrade",
 standardActionId: stdId || null,
 label,
 summary: interp(rawSummary, ef),
 zone: ef.newZone || "bonus",
 resolutionKind: stdId ? "standardAction" : "utility",
 targetScope: stdMeta?.[1] || "self",
 source: cloneSrc(ef.source),
 sourceName: ef.source?.name || label,
 isExtension: true
 }));
 }
 }
 if (acceptsCunningExtensions) {
 for (const grant of granted) {
 if (!grant?.cunningActionOption) continue;
 const isCustom = Boolean(
 grant.delegateTo ||
 grant.grant?.toggleEffect ||
 /^(selfToggle|delegated|utility)$/.test(grant.resolutionKind || "")
 );
 const { stdId, stdMeta, id, label, rawSummary } = parseOptionMeta(
 grant.cunningActionOption,
 grant.standardActionId,
 grant.title || grant.name,
 grant.summary,
 isCustom
 );
 const resKind = grant.resolutionKind || (stdId ? "standardAction" : "utility");
 const row = makeOptionRow({
 id,
 kind: resKind,
 standardActionId: stdId || null,
 label,
 summary: interp(rawSummary, grant.grant || grant),
 zone: grant.zone || "bonus",
 resolutionKind: resKind,
 targetScope: grant.targetScope || stdMeta?.[1] || "self",
 delegateTo: grant.delegateTo || null,
 delegateActor: grant.delegateActor ? normalizeDelegateActor(grant.delegateActor) : (grant.delegateTo === "weaponAttack" ? "self" : null),
 delegateWeaponScope: grant.delegateWeaponScope || null,
 attackBonusDie: grant.attackBonusDie || null,
 toggleEffect: grant.grant?.toggleEffect || null,
 source: cloneSrc(grant.source),
 sourceName: grant.source?.name || grant.name || label,
 isExtension: true,
 hasCustomGrant: true,
 grant: grant.grant || grant
 }, grant);
 const existingStd = stdId ? optionMap.get("std:" + stdId) : null;
 if (existingStd && normalizeName(existingStd.sourceName) === normalizeName(row.sourceName)) {
 optionMap.set("std:" + stdId, { ...existingStd, ...row, id: "std:" + stdId });
 } else {
 upsertOption(id, row);
 }
 }
 }
 const triggers = [];
 const seenTriggers = new Set();
 const triggerNames = new Set();
 for (const container of containers) {
 for (const candidate of [container.name, container.actionGroup?.label, container.source?.name]) {
 if (candidate) triggerNames.add(String(candidate).trim());
 }
 }
 for (const trigName of triggerNames) {
 for (const tr of resolveCrossFeatureTriggers(profile, sess, trigName)) {
 const dedupeKey = normalizeName(tr.sourceName || "") + "|" + normalizeName(tr.label || "") + "|" + (tr.resourceId || "");
 if (seenTriggers.has(dedupeKey)) continue;
 seenTriggers.add(dedupeKey);
 triggers.push({
 ...tr,
 note: interp(tr.note, tr),
 prompt: interp(tr.prompt, tr),
 ..._resolveLinkedResourceInfo(resourceMap, tr.resourceId)
 });
 }
 }
 const options = optionOrder.map(id => optionMap.get(id)).filter(Boolean);
 return {
 containers,
 options,
 triggers,
 hasMultiOption: containers.length > 0 || options.length >= 2
 };
}
function resolveHideAttemptProfile(profile, session = null, ctx = null) {
 const G = typeof globalThis !== "undefined" ? globalThis : window;
 const callGlobal = (fnName, ...args) => (typeof G[fnName] === "function" ? G[fnName](...args) : null);
 const SKILL = "Stealth";
 const DEFAULT_ABILITY = "Dexterity";
 const [K_OBSCURE, K_PENALTY, K_STEALTH_MOD, K_STAY_HIDDEN, K_ON_HIDE] = VALID_HIDE_RULE_KINDS;
 const hasProfile = Boolean(profile && typeof profile === "object");
 const P = hasProfile ? profile : {};
 const S = (hasProfile && session && typeof session === "object") ? session : {};
 const selectedIds = new Set(Array.isArray(ctx?.selectedOptInIds) ? ctx.selectedOptInIds.map(String) : []);
 const interp = (text, ef) => (text ? _interp(text, P, S, _effectInterpOpts(ef)) : "");
 const condState = hasProfile ? (callGlobal("conditionState", S, P) || {}) : {};
 const arm = P.scores ? callGlobal("armorStats", P, S) : null;
 const rank = hasProfile ? (+callGlobal("effectiveTraining", P, S)?.[SKILL] || 0) : 0;
 const skillFx = hasProfile ? callGlobal("resolveSkillEffects", P, S, SKILL, DEFAULT_ABILITY, condState) : null;
 const ability = skillFx?.effectiveAbility || DEFAULT_ABILITY;
 const effectBonus = (hasProfile ? (+callGlobal("activeEffectModifiers", P, S)?.skillBonuses?.[SKILL] || 0) : 0) + (+skillFx?.bonus || 0);
 const prof = +P.proficiency || (+P.level > 0 ? Math.floor((+P.level - 1) / 4) + 2 : 2);
 const halfProf = (hasProfile && !rank && (callGlobal("characterTraits", P, S)?.isSentinel || skillFx?.halfProficiency))
 ? Math.floor(prof / 2)
 : 0;
 const baseAbMod = Math.floor(((P.scores?.[ability] ?? 10) - 10) / 2);
 const abilityMod = P.scores ? (callGlobal("effectiveModifier", P, S, ability, condState) ?? baseAbMod) : 0;
 const manualMod = +S?.statModifiers?.["skill:" + SKILL] || 0;
 const importTweak = (hasProfile && callGlobal("resolveImportTweakStatDelta", P, S, "skill:" + SKILL)) || { bonus: 0, override: null };
 const statblockDelta = (P.isStatblock && typeof P.statblock?.skills?.[SKILL] === "number")
 ? P.statblock.skills[SKILL] - (baseAbMod + rank * prof)
 : 0;
 const hasOverride = importTweak.override != null;
 const stealthMod = hasOverride
 ? importTweak.override + manualMod
 : abilityMod + rank * prof + halfProf + effectBonus + statblockDelta + (+importTweak.bonus || 0) + manualMod;
 const ruleParts = [ability];
 const eqTerms = [abilityMod];
 const bonusComponents = [
 [rank === 2 ? "Expertise" : (rank === 1 ? "Proficiency" : (halfProf > 0 ? "Half Proficiency" : "")), rank ? rank * prof : halfProf],
 ["Feature Bonus", effectBonus],
 ["Statblock Bonus", statblockDelta],
 ["Import Tweak", +importTweak.bonus || 0],
 ["Manual Modifier", manualMod]
 ];
 for (const [label, val] of bonusComponents) {
 if (label && val) {
 ruleParts.push(label);
 eqTerms.push(val);
 }
 }
 const stealthBonusDice = Array.isArray(skillFx?.bonusDice) ? [...skillFx.bonusDice] : [];
 const stealthModDisplay = typeof G.formatToHitDisplay === "function" ? G.formatToHitDisplay(stealthMod, stealthBonusDice) : _formatSignedInt(stealthMod);
 const formulaRule = (hasOverride ? "Override" + (manualMod ? " + Manual Modifier" : "") : ruleParts.join(" + ")) + stealthBonusDice.map(d => " + " + (d.source || d.die || "Bonus Die")).join("");
 const baseEq = (hasOverride ? _formatEquationTerms(manualMod ? [importTweak.override, manualMod] : [importTweak.override], stealthMod) : _formatEquationTerms(eqTerms, stealthMod)).replace(/\s*=\s*[^=]+$/, "").trim();
 const formulaEqTerms = baseEq + stealthBonusDice.map(d => { const r = String(d?.die || d || "").trim().replace(/^[+\u2212-]/, ""); return r ? (((d?.sign === "-" || d?.sign === "\u2212") ? " \u2212 " : " + ") + r) : ""; }).join("");
 const formulaEq = formulaEqTerms + " = " + stealthModDisplay;
 const modeRaw = hasProfile ? callGlobal("checkMode", P, S, ability, SKILL, arm) : null;
 const rollMode = {
 advantage: Boolean(modeRaw?.advantage),
 disadvantage: Boolean(modeRaw?.disadvantage),
 automaticFail: Boolean(modeRaw?.automatic),
 advantageSources: [...(modeRaw?.advantageSources || [])],
 disadvantageSources: [...(modeRaw?.disadvantageSources || [])],
 conditional: [...(modeRaw?.conditional || [])]
 };
 const hasHiddenIn = list => Array.isArray(list) && list.some(x => normalizeName(x?.name || x) === "hidden");
 const isHiddenNow = hasProfile && (hasHiddenIn(S.conditions) || hasHiddenIn(S.effects));
 const buckets = Object.fromEntries(VALID_HIDE_RULE_KINDS.map(k => [k, []]));
 const resourceMap = hasProfile ? _buildResourceLookup(P, S) : new Map();
 const optInToggles = [];
 const allHideRules = [];
 const seenKeys = new Set();
 const seenStaySources = new Set();
 const seenTriggerSources = new Set();
 let hideKeepOnMiss = false;
 const makeRuleEntry = base => ({
 kind: K_OBSCURE,
 condition: "",
 note: "",
 requiresZeroMove: false,
 requiresProne: false,
 perceptionPenalty: 0,
 observerDisadvantage: false,
 stealthMode: "",
 resourceId: "",
 remaining: null,
 max: null,
 linkedRes: null,
 durationSpec: null,
 source: null,
 sourceName: "Feature",
 ...base
 });
 if (hasProfile) {
 for (const ef of collectCharacterEffects(P, S)) {
 if (!ef || typeof ef !== "object") continue;
 const sourceName = ef.source?.name || "Feature";
 if (ef.type === "hideRule") {
 const kind = VALID_HIDE_RULE_KINDS.includes(ef.kind) ? ef.kind : K_OBSCURE;
 const condition = interp(ef.condition, ef);
 const note = interp(ef.note, ef) || condition;
 const dedupeKey = kind + "|" + normalizeName(sourceName) + "|" + normalizeName(condition) + "|" + normalizeName(note);
 if (seenKeys.has(dedupeKey)) continue;
 seenKeys.add(dedupeKey);
 const entry = {
 id: "hideRule:" + kind + ":" + _slugifyRuleId(sourceName) + allHideRules.length,
 kind,
 condition,
 note,
 requiresZeroMove: Boolean(ef.requiresZeroMove),
 requiresProne: Boolean(ef.requiresProne),
 perceptionPenalty: Math.trunc(+ef.perceptionPenalty) || 0,
 observerDisadvantage: Boolean(ef.observerDisadvantage),
 stealthMode: ef.stealthMode || "",
 resourceId: ef.resourceId || "",
 durationSpec: ef.durationSpec || null,
 source: _cloneSource(ef.source, sourceName),
 sourceName,
 ..._resolveLinkedResourceInfo(resourceMap, ef.resourceId)
 };
 allHideRules.push(entry);
 buckets[kind].push(entry);
 if (kind === K_STAY_HIDDEN) seenStaySources.add(normalizeName(sourceName));
 if (kind === K_ON_HIDE) seenTriggerSources.add(normalizeName(sourceName));
 if (entry.requiresZeroMove || entry.requiresProne) {
 const toggleId = "opt:" + kind + ":" + _slugifyRuleId(sourceName);
 optInToggles.push({
 ...entry,
 id: toggleId,
 label: sourceName + (entry.perceptionPenalty ? " (" + _formatSignedInt(entry.perceptionPenalty) + " enemy Perception)" : ""),
 selected: selectedIds.has(toggleId)
 });
 }
 } else if (ef.type === "combatTrait" && ef.kind === "hideKeepOnMiss") {
 hideKeepOnMiss = true;
 if (!seenStaySources.has(normalizeName(sourceName))) {
 seenStaySources.add(normalizeName(sourceName));
 buckets[K_STAY_HIDDEN].push(makeRuleEntry({
 id: "trait:hideKeepOnMiss:" + _slugifyRuleId(sourceName),
 kind: K_STAY_HIDDEN,
 condition: "missing an attack while hidden",
 note: interp(ef.note, ef) || "Missing an attack while hidden does not reveal you.",
 source: _cloneSource(ef.source, sourceName),
 sourceName
 }));
 }
 }
 }
 for (const tr of resolveCrossFeatureTriggers(P, S, "Hide")) {
 const normName = normalizeName(tr.sourceName || tr.label || "");
 if (normName && seenTriggerSources.has(normName)) continue;
 if (normName) seenTriggerSources.add(normName);
 const displayName = tr.sourceName || tr.label || "Trigger";
 buckets[K_ON_HIDE].push(makeRuleEntry({
 id: "trigger:" + _slugifyRuleId(normName),
 kind: K_ON_HIDE,
 note: interp(tr.note, tr) || interp(tr.prompt, tr) || tr.label || "",
 resourceId: tr.resourceId || "",
 source: _cloneSource(tr.source, displayName),
 sourceName: displayName,
 crossFeatureTrigger: tr,
 ..._resolveLinkedResourceInfo(resourceMap, tr.resourceId)
 }));
 }
 }
 let activeObserverPenalty = 0;
 let hasObserverDisadvantage = false;
 for (const pen of buckets[K_PENALTY]) {
 if ((pen.requiresZeroMove || pen.requiresProne) && !selectedIds.has("opt:" + pen.kind + ":" + _slugifyRuleId(pen.sourceName))) {
 continue;
 }
 activeObserverPenalty += pen.perceptionPenalty;
 if (pen.observerDisadvantage) hasObserverDisadvantage = true;
 }
 const hideTerms = [];
 if (hasOverride) {
 hideTerms.push({ label: "Imported override", value: importTweak.override, signed: true });
 _pushSignedTerm(hideTerms, "Manual modifier", manualMod);
 } else {
 hideTerms.push({ label: ability, value: abilityMod, signed: true });
 if (rank === 2) _pushSignedTerm(hideTerms, "Expertise", rank * prof);
 else if (rank === 1) _pushSignedTerm(hideTerms, "Proficiency", prof);
 else _pushSignedTerm(hideTerms, "½ Proficiency", halfProf);
 _pushSignedTerm(hideTerms, "Active effects", effectBonus);
 _pushSignedTerm(hideTerms, "Statblock", statblockDelta);
 _pushSignedTerm(hideTerms, "Imported tweak", +importTweak.bonus || 0);
 _pushSignedTerm(hideTerms, "Manual modifier", manualMod);
 }
 for (const d of stealthBonusDice) {
 const tok = typeof d === "string" ? d : String(d?.die || "").trim();
 if (!tok) continue;
 const src = (typeof d === "object" && d.source) ? d.source : "Bonus die";
 hideTerms.push({ label: src, value: /^[+−-]/.test(tok) ? tok : "+" + tok, source: (typeof d === "object" && d.source) ? d.source : undefined });
 }
 const formulaSpec = typeof buildFormulaSpec === "function"
 ? buildFormulaSpec({ label: "Stealth (Hide)", rule: formulaRule, terms: hideTerms, total: stealthModDisplay })
 : { label: "Stealth (Hide)", rule: formulaRule, terms: hideTerms, total: stealthModDisplay };
 return {
 skill: SKILL,
 ability,
 stealthMod,
 stealthBonusDice,
 stealthModDisplay,
 formulaRule,
 formulaEqTerms,
 formulaEq,
 formulaSpec,
 rollMode,
 rollFloor: +skillFx?.rollFloor || 0,
 rollFloorSource: skillFx?.rollFloorSource || "",
 totalFloor: +skillFx?.totalFloor || 0,
 totalFloorSource: skillFx?.totalFloorSource || "",
 isHiddenNow,
 hideKeepOnMiss,
 obscurementRules: buckets[K_OBSCURE],
 observerPenalties: buckets[K_PENALTY],
 stealthCheckMods: buckets[K_STEALTH_MOD],
 stayHiddenRules: buckets[K_STAY_HIDDEN],
 onHideTriggers: buckets[K_ON_HIDE],
 optInToggles,
 activeObserverPenalty,
 hasObserverDisadvantage,
 allHideRules
 };
}
function resolveStabilizeFormulaSpec(profile, session = null, kind = "organic", opts = {}) {
 const isDroid = String(kind || "").trim().toLowerCase() === "droid";
 const skill = isDroid ? "Technology" : "Medicine";
 const defaultAbility = isDroid ? "Intelligence" : "Wisdom";
 const dc = Number.isFinite(opts?.dc) ? opts.dc : 10;
 const G = typeof globalThis !== "undefined" ? globalThis : window;
 const bd = typeof G.skillBreakdown === "function" ? G.skillBreakdown(profile, session, skill) : null;
 const ability = bd?.governingAbility || defaultAbility;
 const total = bd ? bd.total : (profile?.scores ? Math.floor(((profile.scores[ability] ?? 10) - 10) / 2) : 0);
 const totalDisplay = bd?.displayTotal || (typeof G.formatToHitDisplay === "function" ? G.formatToHitDisplay(total, []) : _formatSignedInt(total));
 const needRoll = dc - total;
 const needLabel = needRoll <= 1 ? "Auto-succeeds (DC met)" : ("Needs " + needRoll + "+ on d20");
 const terms = bd?.formulaSpec?.terms?.length ? bd.formulaSpec.terms : [{ label: ability + " (" + skill + ")", value: total, signed: true }];
 const label = "Stabilize (" + (isDroid ? "Droid / Construct" : "Organic") + ")";
 const rule = "DC " + dc + " " + ability + " (" + skill + ")";
 const formulaSpec = typeof buildFormulaSpec === "function"
 ? buildFormulaSpec({ label, rule, terms, total: totalDisplay + " — " + needLabel })
 : { label, rule, terms, total: totalDisplay + " — " + needLabel };
 return { kind: isDroid ? "droid" : "organic", skill, ability, dc, total, totalDisplay, needLabel, formulaSpec };
}
const _SAVE_MODAL_ABILITY_MAP = Object.freeze({
 strength: "Strength", str: "Strength",
 dexterity: "Dexterity", dex: "Dexterity",
 constitution: "Constitution", con: "Constitution",
 intelligence: "Intelligence", int: "Intelligence",
 wisdom: "Wisdom", wis: "Wisdom",
 charisma: "Charisma", cha: "Charisma"
});
function _normalizeSaveModalAbility(raw) {
 return _SAVE_MODAL_ABILITY_MAP[String(raw || "").trim().toLowerCase()] || "";
}
function _fmtSaveSignedTerm(n) {
 const v = Number(n) || 0;
 return v < 0 ? ("−" + Math.abs(v)) : ("+" + v);
}
function _resSaveAb(ability, profile, session) {
 if (!ability) return null;
 if (ability === "$focusAbility") {
 return monkFocusAbility(profile, session, true);
 }
 if (ability === "$caAbility") {
 return scholarCriticalAnalysisAbility(profile, session);
 }
 return ability;
}
function _buildSaveBaseTerms(p,s,ab,st,cond,sw,swM,swD){
 const t=[],add=(l,v)=>t.push({label:l,value:v,signed:true}),mm=Number(st.manualMod)||0,pv=Number(p.proficiency)||0;
 if(st.importTweakOverride!=null){add("Imported override",st.importTweakOverride);if(swD)add(sw+" (Save Swap)",swD);if(mm)add("Manual",mm);}
 else if(isStatblockProfile(p)&&p.statblock?.saves&&Number.isFinite(p.statblock.saves[ab])){
 const sb=p.statblock.saves[ab],adj=(effectiveModifier(p,s,ab,cond))-(modifier(p.scores?.[ab]??10));
 add(sw||ab,sw?sb+swD:sb);if(adj)add("Ability adjustment",adj);if(st.effectBonus)add("Effects",st.effectBonus);if(mm)add("Manual",mm);
 }else{
 const bAb=sw||(st.substitutedFrom?_normalizeSaveModalAbility(String(st.substitutedFrom).split("(")[0].trim())||ab:ab);
 add(bAb+(st.rigidNote&&!sw?" (\u00bd)":""),sw?swM:st.baseMod);
 if(st.saveRank===2&&pv)add("Expertise",2*pv);else if(st.saveRank===1&&pv)add("Proficiency",pv);
 if(st.adaptBonus)add("Adaptability Routine",st.adaptBonus);if(st.effectBonus)add("Effects",st.effectBonus);
 if(st.itemSaveBonus)add("Items",st.itemSaveBonus);if(st.importTweakBonus)add("Import tweak",st.importTweakBonus);if(mm)add("Manual",mm);
 }
 return t;
}
function resolveSaveModalContext(profile, session = null, ability = "", opts = {}) {
 if (!profile || typeof profile !== "object") return null;
 const canonAbility = _normalizeSaveModalAbility(ability);
 if (!canonAbility) return null;
 const sess = (session && typeof session === "object") ? session : {}, options = (opts && typeof opts === "object") ? opts : {};
 const abilityShort = canonAbility.slice(0, 3).toUpperCase();
 const activeConcentrations = [];
 for (const k of ["concentration", "concentration2"]) {
 const v = typeof sess[k] === "string" ? sess[k].trim() : "";
 if (v && !activeConcentrations.some(n => n.toLowerCase() === v.toLowerCase())) activeConcentrations.push(v);
 }
 const hasActiveConcentration = activeConcentrations.length > 0;
 const isConcentration = canonAbility === "Constitution" && (options.isConcentration === false ? false : Boolean(options.isConcentration === true || hasActiveConcentration));
 const toNum = v => (v !== null && v !== undefined && v !== "") ? Number(v) : NaN;
 const dmgNum = toNum(options.damageTaken), optConcDc = toNum(options.concentrationDc), dcNum = toNum(options.dc);
 const concentrationDc = !isConcentration ? null : (Number.isFinite(optConcDc) && optConcDc > 0 ? Math.trunc(optConcDc) : (Number.isFinite(dmgNum) && dmgNum >= 0 ? Math.max(10, Math.floor(dmgNum / 2)) : null));
 const dc = Number.isFinite(dcNum) ? dcNum : null, showRouted = options.showRouted === true;
 const cond = conditionState(sess, profile);
 const st = savingThrowTotal(profile, sess, canonAbility, cond);
 const baseTotal = Number(st.total) || 0, baseBonusDice = Array.isArray(st.saveBonusDice) ? st.saveBonusDice.slice() : [], baseBonusDieEntries = Array.isArray(st.saveBonusDieEntries) ? st.saveBonusDieEntries.map(d => ({ ...d })) : [];
 const displayTotal = st.displayTotal || (formatToHitDisplay(baseTotal, baseBonusDice));
 const isProficient = Boolean((Number(st.saveRank) || 0) >= 1), manualMod = Number(st.manualMod) || 0;
 const baseTerms = _buildSaveBaseTerms(profile, sess, canonAbility, st, cond, "", null, 0);
 const baseFormula = [...baseTerms.map(t => t.label + " " + _fmtSaveSignedTerm(t.value)), ...baseBonusDieEntries.map(e => (e.source ? e.source + " " : "") + e.die)].join(" + ");
 const canReactNow = (typeof canReact === "function" ? Boolean(canReact(sess, profile)) : !Boolean(cond?.incapacitated)) && !sess.reactionUsed && !sess.turnEconomy?.reactionUsed && !(sess.playerCombat?.active && sess.playerCombat?.turnEconomy?.reactionUsed);
 const inspCanSpend = Boolean(canSpendInspiration(profile, sess));
 const rawInspCount = (typeof sess.inspiration === "number" && Number.isFinite(sess.inspiration)) ? Math.max(0, Math.floor(sess.inspiration)) : (sess.inspiration === true ? 1 : 0);
 const inspiration = { available: inspCanSpend, count: inspCanSpend ? Math.max(1, rawInspCount) : 0, canSpend: inspCanSpend };
 const normCanon = normalizeName(canonAbility);
 const matchesAbility = ab => !ab || ab === "all" || (Array.isArray(ab) ? (!ab.length || ab.some(a => normalizeName(a) === normCanon || normalizeName(a) === "all")) : (!normalizeName(ab) || normalizeName(ab) === normCanon || normalizeName(ab) === "all"));
 const saveMods = [], rollFloors = [], rerollRules = [], seenSM = new Set(), seenRF = new Set(), seenRR = new Set();
 const pushReroll = (rr, parentEff, srcObj, fallbackName) => {
 if (!rr || (rr.scope !== "save" && rr.scope !== "d20") || !matchesAbility(rr.abilities)) return;
 if (rr.rerollKind === "poolReroll" && typeof resolveActorPoolRerollRules === "function") return;
 const condTxt = rr.condition ? _interp(rr.condition, profile, sess, _effectInterpOpts(parentEff)).trim() : "";
 const featureName = rr.featureName || rr.traitName || fallbackName;
 const k = (rr.trigger || "") + "|" + (rr.rerollKind || "") + "|" + normalizeName(condTxt) + "|" + normalizeName(featureName);
 if (seenRR.has(k)) return;
 seenRR.add(k);
 rerollRules.push({ id: "rerollRule:" + _slugifyRuleId(featureName) + ":" + rerollRules.length, trigger: rr.trigger || "", condition: condTxt, mustUseNew: Boolean(rr.mustUseNew), rerollKind: rr.rerollKind || "", cadence: rr.cadence || "", limit: rr.limit || "", pillLabel: formatRerollRuleLabel(rr, profile, sess), featureName, source: srcObj });
 };
 for (const e of collectCharacterEffects(profile, sess)) {
 if (!e || typeof e !== "object") continue;
 const srcLabel = e.source?.name || "Effect", srcObj = _cloneSource(e.source, srcLabel);
 if (e.type === "saveMod") {
 if (!matchesAbility(e.abilities)) continue;
 const isCond = Boolean(e.condition || e.scaledCondition || e.shieldAcBonus);
 if (!isCond && (e.mode === "bonus" || e.mode === "abilityAdd" || e.mode === "swap" || e.mode === "die")) continue;
 const scaledRaw = _resolveEffectCastValue(e, profile), scaledNum = scaledRaw !== null ? Number(scaledRaw) : NaN;
 let val = Number.isFinite(scaledNum) ? scaledNum : (Number.isFinite(e.value) ? e.value : null), die = "", formula = "", condTxt = "";
 if (e.shieldAcBonus) {
 const sh = (Number(armorStats(profile, sess)?.shieldBonus)) || 0;
 if (!(sh > 0) || cond?.incapacitated) continue;
 val = sh; condTxt = "Shield bonus vs powers and harmful effects";
 } else {
 if (e.mode === "die") {
 const rawD = scaledRaw || (e.value ? String(e.value) : ""), sd = rawD ? resolveScaledDieValue(rawD, e.scaling, e.source, profile) : "";
 die = sd ? _interp(sd, profile, sess, _effectInterpOpts(e)).trim() : ""; val = null;
 } else if (e.mode === "abilityAdd" && e.ability) {
 const abAdd = resolveSaveAbilityAddMod(e, profile, sess, canonAbility, 0);
 if (abAdd.excluded) continue;
 val = abAdd.bonus; formula = String(e.ability);
 } else if (e.mode === "swap" && e.ability) {
 formula=String(_resSaveAb(e.ability,profile,sess)||"");
 }
 if (e.condition || e.scaledCondition) {
 const ch = sess?.combatOptionChoices?.[srcLabel]?.[0] || "chosen-type";
 condTxt = _interp(_resolveEffectCastText(e, "scaledCondition", "condition", profile, sess, null, true).replaceAll("{choice}", ch), profile, sess, _effectInterpOpts(e)).trim();
 }
 }
 const mode = e.mode || (e.shieldAcBonus ? "bonus" : "note");
 const tone = mode === "disadvantage" ? "danger" : (mode === "advantage" || mode === "noDisadvantage" ? "accent" : "gold");
 const pillLabel = mode === "advantage" ? "Advantage" : mode === "disadvantage" ? "Disadvantage" : mode === "noDisadvantage" ? "No disadvantage" : mode === "halfPositiveMod" ? "\u00bd positive mod" : mode === "swap" ? ("Use " + (formula || "alternate ability")) : (die ? (/^[+\-\u2212]/.test(die) ? die : ("+" + die)) : (Number.isFinite(val) ? _fmtSaveSignedTerm(val) : srcLabel));
 const k = mode + "|" + String(val ?? "") + "|" + die + "|" + formula + "|" + normalizeName(condTxt) + "|" + normalizeName(srcLabel);
 if (seenSM.has(k)) continue; seenSM.add(k);
 saveMods.push({ id: "saveMod:" + _slugifyRuleId(srcLabel) + ":" + saveMods.length, mode, value: Number.isFinite(val) ? val : null, die, formula, condition: condTxt, abilities: Array.isArray(e.abilities) ? e.abilities.slice() : (e.abilities || "all"), pillLabel, tone, source: srcObj, isConcentrationOnly: false, isUnconditional: !isCond });
 } else if (e.type === "concentrationMod" && isConcentration) {
 let cb = Number.isFinite(e.bonus) ? e.bonus : 0;
 if (!Number.isFinite(e.bonus)) {
 const sc = effectiveScores(profile, sess);
 if (e.formula === "forceModMin1") cb = Math.max(1, modifier(sc.Wisdom), modifier(sc.Charisma));
 else if (e.formula === "intMod") cb = modifier(sc.Intelligence);
 else if (e.ability) { const na = _normalizeSaveModalAbility(e.ability); if (na) cb = effectiveModifier(profile, sess, na, cond); }
 }
 const cd = e.die ? _interp(String(e.die), profile, sess, _effectInterpOpts(e)).trim() : "";
 const mode = e.advantage ? "advantage" : (cd ? "die" : (cb ? "bonus" : "note"));
 const condTxt = e.condition ? _interp(e.condition, profile, sess, _effectInterpOpts(e)).trim() : (e.note ? _interp(e.note, profile, sess, _effectInterpOpts(e)).trim() : (e.advantage ? "Advantage on Constitution saves to maintain concentration" : "Constitution saves to maintain concentration"));
 const pillLabel = e.advantage ? "Advantage (Concentration)" : (cd ? ((/^[+\-\u2212]/.test(cd) ? cd : ("+" + cd)) + " (Concentration)") : (cb ? (_fmtSaveSignedTerm(cb) + " (Concentration)") : (srcLabel + " (Concentration)")));
 const k = "conc|" + mode + "|" + cb + "|" + cd + "|" + normalizeName(condTxt) + "|" + normalizeName(srcLabel);
 if (seenSM.has(k)) continue; seenSM.add(k);
 saveMods.push({ id: "concMod:" + _slugifyRuleId(srcLabel) + ":" + saveMods.length, mode, value: cb || null, die: cd, formula: e.formula || e.ability || "", condition: condTxt, abilities: ["Constitution"], pillLabel, tone: "gold", source: srcObj, isConcentrationOnly: true, isUnconditional: !e.condition });
 } else if (e.type === "rollFloor" && Number.isFinite(e.minRoll) && e.minRoll > 0) {
 const isSF = (e.scope === "save" || e.scope === "d20") && matchesAbility(e.abilities), isCF = isConcentration && e.scope === "concentration";
 if (!isSF && !isCF) continue;
 const condTxt = e.condition ? _interp(e.condition, profile, sess, _effectInterpOpts(e)).trim() : (isCF ? "Constitution saves to maintain concentration" : "");
 const k = e.scope + "|" + e.minRoll + "|" + normalizeName(condTxt) + "|" + normalizeName(srcLabel);
 if (seenRF.has(k)) continue; seenRF.add(k);
 rollFloors.push({ id: "rollFloor:" + _slugifyRuleId(srcLabel) + ":" + rollFloors.length, minRoll: e.minRoll, condition: condTxt, abilities: isCF ? ["Constitution"] : (Array.isArray(e.abilities) ? e.abilities.slice() : (e.abilities || "all")), pillLabel: "Min d20 " + e.minRoll + (isCF ? " (Concentration)" : ""), source: srcObj });
 } else if (e.type === "rerollRule") {
 pushReroll(e, e, srcObj, srcLabel);
 } else if (e.type === "actionGrant" && Array.isArray(e.effects)) {
 for (const ne of e.effects) if (ne?.type === "rerollRule") pushReroll(ne, e, srcObj, e.name || srcLabel);
 }
 }
 const preRollTriggers = [], postRollTriggers = [], autoSucceedTriggers = [], reactionTriggers = [];
 const mathKeys = ["bonusDie", "bonusFlat", "bonusAbility", "swapAbility", "grantAdvantage", "grantDisadvantage", "modifierMode", "value", "ability", "die"];
 for (const ga of resolveGrantedActions(profile, sess)) {
 if (!ga || typeof ga !== "object") continue;
 const evs = Array.isArray(ga.triggerEvents) ? ga.triggerEvents : [], hasOnSave = evs.includes("onSave"), hasOnFail = evs.includes("onFailedSave");
 if ((!hasOnSave && !hasOnFail) || ga.targetScope === "allies" || ga.targetScope === "hostile" || ga.triggerActor === "hostile" || ga.triggerActor === "ally") continue;
 if (ga.triggerScope) {
 const ns = String(ga.triggerScope).trim().toLowerCase();
 if (ns === "concentration") { if (!isConcentration) continue; }
 else { const sa = _normalizeSaveModalAbility(ns); if (sa && sa !== canonAbility) continue; }
 }
 const needAmt = Math.max(1, Number(ga.cost?.amount) || 1);
 const canAfford = ga.bypassResources ? true : (ga.remaining !== null && ga.remaining !== undefined ? (ga.remaining >= needAmt || Boolean(ga.usingFallbackCost && ga.fallbackAffordable)) : Boolean(ga.available || ga.zoneBlocked));
 const baseT = { id: ga.id, name: ga.name, summary: ga.summary, triggerEvent: ga.triggerEvent, triggerScope: ga.triggerScope, cost: ga.cost, resourceId: ga.linkedRes?.id || ga.cost?.resourceId || null, remainingUses: ga.remaining, maxUses: ga.max, canAfford, source: ga.source };
 if (ga.autoSucceedSave) autoSucceedTriggers.push({ ...baseT, zone: ga.zone, requiresReaction: ga.zone === "reaction", canReact: canReactNow, routedToSaveModal: Boolean(ga.routedToSaveModal), routedReactionToSaveModal: Boolean(ga.routedReactionToSaveModal) });
 for (const mk of mathKeys) if (ga[mk] !== null && ga[mk] !== undefined && ga[mk] !== false) baseT[mk] = ga[mk];
 if (ga.zone === "reaction") reactionTriggers.push({ ...baseT, zone: "reaction", requiresReaction: true, triggerEvents: evs.slice(), isPreRoll: hasOnSave, reactionModifierKind: ga.reactionModifierKind, canReact: canReactNow, autoSucceedSave: Boolean(ga.autoSucceedSave), routedReactionToSaveModal: Boolean(ga.routedReactionToSaveModal) });
 else if (ga.zone === "free" && !ga.autoSucceedSave) {
 const fe = { ...baseT, reactionModifierKind: ga.reactionModifierKind, routedToSaveModal: Boolean(ga.routedToSaveModal) };
 if (hasOnSave) preRollTriggers.push(fe);
 if (hasOnFail) postRollTriggers.push({ ...fe });
 }
 }
 const _psm = new Set();
 for (const trig of [...preRollTriggers, ...postRollTriggers, ...reactionTriggers]) {
 const hasMath = Boolean(
 trig.bonusDie ||
 trig.die ||
 Number.isFinite(trig.bonusFlat) ||
 trig.bonusAbility ||
 trig.swapAbility ||
 trig.grantAdvantage ||
 trig.grantDisadvantage ||
 trig.modifierMode
 );
 const hasActionCost = Boolean(
 trig.requiresReaction ||
 trig.zone === "reaction" ||
 trig.resourceId ||
 trig.cost?.resourceId ||
 trig.cost?.pool ||
 Number(trig.cost?.amount) > 0
 );
 if (!hasMath || !hasActionCost) continue;
 const key = normalizeName(trig.source?.name || trig.name || "");
 if (key) _psm.add(key);
 }
 const smOut = _psm.size
 ? saveMods.filter(m => m.isConcentrationOnly || !_psm.has(normalizeName(m.source?.name || "")))
 : saveMods;
 const contextualNotes = [];
 for (const cn of resolveContextualNotes(profile, sess, "saves")) {
 if (!cn || typeof cn !== "object" || (cn.abilities && !matchesAbility(cn.abilities))) continue;
 if (cn.ability) { const na = _normalizeSaveModalAbility(cn.ability); if (na && na !== canonAbility) continue; }
 if (!showRouted && cn.handledBy === "saveModal") continue;
 contextualNotes.push({ id: "saveNote:" + _slugifyRuleId(cn.title || cn.source) + ":" + contextualNotes.length, title: cn.title, text: cn.text, pillLabel: cn.pillLabel || "", tone: cn.pillTone || "", abilities: Array.isArray(cn.abilities) ? cn.abilities.slice() : (cn.abilities || (cn.ability ? [cn.ability] : "all")), handledBy: cn.handledBy || "", source: _cloneSource(cn.sourceObj, cn.source) });
 }
 const poolRerollRules = typeof resolveActorPoolRerollRules === "function" ? resolveActorPoolRerollRules(profile, sess, "save") : [];
 return { ability: canonAbility, abilityShort, baseTotal, baseBonusDice, baseBonusDieEntries, displayTotal, baseFormula, isProficient, manualMod, isConcentration, hasActiveConcentration, activeConcentrations, concentrationDc, dc, canReact: canReactNow, inspiration, saveMods: smOut, concentrationMods: smOut.filter(m => m.isConcentrationOnly), rollFloors, rerollRules, poolRerollRules, preRollTriggers, postRollTriggers, autoSucceedTriggers, reactionTriggers, contextualNotes };
}
function resolveSaveEvasionMitigation(profile, session = null, ability = "") {
 if (!profile || typeof profile !== "object") return null;
 const canonAbility = _normalizeSaveModalAbility(ability);
 const normAbility = canonAbility ? normalizeName(canonAbility) : "";
 const traits = resolveDefenseEffects(profile, session)?.combatTraits || [];
 let best = null;
 for (const ct of traits) {
  if (!ct || ct.type !== "combatTrait" || ct.kind !== "evasion") continue;
  const rawAb = ct.saveAbility !== undefined ? ct.saveAbility : "Dexterity";
  const list = Array.isArray(rawAb) ? rawAb : [rawAb];
  const matches = list.some(a => {
   const n = normalizeName(a);
   if (n === "all") return true;
   if (!normAbility) return false;
   const normTarget = _normalizeSaveModalAbility(a);
   return normTarget ? normalizeName(normTarget) === normAbility : n === normAbility;
  });
  if (!matches) continue;
  const onSucc = Number.isFinite(Number(ct.onSuccessMultiplier)) ? Number(ct.onSuccessMultiplier) : 0;
  const onFail = Number.isFinite(Number(ct.onFailMultiplier)) ? Number(ct.onFailMultiplier) : 0.5;
  const candidate = {
   kind: "evasion",
   saveAbility: Array.isArray(rawAb) ? rawAb.slice() : String(rawAb || "Dexterity"),
   onSuccessMultiplier: Math.max(0, onSucc),
   onFailMultiplier: Math.max(0, onFail),
   note: typeof ct.note === "string" ? ct.note.trim() : "",
   source: ct.source || ct.sourceObj?.name || "",
   sourceObj: ct.sourceObj || null
  };
  if (!best
   || candidate.onSuccessMultiplier < best.onSuccessMultiplier
   || (candidate.onSuccessMultiplier === best.onSuccessMultiplier && candidate.onFailMultiplier < best.onFailMultiplier)) {
   best = candidate;
  }
 }
 return best;
}
function resolveSaveOutcomeGrants(profile, session = null, opts = {}) {
 const empty = {
  autoSucceedTriggers: [],
  postRollTriggers: [],
  rerollRules: [],
  reactionTriggers: [],
  onSave: [],
  onFailedSave: [],
  onDamage: [],
  crossFeatureTriggers: [],
  all: []
 };
 if (!profile || typeof profile !== "object") return empty;
 const options = (opts && typeof opts === "object") ? opts : {};
 const rawOut = String(options.outcome || "").trim().toLowerCase();
 const outcome = (rawOut === "success" || rawOut === "succeeded" || rawOut === "saved" || rawOut === "save" || rawOut === "pass" || rawOut === "passed")
  ? "success"
  : "fail";
 const rawPersp = String(options.perspective || "defender").trim().toLowerCase();
 const perspective = (rawPersp === "source" || rawPersp === "attacker") ? "source" : "defender";
 const ability = options.ability || "";
 const damageDealt = options.damageDealt !== false
  && (options.effectiveMultiplier === undefined || Number(options.effectiveMultiplier) > 0);
 const seen = new Set();
 const pushGrant = (bucket, item) => {
  if (!item || typeof item !== "object") return;
  const normId = normalizeName(item.id || "");
  const normNm = normalizeName(item.name || "");
  const normSrc = normalizeName(typeof item.source === "string" ? item.source : (item.source?.name || ""));
  const allKey = [normId, normNm, normSrc].join("|");
  const key = [normId, normNm, normalizeName(item.trigger || ""), normSrc].join("|");
  if (!allKey || allKey === "||" || seen.has(bucket + "::" + key)) return;
  seen.add(bucket + "::" + key);
  const targetArr = empty[bucket];
  if (Array.isArray(targetArr)) targetArr.push(item);
  if (!seen.has("all::" + allKey)) {
   seen.add("all::" + allKey);
   empty.all.push(item);
  }
 };
 const normGrant = (raw, kind, trigger) => {
  const srcName = typeof raw.source === "string" ? raw.source : (raw.source?.name || raw.featureName || "");
  const name = String(raw.name || raw.label || raw.featureName || raw.pillLabel || srcName || "Grant").trim();
  const canAfford = raw.canAfford !== undefined ? Boolean(raw.canAfford) : (raw.available !== undefined ? Boolean(raw.available) : true);
  const canReact = raw.canReact !== undefined ? Boolean(raw.canReact) : true;
  const requiresReaction = Boolean(raw.requiresReaction || raw.zone === "reaction");
  const available = raw.available !== undefined
   ? Boolean(raw.available)
   : Boolean(canAfford && (!requiresReaction || canReact));
  return {
   id: raw.id || (kind + ":" + _slugifyRuleId(name)),
   name,
   source: srcName,
   kind,
   trigger: trigger || raw.triggerEvent || raw.trigger || "",
   note: String(raw.summary || raw.note || raw.condition || raw.pillLabel || "").trim(),
   cost: raw.cost || null,
   canAfford,
   available,
   canReact,
   requiresReaction,
   triggerEvents: Array.isArray(raw.triggerEvents) ? raw.triggerEvents.slice() : (raw.triggerEvent ? [raw.triggerEvent] : [])
  };
 };
 const saveCtx = (options.saveContext && typeof options.saveContext === "object")
  ? options.saveContext
  : resolveSaveModalContext(profile, session, ability, options);
 if (saveCtx && perspective === "defender") {
  if (outcome === "fail") {
   for (const t of (saveCtx.autoSucceedTriggers || [])) {
    pushGrant("autoSucceedTriggers", normGrant(t, "autoSucceed", "onFailedSave"));
   }
   for (const t of (saveCtx.postRollTriggers || [])) {
    pushGrant("postRollTriggers", normGrant(t, "postRoll", t.triggerEvent || "onFailedSave"));
   }
   for (const rr of (saveCtx.rerollRules || [])) {
    pushGrant("rerollRules", normGrant(rr, "rerollRule", rr.trigger || "onFailedSave"));
   }
  }
  for (const t of (saveCtx.reactionTriggers || [])) {
   const evs = Array.isArray(t.triggerEvents) ? t.triggerEvents : (t.triggerEvent ? [t.triggerEvent] : []);
   const matchesFail = outcome === "fail" && (evs.includes("onFailedSave") || Boolean(t.autoSucceedSave) || !evs.length);
   const matchesSucc = outcome === "success" && evs.includes("onSave");
   if (matchesFail || matchesSucc) {
    pushGrant("reactionTriggers", normGrant(t, "reaction", outcome === "fail" ? "onFailedSave" : "onSave"));
   }
  }
 }
 const canonAbility = _normalizeSaveModalAbility(ability);
 const normCanonAb = canonAbility ? normalizeName(canonAbility) : "";
 for (const ga of resolveGrantedActions(profile, session)) {
  if (!ga || typeof ga !== "object") continue;
  const evs = Array.isArray(ga.triggerEvents) ? ga.triggerEvents : (ga.triggerEvent ? [ga.triggerEvent] : []);
  if (!evs.length) continue;
  const isHostileScoped = ga.targetScope === "hostile" || ga.triggerActor === "hostile" || ga.attackerOnly === true;
  if (perspective === "defender" && isHostileScoped) continue;
  if (perspective === "source" && ga.targetScope === "self" && !ga.attackerOnly && evs.includes("onFailedSave")) continue;
  if (ga.triggerScope) {
   const ns = String(ga.triggerScope).trim().toLowerCase();
   if (ns === "concentration") {
    if (!options.isConcentration && !saveCtx?.isConcentration) continue;
   } else {
    const sa = _normalizeSaveModalAbility(ns);
    if (sa && normCanonAb && normalizeName(sa) !== normCanonAb) continue;
   }
  }
  const needAmt = Math.max(1, Number(ga.cost?.amount) || 1);
  const canAfford = ga.bypassResources
   ? true
   : (ga.remaining !== null && ga.remaining !== undefined
    ? (ga.remaining >= needAmt || Boolean(ga.usingFallbackCost && ga.fallbackAffordable))
    : Boolean(ga.available || ga.zoneBlocked));
  const gaNorm = { ...ga, canAfford, canReact: saveCtx ? Boolean(saveCtx.canReact) : true };
  if (outcome === "success" && evs.includes("onSave")) {
   pushGrant("onSave", normGrant(gaNorm, "actionGrant", "onSave"));
  }
  if (outcome === "fail" && evs.includes("onFailedSave")) {
   pushGrant("onFailedSave", normGrant(gaNorm, "actionGrant", "onFailedSave"));
  }
  if (damageDealt && evs.includes("onDamage")) {
   pushGrant("onDamage", normGrant(gaNorm, "actionGrant", "onDamage"));
  }
 }
 const cfTarget = String(options.targetName || options.featureName || "").trim();
 if (options.includeCrossFeature !== false && cfTarget) {
  const cfList = resolveCrossFeatureTriggers(
   profile,
   session,
   cfTarget,
   options.triggerWhen ? { triggerWhen: options.triggerWhen } : null
  );
  for (const cf of cfList) {
   const when = String(cf.triggerWhen || "onUse").trim().toLowerCase();
   if (when === "onfailedsave" && outcome !== "fail") continue;
   if (when === "onsave" && outcome !== "success") continue;
   if (when === "ondamage" && !damageDealt) continue;
   pushGrant("crossFeatureTriggers", normGrant({
    ...cf,
    name: cf.label || cf.sourceName || "Cross-Feature Trigger",
    source: cf.sourceName || cf.source?.name || "",
    note: cf.note || cf.summary || ""
   }, "crossFeatureTrigger", cf.triggerWhen || "onUse"));
  }
 }
 return empty;
}
