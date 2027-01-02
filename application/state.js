const SW5E_APP_VERSION = "v2932";
const storageKey = "sw5e-character-viewer:v1";
const historyLimit = 30;
const SAVE_DEBOUNCE_MS = 180;
let storageIssue = "";
function _deepEqual(a, b) {
if (a === b) return true;
if (!a || !b || typeof a !== "object" || typeof b !== "object") {
return Number.isNaN(a) && Number.isNaN(b);
}
const aArr = Array.isArray(a);
if (aArr !== Array.isArray(b)) return false;
if (aArr) {
if (a.length !== b.length) return false;
for (let i = 0; i < a.length; i++) {
if (!_deepEqual(a[i], b[i])) return false;
}
return true;
}
const aKeys = Object.keys(a);
const bKeys = Object.keys(b);
if (aKeys.length !== bKeys.length) return false;
for (let i = 0; i < aKeys.length; i++) {
const k = aKeys[i];
if (!Object.prototype.hasOwnProperty.call(b, k) || !_deepEqual(a[k], b[k])) return false;
}
return true;
}
const COMBAT_HP_KEYS = Object.freeze(new Set(["hp", "temp", "tempSource", "tempHpSource", "death", "knockedOut"]));
const COMBAT_MANA_ONLY_KEYS = Object.freeze(new Set([
"forceUsed", "techUsed", "tempForce", "tempTech", "tempForcePoints", "tempTechPoints",
"highLevelCasting", "hitDice", "hitDiceByDie"
]));
const COMBAT_ACTION_RESOURCE_KEYS = Object.freeze(new Set([
"spent", "focusUsed", "superiorityUsed", "statblockState", "tempMaxPoolReductions"
]));
const COMBAT_EFFECT_KEYS = Object.freeze(new Set([
"effects", "concentration", "concentration2", "rage", "reckless", "castingRiderLedger"
]));
const COMBAT_PARTIAL_SESSION_KEYS = Object.freeze(new Set([
...COMBAT_HP_KEYS,
...COMBAT_MANA_ONLY_KEYS,
...COMBAT_ACTION_RESOURCE_KEYS,
...COMBAT_EFFECT_KEYS,
"inspiration",
"_lastConcentrationPrompt",
"_lastConcentrationPromptSpec",
"_lastZeroHpTransitionSpec"
]));
const AUDIT_EXEMPT_SESSION_KEYS = Object.freeze(new Set([
...COMBAT_PARTIAL_SESSION_KEYS,
"exhaustion",
"reactionUsed",
"notes",
"credits",
"ammo",
"faction",
"customPalette",
"factionSymbol",
"factionSymbolLayout",
"uiDecorators",
"appearanceOverrides",
"portrait",
"companions",
"encumbranceMode",
"consumeGear",
"combatTab",
"animatedWeaponDefaults",
"playerCombat",
"tempHelpAdvantage"
]));
const _SKILL_AFFECTING_EFFECT_TYPES = Object.freeze(new Set([
"abilityBonus", "abilityFloor", "abilityCapRaise", "proficiency",
"skillAbilityOverride", "conditionalCheckMod", "rollFloor", "rerollRule", "passiveMod"
]));
const _ACTION_AFFECTING_EFFECT_TYPES = Object.freeze(new Set([
"actionGrant", "actionUpgrade", "attackDamageMod", "critMod", "weaponRule",
"castingMod", "castingModifier", "castingRestriction", "combatOptionGrant"
]));
function _actorHasTempHpGatedEffects(profile, session) {
if (!profile || !session || typeof collectCharacterEffects !== "function") return false;
const probeWithTemp = { ...session, temp: Math.max(1, Number(session.temp) || 1) };
const probeNoTemp = { ...session, temp: 0 };
const run = () => {
const a = collectCharacterEffects(profile, probeWithTemp);
const b = collectCharacterEffects(profile, probeNoTemp);
return a.length !== b.length;
};
return typeof withEffectCache === "function" ? withEffectCache(run) : run();
}
function _actorHasZeroHpStopperMatchingChange(profile, prevSess, nextSess, changedKeys) {
if (!profile || !nextSess || typeof collectCharacterEffects !== "function") return false;
const run = () => {
const effs = collectCharacterEffects(profile, nextSess);
const stoppers = effs.filter(e => e && e.type === "zeroHpStopper");
if (!stoppers.length) return false;
for (const st of stoppers) {
if (st.resourceId && changedKeys.has("spent")) {
const pVal = Number(prevSess?.spent?.[st.resourceId]) || 0;
const nVal = Number(nextSess?.spent?.[st.resourceId]) || 0;
if (pVal !== nVal) return true;
}
if (st.pointPool === "force" && (changedKeys.has("forceUsed") || changedKeys.has("tempForce") || changedKeys.has("tempForcePoints"))) return true;
if (st.pointPool === "tech" && (changedKeys.has("techUsed") || changedKeys.has("tempTech") || changedKeys.has("tempTechPoints"))) return true;
if (st.pointPool === "focus" && (changedKeys.has("focusUsed") || changedKeys.has("spent"))) return true;
}
return false;
};
return typeof withEffectCache === "function" ? withEffectCache(run) : run();
}
function _actorHasActionAffordabilityBoundaryCrossing(profile, prevSess, nextSess, changedKeys) {
if (!profile || !prevSess || !nextSess || typeof collectCharacterEffects !== "function") return false;
const touchedForce = changedKeys.has("forceUsed") || changedKeys.has("tempForce") || changedKeys.has("tempForcePoints");
const touchedTech = changedKeys.has("techUsed") || changedKeys.has("tempTech") || changedKeys.has("tempTechPoints");
const touchedHitDice = changedKeys.has("hitDice") || changedKeys.has("hitDiceByDie");
if (!touchedForce && !touchedTech && !touchedHitDice) return false;
const run = () => {
const effs = collectCharacterEffects(profile, nextSess);
const grants = effs.filter(e => e && e.type === "actionGrant");
if (!grants.length) return false;
if (touchedHitDice) {
const prevHd = (Number(prevSess.hitDice) || 0) > 0;
const nextHd = (Number(nextSess.hitDice) || 0) > 0;
if (prevHd !== nextHd && grants.some(g => g.effect === "spendHitDie" || g.effect === "spendHitDieClear")) {
return true;
}
}
if ((touchedForce || touchedTech) && typeof castingStats === "function") {
const prevCast = castingStats(profile, prevSess);
const nextCast = castingStats(profile, nextSess);
for (const ag of grants) {
const pool = ag.cost && typeof ag.cost === "object" ? String(ag.cost.pool || "").toLowerCase() : "";
const amt = ag.cost && typeof ag.cost === "object" ? (Number(ag.cost.amount) || 0) : 0;
if (amt <= 0) continue;
if (pool === "force" && touchedForce) {
if (((prevCast.forceTotalRemaining || 0) < amt) !== ((nextCast.forceTotalRemaining || 0) < amt)) return true;
} else if (pool === "tech" && touchedTech) {
if (((prevCast.techTotalRemaining || 0) < amt) !== ((nextCast.techTotalRemaining || 0) < amt)) return true;
}
}
}
return false;
};
return typeof withEffectCache === "function" ? withEffectCache(run) : run();
}
function _skillsStateSignature(profile, session) {
const run = () => {
const scores = typeof effectiveScores === "function" ? effectiveScores(profile, session) : null;
const c = typeof conditionState === "function" ? conditionState(session, profile) : null;
const effMods = typeof activeEffectModifiers === "function" ? activeEffectModifiers(profile, session) : null;
const broad = typeof resolveBroadSkillModifiers === "function" ? resolveBroadSkillModifiers(profile, session) : [];
const effs = typeof collectCharacterEffects === "function"
? collectCharacterEffects(profile, session).filter(e =>
e && (_SKILL_AFFECTING_EFFECT_TYPES.has(e.type) || (e.type === "contextualNote" && e.surface === "skills"))
)
: [];
return JSON.stringify({
scores,
cond: c ? {
poisoned: Boolean(c.poisoned),
frightened: Boolean(c.frightened),
blinded: Boolean(c.blinded),
deafened: Boolean(c.deafened),
shocked: Boolean(c.shocked),
incapacitated: Boolean(c.incapacitated),
paralyzed: Boolean(c.paralyzed),
petrified: Boolean(c.petrified),
stunned: Boolean(c.stunned),
unconscious: Boolean(c.unconscious),
dead: Boolean(c.dead),
exhaustion: Number(c.exhaustion) || 0,
rage: Boolean(session?.rage)
} : null,
effMods: effMods ? {
checkAdv: effMods.checkAdv || "",
checkDisadv: effMods.checkDisadv || "",
checkBonus: effMods.checkBonus || "",
skillMods: effMods.skillMods || null
} : null,
broad: broad.map(b => b.label + "|" + b.appliesTo + "|" + b.detail),
effs: effs.map(e => [e.type, e.skill || e.ability || "", e.mode || "", e.value ?? "", e.minRoll ?? "", e.condition || "", e.title || "", e.text || ""])
});
};
return typeof withEffectCache === "function" ? withEffectCache(run) : run();
}
function _actionsStateAffectedByEffectChange(prevChar, nextChar, changedKeys) {
if (changedKeys.has("rage") || changedKeys.has("reckless")) return true;
const pProf = prevChar.profile, pSess = prevChar.session;
const nProf = nextChar.profile, nSess = nextChar.session;
const runPrev = () => ({
canAct: typeof canAct === "function" ? canAct(pSess, pProf) : true,
canReact: typeof canReact === "function" ? canReact(pSess, pProf) : true,
cond: typeof conditionState === "function" ? conditionState(pSess, pProf) : null,
effMods: typeof activeEffectModifiers === "function" ? activeEffectModifiers(pProf, pSess) : null,
effs: typeof collectCharacterEffects === "function" ? collectCharacterEffects(pProf, pSess) : []
});
const runNext = () => ({
canAct: typeof canAct === "function" ? canAct(nSess, nProf) : true,
canReact: typeof canReact === "function" ? canReact(nSess, nProf) : true,
cond: typeof conditionState === "function" ? conditionState(nSess, nProf) : null,
effMods: typeof activeEffectModifiers === "function" ? activeEffectModifiers(nProf, nSess) : null,
effs: typeof collectCharacterEffects === "function" ? collectCharacterEffects(nProf, nSess) : []
});
const a = typeof withEffectCache === "function" ? withEffectCache(runPrev) : runPrev();
const b = typeof withEffectCache === "function" ? withEffectCache(runNext) : runNext();
if (a.canAct !== b.canAct || a.canReact !== b.canReact) return true;
if (a.cond && b.cond) {
const actionCondKeys = ["blinded", "invisible", "poisoned", "prone", "restrained", "frightened", "stunned", "paralyzed", "petrified", "unconscious", "incapacitated", "shocked", "weakened", "dead"];
for (const k of actionCondKeys) {
if (Boolean(a.cond[k]) !== Boolean(b.cond[k])) return true;
}
}
const atkSig = m => m ? JSON.stringify({
atkAdv: m.attackAdv, atkDisadv: m.attackDisadv, atkBonus: m.attackBonus,
dmgBonus: m.damageBonus, dmgDice: m.damageDice, critMin: m.critMin,
castDc: m.castDcBonus, castAtk: m.castAttackBonus
}) : "";
if (atkSig(a.effMods) !== atkSig(b.effMods)) return true;
const actionProj = list => list
.filter(e => e && (_ACTION_AFFECTING_EFFECT_TYPES.has(e.type) || (e.type === "contextualNote" && (e.surface === "attacks" || String(e.surface || "").startsWith("combat.")))))
.map(e => [e.type, e.name || "", e.option || "", e.zone || "", e.summary || "", e.attackBonus ?? "", e.damageBonus ?? "", e.extraDice || "", e.critMin ?? "", e.toggleEffect?.name || ""]);
if (!_deepEqual(actionProj(a.effs), actionProj(b.effs))) return true;
const norm = typeof normalizeName === "function" ? normalizeName : s => String(s || "").trim().toLowerCase();
const prevEffArr = Array.isArray(pSess.effects) ? pSess.effects : [];
const nextEffArr = Array.isArray(nSess.effects) ? nSess.effects : [];
const prevNames = new Set(prevEffArr.map(e => norm(e?.name)));
const nextNames = new Set(nextEffArr.map(e => norm(e?.name)));
const toggledNames = new Set();
for (const nm of prevNames) if (nm && !nextNames.has(nm)) toggledNames.add(nm);
for (const nm of nextNames) if (nm && !prevNames.has(nm)) toggledNames.add(nm);
const mutatedNames = new Set();
const effMetaSig = e => JSON.stringify([e?.choice || "", e?.targetScope || "", e?.targetMode || "", e?.auraRadius || "", e?.charges ?? "", Boolean(e?.surgeActive), Array.isArray(e?.animatedWeapons) ? e.animatedWeapons : null]);
const prevByName = new Map();
for (const e of prevEffArr) {
const nm = norm(e?.name);
if (!nm) continue;
if (!prevByName.has(nm)) prevByName.set(nm, []);
prevByName.get(nm).push(effMetaSig(e));
}
const nextByName = new Map();
for (const e of nextEffArr) {
const nm = norm(e?.name);
if (!nm) continue;
if (!nextByName.has(nm)) nextByName.set(nm, []);
nextByName.get(nm).push(effMetaSig(e));
}
for (const [nm, sigs] of prevByName.entries()) {
if (nextByName.has(nm) && !_deepEqual(sigs, nextByName.get(nm))) mutatedNames.add(nm);
}
const concChanged = norm(pSess.concentration) !== norm(nSess.concentration) ||
norm(pSess.concentration2) !== norm(nSess.concentration2);
const changedEffectNames = new Set([...toggledNames, ...mutatedNames]);
if (!concChanged && !changedEffectNames.size) return false;
for (const e of [...(pSess.effects || []), ...(nSess.effects || [])]) {
const en = norm(e?.name);
if (!en || !changedEffectNames.has(en)) continue;
const sk = String(e?.source?.kind || "");
if (sk === "fightingStyle" || sk === "fightingMastery") return true;
if (Array.isArray(e?.animatedWeapons) && e.animatedWeapons.length) return true;
if (typeof powerRule === "function" && Boolean(powerRule(e?.name)?.weaponSelectSpec)) return true;
const sn = norm(e?.source?.name);
if (sn) changedEffectNames.add(sn);
}
const allActionGrants = [
...a.effs,
...b.effs,
...(typeof collectUnavailableConditionalActionGrants === "function"
? [
...(typeof withEffectCache === "function" ? withEffectCache(() => collectUnavailableConditionalActionGrants(pProf, pSess)) : collectUnavailableConditionalActionGrants(pProf, pSess)),
...(typeof withEffectCache === "function" ? withEffectCache(() => collectUnavailableConditionalActionGrants(nProf, nSess)) : collectUnavailableConditionalActionGrants(nProf, nSess))
]
: [])
].filter(e => e && e.type === "actionGrant");
if (concChanged) {
for (const ag of allActionGrants) {
if (ag.requiresState === "concentrating" || ag.requiresState === "concentratingForce" ||
ag.when?.state === "concentrating" || ag.when?.state === "concentratingForce") return true;
}
}
if (changedEffectNames.size) {
for (const ag of allActionGrants) {
const agNames = [
ag.toggleEffect?.name,
...(Array.isArray(ag.toggleEffect?.aliases) ? ag.toggleEffect.aliases : []),
typeof ag.activeEffect === "string" ? ag.activeEffect : ag.activeEffect?.name,
ag.name,
ag.source?.name
].map(norm).filter(Boolean);
if (agNames.some(nm => changedEffectNames.has(nm))) return true;
const wList = [
...(Array.isArray(ag.when?.activeEffect) ? ag.when.activeEffect : (ag.when?.activeEffect ? [ag.when.activeEffect] : [])),
...(Array.isArray(ag.when?.notActiveEffect) ? ag.when.notActiveEffect : (ag.when?.notActiveEffect ? [ag.when.notActiveEffect] : []))
].map(norm).filter(Boolean);
if (wList.some(nm => toggledNames.has(nm))) return true;
if (Array.isArray(ag.clearConditions) && ag.clearConditions.some(c => toggledNames.has(norm(c)))) return true;
}
}
return false;
}
function classifyRenderScope(prevChar, nextChar) {
if (!prevChar || !nextChar || !prevChar.profile || !nextChar.profile) return { full: true };
if (prevChar.profile.id !== nextChar.profile.id || !_deepEqual(prevChar.profile, nextChar.profile)) {
return { full: true };
}
const prevSess = prevChar.session || {};
const nextSess = nextChar.session || {};
const changedKeys = new Set();
const allKeys = new Set([...Object.keys(prevSess), ...Object.keys(nextSess)]);
for (const k of allKeys) {
if (!_deepEqual(prevSess[k], nextSess[k])) changedKeys.add(k);
}
if (!changedKeys.size) {
return { full: false, healthOnly: false, health: false, deathPips: false, effects: false, actions: false, resources: false, skills: false, binder: false, companions: false };
}
for (const k of changedKeys) {
if (!COMBAT_PARTIAL_SESSION_KEYS.has(k)) return { full: true };
}
const scope = {
full: false,
healthOnly: false,
health: false,
deathPips: false,
effects: false,
actions: false,
resources: false,
skills: false,
binder: false,
companions: false
};
let touchedHp = false;
let touchedManaOnly = false;
let touchedActionRes = false;
let touchedEffects = false;
for (const k of changedKeys) {
if (COMBAT_HP_KEYS.has(k)) touchedHp = true;
else if (COMBAT_MANA_ONLY_KEYS.has(k)) touchedManaOnly = true;
else if (COMBAT_ACTION_RESOURCE_KEYS.has(k)) touchedActionRes = true;
else if (COMBAT_EFFECT_KEYS.has(k)) touchedEffects = true;
else if (k === "inspiration") scope.health = true;
}
if (touchedHp) {
 const crossedZeroHp = (Number(prevSess.hp) > 0) !== (Number(nextSess.hp) > 0);
 const crossedDead = ((Number(prevSess.death?.failures) || 0) >= 3) !== ((Number(nextSess.death?.failures) || 0) >= 3);
 const crossedKnockedOut = Boolean(prevSess.knockedOut) !== Boolean(nextSess.knockedOut);
 const crossedTempHp = (Number(prevSess.temp) > 0) !== (Number(nextSess.temp) > 0);
 if (crossedZeroHp || crossedDead || crossedKnockedOut) {
 scope.effects = true;
 scope.health = true;
 scope.actions = true;
scope.resources = true;
scope.skills = true;
} else if (crossedTempHp && _actorHasTempHpGatedEffects(nextChar.profile, nextSess)) {
scope.effects = true;
scope.health = true;
scope.actions = true;
scope.skills = true;
} else {
scope.healthOnly = true;
if (changedKeys.has("death")) scope.deathPips = true;
}
}
if (touchedManaOnly || touchedActionRes) {
scope.resources = true;
if (touchedActionRes) scope.actions = true;
if (!scope.actions && touchedManaOnly && _actorHasActionAffordabilityBoundaryCrossing(nextChar.profile, prevSess, nextSess, changedKeys)) {
scope.actions = true;
}
if (changedKeys.has("tempMaxPoolReductions")) {
scope.effects = true;
scope.health = true;
}
if (changedKeys.has("statblockState") && nextChar.profile.isStatblock) {
scope.binder = true;
}
if (_actorHasZeroHpStopperMatchingChange(nextChar.profile, prevSess, nextSess, changedKeys)) {
scope.health = true;
}
}
if (touchedEffects) {
scope.effects = true;
scope.health = true;
const prevEffs = Array.isArray(prevSess.effects) ? prevSess.effects : [];
const nextEffs = Array.isArray(nextSess.effects) ? nextSess.effects : [];
const hasChargeEffectChange = prevEffs.some(e => e && (e.chargesMax || e.perTurnCharges)) !== nextEffs.some(e => e && (e.chargesMax || e.perTurnCharges)) ||
prevEffs.some((e, i) => (e?.chargesMax || e?.perTurnCharges) && !_deepEqual(e, nextEffs[i])) ||
nextEffs.some(e => (e?.chargesMax || e?.perTurnCharges) && !prevEffs.some(p => _deepEqual(p, e)));
if (hasChargeEffectChange) { scope.resources = true; scope.actions = true; }
if (typeof collectCharacterEffects === "function") {
const prevCol = typeof withEffectCache === "function"
? withEffectCache(() => collectCharacterEffects(prevChar.profile, prevSess))
: collectCharacterEffects(prevChar.profile, prevSess);
const nextCol = typeof withEffectCache === "function"
? withEffectCache(() => collectCharacterEffects(nextChar.profile, nextSess))
: collectCharacterEffects(nextChar.profile, nextSess);
const combatOptProj = list => list
.filter(e => e && e.type === "combatOptionGrant")
.map(e => [e.kind || "", e.option || "", Boolean(e.temporary), e.count ?? "", e.superiorityDice ?? "", e.ifAlreadyHaveDice ?? ""]);
if (!_deepEqual(combatOptProj(prevCol), combatOptProj(nextCol))) {
scope.binder = true;
scope.actions = true;
}
if (!scope.resources) {
const resProj = list => list
.filter(e => e && (
e.type === "resourcePool" ||
e.type === "pointPoolMod" ||
(e.type === "combatOptionGrant" && (e.superiorityDice !== undefined || e.ifAlreadyHaveDice !== undefined || e.dieScaling))
))
.map(e => [e.type, e.id || "", e.name || "", e.max ?? "", e.die || "", e.pool || "", e.maxBonus ?? "", e.superiorityDice ?? "", e.ifAlreadyHaveDice ?? "", e.dieScaling || ""]);
if (!_deepEqual(resProj(prevCol), resProj(nextCol))) {
scope.resources = true;
}
}
}
if (!scope.skills && _skillsStateSignature(prevChar.profile, prevSess) !== _skillsStateSignature(nextChar.profile, nextSess)) {
scope.skills = true;
}
if (!scope.actions && _actionsStateAffectedByEffectChange(prevChar, nextChar, changedKeys)) {
scope.actions = true;
}
}
if (scope.health) scope.healthOnly = false;
if (scope.resources) scope.deathPips = false;
return scope;
}
function _didBuildOrInventoryChange(prevChar, nextChar) {
if (!prevChar || !nextChar) return true;
if (!_deepEqual(prevChar.profile, nextChar.profile)) return true;
const prevSess = prevChar.session || {};
const nextSess = nextChar.session || {};
const keys = new Set([...Object.keys(prevSess), ...Object.keys(nextSess)]);
for (const k of keys) {
if (AUDIT_EXEMPT_SESSION_KEYS.has(k)) continue;
if (!_deepEqual(prevSess[k], nextSess[k])) return true;
}
return false;
}
function _diffPlainObject(baseObj, targetObj) {
const base = _isPlainSessionObj(baseObj) ? baseObj : {};
const target = _isPlainSessionObj(targetObj) ? targetObj : {};
const set = {};
const del = [];
for (const k of Object.keys(target)) {
if (!Object.prototype.hasOwnProperty.call(base, k) || !_deepEqual(base[k], target[k])) {
set[k] = target[k];
}
}
for (const k of Object.keys(base)) {
if (!Object.prototype.hasOwnProperty.call(target, k)) {
del.push(k);
}
}
return { set, del };
}
function _compactHistoryForStorage(hist, activeChar) {
if (!Array.isArray(hist) || !hist.length) return [];
const out = new Array(hist.length);
let refChar = activeChar && activeChar.profile && activeChar.session ? activeChar : null;
for (let i = hist.length - 1; i >= 0; i--) {
const entry = hist[i];
if (!entry || typeof entry !== "object") {
out[i] = entry;
continue;
}
if (entry.globalAppearanceUndo || entry.globalRulesUndo) {
out[i] = entry;
continue;
}
if (entry.libraryUndo) {
out[i] = entry;
refChar = entry.libraryUndo.previousCharacter && entry.libraryUndo.previousCharacter.profile && entry.libraryUndo.previousCharacter.session
? entry.libraryUndo.previousCharacter
: null;
continue;
}
if (entry.slotUndo || !entry.character || !entry.character.profile || !entry.character.session || !refChar) {
if (entry.gmStatblockUndo || entry.gmEncounterUndo) {
const cleaned = Object.assign({}, entry);
delete cleaned.gmStatblockUndo;
delete cleaned.gmEncounterUndo;
out[i] = cleaned;
} else {
out[i] = entry;
}
refChar = entry.character && entry.character.profile && entry.character.session ? entry.character : null;
continue;
}
const prev = entry.character;
const sDiff = _diffPlainObject(refChar.session, prev.session);
const sameProfile = _deepEqual(refChar.profile, prev.profile);
const compactEntry = {
label: entry.label || "",
compact: sameProfile ? 1 : 2,
sSet: sDiff.set
};
if (sDiff.del.length) compactEntry.sDel = sDiff.del;
if (!sameProfile) {
const pDiff = _diffPlainObject(refChar.profile, prev.profile);
compactEntry.pSet = pDiff.set;
if (pDiff.del.length) compactEntry.pDel = pDiff.del;
}
if (typeof entry.previousTheme === "string") compactEntry.previousTheme = entry.previousTheme;
if (typeof entry.previousLight === "boolean") compactEntry.previousLight = entry.previousLight;
out[i] = compactEntry;
refChar = prev;
}
return out;
}
function _expandHistoryFromStorage(rawHist, activeChar) {
if (!Array.isArray(rawHist) || !rawHist.length) return [];
const out = new Array(rawHist.length);
let refChar = activeChar && activeChar.profile && activeChar.session ? activeChar : null;
for (let i = rawHist.length - 1; i >= 0; i--) {
const entry = rawHist[i];
if (!entry || typeof entry !== "object") continue;
if (entry.globalAppearanceUndo || entry.globalRulesUndo) {
out[i] = entry;
continue;
}
if (entry.libraryUndo) {
out[i] = entry;
refChar = entry.libraryUndo.previousCharacter && entry.libraryUndo.previousCharacter.profile && entry.libraryUndo.previousCharacter.session
? entry.libraryUndo.previousCharacter
: null;
continue;
}
if (entry.slotUndo) {
out[i] = entry;
refChar = entry.slotUndo.previousCharacter && entry.slotUndo.previousCharacter.profile && entry.slotUndo.previousCharacter.session
? entry.slotUndo.previousCharacter
: null;
continue;
}
if (entry.compact === 1 || entry.compact === 2) {
if (!refChar || !refChar.profile || !refChar.session) continue;
const reconstructed = structuredClone(refChar);
if (entry.compact === 2) {
if (Array.isArray(entry.pDel)) {
for (const k of entry.pDel) delete reconstructed.profile[k];
}
if (_isPlainSessionObj(entry.pSet)) {
for (const [k, v] of Object.entries(entry.pSet)) {
reconstructed.profile[k] = structuredClone(v);
}
}
}
if (Array.isArray(entry.sDel)) {
for (const k of entry.sDel) delete reconstructed.session[k];
}
if (_isPlainSessionObj(entry.sSet)) {
for (const [k, v] of Object.entries(entry.sSet)) {
reconstructed.session[k] = structuredClone(v);
}
}
const expanded = { label: entry.label || "", character: reconstructed };
if (typeof entry.previousTheme === "string") expanded.previousTheme = entry.previousTheme;
if (typeof entry.previousLight === "boolean") expanded.previousLight = entry.previousLight;
out[i] = expanded;
refChar = reconstructed;
continue;
}
out[i] = entry;
refChar = entry.character && entry.character.profile && entry.character.session ? entry.character : null;
}
return out.filter(Boolean);
}
const _isPlainSessionObj = v => Boolean(v && typeof v === "object" && !Array.isArray(v));
const _isFiniteNum = v => typeof v === "number" && Number.isFinite(v);
const DEFAULT_BASE_THEME = "starfield";
const DEFAULT_ABILITY_DISPLAY_MODE = "mod-first";
const ABILITY_DISPLAY_MODES = Object.freeze(["mod-first", "score-first"]);
const DEFAULT_HIDE_UNAVAILABLE_CONDITIONAL_ACTIONS = true;
const DEFAULT_HIDE_EXHAUSTED_RESOURCE_ACTIONS = false;
const DEFAULT_SHOW_ROUTED_RIDERS_IN_FREE_ACTION = false;
const DEFAULT_SHOW_ROUTED_MODAL_REACTIONS = false;
const DEFAULT_SHOW_ROUTED_MODAL_BONUS_ACTIONS = false;
const DEFAULT_SHOW_MOVEMENT_ONLY_GRANTS = false;
const DEFAULT_HIDE_CONSUMABLE_ACTIONS = false;
const DEFAULT_HIDE_SITUATIONAL_PILLS = false;
const DEFAULT_ALIGNMENT_FORCE_COLOR = true;
const DEFAULT_SHEET_WIDTH = "standard";
const SHEET_WIDTH_PRESETS = Object.freeze([
Object.freeze({ id: "compact", label: "Compact", maxWidth: "980px", summary: "Narrower 980px reading column for focused play" }),
Object.freeze({ id: "standard", label: "Standard", maxWidth: "1190px", summary: "Balanced 1190px layout (default)" }),
Object.freeze({ id: "wide", label: "Wide", maxWidth: "1440px", summary: "Roomier 1440px canvas for wide desktop monitors" }),
Object.freeze({ id: "full", label: "Full", maxWidth: "100%", summary: "Edge-to-edge desktop width with minimal side margins" })
]);
const _SHEET_WIDTH_MAP = new Map(SHEET_WIDTH_PRESETS.map(p => [p.id, p]));
const DEFAULT_ENCUMBRANCE_MODE = "standard";
const DEFAULT_FACTION_SYMBOL = "match";
const SW5E_SYMBOL_POSITIONS = Object.freeze([
Object.freeze({ id: "top-left", label: "Top left" }),
Object.freeze({ id: "top-center", label: "Top center" }),
Object.freeze({ id: "top-right", label: "Top right" }),
Object.freeze({ id: "center-left", label: "Center left" }),
Object.freeze({ id: "center", label: "Center" }),
Object.freeze({ id: "center-right", label: "Center right" }),
Object.freeze({ id: "bottom-left", label: "Bottom left" }),
Object.freeze({ id: "bottom-center", label: "Bottom center" }),
Object.freeze({ id: "bottom-right", label: "Bottom right" })
]);
const SW5E_SYMBOL_SIZES = Object.freeze([
Object.freeze({ id: "sm", label: "Small", desktopPx: 96, mobilePx: 64 }),
Object.freeze({ id: "md", label: "Medium", desktopPx: 144, mobilePx: 92 }),
Object.freeze({ id: "lg", label: "Large", desktopPx: 200, mobilePx: 124 }),
Object.freeze({ id: "xl", label: "Extra Large", desktopPx: 260, mobilePx: 156 })
]);
const SW5E_SYMBOL_LAYOUT_BOUNDS = Object.freeze({
offsetMin: -120,
offsetMax: 120,
offsetStep: 4,
scaleMin: 50,
scaleMax: 200,
scaleStep: 5,
opacityMin: 4,
opacityMax: 22,
opacityStep: 1
});
const _SYMBOL_POSITION_SET = new Set(SW5E_SYMBOL_POSITIONS.map(p => p.id));
const _SYMBOL_SIZE_SET = new Set(SW5E_SYMBOL_SIZES.map(s => s.id));
const DEFAULT_FACTION_SYMBOL_LAYOUT = Object.freeze({
position: "top-right",
size: "md",
offsetX: 0,
offsetY: 0,
scale: 100,
opacity: null
});
const ENCUMBRANCE_MODES = Object.freeze(["standard", "variant"]);
const BASE_THEMES = Object.freeze([
Object.freeze({ id: "dark", label: "Dark", summary: "Clean high-contrast dark slate", ready: true }),
Object.freeze({ id: "light", label: "Light", summary: "Clean high-contrast daylight paper", ready: true }),
Object.freeze({ id: "starfield", label: "Default", summary: "Deep-space starfield & translucent panels", ready: true }),
Object.freeze({ id: "holopad", label: "Holopad", summary: "Chamfered datapad & holotable coordinate grid", ready: true }),
Object.freeze({ id: "ship-hud", label: "Ship HUD", summary: "Tactical cockpit wireframe display & targeting reticles", ready: true })
]);
const _mkSkin = (id, label, summary, crest, dark, light, extra) => Object.freeze({ id, label, summary, crestUrl: crest ? "assets/factions/" + crest + ".svg" : "", ...(extra || {}), swatches: Object.freeze({ dark: Object.freeze(dark), light: Object.freeze(light) }), ready: true });
const FACTION_SKINS = Object.freeze([
_mkSkin("","None (Default)","No faction skin overlay","",["#141c23","#76c1f8","#eab95c"],["#ffffff","#0c5f96","#8a5e00"]),
_mkSkin("old-republic","Old Republic","Deep Coruscant navy, holo-blue & Senate gold","old-republic",["#0f1a2e","#7ac7ff","#ecc066"],["#fafcff","#0b5a96","#8f630c"]),
_mkSkin("galactic-republic","Galactic Republic","Titanium slate, armor steel & Clone crimson","galactic-republic",["#161b22","#76c4ff","#c62e38"],["#fcfdff","#0d5898","#ac202a"]),
_mkSkin("sith-empire","Sith Empire","Cold obsidian-gunmetal, Imperial red & steel-white","sith-empire",["#101217","#92ccf8","#d62630"],["#f9fafc","#0e5492","#b01822"]),
_mkSkin("jedi-order","Jedi Order","Calm temple slate, parchment-gold & saber cyan/emerald","jedi-order",["#151b21","#6ed6e8","#daba72"],["#fcfbf7","#0b667a","#9a721c"]),
_mkSkin("sith","Sith","Deep obsidian, Sith crimson & ember gold","sith",["#140c0f","#ff8680","#d82430"],["#fdfaf9","#a21822","#845208"]),
_mkSkin("mandalorian","Mandalorian","Brushed beskar gunmetal, tarnished silver & forge-orange/sage-teal","mandalorian",["#171b1f","#6ecac0","#ec8436"],["#f6f8f9","#126c66","#9c480a"]),
_mkSkin("bounty-hunter","Bounty Hunter / Guild","Weathered olive-charcoal, amber-ochre & rust with chain-code strip","bounty-hunter-house-benelex",["#171a15","#e8b858","#e0a844"],["#f8f7f2","#804e08","#923e0e"],{ aurebeshDecode: true }),
_mkSkin("hutt-cartel","Hutt Cartel","Smoky plum-charcoal, tarnished gold & cantina-jade with credit-chip pips","hutt-cartel",["#1a121c","#68d6b2","#cea856"],["#faf6f8","#106c56","#84560c"]),
_mkSkin("galactic-empire","Galactic Empire","Imperial gunmetal, crisp crimson & stark military corners with rank-plaque pips","galactic-empire",["#14171c","#78c6fa","#d0242e"],["#f8fafc","#105c96","#86560a"]),
_mkSkin("rebel-alliance","Rebel Alliance","Olive-charcoal, flightsuit orange & field-stencil corners with domino pips","rebel-alliance",["#161b16","#7cc8f8","#e86c2a"],["#f9f9f4","#0e5e94","#865408"]),
_mkSkin("cis","Confederacy of Independent Systems","Navy-slate, droid-console cyan & amber with angled separatist corners and 60° hex pips","cis",["#0f1724","#5ed4f6","#4acef2"],["#f6fafe","#08608a","#8a5204"]),
_mkSkin("new-republic","New Republic","Midnight-navy, cobalt & gold with diplomatic corners and command-dot pips","new-republic",["#0d1528","#76b2ff","#5698f8"],["#f7faff","#144ea6","#865606"]),
_mkSkin("first-order","First Order","Obsidian, crimson & chrome with razor-edged corners and cuff-bar pips","first-order",["#0e0f13","#86c4fc","#e01e2c"],["#fafbfd","#124e98","#885604"]),
_mkSkin("resistance","Resistance","Weathered olive, burnt orange & patchwork-bracket corners with field-cell pips","resistance",["#1a1a13","#7ecaf6","#de5c22"],["#fbf9f2","#105c92","#865206"]),
_mkSkin("fulcrum","Fulcrum","Indigo-slate, saber white & cyan with covert-ops corners and chevron-node pips","fulcrum",["#111523","#68daf6","#5cd4f2"],["#f8fafe","#0a608a","#845408"]),
_mkSkin("galactic-senate","Galactic Senate","Midnight-blue, royal blue & bronze with classical architectural corners and rotunda-arc pips","galactic-senate",["#0e1526","#78b8fc","#ce985c"],["#f9fafd","#1852a8","#845212"]),
_mkSkin("black-sun","Black Sun","Obsidian-indigo, emerald & gold with syndicate faceted corners and solar-ray pips","black-sun",["#100f1f","#5ed6a8","#2ecc8a"],["#f9f8fd","#0c6c4c","#84560c"]),
_mkSkin("crimson-dawn","Crimson Dawn","Velvet-burgundy, blood-crimson & gold with luxe underworld corners and crescent-node pips","crimson-dawn",["#1c0c12","#f492a0","#ce243a"],["#fef9fa","#9c1830","#84540c"]),
_mkSkin("pyke-syndicate","Pyke Syndicate","Mine-obsidian & amber-kessoline with mask-slit beveled corners and crystalline spice-cell pips","pyke-syndicate",["#16130f","#f6b248","#ec9a2a"],["#fdfbf6","#924e0a","#7c520a"]),
_mkSkin("chiss-ascendancy","Chiss Ascendancy","Glacial-navy, ice-cyan & crimson with strict 90° minimalist corners and precision-grid pips","chiss-ascendancy",["#0d1522","#66daf6","#58d4f4"],["#f8fbff","#065e86","#7e5206"]),
_mkSkin("eternal-empire","Eternal Empire","Spire-charcoal, royal gold & cyan with Zakuul art-deco filigree corners and gilded-spire pips","eternal-empire",["#12141a","#58daee","#e6ba4c"],["#fcfaf6","#08627a","#7c5408"]),
_mkSkin("inquisitorius","Inquisitorius","Abyssal-black, crimson & chrome with gothic-cut corners and inquisitor-notch pips","galactic-empire",["#0f0e13","#b8cee8","#e02638"],["#fafafc","#204a76","#7c5006"]),
_mkSkin("trade-federation","Trade Federation","Ledger-slate, bronze & teal with corporate-ledger corners and tally-bar pips","trade-federation",["#12181e","#58d2cc","#ce944c"],["#fbfcfb","#0c6866","#7e5210"])
]);
const _BASE_THEME_SET = new Set(BASE_THEMES.map(t => t.id));
const _FACTION_SKIN_SET = new Set(FACTION_SKINS.map(f => f.id));
const _FACTION_SKIN_MAP = new Map(FACTION_SKINS.map(f => [f.id, f]));
function normalizeBaseTheme(raw, fallbackLight = false) {
const s = String(raw || "").trim().toLowerCase();
if (s === "default") return DEFAULT_BASE_THEME;
if (_BASE_THEME_SET.has(s)) return s;
return fallbackLight ? "light" : DEFAULT_BASE_THEME;
}
function normalizeFactionSkin(raw) {
const s = String(raw || "").trim().toLowerCase();
if (!s || s === "none" || s === "default") return "";
return _FACTION_SKIN_SET.has(s) ? s : "";
}
function getFactionSkinById(raw) {
const id = normalizeFactionSkin(raw);
return _FACTION_SKIN_MAP.get(id) || null;
}
const DEFAULT_CUSTOM_PALETTE = Object.freeze({ primary: "", trim: "", secondary: "" });
const CUSTOM_PALETTE_SLOTS = Object.freeze([
Object.freeze({ key: "primary", label: "Interactive Accent", summary: "Links, active tabs, focus rings & primary buttons", minRatio: 4.5, ratioLabel: "4.5:1 AA text" }),
Object.freeze({ key: "trim", label: "Trim & Crest", summary: "Header borders, faction watermark & decorative accents", minRatio: 3.0, ratioLabel: "3.0:1 AA UI" }),
Object.freeze({ key: "secondary", label: "Secondary Highlight", summary: "Theme chrome highlights, reticles & secondary accents", minRatio: 3.0, ratioLabel: "3.0:1 AA UI" })
]);
function normalizeHexColor(raw) {
const s = String(raw || "").trim().toLowerCase();
if (/^#[0-9a-f]{6}$/.test(s)) return s;
if (/^#[0-9a-f]{3}$/.test(s)) {
return "#" + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
}
return "";
}
function normalizeCustomPalette(raw) {
const srcObj = raw && typeof raw === "object" ? raw : {};
return {
primary: normalizeHexColor(srcObj.primary),
trim: normalizeHexColor(srcObj.trim),
secondary: normalizeHexColor(srcObj.secondary)
};
}
function hasCustomPalette(raw) {
const cp = normalizeCustomPalette(raw);
return Boolean(cp.primary || cp.trim || cp.secondary);
}
function hexToRgb(hex) {
const norm = normalizeHexColor(hex);
if (!norm) return null;
return {
r: parseInt(norm.slice(1, 3), 16),
g: parseInt(norm.slice(3, 5), 16),
b: parseInt(norm.slice(5, 7), 16)
};
}
function rgbToHex(r, g, b) {
const clamp = v => Math.max(0, Math.min(255, Math.round(Number(v) || 0)));
return "#" + [clamp(r), clamp(g), clamp(b)].map(v => v.toString(16).padStart(2, "0")).join("");
}
function _rgbToHsl(r, g, b) {
const rn = r / 255;
const gn = g / 255;
const bn = b / 255;
const max = Math.max(rn, gn, bn);
const min = Math.min(rn, gn, bn);
const l = (max + min) / 2;
if (max === min) return { h: 0, s: 0, l };
const d = max - min;
const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
let h = 0;
if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
else if (max === gn) h = ((bn - rn) / d + 2) / 6;
else h = ((rn - gn) / d + 4) / 6;
return { h, s, l };
}
function _hslToRgb(h, s, l) {
if (s === 0) {
const v = Math.round(l * 255);
return { r: v, g: v, b: v };
}
const hue2rgb = (p, q, t) => {
let tt = t;
if (tt < 0) tt += 1;
if (tt > 1) tt -= 1;
if (tt < 1 / 6) return p + (q - p) * 6 * tt;
if (tt < 1 / 2) return q;
if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
return p;
};
const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
const p = 2 * l - q;
return {
r: Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
g: Math.round(hue2rgb(p, q, h) * 255),
b: Math.round(hue2rgb(p, q, h - 1 / 3) * 255)
};
}
function relativeLuminance(hex) {
const rgb = hexToRgb(hex);
if (!rgb) return 0;
const lin = v => {
const c = v / 255;
return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
};
return 0.2126 * lin(rgb.r) + 0.7152 * lin(rgb.g) + 0.0722 * lin(rgb.b);
}
function wcagContrastRatio(fgHex, bgHex) {
const l1 = relativeLuminance(fgHex);
const l2 = relativeLuminance(bgHex);
const hi = Math.max(l1, l2);
const lo = Math.min(l1, l2);
return (hi + 0.05) / (lo + 0.05);
}
function enforceWcagContrast(fgHex, bgHex, minRatio = 4.5) {
const originalHex = normalizeHexColor(fgHex);
if (!originalHex) return { hex: "", adjusted: false, ratio: 0, originalHex: "" };
const targetRatio = Math.max(1, Number(minRatio) || 4.5);
const bgs = (Array.isArray(bgHex) ? bgHex : [bgHex]).map(normalizeHexColor).filter(Boolean);
if (!bgs.length) {
return { hex: originalHex, adjusted: false, ratio: 21, originalHex };
}
const minContrast = hex => Math.min(...bgs.map(bg => wcagContrastRatio(hex, bg)));
const initialRatio = minContrast(originalHex);
if (initialRatio >= targetRatio) {
return { hex: originalHex, adjusted: false, ratio: Number(initialRatio.toFixed(2)), originalHex };
}
const rgb = hexToRgb(originalHex);
const hsl = _rgbToHsl(rgb.r, rgb.g, rgb.b);
const avgBgLum = bgs.reduce((acc, b) => acc + relativeLuminance(b), 0) / bgs.length;
const goLighter = avgBgLum < 0.5;
let lo = goLighter ? hsl.l : 0;
let hi = goLighter ? 1 : hsl.l;
let bestHex = goLighter ? "#ffffff" : "#000000";
let bestRatio = minContrast(bestHex);
for (let i = 0; i < 20; i++) {
const mid = (lo + hi) / 2;
const cRgb = _hslToRgb(hsl.h, hsl.s, mid);
const cHex = rgbToHex(cRgb.r, cRgb.g, cRgb.b);
const r = minContrast(cHex);
if (r >= targetRatio) {
bestHex = cHex;
bestRatio = r;
if (goLighter) hi = mid;
else lo = mid;
} else {
if (goLighter) lo = mid;
else hi = mid;
}
}
return { hex: bestHex, adjusted: true, ratio: Number(bestRatio.toFixed(2)), originalHex };
}
function resolvePaletteSurfaceHexes(factionId, isLight) {
const meta = getFactionSkinById(factionId) || getFactionSkinById("");
const tuple = meta && meta.swatches ? (isLight ? meta.swatches.light : meta.swatches.dark) : null;
const panelHex = (tuple && tuple[0]) || (isLight ? "#ffffff" : "#141c23");
const surfaceHex = isLight ? "#f5f8fa" : "#19232c";
return [panelHex, surfaceHex];
}
function getFactionSwatchTuple(factionId, isLight) {
const meta = getFactionSkinById(factionId) || getFactionSkinById("");
if (meta && meta.swatches) {
return isLight ? meta.swatches.light : meta.swatches.dark;
}
return isLight ? ["#ffffff", "#0c5f96", "#8a5e00"] : ["#141c23", "#76c1f8", "#eab95c"];
}
function normalizeAbilityDisplayMode(raw) {
const s = String(raw || "").trim().toLowerCase();
return ABILITY_DISPLAY_MODES.includes(s) ? s : DEFAULT_ABILITY_DISPLAY_MODE;
}
function getAbilityDisplayMode() {
 return _getBoolPref("abilityDisplayMode", normalizeAbilityDisplayMode, DEFAULT_ABILITY_DISPLAY_MODE);
}
function setAbilityDisplayMode(mode, opts) {
 return _setBoolPref("abilityDisplayMode", mode, normalizeAbilityDisplayMode, opts);
}
const _normBoolT = (raw, def) => (raw === true || raw === "true" || raw === 1 ? true : def);
const _normBoolF = (raw, def) => (raw === false || raw === "false" || raw === 0 ? false : def);
const _getBoolPref = (key, normalize, def) => normalize(typeof app === "object" && app ? app[key] : def);
const _setBoolPref = (key, value, normalize, opts = {}) => {
 const next = normalize(value);
 if (typeof app === "object" && app) app[key] = next;
 if (opts.save !== false) save();
 if (opts.render !== false && typeof render === "function") render();
 return next;
};
function normalizeHideUnavailableConditionalActions(raw) {
 return _normBoolF(raw, DEFAULT_HIDE_UNAVAILABLE_CONDITIONAL_ACTIONS);
}
function getHideUnavailableConditionalActions() {
 return _getBoolPref(
 "hideUnavailableConditionalActions",
 normalizeHideUnavailableConditionalActions,
 DEFAULT_HIDE_UNAVAILABLE_CONDITIONAL_ACTIONS
 );
}
function setHideUnavailableConditionalActions(val, opts) {
 return _setBoolPref("hideUnavailableConditionalActions", val, normalizeHideUnavailableConditionalActions, opts);
}
function normalizeHideExhaustedResourceActions(raw) {
 return _normBoolT(raw, DEFAULT_HIDE_EXHAUSTED_RESOURCE_ACTIONS);
}
function getHideExhaustedResourceActions() {
 return _getBoolPref(
 "hideExhaustedResourceActions",
 normalizeHideExhaustedResourceActions,
 DEFAULT_HIDE_EXHAUSTED_RESOURCE_ACTIONS
 );
}
function setHideExhaustedResourceActions(val, opts) {
 return _setBoolPref("hideExhaustedResourceActions", val, normalizeHideExhaustedResourceActions, opts);
}
function normalizeShowRoutedRidersInFreeAction(raw) {
 return _normBoolT(raw, DEFAULT_SHOW_ROUTED_RIDERS_IN_FREE_ACTION);
}
function getShowRoutedRidersInFreeAction() {
 return _getBoolPref(
 "showRoutedRidersInFreeAction",
 normalizeShowRoutedRidersInFreeAction,
 DEFAULT_SHOW_ROUTED_RIDERS_IN_FREE_ACTION
 );
}
function setShowRoutedRidersInFreeAction(val, opts) {
 return _setBoolPref("showRoutedRidersInFreeAction", val, normalizeShowRoutedRidersInFreeAction, opts);
}
function normalizeShowRoutedModalReactions(raw) {
 return _normBoolT(raw, DEFAULT_SHOW_ROUTED_MODAL_REACTIONS);
}
function getShowRoutedModalReactions() {
 return _getBoolPref(
 "showRoutedModalReactions",
 normalizeShowRoutedModalReactions,
 DEFAULT_SHOW_ROUTED_MODAL_REACTIONS
 );
}
function setShowRoutedModalReactions(val, opts) {
 return _setBoolPref("showRoutedModalReactions", val, normalizeShowRoutedModalReactions, opts);
}
function normalizeShowRoutedModalBonusActions(raw) {
 return _normBoolT(raw, DEFAULT_SHOW_ROUTED_MODAL_BONUS_ACTIONS);
}
function getShowRoutedModalBonusActions() {
 return _getBoolPref(
 "showRoutedModalBonusActions",
 normalizeShowRoutedModalBonusActions,
 DEFAULT_SHOW_ROUTED_MODAL_BONUS_ACTIONS
 );
}
function setShowRoutedModalBonusActions(val, opts) {
 return _setBoolPref("showRoutedModalBonusActions", val, normalizeShowRoutedModalBonusActions, opts);
}
function normalizeShowMovementOnlyGrants(raw) {
 return _normBoolT(raw, DEFAULT_SHOW_MOVEMENT_ONLY_GRANTS);
}
function getShowMovementOnlyGrants() {
 return _getBoolPref(
 "showMovementOnlyGrants",
 normalizeShowMovementOnlyGrants,
 DEFAULT_SHOW_MOVEMENT_ONLY_GRANTS
 );
}
function setShowMovementOnlyGrants(val, opts) {
 return _setBoolPref("showMovementOnlyGrants", val, normalizeShowMovementOnlyGrants, opts);
}
function normalizeHideConsumableActions(raw) {
 return _normBoolT(raw, DEFAULT_HIDE_CONSUMABLE_ACTIONS);
}
function getHideConsumableActions() {
 return _getBoolPref(
 "hideConsumableActions",
 normalizeHideConsumableActions,
 DEFAULT_HIDE_CONSUMABLE_ACTIONS
 );
}
function setHideConsumableActions(val, opts) {
 return _setBoolPref("hideConsumableActions", val, normalizeHideConsumableActions, opts);
}
function normalizeHideSituationalPills(raw) {
 return _normBoolT(raw, DEFAULT_HIDE_SITUATIONAL_PILLS);
}
function getHideSituationalPills() {
 return _getBoolPref(
 "hideSituationalPills",
 normalizeHideSituationalPills,
 DEFAULT_HIDE_SITUATIONAL_PILLS
 );
}
function setHideSituationalPills(val, opts) {
 return _setBoolPref("hideSituationalPills", val, normalizeHideSituationalPills, opts);
}
function normalizeEncumbranceMode(raw) {
 const s = String(raw || "").trim().toLowerCase();
 return s === "variant" ? "variant" : DEFAULT_ENCUMBRANCE_MODE;
}
function normalizeAlignmentForceColor(raw) {
 return _normBoolF(raw, DEFAULT_ALIGNMENT_FORCE_COLOR);
}
function getAlignmentForceColor() {
 return _getBoolPref(
 "alignmentForceColor",
 normalizeAlignmentForceColor,
 DEFAULT_ALIGNMENT_FORCE_COLOR
 );
}
function setAlignmentForceColor(val, opts) {
 return _setBoolPref("alignmentForceColor", val, normalizeAlignmentForceColor, opts);
}
function normalizeSheetWidth(raw) {
const s = String(raw || "").trim().toLowerCase();
return _SHEET_WIDTH_MAP.has(s) ? s : DEFAULT_SHEET_WIDTH;
}
function getSheetWidthPreset(raw) {
return _SHEET_WIDTH_MAP.get(normalizeSheetWidth(raw)) || _SHEET_WIDTH_MAP.get(DEFAULT_SHEET_WIDTH);
}
function getSheetWidth() {
return normalizeSheetWidth(typeof app === "object" && app ? app.sheetWidth : DEFAULT_SHEET_WIDTH);
}
function setSheetWidth(mode, opts = {}) {
const next = normalizeSheetWidth(mode);
if (typeof app === "object" && app) {
app.sheetWidth = next;
}
if (opts.save !== false) save();
if (opts.render !== false && typeof render === "function") render();
return next;
}
const SW5E_HEADER_DECORATORS = Object.freeze([
Object.freeze({ id: "none", label: "Clean (Default)", summary: "Standard uncluttered sheet header" }),
Object.freeze({ id: "class-emblem", label: "Class Emblem", summary: "Tinted SW5e class crest across top, sheet, and binder headers" }),
Object.freeze({ id: "holo-rule", label: "Datapad Rule", summary: "Stepped Star Wars datapad hairline rule across sheet headers" }),
Object.freeze({ id: "telemetry-bar", label: "Tactical Strip", summary: "Bridge-console command strip and top datum accent rails" })
]);
const SW5E_PANEL_DECORATORS = Object.freeze([
Object.freeze({ id: "none", label: "Clean (Default)", summary: "Standard uncluttered panel frames" }),
Object.freeze({ id: "corner-notches", label: "Corner Brackets", summary: "Crisp 4-corner L-brackets and accent-tipped section dividers" }),
Object.freeze({ id: "datapad-bezel", label: "Datapad Bezel", summary: "Recessed top rail, bevel caps, and center-weighted dividers" }),
Object.freeze({ id: "holo-trim", label: "Holo Trim", summary: "Tinted perimeter rim, subtle edge glow, and dual-tone hairlines" })
]);
const SW5E_PORTRAIT_DECORATORS = Object.freeze([
Object.freeze({ id: "none", label: "Clean (Default)", summary: "Standard portrait without extra frame" }),
Object.freeze({ id: "holo-ring", label: "Holo Ring", summary: "Crisp double-ring accent border around portrait" }),
Object.freeze({ id: "targeting-brackets", label: "Reticle Brackets", summary: "L-shaped tactical corner brackets around portrait" }),
Object.freeze({ id: "gilded-crest", label: "Crest Halo", summary: "Warm gilded double-ring halo around portrait" })
]);
const SW5E_CLASS_THEME_PRESETS = Object.freeze([
Object.freeze({ id: "berserker", label: "Berserker", baseTheme: "ship-hud", faction: "mandalorian", headerAccent: "telemetry-bar", panelFlair: "corner-notches", portraitFrame: "targeting-brackets", iconUrl: "assets/classes/berserker.svg", summary: "Ship HUD · Mandalorian · Tactical Strip & Reticle" }),
Object.freeze({ id: "consular", label: "Consular", baseTheme: "starfield", faction: "jedi-order", headerAccent: "class-emblem", panelFlair: "holo-trim", portraitFrame: "gilded-crest", iconUrl: "assets/classes/consular.svg", summary: "Default · Jedi Order · Class Emblem & Crest Halo" }),
Object.freeze({ id: "engineer", label: "Engineer", baseTheme: "holopad", faction: "galactic-republic", headerAccent: "holo-rule", panelFlair: "datapad-bezel", portraitFrame: "targeting-brackets", iconUrl: "assets/classes/engineer.svg", summary: "Holopad · Galactic Republic · Datapad Rule & Reticle" }),
Object.freeze({ id: "fighter", label: "Fighter", baseTheme: "ship-hud", faction: "rebel-alliance", headerAccent: "telemetry-bar", panelFlair: "corner-notches", portraitFrame: "targeting-brackets", iconUrl: "assets/classes/fighter.svg", summary: "Ship HUD · Rebel Alliance · Tactical Strip & Reticle" }),
Object.freeze({ id: "guardian", label: "Guardian", baseTheme: "starfield", faction: "old-republic", headerAccent: "class-emblem", panelFlair: "holo-trim", portraitFrame: "gilded-crest", iconUrl: "assets/classes/guardian.svg", summary: "Default · Old Republic · Class Emblem & Crest Halo" }),
Object.freeze({ id: "monk", label: "Monk", baseTheme: "holopad", faction: "jedi-order", headerAccent: "class-emblem", panelFlair: "holo-trim", portraitFrame: "holo-ring", iconUrl: "assets/classes/monk.svg", summary: "Holopad · Jedi Order · Class Emblem & Holo Ring" }),
Object.freeze({ id: "operative", label: "Operative", baseTheme: "holopad", faction: "fulcrum", headerAccent: "holo-rule", panelFlair: "datapad-bezel", portraitFrame: "holo-ring", iconUrl: "assets/classes/operative.svg", summary: "Holopad · Fulcrum · Datapad Rule & Holo Ring" }),
Object.freeze({ id: "scholar", label: "Scholar", baseTheme: "holopad", faction: "galactic-senate", headerAccent: "class-emblem", panelFlair: "holo-trim", portraitFrame: "gilded-crest", iconUrl: "assets/classes/scholar.svg", summary: "Holopad · Galactic Senate · Class Emblem & Crest Halo" }),
Object.freeze({ id: "scout", label: "Scout", baseTheme: "ship-hud", faction: "bounty-hunter", headerAccent: "telemetry-bar", panelFlair: "corner-notches", portraitFrame: "targeting-brackets", iconUrl: "assets/classes/scout.svg", summary: "Ship HUD · Bounty Hunter · Tactical Strip & Reticle" }),
Object.freeze({ id: "sentinel", label: "Sentinel", baseTheme: "starfield", faction: "new-republic", headerAccent: "holo-rule", panelFlair: "datapad-bezel", portraitFrame: "holo-ring", iconUrl: "assets/classes/sentinel.svg", summary: "Default · New Republic · Datapad Rule & Holo Ring" })
]);
const _HEADER_DECORATOR_SET = new Set(SW5E_HEADER_DECORATORS.map(d => d.id));
const _PANEL_DECORATOR_SET = new Set(SW5E_PANEL_DECORATORS.map(d => d.id));
const _PORTRAIT_DECORATOR_SET = new Set(SW5E_PORTRAIT_DECORATORS.map(d => d.id));
const _HEADER_DECORATOR_ORDER = Object.freeze(SW5E_HEADER_DECORATORS.map(d => d.id).filter(id => id !== "none"));
const _PANEL_DECORATOR_ORDER = Object.freeze(SW5E_PANEL_DECORATORS.map(d => d.id).filter(id => id !== "none"));
const _PORTRAIT_DECORATOR_ORDER = Object.freeze(SW5E_PORTRAIT_DECORATORS.map(d => d.id).filter(id => id !== "none"));
const PORTRAIT_MUTEX_RING_IDS = Object.freeze(["holo-ring", "gilded-crest"]);
const _PORTRAIT_MUTEX_RING_SET = new Set(PORTRAIT_MUTEX_RING_IDS);
const _CLASS_THEME_PRESET_MAP = new Map(SW5E_CLASS_THEME_PRESETS.map(p => [p.id, p]));
function normalizeHeaderDecorator(raw) {
const s = String(raw || "").trim().toLowerCase();
if (!s || s === "default") return "none";
return _HEADER_DECORATOR_SET.has(s) ? s : "none";
}
function normalizePanelDecorator(raw) {
const s = String(raw || "").trim().toLowerCase();
if (!s || s === "default") return "none";
return _PANEL_DECORATOR_SET.has(s) ? s : "none";
}
function normalizePortraitDecorator(raw) {
const s = String(raw || "").trim().toLowerCase();
if (!s || s === "default") return "none";
return _PORTRAIT_DECORATOR_SET.has(s) ? s : "none";
}
function _normalizeDecoratorArray(rawList, legacySingle, normalizeFn, canonicalOrder, mutexSet) {
const collected = [];
if (Array.isArray(rawList)) {
for (const item of rawList) {
const id = normalizeFn(item);
if (id === "none") continue;
if (mutexSet && mutexSet.has(id)) {
for (let i = collected.length - 1; i >= 0; i--) {
if (mutexSet.has(collected[i])) collected.splice(i, 1);
}
}
if (!collected.includes(id)) collected.push(id);
}
} else if (legacySingle !== undefined && legacySingle !== null) {
const id = normalizeFn(legacySingle);
if (id !== "none") collected.push(id);
}
const picked = new Set(collected);
return canonicalOrder.filter(id => picked.has(id));
}
function normalizeUiDecorators(raw) {
if (!_isPlainSessionObj(raw)) {
return {
headerAccents: [],
panelFlairs: [],
portraitFrames: [],
headerAccent: "none",
panelFlair: "none",
portraitFrame: "none"
};
}
const headerAccents = _normalizeDecoratorArray(raw.headerAccents, raw.headerAccent, normalizeHeaderDecorator, _HEADER_DECORATOR_ORDER, null);
const panelFlairs = _normalizeDecoratorArray(raw.panelFlairs, raw.panelFlair, normalizePanelDecorator, _PANEL_DECORATOR_ORDER, null);
const portraitFrames = _normalizeDecoratorArray(raw.portraitFrames, raw.portraitFrame, normalizePortraitDecorator, _PORTRAIT_DECORATOR_ORDER, _PORTRAIT_MUTEX_RING_SET);
return {
headerAccents,
panelFlairs,
portraitFrames,
headerAccent: headerAccents[0] || "none",
panelFlair: panelFlairs[0] || "none",
portraitFrame: portraitFrames[0] || "none"
};
}
function toggleUiDecorator(current, axis, rawId) {
const norm = normalizeUiDecorators(current);
const axisKey = String(axis || "").trim().toLowerCase();
let targetKey = null;
let normalizeFn = null;
let mutexSet = null;
if (axisKey === "header" || axisKey === "headeraccents" || axisKey === "headeraccent") {
targetKey = "headerAccents";
normalizeFn = normalizeHeaderDecorator;
} else if (axisKey === "panel" || axisKey === "panelflairs" || axisKey === "panelflair") {
targetKey = "panelFlairs";
normalizeFn = normalizePanelDecorator;
} else if (axisKey === "portrait" || axisKey === "portraitframes" || axisKey === "portraitframe") {
targetKey = "portraitFrames";
normalizeFn = normalizePortraitDecorator;
mutexSet = _PORTRAIT_MUTEX_RING_SET;
} else {
return norm;
}
const token = String(rawId || "").trim().toLowerCase();
const next = {
headerAccents: norm.headerAccents.slice(),
panelFlairs: norm.panelFlairs.slice(),
portraitFrames: norm.portraitFrames.slice()
};
if (!token || token === "none" || token === "clear" || token === "default") {
next[targetKey] = [];
return normalizeUiDecorators(next);
}
const id = normalizeFn(token);
if (id === "none") return norm;
const arr = next[targetKey];
const idx = arr.indexOf(id);
if (idx >= 0) {
arr.splice(idx, 1);
} else {
if (mutexSet && mutexSet.has(id)) {
for (let i = arr.length - 1; i >= 0; i--) {
if (mutexSet.has(arr[i])) arr.splice(i, 1);
}
}
arr.push(id);
}
return normalizeUiDecorators(next);
}
function getClassThemePresetById(raw) {
const key = String(raw || "").trim().toLowerCase();
return key ? (_CLASS_THEME_PRESET_MAP.get(key) || null) : null;
}
function resolveClassThemePreset(profile, session) {
if (!profile || profile.isStatblock) return null;
const primaryName = (Array.isArray(profile.classes) && profile.classes[0]?.name) || profile.className || "";
return getClassThemePresetById(primaryName);
}
const SW5E_CANONICAL_ALIGNMENTS = Object.freeze([
"Lawful Light", "Neutral Light", "Chaotic Light",
"Lawful Balanced", "Neutral Balanced", "Chaotic Balanced",
"Lawful Dark", "Neutral Dark", "Chaotic Dark"
]);
const SW5E_ALIGNMENT_ROLL_TABLES = Object.freeze({
morality: Object.freeze([
{ min: 1, max: 2, label: "Light", summary: "Usually the needs of others outweigh my own" },
{ min: 3, max: 4, label: "Dark", summary: "Usually my needs outweigh others'" },
{ min: 5, max: 6, label: "Balanced", summary: "Usually circumstances dictate whose needs are more important" }
]),
society: Object.freeze([
{ min: 1, max: 2, label: "Lawful", summary: "The means are as important as the end" },
{ min: 3, max: 4, label: "Chaotic", summary: "The ends justify the means" },
{ min: 5, max: 6, label: "Neutral", summary: "Either the ends or the means may be more important, depending" }
])
});
function rollSw5eAlignment(rng = Math.random) {
const rollD6 = () => 1 + Math.floor(rng() * 6);
const moralityRoll = rollD6();
const societyRoll = rollD6();
const mRow = SW5E_ALIGNMENT_ROLL_TABLES.morality.find(r => moralityRoll >= r.min && moralityRoll <= r.max) || SW5E_ALIGNMENT_ROLL_TABLES.morality[2];
const sRow = SW5E_ALIGNMENT_ROLL_TABLES.society.find(r => societyRoll >= r.min && societyRoll <= r.max) || SW5E_ALIGNMENT_ROLL_TABLES.society[2];
return {
alignment: sRow.label + " " + mRow.label,
morality: mRow.label,
society: sRow.label,
moralityRoll,
societyRoll
};
}
const CHARACTERISTIC_KEY_MAP = Object.freeze({
alignment: "alignment",
gender: "gender",
sex: "gender",
"sex / gender": "gender",
placeofbirth: "placeOfBirth",
"place of birth": "placeOfBirth",
age: "age",
height: "height",
weight: "weight",
eyes: "eyes",
skin: "skin",
hair: "hair",
appearance: "appearance",
personalitytraits: "personalityTraits",
"personality traits": "personalityTraits",
personality: "personalityTraits",
ideals: "ideals",
ideal: "ideals",
bonds: "bonds",
bond: "bonds",
flaws: "flaws",
flaw: "flaws",
backstory: "backstory"
});
const CHARACTERISTIC_ORDER = Object.freeze([
"alignment", "gender", "placeOfBirth", "age", "height", "weight",
"eyes", "skin", "hair", "appearance", "personalityTraits",
"ideals", "bonds", "flaws", "backstory"
]);
const CHARACTERISTIC_LABELS = Object.freeze({
alignment: "Alignment",
gender: "Sex / Gender",
placeOfBirth: "Place of Birth",
age: "Age",
height: "Height",
weight: "Weight",
eyes: "Eyes",
skin: "Skin",
hair: "Hair",
appearance: "Appearance",
personalityTraits: "Personality Traits",
ideals: "Ideals",
bonds: "Bonds",
flaws: "Flaws",
backstory: "Backstory"
});
function normalizeCharacteristics(raw) {
if (!_isPlainSessionObj(raw)) return {};
const out = {};
const entries = Object.entries(raw);
for (const [k, v] of entries) {
if (typeof v !== "string") continue;
const trimmed = v.trim();
if (!trimmed) continue;
if (CHARACTERISTIC_ORDER.includes(k)) {
out[k] = trimmed;
}
}
for (const [k, v] of entries) {
if (typeof v !== "string") continue;
const trimmed = v.trim();
if (!trimmed) continue;
if (CHARACTERISTIC_ORDER.includes(k)) continue;
const normKey = k.trim().toLowerCase().replace(/\s+/g, " ");
const mapped = CHARACTERISTIC_KEY_MAP[normKey] || CHARACTERISTIC_KEY_MAP[normKey.replace(/\s+/g, "")];
if (mapped) {
if (!out[mapped]) out[mapped] = trimmed;
} else {
out[k.trim()] = trimmed;
}
}
return out;
}
let fallbackID = 0;
const newID = () => globalThis.crypto?.randomUUID?.() || Date.now() + "-" + (++fallbackID);
const SW5E_PORTRAIT_SOURCES = Object.freeze(["auto", "archetype", "class", "species", "preset", "artwork", "custom"]);
const SW5E_PORTRAIT_SHAPES = Object.freeze(["circle", "rounded"]);
const SW5E_PORTRAIT_PRESET_CATEGORIES = Object.freeze([
Object.freeze({ id: "all", label: "All" }),
Object.freeze({ id: "faction", label: "Factions" }),
Object.freeze({ id: "faction-bonus", label: "Bonus Crests" }),
Object.freeze({ id: "class", label: "Classes" })
]);
const _mkPresets = (cat, dir, pairs) => pairs.map(([s, l]) => Object.freeze({ id: cat + ":" + s, label: l, category: cat, url: dir + s + ".svg" }));
const SW5E_PORTRAIT_PRESETS = Object.freeze([
..._mkPresets("faction", "assets/factions/", [
["black-sun","Black Sun"],["bounty-hunter-batuu","Bounty Hunters (Batuu)"],["bounty-hunter-house-benelex","House Benelex"],
["chiss-ascendancy","Chiss Ascendancy"],["cis","CIS (Separatists)"],["crimson-dawn","Crimson Dawn"],["eternal-empire","Eternal Empire"],
["first-order","First Order"],["fulcrum","Fulcrum"],["galactic-empire","Galactic Empire"],["galactic-republic","Galactic Republic"],
["galactic-senate","Galactic Senate"],["hutt-cartel","Hutt Cartel"],["jedi-order","Jedi Order"],["mandalorian","Mandalorian"],
["new-republic","New Republic"],["old-republic","Old Republic"],["pyke-syndicate","Pyke Syndicate"],["rebel-alliance","Rebel Alliance"],
["resistance","Resistance"],["sith","Sith"],["sith-empire","Sith Empire"],["trade-federation","Trade Federation"]
]),
..._mkPresets("faction-bonus", "assets/factions/bonus/", [
["clan-mudhorn","Clan Mudhorn"],["clan-vizsla","Clan Vizsla"],["clan-wren","Clan Wren"],["corporate-sector-authority","Corporate Sector Authority"],
["czerka-corporation","Czerka Corporation"],["inferno-squad","Inferno Squad"],["jedi-order-sw5e","Jedi Order (SW5e)"],["nihil","Nihil"],
["nite-owls","Nite Owls"],["rogue-squadron","Rogue Squadron"],["shadow-collective","Shadow Collective"],["the-exchange","The Exchange"],
["wolfpack","Wolfpack"],["zann-consortium","Zann Consortium"]
]),
..._mkPresets("class", "assets/classes/", [
["berserker","Berserker"],["consular","Consular"],["engineer","Engineer"],["fighter","Fighter"],["guardian","Guardian"],
["monk","Monk"],["operative","Operative"],["scholar","Scholar"],["scout","Scout"],["sentinel","Sentinel"]
])
]);
const _SW5E_PORTRAIT_PRESET_MAP = new Map(SW5E_PORTRAIT_PRESETS.map(p => [p.id, p]));
function getPortraitPresetById(id) {
const key = typeof id === "string" ? id.trim().toLowerCase() : "";
return key ? (_SW5E_PORTRAIT_PRESET_MAP.get(key) || null) : null;
}
const SW5E_FACTION_SYMBOLS = Object.freeze([
Object.freeze({ id: "match", label: "Match palette", category: "special", url: "" }),
Object.freeze({ id: "none", label: "None", category: "special", url: "" }),
...SW5E_PORTRAIT_PRESETS
]);
const _FACTION_SYMBOL_MAP = new Map(SW5E_FACTION_SYMBOLS.map(s => [s.id, s]));
const _FACTION_URL_TO_PRESET_ID = new Map(SW5E_PORTRAIT_PRESETS.map(p => [p.url, p.id]));
function normalizeFactionSymbol(raw) {
const s = String(raw || "").trim().toLowerCase();
if (!s || s === "match" || s === "default" || s === "auto") return DEFAULT_FACTION_SYMBOL;
if (s === "none" || s === "off") return "none";
if (_SW5E_PORTRAIT_PRESET_MAP.has(s)) return s;
if (_FACTION_SKIN_MAP.has(s)) {
const skin = _FACTION_SKIN_MAP.get(s);
const mapped = skin && skin.crestUrl ? _FACTION_URL_TO_PRESET_ID.get(skin.crestUrl) : "";
if (mapped) return mapped;
}
if (_CLASS_THEME_PRESET_MAP.has(s)) {
const clsId = "class:" + s;
if (_SW5E_PORTRAIT_PRESET_MAP.has(clsId)) return clsId;
}
return DEFAULT_FACTION_SYMBOL;
}
function getFactionSymbolById(raw) {
const id = normalizeFactionSymbol(raw);
return _FACTION_SYMBOL_MAP.get(id) || _FACTION_SYMBOL_MAP.get(DEFAULT_FACTION_SYMBOL) || null;
}
function _clampSymbolLayoutInt(raw, min, max, fallback) {
if (typeof raw === "boolean" || raw === null || raw === undefined || (typeof raw === "string" && raw.trim() === "")) {
return fallback;
}
const n = Number(raw);
if (!Number.isFinite(n)) return fallback;
const clamped = Math.max(min, Math.min(max, Math.round(n)));
return clamped === 0 ? 0 : clamped;
}
function _normalizeSymbolLayoutOpacity(raw) {
if (typeof raw === "boolean" || raw === null || raw === undefined || (typeof raw === "string" && raw.trim() === "")) {
return null;
}
const n = Number(raw);
if (!Number.isFinite(n) || n <= 0) return null;
return Math.max(SW5E_SYMBOL_LAYOUT_BOUNDS.opacityMin, Math.min(SW5E_SYMBOL_LAYOUT_BOUNDS.opacityMax, Math.round(n)));
}
function normalizeFactionSymbolLayout(raw) {
const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
const rawPos = typeof src.position === "string" ? src.position.trim().toLowerCase() : "";
const rawSize = typeof src.size === "string" ? src.size.trim().toLowerCase() : "";
return {
position: _SYMBOL_POSITION_SET.has(rawPos) ? rawPos : DEFAULT_FACTION_SYMBOL_LAYOUT.position,
size: _SYMBOL_SIZE_SET.has(rawSize) ? rawSize : DEFAULT_FACTION_SYMBOL_LAYOUT.size,
offsetX: _clampSymbolLayoutInt(src.offsetX, SW5E_SYMBOL_LAYOUT_BOUNDS.offsetMin, SW5E_SYMBOL_LAYOUT_BOUNDS.offsetMax, DEFAULT_FACTION_SYMBOL_LAYOUT.offsetX),
offsetY: _clampSymbolLayoutInt(src.offsetY, SW5E_SYMBOL_LAYOUT_BOUNDS.offsetMin, SW5E_SYMBOL_LAYOUT_BOUNDS.offsetMax, DEFAULT_FACTION_SYMBOL_LAYOUT.offsetY),
scale: _clampSymbolLayoutInt(src.scale, SW5E_SYMBOL_LAYOUT_BOUNDS.scaleMin, SW5E_SYMBOL_LAYOUT_BOUNDS.scaleMax, DEFAULT_FACTION_SYMBOL_LAYOUT.scale),
opacity: _normalizeSymbolLayoutOpacity(src.opacity)
};
}
function resolveFactionSymbol(faction, factionSymbol) {
const f = normalizeFactionSkin(faction);
const sym = normalizeFactionSymbol(factionSymbol);
const paletteMeta = f ? getFactionSkinById(f) : null;
if (sym === "none") {
return { mode: "none", id: "", label: "None", url: "", aurebeshDecode: false };
}
if (sym === "match") {
if (paletteMeta && paletteMeta.id && paletteMeta.ready && paletteMeta.crestUrl) {
return {
mode: "match",
id: paletteMeta.id,
label: paletteMeta.label,
url: paletteMeta.crestUrl,
aurebeshDecode: Boolean(paletteMeta.aurebeshDecode)
};
}
return { mode: "match", id: "", label: "None", url: "", aurebeshDecode: false };
}
const preset = getPortraitPresetById(sym);
if (preset && preset.url) {
return {
mode: "custom",
id: preset.id,
label: preset.label,
url: preset.url,
aurebeshDecode: Boolean(paletteMeta && paletteMeta.aurebeshDecode)
};
}
return { mode: "none", id: "", label: "None", url: "", aurebeshDecode: false };
}
const DEFAULT_REDUCE_ANIMATIONS = false;
function normalizeReduceAnimations(raw) {
return Boolean(raw);
}
const DEFAULT_GLOBAL_APPEARANCE = Object.freeze({
faction: "",
customPalette: Object.freeze({ primary: "", trim: "", secondary: "" }),
factionSymbol: DEFAULT_FACTION_SYMBOL,
factionSymbolLayout: DEFAULT_FACTION_SYMBOL_LAYOUT,
uiDecorators: Object.freeze({
headerAccents: Object.freeze([]),
panelFlairs: Object.freeze([]),
portraitFrames: Object.freeze([]),
headerAccent: "none",
panelFlair: "none",
portraitFrame: "none"
}),
reduceAnimations: DEFAULT_REDUCE_ANIMATIONS
});
function normalizeGlobalAppearance(raw) {
const src = _isPlainSessionObj(raw) ? raw : {};
return {
faction: normalizeFactionSkin(src.faction),
customPalette: normalizeCustomPalette(src.customPalette),
factionSymbol: normalizeFactionSymbol(src.factionSymbol),
factionSymbolLayout: normalizeFactionSymbolLayout(src.factionSymbolLayout),
uiDecorators: normalizeUiDecorators(src.uiDecorators),
reduceAnimations: normalizeReduceAnimations(src.reduceAnimations)
};
}
function normalizeAppearanceOverrides(raw) {
const src = _isPlainSessionObj(raw) ? raw : {};
return {
faction: Boolean(src.faction),
customPalette: Boolean(src.customPalette),
factionSymbol: Boolean(src.factionSymbol),
factionSymbolLayout: Boolean(src.factionSymbolLayout),
uiDecorators: Boolean(src.uiDecorators)
};
}
function resolveEffectiveAppearance(session, globalAppearance) {
const ga = normalizeGlobalAppearance(globalAppearance);
if (!session || typeof session !== "object") {
return { ...ga, source: "global" };
}
const ov = normalizeAppearanceOverrides(session.appearanceOverrides);
const sFaction = normalizeFactionSkin(session.faction);
const faction = sFaction || (ov.faction ? "" : ga.faction);
const sCP = normalizeCustomPalette(session.customPalette);
const customPalette = {
primary: sCP.primary || (ov.customPalette ? "" : ga.customPalette.primary),
trim: sCP.trim || (ov.customPalette ? "" : ga.customPalette.trim),
secondary: sCP.secondary || (ov.customPalette ? "" : ga.customPalette.secondary)
};
const sSym = normalizeFactionSymbol(session.factionSymbol);
const factionSymbol = sSym !== DEFAULT_FACTION_SYMBOL
? sSym
: (ov.factionSymbol ? DEFAULT_FACTION_SYMBOL : ga.factionSymbol);
const sLayout = normalizeFactionSymbolLayout(session.factionSymbolLayout);
const hasCustomLayout = ov.factionSymbolLayout ||
sLayout.position !== DEFAULT_FACTION_SYMBOL_LAYOUT.position ||
sLayout.size !== DEFAULT_FACTION_SYMBOL_LAYOUT.size ||
sLayout.offsetX !== DEFAULT_FACTION_SYMBOL_LAYOUT.offsetX ||
sLayout.offsetY !== DEFAULT_FACTION_SYMBOL_LAYOUT.offsetY ||
sLayout.scale !== DEFAULT_FACTION_SYMBOL_LAYOUT.scale ||
sLayout.opacity !== DEFAULT_FACTION_SYMBOL_LAYOUT.opacity;
const factionSymbolLayout = hasCustomLayout ? sLayout : ga.factionSymbolLayout;
const sDec = normalizeUiDecorators(session.uiDecorators);
const hasCustomDec = ov.uiDecorators ||
sDec.headerAccents.length > 0 ||
sDec.panelFlairs.length > 0 ||
sDec.portraitFrames.length > 0;
const uiDecorators = hasCustomDec ? sDec : ga.uiDecorators;
return {
faction,
customPalette,
factionSymbol,
factionSymbolLayout,
uiDecorators,
reduceAnimations: ga.reduceAnimations,
source: "character"
};
}
function getGlobalAppearance() {
if (typeof app === "object" && app) {
app.globalAppearance = normalizeGlobalAppearance(app.globalAppearance);
return app.globalAppearance;
}
return normalizeGlobalAppearance(null);
}
function updateGlobalAppearance(label, mutator, opts = {}) {
const prevGa = normalizeGlobalAppearance(app.globalAppearance);
const nextGa = normalizeGlobalAppearance(structuredClone(prevGa));
const prevTheme = normalizeBaseTheme(app.theme, Boolean(app.light));
const prevLight = Boolean(app.light);
if (typeof mutator === "function") mutator(nextGa);
const normalizedNext = normalizeGlobalAppearance(nextGa);
if (typeof opts.theme === "string") {
app.theme = normalizeBaseTheme(opts.theme, opts.theme === "light");
app.light = app.theme === "light";
}
app.globalAppearance = normalizedNext;
if (!Array.isArray(app.history)) app.history = [];
app.history.push({
label: String(label || "Updated app appearance"),
globalAppearanceUndo: {
globalAppearance: prevGa,
theme: typeof opts.theme === "string" ? prevTheme : undefined,
light: typeof opts.theme === "string" ? prevLight : undefined
}
});
if (app.history.length > historyLimit) app.history.shift();
notice = String(label || "Updated app appearance");
save();
if (opts.render !== false && typeof render === "function") render({ full: true });
else if (typeof applyThemeAttributes === "function") applyThemeAttributes();
return app.globalAppearance;
}
function setGlobalAppearance(patch, opts = {}) {
const cur = getGlobalAppearance();
const next = normalizeGlobalAppearance({ ...cur, ...(patch && typeof patch === "object" ? patch : {}) });
if (_deepEqual(cur, next)) return cur;
return updateGlobalAppearance(opts.label || "Updated app appearance", ga => {
ga.faction = next.faction;
ga.customPalette = next.customPalette;
ga.factionSymbol = next.factionSymbol;
ga.factionSymbolLayout = next.factionSymbolLayout;
ga.uiDecorators = next.uiDecorators;
ga.reduceAnimations = next.reduceAnimations;
}, opts);
}
function getReduceAnimations() {
return Boolean(getGlobalAppearance().reduceAnimations);
}
function setReduceAnimations(enabled, opts = {}) {
const nextVal = normalizeReduceAnimations(enabled);
const label = opts.label || (nextVal ? "Enabled Reduce animations" : "Disabled Reduce animations");
return setGlobalAppearance({ reduceAnimations: nextVal }, { ...opts, label });
}
const DEFAULT_GLOBAL_RULES = Object.freeze({
ignorePrerequisites: false,
ignoreHandLimits: false
});
function normalizeGlobalRules(raw) {
const src = _isPlainSessionObj(raw) ? raw : {};
return {
ignorePrerequisites: Boolean(src.ignorePrerequisites),
ignoreHandLimits: Boolean(src.ignoreHandLimits)
};
}
function _normTriBool(v) { return v === true ? true : (v === false ? false : null); }
function normalizeIgnorePrerequisitesOverride(raw) { return _normTriBool(raw); }
function normalizeIgnoreHandLimitsOverride(raw) { return _normTriBool(raw); }
function normalizeHandCapacityOverride(raw) {
if (raw === null || raw === undefined || raw === "" || typeof raw === "boolean") return null;
const t = Math.trunc(Number(raw));
return Number.isFinite(t) && t >= 1 ? t : null;
}
function getGlobalRules() {
if (typeof app === "object" && app) {
app.globalRules = normalizeGlobalRules(app.globalRules);
return app.globalRules;
}
return normalizeGlobalRules(null);
}
function updateGlobalRules(label, mutator, opts = {}) {
const prevGr = normalizeGlobalRules(app.globalRules);
const nextGr = normalizeGlobalRules(structuredClone(prevGr));
if (typeof mutator === "function") mutator(nextGr);
const normalizedNext = normalizeGlobalRules(nextGr);
app.globalRules = normalizedNext;
if (!Array.isArray(app.history)) app.history = [];
app.history.push({
label: String(label || "Updated house rules"),
globalRulesUndo: {
globalRules: prevGr
}
});
if (app.history.length > historyLimit) app.history.shift();
if (typeof markCharacterAuditDirty === "function") markCharacterAuditDirty();
notice = String(label || "Updated house rules");
save();
if (opts.render !== false && typeof render === "function") render({ full: true });
return app.globalRules;
}
function setGlobalRules(patch, opts = {}) {
const cur = getGlobalRules();
const next = normalizeGlobalRules({ ...cur, ...(patch && typeof patch === "object" ? patch : {}) });
if (_deepEqual(cur, next)) return cur;
return updateGlobalRules(opts.label || "Updated house rules", gr => {
gr.ignorePrerequisites = next.ignorePrerequisites;
gr.ignoreHandLimits = next.ignoreHandLimits;
}, opts);
}
function normalizePortraitPresetId(raw) {
const found = getPortraitPresetById(raw);
return found ? found.id : "";
}
function normalizePortraitArtworkUrl(raw) {
if (typeof raw !== "string") return "";
const cleaned = raw.trim().replace(/\\/g, "/");
if (!cleaned || cleaned.includes("..") || /^https?:/i.test(cleaned)) return "";
return /^assets\/artwork\/[a-z0-9_-]+\/[a-z0-9_.-]+\.(?:webp|png|jpe?g)$/i.test(cleaned) ? cleaned : "";
}
const SW5E_PORTRAIT_LIMITS = Object.freeze({
maxDimension: 384,
minDimension: 160,
maxDataUrlChars: 160000,
maxInputFileBytes: 15 * 1024 * 1024,
webpQuality: 0.82,
jpegQuality: 0.84,
minQuality: 0.45
});
const SW5E_PORTRAIT_DEFAULTS = Object.freeze({
source: "auto",
shape: "circle",
zoom: 1,
focalX: 50,
focalY: 20,
imageIndex: 0,
presetId: "",
artworkUrl: "",
artworkLabel: "",
customDataUrl: ""
});
function estimatePortraitDataUrlBytes(dataUrl) {
if (typeof dataUrl !== "string") return 0;
const comma = dataUrl.indexOf(";base64,");
if (comma < 0) return 0;
const b64 = dataUrl.slice(comma + 8).trim();
if (!b64) return 0;
const pad = b64.endsWith("==") ? 2 : (b64.endsWith("=") ? 1 : 0);
return Math.max(0, Math.floor((b64.length * 3) / 4) - pad);
}
function normalizePortraitConfig(raw) {
const src = _isPlainSessionObj(raw) ? raw : {};
const rawSource = typeof src.source === "string" ? src.source.trim().toLowerCase() : "";
const rawShape = typeof src.shape === "string" ? src.shape.trim().toLowerCase() : "";
const shape = SW5E_PORTRAIT_SHAPES.includes(rawShape) ? rawShape : SW5E_PORTRAIT_DEFAULTS.shape;
const numZoom = Number(src.zoom);
const zoom = Number.isFinite(numZoom)
? Math.round(Math.min(2.5, Math.max(1, numZoom)) * 100) / 100
: SW5E_PORTRAIT_DEFAULTS.zoom;
const numX = Number(src.focalX);
const focalX = Number.isFinite(numX)
? Math.round(Math.min(100, Math.max(0, numX)))
: SW5E_PORTRAIT_DEFAULTS.focalX;
const numY = Number(src.focalY);
const focalY = Number.isFinite(numY)
? Math.round(Math.min(100, Math.max(0, numY)))
: SW5E_PORTRAIT_DEFAULTS.focalY;
const numIdx = Number(src.imageIndex);
const imageIndex = Number.isInteger(numIdx) && numIdx >= 0 ? numIdx : 0;
const presetId = normalizePortraitPresetId(src.presetId);
const artworkUrl = normalizePortraitArtworkUrl(src.artworkUrl);
const rawArtLabel = typeof src.artworkLabel === "string" ? src.artworkLabel.trim() : "";
const artworkLabel = artworkUrl && rawArtLabel ? rawArtLabel.slice(0, 80) : "";
const rawCustom = typeof src.customDataUrl === "string" ? src.customDataUrl.trim() : "";
const customDataUrl = (
rawCustom.length <= SW5E_PORTRAIT_LIMITS.maxDataUrlChars &&
/^data:image\/(?:webp|png|jpeg|jpg|gif);base64,[A-Za-z0-9+/=]+$/i.test(rawCustom)
) ? rawCustom : "";
let source = SW5E_PORTRAIT_SOURCES.includes(rawSource) ? rawSource : SW5E_PORTRAIT_DEFAULTS.source;
if (source === "custom" && !customDataUrl) source = SW5E_PORTRAIT_DEFAULTS.source;
if (source === "preset" && !presetId) source = SW5E_PORTRAIT_DEFAULTS.source;
if (source === "artwork" && !artworkUrl) source = SW5E_PORTRAIT_DEFAULTS.source;
return { source, shape, zoom, focalX, focalY, imageIndex, presetId, artworkUrl, artworkLabel, customDataUrl };
}
function hasCustomPortraitConfig(raw) {
if (!_isPlainSessionObj(raw)) return false;
const cfg = normalizePortraitConfig(raw);
const def = SW5E_PORTRAIT_DEFAULTS;
return Boolean(
cfg.customDataUrl ||
cfg.presetId ||
cfg.artworkUrl ||
cfg.source !== def.source ||
cfg.shape !== def.shape ||
cfg.zoom !== def.zoom ||
cfg.focalX !== def.focalX ||
cfg.focalY !== def.focalY ||
cfg.imageIndex !== def.imageIndex
);
}
const SW5E_IMPORT_TWEAK_STATUSES = Object.freeze(["pending", "kept", "removed"]);
const SW5E_IMPORT_TWEAK_MATCH_KINDS = Object.freeze(["already_calculated", "possible_rule_match", "manual"]);
function normalizeImportTweakRecord(raw, idx = 0) {
if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
const id = typeof raw.id === "string" && raw.id.trim() ? raw.id.trim() : ("tweak-" + idx);
const category = typeof raw.category === "string" && raw.category.trim() ? raw.category.trim() : "stat";
const target = typeof raw.target === "string" ? raw.target.trim() : "";
const field = typeof raw.field === "string" && raw.field.trim() ? raw.field.trim() : "bonus";
const mode = raw.mode === "override" ? "override" : "bonus";
const rawVal = raw.value;
let value = 0;
if (typeof rawVal === "number" && Number.isFinite(rawVal)) value = rawVal;
else if (typeof rawVal === "string" && rawVal.trim()) value = rawVal.trim();
else return null;
const status = SW5E_IMPORT_TWEAK_STATUSES.includes(raw.status) ? raw.status : "pending";
const matchKind = SW5E_IMPORT_TWEAK_MATCH_KINDS.includes(raw.matchKind) ? raw.matchKind : "manual";
const matchedSources = Array.isArray(raw.matchedSources)
? raw.matchedSources
.filter(s => s && typeof s === "object" && typeof s.name === "string" && s.name.trim())
.map(s => ({
kind: typeof s.kind === "string" ? s.kind.trim() : "",
name: s.name.trim(),
detail: typeof s.detail === "string" ? s.detail.trim() : "",
...(Number.isFinite(Number(s.effectValue)) ? { effectValue: Number(s.effectValue) } : {})
}))
: [];
const out = {
id,
category,
target,
field,
mode,
value,
statKey: typeof raw.statKey === "string" ? raw.statKey.trim() : "",
itemId: typeof raw.itemId === "string" ? raw.itemId.trim() : "",
elementKey: typeof raw.elementKey === "string" ? raw.elementKey.trim() : "",
label: typeof raw.label === "string" && raw.label.trim() ? raw.label.trim() : (target || id),
status,
matchKind,
matchSummary: typeof raw.matchSummary === "string" ? raw.matchSummary.trim() : "",
matchedSources
};
if (Number.isFinite(Number(raw.rawValue))) out.rawValue = Number(raw.rawValue);
return out;
}
function normalizeAnimatedWeaponEntry(raw, idx = 0) {
if (!raw || typeof raw !== "object") return null;
const name = String(raw.name || "").trim();
if (!name) return null;
const source = raw.source === "adhoc" ? "adhoc" : "inventory";
const rawItemId = raw.itemId != null ? String(raw.itemId).trim() : "";
const rawId = raw.id != null ? String(raw.id).trim() : "";
const id = rawId || rawItemId || (source === "adhoc" ? ("adhoc:" + idx + ":" + name.toLowerCase().replace(/[^a-z0-9]+/g, "_")) : ("inv:" + idx));
const damageType = String(raw.damageType || raw.damage || "").trim().toLowerCase() || "kinetic";
const out = { id, name, damageType, source };
if (source === "inventory") {
out.itemId = rawItemId || id;
}
const cls = String(raw.classification || "").trim();
if (cls) out.classification = cls;
return out;
}
function normalizeAnimatedWeaponList(raw) {
if (!Array.isArray(raw)) return [];
const out = [];
for (let i = 0; i < raw.length; i++) {
const entry = normalizeAnimatedWeaponEntry(raw[i], i);
if (entry) out.push(entry);
}
return out;
}
function normalizeAnimatedWeaponDefaults(raw) {
if (!_isPlainSessionObj(raw)) return {};
const out = {};
for (const [k, v] of Object.entries(raw)) {
const key = String(k || "").trim();
if (!key) continue;
const list = normalizeAnimatedWeaponList(v);
if (list.length) out[key] = list;
}
return out;
}
const ELEMENT_OVERRIDE_BYPASS_FIELDS = [
"bypassRestrictions",
"bypassPrerequisites",
"bypassCastingRestrictions",
"bypassStateRestrictions",
"bypassResourceRestrictions"
];
function normalizeElementOverrideEntry(raw) {
if (!_isPlainSessionObj(raw)) return null;
const out = {};
const numBonusFields = ["toHitBonus", "damageBonus", "dcBonus", "acBonus", "saveBonus"];
const numExactFields = ["toHitOverride", "dcOverride"];
const strFields = ["damageOverride", "note"];
for (const k of numBonusFields) {
if (raw[k] !== null && raw[k] !== undefined && raw[k] !== "") {
const n = Number(raw[k]);
if (Number.isFinite(n) && n !== 0) out[k] = n;
}
}
for (const k of numExactFields) {
if (raw[k] !== null && raw[k] !== undefined && raw[k] !== "") {
const n = Number(raw[k]);
if (Number.isFinite(n)) out[k] = n;
}
}
for (const k of strFields) {
if (typeof raw[k] === "string") {
const s = raw[k].trim();
if (s) out[k] = s;
}
}
const nestedBypasses = _isPlainSessionObj(raw.restrictionBypasses) ? raw.restrictionBypasses : null;
const bypassAll = raw.bypassRestrictions === true || nestedBypasses?.all === true;
if (bypassAll) {
out.bypassRestrictions = true;
} else {
if (raw.bypassPrerequisites === true || nestedBypasses?.prerequisites === true) out.bypassPrerequisites = true;
if (raw.bypassCastingRestrictions === true || nestedBypasses?.casting === true) out.bypassCastingRestrictions = true;
if (raw.bypassStateRestrictions === true || nestedBypasses?.state === true) out.bypassStateRestrictions = true;
if (raw.bypassResourceRestrictions === true || nestedBypasses?.resources === true) out.bypassResourceRestrictions = true;
}
return Object.keys(out).length ? out : null;
}
function normalizeElementOverrides(raw) {
if (!_isPlainSessionObj(raw)) return {};
const out = {};
for (const [k, v] of Object.entries(raw)) {
const key = String(k || "").trim();
if (!key) continue;
const entry = normalizeElementOverrideEntry(v);
if (entry) out[key] = entry;
}
return out;
}
function normalizeHighLevelSlotUsed(v) {
if (typeof v === "boolean") return v;
if (typeof v === "number") return Number.isFinite(v) && v > 0;
if (typeof v === "string") return /^(true|1|yes|used|expended|spent)$/i.test(v.trim());
if (_isPlainSessionObj(v)) {
for (const k of ["used", "expended", "spent"]) if (typeof v[k] === "boolean") return v[k];
if (typeof v.available === "boolean") return !v.available;
if (_isFiniteNum(v.used)) return v.used > 0;
if (_isFiniteNum(v.remaining)) return v.remaining <= 0;
if (typeof v.force === "boolean" || typeof v.tech === "boolean") return v.force === true || v.tech === true;
}
return false;
}
function _sanitizeSpentMap(raw) {
const out = {};
if (!_isPlainSessionObj(raw)) return out;
for (const [k, v] of Object.entries(raw)) {
if (!k) continue;
const n = typeof v === "number" ? v : (typeof v === "string" && v.trim() !== "" ? Number(v.trim()) : NaN);
if (Number.isFinite(n)) out[k] = Math.max(0, Math.trunc(n));
}
return out;
}
function defaultHighLevelCasting(raw) {
const s = _isPlainSessionObj(raw) ? raw : {};
const t = n => normalizeHighLevelSlotUsed(s["level" + n] ?? s["level" + n + "Used"] ?? s[n]);
return { level4: t(4), level5: t(5), level6: t(6), level7: t(7), level8: t(8), level9: t(9) };
}
function _compStateNormName(name) {
if (typeof normalizeName === "function") return normalizeName(name);
return String(name || "").trim().toLowerCase().replace(/\s+/g, " ");
}
function _normalizeStateTempHpSource(raw) {
if (typeof normalizeTempHpSource === "function") return normalizeTempHpSource(raw);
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
function normalizeUniversalForceAbility(raw) {
const norm = String(raw || "").trim().toLowerCase();
if (norm === "wisdom" || norm === "wis") return "Wisdom";
if (norm === "charisma" || norm === "cha") return "Charisma";
return "";
}
function _clampSingleActiveFocusList(list) {
if (!Array.isArray(list) || typeof itemRule !== "function") return;
let seenFocus = false;
for (const it of list) {
if (!it || typeof it !== "object" || it.stored) continue;
const eq = itemEquippedQty(it);
if (eq <= 0) continue;
if (equipmentGroup(itemRule(it.name, it)) !== "focus") continue;
if (!seenFocus) {
seenFocus = true;
if (it.equippedQty > 1) {
it.equippedQty = 1;
it.equipped = true;
}
} else {
it.equippedQty = 0;
it.equipped = false;
}
}
}
function _sanitizeEquippedList(list) {
if (!Array.isArray(list)) return [];
const out = list.filter(it => it && typeof it === "object").map(it => {
for (const k of ["attackBonus", "damageBonus", "acBonus", "saveBonus"]) {
if (it[k] !== undefined) it[k] = _isFiniteNum(Number(it[k])) ? Number(it[k]) : 0;
}
if (it.toHitOverride !== undefined && it.toHitOverride !== null) it.toHitOverride = _isFiniteNum(Number(it.toHitOverride)) ? Number(it.toHitOverride) : null;
if (it.damageOverride !== undefined && it.damageOverride !== null && typeof it.damageOverride !== "string") it.damageOverride = String(it.damageOverride);
if (it.customNote !== undefined && typeof it.customNote !== "string") it.customNote = "";
normalizeEquipmentEntry(it);
return it;
});
_clampSingleActiveFocusList(out);
_sanitizeEquipmentContainers(out);
return out;
}
function normalizeCompanionSession(c, idx = 0, ownerProfile = null, ownerSession = null) {
if (!c || typeof c !== "object") return c;
if (!c.id || typeof c.id !== "string") c.id = "comp-" + idx;
if (typeof c.name !== "string" || !c.name.trim()) c.name = String(c.statblock?.name || "Companion");
if (_isFiniteNum(c.hp)) {
c.hp = Math.max(0, Math.trunc(c.hp));
} else {
let scaledFallback = NaN;
try {
const core = computeCompanionCoreStats(c, ownerProfile, ownerSession);
if (core && Number.isFinite(Number(core.effectiveMaxHp)) && Number(core.effectiveMaxHp) > 0) {
scaledFallback = Number(core.effectiveMaxHp);
}
} catch {}
const fallbackHp = Number.isFinite(scaledFallback) ? scaledFallback : Number(c.statblock?.hp?.average);
c.hp = Number.isFinite(fallbackHp) ? Math.max(0, Math.trunc(fallbackHp)) : 0;
}
const legacyTempHp = _isFiniteNum(c.tempHp) ? Math.max(0, Math.trunc(c.tempHp)) : 0;
if (!_isFiniteNum(c.temp)) {
c.temp = legacyTempHp;
} else {
c.temp = Math.max(0, Math.trunc(c.temp));
if (c.temp === 0 && legacyTempHp > 0) c.temp = legacyTempHp;
}
if ("tempHp" in c) delete c.tempHp;
if (typeof c.tempSource !== "string") c.tempSource = "";
c.tempHpSource = c.temp > 0 ? _normalizeStateTempHpSource(c.tempHpSource) : null;
if ("_lastTempHpEndedNotice" in c) delete c._lastTempHpEndedNotice;
if (typeof c.concentration !== "string") c.concentration = "";
if (typeof c.reactionUsed !== "boolean") c.reactionUsed = false;
for (const k of ["forceUsed", "techUsed", "tempForce", "tempTech", "hitDiceSpent"]) {
c[k] = _isFiniteNum(c[k]) ? Math.max(0, Math.trunc(c[k])) : 0;
}
if (typeof c.notes !== "string") c.notes = "";
c.universalForceAbility = normalizeUniversalForceAbility(c.universalForceAbility);
c.highLevelCasting = defaultHighLevelCasting(c.highLevelCasting);
c.spent = _sanitizeSpentMap(c.spent);
if (!_isPlainSessionObj(c.statModifiers)) c.statModifiers = {};
c.elementOverrides = normalizeElementOverrides(c.elementOverrides);
c.animatedWeaponDefaults = normalizeAnimatedWeaponDefaults(c.animatedWeaponDefaults);
c.tempMaxPoolReductions = normalizeTempMaxPoolReductions(c.tempMaxPoolReductions);
if (!_isPlainSessionObj(c.death)) {
c.death = { successes: 0, failures: 0 };
} else {
c.death.successes = _isFiniteNum(c.death.successes) ? Math.max(0, Math.min(3, Math.trunc(c.death.successes))) : 0;
c.death.failures = _isFiniteNum(c.death.failures) ? Math.max(0, Math.min(3, Math.trunc(c.death.failures))) : 0;
}
if (!Array.isArray(c.conditions)) c.conditions = [];
else c.conditions = c.conditions.filter(x => typeof x === "string" && x.trim()).map(x => x.trim());
if (!Array.isArray(c.effects)) c.effects = [];
const seenEffectNames = new Set();
const cleanEffects = [];
for (const ef of c.effects) {
if (!ef || typeof ef !== "object" || !String(ef.name || "").trim()) continue;
const nk = _compStateNormName(ef.name);
if (!nk) continue;
if (seenEffectNames.has(nk)) continue;
if (ef.animatedWeapons !== undefined) ef.animatedWeapons = normalizeAnimatedWeaponList(ef.animatedWeapons);
seenEffectNames.add(nk);
cleanEffects.push(ef);
}
for (const cn of c.conditions) {
const nk = _compStateNormName(cn);
if (!nk) continue;
if (seenEffectNames.has(nk)) {
const existing = cleanEffects.find(e => _compStateNormName(e.name) === nk);
if (existing && existing.isCondition !== true) existing.isCondition = true;
continue;
}
seenEffectNames.add(nk);
cleanEffects.push({ name: cn, value: 1, isCondition: true });
}
c.effects = cleanEffects;
const exIdx = c.effects.findIndex(e => _compStateNormName(e?.name) === "exhaustion");
const exFromEff = exIdx >= 0 && _isFiniteNum(c.effects[exIdx].value)
? Math.max(0, Math.min(6, Math.trunc(c.effects[exIdx].value)))
: (exIdx >= 0 ? 1 : 0);
const hasExplicitExhaustion = _isFiniteNum(c.exhaustion);
const rawEx = hasExplicitExhaustion ? Math.max(0, Math.min(6, Math.trunc(c.exhaustion))) : exFromEff;
c.exhaustion = rawEx;
if (rawEx > 0) {
if (exIdx >= 0) {
c.effects[exIdx].value = rawEx;
c.effects[exIdx].isCondition = true;
} else {
c.effects.push({ name: "Exhaustion", value: rawEx, isCondition: true });
}
} else if (exIdx >= 0 && hasExplicitExhaustion) {
c.effects.splice(exIdx, 1);
}
const legacyRecharge = _isPlainSessionObj(c.rechargeSpent) ? c.rechargeSpent : {};
const legacyLimited = _isPlainSessionObj(c.limitedSpent) ? c.limitedSpent : {};
if (!_isPlainSessionObj(c.statblockState)) {
c.statblockState = {
rechargeSpent: { ...legacyRecharge },
legendaryUsed: 0,
limitedSpent: { ...legacyLimited },
componentHp: {}
};
} else {
const rawRecharge = { ...legacyRecharge, ...(_isPlainSessionObj(c.statblockState.rechargeSpent) ? c.statblockState.rechargeSpent : {}) };
const mergedRecharge = {};
for (const [rk, rv] of Object.entries(rawRecharge)) {
if (rk) mergedRecharge[rk] = normalizeHighLevelSlotUsed(rv);
}
const mergedLimited = _sanitizeSpentMap({ ...legacyLimited, ...(_isPlainSessionObj(c.statblockState.limitedSpent) ? c.statblockState.limitedSpent : {}) });
c.statblockState.rechargeSpent = mergedRecharge;
c.statblockState.limitedSpent = mergedLimited;
c.statblockState.legendaryUsed = _isFiniteNum(c.statblockState.legendaryUsed) ? Math.max(0, Math.trunc(c.statblockState.legendaryUsed)) : 0;
if (!_isPlainSessionObj(c.statblockState.componentHp)) c.statblockState.componentHp = {};
}
c.rechargeSpent = c.statblockState.rechargeSpent;
c.limitedSpent = c.statblockState.limitedSpent;
for (const [lk, lv] of Object.entries(c.statblockState.limitedSpent)) {
if (lk.startsWith("sbInnate:") && Number(lv) > 0 && !(Number(c.spent[lk]) > 0)) {
c.spent[lk] = Math.max(0, Math.trunc(Number(lv)));
}
}
if (!Array.isArray(c.selectedTraits)) {
c.selectedTraits = [];
} else {
c.selectedTraits = c.selectedTraits.filter(x => typeof x === "string" && x.trim()).map(x => x.trim());
}
if (!_isPlainSessionObj(c.selectedTraitSnapshots)) c.selectedTraitSnapshots = {};
const normTraitChoices = {};
if (_isPlainSessionObj(c.traitChoices)) {
for (const [tk, tv] of Object.entries(c.traitChoices)) {
const k = String(tk || "").trim();
if (!k) continue;
const arr = Array.isArray(tv)
? tv.map(x => String(x || "").trim()).filter(Boolean)
: (typeof tv === "string" && tv.trim() ? [tv.trim()] : []);
if (arr.length) normTraitChoices[k] = arr;
}
}
c.traitChoices = normTraitChoices;
if (c.overPbPenalty !== undefined && c.overPbPenalty !== null) {
if (!_isPlainSessionObj(c.overPbPenalty) || !c.overPbPenalty.pool || !_isFiniteNum(c.overPbPenalty.amountPerTrait)) {
c.overPbPenalty = null;
}
}
// Pass M7p.39w.3: Canonical PC-parity inventory & gear fields on single backing object comp
c.credits = _isFiniteNum(c.credits) ? Math.max(0, Math.trunc(c.credits)) : 0;
c.encumbranceMode = normalizeEncumbranceMode(c.encumbranceMode);
c.ignoreHandLimits = normalizeIgnoreHandLimitsOverride(c.ignoreHandLimits);
c.handCapacityOverride = normalizeHandCapacityOverride(c.handCapacityOverride);
if (!Array.isArray(c.consumableEffects)) {
c.consumableEffects = [];
} else {
c.consumableEffects = c.consumableEffects.filter(e => e && typeof e === "object");
}
c.equipped = _sanitizeEquippedList(c.equipped);
c.portrait = normalizePortraitConfig(c.portrait);
return c;
}
function buildCompanionActorProfile(companion, ownerProfile = null, ownerSession = null) {
if (!companion || typeof companion !== "object") return null;
const sb = _isPlainSessionObj(companion.statblock) ? companion.statblock : {};
const abList = ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"];
const fallbackScores = {};
for (const ab of abList) {
const v = Number(sb.scores?.[ab]);
fallbackScores[ab] = Number.isFinite(v) ? Math.max(1, Math.trunc(v)) : 10;
}
let core = null;
try {
core = computeCompanionCoreStats(companion, ownerProfile, ownerSession);
} catch {}
const pcLevel = core
? core.pcLevel
: Math.max(1, Math.min(20, Math.floor(Number(ownerProfile?.level) || 1)));
const effectivePb = core
? core.effectivePb
: Math.max(2, Math.trunc(Number(sb.proficiencyBonus) || 2));
const effectiveSize = core ? core.effectiveSize : String(sb.size || "Medium");
const effectiveScoresMap = core?.effectiveScores ? { ...core.effectiveScores } : { ...fallbackScores };
const baseScoresMap = core?.baseScores ? { ...core.baseScores } : { ...fallbackScores };
const effectiveMaxHp = core
? Math.max(1, Math.trunc(core.effectiveMaxHp))
: Math.max(1, Math.trunc(Number(sb.hp?.average) || 10));
const effectiveAc = core
? Math.max(1, Math.trunc(core.effectiveAc))
: Math.max(1, Math.trunc(Number(sb.ac?.value) || 10));
const effectiveAcSource = core ? String(core.effectiveAcSource || "") : String(sb.ac?.source || "");
const effectiveWalk = core
? Math.max(0, Math.trunc(core.effectiveWalk))
: (Number.isFinite(Number(sb.speed?.walk)) ? Math.max(0, Math.trunc(Number(sb.speed.walk))) : 30);
const pbDelta = core ? core.pbDelta : 0;
const abModDelta = core?.abModDelta || {};
const abMod = score => Math.floor(((Number.isFinite(Number(score)) ? Number(score) : 10) - 10) / 2);
let traitForcePoolBonus = 0;
let traitTechPoolBonus = 0;
const forcePowers = [];
const techPowers = [];
for (const ef of (Array.isArray(core?.allEff) ? core.allEff : [])) {
if (!ef || typeof ef !== "object") continue;
if (ef.type === "pointPoolMod" && Number.isFinite(Number(ef.maxBonus)) && Number(ef.maxBonus) > 0) {
if (String(ef.pool || "").toLowerCase() === "tech") traitTechPoolBonus += Math.trunc(Number(ef.maxBonus));
else if (String(ef.pool || "").toLowerCase() === "force") traitForcePoolBonus += Math.trunc(Number(ef.maxBonus));
} else if (ef.type === "grantPower" && ef.power) {
if (String(ef.powerType || "").toLowerCase() === "tech") techPowers.push(String(ef.power));
else forcePowers.push(String(ef.power));
}
}
const rawCastBlocks = Array.isArray(sb.casting) ? sb.casting : (sb.casting && typeof sb.casting === "object" ? [sb.casting] : []);
let appliedTraitForceBonus = false;
let appliedTraitTechBonus = false;
const scaledCasting = [];
for (const blk of rawCastBlocks) {
if (!blk || typeof blk !== "object") continue;
const isTech = blk.kind === "tech";
const castAb = blk.ability && abList.includes(blk.ability) ? blk.ability : "";
const castAbDelta = castAb ? (abModDelta[castAb] || 0) : 0;
const effectiveSaveDC = Number.isFinite(Number(blk.saveDC)) ? Number(blk.saveDC) + pbDelta + castAbDelta : null;
const effectiveAttackBonus = Number.isFinite(Number(blk.attackBonus)) ? Number(blk.attackBonus) + pbDelta + castAbDelta : null;
const basePoints = Number.isFinite(Number(blk.points)) && Number(blk.points) > 0 ? Math.trunc(Number(blk.points)) : 0;
let totalPoints = basePoints;
if (!blk.innate) {
if (isTech && traitTechPoolBonus > 0 && !appliedTraitTechBonus) {
totalPoints += traitTechPoolBonus;
appliedTraitTechBonus = true;
} else if (!isTech && traitForcePoolBonus > 0 && !appliedTraitForceBonus) {
totalPoints += traitForcePoolBonus;
appliedTraitForceBonus = true;
}
}
const scaledBlk = {
...blk,
effectiveSaveDC,
effectiveAttackBonus,
saveDC: effectiveSaveDC !== null ? effectiveSaveDC : blk.saveDC,
attackBonus: effectiveAttackBonus !== null ? effectiveAttackBonus : blk.attackBonus
};
if (!blk.innate && totalPoints > 0) {
scaledBlk.points = totalPoints;
}
scaledCasting.push(scaledBlk);
const tiers = Array.isArray(blk.powers)
? blk.powers
: Object.entries(blk.groups || {}).map(([tier, list]) => ({ tier, list }));
for (const tier of tiers) {
for (const pn of (Array.isArray(tier?.list) ? tier.list : [])) {
if (!pn) continue;
if (isTech) techPowers.push(String(pn));
else forcePowers.push(String(pn));
}
}
}
if (traitForcePoolBonus > 0 && !appliedTraitForceBonus) {
const fAb = abMod(effectiveScoresMap.Wisdom) >= abMod(effectiveScoresMap.Charisma) ? "Wisdom" : "Charisma";
const fMod = abMod(effectiveScoresMap[fAb]);
scaledCasting.push({
kind: "force",
innate: false,
ability: fAb,
points: traitForcePoolBonus,
saveDC: 8 + effectivePb + fMod,
attackBonus: effectivePb + fMod,
effectiveSaveDC: 8 + effectivePb + fMod,
effectiveAttackBonus: effectivePb + fMod,
powers: []
});
}
if (traitTechPoolBonus > 0 && !appliedTraitTechBonus) {
const tMod = abMod(effectiveScoresMap.Intelligence);
scaledCasting.push({
kind: "tech",
innate: false,
ability: "Intelligence",
points: traitTechPoolBonus,
saveDC: 8 + effectivePb + tMod,
attackBonus: effectivePb + tMod,
effectiveSaveDC: 8 + effectivePb + tMod,
effectiveAttackBonus: effectivePb + tMod,
powers: []
});
}
const _sc = x => structuredClone(x), _bt = core?.effSynSb?.traits || sb.traits || [];
const _lg = typeof applyLiveCompanionGrantTraits === "function" ? applyLiveCompanionGrantTraits(companion, ownerProfile, ownerSession, _bt, sb.senses) : null;
const scaledCombat = core?.scaledActions && core?.scaledBonusActions
? { actions: core.scaledActions.map(_sc), bonusActions: core.scaledBonusActions.map(_sc) }
: typeof buildCompanionScaledActions === "function" ? buildCompanionScaledActions(companion, core) : { actions: (sb.actions || []).map(_sc), bonusActions: (sb.bonusActions || []).map(_sc) };
const basePb = core ? core.basePb : Math.max(2, Math.trunc(Number(sb.proficiencyBonus) || 2));
let scaledSkills = sb.skills;
if (_isPlainSessionObj(sb.skills)) {
const skillMap = (typeof skills === "object" && skills) ? skills : {};
scaledSkills = {};
for (const [sk, rawVal] of Object.entries(sb.skills)) {
const n = Number(rawVal);
if (!Number.isFinite(n)) continue;
const govAb = skillMap[sk] || "";
const baseAbMod = govAb ? abMod(sb.scores?.[govAb] ?? 10) : 0;
const pbMult = n >= baseAbMod + 2 * basePb ? 2 : (n >= baseAbMod + basePb ? 1 : 0);
scaledSkills[sk] = n + pbMult * pbDelta + (govAb ? (abModDelta[govAb] || 0) : 0);
}
}
const effectiveStatblock = {
...sb,
name: String(companion.name || sb.name || "Companion").trim() || "Companion",
size: effectiveSize,
proficiencyBonus: effectivePb,
scores: { ...effectiveScoresMap },
...(scaledSkills !== undefined ? { skills: scaledSkills } : {}),
ac: {
...(_isPlainSessionObj(sb.ac) ? sb.ac : {}),
value: effectiveAc,
source: effectiveAcSource
},
hp: {
...(_isPlainSessionObj(sb.hp) ? sb.hp : {}),
average: effectiveMaxHp,
formula: String(core?.hpFormulaNote || sb.hp?.formula || "")
},
speed: {
...(_isPlainSessionObj(sb.speed) ? sb.speed : {}),
walk: effectiveWalk
},
actions: scaledCombat.actions,
bonusActions: scaledCombat.bonusActions,
traits: _lg ? _lg.traits : [..._bt],
...(_lg?.senses && { senses: _lg.senses }),
casting: scaledCasting
};
const actorProfile = {
isStatblock: true,
isCompanion: true,
companionId: String(companion.id || ""),
companionKind: String(companion.kind || "custom"),
name: effectiveStatblock.name,
level: pcLevel,
proficiency: effectivePb,
size: effectiveSize,
hpOverride: effectiveMaxHp,
maxHP: effectiveMaxHp,
ac: effectiveAc,
scores: { ...effectiveScoresMap },
baseScores: { ...baseScoresMap },
forcePowers: [...new Set(forcePowers)],
techPowers: [...new Set(techPowers)],
statblock: effectiveStatblock,
species: String(sb.creatureType || ""),
className: "",
classes: [],
training: {},
expertise: {}
};
actorProfile.handCapacity = typeof actorHandCapacity === "function"
? actorHandCapacity(actorProfile, companion)
: (typeof resolveHandCapacity === "function" ? resolveHandCapacity(actorProfile, companion).capacity : 2);
return actorProfile;
}
const VALID_TEMP_MAX_REDUCTION_POOLS = Object.freeze(["focus", "force", "tech", "hitDice"]);
function normalizeTempMaxPoolReductions(raw) {
if (!Array.isArray(raw)) return [];
const out = [];
for (let i = 0; i < raw.length; i++) {
const item = raw[i];
if (!item || typeof item !== "object") continue;
const rawPool = String(item.pool || "").trim().toLowerCase();
const pool = rawPool === "focus" ? "focus"
: (rawPool === "force" || rawPool === "forcepoints") ? "force"
: (rawPool === "tech" || rawPool === "techpoints") ? "tech"
: (rawPool === "hitdice") ? "hitDice"
: "";
if (!pool) continue;
const amount = _isFiniteNum(Number(item.amount)) ? Math.trunc(Number(item.amount)) : 0;
if (!(amount > 0)) continue;
const rawUntil = String(item.until || "long").trim().toLowerCase();
const until = rawUntil === "short" ? "short" : "long";
const source = String(item.source || "").trim() || "Feature";
const sourceKind = String(item.sourceKind || "").trim();
const id = String(item.id || "").trim() || ("tmpr_" + (out.length + 1));
out.push({
id,
pool,
amount,
until,
source,
...(sourceKind ? { sourceKind } : {})
});
}
return out;
}
const BINDER_TAB_KEY_TO_ID = Object.freeze({
class: "classTab",
archetype: "archetypeTab",
background: "backgroundTab",
forcePowers: "forcePowerTab",
techPowers: "techPowerTab",
maneuvers: "maneuversTab",
fightingStyles: "fightingStylesTab",
fightingMasteries: "fightingMasteriesTab",
lightsaberForms: "lightsaberFormsTab",
inventory: "inventoryTab",
feats: "featTab"
});
const BINDER_TAB_ID_TO_KEY = Object.freeze(
Object.fromEntries(Object.entries(BINDER_TAB_KEY_TO_ID).map(([k, id]) => [id, k]))
);
const BINDER_TAB_ALIASES = Object.freeze({
feat: "feats",
force: "forcePowers",
forcepower: "forcePowers",
forcepowers: "forcePowers",
tech: "techPowers",
techpower: "techPowers",
techpowers: "techPowers",
species: "background",
speciesbackground: "background",
fightingstyle: "fightingStyles",
fightingstyles: "fightingStyles",
fightingmastery: "fightingMasteries",
fightingmasteries: "fightingMasteries",
lightsaberform: "lightsaberForms",
lightsaberforms: "lightsaberForms",
maneuver: "maneuvers"
});
function normalizeBinderTab(raw) {
if (typeof raw !== "string") return "class";
const trimmed = raw.trim();
if (!trimmed) return "class";
if (Object.prototype.hasOwnProperty.call(BINDER_TAB_KEY_TO_ID, trimmed)) return trimmed;
if (Object.prototype.hasOwnProperty.call(BINDER_TAB_ID_TO_KEY, trimmed)) return BINDER_TAB_ID_TO_KEY[trimmed];
const lower = trimmed.toLowerCase();
if (Object.prototype.hasOwnProperty.call(BINDER_TAB_KEY_TO_ID, lower)) return lower;
const compact = lower.replace(/[\s_-]+/g, "");
if (Object.prototype.hasOwnProperty.call(BINDER_TAB_ALIASES, compact)) return BINDER_TAB_ALIASES[compact];
return "class";
}
function itemStackQuantity(it){if(!it||typeof it!=="object")return 0;const r=it.quantity!==undefined?it.quantity:it.qty;if(r===undefined||r===null||r==="")return 1;const n=Number(r);return Number.isFinite(n)?Math.max(0,Math.trunc(n)):1;}
function itemEquippedQty(it){if(!it||typeof it!=="object"||it.stored)return 0;const q=itemStackQuantity(it);if(q<=0)return 0;const e=it.equippedQty;return(e!==undefined&&e!==null&&e!==""&&typeof e!=="boolean"&&Number.isFinite(Number(e)))?Math.max(0,Math.min(q,Math.trunc(Number(e)))):(it.equipped===true?1:0);}
function _normalizeItemHoldingOneHand(it){if(!it||typeof it!=="object")return it;if(it.holdingOneHand!==undefined)it.holdingOneHand=it.holdingOneHand===true;if(it.holdingOneHand===true){if(it.stored===true||!it.equipped||itemEquippedQty(it)<=0){it.holdingOneHand=false;}else {const a=activeWeaponRule(it)?.rule;if(!a||a.category!=="Weapon"||!weaponPropertyProfile(a.properties).twoHanded)it.holdingOneHand=false;}}return it;}
function setItemEquippedQty(it,n){if(!it||typeof it!=="object")return 0;const c=Math.max(0,Math.min(itemStackQuantity(it),Number.isFinite(Number(n))?Math.trunc(Number(n)):0));if(c>0)it.stored=false;it.equippedQty=c;it.equipped=c>0;_normalizeItemHoldingOneHand(it);return c;}
function _sanitizeEquipmentContainers(list){
if(!Array.isArray(list))return;
const byId=new Map();
for(const it of list)if(it&&typeof it==="object"&&typeof it.id==="string"&&it.id.trim())byId.set(it.id.trim(),it);
const toClear=[];
for(const it of list){
if(!it||typeof it!=="object")continue;
const cid=typeof it.containerId==="string"?it.containerId.trim():"";
if(!cid||it.stored===true||!byId.has(cid)||cid===it.id){toClear.push(it);continue;}
const seen=new Set(it.id?[it.id]:[]);
let cur=cid,cyclic=false;
while(cur){if(seen.has(cur)){cyclic=true;break;}seen.add(cur);const p=byId.get(cur);cur=p&&typeof p.containerId==="string"?p.containerId.trim():"";}
if(cyclic){toClear.push(it);continue;}
it.containerId=cid;
const pIdx=Number.isInteger(it.pocketIndex)&&it.pocketIndex>=0?it.pocketIndex:0;
const comps=containerCompartments(byId.get(cid));
if(!comps.length){toClear.push(it);continue;}
it.pocketIndex=pIdx>=comps.length?0:pIdx;
}
for(const it of toClear){delete it.containerId;delete it.pocketIndex;}
}
function normalizeEquipmentEntry(it,prev=null){if(!it||typeof it!=="object")return it;it.stored=Boolean(it.stored);if(it.weaponLoad!==undefined){if(_isPlainSessionObj(it.weaponLoad)){const wl={};for(const[k,v]of Object.entries(it.weaponLoad)){const n=Number(v);if(typeof k==="string"&&Number.isInteger(n)&&n>=0)wl[k]=n;}if(Object.keys(wl).length)it.weaponLoad=wl;else delete it.weaponLoad;}else{delete it.weaponLoad;}}if(it.loadedAmmo!==undefined){const la=typeof it.loadedAmmo==="string"?it.loadedAmmo.trim():"";if(la)it.loadedAmmo=la;else delete it.loadedAmmo;}if(it.containerId!==undefined){const cid=typeof it.containerId==="string"?it.containerId.trim():"";if(cid){it.containerId=cid;it.pocketIndex=Number.isInteger(it.pocketIndex)&&it.pocketIndex>=0?it.pocketIndex:0;}else{delete it.containerId;delete it.pocketIndex;}}else if(it.pocketIndex!==undefined){delete it.pocketIndex;}const q=itemStackQuantity(it);if(it.stored===true){delete it.containerId;delete it.pocketIndex;it.equippedQty=0;it.equipped=false;return _normalizeItemHoldingOneHand(it);}if(q<=0){it.equippedQty=0;it.equipped=false;return _normalizeItemHoldingOneHand(it);}const h=it.equippedQty!==undefined&&it.equippedQty!==null&&it.equippedQty!==""&&typeof it.equippedQty!=="boolean"&&Number.isFinite(Number(it.equippedQty));if(prev){if(it.equippedQty!==prev.equippedQty&&h){it.equippedQty=Math.max(0,Math.min(q,Math.trunc(Number(it.equippedQty))));it.equipped=it.equippedQty>0;return _normalizeItemHoldingOneHand(it);}if(Boolean(it.equipped)!==Boolean(prev.equipped)){it.equippedQty=it.equipped===true?Math.max(1,Math.min(q,prev.equippedQty>0?prev.equippedQty:1)):0;it.equipped=it.equippedQty>0;return _normalizeItemHoldingOneHand(it);}}it.equippedQty=h?Math.max(0,Math.min(q,Math.trunc(Number(it.equippedQty)))):(it.equipped===true?1:0);it.equipped=it.equippedQty>0;return _normalizeItemHoldingOneHand(it);}
function normalizeEquippedQuantities(s,m=null){for(const it of(s?.equipped||[]))if(it&&typeof it==="object")normalizeEquipmentEntry(it,m?m.get(it)||null:null);_clampSingleActiveFocusList(s?.equipped);_sanitizeEquipmentContainers(s?.equipped);}
function _nRA(r){if(typeof normalizeReadiedAction==="function")return normalizeReadiedAction(r);if(!_isPlainSessionObj(r))return null;const t=v=>String(v||"").trim(),ip=r.kind==="power"||r.isPower===true||!!t(r.powerName),tr=t(r.trigger),ac=t(r.actionName||r.powerName||r.weaponName||r.actionGrantName||r.standardActionId);if(!tr&&!ac)return null;const pn=t(r.powerName||ac),cl=_isFiniteNum(r.castLevel??r.level)?Math.max(0,Math.trunc(r.castLevel??r.level)):0,cid=t(r.concentrationId||r.concentrationName||("Readied: "+pn));return{...r,kind:ip?"power":(["weapon","actionGrant","standard"].includes(r.kind)?r.kind:((r.weaponId||r.weaponName)?"weapon":((r.actionGrantId||r.actionGrantName)?"actionGrant":"standard"))),trigger:tr||"When triggered",actionName:ip?pn:ac,setAtRound:_isFiniteNum(r.setAtRound)?Math.max(0,Math.trunc(r.setAtRound)):0,isPower:ip,...(ip?{powerName:pn,castLevel:cl,powerRequiresConcentration:!!r.powerRequiresConcentration,powerPreSpent:r.powerPreSpent!==undefined?!!r.powerPreSpent:cl>=1,concentrationId:cid,concentrationName:t(r.concentrationName||cid)}:{powerPreSpent:false,concentrationId:""})};}
function _nHA(h){if(typeof normalizeHelpAdvantage==="function")return normalizeHelpAdvantage(h);if(!_isPlainSessionObj(h))return null;const k=String(h.kind||"").trim();if(k!=="weaponAttack"&&k!=="abilityCheck")return null;return{kind:k,source:typeof h.source==="string"&&h.source.trim()?h.source.trim():"Help",targetName:typeof h.targetName==="string"?h.targetName.trim():"",grantedRound:_isFiniteNum(h.grantedRound)?Math.max(1,Math.trunc(h.grantedRound)):1,expiresAt:typeof h.expiresAt==="string"&&h.expiresAt.trim()?h.expiresAt.trim():"startOfOwnNextTurn",consumed:!!h.consumed};}
function _nTEv(raw){const src=_isPlainSessionObj(raw)?raw:{},o={};if(typeof VALID_TURN_CONDITION_TOKENS!=="undefined"&&Array.isArray(VALID_TURN_CONDITION_TOKENS)){for(const k of VALID_TURN_CONDITION_TOKENS)o[k]=Boolean(src[k]);return o;}for(const[k,v]of Object.entries(src))if(k)o[k]=Boolean(v);return o;}
function _normalizeCompactTurnEconomy(raw,fbRx=false){if(typeof normalizeTurnEconomy==="function")return normalizeTurnEconomy(raw,fbRx);const s=_isPlainSessionObj(raw)?raw:{},nn=(v,d=0)=>_isFiniteNum(v)?Math.max(0,Math.trunc(v)):d,cm=o=>{const r={};if(_isPlainSessionObj(o))for(const[k,v]of Object.entries(o)){const n=nn(v);if(k.trim()&&n>0)r[k.trim()]=n;}return r;},rx=s.reactionUsed!==undefined?!!s.reactionUsed:!!fbRx,oiC=nn(s.objectInteractionCount,s.objectInteractionUsed?1:0),dc=nn(s.dashCount,s.dashed?1:0),o={actionsSpent:nn(s.actionsSpent),extraActionsGranted:nn(s.extraActionsGranted),bonusActionsSpent:nn(s.bonusActionsSpent),attacksUsedInAction:nn(s.attacksUsedInAction),attackActionActive:!!s.attackActionActive,forgoneAttacks:nn(s.forgoneAttacks),bonusMoveFeet:nn(s.bonusMoveFeet),noOpportunityAttacksMoveFeet:nn(s.noOpportunityAttacksMoveFeet),bonusUpgradeMoveFeet:nn(s.bonusUpgradeMoveFeet),bonusUpgradeNoOaMoveFeet:nn(s.bonusUpgradeNoOaMoveFeet),bonusAttacksUsed:nn(s.bonusAttacksUsed),bonusAttackActive:!!s.bonusAttackActive,reactionUsed:rx,reactionsSpentThisRound:s.reactionsSpentThisRound!==undefined?nn(s.reactionsSpentThisRound,rx?1:0):(rx?1:0),lastReactionTurnStamp:typeof s.lastReactionTurnStamp==="string"?s.lastReactionTurnStamp.trim():"",specialReactionsSpentByPool:cm(s.specialReactionsSpentByPool),objectInteractionUsed:!!(s.objectInteractionUsed||oiC>0),objectInteractionCount:oiC,freeObjectInteractionsUsed:cm(s.freeObjectInteractionsUsed),leveledTurnPowerCast:!!(s.leveledTurnPowerCast||s.leveledActionPowerCast),bonusPowerCast:!!s.bonusPowerCast,leveledActionPowerCast:!!s.leveledActionPowerCast,dashCount:dc,dashed:dc>0,disengaged:!!s.disengaged,dodging:!!s.dodging,readiedAction:_nRA(s.readiedAction),helpAdvantage:_nHA(s.helpAdvantage),freeInterruptsUsedTurn:cm(s.freeInterruptsUsedTurn),freeInterruptsUsedRound:cm(s.freeInterruptsUsedRound),turnEvents:_nTEv(s.turnEvents)};if(typeof s.multiattackBranchId==="string"&&s.multiattackBranchId.trim())o.multiattackBranchId=s.multiattackBranchId.trim();if(_isPlainSessionObj(s.multiattackQuotas)){const mq={};for(const[k,v]of Object.entries(s.multiattackQuotas)){const ky=String(k||"").trim();if(ky)mq[ky]=_isPlainSessionObj(v)?{spent:nn(v.spent),max:nn(v.max)}:nn(v);}if(Object.keys(mq).length)o.multiattackQuotas=mq;}return o;}
function normalizePlayerCombatState(raw,fbRx=false){if(!_isPlainSessionObj(raw)||raw.active!==true)return null;const comps={};if(_isPlainSessionObj(raw.companions))for(const[cid,cv]of Object.entries(raw.companions)){if(!cid||!_isPlainSessionObj(cv))continue;const cte=_normalizeCompactTurnEconomy(cv.turnEconomy,false),cra=cte.readiedAction||_nRA(cv.readiedAction);if(cra&&!cte.readiedAction)cte.readiedAction=cra;comps[String(cid)]={hasActedInCombat:!!cv.hasActedInCombat,turnEconomy:cte,readiedAction:cra||null};}const te=_normalizeCompactTurnEconomy(raw.turnEconomy,fbRx),ra=te.readiedAction||_nRA(raw.readiedAction);if(ra&&!te.readiedAction)te.readiedAction=ra;return{active:true,round:_isFiniteNum(raw.round)?Math.max(1,Math.trunc(raw.round)):1,phase:raw.phase==="betweenTurns"?"betweenTurns":"onTurn",firstTurnStarted:raw.firstTurnStarted!==undefined?!!raw.firstTurnStarted:(raw.phase!=="betweenTurns"||!!raw.hasActedInCombat||(_isFiniteNum(raw.round)&&Math.trunc(raw.round)>1)),hasActedInCombat:!!raw.hasActedInCombat,extraFirstRoundTurnPending:!!raw.extraFirstRoundTurnPending,turnSeq:_isFiniteNum(raw.turnSeq)?Math.max(1,Math.trunc(raw.turnSeq)):1,showUnavailable:!!raw.showUnavailable,surprised:!!raw.surprised,ambushing:!!raw.ambushing,turnEconomy:te,readiedAction:ra||null,dismissedPromptIds:Array.isArray(raw.dismissedPromptIds)?raw.dismissedPromptIds.map(x=>String(x||"").trim()).filter(Boolean):[],companions:comps};}
function applySharedSessionDefaults(session) {
 if (!session || typeof session !== "object") return session;
 const _nn = v => (_isFiniteNum(v) ? Math.max(0, Math.trunc(v)) : 0);
 for (const k of ["hp", "temp", "credits", "forceUsed", "techUsed", "tempForce", "tempTech", "superiorityUsed"]) {
 session[k] = _nn(session[k]);
 }
 session.exhaustion = Math.min(6, _nn(session.exhaustion));
 for (const k of ["inspiration","knockedOut","classImprovementEnabled","reckless"]) if (typeof session[k] !== "boolean") session[k] = false;
 if (typeof session.binderOpen !== "boolean") session.binderOpen = false;
 if (typeof session.trackEquipmentConsumption !== "boolean") session.trackEquipmentConsumption = true;
 session.encumbranceMode = normalizeEncumbranceMode(session.encumbranceMode);
 session.ignorePrerequisites = normalizeIgnorePrerequisitesOverride(session.ignorePrerequisites);
 session.ignoreHandLimits = normalizeIgnoreHandLimitsOverride(session.ignoreHandLimits);
 session.handCapacityOverride = normalizeHandCapacityOverride(session.handCapacityOverride);
 session.binderTab = normalizeBinderTab(session.binderTab);
 for (const k of ["tempSource","approach","concentration","sizeOverride","classChoice","channelForceChoice",
 "signaturePower","forceAffinity","startingClassToolChoice"]) if (typeof session[k] !== "string") session[k] = "";
 session.tempHpSource = session.temp > 0 ? _normalizeStateTempHpSource(session.tempHpSource) : null;
 if ("_lastTempHpEndedNotice" in session) delete session._lastTempHpEndedNotice;
 session.universalForceAbility = normalizeUniversalForceAbility(session.universalForceAbility);
 if (session.rage === undefined) session.rage = null;
 if (typeof normalizeCastingRiderLedger === "function") session.castingRiderLedger = normalizeCastingRiderLedger(session.castingRiderLedger);
 else if (!session.castingRiderLedger || typeof session.castingRiderLedger !== "object") session.castingRiderLedger = { powers: {}, creatures: {} };
 session.equipped = _sanitizeEquippedList(session.equipped);
 for (const k of ["feats","powers","maneuvers","fightingStyles","fightingMasteries","lightsaberForms",
 "weaponFocuses","weaponSupremacies","classOptions","multiclassImprovements","consumableEffects","levelHistory"])
 if (!Array.isArray(session[k])) session[k] = [];
 if (!Array.isArray(session.effects)) {
 session.effects = [];
 } else {
 const seenMaxOneIdx = new Map();
 const dropIndices = new Set();
 for (let i = 0; i < session.effects.length; i++) {
 const ef = session.effects[i];
 if (!ef || typeof ef !== "object") continue;
 if (ef.animatedWeapons !== undefined) {
 ef.animatedWeapons = normalizeAnimatedWeaponList(ef.animatedWeapons);
 }
 if (ef.dieSize !== undefined && typeof normalizeConsumableDieSize === "function") {
 const normDie = normalizeConsumableDieSize(ef.dieSize);
 if (normDie) ef.dieSize = normDie;
 else delete ef.dieSize;
 }
 if (ef.chosenDomain !== undefined && typeof normalizeConsumableRollDomain === "function") {
 const normDom = normalizeConsumableRollDomain(ef.chosenDomain);
 if (normDom) ef.chosenDomain = normDom;
 else delete ef.chosenDomain;
 }
 if (ef.name && typeof resolveConsumableRollBonusSpec === "function") {
 const crbSpec = resolveConsumableRollBonusSpec(ef);
 if (crbSpec) {
 if (crbSpec.die !== undefined && !ef.dieSize) {
 const isDynamicScaled = typeof crbSpec.die === "string" && /^\{/.test(crbSpec.die) && Boolean(crbSpec.castScaling);
 const hasMultiTiers = Array.isArray(crbSpec.levelTiers) && crbSpec.levelTiers.length > 1;
 const valNum = (ef.value !== undefined && ef.value !== null && Number.isFinite(Number(ef.value))) ? Number(ef.value) : 0;
 const legacyDie = valNum > (isDynamicScaled || hasMultiTiers ? 1 : 0)
 ? normalizeConsumableDieSize(valNum, "ceil")
 : "";
 const specDie = normalizeConsumableDieSize(crbSpec.die);
 if (!isDynamicScaled || legacyDie) {
 ef.dieSize = hasMultiTiers ? (legacyDie || specDie || "d4") : (specDie || legacyDie || "d4");
 }
 }
 if (crbSpec.maxPerCreature === 1) {
 const crbKey = normalizeName(crbSpec.effectName || ef.name);
 if (seenMaxOneIdx.has(crbKey)) {
 dropIndices.add(seenMaxOneIdx.get(crbKey));
 }
 seenMaxOneIdx.set(crbKey, i);
 }
 }
 }
 }
 if (dropIndices.size) {
 session.effects = session.effects.filter((_, i) => !dropIndices.has(i));
 }
 }

 session.faction = normalizeFactionSkin(session.faction);
 session.customPalette = normalizeCustomPalette(session.customPalette);
 session.factionSymbol = normalizeFactionSymbol(session.factionSymbol);
 session.factionSymbolLayout = normalizeFactionSymbolLayout(session.factionSymbolLayout);
 session.uiDecorators = normalizeUiDecorators(session.uiDecorators);
 session.appearanceOverrides = normalizeAppearanceOverrides(session.appearanceOverrides);
 if (!Array.isArray(session.importTweaks)) {
 session.importTweaks = [];
 } else {
 session.importTweaks = session.importTweaks.map((tw, idx) => normalizeImportTweakRecord(tw, idx)).filter(Boolean);
 }
 if (!Array.isArray(session.companions)) {
 session.companions = [];
 } else {
 session.companions = session.companions
 .filter(c => c && typeof c === "object")
 .map((c, idx) => normalizeCompanionSession(c, idx));
 }
 if (!Array.isArray(session.deployables)) {
 session.deployables = [];
 } else {
 session.deployables = session.deployables
 .filter(d => d && typeof d === "object")
 .map((d, idx) => typeof normalizeDeployableRuntimeEntry === "function" ? normalizeDeployableRuntimeEntry(d, idx) : d)
 .filter(Boolean);
 }
 if (!_isPlainSessionObj(session.approaches)) session.approaches = {};
 session.spent = _sanitizeSpentMap(session.spent);
 const _normalizeChoiceMapArrays = raw => {
 if (!_isPlainSessionObj(raw)) return {};
 for (const [k, v] of Object.entries(raw)) {
 if (Array.isArray(v)) continue;
 if (typeof v === "string") {
 const trimmed = v.trim();
 if (trimmed) raw[k] = [trimmed];
 else delete raw[k];
 } else if (v == null) {
 delete raw[k];
 }
 }
 return raw;
 };
 for (const k of ["classOptionChoices", "combatOptionChoices", "speciesTraitChoices", "backgroundChoices", "archetypeFeatureChoices"]) {
  session[k] = _normalizeChoiceMapArrays(session[k]);
 }
 for (const k of ["multiclassProficiencyChoices", "abilityAdjustments", "skillOverrides", "statModifiers", "restRollValues"]) {
  if (!_isPlainSessionObj(session[k])) session[k] = {};
 }
 session.elementOverrides = normalizeElementOverrides(session.elementOverrides);
 session.animatedWeaponDefaults = normalizeAnimatedWeaponDefaults(session.animatedWeaponDefaults);
 session.tempMaxPoolReductions = normalizeTempMaxPoolReductions(session.tempMaxPoolReductions);
 if (session.infusedItem != null && !_isPlainSessionObj(session.infusedItem)) {
  session.infusedItem = null;
 }
 if (session.statblockState !== undefined && !_isPlainSessionObj(session.statblockState)) {
  session.statblockState = { rechargeSpent: {}, legendaryUsed: 0, limitedSpent: {}, componentHp: {} };
 }
 if (!_isPlainSessionObj(session.death)) {
  session.death = { successes: 0, failures: 0 };
 } else {
  session.death.successes = _isFiniteNum(session.death.successes) ? Math.max(0, Math.min(3, Math.trunc(session.death.successes))) : 0;
  session.death.failures = _isFiniteNum(session.death.failures) ? Math.max(0, Math.min(3, Math.trunc(session.death.failures))) : 0;
 }
 session.highLevelCasting = defaultHighLevelCasting(session.highLevelCasting);
 session.portrait = normalizePortraitConfig(session.portrait);
 session.playerCombat = normalizePlayerCombatState(session.playerCombat, Boolean(session.reactionUsed));
 if (session.tempHelpAdvantage !== undefined) session.tempHelpAdvantage = _nHA(session.tempHelpAdvantage);
 return session;
}
function normalizeLoadedCharacter(character){
if(!character?.profile || !character?.session)return null;
const{profile,session}=character;
if(!profile.baseScores)profile.baseScores={...(profile.scores||{})};
if(!profile.scores||typeof profile.scores!=="object")profile.scores={...profile.baseScores};
if(!Array.isArray(profile.classes)||!profile.classes.length){
if(profile.className){
const b=typeof classRecord==="function"?classRecord(profile.className):null;
const c0={name:profile.className,levels:Number(profile.level)||1,archetype:session.approach||profile.approach||"",hitDie:profile.hitDie||b?.hitDie||8,archetypeFlavor:profile.archetypeFlavor||b?.archetypeFlavorName||"Archetype",isStarting:true};
profile.classes=[c0];
profile.hitDie=c0.hitDie;
profile.archetypeFlavor=c0.archetypeFlavor;
profile.level=Math.max(1,Math.min(20,Number(profile.level)||c0.levels||1));
profile.proficiency=Math.floor((profile.level-1)/4)+2;
}else profile.classes=[];
}else if(!profile.isStatblock){
const cc=[];
for(const rc of profile.classes){
if(!rc||!rc.name)continue;
const cr=typeof classRecord==="function"?classRecord(rc.name):null;
cc.push({...rc,name:cr?.name||String(rc.name).trim(),levels:Math.max(1,Math.round(Number(rc.levels??rc.level)||1)),hitDie:Number(rc.hitDie||cr?.hitDie)||8,archetypeFlavor:rc.archetypeFlavor||cr?.archetypeFlavorName||"Archetype",isStarting:Boolean(rc.isStarting)});
}
if(cc.length){
const si=Math.max(0,cc.findIndex(c=>c.isStarting));
const s0=cc.splice(si,1)[0];
s0.isStarting=true;
for(const sec of cc)sec.isStarting=false;
profile.classes=[s0,...cc];
profile.className=s0.name;
profile.hitDie=s0.hitDie;
profile.archetypeFlavor=s0.archetypeFlavor;
if(profile.classes.length>1)profile.level=Math.max(1,Math.min(20,profile.classes.reduce((a,c)=>a+c.levels,0)));
else if(!Number.isFinite(Number(profile.level))||Number(profile.level)<1)profile.level=Math.max(1,Math.min(20,s0.levels));
profile.proficiency=Math.floor((Math.max(1,Number(profile.level)||1)-1)/4)+2;
}
}
if(!profile.baseTraining)profile.baseTraining={...(profile.training||{})};
if(!profile.training||typeof profile.training!=="object")profile.training={...profile.baseTraining};
if(!profile.explicitTraining)profile.explicitTraining={};
profile.characteristics=normalizeCharacteristics(profile.characteristics);
if(typeof profile.notes !=="string")profile.notes="";
 const _canonLang = typeof canonicalizeLanguageName === "function" ? canonicalizeLanguageName : v => String(v || "").trim();
 const _normLangList = arr => {
  const out = [];
  const seen = new Set();
  for (const item of (Array.isArray(arr) ? arr : [])) {
   const canon = _canonLang(item);
   const key = canon.toLowerCase();
   if (canon && !seen.has(key)) {
    seen.add(key);
    out.push(canon);
   }
  }
  return out;
 };
 profile.customLanguages = _normLangList(profile.customLanguages);
 for (const [k, v] of Object.entries(session.backgroundChoices || {})) {
  if (k.startsWith("lang:")) session.backgroundChoices[k] = _normLangList(v);
 }
 for (const map of [session.speciesTraitChoices, session.archetypeFeatureChoices]) {
  for (const [k, v] of Object.entries(map || {})) {
   if (/language/i.test(k)) map[k] = _normLangList(v);
  }
 }
 const _ovLangs = profile.creationProvenance?.overlapReplacements?.languages;
 if (_isPlainSessionObj(_ovLangs)) {
  for (const [k, v] of Object.entries(_ovLangs)) {
   if (typeof v === "string") _ovLangs[k] = _canonLang(v);
  }
 }
 if (typeof SW5E_CLASS_OPTIONS !== "undefined") {
  for (const [k, v] of Object.entries(session.classOptionChoices || {})) {
   const opt = SW5E_CLASS_OPTIONS.find(o => o.name.toLowerCase() === k.toLowerCase());
   if (opt?.choiceSpec?.kind === "languages") session.classOptionChoices[k] = _normLangList(v);
  }
 }
 if (typeof featRule === "function") {
  for (const feat of (session.feats || [])) {
   if (featRule(feat?.name)?.extraChoiceSpec?.kind === "languages") {
    if (Array.isArray(feat.multiChoice)) feat.multiChoice = _normLangList(feat.multiChoice);
    if (typeof feat.choice === "string" && feat.choice.trim()) feat.choice = _canonLang(feat.choice);
   }
  }
 }
if(!Array.isArray(profile.customProficiencies))profile.customProficiencies=[];
if(typeof profile.speciesHalfHumanParent==="string"){
const hhTrim=profile.speciesHalfHumanParent.trim();
if(hhTrim)profile.speciesHalfHumanParent=hhTrim;
else delete profile.speciesHalfHumanParent;
}else if(profile.speciesHalfHumanParent !==undefined){
delete profile.speciesHalfHumanParent;
}
const _nAM=o=>{if(!_isPlainSessionObj(o))return;const c={};for(const[k,x]of Object.entries(o)){const v=+x;if(/^(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)$/.test(k)&&Number.isFinite(v)&&v>0)c[k]=Math.round(v);}return Object.keys(c).length?c:0;};
for(const f of["speciesAsi","featAsi"]){const r=_nAM(profile[f]);if(r)profile[f]=r;else delete profile[f];}
const cp=profile.creationProvenance;if(_isPlainSessionObj(cp)){if(cp.hpProgression?.hpMode==="average")cp.hpProgression.hpMode="fixed";if(_isPlainSessionObj(cp.backgroundSwaps)){const bs=cp.backgroundSwaps;if(_isPlainSessionObj(bs.slotSwaps)){for(const[sk,sv]of Object.entries(bs.slotSwaps)){if(Array.isArray(sv)){const clean=sv.filter(e=>e&&typeof e.value==="string"&&e.value.trim()).map(e=>({kind:e.kind==="language"?"language":"tool",value:e.kind==="language"?_canonLang(e.value):e.value.trim()}));if(clean.length)bs.slotSwaps[sk]=clean;else delete bs.slotSwaps[sk];}else if(sv?.kind==="language"&&typeof sv.value==="string")sv.value=_canonLang(sv.value);}if(!Object.keys(bs.slotSwaps).length)delete bs.slotSwaps;}if(Array.isArray(bs.removedLanguages)){bs.removedLanguages=_normLangList(bs.removedLanguages);if(!bs.removedLanguages.length)delete bs.removedLanguages;}if(Array.isArray(bs.removedTools)){bs.removedTools=bs.removedTools.filter(x=>typeof x==="string"&&x.trim());if(!bs.removedTools.length)delete bs.removedTools;}if(_isPlainSessionObj(bs.skills)&&!Object.keys(bs.skills).length)delete bs.skills;if(!Object.keys(bs).length)delete cp.backgroundSwaps;}else delete cp.backgroundSwaps;}else delete profile.creationProvenance;
if(_isPlainSessionObj(profile.backgroundFeature)){
const bfName=typeof profile.backgroundFeature.name==="string"?profile.backgroundFeature.name.trim():"";
if(bfName){
profile.backgroundFeature={
name:bfName,
text:typeof profile.backgroundFeature.text==="string"?profile.backgroundFeature.text:""
};
}else{
profile.backgroundFeature=null;
}
}
if(!Array.isArray(session.powers)){
session.powers=[...new Set([
...(profile.forcePowers || []),
...(profile.customForcePowers || []),
...(profile.techPowers || []),
...(profile.customTechPowers || [])
])];
}
if(!Array.isArray(session.maneuvers))session.maneuvers=[...(profile.maneuvers || [])];
if(typeof session.forceAffinity !=="string"){
const cfNames=(profile.customFeatures || []).map(f=> String(f.name || "").toLowerCase());
session.forceAffinity=cfNames.some(n=> /\bashla\b/.test(n))?"Ashla"
:cfNames.some(n=> /\bbendu\b/.test(n))?"Bendu"
:cfNames.some(n=> /\bbogan\b/.test(n))?"Bogan":"";
}
{
const totals={};
for(const c of profile.classes){
const key="d" +(c.hitDie ||(typeof classRecord==="function"?classRecord(c.name)?.hitDie:8)|| 8);
totals[key]=(totals[key] || 0)+(Number(c.levels || c.level)|| 0);
}
if(!Object.keys(totals).length && profile?.isStatblock && profile?.statblock && typeof hitDiceMaxByDie==="function"){
for(const hd of hitDiceMaxByDie(profile)){
totals[hd.key]=hd.max;
}
}
if(!_isPlainSessionObj(session.hitDiceByDie)){
if(Object.keys(totals).length===1 && _isFiniteNum(session.hitDice)){
const onlyKey=Object.keys(totals)[0];
session.hitDiceByDie={[onlyKey]:clamp(session.hitDice,0,totals[onlyKey])};
}else if(Object.keys(totals).length){
session.hitDiceByDie={...totals};
}else{
session.hitDiceByDie={};
}
}else if(!profile.isStatblock && Object.keys(totals).length){
for(const existingKey of Object.keys(session.hitDiceByDie)){
if(!(existingKey in totals))delete session.hitDiceByDie[existingKey];
}
let hdSum=0;
for(const [k,maxVal] of Object.entries(totals)){
const prevVal=Number(session.hitDiceByDie[k]);
const clampedVal=Number.isFinite(prevVal)?Math.max(0,Math.min(maxVal,Math.floor(prevVal))):maxVal;
session.hitDiceByDie[k]=clampedVal;
hdSum +=clampedVal;
}
session.hitDice=hdSum;
}
}
if(Array.isArray(session.companions)){
session.companions=session.companions
.filter(c=> c && typeof c==="object")
.map((c,idx)=> normalizeCompanionSession(c,idx,profile,session));
}
applySharedSessionDefaults(session);
if(session.approach && profile.className && !session.approaches[profile.className]){
session.approaches[profile.className]=session.approach;
}
if(!_isFiniteNum(session.hitDice)){
session.hitDice=Object.values(session.hitDiceByDie).reduce((s,n)=> s +(_isFiniteNum(n)?n:0),0);
}
for(const item of session.equipped){
delete item.defensiveActive;
delete item.direActive;
}
for(const a of [session.feats,profile.selectedFeats]){if(!Array.isArray(a))continue;for(const f of a){if(!f||typeof f!=="object"||String(f.rules||"").trim())continue;const r=typeof featRule==="function"?featRule(f.name):null;const t=f.description||f.summary||r?.rules||r?.description||r?.summary||"";if(t)f.rules=t;}}
if(typeof reconcileCharacterChoices==="function")reconcileCharacterChoices(profile,session,{markReconciled:true});
return character;
}
const windowNamePrefix="SW5E_STATE_V1:";
function _slotDisplayName(character,fallback="Unnamed character"){
const raw=String(character?.profile?.name || "").trim();
return raw || fallback;
}
function formatCharacterSlotSubtitle(character){
if(!character?.profile)return "";
const{profile,session}=character;
if(profile.isStatblock && profile.statblock){
const sb=profile.statblock;
const baseType=String(sb.creatureType || "").trim();
const typePart=baseType?(baseType +(sb.subtype?" (" + sb.subtype + ")":"")):(sb.subtype?String(sb.subtype):"");
const typeLine=[sb.size,typePart].filter(Boolean).join(" ");
return "CR " +(sb.cr??"0")+(typeLine?" · " + typeLine:"");
}
const parts=[];
if(Number.isFinite(Number(profile.level))&& Number(profile.level)> 0){
parts.push("Level " + Number(profile.level));
}
if(profile.species)parts.push(String(profile.species));
const mc=characterClasses(profile,session);
const clsDisp=formatClassSummary(profile,session);
if(mc.length > 1 && clsDisp){
return(parts.length?parts.join(" ")+ " · ":"")+ clsDisp;
}
if(profile.className)parts.push(String(profile.className));
return parts.join(" ");
}
function _makeSlotRecord(character,opts={}){
const normalized=normalizeLoadedCharacter(character);
if(!normalized)return null;
const now=opts.updatedAt || new Date().toISOString();
const id=String(opts.id || "").trim()||("slot-" + newID());
const name=String(opts.name || "").trim()|| _slotDisplayName(normalized);
return{
id,
name,
updatedAt:now,
character:normalized
};
}
let _saveSeqCounter=0;
let _lastSavedAtMs=0;
function _parseTimestampMs(raw){
if(typeof raw==="number" && Number.isFinite(raw)&& raw > 0)return raw;
if(typeof raw !=="string" || !raw.trim())return 0;
const ms=Date.parse(raw.trim());
return Number.isFinite(ms)&& ms > 0?ms:0;
}
function _normalizeSaveSeq(raw){
const n=Number(raw);
return Number.isFinite(n)&& n > 0?Math.floor(n):0;
}
function _syncSaveFreshnessClock(state){
if(!state || typeof state !=="object")return;
const seq=_normalizeSaveSeq(state.saveSeq);
if(seq > _saveSeqCounter)_saveSeqCounter=seq;
const ms=_parseTimestampMs(state.savedAt);
if(ms > _lastSavedAtMs)_lastSavedAtMs=ms;
}
function _nextSaveMeta(){
const nowMs=Math.max(Date.now(),_lastSavedAtMs);
_lastSavedAtMs=nowMs;
_saveSeqCounter +=1;
const meta={
savedAt:new Date(nowMs).toISOString(),
saveSeq:_saveSeqCounter
};
if(typeof app==="object" && app){
app.savedAt=meta.savedAt;
app.saveSeq=meta.saveSeq;
}
return meta;
}
function compareStoredStateFreshness(a,b){
const aMs=Number.isFinite(a?.savedAtMs)?a.savedAtMs:_parseTimestampMs(a?.savedAt);
const bMs=Number.isFinite(b?.savedAtMs)?b.savedAtMs:_parseTimestampMs(b?.savedAt);
if(aMs !==bMs)return aMs - bMs;
const aSeq=_normalizeSaveSeq(a?.saveSeq);
const bSeq=_normalizeSaveSeq(b?.saveSeq);
if(aSeq !==bSeq)return aSeq - bSeq;
const aTier=Number.isFinite(a?.tier)?a.tier:99;
const bTier=Number.isFinite(b?.tier)?b.tier:99;
return bTier - aTier;
}
function _normalizePrefsSnap(raw) {
 const s = _isPlainSessionObj(raw) ? raw : {};
 const theme = normalizeBaseTheme(s.theme, Boolean(s.light));
 return {
 theme,
 light: theme === "light",
 globalAppearance: normalizeGlobalAppearance(s.globalAppearance),
 globalRules: normalizeGlobalRules(s.globalRules),
 abilityDisplayMode: normalizeAbilityDisplayMode(s.abilityDisplayMode),
 hideUnavailableConditionalActions: normalizeHideUnavailableConditionalActions(s.hideUnavailableConditionalActions),
 hideExhaustedResourceActions: normalizeHideExhaustedResourceActions(s.hideExhaustedResourceActions),
 showRoutedRidersInFreeAction: normalizeShowRoutedRidersInFreeAction(s.showRoutedRidersInFreeAction),
 showRoutedModalReactions: normalizeShowRoutedModalReactions(s.showRoutedModalReactions),
 showRoutedModalBonusActions: normalizeShowRoutedModalBonusActions(s.showRoutedModalBonusActions),
 showMovementOnlyGrants: normalizeShowMovementOnlyGrants(s.showMovementOnlyGrants),
 hideConsumableActions: normalizeHideConsumableActions(s.hideConsumableActions),
 hideSituationalPills: normalizeHideSituationalPills(s.hideSituationalPills),
 alignmentForceColor: normalizeAlignmentForceColor(s.alignmentForceColor),
 sheetWidth: normalizeSheetWidth(s.sheetWidth)
 };
}
function parseStoredState(raw){
if(!raw)return null;
let stored;
try{
stored=typeof raw==="string"?JSON.parse(raw):raw;
}catch{
return null;
}
if(!stored || typeof stored !=="object" || Array.isArray(stored))return null;
if(stored.schema===2 && Array.isArray(stored.slots)&& Array.isArray(stored.history)){
const slots=[];
const seenIds=new Set();
let maxSlotUpdatedAtMs=0;
for(const rawSlot of stored.slots){
if(!rawSlot || !rawSlot.character?.profile || !rawSlot.character?.session)continue;
const rawSlotMs=_parseTimestampMs(rawSlot.updatedAt);
if(rawSlotMs > maxSlotUpdatedAtMs)maxSlotUpdatedAtMs=rawSlotMs;
const rec=_makeSlotRecord(rawSlot.character,{
id:rawSlot.id && !seenIds.has(String(rawSlot.id))?String(rawSlot.id):("slot-" + newID()),
name:rawSlot.name,
updatedAt:rawSlot.updatedAt
});
if(!rec)continue;
seenIds.add(rec.id);
slots.push(rec);
}
let activeSlotId=typeof stored.activeSlotId==="string" && slots.some(s=> s.id===stored.activeSlotId)
?stored.activeSlotId
:null;
let activeChar=activeSlotId?slots.find(s=> s.id===activeSlotId).character:null;
if(stored.character && stored.character.profile && stored.character.session){
const normTop=normalizeLoadedCharacter(stored.character);
if(normTop){
if(activeSlotId){
const target=slots.find(s=> s.id===activeSlotId);
target.character=normTop;
target.name=_slotDisplayName(normTop,target.name);
activeChar=normTop;
}else{
const created=_makeSlotRecord(normTop);
slots.push(created);
activeSlotId=created.id;
activeChar=created.character;
}
}
}
const explicitSavedAtMs=_parseTimestampMs(stored.savedAt);
const effectiveSavedAtMs=explicitSavedAtMs > 0?explicitSavedAtMs:maxSlotUpdatedAtMs;
const savedAt=effectiveSavedAtMs > 0?new Date(effectiveSavedAtMs).toISOString():"";
const saveSeq=_normalizeSaveSeq(stored.saveSeq);
return{
schema:2,
savedAt,
saveSeq,
activeSlotId,
slots,
character:activeChar,
history:_expandHistoryFromStorage(stored.history,activeChar),
..._normalizePrefsSnap(stored)
};
}
if(stored.schema===1 && Array.isArray(stored.history)&&
(!stored.character ||(stored.character.profile && stored.character.session))){
const normalized=normalizeLoadedCharacter(stored.character);
const slots=[];
let activeSlotId=null;
if(normalized){
const migrated=_makeSlotRecord(normalized,{
id:normalized.profile?.id?("slot-" + String(normalized.profile.id)):("slot-" + newID())
});
if(migrated){
slots.push(migrated);
activeSlotId=migrated.id;
}
}
const explicitSavedAtMs=_parseTimestampMs(stored.savedAt)|| _parseTimestampMs(stored.updatedAt);
const savedAt=explicitSavedAtMs > 0?new Date(explicitSavedAtMs).toISOString():"";
const saveSeq=_normalizeSaveSeq(stored.saveSeq);
return{
schema:2,
savedAt,
saveSeq,
activeSlotId,
slots,
character:activeSlotId?slots[0].character:null,
history:stored.history,
..._normalizePrefsSnap(stored)
};
}
return null;
}
function readSavedState(){
const getters=[
()=>(typeof localStorage !=="undefined"?localStorage.getItem(storageKey):null),
()=>(typeof sessionStorage !=="undefined"?sessionStorage.getItem(storageKey):null),
()=>(typeof window !=="undefined" && typeof window.name==="string" && window.name.startsWith(windowNamePrefix)
?window.name.slice(windowNamePrefix.length):null)
];
let best=null;
for(let tier=0;tier < getters.length;tier++){
try{
const parsed=parseStoredState(getters[tier]());
if(!parsed)continue;
const candidate={
state:parsed,
savedAtMs:_parseTimestampMs(parsed.savedAt),
saveSeq:_normalizeSaveSeq(parsed.saveSeq),
tier
};
if(!best || compareStoredStateFreshness(candidate,best)> 0){
best=candidate;
}
}catch{}
}
if(best){
_syncSaveFreshnessClock(best.state);
return best.state;
}
return{schema:2,savedAt:"",saveSeq:0,activeSlotId:null,slots:[],character:null,history:[],..._normalizePrefsSnap(null)};
}
let app=readSavedState();
if(app && typeof app==="object")app.mountedActorTarget=null;
let notice=storageIssue;
function getMountedActorTarget() {
return (app && app.mountedActorTarget && typeof app.mountedActorTarget === "object")
? Object.assign({}, app.mountedActorTarget)
: null;
}
let _showcaseDemoSnapshot = null;
let _showcaseDemoClearedListener = null;
function registerShowcaseDemoClearedListener(fn) {
_showcaseDemoClearedListener = typeof fn === "function" ? fn : null;
}
function _notifyShowcaseDemoCleared(wasActive) {
if (wasActive && _showcaseDemoClearedListener) _showcaseDemoClearedListener();
}
function setMountedActorTarget(target) {
if (!app || typeof app !== "object") return null;
const nextTarget = (target && typeof target === "object") ? Object.assign({}, target) : null;
const wasActive = Boolean(_showcaseDemoSnapshot) || isShowcaseDemoMounted();
const clearing = !isShowcaseDemoMounted(nextTarget);
if (clearing) _showcaseDemoSnapshot = null;
app.mountedActorTarget = nextTarget;
if (clearing) _notifyShowcaseDemoCleared(wasActive);
return app.mountedActorTarget;
}
function clearMountedActorTarget() {
const wasActive = Boolean(_showcaseDemoSnapshot) || isShowcaseDemoMounted();
_showcaseDemoSnapshot = null;
if (app && typeof app === "object") app.mountedActorTarget = null;
_notifyShowcaseDemoCleared(wasActive);
}
function isShowcaseDemoMounted(target = undefined) {
const mt = target !== undefined ? target : (app && app.mountedActorTarget ? app.mountedActorTarget : null);
if (!mt || typeof mt !== "object") return false;
const kind = String(mt.kind || "").trim().toLowerCase();
return kind === "showcase-demo" || mt.isShowcaseEphemeral === true;
}
function isEphemeralDemoMounted(target = undefined) {
const mt = target !== undefined ? target : (app && app.mountedActorTarget ? app.mountedActorTarget : null);
if (isShowcaseDemoMounted(mt)) return true;
if (mt && typeof mt === "object" && mt.isDemoEphemeral === true) return true;
if (typeof isGmDemoActive === "function" && isGmDemoActive()) return true;
return false;
}
function isActorBuildLocked(actorOrTarget = undefined) {
const isLockedObj = obj => {
if (!obj || typeof obj !== "object") return false;
const kind = String(obj.kind || "").trim().toLowerCase();
return kind === "showcase-demo" || obj.isBuildLocked === true || obj.isShowcaseEphemeral === true || obj.isDemoEphemeral === true;
};
if (actorOrTarget !== undefined) {
if (!actorOrTarget || typeof actorOrTarget !== "object") return false;
return isLockedObj(actorOrTarget)
|| isLockedObj(actorOrTarget.mountedActorTarget)
|| isLockedObj(actorOrTarget.profile)
|| isLockedObj(actorOrTarget.session);
}
if (!app || typeof app !== "object") return false;
if (isLockedObj(app.mountedActorTarget)) return true;
return Boolean(
app.character && typeof app.character === "object" && (
isLockedObj(app.character) || isLockedObj(app.character.profile) || isLockedObj(app.character.session)
)
);
}
function mountShowcaseDemo(character, opts = {}) {
if (!app || typeof app !== "object" || !character || typeof character !== "object") return null;
if (!isShowcaseDemoMounted()) {
if (_savePending) flushSave();
if (_saveTimer !== null && typeof clearTimeout === "function") {
clearTimeout(_saveTimer);
_saveTimer = null;
}
_savePending = false;
_showcaseDemoSnapshot = {
prevActiveSlotId: app.activeSlotId || null,
prevCharacter: app.character || null,
prevMountedActorTarget: app.mountedActorTarget ? Object.assign({}, app.mountedActorTarget) : null,
prevHistory: Array.isArray(app.history) ? structuredClone(app.history) : [],
prevNotice: notice
};
}
const prevActiveSlotId = _showcaseDemoSnapshot ? _showcaseDemoSnapshot.prevActiveSlotId : (app.activeSlotId || null);
const target = Object.assign(
{},
opts && typeof opts === "object" ? opts : {},
{ kind: "showcase-demo", isShowcaseEphemeral: true, isBuildLocked: true, prevActiveSlotId }
);
app.mountedActorTarget = target;
app.activeSlotId = null;
app.character = character;
app.history = [];
if (typeof markCharacterAuditDirty === "function") markCharacterAuditDirty();
return Object.assign({}, target);
}
function resetShowcaseDemo(freshCharacter, opts = {}) {
if (!app || typeof app !== "object" || !freshCharacter || typeof freshCharacter !== "object") return null;
if (!isShowcaseDemoMounted()) return mountShowcaseDemo(freshCharacter, opts);
const prevActiveSlotId = _showcaseDemoSnapshot ? _showcaseDemoSnapshot.prevActiveSlotId : (app.mountedActorTarget?.prevActiveSlotId || null);
const target = Object.assign(
{},
app.mountedActorTarget || {},
opts && typeof opts === "object" ? opts : {},
{ kind: "showcase-demo", isShowcaseEphemeral: true, isBuildLocked: true, prevActiveSlotId }
);
app.mountedActorTarget = target;
app.character = freshCharacter;
app.history = [];
if (typeof markCharacterAuditDirty === "function") markCharacterAuditDirty();
return Object.assign({}, target);
}
function exitShowcaseDemo() {
if (!app || typeof app !== "object") return { exited: false };
if (!isShowcaseDemoMounted() && !_showcaseDemoSnapshot) return { exited: false };
if (_saveTimer !== null && typeof clearTimeout === "function") {
clearTimeout(_saveTimer);
_saveTimer = null;
}
_savePending = false;
const snap = _showcaseDemoSnapshot;
_showcaseDemoSnapshot = null;
app.mountedActorTarget = snap && snap.prevMountedActorTarget ? Object.assign({}, snap.prevMountedActorTarget) : null;
const prevSlotId = snap ? (snap.prevActiveSlotId || null) : null;
if (app.mountedActorTarget) {
app.activeSlotId = prevSlotId;
app.character = snap?.prevCharacter || null;
} else if (prevSlotId) {
const restoredSlot = Array.isArray(app.slots) ? (app.slots.find(s => s && s.id === prevSlotId) || null) : null;
app.activeSlotId = restoredSlot ? restoredSlot.id : null;
app.character = restoredSlot ? restoredSlot.character : null;
} else {
app.activeSlotId = null;
app.character = snap?.prevCharacter || null;
}
app.history = Array.isArray(snap?.prevHistory) ? structuredClone(snap.prevHistory) : [];
notice = typeof snap?.prevNotice === "string" ? snap.prevNotice : "";
if (typeof markCharacterAuditDirty === "function") markCharacterAuditDirty();
return { exited: true, activeSlotId: app.activeSlotId };
}
function restoreSlotSessionFromSnapshot(slotId, restoredSession) {
if (!slotId || !restoredSession || typeof restoredSession !== "object") return false;
if (!app || typeof app !== "object" || !Array.isArray(app.slots)) return false;
const slot = app.slots.find(s => s && s.id === slotId);
if (!slot || !slot.character) return false;
slot.character.session = restoredSession;
slot.updatedAt = new Date().toISOString();
if (!app.mountedActorTarget && app.activeSlotId === slot.id && app.character && typeof app.character === "object") {
app.character.session = slot.character.session;
} else if (
app.mountedActorTarget &&
app.mountedActorTarget.kind === "linked-companion" &&
app.mountedActorTarget.slotId === slot.id &&
app.mountedActorTarget.companionId &&
app.character &&
typeof app.character === "object"
) {
const comps = slot.character.session?.companions;
if (Array.isArray(comps)) {
const restoredComp = comps.find(c => c && c.id === app.mountedActorTarget.companionId);
if (restoredComp) app.character.session = restoredComp;
}
}
return true;
}
function syncMountedEncounterFromGm(encounterId, restoredEncounter) {
if (!app || typeof app !== "object" || !app.mountedActorTarget || !app.character || typeof app.character !== "object") return false;
const mt = app.mountedActorTarget;
if ((mt.kind !== "statblock" && mt.kind !== "detached") || mt.encounterId !== encounterId || !mt.combatantId) return false;
const list = Array.isArray(restoredEncounter?.combatants) ? restoredEncounter.combatants : [];
const rc = list.find(c => c && c.id === mt.combatantId);
if (!rc) return false;
const nextSess = (mt.kind === "detached" && rc.detachedActor && rc.detachedActor.session)
? rc.detachedActor.session
: rc.session;
if (nextSess && typeof nextSess === "object") {
app.character.session = nextSess;
return true;
}
return false;
}
function _notifyMountedActorConcentrationDelta(prevSession, nextSession) {
if (!prevSession || !nextSession || typeof notifyActorConcentrationEnded !== "function") return;
const prevNames = [];
if (typeof prevSession.concentration === "string" && prevSession.concentration.trim()) {
prevNames.push(prevSession.concentration.trim());
}
if (typeof prevSession.concentration2 === "string" && prevSession.concentration2.trim()) {
prevNames.push(prevSession.concentration2.trim());
}
if (!prevNames.length) return;
const nextSet = new Set();
if (typeof nextSession.concentration === "string" && nextSession.concentration.trim()) {
nextSet.add(nextSession.concentration.trim().toLowerCase());
}
if (typeof nextSession.concentration2 === "string" && nextSession.concentration2.trim()) {
nextSet.add(nextSession.concentration2.trim().toLowerCase());
}
const endedNames = prevNames.filter(n => !nextSet.has(n.toLowerCase()));
if (!endedNames.length) return;
try {
notifyActorConcentrationEnded(nextSession, endedNames.length === 1 ? endedNames[0] : "", { endedNames });
} catch {}
}
function _persistMountedActorTarget(target, nextChar, prevChar = null) {
if (!target || typeof target !== "object" || !nextChar || typeof nextChar !== "object") {
return { persisted: false, persistSlots: false, persistGm: false };
}
const kind = String(target.kind || "").trim().toLowerCase();
if (kind === "showcase-demo" || target.isShowcaseEphemeral === true) {
return { persisted: false, persistSlots: false, persistGm: false };
}
if (kind === "linked-companion") {
_ensureSlotsState();
const ownerSlot = target.slotId ? (app.slots.find(s => s && s.id === target.slotId) || null) : null;
const comps = ownerSlot?.character?.session?.companions;
if (Array.isArray(comps) && target.companionId) {
const idx = comps.findIndex(c => c && c.id === target.companionId);
if (idx >= 0) {
const prevComp = comps[idx];
const nextSess = nextChar.session && typeof nextChar.session === "object" ? nextChar.session : prevComp;
if (prevComp && typeof prevComp === "object" && nextSess && typeof nextSess === "object") {
if (!nextSess.id && prevComp.id) nextSess.id = prevComp.id;
if (!nextSess.nature && prevComp.nature) nextSess.nature = prevComp.nature;
if (!nextSess.name && prevComp.name) nextSess.name = prevComp.name;
}
comps[idx] = nextSess;
normalizeCompanionSession(comps[idx]);
nextChar.session = comps[idx];
ownerSlot.updatedAt = new Date().toISOString();
_notifyMountedActorConcentrationDelta(prevChar?.session, nextChar.session);
return { persisted: true, persistSlots: true, persistGm: false };
}
}
return { persisted: false, persistSlots: false, persistGm: false };
}
if (kind === "statblock" || kind === "detached") {
const enc = target.encounterId && typeof getGmEncounterById === "function"
? getGmEncounterById(target.encounterId)
: (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
const cmb = enc && Array.isArray(enc.combatants) && target.combatantId
? (enc.combatants.find(c => c && c.id === target.combatantId) || null)
: null;
if (cmb) {
const nextSess = nextChar.session && typeof nextChar.session === "object" ? nextChar.session : {};
if (kind === "detached" && cmb.detachedActor && typeof cmb.detachedActor === "object") {
cmb.detachedActor.session = nextSess;
} else {
cmb.session = nextSess;
for (const k of ["hp", "tempHp", "concentration", "reactionUsed", "conditions", "effects", "deathSaves", "exhaustion", "rechargeSpent", "notes"]) {
if (k in cmb) delete cmb[k];
}
}
if (Number.isFinite(Number(nextSess.hp)) && Number(nextSess.hp) > 0 && cmb.defeated) {
cmb.defeated = false;
}
if (cmb.turnEconomy && typeof cmb.turnEconomy === "object") {
cmb.turnEconomy.reactionUsed = Boolean(nextSess.reactionUsed);
}
_notifyMountedActorConcentrationDelta(prevChar?.session, nextSess);
if (typeof saveGmState === "function") {
try { saveGmState(); } catch {}
}
return { persisted: true, persistSlots: false, persistGm: true };
}
return { persisted: false, persistSlots: false, persistGm: false };
}
return { persisted: false, persistSlots: false, persistGm: false };
}
function _capturePreTransactGmSnapshots(mountedTarget) {
if (isShowcaseDemoMounted(mountedTarget)) return null;
const hasMounted = Boolean(mountedTarget && typeof mountedTarget === "object");
const hasGmStore = typeof gmStore === "object" && gmStore && Array.isArray(gmStore.encounters) && gmStore.encounters.length > 0;
if (!hasMounted && !hasGmStore) return null;
let mountedSnap = null;
if (hasMounted) {
const kind = String(mountedTarget.kind || "").trim().toLowerCase();
if ((kind === "statblock" || kind === "detached") && hasGmStore) {
const enc = mountedTarget.encounterId && typeof getGmEncounterById === "function"
? getGmEncounterById(mountedTarget.encounterId)
: (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
const cmb = enc && Array.isArray(enc.combatants) && mountedTarget.combatantId
? (enc.combatants.find(c => c && c.id === mountedTarget.combatantId) || null)
: null;
if (enc && cmb) {
try {
mountedSnap = {
kind,
target: Object.assign({}, mountedTarget),
encounterId: enc.id,
combatantId: cmb.id,
prevCombatantJson: JSON.stringify(cmb)
};
} catch {}
}
} else if (kind === "linked-companion" && mountedTarget.slotId && mountedTarget.companionId) {
_ensureSlotsState();
const ownerSlot = app.slots.find(s => s && s.id === mountedTarget.slotId) || null;
const comps = ownerSlot?.character?.session?.companions;
const comp = Array.isArray(comps) ? (comps.find(c => c && c.id === mountedTarget.companionId) || null) : null;
if (comp) {
try {
mountedSnap = {
kind,
target: Object.assign({}, mountedTarget),
slotId: mountedTarget.slotId,
companionId: mountedTarget.companionId,
prevCompanionJson: JSON.stringify(comp)
};
} catch {}
}
}
}
const encounterPreJsons = new Map();
const slotPreJsons = new Map();
if (hasGmStore) {
const referencedSlotIds = new Set();
for (const enc of gmStore.encounters) {
if (!enc || typeof enc !== "object" || !enc.id) continue;
try {
encounterPreJsons.set(enc.id, JSON.stringify(enc));
} catch {}
const list = Array.isArray(enc.combatants) ? enc.combatants : [];
for (const c of list) {
if (!c || c.detached) continue;
const sid = typeof c.slotId === "string" ? c.slotId.trim() : "";
if (sid) referencedSlotIds.add(sid);
}
}
if (referencedSlotIds.size && Array.isArray(app.slots)) {
const skipOwnSlotId = (!hasMounted && app.activeSlotId) ? String(app.activeSlotId) : "";
for (const sid of referencedSlotIds) {
if (skipOwnSlotId && sid === skipOwnSlotId) continue;
const slot = app.slots.find(s => s && s.id === sid);
if (!slot || !slot.character || !slot.character.session) continue;
try {
slotPreJsons.set(sid, {
slotId: sid,
beforeJson: JSON.stringify(slot.character.session),
updatedAt: slot.updatedAt || null
});
} catch {}
}
}
}
if (!mountedSnap && !encounterPreJsons.size && !slotPreJsons.size) return null;
return { mountedSnap, encounterPreJsons, slotPreJsons };
}
function _gmEncounterChangedOutsideCombatant(beforeEnc, afterEnc, combatantId) {
if (!beforeEnc || !afterEnc) return true;
const stripCmb = enc => {
const copy = Object.assign({}, enc);
copy.combatants = Array.isArray(enc.combatants)
? enc.combatants.filter(c => !c || c.id !== combatantId)
: [];
return copy;
};
try {
return JSON.stringify(stripCmb(beforeEnc)) !== JSON.stringify(stripCmb(afterEnc));
} catch {
return true;
}
}
function _gmSlotChangedOutsideCompanion(beforeSess, afterSess, companionId) {
if (!beforeSess || !afterSess) return true;
const stripComp = sess => {
const copy = Object.assign({}, sess);
copy.companions = Array.isArray(sess.companions)
? sess.companions.filter(c => !c || c.id !== companionId)
: [];
return copy;
};
try {
return JSON.stringify(stripComp(beforeSess)) !== JSON.stringify(stripComp(afterSess));
} catch {
return true;
}
}
function _finalizePostTransactGmUndo(preSnap) {
if (!preSnap) return { gmStatblockUndo: null, gmEncounterUndo: null };
let gmStatblockUndo = null;
const ms = preSnap.mountedSnap;
if (ms && (ms.kind === "statblock" || ms.kind === "detached")) {
const enc = typeof gmStore === "object" && gmStore && Array.isArray(gmStore.encounters)
? (gmStore.encounters.find(e => e && e.id === ms.encounterId) || null)
: null;
const cmb = enc && Array.isArray(enc.combatants)
? (enc.combatants.find(c => c && c.id === ms.combatantId) || null)
: null;
if (cmb) {
let afterCmbJson = "";
try { afterCmbJson = JSON.stringify(cmb); } catch {}
if (afterCmbJson && afterCmbJson !== ms.prevCombatantJson) {
try {
gmStatblockUndo = {
kind: ms.kind,
target: ms.target,
encounterId: ms.encounterId,
combatantId: ms.combatantId,
combatant: JSON.parse(ms.prevCombatantJson)
};
} catch {}
}
}
} else if (ms && ms.kind === "linked-companion") {
const ownerSlot = Array.isArray(app.slots) ? (app.slots.find(s => s && s.id === ms.slotId) || null) : null;
const comps = ownerSlot?.character?.session?.companions;
const comp = Array.isArray(comps) ? (comps.find(c => c && c.id === ms.companionId) || null) : null;
if (comp) {
let afterCompJson = "";
try { afterCompJson = JSON.stringify(comp); } catch {}
if (afterCompJson && afterCompJson !== ms.prevCompanionJson) {
try {
gmStatblockUndo = {
kind: ms.kind,
target: ms.target,
slotId: ms.slotId,
companionId: ms.companionId,
companion: JSON.parse(ms.prevCompanionJson)
};
} catch {}
}
}
}
const changedEncounters = [];
if (preSnap.encounterPreJsons instanceof Map && preSnap.encounterPreJsons.size && typeof gmStore === "object" && gmStore && Array.isArray(gmStore.encounters)) {
for (const [encId, beforeJson] of preSnap.encounterPreJsons.entries()) {
const enc = gmStore.encounters.find(e => e && e.id === encId);
if (!enc) continue;
let afterJson = "";
try { afterJson = JSON.stringify(enc); } catch { continue; }
if (afterJson === beforeJson) continue;
try {
const beforeEnc = JSON.parse(beforeJson);
if (
gmStatblockUndo &&
(gmStatblockUndo.kind === "statblock" || gmStatblockUndo.kind === "detached") &&
gmStatblockUndo.encounterId === encId &&
!_gmEncounterChangedOutsideCombatant(beforeEnc, enc, gmStatblockUndo.combatantId)
) {
continue;
}
changedEncounters.push(beforeEnc);
} catch {}
}
}
const changedActorSnapshots = {};
let touchedSlotCount = 0;
if (preSnap.slotPreJsons instanceof Map && preSnap.slotPreJsons.size && Array.isArray(app.slots)) {
const nowIso = new Date().toISOString();
for (const [sid, entry] of preSnap.slotPreJsons.entries()) {
const slot = app.slots.find(s => s && s.id === sid);
if (!slot || !slot.character || !slot.character.session) continue;
let afterJson = "";
try { afterJson = JSON.stringify(slot.character.session); } catch { continue; }
if (afterJson === entry.beforeJson) continue;
try {
const beforeSess = JSON.parse(entry.beforeJson);
if (
gmStatblockUndo &&
gmStatblockUndo.kind === "linked-companion" &&
gmStatblockUndo.slotId === sid &&
!_gmSlotChangedOutsideCompanion(beforeSess, slot.character.session, gmStatblockUndo.companionId)
) {
continue;
}
changedActorSnapshots[sid] = {
slotId: sid,
session: beforeSess,
updatedAt: entry.updatedAt
};
slot.updatedAt = nowIso;
touchedSlotCount += 1;
} catch {}
}
}
let gmEncounterUndo = null;
if (changedEncounters.length || touchedSlotCount > 0) {
gmEncounterUndo = {
encounters: changedEncounters,
actorSnapshots: touchedSlotCount > 0 ? changedActorSnapshots : null
};
}
return { gmStatblockUndo, gmEncounterUndo };
}
function _restoreGmUndoOnFullSheetUndo(entry) {
let restoredGm = false;
let restoredSlots = false;
const touchedEncounterIds = new Set();
const sbSnap = entry && entry.gmStatblockUndo;
if (sbSnap && typeof sbSnap === "object") {
if ((sbSnap.kind === "statblock" || sbSnap.kind === "detached") && sbSnap.encounterId && sbSnap.combatantId && sbSnap.combatant) {
if (typeof gmStore === "object" && gmStore && Array.isArray(gmStore.encounters)) {
const enc = gmStore.encounters.find(e => e && e.id === sbSnap.encounterId);
if (enc && Array.isArray(enc.combatants)) {
const cIdx = enc.combatants.findIndex(c => c && c.id === sbSnap.combatantId);
if (cIdx >= 0) {
enc.combatants[cIdx] = structuredClone(sbSnap.combatant);
if (
app.mountedActorTarget &&
(app.mountedActorTarget.kind === "statblock" || app.mountedActorTarget.kind === "detached") &&
app.mountedActorTarget.encounterId === sbSnap.encounterId &&
app.mountedActorTarget.combatantId === sbSnap.combatantId &&
app.character && typeof app.character === "object"
) {
const rc = enc.combatants[cIdx];
const nextSess = (sbSnap.kind === "detached" && rc.detachedActor && rc.detachedActor.session)
? rc.detachedActor.session
: rc.session;
if (nextSess && typeof nextSess === "object") app.character.session = nextSess;
}
restoredGm = true;
touchedEncounterIds.add(enc.id);
}
}
}
} else if (sbSnap.kind === "linked-companion" && sbSnap.slotId && sbSnap.companionId && sbSnap.companion) {
_ensureSlotsState();
const ownerSlot = app.slots.find(s => s && s.id === sbSnap.slotId);
const comps = ownerSlot?.character?.session?.companions;
if (Array.isArray(comps)) {
const cIdx = comps.findIndex(c => c && c.id === sbSnap.companionId);
if (cIdx >= 0) {
comps[cIdx] = structuredClone(sbSnap.companion);
normalizeCompanionSession(comps[cIdx]);
ownerSlot.updatedAt = new Date().toISOString();
if (
app.mountedActorTarget &&
app.mountedActorTarget.kind === "linked-companion" &&
app.mountedActorTarget.slotId === sbSnap.slotId &&
app.mountedActorTarget.companionId === sbSnap.companionId &&
app.character && typeof app.character === "object"
) {
app.character.session = comps[cIdx];
}
restoredSlots = true;
}
}
}
}
const encSnap = entry && entry.gmEncounterUndo;
if (encSnap && typeof encSnap === "object") {
if (Array.isArray(encSnap.encounters) && encSnap.encounters.length && typeof gmStore === "object" && gmStore && Array.isArray(gmStore.encounters)) {
for (const prevEnc of encSnap.encounters) {
if (!prevEnc || !prevEnc.id) continue;
const eIdx = gmStore.encounters.findIndex(e => e && e.id === prevEnc.id);
if (eIdx < 0) continue;
const restoredEnc = typeof normalizeGmEncounter === "function"
? normalizeGmEncounter(structuredClone(prevEnc))
: structuredClone(prevEnc);
restoredEnc.id = prevEnc.id;
gmStore.encounters[eIdx] = restoredEnc;
if (typeof dismissGmPruneNotice === "function") {
try { dismissGmPruneNotice(prevEnc.id); } catch {}
}
if (
app.mountedActorTarget &&
(app.mountedActorTarget.kind === "statblock" || app.mountedActorTarget.kind === "detached") &&
app.mountedActorTarget.encounterId === prevEnc.id &&
app.mountedActorTarget.combatantId &&
app.character && typeof app.character === "object"
) {
const rc = Array.isArray(restoredEnc.combatants)
? restoredEnc.combatants.find(c => c && c.id === app.mountedActorTarget.combatantId)
: null;
if (rc) {
const nextSess = (app.mountedActorTarget.kind === "detached" && rc.detachedActor && rc.detachedActor.session)
? rc.detachedActor.session
: rc.session;
if (nextSess && typeof nextSess === "object") app.character.session = nextSess;
}
}
restoredGm = true;
touchedEncounterIds.add(prevEnc.id);
}
}
if (encSnap.actorSnapshots && typeof encSnap.actorSnapshots === "object" && Array.isArray(app.slots)) {
const nowIso = new Date().toISOString();
for (const aSnap of Object.values(encSnap.actorSnapshots)) {
if (!aSnap || typeof aSnap.slotId !== "string" || !aSnap.session || typeof aSnap.session !== "object") continue;
const slot = app.slots.find(s => s && s.id === aSnap.slotId);
if (!slot || !slot.character) continue;
slot.character.session = structuredClone(aSnap.session);
slot.updatedAt = nowIso;
if (!app.mountedActorTarget && app.activeSlotId === slot.id && app.character && typeof app.character === "object") {
app.character.session = slot.character.session;
} else if (
app.mountedActorTarget &&
app.mountedActorTarget.kind === "linked-companion" &&
app.mountedActorTarget.slotId === slot.id &&
app.mountedActorTarget.companionId &&
app.character && typeof app.character === "object"
) {
const comps = slot.character.session?.companions;
if (Array.isArray(comps)) {
const restoredComp = comps.find(c => c && c.id === app.mountedActorTarget.companionId);
if (restoredComp) app.character.session = restoredComp;
}
}
restoredSlots = true;
}
}
}
if (restoredGm) {
if (typeof saveGmState === "function") {
try { saveGmState(); } catch {}
}
if (typeof _notifyGmListeners === "function") {
for (const encId of touchedEncounterIds) {
try { _notifyGmListeners("undo", encId); } catch {}
}
}
}
return { restoredGm, restoredSlots };
}
function _ensureSlotsState() {
if (!Array.isArray(app.slots)) app.slots = [];
if (app.schema !== 2) app.schema = 2;
if (app.activeSlotId && !app.slots.some(s => s.id === app.activeSlotId)) {
app.activeSlotId = null;
}
}
function syncActiveSlot() {
_ensureSlotsState();
if (app.mountedActorTarget) {
return null;
}
if (!app.character) {
app.activeSlotId = null;
return null;
}
let slot = app.activeSlotId ? app.slots.find(s => s.id === app.activeSlotId) : null;
if (!slot) {
slot = _makeSlotRecord(app.character);
if (!slot) return null;
app.slots.push(slot);
app.activeSlotId = slot.id;
app.character = slot.character;
return slot;
}
slot.character = app.character;
const profName = String(app.character?.profile?.name || "").trim();
if (profName) slot.name = profName;
slot.updatedAt = new Date().toISOString();
return slot;
}
let _saveTimer = null;
let _savePending = false;
let _saveWriteCount = 0;
let _saveScheduledCount = 0;
function getPersistenceStats() {
return {
writeCount: _saveWriteCount,
scheduledCount: _saveScheduledCount,
pending: _savePending
};
}
function _clearFallbackStorageTiers(fromTier = 1) {
if (fromTier <= 1) {
try {
if (typeof sessionStorage !== "undefined" && (typeof localStorage === "undefined" || sessionStorage !== localStorage) && typeof sessionStorage.removeItem === "function") {
sessionStorage.removeItem(storageKey);
}
} catch {}
}
if (fromTier <= 2) {
try {
if (typeof window !== "undefined" && typeof window.name === "string" && window.name.startsWith(windowNamePrefix)) {
window.name = "";
}
} catch {}
}
}
function _serializeApp(keepHistory = null, meta = null) {
syncActiveSlot();
const saveMeta = meta && typeof meta === "object" && typeof meta.savedAt === "string"
? meta
: _nextSaveMeta();
const rawHist = keepHistory === null
? (app.history || [])
: (keepHistory > 0 ? (app.history || []).slice(-keepHistory) : []);
const hist = _compactHistoryForStorage(rawHist, app.character);
return JSON.stringify({
schema: 2,
savedAt: saveMeta.savedAt,
saveSeq: _normalizeSaveSeq(saveMeta.saveSeq),
activeSlotId: (app.mountedActorTarget ? (app.mountedActorTarget.prevActiveSlotId || null) : (app.activeSlotId || null)),
slots: app.slots,
history: hist,
..._normalizePrefsSnap(app)
});
}
const _STORAGE_FALLBACK_NOTICES = Object.freeze(new Set([
"Saved for this session — export to keep.",
"Saved in tab memory — export to keep.",
"Storage restricted — export to save."
]));
let _storageFallbackNoticed = false;
function _clearStorageFallbackNotice() {
_storageFallbackNoticed = false;
if (_STORAGE_FALLBACK_NOTICES.has(notice)) notice = "";
}
function _writeStateToStorage() {
if (isShowcaseDemoMounted()) return;
_saveWriteCount++;
const meta = _nextSaveMeta();
const payload = _serializeApp(null, meta);
const slimPayload = keep => _serializeApp(keep, meta);
try {
localStorage.setItem(storageKey, payload);
_clearFallbackStorageTiers(1);
_clearStorageFallbackNotice();
return;
} catch (err) {
const errName = String(err?.name || "");
const isQuota = /quota/i.test(errName) || err?.code === 22 || err?.code === 1014;
if (isQuota) {
for (const keep of [5, 0]) {
try {
localStorage.setItem(storageKey, slimPayload(keep));
_clearFallbackStorageTiers(1);
_clearStorageFallbackNotice();
return;
} catch {}
}
}
}
try {
if (typeof sessionStorage !== "undefined") {
for (const keep of [null, 5, 0]) {
try {
sessionStorage.setItem(storageKey, keep === null ? payload : slimPayload(keep));
_clearFallbackStorageTiers(2);
if (!_storageFallbackNoticed) {
_storageFallbackNoticed = true;
notice = "Saved for this session — export to keep.";
}
return;
} catch {}
}
}
} catch {}
try {
if (typeof window !== "undefined") {
window.name = windowNamePrefix + payload;
if (!_storageFallbackNoticed) {
_storageFallbackNoticed = true;
notice = "Saved in tab memory — export to keep.";
}
return;
}
} catch {
try {
if (typeof window !== "undefined") {
window.name = windowNamePrefix + slimPayload(0);
if (!_storageFallbackNoticed) {
_storageFallbackNoticed = true;
notice = "Saved in tab memory — export to keep.";
}
return;
}
} catch {}
}
notice = "Storage restricted — export to save.";
}
function flushSave() {
if (isEphemeralDemoMounted()) {
if (_saveTimer !== null && typeof clearTimeout === "function") {
clearTimeout(_saveTimer);
_saveTimer = null;
}
_savePending = false;
return;
}
if (_saveTimer !== null && typeof clearTimeout === "function") {
clearTimeout(_saveTimer);
_saveTimer = null;
}
_savePending = false;
_writeStateToStorage();
}
function scheduleSave(delayMs = SAVE_DEBOUNCE_MS) {
if (isEphemeralDemoMounted()) return;
_saveScheduledCount++;
_savePending = true;
if (typeof setTimeout === "function" && delayMs > 0) {
if (_saveTimer !== null && typeof clearTimeout === "function") clearTimeout(_saveTimer);
_saveTimer = setTimeout(() => {
_saveTimer = null;
if (_savePending) flushSave();
}, delayMs);
return;
}
flushSave();
}
function save(opts = {}) {
if (isEphemeralDemoMounted()) return;
if (opts && opts.defer === true) {
scheduleSave(typeof opts.delayMs === "number" ? opts.delayMs : SAVE_DEBOUNCE_MS);
return;
}
flushSave();
}
if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
const _flushIfPending = () => { if (_savePending) flushSave(); };
window.addEventListener("pagehide", _flushIfPending);
window.addEventListener("beforeunload", _flushIfPending);
if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
document.addEventListener("visibilitychange", () => {
if (document.visibilityState === "hidden" && _savePending) flushSave();
});
}
}
function listCharacterSlots() {
_ensureSlotsState();
return app.slots.map(slot => ({
id: slot.id,
name: slot.name || _slotDisplayName(slot.character),
subtitle: formatCharacterSlotSubtitle(slot.character),
level: Number(slot.character?.profile?.level) || 0,
isStatblock: Boolean(slot.character?.profile?.isStatblock),
portrait: typeof resolveCharacterPortrait === "function"
? resolveCharacterPortrait(slot.character?.profile, slot.character?.session)
: null,
updatedAt: slot.updatedAt || "",
active: slot.id === app.activeSlotId
}));
}
function getActiveCharacterSlot() {
_ensureSlotsState();
if (!app.activeSlotId) return null;
return app.slots.find(s => s.id === app.activeSlotId) || null;
}
function createCharacterSlot(character, opts = {}) {
_ensureSlotsState();
if (app.activeSlotId) syncActiveSlot();
const activate = opts.activate !== false;
const rec = _makeSlotRecord(structuredClone(character), { name: opts.name });
if (!rec) return null;
app.slots.push(rec);
if (activate) {
const _hadDemo = Boolean(_showcaseDemoSnapshot) || isShowcaseDemoMounted();
_showcaseDemoSnapshot = null;
app.mountedActorTarget = null;
_notifyShowcaseDemoCleared(_hadDemo);
app.activeSlotId = rec.id;
app.character = rec.character;
app.history = [];
if (typeof markCharacterAuditDirty === "function") markCharacterAuditDirty();
}
if (opts.notice !== undefined) {
notice = opts.notice;
} else if (activate) {
notice = "Saved character " + rec.name;
}
save();
if (opts.render !== false && typeof render === "function") render();
return rec;
}
function createCharacterSlotsBatch(characters, opts = {}) {
_ensureSlotsState();
if (!Array.isArray(characters) || !characters.length) return [];
if (app.activeSlotId) syncActiveSlot();
const prevSlotId = app.activeSlotId || null;
const prevChar = app.character ? structuredClone(app.character) : null;
const created = [];
for (const ch of characters) {
if (!ch || typeof ch !== "object") continue;
const rec = _makeSlotRecord(structuredClone(ch));
if (!rec) continue;
app.slots.push(rec);
created.push(rec);
}
if (!created.length) return [];
const activate = opts.activate !== false;
const activateIdx = Number.isInteger(opts.activateIndex) && opts.activateIndex >= 0 && opts.activateIndex < created.length
? opts.activateIndex
: 0;
if (activate) {
const _hadDemo = Boolean(_showcaseDemoSnapshot) || isShowcaseDemoMounted();
_showcaseDemoSnapshot = null;
app.mountedActorTarget = null;
_notifyShowcaseDemoCleared(_hadDemo);
app.activeSlotId = created[activateIdx].id;
app.character = created[activateIdx].character;
app.history = [];
if (typeof markCharacterAuditDirty === "function") markCharacterAuditDirty();
}
if (opts.recordUndo !== false) {
const undoLabel = opts.undoLabel || (created.length === 1
? ("Import statblock: " + created[0].name)
: ("Import " + created.length + " statblocks"));
app.history.push({
label: undoLabel,
slotUndo: {
createdSlotIds: created.map(r => r.id),
previousSlotId: prevSlotId,
previousCharacter: prevChar
}
});
if (app.history.length > historyLimit) app.history.shift();
}
const finalNotice = opts.notice !== undefined
? opts.notice
: (created.length === 1
? ("Saved character " + created[0].name)
: ("Imported " + created.length + " statblocks into saved slots"));
notice = finalNotice;
save();
if (opts.notice !== undefined) notice = finalNotice;
if (opts.render !== false && typeof render === "function") render();
return created;
}
function registerLibrarySlotsBatch(entries, opts = {}) {
_ensureSlotsState();
if (!Array.isArray(entries) || !entries.length) {
return { createdSlots: [], createdSlotIds: [], idMap: new Map() };
}
if (app.activeSlotId) syncActiveSlot();
const existingIds = new Set(app.slots.map(s => s && s.id).filter(Boolean));
const createdSlots = [];
const createdSlotIds = [];
const idMap = new Map();
for (const item of entries) {
if (!item || typeof item !== "object") continue;
const ch = (item.character && typeof item.character === "object") ? item.character : item;
if (!ch || typeof ch !== "object" || (!ch.profile && !ch.session)) continue;
const prefId = String(item.preferredId || "").trim();
const chosenId = (prefId && !existingIds.has(prefId)) ? prefId : "";
const rec = _makeSlotRecord(structuredClone(ch), {
...(chosenId ? { id: chosenId } : {}),
...(item.name ? { name: item.name } : {})
});
if (!rec) continue;
while (existingIds.has(rec.id)) {
rec.id = "slot-" + newID();
}
existingIds.add(rec.id);
app.slots.push(rec);
createdSlots.push(rec);
createdSlotIds.push(rec.id);
if (prefId) idMap.set(prefId, rec.id);
}
if (createdSlots.length > 0 && opts.persist !== false) {
save();
}
if (createdSlots.length > 0 && opts.render === true && typeof render === "function") {
render();
}
return { createdSlots, createdSlotIds, idMap };
}
function rollbackRegisteredLibrarySlots(slotIds, opts = {}) {
_ensureSlotsState();
const idSet = new Set(
(Array.isArray(slotIds) ? slotIds : [])
.map(id => String(id || "").trim())
.filter(Boolean)
);
if (!idSet.size) return { removedCount: 0, removedSlotIds: [] };
const removedSlotIds = [];
for (let i = app.slots.length - 1; i >= 0; i--) {
const s = app.slots[i];
if (s && idSet.has(s.id)) {
removedSlotIds.unshift(s.id);
app.slots.splice(i, 1);
}
}
if (removedSlotIds.length > 0 && app.activeSlotId && idSet.has(app.activeSlotId)) {
app.mountedActorTarget = null;
if (app.slots.length > 0) {
app.activeSlotId = app.slots[0].id;
app.character = app.slots[0].character;
} else {
app.activeSlotId = null;
app.character = null;
}
if (typeof markCharacterAuditDirty === "function") markCharacterAuditDirty();
}
if (removedSlotIds.length > 0 && opts.persist !== false) {
save();
}
if (removedSlotIds.length > 0 && opts.render === true && typeof render === "function") {
render();
}
return { removedCount: removedSlotIds.length, removedSlotIds };
}
function switchCharacterSlot(slotId) {
_ensureSlotsState();
syncActiveSlot();
const target = app.slots.find(s => s.id === slotId);
if (!target) return false;
if (!app.mountedActorTarget && app.activeSlotId === target.id && app.character === target.character) {
return true;
}
const _hadDemo = Boolean(_showcaseDemoSnapshot) || isShowcaseDemoMounted();
_showcaseDemoSnapshot = null;
app.mountedActorTarget = null;
_notifyShowcaseDemoCleared(_hadDemo);
app.activeSlotId = target.id;
app.character = target.character;
app.history = [];
if (typeof markCharacterAuditDirty === "function") markCharacterAuditDirty();
target.updatedAt = new Date().toISOString();
notice = "Switched to " + (target.name || _slotDisplayName(target.character));
save();
if (typeof render === "function") render();
return true;
}
function renameCharacterSlot(slotId, newName) {
_ensureSlotsState();
const trimmed = String(newName || "").trim();
if (!trimmed) return false;
const target = app.slots.find(s => s.id === slotId);
if (!target) return false;
target.name = trimmed;
if (target.character?.profile) target.character.profile.name = trimmed;
target.updatedAt = new Date().toISOString();
if (target.id === app.activeSlotId && app.character?.profile) {
app.character.profile.name = trimmed;
}
notice = "Renamed character to " + trimmed;
save();
if (typeof render === "function") render();
return true;
}
function duplicateCharacterSlot(slotId, opts = {}) {
_ensureSlotsState();
syncActiveSlot();
const source = app.slots.find(s => s.id === slotId);
if (!source) return null;
const clone = structuredClone(source.character);
const baseName = source.name || _slotDisplayName(clone);
const copyName = baseName + " (Copy)";
if (clone.profile) {
clone.profile.name = copyName;
clone.profile.id = newID();
}
const activate = opts.activate !== false;
return createCharacterSlot(clone, {
activate,
name: copyName,
notice: "Duplicated " + baseName,
render: opts.render
});
}
function _detachGmCombatantsForDeletedSlot(slotId, removedSlot) {
const targetSlotId = String(slotId || "").trim();
if (!targetSlotId) return { detachedCount: 0 };
if (typeof detachGmCombatantsForSlot === "function") {
return detachGmCombatantsForSlot(targetSlotId, removedSlot);
}
const env = _readColdGmEnv();
if (!env || !_isPlainSessionObj(env.parsed) || !Array.isArray(env.parsed.encounters)) {
return { detachedCount: 0 };
}
const ownerProfile = _isPlainSessionObj(removedSlot?.character?.profile) ? removedSlot.character.profile : null;
const ownerSession = _isPlainSessionObj(removedSlot?.character?.session) ? removedSlot.character.session : null;
const nowIso = new Date().toISOString();
let detachedCount = 0;
for (const enc of env.parsed.encounters) {
if (!_isPlainSessionObj(enc) || !Array.isArray(enc.combatants)) continue;
let encChanged = false;
for (const c of enc.combatants) {
if (!_isPlainSessionObj(c)) continue;
if ((c.kind === "linked-pc" || c.kind === "linked-companion") && c.slotId === targetSlotId && !c.detached) {
let detachedActor = _isPlainSessionObj(c.detachedActor) ? c.detachedActor : null;
if (!detachedActor) {
if (c.kind === "linked-pc" && (ownerProfile || ownerSession)) {
detachedActor = {
profile: ownerProfile ? _bCl(ownerProfile) : null,
session: ownerSession ? (applySharedSessionDefaults(_bCl(ownerSession)) || _bCl(ownerSession)) : null
};
} else if (c.kind === "linked-companion" && ownerSession) {
const comps = Array.isArray(ownerSession.companions) ? ownerSession.companions : [];
const comp = c.companionId ? (comps.find(x => x && x.id === c.companionId) || null) : null;
if (comp) {
const compClone = normalizeCompanionSession(_bCl(comp));
const compProfile = buildCompanionActorProfile(compClone, ownerProfile, ownerSession);
detachedActor = {
profile: compProfile ? _bCl(compProfile) : null,
session: compClone
};
}
}
}
c.detached = true;
if (detachedActor) c.detachedActor = detachedActor;
delete c.profile;
delete c.session;
delete c.portableActor;
detachedCount += 1;
encChanged = true;
} else if (c.kind === "statblock" && c.statblockId === targetSlotId && !c.customStatblock && _isPlainSessionObj(ownerProfile?.statblock)) {
c.customStatblock = _bCl(ownerProfile.statblock);
detachedCount += 1;
encChanged = true;
}
}
if (encChanged) enc.updatedAt = nowIso;
}
if (detachedCount > 0) {
env.parsed.savedAt = nowIso;
env.parsed.saveSeq = _normalizeSaveSeq(env.parsed.saveSeq) + 1;
env.parsed.historyByEncounter = {};
_writeColdGmEnv(env.parsed);
}
return { detachedCount };
}
function deleteCharacterSlot(slotId) {
_ensureSlotsState();
const idx = app.slots.findIndex(s => s.id === slotId);
if (idx < 0) return false;
const [removed] = app.slots.splice(idx, 1);
const removedName = removed.name || _slotDisplayName(removed.character);
_detachGmCombatantsForDeletedSlot(slotId, removed);
if (app.mountedActorTarget && app.mountedActorTarget.slotId === slotId) {
app.mountedActorTarget = null;
}
if (app.activeSlotId === slotId) {
const next = app.slots[idx] || app.slots[idx - 1] || app.slots[0] || null;
app.activeSlotId = next ? next.id : null;
app.character = next ? next.character : null;
app.history = [];
if (typeof markCharacterAuditDirty === "function") markCharacterAuditDirty();
}
notice = "Deleted " + removedName;
save();
if (typeof render === "function") render();
return true;
}
function closeActiveCharacter() {
_ensureSlotsState();
syncActiveSlot();
const _hadDemo = Boolean(_showcaseDemoSnapshot) || isShowcaseDemoMounted();
_showcaseDemoSnapshot = null;
app.mountedActorTarget = null;
_notifyShowcaseDemoCleared(_hadDemo);
app.activeSlotId = null;
app.character = null;
app.history = [];
if (typeof markCharacterAuditDirty === "function") markCharacterAuditDirty();
notice = "";
save();
if (typeof render === "function") render();
}
function transact(label, change) {
const preGmSnap = _capturePreTransactGmSnapshots(app.mountedActorTarget);
const previous = preGmSnap && app.character ? structuredClone(app.character) : app.character;
const nextChar = change(structuredClone(app.character));
const auditDirty = _didBuildOrInventoryChange(previous, nextChar);
app.character = nextChar;
const historyEntry = { label, character: previous };
app.history.push(historyEntry);
if (app.history.length > historyLimit) app.history.shift();
const concNote = app.character?.session?._lastConcentrationPrompt;
if (concNote) delete app.character.session._lastConcentrationPrompt;
if (app.character?.session?._lastConcentrationPromptSpec) delete app.character.session._lastConcentrationPromptSpec;
if (app.character?.session?._lastZeroHpTransitionSpec) delete app.character.session._lastZeroHpTransitionSpec;
notice = concNote ? (label + " · " + concNote) : label;
if (auditDirty) {
if (typeof markCharacterAuditDirty === "function") markCharacterAuditDirty();
} else if (typeof carryForwardCharacterAuditCache === "function") {
carryForwardCharacterAuditCache(previous, nextChar);
}
const renderScope = classifyRenderScope(previous, nextChar);
let needSlotSave = false;
if (app.mountedActorTarget) {
const mountedRes = _persistMountedActorTarget(app.mountedActorTarget, nextChar, previous);
if (mountedRes.persistSlots) needSlotSave = true;
} else {
syncActiveSlot();
}
const { gmStatblockUndo, gmEncounterUndo } = _finalizePostTransactGmUndo(preGmSnap);
if (gmStatblockUndo) historyEntry.gmStatblockUndo = gmStatblockUndo;
if (gmEncounterUndo) {
historyEntry.gmEncounterUndo = gmEncounterUndo;
if (gmEncounterUndo.actorSnapshots) needSlotSave = true;
}
if (needSlotSave) {
save();
} else if (!app.mountedActorTarget) {
scheduleSave();
}
if (typeof render === "function") render(renderScope);
}
function update(label, change, meta = null) {
if (typeof getActivePlaySurface === "function") {
const activeSurface = getActivePlaySurface();
if (activeSurface && typeof activeSurface.mutate === "function") {
return activeSurface.mutate(label, change, meta);
}
}
transact(label, character => {
const _prevEq = new Map((character.session?.equipped || []).filter(e => e && typeof e === "object").map(e => [e, { equipped: Boolean(e.equipped), equippedQty: e.equippedQty }]));
change(character.session, character.profile);
normalizeEquippedQuantities(character.session, _prevEq);
pruneStaleEffects(character.profile, character.session);
character.session.hp = Math.min(character.session.hp, hitPointMaximum(character.profile, character.session));
if (conditionState(character.session, character.profile).dead) {
endRage(character.session, { profile: character.profile, reason: "end" });
endConcentration(character.session, "", { reason: "concentrationBreak", profile: character.profile });
}
return character;
});
}
const _UNDO_ACRONYMS = { hp: "HP", ac: "AC", dc: "DC", xp: "XP", cr: "CR", gm: "GM", json: "JSON", sw5e: "SW5e", pc: "PC", pcs: "PCs", npc: "NPC", npcs: "NPCs" };
function formatUndoNotice(label, fallback = "change") {
const body = String(label || "").trim().replace(/^(?:gained|took(?:\s+(?:a|an))?)(?:\s+|$)/i, "").trim() || String(fallback || "").trim() || "change";
const isT = w => /^\(?[A-Z][a-z'’]/.test(w) && !_UNDO_ACRONYMS[w.toLowerCase().replace(/\W/g, "")];
return "Undid " + body.split("→").map((seg, si) => seg.replace(/\S[\s\S]*\S|\S/, core => {
const ws = core.split(/\s+/), nx = ws.findIndex((w, i) => i > 0 && !/^(?:of|the|to|and|for|in|on|by|with|from|at|a|an)$/i.test(w));
const k0 = si > 0 || (nx > 0 && isT(ws[0]) && !/^(?:cast|use|add|set|swap|clear|edit|import|export|update|remove|delete|spend|restore)(?:e?d)?$/i.test(ws[0]) && isT(ws[nx]));
return ws.map((w, i) => (i ? isT(w) : k0) ? w : w.toLowerCase().replace(/\b(hp|ac|dc|xp|cr|gm|json|sw5e|pcs|pc|npcs|npc)\b/g, a => _UNDO_ACRONYMS[a])).join(" ");
})).join("→");
}
function undo() {
const previous = app.history.pop();
if (!previous) return;
if (previous.slotUndo) {
_ensureSlotsState();
const { createdSlotId, createdSlotIds, previousSlotId, previousCharacter } = previous.slotUndo;
const idsToRemove = Array.isArray(createdSlotIds)
? createdSlotIds
: (createdSlotId ? [createdSlotId] : []);
for (const rid of idsToRemove) {
const idx = app.slots.findIndex(s => s.id === rid);
if (idx >= 0) app.slots.splice(idx, 1);
}
const prevSlot = previousSlotId ? app.slots.find(s => s.id === previousSlotId) : null;
app.activeSlotId = prevSlot ? prevSlot.id : null;
app.character = prevSlot ? prevSlot.character : (previousCharacter || null);
if (typeof markCharacterAuditDirty === "function") markCharacterAuditDirty();
notice = formatUndoNotice(previous.label);
save();
if (typeof render === "function") render();
return;
}
if (previous.globalAppearanceUndo) {
const snap = previous.globalAppearanceUndo;
app.globalAppearance = normalizeGlobalAppearance(snap.globalAppearance);
if (typeof snap.theme === "string") {
app.theme = normalizeBaseTheme(snap.theme, Boolean(snap.light));
app.light = app.theme === "light";
}
notice = formatUndoNotice(previous.label);
save();
if (typeof render === "function") render({ full: true });
return;
}
if (previous.globalRulesUndo) {
const snap = previous.globalRulesUndo;
app.globalRules = normalizeGlobalRules(snap.globalRules);
if (typeof markCharacterAuditDirty === "function") markCharacterAuditDirty();
notice = formatUndoNotice(previous.label);
save();
if (typeof render === "function") render({ full: true });
return;
}
if (previous.libraryUndo) {
_restoreFullLibraryUndoSnapshot(previous.libraryUndo, previous.label);
return;
}
const currentChar = app.character;
const restoredChar = previous.character;
const auditDirty = _didBuildOrInventoryChange(currentChar, restoredChar);
app.character = restoredChar;
if (typeof previous.previousTheme === "string") {
app.theme = normalizeBaseTheme(previous.previousTheme, Boolean(previous.previousLight));
app.light = app.theme === "light";
}
if (auditDirty) {
if (typeof markCharacterAuditDirty === "function") markCharacterAuditDirty();
} else if (typeof carryForwardCharacterAuditCache === "function") {
carryForwardCharacterAuditCache(currentChar, restoredChar);
}
const themeChanged = typeof previous.previousTheme === "string";
const renderScope = themeChanged ? { full: true } : classifyRenderScope(currentChar, restoredChar);
notice = formatUndoNotice(previous.label);
let needSlotSave = false;
if (previous.gmStatblockUndo || previous.gmEncounterUndo) {
const gmUndoRes = _restoreGmUndoOnFullSheetUndo(previous);
if (gmUndoRes.restoredSlots) needSlotSave = true;
if (!app.mountedActorTarget) {
syncActiveSlot();
} else if (!previous.gmStatblockUndo) {
const mountedRes = _persistMountedActorTarget(app.mountedActorTarget, restoredChar, currentChar);
if (mountedRes.persistSlots) needSlotSave = true;
}
} else if (app.mountedActorTarget) {
const mountedRes = _persistMountedActorTarget(app.mountedActorTarget, restoredChar, currentChar);
if (mountedRes.persistSlots) needSlotSave = true;
} else {
syncActiveSlot();
}
if (needSlotSave) {
save();
} else if (!app.mountedActorTarget) {
scheduleSave();
}
if (typeof render === "function") render(renderScope);
}
const _EXPORT_TRANSIENT_UI_RE = /^(?:binderOpen|binderTab|combatTab|_last(?:ConcentrationPrompt(?:Spec)?|TempHpEndedNotice|ZeroHp(?:Prompt|TransitionSpec))|.*(?:Drawer|Filter)(?:Open|State|Query|Tab|Mode)?)$/;
function _hasExportCasting(p, s) {
if (s?.highLevelCasting && Object.values(s.highLevelCasting).some(Boolean)) return true;
if (typeof castingStats === "function") { const c = castingStats(p, s); if ((c?.maxForceLevel || 0) > 0 || (c?.maxTechLevel || 0) > 0 || (c?.forceMax || 0) > 0 || (c?.techMax || 0) > 0) return true; }
if (typeof characterClasses === "function") { for (const e of characterClasses(p, s)) { const ct = e?.record?.casterType || "", at = e?.archetypeRecord?.casterType || e?.archetypeRecord?.casting?.type || ""; if (ct === "Force" || ct === "Tech" || at === "Force" || at === "Tech") return true; } }
return false;
}
function sanitizeCharacterForExport(ch) {
const c = _bCl(ch), s = c?.session;
if (!s || typeof s !== "object") return c;
normalizeEquippedQuantities(s);
for (const k of Object.keys(s)) if (_EXPORT_TRANSIENT_UI_RE.test(k)) delete s[k];
if ("highLevelCasting" in s && !_hasExportCasting(c.profile, s)) delete s.highLevelCasting;
if (Array.isArray(s.companions)) for (const cm of s.companions) if (cm?.highLevelCasting && !Object.values(cm.highLevelCasting).some(Boolean) && !cm.casting && !cm.forcePoints && !cm.techPoints) delete cm.highLevelCasting;
return c;
}
function exportStateJSON() {
if (!app.character) return "";
return JSON.stringify({ format: "sw5e-character-viewer-backup", schema: 1, exportedAt: new Date().toISOString(), character: sanitizeCharacterForExport(app.character) }, null, 2);
}
/* ---------- Pass 7.19a: Full-Library Backup Schema & Namespace Registry ---------- */
const FULL_LIBRARY_EXPORT_FORMAT = "sw5e-character-viewer-library";
const FULL_LIBRARY_EXPORT_SCHEMA = 1;
const GM_BACKUP_STORAGE_KEY = "sw5e-character-viewer:gm:v1";
const GM_BACKUP_WINDOW_NAME_PREFIX = "SW5E_GM_STATE_V1:";
const _RESERVED_BACKUP_NS = Object.freeze(new Set(["format","schema","appVersion","exportedAt","activeSlotId","slots","preferences","namespaces","statblocks"]));
const _appStateBackupNamespaces = new Map();
const _bCl = v => structuredClone(v);
const _bFn = f => typeof f === "function" ? f : null;
function registerAppStateBackupNamespace(key, d) {
const k = typeof key === "string" ? key.trim() : "";
if (!k || _RESERVED_BACKUP_NS.has(k) || !_isPlainSessionObj(d) || !_bFn(d.exportData) || !_bFn(d.importData)) return false;
_appStateBackupNamespaces.set(k, {
key: k, label: typeof d.label === "string" && d.label.trim() ? d.label.trim() : k, coldFallback: Boolean(d.coldFallback),
exportData: d.exportData, importData: d.importData, summarizeData: _bFn(d.summarizeData),
captureUndoSnapshot: _bFn(d.captureUndoSnapshot), restoreUndoSnapshot: _bFn(d.restoreUndoSnapshot)
});
return true;
}
function unregisterAppStateBackupNamespace(key) { return typeof key === "string" && key.trim() ? _appStateBackupNamespaces.delete(key.trim()) : false; }
function listAppStateBackupNamespaces() { return Array.from(_appStateBackupNamespaces.values(), d => ({ key: d.key, label: d.label, coldFallback: Boolean(d.coldFallback) })); }
function _isReadOnlyCatalogSlot(s) {
const p = s?.character?.profile;
return !_isPlainSessionObj(s) || s.readOnlyCatalog === true || s.isCatalogEntry === true || !_isPlainSessionObj(p) || !_isPlainSessionObj(s.character?.session) || p.readOnlyCatalog === true || p.isCatalogEntry === true || p.statblock?.readOnlyCatalog === true;
}
function _dedupeLibName(base, taken) {
const c = String(base || "Imported").trim() || "Imported";
if (!taken.has(c.toLowerCase())) return c;
if (!taken.has((c + " (Imported)").toLowerCase())) return c + " (Imported)";
let n = 2; while (taken.has((c + " (Imported " + n + ")").toLowerCase())) n++;
return c + " (Imported " + n + ")";
}
function _coldGmStores() { let ls = null, ss = null, w = null; try { if (typeof localStorage !== "undefined") ls = localStorage; } catch {} try { if (typeof sessionStorage !== "undefined") ss = sessionStorage; } catch {} try { if (typeof window !== "undefined") w = window; } catch {} return [ls, ss, w]; }
function _readColdGmEnv() {
const [ls, ss, w] = _coldGmStores();
const raws = [() => ls?.getItem(GM_BACKUP_STORAGE_KEY), () => ss?.getItem(GM_BACKUP_STORAGE_KEY), () => typeof w?.name === "string" && w.name.startsWith(GM_BACKUP_WINDOW_NAME_PREFIX) ? w.name.slice(GM_BACKUP_WINDOW_NAME_PREFIX.length) : null];
let best = null;
for (let tier = 0; tier < 3; tier++) {
try {
const r = raws[tier](); if (!r || typeof r !== "string") continue;
const p = JSON.parse(r); if (!_isPlainSessionObj(p) || p.schema !== 1 || !Array.isArray(p.encounters)) continue;
const maxMs = p.encounters.reduce((m, e) => Math.max(m, _parseTimestampMs(e?.updatedAt)), 0);
const c = { parsed: p, savedAtMs: _parseTimestampMs(p.savedAt) || maxMs, saveSeq: _normalizeSaveSeq(p.saveSeq), tier };
if (!best || compareStoredStateFreshness(c, best) > 0) best = c;
} catch {}
}
return best;
}
function _writeColdGmEnv(env) {
const [ls, ss, w] = _coldGmStores(), pl = JSON.stringify(env);
try { if (ls) { ls.setItem(GM_BACKUP_STORAGE_KEY, pl); try { if (ss && ss !== ls) ss.removeItem(GM_BACKUP_STORAGE_KEY); } catch {} try { if (typeof w?.name === "string" && w.name.startsWith(GM_BACKUP_WINDOW_NAME_PREFIX)) w.name = ""; } catch {} return true; } } catch {}
try { if (ss) { ss.setItem(GM_BACKUP_STORAGE_KEY, pl); return true; } } catch {}
try { if (w && (!w.name || String(w.name).startsWith(GM_BACKUP_WINDOW_NAME_PREFIX))) { w.name = GM_BACKUP_WINDOW_NAME_PREFIX + pl; return true; } } catch {}
return false;
}
function _hydrateColdGmCombatantForExport(c) {
if (!_isPlainSessionObj(c)) return c;
const kind = String(c.kind || "statblock").trim().toLowerCase();
if (kind === "linked-pc") {
const slot = (!c.detached && c.slotId) ? (app.slots.find(s => s && s.id === c.slotId) || null) : null;
const p = slot ? (slot.character?.profile || null) : (c.detachedActor?.profile || null);
const s = slot ? (slot.character?.session || null) : (c.detachedActor?.session || null);
c.portableActor = { kind: "linked-pc", profile: p ? _bCl(p) : null, session: s ? _bCl(s) : null, detached: !slot || Boolean(c.detached) };
if (p) c.profile = _bCl(p);
if (s) c.session = _bCl(s);
} else if (kind === "linked-companion") {
const slot = (!c.detached && c.slotId) ? (app.slots.find(s => s && s.id === c.slotId) || null) : null;
const comps = Array.isArray(slot?.character?.session?.companions) ? slot.character.session.companions : [];
const comp = (slot && c.companionId) ? (comps.find(x => x && x.id === c.companionId) || null) : null;
const s = comp ? normalizeCompanionSession(_bCl(comp)) : (c.detachedActor?.session ? _bCl(c.detachedActor.session) : null);
const p = comp
? (buildCompanionActorProfile(s, slot.character.profile, slot.character.session))
: (c.detachedActor?.profile ? _bCl(c.detachedActor.profile) : null);
c.portableActor = { kind: "linked-companion", profile: p ? _bCl(p) : null, session: s ? _bCl(s) : null, detached: !comp || Boolean(c.detached) };
if (p) c.profile = _bCl(p);
if (s) c.session = _bCl(s);
} else if (kind === "placeholder") {
c.portableActor = { kind: "placeholder", placeholderStats: _isPlainSessionObj(c.placeholderStats) ? _bCl(c.placeholderStats) : null, session: _isPlainSessionObj(c.session) ? _bCl(c.session) : null };
} else {
let sbProfile = _isPlainSessionObj(c.profile) ? c.profile : null;
if (c.statblockId) {
const sbSlot = app.slots.find(s => s && s.id === c.statblockId && _isPlainSessionObj(s.character?.profile?.statblock)) || null;
if (sbSlot) {
if (!c.customStatblock) c.customStatblock = _bCl(sbSlot.character.profile.statblock);
if (!sbProfile) sbProfile = sbSlot.character.profile;
}
}
c.portableActor = { kind: "statblock", profile: sbProfile ? _bCl(sbProfile) : null, session: _isPlainSessionObj(c.session) ? _bCl(c.session) : null };
}
return c;
}
function _remapColdSlots(enc, map) {
if (!_isPlainSessionObj(enc) || !Array.isArray(enc.combatants)) return enc;
for (const c of enc.combatants) {
if (!_isPlainSessionObj(c)) continue;
if (map?.size) {
if (typeof c.slotId === "string" && map.has(c.slotId)) c.slotId = map.get(c.slotId);
if (c.kind === "statblock" && typeof c.statblockId === "string" && map.has(c.statblockId)) c.statblockId = map.get(c.statblockId);
}
const kind = String(c.kind || "statblock").trim().toLowerCase();
const pa = _isPlainSessionObj(c.portableActor) ? c.portableActor : null;
const da = _isPlainSessionObj(c.detachedActor) ? c.detachedActor : null;
if (kind === "linked-pc") {
const slot = c.slotId ? (app.slots.find(s => s && s.id === c.slotId && _isPlainSessionObj(s.character) && !s.character.profile?.isStatblock) || null) : null;
if (slot && !c.detached) {
delete c.portableActor; delete c.profile; delete c.session; delete c.detached; delete c.detachedActor;
} else {
const fbP = _isPlainSessionObj(pa?.profile) ? pa.profile : (_isPlainSessionObj(da?.profile) ? da.profile : (_isPlainSessionObj(c.profile) ? c.profile : null));
const fbS = _isPlainSessionObj(pa?.session) ? pa.session : (_isPlainSessionObj(da?.session) ? da.session : (_isPlainSessionObj(c.session) ? c.session : null));
c.detached = true;
if (fbP || fbS) c.detachedActor = { profile: fbP ? _bCl(fbP) : null, session: fbS ? (applySharedSessionDefaults(_bCl(fbS)) || _bCl(fbS)) : null };
delete c.portableActor; delete c.profile; delete c.session;
}
} else if (kind === "linked-companion") {
const slot = c.slotId ? (app.slots.find(s => s && s.id === c.slotId && _isPlainSessionObj(s.character)) || null) : null;
const comps = Array.isArray(slot?.character?.session?.companions) ? slot.character.session.companions : [];
const comp = c.companionId ? (comps.find(x => x && x.id === c.companionId) || null) : null;
if (comp && !c.detached) {
delete c.portableActor; delete c.profile; delete c.session; delete c.detached; delete c.detachedActor;
} else {
const fbP = _isPlainSessionObj(pa?.profile) ? pa.profile : (_isPlainSessionObj(da?.profile) ? da.profile : (_isPlainSessionObj(c.profile) ? c.profile : null));
const fbS = _isPlainSessionObj(pa?.session) ? pa.session : (_isPlainSessionObj(da?.session) ? da.session : (_isPlainSessionObj(c.session) ? c.session : null));
c.detached = true;
if (fbP || fbS) {
const dS = fbS ? normalizeCompanionSession(_bCl(fbS)) : null;
const dP = fbP ? _bCl(fbP) : (dS ? buildCompanionActorProfile(dS, null, null) : null);
c.detachedActor = { profile: dP, session: dS };
}
delete c.portableActor; delete c.profile; delete c.session;
}
} else if (kind === "placeholder") {
if (pa) {
if (!_isPlainSessionObj(c.placeholderStats) && _isPlainSessionObj(pa.placeholderStats)) c.placeholderStats = _bCl(pa.placeholderStats);
if (!_isPlainSessionObj(c.session) && _isPlainSessionObj(pa.session)) c.session = _bCl(pa.session);
}
delete c.portableActor;
} else {
if (pa) {
if (!_isPlainSessionObj(c.session) && _isPlainSessionObj(pa.session)) c.session = _bCl(pa.session);
if (!c.customStatblock && _isPlainSessionObj(pa.profile?.statblock)) c.customStatblock = _bCl(pa.profile.statblock);
}
delete c.portableActor;
}
}
return enc;
}
registerAppStateBackupNamespace("gmEncounters", {
label: "GM Encounters", coldFallback: true,
exportData() {
const b = _readColdGmEnv(); if (!b) return { schema: 1, activeEncounterId: null, encounters: [] };
const encs = _bCl(b.parsed.encounters.filter(_isPlainSessionObj));
for (const e of encs) if (Array.isArray(e.combatants)) e.combatants = e.combatants.map(_hydrateColdGmCombatantForExport);
return {
schema: 1,
...(b.parsed.surpriseRuleMode ? { surpriseRuleMode: b.parsed.surpriseRuleMode } : {}),
activeEncounterId: encs.some(e => e.id === b.parsed.activeEncounterId) ? b.parsed.activeEncounterId : (encs[0]?.id || null),
encounters: encs
};
},
importData(data, opts = {}) {
const rep = String(opts.mode || "merge").toLowerCase() === "replace", map = opts.slotIdMap instanceof Map ? opts.slotIdMap : null;
const inc = Array.isArray(data?.encounters) ? _bCl(data.encounters.filter(_isPlainSessionObj)) : [];
const prev = _readColdGmEnv(), seq = (prev ? _normalizeSaveSeq(prev.saveSeq) : 0) + 1, now = new Date().toISOString();
const surpriseRuleMode = data?.surpriseRuleMode || prev?.parsed?.surpriseRuleMode || undefined;
if (rep) {
const seen = new Set(), next = inc.map(e => { if (!e.id || typeof e.id !== "string" || seen.has(e.id)) e.id = "enc-" + newID(); seen.add(e.id); return _remapColdSlots(e, map); });
_writeColdGmEnv({ schema: 1, ...(surpriseRuleMode ? { surpriseRuleMode } : {}), savedAt: now, saveSeq: seq, activeEncounterId: seen.has(data?.activeEncounterId) ? data.activeEncounterId : (next[0]?.id || null), encounters: next, historyByEncounter: {} });
return { importedCount: next.length, totalCount: next.length };
}
const base = prev ? _bCl(prev.parsed.encounters.filter(_isPlainSessionObj)) : [];
const ids = new Set(base.map(e => String(e.id || ""))), names = new Set(base.map(e => String(e.name || "").trim().toLowerCase()));
let cnt = 0;
for (const e of inc) {
if (!e.id || typeof e.id !== "string" || ids.has(e.id)) e.id = "enc-" + newID();
ids.add(e.id); e.name = _dedupeLibName(e.name || "Imported Encounter", names); names.add(e.name.toLowerCase());
base.push(_remapColdSlots(e, map)); cnt++;
}
if (cnt > 0 || prev) _writeColdGmEnv({ schema: 1, ...(surpriseRuleMode ? { surpriseRuleMode } : {}), savedAt: now, saveSeq: seq, activeEncounterId: ids.has(prev?.parsed?.activeEncounterId) ? prev.parsed.activeEncounterId : (base[0]?.id || null), encounters: base, historyByEncounter: {} });
return { importedCount: cnt, totalCount: base.length };
},
summarizeData(data) {
const encs = Array.isArray(data?.encounters) ? data.encounters.filter(_isPlainSessionObj) : [];
let combatantCount = 0, squadCount = 0, waveCount = 0;
for (const e of encs) { combatantCount += e.combatants?.length || 0; squadCount += e.squads?.length || 0; waveCount += e.waves?.length || 0; }
return { encounterCount: encs.length, combatantCount, squadCount, waveCount };
},
captureUndoSnapshot() { const b = _readColdGmEnv(); return b ? _bCl(b.parsed) : null; },
restoreUndoSnapshot(snap) {
if (!snap) {
const [ls, ss, w] = _coldGmStores();
try { ls?.removeItem(GM_BACKUP_STORAGE_KEY); } catch {}
try { ss?.removeItem(GM_BACKUP_STORAGE_KEY); } catch {}
try { if (typeof w?.name === "string" && w.name.startsWith(GM_BACKUP_WINDOW_NAME_PREFIX)) w.name = ""; } catch {}
return;
}
const cur = _readColdGmEnv(), r = _bCl(snap);
r.savedAt = new Date().toISOString(); r.saveSeq = Math.max(_normalizeSaveSeq(r.saveSeq), _normalizeSaveSeq(cur?.saveSeq)) + 1;
_writeColdGmEnv(r);
}
});
registerAppStateBackupNamespace("globalRules", {
label: "House Rules",
exportData() {
return normalizeGlobalRules(app.globalRules);
},
importData(data, opts = {}) {
if (!_isPlainSessionObj(data)) return { updated: false };
const rep = String(opts.mode || "merge").toLowerCase() === "replace";
app.globalRules = rep
? normalizeGlobalRules(data)
: normalizeGlobalRules({ ...getGlobalRules(), ...data });
return { updated: true, ignorePrerequisites: app.globalRules.ignorePrerequisites, ignoreHandLimits: app.globalRules.ignoreHandLimits };
},
summarizeData(data) {
const gr = normalizeGlobalRules(data);
return { ignorePrerequisites: gr.ignorePrerequisites, ignoreHandLimits: gr.ignoreHandLimits };
},
captureUndoSnapshot() {
return normalizeGlobalRules(app.globalRules);
},
restoreUndoSnapshot(snap) {
app.globalRules = normalizeGlobalRules(snap);
}
});
const _readDisplayPrefs = () => ({
hideExhaustedResourceActions: getHideExhaustedResourceActions(),
hideUnavailableConditionalActions: getHideUnavailableConditionalActions(),
showRoutedRidersInFreeAction: getShowRoutedRidersInFreeAction(),
showRoutedModalReactions: getShowRoutedModalReactions(),
showRoutedModalBonusActions: getShowRoutedModalBonusActions(),
showMovementOnlyGrants: getShowMovementOnlyGrants(),
hideConsumableActions: getHideConsumableActions(),
hideSituationalPills: getHideSituationalPills(),
reduceAnimations: getReduceAnimations()
});
registerAppStateBackupNamespace("displayPreferences", {
 label: "Display Preferences",
 exportData: _readDisplayPrefs,
 importData(data) {
 if (!_isPlainSessionObj(data)) return { updated: false };
 const has = key => Object.prototype.hasOwnProperty.call(data, key);
 const fields = [
 ["hideExhaustedResourceActions", normalizeHideExhaustedResourceActions],
 ["hideUnavailableConditionalActions", normalizeHideUnavailableConditionalActions],
 ["showRoutedRidersInFreeAction", normalizeShowRoutedRidersInFreeAction],
 ["showRoutedModalReactions", normalizeShowRoutedModalReactions],
 ["showRoutedModalBonusActions", normalizeShowRoutedModalBonusActions],
 ["showMovementOnlyGrants", normalizeShowMovementOnlyGrants],
 ["hideConsumableActions", normalizeHideConsumableActions],
 ["hideSituationalPills", normalizeHideSituationalPills]
 ];
 let updated = has("reduceAnimations");
 for (const [key, normalize] of fields) {
 if (has(key)) {
 app[key] = normalize(data[key]);
 updated = true;
 }
 }
 if (!updated) return { updated: false };
 if (has("reduceAnimations")) {
 app.globalAppearance = normalizeGlobalAppearance({
 ...getGlobalAppearance(),
 reduceAnimations: normalizeReduceAnimations(data.reduceAnimations)
 });
 }
 return { updated: true, ..._readDisplayPrefs() };
 },
 summarizeData: data => ({
 hideExhaustedResourceActions: normalizeHideExhaustedResourceActions(data?.hideExhaustedResourceActions),
 hideUnavailableConditionalActions: normalizeHideUnavailableConditionalActions(data?.hideUnavailableConditionalActions),
 showRoutedRidersInFreeAction: normalizeShowRoutedRidersInFreeAction(data?.showRoutedRidersInFreeAction),
 showRoutedModalReactions: normalizeShowRoutedModalReactions(data?.showRoutedModalReactions),
 showRoutedModalBonusActions: normalizeShowRoutedModalBonusActions(data?.showRoutedModalBonusActions),
 showMovementOnlyGrants: normalizeShowMovementOnlyGrants(data?.showMovementOnlyGrants),
 hideConsumableActions: normalizeHideConsumableActions(data?.hideConsumableActions),
 hideSituationalPills: normalizeHideSituationalPills(data?.hideSituationalPills),
 reduceAnimations: normalizeReduceAnimations(data?.reduceAnimations)
 }),
 captureUndoSnapshot: _readDisplayPrefs,
 restoreUndoSnapshot(snap) {
 const has = key => Boolean(snap && Object.prototype.hasOwnProperty.call(snap, key));
 app.hideExhaustedResourceActions = normalizeHideExhaustedResourceActions(snap?.hideExhaustedResourceActions);
 const optionalFields = [
 ["hideUnavailableConditionalActions", normalizeHideUnavailableConditionalActions],
 ["showRoutedRidersInFreeAction", normalizeShowRoutedRidersInFreeAction],
 ["showRoutedModalReactions", normalizeShowRoutedModalReactions],
 ["showRoutedModalBonusActions", normalizeShowRoutedModalBonusActions],
 ["showMovementOnlyGrants", normalizeShowMovementOnlyGrants],
 ["hideConsumableActions", normalizeHideConsumableActions],
 ["hideSituationalPills", normalizeHideSituationalPills]
 ];
 for (const [key, normalize] of optionalFields) {
 if (has(key)) app[key] = normalize(snap[key]);
 }
 if (has("reduceAnimations")) {
 app.globalAppearance = normalizeGlobalAppearance({
 ...getGlobalAppearance(),
 reduceAnimations: normalizeReduceAnimations(snap.reduceAnimations)
 });
 }
 }
});
function buildFullLibraryExportFilename(date = null) {
const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
return "sw5e-library-backup-" + d.toISOString().slice(0, 10) + ".json";
}
function exportFullLibraryObject(opts = {}) {
_ensureSlotsState(); syncActiveSlot();
const slots = app.slots.filter(s => !_isReadOnlyCatalogSlot(s)).map(s => ({ id: String(s.id), name: String(s.name || _slotDisplayName(s.character)), updatedAt: String(s.updatedAt || ""), character: sanitizeCharacterForExport(s.character) }));
const namespaces = {};
for (const [k, d] of _appStateBackupNamespaces) { try { const v = d.exportData(opts); if (v !== undefined) namespaces[k] = _bCl(v); } catch {} }
return { format: FULL_LIBRARY_EXPORT_FORMAT, schema: FULL_LIBRARY_EXPORT_SCHEMA, appVersion: typeof SW5E_APP_VERSION === "string" ? SW5E_APP_VERSION : "", exportedAt: new Date().toISOString(), activeSlotId: slots.some(s => s.id === app.activeSlotId) ? app.activeSlotId : null, slots, preferences: _normalizePrefsSnap(app), namespaces };
}
function exportFullLibraryJSON(opts = {}) { return JSON.stringify(exportFullLibraryObject(opts), null, opts.pretty === false ? 0 : 2); }
function parseFullLibraryBackupImport(raw) {
if (raw == null || raw === "") return { ok: false, error: "Provide an SW5e Full Library backup JSON file or paste JSON." };
let p = raw;
if (typeof raw === "string") { const t = raw.trim(); if (!t) return { ok: false, error: "Provide an SW5e Full Library backup JSON file or paste JSON." }; try { p = JSON.parse(t); } catch { return { ok: false, error: "Invalid JSON syntax." }; } }
if (!_isPlainSessionObj(p)) return { ok: false, error: "Full Library backup must be a JSON object." };
if (p.format === "sw5e-character-viewer-encounter") return { ok: false, error: "This is a single GM Encounter export, not a Full Library backup." };
if (p.format === "sw5e-character-viewer-backup" || p.format === "sw5e-character-viewer" || (_isPlainSessionObj(p.character?.profile) && _isPlainSessionObj(p.character?.session))) return { ok: false, error: "This is a single-character backup, not a Full Library backup." };
if (typeof p.builderVersion === "string" && Array.isArray(p.classes)) return { ok: false, error: "This is an SW5e website export, not a Full Library backup." };
if (p.format !== FULL_LIBRARY_EXPORT_FORMAT) return { ok: false, error: "Unrecognized format. Expected an SW5e Full Library backup." };
const sc = Number(p.schema);
if (!Number.isInteger(sc) || sc < 1 || sc > FULL_LIBRARY_EXPORT_SCHEMA) return { ok: false, error: "Unsupported or missing schema version." };
if (!Array.isArray(p.slots)) return { ok: false, error: "Missing slots array." };
const slots = [], seen = new Set();
let pcCount = 0, companionCount = 0, customStatblockCount = 0, excludedCatalogCount = 0;
for (const rs of p.slots) {
if (!_isPlainSessionObj(rs)) continue;
if (_isReadOnlyCatalogSlot(rs)) { excludedCatalogCount++; continue; }
const rid = typeof rs.id === "string" && rs.id.trim() ? rs.id.trim() : "";
const rec = _makeSlotRecord(_bCl(rs.character), { id: rid && !seen.has(rid) ? rid : ("slot-" + newID()), name: rs.name, updatedAt: rs.updatedAt });
if (!rec) continue;
seen.add(rec.id); slots.push(rec);
if (rec.character?.profile?.isStatblock) customStatblockCount++;
else { pcCount++; companionCount += rec.character?.session?.companions?.length || 0; }
}
const hasPreferences = _isPlainSessionObj(p.preferences), preferences = _normalizePrefsSnap(p.preferences);
const namespaces = {}, nsSum = {};
if (_isPlainSessionObj(p.namespaces)) {
for (const [k, v] of Object.entries(p.namespaces)) {
const ck = String(k || "").trim(); if (!ck || _RESERVED_BACKUP_NS.has(ck) || v === undefined) continue;
namespaces[ck] = _bCl(v);
const d = _appStateBackupNamespaces.get(ck);
nsSum[ck] = { key: ck, label: d ? d.label : ck, registered: Boolean(d), ...(d?.summarizeData?.(v) || {}) };
}
}
const encounterCount = Number.isFinite(Number(nsSum.gmEncounters?.encounterCount)) ? Number(nsSum.gmEncounters.encounterCount) : (namespaces.gmEncounters?.encounters?.length || 0);
return {
ok: true, payload: p, activeSlotId: seen.has(p.activeSlotId) ? p.activeSlotId : null, slots, preferences, hasPreferences, namespaces,
summary: { slotCount: slots.length, pcCount, companionCount, customStatblockCount, excludedCatalogCount, hasPreferences, preferenceTheme: preferences.theme, preferenceFaction: preferences.globalAppearance.faction, encounterCount, namespaceKeys: Object.keys(namespaces), namespaces: nsSum, appVersion: String(p.appVersion || "").trim(), exportedAt: String(p.exportedAt || "").trim() }
};
}
function _restoreFullLibraryUndoSnapshot(snap, label = "Import full library") {
if (!_isPlainSessionObj(snap)) return;
_ensureSlotsState();
app.slots = Array.isArray(snap.previousSlots) ? _bCl(snap.previousSlots) : [];
app.activeSlotId = app.slots.some(s => s.id === snap.previousActiveSlotId) ? snap.previousActiveSlotId : null;
app.character = app.activeSlotId ? app.slots.find(s => s.id === app.activeSlotId).character : (snap.previousCharacter ? _bCl(snap.previousCharacter) : null);
if (_isPlainSessionObj(snap.previousPreferences)) Object.assign(app, _normalizePrefsSnap(snap.previousPreferences));
for (const item of (snap.previousNamespaces || [])) {
const d = _appStateBackupNamespaces.get(item?.key); if (!d) continue;
try { d.restoreUndoSnapshot ? d.restoreUndoSnapshot(_bCl(item.snapshot)) : d.importData(_bCl(item.snapshot), { mode: "replace", fromUndo: true }); } catch {}
}
if (typeof markCharacterAuditDirty === "function") markCharacterAuditDirty();
notice = formatUndoNotice(label, "full library import");
save();
if (typeof render === "function") render({ full: true });
else if (typeof applyThemeAttributes === "function") applyThemeAttributes();
}
function importFullLibraryJSON(raw, opts = {}) {
_ensureSlotsState(); if (app.activeSlotId) syncActiveSlot();
const parsed = parseFullLibraryBackupImport(raw); if (!parsed.ok) return parsed;
const mode = String(opts.mode || "merge").toLowerCase() === "replace" ? "replace" : "merge";
const applyPrefs = opts.importPreferences !== undefined ? Boolean(opts.importPreferences) : mode === "replace";
const previousSlots = _bCl(app.slots), previousActiveSlotId = app.activeSlotId || null;
const previousCharacter = app.character ? _bCl(app.character) : null, previousPreferences = _normalizePrefsSnap(app);
const previousNamespaces = [];
for (const k of (mode === "replace" ? [..._appStateBackupNamespaces.keys()] : Object.keys(parsed.namespaces).filter(x => _appStateBackupNamespaces.has(x)))) {
const d = _appStateBackupNamespaces.get(k);
try { previousNamespaces.push({ key: k, snapshot: _bCl(d.captureUndoSnapshot ? d.captureUndoSnapshot() : d.exportData()) }); } catch {}
}
const slotIdMap = new Map();
let importedSlotCount = 0;
if (mode === "replace") {
const next = _bCl(parsed.slots); app.slots = next;
for (const s of next) slotIdMap.set(s.id, s.id);
app.activeSlotId = next.some(s => s.id === parsed.activeSlotId) ? parsed.activeSlotId : (next[0]?.id || null);
app.character = app.activeSlotId ? next.find(s => s.id === app.activeSlotId).character : null;
importedSlotCount = next.length;
} else {
const ids = new Set(app.slots.map(s => String(s.id))), pids = new Set(app.slots.map(s => String(s.character?.profile?.id || "")).filter(Boolean));
const names = new Set(app.slots.map(s => String(s.name || _slotDisplayName(s.character)).trim().toLowerCase()));
for (const src of parsed.slots) {
const c = _bCl(src), oid = String(c.id);
if (!c.id || ids.has(oid)) c.id = "slot-" + newID();
ids.add(c.id); slotIdMap.set(oid, c.id);
const pid = String(c.character?.profile?.id || "");
if (pid && pids.has(pid)) c.character.profile.id = newID();
if (c.character?.profile?.id) pids.add(String(c.character.profile.id));
c.name = _dedupeLibName(c.name || _slotDisplayName(c.character), names);
if (c.character?.profile) c.character.profile.name = c.name;
names.add(c.name.toLowerCase()); app.slots.push(c); importedSlotCount++;
}
}
if (applyPrefs && parsed.hasPreferences) Object.assign(app, _normalizePrefsSnap(parsed.preferences));
const appliedNamespaces = [], skippedNamespaces = [];
if (mode === "replace") {
for (const [k, d] of _appStateBackupNamespaces) {
const v = Object.prototype.hasOwnProperty.call(parsed.namespaces, k) ? _bCl(parsed.namespaces[k]) : null;
try { d.importData(v, { mode: "replace", slotIdMap }); appliedNamespaces.push(k); } catch {}
}
for (const k of Object.keys(parsed.namespaces)) if (!_appStateBackupNamespaces.has(k)) skippedNamespaces.push(k);
} else {
for (const [k, v] of Object.entries(parsed.namespaces)) {
const d = _appStateBackupNamespaces.get(k); if (!d) { skippedNamespaces.push(k); continue; }
try { d.importData(_bCl(v), { mode: "merge", slotIdMap }); appliedNamespaces.push(k); } catch {}
}
}
if (opts.recordUndo !== false) {
if (!Array.isArray(app.history)) app.history = [];
app.history.push({ label: opts.label || (mode === "replace" ? "Replace full library" : "Merge full library"), libraryUndo: { mode, previousSlots, previousActiveSlotId, previousCharacter, previousPreferences, previousNamespaces } });
if (app.history.length > historyLimit) app.history.shift();
}
if (typeof markCharacterAuditDirty === "function") markCharacterAuditDirty();
const msg = opts.notice !== undefined ? String(opts.notice) : ((mode === "replace" ? "Replaced library (" : "Merged ") + importedSlotCount + " slot" + (importedSlotCount === 1 ? "" : "s") + (mode === "replace" ? ")" : " into library"));
notice = msg; save(); if (opts.notice !== undefined) notice = msg;
if (opts.render !== false && typeof render === "function") render({ full: true });
else if (typeof applyThemeAttributes === "function") applyThemeAttributes();
return { ok: true, mode, importedSlotCount, totalSlotCount: app.slots.length, appliedPreferences: Boolean(applyPrefs && parsed.hasPreferences), appliedNamespaces, skippedNamespaces, slotIdMap: Object.fromEntries(slotIdMap), summary: parsed.summary };
}
