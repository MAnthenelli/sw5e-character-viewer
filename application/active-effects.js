let selectedEffectName = "";
let selectedEffectChoiceVal = "";
let selectedEffectChoicesMulti = new Set();
let selectedEffectGroup = "conditions";

function formatDurationSpec(spec) {
  if (!spec || typeof spec !== "object") return "";
  const a = spec.anchor;
  if (!a || a === "instant" || a === "onUse" || a === "permanent") return "";
  if (a === "concentration") return "Concentration";
  if (a === "endOfOwnTurn") return "Until end of your turn";
  if (a === "startOfOwnNextTurn") return "Until start of your next turn";
  if (a === "endOfOwnNextTurn") return "Until end of your next turn";
  if (a === "endOfTargetTurn") return "Until end of target's turn";
  if (a === "startOfTargetNextTurn") return "Until start of target's next turn";
  if (a === "endOfTargetNextTurn") return "Until end of target's next turn";
  if (a === "startOfSourceNextTurn") return "Until start of source's next turn";
  if (a === "endOfSourceNextTurn") return "Until end of source's next turn";
  if (a === "untilShortRest") return "Until short rest";
  if (a === "untilShortOrLongRest") return "Until short or long rest";
  if (a === "untilLongRest") return "Until long rest";
  if (a === "timed" && Number(spec.value) > 0 && spec.unit) {
    const v = Number(spec.value);
    const u = String(spec.unit).toLowerCase();
    return v + " " + u + (v === 1 ? "" : "s");
  }
  return "";
}

function _normDurText(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/\bmins?\b/g, "minute")
    .replace(/\bminutes\b/g, "minute")
    .replace(/\bhrs?\b/g, "hour")
    .replace(/\bhours\b/g, "hour")
    .replace(/\brounds\b/g, "round")
    .replace(/\bdays\b/g, "day")
    .replace(/\byour next turn\b/g, "next turn")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function isDurationDuplicated(durText, existingTexts) {
  const nd = _normDurText(durText);
  if (!nd) return true;
  const combined = _normDurText((existingTexts || []).filter(Boolean).join(" "));
  if (!combined) return false;
  if (combined.includes(nd)) return true;
  const stripped = nd.replace(/^until /, "");
  return Boolean(stripped && combined.includes(stripped));
}

function isActiveEffectBodyDuplicated(bodyText, headerText) {
  const nb = _normDurText(bodyText);
  const nh = _normDurText(headerText);
  if (!nb || !nh) return false;
  return nh === nb || nh.includes(nb);
}

function _turnTriggerActionZone(noteText) {
  const m = String(noteText || "").trim().match(/^(bonus action|action|reaction)\b/i);
  if (!m) return "";
  const low = m[1].toLowerCase();
  return low === "bonus action" ? "bonus" : low;
}

function isTurnTriggerRedundantInActiveStatus(trig, cue, ctx = null) {
  if (!trig || !cue || !cue.note) return true;
  const existingBodyTexts = Array.isArray(ctx?.existingBodyTexts) ? ctx.existingBodyTexts : [];
  const normNote = _normDurText(cue.note);
  if (normNote && existingBodyTexts.some(t => {
    const nt = _normDurText(t);
    return Boolean(nt && nt.includes(normNote));
  })) {
    return true;
  }
  if (trig.actor === "self" && trig.timing === "startOfTurn") {
    const zone = _turnTriggerActionZone(cue.note);
    if (zone && ctx?.grantedZonesByEffect instanceof Map) {
      const effKey = normalizeName(ctx.effectName || "");
      const zones = effKey ? ctx.grantedZonesByEffect.get(effKey) : null;
      if (zones && zones.has(zone)) return true;
    }
  }
  return false;
}

function formatTurnTriggerCue(trig, profile, session, interpOpts = null) {
  if (!trig || typeof trig !== "object") return null;
  const baseTiming = trig.timing === "startOfTurn" ? "Start of turn"
    : trig.timing === "endOfTurn" ? "End of turn"
    : trig.timing === "enterArea" ? "On entering area"
    : "";
  if (!baseTiming) return null;
  const actorPrefix = trig.actor === "target" ? "Target · " : (trig.actor === "source" ? "Source · " : "");
  const areaSuffix = trig.inArea && trig.timing !== "enterArea" ? " (in area)" : "";
  const label = actorPrefix + baseTiming + areaSuffix;
  const rawNote = String(trig.note || "").trim();
  const note = typeof resolveTurnTriggerText === "function"
    ? resolveTurnTriggerText(trig, profile, session, interpOpts)
    : (typeof interpolateRuleTokens === "function"
      ? interpolateRuleTokens(rawNote, profile, session, interpOpts)
      : rawNote);
  return { label, note };
}

function renderEffects(profile, session) {
  const root = getElementById("effects");
  const condRoot = getElementById("conditionList");
  root.replaceChildren();
  condRoot.replaceChildren();
  let count = 0;
  const interp = (txt, iOpts = null) => (typeof interpolateRuleTokens === "function"
    ? interpolateRuleTokens(txt || "", profile, session, iOpts)
    : String(txt || ""));

  const makeEntry = (container, id, name, noteText, toneClass = "") => {
    const row = appendText(container, "article", "");
    row.className = "activeEffectCard" + (toneClass ? " " + toneClass : "");
    row.dataset.entry = id;
    const head = appendText(row, "div", "");
    head.className = "activeEffectHead";
    const nameEl = appendText(head, "b", name);
    nameEl.className = "activeEffectName";
    if (typeof prependUiIcon === "function") {
      const condIconKey = typeof resolveConditionIconKey === "function" ? resolveConditionIconKey(name) : "";
      if (toneClass === "is-concentration") {
        prependUiIcon(nameEl, "concentration", { className: "swUiIcon--inline", hostClass: "has-ui-icon" });
      } else if (condIconKey) {
        prependUiIcon(nameEl, condIconKey, { className: "swUiIcon--inline", hostClass: "has-ui-icon" });
      }
    }
    if (noteText) appendText(head, "span", noteText).className = "entryNote";
    count++;
    return row;
  };

  const effectActionBar = row => {
    let bar = row.querySelector(":scope > .effectActions");
    if (!bar) {
      bar = appendText(row, "div", "");
      bar.className = "row wrap effectActions";
    }
    return bar;
  };
  const addFullRulesBtn = (parent, labelName, cb) => {
    const b = appendText(parent, "button", "Full rules");
    b.type = "button";
    b.className = "fullRulesBtn";
    b.setAttribute("aria-label", "Full rules for " + labelName);
    b.addEventListener("click", cb);
    return b;
  };

  const grantedZonesByEffect = new Map();
  const _addGrantedZone = (srcName, zone) => {
    const k = normalizeName(srcName || "");
    const z = String(zone || "").toLowerCase();
    if (!k || !z) return;
    if (!grantedZonesByEffect.has(k)) grantedZonesByEffect.set(k, new Set());
    grantedZonesByEffect.get(k).add(z);
  };
  if (typeof resolveGrantedActions === "function") {
    for (const ga of resolveGrantedActions(profile, session)) {
      if (ga && ga.zone && ga.source?.name) _addGrantedZone(ga.source.name, ga.zone);
    }
  }
  if (typeof resolveAnimatedWeaponAttacks === "function") {
    for (const card of resolveAnimatedWeaponAttacks(profile, session)) {
      if (card && card.actionZone && card.effectName) _addGrantedZone(card.effectName, card.actionZone);
    }
  }
  const concNames = typeof activeConcentrations === "function" ? activeConcentrations(session) : [session.concentration, session.concentration2].filter(Boolean);
  const concNormSet = new Set(concNames.map(normalizeName));
  const dualConcTrigs = concNames.length >= 2 && typeof resolveCastingEffects === "function"
    ? (resolveCastingEffects(profile, session).dualConcentrationTriggers || [])
    : [];
  for (const cName of concNames) {
    const cNorm = normalizeName(cName);
    const hasRow = Boolean(cNorm && (session.effects || []).some(e => normalizeName(e.name) === cNorm));
    if (hasRow) continue;
    const power = powerRule(cName);
    const row = makeEntry(root, "concentration", concNames.length >= 2 ? "Concentrating (Dual)" : "Concentrating", cName, "is-concentration");
    if (power?.duration) appendText(row, "p", power.duration);
    for (const trig of dualConcTrigs) {
      const cue = formatTurnTriggerCue(trig, profile, session);
      if (!cue || !cue.note) continue;
      const tp = appendText(row, "p", "");
      tp.className = "effectTrigger";
      appendText(tp, "strong", cue.label + ": ");
      tp.appendChild(document.createTextNode(cue.note));
    }
    const actRow = appendText(row, "div", "");
    actRow.className = "row wrap effectActions";
    if (power) addFullRulesBtn(actRow, power.name, () => showPowerInfo(power));
    const dropBtn = appendText(actRow, "button", "Drop concentration");
    dropBtn.type = "button";
    dropBtn.addEventListener("click", () => {
      let _onEndNote = "";
      update("Ended concentration on " + cName, (next, prof) => {
        const res = endConcentration(next, cName, { reason: "end", profile: prof || profile });
        const sums = (res?.onEndResults || []).map(r => r.summary).filter(Boolean);
        if (sums.length) _onEndNote = sums.join(" · ");
      });
      if (_onEndNote && typeof notice !== "undefined") {
        notice = "Ended concentration on " + cName + " — " + _onEndNote;
        if (typeof renderFeedback === "function") renderFeedback();
      }
    });
  }

  if (session.rage) {
    const isSplashRage = session.rage.source === "Splashclass";
    const isPersistentRage = !isSplashRage && classLevelOf(profile, "Berserker") >= 15;
    const rageDmgDisp = isSplashRage ? 2 : (typeof effectiveRageStats === "function" ? effectiveRageStats(profile, session).rageDamage : profile.rageDamage);
    const rageGrant = isSplashRage && typeof SW5E_SPLASHCLASS_IMPROVEMENTS !== "undefined"
      ? (SW5E_SPLASHCLASS_IMPROVEMENTS.find(x => normalizeName(x.className) === "berserker")?.effects || []).find(e => e.type === "actionGrant")
      : null;
    const rageDur = formatDurationSpec(rageGrant?.durationSpec || { anchor: "timed", value: 1, unit: "minute" });
    const rageSummaryParts = ["Resistance: " + resistanceNames(profile, session).join(", ")];
    if (rageDur) rageSummaryParts.push(rageDur);
    const row = makeEntry(root, "rage", isSplashRage ? "Rage · Splashclass" : (session.rage.frenzy ? "Rage · Frenzied" : "Rage"),
      rageSummaryParts.join(" · "));
    const rageEffects = typeof collectCharacterEffects === "function" ? collectCharacterEffects(profile, session) : [];
    const hasFocusedRageActive = rageEffects.some(e => e.type === "weaponRule" && e.kind === "focusedRage");
    const hasRagingIntimAdv = rageEffects.some(e => e.type === "conditionalCheckMod" && e.mode === "advantage" && e.when?.state === "raging" && Array.isArray(e.skills) && e.skills.some(s => normalizeName(s) === "intimidation"));
    appendText(row, "p",
      "Advantage on Strength checks and saves. " + signed(rageDmgDisp) + " damage on " + (hasFocusedRageActive ? "Strength or Dexterity" : "Strength") + " melee weapon attacks." +
      (hasRagingIntimAdv ? " Advantage on Intimidation checks while raging." : "") +
      (isPersistentRage ? " Persistent Rage: ends early only if unconscious or ended." : "") +
      (session.rage.exhaustionDue ? " Gain 1 exhaustion when this Rage ends." : ""));
    const rageTriggers = isSplashRage
      ? (Array.isArray(rageGrant?.turnTriggers) ? rageGrant.turnTriggers : [])
      : (isPersistentRage ? [] : [{ timing: "endOfTurn", actor: "self", kind: "prompt", note: "Ends early if you haven't taken a hostile action or taken damage since your last turn." }]);
    for (const trig of rageTriggers) {
      const cue = formatTurnTriggerCue(trig, profile, session);
      if (cue && cue.note) {
        const tp = appendText(row, "p", "");
        tp.className = "effectTrigger";
        appendText(tp, "strong", cue.label + ": ");
        tp.appendChild(document.createTextNode(cue.note));
      }
    }
    const actRow = appendText(row, "div", "");
    actRow.className = "row wrap effectActions";
    const rageRuleText = isSplashRage
      ? (typeof SW5E_SPLASHCLASS_IMPROVEMENTS !== "undefined" ? (SW5E_SPLASHCLASS_IMPROVEMENTS.find(x => normalizeName(x.className) === "berserker")?.description || "") : "")
      : classRule(profile, "Rage");
    addFullRulesBtn(actRow, "Rage", ev => {
      if (typeof openRuleElement === "function") {
        const ref = isSplashRage
          ? { kind: "splashclassImprovement", name: "Splashclass Improvement (Berserker)" }
          : { kind: "classFeature", name: "Rage", className: "Berserker" };
        if (openRuleElement(ref, ev?.currentTarget || null, { extraFacts: [["Resistance", resistanceNames(profile, session).join(", ")]] })) return;
      }
      showInfo(isSplashRage ? "Splashclass: Rage" : "Rage", [["Resistance", resistanceNames(profile, session).join(", ")]], rageRuleText);
    });
    const endRageBtn = appendText(actRow, "button", "End Rage");
    endRageBtn.type = "button";
    endRageBtn.addEventListener("click", () => {
      let _onEndNote = "";
      update("Ended Rage", (next, prof) => {
        const res = endRage(next, { profile: prof || profile, reason: "end" });
        const sums = (Array.isArray(res) ? res : []).map(r => r.summary).filter(Boolean);
        if (sums.length) _onEndNote = sums.join(" · ");
      });
      if (_onEndNote && typeof notice !== "undefined") {
        notice = "Ended Rage — " + _onEndNote;
        if (typeof renderFeedback === "function") renderFeedback();
      }
    });
  }

  const conditions = conditionState(session, profile);
  if (session.reckless) {
    const reckDur = formatDurationSpec({ anchor: "startOfOwnNextTurn" });
    const row = makeEntry(root, "reckless", "Reckless Attack", ["Advantage on Strength melee attacks · incoming advantage", reckDur].filter(Boolean).join(" · "));
    appendText(row, "p", "Advantage on melee weapon attack rolls using Strength during this turn; attack rolls against you have advantage until your next turn.");
    const actRow = appendText(row, "div", "");
    actRow.className = "row wrap effectActions";
    addFullRulesBtn(actRow, "Reckless Attack", ev => {
      if (typeof openRuleElement === "function" && openRuleElement({ kind: "classFeature", name: "Reckless Attack", className: "Berserker" }, ev?.currentTarget || null)) return;
      showInfo("Reckless Attack", [["Source", "Berserker 2"]], classRule(profile, "Reckless Attack"));
    });
    const endReckBtn = appendText(actRow, "button", "End Reckless Attack");
    endReckBtn.type = "button";
    endReckBtn.addEventListener("click", () => update("Cleared Reckless Attack", next => { next.reckless = false; }));
  }

  for (const ce of session.consumableEffects || []) {
    if (ce?.targetItemId) continue;
    const ceDur = (ce.durationSpec ? formatDurationSpec(ce.durationSpec) : "") || ce.duration || "Active";
    const cePhaseLabel = ce.substance?.phase === "high" ? "High" : (ce.substance?.phase === "low" ? "Low" : "");
    const ceSub = [ce.targetWeaponName || "", cePhaseLabel, ceDur].filter(Boolean).join(" · ");
    const row = makeEntry(root, "consumable:" + ce.id, ce.name, ceSub);
    const ceBodyTexts = [];
    if (ce.note) {
      const ceNoteTxt = interp(ce.note);
      appendText(row, "p", ceNoteTxt);
      ceBodyTexts.push(ceNoteTxt);
    }
    for (const trig of (Array.isArray(ce.turnTriggers) ? ce.turnTriggers : [])) {
      const cue = formatTurnTriggerCue(trig, profile, session);
      if (!cue || !cue.note) continue;
      if (ceBodyTexts.some(t => _normDurText(t).includes(_normDurText(cue.note)))) continue;
      const tp = appendText(row, "p", "");
      tp.className = "effectTrigger";
      appendText(tp, "strong", cue.label + ": ");
      tp.appendChild(document.createTextNode(cue.note));
    }
    const actRow = appendText(row, "div", "");
    actRow.className = "row wrap effectActions";
    if (ce.substance?.phase === "high") {
      const lowBtn = appendText(actRow, "button", "Enter Low (" + (ce.substance.lowDuration || "10 minutes") + ")");
      lowBtn.type = "button";
      lowBtn.addEventListener("click", () =>
        update(ce.name + " (Low)", next => {
          const target = (next.consumableEffects || []).find(entry => entry.id === ce.id);
          if (!target || !target.substance) return;
          const sub = target.substance;
          target.substance = { ...sub, phase: "low" };
          target.duration = sub.lowDuration || "10 minutes";
          target.durationSpec = sub.lowDurationSpec || { anchor: "timed", value: 10, unit: "minute" };
          target.turnTriggers = [];
          target.note = "Low: " + sub.lowSummary + ". At end of low: DC " + sub.addictionSaveDC + " " + sub.addictionSaveAbility + " save to resist addiction.";
          target.effects = typeof buildSubstanceEffects === "function" ? buildSubstanceEffects(sub, "low") : [];
        }));
    }
    const ceEquipTarget = (ce.source?.kind === "equipment" || (typeof itemRule === "function" && itemRule(ce.name)))
      ? { kind: "equipment", name: ce.source?.name || ce.name }
      : null;
    if (ceEquipTarget && typeof openRuleElement === "function" && typeof resolveRuleElement === "function" && resolveRuleElement(ceEquipTarget, profile, session)) {
      addFullRulesBtn(actRow, ce.name, () => openRuleElement(ceEquipTarget, { profile, session }));
    } else if (ce.rules) {
      addFullRulesBtn(actRow, ce.name, () => showInfo(ce.name, [["Duration", ceDur]], ce.rules));
    }
    const endBtn = appendText(actRow, "button", "End effect");
    endBtn.type = "button";
    endBtn.addEventListener("click", () =>
      update("Ended " + ce.name, next => {
        next.consumableEffects = (next.consumableEffects || []).filter(entry => entry.id !== ce.id);
      }));
  }

  if (typeof resolveInnateActiveEffects === "function") {
    const innateList = resolveInnateActiveEffects(profile, session);
    for (const ie of innateList) {
      const ieNorm = normalizeName(ie.name);
      if (!ieNorm || (session.effects || []).some(e => normalizeName(e.name) === ieNorm)) continue;
      const pRule = typeof powerRule === "function" ? powerRule(ie.name) : null;
      const srcName = ie.source?.name || "Trait";
      const subParts = ["Innate (" + srcName + ")"];
      if (ie.permanent !== false) subParts.push("Permanent");
      if (ie.noConcentration) subParts.push("No concentration");
      const row = makeEntry(root, "innate:" + ieNorm, pRule?.name || ie.name, subParts.join(" · "));
      const firstNote = Array.isArray(pRule?.activeEffects)
        ? pRule.activeEffects.find(x => x.text || x.note)
        : null;
      const rawSummaryText = firstNote?.text || firstNote?.note || (pRule?.description ? String(pRule.description).split(/\n\n+/)[0] : "");
      const summaryText = interp(rawSummaryText, pRule ? { power: pRule, alignment: pRule.alignment || "" } : null);
      if (summaryText) appendText(row, "p", summaryText);
      if (pRule) {
        const actRow = appendText(row, "div", "");
        actRow.className = "row wrap effectActions";
        addFullRulesBtn(actRow, pRule.name, () => showPowerInfo(pRule));
      }
    }
  }

  if (conditions.dead) {
    makeEntry(condRoot, "dead", "Dead", session.exhaustion >= 6 ? "Exhaustion 6" : "3 failed death saves");
  }

  if (session.exhaustion) {
    const row = makeEntry(condRoot, "exhaustion", "Exhaustion " + session.exhaustion, conditions.ignoreExhaustion ? "Immune" : "");
    const ctrl = appendText(row, "div", "");
    ctrl.className = "exhaustionControl";
    appendText(ctrl, "span", "Level").className = "muted";
    const chips = appendText(ctrl, "div", "");
    chips.className = "directChips";
    chips.setAttribute("role", "group");
    chips.setAttribute("aria-label", "Exhaustion level");
    for (let n = 1; n <= 6; n++) {
      const b = appendText(chips, "button", n === 6 ? "6 · Death" : String(n));
      b.type = "button";
      b.setAttribute("aria-pressed", String(session.exhaustion === n));
      b.addEventListener("click", () => update("Set Exhaustion to " + n, next => { next.exhaustion = n; }));
    }
    const actRow = appendText(row, "div", "");
    actRow.className = "row wrap effectActions";
    addFullRulesBtn(actRow, "Exhaustion", () => showInfo("Exhaustion", [["Current level", session.exhaustion]], SW5E_CONDITIONS.Exhaustion));
    const remExhBtn = appendText(actRow, "button", "Remove exhaustion");
    remExhBtn.type = "button";
    remExhBtn.addEventListener("click", () =>
      update("Cleared exhaustion", next => { next.exhaustion = 0; }));
  }

  if (conditions.unconscious && !session.hp && !conditions.dead && !session.effects.some(effect => effect.name === "Unconscious")) {
    const row = makeEntry(condRoot, "hp-zero", "Unconscious", "0 HP");
    const actRow = appendText(row, "div", "");
    actRow.className = "row wrap effectActions";
    addFullRulesBtn(actRow, "Unconscious", () => showInfo("Unconscious", [], SW5E_CONDITIONS.Unconscious));
  }

  const groups = new Map();
  for (const entry of session.effects || []) {
    const key = "eff:" + entry.name.toLowerCase();
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(entry);
  }

  let dynamicToggleByName = null;
  for (const [key, groupEntries] of groups) {
    const first = groupEntries[0];
    const name = first.name;
    let def = effectCatalogByName.get(name.toLowerCase());
    if (!def) {
      if (!dynamicToggleByName) {
        dynamicToggleByName = new Map(_characterToggleEffectEntries(profile, session).map(x => [x.name.toLowerCase(), x]));
      }
      def = dynamicToggleByName.get(name.toLowerCase());
    }
    const pRule = powerRule(name);
    const fRule = typeof lightsaberFormRule === "function" ? lightsaberFormRule(name) : null;
    const ruleText = (first.source?.kind === "power" && pRule?.description) ? pRule.description : (SW5E_CONDITIONS[name] || def?.rules || pRule?.description || fRule?.description || "");
    const suppressed = conditions.immunities.has(name) || [...conditions.immunities].some(im => String(im || "").toLowerCase() === name.toLowerCase());
    const suspendedByPetrified = Boolean(conditions.petrified && (normalizeName(name) === "poisoned" || normalizeName(name) === "diseased"));
    const formatDetail = entry => {
      if (normalizeName(entry.name) === "critical analysis") {
        const caMode = typeof normalizeCriticalAnalysisTargetMode === "function"
          ? (normalizeCriticalAnalysisTargetMode(entry.targetMode) || "hostile")
          : (String(entry.targetMode || "").trim().toLowerCase() || "hostile");
        const caLbl = (typeof CA_TARGET_MODE_LABELS !== "undefined" && CA_TARGET_MODE_LABELS[caMode])
          ? CA_TARGET_MODE_LABELS[caMode]
          : (caMode.charAt(0).toUpperCase() + caMode.slice(1));
        return caLbl + " target";
      }
      if (entry.name === "Ignited") return (entry.value || 1) + " fire/turn";
      if (entry.name === "Force-Empowered Self: Slow Time") return "+" + (entry.value || 10) + " ft";
      if (entry.name === "Force-Empowered Self: Deflection") return "+" + (entry.value || 2) + " AC";
      if (entry.name === "Evasive Footwork" || entry.name === "Primal Endurance" || entry.name === "Dual Wield AC" || entry.name === "Blade Focus: Parry") return "+" + (entry.value || 1) + " AC";
      if (entry.name === "Polearm Focus: Choke Up") return "+5 ft reach";
      if (entry.name === "Steady the Nerves") return "+" + (entry.value || 1) + " saves";
      if (entry.name === "Precise Movements" || entry.name === "Charge") return "+" + (entry.value || 5) + " ft";
      if (entry.name === "Incite") return "+" + (entry.value || 1) + " damage";
      if (entry.name === "Adrenaline Hit") return "−" + (entry.value || 1) + " incoming damage";
      if (entry.name === "Enhancement Injection") return "+" + (entry.value || 1) + " Strength / Constitution";
      if (entry.name === "One Step Ahead") return "+" + (entry.value || 1) + " Initiative";
      if (entry.name === "Parry") return "−" + (entry.value || 1) + " melee damage";
      if (entry.name === "Self-Preservation" || entry.name === "Firewall" || entry.name === "Heads Up") return "+" + (entry.value || 1) + " save";
      if (entry.name === "One with the Force") return "+" + (entry.value || 1) + " Constitution save";
      if (entry.name === "Targeted Strike") return "+" + (entry.value || 1) + " attack & damage";
      if (entry.name === "Conceal") return "+" + (entry.value || 1) + " Stealth";
      if (entry.name === "Flex") return "+" + (entry.value || 1) + " Athletics";
      if (entry.name === "Perceive") return "+" + (entry.value || 1) + " Perception";
      if (entry.name === "Tumble") return "+" + (entry.value || 1) + " Acrobatics";
      if (entry.name === "Program") return "+" + (entry.value || 1) + " Technology";
      if (entry.name === "Study") return "+" + (entry.value || 1) + " Lore";
      if (entry.name === "Survive") return "+" + (entry.value || 1) + " Survival";
      if (entry.name === "Threaten") return "+" + (entry.value || 1) + " Intimidation";
      if (entry.name === "Assess the Situation" && entry.source?.kind !== "power") return "+" + (entry.value || 1) + " Perception / Investigation";
      if (entry.name === "Wild Senses") return "+" + (entry.value || 1) + " Perception / Survival";
      if (entry.name === "Aura of Presence") return "+" + (entry.value || 1) + " saves";
      if (entry.name === "Aura of Hatred") return "+" + (entry.value || 1) + " melee damage";
      if (entry.name === "Aura of Vigor (Guardian)") return "+" + (entry.value || 1) + " temporary HP per turn";
      if (entry.name === "Step of the Wind") return "Flying speed = walking speed";
      if (entry.targetScope === "selfAndAllies") {
        const rad = entry.auraRadius ? " within " + entry.auraRadius : "";
        return "Self and Allies" + rad + (entry.choice ? " · " + entry.choice : "");
      }
      if (entry.targetScope === "allies") {
        const rad = entry.auraRadius ? " within " + entry.auraRadius : "";
        return "Allies" + rad + (entry.choice ? " · " + entry.choice : "");
      }
      if (entry.targetScope === "self") {
        return "Self" + (entry.choice ? " · " + entry.choice : "");
      }
      if (entry.name === "Sharpshooter's Routine") return "+" + (entry.value || 1) + " first attack";
      if (entry.name === "Potent Aptitude") return "+" + (entry.value || 1) + " die";
      const lfCanon = typeof lightsaberFormRule === "function" ? lightsaberFormRule(entry.name)?.name : "";
      if (lfCanon === "Soresu Form") return entry.soresuUsed ? "First hit halved (used)" : "First weapon hit halved";
      if (lfCanon === "Shien Form") return "AC vs 1 attack";
      if (entry.chargesMax > 0) {
        return entry.perTurnCharges ? (entry.surgeActive ? "Surge active" : "Standby") : "";
      }
      if (Array.isArray(entry.choices) && entry.choices.length) return entry.choices.join(", ");
      if (entry.choice) return entry.choice;
      return (conditionFields[entry.name] && entry.source?.kind !== "power") ? "Level " + (entry.value || 1) : "";
    };

    const entryInterpOpts = (pRule || first.choice)
      ? { ...(pRule ? { power: pRule, alignment: pRule.alignment || "" } : {}), ...(first.choice ? { choice: first.choice } : {}) }
      : null;
    const isStandbyPower = Boolean((first.perTurnCharges || pRule?.effects?.charges?.perTurn) && first.surgeActive === false);
    const rawPowerSummary = (pRule?.effects && !isStandbyPower) ? summarizePowerEffects(pRule.effects, first.choice || (first.choices || []).join(", "), first.castLevel) : "";
    const powerSummary = rawPowerSummary ? interp(rawPowerSummary, entryInterpOpts) : "";
    const liveFirstNote = first.note ? interp(first.note, entryInterpOpts) : "";
    const firstDur = formatDurationSpec(first.durationSpec);
    let summaryNote = "";
    if (suspendedByPetrified) summaryNote = "Suspended (Petrified)";
    else if (suppressed) summaryNote = "Immune";
    else if (groupEntries.length > 1) {
      const uniqDurs = [...new Set(groupEntries.map(e => formatDurationSpec(e.durationSpec)).filter(Boolean))];
      summaryNote = uniqDurs.length === 1 ? (groupEntries.length + " sources · " + uniqDurs[0]) : (groupEntries.length + " sources");
    } else {
      const firstDetail = formatDetail(first);
      const firstNoteLow = String(liveFirstNote || "").trim().toLowerCase();
      const firstDetailLow = String(firstDetail || "").trim().toLowerCase();
      const isDynamicCaRow = normalizeName(name) === "critical analysis" && !suppressed && !suspendedByPetrified && typeof resolveCriticalAnalysisContextSummary === "function";
      const skipFirstNote = Boolean(isDynamicCaRow || (firstDetail && firstNoteLow && (firstNoteLow.startsWith(firstDetailLow) || /^\+1 ac per forgone attack/i.test(firstNoteLow))));
      const powerSummaryLow = String(powerSummary || "").trim().toLowerCase();
      const dedupFirstDetail = (firstDetailLow && (powerSummaryLow === firstDetailLow || powerSummaryLow.startsWith(firstDetailLow + " ·"))) ? "" : firstDetail;
      const upcastTag = (pRule && Number.isFinite(first.castLevel) && Number.isFinite(pRule.level) && pRule.level > 0 && first.castLevel > pRule.level)
        ? ((typeof formatOrdinalLevel === "function" ? formatOrdinalLevel(first.castLevel) : String(first.castLevel)) + " level")
        : "";
      const rawBaseParts = [upcastTag, dedupFirstDetail, powerSummary, skipFirstNote ? "" : liveFirstNote].filter(Boolean);
      const baseParts = [];
      const seenSegs = new Set();
      for (const part of rawBaseParts) {
        if (!String(part).trim()) continue;
        if (baseParts.some(existing => isActiveEffectBodyDuplicated(part, existing))) continue;
        const segs = String(part).split(/\s*·\s*/).map(s => s.trim()).filter(Boolean);
        const kept = [];
        for (const seg of segs) {
          const sk = seg.toLowerCase();
          if (seenSegs.has(sk)) continue;
          seenSegs.add(sk);
          kept.push(seg);
        }
        if (kept.length) baseParts.push(kept.join(" · "));
      }
      if (concNormSet.has(normalizeName(name)) && !baseParts.some(p => /concentration/i.test(String(p)))) {
        baseParts.push("Concentration");
      }
      if (firstDur && !isDurationDuplicated(firstDur, baseParts)) baseParts.push(firstDur);
      summaryNote = baseParts.join(" · ");
    }

    const isConcRow = concNormSet.has(normalizeName(name));
    const displayName = def?.displayName ? interp(def.displayName, entryInterpOpts) : name;
    const row = makeEntry(condRoot, key, displayName, summaryNote, isConcRow ? "is-concentration" : "");
    if (typeof renderActiveEffectAnimatedWeapons === "function") renderActiveEffectAnimatedWeapons(row, groupEntries);
    else if (groupEntries.some(ge => ge?.animatedWeapons?.length)) ensureAnimatedWeaponPickerLoaded().then(() => typeof render === "function" && render());
    const existingBodyTexts = [];
    const resolvedPowerNotes = (pRule && typeof resolvePowerActiveEffectReadout === "function")
      ? resolvePowerActiveEffectReadout(pRule, first, profile, session)
      : (Array.isArray(pRule?.effects?.notes) ? pRule.effects.notes.filter(Boolean).map(n => interp(n, entryInterpOpts)) : []);
    if (resolvedPowerNotes.length) {
      const unseenNotes = resolvedPowerNotes.filter(n => n && !isActiveEffectBodyDuplicated(n, summaryNote));
      if (unseenNotes.length) {
        const pTxt = unseenNotes.join(" · ");
        appendText(row, "p", pTxt);
        existingBodyTexts.push(pTxt);
      }
      for (const n of resolvedPowerNotes) if (n) existingBodyTexts.push(n);
    } else if (normalizeName(name) === "critical analysis" && !suppressed && !suspendedByPetrified && typeof resolveCriticalAnalysisContextSummary === "function") {
      const caMode = typeof normalizeCriticalAnalysisTargetMode === "function"
        ? (normalizeCriticalAnalysisTargetMode(first.targetMode) || "hostile")
        : (String(first.targetMode || "").trim().toLowerCase() || "hostile");
      const caCtx = resolveCriticalAnalysisContextSummary(profile, session, caMode);
      if (caCtx && (caCtx.baselineText || (Array.isArray(caCtx.items) && caCtx.items.length))) {
        if (caCtx.baselineText && !isActiveEffectBodyDuplicated(caCtx.baselineText, summaryNote)) {
          appendText(row, "p", caCtx.baselineText);
          existingBodyTexts.push(caCtx.baselineText);
        }
        for (const item of (Array.isArray(caCtx.items) ? caCtx.items : [])) {
          const itemText = String(item?.text || "").trim();
          if (!itemText) continue;
          const itemTitle = String(item?.title || "").trim();
          if (isActiveEffectBodyDuplicated(itemText, summaryNote)) continue;
          const tp = appendText(row, "p", "");
          tp.className = "effectTrigger";
          if (itemTitle) appendText(tp, "strong", itemTitle + ": ");
          tp.appendChild(document.createTextNode(itemText));
          existingBodyTexts.push(itemTitle ? (itemTitle + ": " + itemText) : itemText);
        }
      } else if (def?.preview) {
        const livePreview = interp(def.preview, entryInterpOpts);
        if (!isActiveEffectBodyDuplicated(livePreview, summaryNote)) appendText(row, "p", livePreview);
        existingBodyTexts.push(livePreview);
      }
    } else if (def?.preview) {
      let livePreview = interp(def.preview, entryInterpOpts);
      if (first.extendedDuration && first.duration && pRule?.duration && livePreview.includes(pRule.duration)) {
        livePreview = livePreview.replace(pRule.duration, first.duration);
      }
      if (!isActiveEffectBodyDuplicated(livePreview, summaryNote)) {
        appendText(row, "p", livePreview);
      }
      existingBodyTexts.push(livePreview);
    }
    const seenTrigs = new Set();
    const dedupBodyTexts = [summaryNote, ...existingBodyTexts].filter(Boolean);
    for (const ge of groupEntries) {
      const geOpts = {
        ...(pRule ? { power: pRule, alignment: pRule.alignment || "" } : {}),
        ...((ge.choice || first.choice) ? { choice: ge.choice || first.choice } : {}),
        entry: ge,
        castLevel: Number.isFinite(ge.castLevel) ? ge.castLevel : first.castLevel
      };
      for (const trig of (Array.isArray(ge.turnTriggers) ? ge.turnTriggers : [])) {
        const cue = formatTurnTriggerCue(trig, profile, session, geOpts);
        if (!cue || !cue.note) continue;
        const trigKey = (cue.label + "|" + cue.note).toLowerCase();
        if (seenTrigs.has(trigKey)) continue;
        seenTrigs.add(trigKey);
        if (isTurnTriggerRedundantInActiveStatus(trig, cue, { existingBodyTexts: dedupBodyTexts, grantedZonesByEffect, effectName: name })) continue;
        const tp = appendText(row, "p", "");
        tp.className = "effectTrigger";
        appendText(tp, "strong", cue.label + ": ");
        tp.appendChild(document.createTextNode(cue.note));
      }
    }
    const formRuleTarget = fRule && typeof openRuleElement === "function" ? { kind: "lightsaberForm", name: fRule.name } : null;
    const _resolveSpecificSourceTarget = (src) => {
      if (!src || typeof openRuleElement !== "function" || typeof resolveRuleElement !== "function") return null;
      const sk = String(src.kind || "").trim();
      if (sk === "power" && pRule) return null;
      if (sk === "species") {
        const traitTarget = { kind: "speciesTrait", name: src.traitName || name, speciesName: src.speciesName || src.name };
        if (resolveRuleElement(traitTarget, profile, session, { skipChain: true })) return traitTarget;
      } else if (sk === "class") {
        const featTarget = { kind: "classFeature", name: src.featureName || name, className: src.className || src.name };
        if (resolveRuleElement(featTarget, profile, session, { skipChain: true })) return featTarget;
      } else if (sk === "archetype") {
        const archFeatTarget = { kind: "archetypeFeature", name: src.featureName || name, archetypeName: src.archetypeName || src.name, className: src.className || profile?.className || "" };
        if (resolveRuleElement(archFeatTarget, profile, session, { skipChain: true })) return archFeatTarget;
      }
      return resolveRuleElement(src, profile, session, { skipChain: true }) ? src : null;
    };
    const combatOptSourceTarget = _resolveSpecificSourceTarget(first.source);
    const _classFeatureFallbackMap = {
      "force shield": { kind: "classFeature", name: "Force Shield", className: "Consular" },
      "force affinity: ashla": { kind: "classFeature", name: "Force Affinity", className: "Consular" },
      "potent aptitude": { kind: "classFeature", name: "Potent Aptitude", className: "Engineer" },
      "critical analysis": { kind: "classFeature", name: "Critical Analysis", className: "Scholar" },
      "critical analysis (ally)": { kind: "classFeature", name: "Critical Analysis", className: "Scholar" },
      "sage advice": { kind: "classFeature", name: "Sage Advice", className: "Scholar" },
      "aura of presence": { kind: "classOption", name: "Aura of Presence" },
      "aura of conviction": { kind: "classOption", name: "Aura of Conviction" },
      "aura of hatred": { kind: "classOption", name: "Aura of Hatred" },
      "aura of vigor (guardian)": { kind: "classOption", name: "Aura of Vigor" },
      "aura of warding": { kind: "classOption", name: "Aura of Warding" },
      "empty body": { kind: "classFeature", name: "Empty Body", className: "Monk" },
      "step of the wind": { kind: "classFeature", name: "Step of the Wind", className: "Monk" },
      "ranger's quarry": { kind: "classFeature", name: "Ranger's Quarry", className: "Scout" },
      "adaptability routine": { kind: "classOption", name: "Adaptability Routine" },
      "maven's routine": { kind: "classOption", name: "Maven's Routine" },
      "mesmer's routine": { kind: "classOption", name: "Mesmer's Routine" },
      "nomad's routine": { kind: "classOption", name: "Nomad's Routine" },
      "responder's routine": { kind: "classOption", name: "Responder's Routine" },
      "sharpshooter's routine": { kind: "classOption", name: "Sharpshooter's Routine" },
      "strider's routine": { kind: "classOption", name: "Strider's Routine" },
      "warden's routine": { kind: "classOption", name: "Warden's Routine" },
      "force-empowered self: deflection": { kind: "classFeature", name: "Force-Empowered Self", className: "Sentinel" },
      "force-empowered self: slow time": { kind: "classFeature", name: "Force-Empowered Self", className: "Sentinel" },
      "ideal of the agile": { kind: "classOption", name: "Ideal of the Agile" },
      "ideal of the artisan": { kind: "classOption", name: "Ideal of the Artisan" },
      "ideal of the contender": { kind: "classOption", name: "Ideal of the Contender" },
      "ideal of the fighter": { kind: "classOption", name: "Ideal of the Fighter" },
      "ideal of the hunter": { kind: "classOption", name: "Ideal of the Hunter" },
      "ideal of the steadfast": { kind: "classOption", name: "Ideal of the Steadfast" },
      "ideal of the titan": { kind: "classOption", name: "Ideal of the Titan" },
      "ideal of the tranquil": { kind: "classOption", name: "Ideal of the Tranquil" },
      "ideal of the vigorous": { kind: "classOption", name: "Ideal of the Vigorous" }
    };
    const _cfFallback = !combatOptSourceTarget ? _classFeatureFallbackMap[normalizeName(name)] || null : null;
    const classFeatureRuleTarget = _cfFallback && typeof openRuleElement === "function" && typeof resolveRuleElement === "function" && resolveRuleElement(_cfFallback, profile, session) ? _cfFallback : null;
    const mRule = !pRule && typeof maneuverRule === "function" ? maneuverRule(name) : null;
    const maneuverRuleTarget = mRule && typeof openRuleElement === "function" ? { kind: "maneuver", name: mRule.name } : null;
    const sourceRuleTarget = (!combatOptSourceTarget && !SW5E_CONDITIONS[name] && typeof openRuleElement === "function" && typeof resolveRuleElement === "function")
      ? (first.source && resolveRuleElement(first.source, profile, session, { skipChain: true })
        ? first.source
        : (!pRule && resolveRuleElement(name, profile, session, { skipChain: true }) ? { name } : null))
      : null;
    const appendInstanceControls = (controls, entry) => {
      const cDef = typeof SW5E_CONDITION_DEFS_BY_NAME !== "undefined" ? SW5E_CONDITION_DEFS_BY_NAME.get(name.toLowerCase()) : null;
      const effMaxVal = Number(entry.maxValue) || (cDef?.leveled ? Number(cDef.maxLevel) || 0 : 0);
      if (entry.chargesMax > 0 && entry.perTurnCharges && entry.surgeActive) {
        const endTurnBtn = appendText(controls, "button", entry.charges > 0 ? "End turn surge" : "End turn (power ends)");
        endTurnBtn.type = "button";
        endTurnBtn.addEventListener("click", () => {
          let _onEndNote = "";
          update("Ended " + name + " turn surge", (next, prof) => {
            const rem = endEffectTurnSurge(next, entry.id, { reason: "expired", profile: prof || profile });
            if (rem?._onEndResult?.summary) _onEndNote = rem._onEndResult.summary;
          });
          if (_onEndNote && typeof notice !== "undefined") {
            notice = "Ended " + name + " — " + _onEndNote;
            if (typeof renderFeedback === "function") renderFeedback();
          }
        });
      }
      if (contextualConditions[name]) {
        const toggle = appendText(controls, "button", contextualConditions[name]);
        toggle.type = "button";
        toggle.setAttribute("aria-pressed", String(Boolean(entry.context)));
        toggle.addEventListener("click", () => update("Updated " + name + " context", next => {
          const target = next.effects.find(item => item.id === entry.id);
          if (target) target.context = !target.context;
        }));
      }
      if (effMaxVal > 1 && Number(entry.value) >= 1) {
        const curVal = Math.max(1, Math.min(effMaxVal, Number(entry.value) || 1));
        const decBtn = appendText(controls, "button", "−1");
        decBtn.type = "button";
        decBtn.disabled = curVal <= 1;
        decBtn.setAttribute("aria-label", "Decrease " + name);
        decBtn.addEventListener("click", () => update(name + " (" + (curVal - 1) + ")", next => {
          const target = next.effects.find(item => item.id === entry.id);
          if (target) target.value = Math.max(1, (Number(target.value) || 1) - 1);
        }));
        const incBtn = appendText(controls, "button", "+1");
        incBtn.type = "button";
        incBtn.disabled = curVal >= effMaxVal;
        incBtn.setAttribute("aria-label", "Increase " + name);
        incBtn.addEventListener("click", () => update(name + " (" + (curVal + 1) + ")", next => {
          const target = next.effects.find(item => item.id === entry.id);
          if (target) target.value = Math.min(effMaxVal, (Number(target.value) || 1) + 1);
        }));
      }
      const removeBtn = appendText(controls, "button", "Remove");
      removeBtn.type = "button";
      removeBtn.setAttribute("aria-label", "Remove " + name + (entry.note ? " (" + entry.note + ")" : ""));
      removeBtn.addEventListener("click", () => {
        let _onEndNote = "";
        update("Removed " + name, (next, prof) => {
          const rem = removeSessionEffect(next, entry.id, { reason: "end", profile: prof || profile });
          if (rem?._onEndResult?.summary) _onEndNote = rem._onEndResult.summary;
        });
        if (_onEndNote && typeof notice !== "undefined") {
          notice = "Removed " + name + " — " + _onEndNote;
          if (typeof renderFeedback === "function") renderFeedback();
        }
      });
    };

    if (ruleText || formRuleTarget || combatOptSourceTarget || classFeatureRuleTarget || maneuverRuleTarget || sourceRuleTarget || isConcRow || groupEntries.length === 1) {
      const ruleRow = effectActionBar(row);
      if (first.source?.kind === "power" && pRule) {
        addFullRulesBtn(ruleRow, name, () => showPowerInfo(pRule));
      } else if (combatOptSourceTarget) {
        addFullRulesBtn(ruleRow, name, () => openRuleElement(combatOptSourceTarget, { profile, session }));
      } else if (formRuleTarget) {
        addFullRulesBtn(ruleRow, name, () => openRuleElement(formRuleTarget, { profile, session }));
      } else if (classFeatureRuleTarget) {
        addFullRulesBtn(ruleRow, name, () => openRuleElement(classFeatureRuleTarget, { profile, session }));
      } else if (maneuverRuleTarget) {
        addFullRulesBtn(ruleRow, name, () => openRuleElement(maneuverRuleTarget, { profile, session }));
      } else if (sourceRuleTarget) {
        addFullRulesBtn(ruleRow, name, () => openRuleElement(sourceRuleTarget, { profile, session }));
      } else if (ruleText) {
        addFullRulesBtn(ruleRow, name, () => pRule ? showPowerInfo(pRule) : showInfo(name, [["Kind", SW5E_CONDITIONS[name] ? "Condition" : "Active Effect"], ["Active instances", String(groupEntries.length)]], ruleText));
      }
      if (isConcRow) {
        const dropBtn = appendText(ruleRow, "button", "Drop concentration");
        dropBtn.type = "button";
        dropBtn.addEventListener("click", () => {
          let _onEndNote = "";
          update("Ended concentration on " + name, (next, prof) => {
            const res = endConcentration(next, name, { reason: "end", profile: prof || profile });
            const sums = (res?.onEndResults || []).map(r => r.summary).filter(Boolean);
            if (sums.length) _onEndNote = sums.join(" · ");
          });
          if (_onEndNote && typeof notice !== "undefined") {
            notice = "Ended concentration on " + name + " — " + _onEndNote;
            if (typeof renderFeedback === "function") renderFeedback();
          }
        });
      }
      if (groupEntries.length === 1) {
        appendInstanceControls(ruleRow, groupEntries[0]);
      }
    }

    if (groupEntries.length > 1) {
      groupEntries.forEach((entry, idx) => {
        const inst = appendText(row, "div", "");
        inst.className = "conditionInstance";
        const instDur = formatDurationSpec(entry.durationSpec);
        const detailStr = formatDetail(entry);
        const rawNote = entry.note || ("Source " + (idx + 1));
        const rawNoteLow = String(rawNote || "").trim().toLowerCase();
        const detailLow = String(detailStr || "").trim().toLowerCase();
        const hideRedundantNote = Boolean(detailStr && rawNoteLow && (rawNoteLow.startsWith(detailLow) || /^\+1 ac per forgone attack/i.test(rawNoteLow)));
        const labelParts = [
          hideRedundantNote ? "" : rawNote,
          detailStr
        ].filter(Boolean);
        if (instDur && !isDurationDuplicated(instDur, labelParts)) labelParts.push(instDur);
        if (labelParts.length) appendText(inst, "span", labelParts.join(" · "));

        const controls = appendText(inst, "div", "");
        controls.className = "row wrap";
        appendInstanceControls(controls, entry);
      });
    }

    if (name === "Prone" && !suppressed) {
      const stand = appendText(effectActionBar(row), "button", "Stand up");
      stand.type = "button";
      const spd = speedBreakdown(profile, session, conditions);
      stand.disabled = !spd.live;
      const standMsg = spd.standFromProneFeet === 5 ? "Stood up · Spend 5 ft" : "Stood up · Spend half your speed";
      stand.addEventListener("click", () => update(standMsg, next => {
        next.effects = next.effects.filter(effect => effect.name !== "Prone");
      }));
    }
    if (!suppressed && def?.tempHPAction?.mode === "entryValue") {
      const avMod = Math.max(1, first.value || 1);
      const srcLabel = def.tempHPAction.sourceName || name;
      const avBtn = appendText(effectActionBar(row), "button", "Gain temporary HP (+" + avMod + ")");
      avBtn.type = "button";
      avBtn.addEventListener("click", () => update(srcLabel + " · +" + avMod + " temporary HP", next => {
        if (typeof setSessionTempHp === "function") setSessionTempHp(next, avMod, { name: srcLabel, effectName: name });
        else if (avMod > next.temp) { next.temp = avMod; next.tempSource = srcLabel; }
      }));
    }
    const tempHpPowerRule = !suppressed && typeof powerRule === "function" ? powerRule(name) : null;
    const matchedTempHpMod = tempHpPowerRule && Array.isArray(tempHpPowerRule.activeEffects)
      ? tempHpPowerRule.activeEffects.find(ef =>
          ef && ef.type === "hpMod" &&
          (
            ef.tempHPGrantKind === "forceModMin1" ||
            (ef.tempHPGrantKind === "selfDamageMultiplier" && Number.isFinite(ef.selfDamageDiceCount) && Number.isFinite(ef.selfDamageDieSize)) ||
            (Number.isFinite(ef.tempHPDiceCount) && Number.isFinite(ef.tempHPDieSize))
          ) &&
          (typeof evaluateEffectWhen !== "function" || evaluateEffectWhen(ef.when, profile, session, { choice: first.choice || "", choices: Array.isArray(first.choices) ? first.choices : [] }))
        )
      : null;
    if (matchedTempHpMod?.tempHPGrantKind === "forceModMin1") {
      const fAb = castingStats(profile, session).forceAbility || "Wisdom";
      const mod = Math.max(1, modifier(effectiveScores(profile, session)[fAb]));
      const hBtn = appendText(effectActionBar(row), "button", "Gain temporary HP (+" + mod + ")");
      hBtn.type = "button";
      hBtn.addEventListener("click", () => update(name + " · +" + mod + " temporary HP", next => {
        if (typeof setSessionTempHp === "function") setSessionTempHp(next, mod, { name, effectName: name, durationBound: Boolean(matchedTempHpMod.tempHPDurationBound), ...(typeof matchedTempHpMod.endsWhenTempHpDepleted === "boolean" ? { endsWhenTempHpDepleted: matchedTempHpMod.endsWhenTempHpDepleted } : {}), profile, suppressSessionNotice: true });
        else if (mod > next.temp) { next.temp = mod; next.tempSource = name; }
      }));
    } else if (matchedTempHpMod?.tempHPGrantKind === "selfDamageMultiplier") {
      const baseLvl = Number.isFinite(matchedTempHpMod.baseLevel) ? matchedTempHpMod.baseLevel : (tempHpPowerRule.level || 2);
      const castLvl = Number.isFinite(first.castLevel) ? first.castLevel : baseLvl;
      const diceCount = matchedTempHpMod.selfDamageDiceCount + Math.max(0, castLvl - baseLvl) * (Number(matchedTempHpMod.selfDamageDicePerUpcast) || 0);
      const dieSize = matchedTempHpMod.selfDamageDieSize;
      const mult = Number(matchedTempHpMod.tempHPMultiplier) || 2;
      const failAtZero = matchedTempHpMod.failAtZeroHP !== false;
      const diceExpr = diceCount + "d" + dieSize;
      const vBtn = appendText(effectActionBar(row), "button", name + " (" + diceExpr + " damage → " + mult + "× temporary HP)");
      vBtn.type = "button";
      vBtn.addEventListener("click", event => {
        const {dialog, form, body, note, confirm} = createModalFrame(name, event.currentTarget);
        confirm.textContent = "Apply Damage & Temporary HP";
        note("Roll " + diceExpr + ": take that much true damage and gain " + (mult === 2 ? "twice" : mult + "×") + " as many temporary HP" + (failAtZero ? " (power fails if damage reduces HP to 0)." : "."));
        const dieField = createDieRollField(body, {
          diceCount,
          dieSides: dieSize,
          label: "Die roll (" + diceExpr + ")",
          formatPreview: raw => raw === null ? "Take — damage, gain — temporary HP" : "Take " + raw + " damage, gain " + (raw * mult) + " temporary HP"
        });
        form.addEventListener("submit", e => {
          e.preventDefault();
          const dmg = dieField.getRaw();
          if (!Number.isFinite(dmg)) return;
          const tempGain = dmg * mult;
          dialog.close();
          update(name + " · −" + dmg + " HP / +" + tempGain + " temporary HP", next => {
            if (failAtZero && next.hp - dmg <= 0) {
              next.hp = 0;
              return;
            }
            next.hp = Math.max(0, next.hp - dmg);
            if (typeof setSessionTempHp === "function") setSessionTempHp(next, tempGain, { name, effectName: name, durationBound: Boolean(matchedTempHpMod.tempHPDurationBound), ...(typeof matchedTempHpMod.endsWhenTempHpDepleted === "boolean" ? { endsWhenTempHpDepleted: matchedTempHpMod.endsWhenTempHpDepleted } : {}), profile, suppressSessionNotice: true });
            else if (tempGain > next.temp) { next.temp = tempGain; next.tempSource = name; }
          });
        });
        dialog.showModal();
        dieField.input.focus();
      });
    } else if (matchedTempHpMod) {
      const dc = matchedTempHpMod.tempHPDiceCount;
      const ds = matchedTempHpMod.tempHPDieSize;
      const baseLvl = Number.isFinite(matchedTempHpMod.baseLevel) ? matchedTempHpMod.baseLevel : (tempHpPowerRule.level || 1);
      const castLvl = Number.isFinite(first.castLevel) ? first.castLevel : baseLvl;
      const flatBase = Number.isFinite(matchedTempHpMod.tempHPFlat) ? matchedTempHpMod.tempHPFlat : 0;
      const flatUp = Number.isFinite(matchedTempHpMod.tempHPFlatPerUpcast) ? matchedTempHpMod.tempHPFlatPerUpcast : 0;
      const flat = flatBase + Math.max(0, castLvl - baseLvl) * flatUp;
      const diceExpr = dc + "d" + ds;
      const fullExpr = flat > 0 ? (diceExpr + " + " + flat) : diceExpr;
      const feBtn = appendText(effectActionBar(row), "button", "Gain " + fullExpr + " temporary HP");
      feBtn.type = "button";
      feBtn.addEventListener("click", event => {
        const {dialog, form, body, note, confirm} = createModalFrame(name, event.currentTarget);
        confirm.textContent = "Apply Temporary HP";
        note(flat > 0 ? ("Roll " + diceExpr + " and add " + flat + " for temporary HP.") : ("Roll " + diceExpr + " temporary HP."));
        const dieField = createDieRollField(body, {
          diceCount: dc,
          dieSides: ds,
          modifier: flat,
          unit: "temporary HP",
          label: "Die roll (" + diceExpr + ")"
        });
        form.addEventListener("submit", e => {
          e.preventDefault();
          const gained = dieField.getTotal();
          if (!Number.isFinite(gained)) return;
          dialog.close();
          update(name + " · +" + gained + " temporary HP", next => {
            if (typeof setSessionTempHp === "function") setSessionTempHp(next, gained, { name, effectName: name, durationBound: Boolean(matchedTempHpMod.tempHPDurationBound), ...(typeof matchedTempHpMod.endsWhenTempHpDepleted === "boolean" ? { endsWhenTempHpDepleted: matchedTempHpMod.endsWhenTempHpDepleted } : {}), profile, suppressSessionNotice: true });
            else if (gained > next.temp) { next.temp = gained; next.tempSource = name; }
          });
        });
        dialog.showModal();
        dieField.input.focus();
      });
    }
    if (!suppressed && !def?.tempHPAction && !matchedTempHpMod && typeof collectCharacterEffects === "function") {
      const nameNorm = normalizeName(name);
      const seenTempFormulaKeys = new Set();
      const matchedFormulaMods = collectCharacterEffects(profile, session).filter(ef => {
        if (!ef || ef.type !== "hpMod" || typeof ef.tempHPFormula !== "string" || !ef.tempHPFormula.trim()) return false;
        const whenAe = ef.when?.activeEffect;
        const matchesAe = Array.isArray(whenAe)
          ? whenAe.some(a => normalizeName(a) === nameNorm)
          : (typeof whenAe === "string" && normalizeName(whenAe) === nameNorm);
        if (!matchesAe) return false;
        const dedupKey = normalizeName(ef.source?.name || "") + "|" + ef.tempHPFormula.trim();
        if (seenTempFormulaKeys.has(dedupKey)) return false;
        seenTempFormulaKeys.add(dedupKey);
        return true;
      });
      for (const ef of matchedFormulaMods) {
        const resolvedFormula = String(interp(ef.tempHPFormula, entryInterpOpts) || "").trim();
        if (!resolvedFormula) continue;
        const srcLabel = ef.source?.name || name;
        const thpOpts = {
          name: srcLabel,
          effectName: name,
          durationBound: Boolean(ef.tempHPDurationBound),
          ...(typeof ef.endsWhenTempHpDepleted === "boolean" ? { endsWhenTempHpDepleted: ef.endsWhenTempHpDepleted } : {}),
          profile,
          suppressSessionNotice: true
        };
        if (/^\+?\d+$/.test(resolvedFormula)) {
          const flatAmt = Number(resolvedFormula);
          if (flatAmt > 0) {
            const fBtn = appendText(effectActionBar(row), "button", "+" + flatAmt + " temp HP");
            fBtn.type = "button";
            fBtn.setAttribute("aria-label", "Gain " + flatAmt + " temporary HP (" + srcLabel + ")");
            fBtn.addEventListener("click", () => update(srcLabel + " · +" + flatAmt + " temporary HP", next => {
              if (typeof setSessionTempHp === "function") setSessionTempHp(next, flatAmt, thpOpts);
              else if (flatAmt > next.temp) { next.temp = flatAmt; next.tempSource = srcLabel; }
            }));
          }
        } else if (typeof parseDiceFormula === "function") {
          let parsed = null;
          try { parsed = parseDiceFormula(resolvedFormula); } catch {}
          if (parsed && parsed.count > 0 && parsed.die > 0) {
            const diceExpr = parsed.count + "d" + parsed.die;
            const modVal = Number.isFinite(parsed.bonus) ? parsed.bonus : 0;
            const dBtn = appendText(effectActionBar(row), "button", "Gain " + resolvedFormula + " temp HP");
            dBtn.type = "button";
            dBtn.setAttribute("aria-label", "Gain " + resolvedFormula + " temporary HP (" + srcLabel + ")");
            dBtn.addEventListener("click", event => {
              const {dialog, form, body, note, confirm} = createModalFrame(srcLabel, event.currentTarget);
              confirm.textContent = "Apply Temporary HP";
              note(modVal > 0 ? ("Roll " + diceExpr + " and add " + modVal + " for temporary HP.") : ("Roll " + diceExpr + " temporary HP."));
              const dieField = createDieRollField(body, {
                diceCount: parsed.count,
                dieSides: parsed.die,
                modifier: modVal,
                unit: "temporary HP",
                label: "Die roll (" + diceExpr + ")"
              });
              form.addEventListener("submit", e => {
                e.preventDefault();
                const gained = dieField.getTotal();
                if (!Number.isFinite(gained)) return;
                dialog.close();
                update(srcLabel + " · +" + gained + " temporary HP", next => {
                  if (typeof setSessionTempHp === "function") setSessionTempHp(next, gained, thpOpts);
                  else if (gained > next.temp) { next.temp = gained; next.tempSource = srcLabel; }
                });
              });
              dialog.showModal();
              dieField.input.focus();
            });
          }
        }
      }
    }
    if (name === "Ignited" && !suppressed) {
      const fire = Math.max(0, ...groupEntries.map(entry => entry.value || 1));
      const burn = appendText(effectActionBar(row), "button", "Apply " + fire + " fire damage");
      burn.type = "button";
      burn.disabled = conditions.dead;
      burn.addEventListener("click", () => update("Applied Ignited fire damage", (next, prof) => {
        applyDamage(next, prof, fire, "fire");
      }));
      const douse = appendText(effectActionBar(row), "button", isIncapacitated(session) ? "Douse flames (ally / effect)" : "Douse flames");
      douse.type = "button";
      douse.addEventListener("click", () => update("Doused flames", next => {
        next.effects = next.effects.filter(effect => effect.name !== "Ignited");
      }));
    }
  }

  // Render active temporary maximum pool reductions (e.g. fallbackCost Focus/Force/Tech/Hit Dice reductions)
  const activeMaxReds = Array.isArray(session.tempMaxPoolReductions) ? session.tempMaxPoolReductions : [];
  if (activeMaxReds.length) {
    const redBuckets = new Map();
    for (const r of activeMaxReds) {
      if (!r || !r.pool || !(Number(r.amount) > 0)) continue;
      const untilKey = r.until === "short" ? "short" : "long";
      const bKey = r.pool + "::" + untilKey;
      if (!redBuckets.has(bKey)) {
        redBuckets.set(bKey, { pool: r.pool, until: untilKey, total: 0, sources: [], primarySourceKind: r.sourceKind || "" });
      }
      const b = redBuckets.get(bKey);
      b.total += Number(r.amount) || 0;
      if (r.source && !b.sources.includes(r.source)) b.sources.push(r.source);
      if (!b.primarySourceKind && r.sourceKind) b.primarySourceKind = r.sourceKind;
    }
    const poolTitleMap = { focus: "Focus Points", force: "Force Points", tech: "Tech Points", hitDice: "Hit Dice" };
    for (const [bKey, b] of redBuckets.entries()) {
      const poolLabel = poolTitleMap[b.pool] || b.pool;
      const restLabel = b.until === "short" ? "Until short rest" : "Until long rest";
      const restLower = b.until === "short" ? "short or long rest" : "long rest";
      let baseCurTxt = "";
      if (b.pool === "focus" && typeof focusStats === "function") {
        const fs = focusStats(profile, session);
        const unred = fs.baseFocusMax > 0 ? Math.max(1, fs.baseFocusMax + (fs.manualFocusMax || 0)) : 0;
        baseCurTxt = " (" + unred + " → " + fs.focusMax + ")";
      } else if (b.pool === "force" && typeof castingStats === "function") {
        const cs = castingStats(profile, session);
        const unred = cs.baseForceMax > 0 ? Math.max(1, cs.baseForceMax + (cs.manualForceMax || 0)) : 0;
        baseCurTxt = " (" + unred + " → " + cs.forceMax + ")";
      } else if (b.pool === "tech" && typeof castingStats === "function") {
        const cs = castingStats(profile, session);
        const unred = cs.baseTechMax > 0 ? Math.max(1, cs.baseTechMax + (cs.manualTechMax || 0)) : 0;
        baseCurTxt = " (" + unred + " → " + cs.techMax + ")";
      } else if (b.pool === "hitDice" && typeof hitDiceState === "function") {
        const hs = hitDiceState(profile, session);
        const unred = Math.max(0, (Number(hs.totalMax) || 0) - (Number(hs.companionHitDicePenalty) || 0));
        baseCurTxt = " (" + unred + " → " + hs.availableHitDiceMax + ")";
      }
      const row = makeEntry(root, "maxReduction:" + bKey, "Max " + poolLabel + " Reduced (−" + b.total + ")", restLabel, "is-warning");
      const srcTxt = b.sources.length ? (" from " + b.sources.join(", ")) : "";
      appendText(row, "p", poolLabel + " maximum reduced by " + b.total + baseCurTxt + srcTxt + ". Restores on " + restLower + ".");
      const actBar = effectActionBar(row);
      if (b.sources.length && typeof openRuleElement === "function") {
        const srcName = b.sources[0];
        const srcRef = { kind: b.primarySourceKind || "archetypeFeature", name: srcName };
        addFullRulesBtn(actBar, srcName, ev => {
          if (openRuleElement(srcRef, ev?.currentTarget || null)) return;
          openRuleElement({ kind: "feature", name: srcName }, ev?.currentTarget || null);
        });
      }
      const restoreBtn = appendText(actBar, "button", "Restore max");
      restoreBtn.type = "button";
      restoreBtn.setAttribute("aria-label", "Restore max " + poolLabel);
      restoreBtn.addEventListener("click", () => {
        update("Restored max " + poolLabel + " (+" + b.total + ")", next => {
          const cur = Array.isArray(next.tempMaxPoolReductions) ? next.tempMaxPoolReductions : [];
          next.tempMaxPoolReductions = cur.filter(x => !(x && x.pool === b.pool && (x.until === "short" ? "short" : "long") === b.until));
        });
      });
    }
  }

    const cntEl = getElementById("effectsCount");
  if (cntEl) cntEl.textContent = count ? "(" + count + ")" : "";
  const emptyEl = getElementById("effectsEmpty");
  if (emptyEl) emptyEl.hidden = count > 0;
  return count;
}


function findToggleEffectActionGrant(profile, session, effectName) {
  const targetNorm = typeof normalizeName === "function" ? normalizeName(effectName) : String(effectName || "").trim().toLowerCase();
  if (!targetNorm || !profile || typeof collectCharacterEffects !== "function") return null;
  const effs = collectCharacterEffects(profile, session || {});
  for (const ef of effs) {
    if (!ef || ef.type !== "actionGrant" || !ef.toggleEffect?.name) continue;
    const names = [ef.toggleEffect.name, ...(Array.isArray(ef.toggleEffect.aliases) ? ef.toggleEffect.aliases : [])];
    if (names.some(n => (typeof normalizeName === "function" ? normalizeName(n) : String(n || "").trim().toLowerCase()) === targetNorm)) {
      return ef;
    }
  }
  return null;
}

function _characterToggleEffectEntries(profile, session) {
  if (!profile || typeof collectCharacterEffects !== "function") return [];
  const effs = collectCharacterEffects(profile, session || {});
  const seen = new Set();
  const out = [];
  const interp = text => (typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(text || "", profile, session || {}) : String(text || ""));
  for (const ef of effs) {
    if (!ef || ef.type !== "actionGrant" || !ef.toggleEffect?.name) continue;
    const nm = String(ef.toggleEffect.name).trim();
    const low = nm.toLowerCase();
    if (!nm || seen.has(low) || (typeof effectCatalogByName !== "undefined" && effectCatalogByName.has(low))) continue;
    seen.add(low);
    const preview = interp(ef.toggleEffect.note || ef.summary || "");
    out.push({
      id: "char-toggle:" + (typeof normalizeName === "function" ? normalizeName(nm) : low),
      name: nm,
      group: "classStates",
      kind: "state",
      preview,
      rules: preview,
      ...(ef.durationSpec ? { durationSpec: ef.durationSpec } : {}),
      ...(Array.isArray(ef.turnTriggers) && ef.turnTriggers.length ? { turnTriggers: ef.turnTriggers } : {}),
      _actionGrant: ef
    });
  }
  return out;
}

function resolveToggleEffectChoiceFallback(ag, profile, session) {
  const cf = ag?.toggleEffect?.choiceFallback;
  const fallbackName = ag?.toggleEffect?.name || ag?.name || "";
  if (!cf || cf.kind !== "fightingMastery") {
    return { needsPrompt: false, pairedMastery: "", available: [], title: fallbackName, label: "", contextNote: "" };
  }
  const sName = ag.source?.name || ag.name || fallbackName;
  const rawChoice = session?.classOptionChoices?.[sName];
  const chosenOpt = Array.isArray(rawChoice) ? (rawChoice[0] || "") : (rawChoice || "");
  const pairedMastery = (chosenOpt && typeof fightingStyleRule === "function")
    ? (fightingStyleRule(chosenOpt, { allowBare: true })?.correspondingMastery || "")
    : "";
  const permanentMasteries = new Set((session?.fightingMasteries || []).map(m =>
    normalizeName(typeof fightingMasteryRule === "function" ? (fightingMasteryRule(m, { allowBare: true })?.name || m) : m)
  ));
  const alreadyOwnedPaired = Boolean(cf.whenAlreadyOwned && pairedMastery && permanentMasteries.has(normalizeName(pairedMastery)));
  const missingParentChoice = !pairedMastery;
  const needsPrompt = alreadyOwnedPaired || missingParentChoice;
  const available = (needsPrompt && typeof SW5E_FIGHTING_MASTERIES !== "undefined")
    ? SW5E_FIGHTING_MASTERIES.map(m => m.name).filter(n => !permanentMasteries.has(normalizeName(n)))
    : [];
  const contextNote = alreadyOwnedPaired
    ? ("You already know " + pairedMastery + ". Choose another Fighting Mastery for the duration.")
    : "Choose a Fighting Mastery for the duration.";
  return {
    needsPrompt: Boolean(needsPrompt && available.length),
    pairedMastery,
    available,
    title: fallbackName,
    label: "Temporary Fighting Mastery",
    contextNote
  };
}

let _awpLoad = null;
function ensureAnimatedWeaponPickerLoaded() {
  return typeof buildAnimatedWeaponPicker === "function" ? Promise.resolve()
    : (_awpLoad || (_awpLoad = typeof loadLazyScript === "function" ? loadLazyScript("application/animated-weapon-picker.js").catch(e => { _awpLoad = null; throw e; }) : Promise.resolve()));
}

function promptToggleEffectChoiceFallback(ag, profile, session, opts = {}) {
  const onConfirm = typeof opts.onConfirm === "function" ? opts.onConfirm : () => {};
  if (ag?.weaponSelectSpec) {
    const go = () => typeof openAnimatedWeaponActivationDialog === "function"
      ? openAnimatedWeaponActivationDialog(ag, profile, session, { trigger: opts.trigger || null, onConfirm: w => onConfirm("", null, w) })
      : onConfirm("", null, null);
    if (typeof openAnimatedWeaponActivationDialog === "function") return go();
    ensureAnimatedWeaponPickerLoaded().then(go, () => onConfirm("", null, null));
    return true;
  }
  const res = resolveToggleEffectChoiceFallback(ag, profile, session);
  if (res.needsPrompt && res.available.length && typeof openMultiChoiceDialog === "function") {
    openMultiChoiceDialog({
      title: res.title,
      label: res.label,
      contextNote: res.contextNote,
      count: 1,
      options: res.available,
      initial: [],
      getPreview: name => (typeof fightingMasteryRule === "function" ? (fightingMasteryRule(name)?.description || "") : ""),
      trigger: opts.trigger || null,
      onConfirm: picks => { if (picks && picks[0]) onConfirm(picks[0], res); }
    });
    return true;
  }
  onConfirm("", res);
  return false;
}

function _mergeAgSource(s, ag) { return s ? { ...s, ...(ag?.traitName && !s.traitName ? { traitName: ag.traitName } : {}), ...(ag?.featureName && !s.featureName ? { featureName: ag.featureName } : {}) } : null; }
function applyToggleEffectGrant(session, ag, opts = {}) {
  if (!session || !ag?.toggleEffect?.name) return null;
  const te = ag.toggleEffect;
  const effName = te.name;
  const tNames = [effName, ...(Array.isArray(te.aliases) ? te.aliases : [])].map(normalizeName);
  const profile = opts.profile || (typeof app !== "undefined" ? app?.character?.profile : null);
  const interp = text => (typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(text || "", profile, session) : String(text || ""));
  const pickedChoice = opts.choice || "";
  const effectiveMastery = pickedChoice || opts.pairedMastery || "";
  const noteBase = opts.note || interp(te.note) || opts.fallbackTitle || ag.name || effName;
  const noteText = effectiveMastery && !noteBase.toLowerCase().startsWith(effectiveMastery.toLowerCase())
    ? (effectiveMastery + " · " + noteBase)
    : noteBase;

  session.effects = (session.effects || []).filter(e => !tNames.includes(normalizeName(e.name)));
  if (te.exclusiveGroup) {
    const replacedGroup = session.effects.filter(e => e && e.exclusiveGroup === te.exclusiveGroup);
    session.effects = session.effects.filter(e => !e || e.exclusiveGroup !== te.exclusiveGroup);
    for (const rem of replacedGroup) {
      if (rem && rem.name && typeof clearDurationBoundTempHpIfMatching === "function") {
        clearDurationBoundTempHpIfMatching(session, rem.name);
      }
      if (rem && typeof applyEffectOnEndTriggers === "function") {
        applyEffectOnEndTriggers(profile || null, session, rem, { reason: "replaced" });
      }
    }
  }
  const tHp = Number(te.tempHP);
  if (Number.isFinite(tHp) && tHp > 0) {
    const srcLbl = effName || opts.fallbackTitle || ag.name || "";
    const isDurBound = Boolean(
      te.tempHPDurationBound ||
      ag.damage?.tempHPDurationBound ||
      (typeof isEffectTempHpDurationBound === "function" && isEffectTempHpDurationBound(effName || srcLbl))
    );
    const isDeplBound = Boolean(
      te.endsWhenTempHpDepleted ||
      ag.damage?.endsWhenTempHpDepleted ||
      (typeof isEffectEndsWhenTempHpDepleted === "function" && isEffectEndsWhenTempHpDepleted(effName || srcLbl))
    );
    if (typeof setSessionTempHp === "function") {
      setSessionTempHp(session, tHp, { name: srcLbl, effectName: effName || srcLbl, durationBound: isDurBound, endsWhenTempHpDepleted: isDeplBound, profile });
    } else if (tHp > (session.temp || 0)) {
      session.temp = tHp;
      session.tempSource = srcLbl;
    }
  }
  if (te.concentration) {
    const isSame = normalizeName(session.concentration) === normalizeName(effName);
    if (typeof endConcentration === "function") endConcentration(session, "", { reason: isSame ? "replaced" : "concentrationBreak", profile });
    session.concentration = effName;
  }
  const teScope = opts.targetScope || (ag.targetScope === "selfAndAllies" ? "selfAndAllies" : (te.targetScope === "selfAndAllies" ? "selfAndAllies" : ""));
  const rawTeAura = opts.auraRadius || te.auraRadius || ag.auraRadius || "";
  const teAura = rawTeAura ? interp(rawTeAura) : "";
  const src = _mergeAgSource(opts.meta?.source || ag.source, ag);
  const entry = conditionEntry(effName, opts.level || 1, Boolean(opts.appliesContext), {
    id: newID(),
    note: noteText,
    ...(pickedChoice ? { choice: pickedChoice } : {}),
    ...(Number(te.maxValue) > 1 ? { maxValue: Number(te.maxValue) } : {}),
    ...(te.exclusiveGroup ? { exclusiveGroup: te.exclusiveGroup } : {}),
    ...(te.concentration ? { fromConcentration: true } : {}),
    ...(teScope ? { targetScope: teScope } : {}),
    ...(teAura ? { auraRadius: teAura } : {}),
    ...(ag.durationSpec ? { durationSpec: ag.durationSpec } : {}),
    ...(Array.isArray(ag.turnTriggers) && ag.turnTriggers.length ? { turnTriggers: ag.turnTriggers } : {}),
    ...(te.onEnd && typeof te.onEnd === "object" ? { onEnd: te.onEnd } : (ag.onEnd && typeof ag.onEnd === "object" ? { onEnd: ag.onEnd } : {})),
    ...(opts.animatedWeapons?.length ? { animatedWeapons: normalizeAnimatedWeaponList(opts.animatedWeapons) } : {}),
    persistent: false,
    ...(opts.meta && typeof opts.meta === "object" ? opts.meta : {}),
    ...(src ? { source: src } : {})
  });
  if (opts.saveAsDefaultSet && typeof saveAnimatedWeaponDefaultSet === "function") saveAnimatedWeaponDefaultSet(session, ag, opts.animatedWeapons);
  session.effects.push(entry);
  return entry;
}

function selectEffectChoice(name) {
  selectedEffectName = name;
  const choices = getElementById("conditionChoices");
  for (const btn of choices.querySelectorAll("button")) {
    btn.setAttribute("aria-pressed", String(btn.value === name));
  }
  const custom = name === "Custom";
  const def = effectCatalogByName.get(name.toLowerCase());
  const fieldDef = conditionFields[name];
  const ctxLabel = contextualConditions[name];
  const valueInput = getElementById("conditionValue");
  const ctxInput = getElementById("conditionContext");

  getElementById("customNameField").hidden = !custom;
  getElementById("customName").required = custom;
  getElementById("conditionValueField").hidden = !fieldDef;
  getElementById("conditionValueLabel").textContent = fieldDef?.[0] || "";
  valueInput.disabled = !fieldDef;
  valueInput.max = fieldDef?.[1] || 1;
  valueInput.value = name === "Exhaustion" ? Math.max(1, app.character?.session?.exhaustion || 1) : 1;

  getElementById("conditionContextField").hidden = !ctxLabel;
  getElementById("conditionContextLabel").textContent = ctxLabel || "";
  ctxInput.checked = name === "Frightened";

  const pRule = !custom ? powerRule(name) : null;
  const rawPreview = def?.preview || "";
  const livePreview = (rawPreview && typeof interpolateRuleTokens === "function")
    ? interpolateRuleTokens(rawPreview, app.character?.profile, app.character?.session, pRule ? { power: pRule, alignment: pRule.alignment || "" } : null)
    : rawPreview;
  getElementById("conditionPreview").textContent = custom
    ? "Track a custom reminder or table ruling."
    : livePreview;

  selectedEffectChoiceVal = "";
  selectedEffectChoicesMulti = new Set();
  const choiceField = getElementById("conditionChoiceField");
  const choicePills = getElementById("conditionChoicePills");
  const effChoiceKind = pRule?.effects?.choiceKind || (!custom ? def?.choiceKind : null);
  const choiceCfg = (effChoiceKind && typeof powerChoiceConfig === "function")
    ? powerChoiceConfig(effChoiceKind, app.character?.profile, app.character?.session) : null;
  if (choiceField && choicePills) {
    choicePills.replaceChildren();
    choiceField.hidden = !choiceCfg;
    if (choiceCfg) {
      getElementById("conditionChoiceLabel").textContent = choiceCfg.label;
      for (const optVal of choiceCfg.options) {
        const pill = appendText(choicePills, "button", optVal);
        pill.type = "button";
        pill.className = "swPropChip";
        pill.setAttribute("aria-pressed", "false");
        pill.addEventListener("click", () => {
          if (choiceCfg.multi) {
            if (selectedEffectChoicesMulti.has(optVal)) selectedEffectChoicesMulti.delete(optVal);
            else selectedEffectChoicesMulti.add(optVal);
            pill.setAttribute("aria-pressed", String(selectedEffectChoicesMulti.has(optVal)));
            getElementById("applyCondition").disabled = selectedEffectChoicesMulti.size === 0;
          } else {
            selectedEffectChoiceVal = optVal;
            for (const b of choicePills.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.textContent === optVal));
            getElementById("applyCondition").disabled = false;
          }
        });
      }
    }
  }

  getElementById("applyCondition").disabled = !name || (custom && !getElementById("customName").value.trim()) || Boolean(choiceCfg);
}

function renderEffectPickerChoices() {
  const choices = getElementById("conditionChoices");
  const query = getElementById("effectSearch").value.trim().toLowerCase();
  const group = selectedEffectGroup;
  choices.replaceChildren();

  const dynamicEntries = _characterToggleEffectEntries(app.character?.profile, app.character?.session);
  const combinedCatalog = dynamicEntries.length ? effectCatalog.concat(dynamicEntries) : effectCatalog;
  const matches = combinedCatalog.filter(item => {
    if (!query) return item.group === group;
    if (item._searchText === undefined) item._searchText = (item.name + " " + (item.preview || "")).toLowerCase();
    return item._searchText.includes(query);
  }).sort((a, b) => a.name.localeCompare(b.name));

  const limited = matches.slice(0, 60);
  if (!limited.length) appendText(choices, "small", "No matching effects.").className = "muted";

  for (const item of limited) {
    const btnLabel = (item.displayName && typeof interpolateRuleTokens === "function")
      ? interpolateRuleTokens(item.displayName, app.character?.profile, app.character?.session)
      : (item.displayName || item.name);
    const button = appendText(choices, "button", btnLabel);
    button.type = "button";
    button.value = item.name;
    button.setAttribute("aria-pressed", "false");
    const condIconKey = typeof resolveConditionIconKey === "function" ? resolveConditionIconKey(item.name) : "";
    if (condIconKey && typeof prependUiIcon === "function") {
      prependUiIcon(button, condIconKey, { className: "swUiIcon--inline", hostClass: "has-ui-icon" });
    }
    button.addEventListener("click", () => selectEffectChoice(item.name));
  }
  if (matches.length > limited.length) {
    appendText(choices, "small", "Showing first " + limited.length + " of " + matches.length + " — type to filter.").className = "muted";
  }
  const customBtn = appendText(choices, "button", "Custom effect");
  customBtn.type = "button";
  customBtn.value = "Custom";
  customBtn.setAttribute("aria-pressed", "false");
  customBtn.addEventListener("click", () => {
    selectEffectChoice("Custom");
    getElementById("customName").focus();
  });
  selectEffectChoice("");
}

function wireEffects() {
  const dialog = getElementById("conditionEditor");
  const groupChips = getElementById("effectGroupChips");
  const searchInput = getElementById("effectSearch");
  const customInput = getElementById("customName");

  const renderGroupChips = () => {
    if (!groupChips) return;
    groupChips.replaceChildren();
    for (const [key, label] of Object.entries(effectGroupLabels)) {
      const btn = appendText(groupChips, "button", label);
      btn.type = "button";
      btn.className = "pickerChip";
      btn.setAttribute("aria-pressed", String(selectedEffectGroup === key));
      btn.addEventListener("click", () => {
        selectedEffectGroup = key;
        searchInput.value = "";
        renderGroupChips();
        renderEffectPickerChoices();
      });
    }
  };
  selectedEffectGroup = Object.keys(effectGroupLabels)[0] || "conditions";
  renderGroupChips();
  const onEffectSearch = typeof _debounceFn === "function" ? _debounceFn(renderEffectPickerChoices, 100) : renderEffectPickerChoices;
  searchInput.addEventListener("input", onEffectSearch);
  customInput.addEventListener("input", () => {
    if (selectedEffectName === "Custom") {
      getElementById("applyCondition").disabled = !customInput.value.trim();
    }
  });

  getElementById("openEffects").addEventListener("click", () => {
    getElementById("conditionForm").reset();
    renderEffectPickerChoices();
    dialog.showModal();
    if (typeof SW5E_POWERS === "undefined" && typeof ensureLazyCatalogs === "function") {
      ensureLazyCatalogs(["powers"]).then(() => { if (dialog.open) renderEffectPickerChoices(); }).catch(() => {});
    }
    searchInput.focus();
  });
  wireDialogDismissal(dialog, getElementById("closeEffects"));
  getElementById("cancelEffects")?.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => { if (typeof restoreDialogFocus === "function") restoreDialogFocus(getElementById("openEffects")); else getElementById("openEffects")?.focus({preventScroll: true}); });

  getElementById("conditionForm").addEventListener("submit", event => {
    event.preventDefault();
    if (!selectedEffectName) return;
    const custom = selectedEffectName === "Custom";
    const name = custom ? customInput.value.trim() : selectedEffectName;
    if (!name) return;
    const note = getElementById("conditionNote").value.trim();
    const persistent = true;
    const valueInput = getElementById("conditionValue");
    const level = clamp(Number(valueInput.value) || 1, 1, Number(valueInput.max) || 999);
    const appliesContext = getElementById("conditionContext").checked;
    dialog.close();
    const curProf = app.character?.profile || null;
    const curSess = app.character?.session || null;
    const matchedToggleAg = (!custom && name !== "Exhaustion" && curProf) ? findToggleEffectActionGrant(curProf, curSess, name) : null;
    const useDynamicToggle = Boolean(matchedToggleAg && (matchedToggleAg.toggleEffect?.choiceFallback || matchedToggleAg.weaponSelectSpec || !effectCatalogByName.has(name.toLowerCase())));
    if (useDynamicToggle) {
      const applyMatched = (pickedChoice = "", res = null, weaponRes = null) => {
        const effName = matchedToggleAg.toggleEffect.name || name;
        update("Applied " + effName, session => {
          applyToggleEffectGrant(session, matchedToggleAg, {
            profile: curProf,
            choice: pickedChoice,
            pairedMastery: res?.pairedMastery || "",
            animatedWeapons: weaponRes?.animatedWeapons || null,
            saveAsDefaultSet: Boolean(weaponRes?.saveAsDefaultSet),
            note,
            level,
            appliesContext
          });
        });
      };
      promptToggleEffectChoiceFallback(matchedToggleAg, curProf, curSess, { trigger: getElementById("openEffects"), onConfirm: applyMatched });
      return;
    }
    const appliedDispDef = effectCatalogByName.get(name.toLowerCase());
    const appliedLabel = (appliedDispDef?.displayName && typeof interpolateRuleTokens === "function") ? interpolateRuleTokens(appliedDispDef.displayName, curProf, curSess) : (appliedDispDef?.displayName || name);
    update("Applied " + appliedLabel, session => {
      if (name === "Exhaustion") session.exhaustion = level;
      else {
        const p = powerRule(name);
        const multiChoices = selectedEffectChoicesMulti.size ? [...selectedEffectChoicesMulti] : null;
        if (p?.effects?.charges || p?.effects?.choiceKind || p?.effects?.maxHPBase) {
          session.effects = session.effects.filter(e => normalizeName(e.name) !== normalizeName(name));
          const entry = buildPowerEffectEntry(p, p.level || 1, selectedEffectChoiceVal, multiChoices, false);
          if (note) entry.note = [entry.note, note].filter(Boolean).join(" · ");
          session.effects.push(entry);
        } else {
          const extraObj = {id: newID(), note, persistent};
          if (selectedEffectChoiceVal) extraObj.choice = selectedEffectChoiceVal;
          session.effects.push(conditionEntry(name, level, appliesContext, extraObj));
        }
        if (p?.effects?.maxHPBase) session.hp += p.effects.maxHPBase;
        if (p?.effects?.tempHPPerLevel && p.level > 0) {
          const g = p.effects.tempHPPerLevel * p.level;
          if (typeof setSessionTempHp === "function") setSessionTempHp(session, g, { name: p.name, effectName: p.name, durationBound: typeof isEffectTempHpDurationBound === "function" ? isEffectTempHpDurationBound(p) : false, endsWhenTempHpDepleted: typeof isEffectEndsWhenTempHpDepleted === "function" ? isEffectEndsWhenTempHpDepleted(p) : false, profile: app.character?.profile || null, suppressSessionNotice: true });
          else if (g > session.temp) { session.temp = g; session.tempSource = p.name; }
        } else if (p?.effects?.tempHPBase) {
          const g = p.effects.tempHPBase;
          if (typeof setSessionTempHp === "function") setSessionTempHp(session, g, { name: p.name, effectName: p.name, durationBound: typeof isEffectTempHpDurationBound === "function" ? isEffectTempHpDurationBound(p) : false, endsWhenTempHpDepleted: typeof isEffectEndsWhenTempHpDepleted === "function" ? isEffectEndsWhenTempHpDepleted(p) : false, profile: app.character?.profile || null, suppressSessionNotice: true });
          else if (g > session.temp) { session.temp = g; session.tempSource = p.name; }
        }
      }
      const appliedDef = typeof SW5E_CONDITION_DEFS_BY_NAME !== "undefined" ? SW5E_CONDITION_DEFS_BY_NAME.get(name.toLowerCase()) : null;
      const postCond = typeof conditionState === "function" ? conditionState(session, app.character?.profile || null) : null;
      const isIncapApplied = name === "Incapacitated" || Boolean(appliedDef?.implies?.includes("Incapacitated"));
      const isImmuneApplied = Boolean(postCond && [...(postCond.immunities || [])].some(im => String(im || "").toLowerCase() === name.toLowerCase()));
      if (isIncapApplied && !isImmuneApplied && typeof endConcentration === "function") {
        endConcentration(session, "", { reason: "concentrationBreak", profile: app.character?.profile || null });
      }
      if (name === "Unconscious" && !isImmuneApplied) {
        endRage(session, { profile: app.character?.profile || null, reason: "end" });
      }
    });
  });
  renderEffectPickerChoices();
}
