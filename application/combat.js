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
 const cEffAtk = prof && typeof resolveCombatEffects === "function" ? resolveCombatEffects(prof, session) : null;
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
   if (!prof || typeof carryingStats !== "function" || !["Strength", "Dexterity", "Constitution"].includes(stats.ability || "Strength")) return "";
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
 if (!session || typeof clearDurationBoundTempHpIfMatching !== "function") return;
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
 if (hadRage && prof && typeof collectCharacterEffects === "function" && typeof applyEffectOnEndTriggers === "function") {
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
 if (!session || !session.elementOverrides || typeof hasElementRestrictionBypass !== "function") return false;
 const cands = [];
 if (kind) cands.push({ kind, key: name, fallbackName: fallbackName || name });
 cands.push({ kind: "action", key: name, fallbackName: fallbackName || name });
 cands.push({ kind: "element", key: name, fallbackName: fallbackName || name });
 if (fallbackName && fallbackName !== name) {
  if (kind) cands.push({ kind, key: fallbackName, fallbackName });
  cands.push({ kind: "action", key: fallbackName, fallbackName });
  cands.push({ kind: "element", key: fallbackName, fallbackName });
 }
 if (typeof actionHasRestrictionBypass === "function") {
  return actionHasRestrictionBypass(session, cands, restrictionType);
 }
 return cands.some(c => hasElementRestrictionBypass(session, c.kind, c.key, c.fallbackName, restrictionType));
}

function _makeBypassIndicatorPill() {
 if (typeof document === "undefined") return null;
 const pill = document.createElement("span");
 pill.className = "actionCostPill is-adjusted";
 pill.textContent = "Override *";
 pill.dataset.actionBypassPill = "true";
 return pill;
}

function startRage(frenzied) {
 const {profile,session}=_ca()||{};if(!profile)return;
 const effRageMax = typeof effectiveRageStats === "function" ? effectiveRageStats(profile, session).rageMax : (profile.rageMax || 0);
 const unlimitedRage = effRageMax >= 99;
 const allowsHeavyRage = Boolean(typeof resolveDefenseEffects === "function" && resolveDefenseEffects(profile, session).combatTraits.some(ct => ct.kind === "rageInHeavyArmor"));
 const rageBypassState = _combatActionBypass(session, "classFeature", "Rage", "Rage", "state") || (frenzied && _combatActionBypass(session, "archetypeFeature", "Frenzy", "Frenzy", "state"));
 const rageBypassRes = _combatActionBypass(session, "classFeature", "Rage", "Rage", "resources") || (frenzied && _combatActionBypass(session, "archetypeFeature", "Frenzy", "Frenzy", "resources"));
 if (session.rage || (!rageBypassRes && !unlimitedRage && (session.spent.rage || 0) >= effRageMax) || (!rageBypassState && !canAct(session, profile)) || (!rageBypassState && armorStats(profile, session).heavy && !allowsHeavyRage)) return;
 update(frenzied ? "Entered Frenzy" : "Entered Rage", next => {
  if (!unlimitedRage) next.spent.rage = Math.min(effRageMax, (next.spent.rage || 0) + 1);
  if (typeof endConcentration === "function") endConcentration(next, "", { reason: "concentrationBreak", profile });
  next.rage = {frenzy: frenzied, exhaustionDue: frenzied && (next.spent.frenzy || 0) > 0};
  if (frenzied) next.spent.frenzy = (next.spent.frenzy || 0) + 1;
 });
 if (typeof runCrossFeatureTriggers === "function") runCrossFeatureTriggers("Rage", null);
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
function toggleNamedEffect(effectName, noteText = "", extra = {}) {
 const _act = _ca(); if (!_act) return;
 const active = (_act.session.effects || []).some(e => normalizeName(e.name) === normalizeName(effectName));
 update((active ? "Ended " : "Activated ") + effectName, next => {
  if (active) {
   next.effects = next.effects.filter(e => normalizeName(e.name) !== normalizeName(effectName));
   _clearRemovedDurationBoundTempHp(next, effectName);
  } else {
   next.effects.push(conditionEntry(effectName, 1, false, {id: newID(), note: noteText, persistent: false, ...extra}));
  }
 });
}
function actionUpgradeNotes(profile, session, targetNames) {
 if (typeof resolveResourceEffects !== "function") return [];
 const want = new Set((targetNames || []).map(normalizeName));
 return (resolveResourceEffects(profile, session).actionUpgrades || [])
  .filter(u => want.has(normalizeName(u.targetAction)) && u.summary)
  .map(u => typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(u.summary, profile, session) : u.summary);
}
function openDeflectionDialog(trigger) {
 const {profile,session}=_ca()||{};if(!profile)return;
 const casting = castingStats(profile, session);
 const step = classLevelStep(profile);
 const kcLvl = typeof multiclassScaledLevel === "function" ? multiclassScaledLevel(profile, session, "Sentinel", "Kinetic Combat") : (profile.level || 1);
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
 const kcLvl = typeof multiclassScaledLevel === "function" ? multiclassScaledLevel(profile, session, "Sentinel", "Kinetic Combat") : (profile.level || 1);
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
 const {profile,session}=_ca()||{};if(!profile)return;
 const swLvl = typeof multiclassScaledLevel === "function" ? multiclassScaledLevel(profile, session, "Fighter", "Second Wind") : (profile.level || 1);
 const {dialog, form, body, note, confirm} = createModalFrame("Second Wind", trigger);
 confirm.textContent = "Heal & spend use";
 note("Bonus action (once per short rest): roll 1d10 and add your fighter level (+" + swLvl + ") to regain hit points.");
 const maxHPNow = hitPointMaximum(profile, session);
 const curHPNow = session.hp;
 const dieField = createDieRollField(body, {
  diceCount: 1,
  dieSides: 10,
  modifier: swLvl,
  modifierLabel: "Level",
  unit: "HP",
  label: "Second Wind die (1d10)",
  impactPreview: (raw, total) => total ? ("HP " + curHPNow + " → " + Math.min(maxHPNow, curHPNow + total) + " / " + maxHPNow) : ("Current HP " + curHPNow + " / " + maxHPNow),
  onChange: (raw, total) => { confirm.textContent = total ? ("Heal +" + total + " HP") : "Heal & spend use"; }
 });
 form.addEventListener("submit", event => {
  event.preventDefault();
  const amount = dieField.getTotal();
  if (!Number.isFinite(amount)) return;
  dialog.close();
  update("Second Wind · +" + amount + " HP", (next, prof) => {
   next.spent.secondWind = (next.spent.secondWind || 0) + 1;
   recoverHP(next, amount, hitPointMaximum(prof, next));
  });
 });
 dialog.showModal();
 dieField.input.focus();
}
function openSpendHitDieDialog(title, timingLabel, trigger) {
 const {profile,session}=_ca()||{};if(!profile)return;
 const hdLeft = session.hitDice || 0;
 if (hdLeft <= 0) return;
 const dieSize = profile.hitDie || 8;
 const conMod = modifier(effectiveScores(profile, session).Constitution);
 const minFloor = typeof resolveHpEffects === "function" ? (resolveHpEffects(profile, session).hitDieMin || 0) : 0;
 const durable = minFloor > 0;
 const {dialog, form, body, note, confirm} = createModalFrame(title, trigger);
 confirm.textContent = "Spend 1 Hit Die & Heal";
 note(timingLabel + " · Spend 1 Hit Die (" + hdLeft + "/" + profile.level + " d" + dieSize + " left) to roll 1d" + dieSize + " and add your Constitution modifier (" + signed(conMod) + ")" + (durable ? " (Durable minimum " + minFloor + ")." : "."));
 const maxHPNow = hitPointMaximum(profile, session);
 const curHPNow = session.hp;
 const dieField = createDieRollField(body, {
  diceCount: 1,
  dieSides: dieSize,
  modifier: conMod,
  modifierLabel: "Constitution",
  minFloor,
  unit: "HP",
  label: "Hit Die roll (1d" + dieSize + ")",
  impactPreview: (raw, total) => total ? ("HP " + curHPNow + " → " + Math.min(maxHPNow, curHPNow + total) + " / " + maxHPNow + " · HD " + hdLeft + " → " + (hdLeft - 1)) : ("Current HP " + curHPNow + "/" + maxHPNow + " · " + hdLeft + " HD left"),
  onChange: (raw, total) => { confirm.textContent = total ? ("Heal +" + total + " HP (1 HD)") : "Spend 1 Hit Die & Heal"; }
 });
 form.addEventListener("submit", event => {
  event.preventDefault();
  const amount = dieField.getTotal();
  if (!Number.isFinite(amount)) return;
  dialog.close();
  update(title + " · Spent 1 Hit Die (+" + amount + " HP)", (next, prof) => {
   if (typeof spendAnyHitDie === "function") spendAnyHitDie(next, profile); else next.hitDice = Math.max(0, (next.hitDice || 0) - 1);
   recoverHP(next, amount, hitPointMaximum(prof, next));
  });
 });
 dialog.showModal();
 dieField.input.focus();
}
function openArchetypeRollDialog(title, timingLabel, dialogKind, formulaText, resourceKey, trigger) {
 const {dialog, form, body, note, confirm} = createModalFrame(title, trigger);
 confirm.textContent = dialogKind === "tempHP" ? "Apply temporary HP" : dialogKind === "heal" ? "Heal HP" : "Spend use";
 note(timingLabel + (formulaText ? " · Roll " + formulaText + " and enter the die result:" : " · Enter the die result:"));
 const m = String(formulaText || "").match(/(\d+)?d(\d+)(?:\s*([+-])\s*(\d+))?/i);
 const diceCount = m ? (Number(m[1]) || 1) : 1;
 const dieSides = m ? (Number(m[2]) || 6) : 6;
 const flatSign = m && m[3] === "-" ? -1 : 1;
 const flatAdd = m && m[4] ? flatSign * Number(m[4]) : 0;
 const unit = dialogKind === "tempHP" ? "temporary HP" : dialogKind === "heal" ? "HP" : "";
 const sNow = app.character.session;
 const maxHPArch = hitPointMaximum(app.character.profile, sNow);
 const dieField = createDieRollField(body, {
  diceCount,
  dieSides,
  modifier: flatAdd,
  unit,
  label: "Die roll (" + diceCount + "d" + dieSides + ")",
  impactPreview: (raw, total) => {
   if (!total) return dialogKind === "heal" ? ("Current HP " + sNow.hp + "/" + maxHPArch) : dialogKind === "tempHP" ? ("Current temporary HP: " + (sNow.temp || 0)) : "";
   if (dialogKind === "heal") return "HP " + sNow.hp + " → " + Math.min(maxHPArch, sNow.hp + total) + " / " + maxHPArch;
   if (dialogKind === "tempHP") return "Temp HP " + (sNow.temp || 0) + " → " + Math.max(sNow.temp || 0, total);
   return "";
  },
  onChange: (raw, total) => {
   if (!total) confirm.textContent = dialogKind === "tempHP" ? "Apply temporary HP" : dialogKind === "heal" ? "Heal HP" : "Spend use";
   else confirm.textContent = dialogKind === "tempHP" ? ("Apply +" + total + " temporary HP") : dialogKind === "heal" ? ("Heal +" + total + " HP") : ("Apply " + total);
  }
 });
 form.addEventListener("submit", event => {
  event.preventDefault();
  const amt = dieField.getTotal();
  if (!Number.isFinite(amt)) return;
  dialog.close();
  update(title + " (" + (dialogKind === "tempHP" ? "+" + amt + " temporary HP" : dialogKind === "heal" ? "+" + amt + " HP" : amt) + ")", (next, prof) => {
   if (resourceKey) next.spent[resourceKey] = (next.spent[resourceKey] || 0) + 1;
   if (dialogKind === "tempHP") {
    if (typeof setSessionTempHp === "function") setSessionTempHp(next, amt, { name: title, effectName: title });
    else if (amt > (next.temp || 0)) { next.temp = amt; next.tempSource = title; }
   } else if (dialogKind === "heal") {
    recoverHP(next, amt, hitPointMaximum(prof, next));
   }
  });
 });
 dialog.showModal();
 dieField.input.focus();
}
function applyDamage(session, profile, amount, type, weapon = false, opts = null) {
 const c = conditionState(session, profile);
 if (!amount || c.dead) return;
 const isWeapon = Boolean(weapon || opts?.isWeapon || opts?.weapon);
 const damageCtx = {
  ...(opts && typeof opts === "object" ? opts : {}),
  isWeapon
 };
 const defEval = typeof evaluateDefenseAgainstDamage === "function"
  ? evaluateDefenseAgainstDamage(profile, session, type, damageCtx)
  : null;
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
 if (typeof resolveDefenseEffects === "function") {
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
 }
 let applied = resisted ? Math.floor(total / 2) : total;
 if (vulnerable) applied = applied * 2;
 if (isWeapon && ["kinetic", "energy", "ion"].includes(type)) {
  const soresuEntry = (session.effects || []).find(e => {
   const cn = (typeof lightsaberFormRule === "function" && lightsaberFormRule(e.name)?.name) || e.name;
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
  if (prevTemp > 0 && prevTempHpSource && typeof endTempHpBoundEffectsIfDepleted === "function") {
   endTempHpBoundEffectsIfDepleted(profile, session, prevTempHpSource, { reason: "expired", depletionKind: "depleted" });
  }
  session.effects = (session.effects || []).filter(e => normalizeName(e.name) !== "enhancement injection");
 }
 const prevHp = Number(session.hp) || 0;
 delete session._lastZeroHpTrigger;
 delete session._lastZeroHpPrompt;
 if (prevHp === 0 && applied > absorbed) {
  session.death = {successes: session.death.successes === 3 ? 0 : session.death.successes, failures: Math.min(3, session.death.failures + 1)};
 }
 const hpLoss = applied - absorbed;
 session.hp = Math.max(0, prevHp - hpLoss);
 if (prevHp > 0 && session.hp === 0 && typeof resolveZeroHpStoppers === "function") {
  const excessDamage = Math.max(0, hpLoss - prevHp);
  const maxHp = typeof hitPointMaximum === "function" ? hitPointMaximum(profile, session) : 0;
  const killedOutright = maxHp > 0 && excessDamage >= maxHp;
  const stoppers = resolveZeroHpStoppers(profile, session);
  const autoEligible = stoppers.readyAuto.filter(s => !killedOutright || s.allowMassiveDamage);
  if (autoEligible.length > 0) {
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
  if (typeof endConcentration === "function") endConcentration(session, "", { reason: "concentrationBreak", profile });
 } else if (session.concentration && applied > 0) {
  const concs = typeof activeConcentrations === "function" ? activeConcentrations(session) : [session.concentration, session.concentration2].filter(Boolean);
  const isDual = concs.length >= 2;
  const combinedLevels = isDual
   ? concs.reduce((s, nm) => s + (Number(typeof powerRule === "function" ? powerRule(nm)?.level : 0) || 0), 0)
   : 0;
  const concDC = isDual
   ? Math.max(10 + combinedLevels, Math.floor(applied / 2))
   : Math.max(10, Math.floor(applied / 2));
  let conBonusStr = "";
  const profForSave = profile || (typeof app !== "undefined" ? app?.character?.profile : null);
  if (profForSave && typeof savingThrowTotal === "function") {
   const conSt = savingThrowTotal(profForSave, session, "Constitution");
   conBonusStr = " " + signed(conSt.total);
  }
  session._lastConcentrationPrompt = (isDual ? "Dual Concentration (" + concs.join(" & ") + ")" : "Concentration (" + session.concentration + ")") + ": Constitution save" + conBonusStr + " vs DC " + concDC;
 }
}
function recoverHP(session, amount, maximum, profile = null) {
 const c = conditionState(session, profile);
 if (c.dead || c.noHealing) return;
 session.hp = Math.min(maximum, session.hp + (c.weakened ? Math.floor(amount / 2) : amount));
 if (session.hp > 0) {
  session.death = {successes: 0, failures: 0};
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
 if (!stats) return "+0";
 if (!extraPenalty && stats.toHitDisplay) return String(stats.toHitDisplay);
 const base = (Number(stats.toHit) || 0) - (Number(extraPenalty) || 0);
 if (typeof formatToHitDisplay === "function" && Array.isArray(stats.attackBonusDice) && stats.attackBonusDice.length) {
  return formatToHitDisplay(base, stats.attackBonusDice);
 }
 return signed(base);
}
function _formatAttackBreakdownTerm(t, signedFn = signed) {
 if (!t) return null;
 if (t.die || t.dice) {
  const rawDie = String(t.die || t.dice).trim();
  if (!rawDie) return null;
  const isNeg = t.sign === "-" || t.sign === "\u2212" || rawDie.startsWith("-") || rawDie.startsWith("\u2212");
  const cleanDie = rawDie.replace(/^[+\u2212-]/, "");
  return {
   label: t.label || "Bonus die",
   value: (isNeg ? "\u2212" : "+") + cleanDie,
   signed: true,
   ...(t.source ? { source: t.source } : {})
  };
 }
 if (t.value === null || t.value === undefined || !Number.isFinite(Number(t.value))) return null;
 return {
  label: t.label || "Modifier",
  value: signedFn(Number(t.value)),
  signed: true,
  ...(t.source ? { source: t.source } : {})
 };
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
function openWeaponAttack(trigger, profile, session, item, stats, phase, trackFirstAttack, extraOpts = null) {
 const props = stats.weaponProperties || {};
 const options = weaponAttackOptions(stats);
 const weaponName = item?.name || "Unarmed strike";
 const { dialog, form, body, confirm, field, note } = createModalFrame(weaponName + " attack", trigger, { size: "compact" });
 confirm.textContent = "Use";
 const reloadCap = props.reload || stats.effectiveReload || 0;
 const loaded = (item && !item.unarmed) ? weaponLoadedShots(item, reloadCap, stats.modalModeName) : null;
 const rollMode = attackMode(session, stats, phase, profile);
 let selectedModeKey = options[0]?.key || "";
 const modeButtons = [];
 if (options.length > 1) {
  const modeSection = appendText(body, "div", "");
  modeSection.className = "weaponModeField";
  appendText(modeSection, "span", "Attack mode").className = "weaponModeLabel";
  const modeGroup = appendText(modeSection, "div", "");
  modeGroup.className = "weaponModeGroup";
  modeGroup.setAttribute("role", "group");
  modeGroup.setAttribute("aria-label", "Attack mode");
  for (const option of options) {
   const btn = appendText(modeGroup, "button", "");
   btn.type = "button";
   btn.className = "weaponModeBtn";
   btn.dataset.mode = option.key;
   btn.setAttribute("aria-pressed", String(option.key === selectedModeKey));
   const head = appendText(btn, "span", "");
   head.className = "weaponModeHead";
   appendText(head, "span", option.label).className = "weaponModeTitle";
   const costText = option.ammoCost == null
    ? "Manual ammo"
    : (option.ammoCost > 0 ? option.ammoCost + " ammo" : "");
   if (costText) {
    const costPill = appendText(head, "span", costText);
    costPill.className = "weaponModeCost" + (loaded != null && option.ammoCost > loaded ? " is-short" : "");
   }
   const desc = appendText(btn, "span", weaponAttackModeBrief(option, stats, rollMode));
   desc.className = "weaponModeDesc";
   btn.addEventListener("click", () => {
    selectedModeKey = option.key;
    sync();
   });
   modeButtons.push({ btn, desc, option });
  }
 }
 const defensiveMax = phase !== "reaction" && !session.weaponAttackStarted ? props.defensive?.tradeoff.maxPenalty : 0;
 const recklessMax = phase !== "reaction" && !session.weaponAttackStarted ? props.reckless?.tradeoff.maxPenalty : 0;
 const direMax = props.dire?.tradeoff.maxPenalty;
 const piercingMax = props.piercing?.tradeoff.maxBonus;
 const penaltyField = (label, max) => {
  if (!(max > 0)) return null;
  const input = field("input", label);
  input.type = "number";
  input.min = "0";
  input.max = String(max);
  input.step = "1";
  input.value = "0";
  input.required = true;
  return input;
 };
 const defensive = penaltyField("Defensive penalty (0–" + defensiveMax + ")", defensiveMax);
 const reckless = penaltyField("Reckless AC penalty (0–" + recklessMax + ")", recklessMax);
 const dire = penaltyField("Dire penalty (0–" + direMax + ")", direMax);
 const piercing = penaltyField("Piercing attack bonus (0–" + piercingMax + ")", piercingMax);
 const preview = note("");
 preview.setAttribute("aria-live", "polite");
 const ammo = note("");
 const perShotStdAmmo = (!stats.loadedAmmo && reloadCap === 0 && stats.standardAmmo?.perShot) ? stats.standardAmmo : null;
 const perShotCarried = (perShotStdAmmo && typeof carriedInventoryCount === "function") ? carriedInventoryCount(session, perShotStdAmmo.ammoName) : 0;
 let deductAmmoInput = null;
 if (perShotStdAmmo && perShotCarried > 0) {
  const deductRow = appendText(body, "label", "");
  deductRow.className = "row";
  deductAmmoInput = document.createElement("input");
  deductAmmoInput.type = "checkbox";
  deductAmmoInput.id = "weaponAttackDeductAmmo";
  deductAmmoInput.checked = typeof isEquipmentConsumptionTracked === "function" ? isEquipmentConsumptionTracked(session) : true;
  deductRow.append(deductAmmoInput);
  appendText(deductRow, "span", "Deduct " + perShotStdAmmo.ammoName + " from inventory (" + perShotCarried + " carried)");
 }
 const current = () => options.find(option => option.key === selectedModeKey) || options[0];
 const sync = () => {
  const option = current();
  if (!option) {
   preview.textContent = "This weapon has no available firing mode.";
   confirm.disabled = true;
   return;
  }
  const rollsAttack = !option.saveAbility && !option.noAttackRoll && !stats.noAttackRoll;
  for (const input of [defensive, reckless, dire, piercing].filter(Boolean)) input.disabled = !rollsAttack;
  const def = rollsAttack ? Number(defensive?.value || 0) : 0;
  const rec = rollsAttack ? Number(reckless?.value || 0) : 0;
  const dir = rollsAttack ? Number(dire?.value || 0) : 0;
  const pier = rollsAttack ? Number(piercing?.value || 0) : 0;
  for (const entry of modeButtons) {
   const isSelected = entry.option.key === option.key;
   entry.btn.setAttribute("aria-pressed", String(isSelected));
   const optRollsAttack = !entry.option.saveAbility && !entry.option.noAttackRoll && !stats.noAttackRoll;
   const optPen = optRollsAttack ? (def + dir - rec - pier) : 0;
   const optDmg = optRollsAttack ? (dir - def + rec - pier) : 0;
   entry.desc.textContent = weaponAttackModeBrief(entry.option, stats, rollMode, optPen, optDmg);
  }
  preview.textContent = weaponAttackSummary(option, stats, rollMode, def + dir - rec - pier, dir - def + rec - pier) +
   (def ? " · +" + def + " AC until the start of your next turn" : "") +
   (rec ? " · −" + rec + " AC until the start of your next turn" : "");
  const cost = option.ammoCost;
  const shotNeed = Math.max(1, Number(cost) || 1);
  const perShotMissing = (perShotStdAmmo && (typeof isEquipmentConsumptionTracked === "function" ? isEquipmentConsumptionTracked(session) : true) && perShotCarried < shotNeed)
   ? ("Requires " + shotNeed + " " + perShotStdAmmo.ammoName + " (" + perShotCarried + " carried)")
   : "";
  ammo.textContent = perShotMissing
   ? perShotMissing
   : (cost == null ? "Ammunition cost unspecified. Track this use manually."
    : cost > 0 ? cost + " ammunition" + (loaded == null ? "" : " · " + loaded + "/" + reloadCap + " loaded") : "");
  ammo.hidden = !ammo.textContent;
  confirm.disabled = !form.checkValidity() || (loaded != null && cost > loaded) || Boolean(perShotMissing);
 };
 form.addEventListener("input", sync);
 form.addEventListener("change", sync);
 form.addEventListener("submit", event => {
  event.preventDefault();
  if (confirm.disabled) return;
  const option = current();
  const rollsAttack = !option.saveAbility && !option.noAttackRoll && !stats.noAttackRoll;
  const def = rollsAttack ? Number(defensive?.value || 0) : 0;
  const rec = rollsAttack ? Number(reckless?.value || 0) : 0;
  const dir = rollsAttack ? Number(dire?.value || 0) : 0;
  const pier = rollsAttack ? Number(piercing?.value || 0) : 0;
  dialog.close();
  const hasShotPoison = (stats.activePoisons || []).some(p => p.shotsMax > 0 && p.shotsRemaining > 0);
  const shouldDeductPerShot = Boolean(perShotStdAmmo && deductAmmoInput?.checked);
  const shotSpend = Math.max(1, Number(option.ammoCost) || 1);
  const onCommit = typeof extraOpts?.onCommit === "function" ? extraOpts.onCommit : null;
  const sourceSuffix = extraOpts?.sourceLabel ? (" (" + extraOpts.sourceLabel + ")") : "";
  const toastTitle = weaponName + sourceSuffix + " · " + preview.textContent;
  if (onCommit || (loaded != null && option.ammoCost > 0) || trackFirstAttack || hasShotPoison || shouldDeductPerShot) {
   update(toastTitle, (next, prof) => {
    const weapon = (item && !item.unarmed) ? next.equipped.find(gear => gear.id === item.id && gear.equipped) : null;
    if (weapon) {
     if (loaded != null && option.ammoCost > 0) setWeaponLoadedShots(weapon, stats.modalModeName, loaded - option.ammoCost);
     if (hasShotPoison && Array.isArray(next.consumableEffects)) {
      next.consumableEffects = next.consumableEffects.filter(ce => {
       if (!ce || !ce.poison || ce.targetItemId !== weapon.id || !(ce.poison.shotsMax > 0)) return true;
       const rem = Math.max(0, Number(ce.poison.shotsRemaining ?? ce.poison.shotsMax) - shotSpend);
       ce.poison.shotsRemaining = rem;
       return rem > 0;
      });
     }
     if (shouldDeductPerShot && typeof consumeInventoryItem === "function") {
      consumeInventoryItem(next, perShotStdAmmo.ammoName, shotSpend);
     }
     if (trackFirstAttack) recordWeaponAttack(next, weapon, props.defensive, def, phase === "reaction" ? "reaction" : "ownTurn", props.reckless, rec);
    } else if (trackFirstAttack) {
     recordWeaponAttack(next);
    }
    if (onCommit) onCommit(next, prof || profile);
   });
  } else {
   notice = toastTitle;
   render();
  }
 });
 sync();
 dialog.showModal();
}

let _activeRenderedActionRegistry = null;
function _createRenderedActionRegistry() {
 return { ids: new Set(), keys: new Set(), baseKeys: new Set() };
}
function _registerRenderedAction(registry, name, options = {}) {
 if (!registry) return;
 const raw = String(options.canonicalName || name || "").replace(/\s*\[[^\]]+\]\s*$/, "");
 const key = typeof canonicalActionKey === "function" ? canonicalActionKey(raw) : normalizeName(raw);
 const bkey = typeof canonicalActionBaseKey === "function"
  ? canonicalActionBaseKey(raw)
  : normalizeName(raw.replace(/\s*·.*$/g, "").replace(/\s*\[[^\]]*\]/g, "").replace(/\s*\([^)]*\)/g, ""));
 if (options.actionId) registry.ids.add(String(options.actionId));
 if (key) registry.keys.add(key);
 if (bkey && !options.skipBaseKey) registry.baseKeys.add(bkey);
}
function actionEntry(parent, name, text, options = {}) {
 if (
  options.resourceExhausted &&
  !options.pressed &&
  !options.bypassResources &&
  typeof getHideExhaustedResourceActions === "function" &&
  getHideExhaustedResourceActions()
 ) {
  _registerRenderedAction(options.registry || _activeRenderedActionRegistry, name, options);
  return null;
 }
 const entry = appendText(parent, "div", "");
 const _regRaw = String(options.canonicalName || name || "").replace(/\s*\[[^\]]+\]\s*$/, "");
 const _regKey = typeof canonicalActionKey === "function" ? canonicalActionKey(_regRaw) : normalizeName(_regRaw);
 const _regBaseKey = typeof canonicalActionBaseKey === "function"
  ? canonicalActionBaseKey(_regRaw)
  : normalizeName(_regRaw.replace(/\s*·.*$/g, "").replace(/\s*\[[^\]]*\]/g, "").replace(/\s*\([^)]*\)/g, ""));
 if (entry.dataset) {
  if (options.actionId) entry.dataset.actionId = String(options.actionId);
  if (_regKey) entry.dataset.actionKey = _regKey;
  if (_regBaseKey) entry.dataset.actionBaseKey = _regBaseKey;
 }
 _registerRenderedAction(options.registry || _activeRenderedActionRegistry, name, options);
 entry.className = "swAction"
  + ((options.disabled && (!options.use || options.conditionalUnavailable)) ? " is-disabled" : "")
  + (options.conditionalUnavailable ? " is-conditional-unavailable" : "");
 if (options.conditionalUnavailable) {
  entry.dataset.conditionalUnavailable = "true";
  if (options.requirementCue) entry.dataset.requirementCue = options.requirementCue;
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
 if (options.use && right) {
  const label = actionUseLabel(name, options);
  const useBtn = appendText(right, "button", label);
  useBtn.type = "button";
  useBtn.className = "swActionUseBtn";
  useBtn.disabled = Boolean(options.disabled);
  if (useBtn.disabled && options.disabledTitle) useBtn.title = options.disabledTitle;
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
function applyManeuverState(next, profile, maneuverName, rolledDie = 0, applyToSelf = true, useFreeD4 = false) {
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
  ? (useFreeD4 ? (typeof sw5eMinRollThreshold === "function" ? sw5eMinRollThreshold(4) : 2) : sup.minRollThreshold)
  : 0;
 const dieVal = Math.max(supMinFloor || 1, Math.floor(Number(rolledDie) || 1));
 const casting = castingStats(profile, next);
 const ownedManSet = new Set((Array.isArray(next?.maneuvers) ? next.maneuvers : []).map(normalizeName));
 const versatileList = typeof generalManeuverOverrides === "function" ? generalManeuverOverrides(profile, next) : [];
 const isGeneralOverride = (key === "parry" && ownedManSet.has("parry (improved)"))
  || versatileList.some(v => normalizeName(v) === key);
 const effModType = (isGeneralOverride && (spec.modType === "Physical" || spec.modType === "Mental")) ? "General" : spec.modType;
 const modVal = effModType === "Mental" ? sup.mentalMod
  : effModType === "Physical" ? sup.physicalMod
  : effModType === "General" ? sup.generalMod
  : effModType === "Force" ? (casting.hasForce && Number.isFinite(casting.forceMod) ? casting.forceMod : Math.max(modifier(effectiveScores(profile, next).Wisdom), modifier(effectiveScores(profile, next).Charisma)))
  : 0;

 const mRule = typeof maneuverRule === "function" ? maneuverRule(maneuverName) : null;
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
 } else if (spec.kind === "rolledEffect" && applyToSelf) {
  const val = dieVal * (spec.scale || 1);
  next.effects = next.effects.filter(e => normalizeName(e.name) !== normalizeName(spec.effectName));
  next.effects.push(conditionEntry(spec.effectName, val, false, {id: newID(), note: spec.scale === 5 ? "+" + val + " ft" : "+" + val, persistent: false, ...mMeta}));
 } else if (spec.kind === "rolledEffectPlusMod" && applyToSelf) {
  const val = Math.max(1, dieVal + modVal);
  next.effects = next.effects.filter(e => normalizeName(e.name) !== normalizeName(spec.effectName));
  next.effects.push(conditionEntry(spec.effectName, val, false, {id: newID(), note: "", persistent: false, ...mMeta}));
 } else if (spec.kind === "rolledHeal" && applyToSelf) {
  const amount = Math.max(1, dieVal + (spec.healDieOnly ? 0 : modVal));
  recoverHP(next, amount, hitPointMaximum(profile, next));
  if (spec.cureToxin) {
   const idx = next.effects.findIndex(e => e.name === "Poisoned" || e.name === "Diseased");
   if (idx >= 0) next.effects.splice(idx, 1);
  }
  if (spec.applyEffect && modVal > 0) {
   next.effects = next.effects.filter(e => normalizeName(e.name) !== normalizeName(spec.applyEffect));
   next.effects.push(conditionEntry(spec.applyEffect, modVal, false, {id: newID(), note: "−" + modVal + " damage", persistent: spec.persistentEffect !== false, ...mMeta}));
  }
 } else if (spec.kind === "rolledTempHP" && applyToSelf) {
  const amount = Math.max(1, dieVal + modVal);
  const effTarget = spec.applyEffect || maneuverName;
  if (typeof setSessionTempHp === "function") {
   setSessionTempHp(next, amount, { name: maneuverName, effectName: effTarget });
  } else if (amount > (next.temp || 0)) {
   next.temp = amount;
   next.tempSource = maneuverName;
  }
  if (spec.applyEffect && modVal > 0) {
   next.effects = next.effects.filter(e => normalizeName(e.name) !== normalizeName(spec.applyEffect));
   next.effects.push(conditionEntry(spec.applyEffect, modVal, false, {id: newID(), note: "+" + modVal + " Strength/Constitution", persistent: true, ...mMeta}));
  }
 }
}
function openManeuverRollDialog(displayName, baseName, trigger, forceFreeD4 = false, summaryOverride = "", freeD4Source = "") {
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
 note(typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(rawSummary, profile, session) : rawSummary);
 let kuCheck = null;
 if (resolvedSource && !freeOnly) {
  const kuWrap = document.createElement("label");
  kuWrap.className = "row";
  kuCheck = document.createElement("input");
  kuCheck.type = "checkbox";
  kuCheck.checked = false;
  kuWrap.append(kuCheck, document.createTextNode(" Use " + freeLabel + " (roll d4 without spending a superiority die" + (resolvedSource === "superiorityMastery" ? " · " + masteryFreeLeft + "/" + sup.freeD4Max + " left" : "") + ")"));
  body.append(kuWrap);
 }
 const activeMinFloor = () => sup.minRollThreshold > 0
  ? (useFreeD4 ? (typeof sw5eMinRollThreshold === "function" ? sw5eMinRollThreshold(4) : 2) : sup.minRollThreshold)
  : 0;
 const initMinFloor = activeMinFloor();
 const initSides = freeOnly ? 4 : baseSides;
 const initDieStr = typeof formatDiceWithMin === "function" ? formatDiceWithMin(1, initSides, initMinFloor) : ("1d" + initSides);
 const previewModVal = (() => {
  if (!spec || (spec.kind !== "rolledEffectPlusMod" && spec.kind !== "rolledTempHP" && spec.kind !== "rolledHeal")) return 0;
  if (spec.healDieOnly) return 0;
  const ownedManSet = new Set((Array.isArray(session?.maneuvers) ? session.maneuvers : []).map(normalizeName));
  const versatileList = typeof generalManeuverOverrides === "function" ? generalManeuverOverrides(profile, session) : [];
  const baseKey = normalizeName(baseName);
  const isGen = (baseKey === "parry" && ownedManSet.has("parry (improved)")) || versatileList.some(v => normalizeName(v) === baseKey);
  const effType = (isGen && (spec.modType === "Physical" || spec.modType === "Mental")) ? "General" : spec.modType;
  if (effType === "Force") {
   const cast = typeof castingStats === "function" ? castingStats(profile, session) : null;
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
 if (spec?.canTargetAlly) {
  const wrap = document.createElement("label");
  wrap.className = "row";
  selfCheck = document.createElement("input");
  selfCheck.type = "checkbox";
  selfCheck.checked = Boolean(spec.selfDefault);
  const selfLbl = spec.kind === "rolledHeal" || spec.kind === "rolledTempHP"
   ? " Apply healing / temporary HP to myself"
   : " Apply effect to myself";
  wrap.append(selfCheck, document.createTextNode(selfLbl));
  body.append(wrap);
 }
 form.addEventListener("submit", event => {
  event.preventDefault();
  const rolled = clamp(Math.max(activeMinFloor() || 1, Math.floor(Number(input.value) || 1)), 1, activeSides());
  const toSelf = selfCheck ? selfCheck.checked : true;
  const isFree = useFreeD4;
  dialog.close();
  const announceSuffix = (spec?.kind === "rolledAnnounce") ? (" (+" + (rolled * (spec.scale || 1)) + (spec.scale === 5 ? " ft" : "") + ")") : "";
  const prefix = isFree === "superiorityMastery" ? "Used maneuver (Superiority Mastery d4) · "
   : isFree === "splashFighter" ? "Used maneuver (Splashclass d4) · "
   : isFree ? "Used maneuver (Knowledge Unbound d4) · " : "Used maneuver · ";
  update(prefix + displayName + announceSuffix, (next, prof) => {
   applyManeuverState(next, prof, baseName, rolled, toSelf, isFree);
  });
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
 const conjuredWeapons = typeof resolveConjuredWeapons === "function" ? resolveConjuredWeapons(profile, session, raging) : [];
 const unarmed = weaponStats(profile, "unarmed", raging, session);
 unarmed.armorPenalty = armor.nonproficient;
 const hasEffect = name => (session.effects || []).some(e => normalizeName(e.name) === normalizeName(name));
 const interp = (str, iOpts = null) => (typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(str, profile, session, iOpts) : String(str || ""));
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
 if (typeof getElementById !== "function") return null;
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
  const eg = typeof resolveDefenseEffects === "function"
   ? resolveDefenseEffects(profile, session).combatTraits.find(ct => ct.kind === "shockedReactionChoice")
   : null;
  return eg
   ? ("Shocked (" + (eg.source || "Reaction Choice") + ") · Start of turn: keep reaction OR take action + bonus action")
   : "Shocked · Action or bonus action · no reactions";
 }
 return "";
}
function _weaponOverrideButton(itemKey, label, isAdjusted, profile, session) {
 if (!session || profile?.isStatblock || typeof openElementOverrideDialog !== "function" || typeof document === "undefined") return null;
 const _wepSurf = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null;
 if (_wepSurf && !_wepSurf.hostAdapter?.allowStatOverride) return null;
 const key = String(itemKey || label || "").trim();
 if (!key) return null;
 const btn = document.createElement("button");
 btn.type = "button";
 btn.className = "swWeaponToggle swWeaponOverrideBtn" + (isAdjusted ? " is-adjusted" : "");
 btn.textContent = isAdjusted ? "Override *" : "Override";
 btn.setAttribute("aria-label", (isAdjusted ? "Edit override for " : "Override ") + (label || key));
 btn.dataset.weaponOverrideKey = key;
 btn.addEventListener("click", ev => {
  openElementOverrideDialog("weapon", key, label || key, ev.currentTarget);
 });
 return btn;
}
function _openConjuredWeaponSource(wRule, name, stats, trigger, profile, session) {
 const src = wRule?._conjuredSource || null;
 if (src && typeof openRuleElement === "function" && openRuleElement(src, trigger || null)) return true;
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

 const extraAtkTraits = typeof resolveDefenseEffects === "function"
  ? (resolveDefenseEffects(profile, session).combatTraits || [])
    .filter(ct => ct.kind === "extraAttack" && Number.isFinite(ct.value))
  : [];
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
    if (typeof openRuleElement === "function" && srcObj) {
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
    if (!srcObj && typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: fallbackTitle, className: profile.className }, triggerEl)) return;
    showInfo(fallbackTitle, [["Source", fallbackSrcName]], winningExtraAtk?.note || classRule(profile, fallbackTitle) || classRule(profile, "Extra Attack") || ("You can attack " + effAttacks + " times whenever you take the Attack action on your turn."));
   }
  });
 }

 for (const item of equippedWeapons) {
  const stats = weaponStats(profile, item, raging, session);
  stats.armorPenalty = armor.nonproficient;
  const extras = [];
  if (stats.canGripTwoHands) {
   const btn = document.createElement("button");
   btn.type = "button";
   btn.className = "swWeaponToggle";
   btn.textContent = stats.useTwoHands ? "2H" : "1H";
   btn.title = stats.versatile ? "Toggle versatile one-handed / two-handed grip" : "Toggle 2H grip (lowers Strength requirement by 1 step)";
   btn.addEventListener("click", () => update("Switched " + item.name + " grip", next => {
    const target = next.equipped.find(e => e.id === item.id);
    if (target) target.twoHanded = !(stats.useTwoHands);
   }));
   extras.push(btn);
  }
  if (stats.canChooseStrDex || stats.finesse) {
   const btn = document.createElement("button");
   btn.type = "button";
   btn.className = "swWeaponToggle";
   btn.textContent = stats.ability.slice(0, 3).toUpperCase();
   btn.setAttribute("aria-label", "Switch to " + (stats.ability === "Strength" ? "Dexterity" : "Strength"));
   btn.addEventListener("click", () => update("Switched " + item.name + " ability", next => {
    const target = next.equipped.find(e => e.id === item.id);
    if (target) target.useAbility = stats.ability === "Strength" ? "Dexterity" : "Strength";
   }));
   extras.push(btn);
  }
  if (stats.thrown) {
   const btn = document.createElement("button");
   btn.type = "button";
   btn.className = "swWeaponToggle";
   btn.textContent = stats.thrownMode ? "Thrown" : "Melee";
   btn.title = "Toggle melee / thrown attack";
   btn.addEventListener("click", () => update("Switched " + item.name + " mode", next => {
    const target = next.equipped.find(e => e.id === item.id);
    if (target) target.thrownMode = !target.thrownMode;
   }));
   extras.push(btn);
  }
  if (stats.switchSpec) {
   const btn = document.createElement("button");
   btn.type = "button";
   btn.className = "swWeaponToggle";
   btn.textContent = stats.switchActive ? "Alt: " + stats.switchActiveType : "Primary";
   btn.title = "Toggle Switch weapon damage mode";
   btn.addEventListener("click", () => update("Switched " + item.name + " damage mode", next => {
    const target = next.equipped.find(e => e.id === item.id);
    if (!target) return;
    const types = stats.switchSpec.types;
    if (!stats.switchActive) target.switchMode = types[0];
    else {
     const idx = types.indexOf(stats.switchActiveType);
     target.switchMode = idx >= 0 && idx + 1 < types.length ? types[idx + 1] : false;
    }
   }));
   extras.push(btn);
  }

  if (stats.modalModes?.length > 1) {
   const btn = document.createElement("button");
   btn.type = "button";
   btn.className = "swWeaponToggle";
   btn.textContent = stats.modalModeName;
   btn.title = "Switch Modal weapon mode";
   btn.addEventListener("click", () => update("Switched " + item.name + " mode", next => {
    const target = next.equipped.find(e => e.id === item.id);
    if (target) target.modalIndex = ((Number(target.modalIndex) || 0) + 1) % stats.modalModes.length;
   }));
   extras.push(btn);
  }
  if (stats.interlocking) {
   const btn = document.createElement("button");
   btn.type = "button";
   btn.className = "swWeaponToggle";
   btn.textContent = stats.detached ? "Detached" : "Combined";
   btn.title = "Detach / reattach interlocking weapon";
   btn.addEventListener("click", () => update((stats.detached ? "Reattached " : "Detached ") + item.name, next => {
    const target = next.equipped.find(e => e.id === item.id);
    if (target) target.detached = !target.detached;
   }));
   extras.push(btn);
  }
  if (stats.loadedAmmo) {
   const btn = document.createElement("button");
   btn.type = "button";
   btn.className = "swWeaponToggle";
   btn.textContent = stats.loadedAmmo + " ×";
   btn.setAttribute("aria-label", "Unload " + stats.loadedAmmo + " from " + item.name);
   btn.addEventListener("click", () => update("Unloaded " + stats.loadedAmmo + " from " + item.name, next => {
    const target = next.equipped.find(e => e.id === item.id);
    if (target) target.loadedAmmo = "";
   }));
   extras.push(btn);
  }
  for (const enh of stats.activeEnhancements || []) {
   const btn = document.createElement("button");
   btn.type = "button";
   btn.className = "swWeaponToggle";
   btn.textContent = enh.name + " ×";
   btn.setAttribute("aria-label", "Remove " + enh.name + " from " + item.name);
   btn.addEventListener("click", () => update("Removed " + enh.name + " from " + item.name, next => {
    next.consumableEffects = (next.consumableEffects || []).filter(ce =>
     enh.id ? ce.id !== enh.id : !(ce.targetItemId === item.id && normalizeName(ce.name) === normalizeName(enh.name))
    );
   }));
   extras.push(btn);
  }
  for (const pois of stats.activePoisons || []) {
   const btn = document.createElement("button");
   btn.type = "button";
   btn.className = "swWeaponToggle";
   btn.textContent = pois.name + (pois.shotsMax > 0 ? (" (" + pois.shotsRemaining + "/" + pois.shotsMax + ")") : "") + " ×";
   btn.setAttribute("aria-label", "Clear " + pois.name + " from " + item.name);
   btn.addEventListener("click", () => update("Cleared " + pois.name + " from " + item.name, next => {
    next.consumableEffects = (next.consumableEffects || []).filter(ce =>
     pois.id ? ce.id !== pois.id : !(ce.targetItemId === item.id && normalizeName(ce.name) === normalizeName(pois.name))
    );
   }));
   extras.push(btn);
  }
  const shortTags = [];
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
   const hasCommandoProne = typeof resolveDefenseEffects === "function" && resolveDefenseEffects(profile, session).combatTraits.some(ct => ct.kind === "noProneCloseRangedDisadv");
   shortTags.push(hasCommandoProne ? "Commando: no Prone disadvantage within 30 ft" : "Prone: disadvantage within 30 ft");
  }
  const props = stats.weaponProperties;
  const usable = weapons.includes(item);
  if (!usable && !props.fixed) continue;
  const options = weaponAttackOptions(stats);
  const reloadCap = props.reload || stats.effectiveReload || 0;
  const loaded = weaponLoadedShots(item, reloadCap, stats.modalModeName);
  const perShotStdAmmoRow = (!stats.loadedAmmo && reloadCap === 0 && stats.standardAmmo?.perShot) ? stats.standardAmmo : null;
  const perShotMissingReason = (perShotStdAmmoRow && typeof missingRequiredItemReason === "function")
   ? missingRequiredItemReason(session, perShotStdAmmoRow.ammoName, 1)
   : "";
  const hasPerShotAmmo = Boolean(perShotStdAmmoRow && ((typeof carriedInventoryCount === "function" && carriedInventoryCount(session, perShotStdAmmoRow.ammoName) > 0) || Boolean(perShotMissingReason)));
  const hasShotTrackedPoison = Boolean((stats.activePoisons || []).some(p => p.shotsMax > 0));
  const useAttack = trackFirstAttack || props.restriction || props.modes.length || props.conversion || props.dire || props.piercing || props.reckless || loaded != null || hasPerShotAmmo || hasShotTrackedPoison;
  const fireOnly = Boolean(props.restriction);
  const noAtk = Boolean(stats.noAttackRoll);
  const summary = (fireOnly
   ? (options.map(option => option.label + (option.saveDC != null ? " DC " + option.saveDC : "")).join(" / ") || "No compatible firing mode")
   : noAtk
    ? ((stats.noAttackRollLabel || "No attack roll") + " · " + damageNotation(stats))
    : _weaponToHitDisplay(stats) + " to hit · " + damageNotation(stats)) + (stats.hasManualOverride ? " *" : "");
  if (loaded != null && useAttack) shortTags.push(loaded + "/" + reloadCap + " loaded");
  if (!usable) shortTags.push("Requires a free hand");
  if (perShotMissingReason) shortTags.push(perShotMissingReason);
  const wepBypassState = typeof hasElementRestrictionBypass === "function" && hasElementRestrictionBypass(session, "weapon", item.id || item.name, item.name, "state");
  const wepBypassRes = typeof hasElementRestrictionBypass === "function" && hasElementRestrictionBypass(session, "weapon", item.id || item.name, item.name, "resources");
  const effectiveUsable = usable || wepBypassState || wepBypassRes;
  const effectivePerShotMissing = wepBypassRes ? "" : perShotMissingReason;
  const wepOvBtn = _weaponOverrideButton(item.id || item.name, item.name, Boolean(stats.hasManualOverride), profile, session);
  if (wepOvBtn) extras.push(wepOvBtn);
  const wepRuleForIcon = typeof itemRule === "function" ? itemRule(item.name, item) : null;
  const wepClsForIcon = String(wepRuleForIcon?.proficiencyClassification || wepRuleForIcon?.classification || item?.classification || "").toLowerCase();
  const wepLeadingIcon = wepClsForIcon.includes("lightweapon") ? "lightsaber" : (wepClsForIcon.includes("blaster") ? "blaster" : "");
  actionEntry(action, item.name, [summary, ...shortTags].join(" · "), {
   leadingIcon: wepLeadingIcon || null,
   mode: fireOnly || noAtk || !effectiveUsable ? null : attackMode(session, stats, "action"),
   details: () => _openItemInfoLazy(item.name, item),
   onTextClick: event => showWeaponMathPopover(event.currentTarget, item.name, stats, profile, session, item),
   adjusted: Boolean(stats.hasManualOverride),
   extras: effectiveUsable ? extras : (wepOvBtn ? [wepOvBtn] : []),
   use: useAttack ? event => openWeaponAttack(event.currentTarget, profile, session, item, stats, "action", trackFirstAttack) : null,
   disabled: !effectiveUsable || (!wepBypassState && blocked) || !options.length || Boolean(effectivePerShotMissing),
   disabledTitle: !effectiveUsable ? "Requires a free hand" : (effectivePerShotMissing || "")
  });
  if (effectiveUsable && useAttack && loaded != null && loaded < reloadCap) {
   const noFreeHand = !stats.noFreeHandReload && !weaponHasFreeHand(session, item);
   const effectiveNoFreeHand = !wepBypassState && !wepBypassRes && noFreeHand;
   const stdAmmo = !stats.loadedAmmo ? stats.standardAmmo : null;
   const trackEq = typeof isEquipmentConsumptionTracked === "function" ? isEquipmentConsumptionTracked(session) : true;
   const ammoNeed = stdAmmo ? (stdAmmo.perShot ? Math.max(1, reloadCap - loaded) : 1) : 0;
   const ammoCarried = (stdAmmo && trackEq && typeof carriedInventoryCount === "function") ? carriedInventoryCount(session, stdAmmo.ammoName) : 0;
   const reloadMissingReason = (stdAmmo && trackEq && ammoCarried <= 0)
    ? ("Requires " + stdAmmo.ammoName + " (0 carried)")
    : "";
   const effectiveReloadMissing = wepBypassRes ? "" : reloadMissingReason;
   const ammoSpend = (stdAmmo && trackEq && ammoCarried > 0) ? Math.min(ammoNeed, ammoCarried) : 0;
   const loadTarget = (stdAmmo && trackEq && stdAmmo.perShot && ammoSpend > 0) ? Math.min(reloadCap, loaded + ammoSpend) : reloadCap;
   const reloadAmmoNote = ammoSpend > 0 ? (" · uses " + ammoSpend + " " + stdAmmo.ammoName) : "";
   const reloadZones = stats.reloadActionOnly ? [[action, "Action"]] : [[action, "Action"], [bonus, "Bonus action"]];
   for (const [zone, timing] of reloadZones) {
    const loadCountLabel = loadTarget < reloadCap ? ("Load " + (loadTarget - loaded) + " shots (to " + loadTarget + "/" + reloadCap + ")") : ("Load " + reloadCap + " shots");
    actionEntry(zone, "Reload " + item.name, effectiveNoFreeHand ? "Requires a free hand" : (effectiveReloadMissing ? (timing + " · " + effectiveReloadMissing) : (timing + " · " + loadCountLabel + reloadAmmoNote)), {
     use: () => {
      if (effectiveReloadMissing) return;
      update("Reloaded " + item.name + (ammoSpend > 0 ? (" (−" + ammoSpend + " " + stdAmmo.ammoName + ")") : ""), next => {
       const weapon = next.equipped.find(gear => gear.id === item.id && gear.equipped);
       if (weapon) setWeaponLoadedShots(weapon, stats.modalModeName, loadTarget);
       if (ammoSpend > 0 && typeof consumeInventoryItem === "function") {
        consumeInventoryItem(next, stdAmmo.ammoName, ammoSpend);
       }
      });
     },
     disabled: (!wepBypassState && blocked) || effectiveNoFreeHand || Boolean(effectiveReloadMissing),
     disabledTitle: effectiveNoFreeHand ? "Requires a free hand" : effectiveReloadMissing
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
   const hasCommandoProne = typeof resolveDefenseEffects === "function" && resolveDefenseEffects(profile, session).combatTraits.some(ct => ct.kind === "noProneCloseRangedDisadv");
   shortTags.push(hasCommandoProne ? "Commando: no Prone disadvantage within 30 ft" : "Prone: disadvantage within 30 ft");
  }
  const summary = _weaponToHitDisplay(stats) + " to hit · " + damageNotation(stats) + (stats.hasManualOverride ? " *" : "");
  const extras = [];
  const conjOvBtn = _weaponOverrideButton(cw.id, cw.name, Boolean(stats.hasManualOverride), profile, session);
  if (conjOvBtn) extras.push(conjOvBtn);
  const wepClsForIcon = String(wRule?.classification || "").toLowerCase();
  const wepLeadingIcon = wepClsForIcon.includes("lightweapon") ? "lightsaber" : (wepClsForIcon.includes("blaster") ? "blaster" : "");
  actionEntry(action, cw.name, [summary, ...shortTags].join(" · "), {
   leadingIcon: wepLeadingIcon || null,
   mode: attackMode(session, stats, "action"),
   details: ev => _openConjuredWeaponSource(wRule, cw.name, stats, ev?.currentTarget, profile, session),
   onTextClick: event => showWeaponMathPopover(event.currentTarget, cw.name, stats, profile, session, item),
   adjusted: Boolean(stats.hasManualOverride),
   extras,
   use: trackFirstAttack ? () => update("Used " + cw.name, next => recordWeaponAttack(next)) : null,
   disabled: blocked
  });
 }
 if (session.weaponAttackStarted) {
  actionEntry(freeTarget, "Start turn", "Reset first-attack tracking and end Defensive / Reckless", {
   useLabel: "Start turn",
   use: () => update("Started turn", startWeaponTurn)
  });
 }

 const unarmedOvBtn = _weaponOverrideButton("unarmed", "Unarmed strike", Boolean(unarmed.hasManualOverride), profile, session);
 actionEntry(action, "Unarmed strike", _weaponToHitDisplay(unarmed) + " to hit · " + damageNotation(unarmed) + (unarmed.hasManualOverride ? " *" : ""), {
  mode: attackMode(session, unarmed, "action"),
  details: () => showInfo("Unarmed strike", [["Attack", _weaponToHitDisplay(unarmed)], ["Damage", damageNotation(unarmed)]], "Instead of using a weapon to make a melee weapon attack, you can use an unarmed strike. On a hit, an unarmed strike deals kinetic damage equal to 1 + your Strength modifier (or your Martial Arts or species natural weapon die if higher). You are proficient with your unarmed strikes.", { ruleKind: "weapon", ruleKey: "unarmed" }),
  onTextClick: ev => showWeaponMathPopover(ev.currentTarget, "Unarmed strike", unarmed, profile, session),
  adjusted: Boolean(unarmed.hasManualOverride),
  extras: unarmedOvBtn ? [unarmedOvBtn] : [],
  use: trackFirstAttack ? () => update("Used unarmed strike", next => recordWeaponAttack(next)) : null,
  disabled: blocked
 });
 if (armor.shieldHasAnchor) {
  actionEntry(action, "Shield Anchor",
   armor.shieldAnchored ? ("Active · +" + armor.anchorCoverAC + " cover AC & Dexterity saves (no shield AC)") : "Action · Anchor for cover", {
    use: () => update(armor.shieldAnchored ? "Recovered anchored shield" : "Anchored shield", next => {
     const sh = next.equipped.find(i => i.equipped && equipmentGroup(itemRule(i.name, i)) === "shield");
     if (sh) {
      sh.anchored = !sh.anchored;
      if (sh.anchored) sh.interlocked = false;
     }
    }),
    pressed: armor.shieldAnchored,
    disabled: blocked,
    details: () => showInfo("Shield Anchor", [["Property", "Anchor"]], (typeof propertyRule === "function" && propertyRule("Anchor", "Shield")?.description) || "As an action, you can anchor a shield with the Anchor property to gain cover AC while relinquishing its normal shield AC bonus.")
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
     if (sh) sh.interlocked = !sh.interlocked;
    }),
    pressed: armor.shieldInterlocked,
    disabled: !armor.shieldInterlocked && reactBlocked,
    details: () => showInfo("Interlock Shields", [["Property", "Interlocking " + armor.shieldInterlockingVal]], (typeof propertyRule === "function" && propertyRule("Interlocking", "Shield")?.description) || "Reaction: interlock shields with an ally within 5 ft for bonus AC.")
   });
 }
 if (armor.shieldHasLambent) {
  actionEntry(bonus, "Lambent Shield Light",
   armor.shieldLambentActive
    ? "Active · Bright light 5 ft + dim light 5 ft (sight Stealth disadvantage)"
    : "Bonus action · Shed bright light 5 ft + dim light 5 ft", {
    use: () => update(armor.shieldLambentActive ? "Deactivated lambent shield light" : "Activated lambent shield light", next => {
     const sh = next.equipped.find(i => i.equipped && equipmentGroup(itemRule(i.name, i)) === "shield");
     if (sh) sh.lambentActive = !sh.lambentActive;
    }),
    pressed: armor.shieldLambentActive,
    disabled: blocked,
    details: () => showInfo("Lambent Shield Light", [["Property", "Lambent"]], (typeof propertyRule === "function" && propertyRule("Lambent", "Shield")?.description) || "Bonus action: activate or deactivate bright light (5 ft) and dim light (+5 ft).")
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
    details: () => showInfo("Imbalanced Shield", [["Property", "Imbalanced"]], (typeof propertyRule === "function" && propertyRule("Imbalanced", "Shield")?.description) || "When critically hit, you cannot take reactions and gain no shield AC against the next attack until the start of your next turn.")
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
     details: () => showInfo("Charging", [["Stored Charges", chStored + " / " + armor.chargingMax]], (typeof propertyRule === "function" && propertyRule("Charging", "Armor")?.description) || "Expend stored charges on your next melee weapon hit for additional same-type damage.")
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
   details: () => showInfo("Versatile Shield", [["Property", armor.shieldVersProp]], (typeof propertyRule === "function" && propertyRule("Versatile", "Shield")?.description) || "A shield with the Versatile property can be wielded with two hands for additional AC.")
  });
 }
 if (armor.spikedProp && !armor.shieldAnchored) {
  const spM = armor.spikedProp.match(/(\d+)d(\d+)/i);
  const spDice = spM ? spM[1] + "d" + spM[2] : "1d4";
  const strAtkMod = effectiveModifier(profile, session, "Strength", c);
  const strDmgMod = modifier(effectiveScores(profile, session).Strength);
  const cEff = typeof resolveCombatEffects === "function" ? resolveCombatEffects(profile, session) : { weaponRules: [] };
  const pEff = typeof resolveProficiencyEffects === "function" ? resolveProficiencyEffects(profile, session) : { weapons: [] };
  const hasImprovProf = Boolean(
   (cEff.weaponRules || []).some(wr => wr.kind === "improvisedShield" && wr.params?.proficient)
   || (pEff.weapons || []).some(w => normalizeName(w.target).includes("improvised"))
  );
  const baseImprovDie = (cEff.weaponRules || []).map(wr => wr.params?.improvisedDie).find(Boolean) || "1d4";
  const impStepMap = { "1d4": "1d6", "1d6": "1d8", "1d8": "2d4" };
  const impDice = impStepMap[baseImprovDie] || "1d6";
  const atkBonus = strAtkMod + (hasImprovProf ? profile.proficiency : 0);
  actionEntry(action, "Spiked Shield (Improvised)",
   signed(atkBonus) + " to hit · " + impDice + (strDmgMod ? signed(strDmgMod) : "") + " kinetic · Shove/trip: " + spDice + (strDmgMod ? signed(strDmgMod) : "") + " kinetic", {
    mode: attackMode(session, {melee: true, ability: "Strength", armorPenalty: armor.nonproficient}, "action"),
    details: () => showInfo("Spiked Shield", [["Property", armor.spikedProp], ["Improvised Die", impDice + " (stepped up)"], ["Shove / Trip Rider", spDice + (strDmgMod ? signed(strDmgMod) : "") + " kinetic"]], (typeof propertyRule === "function" && propertyRule(armor.spikedProp, "Shield")?.description) || "Shove or trip deals spiked damage + Strength modifier kinetic; improvised weapon damage increases by one step.")
   });
 }
}

function renderPowerCastingActions(profile, session, ctx) {
 const c0 = _resolveActionsRenderContext(profile, session, ctx);
 if (!c0 || typeof knownPowerRecords !== "function") return;
 const { zones: { action, bonus, reaction, freeTarget }, blocked, canReactNow, casting } = c0;
 {
  const allPowers = knownPowerRecords(profile);
  const actionPowers = allPowers.filter(p => p.castingPeriod === "Action");
  const bonusPowers = allPowers.filter(p => p.castingPeriod === "BonusAction");
  const reactionPowers = allPowers.filter(p => p.castingPeriod === "Reaction");
  const specialPowers = allPowers.filter(p => typeof isLongerOrSpecialCastingPeriod === "function" ? isLongerOrSpecialCastingPeriod(p) : !["Action", "BonusAction", "Reaction"].includes(p.castingPeriod));
  const _powerAtkDice = typeof resolveActivePowerAttackBonusDice === "function"
   ? resolveActivePowerAttackBonusDice(profile, session).dice
   : [];
  const _fmtPowerAtk = (num) => (typeof formatToHitDisplay === "function" && _powerAtkDice.length)
   ? formatToHitDisplay(num, _powerAtkDice)
   : signed(num);
  const castSummary = [];
  if (casting.hasForce) castSummary.push("Force DC " + casting.forceDC + " · " + _fmtPowerAtk(casting.forceAttack));
  if (casting.hasTech) castSummary.push("Tech DC " + casting.techDC + " · " + _fmtPowerAtk(casting.techAttack));

  const _activeCastSurf = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null;
  const _canSurfaceCast = !_activeCastSurf || _activeCastSurf.hostAdapter?.allowMutation !== false || typeof _activeCastSurf.hostAdapter?.onCastPower === "function";
  const _triggerSurfaceCast = (filterKey, triggerEl) => {
   if (_activeCastSurf && typeof _activeCastSurf.hostAdapter?.onCastPower === "function") {
    return _activeCastSurf.hostAdapter.onCastPower(filterKey, triggerEl, {
     profile: _activeCastSurf.profile,
     session: _activeCastSurf.session,
     handle: _activeCastSurf.handle
    });
   }
   if (_activeCastSurf && !_activeCastSurf.hostAdapter?.allowMutation) return;
   if (typeof openCastChooser === "function") openCastChooser(filterKey, triggerEl);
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
   const liveCast = (_castAct && typeof castingStats === "function")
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
   const grantedByName = typeof resolveGrantedPowers === "function"
    ? (resolveGrantedPowers(effProfile, effSession).byName || new Map())
    : new Map();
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
       if (typeof createRuleLink === "function") {
        li.append(createRuleLink(p.name, { kind: "power", name: p.name }, { profile: effProfile, session: effSession, push: true }));
       } else {
        appendText(li, "strong", p.name);
       }
       const lvl = p.level ? "L" + p.level : "At-will";
       const cost = p.level ? powerPointCost(p.level) + " points" : "";
       const castTimeText = filterKey === "Special"
        ? (typeof normalizeLongerCastingTimeLabel === "function" ? normalizeLongerCastingTimeLabel(p) : (p.castingPeriodText || p.castingPeriod || "Special"))
        : "";
       const conc = p.concentration ? "Concentration" : "";
       const metaParts = [p.type, lvl, cost, castTimeText, conc].filter(Boolean);
       li.append(document.createTextNode(" (" + metaParts.join(" · ") + ")"));
       const gp = grantedByName.get(normalizeName(p.name));
       const gpSources = Array.isArray(gp?.sources) ? gp.sources.filter(Boolean) : [];
       if (gpSources.length && typeof renderSourceLinks === "function") {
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
   const hlcMinAct = typeof highLevelCastingMinLevel === "function" ? highLevelCastingMinLevel(profile, session, casting) : 6;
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
  const effectiveBonusPowers = typeof filteredCastPowers === "function" ? filteredCastPowers(profile, "BonusAction", session) : bonusPowers;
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
  if (specialPowers.length) {
   const longerInfo = typeof summarizeLongerCastingTimes === "function"
    ? summarizeLongerCastingTimes(specialPowers)
    : { timingLabel: "Longer casting time", summary: specialPowers.length + " known · " + specialPowers.map(p => p.name).join(", ") };
   actionEntry(freeTarget, "Longer Casting Time Powers", longerInfo.summary, {
    use: _canSurfaceCast ? (event => _triggerSurfaceCast("Special", event.currentTarget)) : null,
    disabled: blocked,
    details: () => showCastingTimingInfo(
     "Longer Casting Time Powers",
     longerInfo.timingLabel,
     specialPowers,
     "Powers with casting times longer than 1 action (1 minute, 10 minutes, 1 hour) or special casting requirements. Casting a power with a longer casting time requires spending your action each turn and maintaining concentration until complete (if broken, the power fails without spending Force or Tech Points).",
     "Special",
     blocked
    )
   });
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
 if (traits.isBerserker && _bersLvl >= 2) {
  actionEntry(freeTarget, "Reckless Attack", session.reckless ? "Active · Advantage on Strength melee attacks · incoming advantage" : "Free on first attack of turn", {
   use: () => update(session.reckless ? "Cleared Reckless Attack" : "Enabled Reckless Attack", next => { next.reckless = !next.reckless; }),
   pressed: Boolean(session.reckless),
   disabled: blocked,
   details: ev => {
    if (typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: "Reckless Attack", className: "Berserker" }, ev?.currentTarget || null, { extraFacts: [["Timing", "No action (on first attack of turn)"]] })) return;
    showInfo("Reckless Attack", [["Timing", "No action (on first attack of turn)"]], classRule(profile, "Reckless Attack"));
   }
  });
 }
 const effRageMax = typeof effectiveRageStats === "function" ? effectiveRageStats(profile, session).rageMax : (profile.rageMax || 0);
 if (traits.isBerserker && effRageMax) {
  const allowsHeavyRage = Boolean(typeof resolveDefenseEffects === "function" && resolveDefenseEffects(profile, session).combatTraits.some(ct => ct.kind === "rageInHeavyArmor"));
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
    if (typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: "Rage", className: "Berserker" }, ev?.currentTarget || null, { extraFacts: resFact })) return;
    showInfo("Rage", resFact, classRule(profile, "Rage"));
   }
  });
  const frenzyTrait = typeof collectCharacterEffects === "function"
   ? collectCharacterEffects(profile, session).find(e => e.type === "combatTrait" && e.frenzyRage)
   : null;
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
     if (typeof openRuleElement === "function" && openRuleElement({ kind: "archetypeFeature", name: "Frenzy", archetype: frenzySrc, className: "Berserker" }, ev?.currentTarget || null)) return;
     showInfo("Frenzy", [["Source", frenzySrc]], approachRule(profile, session, "Frenzy"));
    }
   });
  }
  if (profile.leapMax && !(typeof hasClassOption === "function" && hasClassOption(profile, session, "Fyrnock's Instinct"))) {
   const hideUnavail = typeof getHideUnavailableConditionalActions === "function" ? getHideUnavailableConditionalActions() : true;
   const leapBypassState = _combatActionBypass(session, "classOption", "Fyrnock's Instinct", "Fyrnock's Leap", "state") || _combatActionBypass(session, "action", "Fyrnock’s Leap", "Fyrnock's Leap", "state");
   const leapBypassRes = _combatActionBypass(session, "classOption", "Fyrnock's Instinct", "Fyrnock's Leap", "resources") || _combatActionBypass(session, "action", "Fyrnock’s Leap", "Fyrnock's Leap", "resources");
   if (raging || leapBypassState || !hideUnavail) {
    const lMax = profile.leapMax;
    const lRem = Math.max(0, lMax - (spent.leap || 0));
    const strDmg = Math.max(0, modifier(effectiveScores(profile, session).Strength));
    const reqCue = (!raging && !leapBypassState) ? "Requires Rage" : "";
    const leapExtras = [];
    if (reqCue) {
     const reqPill = document.createElement("span");
     reqPill.className = "actionReqPill";
     reqPill.textContent = reqCue;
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
  const kcLvl = typeof multiclassScaledLevel === "function" ? multiclassScaledLevel(profile, session, "Sentinel", "Kinetic Combat") : (profile.level || 1);
  const kcStep = kcLvl > 0 ? (classRecord("Sentinel")?.levelChanges?.[String(Math.min(20, kcLvl))] || step) : step;
  const kcDie = kcStep["Kinetic Combat"] || step["Kinetic Combat"] || "1d4";
  const fesRules = classRule(profile, "Force-Empowered Self");
  const lcScores = effectiveScores(profile, session);
  const defUp = actionUpgradeNotes(profile, session, ["Force-Empowered Self", "Force-Empowered Self: Deflection"]);
  const dsUp = actionUpgradeNotes(profile, session, ["Force-Empowered Self", "Force-Empowered Self: Double Strike"]);
  const stUp = actionUpgradeNotes(profile, session, ["Force-Empowered Self", "Force-Empowered Self: Slow Time"]);
  const openFesDetails = (subTitle, timingLabel) => {
   const extraFacts = [["Timing", timingLabel], ["Cost", "1 Force Point"], ["Cadence", "Once per round"], ["Die", kcDie]];
   if (typeof openRuleElement === "function") {
    openRuleElement({ kind: "classFeature", name: "Force-Empowered Self", className: "Sentinel" }, {
     title: subTitle,
     extraFacts,
     profile,
     session
    });
   } else {
    showInfo(subTitle, extraFacts, fesRules);
   }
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
  actionEntry(freeTarget, "Double Strike", dsText, {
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
  if (_sentLvl >= 15) {
   const eeCtx = typeof resolveForceCastingContext === "function"
    ? resolveForceCastingContext(profile, session, { alignment: "Universal" })
    : null;
   const eeMod = Math.max(1, eeCtx ? eeCtx.mod : Math.max(modifier(lcScores.Wisdom), modifier(lcScores.Charisma)));
   const eeAb = eeCtx?.ability || (modifier(lcScores.Wisdom) >= modifier(lcScores.Charisma) ? "Wisdom" : "Charisma");
   const eeBypassRes = _combatActionBypass(session, "classFeature", "Enlightened Evasion", "Enlightened Evasion", "resources");
   actionEntry(freeTarget, "Enlightened Evasion", "On saving throw (2 Force Points) · +" + eeMod + " to save; 0 damage on pass, half on fail", {
    use: () => update("Enlightened Evasion (2 Force Points, +" + eeMod + " save)", next => {
     spendForcePoints(next, 2);
    }),
    resourceExhausted: casting.forceTotalRemaining < 2,
    bypassResources: eeBypassRes,
    disabled: (!_combatActionBypass(session, "classFeature", "Enlightened Evasion", "Enlightened Evasion", "state") && blocked) || (!eeBypassRes && casting.forceTotalRemaining < 2),
    details: () => {
     const eeFacts = [["Timing", "When forced to make a saving throw"], ["Cost", "2 Force Points"], ["Bonus", "+" + eeMod + " (" + eeAb + ")"]];
     if (typeof openRuleElement === "function") {
      openRuleElement({ kind: "classFeature", name: "Enlightened Evasion", className: "Sentinel" }, { extraFacts: eeFacts, profile, session });
     } else {
      showInfo("Enlightened Evasion", eeFacts, classRule(profile, "Enlightened Evasion"));
     }
    }
   });
  }
 }

 if (traits.isConsular && _consLvl >= 2) {
   const shieldRes = characterResources(profile, session).find(r => r.id === "forceShield");
  const shieldOn = hasEffect("Force Shield");
  const scores = effectiveScores(profile, session);
  const _fsCtx = typeof resolveForceCastingContext === "function"
   ? resolveForceCastingContext(profile, session, { alignment: "Universal" })
   : null;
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
     if (typeof runCrossFeatureTriggers === "function") runCrossFeatureTriggers("Force Shield", null);
    }
   },
   pressed: shieldOn,
   resourceExhausted: !(shieldRes?.value > 0),
   bypassResources: _combatActionBypass(session, "classFeature", "Force Shield", "Force Shield", "resources"),
   disabled: (!_combatActionBypass(session, "classFeature", "Force Shield", "Force Shield", "state") && !canReactNow) || (!shieldOn && !_combatActionBypass(session, "classFeature", "Force Shield", "Force Shield", "resources") && !(shieldRes?.value > 0)),
   details: () => {
    const facts = [["Timing", "Reaction"], ["AC bonus", "+" + shieldBonus]];
    if (typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: "Force Shield", className: "Consular" }, { extraFacts: facts, profile, session })) return;
    showInfo("Force Shield", facts, classRule(profile, "Force Shield"));
   }
  });
 }

 if (traits.sneakAttack) {
  actionEntry(freeTarget, "Sneak Attack", "Once per turn on hit (finesse or ranged weapon) · +" + traits.sneakAttack, {
   details: () => {
    const facts = [["Timing", "Free trigger (once per turn on hit)"], ["Damage", traits.sneakAttack]];
    if (typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: "Sneak Attack", className: "Operative" }, { extraFacts: facts, profile, session })) return;
    showInfo("Sneak Attack", facts, classRule(profile, "Sneak Attack"));
   }
  });
 }
 if (traits.isOperative && _opLvl >= 2) {
  const hiddenOn = hasEffect("Hidden");
  const econInfo = typeof resolveActionEconomyInfo === "function" ? resolveActionEconomyInfo(profile, session) : null;
  const bonusNames = (econInfo?.bonusUpgrades || []).map(u => u.name);
  const optList = bonusNames.length ? bonusNames : ["Dash", "Disengage", "Hide"];
  const optSummary = optList.join(", ");
  actionEntry(bonus, "Cunning Action · Hide", hiddenOn ? ("Active · Hidden · Bonus: " + optSummary) : ("Bonus: " + optSummary), {
   use: () => toggleNamedEffect("Hidden", "Cunning Action"),
   pressed: hiddenOn,
   disabled: blocked,
   details: () => {
    const facts = [["Timing", "Bonus action"], ["Available bonus actions", optSummary]];
    if (typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: "Cunning Action", className: "Operative" }, { extraFacts: facts, profile, session })) return;
    showInfo("Cunning Action", [["Source", "Operative 2"], ...facts], classRule(profile, "Cunning Action"));
   }
  });
 }
 if (traits.isOperative && _opLvl >= 5) {
  actionEntry(reaction, "Uncanny Dodge", "Halve incoming attack damage from an attacker you can see", {
   disabled: !canReactNow,
   details: () => {
    const facts = [["Timing", "Reaction"]];
    if (typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: "Uncanny Dodge", className: "Operative" }, { extraFacts: facts, profile, session })) return;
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
  const gdnTraits = typeof resolveDefenseEffects === "function" ? (resolveDefenseEffects(profile, session).combatTraits || []) : [];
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
   actionEntry(action, "Channel the Force · Cause Harm", cfLeft + "/" + cfMax + " (short rest) · 60 ft · Constitution save DC " + cfDC + " · " + causeDmg + " " + causeDmgType + " (half on pass)", {
    use: () => update("Channel the Force · Cause Harm (" + causeDmg + " " + causeDmgType + ")", next => { next.spent.channelForce = cfMax > 0 ? Math.min(cfMax, (next.spent.channelForce || 0) + 1) : ((next.spent.channelForce || 0) + 1); }),
    resourceExhausted: cfLeft <= 0,
    bypassResources: _combatActionBypass(session, "classFeature", "Channel the Force", "Channel the Force · Cause Harm", "resources"),
    disabled: (!_combatActionBypass(session, "classFeature", "Channel the Force", "Channel the Force · Cause Harm", "state") && blocked) || (!_combatActionBypass(session, "classFeature", "Channel the Force", "Channel the Force · Cause Harm", "resources") && cfLeft <= 0),
    details: () => {
     const facts = [["Uses", cfLeft + "/" + cfMax + " (short rest)"], ["Save DC", "Constitution DC " + cfDC], ["Damage", causeDmg + " " + causeDmgType + " (half on pass)"]];
     if (typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: "Channel the Force", className: "Guardian" }, { extraFacts: facts, profile, session })) return;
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
     dialog.showModal();
    },
    resourceExhausted: cfLeft <= 0,
    bypassResources: _combatActionBypass(session, "classFeature", "Channel the Force", "Channel the Force · Lend Aid", "resources"),
    disabled: (!_combatActionBypass(session, "classFeature", "Channel the Force", "Channel the Force · Lend Aid", "state") && blocked) || (!_combatActionBypass(session, "classFeature", "Channel the Force", "Channel the Force · Lend Aid", "resources") && cfLeft <= 0),
    details: () => {
     const facts = [["Uses", cfLeft + "/" + cfMax + " (short rest)"], ["Healing", aidHeal + " HP (Guardian level + Wisdom modifier, minimum +1)"]];
     if (typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: "Channel the Force", className: "Guardian" }, { extraFacts: facts, profile, session })) return;
     showInfo("Channel the Force · Lend Aid", facts, classRule(profile, "Channel the Force"));
    }
   });
  }
  if (_gdnLvl >= 2) {
   const fsLvl = typeof multiclassScaledLevel === "function" ? multiclassScaledLevel(profile, session, "Guardian", "Focused Strikes") : _gdnLvl;
   const fsStep = fsLvl > 0 ? (classRecord("Guardian")?.levelChanges?.[String(Math.min(20, fsLvl))] || step) : step;
   const fesMaxStr = fsStep["Focused Strikes"] || step["Focused Strikes"] || "2d8";
   const fesMaxDice = Math.max(2, parseNumericStat(fesMaxStr) || 2);
   const fesBypassRes = _combatActionBypass(session, "classFeature", "Force-Empowered Strikes", "Force-Empowered Strikes", "resources");
   const fesSpendCap = fesBypassRes ? fesMaxDice : Math.min(fesMaxDice, casting.forceTotalRemaining);
   const hasBrutalStrikes = typeof resolveDefenseEffects === "function" && (resolveDefenseEffects(profile, session).combatTraits || []).some(ct => ct.kind === "brutalStrikes");
   const fesSuffix = hasBrutalStrikes ? " · min 3/d8 · +2 temp HP/point" : "";
   actionEntry(freeTarget, "Force-Empowered Strikes", "On melee hit (no action) · 1–" + fesMaxDice + " Force points · +1d8 per point (maximum " + fesMaxStr + ")" + fesSuffix, {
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
     if (typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: "Force-Empowered Strikes", className: "Guardian" }, { extraFacts: facts, profile, session })) return;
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
     if (typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: "Cleansing Touch", className: "Guardian" }, { extraFacts: facts, profile, session })) return;
     showInfo("Cleansing Touch", facts, classRule(profile, "Cleansing Touch"));
    }
   });
  }
  if (_gdnLvl >= 3) {
   const myAuras = ownedClassOptions(profile, session).filter(o => o.poolName === "Guardian Auras");
   const conscious = !c.unconscious && !c.dead;
   const gdnStep = typeof classLevelStepFor === "function" ? classLevelStepFor(profile, "Guardian") : step;
   const radius = gdnStep["Aura Radius"] || "5 ft.";
     if (myAuras.length) {
    const auraNames = myAuras.map(o => o.name).join(", ");
    actionEntry(freeTarget, "Guardian Auras (" + radius + ")", (conscious ? "Passive · Always active while conscious · " : "Suppressed (unconscious) · ") + auraNames, {
     details: () => {
      const auraLinks = typeof renderSourceLinks === "function"
       ? renderSourceLinks(myAuras.map(o => ({ label: o.name, source: { kind: "classOption", name: o.name } })), { separator: ", ", push: true, profile, session })
       : auraNames;
      const facts = [["Radius", radius], ["Active Auras", auraLinks]];
      if (typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: "Guardian Aura", className: "Guardian" }, { extraFacts: facts, profile, session })) return;
      showInfo("Guardian Auras", [["Radius", radius], ["Active Auras", auraNames]], myAuras.map(o => o.name + ": " + o.description).join("\n\n"));
     }
    });
   }
  }
 }

 if (traits.isFighter) {
  const swRes = characterResources(profile, session).find(r => r.id === "secondWind");
  const swLvl = typeof multiclassScaledLevel === "function" ? multiclassScaledLevel(profile, session, "Fighter", "Second Wind") : (profile.level || 1);
  actionEntry(bonus, "Second Wind", (swRes?.value || 0) + "/" + (swRes?.max || 1) + " (short rest) · Heal 1d10 + " + swLvl, {
   use: event => openSecondWindDialog(event.currentTarget),
   resourceExhausted: !(swRes?.value > 0),
   bypassResources: _combatActionBypass(session, "classFeature", "Second Wind", "Second Wind", "resources"),
   disabled: (!_combatActionBypass(session, "classFeature", "Second Wind", "Second Wind", "state") && blocked) || (!_combatActionBypass(session, "classFeature", "Second Wind", "Second Wind", "resources") && !(swRes?.value > 0)),
   details: ev => {
    const facts = [["Timing", "Bonus action"], ["Recharge", "Short or long rest"]];
    if (typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: "Second Wind", className: "Fighter" }, ev?.currentTarget || null, { extraFacts: facts })) return;
    showInfo("Second Wind", facts, classRule(profile, "Second Wind"));
   }
  });
  if (_figLvl >= 2) {
   const asRes = characterResources(profile, session).find(r => r.id === "actionSurge");
   const asMax = asRes?.max || 1;
   actionEntry(freeTarget, "Action Surge", "No action · " + (asRes?.value || 0) + "/" + asMax + " (short rest) · Take one additional action" + (asMax >= 2 ? " (max once per turn)" : ""), {
    use: () => update("Used Action Surge", next => { next.spent.actionSurge = asMax > 0 ? Math.min(asMax, (next.spent.actionSurge || 0) + 1) : ((next.spent.actionSurge || 0) + 1); }),
    resourceExhausted: !(asRes?.value > 0),
    bypassResources: _combatActionBypass(session, "classFeature", "Action Surge", "Action Surge", "resources"),
    disabled: (!_combatActionBypass(session, "classFeature", "Action Surge", "Action Surge", "state") && blocked) || (!_combatActionBypass(session, "classFeature", "Action Surge", "Action Surge", "resources") && !(asRes?.value > 0)),
    details: ev => {
     const facts = [["Timing", "No action required"], ["Recharge", "Short or long rest"]];
     if (typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: "Action Surge", className: "Fighter" }, ev?.currentTarget || null, { extraFacts: facts })) return;
     showInfo("Action Surge", facts, classRule(profile, "Action Surge"));
    }
   });
  }
  if (_figLvl >= 9) {
   const indRes = characterResources(profile, session).find(r => r.id === "indomitable");
   actionEntry(freeTarget, "Indomitable", "On failed save (no action) · " + (indRes?.value || 0) + "/" + (indRes?.max || 1) + " (long rest) · Reroll save (must use new roll)", {
    use: () => update("Used Indomitable", next => { const indMax = indRes?.max || 1; next.spent.indomitable = Math.min(indMax, (next.spent.indomitable || 0) + 1); }),
    resourceExhausted: !(indRes?.value > 0),
    bypassResources: _combatActionBypass(session, "classFeature", "Indomitable", "Indomitable", "resources"),
    disabled: !_combatActionBypass(session, "classFeature", "Indomitable", "Indomitable", "resources") && !(indRes?.value > 0),
    details: ev => {
     const facts = [["Timing", "No action (on failed save)"], ["Recharge", "Long rest"]];
     if (typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: "Indomitable", className: "Fighter" }, ev?.currentTarget || null, { extraFacts: facts })) return;
     showInfo("Indomitable", facts, classRule(profile, "Indomitable"));
    }
   });
  }
 }

 if (traits.isMonk) {
  const focusRes = characterResources(profile, session).find(r => r.id === "focus");
  const focusLeft = focusRes?.value || 0;
  const focusMax = focusRes?.max || 0;
  const maActive = typeof monkMartialArtsActive === "function" ? monkMartialArtsActive(profile, session, traits) : true;
  const maDieLabel = "d" + (traits.martialArtsDie || 4);
  const mScores = effectiveScores(profile, session);
  const focusAb = typeof monkFocusAbility === "function" ? monkFocusAbility(profile, session, true) : "Wisdom";
  const focusDC = typeof focusStats === "function" ? focusStats(profile, session).focusDC : (8 + (profile.proficiency || 2) + modifier(mScores[focusAb]));
  const isL11 = _mnkLvl >= 11;
  const openMonkFeature = (featName, facts, fallbackTitle, fallbackRule) => {
   if (typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: featName, className: "Monk" }, { extraFacts: facts, profile, session })) return;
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
  if (_mnkLvl >= 5) {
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
  if (typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: featName, className: "Scout" }, { extraFacts, profile, session })) return;
  showInfo(fallbackTitle, extraFacts, classRule("Scout", featName));
 };
 if (traits.rangersQuarry) {
  const quarryOn = hasEffect("Ranger’s Quarry") || hasEffect("Ranger's Quarry");
  const rqLvl = traits.isScout && typeof multiclassScaledLevel === "function" ? multiclassScaledLevel(profile, session, "Scout", "Ranger's Quarry") : (profile.level || 1);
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
    use: () => toggleNamedEffect("Ranger’s Quarry", "+1" + traits.rangersQuarry + " (once per turn)", quarryMeta),
    pressed: quarryOn,
    disabled: !canReactNow,
    details: () => openScoutFeature("Ranger's Quarry", [["Timing", "Reaction (Scout 5+)"], ["Range", "120 ft"], ["Duration", quarryDur]], "Ranger’s Quarry (Reaction)")
   });
  }
 }
 if (traits.isScout && _sctLvl >= 10) {
  const hiddenOn = hasEffect("Hidden");
  actionEntry(bonus, "Commando · Hide / Dash", hiddenOn ? "Active · Hidden (motionless: −10 enemy Perception)" : "Dash or Hide (motionless Hide: −10 enemy Perception until start of next turn)", {
   use: () => toggleNamedEffect("Hidden", "Commando · motionless Hide: −10 enemy Perception", {
    source: { kind: "classFeature", name: "Commando", className: "Scout" },
    durationSpec: { anchor: "startOfOwnNextTurn" }
   }),
   pressed: hiddenOn,
   disabled: blocked,
   details: () => openScoutFeature("Commando", [["Source", "Scout 10"], ["Timing", "Bonus action"], ["Duration", "Until start of your next turn (motionless Hide)"]], "Commando")
  });
 }
 if (traits.isEngineer || step["Potent Aptitude"]) {
  const paRes = characterResources(profile, session).find(r => r.id === "potentAptitude");
  const paMax = paRes?.max || 2;
  const paLeft = paRes?.value || 0;
  const paLvl = traits.isEngineer && typeof multiclassScaledLevel === "function" ? multiclassScaledLevel(profile, session, "Engineer", "Potent Aptitude") : (profile.level || 1);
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
    if (typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: "Potent Aptitude", className: "Engineer" }, { extraFacts: facts, profile, session })) return;
    showInfo("Potent Aptitude", facts, classRule(profile, "Potent Aptitude"));
   }
  });
  if (traits.isEngineer && _engLvl >= 20) {
   actionEntry(freeTarget, "Tech Mastery", paLeft === 0
    ? "On initiative (0 Potent Aptitude left) · Regain 1 use"
    : "On initiative with 0 uses left · Regain 1 Potent Aptitude (" + paLeft + "/" + paMax + " remaining)", {
    useLabel: "Regain 1",
    use: () => update("Tech Mastery · Regained 1 Potent Aptitude", next => {
     next.spent.potentAptitude = Math.max(0, (next.spent.potentAptitude || 0) - 1);
    }),
    disabled: !_combatActionBypass(session, "classFeature", "Tech Mastery", "Tech Mastery", "resources") && paLeft > 0,
    details: () => {
     const facts = [["Timing", "When rolling initiative with 0 Potent Aptitude uses left"]];
     if (typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: "Tech Mastery", className: "Engineer" }, { extraFacts: facts, profile, session })) return;
     showInfo("Tech Mastery", facts, classRule(profile, "Tech Mastery"));
    }
   });
  }
 }
 if (traits.isScholar) {
  const caActiveMode = typeof getActiveCriticalAnalysisTargetMode === "function"
   ? getActiveCriticalAnalysisTargetMode(session)
   : (hasEffect("Critical Analysis") ? "hostile" : "");
  const caOn = Boolean(caActiveMode);
  const caModes = typeof resolveCriticalAnalysisTargetModes === "function"
   ? resolveCriticalAnalysisTargetModes(profile, session)
   : ["hostile", "ally", "self"];
  const caLabelOf = m => (typeof CA_TARGET_MODE_LABELS !== "undefined" && CA_TARGET_MODE_LABELS[m])
   ? CA_TARGET_MODE_LABELS[m]
   : (m ? (m.charAt(0).toUpperCase() + m.slice(1)) : "");
  const scScores = effectiveScores(profile, session);
  const caAbNow = typeof scholarCriticalAnalysisAbility === "function" ? scholarCriticalAnalysisAbility(profile, session) : "Intelligence";
  const caModNow = modifier(scScores[caAbNow]);
  const caAlliesNow = Math.max(1, caModNow);
  const caDefEff = typeof resolveDefenseEffects === "function" ? resolveDefenseEffects(profile, session) : null;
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
   const btn = document.createElement("button");
   btn.type = "button";
   btn.className = "swActionUseBtn";
   btn.textContent = lbl;
   btn.dataset.caMode = m;
   btn.disabled = Boolean(blocked);
   btn.setAttribute("aria-pressed", String(isModeActive));
   btn.setAttribute("aria-label", isModeActive
    ? ("End Critical Analysis (" + lbl + ")")
    : ("Critical Analysis: " + lbl + " target"));
   btn.addEventListener("click", () => {
    const _act = _ca(); if (!_act) return;
    const curMode = typeof getActiveCriticalAnalysisTargetMode === "function"
     ? getActiveCriticalAnalysisTargetMode(_act.session)
     : ((_act.session.effects || []).some(e => normalizeName(e.name) === "critical analysis") ? "hostile" : "");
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
    if (typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: "Critical Analysis", className: "Scholar" }, { extraFacts: facts, profile, session })) return;
    showInfo("Critical Analysis", [["Source", "Scholar"], ...facts], classRule(profile, "Critical Analysis"));
   }
  });
  if (_schLvl >= 2) {
   const saRes = characterResources(profile, session).find(r => r.id === "sageAdvice");
   const hasCleverApps = typeof resolveDefenseEffects === "function" && (resolveDefenseEffects(profile, session).combatTraits || []).some(ct => ct.kind === "sageAdviceImprovised");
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
     if (typeof characterProficiencies === "function") {
      for (const entry of (characterProficiencies(profile, session).tools || [])) _addConcreteTool(entry?.name);
     }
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
     if (typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: "Sage Advice", className: "Scholar" }, { extraFacts: facts, profile, session })) return;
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
    if (typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: "Stillness of Mind", className: "Monk" }, { extraFacts: facts, profile, session })) return;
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
    if (typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: "Empty Body", className: "Monk" }, { extraFacts: facts, profile, session })) return;
    showInfo("Empty Body", facts, classRule(profile, "Empty Body") || "Spend 4 Focus Points as an action to become Invisible for 1 minute and gain resistance to all damage except force damage.");
   }
  });
 }
}

function renderConsumableActions(profile, session, ctx) {
 const c0 = _resolveActionsRenderContext(profile, session, ctx);
 if (!c0) return;
 const { zones: { action, bonus, reaction }, equipped, blocked, canReactNow } = c0;
 const _consCombatEff = typeof resolveCombatEffects === "function" ? resolveCombatEffects(profile, session) : null;
 const _consResEff = typeof resolveResourceEffects === "function" ? resolveResourceEffects(profile, session) : null;
 const _consRuleEff = typeof resolveConsumableRules === "function" ? resolveConsumableRules(profile, session) : null;
 const _traumakitEnhList = _consRuleEff?.traumakitEnhancements || [];
 const _medBonusUpg = (_consResEff?.actionUpgrades || []).find(u => normalizeName(u.targetAction) === "use traumakit or medpac" && u.newZone === "bonus");
 const _expBonusUpg = (_consResEff?.actionUpgrades || []).find(u => normalizeName(u.targetAction) === "throw grenades and set mines" && u.newZone === "bonus");
 const _grenadeBonusUpg = (_consResEff?.actionUpgrades || []).find(u => normalizeName(u.targetAction) === "throw grenades" && u.newZone === "bonus");
 const _expReactUpg = (_consResEff?.actionUpgrades || []).find(u => normalizeName(u.targetAction) === "throw grenades and set mines" && u.newZone === "reaction");
 const _hasExpReaction = Boolean(_expReactUpg && typeof hasBonusAction === "function" && hasBonusAction(profile, session, "throw grenades and set mines", _expReactUpg.source?.name || ""));
 const _hasExpBonus = Boolean(_expBonusUpg || (typeof hasBonusAction === "function" && hasBonusAction(profile, session, "throw grenades and set mines")));
 const _poisonBonusUpg = (_consResEff?.actionUpgrades || []).find(u => normalizeName(u.targetAction) === "apply poison" && u.newZone === "bonus");
 const _poisonReactUpg = (_consResEff?.actionUpgrades || []).find(u => normalizeName(u.targetAction) === "apply poison" && u.newZone === "reaction");
 const _hasPoisonReaction = Boolean(_poisonReactUpg && typeof hasBonusAction === "function" && hasBonusAction(profile, session, "apply poison", _poisonReactUpg.source?.name || ""));
 const _hasPoisonBonus = Boolean(_poisonBonusUpg || (typeof hasBonusAction === "function" && hasBonusAction(profile, session, "apply poison")));
 const _hasExplosiveMax1 = Boolean(_consCombatEff?.critMods?.some(cm => String(cm.scope || "").toLowerCase() === "explosive" && Array.isArray(cm.maxDamageOnSaveRoll)));
 const _hasPoisonMax1 = Boolean(_consCombatEff?.critMods?.some(cm => String(cm.scope || "").toLowerCase() === "poison" && Array.isArray(cm.maxDamageOnSaveRoll)));
 const _hasCanisterMax1 = Boolean(_consCombatEff?.critMods?.some(cm => String(cm.scope || "").toLowerCase() === "canister" && Array.isArray(cm.maxDamageOnSaveRoll)));
 const _hasCanisterMastery = Boolean(_consCombatEff?.attackDamageMods?.some(am => String(am.scope || "").toLowerCase() === "canister" && am.tradeoff));
 const _hasExplosivesMastery = Boolean(_consCombatEff?.attackDamageMods?.some(am => String(am.scope || "").toLowerCase() === "explosive" && am.tradeoff));
 const _hasPoisonerMastery = Boolean(_consCombatEff?.attackDamageMods?.some(am => String(am.scope || "").toLowerCase() === "poison" && am.tradeoff));
 const _consScores = effectiveScores(profile, session);
 const _canisterDcInt = 8 + (profile.proficiency || 2) + modifier(_consScores.Intelligence);
 const _expStrMod = modifier(_consScores.Strength || 10);
 const combatConsumables = equipped.filter(item => !item.stored && consumableSpec(itemRule(item.name, item))?.combat === "action");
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
  const areaNotProf = Boolean(spec?.areaAmmo?.proficiencyWeapon && typeof isWeaponProficient === "function" && itemRule(spec.areaAmmo.proficiencyWeapon) && !isWeaponProficient(profile, session, itemRule(spec.areaAmmo.proficiencyWeapon)));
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

function renderManeuverActions(profile, session, ctx) {
 const c0 = _resolveActionsRenderContext(profile, session, ctx);
 if (!c0) return;
 const { zones: { action, bonus, reaction, freeTarget }, spent, blocked, canReactNow, classLevels } = c0;
 const _schLvl = classLevels.scholar;
 const activeManeuvers = Array.isArray(session.maneuvers) ? session.maneuvers : (profile.maneuvers || []);
 if (activeManeuvers.length) {
  const sup = superiorityStats(profile, session);
  const _actUpg = typeof resolveResourceEffects === "function" ? (resolveResourceEffects(profile, session).actionUpgrades || []) : [];
  const _versatilePicks = typeof generalManeuverOverrides === "function" ? generalManeuverOverrides(profile, session) : [];
  const _fullAb = { STR: "Strength", DEX: "Dexterity", CON: "Constitution", INT: "Intelligence", WIS: "Wisdom", CHA: "Charisma" };
  for (const resolved of resolveActiveManeuvers(activeManeuvers, sup, _actUpg, _versatilePicks)) {
   const saveFull = _fullAb[resolved.save] || resolved.save || "";
   const evalSummary = typeof interpolateRuleTokens === "function"
    ? interpolateRuleTokens(resolved.summary, profile, session)
    : resolved.summary;
   for (const slot of resolved.slots) {
    const targetCol = slot === "reaction" ? reaction
     : slot === "bonus" ? bonus
     : (slot === "action" || slot === "replace-attack") ? action
     : freeTarget;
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
    ? () => update("Adopted " + canonName + (evalSummary ? " · " + evalSummary : ""), () => {})
    : () => update(active ? "Ended " + canonName : "Adopted " + canonName, next => {
      const targetKey = normalizeName(canonName);
      if (active) {
       next.effects = next.effects.filter(e => normalizeName(lightsaberFormRule(e.name)?.name || e.name) !== targetKey);
      } else {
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
  "covert style": ["Hidden", "Hide as a bonus action (Covert Style)"],
  "sharpshooter style": ["Sharpshooter Mark", "Marked visible target >30 ft; moving 5+ ft provokes ranged blaster opportunity attack"]
 };
 const _renderCombatOptionRow = (rule, fallbackName, typeLabel) => {
  let kind = verifiedOptionTiming(rule);
  if (!kind || kind === "passive") return;
  const optName = rule?.name || fallbackName;
  const reactionUpgrade = (kind === "bonus" && typeof hasBonusAction === "function")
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
  const suppressPrimaryDelegatedBonus = Boolean(kind === "bonus" && !toggle && _hasBonusDelegatedWeaponAttackGrant(rule));
  if (!suppressPrimaryDelegatedBonus) actionEntry(targetCol, optTitle, (pressed ? "Active · " : "") + choiceTag + evalSum, {
   use: toggle ? () => toggleNamedEffect(toggle[0], toggle[1], optEffectExtra) : null,
   pressed,
   ...(coBypassState || coBypassRes ? { extras: [_makeBypassIndicatorPill()].filter(Boolean) } : {}),
   disabled: toggle
    ? (kind === "reaction" ? ((!pressed && ((!coBypassState && !canReactNow) || !toggleEligible))) : ((!coBypassState && blocked) || (!pressed && !toggleEligible)))
    : (kind === "reaction" ? ((!coBypassState && !canReactNow) || !toggleEligible) : (kind === "bonus" || kind === "action") ? ((!coBypassState && blocked) || !toggleEligible) : false),
   details: () => {
    const rk = typeLabel === "Fighting Mastery" ? "fightingMastery" : "fightingStyle";
    if (typeof openRuleElement === "function" && typeof resolveRuleElement === "function" && resolveRuleElement({ kind: rk, name: optName })) {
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
   actionEntry(secCol, secTitle, appendCadenceIfMissing(interp(sec.summary), secCadence), {
    disabled: secCol === reaction ? !canReactNow : false,
    details: () => {
     const rk = typeLabel === "Fighting Mastery" ? "fightingMastery" : "fightingStyle";
     if (typeof openRuleElement === "function" && typeof resolveRuleElement === "function" && resolveRuleElement({ kind: rk, name: optName })) {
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
 const ownedCO = typeof ownedCombatOptions === "function" ? ownedCombatOptions(profile, session) : null;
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
  const _archChoiceSpecs = typeof archetypeFeatureChoiceSpecs === "function" ? archetypeFeatureChoiceSpecs(typeof archetypeRecord === "function" ? archetypeRecord(session.approach || profile.approach, profile.className) : null, aLvl) : [];
  const _archSpecByNorm = new Map(_archChoiceSpecs.map(s => [normalizeName(s.featureName), s]));
  const _gpFreeNormNames = new Set(
   typeof resolveGrantedPowers === "function"
    ? resolveGrantedPowers(profile, session).all.filter(g => g.freeCasts > 0).map(g => normalizeName(g.name))
    : []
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
      update("Activated " + act.name, next => {
       if (usesMax > 0) next.spent[key] = (next.spent[key] || 0) + 1;
       if (!next.effects.some(e => normalizeName(e.name) === normalizeName(act.effect))) {
        next.effects.push(conditionEntry(act.effect, 1, false, {id: newID(), note: archRec.name, persistent: false}));
       }
      });
     }
    };
    isPressed = effOn;
    isDisabled = !effOn && (isDisabled || (!archBypassRes && usesMax > 0 && left <= 0));
   } else if (poisonAg?.poisonApply && typeof openPoisonApplyDialog === "function") {
    const archPoisonMissing = (!archBypassRes && poisonAg.poisonApply?.mode === "carriedPoison" && typeof missingPoisonItemReason === "function") ? missingPoisonItemReason(session) : "";
    useFn = event => {
     if (archPoisonMissing) return;
     openPoisonApplyDialog(poisonAg.poisonApply, { ...poisonAg, source: { kind: "archetypeFeature", name: act.name, archetype: archRec.name } }, usesMax > 0 ? { id: key, value: left, max: usesMax } : null, event?.currentTarget || null);
    };
    isDisabled = isDisabled || (!archBypassRes && usesMax > 0 && left <= 0) || Boolean(archPoisonMissing);
    if (archPoisonMissing) act._disabledTitle = archPoisonMissing;
   } else if (usesMax > 0) {
    useFn = () => update("Used " + act.name, next => { next.spent[key] = (next.spent[key] || 0) + 1; });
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
  if (skipCustom.test(key) || knownManeuverSet.has(key) || archFeatureSet.has(key) || (typeof classOptionRule === "function" && classOptionRule(cf.name))) continue;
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
   use: isIdeal ? () => toggleNamedEffect(cf.name, "1 minute") : null,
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
 const hasOwnVigor = typeof resolveResourceEffects === "function" && (resolveResourceEffects(profile, session).actionGrants || []).some(g => normalizeName(g.name) === "aura of vigor");
 if (allyVigor && !hasOwnVigor) {
  const vMod = Math.max(1, allyVigor.value || 1);
  actionEntry(freeTarget, "Aura of Vigor (Ally)", "Start of turn in Guardian Aura · Gain +" + vMod + " temporary HP", {
   use: () => update("Aura of Vigor · +" + vMod + " temporary HP", next => {
    if (typeof setSessionTempHp === "function") setSessionTempHp(next, vMod, { name: "Aura of Vigor", effectName: "Aura of Vigor", durationBound: false });
    else if (vMod > (next.temp || 0)) { next.temp = vMod; next.tempSource = "Aura of Vigor"; }
   }),
   disabled: c.dead,
   details: () => showInfo("Aura of Vigor", [["Source", "Guardian Aura"]], (typeof classOptionRule === "function" && classOptionRule("Aura of Vigor")?.description) || "When you start your turn within a friendly Guardian's Aura of Vigor, you gain temporary HP.")
  });
 }
 if (traits.isOperative && _opLvl >= 3) {
  const bf = characterResources(profile, session).find(r => r.id === "badFeeling");
  actionEntry(freeTarget, "Bad Feeling", (bf?.value || 0) + "/1 (long rest) · Move up to your speed when rolling Initiative", {
   use: () => update("Used Bad Feeling", next => { next.spent.badFeeling = 1; }),
   resourceExhausted: !(bf?.value > 0),
   bypassResources: _combatActionBypass(session, "classFeature", "Bad Feeling", "Bad Feeling", "resources"),
   disabled: !_combatActionBypass(session, "classFeature", "Bad Feeling", "Bad Feeling", "resources") && !(bf?.value > 0),
   details: () => {
    const facts = [["Timing", "When rolling Initiative"], ["Recharge", "Long rest"]];
    if (typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: "Bad Feeling", className: "Operative" }, { extraFacts: facts, profile, session })) return;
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
    if (typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: "Stroke of Luck", className: "Operative" }, { extraFacts: facts, profile, session })) return;
    showInfo("Stroke of Luck", facts, classRule(profile, "Stroke of Luck"));
   }
  });
 }
 if (traits.isScholar && _schLvl >= 14) {
  const cc = characterResources(profile, session).find(r => r.id === "calmAndCollected");
  const ccAb = typeof scholarCriticalAnalysisAbility === "function" ? scholarCriticalAnalysisAbility(profile, session) : "Intelligence";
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
    if (typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: "Calm and Collected", className: "Scholar" }, { extraFacts: facts, profile, session })) return;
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

 const blockingPhysicalShield = Boolean(armor.shield && !armor.shieldAnchored && (typeof shieldOccupiesHand === "function" ? shieldOccupiesHand(armor.shield) : !/generator/i.test(armor.shield.name)));
 const twfCandidates = allWeapons.filter(w => {
  const st = weaponStats(profile, w, raging, session);
  return st && !st.doubleProp && (st.light || (traits.twfIgnoreLight && !st.twoHanded));
 });
 const totalTwfCount = twfCandidates.reduce((n, w) => n + Math.max(1, (w.detached ? 2 : (w.quantity || 1))), 0);
 const offhandWeapons = allWeapons.filter(w => {
  const st = weaponStats(profile, w, raging, session);
  if (!st) return false;
  const cEffDwf = typeof resolveCombatEffects === "function" ? resolveCombatEffects(profile, session) : null;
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
   const cEffOff = typeof resolveCombatEffects === "function" ? resolveCombatEffects(profile, session) : null;
   const effDwfAddToHit = Boolean(traits.dwfAddAbilityModToHit || cEffOff?.attackDamageMods?.some(am => am.scope === "dwf" && am.addAbilityModToHit));
     if (!effDwfAddToHit && (stats.abilityMod || 0) > 0) {
    offStats.toHit = stats.toHit - stats.abilityMod;
    offStats.toHitDisplay = typeof formatToHitDisplay === "function" ? formatToHitDisplay(offStats.toHit, offStats.attackBonusDice) : signed(offStats.toHit);
    offStats.attackBreakdown = [...stats.attackBreakdown, { label: "Double-Weapon Fighting", value: -stats.abilityMod }];
   }
  } else if (!traits.twfAddAbilityMod && (stats.abilityMod || 0) > 0) {
     offStats.bonus = stats.bonus - stats.abilityMod;
   offStats.damageBreakdown = [...stats.damageBreakdown, { label: "Two-Weapon Fighting", value: -stats.abilityMod }];
  }
  const labelSuffix = isDouble ? " · double-weapon" : " · off-hand";
  const styleNote = isDouble
   ? (traits.dwfAddAbilityModToHit ? " · Twin-Blade/Split Style" : " · no ability modifier to hit")
   : (traits.twfAddAbilityMod ? " · Dual Wield/Split Style" : " · no ability modifier to damage");
  const geaNote = classLevelOf(profile, "Fighter") >= 11 ? " · 2 attacks (Greater Extra Attack)" : "";
  const offOvBtn = _weaponOverrideButton(item.id || item.name, item.name, Boolean(offStats.hasManualOverride), profile, session);
  actionEntry(bonus, item.name + labelSuffix, _weaponToHitDisplay(offStats) + " to hit · " + damageNotation(offStats) + (offStats.hasManualOverride ? " *" : "") + styleNote + geaNote, {
   mode: attackMode(session, offStats, "offhand"),
   details: ev => item.conjured ? _openConjuredWeaponSource(item._conjuredRule, item.name, offStats, ev?.currentTarget, profile, session) : _openItemInfoLazy(item.name, item),
   onTextClick: ev => showWeaponMathPopover(ev.currentTarget, item.name + labelSuffix, offStats, profile, session, item),
   adjusted: Boolean(offStats.hasManualOverride),
   extras: offOvBtn ? [offOvBtn] : [],
   use: trackFirstAttack || stats.weaponProperties.dire || stats.weaponProperties.piercing || stats.weaponProperties.reckless || stats.weaponProperties.conversion
    ? event => openWeaponAttack(event.currentTarget, profile, session, item, offStats, "offhand", trackFirstAttack) : null,
   disabled: blocked
  });
 }

 const opportunity = () => showInfo("Opportunity Attack", [["Timing", "1 Reaction"], ["System", "SW5e Player's Handbook Chapter 9"]], "You can make an opportunity attack when a hostile creature that you can see moves out of your reach. To make the opportunity attack, you use your reaction to make one melee attack against the provoking creature. The attack occurs right before the creature leaves your reach.\n\nYou can avoid provoking an opportunity attack by taking the **Disengage** action. You also don’t provoke an opportunity attack when you teleport or when someone or something moves you without using your movement, action, or reaction.");
 const meleeWeapons = allWeapons.filter(w => weaponStats(profile, w, raging, session)?.melee);
 if (!canReactNow) {
  actionEntry(reaction, "Opportunity attack", c.shocked ? "Unavailable while Shocked" : "Unavailable while Incapacitated", {details: opportunity});
 } else if (!meleeWeapons.length) {
  actionEntry(reaction, "Opportunity attack", "Unarmed strike · " + _weaponToHitDisplay(unarmed) + " to hit · " + damageNotation(unarmed) + (unarmed.hasManualOverride ? " *" : ""), {
   details: opportunity,
   mode: attackMode(session, unarmed, "reaction")
  });
 } else {
  for (const item of meleeWeapons) {
   const stats = weaponStats(profile, item, raging, session);
   stats.armorPenalty = armor.nonproficient;
   actionEntry(reaction, "Opportunity attack", item.name + " · " + _weaponToHitDisplay(stats) + " to hit · " + damageNotation(stats) + (stats.hasManualOverride ? " *" : ""), {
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
 const normScope = typeof normalizeDelegateWeaponScope === "function"
  ? normalizeDelegateWeaponScope(scope)
  : (["melee", "ranged", "unarmed", "any"].includes(String(scope || "").trim().toLowerCase()) ? String(scope).trim().toLowerCase() : "any");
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

function renderDelegatedBonusWeaponRows(profile, session, spec, c0, renderedReg, delegatedWeaponCounts = null) {
 if (!profile || !session || !spec || !spec.targetNode) return;
 if (
  spec.resourceExhausted &&
  !spec.pressed &&
  !spec.ga?.bypassResources &&
  typeof getHideExhaustedResourceActions === "function" &&
  getHideExhaustedResourceActions()
 ) {
  return;
 }
 const scope = typeof normalizeDelegateWeaponScope === "function"
  ? normalizeDelegateWeaponScope(spec.ga.delegateWeaponScope)
  : (spec.ga.delegateWeaponScope || "any");
 const candidates = resolveDelegatedBonusWeaponCandidates(profile, session, scope, c0);
 if (!candidates.length) {
  const emptySub = (scope === "ranged" ? "No equipped ranged weapon" : "No eligible equipped weapon")
   + (spec.displaySub ? (" · " + spec.displaySub) : "");
  const emptyRow = actionEntry(spec.targetNode, spec.title, emptySub, {
   ...spec.entryOpts,
   use: null,
   disabled: true
  });
  if (emptyRow && emptyRow.dataset) {
   emptyRow.dataset.delegatedWeaponAttack = "true";
   emptyRow.dataset.delegatedGrantId = spec.ga.id || "";
   emptyRow.dataset.delegatedWeaponScope = scope;
  }
  return;
 }
 const buildRowExtras = () => {
  const out = [];
  if (spec.linkedRes) {
   const pill = document.createElement("span");
   pill.className = "actionCostPill" + (spec.linkedRes.value <= 0 ? " is-empty" : "");
   pill.textContent = spec.linkedRes.value + "/" + spec.linkedRes.max;
   out.push(pill);
  }
  if (spec.hasPointCost) {
   const pill = document.createElement("span");
   pill.className = "actionCostPill" + (spec.pointPoolRem < spec.agCostAmt ? " is-empty" : "");
   const amtLabel = spec.hasVariablePointCost ? (spec.agCostAmt + "–" + spec.agCostMaxAmt) : String(spec.agCostAmt);
   pill.textContent = amtLabel + (spec.agCostPool === "force" ? " FP" : spec.agCostPool === "tech" ? " TP" : " Focus");
   out.push(pill);
  }
  if (spec.ga.usingFallbackCost && spec.ga.fallbackCost) {
   const fbPill = document.createElement("span");
   fbPill.className = "actionCostPill is-fallback" + (!spec.ga.fallbackAffordable ? " is-empty" : "");
   fbPill.textContent = _formatFallbackCostBadge(spec.ga.fallbackCost);
   out.push(fbPill);
  }
  if (spec.ga.restrictionBypassActive) {
   const bpPill = _makeBypassIndicatorPill();
   if (bpPill) out.push(bpPill);
  }
  return out;
 };
 const isApplyTempHPCon = spec.ag?.effect === "applyTempHPCon";
 const hasSpendableCost = Boolean((spec.linkedRes && spec.linkedRes.id) || spec.hasPointCost || isApplyTempHPCon);
 const commitGrantCost = hasSpendableCost
  ? (next, prof) => {
    if (spec.linkedRes && spec.linkedRes.id) {
     _spendPrimaryOrFallbackActionCost(prof || profile, next, spec.ga, spec.linkedRes, spec.ga.secondaryRes || null, spec.ag, spec.ga.source?.name || "", spec.title);
    }
    if (spec.hasPointCost && spec.agCostAmt > 0) {
     if (spec.agCostPool === "force") spendForcePoints(next, spec.agCostAmt);
     else if (spec.agCostPool === "tech") spendTechPoints(next, spec.agCostAmt);
     else if (spec.agCostPool === "focus") next.spent.focus = (next.spent.focus || 0) + spec.agCostAmt;
    }
    if (isApplyTempHPCon) {
     const amt = Math.max(1, modifier(effectiveScores(prof || profile, next).Constitution));
     if (typeof setSessionTempHp === "function") setSessionTempHp(next, amt, { name: spec.title, effectName: spec.ag?.when?.state === "raging" ? "Rage" : spec.title, ...(spec.ag?.damage?.tempHPDurationBound ? { durationBound: true } : {}) });
     else if (amt > (next.temp || 0)) { next.temp = amt; next.tempSource = spec.title; }
    }
   }
  : null;

 for (const cand of candidates) {
  const { item, name: wName, stats, isUnarmed, usable } = cand;
  const props = stats.weaponProperties || {};
  const options = typeof weaponAttackOptions === "function" ? weaponAttackOptions(stats) : [{ key: "standard", label: "Attack", ammoCost: 0 }];
  const fireOnly = Boolean(props.restriction);
  const noAtk = Boolean(stats.noAttackRoll);
  const wepKey = isUnarmed ? "unarmed" : (item.id || item.name);
  const wepBypassState = typeof hasElementRestrictionBypass === "function" && hasElementRestrictionBypass(session, "weapon", wepKey, wName, "state");
  const wepBypassRes = typeof hasElementRestrictionBypass === "function" && hasElementRestrictionBypass(session, "weapon", wepKey, wName, "resources");
  const effectiveUsable = usable || wepBypassState || wepBypassRes;
  const mathSummary = (fireOnly
   ? (options.map(o => o.label + (o.saveDC != null ? " DC " + o.saveDC : "")).join(" / ") || "No compatible firing mode")
   : noAtk
    ? ((stats.noAttackRollLabel || "No attack roll") + " · " + damageNotation(stats))
    : (_weaponToHitDisplay(stats) + " to hit · " + damageNotation(stats)))
   + (stats.hasManualOverride ? " *" : "")
   + (!effectiveUsable ? " · Requires a free hand" : "");
  const rollMode = (fireOnly || noAtk || !effectiveUsable) ? null : attackMode(session, stats, "bonus", profile);
  const wepRuleForIcon = (!isUnarmed && typeof itemRule === "function") ? itemRule(item.name, item) : null;
  const wepClsForIcon = String(wepRuleForIcon?.proficiencyClassification || wepRuleForIcon?.classification || item?.classification || "").toLowerCase();
  const wepLeadingIcon = isUnarmed ? null : (wepClsForIcon.includes("lightweapon") ? "lightsaber" : (wepClsForIcon.includes("blaster") ? "blaster" : null));
  const rowDisabled = Boolean(spec.disabled || !effectiveUsable || !options.length);
  const rowDisabledTitle = !effectiveUsable ? "Requires a free hand" : (spec.disabledTitle || "");
  const weaponDetails = isUnarmed
   ? () => showInfo("Unarmed strike", [["Attack", _weaponToHitDisplay(stats)], ["Damage", damageNotation(stats)]], "Instead of using a weapon to make a melee weapon attack, you can use an unarmed strike. On a hit, an unarmed strike deals kinetic damage equal to 1 + your Strength modifier (or your Martial Arts or species natural weapon die if higher). You are proficient with your unarmed strikes.", { ruleKind: "weapon", ruleKey: "unarmed" })
   : (ev => item.conjured ? _openConjuredWeaponSource(item._conjuredRule, item.name, stats, ev?.currentTarget, profile, session) : _openItemInfoLazy(item.name, item));
  const openAttack = ev => {
   const triggerEl = ev?.currentTarget || null;
   const launch = () => openWeaponAttack(
    triggerEl,
    profile,
    session,
    item || { name: "Unarmed strike", unarmed: true },
    stats,
    "bonus",
    Boolean(c0?.trackFirstAttack),
    { sourceLabel: spec.title, onCommit: commitGrantCost }
   );
   if (spec.ga.usingFallbackCost && spec.ga.fallbackCost) {
    _openFallbackCostConfirmDialog(spec.ga, spec.title, triggerEl, launch);
   } else {
    launch();
   }
  };
  const disambiguateTitle = Boolean(delegatedWeaponCounts && (delegatedWeaponCounts.get(normalizeName(wName)) || 0) > 1 && spec.title);
  const rowTitle = disambiguateTitle ? (wName + " — " + spec.title) : wName;
  const row = actionEntry(spec.targetNode, rowTitle, mathSummary, {
   actionId: (spec.ga.id || "delegated") + ":" + normalizeName(wName),
   canonicalName: wName,
   skipBaseKey: true,
   registry: renderedReg,
   leadingIcon: wepLeadingIcon,
   mode: rollMode,
   details: weaponDetails,
   onTextClick: ev => showWeaponMathPopover(ev.currentTarget, wName, stats, profile, session, item, {
    grantedBy: {
     label: spec.title,
     source: spec.ga.source || null,
     condition: spec.displaySub
    }
   }),
   adjusted: Boolean(stats.hasManualOverride),
   extras: buildRowExtras(),
   use: openAttack,
   useLabel: (spec.ga.usingFallbackCost && spec.ga.fallbackCost)
    ? _formatFallbackCostButtonLabel(spec.ga.fallbackCost, "Use")
    : "Use",
   resourceExhausted: spec.resourceExhausted,
   bypassResources: Boolean(spec.ga.bypassResources),
   disabled: rowDisabled,
   disabledTitle: rowDisabledTitle
  });
  if (row) {
   if (row.classList && typeof row.classList.add === "function") {
    row.classList.add("is-delegated-weapon-attack");
   } else {
    row.className = (row.className ? row.className + " " : "") + "is-delegated-weapon-attack";
   }
   if (row.dataset) {
    row.dataset.delegatedWeaponAttack = "true";
    row.dataset.delegatedGrantId = spec.ga.id || "";
    row.dataset.delegatedWeaponScope = scope;
   }
   const leftHost = typeof row.querySelector === "function" ? row.querySelector(".swActionLeft") : null;
   if (leftHost) {
    const subMeta = document.createElement("div");
    subMeta.className = "swActionSubMeta muted";
    let linkEl = null;
    if (spec.ga.source && typeof createRuleLink === "function") {
     linkEl = createRuleLink(spec.title, spec.ga.source, { profile, session });
    } else {
     linkEl = document.createElement("button");
     linkEl.type = "button";
     linkEl.className = "ruleLink";
     linkEl.textContent = spec.title;
     if (typeof spec.details === "function") linkEl.addEventListener("click", spec.details);
    }
    subMeta.appendChild(linkEl);
    if (spec.displaySub) {
     subMeta.appendChild(document.createTextNode(" · " + spec.displaySub));
    }
    leftHost.appendChild(subMeta);
   }
  }
 }
}

function renderUnifiedEffectActions(profile, session, ctx) {
 const c0 = _resolveActionsRenderContext(profile, session, ctx);
 if (!c0 || typeof resolveContextualNotes !== "function") return;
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
   const effPower = (typeof powerRule === "function")
    ? (linkedEff?.name ? powerRule(linkedEff.name) : ((fallbackSrc?.kind === "power" || fallbackSrc?.kind === "activePower") && fallbackSrc?.name ? powerRule(fallbackSrc.name) : null))
    : null;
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
   if (typeof openRuleElement === "function" && typeof resolveRuleElement === "function") {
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
    ? (typeof weaponSupremacyRule === "function" ? weaponSupremacyRule(srcName, { allowBare: true }) : null)
    : (typeof weaponFocusRule === "function" ? weaponFocusRule(srcName, { allowBare: true }) : null);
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
  const animSuppressedEffects = c0.animSuppressedEffects || new Set(typeof resolveAnimatedWeaponAttacks === "function" ? resolveAnimatedWeaponAttacks(profile, session).filter(c => c && !c.isGenericFallback).map(c => normalizeName(c.effectName)) : []);
  const _allEffectsForRollFloor = typeof collectCharacterEffects === "function" ? collectCharacterEffects(profile, session) : [];
  const _activeCombatTraitsForNotes = typeof resolveDefenseEffects === "function" ? (resolveDefenseEffects(profile, session).combatTraits || []) : [];
  const _hasActiveExtraAttackTrait = _activeCombatTraitsForNotes.some(ct => ct.kind === "extraAttack" && Number.isFinite(ct.value) && ct.value > 1);
  const _noDisadvAnalyzedTraitSources = new Set(
   _activeCombatTraitsForNotes
    .filter(ct => ct.kind === "noDisadvVsAnalyzedTarget")
    .map(ct => normalizeName(ct.source || ct.sourceObj?.name || ""))
    .filter(Boolean)
  );
  const _pendingGrantedActions = typeof resolveGrantedActions === "function" ? resolveGrantedActions(profile, session) : [];
  const _interactiveGrantTitleKeys = new Set();
  for (const ga of _pendingGrantedActions) {
   if (!ga || ga.routedToCastDialog) continue;
   const isDelBonus = Boolean(ga.zone === "bonus" && ga.delegateTo === "weaponAttack");
   if (!isDelBonus && (ga.source?.kind === "fightingStyle" || ga.source?.kind === "fightingMastery" || ga.source?.kind === "lightsaberForm")) continue;
   if (ga.source?.kind === "maneuver") continue;
   if (ga.canonicalKey) _interactiveGrantTitleKeys.add(ga.canonicalKey);
  }
  for (const [surf, targetNode] of zoneMap) {
   if (!targetNode) continue;
   for (const cn of resolveContextualNotes(profile, session, surf)) {
    if (_interactiveGrantTitleKeys.has(normalizeName(cn.title))) continue;
    if (animSuppressedEffects.has(normalizeName(cn.title))) continue;
    if (typeof isStandalonePassiveRollFloorNote === "function" && isStandalonePassiveRollFloorNote(cn, _allEffectsForRollFloor)) continue;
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
    const cnCadence = typeof formatCadenceLabel === "function" ? formatCadenceLabel(cn.cadence, cn.rechargeMin) : "";
    const cnDur = typeof formatDurationSpec === "function" ? formatDurationSpec(cn.durationSpec) : "";
    const cnPower = ((cn.sourceKind === "power" || cn.sourceKind === "activePower") && cn.source && typeof powerRule === "function") ? powerRule(cn.source) : null;
    const cnOpts = cnPower ? { power: cnPower, alignment: cnPower.alignment || "" } : null;
    const sub = appendCadenceIfMissing(_cleanGrantSummary(interp(cnText, cnOpts), title, null), cnCadence);
    const cnMeta = [
     ...(targetNode === reaction ? [["Timing", "Reaction"]] : []),
     ...(cnCadence ? [["Cadence", cnCadence]] : []),
     ...(cnDur ? [["Duration", cnDur]] : [])
    ];
    const entry = actionEntry(targetNode, title, sub, {
     disabled: targetNode === reaction ? !canReactNow : false,
     details: _lookupRuleDetails(cn.source, cn.sourceKind || "", title, cnText, cnMeta)
    });
   }
  }
  if (typeof resolveGrantedActions === "function") {
   const agZone = { action, bonus, reaction, free: freeTarget, special: freeTarget };
   const preGrantBaseNames = new Set(renderedBaseNames);
   const renderedBaseNameSources = new Map();
   const grantedActions = resolveGrantedActions(profile, session);
   const eligibleGrants = [];
   for (const ga of grantedActions) {
    if (ga.routedToCastDialog) continue;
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
      if (wsUpgrade.source && typeof buildProvenanceChain === "function" && typeof renderSourceLinks === "function") {
       const upRes = typeof resolveRuleElement === "function" ? resolveRuleElement(wsUpgrade.source, profile, session) : null;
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
     const pill = document.createElement("span");
     pill.className = "actionCostPill" + (linkedRes.value <= 0 ? " is-empty" : "");
     pill.textContent = linkedRes.value + "/" + linkedRes.max;
     extras.push(pill);
    }
    if (hasPointCost) {
     const pill = document.createElement("span");
     pill.className = "actionCostPill" + (pointPoolRem < agCostAmt ? " is-empty" : "");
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
    const isHiddenToggle = ag.effect === "Hidden";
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
         const sentLvlTmp = typeof classLevelOf === "function" ? classLevelOf(profile, "Sentinel") : 0;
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
     const clsMod = ag.modClassLevel ? ((typeof classLevelOf === "function" ? classLevelOf(profile, ag.modClassLevel) : 0) || profile.level || 1) : (profile.level || 1);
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
        const exhStep = 1 + (typeof exhaustionReductionBonus === "function" ? exhaustionReductionBonus(profile, next) : 0);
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
      if (agCostPool === "force" && typeof castingStats === "function") return castingStats(pLive, sLive).forceTotalRemaining || 0;
      if (agCostPool === "tech" && typeof castingStats === "function") return castingStats(pLive, sLive).techTotalRemaining || 0;
      if (agCostPool === "focus" && typeof focusStats === "function") return focusStats(pLive, sLive).focusRemaining || 0;
      return pointPoolRem;
     };
     if (hasVariablePointCost) {
      useHandler = event => {
       const curPoolRem = livePointPoolRem();
       const {dialog, body, note, confirm} = createModalFrame(title, event?.currentTarget || null);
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
        if (lacksPool) btn.title = "Needs " + amt + " " + poolLabel + " points (" + curPoolRem + " left)";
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
    } else if (isHiddenToggle && !canSpend) {
     useHandler = () => toggleNamedEffect("Hidden", title);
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
      if (agCostPool === "force" && typeof castingStats === "function") return castingStats(pLive, sLive).forceTotalRemaining || 0;
      if (agCostPool === "tech" && typeof castingStats === "function") return castingStats(pLive, sLive).techTotalRemaining || 0;
      if (agCostPool === "focus" && typeof focusStats === "function") return focusStats(pLive, sLive).focusRemaining || 0;
      return pointPoolRem;
     };
     if (hasVariablePointCost) {
      useHandler = event => {
       const curPoolRem = livePointPoolRemCap();
       const {dialog, body, note, confirm} = createModalFrame(title, event?.currentTarget || null);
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
        if (lacksPool) btn.title = "Needs " + amt + " " + poolLabel + " points (" + curPoolRem + " left)";
        else if (lacksCap) btn.title = "Exceeds remaining cap (" + linkedRes.value + "/" + linkedRes.max + " left)";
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
      : (ag.effect === "Invisible"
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
            if (typeof endConcentration === "function") endConcentration(next, "", { reason: "concentrationBreak", profile: prof || profile });
            next.rage = { frenzy: false, source: ag.source?.kind === "splashclassImprovement" ? "Splashclass" : (ag.source?.name || title) };
           }
          });
          if (_onEndNote && typeof notice !== "undefined") {
           notice = "Ended " + title + " — " + _onEndNote;
           if (typeof renderFeedback === "function") renderFeedback();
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
            if (ag.toggleEffect.concentration && typeof endConcentration === "function") {
             endConcentration(next, ag.toggleEffect.name, { reason: "end", profile: prof || profile });
            }
            _clearRemovedDurationBoundTempHp(next, [ag.toggleEffect.name, ...removedNames]);
           }
          });
          if (_onEndNote && typeof notice !== "undefined") {
           notice = "Ended " + ag.toggleEffect.name + " — " + _onEndNote;
           if (typeof renderFeedback === "function") renderFeedback();
          }
          return;
         }
         const activateWithChoice = (pickedChoice = "", cfRes = null, weaponRes = null) => {
          update("Activated " + ag.toggleEffect.name + fbToastSuffix, (next, prof) => {
           _spendPrimaryOrFallbackActionCost(prof || profile, next, ga, linkedRes, secondaryRes, ag, srcName, title);
           applyToggleEffectGrant(next, ag, {
            profile: prof || profile,
            choice: pickedChoice,
            pairedMastery: cfRes?.pairedMastery || "",
            animatedWeapons: weaponRes?.animatedWeapons || null,
            saveAsDefaultSet: Boolean(weaponRes?.saveAsDefaultSet),
            fallbackTitle: title,
            meta: agEffectMeta
           });
          });
         };
         runWithFallbackConfirm(event, () => {
          promptToggleEffectChoiceFallback(ag, profile, session, { trigger: event?.currentTarget || null, onConfirm: activateWithChoice });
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
          if (typeof runCrossFeatureTriggers === "function") runCrossFeatureTriggers(title, ev?.currentTarget || null);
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
      openPoisonApplyDialog(ag.poisonApply, ag, canSpend ? linkedRes : null, event?.currentTarget || null);
     };
    }
    if (isToggleEffect && !useHandler) {
     useHandler = event => {
      if (!toggleActive && itemBlockReason) return;
      const consumes = !toggleActive && ag.consumesItem?.name && (typeof isEquipmentConsumptionTracked === "function" ? isEquipmentConsumptionTracked(session) : true);
      const cName = consumes ? ag.consumesItem.name : "";
      const cCount = consumes ? Math.max(1, Number(ag.consumesItem.count) || 1) : 0;
      const cCarried = (consumes && typeof carriedInventoryCount === "function") ? carriedInventoryCount(session, cName) : 0;
      const willSpend = consumes && cCarried >= cCount;
      const applyFreeToggle = (pickedChoice = "", cfRes = null, weaponRes = null) => {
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
          if (ag.toggleEffect.concentration && typeof endConcentration === "function") {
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
         if (willSpend && typeof consumeInventoryItem === "function") {
          consumeInventoryItem(next, cName, cCount);
         }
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
       });
       if (_onEndNote && typeof notice !== "undefined") {
        notice = toastMsg + " — " + _onEndNote;
        if (typeof renderFeedback === "function") renderFeedback();
       }
      };
      if (!toggleActive) { promptToggleEffectChoiceFallback(ag, profile, session, { trigger: event?.currentTarget || null, onConfirm: applyFreeToggle }); return; }
      applyFreeToggle("", null, null);
     };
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
       fallbackUse: origUse
      });
     };
    } else if (ga.targetScope === "selfOrAllies" && !isPickNonProfSave && !canSpend) {
     const activeScopeEff = (session.effects || []).find(e => normalizeName(e.name) === normalizeName(title));
     const curScope = activeScopeEff?.targetScope || "";
     const auraRad = interp(ga.auraRadius || "{routineRadius}");
     const makeScopeBtn = (scopeVal, btnLabel) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "swActionUseBtn";
      btn.textContent = btnLabel;
      btn.disabled = zoneBlocked || runtimeGateBlocked;
      if (btn.disabled && runtimeGateCue) btn.title = runtimeGateCue;
      const isPressed = curScope === scopeVal;
      btn.setAttribute("aria-pressed", String(isPressed));
      btn.setAttribute("aria-label", (isPressed ? "End " : "Apply ") + title + " (" + btnLabel + ")");
      btn.addEventListener("click", () => {
       if (isPressed) {
        update("Ended " + title, next => {
         next.effects = next.effects.filter(e => normalizeName(e.name) !== normalizeName(title));
         _clearRemovedDurationBoundTempHp(next, title);
        });
       } else {
        const noteStr = scopeVal === "allies"
         ? interp(ag.allyNote || ("Allies within " + auraRad + ": " + title))
         : interp(ag.selfNote || title);
        update(title + " (" + btnLabel + ")", next => {
         next.effects = next.effects.filter(e => normalizeName(e.name) !== normalizeName(title));
         next.effects.push(conditionEntry(title, 1, false, {
          id: newID(),
          targetScope: scopeVal,
          auraRadius: auraRad,
          note: noteStr,
          persistent: false,
          ...agEffectMeta
         }));
        });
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
     useHandler = () => {
      if (activeSelfAndAlliesEff) {
       update("Ended " + title, next => {
        next.effects = next.effects.filter(e => normalizeName(e.name) !== normalizeName(title));
        _clearRemovedDurationBoundTempHp(next, title);
       });
      } else {
       const noteStr = interp(ag.selfNote || ag.allyNote || ag.summary || title);
       update("Activated " + title, next => {
        next.effects = next.effects.filter(e => normalizeName(e.name) !== normalizeName(title));
        next.effects.push(conditionEntry(title, 1, false, {
         id: newID(),
         targetScope: "selfAndAllies",
         ...(agSelfAndAlliesAura ? { auraRadius: agSelfAndAlliesAura } : {}),
         note: noteStr,
         persistent: false,
         ...agEffectMeta
        }));
       });
      }
     };
    }
    const nonRuntimeBlockCue = itemBlockReason || poisonBlockReason || "";
    const agDisabledTitle = runtimeGateCue || nonRuntimeBlockCue || (!ga.available ? (ga.disabledReason || "") : "");
    if (runtimeGateBlocked && runtimeGateCue) {
     const reqPill = document.createElement("span");
     reqPill.className = "actionReqPill";
     reqPill.textContent = runtimeGateCue;
     finalExtras = [...(Array.isArray(finalExtras) ? finalExtras : []), reqPill];
    }
    if (ga.usingFallbackCost && ga.fallbackCost && !toggleActive && !isSurgeActive) {
     const fbPill = document.createElement("span");
     fbPill.className = "actionCostPill is-fallback" + (!ga.fallbackAffordable ? " is-empty" : "");
     fbPill.textContent = _formatFallbackCostBadge(ga.fallbackCost);
     finalExtras = [...(Array.isArray(finalExtras) ? finalExtras : []), fbPill];
    }
    if (ga.restrictionBypassActive) {
     const bpPill = _makeBypassIndicatorPill();
     if (bpPill) finalExtras = [...(Array.isArray(finalExtras) ? finalExtras : []), bpPill];
    }
    const gaResourceExhausted = typeof isGrantedActionResourceExhausted === "function"
     ? isGrantedActionResourceExhausted(ga, session)
     : false;

    const pressedVal = (isFreeToggle || isResourceToggle) ? toggleActive : (isFreeSelfAndAlliesToggle ? Boolean(activeSelfAndAlliesEff) : (isPickNonProfSave ? Boolean(activePickSaveEff) : (linkedEff?.perTurnCharges ? isSurgeActive : (isHiddenToggle && !canSpend ? hasEffect("Hidden") : undefined))));
    const baseUseLabelVal = (isFreeToggle || isResourceToggle) ? (toggleActive ? "End" : "Activate") : (isFreeSelfAndAlliesToggle ? (activeSelfAndAlliesEff ? "End" : "Activate") : ((isSpendHitDie || isSpendHitDieClear) ? "Spend HD" : ((isApplyTempHP || isRollTempExhaust) ? "Apply" : ((isRegainForce || isRollHeal || isOneShotSelfOrAllies || (canSpend && !linkedEff && !isSurgeActive)) ? "Use" : (canSpend && !isSurgeActive ? "Spend" : undefined)))));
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
     disabled: !ga.available,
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
     entryOpts: {
      actionId: ga.id,
      canonicalName: ga.name,
      registry: renderedReg,
      use: useHandler,
      resourceExhausted: gaResourceExhausted,
      bypassResources: Boolean(ga.bypassResources),
      disabled: !ga.available,
      disabledTitle: agDisabledTitle,
      conditionalUnavailable: runtimeGateBlocked,
      requirementCue: runtimeGateCue,
      pressed: pressedVal,
      useLabel: useLabelVal,
      extras: finalExtras,
      details: detailsFn
     }
    };
   };

   const groupedItems = typeof resolveGroupedActionGrants === "function"
    ? resolveGroupedActionGrants(eligibleGrants, profile, session)
    : eligibleGrants.map(g => ({ kind: "single", grant: g }));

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
     typeof getHideExhaustedResourceActions === "function" &&
     getHideExhaustedResourceActions()
    ) continue;
    const scope = typeof normalizeDelegateWeaponScope === "function"
     ? normalizeDelegateWeaponScope(specPreview.ga.delegateWeaponScope)
     : (specPreview.ga.delegateWeaponScope || "any");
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
     actionEntry(spec.targetNode, spec.title, spec.displaySub, spec.entryOpts);
     continue;
    }
    const targetNode = agZone[item.zone] || freeTarget;
    if (!targetNode) continue;
    const optionSpecs = item.grants.map(g => {
     const s = _buildGrantSpec(g);
     s.shortLabel = typeof _deriveGroupedOptionShortLabel === "function"
      ? _deriveGroupedOptionShortLabel(g, item.label)
      : s.title;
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
     typeof getHideExhaustedResourceActions === "function" &&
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
     const activePill = document.createElement("span");
     activePill.className = "actionGroupActivePill";
     activePill.textContent = "Active: " + activeOptSpec.shortLabel;
     parentExtras.push(activePill);
    } else if (activeOptSpecs.length > 1) {
     const activePill = document.createElement("span");
     activePill.className = "actionGroupActivePill";
     activePill.textContent = "Active (" + activeOptSpecs.length + "): " + activeOptSpecs.map(s => s.shortLabel).join(", ");
     parentExtras.push(activePill);
    }
    if (item.sharedResource) {
     const resVal = Number(item.sharedResource.value) || 0;
     const resPill = document.createElement("span");
     resPill.className = "actionCostPill" + (resVal <= 0 ? " is-empty" : "");
     resPill.textContent = item.sharedResource.value + "/" + item.sharedResource.max;
     parentExtras.push(resPill);
     if (resVal <= 0) {
      const grpFb = optionSpecs.find(s => s.ga.usingFallbackCost && s.ga.fallbackCost);
      if (grpFb) {
       const fbPill = document.createElement("span");
       fbPill.className = "actionCostPill is-fallback" + (!grpFb.ga.fallbackAffordable ? " is-empty" : "");
       fbPill.textContent = "Fallback: " + _formatFallbackCostBadge(grpFb.ga.fallbackCost);
       parentExtras.push(fbPill);
      }
     }
    } else if (item.sharedPointCost) {
     const sp = item.sharedPointCost;
     const ptPill = document.createElement("span");
     ptPill.className = "actionCostPill" + (sp.remaining < sp.amount ? " is-empty" : "");
     const amtLbl = sp.variable ? (sp.amount + "–" + sp.maxAmount) : String(sp.amount);
     ptPill.textContent = amtLbl + (sp.pool === "force" ? " FP" : sp.pool === "tech" ? " TP" : " Focus");
     parentExtras.push(ptPill);
    }
    if (item.hasRestrictionBypassActive) {
     const bpPill = _makeBypassIndicatorPill();
     if (bpPill) parentExtras.push(bpPill);
    }
    if (activeOptSpecs.length === 1 && activeOptSpec && activeOptSpec.useHandler) {
     const endBtn = document.createElement("button");
     endBtn.type = "button";
     endBtn.className = "swActionUseBtn actionGroupEndBtn";
     endBtn.textContent = "End";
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
 if (!fc || typeof createModalFrame !== "function") {
  if (typeof onConfirm === "function") onConfirm();
  return;
 }
 const { dialog, form, note, confirm } = createModalFrame(title, triggerEl || null);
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
 if (ga && ga.usingFallbackCost && ga.fallbackCost && typeof applyActionFallbackCost === "function") {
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
}

let _actionGroupDialogTrigger = null;

function openActionGroupDialog(group, optionSpecs, opts = {}) {
 const dialog = typeof getElementById === "function" ? getElementById("actionGroupDialog") : null;
 const titleEl = typeof getElementById === "function" ? getElementById("actionGroupTitle") : null;
 const bodyEl = typeof getElementById === "function" ? getElementById("actionGroupBody") : null;
 const closeBtn = typeof getElementById === "function" ? getElementById("actionGroupClose") : null;
 if (!dialog || !bodyEl) return;

 _actionGroupDialogTrigger = opts.trigger || document.activeElement || null;
 if (dialog.dataset && !dialog.dataset.wired) {
  dialog.dataset.wired = "true";
  if (typeof wireDialogDismissal === "function") {
   wireDialogDismissal(dialog, closeBtn);
  } else if (closeBtn) {
   closeBtn.addEventListener("click", () => dialog.close());
  }
  dialog.addEventListener("close", () => {
   const trig = _actionGroupDialogTrigger;
   _actionGroupDialogTrigger = null;
   if (typeof restoreDialogFocus === "function") {
    restoreDialogFocus(trig, getElementById("combatCard") || document.body);
   }
  });
 }

 if (titleEl) titleEl.textContent = group.label || "Choose action";
 bodyEl.replaceChildren();

 const activeSpecs = (Array.isArray(group.activeGrants) ? group.activeGrants : (group.activeGrant ? [group.activeGrant] : []))
  .map(g => optionSpecs.find(s => s.ga.id === g.id))
  .filter(Boolean);
 const activeSpec = activeSpecs[0] || null;

 // 1. Top Status Strip (#castDialog-inspired)
 const statusStrip = document.createElement("div");
 statusStrip.className = "castStatusStrip actionGroupStatusStrip";

 const metaPill = document.createElement("span");
 metaPill.className = "actionGroupMetaPill";
 metaPill.textContent = (opts.zoneLabel || "Action") + " · " + optionSpecs.length + " options" + (group.exclusive ? " · 1 active" : "");
 statusStrip.appendChild(metaPill);

 if (group.sharedResource) {
  const res = group.sharedResource;
  const rem = Math.max(0, Number(res.value) || 0);
  const max = Math.max(0, Number(res.max) || 0);
  const resPill = document.createElement("span");
  resPill.className = "actionCostPill actionGroupResPill" + (rem <= 0 ? " is-empty" : "");
  resPill.textContent = (res.label || res.name || "Uses") + ": " + rem + "/" + max;
  statusStrip.appendChild(resPill);
  if (rem <= 0) {
   const grpFb = optionSpecs.find(s => s.ga.usingFallbackCost && s.ga.fallbackCost);
   if (grpFb) {
    const fbPill = document.createElement("span");
    fbPill.className = "actionCostPill actionGroupResPill is-fallback" + (!grpFb.ga.fallbackAffordable ? " is-empty" : "");
    fbPill.textContent = "Fallback: " + _formatFallbackCostBadge(grpFb.ga.fallbackCost) + " · " + grpFb.ga.fallbackPoolRem + "/" + grpFb.ga.fallbackPoolMax + " left";
    statusStrip.appendChild(fbPill);
   }
  }
 } else if (group.sharedPointCost) {
  const sp = group.sharedPointCost;
  const poolLabel = sp.pool === "force" ? "Force" : (sp.pool === "tech" ? "Tech" : "Focus");
  const ptPill = document.createElement("span");
  ptPill.className = "actionCostPill actionGroupResPill" + (sp.remaining < sp.amount ? " is-empty" : "");
  const costTxt = sp.variable ? (sp.amount + "–" + sp.maxAmount) : String(sp.amount);
  ptPill.textContent = poolLabel + ": " + sp.remaining + "/" + sp.max + " · Costs " + costTxt;
  statusStrip.appendChild(ptPill);
 }

 if (activeSpecs.length === 1) {
  const activeBar = document.createElement("div");
  activeBar.className = "actionGroupActiveBar";
  const activeTxt = document.createElement("span");
  activeTxt.className = "actionGroupActiveBarText";
  activeTxt.textContent = "Active: " + activeSpec.shortLabel;
  activeBar.appendChild(activeTxt);
  if (activeSpec.useHandler) {
   const endBarBtn = document.createElement("button");
   endBarBtn.type = "button";
   endBarBtn.className = "swActionUseBtn actionGroupEndBtn";
   endBarBtn.textContent = "End";
   endBarBtn.setAttribute("aria-label", "End " + activeSpec.title);
   endBarBtn.addEventListener("click", ev => {
    dialog.close();
    activeSpec.useHandler(ev);
   });
   activeBar.appendChild(endBarBtn);
  }
  statusStrip.appendChild(activeBar);
 } else if (activeSpecs.length > 1) {
  const activeBar = document.createElement("div");
  activeBar.className = "actionGroupActiveBar";
  const activeTxt = document.createElement("span");
  activeTxt.className = "actionGroupActiveBarText";
  activeTxt.textContent = "Active (" + activeSpecs.length + "): " + activeSpecs.map(s => s.shortLabel).join(", ");
  activeBar.appendChild(activeTxt);
  statusStrip.appendChild(activeBar);
 }
 bodyEl.appendChild(statusStrip);

 // 2. Option Cards List
 const list = document.createElement("div");
 list.className = "actionGroupOptionList";

 for (const spec of optionSpecs) {
  const isActive = Boolean(spec.ga.active);
  const card = document.createElement("div");
  card.className = "actionGroupOptionCard" + (isActive ? " is-active" : "") + (spec.disabled ? " is-disabled" : "");
  card.dataset.actionId = spec.ga.id;

  const head = document.createElement("div");
  head.className = "actionGroupOptionHead";

  const titleBtn = document.createElement("button");
  titleBtn.type = "button";
  titleBtn.className = "ruleLink actionGroupOptionTitle";
  titleBtn.textContent = spec.shortLabel || spec.title;
  titleBtn.addEventListener("click", () => {
   if (typeof spec.details === "function") spec.details();
  });
  head.appendChild(titleBtn);

  const badges = document.createElement("div");
  badges.className = "actionGroupOptionBadges";
  if (isActive) {
   const ap = document.createElement("span");
   ap.className = "actionGroupActivePill";
   ap.textContent = "Active";
   badges.appendChild(ap);
  }
  if (spec.agDur) {
   const dp = document.createElement("span");
   dp.className = "actionGroupSubPill";
   dp.textContent = spec.agDur;
   badges.appendChild(dp);
  }
  if (!isActive && spec.ga.usingFallbackCost && spec.ga.fallbackCost && Number(spec.ga.fallbackCost.reducesMaxAmount) > 0) {
   const fbp = document.createElement("span");
   fbp.className = "actionGroupSubPill is-fallback";
   fbp.textContent = "−" + spec.ga.fallbackCost.reducesMaxAmount + " max " + _formatFallbackPoolShort(spec.ga.fallbackCost.pool, spec.ga.fallbackCost.reducesMaxAmount) + (spec.ga.fallbackCost.reducesMaxUntil === "short" ? " (SR)" : " (LR)");
   badges.appendChild(fbp);
  }
  if (!group.sharedResource && spec.linkedRes) {
   const rp = document.createElement("span");
   rp.className = "actionCostPill" + ((Number(spec.linkedRes.value) || 0) <= 0 ? " is-empty" : "");
   rp.textContent = spec.linkedRes.value + "/" + spec.linkedRes.max;
   badges.appendChild(rp);
  } else if (!group.sharedPointCost && spec.hasPointCost) {
   const pp = document.createElement("span");
   pp.className = "actionCostPill" + (spec.pointPoolRem < spec.agCostAmt ? " is-empty" : "");
   const aLbl = spec.hasVariablePointCost ? (spec.agCostAmt + "–" + spec.agCostMaxAmt) : String(spec.agCostAmt);
   pp.textContent = aLbl + (spec.agCostPool === "force" ? " FP" : spec.agCostPool === "tech" ? " TP" : " Focus");
   badges.appendChild(pp);
  }
  head.appendChild(badges);
  card.appendChild(head);

  const summaryEl = document.createElement("div");
  summaryEl.className = "actionGroupOptionSummary";
  summaryEl.textContent = spec.displaySub || spec.cleanSub || "";
  card.appendChild(summaryEl);

  const footer = document.createElement("div");
  footer.className = "actionGroupOptionFooter";

  if (spec.disabled && spec.disabledTitle) {
   const cue = document.createElement("span");
   cue.className = "actionGroupOptionCue";
   cue.textContent = spec.disabledTitle;
   footer.appendChild(cue);
  }

  if (spec.useHandler) {
   const btnLabel = isActive
    ? "End"
    : (spec.ga.usingFallbackCost && spec.ga.fallbackCost
      ? _formatFallbackCostButtonLabel(spec.ga.fallbackCost, spec.isToggle ? "Activate" : "Use")
      : (group.exclusive && activeSpec
        ? "Switch"
        : (spec.isToggle ? "Activate" : (spec.useLabel || "Use"))));
   const actBtn = document.createElement("button");
   actBtn.type = "button";
   actBtn.className = "swActionUseBtn actionGroupOptionBtn" + (isActive ? " is-active-end" : " is-primary-choice");
   actBtn.textContent = btnLabel;
   actBtn.disabled = Boolean(spec.disabled);
   actBtn.setAttribute("aria-label", btnLabel + " " + spec.title);
   if (spec.isToggle) actBtn.setAttribute("aria-pressed", String(isActive));
   actBtn.addEventListener("click", ev => {
    if (actBtn.disabled) return;
    dialog.close();
    spec.useHandler(ev);
   });
   footer.appendChild(actBtn);
  }

  card.appendChild(footer);
  list.appendChild(card);
 }

 bodyEl.appendChild(list);
 if (!dialog.open && typeof dialog.showModal === "function") {
  dialog.showModal();
 }
 if (titleEl && typeof titleEl.focus === "function") {
  titleEl.focus({ preventScroll: true });
 }
}

function renderActions(profile, session) {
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
  renderManeuverActions(profile, session, ctx);
  renderLightsaberFormActions(profile, session, ctx);
  renderCombatOptionActions(profile, session, ctx);
  renderSpeciesAndArchetypeActions(profile, session, ctx);
  renderClassLimitedUseActions(profile, session, ctx);
  renderFeatCombatActions(profile, session, ctx);
  renderOffhandAndOpportunityActions(profile, session, ctx);
  renderUnifiedEffectActions(profile, session, ctx);
  if (typeof renderAnimatedWeaponAttackActions === "function") renderAnimatedWeaponAttackActions(profile, session, ctx);
  else if ((session?.effects || []).some(e => e?.animatedWeapons?.length) && typeof ensureAnimatedWeaponPickerLoaded === "function") ensureAnimatedWeaponPickerLoaded().then(() => typeof render === "function" && render());
 } finally {
  _activeRenderedActionRegistry = prevActionRegistry;
 }

 if (freeWrap && free) {
  freeWrap.hidden = !free.childElementCount;
 }
}
function pips(resource, value, max, cls = "", labelOverride = "", opts = {}) {
 const humanLabel = labelOverride || resourceLabels[resource] || resource;
 const forceTone = opts && opts.forceAlignmentTone ? String(opts.forceAlignmentTone) : "";
 if (max > 10) {
  const root = document.createElement("div");
  root.className = "resourcePoolControls";
  const label = humanLabel;
  for (const delta of [-5, -1, 1, 5]) {
   const target = clamp(value + delta, 0, max);
   const text = delta > 0 ? "+" + delta : "−" + Math.abs(delta);
   const btn = collectionButton(root, text, (delta > 0 ? "Add " : "Spend ") + Math.abs(delta) + " " + label, "resource", resource);
   btn.dataset.value = String(target);
   btn.disabled = target === value;
  }
  return root;
 }
 const root = document.createElement("div");
 root.className = "pips";
 if (forceTone) root.dataset.forceAlignment = forceTone;
 root.setAttribute("role", "group");
 root.setAttribute("aria-label", humanLabel + " charges (" + value + " of " + max + ")");
 for (let index = 1; index <= max; index++) {
  const isFilled = index <= value;
  const next = index === value ? index - 1 : index;
  const title = "Set " + humanLabel + " to " + next + " of " + max;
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
 const nameEl = appendText(head, "span", res.label);
 nameEl.className = "resourceName";
 const poolIconKey = resourceMicroIconKey(res.id);
 if (poolIconKey && typeof prependUiIcon === "function") {
  prependUiIcon(nameEl, poolIconKey, { className: "swUiIcon--resource", hostClass: "has-ui-icon" });
 }
 const rCode = isForce ? "LR" : "SR";
 const rTag = appendText(nameEl, "small", rCode);
 rTag.className = "resourceRecharge";
 rTag.title = isForce ? "Recharges on Long Rest" : "Recharges on Short or Long Rest";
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
 const forceTone = opts && opts.forceAlignmentTone ? String(opts.forceAlignmentTone) : "";
 row.className = isPool ? "resourceRow resourcePoolRow" : isWrapped ? "resourceRow resourceWrappedPips" : "resourceRow";
 row.dataset.resourceId = id;
 if (forceTone) row.dataset.forceAlignment = forceTone;
 const nameEl = appendText(row, "span", label);
 nameEl.className = "resourceName";
 const rowIconKey = resourceMicroIconKey(id);
 if (rowIconKey && typeof prependUiIcon === "function") {
  prependUiIcon(nameEl, rowIconKey, { className: "swUiIcon--resource", hostClass: "has-ui-icon" });
 }
 const rCode = recharge === "short" ? "SR" : (recharge === "long" || recharge === "long-half") ? "LR" : recharge === "dawn" ? "Dawn" : (recharge === "trigger" || recharge === "effect" || recharge === "zeroMove" || recharge === "turn" || recharge === "special") ? "Trigger" : "";
 if (rCode) {
  const rTag = appendText(nameEl, "small", rCode);
  rTag.className = "resourceRecharge";
  rTag.title = rCode === "SR" ? "Recharges on Short or Long Rest" : rCode === "LR" ? "Recharges on Long Rest" : recharge === "zeroMove" ? "Recharges when you move 0 ft on a turn" : rCode === "Trigger" ? "Triggered or power-generated pool" : "Recharges at dawn";
 }

 const _rowSurf = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null;
 const appendCount = () => {
  if (opts.overridable && (!_rowSurf || _rowSurf.hostAdapter?.allowStatOverride) && typeof openResourceMaxOverrideDialog === "function") {
   const btn = appendText(row, "button", value + "/" + max + (opts.manualMax ? " *" : ""));
   btn.type = "button";
   btn.className = "resourceCount resourceMaxBtn" + (opts.manualMax ? " is-adjusted" : "");
   btn.setAttribute("aria-label", "Override " + label + " maximum (" + value + " of " + max + ")");
   btn.addEventListener("click", ev => openResourceMaxOverrideDialog(id, ev.currentTarget));
  } else {
   appendText(row, "b", value + "/" + max).className = "resourceCount";
  }
 };
 const pipOpts = forceTone ? { forceAlignmentTone: forceTone } : {};
 if (isPool || isWrapped) {
  appendCount();
  row.append(pips(id, value, max, cls, label, pipOpts));
 } else {
  row.append(pips(id, value, max, cls, label, pipOpts));
  appendCount();
 }
}
function renderResources(profile, session) {
 const root = getElementById("resourceRows");
 root.replaceChildren();
 const allRes = characterResources(profile, session);
 const tempForceRes = allRes.find(r => r.id === "tempForce");
 const tempTechRes = allRes.find(r => r.id === "tempTech");
 const hasForcePool = allRes.some(r => r.id === "forcePoints");
 const hasTechPool = allRes.some(r => r.id === "techPoints");
 const forceTone = typeof resolveActorForceAlignmentTone === "function"
  ? resolveActorForceAlignmentTone(profile, session)
  : "light";

 for (const res of allRes) {
  if (res.restOnly) continue; // Rest-only pools (Hit Dice, Force Recovery, etc.) live in #restDialog and Character Info
  if (res.id === "tempForce" && (hasForcePool || res.value <= 0)) continue;
  if (res.id === "tempTech" && (hasTechPool || res.value <= 0)) continue;
  if (res.id === "forcePoints") {
   manaResourceBlock(root, res, tempForceRes, { forceAlignmentTone: forceTone });
  } else if (res.id === "techPoints") {
   manaResourceBlock(root, res, tempTechRes);
  } else if (res.id === "focus" || (res.id === "superiority" && res.max > 10)) {
   manaResourceBlock(root, res, null);
  } else {
   const isForcePip = res.powerType === "force";
   const pipKindCls = isForcePip ? "is-force-pip" : res.powerType === "tech" ? "is-tech-pip" : "";
   resourceRow(root, res.id, res.label, res.value, res.max, pipKindCls, res.resetOn || res.recharge || (String(res.id).startsWith('effCharge:') ? 'trigger' : ''), { overridable: Boolean(res.overridable), manualMax: Number(res.manualMax) || 0, ...(isForcePip ? { forceAlignmentTone: forceTone } : {}) });
  }
 }
 if (!root.children.length) {
  appendText(root, "p", "No finite rest resources — spend Hit Dice via Short rest.").className = "muted";
 }
 renderDeathPips(profile, session);
}
function renderDeathPips(profile, session) {
 const death = getElementById("deathPips");
 if (!death) return;
 death.replaceChildren();
 const hpEffDeath = typeof resolveHpEffects === "function" ? resolveHpEffects(profile, session) : null;
 if (hpEffDeath && hpEffDeath.deathSaveBonus) {
  const dMod = appendText(death, "p", "Death save bonus: " + signed(hpEffDeath.deathSaveBonus) + " (" + hpEffDeath.deathSaveSources.join(", ") + ")");
  dMod.className = "muted";
 }
 if (hpEffDeath && hpEffDeath.deathSaveAdvantage) {
  const dAdv = appendText(death, "p", "Death save advantage (" + hpEffDeath.deathSaveAdvantageSources.join(", ") + ")");
  dAdv.className = "muted";
 }
 resourceRow(death, "successes", "Successes", session.death.successes, 3, "success");
 resourceRow(death, "failures", "Failures", session.death.failures, 3, "failure");
}
function applyResourcePipChange(profile, session, id, value) {
 const resources = characterResources(profile, session);
 const res = resources.find(r => r.id === id);
 if (id.startsWith("effCharge:")) {
  const effId = id.slice("effCharge:".length);
  setEffectChargeCount(session, effId, value);
 } else if (id.startsWith("hitDice:")) {
  const dieKey = id.slice("hitDice:".length);
  const st = typeof hitDiceState === "function" ? hitDiceState(profile, session) : null;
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
 else if (id === "successes" || id === "failures") session.death[id] = clamp(value, 0, 3);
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
 const liveRes = (actor && typeof characterResources === "function")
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
 const gmExec = opts.gmExecuteContext && typeof opts.gmExecuteContext === "object" ? opts.gmExecuteContext : null;
 const gmZone = opts.zone === "bonus" ? "bonus" : "action";
 const gmActions = gmExec && typeof gmExec.getActions === "function" ? (gmExec.getActions(gmZone) || []) : [];

 const _gmRefToActionIds = refId => {
  const id = String(refId || "").trim().toLowerCase();
  if (id === "grapple & shove") return ["grapple", "shove", "escape-grapple"];
  if (id === "dash" || id === "disengage" || id === "dodge" || id === "guard" || id === "help" || id === "hide") return [id];
  return [];
 };

 const _buildGmExecButton = (act, mode = "quick") => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "gmPopoverExecBtn"
   + (mode === "detail" ? " is-detail" : "")
   + (act.active ? " is-active" : "")
   + (act.contextual ? " is-contextual" : "")
   + (!act.allowed ? " is-disabled" : "");
  btn.setAttribute("data-gm-std-action-exec", act.id);
  btn.setAttribute("data-gm-std-zone", gmZone);
  if (act.active) btn.setAttribute("aria-pressed", "true");
  if (!act.allowed) {
   btn.disabled = true;
   btn.title = act.tooltip || "Action unavailable";
  }
  const labelText = mode === "detail"
   ? ("Use " + act.name + (gmZone === "bonus" ? " (Bonus)" : ""))
   : (act.active && act.activeLabel ? act.activeLabel : act.name);
  btn.append(document.createTextNode(labelText));
  if (mode === "quick" && act.upgradeBadge && gmZone !== "bonus") {
   const badge = appendText(btn, "span", act.upgradeBadge);
   badge.className = "gmPopoverExecBadge";
  }
  btn.addEventListener("click", () => {
   if (!act.allowed || !gmExec || typeof gmExec.executeAction !== "function") return;
   if (typeof closeMathPopover === "function") closeMathPopover(false);
   gmExec.executeAction(act.id, { zone: gmZone, trigger: opts.trigger || null });
  });
  return btn;
 };

 const wrap = appendText(container, "div", "");
 wrap.className = "popoverRefList";

 if (gmExec && gmActions.length) {
  const execWrap = appendText(wrap, "div", "");
  execWrap.className = "gmPopoverQuickExec";
  execWrap.setAttribute("data-gm-std-popover", gmZone);
  const actorLabel = typeof gmExec.getActorName === "function" ? gmExec.getActorName() : (gmExec.actorName || "");
  const headText = (gmZone === "bonus" ? "Execute Bonus Action" : "Execute Standard Action") + (actorLabel ? (" — " + actorLabel) : "");
  appendText(execWrap, "span", headText).className = "gmPopoverQuickExecLabel";
  const execRow = appendText(execWrap, "div", "");
  execRow.className = "gmPopoverQuickExecRow";
  execRow.setAttribute("role", "group");
  execRow.setAttribute("aria-label", headText);
  for (const act of gmActions) {
   execRow.append(_buildGmExecButton(act, "quick"));
   if (act.id === "grapple" && Array.isArray(act.grappledTargets) && act.grappledTargets.length && typeof gmExec.releaseGrapple === "function") {
    for (const gt of act.grappledTargets) {
     const relBtn = appendText(execRow, "button", "Release " + gt.name + " (Free)");
     relBtn.type = "button";
     relBtn.className = "gmPopoverExecBtn is-release";
     relBtn.setAttribute("data-gm-std-release-grapple", gt.id);
     relBtn.addEventListener("click", () => {
      if (typeof closeMathPopover === "function") closeMathPopover(false);
      gmExec.releaseGrapple(gt.id);
     });
    }
   }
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
   if (gmExec && gmActions.length) {
    const matchIds = _gmRefToActionIds(item.id);
    const matchingActs = gmActions.filter(a => matchIds.includes(a.id));
    if (matchingActs.length) {
     const detailExecRow = appendText(detail, "div", "");
     detailExecRow.className = "gmPopoverDetailExecRow";
     for (const act of matchingActs) {
      detailExecRow.append(_buildGmExecButton(act, "detail"));
     }
    }
   }
   if (Array.isArray(item.grantedBy) && item.grantedBy.length && typeof renderSourceLinks === "function") {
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
     if (mod.source && typeof createRuleLink === "function") {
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
 const info = typeof resolveActionEconomyInfo === "function" ? resolveActionEconomyInfo(profile, session) : null;
 const items = info?.action || [];
 showMathPopover(trigger, "Standard Actions", [], "", [], null, pop =>
  renderPopoverRefList(pop, items, "Select an action to view its SW5e rule and active modifiers.", { profile, session, gmExecuteContext, zone: "action", trigger })
 );
}
function showBonusActionInfoDialog(trigger = getElementById("openBonusActionInfo"), profileOverride = null, sessionOverride = null, gmExecuteContext = null) {
 const profile = profileOverride || app.character?.profile || null;
 const session = sessionOverride || app.character?.session || null;
 const info = typeof resolveActionEconomyInfo === "function" ? resolveActionEconomyInfo(profile, session) : null;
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
 const info = typeof resolveActionEconomyInfo === "function" ? resolveActionEconomyInfo(profile, session) : null;
 const items = info?.reaction || [];
 const hint = info?.reactionUpgrades?.length
  ? "Select an action or topic to view its SW5e rule and active modifiers."
  : "Select a topic to view its SW5e rule.";
 showMathPopover(trigger, "Reactions", [], "", [], null, pop =>
  renderPopoverRefList(pop, items, hint, { profile, session })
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
 const profPart = stats.proficient ? signed(profile.proficiency) + " proficiency" : "not proficient";
 const abPart = signed(stats.abilityMod || 0) + " " + (stats.ability || "Strength");
 const extraHit = stats.toHit - (stats.abilityMod || 0) - (stats.proficient ? profile.proficiency : 0);
 const hitParts = [abPart, stats.proficient ? signed(profile.proficiency) + " proficiency" : ""];
 if (extraHit) hitParts.push(signed(extraHit) + " bonus");

 const baseDiceCount = (stats.baseDice !== undefined && stats.baseDice !== null) ? stats.baseDice : stats.dice;
 const dmgBase = (baseDiceCount && stats.die) ? (baseDiceCount + "d" + stats.die) : "1";
 const extraDmg = (stats.bonus || 0) - (stats.abilityMod || 0);
 const dmgParts = [dmgBase, stats.abilityMod ? signed(stats.abilityMod) + " " + (stats.ability || "Strength") : ""];
 if (extraDmg) dmgParts.push(signed(extraDmg) + " bonus");

 const cleanNotes = [];
 const seen = new Set();
 for (const n of (stats.notes || [])) {
  const s = String(n || "").trim();
  if (!s || /max\(|floor\(/i.test(s)) continue;
  const k = s.toLowerCase();
  if (seen.has(k)) continue;
  seen.add(k);
  cleanNotes.push(s);
 }

 const abShort = (stats.ability || "Strength").slice(0, 3).toUpperCase();
 const atkTerms = Array.isArray(stats.attackBreakdown) && stats.attackBreakdown.length
  ? stats.attackBreakdown.map(t => _formatAttackBreakdownTerm(t, signed)).filter(Boolean)
  : [
    { label: abShort, value: signed(stats.abilityMod || 0), signed: true },
    ...(stats.proficient ? [{ label: "Prof", value: signed(profile.proficiency), signed: true }] : []),
    ...(extraHit ? [{ label: "Modifier", value: signed(extraHit), signed: true }] : [])
   ];
 const dmgTerms = [{ value: dmgBase, raw: true }];
 if (Array.isArray(stats.damageBreakdown) && stats.damageBreakdown.length) {
  const baseTypeLow = String(stats.type || "").trim().toLowerCase();
  for (const t of stats.damageBreakdown) {
   if (t.value) {
    dmgTerms.push({ label: t.label, value: signed(t.value), signed: true, ...(t.source ? { source: t.source } : {}) });
   } else if (t.dice) {
    const tType = String(t.damageType || "").trim().toLowerCase();
    const dtSuffix = (tType && tType !== baseTypeLow) ? (" " + tType) : "";
    dmgTerms.push({ label: t.label, value: "+" + t.dice + dtSuffix, signed: true, ...(t.source ? { source: t.source } : {}) });
   }
  }
 } else {
  if (stats.abilityMod) dmgTerms.push({ label: abShort, value: signed(stats.abilityMod), signed: true });
  if (extraDmg) dmgTerms.push({ label: "Modifier", value: signed(extraDmg), signed: true });
 }
 const hasSpecialNoDice = Boolean((!stats.dice || !stats.die) && stats.override === "Special");
 const weaponFormulas = [
  ...(!stats.weaponProperties?.restriction && !stats.noAttackRoll ? [{
   label: "Attack",
   rule: "1d20 + Ability + Prof (if prof) + Bonuses",
   terms: atkTerms,
   total: _weaponToHitDisplay(stats)
  }] : []),
  ...(!hasSpecialNoDice ? [{
   label: "Damage",
   rule: "Weapon Dice + Ability + Bonuses",
   terms: dmgTerms,
   total: damageNotation(stats)
  }] : [])
 ];
 const wRule = item ? activeWeaponRule(item).rule : null;
 const props = stats.weaponProperties;
 const removedOnDetach = (item?.detached && props?.interlocking?.removesProperties) ? new Set(props.interlocking.removesProperties.map(normalizeName)) : null;
 const rawWProps = (stats.effectiveProperties?.length ? stats.effectiveProperties : wRule?.properties) || [];
 const wProps = rawWProps.filter(p => p && p !== "—" && (!removedOnDetach || !removedOnDetach.has(normalizeName(parsePropertySpec(p).name))));
 const propKeys = new Set(wProps.map(p => normalizeName(p)));
 const concentrationOutcome = props?.outcomes.find(effect => effect.params.trigger === "concentrationSave");
 const filteredNotes = cleanNotes.filter(n => !propKeys.has(normalizeName(n)) && !/^not proficient$/i.test(n));
 const extraContent = (wProps.length && (typeof buildPropertyChips === "function" || typeof ensureCollectionsLoaded === "function")) ? (pop => {
  const propWrap = appendText(pop, "div", "");
  propWrap.className = "weaponPopoverProps";
  if (props?.illumination) {
   const { bright, dim } = props.illumination;
   appendText(propWrap, "p", "While activated: " + (bright ? bright + " ft bright light plus " : "") + dim + " ft dim light");
  }
  if (props?.luminousSuppressed) appendText(propWrap, "p", "Luminous suppressed");
  for (const effect of props?.outcomes || []) {
   appendText(propWrap, "p", effect.property + " · " + weaponOutcomeSummary(effect, stats));
  }
  if (concentrationOutcome) {
   const label = appendText(propWrap, "label", "Damage taken ");
   const input = appendText(label, "input", "");
   input.type = "number";
   input.min = "1";
   input.step = "1";
   const output = appendText(propWrap, "p", "");
   output.setAttribute("aria-live", "polite");
   input.addEventListener("input", () => {
    const dc = weaponConcentrationDC(concentrationOutcome.params, input.valueAsNumber);
    output.textContent = dc == null ? "" : "Constitution save DC " + dc;
   });
  }
  const propDetail = document.createElement("div");
  propDetail.className = "swPropDetail";
  propDetail.hidden = true;
  if (typeof buildPropertyChips === "function") {
   const chips = buildPropertyChips(wProps, wRule?.category || "Weapon", propDetail, props?.light);
   if (chips) propWrap.append(chips, propDetail);
  } else if (typeof ensureCollectionsLoaded === "function") {
   ensureCollectionsLoaded().then(loaded => {
    if (loaded && typeof buildPropertyChips === "function" && propWrap.isConnected) {
     const chips = buildPropertyChips(wProps, wRule?.category || "Weapon", propDetail, props?.light);
     if (chips) propWrap.append(chips, propDetail);
    }
   });
  }
 }) : null;
 const isConjuredPop = Boolean(item?.conjured || wRule?._conjured);
 const popActions = wRule
  ? [{
    label: isConjuredPop ? "Full source rules" : "Full weapon rules",
    cls: "fullRulesBtn",
    onClick: () => isConjuredPop
     ? _openConjuredWeaponSource(wRule, name, stats, trigger, profile, session)
     : _openItemInfoLazy(item?.name || wRule.name || name, item)
   }]
  : [];
 const isUnarmedPop = !item && normalizeName(name) === "unarmed strike";
 const popOvKey = item ? (item.id || item.name) : (isUnarmedPop ? "unarmed" : "");
 const popOvLabel = item ? item.name : (isUnarmedPop ? "Unarmed strike" : name);
 if (popOvKey && session && !profile?.isStatblock && typeof openElementOverrideDialog === "function") {
  popActions.push({
   label: stats.hasManualOverride ? "Override *" : "Override",
   cls: "swPropChip" + (stats.hasManualOverride ? " is-adjusted" : ""),
   onClick: () => openElementOverrideDialog("weapon", popOvKey, popOvLabel, trigger)
  });
 }
 let wepMinFact = "";
 if (stats.minRollPerDie > 0) {
  const condPrefix = stats.minRollCondition ? (stats.minRollCondition + ": ") : "";
  const minStr = condPrefix + (typeof formatDiceWithMin === "function" ? formatDiceWithMin(stats.dice, stats.die, stats.minRollPerDie) : ("min " + stats.minRollPerDie + "/die")) + (stats.minRollTotal ? (" (min " + stats.minRollTotal + " total)") : "");
  if (stats.minRollSource && typeof createRuleLink === "function") {
   const wrap = document.createElement("span");
   wrap.append(document.createTextNode(minStr + " · "), createRuleLink(stats.minRollSource, stats.minRollSource, { profile, session }));
   wepMinFact = wrap;
  } else {
   wepMinFact = minStr + (stats.minRollSource ? (" (" + stats.minRollSource + ")") : "");
  }
 }
 const loadedAmmoFact = stats.loadedAmmo
  ? (typeof createRuleLink === "function"
    ? createRuleLink(stats.loadedAmmo, { kind: "equipment", name: stats.loadedAmmo }, { profile, session })
    : stats.loadedAmmo)
  : "";
 let enhFact = "";
 if ((stats.activeEnhancements || []).length) {
  const wrap = document.createElement("span");
  stats.activeEnhancements.forEach((enh, idx) => {
   if (idx > 0) wrap.append(document.createTextNode("; "));
   const link = typeof createRuleLink === "function"
    ? createRuleLink(enh.name, enh.source || { kind: "equipment", name: enh.name }, { profile, session })
    : document.createTextNode(enh.name);
   const det = [enh.damageBonus ? ("+" + enh.damageBonus + " damage") : "", enh.grantedLabel || "", enh.duration || ""].filter(Boolean).join(", ");
   wrap.append(link, document.createTextNode(det ? (" (" + det + ")") : ""));
  });
  enhFact = wrap;
 }
 let poisonFact = "";
 if ((stats.activePoisons || []).length) {
  const wrap = document.createElement("span");
  stats.activePoisons.forEach((pois, idx) => {
   if (idx > 0) wrap.append(document.createTextNode("; "));
   const link = typeof createRuleLink === "function"
    ? createRuleLink(pois.name, pois.source || { kind: "equipment", name: pois.name }, { profile, session })
    : document.createTextNode(pois.name);
   const det = [
    "DC " + pois.saveDC + " " + pois.saveAbility + (pois.masteryUpgraded ? " (Poisoner Mastery)" : ""),
    pois.damage + (pois.halfOnSuccess ? " (half on pass)" : ""),
    pois.shotsMax > 0 ? (pois.shotsRemaining + "/" + pois.shotsMax + " shots") : "",
    pois.duration,
    pois.nat1Max ? "Nat 1 save = max damage" : "",
    pois.extraHit ? "+1 hit/ammo" : "",
    pois.tradeoffText || ""
   ].filter(Boolean).join(" · ");
   wrap.append(link, document.createTextNode(det ? (" — " + det) : ""));
  });
  poisonFact = wrap;
 }
 const dedupedNotes = filteredNotes.filter(n => {
  const low = String(n || "").toLowerCase();
  if ((stats.activePoisons || []).some(p => low.startsWith(String(p.name || "").toLowerCase() + ":"))) return false;
  if ((stats.activeEnhancements || []).some(e => low.startsWith(String(e.name || "").toLowerCase() + ":"))) return false;
  return true;
 });
 const conjuredSourceFact = (isConjuredPop && wRule?._conjuredSource)
  ? (typeof createRuleLink === "function"
    ? createRuleLink(wRule._conjuredSourceName || wRule._conjuredSource.name || name, wRule._conjuredSource, { profile, session })
    : (wRule._conjuredSourceName || wRule._conjuredSource.name || ""))
  : "";
 const grantedBy = opts && opts.grantedBy ? opts.grantedBy : null;
 const grantedByFact = grantedBy
  ? (grantedBy.source && typeof createRuleLink === "function"
    ? createRuleLink(grantedBy.label || grantedBy.source.name || "Feature", grantedBy.source, { profile, session })
    : (grantedBy.label || ""))
  : "";
 showMathPopover(trigger, name + " calculation", [
  ["Source", conjuredSourceFact],
  ["Granted by", grantedByFact],
  ["Trigger", grantedBy?.condition || ""],
  ["Attack", stats.noAttackRoll ? (stats.noAttackRollLabel || "No attack roll") : ""],
  ["Damage", hasSpecialNoDice ? "Special (see weapon rules)" : ""],
  ["Loaded ammo", loadedAmmoFact],
  ["Enhancement", enhFact],
  ["Applied poison", poisonFact],
  ["Proficiency", stats.proficient ? "" : "Not proficient"],
  ["Minimum roll", wepMinFact],
  ["Crit range", stats.critMin && stats.critMin < 20 ? stats.critMin + "–20" : ""],
  ["Crit bonus", stats.critDice > 0 ? "+" + stats.critDice + " extra weapon " + (stats.critDice === 1 ? "die" : "dice") : ""]
 ], dedupedNotes.join(" · "), popActions, weaponFormulas, extraContent);
}

/* Shared Statblock & Companion Attack Math Popover (Pass 5R.69b PC-parity) */
function buildStatblockAttackMathModel(name, item, opts = {}) {
 const a = item?.attack;
 if (!a || typeof a !== "object") return null;
 const fmtSigned = n => {
  const v = Number(n) || 0;
  return v >= 0 ? "+" + v : "\u2212" + Math.abs(v);
 };
 const atkStats = opts.attackStats || null;
 const pbDelta = Number.isFinite(Number(opts.pbDelta)) ? Number(opts.pbDelta) : 0;
 const rawBaseHit = Number.isFinite(Number(opts.baseToHit))
  ? Number(opts.baseToHit)
  : (atkStats && Number.isFinite(atkStats.baseToHit)
   ? atkStats.baseToHit
   : (Number.isFinite(Number(a.toHit)) ? Number(a.toHit) - pbDelta : null));
 const atkBonus = atkStats && Number.isFinite(atkStats.attackBonus) ? atkStats.attackBonus : 0;
 const finalToHit = atkStats && Number.isFinite(atkStats.toHit)
  ? atkStats.toHit
  : (rawBaseHit !== null ? rawBaseHit + pbDelta + atkBonus : null);

 const dmgBonus = atkStats && Number.isFinite(atkStats.damageBonus) ? atkStats.damageBonus : 0;
 const extraDice = Array.isArray(atkStats?.extraDice) ? atkStats.extraDice : [];
 const critMin = atkStats && Number.isFinite(atkStats.critMin) ? atkStats.critMin : 20;
 const atkBreakdown = Array.isArray(atkStats?.attackBreakdown) ? atkStats.attackBreakdown : [];
 const dmgBreakdown = Array.isArray(atkStats?.damageBreakdown) ? atkStats.damageBreakdown : [];

 const formulas = [];
 if (rawBaseHit !== null && finalToHit !== null) {
  const atkTerms = [{ label: "Statblock", value: fmtSigned(rawBaseHit), signed: true }];
  if (pbDelta !== 0) {
   atkTerms.push({ label: "PC PB scaling", value: fmtSigned(pbDelta), signed: true });
  }
  const hasAtkDice = Array.isArray(atkStats?.attackBonusDice) && atkStats.attackBonusDice.length > 0;
  if (atkBreakdown.length) {
   for (const t of atkBreakdown) {
    if (!t) continue;
    if (t.die || t.dice) {
     const term = _formatAttackBreakdownTerm(t, fmtSigned);
     if (term) atkTerms.push(term);
     continue;
    }
    if (!t.value) continue;
    atkTerms.push({ label: t.label || "Modifier", value: fmtSigned(t.value), signed: true, ...(t.source ? { source: t.source } : {}) });
   }
  } else if (atkBonus !== 0) {
   atkTerms.push({ label: "Active modifiers", value: fmtSigned(atkBonus), signed: true });
  }
  const hasActiveAtkMod = atkBonus !== 0 || hasAtkDice;
  const atkRule = pbDelta !== 0
   ? (hasActiveAtkMod ? "1d20 + Statblock base + PC PB scaling + Active modifiers" : "1d20 + Statblock base + PC PB scaling")
   : (hasActiveAtkMod ? "1d20 + Statblock base + Active modifiers" : "1d20 + Statblock attack bonus");
  formulas.push({
   label: "Attack",
   rule: atkRule,
   terms: atkTerms,
   total: (atkStats && atkStats.toHitDisplay) ? String(atkStats.toHitDisplay) : fmtSigned(finalToHit)
  });
 }

 const _fmtSbFormula = raw => {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (typeof parseDiceFormula === "function" && typeof formatGroupedDamageNotation === "function") {
   try {
    const p = parseDiceFormula(s, { allowSuffix: true });
    if (p && !p.suffix && ((p.terms && p.terms.length) || p.bonus !== 0)) {
     return formatGroupedDamageNotation([{ terms: p.terms, bonus: p.bonus }], { includeType: false });
    }
   } catch {}
  }
  return s.replace(/(^|[\s(\/])-(?=\d)/g, "$1\u2212");
 };
 const hits = Array.isArray(a.hits) ? a.hits : [];
 if (hits.length) {
  const dmgTerms = [];
  const totalParts = [];
  const groupedOrder = [];
  const groupedByType = new Map();
  let canGroupAll = typeof parseDiceFormula === "function" && typeof formatGroupedDamageNotation === "function";
  const getSbGroup = rawType => {
   const display = String(rawType || "").trim();
   const key = display.toLowerCase();
   if (!groupedByType.has(key)) {
    const g = { key, display, components: [], avg: 0, hasBaseAvg: false };
    groupedByType.set(key, g);
    groupedOrder.push(g);
   }
   return groupedByType.get(key);
  };
  hits.forEach((h, i) => {
   const fStr = _fmtSbFormula(h.formula);
   const dt = h.damageType ? " " + h.damageType : "";
   dmgTerms.push({ value: (fStr || String(h.average || "0")) + dt, raw: true });
   const bonusDelta = (i === 0 ? dmgBonus : 0);
   if (canGroupAll) {
    try {
     const rawF = String(h.formula || "").trim();
     const p = rawF ? parseDiceFormula(rawF, { allowSuffix: true }) : { terms: [], bonus: Number(h.average) || 0, suffix: "" };
     if (p && !p.suffix) {
      const g = getSbGroup(h.damageType);
      g.components.push({ terms: p.terms || [], bonus: (p.bonus || 0) + bonusDelta, damageType: h.damageType || "" });
      const baseAvg = Number.isFinite(Number(h.average)) ? Math.max(0, Number(h.average) + bonusDelta) : 0;
      g.avg += baseAvg;
      g.hasBaseAvg = g.hasBaseAvg || Number.isFinite(Number(h.average));
     } else {
      canGroupAll = false;
     }
    } catch {
     canGroupAll = false;
    }
   }
   if (i === 0 && dmgBonus !== 0) {
    const adjAvg = Number.isFinite(Number(h.average)) ? Math.max(0, Number(h.average) + dmgBonus) : h.average;
    const spacedBonus = dmgBonus > 0 ? ("+ " + dmgBonus) : ("\u2212 " + Math.abs(dmgBonus));
    totalParts.push(`${adjAvg} (${fStr} ${spacedBonus})${dt}`);
   } else {
    totalParts.push(fStr ? `${h.average} (${fStr})${dt}` : `${h.average}${dt}`);
   }
  });
  if (dmgBreakdown.length) {
   for (const t of dmgBreakdown) {
    if (!t || !t.value) continue;
    dmgTerms.push({ label: t.label || "Modifier", value: fmtSigned(t.value), signed: true, ...(t.source ? { source: t.source } : {}) });
   }
  } else if (dmgBonus !== 0) {
   dmgTerms.push({ label: "Active modifiers", value: fmtSigned(dmgBonus), signed: true });
  }
  for (const xd of extraDice) {
   const xdLabel = `${xd.dice}${xd.damageType ? " " + xd.damageType : ""}`;
   dmgTerms.push({ label: xd.source || "Bonus", value: "+" + xdLabel, signed: true, ...(xd.sourceObj ? { source: xd.sourceObj } : {}) });
   totalParts.push(xdLabel);
   if (canGroupAll) {
    try {
     const p = parseDiceFormula(String(xd.dice || ""), { allowSuffix: true });
     if (p && !p.suffix) {
      const g = getSbGroup(xd.damageType || hits[0]?.damageType || "");
      g.components.push({ terms: p.terms || [], bonus: p.bonus || 0, damageType: g.display });
      if (g.hasBaseAvg) {
       const xdAvg = (p.terms || []).reduce((s, t) => s + t.count * (t.die + 1) / 2, p.bonus || 0);
       g.avg += Math.floor(xdAvg);
      }
     } else {
      canGroupAll = false;
     }
    } catch {
     canGroupAll = false;
    }
   }
  }
  let finalTotal = totalParts.join(" + ");
  if (canGroupAll && groupedOrder.length) {
   finalTotal = groupedOrder.map(g => {
    const expr = formatGroupedDamageNotation(g.components, { includeType: false });
    const dt = g.display ? (" " + g.display) : "";
    if (!expr) return "";
    return g.hasBaseAvg ? `${g.avg} (${expr})${dt}` : `${expr}${dt}`;
   }).filter(Boolean).join(" + ");
  }
  const hasExtraDmg = dmgBonus !== 0 || extraDice.length > 0;
  formulas.push({
   label: "Damage",
   rule: hasExtraDmg ? "Attack Dice + Active Modifiers" : "Attack Dice",
   terms: dmgTerms,
   total: finalTotal
  });
 }

 const versatileStr = Array.isArray(a.versatileHits) && a.versatileHits.length
  ? a.versatileHits.map(h => `${h.average} (${_fmtSbFormula(h.formula)})${h.damageType ? " " + h.damageType : ""}`).join(" + ")
  : "";

 const facts = [
  ["Attack Type", a.kind || ""],
  ["Reach", a.reach || ""],
  ["Range", a.range || ""],
  ["Target", a.target || ""],
  ["Versatile (2H)", versatileStr],
  ["Critical Range", critMin < 20 ? `${critMin}\u201320` : ""],
  ["Condition Rule", opts.conditionRuleText || ""]
 ].filter(([, v]) => Boolean(v));

 const notes = Array.isArray(atkStats?.modifiers) ? [...new Set(atkStats.modifiers.filter(Boolean))] : [];
 return { title: name + " calculation", facts, notes, formulas };
}
function showStatblockAttackMathPopover(trigger, name, item, opts = {}) {
 if (typeof showMathPopover !== "function") return;
 const model = buildStatblockAttackMathModel(name, item, opts);
 if (!model) return;
 const actions = typeof opts.onFullRules === "function"
  ? [{ label: "Full attack rules", cls: "fullRulesBtn", onClick: () => opts.onFullRules() }]
  : [];
 showMathPopover(trigger, model.title, model.facts, model.notes.join(" · "), actions, model.formulas);
}
function openZeroHpStopperDialog(promptData, trigger = null) {
 const stoppers = Array.isArray(promptData) ? promptData : promptData?.stoppers;
 const preState = Array.isArray(promptData) ? null : promptData?.preState;
 if (!Array.isArray(stoppers) || !stoppers.length) return;
 const {dialog, form, note, confirm} = createModalFrame("Reduced to 0 HP", trigger);
 note("You dropped to 0 HP. Activate a reduced-to-0 HP feature to drop to 1 HP instead, or stay at 0 HP.");
 let selectedIdx = 0;
 const list = appendText(form, "div", "");
 list.className = "stack";
 const radios = stoppers.map((s, idx) => {
  const btn = appendText(list, "button", "");
  btn.type = "button";
  btn.className = "swPropChip";
  btn.setAttribute("aria-pressed", String(idx === selectedIdx));
  let costTag = "";
  if (s.saveDCBase) costTag = " · DC " + s.currentSaveDC + " " + (s.saveAbility || "Constitution") + " save";
  else if (s.pointPool) costTag = " · " + (s.pointCost === "all" ? ("All " + s.availablePoints) : s.pointCost) + " " + s.pointPool.charAt(0).toUpperCase() + s.pointPool.slice(1) + " pt" + (s.pointCost === 1 ? "" : "s");
  else if (s.consumeEffect) costTag = " · Ends " + s.consumeEffect;
  btn.textContent = s.name + costTag;
  btn.addEventListener("click", () => {
   selectedIdx = idx;
   radios.forEach((b, i) => b.setAttribute("aria-pressed", String(i === selectedIdx)));
  });
  return btn;
 });
 const footer = form.querySelector("footer");
 form.insertBefore(list, footer);
 confirm.type = "submit";
 confirm.textContent = "Drop to 1 HP";
 form.addEventListener("submit", e => {
  e.preventDefault();
  const s = stoppers[selectedIdx];
  dialog.close();
  if (!s) return;
  update("Used " + s.name + " (dropped to 1 HP)", next => {
   next.hp = 1;
   if (preState?.rage && !next.rage) next.rage = { ...preState.rage };
   if (preState?.concentration && !next.concentration) next.concentration = preState.concentration;
   next.spent = next.spent || {};
   if (s.resourceId) next.spent[s.resourceId] = (next.spent[s.resourceId] || 0) + 1;
   if (s.saveCountKey) next.spent[s.saveCountKey] = (next.spent[s.saveCountKey] || 0) + 1;
   if (s.consumeEffect) {
    next.effects = (next.effects || []).filter(ef => normalizeName(ef.name) !== normalizeName(s.consumeEffect));
    _clearRemovedDurationBoundTempHp(next, s.consumeEffect);
   }
   if (s.pointPool) {
    const spendAmt = s.pointCost === "all" ? (Number(s.availablePoints) || 0) : (Number(s.pointCost) || 1);
    if (s.pointPool === "force") {
     const fromTemp = Math.min(Math.max(0, next.tempForce || 0), spendAmt);
     next.tempForce = Math.max(0, (next.tempForce || 0) - fromTemp);
     next.forceUsed = (next.forceUsed || 0) + (spendAmt - fromTemp);
    } else if (s.pointPool === "tech") {
     const fromTemp = Math.min(Math.max(0, next.tempTech || 0), spendAmt);
     next.tempTech = Math.max(0, (next.tempTech || 0) - fromTemp);
     next.techUsed = (next.techUsed || 0) + (spendAmt - fromTemp);
    }
    else if (s.pointPool === "focus") next.spent.focus = (next.spent.focus || 0) + spendAmt;
   }
  });
 });
 dialog.showModal();
}
function runCrossFeatureTriggers(targetName, triggerEl = null) {
 if (!app?.character?.profile || !app?.character?.session) return false;
 if (typeof resolveCrossFeatureTriggers !== "function") return false;
 const { profile, session } = app.character;
 const triggers = resolveCrossFeatureTriggers(profile, session, targetName);
 if (!triggers.length) return false;
 const interp = text => typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(text || "", profile, session) : (text || "");
 const { dialog, form, body, confirm } = createModalFrame(targetName + " — Triggers", triggerEl);
 confirm.textContent = "Done";
 for (const trig of triggers) {
  const card = appendText(body, "div", "");
  card.className = "castTriggerCard";
  const head = appendText(card, "div", "");
  head.className = "castTriggerHead";
  if (trig.source && typeof createRuleLink === "function") {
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
    if (atMax) resBtn.title = "Already at maximum";
    else resBtn.removeAttribute("title");
   };
   syncBtn();
   resBtn.addEventListener("click", () => {
    update("Gained +" + amt + " " + (trig.label || trig.resourceId) + " (" + targetName + ")", (next, prof) => {
     if (typeof executeCrossFeatureTrigger === "function") {
      executeCrossFeatureTrigger(prof, next, trig);
     } else {
      const resNow = characterResources(prof, next).find(r => r.id === trig.resourceId);
      const maxNow = resNow ? resNow.max : 1;
      const curVal = resNow ? resNow.value : 0;
      const curSpent = Math.max(0, maxNow - curVal);
      next.spent = next.spent || {};
      next.spent[trig.resourceId] = Math.max(0, curSpent - amt);
     }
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
     if (active) effBtn.title = "Already active";
     else effBtn.removeAttribute("title");
    };
    syncEffBtn();
    effBtn.addEventListener("click", () => {
     update("Applied " + effName + " (" + targetName + ")", (next, prof) => {
      if (typeof executeCrossFeatureTrigger === "function") {
       executeCrossFeatureTrigger(prof, next, trig);
      }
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
function openSelfOrAllyActionPrompt({ title, ag, auraRad, linkedRes, hasPointCost, agCostPool, agCostAmt, interp, trigger }) {
 const { dialog, form, body, note, confirm } = createModalFrame(title, trigger || null);
 let chosenTarget = "self";
 const selfDesc = interp(ag.selfNote || ag.summary || ("Apply " + title + " to yourself."));
 const allyDesc = interp(ag.allyNote || ag.summary || ("Apply " + title + " to an ally within " + auraRad + "."));
 note("Choose target for " + title + ":");
 const targetRow = appendText(body, "div", "");
 targetRow.className = "row wrap";
 targetRow.style.marginTop = "8px";
 const descEl = appendText(body, "p", selfDesc);
 descEl.className = "muted";
 descEl.style.marginTop = "8px";
 const btns = [
  ["self", "Self"],
  ["allies", "Ally (" + auraRad + ")"]
 ].map(([val, lbl]) => {
  const b = appendText(targetRow, "button", lbl);
  b.type = "button";
  b.className = "swPropChip";
  b.setAttribute("aria-pressed", String(val === chosenTarget));
  b.addEventListener("click", () => {
   chosenTarget = val;
   btns.forEach(([v, el]) => el.setAttribute("aria-pressed", String(v === chosenTarget)));
   descEl.textContent = val === "allies" ? allyDesc : selfDesc;
   confirm.textContent = "Use (" + (val === "allies" ? "Ally" : "Self") + ")";
  });
  return [val, b];
 });
 confirm.textContent = "Use (Self)";
 form.addEventListener("submit", ev => {
  ev.preventDefault();
  dialog.close();
  const targetTag = chosenTarget === "allies" ? ("Ally · " + auraRad) : "Self";
  update("Used " + title + " (" + targetTag + ")", next => {
   if (linkedRes && linkedRes.id) {
    next.spent = next.spent || {};
    next.spent[linkedRes.id] = (next.spent[linkedRes.id] || 0) + 1;
   }
   if (hasPointCost && agCostAmt > 0) {
    if (agCostPool === "force") spendForcePoints(next, agCostAmt);
    else if (agCostPool === "tech") spendTechPoints(next, agCostAmt);
    else if (agCostPool === "focus") { next.spent = next.spent || {}; next.spent.focus = (next.spent.focus || 0) + agCostAmt; }
   }
  });
  if (typeof runCrossFeatureTriggers === "function") runCrossFeatureTriggers(title, trigger || null);
 });
 dialog.showModal();
}
