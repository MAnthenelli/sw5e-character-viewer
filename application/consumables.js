function isDroidOrConstruct(profile) {
  const spName = String(profile?.species || "");
  if (/\bdroid\b|\bconstruct\b/i.test(spName)) return true;
  const sp = typeof speciesRecord === "function" ? speciesRecord(spName) : null;
  if (sp?.traits?.some(t => /^droid$/i.test(String(t.name || "")))) return true;
  return false;
}

function dominantHitDieSize(profile, session = null) {
  if (profile) {
    const hd = hitDiceState(profile, session);
    if (Array.isArray(hd?.pools) && hd.pools.length) {
      let best = hd.pools[0];
      for (const p of hd.pools) {
        if ((p.max || 0) > (best.max || 0) || ((p.max || 0) === (best.max || 0) && (p.die || 0) > (best.die || 0))) {
          best = p;
        }
      }
      if (best?.die > 0) return best.die;
    }
  }
  return profile?.hitDie || 8;
}

function isWeaponCompatibleWithStandardAmmo(rule, params, ammoRule = null) {
 if (!rule || rule.category !== "Weapon" || !params) return false;
 if (ammoRule) {
  const req = weaponAmmoRequirement(rule);
  return Boolean(req && isInventoryItemCompatibleAmmo(ammoRule, req));
 }
 const fam = String(params.ammoFamily || "").trim();
 if (!fam) return false;
 if (fam === "powerGenerator") {
  return normalizeName(weaponStandardAmmoSpec(rule)?.ammoName || "") === "power generator" ||
   (Boolean(params.launcher) && normalizeName(rule.name || "") === normalizeName(params.launcher));
 }
 return isWeaponCompatibleWithSpecializedAmmo(rule, /^(arrow|bolt|dart)$/i.test(fam) ? { projectileType: fam.toLowerCase() } : params);
}
function isWeaponCompatibleWithPoison(wRule, params = null, item = null) {
  if (!wRule || wRule.category !== "Weapon") return false;
  const cls = String(wRule.classification || "");
  if (/vibroweapon/i.test(cls)) return true;
  const props = Array.isArray(wRule.properties) ? wRule.properties : [];
  if (params?.allowSlugCartridge && props.some(p => /slug\s*cartridge/i.test(String(p || "")))) return true;
  const effs = Array.isArray(wRule.effects) ? wRule.effects : [];
  const hasProj = kind => effs.some(e => e && e.type === "weaponRule" && e.kind === "projectileTypes" && Array.isArray(e.params?.types) && e.params.types.some(t => String(t).toLowerCase() === kind));
  if (params?.allowWristLauncher && hasProj("dart")) return true;
  if (params?.allowArrow !== false && hasProj("arrow")) return true;
  // Modal weapons with a vibroweapon mode (e.g., Bo-rifle -> Techstaff, Saberstaff -> Tech-staff)
  if (typeof itemRule === "function") {
    const baseRule = item ? itemRule(item.name, item) : null;
    const modalModes = parseModalModes([...props, ...((baseRule && Array.isArray(baseRule.properties)) ? baseRule.properties : [])]);
    for (const modeName of modalModes) {
      const mRule = itemRule(modeName);
      if (mRule && /vibroweapon/i.test(String(mRule.classification || ""))) return true;
    }
  }
  return false;
}

function buildSubstanceEffects(sub, phase) {
  if (!sub) return [];
  const isHigh = phase !== "low";
  const phaseLabel = isHigh ? "substance high" : "substance low";
  if ((sub.effectKind === "abilityDie" || sub.effectKind === "conTempHp") && sub.ability) {
    const dieVal = sub.highDie || "1d3";
    const signedDie = isHigh ? ("+" + dieVal) : ("−" + dieVal);
    const out = [
      { type: "saveMod", abilities: [sub.ability], mode: "die", value: isHigh ? dieVal : ("−" + dieVal), condition: phaseLabel },
      { type: "conditionalCheckMod", ability: sub.ability, mode: "note", condition: signedDie + " to " + sub.ability + " checks" + (sub.includesAttacks ? " and attack rolls" : "") + " (" + phaseLabel + ")" }
    ];
    if (sub.includesAttacks) {
      out.push({
        type: "contextualNote",
        surface: "attacks",
        ability: sub.ability,
        text: signedDie + " to " + sub.ability + " attack rolls (" + phaseLabel + ")."
      });
    }
    return out;
  }
  if (sub.effectKind === "forcePoints" || sub.effectKind === "techPoints") {
    const dieVal = sub.highDie || "2d3";
    const poolLabel = sub.effectKind === "forcePoints" ? "Force" : "Tech";
    const signedDie = isHigh ? ("+" + dieVal) : ("−" + dieVal);
    return [
      {
        type: "contextualNote",
        surface: "casting",
        text: signedDie + " current & maximum " + poolLabel + " points (" + phaseLabel + ")."
      }
    ];
  }
  return [];
}

function consumableSpec(rule) {
  if (!rule) return null;
  const name = String(rule.name || "").trim();
  const cat = rule.category;

  // Resolve full catalog record if caller passed a minimal { name, category } stub without effects[]
  let resolvedRule = rule;
  if (!Array.isArray(rule.effects) && name && typeof itemRule === "function") {
    const catalogRec = itemRule(name);
    if (catalogRec && Array.isArray(catalogRec.effects)) resolvedRule = catalogRec;
  }
  const ruleEffects = Array.isArray(resolvedRule.effects) ? resolvedRule.effects : [];

  // 1. Structured consumableRule primitive (Medical, Poison, Spice, AlcoholicBeverage, Rations)
  const consRule = ruleEffects.find(e => e && e.type === "consumableRule" && e.kind !== "traumakitEnhancement");
  if (consRule) {
    const p = consRule.params || {};
    if (consRule.kind === "substance") {
      return {
        verb: p.verb || "Use",
        combat: p.combatZone === undefined ? "action" : p.combatZone,
        selfAllowed: p.selfAllowed !== false,
        maxUses: p.maxUses || 1,
        duration: p.highDuration || "1 minute",
        durationSpec: consRule.durationSpec || { anchor: "timed", value: 1, unit: "minute" },
        turnTriggers: Array.isArray(consRule.turnTriggers) ? consRule.turnTriggers : [],
        timedEffect: true,
        substance: p,
        note: "High (" + (p.highDuration || "1 minute") + "): " + (p.highSummary || "") + ". End of high: DC " + (p.lowSaveDC || 14) + " " + (p.lowSaveAbility || "Wisdom") + " save or " + (p.lowDuration || "10 minutes") + " Low (" + (p.lowSummary || "") + "). End of low: DC " + (p.addictionSaveDC || 14) + " " + (p.addictionSaveAbility || "Constitution") + " save to resist addiction."
      };
    }
    return {
      verb: p.verb || "Use",
      combat: p.combatZone === undefined ? "action" : p.combatZone,
      selfAllowed: Boolean(p.selfAllowed),
      maxUses: p.maxUses || 1,
      ...(p.useLabel ? { useLabel: p.useLabel } : {}),
      ...(p.healing ? { healing: true } : {}),
      ...(p.hitDieHealing ? { hitDieHealing: true, hitDice: p.hitDice || 1 } : {}),
      ...(p.creatureRestriction ? { creatureRestriction: p.creatureRestriction } : {}),
      ...(p.curesPoison ? { curesPoison: true } : {}),
      ...(p.antitoxModes ? { antitoxModes: true } : {}),
      ...(p.stabilizes ? { stabilizes: true } : {}),
      ...(p.traumakit ? { traumakit: true } : {}),
      ...(p.weaponTarget ? { weaponTarget: true } : {}),
      ...(p.poisonEligible ? { poisonEligible: true, poison: p } : {}),
      ...(p.duration ? { duration: p.duration } : {}),
      durationSpec: consRule.durationSpec || null,
      ...(p.advantageDurationSpec ? { advantageDurationSpec: p.advantageDurationSpec } : {}),
      turnTriggers: Array.isArray(consRule.turnTriggers) ? consRule.turnTriggers : [],
      note: p.note || ""
    };
  }

  // Enhanced Medpacs (Phase 4 enhanced items: 2 to 6 Hit Dice + Constitution modifier, min 1 HP)
  const medpacMatch = name.match(/^medpac\s*\((fine|improved|superior|exceptional|champion)\)$/i);
  if (medpacMatch) {
    const tierDice = { fine: 2, improved: 3, superior: 4, exceptional: 5, champion: 6 };
    const hitDice = tierDice[medpacMatch[1].toLowerCase()] || 1;
    return {
      verb: "Use",
      combat: "action",
      healing: true,
      hitDieHealing: true,
      hitDice,
      creatureRestriction: "living",
      selfAllowed: true,
      maxUses: 1,
      durationSpec: { anchor: "instant" },
      note: "As an action, restore hit points to a beast or humanoid within 5 feet: roll " +
        hitDice + " Hit Dice + Constitution modifier (minimum 1 HP)."
    };
  }

  // 2. Structured weaponRule consumables (Explosives, Weapon Enhancements, Specialized Ammo, Area Ammo)
  const rawDeploySpec = (resolvedRule.deployableSpec && typeof resolvedRule.deployableSpec === "object") ? resolvedRule.deployableSpec : null;
  const detonationModes = Array.isArray(rawDeploySpec?.detonationModes)
    ? rawDeploySpec.detonationModes.map(m => String(m || "").trim().toLowerCase()).filter(Boolean)
    : [];
  const autoDeployExplosiveSpec = (rawDeploySpec && detonationModes.length === 0) ? rawDeploySpec : null;
  const timerDeployMeta = (rawDeploySpec && detonationModes.length > 0)
    ? { detonationModes, timerDeployableSpec: rawDeploySpec, initiativeTrigger: rawDeploySpec.initiativeTrigger || null, ...(rawDeploySpec.ownerOnlyDefuse ? { ownerOnlyDefuse: true } : {}) }
    : {};
  const explosiveRule = ruleEffects.find(e => e && e.type === "weaponRule" && e.kind === "explosive");
  if (explosiveRule) {
    const ep = explosiveRule.params || {};
    return {
      verb: ep.verb || (autoDeployExplosiveSpec ? "Deploy" : "Use"),
      combat: ep.combatZone === undefined ? "action" : ep.combatZone,
      selfAllowed: false,
      maxUses: 1,
      explosive: ep,
      ...(ep.ownerOnlyDefuse || rawDeploySpec?.ownerOnlyDefuse ? { ownerOnlyDefuse: true } : {}),
      ...(autoDeployExplosiveSpec ? { deployableSpec: autoDeployExplosiveSpec } : {}),
      ...timerDeployMeta,
      durationSpec: explosiveRule.durationSpec || null,
      turnTriggers: Array.isArray(explosiveRule.turnTriggers) ? explosiveRule.turnTriggers : [],
      note: [
        ep.area || "",
        ep.saveDC && ep.saveAbility ? ("DC " + ep.saveDC + " " + ep.saveAbility + " save") : "",
        ep.damage ? (ep.damage + (ep.halfOnSuccess ? " (half on success)" : "")) : "",
        ep.onFailNote || ""
      ].filter(Boolean).join(" · ")
    };
  }
  if (cat === "Explosive") {
    return {
      verb: autoDeployExplosiveSpec ? "Deploy" : "Use",
      combat: "action",
      selfAllowed: false,
      maxUses: 1,
      ...(autoDeployExplosiveSpec ? { deployableSpec: autoDeployExplosiveSpec } : {}),
      ...timerDeployMeta,
      note: "Resolve range, saving throw DC, and area effect at the table."
    };
  }
  const wepEnh = ruleEffects.find(e => e && e.type === "weaponRule" && e.kind === "weaponEnhancement");
  if (wepEnh) {
    const p = wepEnh.params || {};
    const gp = p.grantProperty;
    const targetTxt = (p.targetClassifications || []).includes("Lightweapon")
      ? "one lightweapon"
      : "one vibroweapon or pair of handwraps";
    const propTxt = gp?.name
      ? (" and gains " + gp.name + " " + (gp.baseNumber || 13) + " (or +" + (gp.increment || 1) + ", max " + (gp.maxNumber || 18) + ")")
      : "";
    return {
      verb: "Apply",
      combat: "action",
      selfAllowed: false,
      weaponTarget: true,
      targetClassifications: p.targetClassifications || [],
      enhancement: p,
      maxUses: 1,
      duration: "1 minute",
      durationSpec: wepEnh.durationSpec || { anchor: "timed", value: 1, unit: "minute" },
      timedEffect: true,
      note: "As an action, apply to " + targetTxt + " within 5 feet: +" + (p.damageBonus || 1) + " damage" + propTxt + " for 1 minute."
    };
  }
  const specAmmo = ruleEffects.find(e => e && e.type === "weaponRule" && e.kind === "specializedAmmo");
  if (specAmmo) {
    const p = specAmmo.params || {};
    const ammoNote = p.projectileType
      ? (p.note || ("Load into a compatible " + p.projectileType + " weapon or launcher" +
          (p.overrideDice && p.overrideDie ? (" (" + p.overrideDice + "d" + p.overrideDie + " " + (p.overrideDamageType || "kinetic") + " on hit)") : "") + "."))
      : p.ammoFamily === "powerCell"
        ? ("Load into a compatible power-cell blaster" + (p.overrideDamageType ? " (deals " + p.overrideDamageType + " damage)" : "") + ".")
        : "Load into a compatible kinetic slug-cartridge blaster.";
    return {
      verb: "Load",
      combat: null,
      selfAllowed: false,
      weaponTarget: true,
      specializedAmmo: p,
      durationSpec: specAmmo.durationSpec || null,
      maxUses: 1,
      note: ammoNote
    };
  }
  const stdAmmo = ruleEffects.find(e => e && e.type === "weaponRule" && e.kind === "standardAmmo");
  if (stdAmmo) {
    const p = stdAmmo.params || {};
    const fam = String(p.ammoFamily || "");
    const ammoNote = fam === "powerCell"
      ? "Load into a compatible power-cell blaster."
      : fam === "slugCartridge"
        ? "Load into a compatible kinetic slug-cartridge blaster."
        : fam === "powerGenerator"
          ? ("Load into a compatible " + (p.launcher || "blaster cannon").toLowerCase() + " (10 minutes of continuous fire).")
          : (p.launcher
            ? ("Load into a compatible " + p.launcher.toLowerCase() + ".")
            : ("Load into a compatible " + (fam || "ranged") + " weapon."));
    return {
      verb: "Load",
      combat: null,
      selfAllowed: false,
      weaponTarget: true,
      standardAmmo: p,
      durationSpec: stdAmmo.durationSpec || null,
      maxUses: 1,
      note: ammoNote
    };
  }
  const areaAmmo = ruleEffects.find(e => e && e.type === "weaponRule" && e.kind === "areaAmmo");
  if (areaAmmo) {
    const p = areaAmmo.params || {};
    return {
      verb: "Fire",
      combat: "action",
      selfAllowed: false,
      maxUses: p.maxUses || 3,
      useLabel: p.useLabel || "line uses",
      fireModes: Array.isArray(p.fireModes) ? p.fireModes : [],
      areaAmmo: p,
      durationSpec: areaAmmo.durationSpec || null,
      note: (p.launcher || "Launcher") + " ammunition: DC " + (p.saveDC || 14) + " " + (p.saveAbility || "Dexterity") + " save (" + (p.damage || "") + ", half on success)."
    };
  }
  if (resolvedRule.deployableSpec && typeof resolvedRule.deployableSpec === "object" && cat !== "Weapon" && cat !== "Armor") {
    const ds = resolvedRule.deployableSpec;
    return {
      verb: "Deploy",
      combat: "action",
      selfAllowed: false,
      maxUses: 1,
      deployableSpec: ds,
      durationSpec: ds.duration ? { anchor: "manual" } : null,
      note: ds.note || ""
    };
  }
  return null;
}

function consumableUsesRemaining(item, spec) {
  if (!spec || !(spec.maxUses > 1)) return null;
  const current = Number.isInteger(item?.uses) && item.uses > 0 ? Math.min(item.uses, spec.maxUses) : spec.maxUses;
  return { current, max: spec.maxUses, label: spec.useLabel || "uses" };
}

function _resolveConsumableActor(options = {}) {
  if (options && options.actor && options.actor.profile && options.actor.session) return options.actor;
  const surf = options?.surfaceCtx || null;
  if (typeof surf?.hostAdapter?.getActor === "function") {
    const a = surf.hostAdapter.getActor();
    if (a && a.profile && a.session) return a;
  }
  if (surf && surf.profile && surf.session) return { profile: surf.profile, session: surf.session };
  const live = typeof resolvePlaySurfaceActor === "function" ? resolvePlaySurfaceActor() : null;
  if (live && live.profile && live.session) return live;
  return (typeof app !== "undefined" ? app.character : null);
}

function _resolveConsumableTurnSlotForUse(profile, session, item, spec, options = {}) {
  if (typeof resolveConsumableTurnSlot === "function") {
    return resolveConsumableTurnSlot(profile, session, item, spec, {
      ...(options?.turnSlot !== undefined ? { turnSlot: options.turnSlot } : {})
    });
  }
  if (options?.turnSlot !== undefined && options.turnSlot !== null && String(options.turnSlot).trim() !== "") {
    const raw = String(options.turnSlot).trim().toLowerCase();
    if (raw === "action" || raw === "bonus" || raw === "reaction") return raw;
    if (raw === "free" || raw === "special" || raw === "no action") return null;
    return null;
  }
  const base = spec?.combat ? String(spec.combat).trim().toLowerCase() : "";
  if (base === "action" || base === "bonus" || base === "reaction") return base;
  return null;
}

function _resolveConsumableTurnEconomyCtx(profile, session, hostAdapter = null) {
  const gmExec = typeof resolveGmExecuteContext === "function"
    ? resolveGmExecuteContext(hostAdapter?.gmExecuteContext)
    : null;
  if (gmExec) {
    const gmTe = (typeof hostAdapter?.getTurnEconomy === "function" ? hostAdapter.getTurnEconomy() : null)
      || (typeof gmExec.getTurnEconomy === "function" ? gmExec.getTurnEconomy() : null);
    const gmStamp = typeof gmExec.getTurnStamp === "function" ? gmExec.getTurnStamp() : "";
    return {
      kind: "gm",
      active: Boolean(gmTe),
      isGmHosted: true,
      isCompanionInInit: false,
      ownerInfo: null,
      turnEconomy: gmTe || null,
      turnStamp: gmStamp || "",
      isOnTurn: true
    };
  }
  if (profile?.isCompanion && typeof _playerInitFindCompanionOwner === "function") {
    const ownerInfo = _playerInitFindCompanionOwner(profile, session);
    const ownerPc = ownerInfo?.session?.playerCombat;
    if (ownerInfo && ownerPc?.active) {
      const compRec = ownerPc.companions?.[ownerInfo.compId] || null;
      const compTe = compRec?.turnEconomy
        || (typeof createDefaultTurnEconomy === "function"
          ? createDefaultTurnEconomy(Boolean(session?.reactionUsed))
          : null);
      return {
        kind: "companion",
        active: true,
        isGmHosted: false,
        isCompanionInInit: true,
        ownerInfo,
        turnEconomy: compTe,
        turnStamp: "pc:" + (Number(ownerPc.turnSeq) || 1),
        isOnTurn: ownerPc.phase !== "betweenTurns"
      };
    }
  }
  const pcActive = Boolean(session?.playerCombat?.active === true);
  return {
    kind: pcActive ? "playerCombat" : "none",
    active: pcActive,
    isGmHosted: false,
    isCompanionInInit: false,
    ownerInfo: null,
    turnEconomy: pcActive ? (session.playerCombat.turnEconomy || null) : null,
    turnStamp: pcActive ? ("pc:" + (Number(session.playerCombat.turnSeq) || 1)) : "",
    isOnTurn: pcActive ? session.playerCombat.phase !== "betweenTurns" : true
  };
}

function _evaluateConsumableTurnGate(profile, session, item, spec, options = {}, hostAdapter = null) {
  const slot = _resolveConsumableTurnSlotForUse(profile, session, item, spec, options);
  const ctx = _resolveConsumableTurnEconomyCtx(profile, session, hostAdapter);
  if (!slot || typeof evaluatePreCommitTurnEconomyGate !== "function") {
    return {
      slot: slot || null,
      ctx,
      active: false,
      allowed: true,
      blocked: false,
      reason: "",
      costLabel: "Free Action",
      costSummary: ""
    };
  }
  const gate = evaluatePreCommitTurnEconomyGate(profile, session, slot, {
    active: ctx.active,
    ...(ctx.turnEconomy ? { turnEconomy: ctx.turnEconomy } : {}),
    ...(ctx.turnStamp ? { turnStamp: ctx.turnStamp } : {}),
    isOnTurn: ctx.isOnTurn,
    bypassState: Boolean(options?.bypassState),
    actionName: item?.name || ""
  });
  return { ...gate, slot, ctx };
}

function useConsumableItem(itemId, options = {}) {
  const actor = _resolveConsumableActor(options);
  if (!actor || !actor.profile || !actor.session) return;
  const { profile, session } = actor;
  const surfaceCtx = options?.surfaceCtx || null;
  const hostAdapter = options?.hostAdapter || surfaceCtx?.hostAdapter || null;
  const item = (session.equipped || []).find(entry => entry.id === itemId);
  const rule = item ? itemRule(item.name, item) : null;
  const spec = rule ? consumableSpec(rule) : null;
  const turnGate = _evaluateConsumableTurnGate(profile, session, item, spec, options, hostAdapter);
  const effectiveTurnSlot = turnGate.slot;
  if (hostAdapter && typeof hostAdapter.onUseConsumable === "function") {
    const gmOpts = {
      ...options,
      ...(options.turnSlot === undefined ? { turnSlot: effectiveTurnSlot } : {}),
      ...(options.bypassState && options.force === undefined ? { force: true } : {})
    };
    const gmRes = hostAdapter.onUseConsumable(itemId, gmOpts);
    if (gmRes && gmRes.ok === false) {
      return { ...gmRes, blocked: Boolean(gmRes.blocked || gmRes.reason) };
    }
    return gmRes;
  }
  if (!item || !spec) return;
  if (turnGate.blocked) {
    return {
      ok: false,
      blocked: true,
      reason: turnGate.reason || "Turn economy slot unavailable",
      slot: effectiveTurnSlot
    };
  }
  const target = options.target || (spec.selfAllowed ? "self" : "other");
  const targetLabel = options.targetLabel || (target === "self" ? profile.name : "Another creature");
  const targetItemId = options.targetItemId || "";
  const useCost = Math.max(1, Math.floor(Number(options.useCost) || 1));
  const fireModeLabel = String(options.fireModeLabel || "").trim();
  const healing = Math.max(0, Math.floor(Number(options.healing) || 0));
  const mode = options.mode || (spec.antitoxModes ? "cure" : "");
  const note = (options.note || "").trim();
  const shouldConsume = options.consumeInventory !== undefined
    ? Boolean(options.consumeInventory)
    : isEquipmentConsumptionTracked(session);
  const label = spec.verb + " " + item.name;
  const bypassState = Boolean(options?.bypassState);

  const applyConsumableBody = (next, prof) => {
    const found = (next.equipped || []).find(entry => entry.id === itemId);
    if (!found) return false;
    if (shouldConsume) {
      if (spec.maxUses > 1) {
        const curUses = Number.isInteger(found.uses) && found.uses > 0 ? found.uses : spec.maxUses;
        if (curUses > useCost) {
          found.uses = curUses - useCost;
        } else if (found.quantity > 1) {
          found.quantity--;
          found.uses = spec.maxUses;
        } else {
          next.equipped = next.equipped.filter(entry => entry.id !== itemId);
        }
      } else if (found.quantity > 1) {
        found.quantity--;
      } else {
        next.equipped = next.equipped.filter(entry => entry.id !== itemId);
      }
    }

    if (spec.enhancement && targetItemId) {
      const targetWep = next.equipped.find(entry => entry.id === targetItemId);
      if (targetWep) {
        next.consumableEffects = (next.consumableEffects || []).filter(ce => !(ce.targetItemId === targetWep.id && normalizeName(ce.name) === normalizeName(item.name)));
        const gp = spec.enhancement.grantProperty;
        const enhSummary = [
          spec.enhancement.damageBonus ? ("+" + spec.enhancement.damageBonus + " damage") : "",
          gp?.name ? (gp.name + " " + (gp.baseNumber || 13) + " (or +" + (gp.increment || 1) + ", max " + (gp.maxNumber || 18) + ")") : ""
        ].filter(Boolean).join(" · ");
        next.consumableEffects.push({
          id: newID(),
          name: item.name,
          duration: spec.duration || "1 minute",
          durationSpec: spec.durationSpec || { anchor: "timed", value: 1, unit: "minute" },
          source: { kind: "equipment", name: item.name },
          targetItemId: targetWep.id,
          targetWeaponName: targetWep.name,
          enhancement: { ...spec.enhancement },
          note: note || (targetWep.name + ": " + enhSummary),
          rules: rule?.description || ""
        });
      }
    } else if (spec.poisonEligible && targetItemId) {
      const targetWep = next.equipped.find(entry => entry.id === targetItemId);
      if (targetWep) {
        next.consumableEffects = (next.consumableEffects || []).filter(ce => !(ce.targetItemId === targetWep.id && normalizeName(ce.name) === normalizeName(item.name)));
        const pp = spec.poison || {};
        const targetWepRule = activeWeaponRule(targetWep).rule;
        const comp = weaponPoisonCompartmentSpec(targetWepRule);
        const effDur = comp?.duration || spec.duration || "1 minute";
        const effDurSpec = comp?.durationSpec || spec.durationSpec || { anchor: "timed", value: 1, unit: "minute" };
        const shotsMax = Number(comp?.shots) || 0;
        next.consumableEffects.push({
          id: newID(),
          name: item.name,
          duration: effDur,
          durationSpec: effDurSpec,
          source: { kind: "equipment", name: item.name },
          targetItemId: targetWep.id,
          targetWeaponName: targetWep.name,
          poison: {
            saveDC: Number(pp.saveDC) || 14,
            saveAbility: pp.saveAbility || "Constitution",
            damage: pp.damage || "2d4 poison",
            halfOnSuccess: pp.halfOnSuccess !== false,
            ...(shotsMax > 0 ? { shotsMax, shotsRemaining: shotsMax } : {})
          },
          note: note || (targetWep.name + ": DC " + (pp.saveDC || 14) + " " + (pp.saveAbility || "Constitution") + " save or " + (pp.damage || "2d4 poison") + " (half on success)." + (shotsMax > 0 ? (" " + shotsMax + " shots (" + effDur + ").") : (" Retains potency for " + effDur + "."))),
          rules: rule?.description || ""
        });
      }
    } else if ((spec.specializedAmmo || spec.standardAmmo) && targetItemId) {
      const targetWep = next.equipped.find(entry => entry.id === targetItemId);
      if (targetWep) {
        targetWep.loadedAmmo = item.name;
        const aw = activeWeaponRule(targetWep);
        const wp = aw.rule ? weaponPropertyProfile(aw.rule.properties) : null;
        if (wp?.reload > 0) {
          const ammoP = spec.specializedAmmo || spec.standardAmmo;
          if (spec.specializedAmmo) {
            if (ammoP.ammoFamily === "powerCell" || ammoP.projectileType) {
              setWeaponLoadedShots(targetWep, aw.modalModeName, wp.reload);
            }
          } else if (ammoP.shotsPerUnit === 1) {
            const curLoaded = weaponLoadedShots(targetWep, wp.reload, aw.modalModeName);
            const nextLoaded = curLoaded < wp.reload ? Math.min(wp.reload, curLoaded + 1) : wp.reload;
            setWeaponLoadedShots(targetWep, aw.modalModeName, nextLoaded);
          } else {
            setWeaponLoadedShots(targetWep, aw.modalModeName, wp.reload);
          }
        }
      }
    } else if (target === "self") {
      if ((spec.healing || (spec.traumakit && mode === "tend")) && healing > 0) {
        recoverHP(next, healing, hitPointMaximum(prof, next));
      }
      if (spec.curesPoison && (!spec.antitoxModes || mode === "cure")) {
        next.effects = next.effects.filter(e => e.name !== "Poisoned");
      }
      if (spec.substance) {
        const sub = spec.substance;
        next.consumableEffects = next.consumableEffects || [];
        next.consumableEffects.push({
          id: newID(),
          name: item.name,
          duration: sub.highDuration || "1 minute",
          durationSpec: spec.durationSpec || { anchor: "timed", value: 1, unit: "minute" },
          turnTriggers: Array.isArray(spec.turnTriggers) ? spec.turnTriggers : [],
          source: { kind: "equipment", name: item.name },
          substance: { ...sub, phase: "high" },
          effects: buildSubstanceEffects(sub, "high"),
          note: note || ("High: " + sub.highSummary + ". At end of high: DC " + sub.lowSaveDC + " " + sub.lowSaveAbility + " save or " + sub.lowDuration + " Low."),
          rules: rule?.description || ""
        });
      } else if (spec.timedEffect || (spec.curesPoison && (!spec.antitoxModes || mode === "advantage"))) {
        next.consumableEffects = next.consumableEffects || [];
        const isAntitoxAdv = Boolean(spec.antitoxModes && mode === "advantage");
        next.consumableEffects.push({
          id: newID(),
          name: item.name,
          duration: spec.duration || "Active",
          durationSpec: (isAntitoxAdv && spec.advantageDurationSpec) || spec.durationSpec || null,
          source: { kind: "equipment", name: item.name },
          ...(isAntitoxAdv ? { effects: [{ type: "saveMod", abilities: ["all"], mode: "advantage", condition: "against poison" }] } : {}),
          note: note || (spec.antitoxModes ? "Advantage on saving throws against poison (1 hour)" : (spec.note || (rule?.description || "").split("\n")[0])),
          rules: rule?.description || ""
        });
      }
    }
    const parts = [item.name + " (" + spec.verb.toLowerCase() + ")"];
    const detonationMode = String(options?.detonationMode || "").trim().toLowerCase();
    if (spec.deployableSpec && typeof deployEquipmentObjectIfAny === "function") {
      const depRes = deployEquipmentObjectIfAny(prof || profile, next, item, rule, { note });
      if (depRes?.ok && depRes.instance) {
        parts.push("Deployed: " + depRes.instance.name);
      }
    } else if (spec.timerDeployableSpec && detonationMode === "timer" && typeof deployEquipmentObjectIfAny === "function") {
      const depRes = deployEquipmentObjectIfAny(prof || profile, next, item, rule, { detonationMode: "timer", note });
      if (depRes?.ok && depRes.instance) {
        const trigInit = Number.isFinite(Number(depRes.instance.initiativeTrigger?.count))
          ? Math.trunc(Number(depRes.instance.initiativeTrigger.count))
          : 20;
        parts.push("Primed (Timer · Init " + trigInit + ")");
      }
    } else if (spec.timerDeployableSpec && detonationMode === "impact") {
      parts.push("Impact");
    }
    if (fireModeLabel) parts.push(fireModeLabel);
    if (target === "self" && (spec.healing || (spec.traumakit && mode === "tend")) && healing > 0) parts.push("+" + healing + " HP");
    else if (target !== "self") parts.push("Target: " + targetLabel + (healing > 0 ? " (+" + healing + " HP)" : ""));
    if (spec.antitoxModes) parts.push(mode === "advantage" ? "Advantage on poison saves (1 hour)" : "Cured Poisoned");
    if (spec.traumakit && mode === "tend") parts.push("Tended wounds (Healer)");
    if (spec.substance && target === "self") parts.push("High (" + (spec.substance.highDuration || "1 minute") + ")");
    if (note) parts.push(note);
    next.lastRoll = parts.join(" · ");
    return true;
  };

  let blockedResult = null;
  const turnCtx = turnGate.ctx;
  if (turnCtx.isCompanionInInit && !turnCtx.isGmHosted && turnCtx.ownerInfo && typeof update === "function" && typeof updateCompanionInSession === "function" && !options?.isEphemeral) {
    const compId = turnCtx.ownerInfo.compId;
    const compLabel = (profile.name || "Companion") + ": " + label;
    const runCompAtomic = () => update(compLabel, ownerNext => {
      const ownerPc = ownerNext?.playerCombat;
      let compApplied = false;
      let pendingSlotRes = null;
      const prevComp = ownerPc?.active
        ? (ownerPc.companions?.[compId] || {
          hasActedInCombat: false,
          turnEconomy: typeof createDefaultTurnEconomy === "function" ? createDefaultTurnEconomy(false) : {}
        })
        : null;
      const tStamp = ownerPc?.active ? ("pc:" + (Number(ownerPc.turnSeq) || 1)) : "";
      if (ownerPc?.active && effectiveTurnSlot && typeof evaluatePreCommitTurnEconomyGate === "function" && typeof spendActorTurnSlotPure === "function") {
        const innerGate = evaluatePreCommitTurnEconomyGate(profile, session, effectiveTurnSlot, {
          active: true,
          turnEconomy: prevComp.turnEconomy,
          turnStamp: tStamp,
          isOnTurn: ownerPc.phase !== "betweenTurns",
          bypassState,
          actionName: item.name
        });
        if (innerGate && innerGate.blocked) {
          blockedResult = { ok: false, blocked: true, reason: innerGate.reason || "Turn economy slot unavailable", slot: effectiveTurnSlot };
          return;
        }
        pendingSlotRes = spendActorTurnSlotPure(prevComp.turnEconomy, effectiveTurnSlot, { turnStamp: tStamp });
      }
      updateCompanionInSession(ownerNext, compId, c => {
        const compProf = typeof buildCompanionActorProfile === "function"
          ? buildCompanionActorProfile(c, turnCtx.ownerInfo.profile, ownerNext)
          : profile;
        compApplied = applyConsumableBody(c, compProf) === true;
      });
      if (compApplied && pendingSlotRes?.turnEconomy && ownerPc?.active) {
        ownerPc.companions = ownerPc.companions || {};
        ownerPc.companions[compId] = {
          hasActedInCombat: Boolean(prevComp?.hasActedInCombat),
          turnEconomy: pendingSlotRes.turnEconomy
        };
        if (Array.isArray(ownerNext.companions)) {
          const cObj = ownerNext.companions.find(c => c && String(c.id) === compId);
          if (cObj) cObj.reactionUsed = Boolean(pendingSlotRes.turnEconomy.reactionUsed);
        }
      }
    });
    if (typeof withoutPlaySurfaceContext === "function") withoutPlaySurfaceContext(runCompAtomic);
    else runCompAtomic();
    if (!blockedResult && surfaceCtx?.handle?.rerender) surfaceCtx.handle.rerender();
    return blockedResult || { ok: true, blocked: false, slot: effectiveTurnSlot };
  }

  const usesHostMutate = Boolean(hostAdapter && typeof hostAdapter.mutate === "function");
  const runMutation = usesHostMutate
    ? (lbl, fn) => hostAdapter.mutate(lbl, fn, { turnSlot: effectiveTurnSlot })
    : (surfaceCtx && typeof surfaceCtx.mutate === "function"
      ? (lbl, fn) => surfaceCtx.mutate(lbl, fn)
      : (lbl, fn) => update(lbl, fn));

  runMutation(label, (next, prof) => {
    const found = (next.equipped || []).find(entry => entry.id === itemId);
    if (!found) return;
    if (!turnCtx.isGmHosted && effectiveTurnSlot && next.playerCombat?.active && typeof consumePlayerCombatSlotIfActive === "function") {
      const slotRes = consumePlayerCombatSlotIfActive(next, prof || profile, effectiveTurnSlot, {
        actionName: item.name,
        bypassState
      });
      if (slotRes && slotRes.blocked) {
        blockedResult = {
          ok: false,
          blocked: true,
          reason: slotRes.reason || "Turn economy slot unavailable",
          slot: effectiveTurnSlot
        };
        return;
      }
    }
    applyConsumableBody(next, prof);
  });
  return blockedResult || { ok: true, blocked: false, slot: effectiveTurnSlot };
}

function _parseConsumableDamageComponent(formula, damageType) {
  const raw = String(formula || "").trim();
  if (!raw) return null;
  try {
    const p = parseDiceFormula(raw);
    if (!p || (!p.terms?.length && !p.bonus)) return null;
    return {
      count: p.count || 0,
      die: p.die || 0,
      bonus: p.bonus || 0,
      ...(Array.isArray(p.terms) && p.terms.length ? { terms: p.terms } : {}),
      damageType: String(damageType || "").trim()
    };
  } catch {
    return null;
  }
}

function _buildConsumableSaveData(spec) {
  const ep = spec?.explosive || null;
  const aa = spec?.areaAmmo || null;
  const src = ep || aa;
  if (!src || !src.saveAbility) return null;
  const damageComponents = [];
  if (Array.isArray(src.damageComponents) && src.damageComponents.length) {
    for (const dc of src.damageComponents) {
      if (!dc) continue;
      const parsed = _parseConsumableDamageComponent(dc.formula, dc.damageType);
      if (parsed) damageComponents.push(parsed);
    }
  } else if (src.damage) {
    const dmgStr = String(src.damage).trim();
    const lastSpace = dmgStr.lastIndexOf(" ");
    if (lastSpace > 0) {
      const parsed = _parseConsumableDamageComponent(dmgStr.slice(0, lastSpace), dmgStr.slice(lastSpace + 1));
      if (parsed) damageComponents.push(parsed);
    } else {
      const parsed = _parseConsumableDamageComponent(dmgStr, "");
      if (parsed) damageComponents.push(parsed);
    }
  }
  const hasDmg = damageComponents.length > 0;
  const halfOnSuccess = Boolean(hasDmg && src.halfOnSuccess);
  const riders = [];
  const conds = [];
  if (Array.isArray(src.conditions)) {
    for (const c of src.conditions) {
      if (c && String(c).trim()) conds.push(String(c).trim());
    }
  }
  if (src.condition && String(src.condition).trim()) {
    const c = String(src.condition).trim();
    if (!conds.some(x => x.toLowerCase() === c.toLowerCase())) conds.push(c);
  }
  if (conds.length) {
    riders.push({ timing: "onFailedSave", conditions: conds });
  }
  if (src.onFailNote && String(src.onFailNote).trim()) {
    riders.push({ timing: "onFailedSave", note: String(src.onFailNote).trim() });
  }
  if (src.zeroHpEffect && String(src.zeroHpEffect).trim()) {
    riders.push({
      timing: (halfOnSuccess && hasDmg) ? "always" : "onFailedSave",
      note: "At 0 HP: " + String(src.zeroHpEffect).trim()
    });
  }
  if (src.areaHazard && String(src.areaHazard).trim()) {
    riders.push({ timing: "always", note: String(src.areaHazard).trim() });
  }
  if (src.specialNote && String(src.specialNote).trim()) {
    riders.push({ timing: "always", note: String(src.specialNote).trim() });
  }
  return {
    saveAbility: String(src.saveAbility).trim(),
    damageComponents,
    hasDmg,
    halfOnSuccess,
    saveEffect: hasDmg ? (halfOnSuccess ? "half" : "none") : "none",
    riders
  };
}

function openConsumableDialog(itemId, trigger, options = {}) {
  const actor = _resolveConsumableActor(options);
  if (!actor || !actor.profile || !actor.session) return;
  const { profile, session } = actor;
  const surfaceCtx = options?.surfaceCtx || null;
  const hostAdapter = options?.hostAdapter || surfaceCtx?.hostAdapter || null;
  const encounterTargets = Array.isArray(options?.encounterTargets) ? options.encounterTargets : null;
  const item = (session.equipped || []).find(entry => entry.id === itemId);
  const rule = item && itemRule(item.name, item);
  const spec = consumableSpec(rule);
  if (!item || !spec || item.stored) return;
  if ((spec.deployableSpec || spec.timerDeployableSpec) && typeof ensureDeployablesLoaded === "function") ensureDeployablesLoaded().catch(() => {});

  const droidSelf = isDroidOrConstruct(profile);
  const scores = effectiveScores(profile, session);
  const conMod = modifier(scores.Constitution || 10);
  const hitDieSides = dominantHitDieSize(profile, session);
  const hitDiceCount = spec.hitDice || 1;
  const usesInfo = consumableUsesRemaining(item, spec);
  const consRules = resolveConsumableRules(profile, session);
  const traumakitEnhList = (spec.traumakit && consRules?.traumakitEnhancements?.length) ? consRules.traumakitEnhancements : [];
  const traumakitEnh = traumakitEnhList.find(e => e.params?.tendDice) || traumakitEnhList[0] || null;

  const { dialog, form, body: modalBody, actions, confirm } = createModalFrame(item.name, trigger, { size: "reading" });
  dialog.dataset.modalKind = "consumable";
  if (options?.fromUseAnObject) dialog.dataset.fromUseAnObject = "true";
  if (surfaceCtx && typeof bindDialogPlaySurfaceContext === "function") bindDialogPlaySurfaceContext(dialog, surfaceCtx);
  const breadcrumbsSlot = document.createElement("div");
  breadcrumbsSlot.hidden = true;
  let syncSaveBreadcrumbs = null;
  const body = document.createElement("div");
  body.className = "modalFormFields";
  const step23Slot = document.createElement("div");
  step23Slot.className = "modalFormFields";
  step23Slot.hidden = true;
  modalBody.append(breadcrumbsSlot, body, step23Slot);
  const field = (tag, label) => {
    const wrapper = appendText(body, "label", label);
    return appendText(wrapper, tag, "");
  };
  dialog.addEventListener("close", () => {
    delete dialog.dataset.saveStep;
  });
  confirm.textContent = spec.verb + " " + item.name;
  if (options?.fromUseAnObject) {
    const rawUoSlot = options.turnSlot !== undefined ? options.turnSlot : (spec.combat ?? null);
    const uoSlot = rawUoSlot === "bonus" ? "bonus" : (rawUoSlot === "reaction" ? "reaction" : (rawUoSlot === "action" ? "action" : "free"));
    const uoLabel = uoSlot === "bonus" ? "Bonus Action" : (uoSlot === "reaction" ? "Reaction" : (uoSlot === "action" ? "Action" : (spec.explosive?.armingNote || "Out of combat")));
    const uoCue = appendText(body, "p", "Use an Object · " + uoLabel);
    uoCue.className = "muted";
    uoCue.dataset.consumableUseObjectCue = uoSlot;
  }

  const evalConsumableTurnGate = () => {
    const liveActor = (typeof hostAdapter?.getActor === "function" ? hostAdapter.getActor() : null)
      || _resolveConsumableActor(options)
      || actor;
    return _evaluateConsumableTurnGate(liveActor.profile, liveActor.session, item, spec, options, hostAdapter);
  };
  const initTurnGate = evalConsumableTurnGate();
  let turnCostEl = null;
  let turnValidationEl = null;
  if (initTurnGate && initTurnGate.slot) {
    turnCostEl = appendText(body, "p", initTurnGate.costSummary || "");
    turnCostEl.id = "consumableTurnCost";
    turnCostEl.className = "muted";
    turnCostEl.dataset.turnEconomyCost = "true";
    turnCostEl.hidden = !initTurnGate.active || !initTurnGate.costSummary;
    turnValidationEl = appendText(body, "p", initTurnGate.blocked ? initTurnGate.reason : "");
    turnValidationEl.id = "consumableTurnValidation";
    turnValidationEl.className = "weaponAttackAmmo is-blocked";
    turnValidationEl.setAttribute("role", "alert");
    turnValidationEl.hidden = !initTurnGate.blocked;
  }
  const syncConsumableTurnGateUI = () => {
    const liveGate = evalConsumableTurnGate();
    if (turnCostEl) {
      const showCost = Boolean(liveGate && liveGate.active && liveGate.costSummary);
      turnCostEl.hidden = !showCost;
      if (showCost) turnCostEl.textContent = liveGate.costSummary;
    }
    if (turnValidationEl) {
      turnValidationEl.hidden = !liveGate?.blocked;
      turnValidationEl.textContent = liveGate?.blocked ? (liveGate.reason || "Turn economy slot unavailable") : "";
    }
    if (liveGate?.blocked) {
      confirm.disabled = true;
      confirm.setAttribute("aria-label", confirm.textContent + " (disabled: " + (liveGate.reason || "Turn economy slot unavailable") + ")");
    } else if (confirm.hasAttribute("aria-label")) {
      confirm.removeAttribute("aria-label");
    }
    return liveGate;
  };

  if (usesInfo) {
    const usesMeta = appendText(body, "p", "Remaining: " + usesInfo.current + " / " + usesInfo.max + " " + usesInfo.label +
      (item.quantity > 1 ? " (" + item.quantity + " carried)" : ""));
    usesMeta.className = "muted";
  }

  // Substance High / Low / Addiction structured readout
  if (spec.substance) {
    const sub = spec.substance;
    const highMeta = appendText(body, "p", "High (" + sub.highDuration + "): " + sub.highSummary + ".");
    highMeta.className = "muted";
    const lowMeta = appendText(body, "p", "End of high: DC " + sub.lowSaveDC + " " + sub.lowSaveAbility + " save or Low (" + sub.lowDuration + "): " + sub.lowSummary + ".");
    lowMeta.className = "muted";
    const addMeta = appendText(body, "p", "End of low: DC " + sub.addictionSaveDC + " " + sub.addictionSaveAbility + " save to resist addiction.");
    addMeta.className = "muted";
  }

  // Traumakit enhancement readouts (Healer feat, Swift Surgery, etc.)
  for (const enh of traumakitEnhList) {
    const tp = enh.params || {};
    const srcN = enh.source?.name || "Traumakit";
    const msg = tp.stabilizeRestoresAbility
      ? (srcN + ": Stabilizing a dying creature also restores " + Math.max(0, modifier(scores[tp.stabilizeRestoresAbility] || 10)) + " HP (" + tp.stabilizeRestoresAbility + " modifier).")
      : (srcN + ": Stabilizing restores " + (tp.stabilizeRestoresHp || 1) + " HP · Tend wounds restores " + (tp.tendDice || "1d6") + " + " + (tp.tendFlat || 4) + " + target's max Hit Dice HP (once per Short or Long Rest per target).");
    const hNote = appendText(body, "p", msg);
    hNote.className = "muted";
  }

  // Live Explosives Mastery / Poisoner Mastery / Area Mastery combat modifiers
    const cEff = resolveCombatEffects(profile, session);
  const prof = profile.proficiency || 2;
  const itemDcInt = 8 + prof + modifier(scores.Intelligence || 10);
  const isExplosive = Boolean(spec?.explosive ? spec.explosive.explosiveEligible : rule?.category === "Explosive");
  const expDealsDamage = Boolean(spec?.explosive ? spec.explosive.damage : true);
  const isExplosiveAmmo = Boolean(spec?.specializedAmmo?.explosiveEligible);
  const isCanister = Boolean(spec?.areaAmmo?.areaScope === "canister");
  const isPoison = Boolean(spec?.poisonEligible);
  const isGunningAmmo = Boolean(spec?.specializedAmmo?.gunningEligible);
  const rEff = resolveResourceEffects(profile, session);
  const expBonusUpg = (rEff?.actionUpgrades || []).find(u => normalizeName(u.targetAction) === "throw grenades and set mines" && u.newZone === "bonus");
  const grenadeBonusUpg = (rEff?.actionUpgrades || []).find(u => normalizeName(u.targetAction) === "throw grenades" && u.newZone === "bonus");
  const isGrenade = Boolean(spec?.explosive && (spec.explosive.explosiveKind === "grenade" || spec.explosive.explosiveKind === "thermalDetonator"));
  const expReactUpg = (rEff?.actionUpgrades || []).find(u => normalizeName(u.targetAction) === "throw grenades and set mines" && u.newZone === "reaction");
  const hasExpReact = Boolean(expReactUpg && hasBonusAction(profile, session, "throw grenades and set mines", expReactUpg.source?.name || ""));
  const hasExpBonus = Boolean(expBonusUpg || (isGrenade && grenadeBonusUpg));
  const hasExpMax1 = Boolean(cEff?.critMods?.some(cm => String(cm.scope || "").toLowerCase() === "explosive" && Array.isArray(cm.maxDamageOnSaveRoll)));
  const hasExpMastery = Boolean(cEff?.attackDamageMods?.some(am => String(am.scope || "").toLowerCase() === "explosive" && am.tradeoff));
  const hasAreaMax1 = Boolean(isCanister && cEff?.critMods?.some(cm => String(cm.scope || "").toLowerCase() === "canister" && Array.isArray(cm.maxDamageOnSaveRoll)));
  const hasAreaMastery = Boolean(isCanister && cEff?.attackDamageMods?.some(am => String(am.scope || "").toLowerCase() === "canister" && am.tradeoff));
  let liveSaveDc = null;
  let liveSaveDcSource = "";
  if (spec.explosive) {
    const ep = spec.explosive;
    let throwAb = "Strength";
    let throwMod = modifier(scores.Strength || 10);
    if (ep.usesStrengthThrowRange && isGrenade) {
      for (const wr of (cEff?.weaponRules || [])) {
        if (wr.kind !== "grenadeThrowAbility" || !Array.isArray(wr.params?.abilities)) continue;
        for (const ab of wr.params.abilities) {
          const m = modifier(scores[ab] || 10);
          if (m > throwMod) { throwMod = m; throwAb = ab; }
        }
      }
    }
    const throwFt = ep.usesStrengthThrowRange ? Math.max(5, 30 + throwMod * 5) : 0;
    const baseExpDc = ep.saveDC || 14;
    let effExpDc = (isExplosive && hasExpMastery) ? Math.max(baseExpDc, itemDcInt) : baseExpDc;
    let expDcSource = (isExplosive && hasExpMastery && itemDcInt > baseExpDc) ? "Explosives Mastery" : "";
    const castEffExp = resolveCastingEffects(profile, session);
    const castStatsExp = castingStats(profile, session);
    for (const im of (castEffExp?.itemDCMods || [])) {
      const sc = String(im.scope || "").toLowerCase();
      if (sc && sc !== "explosive") continue;
      if (im.dcFormula === "forceDC" && Number.isFinite(castStatsExp?.forceDC) && castStatsExp.forceDC > effExpDc) {
        effExpDc = castStatsExp.forceDC;
        expDcSource = im.label || im.sourceName || "Universal Force DC";
      }
    }
    liveSaveDc = effExpDc;
    liveSaveDcSource = expDcSource;
    const deliveryLine = [
      throwFt ? ("Throw range: " + throwFt + " ft (30 + 5 × " + throwAb + " mod)") : (ep.armingNote || ""),
      ep.area || "",
      ep.triggerNote || ""
    ].filter(Boolean).join(" · ");
    if (deliveryLine) {
      const dMeta = appendText(body, "p", deliveryLine);
      dMeta.className = "muted";
    }
    const effectLine = [
      ep.saveAbility ? ("DC " + effExpDc + " " + ep.saveAbility + " save" + (expDcSource ? (" (" + expDcSource + ")") : "")) : "",
      ep.damage ? (ep.damage + (ep.halfOnSuccess ? " (half on success)" : "")) : "",
      ep.onFailNote || "",
      ep.areaHazard || "",
      ep.specialNote || "",
      ep.zeroHpEffect ? ("0 HP: " + ep.zeroHpEffect) : ""
    ].filter(Boolean).join(" · ");
    if (effectLine) {
      const eMeta = appendText(body, "p", effectLine);
      eMeta.className = "muted";
    }
  }
  if (isExplosive && (hasExpBonus || hasExpReact || (hasExpMax1 && expDealsDamage))) {
    const esSource = expReactUpg?.source?.name || expBonusUpg?.source?.name || (isGrenade ? grenadeBonusUpg?.source?.name : "") || "Explosives Style";
    const esParts = [
      hasExpReact ? "Reaction on your turn (upgraded from bonus action)" : (expBonusUpg ? "Bonus action (or reaction on your turn if already a bonus action)" : (isGrenade && grenadeBonusUpg ? "Throw grenades as a bonus action" : "")),
      (hasExpMax1 && expDealsDamage) ? "1 on the d20 save = max damage" : ""
    ].filter(Boolean).join(" · ");
    if (esParts) {
      const esNote = appendText(body, "p", esSource + ": " + esParts + ".");
      esNote.className = "muted";
    }
  } else if (isExplosiveAmmo && hasExpMax1) {
    const esAmmoNote = appendText(body, "p", "Explosives Style: 1 on the d20 save = max damage" + (spec?.specializedAmmo?.projectileType === "rocket" ? " (Wretched Hives rocket extension)." : "."));
    esAmmoNote.className = "muted";
  }
  if ((isExplosive || isExplosiveAmmo) && hasExpMastery) {
    const baseExpDc = spec?.explosive?.saveDC || spec?.specializedAmmo?.saveDC || 14;
    const mParts = [
      "Save DC " + Math.max(baseExpDc, itemDcInt) + " (if higher than item DC)",
      "Advantage on saves vs own explosives",
      (isExplosiveAmmo || expDealsDamage) ? ("−" + prof + " DC for +" + prof + " damage") : ""
    ].filter(Boolean).join(" · ");
    const mNote = appendText(body, "p", "Explosives Mastery: " + mParts + ".");
    mNote.className = "muted";
  }
  if (spec?.explosive?.explosiveKind === "grenade") {
    const seenGrenadeLaunchers = new Set();
    for (const wr of (cEff?.weaponRules || [])) {
      if (wr.kind !== "grenadeRange" || !wr.params) continue;
      const src = wr.sourceName || wr.source?.name || "Launcher";
      const key = normalizeName(src);
      if (seenGrenadeLaunchers.has(key)) continue;
      seenGrenadeLaunchers.add(key);
      const gp = wr.params;
      const rangeTxt = gp.short && gp.long ? (gp.short + "/" + gp.long + " ft") : "";
      const extras = [
        gp.minRange ? ("minimum range " + gp.minRange + " ft") : "",
        gp.longRangeSaveAdv ? "targets have advantage on saves at long range" : ""
      ].filter(Boolean);
      const gNote = appendText(body, "p", src + " (grenade range): " + rangeTxt + (extras.length ? " (" + extras.join("; ") + ")" : "") + ".");
      gNote.className = "muted";
    }
  }
  if (isCanister && cEff?.critMods?.some(cm => String(cm.scope || "").toLowerCase() === "canister" && Array.isArray(cm.maxDamageOnSaveRoll))) {
    const asNote = appendText(body, "p", "Area Style: 1 on the d20 save = max damage · Bonus action to force a repeat save on success.");
    asNote.className = "muted";
  }
  if (isCanister && cEff?.attackDamageMods?.some(am => String(am.scope || "").toLowerCase() === "canister" && am.tradeoff)) {
    const baseDc = spec?.areaAmmo?.saveDC || 14;
    const amNote = appendText(body, "p", "Area Mastery: Save DC " + Math.max(baseDc, itemDcInt) + " (if higher) · Cover −1 step (ignore 1/4) · −" + prof + " DC for +" + prof + " damage.");
    amNote.className = "muted";
  }
  if (isGunningAmmo && cEff?.critMods?.some(cm => String(cm.scope || "").toLowerCase() === "burstrapid" && Array.isArray(cm.maxDamageOnSaveRoll))) {
    const gsNote = appendText(body, "p", "Gunning Style: 1 on the d20 save = max damage (Wretched Hives specialized ammunition extension).");
    gsNote.className = "muted";
  }
  if (isGunningAmmo && cEff?.attackDamageMods?.some(am => String(am.scope || "").toLowerCase() === "burstrapid" && am.tradeoff)) {
    const gmNote = appendText(body, "p", "Gunning Mastery: Extends to specialized power cells and slug cartridges (Wretched Hives).");
    gmNote.className = "muted";
  }
  const poisonBonusUpg = (rEff?.actionUpgrades || []).find(u => normalizeName(u.targetAction) === "apply poison" && u.newZone === "bonus");
  const poisonReactUpg = (rEff?.actionUpgrades || []).find(u => normalizeName(u.targetAction) === "apply poison" && u.newZone === "reaction");
  const hasPoisonReact = Boolean(poisonReactUpg && hasBonusAction(profile, session, "apply poison", poisonReactUpg.source?.name || ""));
  const hasPoisonBonus = Boolean(poisonBonusUpg);
  const hasPoisonMax1 = Boolean(cEff?.critMods?.some(cm => String(cm.scope || "").toLowerCase() === "poison" && Array.isArray(cm.maxDamageOnSaveRoll)));
  if (isPoison && (hasPoisonBonus || hasPoisonReact || hasPoisonMax1)) {
    const psSource = poisonReactUpg?.source?.name || poisonBonusUpg?.source?.name || "Poisoner Style";
    const psParts = [
      hasPoisonReact ? "Reaction on your turn to apply (upgraded from bonus action)" : (hasPoisonBonus ? "Bonus action to apply (or reaction on your turn if already a bonus action)" : ""),
      hasPoisonMax1 ? "1 on the d20 save = max damage" : ""
    ].filter(Boolean).join(" · ");
    const psNote = appendText(body, "p", psSource + ": " + psParts + ".");
    psNote.className = "muted";
  }
  if (isPoison && cEff?.attackDamageMods?.some(am => String(am.scope || "").toLowerCase() === "poison" && am.tradeoff)) {
    const mNote = appendText(body, "p", "Poisoner Mastery: Save DC " + Math.max(14, itemDcInt) + " (if higher) · +1 extra hit/ammo · Poisoned targets have disadvantage on saves · −" + prof + " DC for +" + (2 * prof) + " damage.");
    mNote.className = "muted";
  }

  // Area ammunition combat readout + launcher proficiency check
  if (spec.areaAmmo) {
    const aa = spec.areaAmmo;
    const baseAaDc = aa.saveDC || 14;
    const effAaDc = hasAreaMastery ? Math.max(baseAaDc, itemDcInt) : baseAaDc;
    const aaDcSource = (hasAreaMastery && itemDcInt > baseAaDc) ? "Area Mastery" : "";
    liveSaveDc = effAaDc;
    liveSaveDcSource = aaDcSource;
    const aaReadout = [
      aa.saveAbility ? ("DC " + effAaDc + " " + aa.saveAbility + " save" + (aaDcSource ? (" (" + aaDcSource + ")") : "")) : "",
      aa.damage ? (aa.damage + (aa.halfOnSuccess ? " (half on success)" : "")) : "",
      aa.onFailNote || "",
      aa.specialNote || "",
      aa.zeroHpEffect ? ("0 HP: " + aa.zeroHpEffect) : ""
    ].filter(Boolean).join(" · ");
    if (aaReadout) {
      const aaMeta = appendText(body, "p", aaReadout);
      aaMeta.className = "muted";
    }
    if (aa.proficiencyWeapon) {
      const launcherRule = itemRule(aa.proficiencyWeapon);
      if (launcherRule && !isWeaponProficient(profile, session, launcherRule)) {
        const profWarn = appendText(body, "p", "Not proficient with " + aa.proficiencyWeapon + ": disadvantage on damage rolls.");
        profWarn.className = "importWarning";
      }
    }
  }

  // Firing mode chips for multi-mode area ammunition (e.g., 1-use Line vs 3-use Cone / Long line)
  let selectedFireMode = Array.isArray(spec.fireModes) && spec.fireModes.length ? spec.fireModes[0] : null;
  if (Array.isArray(spec.fireModes) && spec.fireModes.length) {
    const fmSec = appendText(body, "div", "");
    appendText(fmSec, "strong", "Fire mode");
    const fmChips = appendText(fmSec, "div", "");
    fmChips.className = "directChips";
    const curAvail = usesInfo ? usesInfo.current : spec.maxUses;
    const disabledFireModeBtns = [];
    for (const fm of spec.fireModes) {
      const btn = appendText(fmChips, "button", fm.label);
      btn.type = "button";
      const tooExpensive = fm.cost > curAvail;
      btn.disabled = tooExpensive;
      if (tooExpensive) {
        disabledFireModeBtns.push(btn);
      }
      btn.setAttribute("aria-pressed", String(selectedFireMode === fm));
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        selectedFireMode = fm;
        for (const b of fmChips.querySelectorAll("button")) {
          b.setAttribute("aria-pressed", String(b === btn));
        }
      });
    }
    if (disabledFireModeBtns.length && typeof attachInlineDisabledHint === "function") {
      const fullMax = usesInfo?.max || spec.maxUses;
      attachInlineDisabledHint(disabledFireModeBtns, "consumableFireModeHint", {
        container: fmSec,
        initialText: "Requires a full " + fullMax + "/" + fullMax + " unit"
      });
    }
  }

  // Direct target selection chips (no clunky <select>)
  const targetOptions = [];
  const allowSelf = Boolean(spec.selfAllowed || traumakitEnh);
  const selfEncTarget = encounterTargets ? encounterTargets.find(t => t && t.isSelf) : null;
  if (allowSelf) {
    targetOptions.push({
      value: "self",
      combatantId: selfEncTarget?.id || options?.combatantId || "",
      label: profile.name + " (self)"
    });
  }
  if (encounterTargets && !spec.weaponTarget && !spec.explosive && !spec.areaAmmo) {
    for (const et of encounterTargets) {
      if (!et || et.isSelf) continue;
      targetOptions.push({
        value: "combatant:" + et.id,
        combatantId: et.id,
        isDroid: Boolean(et.isDroid),
        label: et.name + (Number.isFinite(Number(et.hp)) && Number.isFinite(Number(et.maxHp)) ? (" (" + et.hp + "/" + et.maxHp + " HP)") : "")
      });
    }
  }
  if (spec.weaponTarget) {
    for (const eq of session.equipped) {
      if (eq.stored) continue;
      const wRule = activeWeaponRule(eq).rule;
      if (spec.enhancement) {
        if (isWeaponCompatibleWithEnhancement(wRule, eq, spec.enhancement)) {
          targetOptions.push({ value: "weapon:" + eq.id, itemId: eq.id, label: eq.name });
        }
      } else if (spec.specializedAmmo) {
        if (isWeaponCompatibleWithSpecializedAmmo(wRule, spec.specializedAmmo)) {
          targetOptions.push({ value: "weapon:" + eq.id, itemId: eq.id, label: eq.name });
        }
      } else if (spec.standardAmmo) {
        if (isWeaponCompatibleWithStandardAmmo(wRule, spec.standardAmmo, rule)) {
          targetOptions.push({ value: "weapon:" + eq.id, itemId: eq.id, label: eq.name });
        }
      } else if (spec.poisonEligible) {
        if (isWeaponCompatibleWithPoison(wRule, spec.poison, eq)) {
          targetOptions.push({ value: "weapon:" + eq.id, itemId: eq.id, label: eq.name });
        }
      } else if (wRule?.category === "Weapon") {
        targetOptions.push({ value: "weapon:" + eq.id, itemId: eq.id, label: eq.name });
      }
    }
  }
  const otherTargetLabel = spec.verb === "Throw"
    ? "Target / area"
    : spec.verb === "Set"
      ? "Surface / area"
      : spec.verb === "Install"
        ? "Object / surface / creature"
        : spec.enhancement
      ? ((spec.targetClassifications || []).includes("Lightweapon") ? "Other lightweapon" : "Other vibroweapon / handwraps")
      : spec.specializedAmmo
        ? (spec.specializedAmmo.projectileType ? "Other compatible weapon / launcher" : "Other compatible blaster")
        : spec.standardAmmo
          ? (spec.standardAmmo.launcher ? ("Other compatible " + spec.standardAmmo.launcher.toLowerCase()) : ((spec.standardAmmo.ammoFamily === "powerCell" || spec.standardAmmo.ammoFamily === "slugCartridge") ? "Other compatible blaster" : "Other compatible weapon"))
          : spec.areaAmmo
          ? "Area / targets"
          : spec.poisonEligible
            ? "Other vibroweapon / slug / dart / arrow"
            : spec.weaponTarget
              ? "Other weapon / ammo"
              : "Another creature";
  targetOptions.push({
    value: "other",
    label: otherTargetLabel
  });

  // Default to "other" if self is incompatible by creature type (e.g., Droid using Medpac or humanoid using Repair kit)
  const selfMismatch = (spec.creatureRestriction === "living" && droidSelf) ||
    (spec.creatureRestriction === "droid" && !droidSelf);
  let targetVal = (spec.selfAllowed && !selfMismatch) ? "self" : (targetOptions.find(o => o.value !== "self")?.value || targetOptions[0].value);

  const targetSec = appendText(body, "div", "");
  appendText(targetSec, "strong", "Target");
  const targetChips = appendText(targetSec, "div", "");
  targetChips.className = "directChips";

  const warningBox = appendText(body, "p", "");
  warningBox.className = "importWarning";
  warningBox.hidden = true;

  // Grenade / explosive detonation mode selection (Impact vs Timer at Initiative Count 20)
  const hasDetonationModes = Boolean(
    Array.isArray(spec.detonationModes) &&
    spec.detonationModes.includes("impact") &&
    spec.detonationModes.includes("timer")
  );
  let detonationMode = hasDetonationModes ? "impact" : "";
  let detonationHint = null;
  if (hasDetonationModes) {
    const detSec = appendText(body, "div", "");
    detSec.setAttribute("data-consumable-detonation-modes", "true");
    appendText(detSec, "strong", "Detonation Mode");
    const detChips = appendText(detSec, "div", "");
    detChips.className = "directChips";
    const trigInit = Number.isFinite(Number(spec.initiativeTrigger?.count))
      ? Math.trunc(Number(spec.initiativeTrigger.count))
      : 20;
    const specialNote = String(spec.explosive?.specialNote || spec.timerDeployableSpec?.specialNote || "").trim();
    const syncDetonationHint = () => {
      if (!detonationHint) return;
      if (detonationMode === "timer") {
        detonationHint.textContent = "Primes and enters Initiative Count " + trigInit + " (loses ties) as a live battlefield object until it detonates or is defused." + (specialNote ? (" " + specialNote + ".") : "");
        confirm.textContent = "Prime " + item.name + " (Timer · Init " + trigInit + ")";
      } else {
        detonationHint.textContent = "Detonates immediately on impact — resolve the area saving throw and damage now.";
        confirm.textContent = spec.verb + " " + item.name;
      }
      if (typeof syncSaveBreadcrumbs === "function") syncSaveBreadcrumbs();
    };
    for (const [val, label] of [["impact", "Impact"], ["timer", "Timer (Init " + trigInit + ")"]]) {
      const btn = appendText(detChips, "button", label);
      btn.type = "button";
      btn.setAttribute("data-detonation-mode", val);
      btn.setAttribute("aria-pressed", String(detonationMode === val));
      btn.addEventListener("click", () => {
        detonationMode = val;
        for (const b of detChips.querySelectorAll("button")) {
          b.setAttribute("aria-pressed", String(b === btn));
        }
        syncDetonationHint();
      });
    }
    detonationHint = appendText(detSec, "p", "");
    detonationHint.className = "muted";
    syncDetonationHint();
  }

  // Antitoxkit mode selection (Cure vs Advantage)
  let antitoxMode = "cure";
  let antitoxSec = null;
  if (spec.antitoxModes) {
    antitoxSec = appendText(body, "div", "");
    appendText(antitoxSec, "strong", "Effect");
    const modeChips = appendText(antitoxSec, "div", "");
    modeChips.className = "directChips";
    for (const [val, label] of [["cure", "Cure one poison"], ["advantage", "Advantage on poison saves (1 hour)"]]) {
      const btn = appendText(modeChips, "button", label);
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(antitoxMode === val));
      btn.addEventListener("click", () => {
        antitoxMode = val;
        for (const b of modeChips.querySelectorAll("button")) {
          b.setAttribute("aria-pressed", String(b === btn));
        }
      });
    }
  }

  // Traumakit Healer mode selection (Stabilize vs Tend wounds)
  let traumakitMode = traumakitEnh ? "stabilize" : "";
  if (traumakitEnh) {
    const tkSec = appendText(body, "div", "");
    appendText(tkSec, "strong", "Effect");
    const tkChips = appendText(tkSec, "div", "");
    tkChips.className = "directChips";
    const tp = traumakitEnh.params || {};
    const flatMod = (tp.tendFlat || 4) + (profile.level || 1);
    for (const [val, label] of [
      ["stabilize", "Stabilize dying creature (0 HP → " + (tp.stabilizeRestoresHp || 1) + " HP)"],
      ["tend", "Tend wounds (1d6 + 4 + max Hit Dice HP)"]
    ]) {
      const btn = appendText(tkChips, "button", label);
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(traumakitMode === val));
      btn.addEventListener("click", () => {
        traumakitMode = val;
        for (const b of tkChips.querySelectorAll("button")) {
          b.setAttribute("aria-pressed", String(b === btn));
        }
        syncUI();
        if (traumakitMode === "tend" && targetVal === "self" && tendDieField) tendDieField.input.focus();
      });
    }
  }

  let syncUI = null;
  let syncingDieChange = false;
  const handleDieFieldChange = () => {
    if (syncingDieChange || !syncUI) return;
    syncingDieChange = true;
    try { syncUI({ skipPreview: true }); } finally { syncingDieChange = false; }
  };

  // Raw Hit Die roll input (blank by default, automatic CON mod + min 1 HP + live preview)
  let dieFieldWrap = null;
  let dieField = null;
  let allyHint = null;
  if (spec.hitDieHealing) {
    dieFieldWrap = appendText(body, "div", "");
    dieFieldWrap.className = "modalFormFields";
    const cMaxHP = hitPointMaximum(profile, session);
    dieField = createDieRollField(dieFieldWrap, {
      diceCount: hitDiceCount,
      dieSides: hitDieSides,
      modifier: conMod,
      modifierLabel: "Constitution",
      minFloor: 1,
      unit: "HP",
      label: "Hit Die roll (" + hitDiceCount + "d" + hitDieSides + ")",
      impactPreview: (raw, total) => targetVal === "self" ? (total ? ("HP " + session.hp + " → " + Math.min(cMaxHP, session.hp + total) + " / " + cMaxHP) : ("Current HP " + session.hp + "/" + cMaxHP)) : "Applied to selected target",
      onChange: handleDieFieldChange
    });
    allyHint = appendText(body, "p", "The target rolls " + (hitDiceCount === 1 ? "1 of their Hit Dice" : hitDiceCount + " of their Hit Dice") +
      " + their Constitution modifier (minimum 1 HP).");
    allyHint.className = "muted";
    allyHint.hidden = true;
  }

  // Healer feat Traumakit Tend Wounds roll input (1d6 + 4 + total Hit Dice)
  let tendFieldWrap = null;
  let tendDieField = null;
  let tendAllyHint = null;
  if (traumakitEnh) {
    const tp = traumakitEnh.params || {};
    const selfTendMod = (tp.tendFlat || 4) + (profile.level || 1);
    tendFieldWrap = appendText(body, "div", "");
    tendFieldWrap.className = "modalFormFields";
    const cMaxHP = hitPointMaximum(profile, session);
    tendDieField = createDieRollField(tendFieldWrap, {
      diceCount: 1,
      dieSides: 6,
      modifier: selfTendMod,
      modifierLabel: "4 + " + (profile.level || 1) + " max Hit Dice",
      minFloor: 1,
      unit: "HP",
      label: "Tend wounds roll (1d6)",
      impactPreview: (raw, total) => targetVal === "self" ? (total ? ("HP " + session.hp + " → " + Math.min(cMaxHP, session.hp + total) + " / " + cMaxHP) : ("Current HP " + session.hp + "/" + cMaxHP)) : "Applied to selected target",
      onChange: handleDieFieldChange
    });
    tendAllyHint = appendText(body, "p", "The target regains 1d6 + 4 + their maximum number of Hit Dice HP (once per Short or Long Rest per target).");
    tendAllyHint.className = "muted";
    tendAllyHint.hidden = true;
  }

  const recipientInput = field("input", "Recipient or note (optional)");
  recipientInput.maxLength = 120;
  recipientInput.placeholder = (spec.verb === "Throw" || spec.verb === "Set" || spec.verb === "Install") ? "Area or target note" : "Optional note";

  const trackDefault = isEquipmentConsumptionTracked(session);
  let deductFromInventory = trackDefault;
  const consumeRow = appendText(body, "div", "");
  consumeRow.className = "row wrap";
  const consumeInput = appendText(consumeRow, "button", "");
  consumeInput.type = "button";
  consumeInput.id = "consumableDeductToggle";
  consumeInput.className = "swPropChip";
  const syncDeductChip = () => {
    consumeInput.setAttribute("aria-pressed", String(deductFromInventory));
    consumeInput.textContent = deductFromInventory ? "Deduct from inventory: On" : "Deduct from inventory: Off";
  };
  syncDeductChip();
  consumeInput.addEventListener("click", () => {
    deductFromInventory = !deductFromInventory;
    syncDeductChip();
  });

  syncUI = (opts) => {
    const skipPreview = Boolean(opts && opts.skipPreview);
    const prevSyncing = syncingDieChange;
    syncingDieChange = true;
    try {
      const isSelf = targetVal === "self";
      const isEncCombatant = targetVal.startsWith("combatant:");
      const selectedTargetOpt = targetOptions.find(o => o.value === targetVal) || null;
      const targetIsDroid = isSelf ? droidSelf : Boolean(selectedTargetOpt?.isDroid);
      const applyDirectHealing = isSelf || isEncCombatant;
      if (spec.creatureRestriction === "living" && targetIsDroid && applyDirectHealing) {
        warningBox.textContent = "SW5e rule: " + item.name + " only works on beasts or humanoids (not droids or constructs). Switch target to Another creature or use a Repair kit.";
        warningBox.hidden = false;
      } else if (spec.creatureRestriction === "droid" && !targetIsDroid && applyDirectHealing) {
        warningBox.textContent = "SW5e rule: " + item.name + " only works on droids or constructs. Switch target to Another creature or use a Medpac.";
        warningBox.hidden = false;
      } else {
        warningBox.hidden = true;
      }

      if (dieFieldWrap && dieField) {
        if (!skipPreview && typeof dieField.syncPreview === "function") dieField.syncPreview();
        dieFieldWrap.hidden = !applyDirectHealing;
        dieField.input.required = applyDirectHealing;
        if (allyHint) allyHint.hidden = applyDirectHealing;
        if (applyDirectHealing) {
          const total = dieField.getTotal();
          confirm.disabled = !Number.isFinite(total);
          confirm.textContent = Number.isFinite(total)
            ? spec.verb + " " + item.name + " (+" + total + " HP)"
            : spec.verb + " " + item.name;
        } else {
          confirm.disabled = false;
          confirm.textContent = spec.verb + " " + item.name;
        }
      }

      if (tendFieldWrap && tendDieField) {
        if (!skipPreview && typeof tendDieField.syncPreview === "function") tendDieField.syncPreview();
        const showSelfTend = traumakitMode === "tend" && applyDirectHealing;
        const showAllyTend = traumakitMode === "tend" && !applyDirectHealing;
        tendFieldWrap.hidden = !showSelfTend;
        tendDieField.input.required = showSelfTend;
        if (tendAllyHint) tendAllyHint.hidden = !showAllyTend;
        if (showSelfTend) {
          const total = tendDieField.getTotal();
          confirm.disabled = !Number.isFinite(total);
          confirm.textContent = Number.isFinite(total)
            ? spec.verb + " " + item.name + " (+" + total + " HP)"
            : spec.verb + " " + item.name;
        } else {
          confirm.disabled = false;
          confirm.textContent = spec.verb + " " + item.name;
        }
      }
      if (!dieFieldWrap && !tendFieldWrap) {
        confirm.disabled = false;
      }
      syncConsumableTurnGateUI();
    } finally {
      syncingDieChange = prevSyncing;
    }
  };

  for (const opt of targetOptions) {
    const btn = appendText(targetChips, "button", opt.label);
    btn.type = "button";
    btn.setAttribute("aria-pressed", String(targetVal === opt.value));
    btn.addEventListener("click", () => {
      targetVal = opt.value;
      for (const b of targetChips.querySelectorAll("button")) {
        b.setAttribute("aria-pressed", String(b === btn));
      }
      syncUI();
      if (targetVal === "self" && dieField) dieField.input.focus();
      if (targetVal === "self" && traumakitMode === "tend" && tendDieField) tendDieField.input.focus();
    });
  }

  // Verbatim rules excerpt
  const rawDesc = String(rule?.description || "").replace(/\r/g, "").trim();
  const displayRules = rawDesc || spec.note;
  if (displayRules) {
    renderRules(body, displayRules);
  }

  syncUI();

  const hasExplosiveImmediateSave = Boolean(
    spec.explosive &&
    spec.explosive.saveAbility &&
    Number.isFinite(Number(spec.explosive.saveDC)) &&
    !spec.deployableSpec
  );
  const hasAreaAmmoImmediateSave = Boolean(
    spec.areaAmmo &&
    spec.areaAmmo.saveAbility &&
    Number.isFinite(Number(spec.areaAmmo.saveDC))
  );
  const isImmediateSaveFlow = () => Boolean(
    (hasExplosiveImmediateSave && detonationMode !== "timer") ||
    hasAreaAmmoImmediateSave
  );
  const saveData = (hasExplosiveImmediateSave || hasAreaAmmoImmediateSave)
    ? _buildConsumableSaveData(spec)
    : null;
  const effSaveDc = Number.isFinite(Number(liveSaveDc)) ? Number(liveSaveDc) : null;
  let committedSave = null;
  let activeSaveOutcome = "";

  const performConsumableUndo = () => {
    if (hostAdapter && typeof hostAdapter.undo === "function") {
      hostAdapter.undo();
      if (typeof hostAdapter.onAfterUndo === "function") hostAdapter.onAfterUndo();
    } else if (typeof undo === "function") {
      undo();
    }
  };

  const navigateSaveStep = targetStep => {
    if (targetStep === "outcome") {
      if (!committedSave) return;
      activeSaveOutcome = "";
      renderSaveOutcomeStep();
      return;
    }
    if (targetStep === "configure") {
      if (!committedSave) return;
      performConsumableUndo();
      committedSave = null;
      activeSaveOutcome = "";
      delete dialog.dataset.saveStep;
      step23Slot.replaceChildren();
      step23Slot.hidden = true;
      body.hidden = false;
      actions.hidden = false;
      confirm.disabled = false;
      mountConsumableBreadcrumbs("configure");
      syncUI();
    }
  };

  const mountConsumableBreadcrumbs = stage => {
    if (stage === "configure" && !isImmediateSaveFlow()) {
      breadcrumbsSlot.replaceChildren();
      breadcrumbsSlot.hidden = true;
      return;
    }
    const isOutcome = stage === "outcome";
    const isResult = stage === "result";
    const steps = [
      {
        id: "configure",
        label: "Configure",
        status: (isOutcome || isResult) ? "completed" : "active",
        clickable: isOutcome || isResult
      },
      {
        id: "outcome",
        label: "Save Outcome",
        status: isOutcome ? "active" : (isResult ? "completed" : "upcoming"),
        clickable: isResult,
        ...(isResult && activeSaveOutcome ? { summary: activeSaveOutcome === "success" ? "Saved" : "Failed Save" } : {})
      },
      {
        id: "result",
        label: "Resolve Result",
        status: isResult ? "active" : "upcoming"
      }
    ];
    const bcOpts = {
      id: "consumableStepBreadcrumbs",
      ariaLabel: "Consumable save resolution steps"
    };
    if (isOutcome || isResult) {
      bcOpts.onBack = () => navigateSaveStep(isResult ? "outcome" : "configure");
      bcOpts.onSelect = stepId => navigateSaveStep(stepId);
    }
    breadcrumbsSlot.replaceChildren(createStepBreadcrumbs(steps, bcOpts));
    breadcrumbsSlot.hidden = false;
  };

  syncSaveBreadcrumbs = () => {
    if (!committedSave) mountConsumableBreadcrumbs("configure");
  };
  mountConsumableBreadcrumbs("configure");

  const appendConsumableSaveFooter = parent => {
    const actRow = appendText(parent, "div", "");
    actRow.className = "castResolvedActions";
    const undoBtn = appendText(actRow, "button", "Undo");
    undoBtn.type = "button";
    undoBtn.addEventListener("click", () => navigateSaveStep("configure"));
    const doneBtn = appendText(actRow, "button", "Done");
    doneBtn.type = "button";
    doneBtn.className = "primaryBtn";
    doneBtn.addEventListener("click", () => dialog.close());
  };

  const renderSaveOutcomeStep = () => {
    if (!saveData || !committedSave) return;
    dialog.dataset.saveStep = "outcome";
    body.hidden = true;
    actions.hidden = true;
    step23Slot.hidden = false;
    step23Slot.replaceChildren();
    mountConsumableBreadcrumbs("outcome");

    const outSec = appendText(step23Slot, "section", "");
    outSec.id = "consumableSaveOutcomeSection";
    outSec.className = "weaponOutcomeSection";
    outSec.dataset.saveOutcomePicker = "true";
    outSec.setAttribute("aria-label", "Saving throw outcome");
    appendText(
      outSec,
      "div",
      saveData.saveAbility + " saving throw" + (effSaveDc !== null ? (" · DC " + effSaveDc) : "")
    ).className = "weaponRiderSubhead";
    const grp = appendText(outSec, "div", "");
    grp.className = "weaponOutcomeGroup";
    grp.setAttribute("role", "group");
    grp.setAttribute("aria-label", "Choose save outcome");
    const failBtn = appendText(grp, "button", "Failed Save");
    failBtn.type = "button";
    failBtn.className = "weaponOutcomeBtn";
    failBtn.dataset.saveOutcome = "fail";
    failBtn.addEventListener("click", () => {
      activeSaveOutcome = "fail";
      renderSaveResultStep();
    });
    const saveBtn = appendText(grp, "button", "Saved");
    saveBtn.type = "button";
    saveBtn.className = "weaponOutcomeBtn";
    saveBtn.dataset.saveOutcome = "success";
    saveBtn.addEventListener("click", () => {
      activeSaveOutcome = "success";
      renderSaveResultStep();
    });

    appendConsumableSaveFooter(step23Slot);
  };

  const renderSaveResultStep = () => {
    if (!saveData || !committedSave) return;
    dialog.dataset.saveStep = "result";
    body.hidden = true;
    actions.hidden = true;
    step23Slot.hidden = false;
    step23Slot.replaceChildren();
    mountConsumableBreadcrumbs("result");

    const liveActor = (typeof hostAdapter?.getActor === "function" ? hostAdapter.getActor() : null)
      || _resolveConsumableActor(options)
      || actor;
    const resModel = buildSaveResolutionResultModel(liveActor.profile, liveActor.session, {
      perspective: "source",
      outcome: activeSaveOutcome,
      ability: saveData.saveAbility,
      dc: effSaveDc,
      damageComponents: saveData.damageComponents,
      saveEffect: saveData.saveEffect,
      halfOnSuccess: saveData.halfOnSuccess,
      riders: saveData.riders,
      targetName: item.name,
      featureName: item.name,
      stateChanges: committedSave.stateChanges
    });

    const refStrip = appendText(step23Slot, "div", "");
    refStrip.id = "consumableSaveResultSummary";
    refStrip.className = "weaponResultSummary";
    refStrip.setAttribute("aria-live", "polite");
    const addCell = (key, label, value, valCls = "weaponResultValue") => {
      const c = appendText(refStrip, "div", "");
      c.className = "weaponResultCell";
      c.dataset.resultCell = key;
      appendText(c, "span", label).className = "weaponResultLabel";
      appendText(c, "strong", value).className = valCls;
    };
    addCell(
      "outcome",
      "Outcome",
      resModel.outcomeLabel,
      "weaponResultValue" + (resModel.outcome === "success" ? " is-miss" : "")
    );
    const dcParts = [];
    if (resModel.saveMath.effectiveDc !== null) dcParts.push("DC " + resModel.saveMath.effectiveDc);
    if (resModel.ability) dcParts.push(resModel.ability);
    if (liveSaveDcSource) dcParts.push("(" + liveSaveDcSource + ")");
    if (dcParts.length) addCell("saveMath", "Save DC & Math", dcParts.join(" · "));
    if (resModel.damage.hasDamage) {
      const dmgParts = [];
      if (resModel.damage.effectiveNotation) dmgParts.push(resModel.damage.effectiveNotation);
      if (resModel.damage.multiplierLabel) dmgParts.push(resModel.damage.multiplierLabel);
      const hasMaxOn1 = Boolean((spec.explosive && hasExpMax1) || (spec.areaAmmo && hasAreaMax1));
      if (hasMaxOn1 && resModel.damage.multiplier > 0) dmgParts.push("1 on the d20 = max damage");
      addCell(
        "damage",
        "Damage",
        dmgParts.join(" · "),
        "weaponResultValue" + (resModel.damage.multiplier === 0 ? " is-miss" : "")
      );
    }

    const effectsSec = appendText(step23Slot, "section", "");
    effectsSec.id = "consumableSaveEffects";
    effectsSec.className = "weaponRiderSection";
    effectsSec.setAttribute("aria-label", "Save resolution effects");
    let renderedAny = false;
    const riderLines = [
      ...resModel.riders.conditions.map(c => "Condition: " + c),
      ...resModel.riders.speedPenalties.map(sp => "Speed penalty: " + (typeof sp === "string" ? sp : (sp.label || sp.summary || String(sp)))),
      ...resModel.riders.secondaryTargets.map(st => "Secondary target: " + (typeof st === "string" ? st : (st.label || st.summary || String(st)))),
      ...resModel.riders.notes
    ];
    if (riderLines.length) {
      renderedAny = true;
      const remWrap = appendText(effectsSec, "div", "");
      remWrap.className = "weaponRiderGroup";
      appendText(remWrap, "div", "Save Effects").className = "weaponRiderSubhead";
      for (const line of riderLines) appendText(remWrap, "p", line).className = "weaponRiderSummary";
    }
    const extraGrants = (resModel.grants?.all || []).filter(g => g && (g.name || g.featureName || g.title));
    if (extraGrants.length) {
      renderedAny = true;
      const grp = appendText(effectsSec, "div", "");
      grp.className = "weaponRiderGroup";
      grp.dataset.riderGroup = "applicableGrants";
      appendText(grp, "div", "Applicable Grants").className = "weaponRiderSubhead";
      const listEl = appendText(grp, "div", "");
      listEl.className = "weaponRiderList";
      for (const g of extraGrants) {
        const rowEl = appendText(listEl, "div", "");
        rowEl.className = "weaponRiderRow";
        const main = appendText(rowEl, "div", "");
        main.className = "weaponRiderMain";
        const gHead = appendText(main, "div", "");
        gHead.className = "weaponRiderHead";
        const gTitle = g.name || g.featureName || g.title || "Grant";
        const tBtn = appendText(gHead, "button", gTitle);
        tBtn.type = "button";
        tBtn.className = "ruleLink weaponRiderTitle";
        tBtn.addEventListener("click", ev => {
          const src = g.source || { kind: "feature", name: gTitle };
          if (openRuleElement(src, ev.currentTarget, { profile: liveActor.profile, session: liveActor.session })) return;
          showInfo(gTitle, [["Context", "Save outcome grant"]], g.note || g.summary || "");
        });
        const gSummary = g.summary || g.note || "";
        if (gSummary) appendText(main, "div", gSummary).className = "weaponRiderSummary";
      }
    }
    if (!renderedAny) {
      appendText(effectsSec, "p", "No additional save effects or downstream grants apply for this outcome.").className = "muted weaponResultHint";
    }

    if (resModel.stateChanges.length) {
      const chSec = appendText(step23Slot, "section", "");
      chSec.id = "consumableSaveStateChanges";
      chSec.className = "weaponRiderSection";
      chSec.setAttribute("aria-label", "Itemized state changes");
      const chWrap = appendText(chSec, "div", "");
      chWrap.className = "weaponRiderGroup";
      appendText(chWrap, "div", "State Changes").className = "weaponRiderSubhead";
      for (const sc of resModel.stateChanges) {
        appendText(chWrap, "p", sc.detail ? (sc.label + ": " + sc.detail) : sc.label).className = "weaponRiderSummary";
      }
    }

    appendConsumableSaveFooter(step23Slot);
  };

  form.addEventListener("submit", event => {
    event.preventDefault();
    const liveSubmitGate = syncConsumableTurnGateUI();
    if (liveSubmitGate?.blocked || confirm.disabled) return;
    const isSelf = targetVal === "self";
    const isEncCombatant = targetVal.startsWith("combatant:");
    const applyDirectHealing = isSelf || isEncCombatant;
    const activeDieField = (spec.traumakit && traumakitMode === "tend") ? tendDieField : dieField;
    const healing = (applyDirectHealing && activeDieField) ? activeDieField.getTotal() : 0;
    if (applyDirectHealing && (spec.hitDieHealing || (spec.traumakit && traumakitMode === "tend")) && !Number.isFinite(healing)) return;
    const selectedOpt = targetOptions.find(o => o.value === targetVal);
    const targetLabel = recipientInput.value.trim() || selectedOpt?.label || "Another creature";
    const useOpts = {
      target: isSelf ? "self" : "other",
      targetCombatantId: selectedOpt?.combatantId || "",
      targetLabel,
      targetItemId: selectedOpt?.itemId || "",
      useCost: selectedFireMode?.cost || 1,
      fireModeLabel: selectedFireMode?.label || "",
      healing: Number.isFinite(healing) ? healing : 0,
      mode: spec.antitoxModes ? antitoxMode : (spec.traumakit ? traumakitMode : ""),
      ...(detonationMode ? { detonationMode } : {}),
      note: recipientInput.value.trim(),
      consumeInventory: deductFromInventory,
      ...(options?.actor ? { actor: options.actor } : {}),
      ...(surfaceCtx ? { surfaceCtx } : {}),
      ...(hostAdapter ? { hostAdapter } : {}),
      ...(options?.fromUseAnObject ? { fromUseAnObject: true } : {}),
      ...(options?.turnSlot !== undefined ? { turnSlot: options.turnSlot } : {}),
      ...(options?.bypassState ? { bypassState: true } : {})
    };
    if (isImmediateSaveFlow() && saveData) {
      const preActor = (typeof hostAdapter?.getActor === "function" ? hostAdapter.getActor() : null)
        || _resolveConsumableActor(options)
        || actor;
      const preItem = (preActor.session?.equipped || []).find(entry => entry.id === itemId) || item;
      const preQty = Number(preItem.quantity) || 1;
      const preUsesInfo = consumableUsesRemaining(preItem, spec);
      const preUses = preUsesInfo ? preUsesInfo.current : (spec.maxUses || 1);
      const maxUses = preUsesInfo ? preUsesInfo.max : (spec.maxUses || 1);
      const useCost = useOpts.useCost;
      const shouldConsume = Boolean(useOpts.consumeInventory);
      const effTurnSlot = liveSubmitGate?.slot || _resolveConsumableTurnSlotForUse(preActor.profile, preActor.session, preItem, spec, useOpts);
      const willSpendTurnSlot = Boolean(effTurnSlot && !options?.bypassState && (liveSubmitGate?.active || preActor.session?.playerCombat?.active));

      const useRes = useConsumableItem(itemId, useOpts);
      if (useRes && useRes.blocked) {
        syncUI();
        return;
      }

      const stateChanges = [];
      if (!shouldConsume) {
        stateChanges.push({ label: "Inventory", detail: "Not deducted (tracking off)" });
      } else if (maxUses > 1) {
        const useWord = useCost === 1 ? "use" : "uses";
        if (preUses > useCost) {
          stateChanges.push({ label: "Inventory", detail: "−" + useCost + " " + useWord + " (" + (preUses - useCost) + "/" + maxUses + " remaining)" });
        } else if (preQty > 1) {
          stateChanges.push({ label: "Inventory", detail: "−" + useCost + " " + useWord + " (next unit opened, " + (preQty - 1) + " remaining)" });
        } else {
          stateChanges.push({ label: "Inventory", detail: "−" + useCost + " " + useWord + " (0 remaining)" });
        }
      } else {
        stateChanges.push({ label: "Inventory", detail: "−1 " + item.name + " (" + Math.max(0, preQty - 1) + " remaining)" });
      }
      if (willSpendTurnSlot) {
        const slotLbl = effTurnSlot === "bonus" ? "Bonus Action" : (effTurnSlot === "reaction" ? "Reaction" : "Action");
        stateChanges.push({ label: "Turn Economy", detail: "−1 " + slotLbl });
      }
      committedSave = { stateChanges };
      activeSaveOutcome = "";
      renderSaveOutcomeStep();
      return;
    }
    const needsDeployables = Boolean(spec.deployableSpec || (spec.timerDeployableSpec && detonationMode === "timer"));
    if (needsDeployables && typeof deployEquipmentObjectIfAny !== "function" && typeof ensureDeployablesLoaded === "function") {
      dialog.close();
      ensureDeployablesLoaded().then(() => useConsumableItem(itemId, useOpts), () => useConsumableItem(itemId, useOpts));
    } else {
      const useRes = useConsumableItem(itemId, useOpts);
      if (useRes && useRes.blocked) {
        syncUI();
        return;
      }
      dialog.close();
    }
  });

  dialog.showModal();
  if (targetVal === "self" && dieField) dieField.input.focus();
}

function openPoisonApplyDialog(poisonApplySpec, ag, linkedRes, trigger, options = {}) {
  const actor = (options && options.actor && options.actor.profile && options.actor.session)
    ? options.actor
    : (typeof app !== "undefined" ? app?.character : null);
  if (!poisonApplySpec || !actor || !actor.profile || !actor.session) return;
  const { profile, session } = actor;
  const hostAdapter = options?.hostAdapter || null;

  if (poisonApplySpec.mode === "carriedPoison") {
    const carriedPoisons = (session.equipped || []).filter(eq => {
      if (!eq || eq.stored) return false;
      const spec = consumableSpec(itemRule(eq.name, eq));
      return Boolean(spec?.poisonEligible);
    });
    if (carriedPoisons.length === 1) {
      openConsumableDialog(carriedPoisons[0].id, trigger, options);
      return;
    }
    const { dialog, form, body, confirm } = createModalFrame(ag?.name || "Apply Poison", trigger);
    if (!carriedPoisons.length) {
      const emptyMsg = appendText(body, "p", "No poison items are currently in your inventory. Add Poison from Inventory to coat a weapon.");
      emptyMsg.className = "muted";
      confirm.textContent = "Done";
      form.addEventListener("submit", e => { e.preventDefault(); dialog.close(); });
      dialog.showModal();
      return;
    }
    let pickedId = carriedPoisons[0].id;
    const sec = appendText(body, "div", "");
    appendText(sec, "strong", "Choose poison");
    const chips = appendText(sec, "div", "");
    chips.className = "directChips";
    for (const cp of carriedPoisons) {
      const btn = appendText(chips, "button", cp.name + " (×" + (cp.quantity || 1) + ")");
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(cp.id === pickedId));
      btn.addEventListener("click", () => {
        pickedId = cp.id;
        for (const b of chips.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b === btn));
      });
    }
    confirm.textContent = "Choose weapon";
    form.addEventListener("submit", e => {
      e.preventDefault();
      dialog.close();
      openConsumableDialog(pickedId, trigger, options);
    });
    dialog.showModal();
    return;
  }

  // Feature-sourced poison (e.g., Shadow Killer Venomous) — always spends class resource
  const scores = effectiveScores(profile, session);
  const prof = profile.proficiency || 2;
  const abName = poisonApplySpec.damageAbility || "Intelligence";
  const abMod = modifier(scores[abName] || 10);
  const saveDC = 8 + prof + abMod;
  const clsLvl = poisonApplySpec.className
    ? (classLevelOf(profile, poisonApplySpec.className) || profile.level || 1)
    : (profile.level || 1);
  let dmgDice = "1d4";
  if (poisonApplySpec.diceByLevel && typeof poisonApplySpec.diceByLevel === "object") {
    const thresholds = Object.keys(poisonApplySpec.diceByLevel).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
    for (const th of thresholds) {
      if (clsLvl >= th) dmgDice = poisonApplySpec.diceByLevel[String(th)];
    }
  }
  const modPart = abMod !== 0 ? (" " + (abMod > 0 ? "+ " + abMod : "− " + Math.abs(abMod))) : "";
  const damageTypeChoices = Array.isArray(poisonApplySpec.damageTypeChoices) && poisonApplySpec.damageTypeChoices.length
    ? poisonApplySpec.damageTypeChoices.map(t => String(t).trim().toLowerCase()).filter(Boolean)
    : [];
  let chosenDamageType = String(poisonApplySpec.damageType || damageTypeChoices[0] || "poison").toLowerCase();
  const buildDmgText = () => dmgDice + modPart + " " + chosenDamageType;
  const buildReadoutText = () => "DC " + saveDC + " " + (poisonApplySpec.saveAbility || "Constitution") + " save or " + buildDmgText() + " damage (half on success). Retains potency for " + (poisonApplySpec.duration || "1 minute") + ".";
  const poisonName = poisonApplySpec.name || ag?.name || "Poison";

  const { dialog, form, body, field, confirm } = createModalFrame("Apply " + poisonName, trigger);
  confirm.textContent = "Apply " + poisonName;

  const readout = appendText(body, "p", buildReadoutText());
  readout.className = "muted";
  if (linkedRes) {
    const resLine = appendText(body, "p", "Doses remaining: " + linkedRes.value + " / " + linkedRes.max + " (class resource — always tracked).");
    resLine.className = "muted";
  }

  if (damageTypeChoices.length > 1) {
    const dtSec = appendText(body, "div", "");
    appendText(dtSec, "strong", "Damage type");
    const dtChips = appendText(dtSec, "div", "");
    dtChips.className = "directChips";
    for (const dt of damageTypeChoices) {
      const label = dt.charAt(0).toUpperCase() + dt.slice(1);
      const btn = appendText(dtChips, "button", label);
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(chosenDamageType === dt));
      btn.addEventListener("click", () => {
        chosenDamageType = dt;
        for (const b of dtChips.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b === btn));
        readout.textContent = buildReadoutText();
      });
    }
  }

  const targetOptions = [];
  for (const eq of session.equipped || []) {
    if (!eq || eq.stored) continue;
    const wRule = activeWeaponRule(eq).rule;
    if (isWeaponCompatibleWithPoison(wRule, poisonApplySpec, eq)) {
      targetOptions.push({ value: "weapon:" + eq.id, itemId: eq.id, label: eq.name });
    }
  }
  targetOptions.push({ value: "other", itemId: "", label: "Other vibroweapon / slug / dart / arrow" });

  let targetVal = targetOptions[0].value;
  const targetSec = appendText(body, "div", "");
  appendText(targetSec, "strong", "Target weapon");
  const targetChips = appendText(targetSec, "div", "");
  targetChips.className = "directChips";
  for (const opt of targetOptions) {
    const btn = appendText(targetChips, "button", opt.label);
    btn.type = "button";
    btn.setAttribute("aria-pressed", String(targetVal === opt.value));
    btn.addEventListener("click", () => {
      targetVal = opt.value;
      for (const b of targetChips.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b === btn));
    });
  }

  const noteInput = field("input", "Note (optional)");
  noteInput.maxLength = 120;
  noteInput.placeholder = "Optional note";

  form.addEventListener("submit", e => {
    e.preventDefault();
    const dmgText = buildDmgText();
    const selectedOpt = targetOptions.find(o => o.value === targetVal);
    const targetItemId = selectedOpt?.itemId || "";
    const noteText = noteInput.value.trim();
    dialog.close();
    (hostAdapter && typeof hostAdapter.mutate === "function" ? (lbl, fn) => hostAdapter.mutate(lbl, fn, { turnSlot: options?.turnSlot || null }) : update)("Applied " + poisonName + (selectedOpt?.itemId ? (" to " + selectedOpt.label) : ""), next => {
      if (linkedRes?.id) {
        next.spent = next.spent || {};
        next.spent[linkedRes.id] = (next.spent[linkedRes.id] || 0) + 1;
      }
      if (targetItemId) {
        const targetWep = next.equipped.find(entry => entry.id === targetItemId);
        if (targetWep) {
          next.consumableEffects = (next.consumableEffects || []).filter(ce => !(ce.targetItemId === targetWep.id && normalizeName(ce.name) === normalizeName(poisonName)));
          const targetWepRule = activeWeaponRule(targetWep).rule;
          const comp = weaponPoisonCompartmentSpec(targetWepRule);
          const effDur = comp?.duration || poisonApplySpec.duration || "1 minute";
          const effDurSpec = comp?.durationSpec || poisonApplySpec.durationSpec || { anchor: "timed", value: 1, unit: "minute" };
          const shotsMax = Number(comp?.shots) || 0;
          next.consumableEffects.push({
            id: newID(),
            name: poisonName,
            duration: effDur,
            durationSpec: effDurSpec,
            source: ag?.source || { kind: "archetypeFeature", name: poisonName },
            targetItemId: targetWep.id,
            targetWeaponName: targetWep.name,
            poison: {
              saveDC,
              saveAbility: poisonApplySpec.saveAbility || "Constitution",
              damage: dmgText,
              halfOnSuccess: true,
              ...(shotsMax > 0 ? { shotsMax, shotsRemaining: shotsMax } : {})
            },
            note: noteText || (targetWep.name + ": DC " + saveDC + " " + (poisonApplySpec.saveAbility || "Constitution") + " save or " + dmgText + " (half on success)."),
            rules: ag?.summary || ""
          });
        }
      }
      next.lastRoll = poisonName + " (DC " + saveDC + " " + (poisonApplySpec.saveAbility || "Constitution") + " · " + dmgText + ")" + (selectedOpt?.label ? (" · " + selectedOpt.label) : "");
    });
  });

  dialog.showModal();
}

function renderOiUseAnObjectSection(body, ctx = {}) {
  const { liveProf, liveSess, liveTe, boundSurfaceCtx, gmExec, dialog, trigger } = ctx;
  const eqList = Array.isArray(liveSess?.equipped) ? liveSess.equipped : [];
  const useObjectRows = [];
  const seenUseObj = new Set();
  const liveEcon = (typeof gmExec?.getResolvedTurnEconomy === "function" ? gmExec.getResolvedTurnEconomy() : null)
    || (liveTe && typeof resolveActorTurnEconomy === "function" ? resolveActorTurnEconomy(liveProf, liveSess, liveTe) : null);
  for (const entry of eqList) {
    if (!entry || entry.stored) continue;
    const rule = itemRule(entry.name, entry);
    const spec = consumableSpec(rule);
    const hasUseRule = !spec && itemHasUseRule(rule, entry);
    if (!spec && !hasUseRule) continue;
    const dedupKey = entry.id != null ? ("id:" + entry.id) : ("name:" + normalizeName(entry.name));
    if (seenUseObj.has(dedupKey)) continue;
    seenUseObj.add(dedupKey);
    const qty = Math.max(1, Number(entry.quantity ?? entry.qty ?? 1));
    if (spec) {
      if (spec.specializedAmmo || spec.standardAmmo) continue;
      const zone = spec.combat === "bonus" ? "bonus" : (spec.combat === "reaction" ? "reaction" : (spec.combat === "action" ? "action" : "free"));
      const costLabel = zone === "bonus" ? "Bonus Action" : (zone === "reaction" ? "Reaction" : (zone === "action" ? "Action" : (spec.explosive?.armingNote || "Out of combat")));
      const usesInfo = typeof consumableUsesRemaining === "function" ? consumableUsesRemaining(entry, spec) : null;
      const summary = [
        usesInfo && usesInfo.max > 1 ? (usesInfo.current + "/" + usesInfo.max + " " + usesInfo.label) : "",
        spec.note || ""
      ].filter(Boolean).join(" · ");
      useObjectRows.push({
        kind: "consumable",
        entry,
        name: entry.name,
        qty,
        zone,
        costLabel,
        verb: spec.verb || "Use",
        summary
      });
    } else {
      const rules = [...(rule?.effects || []), ...(entry.effects || [])].filter(e => e && e.type === "itemUseRule");
      if (entry.itemUseRule && typeof entry.itemUseRule === "object") rules.push(entry.itemUseRule);
      const acts = rules.flatMap(r => r.activities || []).filter(Boolean);
      const a0 = acts[0] || null;
      const combatOrder = ["free", "bonus", "action", "reaction"];
      const zoneLabels = { free: "Free", bonus: "Bonus Action", action: "Action", reaction: "Reaction", minute: "1+ Minute", hour: "1+ Hour", downtime: "Downtime" };
      const actZones = [...new Set(acts.map(a => String(a.actionZone || "action").toLowerCase()))];
      const combatZones = actZones.filter(z => combatOrder.includes(z)).sort((a, b) => combatOrder.indexOf(a) - combatOrder.indexOf(b));
      const zone = combatZones[0] || actZones[0] || "action";
      const costLabel = combatZones.length > 1
        ? combatZones.slice(0, 2).map(z => zoneLabels[z] || z).join(" / ")
        : (zoneLabels[zone] || "Action");
      const summary = [
        acts.length === 1 ? (a0.summary || a0.label || "") : (acts.length > 1 ? (acts.length + " activities · " + acts.slice(0, 2).map(a => a.label).join(", ")) : "Use item")
      ].filter(Boolean).join(" · ");
      useObjectRows.push({
        kind: "itemUseRule",
        entry,
        name: entry.name,
        qty,
        zone,
        combatZones,
        costLabel,
        verb: "Use",
        summary
      });
    }
  }
  if (!useObjectRows.length) return false;
  body.appendChild(_agEl("h3", "oiSectionHeading", "Use an Object"));
  const uList = _agEl("div", "actionGroupOptionList");
  uList.dataset.oiSection = "useObject";
  for (const uRow of useObjectRows) {
    const card = _agEl("div", "actionGroupOptionCard oiRowCard");
    card.dataset.oiItem = uRow.name;
    card.dataset.oiUseObjectKind = uRow.kind;
    const main = _agEl("div", "actionGroupOptionMain");
    const head = _agEl("div", "actionGroupOptionHead");
    const titleBtn = _agBtn("ruleLink actionGroupOptionTitle", uRow.name + (uRow.qty > 1 ? ` (×${uRow.qty})` : ""));
    titleBtn.addEventListener("click", () => _openItemInfoLazy(uRow.name, uRow.entry));
    head.appendChild(titleBtn);
    const badges = _agEl("span", "actionGroupOptionBadges");
    const isNonCombatZone = uRow.zone === "free" || uRow.zone === "minute" || uRow.zone === "hour" || uRow.zone === "downtime";
    badges.appendChild(_agEl("span", `actionCostPill ${_oiCostToneClass(isNonCombatZone ? "free" : "actionOrBonus")}`, uRow.costLabel));
    head.appendChild(badges);
    main.appendChild(head);
    if (uRow.summary) main.appendChild(_agEl("div", "actionGroupOptionSummary", uRow.summary));
    card.appendChild(main);
    const right = _agEl("div", "actionGroupOptionRight oiRowActions");
    const btn = _agBtn("swActionUseBtn actionGroupOptionBtn is-primary-choice", uRow.verb);
    btn.dataset.oiOp = "useObject";
    btn.dataset.oiUseObjectKind = uRow.kind;
    btn.dataset.oiCost = uRow.zone;
    btn.setAttribute("aria-label", `${uRow.verb} ${uRow.name} (${uRow.costLabel})`);
    let disabledReason = "";
    if (liveEcon) {
      const cZones = Array.isArray(uRow.combatZones) ? uRow.combatZones : (["action", "bonus", "reaction", "free"].includes(uRow.zone) ? [uRow.zone] : []);
      const zoneAvail = z => z === "free" || (z === "action" && liveEcon.canAction !== false) || (z === "bonus" && liveEcon.canBonus !== false) || (z === "reaction" && liveEcon.canReaction !== false);
      if (liveEcon.lockedOut) disabledReason = liveEcon.lockReason || "Incapacitated";
      else if (cZones.length > 0 && !cZones.some(zoneAvail)) {
        disabledReason = cZones[0] === "bonus" ? "Bonus action spent" : (cZones[0] === "reaction" ? "Reaction spent" : "Action spent");
      }
    }
    if (disabledReason) {
      btn.disabled = true;
      btn.setAttribute("aria-label", `${uRow.verb} ${uRow.name} (${disabledReason})`);
      right.appendChild(_agEl("span", "actionGroupOptionCue", disabledReason));
    }
    btn.addEventListener("click", () => {
      if (btn.disabled) return;
      dialog.close();
      if (uRow.kind === "consumable") {
        if (typeof openConsumableDialog === "function") {
          openConsumableDialog(uRow.entry.id, trigger || null, {
            actor: { profile: liveProf, session: liveSess },
            surfaceCtx: boundSurfaceCtx || null,
            hostAdapter: boundSurfaceCtx?.hostAdapter || null,
            fromUseAnObject: true,
            turnSlot: uRow.zone === "free" ? null : uRow.zone
          });
        }
        return;
      }
      ensureItemUsageLoaded().then(() => {
        if (typeof openItemUsageModal === "function") {
          const hostAdp = boundSurfaceCtx?.hostAdapter || null;
          const combatantId = gmExec?.combatantId || hostAdp?.combatantId || null;
          const encTargets = typeof gmExec?.getEncounterTargets === "function"
            ? gmExec.getEncounterTargets()
            : (Array.isArray(hostAdp?.encounterTargets) ? hostAdp.encounterTargets : null);
          openItemUsageModal(uRow.entry.id || uRow.entry, {
            trigger: trigger || null,
            surfaceCtx: boundSurfaceCtx || null,
            actor: { profile: liveProf, session: liveSess },
            ...(typeof hostAdp?.getActor === "function" ? { getActor: hostAdp.getActor } : {}),
            ...(typeof hostAdp?.getTurnEconomy === "function"
              ? { getTurnEconomy: hostAdp.getTurnEconomy }
              : (gmExec && typeof gmExec.getTurnEconomy === "function" ? { getTurnEconomy: () => gmExec.getTurnEconomy() } : {})),
            ...(typeof hostAdp?.undo === "function" ? { hostUndo: hostAdp.undo } : {}),
            ...(combatantId ? { combatantId } : {}),
            ...(encTargets ? { encounterTargets: encTargets } : {}),
            fromUseAnObject: true
          });
        }
      });
    });
    right.appendChild(btn);
    card.appendChild(right);
    uList.appendChild(card);
  }
  body.appendChild(uList);
  return true;
}
