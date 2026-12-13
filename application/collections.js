const managerDefinitions = [
  {key: "item", get source() { return typeof SW5E_EQUIPMENT !== "undefined" ? SW5E_EQUIPMENT : []; }, owner: "equipped", ownedRoot: "carriedItemList", results: "itemCatalogList", feedback: "catalogFeedback", notice: "catalogNotice", undo: "catalogUndo"},
  {key: "feat", get source() { return typeof SW5E_FEATS !== "undefined" ? SW5E_FEATS : []; }, owner: "feats", ownedRoot: "ownedFeatList", results: "featCatalogList", feedback: "featCatalogFeedback", notice: "featCatalogNotice", undo: "featCatalogUndo"}
];
const managerPageSize = 20;
const categoryOf = (key, row) => key === "item" ? formatCategory(row.category) : (row.source === "PHB" || row.source === "Player's Handbook") ? "Core" : "Expanded";
const currency = cost => Number.isFinite(cost) && cost > 0 ? cost.toLocaleString() + " credits" : "";
function itemPurchaseState(row, credits) {
  const cost = (row && Number.isFinite(row.cost) && row.cost > 0) ? row.cost : 0;
  if (!cost) {
    return { showBuy: false, cost: 0, affordable: false, shortfall: 0, label: "", disabledReason: "" };
  }
  const available = Number.isFinite(credits) && credits > 0 ? credits : 0;
  const affordable = available >= cost;
  const shortfall = affordable ? 0 : (cost - available);
  return {
    showBuy: true,
    cost,
    affordable,
    shortfall,
    label: "Buy (" + cost.toLocaleString() + " cr)",
    disabledReason: affordable ? "" : ("Need " + shortfall.toLocaleString() + " more credits")
  };
}
function addEquipmentEntry(next, rowName) {
  if (!next || !rowName) return;
  if (!Array.isArray(next.equipped)) next.equipped = [];
  const current = next.equipped.find(entry => entry.name === rowName);
  if (current) current.quantity++;
  else next.equipped.push({id: newID(), name: rowName, quantity: 1, equipped: false, damageBonus: 0, attackBonus: 0});
}
function applyItemPurchase(next, row) {
  const state = itemPurchaseState(row, next?.credits);
  if (!state.showBuy || !state.affordable) return false;
  addEquipmentEntry(next, row.name);
  next.credits = Math.max(0, (Number.isFinite(next.credits) ? next.credits : 0) - state.cost);
  return true;
}
const cleanClassification = cls => { const h = humanizeEnum(cls); return h && !/^(unknown|none)$/i.test(h) ? h : ""; };
const armorTierLabel = rule => (rule?.armor && !/^(unknown|none)$/i.test(rule.armor)) ? rule.armor : "";
const isEquippableItem = rule => {
  if (!rule) return false;
  if (rule.category === "Ammunition" || rule.category === "Explosive" || rule.category === "Medical" || rule.category === "Spice" || rule.category === "AlcoholicBeverage" || rule.category === "Kit" || rule.category === "Tool") return false;
  if (rule.category === "Weapon" || rule.category === "Armor" || rule.armor === "Shield") return true;
  if (rule.category === "WeaponOrArmorAccessory" || rule.category === "Clothing") return true;
  if (Array.isArray(rule.effects) && rule.effects.some(e => e && e.when?.carried !== true)) return true;
  return false;
};
const itemSummary = rule => rule ? [formatCategory(rule.category), cleanClassification(rule.classification) || armorTierLabel(rule), currency(rule.cost), rule.weight && rule.weight !== "0" && rule.weight + " lb"].filter(Boolean).join(" · ") : "Imported item";
const featSummary = rule => rule ? [categoryOf("feat", rule), rule.prerequisite].filter(Boolean).join(" · ") : "Custom feat";

function buildPropertyChips(properties, category, detailHost, illuminationOverride = null) {
  const list = (properties || []).filter(p => p && p !== "—");
  if (!list.length) return "";
  const wrap = document.createElement("div");
  wrap.className = "swPropChips";
  let activeProp = "";
  const buttons = [];

  for (const prop of list) {
    const displayProp = prop.charAt(0).toUpperCase() + prop.slice(1);
    const pRule = typeof propertyRule === "function" ? propertyRule(prop, category) : null;
    const luminousOverride = illuminationOverride && (pRule?.effects || []).some(e => e.type === "weaponRule" && e.kind === "illumination");
    if (luminousOverride && illuminationOverride.suppress) continue;
    if (!pRule) {
      const span = appendText(wrap, "span", displayProp);
      span.className = "swPropTag";
      continue;
    }
    const btn = appendText(wrap, "button", displayProp);
    btn.type = "button";
    btn.className = "swPropChip";
    btn.setAttribute("aria-pressed", "false");
    btn.addEventListener("click", () => {
      const same = activeProp === prop;
      activeProp = same ? "" : prop;
      for (const b of buttons) b.setAttribute("aria-pressed", String(b === btn && !same));
      detailHost.replaceChildren();
      detailHost.hidden = same;
      if (!same) {
        const heading = displayProp.toLowerCase().startsWith(pRule.name.toLowerCase())
          ? displayProp
          : pRule.name + " (" + displayProp + ")";
        appendText(detailHost, "b", heading);
        const luminousText = luminousOverride
          ? "While activated, sheds bright light in a " + illuminationOverride.bright + "-foot radius and dim light for an additional " +
            illuminationOverride.dim + " feet. Dexterity (Stealth) checks made while the weapon is activated have disadvantage."
          : "";
        appendRules(detailHost, luminousText || pRule.description);
      }
    });
    buttons.push(btn);
  }
  return wrap;
}

function showItem(name, item, opts = {}) {
  const activeInfo = item ? activeWeaponRule(item) : { rule: itemRule(name), modalModeName: "" };
  const rule = activeInfo.rule;
  const character = app.character;
  const stats = item && character && weaponStats(character.profile, item, Boolean(character.session.rage), character.session);
  const propDetail = typeof document !== "undefined" ? document.createElement("div") : null;
  if (propDetail) {
    propDetail.className = "swPropDetail";
    propDetail.hidden = true;
  }
  const propCategory = rule?.armor === "Shield" ? "Shield" : (rule?.category || "");
  const removedOnDetach = (item?.detached && stats?.weaponProperties?.interlocking?.removesProperties)
    ? new Set(stats.weaponProperties.interlocking.removesProperties.map(normalizeName))
    : null;
  const rawDisplayProps = (stats?.effectiveProperties?.length ? stats.effectiveProperties : rule?.properties) || [];
  const displayProps = rawDisplayProps.filter(p => !removedOnDetach || !removedOnDetach.has(normalizeName(parsePropertySpec(p).name)));
  const propValue = typeof document !== "undefined" && displayProps.length
    ? buildPropertyChips(displayProps, propCategory, propDetail, stats?.weaponProperties.light)
    : displayProps.join(", ");
  const displayClass = rule?.baseClassification || rule?.classification;
  const displayCost = rule?.baseCost ?? rule?.cost;
  const displayWeight = rule?.baseWeight ?? rule?.weight;
  const displaySource = rule?.baseSource || rule?.source;
  const itemTw = (item && character?.session && typeof resolveItemMathTweaks === "function")
    ? resolveItemMathTweaks(item, character.session, rule)
    : null;
  const itemTweakSum = itemTw?.hasAny && typeof formatItemTweakSummary === "function" ? formatItemTweakSummary(itemTw) : "";
  const acFactVal = rule?.ac
    ? (itemTw?.acBonus ? (String(rule.ac) + " (" + signed(itemTw.acBonus) + " item *)") : rule.ac)
    : (itemTw?.acBonus ? (signed(itemTw.acBonus) + " AC (item *)") : "");
  showInfo(name, [
    ["Kind", "Equipment"],
    ["Category", formatCategory(rule?.category)],
    ["Classification", cleanClassification(displayClass) || armorTierLabel(rule)],
    ["Mode", activeInfo.modalModeName || ""],
    ["Attack", stats && (stats.weaponProperties.restriction
      ? weaponAttackOptions(stats).map(option => option.label).join(" / ") || "No compatible firing mode"
      : stats.noAttackRoll
        ? (stats.noAttackRollLabel || "No attack roll")
        : signed(stats.toHit) + " to hit") + (stats.proficient ? "" : " (not proficient)") + (stats.hasManualOverride ? " *" : "")],
    ["Damage", stats ? (damageNotation(stats) + (stats.hasManualOverride ? " *" : "")) : (rule?.dice && rule.die ? rule.dice + "d" + rule.die + " " + (rule.damage || "").toLowerCase() : "")],
    ["Loaded ammo", stats?.loadedAmmo || ""],
    ["Enhancement", stats?.activeEnhancements?.length ? stats.activeEnhancements.map(e => e.name + " (" + [e.damageBonus ? "+" + e.damageBonus + " dmg" : "", e.grantedLabel || "", e.duration || ""].filter(Boolean).join(", ") + ")").join("; ") : ""],
    ["Applied poison", stats?.activePoisons?.length ? stats.activePoisons.map(p => p.name + " (DC " + p.saveDC + " " + p.saveAbility + " · " + p.damage + (p.shotsMax > 0 ? (" · " + p.shotsRemaining + "/" + p.shotsMax + " shots") : "") + ")").join("; ") : ""],
    ["Armor Class", acFactVal],
    ["Item tweaks", itemTweakSum ? (itemTweakSum + " *") : ""],
    ["Properties", propValue],
    ["Cost", currency(displayCost)],
    ["Weight", Number(displayWeight) > 0 ? displayWeight + " lb" : ""],
    ["Source", typeof formatSourceBook === "function" ? formatSourceBook(displaySource) : displaySource]
  ], rule?.description || "", {
    push: opts?.push,
    returnTo: opts?.returnTo || null,
    trigger: opts?.trigger || null,
    navKey: "equipment:" + normalizeName(name),
    ruleKind: rule?.category === "Weapon" ? "weapon" : "equipment",
    ruleKey: item?.id || name,
    afterRender: (propDetail && rule?.properties?.length) ? (body => {
      const factsEl = body?.querySelector(".infoFacts");
      if (factsEl) factsEl.after(propDetail);
      else body?.prepend(propDetail);
    }) : null
  });
}

function showFeat(name, selection, opts = {}) {
  const rule = featRule(name);
  const chosenRule = selection?.choice
    ? (fightingMasteryRule(selection.choice) || fightingStyleRule(selection.choice) || lightsaberFormRule(selection.choice) || weaponFocusRule(selection.choice) || weaponSupremacyRule(selection.choice))
    : null;
  const body = [
    selection?.rules || rule?.rules || "",
    chosenRule ? "\n\n### " + chosenRule.name + "\n" + chosenRule.description : ""
  ].filter(Boolean).join("");
  const profile = typeof app !== "undefined" ? app?.character?.profile : null;
  const session = typeof app !== "undefined" ? app?.character?.session : null;
  const selList = selection?.choice ? [selection.choice] : (Array.isArray(selection?.multiChoice) ? selection.multiChoice.filter(Boolean) : []);
  const selVal = (selList.length && typeof renderSourceLinks === "function" && typeof document !== "undefined")
    ? renderSourceLinks(selList.map(s => ({ label: s, source: s })), { push: true, profile, session })
    : selList.join(", ");
  const pwrVal = (selection?.powersChoice?.length && typeof renderSourceLinks === "function" && typeof document !== "undefined")
    ? renderSourceLinks(selection.powersChoice.map(p => ({ label: p, source: { kind: "power", name: p } })), { push: true, profile, session })
    : (selection?.powersChoice?.length ? selection.powersChoice.join(", ") : "");
  showInfo(name, [
    ["Kind", "Feat"],
    ["Category", rule ? categoryOf("feat", rule) : ""],
    ["Selected via", selection?.source],
    ["Ability choice", selection?.abilityChoice],
    ["Selection", selVal],
    ["Chosen powers", pwrVal],
    ["Prerequisite", rule?.prerequisite],
    ["Source", typeof formatSourceBook === "function" ? formatSourceBook(rule?.source) : rule?.source]
  ], body, { push: opts?.push, returnTo: opts?.returnTo || null, trigger: opts?.trigger || null, navKey: "feat:" + normalizeName(name) });
}

function collectionRow(root, name, summary, details, opts = null) {
  const isOwnedList = ["carriedItemList", "ownedFeatList", "knownForcePowerList", "knownTechPowerList", "ownedManeuversList", "ownedFightingStylesList", "ownedFightingMasteriesList", "ownedLightsaberFormsList"].includes(root.id);
  const { actions } = createRuleElementRow(root, {
    name,
    summary: summary || "",
    details: details || null,
    leadingIcon: opts?.leadingIcon || "",
    rowClass: isOwnedList ? "item inventoryItem" : "item catalogItem",
    actionsClass: "row inventoryControls",
    alwaysCreateActions: true
  });
  return actions;
}

function ownedControl(root, text, name, handle, pressed, cls = "") {
  const button = appendText(root, "button", text);
  button.type = "button";
  if (cls) button.className = cls;
  button.setAttribute("aria-label", text + " " + name);
  if (pressed !== undefined) button.setAttribute("aria-pressed", String(pressed));
  button.addEventListener("click", handle);
  return button;
}

function featAbilityOptions(rule) {
  const attrs = rule?.attributes || [];
  if (!attrs.length) return [];
  if (attrs.some(a => normalizeName(a) === "any")) return [...abilities];
  return attrs.filter(a => abilities.includes(a));
}

function featNeedsChoice(rule) {
  if (!rule) return false;
  if (featAbilityOptions(rule).length > 1) return true;
  if (typeof extraFeatChoiceSpec === "function" && extraFeatChoiceSpec(rule)) return true;
  return Boolean((typeof featChoiceKind === "function" && featChoiceKind(rule)) || rule.choiceSpec);
}

function choiceOptionsForKind(kind) {
  if (kind === "fightingMastery") return (typeof SW5E_FIGHTING_MASTERIES !== "undefined" ? SW5E_FIGHTING_MASTERIES : []).map(x => x.name);
  if (kind === "fightingStyle") return (typeof SW5E_FIGHTING_STYLES !== "undefined" ? SW5E_FIGHTING_STYLES : []).map(x => x.name);
  if (kind === "lightsaberForm") return (typeof SW5E_LIGHTSABER_FORMS !== "undefined" ? SW5E_LIGHTSABER_FORMS : []).map(x => x.name);
  if (kind === "damageType") return ["acid", "cold", "fire", "force", "lightning", "necrotic"];
  if (kind === "powerType") return ["Force", "Tech"];
  if (kind === "weaponFocus") return (typeof SW5E_WEAPON_FOCUSES !== "undefined" ? SW5E_WEAPON_FOCUSES : []).map(x => x.name);
  if (kind === "weaponSupremacy") return (typeof SW5E_WEAPON_SUPREMACIES !== "undefined" ? SW5E_WEAPON_SUPREMACIES : []).map(x => x.name);
  if (kind === "weaponCategory") return ["Simple Vibroweapons", "Martial Vibroweapons", "Simple Blasters", "Martial Blasters", "Simple Lightweapons", "Martial Lightweapons"];
  if (kind === "weapon") return (typeof SW5E_EQUIPMENT !== "undefined" ? SW5E_EQUIPMENT : []).filter(e => e.category === "Weapon").map(e => e.name).sort();
  if (kind === "companion") return typeof SW5E_COMPANION_NATURES !== "undefined" ? [...SW5E_COMPANION_NATURES] : ["Beast", "Droid", "Humanoid", "Tracker Droid", "Turret"];
  if (kind === "class") return (typeof SW5E_CLASSES !== "undefined" ? SW5E_CLASSES : []).map(c => c.name);
  return [];
}

function choiceLabelForKind(kind) {
  return {
    fightingMastery: "Fighting Mastery",
    fightingStyle: "Fighting Style",
    lightsaberForm: "Lightsaber Form",
    damageType: "Damage type",
    powerType: "Casting type",
    weaponFocus: "Weapon Focus",
    weaponSupremacy: "Weapon Supremacy",
    weaponCategory: "Weapon category",
    weapon: "Weapon",
    companion: "Companion nature",
    class: "Class"
  }[kind] || "Selection";
}

function _featCombatOptionListKey(rule) {
  const map = { fightingStyle: "fightingStyles", fightingMastery: "fightingMasteries", lightsaberForm: "lightsaberForms" };
  const ck = typeof featChoiceKind === "function" ? featChoiceKind(rule) : "";
  if (map[ck]) return map[ck];
  const cg = (rule?.effects || []).find(e => e.type === "combatOptionGrant" && map[e.kind]);
  return cg ? map[cg.kind] : "";
}

function syncFeatChoiceOption(next, rule, choice, multiChoice = []) {
  const targetKey = _featCombatOptionListKey(rule);
  if (!targetKey) return;
  const picks = (Array.isArray(multiChoice) && multiChoice.length ? multiChoice : (choice ? [choice] : [])).filter(Boolean);
  if (!picks.length) return;
  if (!Array.isArray(next[targetKey])) next[targetKey] = [];
  for (const pk of picks) {
    if (!next[targetKey].some(x => normalizeName(x) === normalizeName(pk))) next[targetKey].push(pk);
  }
}

function previewForChoiceKind(kind, optName) {
  if (kind === "fightingMastery") return fightingMasteryRule(optName)?.description || "";
  if (kind === "fightingStyle") return fightingStyleRule(optName)?.description || "";
  if (kind === "lightsaberForm") return lightsaberFormRule(optName)?.description || "";
  if (kind === "weaponFocus") return weaponFocusRule(optName)?.description || "";
  if (kind === "weaponSupremacy") return weaponSupremacyRule(optName)?.description || "";
  if (kind === "weapon") {
    const it = itemRule(optName);
    return it ? [itemSummary(it), it.properties?.length ? "Properties: " + it.properties.join(", ") : "", it.description].filter(Boolean).join("\n\n") : "";
  }
  if (kind === "class" && typeof SW5E_SPLASHCLASS_IMPROVEMENTS !== "undefined") {
    const sc = SW5E_SPLASHCLASS_IMPROVEMENTS.find(x => normalizeName(x.className) === normalizeName(optName));
    return sc ? [sc.prerequisite ? "Prerequisite: " + sc.prerequisite : "", sc.description || sc.text || ""].filter(Boolean).join("\n\n") : "";
  }
  if (kind === "power") {
    const p = powerRule(optName);
    return p ? [p.castingPeriodText + " · " + p.range + " · " + p.duration, p.description].filter(Boolean).join("\n\n") : "";
  }
  if (kind === "powerType") {
    if (normalizeName(optName) === "force") return "Force powers draw upon the Force, using Wisdom (Light) or Charisma (Dark) as your Forcecasting ability.";
    if (normalizeName(optName) === "tech") return "Tech powers use wristpads and technological devices, with Intelligence as your Techcasting ability.";
  }
  if (kind === "companion") {
    if (typeof companionNatureSpec === "function") {
      const spec = companionNatureSpec(optName);
      if (spec) return `Prerequisite: ${spec.prerequisite}. ${spec.summary}`;
    }
    const compMap = {
      beast: "A living beast companion that fights alongside you and scales with your proficiency bonus and class features.",
      droid: "A loyal droid companion constructed or bonded to assist you in combat and exploration.",
      humanoid: "A loyal humanoid companion (Tiny, Small, or Medium) that fights alongside you and scales with your level and proficiency bonus.",
      turret: "A deployable automated turret that provides ranged fire support or battlefield control.",
      "tracker droid": "A specialized reconnaissance and tracking droid companion."
    };
    if (compMap[normalizeName(optName)]) return compMap[normalizeName(optName)];
  }
  if (kind === "droidClass") {
    const sp = typeof speciesRecord === "function" ? speciesRecord(optName) : null;
    if (sp) return (sp.traits || []).slice(0, 3).map(t => "**" + t.name + ":** " + (t.description || "")).join("\n\n");
  }
  if (kind === "weaponCategory" && typeof SW5E_PROFICIENCY_CATEGORY_RULES !== "undefined") {
    const wk = Object.keys(SW5E_PROFICIENCY_CATEGORY_RULES).find(k => normalizeName(k) === normalizeName(optName));
    if (wk) return SW5E_PROFICIENCY_CATEGORY_RULES[wk];
  }
  if (typeof previewForGrantKind === "function") {
    const fallback = previewForGrantKind(kind, optName);
    if (fallback) return fallback;
  }
  return "";
}

function choiceSpecOptions(spec, profile = null, session = null, currentSelection = []) {
  if (!spec) return [];
  const prof = profile || (typeof app !== "undefined" ? app?.character?.profile : null);
  const sess = session || (typeof app !== "undefined" ? app?.character?.session : null);
  if (typeof contextualizeChoiceOptions === "function") {
    if (spec.options === "proficientSkillsOrTools") {
      return contextualizeChoiceOptions({ kind: "proficientSkillsOrTools", count: 1 }, prof, sess, { currentSelection }).options;
    }
    if (spec.options === "skills") {
      const kind = /proficient/i.test(spec.label || "") ? "proficientSkills" : "skills";
      return contextualizeChoiceOptions({ kind, count: 1 }, prof, sess, { currentSelection }).options;
    }
    if (/saving throw/i.test(spec.label || "")) {
      return contextualizeChoiceOptions({ kind: "savingThrow", count: 1 }, prof, sess, { currentSelection }).options;
    }
  }
  if (spec.options === "skills") return Object.keys(skills).sort();
  if (spec.options === "abilities") return [...abilities];
  if (Array.isArray(spec.options)) return [...spec.options];
  return [];
}

function resolveChoiceWithAutoUnlock(kind, targetName, profile = null, session = null, opts = {}) {
  if (typeof resolvePrerequisiteChain === "function") {
    return resolvePrerequisiteChain(kind, targetName, profile, session, opts);
  }
  return {
    kind: String(kind || ""),
    target: String(targetName || ""),
    alreadyOwned: false,
    chain: targetName ? [targetName] : [],
    missingPrereqs: [],
    totalCost: targetName ? 1 : 0,
    remainingBudget: Infinity,
    budgetSufficient: true,
    nonChainUnmet: [],
    canAutoUnlock: false,
    metDirectly: Boolean(targetName),
    canSelect: Boolean(targetName),
    reason: "",
    unlockNotice: ""
  };
}

function openFeatChoiceDialog(rule, trigger, onConfirm, existing = null) {
  const abOpts = featAbilityOptions(rule);
  const choiceKind = typeof featChoiceKind === "function" ? featChoiceKind(rule) : "";
  const choiceSpec = (rule?.choiceSpec && (rule.choiceSpec.count || 1) <= 1) ? rule.choiceSpec : null;
  const _initProf = typeof app !== "undefined" ? app?.character?.profile : null;
  const _initSess = typeof app !== "undefined" ? app?.character?.session : null;
  const extraSpec = typeof extraFeatChoiceSpec === "function" ? extraFeatChoiceSpec(rule, _initProf, _initSess) : null;
  const isPowerChoice = choiceKind === "forcePowers" || choiceKind === "techPowers";
  const hasMainChoice = !isPowerChoice && Boolean(choiceKind || choiceSpec);
  if (typeof ensureLazyCatalogs === "function") {
    const needLazy = [];
    if ((isPowerChoice || ["anyAtWillPower", "anyAtWillAttackPower", "anyAtWillSavePower"].includes(extraSpec?.kind)) && typeof SW5E_POWERS === "undefined") {
      needLazy.push("powers");
    }
    if ((choiceKind === "weapon" || extraSpec?.kind === "exoticWeapons" || extraSpec?.kind === "weapons") && typeof SW5E_EQUIPMENT === "undefined") {
      needLazy.push("equipment");
    }
    if (choiceKind === "droidClass" && typeof SW5E_SPECIES === "undefined") {
      needLazy.push("species");
    }
    if (typeof SW5E_FEATS === "undefined") {
      needLazy.push("feats");
    }
    if (needLazy.length) {
      return ensureLazyCatalogs(needLazy).then(() => openFeatChoiceDialog(rule, trigger, onConfirm, existing));
    }
  }

  if (abOpts.length <= 1 && !choiceKind && !choiceSpec && !extraSpec) {
    onConfirm({abilityChoice: abOpts[0] || "", choice: "", powersChoice: [], multiChoice: []});
    return;
  }

  const {dialog, form, body, note, confirm} = createModalFrame(rule.name, trigger, { size: extraSpec || isPowerChoice ? "reading" : "" });
  confirm.textContent = existing ? "Save choices" : "Add " + rule.name;

  let chosenAbility = existing?.abilityChoice || (abOpts.length === 1 ? abOpts[0] : "");
  let chosenMain = existing?.choice || "";
  const chosenPowers = [];
  const isExtraPowerInit = ["anyAtWillPower", "anyAtWillAttackPower", "anyAtWillSavePower"].includes(extraSpec?.kind);
  let chosenMulti = (isExtraPowerInit && Array.isArray(existing?.powersChoice) && existing.powersChoice.length)
    ? existing.powersChoice.filter(Boolean)
    : (Array.isArray(existing?.multiChoice) && existing.multiChoice.length ? existing.multiChoice.filter(Boolean)
      : (extraSpec && extraSpec.count === 1 && existing?.choice ? [existing.choice] : []));

  const syncConfirm = () => {
    const needAbility = abOpts.length > 1;
    const okAbility = !needAbility || Boolean(chosenAbility);
    const okMain = !hasMainChoice || Boolean(chosenMain);
    const okPowers = !isPowerChoice || chosenPowers.every(Boolean);
    const okExtra = !extraSpec || chosenMulti.length >= extraSpec.count;
    confirm.disabled = !(okAbility && okMain && okPowers && okExtra);
  };

  const _prof = typeof app !== "undefined" ? app?.character?.profile : null;
  const _sess = typeof app !== "undefined" ? app?.character?.session : null;
  const _scores = (_prof && _sess && typeof effectiveScores === "function") ? effectiveScores(_prof, _sess) : {};

  if (abOpts.length > 1) {
    const sec = appendText(body, "div", "");
    appendText(sec, "strong", "Ability score increase (+1)");
    const chips = appendText(sec, "div", "");
    chips.className = "directChips";
    for (const ab of abOpts) {
      const cur = _scores[ab];
      const atCap = Number.isFinite(cur) && cur >= 20;
      const lbl = Number.isFinite(cur)
        ? (atCap ? `${ab} (${cur}, at cap)` : `${ab} (${cur} → ${Math.min(20, cur + 1)})`)
        : ab;
      const btn = appendText(chips, "button", lbl);
      btn.type = "button";
      btn.dataset.ab = ab;
      btn.setAttribute("aria-pressed", String(chosenAbility === ab));
      btn.addEventListener("click", () => {
        chosenAbility = ab;
        for (const b of chips.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.ab === ab));
        syncConfirm();
      });
    }
  }

  if (isPowerChoice) {
    const pType = choiceKind === "forcePowers" ? "Force" : "Tech";
    const atWillKind = pType === "Force" ? "forceAtWill" : "techAtWill";
    const leveledKind = pType === "Force" ? "forceLeveled" : "techLeveled";
    const csPow = rule?.choiceSpec || {};
    const atWillCount = csPow.atWillCount || 1;
    for (let i = 0; i < atWillCount; i++) {
      const idx = i;
      chosenPowers.push(existing?.powersChoice?.[idx] || "");
      const res = typeof contextualizeChoiceOptions === "function"
        ? contextualizeChoiceOptions({
            kind: atWillKind,
            count: 1,
            ...(Array.isArray(csPow.options) ? { options: csPow.options } : {}),
            ...(csPow.alignmentFilter ? { alignmentFilter: csPow.alignmentFilter } : {}),
            ...(csPow.damageType ? { damageType: csPow.damageType } : {})
          }, _prof, _sess, { currentSelection: chosenPowers[idx] })
        : { options: (typeof SW5E_POWERS !== "undefined" ? SW5E_POWERS : []).filter(p => p.type === pType && p.level === 0).map(p => p.name).sort(), contextNote: "" };
      const sec = appendText(body, "div", "");
      appendText(sec, "strong", pType + " at-will " + (atWillCount > 1 ? idx + 1 : ""));
      if (res.contextNote) appendText(sec, "small", res.contextNote).className = "muted pickerContextNote";
      const picker = createSearchablePicker({
        options: res.options,
        value: chosenPowers[idx],
        placeholder: "Search " + pType + " at-will powers",
        onSelect: val => { chosenPowers[idx] = val; syncConfirm(); },
        getPreview: opt => previewForChoiceKind("power", opt)
      });
      sec.append(picker.element);
    }
    const charLvl = Number(_prof?.level || 1);
    const lvlSlots = Array.isArray(csPow.leveledSlots)
      ? csPow.leveledSlots.filter(le => charLvl >= (le.minLevel || 1))
      : [];
    const autoNoticeEl = appendText(body, "small", "");
    autoNoticeEl.className = "muted pickerContextNote";
    autoNoticeEl.hidden = true;
    lvlSlots.forEach((le, li) => {
      const lvlIdx = atWillCount + li;
      chosenPowers.push(existing?.powersChoice?.[lvlIdx] || "");
      const lvlRes = typeof contextualizeChoiceOptions === "function"
        ? contextualizeChoiceOptions({
            kind: leveledKind,
            powerLevel: le.level,
            count: 1,
            ...(Array.isArray(csPow.options) ? { options: csPow.options } : {}),
            ...(csPow.alignmentFilter ? { alignmentFilter: csPow.alignmentFilter } : {}),
            ...(csPow.damageType ? { damageType: csPow.damageType } : {})
          }, _prof, _sess, { currentSelection: chosenPowers[lvlIdx] })
        : { options: (typeof SW5E_POWERS !== "undefined" ? SW5E_POWERS : []).filter(p => p.type === pType && p.level === le.level).map(p => p.name).sort(), contextNote: "" };
      const sec = appendText(body, "div", "");
      appendText(sec, "strong", "Level " + le.level + " " + pType + " power");
      if (lvlRes.contextNote) appendText(sec, "small", lvlRes.contextNote).className = "muted pickerContextNote";
      const picker = createSearchablePicker({
        options: lvlRes.options,
        value: chosenPowers[lvlIdx],
        placeholder: "Search Level " + le.level + " " + pType + " powers",
        onSelect: val => {
          chosenPowers[lvlIdx] = val;
          const emptyAtWillIdxs = [];
          for (let ai = 0; ai < atWillCount; ai++) { if (!chosenPowers[ai]) emptyAtWillIdxs.push(ai); }
          const ch = resolveChoiceWithAutoUnlock("power", val, _prof, _sess, {
            ownedNames: [...(typeof activePowerNames === "function" && _prof ? activePowerNames(_prof, _sess) : []), ...chosenPowers.filter(Boolean)],
            remainingBudget: 1 + emptyAtWillIdxs.length,
            maxLevel: le.level,
            powerType: pType
          });
          if (ch.canAutoUnlock && ch.missingPrereqs.length <= emptyAtWillIdxs.length) {
            ch.missingPrereqs.forEach((pre, pi) => { chosenPowers[emptyAtWillIdxs[pi]] = pre; });
            autoNoticeEl.textContent = ch.unlockNotice;
            autoNoticeEl.hidden = false;
          } else {
            autoNoticeEl.hidden = true;
          }
          syncConfirm();
        },
        getPreview: opt => previewForChoiceKind("power", opt)
      });
      sec.append(picker.element);
    });
    note("Chosen " + pType + " powers are added directly to your " + pType + " Powers list.");
  } else if (hasMainChoice) {
    let mainRes = { options: [], contextNote: "" };
    if (typeof contextualizeChoiceOptions === "function") {
      if (choiceSpec?.kind === "savingThrow" || choiceKind === "savingThrow" || /saving throw/i.test(choiceSpec?.label || "")) {
        mainRes = contextualizeChoiceOptions({ kind: "savingThrow", count: 1 }, _prof, _sess, { currentSelection: chosenMain });
      } else if (choiceSpec?.options === "proficientSkillsOrTools") {
        mainRes = contextualizeChoiceOptions({ kind: "proficientSkillsOrTools", count: 1 }, _prof, _sess, { currentSelection: chosenMain });
      } else if (choiceSpec?.options === "skills") {
        const skKind = /proficient/i.test(choiceSpec.label || "") ? "proficientSkills" : "skills";
        mainRes = contextualizeChoiceOptions({ kind: skKind, count: 1 }, _prof, _sess, { currentSelection: chosenMain });
      } else if (choiceKind) {
        mainRes = contextualizeChoiceOptions({ kind: choiceKind, options: choiceSpec?.options, count: 1 }, _prof, _sess, { currentSelection: chosenMain, sourceFeatName: rule.name });
      } else {
        mainRes = { options: choiceSpecOptions(choiceSpec, _prof, _sess, chosenMain), contextNote: "" };
      }
    } else {
      mainRes = { options: choiceKind ? choiceOptionsForKind(choiceKind) : choiceSpecOptions(choiceSpec), contextNote: "" };
    }
    let opts = mainRes.options;
    if (rule?.distinctChoice && _sess) {
      const takenChoices = new Set((_sess.feats || [])
        .filter(f => f !== existing && normalizeName(f.name) === normalizeName(rule.name) && f.choice)
        .map(f => normalizeName(f.choice)));
      if (takenChoices.size) opts = opts.filter(o => !takenChoices.has(normalizeName(o)));
    }
    const mainLabel = choiceKind ? choiceLabelForKind(choiceKind) : (choiceSpec?.label || "Selection");
    const sec = appendText(body, "div", "");
    appendText(sec, "strong", mainLabel);
    if (mainRes.contextNote) appendText(sec, "small", mainRes.contextNote).className = "muted pickerContextNote";
    const mainPreviewKind = choiceKind || (choiceSpec?.options === "skills" || choiceSpec?.options === "proficientSkillsOrTools" ? choiceSpec.options : (/saving throw/i.test(choiceSpec?.label || "") ? "savingThrow" : (/casting type/i.test(choiceSpec?.label || "") ? "powerType" : "")));
    if (opts.length <= 14 && typeof createChoiceChipGroup === "function") {
      const chipGroup = createChoiceChipGroup({
        options: opts,
        selected: chosenMain ? [chosenMain] : [],
        multi: false,
        getPreview: opt => previewForChoiceKind(mainPreviewKind, opt),
        getSummary: typeof summaryForGrantKind === "function" ? (opt => summaryForGrantKind(mainPreviewKind, opt)) : null,
        onToggle: opt => {
          chosenMain = opt;
          chipGroup.sync([chosenMain]);
          syncConfirm();
        }
      });
      sec.append(chipGroup.element);
    } else if (opts.length <= 14) {
      const chips = appendText(sec, "div", "");
      chips.className = "directChips";
      for (const opt of opts) {
        const btn = appendText(chips, "button", opt);
        btn.type = "button";
        btn.setAttribute("aria-pressed", String(chosenMain === opt));
        btn.addEventListener("click", () => {
          chosenMain = opt;
          for (const b of chips.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.textContent === opt));
          syncConfirm();
        });
      }
    } else {
      const picker = createSearchablePicker({
        options: opts,
        value: chosenMain,
        placeholder: "Search " + mainLabel.toLowerCase(),
        onSelect: val => { chosenMain = val; syncConfirm(); },
        getCategory: choiceKind === "weapon" ? opt => humanizeEnum(itemRule(opt)?.classification || "") : null,
        getPreview: opt => previewForChoiceKind(mainPreviewKind, opt),
        getSummary: typeof summaryForGrantKind === "function" ? (opt => summaryForGrantKind(mainPreviewKind, opt)) : null
      });
      sec.append(picker.element);
    }
  }

  if (extraSpec && typeof optionsForGrantKind === "function") {
    const extraRes = typeof contextualizeChoiceOptions === "function"
      ? contextualizeChoiceOptions(extraSpec, _prof, _sess, { currentSelection: chosenMulti })
      : { options: optionsForGrantKind(extraSpec.kind, _prof, _sess), contextNote: "" };
    let opts = extraRes.options;
    if (rule?.distinctChoice && _sess) {
      const takenExtra = new Set((_sess.feats || [])
        .filter(f => f !== existing && normalizeName(f.name) === normalizeName(rule.name))
        .flatMap(f => [...(Array.isArray(f.multiChoice) ? f.multiChoice : []), ...(f.choice ? [f.choice] : [])])
        .filter(Boolean)
        .map(normalizeName));
      if (takenExtra.size) opts = opts.filter(o => !takenExtra.has(normalizeName(o)));
    }
    const sec = appendText(body, "div", "");
    const head = appendText(sec, "div", "");
    head.className = "top wrap";
    appendText(head, "strong", extraSpec.label);
    const countEl = appendText(head, "span", "");
    countEl.className = "muted";
    if (extraRes.contextNote) appendText(sec, "small", extraRes.contextNote).className = "muted pickerContextNote";
    const pills = appendText(sec, "div", "");
    pills.className = "directChips";

    let extraChipGroup = null;
    let extraPicker = null;

    const syncExtra = () => {
      countEl.textContent = extraSpec.count > 1 ? (chosenMulti.length + " / " + extraSpec.count + " selected") : (chosenMulti[0] || "Choose 1");
      pills.replaceChildren();
      pills.hidden = extraSpec.count <= 1 || !chosenMulti.length;
      for (const val of chosenMulti) {
        const pBtn = appendText(pills, "button", val + " ×");
        pBtn.type = "button";
        pBtn.className = "pickerChip";
        pBtn.setAttribute("aria-pressed", "true");
        pBtn.addEventListener("click", () => {
          chosenMulti = chosenMulti.filter(x => normalizeName(x) !== normalizeName(val));
          syncExtra();
        });
      }
      if (extraChipGroup) extraChipGroup.sync(chosenMulti);
      if (extraPicker) extraPicker.setValue(chosenMulti);
      syncConfirm();
    };

    const toggleExtra = val => {
      const exists = chosenMulti.some(x => normalizeName(x) === normalizeName(val));
      if (exists) chosenMulti = chosenMulti.filter(x => normalizeName(x) !== normalizeName(val));
      else if (extraSpec.count === 1) chosenMulti = [val];
      else if (chosenMulti.length < extraSpec.count) chosenMulti = [...chosenMulti, val];
      else chosenMulti = [...chosenMulti.slice(1), val];
      syncExtra();
    };

    if (opts.length <= 14 && typeof createChoiceChipGroup === "function") {
      extraChipGroup = createChoiceChipGroup({
        options: opts,
        selected: chosenMulti,
        multi: false,
        getPreview: typeof previewForGrantKind === "function" ? (opt => previewForGrantKind(extraSpec.kind, opt)) : null,
        getSummary: typeof summaryForGrantKind === "function" ? (opt => summaryForGrantKind(extraSpec.kind, opt)) : null,
        onToggle: val => toggleExtra(val)
      });
      sec.append(extraChipGroup.element);
    } else {
      extraPicker = createSearchablePicker({
        options: opts,
        selected: chosenMulti,
        placeholder: "Search " + extraSpec.label.toLowerCase(),
        onSelect: val => toggleExtra(val),
        getCategory: opt => categoryForGrantKind(extraSpec.kind, opt),
        getPreview: opt => previewForGrantKind(extraSpec.kind, opt),
        getSummary: typeof summaryForGrantKind === "function" ? (opt => summaryForGrantKind(extraSpec.kind, opt)) : null
      });
      sec.append(extraPicker.element);
    }
    syncExtra();
  }

  syncConfirm();
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (confirm.disabled) return;
    dialog.close();
    const isExtraPower = ["anyAtWillPower", "anyAtWillAttackPower", "anyAtWillSavePower"].includes(extraSpec?.kind);
    const extraPowers = isExtraPower ? chosenMulti : [];
    const finalChoice = chosenMain || (extraSpec && extraSpec.count === 1 && !isExtraPower ? (chosenMulti[0] || "") : "");
    onConfirm({
      abilityChoice: chosenAbility,
      choice: finalChoice,
      powersChoice: [...chosenPowers.filter(Boolean), ...extraPowers],
      multiChoice: extraSpec && !isExtraPower ? [...chosenMulti] : []
    });
  });
  dialog.showModal();
}

function addFeatChain(rule, chainRes, picked, source = "Added in viewer", onDone = null, trigger = null) {
  if (!rule || !chainRes || !Array.isArray(chainRes.chain) || !chainRes.chain.length) {
    return addFeatWithChoices(rule, picked, source, onDone, trigger);
  }
  const noticeTxt = chainRes.unlockNotice || (typeof formatPrerequisiteChainNotice === "function" ? formatPrerequisiteChainNotice(chainRes) : "");
  const label = noticeTxt ? ("Added " + rule.name + " · " + noticeTxt) : ("Added " + rule.name);
  update(label, (next, prof) => {
    if (!Array.isArray(next.feats)) next.feats = [];
    for (const prName of (chainRes.missingPrereqs || [])) {
      if (next.feats.some(f => normalizeName(f?.name) === normalizeName(prName))) continue;
      const prRule = typeof featRule === "function" ? featRule(prName) : null;
      const prAbOpts = prRule && typeof featAbilityOptions === "function" ? featAbilityOptions(prRule) : [];
      next.feats.push({
        name: prRule?.name || prName,
        source,
        abilityChoice: prAbOpts.length === 1 ? prAbOpts[0] : "",
        choice: "",
        powersChoice: [],
        multiChoice: []
      });
      if (prRule?.extraChoiceSpec?.kind === "classImprovement") next.classImprovementEnabled = true;
    }
    next.feats.push({
      name: rule.name,
      source,
      abilityChoice: picked.abilityChoice,
      choice: picked.choice,
      powersChoice: picked.powersChoice || [],
      multiChoice: picked.multiChoice || []
    });
    syncFeatChoiceOption(next, rule, picked.choice, picked.multiChoice);
    if (rule?.extraChoiceSpec?.kind === "classImprovement") next.classImprovementEnabled = true;
    if (picked.powersChoice?.length) {
      if (!Array.isArray(next.powers)) next.powers = [...activePowerNames(prof, next)];
      for (const pName of picked.powersChoice) {
        if (!next.powers.some(n => normalizeName(n) === normalizeName(pName))) next.powers.push(pName);
      }
    }
  });
  if (getElementById("featCatalog")?.open) {
    const featCfg = managerDefinitions.find(c => c.key === "feat");
    if (featCfg) renderCatalog(featCfg);
  }
  const ck = typeof featChoiceKind === "function" ? featChoiceKind(rule) : "";
  if ((ck === "fightingStyle" || ck === "fightingMastery") && picked.choice && typeof promptCombatOptionGrant === "function" && combatOptionGrantSpec(picked.choice)) {
    promptCombatOptionGrant(picked.choice, trigger, onDone);
  } else if (onDone) {
    onDone();
  }
}

function addFeatWithChoices(rule, picked, source = "Added in viewer", onDone = null, trigger = null) {
  update("Added " + rule.name, (next, prof) => {
    next.feats.push({
      name: rule.name,
      source,
      abilityChoice: picked.abilityChoice,
      choice: picked.choice,
      powersChoice: picked.powersChoice || [],
      multiChoice: picked.multiChoice || []
    });
    syncFeatChoiceOption(next, rule, picked.choice, picked.multiChoice);
    if (rule?.extraChoiceSpec?.kind === "classImprovement") next.classImprovementEnabled = true;
    if (picked.powersChoice?.length) {
      if (!Array.isArray(next.powers)) next.powers = [...activePowerNames(prof, next)];
      for (const pName of picked.powersChoice) {
        if (!next.powers.some(n => normalizeName(n) === normalizeName(pName))) next.powers.push(pName);
      }
    }
  });
  const ck = typeof featChoiceKind === "function" ? featChoiceKind(rule) : "";
  if ((ck === "fightingStyle" || ck === "fightingMastery") && picked.choice && typeof promptCombatOptionGrant === "function" && combatOptionGrantSpec(picked.choice)) {
    promptCombatOptionGrant(picked.choice, trigger, onDone);
  } else if (onDone) {
    onDone();
  }
}

function applyFeatChoiceUpdate(idx, rule, picked, onDone = null, trigger = null) {
  update("Updated " + rule.name + " choice", (next, prof) => {
    const target = next.feats[idx];
    if (!target) return;
    const prevChoice = target.choice || "";
    const prevMulti = Array.isArray(target.multiChoice) ? [...target.multiChoice] : [];
    const prevPowers = Array.isArray(target.powersChoice) ? [...target.powersChoice] : [];
    target.abilityChoice = picked.abilityChoice;
    target.choice = picked.choice;
    target.powersChoice = picked.powersChoice || [];
    target.multiChoice = picked.multiChoice || [];
    if (rule?.extraChoiceSpec?.kind === "classImprovement") next.classImprovementEnabled = true;
    const optListKey = _featCombatOptionListKey(rule);
    if (optListKey && Array.isArray(next[optListKey])) {
      const prevAll = [...prevMulti, ...(prevChoice ? [prevChoice] : [])].filter(Boolean);
      const nextSet = new Set([...(picked.multiChoice || []), ...(picked.choice ? [picked.choice] : [])].filter(Boolean).map(normalizeName));
      for (const oldOpt of prevAll) {
        if (!nextSet.has(normalizeName(oldOpt))) {
          const stillGranted = next.feats.some(f => (f.multiChoice || []).some(m => normalizeName(m) === normalizeName(oldOpt)) || normalizeName(f.choice) === normalizeName(oldOpt));
          if (!stillGranted) next[optListKey] = next[optListKey].filter(x => normalizeName(x) !== normalizeName(oldOpt));
        }
      }
    }
    if (prevPowers.length && Array.isArray(next.powers)) {
      const nextPowerSet = new Set((picked.powersChoice || []).map(normalizeName));
      for (const oldP of prevPowers) {
        if (!nextPowerSet.has(normalizeName(oldP))) {
          const stillGranted = next.feats.some(f => (f.powersChoice || []).some(p => normalizeName(p) === normalizeName(oldP)));
          if (!stillGranted) next.powers = next.powers.filter(p => normalizeName(p) !== normalizeName(oldP));
        }
      }
    }
    syncFeatChoiceOption(next, rule, picked.choice, picked.multiChoice);
    if (picked.powersChoice?.length) {
      if (!Array.isArray(next.powers)) next.powers = [...activePowerNames(prof, next)];
      for (const pName of picked.powersChoice) {
        if (!next.powers.some(n => normalizeName(n) === normalizeName(pName))) next.powers.push(pName);
      }
    }
  });
  const ck = typeof featChoiceKind === "function" ? featChoiceKind(rule) : "";
  if ((ck === "fightingStyle" || ck === "fightingMastery") && picked.choice && typeof promptCombatOptionGrant === "function" && combatOptionGrantSpec(picked.choice)) {
    promptCombatOptionGrant(picked.choice, trigger, onDone);
  } else if (onDone) {
    onDone();
  }
}

function renderCollections(profile, session) {
  const inventory = getElementById("carriedItemList");
  const feats = getElementById("ownedFeatList");
  const meta = getElementById("inventoryMeta");
  inventory.replaceChildren();
  feats.replaceChildren();
  if (meta) {
    meta.replaceChildren();
    const cs = carryingStats(profile, session);
    const loadTag = cs.overloaded ? " · Overloaded (0 ft)"
      : cs.overCapacity ? " · Over capacity (5 ft)"
      : cs.heavilyEncumbered ? " · Heavily encumbered (−20 ft)"
      : cs.encumbered ? " · Encumbered (−10 ft)" : "";
    const capText = cs.mode === "variant"
      ? (cs.carried + " lb (Encumbered " + cs.encumberedAt + " / Heavy " + cs.heavilyEncumberedAt + " / Max " + cs.capacity + " lb)")
      : (cs.carried + " / " + cs.capacity + " lb");
    appendText(meta, "span", "Weight: " + capText + loadTag);
    const encBtn = appendText(meta, "button", cs.mode === "variant" ? "Encumbrance: Variant" : "Encumbrance: Standard");
    encBtn.type = "button";
    encBtn.id = "encumbranceModeToggle";
    encBtn.className = "swWeaponToggle";
    encBtn.addEventListener("click", () => update("Switched encumbrance mode", next => {
      const curMode = typeof normalizeEncumbranceMode === "function"
        ? normalizeEncumbranceMode(next.encumbranceMode)
        : (next.encumbranceMode === "variant" ? "variant" : "standard");
      next.encumbranceMode = curMode === "variant" ? "standard" : "variant";
    }));
    const trackEq = typeof isEquipmentConsumptionTracked === "function" ? isEquipmentConsumptionTracked(session) : true;
    const trackBtn = appendText(meta, "button", trackEq ? "Consume gear: On" : "Consume gear: Off");
    trackBtn.type = "button";
    trackBtn.id = "equipmentConsumptionToggle";
    trackBtn.className = "swWeaponToggle";
    trackBtn.setAttribute("aria-pressed", String(trackEq));
    trackBtn.addEventListener("click", () => update(trackEq ? "Disabled equipment resource consumption" : "Enabled equipment resource consumption", next => {
      next.trackEquipmentConsumption = !(next.trackEquipmentConsumption !== false);
    }));
    if (typeof attunementStats === "function") {
      const att = attunementStats(profile, session);
      const attunedCount = (session.equipped || []).filter(it => it.attuned).length;
      const attLabel = "Attuned: " + attunedCount + " / " + (att.maxSlots ?? att.max ?? 3) + (att.modSlotDelta ? " (+" + att.modSlotDelta + " mod)" : "");
      const attBtn = appendText(meta, "button", attLabel);
      attBtn.type = "button";
      attBtn.className = "swWeaponToggle";
      attBtn.addEventListener("click", ev => {
        const list = (session.equipped || []).filter(it => it.attuned).map(it => it.name);
        showMathPopover(ev.currentTarget, "Attunement Slots", [
          ["Attuned items", list.length ? list.join(", ") : "None"],
          ["Slots used", attunedCount + " / " + (att.maxSlots ?? att.max ?? 3)],
          ["Base slots", String(att.base)],
          ["Bonus slots", att.slotDelta ? signed(att.slotDelta) : ""],
          ["Bonus mod slots", att.modSlotDelta ? signed(att.modSlotDelta) + " (does not count against max supported)" : ""],
          ["Sources", att.sources?.length ? att.sources.join(", ") : ""]
        ], "SW5e Wretched Hives: A creature can be attuned to up to " + (att.maxSlots ?? att.max ?? 3) + " enhanced items at a time.");
      });
    }
    const credWrap = appendText(meta, "label", "Credits");
    credWrap.className = "creditsLabel";
    if (typeof prependUiIcon === "function") {
      prependUiIcon(credWrap, "creditSw5e", { className: "swUiIcon--inline", hostClass: "has-ui-icon" });
    }
    const credInput = document.createElement("input");
    credInput.type = "number";
    credInput.min = "0";
    credInput.className = "creditsInput";
    credInput.value = String(session.credits || 0);
    credInput.setAttribute("aria-label", "Credits");
    credInput.addEventListener("change", () => {
      const val = Math.max(0, Math.floor(Number(credInput.value) || 0));
      update("Updated credits", next => { next.credits = val; });
    });
    credWrap.append(credInput);
  }

  const invQuery = (getElementById("inventorySearch")?.value || "").trim().toLowerCase();
  const invEquippedOnly = getElementById("inventoryEquippedOnly")?.getAttribute("aria-pressed") === "true";
  const filteredEquipped = session.equipped.filter(item => {
    if (invEquippedOnly && !item.equipped) return false;
    if (!invQuery) return true;
    const rule = itemRule(item.name, item);
    return (item.name + " " + (rule?.category || "") + " " + (rule?.classification || "") + " " + (rule?.properties || []).join(" ")).toLowerCase().includes(invQuery);
  });
  for (const item of filteredEquipped) {
    const rule = itemRule(item.name, item);
    const spec = consumableSpec(rule);
    const usesInfo = typeof consumableUsesRemaining === "function" ? consumableUsesRemaining(item, spec) : null;
    const impSpec = typeof impermeableSuitChoiceSpec === "function" ? impermeableSuitChoiceSpec(item, rule) : null;
    const itemTw = typeof resolveItemMathTweaks === "function" ? resolveItemMathTweaks(item, session, rule) : null;
    const tweakSummary = itemTw?.hasAny && typeof formatItemTweakSummary === "function" ? formatItemTweakSummary(itemTw) : "";
    const summary = [
      itemSummary(rule),
      tweakSummary && (tweakSummary + " *"),
      item.quantity > 1 && "×" + item.quantity,
      usesInfo && (usesInfo.current + "/" + usesInfo.max + " " + usesInfo.label),
      impSpec && (impSpec.selected.length ? ("Suits: " + impSpec.selected.join(", ")) : ("Choose " + impSpec.count + " environmental suit" + (impSpec.count === 1 ? "" : "s"))),
      item.attuned && "Attuned",
      item.stored ? "Stored" : (item.equipped && "Equipped")
    ].filter(Boolean).join(" · ");
    const controls = collectionRow(inventory, item.name, summary, () => showItem(item.name, item));
    if (itemTw?.hasAny && typeof controls.closest === "function") {
      const rowEl = controls.closest(".inventoryItem");
      if (rowEl) {
        rowEl.classList.add("is-adjusted");
        const titleB = typeof rowEl.querySelector === "function" ? rowEl.querySelector(".rowTrigger b") : null;
        if (titleB) {
          const mark = appendText(titleB, "span", " *");
          mark.className = "adjustedMark";
          mark.setAttribute("aria-hidden", "true");
        }
      }
    }
    if (!profile?.isStatblock && typeof openElementOverrideDialog === "function") {
      const ovLabel = itemTw?.hasAny ? "Override *" : "Override";
      const ovBtn = ownedControl(controls, ovLabel, item.name, event => {
        openElementOverrideDialog(itemTw?.storeKind || (rule?.category === "Weapon" ? "weapon" : "equipment"), item.id || item.name, item.name, event.currentTarget);
      }, undefined, "swItemOverrideBtn" + (itemTw?.hasAny ? " is-adjusted" : ""));
      ovBtn.dataset.itemOverrideId = item.id || item.name;
      ovBtn.setAttribute("aria-label", (itemTw?.hasAny ? "Edit math tweaks for " : "Tweak math for ") + item.name);
    }
    if (impSpec && typeof openImpermeableSuitPicker === "function") {
      ownedControl(controls, "Suits (" + impSpec.selected.length + "/" + impSpec.count + ")", item.name, event => openImpermeableSuitPicker(item.id, event.currentTarget));
    }
    if (spec) {
      ownedControl(controls, spec.verb, item.name, event => openConsumableDialog(item.id, event.currentTarget));
    }
    if (item.equipped || isEquippableItem(rule)) {
      const label = item.equipped ? "Unequip" : "Equip";
      ownedControl(controls, label, item.name, () => update(label === "Equip" ? "Equipped " + item.name : "Unequipped " + item.name, next => {
        const group = equipmentGroup(rule);
        if (!item.equipped && (group === "armor" || group === "shield")) {
          for (const entry of next.equipped) {
            if (equipmentGroup(itemRule(entry.name, entry)) === group) entry.equipped = false;
          }
        }
        const targetEntry = next.equipped.find(entry => entry.id === item.id);
        if (targetEntry) {
          targetEntry.equipped = !item.equipped;
          if (targetEntry.equipped) targetEntry.stored = false;
        }
        if (!item.equipped && rule?.armor === "Heavy") endRage(next);
      }));
    }
    if (item.attuned || rule?.requiresAttunement || item.enhanced || /enhanced|prototype|advanced|artifact|legendary/i.test((rule?.rarity || "") + " " + (item.name || ""))) {
      ownedControl(controls, item.attuned ? "Unattune" : "Attune", item.name, () => update((item.attuned ? "Unattuned " : "Attuned ") + item.name, next => {
        const found = next.equipped.find(entry => entry.id === item.id);
        if (found) found.attuned = !found.attuned;
      }));
    }
    ownedControl(controls, item.stored ? "Carry" : "Store", item.name, () => update((item.stored ? "Carried " : "Stored ") + item.name, next => {
      const found = next.equipped.find(entry => entry.id === item.id);
      if (found) {
        found.stored = !found.stored;
        if (found.stored) found.equipped = false;
      }
    }));
    ownedControl(controls, "+", "one more " + item.name, () => update("Added 1 " + item.name, next => {
      const found = next.equipped.find(entry => entry.id === item.id);
      if (found) found.quantity++;
    }), undefined, "qtyBtn");
    ownedControl(controls, "−", "one fewer " + item.name, () => update("Removed 1 " + item.name, next => {
      const found = next.equipped.find(entry => entry.id === item.id);
      if (!found) return;
      if (found.quantity > 1) found.quantity--;
      else next.equipped = next.equipped.filter(entry => entry.id !== item.id);
    }), undefined, "qtyBtn");
    ownedControl(controls, "Remove", item.name, () => update("Removed " + item.name, next => {
      next.equipped = next.equipped.filter(entry => entry.id !== item.id);
    }));
  }

  const spRec = typeof speciesRecord === "function" ? speciesRecord(profile?.species) : null;
  if (spRec?.choiceSpec && (Number(profile?.level) || 1) >= (Number(spRec.choiceSpec.minLevel) || 1)) {
    const spSub = session.speciesChoice ? `${spRec.choiceSpec.label}: ${session.speciesChoice}` : `Select ${spRec.choiceSpec.label}`;
    const spControls = collectionRow(feats, `${spRec.name} Trait Choice`, spSub, () => showInfo(
      spRec.name,
      [["Choice", spRec.choiceSpec.label], ["Selected", session.speciesChoice || "Not selected"]],
      spSub,
      { readOnly: true, navKey: "species:" + normalizeName(spRec.name) }
    ));
    ownedControl(spControls, session.speciesChoice ? "Edit choice" : "Choose", spRec.name, event => {
      const fakeRule = { name: spRec.name, choiceSpec: spRec.choiceSpec, attributes: [] };
      openFeatChoiceDialog(fakeRule, event.currentTarget, picked => {
        update("Updated " + spRec.name + " choice", next => {
          next.speciesChoice = picked.choice || "";
        });
      }, { choice: session.speciesChoice || "" });
    }, undefined, session.speciesChoice ? "" : "needsChoiceBtn");
  }

  const featMeta = getElementById("featMeta");
  if (featMeta) {
    const fb = typeof featBudgetStats === "function" ? featBudgetStats(profile, session) : null;
    if (fb && fb.hasBudget) {
      const bonusStr = fb.bonusCount > 0 ? (" (+" + fb.bonusCount + " bonus)") : "";
      const parts = [];
      if (fb.backgroundExpected) parts.push(fb.backgroundExpected + " background");
      if (fb.advancementExpected) {
        const clsBreak = Array.isArray(fb.asiSlotsByClass) && fb.asiSlotsByClass.length > 1
          ? (" (" + fb.asiSlotsByClass.map(c => c.className + " " + c.slots).join(", ") + ")")
          : "";
        parts.push(fb.advancementExpected + " advancement" + clsBreak);
      }
      const breakdown = parts.length ? (" · " + parts.join(" + ")) : "";
      featMeta.textContent = fb.counted + " / " + fb.expected + " feats" + bonusStr + breakdown;
    } else {
      featMeta.textContent = session.feats.length + (session.feats.length === 1 ? " feat" : " feats");
    }
  }
  const ownedFeatQuery = (getElementById("ownedFeatSearch")?.value || "").trim().toLowerCase();
  session.feats.forEach((feat, idx) => {
    if (ownedFeatQuery) {
      const fr = featRule(feat.name);
      const hay = (feat.name + " " + (feat.choice || "") + " " + (feat.abilityChoice || "") + " " + (fr?.rules || "")).toLowerCase();
      if (!hay.includes(ownedFeatQuery)) return;
    }
    const rule = featRule(feat.name);
    const sub = [
      feat.source || featSummary(rule),
      feat.abilityChoice && "+1 " + feat.abilityChoice,
      feat.choice,
      feat.multiChoice?.length && feat.multiChoice.join(", "),
      feat.powersChoice?.length && feat.powersChoice.join(", ")
    ].filter(Boolean).join(" · ");
    const controls = collectionRow(feats, feat.name, sub, () => showFeat(feat.name, feat));
    if (featNeedsChoice(rule)) {
      const incomplete = typeof isFeatChoiceIncomplete === "function"
        ? isFeatChoiceIncomplete(feat, rule, profile, session)
        : !Boolean(feat.choice || feat.powersChoice?.length || (featAbilityOptions(rule).length > 1 && feat.abilityChoice));
      const hasVal = !incomplete;
      const choiceBtn = ownedControl(controls, hasVal ? "Edit choice" : "Choose", feat.name, event => {
        if (typeof resolveRuleElementChoices === "function") {
          resolveRuleElementChoices({ kind: "feat", name: feat.name, instanceIndex: idx }, { trigger: event.currentTarget, forceEdit: true });
        } else {
          openFeatChoiceDialog(rule, event.currentTarget, picked => {
            applyFeatChoiceUpdate(idx, rule, picked, null, event.currentTarget);
          }, feat);
        }
      }, undefined, hasVal ? "" : "needsChoiceBtn");
      if (!hasVal) choiceBtn.setAttribute("aria-label", "Choose for " + feat.name + " (selection required)");
    }
    ownedControl(controls, "Remove", feat.name, () => update("Removed " + feat.name, next => {
      const removed = next.feats.splice(idx, 1)[0];
      const remListKey = _featCombatOptionListKey(featRule(removed?.name));
      if (remListKey && Array.isArray(next[remListKey])) {
        const oldOpts = [...(removed.multiChoice || []), ...(removed.choice ? [removed.choice] : [])].filter(Boolean);
        for (const oldOpt of oldOpts) {
          const stillGranted = next.feats.some(f => (f.multiChoice || []).some(m => normalizeName(m) === normalizeName(oldOpt)) || normalizeName(f.choice) === normalizeName(oldOpt));
          if (!stillGranted) next[remListKey] = next[remListKey].filter(x => normalizeName(x) !== normalizeName(oldOpt));
        }
      }
      if (removed?.powersChoice?.length && Array.isArray(next.powers)) {
        for (const oldP of removed.powersChoice) {
          const stillGranted = next.feats.some(f => (f.powersChoice || []).some(p => normalizeName(p) === normalizeName(oldP)));
          if (!stillGranted) next.powers = next.powers.filter(p => normalizeName(p) !== normalizeName(oldP));
        }
      }
      if (featRule(removed?.name)?.extraChoiceSpec?.kind === "classImprovement" && !next.feats.some(f => featRule(f.name)?.extraChoiceSpec?.kind === "classImprovement")) {
        next.classImprovementEnabled = false;
      }
    }));
  });

  const invCount = getElementById("inventoryTabCount");
  if (invCount) invCount.textContent = String(session.equipped.length);
  const featCount = getElementById("featTabCount");
  if (featCount) featCount.textContent = String(session.feats.length);
  if (!session.equipped.length) appendText(inventory, "p", "No items carried.").className = "muted";
  if (!session.feats.length) appendText(feats, "p", "No feats selected.").className = "muted";
  for (const config of managerDefinitions) {
    if (getElementById(config.key + "Catalog").open) renderCatalog(config);
  }
}

function _catalogSearchText(key, row) {
  if (row._searchText === undefined) {
    row._searchText = (row.name + " " + categoryOf(key, row) + " " + (row.classification || "") + " " + (row.properties || row.prerequisite || "")).toLowerCase();
  }
  return row._searchText;
}

function renderCatalog(config) {
  const run = () => _renderCatalogInner(config);
  if (typeof withEffectCache === "function") return withEffectCache(run);
  return run();
}

function _renderCatalogInner(config) {
  const {key} = config;
  const search = getElementById(key + "Search").value.trim().toLowerCase();
  const category = config.category || (getElementById(key + "Category")?.value || "");
  const sort = getElementById(key + "Sort").value;
  const owned = app.character.session[config.owner];
  const ownedSet = new Set(owned.map(record => record.name));
  const has = name => ownedSet.has(name);
  const names = (a, b) => a.name.localeCompare(b.name);
  const comparators = {
    "name-alpha": (a, b) => names(a, b),
    "name-desc": (a, b) => names(b, a),
    category: (a, b) => categoryOf(key, a).localeCompare(categoryOf(key, b)) || names(a, b),
    "price-asc": (a, b) => (a.cost || Infinity) - (b.cost || Infinity) || names(a, b),
    "price-desc": (a, b) => (b.cost || 0) - (a.cost || 0) || names(a, b),
    weight: (a, b) => (Number(a.weight) || Infinity) - (Number(b.weight) || Infinity) || names(a, b),
    level: (a, b) => (Number(a.prerequisite?.match(/\d+(?=\w* level)/i)?.[0]) || 0) -
      (Number(b.prerequisite?.match(/\d+(?=\w* level)/i)?.[0]) || 0) || names(a, b),
    owned: (a, b) => Number(has(b.name)) - Number(has(a.name)) || names(a, b)
  };
  const {profile, session} = app.character;
  const availOnly = key === "feat" && getElementById("featAvailableOnly")?.getAttribute("aria-pressed") === "true";
  const asiOnly = key === "feat" && getElementById("featAsiOnly")?.getAttribute("aria-pressed") === "true";

  const fb = key === "feat" && typeof featBudgetStats === "function" ? featBudgetStats(profile, session) : null;
  const remainingFeatBudget = (fb && fb.hasBudget && fb.expected > 0)
    ? Math.max(0, fb.expected - fb.counted)
    : Infinity;

  // Precompute feat prerequisites & prerequisite chains ONCE per item in O(N) instead of O(N log N) inside sort()
  const prereqMap = key === "feat" && typeof checkFeatPrerequisite === "function" ? new Map() : null;
  const getFeatPrereq = row => {
    if (!prereqMap) return {met: true, reason: ""};
    let res = prereqMap.get(row.name);
    if (!res) {
      res = checkFeatPrerequisite(profile, session, row);
      prereqMap.set(row.name, res);
    }
    return res;
  };
  const chainMap = key === "feat" && typeof resolvePrerequisiteChain === "function" ? new Map() : null;
  const getFeatChain = row => {
    if (!chainMap || has(row.name) || getFeatPrereq(row).met) return null;
    if (!chainMap.has(row.name)) {
      chainMap.set(row.name, resolvePrerequisiteChain("feat", row.name, profile, session, { remainingBudget: remainingFeatBudget }));
    }
    return chainMap.get(row.name);
  };

  const baseResults = config.source.filter(row => {
    if (category && categoryOf(key, row) !== category) return false;
    if (asiOnly && !(row.attributes && row.attributes.length)) return false;
    if (search && !_catalogSearchText(key, row).includes(search)) return false;
    if (availOnly && !has(row.name) && !getFeatPrereq(row).met && !getFeatChain(row)?.canAutoUnlock) return false;
    return true;
  });
  const cmp = comparators[sort] || names;
  const results = key === "feat"
    ? baseResults.sort((a, b) => {
        if (sort === "name") {
          const aOk = has(a.name) || getFeatPrereq(a).met || Boolean(getFeatChain(a)?.canAutoUnlock);
          const bOk = has(b.name) || getFeatPrereq(b).met || Boolean(getFeatChain(b)?.canAutoUnlock);
          if (aOk !== bOk) return Number(bOk) - Number(aOk);
        }
        return cmp(a, b);
      })
    : baseResults.sort(cmp);
  const pages = Math.max(1, Math.ceil(results.length / managerPageSize));
  config.page = clamp(config.page || 0, 0, pages - 1);
  const start = config.page * managerPageSize;
  if (key === "item") {
    const creditsEl = getElementById("itemCatalogCredits");
    if (creditsEl) {
      const balance = Number.isFinite(session?.credits) && session.credits > 0 ? session.credits : 0;
      creditsEl.replaceChildren();
      if (typeof prependUiIcon === "function") {
        prependUiIcon(creditsEl, "creditSw5e", { className: "swUiIcon--inline", hostClass: "has-ui-icon" });
      }
      const valSpan = document.createElement("span");
      valSpan.textContent = balance.toLocaleString() + " credits";
      creditsEl.append(valSpan);
      creditsEl.setAttribute("aria-label", "Available credits: " + balance.toLocaleString());
    }
  }
  const root = getElementById(config.results);
  root.replaceChildren();
  let showedLockedHeader = false;
  for (const row of results.slice(start, start + managerPageSize)) {
    const present = has(row.name);
    const prereq = getFeatPrereq(row);
    const chain = key === "feat" ? getFeatChain(row) : null;
    const canAutoUnlock = Boolean(chain && chain.canAutoUnlock);
    if (key === "feat" && !present && !prereq.met && !canAutoUnlock && sort === "name" && !showedLockedHeader) {
      showedLockedHeader = true;
      appendText(root, "h3", "Prerequisites Not Met");
    }
    const statusReason = (!present && !prereq.met) ? (chain?.reason || prereq.reason) : "";
    const summaryText = key === "item"
      ? itemSummary(row)
      : [statusReason, categoryOf("feat", row)].filter(Boolean).join(" · ");
    const controls = collectionRow(root, row.name, summaryText,
      () => key === "item" ? showItem(row.name) : showFeat(row.name));
    const repeatable = key === "feat" && isRepeatableFeat(row);
    const ownedCount = key === "feat" ? (session.feats || []).filter(f => normalizeName(f.name) === normalizeName(row.name)).length : 0;
    const atMaxRepeats = Boolean(row.maxCount && ownedCount >= row.maxCount);
    const ownedBlocked = key === "feat" && ((present && !repeatable) || atMaxRepeats);
    const prereqBlocked = key === "feat" && !present && !prereq.met && !canAutoUnlock;
    const disabled = ownedBlocked || prereqBlocked;
    if (key === "item") {
      const buyState = itemPurchaseState(row, session.credits);
      if (buyState.showBuy) {
        const buyBtn = appendText(controls, "button", buyState.label);
        buyBtn.type = "button";
        buyBtn.className = "catalogBuyBtn";
        buyBtn.setAttribute("aria-label", "Buy " + row.name + " for " + buyState.cost.toLocaleString() + " credits");
        buyBtn.disabled = !buyState.affordable;
        if (!buyState.affordable) buyBtn.title = buyState.disabledReason;
        buyBtn.addEventListener("click", () => {
          const liveCredits = Number.isFinite(app.character?.session?.credits) ? app.character.session.credits : 0;
          const liveBuy = itemPurchaseState(row, liveCredits);
          if (!liveBuy.showBuy || !liveBuy.affordable) return;
          update("Bought " + row.name + " (" + liveBuy.cost.toLocaleString() + " cr)", next => {
            applyItemPurchase(next, row);
          });
        });
      }
    }
    const label = ownedBlocked ? "Owned" : canAutoUnlock ? "Add + Prereq" : prereqBlocked ? "Locked" : (present && key === "item" ? "Add another" : "Add");
    const button = ownedControl(controls, label, row.name, event => {
      if (key === "item") {
        update("Added " + row.name, next => {
          addEquipmentEntry(next, row.name);
        });
      } else if (canAutoUnlock) {
        openFeatChoiceDialog(row, event.currentTarget, picked => {
          addFeatChain(row, chain, picked, "Added in viewer", null, event.currentTarget);
        });
      } else {
        openFeatChoiceDialog(row, event.currentTarget, picked => {
          addFeatWithChoices(row, picked, "Added in viewer", null, event.currentTarget);
        });
      }
    });
    button.disabled = disabled;
    if (prereqBlocked) button.title = statusReason;
  }
  getElementById(key + "PageStatus").textContent = results.length ?
    "Showing " + (start + 1) + "–" + Math.min(start + managerPageSize, results.length) + " of " + results.length + " (page " + (config.page + 1) + "/" + pages + ")" : "0 matches";
  const titleCase = key === "item" ? "Item" : "Feat";
  getElementById(key + "Pages").hidden = pages < 2;
  getElementById("previous" + titleCase + "Page").disabled = config.page === 0;
  getElementById("next" + titleCase + "Page").disabled = config.page === pages - 1;
  getElementById(config.feedback).hidden = !notice;
  getElementById(config.notice).textContent = notice;
  getElementById(config.undo).disabled = !app.history.length;
}

function wireCollections() {
  for (const config of managerDefinitions) {
    const {key} = config;
    const cap = key === "item" ? "Item" : "Feat";
    const dialog = getElementById(key + "Catalog");
    const filter = getElementById(key + "Category");
    const chipWrap = getElementById(key + "CategoryChips");
    const search = getElementById(key + "Search");
    const sort = getElementById(key + "Sort");
    const getCategories = () => [...new Set(config.source.map(entry => categoryOf(key, entry)))].filter(Boolean).sort();
    config.category = "";
    const syncCategoryFilter = () => {
      const cats = getCategories();
      if (filter && filter.options.length <= 1 && cats.length) {
        for (const category of cats) filter.add(new Option(category, category));
      }
      return cats;
    };
    const renderItemChips = () => {
      const cats = syncCategoryFilter();
      if (!chipWrap) return;
      chipWrap.replaceChildren();
      for (const cat of ["", ...cats]) {
        const btn = appendText(chipWrap, "button", cat || "All");
        btn.type = "button";
        btn.className = "pickerChip";
        btn.setAttribute("aria-pressed", String(config.category === cat));
        btn.addEventListener("click", () => {
          config.category = cat;
          config.page = 0;
          renderItemChips();
          renderCatalog(config);
        });
      }
    };
    syncCategoryFilter();
    if (chipWrap) renderItemChips();
    if (key === "feat") {
      for (const toggleId of ["featAvailableOnly", "featAsiOnly"]) {
        getElementById(toggleId)?.addEventListener("click", ev => {
          const b = ev.currentTarget;
          b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
          config.page = 0;
          renderCatalog(config);
        });
      }
    }
    let _catalogTrigger = null;
    getElementById("open" + cap + "Catalog").addEventListener("click", event => {
      _catalogTrigger = event?.currentTarget || getElementById("open" + cap + "Catalog");
      const openNow = () => {
        search.value = "";
        config.category = "";
        config.page = 0;
        if (chipWrap) renderItemChips();
        if (key === "feat") {
          for (const toggleId of ["featAvailableOnly", "featAsiOnly"]) {
            getElementById(toggleId)?.setAttribute("aria-pressed", "false");
          }
        }
        if (!dialog.open) dialog.showModal();
        renderCatalog(config);
        search.focus();
      };
      if (key === "item" && typeof SW5E_EQUIPMENT === "undefined" && typeof ensureLazyCatalogs === "function") {
        ensureLazyCatalogs(["equipment"]).then(openNow).catch(openNow);
        return;
      }
      if (key === "feat" && typeof SW5E_FEATS === "undefined" && typeof ensureLazyCatalogs === "function") {
        ensureLazyCatalogs(["feats"]).then(openNow).catch(openNow);
        return;
      }
      openNow();
    });
    wireDialogDismissal(dialog, getElementById("close" + cap + "Catalog"));
    dialog?.addEventListener("close", () => {
      const trig = _catalogTrigger;
      _catalogTrigger = null;
      const fallback = getElementById("open" + cap + "Catalog") || null;
      if (typeof restoreDialogFocus === "function") restoreDialogFocus(trig, fallback);
      else (trig || fallback)?.focus?.({ preventScroll: true });
    });
    const onSearchInput = typeof _debounceFn === "function"
      ? _debounceFn(() => { config.page = 0; renderCatalog(config); }, 120)
      : () => { config.page = 0; renderCatalog(config); };
    search?.addEventListener("input", onSearchInput);
    for (const control of [filter, sort].filter(Boolean)) {
      control.addEventListener("change", () => {
        config.page = 0;
        renderCatalog(config);
      });
    }
    for (const [direction, delta] of [["previous", -1], ["next", 1]]) {
      getElementById(direction + cap + "Page").addEventListener("click", () => {
        config.page += delta;
        renderCatalog(config);
        getElementById(key + "CatalogResults").scrollTop = 0;
      });
    }
    getElementById(config.undo).addEventListener("click", undo);
  }

  const onColSearch = typeof _debounceFn === "function"
    ? _debounceFn(() => { if (app.character) withEffectCache(() => renderCollections(app.character.profile, app.character.session)); }, 120)
    : () => { if (app.character) renderCollections(app.character.profile, app.character.session); };
  getElementById("inventorySearch")?.addEventListener("input", onColSearch);
  getElementById("inventoryEquippedOnly")?.addEventListener("click", ev => {
    const b = ev.currentTarget;
    b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
    if (app.character) withEffectCache(() => renderCollections(app.character.profile, app.character.session));
  });
  getElementById("ownedFeatSearch")?.addEventListener("input", onColSearch);
}
