/* Lazy-loaded Phased Non-Weapon Item Usage Modal (M8p.10d)
 * Reuses createModalFrame(), createStepBreadcrumbs(), createChoiceChipGroup(),
 * createSearchablePicker(), renderFormulaBanner(), formatToHitDisplay(),
 * resolveItemUseRule(), createItemUsageFlowState(), applyItemUsageCommitPure(),
 * and refundItemUsageStepPure(). New parallel CSS: 0.
 */

const _IU_ZONE_LABELS = Object.freeze({
  action: "Action",
  bonus: "Bonus Action",
  reaction: "Reaction",
  free: "Free Action",
  minute: "1 Minute",
  hour: "1 Hour",
  downtime: "Downtime"
});

function _iuApplySessionState(target, source) {
  if (!target || !source || typeof target !== "object" || typeof source !== "object") return;
  if (Array.isArray(source.equipped)) target.equipped = source.equipped.map(e => (e && typeof e === "object" ? { ...e } : e));
  if (Array.isArray(source.effects)) target.effects = source.effects.map(e => (e && typeof e === "object" ? { ...e } : e));
  if (Array.isArray(source.conditions)) target.conditions = source.conditions.map(c => (c && typeof c === "object" ? { ...c } : c));
  if (source.spent && typeof source.spent === "object") target.spent = { ...source.spent };
  if (source.forceUsed !== undefined) target.forceUsed = source.forceUsed;
  if (source.techUsed !== undefined) target.techUsed = source.techUsed;
  if (source.superiorityUsed !== undefined) target.superiorityUsed = source.superiorityUsed;
  if (source.tempForce !== undefined) target.tempForce = source.tempForce;
  if (source.tempTech !== undefined) target.tempTech = source.tempTech;
  if (source.highLevelCasting !== undefined) target.highLevelCasting = source.highLevelCasting ? { ...source.highLevelCasting } : source.highLevelCasting;
  if (source.statblockState !== undefined) {
    target.statblockState = source.statblockState && typeof source.statblockState === "object"
      ? {
          ...source.statblockState,
          rechargeSpent: source.statblockState.rechargeSpent ? { ...source.statblockState.rechargeSpent } : source.statblockState.rechargeSpent,
          limitedSpent: source.statblockState.limitedSpent ? { ...source.statblockState.limitedSpent } : source.statblockState.limitedSpent
        }
      : source.statblockState;
  }
  if (source.playerCombat !== undefined) {
    target.playerCombat = source.playerCombat
      ? {
          ...source.playerCombat,
          turnEconomy: source.playerCombat.turnEconomy ? { ...source.playerCombat.turnEconomy } : source.playerCombat.turnEconomy
        }
      : source.playerCombat;
  }
  if (source.inspiration !== undefined) target.inspiration = source.inspiration;
  if (Object.prototype.hasOwnProperty.call(source, "concentration")) target.concentration = source.concentration;
  if (Object.prototype.hasOwnProperty.call(source, "concentration2")) target.concentration2 = source.concentration2;
  if (Array.isArray(source.endedInnateConcentrations)) target.endedInnateConcentrations = source.endedInnateConcentrations.slice();
  else if (Object.prototype.hasOwnProperty.call(source, "endedInnateConcentrations")) delete target.endedInnateConcentrations;
  if (Array.isArray(source.deployables)) target.deployables = source.deployables.map(d => (d && typeof d === "object" ? { ...d } : d));
  else if (Object.prototype.hasOwnProperty.call(source, "deployables")) target.deployables = source.deployables;
  if (source.restToolSpecialUsed) target.restToolSpecialUsed = { ...source.restToolSpecialUsed };
  else delete target.restToolSpecialUsed;
}

function _iuFormatActivityMeta(act) {
  const parts = [];
  const zLabel = _IU_ZONE_LABELS[act.actionZone] || act.actionZone || "";
  if (zLabel) parts.push(zLabel);
  if (act.check) {
    if (act.check.ability) parts.push(act.check.ability);
    if (Number.isFinite(act.check.dc)) parts.push("DC " + act.check.dc);
    else if (act.check.contested) parts.push("Contested");
    if (act.check.synergyAdvantage) parts.push("Synergy Advantage");
  }
  if (act.cost?.consumeItem) parts.push("Consumes " + (act.cost.consumeQty || 1));
  if (act.cost?.charges > 0) parts.push(act.cost.charges + (act.cost.charges === 1 ? " charge" : " charges"));
  if (act.restSpecialUse) parts.push("Rest special use");
  if (!act.canUse && act.blockedReasons?.length) parts.push("Blocked: " + act.blockedReasons[0]);
  else if (act.warnings?.length) parts.push(act.warnings[0]);
  return parts.join(" · ");
}

function _iuFindLiveItem(session, itemOrId, fallbackName) {
  const eq = Array.isArray(session?.equipped) ? session.equipped : [];
  if (itemOrId && typeof itemOrId === "object") {
    const byId = itemOrId.id ? eq.find(e => e && String(e.id) === String(itemOrId.id)) : null;
    if (byId) return byId;
    const nm = String(itemOrId.name || itemOrId.baseName || fallbackName || "").trim();
    if (nm) {
      const byName = eq.find(e => e && !e.stored && normalizeName(e.name) === normalizeName(nm));
      if (byName) return byName;
    }
    return itemOrId;
  }
  const key = String(itemOrId || "").trim();
  if (key) {
    const byId = eq.find(e => e && String(e.id) === key);
    if (byId) return byId;
    const byName = eq.find(e => e && !e.stored && normalizeName(e.name) === normalizeName(key));
    if (byName) return byName;
  }
  const fb = String(fallbackName || "").trim();
  if (fb) {
    const byFb = eq.find(e => e && !e.stored && normalizeName(e.name) === normalizeName(fb));
    if (byFb) return byFb;
  }
  return key ? { name: key } : (fb ? { name: fb } : null);
}

function openItemUsageModal(itemOrId, opts = {}) {
  const o = (opts && typeof opts === "object" && typeof opts.nodeType === "number")
    ? { trigger: opts }
    : (opts && typeof opts === "object" ? opts : {});
  const triggerEl = o.trigger || null;
  const activeSurf = o.surfaceCtx || (typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null);

  const getLiveActor = () => {
    if (typeof o.getActor === "function") {
      const custom = o.getActor();
      if (custom && custom.profile && custom.session) return { profile: custom.profile, session: custom.session, surface: activeSurf };
    }
    if (typeof activeSurf?.hostAdapter?.getActor === "function") {
      const fromHost = activeSurf.hostAdapter.getActor();
      if (fromHost && fromHost.profile && fromHost.session) return { profile: fromHost.profile, session: fromHost.session, surface: activeSurf };
    }
    if (activeSurf && activeSurf.profile && activeSurf.session) {
      return { profile: activeSurf.profile, session: activeSurf.session, surface: activeSurf };
    }
    if (o.actor && o.actor.profile && o.actor.session) {
      return { profile: o.actor.profile, session: o.actor.session, surface: activeSurf };
    }
    const live = resolvePlaySurfaceActor(o.profile, o.session);
    if (live && live.profile && live.session) return live;
    if (o.profile && o.session) return { profile: o.profile, session: o.session, surface: activeSurf };
    return null;
  };

  const getLiveTurnEconomy = () => {
    if (typeof o.getTurnEconomy === "function") return o.getTurnEconomy() || null;
    if (typeof activeSurf?.hostAdapter?.getTurnEconomy === "function") return activeSurf.hostAdapter.getTurnEconomy() || null;
    if (o.turnEconomy && typeof o.turnEconomy === "object") return o.turnEconomy;
    return null;
  };

  const initialActor = getLiveActor();
  if (!initialActor) return null;

  const initialItem = _iuFindLiveItem(initialActor.session, itemOrId, "");
  if (!initialItem || initialItem.stored) return null;

  const initialTurnEconomy = getLiveTurnEconomy();
  const initOpts = {
    fromUseAnObject: Boolean(o.fromUseAnObject),
    preselectedActivityId: o.preselectedActivityId || "",
    ...(initialTurnEconomy ? { turnEconomy: initialTurnEconomy } : {})
  };
  let flowState = createItemUsageFlowState(initialActor.profile, initialActor.session, initialItem, initOpts);
  if (!flowState || !Array.isArray(flowState.activities) || !flowState.activities.length) return null;

  const allowMutation = !activeSurf || activeSurf.hostAdapter?.allowMutation !== false;
  const hostUndo = typeof o.hostUndo === "function"
    ? o.hostUndo
    : (typeof activeSurf?.hostAdapter?.undo === "function" ? () => activeSurf.hostAdapter.undo() : null);
  let lastCommitUsedHostUndo = false;
  let poolRerollStatus = "";
  const poolRerollUndoStack = [];
  const mutateSurface = (label, fn, meta = null) => {
    if (typeof o.hostMutate === "function") return o.hostMutate(label, fn, meta);
    if (activeSurf && typeof activeSurf.mutate === "function") return activeSurf.mutate(label, fn, meta);
    if (activeSurf?.hostAdapter && typeof activeSurf.hostAdapter.mutate === "function") return activeSurf.hostAdapter.mutate(label, fn, meta);
    return update(label, fn, meta);
  };

  const prevDlg = document.getElementById("itemUsageDialog");
  if (prevDlg) {
    if (prevDlg.open) prevDlg.close();
    prevDlg.remove();
  }

  const { dialog, body, actions } = createModalFrame("Use " + flowState.itemName, triggerEl, { size: "reading" });
  dialog.id = "itemUsageDialog";
  dialog.dataset.modalKind = "itemUsage";
  dialog.dataset.itemName = flowState.itemName;
  if (flowState.itemId) dialog.dataset.itemId = flowState.itemId;
  if (activeSurf) bindDialogPlaySurfaceContext(dialog, activeSurf);
  if (typeof resolveActorPoolRerollRules !== "function" && typeof ensureTurnEconomyLoaded === "function") {
    ensureTurnEconomyLoaded().then(() => {
      if (dialog.open) renderStep();
    }).catch(() => {});
  }

  const mk = (parent, tag, cls, txt = "") => {
    const n = appendText(parent, tag, txt);
    if (cls) n.className = cls;
    return n;
  };

  const resolveCurrent = (pNow, sNow) => {
    const liveItem = _iuFindLiveItem(sNow, flowState.itemId || itemOrId, flowState.itemName);
    const extTe = getLiveTurnEconomy();
    const resolved = resolveItemUseRule(pNow, sNow, liveItem, {
      abilityOverride: flowState.selectedAbility || undefined,
      useInspiration: Boolean(flowState.useInspiration),
      selectedCheckModIds: flowState.selectedCheckModIds,
      selectedPreRollTriggerIds: flowState.selectedPreRollTriggerIds,
      selectedConsumableBonusIds: flowState.selectedConsumableBonusIds,
      situationalMod: flowState.situationalMod,
      fromUseAnObject: flowState.fromUseAnObject,
      ...(extTe ? { turnEconomy: extTe } : {})
    });
    const act = resolved.activities.find(a => a.id === flowState.selectedActivityId)
      || (resolved.activities.length === 1 ? resolved.activities[0] : null);
    return { liveItem, resolved, act, extTe };
  };

  const syncFlowStepsForActivity = (act, resolved) => {
    const hasSel = (resolved?.activities?.length || 0) > 1 && !o.preselectedActivityId;
    const hasChk = Boolean(act ? act.check : (resolved?.activities || []).some(a => a && a.check));
    flowState.steps = [...(hasSel ? ["select"] : []), ...(hasChk ? ["check"] : []), "outcome"];
  };

  const refundIfCommitted = targetStep => {
    const actor = getLiveActor();
    if (!actor) return;
    if (!flowState.committed || !flowState.spendLedger) {
      flowState.step = targetStep;
      flowState.outcome = null;
      return;
    }
    const extTe = getLiveTurnEconomy();
    const ref = refundItemUsageStepPure(actor.session, flowState, targetStep, extTe ? { turnEconomy: extTe } : null);
    if (ref.refunded && allowMutation) {
      if (lastCommitUsedHostUndo && hostUndo) {
        hostUndo();
      } else {
        mutateSurface("Undid " + flowState.itemName + " usage", next => {
          _iuApplySessionState(next, ref.session);
        });
      }
    }
    lastCommitUsedHostUndo = false;
    flowState = ref.flowState;
  };

  const renderHeaderItemLink = (host, pNow, sNow, liveItem, resolved) => {
    const row = mk(host, "div", "weaponRiderHead");
    const link = mk(row, "button", "ruleLink weaponRiderTitle", flowState.itemName);
    link.type = "button";
    link.dataset.itemUsageInfoLink = "true";
    link.addEventListener("click", ev => {
      const reopen = () => openItemUsageModal(liveItem || itemOrId, o);
      if (typeof showItem === "function") {
        showItem(flowState.itemName, liveItem, { returnTo: { label: "Use " + flowState.itemName, reopen } });
      } else {
        openRuleElement({ kind: "equipment", name: flowState.itemName }, ev.currentTarget, { profile: pNow, session: sNow });
      }
    });
    const meta = [];
    if (resolved.itemQty > 1) meta.push("×" + resolved.itemQty);
    if (resolved.chargesMax > 0 && resolved.charges !== null) meta.push(resolved.charges + "/" + resolved.chargesMax + " charges");
    if (meta.length) mk(row, "span", "muted", meta.join(" · "));
  };

  const renderRollModeBadge = (host, proj, check) => {
    const mode = proj ? proj.rollMode : (check?.rollMode || "normal");
    const advSrc = proj ? (proj.advSources || []) : (check?.advSources || []);
    const disSrc = proj ? (proj.disSources || []) : (check?.disSources || []);
    const cancelled = Boolean(proj?.cancelledByBoth);
    let label = "Normal roll";
    let tone = "straight";
    if (cancelled) {
      label = "Straight roll (Advantage & Disadvantage cancel)";
    } else if (mode === "advantage") {
      label = "Advantage" + (advSrc.length ? (" (" + advSrc.join(", ") + ")") : "");
      tone = "advantage";
    } else if (mode === "disadvantage") {
      label = "Disadvantage" + (disSrc.length ? (" (" + disSrc.join(", ") + ")") : "");
      tone = "disadvantage";
    }
    const tag = mk(host, "div", "weaponRollModeTag is-" + tone, label);
    tag.dataset.itemUsageRollMode = mode;
    return tag;
  };

  const renderFormulaInto = (host, check) => {
    host.replaceChildren();
    const proj = check?.projection;
    const ruleText = proj?.formulaSpec?.rule || ((check?.ability || "Intelligence") + (check?.toolProficiency ? (" + " + check.toolProficiency) : ""));
    const terms = Array.isArray(proj?.formulaSpec?.terms) && proj.formulaSpec.terms.length
      ? proj.formulaSpec.terms
      : [{ label: check?.ability || "Intelligence", value: check?.toolBonus || 0, signed: true }];
    const total = check?.totalDisplay || formatToHitDisplay(check?.toolBonus || 0, []);
    renderFormulaBanner(host, { rule: ruleText, terms, total });
  };

  const renderBreadcrumbs = (act, resolved) => {
    syncFlowStepsForActivity(act, resolved);
    const stepLabels = { select: "Select Activity", check: "Check & Modifiers", outcome: "Outcome" };
    const curIdx = Math.max(0, flowState.steps.indexOf(flowState.step));
    const bcSteps = flowState.steps.map((id, idx) => {
      const status = idx < curIdx ? "completed" : (idx === curIdx ? "active" : "upcoming");
      let summary = "";
      if (id === "select" && act && idx < curIdx) summary = act.label;
      else if (id === "check" && act?.check && idx < curIdx) summary = act.check.ability + " " + act.check.totalDisplay;
      else if (id === "outcome" && flowState.committed) {
        summary = flowState.outcome === "success" ? "Succeeded" : (flowState.outcome === "failure" ? "Failed" : "Completed");
      }
      return {
        id,
        index: idx + 1,
        label: stepLabels[id] || id,
        summary,
        status,
        clickable: idx < curIdx
      };
    });
    const canGoBack = curIdx > 0;
    const prevStepId = canGoBack ? flowState.steps[curIdx - 1] : null;
    body.append(createStepBreadcrumbs(bcSteps, {
      id: "itemUsageBreadcrumbs",
      ariaLabel: "Item usage steps",
      showBack: canGoBack,
      onBack: prevStepId ? () => { refundIfCommitted(prevStepId); renderStep(); } : null,
      onSelect: targetId => { refundIfCommitted(targetId); renderStep(); }
    }));
  };

  const commitActivity = (outcomeChoice) => {
    const actor = getLiveActor();
    if (!actor || !allowMutation) return;
    const { liveItem, act, extTe } = resolveCurrent(actor.profile, actor.session);
    if (!act || !act.canUse) return;
    const res = applyItemUsageCommitPure(actor.profile, actor.session, flowState, {
      activityId: act.id,
      abilityOverride: flowState.selectedAbility || undefined,
      useInspiration: Boolean(flowState.useInspiration),
      outcome: outcomeChoice,
      item: liveItem,
      ...(extTe ? { turnEconomy: extTe } : {})
    });
    if (!res.ok) return;
    const rawSlot = String(act.cost?.turnSlot || "");
    const gmSlot = (rawSlot === "action" || rawSlot === "bonus" || rawSlot === "reaction") ? rawSlot : "";
    const meta = (extTe && gmSlot) ? { turnSlot: gmSlot } : null;
    const mutRes = mutateSurface("Used " + flowState.itemName + " (" + act.label + ")", next => {
      _iuApplySessionState(next, res.session);
    }, meta);
    if (mutRes && typeof mutRes === "object" && mutRes.ok === false) return;
    lastCommitUsedHostUndo = Boolean(extTe && hostUndo);
    flowState = res.flowState;
    if (typeof o.onComplete === "function") o.onComplete(res);
    renderStep();
  };

  const renderStep = () => {
    const actor = getLiveActor();
    if (!actor) return;
    const { profile: pNow, session: sNow } = actor;
    const { liveItem, resolved, act } = resolveCurrent(pNow, sNow);
    dialog.dataset.itemUsageStep = flowState.step;
    dialog.dataset.itemUsageCommitted = String(Boolean(flowState.committed));

    body.replaceChildren();
    actions.replaceChildren();
    renderBreadcrumbs(act, resolved);
    renderHeaderItemLink(body, pNow, sNow, liveItem, resolved);

    if (flowState.step === "select") {
      const actMap = new Map(resolved.activities.map(a => [a.id, a]));
      const optIds = resolved.activities.map(a => a.id);
      const onPick = chosenId => {
        const picked = actMap.get(chosenId);
        if (!picked) return;
        flowState.selectedActivityId = picked.id;
        flowState.selectedAbility = picked.check?.ability || "";
        flowState.useInspiration = false;
        flowState.selectedCheckModIds = [];
        flowState.selectedPreRollTriggerIds = [];
        flowState.selectedConsumableBonusIds = [];
        poolRerollStatus = "";
        syncFlowStepsForActivity(picked, resolved);
        flowState.step = picked.check ? "check" : "outcome";
        renderStep();
      };
      if (optIds.length <= 14) {
        const group = createChoiceChipGroup({
          options: optIds,
          selected: flowState.selectedActivityId ? [flowState.selectedActivityId] : [],
          multi: false,
          getLabel: id => actMap.get(id)?.label || id,
          getSummary: id => {
            const a = actMap.get(id);
            if (!a) return "";
            const meta = _iuFormatActivityMeta(a);
            return [meta, a.summary].filter(Boolean).join(" — ");
          },
          onToggle: onPick,
          profile: pNow,
          session: sNow
        });
        group.element.dataset.itemUsageActivities = "true";
        body.append(group.element);
      } else {
        const picker = createSearchablePicker({
          options: optIds,
          selected: flowState.selectedActivityId ? [flowState.selectedActivityId] : [],
          multi: false,
          placeholder: "Filter activities...",
          getLabel: id => actMap.get(id)?.label || id,
          getSummary: id => {
            const a = actMap.get(id);
            return a ? _iuFormatActivityMeta(a) : "";
          },
          getPreview: id => actMap.get(id)?.summary || "",
          onSelect: onPick,
          profile: pNow,
          session: sNow
        });
        picker.element.dataset.itemUsageActivities = "true";
        body.append(picker.element);
      }

      const cancelBtn = mk(actions, "button", "", "Cancel");
      cancelBtn.type = "button";
      cancelBtn.addEventListener("click", () => dialog.close());
      return;
    }

    if (flowState.step === "check" && act && act.check) {
      const chk = act.check;
      const headLine = mk(body, "div", "weaponRiderHead");
      mk(headLine, "strong", "", act.label);
      const zoneLbl = _IU_ZONE_LABELS[act.actionZone] || act.actionZone;
      if (zoneLbl) mk(headLine, "span", "muted", zoneLbl);
      if (act.summary) mk(body, "p", "muted", act.summary);

      if (chk.abilityChoices && chk.abilityChoices.length > 1) {
        mk(body, "div", "muted", "Governing ability");
        const abGroup = createChoiceChipGroup({
          options: chk.abilityChoices,
          selected: [chk.ability],
          multi: false,
          onToggle: nextAb => {
            flowState.selectedAbility = nextAb;
            renderStep();
          },
          profile: pNow,
          session: sNow
        });
        abGroup.element.dataset.itemUsageAbilityChoices = "true";
        body.append(abGroup.element);
      }

      const profParts = [];
      if (chk.toolProficiency) {
        const bonusStr = chk.toolBonus ? (" (" + formatToHitDisplay(chk.toolBonus, []) + ")") : "";
        profParts.push(chk.toolProficiency + ": " + chk.toolRankLabel + bonusStr);
      }
      if (chk.synergyAdvantage && chk.synergySkills?.length) {
        profParts.push("Skill Synergy Advantage (" + chk.synergySkills.join(", ") + ")");
      }
      if (Number.isFinite(chk.dc)) {
        const needLbl = chk.projection?.needLabel ? (" · " + chk.projection.needLabel) : "";
        profParts.push("DC " + chk.dc + needLbl);
      } else if (chk.contested) {
        const opp = (chk.contested.opponentSkills?.length ? chk.contested.opponentSkills.join(" or ") : (chk.contested.opponentAbility || "Opposed check"));
        profParts.push("Contested vs. " + opp);
      }
      if (profParts.length) {
        const metaLine = mk(body, "div", "muted", profParts.join(" · "));
        metaLine.dataset.itemUsageCheckMeta = "true";
      }

      const formulaHost = mk(body, "div", "weaponAttackFormula");
      formulaHost.id = "itemUsageFormula";
      renderFormulaInto(formulaHost, chk);
      renderRollModeBadge(body, chk.projection, chk);

      if (chk.notes) mk(body, "p", "muted", chk.notes);

      if (canSpendInspiration(pNow, sNow)) {
        const inspBar = mk(body, "div", "weaponQuickToggles row wrap");
        inspBar.id = "itemUsageInspirationBar";
        const inspBtn = mk(inspBar, "button", "swPropChip", flowState.useInspiration ? "Spending Inspiration (Advantage)" : "Spend Inspiration (Advantage)");
        inspBtn.type = "button";
        inspBtn.dataset.itemSpendInspiration = "true";
        inspBtn.dataset.weaponSpendInspiration = "true";
        inspBtn.setAttribute("aria-pressed", String(Boolean(flowState.useInspiration)));
        inspBtn.addEventListener("click", () => {
          flowState.useInspiration = !flowState.useInspiration;
          renderStep();
        });
      }

      const condMods = (chk.projection?.context?.checkMods || []).filter(m => m && !m.isUnconditional);
      if (condMods.length) {
        const listEl = mk(body, "div", "weaponRiderList");
        listEl.dataset.itemUsageCheckMods = "true";
        for (const mod of condMods) {
          const isInc = flowState.selectedCheckModIds.includes(mod.id);
          const row = mk(listEl, "div", "weaponRiderRow" + (isInc ? " is-included" : ""));
          const main = mk(row, "div", "weaponRiderMain");
          const hd = mk(main, "div", "weaponRiderHead");
          const tBtn = mk(hd, "button", "ruleLink weaponRiderTitle", mod.source?.name || mod.title || "Modifier");
          tBtn.type = "button";
          tBtn.addEventListener("click", ev => {
            if (openRuleElement(mod.source || { kind: "feature", name: mod.title || "Modifier" }, ev.currentTarget, { profile: pNow, session: sNow })) return;
            showInfo(mod.title || "Modifier", [], mod.summary || "");
          });
          if (mod.summary) mk(main, "div", "weaponRiderSummary", mod.summary);
          const actWrap = mk(row, "div", "weaponRiderActions");
          const togBtn = mk(actWrap, "button", "weaponRiderActionBtn is-toggle" + (isInc ? " is-included" : ""), isInc ? "Included" : "Include");
          togBtn.type = "button";
          togBtn.setAttribute("aria-pressed", String(isInc));
          togBtn.addEventListener("click", () => {
            flowState.selectedCheckModIds = isInc
              ? flowState.selectedCheckModIds.filter(x => x !== mod.id)
              : [...flowState.selectedCheckModIds, mod.id];
            renderStep();
          });
        }
      }

      const crbItems = Array.isArray(chk.projection?.consumableRollBonuses) ? chk.projection.consumableRollBonuses : [];
      if (allowMutation && crbItems.length > 0) {
        if (!Array.isArray(flowState.selectedConsumableBonusIds)) flowState.selectedConsumableBonusIds = [];
        const validCrbIds = new Set(crbItems.map(it => String(it?.id || "")).filter(Boolean));
        flowState.selectedConsumableBonusIds = flowState.selectedConsumableBonusIds.filter(cid => validCrbIds.has(String(cid)));
        const sec = mk(body, "section", "weaponRiderSection");
        sec.id = "itemUsageConsumableBonuses";
        sec.setAttribute("aria-label", "Consumable roll bonuses");
        const grp = mk(sec, "div", "weaponRiderGroup");
        grp.dataset.riderGroup = "consumableRollBonuses";
        mk(grp, "div", "weaponRiderSubhead", "Consumable Roll Bonuses");
        const listEl = mk(grp, "div", "weaponRiderList");
        for (const item of crbItems) {
          const itemId = String(item.id || "");
          const isIncluded = flowState.selectedConsumableBonusIds.includes(itemId);
          const row = mk(listEl, "div", "weaponRiderRow" + (isIncluded ? " is-included" : ""));
          row.dataset.itemUsageConsumableBonusRow = itemId;
          const main = mk(row, "div", "weaponRiderMain");
          const head = mk(main, "div", "weaponRiderHead");
          const titleText = item.label || item.effectName || "Bonus";
          const titleBtn = mk(head, "button", "ruleLink weaponRiderTitle", titleText);
          titleBtn.type = "button";
          titleBtn.addEventListener("click", ev => {
            const src = item.source || { kind: item.isPower ? "power" : "feature", name: item.specEffectName || titleText };
            if (openRuleElement(src, ev.currentTarget, { profile: pNow, session: sNow })) return;
            showInfo(titleText, [["Bonus", item.bonusDisplay || ""]], item.condition || (item.endsPowerOnUse ? "Ends Concentration on use." : "Consumed on use."));
          });
          if (item.bonusDisplay) mk(head, "span", "weaponRiderCost", item.bonusDisplay);
          const cues = [];
          if (item.endsPowerOnUse) cues.push("Ends Concentration on use");
          if (item.condition) cues.push(item.condition);
          if (!cues.length && item.consumeOnUse) cues.push("Consumed on use");
          mk(main, "div", "weaponRiderSummary", cues.join(" \u00b7 "));
          const actWrap = mk(row, "div", "weaponRiderActions");
          const lbl = isIncluded ? "Included" : "Include";
          const btn = mk(actWrap, "button", "weaponRiderActionBtn is-toggle" + (isIncluded ? " is-included" : ""), lbl);
          btn.type = "button";
          btn.dataset.itemUsageConsumableBonusId = itemId;
          btn.setAttribute("aria-pressed", String(isIncluded));
          btn.setAttribute("aria-label", lbl + " " + titleText + (item.bonusDisplay ? (" (" + item.bonusDisplay + ")") : ""));
          btn.addEventListener("click", () => {
            flowState.selectedConsumableBonusIds = isIncluded
              ? flowState.selectedConsumableBonusIds.filter(x => x !== itemId)
              : [...flowState.selectedConsumableBonusIds, itemId];
            renderStep();
          });
        }
      }

      const itemPoolRerollRules = typeof resolveActorPoolRerollRules === "function"
        ? resolveActorPoolRerollRules(pNow, sNow, "check")
        : [];
      if (itemPoolRerollRules.length > 0 && typeof _renderPoolRerollSection === "function") {
        _renderPoolRerollSection(body, {
          id: "itemUsagePoolRerolls",
          prefix: "itemUsage",
          rules: itemPoolRerollRules,
          profile: pNow,
          session: sNow,
          statusText: poolRerollStatus,
          allowMutation,
          onSpend: rule => {
            if (!allowMutation) return;
            let spendRes = null;
            const unitLabel = _teSingularPoolUnit(rule.poolName);
            mutateSurface("Spend " + rule.costAmount + " " + unitLabel + " (" + flowState.itemName + ")", (next, prof) => {
              spendRes = spendActorPoolRerollPure(prof || pNow, next, rule, { domain: "check", mutateInPlace: true });
            });
            if (spendRes && spendRes.ok) {
              poolRerollUndoStack.push({ prevStatus: poolRerollStatus });
              poolRerollStatus = spendRes.message;
              renderStep();
            }
          }
        });
      }

      if (act.warnings?.length) {
        for (const w of act.warnings) mk(body, "p", "muted", w);
      }
      if (!act.canUse && act.blockedReasons?.length) {
        const blkRow = mk(body, "div", "weaponQuickToggles row wrap");
        for (const r of act.blockedReasons) mk(blkRow, "span", "actionReqPill is-weapon-unusable", r);
      }

      const cancelBtn = mk(actions, "button", "", "Cancel");
      cancelBtn.type = "button";
      cancelBtn.addEventListener("click", () => dialog.close());

      if (poolRerollUndoStack.length > 0 && allowMutation) {
        const undoPoolBtn = mk(actions, "button", "", "Undo");
        undoPoolBtn.type = "button";
        undoPoolBtn.id = "itemUsagePoolRerollUndoBtn";
        undoPoolBtn.addEventListener("click", () => {
          const popped = poolRerollUndoStack.pop();
          if (hostUndo) hostUndo();
          else if (typeof undo === "function") undo();
          poolRerollStatus = popped ? (popped.prevStatus || "") : "";
          renderStep();
        });
      }

      const nextBtn = mk(actions, "button", "restPrimary", "Continue to Outcome");
      nextBtn.type = "button";
      nextBtn.dataset.itemUsageContinue = "true";
      nextBtn.disabled = !act.canUse || !allowMutation;
      nextBtn.addEventListener("click", () => {
        flowState.step = "outcome";
        renderStep();
      });
      return;
    }

    // Step 3: Outcome (checked pre-commit, utility pre-commit, or committed result)
    if (!act) return;

    if (!flowState.committed) {
      const headLine = mk(body, "div", "weaponRiderHead");
      mk(headLine, "strong", "", act.label);
      const zoneLbl = _IU_ZONE_LABELS[act.actionZone] || act.actionZone;
      if (zoneLbl) mk(headLine, "span", "muted", zoneLbl);
      if (act.summary) mk(body, "p", "muted", act.summary);

      if (act.check) {
        const formulaHost = mk(body, "div", "weaponAttackFormula");
        formulaHost.id = "itemUsageFormula";
        renderFormulaInto(formulaHost, act.check);
        const dcLine = Number.isFinite(act.check.dc)
          ? ("DC " + act.check.dc + (act.check.projection?.needLabel ? (" · " + act.check.projection.needLabel) : ""))
          : (act.check.contested ? ("Contested vs. " + (act.check.contested.opponentSkills?.join(" or ") || act.check.contested.opponentAbility || "Opposed check")) : "");
        if (dcLine) mk(body, "div", "muted", dcLine);

        const outSec = mk(body, "div", "weaponOutcomeSection");
        outSec.dataset.itemUsageOutcomePicker = "true";
        const outGrp = mk(outSec, "div", "weaponOutcomeGroup");
        const succBtn = mk(outGrp, "button", "weaponOutcomeBtn", "Succeeded");
        succBtn.type = "button";
        succBtn.dataset.itemOutcome = "success";
        succBtn.disabled = !act.canUse || !allowMutation;
        succBtn.addEventListener("click", () => commitActivity("success"));

        const failBtn = mk(outGrp, "button", "weaponOutcomeBtn", "Failed");
        failBtn.type = "button";
        failBtn.dataset.itemOutcome = "failure";
        failBtn.disabled = !act.canUse || !allowMutation;
        failBtn.addEventListener("click", () => commitActivity("failure"));

        const hint = mk(body, "p", "muted", "Choose an outcome to record");
        hint.id = "itemUsageOutcomeHint";

        const cancelBtn = mk(actions, "button", "", "Cancel");
        cancelBtn.type = "button";
        cancelBtn.addEventListener("click", () => dialog.close());

        const doneBtn = mk(actions, "button", "restPrimary", "Done");
        doneBtn.type = "button";
        doneBtn.dataset.itemUsageDone = "true";
        doneBtn.disabled = true;
        doneBtn.setAttribute("aria-describedby", "itemUsageOutcomeHint");
      } else {
        // No-check utility / toggle activity
        if (act.warnings?.length) {
          for (const w of act.warnings) mk(body, "p", "muted", w);
        }
        if (!act.canUse && act.blockedReasons?.length) {
          const blkRow = mk(body, "div", "weaponQuickToggles row wrap");
          for (const r of act.blockedReasons) mk(blkRow, "span", "actionReqPill is-weapon-unusable", r);
        }
        const toggleName = act.outcome?.toggleEffect ? normalizeName(act.outcome.toggleEffect.name || act.label) : "";
        const isToggleActive = Boolean(toggleName && (sNow.effects || []).some(e => e && normalizeName(e.name) === toggleName));
        if (isToggleActive) {
          mk(body, "div", "muted", "Currently active — using this again turns it off.");
        }

        const cancelBtn = mk(actions, "button", "", "Cancel");
        cancelBtn.type = "button";
        cancelBtn.addEventListener("click", () => dialog.close());

        const delTo = act.outcome?.delegateTo || "";
        const ctaLabel = delTo === "consumable" ? "Open Consumable"
          : delTo === "deployable" ? "Deploy Object"
          : delTo === "objectInteraction" ? "Open Object Interaction"
          : (isToggleActive ? "Turn Off" : "Use");
        const useBtn = mk(actions, "button", "restPrimary", ctaLabel);
        useBtn.type = "button";
        useBtn.dataset.itemUtilityCommit = "true";
        useBtn.disabled = !act.canUse || !allowMutation;
        useBtn.addEventListener("click", () => {
          if (delTo === "consumable") {
            dialog.close();
            ensureConsumablesLoaded().then(() => {
              if (typeof openConsumableDialog === "function") {
                const delOpts = {
                  actor: { profile: pNow, session: sNow },
                  ...(activeSurf ? { hostAdapter: activeSurf.hostAdapter || null, surfaceCtx: activeSurf } : {}),
                  ...(Array.isArray(o.encounterTargets) ? { encounterTargets: o.encounterTargets } : {}),
                  ...(o.combatantId ? { combatantId: o.combatantId } : {}),
                  ...(act.actionZone ? { turnSlot: act.actionZone } : {})
                };
                openConsumableDialog(flowState.itemId || liveItem?.id || flowState.itemName, triggerEl, delOpts);
              }
            });
            return;
          }
          if (delTo === "deployable") {
            dialog.close();
            ensureDeployablesLoaded().then(() => {
              if (typeof openDeployableDeployModal === "function") {
                const delOpts = {
                  actor: { profile: pNow, session: sNow },
                  hostMutate: (lbl, fn, meta) => mutateSurface(lbl, fn, meta),
                  ...(activeSurf ? { hostAdapter: activeSurf.hostAdapter || null, surfaceCtx: activeSurf } : {}),
                  trigger: triggerEl
                };
                openDeployableDeployModal(liveItem || flowState.itemName, triggerEl, delOpts);
              }
            });
            return;
          }
          if (delTo === "objectInteraction" && typeof openObjectInteractionDialog === "function") {
            dialog.close();
            openObjectInteractionDialog(pNow, sNow, { trigger: triggerEl, surfaceCtx: activeSurf || null });
            return;
          }
          commitActivity("utility");
        });
      }
      return;
    }

    // Committed Step 3: Post-Outcome Page Isolation (no outcome picker, no pre-outcome adjusters)
    const statusLabel = flowState.outcome === "success" ? "Succeeded"
      : (flowState.outcome === "failure" ? "Failed" : "Completed");
    const resHead = mk(body, "div", "weaponRiderHead");
    mk(resHead, "strong", "", act.label + " — " + statusLabel);
    resHead.dataset.itemUsageResultStatus = flowState.outcome || "utility";

    const noteText = flowState.outcome === "failure"
      ? (act.outcome?.failNote || "Attempt failed.")
      : (act.outcome?.successNote || act.summary || "Completed.");
    if (noteText) mk(body, "p", "", noteText);

    const led = flowState.spendLedger || {};
    const effectsSummary = [];
    if (led.toggledEffectPrev?.action === "added") effectsSummary.push("Activated: " + (led.toggledEffectPrev.entry?.name || act.label));
    else if (led.toggledEffectPrev?.action === "removed") effectsSummary.push("Ended: " + (led.toggledEffectPrev.entry?.name || act.label));
    if (led.pushedEffects?.length) effectsSummary.push("Applied: " + led.pushedEffects.map(e => e.name || act.label).join(", "));
    if (led.addedCondition) effectsSummary.push("Condition: " + led.addedCondition);
    if (act.outcome?.healFormula && flowState.outcome !== "failure") effectsSummary.push("Healing: " + act.outcome.healFormula);
    if (led.qtyConsumed > 0) effectsSummary.push("Consumed ×" + led.qtyConsumed);
    if (led.chargesSpent > 0) effectsSummary.push("Spent " + led.chargesSpent + (led.chargesSpent === 1 ? " charge" : " charges"));
    if (led.poolId && led.poolSpent > 0) {
      const poolRec = characterResources(pNow, sNow).find(r => r && r.id === led.poolId);
      effectsSummary.push("Spent " + led.poolSpent + " " + (poolRec?.name || led.poolId));
    }
    if (led.inspirationSpent) effectsSummary.push("Spent Inspiration");
    if (Array.isArray(led.consumedConsumableBonuses) && led.consumedConsumableBonuses.length) {
      for (const cb of led.consumedConsumableBonuses) {
        if (!cb) continue;
        effectsSummary.push((cb.label || "Bonus") + (cb.bonusDisplay ? (" (" + cb.bonusDisplay + ")") : "") + (cb.endedConcentration ? " \u00b7 Concentration ended" : ""));
      }
    }
    if (led.turnSlotSpent) {
      const slotName = led.turnSlotSpent === "bonusActionUsed" ? "Bonus Action" : (led.turnSlotSpent === "reactionUsed" ? "Reaction" : "Action");
      effectsSummary.push("Spent " + slotName);
    }
    if (led.restSpecialUseMarked) effectsSummary.push("Used 1-tool-per-rest special use");
    if (effectsSummary.length) {
      const sumEl = mk(body, "div", "muted", effectsSummary.join(" · "));
      sumEl.dataset.itemUsageSpendSummary = "true";
    }

    const undoBtn = mk(actions, "button", "", "Undo");
    undoBtn.type = "button";
    undoBtn.dataset.itemUsageUndo = "true";
    undoBtn.addEventListener("click", () => {
      const targetStep = flowState.steps.includes("check") ? "check" : (flowState.steps[0] || "outcome");
      refundIfCommitted(targetStep);
      renderStep();
    });

    const againBtn = mk(actions, "button", "", "Use again");
    againBtn.type = "button";
    againBtn.dataset.itemUsageAgain = "true";
    againBtn.addEventListener("click", () => {
      const curActor = getLiveActor();
      if (!curActor) return;
      const freshItem = _iuFindLiveItem(curActor.session, flowState.itemId || itemOrId, flowState.itemName);
      const freshTe = getLiveTurnEconomy();
      const againOpts = {
        fromUseAnObject: Boolean(o.fromUseAnObject),
        preselectedActivityId: o.preselectedActivityId || "",
        ...(freshTe ? { turnEconomy: freshTe } : {})
      };
      const freshFlow = createItemUsageFlowState(curActor.profile, curActor.session, freshItem, againOpts);
      if (freshFlow && freshFlow.activities?.length) {
        lastCommitUsedHostUndo = false;
        poolRerollStatus = "";
        poolRerollUndoStack.length = 0;
        flowState = freshFlow;
        renderStep();
      } else {
        dialog.close();
      }
    });

    const doneBtn = mk(actions, "button", "restPrimary", "Done");
    doneBtn.type = "button";
    doneBtn.dataset.itemUsageDone = "true";
    doneBtn.addEventListener("click", () => dialog.close());
  };

  renderStep();
  dialog.showModal();
  return dialog;
}
