const managerDefinitions = [
 {key: "item", get source() { return typeof SW5E_EQUIPMENT !== "undefined" ? SW5E_EQUIPMENT : []; }, owner: "equipped", ownedRoot: "carriedItemList", results: "itemCatalogList", feedback: "catalogFeedback", notice: "catalogNotice", undo: "catalogUndo"},
 {key: "feat", get source() { return typeof SW5E_FEATS !== "undefined" ? SW5E_FEATS : []; }, owner: "feats", ownedRoot: "ownedFeatList", results: "featCatalogList", feedback: "featCatalogFeedback", notice: "featCatalogNotice", undo: "featCatalogUndo"}
];
const managerPageSize = 20;
const categoryOf = (key, row) => key === "item" ? formatCategory(row.category) : (row.source === "PHB" || row.source === "Player's Handbook") ? "Core" : "Expanded";
const currency = cost => Number.isFinite(cost) && cost > 0 ? cost.toLocaleString() + " credits" : "";
const ITEM_SHOP_PRICE_PRESETS = Object.freeze([0.5, 1, 1.25, 1.5, 2]);
const ITEM_SHOP_PRICE_MIN_PCT = 1;
const ITEM_SHOP_PRICE_MAX_PCT = 1000;
function normalizeItemShopPriceMultiplier(value) {
 const n = Number(value);
 if (!Number.isFinite(n) || n <= 0) return 1;
 const clamped = Math.min(ITEM_SHOP_PRICE_MAX_PCT / 100, Math.max(ITEM_SHOP_PRICE_MIN_PCT / 100, n));
 return Math.round(clamped * 10000) / 10000;
}
function parseItemShopPricePercent(raw) {
 const text = String(raw ?? "").trim().replace(/%$/, "").trim();
 if (!text) return null;
 const n = Number(text);
 if (!Number.isFinite(n) || n <= 0) return null;
 const clampedPct = Math.min(ITEM_SHOP_PRICE_MAX_PCT, Math.max(ITEM_SHOP_PRICE_MIN_PCT, n));
 return normalizeItemShopPriceMultiplier(clampedPct / 100);
}
function effectiveItemCost(row, priceMultiplier = 1) {
 const baseCost = (row && Number.isFinite(row.cost) && row.cost > 0) ? row.cost : 0;
 if (!baseCost) return 0;
 const mult = normalizeItemShopPriceMultiplier(priceMultiplier);
 if (mult === 1) return baseCost;
 return Math.max(1, Math.round(baseCost * mult));
}
function formatItemShopMultiplier(priceMultiplier = 1) {
 const mult = normalizeItemShopPriceMultiplier(priceMultiplier);
 return Number(mult.toFixed(2)).toString() + "\u00d7";
}
function itemPurchaseState(row, credits, priceMultiplier = 1) {
 const cost = effectiveItemCost(row, priceMultiplier);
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
  disabledReason: affordable ? "" : ("Need " + shortfall.toLocaleString() + " more cr")
 };
}
function addEquipmentEntry(next, rowName) {
 if (!next || !rowName) return;
 if (!Array.isArray(next.equipped)) next.equipped = [];
 const current = next.equipped.find(entry => entry.name === rowName);
 if (current) current.quantity++;
 else next.equipped.push({id: newID(), name: rowName, quantity: 1, equipped: false, damageBonus: 0, attackBonus: 0});
}
function appendMissingAmmoNote(message, session, rule) {
 const ammoNote = weaponMissingAmmoNotice(session, rule);
 return ammoNote ? (message + " · " + ammoNote) : message;
}
function isCatalogAddAndEquipEligible(rule) {
 if (!rule) return false;
 const group = equipmentGroup(rule);
 return group === "weapon" || group === "armor" || group === "shield" || group === "focus";
}
function equipEquipmentEntry(next, targetEntry, rule = null) {
 if (!next || !targetEntry) return { entry: null, unequippedNames: [] };
 if (!Array.isArray(next.equipped)) next.equipped = [];
 const resolvedRule = rule || (typeof itemRule === "function" ? itemRule(targetEntry.name, targetEntry) : null);
 const group = equipmentGroup(resolvedRule);
 const unequippedNames = [];
 const singleActiveGroup = group === "armor" || group === "shield" || group === "focus";
 if (singleActiveGroup) {
  for (const entry of next.equipped) {
   if (!entry || entry === targetEntry || (targetEntry.id != null && entry.id === targetEntry.id) || !entry.equipped) continue;
   const entryRule = typeof itemRule === "function" ? itemRule(entry.name, entry) : null;
   if (equipmentGroup(entryRule) === group) {
    setItemEquippedQty(entry, 0);
    if (entry.name) unequippedNames.push(entry.name);
   }
  }
 }
 setItemEquippedQty(targetEntry, singleActiveGroup ? 1 : Math.max(1, itemEquippedQty(targetEntry) || 1));
 if (resolvedRule?.armor === "Heavy" && typeof endRage === "function") endRage(next);
 return { entry: targetEntry, unequippedNames };
}
function addAndEquipEquipmentEntry(next, rowName, rule = null) {
 if (!next || !rowName) return { entry: null, unequippedNames: [] };
 if (!Array.isArray(next.equipped)) next.equipped = [];
 let targetEntry = next.equipped.find(entry => entry.name === rowName);
 if (targetEntry) {
  targetEntry.quantity = Math.max(1, Number(targetEntry.quantity) || 1) + 1;
 } else {
  targetEntry = { id: newID(), name: rowName, quantity: 1, equipped: false, damageBonus: 0, attackBonus: 0 };
  next.equipped.push(targetEntry);
 }
 return equipEquipmentEntry(next, targetEntry, rule);
}
function resolveEquipSwapConflicts(session, itemOrRule, opts = {}) {
 const list = Array.isArray(session?.equipped) ? session.equipped : [];
 if (!itemOrRule || !list.length) return [];
 const rule = (itemOrRule.category || itemOrRule.armor || itemOrRule.castingFocus)
  ? itemOrRule
  : (typeof itemRule === "function" ? itemRule(itemOrRule.name, itemOrRule) : null);
 const group = equipmentGroup(rule);
 if (group !== "armor" && group !== "shield" && group !== "focus") return [];
 const excludeId = opts.excludeItemId !== undefined ? opts.excludeItemId : (itemOrRule.id || null);
 return list.filter(entry => {
  if (!entry || !entry.equipped) return false;
  if (excludeId != null && entry.id === excludeId) return false;
  const entryRule = typeof itemRule === "function" ? itemRule(entry.name, entry) : null;
  return equipmentGroup(entryRule) === group;
 });
}
function confirmEquipWithSwaps({ session, itemName, rule, excludeItemId = null, trigger = null, confirmLabel = "Equip & unequip", onConfirm } = {}) {
 const finish = typeof onConfirm === "function" ? onConfirm : () => {};
 const conflicts = resolveEquipSwapConflicts(session, rule || { name: itemName, id: excludeItemId }, { excludeItemId });
 if (!conflicts.length || typeof document === "undefined" || typeof createModalFrame !== "function") { finish(conflicts); return { prompted: false, conflicts }; }
 const group = equipmentGroup(rule), groupLabel = group === "shield" ? "shield" : (group === "armor" ? "armor" : (group === "focus" ? "casting focus" : "gear"));
 const { dialog, form, body, confirm } = createModalFrame("Replace equipped " + groupLabel + "?", trigger || null, { size: "compact", fallbackFocus: trigger || null });
 dialog.id = "equipSwapConfirmDialog"; dialog.dataset.dialogKind = "equipSwapConfirm";
 if (typeof bindDialogPlaySurfaceContext === "function") bindDialogPlaySurfaceContext(dialog);
 const notice = document.createElement("div"); notice.className = "equipSwapNotice";
 const conflictNames = conflicts.map(e => e.name).filter(Boolean);
 const lead = appendText(notice, "p", conflictNames.length === 1 ? ("Equipping " + itemName + " will unequip " + conflictNames[0] + ".") : ("Equipping " + itemName + " will unequip:"));
 lead.className = "equipSwapLead";
 if (conflictNames.length > 1) { const ul = document.createElement("ul"); ul.className = "equipSwapList"; for (const nm of conflictNames) appendText(ul, "li", nm); notice.append(ul); }
 if (rule?.armor === "Heavy" && session?.rage) { const rn = appendText(notice, "p", "Equipping heavy armor will also end active Rage."); rn.className = "equipSwapSubNote"; }
 body.append(notice); confirm.textContent = confirmLabel || "Equip & unequip";
 form.addEventListener("submit", ev => { ev.preventDefault(); dialog.close(); finish(conflicts); });
 dialog.showModal();
 return { prompted: true, conflicts, dialog };
}
function applyItemPurchase(next, row, priceMultiplier = 1) {
 const state = itemPurchaseState(row, next?.credits, priceMultiplier);
 if (!state.showBuy || !state.affordable) return false;
 addEquipmentEntry(next, row.name);
 next.credits = Math.max(0, (Number.isFinite(next.credits) ? next.credits : 0) - state.cost);
 return true;
}
function applyCreditDelta(session, rawAmount, mode = "add") {
 if (!session || typeof session !== "object") {
  return { ok: false, applied: 0, prev: 0, next: 0, clamped: false, notice: "" };
 }
 const prev = Number.isFinite(session.credits) && session.credits > 0 ? Math.floor(session.credits) : 0;
 const parsed = Number(String(rawAmount ?? "").trim());
 const amount = Number.isFinite(parsed) ? Math.floor(parsed) : 0;
 if (amount <= 0) {
  return { ok: false, applied: 0, prev, next: prev, clamped: false, notice: "" };
 }
 if (mode === "spend") {
  if (prev <= 0) {
   return { ok: false, applied: 0, prev: 0, next: 0, clamped: true, notice: "" };
  }
  const next = Math.max(0, prev - amount);
  const applied = prev - next;
  const clamped = amount > prev;
  session.credits = next;
  const notice = clamped
   ? ("Spent " + applied.toLocaleString() + " cr (floored at 0 cr)")
   : ("Spent " + applied.toLocaleString() + " cr (total " + next.toLocaleString() + " cr)");
  return { ok: true, applied, prev, next, clamped, notice };
 }
 const next = prev + amount;
 session.credits = next;
 return {
  ok: true,
  applied: amount,
  prev,
  next,
  clamped: false,
  notice: "Added " + amount.toLocaleString() + " cr (total " + next.toLocaleString() + " cr)"
 };
}
const cleanClassification = cls => { const h = humanizeEnum(cls); return h && !/^(unknown|none)$/i.test(h) ? h : ""; };
const armorTierLabel = rule => (rule?.armor && !/^(unknown|none)$/i.test(rule.armor)) ? rule.armor : "";
const isEquippableItem = rule => {
 if (!rule) return false;
 if (rule.castingFocus && typeof rule.castingFocus === "object") return true;
 if (equipmentGroup(rule) === "focus") return true;
 if (rule.category === "Ammunition" || rule.category === "Explosive" || rule.category === "Medical" || rule.category === "Spice" || rule.category === "AlcoholicBeverage" || rule.category === "Kit" || rule.category === "Tool") return false;
 if (rule.category === "Weapon" || rule.category === "Armor" || rule.armor === "Shield") return true;
 if (rule.category === "WeaponOrArmorAccessory" || rule.category === "Clothing") return true;
 if (Array.isArray(rule.effects) && rule.effects.some(e => e && e.when?.carried !== true && !(e.type === "containerRule" && e.requiresEquipped !== true))) return true;
 return false;
};
const itemSummary = (rule, priceMultiplier = 1, opts = {}) => {
 if (!rule) return "Imported item";
 const mult = normalizeItemShopPriceMultiplier(priceMultiplier);
 const baseCost = (Number.isFinite(rule.cost) && rule.cost > 0) ? rule.cost : 0;
 const effCost = effectiveItemCost(rule, mult);
 const priceText = effCost > 0
  ? (mult !== 1
    ? (effCost.toLocaleString() + " credits (base " + baseCost.toLocaleString() + ")")
    : currency(baseCost))
  : "";
 const omitCategory = Boolean(opts && opts.omitCategory);
 return [omitCategory ? "" : formatCategory(rule.category), cleanClassification(rule.classification) || armorTierLabel(rule), priceText, rule.weight && rule.weight !== "0" && rule.weight + " lb"].filter(Boolean).join(" · ");
};
const featSummary = rule => rule ? [categoryOf("feat", rule), rule.prerequisite].filter(Boolean).join(" · ") : "Custom feat";
function buildPropertyChips(properties, category, detailHost, propertyOverrides = null) {
 const list = (properties || []).filter(p => p && p !== "—");
 if (!list.length) return "";
 const { illumination: illuminationOverride, strengthReq: strengthReqOverride } = _normalizePropertyOverrides(propertyOverrides);
 const wrap = document.createElement("div");
 wrap.className = "swPropChips";
 let activeProp = "";
 const buttons = [];
 for (const prop of list) {
  const displayProp = prop.charAt(0).toUpperCase() + prop.slice(1);
  const pRule = propertyRule(prop, category);
  const luminousOverride = illuminationOverride && (pRule?.effects || []).some(e => e.type === "weaponRule" && e.kind === "illumination");
  if (luminousOverride && illuminationOverride.suppress) continue;
  if (!pRule) {
   const span = appendText(wrap, "span", displayProp);
   span.className = "swPropTag";
   continue;
  }
  const strOvInfo = _resolveStrengthPropertyOverride(pRule, strengthReqOverride);
  const chipLabel = strOvInfo ? strOvInfo.effectiveLabel : displayProp;
  const btn = appendText(wrap, "button", chipLabel);
  btn.type = "button";
  btn.className = strOvInfo ? "swPropChip is-adjusted" : "swPropChip";
  btn.setAttribute("aria-pressed", "false");
  btn.addEventListener("click", () => {
   const same = activeProp === prop;
   activeProp = same ? "" : prop;
   for (const b of buttons) b.setAttribute("aria-pressed", String(b === btn && !same));
   detailHost.replaceChildren();
   detailHost.hidden = same;
   if (!same) {
    const heading = strOvInfo
     ? strOvInfo.effectiveLabel
     : (displayProp.toLowerCase().startsWith(pRule.name.toLowerCase())
       ? displayProp
       : pRule.name + " (" + displayProp + ")");
    appendText(detailHost, "b", heading);
    if (strOvInfo) {
     appendText(detailHost, "p", strOvInfo.mathLine + (strOvInfo.sourcesText ? " \u00B7 " + strOvInfo.sourcesText : ""));
    }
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
 const actorProfile = opts?.profile || app.character?.profile || null;
 const actorSession = opts?.session || app.character?.session || null;
 const stats = item && actorProfile && actorSession && weaponStats(actorProfile, item, Boolean(actorSession.rage), actorSession);
 const propCategory = rule?.armor === "Shield" ? "Shield" : (rule?.castingFocus ? "Focus" : (rule?.category || ""));
 const removedOnDetach = (item?.detached && stats?.weaponProperties?.interlocking?.removesProperties)
  ? new Set(stats.weaponProperties.interlocking.removesProperties.map(normalizeName))
  : null;
 const rawDisplayProps = (stats?.effectiveProperties?.length ? stats.effectiveProperties : rule?.properties) || [];
 const displayProps = rawDisplayProps.filter(p => !removedOnDetach || !removedOnDetach.has(normalizeName(parsePropertySpec(p).name)));
 const itemPropOverrides = stats
  ? { ...(stats.propertyOverrides || {}), ...(stats.weaponProperties?.light ? { illumination: stats.weaponProperties.light } : {}) }
  : null;
 const propValue = typeof document !== "undefined" && displayProps.length
  ? renderEquipmentPropertyLinks(displayProps, {
      category: propCategory,
      rec: rule,
      itemName: name,
      itemId: item?.id || "",
      propertyOverrides: itemPropOverrides,
      profile: actorProfile,
      session: actorSession,
      push: true
    })
  : displayProps.join(", ");
 const displayClass = rule?.baseClassification || rule?.classification;
 const displayCost = rule?.baseCost ?? rule?.cost;
 const displayWeight = rule?.baseWeight ?? rule?.weight;
 const displaySource = rule?.baseSource || rule?.source;
 const itemTw = (item && actorSession)
  ? resolveItemMathTweaks(item, actorSession, rule)
  : null;
 const itemTweakSum = itemTw?.hasAny ? formatItemTweakSummary(itemTw) : "";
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
    : (formatWeaponToHitDisplay(stats)) + " to hit") + (stats.proficient ? "" : " (not proficient)") + (stats.hasManualOverride ? " *" : "")],
  ["Damage", stats ? (damageNotation(stats) + (stats.hasManualOverride ? " *" : "")) : (rule?.dice && rule.die ? rule.dice + "d" + rule.die + " " + (rule.damage || "").toLowerCase() : "")],
  ["Loaded ammo", stats?.loadedAmmo || ""],
  ["Enhancement", stats?.activeEnhancements?.length ? stats.activeEnhancements.map(e => e.name + " (" + [e.damageBonus ? "+" + e.damageBonus + " dmg" : "", e.grantedLabel || "", e.duration || ""].filter(Boolean).join(", ") + ")").join("; ") : ""],
  ["Applied poison", stats?.activePoisons?.length ? stats.activePoisons.map(p => p.name + " (DC " + p.saveDC + " " + p.saveAbility + " · " + p.damage + (p.shotsMax > 0 ? (" · " + p.shotsRemaining + "/" + p.shotsMax + " shots") : "") + ")").join("; ") : ""],
  ["Armor Class", acFactVal],
  ["Item tweaks", itemTweakSum ? (itemTweakSum + " *") : ""],
  ["Properties", propValue],
  ["Cost", currency(displayCost)],
  ["Weight", Number(displayWeight) > 0 ? displayWeight + " lb" : ""],
  ["Source", formatSourceBook(displaySource)]
 ], rule?.description || "", {
  push: opts?.push,
  returnTo: opts?.returnTo || null,
  trigger: opts?.trigger || null,
  navKey: "equipment:" + normalizeName(name),
  ruleKind: rule?.category === "Weapon" ? "weapon" : "equipment",
  ruleKey: item?.id || name,
  ownedItemId: (item && item.id && actorSession && !actorProfile?.isStatblock && Array.isArray(actorSession.equipped) && actorSession.equipped.some(e => e && e.id === item.id)) ? String(item.id) : "",
  fromInventory: Boolean(opts?.fromInventory)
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
 const { selectionList: selList, powersChoice: pwrList } = dedupeFeatSubPicks(selection);
 const selVal = (selList.length && typeof document !== "undefined")
  ? renderSourceLinks(selList.map(s => ({ label: s, source: s })), { push: true, profile, session })
  : selList.join(", ");
 const pwrVal = (pwrList.length && typeof document !== "undefined")
  ? renderSourceLinks(pwrList.map(p => ({ label: p, source: { kind: "power", name: p } })), { push: true, profile, session })
  : pwrList.join(", ");
 showInfo(name, [
  ["Kind", "Feat"],
  ["Category", rule ? categoryOf("feat", rule) : ""],
  ["Selected via", formatSelectionProvenanceLabel(selection?.source)],
  ["Ability choice", selection?.abilityChoice],
  ["Selection", selVal],
  ["Chosen powers", pwrVal],
  ["Prerequisite", rule?.prerequisite],
  ["Source", formatSourceBook(rule?.source)]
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
function setInventoryItemStored(item, stored) {
 if (!item) return;
 const nextStored = Boolean(stored);
 update((nextStored ? "Stored " + item.name + " off-person" : "Carried " + item.name + " on-person"), next => {
  const found = next.equipped.find(entry => entry.id === item.id);
  if (found) {
   found.stored = nextStored;
   if (found.stored) {
    found.equipped = false;
    unassignItemFromContainer(next, found.id);
   }
  }
 });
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
 return Boolean((featChoiceKind(rule)) || rule.choiceSpec);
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
 const ck = featChoiceKind(rule);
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
  const spec = companionNatureSpec(optName);
  if (spec) return `Prerequisite: ${spec.prerequisite}. ${spec.summary}`;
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
 return resolvePrerequisiteChain(kind, targetName, profile, session, opts);
}
function openFeatChoiceDialog(rule, trigger, onConfirm, existing = null) {
 if (isActorBuildLocked()) return;
 const abOpts = featAbilityOptions(rule);
 const choiceKind = featChoiceKind(rule);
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
  if ((["fightingStyle", "fightingMastery", "lightsaberForm", "maneuver"].includes(choiceKind) || ["fightingStyle", "fightingMastery", "lightsaberForm", "maneuver"].includes(extraSpec?.kind)) && typeof SW5E_MANEUVERS === "undefined") {
   needLazy.push("combatOptions");
  }
  if ((choiceKind === "class" || extraSpec?.kind === "class") && typeof SW5E_CLASSES === "undefined") {
   needLazy.push("classes");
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
 const _scores = (_prof && _sess) ? effectiveScores(_prof, _sess) : {};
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
      ownedNames: [...(_prof ? activePowerNames(_prof, _sess) : []), ...chosenPowers.filter(Boolean)],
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
 if (isActorBuildLocked()) return;
 if (!rule || !chainRes || !Array.isArray(chainRes.chain) || !chainRes.chain.length) {
  return addFeatWithChoices(rule, picked, source, onDone, trigger);
 }
 const noticeTxt = chainRes.unlockNotice || (formatPrerequisiteChainNotice(chainRes));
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
    rules: prRule ? (prRule.rules || prRule.description || prRule.summary || "") : "",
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
   rules: rule.rules || rule.description || rule.summary || "",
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
 const ck = featChoiceKind(rule);
 if ((ck === "fightingStyle" || ck === "fightingMastery") && picked.choice && typeof promptCombatOptionGrant === "function" && combatOptionGrantSpec(picked.choice)) {
  promptCombatOptionGrant(picked.choice, trigger, onDone);
 } else if (onDone) {
  onDone();
 }
}
function addFeatWithChoices(rule, picked, source = "Added in viewer", onDone = null, trigger = null) {
 if (isActorBuildLocked()) return;
 update("Added " + rule.name, (next, prof) => {
  next.feats.push({
   name: rule.name,
   source,
   rules: rule.rules || rule.description || rule.summary || "",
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
 const ck = featChoiceKind(rule);
 if ((ck === "fightingStyle" || ck === "fightingMastery") && picked.choice && typeof promptCombatOptionGrant === "function" && combatOptionGrantSpec(picked.choice)) {
  promptCombatOptionGrant(picked.choice, trigger, onDone);
 } else if (onDone) {
  onDone();
 }
}
function applyFeatChoiceUpdate(idx, rule, picked, onDone = null, trigger = null) {
 if (isActorBuildLocked()) return;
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
 const ck = featChoiceKind(rule);
 if ((ck === "fightingStyle" || ck === "fightingMastery") && picked.choice && typeof promptCombatOptionGrant === "function" && combatOptionGrantSpec(picked.choice)) {
  promptCombatOptionGrant(picked.choice, trigger, onDone);
 } else if (onDone) {
  onDone();
 }
}
const _invOverflowState = {
 menuEl: null,
 triggerEl: null,
 itemId: "",
 docClick: null,
 docKey: null,
 winResize: null,
 winScroll: null
};
function closeInventoryOverflowMenu(opts = null) {
 if (!_invOverflowState.menuEl) return;
 if (_invOverflowState.docClick) document.removeEventListener("click", _invOverflowState.docClick);
 if (_invOverflowState.docKey) document.removeEventListener("keydown", _invOverflowState.docKey, true);
 if (_invOverflowState.winResize) window.removeEventListener("resize", _invOverflowState.winResize);
 if (_invOverflowState.winScroll) window.removeEventListener("scroll", _invOverflowState.winScroll, true);
 const prevTrigger = _invOverflowState.triggerEl;
 const menuEl = _invOverflowState.menuEl;
 _invOverflowState.menuEl = null;
 _invOverflowState.triggerEl = null;
 _invOverflowState.itemId = "";
 _invOverflowState.docClick = null;
 _invOverflowState.docKey = null;
 _invOverflowState.winResize = null;
 _invOverflowState.winScroll = null;
 if (prevTrigger && typeof prevTrigger.setAttribute === "function") {
  prevTrigger.setAttribute("aria-expanded", "false");
 }
 if (menuEl && typeof menuEl.remove === "function") menuEl.remove();
 if (opts?.restoreFocus && prevTrigger) {
  const fallback = getElementById("inventorySearch") || getElementById("carriedItemList");
  if (typeof restoreDialogFocus === "function") restoreDialogFocus(prevTrigger, fallback);
  else if (typeof prevTrigger.focus === "function") prevTrigger.focus();
 }
}
function _invContainerCompLabel(comp, totalComps) {
 if (!comp || totalComps <= 1) return "";
 if (comp.kind === "hiddenPocket") return "Hidden pocket";
 if (comp.kind === "bulkStorage") return "Main";
 if (comp.kind === "ammoSlot") return "Ammo slots";
 if (comp.kind === "weaponHolster") return "Holster";
 return "Pocket " + (comp.pocketIndex + 1);
}
function _invFormatCompOccupancy(comp, occ) {
 if (!comp || !occ) return "";
 if (occ.maxPockets !== null && comp.kind !== "ammoSlot") {
  const base = occ.usedPockets + " / " + occ.maxPockets + (occ.maxPockets === 1 ? " pocket" : " pockets");
  return occ.maxWeightLb !== null ? (base + " (" + occ.usedWeightLb + " / " + occ.maxWeightLb + " lb)") : base;
 }
 if (occ.maxAmmoSlots !== null) {
  return occ.usedAmmoSlots + " / " + occ.maxAmmoSlots + " ammo slots";
 }
 if (occ.maxWeightLb !== null) {
  return occ.usedWeightLb + " / " + occ.maxWeightLb + " lb";
 }
 return occ.children.length + (occ.children.length === 1 ? " item" : " items");
}
function _invFormatCompConstraints(comp) {
 if (!comp) return "";
 const parts = [];
 if (comp.maxItemWeightLb !== null) {
  parts.push((comp.maxItemWeightExclusive ? "< " : "≤ ") + comp.maxItemWeightLb + " lb/item");
 }
 if (comp.ammoFamily) {
  const fams = [comp.ammoFamily, ...(comp.alternateAmmo || []).map(a => a.ammoFamily)].filter(Boolean);
  parts.push(fams.join(" / "));
 } else if (comp.allowedCategories?.length) {
  parts.push(comp.allowedCategories.join(", ") + " only");
 }
 if (comp.hiddenInvestigationDc !== null) {
  parts.push("DC " + comp.hiddenInvestigationDc + " Investigation");
 }
 return parts.join(" · ");
}
function formatInventoryContainerSummary(item, session) {
 if (!item || typeof item !== "object" || item.stored === true) return "";
 const comps = containerCompartments(item);
 if (!comps.length) return "";
 const activeList = activeContainers(session);
 const active = activeList.find(c => c.containerId && c.containerId === item.id);
 if (!active) return "Equip to use pockets";
 const occ = containerOccupancy(item, session);
 if (comps.length === 1) {
  return _invFormatCompOccupancy(comps[0], occ.compartments[0]);
 }
 return occ.compartments.map((co, i) => {
  const lbl = _invContainerCompLabel(comps[i], comps.length);
  return (lbl ? (lbl + ": ") : "") + _invFormatCompOccupancy(comps[i], co);
 }).join(" · ");
}
function formatInventoryItemContainerLabel(item, session) {
 if (!item || typeof item !== "object" || item.stored === true || !item.containerId) return "";
 const list = session?.equipped || [];
 const parent = list.find(e => e && e.id === item.containerId);
 if (!parent) return "";
 const comps = containerCompartments(parent);
 const pIdx = Number.isInteger(item.pocketIndex) && item.pocketIndex >= 0 && item.pocketIndex < comps.length ? item.pocketIndex : 0;
 const comp = comps[pIdx] || comps[0] || null;
 const parts = [];
 if (comps.length > 1) {
  const lbl = _invContainerCompLabel(comp, comps.length);
  if (lbl) parts.push(lbl);
 }
 const byId = new Map(list.filter(e => e && e.id).map(e => [e.id, e]));
 let ancestorStored = parent.stored === true;
 const seen = new Set([item.id, parent.id].filter(Boolean));
 for (let cur = parent.containerId; cur && !ancestorStored;) {
  if (seen.has(cur)) break;
  seen.add(cur);
  const anc = byId.get(cur);
  if (!anc) break;
  if (anc.stored === true) { ancestorStored = true; break; }
  cur = anc.containerId;
 }
 if (ancestorStored) parts.push("stored off-person");
 else if (comp?.requiresEquipped && !(parent.equipped === true && !(parent.equippedQty != null && Number(parent.equippedQty) <= 0))) parts.push("unequipped");
 return "In " + parent.name + (parts.length ? (" (" + parts.join(", ") + ")") : "");
}
function openContainerPickerModal(itemId, trigger) {
 if (!app.character) return;
 const { session } = app.character;
 const item = (session?.equipped || []).find(i => i && i.id === itemId);
 if (!item || item.stored === true) return;
 const containers = (session.equipped || []).filter(c => c && c.id && c.id !== item.id && c.stored !== true && containerCompartments(c).length > 0);
 if (!containers.length && !item.containerId) return;
 const { dialog, form, body, confirm } = createModalFrame("Container placement · " + item.name, trigger, { size: "reading" });
 confirm.textContent = "Save placement";
 const intro = appendText(body, "p", "Place " + item.name + " in an on-person container pocket or carry it loose. On-person containers still count toward carried weight unless exempted by the container — use Store off-person to drop carried weight.");
 intro.className = "muted";
 const statusEl = appendText(body, "p", "");
 statusEl.className = "muted";
 const listEl = appendText(body, "div", "");
 listEl.className = "directChips has-summaries";
 let selected = item.containerId ? { containerId: item.containerId, pocketIndex: Number.isInteger(item.pocketIndex) && item.pocketIndex >= 0 ? item.pocketIndex : 0 } : null;
 const describeSelected = () => {
  if (!selected) return "Selected: On person (loose)";
  const par = containers.find(c => c.id === selected.containerId);
  if (!par) return "Selected: On person (loose)";
  const comps = containerCompartments(par);
  const comp = comps[selected.pocketIndex] || comps[0];
  const lbl = _invContainerCompLabel(comp, comps.length);
  return "Selected: " + par.name + (lbl ? (" · " + lbl) : "");
 };
 const renderOptions = () => {
  statusEl.textContent = describeSelected();
  listEl.replaceChildren();
  const looseBtn = document.createElement("button");
  looseBtn.type = "button";
  looseBtn.dataset.containerTarget = "loose";
  looseBtn.setAttribute("aria-pressed", String(selected === null));
  appendText(looseBtn, "span", "On person (loose)").className = "pickerChipLabel";
  appendText(looseBtn, "span", "Carried on your character outside any container").className = "pickerRowSub";
  looseBtn.addEventListener("click", () => {
   selected = null;
   renderOptions();
  });
  listEl.append(looseBtn);
  for (const cItem of containers) {
   const comps = containerCompartments(cItem);
   for (const comp of comps) {
    const fit = canPlaceItemInContainer(item, cItem, session, comp.pocketIndex);
    const occ = containerOccupancy(cItem, session, comp.pocketIndex).compartments[0];
    const occText = _invFormatCompOccupancy(comp, occ);
    const constraintText = _invFormatCompConstraints(comp);
    const isCurrent = Boolean(selected && selected.containerId === cItem.id && selected.pocketIndex === comp.pocketIndex);
    const compLbl = _invContainerCompLabel(comp, comps.length);
    const title = cItem.name + (compLbl ? (" · " + compLbl) : "");
    const subParts = [occText, constraintText].filter(Boolean);
    if (!fit.ok) subParts.push("Unavailable: " + fit.reason);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.containerId = String(cItem.id);
    btn.dataset.pocketIndex = String(comp.pocketIndex);
    btn.setAttribute("aria-pressed", String(isCurrent));
    if (!fit.ok && !isCurrent) btn.disabled = true;
    appendText(btn, "span", title).className = "pickerChipLabel";
    appendText(btn, "span", subParts.join(" · ")).className = "pickerRowSub";
    btn.addEventListener("click", () => {
     if (!fit.ok) return;
     selected = { containerId: cItem.id, pocketIndex: comp.pocketIndex };
     renderOptions();
    });
    listEl.append(btn);
   }
  }
 };
 renderOptions();
 form.addEventListener("submit", ev => {
  ev.preventDefault();
  dialog.close();
  const prevId = item.containerId || "";
  const prevIdx = Number.isInteger(item.pocketIndex) && item.pocketIndex >= 0 ? item.pocketIndex : 0;
  if (!selected) {
   if (!prevId) return;
   const prevParent = (session.equipped || []).find(e => e && e.id === prevId);
   update("Removed " + item.name + (prevParent ? (" from " + prevParent.name) : " from container"), next => {
    unassignItemFromContainer(next, item.id);
   });
   return;
  }
  if (selected.containerId === prevId && selected.pocketIndex === prevIdx) return;
  const par = containers.find(c => c.id === selected.containerId);
  const parName = par ? par.name : "container";
  update("Placed " + item.name + " in " + parName, next => {
   assignItemToContainer(next, item.id, selected.containerId, selected.pocketIndex);
  });
 });
 dialog.showModal();
}
function buildInventoryOverflowActions(item, rule, impSpec, itemTw, profile, triggerBtn, session = null) {
 const buildLocked = isActorBuildLocked();
 const actions = [];
 if (!buildLocked && !profile?.isStatblock && typeof openElementOverrideDialog === "function") {
  const ovLabel = itemTw?.hasAny ? "Override *" : "Override";
  actions.push({
   id: "override",
   label: ovLabel,
   ariaLabel: (itemTw?.hasAny ? "Edit math tweaks for " : "Tweak math for ") + item.name,
   className: "invOverflowItem swItemOverrideBtn" + (itemTw?.hasAny ? " is-adjusted" : ""),
   dataAttr: { itemOverrideId: String(item.id || item.name) },
   onSelect: () => {
    openElementOverrideDialog(
     itemTw?.storeKind || (rule?.category === "Weapon" ? "weapon" : "equipment"),
     item.id || item.name,
     item.name,
     triggerBtn
    );
   }
  });
 }
 if (!buildLocked && impSpec && typeof openImpermeableSuitPicker === "function") {
  const suitsLabel = "Suits (" + impSpec.selected.length + "/" + impSpec.count + ")";
  actions.push({
   id: "suits",
   label: suitsLabel,
   ariaLabel: suitsLabel + " " + item.name,
   className: "invOverflowItem",
   onSelect: () => openImpermeableSuitPicker(item.id, triggerBtn)
  });
 }
 if (item.attuned || rule?.requiresAttunement || item.enhanced || /enhanced|prototype|advanced|artifact|legendary/i.test((rule?.rarity || "") + " " + (item.name || ""))) {
  const attLabel = item.attuned ? "Unattune" : "Attune";
  actions.push({
   id: "attune",
   label: attLabel,
   ariaLabel: attLabel + " " + item.name,
   className: "invOverflowItem",
   restoreFocusAfter: true,
   onSelect: () => update((item.attuned ? "Unattuned " : "Attuned ") + item.name, next => {
    const found = next.equipped.find(entry => entry.id === item.id);
    if (found) found.attuned = !found.attuned;
   })
  });
 }
 if (!item.stored && session && Array.isArray(session.equipped)) {
  const hasOtherContainers = session.equipped.some(c => c && c.id && c.id !== item.id && c.stored !== true && containerCompartments(c).length > 0);
  const parentContainer = item.containerId ? session.equipped.find(e => e && e.id === item.containerId) : null;
  if (hasOtherContainers || parentContainer) {
   const placeLabel = parentContainer ? "Move container" : "Place in container";
   actions.push({
    id: "container",
    label: placeLabel,
    ariaLabel: placeLabel + " for " + item.name,
    className: "invOverflowItem",
    onSelect: () => openContainerPickerModal(item.id, triggerBtn)
   });
  }
  if (parentContainer) {
   const removeLabel = "Remove from " + parentContainer.name;
   actions.push({
    id: "unassignContainer",
    label: removeLabel,
    ariaLabel: "Remove " + item.name + " from " + parentContainer.name,
    className: "invOverflowItem",
    restoreFocusAfter: true,
    onSelect: () => update("Removed " + item.name + " from " + parentContainer.name, next => {
     unassignItemFromContainer(next, item.id);
    })
   });
  }
 }
 const storeLabel = item.stored ? "Carry on-person" : "Store off-person";
 actions.push({
  id: "store",
  label: storeLabel,
  ariaLabel: item.stored ? ("Carry " + item.name + " on-person (adds to carried weight)") : ("Store " + item.name + " off-person (drops carried weight)"),
  className: "invOverflowItem",
  restoreFocusAfter: true,
  onSelect: () => setInventoryItemStored(item, !item.stored)
 });
 if (!buildLocked) {
  actions.push({ separator: true });
  actions.push({
   id: "remove",
   label: "Remove",
   ariaLabel: "Remove " + item.name,
   className: "invOverflowItem invOverflowItem--danger",
   restoreFocusToList: true,
   onSelect: () => update("Removed " + item.name, next => {
    next.equipped = next.equipped.filter(entry => entry.id !== item.id);
   })
  });
 }
 return actions;
}
function openInventoryOverflowMenu(triggerBtn, item, actions, focusMode = "first") {
 if (_invOverflowState.triggerEl === triggerBtn && _invOverflowState.menuEl) {
  closeInventoryOverflowMenu({ restoreFocus: true });
  return;
 }
 closeInventoryOverflowMenu();
 const menuEl = document.createElement("div");
 menuEl.id = "invOverflowMenu";
 menuEl.className = "invOverflowMenu";
 menuEl.setAttribute("role", "menu");
 menuEl.setAttribute("aria-label", "Actions for " + item.name);
 const itemKey = String(item.id || item.name);
 menuEl.dataset.itemId = itemKey;
 const menuButtons = [];
 for (const act of actions) {
  if (act.separator) {
   const hr = document.createElement("hr");
   hr.className = "invOverflowDivider";
   hr.setAttribute("role", "separator");
   menuEl.append(hr);
   continue;
  }
  const btn = appendText(menuEl, "button", act.label);
  btn.type = "button";
  btn.className = act.className || "invOverflowItem";
  btn.setAttribute("role", "menuitem");
  btn.setAttribute("tabindex", "-1");
  btn.setAttribute("aria-label", act.ariaLabel || (act.label + " " + item.name));
  if (act.dataAttr) {
   for (const [k, v] of Object.entries(act.dataAttr)) btn.dataset[k] = v;
  }
  btn.addEventListener("click", event => {
   event.stopPropagation();
   closeInventoryOverflowMenu();
   act.onSelect();
   if (act.restoreFocusAfter) {
    const listEl = getElementById("carriedItemList");
    const freshBtn = listEl ? [...listEl.querySelectorAll(".invOverflowBtn")].find(b => b.dataset.itemId === itemKey) : null;
    const fallback = getElementById("inventorySearch") || listEl;
    if (typeof restoreDialogFocus === "function") restoreDialogFocus(freshBtn, fallback);
    else if (freshBtn && typeof freshBtn.focus === "function") freshBtn.focus();
   } else if (act.restoreFocusToList) {
    const listEl = getElementById("carriedItemList");
    const nextTarget = listEl?.querySelector(".invOverflowBtn") || getElementById("inventorySearch") || listEl;
    if (typeof restoreDialogFocus === "function") restoreDialogFocus(nextTarget, getElementById("inventorySearch"));
    else if (nextTarget && typeof nextTarget.focus === "function") nextTarget.focus();
   }
  });
  menuButtons.push(btn);
 }
 document.body.append(menuEl);
 const tr = triggerBtn.getBoundingClientRect();
 const mr = menuEl.getBoundingClientRect();
 const vw = document.documentElement.clientWidth || window.innerWidth || 1280;
 const vh = document.documentElement.clientHeight || window.innerHeight || 900;
 const margin = 12;
 let left = tr.right - mr.width;
 if (left + mr.width > vw - margin) left = vw - margin - mr.width;
 if (left < margin) left = margin;
 let top = tr.bottom + 6;
 if (top + mr.height > vh - margin && tr.top - 6 - mr.height >= margin) {
  top = tr.top - mr.height - 6;
 } else if (top + mr.height > vh - margin) {
  top = Math.max(margin, vh - margin - mr.height);
 }
 menuEl.style.left = Math.round(left) + "px";
 menuEl.style.top = Math.round(top) + "px";
 menuEl.style.maxHeight = Math.max(160, Math.floor(vh - top - margin)) + "px";
 triggerBtn.setAttribute("aria-expanded", "true");
 menuEl.addEventListener("keydown", event => {
  if (event.key === "Escape") {
   event.preventDefault();
   event.stopPropagation();
   closeInventoryOverflowMenu({ restoreFocus: true });
   return;
  }
  if (event.key === "Tab") {
   closeInventoryOverflowMenu({ restoreFocus: true });
   return;
  }
  if (!menuButtons.length) return;
  const idx = menuButtons.indexOf(document.activeElement);
  if (event.key === "ArrowDown") {
   event.preventDefault();
   menuButtons[(idx + 1 + menuButtons.length) % menuButtons.length].focus();
  } else if (event.key === "ArrowUp") {
   event.preventDefault();
   menuButtons[(idx - 1 + menuButtons.length) % menuButtons.length].focus();
  } else if (event.key === "Home") {
   event.preventDefault();
   menuButtons[0].focus();
  } else if (event.key === "End") {
   event.preventDefault();
   menuButtons[menuButtons.length - 1].focus();
  }
 });
 const docClick = event => {
  if (!menuEl.contains(event.target) && event.target !== triggerBtn && !triggerBtn.contains(event.target)) {
   closeInventoryOverflowMenu();
  }
 };
 const docKey = event => {
  if (event.key === "Escape" && _invOverflowState.menuEl === menuEl) {
   event.preventDefault();
   event.stopPropagation();
   closeInventoryOverflowMenu({ restoreFocus: true });
  }
 };
 const winResize = () => closeInventoryOverflowMenu();
 const openScrollY = window.scrollY;
 const openScrollX = window.scrollX;
 const winScroll = event => {
  if (event.target && menuEl.contains(event.target)) return;
  const isWindowScroll = !event.target || event.target === window || event.target === document || event.target === document.documentElement || event.target === document.body;
  if (isWindowScroll && Math.abs(window.scrollY - openScrollY) < 4 && Math.abs(window.scrollX - openScrollX) < 4) return;
  closeInventoryOverflowMenu();
 };
 _invOverflowState.menuEl = menuEl;
 _invOverflowState.triggerEl = triggerBtn;
 _invOverflowState.itemId = itemKey;
 _invOverflowState.docClick = docClick;
 _invOverflowState.docKey = docKey;
 _invOverflowState.winResize = winResize;
 _invOverflowState.winScroll = winScroll;
 document.addEventListener("click", docClick);
 document.addEventListener("keydown", docKey, true);
 window.addEventListener("resize", winResize);
 if (typeof requestAnimationFrame === "function") {
  requestAnimationFrame(() => {
   if (_invOverflowState.menuEl === menuEl && _invOverflowState.winScroll === winScroll) {
    window.addEventListener("scroll", winScroll, true);
   }
  });
 } else {
  window.addEventListener("scroll", winScroll, true);
 }
 if (focusMode && menuButtons.length) {
  (focusMode === "last" ? menuButtons[menuButtons.length - 1] : menuButtons[0]).focus({ preventScroll: true });
 }
}
var INVENTORY_GROUP_ORDER = Object.freeze([
 "Weapons",
 "Armor & Shields",
 "Ammunition",
 "Medical & Consumables",
 "Explosives",
 "Tools & Kits",
 "Adventuring Gear",
 "Other"
]);
const INVENTORY_GROUP_BY_TAXONOMY_TOP = Object.freeze({
 "Weapons": "Weapons",
 "Armor": "Armor & Shields",
 "Ammunition": "Ammunition",
 "Medical": "Medical & Consumables",
 "Consumables": "Medical & Consumables",
 "Explosives": "Explosives",
 "Tools & Kits": "Tools & Kits",
 "Adventuring Gear": "Adventuring Gear",
 "Other": "Other"
});
function resolveInventoryItemGroup(item, rule = null) {
 const target = rule || item?.customRule || item;
 const path = typeof resolveItemTaxonomyPath === "function" ? resolveItemTaxonomyPath(target) : ["Other"];
 const top = Array.isArray(path) && path.length ? path[0] : "Other";
 const mapped = INVENTORY_GROUP_BY_TAXONOMY_TOP[top];
 if (mapped && mapped !== "Other") return mapped;
 if (typeof consumableSpec === "function" && target && consumableSpec(target)) {
  return "Medical & Consumables";
 }
 return "Other";
}
function groupInventoryItems(items, resolveRuleFn = null) {
 const buckets = new Map();
 for (const label of INVENTORY_GROUP_ORDER) buckets.set(label, []);
 const getRule = typeof resolveRuleFn === "function"
  ? resolveRuleFn
  : (it => (typeof itemRule === "function" ? itemRule(it.name, it) : null));
 for (const item of (Array.isArray(items) ? items : [])) {
  if (!item || typeof item !== "object") continue;
  const rule = getRule(item);
  const groupLabel = resolveInventoryItemGroup(item, rule);
  const bucket = buckets.get(groupLabel) || buckets.get("Other");
  bucket.push({ item, rule, group: groupLabel });
 }
 const groups = [];
 for (const label of INVENTORY_GROUP_ORDER) {
  const entries = buckets.get(label);
  if (entries && entries.length) groups.push({ label, items: entries });
 }
 return groups;
}
function renderInventoryLoadoutStrip(inventoryEl, profile, session) {
if (!inventoryEl || !inventoryEl.parentElement) return null;
let strip = getElementById("inventoryLoadoutStrip");
if (!strip) {
strip = document.createElement("div");
strip.id = "inventoryLoadoutStrip";
strip.className = "invLoadoutStrip";
strip.setAttribute("role", "region");
strip.setAttribute("aria-label", "Active equipment limits");
inventoryEl.parentElement.insertBefore(strip, inventoryEl);
}
strip.replaceChildren();
const sum = equipmentLimitsSummary(profile, session);
const att = attunementStats(profile, session);
const linkEquip = (name, itemObj = null) => {
if (!name) return "None";
if (typeof createRuleLink === "function") return createRuleLink(name, { kind: "equipment", name, itemId: itemObj?.id || undefined }, { profile, session });
return name;
};
const linkList = (items, formatSuffix = null) => {
if (!Array.isArray(items) || !items.length) return "None";
if (typeof createRuleLink !== "function") return items.map(it => it.name + (formatSuffix ? formatSuffix(it) : "")).join(", ");
const wrap = document.createElement("span");
items.forEach((it, idx) => {
if (idx > 0) wrap.append(document.createTextNode(", "));
wrap.append(createRuleLink(it.name, { kind: "equipment", name: it.name, itemId: it.id || undefined }, { profile, session }));
const suf = formatSuffix ? formatSuffix(it) : "";
if (suf) wrap.append(document.createTextNode(suf));
});
return wrap;
};
const linkSources = srcs => {
if (!Array.isArray(srcs) || !srcs.length) return "";
if (typeof createRuleLink !== "function") return srcs.map(s => (typeof s === "string" ? s : (s?.name || ""))).filter(Boolean).join(", ");
const wrap = document.createElement("span");
let count = 0;
for (const s of srcs) {
const label = typeof s === "string" ? s : (s?.name || s?.detail || "");
if (!label) continue;
if (count++ > 0) wrap.append(document.createTextNode(", "));
if (typeof s === "object" && s?.kind) {
wrap.append(createRuleLink(label, s, { profile, session }));
} else if (typeof _linkTextSources === "function") {
const linked = _linkTextSources(label, profile, session);
wrap.append(typeof linked === "string" ? document.createTextNode(linked) : linked);
} else {
wrap.append(document.createTextNode(label));
}
}
return count ? wrap : "";
};
const addChip = (slotKey, label, tone, onClick) => {
const btn = appendText(strip, "button", label);
btn.type = "button";
btn.className = "swWeaponToggle invLoadoutChip" + (tone === "attention" ? " is-attention" : (tone === "active" ? " is-active" : ""));
btn.dataset.limitSlot = slotKey;
btn.addEventListener("click", ev => onClick(ev.currentTarget));
return btn;
};
const arm = sum.armor;
const armLabel = arm.equipped
? ("Armor: " + arm.name + (arm.nonproficient ? " (Nonproficient)" : ""))
: "Armor: None";
const armTone = !arm.equipped ? "neutral" : (arm.nonproficient ? "attention" : "active");
addChip("armor", armLabel, armTone, trigger => {
showMathPopover(trigger, "Equipped Armor", [
["Equipped", arm.equipped ? linkEquip(arm.name, arm.item) : "None"],
["Armor tier", arm.tier || ""],
["Base AC", arm.ac || ""],
["Proficiency", arm.equipped ? (arm.nonproficient ? "Not proficient (disadvantage on Strength/Dexterity rolls; cannot cast powers)" : "Proficient") : ""],
["Limit", (arm.equipped ? "1" : "0") + " / " + arm.max + " suit worn"]
], "SW5e Player's Handbook: You can wear only one suit of armor at a time.");
});
const sh = sum.shield;
let shSuffix = "";
if (sh.equipped) {
if (sh.suppressed) shSuffix = " (Suppressed)";
else if (sh.sizeBlocked) shSuffix = " (Size blocked)";
else if (sh.anchored) shSuffix = " (Anchored)";
else if (sh.nonproficient) shSuffix = " (Nonproficient)";
else if (sh.bonus > 0) shSuffix = " (+" + sh.bonus + ")";
}
const shLabel = sh.equipped ? ("Shield: " + sh.name + shSuffix) : "Shield: None";
const shTone = !sh.equipped ? "neutral" : ((sh.suppressed || sh.sizeBlocked || sh.nonproficient) ? "attention" : "active");
addChip("shield", shLabel, shTone, trigger => {
const mountText = !sh.equipped ? "" : (sh.mount === "forearm" ? "Forearm-mounted (0 hands)" : ("Handheld (" + sh.handsUsed + (sh.handsUsed === 1 ? " hand)" : " hands)")));
const statusText = !sh.equipped ? ""
: sh.suppressed ? ("Suppressed (" + (sh.suppressedReason || "Hand full") + ") · +0 AC")
: sh.sizeBlocked ? (sh.sizeBlockedReason || "Blocked by size · +0 AC")
: sh.anchored ? "Anchored (deployed cover · +0 shield AC)"
: sh.nonproficient ? "Not proficient (disadvantage on Strength/Dexterity rolls; cannot cast powers)"
: ("Active (+" + sh.bonus + " AC)");
showMathPopover(trigger, "Equipped Shield", [
["Equipped", sh.equipped ? linkEquip(sh.name, sh.item) : "None"],
["Shield tier", sh.tier || ""],
["Mount", mountText],
["Status", statusText],
["Limit", (sh.equipped ? "1" : "0") + " / " + sh.max + " shield equipped"]
], "SW5e Player's Handbook: Light shields strap to your forearm (0 hands), but grant no AC bonus while all hands are full or while wielding a heavy weapon.");
});
const hnd = sum.hands;
const handsBaseLabel = hnd.bypassed
 ? ("Hands: " + hnd.used + " (Bypassed)*")
 : ("Hands: " + hnd.used + "/" + hnd.capacity + (hnd.overridden ? "*" : "") + (hnd.overCapacity ? " (Over)" : (hnd.full ? " (Full)" : "")));
const handsTone = hnd.bypassed ? "neutral" : ((hnd.overCapacity || hnd.full) ? "attention" : (hnd.used > 0 ? "active" : "neutral"));
const handsChip = addChip("hands", handsBaseLabel, handsTone, trigger => {
const capText = hnd.bypassed
 ? (hnd.used + " used (no hand limit)")
 : (hnd.used + " / " + hnd.capacity + " used (" + hnd.free + " free)" + (hnd.overrideValue !== null ? " · RAW " + hnd.rawCapacity : ""));
const limitStatusText = hnd.bypassed
 ? "Bypassed (house rule)"
 : (hnd.overrideValue !== null ? ("Override: " + hnd.overrideValue + " hands (RAW " + hnd.rawCapacity + ")") : "Enforce RAW");
const hasCharHandOverride = Boolean(session && ((session.ignoreHandLimits !== null && session.ignoreHandLimits !== undefined) || (session.handCapacityOverride !== null && session.handCapacityOverride !== undefined)));
const popoverActions = [];
if (hasCharHandOverride) {
 popoverActions.push({
  label: "Reset hand override",
  cls: "swActionUseBtn",
  onClick: () => {
   update("Reset character hand-limit overrides", next => {
    next.ignoreHandLimits = null;
    next.handCapacityOverride = null;
   });
  }
 });
} else if (hnd.bypassed) {
 popoverActions.push({
  label: "Disable global bypass",
  cls: "swActionUseBtn",
  onClick: () => {
   setGlobalRules({ ignoreHandLimits: false }, { label: "Disabled global hand-limit bypass" });
  }
 });
}
showMathPopover(trigger, "Hands & Held Gear", [
["Hand limits", limitStatusText],
["Hand capacity", capText],
["Extra hands", hnd.extraHands > 0 ? ("+" + hnd.extraHands + " (base " + hnd.base + ")") : ""],
["Active-hand rule", hnd.maxActiveHands ? ("Up to " + hnd.maxActiveHands + " hands can act simultaneously per turn") : ""],
["Capacity sources", linkSources(hnd.sources)],
["Held items", linkList(hnd.heldItems, it => " (" + it.handsUsed + (it.handsUsed === 1 ? " hand" : " hands") + (it.holdingOneHand ? ", held in 1H" : "") + (it.equippedQty > 1 ? ", ×" + it.equippedQty : "") + ")")],
["Forearm-mounted (0 hands)", hnd.forearmItems.length ? linkList(hnd.forearmItems) : "None"]
], "Tracks hands occupied by equipped weapons, handheld shields, and handheld casting focuses. Forearm-mounted gear uses 0 hands.", popoverActions);
});
if (handsChip && hnd.overridden) {
 handsChip.classList.add("is-adjusted");
 handsChip.dataset.handOverride = hnd.bypassed ? "bypassed" : "capacity";
}
const foc = sum.focus;
let techFocusExemptReason = foc.techFocusExemptReason || "";
let missingTechFocus = Boolean(foc.missingTechFocus);
if (missingTechFocus && !foc.equipped) {
const knownTech = knownPowerRecords(profile, "Tech", session);
if (knownTech.length > 0 && knownTech.every(p => {
const isInnateOnly = Boolean(p.isInnateAtWill || p.innateOnly || areCastOptionsInnateOnly(powerCastOptions(profile, session, p)));
const st = castingFocusStatus(profile, session, p, isInnateOnly ? { isInnateOnly: true } : {});
return Boolean(st && !st.blocked);
})) {
missingTechFocus = false;
techFocusExemptReason = "innate";
}
}
const focLabel = foc.equipped
? ("Focus: " + foc.name)
: (missingTechFocus ? "Focus: None (Tech needed)" : (techFocusExemptReason ? "Focus: None (Exempt)" : "Focus: None"));
const focTone = foc.equipped ? "active" : (missingTechFocus ? "attention" : "neutral");
addChip("focus", focLabel, focTone, trigger => {
const domLabel = foc.domain ? (foc.domain[0].toUpperCase() + foc.domain.slice(1) + "casting") : "";
const mountLabel = foc.mount === "forearm" ? "Forearm-mounted (0 hands)" : (foc.mount === "hand" ? "Handheld (1 hand)" : "");
const techFocusNote = missingTechFocus
? "No tech focus equipped (a wristpad is required for tech powers)"
: (foc.hasTech
? (foc.equipped && foc.domain === "tech"
? "Tech focus ready"
: (techFocusExemptReason === "droid"
? "Not required — droid biology exempts techcasting from needing a wristpad"
: (techFocusExemptReason === "no-focus-required"
? "Not required — active feature, trait, or innate power waives the tech focus requirement"
: (techFocusExemptReason === "innate"
? "Not required — innate tech powers do not require a wristpad"
: "Tech focus ready"))))
: "");
showMathPopover(trigger, "Casting Focus", [
["Equipped", foc.equipped ? linkEquip(foc.name, foc.item) : "None"],
["Domain", domLabel],
["Mount", mountLabel],
["Techcasting", techFocusNote],
["Limit", (foc.equipped ? "1" : "0") + " / " + foc.max + " active casting focus"]
], "SW5e Player's Handbook: You can keep one casting focus active at a time. Forearm wristpads use 0 hands; handheld focus generators use 1 hand.");
});
const attMax = att.maxSlots ?? att.max ?? sum.attunement.max ?? 3;
const attUsed = sum.attunement.used;
const attLabel = "Attuned: " + attUsed + " / " + attMax + (att.modSlotDelta ? " (+" + att.modSlotDelta + " mod)" : "");
const attTone = sum.attunement.overCapacity ? "attention" : (attUsed > 0 ? "active" : "neutral");
addChip("attunement", attLabel, attTone, trigger => {
showMathPopover(trigger, "Attunement Slots", [
["Attuned items", sum.attunement.items.length ? linkList(sum.attunement.items) : "None"],
["Slots used", attUsed + " / " + attMax],
["Base slots", String(att.base ?? 3)],
["Bonus slots", att.slotDelta ? signed(att.slotDelta) : ""],
["Bonus mod slots", att.modSlotDelta ? signed(att.modSlotDelta) + " (does not count against max supported)" : ""],
["Sources", linkSources(att.sources)]
], "SW5e Wretched Hives: A creature can be attuned to up to " + attMax + " enhanced items at a time.");
});
return strip;
}
let _invMobileSettingsOpen = false;
function renderCollections(profile, session) {
 closeInventoryOverflowMenu();
 const buildLocked = isActorBuildLocked();
 const openItemBtn = getElementById("openItemCatalog");
 const openFeatBtn = getElementById("openFeatCatalog");
 if (openItemBtn) openItemBtn.hidden = buildLocked;
 if (openFeatBtn) openFeatBtn.hidden = buildLocked;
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
const weightSpan = appendText(meta, "span", "Weight: " + capText + loadTag);
weightSpan.className = "invWeightDesktop";
const crBal = Number.isFinite(session.credits) && session.credits > 0 ? Math.floor(session.credits) : 0;
const mTog = Object.assign(document.createElement("button"), { type: "button", id: "invMobileSettingsToggle", className: "invMobileSettingsToggle" });
mTog.setAttribute("aria-expanded", String(_invMobileSettingsOpen));
mTog.setAttribute("aria-controls", "invSecondarySettings");
appendText(mTog, "span", buildLocked ? "Gear settings" : "Gear & credits").className = "invMobileSettingsLead";
appendText(mTog, "span", cs.carried + "/" + cs.capacity + " lb · " + crBal.toLocaleString() + " cr" + loadTag).className = "invMobileSettingsSummary muted";
const chev = appendText(mTog, "span", "▾");
chev.className = "invMobileSettingsChevron";
chev.setAttribute("aria-hidden", "true");
meta.append(mTog);
const secondaryWrap = Object.assign(document.createElement("div"), { id: "invSecondarySettings", className: "invSecondarySettings" });
secondaryWrap.dataset.open = String(_invMobileSettingsOpen);
mTog.addEventListener("click", () => {
_invMobileSettingsOpen = !_invMobileSettingsOpen;
mTog.setAttribute("aria-expanded", String(_invMobileSettingsOpen));
secondaryWrap.dataset.open = String(_invMobileSettingsOpen);
});
const encBtn = appendText(secondaryWrap, "button", cs.mode === "variant" ? "Encumbrance: Variant" : "Encumbrance: Standard");
encBtn.type = "button";
encBtn.id = "encumbranceModeToggle";
encBtn.className = "swWeaponToggle";
encBtn.addEventListener("click", () => update("Switched encumbrance mode", next => {
const curMode = normalizeEncumbranceMode(next.encumbranceMode);
next.encumbranceMode = curMode === "variant" ? "standard" : "variant";
}));
const trackEq = isEquipmentConsumptionTracked(session);
const trackBtn = appendText(secondaryWrap, "button", trackEq ? "Consume gear: On" : "Consume gear: Off");
trackBtn.type = "button";
trackBtn.id = "equipmentConsumptionToggle";
trackBtn.className = "swWeaponToggle";
trackBtn.setAttribute("aria-pressed", String(trackEq));
trackBtn.addEventListener("click", () => update(trackEq ? "Disabled equipment resource consumption" : "Enabled equipment resource consumption", next => {
next.trackEquipmentConsumption = !(next.trackEquipmentConsumption !== false);
}));
if (!buildLocked) {
const credGroup = document.createElement("div");
credGroup.className = "creditsControlGroup";
const credWrap = appendText(credGroup, "label", "Credits");
credWrap.className = "creditsLabel";
if (typeof prependUiIcon === "function") {
prependUiIcon(credWrap, "creditSw5e", { className: "swUiIcon--inline", hostClass: "has-ui-icon" });
}
const credInput = document.createElement("input");
credInput.type = "number";
credInput.id = "creditsTotalInput";
credInput.min = "0";
credInput.step = "1";
credInput.setAttribute("inputmode", "numeric");
credInput.className = "creditsInput";
credInput.value = String(session.credits || 0);
credInput.setAttribute("aria-label", "Credits");
let pendingCreditActionBtn = null;
let deferredTotalCommit = false;
let postPointerUpTimer = null;
const clearPendingCreditPointer = () => {
pendingCreditActionBtn = null;
deferredTotalCommit = false;
if (postPointerUpTimer) {
clearTimeout(postPointerUpTimer);
postPointerUpTimer = null;
}
};
const commitTotalCredits = () => {
clearPendingCreditPointer();
const currentCredits = Number.isFinite(session.credits) && session.credits > 0 ? Math.floor(session.credits) : 0;
const val = Math.max(0, Math.floor(Number(credInput.value) || 0));
if (val === currentCredits) {
credInput.value = String(currentCredits);
return;
}
update("Updated credits", next => { next.credits = val; });
};
meta.onpointerdown = ev => {
const btn = ev.target && typeof ev.target.closest === "function" ? ev.target.closest("button") : null;
const isCreditAction = Boolean(btn && (btn.id === "creditsAddBtn" || btn.id === "creditsSpendBtn") && meta.contains(btn));
if (!isCreditAction) {
pendingCreditActionBtn = null;
return;
}
pendingCreditActionBtn = btn;
const onPointerDone = () => {
window.removeEventListener("pointerup", onPointerDone, true);
window.removeEventListener("pointercancel", onPointerDone, true);
pendingCreditActionBtn = null;
if (deferredTotalCommit) {
if (postPointerUpTimer) clearTimeout(postPointerUpTimer);
postPointerUpTimer = setTimeout(() => {
postPointerUpTimer = null;
if (deferredTotalCommit && credInput.isConnected) commitTotalCredits();
else deferredTotalCommit = false;
}, 0);
}
};
window.addEventListener("pointerup", onPointerDone, true);
window.addEventListener("pointercancel", onPointerDone, true);
};
credInput.addEventListener("change", () => {
if (pendingCreditActionBtn) {
deferredTotalCommit = true;
return;
}
commitTotalCredits();
});
credInput.addEventListener("keydown", ev => {
if (ev.key === "Enter") {
ev.preventDefault();
commitTotalCredits();
}
});
credWrap.append(credInput);
const adjustGroup = document.createElement("div");
adjustGroup.className = "creditsAdjustGroup";
adjustGroup.setAttribute("role", "group");
adjustGroup.setAttribute("aria-label", "Adjust credits");
const deltaInput = document.createElement("input");
deltaInput.type = "number";
deltaInput.id = "creditsDeltaInput";
deltaInput.className = "creditsDeltaInput";
deltaInput.min = "1";
deltaInput.step = "1";
deltaInput.placeholder = "Amount";
deltaInput.setAttribute("inputmode", "numeric");
deltaInput.setAttribute("aria-label", "Credit adjustment amount");
const runCreditDelta = mode => {
clearPendingCreditPointer();
const currentCredits = Number.isFinite(session.credits) && session.credits > 0 ? Math.floor(session.credits) : 0;
const liveBase = Math.max(0, Math.floor(Number(credInput.value) || 0));
const preview = applyCreditDelta({ credits: liveBase }, deltaInput.value, mode);
if (!preview.ok) {
if (liveBase !== currentCredits) {
update("Updated credits", next => { next.credits = liveBase; });
}
return;
}
update(preview.notice, next => {
next.credits = liveBase;
applyCreditDelta(next, deltaInput.value, mode);
});
};
const addBtn = appendText(adjustGroup, "button", "Add");
addBtn.type = "button";
addBtn.id = "creditsAddBtn";
addBtn.className = "creditsAdjustBtn is-add";
addBtn.setAttribute("aria-label", "Add credits");
addBtn.addEventListener("click", () => runCreditDelta("add"));
const spendBtn = appendText(adjustGroup, "button", "Spend");
spendBtn.type = "button";
spendBtn.id = "creditsSpendBtn";
spendBtn.className = "creditsAdjustBtn is-spend";
spendBtn.setAttribute("aria-label", "Spend credits");
spendBtn.addEventListener("click", () => runCreditDelta("spend"));
adjustGroup.prepend(deltaInput);
credGroup.append(adjustGroup);
secondaryWrap.append(credGroup);
} else {
meta.onpointerdown = null;
}
meta.append(secondaryWrap);
}
renderInventoryLoadoutStrip(inventory, profile, session);
const invQuery = (getElementById("inventorySearch")?.value || "").trim().toLowerCase();
const invTokens = invQuery ? invQuery.split(/\s+/).filter(Boolean) : [];
const invEquippedOnly = getElementById("inventoryEquippedOnly")?.getAttribute("aria-pressed") === "true";
const filteredEquipped = session.equipped.filter(item => {
if (invEquippedOnly && !item.equipped) return false;
if (!invTokens.length) return true;
const rule = itemRule(item.name, item);
const groupLabel = resolveInventoryItemGroup(item, rule);
const roleTokens = buildEquipmentSearchTokens(rule);
const catLabel = rule?.category && typeof formatCategory === "function" ? formatCategory(rule.category) : "";
const haystack = [
item.name,
groupLabel,
catLabel,
rule?.category || "",
rule?.classification || "",
(rule?.properties || []).join(" "),
...roleTokens
].filter(Boolean).join(" ").toLowerCase();
return invTokens.every(tok => haystack.includes(tok));
});
const groupedInventory = groupInventoryItems(filteredEquipped, it => itemRule(it.name, it));
for (const group of groupedInventory) {
const heading = document.createElement("h3");
heading.className = "invGroupHeading";
heading.dataset.invGroup = group.label;
const titleSpan = appendText(heading, "span", group.label);
titleSpan.className = "invGroupTitle";
const countSpan = appendText(heading, "span", String(group.items.length));
countSpan.className = "invGroupCount";
countSpan.setAttribute("aria-label", group.items.length + (group.items.length === 1 ? " item" : " items"));
inventory.append(heading);
for (const { item, rule } of group.items) {
const spec = typeof consumableSpec === "function" ? consumableSpec(rule) : null;
const usesInfo = typeof consumableUsesRemaining === "function" ? consumableUsesRemaining(item, spec) : null;
const impSpec = typeof impermeableSuitChoiceSpec === "function" ? impermeableSuitChoiceSpec(item, rule) : null;
const itemTw = resolveItemMathTweaks(item, session, rule);
const tweakSummary = itemTw?.hasAny ? formatItemTweakSummary(itemTw) : "";
const qtyValNum = Math.max(1, Number(item.quantity) || 1);
const eqQty = itemEquippedQty(item), equippable = item.equipped || isEquippableItem(rule);
const itemGroup = equipmentGroup(rule), isMultiEquipStack = Boolean(equippable && qtyValNum > 1 && itemGroup !== "armor" && itemGroup !== "shield" && itemGroup !== "focus");
const handsPerUnit = equippable ? itemHandsPerUnit({ ...item, stored: false }, profile, session) : 0;
const maxEq = equippable ? maxEquippableQtyForItem(profile, session, item) : 0;
const handBypassed = typeof isHandLimitsBypassed === "function" && isHandLimitsBypassed(profile, session);
const handCap = actorHandCapacity(profile, session), handsUsed = actorHandsUsed(profile, session);
const handCapReason = (!handBypassed && handsPerUnit > 0 && eqQty >= maxEq && eqQty < qtyValNum)
? (handsUsed >= handCap ? ("Hands full (" + handsUsed + "/" + handCap + ")") : ("Hands " + handsUsed + "/" + handCap + " (needs " + handsPerUnit + ")")) : "";
const hold1HState = resolveWeaponHoldingOneHandState(item, profile, session);
const is2HHeldElig = hold1HState.eligible;
const holding1H = hold1HState.holdingOneHand;
const containerOccSummary = formatInventoryContainerSummary(item, session);
const inContainerSummary = formatInventoryItemContainerLabel(item, session);
const summary = [
itemSummary(rule), tweakSummary && (tweakSummary + " *"), qtyValNum > 1 && "×" + qtyValNum,
usesInfo && (usesInfo.current + "/" + usesInfo.max + " " + usesInfo.label),
impSpec && (impSpec.selected.length ? ("Suits: " + impSpec.selected.join(", ")) : ("Choose " + impSpec.count + " environmental suit" + (impSpec.count === 1 ? "" : "s"))),
containerOccSummary,
inContainerSummary,
item.attuned && "Attuned",
item.stored ? "Stored off-person" : (eqQty > 0 ? (holding1H ? "Held in 1 hand" : (qtyValNum > 1 ? ("Equipped " + eqQty + "/" + qtyValNum) : "Equipped")) : "")
].filter(Boolean).join(" · ");
const controls = collectionRow(inventory, item.name, summary, () => showItem(item.name, item, { fromInventory: true }));
const rowEl = typeof controls.closest === "function" ? controls.closest(".inventoryItem") : null;
if (rowEl && item.id) rowEl.dataset.itemId = String(item.id);
if (rowEl && eqQty > 0) rowEl.dataset.equippedQty = String(eqQty);
if (itemTw?.hasAny && rowEl) {
rowEl.classList.add("is-adjusted");
const titleB = rowEl.querySelector?.(".rowTrigger b");
if (titleB) { const mark = appendText(titleB, "span", " *"); mark.className = "adjustedMark"; mark.setAttribute("aria-hidden", "true"); }
}
const hasPrimaryUseAction = Boolean(spec || itemHasUseRule(rule, item));
if (hasPrimaryUseAction && item.stored === true) {
const carryBtn = ownedControl(controls, "Carry", item.name, () => setInventoryItemStored(item, false), undefined, "invPrimaryBtn");
carryBtn.setAttribute("aria-label", "Carry " + item.name + " on-person");
} else if (spec) ownedControl(controls, spec.verb, item.name, event => openConsumableDialog(item.id, event.currentTarget), undefined, "invPrimaryBtn");
else if (itemHasUseRule(rule, item)) {
const iuBtn = ownedControl(controls, "Use", item.name, event => { const trig = event.currentTarget; ensureItemUsageLoaded().then(() => { if (typeof openItemUsageModal === "function") openItemUsageModal(item.id || item, { trigger: trig }); }); }, undefined, "invPrimaryBtn");
iuBtn.dataset.itemUseTrigger = "true";
}
const setEqCount = nextEq => update(nextEq > 0 ? ("Equipped " + nextEq + "/" + qtyValNum + " " + item.name) : ("Unequipped " + item.name), next => {
const t = next.equipped.find(e => e.id === item.id); if (t) setItemEquippedQty(t, nextEq);
});
if (isMultiEquipStack && eqQty > 0) {
const eqGroup = document.createElement("div");
eqGroup.className = "invEquipStepper"; eqGroup.setAttribute("role", "group"); eqGroup.setAttribute("aria-label", "Equipped count for " + item.name);
eqGroup.dataset.equippedQty = String(eqQty); eqGroup.dataset.maxEquippable = String(maxEq);
const decBtn = ownedControl(eqGroup, "−", "unequip 1 " + item.name, () => setEqCount(Math.max(0, eqQty - 1)), undefined, "qtyBtn invEquipBtn");
decBtn.setAttribute("aria-label", "Unequip 1 " + item.name);
const eqVal = appendText(eqGroup, "span", "Equipped " + eqQty + "/" + qtyValNum);
eqVal.className = "invEquipVal"; eqVal.setAttribute("aria-label", "Equipped " + eqQty + " of " + qtyValNum);
const incBtn = ownedControl(eqGroup, "+", "equip 1 more " + item.name, () => { if (eqQty < maxEq) setEqCount(Math.min(maxEq, eqQty + 1)); }, undefined, "qtyBtn invEquipBtn");
incBtn.setAttribute("aria-label", "Equip 1 more " + item.name);
if (eqQty >= maxEq) incBtn.disabled = true;
controls.append(eqGroup);
if (handCapReason) { const capCue = appendText(controls, "span", handCapReason); capCue.className = "invHandCapCue"; }
} else if (isMultiEquipStack) {
const blockedByHands = !handBypassed && handsPerUnit > 0 && maxEq < 1;
const eqBtn = ownedControl(controls, "Equip", item.name, () => { if (!blockedByHands) setEqCount(1); }, undefined, "invPrimaryBtn");
if (blockedByHands) { eqBtn.disabled = true; if (handCapReason) { const capCue = appendText(controls, "span", handCapReason); capCue.className = "invHandCapCue"; } }
} else if (equippable) {
const swapFreedHands = !item.equipped && handsPerUnit > 0
? resolveEquipSwapConflicts(session, rule || item, { excludeItemId: item.id }).reduce((n, c) => n + itemHandsPerUnit(c, profile, session), 0)
: 0;
const blockedSingleByHands = Boolean(!handBypassed && !item.equipped && handsPerUnit > 0 && maxEq < 1 && (handCap - handsUsed + swapFreedHands) < handsPerUnit);
const eqBtn = ownedControl(controls, item.equipped ? "Unequip" : "Equip", item.name, event => {
if (blockedSingleByHands) return;
if (item.equipped) { update("Unequipped " + item.name, next => { const t = next.equipped.find(e => e.id === item.id); if (t) setItemEquippedQty(t, 0); }); return; }
confirmEquipWithSwaps({
session, itemName: item.name, rule, excludeItemId: item.id, trigger: event?.currentTarget || null,
onConfirm: conflicts => {
const swapped = (conflicts || []).map(c => c.name).filter(Boolean);
update(swapped.length ? ("Equipped " + item.name + " (unequipped " + swapped.join(", ") + ")") : ("Equipped " + item.name), next => {
const targetEntry = next.equipped.find(e => e.id === item.id); if (targetEntry) equipEquipmentEntry(next, targetEntry, rule);
});
}
});
}, undefined, "invPrimaryBtn");
if (blockedSingleByHands) {
eqBtn.disabled = true;
const singleHandReason = handsUsed >= handCap ? ("Hands full (" + handsUsed + "/" + handCap + ")") : ("Hands " + handsUsed + "/" + handCap + " (needs " + handsPerUnit + ")");
const capCue = appendText(controls, "span", singleHandReason);
capCue.className = "invHandCapCue";
}
}
if (is2HHeldElig) {
 const ok2H = hold1HState.canGripTwoHands;
 const lbl = holding1H ? "Grip with 2 hands" : "Hold in 1 hand";
 const regripBtn = ownedControl(controls, lbl, item.name, () => {
  if (!ok2H) return;
  const h1 = !holding1H;
  update(h1 ? ("Held " + item.name + " in 1 hand") : ("Gripped " + item.name + " with 2 hands"), nx => {
   const t = nx.equipped.find(e => e.id === item.id);
   if (t) t.holdingOneHand = h1;
  });
 }, undefined, "invPrimaryBtn");
 regripBtn.dataset.invRegrip = holding1H ? "gripTwoHands" : "holdOneHand";
 if (!ok2H) {
  const rr = hold1HState.blockedReason || "Needs 1 free hand";
  regripBtn.disabled = true;
  regripBtn.setAttribute("aria-label", lbl + " " + item.name + " (" + rr + ")");
  appendText(controls, "span", rr).className = "invHandCapCue";
 } else {
  regripBtn.setAttribute("aria-label", lbl + " " + item.name);
 }
}
if (!buildLocked) {
const qtyGroup = document.createElement("div"); qtyGroup.className = "invQtyStepper"; qtyGroup.setAttribute("role", "group"); qtyGroup.setAttribute("aria-label", "Quantity for " + item.name);
ownedControl(qtyGroup, "−", "one fewer " + item.name, () => update("Removed 1 " + item.name, next => { const f = next.equipped.find(e => e.id === item.id); if (!f) return; if (f.quantity > 1) f.quantity--; else next.equipped = next.equipped.filter(e => e.id !== item.id); }), undefined, "qtyBtn invQtyBtn");
const qtyVal = appendText(qtyGroup, "span", String(qtyValNum)); qtyVal.className = "invQtyVal"; qtyVal.setAttribute("aria-label", "Quantity " + qtyValNum);
ownedControl(qtyGroup, "+", "one more " + item.name, () => update("Added 1 " + item.name, next => { const f = next.equipped.find(e => e.id === item.id); if (f) f.quantity++; }), undefined, "qtyBtn invQtyBtn");
controls.append(qtyGroup);
}
const overflowBtn = document.createElement("button"); overflowBtn.type = "button"; overflowBtn.className = "invOverflowBtn";
overflowBtn.setAttribute("aria-haspopup", "menu"); overflowBtn.setAttribute("aria-expanded", "false"); overflowBtn.setAttribute("aria-controls", "invOverflowMenu"); overflowBtn.setAttribute("aria-label", "More actions for " + item.name); overflowBtn.dataset.itemId = String(item.id || item.name);
const dots = appendText(overflowBtn, "span", "⋯"); dots.setAttribute("aria-hidden", "true");
const secondaryActions = buildInventoryOverflowActions(item, rule, impSpec, itemTw, profile, overflowBtn, session);
if (secondaryActions.length > 0) {
overflowBtn.addEventListener("click", ev => { ev.stopPropagation(); openInventoryOverflowMenu(overflowBtn, item, secondaryActions, "first"); });
overflowBtn.addEventListener("keydown", ev => { if (ev.key === "ArrowDown" || ev.key === "ArrowUp") { ev.preventDefault(); openInventoryOverflowMenu(overflowBtn, item, secondaryActions, ev.key === "ArrowUp" ? "last" : "first"); } });
controls.append(overflowBtn);
}
}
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
if (!buildLocked) {
ownedControl(spControls, session.speciesChoice ? "Edit choice" : "Choose", spRec.name, event => {
const fakeRule = { name: spRec.name, choiceSpec: spRec.choiceSpec, attributes: [] };
openFeatChoiceDialog(fakeRule, event.currentTarget, picked => {
update("Updated " + spRec.name + " choice", next => {
next.speciesChoice = picked.choice || "";
});
}, { choice: session.speciesChoice || "" });
}, undefined, session.speciesChoice ? "" : "needsChoiceBtn");
}
}
const featMeta = getElementById("featMeta");
if (featMeta) {
const fb = featBudgetStats(profile, session);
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
const rule = featRule(feat.name);
const featPicks = dedupeFeatSubPicks(feat).allPicks;
if (ownedFeatQuery) {
const hay = (feat.name + " " + (feat.choice || "") + " " + featPicks.join(" ") + " " + (feat.abilityChoice || "") + " " + (rule?.rules || "")).toLowerCase();
if (!hay.includes(ownedFeatQuery)) return;
}
const sub = [
formatSelectionProvenanceLabel(feat.source) || featSummary(rule),
feat.abilityChoice && "+1 " + feat.abilityChoice,
featPicks.length && featPicks.join(", ")
].filter(Boolean).join(" · ");
const controls = collectionRow(feats, feat.name, sub, () => showFeat(feat.name, feat));
if (!buildLocked) {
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
}
});
const invCount = getElementById("inventoryTabCount");
if (invCount) invCount.textContent = String(session.equipped.length);
const featCount = getElementById("featTabCount");
if (featCount) featCount.textContent = String(session.feats.length);
if (!session.equipped.length) appendText(inventory, "p", "No items carried.").className = "muted";
else if (!filteredEquipped.length) appendText(inventory, "p", "No items match the current filter.").className = "muted";
if (!session.feats.length) appendText(feats, "p", "No feats selected.").className = "muted";
for (const config of managerDefinitions) {
if (getElementById(config.key + "Catalog").open) renderCatalog(config);
}
}
const ITEM_TAXONOMY_TOP_ORDER = Object.freeze([
"Weapons",
"Armor",
"Ammunition",
"Explosives",
"Medical",
"Consumables",
"Tools & Kits",
"Adventuring Gear",
"Other"
]);
const ITEM_TAXONOMY_CHILD_ORDER = Object.freeze({
"Weapons": ["Blasters", "Vibroweapons", "Lightweapons", "Other Weapons"],
"Blasters": ["Simple Blasters", "Martial Blasters", "Exotic Blasters"],
"Vibroweapons": ["Simple Vibroweapons", "Martial Vibroweapons", "Exotic Vibroweapons"],
"Lightweapons": ["Simple Lightweapons", "Martial Lightweapons", "Exotic Lightweapons"],
"Armor": ["Light Armor", "Medium Armor", "Heavy Armor", "Shields", "Other Armor"],
"Consumables": ["Alcoholic Beverages", "Spice"],
"Tools & Kits": ["Tools", "Kits", "Musical Instruments", "Gaming Sets"],
"Adventuring Gear": [
"Utility",
"Weapon & Armor Accessories",
"Storage",
"Life Support",
"Data Recording & Storage",
"Communications",
"Clothing"
]
});
const ITEM_WEAPON_CLASSIFICATION_PATHS = Object.freeze({
SimpleBlaster: ["Weapons", "Blasters", "Simple Blasters"],
MartialBlaster: ["Weapons", "Blasters", "Martial Blasters"],
ExoticBlaster: ["Weapons", "Blasters", "Exotic Blasters"],
SimpleVibroweapon: ["Weapons", "Vibroweapons", "Simple Vibroweapons"],
MartialVibroweapon: ["Weapons", "Vibroweapons", "Martial Vibroweapons"],
ExoticVibroweapon: ["Weapons", "Vibroweapons", "Exotic Vibroweapons"],
SimpleLightweapon: ["Weapons", "Lightweapons", "Simple Lightweapons"],
MartialLightweapon: ["Weapons", "Lightweapons", "Martial Lightweapons"],
ExoticLightweapon: ["Weapons", "Lightweapons", "Exotic Lightweapons"]
});
const ITEM_ARMOR_TIER_PATHS = Object.freeze({
Light: ["Armor", "Light Armor"],
Medium: ["Armor", "Medium Armor"],
Heavy: ["Armor", "Heavy Armor"],
Shield: ["Armor", "Shields"]
});
const ITEM_CATEGORY_PATHS = Object.freeze({
Ammunition: ["Ammunition"],
Explosive: ["Explosives"],
Medical: ["Medical"],
AlcoholicBeverage: ["Consumables", "Alcoholic Beverages"],
Spice: ["Consumables", "Spice"],
Tool: ["Tools & Kits", "Tools"],
Kit: ["Tools & Kits", "Kits"],
MusicalInstrument: ["Tools & Kits", "Musical Instruments"],
GamingSet: ["Tools & Kits", "Gaming Sets"],
Utility: ["Adventuring Gear", "Utility"],
WeaponOrArmorAccessory: ["Adventuring Gear", "Weapon & Armor Accessories"],
Storage: ["Adventuring Gear", "Storage"],
LifeSupport: ["Adventuring Gear", "Life Support"],
DataRecordingAndStorage: ["Adventuring Gear", "Data Recording & Storage"],
Communications: ["Adventuring Gear", "Communications"],
Clothing: ["Adventuring Gear", "Clothing"]
});
function resolveItemTaxonomyPath(item) {
if (!item || typeof item !== "object") return ["Other"];
if (Array.isArray(item.taxonomyPath) && item.taxonomyPath.length) {
const cleaned = item.taxonomyPath.map(s => String(s || "").trim()).filter(Boolean);
if (cleaned.length) return cleaned;
}
const raw = item.item && typeof item.item === "object" ? item.item : item;
const cat = String(raw.category || "").trim();
const cls = String(raw.classification || "").trim();
const armorTier = String(raw.armor || "").trim();
if (cat === "Weapon") {
const wPath = ITEM_WEAPON_CLASSIFICATION_PATHS[cls];
return wPath ? wPath.slice() : ["Weapons", "Other Weapons"];
}
if (cat === "Armor" || armorTier === "Shield") {
const aPath = ITEM_ARMOR_TIER_PATHS[armorTier];
return aPath ? aPath.slice() : ["Armor", "Other Armor"];
}
const cPath = ITEM_CATEGORY_PATHS[cat];
return cPath ? cPath.slice() : ["Other"];
}
function _buildItemSearchText(raw, taxonomyPath) {
const pathSegs = Array.isArray(taxonomyPath) ? taxonomyPath : resolveItemTaxonomyPath(raw);
const props = Array.isArray(raw.properties) ? raw.properties.join(" ") : String(raw.properties || "");
const roleTokens = buildEquipmentSearchTokens(raw);
const parts = [
raw.name,
...pathSegs,
formatCategory(raw.category),
raw.category,
cleanClassification(raw.classification),
raw.classification,
armorTierLabel(raw),
props,
...roleTokens,
raw.source
];
return parts.filter(Boolean).join(" ").toLowerCase();
}
let _itemPropertyCatalogMetaCache = null;
function _normItemPropName(value) {
if (typeof normalizeName === "function") return normalizeName(value);
return String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
function _parseItemPropSpec(value) {
return parsePropertySpec(value);
}
function _getItemPropertyCatalogMeta() {
const wpList = typeof SW5E_WEAPON_PROPERTIES !== "undefined" && Array.isArray(SW5E_WEAPON_PROPERTIES)
? SW5E_WEAPON_PROPERTIES
: [];
const apList = typeof SW5E_ARMOR_PROPERTIES !== "undefined" && Array.isArray(SW5E_ARMOR_PROPERTIES)
? SW5E_ARMOR_PROPERTIES
: [];
if (
_itemPropertyCatalogMetaCache &&
_itemPropertyCatalogMetaCache.wpLen === wpList.length &&
_itemPropertyCatalogMetaCache.apLen === apList.length
) {
return _itemPropertyCatalogMetaCache;
}
const weaponMap = new Map();
const armorMap = new Map();
const weaponOptions = [];
const armorOptions = [];
const allOptionsByKey = new Map();
for (const entry of wpList) {
if (!entry || !entry.name) continue;
const norm = _normItemPropName(entry.name);
if (!norm || weaponMap.has(norm)) continue;
const key = "weapon:" + norm;
weaponMap.set(norm, { key, group: "weapon", name: entry.name, norm });
weaponOptions.push({ key, label: entry.name, norm });
}
for (const entry of apList) {
if (!entry || !entry.name) continue;
const norm = _normItemPropName(entry.name);
if (!norm || armorMap.has(norm)) continue;
const key = "armor:" + norm;
armorMap.set(norm, { key, group: "armor", name: entry.name, norm });
armorOptions.push({ key, label: entry.name, norm });
}
weaponOptions.sort((a, b) => a.label.localeCompare(b.label));
armorOptions.sort((a, b) => a.label.localeCompare(b.label));
const ambiguousNames = new Set();
for (const norm of weaponMap.keys()) {
if (armorMap.has(norm)) ambiguousNames.add(norm);
}
for (const opt of weaponOptions) {
const chipLabel = ambiguousNames.has(opt.norm) ? (opt.label + " (Weapon)") : opt.label;
allOptionsByKey.set(opt.key, {
key: opt.key,
label: opt.label,
chipLabel,
groupId: "weapon",
groupLabel: "Weapon properties"
});
}
for (const opt of armorOptions) {
const chipLabel = ambiguousNames.has(opt.norm) ? (opt.label + " (Armor)") : opt.label;
allOptionsByKey.set(opt.key, {
key: opt.key,
label: opt.label,
chipLabel,
groupId: "armor",
groupLabel: "Armor properties"
});
}
_itemPropertyCatalogMetaCache = {
wpLen: wpList.length,
apLen: apList.length,
weaponMap,
armorMap,
weaponOptions,
armorOptions,
allOptionsByKey,
ambiguousNames
};
return _itemPropertyCatalogMetaCache;
}
function extractItemCanonicalProperties(item) {
const raw = item && item.item && typeof item.item === "object" ? item.item : item;
if (!raw || !Array.isArray(raw.properties) || !raw.properties.length) return [];
const meta = _getItemPropertyCatalogMeta();
const isWeapon = raw.category === "Weapon";
const isArmor = raw.category === "Armor";
if (!isWeapon && !isArmor) return [];
const lookup = isWeapon ? meta.weaponMap : meta.armorMap;
const seen = new Set();
const out = [];
for (const propStr of raw.properties) {
const spec = _parseItemPropSpec(propStr);
const norm = _normItemPropName(spec.name);
if (!norm) continue;
const match = lookup.get(norm);
if (!match || seen.has(match.key)) continue;
seen.add(match.key);
out.push(match);
}
return out;
}
function getItemPropertyFacetGroups(taxonomyPath = []) {
const meta = _getItemPropertyCatalogMeta();
const top = Array.isArray(taxonomyPath) && taxonomyPath.length ? String(taxonomyPath[0] || "").trim() : "";
if (top === "Weapons") {
return [{ id: "weapon", label: "Weapon properties", shortLabel: "Weapon", options: meta.weaponOptions }];
}
if (top === "Armor") {
return [{ id: "armor", label: "Armor properties", shortLabel: "Armor", options: meta.armorOptions }];
}
if (!top) {
return [
{ id: "weapon", label: "Weapon properties", shortLabel: "Weapon", options: meta.weaponOptions },
{ id: "armor", label: "Armor properties", shortLabel: "Armor", options: meta.armorOptions }
];
}
return [];
}
function _entryPropertyTags(entry, raw) {
if (entry && Array.isArray(entry.propertyKeys) && Array.isArray(entry.propertyNorms)) {
return { keys: entry.propertyKeys, norms: entry.propertyNorms };
}
const props = extractItemCanonicalProperties(raw);
return {
keys: props.map(p => p.key),
norms: props.map(p => p.norm)
};
}
function _matchesItemPropertyFilter(entry, raw, selectedProps) {
if (!selectedProps || !selectedProps.length) return true;
 const tags = _entryPropertyTags(entry, raw);
 if (typeof itemMatchesLibraryFacets === "function") {
  return itemMatchesLibraryFacets(tags, selectedProps);
 }
 const keySet = new Set(tags.keys);
 const normSet = new Set(tags.norms);
 for (const sel of selectedProps) {
  const selLower = String(sel || "").trim().toLowerCase();
  if (!selLower) continue;
  if (keySet.has(selLower)) continue;
  if (selLower.includes(":")) return false;
  if (!normSet.has(_normItemPropName(selLower))) return false;
 }
 return true;
}
function resetItemCatalogPropertyFilters() {
 const itemCfg = Array.isArray(managerDefinitions)
  ? managerDefinitions.find(c => c && c.key === "item")
  : null;
 if (!itemCfg) return;
 itemCfg.selectedProperties = [];
 if (itemCfg.facetController && typeof itemCfg.facetController.reset === "function") {
  itemCfg.facetController.reset();
 }
}
let _itemTaxonomyIndexCache = null;
function buildItemTaxonomyIndex(rawList = null) {
 const src = Array.isArray(rawList)
  ? rawList
  : (typeof SW5E_EQUIPMENT !== "undefined" && Array.isArray(SW5E_EQUIPMENT) ? SW5E_EQUIPMENT : []);
 if (!rawList && _itemTaxonomyIndexCache && _itemTaxonomyIndexCache.length === src.length) {
  return _itemTaxonomyIndexCache;
 }
 const indexed = src.filter(it => it && typeof it === "object" && it.name).map(item => {
  const raw = item.item && typeof item.item === "object" ? item.item : item;
  const taxonomyPath = resolveItemTaxonomyPath(raw);
  const costNum = Number.isFinite(Number(raw.cost)) ? Number(raw.cost) : 0;
  const weightNum = Number.isFinite(Number(raw.weight)) ? Number(raw.weight) : 0;
  const canonProps = extractItemCanonicalProperties(raw);
  return {
   item: raw,
   name: String(raw.name),
   nameLower: String(raw.name).toLowerCase(),
   category: String(raw.category || ""),
   formattedCategory: formatCategory(raw.category),
   classification: String(raw.classification || ""),
   armor: String(raw.armor || ""),
   cost: costNum,
   weight: weightNum,
   source: String(raw.source || ""),
   taxonomyPath,
   taxonomyLabel: taxonomyPath.join(" \u203a "),
   propertyKeys: canonProps.map(p => p.key),
   propertyNorms: canonProps.map(p => p.norm),
   searchText: _buildItemSearchText(raw, taxonomyPath)
  };
 });
 if (!rawList) _itemTaxonomyIndexCache = indexed;
 return indexed;
}
function _compareItemTreeChildren(parentName, depth, a, b) {
 const order = depth === 0 ? ITEM_TAXONOMY_TOP_ORDER : ITEM_TAXONOMY_CHILD_ORDER[parentName];
 if (order) {
  const ia = order.indexOf(a.name);
  const ib = order.indexOf(b.name);
  if (ia !== -1 && ib !== -1) return ia - ib;
  if (ia !== -1) return -1;
  if (ib !== -1) return 1;
 }
 return a.name.localeCompare(b.name);
}
function buildItemTaxonomyTree(rawOrIndexedList = null) {
 const src = Array.isArray(rawOrIndexedList)
  ? rawOrIndexedList
  : (typeof SW5E_EQUIPMENT !== "undefined" && Array.isArray(SW5E_EQUIPMENT) ? SW5E_EQUIPMENT : []);
 const strings = typeof getLibraryShellStrings === "function"
  ? getLibraryShellStrings("items", "Item")
  : { allRoot: "All items" };
 return buildLibraryTaxonomyTree(src, {
  rootLabel: strings.allRoot,
  filterEntry: entry => {
   const raw = entry.item && typeof entry.item === "object" ? entry.item : entry;
   return Boolean(raw && raw.name);
  },
  getPath: entry => resolveItemTaxonomyPath(entry),
  compareChildren: _compareItemTreeChildren
 });
}
function findItemTreeNode(tree, pathArr = []) {
 return findLibraryTreeNode(tree, pathArr);
}
function resolveItemTreeNode(tree, pathArr = []) {
 return resolveLibraryTreeNode(tree, pathArr);
}
function filterAndSortItems(rawOrIndexedList = null, filters = {}) {
 const src = Array.isArray(rawOrIndexedList)
  ? rawOrIndexedList
  : (typeof SW5E_EQUIPMENT !== "undefined" && Array.isArray(SW5E_EQUIPMENT) ? SW5E_EQUIPMENT : []);
 const opts = filters && typeof filters === "object" ? filters : {};
 const queryRaw = String(opts.query || "").trim().toLowerCase();
 const tokens = queryRaw ? queryRaw.split(/\s+/).filter(Boolean) : [];
 const taxonomyPath = Array.isArray(opts.taxonomyPath)
  ? opts.taxonomyPath.map(s => String(s || "").trim()).filter(Boolean)
  : [];
 const category = String(opts.category || "").trim();
 const source = String(opts.source || "").trim();
 const sort = String(opts.sort || "name-alpha");
 const ownedSet = opts.ownedNames instanceof Set
  ? opts.ownedNames
  : (Array.isArray(opts.ownedNames) ? new Set(opts.ownedNames) : null);
 const selectedProperties = typeof normalizeLibraryFacetSelection === "function"
  ? normalizeLibraryFacetSelection(opts.properties)
  : (Array.isArray(opts.properties) ? opts.properties.map(s => String(s || "").trim()).filter(Boolean) : []);
 const filtered = [];
 for (const entry of src) {
  if (!entry || typeof entry !== "object") continue;
  const raw = entry.item && typeof entry.item === "object" ? entry.item : entry;
  if (!raw.name) continue;
  const itemPath = resolveItemTaxonomyPath(entry);
  if (taxonomyPath.length) {
   if (itemPath.length < taxonomyPath.length) continue;
   let pathMatch = true;
   for (let i = 0; i < taxonomyPath.length; i++) {
    if (itemPath[i] !== taxonomyPath[i]) { pathMatch = false; break; }
   }
   if (!pathMatch) continue;
  }
  if (category && formatCategory(raw.category) !== category && raw.category !== category) continue;
  if (source) {
   const formattedSrc = formatSourceBook(raw.source);
   if (raw.source !== source && formattedSrc !== source) continue;
  }
  if (tokens.length) {
   const searchText = typeof entry.searchText === "string"
    ? entry.searchText
    : _buildItemSearchText(raw, itemPath);
   let ok = true;
   for (const tok of tokens) {
    if (!searchText.includes(tok)) { ok = false; break; }
   }
   if (!ok) continue;
  }
  if (selectedProperties.length && !_matchesItemPropertyFilter(entry, raw, selectedProperties)) continue;
  filtered.push(entry);
 }
 const rawOf = e => (e && e.item && typeof e.item === "object" ? e.item : e);
 const byName = (a, b) => String(rawOf(a).name || "").localeCompare(String(rawOf(b).name || ""));
 const comparators = {
  "name": byName,
  "name-alpha": byName,
  "name-desc": (a, b) => byName(b, a),
  "category": (a, b) => formatCategory(rawOf(a).category).localeCompare(formatCategory(rawOf(b).category)) || byName(a, b),
  "price-asc": (a, b) => ((Number(rawOf(a).cost) || Infinity) - (Number(rawOf(b).cost) || Infinity)) || byName(a, b),
  "price-desc": (a, b) => ((Number(rawOf(b).cost) || 0) - (Number(rawOf(a).cost) || 0)) || byName(a, b),
  "weight": (a, b) => ((Number(rawOf(a).weight) || Infinity) - (Number(rawOf(b).weight) || Infinity)) || byName(a, b),
  "owned": (a, b) => (Number(Boolean(ownedSet && ownedSet.has(rawOf(b).name))) - Number(Boolean(ownedSet && ownedSet.has(rawOf(a).name)))) || byName(a, b)
 };
 if (queryRaw && (sort === "name" || sort === "name-alpha" || !comparators[sort])) {
  return rankLibrarySearchMatches(filtered, queryRaw, {
   getName: e => String(rawOf(e).name || ""),
   tieBreaker: byName
  });
 }
 filtered.sort(comparators[sort] || byName);
 return filtered;
}
function computeItemTaxonomyState(rawList = null, filters = {}) {
 const src = Array.isArray(rawList)
  ? rawList
  : (typeof SW5E_EQUIPMENT !== "undefined" && Array.isArray(SW5E_EQUIPMENT) ? SW5E_EQUIPMENT : []);
 const opts = filters && typeof filters === "object" ? filters : {};
 const selectedProps = typeof normalizeLibraryFacetSelection === "function"
  ? normalizeLibraryFacetSelection(opts.properties)
  : (Array.isArray(opts.properties) ? opts.properties.map(s => String(s || "").trim()).filter(Boolean) : []);
 const fullTree = buildItemTaxonomyTree(src);
 const scopedWithoutPath = filterAndSortItems(src, {
  query: opts.query,
  category: opts.category,
  source: opts.source,
  properties: selectedProps,
  sort: opts.sort,
  ownedNames: opts.ownedNames
 });
 const filteredTree = buildItemTaxonomyTree(scopedWithoutPath);
 const resolved = resolveItemTreeNode(fullTree, opts.taxonomyPath || []);
 const filteredNode = findItemTreeNode(filteredTree, resolved.validPath);
 const items = filterAndSortItems(src, {
  ...opts,
  properties: selectedProps,
  taxonomyPath: resolved.validPath
 });
 const meta = _getItemPropertyCatalogMeta();
 const facetGroups = getItemPropertyFacetGroups(resolved.validPath);
 const facetData = typeof buildLibraryFacetGroups === "function"
  ? buildLibraryFacetGroups(items, {
    groups: facetGroups,
    getItemKeys: entry => _entryPropertyTags(entry, entry && entry.item ? entry.item : entry).keys,
    selectedKeys: selectedProps,
    allOptionsByKey: meta.allOptionsByKey,
    ambiguousNames: meta.ambiguousNames
   })
  : { groups: [], totalAvailable: 0, selectedOptions: [] };
 const outsideAllCount = filteredTree.count > 0
  ? filteredTree.count
  : (selectedProps.length > 0
   ? filterAndSortItems(src, {
     query: opts.query,
     category: opts.category,
     source: opts.source
    }).length
   : 0);
 return {
  fullTree,
  filteredTree,
  resolved,
  filteredNode,
  liveBranchCount: filteredNode ? filteredNode.count : 0,
  items,
  facetData,
  outsideAllCount,
  totalCount: fullTree.count,
  matchedCount: items.length
 };
}
function _itemPathKey(pathArr) {
 return libraryPathKey(pathArr);
}
function _ensureItemPathExpanded(config, pathArr) {
 if (!config) return;
 if (!(config.expandedPaths instanceof Set)) config.expandedPaths = new Set();
 ensureLibraryPathExpanded(config.expandedPaths, pathArr);
}
function _syncItemSidebarVisibility(config) {
 syncLibrarySidebarVisibility({
  collapsed: Boolean(config?.sidebarCollapsed),
  splitEl: getElementById("itemCatalogSplit"),
  sidebarEl: getElementById("itemTreeSidebar"),
  toggleBtn: getElementById("itemTreeToggleBtn")
 });
}
function _ensureItemShopPriceBar(config) {
 if (typeof document === "undefined") return null;
 const existing = getElementById("itemShopPriceBar");
 if (existing) return existing;
 const dlg = getElementById("itemCatalog");
 const headerStart = dlg?.querySelector("header.dialogHeader .catalogHeaderStart");
 if (!headerStart) return null;
 if (!getElementById("itemShopPriceToggle")) {
  const toggleBtn = document.createElement("button");
  toggleBtn.type = "button";
  toggleBtn.id = "itemShopPriceToggle";
  toggleBtn.className = "itemShopPriceToggle";
  toggleBtn.setAttribute("aria-expanded", "false");
  toggleBtn.setAttribute("aria-controls", "itemShopPriceBar");
  toggleBtn.textContent = "Price: 1× ▾";
  toggleBtn.addEventListener("click", () => {
   config.priceBarMobileOpen = !Boolean(config.priceBarMobileOpen);
   _syncItemShopPriceBar(config);
  });
  headerStart.append(toggleBtn);
 }
 const bar = document.createElement("div");
 bar.id = "itemShopPriceBar";
 bar.className = "itemShopPriceBar";
 bar.dataset.mobileExpanded = "false";
 bar.setAttribute("role", "group");
 bar.setAttribute("aria-label", "Shop price modifier");
 const label = appendText(bar, "span", "Shop price");
 label.className = "itemShopPriceLabel";
 const presetGroup = document.createElement("div");
 presetGroup.className = "itemShopPresetGroup";
 presetGroup.setAttribute("role", "group");
 presetGroup.setAttribute("aria-label", "Shop price presets");
 for (const mult of ITEM_SHOP_PRICE_PRESETS) {
  const btn = appendText(presetGroup, "button", formatItemShopMultiplier(mult));
  btn.type = "button";
  btn.className = "itemShopPresetBtn";
  btn.dataset.priceMult = String(mult);
  btn.setAttribute("aria-pressed", String(mult === 1));
  btn.addEventListener("click", () => {
   config.priceMultiplier = mult;
   const pctInput = getElementById("itemShopPricePct");
   if (pctInput) pctInput.value = String(Math.round(mult * 100));
   renderCatalog(config);
  });
 }
 bar.append(presetGroup);
 const customWrap = document.createElement("div");
 customWrap.className = "itemShopCustomWrap";
 const pctInput = document.createElement("input");
 pctInput.type = "number";
 pctInput.id = "itemShopPricePct";
 pctInput.className = "itemShopPctInput";
 pctInput.min = String(ITEM_SHOP_PRICE_MIN_PCT);
 pctInput.max = String(ITEM_SHOP_PRICE_MAX_PCT);
 pctInput.step = "5";
 pctInput.value = "100";
 pctInput.setAttribute("inputmode", "numeric");
 pctInput.setAttribute("aria-label", "Custom shop price percentage");
 pctInput.addEventListener("input", () => {
  const parsed = parseItemShopPricePercent(pctInput.value);
  if (parsed !== null) {
   const prevMult = normalizeItemShopPriceMultiplier(config.priceMultiplier);
   config.priceMultiplier = parsed;
   if (Math.abs(parsed - prevMult) > 1e-6) {
    renderCatalog(config);
   } else {
    _syncItemShopPriceBar(config);
   }
  }
 });
 const commitPctInput = () => {
  const prevMult = normalizeItemShopPriceMultiplier(config.priceMultiplier);
  const parsed = parseItemShopPricePercent(pctInput.value);
  const mult = parsed !== null ? parsed : prevMult;
  config.priceMultiplier = mult;
  pctInput.value = String(Math.round(mult * 100));
  if (Math.abs(mult - prevMult) > 1e-6) {
   renderCatalog(config);
  } else {
   _syncItemShopPriceBar(config);
  }
 };
 pctInput.addEventListener("change", commitPctInput);
 pctInput.addEventListener("blur", commitPctInput);
 customWrap.append(pctInput);
 const suffix = appendText(customWrap, "span", "%");
 suffix.className = "itemShopPctSuffix";
 suffix.setAttribute("aria-hidden", "true");
 bar.append(customWrap);
 const status = document.createElement("span");
 status.id = "itemShopPriceStatus";
 status.className = "itemShopPriceStatus";
 status.setAttribute("aria-live", "polite");
 status.hidden = true;
 bar.append(status);
 headerStart.append(bar);
 return bar;
}
function _syncItemShopPriceBar(config) {
 const bar = _ensureItemShopPriceBar(config);
 if (!bar) return;
 const mult = normalizeItemShopPriceMultiplier(config?.priceMultiplier);
 const pct = Math.round(mult * 100);
 let matchedPreset = false;
 for (const btn of bar.querySelectorAll(".itemShopPresetBtn")) {
  const isMatch = Math.abs(Number(btn.dataset.priceMult) - mult) < 1e-6;
  if (isMatch) matchedPreset = true;
  btn.classList.toggle("is-active", isMatch);
  btn.setAttribute("aria-pressed", String(isMatch));
 }
 const pctInput = getElementById("itemShopPricePct");
 if (pctInput) {
  if (typeof document === "undefined" || document.activeElement !== pctInput) {
   pctInput.value = String(pct);
  }
  pctInput.classList.toggle("is-active", mult !== 1 && !matchedPreset);
 }
 bar.classList.toggle("is-modified", mult !== 1);
 const mobileOpen = Boolean(config?.priceBarMobileOpen);
 bar.dataset.mobileExpanded = String(mobileOpen);
 const toggleBtn = getElementById("itemShopPriceToggle");
 if (toggleBtn) {
  toggleBtn.textContent = "Price: " + formatItemShopMultiplier(mult) + (mobileOpen ? " ▴" : " ▾");
  toggleBtn.setAttribute("aria-expanded", String(mobileOpen));
  toggleBtn.classList.toggle("is-modified", mult !== 1);
 }
 const status = getElementById("itemShopPriceStatus");
 if (status) {
  status.hidden = mult === 1;
  status.textContent = mult !== 1 ? (formatItemShopMultiplier(mult) + " (" + pct + "%)") : "";
 }
}
function _ensureItemFacetController(config) {
 if (!config || typeof document === "undefined") return null;
 if (config.facetController) return config.facetController;
 if (typeof createLibraryFacetFilterController !== "function") return null;
 config.facetController = createLibraryFacetFilterController({
  triggerBtn: getElementById("itemPropertyFilterBtn"),
  panelEl: getElementById("itemPropertyFacetPanel"),
  chipsEl: getElementById("itemActiveFacetChips"),
  dialogEl: getElementById("itemCatalog"),
  label: "Properties",
  searchPlaceholder: "Filter properties…",
  emptyMessage: "No matching properties.",
  onChange: nextSelected => {
   config.selectedProperties = Array.isArray(nextSelected) ? nextSelected.slice() : [];
   config.page = 0;
   renderCatalog(config);
  }
 });
 return config.facetController;
}
function _captureItemCatalogFocus() {
 return captureLibraryFocus(getElementById("itemCatalog"), {
  ignoreIds: new Set(["itemSearch", "itemSort", "itemShopPricePct"]),
  treeNodeClass: "itemTreeNodeBtn",
  treeExpanderClass: "itemTreeExpanderBtn",
  crumbClass: "itemTreeCrumbBtn",
  customCapture: ae => {
   if (ae.classList?.contains("libFacetSearchInput")) return null;
   if (ae.classList?.contains("libFacetOptionBtn")) {
    return { kind: "facetOption", key: ae.dataset.facetKey || "" };
   }
   if (ae.classList?.contains("libActiveFacetChip")) {
    return { kind: "facetChip", key: ae.dataset.facetKey || "" };
   }
   if (ae.classList?.contains("itemShopPresetBtn")) {
    return { kind: "pricePreset", mult: ae.dataset.priceMult || "" };
   }
   return null;
  }
 });
}
function _restoreItemCatalogFocus(focusInfo) {
 restoreLibraryFocus(getElementById("itemCatalog"), focusInfo, {
  treeNodeClass: "itemTreeNodeBtn",
  treeExpanderClass: "itemTreeExpanderBtn",
  crumbClass: "itemTreeCrumbBtn",
  searchId: "itemSearch",
  upIds: ["itemTreeUpBtn", "itemCatalogWidenBtn", "itemCatalogClearFiltersBtn"],
  prevPageId: "previousItemPage",
  nextPageId: "nextItemPage",
  customRestore: (info, tryFocus, esc) => {
   const dlg = getElementById("itemCatalog");
   if (info.kind === "facetOption") {
    if (tryFocus(dlg?.querySelector(`.libFacetOptionBtn[data-facet-key="${esc(info.key)}"]`))) return true;
    if (tryFocus(dlg?.querySelector(".libFacetSearchInput"))) return true;
    tryFocus(getElementById("itemPropertyFilterBtn"));
    return true;
   }
   if (info.kind === "facetChip") {
    if (tryFocus(dlg?.querySelector(`.libActiveFacetChip[data-facet-key="${esc(info.key)}"]`))) return true;
    if (tryFocus(dlg?.querySelector(".libActiveFacetChip"))) return true;
    if (tryFocus(getElementById("itemPropertyFilterBtn"))) return true;
    tryFocus(getElementById("itemSearch"));
    return true;
   }
   if (info.kind === "pricePreset") {
    if (tryFocus(dlg?.querySelector(`.itemShopPresetBtn[data-price-mult="${esc(info.mult)}"]`))) return true;
    tryFocus(getElementById("itemShopPricePct"));
    return true;
   }
   return false;
  }
 });
}
function _renderItemCatalogTreeNav(config, taxState, hasSearchQuery) {
 const { fullTree, filteredTree, resolved } = taxState;
 if (!Array.isArray(config.taxonomyPath) || resolved.validPath.length !== config.taxonomyPath.length) {
  config.taxonomyPath = resolved.validPath.slice();
 }
 if (!(config.expandedPaths instanceof Set)) config.expandedPaths = new Set();
 const resetBtn = getElementById("itemResetFiltersBtn");
 if (resetBtn) {
  resetBtn.textContent = typeof LIBRARY_SHELL_COPY !== "undefined" ? LIBRARY_SHELL_COPY.reset : "Reset";
  const hasPropFilters = Array.isArray(config.selectedProperties) && config.selectedProperties.length > 0;
  resetBtn.hidden = !(hasSearchQuery || resolved.validPath.length > 0 || hasPropFilters);
 }
 renderLibraryBreadcrumbs(getElementById("itemTreeBreadcrumbs"), {
  resolved,
  filteredTree,
  hideAtRoot: true,
  barEl: getElementById("itemTreeBreadcrumbBar"),
  upBtn: getElementById("itemTreeUpBtn"),
  crumbClass: "itemTreeCrumbBtn",
  sepClass: "itemTreeCrumbSep",
  countClass: "itemTreeCount",
  onSelectPath: nextPath => {
   config.taxonomyPath = nextPath;
   _ensureItemPathExpanded(config, config.taxonomyPath);
   config.page = 0;
   renderCatalog(config);
  }
 });
 renderLibraryTreeSidebar(getElementById("itemTreeList"), {
  fullTree,
  filteredTree,
  resolved,
  expandedPaths: config.expandedPaths,
  hasActiveSearch: hasSearchQuery,
  nodeClass: "itemTreeNodeBtn",
  rootClass: "itemTreeRootBtn",
  groupClass: "itemTreeGroup",
  itemClass: "itemTreeItem",
  rowClass: "itemTreeRow",
  expanderClass: "itemTreeExpanderBtn",
  spacerClass: "itemTreeLeafSpacer",
  labelClass: "itemTreeNodeLabel",
  countClass: "itemTreeCount",
  emptyHintClass: "muted itemTreeEmptyHint",
  emptyHint: "No categories match your search.",
  onSelectRoot: () => {
   config.taxonomyPath = [];
   config.page = 0;
   renderCatalog(config);
  },
  onToggleExpand: pathKey => {
   if (config.expandedPaths.has(pathKey)) config.expandedPaths.delete(pathKey);
   else config.expandedPaths.add(pathKey);
   renderCatalog(config);
  },
  onSelectNode: (child, isSelected, pathKey) => {
   if (isSelected && child.isLeaf) {
    config.taxonomyPath = child.path.slice(0, -1);
   } else {
    config.taxonomyPath = child.path.slice();
    if (!child.isLeaf) config.expandedPaths.add(pathKey);
    _ensureItemPathExpanded(config, child.path.slice(0, -1));
   }
   config.page = 0;
   renderCatalog(config);
  }
 });
}
function resolveFeatTaxonomyPath(feat) {
 if (!feat || typeof feat !== "object") return [];
 const cat = categoryOf("feat", feat) || "Expanded";
 const sub = feat.prerequisite ? "With Prerequisite" : "No Prerequisite";
 return [cat, sub];
}
function buildFeatTaxonomyTree(feats) {
 const list = Array.isArray(feats) ? feats : [];
 const rootLabel = typeof getLibraryShellStrings === "function"
  ? getLibraryShellStrings("feats").allRoot
  : "All feats";
 return buildLibraryTaxonomyTree(list, {
  rootLabel,
  getPath: row => resolveFeatTaxonomyPath(row),
  compareChildren: (_parentName, depth, a, b) => {
   if (depth === 0) {
    if (a.name === "Core" && b.name !== "Core") return -1;
    if (b.name === "Core" && a.name !== "Core") return 1;
   }
   if (depth === 1) {
    if (a.name === "No Prerequisite" && b.name !== "No Prerequisite") return -1;
    if (b.name === "No Prerequisite" && a.name !== "No Prerequisite") return 1;
   }
   return a.name.localeCompare(b.name);
  }
 });
}
function computeFeatTaxonomyState(rawFeats = null, opts = {}) {
 const src = Array.isArray(rawFeats)
  ? rawFeats
  : (typeof SW5E_FEATS !== "undefined" && Array.isArray(SW5E_FEATS) ? SW5E_FEATS : []);
 const query = String(opts.query || "").trim().toLowerCase();
 const sort = String(opts.sort || "name");
 const availOnly = Boolean(opts.availOnly);
 const asiOnly = Boolean(opts.asiOnly);
 const taxonomyPath = Array.isArray(opts.taxonomyPath)
  ? opts.taxonomyPath.map(s => String(s || "").trim()).filter(Boolean)
  : [];
 const ownedSet = opts.ownedNames instanceof Set
  ? opts.ownedNames
  : (Array.isArray(opts.ownedNames) ? new Set(opts.ownedNames) : new Set());
 const hasFn = typeof opts.has === "function" ? opts.has : (name => ownedSet.has(name));
 const getPrereq = typeof opts.getFeatPrereq === "function" ? opts.getFeatPrereq : (() => ({ met: true, reason: "" }));
 const getChain = typeof opts.getFeatChain === "function" ? opts.getFeatChain : (() => null);
 const fullTree = buildFeatTaxonomyTree(src);
 const scopedWithoutPath = src.filter(row => {
  if (!row || !row.name) return false;
  if (asiOnly && !(row.attributes && row.attributes.length)) return false;
  if (query && !_catalogSearchText("feat", row).includes(query)) return false;
  if (availOnly && !hasFn(row.name) && !getPrereq(row).met && !getChain(row)?.canAutoUnlock) return false;
  return true;
 });
 const filteredTree = buildFeatTaxonomyTree(scopedWithoutPath);
 const resolved = resolveLibraryTreeNode(fullTree, taxonomyPath);
 const filteredNode = findLibraryTreeNode(filteredTree, resolved.validPath);
 let items = scopedWithoutPath.filter(row => {
  if (!resolved.validPath.length) return true;
  const fPath = resolveFeatTaxonomyPath(row);
  if (fPath.length < resolved.validPath.length) return false;
  for (let i = 0; i < resolved.validPath.length; i++) {
   if (fPath[i] !== resolved.validPath[i]) return false;
  }
  return true;
 });
 const names = (a, b) => a.name.localeCompare(b.name);
 const byFeatAvail = (a, b) => {
  const aOk = hasFn(a.name) || getPrereq(a).met || Boolean(getChain(a)?.canAutoUnlock);
  const bOk = hasFn(b.name) || getPrereq(b).met || Boolean(getChain(b)?.canAutoUnlock);
  return Number(bOk) - Number(aOk);
 };
 const featComparators = {
  "name-alpha": names,
  "name-desc": (a, b) => names(b, a),
  category: (a, b) => categoryOf("feat", a).localeCompare(categoryOf("feat", b)) || names(a, b),
  level: (a, b) => (Number(a.prerequisite?.match(/\d+(?=\w* level)/i)?.[0]) || 0) -
   (Number(b.prerequisite?.match(/\d+(?=\w* level)/i)?.[0]) || 0) || names(a, b),
  owned: (a, b) => Number(hasFn(b.name)) - Number(hasFn(a.name)) || names(a, b)
 };
 const cmp = featComparators[sort] || names;
 if (query && (sort === "name" || sort === "name-alpha")) {
  items = rankLibrarySearchMatches(items, query, {
   getName: row => row.name,
   primaryGroup: sort === "name" ? byFeatAvail : null,
   tieBreaker: names
  });
 } else {
  items.sort((a, b) => (sort === "name" ? byFeatAvail(a, b) : 0) || cmp(a, b));
 }
 return {
  fullTree,
  filteredTree,
  resolved,
  filteredNode,
  items,
  outsideAllCount: filteredTree.count,
  totalCount: fullTree.count,
  matchedCount: items.length
 };
}
function _syncFeatSidebarVisibility(config) {
 if (typeof syncLibrarySidebarVisibility !== "function") return;
 syncLibrarySidebarVisibility({
  collapsed: Boolean(config?.sidebarCollapsed),
  splitEl: getElementById("featCatalogSplit"),
  sidebarEl: getElementById("featTreeSidebar"),
  toggleBtn: getElementById("featTreeToggleBtn")
 });
}
function _captureFeatCatalogFocus() {
 if (typeof captureLibraryFocus !== "function") return null;
 return captureLibraryFocus(getElementById("featCatalog"), {
  ignoreIds: new Set(["featSearch", "featSort"]),
  treeNodeClass: "itemTreeNodeBtn",
  treeExpanderClass: "itemTreeExpanderBtn",
  crumbClass: "itemTreeCrumbBtn"
 });
}
function _restoreFeatCatalogFocus(focusInfo) {
 if (typeof restoreLibraryFocus !== "function") return;
 restoreLibraryFocus(getElementById("featCatalog"), focusInfo, {
  treeNodeClass: "itemTreeNodeBtn",
  treeExpanderClass: "itemTreeExpanderBtn",
  crumbClass: "itemTreeCrumbBtn",
  searchId: "featSearch",
  upIds: ["featTreeUpBtn", "featCatalogWidenBtn", "featCatalogClearFiltersBtn"],
  prevPageId: "previousFeatPage",
  nextPageId: "nextFeatPage"
 });
}
function _renderFeatCatalogTreeNav(config, taxState, hasActiveFilters) {
 const { fullTree, filteredTree, resolved } = taxState;
 if (!Array.isArray(config.taxonomyPath) || resolved.validPath.length !== config.taxonomyPath.length) {
  config.taxonomyPath = resolved.validPath.slice();
 }
 if (!(config.expandedPaths instanceof Set)) config.expandedPaths = new Set();
 const resetBtn = getElementById("featResetFiltersBtn");
 if (resetBtn) {
  resetBtn.textContent = typeof LIBRARY_SHELL_COPY !== "undefined" ? LIBRARY_SHELL_COPY.reset : "Reset";
  resetBtn.hidden = !(hasActiveFilters || resolved.validPath.length > 0);
 }
 if (typeof renderLibraryBreadcrumbs === "function") {
  renderLibraryBreadcrumbs(getElementById("featTreeBreadcrumbs"), {
   resolved,
   filteredTree,
   hideAtRoot: true,
   barEl: getElementById("featTreeBreadcrumbBar"),
   upBtn: getElementById("featTreeUpBtn"),
   crumbClass: "itemTreeCrumbBtn",
   sepClass: "itemTreeCrumbSep",
   countClass: "itemTreeCount",
   onSelectPath: nextPath => {
    config.taxonomyPath = nextPath;
    if (typeof ensureLibraryPathExpanded === "function") {
     ensureLibraryPathExpanded(config.expandedPaths, nextPath);
    }
    config.page = 0;
    renderCatalog(config);
   }
  });
 }
 if (typeof renderLibraryTreeSidebar === "function") {
  renderLibraryTreeSidebar(getElementById("featTreeList"), {
   fullTree,
   filteredTree,
   resolved,
   expandedPaths: config.expandedPaths,
   hasActiveSearch: hasActiveFilters,
   nodeClass: "itemTreeNodeBtn",
   rootClass: "itemTreeRootBtn",
   groupClass: "itemTreeGroup",
   itemClass: "itemTreeItem",
   rowClass: "itemTreeRow",
   expanderClass: "itemTreeExpanderBtn",
   spacerClass: "itemTreeLeafSpacer",
   labelClass: "itemTreeNodeLabel",
   countClass: "itemTreeCount",
   emptyHintClass: "muted itemTreeEmptyHint",
   emptyHint: "No categories match the active filters.",
   onSelectRoot: () => {
    config.taxonomyPath = [];
    config.page = 0;
    renderCatalog(config);
   },
   onToggleExpand: pathKey => {
    if (config.expandedPaths.has(pathKey)) config.expandedPaths.delete(pathKey);
    else config.expandedPaths.add(pathKey);
    renderCatalog(config);
   },
   onSelectNode: (child, isSelected, pathKey) => {
    if (isSelected && child.isLeaf) {
     config.taxonomyPath = child.path.slice(0, -1);
    } else {
     config.taxonomyPath = child.path.slice();
     if (!child.isLeaf) config.expandedPaths.add(pathKey);
     if (typeof ensureLibraryPathExpanded === "function") {
      ensureLibraryPathExpanded(config.expandedPaths, child.path.slice(0, -1));
     }
    }
    config.page = 0;
    renderCatalog(config);
   }
  });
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
 return withEffectCache(run);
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
 const fb = key === "feat" ? featBudgetStats(profile, session) : null;
 const remainingFeatBudget = (fb && fb.hasBudget && fb.expected > 0)
  ? Math.max(0, fb.expected - fb.counted)
  : Infinity;
 const prereqMap = key === "feat" ? new Map() : null;
 const getFeatPrereq = row => {
  if (!prereqMap) return {met: true, reason: ""};
  let res = prereqMap.get(row.name);
  if (!res) {
   res = checkFeatPrerequisite(profile, session, row);
   prereqMap.set(row.name, res);
  }
  return res;
 };
 const chainMap = key === "feat" ? new Map() : null;
 const getFeatChain = row => {
  if (!chainMap || has(row.name) || getFeatPrereq(row).met) return null;
  if (!chainMap.has(row.name)) {
   chainMap.set(row.name, resolvePrerequisiteChain("feat", row.name, profile, session, { remainingBudget: remainingFeatBudget }));
  }
  return chainMap.get(row.name);
 };
 const savedItemFocus = key === "item" ? _captureItemCatalogFocus() : null;
 const savedFeatFocus = key === "feat" ? _captureFeatCatalogFocus() : null;
 let itemTaxState = null;
 let featTaxState = null;
 let results;
 const itemPriceMultiplier = key === "item" ? normalizeItemShopPriceMultiplier(config.priceMultiplier) : 1;
 if (key === "item") {
  _syncItemShopPriceBar(config);
  const activeProps = Array.isArray(config.selectedProperties) ? config.selectedProperties : [];
  itemTaxState = computeItemTaxonomyState(config.source, {
   query: search,
   sort,
   taxonomyPath: Array.isArray(config.taxonomyPath) ? config.taxonomyPath : [],
   properties: activeProps,
   ownedNames: ownedSet
  });
  _renderItemCatalogTreeNav(config, itemTaxState, Boolean(search) || activeProps.length > 0);
  _syncItemSidebarVisibility(config);
  const facetCtrl = _ensureItemFacetController(config);
  if (facetCtrl) {
   facetCtrl.render({ facetData: itemTaxState.facetData, selectedKeys: activeProps });
  }
  results = itemTaxState.items;
 } else if (key === "feat" && typeof buildLibraryTaxonomyTree === "function") {
  featTaxState = computeFeatTaxonomyState(config.source, {
   query: search,
   sort,
   availOnly,
   asiOnly,
   taxonomyPath: Array.isArray(config.taxonomyPath) ? config.taxonomyPath : [],
   ownedNames: ownedSet,
   has,
   getFeatPrereq,
   getFeatChain
  });
  _renderFeatCatalogTreeNav(config, featTaxState, Boolean(search || availOnly || asiOnly));
  _syncFeatSidebarVisibility(config);
  results = featTaxState.items;
 } else {
  const baseResults = config.source.filter(row => {
   if (category && categoryOf(key, row) !== category) return false;
   if (asiOnly && !(row.attributes && row.attributes.length)) return false;
   if (search && !_catalogSearchText(key, row).includes(search)) return false;
   if (availOnly && !has(row.name) && !getFeatPrereq(row).met && !getFeatChain(row)?.canAutoUnlock) return false;
   return true;
  });
  const cmp = comparators[sort] || names;
  if (key === "feat") {
   const byFeatAvail = (a, b) => {
    const aOk = has(a.name) || getFeatPrereq(a).met || Boolean(getFeatChain(a)?.canAutoUnlock);
    const bOk = has(b.name) || getFeatPrereq(b).met || Boolean(getFeatChain(b)?.canAutoUnlock);
    return Number(bOk) - Number(aOk);
   };
   if (search && (sort === "name" || sort === "name-alpha")) {
    results = rankLibrarySearchMatches(baseResults, search, {
     getName: row => row.name,
     primaryGroup: sort === "name" ? byFeatAvail : null,
     tieBreaker: names
    });
   } else {
    results = baseResults.sort((a, b) => (sort === "name" ? byFeatAvail(a, b) : 0) || cmp(a, b));
   }
  } else if (search && (sort === "name" || sort === "name-alpha" || !comparators[sort])) {
   results = rankLibrarySearchMatches(baseResults, search, {
    getName: row => row.name,
    tieBreaker: names
   });
  } else {
   results = baseResults.sort(cmp);
  }
 }
 const pages = Math.max(1, Math.ceil(results.length / managerPageSize));
 config.page = clamp(config.page || 0, 0, pages - 1);
 const start = config.page * managerPageSize;
 if (key === "item") {
  const creditsEl = getElementById("itemCatalogCredits");
  if (creditsEl) {
   const balance = Number.isFinite(session?.credits) && session.credits > 0 ? session.credits : 0;
   creditsEl.replaceChildren();
   prependUiIcon(creditsEl, "creditSw5e", { className: "swUiIcon--inline", hostClass: "has-ui-icon" });
   const valSpan = document.createElement("span");
   valSpan.textContent = balance.toLocaleString() + " credits";
   creditsEl.append(valSpan);
   creditsEl.setAttribute("aria-label", "Available credits: " + balance.toLocaleString());
  }
 }
 const root = getElementById(config.results);
 root.replaceChildren();
 if (key === "item" && results.length === 0) {
  const activePropCount = Array.isArray(config.selectedProperties) ? config.selectedProperties.length : 0;
  const totalMatchesOutsidePath = itemTaxState ? (itemTaxState.outsideAllCount || 0) : 0;
  const hasScopedPath = Array.isArray(config.taxonomyPath) && config.taxonomyPath.length > 0;
  renderLibraryEmptyState(root, {
   domainPlural: "items",
   wrapClass: "itemCatalogEmptyState libEmptyState",
   canSearchAll: (hasScopedPath || activePropCount > 0) && totalMatchesOutsidePath > 0,
   outsidePathCount: totalMatchesOutsidePath,
   widenBtnId: "itemCatalogWidenBtn",
   onSearchAll: () => {
    config.taxonomyPath = [];
    config.selectedProperties = [];
    config.facetController?.reset();
    config.page = 0;
    renderCatalog(config);
   },
   canClearFilters: Boolean(search || hasScopedPath || activePropCount > 0),
   clearBtnId: "itemCatalogClearFiltersBtn",
   onClearFilters: () => {
    const sEl = getElementById("itemSearch");
    if (sEl) sEl.value = "";
    config.taxonomyPath = [];
    config.selectedProperties = [];
    config.facetController?.reset();
    config.page = 0;
    renderCatalog(config);
   }
  });
 }
 if (key === "feat" && results.length === 0 && typeof renderLibraryEmptyState === "function") {
  const hasScopedPath = Array.isArray(config.taxonomyPath) && config.taxonomyPath.length > 0;
  const outsideCount = featTaxState ? (featTaxState.outsideAllCount || 0) : 0;
  renderLibraryEmptyState(root, {
   domainPlural: "feats",
   wrapClass: "itemCatalogEmptyState libEmptyState",
   canSearchAll: hasScopedPath && outsideCount > 0,
   outsidePathCount: outsideCount,
   widenBtnId: "featCatalogWidenBtn",
   onSearchAll: () => {
    config.taxonomyPath = [];
    config.page = 0;
    renderCatalog(config);
   },
   canClearFilters: Boolean(search || availOnly || asiOnly || hasScopedPath),
   clearBtnId: "featCatalogClearFiltersBtn",
   onClearFilters: () => {
    const sEl = getElementById("featSearch");
    if (sEl) sEl.value = "";
    for (const toggleId of ["featAvailableOnly", "featAsiOnly"]) {
     getElementById(toggleId)?.setAttribute("aria-pressed", "false");
    }
    config.taxonomyPath = [];
    config.page = 0;
    renderCatalog(config);
   }
  });
 }
 const hasLockedFeatsInResults = key === "feat" && sort === "name" && results.some(r => !has(r.name) && !getFeatPrereq(r).met && !getFeatChain(r)?.canAutoUnlock);
 let showedAvailableHeader = false;
 let showedLockedHeader = false;
 for (const row of results.slice(start, start + managerPageSize)) {
  const present = has(row.name);
  const prereq = getFeatPrereq(row);
  const chain = key === "feat" ? getFeatChain(row) : null;
  const canAutoUnlock = Boolean(chain && chain.canAutoUnlock);
  const isFeatLocked = key === "feat" && !present && !prereq.met && !canAutoUnlock;
  if (key === "feat" && sort === "name" && hasLockedFeatsInResults && !isFeatLocked && !showedAvailableHeader) {
   showedAvailableHeader = true;
   if (typeof renderLibrarySectionHeader === "function") renderLibrarySectionHeader(root, "available");
   else appendText(root, "h3", "Available").className = "libSectionHeading";
  }
  if (isFeatLocked && sort === "name" && !showedLockedHeader) {
   showedLockedHeader = true;
   if (typeof renderLibrarySectionHeader === "function") renderLibrarySectionHeader(root, "locked");
   else appendText(root, "h3", "Prerequisites Not Met").className = "libSectionHeading";
  }
  const repeatable = key === "feat" && isRepeatableFeat(row);
  const ownedCount = key === "feat" ? (session.feats || []).filter(f => normalizeName(f.name) === normalizeName(row.name)).length : 0;
  const atMaxRepeats = Boolean(row.maxCount && ownedCount >= row.maxCount);
  const ownedBlocked = key === "feat" && ((present && !repeatable) || atMaxRepeats);
  const prereqBlocked = key === "feat" && !present && !prereq.met && !canAutoUnlock;
  const disabled = ownedBlocked || prereqBlocked;
  const statusReason = (!present && !prereq.met) ? (chain?.reason || prereq.reason) : "";
  const hasLibRow = typeof createLibraryRow === "function";
  const summaryText = key === "item"
   ? itemSummary(row, itemPriceMultiplier, { omitCategory: hasLibRow })
   : [
     statusReason,
     row.prerequisite ? ("Prerequisite: " + row.prerequisite) : "",
     formatSourceBook(row.source)
    ].filter(Boolean).join(" · ");
  let controls;
  if (key === "item" && hasLibRow) {
   const catLabel = formatCategory(row.category);
   const itemPills = [];
   if (catLabel) itemPills.push({ label: catLabel, tone: "neutral" });
   if (present) itemPills.push({ label: "Owned", tone: "blue" });
   controls = createLibraryRow(root, {
    rowClass: "item catalogItem libRow",
    triggerClass: "rowTrigger libRowTrigger",
    topLineClass: "libRowTop",
    titleTag: "b",
    title: row.name,
    pills: itemPills,
    summary: summaryText,
    onInspect: () => showItem(row.name)
   }).actions;
  } else if (key === "feat" && hasLibRow) {
   const catLabel = categoryOf("feat", row);
   const featPills = [];
   if (catLabel) featPills.push({ label: catLabel, tone: "neutral" });
   if (row.attributes && row.attributes.length) featPills.push({ label: "+1 Ability", tone: "neutral" });
   if (isRepeatableFeat(row)) featPills.push({ label: "Repeatable", tone: "neutral" });
   if (present && !ownedBlocked) featPills.push({ label: "Owned", tone: "blue" });
   controls = createLibraryRow(root, {
    rowClass: "item catalogItem libRow",
    triggerClass: "rowTrigger libRowTrigger",
    topLineClass: "libRowTop",
    titleTag: "b",
    title: row.name,
    pills: featPills,
    summary: summaryText,
    onInspect: () => showFeat(row.name)
   }).actions;
  } else {
   controls = collectionRow(root, row.name, summaryText,
    () => key === "item" ? showItem(row.name) : showFeat(row.name));
  }
  const catalogBuildLocked = isActorBuildLocked();
  if (!catalogBuildLocked) {
   if (key === "item") {
    const buyState = itemPurchaseState(row, session.credits, itemPriceMultiplier);
    if (buyState.showBuy) {
     const buyStack = document.createElement("span");
     buyStack.className = "catalogBuyStack";
     const buyBtn = appendText(buyStack, "button", buyState.label);
     buyBtn.type = "button";
     buyBtn.className = "catalogBuyBtn";
     buyBtn.setAttribute("aria-label", "Buy " + row.name + " for " + buyState.cost.toLocaleString() + " credits");
     buyBtn.disabled = !buyState.affordable;
     if (!buyState.affordable && buyState.disabledReason) {
      const shortfallEl = appendText(buyStack, "span", buyState.disabledReason);
      shortfallEl.className = "catalogBuyShortfall";
     }
     controls.append(buyStack);
     buyBtn.addEventListener("click", () => {
      if (isActorBuildLocked()) return;
      const liveCredits = Number.isFinite(app.character?.session?.credits) ? app.character.session.credits : 0;
      const liveMult = normalizeItemShopPriceMultiplier(config.priceMultiplier);
      const liveBuy = itemPurchaseState(row, liveCredits, liveMult);
      if (!liveBuy.showBuy || !liveBuy.affordable) return;
      const multSuffix = liveMult !== 1 ? (" · " + formatItemShopMultiplier(liveMult)) : "";
      const buyMsg = appendMissingAmmoNote(
       "Bought " + row.name + " (" + liveBuy.cost.toLocaleString() + " cr" + multSuffix + ")",
       app.character?.session || session,
       row
      );
      update(buyMsg, next => {
       applyItemPurchase(next, row, liveMult);
      });
     });
    }
    if (isCatalogAddAndEquipEligible(row)) {
     ownedControl(controls, "Add & Equip", row.name, event => {
      if (isActorBuildLocked()) return;
      const liveSession = app.character?.session || session;
      const existing = Array.isArray(liveSession?.equipped)
       ? liveSession.equipped.find(entry => entry.name === row.name)
       : null;
      confirmEquipWithSwaps({
       session: liveSession,
       itemName: row.name,
       rule: row,
       excludeItemId: existing ? existing.id : null,
       trigger: event?.currentTarget || null,
       confirmLabel: "Add & equip",
       onConfirm: conflicts => {
        const swappedNames = (conflicts || []).map(c => c.name).filter(Boolean);
        const baseMsg = swappedNames.length
         ? ("Added & equipped " + row.name + " (unequipped " + swappedNames.join(", ") + ")")
         : ("Added & equipped " + row.name);
        const msg = appendMissingAmmoNote(baseMsg, app.character?.session || liveSession, row);
        update(msg, next => {
         addAndEquipEquipmentEntry(next, row.name, row);
        });
       }
      });
     }, undefined, "catalogAddEquipBtn");
    }
   }
   const label = ownedBlocked ? "Owned" : canAutoUnlock ? "Add + Prereq" : prereqBlocked ? "Locked" : (present && key === "item" ? "Add another" : "Add");
   const button = ownedControl(controls, label, row.name, event => {
    if (isActorBuildLocked()) return;
    if (key === "item") {
     const addMsg = appendMissingAmmoNote("Added " + row.name, app.character?.session || session, row);
     update(addMsg, next => {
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
   if (prereqBlocked && statusReason) {
    appendDisabledReasonPill(controls, statusReason, { before: button, dedupeRoot: controls.parentElement });
   }
  }
 }
 const titleCase = key === "item" ? "Item" : "Feat";
 if ((key === "item" || key === "feat") && typeof renderLibraryPagination === "function") {
  const taxTotal = key === "item"
   ? (itemTaxState ? itemTaxState.totalCount : config.source.length)
   : (featTaxState ? featTaxState.totalCount : config.source.length);
  renderLibraryPagination({
   totalFiltered: results.length,
   totalCatalog: taxTotal,
   page: config.page,
   totalPages: pages,
   domainPlural: key === "item" ? "items" : "feats",
   statusEl: getElementById(key + "PageStatus"),
   pageLabelEl: getElementById(key + "PageIndicator"),
   navEl: getElementById(key + "Pages"),
   prevBtn: getElementById("previous" + titleCase + "Page"),
   nextBtn: getElementById("next" + titleCase + "Page"),
   describedById: key + "PageStatus"
  });
 } else {
  getElementById(key + "PageStatus").textContent = results.length ?
   "Showing " + (start + 1) + "–" + Math.min(start + managerPageSize, results.length) + " of " + results.length + " (page " + (config.page + 1) + "/" + pages + ")" : "0 matches";
  getElementById(key + "Pages").hidden = pages < 2;
  getElementById("previous" + titleCase + "Page").disabled = config.page === 0;
  getElementById("next" + titleCase + "Page").disabled = config.page === pages - 1;
 }
 getElementById(config.feedback).hidden = !notice;
 getElementById(config.notice).textContent = notice;
 getElementById(config.undo).disabled = !app.history.length;
 if (savedItemFocus) _restoreItemCatalogFocus(savedItemFocus);
 if (savedFeatFocus) _restoreFeatCatalogFocus(savedFeatFocus);
}
function wireCollections() {
 for (const config of managerDefinitions) {
  const {key} = config;
  const cap = key === "item" ? "Item" : "Feat";
  const dialog = getElementById(key + "Catalog");
  const search = getElementById(key + "Search");
  const sort = getElementById(key + "Sort");
  config.category = "";
  if (key === "item") {
   config.taxonomyPath = [];
   config.expandedPaths = new Set();
   config.selectedProperties = [];
   config.facetController = null;
   config.sidebarCollapsed = false;
   config.priceMultiplier = 1;
   config.priceBarMobileOpen = false;
   _ensureItemShopPriceBar(config);
   getElementById("itemTreeToggleBtn")?.addEventListener("click", () => {
    config.sidebarCollapsed = !config.sidebarCollapsed;
    _syncItemSidebarVisibility(config);
   });
   getElementById("itemTreeUpBtn")?.addEventListener("click", () => {
    if (Array.isArray(config.taxonomyPath) && config.taxonomyPath.length > 0) {
     config.taxonomyPath = config.taxonomyPath.slice(0, -1);
     config.page = 0;
     renderCatalog(config);
    }
   });
   getElementById("itemResetFiltersBtn")?.addEventListener("click", () => {
    search.value = "";
    config.taxonomyPath = [];
    config.selectedProperties = [];
    config.facetController?.reset();
    config.page = 0;
    renderCatalog(config);
    search?.focus?.({ preventScroll: true });
   });
  }
  if (key === "feat") {
   config.taxonomyPath = [];
   config.expandedPaths = new Set();
   config.sidebarCollapsed = false;
   getElementById("featTreeToggleBtn")?.addEventListener("click", () => {
    config.sidebarCollapsed = !config.sidebarCollapsed;
    _syncFeatSidebarVisibility(config);
   });
   getElementById("featTreeUpBtn")?.addEventListener("click", () => {
    if (Array.isArray(config.taxonomyPath) && config.taxonomyPath.length > 0) {
     config.taxonomyPath = config.taxonomyPath.slice(0, -1);
     config.page = 0;
     renderCatalog(config);
    }
   });
   getElementById("featResetFiltersBtn")?.addEventListener("click", () => {
    search.value = "";
    for (const toggleId of ["featAvailableOnly", "featAsiOnly"]) {
     getElementById(toggleId)?.setAttribute("aria-pressed", "false");
    }
    config.taxonomyPath = [];
    config.page = 0;
    renderCatalog(config);
    search?.focus?.({ preventScroll: true });
   });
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
   if (isActorBuildLocked()) return;
   _catalogTrigger = event?.currentTarget || getElementById("open" + cap + "Catalog");
   const openNow = () => {
    search.value = "";
    config.category = "";
    config.page = 0;
    if (key === "item") {
     config.taxonomyPath = [];
     config.expandedPaths = new Set();
     config.selectedProperties = [];
     config.facetController?.reset();
     config.priceBarMobileOpen = false;
     config.sidebarCollapsed = Boolean(typeof window !== "undefined" && window.innerWidth <= 760);
    }
    if (key === "feat") {
     config.taxonomyPath = [];
     config.expandedPaths = new Set();
     config.sidebarCollapsed = Boolean(typeof window !== "undefined" && window.innerWidth <= 760);
     for (const toggleId of ["featAvailableOnly", "featAsiOnly"]) {
      getElementById(toggleId)?.setAttribute("aria-pressed", "false");
     }
    }
    if (!dialog.open) dialog.showModal();
    renderCatalog(config);
    search.focus();
   };
   if (key === "item") {
    const deps = [];
    if (typeof buildLibraryTaxonomyTree !== "function" && typeof loadLazyScript === "function") {
     deps.push(loadLazyScript("application/library-shell.js"));
    }
    if (typeof SW5E_EQUIPMENT === "undefined" && typeof ensureLazyCatalogs === "function") {
     deps.push(ensureLazyCatalogs(["equipment"]));
    }
    if (deps.length) {
     Promise.all(deps).then(openNow).catch(openNow);
     return;
    }
   }
   if (key === "feat") {
    const deps = [];
    if (typeof buildLibraryTaxonomyTree !== "function" && typeof loadLazyScript === "function") {
     deps.push(loadLazyScript("application/library-shell.js"));
    }
    if (key === "feat" && typeof SW5E_FEATS === "undefined" && typeof ensureLazyCatalogs === "function") {
     deps.push(ensureLazyCatalogs(["feats"]));
    }
    if (deps.length) {
     Promise.all(deps).then(openNow).catch(openNow);
     return;
    }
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
  const onSearchInput = _debounceFn(() => { config.page = 0; renderCatalog(config); }, 120);
  search?.addEventListener("input", onSearchInput);
  sort?.addEventListener("change", () => {
   config.page = 0;
   renderCatalog(config);
  });
  for (const [direction, delta] of [["previous", -1], ["next", 1]]) {
   getElementById(direction + cap + "Page").addEventListener("click", () => {
    config.page += delta;
    renderCatalog(config);
    getElementById(key + "CatalogResults").scrollTop = 0;
    if (key === "item" || key === "feat") {
     const mainPane = getElementById(key + "CatalogMain");
     if (mainPane) mainPane.scrollTop = 0;
    }
   });
  }
  getElementById(config.undo).addEventListener("click", undo);
 }
 const onColSearch = _debounceFn(() => { if (app.character) withEffectCache(() => renderCollections(app.character.profile, app.character.session)); }, 120);
 getElementById("inventorySearch")?.addEventListener("input", onColSearch);
 getElementById("inventoryEquippedOnly")?.addEventListener("click", ev => {
  const b = ev.currentTarget;
  b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
  if (app.character) withEffectCache(() => renderCollections(app.character.profile, app.character.session));
 });
 getElementById("ownedFeatSearch")?.addEventListener("input", onColSearch);
}
