function _linkTextSources(rawText, profile, session) {
  const s = String(rawText || "").trim();
  if (!s || typeof document === "undefined" || typeof createRuleLink !== "function") return s;
  const sep = s.includes("; ") ? "; " : ", ";
  const parts = s.split(sep === "; " ? /\s*;\s*/ : /\s*,\s*/).filter(Boolean);
  if (!parts.length) return s;
  const wrap = document.createElement("span");
  let linkedAny = false;
  parts.forEach((part, idx) => {
    if (idx > 0) wrap.append(document.createTextNode(sep));
    const m = part.match(/^([^(:]+?)(\s*[(:].*)$/);
    const cand = m ? m[1].trim() : part;
    const tail = m ? m[2] : "";
    const el = createRuleLink(cand, cand, { profile, session });
    if (el.nodeType === 1) {
      linkedAny = true;
      wrap.append(el);
      if (tail) wrap.append(document.createTextNode(tail));
    } else {
      const pm = part.match(/^(.*?)\(([^()]+)\)(\.?)$/);
      const pEl = pm ? createRuleLink(pm[2].trim(), pm[2].trim(), { profile, session }) : null;
      if (pEl && pEl.nodeType === 1) {
        linkedAny = true;
        wrap.append(document.createTextNode(pm[1] + "("), pEl, document.createTextNode(")" + (pm[3] || "")));
      } else {
        wrap.append(document.createTextNode(part));
      }
    }
  });
  return linkedAny ? wrap : s;
}

function skillFactsList(name, ability, effAb, profile, session, rank, value, mode, extras) {
  const trainingName = rank === 2 ? "Expertise" : rank === 1 ? "Proficient" : "";
  const sourceStr = skillProvenance(profile, session, name, rank);
  const srcItems = typeof skillProvenanceSources === "function" ? skillProvenanceSources(profile, session, name, rank) : [];
  let sourceVal = sourceStr;
  if (srcItems.length && typeof renderSourceLinks === "function" && typeof document !== "undefined") {
    sourceVal = renderSourceLinks(srcItems, { separator: rank === 2 ? " + " : " or ", profile, session });
  } else if (!rank && extras.ledByForceBonus && characterTraits(profile, session).isSentinel) {
    sourceVal = (typeof createRuleLink === "function" && typeof document !== "undefined")
      ? createRuleLink("Led by the Force", { kind: "classFeature", name: "Led by the Force", className: "Sentinel" }, { profile, session })
      : "Led by the Force";
  } else if (profile?.isStatblock && profile.statblock?.skills && Number.isFinite(profile.statblock.skills[name])) {
    const sbName = profile.statblock.name || profile.name || "Statblock";
    sourceVal = (typeof createRuleLink === "function" && typeof document !== "undefined")
      ? createRuleLink(sbName, { kind: "statblock", name: sbName, statblockId: profile.statblock.id || "", section: "statblock" }, { profile, session })
      : sbName;
  }
  let totalFloorVal = "";
  if (extras.totalFloor) {
    const tfSrc = extras.totalFloorSource || "Indomitable Might";
    if (typeof document !== "undefined" && typeof createRuleLink === "function") {
      const wrap = document.createElement("span");
      wrap.append(document.createTextNode(extras.totalFloor + " ("), createRuleLink(tfSrc, tfSrc, { profile, session }), document.createTextNode(")"));
      totalFloorVal = wrap;
    } else {
      totalFloorVal = `${extras.totalFloor} (${tfSrc})`;
    }
  }
  let rollFloorVal = "";
  if (extras.rollFloor) {
    const rfSrc = extras.rollFloorSource || "";
    if (rfSrc && typeof document !== "undefined" && typeof createRuleLink === "function") {
      const wrap = document.createElement("span");
      wrap.append(document.createTextNode(extras.rollFloor + " ("), createRuleLink(rfSrc, rfSrc, { profile, session }), document.createTextNode(")"));
      rollFloorVal = wrap;
    } else {
      rollFloorVal = rfSrc ? `${extras.rollFloor} (${rfSrc})` : `${extras.rollFloor} (Ch. 7 Minimum Roll Threshold)`;
    }
  }
  const meta = typeof skillMetadata === "function" ? skillMetadata(name) : null;
  return [
    ["Governing ability", effAb === ability ? ability : ""],
    ["Ability override", effAb !== ability ? effAb + " (replaces " + ability + ")" : ""],
    ["Training", trainingName || (extras.ledByForceBonus ? "Half proficiency" : "Not proficient")],
    ["Source", sourceVal],
    ["Minimum d20 roll", rollFloorVal],
    ["Minimum check total", totalFloorVal],
    ["Advantage", _linkTextSources(mode.advantage, profile, session)],
    ["Disadvantage", _linkTextSources(mode.disadvantage, profile, session)],
    ["Condition", mode.automatic ? "Automatically fails" : _linkTextSources(mode.conditional, profile, session)],
    ["Sourcebook", meta?.source || ""]
  ];
}

function skillFormulaSpec(name, ability, effAb, profile, session, rank, value, extras) {
  const c = conditionState(session, profile);
  const abMod = effectiveModifier(profile, session, effAb, c);
  const manualMod = Number(session?.statModifiers?.["skill:" + name]) || 0;
  const skTw = typeof resolveImportTweakStatDelta === "function" ? resolveImportTweakStatDelta(profile, session, "skill:" + name) : { bonus: 0, override: null, hasActive: false };
  const terms = [];
  if (skTw.override !== null && skTw.override !== undefined) {
    terms.push({ label: "Imported override", value: signed(skTw.override), signed: true });
  } else {
    terms.push({ label: effAb.slice(0, 3).toUpperCase(), value: signed(abMod), signed: true });
    if (rank === 2) terms.push({ label: "Expertise (2×" + profile.proficiency + ")", value: signed(2 * profile.proficiency), signed: true });
    else if (rank === 1) terms.push({ label: "Prof", value: signed(profile.proficiency), signed: true });
    else if (extras.ledByForceBonus) terms.push({ label: "½ Prof", value: signed(extras.ledByForceBonus), signed: true });
    if (extras.effectBonus) terms.push({ label: "Effects", value: signed(extras.effectBonus), signed: true });
    if (Number.isFinite(extras?.sbSkillDelta) && extras.sbSkillDelta !== 0) terms.push({ label: "Statblock", value: signed(extras.sbSkillDelta), signed: true });
    if (skTw.bonus) terms.push({ label: "Imported tweak", value: signed(skTw.bonus), signed: true });
  }
  if (manualMod) terms.push({ label: "Manual", value: signed(manualMod), signed: true });
  return {
    rule: "1d20 + Ability Mod + Training + Bonuses",
    terms,
    total: signed(value)
  };
}

function skillInfo(trigger, name, ability, effAb, profile, session, rank, value, mode, extras) {
  showMathPopover(
    trigger,
    name,
    skillFactsList(name, ability, effAb, profile, session, rank, value, mode, extras),
    "",
    [],
    skillFormulaSpec(name, ability, effAb, profile, session, rank, value, extras)
  );
}

function _openSkillSourcebookSection(sourcebookId, trigger = null) {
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
}

function openSkillRuleModal({ name, ability, getFacts = null, getFormula = null, trigger = null }) {
  if (typeof showInfo !== "function") return false;
  const meta = typeof skillRuleEntry === "function"
    ? skillRuleEntry(name)
    : (typeof skillMetadata === "function" ? skillMetadata(name) : null);
  const statKey = "skill:" + name;
  showInfo(name, [], "", {
    push: false,
    trigger,
    navKey: "skill:" + normalizeName(name),
    ruleKind: "skill",
    ruleKey: name,
    sourcebook: meta?.source || "Player's Handbook",
    readOnly: true,
    afterRender: body => {
      const formulaWrap = appendText(body, "div", "");
      const factsWrap = appendText(body, "div", "");

      const rulesWrap = appendText(body, "section", "");
      rulesWrap.className = "skillRuleSection";
      const headingText = (meta?.source || "Player's Handbook") + " · " + (meta?.chapter || "Chapter 7: Using Ability Scores");
      appendText(rulesWrap, "h4", headingText).className = "skillRuleHeading";
      if (meta?.rules && typeof renderRules === "function") {
        renderRules(rulesWrap, meta.rules);
      } else if (meta?.summary) {
        appendText(rulesWrap, "p", meta.summary);
      }
      if (meta?.sourcebookId) {
        const srcAct = appendText(rulesWrap, "div", "");
        srcAct.className = "skillRuleSourceAction";
        const srcBtn = appendText(srcAct, "button", "Read full Chapter 7: " + (ability || meta.ability) + " rules");
        srcBtn.type = "button";
        srcBtn.className = "ruleLink";
        srcBtn.dataset.skillSourcebookId = meta.sourcebookId;
        srcBtn.addEventListener("click", ev => {
          _openSkillSourcebookSection(meta.sourcebookId, ev.currentTarget);
        });
      }

      const importTweaksWrap = appendText(body, "div", "");

      const _activeSkillSurf = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null;
      const _allowSkillMods = !_activeSkillSurf || Boolean(_activeSkillSurf.hostAdapter?.allowStatOverride);
      const modSection = appendText(body, "section", "");
      modSection.className = "skillModSection";
      if (!_allowSkillMods) modSection.hidden = true;
      let modCtrl = null;
      const syncSkillModal = () => {
        formulaWrap.replaceChildren();
        factsWrap.replaceChildren();
        if (typeof getFormula === "function" && typeof renderFormulaBanner === "function") {
          renderFormulaBanner(formulaWrap, getFormula());
        }
        if (typeof getFacts === "function" && typeof renderFactGrid === "function") {
          renderFactGrid(factsWrap, getFacts(), { compact: true });
        }
        if (_allowSkillMods && typeof renderStatImportTweaksSection === "function") {
          renderStatImportTweaksSection(importTweaksWrap, statKey, syncSkillModal);
        } else {
          importTweaksWrap.replaceChildren();
        }
        if (modCtrl) modCtrl.sync();
      };
      if (_allowSkillMods && typeof renderStatModifierControls === "function") {
        modCtrl = renderStatModifierControls(modSection, { title: name, statKey, step: 1, onAfterChange: syncSkillModal });
      }

      syncSkillModal();
    }
  });
  return true;
}

function renderSituationalStrip(container, items, profile, session) {
  if (!container) return;
  container.replaceChildren();
  const list = Array.isArray(items) ? items : [];
  container.hidden = !list.length;
  if (!list.length) return;
  appendText(container, "span", "Situational").className = "situationalLabel";
  for (const item of list) {
    const btn = appendText(container, "button", item.label);
    btn.type = "button";
    btn.className = "situationalPill" + (item.tone === "adv" ? " is-adv" : item.tone === "disadv" ? " is-disadv" : "");
    btn.setAttribute("aria-haspopup", "dialog");
    btn.addEventListener("click", ev => {
      const srcVal = (item.sources && item.sources.length && typeof renderSourceLinks === "function")
        ? renderSourceLinks(item.sources, { separator: ", ", profile, session })
        : (item.sources || []).map(s => s.name).join(", ");
      showMathPopover(ev.currentTarget, item.label, [
        ["Applies to", item.appliesTo || ""],
        ["Rule", item.detail || ""],
        ["Source", srcVal]
      ]);
    });
  }
}

function renderSkills(profile, session) {
  const root = getElementById("skillList");
  root.replaceChildren();
  const skillStrip = getElementById("skillSituationalStrip");
  if (skillStrip && typeof resolveBroadSkillModifiers === "function") {
    renderSituationalStrip(skillStrip, resolveBroadSkillModifiers(profile, session), profile, session);
  }
  const c = conditionState(session, profile);
  const training = effectiveTraining(profile, session);
  const armor = armorStats(profile, session);
  const effMods = activeEffectModifiers(profile, session);
  const query = getElementById("skillSearch").value.toLowerCase();
  const skillSortEl = getElementById("skillSort");
  const groupByAbility = (skillSortEl?.value ?? skillSortEl?.dataset?.sortValue) === "ability";
  const names = Object.keys(skills).filter(name => {
    const meta = typeof skillMetadata === "function" ? skillMetadata(name) : null;
    return (name + " " + skills[name] + " " + (meta?.summary || "")).toLowerCase().includes(query);
  }).sort();
  const buckets = groupByAbility ? abilities.map(ability => [ability, names.filter(name => skills[name] === ability)]) : [["", names]];

  for (const [group, entries] of buckets.filter(([, list]) => list.length)) {
    if (group) appendText(root, "h3", group);
    const grid = appendText(root, "div", "");
    grid.className = "skillGrid";
    for (const name of entries) {
      const ability = skills[name];
      const meta = typeof skillMetadata === "function" ? skillMetadata(name) : null;
      const rank = training[name] || 0;
      const skEff = typeof resolveSkillEffects === "function" ? resolveSkillEffects(profile, session, name, ability, c) : null;
      const effAb = (skEff && skEff.effectiveAbility !== ability) ? skEff.effectiveAbility : ability;
      const maneuverSkillBonus = effMods.skillBonuses?.[name] || 0;
      const effectBonus = maneuverSkillBonus + (skEff ? skEff.bonus : 0);
      const rollFloor = skEff?.rollFloor || 0;
      const rollFloorSource = skEff?.rollFloorSource || "";
      const totalFloor = skEff?.totalFloor || 0;
      const totalFloorSource = skEff?.totalFloorSource || "";
      const ledByForceBonus = (!rank && (characterTraits(profile, session).isSentinel || skEff?.halfProficiency)) ? Math.floor((profile.proficiency || 2) / 2) : 0;
      const manualMod = Number(session?.statModifiers?.["skill:" + name]) || 0;
      const skTw = typeof resolveImportTweakStatDelta === "function" ? resolveImportTweakStatDelta(profile, session, "skill:" + name) : { bonus: 0, override: null, hasActive: false };
      let sbSkillDelta = 0;
      if (profile?.isStatblock && profile.statblock?.skills && Number.isFinite(profile.statblock.skills[name])) {
        const baseCalc = modifier(profile.scores?.[effAb] ?? 10) + rank * (profile.proficiency || 2);
        sbSkillDelta = profile.statblock.skills[name] - baseCalc;
      }
      const baseSkillVal = effectiveModifier(profile, session, effAb, c) + rank * profile.proficiency + ledByForceBonus + effectBonus + sbSkillDelta;
      const value = (skTw.override !== null && skTw.override !== undefined) ? (skTw.override + manualMod) : (baseSkillVal + (skTw.bonus || 0) + manualMod);
      const isSkillAdjusted = Boolean(manualMod || skTw.hasActive);
      const mode = checkMode(profile, session, ability, name, armor);
      const {advantage, disadvantage, automatic, conditional} = mode;
      const row = appendText(grid, "div", "");
      row.className = "skillRowWrap";
      const button = appendText(row, "button", "");
      button.type = "button";
      button.dataset.skill = name;
      button.className = "skillCell" + (isSkillAdjusted ? " is-adjusted" : "");
      button.setAttribute("aria-haspopup", "dialog");
      const main = appendText(button, "span", "");
      main.className = "skillMain";
      const label = appendText(main, "span", name);
      label.className = "skillTitleLine";
      if (!group) appendText(label, "small", ability.slice(0, 3).toUpperCase()).className = "skillAbility";
      if (rank) {
        const mark = appendText(label, "small", rank === 2 ? "E" : "P");
        mark.className = "skillTraining" + (rank === 2 ? " is-exp" : "");
        mark.title = rank === 2 ? "Expertise" : "Proficient";
        mark.setAttribute("aria-hidden", "true");
      } else if (ledByForceBonus > 0) {
        const mark = appendText(label, "small", "½");
        mark.className = "skillTraining is-half";
        mark.title = "Half proficiency";
        mark.setAttribute("aria-hidden", "true");
      }
      if (meta?.summary) {
        const sumEl = appendText(main, "span", meta.summary);
        sumEl.className = "skillSummary";
      }
      const roll = appendText(button, "b", automatic ? "Fails" : signed(value));
      if (isSkillAdjusted) {
        const mark = appendText(roll, "span", "*");
        mark.className = "adjustedMark";
        mark.setAttribute("aria-hidden", "true");
      }
      if (!automatic) displayRollBadge(roll, advantage, disadvantage, mode.badgeConditional !== undefined ? mode.badgeConditional : conditional);
      if (!automatic && rollFloor > 0) {
        const rf = appendText(roll, "small", "min " + rollFloor);
        rf.className = "skillFloorPill";
      }
      if (!automatic && totalFloor > 0) {
        const tf = appendText(roll, "small", "min total " + totalFloor);
        tf.className = "skillFloorPill";
      }
      button.setAttribute("aria-label", name + " " + (automatic ? "automatically fails" : signed(value)) +
        (rank ? (rank === 2 ? " Expertise" : " Proficient") : (ledByForceBonus > 0 ? " Half proficient" : "")) +
        (rollFloor > 0 ? " minimum d20 " + rollFloor : "") +
        (totalFloor > 0 ? " minimum total " + totalFloor : ""));
      const getLiveVal = (p, s) => {
        const mNow = Number(s?.statModifiers?.["skill:" + name]) || 0;
        const twNow = typeof resolveImportTweakStatDelta === "function" ? resolveImportTweakStatDelta(p, s, "skill:" + name) : { bonus: 0, override: null, hasActive: false };
        return (twNow.override !== null && twNow.override !== undefined) ? (twNow.override + mNow) : (baseSkillVal + (twNow.bonus || 0) + mNow);
      };
      const _resolveSkillActor = () => (typeof resolvePlaySurfaceActor === "function" ? resolvePlaySurfaceActor(profile, session) : null) || { profile: app?.character?.profile || profile, session: app?.character?.session || session };
      const getLiveFacts = () => {
        const { profile: p, session: s } = _resolveSkillActor();
        return skillFactsList(name, ability, effAb, p, s, rank, getLiveVal(p, s), mode, {ledByForceBonus, effectBonus, rollFloor, rollFloorSource, totalFloor, totalFloorSource});
      };
      const getLiveFormula = () => {
        const { profile: p, session: s } = _resolveSkillActor();
        return skillFormulaSpec(name, ability, effAb, p, s, rank, getLiveVal(p, s), {ledByForceBonus, effectBonus, sbSkillDelta});
      };
      button.addEventListener("click", ev => {
        if (typeof showInfo === "function") {
          openSkillRuleModal({ name, ability, getFacts: getLiveFacts, getFormula: getLiveFormula, trigger: ev.currentTarget });
        } else if (typeof openStatModifierModal === "function") {
          openStatModifierModal({ title: name, statKey: "skill:" + name, step: 1, getFacts: getLiveFacts, getFormula: getLiveFormula, trigger: ev.currentTarget });
        } else {
          skillInfo(ev.currentTarget, name, ability, effAb, profile, session, rank, value, mode, {ledByForceBonus, effectBonus});
        }
      });
    }
  }
  if (!names.length) appendText(root, "p", "No matching skills.").className = "muted";
  const notesWrap = getElementById("skillUtilityNotesWrap");
  const notesList = getElementById("skillUtilityNotes");
  if (notesWrap && notesList && typeof resolveGeneralSkillNotes === "function") {
    notesList.replaceChildren();
    const gNotes = resolveGeneralSkillNotes(profile, session)
      .filter(n => !query || (n.title + " " + n.text + " " + n.source).toLowerCase().includes(query));
    notesWrap.hidden = !gNotes.length;
    for (const gn of gNotes) {
      const item = appendText(notesList, "div", "");
      item.className = "skillUtilityItem";
      appendText(item, "b", gn.title);
      appendText(item, "span", " — " + gn.text);
    }
  }
}
