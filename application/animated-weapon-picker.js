"use strict";
/* Shared Eligible-Weapon Picker UI (Pass 8.F8b: Animate Weapon, Saber Dance, Saber Storm & sibling weaponSelectSpec entries).
   Lazy-loaded via loadLazyScript("application/animated-weapon-picker.js"); excluded from index.html, precached in sw.js. */

const ANIMATED_WEAPON_DAMAGE_TYPES = Object.freeze([
  "energy", "kinetic", "ion", "sonic", "acid", "cold", "fire", "lightning"
]);

function animatedWeaponFilterLabel(filter) {
  const f = String(filter || "lightOrVibro");
  if (f === "lightOrVibro") return "lightweapons & vibroweapons";
  if (f === "lightweapon") return "lightweapons";
  if (f === "vibroweapon") return "vibroweapons";
  if (f === "melee") return "melee weapons";
  return "weapons";
}

function resolveInitialAnimatedWeaponSelection(profile, session, spec) {
  if (!spec || typeof spec !== "object") {
    return { selected: [], fromDefaultSet: false, eligible: [] };
  }
  const eligible = typeof resolveEligibleAnimatedWeapons === "function"
    ? resolveEligibleAnimatedWeapons(profile, session, spec)
    : [];
  const maxCount = Math.max(1, Number(spec.maxCount) || 1);
  const eligById = new Map(eligible.map(w => [w.id, w]));
  const defKey = spec.persistDefaultSet && spec.defaultSetKey ? String(spec.defaultSetKey) : "";
  const savedRaw = (defKey && session?.animatedWeaponDefaults && Array.isArray(session.animatedWeaponDefaults[defKey]))
    ? session.animatedWeaponDefaults[defKey]
    : [];

  if (savedRaw.length) {
    const usedQty = new Map();
    const restored = [];
    for (const raw of savedRaw) {
      if (restored.length >= maxCount) break;
      if (!raw || typeof raw !== "object") continue;
      if (raw.source === "adhoc") {
        if (!spec.allowAdHoc) continue;
        const nm = String(raw.name || "").trim();
        if (!nm) continue;
        restored.push({
          id: String(raw.id || ("adhoc:" + normalizeName(nm))),
          name: nm,
          damageType: String(raw.damageType || "kinetic").trim().toLowerCase() || "kinetic",
          source: "adhoc"
        });
      } else {
        const refId = String(raw.itemId || raw.id || "").trim();
        const live = eligById.get(refId);
        if (!live) continue;
        const used = usedQty.get(refId) || 0;
        if (used >= (live.quantity || 1)) continue;
        usedQty.set(refId, used + 1);
        restored.push({
          id: live.id,
          itemId: live.id,
          name: live.name,
          damageType: live.damageType,
          source: "inventory"
        });
      }
    }
    if (restored.length) {
      return { selected: restored, fromDefaultSet: true, eligible };
    }
  }

  // Default pre-selection: prefer equipped eligible weapons first, up to maxCount
  const sorted = [...eligible].sort((a, b) => Number(Boolean(b.equipped)) - Number(Boolean(a.equipped)));
  const autoPicked = [];
  for (const w of sorted) {
    if (autoPicked.length >= maxCount) break;
    const copies = Math.min(w.quantity || 1, maxCount - autoPicked.length);
    for (let i = 0; i < copies; i++) {
      autoPicked.push({
        id: w.id,
        itemId: w.id,
        name: w.name,
        damageType: w.damageType,
        source: "inventory"
      });
    }
  }
  return { selected: autoPicked, fromDefaultSet: false, eligible };
}

function buildAnimatedWeaponPicker({ profile, session, spec, initialSelection = null, showDefaultToggle = false, onChange = null } = {}) {
  const maxCount = Math.max(1, Number(spec?.maxCount) || 1);
  const initRes = resolveInitialAnimatedWeaponSelection(profile, session, spec);
  const eligible = initRes.eligible;
  const fromDefaultSet = !initialSelection && initRes.fromDefaultSet;
  let selected = Array.isArray(initialSelection)
    ? initialSelection.slice(0, maxCount).map(x => ({ ...x }))
    : initRes.selected.map(x => ({ ...x }));
  let saveAsDefaultSet = false;
  let adHocOpen = false;
  let adHocDmgType = "kinetic";
  let adHocCounter = 0;

  const root = document.createElement("div");
  root.className = "animWeaponPicker";
  root.setAttribute("data-weapon-picker", "true");
  root.setAttribute("data-max-count", String(maxCount));

  const header = appendText(root, "div", "");
  header.className = "animWeaponHeader";
  const titleEl = appendText(header, "strong", maxCount === 1 ? "Animated weapon" : "Animated weapons");
  titleEl.className = "animWeaponTitle";
  const countEl = appendText(header, "span", "");
  countEl.className = "animWeaponCount";

  const filterNote = appendText(root, "small", "");
  filterNote.className = "muted animWeaponFilterNote";
  const rangeBits = [];
  if (Number(spec?.rangeFeet) > 0) rangeBits.push("within " + Number(spec.rangeFeet) + " ft");
  filterNote.textContent = "Eligible: " + animatedWeaponFilterLabel(spec?.filter)
    + (rangeBits.length ? (" (" + rangeBits.join(", ") + ")") : "")
    + (fromDefaultSet ? " · Pre-loaded from saved default set" : "");

  const invList = appendText(root, "div", "");
  invList.className = "row wrap animWeaponChipList";
  invList.setAttribute("role", "group");
  invList.setAttribute("aria-label", maxCount === 1 ? "Eligible animated weapon" : "Eligible animated weapons");

  const adHocListWrap = appendText(root, "div", "");
  adHocListWrap.className = "row wrap animWeaponAdHocChips";
  adHocListWrap.hidden = true;

  const adHocWrap = appendText(root, "div", "");
  adHocWrap.className = "animWeaponAdHocWrap";
  adHocWrap.hidden = !spec?.allowAdHoc;

  const notify = () => {
    if (typeof onChange === "function") {
      onChange({
        selected: selected.map(x => ({ ...x })),
        saveAsDefaultSet
      });
    }
  };

  const countSelectedForItem = itemId => selected.filter(s => s.source !== "adhoc" && (s.itemId || s.id) === itemId).length;

  let adHocAddSubmitBtn = null;
  const renderSlots = () => {
    countEl.textContent = selected.length + " / " + maxCount + " selected";
    invList.replaceChildren();
    if (!eligible.length) {
      const emptyMsg = appendText(invList, "small",
        "No eligible " + animatedWeaponFilterLabel(spec?.filter) + " in inventory." + (spec?.allowAdHoc ? " Add a nearby weapon below." : "")
      );
      emptyMsg.className = "muted animWeaponEmpty";
    } else {
      for (const w of eligible) {
        const slotCount = maxCount > 1 ? Math.min(w.quantity || 1, maxCount) : 1;
        const selectedForW = countSelectedForItem(w.id);
        const bonusParts = [];
        if (w.attackBonus) bonusParts.push((w.attackBonus > 0 ? "+" : "\u2212") + Math.abs(w.attackBonus) + " atk");
        if (w.damageBonus) bonusParts.push((w.damageBonus > 0 ? "+" : "\u2212") + Math.abs(w.damageBonus) + " dmg");
        const metaStr = [w.damageType, ...bonusParts].filter(Boolean).join(" · ");

        for (let slotIdx = 0; slotIdx < slotCount; slotIdx++) {
          const isPicked = slotIdx < selectedForW;
          const slotLabel = slotCount > 1 ? (w.name + " #" + (slotIdx + 1)) : w.name;
          const btn = appendText(invList, "button", slotLabel + (metaStr ? (" · " + metaStr) : ""));
          btn.type = "button";
          btn.className = "swPropChip animWeaponChip";
          btn.dataset.weaponSource = "inventory";
          btn.dataset.weaponId = w.id;
          btn.setAttribute("aria-pressed", String(isPicked));
          if (!isPicked && maxCount > 1 && selected.length >= maxCount) {
            btn.disabled = true;
          }
          btn.addEventListener("click", () => {
            if (maxCount === 1) {
              if (isPicked) selected = [];
              else selected = [{ id: w.id, itemId: w.id, name: w.name, damageType: w.damageType, source: "inventory" }];
            } else if (isPicked) {
              const removeIdx = selected.findIndex(s => s.source !== "adhoc" && (s.itemId || s.id) === w.id);
              if (removeIdx >= 0) selected.splice(removeIdx, 1);
            } else if (selected.length < maxCount) {
              selected.push({ id: w.id, itemId: w.id, name: w.name, damageType: w.damageType, source: "inventory" });
            }
            renderSlots();
            notify();
          });
        }
      }
    }

    const adHocSelected = selected.filter(s => s.source === "adhoc");
    adHocListWrap.replaceChildren();
    adHocListWrap.hidden = !adHocSelected.length;
    for (const ah of adHocSelected) {
      const chip = appendText(adHocListWrap, "button", ah.name + " · " + ah.damageType + " · Nearby \u00d7");
      chip.type = "button";
      chip.className = "swPropChip animWeaponChip is-adhoc";
      chip.dataset.weaponSource = "adhoc";
      chip.dataset.weaponId = ah.id;
      chip.setAttribute("aria-pressed", "true");
      chip.setAttribute("aria-label", "Remove nearby weapon " + ah.name);
      chip.addEventListener("click", () => {
        selected = selected.filter(s => s.id !== ah.id);
        renderSlots();
        notify();
      });
    }

    if (adHocAddSubmitBtn) {
      adHocAddSubmitBtn.disabled = maxCount > 1 && selected.length >= maxCount;
    }
  };

  if (spec?.allowAdHoc) {
    const toggleBtn = appendText(adHocWrap, "button", "+ Add nearby weapon");
    toggleBtn.type = "button";
    toggleBtn.className = "animWeaponAddToggle";
    toggleBtn.setAttribute("aria-expanded", "false");

    const formBox = appendText(adHocWrap, "div", "");
    formBox.className = "animWeaponAdHocForm";
    formBox.hidden = true;

    const nameRow = appendText(formBox, "div", "");
    nameRow.className = "animWeaponAdHocField";
    const nameLbl = appendText(nameRow, "label", "Nearby weapon name");
    nameLbl.className = "animWeaponAdHocLabel";
    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.className = "animWeaponAdHocInput";
    nameInput.placeholder = "e.g., Fallen trooper's vibroblade";
    nameInput.autocomplete = "off";
    nameLbl.appendChild(nameInput);

    const dmgRow = appendText(formBox, "div", "");
    dmgRow.className = "animWeaponAdHocField";
    appendText(dmgRow, "span", "Damage type").className = "animWeaponAdHocLabel";
    const dmgPills = appendText(dmgRow, "div", "");
    dmgPills.className = "row wrap animWeaponDamageRow";
    dmgPills.setAttribute("role", "group");
    dmgPills.setAttribute("aria-label", "Nearby weapon damage type");
    for (const dt of ANIMATED_WEAPON_DAMAGE_TYPES) {
      const b = appendText(dmgPills, "button", dt);
      b.type = "button";
      b.className = "swPropChip animWeaponDmgChip";
      b.dataset.damageType = dt;
      b.setAttribute("aria-pressed", String(dt === adHocDmgType));
      b.addEventListener("click", () => {
        adHocDmgType = dt;
        for (const el of dmgPills.querySelectorAll("button")) {
          el.setAttribute("aria-pressed", String(el.dataset.damageType === dt));
        }
      });
    }

    const errEl = appendText(formBox, "small", "");
    errEl.className = "animWeaponAdHocError";
    errEl.hidden = true;

    const btnRow = appendText(formBox, "div", "");
    btnRow.className = "row wrap animWeaponAdHocActions";
    adHocAddSubmitBtn = appendText(btnRow, "button", "Add weapon");
    adHocAddSubmitBtn.type = "button";
    adHocAddSubmitBtn.className = "primaryBtn animWeaponAdHocSubmit";
    const cancelAdHocBtn = appendText(btnRow, "button", "Cancel");
    cancelAdHocBtn.type = "button";

    const setAdHocOpen = open => {
      adHocOpen = Boolean(open);
      formBox.hidden = !adHocOpen;
      toggleBtn.setAttribute("aria-expanded", String(adHocOpen));
      toggleBtn.hidden = adHocOpen;
      errEl.hidden = true;
      if (adHocOpen) nameInput.focus();
    };

    toggleBtn.addEventListener("click", () => setAdHocOpen(true));
    cancelAdHocBtn.addEventListener("click", () => {
      nameInput.value = "";
      setAdHocOpen(false);
    });
    const commitAdHoc = () => {
      const nm = nameInput.value.trim();
      if (!nm) {
        errEl.textContent = "Enter a weapon name.";
        errEl.hidden = false;
        nameInput.focus();
        return;
      }
      if (maxCount > 1 && selected.length >= maxCount) {
        errEl.textContent = "Maximum of " + maxCount + " weapons already selected. Deselect one first.";
        errEl.hidden = false;
        return;
      }
      adHocCounter += 1;
      const entry = {
        id: "adhoc:" + normalizeName(nm).replace(/[^a-z0-9]+/g, "_") + "_" + Date.now().toString(36) + "_" + adHocCounter,
        name: nm,
        damageType: adHocDmgType || "kinetic",
        source: "adhoc"
      };
      if (maxCount === 1) selected = [entry];
      else selected.push(entry);
      nameInput.value = "";
      setAdHocOpen(false);
      renderSlots();
      notify();
    };
    adHocAddSubmitBtn.addEventListener("click", commitAdHoc);
    nameInput.addEventListener("keydown", e => {
      if (e.key === "Enter") {
        e.preventDefault();
        commitAdHoc();
      }
    });
  }

  if (showDefaultToggle && spec?.persistDefaultSet && spec?.defaultSetKey) {
    const defLabel = appendText(root, "label", "");
    defLabel.className = "castTrackCheck animWeaponDefaultRow";
    const defCheck = document.createElement("input");
    defCheck.type = "checkbox";
    defCheck.className = "animWeaponDefaultCheck";
    defCheck.checked = false;
    defCheck.addEventListener("change", () => {
      saveAsDefaultSet = Boolean(defCheck.checked);
      notify();
    });
    defLabel.append(defCheck, document.createTextNode(" Save as default weapon set"));
  }

  renderSlots();

  return {
    element: root,
    getSelected: () => selected.map(x => ({ ...x })),
    getSaveAsDefaultSet: () => Boolean(saveAsDefaultSet),
    fromDefaultSet
  };
}

function openAnimatedWeaponActivationDialog(ag, profile, session, opts = {}) {
  const spec = ag?.weaponSelectSpec;
  const onConfirm = typeof opts.onConfirm === "function" ? opts.onConfirm : () => {};
  if (!spec || typeof createModalFrame !== "function") {
    onConfirm({ animatedWeapons: [], saveAsDefaultSet: false });
    return false;
  }
  const effTitle = ag?.toggleEffect?.name || ag?.name || "Animate Weapons";
  const maxCount = Math.max(1, Number(spec.maxCount) || 1);
  const { dialog, form, body, confirm } = createModalFrame("Activate " + effTitle, opts.trigger || null, { size: "reading" });
  dialog.dataset.animatedWeaponModal = "true";

  const intro = appendText(body, "p",
    "Select " + (maxCount === 1 ? "a light- or vibroweapon" : ("up to " + maxCount + " " + animatedWeaponFilterLabel(spec.filter)))
    + (Number(spec.rangeFeet) > 0 ? (" within " + Number(spec.rangeFeet) + " ft") : "")
    + " to animate."
  );
  intro.className = "muted";

  const picker = buildAnimatedWeaponPicker({
    profile,
    session,
    spec,
    showDefaultToggle: Boolean(spec.persistDefaultSet && spec.defaultSetKey)
  });
  body.appendChild(picker.element);

  confirm.textContent = "Activate " + effTitle;
  form.addEventListener("submit", e => {
    e.preventDefault();
    const animatedWeapons = picker.getSelected();
    const saveAsDefaultSet = picker.getSaveAsDefaultSet();
    dialog.close();
    onConfirm({ animatedWeapons, saveAsDefaultSet });
  });
  dialog.showModal();
  return true;
}

function mountCastAnimatedWeaponPicker(controlsTop, profile, session, power, onChange) {
  const wpWrap = appendText(controlsTop, "div", "");
  wpWrap.className = "castPreControl castWeaponPickerWrap";
  const ctrl = buildAnimatedWeaponPicker({
    profile,
    session,
    spec: power.weaponSelectSpec,
    showDefaultToggle: Boolean(power.weaponSelectSpec.persistDefaultSet && power.weaponSelectSpec.defaultSetKey),
    onChange
  });
  wpWrap.appendChild(ctrl.element);
  return ctrl;
}

function saveAnimatedWeaponDefaultSet(session, ag, rawList) {
  if (!session || !ag?.weaponSelectSpec?.persistDefaultSet || !ag?.weaponSelectSpec?.defaultSetKey) return;
  const k = String(ag.weaponSelectSpec.defaultSetKey);
  const list = typeof normalizeAnimatedWeaponList === "function" ? normalizeAnimatedWeaponList(rawList || []) : (rawList || []).map(x => ({ ...x }));
  if (!session.animatedWeaponDefaults || typeof session.animatedWeaponDefaults !== "object" || Array.isArray(session.animatedWeaponDefaults)) session.animatedWeaponDefaults = {};
  if (list.length) session.animatedWeaponDefaults[k] = list;
  else delete session.animatedWeaponDefaults[k];
}

function formatAnimatedWeaponSummary(list) {
  if (!Array.isArray(list) || !list.length) return "";
  return "Animated: " + list.map(w => w.name + (w.damageType ? (" (" + w.damageType + ")") : "")).join(", ");
}

function renderAnimatedWeaponAttackActions(profile, session, ctx) {
  const c0 = typeof _resolveActionsRenderContext === "function" ? _resolveActionsRenderContext(profile, session, ctx) : null;
  if (!c0 || typeof resolveAnimatedWeaponAttacks !== "function") return;
  const { zones: { action, bonus, reaction }, blocked } = c0;
  const zm = { action, bonus, reaction }, reg = c0.renderedActions || (typeof _createRenderedActionRegistry === "function" ? _createRenderedActionRegistry() : null);
  const sup = c0.animSuppressedEffects = new Set();
  for (const c of resolveAnimatedWeaponAttacks(profile, session)) {
    const zn = c && !c.isGenericFallback && zm[c.actionZone];
    if (!zn) continue;
    sup.add(normalizeName(c.effectName));
    const t = c.effectName + ": " + c.label, atk = c.attackMode === "save" ? (c.saveAbility + " DC " + c.saveDC) : ((typeof formatToHitDisplay === "function" ? formatToHitDisplay(c.toHit, c.attackBonusDice) : (c.toHitDisplay || signed(c.toHit))) + " to hit");
    const sub = [atk, c.damageNotation, c.moveRangeFeet ? "Move " + c.moveRangeFeet + " ft" : "", c.attackReachFeet ? c.attackReachFeet + " ft reach" : ""].filter(Boolean).join(" · ");
    const light = (c.weapons || []).some(w => /saber|shoto/i.test(w?.name || "") || String(itemRule(w?.name)?.classification || "").toLowerCase().includes("lightweapon"));
    const facts = [["Source", c.sourceName || c.effectName], [c.attackMode === "save" ? "Save" : "Attack", atk], ["Damage", c.damageNotation], ...(c.moveRangeFeet ? [["Range", c.moveRangeFeet + " ft" + (c.attackReachFeet ? " (" + c.attackReachFeet + " ft reach)" : "")]] : []), ["Weapons", c.weapons.map(w => w.name + " (" + w.damageType + ")").join(", ")]];
    const rowEl = actionEntry(zn, t, sub, {
      canonicalName: t, registry: reg, leadingIcon: light ? "lightsaber" : null, disabled: blocked,
      extras: c.count > 1 ? [Object.assign(document.createElement("span"), { className: "swAnimCountBadge", textContent: c.count + "×" })] : [],
      onTextClick: () => showInfo(t, facts, "Animated weapon attack (" + (c.sourceName || c.effectName) + ")."),
      details: () => {
        const ref = c.sourceKind === "archetype" ? { kind: "archetype", name: c.sourceName, ...(c.sourceClassName ? { className: c.sourceClassName } : {}) } : { kind: c.sourceKind || "power", name: c.sourceName || c.effectName };
        if (typeof openRuleElement === "function" && typeof resolveRuleElement === "function" && resolveRuleElement(ref, profile, session)) return openRuleElement(ref, { extraFacts: facts, profile, session });
        showInfo(t, facts, "Animated weapon attack.");
      }
    });
    if (rowEl?.dataset) Object.assign(rowEl.dataset, { animatedAttackCard: "true", effectName: c.effectName, damageType: c.damageType, weaponCount: String(c.count) });
  }
}

function renderActiveEffectAnimatedWeapons(row, groupEntries) {
  const animW = (groupEntries || []).flatMap(ge => ge?.animatedWeapons || []).filter(w => w?.name);
  if (!animW.length) return;
  const byK = new Map();
  for (const w of animW) {
    const nm = String(w.name).trim(), dt = String(w.damageType || "kinetic").trim().toLowerCase() || "kinetic", k = normalizeName(nm) + "|" + dt;
    byK.has(k) ? byK.get(k).count++ : byK.set(k, { name: nm, damageType: dt, count: 1 });
  }
  const wRow = Object.assign(appendText(row, "div", ""), { className: "activeEffectWeapons" });
  wRow.dataset.activeWeapons = "true";
  appendText(wRow, "span", "Weapons:").className = "activeEffectWeaponsLabel";
  for (const g of byK.values()) appendText(wRow, "span", (g.count > 1 ? g.count + "× " : "") + g.name + " (" + g.damageType + ")").className = "activeEffectWeaponChip";
}
