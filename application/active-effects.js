let selectedEffectName = "";
let selectedEffectKind = "";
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
  if (a === "untilStopMoving") return "Until you stop moving";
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
  const note = resolveTurnTriggerText(trig, profile, session, interpOpts);
  return { label, note };
}

function resolveActiveEffectValue(entry, profile = null, session = null) {
  if (!entry || typeof entry !== "object") return null;
  const hasStored = entry.value !== undefined && entry.value !== null && entry.value !== "" && Number.isFinite(Number(entry.value));
  if (hasStored && entry.valueSource !== "live") return Number(entry.value);
  if (profile) {
    const sc = effectiveScores(profile, session);
    const name = String(entry.name || "");
    if (name === "Sharpshooter's Routine") {
      const intM = modifier(sc.Intelligence);
      return entry.targetScope === "allies" ? Math.max(0, Math.floor(intM / 2)) : Math.max(0, intM);
    }
    if (name === "Aura of Presence") return Math.max(0, modifier(sc.Wisdom));
    if (name === "Aura of Hatred") return Math.max(1, modifier(sc.Charisma));
    if (name === "Aura of Vigor (Guardian)") {
      const wisM = modifier(sc.Wisdom);
      const chaM = modifier(sc.Charisma);
      const rawAb = session?.universalForceAbility ?? profile.universalForceAbility;
      const ab = typeof normalizeUniversalForceAbility === "function" ? normalizeUniversalForceAbility(rawAb) : rawAb;
      const effM = ab === "Wisdom" ? wisM : (ab === "Charisma" ? chaM : Math.max(wisM, chaM));
      return Math.max(1, effM);
    }
    if (name === "Incite" || name === "Adrenaline Hit" || name === "Enhancement Injection") {
      const mentM = Math.max(modifier(sc.Intelligence), modifier(sc.Wisdom), modifier(sc.Charisma));
      return Math.max(1, mentM);
    }
  }
  return hasStored ? Number(entry.value) : null;
}

function buildLiveScopedEffectEntry(title, targetScope, profile, session, extra = {}) {
  const lv = resolveActiveEffectValue({ name: title, targetScope, valueSource: "live" }, profile, session);
  return conditionEntry(title, lv !== null ? lv : 1, false, {
    id: newID(),
    targetScope,
    ...(lv !== null ? { valueSource: "live" } : {}),
    persistent: false,
    ...extra
  });
}

function buildCompanionPropagatedEffectEntry(pcEf, effName, effNote, ag, prof, next) {
  const gv = resolveActiveEffectValue({ ...(pcEf || { name: effName }), targetScope: "allies", valueSource: "live" }, prof, next);
  if (pcEf) {
    const cloned = { ...structuredClone(pcEf), id: newID(), note: effNote };
    delete cloned.targetScope;
    cloned.fromOwnerCast = true;
    if (gv !== null) {
      cloned.value = gv;
      delete cloned.valueSource;
    }
    return cloned;
  }
  return conditionEntry(effName, gv !== null ? gv : 1, false, {
    id: newID(),
    note: effNote,
    fromOwnerCast: true,
    persistent: false,
    ...(ag?.durationSpec ? { durationSpec: ag.durationSpec, ...(typeof formatDurationSpec === "function" ? { duration: formatDurationSpec(ag.durationSpec) } : {}) } : {}),
    ...(Array.isArray(ag?.turnTriggers) && ag.turnTriggers.length ? { turnTriggers: ag.turnTriggers } : {})
  });
}

function formatActiveEffectDetail(entry, profile = null, session = null) {
  if (normalizeName(entry.name) === "critical analysis") {
    const caMode = normalizeCriticalAnalysisTargetMode(entry.targetMode) || "hostile";
    const caLbl = (typeof CA_TARGET_MODE_LABELS !== "undefined" && CA_TARGET_MODE_LABELS[caMode])
      ? CA_TARGET_MODE_LABELS[caMode]
      : (caMode.charAt(0).toUpperCase() + caMode.slice(1));
    return caLbl + " target";
  }
  const resolvedVal = resolveActiveEffectValue(entry, profile, session);
  const numOr = fb => (resolvedVal !== null ? resolvedVal : fb);
  if (entry.name === "Ignited") return numOr(1) + " fire/turn";
  if (entry.name === "Force-Empowered Self: Slow Time") return "+" + numOr(10) + " ft";
  if (entry.name === "Force-Empowered Self: Deflection") return "+" + numOr(2) + " AC";
  if (entry.name === "Evasive Footwork" || entry.name === "Primal Endurance" || entry.name === "Dual Wield AC" || entry.name === "Blade Focus: Parry") return "+" + numOr(1) + " AC";
  if (entry.name === "Polearm Focus: Choke Up") return "+5 ft reach";
  if (entry.name === "Steady the Nerves") return "+" + numOr(1) + " saves";
  if (entry.name === "Precise Movements" || entry.name === "Charge") return "+" + numOr(5) + " ft";
  if (entry.name === "Incite") return "+" + numOr(1) + " damage";
  if (entry.name === "Adrenaline Hit") return "−" + numOr(1) + " incoming damage";
  if (entry.name === "Enhancement Injection") return "+" + numOr(1) + " Strength / Constitution";
  if (entry.name === "One Step Ahead") return "+" + numOr(1) + " Initiative";
  if (entry.name === "Parry") return "−" + numOr(1) + " melee damage";
  if (entry.name === "Self-Preservation" || entry.name === "Firewall" || entry.name === "Heads Up") return "+" + numOr(1) + " save";
  if (entry.name === "One with the Force") return "+" + numOr(1) + " Constitution save";
  if (entry.name === "Targeted Strike") return "+" + numOr(1) + " attack & damage";
  if (entry.name === "Assist") return "+" + numOr(1) + " Medicine";
  if (entry.name === "Conceal") return "+" + numOr(1) + " Stealth";
  if (entry.name === "Deceive") return "+" + numOr(1) + " Deception";
  if (entry.name === "Empathize") return "+" + numOr(1) + " Insight";
  if (entry.name === "Flex") return "+" + numOr(1) + " Athletics";
  if (entry.name === "Flourish") return "+" + numOr(1) + " Sleight of Hand";
  if (entry.name === "Handle Animal") return "+" + numOr(1) + " Animal Handling";
  if (entry.name === "Investigate") return "+" + numOr(1) + " Investigation";
  if (entry.name === "Naturalize") return "+" + numOr(1) + " Nature";
  if (entry.name === "Perceive") return "+" + numOr(1) + " Perception";
  if (entry.name === "Perform") return "+" + numOr(1) + " Performance";
  if (entry.name === "Persuade") return "+" + numOr(1) + " Persuasion";
  if (entry.name === "Pilot") return "+" + numOr(1) + " Piloting";
  if (entry.name === "Program") return "+" + numOr(1) + " Technology";
  if (entry.name === "Study") return "+" + numOr(1) + " Lore";
  if (entry.name === "Survive") return "+" + numOr(1) + " Survival";
  if (entry.name === "Threaten") return "+" + numOr(1) + " Intimidation";
  if (entry.name === "Tumble") return "+" + numOr(1) + " Acrobatics";
  if (entry.name === "Assess the Situation" && entry.source?.kind !== "power") return "+" + numOr(1) + " Perception / Investigation";
  if (entry.name === "Wild Senses") return "+" + numOr(1) + " Perception / Survival";
  if (entry.name === "Aura of Presence") return "+" + numOr(1) + " saves";
  if (entry.name === "Aura of Hatred") return "+" + numOr(1) + " melee damage";
  if (entry.name === "Aura of Vigor (Guardian)") return "+" + numOr(1) + " temporary HP per turn";
  if (entry.name === "Step of the Wind") return "Flying speed = walking speed";
  if (entry.name === "Sharpshooter's Routine") {
    const ssBase = "+" + numOr(1) + " first attack";
    if (entry.targetScope === "selfAndAllies") {
      const rad = entry.auraRadius ? " within " + entry.auraRadius : "";
      return [ssBase, "Self and Allies" + rad, entry.choice ? String(entry.choice) : ""].filter(Boolean).join(" · ");
    }
    if (entry.targetScope === "allies") {
      const rad = entry.auraRadius ? " within " + entry.auraRadius : "";
      return [ssBase, "Allies" + rad, entry.choice ? String(entry.choice) : ""].filter(Boolean).join(" · ");
    }
    if (entry.targetScope === "self") {
      if (entry.fromOwnerCast === true) return [ssBase, entry.choice ? String(entry.choice) : ""].filter(Boolean).join(" · ");
      return [ssBase, "Self", entry.choice ? String(entry.choice) : ""].filter(Boolean).join(" · ");
    }
    return ssBase;
  }
  if (entry.targetScope === "selfAndAllies") {
    const rad = entry.auraRadius ? " within " + entry.auraRadius : "";
    return "Self and Allies" + rad + (entry.choice ? " · " + entry.choice : "");
  }
  if (entry.targetScope === "allies") {
    const rad = entry.auraRadius ? " within " + entry.auraRadius : "";
    return "Allies" + rad + (entry.choice ? " · " + entry.choice : "");
  }
  if (entry.targetScope === "self") {
    const surgeTag = (entry.chargesMax > 0 && entry.perTurnCharges) ? (entry.surgeActive ? "Surge active" : "Standby") : "";
    if (entry.fromOwnerCast === true) return [entry.choice ? String(entry.choice) : "", surgeTag].filter(Boolean).join(" · ");
    return ["Self", entry.choice ? String(entry.choice) : "", surgeTag].filter(Boolean).join(" · ");
  }
  const crbDetail = formatConsumableRollBonusDetail(entry);
  if (crbDetail) return crbDetail;
  const lfCanon = lightsaberFormRule(entry.name)?.name;
  if (lfCanon === "Soresu Form") return entry.soresuUsed ? "First hit halved (used)" : "First weapon hit halved";
  if (lfCanon === "Shien Form") return "AC vs 1 attack";
  if (entry.chargesMax > 0) {
    return entry.perTurnCharges ? (entry.surgeActive ? "Surge active" : "Standby") : "";
  }
  if (Array.isArray(entry.choices) && entry.choices.length) return entry.choices.join(", ");
  if (entry.choice) return entry.choice;
  return (conditionFields[entry.name] && entry.source?.kind !== "power") ? "Level " + (entry.value || 1) : "";

}

function renderEffects(profile, session) {
  const root = getElementById("effects");
  const condRoot = getElementById("conditionList");
  root.replaceChildren();
  condRoot.replaceChildren();
  let count = 0;
  const interp = (txt, iOpts = null) => (interpolateRuleTokens(txt || "", profile, session, iOpts));

  const makeEntry = (container, id, name, noteText, toneClass = "") => {
    const row = appendText(container, "article", "");
    row.className = "activeEffectCard" + (toneClass ? " " + toneClass : "");
    row.dataset.entry = id;
    const top = appendText(row, "div", "");
    top.className = "activeEffectTop";
    const head = appendText(top, "div", "");
    head.className = "activeEffectHead";
    const nameEl = appendText(head, "b", name);
    nameEl.className = "activeEffectName";
          const condIconKey = typeof resolveConditionIconKey === "function" ? resolveConditionIconKey(name) : "";
      if (toneClass === "is-concentration") {
        prependUiIcon(nameEl, "concentration", { className: "swUiIcon--inline", hostClass: "has-ui-icon" });
      } else if (condIconKey) {
        prependUiIcon(nameEl, condIconKey, { className: "swUiIcon--inline", hostClass: "has-ui-icon" });
      }
    if (noteText) appendText(head, "span", noteText).className = "entryNote";
    count++;
    return row;
  };

  const effectActionBar = row => {
    const host = row.querySelector(":scope > .activeEffectTop") || row;
    let bar = host.querySelector(":scope > .effectActions");
    if (!bar) {
      bar = appendText(host, "div", "");
      bar.className = "row wrap effectActions";
    }
    return bar;
  };
  const addFullRulesBtn = (parent, labelName, cb) => {
    const row = parent?.closest ? parent.closest(".activeEffectCard") : null;
    const curName = row ? row.querySelector(".activeEffectHead > .activeEffectName") : null;
    if (curName && curName.tagName !== "BUTTON") {
      const trig = document.createElement("button");
      trig.type = "button";
      trig.className = curName.className + " rowTriggerTitle activeEffectTrigger";
      trig.setAttribute("aria-label", labelName + ". View full rules.");
      while (curName.firstChild) trig.appendChild(curName.firstChild);
      trig.addEventListener("click", cb);
      curName.replaceWith(trig);
      return trig;
    }
    return curName;
  };

  const grantedZonesByEffect = new Map();
  const _addGrantedZone = (srcName, zone) => {
    const k = normalizeName(srcName || "");
    const z = String(zone || "").toLowerCase();
    if (!k || !z) return;
    if (!grantedZonesByEffect.has(k)) grantedZonesByEffect.set(k, new Set());
    grantedZonesByEffect.get(k).add(z);
  };
      for (const ga of resolveGrantedActions(profile, session)) {
      if (ga && ga.zone && ga.source?.name) _addGrantedZone(ga.source.name, ga.zone);
    }
      for (const card of resolveAnimatedWeaponAttacks(profile, session)) {
      if (card && card.actionZone && card.effectName) _addGrantedZone(card.effectName, card.actionZone);
    }
  const concNames = activeConcentrations(session);
  const concNormSet = new Set(concNames.map(normalizeName));
  const dualConcTrigs = concNames.length >= 2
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
    const actRow = effectActionBar(row);
    if (power) addFullRulesBtn(actRow, power.name, () => showPowerInfo(power));
    const dropBtn = appendText(actRow, "button", "Drop");
    dropBtn.type = "button";
    dropBtn.setAttribute("aria-label", "Drop concentration on " + cName);
    dropBtn.addEventListener("click", () => {
      let _onEndNote = "";
      update("Ended concentration on " + cName, (next, prof) => {
        const res = endConcentration(next, cName, { reason: "end", profile: prof || profile });
        const sums = (res?.onEndResults || []).map(r => r.summary).filter(Boolean);
        if (sums.length) _onEndNote = sums.join(" · ");
      });
      if (_onEndNote && typeof notice !== "undefined") {
        notice = "Ended concentration on " + cName + " — " + _onEndNote;
        if (typeof _syncFeedbackToast === "function") _syncFeedbackToast(notice);
      }
    });
  }

  if (session.rage) {
    const isSplashRage = session.rage.source === "Splashclass";
    const isPersistentRage = !isSplashRage && classLevelOf(profile, "Berserker") >= 15;
    const rageGrant = isSplashRage && typeof SW5E_SPLASHCLASS_IMPROVEMENTS !== "undefined"
      ? (SW5E_SPLASHCLASS_IMPROVEMENTS.find(x => normalizeName(x.className) === "berserker")?.effects || []).find(e => e.type === "actionGrant")
      : null;
    const rageDur = formatDurationSpec(rageGrant?.durationSpec || { anchor: "timed", value: 1, unit: "minute" });
    const rageSummaryParts = ["Resistance: " + resistanceNames(profile, session).join(", ")];
    if (rageDur) rageSummaryParts.push(rageDur);
    const row = makeEntry(root, "rage", isSplashRage ? "Rage · Splashclass" : (session.rage.frenzy ? "Rage · Frenzied" : "Rage"),
      rageSummaryParts.join(" · "));
    const rageSyn = resolveRageDamageSynergies(profile, session);
    const rageEffects = collectCharacterEffects(profile, session);
    const hasRagingIntimAdv = rageEffects.some(e => e.type === "conditionalCheckMod" && e.mode === "advantage" && e.when?.state === "raging" && Array.isArray(e.skills) && e.skills.some(s => normalizeName(s) === "intimidation"));
    appendText(row, "p",
      "Advantage on Strength checks and saves. " +
      rageSyn.buildDescriptionClauses().join(" ") +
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
    const actRow = effectActionBar(row);
    const rageRuleText = isSplashRage
      ? (typeof SW5E_SPLASHCLASS_IMPROVEMENTS !== "undefined" ? (SW5E_SPLASHCLASS_IMPROVEMENTS.find(x => normalizeName(x.className) === "berserker")?.description || "") : "")
      : classRule(profile, "Rage");
    addFullRulesBtn(actRow, "Rage", ev => {
              const ref = isSplashRage
          ? { kind: "splashclassImprovement", name: "Splashclass Improvement (Berserker)" }
          : { kind: "classFeature", name: "Rage", className: "Berserker" };
        if (openRuleElement(ref, ev?.currentTarget || null, { extraFacts: [["Resistance", resistanceNames(profile, session).join(", ")]] })) return;
      showInfo(isSplashRage ? "Splashclass: Rage" : "Rage", [["Resistance", resistanceNames(profile, session).join(", ")]], rageRuleText);
    });
    const endRageBtn = appendText(actRow, "button", "End");
    endRageBtn.type = "button";
    endRageBtn.setAttribute("aria-label", "End Rage");
    endRageBtn.addEventListener("click", () => {
      let _onEndNote = "";
      update("Ended Rage", (next, prof) => {
        const res = endRage(next, { profile: prof || profile, reason: "end" });
        const sums = (Array.isArray(res) ? res : []).map(r => r.summary).filter(Boolean);
        if (sums.length) _onEndNote = sums.join(" · ");
      });
      if (_onEndNote && typeof notice !== "undefined") {
        notice = "Ended Rage — " + _onEndNote;
        if (typeof _syncFeedbackToast === "function") _syncFeedbackToast(notice);
      }
    });
  }

  const conditions = conditionState(session, profile);
  if (session.reckless) {
    const reckDur = formatDurationSpec({ anchor: "startOfOwnNextTurn" });
    const row = makeEntry(root, "reckless", "Reckless Attack", ["Advantage on Strength melee attacks · incoming advantage", reckDur].filter(Boolean).join(" · "));
    appendText(row, "p", "Advantage on melee weapon attack rolls using Strength during this turn; attack rolls against you have advantage until your next turn.");
    const actRow = effectActionBar(row);
    addFullRulesBtn(actRow, "Reckless Attack", ev => {
      if (openRuleElement({ kind: "classFeature", name: "Reckless Attack", className: "Berserker" }, ev?.currentTarget || null)) return;
      showInfo("Reckless Attack", [["Source", "Berserker 2"]], classRule(profile, "Reckless Attack"));
    });
    const endReckBtn = appendText(actRow, "button", "End");
    endReckBtn.type = "button";
    endReckBtn.setAttribute("aria-label", "End Reckless Attack");
    endReckBtn.addEventListener("click", () => update("Cleared Reckless Attack", next => { next.reckless = false; next.effects = (next.effects || []).filter(e => normalizeName(e?.name) !== "reckless attack"); }));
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
    const actRow = effectActionBar(row);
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
    if (ceEquipTarget && resolveRuleElement(ceEquipTarget, profile, session)) {
      addFullRulesBtn(actRow, ce.name, () => openRuleElement(ceEquipTarget, { profile, session }));
    } else if (ce.rules) {
      addFullRulesBtn(actRow, ce.name, () => showInfo(ce.name, [["Duration", ceDur]], ce.rules));
    }
    const endBtn = appendText(actRow, "button", "End");
    endBtn.type = "button";
    endBtn.setAttribute("aria-label", "End " + ce.name);
    endBtn.addEventListener("click", () =>
      update("Ended " + ce.name, next => {
        next.consumableEffects = (next.consumableEffects || []).filter(entry => entry.id !== ce.id);
      }));
  }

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
        addFullRulesBtn(row, pRule.name, () => showPowerInfo(pRule));
      }
    }

  if (conditions.dead) {
    const usesDeath = conditions.usesDeathSaves !== undefined
      ? Boolean(conditions.usesDeathSaves)
      : (actorUsesDeathSaves(profile, session));
    const deadReason = (!conditions.ignoreExhaustion && (session.exhaustion || 0) >= 6)
      ? "Exhaustion 6"
      : (session._lastInstantDeath
        ? "Instant death (massive damage)"
        : (!usesDeath ? "0 HP" : "3 failed death saves"));
    makeEntry(condRoot, "dead", "Dead", deadReason);
  }

  if (session.exhaustion) {
    const row = makeEntry(condRoot, "exhaustion", "Exhaustion " + session.exhaustion, conditions.ignoreExhaustion ? "Immune" : "");
    const ctrl = appendText(row, "div", "");
    ctrl.className = "exhaustionControl";
    const curExh = Math.max(1, Math.min(6, Number(session.exhaustion) || 1));
    const stepper = appendText(ctrl, "div", "");
    stepper.className = "moveStepper";
    stepper.setAttribute("role", "group");
    stepper.setAttribute("aria-label", "Exhaustion level");
    const exhDecBtn = appendText(stepper, "button", "−");
    exhDecBtn.type = "button";
    exhDecBtn.className = "moveStepperBtn";
    exhDecBtn.disabled = curExh <= 1;
    exhDecBtn.setAttribute("aria-label", "Decrease Exhaustion");
    exhDecBtn.addEventListener("click", () => {
      const target = Math.max(1, (Number(session.exhaustion) || 1) - 1);
      update("Set Exhaustion to " + target, next => { next.exhaustion = Math.max(1, (Number(next.exhaustion) || 1) - 1); });
    });
    const exhVal = appendText(stepper, "span", curExh === 6 ? "Level 6 / 6 · Death" : ("Level " + curExh + " / 6"));
    exhVal.className = "moveStepperVal";
    const exhIncBtn = appendText(stepper, "button", "+");
    exhIncBtn.type = "button";
    exhIncBtn.className = "moveStepperBtn";
    exhIncBtn.disabled = curExh >= 6;
    exhIncBtn.setAttribute("aria-label", "Increase Exhaustion");
    exhIncBtn.addEventListener("click", () => {
      const target = Math.min(6, (Number(session.exhaustion) || 1) + 1);
      update("Set Exhaustion to " + target, next => { next.exhaustion = Math.min(6, (Number(next.exhaustion) || 1) + 1); });
    });
    const actRow = effectActionBar(row);
    addFullRulesBtn(row, "Exhaustion", () => showInfo("Exhaustion", [["Current level", session.exhaustion]], SW5E_CONDITIONS.Exhaustion));
    const remExhBtn = appendText(actRow, "button", "End");
    remExhBtn.type = "button";
    remExhBtn.setAttribute("aria-label", "Clear exhaustion");
    remExhBtn.addEventListener("click", () =>
      update("Cleared exhaustion", next => { next.exhaustion = 0; }));
  }

  if (conditions.unconscious && !session.hp && !conditions.dead && !session.effects.some(effect => effect.name === "Unconscious")) {
    const row = makeEntry(condRoot, "hp-zero", "Unconscious", "0 HP");
    addFullRulesBtn(row, "Unconscious", () => showInfo("Unconscious", [], SW5E_CONDITIONS.Unconscious));
  }

  const groups = new Map();
  for (const entry of session.effects || []) {
    if (session.reckless && normalizeName(entry?.name) === "reckless attack") continue;
    const key = "eff:" + entry.name.toLowerCase();
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(entry);
  }

  let dynamicToggleByName = null;
  for (const [key, groupEntries] of groups) {
    const first = groupEntries[0];
    const name = first.name;
    let def = resolveEffectCatalogDef(name, first.source?.kind);
    if (!def) {
      if (!dynamicToggleByName) {
        dynamicToggleByName = new Map(_characterToggleEffectEntries(profile, session).map(x => [x.name.toLowerCase(), x]));
      }
      def = dynamicToggleByName.get(name.toLowerCase());
    }
    const pRule = first.source?.kind === "maneuver" ? null : powerRule(name);
    const fRule = lightsaberFormRule(name);
    const ruleText = (first.source?.kind === "power" && pRule?.description) ? pRule.description : (SW5E_CONDITIONS[name] || def?.rules || pRule?.description || fRule?.description || "");
    const suppressed = conditions.immunities.has(name) || [...conditions.immunities].some(im => String(im || "").toLowerCase() === name.toLowerCase());
    const suspendedByPetrified = Boolean(conditions.petrified && (normalizeName(name) === "poisoned" || normalizeName(name) === "diseased"));
    const formatDetail = e => formatActiveEffectDetail(e, profile, session);
    const firstResolvedVal = resolveActiveEffectValue(first, profile, session);
    const resolvedFirstEntry = (firstResolvedVal !== null && firstResolvedVal !== first.value)
      ? { ...first, value: firstResolvedVal }
      : first;

    const entryInterpOpts = {
      ...(pRule ? { power: pRule, alignment: pRule.alignment || "" } : {}),
      ...(first.choice ? { choice: first.choice } : {}),
      entry: resolvedFirstEntry
    };
    const isStandbyPower = Boolean((first.perTurnCharges || pRule?.effects?.charges?.perTurn) && first.surgeActive === false);
    const resolvedPowerNotesPre = (first.fromOwnerCast === true && Array.isArray(first.ownerActiveNotes) && first.ownerActiveNotes.length)
      ? first.ownerActiveNotes.slice()
      : ((pRule)
        ? resolvePowerActiveEffectReadout(pRule, first, profile, session)
        : (Array.isArray(pRule?.effects?.notes) ? pRule.effects.notes.filter(Boolean).map(n => interp(n, entryInterpOpts)) : []));
    const rawPowerSummary = (pRule?.effects && !isStandbyPower) ? summarizePowerEffects(pRule.effects, first.choice || (first.choices || []).join(", "), first.castLevel) : "";
    const rawInterpPowerSummary = rawPowerSummary ? interp(rawPowerSummary, entryInterpOpts) : "";
    const _summaryCoveredByActiveNote = Boolean(rawInterpPowerSummary && resolvedPowerNotesPre.length && (() => {
      const j = resolvedPowerNotesPre.join(" ").toLowerCase();
      return rawInterpPowerSummary.split(/\s*·\s*/).filter(Boolean).every(s => {
        const l = s.toLowerCase(), dm = l.match(/[+−-]\d*d\d+|[+−-]\d+/g);
        if (!dm) return j.includes(l);
        const kw = l.includes("attack") ? "attack" : l.includes("save") ? "sav" : l.includes("check") ? "check" : l.includes("ac") ? "ac" : "";
        return dm.every(t => j.includes(t.replace(/−/g, "-")) || j.includes(t)) && (!kw || j.includes(kw));
      });
    })());
    const powerSummary = _summaryCoveredByActiveNote ? "" : rawInterpPowerSummary;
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
      const isDynamicCaRow = normalizeName(name) === "critical analysis" && !suppressed && !suspendedByPetrified;
      const skipFirstNote = Boolean(isDynamicCaRow || (firstDetail && firstNoteLow && (firstNoteLow.startsWith(firstDetailLow) || /^\+1 ac per forgone attack/i.test(firstNoteLow))));
      const powerSummaryLow = String(powerSummary || "").trim().toLowerCase();
      const dedupFirstDetail = (firstDetailLow && (powerSummaryLow === firstDetailLow || powerSummaryLow.startsWith(firstDetailLow + " ·"))) ? "" : firstDetail;
      const upcastTag = (pRule && Number.isFinite(first.castLevel) && Number.isFinite(pRule.level) && pRule.level > 0 && first.castLevel > pRule.level)
        ? ((formatOrdinalLevel(first.castLevel)) + " level")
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
    if (first.fromOwnerCast === true) {
      row.dataset.fromOwnerCast = "true";
      const headEl = row.querySelector(".activeEffectHead");
      if (headEl) {
        const originTag = document.createElement("span");
        originTag.className = "effectOriginTag";
        originTag.textContent = "From " + (String(first.ownerName || "Owner").trim() || "Owner");
        const nameNode = headEl.querySelector(":scope > .activeEffectName");
        if (nameNode && nameNode.nextSibling) headEl.insertBefore(originTag, nameNode.nextSibling);
        else headEl.append(originTag);
      }
    }
    if (typeof renderActiveEffectAnimatedWeapons === "function") renderActiveEffectAnimatedWeapons(row, groupEntries);
    else if (groupEntries.some(ge => ge?.animatedWeapons?.length)) ensureAnimatedWeaponPickerLoaded().then(() => typeof render === "function" && render());
    const existingBodyTexts = [];
    const resolvedPowerNotes = resolvedPowerNotesPre;
    if (resolvedPowerNotes.length) {
      const unseenNotes = resolvedPowerNotes.filter(n => n && !isActiveEffectBodyDuplicated(n, summaryNote));
      if (unseenNotes.length) {
        const pTxt = unseenNotes.join(" · ");
        appendText(row, "p", pTxt);
        existingBodyTexts.push(pTxt);
      }
      for (const n of resolvedPowerNotes) if (n) existingBodyTexts.push(n);
    } else if (normalizeName(name) === "critical analysis" && !suppressed && !suspendedByPetrified) {
      const caMode = normalizeCriticalAnalysisTargetMode(first.targetMode) || "hostile";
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
      const geResolvedVal = resolveActiveEffectValue(ge, profile, session);
      const resolvedGe = (geResolvedVal !== null && geResolvedVal !== ge.value) ? { ...ge, value: geResolvedVal } : ge;
      const geOpts = {
        ...(pRule ? { power: pRule, alignment: pRule.alignment || "" } : {}),
        ...((ge.choice || first.choice) ? { choice: ge.choice || first.choice } : {}),
        entry: resolvedGe,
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
    const formRuleTarget = fRule ? { kind: "lightsaberForm", name: fRule.name } : null;
    const _resolveSpecificSourceTarget = (src) => {
      if (!src) return null;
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
    const classFeatureRuleTarget = _cfFallback && resolveRuleElement(_cfFallback, profile, session) ? _cfFallback : null;
    const mRule = !pRule ? maneuverRule(name) : null;
    const maneuverRuleTarget = mRule ? { kind: "maneuver", name: mRule.name } : null;
    const sourceRuleTarget = (!combatOptSourceTarget && !SW5E_CONDITIONS[name])
      ? (first.source && resolveRuleElement(first.source, profile, session, { skipChain: true })
        ? first.source
        : (!pRule && resolveRuleElement(name, profile, session, { skipChain: true }) ? { name } : null))
      : null;
    const appendInstanceControls = (controls, entry, ctrlOpts = null) => {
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
            if (typeof _syncFeedbackToast === "function") _syncFeedbackToast(notice);
          }
        });
      } else if (entry.chargesMax > 0 && !entry.perTurnCharges) {
        const maxCharges = Math.max(1, Math.trunc(Number(entry.chargesMax) || 1));
        const curCharges = Number.isFinite(Number(entry.charges))
          ? Math.max(0, Math.min(maxCharges, Math.trunc(Number(entry.charges))))
          : maxCharges;
        if (curCharges > 0) {
          const nextCharges = curCharges - 1;
          const rawLabel = String(entry.chargeLabel || "").trim();
          const unitLabel = rawLabel && normalizeName(rawLabel) !== normalizeName(name)
            ? rawLabel.toLowerCase().replace(/s$/, "")
            : "charge";
          const btnText = nextCharges === 0
            ? `Use last ${unitLabel} (${curCharges}/${maxCharges})`
            : `Use ${unitLabel} (${curCharges}/${maxCharges})`;
          const spendBtn = appendText(controls, "button", btnText);
          spendBtn.type = "button";
          spendBtn.dataset.effectChargeDecrement = entry.id;
          spendBtn.setAttribute(
            "aria-label",
            nextCharges === 0
              ? `Use last ${name} ${unitLabel} (${curCharges} of ${maxCharges}, ends effect)`
              : `Use 1 ${name} ${unitLabel} (${curCharges} of ${maxCharges} remaining)`
          );
          spendBtn.addEventListener("click", () => {
            let _onEndNote = "";
            const undoLabel = nextCharges === 0
              ? `Used last ${name} ${unitLabel}`
              : `Used ${name} ${unitLabel} (${curCharges} → ${nextCharges})`;
            update(undoLabel, (next, prof) => {
              const rem = setEffectChargeCount(next, entry.id, nextCharges, { reason: "expired", profile: prof || profile });
              if (rem?._onEndResult?.summary) _onEndNote = rem._onEndResult.summary;
            });
            if (_onEndNote && typeof notice !== "undefined") {
              notice = `Ended ${name} — ${_onEndNote}`;
              if (typeof _syncFeedbackToast === "function") _syncFeedbackToast(notice);
            }
          });
        }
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
        const stepper = appendText(controls, "div", "");
        stepper.className = "moveStepper";
        stepper.setAttribute("role", "group");
        stepper.setAttribute("aria-label", name + " level");
        const decBtn = appendText(stepper, "button", "−");
        decBtn.type = "button";
        decBtn.className = "moveStepperBtn";
        decBtn.disabled = curVal <= 1;
        decBtn.setAttribute("aria-label", "Decrease " + name);
        decBtn.addEventListener("click", () => update(name + " (" + (curVal - 1) + ")", next => {
          const target = next.effects.find(item => item.id === entry.id);
          if (target) target.value = Math.max(1, (Number(target.value) || 1) - 1);
        }));
        const valEl = appendText(stepper, "span", "Level " + curVal + " / " + effMaxVal);
        valEl.className = "moveStepperVal";
        const incBtn = appendText(stepper, "button", "+");
        incBtn.type = "button";
        incBtn.className = "moveStepperBtn";
        incBtn.disabled = curVal >= effMaxVal;
        incBtn.setAttribute("aria-label", "Increase " + name);
        incBtn.addEventListener("click", () => update(name + " (" + (curVal + 1) + ")", next => {
          const target = next.effects.find(item => item.id === entry.id);
          if (target) target.value = Math.min(effMaxVal, (Number(target.value) || 1) + 1);
        }));
      }
      if (!ctrlOpts?.hideRemove) {
        const removeBtn = appendText(controls, "button", "End");
        removeBtn.type = "button";
        removeBtn.setAttribute("aria-label", "End " + name + (entry.note ? " (" + entry.note + ")" : ""));
        removeBtn.addEventListener("click", () => {
          let _onEndNote = "";
          update("Removed " + name, (next, prof) => {
            const rem = removeSessionEffect(next, entry.id, { reason: "end", profile: prof || profile });
            if (rem?._onEndResult?.summary) _onEndNote = rem._onEndResult.summary;
          });
          if (_onEndNote && typeof notice !== "undefined") {
            notice = "Removed " + name + " — " + _onEndNote;
            if (typeof _syncFeedbackToast === "function") _syncFeedbackToast(notice);
          }
        });
      }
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
      if (groupEntries.length === 1) {
        appendInstanceControls(ruleRow, groupEntries[0], { hideRemove: isConcRow });
      }
      if (isConcRow) {
        const dropBtn = appendText(ruleRow, "button", "Drop");
        dropBtn.type = "button";
        dropBtn.setAttribute("aria-label", "Drop concentration on " + name);
        dropBtn.addEventListener("click", () => {
          let _onEndNote = "";
          update("Ended concentration on " + name, (next, prof) => {
            const res = endConcentration(next, name, { reason: "end", profile: prof || profile });
            const sums = (res?.onEndResults || []).map(r => r.summary).filter(Boolean);
            if (sums.length) _onEndNote = sums.join(" · ");
          });
          if (_onEndNote && typeof notice !== "undefined") {
            notice = "Ended concentration on " + name + " — " + _onEndNote;
            if (typeof _syncFeedbackToast === "function") _syncFeedbackToast(notice);
          }
        });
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
      const teLoaded = typeof resolveStandUpCostFeet === "function" && typeof canSpendActorMovement === "function" && typeof spendStandUpMovementPure === "function" && typeof resolveActorTurnEconomy === "function";
      const inInit = Boolean(session.playerCombat?.active);
      if (inInit && !teLoaded && typeof ensureTurnEconomyLoaded === "function") {
        ensureTurnEconomyLoaded().then(() => {
          if (typeof render === "function") render();
        }).catch(() => {});
      }
      const spd = speedBreakdown(profile, session, conditions);
      const costFt = teLoaded
        ? resolveStandUpCostFeet(profile, session, conditions)
        : (spd.live > 0
          ? (spd.standFromProneFeet > 0 ? Math.min(Math.floor(spd.live / 2), spd.standFromProneFeet) : Math.floor(spd.live / 2))
          : 0);
      const label = costFt > 0 ? ("Stand up (" + costFt + " ft)") : "Stand up";
      const bar = effectActionBar(row);
      const stand = appendText(bar, "button", label);
      stand.type = "button";

      let gate = { ok: costFt > 0 && spd.live > 0, costFeet: costFt, remainingFeet: spd.live, reason: costFt > 0 && spd.live > 0 ? null : "immobilized" };
      if (inInit && teLoaded) {
        const econ = resolveActorTurnEconomy(profile, session, session.playerCombat.turnEconomy || null, {
          turnStamp: "pc:" + (Number(session.playerCombat.turnSeq) || 1)
        });
        gate = canSpendActorMovement(econ, costFt);
      }

      stand.disabled = !gate.ok;
      if (!gate.ok) {
        const disabledReasonText = (gate.reason === "immobilized" || costFt <= 0 || spd.live <= 0)
          ? "Speed 0"
          : (gate.reason === "insufficient-movement" ? ("Insufficient movement (" + gate.remainingFeet + " ft left)") : "");
        stand.setAttribute("aria-label", label + " \u2014 " + (disabledReasonText || "Unavailable"));
        if (disabledReasonText) {
          appendText(bar, "span", disabledReasonText).className = "muted";
        }
      } else {
        stand.setAttribute("aria-label", inInit ? ("Stand up, spend " + costFt + " ft of movement") : ("Stand up (" + costFt + " ft)"));
      }

      const executeStandUp = () => {
        const standMsg = inInit
          ? ("Stood up (\u2212" + costFt + " ft)")
          : ("Stood up (" + costFt + " ft)");
        update(standMsg, next => {
          spendStandUpMovementPure(profile, next, {
            mutateInPlace: true,
            conditions: conditionState(next, profile),
            turnStamp: next.playerCombat?.active ? ("pc:" + (Number(next.playerCombat.turnSeq) || 1)) : undefined
          });
        });
      };

      stand.addEventListener("click", () => {
        if (typeof spendStandUpMovementPure === "function") {
          executeStandUp();
        } else if (typeof ensureTurnEconomyLoaded === "function") {
          ensureTurnEconomyLoaded().then(() => executeStandUp()).catch(() => {});
        }
      });
    }
    if (!suppressed && def?.tempHPAction?.mode === "entryValue") {
      const avMod = Math.max(1, first.value || 1);
      const srcLabel = def.tempHPAction.sourceName || name;
      const avBtn = appendText(effectActionBar(row), "button", "Gain temporary HP (+" + avMod + ")");
      avBtn.type = "button";
      avBtn.addEventListener("click", () => update(srcLabel + " · +" + avMod + " temporary HP", next => {
        setSessionTempHp(next, avMod, { name: srcLabel, effectName: name });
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
          ) && evaluateEffectWhen(ef.when, profile, session, { choice: first.choice || "", choices: Array.isArray(first.choices) ? first.choices : [] })
        )
      : null;
    if (matchedTempHpMod?.tempHPGrantKind === "forceModMin1") {
      const hasOwnerForceMod = first.fromOwnerCast === true && Number.isFinite(Number(first.ownerForceModMin1));
      const fAb = castingStats(profile, session).forceAbility || "Wisdom";
      const mod = hasOwnerForceMod
        ? Math.max(1, Math.trunc(Number(first.ownerForceModMin1)))
        : Math.max(1, modifier(effectiveScores(profile, session)[fAb]));
      const hBtn = appendText(effectActionBar(row), "button", "Gain temporary HP (+" + mod + ")");
      hBtn.type = "button";
      hBtn.addEventListener("click", () => update(name + " · +" + mod + " temporary HP", next => {
        setSessionTempHp(next, mod, { name, effectName: name, durationBound: Boolean(matchedTempHpMod.tempHPDurationBound), ...(typeof matchedTempHpMod.endsWhenTempHpDepleted === "boolean" ? { endsWhenTempHpDepleted: matchedTempHpMod.endsWhenTempHpDepleted } : {}), profile, suppressSessionNotice: true });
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
            setSessionTempHp(next, tempGain, { name, effectName: name, durationBound: Boolean(matchedTempHpMod.tempHPDurationBound), ...(typeof matchedTempHpMod.endsWhenTempHpDepleted === "boolean" ? { endsWhenTempHpDepleted: matchedTempHpMod.endsWhenTempHpDepleted } : {}), profile, suppressSessionNotice: true });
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
            setSessionTempHp(next, gained, { name, effectName: name, durationBound: Boolean(matchedTempHpMod.tempHPDurationBound), ...(typeof matchedTempHpMod.endsWhenTempHpDepleted === "boolean" ? { endsWhenTempHpDepleted: matchedTempHpMod.endsWhenTempHpDepleted } : {}), profile, suppressSessionNotice: true });
          });
        });
        dialog.showModal();
        dieField.input.focus();
      });
    }
    if (!suppressed && !def?.tempHPAction && !matchedTempHpMod) {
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
              setSessionTempHp(next, flatAmt, thpOpts);
            }));
          }
        } else {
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
      if (b.pool === "focus") {
        const fs = focusStats(profile, session);
        const unred = fs.baseFocusMax > 0 ? Math.max(1, fs.baseFocusMax + (fs.manualFocusMax || 0)) : 0;
        baseCurTxt = " (" + unred + " → " + fs.focusMax + ")";
      } else if (b.pool === "force") {
        const cs = castingStats(profile, session);
        const unred = cs.baseForceMax > 0 ? Math.max(1, cs.baseForceMax + (cs.manualForceMax || 0)) : 0;
        baseCurTxt = " (" + unred + " → " + cs.forceMax + ")";
      } else if (b.pool === "tech") {
        const cs = castingStats(profile, session);
        const unred = cs.baseTechMax > 0 ? Math.max(1, cs.baseTechMax + (cs.manualTechMax || 0)) : 0;
        baseCurTxt = " (" + unred + " → " + cs.techMax + ")";
      } else if (b.pool === "hitDice") {
        const hs = hitDiceState(profile, session);
        const unred = Math.max(0, (Number(hs.totalMax) || 0) - (Number(hs.companionHitDicePenalty) || 0));
        baseCurTxt = " (" + unred + " → " + hs.availableHitDiceMax + ")";
      }
      const row = makeEntry(root, "maxReduction:" + bKey, "Max " + poolLabel + " Reduced (−" + b.total + ")", restLabel, "is-warning");
      const srcTxt = b.sources.length ? (" from " + b.sources.join(", ")) : "";
      appendText(row, "p", poolLabel + " maximum reduced by " + b.total + baseCurTxt + srcTxt + ". Restores on " + restLower + ".");
      const actBar = effectActionBar(row);
      if (b.sources.length) {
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
  if (!targetNorm || !profile) return null;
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
  if (!profile) return [];
  const effs = collectCharacterEffects(profile, session || {});
  const seen = new Set();
  const out = [];
  const interp = text => (interpolateRuleTokens(text || "", profile, session || {}));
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
  const pairedMastery = (chosenOpt)
    ? (fightingStyleRule(chosenOpt, { allowBare: true })?.correspondingMastery || "")
    : "";
  const permanentMasteries = new Set((session?.fightingMasteries || []).map(m =>
    normalizeName((fightingMasteryRule(m, { allowBare: true })?.name || m))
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
  const capturedSurfaceCtx = opts.surfaceCtx || (typeof capturePlaySurfaceContext === "function" ? capturePlaySurfaceContext() : null);
  const runInSurface = fn => (capturedSurfaceCtx && typeof withPlaySurfaceContext === "function")
    ? withPlaySurfaceContext(capturedSurfaceCtx, fn)
    : fn();
  const rawOnConfirm = typeof opts.onConfirm === "function" ? opts.onConfirm : () => {};
  const onConfirm = (...args) => runInSurface(() => rawOnConfirm(...args));
  if (ag?.weaponSelectSpec) {
    const go = () => runInSurface(() => typeof openAnimatedWeaponActivationDialog === "function"
      ? openAnimatedWeaponActivationDialog(ag, profile, session, { trigger: opts.trigger || null, onConfirm: w => onConfirm("", null, w) })
      : onConfirm("", null, null));
    if (typeof openAnimatedWeaponActivationDialog === "function") return go();
    ensureAnimatedWeaponPickerLoaded().then(go, () => onConfirm("", null, null));
    return true;
  }
  const res = resolveToggleEffectChoiceFallback(ag, profile, session);
  if (res.needsPrompt && res.available.length && typeof openMultiChoiceDialog === "function") {
    runInSurface(() => openMultiChoiceDialog({
      title: res.title,
      label: res.label,
      contextNote: res.contextNote,
      count: 1,
      options: res.available,
      initial: [],
      getPreview: name => (fightingMasteryRule(name)?.description || ""),
      trigger: opts.trigger || null,
      onConfirm: picks => { if (picks && picks[0]) onConfirm(picks[0], res); }
    }));
    return true;
  }
  onConfirm("", res);
  return false;
}

function _mergeAgSource(s, ag) { return s ? { ...s, ...(ag?.traitName && !s.traitName ? { traitName: ag.traitName } : {}), ...(ag?.featureName && !s.featureName ? { featureName: ag.featureName } : {}) } : null; }
function _resolveDeterministicToggleTempHp(ag, te, interp) {
  const parseStatic = raw => {
    if (raw === undefined || raw === null || raw === "") return 0;
    if (typeof raw === "number") return Number.isFinite(raw) && raw > 0 ? Math.trunc(raw) : 0;
    const s = String(typeof interp === "function" ? interp(String(raw)) : raw).trim().replace(/^\+/, "");
    if (!s || /\d+d\d+/i.test(s) || /\{[^}]+\}/.test(s)) return 0;
    if (!/^-?\d+(?:\.\d+)?$/.test(s)) return 0;
    const n = Number(s);
    return Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0;
  };
  let tHp = parseStatic(te?.tempHP);
  if (tHp > 0) return tHp;
  tHp = parseStatic(te?.tempHPFormula);
  if (tHp > 0) return tHp;
  const dmg = ag?.damage;
  if (dmg && dmg.kind === "tempHP" && !Number(dmg.diceCount)) {
    tHp = parseStatic(dmg.flat);
    if (tHp > 0) return tHp;
    tHp = parseStatic(dmg.formula);
    if (tHp > 0) return tHp;
  }
  return 0;
}

function applyToggleEffectGrant(session, ag, opts = {}) {
  if (!session || !ag?.toggleEffect?.name) return null;
  const te = ag.toggleEffect;
  const effName = te.name;
  const tNames = [effName, ...(Array.isArray(te.aliases) ? te.aliases : [])].map(normalizeName);
  const profile = Object.prototype.hasOwnProperty.call(opts, "profile") ? opts.profile : (typeof app !== "undefined" ? app?.character?.profile : null);
  const interp = text => (interpolateRuleTokens(text || "", profile, session));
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
      if (rem && rem.name) {
        clearDurationBoundTempHpIfMatching(session, rem.name);
      }
      if (rem) {
        applyEffectOnEndTriggers(profile || null, session, rem, { reason: "replaced" });
      }
    }
  }
  const tHp = _resolveDeterministicToggleTempHp(ag, te, interp);
  if (Number.isFinite(tHp) && tHp > 0) {
    const srcLbl = effName || opts.fallbackTitle || ag.name || "";
    const isDurBound = Boolean(
      te.tempHPDurationBound ||
      ag.damage?.tempHPDurationBound || isEffectTempHpDurationBound(effName || srcLbl)
    );
    const isDeplBound = Boolean(
      te.endsWhenTempHpDepleted ||
      ag.damage?.endsWhenTempHpDepleted || isEffectEndsWhenTempHpDepleted(effName || srcLbl)
    );
          setSessionTempHp(session, tHp, { name: srcLbl, effectName: effName || srcLbl, durationBound: isDurBound, endsWhenTempHpDepleted: isDeplBound, profile });
  }
  if (te.concentration) {
    const isSame = normalizeName(session.concentration) === normalizeName(effName);
    endConcentration(session, "", { reason: isSame ? "replaced" : "concentrationBreak", profile, ...(opts.skipGmNotify ? { skipGmNotify: true } : {}) });
    session.concentration = effName;
  }
  const teScope = opts.targetScope || (ag.targetScope === "selfAndAllies" ? "selfAndAllies" : (te.targetScope === "selfAndAllies" ? "selfAndAllies" : ""));
  const rawTeAura = opts.auraRadius || te.auraRadius || ag.auraRadius || "";
  const teAura = rawTeAura ? interp(rawTeAura) : "";
  const src = _mergeAgSource(opts.meta?.source || ag.source, ag);
  let resolvedLevel = opts.level;
  if (resolvedLevel === undefined && te.valueFormula) {
    const rawVal = interp("{" + String(te.valueFormula).replace(/^\{|\}$/g, "") + "}");
    const parsedVal = Number(String(rawVal).replace(/\u2212/g, "-"));
    if (Number.isFinite(parsedVal)) resolvedLevel = Math.max(1, parsedVal);
  }
  if (resolvedLevel === undefined && Number.isFinite(Number(te.defaultValue)) && Number(te.defaultValue) > 0) {
    resolvedLevel = Number(te.defaultValue);
  }
  const teDeplBound = Boolean(te.endsWhenTempHpDepleted || ag.damage?.endsWhenTempHpDepleted);
  const entry = conditionEntry(effName, resolvedLevel || 1, Boolean(opts.appliesContext), {
    id: newID(),
    note: noteText,
    ...(pickedChoice ? { choice: pickedChoice } : {}),
    ...(Number(te.maxValue) > 1 ? { maxValue: Number(te.maxValue) } : {}),
    ...(te.exclusiveGroup ? { exclusiveGroup: te.exclusiveGroup } : {}),
    ...(te.concentration ? { fromConcentration: true } : {}),
    ...(teDeplBound ? { endsWhenTempHpDepleted: true } : {}),
    ...(teScope ? { targetScope: teScope } : {}),
    ...(teAura ? { auraRadius: teAura } : {}),
    ...(te.durationSpec ? { durationSpec: te.durationSpec } : (ag.durationSpec ? { durationSpec: ag.durationSpec } : {})),
    ...(Array.isArray(ag.turnTriggers) && ag.turnTriggers.length ? { turnTriggers: ag.turnTriggers } : {}),
    ...(te.onEnd && typeof te.onEnd === "object" ? { onEnd: te.onEnd } : (ag.onEnd && typeof ag.onEnd === "object" ? { onEnd: ag.onEnd } : {})),
    ...(opts.animatedWeapons?.length ? { animatedWeapons: normalizeAnimatedWeaponList(opts.animatedWeapons) } : {}),
    persistent: false,
    ...(opts.meta && typeof opts.meta === "object" ? opts.meta : {}),
    ...(src ? { source: src } : {})
  });
  if (opts.saveAsDefaultSet && typeof saveAnimatedWeaponDefaultSet === "function") saveAnimatedWeaponDefaultSet(session, ag, opts.animatedWeapons);
  session.effects.push(entry);
  syncShieldItemStateFromEffect(session, effName, true);
  return entry;
}

let _conditionEditorActorCtx = null;
let _conditionEditorDefaultTitle = "";
let _conditionPickerCtrl = null;
let _conditionPickerItemsByKey = new Map();
let selectedEffectDieSize = "";
let selectedEffectChosenDomain = "";

function _formatConditionItemPreview(item, { includeLiveValue = false } = {}) {
  if (!item) return "";
  if (item.name === "Custom") return "Track a custom reminder or table ruling.";
  const n = item.name, pRule = item.kind !== "maneuver" ? powerRule(n) : null, raw = item.preview || "";
  const vi = getElementById("conditionValue"), fd = item.kind !== "power" ? conditionFields[n] : null;
  const isDieSize = Boolean(fd && typeof fd === "object" && !Array.isArray(fd) && fd.kind === "dieSize");
  const live = Boolean(includeLiveValue && fd && ((isDieSize && selectedEffectDieSize) || (vi && !vi.disabled)));
  const entryPreview = live
    ? (isDieSize
      ? { name: n, dieSize: selectedEffectDieSize, value: Number(String(selectedEffectDieSize).replace(/^d/i, "")) || 4 }
      : { name: n, value: clamp(Number(vi.value) || 1, 1, Number(vi.max) || 999) })
    : null;
  const opts = (pRule || entryPreview) ? { ...(pRule ? { power: pRule, alignment: pRule.alignment || "" } : {}), ...(entryPreview ? { entry: entryPreview } : {}) } : null;
  const previewProf = _conditionEditorActorCtx?.profile || app.character?.profile;
  const previewSess = _conditionEditorActorCtx?.session || app.character?.session;
  return (raw) ? interpolateRuleTokens(raw, previewProf, previewSess, opts) : raw;
}

function _findConditionPickerKey(name, sourceKind = "") {
  if (!name) return "";
  if (name === "Custom") return "custom";
  const nl = String(name).trim().toLowerCase(), kn = String(sourceKind || "").trim().toLowerCase();
  if (kn) {
    for (const [k, it] of _conditionPickerItemsByKey.entries()) {
      if (it.name.toLowerCase() === nl && String(it.kind || "").toLowerCase() === kn) return k;
    }
  }
  for (const [k, it] of _conditionPickerItemsByKey.entries()) {
    if (it.name.toLowerCase() === nl) return k;
  }
  return "";
}

function renderEffectPickerChoices(opts = {}) {
  const choices = getElementById("conditionChoices");
  if (!choices) return;
  const preserve = Boolean(opts?.preserveQuery);
  const prevQ = preserve ? (getElementById("effectSearch")?.value || "") : "";
  const prevCatLabel = preserve
    ? (getElementById("effectGroupChips")?.querySelector('.pickerChip[aria-pressed="true"]')?.textContent?.trim() || "")
    : "";
  if (!preserve) {
    selectedEffectName = "";
    selectedEffectKind = "";
  }
  choices.replaceChildren();
  const prof = _conditionEditorActorCtx?.profile || app.character?.profile;
  const sess = _conditionEditorActorCtx?.session || app.character?.session;
  const dyn = _characterToggleEffectEntries(prof, sess);
  const catalog = (dyn.length ? effectCatalog.concat(dyn) : effectCatalog).slice().sort((a, b) => a.name.localeCompare(b.name));
  const customItem = { id: "custom", name: "Custom", displayName: "Custom effect", group: "custom", kind: "custom", preview: "Track a custom reminder or table ruling.", rules: "Track a custom reminder or table ruling." };
  _conditionPickerItemsByKey = new Map();
  const keys = [];
  for (const it of catalog) {
    const k = it.id || ((it.kind || "effect") + ":" + it.name);
    if (_conditionPickerItemsByKey.has(k)) continue;
    _conditionPickerItemsByKey.set(k, it);
    keys.push(k);
  }
  _conditionPickerItemsByKey.set("custom", customItem);
  keys.push("custom");
  const catOrder = Object.values(effectGroupLabels);
  const initialKey = preserve ? _findConditionPickerKey(selectedEffectName, selectedEffectKind) : "";
  _conditionPickerCtrl = createSearchablePicker({
    options: keys,
    value: initialKey,
    placeholder: "Search conditions & effects",
    searchId: "effectSearch",
    chipsId: "effectGroupChips",
    chipsAriaLabel: "Effect category",
    previewId: "conditionPreview",
    categoriesOrder: catOrder,
    defaultCategory: prevCatLabel || effectGroupLabels[selectedEffectGroup] || catOrder[0] || "Conditions",
    includeAllCategory: false,
    searchAcrossCategories: true,
    alwaysIncludeOptions: ["custom"],
    profile: prof,
    session: sess,
    getCategory: k => effectGroupLabels[_conditionPickerItemsByKey.get(k)?.group] || "",
    getLabel: k => {
      const it = _conditionPickerItemsByKey.get(k);
      if (!it) return k;
      return (it.displayName) ? interpolateRuleTokens(it.displayName, prof, sess) : (it.displayName || it.name);
    },
    getSummary: k => _formatConditionItemPreview(_conditionPickerItemsByKey.get(k), { includeLiveValue: false }),
    getPreview: k => {
      const it = _conditionPickerItemsByKey.get(k);
      if (!it) return "";
      const sel = Boolean(selectedEffectName && it.name === selectedEffectName && (!selectedEffectKind || !it.kind || it.kind === selectedEffectKind));
      return _formatConditionItemPreview(it, { includeLiveValue: sel });
    },
    getSearchText: k => {
      const it = _conditionPickerItemsByKey.get(k);
      if (!it) return "";
      if (it._searchText === undefined) it._searchText = (it.name + " " + (it.preview || "") + " " + (it.displayName || "")).toLowerCase();
      return it._searchText;
    },
    decorateOption: (k, { inspectBtn, selectBtn }) => {
      const it = _conditionPickerItemsByKey.get(k);
      if (!it) return;
      selectBtn.value = it.name;
      if (it.kind && it.kind !== "custom") selectBtn.dataset.effectKind = it.kind;
      const ik = resolveConditionIconKey(it.name);
      if (ik) {
        prependUiIcon(inspectBtn.querySelector(".rowTriggerTitle") || inspectBtn, ik, { className: "swUiIcon--inline" });
        inspectBtn.classList.add("has-ui-icon");
      }
    },
    onSelect: k => {
      const it = _conditionPickerItemsByKey.get(k);
      if (!it) return;
      selectEffectChoice(it.name, it.kind === "custom" ? "" : (it.kind || ""), { fromPicker: true });
      if (it.name === "Custom") getElementById("customName")?.focus();
    }
  });
  choices.append(_conditionPickerCtrl.element);
  if (!preserve) {
    selectEffectChoice("");
  } else {
    if (prevQ && _conditionPickerCtrl.search) {
      _conditionPickerCtrl.search.value = prevQ;
      _conditionPickerCtrl.search.dispatchEvent(new Event("input", { bubbles: true }));
    }
    if (initialKey && _conditionPickerCtrl.refreshPreview) _conditionPickerCtrl.refreshPreview(initialKey);
  }
}

function selectEffectChoice(name, sourceKind = "", opts = {}) {
  selectedEffectName = name;
  selectedEffectKind = sourceKind || "";
  if (!opts.fromPicker && _conditionPickerCtrl && typeof _conditionPickerCtrl.setValue === "function") {
    const key = _findConditionPickerKey(name, sourceKind);
    _conditionPickerCtrl.setValue(key ? [key] : []);
  }
  const custom = name === "Custom";
  const def = resolveEffectCatalogDef(name, sourceKind);
  const isManeuver = (sourceKind === "maneuver") || (def?.kind === "maneuver");
  const fieldDef = (def?.kind !== "power") ? conditionFields[name] : null;
  const ctxLabel = contextualConditions[name];
  const valueInput = getElementById("conditionValue");
  const ctxInput = getElementById("conditionContext");

  getElementById("customNameField").hidden = !custom;
  getElementById("customName").required = custom;
  const fieldLabel = Array.isArray(fieldDef) ? (fieldDef[0] || "") : String(fieldDef?.label || "");
  const isDieSizeField = Boolean(fieldDef && typeof fieldDef === "object" && !Array.isArray(fieldDef) && fieldDef.kind === "dieSize");
  const fieldMax = Array.isArray(fieldDef) ? (fieldDef[1] || 1) : (isDieSizeField ? 12 : (Number(fieldDef?.max) || 1));
  const fieldDefaultVal = isDieSizeField
    ? (Number(String(fieldDef.defaultDie || "d4").replace(/^d/i, "")) || 4)
    : 1;
  selectedEffectDieSize = isDieSizeField
    ? normalizeConsumableDieSize(fieldDef.defaultDie || fieldDef.options?.[0] || "d4", "d4")
    : "";
  selectedEffectChosenDomain = "";
  const showNumericValue = Boolean(fieldDef && !isDieSizeField);
  getElementById("conditionValueField").hidden = !showNumericValue;
  getElementById("conditionValueLabel").textContent = showNumericValue ? fieldLabel : "";
  valueInput.disabled = !showNumericValue;
  valueInput.max = fieldMax;
  const activeChoiceProf = _conditionEditorActorCtx?.profile || app.character?.profile;
  const activeChoiceSess = _conditionEditorActorCtx?.session || app.character?.session;
  valueInput.value = name === "Exhaustion"
    ? Math.max(1, activeChoiceSess?.exhaustion || 1)
    : ((name === "Precise Movements" || name === "Charge") ? 5 : (name === "Force-Empowered Self: Slow Time" ? 10 : fieldDefaultVal));

  getElementById("conditionContextField").hidden = !ctxLabel;
  getElementById("conditionContextLabel").textContent = ctxLabel || "";
  ctxInput.checked = name === "Frightened";

  const pRule = (!custom && !isManeuver) ? powerRule(name) : null;
  const crbSpec = (!custom && !isManeuver) ? resolveConsumableRollBonusSpec(name) : null;
  updateConditionPreview();

  selectedEffectChoiceVal = "";
  selectedEffectChoicesMulti = new Set();
  const choiceField = getElementById("conditionChoiceField");
  const choicePills = getElementById("conditionChoicePills");
  const prevDomainWrap = getElementById("conditionDomainField");
  if (prevDomainWrap) prevDomainWrap.remove();
  const effChoiceKind = pRule?.effects?.choiceKind || (!custom ? def?.choiceKind : null);
  const choiceCfg = (effChoiceKind)
    ? powerChoiceConfig(effChoiceKind, activeChoiceProf, activeChoiceSess) : null;
  if (choiceField && choicePills) {
    choicePills.replaceChildren();
    const dieOpts = isDieSizeField && Array.isArray(fieldDef.options) ? fieldDef.options : [];
    const showChoiceField = Boolean(choiceCfg || dieOpts.length || crbSpec?.domainChosenOnGrant);
    choiceField.hidden = !showChoiceField;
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
    } else if (dieOpts.length) {
      getElementById("conditionChoiceLabel").textContent = fieldLabel || "Die size";
      for (const rawDie of dieOpts) {
        const normDie = normalizeConsumableDieSize(rawDie, "d4");
        const pill = appendText(choicePills, "button", normDie);
        pill.type = "button";
        pill.className = "swPropChip";
        pill.dataset.effectDieSize = normDie;
        pill.setAttribute("aria-pressed", String(normDie === selectedEffectDieSize));
        pill.addEventListener("click", () => {
          selectedEffectDieSize = normDie;
          for (const b of choicePills.querySelectorAll("button")) {
            b.setAttribute("aria-pressed", String(b.dataset.effectDieSize === normDie));
          }
          updateConditionPreview();
        });
      }
    } else {
      getElementById("conditionChoiceLabel").textContent = "";
    }
    if (crbSpec?.domainChosenOnGrant) {
      const domainWrap = document.createElement("div");
      domainWrap.id = "conditionDomainField";
      domainWrap.style.marginTop = "8px";
      const domainLabel = appendText(domainWrap, "span", "Roll type (optional)");
      domainLabel.className = "muted";
      const domainPills = document.createElement("div");
      domainPills.id = "conditionDomainPills";
      domainPills.className = "row wrap";
      domainPills.style.marginTop = "6px";
      domainPills.setAttribute("role", "group");
      domainPills.setAttribute("aria-label", "Roll type");
      const domainChoices = [
        { label: "Any roll", value: "" },
        { label: "Attack", value: "attack" },
        { label: "Ability check", value: "check" },
        { label: "Saving throw", value: "save" }
      ];
      for (const dc of domainChoices) {
        const pill = appendText(domainPills, "button", dc.label);
        pill.type = "button";
        pill.className = "swPropChip";
        pill.dataset.effectChosenDomain = dc.value;
        pill.setAttribute("aria-pressed", String(dc.value === selectedEffectChosenDomain));
        pill.addEventListener("click", () => {
          selectedEffectChosenDomain = dc.value;
          for (const b of domainPills.querySelectorAll("button")) {
            b.setAttribute("aria-pressed", String(b.dataset.effectChosenDomain === dc.value));
          }
        });
      }
      domainWrap.append(domainPills);
      choiceField.append(domainWrap);
    }
  }

  getElementById("applyCondition").disabled = !name || (custom && !getElementById("customName").value.trim()) || Boolean(choiceCfg);
}

function updateConditionPreview() {
  const key = _findConditionPickerKey(selectedEffectName, selectedEffectKind);
  if (_conditionPickerCtrl?.refreshPreview) _conditionPickerCtrl.refreshPreview(key);
}

function openConditionEditorForActor(opts = {}) {
  const dialog = getElementById("conditionEditor");
  const form = getElementById("conditionForm");
  const titleEl = getElementById("pickerTitle");
  if (!dialog || dialog.open) return;
  if (typeof bindDialogPlaySurfaceContext === "function") {
    bindDialogPlaySurfaceContext(dialog, opts?.surfaceCtx || null);
  }
  const resolvedActor = typeof opts?.getActor === "function" ? opts.getActor() : null;
  _conditionEditorActorCtx = opts && typeof opts === "object" ? { ...opts, profile: opts.profile || resolvedActor?.profile || null, session: opts.session || resolvedActor?.session || null } : null;
  if (titleEl) {
    if (!_conditionEditorDefaultTitle) _conditionEditorDefaultTitle = titleEl.textContent || "Add active effect";
    titleEl.textContent = (_conditionEditorActorCtx?.title && String(_conditionEditorActorCtx.title).trim())
      ? String(_conditionEditorActorCtx.title).trim()
      : _conditionEditorDefaultTitle;
  }
  if (form) form.reset();
  renderEffectPickerChoices();
  dialog.showModal();
  if (typeof SW5E_POWERS === "undefined" && typeof ensureLazyCatalogs === "function") {
    ensureLazyCatalogs(["powers"]).then(() => { if (dialog.open) renderEffectPickerChoices({ preserveQuery: true }); }).catch(() => {});
  }
  getElementById("effectSearch")?.focus();
}

function openConditionEditorDefault(trigger = null) {
  const dialog = getElementById("conditionEditor");
  if (!dialog) return;
  if (typeof bindDialogPlaySurfaceContext === "function") bindDialogPlaySurfaceContext(dialog);
  _conditionEditorActorCtx = trigger ? { trigger } : null;
  const titleEl = getElementById("pickerTitle");
  if (titleEl && _conditionEditorDefaultTitle) titleEl.textContent = _conditionEditorDefaultTitle;
  getElementById("conditionForm")?.reset();
  renderEffectPickerChoices();
  dialog.showModal();
  if (typeof SW5E_POWERS === "undefined" && typeof ensureLazyCatalogs === "function") {
    ensureLazyCatalogs(["powers"]).then(() => { if (dialog.open) renderEffectPickerChoices({ preserveQuery: true }); }).catch(() => {});
  }
  getElementById("effectSearch")?.focus();
}

function wireEffects() {
  const dialog = getElementById("conditionEditor");
  if (!dialog || dialog.dataset.effectsWired === "1") return;
  dialog.dataset.effectsWired = "1";
  const customInput = getElementById("customName");

  selectedEffectGroup = Object.keys(effectGroupLabels)[0] || "conditions";
  customInput.addEventListener("input", () => {
    if (selectedEffectName === "Custom") {
      getElementById("applyCondition").disabled = !customInput.value.trim();
    }
  });
  getElementById("conditionValue")?.addEventListener("input", updateConditionPreview);

  const openEffectsBtn = getElementById("openEffects");
  if (openEffectsBtn && openEffectsBtn.dataset.effectsShellWired !== "1") {
    openEffectsBtn.addEventListener("click", ev => openConditionEditorDefault(ev.currentTarget));
  }
  wireDialogDismissal(dialog, getElementById("closeEffects"));
  getElementById("cancelEffects")?.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    const closedCtx = _conditionEditorActorCtx;
    const trig = closedCtx?.trigger || getElementById("openEffects");
    _conditionEditorActorCtx = null;
    selectedEffectDieSize = "";
    selectedEffectChosenDomain = "";
    const titleEl = getElementById("pickerTitle");
    if (titleEl && _conditionEditorDefaultTitle) titleEl.textContent = _conditionEditorDefaultTitle;
    if (typeof closedCtx?.onClose === "function") closedCtx.onClose();
    restoreDialogFocus(trig);
  });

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
    const submitDieSize = selectedEffectDieSize;
    const submitChosenDomain = selectedEffectChosenDomain;
    const actorCtx = _conditionEditorActorCtx;
    const applyUpdate = typeof actorCtx?.mutate === "function" ? actorCtx.mutate : update;
    const triggerEl = actorCtx?.trigger || getElementById("openEffects");
    dialog.close();
    const _psActor = typeof resolvePlaySurfaceActor === "function" ? resolvePlaySurfaceActor() : null;
    const curProf = actorCtx?.profile || _psActor?.profile || app.character?.profile || null;
    const curSess = actorCtx?.session || _psActor?.session || app.character?.session || null;
    const matchedToggleAg = (!custom && name !== "Exhaustion" && curProf) ? findToggleEffectActionGrant(curProf, curSess, name) : null;
    const useDynamicToggle = Boolean(matchedToggleAg && (matchedToggleAg.toggleEffect?.choiceFallback || matchedToggleAg.weaponSelectSpec || !effectCatalogByName.has(name.toLowerCase())));
    if (useDynamicToggle) {
      const applyMatched = (pickedChoice = "", res = null, weaponRes = null) => {
        const effName = matchedToggleAg.toggleEffect.name || name;
        applyUpdate("Applied " + effName, session => {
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
      promptToggleEffectChoiceFallback(matchedToggleAg, curProf, curSess, { trigger: triggerEl, onConfirm: applyMatched });
      return;
    }
    const appliedDispDef = resolveEffectCatalogDef(name, selectedEffectKind);
    const appliedIsManeuver = (selectedEffectKind === "maneuver") || (appliedDispDef?.kind === "maneuver");
    const crbSpec = (!custom && !appliedIsManeuver && name !== "Exhaustion") ? resolveConsumableRollBonusSpec(name) : null;
    const appliedLabel = (appliedDispDef?.displayName) ? interpolateRuleTokens(appliedDispDef.displayName, curProf, curSess) : (appliedDispDef?.displayName || name);
    applyUpdate("Applied " + appliedLabel, session => {
      if (name === "Exhaustion") session.exhaustion = level;
      else {
        const p = appliedIsManeuver ? null : powerRule(name);
        const multiChoices = selectedEffectChoicesMulti.size ? [...selectedEffectChoicesMulti] : null;
        if (p?.effects?.charges || p?.effects?.choiceKind || p?.effects?.maxHPBase) {
          session.effects = session.effects.filter(e => normalizeName(e.name) !== normalizeName(name));
          const entry = buildPowerEffectEntry(p, p.level || 1, selectedEffectChoiceVal, multiChoices, false);
          if (note) entry.note = [entry.note, note].filter(Boolean).join(" · ");
          session.effects.push(entry);
        } else if (crbSpec) {
          const extraObj = { id: newID(), note, persistent };
          if (selectedEffectChoiceVal) extraObj.choice = selectedEffectChoiceVal;
          const srcObj = (selectedEffectKind === "power" || appliedDispDef?.kind === "power") ? { kind: "power", name } : undefined;
          applyConsumableRollBonusEffectPure(session, name, {
            name,
            dieSize: submitDieSize || undefined,
            chosenDomain: submitChosenDomain || undefined,
            value: level,
            context: appliesContext,
            source: srcObj,
            extra: extraObj
          });
        } else {
          const extraObj = {id: newID(), note, persistent};
          if (selectedEffectChoiceVal) extraObj.choice = selectedEffectChoiceVal;
          if (appliedIsManeuver) extraObj.source = { kind: "maneuver", name };
          else if (selectedEffectKind === "power" || appliedDispDef?.kind === "power") extraObj.source = { kind: "power", name };
          session.effects.push(conditionEntry(name, level, appliesContext, extraObj));
        }
        if (p?.effects?.maxHPBase) session.hp += p.effects.maxHPBase;
        if (p?.effects?.tempHPPerLevel && p.level > 0) {
          const g = p.effects.tempHPPerLevel * p.level;
          setSessionTempHp(session, g, { name: p.name, effectName: p.name, durationBound: typeof isEffectTempHpDurationBound === "function" ? isEffectTempHpDurationBound(p) : false, endsWhenTempHpDepleted: typeof isEffectEndsWhenTempHpDepleted === "function" ? isEffectEndsWhenTempHpDepleted(p) : false, profile: curProf, suppressSessionNotice: true });
        } else if (p?.effects?.tempHPBase) {
          const g = p.effects.tempHPBase;
          setSessionTempHp(session, g, { name: p.name, effectName: p.name, durationBound: typeof isEffectTempHpDurationBound === "function" ? isEffectTempHpDurationBound(p) : false, endsWhenTempHpDepleted: typeof isEffectEndsWhenTempHpDepleted === "function" ? isEffectEndsWhenTempHpDepleted(p) : false, profile: curProf, suppressSessionNotice: true });
        }
      }
      const appliedDef = typeof SW5E_CONDITION_DEFS_BY_NAME !== "undefined" ? SW5E_CONDITION_DEFS_BY_NAME.get(name.toLowerCase()) : null;
      const postCond = conditionState(session, curProf);
      const isIncapApplied = name === "Incapacitated" || Boolean(appliedDef?.implies?.includes("Incapacitated"));
      const isImmuneApplied = Boolean(postCond && [...(postCond.immunities || [])].some(im => String(im || "").toLowerCase() === name.toLowerCase()));
      if (isIncapApplied && !isImmuneApplied) {
        endConcentration(session, "", { reason: "concentrationBreak", profile: curProf });
      }
      if (name === "Unconscious" && !isImmuneApplied) {
        endRage(session, { profile: curProf, reason: "end" });
      }
    });
  });
  renderEffectPickerChoices();
}
