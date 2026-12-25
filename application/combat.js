const resourceLabels = {
rage: "Rage",
leap: "Fyrnock’s leap",
forcePoints: "Force Points",
techPoints: "Tech Points",
tempForce: "Temporary Force Points",
tempTech: "Temporary Tech Points",
forceRecovery: "Force Recovery",
forceShield: "Force Shield",
channelForce: "Channel the Force",
secondWind: "Second Wind",
actionSurge: "Action Surge",
indomitable: "Indomitable",
sageAdvice: "Sage Advice",
superiority: "Superiority Dice",
superiorityMasteryD4: "Superiority Mastery (d4)",
charging: "Charging",
focus: "Focus Points",
potentAptitude: "Potent Aptitude",
idealManifests: "Ideal Manifests",
luck: "Luck Points",
hitDice: "Hit Dice",
successes: "Death save successes",
failures: "Death save failures"
};

const isIncapacitated = (session, profile = null) => conditionState(session, profile).incapacitated;
const canAct = (session, profile = null) => !isIncapacitated(session, profile);
const canReact = (session, profile = null) => !isIncapacitated(session, profile) && !conditionState(session, profile).noReactions;
function attackMode(session, stats, phase, prof = typeof app !== "undefined" ? app?.character?.profile : null) {
const c = conditionState(session, prof);
const effMods = prof ? activeEffectModifiers(prof, session) : {};
const advSources = [];
const cEffAtk = prof ? resolveCombatEffects(prof, session) : null;
const hasFocusedRage = Boolean(cEffAtk?.weaponRules?.some(wr => wr.kind === "focusedRage"));
const hasFuriousThrow = Boolean(cEffAtk?.weaponRules?.some(wr => wr.kind === "furiousThrow"));
if (c.invisible) advSources.push("Invisible");
if (c.hidden) advSources.push("Hidden");
const recklessOn = session.reckless || (session.effects || []).some(e => normalizeName(e?.name) === "reckless attack");
if (phase !== "reaction" && recklessOn && ((stats.melee && (stats.ability === "Strength" || (stats.ability === "Dexterity" && hasFocusedRage))) || (stats.thrownMode && stats.proficient !== false && (stats.ability === "Strength" || (stats.ability === "Dexterity" && hasFocusedRage)) && hasFuriousThrow))) advSources.push("Reckless Attack");
if (effMods.allAttackAdv) advSources.push("Active power");
if (stats.melee && effMods.meleeWeaponAdv) advSources.push("Rage (Force)");
if (effMods.feintingAttackAdv) advSources.push("Feinting Attack");
if (cEffAtk) {
for (const ct of cEffAtk.combatTraits || []) {
if (ct.kind === "nextAttackAdvantage") advSources.push(ct.sourceName || (typeof ct.source === "string" ? ct.source : ct.source?.name) || "Next attack advantage");
}
}
const disSources = [
stats.disadvantage && "Weapon requirement",
c.exhaustion >= 3 && "Exhaustion",
c.blinded && "Blinded",
c.poisoned && "Poisoned",
c.frightened && "Frightened",
c.prone && stats.melee && "Prone",
c.restrained && "Restrained",
effMods.allAttackDisadv && "Active power",
stats.armorPenalty && "Armor proficiency",
(() => {
if (!prof || !["Strength", "Dexterity", "Constitution"].includes(stats.ability || "Strength")) return "";
const carry = carryingStats(prof, session);
return carry.hasDisadvantage ? (carry.overloaded ? "Overloaded" : carry.overCapacity ? "Over carrying capacity" : "Heavily encumbered") : "";
})()
].filter(Boolean);
const hasNoAttackDisadv = Boolean(cEffAtk?.combatTraits?.some(ct => ct.kind === "noAttackDisadvantage" || ct.kind === "noDisadvVsAnalyzedTarget"));
return {
advantage: advSources.join(", "),
disadvantage: hasNoAttackDisadv ? "" : disSources.join(", ")
};
}
function _clearRemovedDurationBoundTempHp(session, names) {
if (!session) return;
const list = Array.isArray(names) ? names : [names];
for (const nm of list) {
if (nm) clearDurationBoundTempHpIfMatching(session, nm);
}
}
function endRage(session, profileOrOpts) {
if (!session) return [];
const hadRage = Boolean(session.rage);
const rageSnapshot = session.rage ? { ...session.rage } : null;
const wasFrenzy = Boolean(rageSnapshot?.frenzy);
const prof = (profileOrOpts && typeof profileOrOpts === "object")
? (profileOrOpts.profile !== undefined ? profileOrOpts.profile : (profileOrOpts.classes || profileOrOpts.species || profileOrOpts.scores ? profileOrOpts : null))
: null;
const reason = (profileOrOpts && typeof profileOrOpts === "object" && typeof profileOrOpts.reason === "string")
? profileOrOpts.reason
: "end";
const onEndResults = [];
let frenzyExhaustionHandled = false;
if (hadRage && prof) {
const rageOnEndTraits = collectCharacterEffects(prof, session).filter(
ef => ef && ef.type === "combatTrait" && ef.onEnd && typeof ef.onEnd === "object" && ef.onEnd.triggerOnEndOf === "rage"
);
for (const ct of rageOnEndTraits) {
const reqFlag = ct.onEnd.requireRageFlag;
if (reqFlag && !rageSnapshot?.[reqFlag]) continue;
const res = applyEffectOnEndTriggers(prof, session, {
name: ct.name || ct.source?.name || "Rage",
onEnd: ct.onEnd,
source: ct.source || { kind: "archetype", name: ct.name || "Rage" }
}, { reason });
if (res && res.triggered) {
onEndResults.push(res);
if (res.exhaustionDelta > 0) frenzyExhaustionHandled = true;
}
}
}
if (!frenzyExhaustionHandled && rageSnapshot?.exhaustionDue) {
session.exhaustion = Math.min(6, (session.exhaustion || 0) + 1);
}
session.rage = null;
_clearRemovedDurationBoundTempHp(session, wasFrenzy ? ["Rage", "Frenzy"] : ["Rage"]);
return onEndResults;
}

const _ca=()=>globalThis.resolvePlaySurfaceActor?.()||app.character;
function _combatActionBypass(session, kind, name, fallbackName = "", restrictionType = "any") {
if (!session || !session.elementOverrides) return false;
const cands = [];
if (kind) cands.push({ kind, key: name, fallbackName: fallbackName || name });
cands.push({ kind: "action", key: name, fallbackName: fallbackName || name });
cands.push({ kind: "element", key: name, fallbackName: fallbackName || name });
if (fallbackName && fallbackName !== name) {
if (kind) cands.push({ kind, key: fallbackName, fallbackName });
cands.push({ kind: "action", key: fallbackName, fallbackName });
cands.push({ kind: "element", key: fallbackName, fallbackName });
}
return actionHasRestrictionBypass(session, cands, restrictionType);
return cands.some(c => hasElementRestrictionBypass(session, c.kind, c.key, c.fallbackName, restrictionType));
}

function _makeBypassIndicatorPill() {
if (typeof document === "undefined") return null;
const pill = _agEl("span", "actionCostPill is-adjusted", "Override *");
pill.dataset.actionBypassPill = "true";
return pill;
}

function startRage(frenzied) {
const {profile,session}=_ca()||{};if(!profile)return;
const effRageMax = effectiveRageStats(profile, session).rageMax;
const unlimitedRage = effRageMax >= 99;
const allowsHeavyRage = Boolean(resolveDefenseEffects(profile, session).combatTraits.some(ct => ct.kind === "rageInHeavyArmor"));
const rageBypassState = _combatActionBypass(session, "classFeature", "Rage", "Rage", "state") || (frenzied && _combatActionBypass(session, "archetypeFeature", "Frenzy", "Frenzy", "state"));
const rageBypassRes = _combatActionBypass(session, "classFeature", "Rage", "Rage", "resources") || (frenzied && _combatActionBypass(session, "archetypeFeature", "Frenzy", "Frenzy", "resources"));
if (session.rage || (!rageBypassRes && !unlimitedRage && (session.spent.rage || 0) >= effRageMax) || (!rageBypassState && !canAct(session, profile)) || (!rageBypassState && armorStats(profile, session).heavy && !allowsHeavyRage)) return;
update(frenzied ? "Entered Frenzy" : "Entered Rage", next => {
if (!unlimitedRage) next.spent.rage = Math.min(effRageMax, (next.spent.rage || 0) + 1);
endConcentration(next, "", { reason: "concentrationBreak", profile });
next.rage = {frenzy: frenzied, exhaustionDue: frenzied && (next.spent.frenzy || 0) > 0};
if (frenzied) next.spent.frenzy = (next.spent.frenzy || 0) + 1;
});
runCrossFeatureTriggers("Rage", null);
}
function useLeap() {
const {profile,session}=_ca()||{};if(!profile)return;
const leapBypassState = _combatActionBypass(session, "classOption", "Fyrnock's Instinct", "Fyrnock's Leap", "state") || _combatActionBypass(session, "action", "Fyrnock’s Leap", "Fyrnock's Leap", "state");
const leapBypassRes = _combatActionBypass(session, "classOption", "Fyrnock's Instinct", "Fyrnock's Leap", "resources") || _combatActionBypass(session, "action", "Fyrnock’s Leap", "Fyrnock's Leap", "resources");
if ((!leapBypassState && !session.rage) || (!leapBypassRes && (session.spent.leap || 0) >= profile.leapMax) || (!leapBypassState && !canAct(session, profile))) return;
update("Used Fyrnock’s leap", (next, prof) => {
const scores = effectiveScores(prof, next);
next.spent.leap = prof.leapMax > 0 ? Math.min(prof.leapMax, (next.spent.leap || 0) + 1) : ((next.spent.leap || 0) + 1);
notice = "Fyrnock’s leap · Up to 30 ft · " + Math.max(0, modifier(scores.Strength)) + " kinetic within 5 ft";
});
}
function formatReactionKindTag(reactionKind) {
if (reactionKind === "standard") return "(Reaction)";
if (reactionKind === "special") return "(Special Reaction)";
if (reactionKind === "legendary") return "(Legendary Action)";
if (reactionKind === "lair") return "(Lair Action)";
return "";
}
function formatReactionKindTiming(reactionKind) {
if (reactionKind === "standard") return "Reaction";
if (reactionKind === "special") return "Special reaction";
if (reactionKind === "legendary") return "Legendary action";
if (reactionKind === "lair") return "Lair action";
return "";
}
function formatCadenceLabel(cadence, rechargeMin) {
const rMin = Number(rechargeMin);
if (cadence === "recharge" || (Number.isInteger(rMin) && rMin >= 2 && rMin <= 6)) {
if (Number.isInteger(rMin) && rMin >= 2 && rMin <= 6) {
return rMin === 6 ? "Recharge 6" : ("Recharge " + rMin + "–6");
}
return "Recharge";
}
if (cadence === "oncePerTurn") return "Once per turn";
if (cadence === "oncePerRound") return "Once per round";
if (cadence === "oncePerShortRest") return "Once per short rest";
if (cadence === "oncePerLongRest") return "Once per long rest";
if (cadence === "perDay") return "Once per day";
return "";
}
function appendCadenceIfMissing(summary, cadenceText) {
if (!cadenceText) return summary || "";
const s = String(summary || "");
const lc = s.toLowerCase();
const cl = cadenceText.toLowerCase();
if (lc.includes(cl) || (cl === "once per turn" && /\b1\/turn\b/i.test(s)) || (cl === "once per round" && /\b1\/round\b/i.test(s))) {
return s;
}
return s ? (s + " · " + cadenceText) : cadenceText;
}
function appendReactionKindToTitle(title, reactionKind, forceStandard = false) {
const t = String(title || "");
if (!reactionKind) return t;
if (reactionKind === "standard" && !forceStandard) return t;
const tag = formatReactionKindTag(reactionKind);
if (!tag) return t;
if (/((?:Special )?Reaction)|((?:Legendary|Lair) Action)/i.test(t)) return t;
return t + " " + tag;
}
function findActionGrantMeta(rule, preferredZone = "") {
const grants = Array.isArray(rule?.effects) ? rule.effects.filter(e => e && e.type === "actionGrant") : [];
const picked = (preferredZone ? grants.find(g => g.zone === preferredZone) : null) || grants[0] || null;
return {
cadence: rule?.cadence || picked?.cadence || "",
reactionKind: rule?.reactionKind || picked?.reactionKind || "",
rechargeMin: rule?.rechargeMin !== undefined ? rule.rechargeMin : picked?.rechargeMin
};
}
const _pcZone = z => (z === "action" || z === "bonus" || z === "reaction") ? z : "";
const _pcSpend = (n, p, z, o) => _pcZone(z) && consumePlayerCombatSlotIfActive(n, p, z, o);
function resolveGmExecuteContext(raw) {
const ctx = typeof raw === "function" ? raw() : raw;
return (ctx && typeof ctx === "object") ? ctx : null;
}
function consumePlayerCombatSlotIfActive(nextSession, profile, slot, opts = {}) {
if (!nextSession?.playerCombat?.active || opts.isGmEmbedded || resolveGmExecuteContext(opts.gmExecuteContext) || typeof spendPlayerCombatTurnSlotPure !== "function") return null;
if (typeof getActivePlaySurface === "function" && resolveGmExecuteContext(getActivePlaySurface()?.hostAdapter?.gmExecuteContext)) return null;
return spendPlayerCombatTurnSlotPure(profile, nextSession, slot, opts);
}
function toggleNamedEffect(effectName, noteText = "", extra = {}) {
const _act = _ca(); if (!_act) return;
const { turnSlot, ...effectExtra } = extra || {};
const active = (_act.session.effects || []).some(e => normalizeName(e.name) === normalizeName(effectName));
update((active ? "Ended " : "Activated ") + effectName, (next, prof) => {
if (active) {
next.effects = next.effects.filter(e => normalizeName(e.name) !== normalizeName(effectName));
_clearRemovedDurationBoundTempHp(next, effectName);
} else {
next.effects.push(conditionEntry(effectName, 1, false, {id: newID(), note: noteText, persistent: false, ...effectExtra}));
if (turnSlot) consumePlayerCombatSlotIfActive(next, prof || _act.profile, turnSlot);
}
});
}
function actionUpgradeNotes(profile, session, targetNames) {
const want = new Set((targetNames || []).map(normalizeName));
return (resolveResourceEffects(profile, session).actionUpgrades || [])
.filter(u => want.has(normalizeName(u.targetAction)) && u.summary)
.map(u => interpolateRuleTokens(u.summary, profile, session));
}
function openDeflectionDialog(trigger) {
const {profile,session}=_ca()||{};if(!profile)return;
const casting = castingStats(profile, session);
const step = classLevelStep(profile);
const kcLvl = multiclassScaledLevel(profile, session, "Sentinel", "Kinetic Combat");
const kcStep = kcLvl > 0 ? (classRecord("Sentinel")?.levelChanges?.[String(Math.min(20, kcLvl))] || step) : step;
const dieText = kcStep["Kinetic Combat"] || step["Kinetic Combat"] || "1d4";
const dieSides = parseNumericStat(dieText.replace(/^1?d/i, "")) || 4;
const deflectBypassRes = _combatActionBypass(session, "classFeature", "Force-Empowered Self", "Deflection", "resources");
if (!deflectBypassRes && casting.forceTotalRemaining < 1) return;
const {dialog, form, body, note, confirm} = createModalFrame("Force-Empowered Self: Deflection", trigger);
confirm.textContent = "Spend 1 Force Point";
note("No action required (when targeted by an attack): spend 1 Force Point and roll your Kinetic Combat die (" + dieText + ") to add to your AC.");
const isSentinel20 = classLevelOf(profile, "Sentinel") >= 20;
if (isSentinel20) note("Center of the Force (once per turn): you can choose the maximum value (" + dieSides + ") instead of rolling.");
for (const up of actionUpgradeNotes(profile, session, ["Force-Empowered Self", "Force-Empowered Self: Deflection"])) note("Upgrade: " + up);
const curAC = armorStats(profile, session).value;
const dieField = createDieRollField(body, {
diceCount: 1,
dieSides,
unit: "AC",
label: "Kinetic Combat die (" + dieText + ")",
impactPreview: (raw, total) => total ? ("AC " + curAC + " → " + (curAC + total) + " · FP " + casting.forceTotalRemaining + " → " + (casting.forceTotalRemaining - 1)) : ("Current AC " + curAC + " · Costs 1 FP"),
onChange: (raw, total) => { confirm.textContent = total ? ("Apply +" + total + " AC (1 FP)") : "Spend 1 Force Point"; }
});
if (isSentinel20) {
const maxBtn = appendText(body, "button", "Center of the Force: Choose max (" + dieSides + ")");
maxBtn.type = "button";
maxBtn.addEventListener("click", () => {
dieField.input.value = String(dieSides);
dieField.input.dispatchEvent(new Event("input", { bubbles: true }));
});
}
form.addEventListener("submit", event => {
event.preventDefault();
const bonus = dieField.getRaw();
if (!Number.isFinite(bonus)) return;
dialog.close();
update("Force-Empowered Self: Deflection (+" + bonus + " AC)", next => {
spendForcePoints(next, 1);
next.effects = next.effects.filter(e => normalizeName(e.name) !== "force-empowered self: deflection");
next.effects.push(conditionEntry("Force-Empowered Self: Deflection", bonus, false, {id: newID(), note: "+" + bonus + " AC", persistent: false, durationSpec: { anchor: "startOfOwnNextTurn" }, source: { kind: "classFeature", name: "Force-Empowered Self", className: "Sentinel" }}));
});
});
dialog.showModal();
dieField.input.focus();
}
function openSlowTimeDialog(trigger) {
const {profile,session}=_ca()||{};if(!profile)return;
const casting = castingStats(profile, session);
const step = classLevelStep(profile);
const kcLvl = multiclassScaledLevel(profile, session, "Sentinel", "Kinetic Combat");
const kcStep = kcLvl > 0 ? (classRecord("Sentinel")?.levelChanges?.[String(Math.min(20, kcLvl))] || step) : step;
const dieText = kcStep["Kinetic Combat"] || step["Kinetic Combat"] || "1d4";
const dieSides = parseNumericStat(dieText.replace(/^1?d/i, "")) || 4;
const slowTimeBypassRes = _combatActionBypass(session, "classFeature", "Force-Empowered Self", "Slow Time", "resources");
if (!slowTimeBypassRes && casting.forceTotalRemaining < 1) return;
const {dialog, form, body, note, confirm} = createModalFrame("Force-Empowered Self: Slow Time", trigger);
confirm.textContent = "Spend 1 Force Point";
note("No action required (when you move on your turn): spend 1 Force Point and roll your Kinetic Combat die (" + dieText + ") to increase your speed by 5 × the amount rolled until the end of your turn.");
const isSentinel20 = classLevelOf(profile, "Sentinel") >= 20;
if (isSentinel20) note("Center of the Force (once per turn): you can choose the maximum value (" + dieSides + ", +" + (dieSides * 5) + " ft) instead of rolling.");
for (const up of actionUpgradeNotes(profile, session, ["Force-Empowered Self", "Force-Empowered Self: Slow Time"])) note("Upgrade: " + up);
const curSpd = speedBreakdown(profile, session, conditionState(session, profile)).walk;
const dieField = createDieRollField(body, {
diceCount: 1,
dieSides,
multiplier: 5,
unit: "ft",
label: "Kinetic Combat die (" + dieText + ")",
impactPreview: (raw, total) => total ? ("Speed " + curSpd + " → " + (curSpd + total) + " ft · FP " + casting.forceTotalRemaining + " → " + (casting.forceTotalRemaining - 1)) : ("Current speed " + curSpd + " ft · Costs 1 FP"),
onChange: (raw, total) => { confirm.textContent = total ? ("Apply +" + total + " ft (1 FP)") : "Spend 1 Force Point"; }
});
if (isSentinel20) {
const maxBtn = appendText(body, "button", "Center of the Force: Choose max (" + dieSides + ")");
maxBtn.type = "button";
maxBtn.addEventListener("click", () => {
dieField.input.value = String(dieSides);
dieField.input.dispatchEvent(new Event("input", { bubbles: true }));
});
}
form.addEventListener("submit", event => {
event.preventDefault();
const feet = dieField.getTotal();
if (!Number.isFinite(feet)) return;
dialog.close();
update("Force-Empowered Self: Slow Time (+" + feet + " ft)", next => {
spendForcePoints(next, 1);
next.effects = next.effects.filter(e => normalizeName(e.name) !== "force-empowered self: slow time");
next.effects.push(conditionEntry("Force-Empowered Self: Slow Time", feet, false, {id: newID(), note: "+" + feet + " ft speed", persistent: false, durationSpec: { anchor: "endOfOwnTurn" }, source: { kind: "classFeature", name: "Force-Empowered Self", className: "Sentinel" }}));
});
});
dialog.showModal();
dieField.input.focus();
}
function openSecondWindDialog(trigger) {
  if (typeof openSecondWindDialogImpl === "function") return openSecondWindDialogImpl(trigger);
  if (typeof ensurePlaySurfaceLoaded === "function") return ensurePlaySurfaceLoaded().then(() => typeof openSecondWindDialogImpl === "function" ? openSecondWindDialogImpl(trigger) : null);
  return null;
}
function openSpendHitDieDialog(title, timingLabel, trigger) {
  if (typeof openSpendHitDieDialogImpl === "function") return openSpendHitDieDialogImpl(title, timingLabel, trigger);
  if (typeof ensurePlaySurfaceLoaded === "function") return ensurePlaySurfaceLoaded().then(() => typeof openSpendHitDieDialogImpl === "function" ? openSpendHitDieDialogImpl(title, timingLabel, trigger) : null);
  return null;
}
function openArchetypeRollDialog(title, timingLabel, dialogKind, formulaText, resourceKey, trigger) {
  if (typeof openArchetypeRollDialogImpl === "function") return openArchetypeRollDialogImpl(title, timingLabel, dialogKind, formulaText, resourceKey, trigger);
  if (typeof ensurePlaySurfaceLoaded === "function") return ensurePlaySurfaceLoaded().then(() => typeof openArchetypeRollDialogImpl === "function" ? openArchetypeRollDialogImpl(title, timingLabel, dialogKind, formulaText, resourceKey, trigger) : null);
  return null;
}
function applyDamage(session, profile, amount, type, weapon = false, opts = null) {
const c = conditionState(session, profile);
if (!amount || c.dead) return;
const isWeapon = Boolean(weapon || opts?.isWeapon || opts?.weapon);
const damageCtx = {
...(opts && typeof opts === "object" ? opts : {}),
isWeapon
};
const defEval = evaluateDefenseAgainstDamage(profile, session, type, damageCtx);
if (defEval) {
if (defEval.immune) return;
} else {
if (c.petrified && type === "poison") return;
const defProf = defenseProfile(profile, session);
const defImm = new Set((defProf.immunities || []).map(x => String(x).toLowerCase()));
if (c.immunities.has("all damage") || defImm.has("all") || defImm.has("all damage") || (typeof type === "string" && type && (c.immunities.has(type) || defImm.has(type.toLowerCase())))) return;
}
const effMods = activeEffectModifiers(profile, session);
let resisted;
let vulnerable;
if (defEval) {
resisted = Boolean(defEval.resisted);
vulnerable = Boolean(defEval.vulnerable);
} else {
const resList = resistanceNames(profile, session);
const hasAllRes = resList.includes("all") || (resList.includes("all (except psychic)") && type !== "psychic") || (resList.includes("all (except force)") && type !== "force");
resisted = type === true || hasAllRes || (c.petrified && type !== "true") || (typeof type === "string" && type && resList.includes(type));
const vulnList = defenseProfile(profile, session).vulnerabilities || [];
vulnerable = typeof type === "string" && type && vulnList.includes(type);
}
let total = amount + (isWeapon ? c.corroded : 0);

if (isWeapon) {
const tr = characterTraits(profile, session);
const arm = armorStats(profile, session);
let wepRed = 0;
if (tr.medHeavyArmorDmgReduction && arm.armor && (arm.armor.armor === "Medium" || arm.armor.armor === "Heavy") && !arm.armorNonproficient) {
wepRed += tr.medHeavyArmorDmgReduction;
}
if (wepRed > 0) total = Math.max(1, total - wepRed);
}
for (const dr of resolveDefenseEffects(profile, session).damageReductions || []) {
if (Array.isArray(dr.armorTiers) && dr.armorTiers.length) continue;
const types = (dr.damageTypes || ["all"]).map(x => String(x).toLowerCase());
const needsWeapon = typeof dr.condition === "string" && /\bweapons?\b/i.test(dr.condition);
if (needsWeapon && !isWeapon) continue;
const matches = types.includes("all") || (isWeapon && types.includes("weapon")) || (typeof type === "string" && types.includes(type.toLowerCase()));
const amtKey = String(dr.amount || "").trim().toLowerCase();
const amt = amtKey === "pb" ? (profile?.proficiency || 2)
: amtKey === "strmod" ? Math.max(0, modifier(effectiveScores(profile, session).Strength))
: Number(dr.amount);
if (matches && Number.isFinite(amt) && amt > 0) {
total = Math.max(Number.isFinite(dr.minDamage) ? dr.minDamage : 0, total - amt);
}
}
let applied = resisted ? Math.floor(total / 2) : total;
if (vulnerable) applied = applied * 2;
if (isWeapon && ["kinetic", "energy", "ion"].includes(type)) {
const soresuEntry = (session.effects || []).find(e => {
const cn = (lightsaberFormRule(e.name)?.name) || e.name;
return normalizeName(cn) === "soresu form" && !e.soresuUsed;
});
if (soresuEntry && applied > 0) {
applied = Math.floor(applied / 2);
soresuEntry.soresuUsed = true;
}
}
if (effMods.damageReduction > 0) {
applied = Math.max(0, applied - effMods.damageReduction);
}
if (isWeapon) {
const parryIdx = (session.effects || []).findIndex(e => normalizeName(e.name) === "parry");
if (parryIdx >= 0) {
const pVal = session.effects[parryIdx].value || 1;
applied = Math.max(0, applied - pVal);
session.effects.splice(parryIdx, 1);
}
}
if (defEval && defEval.damageThreshold > 0 && applied < defEval.damageThreshold) {
applied = 0;
}
if (!applied) return;
const prevTemp = Math.max(0, Number(session.temp) || 0);
const prevTempHpSource = prevTemp > 0 ? session.tempHpSource : null;
const absorbed = Math.min(applied, session.temp);
session.temp -= absorbed;
if (!session.temp) {
session.tempSource = "";
session.tempHpSource = null;
if (prevTemp > 0 && prevTempHpSource) {
endTempHpBoundEffectsIfDepleted(profile, session, prevTempHpSource, { reason: "expired", depletionKind: "depleted" });
}
session.effects = (session.effects || []).filter(e => normalizeName(e.name) !== "enhancement injection");
}
const prevHp = Number(session.hp) || 0;
delete session._lastZeroHpTrigger;
delete session._lastZeroHpPrompt;
delete session._lastInstantDeath;
const usesDeathSaves = typeof actorUsesDeathSaves === "function"
  ? actorUsesDeathSaves(profile, session)
  : true;
const hpLoss = applied - absorbed;
if (prevHp === 0 && applied > absorbed && !opts?.nonLethal) {
  session.knockedOut = false;
  const mh = hitPointMaximum(profile, session);
  if (mh > 0 && hpLoss >= mh) {
    if (usesDeathSaves) session.death = { successes: 0, failures: 3 };
    session._lastInstantDeath = { excessDamage: hpLoss, maxHp: mh, atZeroHp: true };
  } else if (usesDeathSaves) {
    const d = session.death || { successes: 0, failures: 0 };
    const st = Boolean(d.stabilized) || d.successes === 3;
    session.death = { successes: st ? 0 : (d.successes || 0), failures: Math.min(3, (st ? 0 : (d.failures || 0)) + 1) };
  }
}
session.hp = Math.max(0, prevHp - hpLoss);
let excessDamage = 0, maxHp = 0, killedOutright = false, autoStopperTriggered = false;
if (prevHp > 0 && session.hp === 0) {
excessDamage = Math.max(0, hpLoss - prevHp);
maxHp = hitPointMaximum(profile, session);
killedOutright = maxHp > 0 && excessDamage >= maxHp;
const stoppers = resolveZeroHpStoppers(profile, session);
const autoEligible = stoppers.readyAuto.filter(s => !killedOutright || s.allowMassiveDamage);
if (autoEligible.length > 0) {
autoStopperTriggered = true;
const s = autoEligible[0];
session.hp = 1;
if (s.resourceId) {
if (String(s.resourceId).startsWith("statblock:lim:")) {
const sbKey = String(s.resourceId).slice("statblock:lim:".length);
session.statblockState = session.statblockState || { rechargeSpent: {}, legendaryUsed: 0, limitedSpent: {}, componentHp: {} };
session.statblockState.limitedSpent = session.statblockState.limitedSpent || {};
session.statblockState.limitedSpent[sbKey] = (Number(session.statblockState.limitedSpent[sbKey]) || 0) + 1;
} else if (String(s.resourceId).startsWith("statblock:rech:")) {
const sbKey = String(s.resourceId).slice("statblock:rech:".length);
session.statblockState = session.statblockState || { rechargeSpent: {}, legendaryUsed: 0, limitedSpent: {}, componentHp: {} };
session.statblockState.rechargeSpent = session.statblockState.rechargeSpent || {};
session.statblockState.rechargeSpent[sbKey] = true;
} else {
session.spent = session.spent || {};
session.spent[s.resourceId] = (session.spent[s.resourceId] || 0) + 1;
}
}
if (s.consumeEffect) {
session.effects = (session.effects || []).filter(ef => normalizeName(ef.name) !== normalizeName(s.consumeEffect));
_clearRemovedDurationBoundTempHp(session, s.consumeEffect);
}
session._lastZeroHpTrigger = { name: s.name, source: s.source, note: s.note };
} else {
const promptEligible = stoppers.readyPrompt.filter(s => !killedOutright || s.allowMassiveDamage);
if (promptEligible.length > 0) {
session._lastZeroHpPrompt = {
stoppers: promptEligible,
preState: {
rage: session.rage ? { ...session.rage } : null,
concentration: session.concentration || ""
}
};
}
}
}
if (session.hp > 0) {
  session.knockedOut = false;
} else if (prevHp > 0 && session.hp === 0) {
  session.knockedOut = Boolean(opts?.nonLethal);
  if (usesDeathSaves && opts?.nonLethal) {
    session.death = { successes: 3, failures: 0 };
  } else if (killedOutright && !autoStopperTriggered && !opts?.nonLethal) {
    if (usesDeathSaves) {
      session.death = { successes: 0, failures: 3 };
    }
    session._lastInstantDeath = { excessDamage, maxHp, atZeroHp: false };
  }
}
const hasControlPain = Boolean(c?.controlPain);
if (applied > 0) {
const chMax = armorStats(profile, session).chargingMax || 0;
if (chMax > 0) {
session.spent = session.spent || {};
const curSpent = session.spent.armor_charging !== undefined ? session.spent.armor_charging : chMax;
if (curSpent > 0) session.spent.armor_charging = curSpent - 1;
}
}
if (!session.hp && !hasControlPain) {
endRage(session, { profile, reason: "end" });
endConcentration(session, "", { reason: "concentrationBreak", profile });
} else if (session.concentration && applied > 0) {
const concs = activeConcentrations(session);
const isDual = concs.length >= 2;
const combinedLevels = isDual
? concs.reduce((s, nm) => s + (Number(powerRule(nm)?.level) || 0), 0)
: 0;
const concDC = isDual
? Math.max(10 + combinedLevels, Math.floor(applied / 2))
: Math.max(10, Math.floor(applied / 2));
let conBonusStr = "";
const profForSave = profile || (typeof app !== "undefined" ? app?.character?.profile : null);
if (profForSave) {
const conSt = savingThrowTotal(profForSave, session, "Constitution");
conBonusStr = " " + (conSt.displayTotal || (formatToHitDisplay(conSt.total, conSt.saveBonusDice)));
}
session._lastConcentrationPrompt = (isDual ? "Dual Concentration (" + concs.join(" & ") + ")" : "Concentration (" + session.concentration + ")") + ": Constitution save" + conBonusStr + " vs DC " + concDC;
}
}
function recoverHP(session, amount, maximum, profile = null) {
const c = conditionState(session, profile);
if (c.dead || c.noHealing) return;
session.hp = Math.min(maximum, session.hp + (c.weakened ? Math.floor(amount / 2) : amount));
if (session.hp > 0) {
  session.death = { successes: 0, failures: 0 };
  session.knockedOut = false;
  delete session._lastInstantDeath;
}
}
function actionUseLabel(name, options) {
if (options.useLabel) return options.useLabel;
if (options.pressed === true) return "End";
if (/^Cast\b|^(Action|Bonus action|Reaction|Special \/ Triggered) power$/i.test(name)) return "Cast";
if (/^Spend\b/i.test(name)) return "Spend";
if (options.pressed === false) return "Activate";
return "Use";
}
function weaponSaveMode(rollMode) {
if (Boolean(rollMode.advantage) === Boolean(rollMode.disadvantage)) return "";
return rollMode.advantage ? "disadvantage" : "advantage";
}
function _weaponToHitDisplay(stats, extraPenalty = 0) {
return formatWeaponToHitDisplay(stats, extraPenalty);
if (!stats) return "+0";
if (!extraPenalty && stats.toHitDisplay) return String(stats.toHitDisplay);
return signed((Number(stats.toHit) || 0) - (Number(extraPenalty) || 0));
}
function _formatAttackBreakdownTerm(t, signedFn = signed) {
return formatWeaponAttackBreakdownTerm(t, signedFn);
return null;
}

function _buildWeaponBreakdownFactRows(model, profile, session) {
const f = model?.facts || {};
const mkLink = (label, src) => (src)
? createRuleLink(label, src, { profile, session })
: label;

const conjuredSourceFact = f.conjuredSource
? mkLink(f.conjuredSource.label, f.conjuredSource.source)
: "";
const grantedByFact = f.grantedBy
? (f.grantedBy.source ? mkLink(f.grantedBy.label, f.grantedBy.source) : f.grantedBy.label)
: "";
const loadedAmmoFact = f.loadedAmmo
? mkLink(f.loadedAmmo.name, f.loadedAmmo.source)
: "";

let enhFact = "";
if (Array.isArray(f.enhancements) && f.enhancements.length) {
const wrap = _agEl("span");
f.enhancements.forEach((enh, idx) => {
if (idx > 0) wrap.append(document.createTextNode("; "));
const link = createRuleLink(enh.name, enh.source, { profile, session });
wrap.append(link, document.createTextNode(enh.detail ? (" (" + enh.detail + ")") : ""));
});
enhFact = wrap;
}

let poisonFact = "";
if (Array.isArray(f.poisons) && f.poisons.length) {
const wrap = _agEl("span");
f.poisons.forEach((pois, idx) => {
if (idx > 0) wrap.append(document.createTextNode("; "));
const link = createRuleLink(pois.name, pois.source, { profile, session });
wrap.append(link, document.createTextNode(pois.detail ? (" — " + pois.detail) : ""));
});
poisonFact = wrap;
}

let minRollFact = "";
if (f.minRoll) {
if (f.minRoll.source) {
const wrap = _agEl("span");
wrap.append(document.createTextNode(f.minRoll.text + " · "), createRuleLink(f.minRoll.sourceName || f.minRoll.source, f.minRoll.source, { profile, session }));
minRollFact = wrap;
} else {
minRollFact = f.minRoll.text + (f.minRoll.sourceName ? (" (" + f.minRoll.sourceName + ")") : "");
}
}

let rollModeFact = "";
if (model?.rollMode && f.rollMode) {
const badge = _agEl("span", "weaponRollModeTag " + (model.rollMode.tone === "advantage" ? "is-advantage" : model.rollMode.tone === "disadvantage" ? "is-disadvantage" : "is-straight"), f.rollMode);
rollModeFact = badge;
}

return [
["Source", conjuredSourceFact],
["Granted by", grantedByFact],
["Trigger", f.grantedBy?.condition || ""],
["Roll mode", rollModeFact],
["Attack", f.attackNote || ""],
["Damage", f.damageNote || ""],
["Loaded ammo", loadedAmmoFact],
["Enhancement", enhFact],
["Applied poison", poisonFact],
["Proficiency", f.proficiency || ""],
["Minimum roll", minRollFact],
["Crit range", f.critRange || ""],
["Crit bonus", f.critBonus || ""]
];
}

function _renderWeaponBreakdownNotes(parent, notes, profile, session) {
const list = Array.isArray(notes) ? notes.filter(Boolean) : [];
if (!parent || !list.length) return false;
const appendNote = (el, txt) => {
const m = String(txt || "").match(/^([^:]{2,48}):\s+(.*)$/);
if (m) {
const linkEl = createRuleLink(m[1].trim(), m[1].trim(), { profile, session });
if (linkEl && linkEl.nodeType === 1) {
el.append(linkEl, document.createTextNode(": "));
if (typeof renderFormattedRuleText === "function") renderFormattedRuleText(el, m[2], { mode: "inline" });
else el.append(document.createTextNode(m[2]));
return;
}
}
if (typeof renderFormattedRuleText === "function") renderFormattedRuleText(el, txt, { mode: "inline" });
else el.append(document.createTextNode(txt));
};
if (list.length > 1) {
const ul = appendText(parent, "ul", "");
ul.className = "popoverNotesList weaponAttackNotes";
for (const part of list) {
const li = appendText(ul, "li", "");
appendNote(li, part);
}
} else {
const div = appendText(parent, "div", "");
div.className = "mathPopoverNote weaponAttackNotes";
appendNote(div, list[0]);
}
return true;
}

const _DOUBLE_ROLL_MODE_LABELS = Object.freeze({
advDoubleHit: "Double Hit",
disadvDoubleFail: "Double Fail",
disadvDoubleMiss: "Double Miss"
});
const _DOUBLE_ROLL_SIZE_LABELS = Object.freeze({
oneSizeLargerOrSelfIfLight: "target ≤ 1 size larger, or ≤ your size if light"
});

function _formatDoubleRollTriggerNote(drt, stats, profile, session) {
let raw = String(drt?.note || "").trim();
if (!raw) {
if (drt?.damageRollMode === "pmax") raw = "You have advantage on the weapon's damage roll.";
else if (drt?.damageRollMode === "pmin") raw = "You have disadvantage on the weapon's damage roll.";
else if (drt?.condition) raw = "Target becomes " + String(drt.condition).toLowerCase() + ".";
}
if (!raw) return "";
if (stats?.toHit !== null && stats?.toHit !== undefined && stats?.toHit !== "" && typeof stats.toHit !== "boolean" && Number.isFinite(Number(stats.toHit))) {
const dcVal = 8 + Number(stats.toHit);
raw = raw.replaceAll("{weaponAttackDC}", "DC " + dcVal);
}
raw = interpolateRuleTokens(raw, profile, session, { source: drt?.source || null });
return raw.trim();
}

function _groupWeaponDoubleRollTriggers(stats, profile, session, opts = {}) {
const list = Array.isArray(stats?.doubleRollTriggers) ? stats.doubleRollTriggers : [];
if (!list.length) return [];
const excludeDamageOnly = Boolean(opts && opts.excludeDamageOnly);
const groups = [];
const byKey = new Map();
for (const drt of list) {
if (!drt || typeof drt !== "object") continue;
if (excludeDamageOnly && drt.damageRollMode && !drt.condition && !drt.save && !drt.pushFt && !drt.pullFt) continue;
const srcName = String(drt.sourceName || drt.source?.name || "Double-roll trigger").trim();
const noteText = _formatDoubleRollTriggerNote(drt, stats, profile, session);
const sizeKey = String(drt.sizeLimit || "").trim();
const dmgMode = String(drt.damageRollMode || "").trim();
const key = [srcName.toLowerCase(), noteText.toLowerCase(), sizeKey.toLowerCase(), dmgMode].join("|");
let grp = byKey.get(key);
if (!grp) {
const sizeLabel = _DOUBLE_ROLL_SIZE_LABELS[sizeKey] || (sizeKey ? sizeKey : "");
grp = {
sourceName: srcName,
source: drt.source || srcName,
modes: [],
note: noteText,
sizeLimit: sizeLabel,
damageRollMode: dmgMode
};
byKey.set(key, grp);
groups.push(grp);
}
const modeLbl = _DOUBLE_ROLL_MODE_LABELS[drt.mode] || String(drt.mode || "Double Roll");
if (!grp.modes.includes(modeLbl)) grp.modes.push(modeLbl);
}
return groups;
}

function _renderWeaponDoubleRollTriggers(parent, stats, profile, session, opts = {}) {
const groups = _groupWeaponDoubleRollTriggers(stats, profile, session, opts);
if (!parent || !groups.length) return false;
const wrap = _agEl("div", "weaponDoubleRollSection");
const head = _agEl("div", "weaponDoubleRollHead");
const sbId = typeof SW5E_DOUBLE_ROLL_TRIGGERS_SOURCEBOOK_ID === "string"
? SW5E_DOUBLE_ROLL_TRIGGERS_SOURCEBOOK_ID
: "phb:7:using-ability-scores:double-roll-triggers";
const headingLink = createSourcebookLink("Double-roll triggers", sbId, { profile, session });
head.append(headingLink);
wrap.append(head);

const ul = _agEl("ul", "weaponDoubleRollList");
for (const grp of groups) {
const li = _agEl("li", "weaponDoubleRollItem");
const topLine = _agEl("div", "weaponDoubleRollMeta");
const srcEl = (grp.source)
? createRuleLink(grp.sourceName, grp.source, { profile, session })
: document.createTextNode(grp.sourceName);
topLine.append(srcEl);
const modePill = _agEl("span", "weaponDoubleRollMode", grp.modes.join(" / "));
topLine.append(modePill);
li.append(topLine);

const detailBits = [];
if (grp.sizeLimit) detailBits.push(grp.sizeLimit.charAt(0).toUpperCase() + grp.sizeLimit.slice(1));
if (grp.note) detailBits.push(grp.note);
if (detailBits.length) {
const desc = _agEl("div", "weaponDoubleRollNote");
const fullText = detailBits.join(" — ");
if (typeof renderFormattedRuleText === "function") renderFormattedRuleText(desc, fullText, { mode: "inline" });
else desc.textContent = fullText;
li.append(desc);
}
ul.append(li);
}
wrap.append(ul);
parent.append(wrap);
return true;
}

function _renderWeaponPropertiesSection(parent, model, stats) {
const mp = model?.properties;
if (!parent || !mp) return false;
const hasProps = Boolean(
(mp.list && mp.list.length && (typeof buildPropertyChips === "function" || typeof ensureCollectionsLoaded === "function")) ||
mp.illumination ||
mp.luminousSuppressed ||
(mp.outcomes && mp.outcomes.length) ||
mp.concentrationOutcome
);
if (!hasProps) return false;

const propWrap = appendText(parent, "div", "");
propWrap.className = "weaponPopoverProps";
if (mp.illumination) {
const { bright, dim } = mp.illumination;
appendText(propWrap, "p", "While activated: " + (bright ? bright + " ft bright light plus " : "") + dim + " ft dim light");
}
if (mp.luminousSuppressed) appendText(propWrap, "p", "Luminous suppressed");
for (const effect of mp.outcomes || []) {
appendText(propWrap, "p", effect.property + " · " + weaponOutcomeSummary(effect, stats));
}
if (mp.concentrationOutcome) {
const label = appendText(propWrap, "label", "Damage taken ");
const input = appendText(label, "input", "");
input.type = "number";
input.min = "1";
input.step = "1";
const output = appendText(propWrap, "p", "");
output.setAttribute("aria-live", "polite");
input.addEventListener("input", () => {
const dc = weaponConcentrationDC(mp.concentrationOutcome.params, input.valueAsNumber);
output.textContent = dc == null ? "" : "Constitution save DC " + dc;
});
}
if (mp.list && mp.list.length) {
const propDetail = _agEl("div", "swPropDetail");
propDetail.hidden = true;
if (typeof buildPropertyChips === "function") {
const chips = buildPropertyChips(mp.list, mp.category || "Weapon", propDetail, mp.light);
if (chips) propWrap.append(chips, propDetail);
} else if (typeof ensureCollectionsLoaded === "function") {
ensureCollectionsLoaded().then(loaded => {
if (loaded && typeof buildPropertyChips === "function" && propWrap.isConnected) {
const chips = buildPropertyChips(mp.list, mp.category || "Weapon", propDetail, mp.light);
if (chips) propWrap.append(chips, propDetail);
}
});
}
}
return true;
}
function resolveWeaponModeMetrics(option, stats, mode, extraPenalty = 0, damageChange = 0) {
const diceMult = option.onFailure?.diceMultiplier || 1;
const damage = damageNotation({ ...stats, dice: stats.dice * diceMult, bonus: stats.bonus + damageChange });
const dc = option.saveAbility
? (option.saveDC == null ? "DC unspecified" : "DC " + (option.key === "conversion"
? Math.min(8 + stats.toHit - extraPenalty, option.dcCap) : option.saveDC - extraPenalty))
: "";
const saveMode = weaponSaveMode(mode || {});
const inverted = saveMode ? " (" + saveMode + ")" : "";
return { diceMult, damage, dc, saveMode, inverted };
}
function weaponAttackSummary(option, stats, mode, extraPenalty = 0, damageChange = 0) {
const { damage, dc, saveMode, inverted } = resolveWeaponModeMetrics(option, stats, mode, extraPenalty, damageChange);
if (option.area) {
const range = stats.weaponProperties.rangeSpec?.text || stats.weaponProperties.range?.replace(/^range\s+/i, "");
return option.area.size + "-ft cube within range" + (range ? " (" + range + " ft)" : "") +
" · " + option.saveAbility + " save " + dc + " per creature · " + damage +
" on failure. Declare up to " + option.declaredTarget.count + " target before firing for on-hit effects on failure" +
(option.declaredTarget.invertRollMode && saveMode ? " and " + saveMode + " on its save" : "") + ".";
}
if (!option.saveAbility) {
if (option.noAttackRoll || stats.noAttackRoll) {
return [stats.noAttackRollLabel || "No attack roll", damage, option.note].filter(Boolean).join(" · ");
}
const extra = option.penetrateDistance
? ("Hit a second creature directly behind within " + option.penetrateDistance + " feet if the same roll hits, or reduce partial cover by " + (option.coverReductionSteps || 1) + " step")
: option.note;
return [_weaponToHitDisplay(stats, extraPenalty) + " to hit", damage, extra].filter(Boolean).join(" · ");
}
const results = [damage];
if (option.onFailure?.onHitEffects) results.push("on-hit effects");
const effect = option.onFailure?.effect;
if (effect === "firstAttackDisadvantage") results.push("disadvantage on the target’s first attack before the end of its next turn");
if (effect === "governingAbilityDamage") results.push(Math.max(0, stats.abilityMod) + " " + stats.type + " damage at the start of the target’s next turn");
if (effect === "preventHealing") results.push("the target cannot regain HP until the start of your next turn");
return option.saveAbility + " save " + dc + (option.invertRollMode ? inverted : "") +
" · On failure: " + results.join(" · ");
}
function weaponOutcomeSummary(effect, stats) {
const rule = effect.params;
if (rule.trigger === "onHit") {
const dcText = Number.isFinite(rule.dc) ? "DC " + rule.dc : "DC unspecified";
const failParts = [
rule.extraDamage ? "takes an additional " + rule.extraDamage + " damage" : "",
rule.condition ? "becomes " + rule.condition + (rule.conditionOfSource ? " of you" : "") + (rule.duration ? " " + rule.duration : "") : ""
].filter(Boolean).join(" and ");
return "On hit, you can force a " + rule.saveAbility + " save (" + dcText + "). On failure: " + failParts + ".";
}
if (rule.trigger === "criticalHit") {
const size = (stats.light ? rule.lightMaxSizeDifference : rule.maxSizeDifference) === 0
? "your size or smaller" : "at most one size larger than you";
return "On a critical hit against a creature holding an object (" + size + "), you can force a " +
rule.saveAbility + " save (DC " + (stats.toHit + rule.dcBonus) + "). On failure: " + rule.failure;
}
if (rule.trigger === "reducesToZero") {
return "On reducing a creature to 0 HP, it makes a " + rule.saveAbility + " save (" +
(Number.isFinite(rule.dc) ? "DC " + rule.dc : "DC unspecified") + "). On failure: " + rule.failure;
}
return rule.saveAbility + " save to maintain concentration: DC " + rule.dcFloor + " or the full damage taken, whichever is higher.";
}
function weaponAttackModeBrief(option, stats, mode, extraPenalty = 0, damageChange = 0) {
if (!option || !stats) return "";
const { diceMult, damage, dc, inverted } = resolveWeaponModeMetrics(option, stats, mode, extraPenalty, damageChange);
if (option.area) {
return [
option.area.size + "-ft cube",
option.saveAbility + " save " + dc,
damage + " on fail",
"1 declared target"
].join(" · ");
}
if (!option.saveAbility) {
if (option.noAttackRoll || stats.noAttackRoll) {
return [stats.noAttackRollLabel || "No attack roll", damage, option.note].filter(Boolean).join(" · ");
}
const extra = option.penetrateDistance
? ("2nd target ≤" + option.penetrateDistance + " ft behind or −" + (option.coverReductionSteps || 1) + " cover")
: option.note;
return [_weaponToHitDisplay(stats, extraPenalty) + " to hit", damage, extra].filter(Boolean).join(" · ");
}
const effect = option.onFailure?.effect;
let effectTag = "";
if (diceMult > 1) effectTag = diceMult + "× dice";
else if (effect === "firstAttackDisadvantage") effectTag = "disadvantage on next attack";
else if (effect === "governingAbilityDamage") effectTag = "+" + Math.max(0, stats.abilityMod) + " " + stats.type + " next turn";
else if (effect === "preventHealing") effectTag = "no HP regained until your next turn";
return [
option.saveAbility + " save " + dc + (option.invertRollMode ? inverted : ""),
damage + " on fail",
effectTag
].filter(Boolean).join(" · ");
}
function _showRoutedRidersInFreeAction() {
return Boolean(getShowRoutedRidersInFreeAction());
}

function _buildRoutedWeaponModalKeySet(profile, session) {
const keys = new Set();
if (_showRoutedRidersInFreeAction()) return keys;
for (const ga of resolveGrantedActions(profile, session)) {
if (!ga || !ga.routedToWeaponModal) continue;
if (ga.canonicalKey) keys.add(ga.canonicalKey);
if (ga.name) keys.add(normalizeName(ga.name));
if (ga.source?.name) keys.add(normalizeName(ga.source.name));
}
return keys;
}

function _showRoutedModalReactions() {
return Boolean(getShowRoutedModalReactions());
}

function _buildRoutedSaveModalReactionKeySet(profile, session) {
const keys = new Set();
if (_showRoutedModalReactions()) return keys;
for (const ga of resolveGrantedActions(profile, session)) {
if (!ga || !ga.routedReactionToSaveModal) continue;
if (ga.canonicalKey) keys.add(ga.canonicalKey);
if (ga.name) keys.add(normalizeName(ga.name));
if (ga.source?.name) keys.add(normalizeName(ga.source.name));
}
return keys;
}

function _showRoutedModalBonusActions() {
return Boolean(getShowRoutedModalBonusActions());
}

function _buildRoutedWeaponModalBonusKeySet(profile, session) {
const keys = new Set();
if (_showRoutedModalBonusActions()) return keys;
for (const ga of resolveGrantedActions(profile, session)) {
if (!ga || !ga.routedBonusToWeaponModal) continue;
if (ga.canonicalKey) keys.add(ga.canonicalKey);
if (ga.name) keys.add(normalizeName(ga.name));
}
return keys;
}

function _isBonusActionSpentForRider(profile, session, surf = null) {
if (session?.playerCombat?.active === true) {
const te = session.playerCombat.turnEconomy || null;
if (typeof resolveActorTurnEconomy === "function") {
const econ = resolveActorTurnEconomy(profile, session, te);
if (econ && typeof econ.bonusActionsRemaining === "number") return econ.bonusActionsRemaining <= 0;
}
if (te?.bonusActionUsed === true) return true;
return (Number(te?.bonusActionsSpent) || 0) >= Math.max(1, Number(te?.bonusActionsMax) || 1);
}
const gmTe = surf?.turnEconomy || null;
if (gmTe) {
if (typeof gmTe.bonusActionsRemaining === "number") return gmTe.bonusActionsRemaining <= 0;
if (gmTe.bonusActionUsed === true) return true;
if (typeof gmTe.bonusActionsSpent === "number") return gmTe.bonusActionsSpent >= Math.max(1, Number(gmTe.bonusActionsMax) || 1);
}
return false;
}

function _spendBonusActionForRider(next, rider) {
if (!rider?.consumesBonusAction) return;
if (next?.playerCombat?.active === true && typeof spendActorTurnSlotPure === "function") {
next.playerCombat.turnEconomy = spendActorTurnSlotPure(next.playerCombat.turnEconomy, "bonus").turnEconomy;
}
}

function _matchingTradeoffBaRiders(riderBuckets, opt) {
const list = riderBuckets?.onTradeoff;
if (!Array.isArray(list) || !list.length || !opt) return [];
const optKind = opt.tradeoffKind || opt.kind;
const optSource = normalizeName(opt.sourceName || opt.source?.name || "");
return list.filter(r => {
if (!r || !r.consumesBonusAction) return false;
if (r.requiresTradeoffKind && r.requiresTradeoffKind !== optKind) return false;
const rSource = normalizeName(r.sourceName || r.source?.name || "");
if (optSource && rSource) return rSource === optSource;
return Boolean(r.requiresTradeoffKind && r.requiresTradeoffKind === optKind);
});
}

function _isWeaponRiderActive(rider, session) {
if (!rider) return false;
if (rider.active) return true;
const tName = rider.grant?.toggleEffect?.name || rider.action?.grant?.toggleEffect?.name || "";
if (tName && normalizeName(tName) === "reckless attack" && session?.reckless) return true;
return false;
}

function _executeWeaponAttackRider(rider,profile,session,trigger,dialog,onDone){
if(!rider)return;
const _riderSurf =(dialog&&dialog._playSurfaceContext)
||(typeof getActivePlaySurface==="function"?getActivePlaySurface():null);
const mutateRider =(label,fn)=>{
if(_riderSurf?.hostAdapter&&typeof _riderSurf.hostAdapter.mutate==="function"){
_riderSurf.hostAdapter.mutate(label,fn);
}else if (typeof update === "function") {
update(label, fn);
}
};
if(rider.kind==="power"){
const activeSurf =(dialog&&dialog._playSurfaceContext)
||(typeof getActivePlaySurface==="function"?getActivePlaySurface():null);
const pName=rider.power?.name||rider.name;
if(dialog&&dialog.open)dialog.close();
if(activeSurf&&typeof activeSurf.hostAdapter?.onCastPower==="function"){
activeSurf.hostAdapter.onCastPower("all",trigger||null,{
powerName:pName,
profile:activeSurf.profile,
session:activeSurf.session,
handle:activeSurf.handle
});
return;
}
openCastChooser("all",trigger||null,pName);
return;
}
const ga=rider.action||null;
const ag=ga?.grant||rider.grant||{};
const title=rider.title||rider.name;
const interp=txt=>interpolateRuleTokens(txt,profile,session);

if(ag.toggleEffect?.name){
const tName=ag.toggleEffect.name;
const isReckless=normalizeName(tName)==="reckless attack";
const isActive=_isWeaponRiderActive(rider,session);
if(isActive){
mutateRider("Ended " + title,next=>{
next.effects =(next.effects||[]).filter(e=>normalizeName(e?.name)!==normalizeName(tName));
if(isReckless)next.reckless=false;
_clearRemovedDurationBoundTempHp(next,tName);
});
if(typeof onDone==="function")onDone();
return;
}
const linkedRes=ga?.linkedRes||null;
const costPool=String(ga?.cost?.pointPool||ga?.cost?.pool||"").toLowerCase();
const costAmt=Math.max(0,Number(ga?.cost?.amount)||0);
mutateRider("Activated " + title,next=>{
if(linkedRes?.id)next.spent[linkedRes.id]=(next.spent[linkedRes.id]||0)+ Math.max(1,costAmt||1);
else if(costPool==="force"&&costAmt > 0)spendForcePoints(next,costAmt);
else if(costPool==="tech"&&costAmt > 0)spendTechPoints(next,costAmt);
else if(costPool==="focus"&&costAmt > 0)next.spent.focus =(next.spent.focus||0)+ costAmt;
else if(costPool==="superiority"&&costAmt > 0)next.superiorityUsed =(next.superiorityUsed||0)+ costAmt;
_spendBonusActionForRider(next,rider);
next.effects =(next.effects||[]).filter(e=>normalizeName(e?.name)!==normalizeName(tName));
next.effects.push(conditionEntry(tName,1,false,{
id:newID(),
note:interp(ag.toggleEffect.note||rider.summary||""),
persistent:false,
fromActionGrant:true,
...(rider.source?{source:rider.source}:{}),
...(ag.toggleEffect.durationSpec||ag.durationSpec?{durationSpec:ag.toggleEffect.durationSpec||ag.durationSpec}:{}),
...(Array.isArray(ag.turnTriggers)&&ag.turnTriggers.length?{turnTriggers:ag.turnTriggers}:{})
}));
if(isReckless)next.reckless=true;
});
if(typeof onDone==="function")onDone();
return;
}

if(rider.sourceKind==="maneuver"){
const baseName=rider.source?.name||rider.name;
const f4=resolveManeuverFreeD4State(profile,session,baseName);
const freeD4Source=f4.freeD4Source||"";
const freeD4Fallback=Boolean(f4.freeD4Fallback);
const spec=SELF_STATE_MANEUVERS?SELF_STATE_MANEUVERS[normalizeName(baseName)]:null;
const needsRoll=Boolean(spec&&(spec.kind==="rolledEffect"||spec.kind==="rolledEffectPlusMod"||spec.kind==="rolledHeal"||spec.kind==="rolledTempHP"||spec.kind==="rolledAnnounce"));
if(needsRoll){
openManeuverRollDialog(title,baseName,trigger||null,freeD4Fallback,rider.summary,freeD4Source,onDone);
return;
}
const freeArg=freeD4Fallback?freeD4Source:false;
const prefix=freeArg==="superiorityMastery"?"Used maneuver (Superiority Mastery d4) · "
:freeArg==="splashFighter"?"Used maneuver (Splashclass d4) · "
:freeArg?"Used maneuver (Knowledge Unbound d4) · ":"Used maneuver · ";
mutateRider(prefix + title,(next,prof)=>{
if(typeof applyManeuverState==="function")applyManeuverState(next,prof,baseName,1,true,freeArg);
else next.superiorityUsed =(next.superiorityUsed||0)+ 1;
_spendBonusActionForRider(next,rider);
});
if(typeof onDone==="function")onDone();
return;
}

const costPool=String(ga?.cost?.pointPool||ga?.cost?.pool||"").toLowerCase();
const costAmt=Math.max(0,Number(ga?.cost?.amount)||0);
const rawCostMaxAmt=ga?.cost?.maxAmount;
const interpCostMax=(typeof rawCostMaxAmt==="string"&&rawCostMaxAmt.trim())
? Number(interp(rawCostMaxAmt))
: Number(rawCostMaxAmt);
const costMaxAmt=Math.max(costAmt,(Number.isFinite(interpCostMax)&&interpCostMax>costAmt)?Math.trunc(interpCostMax):costAmt);
const hasVariablePool=Boolean(ga?.cost?.variable&&costPool&&costMaxAmt > costAmt);
if(hasVariablePool&&(costPool==="force"||costPool==="tech"||costPool==="focus")){
const poolRem=Number(ga?.pointPoolRem??rider.remaining)||0;
const spendCap=Math.min(costMaxAmt,poolRem);
const poolLabel=costPool==="force"?"Force":costPool==="tech"?"Tech":"Focus";
const hasBrutalStrikes=Boolean(
costPool==="force"&&
(resolveDefenseEffects(profile,session).combatTraits||[]).some(ct=>ct.kind==="brutalStrikes")
);
const dicePerPt=String(ag.cost?.dicePerPoint||ga?.cost?.dicePerPoint||"");
const dm=dicePerPt.match(/^(\d+)d(\d+)$/i);
const commitSpend=n=>{
const diceNote=dm?("+" +(Number(dm[1])* n)+ "d" + dm[2]+ " · "):"";
const brutalNote=hasBrutalStrikes?(" · +" +(2 * n)+ " temp HP"):"";
mutateRider(title + " (" + diceNote + n + " " + poolLabel + " point" +(n===1?"":"s")+ brutalNote + ")",next=>{
if(costPool==="force")spendForcePoints(next,n);
else if(costPool==="tech")spendTechPoints(next,n);
else if(costPool==="focus")next.spent.focus =(next.spent.focus||0)+ n;
if(hasBrutalStrikes){
if(typeof setSessionTempHp==="function")setSessionTempHp(next,2 * n,{name:"Brutal Strikes",effectName:"Brutal Strikes",durationBound:false});
else if((2 * n)>(next.temp||0)){next.temp=2 * n;next.tempSource="Brutal Strikes";}
}
_spendBonusActionForRider(next,rider);
});
if(typeof onDone==="function")onDone(n);
};
if(spendCap<=costAmt){
commitSpend(Math.max(1,costAmt));
return;
}
const{dialog:subDlg,form:subForm,body:subBody,note:subNote,confirm:subConfirm}= createModalFrame(title,trigger||null,{size:"compact"});
let chosen=Math.max(1,costAmt);
const fmtBtn=n=>"Spend " + n + " " + poolLabel + " Point" +(n===1?"":"s")+(dm?(" (+" +(Number(dm[1])* n)+ "d" + dm[2]+(hasBrutalStrikes?(" · +" +(2 * n)+ " temp HP"):"")+ ")"):"");
subConfirm.textContent=fmtBtn(chosen);
subNote("Spend " + costAmt + " to " + spendCap + " " + poolLabel + " points." +(hasBrutalStrikes?" Brutal Strikes: minimum 3 per d8 and +2 temporary HP per point spent.":""));
const pills=appendText(subBody,"div","");
pills.className="row wrap";
for(let n=Math.max(1,costAmt);n<=spendCap;n++){
const p=appendText(pills,"button",n + " " + poolLabel + " point" +(n===1?"":"s")+(dm?(" (+" +(Number(dm[1])* n)+ "d" + dm[2]+(hasBrutalStrikes?(" · +" +(2 * n)+ " temp HP"):"")+ ")"):""));
p.type="button";
p.className="swPropChip";
p.setAttribute("aria-pressed",String(n===chosen));
p.addEventListener("click",()=>{
chosen=n;
for(const b of pills.querySelectorAll("button"))b.setAttribute("aria-pressed",String(b===p));
subConfirm.textContent=fmtBtn(n);
});
}
subForm.addEventListener("submit",e=>{
e.preventDefault();
subDlg.close();
commitSpend(chosen);
});
subDlg.showModal();
return;
}

const linkedRes=ga?.linkedRes||null;
if(linkedRes?.id||(costPool&&costAmt > 0)){
const spendAmt=Math.max(1,costAmt||1);
mutateRider(title +(rider.costLabel&&rider.costLabel!=="Free"?(" · " + rider.costLabel):""),next=>{
if(linkedRes?.id)next.spent[linkedRes.id]=(next.spent[linkedRes.id]||0)+ spendAmt;
else if(costPool==="force")spendForcePoints(next,spendAmt);
else if(costPool==="tech")spendTechPoints(next,spendAmt);
else if(costPool==="focus")next.spent.focus =(next.spent.focus||0)+ spendAmt;
else if(costPool==="superiority")next.superiorityUsed =(next.superiorityUsed||0)+ spendAmt;
else if(costPool==="hitdice"){
for(let i=0;i < spendAmt;i++){
if(typeof spendAnyHitDie==="function")spendAnyHitDie(next,profile);
else next.hitDice=Math.max(0,(next.hitDice||0)- 1);
}
}
_spendBonusActionForRider(next,rider);
});
if(typeof onDone==="function")onDone();
return;
}

if(rider.consumesBonusAction){
mutateRider("Used " + title + " (Bonus Action)",next=>{
_spendBonusActionForRider(next,rider);
});
if(typeof onDone==="function")onDone(true);
return;
}

notice=title +(rider.summary?(" · " + rider.summary):"");
render();
if(typeof onDone==="function")onDone(false);
}

function _formatContestedCheckLine(cc) {
if (!cc || typeof cc !== "object") return "";
let actorPart = "";
if (Array.isArray(cc.actorSkillOptions) && cc.actorSkillOptions.length) {
actorPart = cc.actorSkillOptions.map(o => {
const ab = o.ability ? (o.ability + " ") : "";
const disp = o.display ? (" " + o.display) : "";
return ab + (o.skill || "") + disp;
}).filter(Boolean).join(" / ");
} else if (cc.actorSkill) {
const ab = cc.actorAbility ? (cc.actorAbility + " ") : "";
const disp = cc.actorBonusDisplay ? (" " + cc.actorBonusDisplay) : "";
actorPart = ab + cc.actorSkill + disp;
} else if (cc.actorAbility) {
const disp = cc.actorBonusDisplay ? (" " + cc.actorBonusDisplay) : "";
actorPart = cc.actorAbility + disp;
}
const oppPart = cc.opponentLabel || (Array.isArray(cc.opponentSkills) && cc.opponentSkills.length ? cc.opponentSkills.join(" or ") : (cc.opponentAbility || ""));
let line = actorPart ? ("Contest: " + actorPart + (oppPart ? (" vs " + oppPart) : "")) : (oppPart ? ("Contest vs " + oppPart) : "");
if (line && cc.opponentAdvantageCondition) line += " · Target has advantage — " + cc.opponentAdvantageCondition;
return line;
}

function _formatContestedFailPreview(cc) {
if (!cc || typeof cc !== "object") return "";
return [
cc.onFailEndEffect ? ("Ends " + cc.onFailEndEffect) : "",
cc.onFailCondition ? ("Applies " + cc.onFailCondition) : "",
cc.onFailEffect || "",
cc.cooldownNote ? ("Cooldown: " + cc.cooldownNote) : ""
].filter(Boolean).join(" · ");
}

function _applyContestedFailConsequences(rider, next, profile) {
const cc = rider?.contestedCheck || rider?.grant?.contestedCheck || rider?.action?.contestedCheck || null;
if (!cc || !next) return false;
let mutated = false;
if (cc.onFailEndEffect) {
const targetNorm = normalizeName(cc.onFailEndEffect);
const beforeLen = Array.isArray(next.effects) ? next.effects.length : 0;
if (beforeLen > 0) {
next.effects = next.effects.filter(e => normalizeName(e?.name) !== targetNorm);
if (next.effects.length !== beforeLen) mutated = true;
}
}
if (cc.onFailCondition) {
const condName = String(cc.onFailCondition).trim();
if (condName) {
if (!Array.isArray(next.effects)) next.effects = [];
const hasCond = next.effects.some(e => normalizeName(e?.name) === normalizeName(condName));
if (!hasCond) {
next.effects.push(conditionEntry(condName, 1, false, {
id: newID(),
note: "Failed contested check (" + (rider.name || rider.title || "Contest") + ")",
persistent: false,
fromActionGrant: true,
...(rider.source ? { source: rider.source } : {})
}));
mutated = true;
}
}
}
return mutated;
}

function _applyWeaponRiderInTransaction(rider, next, profile, opts = {}) {
if (!rider || !next) return false;
const ga = rider.action || null;
const ag = ga?.grant || rider.grant || {};
const interp = txt => interpolateRuleTokens(txt, profile, next);

const contestFailed = opts && opts.contestOutcome === "failed";

// 1. Toggleable pre-attack / stance rider (e.g. Reckless Attack, Vow of the Limber, Maximum Output)
if (ag.toggleEffect?.name && !contestFailed) {
const tName = ag.toggleEffect.name;
const isReckless = normalizeName(tName) === "reckless attack";
if (_isWeaponRiderActive(rider, next)) return false;
const linkedRes = ga?.linkedRes || null;
const costPool = String(ga?.cost?.pointPool || ga?.cost?.pool || "").toLowerCase();
const costAmt = Math.max(0, Number(ga?.cost?.amount) || 0);
if (linkedRes?.id) next.spent[linkedRes.id] = (next.spent[linkedRes.id] || 0) + Math.max(1, costAmt || 1);
else if (costPool === "force" && costAmt > 0) spendForcePoints(next, costAmt);
else if (costPool === "tech" && costAmt > 0) spendTechPoints(next, costAmt);
else if (costPool === "focus" && costAmt > 0) next.spent.focus = (next.spent.focus || 0) + costAmt;
else if (costPool === "superiority" && costAmt > 0) next.superiorityUsed = (next.superiorityUsed || 0) + costAmt;
next.effects = (next.effects || []).filter(e => normalizeName(e?.name) !== normalizeName(tName));
next.effects.push(conditionEntry(tName, 1, false, {
id: newID(),
note: interp(ag.toggleEffect.note || rider.summary || ""),
persistent: false,
fromActionGrant: true,
...(rider.source ? { source: rider.source } : {}),
...(ag.toggleEffect.durationSpec || ag.durationSpec ? { durationSpec: ag.toggleEffect.durationSpec || ag.durationSpec } : {}),
...(Array.isArray(ag.turnTriggers) && ag.turnTriggers.length ? { turnTriggers: ag.turnTriggers } : {})
}));
if (isReckless) next.reckless = true;
return true;
}

// 2. Maneuver rider
if (rider.sourceKind === "maneuver") {
const baseName = rider.source?.name || rider.name;
const f4 = resolveManeuverFreeD4State(profile, next, baseName);
const freeArg = f4.freeD4Fallback ? (f4.freeD4Source || true) : false;
if (typeof applyManeuverState === "function") applyManeuverState(next, profile, baseName, 1, true, freeArg);
else if (!freeArg) next.superiorityUsed = (next.superiorityUsed || 0) + 1;
return true;
}

// 3. Fixed resource / point-pool / Hit Die spend
const linkedRes = ga?.linkedRes || null;
const costPool = String(ga?.cost?.pointPool || ga?.cost?.pool || "").toLowerCase();
const costAmt = Math.max(0, Number(ga?.cost?.amount) || 0);
if (linkedRes?.id || (costPool && costAmt > 0)) {
const spendAmt = Math.max(1, costAmt || 1);
if (linkedRes?.id) next.spent[linkedRes.id] = (next.spent[linkedRes.id] || 0) + spendAmt;
else if (costPool === "force") spendForcePoints(next, spendAmt);
else if (costPool === "tech") spendTechPoints(next, spendAmt);
else if (costPool === "focus") next.spent.focus = (next.spent.focus || 0) + spendAmt;
else if (costPool === "superiority") next.superiorityUsed = (next.superiorityUsed || 0) + spendAmt;
else if (costPool === "hitdice") {
for (let i = 0; i < spendAmt; i++) {
if (typeof spendAnyHitDie === "function") spendAnyHitDie(next, profile);
else next.hitDice = Math.max(0, (next.hitDice || 0) - 1);
}
}
if (contestFailed) _applyContestedFailConsequences(rider, next, profile);
return true;
}
if (contestFailed) return _applyContestedFailConsequences(rider, next, profile);
return false;
}

function _isZeroCostToggleablePostRider(rider) {
if (!rider || rider.kind === "power" || rider.sourceKind === "maneuver" || rider.consumesBonusAction) return false;
const ga = rider.action || null, ag = ga?.grant || rider.grant || {};
if (ag.toggleEffect?.name || ga?.linkedRes?.id) return false;
const pool = String(ga?.cost?.pointPool || ga?.cost?.pool || "").toLowerCase();
const amt = Math.max(0, Number(ga?.cost?.amount) || 0), maxAmt = Math.max(amt, Number(ga?.cost?.maxAmount) || 0);
return !(pool && (amt > 0 || maxAmt > 0));
}

function _extractRiderDamageTypeOptions(r){const o=[],s=new Set();for(const au of(Array.isArray(r?.actionUpgrades)?r.actionUpgrades:r?.action?.actionUpgrades||[])){for(const x of(Array.isArray(au?.damageTypeOptions)?au.damageTypeOptions:[])){const b=typeof x==="object"&&x,id=String(b?(x.id||x.overrideDamageType||x.damageType||""):(x||"")).trim(),lb=b?String(x.label||x.overrideDamageType||x.damageType||id).trim():(id?id[0].toUpperCase()+id.slice(1).toLowerCase():""),k=normalizeName(id);if(!id||!lb||s.has(k))continue;s.add(k);o.push({id,label:lb,overrideDamageType:String(b?x.overrideDamageType||"":id).trim().toLowerCase(),damageType:String(b?x.damageType||"":id).trim().toLowerCase(),summary:b?String(x.summary||"").trim():""});}}return o;}
const _matchRiderDt=(o,v)=>{const c=String(v||"").trim().toLowerCase();return Boolean(c&&(normalizeName(o.id)===normalizeName(c)||o.overrideDamageType===c||o.damageType===c));};

function _renderWeaponRiderRow(listEl, rider, pLive, sLive, trigger, dialog, opts = {}) {
const mode = opts.mode || "execute", isIncludeMode = mode === "include";
const isToggle = Boolean(rider.kind === "actionGrant" && (rider.grant?.toggleEffect?.name || rider.action?.grant?.toggleEffect?.name));
const isActive = _isWeaponRiderActive(rider, sLive), isIncluded = Boolean(opts.isIncluded && !isActive);
const _riderSurf = (dialog && dialog._playSurfaceContext) || (typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null);
const bonusBlocked = Boolean(rider.consumesBonusAction && !isActive && !isIncluded && _isBonusActionSpentForRider(pLive, sLive, _riderSurf));
const isBlocked = (!rider.available || bonusBlocked) && !isActive && !isIncluded, rTitle = rider.title || rider.name;
const mk = (parent, tag, cls, txt = "") => { const n = appendText(parent, tag, txt); if (cls) n.className = cls; return n; };

const row = mk(listEl, "div", "weaponRiderRow" + (isActive ? " is-active" : "") + (isIncluded ? " is-included" : "") + (isBlocked ? " is-unavailable" : ""));
row.dataset.riderKey = rider.canonicalKey || "";
row.dataset.riderPhase = rider.phase || "";
row.dataset.riderKind = rider.kind || "actionGrant";

const main = mk(row, "div", "weaponRiderMain"), head = mk(main, "div", "weaponRiderHead");
const titleBtn = mk(head, "button", "ruleLink weaponRiderTitle", rTitle);
titleBtn.type = "button";
titleBtn.addEventListener("click", ev => {
const src = rider.source || { kind: rider.sourceKind || "feature", name: rider.sourceName || rider.name };
if (openRuleElement(src, ev.currentTarget, { profile: pLive, session: sLive })) return;
showInfo(rTitle, [["Phase", opts.phaseLabel || "Weapon attack"]], rider.summary || "");
});

if (isActive) mk(head, "span", "weaponRiderStatePill is-active", "Active");
else if (isIncluded) mk(head, "span", "weaponRiderStatePill is-included", "Included");
if (rider.consumesBonusAction) {
const baBadge = mk(head, "span", "weaponRiderCost" + (bonusBlocked ? " is-empty" : ""), "Bonus Action");
baBadge.dataset.riderBonusActionBadge = "true";
}
if (rider.costLabel && rider.costLabel !== "Free" && normalizeName(rider.costLabel) !== "bonus action") mk(head, "span", "weaponRiderCost" + (isBlocked ? " is-empty" : ""), rider.costLabel);
if (rider.summary) mk(main, "div", "weaponRiderSummary", rider.summary);
const cc = rider.contestedCheck || rider.grant?.contestedCheck || rider.action?.contestedCheck || null;
const ccLine = cc ? _formatContestedCheckLine(cc) : "";
if (ccLine) {
const ccEl = mk(main, "div", "weaponRiderSummary", ccLine);
ccEl.dataset.contestCheckInfo = "true";
}
if (cc && (isIncluded || isActive) && typeof opts.onSelectContestOutcome === "function") {
const rKey = rider.canonicalKey || rider.id || rider.name || "";
const curOutcome = opts.contestOutcome === "succeeded" || opts.contestOutcome === "failed" ? opts.contestOutcome : "";
const choiceWrap = mk(main, "div", "weaponQuickToggles row wrap");
choiceWrap.setAttribute("role", "group");
choiceWrap.setAttribute("aria-label", "Contested check outcome for " + rTitle);
choiceWrap.dataset.contestChoiceGroup = rKey;
for (const [val, label] of [["succeeded", "Succeeded"], ["failed", "Failed"]]) {
const cBtn = mk(choiceWrap, "button", "swPropChip", label);
cBtn.type = "button";
cBtn.dataset.contestRiderKey = rKey;
cBtn.dataset.contestOutcome = val;
cBtn.setAttribute("aria-pressed", String(curOutcome === val));
cBtn.addEventListener("click", () => opts.onSelectContestOutcome(rider, curOutcome === val ? "" : val));
}
if (!curOutcome) {
const pendEl = mk(main, "div", "weaponRiderReason", "Choose Succeeded or Failed to resolve this contested check.");
pendEl.dataset.contestPendingCue = "true";
} else if (curOutcome === "failed") {
const failTxt = _formatContestedFailPreview(cc);
if (failTxt) {
const failEl = mk(main, "div", "weaponRiderReason", "Failed: " + failTxt);
failEl.dataset.contestFailPreview = "true";
}
}
}
const dtOpts=_extractRiderDamageTypeOptions(rider);
if(dtOpts.length&&(isIncluded||isActive)&&typeof opts.onSelectDamageTypeOption==="function"){
const rKey=rider.canonicalKey||rider.id||rider.name||"",cur=opts.selectedDamageTypeOption||"",act=dtOpts.find(o=>_matchRiderDt(o,cur))||null;
const w=mk(main,"div","weaponQuickToggles row wrap");w.setAttribute("role","group");w.setAttribute("aria-label","Damage type variant for "+rTitle);w.dataset.upgradeChoiceGroup=rKey;
const mkB=(id,lbl,sel)=>{const b=mk(w,"button","swPropChip",lbl);b.type="button";b.dataset.upgradeChoiceId=id;b.dataset.upgradeRiderKey=rKey;b.setAttribute("aria-pressed",String(sel));b.addEventListener("click",()=>opts.onSelectDamageTypeOption(rider,sel&&id?"":id));};
mkB("","Default",!act);for(const o of dtOpts)mkB(o.id,o.label,act===o);
if(act?.summary){const e=mk(main,"div","weaponRiderSummary",act.summary);e.dataset.upgradeChoiceSummary="true";}
}
if (bonusBlocked) {
const brEl = mk(main, "div", "weaponRiderReason", "Bonus action already spent");
brEl.dataset.riderBonusBlocked = "true";
} else if (isBlocked && rider.disabledReason) {
mk(main, "div", "weaponRiderReason", rider.disabledReason);
}

const actions = mk(row, "div", "weaponRiderActions");
if (isIncludeMode && !isActive) {
const lbl = isIncluded ? "Included" : "Include";
const actBtn = mk(actions, "button", "weaponRiderActionBtn is-toggle" + (isIncluded ? " is-included" : ""), lbl);
actBtn.type = "button"; actBtn.disabled = isBlocked;
actBtn.setAttribute("aria-label", lbl + " " + rTitle);
actBtn.setAttribute("aria-pressed", String(isIncluded));
actBtn.addEventListener("click", () => { if (typeof opts.onToggleInclude === "function") opts.onToggleInclude(rider); });
return row;
}
if (isIncluded && (opts.disableAfterApplied || !rider.available)) {
const incBtn = mk(actions, "button", "weaponRiderActionBtn is-toggle is-included", "Included");
incBtn.type = "button"; incBtn.disabled = true;
incBtn.setAttribute("aria-label", "Included " + rTitle);
incBtn.setAttribute("aria-pressed", "true");
return row;
}

const btnLabel = rider.kind === "power" ? "Cast" : (isToggle ? (isActive ? "End" : "Activate") : (rider.freeD4Fallback ? "Free d4" : "Use"));
const actBtn = mk(actions, "button", "weaponRiderActionBtn" + (isToggle ? (isActive ? " is-active" : " is-toggle") : ""), btnLabel);
actBtn.type = "button"; actBtn.disabled = isBlocked;
actBtn.setAttribute("aria-label", btnLabel + " " + rTitle);
if (isToggle) actBtn.setAttribute("aria-pressed", String(isActive));
actBtn.addEventListener("click", ev => {
if (typeof opts.beforeExecute === "function") opts.beforeExecute(rider);
_executeWeaponAttackRider(rider, pLive, sLive, ev.currentTarget, dialog, didMutate => {
const spendAmount = (typeof didMutate === "number" && Number.isFinite(didMutate) && didMutate > 0) ? Math.trunc(didMutate) : undefined;
if (typeof opts.onExecuted === "function") opts.onExecuted(rider, didMutate !== false, spendAmount);
});
});
return row;
}

function buildStatblockWeaponAttackStats(item, profile, session) {
const a = item?.attack;
if (!a || typeof a !== "object") return null;
const st = computeStatblockAttackStats(item, profile, session);
const kLow = String(a.kind || "").toLowerCase();
const isR = kLow.includes("ranged") || Boolean(a.ranged);
const isU = kLow.includes("unarmed") || Boolean(a.unarmed);
const isM = !isR;
const hits = Array.isArray(a.hits) ? a.hits : [];
const h0 = hits[0] || null;
const type = String(h0?.damageType || "").trim();
let dice = 0;
let die = 0;
let bonus = 0;
const extraDice = [];
const parseF = f => parseDiceFormula(String(f || ""), { allowSuffix: true });
if (h0?.formula) {
try {
const p = parseF(h0.formula);
if (p?.terms?.length) {
dice = Number(p.terms[0].count) || 0;
die = Number(p.terms[0].die) || 0;
bonus = Number(p.bonus) || 0;
for (let i = 1; i < p.terms.length; i++) {
const t = p.terms[i];
if (t?.count > 0 && t?.die > 0) {
extraDice.push({ dice: t.count + "d" + t.die, damageType: type, source: item.name || "Attack" });
}
}
} else if (p) {
bonus = Number(p.bonus) || 0;
}
} catch { /* ignore malformed formula */ }
}
for (let i = 1; i < hits.length; i++) {
const h = hits[i];
const f = String(h?.formula || "").trim();
if (f) {
extraDice.push({ dice: f, damageType: String(h.damageType || "").trim(), source: item.name || "Attack" });
}
}
for (const xd of (st?.extraDice || [])) {
if (xd?.dice) extraDice.push(xd);
}
const dmgB = st && Number.isFinite(st.damageBonus) ? st.damageBonus : 0;
const rawHit = st && Number.isFinite(st.baseToHit)
? st.baseToHit
: (Number.isFinite(Number(a.toHit)) ? Number(a.toHit) : 0);
const finHit = st && Number.isFinite(st.toHit) ? st.toHit : rawHit;
const attackBreakdown = [
{ label: "Statblock", value: rawHit },
...(st?.attackBreakdown || []).filter(Boolean)
];
const damageBreakdown = [
...(bonus ? [{ label: a.ability ? String(a.ability).slice(0, 3).toUpperCase() : "Base", value: bonus }] : []),
...(st?.damageBreakdown || []).filter(t => t?.value),
...extraDice.map(xd => ({
label: xd.source || "Bonus",
dice: xd.dice,
damageType: xd.damageType || "",
...(xd.sourceObj ? { source: xd.sourceObj } : {})
}))
];
const bDice = Math.max(0, Number(st?.brutalDice) || 0);
const notes = Array.isArray(st?.modifiers) ? [...new Set(st.modifiers.filter(Boolean))] : [];
if (bDice > 0) {
const bn = (st?.brutalDiceSources || []).map(s => s?.label).filter(Boolean);
notes.push((bn.length ? bn.join(", ") : "Brutal Critical") + ": +" + bDice + " weapon " + (bDice === 1 ? "die" : "dice") + " on crit");
}
for (const rr of (st?.rerollRules || [])) {
if (rr?.note || rr?.label) {
notes.push((rr.label ? rr.label + ": " : "") + (rr.note || ("Reroll " + (rr.maxVal || 2) + " or lower")));
}
}
for (const ac of (st?.autoCritConditions || [])) {
if (ac) notes.push("Auto-crit vs " + (typeof ac === "string" ? ac : (ac.condition || ac.label || "target")));
}
const propList = [
...(a.finesse ? ["Finesse"] : []),
...(a.reach && String(a.reach).trim() !== "5 ft." ? ["Reach " + String(a.reach).trim()] : []),
...(a.range ? ["Range " + String(a.range).trim()] : [])
];
return {
name: item.name || "Attack",
toHit: finHit,
toHitDisplay: st?.toHitDisplay
? String(st.toHitDisplay)
: (formatToHitDisplay(finHit, st?.attackBonusDice || [])),
attackBonusDice: st?.attackBonusDice || [],
attackBreakdown,
damageBreakdown,
dice,
baseDice: dice,
die,
bonus: bonus + dmgB,
type,
extraDice,
critMin: st && Number.isFinite(st.critMin) ? st.critMin : 20,
critDice: bDice,
brutalDice: bDice,
brutalDiceSources: st?.brutalDiceSources || [],
rerollRules: st?.rerollRules || [],
autoCritConditions: st?.autoCritConditions || [],
ability: a.ability || (isR ? "Dexterity" : "Strength"),
abilityMod: bonus,
proficient: true,
ranged: isR,
isRanged: isR,
melee: isM,
isMelee: isM,
unarmed: isU,
isUnarmed: isU,
finesse: Boolean(a.finesse),
reach: a.reach || "",
range: a.range || "",
notes,
weaponProperties: {
list: propList,
modes: [],
outcomes: [],
category: isR ? "Ranged Attack" : "Melee Attack",
reloadCap: 0
}
};
}

function openStatblockWeaponAttack(trigger, item, profile, session, opts = {}) {
const stats = buildStatblockWeaponAttackStats(item, profile, session);
if (!stats) return;
const synItem = {
id: "sb:" + (normalizeName(item?.name || "attack")),
name: item?.name || "Attack",
isStatblockAttack: true,
statblockAction: item,
unarmed: Boolean(stats.unarmed),
source: item?.source || null,
modifiedByTraits: Array.isArray(item?.modifiedByTraits) ? item.modifiedByTraits : null
};
const grantedBy = (item?.synthesizesAction || item?.synthesizedFromTrait)
? { label: item.source?.name || item.name, source: item.source || { kind: "statblock", name: item.name } }
: (opts.grantedBy || null);
openWeaponAttack(trigger, profile, session, synItem, stats, opts.phase || "action", false, { ...opts, grantedBy });
}

function openWeaponAttack(trigger,profile,session,item,stats,phase,trackFirstAttack,extraOpts=null) {
const weaponName=item?.name||"Unarmed strike";
const mk=(parent,tag,cls,txt="")=>{ const n=appendText(parent,tag,txt); if (cls) n.className=cls; return n; };
const getLiveActor=()=>{
const live=typeof resolvePlaySurfaceActor==="function"?resolvePlaySurfaceActor(profile,session) :null;
return{profile:live?.profile||profile,session:live?.session||session };
};
const activeSurf=typeof getActivePlaySurface==="function"?getActivePlaySurface() :null;
const mutateSurface = (label, fn, meta = null) => {
 if (activeSurf?.hostAdapter && typeof activeSurf.hostAdapter.mutate === "function") {
  return activeSurf.hostAdapter.mutate(label, fn, meta);
 } else if (typeof update === "function") {
  return update(label, fn, meta);
 }
 return null;
};
const getLiveStats=(pNow,sNow)=>{
if (!pNow||!sNow||phase==="offhand"||item?.conjured) return stats;
if (item?.isStatblockAttack&&item.statblockAction) {
return buildStatblockWeaponAttackStats(item.statblockAction,pNow,sNow)||stats;
}
const raging=Boolean(sNow?.rage);
if (item?.unarmed) return unarmedWeaponStats(pNow,raging,sNow)||stats;
if (item?.id) {
const liveItem=(sNow.equipped||[]).find(eq=>eq&&eq.id===item.id&&eq.equipped);
if (liveItem) return weaponStats(pNow,liveItem,raging,sNow)||stats;
}
return stats;
};

const{dialog,form,body,actions }=createModalFrame(weaponName + " attack",trigger,{ size:"reading" });
dialog.dataset.modalKind="weaponAttack";
if (activeSurf&&typeof bindDialogPlaySurfaceContext==="function") {
bindDialogPlaySurfaceContext(dialog, activeSurf);
}

const flowState=createWeaponAttackModalFlowState({
name:weaponName,phase:phase||"action",trackFirstAttack:Boolean(trackFirstAttack),
hasExternalCommit:typeof extraOpts?.onCommit==="function",threeStepFlow:true,grantedBy:extraOpts?.grantedBy||null
});
flowState.useHelpAdvantage=false;
const txState=typeof createWeaponAttackTransactionState==="function"?createWeaponAttackTransactionState():{
committed:false,activeStep:"prepare",step1Snapshot:null,step2Snapshot:null,step3Snapshot:null,
step1Mutations:0,step2Mutations:0,step3Mutations:0,undoCount:0,committedAttackCount:0
};
const popOneUndo=()=>{
if (activeSurf?.hostAdapter&&typeof activeSurf.hostAdapter.undo==="function") activeSurf.hostAdapter.undo();
else undo();
};
const rollbackToStep=(targetStep)=>{
if (targetStep==="outcome") {
let pops=0;
while (flowState.undoStack.length > 0) {
const top=flowState.undoStack[flowState.undoStack.length - 1];
if (top?.kind==="postRoll"||top?.kind==="damageTrigger"||top?.step==="result") {
popOneUndo();
flowState.undoStack.pop();
flowState.undoCount=Math.max(0,flowState.undoCount - 1);
pops += 1;
} else break;
}
if (typeof rollbackWeaponAttackToStepPure==="function") {
const{session:sAfter}=getLiveActor();
rollbackWeaponAttackToStepPure(sAfter,txState,"outcome",{ mutateInPlace:true });
}
transitionWeaponAttackStepPure(flowState,"outcome",{ mutateInPlace:true });
if (flowState.selectedActionUpgradeDamageType) {
const{flow:curFlow}=computeFlow();
const kept=[...(curFlow.riderBuckets?.preAttack||[]).filter(r=>flowState.stagedPreAttackKeys.has(riderKeyOf(r))||flowState.committedPreAttackKeys.has(riderKeyOf(r)))];
if (!kept.some(r=>_extractRiderDamageTypeOptions(r).some(o=>_matchRiderDt(o,flowState.selectedActionUpgradeDamageType)))) flowState.selectedActionUpgradeDamageType="";
}
return pops;
}
let pops=0;
while (flowState.undoStack.length > 0) {
popOneUndo();
flowState.undoStack.pop();
flowState.undoCount=Math.max(0,flowState.undoCount - 1);
pops += 1;
}
if (typeof rollbackWeaponAttackToStepPure==="function") {
const{session:sAfter}=getLiveActor();
rollbackWeaponAttackToStepPure(sAfter,txState,"prepare",{ mutateInPlace:true });
}
flowState.undoCount=0; flowState.undoStack=[];
flowState.selectedActionUpgradeDamageType="";
flowState.useHelpAdvantage=false;
transitionWeaponAttackStepPure(flowState,"prepare",{ mutateInPlace:true });
return pops;
};

const hasLiveRiderMods=rm=>Boolean(rm&&(rm.attackBonusFlat!==0||(rm.attackBonusDice?.length||0) > 0||(rm.extraDamageTerms?.length||0) > 0||rm.replaceDamage||rm.damageMultiplier!=null||rm.ignoresShieldAC||(rm.coverReduction||0) > 0));
const coverText=n=>n > 0?("Reduces cover by " + n + (n===1?" step" :" steps")) :"";
const riderKeyOf=r=>r?.canonicalKey||r?.id||r?.name;

const computeEffectiveRollMode=(pNow,sNow,curStats)=>{
if (!flowState.stagedPreAttackKeys.size||!sNow) return attackMode(sNow,curStats,phase,pNow);
const wDesc={ ...curStats,...(item?{ id:item.id,name:item.name,unarmed:Boolean(item.unarmed)}:{}) };
const pcNow=sNow.playerCombat&&typeof sNow.playerCombat==="object"&&sNow.playerCombat.active===true
? { inCombat:true,round:Number(sNow.playerCombat.round)||1,phase:String(sNow.playerCombat.phase||"onTurn"),hasActedInCombat:Boolean(sNow.playerCombat.hasActedInCombat),surprised:Boolean(sNow.playerCombat.surprised&&(Number(sNow.playerCombat.round)||1)===1&&!sNow.playerCombat.hasActedInCombat) }
: null;
const rawRiders=resolveWeaponAttackRiders(pNow,sNow,wDesc,pcNow?{ combatTiming:pcNow }:{});
const stagedEffects=[],existingNames=new Set((sNow.effects||[]).map(e=>normalizeName(e?.name)));
for (const r of (rawRiders.preAttack||[])) {
if (!r) continue;
const keys=[r.canonicalKey,r.id,r.name].filter(Boolean).map(String);
if (!keys.some(k=>flowState.stagedPreAttackKeys.has(k))) continue;
if (r.contestedCheck||r.grant?.contestedCheck||r.action?.contestedCheck) {
const cOut=keys.map(k=>flowState.contestOutcomes[k]).find(Boolean)||"";
if (cOut!=="succeeded") continue;
}
const tName=r.grant?.toggleEffect?.name||r.action?.grant?.toggleEffect?.name||"";
if (tName&&!existingNames.has(normalizeName(tName))) {
stagedEffects.push(conditionEntry(tName,1,false,{ id:"staged-preview-" + normalizeName(tName),fromActionGrant:true,...(r.source?{ source:r.source}:{}) }));
}
}
if (!stagedEffects.length) return attackMode(sNow,curStats,phase,pNow);
return attackMode({ ...sNow,effects:[...(sNow.effects||[]),...stagedEffects] },curStats,phase,pNow);
};

const computeFlow=()=>{
const{profile:pNow,session:sNow }=getLiveActor(),curStats=getLiveStats(pNow,sNow);
const liveItem=(item?.id&&!item.unarmed&&!item.conjured&&!item.isStatblockAttack)
? ((sNow?.equipped||[]).find(eq=>eq&&eq.id===item.id&&eq.equipped)||item)
:item;
const held1H=Boolean(liveItem&&!liveItem.unarmed&&!liveItem.conjured&&!liveItem.isStatblockAttack&&isWeaponHoldingOneHand(liveItem,pNow,sNow));
const rollMode=computeEffectiveRollMode(pNow,sNow,curStats);
const effectivePreKeys=(flowState.step==="outcome"||flowState.step==="result"||flowState.committed)
? Array.from(new Set([...flowState.committedPreAttackKeys,...flowState.postRollAdjustKeys,...flowState.stagedPreAttackKeys]))
:Array.from(flowState.stagedPreAttackKeys);
const helpAdvNow=typeof resolveSessionHelpAdvantage==="function"?resolveSessionHelpAdvantage(sNow):null;
const canUseHelpAdvRaw=Boolean(helpAdvNow&&!helpAdvNow.consumed&&helpAdvNow.kind==="weaponAttack");
const helpAdvLabel=helpAdvNow?.targetName?("Help (" + helpAdvNow.targetName + ")"):"Help";
const effectiveRollMode=(flowState.useHelpAdvantage&&canUseHelpAdvRaw)
? { ...(rollMode||{}),advantage:[rollMode?.advantage,helpAdvLabel].filter(Boolean).join(", ") }
: rollMode;
const flow=buildWeaponAttackFlowModel(pNow,sNow,liveItem,curStats,{
name:weaponName,phase:flowState.phase,rollMode:effectiveRollMode,selectedModeKey:flowState.selectedModeKey,
stagedPreAttackKeys:effectivePreKeys,selectedPostRollKeys:Array.from(flowState.selectedPostRollKeys),
riderSpendAmounts:{ ...(flowState.riderSpendAmounts||{}) },
selectedTradeoffKeys:Array.from(flowState.selectedTradeoffKeys),
selectedDoubleRollKeys:Array.from(flowState.selectedDoubleRollKeys),
activeDamageGrantKeys:Array.from(flowState.activeDamageGrantKeys),
contestOutcomes:{ ...flowState.contestOutcomes },
selectedActionUpgradeDamageType:flowState.selectedActionUpgradeDamageType||"",
tradeoffs:flowState.tradeoffs,deductPerShotAmmo:flowState.deductPerShotAmmo,deductThrownWeapon:flowState.deductThrownWeapon,
trackFirstAttack:flowState.trackFirstAttack,hasExternalCommit:flowState.hasExternalCommit,
spendInspiration:Boolean(flowState.spendInspiration),
includeKill:Boolean(flowState.includeKill),
threeStepFlow:true,hasRegripBlock:held1H,
step:flowState.step,committed:flowState.committed,outcome:flowState.outcome,grantedBy:flowState.grantedBy
});
if (!flowState.selectedModeKey&&flow.selectedModeKey) flowState.selectedModeKey=flow.selectedModeKey;
flow.canUseHelpAdvantage=Boolean(canUseHelpAdvRaw&&flow.rollsAttack);
flow.helpAdvantage=helpAdvNow;
if (flow.canUseHelpAdvantage&&!flowState.step&&!flowState.committed) { flow.activeStep="prepare"; flow.skipPrepareStep=false; }
return{pNow,sNow,liveItem,curStats,rollMode:effectiveRollMode,flow };
};

const buildAttackNotice=(flow,curStats,rollMode)=>{
const src=extraOpts?.sourceLabel?(" (" + extraOpts.sourceLabel + ")") :"";
const pp=flow.preparePreview||{};
const atkSummaryLabel=(flow.rollsAttack&&pp.attackLabel)?(pp.attackLabel + " to hit") :pp.attackLabel;
const modeSummary=flow.selectedReplaceRider
? [flow.selectedReplaceRider.name,atkSummaryLabel,pp.damageNotation].filter(Boolean).join(" · ")
:(hasLiveRiderMods(pp.riderModifiers)
? [flow.selectedOption?.label,atkSummaryLabel,pp.damageNotation].filter(Boolean).join(" · ")
:(flow.selectedOption?weaponAttackSummary(flow.selectedOption,curStats,rollMode,flow.extraPenalty,flow.damageChange) :atkSummaryLabel));
const modeTag=flow.rollsAttack&&flow.breakdown?.rollMode?(" · " + flow.breakdown.rollMode.summary) :"";
const def=flow.tradeoffs.defensive,rec=flow.tradeoffs.reckless;
return weaponName + src + " · " + modeSummary + modeTag
+ (def?" · +" + def + " AC until the start of your next turn" :"")
+ (rec?" · −" + rec + " AC until the start of your next turn" :"");
};

const commitAttack=(flow,pNow,sNow,curStats,rollMode)=>{
if (flow.selectedReplaceRider?.kind==="power") {
_executeWeaponAttackRider(flow.selectedReplaceRider,pNow,sNow,trigger,dialog);
return{delegatedPower:true,mutated:false };
}
const plan=flow.resourcePlan,props=curStats.weaponProperties||{};
const onCommit=typeof extraOpts?.onCommit==="function"?extraOpts.onCommit :null;
const toastTitle=buildAttackNotice(flow,curStats,rollMode);
const stagedList=(flow.stagedPreAttackRiders||[]).filter(r=>{ const k=riderKeyOf(r); return k&&flowState.stagedPreAttackKeys.has(k); });
const replaceRider=flow.selectedReplaceRider||null;
const spendingInsp=Boolean(flow.spendInspiration&&canSpendInspiration(pNow,sNow));
const usingHelpAdv=Boolean(flowState.useHelpAdvantage&&flow.canUseHelpAdvantage);
const pcTurnActive=Boolean((!extraOpts?.skipTurnSlotSpend&&!resolveGmExecuteContext(activeSurf?.hostAdapter?.gmExecuteContext)&&sNow?.playerCombat?.active));
const pcSlot=flowState.phase==="offhand"?"bonusAttack":(flowState.phase==="bonus"?"bonus":(flowState.phase==="reaction"?"reaction":"attack"));
const failedContestList = Array.isArray(flow.preparePreview?.riderModifiers?.failedContests) ? flow.preparePreview.riderModifiers.failedContests : [];
const hasContestFailMutation = failedContestList.some(fc => fc && (fc.onFailCondition || fc.onFailEndEffect));
const hasCommitWork=Boolean(onCommit||plan.hasStateMutation||spendingInsp||usingHelpAdv||pcTurnActive||hasContestFailMutation);

if (hasCommitWork) {
if (typeof beginWeaponAttackStepCommitPure==="function") {
beginWeaponAttackStepCommitPure(sNow,txState,"prepare",{ mutateInPlace:true,nextStep:flow.skipOutcomeStep?"result":"outcome" });
}
mutateSurface(toastTitle,(next,prof)=>{
const weapon=(item&&!item.unarmed)?(next.equipped||[]).find(g=>g.id===item.id&&g.equipped) :null;
if (weapon) {
if (plan.loadedShots!=null&&plan.loadedAmmoSpend > 0) setWeaponLoadedShots(weapon,curStats.modalModeName,Math.max(0,plan.loadedShots - plan.loadedAmmoSpend));
if (plan.poisonShotSpend > 0&&Array.isArray(next.consumableEffects)) {
next.consumableEffects=next.consumableEffects.filter(ce=>{
if (!ce?.poison||ce.targetItemId!==weapon.id||!(ce.poison.shotsMax > 0)) return true;
const rem=Math.max(0,Number(ce.poison.shotsRemaining ?? ce.poison.shotsMax) - plan.poisonShotSpend);
ce.poison.shotsRemaining=rem;
return rem > 0;
});
}
if (plan.inventoryAmmoSpend > 0&&plan.perShotAmmoName) consumeInventoryItem(next,plan.perShotAmmoName,plan.inventoryAmmoSpend);
if (plan.thrownWeaponSpend > 0) {
const curQty=Math.max(1,Number(weapon.quantity)||1),curEq=itemEquippedQty(weapon);
if (curQty > 1){weapon.quantity=curQty - 1; setItemEquippedQty(weapon,Math.max(0,Math.min(weapon.quantity,curEq - 1))); }
else next.equipped=next.equipped.filter(g=>g.id!==weapon.id);
}
if (flowState.trackFirstAttack) recordWeaponAttack(next,weapon,props.defensive,flow.tradeoffs.defensive,flowState.phase==="reaction"?"reaction" :"ownTurn",props.reckless,flow.tradeoffs.reckless);
} else if (flowState.trackFirstAttack) {
recordWeaponAttack(next);
}
if (replaceRider) {
const rk = riderKeyOf(replaceRider);
_applyWeaponRiderInTransaction(replaceRider,next,prof||pNow,{ contestOutcome: rk ? (flowState.contestOutcomes[rk] || "") : "" });
}
for (const sr of stagedList) {
const sk = riderKeyOf(sr);
_applyWeaponRiderInTransaction(sr,next,prof||pNow,{ contestOutcome: sk ? (flowState.contestOutcomes[sk] || "") : "" });
}
if (spendingInsp&&canSpendInspiration(prof||pNow,next)) next.inspiration=false;
if (usingHelpAdv&&typeof consumeSessionHelpAdvantagePure==="function") {
const hc=consumeSessionHelpAdvantagePure(next,"weaponAttack");
if (hc.ok) {
if (next.playerCombat?.active&&hc.session?.playerCombat?.turnEconomy) next.playerCombat.turnEconomy=hc.session.playerCombat.turnEconomy;
else next.tempHelpAdvantage=hc.session.tempHelpAdvantage;
}
}
if (pcTurnActive) {
  const an = item?.statblockAction?.name || item?.name || "";
  consumePlayerCombatSlotIfActive(next, prof || pNow, pcSlot, pcSlot === "attack" ? { attackCandidate: { name: an, actionName: an, isAttack: true, zone: "action" } } : {});
}
if (onCommit) onCommit(next,prof||pNow);
});
if (typeof recordWeaponAttackStepMutationPure==="function") {
recordWeaponAttackStepMutationPure(txState,"prepare",{ mutateInPlace:true });
}
} else if (activeSurf?.hostAdapter&&typeof activeSurf.hostAdapter.notify==="function") {
activeSurf.hostAdapter.notify(toastTitle);
} else if (activeSurf&&typeof withoutPlaySurfaceContext==="function") {
withoutPlaySurfaceContext(()=>{ notice=toastTitle; render(); });
} else {
notice=toastTitle;
render();
}

flowState.committed=true; flowState.commitMutated=hasCommitWork;
txState.committed=true;
if (hasCommitWork){flowState.undoCount += 1; flowState.undoStack.push({ kind:"commit",step:"prepare" }); }
const contestNotes = failedContestList.map(fc => {
const parts = [fc.onFailEndEffect ? ("Ended " + fc.onFailEndEffect) : "", fc.onFailCondition ? ("Applied " + fc.onFailCondition) : "", fc.cooldownNote ? ("Cooldown: " + fc.cooldownNote) : ""].filter(Boolean);
return fc.name + " failed" + (parts.length ? (" (" + parts.join(", ") + ")") : "");
});
flowState.commitSummary=[...(plan.summaryItems||[]), ...contestNotes];
for (const k of flowState.stagedPreAttackKeys) flowState.committedPreAttackKeys.add(k);
flowState.stagedPreAttackKeys.clear();
flowState.spendInspiration=false;
flowState.useHelpAdvantage=false;
return{delegatedPower:false,mutated:hasCommitWork };
};

let prepareLiveRefs=null,lastPropsSignature="";

const updatePrepareLive=()=>{
if (!prepareLiveRefs) return;
const{pNow,sNow,liveItem,curStats,rollMode,flow }=computeFlow();
const{formulaHost,profCueEl,enhCueEl,inspBar,inspBtn,helpAdvBar,helpAdvBtn,modeButtons,tradeoffInputs,previewEl,ammoEl,breakdownWrap,breakdownFactsHost,breakdownNotesHost,breakdownDoubleRollHost,breakdownPropsHost,primaryBtn }=prepareLiveRefs;
if (inspBar&&inspBtn) {
if (!flow.canSpendInspiration) flowState.spendInspiration=false;
inspBar.hidden=!flow.canSpendInspiration;
inspBtn.setAttribute("aria-pressed",String(Boolean(flow.canSpendInspiration&&flowState.spendInspiration)));
}
if (helpAdvBar&&helpAdvBtn) {
if (!flow.canUseHelpAdvantage) flowState.useHelpAdvantage=false;
helpAdvBar.hidden=!flow.canUseHelpAdvantage;
const hLbl=flow.helpAdvantage?.targetName?("Use Help Advantage (" + flow.helpAdvantage.targetName + ")"):"Use Help Advantage";
helpAdvBtn.textContent=hLbl;
helpAdvBtn.setAttribute("aria-pressed",String(Boolean(flow.canUseHelpAdvantage&&flowState.useHelpAdvantage)));
}

for (const inp of tradeoffInputs) inp.disabled=!flow.rollsAttack;
for (const entry of modeButtons) {
entry.btn.setAttribute("aria-pressed",String(entry.choice.key===flow.selectedModeKey));
if (entry.choice.kind==="option"&&entry.desc) {
const optRolls=!entry.choice.option.saveAbility&&!entry.choice.option.noAttackRoll&&!curStats.noAttackRoll;
entry.desc.textContent=weaponAttackModeBrief(entry.choice.option,curStats,rollMode,optRolls?flow.extraPenalty :0,optRolls?flow.damageChange :0);
}
}

formulaHost.textContent="";
if (flow.breakdown?.formulas?.length) {
renderFormulaBanner(formulaHost,flow.breakdown.formulas);
formulaHost.hidden=false;
} else formulaHost.hidden=true;
const profCueText=String(flow.breakdown?.facts?.proficiency||"").trim();
if (profCueEl) {
profCueEl.textContent=profCueText;
profCueEl.hidden=!profCueText;
}
if (enhCueEl) {
const enhActive=Boolean(flow.enhancedShotStatus?.active);
enhCueEl.textContent=enhActive?(flow.enhancedShotStatus.label||"Enhanced Shot active"):"";
enhCueEl.hidden=!enhActive;
if (enhActive) enhCueEl.dataset.weaponEnhancedShotCue="true";
else delete enhCueEl.dataset.weaponEnhancedShotCue;
}

breakdownFactsHost.textContent=""; breakdownNotesHost.textContent=""; breakdownDoubleRollHost.textContent="";
let hasFacts=false,hasNotes=false,hasDoubleRoll=false;
const pp=flow.preparePreview||{},rm=pp.riderModifiers||null;
if (flow.breakdown) {
const step1DamageFactKeys=new Set(["Proficiency","Minimum roll","Crit bonus","Crit damage","Secondary target","Damage rule"]);
const factRows=_buildWeaponBreakdownFactRows(flow.breakdown,pNow,sNow).filter(([k,v])=>!step1DamageFactKeys.has(k)&&v!==null&&v!==undefined&&v!==false&&v!=="");
if (pp.ignoresShieldAC) factRows.push(["Shields","Ignores shield AC"]);
if (pp.coverReduction > 0) factRows.push(["Cover",coverText(pp.coverReduction)]);

if (factRows.length){renderFactGrid(breakdownFactsHost,factRows,{ compact:true }); hasFacts=true; }
const step1MinRollNotes=new Set(Array.isArray(curStats?.minRollNotes)?curStats.minRollNotes :[]);
const step1Notes=(Array.isArray(flow.breakdown.notes)?flow.breakdown.notes :[]).filter(n=>!step1MinRollNotes.has(n));
hasNotes=_renderWeaponBreakdownNotes(breakdownNotesHost,step1Notes,pNow,sNow);
hasDoubleRoll=_renderWeaponDoubleRollTriggers(breakdownDoubleRollHost,curStats,pNow,sNow,{ excludeDamageOnly:true });
const propSig=JSON.stringify({ list:flow.breakdown.properties?.list||[],illumination:flow.breakdown.properties?.illumination||null,luminousSuppressed:Boolean(flow.breakdown.properties?.luminousSuppressed),outcomes:(flow.breakdown.properties?.outcomes||[]).map(o=>o?.property||""),toHit:curStats.toHit });
if (propSig!==lastPropsSignature) {
lastPropsSignature=propSig;
breakdownPropsHost.textContent="";
_renderWeaponPropertiesSection(breakdownPropsHost,flow.breakdown,curStats);
}
}
const hasProps=breakdownPropsHost.childElementCount > 0;
breakdownFactsHost.hidden=!hasFacts; breakdownNotesHost.hidden=!hasNotes; breakdownDoubleRollHost.hidden=!hasDoubleRoll; breakdownPropsHost.hidden=!hasProps;
breakdownWrap.hidden=!hasFacts&&!hasNotes&&!hasDoubleRoll&&!hasProps;

let previewText="";
if (flow.selectedReplaceRider) {
previewText=flow.selectedReplaceRider.summary||"";
} else if (flow.selectedOption) {
const defTxt=flow.tradeoffs.defensive?("+" + flow.tradeoffs.defensive + " AC until the start of your next turn") :"";
const recTxt=flow.tradeoffs.reckless?("−" + flow.tradeoffs.reckless + " AC until the start of your next turn") :"";
const extraBits=[defTxt,recTxt].filter(Boolean);
if (!flow.breakdown?.formulas?.length) {
const rmSummary=flow.rollsAttack&&flow.breakdown?.rollMode?flow.breakdown.rollMode.summary :"";
extraBits.unshift(weaponAttackSummary(flow.selectedOption,curStats,rollMode,flow.extraPenalty,flow.damageChange),rmSummary);
}
previewText=extraBits.filter(Boolean).join(" · ");
} else previewText="This weapon has no available firing mode.";
previewEl.textContent=previewText;
previewEl.hidden=!previewText;

const held1H=Boolean(liveItem&&!liveItem.unarmed&&!liveItem.conjured&&!liveItem.isStatblockAttack&&isWeaponHoldingOneHand(liveItem,pNow,sNow));
const plan=flow.resourcePlan;
const pendingContests = Array.isArray(rm?.pendingContests) ? rm.pendingContests : [];
const hasPendingContest = pendingContests.length > 0;
if (held1H){ammoEl.textContent="Held in 1 hand — regrip with 2 hands to attack"; ammoEl.className="weaponAttackAmmo is-blocked"; ammoEl.hidden=false; }
else if (hasPendingContest){ammoEl.textContent="Choose Succeeded or Failed for " + pendingContests.map(p=>p.name).join(", ") + " before attacking"; ammoEl.className="weaponAttackAmmo is-blocked"; ammoEl.hidden=false; }
else if (plan.blockers.length > 0){ammoEl.textContent=plan.blockers.map(b=>b.message).join(" · "); ammoEl.className="weaponAttackAmmo is-blocked"; ammoEl.hidden=false; }
else if (plan.manualAmmoCost){ammoEl.textContent="Ammunition cost unspecified. Track this use manually."; ammoEl.className="weaponAttackAmmo muted"; ammoEl.hidden=false; }
else if (plan.loadedAmmoSpend > 0 && plan.loadedShots != null) { ammoEl.textContent = plan.loadedAmmoSpend + " ammunition · " + plan.loadedShots + "/" + plan.reloadCap + " loaded"; ammoEl.className = "weaponAttackAmmo muted"; ammoEl.hidden = false; }
else if (flow.selectedReplaceRider && plan.consumesWeaponAmmo === false && plan.reloadCap > 0) { ammoEl.textContent = "Uses 0 weapon ammunition (" + (plan.loadedShots != null ? (plan.loadedShots + "/" + plan.reloadCap + " loaded") : "no clip spend") + ")"; ammoEl.className = "weaponAttackAmmo muted"; ammoEl.hidden = false; }
else{ammoEl.textContent=""; ammoEl.hidden=true; }

primaryBtn.textContent=flow.selectedReplaceRider?.kind==="power"?("Cast " + flow.selectedReplaceRider.name) :(flow.isNoAttackRoll?"Use" :(flow.verbs?.commitVerb||(curStats.ranged?"Fire" :"Attack")));
primaryBtn.disabled=held1H||hasPendingContest||!flow.valid||!form.checkValidity()||!plan.canCommit;
if (held1H) primaryBtn.setAttribute("aria-label",primaryBtn.textContent + " (disabled: held in 1 hand)");
else if (hasPendingContest) primaryBtn.setAttribute("aria-label",primaryBtn.textContent + " (disabled: choose Succeeded or Failed for " + pendingContests.map(p=>p.name).join(", ") + ")");
else primaryBtn.removeAttribute("aria-label");
};

const renderStep=()=>{
const{pNow,sNow,liveItem,curStats,rollMode,flow }=computeFlow();
body.textContent=""; actions.textContent=""; prepareLiveRefs=null; lastPropsSignature="";
dialog.dataset.weaponStep = flow.activeStep;

const backTarget=flow.backTarget||resolveWeaponAttackBackTarget(flow,flow.activeStep);
if (flow.breadcrumbs.length > 1||flow.activeStep!=="prepare") {
body.append(createStepBreadcrumbs(flow.breadcrumbs,{
id:"weaponAttackBreadcrumbs",ariaLabel:"Weapon attack steps",showBack:Boolean(backTarget),
onBack:()=>{ if (backTarget){rollbackToStep(backTarget); renderStep();} },
onSelect:stepId=>{
if (!stepId||stepId===flow.activeStep) return;
if (stepId==="prepare"||stepId==="outcome"){rollbackToStep(stepId); renderStep();}
}
}));
}

const mkRiderSection=(parent,id,cls,ariaLabel,groupKey,subLabel)=>{
const sec=mk(parent,"section",cls);
if (id) sec.id=id;
sec.setAttribute("aria-label",ariaLabel);
const grp=mk(sec,"div","weaponRiderGroup");
grp.dataset.riderGroup=groupKey;
mk(grp,"div","weaponRiderSubhead",subLabel);
return{sec,listEl:mk(grp,"div","weaponRiderList") };
};

if (flow.activeStep==="prepare") {
const pane=mk(body,"div","weaponStepPane");
pane.dataset.weaponStepPane="prepare";
if (extraOpts?.readiedRelease) {
const rrBanner=mk(pane,"div","auditCard is-missing","Readied Attack release: Reaction spent — single weapon attack only (no Extra Attack or Multiattack; no additional action slot deducted)." + (extraOpts.readiedTrigger?(" Trigger: " + extraOpts.readiedTrigger):""));
rrBanner.setAttribute("role","status");
rrBanner.dataset.weaponReadiedRelease="true";
}
const formulaHost=mk(pane,"div","weaponAttackFormula");
formulaHost.id="weaponAttackFormula";
const profCueEl=mk(pane,"p","weaponInlineProfCue");
profCueEl.id="weaponAttackProfCue";
profCueEl.hidden=true;
const enhCueEl=mk(pane,"p","weaponEnhancedShotCue");
enhCueEl.id="weaponAttackEnhancedShotCue";
enhCueEl.setAttribute("role","status");
enhCueEl.hidden=true;
const regripState = liveItem && !liveItem.unarmed && !liveItem.conjured && !liveItem.isStatblockAttack ? resolveWeaponHoldingOneHandState(liveItem, pNow, sNow) : null;
if (regripState?.holdingOneHand) {
 const rb = mk(pane, "div", "weaponQuickToggles row wrap");
 rb.dataset.weaponQuickRegripBar = "true";
 mk(rb, "span", "actionReqPill is-weapon-unusable", "Held in 1 hand");
 const b = mk(rb, "button", "swActionUseBtn is-primary-choice", "Grip with 2 hands");
 b.type = "button"; b.dataset.weaponQuickRegrip = "true";
 if (!regripState.canGripTwoHands) {
  b.disabled = true; b.setAttribute("aria-label", `Grip ${weaponName} with 2 hands (${regripState.blockedReason})`);
  mk(rb, "span", "actionGroupOptionCue", regripState.blockedReason);
 } else {
  b.setAttribute("aria-label", `Grip ${weaponName} with 2 hands`);
  b.onclick = () => {
   const isGm = Boolean(activeSurf?.hostAdapter?.mutate);
   const oi = resolveWeaponRegripOiMeta(pNow, sNow, liveItem, false, activeSurf?.turnEconomy || null);
   const res = mutateSurface(`Gripped ${weaponName} with 2 hands`, nx => {
    const t = (nx.equipped || []).find(e => e && (liveItem.id != null ? e.id === liveItem.id : e.name === liveItem.name));
    if (t) t.holdingOneHand = false;
    if (!isGm && oi.act) applyStandaloneOiUsage(nx, oi.act);
   }, isGm ? oi.gmMeta : null);
   if (res && res.ok === false) return;
   renderStep();
  };
 }
}
if (item?.id&&!item.conjured&&!item.unarmed&&!item.isStatblockAttack&&!pNow?.isStatblock&&(curStats.canGripTwoHands||curStats.canChooseStrDex||curStats.finesse)) {
const qr=mk(pane,"div","weaponQuickToggles row wrap"),mEq=(m,fn)=>mutateSurface(m,nx=>{ const t=(nx.equipped||[]).find(e=>e.id===item.id); if (t) fn(t); });
if (curStats.canGripTwoHands){const b=mk(qr,"button","swPropChip","Grip: " + (curStats.useTwoHands?"2H" :"1H")); b.type="button"; b.dataset.weaponGripToggle="true"; b.onclick=()=>{ const n=!computeFlow().curStats.useTwoHands; flowState.selectedTradeoffKeys.clear(); mEq("Switched " + item.name + " grip",t=>{ t.twoHanded=n; }); renderStep(); }; }
if (curStats.canChooseStrDex||curStats.finesse){const b=mk(qr,"button","swPropChip","Ability: " + curStats.ability); b.type="button"; b.dataset.weaponAbilityToggle="true"; b.onclick=()=>{ const n=computeFlow().curStats.ability==="Strength"?"Dexterity" :"Strength"; mEq("Switched " + item.name + " ability",t=>{ t.useAbility=n; }); renderStep(); }; }
}
const inspBar=mk(pane,"div","weaponQuickToggles row wrap");
inspBar.id="weaponInspirationBar";
inspBar.dataset.weaponInspirationBar="true";
const inspBtn=mk(inspBar,"button","swPropChip","Spend Inspiration (Advantage)");
inspBtn.type="button";
inspBtn.dataset.weaponSpendInspiration="true";
inspBtn.setAttribute("aria-pressed",String(Boolean(flow.canSpendInspiration&&flowState.spendInspiration)));
inspBar.hidden=!flow.canSpendInspiration;
inspBtn.addEventListener("click",()=>{ flowState.spendInspiration=!flowState.spendInspiration; updatePrepareLive(); });
const helpAdvBar=mk(pane,"div","weaponQuickToggles row wrap");
helpAdvBar.id="weaponHelpAdvBar";
helpAdvBar.dataset.weaponHelpAdvBar="true";
const helpAdvBtn=mk(helpAdvBar,"button","swPropChip",flow.helpAdvantage?.targetName?("Use Help Advantage (" + flow.helpAdvantage.targetName + ")"):"Use Help Advantage");
helpAdvBtn.type="button";
helpAdvBtn.dataset.weaponUseHelpAdv="true";
helpAdvBtn.setAttribute("aria-pressed",String(Boolean(flow.canUseHelpAdvantage&&flowState.useHelpAdvantage)));
helpAdvBar.hidden=!flow.canUseHelpAdvantage;
helpAdvBtn.addEventListener("click",()=>{ flowState.useHelpAdvantage=!flowState.useHelpAdvantage; updatePrepareLive(); });

const modeButtons=[];
if (flow.modeChoices.length > 1) {
const modeSection=mk(pane,"div","weaponModeField");
mk(modeSection,"span","weaponModeLabel","Attack mode");
const modeGroup=mk(modeSection,"div","weaponModeGroup");
modeGroup.setAttribute("role","group"); modeGroup.setAttribute("aria-label","Attack mode");
for (const choice of flow.modeChoices) {
const isSelected=choice.key===flow.selectedModeKey,isBlocked=choice.kind==="replaceAttack"&&choice.available===false;
const btn=mk(modeGroup,"button","weaponModeBtn" + (choice.kind==="replaceAttack"?" is-replace-rider" :"") + (isBlocked?" is-unavailable" :""));
btn.type="button"; btn.dataset.mode=choice.key; btn.dataset.modeKind=choice.kind;
if (choice.kind==="replaceAttack"&&choice.rider?.canonicalKey) btn.dataset.riderKey=choice.rider.canonicalKey;
btn.setAttribute("aria-pressed",String(isSelected)); btn.disabled=isBlocked;
const head=mk(btn,"span","weaponModeHead");
mk(head,"span","weaponModeTitle",choice.label);
const pillsWrap=mk(head,"span","weaponModePills");
if (choice.kind==="replaceAttack") {
if (choice.costLabel&&choice.costLabel!=="Free") mk(pillsWrap,"span","weaponModeCost" + (isBlocked?" is-short" :""),choice.costLabel);
if (flow.resourcePlan.reloadCap > 0) {
const isShort=Boolean(choice.consumesWeaponAmmo&&flow.resourcePlan.loadedShots!=null&&flow.resourcePlan.loadedShots < 1);
mk(pillsWrap,"span","weaponModeCost" + (isShort?" is-short" :""),choice.consumesWeaponAmmo?"1 ammo" :"0 ammo");
}
} else {
const costText=choice.ammoCost==null?"Manual ammo" :(choice.ammoCost > 0?choice.ammoCost + " ammo" :"");
if (costText) {
const isShort=Boolean(flow.resourcePlan.loadedShots!=null&&choice.ammoCost > flow.resourcePlan.loadedShots);
mk(pillsWrap,"span","weaponModeCost" + (isShort?" is-short" :""),costText);
}
}
const descText=choice.kind==="option"
? weaponAttackModeBrief(choice.option,curStats,rollMode,flow.extraPenalty,flow.damageChange)
:(isBlocked&&choice.disabledReason?choice.disabledReason :(choice.rider?.summary||"Replaces one attack of the Attack action."));
const desc=mk(btn,"span","weaponModeDesc",descText);
btn.addEventListener("click",()=>{ flowState.selectedModeKey=choice.key; flowState.outcome=""; flowState.activeDamageGrantKeys.clear(); updatePrepareLive(); });
modeButtons.push({ btn,desc,choice });
}
}

const tradeoffInputs=[];
if (flow.hasTradeoffs) {
const trGrid=mk(pane,"div","weaponTradeoffGrid");
const addTr=(key,label,max)=>{
if (!(max > 0)) return;
const wrap=appendText(trGrid,"label",label),inp=appendText(wrap,"input","");
inp.type="number"; inp.min="0"; inp.max=String(max); inp.step="1"; inp.value=String(flow.tradeoffs[key]||0); inp.required=true;
inp.addEventListener("input",()=>{ flowState.tradeoffs[key]=Math.max(0,Math.min(max,Math.floor(Number(inp.value)||0))); updatePrepareLive(); });
tradeoffInputs.push(inp);
};
addTr("defensive","Defensive penalty (0–" + flow.tradeoffLimits.defensive + ")",flow.tradeoffLimits.defensive);
addTr("reckless","Reckless AC penalty (0–" + flow.tradeoffLimits.reckless + ")",flow.tradeoffLimits.reckless);
addTr("dire","Dire penalty (0–" + flow.tradeoffLimits.dire + ")",flow.tradeoffLimits.dire);
addTr("piercing","Piercing attack bonus (0–" + flow.tradeoffLimits.piercing + ")",flow.tradeoffLimits.piercing);
}

const modalAttackOpts=Array.isArray(flow.modalAttackOptions)?flow.modalAttackOptions :[];
if (flow.riderBuckets.preAttack.length > 0||modalAttackOpts.length > 0) {
const{listEl }=mkRiderSection(pane,"weaponAttackPreRiders","weaponRiderSection","Pre-attack options","preAttack","Pre-Attack Options");
for (const rider of flow.riderBuckets.preAttack) {
const rKey=riderKeyOf(rider);
_renderWeaponRiderRow(listEl,rider,pNow,sNow,trigger,dialog,{
mode:"include",phaseLabel:"Pre-Attack Options",isIncluded:flowState.stagedPreAttackKeys.has(rKey),
contestOutcome:flowState.contestOutcomes[rKey]||"",
selectedDamageTypeOption:flowState.selectedActionUpgradeDamageType,
onSelectDamageTypeOption:(_r,v)=>{flowState.selectedActionUpgradeDamageType=v||"";renderStep();},
onToggleInclude:()=>{
if (flowState.stagedPreAttackKeys.has(rKey)) {
flowState.stagedPreAttackKeys.delete(rKey);
delete flowState.contestOutcomes[rKey];
if(_extractRiderDamageTypeOptions(rider).some(o=>_matchRiderDt(o,flowState.selectedActionUpgradeDamageType)))flowState.selectedActionUpgradeDamageType="";
} else {
flowState.stagedPreAttackKeys.add(rKey);
}
renderStep();
},
onSelectContestOutcome:(_r, val)=>{
if (val) flowState.contestOutcomes[rKey] = val;
else delete flowState.contestOutcomes[rKey];
renderStep();
},
onExecuted:()=>renderStep()
});
}
for (const opt of modalAttackOpts) {
const oKey=String(opt.key||opt.canonicalKey||opt.id||"").trim();
if (!oKey) continue;
const tradeoffBaRiders=_matchingTradeoffBaRiders(flow.riderBuckets,opt);
const optForRow=tradeoffBaRiders.length?{ ...opt,consumesBonusAction:true }:opt;
const optRow=_renderWeaponRiderRow(listEl,optForRow,pNow,sNow,trigger,dialog,{
mode:"include",phaseLabel:"Pre-Attack Options",isIncluded:flowState.selectedTradeoffKeys.has(oKey),
onToggleInclude:()=>{ if (flowState.selectedTradeoffKeys.has(oKey)) flowState.selectedTradeoffKeys.delete(oKey); else flowState.selectedTradeoffKeys.add(oKey); renderStep(); }
});
if (optRow) {
optRow.dataset.modalAttackOption=oKey;
optRow.dataset.optionKind=opt.kind||"tradeoff";
if (tradeoffBaRiders.length) {
const mainEl=optRow.querySelector(".weaponRiderMain");
if (mainEl) {
const baCue=mk(mainEl,"div","weaponRiderSummary","Unlocks Bonus Action follow-up (requires Bonus Action)");
baCue.dataset.tradeoffBonusCue="true";
}
}
}
}
}

const plan=flow.resourcePlan;
const addDeductRow=(id,checked,label,onChange)=>{
const row=mk(pane,"label","row"),inp=document.createElement("input");
inp.type="checkbox"; inp.id=id; inp.checked=checked;
inp.addEventListener("change",()=>{ onChange(inp.checked); updatePrepareLive(); });
row.append(inp); appendText(row,"span",label);
};
if (plan.perShotAmmoName&&plan.consumesWeaponAmmo&&plan.perShotCarried > 0) {
addDeductRow("weaponAttackDeductAmmo",flowState.deductPerShotAmmo!=null?Boolean(flowState.deductPerShotAmmo) :plan.inventoryAmmoSpend > 0,"Deduct " + plan.perShotAmmoName + " from inventory (" + plan.perShotCarried + " carried)",v=>{ flowState.deductPerShotAmmo=v; });
}
if (!flow.selectedReplaceRider&&plan.isConsumableThrow&&plan.thrownEquippedQty > 0) {
addDeductRow("weaponAttackDeductThrown",flowState.deductThrownWeapon!=null?Boolean(flowState.deductThrownWeapon) :plan.thrownWeaponSpend > 0,"Deduct 1 thrown " + weaponName + " (" + plan.thrownEquippedQty + " equipped · " + Math.max(1,Number(item?.quantity)||1) + " carried)",v=>{ flowState.deductThrownWeapon=v; });
}

const previewEl=mk(pane,"p","muted weaponAttackPreview"); previewEl.setAttribute("aria-live","polite");
const ammoEl=mk(pane,"p","weaponAttackAmmo muted"); ammoEl.id="weaponAttackAmmo";
const breakdownWrap=mk(pane,"section","weaponAttackBreakdown");
breakdownWrap.id="weaponAttackBreakdown"; breakdownWrap.setAttribute("aria-label","Weapon modifiers and breakdown");
const breakdownFactsHost=mk(breakdownWrap,"div","weaponAttackBreakdownFacts");
const breakdownNotesHost=mk(breakdownWrap,"div","weaponAttackBreakdownNotes");
const breakdownDoubleRollHost=mk(breakdownWrap,"div","weaponAttackBreakdownDoubleRoll");
const breakdownPropsHost=mk(breakdownWrap,"div","weaponAttackBreakdownProps");

const cancelBtn=appendText(actions,"button","Cancel"); cancelBtn.type="button"; cancelBtn.addEventListener("click",()=>dialog.close());
const primaryBtn=mk(actions,"button","restPrimary",flow.verbs?.commitVerb||(curStats.ranged?"Fire" :"Attack")); primaryBtn.type="submit"; primaryBtn.id="weaponAttackCommitBtn";

prepareLiveRefs={ formulaHost,profCueEl,enhCueEl,inspBar,inspBtn,helpAdvBar,helpAdvBtn,modeButtons,tradeoffInputs,previewEl,ammoEl,breakdownWrap,breakdownFactsHost,breakdownNotesHost,breakdownDoubleRollHost,breakdownPropsHost,primaryBtn };
updatePrepareLive();
return;
}

if (flow.activeStep==="outcome") {
const pane=mk(body,"div","weaponStepPane");
pane.dataset.weaponStepPane="outcome";
if (extraOpts?.readiedRelease) {
const rrBanner=mk(pane,"div","auditCard is-missing","Readied Attack release: Reaction spent — single weapon attack only (no Extra Attack or Multiattack; no additional action slot deducted)." + (extraOpts.readiedTrigger?(" Trigger: " + extraOpts.readiedTrigger):""));
rrBanner.setAttribute("role","status");
rrBanner.dataset.weaponReadiedRelease="true";
}
if (flowState.committed) {
const commitBanner=mk(pane,"div","weaponCommitBanner");
commitBanner.setAttribute("role","status");
mk(commitBanner,"span","weaponCommitText",flowState.commitSummary.length?("Committed · " + flowState.commitSummary.join(" · ")) :"Attack committed");
}

const refStrip=mk(pane,"div","weaponResultSummary");
refStrip.id="weaponResultSummary"; refStrip.setAttribute("aria-live","polite");
const addOutcomeCell=(key,label,value,valCls="weaponResultValue",tag="strong")=>{
const c=mk(refStrip,"div","weaponResultCell"); c.dataset.resultCell=key;
mk(c,"span","weaponResultLabel",label);
mk(c,tag,valCls,value);
};
addOutcomeCell("attack",flow.isSaveMode?"Save DC" :"Attack",flow.preparePreview.attackLabel||"—");
if (flow.rollsAttack&&flow.preparePreview.rollMode) {
addOutcomeCell("rollMode","Roll",flow.preparePreview.rollMode.summary,"weaponRollModeTag" + (flow.preparePreview.rollMode.tone?(" is-" + flow.preparePreview.rollMode.tone) :""),"span");
}
if (flow.preparePreview.ignoresShieldAC||flow.preparePreview.coverReduction > 0) {
addOutcomeCell("targetModifiers","Target Modifiers",[flow.preparePreview.ignoresShieldAC?"Ignores shield AC" :"",flow.preparePreview.coverReduction > 0?("−" + flow.preparePreview.coverReduction + " cover") :""].filter(Boolean).join(" · "));
}

const postRollAdjustRiders=flow.rollsAttack?(flow.riderBuckets.preAttack||[]).filter(r=>r?.allowPostRollBeforeOutcome&&!flowState.committedPreAttackKeys.has(riderKeyOf(r))) :[];
if (postRollAdjustRiders.length > 0) {
const{listEl }=mkRiderSection(pane,"weaponAttackPostRollAdjust","weaponRiderSection weaponPostRollAdjust","Adjust roll before outcome","postRollAdjust","Adjust roll before outcome");
for (const rider of postRollAdjustRiders) {
const rKey=riderKeyOf(rider),alreadyApplied=flowState.postRollAdjustKeys.has(rKey);
_renderWeaponRiderRow(listEl,rider,pNow,sNow,trigger,dialog,{
mode:"execute",phaseLabel:"Adjust roll before outcome",isIncluded:alreadyApplied,disableAfterApplied:alreadyApplied,
beforeExecute:()=>{
if (typeof beginWeaponAttackStepCommitPure==="function") beginWeaponAttackStepCommitPure(getLiveActor().session,txState,"outcome",{ mutateInPlace:true });
},
onExecuted:(_r,didMutate)=>{
flowState.postRollAdjustKeys.add(rKey);
if (didMutate!==false){
if (typeof recordWeaponAttackStepMutationPure==="function") recordWeaponAttackStepMutationPure(txState,"outcome",{ mutateInPlace:true });
flowState.undoCount += 1; flowState.undoStack.push({ kind:"postRollAdjust",key:rKey,step:"outcome" });
}
renderStep();
}
});
}
}

if (flow.resultStep.outcomeChoices.length > 0) {
const outSection=mk(pane,"div","weaponOutcomeSection");
const outLabel=flow.isSaveMode?"Target save result" :"Attack roll result";
mk(outSection,"span","weaponModeLabel",outLabel);
const outGroup=mk(outSection,"div","weaponOutcomeGroup");
outGroup.setAttribute("role","group"); outGroup.setAttribute("aria-label",outLabel);
for (const c of flow.resultStep.outcomeChoices) {
const btn=mk(outGroup,"button","weaponOutcomeBtn" + (c.id==="crit"?" is-crit" :(c.id==="miss"||c.id==="saved"?" is-miss" :"")),c.label);
btn.type="button"; btn.dataset.outcome=c.id; btn.setAttribute("aria-pressed",String(flowState.outcome===c.id));
btn.addEventListener("click",()=>{
const hasTurnOrStateWork=Boolean(flow.resourcePlan.hasStateMutation||typeof extraOpts?.onCommit==="function"||(!extraOpts?.skipTurnSlotSpend&&!resolveGmExecuteContext(activeSurf?.hostAdapter?.gmExecuteContext)&&sNow?.playerCombat?.active));
if (!flowState.committed&&hasTurnOrStateWork&&flow.resourcePlan.canCommit) commitAttack(flow,pNow,sNow,curStats,rollMode);
if (c.id==="miss"||(c.id==="saved"&&!flow.resultStep.saveHalfOnSuccess)) { flowState.activeDamageGrantKeys.clear(); flowState.includeKill=false; }
if (flow.skipResultStep) {
flowState.outcome=c.id;
} else {
transitionWeaponAttackStepPure(flowState,"result",{ mutateInPlace:true,outcome:c.id,skipOutcomeStep:flow.skipOutcomeStep });
}
renderStep();
});
}
}

if (flowState.undoCount > 0) {
const undoBtn=appendText(actions,"button","Undo"); undoBtn.type="button"; undoBtn.id="weaponAttackUndoBtn";
undoBtn.addEventListener("click",()=>{
popOneUndo();
flowState.undoCount=Math.max(0,flowState.undoCount - 1);
const popped=flowState.undoStack.pop();
if (popped?.kind==="postRollAdjust"&&popped.key&&!flowState.undoStack.some(u=>u.kind==="postRollAdjust"&&u.key===popped.key)) {
flowState.postRollAdjustKeys.delete(popped.key);
}
if (popped?.kind==="commit"||(!popped&&flowState.undoCount===0)) {
if (typeof rollbackWeaponAttackToStepPure==="function") rollbackWeaponAttackToStepPure(getLiveActor().session,txState,"prepare",{ mutateInPlace:true });
transitionWeaponAttackStepPure(flowState,"prepare",{ mutateInPlace:true });
flowState.undoCount=0; flowState.undoStack=[];
}
renderStep();
});
}
const cancelOrDoneBtn=mk(actions,"button",flowState.committed?"restPrimary":"",(flowState.committed?"Done":"Cancel"));
cancelOrDoneBtn.type="button";
cancelOrDoneBtn.id=flowState.committed?"weaponAttackDoneBtn":"weaponAttackCancelBtn";
cancelOrDoneBtn.addEventListener("click",()=>dialog.close());
return;
}

const pane=mk(body,"div","weaponStepPane");
pane.dataset.weaponStepPane="result";
if (flowState.committed) {
const commitBanner=mk(pane,"div","weaponCommitBanner");
commitBanner.setAttribute("role","status");
mk(commitBanner,"span","weaponCommitText",flowState.commitSummary.length?("Committed · " + flowState.commitSummary.join(" · ")) :"Attack committed");
}

const refStrip=mk(pane,"div","weaponResultSummary");
refStrip.id="weaponResultSummary"; refStrip.setAttribute("aria-live","polite");
const addCell=(key,label,value,valCls="weaponResultValue",tag="strong")=>{
const c=mk(refStrip,"div","weaponResultCell"); c.dataset.resultCell=key;
mk(c,"span","weaponResultLabel",label);
mk(c,tag,valCls,value);
};
addCell("attack",flow.isSaveMode?"Save DC" :"Attack",flow.preparePreview.attackLabel||"—");
const isHeal=Boolean(flow.resultStep.riderModifiers?.replaceDamage&&flow.resultStep.riderModifiers?.replaceDamageKind==="healing");
const dmgTitle=flowState.outcome==="crit"?(isHeal?"Critical Healing" :"Critical Damage") :(flowState.outcome==="miss"?"Result" :(flowState.outcome==="saved"?"Save Succeeded" :(isHeal?"Healing" :"Damage")));
const dmgValue=flowState.outcome==="miss"?"Miss — no weapon damage" :(flowState.outcome==="saved"?(flow.resultStep.saveHalfOnSuccess?(flow.resultStep.resultDamageNotation?("Half of " + flow.resultStep.resultDamageNotation) :"Half damage") :"No damage") :(flow.resultStep.resultDamageNotation||flow.preparePreview.damageNotation||"—"));
addCell("damage",dmgTitle,dmgValue,"weaponResultValue" + (flowState.outcome==="crit"?" is-crit" :(flowState.outcome==="miss"?" is-miss" :"")));
if (flow.rollsAttack&&flow.preparePreview.rollMode) addCell("rollMode","Roll",flow.preparePreview.rollMode.summary,"weaponRollModeTag" + (flow.preparePreview.rollMode.tone?(" is-" + flow.preparePreview.rollMode.tone) :""),"span");

const isDamagingOutcome=flowState.outcome==="hit"||flowState.outcome==="crit"||flowState.outcome==="failedSave"||(flowState.outcome==="saved"&&Boolean(flow.resultStep.saveHalfOnSuccess));
const dpg=flow.resultStep.damagePhaseGrants||flow.damagePhaseGrants||null;
const secTargetTxt=isDamagingOutcome?formatWeaponSecondaryTargetCue(flow.resultStep.secondaryTargetTerms) :"";
if (secTargetTxt) addCell("secondaryTarget","Secondary Target",secTargetTxt);
const maxCueTxt=isDamagingOutcome?formatWeaponMaximizeCue(flow.resultStep.maximizeDamage) :"";
if (maxCueTxt) addCell("damageRule","Damage Rule",maxCueTxt);
if (isDamagingOutcome&&flow.resultStep.damageRollMode==="pmax") {
const pmaxSrc=(flow.resultStep.damageRollModeSources||[]).filter(Boolean).join(", ");
addCell("damageRollMode","Damage Roll","Advantage — roll twice, take higher" + (pmaxSrc?(" (" + pmaxSrc + ")") :""));
}
if (isDamagingOutcome&&dpg?.minRoll&&dpg.minRoll.active) {
addCell("minRoll","Minimum Roll",dpg.minRoll.summary);
}
if (isDamagingOutcome&&Array.isArray(dpg?.rerollRules)&&dpg.rerollRules.length) {
const activeRerolls=dpg.rerollRules.filter(r=>r.active);
if (activeRerolls.length) addCell("damageRerolls","Damage Rerolls",activeRerolls.map(r=>r.summary).join(" · "));
}
if (isDamagingOutcome&&flowState.outcome==="crit"&&dpg?.critBonus?.summary) {
addCell("critBonus","Crit Bonus",dpg.critBonus.summary);
}
const drEffectCue=isDamagingOutcome?formatWeaponDoubleRollEffectCue(flow.resultStep.activeDoubleRollEffects) :"";
if (drEffectCue) addCell("doubleRollEffect","Double-Roll Effect",drEffectCue);
if (flow.preparePreview.ignoresShieldAC||flow.preparePreview.coverReduction > 0) {
addCell("targetModifiers","Target Modifiers",[flow.preparePreview.ignoresShieldAC?"Ignores shield AC" :"",flow.preparePreview.coverReduction > 0?("−" + flow.preparePreview.coverReduction + " cover") :""].filter(Boolean).join(" · "));
}

if (isDamagingOutcome&&Array.isArray(dpg?.conditionalGrants)&&dpg.conditionalGrants.length > 0) {
const cgWrap=mk(pane,"div","weaponQuickToggles row wrap");
cgWrap.dataset.damageGrantToggles="true";
for (const grant of dpg.conditionalGrants) {
const active=flowState.activeDamageGrantKeys.has(grant.key);
const btnLabel=(active?"Included · " :"Include · ") + grant.sourceName + (grant.condition?(" (" + grant.condition + ")") :"") + (grant.shortLabel?(" — " + grant.shortLabel) :"");
const gBtn=mk(cgWrap,"button","swPropChip",btnLabel);
gBtn.type="button";
gBtn.dataset.damageGrantKey=grant.key;
gBtn.setAttribute("aria-pressed",String(active));
gBtn.addEventListener("click",()=>{
if (flowState.activeDamageGrantKeys.has(grant.key)) flowState.activeDamageGrantKeys.delete(grant.key);
else flowState.activeDamageGrantKeys.add(grant.key);
renderStep();
});
}
}

if (isDamagingOutcome&&(flow.riderBuckets?.onKill||[]).length > 0) {
const killWrap=mk(pane,"div","weaponQuickToggles row wrap");
killWrap.dataset.weaponKillToggleWrap="true";
const killBtn=mk(killWrap,"button","swPropChip",flowState.includeKill?"Target reduced to 0 HP · Included" :"Target reduced to 0 HP");
killBtn.type="button";
killBtn.dataset.weaponIncludeKill="true";
killBtn.setAttribute("aria-pressed",String(Boolean(flowState.includeKill)));
killBtn.addEventListener("click",()=>{
flowState.includeKill=!flowState.includeKill;
renderStep();
});
}

const postWrap=mk(pane,"section","weaponRiderSection");
postWrap.id="weaponAttackPostRiders"; postWrap.setAttribute("aria-label","Post-roll riders");
if (!flowState.outcome) {
mk(postWrap,"p","muted weaponResultHint","Select the roll result above to surface applicable riders and damage.");
} else {
const legal=flow.resultStep.legalPostRollRiders||[];
const step2DoubleRollTriggers=isDamagingOutcome&&Array.isArray(flow.resultStep.doubleRollTriggers)?flow.resultStep.doubleRollTriggers :[];
const eligibleDrKeys=new Set(step2DoubleRollTriggers.map(d=>String(d.key||d.canonicalKey||d.id||"").trim()).filter(Boolean));
for (const k of Array.from(flowState.selectedDoubleRollKeys)) { if (!eligibleDrKeys.has(String(k||"").trim())) flowState.selectedDoubleRollKeys.delete(k); }
if (legal.length > 0) {
const subLabel=flowState.outcome==="crit"?"Critical Hit Riders" :(flowState.outcome==="miss"?"On-Miss Riders" :(flowState.outcome==="failedSave"?"Failed-Save Riders" :"On-Hit Riders"));
const grp=mk(postWrap,"div","weaponRiderGroup"); grp.dataset.riderGroup="postRoll";
mk(grp,"div","weaponRiderSubhead",subLabel);
const listEl=mk(grp,"div","weaponRiderList");
for (const rider of legal) {
const rKey=riderKeyOf(rider);
if (_isZeroCostToggleablePostRider(rider)) {
_renderWeaponRiderRow(listEl,rider,pNow,sNow,trigger,dialog,{
mode:"include",phaseLabel:subLabel,isIncluded:flowState.selectedPostRollKeys.has(rKey),
selectedDamageTypeOption:flowState.selectedActionUpgradeDamageType,
onSelectDamageTypeOption:(_r, val)=>{ flowState.selectedActionUpgradeDamageType = val || ""; renderStep(); },
onToggleInclude:()=>{
if (flowState.selectedPostRollKeys.has(rKey)) {
flowState.selectedPostRollKeys.delete(rKey);
if(_extractRiderDamageTypeOptions(rider).some(o=>_matchRiderDt(o,flowState.selectedActionUpgradeDamageType)))flowState.selectedActionUpgradeDamageType="";
} else {
flowState.selectedPostRollKeys.add(rKey);
}
renderStep();
}
});
} else {
_renderWeaponRiderRow(listEl,rider,pNow,sNow,trigger,dialog,{
mode:"execute",phaseLabel:subLabel,isIncluded:flowState.appliedPostRollKeys.has(rKey),
selectedDamageTypeOption:flowState.selectedActionUpgradeDamageType,
onSelectDamageTypeOption:(_r, val)=>{ flowState.selectedActionUpgradeDamageType = val || ""; renderStep(); },
beforeExecute:()=>{
if (typeof beginWeaponAttackStepCommitPure==="function") beginWeaponAttackStepCommitPure(getLiveActor().session,txState,"result",{ mutateInPlace:true });
},
onExecuted:(_r,didMutate,spendAmount)=>{
flowState.postRiderSpent=true; flowState.selectedPostRollKeys.add(rKey); flowState.appliedPostRollKeys.add(rKey);
if (Number.isFinite(spendAmount)&&spendAmount>0){
if (!flowState.riderSpendAmounts||typeof flowState.riderSpendAmounts!=="object") flowState.riderSpendAmounts={};
flowState.riderSpendAmounts[rKey]=Math.trunc(spendAmount);
}
if (didMutate!==false){
if (typeof recordWeaponAttackStepMutationPure==="function") recordWeaponAttackStepMutationPure(txState,"result",{ mutateInPlace:true });
flowState.undoCount += 1; flowState.undoStack.push({ kind:"postRoll",key:rKey,step:"result" });
}
renderStep();
}
});
}
}
} else if (step2DoubleRollTriggers.length===0) {
mk(postWrap,"p","muted weaponResultHint",flowState.outcome==="miss"?"No on-miss riders for this weapon." :(flowState.outcome==="saved"?"No riders apply when the target succeeds." :"No post-roll riders for this outcome."));
}
if (step2DoubleRollTriggers.length > 0) {
const drGrp=mk(postWrap,"div","weaponRiderGroup"); drGrp.dataset.riderGroup="doubleRoll";
mk(drGrp,"div","weaponRiderSubhead","Double-Roll Triggers");
const drListEl=mk(drGrp,"div","weaponRiderList");
for (const drt of step2DoubleRollTriggers) {
const drKey=String(drt.key||drt.canonicalKey||drt.id||"").trim();
if (!drKey) continue;
const drTitle=(drt.modeLabel||(drt.mode==="disadvDoubleFail"?"Double Fail" :"Double Hit")) + " — " + (drt.sourceName||"Weapon Supremacy");
const drSummary=formatWeaponDoubleRollTriggerSummary(drt);
const drRow=_renderWeaponRiderRow(drListEl,{
...drt,canonicalKey:drKey,name:drTitle,title:drTitle,
summary:drSummary,phase:"result",kind:"doubleRollTrigger",available:true,costLabel:"Free"
},pNow,sNow,trigger,dialog,{
mode:"include",phaseLabel:"Double-Roll Triggers",isIncluded:flowState.selectedDoubleRollKeys.has(drKey),
onToggleInclude:()=>{ if (flowState.selectedDoubleRollKeys.has(drKey)) flowState.selectedDoubleRollKeys.delete(drKey); else flowState.selectedDoubleRollKeys.add(drKey); renderStep(); }
});
if (drRow) {
drRow.dataset.doubleRollKey=drKey;
drRow.dataset.doubleRollMode=drt.mode||"";
}
}
}
if (flowState.outcome==="hit"||flowState.outcome==="crit"||flowState.outcome==="failedSave") {
const resDt=new Set((flow.resultStep?.damageTypes||[]).map(t=>String(t||"").trim().toLowerCase()).filter(Boolean)),legK=new Set((legal||[]).map(r=>normalizeName(r?.canonicalKey||r?.id||r?.name||"")).filter(Boolean));
const dts=resDt.size?(resolveGrantedActions(pNow,sNow)||[]).filter(ga=>{const ag=ga?.grant;if(!ag||String(ag.triggerEvent||"").toLowerCase()!=="ondamage")return false;const rt=(Array.isArray(ag.triggerDamageTypes)?ag.triggerDamageTypes:[]).map(t=>String(t||"").trim().toLowerCase()).filter(Boolean);return rt.length&&rt.some(t=>resDt.has(t))&&!legK.has(normalizeName(ga.id||ga.name||""));}):[];
if(dts.length){
const g=mk(postWrap,"div","weaponRiderGroup");g.id="weaponAttackDamageTriggers";g.dataset.riderGroup="damageTrigger";mk(g,"div","weaponRiderSubhead","Triggered on Damage");const l=mk(g,"div","weaponRiderList");
for(const ga of dts){
const ag=ga.grant||{},tKey=String(ga.id||normalizeName(ga.name||"")).trim(),tTitle=ga.title||ga.name||"Trigger";
const usedTurn=Boolean(sNow?.playerCombat?.active&&((sNow.playerCombat.turnEconomy?.freeInterruptsUsedTurn?.[tKey]>0)||(sNow.playerCombat.turnEconomy?.freeInterruptsUsedRound?.[tKey]>0)));
const usedHere=flowState.undoStack.some(u=>u.kind==="damageTrigger"&&u.key===tKey),trigDis=ga.available===false||usedTurn||usedHere;
const row=mk(l,"div","weaponRiderRow"+(usedHere?" is-active":(trigDis?" is-unavailable":"")));row.dataset.damageTriggerKey=tKey;
const m=mk(row,"div","weaponRiderMain"),h=mk(m,"div","weaponRiderHead"),tb=mk(h,"button","ruleLink weaponRiderTitle",tTitle);tb.type="button";
tb.onclick=ev=>{const src=ga.source||{kind:"feature",name:ga.sourceName||tTitle};if(openRuleElement(src,ev.currentTarget,{profile:pNow,session:sNow}))return;showInfo(tTitle,[["Trigger","On damage"]],ga.summary||ag.summary||"");};
if(ga.costLabel&&ga.costLabel!=="Free")mk(h,"span","weaponRiderCost",ga.costLabel);
if(ga.summary||ag.summary)mk(m,"div","weaponRiderSummary",ga.summary||ag.summary);
const b=mk(mk(row,"div","weaponRiderActions"),"button","weaponRiderActionBtn"+(usedHere?" is-active":""),usedHere?"Used":"Use");b.type="button";b.disabled=trigDis;b.setAttribute("aria-label",(usedHere?"Used ":"Use ")+tTitle);
b.onclick=ev=>{
const cad=String(ga.cost?.cadence||ag.cadence||ga.cadence||"").trim();
const tu=(lbl,fn,mt)=>{
if (typeof beginWeaponAttackStepCommitPure==="function") beginWeaponAttackStepCommitPure(sNow,txState,"result",{ mutateInPlace:true });
const r=mutateSurface(lbl,fn,mt);
if(r!==false){
if (typeof recordWeaponAttackStepMutationPure==="function") recordWeaponAttackStepMutationPure(txState,"result",{ mutateInPlace:true });
flowState.undoCount+=1;flowState.undoStack.push({kind:"damageTrigger",key:tKey,step:"result"});
}
renderStep();return r;
};
if(Array.isArray(ag.triggerChoices?.options)&&ag.triggerChoices.options.length)openTriggerChoiceDialog({grant:ga,ag,title:tTitle,profile:pNow,session:sNow,trigger:ev.currentTarget,zone:ga.zone||"special",cadence:cad,grantKey:tKey,update:tu});
else tu("Used "+tTitle,nx=>{if(cad&&nx?.playerCombat?.active===true&&tKey){const _nc=String(cad).trim().toLowerCase().replace(/[\s_-]+/g,""),_te=nx.playerCombat.turnEconomy||(nx.playerCombat.turnEconomy={});if(_nc==="onceperturn"||_nc==="1/turn"||_nc==="turn"){_te.freeInterruptsUsedTurn=(_te.freeInterruptsUsedTurn&&typeof _te.freeInterruptsUsedTurn==="object")?_te.freeInterruptsUsedTurn:{};_te.freeInterruptsUsedTurn[tKey]=(Number(_te.freeInterruptsUsedTurn[tKey])||0)+1;}else if(_nc==="onceperround"||_nc==="1/round"||_nc==="round"){_te.freeInterruptsUsedRound=(_te.freeInterruptsUsedRound&&typeof _te.freeInterruptsUsedRound==="object")?_te.freeInterruptsUsedRound:{};_te.freeInterruptsUsedRound[tKey]=(Number(_te.freeInterruptsUsedRound[tKey])||0)+1;}}});
};
}
}
const reminders=[
...(flow.breakdown?.facts?.poisons||[]).map(p=>"Poison — " + p.name + ": " + p.detail),
...(flow.breakdown?.properties?.outcomes||[]).filter(o=>o?.property&&o?.detail).map(o=>o.property + ": " + o.detail)
];
if (reminders.length > 0) {
const remWrap=mk(postWrap,"div","weaponResultReminders");
mk(remWrap,"div","weaponRiderSubhead","Weapon Effects");
for (const rem of reminders) mk(remWrap,"p","weaponRiderSummary",rem);
}
}
}

if (flowState.undoCount > 0) {
const undoBtn=appendText(actions,"button","Undo"); undoBtn.type="button"; undoBtn.id="weaponAttackUndoBtn";
undoBtn.addEventListener("click",()=>{
popOneUndo();
flowState.undoCount=Math.max(0,flowState.undoCount - 1);
const popped=flowState.undoStack.pop();
if (popped?.kind==="postRoll"&&popped.key&&!flowState.undoStack.some(u=>u.kind==="postRoll"&&u.key===popped.key)) {
flowState.selectedPostRollKeys.delete(popped.key); flowState.appliedPostRollKeys.delete(popped.key);
if (flowState.riderSpendAmounts&&typeof flowState.riderSpendAmounts==="object") delete flowState.riderSpendAmounts[popped.key];
if(flowState.selectedActionUpgradeDamageType&&![...(flow.riderBuckets?.preAttack||[]).filter(r=>flowState.stagedPreAttackKeys.has(riderKeyOf(r))||flowState.committedPreAttackKeys.has(riderKeyOf(r))),...(flow.resultStep?.legalPostRollRiders||[]).filter(r=>flowState.selectedPostRollKeys.has(riderKeyOf(r))||flowState.appliedPostRollKeys.has(riderKeyOf(r)))].some(r=>_extractRiderDamageTypeOptions(r).some(o=>_matchRiderDt(o,flowState.selectedActionUpgradeDamageType))))flowState.selectedActionUpgradeDamageType="";
} else if (popped?.kind==="postRollAdjust"&&popped.key&&!flowState.undoStack.some(u=>u.kind==="postRollAdjust"&&u.key===popped.key)) {
flowState.postRollAdjustKeys.delete(popped.key);
}
if (popped?.kind==="commit"||(!popped&&flowState.undoCount===0)) {
if (typeof rollbackWeaponAttackToStepPure==="function") rollbackWeaponAttackToStepPure(getLiveActor().session,txState,"prepare",{ mutateInPlace:true });
transitionWeaponAttackStepPure(flowState,"prepare",{ mutateInPlace:true });
flowState.undoCount=0; flowState.undoStack=[]; flowState.selectedActionUpgradeDamageType="";
} else if (flowState.undoCount===0) flowState.postRiderSpent=false;
renderStep();
});
}

const againBtn=appendText(actions,"button","Attack again"); againBtn.type="button"; againBtn.id="weaponAttackAgainBtn";
againBtn.addEventListener("click",()=>{
resetWeaponAttackModalFlowStateForRepeat(flowState);
if (typeof resetWeaponAttackTransactionForRepeatPure==="function") {
resetWeaponAttackTransactionForRepeatPure(txState,{ mutateInPlace:true });
} else {
txState.committed=false; txState.activeStep="prepare";
}
renderStep();
});

const doneBtn=mk(actions,"button","restPrimary","Done"); doneBtn.type="button"; doneBtn.id="weaponAttackDoneBtn";
doneBtn.addEventListener("click",()=>dialog.close());
};

form.addEventListener("submit",event=>{
event.preventDefault();
const{pNow,sNow,curStats,rollMode,flow }=computeFlow();
if (flow.activeStep!=="prepare"){dialog.close(); return; }
if (!flow.valid||!flow.resourcePlan.canCommit||(flow.preparePreview?.riderModifiers?.pendingContests?.length||0) > 0) return;
const res=commitAttack(flow,pNow,sNow,curStats,rollMode);
if (res.delegatedPower) return;
const nextStep=resolveWeaponAttackNextStep(flow,"prepare");
if (nextStep==="outcome"||nextStep==="result"){
flowState.step=nextStep; flowState.outcome="";
renderStep();
} else dialog.close();
});

dialog.addEventListener("close",()=>{
if (typeof resolveWeaponAttackDismissPure==="function") {
resolveWeaponAttackDismissPure(getLiveActor().session,txState,{ mutateInPlace:true });
}
});

renderStep();
dialog.showModal();
}
let _activeRenderedActionRegistry=null;
function _createRenderedActionRegistry() {
return{ids:new Set(),keys:new Set(),baseKeys:new Set() };
}
function _registerRenderedAction(registry, name, options = {}) {
if (!registry) return;
const raw = String(options.canonicalName || name || "").replace(/\s*\[[^\]]+\]\s*$/, "");
const key = canonicalActionKey(raw);
const bkey = canonicalActionBaseKey(raw);
if (options.actionId) registry.ids.add(String(options.actionId));
if (key) registry.keys.add(key);
if (bkey && !options.skipBaseKey) registry.baseKeys.add(bkey);
}
function actionEntry(parent, name, text, options = {}) {
if (
options.resourceExhausted &&
!options.pressed &&
!options.bypassResources &&
getHideExhaustedResourceActions()
) {
_registerRenderedAction(options.registry || _activeRenderedActionRegistry, name, options);
return null;
}
const entry = appendText(parent, "div", "");
const _regRaw = String(options.canonicalName || name || "").replace(/\s*\[[^\]]+\]\s*$/, "");
const _regKey = canonicalActionKey(_regRaw);
const _regBaseKey = canonicalActionBaseKey(_regRaw);
if (entry.dataset) {
if (options.actionId) entry.dataset.actionId = String(options.actionId);
if (_regKey) entry.dataset.actionKey = _regKey;
if (_regBaseKey) entry.dataset.actionBaseKey = _regBaseKey;
if (options.grantKey) entry.dataset.grantKey = String(options.grantKey).trim();
const _teList = Array.isArray(options.triggerEvents)
? options.triggerEvents.map(x => String(x || "").trim()).filter(Boolean)
: (typeof options.triggerEvents === "string" ? options.triggerEvents.split(",").map(x => x.trim()).filter(Boolean) : []);
if (_teList.length) entry.dataset.triggerEvents = _teList.join(",");
if (options.requiresNotSurprised) entry.dataset.requiresNotSurprised = "true";
if (options.firstTurnOnly) entry.dataset.firstTurnOnly = "true";
if (options.firstRoundOnly) entry.dataset.firstRoundOnly = "true";
if (options.reactionPoolId) entry.dataset.reactionPoolId = String(options.reactionPoolId).trim();
if (options.cadence) entry.dataset.cadence = String(options.cadence).trim();
if (options.outOfCombatOnly) entry.dataset.outOfCombatOnly = "true";
if (options.offhandAttack) entry.dataset.offhandAttack = "true";
if (options.offhandMode) entry.dataset.offhandMode = String(options.offhandMode).trim();
if (options.extraActionRow) entry.dataset.extraActionRow = "true";
if (options.attackForgo) entry.dataset.attackForgo = "true";
}
_registerRenderedAction(options.registry || _activeRenderedActionRegistry, name, options);
entry.className = "swAction"
+ ((options.disabled && (!options.use || options.conditionalUnavailable)) ? " is-disabled" : "")
+ (options.conditionalUnavailable ? " is-conditional-unavailable" : "")
+ (options.weaponUnusable ? " is-weapon-unusable" : "");
if (options.conditionalUnavailable) {
entry.dataset.conditionalUnavailable = "true";
if (options.requirementCue) entry.dataset.requirementCue = options.requirementCue;
}
if (options.weaponUnusable) {
entry.dataset.weaponUnusable = "true";
}
const hasExtras = Boolean(options.extras && options.extras.length);
const { actions: right } = createRuleElementRow(entry, {
name,
summary: text || "",
details: options.details || null,
mode: options.mode || null,
onSummaryClick: options.onTextClick || null,
summaryTitle: "View attack & damage formula",
rowClass: "swActionRow",
actionsClass: "swActionRight",
alwaysCreateActions: Boolean(options.use || hasExtras),
extras: options.extras || null,
leadingIcon: options.leadingIcon || null
});
if (options.adjusted && typeof entry.querySelector === "function") {
const calcBtn = entry.querySelector(".actionCalcBtn");
if (calcBtn) calcBtn.classList.add("is-adjusted");
}
if (typeof entry.querySelectorAll === "function" && typeof document?.createDocumentFragment === "function") {
const re = /([+\u2212-]\d+(?:\s*[+\u2212-]\s*\d*d\d+)+|\b\d*d\d+(?:\s*[+\u2212-]\s*\d+)?\b|\b(?:(?:Force|Tech|Focus|Maneuver)\s+)?DC\s+\d+\b|(?:^|(?<=[\s(·]))[+\u2212-]\d+(?=\s|$|[),·]))/g;
for (const h of entry.querySelectorAll("small.muted,.actionCalcBtn")) {
for (const n of Array.from(h.childNodes || [])) {
if (n.nodeType !== 3 || !n.nodeValue) continue;
const raw = n.nodeValue; re.lastIndex = 0;
if (!re.test(raw)) continue;
const f = document.createDocumentFragment(); let l = 0, m; re.lastIndex = 0;
while ((m = re.exec(raw))) {
if (m.index > l) f.appendChild(document.createTextNode(raw.slice(l, m.index)));
const s = _agEl("span", "rollFormulaAtom", m[0]); f.appendChild(s);
l = m.index + m[0].length;
}
if (l < raw.length) f.appendChild(document.createTextNode(raw.slice(l)));
n.replaceWith(f);
}
}
}
if (options.use && right) {
const label = actionUseLabel(name, options);
const useBtn = appendText(right, "button", label);
useBtn.type = "button";
useBtn.className = "swActionUseBtn";
useBtn.disabled = Boolean(options.disabled);
if (useBtn.disabled && options.disabledTitle) {
appendDisabledReasonPill(right, options.disabledTitle, { before: useBtn, dedupeRoot: entry });
}
useBtn.setAttribute("aria-label", label + " " + name);
if (options.pressed !== undefined) useBtn.setAttribute("aria-pressed", String(options.pressed));
useBtn.addEventListener("click", options.use);
}
return entry;
}
function verifiedOptionTiming(rule) {
return rule?.mechanics?.timing || "";
}
function resolveActiveManeuvers(maneuverNames, sup, actionUpgrades = [], versatileManeuvers = []) {
const ownedSet = new Set((maneuverNames || []).map(normalizeName));
const versatileSet = new Set((versatileManeuvers || []).map(normalizeName));
const out = [];
const renderedBase = new Set();

for (const mName of maneuverNames || []) {
const rule = maneuverRule(mName);
const mech = rule?.mechanics || {};
const kind = verifiedOptionTiming(rule) || "free";
if (kind === "passive-upgrade") {
const parentName = mech.upgrades || "";
if (parentName && ownedSet.has(normalizeName(parentName))) continue;
const parentRule = maneuverRule(parentName);
if (!parentRule || renderedBase.has(normalizeName(parentRule.name))) continue;
}

const baseRule = (kind === "passive-upgrade" && mech.upgrades) ? (maneuverRule(mech.upgrades) || rule) : rule;
const baseName = baseRule?.name || mName;
const baseKey = normalizeName(baseName);
if (renderedBase.has(baseKey)) continue;
renderedBase.add(baseKey);

const baseMech = baseRule?.mechanics || {};
let slots = [verifiedOptionTiming(baseRule) || "free"];
let effectiveType = baseRule?.type || "General";
let displayName = baseName;
let summary = baseMech.summary || "";
let upgradeTag = "";
const extraDescriptions = [];

if (baseKey === "administer aid") {
if (ownedSet.has("administer aid (greater)")) {
slots = ["action", "bonus", "reaction"];
displayName = "Administer Aid (Greater)";
upgradeTag = "Greater";
extraDescriptions.push(maneuverRule("Administer Aid (Greater)")?.description);
} else if (ownedSet.has("administer aid (improved)")) {
slots = ["action", "bonus"];
displayName = "Administer Aid (Improved)";
upgradeTag = "Improved";
extraDescriptions.push(maneuverRule("Administer Aid (Improved)")?.description);
}
} else if (baseKey === "commander's strike") {
if (ownedSet.has("commander's strike (greater)")) {
slots = ["replace-attack", "bonus"];
displayName = "Commander's Strike (Greater)";
upgradeTag = "Greater";
summary = "Ally uses reaction to attack (+{supDie} damage)";
extraDescriptions.push(maneuverRule("Commander's Strike (Greater)")?.description);
} else if (ownedSet.has("commander's strike (improved)")) {
slots = ["bonus"];
displayName = "Commander's Strike (Improved)";
upgradeTag = "Improved";
summary = "Ally uses reaction to attack (+{supDie} damage)";
extraDescriptions.push(maneuverRule("Commander's Strike (Improved)")?.description);
}
} else if (baseKey === "call to arms" && ownedSet.has("call to arms (improved)")) {
displayName = "Call to Arms (Improved)";
upgradeTag = "Improved";
summary = "When surprised: act normally & extend to up to {supDie} allies";
extraDescriptions.push(maneuverRule("Call to Arms (Improved)")?.description);
} else if (baseKey === "effective flanking") {
if (ownedSet.has("effective flanking (greater)")) {
displayName = "Effective Flanking (Greater)";
upgradeTag = "Greater";
summary = "30 ft: add {supDie}{mentalManeuverModTerm} to first attack & damage roll before next turn";
extraDescriptions.push(maneuverRule("Effective Flanking (Improved)")?.description);
extraDescriptions.push(maneuverRule("Effective Flanking (Greater)")?.description);
} else if (ownedSet.has("effective flanking (improved)")) {
displayName = "Effective Flanking (Improved)";
upgradeTag = "Improved";
summary = "30 ft: add {supDie} to first attack & damage roll before next turn";
extraDescriptions.push(maneuverRule("Effective Flanking (Improved)")?.description);
}
} else if (baseKey === "parry" && ownedSet.has("parry (improved)")) {
effectiveType = "General";
displayName = "Parry (Improved)";
upgradeTag = "General";
summary = summary.replaceAll("{physicalManeuverModTerm}", "{generalManeuverModTerm}").replaceAll("{physicalManeuverMod}", "{generalManeuverMod}");
extraDescriptions.push(maneuverRule("Parry (Improved)")?.description);
} else if (baseKey === "sweeping attack" && ownedSet.has("sweeping attack (improved)")) {
displayName = "Sweeping Attack (Improved)";
upgradeTag = "Improved";
summary = "On melee hit: adjacent target in reach takes {supDie}{physicalManeuverModTerm} damage";
extraDescriptions.push(maneuverRule("Sweeping Attack (Improved)")?.description);
}

if (versatileSet.has(baseKey) && effectiveType !== "General") {
effectiveType = "General";
if (!upgradeTag) upgradeTag = "General";
summary = summary
.replaceAll("{physicalManeuverModSigned}", "{generalManeuverModSigned}")
.replaceAll("{mentalManeuverModSigned}", "{generalManeuverModSigned}")
.replaceAll("{physicalManeuverModTerm}", "{generalManeuverModTerm}")
.replaceAll("{mentalManeuverModTerm}", "{generalManeuverModTerm}")
.replaceAll("{physicalManeuverModMin0}", "{generalManeuverModMin0}")
.replaceAll("{mentalManeuverModMin0}", "{generalManeuverModMin0}")
.replaceAll("{physicalManeuverMod}", "{generalManeuverMod}")
.replaceAll("{mentalManeuverMod}", "{generalManeuverMod}");
}

const fullDescription = [baseRule?.description || "", ...extraDescriptions.filter(Boolean)].join("\n\n");
let finalSlots = slots;
if (Array.isArray(actionUpgrades) && actionUpgrades.length) {
const up = actionUpgrades.find(u => u.source?.kind !== "maneuver" && normalizeName(u.targetAction) === normalizeName(baseName));
if (up && up.newZone) {
finalSlots = [up.newZone];
}
}
out.push({
rule: baseRule,
displayName,
slots: finalSlots,
effectiveType,
save: baseMech.save || "",
saveDC: baseMech.save ? sup.dcFor(effectiveType) : 0,
summary,
upgradeTag,
fullDescription
});
}
return out;
}

function classifyHomebrewFeatureTiming(text) {
const head = String(text || "").slice(0, 260).toLowerCase();
if (/\buse your reaction\b|\bas a reaction\b/.test(head)) return "reaction";
if (/\buse your bonus action\b|\bas a bonus action\b|\bwith your bonus action\b/.test(head)) return "bonus";
if (/\buse your action\b|\bas an action\b/.test(head)) return "action";
if (/\bno action required\b|\bwhen you hit\b|\bwhen you roll\b|\bonce on each of your turns\b/.test(head)) return "free";
return "";
}

const SELF_STATE_MANEUVERS = {
"body over bother": {kind: "toggleEffect", effectName: "Body Over Bother", note: "Strength, Dexterity, and Constitution saves use best physical modifier"},
"mind over matter": {kind: "toggleEffect", effectName: "Mind Over Matter", note: "Intelligence, Wisdom, and Charisma saves use best mental modifier"},
"one with shadows": {kind: "applyCondition", conditionName: "Invisible", note: "One With Shadows (until move or hostile action)"},
"daring escape": {kind: "toggleEffect", effectName: "Daring Escape", note: "Disengaged · advantage against grapple, restrain, or slow"},
"deliberate movement": {kind: "toggleEffect", effectName: "Deliberate Movement", note: "Dashed · ignore difficult terrain"},
"dark transference": {kind: "regainHitDie"},
"evasive footwork": {kind: "rolledEffect", effectName: "Evasive Footwork", label: "AC bonus", scale: 1},
"primal endurance": {kind: "rolledEffect", effectName: "Primal Endurance", label: "Companion AC bonus", scale: 1, canTargetAlly: true, selfDefault: false},
"steady the nerves": {kind: "rolledEffect", effectName: "Steady the Nerves", label: "Saving throw bonus", scale: 1, canTargetAlly: true, selfDefault: true},
"precise movements": {kind: "rolledEffect", effectName: "Precise Movements", label: "Speed bonus (5 × die ft)", scale: 5, canTargetAlly: true, selfDefault: true},
"charge": {kind: "rolledEffect", effectName: "Charge", label: "Speed bonus (5 × die ft)", scale: 5, canTargetAlly: true, selfDefault: true},
"inner strength": {kind: "rolledTempHP", modType: "General", selfDefault: true},
"vanity": {kind: "rolledHeal", modType: "General", selfDefault: true},
"administer aid": {kind: "rolledHeal", modType: "Mental", selfDefault: false, canTargetAlly: true},
"adrenaline hit": {kind: "rolledHeal", modType: "Mental", healDieOnly: true, selfDefault: false, canTargetAlly: true, applyEffect: "Adrenaline Hit", persistentEffect: false},
"water of life": {kind: "rolledHeal", modType: "Mental", selfDefault: false, canTargetAlly: true},
"remove toxins": {kind: "rolledHeal", modType: "None", selfDefault: false, canTargetAlly: true, cureToxin: true},
"rally": {kind: "rolledTempHP", modType: "Mental", selfDefault: false, canTargetAlly: true},
"enhancement injection": {kind: "rolledTempHP", modType: "Mental", selfDefault: false, canTargetAlly: true, applyEffect: "Enhancement Injection"},
"encouraging pace": {kind: "rolledAnnounce", label: "Ally reaction movement (5 × die ft)", scale: 5},
"go get 'em": {kind: "rolledAnnounce", label: "Companion speed bonus (5 × die ft)", scale: 5},
"tenacity": {kind: "rolledAnnounce", label: "Stealth movement distance (5 × die ft)", scale: 5},
"shadow puppetry": {kind: "rolledAnnounce", label: "0-HP creature movement (5 × die ft)", scale: 5},
"encouraging speech": {kind: "rolledTempHP", modType: "Mental", selfDefault: false, canTargetAlly: true},
"you call this archaeology?": {kind: "rolledTempHP", modType: "Force", selfDefault: true, canTargetAlly: true},
"one step ahead": {kind: "rolledEffect", effectName: "One Step Ahead", label: "Initiative bonus", scale: 1},
"feinting attack": {kind: "toggleEffect", effectName: "Feinting Attack", note: "Advantage on next attack against feinted target this turn"},
"parry": {kind: "rolledEffectPlusMod", effectName: "Parry", label: "Melee damage reduction", modType: "Physical"},
"self-preservation": {kind: "rolledEffect", effectName: "Self-Preservation", label: "Saving throw bonus", scale: 1},
"firewall": {kind: "rolledEffect", effectName: "Firewall", label: "Tech saving throw bonus", scale: 1, canTargetAlly: true, selfDefault: true},
"one with the force": {kind: "rolledEffect", effectName: "One with the Force", label: "Constitution concentration save bonus", scale: 1},
"assist": {kind: "rolledEffect", effectName: "Assist", label: "Medicine check bonus", scale: 1},
"conceal": {kind: "rolledEffect", effectName: "Conceal", label: "Stealth check bonus", scale: 1},
"deceive": {kind: "rolledEffect", effectName: "Deceive", label: "Deception check bonus", scale: 1},
"empathize": {kind: "rolledEffect", effectName: "Empathize", label: "Insight check bonus", scale: 1},
"flex": {kind: "rolledEffect", effectName: "Flex", label: "Athletics check bonus", scale: 1},
"flourish": {kind: "rolledEffect", effectName: "Flourish", label: "Sleight of Hand check bonus", scale: 1},
"handle animal": {kind: "rolledEffect", effectName: "Handle Animal", label: "Animal Handling check bonus", scale: 1},
"investigate": {kind: "rolledEffect", effectName: "Investigate", label: "Investigation check bonus", scale: 1},
"naturalize": {kind: "rolledEffect", effectName: "Naturalize", label: "Nature check bonus", scale: 1},
"perceive": {kind: "rolledEffect", effectName: "Perceive", label: "Perception check bonus", scale: 1},
"perform": {kind: "rolledEffect", effectName: "Perform", label: "Performance check bonus", scale: 1},
"persuade": {kind: "rolledEffect", effectName: "Persuade", label: "Persuasion check bonus", scale: 1},
"pilot": {kind: "rolledEffect", effectName: "Pilot", label: "Piloting check bonus", scale: 1},
"program": {kind: "rolledEffect", effectName: "Program", label: "Technology check bonus", scale: 1},
"study": {kind: "rolledEffect", effectName: "Study", label: "Lore check bonus", scale: 1},
"survive": {kind: "rolledEffect", effectName: "Survive", label: "Survival check bonus", scale: 1},
"threaten": {kind: "rolledEffect", effectName: "Threaten", label: "Intimidation check bonus", scale: 1},
"tumble": {kind: "rolledEffect", effectName: "Tumble", label: "Acrobatics check bonus", scale: 1},
"assess the situation": {kind: "rolledEffect", effectName: "Assess the Situation", label: "Perception/Investigation bonus", scale: 1},
"wild senses": {kind: "rolledEffect", effectName: "Wild Senses", label: "Perception/Survival bonus", scale: 1},
"wrestle and drag": {kind: "toggleEffect", effectName: "Wrestle and Drag", note: "Drag grappled creature at full speed"},
"call to arms": {kind: "clearCondition", conditionName: "Surprised"}
};
function applyManeuverState(next, profile, maneuverName, rolledDie = 0, applyToSelf = true, useFreeD4 = false, targetRecipientIds = null) {
const key = normalizeName(maneuverName);
const sup = superiorityStats(profile, next);
if (useFreeD4 === "superiorityMastery") {
next.spent = next.spent || {};
const prevSm = next.spent.superiority_mastery_d4 !== undefined ? next.spent.superiority_mastery_d4 : (next.spent.superiorityMasteryD4 || 0);
const nextSm = Math.min(sup.freeD4Max || 0, prevSm + 1);
next.spent.superiorityMasteryD4 = nextSm;
next.spent.superiority_mastery_d4 = nextSm;
} else if (useFreeD4 === "splashFighter") {
next.spent = next.spent || {};
next.spent.splash_fighter_superiority = Math.min(sup.splashFighterD4Max || 0, (next.spent.splash_fighter_superiority || 0) + 1);
} else if (sup.qty > 0 && !useFreeD4) {
next.superiorityUsed = Math.min(sup.qty, (next.superiorityUsed || 0) + 1);
}
const spec = SELF_STATE_MANEUVERS[key];
if (!spec) return;
const supMinFloor = sup.minRollThreshold > 0
? (useFreeD4 ? (sw5eMinRollThreshold(4)) : sup.minRollThreshold)
: 0;
const dieVal = Math.max(supMinFloor || 1, Math.floor(Number(rolledDie) || 1));
const casting = castingStats(profile, next);
const ownedManSet = new Set((Array.isArray(next?.maneuvers) ? next.maneuvers : []).map(normalizeName));
const versatileList = generalManeuverOverrides(profile, next);
const isGeneralOverride = (key === "parry" && ownedManSet.has("parry (improved)"))
|| versatileList.some(v => normalizeName(v) === key);
const effModType = (isGeneralOverride && (spec.modType === "Physical" || spec.modType === "Mental")) ? "General" : spec.modType;
const modVal = effModType === "Mental" ? sup.mentalMod
: effModType === "Physical" ? sup.physicalMod
: effModType === "General" ? sup.generalMod
: effModType === "Force" ? (casting.hasForce && Number.isFinite(casting.forceMod) ? casting.forceMod : Math.max(modifier(effectiveScores(profile, next).Wisdom), modifier(effectiveScores(profile, next).Charisma)))
: 0;

const mRule = maneuverRule(maneuverName);
const mMeta = {
source: { kind: "maneuver", name: mRule?.name || maneuverName },
...(mRule?.durationSpec ? { durationSpec: mRule.durationSpec } : {}),
...(Array.isArray(mRule?.turnTriggers) && mRule.turnTriggers.length ? { turnTriggers: mRule.turnTriggers } : {})
};
if (spec.kind === "toggleEffect") {
next.effects = next.effects.filter(e => normalizeName(e.name) !== normalizeName(spec.effectName));
next.effects.push(conditionEntry(spec.effectName, 1, false, {id: newID(), note: spec.note || "", persistent: false, ...mMeta}));
} else if (spec.kind === "applyCondition") {
if (!next.effects.some(e => normalizeName(e.name) === normalizeName(spec.conditionName))) {
next.effects.push(conditionEntry(spec.conditionName, 1, false, {id: newID(), note: spec.note || "", persistent: true, ...mMeta}));
}
} else if (spec.kind === "regainHitDie") {
if (typeof recoverHitDice === "function") recoverHitDice(next, profile, 1); else next.hitDice = Math.min(profile.level, (next.hitDice || 0) + 1);
} else if (spec.kind === "clearCondition") {
next.effects = next.effects.filter(e => normalizeName(e.name) !== normalizeName(spec.conditionName));
} else {
const hasExplicitIds = Array.isArray(targetRecipientIds);
const doSelf = hasExplicitIds ? targetRecipientIds.includes("self") : Boolean(applyToSelf);
const companionIds = hasExplicitIds
? targetRecipientIds.filter(id => id && id !== "self" && id !== "external")
: [];
const targetComps = companionIds.length && Array.isArray(next.companions)
? companionIds.map(id => next.companions.find(c => String(c?.id) === String(id))).filter(Boolean)
: [];

if (spec.kind === "rolledEffect") {
const val = dieVal * (spec.scale || 1);
const noteVal = spec.scale === 5 ? ("+" + val + " ft") : ("+" + val);
if (doSelf) {
next.effects = next.effects.filter(e => normalizeName(e.name) !== normalizeName(spec.effectName));
next.effects.push(conditionEntry(spec.effectName, val, false, {id: newID(), note: noteVal, persistent: false, ...mMeta}));
}
if (targetComps.length && typeof applyAllyTargetedOutcomeToCompanion === "function") {
for (const comp of targetComps) {
applyAllyTargetedOutcomeToCompanion(comp, profile, next, {
effectEntry: conditionEntry(spec.effectName, val, false, {id: newID(), note: noteVal, persistent: false, ...mMeta})
});
}
}
} else if (spec.kind === "rolledEffectPlusMod" && doSelf) {
const val = Math.max(1, dieVal + modVal);
next.effects = next.effects.filter(e => normalizeName(e.name) !== normalizeName(spec.effectName));
next.effects.push(conditionEntry(spec.effectName, val, false, {id: newID(), note: "", persistent: false, ...mMeta}));
} else if (spec.kind === "rolledHeal") {
const amount = Math.max(1, dieVal + (spec.healDieOnly ? 0 : modVal));
if (doSelf) {
recoverHP(next, amount, hitPointMaximum(profile, next));
if (spec.cureToxin) {
const idx = next.effects.findIndex(e => normalizeName(e.name) === "poisoned" || normalizeName(e.name) === "diseased");
if (idx >= 0) {
const removedName = normalizeName(next.effects[idx].name);
next.effects.splice(idx, 1);
if (Array.isArray(next.conditions)) next.conditions = next.conditions.filter(c => normalizeName(c) !== removedName);
} else if (Array.isArray(next.conditions)) {
const cIdx = next.conditions.findIndex(c => normalizeName(c) === "poisoned" || normalizeName(c) === "diseased");
if (cIdx >= 0) next.conditions.splice(cIdx, 1);
}
}
if (spec.applyEffect && modVal > 0) {
next.effects = next.effects.filter(e => normalizeName(e.name) !== normalizeName(spec.applyEffect));
next.effects.push(conditionEntry(spec.applyEffect, modVal, false, {id: newID(), note: "−" + modVal + " damage", persistent: spec.persistentEffect !== false, ...mMeta}));
}
}
if (targetComps.length && typeof applyAllyTargetedOutcomeToCompanion === "function") {
for (const comp of targetComps) {
applyAllyTargetedOutcomeToCompanion(comp, profile, next, {
healAmount: amount,
...(spec.cureToxin ? { cleanseConditions: ["Poisoned", "Diseased"] } : {}),
...(spec.applyEffect && modVal > 0 ? {
effectEntry: conditionEntry(spec.applyEffect, modVal, false, {id: newID(), note: "−" + modVal + " damage", persistent: spec.persistentEffect !== false, ...mMeta})
} : {})
});
}
}
} else if (spec.kind === "rolledTempHP") {
const amount = Math.max(1, dieVal + modVal);
const effTarget = spec.applyEffect || maneuverName;
if (doSelf) {
setSessionTempHp(next, amount, { name: maneuverName, effectName: effTarget });
if (spec.applyEffect && modVal > 0) {
next.effects = next.effects.filter(e => normalizeName(e.name) !== normalizeName(spec.applyEffect));
next.effects.push(conditionEntry(spec.applyEffect, modVal, false, {id: newID(), note: "+" + modVal + " Strength/Constitution", persistent: true, ...mMeta}));
}
}
if (targetComps.length && typeof applyAllyTargetedOutcomeToCompanion === "function") {
for (const comp of targetComps) {
applyAllyTargetedOutcomeToCompanion(comp, profile, next, {
tempHpAmount: amount,
tempHpName: maneuverName,
tempHpEffectName: effTarget,
...(spec.applyEffect && modVal > 0 ? {
effectEntry: conditionEntry(spec.applyEffect, modVal, false, {id: newID(), note: "+" + modVal + " Strength/Constitution", persistent: true, ...mMeta})
} : {})
});
}
}
}
}
}
function openManeuverRollDialog(displayName, baseName, trigger, forceFreeD4 = false, summaryOverride = "", freeD4Source = "", onDone = null) {
const {profile, session} = app.character;
const sup = superiorityStats(profile, session);
const traits = characterTraits(profile, session);
const hasKU = Boolean(classLevelOf(profile, "Scholar") >= 20);
const masteryFreeLeft = Math.max(0, (sup.freeD4Max || 0) - (session.spent?.superiority_mastery_d4 !== undefined ? session.spent.superiority_mastery_d4 : (session.spent?.superiorityMasteryD4 || 0)));
const masteryPicks = Array.isArray(session.combatOptionChoices?.["Superiority Mastery: Free d4 Maneuver"])
? session.combatOptionChoices["Superiority Mastery: Free d4 Maneuver"]
: (Array.isArray(session.combatOptionChoices?.["Superiority Mastery"]) ? session.combatOptionChoices["Superiority Mastery"] : []);
const hasMasteryFree = Boolean(masteryFreeLeft > 0 && masteryPicks.some(p => normalizeName(p) === normalizeName(baseName)));
const splashFighterLeft = Math.max(0, (sup.splashFighterD4Max || 0) - (session.spent?.splash_fighter_superiority || 0));
const hasSplashFighterD4 = Boolean(splashFighterLeft > 0);
const resolvedSource = freeD4Source || (hasKU ? "knowledgeUnbound" : (hasMasteryFree ? "superiorityMastery" : (hasSplashFighterD4 ? "splashFighter" : "")));
const freeOnly = Boolean(forceFreeD4 || (resolvedSource && sup.remaining <= 0));
const freeLabel = resolvedSource === "superiorityMastery" ? "Superiority Mastery" : (resolvedSource === "splashFighter" ? "Splashclass Superiority" : "Knowledge Unbound");
const spec = SELF_STATE_MANEUVERS[normalizeName(baseName)];
const baseSides = parseNumericStat(String(sup.size || "d4").replace(/^d/i, "")) || 4;
let useFreeD4 = freeOnly ? (resolvedSource || true) : false;
const activeSides = () => useFreeD4 ? 4 : baseSides;
const {dialog, form, body, field, note, confirm} = createModalFrame(displayName, trigger);
confirm.textContent = freeOnly ? ("Use Free d4 (" + freeLabel + ")") : "Spend 1 Superiority Die";
const rule = maneuverRule(baseName);
const rawSummary = summaryOverride || rule?.mechanics?.summary || "Roll your superiority die (" + (sup.size || "d4") + ").";
note(interpolateRuleTokens(rawSummary, profile, session));
let kuCheck = null;
if (resolvedSource && !freeOnly) {
const kuWrap = _agEl("label", "row");
kuCheck = document.createElement("input");
kuCheck.type = "checkbox";
kuCheck.checked = false;
kuWrap.append(kuCheck, document.createTextNode(" Use " + freeLabel + " (roll d4 without spending a superiority die" + (resolvedSource === "superiorityMastery" ? " · " + masteryFreeLeft + "/" + sup.freeD4Max + " left" : "") + ")"));
body.append(kuWrap);
}
const activeMinFloor = () => sup.minRollThreshold > 0
? (useFreeD4 ? (sw5eMinRollThreshold(4)) : sup.minRollThreshold)
: 0;
const initMinFloor = activeMinFloor();
const initSides = freeOnly ? 4 : baseSides;
const initDieStr = formatDiceWithMin(1, initSides, initMinFloor);
const previewModVal = (() => {
if (!spec || (spec.kind !== "rolledEffectPlusMod" && spec.kind !== "rolledTempHP" && spec.kind !== "rolledHeal")) return 0;
if (spec.healDieOnly) return 0;
const ownedManSet = new Set((Array.isArray(session?.maneuvers) ? session.maneuvers : []).map(normalizeName));
const versatileList = generalManeuverOverrides(profile, session);
const baseKey = normalizeName(baseName);
const isGen = (baseKey === "parry" && ownedManSet.has("parry (improved)")) || versatileList.some(v => normalizeName(v) === baseKey);
const effType = (isGen && (spec.modType === "Physical" || spec.modType === "Mental")) ? "General" : spec.modType;
if (effType === "Force") {
const cast = castingStats(profile, session);
const sc = effectiveScores(profile, session);
return (cast?.hasForce && Number.isFinite(cast.forceMod)) ? cast.forceMod : Math.max(modifier(sc.Wisdom), modifier(sc.Charisma));
}
return effType === "Mental" ? sup.mentalMod : effType === "Physical" ? sup.physicalMod : effType === "General" ? sup.generalMod : 0;
})();
const dieField = createDieRollField(body, {
diceCount: 1,
dieSides: initSides,
minFloor: initMinFloor,
label: freeOnly ? (freeLabel + " die (" + initDieStr + " · free)") : ("Superiority die (" + initDieStr + ")"),
impactPreview: () => useFreeD4 === "splashFighter"
? ("Splashclass Superiority dice: " + splashFighterLeft + " → " + Math.max(0, splashFighterLeft - 1) + " d4")
: (useFreeD4
? (freeLabel + " · 0 superiority dice spent (" + sup.remaining + "/" + sup.qty + " remain)")
: ("Superiority dice: " + sup.remaining + " → " + Math.max(0, sup.remaining - 1))),
onChange: (raw, total) => {
const scaled = (spec?.kind === "rolledEffectPlusMod" && total)
? ("−" + Math.max(1, total + previewModVal) + " dmg")
: (spec?.kind === "rolledTempHP" && total)
? ("+" + Math.max(1, total + previewModVal) + " temp HP")
: (spec?.kind === "rolledHeal" && total)
? ("+" + Math.max(1, total + previewModVal) + " HP")
: ((spec?.scale && total) ? ("+" + (total * spec.scale) + (spec.scale === 5 ? " ft" : "")) : (total ? ("+" + total) : ""));
if (useFreeD4) confirm.textContent = scaled ? ("Use Free d4 (" + scaled + ")") : ("Use Free d4 (" + freeLabel + ")");
else confirm.textContent = scaled ? ("Spend 1 Die (" + scaled + ")") : "Spend 1 Superiority Die";
}
});
const input = dieField.input;
if (kuCheck) {
kuCheck.addEventListener("change", () => {
useFreeD4 = kuCheck.checked ? resolvedSource : false;
input.max = String(activeSides());
if (Number(input.value) > activeSides()) input.value = String(activeSides());
input.dispatchEvent(new Event("input"));
});
}

let selfCheck = null;
let recipientPicker = null;
if (spec?.canTargetAlly) {
const recModel = (typeof resolveAllyTargetingRecipients === "function")
? resolveAllyTargetingRecipients(profile, session, {
targetScope: "selfOrAllies",
cleanseConditions: spec.cureToxin ? ["Poisoned", "Diseased"] : [],
defaultRecipientId: spec.selfDefault
? "self"
: ((Array.isArray(session.companions) && session.companions[0]?.id) ? String(session.companions[0].id) : "external")
})
: null;
if (recModel && recModel.hasCompanions && typeof renderAllyRecipientPicker === "function") {
recipientPicker = renderAllyRecipientPicker(body, recModel, {
label: "Recipient",
externalLabel: "Other ally (external)"
});
} else {
const wrap = _agEl("label", "row");
selfCheck = document.createElement("input");
selfCheck.type = "checkbox";
selfCheck.checked = Boolean(spec.selfDefault);
const selfLbl = spec.kind === "rolledHeal" || spec.kind === "rolledTempHP"
? " Apply healing / temporary HP to myself"
: " Apply effect to myself";
wrap.append(selfCheck, document.createTextNode(selfLbl));
body.append(wrap);
}
}
form.addEventListener("submit", event => {
event.preventDefault();
const rolled = clamp(Math.max(activeMinFloor() || 1, Math.floor(Number(input.value) || 1)), 1, activeSides());
const selectedIds = recipientPicker ? recipientPicker.getSelectedIds() : null;
const selectedRecs = recipientPicker ? recipientPicker.getSelectedRecipients() : [];
const toSelf = recipientPicker ? recipientPicker.isSelfSelected() : (selfCheck ? selfCheck.checked : true);
const isFree = useFreeD4;
dialog.close();
const announceSuffix = (spec?.kind === "rolledAnnounce") ? (" (+" + (rolled * (spec.scale || 1)) + (spec.scale === 5 ? " ft" : "") + ")") : "";
const targetSuffix = (recipientPicker && selectedRecs.length)
? (" → " + (typeof formatAllyRecipientSelectionSummary === "function" ? formatAllyRecipientSelectionSummary(selectedRecs) : selectedRecs[0].label))
: "";
const prefix = isFree === "superiorityMastery" ? "Used maneuver (Superiority Mastery d4) · "
: isFree === "splashFighter" ? "Used maneuver (Splashclass d4) · "
: isFree ? "Used maneuver (Knowledge Unbound d4) · " : "Used maneuver · ";
update(prefix + displayName + announceSuffix + targetSuffix, (next, prof) => {
applyManeuverState(next, prof, baseName, rolled, toSelf, isFree, selectedIds);
});
if (typeof onDone === "function") onDone();
});
dialog.showModal();
input.focus();
}
function _buildActionsRenderContext(profile, session, zones = {}) {
const action = zones.action || null;
const bonus = zones.bonus || null;
const reaction = zones.reaction || null;
const free = zones.free || null;
const freeTarget = zones.freeTarget || free || action;
const equipped = Array.isArray(session.equipped) ? session.equipped : [];
const spent = session.spent || {};
const blocked = isIncapacitated(session, profile);
const canReactNow = canReact(session, profile);
const c = conditionState(session, profile);
const armor = armorStats(profile, session);
const raging = Boolean(session.rage);
const traits = characterTraits(profile, session);
const casting = castingStats(profile, session);
const step = classLevelStep(profile);
const equippedWeapons = equipped.filter(item => item.equipped && weaponStats(profile, item, raging, session));
const weapons = equippedWeapons.filter(item => canUseWeapon(session, item, profile));
const trackFirstAttack = Boolean(session.weaponAttackStarted || weapons.some(item => {
const wp = weaponStats(profile, item, raging, session).weaponProperties;
return wp.defensive || wp.reckless;
}));
const conjuredWeapons = resolveConjuredWeapons(profile, session, raging);
const unarmed = weaponStats(profile, "unarmed", raging, session);
unarmed.armorPenalty = armor.nonproficient;
const hasEffect = name => (session.effects || []).some(e => normalizeName(e.name) === normalizeName(name));
const interp = (str, iOpts = null) => (interpolateRuleTokens(str, profile, session, iOpts));
const classLevels = {
berserker: classLevelOf(profile, "Berserker"),
sentinel: classLevelOf(profile, "Sentinel"),
consular: classLevelOf(profile, "Consular"),
operative: classLevelOf(profile, "Operative"),
guardian: classLevelOf(profile, "Guardian"),
fighter: classLevelOf(profile, "Fighter"),
monk: classLevelOf(profile, "Monk"),
scout: classLevelOf(profile, "Scout"),
engineer: classLevelOf(profile, "Engineer"),
scholar: classLevelOf(profile, "Scholar")
};
return {
zones: { action, bonus, reaction, free, freeTarget },
equipped, spent, blocked, canReactNow, c, armor, raging, traits, casting, step,
equippedWeapons, weapons, conjuredWeapons, trackFirstAttack, unarmed, hasEffect, interp, classLevels,
renderedActions: _createRenderedActionRegistry()
};
}
function _resolveActionsRenderContext(profile, session, ctx) {
if (!profile || !session) return null;
if (ctx && ctx.zones) return ctx;
const action = getElementById("actions");
const bonus = getElementById("bonus");
const reaction = getElementById("reaction");
const free = getElementById("freeTriggers");
if (!action && !bonus && !reaction && !free) return null;
return _buildActionsRenderContext(profile, session, { action, bonus, reaction, free, freeTarget: free || action });
}
function _actionRestrictionText(profile, session, c, blocked) {
if (c.dead) return "Dead";
if (blocked) return "Incapacitated. Actions and reactions are unavailable.";
if (c.shocked) {
const eg = resolveDefenseEffects(profile, session).combatTraits.find(ct => ct.kind === "shockedReactionChoice");
return eg
? ("Shocked (" + (eg.source || "Reaction Choice") + ") · Start of turn: keep reaction OR take action + bonus action")
: "Shocked · Action or bonus action · no reactions";
}
return "";
}
function _openConjuredWeaponSource(wRule, name, stats, trigger, profile, session) {
const src = wRule?._conjuredSource || null;
if (src && openRuleElement(src, trigger || null)) return true;
const facts = [
["Category", "Conjured Weapon"],
...(wRule?._conjuredSourceName ? [["Source", wRule._conjuredSourceName]] : []),
...(stats ? [["Attack", _weaponToHitDisplay(stats)], ["Damage", damageNotation(stats)]] : [])
];
const body = (wRule?._conjuredNotes || []).join("\n\n") || "Temporary conjured weapon.";
showInfo(name || wRule?.name || "Conjured Weapon", facts, body);
return true;
}
function renderWeaponAndShieldActions(profile, session, ctx) {
const c0 = _resolveActionsRenderContext(profile, session, ctx);
if (!c0) return;
const { zones: { action, bonus, reaction, freeTarget }, equipped, spent, blocked, canReactNow, c, armor, raging, equippedWeapons, weapons, conjuredWeapons, trackFirstAttack, unarmed } = c0;

const extraAtkTraits = (resolveDefenseEffects(profile, session).combatTraits || [])
.filter(ct => ct.kind === "extraAttack" && Number.isFinite(ct.value));
const extraAtkTraitMax = extraAtkTraits.reduce((m, ct) => Math.max(m, ct.value), 1);
const effAttacks = Math.max(profile.attacks || 1, extraAtkTraitMax);
if (effAttacks > 1) {
const winningExtraAtkTraits = extraAtkTraits.filter(ct => ct.value === effAttacks);
const winningExtraAtk = ((profile.attacks || 1) >= effAttacks
? winningExtraAtkTraits.find(ct => ct.sourceObj?.kind === "class")
: winningExtraAtkTraits.find(ct => ct.sourceObj?.kind && ct.sourceObj.kind !== "class"))
|| winningExtraAtkTraits[0]
|| null;
actionEntry(action, "Attack", effAttacks + " attacks per Attack action", {
details: ev => {
const triggerEl = ev?.currentTarget || null;
const srcObj = winningExtraAtk?.sourceObj || null;
const srcKind = String(srcObj?.kind || "").trim();
if (srcObj) {
if (srcKind === "class") {
const clsName = srcObj.name || profile.className;
const featName = (clsName === "Fighter" && effAttacks >= 4) ? "Master of Combat"
: (clsName === "Fighter" && effAttacks >= 3) ? "Greater Extra Attack"
: "Extra Attack";
if (openRuleElement({ kind: "classFeature", name: featName, className: clsName }, triggerEl)) return;
} else if (srcKind === "archetype") {
const archName = srcObj.name || winningExtraAtk.source || "";
const clsName = srcObj.className || profile.className || "";
const activeEffName = typeof winningExtraAtk.when?.activeEffect === "string" ? winningExtraAtk.when.activeEffect : "";
if (activeEffName && openRuleElement({ kind: "archetypeFeature", name: activeEffName, archetypeName: archName, className: clsName }, triggerEl)) return;
if (openRuleElement({ kind: "archetypeFeature", name: "Extra Attack", archetypeName: archName, className: clsName }, triggerEl)) return;
if (openRuleElement({ kind: "archetype", name: archName, className: clsName }, triggerEl)) return;
} else if (srcKind === "power" || srcKind === "activePower") {
if (openRuleElement({ kind: "power", name: srcObj.name || winningExtraAtk.source }, triggerEl)) return;
} else if (openRuleElement(srcObj, triggerEl)) {
return;
}
}
const fallbackSrcName = winningExtraAtk?.source || profile.className || "Feature";
const fallbackTitle = (typeof winningExtraAtk?.when?.activeEffect === "string" && winningExtraAtk.when.activeEffect)
? winningExtraAtk.when.activeEffect
: (classLevelOf(profile, "Fighter") >= 20 ? "Master of Combat"
: classLevelOf(profile, "Fighter") >= 11 ? "Greater Extra Attack"
: "Extra Attack");
if (!srcObj && openRuleElement({ kind: "classFeature", name: fallbackTitle, className: profile.className }, triggerEl)) return;
showInfo(fallbackTitle, [["Source", fallbackSrcName]], winningExtraAtk?.note || classRule(profile, fallbackTitle) || classRule(profile, "Extra Attack") || ("You can attack " + effAttacks + " times whenever you take the Attack action on your turn."));
}
});
}

for (const item of equippedWeapons) {
const stats = weaponStats(profile, item, raging, session);
stats.armorPenalty = armor.nonproficient;
const extras = [];
const mkWepBtn = (txt, aria, fn) => { const b = Object.assign(document.createElement("button"), { type: "button", className: "swWeaponToggle", textContent: txt }); if (aria) b.setAttribute("aria-label", aria); b.addEventListener("click", fn); extras.push(b); return b; };
const updWep = (msg, fn) => update(msg, next => { const t = next.equipped.find(e => e.id === item.id); if (t) fn(t); });
if (stats.thrown) mkWepBtn(stats.thrownMode ? "Thrown" : "Melee", "Toggle melee or thrown attack for " + item.name, () => updWep("Switched " + item.name + " mode", t => { t.thrownMode = !t.thrownMode; }));
if (stats.switchSpec) mkWepBtn(stats.switchActive ? "Alt: " + stats.switchActiveType : "Primary", "Toggle Switch weapon damage mode for " + item.name, () => updWep("Switched " + item.name + " damage mode", t => { const ts = stats.switchSpec.types; if (!stats.switchActive) t.switchMode = ts[0]; else { const i = ts.indexOf(stats.switchActiveType); t.switchMode = i >= 0 && i + 1 < ts.length ? ts[i + 1] : false; } }));
if (stats.modalModes?.length > 1) mkWepBtn(stats.modalModeName, "Switch Modal weapon mode for " + item.name, () => updWep("Switched " + item.name + " mode", t => { t.modalIndex = ((Number(t.modalIndex) || 0) + 1) % stats.modalModes.length; }));
if (stats.interlocking) mkWepBtn(stats.detached ? "Detached" : "Combined", (stats.detached ? "Reattach " : "Detach ") + item.name, () => updWep((stats.detached ? "Reattached " : "Detached ") + item.name, t => { t.detached = !t.detached; }));
if (stats.loadedAmmo) {
  const b = mkWepBtn(stats.loadedAmmo, "Unload " + stats.loadedAmmo + " from " + item.name, () => updWep("Unloaded " + stats.loadedAmmo + " from " + item.name, t => { t.loadedAmmo = ""; }));
  b.appendChild(createDialogCloseIcon());
}
for (const enh of stats.activeEnhancements || []) {
  const btn = _agBtn("swWeaponToggle", enh.name);
  btn.appendChild(createDialogCloseIcon());
  btn.setAttribute("aria-label", "Remove " + enh.name + " from " + item.name);
  btn.addEventListener("click", () => update("Removed " + enh.name + " from " + item.name, next => {
    next.consumableEffects = (next.consumableEffects || []).filter(ce =>
      enh.id ? ce.id !== enh.id : !(ce.targetItemId === item.id && normalizeName(ce.name) === normalizeName(enh.name))
    );
  }));
  extras.push(btn);
}
for (const pois of stats.activePoisons || []) {
  const btn = _agBtn("swWeaponToggle", pois.name + (pois.shotsMax > 0 ? (" (" + pois.shotsRemaining + "/" + pois.shotsMax + ")") : ""));
  btn.appendChild(createDialogCloseIcon());
  btn.setAttribute("aria-label", "Clear " + pois.name + " from " + item.name);
  btn.addEventListener("click", () => update("Cleared " + pois.name + " from " + item.name, next => {
    next.consumableEffects = (next.consumableEffects || []).filter(ce =>
      pois.id ? ce.id !== pois.id : !(ce.targetItemId === item.id && normalizeName(ce.name) === normalizeName(pois.name))
    );
  }));
  extras.push(btn);
}
const shortTags = [];
const eqQtyRow = itemEquippedQty(item); if (eqQtyRow > 1) shortTags.push("×" + eqQtyRow + " equipped");
for (const enh of stats.activeEnhancements || []) {
if (enh.grantedLabel) shortTags.push(enh.grantedLabel);
}
for (const pois of stats.activePoisons || []) {
shortTags.push(
pois.name + ": DC " + pois.saveDC + " " + pois.saveAbility + " · " + pois.damage +
(pois.shotsMax > 0 ? (" · " + pois.shotsRemaining + "/" + pois.shotsMax + " shots") : "")
);
}
if (!stats.proficient) shortTags.push("Not proficient");
if (stats.doubleProp) shortTags.push("Double");
if (stats.critDice > 0) shortTags.push("+" + stats.critDice + (stats.critDice === 1 ? " crit die" : " crit dice"));
if (c.prone && stats.ranged) {
const hasCommandoProne = resolveDefenseEffects(profile, session).combatTraits.some(ct => ct.kind === "noProneCloseRangedDisadv");
shortTags.push(hasCommandoProne ? "Commando: no Prone disadvantage within 30 ft" : "Prone: disadvantage within 30 ft");
}
const props = stats.weaponProperties;
const usable = weapons.includes(item);
const unusableReason = !usable
? ((weaponUnusableReason(session, item, profile)) || "Requires a free hand")
: "";
const options = weaponAttackOptions(stats);
const reloadCap = props.reload || stats.effectiveReload || 0;
const loaded = weaponLoadedShots(item, reloadCap, stats.modalModeName);
const perShotStdAmmoRow = (!stats.loadedAmmo && reloadCap === 0 && stats.standardAmmo?.perShot) ? stats.standardAmmo : null;
const perShotMissingReason = (perShotStdAmmoRow)
? missingRequiredItemReason(session, perShotStdAmmoRow.ammoName, 1)
: "";
const hasPerShotAmmo = Boolean(perShotStdAmmoRow && ((carriedInventoryCount(session, perShotStdAmmoRow.ammoName) > 0) || Boolean(perShotMissingReason)));
const hasShotTrackedPoison = Boolean((stats.activePoisons || []).some(p => p.shotsMax > 0));
const hasWeaponRiders = resolveWeaponAttackRiders(profile, session, { ...stats, id: item.id, name: item.name, unarmed: Boolean(item.unarmed) }).all.length > 0;
const hasDamagePhaseGrants = Boolean(buildWeaponDamagePhaseGrants(stats).hasAny);
const isConsumableThrowRow = Boolean(stats.thrownMode && !props.returning && !resolveCombatEffects(profile, session).weaponRules.some(w => w.kind === "returningAttacks") && isEquipmentConsumptionTracked(session));
const useAttack = trackFirstAttack || props.restriction || props.modes.length || props.conversion || props.dire || props.piercing || props.reckless || loaded != null || hasPerShotAmmo || hasShotTrackedPoison || hasWeaponRiders || hasDamagePhaseGrants || isConsumableThrowRow;
const fireOnly = Boolean(props.restriction);
const noAtk = Boolean(stats.noAttackRoll);
const summary = (fireOnly
? (options.map(option => option.label + (option.saveDC != null ? " DC " + option.saveDC : "")).join(" / ") || "No compatible firing mode")
: noAtk
? ((stats.noAttackRollLabel || "No attack roll") + " · " + damageNotation(stats))
: _weaponToHitDisplay(stats) + " to hit · " + damageNotation(stats)) + (stats.hasManualOverride ? " *" : "");
if (loaded != null && useAttack) shortTags.push(loaded + "/" + reloadCap + " loaded");
if (perShotMissingReason) shortTags.push(perShotMissingReason);
const wepBypassState = typeof hasElementRestrictionBypass === "function" && hasElementRestrictionBypass(session, "weapon", item.id || item.name, item.name, "state");
const wepBypassRes = hasElementRestrictionBypass(session, "weapon", item.id || item.name, item.name, "resources");
const effectiveUsable = usable || wepBypassState || wepBypassRes;
const isHeld1HRow = !effectiveUsable && isWeaponHoldingOneHand(item, profile, session);
const effectivePerShotMissing = wepBypassRes ? "" : perShotMissingReason;
const unusablePill = !effectiveUsable ? (() => {
const pill = _agEl("span", "actionReqPill is-weapon-unusable", unusableReason || "Requires a free hand");
return pill;
})() : null;
const wepRuleForIcon = itemRule(item.name, item);
const wepClsForIcon = String(wepRuleForIcon?.proficiencyClassification || wepRuleForIcon?.classification || item?.classification || "").toLowerCase();
const wepLeadingIcon = wepClsForIcon.includes("lightweapon") ? "lightsaber" : (wepClsForIcon.includes("blaster") ? "blaster" : "");
actionEntry(action, item.name, [summary, ...shortTags].join(" · "), {
leadingIcon: wepLeadingIcon || null,
mode: fireOnly || noAtk || !effectiveUsable ? null : attackMode(session, stats, "action"),
details: () => _openItemInfoLazy(item.name, item),
onTextClick: event => showWeaponMathPopover(event.currentTarget, item.name, stats, profile, session, item),
adjusted: Boolean(stats.hasManualOverride),
weaponUnusable: !effectiveUsable,
extras: effectiveUsable ? extras : [unusablePill].filter(Boolean),
use: (useAttack || isHeld1HRow) ? event => openWeaponAttack(event.currentTarget, profile, session, item, stats, "action", trackFirstAttack) : null,
disabled: (!effectiveUsable && !isHeld1HRow) || (!wepBypassState && blocked) || !options.length || Boolean(effectivePerShotMissing),
disabledTitle: (!effectiveUsable && !isHeld1HRow) ? (unusableReason || "Requires a free hand") : (effectivePerShotMissing || "")
});
if (effectiveUsable && useAttack && loaded != null && loaded < reloadCap) {
const effNoHand = !wepBypassState && !wepBypassRes && !stats.noFreeHandReload && !weaponHasFreeHand(session, item, profile);
const stdAmmo = !stats.loadedAmmo ? stats.standardAmmo : null, trackEq = isEquipmentConsumptionTracked(session);
const ammoNeed = stdAmmo ? (stdAmmo.perShot ? Math.max(1, reloadCap - loaded) : 1) : 0;
const ammoCarried = (stdAmmo && trackEq) ? carriedInventoryCount(session, stdAmmo.ammoName) : 0;
const effMissing = wepBypassRes ? "" : ((stdAmmo && trackEq && ammoCarried <= 0) ? ("Requires " + stdAmmo.ammoName + " (0 carried)") : "");
const ammoSpend = (stdAmmo && trackEq && ammoCarried > 0) ? Math.min(ammoNeed, ammoCarried) : 0;
const loadTarget = (stdAmmo && trackEq && stdAmmo.perShot && ammoSpend > 0) ? Math.min(reloadCap, loaded + ammoSpend) : reloadCap;
const ammoNote = ammoSpend > 0 ? (" · uses " + ammoSpend + " " + stdAmmo.ammoName) : "";
const loadLbl = loadTarget < reloadCap ? ("Load " + (loadTarget - loaded) + " shots (to " + loadTarget + "/" + reloadCap + ")") : ("Load " + reloadCap + " shots");
for (const [zone, timing] of (stats.reloadActionOnly ? [[action, "Action"]] : [[action, "Action"], [bonus, "Bonus action"]])) {
actionEntry(zone, "Reload " + item.name, effNoHand ? "Requires a free hand" : (effMissing ? (timing + " · " + effMissing) : (timing + " · " + loadLbl + ammoNote)), {
use: () => { if (effMissing) return; update("Reloaded " + item.name + (ammoSpend > 0 ? (" (−" + ammoSpend + " " + stdAmmo.ammoName + ")") : ""), next => { const w = next.equipped.find(g => g.id === item.id && g.equipped); if (w) setWeaponLoadedShots(w, stats.modalModeName, loadTarget); if (ammoSpend > 0) consumeInventoryItem(next, stdAmmo.ammoName, ammoSpend); }); },
disabled: (!wepBypassState && blocked) || effNoHand || Boolean(effMissing),
disabledTitle: effNoHand ? "Requires a free hand" : effMissing
});
}
}
}
for (const cw of conjuredWeapons || []) {
const item = cw?.item;
const stats = cw?.stats;
if (!item || !stats) continue;
stats.armorPenalty = armor.nonproficient;
const wRule = item._conjuredRule || null;
const shortTags = [];
if (!stats.proficient) shortTags.push("Not proficient");
if (stats.thrown && stats.weaponProperties?.rangeSpec?.text) shortTags.push("Thrown " + stats.weaponProperties.rangeSpec.text);
if (stats.weaponProperties?.returning) shortTags.push("Returning");
if (stats.weaponProperties?.reach) shortTags.push("Reach");
if (stats.critDice > 0) shortTags.push("+" + stats.critDice + (stats.critDice === 1 ? " crit die" : " crit dice"));
if (c.prone && stats.ranged) {
const hasCommandoProne = resolveDefenseEffects(profile, session).combatTraits.some(ct => ct.kind === "noProneCloseRangedDisadv");
shortTags.push(hasCommandoProne ? "Commando: no Prone disadvantage within 30 ft" : "Prone: disadvantage within 30 ft");
}
const summary = _weaponToHitDisplay(stats) + " to hit · " + damageNotation(stats) + (stats.hasManualOverride ? " *" : "");
const extras = [];
const wepClsForIcon = String(wRule?.classification || "").toLowerCase();
const wepLeadingIcon = wepClsForIcon.includes("lightweapon") ? "lightsaber" : (wepClsForIcon.includes("blaster") ? "blaster" : "");
actionEntry(action, cw.name, [summary, ...shortTags].join(" · "), {
leadingIcon: wepLeadingIcon || null,
mode: attackMode(session, stats, "action"),
details: ev => _openConjuredWeaponSource(wRule, cw.name, stats, ev?.currentTarget, profile, session),
onTextClick: event => showWeaponMathPopover(event.currentTarget, cw.name, stats, profile, session, item),
adjusted: Boolean(stats.hasManualOverride),
extras,
use: (resolveWeaponAttackRiders(profile, session, { ...stats, id: item.id, name: cw.name, unarmed: false }).all.length > 0)
? event => openWeaponAttack(event.currentTarget, profile, session, item, stats, "action", trackFirstAttack)
: (trackFirstAttack ? () => update("Used " + cw.name, next => recordWeaponAttack(next)) : null),
disabled: blocked
});
}
if (session.weaponAttackStarted) {
actionEntry(freeTarget, "Start turn", "Reset first-attack tracking and end Defensive / Reckless", {
useLabel: "Start turn",
use: () => update("Started turn", startWeaponTurn)
});
}

if (shouldShowUnarmedStrikeAction(profile, session)) {
actionEntry(action, "Unarmed strike", _weaponToHitDisplay(unarmed) + " to hit · " + damageNotation(unarmed) + (unarmed.hasManualOverride ? " *" : ""), {
mode: attackMode(session, unarmed, "action"),
details: () => showInfo("Unarmed strike", [["Attack", _weaponToHitDisplay(unarmed)], ["Damage", damageNotation(unarmed)]], "Instead of using a weapon to make a melee weapon attack, you can use an unarmed strike. On a hit, an unarmed strike deals kinetic damage equal to 1 + your Strength modifier (or your Martial Arts or species natural weapon die if higher). You are proficient with your unarmed strikes.", { ruleKind: "weapon", ruleKey: "unarmed" }),
onTextClick: ev => showWeaponMathPopover(ev.currentTarget, "Unarmed strike", unarmed, profile, session),
adjusted: Boolean(unarmed.hasManualOverride),
extras: [],
use: (resolveWeaponAttackRiders(profile, session, { ...unarmed, id: "unarmed", name: "Unarmed strike", unarmed: true }).all.length > 0)
? event => openWeaponAttack(event.currentTarget, profile, session, { id: "unarmed", name: "Unarmed strike", unarmed: true }, unarmed, "action", trackFirstAttack)
: (trackFirstAttack ? () => update("Used unarmed strike", next => recordWeaponAttack(next)) : null),
disabled: blocked
});
}
if (armor.shieldHasAnchor) {
actionEntry(action, "Shield Anchor",
armor.shieldAnchored ? ("Active · +" + armor.anchorCoverAC + " cover AC & Dexterity saves (no shield AC)") : "Action · Anchor for cover", {
use: () => update(armor.shieldAnchored ? "Recovered anchored shield" : "Anchored shield", next => {
const sh = next.equipped.find(i => i.equipped && equipmentGroup(itemRule(i.name, i)) === "shield");
if (sh) {
const nextOn = !armor.shieldAnchored;
sh.anchored = nextOn;
next.effects = (next.effects || []).filter(e => !e || normalizeName(e.name) !== "shield anchored");
if (nextOn) {
sh.interlocked = false;
next.effects = next.effects.filter(e => !e || normalizeName(e.name) !== "shields interlocked");
next.effects.push(conditionEntry("Shield Anchored", 1, false, { id: newID(), note: "Shield provides 1/4, 1/2, or 3/4 cover (light/medium/heavy); no shield AC or hand required", persistent: true, durationSpec: { anchor: "permanent" }, source: { kind: "armorProperty", name: "Anchor" } }));
}
}
}),
pressed: armor.shieldAnchored,
disabled: blocked,
details: () => showInfo("Shield Anchor", [["Property", "Anchor"]], (propertyRule("Anchor", "Shield")?.description) || "As an action, you can anchor a shield with the Anchor property to gain cover AC while relinquishing its normal shield AC bonus.")
});
}
if (armor.shieldHasInterlocking && !armor.shieldAnchored) {
const reactBlocked = Boolean(!canReactNow || armor.shieldImbalancedActive);
actionEntry(reaction, "Interlock Shields",
armor.shieldInterlocked
? ("Active · +" + armor.interlockingAC + " AC while within 5 ft of allied interlocking shield")
: ("Reaction · +" + armor.shieldInterlockingVal + " AC while within 5 ft of an ally also wielding an interlocking shield"), {
use: () => update(armor.shieldInterlocked ? "De-interlocked shields" : "Interlocked shields", next => {
const sh = next.equipped.find(i => i.equipped && equipmentGroup(itemRule(i.name, i)) === "shield");
if (sh) {
const nextOn = !armor.shieldInterlocked;
sh.interlocked = nextOn;
next.effects = (next.effects || []).filter(e => !e || normalizeName(e.name) !== "shields interlocked");
if (nextOn) {
next.effects.push(conditionEntry("Shields Interlocked", 1, false, { id: newID(), note: "+" + armor.shieldInterlockingVal + " AC while within 5 ft of an ally also wielding an interlocking shield", persistent: true, durationSpec: { anchor: "permanent" }, source: { kind: "armorProperty", name: "Interlocking" } }));
}
}
}),
pressed: armor.shieldInterlocked,
disabled: !armor.shieldInterlocked && reactBlocked,
details: () => showInfo("Interlock Shields", [["Property", "Interlocking " + armor.shieldInterlockingVal]], (propertyRule("Interlocking", "Shield")?.description) || "Reaction: interlock shields with an ally within 5 ft for bonus AC.")
});
}
if (armor.shieldHasLambent) {
actionEntry(bonus, "Lambent Shield Light",
armor.shieldLambentActive
? "Active · Bright light 5 ft + dim light 5 ft (sight Stealth disadvantage)"
: "Bonus action · Shed bright light 5 ft + dim light 5 ft", {
use: () => update(armor.shieldLambentActive ? "Deactivated lambent shield light" : "Activated lambent shield light", next => {
const sh = next.equipped.find(i => i.equipped && equipmentGroup(itemRule(i.name, i)) === "shield");
if (sh) {
const nextOn = !armor.shieldLambentActive;
sh.lambentActive = nextOn;
next.effects = (next.effects || []).filter(e => !e || normalizeName(e.name) !== "lambent shield light");
if (nextOn) {
next.effects.push(conditionEntry("Lambent Shield Light", 1, false, { id: newID(), note: "Bright light 5 ft (+5 ft dim); disadvantage on sight-based Stealth checks", persistent: true, durationSpec: { anchor: "permanent" }, source: { kind: "armorProperty", name: "Lambent" } }));
}
}
}),
pressed: armor.shieldLambentActive,
disabled: blocked,
details: () => showInfo("Lambent Shield Light", [["Property", "Lambent"]], (propertyRule("Lambent", "Shield")?.description) || "Bonus action: activate or deactivate bright light (5 ft) and dim light (+5 ft).")
});
}
if (armor.shieldHasImbalanced && !armor.shieldAnchored) {
actionEntry(freeTarget, "Imbalanced (Crit Hit)",
armor.shieldImbalancedActive
? "Active until start of next turn · No reactions & 0 shield AC vs next attack"
: "Trigger when critically hit · No reactions & 0 shield AC vs next attack until start of next turn", {
use: () => update(armor.shieldImbalancedActive ? "Cleared Imbalanced shield penalty" : "Triggered Imbalanced shield penalty", next => {
next.effects = next.effects || [];
const idx = next.effects.findIndex(e => normalizeName(e.name) === "imbalanced shield");
if (idx >= 0) next.effects.splice(idx, 1);
else next.effects.push(conditionEntry("Imbalanced Shield", 1, false, { id: newID(), note: "No reactions · 0 shield AC vs next attack", persistent: false, durationSpec: { anchor: "startOfOwnNextTurn" }, source: { kind: "armorProperty", name: "Imbalanced" } }));
}),
pressed: armor.shieldImbalancedActive,
details: () => showInfo("Imbalanced Shield", [["Property", "Imbalanced"]], (propertyRule("Imbalanced", "Shield")?.description) || "When critically hit, you cannot take reactions and gain no shield AC against the next attack until the start of your next turn.")
});
}
if (armor.chargingMax > 0) {
const chSpent = spent.armor_charging !== undefined ? spent.armor_charging : armor.chargingMax;
const chStored = clamp(armor.chargingMax - chSpent, 0, armor.chargingMax);
if (chStored > 0) {
actionEntry(freeTarget, "Expend Charging",
"+" + chStored + " same-type damage on next melee weapon hit (" + chStored + "/" + armor.chargingMax + " stored)", {
use: () => update("Expended " + chStored + " Charging charge(s)", next => {
next.spent = next.spent || {};
next.spent.armor_charging = armor.chargingMax;
}),
useLabel: "Expend",
details: () => showInfo("Charging", [["Stored Charges", chStored + " / " + armor.chargingMax]], (propertyRule("Charging", "Armor")?.description) || "Expend stored charges on your next melee weapon hit for additional same-type damage.")
});
}
}
if (armor.shieldVersProp && !armor.shieldAnchored) {
const shItem = equipped.find(i => i.equipped && equipmentGroup(itemRule(i.name, i)) === "shield");
const versVal = parseNumericStat(armor.shieldVersProp) || 1;
actionEntry(freeTarget, "Versatile Shield Grip", shItem?.twoHanded ? ("2H · +" + armor.shieldVersBonus + " AC") : ("1H · Switch to 2H for +" + versVal + " AC"), {
use: () => update(shItem?.twoHanded ? "Switched shield grip to 1H" : "Switched shield grip to 2H", next => {
const sh = next.equipped.find(i => i.equipped && equipmentGroup(itemRule(i.name, i)) === "shield");
if (sh) sh.twoHanded = !sh.twoHanded;
}),
pressed: Boolean(shItem?.twoHanded),
disabled: blocked,
details: () => showInfo("Versatile Shield", [["Property", armor.shieldVersProp]], (propertyRule("Versatile", "Shield")?.description) || "A shield with the Versatile property can be wielded with two hands for additional AC.")
});
}
if (armor.spikedProp && !armor.shieldAnchored) {
const spM = armor.spikedProp.match(/(\d+)d(\d+)/i);
const spDice = spM ? spM[1] + "d" + spM[2] : "1d4";
const strAtkMod = effectiveModifier(profile, session, "Strength", c);
const strDmgMod = modifier(effectiveScores(profile, session).Strength);
const cEff = resolveCombatEffects(profile, session);
const pEff = resolveProficiencyEffects(profile, session);
const hasImprovProf = Boolean(
(cEff.weaponRules || []).some(wr => wr.kind === "improvisedShield" && wr.params?.proficient)
|| (pEff.weapons || []).some(w => normalizeName(w.target).includes("improvised"))
);
const baseImprovDie = (cEff.weaponRules || []).map(wr => wr.params?.improvisedDie).find(Boolean) || "1d4";
const impStepMap = { "1d4": "1d6", "1d6": "1d8", "1d8": "2d4" };
const impDice = impStepMap[baseImprovDie] || "1d6";
const atkBonus = strAtkMod + (hasImprovProf ? profile.proficiency : 0);
const rawMeleeAtkDice = [];
for (const m of (cEff.attackDamageMods || [])) {
const sc = String(m?.scope || "all").toLowerCase();
if ((sc === "all" || sc === "melee" || sc === "weapon") && m.attackBonusDie) {
const parsedDie = parseHeadlineAttackBonusDieMod(m, v => (interpolateRuleTokens(v, profile, session)));
if (parsedDie) rawMeleeAtkDice.push(parsedDie);
}
}
const spikedAtkDice = applyHeadlineAttackBonusDice(rawMeleeAtkDice, []);
const spikedToHitStr = formatToHitDisplay(atkBonus, spikedAtkDice);
const fmtSpikedDmg = d => { const p = parseDiceFormula(d); return formatDiceFormula({ count: p.count, die: p.die, bonus: strDmgMod, suffix: "kinetic" }); };
const impDmgText = fmtSpikedDmg(impDice);
const spDmgText = fmtSpikedDmg(spDice);
actionEntry(action, "Spiked Shield (Improvised)",
spikedToHitStr + " to hit · " + impDmgText + " · Shove/trip: " + spDmgText, {
mode: attackMode(session, {melee: true, ability: "Strength", armorPenalty: armor.nonproficient}, "action"),
details: () => showInfo("Spiked Shield", [["Property", armor.spikedProp], ["Improvised Die", impDice + " (stepped up)"], ["Shove / Trip Rider", spDmgText]], (propertyRule(armor.spikedProp, "Shield")?.description) || "Shove or trip deals spiked damage + Strength modifier kinetic; improvised weapon damage increases by one step.")
});
}
}

function renderPowerCastingActions(profile, session, ctx) {
const c0 = _resolveActionsRenderContext(profile, session, ctx);
if (!c0) return;
const { zones: { action, bonus, reaction, freeTarget }, blocked, canReactNow, casting } = c0;
{
const allPowers = knownPowerRecords(profile, "", session);
const _matchesPeriod = (p, period) => powerMatchesCastingPeriod(p, period);
const actionPowers = allPowers.filter(p => _matchesPeriod(p, "Action"));
const bonusPowers = allPowers.filter(p => _matchesPeriod(p, "BonusAction"));
const reactionPowers = allPowers.filter(p => _matchesPeriod(p, "Reaction"));
const longerPowers = allPowers.filter(p => isLongerCastingPeriod(p));
const attackActionRiderPowers = allPowers.filter(p => isAttackActionRiderPower(p));
const _powerAtkDice = resolveActivePowerAttackBonusDice(profile, session).dice;
const _fmtPowerAtk = (num) => (_powerAtkDice.length)
? formatToHitDisplay(num, _powerAtkDice)
: signed(num);
const castSummary = [];
if (casting.hasForce) castSummary.push("Force DC " + casting.forceDC + " · " + _fmtPowerAtk(casting.forceAttack));
if (casting.hasTech) castSummary.push("Tech DC " + casting.techDC + " · " + _fmtPowerAtk(casting.techAttack));

const _activeCastSurf = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null;
const _canSurfaceCast = !_activeCastSurf || _activeCastSurf.hostAdapter?.allowMutation !== false || typeof _activeCastSurf.hostAdapter?.onCastPower === "function";
const _triggerSurfaceCast = (filterKey, triggerEl, preselectPowerName = "") => {
if (_activeCastSurf && typeof _activeCastSurf.hostAdapter?.onCastPower === "function") {
return _activeCastSurf.hostAdapter.onCastPower(filterKey, triggerEl, {
profile: _activeCastSurf.profile,
session: _activeCastSurf.session,
handle: _activeCastSurf.handle,
...(preselectPowerName ? { powerName: preselectPowerName } : {})
});
}
if (_activeCastSurf && !_activeCastSurf.hostAdapter?.allowMutation) return;
openCastChooser(filterKey, triggerEl, preselectPowerName);
};
const _openCastingSourcebookSection = (sourcebookId, trigger = null) => {
if (!sourcebookId) return Promise.resolve(false);
const openSection = () => {
if (typeof ensureSourcebooksLoaded !== "function") return Promise.resolve(false);
return ensureSourcebooksLoaded().then(() => {
const list = typeof SW5E_SOURCEBOOK_SECTIONS !== "undefined" && Array.isArray(SW5E_SOURCEBOOK_SECTIONS) ? SW5E_SOURCEBOOK_SECTIONS : [];
const entry = list.find(e => e && e.id === sourcebookId);
if (entry && typeof openSourcebookSection === "function") {
openSourcebookSection(entry, { push: true, trigger });
return true;
}
return false;
});
};
const loadGs = (typeof openSourcebookSection === "function" && typeof ensureSourcebooksLoaded === "function")
? Promise.resolve()
: (typeof loadLazyScript === "function" ? loadLazyScript("application/global-search.js") : Promise.resolve());
return loadGs.then(() => openSection()).catch(() => false);
};
const showCastingTimingInfo = (title, timingLabel, powersList, timingRule, filterKey, isBlocked) => {
const _castAct = typeof resolvePlaySurfaceActor === "function" ? resolvePlaySurfaceActor(profile, session) : null;
const effProfile = _castAct?.profile || profile;
const effSession = _castAct?.session || session;
const liveCast = (_castAct)
? castingStats(effProfile, effSession)
: casting;
const facts = [["Casting Time", timingLabel]];
if (liveCast.hasForce) {
facts.push(["Forcecasting", "DC " + liveCast.forceDC + " · " + signed(liveCast.forceAttack) + " attack · " + liveCast.forceRemaining + "/" + liveCast.forceMax + " Force Points (max L" + liveCast.maxForceLevel + ")"]);
}
if (liveCast.hasTech) {
facts.push(["Techcasting", "DC " + liveCast.techDC + " · " + signed(liveCast.techAttack) + " attack · " + liveCast.techRemaining + "/" + liveCast.techMax + " Tech Points (max L" + liveCast.maxTechLevel + ")"]);
}
const sorted = [...powersList].sort((a, b) => (a.level || 0) - (b.level || 0) || a.name.localeCompare(b.name));
const grantedByName = resolveGrantedPowers(effProfile, effSession).byName || new Map();
showInfo(title, facts, timingRule, {
afterRender: body => {
if (!body) return;
if (filterKey === "Special") {
const refP = appendText(body, "p", "Full rules: ");
refP.className = "muted";
refP.style.marginTop = "4px";
const srcBtn = appendText(refP, "button", "Player's Handbook Ch. 10: Longer Casting Times");
srcBtn.type = "button";
srcBtn.className = "ruleLink";
srcBtn.dataset.sourcebookId = "phb:10:force-and-tech-casting:casting-a-power";
srcBtn.addEventListener("click", ev => {
_openCastingSourcebookSection("phb:10:force-and-tech-casting:casting-a-power", ev.currentTarget);
});
}
if (sorted.length) {
appendText(body, "h3", "Known " + title + " (" + sorted.length + ")");
const ul = appendText(body, "ul", "");
for (const p of sorted) {
const li = appendText(ul, "li", "");
li.append(createRuleLink(p.name, { kind: "power", name: p.name }, { profile: effProfile, session: effSession, push: true }));
const lvl = p.level ? "L" + p.level : "At-will";
const cost = p.level ? powerPointCost(p.level) + " points" : "";
const isMultiMode = powerCastingModes(p).length > 1;
const castTimeText = filterKey === "Special"
? (normalizeLongerCastingTimeLabel(p))
: (isMultiMode ? String(p.castingPeriodText || "").trim() : "");
const conc = p.concentration ? "Concentration" : "";
const metaParts = [p.type, lvl, cost, castTimeText, conc].filter(Boolean);
li.append(document.createTextNode(" (" + metaParts.join(" · ") + ")"));
const gp = grantedByName.get(normalizeName(p.name));
const gpSources = Array.isArray(gp?.sources) ? gp.sources.filter(Boolean) : [];
if (gpSources.length) {
li.append(document.createTextNode(" · Granted by "));
li.append(renderSourceLinks(gpSources, { profile: effProfile, session: effSession, push: true }));
}
}
}
if (!isBlocked && _canSurfaceCast) {
const bar = appendText(body, "div", "");
bar.className = "row wrap";
bar.style.marginTop = "12px";
const castNow = appendText(bar, "button", "Open Cast dialog");
castNow.type = "button";
castNow.className = "primary";
castNow.addEventListener("click", () => {
getElementById("infoModal")?.close();
_triggerSurfaceCast(filterKey, document.activeElement);
});
}
}
});
};

if (actionPowers.length || allPowers.length) {
const list = actionPowers.length ? actionPowers : allPowers;
const hlcMinAct = highLevelCastingMinLevel(profile, session, casting);
const hlcMaxAct = hlcMinAct === 4 ? 5 : hlcMinAct === 5 ? 7 : 9;
actionEntry(action, "Action power", [
list.length + " known",
...castSummary
].join(" · "), {
use: _canSurfaceCast ? (event => _triggerSurfaceCast(actionPowers.length ? "Action" : "all", event.currentTarget)) : null,
disabled: blocked,
details: () => showCastingTimingInfo(
"Action Powers",
"1 Action",
list,
"At-will powers cost 0 points. Leveled powers spend Force or Tech Points equal to **1 + power level** (" + hlcMinAct + "th–" + hlcMaxAct + "th level powers can each be cast once per long rest).",
actionPowers.length ? "Action" : "all",
blocked
)
});
}
const effectiveBonusPowers = filteredCastPowers(profile, "BonusAction", session);
if (effectiveBonusPowers.length) {
const quickOnly = !bonusPowers.length && effectiveBonusPowers.length > 0;
const bonusSub = (quickOnly ? effectiveBonusPowers.length + " quickenable (+2 Force points) · " : bonusPowers.length + " known" + (effectiveBonusPowers.length > bonusPowers.length ? " (+" + (effectiveBonusPowers.length - bonusPowers.length) + " quickenable)" : "") + " · ") + castSummary.join(" · ");
actionEntry(bonus, "Bonus action power", bonusSub, {
use: _canSurfaceCast ? (event => _triggerSurfaceCast("BonusAction", event.currentTarget)) : null,
disabled: blocked,
details: () => showCastingTimingInfo(
"Bonus Action Powers",
"1 Bonus Action",
effectiveBonusPowers,
"**SW5e Bonus Action Rule (Player's Handbook Ch. 10):** You can only cast one 1st-level or higher power using your action or bonus action on each of your turns. Once you've done so, you can only cast **at-will** powers with your action or bonus action on that turn.",
"BonusAction",
blocked
)
});
}
if (reactionPowers.length) {
actionEntry(reaction, "Reaction power", reactionPowers.length + " known · " + castSummary.join(" · "), {
use: _canSurfaceCast ? (event => _triggerSurfaceCast("Reaction", event.currentTarget)) : null,
disabled: !canReactNow,
details: () => showCastingTimingInfo(
"Reaction Powers",
"1 Reaction",
reactionPowers,
"Cast immediately in response to the power's stated trigger (on your turn or another creature's). You regain your reaction at the start of your next turn.",
"Reaction",
!canReactNow
)
});
}
if (longerPowers.length) {
const longerInfo = summarizeLongerCastingPowers(longerPowers);
actionEntry(freeTarget, "Longer Casting Time Powers", longerInfo.summary, {
use: _canSurfaceCast ? (event => _triggerSurfaceCast("Special", event.currentTarget)) : null,
disabled: blocked,
details: () => showCastingTimingInfo(
"Longer Casting Time Powers",
longerInfo.timingLabel,
longerPowers,
"Powers with casting times longer than 1 action (1 minute, 10 minutes, 1 hour). Casting a power with a longer casting time requires spending your action each turn and maintaining concentration until complete (if broken, the power fails without spending Force or Tech Points).",
"Special",
blocked
)
});
}
if (attackActionRiderPowers.length && _showRoutedRidersInFreeAction()) {
for (const p of attackActionRiderPowers) {
const lvlStr = p.level ? ("Level " + p.level + " " + p.type) : ("At-will " + p.type);
const costStr = p.level ? (powerPointCost(p.level) + " points") : "0 points";
const summary = [
p.castingPeriodText || "Special (with Attack action)",
lvlStr,
costStr
].filter(Boolean).join(" · ");
actionEntry(freeTarget, p.name, summary, {
use: _canSurfaceCast ? (event => _triggerSurfaceCast("all", event.currentTarget, p.name)) : null,
useLabel: "Cast",
disabled: blocked,
details: ev => {
openRuleElement({ kind: "power", name: p.name }, ev?.currentTarget || null, { profile, session });
}
});
}
}
}
}

function renderClassFeatureActions(profile, session, ctx) {
const c0 = _resolveActionsRenderContext(profile, session, ctx);
if (!c0) return;
const { zones: { action, bonus, reaction, freeTarget }, spent, blocked, canReactNow, c, armor, raging, traits, casting, step, unarmed, hasEffect, classLevels } = c0;
const _bersLvl = classLevels.berserker;
const _sentLvl = classLevels.sentinel;
const _consLvl = classLevels.consular;
const _opLvl = classLevels.operative;
const _gdnLvl = classLevels.guardian;
const _figLvl = classLevels.fighter;
const _mnkLvl = classLevels.monk;
const _sctLvl = classLevels.scout;
const _engLvl = classLevels.engineer;
const _schLvl = classLevels.scholar;
if (traits.isBerserker && _bersLvl >= 2 && _showRoutedRidersInFreeAction()) {
const _recklessOn = Boolean(session.reckless || hasEffect("Reckless Attack"));
actionEntry(freeTarget, "Reckless Attack", _recklessOn ? "Active · Advantage on Strength melee attacks · incoming advantage" : "Free on first attack of turn", {
use: () => update(_recklessOn ? "Cleared Reckless Attack" : "Enabled Reckless Attack", next => {
const nextVal = !_recklessOn;
next.reckless = nextVal;
next.effects = (next.effects || []).filter(e => normalizeName(e?.name) !== "reckless attack");
if (nextVal) next.effects.push(conditionEntry("Reckless Attack", 1, false, { id: newID(), note: "Advantage on melee Strength attacks this turn; incoming attacks have advantage", persistent: false, fromActionGrant: true, source: { kind: "classFeature", name: "Reckless Attack", className: "Berserker" }, durationSpec: { anchor: "startOfOwnNextTurn" } }));
}),
pressed: _recklessOn,
disabled: blocked,
details: ev => {
if (openRuleElement({ kind: "classFeature", name: "Reckless Attack", className: "Berserker" }, ev?.currentTarget || null, { extraFacts: [["Timing", "No action (on first attack of turn)"]] })) return;
showInfo("Reckless Attack", [["Timing", "No action (on first attack of turn)"]], classRule(profile, "Reckless Attack"));
}
});
}
const effRageMax = effectiveRageStats(profile, session).rageMax;
if (traits.isBerserker && effRageMax) {
const allowsHeavyRage = Boolean(resolveDefenseEffects(profile, session).combatTraits.some(ct => ct.kind === "rageInHeavyArmor"));
const rageBypassState = _combatActionBypass(session, "classFeature", "Rage", "Rage", "state");
const rageBypassRes = _combatActionBypass(session, "classFeature", "Rage", "Rage", "resources");
const heavyBlocksRage = Boolean(!rageBypassState && armor.heavy && !allowsHeavyRage);
const unlimitedRage = effRageMax >= 99;
const freeRageEntry = _bersLvl >= 20;
const rageZone = (!raging && freeRageEntry) ? freeTarget : bonus;
const rageSub = raging
? ("Active · Resistance: " + (resistanceNames(profile, session).join(", ") || "kinetic, energy") + (_bersLvl >= 15 ? " · Persistent Rage" : ""))
: (freeRageEntry ? "Unlimited · No action to enter (bonus action to end)" : (unlimitedRage ? "Unlimited" : (effRageMax - (spent.rage || 0)) + " uses left"));
const rageExtras = (rageBypassState || rageBypassRes) ? [_makeBypassIndicatorPill()].filter(Boolean) : [];
actionEntry(rageZone, "Rage", rageSub, {
use: raging ? () => update("Ended Rage", endRage) : () => startRage(false),
pressed: raging,
resourceExhausted: !unlimitedRage && (spent.rage || 0) >= effRageMax,
bypassResources: rageBypassRes,
disabled: (!rageBypassState && blocked) || (!raging && ((!rageBypassRes && !unlimitedRage && (spent.rage || 0) >= effRageMax) || heavyBlocksRage)),
...(rageExtras.length ? { extras: rageExtras } : {}),
details: ev => {
const resFact = [["Resistance", resistanceNames(profile, {...session, rage: {frenzy: false}}).join(", ")]];
if (openRuleElement({ kind: "classFeature", name: "Rage", className: "Berserker" }, ev?.currentTarget || null, { extraFacts: resFact })) return;
showInfo("Rage", resFact, classRule(profile, "Rage"));
}
});
const frenzyTrait = collectCharacterEffects(profile, session).find(e => e.type === "combatTrait" && e.frenzyRage);
if (frenzyTrait) {
const frenzy = session.rage?.frenzy;
const frenzySrc = frenzyTrait.source?.name || session.approach || "Archetype";
const text = frenzy ? "One melee weapon attack as a bonus action" :
(raging ? "Choose when entering Rage" : (spent.frenzy || 0) ? "Adds 1 exhaustion when Rage ends" : "First use has no exhaustion");
const frenzyBypassState = rageBypassState || _combatActionBypass(session, "archetypeFeature", "Frenzy", "Frenzy", "state");
const frenzyBypassRes = rageBypassRes || _combatActionBypass(session, "archetypeFeature", "Frenzy", "Frenzy", "resources");
const frenzyHeavyBlock = Boolean(!frenzyBypassState && armor.heavy && !allowsHeavyRage);
actionEntry(bonus, "Frenzy", text, {
use: () => startRage(true),
pressed: Boolean(frenzy),
resourceExhausted: !unlimitedRage && (spent.rage || 0) >= effRageMax,
bypassResources: frenzyBypassRes,
disabled: (!frenzyBypassState && blocked) || raging || frenzyHeavyBlock || (!frenzyBypassRes && !unlimitedRage && (spent.rage || 0) >= effRageMax),
details: ev => {
if (openRuleElement({ kind: "archetypeFeature", name: "Frenzy", archetype: frenzySrc, className: "Berserker" }, ev?.currentTarget || null)) return;
showInfo("Frenzy", [["Source", frenzySrc]], approachRule(profile, session, "Frenzy"));
}
});
}
if (profile.leapMax && !(hasClassOption(profile, session, "Fyrnock's Instinct"))) {
const hideUnavail = getHideUnavailableConditionalActions();
const leapBypassState = _combatActionBypass(session, "classOption", "Fyrnock's Instinct", "Fyrnock's Leap", "state") || _combatActionBypass(session, "action", "Fyrnock’s Leap", "Fyrnock's Leap", "state");
const leapBypassRes = _combatActionBypass(session, "classOption", "Fyrnock's Instinct", "Fyrnock's Leap", "resources") || _combatActionBypass(session, "action", "Fyrnock’s Leap", "Fyrnock's Leap", "resources");
if (raging || leapBypassState || !hideUnavail) {
const lMax = profile.leapMax;
const lRem = Math.max(0, lMax - (spent.leap || 0));
const strDmg = Math.max(0, modifier(effectiveScores(profile, session).Strength));
const reqCue = (!raging && !leapBypassState) ? "Requires Rage" : "";
const leapExtras = [];
if (reqCue) {
const reqPill = _agEl("span", "actionReqPill", reqCue);
leapExtras.push(reqPill);
}
if (leapBypassState || leapBypassRes) {
const bp = _makeBypassIndicatorPill();
if (bp) leapExtras.push(bp);
}
actionEntry(bonus, "Fyrnock’s Leap", lRem + "/" + lMax + " left · While raging · Leap 30 ft, " + strDmg + " kinetic damage within 5 ft", {
use: () => useLeap(),
resourceExhausted: lRem <= 0,
bypassResources: leapBypassRes,
disabled: (!leapBypassState && blocked) || (!leapBypassState && !raging) || (!leapBypassRes && lRem <= 0),
disabledTitle: reqCue,
conditionalUnavailable: Boolean(!raging && !leapBypassState),
requirementCue: reqCue,
extras: leapExtras,
details: () => showInfo("Fyrnock’s Leap", [["Source", "Fyrnock’s Instinct"]], classRule(profile, "Fyrnock's Instinct"))
});
}
}
}

if (traits.isSentinel && _sentLvl >= 2) {
const kcLvl = multiclassScaledLevel(profile, session, "Sentinel", "Kinetic Combat");
const kcStep = kcLvl > 0 ? (classRecord("Sentinel")?.levelChanges?.[String(Math.min(20, kcLvl))] || step) : step;
const kcDie = kcStep["Kinetic Combat"] || step["Kinetic Combat"] || "1d4";
const fesRules = classRule(profile, "Force-Empowered Self");
const lcScores = effectiveScores(profile, session);
const defUp = actionUpgradeNotes(profile, session, ["Force-Empowered Self", "Force-Empowered Self: Deflection"]);
const dsUp = actionUpgradeNotes(profile, session, ["Force-Empowered Self", "Force-Empowered Self: Double Strike"]);
const stUp = actionUpgradeNotes(profile, session, ["Force-Empowered Self", "Force-Empowered Self: Slow Time"]);
const openFesDetails = (subTitle, timingLabel) => {
const extraFacts = [["Timing", timingLabel], ["Cost", "1 Force Point"], ["Cadence", "Once per round"], ["Die", kcDie]];
openRuleElement({ kind: "classFeature", name: "Force-Empowered Self", className: "Sentinel" }, {
title: subTitle,
extraFacts,
profile,
session
});
};
const deflectOn = hasEffect("Force-Empowered Self: Deflection");
const deflectText = (deflectOn
? "Active · AC boosted"
: ("When targeted (no action, once/round) · 1 Force Point · +" + kcDie + " AC"))
+ (defUp.length ? " · " + defUp.join(" · ") : "");
const deflectBypassRes = _combatActionBypass(session, "classFeature", "Force-Empowered Self", "Deflection", "resources");
actionEntry(freeTarget, "Deflection", deflectText, {
use: event => deflectOn ? toggleNamedEffect("Force-Empowered Self: Deflection") : openDeflectionDialog(event.currentTarget),
pressed: deflectOn,
resourceExhausted: casting.forceTotalRemaining < 1,
bypassResources: deflectBypassRes,
disabled: (!_combatActionBypass(session, "classFeature", "Force-Empowered Self", "Deflection", "state") && blocked) || (!deflectOn && !deflectBypassRes && casting.forceTotalRemaining < 1),
details: () => openFesDetails("Force-Empowered Self: Deflection", "No action required")
});
const kcMax = parseNumericStat(String(kcDie).replace(/^1?d/i, "")) || 4;
const isSent20 = _sentLvl >= 20;
const dsText = "On weapon hit (no action, once/round) · 1 Force Point · +" + kcDie + " damage" + (isSent20 ? " · Center of the Force: choose max (" + kcMax + ") once/turn" : "") + (dsUp.length ? " · " + dsUp.join(" · ") : "");
const dsBypassRes = _combatActionBypass(session, "classFeature", "Force-Empowered Self", "Double Strike", "resources");
if (_showRoutedRidersInFreeAction()) actionEntry(freeTarget, "Double Strike", dsText, {
use: () => update("Force-Empowered Self: Double Strike (+" + kcDie + ")", next => {
spendForcePoints(next, 1);
}),
resourceExhausted: casting.forceTotalRemaining < 1,
bypassResources: dsBypassRes,
disabled: (!_combatActionBypass(session, "classFeature", "Force-Empowered Self", "Double Strike", "state") && blocked) || (!dsBypassRes && casting.forceTotalRemaining < 1),
details: () => openFesDetails("Force-Empowered Self: Double Strike", "No action (on hit)")
});
const slowTimeOn = hasEffect("Force-Empowered Self: Slow Time");
const stText = (slowTimeOn
? "Active · Speed boosted"
: ("When moving (no action, once/round) · 1 Force Point · +5 × " + kcDie + " ft"))
+ (stUp.length ? " · " + stUp.join(" · ") : "");
const stBypassRes = _combatActionBypass(session, "classFeature", "Force-Empowered Self", "Slow Time", "resources");
actionEntry(freeTarget, "Slow Time", stText, {
use: event => slowTimeOn ? toggleNamedEffect("Force-Empowered Self: Slow Time") : openSlowTimeDialog(event.currentTarget),
pressed: slowTimeOn,
resourceExhausted: casting.forceTotalRemaining < 1,
bypassResources: stBypassRes,
disabled: (!_combatActionBypass(session, "classFeature", "Force-Empowered Self", "Slow Time", "state") && blocked) || (!slowTimeOn && !stBypassRes && casting.forceTotalRemaining < 1),
details: () => openFesDetails("Force-Empowered Self: Slow Time", "No action (when moving)")
});
if (_sentLvl >= 15 && _showRoutedRidersInFreeAction()) {
const eeCtx = resolveForceCastingContext(profile, session, { alignment: "Universal" });
const eeMod = Math.max(1, eeCtx ? eeCtx.mod : Math.max(modifier(lcScores.Wisdom), modifier(lcScores.Charisma)));
const eeAb = eeCtx?.ability || (modifier(lcScores.Wisdom) >= modifier(lcScores.Charisma) ? "Wisdom" : "Charisma");
const eeBypassRes = _combatActionBypass(session, "classFeature", "Enlightened Evasion", "Enlightened Evasion", "resources");
actionEntry(freeTarget, "Enlightened Evasion", "On saving throw (2 Force Points) · +" + eeMod + " to save; 0 damage on a successful save, half on failure", {
use: () => update("Enlightened Evasion (2 Force Points, +" + eeMod + " save)", next => {
spendForcePoints(next, 2);
}),
resourceExhausted: casting.forceTotalRemaining < 2,
bypassResources: eeBypassRes,
disabled: (!_combatActionBypass(session, "classFeature", "Enlightened Evasion", "Enlightened Evasion", "state") && blocked) || (!eeBypassRes && casting.forceTotalRemaining < 2),
details: () => {
const eeFacts = [["Timing", "When forced to make a saving throw"], ["Cost", "2 Force Points"], ["Bonus", "+" + eeMod + " (" + eeAb + ")"]];
openRuleElement({ kind: "classFeature", name: "Enlightened Evasion", className: "Sentinel" }, { extraFacts: eeFacts, profile, session });
}
});
}
}

if (traits.isConsular && _consLvl >= 2) {
const shieldRes = characterResources(profile, session).find(r => r.id === "forceShield");
const shieldOn = hasEffect("Force Shield");
const scores = effectiveScores(profile, session);
const _fsCtx = resolveForceCastingContext(profile, session, { alignment: "Universal" });
const shieldBonus = Math.max(1, _fsCtx ? _fsCtx.mod : Math.max(modifier(scores.Wisdom), modifier(scores.Charisma)));
actionEntry(reaction, "Force Shield", shieldOn ? "Active · +" + shieldBonus + " AC" : (shieldRes?.value || 0) + "/" + (shieldRes?.max || 2) + " uses · +" + shieldBonus + " AC until start of next turn", {
use: () => {
if (shieldOn) {
toggleNamedEffect("Force Shield");
} else {
update("Activated Force Shield (+" + shieldBonus + " AC)", next => {
next.spent.forceShield = (next.spent.forceShield || 0) + 1;
next.effects.push(conditionEntry("Force Shield", 1, false, {id: newID(), note: "+" + shieldBonus + " AC", persistent: false, durationSpec: { anchor: "startOfOwnNextTurn" }, source: { kind: "classFeature", name: "Force Shield", className: "Consular" }}));
});
runCrossFeatureTriggers("Force Shield", null);
}
},
pressed: shieldOn,
resourceExhausted: !(shieldRes?.value > 0),
bypassResources: _combatActionBypass(session, "classFeature", "Force Shield", "Force Shield", "resources"),
disabled: (!_combatActionBypass(session, "classFeature", "Force Shield", "Force Shield", "state") && !canReactNow) || (!shieldOn && !_combatActionBypass(session, "classFeature", "Force Shield", "Force Shield", "resources") && !(shieldRes?.value > 0)),
details: () => {
const facts = [["Timing", "Reaction"], ["AC bonus", "+" + shieldBonus]];
if (openRuleElement({ kind: "classFeature", name: "Force Shield", className: "Consular" }, { extraFacts: facts, profile, session })) return;
showInfo("Force Shield", facts, classRule(profile, "Force Shield"));
}
});
}

if (traits.sneakAttack && _showRoutedRidersInFreeAction()) {
actionEntry(freeTarget, "Sneak Attack", "Once per turn on hit (finesse or ranged weapon) · +" + traits.sneakAttack, {
cadence: "oncePerTurn",
details: () => {
const facts = [["Timing", "Free trigger (once per turn on hit)"], ["Damage", traits.sneakAttack]];
if (openRuleElement({ kind: "classFeature", name: "Sneak Attack", className: "Operative" }, { extraFacts: facts, profile, session })) return;
showInfo("Sneak Attack", facts, classRule(profile, "Sneak Attack"));
}
});
}
if (traits.isOperative && _opLvl >= 5) {
actionEntry(reaction, "Uncanny Dodge", "Halve incoming attack damage from an attacker you can see", {
disabled: !canReactNow,
details: () => {
const facts = [["Timing", "Reaction"]];
if (openRuleElement({ kind: "classFeature", name: "Uncanny Dodge", className: "Operative" }, { extraFacts: facts, profile, session })) return;
showInfo("Uncanny Dodge", [["Source", "Operative 5"], ["Timing", "Reaction"]], classRule(profile, "Uncanny Dodge"));
}
});
}

if (traits.isGuardian) {
const cfRes = characterResources(profile, session).find(r => r.id === "channelForce");
const cfLeft = cfRes?.value || 0;
const cfMax = cfRes?.max || 2;
const gScores = effectiveScores(profile, session);
const cfDC = casting.universalForceDC || casting.forceDC || 10;
const causeDmg = _gdnLvl + Math.max(1, modifier(gScores.Charisma));
const aidHeal = _gdnLvl + Math.max(1, modifier(gScores.Wisdom));
const gdnTraits = resolveDefenseEffects(profile, session).combatTraits || [];
const grantedCfOpts = new Set(gdnTraits.filter(ct => ct.kind === "channelForceOption" && ct.option).map(ct => normalizeName(ct.option)));
const cfEnh = gdnTraits.filter(ct => ct.kind === "channelForceEnhancement");
const causeHarmIon = cfEnh.some(ct => ct.causeHarmIon);
const lendAidDroids = cfEnh.some(ct => ct.lendAidDroids);
const causeDmgType = causeHarmIon ? "necrotic or ion" : "necrotic";
const lendAidTargets = lendAidDroids ? "beast, humanoid, droid, or construct" : "beast or humanoid";
const cfChoice = normalizeName(session.channelForceChoice || "");
const validCfChoice = cfChoice === "cause harm" || cfChoice === "lend aid";
const showCauseHarm = !validCfChoice || cfChoice === "cause harm" || grantedCfOpts.has("cause harm");
const showLendAid = !validCfChoice || cfChoice === "lend aid" || grantedCfOpts.has("lend aid");
if (showCauseHarm) {
actionEntry(action, "Channel the Force · Cause Harm", cfLeft + "/" + cfMax + " (short rest) · 60 ft · Constitution save DC " + cfDC + " · " + causeDmg + " " + causeDmgType + " (half on success)", {
use: () => update("Channel the Force · Cause Harm (" + causeDmg + " " + causeDmgType + ")", next => { next.spent.channelForce = cfMax > 0 ? Math.min(cfMax, (next.spent.channelForce || 0) + 1) : ((next.spent.channelForce || 0) + 1); }),
resourceExhausted: cfLeft <= 0,
bypassResources: _combatActionBypass(session, "classFeature", "Channel the Force", "Channel the Force · Cause Harm", "resources"),
disabled: (!_combatActionBypass(session, "classFeature", "Channel the Force", "Channel the Force · Cause Harm", "state") && blocked) || (!_combatActionBypass(session, "classFeature", "Channel the Force", "Channel the Force · Cause Harm", "resources") && cfLeft <= 0),
details: () => {
const facts = [["Uses", cfLeft + "/" + cfMax + " (short rest)"], ["Save DC", "Constitution DC " + cfDC], ["Damage", causeDmg + " " + causeDmgType + " (half on success)"]];
if (openRuleElement({ kind: "classFeature", name: "Channel the Force", className: "Guardian" }, { extraFacts: facts, profile, session })) return;
showInfo("Channel the Force · Cause Harm", facts, classRule(profile, "Channel the Force"));
}
});
}
if (showLendAid) {
actionEntry(bonus, "Channel the Force · Lend Aid", cfLeft + "/" + cfMax + " (short rest) · Touch" + (lendAidDroids ? " (incl. droids/constructs)" : "") + " · Heal " + aidHeal + " HP or cure 1 poison/disease", {
use: event => {
const {dialog, form, body, note, confirm} = createModalFrame("Channel the Force · Lend Aid", event.currentTarget);
confirm.textContent = "Use Lend Aid";
note("Touch a " + lendAidTargets + " within 5 ft to restore " + aidHeal + " HP, or neutralize 1 poison or disease.");
const recModel = (typeof resolveAllyTargetingRecipients === "function")
? resolveAllyTargetingRecipients(profile, session, {
targetScope: "selfOrAllies",
creatureTypeFilter: lendAidDroids ? "any" : "living",
cleanseConditions: ["Poisoned", "Diseased"]
})
: null;
if (recModel && recModel.hasCompanions && typeof renderAllyRecipientPicker === "function") {
let aidAction = "heal";
const modeRow = appendText(body, "div", "");
modeRow.className = "row wrap";
const actionOpts = [
["heal", "Heal (+" + aidHeal + " HP)"],
["cure", "Neutralize Poison / Disease"]
];
let picker = null;
const syncConfirm = () => {
const sel = picker ? picker.getSelectedRecipients()[0] : null;
const tgtName = sel ? (sel.kind === "self" ? "Self" : sel.name) : "Target";
confirm.textContent = aidAction === "cure"
? ("Neutralize on " + tgtName)
: ("Heal " + tgtName + " (+" + aidHeal + " HP)");
};
for (const [val, lbl] of actionOpts) {
const p = appendText(modeRow, "button", lbl);
p.type = "button";
p.className = "swPropChip";
p.setAttribute("aria-pressed", String(val === aidAction));
p.addEventListener("click", () => {
aidAction = val;
for (const b of modeRow.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b === p));
syncConfirm();
});
}
picker = renderAllyRecipientPicker(body, recModel, {
label: "Recipient",
externalLabel: "Other ally (external)",
onChange: syncConfirm
});
syncConfirm();
form.addEventListener("submit", e => {
e.preventDefault();
const sel = picker.getSelectedRecipients()[0];
dialog.close();
if (!sel || sel.kind === "self") {
if (aidAction === "cure") {
const selfToxin = (session.effects || []).find(ef => normalizeName(ef.name) === "poisoned" || normalizeName(ef.name) === "diseased");
update("Lend Aid · Neutralized " + (selfToxin?.name || "poison/disease") + " (Self)", next => {
next.spent.channelForce = (next.spent.channelForce || 0) + 1;
const idx = (next.effects || []).findIndex(ef => normalizeName(ef.name) === "poisoned" || normalizeName(ef.name) === "diseased");
if (idx >= 0) {
const removedName = normalizeName(next.effects[idx].name);
next.effects.splice(idx, 1);
if (Array.isArray(next.conditions)) next.conditions = next.conditions.filter(c => normalizeName(c) !== removedName);
} else if (Array.isArray(next.conditions)) {
const cIdx = next.conditions.findIndex(c => normalizeName(c) === "poisoned" || normalizeName(c) === "diseased");
if (cIdx >= 0) next.conditions.splice(cIdx, 1);
}
});
} else {
update("Lend Aid · +" + aidHeal + " HP (Self)", (next, prof) => {
next.spent.channelForce = (next.spent.channelForce || 0) + 1;
recoverHP(next, aidHeal, hitPointMaximum(prof, next));
});
}
} else if (sel.kind === "companion") {
const compLabel = sel.name || "Companion";
const toastMsg = aidAction === "cure"
? ("Lend Aid · Neutralized poison/disease (" + compLabel + ")")
: ("Lend Aid · Healed " + compLabel + " (+" + aidHeal + " HP)");
update(toastMsg, (next, prof) => {
next.spent.channelForce = (next.spent.channelForce || 0) + 1;
const comp = (next.companions || []).find(c => String(c?.id) === String(sel.companionId));
if (comp && typeof applyAllyTargetedOutcomeToCompanion === "function") {
applyAllyTargetedOutcomeToCompanion(comp, prof || profile, next, aidAction === "cure"
? { cleanseConditions: ["Poisoned", "Diseased"] }
: { healAmount: aidHeal });
}
});
} else {
update(aidAction === "cure" ? "Lend Aid · Neutralized poison/disease (Other ally)" : "Lend Aid · Healed Other ally (+" + aidHeal + " HP)", next => {
next.spent.channelForce = (next.spent.channelForce || 0) + 1;
});
}
});
} else {
const selfToxin = (session.effects || []).find(e => normalizeName(e.name) === "poisoned" || normalizeName(e.name) === "diseased");
let targetMode = "self";
const pills = appendText(form, "div", "");
pills.className = "row wrap";
const modeOpts = [
["self", "Heal Self (+" + aidHeal + " HP)"],
["ally", "Heal Ally (+" + aidHeal + " HP)"],
...(selfToxin ? [["cureSelf", "Neutralize " + selfToxin.name + " (Self)"], ["cure", "Neutralize Poison / Disease (Ally)"]] : [["cure", "Neutralize Poison / Disease"]])
];
for (const [val, lbl] of modeOpts) {
const p = appendText(pills, "button", lbl);
p.type = "button";
p.className = "swPropChip";
p.setAttribute("aria-pressed", String(val === targetMode));
p.addEventListener("click", () => {
targetMode = val;
for (const b of pills.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b === p));
});
}
form.insertBefore(pills, form.querySelector("footer"));
form.addEventListener("submit", e => {
e.preventDefault();
dialog.close();
if (targetMode === "self") {
update("Lend Aid · +" + aidHeal + " HP", (next, prof) => {
next.spent.channelForce = (next.spent.channelForce || 0) + 1;
recoverHP(next, aidHeal, hitPointMaximum(prof, next));
});
} else if (targetMode === "cureSelf") {
update("Lend Aid · Neutralized " + (selfToxin?.name || "poison/disease") + " (self)", next => {
next.spent.channelForce = (next.spent.channelForce || 0) + 1;
const idx = (next.effects || []).findIndex(ef => normalizeName(ef.name) === "poisoned" || normalizeName(ef.name) === "diseased");
if (idx >= 0) next.effects.splice(idx, 1);
});
} else {
update(targetMode === "cure" ? "Lend Aid · Neutralized poison/disease" : "Lend Aid · Healed ally (+" + aidHeal + " HP)", next => {
next.spent.channelForce = (next.spent.channelForce || 0) + 1;
});
}
});
}
dialog.showModal();
},
resourceExhausted: cfLeft <= 0,
bypassResources: _combatActionBypass(session, "classFeature", "Channel the Force", "Channel the Force · Lend Aid", "resources"),
disabled: (!_combatActionBypass(session, "classFeature", "Channel the Force", "Channel the Force · Lend Aid", "state") && blocked) || (!_combatActionBypass(session, "classFeature", "Channel the Force", "Channel the Force · Lend Aid", "resources") && cfLeft <= 0),
details: () => {
const facts = [["Uses", cfLeft + "/" + cfMax + " (short rest)"], ["Healing", aidHeal + " HP (Guardian level + Wisdom modifier, minimum +1)"]];
if (openRuleElement({ kind: "classFeature", name: "Channel the Force", className: "Guardian" }, { extraFacts: facts, profile, session })) return;
showInfo("Channel the Force · Lend Aid", facts, classRule(profile, "Channel the Force"));
}
});
}
if (_gdnLvl >= 2) {
const fsLvl = multiclassScaledLevel(profile, session, "Guardian", "Focused Strikes");
const fsStep = fsLvl > 0 ? (classRecord("Guardian")?.levelChanges?.[String(Math.min(20, fsLvl))] || step) : step;
const fesMaxStr = fsStep["Focused Strikes"] || step["Focused Strikes"] || "2d8";
const fesMaxDice = Math.max(2, parseNumericStat(fesMaxStr) || 2);
const fesBypassRes = _combatActionBypass(session, "classFeature", "Force-Empowered Strikes", "Force-Empowered Strikes", "resources");
const fesSpendCap = fesBypassRes ? fesMaxDice : Math.min(fesMaxDice, casting.forceTotalRemaining);
const hasBrutalStrikes = (resolveDefenseEffects(profile, session).combatTraits || []).some(ct => ct.kind === "brutalStrikes");
const fesSuffix = hasBrutalStrikes ? " · min 3/d8 · +2 temp HP/point" : "";
if (_showRoutedRidersInFreeAction()) actionEntry(freeTarget, "Force-Empowered Strikes", "On melee hit (no action) · 1–" + fesMaxDice + " Force points · +1d8 per point (maximum " + fesMaxStr + ")" + fesSuffix, {
use: event => {
if (fesSpendCap <= 1) {
update("Force-Empowered Strike (+1d8 · 1 Force point" + (hasBrutalStrikes ? " · +2 temp HP" : "") + ")", next => {
spendForcePoints(next, 1);
if (hasBrutalStrikes) {
if (typeof setSessionTempHp === "function") setSessionTempHp(next, 2, { name: "Brutal Strikes", effectName: "Brutal Strikes", durationBound: false });
else if (2 > (next.temp || 0)) { next.temp = 2; next.tempSource = "Brutal Strikes"; }
}
});
return;
}
const {dialog, form, body, note, confirm} = createModalFrame("Force-Empowered Strikes", event.currentTarget);
let chosen = 1;
const fmtBtn = n => "Spend " + n + " Force Point" + (n === 1 ? "" : "s") + " (+" + n + "d8" + (hasBrutalStrikes ? (" · +" + (2 * n) + " temp HP") : "") + ")";
confirm.textContent = fmtBtn(1);
note("Spend 1 to " + fesSpendCap + " Force points on a melee weapon hit (maximum " + fesMaxStr + "). Damage is the same type as the weapon." + (hasBrutalStrikes ? " Brutal Strikes: minimum 3 per d8 and gain 2 × points spent temporary HP." : ""));
const pills = appendText(body, "div", "");
pills.className = "row wrap";
for (let n = 1; n <= fesSpendCap; n++) {
const p = appendText(pills, "button", n + " Force point" + (n === 1 ? "" : "s") + " (+" + n + "d8" + (hasBrutalStrikes ? (" · +" + (2 * n) + " temp HP") : "") + ")");
p.type = "button";
p.className = "swPropChip";
p.setAttribute("aria-pressed", String(n === chosen));
p.addEventListener("click", () => {
chosen = n;
for (const b of pills.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b === p));
confirm.textContent = fmtBtn(n);
});
}
form.addEventListener("submit", e => {
e.preventDefault();
dialog.close();
update("Force-Empowered Strikes (+" + chosen + "d8 · " + chosen + " Force point" + (chosen === 1 ? "" : "s") + (hasBrutalStrikes ? (" · +" + (2 * chosen) + " temp HP") : "") + ")", next => {
spendForcePoints(next, chosen);
if (hasBrutalStrikes) {
if (typeof setSessionTempHp === "function") setSessionTempHp(next, 2 * chosen, { name: "Brutal Strikes", effectName: "Brutal Strikes", durationBound: false });
else if ((2 * chosen) > (next.temp || 0)) { next.temp = 2 * chosen; next.tempSource = "Brutal Strikes"; }
}
});
});
dialog.showModal();
},
resourceExhausted: casting.forceTotalRemaining < 1,
bypassResources: fesBypassRes,
disabled: (!_combatActionBypass(session, "classFeature", "Force-Empowered Strikes", "Force-Empowered Strikes", "state") && blocked) || (!fesBypassRes && casting.forceTotalRemaining < 1),
details: () => {
const facts = [["Timing", "No action (on hit)"], ["Maximum bonus", fesMaxStr]];
if (openRuleElement({ kind: "classFeature", name: "Force-Empowered Strikes", className: "Guardian" }, { extraFacts: facts, profile, session })) return;
showInfo("Force-Empowered Strikes", facts, classRule(profile, "Force-Empowered Strikes"));
}
});
}
if (_gdnLvl >= 14) {
actionEntry(action, "Cleansing Touch", cfLeft + "/" + cfMax + " (short rest) · Touch · End one force power on yourself or a willing creature", {
use: () => update("Cleansing Touch (1 Channel the Force)", next => { next.spent.channelForce = cfMax > 0 ? Math.min(cfMax, (next.spent.channelForce || 0) + 1) : ((next.spent.channelForce || 0) + 1); }),
resourceExhausted: cfLeft <= 0,
bypassResources: _combatActionBypass(session, "classFeature", "Cleansing Touch", "Cleansing Touch", "resources"),
disabled: (!_combatActionBypass(session, "classFeature", "Cleansing Touch", "Cleansing Touch", "state") && blocked) || (!_combatActionBypass(session, "classFeature", "Cleansing Touch", "Cleansing Touch", "resources") && cfLeft <= 0),
details: () => {
const facts = [["Uses", cfLeft + "/" + cfMax + " (short rest)"], ["Timing", "1 Action · Touch"]];
if (openRuleElement({ kind: "classFeature", name: "Cleansing Touch", className: "Guardian" }, { extraFacts: facts, profile, session })) return;
showInfo("Cleansing Touch", facts, classRule(profile, "Cleansing Touch"));
}
});
}
if (_gdnLvl >= 3) {
const myAuras = ownedClassOptions(profile, session).filter(o => o.poolName === "Guardian Auras");
const conscious = !c.unconscious && !c.dead;
const gdnStep = classLevelStepFor(profile, "Guardian");
const radius = gdnStep["Aura Radius"] || "5 ft.";
if (myAuras.length) {
const auraNames = myAuras.map(o => o.name).join(", ");
actionEntry(freeTarget, "Guardian Auras (" + radius + ")", (conscious ? "Passive · Always active while conscious · " : "Suppressed (unconscious) · ") + auraNames, {
details: () => {
const auraLinks = renderSourceLinks(myAuras.map(o => ({ label: o.name, source: { kind: "classOption", name: o.name } })), { separator: ", ", push: true, profile, session });
const facts = [["Radius", radius], ["Active Auras", auraLinks]];
if (openRuleElement({ kind: "classFeature", name: "Guardian Aura", className: "Guardian" }, { extraFacts: facts, profile, session })) return;
showInfo("Guardian Auras", [["Radius", radius], ["Active Auras", auraNames]], myAuras.map(o => o.name + ": " + o.description).join("\n\n"));
}
});
}
}
}

if (traits.isFighter) {
const swRes = characterResources(profile, session).find(r => r.id === "secondWind");
const swLvl = multiclassScaledLevel(profile, session, "Fighter", "Second Wind");
actionEntry(bonus, "Second Wind", (swRes?.value || 0) + "/" + (swRes?.max || 1) + " (short rest) · Heal 1d10 + " + swLvl, {
use: event => openSecondWindDialog(event.currentTarget),
resourceExhausted: !(swRes?.value > 0),
bypassResources: _combatActionBypass(session, "classFeature", "Second Wind", "Second Wind", "resources"),
disabled: (!_combatActionBypass(session, "classFeature", "Second Wind", "Second Wind", "state") && blocked) || (!_combatActionBypass(session, "classFeature", "Second Wind", "Second Wind", "resources") && !(swRes?.value > 0)),
details: ev => {
const facts = [["Timing", "Bonus action"], ["Recharge", "Short or long rest"]];
if (openRuleElement({ kind: "classFeature", name: "Second Wind", className: "Fighter" }, ev?.currentTarget || null, { extraFacts: facts })) return;
showInfo("Second Wind", facts, classRule(profile, "Second Wind"));
}
});
if (_figLvl >= 2) {
const asRes = characterResources(profile, session).find(r => r.id === "actionSurge");
const asMax = asRes?.max || 1;
const asInCombat = Boolean(session.playerCombat?.active);
const asGrantedThisTurn = asInCombat ? Math.max(0, Number(session.playerCombat?.turnEconomy?.extraActionsGranted) || 0) : 0;
const asOffTurn = asInCombat && session.playerCombat?.phase === "betweenTurns";
const asBypassState = _combatActionBypass(session, "classFeature", "Action Surge", "Action Surge", "state");
const asBypassRes = _combatActionBypass(session, "classFeature", "Action Surge", "Action Surge", "resources");
actionEntry(freeTarget, "Action Surge", "No action · " + (asRes?.value || 0) + "/" + asMax + " (short rest) · Take one additional action" + (asMax >= 2 ? " (max once per turn)" : ""), {
extraActionRow: true,
use: () => update(asInCombat ? "Action Surge (+1 Action)" : "Used Action Surge", next => {
next.spent = next.spent || {};
next.spent.actionSurge = asMax > 0 ? Math.min(asMax, (next.spent.actionSurge || 0) + 1) : ((next.spent.actionSurge || 0) + 1);
if (next.playerCombat?.active && typeof spendActorTurnSlotPure === "function") {
next.playerCombat.turnEconomy = spendActorTurnSlotPure(next.playerCombat.turnEconomy, "extraAction").turnEconomy;
}
}),
resourceExhausted: !(asRes?.value > 0),
bypassResources: asBypassRes,
disabled: (!asBypassState && (blocked || asOffTurn || asGrantedThisTurn >= 1)) || (!asBypassRes && !(asRes?.value > 0)),
details: ev => {
const facts = [["Timing", "No action required"], ["Recharge", "Short or long rest"]];
if (openRuleElement({ kind: "classFeature", name: "Action Surge", className: "Fighter" }, ev?.currentTarget || null, { extraFacts: facts })) return;
showInfo("Action Surge", facts, classRule(profile, "Action Surge"));
}
});
}
if (_figLvl >= 9 && _showRoutedRidersInFreeAction()) {
const indRes = characterResources(profile, session).find(r => r.id === "indomitable");
actionEntry(freeTarget, "Indomitable", "On failed save (no action) · " + (indRes?.value || 0) + "/" + (indRes?.max || 1) + " (long rest) · Reroll save (must use new roll)", {
use: () => update("Used Indomitable", next => { const indMax = indRes?.max || 1; next.spent.indomitable = Math.min(indMax, (next.spent.indomitable || 0) + 1); }),
resourceExhausted: !(indRes?.value > 0),
bypassResources: _combatActionBypass(session, "classFeature", "Indomitable", "Indomitable", "resources"),
disabled: !_combatActionBypass(session, "classFeature", "Indomitable", "Indomitable", "resources") && !(indRes?.value > 0),
details: ev => {
const facts = [["Timing", "No action (on failed save)"], ["Recharge", "Long rest"]];
if (openRuleElement({ kind: "classFeature", name: "Indomitable", className: "Fighter" }, ev?.currentTarget || null, { extraFacts: facts })) return;
showInfo("Indomitable", facts, classRule(profile, "Indomitable"));
}
});
}
}

if (traits.isMonk) {
const focusRes = characterResources(profile, session).find(r => r.id === "focus");
const focusLeft = focusRes?.value || 0;
const focusMax = focusRes?.max || 0;
const maActive = monkMartialArtsActive(profile, session, traits);
const maDieLabel = "d" + (traits.martialArtsDie || 4);
const mScores = effectiveScores(profile, session);
const focusAb = monkFocusAbility(profile, session, true);
const focusDC = focusStats(profile, session).focusDC;
const isL11 = _mnkLvl >= 11;
const openMonkFeature = (featName, facts, fallbackTitle, fallbackRule) => {
if (openRuleElement({ kind: "classFeature", name: featName, className: "Monk" }, { extraFacts: facts, profile, session })) return;
showInfo(fallbackTitle || featName, facts, classRule(profile, featName) || fallbackRule || "");
};
actionEntry(bonus, "Martial Arts strike", maActive
? ("One unarmed strike after Attack action (" + damageNotation(unarmed) + ")")
: "Suppressed while wearing armor or wielding a shield", {
details: () => openMonkFeature("Martial Arts", [["Die", maDieLabel], ["Status", maActive ? "Active" : "Suppressed (armor/shield)"]], "Martial Arts")
});
actionEntry(bonus, "Martial Arts · Dash / Disengage", maActive
? "Take the Dash or Disengage action as a bonus action"
: "Suppressed while wearing armor or wielding a shield", {
details: () => openMonkFeature("Martial Arts", [["Timing", "Bonus action"], ["Status", maActive ? "Active" : "Suppressed (armor/shield)"]], "Martial Arts")
});
if (_mnkLvl >= 2) {
const openFocusUpgradeModal = (title, trigger, opts) => {
const {dialog, form, body, note, confirm} = createModalFrame(title, trigger);
let picked = opts[0];
confirm.textContent = "Spend " + picked.cost + " Focus Point" + (picked.cost === 1 ? "" : "s");
note("Choose standard (1 Focus Point) or 11th-level upgraded (2 Focus Points) effect.");
const pills = appendText(body, "div", "");
pills.className = "row wrap";
for (const opt of opts) {
const p = appendText(pills, "button", opt.label);
p.type = "button";
p.className = "swPropChip";
p.disabled = focusLeft < opt.cost;
p.setAttribute("aria-pressed", String(opt === picked));
p.addEventListener("click", () => {
picked = opt;
for (const b of pills.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b === p));
confirm.textContent = "Spend " + opt.cost + " Focus Point" + (opt.cost === 1 ? "" : "s");
});
}
form.addEventListener("submit", e => {
e.preventDefault();
dialog.close();
picked.apply();
});
dialog.showModal();
};
actionEntry(freeTarget, "Flurry of Blows", isL11
? "On Martial Arts bonus attack (no action) · 1 Focus: +1 unarmed strike · 2 Focus: +2 unarmed strikes"
: "On Martial Arts bonus attack (no action) · 1 Focus Point · +1 additional unarmed strike", {
use: event => {
if (isL11 && focusLeft >= 2) {
openFocusUpgradeModal("Flurry of Blows", event.currentTarget, [
{ cost: 1, label: "1 Focus · +1 unarmed strike", apply: () => update("Flurry of Blows (1 Focus · +1 strike)", next => { next.spent.focus = (next.spent.focus || 0) + 1; }) },
{ cost: 2, label: "2 Focus (L11) · +2 unarmed strikes", apply: () => update("Flurry of Blows (2 Focus · +2 strikes)", next => { next.spent.focus = (next.spent.focus || 0) + 2; }) }
]);
} else {
update("Flurry of Blows (1 Focus · +1 strike)", next => { next.spent.focus = focusMax > 0 ? Math.min(focusMax, (next.spent.focus || 0) + 1) : ((next.spent.focus || 0) + 1); });
}
},
resourceExhausted: focusLeft < 1,
bypassResources: _combatActionBypass(session, "classFeature", "Flurry of Blows", "Focus", "resources"),
disabled: (!_combatActionBypass(session, "classFeature", "Flurry of Blows", "Focus", "state") && blocked) || (!_combatActionBypass(session, "classFeature", "Flurry of Blows", "Focus", "resources") && focusLeft < 1),
details: () => openMonkFeature("Flurry of Blows", [["Timing", "No action (on Martial Arts bonus attack)"], ["Cost", isL11 ? "1 or 2 Focus Points" : "1 Focus Point"]], "Flurry of Blows", classRule(profile, "Focus"))
});
actionEntry(freeTarget, "Patient Defense", isL11
? "On bonus Disengage (no action) · 1 Focus: also Dodge · 2 Focus: Dodge + 1 extra reaction"
: "On bonus Disengage (no action) · 1 Focus Point · Also take Dodge (applies Dodging)", {
use: event => {
const applyPD = (cost, extraReaction) => update(
extraReaction ? "Patient Defense (2 Focus · Dodging + 1 reaction)" : "Patient Defense (1 Focus · Dodging)",
next => {
next.spent.focus = focusMax > 0 ? Math.min(focusMax, (next.spent.focus || 0) + cost) : ((next.spent.focus || 0) + cost);
next.effects = (next.effects || []).filter(e => normalizeName(e.name) !== "dodging");
next.effects.push(conditionEntry("Dodging", 1, false, {id: newID(), note: extraReaction ? "Patient Defense (+1 reaction)" : "Patient Defense", persistent: true, durationSpec: { anchor: "startOfOwnNextTurn" }, source: { kind: "classFeature", name: "Patient Defense", className: "Monk" }}));
}
);
if (isL11 && focusLeft >= 2) {
openFocusUpgradeModal("Patient Defense", event.currentTarget, [
{ cost: 1, label: "1 Focus · Also Dodge", apply: () => applyPD(1, false) },
{ cost: 2, label: "2 Focus (L11) · Dodge + 1 extra reaction", apply: () => applyPD(2, true) }
]);
} else {
applyPD(1, false);
}
},
resourceExhausted: focusLeft < 1,
bypassResources: _combatActionBypass(session, "classFeature", "Patient Defense", "Focus", "resources"),
disabled: (!_combatActionBypass(session, "classFeature", "Patient Defense", "Focus", "state") && blocked) || (!_combatActionBypass(session, "classFeature", "Patient Defense", "Focus", "resources") && focusLeft < 1),
details: () => openMonkFeature("Patient Defense", [["Timing", "No action (on bonus Disengage)"], ["Cost", isL11 ? "1 or 2 Focus Points" : "1 Focus Point"]], "Patient Defense", classRule(profile, "Focus"))
});
actionEntry(freeTarget, "Step of the Wind", isL11
? "On bonus Dash (no action) · 1 Focus: double jump distance · 2 Focus: fly speed = walk speed until end of turn"
: "On bonus Dash (no action) · 1 Focus Point · Double jump distance for the turn", {
use: event => {
if (isL11 && focusLeft >= 2) {
openFocusUpgradeModal("Step of the Wind", event.currentTarget, [
{ cost: 1, label: "1 Focus · Double jump distance", apply: () => update("Step of the Wind (1 Focus · 2× jump)", next => { next.spent.focus = (next.spent.focus || 0) + 1; }) },
{ cost: 2, label: "2 Focus (L11) · Fly speed until end of turn", apply: () => update("Step of the Wind (2 Focus · Fly speed)", next => {
next.spent.focus = (next.spent.focus || 0) + 2;
next.effects = (next.effects || []).filter(e => normalizeName(e.name) !== "step of the wind");
next.effects.push(conditionEntry("Step of the Wind", 1, false, {
id: newID(),
persistent: false,
durationSpec: { anchor: "endOfOwnTurn" },
turnTriggers: [{ timing: "endOfTurn", actor: "self", kind: "prompt", note: "You fall if you end your turn in the air and nothing else is holding you aloft." }],
source: { kind: "classFeature", name: "Step of the Wind", className: "Monk" }
}));
}) }
]);
} else {
update("Step of the Wind (1 Focus · 2× jump)", next => { next.spent.focus = focusMax > 0 ? Math.min(focusMax, (next.spent.focus || 0) + 1) : ((next.spent.focus || 0) + 1); });
}
},
resourceExhausted: focusLeft < 1,
bypassResources: _combatActionBypass(session, "classFeature", "Step of the Wind", "Focus", "resources"),
disabled: (!_combatActionBypass(session, "classFeature", "Step of the Wind", "Focus", "state") && blocked) || (!_combatActionBypass(session, "classFeature", "Step of the Wind", "Focus", "resources") && focusLeft < 1),
details: () => openMonkFeature("Step of the Wind", [["Timing", "No action (on bonus Dash)"], ["Cost", isL11 ? "1 or 2 Focus Points" : "1 Focus Point"]], "Step of the Wind", classRule(profile, "Focus"))
});
}
if (_mnkLvl >= 5 && _showRoutedRidersInFreeAction()) {
actionEntry(freeTarget, "Stunning Strike", "On melee hit (no action) · 1 Focus Point · Constitution save (DC " + focusDC + ") or Stunned until end of next turn", {
use: () => update("Stunning Strike (1 Focus · DC " + focusDC + ")", next => { next.spent.focus = focusMax > 0 ? Math.min(focusMax, (next.spent.focus || 0) + 1) : ((next.spent.focus || 0) + 1); }),
resourceExhausted: focusLeft < 1,
bypassResources: _combatActionBypass(session, "classFeature", "Stunning Strike", "Focus", "resources"),
disabled: (!_combatActionBypass(session, "classFeature", "Stunning Strike", "Focus", "state") && blocked) || (!_combatActionBypass(session, "classFeature", "Stunning Strike", "Focus", "resources") && focusLeft < 1),
details: () => openMonkFeature("Stunning Strike", [["Timing", "No action (on melee hit)"], ["Save DC", "Constitution DC " + focusDC], ["Duration", "Until end of your next turn"]], "Stunning Strike")
});
}
if (_mnkLvl >= 14) {
actionEntry(freeTarget, "Diamond Soul", "On failed saving throw (no action) · 1 Focus Point · Reroll save (must use new roll)", {
use: () => update("Diamond Soul (1 Focus · Reroll save)", next => { next.spent.focus = focusMax > 0 ? Math.min(focusMax, (next.spent.focus || 0) + 1) : ((next.spent.focus || 0) + 1); }),
resourceExhausted: focusLeft < 1,
bypassResources: _combatActionBypass(session, "classFeature", "Diamond Soul", "Focus", "resources"),
disabled: !_combatActionBypass(session, "classFeature", "Diamond Soul", "Focus", "resources") && focusLeft < 1,
details: () => openMonkFeature("Diamond Soul", [["Timing", "No action (on failed save)"], ["Cost", "1 Focus Point"]], "Diamond Soul")
});
}
if (_mnkLvl >= 20) {
actionEntry(freeTarget, "Perfect Self", focusLeft < 6
? ("On initiative with fewer than 6 Focus (" + focusLeft + "/" + focusMax + ") · Regain to 6 Focus Points")
: ("On initiative with fewer than 6 Focus (" + focusLeft + "/" + focusMax + " remaining)"), {
triggerEvents: ["onRollInitiative"],
use: () => update("Perfect Self · Regained Focus Points to 6", next => {
next.spent.focus = Math.max(0, focusMax - 6);
}),
useLabel: "Regain to 6",
disabled: !_combatActionBypass(session, "classFeature", "Perfect Self", "Perfect Self", "resources") && focusLeft >= 6,
details: () => openMonkFeature("Perfect Self", [["Timing", "When rolling initiative with fewer than 6 Focus Points"]], "Perfect Self")
});
}
if (_mnkLvl >= 3) {
const _dmBonus = modifier(mScores.Dexterity) + _mnkLvl;
const _dmTerm = _dmBonus > 0 ? (" + " + _dmBonus) : (_dmBonus < 0 ? (" − " + Math.abs(_dmBonus)) : "");
const _dmRedirAtk = _weaponToHitDisplay(unarmed);
const _dmRedirDmg = damageNotation(unarmed);
actionEntry(reaction, "Deflect Missiles", "Reduce ranged weapon damage by 1d10" + _dmTerm + " · At 0 damage (kinetic/energy/ion), spend 1 Focus to redirect (20/60)", {
use: () => update("Deflect Missiles · Redirect (1 Focus)", next => { next.spent.focus = focusMax > 0 ? Math.min(focusMax, (next.spent.focus || 0) + 1) : ((next.spent.focus || 0) + 1); }),
useLabel: "Redirect (1 Focus)",
disabled: (!_combatActionBypass(session, "classFeature", "Deflect Missiles", "Deflect Missiles", "state") && !canReactNow) || (!_combatActionBypass(session, "classFeature", "Deflect Missiles", "Deflect Missiles", "resources") && focusLeft < 1),
details: () => openMonkFeature("Deflect Missiles", [["Timing", "Reaction"], ["Reduction", "1d10" + _dmTerm], ["Redirect", "1 Focus Point · 20/60 ft (" + _dmRedirAtk + " to hit · " + _dmRedirDmg + ")"]], "Deflect Missiles")
});
}
if (_mnkLvl >= 4) {
actionEntry(reaction, "Slow Fall", "Reduce falling damage by " + (_mnkLvl * 5), {
disabled: !canReactNow,
details: () => openMonkFeature("Slow Fall", [["Timing", "Reaction"], ["Reduction", (_mnkLvl * 5) + " falling damage"]], "Slow Fall")
});
}
}

const openScoutFeature = (featName, extraFacts, fallbackTitle = featName) => {
if (openRuleElement({ kind: "classFeature", name: featName, className: "Scout" }, { extraFacts, profile, session })) return;
showInfo(fallbackTitle, extraFacts, classRule("Scout", featName));
};
if (traits.rangersQuarry) {
const quarryOn = hasEffect("Ranger’s Quarry") || hasEffect("Ranger's Quarry");
const rqLvl = traits.isScout ? multiclassScaledLevel(profile, session, "Scout", "Ranger's Quarry") : (profile.level || 1);
const quarryHours = rqLvl >= 17 ? 24 : rqLvl >= 9 ? 8 : 1;
const quarryDur = quarryHours === 1 ? "1 hour" : (quarryHours + " hours");
const quarryMeta = {
source: { kind: "classFeature", name: "Ranger's Quarry", className: "Scout" },
durationSpec: { anchor: "timed", value: quarryHours, unit: "hour" }
};
actionEntry(freeTarget, "Ranger’s Quarry", quarryOn ? "Active (" + quarryDur + ") · +1" + traits.rangersQuarry + " weapon damage (once per turn) & track advantage" : "No action (once per turn) · Mark target within 120 ft (" + quarryDur + ", +1" + traits.rangersQuarry + ")", {
use: () => toggleNamedEffect("Ranger’s Quarry", "+1" + traits.rangersQuarry + " (once per turn)", quarryMeta),
pressed: quarryOn,
disabled: blocked,
details: () => openScoutFeature("Ranger's Quarry", [["Die", "1" + traits.rangersQuarry], ["Range", "120 ft"], ["Duration", quarryDur], ["Cadence", "Once per turn"]], "Ranger’s Quarry")
});
if (traits.isScout && _sctLvl >= 5) {
actionEntry(reaction, "Mark Ranger’s Quarry", quarryOn ? "Active · Switch mark when a creature enters line of sight" : "Reaction when a creature enters line of sight (120 ft)", {
use: () => toggleNamedEffect("Ranger’s Quarry", "+1" + traits.rangersQuarry + " (once per turn)", { ...quarryMeta, turnSlot: "reaction" }),
pressed: quarryOn,
disabled: !canReactNow,
details: () => openScoutFeature("Ranger's Quarry", [["Timing", "Reaction (Scout 5+)"], ["Range", "120 ft"], ["Duration", quarryDur]], "Ranger’s Quarry (Reaction)")
});
}
}
if (traits.isEngineer || step["Potent Aptitude"]) {
const paRes = characterResources(profile, session).find(r => r.id === "potentAptitude");
const paMax = paRes?.max || 2;
const paLeft = paRes?.value || 0;
const paLvl = traits.isEngineer ? multiclassScaledLevel(profile, session, "Engineer", "Potent Aptitude") : (profile.level || 1);
const paStep = traits.isEngineer && paLvl > 0 ? (classRecord("Engineer")?.levelChanges?.[String(Math.min(20, paLvl))] || step) : step;
const paDie = paStep["Potent Aptitude"] || step["Potent Aptitude"] || "d4";
actionEntry(bonus, "Potent Aptitude", paLeft + "/" + paMax + " (short rest) · " + paDie + " to an ally within 60 ft", {
use: () => update("Used Potent Aptitude", next => {
next.spent.potentAptitude = Math.min(paMax, (next.spent.potentAptitude || 0) + 1);
}),
resourceExhausted: paLeft <= 0,
bypassResources: _combatActionBypass(session, "classFeature", "Potent Aptitude", "Potent Aptitude", "resources"),
disabled: (!_combatActionBypass(session, "classFeature", "Potent Aptitude", "Potent Aptitude", "state") && blocked) || (!_combatActionBypass(session, "classFeature", "Potent Aptitude", "Potent Aptitude", "resources") && paLeft <= 0),
details: () => {
const facts = [["Die", paDie], ["Uses", paLeft + "/" + paMax + " (short rest)"]];
if (openRuleElement({ kind: "classFeature", name: "Potent Aptitude", className: "Engineer" }, { extraFacts: facts, profile, session })) return;
showInfo("Potent Aptitude", facts, classRule(profile, "Potent Aptitude"));
}
});
if (traits.isEngineer && _engLvl >= 20) {
actionEntry(freeTarget, "Tech Mastery", paLeft === 0
? "On initiative (0 Potent Aptitude left) · Regain 1 use"
: "On initiative with 0 uses left · Regain 1 Potent Aptitude (" + paLeft + "/" + paMax + " remaining)", {
triggerEvents: ["onRollInitiative"],
useLabel: "Regain 1",
use: () => update("Tech Mastery · Regained 1 Potent Aptitude", next => {
next.spent.potentAptitude = Math.max(0, (next.spent.potentAptitude || 0) - 1);
}),
disabled: !_combatActionBypass(session, "classFeature", "Tech Mastery", "Tech Mastery", "resources") && paLeft > 0,
details: () => {
const facts = [["Timing", "When rolling initiative with 0 Potent Aptitude uses left"]];
if (openRuleElement({ kind: "classFeature", name: "Tech Mastery", className: "Engineer" }, { extraFacts: facts, profile, session })) return;
showInfo("Tech Mastery", facts, classRule(profile, "Tech Mastery"));
}
});
}
}
if (traits.isScholar) {
const caActiveMode = getActiveCriticalAnalysisTargetMode(session);
const caOn = Boolean(caActiveMode);
const caModes = resolveCriticalAnalysisTargetModes(profile, session);
const caLabelOf = m => (CA_TARGET_MODE_LABELS[m])
? CA_TARGET_MODE_LABELS[m]
: (m ? (m.charAt(0).toUpperCase() + m.slice(1)) : "");
const scScores = effectiveScores(profile, session);
const caAbNow = scholarCriticalAnalysisAbility(profile, session);
const caModNow = modifier(scScores[caAbNow]);
const caAlliesNow = Math.max(1, caModNow);
const caDefEff = resolveDefenseEffects(profile, session);
const caRangeFt = (caDefEff?.combatTraits || []).filter(ct => ct.kind === "criticalAnalysisRange" && Number(ct.value) > 0).reduce((mx, ct) => Math.max(mx, Number(ct.value)), 60);
const caModeNote = m => {
if (m === "hostile" || m === "area") return "Finesse/blaster uses " + caAbNow;
if (m === "ally") return "Ally can end it for " + signed(Math.max(1, caModNow)) + " to 1 attack, check, or save";
return "";
};
const caActiveSummary = () => {
const mLbl = caLabelOf(caActiveMode);
const tail = caActiveMode === "ally"
? (" · Ally " + signed(Math.max(1, caModNow)) + " to 1 roll")
: ((caActiveMode === "hostile" || caActiveMode === "area") ? (" · Finesse/blaster uses " + caAbNow) : "");
return "Active (" + mLbl + ") · " + signed(caModNow) + " " + caAbNow + tail;
};
const caModeBtns = caModes.map(m => {
const lbl = caLabelOf(m);
const isModeActive = caActiveMode === m;
const btn = _agBtn("swActionUseBtn", lbl);
btn.dataset.caMode = m;
btn.disabled = Boolean(blocked);
btn.setAttribute("aria-pressed", String(isModeActive));
btn.setAttribute("aria-label", isModeActive
? ("End Critical Analysis (" + lbl + ")")
: ("Critical Analysis: " + lbl + " target"));
btn.addEventListener("click", () => {
const _act = _ca(); if (!_act) return;
const curMode = getActiveCriticalAnalysisTargetMode(_act.session);
if (curMode === m) {
update("Ended Critical Analysis", next => {
next.effects = (next.effects || []).filter(e => normalizeName(e.name) !== "critical analysis");
_clearRemovedDurationBoundTempHp(next, "Critical Analysis");
});
} else {
update((curMode ? "Switched Critical Analysis to " : "Activated Critical Analysis: ") + lbl, next => {
next.effects = (next.effects || []).filter(e => normalizeName(e.name) !== "critical analysis");
next.effects.push(conditionEntry("Critical Analysis", 1, false, {
id: newID(),
note: caModeNote(m),
persistent: false,
targetMode: m,
durationSpec: { anchor: "timed", value: 1, unit: "minute" },
source: { kind: "classFeature", name: "Critical Analysis", className: "Scholar" }
}));
});
}
});
return btn;
});
actionEntry(bonus, "Critical Analysis", caOn
? caActiveSummary()
: ("Analyze target within " + caRangeFt + " ft · " + signed(caModNow) + " " + caAbNow + " (finesse/blaster vs hostile, or ally +1 roll)"), {
extras: caModeBtns,
pressed: caOn,
disabled: blocked,
details: () => {
const facts = [
["Timing", "Bonus action"],
["Duration", "1 minute"],
["Ability", caAbNow + " (" + signed(caModNow) + ")"],
...(caOn ? [["Target mode", caLabelOf(caActiveMode)]] : []),
["Available modes", caModes.map(caLabelOf).join(", ")]
];
if (openRuleElement({ kind: "classFeature", name: "Critical Analysis", className: "Scholar" }, { extraFacts: facts, profile, session })) return;
showInfo("Critical Analysis", [["Source", "Scholar"], ...facts], classRule(profile, "Critical Analysis"));
}
});
if (_schLvl >= 2) {
const saRes = characterResources(profile, session).find(r => r.id === "sageAdvice");
const hasCleverApps = (resolveDefenseEffects(profile, session).combatTraits || []).some(ct => ct.kind === "sageAdviceImprovised");
actionEntry(freeTarget, "Sage Advice", (saRes?.value || 0) + "/" + (saRes?.max || 1) + " (" + (saRes?.resetOn === "short" ? "short rest" : "long rest") + ") · Up to " + caAlliesNow + " " + (caAlliesNow === 1 ? "ally" : "allies") + " add their proficiency bonus to 1 skill or tool check (1 hour)", {
use: event => {
const tr = effectiveTraining(profile, session);
const profSkills = Object.keys(skills).filter(sk => (tr[sk] || 0) >= 1).sort();
const toolSet = new Set();
const _genericToolRe = /^(?:any one|none|one of your choice|one specialist's kit|one type of |.*\(choose\)|.*of your choice)/i;
const _addConcreteTool = rawTool => {
const clean = String(rawTool || "").replace(/\s*\(Expertise\)$/i, "").trim();
if (!clean || skills[clean] || _genericToolRe.test(clean)) return;
toolSet.add(clean);
};
for (const t of (profile.toolProficiencies || [])) _addConcreteTool(t);
for (const entry of (characterProficiencies(profile, session).tools || [])) _addConcreteTool(entry?.name);
for (const choices of Object.values(session?.classOptionChoices || {})) {
for (const picked of (Array.isArray(choices) ? choices : [])) {
if (picked && !skills[picked] && /kit|set|tools?|implements?/i.test(picked)) _addConcreteTool(picked);
}
}
const profTools = [...toolSet].sort();
const options = [...profSkills, ...profTools, ...(hasCleverApps ? ["Improvised Weapons"] : [])];
const {dialog, form, body, note, confirm} = createModalFrame("Sage Advice", event.currentTarget);
confirm.textContent = "Use Sage Advice";
note("Spend 1 minute advising up to " + caAlliesNow + " friendly " + (caAlliesNow === 1 ? "creature" : "creatures") + " (" + caAbNow + " modifier) within 30 ft on a proficient skill or tool (1 hour).");
let chosenOption = options[0] || "Lore";
const pills = appendText(form, "div", "");
pills.className = "row wrap";
for (const opt of (options.length ? options : Object.keys(skills).sort())) {
const p = appendText(pills, "button", opt);
p.type = "button";
p.className = "swPropChip";
p.setAttribute("aria-pressed", String(opt === chosenOption));
p.addEventListener("click", () => {
chosenOption = opt;
for (const b of pills.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.textContent === opt));
});
}
form.insertBefore(pills, form.querySelector("footer"));
form.addEventListener("submit", e => {
e.preventDefault();
dialog.close();
update("Sage Advice · " + chosenOption, next => { const saMax = saRes?.max || 1; next.spent.sageAdvice = Math.min(saMax, (next.spent.sageAdvice || 0) + 1); });
});
dialog.showModal();
},
resourceExhausted: !(saRes?.value > 0),
bypassResources: _combatActionBypass(session, "classFeature", "Sage Advice", "Sage Advice", "resources"),
disabled: (!_combatActionBypass(session, "classFeature", "Sage Advice", "Sage Advice", "state") && blocked) || (!_combatActionBypass(session, "classFeature", "Sage Advice", "Sage Advice", "resources") && !(saRes?.value > 0)),
details: () => {
const facts = [["Max Allies", String(caAlliesNow) + " (" + caAbNow + ")"], ["Duration", "1 hour"], ["Recharge", saRes?.resetOn === "short" ? "Short or long rest" : "Long rest"]];
if (openRuleElement({ kind: "classFeature", name: "Sage Advice", className: "Scholar" }, { extraFacts: facts, profile, session })) return;
showInfo("Sage Advice", [["Source", "Scholar"], ...facts], classRule(profile, "Sage Advice"));
}
});
}
}

if (traits.isMonk && _mnkLvl >= 7) {
const cfEffs = (session.effects || []).filter(e => e.name === "Charmed" || e.name === "Frightened");
const hasCF = cfEffs.length > 0;
actionEntry(action, "Stillness of Mind", hasCF ? "End one Charmed or Frightened effect on yourself" : "Action or bonus action: end one Charmed or Frightened effect", {
use: () => {
const targetCond = cfEffs[0]?.name || "Charmed/Frightened";
update("Stillness of Mind · Ended " + targetCond, next => {
const idx = (next.effects || []).findIndex(e => e.name === "Charmed" || e.name === "Frightened");
if (idx >= 0) next.effects.splice(idx, 1);
});
},
disabled: blocked,
details: () => {
const facts = [["Timing", "Action or bonus action"]];
if (openRuleElement({ kind: "classFeature", name: "Stillness of Mind", className: "Monk" }, { extraFacts: facts, profile, session })) return;
showInfo("Stillness of Mind", facts, classRule(profile, "Stillness of Mind") || "Use your action or bonus action to end one effect on yourself that is causing you to be Charmed or Frightened.");
}
});
}
if (traits.isMonk && _mnkLvl >= 18) {
const focusRes = characterResources(profile, session).find(r => r.id === "focus");
const ebOn = (session.effects || []).some(e => normalizeName(e.name) === "empty body");
actionEntry(action, "Empty Body", ebOn ? "Active · Invisible + resist all except force (1 min)" : "4 Focus Points · Invisible + resist all damage except force (1 minute)", {
use: () => update(ebOn ? "Ended Empty Body" : "Activated Empty Body (4 Focus Points)", next => {
next.effects = next.effects.filter(e => normalizeName(e.name) !== "empty body");
if (!ebOn) {
const ebFocusMax = focusRes?.max || 0;
next.spent.focus = ebFocusMax > 0 ? Math.min(ebFocusMax, (next.spent.focus || 0) + 4) : ((next.spent.focus || 0) + 4);
next.effects.push(conditionEntry("Empty Body", 1, false, {id: newID(), note: "1 minute · Invisible + resist all except force", persistent: false, durationSpec: { anchor: "timed", value: 1, unit: "minute" }, source: { kind: "classFeature", name: "Empty Body", className: "Monk" }}));
}
}),
pressed: ebOn,
resourceExhausted: !focusRes || focusRes.value < 4,
bypassResources: _combatActionBypass(session, "classFeature", "Empty Body", "Empty Body", "resources"),
disabled: (!_combatActionBypass(session, "classFeature", "Empty Body", "Empty Body", "state") && blocked) || (!ebOn && !_combatActionBypass(session, "classFeature", "Empty Body", "Empty Body", "resources") && (!focusRes || focusRes.value < 4)),
details: () => {
const facts = [["Timing", "Action"], ["Cost", "4 Focus Points"], ["Duration", "1 minute"]];
if (openRuleElement({ kind: "classFeature", name: "Empty Body", className: "Monk" }, { extraFacts: facts, profile, session })) return;
showInfo("Empty Body", facts, classRule(profile, "Empty Body") || "Spend 4 Focus Points as an action to become Invisible for 1 minute and gain resistance to all damage except force damage.");
}
});
}
}

function renderConsumableActions(profile, session, ctx) {
if (typeof getHideConsumableActions === "function" && getHideConsumableActions()) return;
const c0 = _resolveActionsRenderContext(profile, session, ctx);
if (!c0) return;
const { zones: { action, bonus, reaction }, equipped, blocked, canReactNow } = c0;
const _consCombatEff = resolveCombatEffects(profile, session);
const _consResEff = resolveResourceEffects(profile, session);
const _consRuleEff = resolveConsumableRules(profile, session);
const _traumakitEnhList = _consRuleEff?.traumakitEnhancements || [];
const _medBonusUpg = (_consResEff?.actionUpgrades || []).find(u => normalizeName(u.targetAction) === "use traumakit or medpac" && u.newZone === "bonus");
const _expBonusUpg = (_consResEff?.actionUpgrades || []).find(u => normalizeName(u.targetAction) === "throw grenades and set mines" && u.newZone === "bonus");
const _grenadeBonusUpg = (_consResEff?.actionUpgrades || []).find(u => normalizeName(u.targetAction) === "throw grenades" && u.newZone === "bonus");
const _expReactUpg = (_consResEff?.actionUpgrades || []).find(u => normalizeName(u.targetAction) === "throw grenades and set mines" && u.newZone === "reaction");
const _hasExpReaction = Boolean(_expReactUpg && hasBonusAction(profile, session, "throw grenades and set mines", _expReactUpg.source?.name || ""));
const _hasExpBonus = Boolean(_expBonusUpg || (hasBonusAction(profile, session, "throw grenades and set mines")));
const _poisonBonusUpg = (_consResEff?.actionUpgrades || []).find(u => normalizeName(u.targetAction) === "apply poison" && u.newZone === "bonus");
const _poisonReactUpg = (_consResEff?.actionUpgrades || []).find(u => normalizeName(u.targetAction) === "apply poison" && u.newZone === "reaction");
const _hasPoisonReaction = Boolean(_poisonReactUpg && hasBonusAction(profile, session, "apply poison", _poisonReactUpg.source?.name || ""));
const _hasPoisonBonus = Boolean(_poisonBonusUpg || (hasBonusAction(profile, session, "apply poison")));
const _hasExplosiveMax1 = Boolean(_consCombatEff?.critMods?.some(cm => String(cm.scope || "").toLowerCase() === "explosive" && Array.isArray(cm.maxDamageOnSaveRoll)));
const _hasPoisonMax1 = Boolean(_consCombatEff?.critMods?.some(cm => String(cm.scope || "").toLowerCase() === "poison" && Array.isArray(cm.maxDamageOnSaveRoll)));
const _hasCanisterMax1 = Boolean(_consCombatEff?.critMods?.some(cm => String(cm.scope || "").toLowerCase() === "canister" && Array.isArray(cm.maxDamageOnSaveRoll)));
const _hasCanisterMastery = Boolean(_consCombatEff?.attackDamageMods?.some(am => String(am.scope || "").toLowerCase() === "canister" && am.tradeoff));
const _hasExplosivesMastery = Boolean(_consCombatEff?.attackDamageMods?.some(am => String(am.scope || "").toLowerCase() === "explosive" && am.tradeoff));
const _hasPoisonerMastery = Boolean(_consCombatEff?.attackDamageMods?.some(am => String(am.scope || "").toLowerCase() === "poison" && am.tradeoff));
const _consScores = effectiveScores(profile, session);
const _canisterDcInt = 8 + (profile.proficiency || 2) + modifier(_consScores.Intelligence);
const _expStrMod = modifier(_consScores.Strength || 10);
const combatConsumables = equipped.filter(item => !item.stored && typeof consumableSpec === "function" && consumableSpec(itemRule(item.name, item))?.combat === "action");
for (const item of combatConsumables) {
const cRule = itemRule(item.name, item);
const spec = consumableSpec(cRule);
const isExplosive = Boolean(spec?.explosive ? spec.explosive.explosiveEligible : cRule?.category === "Explosive");
const isGrenade = Boolean(spec?.explosive && (spec.explosive.explosiveKind === "grenade" || spec.explosive.explosiveKind === "thermalDetonator"));
const itemHasExpBonus = Boolean((isExplosive && _hasExpBonus) || (isGrenade && _grenadeBonusUpg));
const expDealsDamage = Boolean(spec?.explosive ? spec.explosive.damage : true);
const isPoison = Boolean(spec?.poisonEligible);
const isCanister = Boolean(spec?.areaAmmo?.areaScope === "canister");
const isTraumaOrMedpac = Boolean(spec?.traumakit || (spec?.healing && spec?.hitDieHealing && spec?.creatureRestriction === "living"));
const itemHasMedBonus = Boolean(isTraumaOrMedpac && _medBonusUpg);
const usesInfo = typeof consumableUsesRemaining === "function" ? consumableUsesRemaining(item, spec) : null;
const areaNotProf = Boolean(spec?.areaAmmo?.proficiencyWeapon && itemRule(spec.areaAmmo.proficiencyWeapon) && !isWeaponProficient(profile, session, itemRule(spec.areaAmmo.proficiencyWeapon)));
const targetZone = ((isPoison && _hasPoisonReaction) || (isExplosive && _hasExpReaction))
? reaction
: (itemHasExpBonus || (isPoison && _hasPoisonBonus) || itemHasMedBonus) ? bonus : action;
const _expUpgSource = _hasExpReaction
? (_expReactUpg?.source?.name || "Explosives Style")
: ((isExplosive && _hasExpBonus) ? (_expBonusUpg?.source?.name || "") : (isGrenade && _grenadeBonusUpg ? (_grenadeBonusUpg.source?.name || "") : ""));
const _poisonUpgSource = _hasPoisonReaction ? (_poisonReactUpg?.source?.name || "Poisoner Style") : (_poisonBonusUpg?.source?.name || "");
const areaBaseDc = spec?.areaAmmo?.saveDC || 14;
const expP = spec?.explosive || null;
const expThrowFt = expP?.usesStrengthThrowRange ? Math.max(5, 30 + _expStrMod * 5) : 0;
const expBaseDc = expP?.saveDC || 14;
const expEffDc = (isExplosive && _hasExplosivesMastery) ? Math.max(expBaseDc, _canisterDcInt) : expBaseDc;
const subParts = [
usesInfo ? (usesInfo.current + "/" + usesInfo.max + " " + usesInfo.label) : "",
"×" + item.quantity + " carried",
expP ? (expThrowFt ? ("Throw " + expThrowFt + " ft") : (expP.armingNote ? "Arms next turn" : "")) : "",
expP?.area || "",
expP?.saveAbility ? ("DC " + expEffDc + " " + expP.saveAbility + (isExplosive && _hasExplosivesMastery && _canisterDcInt > expBaseDc ? " (Explosives Mastery)" : "")) : "",
expP ? (expP.damage || expP.onFailShort || "") : "",
...(spec?.traumakit && _traumakitEnhList.length ? _traumakitEnhList.map(enh => {
const tp = enh.params || {};
const srcN = enh.source?.name || "Traumakit";
if (tp.stabilizeRestoresAbility) {
const abM = Math.max(0, modifier(_consScores[tp.stabilizeRestoresAbility] || 10));
return "Stabilize → +" + abM + " HP (" + srcN + ")";
}
return "Stabilize → " + (tp.stabilizeRestoresHp || 1) + " HP · Tend " + (tp.tendDice || "1d6") + " + " + (tp.tendFlat || 4) + " + max HD (" + srcN + ")";
}) : []),
itemHasMedBonus ? ("Bonus action (" + (_medBonusUpg.source?.name || "Swift Surgery") + ")") : "",
spec?.substance ? ("High (" + spec.substance.highDuration + "): " + spec.substance.highSummary + " · End: DC " + spec.substance.lowSaveDC + " " + spec.substance.lowSaveAbility) : "",
spec?.areaAmmo?.damage ? ("DC " + (_hasCanisterMastery ? Math.max(areaBaseDc, _canisterDcInt) : areaBaseDc) + " " + (spec.areaAmmo.saveAbility || "Dexterity") + " · " + spec.areaAmmo.damage) : "",
areaNotProf ? ("Not proficient (" + spec.areaAmmo.proficiencyWeapon + "): damage disadv") : "",
(isExplosive && _hasExpReaction) ? ("Reaction on your turn" + (_expUpgSource ? " (" + _expUpgSource + ")" : "")) : itemHasExpBonus ? ("Bonus action" + (_expUpgSource ? " (" + _expUpgSource + ")" : "")) : "",
(isPoison && _hasPoisonReaction) ? ("Reaction on your turn" + (_poisonUpgSource ? " (" + _poisonUpgSource + ")" : "")) : (isPoison && _hasPoisonBonus) ? ("Bonus action" + (_poisonUpgSource ? " (" + _poisonUpgSource + ")" : "")) : "",
(isExplosive && _hasExplosiveMax1 && expDealsDamage) ? "Natural 1 save = max damage" : "",
(isPoison && _hasPoisonMax1) ? "Natural 1 save = max damage" : "",
(isCanister && _hasCanisterMax1) ? "Natural 1 save = max damage" : "",
(isCanister && _hasCanisterMastery && !spec?.areaAmmo?.damage) ? ("DC " + Math.max(14, _canisterDcInt) + " (Area Mastery)") : "",
(isCanister && _hasCanisterMastery) ? "Cover −1 step" : "",
(isCanister && _hasCanisterMastery) ? ("−" + (profile.proficiency || 2) + " DC for +" + (profile.proficiency || 2) + " dmg") : "",
(isExplosive && _hasExplosivesMastery && !expP) ? ("DC " + _canisterDcInt + " if higher (Explosives Mastery)") : "",
(isExplosive && _hasExplosivesMastery && expDealsDamage) ? ("−" + (profile.proficiency || 2) + " DC for +" + (profile.proficiency || 2) + " dmg") : "",
(isPoison && _hasPoisonerMastery) ? ("DC " + Math.max(14, _canisterDcInt) + " (Poisoner Mastery)") : "",
(isPoison && _hasPoisonerMastery) ? "+1 hit/ammo" : "",
(isPoison && _hasPoisonerMastery) ? ("−" + (profile.proficiency || 2) + " DC for +" + (2 * (profile.proficiency || 2)) + " dmg") : ""
].filter(Boolean).join(" · ");
actionEntry(targetZone, spec.verb + " " + item.name, subParts, {
use: event => openConsumableDialog(item.id, event.currentTarget),
disabled: targetZone === reaction ? !canReactNow : blocked,
details: () => _openItemInfoLazy(item.name, item)
});
}
}

function renderItemUseRuleActions(profile, session, ctx) {
const c0 = _resolveActionsRenderContext(profile, session, ctx);
if (!c0) return;
const { zones: { action, bonus, reaction, freeTarget }, equipped, blocked, canReactNow } = c0;
const surf = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null;
const zones = { action, bonus, reaction, free: freeTarget }, seen = new Set();
for (const item of equipped) {
if (!item || item.stored) continue;
const rule = itemRule(item.name, item), nm = normalizeName(item.name);
if (consumableSpec(rule) || !itemHasUseRule(rule, item) || seen.has(nm)) continue;
const effs = [...(rule?.effects || []), ...(item.effects || [])];
if (effs.some(e => e?.type === "actionGrant")) continue;
const rules = effs.filter(e => e?.type === "itemUseRule");
if (item.itemUseRule && typeof item.itemUseRule === "object") rules.push(item.itemUseRule);
const acts = rules.flatMap(r => r.activities || []).filter(a => a && zones[a.actionZone]);
if (!acts.length) continue;
seen.add(nm);
const a0 = acts[0], tz = zones[a0.actionZone] || action, q = Math.max(1, Number(item.quantity ?? item.qty ?? 1));
const sub = [q > 1 ? "×" + q : "", acts.length === 1 ? (a0.summary || a0.label) : (acts.length + " activities · " + acts.slice(0, 2).map(a => a.label).join(", "))].filter(Boolean).join(" · ");
actionEntry(tz, item.name, sub, {
use: ev => { const trig = ev.currentTarget; ensureItemUsageLoaded().then(() => { if (typeof openItemUsageModal === "function") openItemUsageModal(item.id || item, { trigger: trig, surfaceCtx: surf }); }); },
disabled: tz === reaction ? !canReactNow : blocked,
details: () => _openItemInfoLazy(item.name, item)
});
}
}

function renderManeuverActions(profile, session, ctx) {
const c0 = _resolveActionsRenderContext(profile, session, ctx);
if (!c0) return;
const { zones: { action, bonus, reaction, freeTarget }, spent, blocked, canReactNow, classLevels } = c0;
const _schLvl = classLevels.scholar;
const activeManeuvers = Array.isArray(session.maneuvers) ? session.maneuvers : (profile.maneuvers || []);
if (activeManeuvers.length) {
const sup = superiorityStats(profile, session);
const _actUpg = resolveResourceEffects(profile, session).actionUpgrades || [];
const _versatilePicks = generalManeuverOverrides(profile, session);
const _fullAb = { STR: "Strength", DEX: "Dexterity", CON: "Constitution", INT: "Intelligence", WIS: "Wisdom", CHA: "Charisma" };
const _routedManeuverKeys = _buildRoutedWeaponModalKeySet(profile, session);
const _routedModalReactionKeys = _buildRoutedSaveModalReactionKeySet(profile, session);
const _routedModalBonusKeys = _buildRoutedWeaponModalBonusKeySet(profile, session);
for (const resolved of resolveActiveManeuvers(activeManeuvers, sup, _actUpg, _versatilePicks)) {
const saveFull = _fullAb[resolved.save] || resolved.save || "";
const evalSummary = interpolateRuleTokens(resolved.summary, profile, session);
for (const slot of resolved.slots) {
const targetCol = slot === "reaction" ? reaction
: slot === "bonus" ? bonus
: (slot === "action" || slot === "replace-attack") ? action
: freeTarget;
if (targetCol === freeTarget && !_showRoutedRidersInFreeAction() && (_routedManeuverKeys.has(normalizeName(resolved.rule?.name || "")) || _routedManeuverKeys.has(normalizeName(resolved.displayName || "")))) continue;
if (targetCol === reaction && !_showRoutedModalReactions() && (_routedModalReactionKeys.has(normalizeName(resolved.rule?.name || "")) || _routedModalReactionKeys.has(normalizeName(resolved.displayName || "")))) continue;
if (targetCol === bonus && !_showRoutedModalBonusActions() && (_routedModalBonusKeys.has(normalizeName(resolved.rule?.name || "")) || _routedModalBonusKeys.has(normalizeName(resolved.displayName || "")))) continue;
const timingPrefix = slot === "replace-attack" ? "Replace 1 attack"
: slot === "out-of-combat" ? "1 minute"
: (resolved.slots.length > 1 && slot === "reaction") ? "Reaction (on your turn)"
: "";
const saveText = saveFull ? ("DC " + resolved.saveDC + " " + saveFull + " save") : "";
const baseNameForFree = resolved.rule?.name || resolved.displayName;
const hasKnowledgeUnbound = Boolean(_schLvl >= 20);
const masteryFreeLeft = Math.max(0, (sup.freeD4Max || 0) - (session.spent?.superiority_mastery_d4 !== undefined ? session.spent.superiority_mastery_d4 : (session.spent?.superiorityMasteryD4 || 0)));
const masteryPicks = Array.isArray(session.combatOptionChoices?.["Superiority Mastery: Free d4 Maneuver"])
? session.combatOptionChoices["Superiority Mastery: Free d4 Maneuver"]
: (Array.isArray(session.combatOptionChoices?.["Superiority Mastery"]) ? session.combatOptionChoices["Superiority Mastery"] : []);
const hasMasteryFreeD4 = Boolean(masteryFreeLeft > 0 && masteryPicks.some(p => normalizeName(p) === normalizeName(baseNameForFree)));
const splashFighterLeft = Math.max(0, (sup.splashFighterD4Max || 0) - (session.spent?.splash_fighter_superiority || 0));
const hasSplashFighterD4 = Boolean(splashFighterLeft > 0);
const hasAnyFreeD4 = hasKnowledgeUnbound || hasMasteryFreeD4 || hasSplashFighterD4;
const freeD4Source = hasKnowledgeUnbound ? "knowledgeUnbound" : (hasMasteryFreeD4 ? "superiorityMastery" : (hasSplashFighterD4 ? "splashFighter" : ""));
const freeD4Fallback = Boolean(hasAnyFreeD4 && sup.remaining <= 0);
const freeD4Label = freeD4Source === "superiorityMastery"
? ("Superiority Mastery (" + masteryFreeLeft + "/" + sup.freeD4Max + " free d4)")
: (freeD4Source === "splashFighter"
? ("Splashclass (" + splashFighterLeft + "/" + sup.splashFighterD4Max + " d4)")
: "Knowledge Unbound (free d4)");
const dieText = freeD4Fallback
? freeD4Label
: (sup.qty > 0
? (sup.remaining + "/" + sup.qty + " " + sup.size + (hasAnyFreeD4 ? (freeD4Source === "splashFighter" ? " or Splashclass d4" : " or free d4") : ""))
: (sup.splashFighterD4Max > 0 ? ("Splashclass (0/" + sup.splashFighterD4Max + " d4)") : "Maneuver"));
const manMeta = findActionGrantMeta(resolved.rule, slot === "reaction" ? "reaction" : slot);
const manCadence = formatCadenceLabel(manMeta.cadence, manMeta.rechargeMin);
const manReactKind = slot === "reaction" ? (manMeta.reactionKind || "standard") : manMeta.reactionKind;
const manTitle = appendReactionKindToTitle(resolved.displayName, manReactKind, false);
const rawSubText = [timingPrefix, resolved.upgradeTag, saveText, evalSummary, dieText].filter(Boolean).join(" · ");
const subText = appendCadenceIfMissing(rawSubText, manCadence);
const infoMeta = [
["Type", resolved.effectiveType],
["Timing", resolved.slots.map(s => s === "replace-attack" ? "Replace 1 attack" : s === "out-of-combat" ? "1 minute (out of combat)" : s === "action" ? "Action" : s === "bonus" ? "Bonus action" : s === "reaction" ? (formatReactionKindTiming(manReactKind) || "Reaction") : s === "special" || s === "free" ? "Free Action" : s).join(" / ")],
...(manCadence ? [["Cadence", manCadence]] : []),
...(saveFull ? [["Save DC", "DC " + resolved.saveDC + " " + saveFull]] : []),
...(resolved.rule?.prerequisite ? [["Prerequisite", resolved.rule.prerequisite]] : [])
];
actionEntry(targetCol, manTitle, subText, {
use: (sup.qty > 0 || sup.splashFighterD4Max > 0 || hasAnyFreeD4) ? event => {
const baseName = resolved.rule?.name || resolved.displayName;
const spec = SELF_STATE_MANEUVERS[normalizeName(baseName)];
const needsRoll = (spec && (
spec.kind === "rolledEffect"
|| spec.kind === "rolledEffectPlusMod"
|| spec.kind === "rolledHeal"
|| spec.kind === "rolledTempHP"
|| spec.kind === "rolledAnnounce"
)) || (normalizeName(baseName) === "call to arms" && normalizeName(resolved.displayName).includes("improved"));
if (needsRoll) {
openManeuverRollDialog(resolved.displayName, baseName, event.currentTarget, freeD4Fallback, resolved.summary, freeD4Source);
} else {
const freeArg = freeD4Fallback ? freeD4Source : false;
const prefix = freeArg === "superiorityMastery" ? "Used maneuver (Superiority Mastery d4) · "
: freeArg === "splashFighter" ? "Used maneuver (Splashclass d4) · "
: freeArg ? "Used maneuver (Knowledge Unbound d4) · " : "Used maneuver · ";
update(prefix + resolved.displayName, (next, prof) => {
applyManeuverState(next, prof, baseName, 1, true, freeArg);
});
}
} : null,
useLabel: freeD4Fallback ? (freeD4Source === "splashFighter" ? "Use d4" : "Free d4") : undefined,
resourceExhausted: !hasAnyFreeD4 && (sup.qty > 0 ? sup.remaining <= 0 : sup.splashFighterD4Max > 0),
bypassResources: _combatActionBypass(session, "maneuver", resolved.rule?.name || resolved.displayName, resolved.displayName, "resources"),
disabled: (() => {
const mBypassState = _combatActionBypass(session, "maneuver", resolved.rule?.name || resolved.displayName, resolved.displayName, "state");
const mBypassRes = _combatActionBypass(session, "maneuver", resolved.rule?.name || resolved.displayName, resolved.displayName, "resources");
return (!mBypassState && (blocked || (targetCol === reaction && !canReactNow))) || (!mBypassRes && !hasAnyFreeD4 && (sup.qty > 0 ? sup.remaining <= 0 : sup.splashFighterD4Max > 0));
})(),
details: resolved.rule ? () => {
if (typeof openRuleElement === "function") {
const extraFacts = manCadence ? [["Cadence", manCadence]] : [];
openRuleElement({ kind: "maneuver", name: resolved.rule.name }, {
profile,
session,
extraFacts,
...(resolved.displayName !== resolved.rule.name ? { title: resolved.displayName } : {}),
...(resolved.fullDescription && resolved.fullDescription !== resolved.rule.description ? { rulesText: resolved.fullDescription } : {})
});
} else {
showInfo(resolved.displayName, infoMeta, resolved.fullDescription);
}
} : null
});
}
}
}
}

function renderLightsaberFormActions(profile, session, ctx) {
const c0 = _resolveActionsRenderContext(profile, session, ctx);
if (!c0) return;
const { zones: { bonus, reaction }, blocked, canReactNow, hasEffect, interp } = c0;
const activeForms = Array.isArray(session.lightsaberForms) ? session.lightsaberForms : [];
for (const fName of activeForms) {
const rule = lightsaberFormRule(fName);
const canonName = rule?.name || fName;
const mech = rule?.mechanics || {};
const isInstantForm = rule?.durationSpec?.anchor === "instant";
const active = !isInstantForm && hasEffect(canonName);
const evalSummary = interp(mech.summary || "");
const summaryText = active
? ("Active · " + (evalSummary || "Lightsaber form"))
: (evalSummary ? "Adopt · " + evalSummary : "Bonus action · Adopt form");
if (!(isInstantForm && _hasBonusDelegatedWeaponAttackGrant(rule))) actionEntry(bonus, canonName, summaryText, {
use: isInstantForm
? () => update("Adopted " + canonName + (evalSummary ? " · " + evalSummary : ""), next => {
consumePlayerCombatSlotIfActive(next, profile, "bonus");
})
: () => update(active ? "Ended " + canonName : "Adopted " + canonName, next => {
const targetKey = normalizeName(canonName);
if (active) {
next.effects = next.effects.filter(e => normalizeName(lightsaberFormRule(e.name)?.name || e.name) !== targetKey);
} else {
consumePlayerCombatSlotIfActive(next, profile, "bonus");
next.effects.push(conditionEntry(canonName, 1, false, {
id: newID(),
note: evalSummary || "Lightsaber form",
persistent: false,
source: { kind: "lightsaberForm", name: canonName },
...(rule?.durationSpec ? { durationSpec: rule.durationSpec } : {}),
...(Array.isArray(rule?.turnTriggers) && rule.turnTriggers.length ? { turnTriggers: rule.turnTriggers } : {})
}));
}
}),
...(isInstantForm ? {} : { pressed: active }),
disabled: blocked,
details: () => {
const lfMeta = findActionGrantMeta(rule, "bonus");
const lfCadence = formatCadenceLabel(lfMeta.cadence, lfMeta.rechargeMin);
showInfo(canonName, [
["Timing", "Bonus action (adopt form)"],
...(lfCadence ? [["Cadence", lfCadence]] : []),
...(mech.duration ? [["Duration", mech.duration]] : []),
...(rule?.prerequisite ? [["Prerequisite", rule.prerequisite]] : [])
], rule?.description || "");
}
});
if (active && mech.activeReaction) {
const lfReactMeta = findActionGrantMeta(rule, "reaction");
const lfReactKind = lfReactMeta.reactionKind || (mech.specialReaction ? "special" : "standard");
const lfReactCadence = formatCadenceLabel(lfReactMeta.cadence, lfReactMeta.rechargeMin);
const lfReactTitle = appendReactionKindToTitle(rule?.name || fName, lfReactKind, true);
const lfReactTiming = (formatReactionKindTiming(lfReactKind) || "Reaction") + " (while form active)";
actionEntry(reaction, lfReactTitle, appendCadenceIfMissing(interp(mech.activeReaction), lfReactCadence), {
disabled: !canReactNow,
details: () => showInfo(rule?.name || fName, [
["Timing", lfReactTiming],
...(lfReactCadence ? [["Cadence", lfReactCadence]] : []),
...(mech.duration ? [["Duration", mech.duration]] : [])
], rule?.description || "")
});
}
}
}
function isCombatOptionActionEligible(optNorm, profile, session, armor) {
if (!profile || !session) return false;
const arm = armor || armorStats(profile, session);
if (optNorm === "defense style" || optNorm === "defense mastery") {
return Boolean(arm.armor && (arm.armor.armor === "Medium" || arm.armor.armor === "Heavy") && !arm.armorNonproficient);
}
if (optNorm === "equilibrium style") {
return Boolean(!equippedUnanchoredShield(session) && (!arm.armor || arm.armor.armor === "Light"));
}
if (optNorm === "secured style") {
return Boolean(!equippedUnanchoredShield(session) && hasEquippedFixedWeapon(session));
}
if (optNorm === "secured mastery") {
return Boolean(hasEquippedFixedWeapon(session));
}
if (optNorm === "dual wield mastery") return hasDualWieldMasteryEligible(profile, session);
if (optNorm === "duelist style" || optNorm === "duelist mastery") return hasDuelistMasteryEligible(profile, session);
if (optNorm === "versatile style") return hasVersatileStyleEligible(profile, session);
if (optNorm === "shield style") return Boolean(equippedUnanchoredShield(session));
if (optNorm === "shield mastery") return Boolean(equippedUnanchoredShield(session) && !arm.shieldNonproficient);
return true;
}

function renderCombatOptionActions(profile, session, ctx) {
const c0 = _resolveActionsRenderContext(profile, session, ctx);
if (!c0) return;
const { zones: { action, bonus, reaction, freeTarget }, blocked, canReactNow, armor, hasEffect, interp } = c0;
const styleEffectToggles = {
"blindfighting style": ["Blindfighting: Doubled", "Blindsight range doubled"],
"equilibrium style": ["Equilibrium Mark", interp("+{halfDexMod} AC & Dexterity saves vs marked target")],
"defense style": ["Defense Mark", interp("Reduce damage from marked target by {halfStrConMod} (min 1 reduction, floor 1 damage)")],
"secured style": ["Secured: Light Shield", "+1 AC (fixed weapon as light shield; cannot attack with it)"],
"dual wield mastery": ["Dual Wield AC", "+1 AC (forgo bonus Two-Weapon Fighting attack)"],
"sentinel mastery": ["Defensive Stance", interp("{prof} special opportunity attack reactions")],
"duelist mastery": ["Duelist Mastery (+prof AC)", interp("+{prof} AC vs 1 melee attack")],
"secured mastery": ["Secured Mastery (+prof AC)", interp("+{prof} AC vs 1 attack (forgo fixed attack)")],
"sharpshooter style": ["Sharpshooter Mark", "Marked visible target >30 ft; moving 5+ ft provokes ranged blaster opportunity attack"]
};
const _renderCombatOptionRow = (rule, fallbackName, typeLabel) => {
let kind = verifiedOptionTiming(rule);
if (!kind || kind === "passive") return;
const optName = rule?.name || fallbackName;
const reactionUpgrade = (kind === "bonus")
? (rule?.effects || []).find(e =>
e.type === "actionUpgrade" && e.newZone === "reaction" && e.targetAction
&& hasBonusAction(profile, session, e.targetAction, optName)
)
: null;
const reactionUpgraded = Boolean(reactionUpgrade);
if (reactionUpgraded) kind = "reaction";
const targetCol = kind === "reaction" ? reaction : kind === "bonus" ? bonus : kind === "action" ? action : freeTarget;
const optNorm = normalizeName(optName);
const toggle = styleEffectToggles[optNorm];
const pressed = toggle ? hasEffect(toggle[0]) : undefined;
const coKind = typeLabel === "Fighting Mastery" ? "fightingMastery" : "fightingStyle";
const coBypassState = _combatActionBypass(session, coKind, optName, optName, "state");
const coBypassRes = _combatActionBypass(session, coKind, optName, optName, "resources");
const toggleEligible = coBypassState || coBypassRes || isCombatOptionActionEligible(optNorm, profile, session, armor);
const chosenCast = session.combatOptionChoices?.[optName]?.[0] || "";
const choiceTag = chosenCast ? (chosenCast + " · ") : "";
const optMeta = findActionGrantMeta(rule, kind);
const optCadence = formatCadenceLabel(optMeta.cadence, optMeta.rechargeMin);
const optReactKind = kind === "reaction" ? ((reactionUpgraded ? reactionUpgrade.reactionKind : "") || optMeta.reactionKind || "standard") : "";
const optTitle = appendReactionKindToTitle(optName, optReactKind, false);
const baseSummary = reactionUpgraded && reactionUpgrade.summary ? reactionUpgrade.summary : (rule?.mechanics?.summary || typeLabel);
const evalSum = appendCadenceIfMissing(interp(baseSummary), optCadence);
const optEffectExtra = {
source: { kind: typeLabel === "Fighting Mastery" ? "fightingMastery" : "fightingStyle", name: optName },
...(rule?.durationSpec ? { durationSpec: rule.durationSpec } : {}),
...(Array.isArray(rule?.turnTriggers) && rule.turnTriggers.length ? { turnTriggers: rule.turnTriggers } : {})
};
const optTimingLabel = kind === "action" ? "Action"
: kind === "bonus" ? "Bonus action"
: kind === "reaction" ? (formatReactionKindTiming(optReactKind) || "Reaction")
: "Free Action";
const _routedOptKeys = _buildRoutedWeaponModalKeySet(profile, session);
const _routedOptModalReactionKeys = _buildRoutedSaveModalReactionKeySet(profile, session);
const _routedOptModalBonusKeys = _buildRoutedWeaponModalBonusKeySet(profile, session);
const suppressRoutedFreeOpt = Boolean(targetCol === freeTarget && !_showRoutedRidersInFreeAction() && _routedOptKeys.has(optNorm));
const suppressRoutedReactionOpt = Boolean(targetCol === reaction && !_showRoutedModalReactions() && _routedOptModalReactionKeys.has(optNorm));
const suppressRoutedBonusOpt = Boolean(targetCol === bonus && !_showRoutedModalBonusActions() && _routedOptModalBonusKeys.has(optNorm));
const suppressPrimaryDelegatedBonus = Boolean(kind === "bonus" && !toggle && _hasBonusDelegatedWeaponAttackGrant(rule));
const hasHideStdGrant = !toggle && Array.isArray(rule?.effects) && rule.effects.some(e => e && e.type === "actionGrant" && e.standardActionId === "hide");
const coExtras = [];
if (hasHideStdGrant && hasEffect("Hidden")) {
const hp = _agEl("span", "actionGroupActivePill", "Hidden");
coExtras.push(hp);
}
if (coBypassState || coBypassRes) {
const bp = _makeBypassIndicatorPill();
if (bp) coExtras.push(bp);
}
if (!suppressPrimaryDelegatedBonus && !suppressRoutedFreeOpt && !suppressRoutedReactionOpt && !suppressRoutedBonusOpt) actionEntry(targetCol, optTitle, (pressed ? "Active · " : "") + choiceTag + evalSum, {
use: toggle
? () => toggleNamedEffect(toggle[0], toggle[1], _pcZone(kind) ? { ...optEffectExtra, turnSlot: kind } : optEffectExtra)
: (hasHideStdGrant ? (ev => openHideAttemptDialog({
trigger: ev?.currentTarget || null,
profile,
session,
title: optName,
zoneLabel: optTimingLabel,
source: { kind: coKind, name: optName }
})) : null),
...(hasHideStdGrant ? { useLabel: "Hide" } : {}),
pressed,
...(coExtras.length ? { extras: coExtras } : {}),
disabled: toggle
? (kind === "reaction" ? ((!pressed && ((!coBypassState && !canReactNow) || !toggleEligible))) : ((!coBypassState && blocked) || (!pressed && !toggleEligible)))
: (kind === "reaction" ? ((!coBypassState && !canReactNow) || !toggleEligible) : (kind === "bonus" || kind === "action") ? ((!coBypassState && blocked) || !toggleEligible) : false),
details: () => {
const rk = typeLabel === "Fighting Mastery" ? "fightingMastery" : "fightingStyle";
if (resolveRuleElement({ kind: rk, name: optName })) {
openRuleElement({ kind: rk, name: optName }, { profile, session });
} else {
showInfo(optName, [
["Type", typeLabel],
["Timing", optTimingLabel],
...(optCadence ? [["Cadence", optCadence]] : [])
], rule?.description || "");
}
}
});
const sec = rule?.mechanics?.secondaryAction;
if (sec && sec.summary) {
const secCol = sec.zone === "reaction" ? reaction : sec.zone === "bonus" ? bonus : sec.zone === "action" ? action : freeTarget;
const secMeta = findActionGrantMeta(rule, sec.zone || "");
const secCadence = formatCadenceLabel(sec.cadence || secMeta.cadence, sec.rechargeMin !== undefined ? sec.rechargeMin : secMeta.rechargeMin);
const secReactKind = sec.zone === "reaction" ? (sec.reactionKind || secMeta.reactionKind || "standard") : "";
const secTitle = appendReactionKindToTitle(sec.name || optName, secReactKind, false);
const secTimingLabel = sec.zone === "reaction" ? (formatReactionKindTiming(secReactKind) || "Reaction") : (sec.zone === "bonus" ? "Bonus action" : "Special");
const suppressRoutedFreeSec = Boolean(secCol === freeTarget && !_showRoutedRidersInFreeAction() && (_routedOptKeys.has(normalizeName(sec.name || "")) || _routedOptKeys.has(optNorm)));
const suppressRoutedReactionSec = Boolean(secCol === reaction && !_showRoutedModalReactions() && (_routedOptModalReactionKeys.has(normalizeName(sec.name || "")) || _routedOptModalReactionKeys.has(optNorm)));
const suppressRoutedBonusSec = Boolean(secCol === bonus && !_showRoutedModalBonusActions() && (_routedOptModalBonusKeys.has(normalizeName(sec.name || "")) || _routedOptModalBonusKeys.has(optNorm)));
if (!suppressRoutedFreeSec && !suppressRoutedReactionSec && !suppressRoutedBonusSec) actionEntry(secCol, secTitle, appendCadenceIfMissing(interp(sec.summary), secCadence), {
disabled: secCol === reaction ? !canReactNow : false,
details: () => {
const rk = typeLabel === "Fighting Mastery" ? "fightingMastery" : "fightingStyle";
if (resolveRuleElement({ kind: rk, name: optName })) {
openRuleElement({ kind: rk, name: optName }, { profile, session });
} else {
showInfo(sec.name || optName, [
["Type", typeLabel],
["Timing", secTimingLabel],
...(secCadence ? [["Cadence", secCadence]] : [])
], rule?.description || "");
}
}
});
}
};
const ownedCO = ownedCombatOptions(profile, session);
const seenStyles = new Set();
for (const sName of (Array.isArray(session.fightingStyles) ? session.fightingStyles : [])) {
const r = fightingStyleRule(sName);
const key = normalizeName(r?.name || sName);
if (!key || seenStyles.has(key)) continue;
seenStyles.add(key);
_renderCombatOptionRow(r, sName, "Fighting Style");
}
for (const r of (ownedCO?.styles || [])) {
const key = normalizeName(r?.name);
if (!key || seenStyles.has(key)) continue;
seenStyles.add(key);
_renderCombatOptionRow(r, r.name, "Fighting Style");
}
const seenMasteries = new Set();
for (const mName of (Array.isArray(session.fightingMasteries) ? session.fightingMasteries : [])) {
const r = fightingMasteryRule(mName);
const key = normalizeName(r?.name || mName);
if (!key || seenMasteries.has(key)) continue;
seenMasteries.add(key);
_renderCombatOptionRow(r, mName, "Fighting Mastery");
}
for (const r of (ownedCO?.masteries || [])) {
const key = normalizeName(r?.name);
if (!key || seenMasteries.has(key)) continue;
seenMasteries.add(key);
_renderCombatOptionRow(r, r.name, "Fighting Mastery");
}
}

function renderSpeciesAndArchetypeActions(profile, session, ctx) {
const c0 = _resolveActionsRenderContext(profile, session, ctx);
if (!c0) return;
const { zones: { action, bonus, reaction, freeTarget }, spent, blocked, canReactNow, armor, hasEffect, interp } = c0;
const scoresNow = effectiveScores(profile, session);
const archRec = archetypeRecord(session.approach, profile.className);
const archMech = archRec?.mechanics || null;
if (archMech?.actions?.length) {
const aLvl = profile.level || 1;
const _archChoiceSpecs = typeof archetypeFeatureChoiceSpecs === "function" ? archetypeFeatureChoiceSpecs(archetypeRecord(session.approach || profile.approach, profile.className), aLvl) : [];
const _archSpecByNorm = new Map(_archChoiceSpecs.map(s => [normalizeName(s.featureName), s]));
const _gpFreeNormNames = new Set(
resolveGrantedPowers(profile, session).all.filter(g => g.freeCasts > 0).map(g => normalizeName(g.name))
);
for (const act of archMech.actions) {
if (act.minLevel && aLvl < act.minLevel) continue;
const _actNorm = normalizeName(act.name + " " + (act.summary || ""));
if ([..._gpFreeNormNames].some(pn => pn && _actNorm.includes(pn))) continue;
const _actSpec = _archSpecByNorm.get(normalizeName(act.name));
if (_actSpec) {
const _picked = session.archetypeFeatureChoices?.[_actSpec.featureName] || [];
if (!_picked.length) continue;
if (/\bor\b/i.test(act.summary || "") && _picked.some(p => (act.summary || "").toLowerCase().includes(String(p).toLowerCase()))) continue;
}
const poisonAg = (archRec.effects || []).find(e => e && e.type === "actionGrant" && e.poisonApply && normalizeName(e.name) === normalizeName(act.name));
const effTiming = poisonAg?.zone || act.timing;
const col = effTiming === "action" ? action : effTiming === "bonus" ? bonus : effTiming === "reaction" ? reaction : freeTarget;
const key = "archAct:" + normalizeName(act.name);
const usesMax = archetypeActionMaxUses(act, profile, session);
const left = usesMax ? Math.max(0, usesMax - (spent[key] || 0)) : null;
const usesPrefix = usesMax ? (left + "/" + usesMax + " (" + (act.resetOn === "short" ? "short rest" : "long rest") + ") · ") : "";
let summaryText = act.summary || "";
if (act.scales) {
for (const [k, v] of Object.entries(act.scales)) {
if (aLvl >= Number(k)) summaryText = v;
}
}
summaryText = interp(summaryText);
const chosenSub = session?.archetypeFeatureChoices?.[act.name];
if (Array.isArray(chosenSub) && chosenSub.length) {
summaryText = chosenSub.join(" · ");
}
const fullRule = stripRedundantArchetypeHeader(approachRule(profile, session, act.ruleHeading || act.name) || archRec.rules || summaryText, archRec.name);
const timingLbl = act.timing === "action" ? "Action" : act.timing === "bonus" ? "Bonus action" : act.timing === "reaction" ? "Reaction" : "Free Action";
let useFn = null;
let isPressed;
const archBypassState = _combatActionBypass(session, "archetypeFeature", act.name, archRec.name, "state");
const archBypassRes = _combatActionBypass(session, "archetypeFeature", act.name, archRec.name, "resources");
let isDisabled = !archBypassState && (act.timing === "reaction" ? !canReactNow : (act.timing === "free" ? false : blocked));
if (act.dialog === "spendHitDie") {
const hdLeft = session.hitDice || 0;
useFn = event => openSpendHitDieDialog(act.name + " (" + archRec.name + ")", timingLbl, event.currentTarget);
isDisabled = isDisabled || (!archBypassRes && hdLeft <= 0);
} else if (act.dialog) {
const formula = interp(act.dialogFormula || "");
useFn = event => openArchetypeRollDialog(act.name, timingLbl, act.dialog, formula, usesMax > 0 ? key : "", event.currentTarget);
isDisabled = isDisabled || (!archBypassRes && usesMax > 0 && left <= 0);
} else if (act.effect) {
const effOn = hasEffect(act.effect);
useFn = () => {
if (effOn) {
toggleNamedEffect(act.effect, archRec.name);
} else {
update("Activated " + act.name, (next, prof) => {
if (usesMax > 0) next.spent[key] = (next.spent[key] || 0) + 1;
if (!next.effects.some(e => normalizeName(e.name) === normalizeName(act.effect))) {
next.effects.push(conditionEntry(act.effect, 1, false, {id: newID(), note: archRec.name, persistent: false}));
}
_pcSpend(next, prof || profile, effTiming);
});
}
};
isPressed = effOn;
isDisabled = !effOn && (isDisabled || (!archBypassRes && usesMax > 0 && left <= 0));
} else if (poisonAg?.poisonApply && typeof openPoisonApplyDialog === "function") {
const archPoisonMissing = (!archBypassRes && poisonAg.poisonApply?.mode === "carriedPoison") ? missingPoisonItemReason(session) : "";
useFn = event => {
if (archPoisonMissing) return;
openPoisonApplyDialog(poisonAg.poisonApply, { ...poisonAg, source: { kind: "archetypeFeature", name: act.name, archetype: archRec.name } }, usesMax > 0 ? { id: key, value: left, max: usesMax } : null, event?.currentTarget || null, { actor: { profile, session } });
};
isDisabled = isDisabled || (!archBypassRes && usesMax > 0 && left <= 0) || Boolean(archPoisonMissing);
if (archPoisonMissing) act._disabledTitle = archPoisonMissing;
} else if (usesMax > 0) {
useFn = () => update("Used " + act.name, (next, prof) => { next.spent[key] = (next.spent[key] || 0) + 1; _pcSpend(next, prof || profile, effTiming); });
isDisabled = isDisabled || (!archBypassRes && left <= 0);
}
const archDisabledTitle = act._disabledTitle || "";
const archResourceExhausted = act.dialog === "spendHitDie"
? ((session.hitDice || 0) <= 0)
: Boolean(usesMax > 0 && left <= 0);
actionEntry(col, act.name, usesPrefix + summaryText + (archDisabledTitle ? (" · " + archDisabledTitle) : ""), {
use: useFn,
pressed: isPressed,
resourceExhausted: archResourceExhausted,
bypassResources: archBypassRes,
disabled: isDisabled,
disabledTitle: archDisabledTitle,
details: () => showInfo(act.name, [["Archetype", archRec.name], ["Timing", timingLbl]], fullRule)
});
}
}

const skipCustom = /^(frenzy|dewback's instinct|fyrnock's instinct|force.?empowered casting|force\s*affinity\b.*|ashla|bendu|bogan)$/i;
const promotedSet = new Set([
...(Array.isArray(session.maneuvers) ? session.maneuvers : (profile.maneuvers || [])),
...(Array.isArray(session.lightsaberForms) ? session.lightsaberForms : []),
...(Array.isArray(session.fightingStyles) ? session.fightingStyles : []),
...(Array.isArray(session.fightingMasteries) ? session.fightingMasteries : [])
].map(normalizeName));
const knownManeuverSet = promotedSet;
const activeArchRec = archetypeRecord(session.approach, profile.className);
const archFeatureSet = new Set([
...(activeArchRec?.features || []),
...((activeArchRec?.mechanics?.actions || []).map(a => a.name)),
...((activeArchRec?.mechanics?.actions || []).map(a => a.feature || ""))
].map(normalizeName).filter(Boolean));
for (const cf of profile.customFeatures || []) {
const key = normalizeName(cf.name);
if (skipCustom.test(key) || knownManeuverSet.has(key) || archFeatureSet.has(key) || (classOptionRule(cf.name))) continue;
const text = cf.content || "";
const isIdeal = /^ideal of /i.test(cf.name);
const kind = isIdeal ? "bonus" : classifyHomebrewFeatureTiming(text);
if (!kind) continue;
const targetCol = kind === "reaction" ? reaction : kind === "bonus" ? bonus : kind === "action" ? action : freeTarget;
const active = hasEffect(cf.name);
const labelText = isIdeal
? (active ? "Manifested (1 minute)" : "Manifest as a bonus action")
: (kind === "free" ? "Triggered / modifier" : kind === "reaction" ? "Reaction feature" : kind === "bonus" ? "Bonus action feature" : "Combat feature");
actionEntry(targetCol, cf.name, labelText, {
use: isIdeal ? () => toggleNamedEffect(cf.name, "1 minute", { turnSlot: "bonus" }) : null,
pressed: isIdeal ? active : undefined,
disabled: isIdeal ? blocked : false,
details: () => showInfo(cf.name, [["Source", "Character feature"]], text)
});
}
}

function renderClassLimitedUseActions(profile, session, ctx) {
const c0 = _resolveActionsRenderContext(profile, session, ctx);
if (!c0) return;
const { zones: { freeTarget }, c, traits, classLevels } = c0;
const _opLvl = classLevels.operative;
const _schLvl = classLevels.scholar;
const allyVigor = (session.effects || []).find(e => normalizeName(e.name) === "aura of vigor (guardian)");
const hasOwnVigor = (resolveResourceEffects(profile, session).actionGrants || []).some(g => normalizeName(g.name) === "aura of vigor");
if (allyVigor && !hasOwnVigor) {
const vMod = Math.max(1, allyVigor.value || 1);
actionEntry(freeTarget, "Aura of Vigor (Ally)", "Start of turn in Guardian Aura · Gain +" + vMod + " temporary HP", {
use: () => update("Aura of Vigor · +" + vMod + " temporary HP", next => {
if (typeof setSessionTempHp === "function") setSessionTempHp(next, vMod, { name: "Aura of Vigor", effectName: "Aura of Vigor", durationBound: false });
else if (vMod > (next.temp || 0)) { next.temp = vMod; next.tempSource = "Aura of Vigor"; }
}),
disabled: c.dead,
details: () => showInfo("Aura of Vigor", [["Source", "Guardian Aura"]], (classOptionRule("Aura of Vigor")?.description) || "When you start your turn within a friendly Guardian's Aura of Vigor, you gain temporary HP.")
});
}
if (traits.isOperative && _opLvl >= 3) {
const bf = characterResources(profile, session).find(r => r.id === "badFeeling");
actionEntry(freeTarget, "Bad Feeling", (bf?.value || 0) + "/1 (long rest) · Move up to your speed when rolling Initiative", {
triggerEvents: ["onRollInitiative"],
use: () => update("Used Bad Feeling", next => { next.spent.badFeeling = 1; }),
resourceExhausted: !(bf?.value > 0),
bypassResources: _combatActionBypass(session, "classFeature", "Bad Feeling", "Bad Feeling", "resources"),
disabled: !_combatActionBypass(session, "classFeature", "Bad Feeling", "Bad Feeling", "resources") && !(bf?.value > 0),
details: () => {
const facts = [["Timing", "When rolling Initiative"], ["Recharge", "Long rest"]];
if (openRuleElement({ kind: "classFeature", name: "Bad Feeling", className: "Operative" }, { extraFacts: facts, profile, session })) return;
showInfo("Bad Feeling", facts, classRule(profile, "Bad Feeling"));
}
});
}
if (traits.isOperative && _opLvl >= 20) {
const sol = characterResources(profile, session).find(r => r.id === "strokeOfLuck");
actionEntry(freeTarget, "Stroke of Luck", (sol?.value || 0) + "/1 (short rest) · Turn a missed attack into a hit or treat a failed check as a 20", {
use: () => update("Used Stroke of Luck", next => { next.spent.strokeOfLuck = 1; }),
resourceExhausted: !(sol?.value > 0),
bypassResources: _combatActionBypass(session, "classFeature", "Stroke of Luck", "Stroke of Luck", "resources"),
disabled: !_combatActionBypass(session, "classFeature", "Stroke of Luck", "Stroke of Luck", "resources") && !(sol?.value > 0),
details: () => {
const facts = [["Timing", "No action"], ["Recharge", "Short or long rest"]];
if (openRuleElement({ kind: "classFeature", name: "Stroke of Luck", className: "Operative" }, { extraFacts: facts, profile, session })) return;
showInfo("Stroke of Luck", facts, classRule(profile, "Stroke of Luck"));
}
});
}
if (traits.isScholar && _schLvl >= 14 && _showRoutedRidersInFreeAction()) {
const cc = characterResources(profile, session).find(r => r.id === "calmAndCollected");
const ccAb = scholarCriticalAnalysisAbility(profile, session);
const ccMod = modifier(effectiveScores(profile, session)[ccAb]);
actionEntry(freeTarget, "Calm and Collected", (cc?.value || 0) + "/" + (cc?.max || 5) + " (long rest) · Add " + signed(ccMod) + " (" + ccAb + ") to a saving throw against a seen effect", {
use: () => update("Used Calm and Collected (" + signed(ccMod) + " save)", next => {
const prevCc = next.spent.calm_and_collected !== undefined ? next.spent.calm_and_collected : (next.spent.calmAndCollected || 0);
next.spent.calmAndCollected = prevCc + 1;
next.spent.calm_and_collected = prevCc + 1;
}),
resourceExhausted: !(cc?.value > 0),
bypassResources: _combatActionBypass(session, "classFeature", "Calm and Collected", "Calm and Collected", "resources"),
disabled: !_combatActionBypass(session, "classFeature", "Calm and Collected", "Calm and Collected", "resources") && !(cc?.value > 0),
details: () => {
const facts = [["Timing", "No action (on saving throw)"], ["Bonus", signed(ccMod) + " (" + ccAb + ")"], ["Recharge", "Long rest"]];
if (openRuleElement({ kind: "classFeature", name: "Calm and Collected", className: "Scholar" }, { extraFacts: facts, profile, session })) return;
showInfo("Calm and Collected", facts, classRule(profile, "Calm and Collected"));
}
});
}
}
function renderFeatCombatActions(profile, session, ctx) {
const c0 = _resolveActionsRenderContext(profile, session, ctx);
if (!c0) return;
const { zones: { action, bonus, reaction, freeTarget }, spent, blocked, canReactNow, interp } = c0;
const seenFeatActions = new Set();
for (const ft of (session.feats || [])) {
const rec = featRule(ft.name);
const ca = rec?.combatAction;
if (!ca) continue;
if ((rec?.effects || []).filter(e => e.type === "resourcePool").length >= 2) continue;
const featKey = normalizeName(rec.name);
if (seenFeatActions.has(featKey)) continue;
seenFeatActions.add(featKey);
const col = ca.timing === "action" ? action : ca.timing === "bonus" ? bonus : ca.timing === "reaction" ? reaction : freeTarget;
const key = "featAct:" + normalizeName(rec.name);
const usesMax = ca.uses || 0;
const left = usesMax ? Math.max(0, usesMax - (spent[key] || 0)) : null;
const prefix = usesMax ? (left + "/" + usesMax + " (" + (ca.resetOn === "long" ? "long rest" : "short rest") + ") · ") : "";
let useFn = null;
const featBypassState = _combatActionBypass(session, "feat", rec.name, rec.name, "state");
const featBypassRes = _combatActionBypass(session, "feat", rec.name, rec.name, "resources");
let isDisabled = !featBypassState && (ca.timing === "reaction" ? !canReactNow : (ca.timing === "free" ? false : blocked));
if (ca.effect === "spendHitDieClear") {
const hdLeft = session.hitDice || 0;
const conds = ca.clearConditions || [];
useFn = () => update(rec.name + " · Spent 1 Hit Die (cleared " + conds.join("/") + ")", next => {
if (typeof spendAnyHitDie === "function") spendAnyHitDie(next, profile); else next.hitDice = Math.max(0, (next.hitDice || 0) - 1);
next.effects = next.effects.filter(e => !conds.includes(e.name));
});
isDisabled = (!featBypassState && blocked) || (!featBypassRes && hdLeft <= 0);
} else if (ca.effect === "dropTo1HP") {
useFn = () => update("Used " + rec.name + " (Drop to 1 HP)", next => {
if (usesMax) next.spent[key] = Math.min(usesMax, (next.spent[key] || 0) + 1);
if ((next.hp || 0) <= 0) next.hp = 1;
});
isDisabled = !featBypassRes && usesMax > 0 && left <= 0;
} else if (usesMax > 0) {
const conds = ca.clearConditions || [];
useFn = () => update("Used " + rec.name, next => {
next.spent[key] = Math.min(usesMax, (next.spent[key] || 0) + 1);
if (conds.length) next.effects = next.effects.filter(e => !conds.includes(e.name));
});
isDisabled = (!featBypassState && (ca.timing === "reaction" ? !canReactNow : (ca.timing === "free" ? false : blocked))) || (!featBypassRes && left <= 0);
}
const _caSum = interp(ca.summary).replace(/^(?:Action|Bonus action|Reaction)\s*·\s*/i, "");
const featResourceExhausted = ca.effect === "spendHitDieClear"
? ((session.hitDice || 0) <= 0)
: Boolean(usesMax > 0 && left <= 0);
actionEntry(col, rec.name + " (Feat)", prefix + _caSum, {
use: useFn,
resourceExhausted: featResourceExhausted,
bypassResources: featBypassRes,
disabled: isDisabled,
details: () => _openFeatInfoLazy(rec.name, ft)
});
}
}

function renderOffhandAndOpportunityActions(profile, session, ctx) {
const c0 = _resolveActionsRenderContext(profile, session, ctx);
if (!c0) return;
const { zones: { bonus, reaction }, blocked, canReactNow, c, armor, raging, traits, weapons, conjuredWeapons, trackFirstAttack, unarmed } = c0;
const allWeapons = [...weapons, ...(conjuredWeapons || []).map(cw => cw?.item).filter(Boolean)];

const blockingPhysicalShield = Boolean(armor.shield && !armor.shieldAnchored && shieldOccupiesHand(armor.shield));
const twfCandidates = allWeapons.filter(w => {
const st = weaponStats(profile, w, raging, session);
return st && !st.doubleProp && (st.light || (traits.twfIgnoreLight && !st.twoHanded));
});
const totalTwfCount = twfCandidates.reduce((n, w) => n + Math.max(1, (w.detached ? 2 : (w.quantity || 1))), 0);
const offhandWeapons = allWeapons.filter(w => {
const st = weaponStats(profile, w, raging, session);
if (!st) return false;
const cEffDwf = resolveCombatEffects(profile, session);
const effDwfIgnoreLight = Boolean(traits.dwfIgnoreLight || cEffDwf?.weaponRules?.some(wr => (wr.kind === "dwfIgnoreLight" || wr.params?.dwfIgnoreLight)));
if (st.doubleProp) {
return !blockingPhysicalShield && (st.useTwoHands || st.twoHanded) && (st.light || effDwfIgnoreLight);
}
return !blockingPhysicalShield && totalTwfCount >= 2 && (st.light || (traits.twfIgnoreLight && !st.twoHanded));
});
for (const item of offhandWeapons) {
const stats = weaponStats(profile, item, raging, session);
stats.armorPenalty = armor.nonproficient;
const isDouble = Boolean(stats.doubleProp);
const offStats = {...stats};
if (isDouble) {
if (stats.doubleProp.dice) {
const offType = (stats.doubleProp.type && !stats.weaponProperties.conversion) ? stats.doubleProp.type : stats.type;
const offDmgBreak = (stats.damageBreakdown || []).filter(t => !(t && t.dice && t.count > 0 && t.die > 0));
const extraDiceEntries = (stats.damageBreakdown || [])
.filter(t => t && t.dice && t.count > 0 && t.die > 0)
.map(t => ({
count: t.count,
die: t.die,
bonus: 0,
damageType: t.damageType || "",
isWeaponType: Boolean(t.isWeaponType),
doublesOnCrit: t.doublesOnCrit !== false,
label: t.label || "Feature",
...(t.source ? { source: t.source } : {})
}));
if (typeof applyHeadlineExtraDice === "function") {
const mergedOff = applyHeadlineExtraDice(stats.doubleProp.dice, stats.doubleProp.die, offType, extraDiceEntries, offDmgBreak);
offStats.baseDice = stats.doubleProp.dice;
offStats.dice = mergedOff.dice;
offStats.die = stats.doubleProp.die;
offStats.headlineExtraDice = mergedOff.headlineExtraDice;
offStats.damageBreakdown = offDmgBreak;
} else {
offStats.baseDice = stats.doubleProp.dice;
offStats.dice = stats.doubleProp.dice;
offStats.die = stats.doubleProp.die;
}
offStats.type = offType;
}
const cEffOff = resolveCombatEffects(profile, session);
const effDwfAddToHit = Boolean(traits.dwfAddAbilityModToHit || cEffOff?.attackDamageMods?.some(am => am.scope === "dwf" && am.addAbilityModToHit));
if (!effDwfAddToHit && (stats.abilityMod || 0) > 0) {
offStats.toHit = stats.toHit - stats.abilityMod;
offStats.toHitDisplay = formatToHitDisplay(offStats.toHit, offStats.attackBonusDice);
offStats.attackBreakdown = [...stats.attackBreakdown, { label: "Double-Weapon Fighting", value: -stats.abilityMod }];
}
} else if (!traits.twfAddAbilityMod && (stats.abilityMod || 0) > 0) {
offStats.bonus = stats.bonus - stats.abilityMod;
offStats.damageBreakdown = [...stats.damageBreakdown, { label: "Two-Weapon Fighting", value: -stats.abilityMod }];
}
const offhandMode = isDouble ? "dwf" : "twf";
const labelSuffix = isDouble ? " · double-weapon" : " · off-hand";
const styleNote = isDouble
? (traits.dwfAddAbilityModToHit ? " · Twin-Blade/Split Style" : " · no ability modifier to hit")
: (traits.twfAddAbilityMod ? " · Dual Wield/Split Style" : " · no ability modifier to damage");
const offEcon = typeof resolveActorTurnEconomy === "function"
? resolveActorTurnEconomy(profile, session, session.playerCombat?.active ? session.playerCombat.turnEconomy : null)
: null;
const offScopes = Array.isArray(offEcon?.offhandExtraAttackScopes) ? offEcon.offhandExtraAttackScopes : [];
const offScopeMatches = !offScopes.length || offScopes.includes(offhandMode);
const offMax = offScopeMatches ? Math.max(1, Number(offEcon?.offhandAttacksPerBonusAction) || 1) : 1;
const offInfo = resolveActionEconomyInfo(profile, session);
const offSources = (Array.isArray(offInfo?.offhandExtraAttackSources) ? offInfo.offhandExtraAttackSources : [])
.filter(s => s && (!Array.isArray(s.scopes) || !s.scopes.length || s.scopes.includes(offhandMode)))
.map(s => String(s.featureName || "").trim())
.filter(Boolean);
const offExtras = [];
if (offMax > 1) {
const badge = document.createElement("span");
badge.className = "actionReqPill";
badge.dataset.offhandAttacksBadge = String(offMax);
badge.dataset.offhandMode = offhandMode;
const rem = Number(offEcon?.bonusAttacksRemaining) || 0;
badge.textContent = (session.playerCombat?.active && offEcon?.bonusAttackActive)
? (rem + "/" + offMax + " attacks left")
: (offMax + " attacks");
offExtras.push(badge);
}
actionEntry(bonus, item.name + labelSuffix, _weaponToHitDisplay(offStats) + " to hit · " + damageNotation(offStats) + (offStats.hasManualOverride ? " *" : "") + styleNote, {
mode: attackMode(session, offStats, "offhand"),
offhandAttack: true,
offhandMode,
details: ev => item.conjured ? _openConjuredWeaponSource(item._conjuredRule, item.name, offStats, ev?.currentTarget, profile, session) : _openItemInfoLazy(item.name, item),
onTextClick: ev => showWeaponMathPopover(ev.currentTarget, item.name + labelSuffix, offStats, profile, session, item, { phase: "offhand", offhandAttacksMax: offMax, offhandExtraAttackSources: offSources }),
adjusted: Boolean(offStats.hasManualOverride),
extras: offExtras,
use: offMax > 1 || Boolean(session.playerCombat?.active) || trackFirstAttack || stats.weaponProperties.dire || stats.weaponProperties.piercing || stats.weaponProperties.reckless || stats.weaponProperties.conversion || (resolveWeaponAttackRiders(profile, session, { ...offStats, id: item.id, name: item.name, unarmed: Boolean(item.unarmed) }).all.length > 0)
? event => openWeaponAttack(event.currentTarget, profile, session, item, offStats, "offhand", trackFirstAttack) : null,
disabled: blocked
});
}

const opportunity = () => showInfo("Opportunity Attack", [["Timing", "1 Reaction"], ["System", "SW5e Player's Handbook Chapter 9"]], "You can make an opportunity attack when a hostile creature that you can see moves out of your reach. To make the opportunity attack, you use your reaction to make one melee attack against the provoking creature. The attack occurs right before the creature leaves your reach.\n\nYou can avoid provoking an opportunity attack by taking the **Disengage** action. You also don’t provoke an opportunity attack when you teleport or when someone or something moves you without using your movement, action, or reaction.");
const meleeWeapons = allWeapons.filter(w => weaponStats(profile, w, raging, session)?.melee);
if (!canReactNow) {
actionEntry(reaction, "Opportunity attack", c.shocked ? "Unavailable while Shocked" : "Unavailable while Incapacitated", {actionId: "opportunity-attack", details: opportunity});
} else if (!meleeWeapons.length) {
actionEntry(reaction, "Opportunity attack", "Unarmed strike · " + _weaponToHitDisplay(unarmed) + " to hit · " + damageNotation(unarmed) + (unarmed.hasManualOverride ? " *" : ""), {
actionId: "opportunity-attack",
details: opportunity,
mode: attackMode(session, unarmed, "reaction")
});
} else {
for (const item of meleeWeapons) {
const stats = weaponStats(profile, item, raging, session);
stats.armorPenalty = armor.nonproficient;
actionEntry(reaction, "Opportunity attack", item.name + " · " + _weaponToHitDisplay(stats) + " to hit · " + damageNotation(stats) + (stats.hasManualOverride ? " *" : ""), {
actionId: "opportunity-attack",
details: opportunity,
mode: attackMode(session, stats, "reaction"),
use: stats.weaponProperties.dire || stats.weaponProperties.piercing || stats.weaponProperties.conversion
? event => openWeaponAttack(event.currentTarget, profile, session, item, stats, "reaction", false) : null
});
}
}
}

function _hasBonusDelegatedWeaponAttackGrant(rule) {
return Array.isArray(rule?.effects) && rule.effects.some(
e => e && e.type === "actionGrant" && e.zone === "bonus" && e.delegateTo === "weaponAttack"
);
}

function resolveDelegatedBonusWeaponCandidates(profile, session, scope, ctx = null) {
if (!profile || !session) return [];
const normScope = normalizeDelegateWeaponScope(scope);
const c0 = ctx || _buildActionsRenderContext(profile, session, {});
const { armor, raging, weapons, conjuredWeapons, unarmed } = c0;
const makeUnarmedCandidate = () => ({
item: null,
name: "Unarmed strike",
stats: unarmed || unarmedWeaponStats(profile, raging, session),
isUnarmed: true,
usable: true
});
if (normScope === "unarmed") {
return [makeUnarmedCandidate()];
}
const allWeapons = [...(weapons || []), ...(conjuredWeapons || []).map(cw => cw?.item).filter(Boolean)];
const candidates = [];
for (const item of allWeapons) {
const stats = weaponStats(profile, item, raging, session);
if (!stats) continue;
stats.armorPenalty = armor?.nonproficient;
if (normScope === "melee" && !stats.melee) continue;
if (normScope === "ranged" && !stats.ranged) continue;
const usable = true;
candidates.push({
item,
name: item.name,
stats,
isUnarmed: false,
usable
});
}
if (!candidates.length && (normScope === "melee" || normScope === "any")) {
return [makeUnarmedCandidate()];
}
return candidates;
}

function renderDelegatedBonusWeaponRows(profile,session,spec,c0,renderedReg,delegatedWeaponCounts=null){
if(!profile||!session||!spec||!spec.targetNode)return;
if(
spec.resourceExhausted&&
!spec.pressed&&
!spec.ga?.bypassResources&&
getHideExhaustedResourceActions()
){
return;
}
const scope=normalizeDelegateWeaponScope(spec.ga.delegateWeaponScope);
const candidates=resolveDelegatedBonusWeaponCandidates(profile,session,scope,c0);
if(!candidates.length){
const emptySub =(scope==="ranged"?"No equipped ranged weapon":"No eligible equipped weapon")
+(spec.displaySub?(" · " + spec.displaySub):"");
const emptyRow=actionEntry(spec.targetNode,spec.title,emptySub,{
...spec.entryOpts,
use:null,
disabled:true
});
if(emptyRow&&emptyRow.dataset){
emptyRow.dataset.delegatedWeaponAttack="true";
emptyRow.dataset.delegatedGrantId=spec.ga.id||"";
emptyRow.dataset.delegatedWeaponScope=scope;
}
return;
}
const buildRowExtras =()=>{
const out =[];
if(spec.linkedRes){
const pill=_agEl("span","actionCostPill" +(spec.linkedRes.value<=0?" is-empty":""),spec.linkedRes.value + "/" + spec.linkedRes.max);
out.push(pill);
}
if(spec.hasPointCost){
const pill=_agEl("span","actionCostPill" +(spec.pointPoolRem < spec.agCostAmt?" is-empty":""));
const amtLabel=spec.hasVariablePointCost?(spec.agCostAmt + "–" + spec.agCostMaxAmt):String(spec.agCostAmt);
pill.textContent=amtLabel +(spec.agCostPool==="force"?" FP":spec.agCostPool==="tech"?" TP":" Focus");
out.push(pill);
}
if(spec.ga.usingFallbackCost&&spec.ga.fallbackCost){
const fbPill=_agEl("span","actionCostPill is-fallback" +(!spec.ga.fallbackAffordable?" is-empty":""),_formatFallbackCostBadge(spec.ga.fallbackCost));
out.push(fbPill);
}
if(spec.ga.restrictionBypassActive){
const bpPill=_makeBypassIndicatorPill();
if(bpPill)out.push(bpPill);
}
return out;
};
const isApplyTempHPCon=spec.ag?.effect==="applyTempHPCon";
const hasSpendableCost=Boolean((spec.linkedRes&&spec.linkedRes.id)||spec.hasPointCost||isApplyTempHPCon);
const commitGrantCost=hasSpendableCost
?(next,prof)=>{
if(spec.linkedRes&&spec.linkedRes.id){
_spendPrimaryOrFallbackActionCost(prof||profile,next,spec.ga,spec.linkedRes,spec.ga.secondaryRes||null,spec.ag,spec.ga.source?.name||"",spec.title);
}
if(spec.hasPointCost&&spec.agCostAmt > 0){
if(spec.agCostPool==="force")spendForcePoints(next,spec.agCostAmt);
else if(spec.agCostPool==="tech")spendTechPoints(next,spec.agCostAmt);
else if(spec.agCostPool==="focus")next.spent.focus =(next.spent.focus||0)+ spec.agCostAmt;
}
if(isApplyTempHPCon){
const amt=Math.max(1,modifier(effectiveScores(prof||profile,next).Constitution));
if(typeof setSessionTempHp==="function")setSessionTempHp(next,amt,{name:spec.title,effectName:spec.ag?.when?.state==="raging"?"Rage":spec.title,...(spec.ag?.damage?.tempHPDurationBound?{durationBound:true}:{})});
else if(amt >(next.temp||0)){next.temp=amt;next.tempSource=spec.title;}
}
}
:null;
for(const cand of candidates){
const{item,name:wName,stats,isUnarmed,usable}= cand;
const props=stats.weaponProperties||{};
const options=weaponAttackOptions(stats);
const fireOnly=Boolean(props.restriction);
const noAtk=Boolean(stats.noAttackRoll);
const wepKey=isUnarmed?"unarmed":(item.id||item.name);
const wepBypassState=hasElementRestrictionBypass(session,"weapon",wepKey,wName,"state");
const wepBypassRes=hasElementRestrictionBypass(session,"weapon",wepKey,wName,"resources");
const effectiveUsable=usable||wepBypassState||wepBypassRes;
const unusableReason=!effectiveUsable
?((item&&weaponUnusableReason(session,item,profile))||"Requires a free hand")
:"";
const mathSummary =(fireOnly
?(options.map(o=>o.label +(o.saveDC!=null?" DC " + o.saveDC:"")).join(" / ")||"No compatible firing mode")
:noAtk
?((stats.noAttackRollLabel||"No attack roll")+ " · " + damageNotation(stats))
:(_weaponToHitDisplay(stats)+ " to hit · " + damageNotation(stats)))
+(stats.hasManualOverride?" *":"");
const rollMode =(fireOnly||noAtk||!effectiveUsable)?null:attackMode(session,stats,"bonus",profile);
const wepRuleForIcon =(!isUnarmed)?itemRule(item.name,item):null;
const wepClsForIcon=String(wepRuleForIcon?.proficiencyClassification||wepRuleForIcon?.classification||item?.classification||"").toLowerCase();
const wepLeadingIcon=isUnarmed?null:(wepClsForIcon.includes("lightweapon")?"lightsaber":(wepClsForIcon.includes("blaster")?"blaster":null));
const isHeld1HRow = !effectiveUsable && item && !isUnarmed && isWeaponHoldingOneHand(item, profile, session);
const rowDisabled = Boolean(spec.disabled || (!effectiveUsable && !isHeld1HRow) || !options.length);
const rowDisabledTitle = (!effectiveUsable && !isHeld1HRow) ? unusableReason : (spec.disabledTitle || "");
const delegatedUnusablePill=!effectiveUsable?(()=>{
const pill=_agEl("span","actionReqPill is-weapon-unusable",unusableReason);
return pill;
})():null;
const weaponDetails=isUnarmed
?()=>showInfo("Unarmed strike",[["Attack",_weaponToHitDisplay(stats)],["Damage",damageNotation(stats)]],"Instead of using a weapon to make a melee weapon attack, you can use an unarmed strike. On a hit, an unarmed strike deals kinetic damage equal to 1 + your Strength modifier (or your Martial Arts or species natural weapon die if higher). You are proficient with your unarmed strikes.",{ruleKind:"weapon",ruleKey:"unarmed"})
:(ev=>item.conjured?_openConjuredWeaponSource(item._conjuredRule,item.name,stats,ev?.currentTarget,profile,session):_openItemInfoLazy(item.name,item));
const openAttack=ev=>{
const triggerEl=ev?.currentTarget||null;
const launch =()=>openWeaponAttack(
triggerEl,
profile,
session,
item||{name:"Unarmed strike",unarmed:true},
stats,
"bonus",
Boolean(c0?.trackFirstAttack),
{sourceLabel:spec.title,onCommit:commitGrantCost}
);
if(spec.ga.usingFallbackCost&&spec.ga.fallbackCost){
_openFallbackCostConfirmDialog(spec.ga,spec.title,triggerEl,launch);
}else{
launch();
}
};
const disambiguateTitle=Boolean(delegatedWeaponCounts&&(delegatedWeaponCounts.get(normalizeName(wName))||0)> 1&&spec.title);
const rowTitle=disambiguateTitle?(wName + " — " + spec.title):wName;
const row=actionEntry(spec.targetNode,rowTitle,mathSummary,{
actionId:(spec.ga.id||"delegated")+ ":" + normalizeName(wName),
canonicalName:wName,
skipBaseKey:true,
registry:renderedReg,
leadingIcon:wepLeadingIcon,
mode:rollMode,
details:weaponDetails,
onTextClick:ev=>showWeaponMathPopover(ev.currentTarget,wName,stats,profile,session,item,{
grantedBy:{
label:spec.title,
source:spec.ga.source||null,
condition:spec.displaySub
}
}),
adjusted:Boolean(stats.hasManualOverride),
weaponUnusable:!effectiveUsable,
extras:delegatedUnusablePill?[delegatedUnusablePill,...(buildRowExtras()||[])]:buildRowExtras(),
use:openAttack,
useLabel:(spec.ga.usingFallbackCost&&spec.ga.fallbackCost)
?_formatFallbackCostButtonLabel(spec.ga.fallbackCost,"Use")
:"Use",
resourceExhausted:spec.resourceExhausted,
bypassResources:Boolean(spec.ga.bypassResources),
disabled:rowDisabled,
disabledTitle:rowDisabledTitle
});
if(row){
if(row.classList&&typeof row.classList.add==="function"){
row.classList.add("is-delegated-weapon-attack");
}else{
row.className =(row.className?row.className + " ":"")+ "is-delegated-weapon-attack";
}
if(row.dataset){
row.dataset.delegatedWeaponAttack="true";
row.dataset.delegatedGrantId=spec.ga.id||"";
row.dataset.delegatedWeaponScope=scope;
}
const leftHost=typeof row.querySelector==="function"?row.querySelector(".swActionLeft"):null;
if(leftHost){
const subMeta=_agEl("div","swActionSubMeta muted");
let linkEl=null;
if(spec.ga.source){
linkEl=createRuleLink(spec.title,spec.ga.source,{profile,session});
}else{
linkEl = _agBtn("ruleLink", spec.title, typeof spec.details === "function" ? spec.details : null);
}
subMeta.appendChild(linkEl);
if(spec.displaySub){
subMeta.appendChild(document.createTextNode(" · " + spec.displaySub));
}
leftHost.appendChild(subMeta);
}
}
}
}

function renderUnifiedEffectActions(profile, session, ctx) {
const c0 = _resolveActionsRenderContext(profile, session, ctx);
if (!c0) return;
const { zones: { action, bonus, reaction, freeTarget }, blocked, canReactNow, armor, raging, traits, casting, weapons, hasEffect, interp } = c0;
{
const _baseActKey = s => normalizeName(String(s || "").replace(/\s*·.*$/g, "").replace(/\s*\[[^\]]*\]/g, "").replace(/\s*\([^)]*\)/g, ""));
const _cleanGrantTitle = (rawTitle, srcName) => {
let t = String(rawTitle || srcName || "Action").trim();
if (srcName) {
const esc = srcName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
t = t.replace(new RegExp("\\s*\\(" + esc + "\\)\\s*$", "i"), "").trim();
}
return t || srcName || "Action";
};
const CURATED_ACTION_SUMMARIES = {
"spend speed point": (eff) => {
const lv = Math.max(1, Number(eff?.castLevel) || 1);
return `+5 ft speed · climb = walk · fall resist · ignore difficult terrain · +10/+3 ft jump · +${lv}d4 melee charge (20 ft)`;
},
"force shield": () => "On hit: +{forceModMin1} AC until start of next turn",
"uncanny insight": () => "30 ft humanoid · Insight vs Deception → advantage on attacks & checks until end of next turn",
"sharpshooter mark (>30 ft)": () => "Mark target >30 ft · Ranged opportunity attack if it moves ≥ 5 ft before your next turn",
"rapid reconstruction": () => "Spend 1 Hit Die to regain HP",
"historical advice": () => "On Help check: DC 15 Lore to add {profSigned} to ally's check",
"search": () => "Take the Search action",
"fervor strike": () => "On crit or 0 HP kill: 1 bonus weapon attack",
"commander's strike": () => "Forgo 1 attack + 1 sup. die: ally uses reaction to attack (+die damage)",
"multitasker": () => "Second reaction each round · Reaction to apply Critical Analysis to an ally's save",
"sharpshooter style (regrip)": () => "Regrip 2H weapon with free hand (no object interaction)",
"cunning action": () => "Dash, Disengage, or Hide",
"uncanny dodge": () => "Halve damage from an attack by a visible attacker",
"bad feeling": () => "On Initiative: move up to speed before turn order is set",
"sage advice": () => "1 minute · Up to {caMod} allies within 30 ft add their proficiency bonus to 1 proficient skill or tool check (1 hour)",
"transfer hex": () => "90 ft · Curse a new target after cursed foe drops to 0 HP",
"animate weapon": eff => `Move 20 ft · Melee force attack {forceAttack} (${1 + Math.floor((Math.max(2, Number(eff?.castLevel) || 2) - 2) / 2)}d8{forceModTerm})`, 
"move kinetite": (eff) => {
const lv = Math.max(2, Number(eff?.castLevel) || 2);
return `Move 30 ft · Ram target: DEX save or ${lv}d6 kinetic (half on save)`;
},
"probe mind": (eff) => {
const lv = Math.max(2, Number(eff?.castLevel) || 2);
const dice = Math.max(1, lv - 1);
return `30 ft · Read thoughts or probe deeper (WIS save or ${dice}d6 psychic)`;
},
"call lightning": (eff) => {
const lv = Math.max(3, Number(eff?.castLevel) || 3);
return `120 ft (5-ft rad) · DEX save or ${lv}d10 lightning (+1d10 in storm, half on save)`;
},
"knight speed extra action": () => "Extra action: 1 weapon attack, Dash, Disengage, Hide, or Use an Object",
"master speed extra action": () => "Extra action: 1 weapon attack, Dash, Disengage, Hide, or Use an Object",
"grasping vine lash": () => "30 ft from vine · DEX save or pulled 20 ft toward vine",
"kinetite lightning bolt": (eff) => {
const lv = Math.max(5, Number(eff?.castLevel) || 5);
return `60 ft from sphere · Ranged force attack {forceAttack} (${lv - 1}d6 lightning; advantage if inside)`;
},
"move greater kinetite": (eff) => {
const lv = Math.max(5, Number(eff?.castLevel) || 5);
return `Move 30 ft · Ram target: DEX save or ${lv}d8 kinetic (half on save)`;
},
"improved phasewalk": () => "Teleport up to 60 ft to an unoccupied space you can see",
"greater translocate": () => "Teleport up to 60 ft to an unoccupied space you can see",
"command animated objects": (eff) => {
const lv = Math.max(5, Number(eff?.castLevel) || 5);
const cnt = 10 + (lv - 5) * 2;
return `100 ft · Direct up to ${cnt} animated objects (fly 30 ft)`;
},
"siphon life sustain": (eff) => {
const lv = Math.max(5, Number(eff?.castLevel) || 5);
return `60 ft · Auto-deal ${lv - 1}d8 necrotic & heal half damage dealt`;
},
"scourge gaze": () => "60 ft · CON save or Asleep (unconscious), Panicked, or Sickened",
"hurl jet of flame": () => "30 ft (ends power) · Ranged tech attack {techAttack}: 1d8 fire (scales at L5/11/17)",
"ionic bond sustain": () => "30 ft · Auto-deal 1d8 ion damage to tethered target",
"capacity boost attack": (eff) => {
const lv = Math.max(1, Number(eff?.castLevel) || 1);
return (lv >= 5 ? "2 attacks" : "1 attack") + " with empowered blaster · Free reload once per turn";
},
"move kolto dispenser": (eff) => {
const lv = Math.max(2, Number(eff?.castLevel) || 2);
return `Move 30 ft · 5-ft station heals ${lv - 1}d6 HP per charge`;
},
"overheat pulse": (eff) => {
const lv = Math.max(2, Number(eff?.castLevel) || 2);
return `Deal ${lv}d8 fire damage to creature touching metal · Constitution saving throw or drop / disadvantage`;
},
"combat tech": () => "After casting a tech power as an action: 1 weapon attack",
"battle readiness": () => "After Dodge, Disengage, or casting a force power as an action: 1 weapon attack",
"cleansing touch": () => "Touch (1 Channel the Force) · End one force power on yourself or a willing creature"

};
const _cleanGrantSummary = (rawSummary, cleanTitle, linkedEff = null, fallbackSrc = null) => {
const effPower = linkedEff?.name ? powerRule(linkedEff.name) : ((fallbackSrc?.kind === "power" || fallbackSrc?.kind === "activePower") && fallbackSrc?.name ? powerRule(fallbackSrc.name) : null);
const effOpts = (effPower || linkedEff?.choice)
? { ...(effPower ? { power: effPower, alignment: effPower.alignment || "" } : {}), ...(linkedEff?.choice ? { choice: linkedEff.choice } : {}) }
: null;
const curated = CURATED_ACTION_SUMMARIES[normalizeName(cleanTitle)];
if (curated && effOpts) return interp(curated(linkedEff), effOpts);
if (curated) return interp(curated(linkedEff));
let s = interp(String(rawSummary || "").trim(), effOpts);
if (!s) return "";
s = s.replace(/^(?:as a |using a )?(?:bonus action|action|reaction|no action|free action|special)\s*[:\-—·]?\s*/i, "");
s = s.replace(/\.$/, "").trim();
return s ? s[0].toUpperCase() + s.slice(1) : "";
};
const _lookupRuleDetails = (srcName, srcKind, title, fullText, extraFacts = [], srcObj = null) => () => {
const addMeta = Array.isArray(extraFacts) ? extraFacts.filter(f => Array.isArray(f) && f[0] && f[1]) : [];
const cleanTitle = String(title || "").replace(/\s*\((?:Special Reaction|Reaction|Legendary Action|Lair Action)\)\s*$/i, "");
if (typeof resolveRuleElement === "function") {
if (normalizeName(srcKind) === "class" && cleanTitle && srcName && normalizeName(cleanTitle) !== normalizeName(srcName)) {
const cfRef = { kind: "classFeature", name: cleanTitle, className: srcName };
if (resolveRuleElement(cfRef, profile, session)) {
return openRuleElement(cfRef, { extraFacts: addMeta, profile, session });
}
}
const parentSrc = srcObj || (srcName ? { kind: srcKind || "", name: srcName } : null);
const parentResolved = parentSrc ? resolveRuleElement(parentSrc, profile, session) : null;
if (parentResolved && normalizeName(cleanTitle) !== normalizeName(parentResolved.name)) {
const chain = [{ label: parentResolved.name, source: { ...parentSrc, kind: parentResolved.kind, name: parentResolved.name } }, ...(parentResolved.provenanceChain || [])];
const facts = [
...addMeta,
["Granted by", renderSourceLinks(chain, { separator: " › ", className: "ruleLinkChain", push: true, profile, session })]
];
const body = [fullText, parentResolved.rulesText].filter(Boolean).join("\n\n");
return showInfo(title, facts, body, { navKey: "action:" + normalizeName(title) });
}
if (parentResolved) {
return openRuleElement({ ...parentSrc, kind: parentResolved.kind, name: parentResolved.name }, { extraFacts: addMeta, profile, session });
}
const byTitle = resolveRuleElement({ kind: srcKind || "", name: cleanTitle }, profile, session);
if (byTitle) {
return openRuleElement({ kind: byTitle.kind, name: byTitle.name }, { extraFacts: addMeta, profile, session });
}
}
return showInfo(title, [["Source", srcName || "Feature"], ...addMeta], fullText || "No additional rule text.");
};

const renderedReg = c0.renderedActions || _createRenderedActionRegistry();
const renderedIds = renderedReg.ids;
const renderedNames = renderedReg.keys;
const renderedBaseNames = renderedReg.baseKeys;
const passiveAccountedFor = /^(martial arts|force.?empowered self|force.?empowered casting|sentinel ideals|scout routine|guardian aura|academic superiority|combat superiority|unarmored defense|unarmored movement|extra attack|savage attacks|fighting style|fighting mastery|lightsaber form|formfighting mastery|exotic weapon training|weapon expert|weapon focused|weapon supremacist|focus|superiority|forcecasting|techcasting|customized armor|elemental adept|elemental master|elemental paragon|chimeric adaptation|form basics|anchor \/ recover shield|interlock shields|toggle lambent shield light|spiked shield)$/i;
const zoneMap = [
["attacks", freeTarget],
["combat.action", action],
["combat.bonus", bonus],
["combat.reaction", reaction],
["combat.special", freeTarget]
];
const _interpWeaponGroupTokens = (rawText, srcKind, srcName) => {
if (srcKind !== "weaponFocus" && srcKind !== "weaponSupremacy") return rawText;
const wRec = srcKind === "weaponSupremacy"
? (weaponSupremacyRule(srcName, { allowBare: true }))
: (weaponFocusRule(srcName, { allowBare: true }));
if (!wRec?.group) return rawText;
const grpWeapons = weapons.map(w => weaponStats(profile, w, raging, session)).filter(st => st && st.proficient && normalizeName(st.wepGroup) === normalizeName(wRec.group));
const best = grpWeapons.length ? grpWeapons.reduce((a, b) => (b.toHit > a.toHit ? b : a), grpWeapons[0]) : null;
const dcText = best ? ("DC " + (8 + (best.toHit || 0)) + " (" + best.name + ")") : "DC 8 + weapon attack bonus";
const modText = best ? (Math.max(0, best.abilityMod || 0) + " (" + (best.ability || "Strength") + " modifier)") : "governing ability modifier";
const reloadNum = best ? (Number(String(best.reload || "").match(/\d+/)?.[0]) || 0) : 0;
const halfReloadText = reloadNum > 0
? (Math.max(2, Math.floor(reloadNum / 2)) + " ammo (half reload)")
: "half reload ammo (minimum 2)";
return String(rawText || "")
.replaceAll("{weaponAttackDC}", dcText)
.replaceAll("{weaponAbilityMod}", modText)
.replaceAll("{weaponHalfReload}", halfReloadText);
};
const animSuppressedEffects = c0.animSuppressedEffects || new Set(resolveAnimatedWeaponAttacks(profile, session).filter(c => c && !c.isGenericFallback).map(c => normalizeName(c.effectName)));
const _allEffectsForRollFloor = collectCharacterEffects(profile, session);
const _activeCombatTraitsForNotes = resolveDefenseEffects(profile, session).combatTraits || [];
const _hasActiveExtraAttackTrait = _activeCombatTraitsForNotes.some(ct => ct.kind === "extraAttack" && Number.isFinite(ct.value) && ct.value > 1);
const _noDisadvAnalyzedTraitSources = new Set(
_activeCombatTraitsForNotes
.filter(ct => ct.kind === "noDisadvVsAnalyzedTarget")
.map(ct => normalizeName(ct.source || ct.sourceObj?.name || ""))
.filter(Boolean)
);
const _pendingGrantedActions = resolveGrantedActions(profile, session);
const _showRoutedFreeRiders = _showRoutedRidersInFreeAction();
const _showRoutedModalReacts = _showRoutedModalReactions();
const _showRoutedModalBonus = _showRoutedModalBonusActions();
const _interactiveGrantTitleKeys = new Set();
for (const ga of _pendingGrantedActions) {
if (!ga) continue;
if (ga.routedToWeaponModal) {
if (ga.canonicalKey) _interactiveGrantTitleKeys.add(ga.canonicalKey);
if (ga.name) _interactiveGrantTitleKeys.add(normalizeName(ga.name));
continue;
}
if (ga.routedReactionToSaveModal && !_showRoutedModalReacts) {
if (ga.canonicalKey) _interactiveGrantTitleKeys.add(ga.canonicalKey);
if (ga.name) _interactiveGrantTitleKeys.add(normalizeName(ga.name));
continue;
}
if (ga.routedBonusToWeaponModal && !_showRoutedModalBonus) {
if (ga.canonicalKey) _interactiveGrantTitleKeys.add(ga.canonicalKey);
if (ga.name) _interactiveGrantTitleKeys.add(normalizeName(ga.name));
continue;
}
if (ga.routedToCastDialog || ga.routedToSaveModal) {
if (!_showRoutedFreeRiders) {
if (ga.canonicalKey) _interactiveGrantTitleKeys.add(ga.canonicalKey);
if (ga.name) _interactiveGrantTitleKeys.add(normalizeName(ga.name));
}
continue;
}
const isDelBonus = Boolean(ga.zone === "bonus" && ga.delegateTo === "weaponAttack");
if (!isDelBonus && (ga.source?.kind === "fightingStyle" || ga.source?.kind === "fightingMastery" || ga.source?.kind === "lightsaberForm")) continue;
if (ga.source?.kind === "maneuver") continue;
if (ga.canonicalKey) _interactiveGrantTitleKeys.add(ga.canonicalKey);
}
for (const [surf, targetNode] of zoneMap) {
if (!targetNode) continue;
for (const cn of resolveContextualNotes(profile, session, surf)) {
if (targetNode === freeTarget && !_showRoutedFreeRiders && (cn.handledBy === "weaponModal" || cn.handledBy === "castDialog" || cn.handledBy === "saveModal" || cn.handledBy === "objectInteraction")) continue;
if (_interactiveGrantTitleKeys.has(normalizeName(cn.title))) continue;
if (animSuppressedEffects.has(normalizeName(cn.title))) continue;
if (isStandalonePassiveRollFloorNote(cn, _allEffectsForRollFloor)) continue;
if (surf === "attacks") {
if (_hasActiveExtraAttackTrait && /(?:^|\()extra attack(?:\)|$)/i.test(String(cn.title || "").trim())) continue;
if (_noDisadvAnalyzedTraitSources.size && (_noDisadvAnalyzedTraitSources.has(normalizeName(cn.source)) || _noDisadvAnalyzedTraitSources.has(normalizeName(cn.title)))) continue;
}
const key = normalizeName(cn.title);
const bkey = _baseActKey(cn.title);
const hasDistinctSubtitle = Boolean(/\([^)]+\)\s*$/.test(cn.title || "") && bkey && key !== bkey && normalizeName(cn.source || "") === bkey);
if (passiveAccountedFor.test(key) || (!hasDistinctSubtitle && bkey && passiveAccountedFor.test(bkey))) continue;
if (renderedNames.has(key) || (!hasDistinctSubtitle && bkey && renderedBaseNames.has(bkey))) continue;
renderedNames.add(key);
if (bkey && !hasDistinctSubtitle) renderedBaseNames.add(bkey);
const title = _cleanGrantTitle(cn.title, cn.source);
const cnChoice = session.combatOptionChoices?.[cn.source]?.[0] || "chosen-type";
const cnText = _interpWeaponGroupTokens(String(cn.rawText || cn.text || "").replaceAll("{choice}", cnChoice), cn.sourceKind, cn.source);
const cnCadence = formatCadenceLabel(cn.cadence, cn.rechargeMin);
const cnDur = typeof formatDurationSpec === "function" ? formatDurationSpec(cn.durationSpec) : "";
const cnPower = ((cn.sourceKind === "power" || cn.sourceKind === "activePower") && cn.source) ? powerRule(cn.source) : null;
const cnOpts = cnPower ? { power: cnPower, alignment: cnPower.alignment || "" } : null;
const sub = appendCadenceIfMissing(_cleanGrantSummary(interp(cnText, cnOpts), title, null), cnCadence);
const cnMeta = [
...(targetNode === reaction ? [["Timing", "Reaction"]] : []),
...(cnCadence ? [["Cadence", cnCadence]] : []),
...(cnDur ? [["Duration", cnDur]] : [])
];
const _cnTrigs = Array.isArray(cn.triggerEvents) && cn.triggerEvents.length ? cn.triggerEvents : (cn.triggerEvent ? (Array.isArray(cn.triggerEvent) ? cn.triggerEvent : [cn.triggerEvent]) : []);
const entry = actionEntry(targetNode, title, sub, {
disabled: targetNode === reaction ? !canReactNow : false,
triggerEvents: _cnTrigs.length ? _cnTrigs : undefined,
requiresNotSurprised: Boolean(cn.requiresNotSurprised),
firstTurnOnly: Boolean(cn.firstTurnOnly || (_cnTrigs.length > 0 && _cnTrigs.every(ev => ev === "onFirstTurn"))),
firstRoundOnly: Boolean(cn.firstRoundOnly),
reactionPoolId: String(cn.reactionPoolId || "").trim() || undefined,
cadence: String(cn.cadence || "").trim() || undefined,
outOfCombatOnly: Boolean(cn.outOfCombatOnly),
details: _lookupRuleDetails(cn.source, cn.sourceKind || "", title, cnText, cnMeta)
});
}
}
if (typeof resolveGrantedActions === "function") {
const agZone = { action, bonus, reaction, free: freeTarget, special: freeTarget };
const preGrantBaseNames = new Set(renderedBaseNames);
const renderedBaseNameSources = new Map();
const _archDepIdx = typeof buildPlayViewArchetypeDeployableIndex === "function" ? buildPlayViewArchetypeDeployableIndex(profile, session) : null;
const _archDepSurfCtx = typeof capturePlaySurfaceContext === "function" ? capturePlaySurfaceContext() : null;
if (!_archDepIdx && !globalThis._archDepLoading && (resolveCombatEffects(profile, session)?.deployableObjects || []).some(r => { const s = r?.source?.kind || r?.sourceKind; return s !== "equipment" && s !== "power"; })) { globalThis._archDepLoading = 1; ensureDeployablesLoaded().then(() => { globalThis._archDepLoading = 0; render(); }, () => { globalThis._archDepLoading = 0; }); }
const grantedActions = resolveGrantedActions(profile, session);
const hasActiveCunningContainer = grantedActions.some(g =>
Array.isArray(g.standardActionIds) && g.standardActionIds.length >= 2 &&
(g.actionGroup?.id === "cunning_action" || g.grant?.cunningActionContainer)
);
const eligibleGrants = [];
for (const ga of grantedActions) {
if (hasActiveCunningContainer && ga.cunningActionOption && !(Array.isArray(ga.standardActionIds) && ga.standardActionIds.length >= 2)) {
_registerRenderedAction(renderedReg, ga.title || ga.name, { canonicalName: ga.name });
continue;
}
if ((ga.routedToCastDialog || ga.routedToWeaponModal || ga.routedToSaveModal) && !_showRoutedFreeRiders) continue;
if (ga.routedReactionToSaveModal && !_showRoutedModalReacts) continue;
if (ga.routedBonusToWeaponModal && !_showRoutedModalBonus) continue;
const gaNorm = normalizeName(ga.name);
if (!ga.grant?.toggleEffect?.name && (animSuppressedEffects.has(gaNorm) || animSuppressedEffects.has(normalizeName(ga.grant?.when?.activeEffect)))) continue;
const ag = ga.grant;
const srcName = ga.source?.name || "";
const key = ga.canonicalKey;
const bkey = ga.baseKey;
const wsUpgrade = ga.upgradedBy || null;
const effectiveZone = ga.zone;
const targetNode = agZone[effectiveZone] || freeTarget;
const srcNorm = ga.sourceKey;
const hasOwnDistinctRes = Boolean(ga.cost?.resourceId && !renderedNames.has(key));
const hasDistinctZone = Boolean(!renderedNames.has(key) && ag.effect === "spendHitDie");
const isConsumableHandled = Boolean(ga.source?.kind === "equipment" && typeof consumableSpec === "function" && consumableSpec(itemRule(srcName))?.combat === "action");
const isGroupedMember = Boolean(ga.actionGroup?.id || ga.exclusiveGroup);
const isDelegatedBonusWep = Boolean(effectiveZone === "bonus" && ga.delegateTo === "weaponAttack");
const skipHandledCombatOption = !isDelegatedBonusWep && (
ga.source?.kind === "fightingStyle" || ga.source?.kind === "fightingMastery" ||
ga.source?.kind === "lightsaberForm"
);
if (
!targetNode || !key || isConsumableHandled ||
skipHandledCombatOption || ga.source?.kind === "maneuver" ||
passiveAccountedFor.test(key) || (bkey && passiveAccountedFor.test(bkey)) ||
renderedIds.has(ga.id) ||
(!isGroupedMember && (
renderedNames.has(key) ||
(!hasOwnDistinctRes && !hasDistinctZone && !(key && bkey && key !== bkey && !preGrantBaseNames.has(bkey) && srcNorm && renderedBaseNameSources.get(bkey) === srcNorm) && bkey && renderedBaseNames.has(bkey)) ||
(!hasOwnDistinctRes && srcNorm && ga.source?.kind === "feat" && renderedNames.has(srcNorm))
))
) continue;
renderedIds.add(ga.id);
renderedNames.add(key);
if (bkey) { renderedBaseNames.add(bkey); if (srcNorm && !renderedBaseNameSources.has(bkey)) renderedBaseNameSources.set(bkey, srcNorm); }
eligibleGrants.push(ga);
}

const _buildGrantSpec = ga => {
const ag = ga.grant;
const srcName = ga.source?.name || "";
const wsUpgrade = ga.upgradedBy || null;
const effectiveZone = ga.zone;
const targetNode = agZone[effectiveZone] || freeTarget;

const linkedRes = ga.linkedRes || null;
const linkedEff = ga.linkedEff || null;
const secondaryRes = ga.secondaryRes || null;
const agCadence = formatCadenceLabel(ga.cost?.cadence, ga.cost?.rechargeMin);
const agReactKind = ga.reactionKind || (effectiveZone === "reaction" ? "standard" : "");
const title = ga.title;
const agSelfAndAlliesAura = ga.targetScope === "selfAndAllies"
? interp(ag.toggleEffect?.auraRadius || ga.auraRadius || ag.auraRadius || "")
: "";
const agSrc = globalThis._mergeAgSource ? _mergeAgSource(ga.source, ag) : ga.source;
const agEffectMeta = {
...(agSrc ? { source: agSrc } : {}),
fromActionGrant: true,
...(ga.targetScope === "selfAndAllies" ? { targetScope: "selfAndAllies" } : {}),
...(agSelfAndAlliesAura ? { auraRadius: agSelfAndAlliesAura } : {}),
...(ag.durationSpec ? { durationSpec: ag.durationSpec } : {}),
...(ag.turnTriggers?.length ? { turnTriggers: ag.turnTriggers } : {})
};
let rawSub = String(ga.summary || "");
let wsUpgradeFact = null;
if (ga.source?.kind === "weaponFocus" || ga.source?.kind === "weaponSupremacy") {
if (wsUpgrade) {
rawSub = "Bonus action (" + (wsUpgrade.source?.name || "Weapon Supremacy") + "): " + (wsUpgrade.summary || ag?.summary || rawSub);
if (wsUpgrade.source) {
const upRes = resolveRuleElement(wsUpgrade.source, profile, session);
const upChain = upRes
? [{ label: upRes.name, source: { ...wsUpgrade.source, kind: upRes.kind, name: upRes.name } }, ...(upRes.provenanceChain || [])]
: [{ label: wsUpgrade.source.name, source: wsUpgrade.source }];
wsUpgradeFact = ["Upgraded by", renderSourceLinks(upChain, { separator: " › ", className: "ruleLinkChain", push: true, profile, session })];
}
} else if (ag?.summary) {
rawSub = String(ag.summary);
}
rawSub = _interpWeaponGroupTokens(rawSub, ga.source.kind, srcName);
}
const sub = _cleanGrantSummary(rawSub, title, linkedEff, ga.source);
const agCostPool = ga.cost?.pointPool || "";
const agCostAmt = agCostPool ? (ga.cost.amount || 0) : 0;
const agCostMaxAmt = agCostPool ? (ga.cost.maxAmount || agCostAmt) : 0;
const hasPointCost = Boolean(agCostPool && agCostAmt > 0);
const hasVariablePointCost = Boolean(ga.cost?.variable);
const pointPoolRem = ga.pointPoolRem || 0;
const extras = [];
if (linkedRes) {
const pill = _agEl("span", "actionCostPill" + (linkedRes.value <= 0 ? " is-empty" : ""), linkedRes.value + "/" + linkedRes.max);
extras.push(pill);
}
if (hasPointCost) {
const pill = _agEl("span", "actionCostPill" + (pointPoolRem < agCostAmt ? " is-empty" : ""));
const amtLabel = hasVariablePointCost ? (agCostAmt + "–" + agCostMaxAmt) : String(agCostAmt);
pill.textContent = amtLabel + (agCostPool === "force" ? " FP" : agCostPool === "tech" ? " TP" : " Focus");
extras.push(pill);
}
const canSpend = Boolean(linkedRes && linkedRes.id);
const isSpendHitDieClear = ag.effect === "spendHitDieClear";
const isSpendHitDie = ag.effect === "spendHitDie";
const isApplyTempHP = ag.effect === "applyTempHP";
const isApplyTempHPCon = ag.effect === "applyTempHPCon";
const isRegainForce = ag.effect === "regainForce";
const isRollHeal = ag.effect === "rollHeal";
const isRollTempExhaust = ag.effect === "rollTempHPAndReduceExhaustion";
const isMultiStdAction = Array.isArray(ga.standardActionIds) && ga.standardActionIds.length >= 2;
const isSingleHideAction = !isMultiStdAction && ga.standardActionId === "hide" && !ag.toggleEffect?.name && !ag.toggleMode;
const clearConds = Array.isArray(ag.clearConditions) ? ag.clearConditions : [];
const isFreeClearConds = ag.effect === "clearConditions" && !canSpend && clearConds.length > 0;
const isPickNonProfSave = ag.effect === "pickNonProfSave";
const activePickSaveEff = isPickNonProfSave ? (session.effects || []).find(e => normalizeName(e.name) === normalizeName(title)) : null;
const isSurgeActive = Boolean(linkedEff?.perTurnCharges && linkedEff.surgeActive);
const subWithState = appendCadenceIfMissing(
activePickSaveEff?.choice
? ("Active · +" + Math.max(1, Math.floor((profile.proficiency || 2) / 2)) + " to " + activePickSaveEff.choice + " saves")
: (isSurgeActive ? ("Active · " + sub) : sub),
agCadence
);
let useHandler = null;
if (isSpendHitDie) {
const timingLbl = effectiveZone === "reaction" ? "Reaction" : (effectiveZone === "action" ? "Action" : "Bonus action");
useHandler = event => openSpendHitDieDialog(title, timingLbl, event?.currentTarget || null);
} else if (isSpendHitDieClear) {
useHandler = () => update(title + " · Spent 1 Hit Die" + (clearConds.length ? " (cleared " + clearConds.join("/") + ")" : ""), next => {
if (typeof spendAnyHitDie === "function") spendAnyHitDie(next, profile); else next.hitDice = Math.max(0, (next.hitDice || 0) - 1);
if (clearConds.length) next.effects = next.effects.filter(e => !clearConds.includes(e.name));
});
} else if (isApplyTempHP) {
const scTmp = effectiveScores(profile, session);
const amt = ag.amountFormula === "levelPlusCha"
? Math.max(1, (profile.level || 1) + modifier(scTmp.Charisma))
: ag.amountFormula === "halfLevelPlusWisChaMod"
? (() => {
const sentLvlTmp = classLevelOf(profile, "Sentinel");
const baseLvlTmp = sentLvlTmp > 0 ? sentLvlTmp : (profile.level || 1);
return Math.max(1, Math.floor(baseLvlTmp / 2) + Math.max(modifier(scTmp.Wisdom), modifier(scTmp.Charisma)));
})()
: ag.amountFormula === "wisChaMod"
? Math.max(1, modifier(scTmp.Wisdom), modifier(scTmp.Charisma))
: Math.max(1, Number(ag.amount) || 1);
useHandler = () => update(title + " (+" + amt + " temporary HP)", next => {
if (canSpend) next.spent[linkedRes.id] = (next.spent[linkedRes.id] || 0) + 1;
const agEffName = ag.toggleEffect?.name || (ag.when?.state === "raging" ? "Rage" : title);
const agDur = Boolean(ag.damage?.tempHPDurationBound || ag.toggleEffect?.tempHPDurationBound);
if (typeof setSessionTempHp === "function") setSessionTempHp(next, amt, { name: title, effectName: agEffName, ...(agDur ? { durationBound: true } : {}) });
else if (amt > (next.temp || 0)) { next.temp = amt; next.tempSource = title; }
});
} else if (isRegainForce) {
const scFp = effectiveScores(profile, session);
const fpAmt = ag.amountFormula === "halfForceMod"
? Math.max(1, Math.floor(Math.max(modifier(scFp.Wisdom), modifier(scFp.Charisma)) / 2))
: Math.max(1, Number(ag.amount) || 1);
useHandler = () => update(title + " (+" + fpAmt + " Force points)", next => {
if (canSpend) next.spent[linkedRes.id] = (next.spent[linkedRes.id] || 0) + 1;
if (secondaryRes) next.spent[secondaryRes.id] = (next.spent[secondaryRes.id] || 0) + 1;
next.forceUsed = Math.max(0, (next.forceUsed || 0) - fpAmt);
});
} else if (isRollHeal) {
const qSc = effectiveScores(profile, session);
const dieSides = ag.dieToken === "maDie" ? (traits.martialArtsDie || 4) : (Number(ag.dieSides) || 4);
const qMod = ag.modAbility === "wisCha" ? Math.max(modifier(qSc.Wisdom), modifier(qSc.Charisma)) : 0;
const qAbLabel = ag.modAbility === "wisCha" ? (modifier(qSc.Wisdom) >= modifier(qSc.Charisma) ? "Wisdom" : "Charisma") : "";
const minHeal = Number.isFinite(ag.minHeal) ? ag.minHeal : 1;
const costTag = hasPointCost ? (agCostAmt + " " + (agCostPool === "force" ? "Force" : agCostPool === "tech" ? "Tech" : "Focus")) : "";
useHandler = event => {
const {dialog, form, body, note, confirm} = createModalFrame(title, event?.currentTarget || null);
confirm.textContent = costTag ? ("Heal & Spend " + costTag) : "Heal";
note((costTag ? ("Spend " + costTag + " points to roll ") : "Roll ") + "1d" + dieSides + (qAbLabel ? (" and add your " + qAbLabel + " modifier (" + signed(qMod) + ", minimum " + minHeal + " HP total)") : "") + ".");
const qMaxHP = hitPointMaximum(profile, session);
const dieField = createDieRollField(body, {
diceCount: 1,
dieSides,
modifier: qMod,
modifierLabel: qAbLabel,
unit: "HP",
label: (ag.dieToken === "maDie" ? "Martial Arts die" : "Healing die") + " (1d" + dieSides + ")",
impactPreview: (raw, total) => {
if (!Number.isFinite(raw)) return "Current HP " + session.hp + "/" + qMaxHP + (costTag ? (" · Costs " + costTag) : "");
const clamped = Math.max(minHeal, total);
return "HP " + session.hp + " → " + Math.min(qMaxHP, session.hp + clamped) + " / " + qMaxHP + (costTag ? (" · Costs " + costTag) : "");
},
onChange: (raw, total) => {
confirm.textContent = Number.isFinite(raw) ? ("Heal +" + Math.max(minHeal, total) + " HP" + (costTag ? (" (" + costTag + ")") : "")) : (costTag ? ("Heal & Spend " + costTag) : "Heal");
}
});
form.addEventListener("submit", e => {
e.preventDefault();
const rawTotal = dieField.getTotal();
if (!Number.isFinite(rawTotal)) return;
const heal = Math.max(minHeal, rawTotal);
dialog.close();
update(title + " · +" + heal + " HP" + (costTag ? (" (" + costTag + ")") : ""), (next, prof) => {
if (canSpend) next.spent[linkedRes.id] = (next.spent[linkedRes.id] || 0) + 1;
if (hasPointCost) {
if (agCostPool === "force") spendForcePoints(next, agCostAmt);
else if (agCostPool === "tech") spendTechPoints(next, agCostAmt);
else if (agCostPool === "focus") next.spent.focus = (next.spent.focus || 0) + agCostAmt;
}
recoverHP(next, heal, hitPointMaximum(prof, next));
});
});
dialog.showModal();
dieField.input.focus();
};
} else if (isRollTempExhaust) {
const dieSides = Number(ag.dieSides) || 10;
const clsMod = ag.modClassLevel ? ((classLevelOf(profile, ag.modClassLevel)) || profile.level || 1) : (profile.level || 1);
const modLbl = ag.modClassLevel ? (ag.modClassLevel + " level") : "Level";
useHandler = event => {
const {dialog, form, body, note, confirm} = createModalFrame(title, event?.currentTarget || null);
confirm.textContent = "Apply " + title;
note("Reduce Exhaustion by 1, roll 1d" + dieSides + ", and add your " + modLbl.toLowerCase() + " (+" + clsMod + ") for temporary HP.");
const dieField = createDieRollField(body, {
diceCount: 1,
dieSides,
modifier: clsMod,
modifierLabel: modLbl,
unit: "temporary HP",
label: title + " die (1d" + dieSides + ")",
impactPreview: (raw, total) => total ? ("Temporary HP → " + Math.max(session.temp || 0, total) + " · Exhaustion −1") : ("Current temporary HP: " + (session.temp || 0)),
onChange: (raw, total) => { confirm.textContent = total ? ("Apply +" + total + " temporary HP") : ("Apply " + title); }
});
form.addEventListener("submit", e => {
e.preventDefault();
const tempGain = dieField.getTotal();
if (!Number.isFinite(tempGain)) return;
dialog.close();
update(title + " · −1 Exhaustion & +" + tempGain + " temporary HP", next => {
if (canSpend) next.spent[linkedRes.id] = (next.spent[linkedRes.id] || 0) + 1;
const exhStep = 1 + (exhaustionReductionBonus(profile, next));
next.exhaustion = Math.max(0, (next.exhaustion || 0) - exhStep);
if (typeof setSessionTempHp === "function") setSessionTempHp(next, tempGain, { name: title, effectName: ag.when?.state === "raging" ? "Rage" : title, ...(ag.damage?.tempHPDurationBound ? { durationBound: true } : {}) });
else if (tempGain > (next.temp || 0)) { next.temp = tempGain; next.tempSource = title; }
});
});
dialog.showModal();
dieField.input.focus();
};
} else if (isPickNonProfSave) {
useHandler = event => {
const {dialog, form, note, confirm} = createModalFrame(title, event?.currentTarget || null);
const auraRad = interp(ag.auraRadius || "{routineRadius}");
confirm.textContent = "Set Routine";
note(interp("Choose a non-proficient saving throw (+{halfProf}) and whether to apply it to yourself or allies within " + auraRad + " until the start of your next turn."));
let chosenAb = activePickSaveEff?.choice || abilities.find(ab => !traits.savingThrows.has(ab)) || "Wisdom";
let chosenTarget = activePickSaveEff?.targetScope || "self";
const targetRow = appendText(form, "div", "");
targetRow.className = "row wrap";
const targetBtns = [
["self", "Self"],
["allies", "Allies (" + auraRad + ")"]
].map(([val, lbl]) => {
const b = appendText(targetRow, "button", lbl);
b.type = "button";
b.className = "swPropChip";
b.setAttribute("aria-pressed", String(val === chosenTarget));
b.addEventListener("click", () => {
chosenTarget = val;
targetBtns.forEach(([v, el]) => el.setAttribute("aria-pressed", String(v === chosenTarget)));
});
return [val, b];
});
const pills = appendText(form, "div", "");
pills.className = "row wrap";
for (const ab of abilities) {
const p = appendText(pills, "button", ab);
p.type = "button";
p.className = "swPropChip";
p.setAttribute("aria-pressed", String(ab === chosenAb));
p.addEventListener("click", () => {
chosenAb = ab;
for (const b of pills.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.textContent === ab));
});
}
const footer = form.querySelector("footer");
form.insertBefore(targetRow, footer);
form.insertBefore(pills, footer);
if (activePickSaveEff) {
const endBtn = appendText(footer, "button", "End Routine");
endBtn.type = "button";
endBtn.className = "danger";
endBtn.addEventListener("click", () => {
dialog.close();
update("Ended " + title, next => {
next.effects = next.effects.filter(e => normalizeName(e.name) !== normalizeName(title));
_clearRemovedDurationBoundTempHp(next, title);
});
});
}
form.addEventListener("submit", e => {
e.preventDefault();
dialog.close();
const targetLabel = chosenTarget === "allies" ? ("Allies (" + auraRad + ")") : "Self";
update(title + " · " + targetLabel + " · " + chosenAb + " saves", next => {
next.effects = next.effects.filter(e => normalizeName(e.name) !== normalizeName(title));
next.effects.push(conditionEntry(title, 1, false, {
id: newID(),
choice: chosenAb,
targetScope: chosenTarget,
auraRadius: auraRad,
note: interp("+{halfProf} to " + chosenAb + " saves"),
persistent: false,
...agEffectMeta
}));
});
});
dialog.showModal();
};
} else if (hasPointCost && !canSpend && !ag.toggleEffect?.name) {
const poolLabel = agCostPool === "force" ? "Force" : (agCostPool === "tech" ? "Tech" : "Focus");
const spendPoolOnly = (amt) => {
const dicePart = ag.cost?.dicePerPoint ? (() => {
const dm = String(ag.cost.dicePerPoint).match(/^(\d+)d(\d+)$/i);
return dm ? (" (" + (Number(dm[1]) * amt) + "d" + dm[2] + ")") : "";
})() : "";
update(title + " (" + amt + " " + poolLabel + (amt === 1 ? " point" : " points") + dicePart + ")", next => {
if (agCostPool === "force") spendForcePoints(next, amt);
else if (agCostPool === "tech") spendTechPoints(next, amt);
else if (agCostPool === "focus") next.spent.focus = (next.spent.focus || 0) + amt;
});
};
const livePointPoolRem = () => {
const _act = typeof resolvePlaySurfaceActor === "function" ? resolvePlaySurfaceActor(profile, session) : null;
const pLive = _act ? _act.profile : profile;
const sLive = _act ? _act.session : session;
if (agCostPool === "force") return castingStats(pLive, sLive).forceTotalRemaining || 0;
if (agCostPool === "tech") return castingStats(pLive, sLive).techTotalRemaining || 0;
if (agCostPool === "focus") return focusStats(pLive, sLive).focusRemaining || 0;
return pointPoolRem;
};
if (hasVariablePointCost) {
useHandler = event => {
const curPoolRem = livePointPoolRem();
const surfaceCtx = typeof capturePlaySurfaceContext === "function" ? capturePlaySurfaceContext() : null;
const {dialog, body, note, confirm} = createModalFrame(title, event?.currentTarget || null);
if (typeof bindDialogPlaySurfaceContext === "function") bindDialogPlaySurfaceContext(dialog, surfaceCtx);
confirm.hidden = true;
note("Choose how many " + poolLabel + " points to spend (" + curPoolRem + " " + poolLabel + " points available).");
const optRow = appendText(body, "div", "");
optRow.className = "row wrap";
optRow.style.marginTop = "10px";
for (let amt = agCostAmt; amt <= agCostMaxAmt; amt++) {
const dicePart = ag.cost?.dicePerPoint ? (() => {
const dm = String(ag.cost.dicePerPoint).match(/^(\d+)d(\d+)$/i);
return dm ? (" (" + (Number(dm[1]) * amt) + "d" + dm[2] + ")") : "";
})() : "";
const btn = appendText(optRow, "button", "Spend " + amt + " " + poolLabel + (amt === 1 ? " point" : " points") + dicePart);
btn.type = "button";
btn.className = amt === agCostAmt ? "primaryBtn" : "";
const lacksPool = !ga.bypassResources && curPoolRem < amt;
btn.disabled = lacksPool;
btn.addEventListener("click", () => {
dialog.close();
spendPoolOnly(amt);
});
}
dialog.showModal();
};
} else {
useHandler = () => spendPoolOnly(agCostAmt);
}
} else if (isFreeClearConds) {
useHandler = () => update(title + " (cleared " + clearConds.join("/") + ")", next => {
next.effects = (next.effects || []).filter(e => !clearConds.some(c => normalizeName(c) === normalizeName(e.name)));
});
} else if (isMultiStdAction) {
const multiZoneLabel = effectiveZone === "bonus" ? "Bonus action" : (effectiveZone === "reaction" ? "Reaction" : (effectiveZone === "action" ? "Action" : "Free Action"));
useHandler = ev => openCunningActionDialog({
containerGrant: ga,
profile,
session,
trigger: ev?.currentTarget || null,
zoneLabel: multiZoneLabel,
buildGrantSpec: _buildGrantSpec
});
} else if (isSingleHideAction && !canSpend) {
const hideZoneLabel = effectiveZone === "bonus" ? "Bonus action" : (effectiveZone === "reaction" ? "Reaction" : (effectiveZone === "action" ? "Action" : "Free Action"));
useHandler = ev => openHideAttemptDialog({
trigger: ev?.currentTarget || null,
profile,
session,
title,
zoneLabel: hideZoneLabel,
source: agSrc
});
} else if (hasPointCost && canSpend && !ag.toggleEffect?.name && !ag.toggleMode) {
const poolLabel = agCostPool === "force" ? "Force" : (agCostPool === "tech" ? "Tech" : "Focus");
const spendPoolAndCap = (amt) => {
const dicePart = ag.cost?.dicePerPoint ? (() => {
const dm = String(ag.cost.dicePerPoint).match(/^(\d+)d(\d+)$/i);
return dm ? (" (+" + (Number(dm[1]) * amt) + "d" + dm[2] + ")") : "";
})() : "";
update(title + " (" + amt + " " + poolLabel + (amt === 1 ? " point" : " points") + dicePart + ")", next => {
if (agCostPool === "force") spendForcePoints(next, amt);
else if (agCostPool === "tech") spendTechPoints(next, amt);
else if (agCostPool === "focus") next.spent.focus = (next.spent.focus || 0) + amt;
next.spent[linkedRes.id] = (next.spent[linkedRes.id] || 0) + amt;
});
};
const livePointPoolRemCap = () => {
const _act = typeof resolvePlaySurfaceActor === "function" ? resolvePlaySurfaceActor(profile, session) : null;
const pLive = _act ? _act.profile : profile;
const sLive = _act ? _act.session : session;
if (agCostPool === "force") return castingStats(pLive, sLive).forceTotalRemaining || 0;
if (agCostPool === "tech") return castingStats(pLive, sLive).techTotalRemaining || 0;
if (agCostPool === "focus") return focusStats(pLive, sLive).focusRemaining || 0;
return pointPoolRem;
};
if (hasVariablePointCost) {
useHandler = event => {
const curPoolRem = livePointPoolRemCap();
const surfaceCtx = typeof capturePlaySurfaceContext === "function" ? capturePlaySurfaceContext() : null;
const {dialog, body, note, confirm} = createModalFrame(title, event?.currentTarget || null);
if (typeof bindDialogPlaySurfaceContext === "function") bindDialogPlaySurfaceContext(dialog, surfaceCtx);
confirm.hidden = true;
note("Choose how many " + poolLabel + " points to spend (" + curPoolRem + " " + poolLabel + " points available · " + linkedRes.value + "/" + linkedRes.max + " cap remaining).");
const optRow = appendText(body, "div", "");
optRow.className = "row wrap";
optRow.style.marginTop = "10px";
for (let amt = agCostAmt; amt <= agCostMaxAmt; amt++) {
const dicePart = ag.cost?.dicePerPoint ? (() => {
const dm = String(ag.cost.dicePerPoint).match(/^(\d+)d(\d+)$/i);
return dm ? (" (+" + (Number(dm[1]) * amt) + "d" + dm[2] + ")") : "";
})() : "";
const btn = appendText(optRow, "button", "Spend " + amt + " " + poolLabel + (amt === 1 ? " point" : " points") + dicePart);
btn.type = "button";
btn.className = amt === agCostAmt ? "primaryBtn" : "";
const lacksPool = !ga.bypassResources && curPoolRem < amt;
const lacksCap = !ga.bypassResources && linkedRes.value < amt;
btn.disabled = lacksPool || lacksCap;
btn.addEventListener("click", () => {
dialog.close();
spendPoolAndCap(amt);
});
}
dialog.showModal();
};
} else {
useHandler = () => spendPoolAndCap(agCostAmt);
}
} else if (canSpend) {
const fbBadge = (ga.usingFallbackCost && ga.fallbackCost) ? _formatFallbackCostBadge(ga.fallbackCost) : "";
const fbToastSuffix = fbBadge ? (" (" + fbBadge + ")") : "";
const needsFbConfirm = Boolean(ga.usingFallbackCost && ga.fallbackCost && Number(ga.fallbackCost.reducesMaxAmount) > 0);
const runWithFallbackConfirm = (ev, fn) => {
if (needsFbConfirm) {
_openFallbackCostConfirmDialog(ga, title, ev?.currentTarget || null, fn);
} else {
fn();
}
};
useHandler = isSurgeActive
? () => update("Ended " + title + " turn surge", next => {
endEffectTurnSurge(next, linkedEff.id);
})
: (isApplyTempHPCon
? ev => runWithFallbackConfirm(ev, () => update("Used " + title + fbToastSuffix, (next, prof) => {
_spendPrimaryOrFallbackActionCost(prof || profile, next, ga, linkedRes, secondaryRes, ag, srcName, title);
const amt = Math.max(1, modifier(effectiveScores(profile, session).Constitution));
if (typeof setSessionTempHp === "function") setSessionTempHp(next, amt, { name: title, effectName: ag.when?.state === "raging" ? "Rage" : title, ...(ag.damage?.tempHPDurationBound ? { durationBound: true } : {}) });
else if (amt > (next.temp || 0)) { next.temp = amt; next.tempSource = title; }
}))
: (ag.effect === "Invisible" && !ag.toggleEffect?.name
? ev => runWithFallbackConfirm(ev, () => update("Used " + title + " (Invisible)" + fbToastSuffix, (next, prof) => {
_spendPrimaryOrFallbackActionCost(prof || profile, next, ga, linkedRes, secondaryRes, ag, srcName, title);
if (!next.effects.some(e => e.name === "Invisible")) {
next.effects.push(conditionEntry("Invisible", 1, false, { id: newID(), note: title, persistent: false, ...agEffectMeta }));
}
}))
: (ag.effect === "dropTo1HP"
? ev => runWithFallbackConfirm(ev, () => update("Used " + title + " (Drop to 1 HP)" + fbToastSuffix, (next, prof) => {
_spendPrimaryOrFallbackActionCost(prof || profile, next, ga, linkedRes, secondaryRes, ag, srcName, title);
if ((next.hp || 0) <= 0) next.hp = 1;
}))
: (clearConds.length
? ev => runWithFallbackConfirm(ev, () => update("Used " + title + " (cleared " + clearConds.join("/") + ")" + fbToastSuffix, (next, prof) => {
_spendPrimaryOrFallbackActionCost(prof || profile, next, ga, linkedRes, secondaryRes, ag, srcName, title);
next.effects = next.effects.filter(e => !clearConds.includes(e.name));
}))
: (ag.toggleMode === "rage"
? ev => {
const wasRaging = Boolean(session.rage);
const doRage = () => {
let _onEndNote = "";
update(wasRaging ? ("Ended " + title) : ("Entered " + title + fbToastSuffix), (next, prof) => {
if (next.rage) {
const res = endRage(next, { profile: prof || profile, reason: "end" });
const sums = (Array.isArray(res) ? res : []).map(r => r.summary).filter(Boolean);
if (sums.length) _onEndNote = sums.join(" · ");
} else {
_spendPrimaryOrFallbackActionCost(prof || profile, next, ga, linkedRes, secondaryRes, ag, srcName, title);
endConcentration(next, "", { reason: "concentrationBreak", profile: prof || profile });
next.rage = { frenzy: false, source: ag.source?.kind === "splashclassImprovement" ? "Splashclass" : (ag.source?.name || title) };
}
});
if (_onEndNote && typeof notice !== "undefined") {
notice = "Ended " + title + " — " + _onEndNote;
if (typeof _syncFeedbackToast === "function") _syncFeedbackToast(notice);
}
};
if (!wasRaging && needsFbConfirm) _openFallbackCostConfirmDialog(ga, title, ev?.currentTarget || null, doRage);
else doRage();
}
: (ag.toggleEffect?.name
? event => {
const rawToggleNames = [ag.toggleEffect.name, ...(ag.toggleEffect.aliases || [])];
const tNames = rawToggleNames.map(normalizeName);
const isOn = (session.effects || []).some(e => tNames.includes(normalizeName(e.name)));
if (isOn) {
let _onEndNote = "";
update("Ended " + ag.toggleEffect.name, (next, prof) => {
if (typeof removeMatchingSessionEffects === "function") {
const remRes = removeMatchingSessionEffects(next, rawToggleNames, {
reason: "end",
profile: prof || profile,
concentration: Boolean(ag.toggleEffect.concentration),
concentrationName: ag.toggleEffect.name
});
if (remRes?.summary) _onEndNote = remRes.summary;
} else {
const removedNames = (next.effects || []).filter(e => tNames.includes(normalizeName(e.name))).map(e => e.name);
next.effects = next.effects.filter(e => !tNames.includes(normalizeName(e.name)));
if (ag.toggleEffect.concentration) {
endConcentration(next, ag.toggleEffect.name, { reason: "end", profile: prof || profile });
}
_clearRemovedDurationBoundTempHp(next, [ag.toggleEffect.name, ...removedNames]);
}
});
if (_onEndNote && typeof notice !== "undefined") {
notice = "Ended " + ag.toggleEffect.name + " — " + _onEndNote;
if (typeof _syncFeedbackToast === "function") _syncFeedbackToast(notice);
}
return;
}
const activateWithChoice = (pickedChoice = "", cfRes = null, weaponRes = null) => {
const isAllyToggleScope = ga.targetScope === "selfAndAllies" || ga.targetScope === "allies" || ga.targetScope === "selfOrAllies";
const finishActivate = (selectedIds = null, selectedRecs = []) => {
const tgtSuffix = (selectedIds && selectedRecs.length)
? (" (" + (typeof formatAllyRecipientSelectionSummary === "function" ? formatAllyRecipientSelectionSummary(selectedRecs) : selectedRecs[0].label) + ")")
: "";
update("Activated " + ag.toggleEffect.name + tgtSuffix + fbToastSuffix, (next, prof) => {
_spendPrimaryOrFallbackActionCost(prof || profile, next, ga, linkedRes, secondaryRes, ag, srcName, title);
if (typeof applyToggleEffectGrant === "function") {
applyToggleEffectGrant(next, ag, {
profile: prof || profile,
choice: pickedChoice,
pairedMastery: cfRes?.pairedMastery || "",
animatedWeapons: weaponRes?.animatedWeapons || null,
saveAsDefaultSet: Boolean(weaponRes?.saveAsDefaultSet),
fallbackTitle: title,
meta: agEffectMeta
});
}
if (Array.isArray(selectedIds) && selectedIds.length) {
const pcEf = (next.effects || []).find(e => normalizeName(e.name) === normalizeName(ag.toggleEffect.name));
_propagateActionGrantEffectToCompanions(next, prof || profile, pcEf, ag, selectedIds, interp);
}
});
};
if (isAllyToggleScope) {
_openAllyToggleRecipientModal(ag.toggleEffect.name || title, ga.targetScope, profile, session, event?.currentTarget || null, { auraRad: agSelfAndAlliesAura || interp(ga.auraRadius || ""), summary: interp(ag.allyNote || ag.selfNote || ag.summary || "") }, finishActivate);
} else {
finishActivate(null, []);
}
};
const _resToggleTrig = event?.currentTarget || null;
runWithFallbackConfirm(event, () => {
const runActivate = () => {
if (typeof promptToggleEffectChoiceFallback === "function") {
promptToggleEffectChoiceFallback(ag, profile, session, { trigger: _resToggleTrig, onConfirm: activateWithChoice });
}
};
if (typeof promptToggleEffectChoiceFallback !== "function" || typeof applyToggleEffectGrant !== "function") {
if (typeof ensureActiveEffectsLoaded === "function") {
ensureActiveEffectsLoaded().then(loaded => {
if (loaded) runActivate();
else { notice = "Could not load Active Effects module."; render(); }
});
}
return;
}
runActivate();
});
}
: (ag.activeEffect?.name
? ev => runWithFallbackConfirm(ev, () => update("Used " + title + fbToastSuffix, (next, prof) => {
_spendPrimaryOrFallbackActionCost(prof || profile, next, ga, linkedRes, secondaryRes, ag, srcName, title);
if (!next.effects.some(e => normalizeName(e.name) === normalizeName(ag.activeEffect.name))) {
next.effects.push(conditionEntry(ag.activeEffect.name, 1, false, {
id: newID(),
note: interp(ag.activeEffect.note) || title,
persistent: false,
...agEffectMeta
}));
}
}))
: ev => runWithFallbackConfirm(ev, () => {
if (ga.usingFallbackCost && ga.fallbackCost) {
update("Used " + title + fbToastSuffix, (next, prof) => {
_spendPrimaryOrFallbackActionCost(prof || profile, next, ga, linkedRes, secondaryRes, ag, srcName, title);
});
} else {
changePip(linkedRes.id, Math.max(0, linkedRes.value - 1));
}
runCrossFeatureTriggers(title, ev?.currentTarget || null);
}))))))));
}
const isToggleRage = ag.toggleMode === "rage";
const toggleEffNames = ag.toggleEffect?.name ? [ag.toggleEffect.name, ...(ag.toggleEffect.aliases || [])].map(normalizeName) : [];
const isToggleEffect = toggleEffNames.length > 0;
const toggleActive = isToggleRage
? Boolean(session.rage)
: (isToggleEffect ? (session.effects || []).some(e => toggleEffNames.includes(normalizeName(e.name))) : false);
const itemBlockReason = ga.itemBlockReason || "";
const poisonBlockReason = ga.poisonBlockReason || "";
if (ag.poisonApply && typeof openPoisonApplyDialog === "function") {
useHandler = event => {
if (poisonBlockReason) return;
openPoisonApplyDialog(ag.poisonApply, ag, canSpend ? linkedRes : null, event?.currentTarget || null, { actor: { profile, session } });
};
}
if (isToggleEffect && !useHandler) {
useHandler = event => {
if (!toggleActive && itemBlockReason) return;
const consumes = !toggleActive && ag.consumesItem?.name && (isEquipmentConsumptionTracked(session));
const cName = consumes ? ag.consumesItem.name : "";
const cCount = consumes ? Math.max(1, Number(ag.consumesItem.count) || 1) : 0;
const cCarried = (consumes) ? carriedInventoryCount(session, cName) : 0;
const willSpend = consumes && cCarried >= cCount;
const applyFreeToggle = (pickedChoice = "", cfRes = null, weaponRes = null, selectedIds = null) => {
const toastMsg = toggleActive
? ("Ended " + ag.toggleEffect.name)
: ("Activated " + ag.toggleEffect.name + (willSpend ? (" (−" + cCount + " " + cName + ")") : ""));
let _onEndNote = "";
update(toastMsg, (next, prof) => {
if (next.effects.some(e => toggleEffNames.includes(normalizeName(e.name)))) {
const rawToggleNames = [ag.toggleEffect.name, ...(ag.toggleEffect.aliases || [])];
if (typeof removeMatchingSessionEffects === "function") {
const remRes = removeMatchingSessionEffects(next, rawToggleNames, {
reason: "end",
profile: prof || profile,
concentration: Boolean(ag.toggleEffect.concentration),
concentrationName: ag.toggleEffect.name
});
if (remRes?.summary) _onEndNote = remRes.summary;
} else {
const removedNames = (next.effects || []).filter(e => toggleEffNames.includes(normalizeName(e.name))).map(e => e.name);
next.effects = next.effects.filter(e => !toggleEffNames.includes(normalizeName(e.name)));
if (ag.toggleEffect.concentration) {
endConcentration(next, ag.toggleEffect.name, { reason: "end", profile: prof || profile });
}
_clearRemovedDurationBoundTempHp(next, [ag.toggleEffect.name, ...removedNames]);
}
} else {
if (hasPointCost && !canSpend) {
if (agCostPool === "force") spendForcePoints(next, agCostAmt);
else if (agCostPool === "tech") spendTechPoints(next, agCostAmt);
else if (agCostPool === "focus") next.spent.focus = (next.spent.focus || 0) + agCostAmt;
}
if (willSpend) {
consumeInventoryItem(next, cName, cCount);
}
if (typeof applyToggleEffectGrant === "function") {
applyToggleEffectGrant(next, ag, {
profile,
choice: pickedChoice,
pairedMastery: cfRes?.pairedMastery || "",
animatedWeapons: weaponRes?.animatedWeapons || null,
saveAsDefaultSet: Boolean(weaponRes?.saveAsDefaultSet),
fallbackTitle: title,
meta: agEffectMeta
});
}
if (Array.isArray(selectedIds) && selectedIds.length) {
const pcEf = (next.effects || []).find(e => normalizeName(e.name) === normalizeName(ag.toggleEffect.name));
_propagateActionGrantEffectToCompanions(next, prof || profile, pcEf, ag, selectedIds, interp);
}
}
});
if (_onEndNote && typeof notice !== "undefined") {
notice = toastMsg + " — " + _onEndNote;
if (typeof _syncFeedbackToast === "function") _syncFeedbackToast(notice);
}
};
const startFreeToggle = (pickedChoice = "", cfRes = null, weaponRes = null) => {
const isAllyToggleScope = !toggleActive && (ga.targetScope === "selfAndAllies" || ga.targetScope === "allies" || ga.targetScope === "selfOrAllies");
if (isAllyToggleScope) {
_openAllyToggleRecipientModal(ag.toggleEffect.name || title, ga.targetScope, profile, session, event?.currentTarget || null, { auraRad: agSelfAndAlliesAura || interp(ga.auraRadius || ""), summary: interp(ag.allyNote || ag.selfNote || ag.summary || "") }, (selIds) => applyFreeToggle(pickedChoice, cfRes, weaponRes, selIds));
} else {
applyFreeToggle(pickedChoice, cfRes, weaponRes, null);
}
};
if (!toggleActive) {
const _freeToggleTrig = event?.currentTarget || null;
const runFreeActivate = () => {
if (typeof promptToggleEffectChoiceFallback === "function") {
promptToggleEffectChoiceFallback(ag, profile, session, { trigger: _freeToggleTrig, onConfirm: startFreeToggle });
}
};
if (typeof promptToggleEffectChoiceFallback !== "function" || typeof applyToggleEffectGrant !== "function") {
if (typeof ensureActiveEffectsLoaded === "function") {
ensureActiveEffectsLoaded().then(loaded => {
if (loaded) runFreeActivate();
else { notice = "Could not load Active Effects module."; render(); }
});
}
return;
}
runFreeActivate();
return;
}
applyFreeToggle("", null, null, null);
};
}
if (ag.attackForgo && !useHandler) {
const afSpec = ag.attackForgo;
const afMove = Math.max(0, Number(afSpec.movePerAttackFeet) || 10);
const afNoOa = Boolean(afSpec.noOpportunityAttacks);
const isBonusUpgraded = Boolean(wsUpgrade && wsUpgrade.newZone === "bonus");
const afSurf = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null;
const afGmExec = resolveGmExecuteContext(afSurf?.hostAdapter?.gmExecuteContext);
const useBonusMode = isBonusUpgraded && effectiveZone === "bonus";
const _computeAfCounts = econObj => {
if (!econObj) return { avail: 1, counts: [1] };
if (econObj.lockedOut) return { avail: 0, counts: [] };
const avail = econObj.attackActionActive
? Math.max(0, Number(econObj.attacksRemainingInAction) || 0)
: (econObj.canAction ? Math.max(1, Number(econObj.attacksPerAction) || 1) : 0);
if (avail <= 0) return { avail: 0, counts: [] };
const out = [];
if (afSpec.maxAttacks === "all") {
out.push(avail);
} else if (typeof afSpec.maxAttacks === "number" && Number.isFinite(afSpec.maxAttacks)) {
const cap = Math.min(avail, Math.max(1, Math.trunc(afSpec.maxAttacks)));
for (let n = 1; n <= cap; n++) out.push(n);
} else {
for (let n = 1; n <= avail; n++) out.push(n);
}
return { avail, counts: out };
};
if (afGmExec && typeof afGmExec.executeAttackForgo === "function") {
useHandler = ev => {
if (useBonusMode) {
afGmExec.executeAttackForgo({
attackForgo: afSpec,
count: 1,
movePerAttackFeet: afMove,
noOpportunityAttacks: afNoOa,
useBonusUpgrade: true,
title
});
return;
}
const gmEcon = typeof afGmExec.getResolvedTurnEconomy === "function" ? afGmExec.getResolvedTurnEconomy() : null;
const { avail, counts } = _computeAfCounts(gmEcon);
if (!counts.length) return;
if (counts.length > 1) {
openAttackForgoDialog({
title,
attackForgo: afSpec,
counts,
availAttacks: avail,
movePerAttackFeet: afMove,
noOpportunityAttacks: afNoOa,
trigger: ev?.currentTarget || null,
profile,
session,
gmExecuteContext: afGmExec
});
return;
}
afGmExec.executeAttackForgo({
attackForgo: afSpec,
count: counts[0],
movePerAttackFeet: afMove,
noOpportunityAttacks: afNoOa,
useBonusUpgrade: false,
title
});
};
} else if (session.playerCombat?.active) {
useHandler = ev => {
if (useBonusMode) {
const toast = title + " (Bonus · +" + afMove + " ft" + (afNoOa ? " · No opportunity attacks" : "") + ")";
update(toast, (next, prof) => {
if (!next.playerCombat?.active) return;
consumePlayerCombatSlotIfActive(next, prof || profile, "attackForgo", {
attackForgo: afSpec,
count: 1,
movePerAttackFeet: afMove,
noOpportunityAttacks: afNoOa,
useBonusUpgrade: true
});
});
return;
}
const pcEcon = typeof resolveActorTurnEconomy === "function"
? resolveActorTurnEconomy(profile, session, session.playerCombat.turnEconomy, { turnStamp: "pc:" + session.playerCombat.turnSeq })
: null;
const { avail, counts } = _computeAfCounts(pcEcon);
if (!counts.length) return;
if (counts.length > 1) {
openAttackForgoDialog({
title,
attackForgo: afSpec,
counts,
availAttacks: avail,
movePerAttackFeet: afMove,
noOpportunityAttacks: afNoOa,
trigger: ev?.currentTarget || null,
profile,
session,
update
});
return;
}
const n = counts[0];
const gain = n * afMove;
const toast = title + " (−" + n + " Atk · +" + gain + " ft" + (afNoOa ? " · No opportunity attacks" : "") + ")";
update(toast, (next, prof) => {
if (!next.playerCombat?.active) return;
consumePlayerCombatSlotIfActive(next, prof || profile, "attackForgo", {
attackForgo: afSpec,
count: n,
movePerAttackFeet: afMove,
noOpportunityAttacks: afNoOa,
useBonusUpgrade: false
});
});
};
}
}
const isResourceToggle = canSpend && (isToggleRage || isToggleEffect);
const isFreeToggle = !canSpend && isToggleEffect;
const runtimeGateBlocked = Boolean(ga.conditionalUnavailable);
const runtimeGateCue = ga.requirementCue || "";
const zoneBlocked = Boolean(ga.zoneBlocked);
const agTrigNote = Array.isArray(ga.turnTriggers) && ga.turnTriggers.length
? ga.turnTriggers.map(tr => interp(tr.note)).filter(Boolean).join(" · ")
: "";
const agCostWord = agCostPool === "force" ? "Force" : (agCostPool === "tech" ? "Tech" : "Focus");
const agDur = typeof formatDurationSpec === "function" ? formatDurationSpec(ga.durationSpec) : "";
const agInfoFacts = [
...(effectiveZone === "reaction" || ag.reactionKind ? [["Timing", formatReactionKindTiming(agReactKind) || "Reaction"]] : []),
...(agCadence ? [["Cadence", agCadence]] : []),
...(agDur ? [["Duration", agDur]] : []),
...(hasPointCost ? [["Cost", (hasVariablePointCost ? (agCostAmt + "–" + agCostMaxAmt + " " + agCostWord + " points") : (agCostAmt + " " + agCostWord + (agCostAmt === 1 ? " point" : " points")))]] : []),
...(ga.fallbackCost ? [["Fallback cost", _formatFallbackCostBadge(ga.fallbackCost)]] : []),
...(agTrigNote ? [["Turn Trigger", agTrigNote]] : [])
];
let finalExtras = extras;
const isOneShotSelfOrAllies = Boolean(ga.targetScope === "selfOrAllies" && !isPickNonProfSave && (effectiveZone === "reaction" || effectiveZone === "action"));
if (isOneShotSelfOrAllies) {
const auraRad = interp(ga.auraRadius || "5 ft.");
const origUse = useHandler;
useHandler = ev => {
openSelfOrAllyActionPrompt({
title,
ag,
auraRad,
linkedRes: canSpend ? linkedRes : null,
hasPointCost,
agCostPool,
agCostAmt,
interp,
trigger: ev?.currentTarget || null,
fallbackUse: origUse,
agEffectMeta,
profile,
session
});
};
} else if (ga.targetScope === "selfOrAllies" && !isPickNonProfSave && !canSpend) {
const activeScopeEff = (session.effects || []).find(e => normalizeName(e.name) === normalizeName(title));
const curScope = activeScopeEff?.targetScope || "";
const auraRad = interp(ga.auraRadius || "{routineRadius}");
const makeScopeBtn = (scopeVal, btnLabel) => {
const btn = _agBtn("swActionUseBtn", btnLabel);
btn.disabled = zoneBlocked || runtimeGateBlocked;
const isPressed = curScope === scopeVal;
btn.setAttribute("aria-pressed", String(isPressed));
btn.setAttribute("aria-label", (isPressed ? "End " : "Apply ") + title + " (" + btnLabel + ")");
btn.addEventListener("click", () => {
if (isPressed) {
update("Ended " + title, (next, prof) => {
removeMatchingSessionEffects(next, [title], { reason: "end", profile: prof || profile });
});
} else {
const noteStr = scopeVal === "allies"
? interp(ag.allyNote || ("Allies within " + auraRad + ": " + title))
: interp(ag.selfNote || title);
const applyScopeToggle = (selectedIds = null, selectedRecs = []) => {
const tgtSuffix = (selectedIds && selectedRecs.length)
? (typeof formatAllyRecipientSelectionSummary === "function" ? formatAllyRecipientSelectionSummary(selectedRecs) : btnLabel)
: btnLabel;
update(title + " (" + tgtSuffix + ")", (next, prof) => {
removeMatchingSessionEffects(next, [title], { reason: "replace", profile: prof || profile });
const pcEf = conditionEntry(title, 1, false, {
id: newID(),
targetScope: scopeVal,
auraRadius: auraRad,
note: noteStr,
persistent: false,
...agEffectMeta
});
next.effects.push(pcEf);
if (Array.isArray(selectedIds) && selectedIds.length) {
_propagateActionGrantEffectToCompanions(next, prof || profile, pcEf, ag, selectedIds, interp);
}
});
};
if (scopeVal === "allies") {
_openAllyToggleRecipientModal(title, "allies", profile, session, btn, { auraRad, summary: noteStr, multiSelect: true }, applyScopeToggle);
} else {
applyScopeToggle(null, []);
}
}
});
return btn;
};
finalExtras = [...(Array.isArray(extras) ? extras : []), makeScopeBtn("self", "Self"), makeScopeBtn("allies", "Allies")];
useHandler = null;
}
const isFreeSelfAndAlliesToggle = Boolean(ga.targetScope === "selfAndAllies" && !isPickNonProfSave && !canSpend && !isToggleEffect && !useHandler);
const activeSelfAndAlliesEff = isFreeSelfAndAlliesToggle
? (session.effects || []).find(e => normalizeName(e.name) === normalizeName(title))
: null;
if (isFreeSelfAndAlliesToggle) {
useHandler = ev => {
if (activeSelfAndAlliesEff) {
update("Ended " + title, (next, prof) => {
removeMatchingSessionEffects(next, [title], { reason: "end", profile: prof || profile });
});
} else {
const noteStr = interp(ag.selfNote || ag.allyNote || ag.summary || title);
const applySelfAndAllies = (selectedIds = null, selectedRecs = []) => {
const tgtSuffix = (selectedIds && selectedRecs.length)
? (" (" + (typeof formatAllyRecipientSelectionSummary === "function" ? formatAllyRecipientSelectionSummary(selectedRecs) : "") + ")")
: "";
update("Activated " + title + tgtSuffix, (next, prof) => {
removeMatchingSessionEffects(next, [title], { reason: "replace", profile: prof || profile });
const pcEf = conditionEntry(title, 1, false, {
id: newID(),
targetScope: "selfAndAllies",
...(agSelfAndAlliesAura ? { auraRadius: agSelfAndAlliesAura } : {}),
note: noteStr,
persistent: false,
...agEffectMeta
});
next.effects.push(pcEf);
if (Array.isArray(selectedIds) && selectedIds.length) {
_propagateActionGrantEffectToCompanions(next, prof || profile, pcEf, ag, selectedIds, interp);
}
});
};
_openAllyToggleRecipientModal(title, "selfAndAllies", profile, session, ev?.currentTarget || null, { auraRad: agSelfAndAlliesAura, summary: noteStr, multiSelect: true }, applySelfAndAllies);
}
};
}
const hasTriggerChoices = Boolean(Array.isArray(ag.triggerChoices?.options) && ag.triggerChoices.options.length);
const hasStandaloneSecondary = Boolean(!hasTriggerChoices && ag.secondaryTarget && typeof ag.secondaryTarget === "object");
const isTriggerChoiceGrant = Boolean((hasTriggerChoices || hasStandaloneSecondary) && !isToggleEffect && !isToggleRage && !isMultiStdAction && !isSingleHideAction && !isPickNonProfSave);
if (isTriggerChoiceGrant) {
const tcCadence = String(ga.cost?.cadence || ag?.cadence || ga.cadence || "").trim();
const tcKey = String(ga.id || normalizeName(ga.name || title)).trim();
const tcSpendFn = canSpend
? (next, prof) => _spendPrimaryOrFallbackActionCost(prof || profile, next, ga, linkedRes, secondaryRes, ag, srcName, title)
: (hasPointCost
? next => {
if (agCostPool === "force") spendForcePoints(next, agCostAmt);
else if (agCostPool === "tech") spendTechPoints(next, agCostAmt);
else if (agCostPool === "focus") next.spent.focus = (next.spent.focus || 0) + agCostAmt;
}
: null);
useHandler = ev => openTriggerChoiceDialog({ grant: ga, ag, title, profile, session, trigger: ev?.currentTarget || null, zone: effectiveZone, cadence: tcCadence, grantKey: tcKey, agEffectMeta, spendFn: tcSpendFn, update });
}
if (!useHandler && ga.fromDeployableId) useHandler = ev => ensureDeployablesLoaded().then(() => { if (typeof openDeployableModal === "function") openDeployableModal(ga.fromDeployableId, ev?.currentTarget || null, { interactionId: ga.interactionId || "" }); });
let _pairedDepLabel = "", _pairedDepDisabled = false;
if (_archDepIdx && typeof applyPlayViewPairedDeployable === "function") {
const _pd = applyPlayViewPairedDeployable({ index: _archDepIdx, ga, ag, title, srcName, profile, session, linkedRes, secondaryRes, canSpend, isToggleEffect, toggleActive, agEffectMeta, finalExtras, useHandler, spendFn: _spendPrimaryOrFallbackActionCost, fallbackConfirmFn: typeof _openFallbackCostConfirmDialog === "function" ? _openFallbackCostConfirmDialog : null, mkEl: _agEl, mkBtn: _agBtn, interp, surfaceCtx: _archDepSurfCtx });
finalExtras = _pd.extras; useHandler = _pd.useHandler; _pairedDepLabel = _pd.useLabel; _pairedDepDisabled = _pd.disabled;
}
const nonRuntimeBlockCue = itemBlockReason || poisonBlockReason || "";
const agDisabledTitle = runtimeGateCue || nonRuntimeBlockCue || (!ga.available ? (ga.disabledReason || "") : "");
if (runtimeGateBlocked && runtimeGateCue) {
const reqPill = _agEl("span", "actionReqPill", runtimeGateCue);
finalExtras = [...(Array.isArray(finalExtras) ? finalExtras : []), reqPill];
}
if (ga.usingFallbackCost && ga.fallbackCost && !toggleActive && !isSurgeActive) {
const fbPill = _agEl("span", "actionCostPill is-fallback" + (!ga.fallbackAffordable ? " is-empty" : ""), _formatFallbackCostBadge(ga.fallbackCost));
finalExtras = [...(Array.isArray(finalExtras) ? finalExtras : []), fbPill];
}
if (ga.restrictionBypassActive) {
const bpPill = _makeBypassIndicatorPill();
if (bpPill) finalExtras = [...(Array.isArray(finalExtras) ? finalExtras : []), bpPill];
}
const gaResourceExhausted = isGrantedActionResourceExhausted(ga, session);

const pressedVal = (isFreeToggle || isResourceToggle) ? toggleActive : (isFreeSelfAndAlliesToggle ? Boolean(activeSelfAndAlliesEff) : (isPickNonProfSave ? Boolean(activePickSaveEff) : (linkedEff?.perTurnCharges ? isSurgeActive : undefined)));
const baseUseLabelVal = _pairedDepLabel || (ga.fromDeployableId ? "Use" : ((isMultiStdAction || hasTriggerChoices) ? "Choose" : (hasStandaloneSecondary && isTriggerChoiceGrant ? "Use" : (isSingleHideAction && !canSpend ? "Hide" : ((isFreeToggle || isResourceToggle) ? (toggleActive ? "End" : "Activate") : (isFreeSelfAndAlliesToggle ? (activeSelfAndAlliesEff ? "End" : "Activate") : ((isSpendHitDie || isSpendHitDieClear) ? "Spend HD" : ((isApplyTempHP || isRollTempExhaust) ? "Apply" : ((isRegainForce || isRollHeal || isOneShotSelfOrAllies || (canSpend && !linkedEff && !isSurgeActive)) ? "Use" : (canSpend && !isSurgeActive ? "Spend" : undefined))))))))));
const useLabelVal = (ga.usingFallbackCost && ga.fallbackCost && !toggleActive && !isSurgeActive && baseUseLabelVal)
? _formatFallbackCostButtonLabel(ga.fallbackCost, baseUseLabelVal)
: baseUseLabelVal;
const detailsFn = _lookupRuleDetails(srcName, ga.source?.kind, title, ga.summary, wsUpgradeFact ? [...agInfoFacts, wsUpgradeFact] : agInfoFacts, ga.source);
return {
ga,
ag,
targetNode,
title,
cleanSub: sub,
displaySub: nonRuntimeBlockCue ? (subWithState + " · " + nonRuntimeBlockCue) : subWithState,
useHandler,
isToggle: Boolean(isFreeToggle || isResourceToggle || isFreeSelfAndAlliesToggle || isToggleRage),
toggleActive: Boolean(toggleActive || activeSelfAndAlliesEff || isSurgeActive),
resourceExhausted: gaResourceExhausted,
disabled: !ga.available || _pairedDepDisabled,
disabledTitle: agDisabledTitle,
runtimeGateBlocked,
runtimeGateCue,
pressed: pressedVal,
useLabel: useLabelVal,
extras: finalExtras,
linkedRes,
hasPointCost,
agCostPool,
agCostAmt,
agCostMaxAmt,
hasVariablePointCost,
pointPoolRem,
agCadence,
agDur,
details: detailsFn,
entryOpts: (() => {
const _gaTrigs = Array.isArray(ga.triggerEvents) && ga.triggerEvents.length
? ga.triggerEvents
: (ag?.triggerEvent ? (Array.isArray(ag.triggerEvent) ? ag.triggerEvent : [ag.triggerEvent]) : []);
const _gaFirstTurn = Boolean(ag?.firstTurnOnly || ga.firstTurnOnly || ag?.triggerPredicates?.onFirstTurn || (_gaTrigs.length > 0 && _gaTrigs.every(ev => ev === "onFirstTurn")));
return {
actionId: ga.id,
canonicalName: ga.name,
registry: renderedReg,
use: useHandler,
resourceExhausted: gaResourceExhausted,
bypassResources: Boolean(ga.bypassResources),
disabled: !ga.available || _pairedDepDisabled,
disabledTitle: agDisabledTitle,
conditionalUnavailable: runtimeGateBlocked,
requirementCue: runtimeGateCue,
pressed: pressedVal,
useLabel: useLabelVal,
extras: finalExtras,
details: detailsFn,
triggerEvents: _gaTrigs.length ? _gaTrigs : undefined,
requiresNotSurprised: Boolean(ag?.requiresNotSurprised || ga.requiresNotSurprised),
firstTurnOnly: _gaFirstTurn,
firstRoundOnly: Boolean(ag?.firstRoundOnly || ga.firstRoundOnly),
reactionPoolId: String(ag?.reactionPoolId || ga.reactionPoolId || "").trim() || undefined,
cadence: String(ga.cost?.cadence || ag?.cadence || ga.cadence || "").trim() || undefined,
outOfCombatOnly: Boolean(ag?.outOfCombatOnly || ga.outOfCombatOnly),
attackForgo: Boolean(ag?.attackForgo)
};
})()
};
};

const groupedItems = resolveGroupedActionGrants(eligibleGrants, profile, session);

const delegatedBonusWeaponCounts = new Map();
const singleGrantSpecCache = new Map();
for (const item of groupedItems) {
if (item.kind !== "single") continue;
const g = item.grant;
if (!g || g.zone !== "bonus" || g.delegateTo !== "weaponAttack") continue;
const specPreview = _buildGrantSpec(g);
singleGrantSpecCache.set(g, specPreview);
if (specPreview.runtimeGateBlocked) continue;
if (
specPreview.resourceExhausted &&
!specPreview.pressed &&
!specPreview.ga?.bypassResources &&
getHideExhaustedResourceActions()
) continue;
const scope = normalizeDelegateWeaponScope(specPreview.ga.delegateWeaponScope);
for (const cand of resolveDelegatedBonusWeaponCandidates(profile, session, scope, c0)) {
const k = normalizeName(cand.name);
delegatedBonusWeaponCounts.set(k, (delegatedBonusWeaponCounts.get(k) || 0) + 1);
}
}

for (const item of groupedItems) {
if (item.kind === "single") {
const spec = singleGrantSpecCache.get(item.grant) || _buildGrantSpec(item.grant);
if (spec.ga.zone === "bonus" && spec.ga.delegateTo === "weaponAttack" && !spec.runtimeGateBlocked) {
renderDelegatedBonusWeaponRows(profile, session, spec, c0, renderedReg, delegatedBonusWeaponCounts);
continue;
}
if (Array.isArray(spec.ga.standardActionIds) && spec.ga.standardActionIds.length >= 2) {
const cRes = resolveCunningActionOptions(profile, session, { containerName: spec.ga.name, containerGroupId: spec.ga.actionGroup?.id || "" });
const optNames = (cRes?.options || []).map(o => o.label);
const activeExts = (cRes?.options || []).filter(o => o.active && (o.toggleEffect?.name || o.grant?.toggleEffect?.name || o.grant?.grant?.toggleEffect?.name));
const multiSub = optNames.length
? (optNames.join(", ") + " (" + optNames.length + " options)")
: spec.displaySub;
const multiExtras = [...(Array.isArray(spec.entryOpts.extras) ? spec.entryOpts.extras : [])];
if (activeExts.length === 1) {
const ap = _agEl("span", "actionGroupActivePill", "Active: " + activeExts[0].label);
multiExtras.push(ap);
} else if (activeExts.length > 1) {
const ap = _agEl("span", "actionGroupActivePill", "Active (" + activeExts.length + ")");
multiExtras.push(ap);
}
const rowEl = actionEntry(spec.targetNode, spec.title, multiSub, {
...spec.entryOpts,
extras: multiExtras.length ? multiExtras : undefined
});
if (rowEl && rowEl.classList) {
rowEl.classList.add("is-action-group");
if (activeExts.length) rowEl.classList.add("is-group-active");
if (rowEl.dataset) {
rowEl.dataset.multiStandardAction = "true";
rowEl.dataset.actionGroupCount = String(optNames.length || spec.ga.standardActionIds.length);
}
}
continue;
}
actionEntry(spec.targetNode, spec.title, spec.displaySub, spec.entryOpts);
continue;
}
const targetNode = agZone[item.zone] || freeTarget;
if (!targetNode) continue;
const optionSpecs = item.grants.map(g => {
const s = _buildGrantSpec(g);
s.shortLabel = _deriveGroupedOptionShortLabel(g, item.label);
return s;
});
const activeOptSpecs = (Array.isArray(item.activeGrants) ? item.activeGrants : (item.activeGrant ? [item.activeGrant] : []))
.map(g => optionSpecs.find(s => s.ga.id === g.id))
.filter(Boolean);
const activeOptSpec = activeOptSpecs[0] || null;
const hasActiveOpt = activeOptSpecs.length > 0;
const groupHideExhausted = Boolean(
item.allExhausted &&
!hasActiveOpt &&
!item.hasBypassResources &&
getHideExhaustedResourceActions()
);
if (groupHideExhausted) {
for (const s of optionSpecs) {
_registerRenderedAction(renderedReg, s.title, { canonicalName: s.ga.name });
}
continue;
}

const parentExtras = [];
if (activeOptSpecs.length === 1) {
const activePill = _agEl("span", "actionGroupActivePill", "Active: " + activeOptSpec.shortLabel);
parentExtras.push(activePill);
} else if (activeOptSpecs.length > 1) {
const activePill = _agEl("span", "actionGroupActivePill", "Active (" + activeOptSpecs.length + "): " + activeOptSpecs.map(s => s.shortLabel).join(", "));
parentExtras.push(activePill);
}
if (item.sharedResource) {
const resVal = Number(item.sharedResource.value) || 0;
const resPill = _agEl("span", "actionCostPill" + (resVal <= 0 ? " is-empty" : ""), item.sharedResource.value + "/" + item.sharedResource.max);
parentExtras.push(resPill);
if (resVal <= 0) {
const grpFb = optionSpecs.find(s => s.ga.usingFallbackCost && s.ga.fallbackCost);
if (grpFb) {
const fbPill = _agEl("span", "actionCostPill is-fallback" + (!grpFb.ga.fallbackAffordable ? " is-empty" : ""), "Fallback: " + _formatFallbackCostBadge(grpFb.ga.fallbackCost));
parentExtras.push(fbPill);
}
}
} else if (item.sharedPointCost) {
const sp = item.sharedPointCost;
const ptPill = _agEl("span", "actionCostPill" + (sp.remaining < sp.amount ? " is-empty" : ""));
const amtLbl = sp.variable ? (sp.amount + "–" + sp.maxAmount) : String(sp.amount);
ptPill.textContent = amtLbl + (sp.pool === "force" ? " FP" : sp.pool === "tech" ? " TP" : " Focus");
parentExtras.push(ptPill);
}
if (item.hasRestrictionBypassActive) {
const bpPill = _makeBypassIndicatorPill();
if (bpPill) parentExtras.push(bpPill);
}
if (activeOptSpecs.length === 1 && activeOptSpec && activeOptSpec.useHandler) {
const endBtn = _agBtn("swActionUseBtn actionGroupEndBtn", "End");
endBtn.setAttribute("aria-label", "End " + activeOptSpec.title);
endBtn.addEventListener("click", ev => activeOptSpec.useHandler(ev));
parentExtras.push(endBtn);
}

const parentSummary = activeOptSpecs.length === 1
? activeOptSpec.displaySub
: (item.summary + " (" + optionSpecs.length + " options)");
const groupZoneLabel = item.zone === "bonus" ? "Bonus action" : (item.zone === "reaction" ? "Reaction" : (item.zone === "action" ? "Action" : "Free Action"));
const groupInfoFacts = [
["Timing", groupZoneLabel],
["Options", optionSpecs.map(s => s.shortLabel).join(", ")],
...(item.exclusive ? [["Rule", "1 active at a time"]] : [])
];
const _grpAllTrigs = optionSpecs.length > 0 && optionSpecs.every(s => Array.isArray(s.entryOpts.triggerEvents) && s.entryOpts.triggerEvents.length > 0)
? [...new Set(optionSpecs.flatMap(s => s.entryOpts.triggerEvents))]
: undefined;
const _grpRxPool = optionSpecs.length > 0 && optionSpecs[0].entryOpts.reactionPoolId && optionSpecs.every(s => s.entryOpts.reactionPoolId === optionSpecs[0].entryOpts.reactionPoolId)
? optionSpecs[0].entryOpts.reactionPoolId
: undefined;
const parentRow = actionEntry(targetNode, item.label, parentSummary, {
actionId: "group:" + item.id,
canonicalName: item.label,
registry: renderedReg,
use: ev => openActionGroupDialog(item, optionSpecs, {
trigger: ev?.currentTarget || null,
profile,
session,
zoneLabel: groupZoneLabel
}),
useLabel: (item.exclusive && hasActiveOpt) ? "Switch" : "Choose",
disabled: false,
extras: parentExtras,
triggerEvents: _grpAllTrigs,
requiresNotSurprised: optionSpecs.length > 0 && optionSpecs.every(s => s.entryOpts.requiresNotSurprised),
firstTurnOnly: optionSpecs.length > 0 && optionSpecs.every(s => s.entryOpts.firstTurnOnly),
firstRoundOnly: optionSpecs.length > 0 && optionSpecs.every(s => s.entryOpts.firstRoundOnly),
reactionPoolId: _grpRxPool,
outOfCombatOnly: optionSpecs.length > 0 && optionSpecs.every(s => s.entryOpts.outOfCombatOnly),
details: _lookupRuleDetails(item.sourceName, item.source?.kind, item.label, item.summary, groupInfoFacts, item.source)
});
if (parentRow) {
parentRow.classList.add("is-action-group");
if (activeOptSpec) parentRow.classList.add("is-group-active");
if (parentRow.dataset) {
parentRow.dataset.actionGroupId = item.id;
parentRow.dataset.actionGroupCount = String(optionSpecs.length);
}
}
for (const s of optionSpecs) {
_registerRenderedAction(renderedReg, s.title, { canonicalName: s.ga.name });
}
}
if (_archDepIdx && typeof renderPlayViewUnpairedDeployables === "function") renderPlayViewUnpairedDeployables({ index: _archDepIdx, profile, session, zoneNode: agZone.action || freeTarget, zones: agZone, surfaceCtx: _archDepSurfCtx, renderedNames, renderedReg, actionEntryFn: actionEntry, detailsFn: _lookupRuleDetails, mkEl: _agEl });
}
}
}
function _formatFallbackPoolShort(pool, amt = 1) {
const p = String(pool || "").toLowerCase();
if (p === "focus") return "Focus";
if (p === "force") return "FP";
if (p === "tech") return "TP";
if (p === "hitdice") return "HD";
return pool || "points";
}

function _formatFallbackPoolFull(pool, amt = 1) {
const p = String(pool || "").toLowerCase();
if (p === "focus") return amt === 1 ? "Focus point" : "Focus points";
if (p === "force") return amt === 1 ? "Force point" : "Force points";
if (p === "tech") return amt === 1 ? "Tech point" : "Tech points";
if (p === "hitdice") return amt === 1 ? "Hit Die" : "Hit Dice";
return amt === 1 ? "point" : "points";
}

function _formatFallbackCostBadge(fc) {
if (!fc || typeof fc !== "object") return "";
const parts = [];
if (Number(fc.amount) > 0) {
parts.push(fc.amount + " " + _formatFallbackPoolShort(fc.pool, fc.amount));
}
if (Number(fc.reducesMaxAmount) > 0) {
const restTag = fc.reducesMaxUntil === "short" ? "SR" : "LR";
parts.push("−" + fc.reducesMaxAmount + " max" + (Number(fc.amount) > 0 ? "" : (" " + _formatFallbackPoolShort(fc.pool, fc.reducesMaxAmount))) + " (" + restTag + ")");
}
return parts.join(" · ");
}

function _formatFallbackCostButtonLabel(fc, baseVerb = "Use") {
if (!fc || typeof fc !== "object") return baseVerb;
if (Number(fc.amount) > 0) {
return baseVerb + " (" + fc.amount + " " + _formatFallbackPoolShort(fc.pool, fc.amount) + ")";
}
if (Number(fc.reducesMaxAmount) > 0) {
return baseVerb + " (−" + fc.reducesMaxAmount + " max " + _formatFallbackPoolShort(fc.pool, fc.reducesMaxAmount) + ")";
}
return baseVerb;
}

function _openFallbackCostConfirmDialog(ga, title, triggerEl, onConfirm) {
const fc = ga?.fallbackCost;
if (!fc) {
if (typeof onConfirm === "function") onConfirm();
return;
}
const surfaceCtx = typeof capturePlaySurfaceContext === "function" ? capturePlaySurfaceContext() : null;
const { dialog, form, note, confirm } = createModalFrame(title, triggerEl || null);
if (typeof bindDialogPlaySurfaceContext === "function") bindDialogPlaySurfaceContext(dialog, surfaceCtx);
const primLabel = ga.linkedRes?.label || ga.linkedRes?.name || "feature";
const poolFull = _formatFallbackPoolFull(fc.pool, fc.amount || fc.reducesMaxAmount || 1);
const poolShort = _formatFallbackPoolShort(fc.pool, fc.amount || fc.reducesMaxAmount || 1);
const curMax = Number(ga.fallbackPoolMax) || 0;
const nextMax = Math.max(0, curMax - (Number(fc.reducesMaxAmount) || 0));
const restPhrase = fc.reducesMaxUntil === "short" ? "short or long rest" : "long rest";
const parts = ["No " + primLabel + " uses remaining."];
if (Number(fc.amount) > 0) {
parts.push("Spend " + fc.amount + " " + poolFull + " to use " + title + "?");
}
if (Number(fc.reducesMaxAmount) > 0) {
parts.push("Your maximum " + _formatFallbackPoolFull(fc.pool, 2) + " will be reduced by " + fc.reducesMaxAmount + " (" + curMax + " → " + nextMax + ") until you complete a " + restPhrase + ".");
}
note(parts.join(" "));
confirm.textContent = Number(fc.amount) > 0
? ("Spend " + fc.amount + " " + poolShort + (Number(fc.reducesMaxAmount) > 0 ? (" (−" + fc.reducesMaxAmount + " max)") : ""))
: ("Reduce max by " + fc.reducesMaxAmount);
form.addEventListener("submit", e => {
e.preventDefault();
dialog.close();
if (typeof onConfirm === "function") onConfirm();
});
dialog.showModal();
}

function _spendPrimaryOrFallbackActionCost(prof, next, ga, linkedRes, secondaryRes, ag, srcName, title) {
if (ga && ga.usingFallbackCost && ga.fallbackCost) {
applyActionFallbackCost(prof, next, ga, {
source: ag?.actionGroup?.sourceName || srcName || title,
sourceKind: ga.source?.kind || "archetypeFeature"
});
} else if (linkedRes && linkedRes.id) {
next.spent[linkedRes.id] = (next.spent[linkedRes.id] || 0) + 1;
}
if (secondaryRes && secondaryRes.id && secondaryRes.id !== linkedRes?.id) {
next.spent[secondaryRes.id] = (next.spent[secondaryRes.id] || 0) + 1;
}
_pcSpend(next, prof, String(ga?.zone || ag?.zone || "").toLowerCase());
}

let _actionGroupDialogTrigger = null;

function openActionGroupDialog(group, optionSpecs, opts = {}) {
  if (typeof openActionGroupDialogImpl === "function") return openActionGroupDialogImpl(group, optionSpecs, opts);
  if (typeof ensurePlaySurfaceLoaded === "function") return ensurePlaySurfaceLoaded().then(() => typeof openActionGroupDialogImpl === "function" ? openActionGroupDialogImpl(group, optionSpecs, opts) : null);
}
const _STD_ACT_SUM = {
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

function _agSlotExh(tr) { const row = tr?.closest?.(".swAction"); return row?.getAttribute("data-gm-slot-exhausted") === "true" ? (row.getAttribute("data-gm-slot-exhausted-reason") || "Action slot exhausted.") : ""; }
function _agRefs() { const d = getElementById("actionGroupDialog"), bEl = getElementById("actionGroupBody"); return d && bEl ? { d, tEl: getElementById("actionGroupTitle"), bEl, cb: getElementById("actionGroupClose") } : null; }
function _agEl(tag, cls, text, kids) {
const el = document.createElement(tag);
if (cls) el.className = cls;
if (text != null) el.textContent = text;
if (kids) {
for (const k of kids) if (k) el.appendChild(k);
}
return el;
}

function _agBtn(cls, text, onClick, disabled, ariaLabel) {
const b = _agEl("button", cls, text);
b.type = "button";
if (disabled) b.disabled = true;
if (ariaLabel) b.setAttribute("aria-label", ariaLabel);
if (onClick) b.addEventListener("click", onClick);
return b;
}

function _agCard(headTitle, badges, summary, right, extraCls, data) {
const card = _agEl("div", "actionGroupOptionCard" + (extraCls ? " " + extraCls : ""));
if (data) {
for (const [k, v] of Object.entries(data)) if (v != null) card.dataset[k] = String(v);
}
card.appendChild(_agEl("div", "actionGroupOptionMain", null, [
_agEl("div", "actionGroupOptionHead", null, [headTitle, _agEl("div", "actionGroupOptionBadges", null, badges)]),
_agEl("div", "actionGroupOptionSummary", summary || "")
]));
if (right) card.appendChild(_agEl("div", "actionGroupOptionRight", null, Array.isArray(right) ? right : [right]));
return card;
}

function _agSetup(dialog, closeBtn, trigger, surfaceCtx) {
const boundSurfaceCtx = surfaceCtx || (typeof capturePlaySurfaceContext === "function" ? capturePlaySurfaceContext() : null);
if (typeof bindDialogPlaySurfaceContext === "function") bindDialogPlaySurfaceContext(dialog, boundSurfaceCtx);
_actionGroupDialogTrigger = trigger || document.activeElement || null;
if (dialog.dataset && !dialog.dataset.wired) {
dialog.dataset.wired = "true";
if (typeof wireDialogDismissal === "function") wireDialogDismissal(dialog, closeBtn);
else if (closeBtn) closeBtn.addEventListener("click", () => dialog.close());
const doneBtn = getElementById("actionGroupDone");
if (doneBtn) doneBtn.addEventListener("click", () => dialog.close());
dialog.addEventListener("close", () => {
const trig = _actionGroupDialogTrigger;
_actionGroupDialogTrigger = null;
restoreDialogFocus(trig, getElementById("combatCard") || document.body);
});
}
return boundSurfaceCtx;
}

function _agLive(fp, fs) {
const live = typeof resolvePlaySurfaceActor === "function" ? resolvePlaySurfaceActor(fp, fs) : null;
return { profile: live?.profile || fp || app.character?.profile || null, session: live?.session || fs || app.character?.session || null };
}

function _agRule(label, src, profile, session) {
if (src) {
const link = createRuleLink(label, src, { profile, session });
link.classList.add("actionGroupOptionTitle");
return link;
}
return _agEl("span", "actionGroupOptionTitle", label);
}

function _agTrigs(arr, profile, session, tag, rerender, dataKey) {
const list = _agEl("div", "actionGroupOptionList");
for (const tr of arr) {
const rem = Number(tr.linkedRes?.value) || 0;
const useBtn = tr.linkedRes?.id
? _agBtn("swActionUseBtn actionGroupOptionBtn", "Use", () => {
update((tr.sourceName || tr.label || "Trigger") + " used", n => {
n.spent[tr.linkedRes.id] = (n.spent[tr.linkedRes.id] || 0) + 1;
});
rerender();
}, rem <= 0)
: null;
list.appendChild(_agCard(
_agRule(tr.sourceName || tr.label || "Trigger", tr.source, profile, session),
[_agEl("span", "actionGroupSubPill", tag), tr.linkedRes ? _agEl("span", "actionCostPill" + (rem <= 0 ? " is-empty" : ""), tr.linkedRes.value + "/" + tr.linkedRes.max) : null],
tr.note || tr.prompt || "",
useBtn,
"",
{ [dataKey]: tr.sourceName || tr.label || "trigger" }
));
}
return list;
}

function _agShow(dialog, titleEl) {
if (!dialog.open && typeof dialog.showModal === "function") dialog.showModal();
if (titleEl && typeof titleEl.focus === "function") titleEl.focus({ preventScroll: true });
}

function _agRunWithTurnSlot(boundCtx, zone, fn) {
const spend = boundCtx?.hostAdapter?.setPendingTurnSlot && (zone === "action" || zone === "bonus" || zone === "reaction");
if (spend) boundCtx.hostAdapter.setPendingTurnSlot(zone);
try {
fn();
} finally {
if (spend && boundCtx.hostAdapter.clearPendingTurnSlot) {
Promise.resolve().then(() => boundCtx.hostAdapter.clearPendingTurnSlot());
}
}
}

function _agZoneKeyFromLabel(label) {
const s = String(label || "").toLowerCase();
if (s.includes("bonus")) return "bonus";
if (s.includes("reaction")) return "reaction";
if (s.includes("action")) return "action";
return "";
}

function openCunningActionDialog(opts = {}) {
const r = _agRefs(); if (!r) return; const { d, tEl, bEl, cb } = r;

const boundCtx = _agSetup(d, cb, opts.trigger, opts.surfaceCtx);
const slotExh = _agSlotExh(opts.trigger);

const renderMenu = () => {
const { profile: p, session: s } = _agLive(opts.profile, opts.session);
const cg = opts.containerGrant || {};
const ct = cg.title || cg.name || "Cunning Action";
const zl = opts.zoneLabel || "Bonus action";
const zoneKey = cg.zone || _agZoneKeyFromLabel(zl);
const cr = resolveCunningActionOptions(p, s, { containerName: cg.name || "", containerGroupId: cg.actionGroup?.id || "" });
const options = cr.options || [];
const triggers = cr.triggers || [];

if (tEl) tEl.textContent = ct;
bEl.replaceChildren();
if (bEl.dataset) bEl.dataset.dialogView = "cunning-action-menu";

const actEx = options.filter(o => o.active && (o.toggleEffect?.name || o.grant?.toggleEffect?.name || o.grant?.grant?.toggleEffect?.name));
bEl.appendChild(_agEl("div", "castStatusStrip actionGroupStatusStrip", null, [
_agEl("span", "actionGroupMetaPill", zl + " · " + options.length + " options"),
actEx.length ? _agEl("div", "actionGroupActiveBar", null, [_agEl("span", "actionGroupActiveBarText", "Active: " + actEx.map(o => o.label).join(", "))]) : null
]));

const list = _agEl("div", "actionGroupOptionList");
for (const o of options) {
const isH = o.standardActionId === "hide";
const teObj = o.toggleEffect || o.grant?.toggleEffect || o.grant?.grant?.toggleEffect || null;
const isT = Boolean(teObj?.name);
const isA = Boolean(isT && o.active);
const dis = Boolean((o.blocked || slotExh) && !isA);
const disReason = o.blocked ? (o.disabledReason || "") : (!isA ? slotExh : "");
const tb = _agBtn("ruleLink actionGroupOptionTitle", o.label, () => {
if (o.source && openRuleElement(o.source, { profile: p, session: s })) return;
showInfo(o.label, [["Timing", zl], ...(o.sourceName ? [["Source", o.sourceName]] : [])], o.summary || _STD_ACT_SUM[o.standardActionId] || "");
});
const bg = [
isA ? _agEl("span", "actionGroupActivePill", "Active") : null,
o.isExtension && o.sourceName && normalizeName(o.sourceName) !== normalizeName(o.label) ? _agEl("span", "actionGroupSubPill", o.sourceName) : null,
o.linkedRes ? _agEl("span", "actionCostPill" + ((Number(o.linkedRes.value) || 0) <= 0 ? " is-empty" : ""), o.linkedRes.value + "/" + o.linkedRes.max) : null,
o.requirementCue ? _agEl("span", "actionReqPill" + (o.conditionalUnavailable ? " is-blocked" : ""), o.requirementCue) : null
];
const bl = isH ? "Hide" : (isA ? "End" : (isT ? "Activate" : "Use"));
const btn = _agBtn("swActionUseBtn actionGroupOptionBtn" + (isA ? " is-active-end" : " is-primary-choice"), bl, ev => {
if (dis) return;
if (isH) {
_renderHideAttemptIntoActionGroupDialog({
dialog: d, titleEl: tEl, bodyEl: bEl, profile: p, session: s,
title: ct, zoneLabel: zl, zone: zoneKey, boundCtx,
source: o.source || cg.source || null, onBack: renderMenu
});
return;
}
d.close();
if (isT) {
const te = teObj;
const fn = () => toggleNamedEffect(te.name, te.note || o.summary || o.label, {
...(o.source ? { source: o.source } : {}),
...(te.durationSpec || o.grant?.durationSpec || o.grant?.grant?.durationSpec ? { durationSpec: te.durationSpec || o.grant?.durationSpec || o.grant?.grant?.durationSpec } : {}),
...(!isA && zoneKey ? { turnSlot: zoneKey } : {})
});
if (isA) fn(); else _agRunWithTurnSlot(boundCtx, zoneKey, fn);
return;
}
if (o.standardActionId === "dodge") {
_agRunWithTurnSlot(boundCtx, zoneKey, () => toggleNamedEffect("Dodging", ct + " · " + o.label, {
...(o.source ? { source: o.source } : {}),
durationSpec: { anchor: "startOfOwnNextTurn" },
...(zoneKey ? { turnSlot: zoneKey } : {})
}));
return;
}
if (o.grant && typeof opts.buildGrantSpec === "function") {
const sp = opts.buildGrantSpec(o.grant);
if (sp?.useHandler) {
_agRunWithTurnSlot(boundCtx, zoneKey, () => sp.useHandler(ev));
return;
}
}
if (o.grant?.delegateTo === "weaponAttack") {
const scope = o.delegateWeaponScope || o.grant.delegateWeaponScope || "any";
const cands = resolveDelegatedBonusWeaponCandidates(p, s, scope);
const cand = cands.find(c => c.usable) || cands[0] || null;
if (cand) openWeaponAttack(opts.trigger || null, p, s, cand.item || { name: "Unarmed strike", unarmed: true }, cand.stats, "bonus", false, { sourceLabel: o.label });
return;
}
if (o.standardActionId === "useObject") {
openObjectInteractionDialog(p, s, { trigger: opts.trigger || null, surfaceCtx: boundCtx });
return;
}
_agRunWithTurnSlot(boundCtx, zoneKey, () => update(ct + " · " + o.label, (n, prof) => {
if (o.linkedRes?.id) n.spent[o.linkedRes.id] = (n.spent[o.linkedRes.id] || 0) + 1;
if (zoneKey) consumePlayerCombatSlotIfActive(n, prof || p, zoneKey);
if (o.standardActionId === "dash" || o.standardActionId === "disengage") {
consumePlayerCombatSlotIfActive(n, prof || p, o.standardActionId);
}
}));
}, dis, bl + " " + o.label);
if (isT) btn.setAttribute("aria-pressed", String(isA));
list.appendChild(_agCard(
tb, bg, o.summary || _STD_ACT_SUM[o.standardActionId] || "",
[btn, dis && disReason ? _agEl("span", "actionGroupOptionCue", disReason) : null],
(isA ? "is-active" : "") + (dis ? " is-disabled" : ""),
{ cunningOptionId: o.id, standardActionId: o.standardActionId || null }
));
}
bEl.appendChild(list);
if (triggers.length) bEl.appendChild(_agTrigs(triggers, p, s, "On Use Trigger", renderMenu, "cunningTrigger"));
};
renderMenu();
_agShow(d, tEl);
}

function _renderHideAttemptIntoActionGroupDialog(opts = {}) {
const { dialog: d, titleEl: tEl, bodyEl: bEl, zoneLabel: zl = "Action", title = "Hide", source = null, onBack = null, boundCtx = null } = opts;
if (!d || !bEl) return;
const zoneKey = opts.zone || _agZoneKeyFromLabel(zl);
const sel = new Set(Array.isArray(opts.selectedOptInIds) ? opts.selectedOptInIds : []);
const kL = { obscurementEligibility: "Obscurement", observerPenalty: "Observer Penalty", stealthCheckMod: "Stealth Check", stayHidden: "Stay Hidden", onHideTrigger: "On-Hide Trigger" };

const renderHide = () => {
const { profile: p, session: s } = _agLive(opts.profile, opts.session);
const hp = resolveHideAttemptProfile(p, s, { selectedOptInIds: [...sel] });
if (!hp) return;

if (tEl) tEl.textContent = (title && normalizeName(title) !== "hide") ? (title + " · Hide") : "Hide Attempt";
bEl.replaceChildren();
if (bEl.dataset) bEl.dataset.dialogView = "hide-attempt";

if (typeof onBack === "function") {
bEl.appendChild(createStepBreadcrumbs([
{ id: "menu", label: title || "Cunning Action", status: "complete", clickable: true },
{ id: "hide", label: "Hide Attempt", status: "active" }
], { onBack, onSelect: id => { if (id === "menu") onBack(); } }));
}

bEl.appendChild(_agEl("div", "castStatusStrip actionGroupStatusStrip", null, [
_agEl("span", "actionGroupMetaPill", zl + " · " + hp.ability + " (" + hp.skill + ")"),
hp.isHiddenNow ? _agEl("span", "actionGroupActivePill", "Currently Hidden") : null,
hp.rollMode.advantage && !hp.rollMode.disadvantage ? _agEl("span", "actionGroupSubPill", "Advantage")
: (hp.rollMode.disadvantage && !hp.rollMode.advantage ? _agEl("span", "actionReqPill is-blocked", "Disadvantage")
: (hp.rollMode.advantage && hp.rollMode.disadvantage ? _agEl("span", "actionGroupSubPill", "Normal (Adv + Disadv)") : null)),
hp.rollFloor ? _agEl("span", "actionGroupSubPill", "Min d20: " + hp.rollFloor) : null,
hp.activeObserverPenalty ? _agEl("span", "actionGroupActivePill", signed(hp.activeObserverPenalty) + " enemy Perception") : null,
hp.hasObserverDisadvantage ? _agEl("span", "actionGroupSubPill", "Observer Perception disadv") : null
]));

const hideEqLhs = hp.formulaEqTerms || String(hp.formulaEq || "").replace(/\s*=\s*[^=]+$/, "").trim();
renderFormulaBanner(bEl, { label: hp.ability + " (" + hp.skill + ")", rule: hp.formulaRule, equation: hideEqLhs, total: hp.stealthModDisplay });

if (hp.optInToggles.length) {
const ol = _agEl("div", "actionGroupOptionList");
for (const t of hp.optInToggles) {
const on = sel.has(t.id);
const b = _agBtn("swActionUseBtn actionGroupOptionBtn" + (on ? " is-primary-choice" : ""), on ? "Included" : "Include", () => {
if (sel.has(t.id)) sel.delete(t.id); else sel.add(t.id);
renderHide();
});
b.setAttribute("aria-pressed", String(on));
ol.appendChild(_agCard(
_agRule(t.sourceName, t.source, p, s),
[
_agEl("span", "actionReqPill", t.requiresZeroMove && t.requiresProne ? "0 ft move · Prone" : (t.requiresZeroMove ? "0 ft move" : "Prone")),
t.perceptionPenalty ? _agEl("span", "actionGroupSubPill", signed(t.perceptionPenalty) + " Perception") : null
],
t.note || t.condition || "", b, on ? "is-active" : "", { hideOptInId: t.id }
));
}
bEl.appendChild(ol);
}

const optKeys = new Set(hp.optInToggles.map(t => normalizeName(t.sourceName) + "|" + normalizeName(t.note)));
const passiveRules = [...hp.obscurementRules, ...hp.observerPenalties, ...hp.stealthCheckMods, ...hp.stayHiddenRules]
.filter(r => !optKeys.has(normalizeName(r.sourceName) + "|" + normalizeName(r.note)));
if (passiveRules.length) {
const rl = _agEl("div", "actionGroupOptionList");
for (const r of passiveRules) {
rl.appendChild(_agCard(_agRule(r.sourceName, r.source, p, s), [_agEl("span", "actionGroupSubPill", kL[r.kind] || "Hide Rule")], r.note || r.condition || "", null, "", { hideRuleKind: r.kind }));
}
bEl.appendChild(rl);
}

if (hp.onHideTriggers.length) bEl.appendChild(_agTrigs(hp.onHideTriggers, p, s, "On-Hide Trigger", renderHide, "hideTrigger"));

const st = hp.optInToggles.filter(t => sel.has(t.id));
const cta = _agBtn("swActionUseBtn actionGroupOptionBtn " + (hp.isHiddenNow ? "is-active-end" : "is-primary-choice"), hp.isHiddenNow ? "Clear Hidden" : "Mark Hidden", () => {
d.close();
if (hp.isHiddenNow) {
toggleNamedEffect("Hidden", title || "Hide");
return;
}
const dur = st.find(t => t.durationSpec)?.durationSpec || null;
_agRunWithTurnSlot(boundCtx, zoneKey, () => toggleNamedEffect("Hidden", [title && normalizeName(title) !== "hide" ? title : "Hide", ...st.map(t => t.label)].join(" · "), {
...(source ? { source } : {}),
...(dur ? { durationSpec: dur } : {}),
...(zoneKey ? { turnSlot: zoneKey } : {})
}));
});
bEl.appendChild(_agCard(
_agEl("span", "actionGroupOptionTitle", hp.isHiddenNow ? "Hidden condition is active" : "Roll Stealth at the table, then confirm"),
[],
hp.isHiddenNow
? "Clear Hidden if you are detected or reveal your position."
: ("Stealth " + hp.stealthModDisplay + (st.length ? (" · " + st.map(t => t.label).join("; ")) : "") + " — mark Hidden if your check beats observers’ Passive Perception."),
cta, hp.isHiddenNow ? "is-active" : ""
));
};
renderHide();
}

function openHideAttemptDialog(opts = {}) {
const r = _agRefs(); if (!r) return; const { d, tEl, bEl, cb } = r;
const boundCtx = _agSetup(d, cb, opts.trigger, opts.surfaceCtx);
_renderHideAttemptIntoActionGroupDialog({
dialog: d, titleEl: tEl, bodyEl: bEl, profile: opts.profile, session: opts.session,
title: opts.title || "Hide", zoneLabel: opts.zoneLabel || "Action", zone: opts.zone || "",
boundCtx, source: opts.source || null, onBack: opts.onBack || null
});
_agShow(d, tEl);
}

function _oiCostToneClass(costKind) {
if (costKind === "free") return "is-oi-free";
if (costKind === "objectInteraction") return "is-oi-primary";
return "is-fallback";
}

function openObjectInteractionDialog(profile,session,opts ={}){
if(typeof document==="undefined")return null;
const existing=document.getElementById("objectInteractionDialog");
if(existing&&typeof existing.close==="function")existing.close();
const boundSurfaceCtx=opts.surfaceCtx||(typeof capturePlaySurfaceContext==="function"?capturePlaySurfaceContext():null);
const gmExec=resolveGmExecuteContext(opts.gmExecuteContext??boundSurfaceCtx?.hostAdapter?.gmExecuteContext);
const fallbackFocus =(getElementById("combatCard"))||document.body;
const{dialog,form,body,cancel,confirm}= createModalFrame("Object Interaction",opts.trigger||null,{
size:"reading",
fallbackFocus
});
dialog.id = "objectInteractionDialog";
dialog.dataset.dialogKind="objectInteraction";
if(typeof bindDialogPlaySurfaceContext==="function"){
bindDialogPlaySurfaceContext(dialog,boundSurfaceCtx);
}
body.className="dialogBody";
if(cancel)cancel.hidden=true;
if(confirm){
confirm.type="button";
confirm.textContent="Done";
confirm.className="";
confirm.addEventListener("click",()=>dialog.close());
}
form.addEventListener("submit",ev=>{
ev.preventDefault();
dialog.close();
});
const getLiveActor = () => {
 const live = typeof resolvePlaySurfaceActor === "function" ? resolvePlaySurfaceActor(profile, session) : null;
 const liveProf = live?.profile || profile, liveSess = live?.session || session;
 const pcTe = (!gmExec && liveSess?.playerCombat?.active && liveSess.playerCombat.turnEconomy) ? liveSess.playerCombat.turnEconomy : null;
 return { liveProf, liveSess, liveTe: typeof gmExec?.getTurnEconomy === "function" ? gmExec.getTurnEconomy() : pcTe };
};
const applyStandaloneOiMark = (next, act) => {
 if (gmExec && typeof gmExec.recordObjectInteraction === "function") return;
 const cKind = String(act?.costKind || "");
 let spent = null;
 if (cKind === "free" && act?.ruleKey) {
  spent = consumePlayerCombatSlotIfActive(next, profile, "freeOi", { ruleKey: act.ruleKey });
 } else if (_pcZone(cKind) || cKind === "objectInteraction") {
  spent = consumePlayerCombatSlotIfActive(next, profile, cKind);
 }
 if (!spent) applyStandaloneOiUsage(next, act);
};
const makeGmOiMeta = (act, itemName) => (gmExec ? buildGmOiActionMeta(act, itemName) : null);
const renderBody =()=>{
const{liveProf,liveSess,liveTe}= getLiveActor();
const oi=resolveObjectInteractions(liveProf,liveSess,liveTe);
body.replaceChildren();

const statusStrip = _agEl("div", "castStatusStrip actionGroupStatusStrip");
const oiStatePill = _agEl("span", `actionCostPill actionGroupResPill ${oi.oiUsed ? "is-fallback" : "is-oi-primary"}`, oi.oiUsed ? "Free OI: Used (extra uses Action/Bonus)" : "Free OI: Ready (1/turn)");
oiStatePill.dataset.oiStatus = oi.oiUsed ? "used" : "ready";
statusStrip.appendChild(oiStatePill);
const handsPillText = oi.handLimitsBypassed
 ? `Hands: ${oi.handsUsed} (Bypassed)*`
 : (oi.handCapacityOverridden ? `Hands: ${oi.handsUsed}/${oi.handCapacity}*` : `Hands: ${oi.handsUsed}/${oi.handCapacity}`);
const handsPill = _agEl("span", oi.handCapacityOverridden ? "actionGroupMetaPill is-adjusted" : "actionGroupMetaPill", handsPillText);
handsPill.dataset.oiHands = `${oi.handsUsed}/${oi.handCapacity}`;
if (oi.handCapacityOverridden) handsPill.dataset.oiHandsOverridden = "true";
if (oi.handLimitsBypassed) handsPill.dataset.oiHandsBypassed = "true";
statusStrip.appendChild(handsPill);
if (oi.canDrawTwo) statusStrip.appendChild(_agEl("span", "actionGroupMetaPill", "Draw/Stow 2"));
if (oi.noFreeHandToReload) statusStrip.appendChild(_agEl("span", "actionGroupMetaPill", "No free hand to reload"));
if (oi.freeRulesRemaining > 0) statusStrip.appendChild(_agEl("span", "actionGroupMetaPill", `${oi.freeRulesRemaining} free rule${oi.freeRulesRemaining === 1 ? "" : "s"} ready`));
const mutateOi = (l, f, m) => boundSurfaceCtx?.hostAdapter?.mutate ? boundSurfaceCtx.hostAdapter.mutate(l, f, m) : (boundSurfaceCtx?.mutate ? boundSurfaceCtx.mutate(l, f, m) : update(l, f, m));
const _pcOiUsed = Boolean(liveTe && !gmExec && (liveTe.objectInteractionUsed || Object.keys(liveTe.freeObjectInteractionsUsed || {}).length > 0));
if (!gmExec && _pcOiUsed) {
 const resetBtn = _agBtn("swActionUseBtn", "Reset turn");
 resetBtn.dataset.oiResetTurn = "true";
 resetBtn.addEventListener("click", () => {
  mutateOi("Reset turn object interaction", next => {
   if (next.playerCombat?.active && next.playerCombat.turnEconomy) {
    next.playerCombat.turnEconomy.objectInteractionUsed = false;
    next.playerCombat.turnEconomy.objectInteractionCount = 0;
    next.playerCombat.turnEconomy.freeObjectInteractionsUsed = {};
   }
  });
  renderBody();
 });
 statusStrip.appendChild(resetBtn);
}
body.appendChild(statusStrip);
const eqList=Array.isArray(liveSess?.equipped)?liveSess.equipped:[];
const appendSection =(headingText,rows,sectionKey)=>{
if(!rows.length)return;
body.appendChild(_agEl("h3", "oiSectionHeading", headingText));
const list = _agEl("div", "actionGroupOptionList");
list.dataset.oiSection = sectionKey;
for (const row of rows) {
 const entry = eqList[row.entryIndex] || eqList.find(e => e && row.entryId != null && e.id === row.entryId) || null;
 const itemRuleObj = entry ? itemRule(entry.name, entry) : null;
 const card = _agEl("div", "actionGroupOptionCard oiRowCard");
 card.dataset.oiItem = row.name;
 const main = _agEl("div", "actionGroupOptionMain");
 const head = _agEl("div", "actionGroupOptionHead");
 const titleBtn = _agBtn("ruleLink actionGroupOptionTitle", row.name + (row.quantity > 1 ? ` (${row.equippedQty}/${row.quantity} eq)` : ""));
 titleBtn.addEventListener("click", () => _openItemInfoLazy(row.name, entry || { name: row.name }));
 head.appendChild(titleBtn);
 const badges = _agEl("span", "actionGroupOptionBadges");
 if (row.handsPerUnit > 0) badges.appendChild(_agEl("span", "actionGroupSubPill", row.holdingOneHand ? "1H (held)" : `${row.handsPerUnit}H`));
 else if (row.shieldTier) badges.appendChild(_agEl("span", "actionGroupSubPill", `${row.shieldTier} shield`));
 const primaryAct = row.actions[0];
 if (primaryAct) badges.appendChild(_agEl("span", `actionCostPill ${_oiCostToneClass(primaryAct.costKind)}`, primaryAct.costLabel + (primaryAct.altCostKind === "reaction" ? " / Reaction" : "")));
head.appendChild(badges);
main.appendChild(head);
const notes = row.actions.map(a => a.grantedBy?.name ? { act: a } : (a.operation === "reload" && Number.isFinite(a.loaded) && Number.isFinite(a.reloadCap) ? { text: `Loaded: ${a.loaded}/${a.reloadCap} (${a.costLabel})` } : null)).filter(Boolean);
if (notes.length) {
 const sum = _agEl("div", "actionGroupOptionSummary");
 notes.forEach((n, idx) => {
  if (idx > 0) sum.appendChild(document.createTextNode(" · "));
  if (n.text) sum.appendChild(document.createTextNode(n.text));
  else if (n.act) {
   sum.appendChild(createRuleLink(n.act.grantedBy.name, n.act.grantedBy, { profile: liveProf, session: liveSess }));
   if (n.act.note) sum.appendChild(document.createTextNode(": " + n.act.note));
  }
 });
 main.appendChild(sum);
}
card.appendChild(main);
const right = _agEl("div", "actionGroupOptionRight oiRowActions");
for (const act of row.actions) {
 const isPrimary = act.operation === "draw" || act.operation === "reload" || (act.operation === "regrip" && act.subOperation === "gripTwoHands");
 const btn = _agBtn(`swActionUseBtn actionGroupOptionBtn${isPrimary ? " is-primary-choice" : ""}`, act.label);
 btn.dataset.oiOp = act.operation;
 if (act.subOperation) btn.dataset.oiSubop = act.subOperation;
 btn.dataset.oiCost = act.costKind;
 btn.setAttribute("aria-label", `${act.label} ${row.name} (${act.costLabel})`);
 let disabledReason = "";
 if (act.operation === "draw" || (act.operation === "donOrDoff" && act.subOperation === "don")) {
  const swapConflicts = entry && typeof resolveEquipSwapConflicts === "function" ? resolveEquipSwapConflicts(liveSess, itemRuleObj || entry, { excludeItemId: entry.id }) : [];
  const swapFreed = swapConflicts.reduce((n, c) => n + (itemHandsPerUnit(c, liveProf, liveSess)), 0);
  if (!oi.handLimitsBypassed && act.handsNeeded > 0 && (oi.handsFree + swapFreed) < act.handsNeeded) disabledReason = oi.handsUsed >= oi.handCapacity ? `Hands full (${oi.handsUsed}/${oi.handCapacity})` : `Needs ${act.handsNeeded}H (${oi.handsFree} free)`;
 } else if (act.operation === "reload" && entry) {
  const ws = weaponStats(liveProf, entry, Boolean(liveSess?.rage), liveSess);
  const noFreeHand = act.requiresFreeHand !== false && !oi.noFreeHandToReload && ws && !ws.noFreeHandReload && !weaponHasFreeHand(liveSess, entry, liveProf);
  const stdAmmo = ws && !ws.loadedAmmo ? ws.standardAmmo : null;
  const trackEq = isEquipmentConsumptionTracked(liveSess);
  const ammoCarried = stdAmmo && trackEq ? carriedInventoryCount(liveSess, stdAmmo.ammoName) : 0;
  if (noFreeHand) disabledReason = "Requires a free hand";
  else if (stdAmmo && trackEq && ammoCarried <= 0) disabledReason = `0 ${stdAmmo.ammoName}`;
 } else if (!oi.handLimitsBypassed && act.operation === "regrip" && act.subOperation === "gripTwoHands" && act.canFitInHands === false) {
  disabledReason = (entry ? resolveWeaponHoldingOneHandState(entry, liveProf, liveSess).blockedReason : "") || `Hands full (${oi.handsUsed}/${oi.handCapacity})`;
 }
 if (disabledReason) {
  btn.disabled = true;
  btn.setAttribute("aria-label", `${act.label} ${row.name} (${disabledReason})`);
  right.appendChild(_agEl("span", "actionGroupOptionCue", disabledReason));
 }
btn.addEventListener("click", () => {
 if (btn.disabled || !entry) return;
 const runOiTx = (label, fn) => {
  if (gmExec && gmExec.isSquad && typeof gmExec.recordObjectInteraction === "function") {
   const oiMeta = makeGmOiMeta(act, row.name);
   const sqRes = gmExec.recordObjectInteraction(oiMeta?.objectInteraction || {});
   if (sqRes && sqRes.ok === false) return;
   renderBody();
   return;
  }
  const res = mutateOi(label, next => {
   const t = next.equipped.find(e => e && (entry.id != null ? e.id === entry.id : e.name === entry.name));
   if (fn(t, next) === false) return;
   applyStandaloneOiMark(next, act);
  }, makeGmOiMeta(act, row.name));
  if (res && res.ok === false) return;
  renderBody();
 };
 if (act.operation === "stow" || act.operation === "drop" || (act.operation === "donOrDoff" && act.subOperation === "doff")) {
  const verb = act.operation === "drop" ? "Dropped " : (act.subOperation === "doff" ? "Doffed " : "Stowed ");
  return runOiTx(verb + row.name + (act.operation === "drop" ? " (free)" : ""), t => {
   if (t) setItemEquippedQty(t, act.subOperation === "doff" ? 0 : Math.max(0, (itemEquippedQty(t)) - 1));
  });
 }
 if (act.operation === "draw" || (act.operation === "donOrDoff" && act.subOperation === "don")) {
  const finishDraw = conflicts => {
   const swapped = (conflicts || []).map(c => c.name).filter(Boolean), verb = act.subOperation === "don" ? "Donned " : "Drew ";
   runOiTx(swapped.length ? `${verb}${row.name} (unequipped ${swapped.join(", ")})` : (verb + row.name), (t, next) => {
    if (!t) return false;
    const curEq = itemEquippedQty(t);
    const totalQ = itemStackQuantity(t);
    if (totalQ > 1 && curEq > 0) setItemEquippedQty(t, Math.min(totalQ, curEq + 1));
    else if (typeof equipEquipmentEntry === "function") equipEquipmentEntry(next, t, itemRuleObj);
    else { t.equipped = true; t.equippedQty = Math.max(1, curEq + 1); }
   });
  };
  if (typeof confirmEquipWithSwaps === "function") confirmEquipWithSwaps({ session: liveSess, itemName: row.name, rule: itemRuleObj, excludeItemId: entry.id, trigger: btn, onConfirm: finishDraw });
  else finishDraw([]);
  return;
 }
 if (act.operation === "switchMode") {
  const ws = weaponStats(liveProf, entry, Boolean(liveSess?.rage), liveSess);
  const ts = ws?.switchSpec?.types || [];
  return runOiTx(`Switched ${row.name} damage mode`, t => {
   if (t && ts.length) { const i = ts.indexOf(ws?.switchActiveType); t.switchMode = !ws?.switchActive ? ts[0] : (i >= 0 && i + 1 < ts.length ? ts[i + 1] : false); }
  });
 }
 if (act.operation === "modalSwitch") {
  const modesLen = Array.isArray(act.modes) ? act.modes.length : 0;
  return runOiTx(`Switched ${row.name} mode`, t => { if (t && modesLen > 1) t.modalIndex = ((Number(t.modalIndex) || 0) + 1) % modesLen; });
 }
 if (act.operation === "interlockingToggle") {
  const wasDetached = Boolean(entry.detached || entry.interlockingDetached);
  return runOiTx((wasDetached ? "Reattached " : "Detached ") + row.name, t => { if (t) { t.detached = !wasDetached; delete t.interlockingDetached; } });
 }
 if (act.operation === "regrip") {
  if (typeof act.targetHoldingOneHand === "boolean") {
   const h1 = act.targetHoldingOneHand;
   return runOiTx(h1 ? `Held ${row.name} in 1 hand` : `Gripped ${row.name} with 2 hands`, t => { if (t) t.holdingOneHand = h1; });
  }
  const ws = weaponStats(liveProf, entry, Boolean(liveSess?.rage), liveSess);
  const nextTwoH = !(ws ? ws.useTwoHands : Boolean(entry.twoHanded));
  return runOiTx(`Switched ${row.name} grip (${nextTwoH ? "2H" : "1H"})`, t => { if (t) t.twoHanded = nextTwoH; });
 }
 if (act.operation === "reload") {
  const ws = weaponStats(liveProf, entry, Boolean(liveSess?.rage), liveSess);
  const cap = Number(act.reloadCap) || Number(ws?.effectiveReload) || 0, loadedNow = Number.isFinite(act.loaded) ? act.loaded : 0;
  const stdAmmo = ws && !ws.loadedAmmo ? ws.standardAmmo : null;
  const trackEq = isEquipmentConsumptionTracked(liveSess);
  const ammoNeed = stdAmmo ? (stdAmmo.perShot ? Math.max(1, cap - loadedNow) : 1) : 0;
  const ammoCarried = stdAmmo && trackEq ? carriedInventoryCount(liveSess, stdAmmo.ammoName) : 0;
  const ammoSpend = stdAmmo && trackEq && ammoCarried > 0 ? Math.min(ammoNeed, ammoCarried) : 0;
  const loadTarget = stdAmmo && trackEq && stdAmmo.perShot && ammoSpend > 0 ? Math.min(cap, loadedNow + ammoSpend) : cap;
  return runOiTx(`Reloaded ${row.name}${ammoSpend > 0 ? ` (−${ammoSpend} ${stdAmmo.ammoName})` : ""}`, (t, next) => {
   if (t) { setWeaponLoadedShots(t, ws?.modalModeName || "", loadTarget); if (t.loaded !== undefined) t.loaded = loadTarget; }
   if (ammoSpend > 0) consumeInventoryItem(next, stdAmmo.ammoName, ammoSpend);
  });
 }
});
right.appendChild(btn);
}
card.appendChild(right);
list.appendChild(card);
}
body.appendChild(list);
};
appendSection("Equipped Gear",oi.sections.equipped||[],"equipped");
appendSection("Carried Inventory",oi.sections.carried||[],"carried");
let hasUseObj = false;
if (typeof renderOiUseAnObjectSection === "function") hasUseObj = Boolean(renderOiUseAnObjectSection(body, { liveProf, liveSess, liveTe, boundSurfaceCtx, gmExec, dialog, trigger: opts.trigger || null }));
else ensureConsumablesLoaded().then(ok => { if (ok && dialog.open) renderBody(); });
if (oi.sections.features?.length) {
 body.appendChild(_agEl("h3", "oiSectionHeading", "Interaction Rules & Triggers"));
 const fList = _agEl("div", "actionGroupOptionList");
 fList.dataset.oiSection = "features";
 for (const fRow of oi.sections.features) {
  const card = _agEl("div", "actionGroupOptionCard"), main = _agEl("div", "actionGroupOptionMain"), head = _agEl("div", "actionGroupOptionHead");
  head.appendChild(fRow.source ? createRuleLink(fRow.name, fRow.source, { className: "actionGroupOptionTitle", profile: liveProf, session: liveSess }) : _agEl("span", "actionGroupOptionTitle", fRow.name));
  head.appendChild(_agEl("span", `actionCostPill ${_oiCostToneClass(fRow.costKind)}`, fRow.costLabel + (fRow.maxUses != null ? ` · ${fRow.remainingUses}/${fRow.maxUses}` : "")));
  main.appendChild(head);
  if (fRow.note) main.appendChild(_agEl("div", "actionGroupOptionSummary", fRow.note));
  card.appendChild(main);
  fList.appendChild(card);
 }
 body.appendChild(fList);
}
if (oi.totalCount === 0 && !hasUseObj) body.appendChild(_agEl("p", "muted", "No equipped or carried gear available for object interactions."));
};
renderBody();
dialog.showModal();
return dialog;
}

function renderObjectInteractionTrigger(profile, session, ctx) {
const freeTarget = ctx?.zones?.freeTarget || ctx?.freeTarget || null;
if (!freeTarget || !profile || !session) return;
const surf = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null;
const gmExec = resolveGmExecuteContext(surf?.hostAdapter?.gmExecuteContext);
const turnEcon = typeof gmExec?.getTurnEconomy === "function" ? gmExec.getTurnEconomy() : null;
const oi = resolveObjectInteractions(profile, session, turnEcon);
if (!oi || oi.totalCount <= 0) return;

const handsPart = oi.handLimitsBypassed
? ("Hands " + oi.handsUsed + " (Bypassed)*")
: ("Hands " + oi.handsUsed + "/" + oi.handCapacity + (oi.handCapacityOverridden ? "*" : ""));
const parts = [
oi.oiUsed ? "Free OI used" : "1 free / turn",
handsPart
];
if (oi.canDrawTwo) parts.push("Draw/Stow 2");
if (oi.freeRulesRemaining > 0) parts.push(oi.freeRulesRemaining + " free rule" + (oi.freeRulesRemaining === 1 ? "" : "s"));

const handsDetail = oi.handLimitsBypassed
? (oi.handsUsed + " used (hand limits bypassed)")
: (oi.handsUsed + " / " + oi.handCapacity + " used" + (oi.handCapacityOverridden ? (" (override; RAW " + oi.rawHandCapacity + ")") : ""));
const row = actionEntry(freeTarget, "Object Interaction", parts.join(" · "), {
actionId: "object-interaction",
useLabel: "Open",
details: () => showInfo("Object Interaction", [
["Timing", "1 free / turn (extra uses Action or Bonus Action)"],
["Hands", handsDetail],
["Rules", "Player's Handbook · Chapter 9: Combat — Other Activity on Your Turn"]
], "You can interact with one object or feature of the environment for free during either your move or your action (drawing or stowing a weapon, switching weapon modes, toggling interlocking, or executing OI-eligible reloads). A second interaction requires your Action (Use an Object) or Bonus Action where permitted."),
use: ev => openObjectInteractionDialog(profile, session, { trigger: ev?.currentTarget || null, surfaceCtx: surf, gmExecuteContext: gmExec })
});
if (row && row.dataset) {
row.dataset.objectInteractionTrigger = "true";
row.dataset.oiUsed = String(Boolean(oi.oiUsed));
}
}


/* ---------- Pass M7p.47c: Player Sheet In-Place Initiative Bar Lazy Stub ---------- */
let _playerInitStubLoading = false;
function renderPlayerInitiativeBar(profile, session) {
  if (typeof document === "undefined") return;
  if (typeof renderPlayerInitiativeBarImpl === "function") {
    renderPlayerInitiativeBarImpl(profile, session);
    return;
  }
  const activeSurface = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null;
  if (activeSurface && !activeSurface.hostAdapter?.showInitiativeBar) return;
  if (profile?.isCompanion) return;
  const actionsPane = document.getElementById("actionsPane");
  if (!actionsPane) return;
  const refNode = document.getElementById("actionRestriction") || actionsPane.firstChild;
  let bar = document.getElementById("playerInitBar");
  if (!bar) {
    bar = document.createElement("section");
    bar.id = "playerInitBar";
    bar.className = "gmTurnControlBar";
    bar.setAttribute("aria-label", "Combat initiative turn controls");
    actionsPane.insertBefore(bar, refNode);
  }
  let banner = document.getElementById("playerTurnPromptBanner");
  if (!banner) {
    banner = document.createElement("section");
    banner.id = "playerTurnPromptBanner";
    banner.className = "gmTurnControlBar";
    banner.setAttribute("aria-label", "Turn triggers and prompts");
    banner.hidden = true;
    actionsPane.insertBefore(banner, refNode);
  }
  if (!profile || !session) {
    bar.hidden = true;
    bar.replaceChildren();
    banner.hidden = true;
    banner.replaceChildren();
    return;
  }
  const ensureBoth = () => Promise.all([
    typeof ensurePlaySurfaceLoaded === "function" ? ensurePlaySurfaceLoaded() : Promise.resolve(),
    typeof ensureTurnEconomyLoaded === "function" ? ensureTurnEconomyLoaded() : Promise.resolve()
  ]);
  if (session.playerCombat?.active) {
    if (!_playerInitStubLoading) {
      _playerInitStubLoading = true;
      ensureBoth().finally(() => {
        _playerInitStubLoading = false;
        if (typeof render === "function") render();
      });
    }
    return;
  }
  bar.hidden = false;
  bar.dataset.initState = "idle";
  bar.replaceChildren();
  banner.hidden = true;
  banner.replaceChildren();
  const row = document.createElement("div");
  row.className = "gmTurnStatusLine";
  const lbl = document.createElement("span");
  lbl.className = "muted";
  lbl.textContent = "Combat Turn";
  const enterBtn = document.createElement("button");
  enterBtn.type = "button";
  enterBtn.id = "playerEnterInitBtn";
  enterBtn.textContent = "Enter Initiative";
  enterBtn.addEventListener("click", () => {
    ensureBoth().then(() => {
      openEnterInitiativeDialog({ profile, session, trigger: enterBtn });
    }).catch(() => {});
  });
  row.append(lbl, enterBtn);
  bar.append(row);
}

function renderActions(profile, session) {
renderPlayerInitiativeBar(profile, session);
const action = getElementById("actions");
const bonus = getElementById("bonus");
const reaction = getElementById("reaction");
const free = getElementById("freeTriggers");
const freeWrap = getElementById("freeTriggersWrap");
const restrictionEl = getElementById("actionRestriction");
for (const node of [action, bonus, reaction, free].filter(Boolean)) node.replaceChildren();
if (!profile || !session) {
if (restrictionEl) restrictionEl.textContent = "";
if (freeWrap && free) freeWrap.hidden = true;
return;
}
if (profile.isStatblock && typeof renderStatblockActions === "function") {
renderStatblockActions(profile, session);
renderItemUseRuleActions(profile, session, { action, bonus, reaction, free, freeTarget: free || action });
renderObjectInteractionTrigger(profile, session, { free, freeTarget: free || action });
globalThis.renderReadiedActionReactionRow?.(profile, session, { reaction });
if (freeWrap && free) freeWrap.hidden = !free.childElementCount;
globalThis.applyPlayerInitiativeActionFilter?.(profile, session, { action, bonus, reaction, free, freeWrap });
return;
}
const ctx = _buildActionsRenderContext(profile, session, { action, bonus, reaction, free, freeTarget: free || action });
if (restrictionEl) restrictionEl.textContent = _actionRestrictionText(profile, session, ctx.c, ctx.blocked);

const prevActionRegistry = _activeRenderedActionRegistry;
_activeRenderedActionRegistry = ctx.renderedActions;
try {
renderWeaponAndShieldActions(profile, session, ctx);
renderPowerCastingActions(profile, session, ctx);
renderClassFeatureActions(profile, session, ctx);
renderConsumableActions(profile, session, ctx);
renderItemUseRuleActions(profile, session, ctx);
renderManeuverActions(profile, session, ctx);
renderLightsaberFormActions(profile, session, ctx);
renderCombatOptionActions(profile, session, ctx);
renderSpeciesAndArchetypeActions(profile, session, ctx);
renderClassLimitedUseActions(profile, session, ctx);
renderFeatCombatActions(profile, session, ctx);
renderOffhandAndOpportunityActions(profile, session, ctx);
renderUnifiedEffectActions(profile, session, ctx);
renderObjectInteractionTrigger(profile, session, ctx);
if (typeof renderAnimatedWeaponAttackActions === "function") renderAnimatedWeaponAttackActions(profile, session, ctx);
else if ((session?.effects || []).some(e => e?.animatedWeapons?.length) && typeof ensureAnimatedWeaponPickerLoaded === "function") ensureAnimatedWeaponPickerLoaded().then(() => typeof render === "function" && render());
} finally {
_activeRenderedActionRegistry = prevActionRegistry;
}

globalThis.renderReadiedActionReactionRow?.(profile, session, { reaction });
if (freeWrap && free) freeWrap.hidden = !free.childElementCount;
globalThis.applyPlayerInitiativeActionFilter?.(profile, session, { action, bonus, reaction, free, freeWrap });
}
function pips(resource, value, max, cls = "", labelOverride = "", opts = {}) {
const humanLabel = labelOverride || resourceLabels[resource] || resource;
const forceTone = opts?.forceAlignmentTone ? String(opts.forceAlignmentTone) : "";
const u = opts?.unit ? " " + String(opts.unit).trim() : "";
if (max > 10) {
const root = _agEl("div", "resourcePoolControls");
for (const delta of [-5, -1, 1, 5]) {
const target = clamp(value + delta, 0, max);
const text = delta > 0 ? "+" + delta : "−" + Math.abs(delta);
const btn = collectionButton(root, text, (delta > 0 ? "Add " : "Spend ") + Math.abs(delta) + u + " " + humanLabel, "resource", resource);
btn.dataset.value = String(target);
btn.disabled = target === value;
}
return root;
}
const root = _agEl("div", "pips");
if (forceTone) root.dataset.forceAlignment = forceTone;
root.setAttribute("role", "group");
root.setAttribute("aria-label", humanLabel + " charges (" + value + " of " + max + u + ")");
for (let index = 1; index <= max; index++) {
const isFilled = index <= value;
const next = index === value ? index - 1 : index;
const title = "Set " + humanLabel + " to " + next + " of " + max + u;
const button = collectionButton(root, "", title, "resource", resource);
button.title = (isFilled ? "Filled · " : "Empty · ") + title;
button.className = ["pip", isFilled ? "on" : "", cls].filter(Boolean).join(" ");
if (forceTone) button.dataset.forceAlignment = forceTone;
button.setAttribute("aria-pressed", String(isFilled));
button.dataset.value = next;
}
return root;
}
function resourceMicroIconKey(resId) {
if (resId === "forcePoints") {
const f = typeof document !== "undefined" ? String(document.documentElement?.dataset?.faction || "") : "";
return (f === "sith" || f === "sith-empire" || f === "inquisitorius") ? "holocronSith" : "holocronJedi";
}
if (resId === "techPoints") return "techCog";
if (resId === "superiority") return "superiorityDie";
return "";
}
function _appendResourceLabelNode(nameEl, label, source, profile, session) {
const display = String(label || "").trim();
if (!display) return;
if (source) {
nameEl.append(createRuleLink(display, source, { className: "resourceNameLink", profile, session }));
return;
}
nameEl.append(document.createTextNode(display));
}
function manaResourceBlock(parent, res, tempRes, opts = {}) {
const isForce = res.id === "forcePoints";
const isFocus = res.id === "focus";
const isSup = res.id === "superiority";
const kindCls = isForce ? "is-force" : isFocus ? "is-focus" : isSup ? "is-superiority" : "is-tech";
const unit = isForce ? "FP" : isFocus ? "Focus" : isSup ? "Dice" : "TP";
const forceTone = isForce ? (opts.forceAlignmentTone || "light") : "";
const block = appendText(parent, "div", "");
block.className = "resourceManaBlock " + kindCls;
block.dataset.resourceBlock = res.id;
if (isForce && forceTone) block.dataset.forceAlignment = forceTone;

const head = appendText(block, "div", "");
head.className = "resourceManaHead";
const nameEl = appendText(head, "span", "");
nameEl.className = "resourceName";
_appendResourceLabelNode(nameEl, res.label, opts.source || res.source || null, opts.profile, opts.session);
const poolIconKey = resourceMicroIconKey(res.id);
if (poolIconKey) {
prependUiIcon(nameEl, poolIconKey, { className: "swUiIcon--resource", hostClass: "has-ui-icon" });
}
const rCode = isForce ? "LR" : "SR";
const rTag = appendText(nameEl, "small", rCode);
rTag.className = "resourceRecharge";
const _resSurf = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null;
if (res.overridable && (!_resSurf || _resSurf.hostAdapter?.allowStatOverride) && typeof openResourceMaxOverrideDialog === "function") {
const cntBtn = appendText(head, "button", res.value + " / " + res.max + " " + unit + (res.manualMax ? " *" : ""));
cntBtn.type = "button";
cntBtn.className = "resourceCount resourceMaxBtn" + (res.manualMax ? " is-adjusted" : "");
cntBtn.setAttribute("aria-label", "Override " + res.label + " maximum (" + res.value + " of " + res.max + ")");
cntBtn.addEventListener("click", ev => openResourceMaxOverrideDialog(res.id, ev.currentTarget));
} else {
appendText(head, "b", res.value + " / " + res.max + " " + unit).className = "resourceCount";
}

const bar = appendText(block, "div", "");
bar.className = "manaBar " + kindCls;
if (isForce && forceTone) bar.dataset.forceAlignment = forceTone;
const fill = appendText(bar, "i", "");
fill.style.width = (res.max > 0 ? Math.min(100, (res.value / res.max) * 100) : 0) + "%";

const tempRed = Number(res.tempMaxReduction) || 0;
if (tempRed > 0) {
block.dataset.tempMaxReduction = String(tempRed);
const reds = Array.isArray(res.tempMaxReductions) ? res.tempMaxReductions : [];
const untilSet = new Set(reds.map(r => r && r.until).filter(Boolean));
const untilTxt = untilSet.size === 1
? (untilSet.has("short") ? "until short rest" : "until long rest")
: "until rest";
const srcs = [...new Set(reds.map(r => r && r.source).filter(Boolean))];
const baseTxt = Number.isFinite(res.baseMax) ? (" (base " + res.baseMax + ")") : "";
const noteEl = appendText(
block,
"div",
"Max −" + tempRed + " " + untilTxt + baseTxt + (srcs.length ? (" · " + srcs.join(", ")) : "")
);
noteEl.className = "resourceMaxReductionNote";
}

if (tempRes && tempRes.value > 0) {
const tempWrap = appendText(block, "div", "");
tempWrap.className = "resourceTempWrap";
const tempHead = appendText(tempWrap, "div", "");
tempHead.className = "resourceTempHead";
appendText(tempHead, "span", (isForce ? "Temporary Force: " : "Temporary Tech: ") + tempRes.value);
const tCtrl = appendText(tempHead, "div", "");
tCtrl.className = "resourceTempControls";
const dec = collectionButton(tCtrl, "−1", "Spend 1 " + tempRes.label, "resource", tempRes.id);
dec.dataset.value = String(Math.max(0, tempRes.value - 1));
const clr = collectionButton(tCtrl, "Clear", "Clear " + tempRes.label, "resource", tempRes.id);
clr.dataset.value = "0";
const tBar = appendText(tempWrap, "div", "");
tBar.className = "manaBar is-temp " + kindCls;
if (isForce && forceTone) tBar.dataset.forceAlignment = forceTone;
const tFill = appendText(tBar, "i", "");
tFill.style.width = Math.min(100, (tempRes.value / Math.max(1, res.max)) * 100) + "%";
}

const controls = appendText(block, "div", "");
controls.className = "resourcePoolControls";
for (const delta of [-5, -1, 1, 5]) {
const target = clamp(res.value + delta, 0, res.max);
const text = delta > 0 ? "+" + delta : "−" + Math.abs(delta);
const btn = collectionButton(controls, text, (delta > 0 ? "Add " : "Spend ") + Math.abs(delta) + " " + res.label, "resource", res.id);
btn.dataset.value = String(target);
btn.disabled = target === res.value;
}
}
function resourceRow(parent, id, label, value, max, cls = "", recharge = "", opts = {}) {
const row = appendText(parent, "div", "");
const isPool = max > 10;
const isWrapped = !isPool && (max >= 5 || (max >= 3 && String(label || "").length > 18));
const forceTone = String(opts?.forceAlignmentTone || "");
const unit = String(opts?.unit || "").trim(), uSuf = unit ? " " + unit : "", rNote = String(opts?.rechargeNote || "").trim();
row.className = isPool ? "resourceRow resourcePoolRow" : isWrapped ? "resourceRow resourceWrappedPips" : "resourceRow";
row.dataset.resourceId = id;
if (forceTone) row.dataset.forceAlignment = forceTone;
const nameEl = appendText(row, "div", "");
nameEl.className = "resourceName";
_appendResourceLabelNode(nameEl, label, opts?.source || null, opts?.profile, opts?.session);
const ik = resourceMicroIconKey(id);
if (ik) prependUiIcon(nameEl, ik, { className: "swUiIcon--resource", hostClass: "has-ui-icon" });
const rCode = recharge === "short" ? "SR" : (recharge === "long" || recharge === "long-half") ? "LR" : recharge === "dawn" ? "Dawn" : recharge === "timed" ? "Timed" : (recharge === "trigger" || recharge === "effect" || recharge === "zeroMove" || recharge === "turn" || recharge === "special") ? "Trigger" : "";
if (rCode) appendText(nameEl, "small", rCode).className = "resourceRecharge";
if (rNote && (recharge === "timed" || opts?.restRestore) && !String(label || "").includes(rNote)) {
const nEl = appendText(nameEl, "div", rNote);
nEl.className = "muted";
nEl.dataset.resourceRechargeNote = "true";
}
const _rowSurf = globalThis.getActivePlaySurface?.() || null;
const cnt = value + "/" + max + uSuf;
const appendCount = () => {
if (opts.overridable && (!_rowSurf || _rowSurf.hostAdapter?.allowStatOverride) && globalThis.openResourceMaxOverrideDialog) {
const btn = appendText(row, "button", cnt + (opts.manualMax ? " *" : ""));
btn.type = "button";
btn.className = "resourceCount resourceMaxBtn" + (opts.manualMax ? " is-adjusted" : "");
btn.setAttribute("aria-label", "Override " + label + " maximum (" + value + " of " + max + uSuf + ")");
btn.addEventListener("click", ev => openResourceMaxOverrideDialog(id, ev.currentTarget));
} else appendText(row, "b", cnt).className = "resourceCount";
};
const p = pips(id, value, max, cls, label, { ...(forceTone ? { forceAlignmentTone: forceTone } : {}), ...(unit ? { unit } : {}) });
if (isPool || isWrapped) { appendCount(); row.append(p); } else { row.append(p); appendCount(); }
}
function _adjustInventoryResourceQty(entry, delta, surfaceCtx) {
if (!entry || !delta) return;
if (surfaceCtx && surfaceCtx.hostAdapter && !surfaceCtx.hostAdapter.allowMutation) return;
const itemName = entry.name || "item";
const label = delta > 0 ? ("Added 1 " + itemName) : ("Removed 1 " + itemName);
const applyChange = next => {
if (!next || !Array.isArray(next.equipped)) return;
const normFn = normalizeName;
const found = (entry.itemId ? next.equipped.find(e => e && String(e.id || "") === String(entry.itemId)) : null)
|| next.equipped.find(e => e && !e.stored && normFn(e.name) === normFn(itemName));
if (!found) return;
const curQty = Math.max(1, Number(found.quantity !== undefined ? found.quantity : found.qty) || 1);
if (delta > 0) {
found.quantity = curQty + delta;
} else if (curQty + delta >= 1) {
found.quantity = curQty + delta;
if (typeof normalizeEquipmentEntry === "function") normalizeEquipmentEntry(found);
} else {
next.equipped = next.equipped.filter(e => e !== found);
}
};
if (surfaceCtx?.hostAdapter && typeof surfaceCtx.hostAdapter.mutate === "function") surfaceCtx.hostAdapter.mutate(label, applyChange);
else if (surfaceCtx?.mutate) surfaceCtx.mutate(label, applyChange);
else update(label, applyChange);
}
function _renderInventoryResourceItems(root, invRes, profile, session, activeSurf) {
const allowMut = !(activeSurf && activeSurf.hostAdapter && !activeSurf.hostAdapter.allowMutation);
for (const group of invRes.groups || []) {
const grpEl = appendText(root, "div", "");
grpEl.className = "resourceInvGroup";
grpEl.dataset.invGroup = group.id;
const headEl = appendText(grpEl, "h3", "");
headEl.className = "resourceInvGroupHead";
headEl.append(document.createTextNode(group.label));
appendText(headEl, "span", String(group.totalItems)).className = "resourceInvGroupCount muted";

for (const entry of group.items || []) {
const row = appendText(grpEl, "div", "");
row.className = "resourceInvRow";
row.dataset.invResId = entry.id;
row.dataset.invItemId = entry.itemId || "";
row.dataset.invGroup = entry.group;

const lead = appendText(row, "div", "");
lead.className = "resourceInvLead";
const nameEl = appendText(lead, "span", "");
nameEl.className = "resourceName";
_appendResourceLabelNode(nameEl, entry.name, entry.source || null, profile, session);

const metaParts = [];
if (entry.uses) {
metaParts.push({ text: entry.uses.current + "/" + entry.uses.max + " " + (entry.uses.label || "uses"), warn: entry.uses.current <= 0 });
}
if (entry.charges) {
metaParts.push({ text: entry.charges.current + "/" + entry.charges.max + " charges", warn: entry.charges.current <= 0 });
}
if (entry.consumesItem) {
const fuelCnt = Number(entry.fuelAvailable) || 0;
metaParts.push({
text: fuelCnt > 0 ? ("Fuel: " + fuelCnt + " " + entry.consumesItem.name) : ("No " + entry.consumesItem.name),
warn: fuelCnt <= 0
});
}
if (metaParts.length) {
const metaEl = appendText(lead, "div", "");
metaEl.className = "resourceInvMeta muted";
metaParts.forEach((part, idx) => {
if (idx > 0) metaEl.append(document.createTextNode(" · "));
const span = appendText(metaEl, "span", part.text);
if (part.warn) span.className = "is-warn";
});
}

const ctrl = appendText(row, "div", "");
ctrl.className = "resourceInvControls";

const stepper = appendText(ctrl, "div", "");
stepper.className = "invQtyStepper resourceInvStepper";
stepper.setAttribute("role", "group");
stepper.setAttribute("aria-label", "Quantity for " + entry.name);

const decBtn = appendText(stepper, "button", "−");
decBtn.type = "button";
decBtn.className = "qtyBtn invQtyBtn resourceInvQtyBtn";
decBtn.dataset.invQtyDelta = "-1";
decBtn.setAttribute("aria-label", "Decrease quantity of " + entry.name);
decBtn.disabled = !allowMut;
decBtn.addEventListener("click", () => _adjustInventoryResourceQty(entry, -1, activeSurf));

const qtyVal = appendText(stepper, "span", String(entry.quantity));
qtyVal.className = "invQtyVal";
qtyVal.setAttribute("aria-label", "Quantity " + entry.quantity);

const incBtn = appendText(stepper, "button", "+");
incBtn.type = "button";
incBtn.className = "qtyBtn invQtyBtn resourceInvQtyBtn";
incBtn.dataset.invQtyDelta = "1";
incBtn.setAttribute("aria-label", "Increase quantity of " + entry.name);
incBtn.disabled = !allowMut;
incBtn.addEventListener("click", () => _adjustInventoryResourceQty(entry, 1, activeSurf));

if (entry.canUse && (entry.itemId || entry.hasItemUseRule) && (entry.hasItemUseRule || globalThis.openConsumableDialog)) {
const useBtn = appendText(ctrl, "button", "Use");
useBtn.type = "button";
useBtn.className = "resourceInvUseBtn";
useBtn.setAttribute("aria-label", (entry.useVerb || "Use") + " " + entry.name);
useBtn.disabled = !allowMut;
if (entry.hasItemUseRule) {
useBtn.dataset.itemUseTrigger = "true";
useBtn.addEventListener("click", ev => {
const trig = ev.currentTarget;
ensureItemUsageLoaded().then(() => {
if (typeof openItemUsageModal === "function") openItemUsageModal(entry.itemId || entry.name, { trigger: trig, surfaceCtx: activeSurf });
});
});
} else {
useBtn.addEventListener("click", ev => {
const opts = activeSurf
? { actor: { profile: activeSurf.profile, session: activeSurf.session }, hostAdapter: activeSurf.hostAdapter }
: {};
openConsumableDialog(entry.itemId, ev.currentTarget, opts);
});
}
}
}
}
}
function renderResources(profile, session) {
const root = getElementById("resourceRows");
if (!root) return;
root.replaceChildren();
const tabsEl = getElementById("resourceTabs");
const resSection = getElementById("resources");
const activeSurf = globalThis.getActivePlaySurface?.() || null;

const allRes = characterResources(profile, session);
const tempForceRes = allRes.find(r => r.id === "tempForce");
const tempTechRes = allRes.find(r => r.id === "tempTech");
const hasForcePool = allRes.some(r => r.id === "forcePoints");
const hasTechPool = allRes.some(r => r.id === "techPoints");
const forceTone = resolveActorForceAlignmentTone(profile, session);

const visibleFeatureRes = allRes.filter(res => {
if (res.restOnly) return false;
if (res.id === "tempForce" && (hasForcePool || res.value <= 0)) return false;
if (res.id === "tempTech" && (hasTechPool || res.value <= 0)) return false;
return true;
});

const invRes = characterInventoryResources(profile, session);
const hasInvItems = invRes.totalItems > 0;

const requestedTab = resSection?.dataset?.resourceTab === "items" ? "items" : "features";
const activeTab = hasInvItems ? requestedTab : "features";
if (resSection) resSection.dataset.resourceTab = activeTab;

if (tabsEl) {
tabsEl.classList.add("combatTabs");
tabsEl.replaceChildren();
if (!hasInvItems) {
tabsEl.hidden = true;
} else {
tabsEl.hidden = false;
const tabDefs = [
{ key: "features", label: "Features" },
{ key: "items", label: "Items" }
];
const activateTab = (nextKey, focusAfter = false) => {
if (resSection) resSection.dataset.resourceTab = nextKey;
const run = () => {
renderResources(profile, session);
const nextBtn = getElementById("resourceTabs")?.querySelector('[data-resource-tab="' + nextKey + '"]');
if (focusAfter && nextBtn) nextBtn.focus();
if (nextBtn) triggerAurebeshDecodeFlash(nextBtn, { cooldownMs: 0 });
};
if (activeSurf && globalThis.withPlaySurfaceContext) withPlaySurfaceContext(activeSurf, run);
else run();
};
const tabBtns = [];
for (const td of tabDefs) {
const isSel = td.key === activeTab;
const btn = appendText(tabsEl, "button", td.label);
btn.type = "button";
btn.className = "resourceTabBtn";
btn.setAttribute("role", "tab");
btn.setAttribute("aria-selected", String(isSel));
btn.setAttribute("tabindex", isSel ? "0" : "-1");
btn.dataset.resourceTab = td.key;
if (tabsEl.id) btn.id = tabsEl.id + "-" + td.key;
if (root.id) btn.setAttribute("aria-controls", root.id);
btn.addEventListener("click", () => {
if (td.key === activeTab) return;
activateTab(td.key, true);
});
btn.addEventListener("keydown", ev => {
if (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft" && ev.key !== "Home" && ev.key !== "End") return;
ev.preventDefault();
const idx = tabDefs.findIndex(d => d.key === td.key);
let nextIdx = idx;
if (ev.key === "ArrowRight") nextIdx = (idx + 1) % tabDefs.length;
else if (ev.key === "ArrowLeft") nextIdx = (idx - 1 + tabDefs.length) % tabDefs.length;
else if (ev.key === "Home") nextIdx = 0;
else if (ev.key === "End") nextIdx = tabDefs.length - 1;
if (nextIdx !== idx) activateTab(tabDefs[nextIdx].key, true);
});
tabBtns.push(btn);
}
const activeBtn = tabBtns.find(b => b.dataset.resourceTab === activeTab);
if (activeBtn && activeBtn.id) root.setAttribute("aria-labelledby", activeBtn.id);
}
}

root.setAttribute("role", "tabpanel");
root.dataset.activeResourceTab = activeTab;

if (activeTab === "items" && hasInvItems) {
_renderInventoryResourceItems(root, invRes, profile, session, activeSurf);
} else {
for (const res of visibleFeatureRes) {
if (res.restOnly) continue;
if (res.id === "forcePoints") {
manaResourceBlock(root, res, tempForceRes, { forceAlignmentTone: forceTone, source: res.source || null, profile, session });
} else if (res.id === "techPoints") {
manaResourceBlock(root, res, tempTechRes, { source: res.source || null, profile, session });
} else if (res.id === "focus" || (res.id === "superiority" && res.max > 10)) {
manaResourceBlock(root, res, null, { source: res.source || null, profile, session });
} else {
const isForcePip = res.powerType === "force";
const pipKindCls = isForcePip ? "is-force-pip" : res.powerType === "tech" ? "is-tech-pip" : "";
resourceRow(root, res.id, res.label, res.value, res.max, pipKindCls, res.resetOn || res.recharge || (String(res.id).startsWith('effCharge:') ? 'trigger' : ''), { overridable: Boolean(res.overridable), manualMax: Number(res.manualMax) || 0, source: res.source || null, unit: res.unit || "", rechargeNote: res.note || "", restRestore: res.restRestore || null, profile, session, ...(isForcePip ? { forceAlignmentTone: forceTone } : {}) });
}
}
if (!root.children.length) {
appendText(root, "p", "No finite rest resources — spend Hit Dice via Short rest.").className = "muted";
}
}
renderDeathPips(profile, session);
}
function renderDeathPips(profile, session) {
  const death = getElementById("deathPips");
  if (!death) return;
  death.replaceChildren();
  const usesDeathSaves = actorUsesDeathSaves(profile, session);
  const deathWrap = getElementById("death");
  const deathHead = deathWrap ? deathWrap.querySelector(".actionColHead") : null;
  if (deathWrap) {
    deathWrap.dataset.zeroHpMode = usesDeathSaves ? "death-saves" : (session.knockedOut ? "knocked-out" : "dead");
  }
  if (deathHead) {
    deathHead.hidden = !usesDeathSaves;
  }
  if (!usesDeathSaves) {
    const _activeSurf = globalThis.getActivePlaySurface?.() || null;
    const canMutate = !_activeSurf || !_activeSurf.hostAdapter || _activeSurf.hostAdapter.allowMutation !== false;
    const isKnockedOut = Boolean(session?.knockedOut);
    const row = appendText(death, "div", "");
    row.className = "swActionRow";
    row.dataset.zeroHpStatus = isKnockedOut ? "knocked-out" : "dead";
    const info = appendText(row, "div", "");
    info.className = "rowStatic";
    const title = appendText(info, "b", isKnockedOut ? "Knocked unconscious (0 HP)" : "Dead (0 HP)");
    if (!isKnockedOut) title.className = "danger";
    const sub = appendText(
      info,
      "div",
      isKnockedOut ? "Unconscious at 0 HP (non-lethal knockout)" : "0 HP · Non-death-save statblock"
    );
    sub.className = "muted";
    const actions = appendText(row, "div", "");
    actions.className = "swActionRight";
    const toggleBtn = appendText(actions, "button", isKnockedOut ? "Mark dead" : "Knock out");
    toggleBtn.type = "button";
    toggleBtn.className = "swActionUseBtn";
    toggleBtn.dataset.zeroHpToggle = "true";
    toggleBtn.setAttribute(
      "aria-label",
      isKnockedOut ? "Mark dead (0 HP)" : "Mark knocked unconscious (0 HP)"
    );
    if (!canMutate) {
      toggleBtn.disabled = true;
      toggleBtn.setAttribute("aria-disabled", "true");
    }
    toggleBtn.addEventListener("click", () => {
      if (!canMutate) return;
      const label = isKnockedOut ? "Marked dead (0 HP)" : "Marked knocked unconscious (0 HP)";
      const mutate = next => {
        next.knockedOut = !isKnockedOut;
      };
      if (_activeSurf && typeof _activeSurf.mutate === "function") {
        _activeSurf.mutate(label, mutate);
      } else {
        update(label, mutate);
      }
    });
    return;
  }
  const hpEffDeath = resolveHpEffects(profile, session);
  if (hpEffDeath && hpEffDeath.deathSaveBonus) {
    const dMod = appendText(death, "p", "Death save bonus: " + signed(hpEffDeath.deathSaveBonus) + " (" + hpEffDeath.deathSaveSources.join(", ") + ")");
    dMod.className = "muted";
  }
  if (hpEffDeath && hpEffDeath.deathSaveAdvantage) {
    const dAdv = appendText(death, "p", "Death save advantage (" + hpEffDeath.deathSaveAdvantageSources.join(", ") + ")");
    dAdv.className = "muted";
  }
  const deathState = session.death || { successes: 0, failures: 0 };
  const rawSuccesses = clamp(Number(deathState.successes) || 0, 0, 3);
  const rawFailures = clamp(Number(deathState.failures) || 0, 0, 3);
  const isDead = rawFailures >= 3;
  const isStabilized = !isDead && (Boolean(deathState.stabilized) || rawSuccesses >= 3);
  if (isDead) {
    const deadMsg = session._lastInstantDeath
      ? "Dead — instant death from massive damage."
      : "Dead — 3 failed death saves.";
    const deadNote = appendText(death, "p", deadMsg);
    deadNote.className = "danger";
    deadNote.dataset.deathDead = "true";
  } else if (isStabilized) {
    const stableNote = appendText(death, "p", "Stable (0 HP) — unconscious until regaining at least 1 HP.");
    stableNote.className = "muted";
    stableNote.dataset.deathStabilized = "true";
  }
  resourceRow(death, "successes", "Successes", isStabilized ? 3 : rawSuccesses, 3, "success");
  resourceRow(death, "failures", "Failures", rawFailures, 3, "failure");
}
function applyResourcePipChange(profile, session, id, value) {
const resources = characterResources(profile, session);
const res = resources.find(r => r.id === id);
if (id.startsWith("effCharge:")) {
const effId = id.slice("effCharge:".length);
setEffectChargeCount(session, effId, value);
} else if (id.startsWith("hitDice:")) {
const dieKey = id.slice("hitDice:".length);
const st = hitDiceState(profile, session);
const pool = st?.pools?.find(p => p.key === dieKey);
if (pool) {
if (!session.hitDiceByDie || typeof session.hitDiceByDie !== "object") session.hitDiceByDie = {};
session.hitDiceByDie[dieKey] = clamp(value, 0, pool.max);
syncHitDiceTotal(session, profile);
}
} else if (id === "hitDice") {
session.hitDice = clamp(value, 0, profile.level);
if (typeof hitDiceState === "function") {
const st = hitDiceState(profile, session);
if (st.pools.length === 1) {
session.hitDiceByDie = { [st.pools[0].key]: clamp(value, 0, st.pools[0].max) };
}
}
}
else if (id === "successes" || id === "failures") {
  if (!session.death || typeof session.death !== "object") {
    session.death = { successes: 0, failures: 0 };
  }
  const nextVal = clamp(value, 0, 3);
  session.death[id] = nextVal;
  if (id === "failures" && nextVal < 3) delete session._lastInstantDeath;
  if (id === "successes") {
    session.death.stabilized = nextVal >= 3 && (Number(session.death.failures) || 0) < 3;
  } else if (nextVal > 0 && session.death.stabilized) {
    session.death.stabilized = false;
    if ((Number(session.death.successes) || 0) >= 3) session.death.successes = 0;
  }
}
else if (id === "forcePoints" && res) session.forceUsed = clamp(res.max - value, 0, res.max);
else if (id === "techPoints" && res) session.techUsed = clamp(res.max - value, 0, res.max);
else if (id === "tempForce") session.tempForce = Math.max(0, value);
else if (id === "tempTech") session.tempTech = Math.max(0, value);
else if (id === "superiority" && res) session.superiorityUsed = clamp(res.max - value, 0, res.max);
else if (id === "statblock:legendary" && res) {
if (!session.statblockState || typeof session.statblockState !== "object") session.statblockState = { rechargeSpent: {}, legendaryUsed: 0, limitedSpent: {}, componentHp: {} };
session.statblockState.legendaryUsed = clamp(res.max - value, 0, res.max);
} else if (id.startsWith("statblock:lim:") && res) {
const key = id.slice("statblock:lim:".length);
if (!session.statblockState || typeof session.statblockState !== "object") session.statblockState = { rechargeSpent: {}, legendaryUsed: 0, limitedSpent: {}, componentHp: {} };
if (!session.statblockState.limitedSpent) session.statblockState.limitedSpent = {};
session.statblockState.limitedSpent[key] = clamp(res.max - value, 0, res.max);
} else if (id.startsWith("statblock:rech:")) {
const key = id.slice("statblock:rech:".length);
if (!session.statblockState || typeof session.statblockState !== "object") session.statblockState = { rechargeSpent: {}, legendaryUsed: 0, limitedSpent: {}, componentHp: {} };
if (!session.statblockState.rechargeSpent) session.statblockState.rechargeSpent = {};
if (value <= 0) session.statblockState.rechargeSpent[key] = true;
else delete session.statblockState.rechargeSpent[key];
} else if (id.startsWith("hlc:")) {
const key = id.slice(4);
if (!session.highLevelCasting) session.highLevelCasting = {level4: false, level5: false, level6: false, level7: false, level8: false, level9: false};
session.highLevelCasting[key] = value === 0;
} else if (res) {
const nextSpent = clamp(res.max - value, 0, res.max);
session.spent[id] = nextSpent;
if (id === "calmAndCollected") session.spent.calm_and_collected = nextSpent;
if (id === "superiorityMasteryD4") session.spent.superiority_mastery_d4 = nextSpent;
}
}
function changePip(id, value) {
const actor = typeof resolvePlaySurfaceActor === "function" ? resolvePlaySurfaceActor() : (app?.character ? { profile: app.character.profile, session: app.character.session } : null);
const liveRes = (actor)
? characterResources(actor.profile, actor.session).find(r => r.id === id)
: null;
const undoLabel = id.startsWith("hitDice:")
? ("Hit Dice (" + id.slice("hitDice:".length) + ")")
: (liveRes?.label || resourceLabels[id] || id);
update("Updated " + undoLabel, (session, profile) => {
applyResourcePipChange(profile, session, id, value);
});
}
function renderPopoverRefList(container, items, hintText = "Select an option to read its SW5e rule.", opts = {}) {
const profile = opts.profile ?? (typeof app !== "undefined" ? app?.character?.profile : null);
const session = opts.session ?? (typeof app !== "undefined" ? app?.character?.session : null);
const gmExec = resolveGmExecuteContext(opts.gmExecuteContext)
  || ((opts.zone === "action" || opts.zone === "bonus") && typeof createPlayerStandardActionExecuteContext === "function"
    ? createPlayerStandardActionExecuteContext(profile, session)
    : null);
const gmZone = opts.zone === "bonus" ? "bonus" : "action";
const gmActions = gmExec && typeof gmExec.getActions === "function" ? (gmExec.getActions(gmZone) || []) : [];

const _gmRefToActionIds = refId => {
const id = String(refId || "").trim().toLowerCase();
if (id === "grapple & shove") return ["grapple", "shove", "escape-grapple"];
if (id === "dash" || id === "disengage" || id === "dodge" || id === "guard" || id === "help" || id === "hide" || id === "ready" || id === "search") return [id];
return [];
};

const _buildGmExecButton = (act, mode = "quick") => {
const btn = _agBtn("");
btn.className = "gmPopoverExecBtn"
+ (mode === "detail" ? " is-detail" : "")
+ (act.active ? " is-active" : "")
+ (act.contextual ? " is-contextual" : "")
+ (!act.allowed ? " is-disabled" : "");
const isGm = gmExec?.isGmMode !== false;
btn.setAttribute(isGm ? "data-gm-std-action-exec" : "data-player-std-action-exec", act.id);
btn.setAttribute(isGm ? "data-gm-std-zone" : "data-player-std-zone", gmZone);
if (act.active) btn.setAttribute("aria-pressed", "true");
if (!act.allowed) {
btn.disabled = true;
}
const dashCount = act.id === "dash" ? Math.max(0, Number(act.dashCount) || (act.active ? 1 : 0)) : 0;
if (dashCount > 0) btn.setAttribute("data-dash-count", String(dashCount));
const labelText = mode === "detail"
? (dashCount > 0 ? ("Use Dash (" + (2 + dashCount) + "×" + (gmZone === "bonus" ? " · Bonus" : "") + ")") : ("Use " + act.name + (gmZone === "bonus" ? " (Bonus)" : "")))
: (dashCount > 0 ? ("Dash " + (1 + dashCount) + "×") : (act.active && act.activeLabel ? act.activeLabel : act.name));
btn.append(document.createTextNode(labelText));
if (mode === "quick" && act.upgradeBadge && gmZone !== "bonus") {
const badge = appendText(btn, "span", act.upgradeBadge);
badge.className = "gmPopoverExecBadge";
}
btn.addEventListener("click", () => {
if (!act.allowed || !gmExec || typeof gmExec.executeAction !== "function") return;
closeMathPopover(false);
gmExec.executeAction(act.id, { zone: gmZone, trigger: opts.trigger || null });
});
return btn;
};

const wrap = appendText(container, "div", "");
wrap.className = "popoverRefList";

if (gmExec && gmActions.length) {
const execWrap = appendText(wrap, "div", "");
execWrap.className = "gmPopoverQuickExec";
execWrap.setAttribute(gmExec.isGmMode !== false ? "data-gm-std-popover" : "data-player-std-popover", gmZone);
const actorLabel = typeof gmExec.getActorName === "function" ? gmExec.getActorName() : (gmExec.actorName || "");
const headText = (gmZone === "bonus" ? "Execute Bonus Action" : "Execute Standard Action") + (actorLabel ? (" — " + actorLabel) : "");
appendText(execWrap, "span", headText).className = "gmPopoverQuickExecLabel";
const execRow = appendText(execWrap, "div", "");
execRow.className = "gmPopoverQuickExecRow";
execRow.setAttribute("role", "group");
execRow.setAttribute("aria-label", headText);
const quickBlockedReasons = [];
for (const act of gmActions) {
execRow.append(_buildGmExecButton(act, "quick"));
if (!act.allowed) {
const r = String(act.tooltip || "Action unavailable").trim();
if (r && !quickBlockedReasons.includes(r)) quickBlockedReasons.push(r);
}
if (act.id === "grapple" && Array.isArray(act.grappledTargets) && act.grappledTargets.length && typeof gmExec.releaseGrapple === "function") {
for (const gt of act.grappledTargets) {
const relBtn = appendText(execRow, "button", "Release " + gt.name + " (Free)");
relBtn.type = "button";
relBtn.className = "gmPopoverExecBtn is-release";
relBtn.setAttribute("data-gm-std-release-grapple", gt.id);
relBtn.addEventListener("click", () => {
closeMathPopover(false);
gmExec.releaseGrapple(gt.id);
});
}
}
}
if (quickBlockedReasons.length) {
appendText(execWrap, "p", quickBlockedReasons.join(" · ")).className = "gmPopoverDisabledHint muted";
}
}

const chips = appendText(wrap, "div", "");
chips.className = "popoverRefChips";
const detail = appendText(wrap, "div", "");
detail.className = "popoverRefDetail";
const hint = appendText(detail, "p", hintText);
hint.className = "popoverRefHint muted";

let activeIdx = -1;
const btns = [];
const select = idx => {
activeIdx = activeIdx === idx ? -1 : idx;
btns.forEach((b, i) => b.setAttribute("aria-pressed", String(i === activeIdx)));
detail.replaceChildren();
if (activeIdx < 0) {
const h = appendText(detail, "p", hintText);
h.className = "popoverRefHint muted";
} else {
const item = items[activeIdx];
appendText(detail, "b", item.name).className = "popoverRefDetailTitle";
if (!gmExec && item.id === "hide" && profile) {
detail.appendChild(_agEl("div", "gmPopoverDetailExecRow", null, [
_agBtn("swActionUseBtn", "Hide attempt", () => {
closeMathPopover();
openHideAttemptDialog({ trigger: opts?.trigger || null, profile, session, title: "Hide", zoneLabel: opts?.zone === "bonus" ? "Bonus action" : "Action", zone: opts?.zone === "bonus" ? "bonus" : "action" });
})
]));
}
if (gmExec && gmActions.length) {
const matchIds = _gmRefToActionIds(item.id);
const matchingActs = gmActions.filter(a => matchIds.includes(a.id));
if (matchingActs.length) {
const detailExecRow = appendText(detail, "div", "");
detailExecRow.className = "gmPopoverDetailExecRow";
const detailBlockedReasons = [];
for (const act of matchingActs) {
detailExecRow.append(_buildGmExecButton(act, "detail"));
if (!act.allowed) {
const r = String(act.tooltip || "Action unavailable").trim();
if (r && !detailBlockedReasons.includes(r)) detailBlockedReasons.push(r);
}
}
if (detailBlockedReasons.length) {
appendText(detail, "p", detailBlockedReasons.join(" · ")).className = "gmPopoverDisabledHint muted";
}
}
}
if (Array.isArray(item.grantedBy) && item.grantedBy.length) {
const granted = appendText(detail, "div", "");
granted.className = "popoverRefGranted";
granted.append(
document.createTextNode("Available via "),
renderSourceLinks(item.grantedBy, { profile, session })
);
}
const body = appendText(detail, "div", "");
body.className = "popoverRefBody";
appendInlineRules(body, item.text);
if (Array.isArray(item.modifiers) && item.modifiers.length) {
const modsWrap = appendText(detail, "div", "");
modsWrap.className = "popoverRefMods";
appendText(modsWrap, "p", "Active modifiers").className = "popoverRefModsHeading";
const ul = appendText(modsWrap, "ul", "");
ul.className = "popoverRefModList";
for (const mod of item.modifiers) {
const li = appendText(ul, "li", "");
if (mod.source) {
const linkEl = createRuleLink(mod.label, mod.source, { profile, session });
li.append(linkEl, document.createTextNode(": "));
} else if (mod.label) {
appendText(li, "b", mod.label);
li.append(document.createTextNode(": "));
}
appendInlineRules(li, mod.text);
}
}
}
};
items.forEach((item, idx) => {
const btn = appendText(chips, "button", item.name);
btn.type = "button";
btn.className = "popoverRefChip"
+ (item.upgradedZone ? " is-upgraded" : "")
+ (Array.isArray(item.modifiers) && item.modifiers.length ? " is-modified" : "");
btn.setAttribute("aria-pressed", "false");
btn.addEventListener("click", () => select(idx));
btns.push(btn);
});
}
function showStandardActionsDialog(trigger = getElementById("openStandardActions"), profileOverride = null, sessionOverride = null, gmExecuteContext = null) {
const profile = profileOverride || app.character?.profile || null;
const session = sessionOverride || app.character?.session || null;
if(!resolveGmExecuteContext(gmExecuteContext))return openStandardActionsModal({trigger,profile,session,surfaceCtx:typeof getActivePlaySurface==="function"?getActivePlaySurface():null});
const info = resolveActionEconomyInfo(profile, session);
const items = info?.action || [];
showMathPopover(trigger, "Standard Actions", [], "", [], null, pop =>
renderPopoverRefList(pop, items, "Select an action to view its SW5e rule and active modifiers.", { profile, session, gmExecuteContext, zone: "action", trigger })
);
}
function showBonusActionInfoDialog(trigger = getElementById("openBonusActionInfo"), profileOverride = null, sessionOverride = null, gmExecuteContext = null) {
const profile = profileOverride || app.character?.profile || null;
const session = sessionOverride || app.character?.session || null;
const info = resolveActionEconomyInfo(profile, session);
const items = info?.bonus || [];
const hint = info?.bonusUpgrades?.length
? "Select an action or topic to view its SW5e rule and active modifiers."
: "Select a topic to view its SW5e rule.";
showMathPopover(trigger, "Bonus Actions", [], "", [], null, pop =>
renderPopoverRefList(pop, items, hint, { profile, session, gmExecuteContext, zone: "bonus", trigger })
);
}
function showReactionInfoDialog(trigger = getElementById("openReactionInfo"), profileOverride = null, sessionOverride = null) {
const profile = profileOverride || app.character?.profile || null;
const session = sessionOverride || app.character?.session || null;
const info = resolveActionEconomyInfo(profile, session);
const items = info?.reaction || [];
const hint = info?.reactionUpgrades?.length
? "Select an action or topic to view its SW5e rule and active modifiers."
: "Select a topic to view its SW5e rule.";
showMathPopover(trigger, "Reactions", [], "", [], null, pop =>
renderPopoverRefList(pop, items, hint, { profile, session, zone: "reaction", trigger })
);
}
function _openItemInfoLazy(name, item) {
if (typeof showItem === "function") showItem(name, item);
else if (typeof ensureCollectionsLoaded === "function") {
ensureCollectionsLoaded().then(loaded => {
if (loaded && typeof showItem === "function") showItem(name, item);
});
}
}
function _openFeatInfoLazy(name, ft) {
if (typeof showFeat === "function") showFeat(name, ft);
else if (typeof ensureCollectionsLoaded === "function") {
ensureCollectionsLoaded().then(loaded => {
if (loaded && typeof showFeat === "function") showFeat(name, ft);
});
}
}

function showWeaponMathPopover(trigger, name, stats, profile, session, item = null, opts = null) {
const model = buildWeaponBreakdownModel(profile, session, item, stats, {
name,
phase: opts?.phase || "action",
grantedBy: opts?.grantedBy || null
});
if (!model) return;
const wRule = model.wRule;
const isConjuredPop = model.isConjured;
const hasPropsSection = Boolean(
(model.properties?.list?.length && (typeof buildPropertyChips === "function" || typeof ensureCollectionsLoaded === "function")) ||
model.properties?.illumination ||
model.properties?.luminousSuppressed ||
(model.properties?.outcomes?.length) ||
model.properties?.concentrationOutcome
);
const hasDoubleRollSection = Array.isArray(stats?.doubleRollTriggers) && stats.doubleRollTriggers.length > 0;
const extraContent = (hasDoubleRollSection || hasPropsSection)
? (pop => {
if (hasDoubleRollSection) _renderWeaponDoubleRollTriggers(pop, stats, profile, session);
if (hasPropsSection) _renderWeaponPropertiesSection(pop, model, stats);
})
: null;
const popActions = wRule
? [{
label: isConjuredPop ? "Full source rules" : "Full weapon rules",
cls: "fullRulesBtn",
onClick: () => isConjuredPop
? _openConjuredWeaponSource(wRule, name, stats, trigger, profile, session)
: _openItemInfoLazy(item?.name || wRule.name || name, item)
}]
: [];
const _ps = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null, _ph = _ps?.hostAdapter, isUn = !item && normalizeName(name) === "unarmed strike", popOvKey = item ? (item.id || item.name) : (isUn ? "unarmed" : ""), popOvLabel = item ? item.name : (isUn ? "Unarmed strike" : name);
if (session && !profile?.isStatblock) {
if ((!_ps || _ph?.allowMutation !== false) && item?.id && !isConjuredPop) {
const mEq = (m, fn) => { const r = () => update(m, nx => { const t = (nx.equipped || []).find(e => e.id === item.id); if (t) fn(t); }); return _ps && typeof withPlaySurfaceContext === "function" ? withPlaySurfaceContext(_ps, r) : r(); };
if (stats.canGripTwoHands) popActions.push({ label: "Grip: " + (stats.useTwoHands ? "2H" : "1H"), cls: "swPropChip", onClick: () => mEq("Switched " + item.name + " grip", t => { t.twoHanded = !stats.useTwoHands; }) });
if (stats.canChooseStrDex || stats.finesse) { const na = stats.ability === "Strength" ? "Dexterity" : "Strength"; popActions.push({ label: "Ability: " + stats.ability, cls: "swPropChip", onClick: () => mEq("Switched " + item.name + " ability", t => { t.useAbility = na; }) }); }
}
if ((!_ps || _ph?.allowStatOverride) && popOvKey) popActions.push({ label: stats.hasManualOverride ? "Override *" : "Override", cls: "swPropChip" + (stats.hasManualOverride ? " is-adjusted" : ""), onClick: () => openElementOverrideDialog("weapon", popOvKey, popOvLabel, trigger) });
}
const factRows = _buildWeaponBreakdownFactRows(model, profile, session);
if (opts?.offhandAttacksMax > 1) {
const srcList = Array.isArray(opts.offhandExtraAttackSources) && opts.offhandExtraAttackSources.length
? (" (" + opts.offhandExtraAttackSources.join(", ") + ")")
: "";
factRows.push(["Bonus Attacks", opts.offhandAttacksMax + " attacks" + srcList]);
}
showMathPopover(trigger, name + " calculation", factRows, model.notes.join(" · "), popActions, model.formulas, extraContent);
}

/* Shared Statblock & Companion Attack Math Popover (Pass 5R.69b PC-parity) */
function buildStatblockAttackMathModel(name,item,opts ={}){
const a=item?.attack;
if(!a||typeof a!=="object")return null;
const fmtSigned=n=>{
const v=Number(n)||0;
return v>=0?"+" + v:"\u2212" + Math.abs(v);
};
const atkStats=opts.attackStats||null;
const pbDelta=Number.isFinite(Number(opts.pbDelta))?Number(opts.pbDelta):0;
const rawBaseHit=Number.isFinite(Number(opts.baseToHit))
?Number(opts.baseToHit)
:(atkStats&&Number.isFinite(atkStats.baseToHit)
?atkStats.baseToHit
:(Number.isFinite(Number(a.toHit))?Number(a.toHit)- pbDelta:null));
const atkBonus=atkStats&&Number.isFinite(atkStats.attackBonus)?atkStats.attackBonus:0;
const finalToHit=atkStats&&Number.isFinite(atkStats.toHit)
?atkStats.toHit
:(rawBaseHit!==null?rawBaseHit + pbDelta + atkBonus:null);
const dmgBonus=atkStats&&Number.isFinite(atkStats.damageBonus)?atkStats.damageBonus:0;
const extraDice=Array.isArray(atkStats?.extraDice)?atkStats.extraDice:[];
const critMin=atkStats&&Number.isFinite(atkStats.critMin)?atkStats.critMin:20;
const atkBreakdown=Array.isArray(atkStats?.attackBreakdown)?atkStats.attackBreakdown:[];
const dmgBreakdown=Array.isArray(atkStats?.damageBreakdown)?atkStats.damageBreakdown:[];
const formulas =[];
if(rawBaseHit!==null&&finalToHit!==null){
const atkTerms =[{label:"Statblock",value:fmtSigned(rawBaseHit),signed:true}];
if(pbDelta!==0){
atkTerms.push({label:"PC PB scaling",value:fmtSigned(pbDelta),signed:true});
}
const hasAtkDice=Array.isArray(atkStats?.attackBonusDice)&&atkStats.attackBonusDice.length > 0;
if(atkBreakdown.length){
for(const t of atkBreakdown){
if(!t)continue;
if(t.die||t.dice){
const term=_formatAttackBreakdownTerm(t,fmtSigned);
if(term)atkTerms.push(term);
continue;
}
if(!t.value)continue;
atkTerms.push({label:t.label||"Modifier",value:fmtSigned(t.value),signed:true,...(t.source?{source:t.source}:{})});
}
}else if(atkBonus!==0){
atkTerms.push({label:"Active modifiers",value:fmtSigned(atkBonus),signed:true});
}
const hasActiveAtkMod=atkBonus!==0||hasAtkDice;
const atkRule=pbDelta!==0
?(hasActiveAtkMod?"1d20 + Statblock base + PC PB scaling + Active modifiers":"1d20 + Statblock base + PC PB scaling")
:(hasActiveAtkMod?"1d20 + Statblock base + Active modifiers":"1d20 + Statblock attack bonus");
formulas.push({
label:"Attack",
rule:atkRule,
terms:atkTerms,
total:(atkStats&&atkStats.toHitDisplay)?String(atkStats.toHitDisplay):fmtSigned(finalToHit)
});
}
const _fmtSbFormula=raw=>{
const s=String(raw||"").trim();
if(!s)return "";
try{
const p=parseDiceFormula(s,{allowSuffix:true});
if(p&&!p.suffix&&((p.terms&&p.terms.length)||p.bonus!==0)){
return formatGroupedDamageNotation([{terms:p.terms,bonus:p.bonus}],{includeType:false});
}
}catch{}
return s.replace(/(^|[\s(\/])-(?=\d)/g,"$1\u2212");
};
const hits=Array.isArray(a.hits)?a.hits:[];
if(hits.length){
const dmgTerms =[];
const totalParts =[];
const groupedOrder =[];
const groupedByType=new Map();
let canGroupAll=typeof formatGroupedDamageNotation==="function";
const getSbGroup=rawType=>{
const display=String(rawType||"").trim();
const key=display.toLowerCase();
if(!groupedByType.has(key)){
const g ={key,display,components:[],avg:0,hasBaseAvg:false};
groupedByType.set(key,g);
groupedOrder.push(g);
}
return groupedByType.get(key);
};
hits.forEach((h,i)=>{
const fStr=_fmtSbFormula(h.formula);
const dt=h.damageType?" " + h.damageType:"";
dmgTerms.push({value:(fStr||String(h.average||"0"))+ dt,raw:true});
const bonusDelta =(i===0?dmgBonus:0);
if(canGroupAll){
try{
const rawF=String(h.formula||"").trim();
const p=rawF?parseDiceFormula(rawF,{allowSuffix:true}):{terms:[],bonus:Number(h.average)||0,suffix:""};
if(p&&!p.suffix){
const g=getSbGroup(h.damageType);
g.components.push({terms:p.terms||[],bonus:(p.bonus||0)+ bonusDelta,damageType:h.damageType||""});
const baseAvg=Number.isFinite(Number(h.average))?Math.max(0,Number(h.average)+ bonusDelta):0;
g.avg += baseAvg;
g.hasBaseAvg=g.hasBaseAvg||Number.isFinite(Number(h.average));
}else{
canGroupAll=false;
}
}catch{
canGroupAll=false;
}
}
if(i===0&&dmgBonus!==0){
const adjAvg=Number.isFinite(Number(h.average))?Math.max(0,Number(h.average)+ dmgBonus):h.average;
const spacedBonus=dmgBonus > 0?("+ " + dmgBonus):("\u2212 " + Math.abs(dmgBonus));
totalParts.push(`${adjAvg} (${fStr} ${spacedBonus})${dt}`);
}else{
totalParts.push(fStr?`${h.average} (${fStr})${dt}`:`${h.average}${dt}`);
}
});
if(dmgBreakdown.length){
for(const t of dmgBreakdown){
if(!t||!t.value)continue;
dmgTerms.push({label:t.label||"Modifier",value:fmtSigned(t.value),signed:true,...(t.source?{source:t.source}:{})});
}
}else if(dmgBonus!==0){
dmgTerms.push({label:"Active modifiers",value:fmtSigned(dmgBonus),signed:true});
}
for(const xd of extraDice){
const xdLabel=`${xd.dice}${xd.damageType ? " " + xd.damageType : ""}`;
dmgTerms.push({label:xd.source||"Bonus",value:"+" + xdLabel,signed:true,...(xd.sourceObj?{source:xd.sourceObj}:{})});
totalParts.push(xdLabel);
if(canGroupAll){
try{
const p=parseDiceFormula(String(xd.dice||""),{allowSuffix:true});
if(p&&!p.suffix){
const g=getSbGroup(xd.damageType||hits[0]?.damageType||"");
g.components.push({terms:p.terms||[],bonus:p.bonus||0,damageType:g.display});
if(g.hasBaseAvg){
const xdAvg =(p.terms||[]).reduce((s,t)=>s + t.count *(t.die + 1)/ 2,p.bonus||0);
g.avg += Math.floor(xdAvg);
}
}else{
canGroupAll=false;
}
}catch{
canGroupAll=false;
}
}
}
let finalTotal=totalParts.join(" + ");
if(canGroupAll&&groupedOrder.length){
finalTotal=groupedOrder.map(g=>{
const expr=formatGroupedDamageNotation(g.components,{includeType:false});
const dt=g.display?(" " + g.display):"";
if(!expr)return "";
return g.hasBaseAvg?`${g.avg} (${expr})${dt}`:`${expr}${dt}`;
}).filter(Boolean).join(" + ");
}
const hasExtraDmg=dmgBonus!==0||extraDice.length > 0;
formulas.push({
label:"Damage",
rule:hasExtraDmg?"Attack Dice + Active Modifiers":"Attack Dice",
terms:dmgTerms,
total:finalTotal
});
}
const versatileStr=Array.isArray(a.versatileHits)&&a.versatileHits.length
?a.versatileHits.map(h=>`${h.average} (${_fmtSbFormula(h.formula)})${h.damageType ? " " + h.damageType : ""}`).join(" + ")
:"";
const brutalDice=Math.max(0,Number(atkStats?.brutalDice)||0);
const brutalStr=brutalDice > 0
?("+" + brutalDice + " weapon " +(brutalDice===1?"die":"dice")
+((atkStats?.brutalDiceSources||[]).length
?(" (" + atkStats.brutalDiceSources.map(s=>s?.label).filter(Boolean).join(", ")+ ")")
:""))
:"";
const rerollStr =(atkStats?.rerollRules||[])
.map(rr=>(rr.label?rr.label + ": ":"")+(rr.note||("Reroll " +(rr.maxVal||2)+ " or lower")))
.join("; ");
const autoCritStr =(atkStats?.autoCritConditions||[])
.map(ac=>typeof ac==="string"?ac:(ac.condition||ac.label||""))
.filter(Boolean)
.join(", ");
const riderList =(atkStats?.weaponRiders||[]).filter(Boolean);
const riderStr=riderList.map(r=>r.name||r.title||"").filter(Boolean).join(", ");
const facts =[
["Attack Type",a.kind||""],
["Reach",a.reach||""],
["Range",a.range||""],
["Target",a.target||""],
["Versatile (2H)",versatileStr],
["Critical Range",critMin < 20?`${critMin}\u201320`:""],
["Brutal Critical",brutalStr],
["Damage Reroll",rerollStr],
["Auto-Crit",autoCritStr],
["Weapon Riders",riderStr],
["Condition Rule",opts.conditionRuleText||""]
].filter(([,v])=>Boolean(v));
const sources =[];
const seen=new Set();
const addSrc =(so,fb="")=>{
if(!so)return;
const s=typeof so==="string"?{kind:"statblock",name:so}:so;
const label=String(s.name||fb||"").trim();
if(!label)return;
const key=normalizeName(label);
if(seen.has(key))return;
seen.add(key);
sources.push({...s,name:label});
};
if(item?.synthesizedFromTrait&&item?.source)addSrc(item.source,item.name);
for(const mt of(item?.modifiedByTraits||[]))addSrc(mt?.source||mt?.name,mt?.name);
for(const bs of(atkStats?.brutalDiceSources||[]))addSrc(bs?.source||bs?.label,bs?.label);
for(const rr of(atkStats?.rerollRules||[]))addSrc(rr?.source||rr?.label,rr?.label);
for(const wr of riderList)addSrc(wr?.source||wr?.sourceName||wr?.name,wr?.name);
const notes=Array.isArray(atkStats?.modifiers)?[...new Set(atkStats.modifiers.filter(Boolean))]:[];
return{title:name + " calculation",facts,notes,formulas,sources};
}
function showStatblockAttackMathPopover(trigger, name, item, opts = {}) {
const model = buildStatblockAttackMathModel(name, item, opts);
if (!model) return;
const actions = typeof opts.onFullRules === "function"
? [{ label: "Full attack rules", cls: "fullRulesBtn", onClick: () => opts.onFullRules() }]
: [];
let extra = null;
if (model.sources?.length) {
extra = document.createElement("div");
extra.className = "mathPopoverSources";
appendText(extra, "span", "Sources: ").className = "muted";
const links = renderSourceLinks(model.sources, { profile: opts.profile || null, session: opts.session || null });
if (links) extra.append(links);
}
showMathPopover(trigger, model.title, model.facts, model.notes.join(" · "), actions, model.formulas, extra);
}
function openZeroHpStopperDialog(promptData, trigger = null) {
  if (typeof openZeroHpStopperDialogImpl === "function") return openZeroHpStopperDialogImpl(promptData, trigger);
  if (typeof ensurePlaySurfaceLoaded === "function") return ensurePlaySurfaceLoaded().then(() => typeof openZeroHpStopperDialogImpl === "function" ? openZeroHpStopperDialogImpl(promptData, trigger) : null);
  return null;
}
function runCrossFeatureTriggers(targetName, triggerEl = null) {
if (!app?.character?.profile || !app?.character?.session) return false;
const { profile, session } = app.character;
const triggers = resolveCrossFeatureTriggers(profile, session, targetName);
if (!triggers.length) return false;
const interp = text => interpolateRuleTokens(text || "", profile, session);
const { dialog, form, body, confirm } = createModalFrame(targetName + " — Triggers", triggerEl);
confirm.textContent = "Done";
for (const trig of triggers) {
const card = appendText(body, "div", "");
card.className = "castTriggerCard";
const head = appendText(card, "div", "");
head.className = "castTriggerHead";
if (trig.source) {
head.append(createRuleLink(trig.label || trig.sourceName, trig.source, { profile, session }));
} else {
appendText(head, "strong", trig.label || trig.sourceName || "Trigger");
}
const desc = interp(trig.prompt || trig.note || "");
if (desc) appendText(card, "p", desc).className = "muted";
if (trig.kind === "gainResource" && trig.resourceId) {
const amt = Math.max(1, Number(trig.amount) || 1);
const resBtn = appendText(card, "button", "");
resBtn.type = "button";
resBtn.className = "primaryBtn";
const syncBtn = () => {
const curProf = app.character.profile;
const curSess = app.character.session;
const res = characterResources(curProf, curSess).find(r => r.id === trig.resourceId);
const curVal = res ? res.value : 0;
const maxVal = res ? res.max : 1;
const atMax = curVal >= maxVal;
resBtn.textContent = atMax
? ((trig.label || res?.label || "Resource") + " at max (" + curVal + "/" + maxVal + ")")
: ("Gain +" + amt + " " + (trig.label || res?.label || "Resource") + " (" + curVal + "/" + maxVal + ")");
resBtn.disabled = atMax;
};
syncBtn();
resBtn.addEventListener("click", () => {
update("Gained +" + amt + " " + (trig.label || trig.resourceId) + " (" + targetName + ")", (next, prof) => {
executeCrossFeatureTrigger(prof, next, trig);
});
syncBtn();
});
} else if (trig.kind === "applyEffect") {
const effName = String(trig.toggleEffect?.name || trig.effectName || trig.label || trig.sourceName || "").trim();
if (effName) {
const effBtn = appendText(card, "button", "");
effBtn.type = "button";
effBtn.className = "primaryBtn";
const syncEffBtn = () => {
const curSess = app.character.session;
const active = (curSess?.effects || []).some(ef => normalizeName(ef?.name) === normalizeName(effName));
effBtn.textContent = active ? (effName + " active") : ("Apply " + effName);
effBtn.disabled = active;
};
syncEffBtn();
effBtn.addEventListener("click", () => {
update("Applied " + effName + " (" + targetName + ")", (next, prof) => {
executeCrossFeatureTrigger(prof, next, trig);
});
syncEffBtn();
});
}
}
}
form.addEventListener("submit", ev => { ev.preventDefault(); dialog.close(); });
dialog.showModal();
return true;
}
function _propagateActionGrantEffectToCompanions(next, prof, pcEf, ag, selectedIds, interp) {
if (!next || !Array.isArray(selectedIds) || !selectedIds.length) return;
if (pcEf) {
const hasSelf = selectedIds.includes("self");
const hasOther = selectedIds.some(id => id && id !== "self");
pcEf.targetScope = hasSelf ? (hasOther ? "selfAndAllies" : "self") : "allies";
pcEf.includesExternalAlly = selectedIds.includes("external");
}
const compIds = selectedIds.filter(id => id && id !== "self" && id !== "external");
if (!compIds.length || !Array.isArray(next.companions) || typeof applyAllyTargetedOutcomeToCompanion !== "function") return;
const effName = pcEf?.name || ag?.toggleEffect?.name || ag?.activeEffect?.name || ag?.name || "Effect";
const rawNote = ag?.allyNote || pcEf?.note || ag?.selfNote || ag?.summary || effName;
const effNote = typeof interp === "function" ? interp(rawNote) : rawNote;
const isConc = Boolean(pcEf?.concentration || ag?.toggleEffect?.concentration);
for (const cid of compIds) {
const comp = next.companions.find(c => String(c?.id) === String(cid));
if (!comp) continue;
const entry = pcEf
? { ...structuredClone(pcEf), id: newID(), note: effNote }
: conditionEntry(effName, 1, false, {
id: newID(),
note: effNote,
persistent: false,
...(ag?.durationSpec ? { durationSpec: ag.durationSpec } : {}),
...(Array.isArray(ag?.turnTriggers) && ag.turnTriggers.length ? { turnTriggers: ag.turnTriggers } : {})
});
applyAllyTargetedOutcomeToCompanion(comp, prof, next, {
ownerEffectId: pcEf?.id || "",
isConcentration: isConc,
ownerConcentrationName: isConc ? effName : "",
effectEntry: entry
});
}
}
function _openAllyToggleRecipientModal(title, targetScope, profile, session, trigger, opts, onConfirm) {
const recModel = (typeof resolveAllyTargetingRecipients === "function")
? resolveAllyTargetingRecipients(profile, session, {
targetScope: targetScope || "selfAndAllies",
...(typeof opts?.multiSelect === "boolean" ? { multiSelect: opts.multiSelect } : {})
})
: null;
if (!recModel || !recModel.hasCompanions || typeof renderAllyRecipientPicker !== "function") {
onConfirm(null, []);
return;
}
const { dialog, form, body, note, confirm } = createModalFrame(title, trigger || null);
const summaryText = opts?.summary || ("Choose recipients for " + title + ".");
note(summaryText);
const extLbl = opts?.auraRad ? ("Other ally (" + opts.auraRad + ")") : "Other ally (external)";
let picker = null;
const syncConfirm = () => {
const recs = picker ? picker.getSelectedRecipients() : [];
const lbl = recs.length && typeof formatAllyRecipientSelectionSummary === "function"
? formatAllyRecipientSelectionSummary(recs)
: "Target";
confirm.textContent = "Activate (" + lbl + ")";
};
picker = renderAllyRecipientPicker(body, recModel, {
label: recModel.multiSelect ? "Recipients" : "Recipient",
externalLabel: extLbl,
onChange: syncConfirm
});
syncConfirm();
form.addEventListener("submit", ev => {
ev.preventDefault();
const ids = picker.getSelectedIds();
const recs = picker.getSelectedRecipients();
dialog.close();
onConfirm(ids, recs);
});
dialog.showModal();
}
function openSelfOrAllyActionPrompt(opts) {
  if (typeof openSelfOrAllyActionPromptImpl === "function") return openSelfOrAllyActionPromptImpl(opts);
  if (typeof ensurePlaySurfaceLoaded === "function") return ensurePlaySurfaceLoaded().then(() => typeof openSelfOrAllyActionPromptImpl === "function" ? openSelfOrAllyActionPromptImpl(opts) : null);
}

function _lazyPlayDlg(fn,o){if(typeof fn==="function")return fn(o);if(typeof ensurePlaySurfaceLoaded==="function")ensurePlaySurfaceLoaded().then(()=>{const f=typeof globalThis!=="undefined"?globalThis[fn]:null;if(typeof f==="function")f(o);});return null;}
function openReadyActionDialog(o={}){return typeof openReadyActionDialogImpl==="function"?openReadyActionDialogImpl(o):_lazyPlayDlg("openReadyActionDialogImpl",o);}
function openStandardActionsModal(o={}){return typeof openStandardActionsModalImpl==="function"?openStandardActionsModalImpl(o):_lazyPlayDlg("openStandardActionsModalImpl",o);}
function openEnterInitiativeDialog(o={}){if(typeof openEnterInitiativeDialogImpl==="function")return openEnterInitiativeDialogImpl(o);Promise.all([typeof ensurePlaySurfaceLoaded==="function"?ensurePlaySurfaceLoaded():0,typeof ensureTurnEconomyLoaded==="function"?ensureTurnEconomyLoaded():0]).then(()=>{if(typeof openEnterInitiativeDialogImpl==="function")openEnterInitiativeDialogImpl(o);}).catch(()=>{});return null;}
function openTriggerChoiceDialog(o={}){return typeof openTriggerChoiceDialogImpl==="function"?openTriggerChoiceDialogImpl(o):_lazyPlayDlg("openTriggerChoiceDialogImpl",o);}
function openAttackForgoDialog(o={}){return typeof openAttackForgoDialogImpl==="function"?openAttackForgoDialogImpl(o):_lazyPlayDlg("openAttackForgoDialogImpl",o);}
