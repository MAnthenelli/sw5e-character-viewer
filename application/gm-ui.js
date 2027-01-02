/* SW5e Character Viewer — Phase 7 GM Workspace Shell & Responsive Initiative Rail
 * Pass 7.3: Lazy-loaded via loadLazyScript("application/gm-ui.js") + loadLazyStyle("styles/gm.css");
 * strictly excluded from index.html cold load, precached in sw.js deferredShell.
 * Leaves Player Play View completely untouched; reuses gm-state.js & gm-engine.js.
 */

let _gmHostEl = null;
let _gmUnsubscribe = null;
let _gmInspectedTurnKey = null;
const _gmOffTurnStripOpenByEncounter = {};
const _gmPaneRenderers = Object.create(null);
const _gmBannerAckByEncounter = Object.create(null);
let _gmResetConfirmEncId = null;
let _gmDemoResetConfirmEncId = null;
const _gmRosterDrawerOpenByEncounter = Object.create(null);
const _gmCombatLogOpenByEncounter = Object.create(null);
const _gmQuickEditCombatantByEncounter = Object.create(null);

function isGmCombatLogOpen(enc = null) {
  const target = enc || (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  if (!target || !target.id) return false;
  return Boolean(_gmCombatLogOpenByEncounter[target.id]);
}

function setGmCombatLogOpen(open, encId = null, opts = {}) {
  const target = encId
    ? (typeof getGmEncounterById === "function" ? getGmEncounterById(encId) : null)
    : (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  if (!target || !target.id) return false;
  _gmCombatLogOpenByEncounter[target.id] = Boolean(open);
  if (opts.render !== false) renderGmWorkspace();
  return _gmCombatLogOpenByEncounter[target.id];
}

function getGmQuickEditCombatantId(enc = null) {
  const target = enc || (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  if (!target || !target.id) return null;
  const cid = _gmQuickEditCombatantByEncounter[target.id] || null;
  if (!cid) return null;
  return Array.isArray(target.combatants) && target.combatants.some(c => c && c.id === cid) ? cid : null;
}

function setGmQuickEditCombatantId(combatantId, encId = null, opts = {}) {
  const target = encId
    ? (typeof getGmEncounterById === "function" ? getGmEncounterById(encId) : null)
    : (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  if (!target || !target.id) return null;
  if (combatantId) _gmQuickEditCombatantByEncounter[target.id] = String(combatantId);
  else delete _gmQuickEditCombatantByEncounter[target.id];
  if (opts.render !== false) renderGmWorkspace();
  return _gmQuickEditCombatantByEncounter[target.id] || null;
}
const _gmLastStartedByEncounter = Object.create(null);
const _gmPrepPreviewTurnKeyByEncounter = Object.create(null);
let _gmEncounterMenuOpen = false;
let _gmEncounterMenuGlobalWired = false;

function _gmUiEl(tag, attrs = null, children = null) {
  const node = document.createElement(tag);
  if (attrs && typeof attrs === "object") {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "className") node.className = String(v);
      else if (k === "textContent") node.textContent = String(v);
      else if (k === "hidden") node.hidden = Boolean(v);
      else if (k === "disabled") node.disabled = Boolean(v);
      else if (k === "tabIndex") node.tabIndex = Number(v);
      else if (k.startsWith("data-")) node.setAttribute(k, String(v));
      else node.setAttribute(k, v === true ? "" : String(v));
    }
  }
  if (Array.isArray(children)) {
    for (const child of children) {
      if (child === null || child === undefined || child === false) continue;
      node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
    }
  } else if (typeof children === "string") {
    node.textContent = children;
  } else if (children) {
    node.appendChild(children);
  }
  return node;
}

function _gmSideLabel(side) {
  const s = String(side || "").toLowerCase();
  if (s === "party") return "Party";
  if (s === "ally") return "Ally";
  if (s === "neutral") return "Neutral";
  return "Enemy";
}

function _gmHpTone(hp, maxHp) {
  if (maxHp <= 0) return "low";
  const ratio = hp / maxHp;
  if (ratio <= 0.25) return "low";
  if (ratio <= 0.5) return "mid";
  return "high";
}

function _gmResolveTurnKeyForCombatant(encounter, combatantId) {
  if (!encounter || !combatantId) return null;
  const cmb = (Array.isArray(encounter.combatants) ? encounter.combatants : []).find(c => c.id === combatantId);
  if (!cmb) return null;
  if (cmb.squadId && Array.isArray(encounter.squads) && encounter.squads.some(s => s.id === cmb.squadId)) {
    return typeof gmTurnKeyForSquad === "function" ? gmTurnKeyForSquad(cmb.squadId) : ("squad:" + cmb.squadId);
  }
  return typeof gmTurnKeyForCombatant === "function" ? gmTurnKeyForCombatant(cmb.id) : ("combatant:" + cmb.id);
}

function _gmResolvePrimaryCombatantIdForTurnKey(encounter, turnKey) {
  if (!encounter || !turnKey) return null;
  if (typeof getGmTurnCombatants === "function") {
    const active = getGmTurnCombatants(encounter, turnKey, { activeOnly: true });
    if (active.length) return active[0].id;
    const all = getGmTurnCombatants(encounter, turnKey);
    if (all.length) return all[0].id;
  }
  return null;
}

function getGmInspectedTurnKey(encounter = null) {
  const enc = encounter || (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  if (!enc) return null;
  const order = typeof buildGmTurnOrder === "function" ? buildGmTurnOrder(enc) : [];
  const validKeys = new Set(order.map(e => e.turnKey));

  if (_gmInspectedTurnKey && validKeys.has(_gmInspectedTurnKey)) {
    return _gmInspectedTurnKey;
  }
  if (enc.inspectingCombatantId) {
    const fromState = _gmResolveTurnKeyForCombatant(enc, enc.inspectingCombatantId);
    if (fromState && validKeys.has(fromState)) return fromState;
  }
  if (enc.activeTurnKey && validKeys.has(enc.activeTurnKey)) {
    return enc.activeTurnKey;
  }
  return order.length ? order[0].turnKey : null;
}

function _persistGmInspectingSilently(encounter, combatantId) {
  if (!encounter) return;
  encounter.inspectingCombatantId = combatantId || null;
  if (typeof saveGmState === "function") {
    saveGmState({ defer: true });
  }
}

function setGmInspectedTurnKey(turnKey, opts = {}) {
  const enc = typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null;
  if (!enc) return null;
  const order = typeof buildGmTurnOrder === "function" ? buildGmTurnOrder(enc) : [];
  const target = order.find(e => e.turnKey === turnKey);
  if (!target) return null;
  _gmInspectedTurnKey = target.turnKey;
  const primaryId = _gmResolvePrimaryCombatantIdForTurnKey(enc, target.turnKey);
  _persistGmInspectingSilently(enc, primaryId);
  if (opts.render !== false) renderGmWorkspace();
  return target.turnKey;
}

function getGmPrepPreviewTurnKey(encounter = null) {
  const enc = encounter || (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  if (!enc || enc.started) return null;
  const savedKey = _gmPrepPreviewTurnKeyByEncounter[enc.id];
  if (!savedKey) return null;
  const order = typeof buildGmTurnOrder === "function" ? buildGmTurnOrder(enc) : [];
  if (order.some(e => e.turnKey === savedKey)) return savedKey;
  delete _gmPrepPreviewTurnKeyByEncounter[enc.id];
  return null;
}

function setGmPrepPreviewTurnKey(turnKey, opts = {}) {
  const enc = typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null;
  if (!enc) return null;
  if (!turnKey || enc.started) {
    delete _gmPrepPreviewTurnKeyByEncounter[enc.id];
    if (opts.render !== false) renderGmWorkspace();
    return null;
  }
  const order = typeof buildGmTurnOrder === "function" ? buildGmTurnOrder(enc) : [];
  const target = order.find(e => e.turnKey === turnKey);
  if (!target) return null;
  _gmPrepPreviewTurnKeyByEncounter[enc.id] = target.turnKey;
  setGmInspectedTurnKey(target.turnKey, { render: false });
  if (typeof setGmStageViewMode === "function") {
    setGmStageViewMode("turn", enc, target, { render: false });
  }
  if (opts.render !== false) renderGmWorkspace();
  return target.turnKey;
}

function closeGmPrepPreview(opts = {}) {
  const enc = typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null;
  if (!enc) return false;
  const prevKey = _gmPrepPreviewTurnKeyByEncounter[enc.id] || null;
  delete _gmPrepPreviewTurnKeyByEncounter[enc.id];
  if (opts.render !== false) renderGmWorkspace();
  if (opts.restoreFocus !== false && prevKey && typeof document !== "undefined") {
    const escaped = String(prevKey).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
    const rosterBtn = document.querySelector('.gmRosterNameBtn[data-gm-inspect-turn="' + escaped + '"]');
    if (rosterBtn && typeof rosterBtn.focus === "function") rosterBtn.focus();
  }
  return true;
}

function inspectGmCombatantTurnView(turnKey, opts = {}) {
  const enc = typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null;
  if (!enc) return null;
  const order = typeof buildGmTurnOrder === "function" ? buildGmTurnOrder(enc) : [];
  const target = order.find(e => e.turnKey === turnKey);
  if (!target) return null;
  if (!enc.started) {
    _gmPrepPreviewTurnKeyByEncounter[enc.id] = target.turnKey;
  }
  setGmInspectedTurnKey(target.turnKey, { render: false });
  if (opts.openTurnView !== false && typeof setGmStageViewMode === "function") {
    setGmStageViewMode("turn", enc, target, { render: false });
  }
  if (opts.closeRosterDrawer === true && enc.started && isGmRosterDrawerOpen(enc)) {
    setGmRosterDrawerOpen(false, enc.id, { render: false });
  }
  if (opts.render !== false) renderGmWorkspace();
  return target.turnKey;
}

function returnGmToActingTurn(opts = {}) {
  const enc = typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null;
  if (!enc || !enc.activeTurnKey) return null;
  if (typeof clearGmStageViewOverride === "function") clearGmStageViewOverride();
  return setGmInspectedTurnKey(enc.activeTurnKey, opts);
}

function registerGmPaneRenderer(slotName, fn) {
  const key = String(slotName || "").trim();
  if (!key || typeof fn !== "function") return;
  _gmPaneRenderers[key] = fn;
}

function isGmRosterDrawerOpen(encounter = null) {
  const enc = encounter || (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  if (!enc) return false;
  if (!enc.started) return true;
  return Boolean(_gmRosterDrawerOpenByEncounter[enc.id]);
}

function setGmRosterDrawerOpen(open, encounterId = null, opts = {}) {
  const enc = encounterId && typeof getGmEncounterById === "function"
    ? getGmEncounterById(encounterId)
    : (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  if (!enc) return false;
  const next = Boolean(open);
  _gmRosterDrawerOpenByEncounter[enc.id] = next;
  if (opts.render !== false) renderGmWorkspace();
  return isGmRosterDrawerOpen(enc);
}

function toggleGmRosterDrawer(encounterId = null, opts = {}) {
  const enc = encounterId && typeof getGmEncounterById === "function"
    ? getGmEncounterById(encounterId)
    : (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  if (!enc) return false;
  return setGmRosterDrawerOpen(!isGmRosterDrawerOpen(enc), enc.id, opts);
}

function getGmWorkspaceState() {
  const enc = typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null;
  const order = enc && typeof buildGmTurnOrder === "function" ? buildGmTurnOrder(enc) : [];
  const actingTurnKey = enc?.started && enc?.activeTurnKey ? enc.activeTurnKey : null;
  const inspectingTurnKey = enc ? getGmInspectedTurnKey(enc) : null;
  return {
    mounted: Boolean(_gmHostEl),
    encounterId: enc?.id || null,
    round: enc?.round || 0,
    started: Boolean(enc?.started),
    rosterOpen: enc ? isGmRosterDrawerOpen(enc) : false,
    prepPreviewTurnKey: enc ? getGmPrepPreviewTurnKey(enc) : null,
    turnCount: order.length,
    actingTurnKey,
    inspectingTurnKey,
    isDivergent: Boolean(actingTurnKey && inspectingTurnKey && actingTurnKey !== inspectingTurnKey)
  };
}

function _syncHostTopBarAndFeedback(message = "") {
  if (message && typeof showGmWorkspaceNotice === "function") {
    showGmWorkspaceNotice(message);
  } else {
    syncTopBarForAppMode();
  }
}

function _gmCaptureFocusKey() {
  const active = document.activeElement;
  if (!_gmHostEl || !active || !_gmHostEl.contains(active)) return null;
  if (active.dataset && active.dataset.turnKey) {
    return { kind: "rail", value: active.dataset.turnKey };
  }
  if (active.dataset && active.dataset.gmBannerFocus) {
    return { kind: "banner", value: active.dataset.gmBannerFocus };
  }
  if (active.id) {
    return { kind: "id", value: active.id };
  }
  return null;
}

function _gmRestoreFocusKey(focusKey) {
  if (!focusKey || !_gmHostEl) return;
  let target = null;
  if (focusKey.kind === "rail") {
    const items = _gmHostEl.querySelectorAll(".gmRailItem[data-turn-key]");
    for (const el of items) {
      if (el.getAttribute("data-turn-key") === focusKey.value) {
        target = el;
        break;
      }
    }
  } else if (focusKey.kind === "banner") {
    const items = _gmHostEl.querySelectorAll("[data-gm-banner-focus]");
    for (const el of items) {
      if (el.getAttribute("data-gm-banner-focus") === focusKey.value) {
        target = el;
        break;
      }
    }
  } else if (focusKey.kind === "id") {
    target = document.getElementById(focusKey.value);
  }
  if (target && !target.disabled && !target.hidden && !target.closest("[hidden]")) {
    focusVisibleElement(target);
  }
}

function _gmWireRailKeyboardNav(railList) {
  if (!railList) return;
  railList.addEventListener("keydown", ev => {
    const items = [...railList.querySelectorAll(".gmRailItem")];
    if (!items.length) return;
    const idx = items.indexOf(document.activeElement);
    if (idx < 0) return;
    let nextIdx = -1;
    if (ev.key === "ArrowDown" || ev.key === "ArrowRight") {
      nextIdx = (idx + 1) % items.length;
    } else if (ev.key === "ArrowUp" || ev.key === "ArrowLeft") {
      nextIdx = (idx - 1 + items.length) % items.length;
    } else if (ev.key === "Home") {
      nextIdx = 0;
    } else if (ev.key === "End") {
      nextIdx = items.length - 1;
    }
    if (nextIdx >= 0) {
      ev.preventDefault();
      items[nextIdx].focus({ preventScroll: false });
    }
  });
}

function _renderGmEmptyState(host) {
  const newBtn = _gmUiEl("button", {
    type: "button",
    id: "gmNewEncounterBtn",
    className: "gmPrimaryBtn"
  }, "New encounter");
  newBtn.addEventListener("click", () => {
    if (typeof createGmEncounter !== "function") return;
    const enc = createGmEncounter({ name: "Encounter 1" });
    _gmInspectedTurnKey = null;
    renderGmWorkspace();
    _syncHostTopBarAndFeedback("Created encounter " + enc.name + ".");
  });

  const importBtn = _gmUiEl("button", {
    type: "button",
    id: "gmEmptyImportEncounterBtn",
    className: "gmSecondaryBtn"
  }, "Import encounter");
  importBtn.addEventListener("click", () => {
    openGmEncounterImportModal(importBtn);
  });

  const demoBtn = _gmUiEl("button", {
    type: "button",
    id: "gmEmptyDemoEncounterBtn",
    className: "gmSecondaryBtn"
  }, "Try Demo Encounter");
  demoBtn.addEventListener("click", () => {
    if (typeof launchGmDemoEncounter === "function") {
      launchGmDemoEncounter("petranaki-arena", { launchedFrom: "gm-empty", triggerEl: demoBtn });
    }
  });

  const card = _gmUiEl("section", { className: "panel gmEmptyCard" }, [
    _gmUiEl("h2", { id: "gmEncounterTitle" }, "GM Combat Tracker"),
    _gmUiEl("p", { className: "gmEmptyLead" }, "Create an encounter to track initiative order, acting vs. inspecting turns, squads, and multi-actor effects at the table."),
    _gmUiEl("div", { className: "gmEmptyActions" }, [newBtn, importBtn, demoBtn])
  ]);
  host.replaceChildren(card);
  syncFactionWatermark();
}

function _renderGmRailItem(enc, entry, actingTurnKey, inspectingTurnKey) {
  const isActing = Boolean(actingTurnKey && entry.turnKey === actingTurnKey);
  const isInspecting = Boolean(inspectingTurnKey && entry.turnKey === inspectingTurnKey);
  const members = typeof getGmTurnCombatants === "function"
    ? getGmTurnCombatants(enc, entry.turnKey)
    : [];
  const solo = entry.kind === "combatant" ? (members[0] || null) : null;

  const classes = ["gmRailItem"];
  if (entry.kind === "lair" || entry.kind === "deployable") classes.push("is-lair");
  if (isActing) classes.push("is-acting");
  if (isInspecting) classes.push("is-inspecting");
  if (enc.started && entry.allActed) classes.push("is-acted");
  if (solo && solo.gmHidden) classes.push("is-gm-hidden");
  if (entry.isExtraFirstRoundTurn) classes.push("is-extra-r1");

  const initText = entry.initiative !== null && entry.initiative !== undefined
    ? String(entry.initiative)
    : "—";

  let metaParts = entry.kind === "lair"
    ? ["Lair Actions", (entry.lairActionsCount || 1) + (entry.lairActionsCount === 1 ? " effect" : " effects") + " · loses ties"]
    : (entry.kind === "deployable"
      ? ["Timer · Init " + (entry.initiative ?? 20) + (entry.losesTies ? " · loses ties" : "")]
      : [_gmSideLabel(entry.side)]);
  if (entry.kind === "squad") {
    metaParts.push(entry.activeMemberIds.length + "/" + entry.totalCount + " active");
  }
  let railHpBar = null;
  if (solo) {
    const sHp = typeof getCombatantLiveHp === "function" ? getCombatantLiveHp(solo) : (Number(solo.hp) || 0);
    const sMaxHp = typeof getCombatantLiveMaxHp === "function" ? getCombatantLiveMaxHp(solo) : (Number(solo.maxHp) || 0);
    const sTemp = typeof getCombatantLiveTempHp === "function" ? getCombatantLiveTempHp(solo) : (Number(solo.tempHp) || 0);
    const hpStr = sTemp > 0
      ? (sHp + "/" + sMaxHp + " +" + sTemp + " HP")
      : (sHp + "/" + sMaxHp + " HP");
    metaParts.push(hpStr);
    if (sMaxHp > 0) {
      const hpPct = Math.max(0, Math.min(100, Math.round((sHp / sMaxHp) * 100)));
      const hpTone = hpPct <= 25 ? "is-low" : (hpPct <= 50 ? "is-mid" : "is-high");
      railHpBar = _gmUiEl("span", {
        className: "gmRailHpBar",
        "data-gm-rail-hp-pct": String(hpPct),
        "aria-hidden": "true"
      }, _gmUiEl("span", {
        className: "gmRailHpFill " + hpTone,
        style: "width:" + hpPct + "%"
      }));
    }
  }

  const badges = [];
  if (entry.kind === "lair") {
    badges.push(_gmUiEl("span", { className: "gmTag is-lair", "data-gm-rail-lair": entry.combatantId || entry.id }, "Lair"));
  }
  if (entry.kind === "deployable") {
    badges.push(_gmUiEl("span", { className: "gmTag is-lair", "data-gm-rail-timer": entry.combatantId || entry.id }, "Timer"));
  }
  if (entry.isExtraFirstRoundTurn) {
    badges.push(_gmUiEl("span", { className: "gmTag is-extra-r1", "data-gm-rail-extra-r1": entry.combatantId || entry.id }, "2nd Turn (R1)"));
  }
  if (solo && solo.gmHidden) {
    badges.push(_gmUiEl("span", { className: "gmTag is-gm-hidden", "data-gm-rail-hidden": solo.id }, "Hidden"));
  }
  const activeMembers = members.filter(m => !m.defeated && !m.staged);
  const isFirstRoundUnacted = Boolean(enc.started && enc.round === 1 && activeMembers.length && activeMembers.some(m => !m.hasActedInCombat));
  const firstTurnStateAttr = isFirstRoundUnacted
    ? (isActing ? "acting" : (!entry.allActed ? "pending" : null))
    : null;
  // Pass M7p.UIC.6 (UT-GM-1): Collapse Acting / Inspecting / 1st Turn stacking into left-edge accent + 1 compact state cue
  if (isActing) {
    badges.push(_gmUiEl("span", { className: "gmTag is-acting" }, "Acting"));
  } else if (isInspecting) {
    badges.push(_gmUiEl("span", { className: "gmTag is-inspecting" }, "Inspecting"));
  } else if (enc.started && entry.allActed) {
    badges.push(_gmUiEl("span", { className: "gmTag" }, "Acted"));
  }
  if (solo && solo.readiedAction) {
    badges.push(_gmUiEl("span", { className: "gmTag is-readied", "data-gm-rail-readied": solo.id }, "Readied"));
  }
  const anySurprised = activeMembers.some(m => Boolean(m.surprised) && !(typeof hasGmCombatantNoSurprise === "function" && hasGmCombatantNoSurprise(m)));
  if (anySurprised) {
    badges.push(_gmUiEl("span", {
      className: "gmTag is-surprised",
      "data-gm-rail-surprised": "true"
    }, "Surprised"));
  }
  const anyConc = activeMembers.some(m => Boolean(typeof getCombatantLiveConcentration === "function" ? getCombatantLiveConcentration(m) : m.concentration));
  if (anyConc) badges.push(_gmUiEl("span", { className: "gmTag is-conc" }, "C"));
  const railCondCount = activeMembers.reduce((sum, m) => {
    const cs = typeof getCombatantLiveConditions === "function" ? getCombatantLiveConditions(m) : (Array.isArray(m.conditions) ? m.conditions : []);
    return sum + (Array.isArray(cs) ? cs.length : 0);
  }, 0);
  if (railCondCount > 0) {
    badges.push(_gmUiEl("span", {
      className: "gmTag is-cond-count",
      "data-gm-rail-cond-count": String(railCondCount)
    }, railCondCount + (railCondCount === 1 ? " cond" : " conds")));
  }
  const soloLiveHp = solo ? (typeof getCombatantLiveHp === "function" ? getCombatantLiveHp(solo) : Number(solo.hp)) : NaN;
  if (solo && Number.isFinite(soloLiveHp) && soloLiveHp <= 0 && !solo.defeated && !solo.staged) {
    const soloActor = typeof resolveCombatantActor === "function" ? resolveCombatantActor(solo) : null;
    const soloUsesDeathSaves = typeof doesGmCombatantUseDeathSaves === "function"
      ? doesGmCombatantUseDeathSaves(solo, { actor: soloActor })
      : (solo.side === "party");
    const soloKnockedOut = Boolean(soloActor?.session?.knockedOut || solo.session?.knockedOut);
    if (soloUsesDeathSaves) {
      const ds = typeof getCombatantLiveDeathSaves === "function"
        ? getCombatantLiveDeathSaves(solo)
        : (typeof _gmNormalizeDeathSaves === "function"
          ? _gmNormalizeDeathSaves(solo.deathSaves)
          : (solo.deathSaves && typeof solo.deathSaves === "object" ? solo.deathSaves : { successes: 0, failures: 0, stabilized: false }));
      const isStable = Boolean(ds.stabilized);
      const compactText = typeof formatGmDeathSavesCompact === "function"
        ? formatGmDeathSavesCompact(solo)
        : (isStable ? "Stable" : ("\u2713".repeat(Number(ds.successes) || 0) + "\u25cb".repeat(3 - (Number(ds.successes) || 0)) + " \u00b7 " + "\u2715".repeat(Number(ds.failures) || 0) + "\u25cb".repeat(3 - (Number(ds.failures) || 0))));
      badges.push(_gmUiEl("span", {
        className: "gmTag " + (isStable ? "is-stable" : "is-death-saves"),
        "data-gm-rail-death-saves": isStable ? "stable" : ((Number(ds.successes) || 0) + "/" + (Number(ds.failures) || 0)),
        "aria-label": isStable
          ? (solo.name + " stabilized at 0 HP")
          : (solo.name + " death saves: " + (Number(ds.successes) || 0) + " of 3 successes, " + (Number(ds.failures) || 0) + " of 3 failures")
      }, compactText));
    } else if (soloKnockedOut) {
      badges.push(_gmUiEl("span", {
        className: "gmTag is-stable",
        "data-gm-rail-knocked-out": "true",
        "aria-label": solo.name + " knocked unconscious at 0 HP"
      }, "Knocked out"));
    }
  }

  if (typeof resolveGmActiveAuras === "function") {
    const activeIds = new Set(members.filter(m => !m.defeated && !m.staged).map(m => m.id));
    const allAuras = resolveGmActiveAuras(enc);
    const emitted = allAuras.filter(a => activeIds.has(a.sourceCombatantId));
    if (emitted.length === 1) {
      badges.push(_gmUiEl("span", {
        className: "gmTag is-aura",
        "data-gm-rail-aura": emitted[0].name
      }, "Aura " + (emitted[0].auraRadius || "")));
    } else if (emitted.length > 1) {
      badges.push(_gmUiEl("span", {
        className: "gmTag is-aura",
        "data-gm-rail-aura": String(emitted.length)
      }, emitted.length + " Auras"));
    } else if (solo && !solo.defeated && !solo.staged && typeof resolveGmAurasAffectingCombatant === "function") {
      const incomingAuras = resolveGmAurasAffectingCombatant(enc, solo.id).filter(a => !a.isSelf && a.inAura);
      if (incomingAuras.length === 1) {
        badges.push(_gmUiEl("span", {
          className: "gmTag is-aura-in",
          "data-gm-rail-aura-in": incomingAuras[0].name
        }, "In aura · " + (incomingAuras[0].auraRadius || incomingAuras[0].name)));
      } else if (incomingAuras.length > 1) {
        badges.push(_gmUiEl("span", {
          className: "gmTag is-aura-in",
          "data-gm-rail-aura-in": String(incomingAuras.length)
        }, incomingAuras.length + " auras"));
      }
    }
  }

  const itemBtn = _gmUiEl("button", {
    type: "button",
    className: classes.join(" "),
    "data-turn-key": entry.turnKey,
    "data-gm-rail-first-turn": firstTurnStateAttr,
    "aria-pressed": String(isInspecting),
    "aria-current": isActing ? "step" : null
  }, [
    _gmUiEl("span", { className: "gmRailInit" }, initText),
    _gmUiEl("span", { className: "gmRailBody" }, [
      _gmUiEl("span", { className: "gmRailNameRow" }, [
        _gmUiEl("span", { className: "gmRailName" }, entry.name)
      ]),
      _gmUiEl("span", { className: "gmRailMeta" }, metaParts.join(" · ")),
      railHpBar,
      badges.length ? _gmUiEl("span", { className: "gmRailBadges" }, badges) : null
    ])
  ]);

  itemBtn.addEventListener("click", () => {
    inspectGmCombatantTurnView(entry.turnKey, { openTurnView: true });
  });

  if (solo && !entry.isExtraFirstRoundTurn && entry.kind === "combatant") {
    const isHiddenNow = Boolean(solo.gmHidden);
    const hideBtn = _gmUiEl("button", {
      type: "button",
      className: "gmRailHideBtn" + (isHiddenNow ? " is-hidden" : ""),
      "data-gm-rail-hide-btn": solo.id,
      "aria-pressed": String(isHiddenNow),
      "aria-label": (isHiddenNow ? "Reveal " : "Hide ") + solo.name
    }, isHiddenNow ? "Reveal" : "Hide");
    hideBtn.addEventListener("click", () => {
      if (typeof setGmCombatantHidden === "function") {
        setGmCombatantHidden(solo.id, !isHiddenNow);
        _syncHostTopBarAndFeedback((!isHiddenNow ? "Hidden " : "Revealed ") + solo.name + ".");
      }
    });
    return _gmUiEl("div", {
      className: "gmRailRow" + (isHiddenNow ? " is-gm-hidden" : ""),
      role: "listitem",
      "data-gm-rail-row": solo.id
    }, [itemBtn, hideBtn]);
  }

  return itemBtn;
}

function _renderGmStageSummary(enc, order, actingEntry, inspectedEntry) {
  const stage = _gmUiEl("div", { id: "gmStageContent", className: "gmStageCard" });

  if (!order.length) {
    stage.appendChild(_gmUiEl("p", { className: "gmEmptyLead" },
      "No active combatants in this encounter yet. Add combatants to start initiative and track turns."));
    return stage;
  }

  const targetEntry = inspectedEntry || actingEntry || order[0];
  const isDivergent = Boolean(actingEntry && targetEntry && actingEntry.turnKey !== targetEntry.turnKey);

  if (isDivergent) {
    const startHereInline = _gmUiEl("button", {
      type: "button",
      className: "gmSecondaryBtn"
    }, "Start turn here");
    startHereInline.addEventListener("click", () => {
      const res = typeof jumpToGmTurn === "function" ? jumpToGmTurn(targetEntry.turnKey) : null;
      if (res && res.ok) {
        _gmInspectedTurnKey = targetEntry.turnKey;
        renderGmWorkspace();
        _syncHostTopBarAndFeedback("Started turn for " + targetEntry.name + ".");
      }
    });

    const returnInline = _gmUiEl("button", {
      type: "button",
      className: "gmSecondaryBtn gmReturnBtn"
    }, "Return to acting");
    returnInline.addEventListener("click", () => {
      returnGmToActingTurn();
    });

    stage.appendChild(_gmUiEl("div", { id: "gmDivergeNotice", className: "gmDivergeNotice" }, [
      _gmUiEl("span", null, "Inspecting " + targetEntry.name + " while " + actingEntry.name + " is acting."),
      _gmUiEl("div", { className: "gmDivergeActions" }, [startHereInline, returnInline])
    ]));
  }

  const members = typeof getGmTurnCombatants === "function"
    ? getGmTurnCombatants(enc, targetEntry.turnKey)
    : [];

  const sideClass = targetEntry.side === "party" || targetEntry.side === "ally"
    ? "gmTag is-party"
    : (targetEntry.side === "enemy" ? "gmTag is-enemy" : "gmTag");

  const titleTags = [
    _gmUiEl("span", { className: sideClass }, _gmSideLabel(targetEntry.side)),
    targetEntry.kind === "squad"
      ? _gmUiEl("span", { className: "gmTag" }, "Squad · " + targetEntry.activeMemberIds.length + "/" + targetEntry.totalCount + " active")
      : null
  ];

  stage.appendChild(_gmUiEl("div", { className: "gmStageCardHead" }, [
    _gmUiEl("div", { className: "gmStageCardTitleWrap" }, [
      _gmUiEl("h3", { id: "gmStageActorTitle", className: "gmStageCardTitle" }, targetEntry.name),
      ...titleTags
    ]),
    _gmUiEl("span", { className: "gmHeaderMeta" },
      "Initiative " + (targetEntry.initiative !== null && targetEntry.initiative !== undefined ? targetEntry.initiative : "—"))
  ]));

  if (targetEntry.kind === "squad") {
    const grid = _gmUiEl("div", { className: "gmMemberGrid" });
    for (const m of members) {
      const mHp = typeof getCombatantLiveHp === "function" ? getCombatantLiveHp(m) : (Number(m.hp) || 0);
      const mMaxHp = typeof getCombatantLiveMaxHp === "function" ? getCombatantLiveMaxHp(m) : (Number(m.maxHp) || 0);
      const mAc = typeof getCombatantLiveAc === "function" ? getCombatantLiveAc(m) : (Number(m.ac) || 10);
      const mReactUsed = typeof getCombatantLiveReactionUsed === "function" ? getCombatantLiveReactionUsed(m) : Boolean(m.reactionUsed);
      const mConc = typeof getCombatantLiveConcentration === "function" ? getCombatantLiveConcentration(m) : String(m.concentration || "").trim();
      const mConds = typeof getCombatantLiveConditions === "function" ? getCombatantLiveConditions(m) : (Array.isArray(m.conditions) ? m.conditions : []);
      const pct = mMaxHp > 0 ? Math.max(0, Math.min(100, Math.round((mHp / mMaxHp) * 100))) : 0;
      const tone = _gmHpTone(mHp, mMaxHp);
      const hpFill = _gmUiEl("i", { className: "gmHpFill" + (tone !== "high" ? (" is-" + tone) : "") });
      hpFill.style.width = pct + "%";

      const mTags = [];
      if (m.defeated) mTags.push(_gmUiEl("span", { className: "gmTag is-enemy" }, "Defeated"));
      else if (m.acted) mTags.push(_gmUiEl("span", { className: "gmTag" }, "Acted"));
      if (mReactUsed && !m.defeated) mTags.push(_gmUiEl("span", { className: "gmTag" }, "Reaction used"));
      if (mConc) mTags.push(_gmUiEl("span", { className: "gmTag is-conc" }, "Conc: " + mConc));
      for (const cond of mConds) {
        mTags.push(_gmUiEl("span", { className: "gmTag" }, cond.name));
      }

      grid.appendChild(_gmUiEl("div", {
        className: "gmMemberCard" + (m.defeated ? " is-defeated" : ""),
        "data-combatant-id": m.id
      }, [
        _gmUiEl("div", { className: "gmMemberHead" }, [
          _gmUiEl("span", { className: "gmMemberName" }, m.name),
          _gmUiEl("span", { className: "gmMemberHp" }, mHp + "/" + mMaxHp + " HP · AC " + mAc)
        ]),
        _gmUiEl("div", { className: "gmHpTrack" }, [hpFill]),
        mTags.length ? _gmUiEl("div", { className: "gmChipRow" }, mTags) : null
      ]));
    }
    stage.appendChild(grid);
    return stage;
  }

  const solo = members[0];
  if (!solo) return stage;

  const sHp = typeof getCombatantLiveHp === "function" ? getCombatantLiveHp(solo) : (Number(solo.hp) || 0);
  const sMaxHp = typeof getCombatantLiveMaxHp === "function" ? getCombatantLiveMaxHp(solo) : (Number(solo.maxHp) || 0);
  const sTemp = typeof getCombatantLiveTempHp === "function" ? getCombatantLiveTempHp(solo) : (Number(solo.tempHp) || 0);
  const sAc = typeof getCombatantLiveAc === "function" ? getCombatantLiveAc(solo) : (Number(solo.ac) || 10);
  const pct = sMaxHp > 0 ? Math.max(0, Math.min(100, Math.round((sHp / sMaxHp) * 100))) : 0;
  const tone = _gmHpTone(sHp, sMaxHp);
  const hpFill = _gmUiEl("i", { className: "gmHpFill" + (tone !== "high" ? (" is-" + tone) : "") });
  hpFill.style.width = pct + "%";

  const hpValText = sTemp > 0
    ? (sHp + " / " + sMaxHp + " (+" + sTemp + ")")
    : (sHp + " / " + sMaxHp);

  const canReact = typeof canGmCombatantReact === "function" ? canGmCombatantReact(solo) : !(typeof getCombatantLiveReactionUsed === "function" ? getCombatantLiveReactionUsed(solo) : solo.reactionUsed);
  const tiles = [
    _gmUiEl("div", { className: "gmStatTile" }, [
      _gmUiEl("span", { className: "gmStatLabel" }, "Hit Points"),
      _gmUiEl("span", { className: "gmStatValue" }, hpValText),
      _gmUiEl("div", { className: "gmHpTrack" }, [hpFill])
    ]),
    _gmUiEl("div", { className: "gmStatTile" }, [
      _gmUiEl("span", { className: "gmStatLabel" }, "Armor Class"),
      _gmUiEl("span", { className: "gmStatValue" }, String(sAc))
    ]),
    _gmUiEl("div", { className: "gmStatTile" }, [
      _gmUiEl("span", { className: "gmStatLabel" }, "Reaction"),
      _gmUiEl("span", { className: "gmStatValue" }, canReact ? "Ready" : "Unavailable")
    ])
  ];

  const soloLeg = typeof getCombatantLiveLegendaryActions === "function"
    ? getCombatantLiveLegendaryActions(solo)
    : { max: Math.max(0, Number(solo.legendaryActionsMax) || 0), remaining: Math.max(0, Number(solo.legendaryActionsRemaining) || 0) };
  if (soloLeg.max > 0) {
    tiles.push(_gmUiEl("div", { className: "gmStatTile" }, [
      _gmUiEl("span", { className: "gmStatLabel" }, "Legendary"),
      _gmUiEl("span", { className: "gmStatValue" }, soloLeg.remaining + " / " + soloLeg.max)
    ]));
  }

  stage.appendChild(_gmUiEl("div", { className: "gmStageStats" }, tiles));

  const statusChips = [];
  const soloConc = typeof getCombatantLiveConcentration === "function" ? getCombatantLiveConcentration(solo) : String(solo.concentration || "").trim();
  const soloConds = typeof getCombatantLiveConditions === "function" ? getCombatantLiveConditions(solo) : (Array.isArray(solo.conditions) ? solo.conditions : []);
  if (soloConc) {
    statusChips.push(_gmUiEl("span", { className: "gmTag is-conc" }, "Concentrating: " + soloConc));
  }
  for (const cond of soloConds) {
    statusChips.push(_gmUiEl("span", { className: "gmTag" }, cond.name));
  }
  if (statusChips.length) {
    stage.appendChild(_gmUiEl("div", { className: "gmChipRow" }, statusChips));
  }

  return stage;
}


/* ---------- Pass 7.15: Turn-Boundary Trigger & Duration Reminder Banner ---------- */

function getGmBannerAckState(encounterId, contextKey) {
  const eid = String(encounterId || "").trim();
  const cKey = String(contextKey || "");
  if (!eid || !cKey) return { contextKey: cKey, dismissedAll: false, ackIds: new Set() };
  const existing = _gmBannerAckByEncounter[eid];
  if (!existing || existing.contextKey !== cKey) {
    const fresh = { contextKey: cKey, dismissedAll: false, ackIds: new Set() };
    _gmBannerAckByEncounter[eid] = fresh;
    return fresh;
  }
  return existing;
}

function acknowledgeGmBannerItem(encounterId, contextKey, itemId) {
  if (!encounterId || !contextKey || !itemId) return;
  const st = getGmBannerAckState(encounterId, contextKey);
  st.ackIds.add(String(itemId));
}

function dismissGmTurnBanner(encounterId, contextKey) {
  if (!encounterId || !contextKey) return;
  const st = getGmBannerAckState(encounterId, contextKey);
  st.dismissedAll = true;
}

function resetGmTurnBannerAck(encounterId) {
  const eid = String(encounterId || "").trim();
  if (!eid) return;
  delete _gmBannerAckByEncounter[eid];
}

function _renderGmBannerRow(enc, model, item) {
  const tags = [];
  if (item.category === "deathSave") {
    const ds = (item.deathSaves && typeof item.deathSaves === "object")
      ? item.deathSaves
      : { successes: 0, failures: 0, stabilized: false };
    const s = Math.max(0, Math.min(3, Math.trunc(Number(ds.successes) || 0)));
    const f = Math.max(0, Math.min(3, Math.trunc(Number(ds.failures) || 0)));
    tags.push(_gmUiEl("span", { className: "gmTurnBannerTag is-danger" }, "Death Save"));
    const succPips = [];
    for (let i = 0; i < 3; i++) {
      succPips.push(_gmUiEl("span", { className: "pip success" + (i < s ? " is-filled" : ""), "aria-hidden": "true" }));
    }
    succPips.push(_gmUiEl("span", { className: "gmDsCount", "aria-hidden": "true" }, s + "/3"));
    const failPips = [];
    for (let i = 0; i < 3; i++) {
      failPips.push(_gmUiEl("span", { className: "pip failure" + (i < f ? " is-filled" : ""), "aria-hidden": "true" }));
    }
    failPips.push(_gmUiEl("span", { className: "gmDsCount", "aria-hidden": "true" }, f + "/3"));
    tags.push(_gmUiEl("span", {
      className: "gmDeathSavePips",
      "data-gm-banner-death-pips": s + "/" + f,
      "aria-label": s + " of 3 successes, " + f + " of 3 failures"
    }, [
      _gmUiEl("span", { className: "gmDsSuccess" }, succPips),
      _gmUiEl("span", { className: "gmDsSep", "aria-hidden": "true" }, " \u00b7 "),
      _gmUiEl("span", { className: "gmDsFail" }, failPips)
    ]));
    if (item.deathSaveAdvantage) {
      tags.push(_gmUiEl("span", {
        className: "gmTurnBannerTag is-ready",
        "data-gm-death-adv": "true"
      }, "Advantage"));
    }
  } else if (item.category === "recharge") {
    tags.push(_gmUiEl("span", {
      className: "gmTurnBannerTag " + (item.spent ? "is-attention" : "is-ready")
    }, item.spent ? item.rechargeLabel : "Recharged"));
  } else if (item.category === "expired") {
    tags.push(_gmUiEl("span", { className: "gmTurnBannerTag is-expired" }, "Expired"));
  } else if (item.category === "expiring") {
    tags.push(_gmUiEl("span", { className: "gmTurnBannerTag is-attention" }, "Expires end of turn"));
  } else {
    tags.push(_gmUiEl("span", { className: "gmTurnBannerTag is-attention" }, item.timingLabel || "Trigger"));
    if (item.isAreaCheck) {
      tags.push(_gmUiEl("span", { className: "gmTurnBannerTag is-attention" },
        item.auraRadius ? ("Check area · " + item.auraRadius) : "Check area"));
    }
    if (item.isRepeatSave && item.timingLabel !== "Repeat save") {
      tags.push(_gmUiEl("span", { className: "gmTurnBannerTag is-attention" }, "Repeat save"));
    }
  }

  const actorTurnKey = item.combatantId ? _gmResolveTurnKeyForCombatant(enc, item.combatantId) : null;
  let actorNode = null;
  if (item.combatantName) {
    if (actorTurnKey && actorTurnKey !== _gmInspectedTurnKey) {
      const actorBtn = _gmUiEl("button", {
        type: "button",
        className: "gmTurnBannerActorBtn",
        "data-gm-banner-inspect": actorTurnKey
      }, item.combatantName);
      actorBtn.addEventListener("click", () => {
        inspectGmCombatantTurnView(actorTurnKey, { openTurnView: true });
      });
      actorNode = actorBtn;
    } else {
      actorNode = _gmUiEl("span", { className: "gmTurnBannerActor" }, item.combatantName);
    }
  }

  const detailParts = [];
  if (item.saveText) detailParts.push(item.saveText);
  if (item.formula) detailParts.push(item.formula);
  if (item.note) detailParts.push(item.note);

  const actions = [];
  if (item.category === "deathSave") {
    const dsButtons = [
      { outcome: "pass", label: "Success", cls: "gmDeathSaveBtn is-pass" },
      { outcome: "fail", label: "Failure", cls: "gmDeathSaveBtn is-fail" },
      { outcome: "nat20", label: "20 on d20 (1 HP)", cls: "gmDeathSaveBtn is-nat20" },
      { outcome: "nat1", label: "1 on d20 (2 Failures)", cls: "gmDeathSaveBtn is-nat1" },
      { outcome: "stabilize", label: "Stabilize (Med/Tech DC 10)", cls: "gmDeathSaveBtn is-stabilize" }
    ];
    for (const spec of dsButtons) {
      const btn = _gmUiEl("button", {
        type: "button",
        className: spec.cls,
        "data-gm-death-save-action": spec.outcome,
        "data-gm-death-save-target": item.combatantId
      }, spec.label);
      btn.addEventListener("click", () => {
        if (typeof recordGmDeathSave !== "function") return;
        const res = recordGmDeathSave(item.combatantId, spec.outcome);
        if (res && res.ok) {
          renderGmWorkspace();
          let msg = item.combatantName + ": ";
          if (res.regainedConsciousness) {
            msg += "20 on d20! Regained 1 HP and consciousness.";
          } else if (res.defeated) {
            msg += "3 Death Save failures — defeated (Dead).";
          } else if (res.stabilized) {
            msg += "stabilized at 0 HP.";
          } else {
            msg += "Death Saves " + res.deathSaves.successes + "/3 S \u00b7 " + res.deathSaves.failures + "/3 F.";
          }
          _syncHostTopBarAndFeedback(msg);
        }
      });
      actions.push(btn);
    }
  } else if (item.category === "recharge") {
    const toggleBtn = _gmUiEl("button", {
      type: "button",
      className: item.spent ? "gmTurnBannerActionBtn" : "gmSecondaryBtn gmTurnBannerCompactBtn",
      "data-gm-banner-recharge": item.combatantId + "|" + item.abilityKey,
      "data-gm-banner-focus": "rech|" + item.combatantId + "|" + item.abilityKey,
      "aria-pressed": String(!item.spent)
    }, item.spent ? "Mark Ready" : "Mark Spent");
    toggleBtn.addEventListener("click", () => {
      if (typeof setGmCombatantRechargeSpent !== "function") return;
      const nextSpent = !item.spent;
      const res = setGmCombatantRechargeSpent(item.combatantId, item.abilityKey, nextSpent, {
        label: (nextSpent ? "Mark spent: " : "Recharge ready: ") + item.title + " (" + item.combatantName + ")"
      });
      if (res && res.ok) {
        renderGmWorkspace();
        _syncHostTopBarAndFeedback(
          item.combatantName + ": " + item.title + (nextSpent ? " marked spent." : " recharged and ready.")
        );
      }
    });
    actions.push(toggleBtn);
  } else if (item.canExecuteTrigger && item.combatantId) {
    const kind = item.actionKind;
    if (kind === "damage" || kind === "heal" || kind === "tempHp") {
      const defAmt = Number.isFinite(Number(item.defaultAmount)) ? Math.max(0, Math.trunc(Number(item.defaultAmount))) : "";
      const inputEl = _gmUiEl("input", {
        type: "number",
        min: "0",
        step: "1",
        className: "gmTurnTriggerInput",
        value: defAmt !== "" ? String(defAmt) : "",
        placeholder: "0",
        "data-gm-banner-trig-input": item.id,
        "aria-label": (kind === "damage" ? "Damage" : (kind === "heal" ? "Heal" : "Temp HP")) + " amount for " + item.title
      });
      const btnLabel = kind === "damage"
        ? (defAmt !== "" ? ("Apply (avg " + defAmt + ")") : "Apply damage")
        : (kind === "heal"
          ? (defAmt !== "" ? ("Heal (" + defAmt + ")") : "Heal")
          : (defAmt !== "" ? ("Gain Temp (" + defAmt + ")") : "Gain Temp"));
      const btnCls = kind === "damage"
        ? "gmTurnBannerActionBtn is-damage"
        : (kind === "heal" ? "gmTurnBannerActionBtn is-heal" : "gmTurnBannerActionBtn is-temphp");
      const execBtn = _gmUiEl("button", {
        type: "button",
        className: btnCls,
        "data-gm-banner-exec": kind,
        "data-gm-banner-target": item.combatantId,
        "data-gm-banner-item": item.id
      }, btnLabel);
      execBtn.addEventListener("click", () => {
        const rawVal = Number(inputEl.value);
        const amt = Number.isFinite(rawVal) ? Math.max(0, Math.trunc(rawVal)) : (defAmt !== "" ? defAmt : 0);
        if (amt <= 0) {
          _syncHostTopBarAndFeedback("Enter an amount greater than 0 for " + item.title + ".");
          return;
        }
        let res = null;
        if (kind === "damage" && typeof applyGmCombatantDamage === "function") {
          res = applyGmCombatantDamage(item.combatantId, amt, {
            damageType: item.damageType || "",
            label: item.title + " damage (" + item.combatantName + ")"
          });
        } else if (kind === "heal" && typeof healGmCombatant === "function") {
          res = healGmCombatant(item.combatantId, amt, {
            label: item.title + " heal (" + item.combatantName + ")"
          });
        } else if (kind === "tempHp" && typeof gainGmCombatantTempHp === "function") {
          res = gainGmCombatantTempHp(item.combatantId, amt, {
            label: item.title + " temp HP (" + item.combatantName + ")"
          });
        }
        if (res && res.ok) {
          acknowledgeGmBannerItem(enc.id, model.contextKey, item.id);
          renderGmWorkspace();
          let msg = "";
          if (kind === "damage") {
            const applied = Number.isFinite(Number(res.damageInput)) ? res.damageInput : amt;
            msg = item.combatantName + " took " + applied + (item.damageType ? (" " + item.damageType) : "") + " damage from " + item.title + " (HP " + res.hp + ").";
            if (res.concentrationCheck) {
              msg += " Concentration DC " + res.concentrationCheck.dc + " required.";
            }
          } else if (kind === "heal") {
            msg = item.combatantName + " healed " + (res.healed ?? amt) + " HP from " + item.title + " (HP " + res.hp + "/" + res.maxHp + ").";
          } else {
            msg = item.combatantName + " gained " + amt + " Temp HP from " + item.title + " (Temp " + (res.tempHp ?? amt) + ").";
          }
          _syncHostTopBarAndFeedback(msg);
        }
      });
      actions.push(_gmUiEl("div", { className: "gmTurnTriggerExec", "data-gm-trigger-exec-kind": kind }, [inputEl, execBtn]));
      // Pass 7.17z.2: 1-click Douse (Action) button beside Ignited end-of-turn damage prompts (self or ally within 5 ft)
      if (item.canDouse === true && item.combatantId && typeof douseGmIgnited === "function") {
        const combatantsList = Array.isArray(enc?.combatants) ? enc.combatants : [];
        const targetCmb = combatantsList.find(c => c && c.id === item.combatantId) || null;
        const selfGate = (targetCmb && typeof canGmUseActionZone === "function")
          ? canGmUseActionZone(targetCmb, "action", { encounter: enc })
          : { allowed: true, tooltip: "" };
        const douseAttrs = {
          type: "button",
          className: "gmTurnBannerActionBtn is-douse",
          "data-gm-banner-douse": item.combatantId,
          "data-gm-banner-douse-actor": item.combatantId,
          "data-gm-banner-item": item.id
        };
        if (selfGate && selfGate.allowed === false) {
          douseAttrs.disabled = true;
          douseAttrs["aria-label"] = "Douse (Action unavailable: " + (selfGate.tooltip || selfGate.reason || "Action unavailable") + ")";
        }
        const douseBtn = _gmUiEl("button", douseAttrs, "Douse (Action)");
        douseBtn.addEventListener("click", () => {
          const res = douseGmIgnited(item.combatantId, item.combatantId, { encounterId: enc.id });
          if (res && res.ok) {
            renderGmWorkspace();
            _syncHostTopBarAndFeedback((res.targetName || item.combatantName) + " doused Ignited (Action).");
          } else if (res && !res.ok) {
            _syncHostTopBarAndFeedback(res.gate?.reason || "Unable to douse Ignited (Action unavailable).");
          }
        });
        actions.push(douseBtn);

        const eligibleAllies = targetCmb
          ? combatantsList.filter(c => {
              if (!c || c.id === targetCmb.id || c.defeated || c.staged) return false;
              if (c.side !== targetCmb.side) return false;
              if (typeof canGmUseActionZone === "function") {
                const g = canGmUseActionZone(c, "action", { encounter: enc });
                return Boolean(g && g.allowed);
              }
              return true;
            })
          : [];
        if (eligibleAllies.length > 0) {
          const allyBar = _gmUiEl("div", {
            className: "gmTurnBannerDouseAllies",
            role: "group",
            "aria-label": "Ally douse within 5 ft for " + item.combatantName,
            "data-gm-banner-douse-allies": item.combatantId,
            hidden: true
          }, eligibleAllies.map(ally => {
            const aBtn = _gmUiEl("button", {
              type: "button",
              className: "gmTurnBannerActionBtn is-douse",
              "data-gm-banner-douse-ally": item.combatantId + "::" + ally.id,
              "data-gm-banner-item": item.id
            }, ally.name + " (Action)");
            aBtn.addEventListener("click", () => {
              const res = douseGmIgnited(item.combatantId, ally.id, { encounterId: enc.id });
              if (res && res.ok) {
                renderGmWorkspace();
                _syncHostTopBarAndFeedback((res.douserName || ally.name) + " doused Ignited on " + (res.targetName || item.combatantName) + " (Action).");
              }
            });
            return aBtn;
          }));
          const allyToggleBtn = _gmUiEl("button", {
            type: "button",
            className: "gmSecondaryBtn gmTurnBannerCompactBtn",
            "aria-expanded": "false",
            "data-gm-banner-douse-ally-toggle": item.combatantId
          }, "Ally douse");
          allyToggleBtn.addEventListener("click", () => {
            const nextOpen = allyBar.hidden;
            allyBar.hidden = !nextOpen;
            allyToggleBtn.setAttribute("aria-expanded", String(nextOpen));
          });
          actions.push(allyToggleBtn, allyBar);
        }
      }
    } else if (kind === "choice") {
      const choiceNodes = [];
      const noteInput = _gmUiEl("input", {
        type: "text",
        className: "gmTurnTriggerChoiceInput",
        placeholder: "Result / note",
        "data-gm-banner-choice-input": item.id,
        "aria-label": "Result for " + item.title
      });
      const optsList = Array.isArray(item.choiceOptions) ? item.choiceOptions : [];
      if (optsList.length) {
        const chipBar = _gmUiEl("div", { className: "gmTurnTriggerChoiceChips", role: "group", "aria-label": item.title + " options" },
          optsList.map(opt => {
            const chip = _gmUiEl("button", {
              type: "button",
              className: "gmTurnTriggerChoiceChip",
              "data-gm-banner-choice-opt": opt.value,
              "aria-pressed": "false"
            }, opt.label);
            chip.addEventListener("click", () => {
              noteInput.value = opt.value;
              for (const sib of chipBar.querySelectorAll(".gmTurnTriggerChoiceChip")) {
                const active = sib === chip;
                sib.classList.toggle("is-selected", active);
                sib.setAttribute("aria-pressed", String(active));
              }
            });
            return chip;
          })
        );
        choiceNodes.push(chipBar);
      }
      const logBtn = _gmUiEl("button", {
        type: "button",
        className: "gmTurnBannerActionBtn is-choice",
        "data-gm-banner-exec": "choice",
        "data-gm-banner-target": item.combatantId,
        "data-gm-banner-item": item.id
      }, "Log result");
      logBtn.addEventListener("click", () => {
        const val = String(noteInput.value || "").trim();
        if (!val) {
          _syncHostTopBarAndFeedback("Pick or enter a result for " + item.title + ".");
          noteInput.focus();
          return;
        }
        if (typeof logGmTurnTriggerChoice !== "function") return;
        const res = logGmTurnTriggerChoice(item.combatantId, item.title, val);
        if (res && res.ok) {
          acknowledgeGmBannerItem(enc.id, model.contextKey, item.id);
          renderGmWorkspace();
          _syncHostTopBarAndFeedback(item.combatantName + ": logged " + item.title + " = " + val + ".");
        }
      });
      choiceNodes.push(noteInput, logBtn);
      actions.push(_gmUiEl("div", { className: "gmTurnTriggerExec is-choice", "data-gm-trigger-exec-kind": "choice" }, choiceNodes));
    }
    if (item.canEndEffect && item.bearerCombatantId) {
      const endEffBtn = _gmUiEl("button", {
        type: "button",
        className: "gmTurnBannerActionBtn",
        "data-gm-banner-end-effect": item.bearerCombatantId + "|" + (item.effectId || item.title)
      }, "End on save");
      endEffBtn.addEventListener("click", () => {
        if (typeof removeGmCombatantEffect !== "function") return;
        const res = removeGmCombatantEffect(item.bearerCombatantId, item.effectId || item.title, {
          label: "Save succeeded — end " + item.title + " (" + item.combatantName + ")"
        });
        if (res && res.ok) {
          acknowledgeGmBannerItem(enc.id, model.contextKey, item.id);
          renderGmWorkspace();
          _syncHostTopBarAndFeedback("Ended " + item.title + " on " + item.combatantName + ".");
        }
      });
      actions.push(endEffBtn);
    }
  } else if (item.canEndEffect && item.bearerCombatantId) {
    const endEffBtn = _gmUiEl("button", {
      type: "button",
      className: "gmTurnBannerActionBtn",
      "data-gm-banner-end-effect": item.bearerCombatantId + "|" + (item.effectId || item.title)
    }, "End on save");
    endEffBtn.addEventListener("click", () => {
      if (typeof removeGmCombatantEffect !== "function") return;
      const res = removeGmCombatantEffect(item.bearerCombatantId, item.effectId || item.title, {
        label: "Save succeeded — end " + item.title + " (" + item.combatantName + ")"
      });
      if (res && res.ok) {
        acknowledgeGmBannerItem(enc.id, model.contextKey, item.id);
        renderGmWorkspace();
        _syncHostTopBarAndFeedback("Ended " + item.title + " on " + item.combatantName + ".");
      }
    });
    actions.push(endEffBtn);
  } else if (item.canEndCondition && item.combatantId) {
    const endCondBtn = _gmUiEl("button", {
      type: "button",
      className: "gmTurnBannerActionBtn",
      "data-gm-banner-end-cond": item.combatantId + "|" + (item.conditionId || item.conditionName)
    }, "Save succeeded");
    endCondBtn.addEventListener("click", () => {
      if (typeof removeGmCombatantCondition !== "function") return;
      const res = removeGmCombatantCondition(item.combatantId, item.conditionId || item.conditionName, {
        label: "Save succeeded — remove " + item.conditionName + " (" + item.combatantName + ")"
      });
      if (res && res.ok) {
        acknowledgeGmBannerItem(enc.id, model.contextKey, item.id);
        renderGmWorkspace();
        _syncHostTopBarAndFeedback("Removed " + item.conditionName + " from " + item.combatantName + ".");
      }
    });
    actions.push(endCondBtn);
  }

  const dismissBtn = _gmUiEl("button", {
    type: "button",
    className: "gmSecondaryBtn gmTurnBannerAckBtn",
    "data-gm-banner-ack": item.id
  }, "Dismiss");
  dismissBtn.addEventListener("click", () => {
    acknowledgeGmBannerItem(enc.id, model.contextKey, item.id);
    renderGmWorkspace();
  });
  actions.push(dismissBtn);

  const rowClasses = ["gmTurnBannerRow"];
  if (item.category === "deathSave") rowClasses.push("is-death-save");
  if (item.category === "recharge" && !item.spent) rowClasses.push("is-recharged");
  if (item.category === "expired") rowClasses.push("is-expired");

  return _gmUiEl("li", {
    className: rowClasses.join(" "),
    "data-banner-item-id": item.id,
    "data-banner-category": item.category
  }, [
    _gmUiEl("div", { className: "gmTurnBannerRowBody" }, [
      _gmUiEl("div", { className: "gmTurnBannerRowTop" }, [
        ...tags,
        actorNode,
        _gmUiEl("span", { className: "gmTurnBannerItemTitle" }, item.title)
      ]),
      detailParts.length
        ? _gmUiEl("p", { className: "gmTurnBannerRowDetail" }, detailParts.join(" · "))
        : null
    ]),
    _gmUiEl("div", { className: "gmTurnBannerRowActions" }, actions)
  ]);
}

function renderGmTurnBoundaryBanner(slotEl, ctx) {
  if (!slotEl || !ctx || !ctx.encounter || typeof buildGmTurnBoundaryBannerModel !== "function") {
    return false;
  }
  const enc = ctx.encounter;
  const model = buildGmTurnBoundaryBannerModel(enc);
  if (!model || !model.contextKey || !model.items.length) {
    return false;
  }

  const ackState = getGmBannerAckState(enc.id, model.contextKey);
  if (ackState.dismissedAll) {
    return false;
  }

  const visibleItems = model.items.filter(it => !ackState.ackIds.has(it.id));
  if (!visibleItems.length) {
    return false;
  }

  const dismissAllBtn = _gmUiEl("button", {
    type: "button",
    id: "gmBannerDismissAllBtn",
    className: "gmSecondaryBtn gmTurnBannerDismissAllBtn"
  }, "Acknowledge all");
  dismissAllBtn.addEventListener("click", () => {
    dismissGmTurnBanner(enc.id, model.contextKey);
    renderGmWorkspace();
  });

  const turnMeta = "Round " + model.round + (model.activeTurnName ? (" · " + model.activeTurnName) : "");
  const countLabel = visibleItems.length + (visibleItems.length === 1 ? " reminder" : " reminders");

  const list = _gmUiEl("ul", {
    id: "gmTurnBannerList",
    className: "gmTurnBannerList"
  }, visibleItems.map(it => _renderGmBannerRow(enc, model, it)));

  const banner = _gmUiEl("section", {
    id: "gmTurnBanner",
    className: "gmTurnBanner",
    role: "region",
    "aria-label": "Turn-boundary reminders",
    "data-context-key": model.contextKey
  }, [
    _gmUiEl("div", { className: "gmTurnBannerHead" }, [
      _gmUiEl("div", { className: "gmTurnBannerTitleWrap" }, [
        _gmUiEl("h3", { id: "gmTurnBannerTitle", className: "gmTurnBannerTitle" }, "Turn-Boundary Reminders"),
        _gmUiEl("span", { id: "gmTurnBannerCount", className: "gmTurnBannerCount" }, countLabel),
        _gmUiEl("span", { className: "gmTurnBannerMeta" }, turnMeta)
      ]),
      dismissAllBtn
    ]),
    list
  ]);

  slotEl.appendChild(banner);
  slotEl.hidden = false;
  return true;
}

function renderGmPruneNoticeBanner(slotEl, ctx) {
  if (!slotEl || !ctx || !ctx.encounter || typeof getGmPruneNotice !== "function") return false;
  const enc = ctx.encounter;
  const noticeObj = getGmPruneNotice(enc.id);
  if (!noticeObj || !noticeObj.notice) return false;

  const reasonLabel = noticeObj.reason === "zero-hp"
    ? "0 HP"
    : (noticeObj.reason === "concentration" || noticeObj.brokenConcentration ? "Concentration lost" : "Pruned");

  const dismissBtn = _gmUiEl("button", {
    type: "button",
    id: "gmPruneNoticeDismissBtn",
    className: "gmSecondaryBtn gmTurnBannerAckBtn"
  }, "Dismiss");
  dismissBtn.addEventListener("click", () => {
    if (typeof dismissGmPruneNotice === "function") dismissGmPruneNotice(enc.id);
    renderGmWorkspace();
  });

  const banner = _gmUiEl("section", {
    id: "gmPruneNotice",
    className: "gmPruneNotice",
    role: "status",
    "aria-live": "polite",
    "data-prune-id": noticeObj.id
  }, [
    _gmUiEl("div", { className: "gmPruneNoticeBody" }, [
      _gmUiEl("div", { className: "gmPruneNoticeTop" }, [
        _gmUiEl("span", { className: "gmTurnBannerTag is-attention" }, reasonLabel),
        _gmUiEl("strong", { className: "gmPruneNoticeTitle" }, "Cross-Actor Effects Pruned")
      ]),
      _gmUiEl("p", { id: "gmPruneNoticeText", className: "gmPruneNoticeText" }, noticeObj.notice)
    ]),
    _gmUiEl("div", { className: "gmPruneNoticeActions" }, [dismissBtn])
  ]);

  slotEl.appendChild(banner);
  slotEl.hidden = false;
  return true;
}

/* ---------- Pass 7.17o: Encounter ▾ Utilities Overflow Menu (WAI-ARIA) ---------- */

function _gmGetEncounterMenuElements() {
  return {
    btn: document.getElementById("gmEncounterMenuBtn"),
    panel: document.getElementById("gmEncounterMenuPanel")
  };
}

function _gmGetEnabledEncounterMenuItems(panel) {
  if (!panel) return [];
  return [...panel.querySelectorAll('[role="menuitem"]')].filter(el => (
    !el.disabled && !el.hidden && !el.closest("[hidden]")
  ));
}

function setGmEncounterMenuOpen(open, opts = {}) {
  const { btn, panel } = _gmGetEncounterMenuElements();
  if (!btn || !panel) {
    _gmEncounterMenuOpen = false;
    return false;
  }
  const next = Boolean(open);
  if (next && typeof setGmOverridesMenuOpen === "function") {
    setGmOverridesMenuOpen(false);
  }
  _gmEncounterMenuOpen = next;
  panel.style.left = "";
  panel.style.right = "";
  panel.classList.remove("align-left");
  panel.hidden = !next;
  btn.setAttribute("aria-expanded", String(next));

  if (next) {
    const pr = panel.getBoundingClientRect();
    const vw = document.documentElement.clientWidth || window.innerWidth || 1280;
    if (pr.left < 12) {
      panel.classList.add("align-left");
      const prLeft = panel.getBoundingClientRect();
      if (prLeft.right > vw - 12) {
        panel.style.left = Math.round((vw - 12) - prLeft.right) + "px";
      }
    } else if (pr.right > vw - 12) {
      panel.style.right = Math.round(pr.right - (vw - 12)) + "px";
    }
    if (opts.focusMode) {
      const items = _gmGetEnabledEncounterMenuItems(panel);
      if (items.length) {
        (opts.focusMode === "last" ? items[items.length - 1] : items[0]).focus();
      }
    }
  } else if (opts.restoreFocus) {
    btn.focus();
  }
  return next;
}

function _gmEnsureEncounterMenuGlobalListeners() {
  if (_gmEncounterMenuGlobalWired || typeof document === "undefined") return;
  _gmEncounterMenuGlobalWired = true;
  document.addEventListener("click", event => {
    if (!_gmEncounterMenuOpen) return;
    const { btn, panel } = _gmGetEncounterMenuElements();
    if (!panel || panel.hidden) {
      _gmEncounterMenuOpen = false;
      return;
    }
    if (!panel.contains(event.target) && event.target !== btn && !(btn && btn.contains(event.target))) {
      setGmEncounterMenuOpen(false);
    }
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && _gmEncounterMenuOpen) {
      event.preventDefault();
      setGmEncounterMenuOpen(false, { restoreFocus: true });
    }
  });
}

function _gmWireEncounterMenuEvents(btn, panel) {
  if (!btn || !panel) return;
  _gmEnsureEncounterMenuGlobalListeners();
  btn.addEventListener("click", event => {
    event.stopPropagation();
    setGmEncounterMenuOpen(panel.hidden);
  });
  btn.addEventListener("keydown", event => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setGmEncounterMenuOpen(true, { focusMode: "first" });
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setGmEncounterMenuOpen(true, { focusMode: "last" });
    }
  });
  panel.addEventListener("keydown", event => {
    if (event.key === "Tab") {
      setGmEncounterMenuOpen(false);
      return;
    }
    const items = _gmGetEnabledEncounterMenuItems(panel);
    if (!items.length) return;
    const idx = items.indexOf(document.activeElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      items[(idx + 1 + items.length) % items.length].focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[(idx - 1 + items.length) % items.length].focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0].focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1].focus();
    }
  });
}

function renderGmCombatLogDrawer(enc) {
  if (!enc || !isGmCombatLogOpen(enc)) return null;
  const entries = Array.isArray(enc.combatLog) ? enc.combatLog : [];
  const undoList = typeof gmStore === "object" && gmStore && gmStore.historyByEncounter && Array.isArray(gmStore.historyByEncounter[enc.id])
    ? gmStore.historyByEncounter[enc.id]
    : [];
  const topUndo = undoList.length ? undoList[undoList.length - 1] : null;

  const undoBtn = _gmUiEl("button", {
    type: "button",
    id: "gmCombatLogUndoBtn",
    className: "gmMiniBtn gmCombatLogUndoBtn",
    disabled: !topUndo,
    "aria-label": !topUndo ? "Undo (nothing to undo)" : null
  }, _gmUiEl("span", { className: "gmCombatLogUndoText" }, topUndo ? ("Undo: " + String(topUndo.label || "last change")) : "Undo"));
  undoBtn.addEventListener("click", () => {
    if (typeof undoGmEncounter === "function") {
      const restored = undoGmEncounter(enc.id);
      if (restored) {
        const _slotsEl = document.getElementById("characterSlotsCount");
        if (_slotsEl) {
          try { _slotsEl.textContent = String(listCharacterSlots().length); } catch {}
        }
        _syncHostTopBarAndFeedback(typeof getGmNotice === "function" ? getGmNotice() : "Undid last change.");
      }
    }
  });

  const closeBtn = _gmUiEl("button", {
    type: "button",
    id: "gmCombatLogCloseBtn",
    className: "gmMiniBtn"
  }, "Close");
  closeBtn.addEventListener("click", () => {
    setGmCombatLogOpen(false, enc.id);
    document.getElementById("gmCombatLogBtn")?.focus();
  });

  const bodyChildren = [];
  if (!entries.length) {
    bodyChildren.push(_gmUiEl("p", { className: "gmCombatLogEmpty" }, "No encounter events logged yet."));
  } else {
    const groupsByRound = new Map();
    for (const entry of entries) {
      const r = Number(entry.round) || 0;
      if (!groupsByRound.has(r)) groupsByRound.set(r, []);
      groupsByRound.get(r).push(entry);
    }
    const rounds = Array.from(groupsByRound.keys()).sort((a, b) => b - a);
    for (const r of rounds) {
      const roundEntries = groupsByRound.get(r).slice().reverse();
      const roundLabel = r > 0 ? ("Round " + r) : "Prep";
      const items = roundEntries.map(entry => {
        const turnTag = entry.turnLabel
          ? _gmUiEl("span", { className: "gmCombatLogTurn" }, entry.turnLabel)
          : null;
        return _gmUiEl("li", { className: "gmCombatLogItem", "data-gm-log-id": entry.id }, [
          turnTag,
          _gmUiEl("span", { className: "gmCombatLogSummary" }, entry.summary)
        ]);
      });
      bodyChildren.push(_gmUiEl("div", {
        className: "gmCombatLogGroup",
        "data-gm-log-round": String(r)
      }, [
        _gmUiEl("h4", { className: "gmCombatLogRoundTitle" }, roundLabel),
        _gmUiEl("ul", { className: "gmCombatLogList" }, items)
      ]));
    }
  }

  return _gmUiEl("section", {
    id: "gmCombatLogDrawer",
    className: "gmCombatLogDrawer",
    role: "region",
    "aria-label": "Combat Log"
  }, [
    _gmUiEl("div", { className: "gmCombatLogHead" }, [
      _gmUiEl("div", { className: "gmCombatLogTitleWrap" }, [
        _gmUiEl("h3", { className: "gmCombatLogTitle" }, "Combat Log"),
        _gmUiEl("span", { id: "gmCombatLogCount", className: "gmCombatLogCount" },
          entries.length + " / " + (typeof GM_COMBAT_LOG_LIMIT === "number" ? GM_COMBAT_LOG_LIMIT : 100))
      ]),
      _gmUiEl("div", { className: "gmCombatLogActions" }, [undoBtn, closeBtn])
    ]),
    _gmUiEl("div", { className: "gmCombatLogBody" }, bodyChildren)
  ]);
}

function _gmRenderQuickEditBar(enc, combatantId) {
  if (!enc || !combatantId) return null;
  const c = Array.isArray(enc.combatants) ? enc.combatants.find(x => x && x.id === combatantId) : null;
  if (!c) return null;
  const curInit = c.initiative !== null && c.initiative !== undefined ? String(c.initiative) : "";
  const curAc = typeof getCombatantLiveAc === "function" ? getCombatantLiveAc(c) : (Number(c.ac) || 10);
  const curMaxHp = typeof getCombatantLiveMaxHp === "function" ? getCombatantLiveMaxHp(c) : (Number(c.maxHp) || 10);
  let selectedSide = String(c.side || "enemy").trim().toLowerCase();

  const initInput = _gmUiEl("input", {
    type: "number",
    id: "gmQuickEditInit",
    className: "gmQuickEditInput",
    value: curInit,
    placeholder: "—",
    "aria-label": "Initiative for " + c.name
  });
  const acInput = _gmUiEl("input", {
    type: "number",
    id: "gmQuickEditAc",
    className: "gmQuickEditInput",
    min: "0",
    value: String(curAc),
    "aria-label": "Armor Class for " + c.name
  });
  const maxHpInput = _gmUiEl("input", {
    type: "number",
    id: "gmQuickEditMaxHp",
    className: "gmQuickEditInput",
    min: "1",
    value: String(curMaxHp),
    "aria-label": "Max HP for " + c.name
  });

  const saveBtn = _gmUiEl("button", {
    type: "submit",
    id: "gmQuickEditSaveBtn",
    className: "gmPrimaryBtn gmMiniBtn"
  }, "Save");
  const cancelBtn = _gmUiEl("button", {
    type: "button",
    id: "gmQuickEditCancelBtn",
    className: "gmMiniBtn"
  }, "Cancel");
  cancelBtn.addEventListener("click", () => {
    setGmQuickEditCombatantId(null, enc.id);
  });

  const sideOptions = [
    { id: "party", label: "Party" },
    { id: "ally", label: "Ally" },
    { id: "enemy", label: "Enemy" },
    { id: "neutral", label: "Neutral" }
  ];
  const sideBtns = [];
  for (const s of sideOptions) {
    const active = selectedSide === s.id;
    const btn = _gmUiEl("button", {
      type: "button",
      className: "gmFilterPill" + (active ? " is-selected" : ""),
      "data-gm-quick-edit-side": s.id,
      "aria-pressed": String(active)
    }, s.label);
    btn.addEventListener("click", () => {
      selectedSide = s.id;
      for (const b of sideBtns) {
        const isSel = b.getAttribute("data-gm-quick-edit-side") === selectedSide;
        b.classList.toggle("is-selected", isSel);
        b.setAttribute("aria-pressed", String(isSel));
      }
    });
    sideBtns.push(btn);
  }

  const form = _gmUiEl("form", {
    id: "gmQuickEditBar",
    className: "gmQuickEditBar",
    role: "region",
    "aria-label": "Quick edit " + c.name,
    "data-gm-quick-edit-target": c.id
  }, [
    _gmUiEl("span", { className: "gmQuickEditTitle" }, "Quick edit — " + c.name),
    _gmUiEl("label", { className: "gmQuickEditField", htmlFor: "gmQuickEditInit" }, [
      _gmUiEl("span", { className: "gmQuickEditLabel" }, "Initiative"),
      initInput
    ]),
    _gmUiEl("label", { className: "gmQuickEditField", htmlFor: "gmQuickEditAc" }, [
      _gmUiEl("span", { className: "gmQuickEditLabel" }, "AC"),
      acInput
    ]),
    _gmUiEl("label", { className: "gmQuickEditField", htmlFor: "gmQuickEditMaxHp" }, [
      _gmUiEl("span", { className: "gmQuickEditLabel" }, "Max HP"),
      maxHpInput
    ]),
    _gmUiEl("div", { className: "gmQuickEditField", role: "group", "aria-label": "Change side for " + c.name }, [
      _gmUiEl("span", { className: "gmQuickEditLabel" }, "Side"),
      _gmUiEl("div", { className: "gmSidePills" }, sideBtns)
    ]),
    _gmUiEl("div", { className: "gmQuickEditActions" }, [saveBtn, cancelBtn])
  ]);

  form.addEventListener("submit", ev => {
    ev.preventDefault();
    const patch = {};
    const rawInit = String(initInput.value ?? "").trim();
    if (rawInit !== curInit) {
      patch.initiative = rawInit === "" ? null : Number(rawInit);
    }
    const rawAc = Number(acInput.value);
    if (Number.isFinite(rawAc) && Math.trunc(rawAc) !== curAc) {
      patch.ac = Math.max(0, Math.trunc(rawAc));
    }
    const rawMaxHp = Number(maxHpInput.value);
    if (Number.isFinite(rawMaxHp) && Math.trunc(rawMaxHp) !== curMaxHp) {
      patch.maxHp = Math.max(1, Math.trunc(rawMaxHp));
    }
    const sideChanged = selectedSide !== String(c.side || "enemy").trim().toLowerCase();
    if (sideChanged) patch.side = selectedSide;
    setGmQuickEditCombatantId(null, enc.id, { render: false });
    if (Object.keys(patch).length && typeof quickEditGmCombatantStats === "function") {
      const res = quickEditGmCombatantStats(c.id, patch);
      if (res && res.ok) {
        renderGmWorkspace();
        _syncHostTopBarAndFeedback("Updated " + c.name + (res.changes && res.changes.length ? (" (" + res.changes.join(", ") + ")") : "") + ".");
        return;
      }
    }
    renderGmWorkspace();
  });

  return form;
}

function _gmEnhanceStageWithQolControls(stageEl, enc, ctx) {
  if (!stageEl || !enc) return;
  const openEditId = getGmQuickEditCombatantId(enc);
  const combatantsById = new Map();
  for (const c of (Array.isArray(enc.combatants) ? enc.combatants : [])) {
    if (c && c.id) combatantsById.set(c.id, c);
  }

  // 1. Overview rows: add Hidden badge (UT-GM-3: Hide/Edit/Full sheet live inside row ⋯ overflow menu)
  const ovRows = stageEl.querySelectorAll("tr[data-gm-overview-row]");
  for (const tr of ovRows) {
    const cid = tr.getAttribute("data-gm-overview-row");
    const c = combatantsById.get(cid);
    if (!c) continue;
    const isHiddenNow = Boolean(c.gmHidden);
    if (isHiddenNow) {
      tr.classList.add("is-gm-hidden");
      const tagRow = tr.querySelector(".gmOvTagRow");
      if (tagRow && !tagRow.querySelector("[data-gm-ov-hidden]")) {
        tagRow.appendChild(_gmUiEl("span", {
          className: "gmTag is-gm-hidden",
          "data-gm-ov-hidden": c.id
        }, "Hidden"));
      }
    }
  }

  // 2. Pass 7.20f: Quick Edit Stats lives inside Solo Turn View's Overrides ▾ menu (keeping #gmStageViewBar clean)
  const viewBar = stageEl.querySelector("#gmStageViewBar");

  // 3. Render inline Quick Edit bar if a combatant is currently being edited (idempotent on persistent stageEl)
  const existingEditBar = stageEl.querySelector("#gmQuickEditBar");
  if (existingEditBar) existingEditBar.remove();
  if (openEditId) {
    const editBar = _gmRenderQuickEditBar(enc, openEditId);
    if (editBar) {
      if (viewBar && viewBar.parentNode === stageEl) {
        viewBar.insertAdjacentElement("afterend", editBar);
      } else {
        stageEl.prepend(editBar);
      }
    }
  }
}

/* ---------- Pass 7.20h: Coalescing Render Scheduler & Persistent Workspace Shell ---------- */

const _gmRenderMetrics = {
  workspaceRenderCount: 0,
  scheduledCount: 0,
  coalescedCount: 0,
  shellBuildCount: 0,
  shellReuseCount: 0,
  rosterSkippedCount: 0,
  logSkippedCount: 0
};
let _gmRenderScheduled = false;
let _gmRenderPromise = null;

function getGmWorkspaceRenderMetrics() {
  return Object.assign({}, _gmRenderMetrics);
}

function resetGmWorkspaceRenderMetrics() {
  _gmRenderMetrics.workspaceRenderCount = 0;
  _gmRenderMetrics.scheduledCount = 0;
  _gmRenderMetrics.coalescedCount = 0;
  _gmRenderMetrics.shellBuildCount = 0;
  _gmRenderMetrics.shellReuseCount = 0;
  _gmRenderMetrics.rosterSkippedCount = 0;
  _gmRenderMetrics.logSkippedCount = 0;
}

function flushGmWorkspaceRender() {
  if (!_gmRenderScheduled) return false;
  _gmRenderScheduled = false;
  _gmRenderPromise = null;
  if (typeof _gmSuppressAutoWorkspaceRender !== "undefined" && _gmSuppressAutoWorkspaceRender > 0) return false;
  if (!_gmHostEl || _gmHostEl.hidden) return false;
  renderGmWorkspace();
  return true;
}

function scheduleGmWorkspaceRender(opts = {}) {
  if (opts && opts.immediate) {
    _gmRenderScheduled = false;
    _gmRenderPromise = null;
    if (!_gmHostEl || _gmHostEl.hidden) return false;
    renderGmWorkspace();
    return true;
  }
  if (_gmRenderScheduled) {
    _gmRenderMetrics.coalescedCount++;
    return false;
  }
  _gmRenderScheduled = true;
  _gmRenderMetrics.scheduledCount++;
  _gmRenderPromise = Promise.resolve().then(() => {
    flushGmWorkspaceRender();
  });
  return true;
}

function _buildGmDivergeNotice(enc, actingEntry, targetEntry) {
  const startHereInline = _gmUiEl("button", {
    type: "button",
    className: "gmSecondaryBtn"
  }, "Start turn here");
  startHereInline.addEventListener("click", () => {
    const res = typeof jumpToGmTurn === "function" ? jumpToGmTurn(targetEntry.turnKey) : null;
    if (res && res.ok) {
      _gmInspectedTurnKey = targetEntry.turnKey;
      scheduleGmWorkspaceRender();
      _syncHostTopBarAndFeedback("Started turn for " + targetEntry.name + ".");
    }
  });

  const returnInline = _gmUiEl("button", {
    type: "button",
    className: "gmSecondaryBtn gmReturnBtn"
  }, "Return to acting");
  returnInline.addEventListener("click", () => {
    returnGmToActingTurn();
  });

  return _gmUiEl("div", { id: "gmDivergeNotice", className: "gmDivergeNotice" }, [
    _gmUiEl("span", null, "Inspecting " + targetEntry.name + " while " + actingEntry.name + " is acting."),
    _gmUiEl("div", { className: "gmDivergeActions" }, [startHereInline, returnInline])
  ]);
}

function _ensureGmWorkspaceShell(hostEl) {
  if (!hostEl) return null;
  const existing = hostEl.__sw5eGmShell || null;
  if (
    existing &&
    existing.headerPanel &&
    existing.layout &&
    existing.railAside &&
    existing.railList &&
    existing.mainPane &&
    existing.stageEl &&
    hostEl.contains(existing.headerPanel) &&
    hostEl.contains(existing.layout) &&
    existing.mainPane.contains(existing.stageEl)
  ) {
    _gmRenderMetrics.shellReuseCount++;
    return existing;
  }

  _gmRenderMetrics.shellBuildCount++;
  const headerPanel = _gmUiEl("section", {
    className: "panel gmHeader",
    "aria-label": "Encounter controls",
    "data-encounter-phase": "prep"
  });

  const railCountEl = _gmUiEl("span", { id: "gmRailCount", className: "gmRailCount" }, "0 turns");
  const railList = _gmUiEl("div", { id: "gmRailList", className: "gmRailList", role: "list" });
  _gmWireRailKeyboardNav(railList);
  const railAside = _gmUiEl("aside", {
    id: "gmInitiativeRail",
    className: "panel gmRail",
    "aria-label": "Initiative order",
    "data-encounter-phase": "prep",
    hidden: true
  }, [
    _gmUiEl("div", { className: "gmRailHead" }, [
      _gmUiEl("h3", null, "Initiative"),
      railCountEl
    ]),
    railList
  ]);

  const offTurnSlot = _gmUiEl("div", { id: "gmOffTurnSlot", className: "gmSlotHost", hidden: true });
  const bannerSlot = _gmUiEl("div", { id: "gmBannerSlot", className: "gmSlotHost", hidden: true });
  const rosterSlot = _gmUiEl("div", { id: "gmRosterSlot", className: "gmSlotHost", hidden: true });
  const stageEl = _gmUiEl("div", { id: "gmStageContent", className: "gmStageCard" });

  const mainPane = _gmUiEl("section", {
    id: "gmMainPane",
    className: "panel gmMainPane",
    "aria-label": "Encounter workspace",
    "data-encounter-phase": "prep"
  }, [
    offTurnSlot,
    bannerSlot,
    rosterSlot,
    stageEl
  ]);

  const layout = _gmUiEl("div", {
    className: "gmLayout",
    "data-encounter-phase": "prep",
    "data-prep-preview": "closed"
  }, [railAside, mainPane]);

  hostEl.replaceChildren(headerPanel, layout);
  const shell = {
    headerPanel,
    layout,
    railAside,
    railCountEl,
    railList,
    mainPane,
    offTurnSlot,
    bannerSlot,
    rosterSlot,
    stageEl
  };
  hostEl.__sw5eGmShell = shell;
  return shell;
}

function requiredCatalogsForEncounter(encounter, opts = {}) {
 if (!encounter || typeof encounter !== "object") return [];
 const combatants = Array.isArray(encounter.combatants) ? encounter.combatants : [];
 if (!combatants.length) return [];
 const needed = new Set();
 const addAll = list => {
  if (!Array.isArray(list)) return;
  for (const k of list) {
   if (k && SW5E_LAZY_CATALOGS[k]) needed.add(k);
  }
 };
 for (const c of combatants) {
  if (!c || typeof c !== "object") continue;
  const kind = String(c.kind || "statblock").trim().toLowerCase();
  if (String(c.statblockId || "").trim()) needed.add("statblocks");
  if (kind === "linked-companion") needed.add("companionTraits");
  let resolved = null;
  if (typeof resolveCombatantActor === "function") {
   try {
    resolved = resolveCombatantActor(c, opts);
   } catch {}
  }
  if (resolved) {
   if (resolved.kind === "linked-companion" || resolved.companion) needed.add("companionTraits");
   if (resolved.profile) {
    addAll(requiredCatalogsForCharacter({ profile: resolved.profile, session: resolved.session || {} }));
   }
   if (resolved.ownerProfile) {
    addAll(requiredCatalogsForCharacter({ profile: resolved.ownerProfile, session: resolved.ownerSession || {} }));
   }
  } else {
   const prof = c.profile || c.detachedActor?.profile || null;
   const sess = c.session || c.detachedActor?.session || {};
   if (prof) addAll(requiredCatalogsForCharacter({ profile: prof, session: sess }));
  }
  const rawSb = c.customStatblock || null;
  if (rawSb && typeof rawSb === "object") {
   const sbCast = rawSb.casting;
   const hasSbCast = Array.isArray(sbCast) ? sbCast.length > 0 : Boolean(sbCast && typeof sbCast === "object" && Object.keys(sbCast).length > 0);
   if (hasSbCast || (Array.isArray(rawSb.spellcasting) && rawSb.spellcasting.length > 0)) {
    needed.add("powers");
   }
  }
 }
 return [...needed];
}
const _encounterHydrationInFlightByKey = new Map();
function ensureEncounterCatalogs(encounter, opts = {}) {
 const needed = requiredCatalogsForEncounter(encounter, opts)
  .filter(k => !isLazyCatalogLoaded(k) && !_failedLazyCatalogs.has(k));
 if (!needed.length) return Promise.resolve(false);
 const reqKey = needed.slice().sort().join(",");
 if (_encounterHydrationInFlightByKey.has(reqKey)) return _encounterHydrationInFlightByKey.get(reqKey);
 const hadIndirectCatalog = needed.includes("statblocks") || needed.includes("companionTraits");
 const p = ensureLazyCatalogs(needed)
  .then(() => {
   if (!hadIndirectCatalog) return true;
   const followUp = requiredCatalogsForEncounter(encounter, opts)
    .filter(k => !isLazyCatalogLoaded(k) && !_failedLazyCatalogs.has(k));
   if (!followUp.length) return true;
   return ensureLazyCatalogs(followUp).then(() => true);
  })
  .catch(() => false)
  .finally(() => { _encounterHydrationInFlightByKey.delete(reqKey); });
 _encounterHydrationInFlightByKey.set(reqKey, p);
 return p;
}

function _gmHydrateActiveEncounterCatalogs(enc) {
  if (!enc || typeof ensureEncounterCatalogs !== "function") return Promise.resolve(false);
  const targetEncId = enc.id || null;
  return ensureEncounterCatalogs(enc).then(loaded => {
    if (!loaded) return false;
    refreshCatalogCaches();
    refreshConditionCatalogs();
    invalidateClassOptionCache();
    const cur = typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null;
    if (!cur || (targetEncId && cur.id !== targetEncId)) return true;
    const initDlg = document.getElementById("gmInitiativeModal");
    if (initDlg && initDlg.open && _gmInitModalState.encounterId === cur.id && typeof renderGmInitiativeModal === "function") {
      renderGmInitiativeModal();
    }
    if (_gmHostEl && !_gmHostEl.hidden) {
      if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
      else renderGmWorkspace();
    }
    return true;
  }).catch(() => false);
}

function renderGmWorkspace() {
  if (typeof withEffectCache === "function") {
    return withEffectCache(_renderGmWorkspaceInner);
  }
  return _renderGmWorkspaceInner();
}

function _renderGmWorkspaceInner() {
  _gmRenderScheduled = false;
  _gmRenderPromise = null;
  if (!_gmHostEl) return;
  _gmRenderMetrics.workspaceRenderCount++;
  const focusKey = _gmCaptureFocusKey();

  const enc = typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null;
  if (!enc) {
    _gmInspectedTurnKey = null;
    delete _gmHostEl.__sw5eGmShell;
    if (typeof closeGmActionResolutionModal === "function") {
      closeGmActionResolutionModal({ restoreFocus: false });
    }
    _renderGmEmptyState(_gmHostEl);
    _syncHostTopBarAndFeedback();
    _gmRestoreFocusKey(focusKey);
    return;
  }

  _gmHydrateActiveEncounterCatalogs(enc);

  const order = typeof buildGmTurnOrder === "function" ? buildGmTurnOrder(enc) : [];
  const actingTurnKey = enc.started && enc.activeTurnKey && order.some(e => e.turnKey === enc.activeTurnKey)
    ? enc.activeTurnKey
    : null;
  const actingEntry = actingTurnKey ? (order.find(e => e.turnKey === actingTurnKey) || null) : null;

  const inspectingTurnKey = getGmInspectedTurnKey(enc);
  _gmInspectedTurnKey = inspectingTurnKey;
  const inspectedEntry = inspectingTurnKey ? (order.find(e => e.turnKey === inspectingTurnKey) || null) : null;
  const isDivergent = Boolean(actingEntry && inspectedEntry && actingEntry.turnKey !== inspectedEntry.turnKey);

  _gmEncounterMenuOpen = false;

  const activeIdx = actingEntry ? order.findIndex(e => e.turnKey === actingEntry.turnKey) : -1;
  const isStartedNow = Boolean(enc.started);
  const canPrev = Boolean(isStartedNow && order.length && (enc.round > 1 || activeIdx > 0));
  const canNext = order.length > 0;

  const roundLabel = isStartedNow && enc.round > 0 ? ("Round " + enc.round) : "Pre-combat";
  const activeCombatantCount = enc.combatants.filter(c => !c.defeated && !c.staged).length;
  const metaSummary = activeCombatantCount + " active" + (enc.squads.length ? (" · " + enc.squads.length + (enc.squads.length === 1 ? " squad" : " squads")) : "");

  // Pass 7.17c: Auto-collapse #gmRosterSlot into header drawer the instant enc.started becomes true
  const prevStarted = _gmLastStartedByEncounter[enc.id];
  if (prevStarted !== isStartedNow) {
    _gmLastStartedByEncounter[enc.id] = isStartedNow;
    delete _gmPrepPreviewTurnKeyByEncounter[enc.id];
    if (isStartedNow) {
      _gmRosterDrawerOpenByEncounter[enc.id] = false;
    } else {
      delete _gmRosterDrawerOpenByEncounter[enc.id];
    }
  }
  const rosterDrawerOpen = isGmRosterDrawerOpen(enc);
  const stagedWaveCount = Array.isArray(enc.waves)
    ? enc.waves.filter(w => w && !w.deployed).length
    : 0;

  // Pass 7.17o: Encounter Lifecycle Progressive Disclosure (.gmHeader)
  // Pre-Combat Prep (!enc.started): Start combat + Encounter ▾ (no Previous, no Roster toggle, no Status Strip)
  // Active Combat (enc.started): Previous + Next turn + Roster & Setup + Encounter ▾ + Status Strip (divergent-only Return/Start here)
  let prevBtn = null;
  if (isStartedNow) {
    prevBtn = _gmUiEl("button", {
      type: "button",
      id: "gmPrevTurnBtn",
      className: "gmSecondaryBtn gmHeaderBtn",
      disabled: !canPrev,
      "aria-label": !canPrev ? "Previous turn (already at first turn of Round 1)" : null
    }, "Prev");
    prevBtn.addEventListener("click", () => {
      const res = typeof rewindGmTurn === "function" ? rewindGmTurn() : null;
      if (res && res.ok) {
        if (typeof clearGmStageViewOverride === "function") clearGmStageViewOverride();
        _gmInspectedTurnKey = res.turnEntry?.turnKey || null;
        scheduleGmWorkspaceRender();
        _syncHostTopBarAndFeedback("Rewound to " + (res.turnEntry?.name || "previous turn") + ".");
      }
    });
  }

  const nextBtn = _gmUiEl("button", {
    type: "button",
    id: "gmNextTurnBtn",
    className: "gmPrimaryBtn gmHeaderBtn",
    disabled: !canNext,
    "aria-label": !canNext ? "Start combat (add combatants first)" : null
  }, isStartedNow ? "Next Turn" : "Start combat");
  nextBtn.addEventListener("click", () => {
    if (!enc.started) {
      if (typeof openGmInitiativeModal === "function") {
        openGmInitiativeModal(nextBtn);
        return;
      }
      const res = typeof startGmEncounterTurnOrder === "function" ? startGmEncounterTurnOrder() : null;
      if (res && res.ok) {
        delete _gmPrepPreviewTurnKeyByEncounter[enc.id];
        if (typeof clearGmStageViewOverride === "function") clearGmStageViewOverride();
        _gmInspectedTurnKey = res.turnEntry?.turnKey || null;
        scheduleGmWorkspaceRender();
        _syncHostTopBarAndFeedback("Round " + res.round + " — " + (res.turnEntry?.name || "Combat started") + ".");
      }
      return;
    }
    const res = typeof advanceGmTurn === "function" ? advanceGmTurn() : null;
    if (res && res.ok) {
      if (typeof clearGmStageViewOverride === "function") clearGmStageViewOverride();
      _gmInspectedTurnKey = res.turnEntry?.turnKey || null;
      scheduleGmWorkspaceRender();
      const msg = res.wrappedRound
        ? ("Round " + res.round + " — " + (res.turnEntry?.name || "Next turn") + ".")
        : ("Next turn: " + (res.turnEntry?.name || "") + ".");
      _syncHostTopBarAndFeedback(msg);
      if (res.turnEntry?.kind === "deployable" && res.turnEntry?.autoDetonateOnTurn && res.turnEntry?.combatantId) {
        openGmTimedDeployableDetonationModal(res.turnEntry.combatantId, { trigger: nextBtn });
      }
    }
  });

  let headerViewToggle = null;
  if (isStartedNow && order.length > 0) {
    const viewTargetEntry = inspectedEntry || actingEntry || order[0];
    const activeViewMode = typeof getGmStageViewMode === "function"
      ? getGmStageViewMode(enc, viewTargetEntry)
      : "turn";
    const turnViewBtn = _gmUiEl("button", {
      type: "button",
      id: "gmViewTurnBtn",
      className: "gmStageViewBtn" + (activeViewMode === "turn" ? " is-selected" : ""),
      "aria-pressed": String(activeViewMode === "turn")
    }, "Turn");
    turnViewBtn.addEventListener("click", () => {
      if (typeof setGmStageViewMode === "function") setGmStageViewMode("turn", enc, viewTargetEntry);
    });
    const overviewViewBtn = _gmUiEl("button", {
      type: "button",
      id: "gmViewOverviewBtn",
      className: "gmStageViewBtn" + (activeViewMode === "overview" ? " is-selected" : ""),
      "aria-pressed": String(activeViewMode === "overview")
    }, "Overview");
    overviewViewBtn.addEventListener("click", () => {
      if (typeof setGmStageViewMode === "function") setGmStageViewMode("overview", enc, viewTargetEntry);
    });
    headerViewToggle = _gmUiEl("div", {
      id: "gmHeaderViewToggle",
      className: "gmStageViewToggle gmHeaderViewToggle",
      role: "group",
      "aria-label": "Stage view"
    }, [turnViewBtn, overviewViewBtn]);
  }

  let rosterToggleBtn = null;
  if (isStartedNow) {
    const toggleChildren = [
      rosterDrawerOpen ? "Hide roster" : "Roster"
    ];
    if (!rosterDrawerOpen && stagedWaveCount > 0) {
      toggleChildren.push(_gmUiEl("span", {
        className: "gmRosterToggleBadge",
        "data-staged-waves": String(stagedWaveCount)
      }, stagedWaveCount + (stagedWaveCount === 1 ? " wave" : " waves")));
    }
    rosterToggleBtn = _gmUiEl("button", {
      type: "button",
      id: "gmRosterToggleBtn",
      className: "gmSecondaryBtn gmHeaderBtn gmLifecycleBtn gmRosterToggleBtn" + (rosterDrawerOpen ? " is-open" : ""),
      "aria-expanded": String(rosterDrawerOpen),
      "aria-controls": "gmRosterSlot"
    }, toggleChildren);
    rosterToggleBtn.addEventListener("click", () => {
      toggleGmRosterDrawer(enc.id);
    });
  }

  // Pass 7.17b + 7.17o: Secondary Encounter Utilities tucked inside accessible Encounter ▾ overflow menu
  const hasCombatants = Array.isArray(enc.combatants) && enc.combatants.length > 0;
  const canResetEncounter = Boolean(hasCombatants || isStartedNow || enc.round > 0);
  const inDemoNow = typeof isGmDemoActive === "function" && isGmDemoActive();
  if (_gmResetConfirmEncId && _gmResetConfirmEncId !== enc.id) {
    _gmResetConfirmEncId = null;
  }
  if (!inDemoNow || (_gmDemoResetConfirmEncId && _gmDemoResetConfirmEncId !== enc.id)) {
    _gmDemoResetConfirmEncId = null;
  }
  const resetConfirmOpen = Boolean(canResetEncounter && _gmResetConfirmEncId === enc.id);
  const demoResetConfirmOpen = Boolean(inDemoNow && _gmDemoResetConfirmEncId === enc.id);

  const shortRestAllBtn = _gmUiEl("button", {
    type: "button",
    id: "gmShortRestAllBtn",
    className: "gmMenuItem",
    role: "menuitem",
    disabled: !hasCombatants,
    "aria-label": !hasCombatants ? "Short rest all (add combatants first)" : null
  }, "Short rest all");
  shortRestAllBtn.addEventListener("click", () => {
    setGmEncounterMenuOpen(false);
    if (typeof shortRestGmEncounter !== "function") return;
    _gmResetConfirmEncId = null;
    _gmDemoResetConfirmEncId = null;
    const res = shortRestGmEncounter();
    if (res && res.ok) {
      scheduleGmWorkspaceRender();
      document.getElementById("gmEncounterMenuBtn")?.focus();
      _syncHostTopBarAndFeedback(
        "Short rest applied to " + res.restedCount + (res.restedCount === 1 ? " combatant." : " combatants.")
      );
    }
  });

  const longRestAllBtn = _gmUiEl("button", {
    type: "button",
    id: "gmLongRestAllBtn",
    className: "gmMenuItem",
    role: "menuitem",
    disabled: !hasCombatants,
    "aria-label": !hasCombatants ? "Long rest all (add combatants first)" : null
  }, "Long rest all");
  longRestAllBtn.addEventListener("click", () => {
    setGmEncounterMenuOpen(false);
    if (typeof longRestGmEncounter !== "function") return;
    _gmResetConfirmEncId = null;
    _gmDemoResetConfirmEncId = null;
    const res = longRestGmEncounter();
    if (res && res.ok) {
      scheduleGmWorkspaceRender();
      document.getElementById("gmEncounterMenuBtn")?.focus();
      _syncHostTopBarAndFeedback(
        "Long rest applied to " + res.restedCount + (res.restedCount === 1 ? " combatant." : " combatants.")
      );
    }
  });

  // Pass 7.19: Portable Single-File Encounter JSON Export / Import
  const exportEncBtn = _gmUiEl("button", {
    type: "button",
    id: "gmExportEncounterBtn",
    className: "gmMenuItem",
    role: "menuitem"
  }, "Export encounter");
  exportEncBtn.addEventListener("click", () => {
    setGmEncounterMenuOpen(false);
    triggerGmEncounterExport(enc.id, document.getElementById("gmEncounterMenuBtn"));
  });

  const importEncBtn = _gmUiEl("button", {
    type: "button",
    id: "gmImportEncounterBtn",
    className: "gmMenuItem",
    role: "menuitem"
  }, "Import encounter");
  importEncBtn.addEventListener("click", () => {
    setGmEncounterMenuOpen(false);
    openGmEncounterImportModal(document.getElementById("gmEncounterMenuBtn"));
  });

  const encounterMenuDataGroup = _gmUiEl("div", {
    id: "gmEncounterMenuDataGroup",
    className: "gmMenuGroup",
    role: "group",
    "aria-label": "Encounter data"
  }, [
    _gmUiEl("hr", { className: "gmMenuDivider", role: "separator" }),
    exportEncBtn,
    importEncBtn
  ]);

  const resetEncBtn = _gmUiEl("button", {
    type: "button",
    id: "gmResetEncounterBtn",
    className: "gmMenuItem gmMenuDangerItem",
    role: "menuitem",
    disabled: !canResetEncounter,
    "aria-label": !canResetEncounter ? "Reset encounter (nothing to reset)" : null
  }, "Reset encounter");
  resetEncBtn.addEventListener("click", () => {
    setGmEncounterMenuOpen(false);
    const opening = !resetConfirmOpen;
    _gmDemoResetConfirmEncId = null;
    _gmResetConfirmEncId = opening ? enc.id : null;
    renderGmWorkspace();
    if (opening) {
      document.getElementById("gmResetCancelBtn")?.focus();
    } else {
      document.getElementById("gmEncounterMenuBtn")?.focus();
    }
  });

  const encounterMenuBtn = _gmUiEl("button", {
    type: "button",
    id: "gmEncounterMenuBtn",
    className: "gmSecondaryBtn gmMenuTrigger",
    "aria-haspopup": "menu",
    "aria-expanded": "false",
    "aria-controls": "gmEncounterMenuPanel"
  }, [
    "Encounter ",
    _gmUiEl("span", { className: "gmMenuChevron", "aria-hidden": "true" }, "▾")
  ]);

  // Pass 7.17z.0.7: Chain Next Encounter workflow
  const chainNextBtn = _gmUiEl("button", {
    type: "button",
    id: "gmChainNextEncounterBtn",
    className: "gmMenuItem",
    role: "menuitem",
    disabled: !hasCombatants,
    "aria-label": !hasCombatants ? "Chain Next Encounter (add combatants first)" : null
  }, "Chain Next Encounter\u2026");
  chainNextBtn.addEventListener("click", () => {
    setGmEncounterMenuOpen(false);
    openGmChainEncounterModal(enc.id, document.getElementById("gmEncounterMenuBtn"));
  });

  // Pass 7.20g: Mid-encounter Change side contextual group inside Encounter ▾ menu
  const sideMenuTarget = isStartedNow ? (inspectedEntry || actingEntry || null) : null;
  let encounterMenuSideGroup = null;
  if (sideMenuTarget && (sideMenuTarget.kind === "combatant" || sideMenuTarget.kind === "squad")) {
    const targetSideNow = String(sideMenuTarget.side || "enemy").trim().toLowerCase();
    const targetNameNow = String(sideMenuTarget.name || "Combatant");
    const sideChoices = [
      { id: "party", label: "Party" },
      { id: "ally", label: "Ally" },
      { id: "enemy", label: "Enemy" },
      { id: "neutral", label: "Neutral" }
    ];
    const sideMenuItems = sideChoices.map(s => {
      const isCurrent = targetSideNow === s.id;
      const itemBtn = _gmUiEl("button", {
        type: "button",
        className: "gmMenuItem" + (isCurrent ? " is-selected" : ""),
        role: "menuitem",
        "data-gm-menu-change-side": s.id,
        "aria-pressed": String(isCurrent),
        disabled: isCurrent
      }, "Change side: " + s.label + (isCurrent ? " (Current)" : ""));
      itemBtn.addEventListener("click", () => {
        setGmEncounterMenuOpen(false);
        let res = null;
        if (sideMenuTarget.kind === "squad" && typeof setGmSquadSide === "function") {
          res = setGmSquadSide(sideMenuTarget.squadId, s.id);
        } else if (sideMenuTarget.kind === "combatant" && typeof setGmCombatantSide === "function") {
          res = setGmCombatantSide(sideMenuTarget.combatantId, s.id);
        }
        if (res && res.ok) {
          scheduleGmWorkspaceRender();
          _syncHostTopBarAndFeedback("Changed " + targetNameNow + " side to " + s.label + ".");
        }
      });
      return itemBtn;
    });
    encounterMenuSideGroup = _gmUiEl("div", {
      id: "gmEncounterMenuSideGroup",
      className: "gmMenuGroup",
      role: "group",
      "aria-label": "Change side for " + targetNameNow,
      "data-gm-menu-side-target": sideMenuTarget.turnKey || ""
    }, [
      _gmUiEl("hr", { className: "gmMenuDivider", role: "separator" }),
      ...sideMenuItems
    ]);
  }

  const demoMenuBtn = _gmUiEl("button", {
    type: "button",
    id: "gmMenuDemoEncounterBtn",
    className: "gmMenuItem",
    role: "menuitem"
  }, "Try Demo Encounter");
  demoMenuBtn.addEventListener("click", () => {
    setGmEncounterMenuOpen(false);
    if (inDemoNow) {
      const opening = !demoResetConfirmOpen;
      _gmResetConfirmEncId = null;
      _gmDemoResetConfirmEncId = opening ? enc.id : null;
      renderGmWorkspace();
      if (opening) {
        document.getElementById("gmDemoResetCancelBtn")?.focus();
      } else {
        document.getElementById("gmEncounterMenuBtn")?.focus();
      }
      return;
    }
    if (typeof launchGmDemoEncounter === "function") {
      launchGmDemoEncounter("petranaki-arena", { launchedFrom: "gm-menu", triggerEl: encounterMenuBtn });
    }
  });

  const encounterMenuPanel = _gmUiEl("div", {
    id: "gmEncounterMenuPanel",
    className: "gmEncounterMenuPanel",
    role: "menu",
    "aria-labelledby": "gmEncounterMenuBtn",
    hidden: true
  }, [
    shortRestAllBtn,
    longRestAllBtn,
    chainNextBtn,
    demoMenuBtn,
    encounterMenuSideGroup,
    encounterMenuDataGroup,
    _gmUiEl("hr", { className: "gmMenuDivider", role: "separator" }),
    resetEncBtn
  ]);
  _gmWireEncounterMenuEvents(encounterMenuBtn, encounterMenuPanel);

  const encounterMenuWrap = _gmUiEl("div", { className: "gmHeaderMenuWrap" }, [
    encounterMenuBtn,
    encounterMenuPanel
  ]);

  // Pass 7.20i.1: Inline acting indicator in .gmHeaderIdentity (replaces stacked #gmStatusStrip)
  const actingInlinePill = isStartedNow && actingEntry
    ? _gmUiEl("span", {
        id: "gmActingBadge",
        className: "gmStatusPill is-acting is-compact"
      }, [
        _gmUiEl("span", { className: "gmStatusPillLabel" }, "Acting"),
        _gmUiEl("span", { className: "gmStatusPillValue" }, actingEntry.name)
      ])
    : null;

  let resetConfirmBar = null;
  if (resetConfirmOpen) {
    const confirmResetBtn = _gmUiEl("button", {
      type: "button",
      id: "gmResetConfirmBtn",
      className: "gmMiniBtn gmDangerBtn is-solid"
    }, "Confirm reset");
    confirmResetBtn.addEventListener("click", () => {
      if (typeof resetGmEncounter !== "function") return;
      _gmResetConfirmEncId = null;
      _gmDemoResetConfirmEncId = null;
      const res = resetGmEncounter();
      if (res && res.ok) {
        delete _gmPrepPreviewTurnKeyByEncounter[enc.id];
        _gmInspectedTurnKey = null;
        scheduleGmWorkspaceRender();
        _syncHostTopBarAndFeedback("Reset encounter " + enc.name + ".");
      }
    });

    const cancelResetBtn = _gmUiEl("button", {
      type: "button",
      id: "gmResetCancelBtn",
      className: "gmMiniBtn"
    }, "Cancel");
    cancelResetBtn.addEventListener("click", () => {
      _gmResetConfirmEncId = null;
      renderGmWorkspace();
      document.getElementById("gmEncounterMenuBtn")?.focus();
    });

    resetConfirmBar = _gmUiEl("div", {
      id: "gmResetConfirmBar",
      className: "gmResetConfirmBar",
      role: "region",
      "aria-label": "Confirm encounter reset"
    }, [
      _gmUiEl("span", { className: "gmResetConfirmText" },
        "Reset round, turns, initiative, HP, resources, conditions, effects, defeated status, and waves?"),
      _gmUiEl("div", { className: "gmResetConfirmActions" }, [confirmResetBtn, cancelResetBtn])
    ]);
  }

  let demoResetConfirmBar = null;
  if (demoResetConfirmOpen) {
    const confirmDemoResetBtn = _gmUiEl("button", {
      type: "button",
      id: "gmDemoResetConfirmBtn",
      className: "gmMiniBtn gmDangerBtn is-solid"
    }, "Reset demo");
    confirmDemoResetBtn.addEventListener("click", () => {
      _gmDemoResetConfirmEncId = null;
      if (typeof resetActiveGmDemoEncounter === "function") {
        resetActiveGmDemoEncounter();
        _syncHostTopBarAndFeedback("Reset demo encounter.");
      }
    });

    const cancelDemoResetBtn = _gmUiEl("button", {
      type: "button",
      id: "gmDemoResetCancelBtn",
      className: "gmMiniBtn"
    }, "Cancel");
    cancelDemoResetBtn.addEventListener("click", () => {
      _gmDemoResetConfirmEncId = null;
      renderGmWorkspace();
      document.getElementById("gmEncounterMenuBtn")?.focus();
    });

    demoResetConfirmBar = _gmUiEl("div", {
      id: "gmDemoResetConfirmBar",
      className: "gmResetConfirmBar",
      role: "region",
      "aria-label": "Confirm demo encounter reset"
    }, [
      _gmUiEl("span", { className: "gmResetConfirmText" },
        "Reset the active demo encounter and discard your current demo changes?"),
      _gmUiEl("div", { className: "gmResetConfirmActions" }, [confirmDemoResetBtn, cancelDemoResetBtn])
    ]);
  }

  const logOpen = isGmCombatLogOpen(enc);
  const logCount = Array.isArray(enc.combatLog) ? enc.combatLog.length : 0;
  const combatLogBtn = _gmUiEl("button", {
    type: "button",
    id: "gmCombatLogBtn",
    className: "gmSecondaryBtn gmLifecycleBtn gmCombatLogBtn" + (logOpen ? " is-open" : ""),
    "aria-expanded": String(logOpen),
    "aria-controls": "gmCombatLogDrawer"
  }, logCount > 0 ? ("Log (" + logCount + ")") : "Log");
  combatLogBtn.addEventListener("click", () => {
    setGmCombatLogOpen(!logOpen, enc.id);
  });

  const shell = _ensureGmWorkspaceShell(_gmHostEl);
  if (!shell) return;

  // Update persistent Header Panel in place (Pass 7.20i.1: 1 slim Encounter Header)
  shell.headerPanel.setAttribute("data-encounter-phase", isStartedNow ? "active" : "prep");
  const headerChildren = [
    _gmUiEl("div", { className: "gmHeaderTop" }, [
      _gmUiEl("div", { className: "gmHeaderIdentity" }, [
        _gmUiEl("h2", { id: "gmEncounterTitle", className: "gmEncounterTitle" }, enc.name),
        _gmUiEl("span", {
          id: "gmRoundBadge",
          className: "gmRoundBadge" + (isStartedNow && enc.round > 0 ? " is-active" : "")
        }, roundLabel),
        actingInlinePill,
        !isStartedNow ? _gmUiEl("span", { id: "gmHeaderMeta", className: "gmHeaderMeta" }, metaSummary) : null
      ]),
      _gmUiEl("div", { className: "gmTurnControls" }, [prevBtn, nextBtn, headerViewToggle, rosterToggleBtn, combatLogBtn, encounterMenuWrap])
    ])
  ];
  if (resetConfirmBar) headerChildren.push(resetConfirmBar);
  if (demoResetConfirmBar) headerChildren.push(demoResetConfirmBar);
  shell.headerPanel.replaceChildren(...headerChildren);

  const existingDemoBanner = _gmHostEl.querySelector("#gmDemoBanner");
  if (inDemoNow) {
    _gmHostEl.dataset.gmDemoActive = "true";
    const demoResetBtn = _gmUiEl("button", {
      type: "button",
      id: "gmDemoResetBtn",
      className: "showcaseDemoBarBtn"
    }, "Reset Demo");
    demoResetBtn.addEventListener("click", () => {
      _gmDemoResetConfirmEncId = null;
      if (typeof resetActiveGmDemoEncounter === "function") {
        resetActiveGmDemoEncounter();
        _syncHostTopBarAndFeedback("Reset demo encounter.");
      }
    });
    const demoBackBtn = _gmUiEl("button", {
      type: "button",
      id: "gmDemoBackBtn",
      className: "showcaseDemoBarBtn showcaseDemoBarBtn--primary"
    }, "← Back to Showcase");
    demoBackBtn.addEventListener("click", () => {
      _gmDemoResetConfirmEncId = null;
      if (typeof exitActiveGmDemoEncounter === "function") {
        exitActiveGmDemoEncounter({ returnToShowcase: true });
      }
    });
    const demoBanner = _gmUiEl("div", {
      id: "gmDemoBanner",
      className: "showcaseDemoBar",
      role: "region",
      "aria-label": "Demo encounter notice"
    }, [
      _gmUiEl("div", { className: "showcaseDemoBarInfo" }, [
        _gmUiEl("span", { className: "showcaseDemoBarLabel" }, "Demo Encounter — changes are not saved")
      ]),
      _gmUiEl("div", { className: "showcaseDemoBarActions" }, [demoResetBtn, demoBackBtn])
    ]);
    if (existingDemoBanner) existingDemoBanner.replaceWith(demoBanner);
    else _gmHostEl.insertBefore(demoBanner, shell.headerPanel);
  } else {
    if (existingDemoBanner) existingDemoBanner.remove();
    if (_gmHostEl.dataset.gmDemoActive === "true") {
      delete _gmHostEl.dataset.gmDemoActive;
      if (typeof _restoreShowcasePriorAppearance === "function") _restoreShowcasePriorAppearance();
    }
  }

  // Pass 7.17s: While !enc.started (Pre-Combat Prep), hide #gmInitiativeRail & #gmStageContent by default;
  // clicking any .gmRosterNameBtn opens #gmStageContent in Prep Preview mode with 1-click Close preview.
  const prepPreviewTurnKey = !isStartedNow ? getGmPrepPreviewTurnKey(enc) : null;
  const prepPreviewEntry = prepPreviewTurnKey ? (order.find(e => e.turnKey === prepPreviewTurnKey) || null) : null;
  const isPrepPreviewOpen = Boolean(!isStartedNow && prepPreviewEntry);

  // Update persistent Initiative Rail in place
  shell.railAside.setAttribute("data-encounter-phase", isStartedNow ? "active" : "prep");
  shell.railAside.hidden = !isStartedNow;
  shell.railCountEl.textContent = order.length + (order.length === 1 ? " turn" : " turns");
  if (!order.length) {
    shell.railList.replaceChildren(_gmUiEl("p", { className: "gmRailEmpty" }, "No active combatants yet."));
  } else {
    const railItems = [];
    for (const entry of order) {
      railItems.push(_renderGmRailItem(enc, entry, actingTurnKey, inspectingTurnKey));
    }
    shell.railList.replaceChildren(...railItems);
  }

  // Update persistent Layout & Main Pane attributes in place
  shell.layout.className = "gmLayout" + (!isStartedNow ? " is-prep" : "") + (isPrepPreviewOpen ? " has-prep-preview" : "");
  shell.layout.setAttribute("data-encounter-phase", isStartedNow ? "active" : "prep");
  shell.layout.setAttribute("data-prep-preview", isPrepPreviewOpen ? "open" : "closed");

  const mainPane = shell.mainPane;
  mainPane.className = "panel gmMainPane" + (isPrepPreviewOpen ? " is-prep-preview" : "");
  mainPane.setAttribute("data-encounter-phase", isStartedNow ? "active" : "prep");

  // Pass 7.20h: Skip rendering closed Combat Log drawer
  const existingLogDrawer = mainPane.querySelector("#gmCombatLogDrawer");
  if (logOpen) {
    const combatLogDrawerNode = renderGmCombatLogDrawer(enc);
    if (combatLogDrawerNode) {
      if (existingLogDrawer) existingLogDrawer.replaceWith(combatLogDrawerNode);
      else mainPane.insertBefore(combatLogDrawerNode, shell.offTurnSlot);
    }
  } else {
    _gmRenderMetrics.logSkippedCount++;
    if (existingLogDrawer) existingLogDrawer.remove();
  }

  const offTurnSlot = shell.offTurnSlot;
  const bannerSlot = shell.bannerSlot;
  const rosterSlot = shell.rosterSlot;
  const stageEl = shell.stageEl;

  const ctx = {
    encounter: enc,
    order,
    actingEntry,
    inspectedEntry: isPrepPreviewOpen ? prepPreviewEntry : inspectedEntry,
    isDivergent,
    isPrepPreview: isPrepPreviewOpen
  };
  offTurnSlot.replaceChildren();
  const hasOffTurn = isStartedNow ? renderGmOffTurnInterruptStrip(offTurnSlot, ctx) : false;
  offTurnSlot.hidden = !hasOffTurn;

  bannerSlot.replaceChildren();
  const hasPruneNotice = renderGmPruneNoticeBanner(bannerSlot, ctx);
  const hasWaveDeployNotice = renderGmWaveDeployNoticeBanner(bannerSlot, ctx);
  const hasRestTriggerNotice = renderGmRestTriggerBanner(bannerSlot, ctx);
  const hasTurnBanner = renderGmTurnBoundaryBanner(bannerSlot, ctx);
  bannerSlot.hidden = !(hasPruneNotice || hasWaveDeployNotice || hasRestTriggerNotice || hasTurnBanner);
  if (typeof _gmPaneRenderers.banner === "function") {
    bannerSlot.hidden = false;
    _gmPaneRenderers.banner(bannerSlot, ctx);
  }

  // Pass 7.20h: Skip rendering collapsed Roster drawer (!isStartedNow || rosterDrawerOpen)
  if (typeof _gmPaneRenderers.roster === "function") {
    if (!isStartedNow || rosterDrawerOpen) {
      _gmPaneRenderers.roster(rosterSlot, ctx);
      if (isStartedNow) {
        const closeDrawerBtn = _gmUiEl("button", {
          type: "button",
          id: "gmRosterDrawerCloseBtn",
          className: "gmSecondaryBtn gmLifecycleBtn"
        }, "Hide roster");
        closeDrawerBtn.addEventListener("click", () => {
          setGmRosterDrawerOpen(false, enc.id);
        });
        const drawerBar = _gmUiEl("div", {
          id: "gmRosterDrawerBar",
          className: "gmRosterDrawerBar"
        }, [
          _gmUiEl("div", { className: "gmRosterDrawerTitleWrap" }, [
            _gmUiEl("h3", { className: "gmRosterDrawerTitle" }, "Roster & Setup"),
            _gmUiEl("span", { className: "gmRosterDrawerHint" }, "Switch encounters, deploy waves, check difficulty, or add reinforcements")
          ]),
          closeDrawerBtn
        ]);
        rosterSlot.prepend(drawerBar);
        rosterSlot.hidden = false;
        rosterSlot.setAttribute("data-roster-state", "drawer-open");
      } else {
        rosterSlot.hidden = false;
        rosterSlot.setAttribute("data-roster-state", "pre-combat");
      }
    } else {
      _gmRenderMetrics.rosterSkippedCount++;
      rosterSlot.hidden = true;
      rosterSlot.setAttribute("data-roster-state", "collapsed");
    }
  }

  if (stageEl) {
    // Clear transient banners/bars before stage render while preserving persistent play surface hosts
    const staleDiverge = stageEl.querySelector("#gmDivergeNotice");
    if (staleDiverge) staleDiverge.remove();
    const stalePrepBar = stageEl.querySelector("#gmPrepPreviewBar");
    if (stalePrepBar) stalePrepBar.remove();

    if (!isStartedNow && !isPrepPreviewOpen) {
      stageEl.hidden = true;
      stageEl.classList.remove("is-prep-preview");
      stageEl.setAttribute("data-stage-mode", "hidden-prep");
      stageEl.replaceChildren();
    } else {
      stageEl.hidden = false;
      stageEl.setAttribute("data-stage-mode", isPrepPreviewOpen ? "prep-preview" : "active");
      stageEl.classList.toggle("is-prep-preview", isPrepPreviewOpen);
      if (!isPrepPreviewOpen && ctx.inspectedEntry && ctx.inspectedEntry.kind === "lair") {
        renderGmLairTurnPanel(stageEl, ctx);
      } else if (!isPrepPreviewOpen && ctx.inspectedEntry && ctx.inspectedEntry.kind === "deployable") {
        renderGmTimedDeployableTurnPanel(stageEl, ctx);
      } else if (typeof _gmPaneRenderers.stage === "function") {
        const activeStageMode = typeof getGmStageViewMode === "function"
          ? getGmStageViewMode(enc, inspectedEntry || actingEntry)
          : "turn";
        if (!isPrepPreviewOpen && activeStageMode !== "overview" && isDivergent && actingEntry && inspectedEntry) {
          stageEl.prepend(_buildGmDivergeNotice(enc, actingEntry, inspectedEntry));
        }
        _gmPaneRenderers.stage(stageEl, ctx);
        if (!isPrepPreviewOpen) {
          _gmEnhanceStageWithQolControls(stageEl, enc, ctx);
        }
      } else {
        const fallbackSummary = _renderGmStageSummary(enc, order, actingEntry, isPrepPreviewOpen ? prepPreviewEntry : inspectedEntry);
        stageEl.replaceChildren(...Array.from(fallbackSummary.childNodes));
      }
      if (isPrepPreviewOpen) {
        const existingViewBar = stageEl.querySelector("#gmStageViewBar");
        if (existingViewBar) existingViewBar.remove();
        const closePreviewBtn = _gmUiEl("button", {
          type: "button",
          id: "gmClosePrepPreviewBtn",
          className: "gmPrepPreviewCloseBtn",
          "aria-label": "Close preview"
        }, [createDialogCloseIcon()]);
        closePreviewBtn.addEventListener("click", () => {
          closeGmPrepPreview({ restoreFocus: true });
        });
        const previewBar = _gmUiEl("div", {
          id: "gmPrepPreviewBar",
          className: "gmPrepPreviewBar",
          role: "region",
          "aria-label": "Combatant preview"
        }, [
          _gmUiEl("div", { className: "gmPrepPreviewTitleWrap" }, [
            _gmUiEl("span", { className: "gmPrepPreviewBadge" }, "Prep preview"),
            _gmUiEl("span", { className: "gmPrepPreviewName" }, prepPreviewEntry.name)
          ]),
          closePreviewBtn
        ]);
        stageEl.prepend(previewBar);
      }
    }
  }

  syncFactionWatermark();

  _syncHostTopBarAndFeedback();
  _gmRestoreFocusKey(focusKey);
}

function mountGmWorkspace(hostEl) {
  _gmHostEl = hostEl || document.getElementById("gmWorkspace");
  if (!_gmHostEl) return;
  if (!_gmUnsubscribe && typeof subscribeGmState === "function") {
    _gmUnsubscribe = subscribeGmState(() => {
      if (typeof _gmSuppressAutoWorkspaceRender !== "undefined" && _gmSuppressAutoWorkspaceRender > 0) return;
      if (_gmHostEl && !_gmHostEl.hidden) {
        scheduleGmWorkspaceRender();
      }
    });
  }
  const activeEnc = typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null;
  if (activeEnc) _gmHydrateActiveEncounterCatalogs(activeEnc);
  renderGmWorkspace();
  if (typeof applyLiveCompanionGrantTraits !== "function" && typeof loadLazyScript === "function") {
    loadLazyScript("application/companions.js").then(() => {
      if (_gmHostEl && !_gmHostEl.hidden) scheduleGmWorkspaceRender();
    }).catch(() => {});
  }
}


/* ---------- Pass 7.18 / 7.17z.0.4: Zero-Bridge Full Sheet Mounting & Reload-Safe Return Breadcrumb ---------- */

const _GM_RETURN_STORAGE_KEY = "sw5e-character-viewer:gm-return:v1";
let _gmReturnFallbackMem = null;

function _gmReadReturnCtx() {
  if (typeof getGmReturnBreadcrumb === "function") {
    return getGmReturnBreadcrumb();
  }
  try {
    if (typeof sessionStorage !== "undefined" && typeof sessionStorage.getItem === "function") {
      const raw = sessionStorage.getItem(_GM_RETURN_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && parsed.encounterId) return parsed;
      }
    }
  } catch {}
  return _gmReturnFallbackMem ? Object.assign({}, _gmReturnFallbackMem) : null;
}

function _gmWriteReturnCtx(ctx) {
  if (typeof setGmReturnBreadcrumb === "function") {
    return setGmReturnBreadcrumb(ctx);
  }
  _gmReturnFallbackMem = ctx ? Object.assign({}, ctx) : null;
  const skipStorage = Boolean((ctx && ctx.isDemoEphemeral) || (typeof isGmDemoActive === "function" && isGmDemoActive()));
  if (!skipStorage) {
    try {
      if (typeof sessionStorage !== "undefined" && typeof sessionStorage.setItem === "function") {
        if (ctx) sessionStorage.setItem(_GM_RETURN_STORAGE_KEY, JSON.stringify(ctx));
        else sessionStorage.removeItem(_GM_RETURN_STORAGE_KEY);
      }
    } catch {}
  }
  return _gmReturnFallbackMem ? Object.assign({}, _gmReturnFallbackMem) : null;
}

function _gmClearReturnCtx() {
  if (typeof clearGmReturnBreadcrumb === "function") {
    clearGmReturnBreadcrumb();
    return;
  }
  const skipStorage = Boolean((_gmReturnFallbackMem && _gmReturnFallbackMem.isDemoEphemeral) || (typeof isGmDemoActive === "function" && isGmDemoActive()));
  _gmReturnFallbackMem = null;
  if (!skipStorage) {
    try {
      if (typeof sessionStorage !== "undefined" && typeof sessionStorage.removeItem === "function") {
        sessionStorage.removeItem(_GM_RETURN_STORAGE_KEY);
      }
    } catch {}
  }
}

function canOpenGmCombatantFullSheet(combatantOrId, encounter = null) {
  const enc = encounter || (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  const cmb = typeof combatantOrId === "string"
    ? (enc && Array.isArray(enc.combatants) ? enc.combatants.find(c => c && c.id === combatantOrId) : null)
    : combatantOrId;
  if (!cmb || typeof cmb !== "object") {
    return { ok: false, kind: "none", reason: "Combatant not found" };
  }
  const kind = String(cmb.kind || "").toLowerCase();
  if (kind === "placeholder") {
    return {
      ok: false,
      kind: "none",
      reason: "Placeholder combatants have no linked character sheet or statblock"
    };
  }

  const actor = typeof resolveCombatantActor === "function" ? resolveCombatantActor(cmb) : null;
  if (kind === "linked-pc") {
    if (actor && actor.slot && actor.slot.id) {
      return { ok: true, kind: "linked-pc", slotId: actor.slot.id, detached: false };
    }
    if (actor && actor.profile && actor.session) {
      return { ok: true, kind: "linked-pc", slotId: null, detached: true };
    }
    return { ok: false, kind: "none", reason: "Linked character slot not found" };
  }
  if (kind === "linked-companion") {
    if (actor && actor.companion && actor.profile) {
      return {
        ok: true,
        kind: "linked-companion",
        slotId: actor.slot?.id || cmb.slotId || null,
        companionId: cmb.companionId || actor.companion.id || null,
        detached: Boolean(actor.detached)
      };
    }
    return { ok: false, kind: "none", reason: "Linked companion not found" };
  }
  if (kind === "statblock") {
    if ((actor && actor.profile && actor.session) || cmb.statblockId || cmb.customStatblock) {
      return {
        ok: true,
        kind: "statblock",
        statblockId: cmb.statblockId || actor?.profile?.statblock?.id || cmb.customStatblock?.id || null
      };
    }
    return { ok: false, kind: "none", reason: "Statblock source not available" };
  }
  return {
    ok: false,
    kind: "none",
    reason: "Placeholder combatants have no linked character sheet or statblock"
  };
}

function getGmFullSheetBridgeState() {
  return _gmReadReturnCtx();
}

function clearGmFullSheetBridge() {
  _gmClearReturnCtx();
}

function openGmCombatantFullSheet(combatantId, opts = {}) {
  const enc = opts.encounter || (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  if (!enc || !combatantId) {
    return Promise.resolve({ ok: false, reason: "No active encounter" });
  }
  const cmb = (Array.isArray(enc.combatants) ? enc.combatants : []).find(c => c && c.id === combatantId);
  const elig = canOpenGmCombatantFullSheet(cmb, enc);
  if (!elig.ok) {
    return Promise.resolve({ ok: false, reason: elig.reason || "Cannot open full sheet" });
  }

  const order = typeof buildGmTurnOrder === "function" ? buildGmTurnOrder(enc) : [];
  const cmbTurnKey = _gmResolveTurnKeyForCombatant(enc, cmb.id);
  const currentInspectedKey = getGmInspectedTurnKey(enc) || cmbTurnKey;
  const actingEntry = enc.started && enc.activeTurnKey
    ? (order.find(e => e.turnKey === enc.activeTurnKey) || null)
    : null;
  const inspectedEntry = currentInspectedKey
    ? (order.find(e => e.turnKey === currentInspectedKey) || null)
    : null;
  const stageViewMode = typeof getGmStageViewMode === "function" && inspectedEntry
    ? getGmStageViewMode(enc, inspectedEntry)
    : null;

  const returnCtx = {
    encounterId: enc.id,
    encounterName: String(enc.name || "Encounter"),
    round: Number(enc.round) || 0,
    started: Boolean(enc.started),
    activeTurnKey: enc.activeTurnKey || null,
    actingTurnName: actingEntry ? actingEntry.name : "",
    inspectedTurnKey: currentInspectedKey || null,
    inspectedTurnName: inspectedEntry ? inspectedEntry.name : cmb.name,
    prepPreviewTurnKey: !enc.started ? getGmPrepPreviewTurnKey(enc) : null,
    rosterDrawerOpen: isGmRosterDrawerOpen(enc),
    stageViewMode,
    combatantId: cmb.id,
    combatantName: String(cmb.name || "Combatant"),
    combatantKind: cmb.kind,
    squadId: cmb.squadId || null,
    slotId: elig.slotId || null,
    companionId: elig.companionId || cmb.companionId || null,
    ephemeral: false,
    isDemoEphemeral: typeof isGmDemoActive === "function" && isGmDemoActive(),
    prevActiveSlotId: null,
    openedAt: Date.now()
  };

  const inDemo = Boolean(returnCtx.isDemoEphemeral);
  const deps = [];
  if (inDemo && elig.kind === "linked-pc" && typeof ensureLazyCatalogs === "function") {
    deps.push(ensureLazyCatalogs(["classes", "classOptions", "combatOptions", "archetypes", "species", "backgrounds", "equipment", "powers", "feats"]));
  }
  if (elig.kind === "statblock" || elig.kind === "linked-companion") {
    if (cmb.statblockId && typeof SW5E_STATBLOCKS === "undefined" && typeof ensureLazyCatalogs === "function") {
      deps.push(ensureLazyCatalogs(["statblocks", "powers"]));
    } else if (typeof SW5E_POWERS === "undefined" && typeof ensureLazyCatalogs === "function") {
      deps.push(ensureLazyCatalogs(["powers"]));
    }
    if (typeof statblockToCharacter !== "function" && typeof loadLazyScript === "function") {
      deps.push(loadLazyScript("application/importers/statblock-importer.js"));
    }
    if (typeof renderStatblockSheet !== "function" && typeof loadLazyScript === "function") {
      deps.push(loadLazyScript("application/statblock-sheet.js"));
    }
  }

  return Promise.all(deps).then(() => {
    if (typeof mountGmFullSheetCharacter !== "function") {
      return { ok: false, reason: "Sheet host unavailable" };
    }

    const actor = typeof resolveCombatantActor === "function" ? resolveCombatantActor(cmb) : null;
    let mountSpec = null;

    if (elig.kind === "linked-pc" && elig.slotId && !elig.detached) {
      mountSpec = { slotId: elig.slotId };
    } else if (elig.kind === "linked-companion" && actor && actor.profile && actor.session && !actor.detached && actor.slot && actor.companion) {
      mountSpec = {
        character: { profile: actor.profile, session: actor.session },
        mountedActorTarget: {
          kind: "linked-companion",
          encounterId: enc.id,
          combatantId: cmb.id,
          slotId: actor.slot.id,
          companionId: actor.companion.id
        }
      };
    } else if (actor && actor.profile && actor.session) {
      mountSpec = {
        character: { profile: actor.profile, session: actor.session },
        mountedActorTarget: {
          kind: elig.kind === "statblock" ? "statblock" : "detached",
          encounterId: enc.id,
          combatantId: cmb.id
        }
      };
    }

    if (!mountSpec) {
      return { ok: false, reason: "Unable to resolve actor for combatant" };
    }
    if (inDemo && mountSpec.mountedActorTarget && typeof buildGmDemoFullSheetTarget === "function") {
      mountSpec.mountedActorTarget = buildGmDemoFullSheetTarget(enc, cmb, mountSpec.mountedActorTarget);
    }

    const mounted = mountGmFullSheetCharacter(mountSpec);
    if (!mounted || !mounted.ok) {
      return { ok: false, reason: mounted?.reason || "Unable to open full sheet" };
    }

    returnCtx.ephemeral = Boolean(mounted.ephemeral);
    returnCtx.prevActiveSlotId = mounted.prevActiveSlotId || null;
    _gmWriteReturnCtx(returnCtx);

    const p = setAppMode("player");
    return Promise.resolve(p).then(() => {
      if (typeof window !== "undefined" && typeof window.scrollTo === "function") {
        window.scrollTo({ top: 0, behavior: "auto" });
      }
      showGmWorkspaceNotice("Opened full sheet for " + cmb.name + ".");
      return { ok: true, combatantId: cmb.id, encounterId: enc.id };
    });
  });
}

function applyGmReturnBreadcrumbOnGmLoad(ctx) {
  if (!ctx || typeof ctx !== "object") return null;
  _gmClearReturnCtx();
  restorePlayerSheetAfterGmBridge(ctx);
  const enc = typeof getGmEncounterById === "function"
    ? getGmEncounterById(ctx.encounterId)
    : (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);

  if (enc) {
    const curActive = typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null;
    if ((!curActive || curActive.id !== enc.id) && typeof switchGmEncounter === "function") {
      switchGmEncounter(enc.id, { notice: "" });
    }
    if (ctx.inspectedTurnKey) {
      _gmInspectedTurnKey = ctx.inspectedTurnKey;
      const primaryId = _gmResolvePrimaryCombatantIdForTurnKey(enc, ctx.inspectedTurnKey);
      _persistGmInspectingSilently(enc, primaryId);
    }
    if (enc.started) {
      _gmRosterDrawerOpenByEncounter[enc.id] = Boolean(ctx.rosterDrawerOpen);
    } else if (ctx.prepPreviewTurnKey) {
      _gmPrepPreviewTurnKeyByEncounter[enc.id] = ctx.prepPreviewTurnKey;
    }
    if (ctx.stageViewMode && typeof setGmStageViewMode === "function") {
      const order = typeof buildGmTurnOrder === "function" ? buildGmTurnOrder(enc) : [];
      const targetEntry = ctx.inspectedTurnKey ? order.find(e => e.turnKey === ctx.inspectedTurnKey) : null;
      setGmStageViewMode(ctx.stageViewMode, enc, targetEntry, { render: false });
    }
  }
  return enc;
}

function returnToGmEncounterFromFullSheet() {
  const ctx = _gmReadReturnCtx();
  if (!ctx) {
    return setAppMode("gm");
  }

  applyGmReturnBreadcrumbOnGmLoad(ctx);

  const p = setAppMode("gm");
  return Promise.resolve(p).then(() => {
    _syncHostTopBarAndFeedback("Returned to " + ctx.encounterName + ".");
    const restoreBtn = document.getElementById("gmOpenFullSheetBtn") || document.getElementById("gmNextTurnBtn");
    if (restoreBtn && !restoreBtn.disabled && typeof restoreBtn.focus === "function") {
      restoreBtn.focus({ preventScroll: true });
    }
    return { ok: true, encounterId: ctx.encounterId };
  });
}

function createGmOpenFullSheetButton(combatant, encounter = null, opts = {}) {
  if (!combatant || typeof combatant !== "object") return null;
  const elig = canOpenGmCombatantFullSheet(combatant, encounter);
  if (!elig.ok && opts.hideIfUnavailable) return null;

  const isCompact = Boolean(opts.compact);
  const label = opts.label || (isCompact ? "Full sheet" : "Open Full Sheet");
  const attrs = {
    type: "button",
    id: opts.id || null,
    className: opts.className || (isCompact ? "gmOvSheetBtn" : "gmSecondaryBtn gmOpenSheetBtn"),
    "data-gm-open-sheet": combatant.id,
    disabled: !elig.ok,
    "aria-label": !elig.ok ? (label + " (" + (elig.reason || "No linked character sheet or statblock") + ")") : (isCompact ? ("Open full sheet for " + (combatant.name || "combatant")) : null)
  };
  const btn = _gmUiEl("button", attrs, label);
  if (elig.ok) {
    btn.addEventListener("click", ev => {
      ev.stopPropagation();
      openGmCombatantFullSheet(combatant.id, { encounter });
    });
  }
  return btn;
}

/* ---------- Pass 7.19: Portable Single-File Encounter JSON Export & Import UI ---------- */

function _gmCreateCloseCrossSvg() {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "dialogCloseIcon");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("width", "16");
  svg.setAttribute("height", "16");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", "M4 4L12 12M12 4L4 12");
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.8");
  path.setAttribute("stroke-linecap", "round");
  svg.appendChild(path);
  return svg;
}

function triggerGmEncounterExport(encounterId = null, returnFocusEl = null) {
  if (typeof exportGmEncounterJSON !== "function") return null;
  const enc = encounterId && typeof getGmEncounterById === "function"
    ? getGmEncounterById(encounterId)
    : (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  if (!enc) return null;
  const json = exportGmEncounterJSON(enc.id);
  if (!json) return null;
  const filename = typeof buildGmEncounterExportFilename === "function"
    ? buildGmEncounterExportFilename(enc)
    : "sw5e-encounter.json";

  if (typeof Blob !== "undefined" && typeof URL !== "undefined" && typeof URL.createObjectURL === "function" && typeof document !== "undefined") {
    try {
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => { try { URL.revokeObjectURL(url); } catch {} }, 0);
    } catch {}
  }

  _syncHostTopBarAndFeedback("Exported encounter " + enc.name + " (" + filename + ").");
  if (returnFocusEl && typeof returnFocusEl.focus === "function" && !returnFocusEl.disabled) {
    returnFocusEl.focus();
  }
  return { filename, json };
}

function _ensureGmEncounterImportDialog() {
  if (typeof document === "undefined") return null;
  let dlg = document.getElementById("gmEncounterImportModal");
  if (dlg) return dlg;

  const closeBtn = _gmUiEl("button", {
    type: "button",
    id: "gmEncounterImportCloseBtn",
    className: "dialogClose",
    "aria-label": "Close import encounter dialog"
  });
  closeBtn.appendChild(_gmCreateCloseCrossSvg());

  const header = _gmUiEl("header", { className: "top dialogHeader" }, [
    _gmUiEl("h2", { id: "gmEncounterImportTitle" }, "Import encounter JSON"),
    closeBtn
  ]);

  const fileInput = _gmUiEl("input", {
    type: "file",
    id: "gmEncounterImportFile",
    className: "gmImportFileInput",
    accept: ".json,application/json",
    "aria-label": "Choose encounter JSON file"
  });

  const textArea = _gmUiEl("textarea", {
    id: "gmEncounterImportText",
    className: "gmImportTextarea",
    rows: "6",
    placeholder: "Or paste exported SW5e encounter JSON here...",
    "aria-label": "Paste encounter JSON"
  });

  const errorBox = _gmUiEl("div", {
    id: "gmEncounterImportError",
    className: "gmImportError",
    role: "alert",
    hidden: true
  });

  const previewBox = _gmUiEl("div", {
    id: "gmEncounterImportPreview",
    className: "gmImportPreview",
    hidden: true
  });

  const modeNewBtn = _gmUiEl("button", {
    type: "button",
    id: "gmImportModeNewBtn",
    className: "gmImportModeBtn is-selected",
    "data-import-mode": "new",
    "aria-pressed": "true"
  }, "Import as new encounter");

  const modeReplaceBtn = _gmUiEl("button", {
    type: "button",
    id: "gmImportModeReplaceBtn",
    className: "gmImportModeBtn",
    "data-import-mode": "replace",
    "aria-pressed": "false"
  }, "Replace current encounter");

  const modeWrap = _gmUiEl("div", {
    id: "gmEncounterImportModeGroup",
    className: "gmImportModeWrap",
    hidden: true
  }, [
    _gmUiEl("span", { className: "gmImportFieldLabel" }, "Restore mode"),
    _gmUiEl("div", {
      className: "gmImportModeGroup",
      role: "group",
      "aria-label": "Encounter import mode"
    }, [modeNewBtn, modeReplaceBtn]),
    _gmUiEl("p", { id: "gmImportModeHint", className: "gmImportHint" },
      "Adds this encounter alongside your existing encounters and registers new characters or custom statblocks in your Library (1-click Undo).")
  ]);

  const body = _gmUiEl("div", { className: "dialogBody gmImportDialogBody" }, [
    _gmUiEl("div", { className: "gmImportField" }, [
      _gmUiEl("label", { className: "gmImportFieldLabel", for: "gmEncounterImportFile" }, "Encounter JSON file"),
      fileInput
    ]),
    _gmUiEl("div", { className: "gmImportField" }, [
      _gmUiEl("label", { className: "gmImportFieldLabel", for: "gmEncounterImportText" }, "Paste encounter JSON"),
      textArea
    ]),
    errorBox,
    previewBox,
    modeWrap
  ]);

  const cancelBtn = _gmUiEl("button", {
    type: "button",
    id: "gmEncounterImportCancelBtn",
    className: "gmSecondaryBtn"
  }, "Cancel");

  const confirmBtn = _gmUiEl("button", {
    type: "button",
    id: "gmEncounterImportConfirmBtn",
    className: "gmPrimaryBtn",
    disabled: true
  }, "Import encounter");

  const footer = _gmUiEl("footer", { className: "dialogFooter gmImportDialogFooter" }, [
    cancelBtn,
    confirmBtn
  ]);

  dlg = _gmUiEl("dialog", {
    id: "gmEncounterImportModal",
    className: "sheetDialog modalReading gmEncounterImportDialog",
    "aria-labelledby": "gmEncounterImportTitle"
  }, [header, body, footer]);

  let _state = {
    parsed: null,
    mode: "new",
    libraryDecisions: {},
    returnFocusEl: null
  };

  function _getEffectiveLibraryDecision(entry) {
    const rawDec = _state.libraryDecisions && _state.libraryDecisions[entry.key];
    let action = entry.defaultAction;
    let targetSlotId = entry.matchedSlotId || (entry.candidates && entry.candidates[0]?.slotId) || null;
    if (typeof rawDec === "string" && rawDec.trim()) {
      action = rawDec.trim().toLowerCase();
    } else if (rawDec && typeof rawDec === "object") {
      if (typeof rawDec.action === "string" && rawDec.action.trim()) {
        action = rawDec.action.trim().toLowerCase();
      }
      if (typeof rawDec.targetSlotId === "string" && rawDec.targetSlotId.trim()) {
        targetSlotId = rawDec.targetSlotId.trim();
      }
    }
    return { action, targetSlotId };
  }

  function _buildLibraryInterconnectSection(plan) {
    if (!plan || !Array.isArray(plan.entries) || !plan.entries.length) return null;
    const ownerEntryByKey = new Map();
    for (const e of plan.entries) {
      if (e && e.kind === "linked-pc") ownerEntryByKey.set(e.key, e);
    }

    let addCount = 0;
    let linkCount = 0;
    let detachedCount = 0;
    for (const e of plan.entries) {
      if (e.kind === "linked-companion") {
        const ownerEntry = e.ownerEntryKey ? ownerEntryByKey.get(e.ownerEntryKey) : null;
        const ownerEff = ownerEntry ? _getEffectiveLibraryDecision(ownerEntry) : null;
        const compDetached = ownerEntry ? (ownerEff.action === "detached") : (e.defaultAction === "detached");
        if (compDetached) detachedCount += 1;
        continue;
      }
      const eff = _getEffectiveLibraryDecision(e);
      if (eff.action === "link-existing" || eff.action === "match-existing") linkCount += 1;
      else if (eff.action === "import-new") addCount += 1;
      else detachedCount += 1;
    }

    const summaryPills = [
      addCount > 0 ? _gmUiEl("span", { className: "gmTag is-added" }, addCount + " added to Library") : null,
      linkCount > 0 ? _gmUiEl("span", { className: "gmTag is-linked" }, linkCount + " linked to existing") : null,
      detachedCount > 0 ? _gmUiEl("span", { className: "gmTag is-detached", "data-gm-detached-badge": "true" }, detachedCount + " detached") : null
    ].filter(Boolean);

    const rows = plan.entries.map(entry => {
      if (entry.kind === "linked-companion") {
        const ownerEntry = entry.ownerEntryKey ? ownerEntryByKey.get(entry.ownerEntryKey) : null;
        const ownerEff = ownerEntry ? _getEffectiveLibraryDecision(ownerEntry) : null;
        const isDetached = ownerEntry ? (ownerEff.action === "detached") : (entry.defaultAction === "detached");
        const statusPill = isDetached
          ? _gmUiEl("span", { className: "gmTag is-detached", "data-gm-detached-badge": "true" }, "Detached")
          : _gmUiEl("span", { className: "gmTag is-linked", "data-library-status": "linked-owner" }, "Linked with owner");
        return _gmUiEl("div", {
          className: "gmImportLibraryRow is-companion",
          role: "listitem",
          "data-library-entry-key": entry.key,
          "data-library-entry-kind": "linked-companion"
        }, [
          _gmUiEl("div", { className: "gmImportLibraryInfo" }, [
            _gmUiEl("div", { className: "gmImportLibraryTop" }, [
              _gmUiEl("strong", { className: "gmImportLibraryName" }, entry.name),
              _gmUiEl("span", { className: "gmTag" }, "Companion")
            ]),
            _gmUiEl("div", { className: "gmImportLibraryMeta" }, entry.subtitle || "Companion")
          ]),
          _gmUiEl("div", { className: "gmImportLibraryControls" }, [statusPill])
        ]);
      }

      const eff = _getEffectiveLibraryDecision(entry);
      const isLinked = eff.action === "link-existing" || eff.action === "match-existing";
      const isDetached = eff.action === "detached" || !entry.hasPortableData;
      const canReconcile = entry.hasPortableData && (entry.matchType === "duplicate-match" || entry.matchType === "exact-slot");
      const kindLabel = entry.kind === "linked-pc" ? "PC" : "Statblock";
      const countBadge = Array.isArray(entry.combatantIds) && entry.combatantIds.length > 1
        ? _gmUiEl("span", { className: "gmTag" }, "×" + entry.combatantIds.length)
        : null;

      const matchedCand = (entry.candidates || []).find(c => c.slotId === eff.targetSlotId) || null;
      const matchedLabel = matchedCand?.name || entry.matchedSlotName || entry.name;

      let metaText = "Will be added to your Library";
      if (isDetached) {
        metaText = "No portable character data in file — stays detached.";
      } else if (isLinked) {
        metaText = 'Links live to existing "' + matchedLabel + '" in Library';
      } else if (canReconcile) {
        metaText = 'Imports as a new Library entry (keeps "' + matchedLabel + '" separate)';
      }

      const rightControls = [];
      if (isDetached) {
        rightControls.push(_gmUiEl("span", {
          className: "gmTag is-detached",
          "data-gm-detached-badge": "true"
        }, "Detached"));
      } else if (canReconcile) {
        const linkActionType = entry.matchType === "exact-slot" ? "link-existing" : "match-existing";
        const linkBtn = _gmUiEl("button", {
          type: "button",
          className: "gmImportDecisionBtn" + (isLinked ? " is-selected" : ""),
          "data-library-action": "link-existing",
          "data-library-entry-key": entry.key,
          "aria-pressed": String(isLinked)
        }, "Link existing");
        linkBtn.addEventListener("click", () => {
          _state.libraryDecisions[entry.key] = {
            action: linkActionType,
            targetSlotId: eff.targetSlotId || entry.matchedSlotId || entry.candidates?.[0]?.slotId || null
          };
          _renderPreview(_state.parsed, { preserveDecisions: true });
        });

        const newBtn = _gmUiEl("button", {
          type: "button",
          className: "gmImportDecisionBtn" + (!isLinked ? " is-selected" : ""),
          "data-library-action": "import-new",
          "data-library-entry-key": entry.key,
          "aria-pressed": String(!isLinked)
        }, "Import as new");
        newBtn.addEventListener("click", () => {
          _state.libraryDecisions[entry.key] = { action: "import-new" };
          _renderPreview(_state.parsed, { preserveDecisions: true });
        });

        rightControls.push(_gmUiEl("div", {
          className: "gmImportDecisionGroup",
          role: "group",
          "aria-label": "Library action for " + entry.name
        }, [linkBtn, newBtn]));
      } else {
        rightControls.push(_gmUiEl("span", {
          className: "gmTag is-added",
          "data-library-status": "added"
        }, "Added to Library"));
      }

      const rowParts = [
        _gmUiEl("div", { className: "gmImportLibraryRowMain" }, [
          _gmUiEl("div", { className: "gmImportLibraryInfo" }, [
            _gmUiEl("div", { className: "gmImportLibraryTop" }, [
              _gmUiEl("strong", { className: "gmImportLibraryName" }, entry.name),
              _gmUiEl("span", { className: "gmTag" }, kindLabel),
              entry.subtitle ? _gmUiEl("span", { className: "gmImportLibrarySub" }, entry.subtitle) : null,
              countBadge
            ].filter(Boolean)),
            _gmUiEl("div", { className: "gmImportLibraryMeta" }, metaText)
          ]),
          _gmUiEl("div", { className: "gmImportLibraryControls" }, rightControls)
        ])
      ];

      if (canReconcile && isLinked && Array.isArray(entry.candidates) && entry.candidates.length > 1) {
        const candBtns = entry.candidates.map(cand => {
          const isChosen = cand.slotId === eff.targetSlotId;
          const label = cand.name + (cand.subtitle ? (" · " + cand.subtitle) : "");
          const btn = _gmUiEl("button", {
            type: "button",
            className: "gmImportCandidateBtn" + (isChosen ? " is-selected" : ""),
            "data-library-candidate-slot": cand.slotId,
            "data-library-entry-key": entry.key,
            "aria-pressed": String(isChosen)
          }, label);
          btn.addEventListener("click", () => {
            _state.libraryDecisions[entry.key] = {
              action: entry.matchType === "exact-slot" ? "link-existing" : "match-existing",
              targetSlotId: cand.slotId
            };
            _renderPreview(_state.parsed, { preserveDecisions: true });
          });
          return btn;
        });
        rowParts.push(_gmUiEl("div", {
          className: "gmImportCandidateBar",
          role: "group",
          "aria-label": "Choose existing Library match for " + entry.name
        }, [
          _gmUiEl("span", { className: "gmImportCandidateLabel" }, "Match target"),
          ...candBtns
        ]));
      }

      return _gmUiEl("div", {
        className: "gmImportLibraryRow",
        role: "listitem",
        "data-library-entry-key": entry.key,
        "data-library-entry-kind": entry.kind
      }, rowParts);
    });

    return _gmUiEl("div", {
      id: "gmImportLibraryPlan",
      className: "gmImportLibrarySection"
    }, [
      _gmUiEl("div", { className: "gmImportLibraryHead" }, [
        _gmUiEl("span", { className: "gmImportFieldLabel" }, "Library interconnect"),
        _gmUiEl("div", { id: "gmImportLibrarySummary", className: "gmChipRow" }, summaryPills)
      ]),
      _gmUiEl("div", {
        id: "gmImportLibraryList",
        className: "gmImportLibraryList",
        role: "list"
      }, rows)
    ]);
  }

  function _syncConfirmState() {
    const valid = Boolean(_state.parsed && _state.parsed.ok);
    confirmBtn.disabled = !valid;
    confirmBtn.removeAttribute("title");
    confirmBtn.textContent = _state.mode === "replace" ? "Replace encounter" : "Import encounter";
  }

  function _setMode(nextMode) {
    const activeEnc = typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null;
    _state.mode = nextMode === "replace" && activeEnc ? "replace" : "new";
    const isNew = _state.mode === "new";
    modeNewBtn.classList.toggle("is-selected", isNew);
    modeNewBtn.setAttribute("aria-pressed", String(isNew));
    modeReplaceBtn.classList.toggle("is-selected", !isNew);
    modeReplaceBtn.setAttribute("aria-pressed", String(!isNew));
    const hintEl = document.getElementById("gmImportModeHint");
    if (hintEl) {
      hintEl.textContent = isNew
        ? "Adds this encounter alongside your existing encounters and registers new characters or custom statblocks in your Library (1-click Undo)."
        : ("Replaces \"" + (activeEnc?.name || "current encounter") + "\" in place and updates Library links with 1-click Undo.");
    }
    _syncConfirmState();
  }

  function _renderPreview(parsed, opts = {}) {
    _state.parsed = parsed;
    if (!opts.preserveDecisions) {
      _state.libraryDecisions = {};
    }
    if (!parsed) {
      errorBox.hidden = true;
      errorBox.textContent = "";
      previewBox.hidden = true;
      previewBox.replaceChildren();
      _syncConfirmState();
      return;
    }
    if (!parsed.ok) {
      errorBox.hidden = false;
      errorBox.textContent = parsed.error || "Invalid encounter JSON.";
      previewBox.hidden = true;
      previewBox.replaceChildren();
      _syncConfirmState();
      return;
    }

    errorBox.hidden = true;
    errorBox.textContent = "";
    const s = parsed.summary;
    const phaseLabel = s.started && s.round > 0 ? ("Round " + s.round) : "Pre-combat";
    const chips = [
      _gmUiEl("span", { className: "gmTag" }, s.combatantCount + (s.combatantCount === 1 ? " combatant" : " combatants")),
      s.squadCount > 0 ? _gmUiEl("span", { className: "gmTag" }, s.squadCount + (s.squadCount === 1 ? " squad" : " squads")) : null,
      s.waveCount > 0 ? _gmUiEl("span", { className: "gmTag" }, s.waveCount + (s.waveCount === 1 ? " wave" : " waves")) : null,
      s.customStatblockCount > 0 ? _gmUiEl("span", { className: "gmTag is-party" }, s.customStatblockCount + (s.customStatblockCount === 1 ? " custom statblock" : " custom statblocks")) : null,
      s.activeEffectsCount > 0 ? _gmUiEl("span", { className: "gmTag is-conc" }, s.activeEffectsCount + (s.activeEffectsCount === 1 ? " active effect" : " active effects")) : null
    ].filter(Boolean);

    const statusLineParts = [s.activeCombatantCount + " active"];
    if (s.stagedCombatantCount > 0) statusLineParts.push(s.stagedCombatantCount + " staged");
    if (s.defeatedCombatantCount > 0) statusLineParts.push(s.defeatedCombatantCount + " defeated");

    const librarySection = _buildLibraryInterconnectSection(parsed.libraryPlan);

    previewBox.replaceChildren(
      _gmUiEl("div", { className: "gmImportPreviewHead" }, [
        _gmUiEl("strong", { id: "gmImportPreviewName", className: "gmImportPreviewName" }, s.name),
        _gmUiEl("span", { className: "gmRoundBadge" + (s.started && s.round > 0 ? " is-active" : "") }, phaseLabel)
      ]),
      _gmUiEl("p", { className: "gmImportPreviewSub" }, statusLineParts.join(" · ")),
      _gmUiEl("div", { className: "gmChipRow" }, chips),
      ...(librarySection ? [librarySection] : [])
    );
    previewBox.hidden = false;
    _syncConfirmState();
  }

  function _validateText(rawText) {
    if (!String(rawText || "").trim()) {
      _renderPreview(null);
      return;
    }
    if (typeof parseGmEncounterImport !== "function") return;
    _renderPreview(parseGmEncounterImport(rawText));
  }

  function _closeModal() {
    if (dlg.open) dlg.close();
    const target = _state.returnFocusEl;
    _state.returnFocusEl = null;
    if (target) {
      restoreDialogFocus(target);
    } else if (target && typeof target.focus === "function" && !target.disabled) {
      target.focus();
    }
  }

  fileInput.addEventListener("change", () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    if (typeof file.text === "function") {
      file.text().then(txt => {
        textArea.value = txt;
        _validateText(txt);
      }).catch(() => {
        _renderPreview({ ok: false, error: "Could not read the selected file." });
      });
    } else if (typeof FileReader !== "undefined") {
      const reader = new FileReader();
      reader.onload = () => {
        const txt = String(reader.result || "");
        textArea.value = txt;
        _validateText(txt);
      };
      reader.onerror = () => {
        _renderPreview({ ok: false, error: "Could not read the selected file." });
      };
      reader.readAsText(file);
    }
  });

  textArea.addEventListener("input", () => {
    _validateText(textArea.value);
  });

  modeNewBtn.addEventListener("click", () => _setMode("new"));
  modeReplaceBtn.addEventListener("click", () => _setMode("replace"));
  closeBtn.addEventListener("click", _closeModal);
  cancelBtn.addEventListener("click", _closeModal);
  dlg.addEventListener("cancel", ev => {
    ev.preventDefault();
    _closeModal();
  });

  confirmBtn.addEventListener("click", () => {
    if (!_state.parsed || !_state.parsed.ok || typeof importGmEncounterJSON !== "function") return;
    const activeEnc = typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null;
    const res = importGmEncounterJSON(_state.parsed.payload, {
      mode: _state.mode,
      targetEncounterId: activeEnc?.id || null,
      libraryDecisions: Object.assign({}, _state.libraryDecisions)
    });
    if (!res || !res.ok) {
      _renderPreview(res || { ok: false, error: "Could not import encounter." });
      return;
    }
    _gmInspectedTurnKey = null;
    _gmResetConfirmEncId = null;
    _gmDemoResetConfirmEncId = null;
    if (typeof clearGmStageViewOverride === "function") clearGmStageViewOverride();
    _closeModal();
    const _slotsEl = document.getElementById("characterSlotsCount");
    if (_slotsEl) {
      try { _slotsEl.textContent = String(listCharacterSlots().length); } catch {}
    }
    if (res.encounter) _gmHydrateActiveEncounterCatalogs(res.encounter);
    renderGmWorkspace();
    const countText = res.summary.combatantCount + (res.summary.combatantCount === 1 ? " combatant" : " combatants");
    const libRes = res.libraryResult || {};
    const libNotes = [];
    if (Array.isArray(libRes.createdSlotIds) && libRes.createdSlotIds.length > 0) {
      libNotes.push(libRes.createdSlotIds.length + " added to Library");
    }
    const linkedTotal = (Array.isArray(libRes.linkedSlotIds) ? libRes.linkedSlotIds.length : 0)
      + (Array.isArray(libRes.matchedSlotIds) ? libRes.matchedSlotIds.length : 0);
    if (linkedTotal > 0) {
      libNotes.push(linkedTotal + " linked");
    }
    const detailSuffix = libNotes.length ? (" · " + libNotes.join(", ")) : "";
    const msg = res.mode === "replace"
      ? ("Replaced encounter with " + res.encounter.name + " (" + countText + detailSuffix + ").")
      : ("Imported encounter " + res.encounter.name + " (" + countText + detailSuffix + ").");
    _syncHostTopBarAndFeedback(msg);
  });

  dlg._gmPrepareOpen = triggerEl => {
    _state.returnFocusEl = triggerEl || document.activeElement || null;
    fileInput.value = "";
    textArea.value = "";
    const activeEnc = typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null;
    modeWrap.hidden = !activeEnc;
    _setMode("new");
    _renderPreview(null);
  };

  document.body.appendChild(dlg);
  return dlg;
}

function openGmEncounterImportModal(triggerEl = null) {
  const dlg = _ensureGmEncounterImportDialog();
  if (!dlg) return null;
  if (typeof dlg._gmPrepareOpen === "function") dlg._gmPrepareOpen(triggerEl);
  if (typeof dlg.showModal === "function" && !dlg.open) {
    dlg.showModal();
  }
  const fileEl = document.getElementById("gmEncounterImportFile");
  if (fileEl && typeof fileEl.focus === "function") fileEl.focus();
  return dlg;
}

/* ---------- Pass 7.17z.0.7: Chain Next Encounter Modal ---------- */

function _gmChainKindLabel(kind) {
  if (kind === "linked-pc") return "PC";
  if (kind === "linked-companion") return "Companion";
  if (kind === "placeholder") return "Placeholder";
  return "Statblock";
}

function _ensureGmChainEncounterDialog() {
  if (typeof document === "undefined") return null;
  let dlg = document.getElementById("gmChainEncounterModal");
  if (dlg) return dlg;

  const closeBtn = _gmUiEl("button", {
    type: "button",
    id: "gmChainEncounterCloseBtn",
    className: "dialogClose",
    "aria-label": "Close chain next encounter dialog"
  });
  closeBtn.appendChild(_gmCreateCloseCrossSvg());

  const header = _gmUiEl("header", { className: "top dialogHeader" }, [
    _gmUiEl("h2", { id: "gmChainEncounterTitle" }, "Chain Next Encounter"),
    closeBtn
  ]);

  const nameInput = _gmUiEl("input", {
    type: "text",
    id: "gmChainEncounterNameInput",
    className: "gmTextInput",
    placeholder: "Encounter name",
    "aria-label": "Next encounter name"
  });

  const summaryBox = _gmUiEl("div", {
    id: "gmChainEncounterSummary",
    className: "gmChainSummary"
  });

  const shortRestInput = _gmUiEl("input", {
    type: "checkbox",
    id: "gmChainShortRestToggle",
    className: "gmChainCheckbox"
  });

  const shortRestLabel = _gmUiEl("label", {
    className: "gmChainToggleRow",
    for: "gmChainShortRestToggle"
  }, [
    shortRestInput,
    _gmUiEl("span", { className: "gmChainToggleText" }, [
      _gmUiEl("span", { className: "gmChainToggleTitle" }, "Apply party Short Rest during transition"),
      _gmUiEl("span", { className: "gmChainToggleHint" }, "Restores short-rest resources and expires short-rest effects on live party sheets.")
    ])
  ]);

  const body = _gmUiEl("div", { className: "dialogBody gmChainDialogBody" }, [
    _gmUiEl("div", { className: "gmChainField" }, [
      _gmUiEl("label", { className: "gmChainFieldLabel", for: "gmChainEncounterNameInput" }, "Next encounter name"),
      nameInput
    ]),
    summaryBox,
    shortRestLabel
  ]);

  const cancelBtn = _gmUiEl("button", {
    type: "button",
    id: "gmChainEncounterCancelBtn",
    className: "gmSecondaryBtn"
  }, "Cancel");

  const confirmBtn = _gmUiEl("button", {
    type: "button",
    id: "gmChainEncounterConfirmBtn",
    className: "gmPrimaryBtn"
  }, "Create next encounter");

  const footer = _gmUiEl("footer", { className: "dialogFooter gmChainDialogFooter" }, [
    cancelBtn,
    confirmBtn
  ]);

  dlg = _gmUiEl("dialog", {
    id: "gmChainEncounterModal",
    className: "sheetDialog modalCompact gmChainEncounterDialog",
    "aria-labelledby": "gmChainEncounterTitle"
  }, [header, body, footer]);

  const _state = {
    sourceEncounterId: null,
    returnFocusEl: null
  };

  function _closeModal() {
    if (dlg.open) dlg.close();
    const target = _state.returnFocusEl;
    _state.returnFocusEl = null;
    if (target) {
      restoreDialogFocus(target);
    } else if (target && typeof target.focus === "function" && !target.disabled) {
      target.focus();
    }
  }

  function _submit() {
    if (typeof chainNextGmEncounter !== "function") return;
    const encName = String(nameInput.value || "").trim();
    const applyShortRest = Boolean(shortRestInput.checked);
    const res = chainNextGmEncounter(_state.sourceEncounterId, {
      name: encName || undefined,
      shortRest: applyShortRest
    });
    if (!res || !res.ok || !res.encounter) return;
    _gmInspectedTurnKey = null;
    _gmResetConfirmEncId = null;
    _gmDemoResetConfirmEncId = null;
    if (typeof clearGmStageViewOverride === "function") clearGmStageViewOverride();
    _closeModal();
    renderGmWorkspace();
    const carriedText = res.carriedCount + (res.carriedCount === 1 ? " party combatant" : " party combatants");
    const restText = res.shortRestApplied ? " · Short rest applied" : "";
    _syncHostTopBarAndFeedback("Created " + res.encounter.name + " (" + carriedText + " carried" + restText + ").");
  }

  closeBtn.addEventListener("click", _closeModal);
  cancelBtn.addEventListener("click", _closeModal);
  confirmBtn.addEventListener("click", _submit);
  nameInput.addEventListener("keydown", ev => {
    if (ev.key === "Enter") {
      ev.preventDefault();
      _submit();
    }
  });
  dlg.addEventListener("cancel", ev => {
    ev.preventDefault();
    _closeModal();
  });

  dlg._gmPrepareOpen = (encounterId, triggerEl) => {
    _state.sourceEncounterId = encounterId || null;
    _state.returnFocusEl = triggerEl || document.activeElement || null;
    shortRestInput.checked = false;
    const preview = typeof previewChainNextGmEncounter === "function"
      ? previewChainNextGmEncounter(encounterId)
      : null;
    nameInput.value = preview?.suggestedName || "Next Encounter";
    summaryBox.innerHTML = "";
    if (!preview || !preview.ok) {
      summaryBox.appendChild(_gmUiEl("p", { className: "gmChainHint" }, "No active encounter available to chain."));
      return;
    }
    const partyHeading = _gmUiEl("div", { className: "gmChainSummaryHeading" },
      "Carrying forward (" + preview.carriedParty.length + ")");
    summaryBox.appendChild(partyHeading);

    if (preview.carriedParty.length) {
      const list = _gmUiEl("div", { className: "gmChainSummaryList", role: "list" },
        preview.carriedParty.map(item => _gmUiEl("div", {
          className: "gmChainSummaryRow",
          role: "listitem"
        }, [
          _gmUiEl("span", { className: "gmChainSummaryName" }, item.name),
          _gmUiEl("span", { className: "gmChainSummaryTags" }, [
            _gmUiEl("span", { className: "gmTag" }, _gmChainKindLabel(item.kind)),
            item.detached ? _gmUiEl("span", { className: "gmTag is-detached", "data-gm-detached-badge": "true" }, "Detached") : null,
            _gmUiEl("span", { className: "gmChainSummaryHp" }, "HP " + item.hp + "/" + item.maxHp)
          ])
        ]))
      );
      summaryBox.appendChild(list);
    } else {
      summaryBox.appendChild(_gmUiEl("p", { className: "gmChainHint" },
        "No party combatants in this encounter — the new encounter will start empty."));
    }

    const omitParts = [];
    if (preview.omittedEnemies.length > 0) {
      if (preview.defeatedEnemiesCount > 0 && preview.survivingEnemiesCount > 0) {
        omitParts.push(
          preview.omittedEnemies.length + " enemies omitted (" +
          preview.defeatedEnemiesCount + " defeated, " +
          preview.survivingEnemiesCount + " surviving)"
        );
      } else if (preview.defeatedEnemiesCount > 0) {
        omitParts.push(
          preview.defeatedEnemiesCount +
          (preview.defeatedEnemiesCount === 1 ? " defeated enemy omitted" : " defeated enemies omitted")
        );
      } else {
        omitParts.push(
          preview.omittedEnemies.length +
          (preview.omittedEnemies.length === 1 ? " enemy omitted" : " enemies omitted")
        );
      }
    }
    omitParts.push("Round, turn order, initiatives, and encounter flags reset cleanly.");
    summaryBox.appendChild(_gmUiEl("p", { className: "gmChainHint" }, omitParts.join(" · ")));
  };

  document.body.appendChild(dlg);
  return dlg;
}

function openGmChainEncounterModal(encounterId = null, triggerEl = null) {
  const dlg = _ensureGmChainEncounterDialog();
  if (!dlg) return null;
  if (typeof dlg._gmPrepareOpen === "function") dlg._gmPrepareOpen(encounterId, triggerEl);
  if (typeof dlg.showModal === "function" && !dlg.open) {
    dlg.showModal();
  }
  const inputEl = document.getElementById("gmChainEncounterNameInput");
  if (inputEl && typeof inputEl.focus === "function") {
    inputEl.focus();
    if (typeof inputEl.select === "function") inputEl.select();
  }
  return dlg;
}


/* ---------- Pass 7.17y.2: Start-of-Combat / Initiative Setup Modal & Wave-Deploy Prompt ---------- */

const _gmInitModalState = {
  encounterId: null,
  openSeq: 0,
  triggerEl: null,
  skippedTriggerIds: new Set(),
  appliedTriggers: new Map(),
  targetSelectionByTriggerId: new Map(),
  lastRollsById: new Map(),
  spendInspirationById: new Set(),
  consumableBonusIdsById: new Map(),
  initiativeChoiceIdsById: new Map()
};

function _gmInitGetCrbSelectionMap(onlyIds = null) {
  const out = new Map();
  const filterSet = Array.isArray(onlyIds) ? new Set(onlyIds) : null;
  for (const [cid, idSet] of _gmInitModalState.consumableBonusIdsById.entries()) {
    if (filterSet && !filterSet.has(cid)) continue;
    const arr = idSet instanceof Set ? Array.from(idSet).filter(Boolean) : [];
    if (arr.length) out.set(cid, arr);
  }
  return out;
}

function _gmInitClearConsumedCrbs(consumedList) {
  if (!Array.isArray(consumedList)) return;
  for (const rec of consumedList) {
    if (!rec || !rec.combatantId) continue;
    const set = _gmInitModalState.consumableBonusIdsById.get(rec.combatantId);
    if (!set) continue;
    for (const item of (Array.isArray(rec.consumed) ? rec.consumed : [])) {
      if (item && item.id) set.delete(String(item.id));
    }
    if (!set.size) _gmInitModalState.consumableBonusIdsById.delete(rec.combatantId);
  }
}

function _gmInitGetChoiceSelectionMap(onlyIds = null) {
  const out = new Map();
  const filterSet = Array.isArray(onlyIds) ? new Set(onlyIds) : null;
  for (const [cid, idSet] of _gmInitModalState.initiativeChoiceIdsById.entries()) {
    if (filterSet && !filterSet.has(cid)) continue;
    const arr = idSet instanceof Set ? Array.from(idSet).filter(Boolean) : [];
    if (arr.length) out.set(cid, arr);
  }
  return out;
}

function _gmInitClearSpentChoices(spentList) {
  if (!Array.isArray(spentList)) return;
  for (const rec of spentList) {
    if (!rec || !rec.combatantId) continue;
    const set = _gmInitModalState.initiativeChoiceIdsById.get(rec.combatantId);
    if (!set) continue;
    for (const item of (Array.isArray(rec.spent) ? rec.spent : [])) {
      if (item && item.id) set.delete(String(item.id));
    }
    if (!set.size) _gmInitModalState.initiativeChoiceIdsById.delete(rec.combatantId);
  }
}

const _gmWaveDeployNotices = {};

function _gmFormatSignedInitMod(n, diceTokens = []) {
  const v = Number.isFinite(Number(n)) ? Math.trunc(Number(n)) : 0;
  return formatToHitDisplay(v, Array.isArray(diceTokens) ? diceTokens : []);
}

function _gmFormatRollBreakdown(rollRec) {
  if (!rollRec || !Array.isArray(rollRec.rolls) || !rollRec.rolls.length) return "";
  const diePart = rollRec.rolls.length > 1
    ? ("d20: " + rollRec.rolls.join("/") + " → " + rollRec.kept)
    : ("d20: " + rollRec.kept);
  const bonusDice = Array.isArray(rollRec.bonusDiceRolls) && rollRec.bonusDiceRolls.length
    ? (" + " + rollRec.bonusDiceRolls.map(b => b.formula + "(" + b.total + ")").join(" + "))
    : "";
  return diePart + bonusDice;
}

function _gmOpenInitTriggerInfo(trig, combatant, triggerBtn) {
  if (!trig) return;
  const evalCtx = combatant && typeof buildGmActorEvalContext === "function"
    ? buildGmActorEvalContext(combatant)
    : null;
  const dlg = document.getElementById("gmInitiativeModal");
  const returnTo = dlg && dlg.open
    ? {
        label: "Initiative Setup",
        reopen: () => openGmInitiativeModal(_gmInitModalState.triggerEl)
      }
    : null;
  if (trig.source) {
    try {
      const opened = openRuleElement(trig.source, {
        profile: evalCtx?.profile || null,
        session: evalCtx?.session || null,
        trigger: triggerBtn,
        returnTo
      });
      if (opened) return;
    } catch {}
  }
  const facts = [];
  if (combatant?.name) facts.push(["Combatant", combatant.name]);
  if (trig.costLabel) facts.push(["Cost", trig.costLabel]);
  if (trig.event) facts.push(["Trigger", trig.event]);
  showInfo(trig.name || "Initiative Trigger", facts, trig.summary || "Start-of-combat initiative trigger.", { trigger: triggerBtn });
}

function _gmToggleSquadInitFlag(enc, squadId, flag, want) {
  if (!enc || !squadId || typeof transactGmEncounter !== "function") return null;
  const sq = (enc.squads || []).find(s => s && s.id === squadId);
  if (!sq) return null;
  const members = (enc.combatants || []).filter(c => c && c.squadId === squadId && !c.defeated && !c.staged);
  if (!members.length) return null;
  const label = sq.name + (flag === "surprised"
    ? (want ? ": Surprised" : ": Clear Surprised")
    : (want ? ": Ambushing" : ": Clear Ambushing"));
  let changed = 0;
  transactGmEncounter(label, draft => {
    for (const m of members) {
      if (flag === "surprised" && typeof setGmCombatantSurprisedPure === "function") {
        const res = setGmCombatantSurprisedPure(draft, m.id, want, { _inPlace: true });
        if (res && res.ok) changed++;
      } else if (flag === "ambushing" && typeof setGmCombatantAmbushingPure === "function") {
        const res = setGmCombatantAmbushingPure(draft, m.id, want, { _inPlace: true });
        if (res && res.ok) changed++;
      }
    }
    return draft;
  });
  return { ok: changed > 0, changed };
}

function _gmCollectInitiativeModalRows(enc, surpriseRuleMode) {
  const rows = [];
  const squads = Array.isArray(enc?.squads) ? enc.squads : [];
  const combatants = Array.isArray(enc?.combatants) ? enc.combatants : [];

  for (const sq of squads) {
    if (!sq) continue;
    const activeMembers = combatants.filter(c => c && c.squadId === sq.id && !c.defeated && !c.staged);
    if (!activeMembers.length) continue;
    const rep = activeMembers[0];
    const sqModOverride = Number.isFinite(Number(sq.initiativeMod)) ? Math.trunc(Number(sq.initiativeMod)) : null;
    const initProfile = typeof resolveGmCombatantInitiativeProfile === "function"
      ? resolveGmCombatantInitiativeProfile(rep, {
          encounter: enc,
          surpriseRuleMode,
          fallbackMod: sqModOverride !== null ? sqModOverride : (typeof gmDexModifierFromScore === "function" ? gmDexModifierFromScore(sq.dexScore) : 0)
        })
      : { mod: sqModOverride || 0, rollMode: "normal", dice: [], minRollFloor: 0, noSurprise: false };
    const allNoSurprise = activeMembers.every(m => typeof hasGmCombatantNoSurprise === "function" && hasGmCombatantNoSurprise(m));
    const anySurprised = activeMembers.some(m => Boolean(m.surprised) && !(typeof hasGmCombatantNoSurprise === "function" && hasGmCombatantNoSurprise(m)));
    const anyAmbushing = activeMembers.some(m => Boolean(m.ambushing));
    rows.push({
      kind: "squad",
      id: sq.id,
      name: sq.name,
      side: sq.side,
      count: activeMembers.length,
      initiative: sq.initiative !== null && sq.initiative !== undefined ? Number(sq.initiative) : null,
      initProfile: Object.assign({}, initProfile, { noSurprise: allNoSurprise }),
      surprised: anySurprised,
      ambushing: anyAmbushing,
      combatant: rep
    });
  }

  for (const c of combatants) {
    if (!c || c.squadId || c.defeated || c.staged) continue;
    const wantInspire = _gmInitModalState.spendInspirationById.has(c.id);
    const selCrbSet = _gmInitModalState.consumableBonusIdsById.get(c.id);
    const selCrbIds = selCrbSet ? Array.from(selCrbSet) : [];
    const selChoiceSet = _gmInitModalState.initiativeChoiceIdsById.get(c.id);
    const selChoiceIds = selChoiceSet ? Array.from(selChoiceSet) : [];
    const initProfile = typeof resolveGmCombatantInitiativeProfile === "function"
      ? resolveGmCombatantInitiativeProfile(c, { encounter: enc, surpriseRuleMode, spendInspiration: wantInspire, selectedConsumableBonusIds: selCrbIds, selectedInitiativeChoiceIds: selChoiceIds })
      : { mod: Number(c.initiativeMod) || 0, totalDisplay: _gmFormatSignedInitMod(Number(c.initiativeMod) || 0), rollMode: "normal", dice: [], minRollFloor: 0, noSurprise: false, canSpendInspiration: false, spendInspiration: false, consumableRollBonuses: [], selectedConsumableBonusIds: [], initiativeChoices: [], selectedInitiativeChoiceIds: [] };
    if (wantInspire && !initProfile.canSpendInspiration) {
      _gmInitModalState.spendInspirationById.delete(c.id);
    }
    if (selCrbSet && selCrbSet.size) {
      const validIds = new Set((Array.isArray(initProfile.consumableRollBonuses) ? initProfile.consumableRollBonuses : []).map(it => String(it.id || "")));
      for (const id of Array.from(selCrbSet)) {
        if (!validIds.has(id)) selCrbSet.delete(id);
      }
      if (!selCrbSet.size) _gmInitModalState.consumableBonusIdsById.delete(c.id);
    }
    if (selChoiceSet && selChoiceSet.size) {
      const validChoiceIds = new Set((Array.isArray(initProfile.initiativeChoices) ? initProfile.initiativeChoices : []).filter(ch => ch && !ch.blocked).map(ch => String(ch.id || "")));
      for (const id of Array.from(selChoiceSet)) {
        if (!validChoiceIds.has(id)) selChoiceSet.delete(id);
      }
      if (!selChoiceSet.size) _gmInitModalState.initiativeChoiceIdsById.delete(c.id);
    }
    rows.push({
      kind: "combatant",
      id: c.id,
      name: c.name,
      side: c.side,
      count: 1,
      initiative: c.initiative !== null && c.initiative !== undefined ? Number(c.initiative) : null,
      initProfile,
      surprised: Boolean(c.surprised && !initProfile.noSurprise),
      ambushing: Boolean(c.ambushing),
      combatant: c
    });
  }

  rows.sort((a, b) => {
    const aHas = a.initiative !== null;
    const bHas = b.initiative !== null;
    if (aHas !== bHas) return aHas ? -1 : 1;
    if (aHas && bHas && a.initiative !== b.initiative) return b.initiative - a.initiative;
    if (a.initProfile.mod !== b.initProfile.mod) return b.initProfile.mod - a.initProfile.mod;
    return String(a.name).localeCompare(String(b.name));
  });

  return rows;
}

function _flushGmInitInputs(rootEl = null, opts = {}) {
  const candidates = new Set();
  if (rootEl && typeof rootEl.querySelectorAll === "function") {
    for (const el of rootEl.querySelectorAll(".gmInitInput, .gmWaveInitInput")) {
      candidates.add(el);
    }
  }
  if (typeof document !== "undefined") {
    const active = document.activeElement;
    if (active && typeof active.matches === "function" && active.matches(".gmInitInput, .gmWaveInitInput")) {
      candidates.add(active);
    }
  }
  if (!candidates.size) return false;
  const enc = getActiveGmEncounter();
  if (!enc) return false;
  let committed = false;
  for (const input of candidates) {
    const id = input.dataset?.initInputId || input.dataset?.waveInitId ||
      (typeof input.getAttribute === "function" ? (input.getAttribute("data-init-input-id") || input.getAttribute("data-wave-init-id")) : "");
    if (!id) continue;
    let kind = input.dataset?.initInputKind || input.dataset?.waveInitKind ||
      (typeof input.getAttribute === "function" ? (input.getAttribute("data-init-input-kind") || input.getAttribute("data-wave-init-kind")) : "") || "";
    let record = null;
    if (kind === "squad" || (!kind && (enc.squads || []).some(s => s && s.id === id))) {
      kind = "squad";
      record = (enc.squads || []).find(s => s && s.id === id) || null;
    } else {
      kind = "combatant";
      record = (enc.combatants || []).find(c => c && c.id === id) || null;
    }
    if (!record) continue;
    const raw = String(input.value ?? "").trim();
    const val = raw === "" ? null : Math.trunc(Number(raw));
    if (val !== null && !Number.isFinite(val)) continue;
    const currentVal = record.initiative === undefined ? null : record.initiative;
    if (val !== currentVal) {
      _gmInitModalState.lastRollsById.delete(id);
      if (kind === "squad") {
        setGmSquadInitiative(id, val);
      } else {
        setGmCombatantInitiative(id, val);
      }
      committed = true;
    }
  }
  if (committed && !opts.skipRender) {
    renderGmWorkspace();
  }
  return committed;
}

function _gmCommitStartCombatFromModal(opts = {}) {
  const dlg = document.getElementById("gmInitiativeModal");
  _flushGmInitInputs(dlg, { skipRender: true });
  const enc = typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null;
  if (!enc) return null;
  const spendInspirationIds = Array.from(_gmInitModalState.spendInspirationById);
  const crbSelectionMap = _gmInitGetCrbSelectionMap();
  const choiceSelectionMap = _gmInitGetChoiceSelectionMap();
  const startOpts = Object.assign({}, opts);
  if (spendInspirationIds.length) startOpts.spendInspirationIds = spendInspirationIds;
  if (crbSelectionMap.size) startOpts.consumableBonusIdsByCombatant = crbSelectionMap;
  if (choiceSelectionMap.size) startOpts.initiativeChoiceIdsByCombatant = choiceSelectionMap;
  const res = typeof startGmEncounterTurnOrder === "function"
    ? startGmEncounterTurnOrder(startOpts)
    : null;
  if (res && res.ok) {
    _gmInitModalState.spendInspirationById.clear();
    _gmInitModalState.consumableBonusIdsById.clear();
    _gmInitModalState.initiativeChoiceIdsById.clear();
    delete _gmPrepPreviewTurnKeyByEncounter[enc.id];
    if (typeof clearGmStageViewOverride === "function") clearGmStageViewOverride();
    _gmInspectedTurnKey = res.turnEntry?.turnKey || null;
    _closeGmInitiativeModal({ skipFocusRestore: true });
    renderGmWorkspace();
    _syncHostTopBarAndFeedback("Round " + res.round + " — " + (res.turnEntry?.name || "Combat started") + ".");
    const nextTurnEl = document.getElementById("gmNextTurnBtn");
    if (nextTurnEl && typeof nextTurnEl.focus === "function") nextTurnEl.focus();
  }
  return res;
}

function _closeGmInitiativeModal(opts = {}) {
  const dlg = document.getElementById("gmInitiativeModal");
  closeMathPopover(false);
  _flushGmInitInputs(dlg, { skipRender: Boolean(opts.skipFocusRestore) });
  if (dlg && dlg.open && typeof dlg.close === "function") {
    dlg.close();
  }
  if (!opts.skipFocusRestore) {
    const returnEl = _gmInitModalState.triggerEl;
    restoreDialogFocus(returnEl);
  }
}

function _ensureGmInitiativeModal(triggerEl = null) {
  if (typeof document === "undefined") return null;
  let dlg = document.getElementById("gmInitiativeModal");
  if (dlg && dlg.open) return dlg;
  if (dlg) dlg.remove();

  const frame = createModalFrame("Initiative & Start Combat", triggerEl || _gmInitModalState.triggerEl, {
    size: "reading",
    fallbackFocus: document.getElementById("gmNextTurnBtn") || null
  });
  dlg = frame.dialog;
  dlg.id = "gmInitiativeModal";
  dlg.classList.add("gmInitiativeModal");
  dlg.dataset.modalKind = "gmInitiative";
  const heading = frame.header?.querySelector("h2");
  if (heading) {
    heading.id = "gmInitiativeModalTitle";
    dlg.setAttribute("aria-labelledby", "gmInitiativeModalTitle");
  }
  const closeBtn = frame.header?.querySelector(".dialogClose");
  if (closeBtn) {
    closeBtn.id = "gmInitiativeCloseBtn";
    closeBtn.setAttribute("aria-label", "Close initiative setup");
    closeBtn.addEventListener("click", () => {
      closeMathPopover(false);
      _flushGmInitInputs(dlg);
    }, true);
  }
  dlg.addEventListener("click", e => {
    if (e.target === dlg) {
      closeMathPopover(false);
      _flushGmInitInputs(dlg);
    }
  }, true);
  frame.body.id = "gmInitiativeModalBody";
  frame.body.classList.remove("modalFormFields");
  frame.body.classList.add("gmInitBody");
  frame.actions.id = "gmInitiativeModalFooter";
  frame.actions.classList.add("gmInitFooter");
  frame.form.addEventListener("submit", () => {
    closeMathPopover(false);
    _flushGmInitInputs(dlg);
  });
  dlg.addEventListener("close", () => {
    closeMathPopover(false);
    _flushGmInitInputs(dlg);
  });
  dlg.addEventListener("cancel", e => {
    e.preventDefault();
    if (isMathPopoverEscapeGuarded()) {
      closeMathPopover(true);
      return;
    }
    _closeGmInitiativeModal();
  });
  return dlg;
}

function renderGmInitiativeModal() {
  const dlg = document.getElementById("gmInitiativeModal");
  const body = document.getElementById("gmInitiativeModalBody");
  const footer = document.getElementById("gmInitiativeModalFooter");
  if (!dlg || !body || !footer) return;

  const enc = typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null;
  if (!enc) {
    body.replaceChildren(_gmUiEl("p", { className: "gmEmptyText" }, "No active encounter."));
    footer.replaceChildren();
    return;
  }

  const surpriseRuleMode = typeof getGmSurpriseRuleMode === "function" ? getGmSurpriseRuleMode() : "sw5e-raw";
  const is55e = surpriseRuleMode === "5e-2024";
  const rows = _gmCollectInitiativeModalRows(enc, surpriseRuleMode);
  const combatantsById = new Map((enc.combatants || []).map(c => [c.id, c]));

  // Header controls bar: Surprise rules segmented toggle + Roll NPCs / Roll All
  const sw5eBtn = _gmUiEl("button", {
    type: "button",
    id: "gmInitModeSw5eBtn",
    className: "gmInitSegBtn" + (!is55e ? " is-active" : ""),
    "data-surprise-mode": "sw5e-raw",
    "aria-pressed": String(!is55e)
  }, "SW5e RAW");
  sw5eBtn.addEventListener("click", () => {
    if (typeof setGmSurpriseRuleMode === "function") setGmSurpriseRuleMode("sw5e-raw");
    renderGmInitiativeModal();
  });

  const mode55eBtn = _gmUiEl("button", {
    type: "button",
    id: "gmInitMode55eBtn",
    className: "gmInitSegBtn" + (is55e ? " is-active" : ""),
    "data-surprise-mode": "5e-2024",
    "aria-pressed": String(is55e)
  }, "5.5e (Init Adv/Disadv)");
  mode55eBtn.addEventListener("click", () => {
    if (typeof setGmSurpriseRuleMode === "function") setGmSurpriseRuleMode("5e-2024");
    renderGmInitiativeModal();
  });

  const modeGroup = _gmUiEl("div", {
    id: "gmInitSurpriseModeGroup",
    className: "gmInitSegmented",
    role: "group",
    "aria-label": "Surprise rules"
  }, [sw5eBtn, mode55eBtn]);

  const rollNpcsBtn = _gmUiEl("button", {
    type: "button",
    id: "gmInitRollNpcsBtn",
    className: "gmSecondaryBtn"
  }, "Roll NPCs");
  rollNpcsBtn.addEventListener("click", () => {
    const consumableBonusIdsByCombatant = _gmInitGetCrbSelectionMap();
    const initiativeChoiceIdsByCombatant = _gmInitGetChoiceSelectionMap();
    const res = typeof bulkRollGmNpcInitiatives === "function"
      ? bulkRollGmNpcInitiatives({ consumableBonusIdsByCombatant, initiativeChoiceIdsByCombatant })
      : null;
    if (res && Array.isArray(res.rolls)) {
      for (const r of res.rolls) _gmInitModalState.lastRollsById.set(r.id, r);
    }
    if (res && Array.isArray(res.consumedConsumableBonuses)) {
      _gmInitClearConsumedCrbs(res.consumedConsumableBonuses);
    }
    if (res && Array.isArray(res.spentInitiativeChoices)) {
      _gmInitClearSpentChoices(res.spentInitiativeChoices);
    }
    renderGmInitiativeModal();
    renderGmWorkspace();
  });

  const rollAllBtn = _gmUiEl("button", {
    type: "button",
    id: "gmInitRollAllBtn",
    className: "gmSecondaryBtn"
  }, "Roll All");
  rollAllBtn.addEventListener("click", () => {
    const spendInspirationIds = Array.from(_gmInitModalState.spendInspirationById);
    const consumableBonusIdsByCombatant = _gmInitGetCrbSelectionMap();
    const initiativeChoiceIdsByCombatant = _gmInitGetChoiceSelectionMap();
    const res = typeof bulkRollGmInitiatives === "function"
      ? bulkRollGmInitiatives({ scope: "all", spendInspirationIds, consumableBonusIdsByCombatant, initiativeChoiceIdsByCombatant })
      : null;
    if (res && Array.isArray(res.rolls)) {
      for (const r of res.rolls) _gmInitModalState.lastRollsById.set(r.id, r);
    }
    if (res && Array.isArray(res.spentInspirationIds)) {
      for (const sid of res.spentInspirationIds) _gmInitModalState.spendInspirationById.delete(sid);
    }
    if (res && Array.isArray(res.consumedConsumableBonuses)) {
      _gmInitClearConsumedCrbs(res.consumedConsumableBonuses);
    }
    if (res && Array.isArray(res.spentInitiativeChoices)) {
      _gmInitClearSpentChoices(res.spentInitiativeChoices);
    }
    renderGmInitiativeModal();
    renderGmWorkspace();
  });

  const modeHint = is55e
    ? "5.5e: Surprised rolls Initiative with Disadvantage; Ambushing rolls with Advantage. Turn 1 actions remain normal."
    : "SW5e RAW: Surprised combatants cannot move, take Actions, Bonus Actions, or Reactions until Turn 1 ends.";

  const controlsBar = _gmUiEl("div", { className: "gmInitControlsBar" }, [
    _gmUiEl("div", { className: "gmInitModeWrap" }, [
      _gmUiEl("span", { className: "gmInitControlLabel" }, "Surprise rules"),
      modeGroup
    ]),
    _gmUiEl("div", { className: "gmInitRollActions" }, [rollNpcsBtn, rollAllBtn])
  ]);
  const modeNote = _gmUiEl("p", { id: "gmInitModeNote", className: "gmInitModeNote" }, modeHint);

  const bodyChildren = [controlsBar, modeNote];

  // Step A: Conditional onRollInitiative / onCombatStart Trigger Strip
  const collected = typeof collectGmInitiativeTriggers === "function"
    ? collectGmInitiativeTriggers(enc, { surpriseRuleMode })
    : { triggers: [] };
  const liveTriggers = Array.isArray(collected?.triggers) ? collected.triggers : [];
  const visibleTriggers = liveTriggers.filter(t => t && (t.applicable !== false || _gmInitModalState.appliedTriggers.has(t.id)));
  if (visibleTriggers.length > 0 || _gmInitModalState.appliedTriggers.size > 0) {
    const stripRows = [];
    const seenIds = new Set();

    for (const trig of visibleTriggers) {
      seenIds.add(trig.id);
      const isApplied = _gmInitModalState.appliedTriggers.has(trig.id);
      const isSkipped = _gmInitModalState.skippedTriggerIds.has(trig.id);
      const actor = combatantsById.get(trig.combatantId) || null;
      const appliedInfo = _gmInitModalState.appliedTriggers.get(trig.id) || null;

      const nameLink = _gmUiEl("button", {
        type: "button",
        className: "ruleLink gmInitTriggerLink"
      }, trig.name);
      nameLink.addEventListener("click", () => _gmOpenInitTriggerInfo(trig, actor, nameLink));

      const leftParts = [
        _gmUiEl("div", { className: "gmInitTriggerTop" }, [
          _gmUiEl("span", { className: "gmInitTriggerActor" }, trig.combatantName),
          nameLink,
          _gmUiEl("span", { className: "gmTag gmInitTriggerCost" }, trig.costLabel || "Free")
        ])
      ];
      if (trig.summary) {
        leftParts.push(_gmUiEl("p", { className: "gmInitTriggerSummary" }, trig.summary));
      }

      // Optional ally target picker for targetScope: "allies" | "selfOrAllies"
      const validIds = Array.isArray(trig.validTargetIds) ? trig.validTargetIds : [];
      const showTargetPicker = !isApplied && !isSkipped &&
        (trig.targetScope === "allies" || trig.targetScope === "selfOrAllies") &&
        (validIds.length > 1 || (trig.targetScope === "allies" && validIds.length === 1));
      let selectedTargetId = _gmInitModalState.targetSelectionByTriggerId.get(trig.id);
      if (!selectedTargetId || !validIds.includes(selectedTargetId)) {
        selectedTargetId = (trig.targetScope === "selfOrAllies" && validIds.includes(trig.combatantId))
          ? trig.combatantId
          : (validIds[0] || trig.combatantId);
        _gmInitModalState.targetSelectionByTriggerId.set(trig.id, selectedTargetId);
      }

      if (showTargetPicker) {
        const targetChips = validIds.map(tid => {
          const tObj = combatantsById.get(tid);
          const tName = tid === trig.combatantId ? ((tObj?.name || "Self") + " (Self)") : (tObj?.name || tid);
          const isSel = selectedTargetId === tid;
          const chip = _gmUiEl("button", {
            type: "button",
            className: "gmInitTargetChip" + (isSel ? " is-selected" : ""),
            "data-init-trigger-target": tid,
            "aria-pressed": String(isSel)
          }, tName);
          chip.addEventListener("click", () => {
            _gmInitModalState.targetSelectionByTriggerId.set(trig.id, tid);
            renderGmInitiativeModal();
          });
          return chip;
        });
        leftParts.push(_gmUiEl("div", {
          className: "gmInitTargetPicker",
          role: "group",
          "aria-label": "Target for " + trig.name
        }, [
          _gmUiEl("span", { className: "gmInitTargetLabel" }, "Target:"),
          ...targetChips
        ]));
      }

      const rightControls = [];
      if (isApplied) {
        const appliedTargetLabel = appliedInfo?.targetCombatantName && appliedInfo.targetCombatantId !== trig.combatantId
          ? ("Applied → " + appliedInfo.targetCombatantName)
          : "Applied";
        rightControls.push(_gmUiEl("span", { className: "gmTag is-party" }, appliedTargetLabel));
        const curUndoDepth = typeof getGmUndoStack === "function" ? getGmUndoStack(enc.id).length : null;
        const canUndoInline = appliedInfo && appliedInfo.undoDepth != null && curUndoDepth === appliedInfo.undoDepth;
        const undoBtn = _gmUiEl("button", {
          type: "button",
          className: "gmMiniBtn gmInitTriggerUndoBtn",
          "data-init-trigger-undo": trig.id,
          disabled: !canUndoInline,
          "aria-label": !canUndoInline ? "Undo (use top-bar Undo to revert later steps first)" : "Undo"
        }, "Undo");
        undoBtn.addEventListener("click", () => {
          const depthNow = typeof getGmUndoStack === "function" ? getGmUndoStack(enc.id).length : null;
          if (appliedInfo && appliedInfo.undoDepth != null && depthNow !== appliedInfo.undoDepth) return;
          if (typeof undoGmEncounter === "function") undoGmEncounter();
          _gmInitModalState.appliedTriggers.delete(trig.id);
          renderGmInitiativeModal();
          renderGmWorkspace();
        });
        rightControls.push(undoBtn);
      } else if (isSkipped) {
        rightControls.push(_gmUiEl("span", { className: "gmTag" }, "Skipped"));
        const restoreBtn = _gmUiEl("button", {
          type: "button",
          className: "gmMiniBtn",
          "data-init-trigger-restore": trig.id
        }, "Restore");
        restoreBtn.addEventListener("click", () => {
          _gmInitModalState.skippedTriggerIds.delete(trig.id);
          renderGmInitiativeModal();
        });
        rightControls.push(restoreBtn);
      } else {
        const useBtn = _gmUiEl("button", {
          type: "button",
          className: "gmPrimaryBtn gmCompactBtn gmInitTriggerUseBtn",
          "data-init-trigger-use": trig.id,
          disabled: !trig.canAfford,
          "aria-label": !trig.canAfford ? ("Use " + trig.name + " (" + (trig.blockedReason || "Unavailable") + ")") : null
        }, "Use");
        useBtn.addEventListener("click", () => {
          const res = typeof applyGmInitiativeTrigger === "function"
            ? applyGmInitiativeTrigger(trig.combatantId, trig.id, {
                targetCombatantId: selectedTargetId,
                surpriseRuleMode
              })
            : null;
          if (res && res.ok) {
            const undoDepth = typeof getGmUndoStack === "function" ? getGmUndoStack(enc.id).length : null;
            _gmInitModalState.appliedTriggers.set(trig.id, {
              name: trig.name,
              combatantId: trig.combatantId,
              combatantName: trig.combatantName,
              targetCombatantId: res.targetCombatantId,
              targetCombatantName: res.targetCombatantName,
              undoDepth
            });
            renderGmInitiativeModal();
            renderGmWorkspace();
          }
        });
        const skipBtn = _gmUiEl("button", {
          type: "button",
          className: "gmMiniBtn gmInitTriggerSkipBtn",
          "data-init-trigger-skip": trig.id
        }, "Skip");
        skipBtn.addEventListener("click", () => {
          _gmInitModalState.skippedTriggerIds.add(trig.id);
          renderGmInitiativeModal();
        });
        rightControls.push(useBtn, skipBtn);
      }

      const rowCls = ["gmInitTriggerRow"];
      if (isApplied) rowCls.push("is-applied");
      else if (isSkipped) rowCls.push("is-skipped");
      else if (!trig.canAfford) rowCls.push("is-unavailable");

      stripRows.push(_gmUiEl("div", {
        className: rowCls.join(" "),
        "data-init-trigger-id": trig.id,
        "data-init-trigger-actor": trig.combatantId
      }, [
        _gmUiEl("div", { className: "gmInitTriggerLeft" }, leftParts),
        _gmUiEl("div", { className: "gmInitTriggerActions" }, rightControls)
      ]));
    }

    bodyChildren.push(_gmUiEl("section", {
      id: "gmInitTriggerStrip",
      className: "gmInitTriggerStrip",
      "aria-label": "Initiative and start-of-combat triggers"
    }, [
      _gmUiEl("div", { className: "gmInitSectionHead" }, [
        _gmUiEl("h3", { className: "gmInitSectionTitle" }, "Initiative & Round 1 Triggers"),
        _gmUiEl("span", { className: "gmTag is-acting" }, visibleTriggers.filter(t => t.applicable !== false && t.canAfford).length + " ready")
      ]),
      _gmUiEl("div", { className: "gmInitTriggerList" }, stripRows)
    ]));
  }

  // Step B: Combatant & Squad Initiative Table
  const tableRows = rows.map(row => {
    const p = row.initProfile;
    const totalDisplay = p.totalDisplay || _gmFormatSignedInitMod(p.mod, p.bonusDiceTokens || []);
    const modBadges = [];
    if (p.rollMode === "advantage") {
      modBadges.push(_gmUiEl("span", { className: "gmTag is-party", "data-init-badge": "adv" }, "Adv"));
    } else if (p.rollMode === "disadvantage") {
      modBadges.push(_gmUiEl("span", { className: "gmTag is-danger", "data-init-badge": "disadv" }, "Disadv"));
    } else if (p.isStraightCancel) {
      modBadges.push(_gmUiEl("span", { className: "gmTag is-acting", "data-init-badge": "straight" }, "Straight"));
    }
    if (p.minRollFloor > 0) {
      modBadges.push(_gmUiEl("span", { className: "gmTag", "data-init-badge": "floor" }, "Min " + p.minRollFloor));
    }
    if (p.noSurprise) {
      modBadges.push(_gmUiEl("span", { className: "gmTag", "data-init-badge": "no-surprise" }, "No Surprise"));
    }
    const lastRoll = _gmInitModalState.lastRollsById.get(row.id);
    if (lastRoll && lastRoll.total === row.initiative) {
      modBadges.push(_gmUiEl("span", { className: "gmInitRollPill" }, _gmFormatRollBreakdown(lastRoll)));
    }

    const modBtn = _gmUiEl("button", {
      type: "button",
      className: "gmInitMod",
      "data-init-mod": String(p.mod),
      "data-init-display": totalDisplay,
      "aria-label": row.name + " initiative modifier " + totalDisplay + " — inspect formula"
    }, totalDisplay);
    modBtn.addEventListener("click", () => {
      const facts = [
        ["Roll Mode", p.rollModeLabel || "Normal roll"]
      ];
      if (p.minRollFloor > 0) facts.push(["Minimum Roll", String(p.minRollFloor)]);
      if (p.noSurprise) facts.push(["Surprise", "Cannot be surprised" + (p.noSurpriseSources?.length ? (" (" + p.noSurpriseSources.join(", ") + ")") : "")]);
      const noteText = Array.isArray(p.notes) && p.notes.length ? p.notes.join(" · ") : "";
      const formula = p.formulaSpec || buildFormulaSpec({
        label: "Initiative",
        rule: "1d20 + " + (p.formulaRule || p.ability || "Dexterity"),
        terms: [{ label: p.ability || "Dexterity", value: p.mod, signed: true }],
        total: totalDisplay
      });
      if (typeof showMathPopover === "function") {
        showMathPopover(modBtn, row.name + " — Initiative", facts, noteText, [], formula);
      } else {
        showInfo(row.name + " — Initiative", [["Formula", (formula.rule || "Initiative") + " = " + (formula.total || totalDisplay)], ...facts], noteText, { trigger: modBtn });
      }
    });

    const sideBadge = row.kind === "squad"
      ? _gmUiEl("span", { className: "gmTag" }, "Squad · " + row.count)
      : _gmUiEl("span", { className: "gmTag" + (row.side === "party" ? " is-party" : "") }, _gmSideLabel(row.side));

    const surprisedBtn = _gmUiEl("button", {
      type: "button",
      className: "gmInitStateBtn" + (row.surprised ? " is-surprised" : ""),
      "data-init-surprised-id": row.id,
      "aria-pressed": String(row.surprised),
      disabled: Boolean(p.noSurprise),
      "aria-label": p.noSurprise ? "Surprised (immune to surprise)" : null
    }, p.noSurprise ? "Immune to surprise" : "Surprised");
    surprisedBtn.addEventListener("click", () => {
      if (row.kind === "squad") {
        _gmToggleSquadInitFlag(enc, row.id, "surprised", !row.surprised);
      } else if (typeof setGmCombatantSurprised === "function") {
        setGmCombatantSurprised(row.id, !row.surprised);
      }
      renderGmInitiativeModal();
      renderGmWorkspace();
    });

    const stateControls = [surprisedBtn];
    if (is55e) {
      const ambushBtn = _gmUiEl("button", {
        type: "button",
        className: "gmInitStateBtn" + (row.ambushing ? " is-ambushing" : ""),
        "data-init-ambushing-id": row.id,
        "aria-pressed": String(row.ambushing)
      }, "Ambushing");
      ambushBtn.addEventListener("click", () => {
        if (row.kind === "squad") {
          _gmToggleSquadInitFlag(enc, row.id, "ambushing", !row.ambushing);
        } else if (typeof setGmCombatantAmbushing === "function") {
          setGmCombatantAmbushing(row.id, !row.ambushing);
        }
        renderGmInitiativeModal();
        renderGmWorkspace();
      });
      stateControls.push(ambushBtn);
    }

    if (row.kind === "combatant" && p.canSpendInspiration) {
      const inspActive = Boolean(p.spendInspiration);
      const inspBtn = _gmUiEl("button", {
        type: "button",
        className: "gmInitStateBtn" + (inspActive ? " is-inspired" : ""),
        "data-gm-spend-inspiration": "true",
        "data-init-inspire-id": row.id,
        "aria-pressed": String(inspActive)
      }, inspActive ? "Spending Inspiration" : "Spend Inspiration");
      inspBtn.addEventListener("click", () => {
        if (_gmInitModalState.spendInspirationById.has(row.id)) {
          _gmInitModalState.spendInspirationById.delete(row.id);
        } else {
          _gmInitModalState.spendInspirationById.add(row.id);
        }
        renderGmInitiativeModal();
      });
      stateControls.push(inspBtn);
    }

    if (row.kind === "combatant" && Array.isArray(p.consumableRollBonuses) && p.consumableRollBonuses.length) {
      const selSet = _gmInitModalState.consumableBonusIdsById.get(row.id) || new Set();
      for (const crb of p.consumableRollBonuses) {
        if (!crb || !crb.id) continue;
        const crbId = String(crb.id);
        const isInc = selSet.has(crbId);
        const crbTitle = crb.label || crb.effectName || "Bonus";
        const bonusTxt = crb.bonusDisplay ? (" (" + crb.bonusDisplay + ")") : "";
        const btnText = (isInc ? "Included: " : "Include ") + crbTitle + bonusTxt;
        const crbBtn = _gmUiEl("button", {
          type: "button",
          className: "gmInitStateBtn" + (isInc ? " is-inspired" : ""),
          "data-gm-init-crb-id": crbId,
          "data-init-crb-combatant": row.id,
          "aria-pressed": String(isInc),
          "aria-label": (isInc ? "Included " : "Include ") + crbTitle + bonusTxt + (crb.endsPowerOnUse ? " — ends Concentration on use" : "")
        }, btnText);
        crbBtn.addEventListener("click", () => {
          let cur = _gmInitModalState.consumableBonusIdsById.get(row.id);
          if (!cur) {
            cur = new Set();
            _gmInitModalState.consumableBonusIdsById.set(row.id, cur);
          }
          if (cur.has(crbId)) {
            cur.delete(crbId);
            if (!cur.size) _gmInitModalState.consumableBonusIdsById.delete(row.id);
          } else {
            cur.add(crbId);
          }
          renderGmInitiativeModal();
        });
        stateControls.push(crbBtn);
      }
    }

    if (row.kind === "combatant" && Array.isArray(p.initiativeChoices) && p.initiativeChoices.length) {
      const selChoiceSet = _gmInitModalState.initiativeChoiceIdsById.get(row.id) || new Set();
      for (const ch of p.initiativeChoices) {
        if (!ch || !ch.id) continue;
        const chId = String(ch.id);
        const isInc = Boolean(!ch.blocked && selChoiceSet.has(chId));
        const bonusTxt = ch.bonusDisplay ? (" (" + ch.bonusDisplay + ")") : "";
        const costTxt = ch.costLabel ? (" · " + ch.costLabel) : "";
        const btnText = ch.blocked
          ? (ch.name + (ch.blockedReason ? (" — " + ch.blockedReason) : " — Unavailable"))
          : ((isInc ? "Included: " : "Include ") + ch.name + bonusTxt + costTxt);
        const chBtn = _gmUiEl("button", {
          type: "button",
          className: "gmInitStateBtn" + (isInc ? " is-inspired" : ""),
          "data-gm-init-choice-id": chId,
          "data-init-choice-combatant": row.id,
          "aria-pressed": String(isInc),
          "aria-label": ch.blocked
            ? (ch.name + " unavailable: " + (ch.blockedReason || "Unavailable"))
            : ((isInc ? "Included " : "Include ") + ch.name + bonusTxt + costTxt),
          disabled: Boolean(ch.blocked)
        }, btnText);
        if (!ch.blocked) {
          chBtn.addEventListener("click", () => {
            let cur = _gmInitModalState.initiativeChoiceIdsById.get(row.id);
            if (!cur) {
              cur = new Set();
              _gmInitModalState.initiativeChoiceIdsById.set(row.id, cur);
            }
            if (cur.has(chId)) {
              cur.delete(chId);
              if (!cur.size) _gmInitModalState.initiativeChoiceIdsById.delete(row.id);
            } else {
              cur.add(chId);
            }
            renderGmInitiativeModal();
          });
        }
        stateControls.push(chBtn);
      }
    }

    const rollInput = _gmUiEl("input", {
      type: "number",
      className: "gmInitInput",
      "data-init-input-id": row.id,
      "data-init-input-kind": row.kind,
      value: row.initiative !== null ? String(row.initiative) : "",
      placeholder: "—",
      "aria-label": "Initiative for " + row.name
    });
    rollInput.addEventListener("change", () => {
      const raw = String(rollInput.value || "").trim();
      const val = raw === "" ? null : Math.trunc(Number(raw));
      if (val !== null && !Number.isFinite(val)) return;
      _gmInitModalState.lastRollsById.delete(row.id);
      if (row.kind === "squad" && typeof setGmSquadInitiative === "function") {
        setGmSquadInitiative(row.id, val);
      } else if (row.kind === "combatant" && typeof setGmCombatantInitiative === "function") {
        setGmCombatantInitiative(row.id, val);
      }
      renderGmInitiativeModal();
      renderGmWorkspace();
    });

    const rowRollBtn = _gmUiEl("button", {
      type: "button",
      className: "gmMiniBtn gmInitRowRollBtn",
      "data-init-roll-id": row.id
    }, "Roll");
    rowRollBtn.addEventListener("click", () => {
      const spendInspirationIds = _gmInitModalState.spendInspirationById.has(row.id) ? [row.id] : [];
      const consumableBonusIdsByCombatant = _gmInitGetCrbSelectionMap([row.id]);
      const initiativeChoiceIdsByCombatant = _gmInitGetChoiceSelectionMap([row.id]);
      const res = typeof bulkRollGmInitiatives === "function"
        ? bulkRollGmInitiatives({ scope: "ids", ids: [row.id], mode: "all", spendInspirationIds, consumableBonusIdsByCombatant, initiativeChoiceIdsByCombatant })
        : null;
      if (res && Array.isArray(res.rolls) && res.rolls[0]) {
        _gmInitModalState.lastRollsById.set(row.id, res.rolls[0]);
      }
      if (res && Array.isArray(res.spentInspirationIds)) {
        for (const sid of res.spentInspirationIds) _gmInitModalState.spendInspirationById.delete(sid);
      }
      if (res && Array.isArray(res.consumedConsumableBonuses)) {
        _gmInitClearConsumedCrbs(res.consumedConsumableBonuses);
      }
      if (res && Array.isArray(res.spentInitiativeChoices)) {
        _gmInitClearSpentChoices(res.spentInitiativeChoices);
      }
      renderGmInitiativeModal();
      renderGmWorkspace();
    });

    return _gmUiEl("div", {
      className: "gmInitRow" + (row.initiative === null ? " is-unrolled" : ""),
      "data-init-row-id": row.id,
      "data-init-row-kind": row.kind
    }, [
      _gmUiEl("div", { className: "gmInitActorCell" }, [
        _gmUiEl("span", { className: "gmInitActorName" }, row.name),
        sideBadge
      ]),
      _gmUiEl("div", { className: "gmInitModCell" }, [
        modBtn,
        ...modBadges
      ]),
      _gmUiEl("div", { className: "gmInitStateCell" }, stateControls),
      _gmUiEl("div", { className: "gmInitRollCell" }, [rollInput, rowRollBtn])
    ]);
  });

  bodyChildren.push(_gmUiEl("section", {
    id: "gmInitTableSection",
    className: "gmInitTableSection",
    "aria-label": "Combatant and squad initiative"
  }, [
    _gmUiEl("div", { className: "gmInitSectionHead" }, [
      _gmUiEl("h3", { className: "gmInitSectionTitle" }, "Combatant & Squad Initiative"),
      _gmUiEl("span", { className: "gmTag" }, rows.length + (rows.length === 1 ? " entry" : " entries"))
    ]),
    _gmUiEl("div", { id: "gmInitTable", className: "gmInitTable" }, tableRows)
  ]));

  body.replaceChildren(...bodyChildren);

  // Footer: unrolled warning + Roll remaining & start + Lock Order & Begin Round 1
  const unrolledCount = rows.filter(r => r.initiative === null).length;
  const footerLeft = [];
  if (unrolledCount > 0) {
    const rollRemBtn = _gmUiEl("button", {
      type: "button",
      id: "gmInitRollRemainingStartBtn",
      className: "gmSecondaryBtn gmCompactBtn"
    }, "Roll remaining & start");
    rollRemBtn.addEventListener("click", () => {
      _gmCommitStartCombatFromModal({ rollUnrolled: true });
    });
    footerLeft.push(_gmUiEl("div", { id: "gmInitUnrolledWarn", className: "gmInitUnrolledWarn", role: "status" }, [
      _gmUiEl("span", { className: "gmInitUnrolledText" }, unrolledCount + (unrolledCount === 1 ? " combatant still needs initiative." : " combatants still need initiative.")),
      rollRemBtn
    ]));
  }

  const cancelBtn = _gmUiEl("button", {
    type: "button",
    id: "gmInitCancelBtn",
    className: "gmSecondaryBtn"
  }, "Cancel");
  cancelBtn.addEventListener("click", () => _closeGmInitiativeModal());

  const confirmBtn = _gmUiEl("button", {
    type: "button",
    id: "gmInitConfirmStartBtn",
    className: "gmPrimaryBtn"
  }, "Lock Order & Begin Round 1");
  confirmBtn.addEventListener("click", () => _gmCommitStartCombatFromModal());

  footer.replaceChildren(
    _gmUiEl("div", { className: "gmInitFooterLeft" }, footerLeft),
    _gmUiEl("div", { className: "gmInitFooterActions" }, [cancelBtn, confirmBtn])
  );
}

function openGmInitiativeModal(triggerEl = null) {
  const resolvedTrigger = triggerEl || document.activeElement || null;
  _gmInitModalState.triggerEl = resolvedTrigger;
  const dlg = _ensureGmInitiativeModal(resolvedTrigger);
  if (!dlg) return null;
  const enc = typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null;
  const targetEncId = enc?.id || null;
  const openSeq = ++_gmInitModalState.openSeq;
  if (_gmInitModalState.encounterId !== targetEncId) {
    _gmInitModalState.encounterId = targetEncId;
    _gmInitModalState.skippedTriggerIds.clear();
    _gmInitModalState.appliedTriggers.clear();
    _gmInitModalState.targetSelectionByTriggerId.clear();
    _gmInitModalState.lastRollsById.clear();
    _gmInitModalState.spendInspirationById.clear();
    _gmInitModalState.consumableBonusIdsById.clear();
    _gmInitModalState.initiativeChoiceIdsById.clear();
  }
  renderGmInitiativeModal();
  if (typeof dlg.showModal === "function" && !dlg.open) {
    dlg.showModal();
  }
  if (enc && typeof ensureEncounterCatalogs === "function") {
    ensureEncounterCatalogs(enc).then(loaded => {
      if (!loaded) return;
      if (!dlg.open || _gmInitModalState.openSeq !== openSeq) return;
      const curEnc = typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null;
      if (!curEnc || curEnc.id !== targetEncId) return;
      refreshCatalogCaches();
      refreshConditionCatalogs();
      invalidateClassOptionCache();
      renderGmInitiativeModal();
      if (_gmHostEl && !_gmHostEl.hidden) {
        if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
        else renderGmWorkspace();
      }
    }).catch(() => {});
  }
  const focusTarget = document.getElementById("gmInitRollNpcsBtn") || document.getElementById("gmInitConfirmStartBtn");
  if (focusTarget && typeof focusTarget.focus === "function") focusTarget.focus();
  return dlg;
}

/* ---------- Wave-Deploy Mid-Combat Initiative Prompt Banner ---------- */

function recordGmWaveDeployNotice(encounterId, deployResult) {
  const eid = String(encounterId || "").trim();
  if (!eid || !deployResult || !deployResult.ok) return;
  const activeEnc = typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null;
  if (activeEnc && activeEnc.id === eid) _gmHydrateActiveEncounterCatalogs(activeEnc);
  _gmWaveDeployNotices[eid] = {
    id: "wave-" + deployResult.waveId + "-" + Date.now(),
    waveId: deployResult.waveId,
    waveName: String(deployResult.waveName || "Reinforcement Wave"),
    deployedCombatantIds: Array.isArray(deployResult.deployedCombatantIds) ? deployResult.deployedCombatantIds.slice() : [],
    deployedSquadIds: Array.isArray(deployResult.deployedSquadIds) ? deployResult.deployedSquadIds.slice() : [],
    rolls: Array.isArray(deployResult.rolls) ? deployResult.rolls.slice() : [],
    skippedTriggerIds: new Set()
  };
}

function getGmWaveDeployNotice(encounterId) {
  const eid = String(encounterId || "").trim();
  return eid ? (_gmWaveDeployNotices[eid] || null) : null;
}

function dismissGmWaveDeployNotice(encounterId) {
  const eid = String(encounterId || "").trim();
  if (eid) delete _gmWaveDeployNotices[eid];
}

function renderGmWaveDeployNoticeBanner(slotEl, ctx) {
  if (!slotEl || !ctx || !ctx.encounter) return false;
  const enc = ctx.encounter;
  const notice = getGmWaveDeployNotice(enc.id);
  if (!notice) return false;
  if (!enc.started) {
    dismissGmWaveDeployNotice(enc.id);
    return false;
  }

  const deployedRows = [];
  const squadIdSet = new Set(notice.deployedSquadIds || []);
  const rollById = new Map((notice.rolls || []).map(r => [r.id, r]));
  const combatantsById = new Map((enc.combatants || []).map(c => [c.id, c]));

  for (const sqId of squadIdSet) {
    const sq = (enc.squads || []).find(s => s && s.id === sqId);
    if (!sq) continue;
    deployedRows.push({ kind: "squad", id: sq.id, name: sq.name, initiative: sq.initiative, roll: rollById.get(sq.id) || null });
  }
  for (const cid of (notice.deployedCombatantIds || [])) {
    const c = combatantsById.get(cid);
    if (!c || c.squadId) continue;
    deployedRows.push({ kind: "combatant", id: c.id, name: c.name, initiative: c.initiative, roll: rollById.get(c.id) || null });
  }

  const rowEls = deployedRows.map(dr => {
    const input = _gmUiEl("input", {
      type: "number",
      className: "gmInitInput gmWaveInitInput",
      "data-wave-init-id": dr.id,
      "data-wave-init-kind": dr.kind,
      value: dr.initiative !== null && dr.initiative !== undefined ? String(dr.initiative) : "",
      placeholder: "—",
      "aria-label": "Initiative for " + dr.name
    });
    input.addEventListener("change", () => {
      const raw = String(input.value || "").trim();
      const val = raw === "" ? null : Math.trunc(Number(raw));
      if (val !== null && !Number.isFinite(val)) return;
      if (dr.kind === "squad" && typeof setGmSquadInitiative === "function") {
        setGmSquadInitiative(dr.id, val);
      } else if (typeof setGmCombatantInitiative === "function") {
        setGmCombatantInitiative(dr.id, val);
      }
      renderGmWorkspace();
    });
    const rerollBtn = _gmUiEl("button", {
      type: "button",
      className: "gmMiniBtn",
      "data-wave-reroll-id": dr.id
    }, "Reroll");
    rerollBtn.addEventListener("click", () => {
      const res = typeof bulkRollGmInitiatives === "function"
        ? bulkRollGmInitiatives({ scope: "ids", ids: [dr.id], mode: "all" })
        : null;
      if (res && Array.isArray(res.rolls) && res.rolls[0]) {
        notice.rolls = notice.rolls.filter(r => r.id !== dr.id).concat([res.rolls[0]]);
      }
      renderGmWorkspace();
    });
    return _gmUiEl("div", { className: "gmWaveDeployRow", "data-wave-deployed-id": dr.id }, [
      _gmUiEl("span", { className: "gmWaveDeployName" }, dr.name),
      dr.roll ? _gmUiEl("span", { className: "gmInitRollPill" }, _gmFormatRollBreakdown(dr.roll)) : null,
      _gmUiEl("span", { className: "gmWaveDeployInitCtrl" }, [
        _gmUiEl("span", { className: "gmWaveDeployInitLbl" }, "Init"),
        input,
        rerollBtn
      ])
    ]);
  });

  // Check arriving wave's onRollInitiative / onCombatStart triggers
  const waveTriggers = typeof collectGmInitiativeTriggers === "function"
    ? (collectGmInitiativeTriggers(enc, { combatantIds: notice.deployedCombatantIds }).triggers || [])
        .filter(t => t.canAfford && !notice.skippedTriggerIds.has(t.id))
    : [];
  const trigEls = waveTriggers.map(trig => {
    const useBtn = _gmUiEl("button", {
      type: "button",
      className: "gmPrimaryBtn gmCompactBtn",
      "data-wave-trigger-use": trig.id
    }, "Use");
    useBtn.addEventListener("click", () => {
      if (typeof applyGmInitiativeTrigger === "function") {
        applyGmInitiativeTrigger(trig.combatantId, trig.id);
        renderGmWorkspace();
      }
    });
    const skipBtn = _gmUiEl("button", {
      type: "button",
      className: "gmMiniBtn",
      "data-wave-trigger-skip": trig.id
    }, "Skip");
    skipBtn.addEventListener("click", () => {
      notice.skippedTriggerIds.add(trig.id);
      renderGmWorkspace();
    });
    return _gmUiEl("div", { className: "gmWaveDeployTriggerRow", "data-wave-trigger-id": trig.id }, [
      _gmUiEl("span", { className: "gmWaveDeployTriggerText" }, trig.combatantName + " · " + trig.name + " (" + (trig.costLabel || "Free") + ")"),
      _gmUiEl("span", { className: "gmWaveDeployTriggerBtns" }, [useBtn, skipBtn])
    ]);
  });

  const dismissBtn = _gmUiEl("button", {
    type: "button",
    id: "gmWaveDeployDismissBtn",
    className: "gmSecondaryBtn gmTurnBannerAckBtn"
  }, "Dismiss");
  dismissBtn.addEventListener("click", () => {
    _flushGmInitInputs(slotEl, { skipRender: true });
    dismissGmWaveDeployNotice(enc.id);
    renderGmWorkspace();
  });

  const banner = _gmUiEl("section", {
    id: "gmWaveDeployNotice",
    className: "gmWaveDeployNotice",
    role: "status",
    "aria-live": "polite",
    "data-wave-id": notice.waveId
  }, [
    _gmUiEl("div", { className: "gmWaveDeployBody" }, [
      _gmUiEl("div", { className: "gmWaveDeployTop" }, [
        _gmUiEl("span", { className: "gmTag is-blue" }, "Reinforcements · Rd " + Math.max(1, enc.round || 1)),
        _gmUiEl("strong", { className: "gmWaveDeployTitle" }, notice.waveName + " deployed")
      ]),
      _gmUiEl("p", { className: "gmWaveDeploySub" }, "Inserted into initiative order without shifting the active turn. Adjust any roll below if needed."),
      rowEls.length ? _gmUiEl("div", { className: "gmWaveDeployRows" }, rowEls) : null,
      trigEls.length ? _gmUiEl("div", { className: "gmWaveDeployTriggers" }, trigEls) : null
    ]),
    _gmUiEl("div", { className: "gmWaveDeployActions" }, [dismissBtn])
  ]);

  slotEl.appendChild(banner);
  slotEl.hidden = false;
  return true;
}


/* ---------- Pass 7.17y.6 — Lair Action Turn Panel, Off-Turn Interrupts Strip & Post-Rest Trigger Banner ---------- */

function renderGmLairTurnPanel(stageEl, ctx) {
  if (!stageEl || !ctx || !ctx.encounter || !ctx.inspectedEntry) return false;
  const enc = ctx.encounter;
  const entry = ctx.inspectedEntry;
  const ownerId = entry.lairOwnerId || entry.combatantId || entry.id;
  const owner = (Array.isArray(enc.combatants) ? enc.combatants : []).find(c => c && c.id === ownerId) || null;
  stageEl.replaceChildren();
  if (!owner) {
    stageEl.appendChild(_gmUiEl("p", { className: "gmEmptyLead" }, "Lair owner not found in encounter."));
    return false;
  }

  const lairInfo = typeof _gmResolveCombatantLairInfo === "function"
    ? _gmResolveCombatantLairInfo(owner)
    : { hasLair: false, initiativeCount: 20, intro: "", actions: [] };

  const viewBossBtn = _gmUiEl("button", {
    type: "button",
    id: "gmLairViewOwnerBtn",
    className: "gmSecondaryBtn gmMiniBtn"
  }, "View " + owner.name);
  viewBossBtn.addEventListener("click", () => {
    const ownerTurnKey = typeof gmTurnKeyForCombatant === "function" ? gmTurnKeyForCombatant(owner.id) : ("combatant:" + owner.id);
    inspectGmCombatantTurnView(ownerTurnKey, { openTurnView: true });
  });

  const rows = (lairInfo.actions || []).map((act, idx) => {
    const nm = String(act.name || ("Lair Action " + (idx + 1))).trim();
    const rawText = String(act.text || act.description || "").trim();
    const ag = Array.isArray(act.effects) ? act.effects.find(e => e && e.type === "actionGrant") : null;
    const summary = String(ag?.summary || rawText).trim();
    const truncated = summary.length > 180 ? (summary.slice(0, 177) + "…") : summary;

    const inspectBtn = _gmUiEl("button", {
      type: "button",
      className: "ruleLink gmLairActionNameBtn",
      "data-gm-lair-inspect": String(idx)
    }, nm);
    inspectBtn.addEventListener("click", () => {
      const facts = [
        ["Lair Owner", owner.name],
        ["Timing", "Initiative " + lairInfo.initiativeCount + " (loses ties)"]
      ];
      if (act.save?.ability) {
        facts.push(["Saving Throw", (act.save.dc ? ("DC " + act.save.dc + " ") : "") + act.save.ability]);
      }
      showInfo(nm, facts, rawText || summary || "Lair action effect.", { trigger: inspectBtn });
    });

    const lairDispatch = typeof resolveGmOffTurnActionDispatch === "function"
      ? resolveGmOffTurnActionDispatch(owner, act, "lair", { encounter: enc })
      : null;
    const useBtnAttrs = {
      type: "button",
      className: "gmPrimaryBtn gmMiniBtn gmLairUseBtn" + (lairDispatch?.instantZeroModal ? " is-instant-zero-modal" : ""),
      "data-gm-lair-use": String(idx),
      "data-gm-dispatch-kind": lairDispatch?.dispatchKind || "targeted"
    };
    if (!lairDispatch?.instantZeroModal) useBtnAttrs["aria-haspopup"] = "dialog";
    const useBtn = _gmUiEl("button", useBtnAttrs, "Use");
    useBtn.addEventListener("click", () => {
      const liveEnc = (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null) || enc;
      const liveOwner = (Array.isArray(liveEnc?.combatants) ? liveEnc.combatants : []).find(c => c && c.id === owner.id) || owner;
      const d = typeof resolveGmOffTurnActionDispatch === "function"
        ? resolveGmOffTurnActionDispatch(liveOwner, act, "lair", { encounter: liveEnc })
        : null;
      if (d && (d.dispatchKind === "selfToggle" || d.dispatchKind === "utility")) {
        if (typeof executeGmCapabilityAction === "function") {
          const res = executeGmCapabilityAction(liveOwner.id, d.executeSpec || { name: nm, zone: "lair", resolutionKind: d.dispatchKind }, { encounterId: liveEnc?.id, zone: "lair" });
          if (typeof _syncHostTopBarAndFeedback === "function") {
            const msg = typeof _gmDetFormatCapabilityActionFeedback === "function"
              ? _gmDetFormatCapabilityActionFeedback(res)
              : (res?.ok ? (liveOwner.name + " used Lair Action: " + nm + ".") : (res?.blockedReason || res?.reason || "Lair action unavailable."));
            _syncHostTopBarAndFeedback(msg);
          }
          if (res && res.ok) {
            if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
            else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
          }
        }
        return;
      }
      if (d && d.dispatchKind === "delegated" && typeof _gmDetDispatchDelegatedAction === "function") {
        _gmDetDispatchDelegatedAction(liveOwner.id, d.delegation, {
          encounter: liveEnc,
          actor: liveOwner,
          zone: "lair",
          actionName: nm,
          trigger: useBtn
        });
        return;
      }
      if (d && d.dispatchKind === "standardAction" && d.standardActionId) {
        if (d.instantZeroModal && typeof _createGmStandardActionExecuteContext === "function") {
          const stdCtx = _createGmStandardActionExecuteContext(liveOwner.id, liveEnc, { isSquad: false });
          stdCtx.executeAction(d.standardActionId, { zone: "special", trigger: useBtn });
          return;
        }
        if (!d.instantZeroModal && typeof openGmStandardActionModal === "function") {
          openGmStandardActionModal(liveOwner.id, d.standardActionId, {
            encounter: liveEnc,
            encounterId: liveEnc?.id || null,
            zone: "special",
            trigger: useBtn
          });
          return;
        }
      }
      if (typeof openGmActionResolutionModal === "function") {
        const mSpec = d?.modalSpec || {
          name: nm,
          zone: "lair",
          kind: act.save ? "save" : (act.attack ? "attack" : "special"),
          mode: act.damage || act.attack || act.save ? "damage" : "condition",
          save: act.save || null,
          attack: act.attack || null,
          damageFormula: act.damage || act.attack?.damage || "",
          damageType: act.damageType || act.attack?.damageType || "",
          summary: rawText || summary,
          rulesText: rawText || summary
        };
        openGmActionResolutionModal(liveOwner.id, mSpec, { encounter: liveEnc, trigger: useBtn });
      }
    });

    return _gmUiEl("div", { className: "gmLairActionRow", "data-gm-lair-row": String(idx), "data-gm-dispatch-kind": lairDispatch?.dispatchKind || "targeted" }, [
      _gmUiEl("div", { className: "gmLairActionMain" }, [
        inspectBtn,
        truncated ? _gmUiEl("p", { className: "gmLairActionSummary" }, truncated) : null
      ]),
      _gmUiEl("div", { className: "gmLairActionControls" }, [useBtn])
    ]);
  });

  const panel = _gmUiEl("section", {
    id: "gmLairTurnPanel",
    className: "gmLairTurnPanel",
    "aria-label": owner.name + " Lair Actions",
    "data-gm-lair-owner": owner.id
  }, [
    _gmUiEl("div", { className: "gmLairTurnHead" }, [
      _gmUiEl("div", { className: "gmLairTurnTitleWrap" }, [
        _gmUiEl("span", { className: "gmTag is-lair" }, "Init " + lairInfo.initiativeCount),
        (() => {
          const lairUsed = Boolean(owner?.turnEconomy?.lairActionUsed);
          const lairRem = lairUsed ? 0 : 1;
          const nextRem = lairUsed ? 1 : 0;
          const lairPipBtn = _gmUiEl("button", {
            type: "button",
            className: "pip is-turn-pip" + (lairUsed ? "" : " is-filled"),
            "data-turn-pip-slot": "lair",
            "data-pip-index": "1",
            "data-value": String(nextRem),
            "aria-pressed": String(!lairUsed),
            "aria-label": "Lair Action 1 of 1 · " + (lairUsed ? "Spent" : "Ready") + " · Set to " + nextRem + " of 1",
            disabled: Boolean(owner?.defeated)
          }, [makeTurnPipSvg("lair")]);
          lairPipBtn.addEventListener("click", () => {
            if (lairPipBtn.disabled) return;
            const res = lairUsed
              ? refundGmTurnSlot(owner.id, "lair", { label: "Refund Lair Action (" + owner.name + ")" })
              : spendGmTurnSlot(owner.id, "lair", { label: "Spend Lair Action (" + owner.name + ")" });
            if (res && res.ok) {
              renderGmWorkspace();
              _syncHostTopBarAndFeedback(owner.name + ": Lair Action " + (lairUsed ? "refunded (1/1)." : "spent (0/1)."));
            }
          });
          return _gmUiEl("span", {
            id: "gmLairTurnSlotPip",
            className: "gmEconStatusPill is-slot-lair is-gold" + (lairUsed ? " is-spent" : ""),
            "data-gm-econ-slot": "lair",
            "data-gm-econ-state": lairUsed ? "spent" : "ready"
          }, [
            "Lair " + lairRem + "/1",
            _gmUiEl("span", { className: "pipGroup", role: "group", "aria-label": "Lair Action (" + lairRem + " of 1)" }, [lairPipBtn])
          ]);
        })(),
        _gmUiEl("h3", { className: "gmLairTurnTitle" }, owner.name + " — Lair Actions")
      ]),
      viewBossBtn
    ]),
    lairInfo.intro
      ? _gmUiEl("p", { className: "gmLairTurnIntro" }, lairInfo.intro)
      : _gmUiEl("p", { className: "gmLairTurnIntro" }, "On initiative count " + lairInfo.initiativeCount + " (losing initiative ties), " + owner.name + " can take one lair action."),
    _gmUiEl("div", { className: "gmLairActionList" }, rows)
  ]);

  stageEl.appendChild(panel);
  return true;
}

function renderGmOffTurnInterruptStrip(slotEl, ctx) {
  if (!slotEl || !ctx || !ctx.encounter || !ctx.encounter.started) return false;
  if (typeof collectGmOffTurnInterrupts !== "function") return false;
  const enc = ctx.encounter;
  const data = collectGmOffTurnInterrupts(enc);
  if (!data || data.totalCount <= 0) return false;

  const hasPriority = data.legendaryReady.length > 0 || data.readiedActions.length > 0;
  const isOpen = Object.prototype.hasOwnProperty.call(_gmOffTurnStripOpenByEncounter, enc.id)
    ? Boolean(_gmOffTurnStripOpenByEncounter[enc.id])
    : hasPriority;

  const summaryBits = [];
  if (data.legendaryReady.length) summaryBits.push("Legendary (" + data.legendaryReady.length + ")");
  if (data.readiedActions.length) summaryBits.push("Readied (" + data.readiedActions.length + ")");
  if (data.readyReactors.length) summaryBits.push("Reactions (" + data.readyReactors.length + ")");

  const toggleBtn = _gmUiEl("button", {
    type: "button",
    id: "gmOffTurnToggleBtn",
    className: "gmOffTurnToggleBtn",
    "aria-expanded": String(isOpen),
    "aria-controls": "gmOffTurnBody"
  }, [
    _gmUiEl("span", { className: "gmOffTurnTitle" }, "Off-Turn Interrupts"),
    _gmUiEl("span", { className: "gmOffTurnCounts" }, summaryBits.join(" · ")),
    _gmUiEl("span", { className: "gmOffTurnChevron", "aria-hidden": "true" }, isOpen ? "▾" : "▸")
  ]);
  toggleBtn.addEventListener("click", () => {
    _gmOffTurnStripOpenByEncounter[enc.id] = !isOpen;
    renderGmWorkspace();
  });

  let bodyEl = null;
  if (isOpen) {
    const groups = [];

    // 1. Between-Turns Legendary Actions
    if (data.legendaryReady.length) {
      const legRows = data.legendaryReady.map(boss => {
        const bossActorObj = (Array.isArray(enc.combatants) ? enc.combatants : []).find(c => c && c.id === boss.combatantId) || null;
        const actionBtns = (boss.actions || []).slice(0, 4).map(act => {
          const legDispatch = (bossActorObj && typeof resolveGmOffTurnActionDispatch === "function")
            ? resolveGmOffTurnActionDispatch(bossActorObj, act, "legendary", { encounter: enc })
            : null;
          const btnAttrs = {
            type: "button",
            className: "gmMiniBtn gmOffTurnActionBtn",
            "data-gm-offturn-legendary": boss.combatantId + "::" + act.id,
            "data-gm-dispatch-kind": legDispatch?.dispatchKind || "utility"
          };
          if (legDispatch && !legDispatch.instantZeroModal) btnAttrs["aria-haspopup"] = "dialog";
          if (!act.canAfford) {
            btnAttrs.disabled = true;
            btnAttrs["aria-label"] = act.name + " (needs " + act.cost + " Legendary Actions, " + boss.remaining + " left)";
          }
          const btn = _gmUiEl("button", btnAttrs, act.name + (act.cost > 1 ? (" (" + act.cost + ")") : ""));
          btn.addEventListener("click", () => {
            if (!act.canAfford) return;
            const liveEnc = (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null) || enc;
            const liveBoss = (Array.isArray(liveEnc?.combatants) ? liveEnc.combatants : []).find(c => c && c.id === boss.combatantId) || bossActorObj;
            const d = (liveBoss && typeof resolveGmOffTurnActionDispatch === "function")
              ? resolveGmOffTurnActionDispatch(liveBoss, act, "legendary", { encounter: liveEnc })
              : null;
            if (d && d.dispatchKind === "delegated" && typeof _gmDetDispatchDelegatedAction === "function") {
              _gmDetDispatchDelegatedAction(boss.combatantId, d.delegation, {
                encounter: liveEnc,
                actor: liveBoss,
                zone: "legendary",
                actionName: act.name,
                parentLegendaryCost: d.legendaryCost || act.cost,
                trigger: btn
              });
              return;
            }
            if (d && d.dispatchKind === "standardAction" && d.standardActionId) {
              const legCost = d.legendaryCost || act.cost;
              if (d.instantZeroModal && typeof _createGmStandardActionExecuteContext === "function") {
                const stdCtx = _createGmStandardActionExecuteContext(boss.combatantId, liveEnc, { isSquad: false });
                stdCtx.executeAction(d.standardActionId, { zone: "special", legendaryCost: legCost, trigger: btn });
              } else if (!d.instantZeroModal && typeof openGmStandardActionModal === "function") {
                openGmStandardActionModal(boss.combatantId, d.standardActionId, {
                  encounter: liveEnc,
                  encounterId: liveEnc?.id || null,
                  zone: "special",
                  legendaryCost: legCost,
                  trigger: btn
                });
              }
              return;
            }
            if (d && d.dispatchKind === "targeted" && typeof openGmActionResolutionModal === "function") {
              openGmActionResolutionModal(boss.combatantId, d.modalSpec || {
                name: act.name,
                zone: "legendary",
                cost: act.cost,
                legendaryCost: act.cost,
                kind: act.raw?.save ? "save" : (act.raw?.attack ? "attack" : "special"),
                mode: act.raw?.damage || act.raw?.attack || act.raw?.save ? "damage" : "condition",
                save: act.raw?.save || null,
                attack: act.raw?.attack || null,
                damageFormula: act.raw?.damage || act.raw?.attack?.damage || "",
                damageType: act.raw?.damageType || act.raw?.attack?.damageType || "",
                summary: act.summary,
                rulesText: act.summary
              }, { encounter: liveEnc, trigger: btn });
              return;
            }
            if (d && (d.dispatchKind === "selfToggle" || d.dispatchKind === "utility") && typeof executeGmCapabilityAction === "function") {
              const res = executeGmCapabilityAction(boss.combatantId, d.executeSpec || {
                name: act.name,
                zone: "legendary",
                resolutionKind: d.dispatchKind,
                legendaryCost: d.legendaryCost || act.cost,
                toggleEffect: d.toggleEffect || null
              }, { encounterId: liveEnc?.id, zone: "legendary", legendaryCost: d.legendaryCost || act.cost });
              if (typeof _syncHostTopBarAndFeedback === "function") {
                const msg = typeof _gmDetFormatCapabilityActionFeedback === "function"
                  ? _gmDetFormatCapabilityActionFeedback(res)
                  : (res?.ok ? (boss.combatantName + " used Legendary Action: " + act.name + ".") : (res?.blockedReason || res?.reason || "Legendary action unavailable."));
                _syncHostTopBarAndFeedback(msg);
              }
              if (res && res.ok) {
                if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
                else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
              }
              return;
            }
            const res = spendGmCombatantLegendaryAction(boss.combatantId, act.cost, { encounterId: liveEnc?.id });
            if (res && res.ok) {
              if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
              else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
              _syncHostTopBarAndFeedback(boss.combatantName + " used Legendary Action: " + act.name + " (" + res.remaining + "/" + res.max + " left).");
            }
          });
          return btn;
        });

        if (!actionBtns.length) {
          const spend1Btn = _gmUiEl("button", {
            type: "button",
            className: "gmMiniBtn gmOffTurnActionBtn",
            "data-gm-offturn-legendary-spend": boss.combatantId
          }, "Use Legendary (1)");
          spend1Btn.addEventListener("click", () => {
            const res = spendGmCombatantLegendaryAction(boss.combatantId, 1, { encounterId: enc.id });
            if (res && res.ok) {
              renderGmWorkspace();
              _syncHostTopBarAndFeedback(boss.combatantName + " spent 1 Legendary Action (" + res.remaining + "/" + res.max + " left).");
            }
          });
          actionBtns.push(spend1Btn);
        }

        return _gmUiEl("div", {
          className: "gmOffTurnItem is-legendary",
          "data-gm-offturn-boss": boss.combatantId
        }, [
          _gmUiEl("span", { className: "gmOffTurnActor" }, [
            _gmUiEl("strong", null, boss.combatantName),
            _gmUiEl("span", { className: "gmTag is-gold" }, boss.remaining + "/" + boss.max + " Leg")
          ]),
          _gmUiEl("div", { className: "gmOffTurnBtnRow" }, actionBtns)
        ]);
      });

      groups.push(_gmUiEl("div", { className: "gmOffTurnGroup", "data-gm-offturn-group": "legendary" }, [
        _gmUiEl("span", { className: "gmOffTurnGroupLabel" }, "Legendary Actions"),
        _gmUiEl("div", { className: "gmOffTurnItemList" }, legRows)
      ]));
    }

    // 2. Readied Actions
    if (data.readiedActions.length) {
      const readyRows = data.readiedActions.map(ra => {
        const trigAttrs = {
          type: "button",
          className: "gmMiniBtn gmPrimaryBtn gmOffTurnTriggerBtn",
          "data-gm-trigger-readied": ra.combatantId
        };
        if (!ra.canReact) {
          trigAttrs.disabled = true;
          trigAttrs["aria-label"] = "Trigger readied action (" + (ra.blockedReason || "Reaction already used") + ")";
        }
        const trigBtn = _gmUiEl("button", trigAttrs, "Trigger (Reaction)");
        trigBtn.addEventListener("click", () => {
          if (!ra.canReact) return;
          if (typeof triggerAndLaunchGmReadiedAction === "function") {
            triggerAndLaunchGmReadiedAction(ra.combatantId, trigBtn, { encounterId: enc.id });
            return;
          }
          if (typeof triggerGmReadiedAction !== "function") return;
          const res = triggerGmReadiedAction(ra.combatantId, { encounterId: enc.id });
          if (res && res.ok) {
            renderGmWorkspace();
            _syncHostTopBarAndFeedback(ra.combatantName + " triggered readied action: " + ra.actionName + " (Reaction spent).");
          }
        });

        const clearBtn = _gmUiEl("button", {
          type: "button",
          className: "gmMiniBtn",
          "data-gm-clear-readied": ra.combatantId
        }, "Clear");
        clearBtn.addEventListener("click", () => {
          if (typeof clearGmReadiedAction !== "function") return;
          const res = clearGmReadiedAction(ra.combatantId, { encounterId: enc.id });
          if (res && res.ok) {
            renderGmWorkspace();
            _syncHostTopBarAndFeedback("Cleared readied action for " + ra.combatantName + ".");
          }
        });

        return _gmUiEl("div", {
          className: "gmOffTurnItem is-readied",
          "data-gm-offturn-readied": ra.combatantId
        }, [
          _gmUiEl("span", { className: "gmOffTurnActor" }, [
            _gmUiEl("strong", null, ra.combatantName),
            _gmUiEl("span", { className: "gmOffTurnMeta" }, ra.actionName + " — " + ra.trigger)
          ]),
          _gmUiEl("div", { className: "gmOffTurnBtnRow" }, [trigBtn, clearBtn])
        ]);
      });

      groups.push(_gmUiEl("div", { className: "gmOffTurnGroup", "data-gm-offturn-group": "readied" }, [
        _gmUiEl("span", { className: "gmOffTurnGroupLabel" }, "Readied Actions"),
        _gmUiEl("div", { className: "gmOffTurnItemList" }, readyRows)
      ]));
    }

    // 3. Quick Opportunity Attack / Reaction (Pass 7.17z.8c: multi-reaction & Special Reaction badges)
    if (data.readyReactors.length) {
      const reactorChips = data.readyReactors.slice(0, 8).map(rxActor => {
        const availSpecialPools = (Array.isArray(rxActor.specialReactionPools) ? rxActor.specialReactionPools : []).filter(p => p && p.available);
        const hasSpecialBadge = Boolean(rxActor.oaUsesSpecialReactionPool || availSpecialPools.length > 0);
        const chipChildren = [
          _gmUiEl("span", { className: "gmOffTurnReactorName" },
            rxActor.combatantName + (rxActor.reactionsPerRound > 1 ? (" (" + rxActor.reactionsRemainingThisRound + "/" + rxActor.reactionsPerRound + ")") : ""))
        ];

        if (rxActor.canOpportunityAttack !== false) {
          const oaLabel = rxActor.oaUsesSpecialReactionPool ? "Opportunity Attack (Special Reaction)" : "Opportunity Attack";
          const oaBtn = _gmUiEl("button", {
            type: "button",
            className: "gmMiniBtn gmOffTurnOaBtn" + (rxActor.oaUsesSpecialReactionPool ? " is-special-reaction" : ""),
            "data-gm-quick-oa": rxActor.combatantId,
            "data-gm-offturn-special-reaction": rxActor.oaUsesSpecialReactionPool ? "true" : null
          }, oaLabel);
          oaBtn.addEventListener("click", () => {
            if (typeof openGmActionResolutionModal === "function") {
              openGmActionResolutionModal(rxActor.combatantId, Object.assign({}, rxActor.primaryOaSpec, {
                zone: "reaction",
                isOpportunityAttack: true,
                specialReactionPoolId: rxActor.oaUsesSpecialReactionPool ? (rxActor.oaSpecialReactionPoolId || null) : null
              }), { trigger: oaBtn });
            } else if (rxActor.oaUsesSpecialReactionPool && rxActor.oaSpecialReactionPoolId && typeof spendGmSpecialReaction === "function") {
              spendGmSpecialReaction(rxActor.combatantId, rxActor.oaSpecialReactionPoolId, { encounterId: enc.id });
              renderGmWorkspace();
            } else if (typeof spendGmTurnSlot === "function") {
              spendGmTurnSlot(rxActor.combatantId, "reaction", { encounterId: enc.id });
              renderGmWorkspace();
            } else if (typeof setGmCombatantReactionUsed === "function") {
              setGmCombatantReactionUsed(rxActor.combatantId, true, { encounterId: enc.id });
              renderGmWorkspace();
            }
          });
          chipChildren.push(oaBtn);
        }

        if (rxActor.generalReactionAvailable !== false) {
          const rxBtn = _gmUiEl("button", {
            type: "button",
            className: "gmMiniBtn",
            "data-gm-quick-reaction": rxActor.combatantId
          }, rxActor.reactionsPerRound > 1 ? ("Reaction (" + rxActor.reactionsRemainingThisRound + "/" + rxActor.reactionsPerRound + ")") : "Reaction");
          rxBtn.addEventListener("click", () => {
            const res = typeof spendGmTurnSlot === "function"
              ? spendGmTurnSlot(rxActor.combatantId, "reaction", { encounterId: enc.id })
              : (typeof setGmCombatantReactionUsed === "function" ? setGmCombatantReactionUsed(rxActor.combatantId, true, { encounterId: enc.id }) : null);
            if (res && res.ok) {
              renderGmWorkspace();
              _syncHostTopBarAndFeedback(rxActor.combatantName + " spent Reaction.");
            }
          });
          chipChildren.push(rxBtn);
        } else if (availSpecialPools.length > 0) {
          const firstPool = availSpecialPools[0];
          const spBtn = _gmUiEl("button", {
            type: "button",
            className: "gmMiniBtn gmOffTurnSpecialBtn",
            "data-gm-quick-special-reaction": rxActor.combatantId + "::" + firstPool.id,
            "data-gm-offturn-special-reaction": "true"
          }, "(Special Reaction) " + (firstPool.cadence === "everyOtherTurn" ? "1/turn" : (firstPool.remaining + "/" + firstPool.max)));
          spBtn.addEventListener("click", () => {
            if (typeof spendGmSpecialReaction !== "function") return;
            const res = spendGmSpecialReaction(rxActor.combatantId, firstPool.id, { encounterId: enc.id });
            if (res && res.ok) {
              renderGmWorkspace();
              _syncHostTopBarAndFeedback(rxActor.combatantName + " spent Special Reaction (" + firstPool.label + ").");
            }
          });
          chipChildren.push(spBtn);
        }

        if (hasSpecialBadge && rxActor.generalReactionAvailable !== false && !rxActor.oaUsesSpecialReactionPool && availSpecialPools.length > 0) {
          chipChildren.push(_gmUiEl("span", {
            className: "gmOffTurnSpecialBadge",
            "data-gm-offturn-special-reaction": "true"
          }, "(Special Reaction)"));
        }

        return _gmUiEl("span", {
          className: "gmOffTurnReactorChip" + (hasSpecialBadge ? " has-special-reaction" : ""),
          "data-gm-offturn-reactor": rxActor.combatantId
        }, chipChildren);
      });

      groups.push(_gmUiEl("div", { className: "gmOffTurnGroup", "data-gm-offturn-group": "reactions" }, [
        _gmUiEl("span", { className: "gmOffTurnGroupLabel" }, "Quick Opportunity Attack / Reaction"),
        _gmUiEl("div", { className: "gmOffTurnReactorRow" }, reactorChips)
      ]));
    }

    bodyEl = _gmUiEl("div", { id: "gmOffTurnBody", className: "gmOffTurnBody" }, groups);
  }

  const strip = _gmUiEl("section", {
    id: "gmOffTurnStrip",
    className: "gmOffTurnStrip" + (isOpen ? " is-open" : " is-collapsed"),
    "aria-label": "Off-turn interrupts"
  }, [toggleBtn, bodyEl]);

  slotEl.appendChild(strip);
  return true;
}

function renderGmRestTriggerBanner(slotEl, ctx) {
  if (!slotEl || !ctx || !ctx.encounter) return false;
  if (typeof getGmRestTriggerNotices !== "function") return false;
  const enc = ctx.encounter;
  const notices = getGmRestTriggerNotices(enc.id);
  if (!notices.length) return false;

  const rows = notices.map(item => {
    const rt = item.spec?.restTrigger || {};
    const titleBtn = _gmUiEl("button", {
      type: "button",
      className: "ruleLink gmRestTriggerNameBtn"
    }, item.featureName);
    titleBtn.addEventListener("click", () => {
      const facts = [
        ["Combatant", item.combatantName],
        ["Rest", item.restKind === "long" ? "Long Rest" : "Short Rest"]
      ];
      if (item.sourceName) facts.push(["Source", item.sourceName]);
      showInfo(item.featureName, facts, item.prompt || "Post-rest feature resolution.", { trigger: titleBtn });
    });

    const controls = [];
    if (item.rollMode === "recordRolls") {
      const sides = Math.max(2, Number(rt.dieSides) || 20);
      const count = Math.max(1, Number(item.rollCount) || 1);
      const rollBtn = _gmUiEl("button", {
        type: "button",
        className: "gmMiniBtn gmPrimaryBtn",
        "data-gm-rest-trigger-resolve": item.id
      }, "Roll " + count + "d" + sides + " & record");
      rollBtn.addEventListener("click", () => {
        const rolls = [];
        for (let i = 0; i < count; i++) {
          rolls.push(1 + Math.floor(Math.random() * sides));
        }
        const res = typeof applyGmRestTriggerChoice === "function"
          ? applyGmRestTriggerChoice(item.combatantId, item.featureName, rolls, {
              encounterId: enc.id,
              restKind: item.restKind,
              spec: item.spec,
              noticeId: item.id
            })
          : null;
        if (res && res.ok) {
          renderGmWorkspace();
          _syncHostTopBarAndFeedback(item.combatantName + " · " + item.featureName + " recorded: " + rolls.join(", ") + ".");
        }
      });
      controls.push(rollBtn);
    } else if (item.rollMode === "rollTable" && rt.rollTable && typeof rt.rollTable === "object") {
      const sides = Math.max(2, Number(rt.dieSides) || Object.keys(rt.rollTable).length || 6);
      const rollBtn = _gmUiEl("button", {
        type: "button",
        className: "gmMiniBtn gmPrimaryBtn",
        "data-gm-rest-trigger-resolve": item.id
      }, "Roll d" + sides);
      rollBtn.addEventListener("click", () => {
        const roll = 1 + Math.floor(Math.random() * sides);
        const picked = rt.rollTable[String(roll)] || Object.values(rt.rollTable)[0] || String(roll);
        const res = typeof applyGmRestTriggerChoice === "function"
          ? applyGmRestTriggerChoice(item.combatantId, item.featureName, picked, {
              encounterId: enc.id,
              restKind: item.restKind,
              spec: item.spec,
              noticeId: item.id
            })
          : null;
        if (res && res.ok) {
          renderGmWorkspace();
          _syncHostTopBarAndFeedback(item.combatantName + " · " + item.featureName + " rolled " + roll + " → " + String(picked) + ".");
        }
      });
      controls.push(rollBtn);
    } else if (item.targetPool === "infuseEquipment") {
      const targetC = (enc.combatants || []).find(c => c && c.id === item.combatantId);
      const evalEq = targetC && typeof buildGmActorEvalContext === "function"
        ? buildGmActorEvalContext(targetC)?.session?.equipped
        : null;
      const rawEq = (Array.isArray(targetC?.session?.equipped) && targetC.session.equipped.length)
        ? targetC.session.equipped
        : (Array.isArray(evalEq) ? evalEq : []);
      const eqList = rawEq.filter(eq => eq && eq.name).slice(0, 3);
      for (const eq of eqList) {
        const infBtn = _gmUiEl("button", {
          type: "button",
          className: "gmMiniBtn gmPrimaryBtn",
          "data-gm-rest-trigger-infuse": item.id + "::" + eq.name
        }, "Infuse " + eq.name);
        infBtn.addEventListener("click", () => {
          const res = typeof applyGmRestTriggerChoice === "function"
            ? applyGmRestTriggerChoice(item.combatantId, item.featureName, eq.name, {
                encounterId: enc.id,
                restKind: item.restKind,
                spec: item.spec,
                noticeId: item.id
              })
            : null;
          if (res && res.ok) {
            renderGmWorkspace();
            _syncHostTopBarAndFeedback(item.combatantName + " infused " + eq.name + " (+" + (item.infuseBonus || 1) + ").");
          }
        });
        controls.push(infBtn);
      }
      const keepBtn = _gmUiEl("button", {
        type: "button",
        className: "gmMiniBtn",
        "data-gm-rest-trigger-keep": item.id
      }, "No infusion");
      keepBtn.addEventListener("click", () => {
        if (typeof applyGmRestTriggerChoice === "function") {
          applyGmRestTriggerChoice(item.combatantId, item.featureName, "__none__", {
            encounterId: enc.id,
            restKind: item.restKind,
            spec: item.spec,
            noticeId: item.id
          });
        } else {
          dismissGmRestTriggerNotice(enc.id, item.id);
        }
        renderGmWorkspace();
      });
      controls.push(keepBtn);
    } else {
      const keepBtn = _gmUiEl("button", {
        type: "button",
        className: "gmMiniBtn gmPrimaryBtn",
        "data-gm-rest-trigger-resolve": item.id
      }, item.optionalSwap ? "Keep current" : "Acknowledge");
      keepBtn.addEventListener("click", () => {
        dismissGmRestTriggerNotice(enc.id, item.id);
        renderGmWorkspace();
      });
      controls.push(keepBtn);
    }

    const dismissBtn = _gmUiEl("button", {
      type: "button",
      className: "gmMiniBtn",
      "data-gm-rest-trigger-dismiss": item.id
    }, "Dismiss");
    dismissBtn.addEventListener("click", () => {
      dismissGmRestTriggerNotice(enc.id, item.id);
      renderGmWorkspace();
    });
    controls.push(dismissBtn);

    return _gmUiEl("div", { className: "gmRestTriggerRow", "data-gm-rest-trigger-row": item.id }, [
      _gmUiEl("div", { className: "gmRestTriggerInfo" }, [
        _gmUiEl("strong", { className: "gmRestTriggerActor" }, item.combatantName),
        _gmUiEl("span", { className: "gmRestTriggerSep" }, "·"),
        titleBtn,
        item.prompt ? _gmUiEl("span", { className: "gmRestTriggerPrompt" }, item.prompt) : null
      ]),
      _gmUiEl("div", { className: "gmRestTriggerActions" }, controls)
    ]);
  });

  const dismissAllBtn = _gmUiEl("button", {
    type: "button",
    id: "gmRestTriggerDismissAllBtn",
    className: "gmMiniBtn"
  }, "Dismiss all");
  dismissAllBtn.addEventListener("click", () => {
    dismissGmRestTriggerNotice(enc.id, null);
    renderGmWorkspace();
  });

  const banner = _gmUiEl("section", {
    id: "gmRestTriggerBanner",
    className: "gmRestTriggerBanner",
    role: "region",
    "aria-label": "Post-rest feature triggers"
  }, [
    _gmUiEl("div", { className: "gmRestTriggerHead" }, [
      _gmUiEl("strong", { className: "gmRestTriggerTitle" }, "Post-Rest Triggers (" + notices.length + ")"),
      dismissAllBtn
    ]),
    _gmUiEl("div", { className: "gmRestTriggerList" }, rows)
  ]);

  slotEl.appendChild(banner);
  return true;
}

function renderGmTimedDeployableTurnPanel(stageEl, ctx) {
  if (!stageEl || !ctx || !ctx.encounter || !ctx.inspectedEntry) return false;
  const enc = ctx.encounter;
  const entry = ctx.inspectedEntry;
  const depId = entry.combatantId || entry.id;
  const depCmb = (Array.isArray(enc.combatants) ? enc.combatants : []).find(c => c && c.id === depId && c.kind === "deployable") || null;
  stageEl.replaceChildren();
  if (!depCmb) {
    stageEl.appendChild(_gmUiEl("p", { className: "gmEmptyLead" }, "Timed explosive not found in encounter."));
    return false;
  }
  const owner = depCmb.ownerCombatantId
    ? ((Array.isArray(enc.combatants) ? enc.combatants : []).find(c => c && c.id === depCmb.ownerCombatantId) || null)
    : null;
  const inst = _gmFindTimedDeployableLiveInstance(enc, depCmb) || {};
  const detSpec = buildGmTimedDeployableDetonationSpec(enc, depCmb.id) || {};
  const trigInit = Number.isFinite(Number(depCmb.initiativeTrigger?.count))
    ? Math.trunc(Number(depCmb.initiativeTrigger.count))
    : 20;
  const specialNote = String(inst.specialNote || detSpec.specialNote || "").trim();
  const statusNote = String(inst.note || ("Primed · awaiting Init " + trigInit)).trim();

  const headerControls = [];
  if (owner) {
    const viewOwnerBtn = _gmUiEl("button", {
      type: "button",
      id: "gmTimerViewOwnerBtn",
      className: "gmSecondaryBtn gmMiniBtn"
    }, "View " + owner.name);
    viewOwnerBtn.addEventListener("click", () => {
      const ownerTurnKey = gmTurnKeyForCombatant(owner.id);
      inspectGmCombatantTurnView(ownerTurnKey, { openTurnView: true });
    });
    headerControls.push(viewOwnerBtn);
  }

  const detonateBtn = _gmUiEl("button", {
    type: "button",
    className: "gmPrimaryBtn gmMiniBtn",
    "data-gm-timer-action": "detonate",
    "aria-haspopup": "dialog"
  }, "Detonate Now (AoE)");
  detonateBtn.addEventListener("click", () => {
    openGmTimedDeployableDetonationModal(depCmb.id, { trigger: detonateBtn });
  });

  const moveBtn = _gmUiEl("button", {
    type: "button",
    className: "gmSecondaryBtn gmMiniBtn",
    "data-gm-timer-action": "move"
  }, "Move / Kick");
  moveBtn.addEventListener("click", () => {
    const res = moveGmTimedDeployable(depCmb.id, { encounterId: enc.id });
    if (res && res.ok) {
      scheduleGmWorkspaceRender();
      _syncHostTopBarAndFeedback("Moved / kicked " + depCmb.name + ".");
    }
  });

  const throwBackBtn = _gmUiEl("button", {
    type: "button",
    className: "gmSecondaryBtn gmMiniBtn",
    "data-gm-timer-action": "throw-back"
  }, "Throw Back");
  throwBackBtn.addEventListener("click", () => {
    const res = throwBackGmTimedDeployable(depCmb.id, { encounterId: enc.id });
    if (res && res.ok) {
      scheduleGmWorkspaceRender();
      _syncHostTopBarAndFeedback("Threw back " + depCmb.name + ".");
    }
  });

  const activeTurnEntry = (Array.isArray(ctx.turnOrder) && ctx.turnOrder[enc.turnIndex]) ? ctx.turnOrder[enc.turnIndex] : null;
  const activeTurnCmb = (activeTurnEntry && activeTurnEntry.kind !== "deployable" && activeTurnEntry.kind !== "lair" && activeTurnEntry.combatantId)
    ? ((Array.isArray(enc.combatants) ? enc.combatants : []).find(c => c && c.id === activeTurnEntry.combatantId) || null)
    : null;
  const isOwnerOnlyDefuse = Boolean(detSpec.ownerOnlyDefuse || inst.ownerOnlyDefuse);
  const nonOwnerActing = Boolean(isOwnerOnlyDefuse && owner && activeTurnCmb && activeTurnCmb.id !== owner.id);
  const defuseBtn = _gmUiEl("button", {
    type: "button",
    className: "gmSecondaryBtn gmMiniBtn",
    "data-gm-timer-action": "defuse",
    ...(isOwnerOnlyDefuse ? { "data-gm-timer-owner-only": "true" } : {})
  }, "Defuse / Disarm");
  defuseBtn.addEventListener("click", () => {
    const defuseActorId = nonOwnerActing ? activeTurnCmb.id : (owner ? owner.id : null);
    const res = defuseGmTimedDeployable(depCmb.id, {
      encounterId: enc.id,
      ...(defuseActorId ? { actorCombatantId: defuseActorId } : {})
    });
    if (res && res.ok) {
      scheduleGmWorkspaceRender();
      _syncHostTopBarAndFeedback("Defused and removed " + depCmb.name + ".");
    } else if (res && res.reason === "owner-only-defuse") {
      _syncHostTopBarAndFeedback(res.specialNote || "Only the creature who primed this explosive can turn it off.");
    }
  });
  const defuseControls = [defuseBtn];
  if (nonOwnerActing) {
    const ownerDefuseBtn = _gmUiEl("button", {
      type: "button",
      className: "gmSecondaryBtn gmMiniBtn",
      "data-gm-timer-action": "defuse-owner"
    }, "Defuse (" + owner.name + ")");
    ownerDefuseBtn.addEventListener("click", () => {
      const res = defuseGmTimedDeployable(depCmb.id, { encounterId: enc.id, actorCombatantId: owner.id });
      if (res && res.ok) {
        scheduleGmWorkspaceRender();
        _syncHostTopBarAndFeedback(owner.name + " defused " + depCmb.name + ".");
      }
    });
    defuseControls.push(ownerDefuseBtn);
  }

  const saveLabel = detSpec.saveAbility
    ? ("DC " + (detSpec.saveDc || 14) + " " + detSpec.saveAbility + " save" + (detSpec.saveForHalf ? " (half on success)" : ""))
    : "Area saving throw";
  const rows = [
    _gmUiEl("div", { className: "gmLairActionRow", "data-gm-timer-row": "detonate" }, [
      _gmUiEl("div", { className: "gmLairActionMain" }, [
        _gmUiEl("strong", {}, "Detonate (" + (detSpec.area || "Area") + ")"),
        _gmUiEl("p", { className: "gmLairActionSummary" }, saveLabel + ". Auto-removes this primed explosive on detonation (atomic GM Undo).")
      ]),
      _gmUiEl("div", { className: "gmLairActionControls" }, [detonateBtn])
    ]),
    _gmUiEl("div", { className: "gmLairActionRow", "data-gm-timer-row": "move" }, [
      _gmUiEl("div", { className: "gmLairActionMain" }, [
        _gmUiEl("strong", {}, "Move / Kick"),
        _gmUiEl("p", { className: "gmLairActionSummary" }, "Kick or reposition the primed explosive before Initiative Count " + trigInit + ".")
      ]),
      _gmUiEl("div", { className: "gmLairActionControls" }, [moveBtn])
    ]),
    _gmUiEl("div", { className: "gmLairActionRow", "data-gm-timer-row": "throw-back" }, [
      _gmUiEl("div", { className: "gmLairActionMain" }, [
        _gmUiEl("strong", {}, "Throw Back"),
        _gmUiEl("p", { className: "gmLairActionSummary" }, "Pick up and hurl the primed explosive back toward another point before it detonates.")
      ]),
      _gmUiEl("div", { className: "gmLairActionControls" }, [throwBackBtn])
    ]),
    _gmUiEl("div", { className: "gmLairActionRow", "data-gm-timer-row": "defuse" }, [
      _gmUiEl("div", { className: "gmLairActionMain" }, [
        _gmUiEl("strong", {}, "Defuse / Disarm"),
        _gmUiEl("p", { className: "gmLairActionSummary" }, specialNote
          ? ("Disarm and remove from the Initiative Rail. " + specialNote + ".")
          : "Disarm and remove this primed explosive from the Initiative Rail.")
      ]),
      _gmUiEl("div", { className: "gmLairActionControls" }, defuseControls)
    ])
  ];

  const metaBits = [
    "Initiative " + trigInit + " (loses ties)",
    owner ? ("Thrown by " + owner.name) : null,
    detSpec.area || null
  ].filter(Boolean).join(" · ");

  const panel = _gmUiEl("section", {
    id: "gmTimedDeployableTurnPanel",
    className: "gmLairTurnPanel",
    "aria-label": depCmb.name + " Timed Explosive",
    "data-gm-timer-combatant": depCmb.id
  }, [
    _gmUiEl("div", { className: "gmLairTurnHead" }, [
      _gmUiEl("div", { className: "gmLairTurnTitleWrap" }, [
        _gmUiEl("span", { className: "gmTag is-lair" }, "Init " + trigInit),
        _gmUiEl("h3", { className: "gmLairTurnTitle" }, depCmb.name)
      ]),
      ...headerControls
    ]),
    _gmUiEl("p", { className: "gmLairTurnIntro", "data-gm-timer-status": "true" }, [metaBits, statusNote, specialNote].filter(Boolean).join(" · ")),
    _gmUiEl("div", { className: "gmLairActionList" }, rows)
  ]);
  stageEl.appendChild(panel);
  return true;
}
