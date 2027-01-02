const SW5E_ALIGNMENT_OPTIONS = [
 ...(SW5E_CANONICAL_ALIGNMENTS),
 "Light", "Balanced", "Dark"
];

function openEditProfileModal(trigger = null, onSave = null) { if (isActorBuildLocked()) return; return _openBinderModal("openEditProfileModalImpl", trigger, onSave); }
function openEditProficienciesModal(kind, trigger = null) { if (isActorBuildLocked()) return; return _openBinderModal("openEditProficienciesModalImpl", kind, trigger); }
function openChangeSpeciesModal(trigger = null) { if (isActorBuildLocked()) return; return _openBinderModal("openChangeSpeciesModalImpl", trigger); }
function openChangeBackgroundModal(trigger = null) { if (isActorBuildLocked()) return; return _openBinderModal("openChangeBackgroundModalImpl", trigger); }
function openEditClassesModal(trigger = null) { if (isActorBuildLocked()) return; return _openBinderModal("openEditClassesModalImpl", trigger); }
function openEditSkillsModal(trigger = null) { if (isActorBuildLocked()) return; return _openBinderModal("openEditSkillsModalImpl", trigger); }
function openAbilityAllocationModal(trigger = null) { if (isActorBuildLocked()) return; return _openBinderModal("openAbilityAllocationModalImpl", trigger); }
function openStartingGearHpModal(trigger = null) { if (isActorBuildLocked()) return; return _openBinderModal("openStartingGearHpModalImpl", trigger); }
function openCreationChoicesModal(t=null){return isActorBuildLocked()?void 0:_openBinderModal("openCreationChoicesModalImpl",t);}

function _openBinderModal(implName, ...args) {
 if (isActorBuildLocked()) return;
 const fn = globalThis[implName];
 if (typeof fn === "function") return fn(...args);
 if (typeof ensurePlaySurfaceLoaded === "function") {
  return ensurePlaySurfaceLoaded().then(() => (typeof globalThis[implName] === "function" ? globalThis[implName](...args) : null));
 }
 return null;
}
function parseArchFeatureMeta(rawText, archName) {
 const first = (String(rawText || "").replaceAll("\r", "").trim().split("\n")[0] || "").replace(/[*_]/g, "").trim();
 const pref = _archHeaderPrefix(first, archName);
 const nums = pref ? [...first.slice(pref.length + 1).matchAll(/(\d+)(?:st|nd|rd|th)/gi)].map(m => Number(m[1])) : [];
 const unlockLevel = nums[0] || 0;
 return {unlockLevel, badge: nums.length > 1 ? "Levels " + nums.join(", ") : unlockLevel ? "Level " + unlockLevel : "", body: stripRedundantArchetypeHeader(rawText, archName)};
}

function appendOpenFeatureCard(parent, title, badgeText, rulesText, opts = {}) {
 const card = document.createElement("article");
 card.className = "binderFeatureCard" + (opts.extraClass ? " " + opts.extraClass : "");
 const head = document.createElement("div");
 head.className = "binderFeatureHead";
 const titleWrap = document.createElement("div");
 titleWrap.className = "binderFeatureTitleRow";
 appendText(titleWrap, "h4", title).className = "binderFeatureTitle";
 if (badgeText) appendText(titleWrap, "span", badgeText).className = "featureLevel";
 head.append(titleWrap);
 if (opts.actionLabel && typeof opts.onAction === "function") {
 const btn = appendText(head, "button", opts.actionLabel);
 btn.type = "button";
 btn.className = opts.actionClass ? ("binderFeatureActionBtn " + opts.actionClass) : "binderFeatureActionBtn";
 btn.addEventListener("click", ev => opts.onAction(ev.currentTarget));
 }
 card.append(head);
 if (rulesText) {
 const body = document.createElement("div");
 body.className = "binderFeatureBody";
 appendRules(body, rulesText);
 card.append(body);
 }
 parent.append(card);
 return card;
}

function _appendProficiencyLinks(parent, rawText, category, sourceText) {
 const text = String(rawText || "").trim();
 if (!text) return;
 if (isRawProficiencyPlaceholder(text)) return;
 const makeLink = (label, lookupName) => {
 const btn = document.createElement("button");
 btn.type = "button";
 btn.className = "ruleLink";
 btn.textContent = label;
 btn.dataset.profCategory = category;
 btn.dataset.profName = lookupName || label;
 btn.addEventListener("click", () => {
  openBinderProficiencyInfo(lookupName || label, category, sourceText);
 });
 return btn;
 };
 if (category === "language") {
 const parts = text.split(/(,\s*|\s+and\s+)/i).filter(Boolean);
 const wrap = document.createElement("span");
 wrap.className = "profLinkGroup";
 for (const part of parts) {
  if (/^(,\s*|\s+and\s+)$/i.test(part)) {
  wrap.append(document.createTextNode(part));
  } else {
  const seg = part.trim();
  const prettySeg = seg.charAt(0).toUpperCase() + seg.slice(1);
  if (/^(one|two|three|\d+)\s+(extra\s+)?language/i.test(seg) || /of your choice/i.test(seg)) {
   wrap.append(document.createTextNode(prettySeg));
  } else {
   wrap.append(makeLink(prettySeg, seg));
  }
  }
 }
 parent.append(wrap);
 return;
 }
 const prettyName = text.charAt(0).toUpperCase() + text.slice(1);
 parent.append(makeLink(prettyName, text));
}

function appendProficiencyCard(parent, title, entries, emptyText, opts = {}) {
 const card = appendText(parent, "div", "");
 card.className = "binderCard";
 const head = appendText(card, "div", "");
 head.className = "binderCardHead";
 appendText(head, "h3", title);
 if (opts.actionLabel && typeof opts.onAction === "function") {
 const btn = appendText(head, "button", opts.actionLabel);
 btn.type = "button";
 if (opts.actionId) btn.id = opts.actionId;
 btn.addEventListener("click", ev => opts.onAction(ev.currentTarget));
 }
 if (!entries.length) {
 appendText(card, "p", emptyText).className = "muted";
 return card;
 }
 const list = appendText(card, "div", "");
 list.className = "profList";
 const cat = opts.category || "proficiency";
 for (const item of entries) {
 const row = appendText(list, "div", "");
 row.className = "profRow";
 _appendProficiencyLinks(row, item.name, cat, item.source || "");
 if (item.source) appendText(row, "span", item.source).className = "profSource";
 }
 return card;
}

function speedTileSubtext(spd, c) {
 const tags = [];
 if (c.prone && !c.speedZero) tags.push(spd.standFromProneFeet === 5 ? "Stand 5 ft" : "Crawl");
 if (spd.modes.climb) tags.push("Climb " + spd.modes.climb + " ft");
 if (spd.modes.swim) tags.push("Swim " + spd.modes.swim + " ft");
 if (spd.modes.fly) tags.push("Fly " + spd.modes.fly + " ft");
 if (spd.modes.burrow) tags.push("Burrow " + spd.modes.burrow + " ft");
 if (spd.modes.crawl) tags.push("Crawl " + spd.modes.crawl + " ft");
 return tags.join(" · ");
}

const SW5E_SIZE_RULES = {
 Tiny: { space: "2½ × 2½ ft", carry: "×0.5 carrying capacity", heavy: "Disadvantage on attacks with Heavy weapons." },
 Small: { space: "5 × 5 ft", carry: "×1 carrying capacity", heavy: "Disadvantage on attacks with Heavy weapons." },
 Medium: { space: "5 × 5 ft", carry: "×1 carrying capacity", heavy: "No penalty with Heavy weapons." },
 Large: { space: "10 × 10 ft", carry: "×2 carrying capacity", heavy: "No penalty with Heavy weapons." },
 Huge: { space: "15 × 15 ft", carry: "×4 carrying capacity", heavy: "No penalty with Heavy weapons." },
 Gargantuan: { space: "20 × 20 ft+", carry: "×8 carrying capacity", heavy: "No penalty with Heavy weapons." }
};

function _senseExplanation(senseStr) {
 const s = String(senseStr || "").toLowerCase();
 if (s.includes("truesight")) return "See in normal & enhanced darkness, see invisible creatures/objects, auto-detect visual illusions, and see true forms.";
 if (s.includes("blindsight")) return "Perceive surroundings within range without relying on sight (ignores darkness, invisibility, and Blinded).";
 if (s.includes("blindsense")) return "Aware of the location of any hidden or invisible creature within range if you are able to hear.";
 if (s.includes("sense invisible")) return "Aware of the location of any invisible creature within range (unless hidden from you, or while blinded or deafened).";
 if (s.includes("tremorsense")) return "Detect and pinpoint vibrations through the same surface within range (cannot detect flying or incorporeal creatures).";
 if (s.includes("darkvision")) return "See in dim light as bright light and in darkness as dim light (shades of gray only).";
 if (s.includes("force-sight") || s.includes("force sight")) return "Perceive living creatures and Force auras through the Force within range.";
 return "Special sensory range granted by your species, features, or active effects.";
}

function renderDefensePills(defense, profile, session, opts = {}) {
 if (!defense || !profile || !session) return 0;
 defense.replaceChildren();
 const scores = effectiveScores(profile, session);
 const c = opts.conditions || conditionState(session, profile);
 const armor = opts.armor || armorStats(profile, session);
 const traits = opts.traits || characterTraits(profile, session);
 const effMods = opts.effMods || activeEffectModifiers(profile, session);
 const def = opts.def || defenseProfile(profile, session);
 const sp = speciesRecord(profile.species);
 const sb = (profile.isStatblock && profile.statblock) ? profile.statblock : null;
 const sbSourceObj = sb ? { kind: "statblock", name: sb.name || profile.name || "Statblock", statblockId: sb.id || "", section: "statblock" } : null;
 const _dedupeDefenseList = (p, c) => {
 const nm = s => String(s).toLowerCase().replace(/[();,]/g, " ").replace(/\s+/g, " ").trim();
 const cs = [...new Set((c || []).filter(Boolean))], cn = cs.map(x => { const l = nm(x); return { l, h: l.split(" ")[0] }; });
 const out = [...new Set((p || []).filter(Boolean))].filter(r => { const t = nm(r).split(" "); return !(t.length > 1 && cn.some(x => x.h === t[0] && t.slice(1).every(k => x.l.includes(k)))); });
 for (const x of cs) if (!out.includes(x)) out.push(x);
 return out;
 };
 const allResistances = _dedupeDefenseList(def.resistances, def.conditionalResistances);
 const hasResistance = Boolean(c.petrified || allResistances.length > 0);
 const onDropConc = typeof opts.onDropConcentration === "function"
 ? opts.onDropConcentration
 : (concName => {
  let _onEndNote = "";
  update("Ended concentration on " + concName, (next, prof) => {
   if (typeof endConcentration === "function") {
   const res = endConcentration(next, concName, { reason: "end", profile: prof || profile });
   const sums = (res?.onEndResults || []).map(r => r.summary).filter(Boolean);
   if (sums.length) _onEndNote = sums.join(" · ");
   }
  });
  if (_onEndNote && typeof notice !== "undefined") {
   notice = "Ended concentration on " + concName + " — " + _onEndNote;
   if (typeof _syncFeedbackToast === "function") _syncFeedbackToast(notice);
  }
  });
 const onDropAllConc = typeof opts.onDropAllConcentration === "function"
 ? opts.onDropAllConcentration
 : (() => {
  let _onEndNote = "";
  update("Ended dual concentration", (next, prof) => {
   if (typeof endConcentration === "function") {
   const res = endConcentration(next, "", { reason: "end", profile: prof || profile });
   const sums = (res?.onEndResults || []).map(r => r.summary).filter(Boolean);
   if (sums.length) _onEndNote = sums.join(" · ");
   }
  });
  if (_onEndNote && typeof notice !== "undefined") {
   notice = "Ended dual concentration — " + _onEndNote;
   if (typeof _syncFeedbackToast === "function") _syncFeedbackToast(notice);
  }
  });

 const addDefPill = (text, cls, onClick, ariaLabel) => {
 const el = appendText(defense, "button", text);
 el.type = "button";
 el.className = "defenseFact " + cls;
 if (ariaLabel) el.setAttribute("aria-label", ariaLabel);
 el.addEventListener("click", onClick);
 return el;
 };
 const concList = activeConcentrations(session);
 const isDualConc = concList.length >= 2;
 for (const concName of concList) {
 const concPill = addDefPill((isDualConc ? "Dual Conc: " : "Concentrating: ") + concName, "is-concentration", ev => {
  const pwr = powerRule(concName);
  const concEff = (session.effects || []).find(e => normalizeName(e.name) === normalizeName(concName));
  const concLinkSource = pwr
  ? { kind: "power", name: concName }
  : (concEff?.source || { kind: "power", name: concName });
  const facts = [
  [pwr ? "Power" : "Effect", createRuleLink(concName, concLinkSource, { profile, session })],
  ["Duration", pwr?.duration || (concEff?.durationSpec && typeof formatDurationSpec === "function" ? formatDurationSpec(concEff.durationSpec) : "") || "Concentration"],
  ...(isDualConc ? [
   ["Other active power", concList.find(n => n !== concName) || ""],
   ["End-of-turn save", "Constitution save DC 10 + complete rounds (Action each round to maintain)"]
  ] : [])
  ];
  const actions = [];
  if (pwr) {
  actions.push({ label: "Full power rules", onClick: () => showPowerInfo(pwr) });
  } else if (concEff?.source && resolveRuleElement(concEff.source, profile, session, { skipChain: true })) {
  actions.push({ label: "Full rules", onClick: () => openRuleElement(concEff.source, { profile, session }) });
  }
  actions.push({
  label: isDualConc ? ("Drop " + concName) : "Drop concentration",
  cls: "hpDamage",
  onClick: () => onDropConc(concName)
  });
  if (isDualConc) {
  actions.push({
   label: "Drop both",
   cls: "hpDamage",
   onClick: () => onDropAllConc()
  });
  }
  const concInfo = concentrationBreakdown(profile, session, c);
  const dualEffInfo = isDualConc ? resolveCastingEffects(profile, session) : null;
  const dualPopoverText = dualEffInfo?.dualConcentrationNote
  ? ((dualEffInfo.dualConcentrationSource ? dualEffInfo.dualConcentrationSource + ": " : "") + dualEffInfo.dualConcentrationNote)
  : "Spend your Action each round to maintain both powers; end-of-turn Constitution saving throw (DC 10 + complete rounds) or drop one as a free action. Failing a concentration saving throw ends both powers.";
  showMathPopover(ev.currentTarget, isDualConc ? "Dual Concentration" : "Concentration", facts, isDualConc
  ? dualPopoverText
  : "Casting another concentration power, becoming Incapacitated, or failing a Constitution saving throw after taking damage ends concentration.", actions, concInfo.formulaSpec);
 }, "Inspect or drop concentration on " + concName);
 if (concPill) {
  prependUiIcon(concPill, "concentration", { className: "swUiIcon--pill" });
 }
 }
 const carryNow = (!opts.skipEncumbrance) ? carryingStats(profile, session) : null;
 const openCarryPopover = trigger => {
 if (!carryNow) return;
 const nextMode = carryNow.mode === "variant" ? "Standard" : "Variant";
 const exemptFact = carryNow.exemptCount > 0 ? (() => {
  const wrap = document.createElement("span");
  wrap.append(document.createTextNode("−" + carryNow.exemptWeight + " lb (" + carryNow.exemptCount + " light item" + (carryNow.exemptCount === 1 ? "" : "s")));
  if (carryNow.exemptSources?.length) {
  wrap.append(document.createTextNode(" · "));
  carryNow.exemptSources.forEach((es, idx) => {
   if (idx > 0) wrap.append(document.createTextNode(", "));
   if (es.sourceObj) {
   wrap.append(createRuleLink(es.label, es.sourceObj, { profile, session }));
   } else {
   wrap.append(document.createTextNode(es.label));
   }
  });
  }
  wrap.append(document.createTextNode(")"));
  return wrap;
 })() : "";
 showMathPopover(trigger, "Carrying & Encumbrance", [
  ["Carried weight", carryNow.carried + " lb"],
  ["Weight exemption", exemptFact],
  ["Mode", carryNow.mode === "variant" ? "Variant (5× / 10× / 15× Strength)" : "Standard (15× Strength)"],
  ["Encumbered at", carryNow.mode === "variant" ? carryNow.encumberedAt + " lb (−10 ft)" : "—"],
  ["Heavily encumbered", carryNow.mode === "variant" ? carryNow.heavilyEncumberedAt + " lb (−20 ft, Disadvantage on Strength, Dexterity, and Constitution)" : "—"],
  ["Carrying capacity", carryNow.capacity + " lb (over: 5 ft max)"],
  ["Push / Drag / Lift", carryNow.maxLoad + " lb (over: 0 ft)"]
 ], "Store items in Inventory to exclude them from carried weight.", [
  {
  label: "Switch to " + nextMode,
  onClick: () => update("Switched encumbrance mode", next => {
   const curMode = normalizeEncumbranceMode(next.encumbranceMode);
   next.encumbranceMode = curMode === "variant" ? "standard" : "variant";
  })
  }
 ], carryNow.formulaSpec);
 };
 if (carryNow?.overloaded) {
 addDefPill("Overloaded (" + carryNow.carried + "/" + carryNow.maxLoad + " lb · 0 ft)", "is-vulnerability", ev => openCarryPopover(ev.currentTarget), "View carrying capacity breakdown");
 } else if (carryNow?.overCapacity) {
 addDefPill("Over capacity (" + carryNow.carried + "/" + carryNow.capacity + " lb · 5 ft)", "is-vulnerability", ev => openCarryPopover(ev.currentTarget), "View carrying capacity breakdown");
 } else if (carryNow?.heavilyEncumbered) {
 addDefPill("Heavily encumbered (−20 ft · Disadvantage on Strength, Dexterity, and Constitution)", "is-vulnerability", ev => openCarryPopover(ev.currentTarget), "View carrying capacity breakdown");
 } else if (carryNow?.encumbered) {
 addDefPill("Encumbered (−10 ft)", "is-bonus", ev => openCarryPopover(ev.currentTarget), "View carrying capacity breakdown");
 }
 if (def.vulnerabilities?.length) {
 const vulnIconKey = def.vulnerabilities.map(resolveDamageTypeIconKey).find(Boolean) || "";
 const vulnPill = addDefPill("Vulnerable: " + def.vulnerabilities.join(", "), "is-vulnerability", ev => {
  const defEff = resolveDefenseEffects(profile, session);
  const facts = def.vulnerabilities.map(v => {
  const srcs = [];
  const seenS = new Set();
  const addSrc = (lbl, srcObj) => {
   const k = normalizeName(lbl);
   if (!k || seenS.has(k)) return;
   seenS.add(k);
   srcs.push({ label: lbl, source: srcObj || lbl });
  };
  if ((sp?.vulnerabilities || []).some(x => x.toLowerCase() === v.toLowerCase())) addSrc(profile.species, { kind: "species", name: profile.species });
  if (sb && (sb.damageVulnerabilities || []).some(x => String(x || "").toLowerCase() === v.toLowerCase())) addSrc(sb.name, sbSourceObj);
  for (const r of (defEff?.vulnerabilities || [])) if (r.damageType?.toLowerCase() === v.toLowerCase()) addSrc(r.source, r.sourceObj || r.source);
  return [v.charAt(0).toUpperCase() + v.slice(1), srcs.length ? (renderSourceLinks(srcs, { profile, session })) : "Species / Active effect"];
  });
  showMathPopover(ev.currentTarget, "Damage Vulnerabilities", facts, "SW5e Player's Handbook Ch. 9: Vulnerability doubles damage taken after flat reductions (such as Absorptive armor) and before active reactions like Parry.");
 }, "View vulnerability sources and rules");
 if (vulnPill && vulnIconKey) {
  prependUiIcon(vulnPill, vulnIconKey, { className: "swUiIcon--pill", hostClass: "has-ui-icon" });
 }
 }
 if (hasResistance) {
 const resIconKey = (!c.petrified)
  ? (allResistances.map(r => resolveDamageTypeIconKey(String(r).replace(/\s*\([^)]*\)$/, ""))).find(Boolean) || "")
  : "";
 const resPill = addDefPill("Resists: " + (c.petrified ? "all damage" : allResistances.join(", ")), "is-resistance", ev => {
  const defEff = resolveDefenseEffects(profile, session);
  const list = c.petrified ? ["all damage"] : allResistances;
  const facts = list.map(rName => {
  const baseRName = String(rName).replace(/\s*\([^)]*\)$/, "").toLowerCase();
  const srcs = [];
  const seenS = new Set();
  const addSrc = (lbl, srcObj) => {
   const k = normalizeName(lbl);
   if (!k || seenS.has(k)) return;
   seenS.add(k);
   srcs.push({ label: lbl, source: srcObj || lbl });
  };
  if (c.petrified) addSrc("Petrified", { kind: "condition", name: "Petrified" });
  if (session.rage && (baseRName === "kinetic" || baseRName === "energy" || (profile.dewback || []).includes(baseRName))) addSrc("Rage", { kind: "classFeature", name: "Rage", className: "Berserker" });
  if ((sp?.resistances || []).some(x => x.toLowerCase() === baseRName)) addSrc(profile.species, { kind: "species", name: profile.species });
  if (sb && (sb.damageResistances || []).some(x => String(x || "").toLowerCase() === baseRName)) addSrc(sb.name, sbSourceObj);
  for (const r of (defEff?.resistances || [])) if (r.damageType?.toLowerCase() === baseRName) addSrc(r.source, r.sourceObj || r.source);
  return [rName.charAt(0).toUpperCase() + rName.slice(1), srcs.length ? (renderSourceLinks(srcs, { profile, session })) : "Feature / Active effect"];
  });
  showMathPopover(ev.currentTarget, "Damage Resistances", facts, "SW5e Player's Handbook Ch. 9: Resistance halves damage (rounded down) after flat modifiers like Absorptive or Defense Mastery. Multiple resistances to the same type do not stack.");
 }, "View resistance sources and rules");
 if (resPill && resIconKey) {
  prependUiIcon(resPill, resIconKey, { className: "swUiIcon--pill", hostClass: "has-ui-icon" });
 }
 }
 const allImmunities = [...new Set([...(def.immunities || []), ...(def.conditionImmunities || [])])];
 if (allImmunities.length) {
 const immIconKey = allImmunities.map(x =>
  (resolveDamageTypeIconKey(x)) ||
  (resolveConditionIconKey(x))
 ).find(Boolean) || "";
 const immPill = addDefPill("Immune: " + allImmunities.join(", "), "is-immunity", ev => {
  const defEff = resolveDefenseEffects(profile, session);
  const facts = allImmunities.map(imName => {
  const srcs = [];
  const seenS = new Set();
  const addSrc = (lbl, srcObj) => {
   const k = normalizeName(lbl);
   if (!k || seenS.has(k)) return;
   seenS.add(k);
   srcs.push({ label: lbl, source: srcObj || lbl });
  };
  if ((sp?.immunities || []).some(x => x.toLowerCase() === imName.toLowerCase())) addSrc(profile.species, { kind: "species", name: profile.species });
  if (sb && (sb.damageImmunities || []).some(x => String(x || "").toLowerCase() === imName.toLowerCase())) addSrc(sb.name, sbSourceObj);
  if (sb && (sb.conditionImmunities || []).some(x => String(x || "").toLowerCase() === imName.toLowerCase())) addSrc(sb.name, sbSourceObj);
  for (const r of (defEff?.immunities || [])) if (r.damageType?.toLowerCase() === imName.toLowerCase()) addSrc(r.source, r.sourceObj || r.source);
  for (const ci of (defEff?.conditionImmunities || [])) if (String(ci.condition || "").toLowerCase() === imName.toLowerCase()) addSrc(ci.source, ci.sourceObj || ci.source);
  const capIm = imName.charAt(0).toUpperCase() + imName.slice(1);
  const isCondIm = typeof SW5E_CONDITIONS !== "undefined" && Boolean(SW5E_CONDITIONS[capIm]);
  const valNode = (() => {
   if (!srcs.length && !isCondIm) return "Species / Feature / Active effect";
   const wrap = document.createElement("span");
   if (srcs.length) {
   wrap.append(renderSourceLinks(srcs, { profile, session }));
   } else if (srcs.length) {
   wrap.append(document.createTextNode(srcs.map(s => s.label).join(", ")));
   }
   if (isCondIm) {
   if (srcs.length) wrap.append(document.createTextNode(" · "));
   wrap.append(createRuleLink(capIm + " rules", { kind: "condition", name: capIm }, { profile, session }));
   }
   return wrap;
  })();
  return [capIm, valNode];
  });
  showMathPopover(ev.currentTarget, "Immunities", facts, "You take 0 damage from listed damage types and cannot suffer listed conditions.");
 }, "View immunity sources");
 if (immPill && immIconKey) {
  prependUiIcon(immPill, immIconKey, { className: "swUiIcon--pill", hostClass: "has-ui-icon" });
 }
 }
 const _defEffNow = resolveDefenseEffects(profile, session);
 const _activeDRs = [];
 if (traits.medHeavyArmorDmgReduction && armor.armor && (armor.armor.armor === "Medium" || armor.armor.armor === "Heavy") && !armor.armorNonproficient) {
 _activeDRs.push({ label: "Defense Mastery", amount: traits.medHeavyArmorDmgReduction, types: "weapon", minDamage: 1, sourceObj: { kind: "fightingMastery", name: "Defense Mastery" } });
 }
 for (const dr of (_defEffNow?.damageReductions || [])) {
 if (dr.source === "Defense Mastery") continue;
 const amt = String(dr.amount || "").toUpperCase() === "PB" ? (profile.proficiency || 2) : Number(dr.amount);
 if (!Number.isFinite(amt) || amt <= 0) continue;
 const types = (dr.damageTypes && dr.damageTypes.length === 1 && dr.damageTypes[0] === "weapon") ? "weapon" : (dr.damageTypes || ["all"]).join("/");
 _activeDRs.push({ label: dr.source || "Damage Reduction", amount: amt, types, minDamage: Number.isFinite(dr.minDamage) ? dr.minDamage : 0, sourceObj: dr.sourceObj || dr.source });
 }
 if (_activeDRs.length) {
 const wepDrTotal = _activeDRs.filter(d => d.types === "weapon").reduce((s, d) => s + d.amount, 0);
 const drPillText = wepDrTotal > 0 && _activeDRs.every(d => d.types === "weapon")
  ? ("DR: −" + wepDrTotal + " weapon (min 1)")
  : ("Damage reduction (" + _activeDRs.length + ")");
 addDefPill(drPillText, "is-resistance", ev => {
  const facts = _activeDRs.map(d => {
  const desc = "−" + d.amount + " " + d.types + " damage (min " + d.minDamage + ")";
  if (d.sourceObj) {
   const wrap = document.createElement("span");
   wrap.append(createRuleLink(d.label, d.sourceObj, { profile, session }), document.createTextNode(" · " + desc));
   return [d.label, wrap];
  }
  return [d.label, desc];
  });
  showMathPopover(ev.currentTarget, "Damage Reduction", facts, "SW5e Player's Handbook Ch. 9: Flat damage reduction applies before damage resistance and vulnerability.");
 }, "View active damage reduction");
 }
 if (def.senses.length) {
 addDefPill("Senses: " + def.senses.join(", "), "is-senses", ev => {
  const defEffSenses = _defEffNow?.senses || [];
  const facts = def.senses.map(sn => {
  const exp = _senseExplanation(sn);
  const lowSn = String(sn || "").toLowerCase();
  const matchSrcs = [];
  const seenS = new Set();
  const addSenseSrc = (lbl, srcObj) => {
   const k = normalizeName(lbl);
   if (!k || seenS.has(k)) return;
   seenS.add(k);
   matchSrcs.push({ label: lbl, source: srcObj || lbl });
  };
  for (const ds of defEffSenses) {
   const dsLbl = ds.kind === "senseInvisible" ? "sense invisible" : (ds.kind === "enhancedDarkvision" ? "see in enhanced darkness" : String(ds.kind || "").toLowerCase());
   if (!dsLbl || !lowSn.startsWith(dsLbl)) continue;
   if (ds.kind === "senseInvisible" && ds.sourceObj?.kind === "class" && normalizeName(ds.source) === "scout") {
   addSenseSrc("Supreme Awareness", { kind: "classFeature", name: "Supreme Awareness", className: "Scout" });
   } else if (ds.kind === "blindsense" && ds.sourceObj?.kind === "class" && normalizeName(ds.source) === "operative") {
   addSenseSrc("Blindsense", { kind: "classFeature", name: "Blindsense", className: "Operative" });
   } else if (ds.source) {
   addSenseSrc(ds.source, ds.sourceObj || ds.source);
   }
  }
  if (!matchSrcs.length && sb && sbSourceObj) {
   addSenseSrc(sb.name, sbSourceObj);
  }
  if (matchSrcs.length) {
   const wrap = document.createElement("span");
   wrap.append(renderSourceLinks(matchSrcs, { profile, session }), document.createTextNode(" · " + exp));
   return [sn, wrap];
  }
  return [sn, exp];
  });
  const passives = typeof opts.getPassiveScores === "function" ? opts.getPassiveScores() : null;
  const pPerc = passives?.perception ?? (sb?.senses?.passivePerception ?? (10 + effectiveModifier(profile, session, "Wisdom", c)));
  const pInv = passives?.investigation ?? (10 + effectiveModifier(profile, session, "Intelligence", c));
  showMathPopover(ev.currentTarget, "Special Senses", facts, "Passive Perception (" + pPerc + ") and Passive Investigation (" + pInv + ") apply within your visible/sensory range.");
 }, "View special senses definitions");
 }
 const _interpDef = (txt, iOpts = null) => (interpolateRuleTokens(txt || "", profile, session, iOpts));
 if (def.rollModifiers.length) {
 const liveRollMods = def.rollModifiers.map(m => _interpDef(m));
 addDefPill("Active bonuses: " + liveRollMods.join("; "), "is-bonus", ev => {
  const facts = liveRollMods.map((m, i) => ["Modifier " + (i + 1), m]);
  showMathPopover(ev.currentTarget, "Active Roll Modifiers", facts, "Granted by your currently active effects, powers, maneuvers, or features.");
 }, "View active roll modifiers");
 }
 const zeroHp = resolveZeroHpStoppers(profile, session);
 if (zeroHp?.ready?.length) {
 const zLabel = zeroHp.ready.length === 1
  ? ("0 HP: " + zeroHp.ready[0].name)
  : ("0 HP stoppers (" + zeroHp.ready.length + " ready)");
 addDefPill(zLabel, "is-bonus", ev => {
  const facts = zeroHp.ready.map(s => {
  let status = s.mode === "auto" ? "Auto-triggers at 0 HP" : "Prompts at 0 HP";
  if (s.maxUses != null) status += " (" + s.remaining + "/" + s.maxUses + " left)";
  else if (s.saveDCBase) status += " (DC " + s.currentSaveDC + " " + (s.saveAbility || "Constitution") + " save)";
  else if (s.pointPool) status += " (" + (s.pointCost === "all" ? ("all " + s.availablePoints) : s.pointCost) + " " + s.pointPool + " pts)";
  else if (s.consumeEffect) status += " (ends " + s.consumeEffect + ")";
  const zNote = s.note ? _interpDef(s.note) : "";
  const zText = status + (zNote ? " — " + zNote : "");
  const zSrc = s.sourceObj || s.source;
  if (zSrc) {
   const wrap = document.createElement("span");
   const zLabelText = (typeof zSrc === "object" && zSrc.name) ? zSrc.name : (typeof zSrc === "string" ? zSrc : s.name);
   wrap.append(createRuleLink(zLabelText, zSrc, { profile, session }), document.createTextNode(" · " + zText));
   return [s.name, wrap];
  }
  return [s.name, zText];
  });
  showMathPopover(ev.currentTarget, "Reduced-to-0 HP Stoppers", facts, "Automatic stoppers trigger when damage reduces you to 0 HP (not killed outright) and disappear here once spent until restored.");
 }, "View ready reduced-to-0 HP stoppers");
 }
 const _incTraits = _defEffNow?.combatTraits || [];
 const traitOaDisadv = Boolean(_incTraits.some(ct => ct.kind === "oaDisadvantage"));
 const avoidantTraits = _incTraits.filter(ct => ct.kind === "incomingCritReduction");
 const regulatedTraits = _incTraits.filter(ct => ct.kind === "regulatedRerollMaxDamage");
 const anyOaDisadv = Boolean(effMods.oaDisadvantage || traitOaDisadv);
 const heavyCritImmune = Boolean(traits.armorExpertHeavyCritImmune && armor.heavy);
 const noIncAdvTraits = c.noIncomingAdvantageTraits || [];
 const recklessIncomingAdv = Boolean(session.reckless && !c.elusiveActive && !c.noIncomingAdvantageActive);
 const incomingAdvantage = c.incomingAdvantage || recklessIncomingAdv;
 if (incomingAdvantage || c.incomingDisadvantage || c.elusiveActive || c.noIncomingAdvantageActive || anyOaDisadv || c.prone || c.nearbyCritical || heavyCritImmune || avoidantTraits.length || regulatedTraits.length) {
 const line = appendText(defense, "button", "Incoming attacks");
 line.type = "button";
 line.className = "defenseFact " + (incomingAdvantage || c.nearbyCritical ? "is-vulnerability" : "is-resistance");
 displayRollBadge(line, incomingAdvantage, c.incomingDisadvantage, c.elusiveActive || c.noIncomingAdvantageActive || c.prone || anyOaDisadv || heavyCritImmune || avoidantTraits.length > 0 || regulatedTraits.length > 0);
 const advList = [
  ...(recklessIncomingAdv ? ["Reckless Attack"] : []),
  ...(c.incomingAdvantageSources || [])
 ];
 const disadvList = [...(c.incomingDisadvantageSources || [])];
 const lkInc = txt => (_linkTextSources(txt, profile, session));
 const elusiveFact = c.elusiveActive ? (() => {
  if (typeof createRuleLink === "function") {
  const wrap = document.createElement("span");
  wrap.append(createRuleLink("Elusive", { kind: "classFeature", name: "Elusive", className: "Operative" }, { profile, session }), document.createTextNode(": No attack roll has advantage against you while you aren't incapacitated."));
  return wrap;
  }
  return "Elusive: No attack roll has advantage against you while you aren't incapacitated.";
 })() : "";
 const mkTraitFact = (trList, fallbackText) => {
  if (!trList.length) return "";
  const wrap = document.createElement("span");
  trList.forEach((tr, idx) => {
  if (idx > 0) wrap.append(document.createTextNode("; "));
  const txt = _interpDef(tr.note || fallbackText);
  if (tr.sourceObj) {
   wrap.append(createRuleLink(tr.source || "Property", tr.sourceObj, { profile, session }), document.createTextNode(": " + txt));
  } else {
   wrap.append(document.createTextNode((tr.source ? tr.source + ": " : "") + txt));
  }
  });
  return wrap;
 };
 line.addEventListener("click", ev => showMathPopover(ev.currentTarget, "Incoming attacks", [
  ["Advantage", incomingAdvantage ? lkInc(advList.join(", ") || "Active conditions") : ""],
  ["Elusive", elusiveFact],
  ["No attack advantage", mkTraitFact(noIncAdvTraits, "Creatures can't have advantage on attack rolls against you.")],
  ["Disadvantage", c.incomingDisadvantage ? lkInc(disadvList.join(", ") || "Active defense / visibility effect") : ""],
  ["Opportunity attacks", anyOaDisadv ? "Disadvantage against you" : ""],
  ["Prone", c.prone ? "Advantage within 5 ft. Disadvantage farther away." : ""],
  ["Critical hits", heavyCritImmune ? ("Critical hits against you are treated as normal hits (" + (traits.armorExpertSource || "Heavy Armor Mastery") + ").") : (c.nearbyCritical ? "A hit from within 5 ft is critical." : "")],
  ["Crit range reduction", mkTraitFact(avoidantTraits, "Attackers' critical hit range decreases")],
  ["Max damage reroll", mkTraitFact(regulatedTraits, "Attackers must reroll maximum weapon damage dice")]
 ], ""));
 }
 const _defNotes = resolveContextualNotes(profile, session, "defenses");
 const _seenDefPillLabels = new Set();
 const _seenDefSources = new Set();
 for (const dn of _defNotes) {
 const dnOpts = dn.sourceObj?.choice ? { choice: dn.sourceObj.choice } : null;
 const pLbl = _interpDef(dn.pillLabel || "", dnOpts).trim();
 if (!pLbl) continue;
 const pKey = normalizeName(pLbl);
 if (!pKey || _seenDefPillLabels.has(pKey)) continue;
 _seenDefPillLabels.add(pKey);
 if (dn.source) _seenDefSources.add(normalizeName(dn.source));
 const toneCls = dn.pillTone === "vulnerability" ? "is-vulnerability"
  : dn.pillTone === "resistance" ? "is-resistance"
  : dn.pillTone === "immunity" ? "is-immunity"
  : dn.pillTone === "senses" ? "is-senses"
  : "is-bonus";
 addDefPill(pLbl, toneCls, ev => {
  const dnSrc = (dn.sourceObj?.kind === "class" && dn.title && normalizeName(dn.title) !== normalizeName(dn.source))
  ? { kind: "classFeature", name: dn.title, className: dn.source }
  : (dn.sourceObj || (dn.source ? { kind: dn.sourceKind || "", name: dn.source } : null));
  const srcLabelText = dn.title || dn.source || "Feature";
  const srcNode = (dnSrc)
  ? createRuleLink(srcLabelText, dnSrc, { profile, session })
  : srcLabelText;
  const castLbl = Number.isFinite(dn.castLevel) && dn.castLevel > 0
  ? ((formatOrdinalLevel(dn.castLevel)) + " level")
  : "";
  showMathPopover(ev.currentTarget, pLbl, [
  ["Rule", _interpDef(dn.text || "", dnOpts)],
  ["Cast level", castLbl],
  ["Source", srcNode]
  ]);
 }, "Inspect defense rule: " + pLbl);
 }
 const _activeRetaliations = (_defEffNow && Array.isArray(_defEffNow.passiveRetaliations)) ? _defEffNow.passiveRetaliations : [];
 for (const pr of _activeRetaliations) {
 if (pr.sourceObj?.kind !== "activePower") continue;
 const prSrcKey = normalizeName(pr.source || pr.sourceObj?.name || "");
 if (prSrcKey && _seenDefSources.has(prSrcKey)) continue;
 const prPower = powerRule(pr.source || pr.sourceObj?.name || "");
 const prOpts = prPower ? { power: prPower, alignment: prPower.alignment || "" } : null;
 const prLbl = _interpDef(pr.pillLabel || "", prOpts).trim();
 if (!prLbl) continue;
 const pKey = normalizeName(prLbl);
 if (!pKey || _seenDefPillLabels.has(pKey)) continue;
 _seenDefPillLabels.add(pKey);
 if (prSrcKey) _seenDefSources.add(prSrcKey);
 addDefPill(prLbl, "is-bonus", ev => {
  const srcNode = (pr.sourceObj)
  ? createRuleLink(pr.source || pr.sourceObj.name, pr.sourceObj, { profile, session })
  : (pr.source || "Active power");
  const castLbl = Number.isFinite(pr.castLevel) && pr.castLevel > 0
  ? ((formatOrdinalLevel(pr.castLevel)) + " level")
  : "";
  showMathPopover(ev.currentTarget, prLbl, [
  ["Rule", _interpDef(pr.note || "", prOpts)],
  ["Cast level", castLbl],
  ["Source", srcNode]
  ]);
 }, "Inspect defense rule: " + prLbl);
 }
 defense.hidden = !defense.childElementCount;
 return defense.childElementCount;
}

function renderHealthBarOnly(profile, session, opts = {}) {
 const maximum = Number.isFinite(opts.maximum) ? opts.maximum : hitPointMaximum(profile, session);
 const hpManualAdj = Number(session?.statModifiers?.hpMax) || 0;
 const hpAdjusted = hasAdjustedStat(profile, session, "hpMax");
 const hpEl = getElementById("hp");
 if (hpEl) hpEl.textContent = session.hp;
 const maxHpEl = getElementById("maximumHP");
 if (maxHpEl) {
 maxHpEl.textContent = maximum + (hpAdjusted ? " *" : "");
 const hpReadoutBtn = maxHpEl.closest("button");
 if (hpReadoutBtn) hpReadoutBtn.classList.toggle("is-adjusted", Boolean(hpAdjusted));
 }
 const tempEl = getElementById("temp");
 if (tempEl) tempEl.textContent = session.temp;
 const tempSrcEl = getElementById("tempSource");
 if (tempSrcEl) tempSrcEl.textContent = session.tempSource;
 const hpRatio = maximum > 0 ? (session.hp / maximum) : 0;
 const hpBarEl = getElementById("hpbar");
 const hpState = hpRatio <= 0.25 ? "low" : (hpRatio <= 0.5 ? "mid" : "ok");
 if (hpBarEl) {
 hpBarEl.style.width = (hpRatio * 100) + "%";
 hpBarEl.classList.toggle("is-mid", hpState === "mid");
 hpBarEl.classList.toggle("is-low", hpState === "low");
 if (hpBarEl.parentElement) hpBarEl.parentElement.dataset.hpState = hpState;
 }
 const dashPanelEl = getElementById("dashboard");
 if (dashPanelEl) dashPanelEl.dataset.hpState = hpState;
 const dashHealthEl = dashPanelEl ? dashPanelEl.querySelector(".dashboardHealth") : document.querySelector(".dashboardHealth");
 if (dashHealthEl) dashHealthEl.dataset.hpState = hpState;
 const tempBarEl = getElementById("tempbar");
 if (tempBarEl) tempBarEl.style.width = (maximum > 0 ? Math.min(100, session.temp / maximum * 100) : 0) + "%";
 const _isEmbeddedBar = typeof getActivePlaySurface === "function" && Boolean(getActivePlaySurface());
 const tempLineEl = dashPanelEl ? dashPanelEl.querySelector(".tempLine") : document.querySelector(".tempLine");
 if (tempLineEl) tempLineEl.hidden = !session.temp;
 const clearTempBtn = getElementById("clearTemp");
 if (clearTempBtn) clearTempBtn.hidden = !(Number(session.temp) > 0);
 const deathEl = getElementById("death");
 if (deathEl) {
  deathEl.classList.toggle("hidden", session.hp > 0);
  const usesDeathSaves = actorUsesDeathSaves(profile, session);
  deathEl.dataset.zeroHpMode = usesDeathSaves ? "death-saves" : (session.knockedOut ? "knocked-out" : "dead");
  const deathHead = deathEl.querySelector(".actionColHead");
  if (deathHead) deathHead.hidden = !usesDeathSaves;
  if (session.hp <= 0 && !usesDeathSaves) {
   renderDeathPips(profile, session);
  }
 }
 if (opts.updateSticky !== false && !_isEmbeddedBar) {
 const stickyHp = document.querySelector("#stickyState .stickyMetric");
 if (stickyHp) {
  stickyHp.textContent = "HP " + session.hp + "/" + maximum + (session.temp ? " (+" + session.temp + ")" : "");
 }
 }
 return maximum;
}

function formatCharacterIdentityHeading(profile, session) {
 if (!profile) return "";
 const lead = [profile.level ? "Level " + profile.level : "", profile.species || ""].filter(Boolean).join(" ");
 return characterClasses(profile, session).length > 1
  ? [lead, formatClassSummary(profile, session)].filter(Boolean).join(" · ")
  : [lead, profile.className || ""].filter(Boolean).join(" ");
}

function renderHealth(profile, session, effectCount) {
 const _activeSurf = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null;
 const _liveActor = () => {
 if (_activeSurf) return { profile: _activeSurf.profile, session: _activeSurf.session, surface: _activeSurf };
 if (typeof app !== "undefined" && app?.character) return { profile: app.character.profile, session: app.character.session, surface: null };
 return { profile, session, surface: null };
 };
 const scores = effectiveScores(profile, session);
 const c = conditionState(session, profile);
 const armor = armorStats(profile, session);
 const traits = characterTraits(profile, session);
 const training = effectiveTraining(profile, session);
 const effMods = activeEffectModifiers(profile, session);
 const def = defenseProfile(profile, session);
 const sp = speciesRecord(profile.species);
 const ac = armor.value;
 const maximum = hitPointMaximum(profile, session);

 const _mcEntries = characterClasses(profile, session);
 const formHead = getElementById("formTitle")?.closest?.(".dashboardFormHead") || null;
 if (profile.isStatblock && profile.statblock) {
 const sb = profile.statblock;
 getElementById("formTitle").textContent = "CR " + (sb.cr ?? "0") + " · " + (sb.xp || 0).toLocaleString() + " XP";
 if (formHead) formHead.classList.remove("has-portrait");
 const pcArtSlot = _activeSurf ? formHead?.querySelector("[data-surface-slot='pcSheetPortrait']") : getElementById("pcSheetPortrait");
 if (pcArtSlot) {
  pcArtSlot.replaceChildren();
  pcArtSlot.hidden = true;
  delete pcArtSlot.dataset.portraitKey;
 }
 if (formHead && (!_activeSurf || _activeSurf.hostAdapter?.showPortrait !== false)) {
  formHead.classList.add("is-statblock");
  let artSlot = _activeSurf ? formHead.querySelector("[data-surface-slot='sbSheetArtwork']") : getElementById("sbSheetArtwork");
  if (!artSlot) {
  artSlot = document.createElement("div");
  if (_activeSurf) artSlot.dataset.surfaceSlot = "sbSheetArtwork";
  else artSlot.id = "sbSheetArtwork";
  artSlot.className = "sbSheetArtwork";
  formHead.append(artSlot);
  }
  const sbArt = resolveStatblockArtwork(sb);
  const artKey = sbArt ? (sbArt.url + "|" + (sbArt.isFallback ? "fb" : "img") + "|" + sbArt.name) : "";
  if (artSlot.dataset.artKey !== artKey) {
  artSlot.replaceChildren();
  artSlot.dataset.artKey = artKey;
  if (sbArt) {
   artSlot.hidden = false;
   const fig = createArtworkFigure(sbArt, {
   variant: "statblockSheet",
   onAllFailed: () => { artSlot.hidden = true; }
   });
   if (fig) artSlot.append(fig);
   else artSlot.hidden = true;
  } else {
   artSlot.hidden = true;
  }
  }
 }
 } else {
 getElementById("formTitle").textContent = formatCharacterIdentityHeading(profile, session);
 if (formHead) formHead.classList.remove("is-statblock");
 const artSlot = _activeSurf ? formHead?.querySelector("[data-surface-slot='sbSheetArtwork']") : getElementById("sbSheetArtwork");
 if (artSlot) {
  artSlot.replaceChildren();
  artSlot.hidden = true;
  delete artSlot.dataset.artKey;
 }
 if (formHead && (!_activeSurf || _activeSurf.hostAdapter?.showPortrait !== false)) {
  let pcSlot = _activeSurf ? formHead.querySelector("[data-surface-slot='pcSheetPortrait']") : getElementById("pcSheetPortrait");
  if (!pcSlot) {
  pcSlot = document.createElement("div");
  if (_activeSurf) pcSlot.dataset.surfaceSlot = "pcSheetPortrait";
  else pcSlot.id = "pcSheetPortrait";
  pcSlot.className = "pcSheetPortrait";
  formHead.prepend(pcSlot);
  }
  const pData = resolveCharacterPortrait(profile, session);
  if (pData) {
  formHead.classList.add("has-portrait");
  pcSlot.hidden = false;
  const pCfg = pData.portrait || {};
  const pUrlKey = portraitUrlFingerprint(pData.url);
  const _pcPortraitLocked = isActorBuildLocked();
  const pKey = [pUrlKey, pData.resolvedSource, pData.isFallback ? "fb" : (pData.isSvgPreset ? "svg" : "img"), pCfg.presetId || "", pCfg.shape, pCfg.zoom, pCfg.focalX, pCfg.focalY, _pcPortraitLocked ? "lk" : "ed"].join("|");
  if (pcSlot.dataset.portraitKey !== pKey) {
   pcSlot.replaceChildren();
   pcSlot.dataset.portraitKey = pKey;
   const portraitEl = createPortraitElement(pData, { variant: "header", decorative: true });
   if (_pcPortraitLocked || (_activeSurf && typeof _activeSurf.hostAdapter?.onPortraitClick !== "function")) {
   if (portraitEl) pcSlot.append(portraitEl);
   } else {
   const trigBtn = document.createElement("button");
   trigBtn.type = "button";
   if (_activeSurf) trigBtn.dataset.surfaceSlot = "pcSheetPortraitBtn";
   else trigBtn.id = "pcSheetPortraitBtn";
   trigBtn.className = "pcPortraitTrigger";
   trigBtn.setAttribute("aria-haspopup", "dialog");
   trigBtn.setAttribute("aria-label", "Adjust character portrait framing");
   if (portraitEl) trigBtn.append(portraitEl);
   trigBtn.addEventListener("click", ev => {
    if (_activeSurf && typeof _activeSurf.hostAdapter?.onPortraitClick === "function") {
    _activeSurf.hostAdapter.onPortraitClick(ev.currentTarget, { profile: _activeSurf.profile, session: _activeSurf.session, handle: _activeSurf.handle });
    } else openPortraitModal(ev.currentTarget);
   });
   pcSlot.append(trigBtn);
   }
  }
  if (pData.pendingSpeciesLoad) {
   const loader = loadSpeciesFlavorCatalog();
   if (loader && typeof loader.then === "function") {
   loader.then(() => {
    if (_activeSurf) _activeSurf.handle?.rerender();
    else if (app.character && !app.character.profile?.isStatblock) render();
   }).catch(() => {});
   }
  }
  } else {
  formHead.classList.remove("has-portrait");
  pcSlot.replaceChildren();
  pcSlot.hidden = true;
  delete pcSlot.dataset.portraitKey;
  }
 }
 }
 const roleRoot = getElementById("formRole");
 roleRoot.replaceChildren();
 roleRoot.className = "dashMetaStrip muted";
 if (profile.isStatblock && profile.statblock) {
 const sb = profile.statblock;
 const typeBits = [sb.size, sb.creatureType + (sb.subtype ? " (" + sb.subtype + ")" : ""), sb.alignment].filter(Boolean).join(" · ");
 if (typeBits) appendText(roleRoot, "span", typeBits);
 if (sb.languages && sb.languages.length) appendText(roleRoot, "span", "Languages: " + sb.languages.join(", "));
 } else {
 const arch = _mcEntries.length > 1
  ? ([...new Set(_mcEntries.map(c => c.archetype).filter(Boolean))].join(" / ") || session.approach)
  : (session.approach !== profile.className ? session.approach : "");
 const meta = [arch, profile.background].filter(Boolean).join(" · ");
 if (meta) appendText(roleRoot, "span", meta);
 }
 const profBtn = appendText(roleRoot, "button", "Proficiency +" + (profile.proficiency || 2));
 profBtn.type = "button";
 profBtn.className = "dashMetaBtn";
 profBtn.setAttribute("aria-label", "Proficiency bonus +" + (profile.proficiency || 2));
 profBtn.addEventListener("click", ev => {
 const pbInfo = proficiencyBonusBreakdown(profile, session);
 if (pbInfo.isStatblock) {
  showMathPopover(ev.currentTarget, "Proficiency Bonus", [
  ["Challenge Rating", "CR " + pbInfo.cr],
  ["Progression", "CR 0–4: +2 · CR 5–8: +3 · CR 9–12: +4 · CR 13–16: +5 · CR 17–20: +6 · CR 21+: +7 to +9"]
  ], "Added to proficient attacks, saving throws, skills, and power save DCs.", [], pbInfo.formulaSpec);
  return;
 }
 showMathPopover(ev.currentTarget, "Proficiency Bonus", [
  ["Progression", "L1–4: +2 · L5–8: +3 · L9–12: +4 · L13–16: +5 · L17–20: +6"]
 ], "Added to proficient weapon attacks, proficient skills & saving throws, and your power/maneuver save DCs.", [], pbInfo.formulaSpec);
 });
 const castNow = castingStats(profile, session);
 const _powAtkDiceCtx = () => {
 const info = resolveActivePowerAttackBonusDice(profile, session);
 const terms = (info.breakdown || []).map(b => {
  const rawD = String(b.die || b.dice || "").trim().replace(/^[+\u2212-]/, "");
  const sgn = (b.sign === "-" || b.sign === "\u2212") ? "\u2212" : "+";
  return rawD ? { label: b.label || "Bonus die", value: sgn + rawD, signed: true, ...(b.source ? { source: b.source } : {}) } : null;
 }).filter(Boolean);
 const fmt = val => (info.dice.length) ? formatToHitDisplay(val, info.dice) : signed(val);
 return { terms, fmt };
 };
 if (castNow?.hasForce) {
 const fAdj = Boolean(castNow.manualForceDC || castNow.manualForceAttack);
 const fLabel = (castNow.lightDC !== castNow.darkDC
  ? ("Force DC " + castNow.lightDC + "/" + castNow.darkDC)
  : ("Force DC " + castNow.forceDC)) + (fAdj ? " *" : "");
 const fBtn = appendText(roleRoot, "button", fLabel);
 fBtn.type = "button";
 fBtn.className = "dashMetaBtn" + (fAdj ? " is-adjusted" : "");
 fBtn.dataset.forceDcBtn = "1";
 fBtn.addEventListener("click", ev => {
  const prof = profile.proficiency || 2;
  const wisM = modifier(scores.Wisdom || 10);
  const chaM = modifier(scores.Charisma || 10);
  const splitForce = castNow.lightDC !== castNow.darkDC;
  const manFDC = Number(castNow.manualForceDC) || 0;
  const manFAtk = Number(castNow.manualForceAttack) || 0;
  const univPref = normalizeUniversalForceAbility(session?.universalForceAbility);
  const univCtx = resolveForceCastingContext(profile, session, { alignment: "Universal", casting: castNow });
  const univDC = univCtx?.dc ?? (castNow.universalForceDC || Math.max(castNow.lightDC || 0, castNow.darkDC || 0) || castNow.forceDC);
  const univAb = univCtx?.ability || castNow.forceAbility || "Wisdom / Charisma";
  const univAtk = Number.isFinite(univCtx?.attack) ? univCtx.attack : castNow.forceAttack;
  const { terms: fPowDiceTerms, fmt: fmtFAtk } = _powAtkDiceCtx();
  const _castingBonusTerms = list => (Array.isArray(list) ? list : [])
   .filter(b => b && Number.isFinite(Number(b.value)) && Number(b.value) !== 0)
   .map(b => ({ label: b.label || "Bonus", value: signed(Number(b.value)), signed: true, ...(b.source ? { source: b.source } : {}) }));
  const fDCBonus = Number(castNow.forceDCBonus) || 0;
  const fAtkBonus = Number(castNow.forceAttackBonus) || 0;
  const fDCBonusTerms = _castingBonusTerms(castNow.forceDCBonuses);
  const fAtkBonusTerms = _castingBonusTerms(castNow.forceAttackBonuses);
  const fDCBonusRule = fDCBonusTerms.length ? " + Bonuses" : "";
  const fAtkBonusRule = (fAtkBonusTerms.length || fPowDiceTerms.length) ? " + Bonuses" : "";
  const lightAbShort = (castNow.lightAbility || "Wisdom").slice(0, 3).toUpperCase();
  const darkAbShort = (castNow.darkAbility || "Charisma").slice(0, 3).toUpperCase();
  const forceAbShort = (castNow.forceAbility || "WIS").slice(0, 3).toUpperCase();
  const lightDCMod = castNow.lightDC - 8 - prof - fDCBonus - manFDC;
  const darkDCMod = castNow.darkDC - 8 - prof - fDCBonus - manFDC;
  const lightAtkMod = castNow.lightAttack - prof - fAtkBonus - manFAtk;
  const darkAtkMod = castNow.darkAttack - prof - fAtkBonus - manFAtk;
  const forceDCMod = castNow.forceDC - 8 - prof - fDCBonus - manFDC;
  const forceAtkMod = castNow.forceAttack - prof - fAtkBonus - manFAtk;
  const forceFormulas = splitForce ? [
  {
   label: "Light Side DC",
   rule: "8 + Proficiency + " + lightAbShort + fDCBonusRule + (manFDC ? " + Manual" : ""),
   terms: [{ value: "8", raw: true }, { label: "Proficiency", value: signed(prof), signed: true }, { label: lightAbShort, value: signed(lightDCMod), signed: true }, ...fDCBonusTerms, ...(manFDC ? [{ label: "Manual", value: signed(manFDC), signed: true }] : [])],
   total: "DC " + castNow.lightDC
  },
  {
   label: "Dark Side DC",
   rule: "8 + Proficiency + " + darkAbShort + fDCBonusRule + (manFDC ? " + Manual" : ""),
   terms: [{ value: "8", raw: true }, { label: "Proficiency", value: signed(prof), signed: true }, { label: darkAbShort, value: signed(darkDCMod), signed: true }, ...fDCBonusTerms, ...(manFDC ? [{ label: "Manual", value: signed(manFDC), signed: true }] : [])],
   total: "DC " + castNow.darkDC
  },
  {
   label: "Light Power Attack",
   rule: "Proficiency + " + lightAbShort + (manFAtk ? " + Manual" : "") + fAtkBonusRule,
   terms: [{ label: "Proficiency", value: signed(prof), signed: true }, { label: lightAbShort, value: signed(lightAtkMod), signed: true }, ...fAtkBonusTerms, ...(manFAtk ? [{ label: "Manual", value: signed(manFAtk), signed: true }] : []), ...fPowDiceTerms],
   total: fmtFAtk(castNow.lightAttack)
  },
  {
   label: "Dark Power Attack",
   rule: "Proficiency + " + darkAbShort + (manFAtk ? " + Manual" : "") + fAtkBonusRule,
   terms: [{ label: "Proficiency", value: signed(prof), signed: true }, { label: darkAbShort, value: signed(darkAtkMod), signed: true }, ...fAtkBonusTerms, ...(manFAtk ? [{ label: "Manual", value: signed(manFAtk), signed: true }] : []), ...fPowDiceTerms],
   total: fmtFAtk(castNow.darkAttack)
  }
  ] : [
  {
   label: "Save DC",
   rule: "8 + Proficiency + " + forceAbShort + fDCBonusRule + (manFDC ? " + Manual" : ""),
   terms: [
   { value: "8", raw: true },
   { label: "Proficiency", value: signed(prof), signed: true },
   { label: forceAbShort, value: signed(forceDCMod), signed: true },
   ...fDCBonusTerms,
   ...(manFDC ? [{ label: "Manual", value: signed(manFDC), signed: true }] : [])
   ],
   total: "DC " + castNow.forceDC
  },
  {
   label: "Power Attack",
   rule: "Proficiency + " + forceAbShort + (manFAtk ? " + Manual" : "") + fAtkBonusRule,
   terms: [
   { label: "Proficiency", value: signed(prof), signed: true },
   { label: forceAbShort, value: signed(forceAtkMod), signed: true },
   ...fAtkBonusTerms,
   ...(manFAtk ? [{ label: "Manual", value: signed(manFAtk), signed: true }] : []),
   ...fPowDiceTerms
   ],
   total: fmtFAtk(castNow.forceAttack)
  }
  ];
  const fTrig = ev.currentTarget;
  const forceNote = univPref
  ? ("Universal Force powers use " + univPref + " (selected). Light Side uses " + (castNow.lightAbility || "Wisdom") + "; Dark Side uses " + (castNow.darkAbility || "Charisma") + ".")
  : "Universal Force powers use whichever Forcecasting ability modifier is higher.";
  const renderUniversalForceChoice = !profile.isStatblock ? (pop => {
  const wrap = appendText(pop, "div", "");
  wrap.className = "forceAbilityChoiceRow";
  appendText(wrap, "div", "Universal Forcecasting Ability").className = "forceAbilityChoiceLabel";
  const group = appendText(wrap, "div", "");
  group.className = "abilityModeToggle";
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "Universal Forcecasting Ability");
  for (const [val, key, lbl] of [["", "auto", "Auto (Higher)"], ["Wisdom", "wisdom", "Wisdom"], ["Charisma", "charisma", "Charisma"]]) {
   const b = appendText(group, "button", lbl);
   b.type = "button";
   const isAct = univPref === val;
   b.className = "abilityModeBtn" + (isAct ? " is-active" : "");
   b.setAttribute("aria-pressed", String(isAct));
   b.dataset.universalForceOpt = key;
   b.addEventListener("click", evBtn => {
   evBtn.stopPropagation();
   if (univPref === val) return;
   update("Universal Forcecasting ability set to " + (val || "Auto (Higher)"), next => { next.universalForceAbility = val; });
   const nextTrig = document.querySelector("[data-force-dc-btn]");
   if (nextTrig) {
    closeMathPopover(false);
    nextTrig.click();
    document.querySelector('.mathPopover [data-universal-force-opt="' + key + '"]')?.focus({ preventScroll: true });
   }
   });
  }
  }) : null;
  showMathPopover(fTrig, "Forcecasting", [
  ["Universal DC", (splitForce || univPref) ? ("DC " + univDC + " (" + univAb + (univPref ? ", selected" : ", auto") + ")") : ""],
  ["Universal Attack", (splitForce || univPref) ? (fmtFAtk(univAtk) + " (" + univAb + ")") : ""],
  ["Ability", univAb],
  ["Max power level", castNow.maxForceLevel ? "Level " + castNow.maxForceLevel : "At-will"]
  ], forceNote, [
  { label: fAdj ? "Override *" : "Override", onClick: () => openCastingOverrideDialog("force", fTrig) }
  ], forceFormulas, renderUniversalForceChoice);
 });
 }
 if (castNow?.showTechDcBadge) {
 const tAdj = Boolean(castNow.manualTechDC || castNow.manualTechAttack);
 const tBtn = appendText(roleRoot, "button", "Tech DC " + castNow.techDC + (tAdj ? " *" : ""));
 tBtn.type = "button";
 tBtn.className = "dashMetaBtn" + (tAdj ? " is-adjusted" : "");
 tBtn.addEventListener("click", ev => {
  const prof = profile.proficiency || 2;
  const abName = (castNow.techAbility || "Intelligence").slice(0, 3).toUpperCase();
  const manTDC = Number(castNow.manualTechDC) || 0;
  const manTAtk = Number(castNow.manualTechAttack) || 0;
  const _castingBonusTerms = list => (Array.isArray(list) ? list : [])
   .filter(b => b && Number.isFinite(Number(b.value)) && Number(b.value) !== 0)
   .map(b => ({ label: b.label || "Bonus", value: signed(Number(b.value)), signed: true, ...(b.source ? { source: b.source } : {}) }));
  const tDCBonus = Number(castNow.techDCBonus) || 0;
  const tAtkBonus = Number(castNow.techAttackBonus) || 0;
  const tDCBonusTerms = _castingBonusTerms(castNow.techDCBonuses);
  const tAtkBonusTerms = _castingBonusTerms(castNow.techAttackBonuses);
  const tDCBonusRule = tDCBonusTerms.length ? " + Bonuses" : "";
  const castMod = castNow.techDC - 8 - prof - tDCBonus - manTDC;
  const castAtkMod = castNow.techAttack - prof - tAtkBonus - manTAtk;
  const { terms: tPowDiceTerms, fmt: fmtTAtk } = _powAtkDiceCtx();
  const tAtkBonusRule = (tAtkBonusTerms.length || tPowDiceTerms.length) ? " + Bonuses" : "";
  const tAtkTotal = fmtTAtk(castNow.techAttack);
  const tTrig = ev.currentTarget;
  showMathPopover(tTrig, "Techcasting", [
  ["Ability", castNow.techAbility || "Intelligence"],
  ["Max power level", castNow.maxTechLevel ? "Level " + castNow.maxTechLevel : "At-will"]
  ], "Tech powers use a wristpad (or class-granted tools for Engineers) as a focus and spend Tech Points (short rest).", [
  { label: tAdj ? "Override *" : "Override", onClick: () => openCastingOverrideDialog("tech", tTrig) }
  ], [
  {
   label: "Save DC",
   rule: "8 + Proficiency + " + abName + tDCBonusRule + (manTDC ? " + Manual" : ""),
   terms: [{ value: "8", raw: true }, { label: "Proficiency", value: signed(prof), signed: true }, { label: abName, value: signed(castMod), signed: true }, ...tDCBonusTerms, ...(manTDC ? [{ label: "Manual", value: signed(manTDC), signed: true }] : [])],
   total: "DC " + castNow.techDC
  },
  {
   label: "Power Attack",
   rule: "Proficiency + " + abName + (manTAtk ? " + Manual" : "") + tAtkBonusRule,
   terms: [{ label: "Proficiency", value: signed(prof), signed: true }, { label: abName, value: signed(castAtkMod), signed: true }, ...tAtkBonusTerms, ...(manTAtk ? [{ label: "Manual", value: signed(manTAtk), signed: true }] : []), ...tPowDiceTerms],
   total: tAtkTotal
  }
  ]);
 });
 }
 const focNow = focusStats(profile, session);
 if (focNow?.hasFocus) {
 const focAdj = Boolean(focNow.manualFocusDC || focNow.manualFocusAttack);
 const focusBtn = appendText(roleRoot, "button", "Focus DC " + focNow.focusDC + (focAdj ? " *" : ""));
 focusBtn.type = "button";
 focusBtn.className = "dashMetaBtn" + (focAdj ? " is-adjusted" : "");
 focusBtn.addEventListener("click", ev => {
  const prof = focNow.prof;
  const focusAb = focNow.ability;
  const focusFeatLink = createRuleLink("Focus", { kind: "classFeature", name: "Focus", className: "Monk" }, { profile, session });
  const focusOvTrait = (!["Wisdom", "Charisma"].includes(focusAb))
  ? (resolveDefenseEffects(profile, session).combatTraits || []).find(ct => ct.kind === "focusAbilityOverride" && ct.sourceObj)
  : null;
  const focusAbVal = (focusOvTrait)
  ? (() => { const sp = document.createElement("span"); sp.append(document.createTextNode(focusAb + " ("), createRuleLink(focusOvTrait.sourceObj.name || focusOvTrait.source || "Override", focusOvTrait.sourceObj, { profile, session }), document.createTextNode(")")); return sp; })()
  : focusAb;
  const focTrig = ev.currentTarget;
  const _fAct = _liveActor();
  const fLive = focusStats(_fAct.profile, _fAct.session);
  showMathPopover(focTrig, "Monk Focus", [
  ["Feature", focusFeatLink],
  ["Focus ability", focusAbVal],
  ["Focus Points", fLive.focusRemaining + " / " + fLive.focusMax + (fLive.manualFocusMax ? " *" : "") + (fLive.tempFocusMaxReduction ? (" (−" + fLive.tempFocusMaxReduction + " max)") : "")],
  ["Recharge", "Short or long rest (30 minutes of meditation)"]
  ], "Used for Monk focus features such as Stunning Strike and focus attacks.", [
  { label: focAdj ? "Override *" : "Override", onClick: () => openCastingOverrideDialog("focus", focTrig) }
  ], fLive.formulaSpecs);
 });
 }
 const supNow = !profile.isStatblock ? superiorityStats(profile, session) : null;
 const hasManeuverDomain = Boolean(supNow && (supNow.qty > 0 || supNow.knownCap > 0 || supNow.freeD4Max > 0 || supNow.splashFighterD4Max > 0 || (Array.isArray(session.maneuvers) && session.maneuvers.length > 0)));
 if (hasManeuverDomain) {
 const isSplashOnly = supNow.qty === 0 && supNow.splashFighterD4Max > 0;
 const mAdj = Boolean(supNow.manualManeuverDC);
 const mainDc = isSplashOnly ? supNow.splashFighterDC : supNow.generalDC;
 const mBtn = appendText(roleRoot, "button", "Maneuver DC " + mainDc + (mAdj ? " *" : ""));
 mBtn.type = "button";
 mBtn.className = "dashMetaBtn" + (mAdj ? " is-adjusted" : "");
 mBtn.addEventListener("click", ev => {
  const mTrig = ev.currentTarget;
  const _sAct = _liveActor();
  const sLive = superiorityStats(_sAct.profile, _sAct.session);
  const sLiveSplash = sLive.qty === 0 && sLive.splashFighterD4Max > 0;
  showMathPopover(mTrig, "Maneuvers & Superiority", [
  ["Superiority Dice", sLive.qty > 0 ? (sLive.remaining + " / " + sLive.qty + " " + sLive.size + (sLive.manualSuperiorityMax ? " *" : "")) : (sLive.splashFighterD4Max ? (sLive.splashFighterD4Max + " d4 (Splash)") : "—")],
  ["Maneuvers known", (_sAct.session.maneuvers || []).length + (sLive.knownCap ? (" / " + sLive.knownCap) : "")]
  ], "Physical maneuvers use Strength, Dexterity, or Constitution; Mental maneuvers use Intelligence, Wisdom, or Charisma; General maneuvers use your highest ability modifier.", [
  { label: mAdj ? "Override *" : "Override", onClick: () => openManeuverOverrideDialog(mTrig) }
  ], sLiveSplash ? sLive.splashFormulaSpecs : sLive.formulaSpecs);
 });
 }
 if (!profile.isStatblock) {
 const hasInsp = Boolean(session.inspiration);
 const inspBtn = document.createElement("button");
 inspBtn.type = "button";
 inspBtn.className = "dashMetaBtn inspirationBtn";
 inspBtn.setAttribute("aria-pressed", String(hasInsp));
 const inspPip = document.createElement("span");
 inspPip.className = "pip is-turn-pip" + (hasInsp ? " is-filled" : "");
 inspPip.dataset.turnPipSlot = "inspiration";
 inspPip.setAttribute("aria-hidden", "true");
 inspPip.append(makeTurnPipSvg("inspiration"));
 const inspLabel = document.createElement("span");
 inspLabel.textContent = hasInsp ? "Inspiration: On" : "Inspiration";
 inspBtn.append(inspPip, inspLabel);
 inspBtn.addEventListener("click", () => update(
  session.inspiration
  ? "Spent Inspiration"
  : "Gained Inspiration — spend for advantage on 1 attack, save, or check, or pass to an ally",
  next => { next.inspiration = !next.inspiration; }
 ));
 roleRoot.append(inspBtn);
 if (session.playerCombat?.active && getElementById("playerEconInspirationPip")) {
  renderPlayerInitiativeBar(profile, session);
 }
 }

 renderHealthBarOnly(profile, session, { maximum, updateSticky: false });

 const hasResistance = c.petrified || def.resistances.length > 0;
 const resBtn = getElementById("damageResisted");
 if (resBtn) {
 resBtn.hidden = !hasResistance;
 if (!hasResistance) resBtn.setAttribute("aria-pressed", "false");
 }
 const corrBtn = getElementById("damageCorroded");
 if (corrBtn) {
 corrBtn.hidden = !c.corroded;
 if (!c.corroded) corrBtn.setAttribute("aria-pressed", "false");
 else corrBtn.textContent = "Weapon (+" + c.corroded + ")";
 }
 const fanaticBtn = getElementById("fanaticTempBtn");
 if (fanaticBtn) {
 fanaticBtn.hidden = !traits.fanatic;
 fanaticBtn.disabled = c.dead;
 }

 renderDefensePills(getElementById("defense"), profile, session, {
 conditions: c,
 armor,
 traits,
 effMods,
 def,
 skipEncumbrance: Boolean(profile.isStatblock),
 getPassiveScores: () => ({ perception: passivePerc, investigation: passiveInv, insight: passiveIns })
 });

 getElementById("shortRest").disabled = c.dead;
 getElementById("longRest").disabled = c.dead;

 const form = getElementById("formData");
 form.replaceChildren();
 const list = appendText(form, "dl", "");
 list.className = "formStats";

 const spd = speedBreakdown(profile, session, c);
 const dexMod = effectiveModifier(profile, session, "Dexterity", c);
 const intMod = effectiveModifier(profile, session, "Intelligence", c);
 const initEff = resolveInitiativeEffects(profile, session);
 let initAbility = "Dexterity";
 let initOverrideSource = "";
 let effInitMod = dexMod;
 for (const ov of initEff.abilityOverrides || []) {
 const ab = String(ov.ability || "");
 const isForceAb = ab.toLowerCase() === "forcecasting";
 const resolvedAb = isForceAb ? (castingStats(profile, session).forceAbility || "Wisdom") : ab;
 const cand = isForceAb ? Math.max(effectiveModifier(profile, session, "Wisdom", c), effectiveModifier(profile, session, "Charisma", c)) : effectiveModifier(profile, session, resolvedAb, c);
 if (ov.mode === "replace" || cand > effInitMod) {
  effInitMod = cand;
  initAbility = resolvedAb;
  initOverrideSource = ov.source || "Feature";
 }
 }
 const ledByForceInit = (traits.isSentinel && !traits.alert && !initEff.proficiency) ? Math.floor((profile.proficiency || 2) / 2) : 0;
 const halfProfInit = ((traits.isSentinel || initEff.halfProficiency) && !traits.alert && !initEff.proficiency) ? Math.floor((profile.proficiency || 2) / 2) : 0;
 const effInitProf = (traits.alert || initEff.proficiency) ? profile.proficiency : halfProfInit;
 const effInitAbilityAdd = initEff.abilityAdds.reduce((sum, a) => sum + Math.max(Number.isFinite(a.minBonus) ? a.minBonus : -Infinity, modifier(scores[a.ability] || 10)), 0);
 const manualInitMod = Number(session.statModifiers?.initiative) || 0;
 const initBase = (profile.initiativeOverride ??
 (effInitMod + effInitProf + (profile.initiativeBonus || 0))) + (effMods.initiativeFlatBonus || 0) + (initEff.bonus || 0) + effInitAbilityAdd + manualInitMod;
 const initMode = checkMode(profile, session, initAbility, null, armor);
 if (effMods.initiativeAdv) {
 initMode.advantage = dedupeSources([initMode.advantage, "Active power"].filter(Boolean)).join(", ");
 }
 if (initEff.advantage) {
 const srcList = (initEff.advantageSources && initEff.advantageSources.length) ? initEff.advantageSources : ["Feature"];
 initMode.advantage = dedupeSources([initMode.advantage, ...srcList].filter(Boolean)).join(", ");
 }
 const percSkEff = resolveSkillEffects(profile, session, "Perception", "Wisdom", c);
 const invSkEff = resolveSkillEffects(profile, session, "Investigation", "Intelligence", c);
 const insSkEff = resolveSkillEffects(profile, session, "Insight", "Wisdom", c);
 const percPassiveBonus = percSkEff ? (percSkEff.passiveBonus || 0) : (traits.passiveBonus || 0);
 const invPassiveBonus = invSkEff ? (invSkEff.passiveBonus || 0) : (traits.passiveBonus || 0);
 const insPassiveBonus = insSkEff ? (insSkEff.passiveBonus || 0) : (traits.passiveBonus || 0);
 const manualPercMod = Number(session.statModifiers?.passivePerception) || 0;
 const manualInvMod = Number(session.statModifiers?.passiveInvestigation) || 0;
 const manualInsMod = Number(session.statModifiers?.passiveInsight) || 0;
 const ledByForcePerc = (!training.Perception && (traits.isSentinel || percSkEff?.halfProficiency)) ? Math.floor((profile.proficiency || 2) / 2) : 0;
 const ledByForceInv = (!training.Investigation && (traits.isSentinel || invSkEff?.halfProficiency)) ? Math.floor((profile.proficiency || 2) / 2) : 0;
 const ledByForceIns = (!training.Insight && (traits.isSentinel || insSkEff?.halfProficiency)) ? Math.floor((profile.proficiency || 2) / 2) : 0;
 const passivePerc = 10 + effectiveModifier(profile, session, "Wisdom", c) + (training.Perception || 0) * profile.proficiency + ledByForcePerc + percPassiveBonus + manualPercMod;
 const passiveInv = 10 + effectiveModifier(profile, session, "Intelligence", c) + (training.Investigation || 0) * profile.proficiency + ledByForceInv + invPassiveBonus + manualInvMod;
 const passiveIns = 10 + effectiveModifier(profile, session, "Wisdom", c) + (training.Insight || 0) * profile.proficiency + ledByForceIns + insPassiveBonus + manualInsMod;

 const speedNotes = [
 c.prone ? "Standing up from Prone costs half your speed." : "",
 ...(spd.notes || [])
 ].filter(Boolean).join("\n");

 const acFacts = () => {
 const { profile: p, session: s } = _liveActor();
 const a = armorStats(p, s);
 const armVal = a.armor?.name
  ? (createRuleLink(a.armor.name, { kind: "equipment", name: a.armor.name }, { profile: p, session: s }))
  : (a.unarmoredLabel
  ? createRuleLink(
   a.unarmoredLabel,
   a.unarmoredDefenseClass ? { kind: "classFeature", name: "Unarmored Defense", className: a.unarmoredDefenseClass } : a.unarmoredLabel,
   { profile: p, session: s }
   )
  : a.unarmoredLabel);
 const shVal = a.shield?.name
  ? (createRuleLink(a.shield.name, { kind: "equipment", name: a.shield.name }, { profile: p, session: s }))
  : "";
 const effVal = a.effectSources.length
  ? (_linkTextSources(a.effectSources.join(", "), p, s))
  : "";
 const propNotes = [];
 const defNotesNow = resolveContextualNotes(p, s, "defenses");
 for (const cn of defNotesNow) {
  if (cn.sourceKind === "property" || cn.sourceObj?.propertyKind === "armorProperty") {
  propNotes.push((cn.title || cn.source) + ": " + cn.text);
  }
 }
 const defTraitsNow = resolveDefenseEffects(p, s).combatTraits || [];
 for (const ct of defTraitsNow) {
  if (ct.sourceObj?.propertyKind === "armorProperty" && ct.note) {
  propNotes.push((ct.source || "Property") + ": " + ct.note);
  }
 }
 const itemAcVal = Array.isArray(a.itemACSources) && a.itemACSources.length
  ? a.itemACSources.map(src => src.label + " (" + signed(src.value) + ")").join(", ")
  : "";
 const shStatusVal = !a.shield ? ""
  : a.lightShieldSuppressed ? ("Suppressed (" + (a.lightShieldSuppressedReason || "Hand full") + ") · +0 AC")
  : a.shieldSizeBlocked ? (a.shieldSizeBlockedReason || "Blocked by size · +0 AC")
  : a.shieldAnchored ? "Anchored · +0 shield AC"
  : "";
 return [
  ["Armor", armVal],
  ["Shield", shVal],
  ["Shield status", shStatusVal],
  ["Item AC bonuses", itemAcVal],
  ["Active effects", effVal],
  ["Armor & shield traits", propNotes.length ? (_linkTextSources(propNotes.join(" · "), p, s)) : ""],
  ["Export adjustment", p.acBonus ? signed(p.acBonus) : ""],
  ["Export override", p.acOverride]
 ];
 };
 const speedFacts = () => {
 const { profile: p, session: s } = _liveActor();
 const cond = conditionState(s, p);
 const sp2 = speedBreakdown(p, s, cond);
 const baseSpeedOrigin = (p.isStatblock && p.statblock?.name) ? p.statblock.name : (p.species || "Base");
 return [
  ["Walking speed", sp2.live + " ft (base " + sp2.speciesBase + " ft · " + baseSpeedOrigin + ")"],
  ["Climbing speed", sp2.modes.climb ? sp2.modes.climb + " ft" : ""],
  ["Swimming speed", sp2.modes.swim ? sp2.modes.swim + " ft" : ""],
  ["Flying speed", sp2.modes.fly ? sp2.modes.fly + " ft" : ""],
  ["Burrowing speed", sp2.modes.burrow ? sp2.modes.burrow + " ft" : ""],
  ["Crawling speed", sp2.modes.crawl ? sp2.modes.crawl + " ft" : ""],
  ["Unarmored Movement", sp2.unarmoredBonus ? (() => {
  const umTxt = "+" + sp2.unarmoredBonus + " ft" + (((classLevelOf(p, "Monk")) >= 9) ? " (vertical surfaces & liquids)" : "");
  return createRuleLink(umTxt, { kind: "classFeature", name: "Unarmored Movement", className: "Monk" }, { profile: p, session: s });
  })() : ""],
  ["Feats", sp2.featSources.length ? (_linkTextSources(sp2.featSources.join(", "), p, s)) : ""],
  ["Active effects", sp2.effectSources.length ? (_linkTextSources(sp2.effectSources.join(", "), p, s)) : ""],
  ["Gear & trait modifiers", (() => {
  const nonZeroMults = (sp2.primitiveWalkMultiplierSources || []).filter(m => m.multiplier !== 0);
  const flatSources = sp2.primitiveWalkSources || [];
  if (!flatSources.length && !nonZeroMults.length) return "";
  if (nonZeroMults.length) {
   const wrap = document.createElement("span");
   let count = 0;
   for (const fs of flatSources) {
   if (count++ > 0) wrap.append(document.createTextNode(", "));
   const linked = _linkTextSources(fs, p, s);
   wrap.append(typeof linked === "string" ? document.createTextNode(linked) : linked);
   }
   for (const m of nonZeroMults) {
   if (count++ > 0) wrap.append(document.createTextNode(", "));
   const mText = m.multiplier === 0.5 ? "×½" : ("×" + m.multiplier);
   wrap.append(
    m.sourceObj ? createRuleLink(m.label, m.sourceObj, { profile: p, session: s }) : document.createTextNode(m.label),
    document.createTextNode(" (" + mText + ")")
   );
   }
   return wrap;
  }
  const parts = [...flatSources, ...nonZeroMults.map(m => m.label + " (" + (m.multiplier === 0.5 ? "×½" : ("×" + m.multiplier)) + ")")];
  return _linkTextSources(parts.join(", "), p, s);
  })()],
  ["Armor strength penalty", sp2.armorPenalty ? "−" + sp2.armorPenalty + " ft" : ""],
  ["Carrying weight", sp2.overloaded ? "Overloaded (0 ft)" : sp2.overCapacity ? "Over capacity (maximum 5 ft)" : sp2.heavilyEncumbered ? "Heavily encumbered (−20 ft, Disadvantage)" : sp2.encumbered ? "Encumbered (−10 ft)" : ""],
  ["Slowed levels", cond.slowed ? (cond.slowed === 4 ? "4 (0 ft, no speed bonuses)" : cond.slowed + " (−" + (sp2.slowedStep ? (cond.slowed * sp2.slowedStep) : [0, 15, 25, 30][cond.slowed]) + " ft)") : ""],
  ["Movement blocked", (() => {
  const condSrcs = (cond.speedZero && cond.speedZeroSources?.length) ? cond.speedZeroSources : [];
  const zeroMults = sp2.primitiveWalkMultiplier === 0 ? (sp2.primitiveWalkMultiplierSources || []).filter(m => m.multiplier === 0) : [];
  if (!condSrcs.length && !zeroMults.length) return "";
  if (zeroMults.length) {
   const wrap = document.createElement("span");
   let count = 0;
   for (const cs of condSrcs) {
   if (count++ > 0) wrap.append(document.createTextNode(", "));
   const linked = _linkTextSources(cs, p, s);
   wrap.append(typeof linked === "string" ? document.createTextNode(linked) : linked);
   }
   for (const zm of zeroMults) {
   if (count++ > 0) wrap.append(document.createTextNode(", "));
   wrap.append(
    zm.sourceObj ? createRuleLink(zm.label, zm.sourceObj, { profile: p, session: s }) : document.createTextNode(zm.label),
    document.createTextNode(" (0 ft)")
   );
   }
   return wrap;
  }
  const allBlocked = [...condSrcs, ...zeroMults.map(zm => zm.label + " (0 ft)")];
  return _linkTextSources(allBlocked.join(", "), p, s);
  })()],
  ["Terrain", sp2.notes?.some(n => /ignore difficult terrain/i.test(n)) ? (() => {
  const dtEntries = sp2.notes.filter(n => /ignore difficult terrain/i.test(n));
  if (dtEntries.length === 1 && /^Pathfinder:/i.test(dtEntries[0])) {
   const wrap = document.createElement("span");
   wrap.append(createRuleLink("Pathfinder", { kind: "classFeature", name: "Pathfinder", className: "Scout" }, { profile: p, session: s }), document.createTextNode(": ignore difficult terrain"));
   return wrap;
  }
  return _linkTextSources(dtEntries.join(" · "), p, s);
  })() : ""],
  ...(typeof _buildSpeedJumpFactRows === "function" ? _buildSpeedJumpFactRows(sp2, p, s) : []),
  ["Travel", (() => {
  const bgTravel = resolveContextualNotes(p, s, "defenses").filter(cn => cn.sourceKind === "background");
  if (!bgTravel.length) return "";
  const wrap = document.createElement("span");
  bgTravel.forEach((cn, idx) => {
   if (idx > 0) wrap.append(document.createTextNode(" · "));
   wrap.append(createRuleLink(cn.source || cn.title, { kind: "background", name: cn.source }, { profile: p, session: s }), document.createTextNode(" (" + cn.title + "): " + cn.text));
  });
  return wrap;
  })()]
 ];
 };
 const initFacts = () => {
 const { profile: p, session: s } = _liveActor();
 const lk = txt => (_linkTextSources(txt, p, s));
 const nonAlertProfSrcs = (initEff.proficiencySources || []).filter(ps => normalizeName(ps.label) !== "alert");
 return [
  ["Ability override", initOverrideSource ? lk(initOverrideSource + " (" + initAbility + ")") : ""],
  ["Active effects", effMods.initiativeFlatSources?.length ? lk(effMods.initiativeFlatSources.join(", ")) : ""],
  ["Power dice", initEff.dice?.length ? lk(initEff.dice.join(", ")) : ""],
  ["Features", initEff.notes?.length ? lk(initEff.notes.join("; ")) : ""],
  ["Alert", traits.hasAlertFeat ? (createRuleLink("Alert (Proficient)", { kind: "feat", name: "Alert" }, { profile: p, session: s })) : ""],
  ["Initiative proficiency", nonAlertProfSrcs.length ? (renderSourceLinks(nonAlertProfSrcs, { profile: p, session: s })) : ""],
  ["Initiative ½ proficiency", (!traits.alert && !initEff.proficiency && initEff.halfProficiencySources?.length) ? (renderSourceLinks(initEff.halfProficiencySources, { profile: p, session: s })) : ""],
  ["Led by the Force", ledByForceInit && !traits.alert && !initEff.proficiency ? (() => {
  const wrap = document.createElement("span");
  wrap.append(createRuleLink("Led by the Force", { kind: "classFeature", name: "Led by the Force", className: "Sentinel" }, { profile: p, session: s }), document.createTextNode(": ½ proficiency on ability checks"));
  return wrap;
  })() : ""],
  ["Advantage", lk(initMode.advantage)],
  ["Disadvantage", lk(initMode.disadvantage)]
 ];
 };
 const _ledByForceTrainingVal = (rankVal, halfVal) => {
 if (rankVal) return rankVal === 2 ? "Expertise" : "Proficient";
 if (!halfVal) return "Not proficient";
 if (!traits.isSentinel) return "Half proficiency";
 const { profile: p, session: s } = _liveActor();
 const wrap = document.createElement("span");
 wrap.append(document.createTextNode("Half proficiency ("), createRuleLink("Led by the Force", { kind: "classFeature", name: "Led by the Force", className: "Sentinel" }, { profile: p, session: s }), document.createTextNode(")"));
 return wrap;
 };
 const percFacts = () => [
 ["Training", _ledByForceTrainingVal(training.Perception, ledByForcePerc)],
 ["Passive bonus", percPassiveBonus ? signed(percPassiveBonus) : ""]
 ];
 const invFacts = () => [
 ["Training", _ledByForceTrainingVal(training.Investigation, ledByForceInv)],
 ["Passive bonus", invPassiveBonus ? signed(invPassiveBonus) : ""]
 ];
 const insFacts = () => [
 ["Training", _ledByForceTrainingVal(training.Insight, ledByForceIns)],
 ["Passive bonus", insPassiveBonus ? signed(insPassiveBonus) : ""]
 ];

 const acFormula = () => { const { profile: p, session: s } = _liveActor(); return armorStats(p, s).formulaSpec; };
 const speedFormula = () => { const { profile: p, session: s } = _liveActor(); return speedBreakdown(p, s, conditionState(s, p)).formulaSpec; };
 const initFormula = () => { const { profile: p, session: s } = _liveActor(); return initiativeBreakdown(p, s, conditionState(s, p)).formulaSpec; };
 const passiveFormula = (skillName) => () => { const { profile: p, session: s } = _liveActor(); return passiveScoreBreakdown(p, s, skillName, conditionState(s, p)).formulaSpec; };

 const statItems = [
 { label: "AC", value: ac, statKey: "ac", title: "Armor Class", getFacts: acFacts, getFormula: acFormula, note: "" },
 { label: "Speed", value: spd.live + " ft", statKey: "speed", step: 5, unit: " ft", title: "Speed & movement", getFacts: speedFacts, getFormula: speedFormula, note: speedNotes, renderExtraActions: (host, sync) => {
  if (typeof _renderSpeedDropProneAction === "function") return _renderSpeedDropProneAction(host, sync, () => _liveActor().session, () => _liveActor().profile);
  ensurePlaySurfaceLoaded().then(sync).catch(() => {});
 } },
 { label: "Initiative", value: (initEff.dice?.length) ? formatToHitDisplay(initBase, initEff.dice.map(d => String(d).split(" ")[0]).filter(Boolean)) : signed(initBase), statKey: "initiative", title: "Initiative", getFacts: initFacts, getFormula: initFormula, note: traits.hasAlertFeat ? "Alert: You cannot be surprised while conscious." : "", badgeMode: initMode },
 {
  label: "Size",
  value: (session.sizeOverride || (profile.isStatblock && profile.statblock?.size) || sp?.size || profile.size || "Medium") + (session.sizeOverride ? " *" : ""),
  isSize: true,
  title: "Creature Size"
 },
 { label: "Passive Perception", value: passivePerc, statKey: "passivePerception", title: "Passive Perception", getFacts: percFacts, getFormula: passiveFormula("Perception"), note: "" },
 { label: "Passive Investigation", value: passiveInv, statKey: "passiveInvestigation", title: "Passive Investigation", getFacts: invFacts, getFormula: passiveFormula("Investigation"), note: "" },
 { label: "Passive Insight", value: passiveIns, statKey: "passiveInsight", title: "Passive Insight", getFacts: insFacts, getFormula: passiveFormula("Insight"), note: "" }
 ];

 const speedSub = speedTileSubtext(spd, c);
 for (const item of statItems) {
 const isAdjusted = item.isSize
  ? Boolean(session.sizeOverride)
  : Boolean(
   (item.statKey && (hasAdjustedStat(profile, session, item.statKey))) ||
   (item.statKey === "ac" && armor.itemACBonus)
  );
 const pair = appendText(list, "div", "");
 if (isAdjusted) pair.className = "is-adjusted";
 const dtEl = appendText(pair, "dt", item.label);
 if (item.statKey === "ac") {
  prependUiIcon(dtEl, "shieldAc", { className: "swUiIcon--stat", hostClass: "has-ui-icon" });
 }
 const description = appendText(pair, "dd", "");
 if (item.statKey || item.isSize) {
  const wrap = appendText(description, "span", "");
  wrap.className = "statRowInline";
  const valBtn = appendText(wrap, "button", String(item.value));
  valBtn.type = "button";
  valBtn.className = "detailName" + (isAdjusted ? " is-adjusted" : "");
  valBtn.setAttribute("aria-label", item.label + " " + item.value + (isAdjusted ? " (adjusted)" : "") + ". Inspect formula or adjust " + item.label + ".");
  if (isAdjusted) {
  const mark = appendText(valBtn, "span", "*");
  mark.className = "adjustedMark";
  mark.setAttribute("aria-hidden", "true");
  }
  if (item.badgeMode) displayRollBadge(valBtn, item.badgeMode.advantage, item.badgeMode.disadvantage);
  valBtn.addEventListener("click", ev => {
  if (item.isSize) return openSizeOverrideModal(ev.currentTarget);
  openStatModifierModal({
   title: item.title,
   statKey: item.statKey,
   step: item.step || 1,
   unit: item.unit || "",
   getFacts: item.getFacts,
   getFormula: item.getFormula,
   noteText: item.note,
   renderExtraActions: item.renderExtraActions,
   trigger: ev.currentTarget
  });
  });
 } else {
  description.textContent = String(item.value);
 }
 if (item.label === "Speed" && speedSub) {
  appendText(description, "small", speedSub).className = "statSub";
 }
 }

 const abRoot = getElementById("abilityScores");
 if (abRoot) {
 const abDisplayMode = getAbilityDisplayMode();
 const isScoreFirst = abDisplayMode === "score-first";
 abRoot.dataset.displayMode = abDisplayMode;
 const modModeBtn = getElementById("abilityModeModBtn");
 const scoreModeBtn = getElementById("abilityModeScoreBtn");
 for (const btn of [modModeBtn, scoreModeBtn]) {
  if (!btn) continue;
  const btnMode = btn.dataset.abilityMode === "score-first" ? "score-first" : "mod-first";
  const active = btnMode === abDisplayMode;
  btn.setAttribute("aria-pressed", active ? "true" : "false");
  btn.classList.toggle("is-active", active);
  if (!btn.dataset.abilityModeBound) {
  btn.dataset.abilityModeBound = "1";
  btn.addEventListener("click", () => {
   setAbilityDisplayMode(btnMode);
  });
  }
 }
 abRoot.replaceChildren();
 for (const ability of abilities) {
  const val = scores[ability];
  const m = modifier(val);
  const manualAdj = (Number(session.statModifiers?.["ability:" + ability]) || 0) + (Number(session.abilityAdjustments?.[ability]) || 0);
  const abAdjusted = hasAdjustedStat(profile, session, "ability:" + ability);
  const abFacts = () => {
  const { profile: p, session: s } = _liveActor();
  const baseVal = (p.baseScores || p.scores || {})[ability] || 10;
  const live = effectiveScores(p, s)[ability];
  const featSrc = (s.feats || [])
   .filter(f => {
   const rule = featRule(f.name);
   const chosen = f.abilityChoice || (rule?.attributes?.length === 1 ? rule.attributes[0] : "");
   return chosen === ability || (rule?.choiceSpec?.kind === "savingThrow" && f.choice === ability);
   })
   .map(f => f.name + " (+1)");
  const adj = (Number(s.statModifiers?.["ability:" + ability]) || 0) + (Number(s.abilityAdjustments?.[ability]) || 0);
  const featVal = featSrc.length
   ? renderSourceLinks(featSrc.map(fs => { const nm = fs.replace(/\s*\(\+1\)$/, ""); return { label: nm, source: { kind: "feat", name: nm }, suffix: " (+1)" }; }), { profile: p, session: s })
   : featSrc.join(", ");
  let rerollVal = "";
  if (typeof formatRerollRuleLabel === "function") {
   const abRerolls = collectCharacterEffects(p, s).filter(ef =>
   ef && ef.type === "rerollRule" &&
   (ef.scope === "d20" || ef.scope === "ability" || (ef.scope === "skill" && Array.isArray(ef.abilities) && ef.abilities.some(a => normalizeName(a) === normalizeName(ability)))) &&
   (!Array.isArray(ef.abilities) || !ef.abilities.length || ef.abilities.some(a => normalizeName(a) === normalizeName(ability)))
   );
   if (abRerolls.length) {
   const wrap = document.createElement("span");
   abRerolls.forEach((rr, idx) => {
    if (idx > 0) wrap.append(document.createTextNode(" · "));
    const src = resolveRerollRuleSource(rr, p);
    const txt = formatRerollRuleLabel(rr, p, s, { scopeWord: ability + " check", stripTraitName: src.strippedTraitName });
    if (src.sourceObj) {
    wrap.append(createRuleLink(src.label, src.sourceObj, { profile: p, session: s }), document.createTextNode(": " + txt));
    } else {
    wrap.append(document.createTextNode(src.label + ": " + txt));
    }
   });
   rerollVal = wrap;
   }
  }
  return [
   ["Feat bonuses", featVal],
   ["Roll rules", rerollVal]
  ];
  };
  const abFormula = () => { const { profile: p, session: s } = _liveActor(); return abilityScoreBreakdown(p, s, ability).formulaSpec; };
  const abGov = { Strength: "Melee attacks, Athletics, carrying capacity", Dexterity: "AC, initiative, ranged & finesse attacks, Stealth", Constitution: "Hit points, concentration saves, physical endurance", Intelligence: "Techcasting, Investigation, Lore, Nature, Technology", Wisdom: "Forcecasting, Perception, Insight, Medicine, Survival", Charisma: "Forcecasting, Deception, Intimidation, Performance, Persuasion" };
  const rowWrap = appendText(abRoot, "div", ""); rowWrap.className = "abilityRowWrap";
  const rowBtn = appendText(rowWrap, "button", ""); rowBtn.type = "button";
  rowBtn.className = "abilityRow" + (abAdjusted ? " is-adjusted" : "") + (isScoreFirst ? " is-score-first" : "");
  rowBtn.setAttribute("aria-haspopup", "dialog");
  rowBtn.setAttribute("aria-label", (isScoreFirst ? (ability + " score " + val + ", modifier " + signed(m)) : (ability + " " + signed(m) + ", score " + val)) + (abAdjusted ? " (adjusted)" : "") + ". Roll check or adjust.");
  const main = appendText(rowBtn, "span", ""); main.className = "abilityRowMain";
  appendText(main, "span", ability).className = "abilityRowName";
  appendText(main, "small", abGov[ability] || "").className = "abilityRowGoverns";
  const readout = appendText(rowBtn, "span", ""); readout.className = "abilityRowReadout";
  const pri = appendText(readout, "strong", isScoreFirst ? String(val) : signed(m));
  pri.className = isScoreFirst ? "abilityRowScore" : "abilityRowMod";
  if (abAdjusted) { const mk = appendText(pri, "span", "*"); mk.className = "adjustedMark"; mk.setAttribute("aria-hidden", "true"); }
  const sec = appendText(readout, "span", isScoreFirst ? ("Mod " + signed(m) + (manualAdj ? " (Score " + signed(manualAdj) + ")" : "")) : ("Score " + val + (manualAdj ? " (" + signed(manualAdj) + ")" : "")));
  sec.className = isScoreFirst ? "abilityRowMod" : "abilityRowScore";
  const abRollCue = appendText(rowBtn, "span", ""); abRollCue.className = "saveRollCue"; abRollCue.setAttribute("aria-hidden", "true"); abRollCue.append(makeD20CueSvg(), document.createTextNode("Roll"));
  rowBtn.addEventListener("click", ev => openCheckRollModal({ kind: "ability", ability }, { profile, session, surfaceCtx: _activeSurf, trigger: ev.currentTarget, statKey: "ability:" + ability, adjustTitle: ability + " score", getFacts: abFacts, getFormula: abFormula }));
 }
 }

 const saves = getElementById("saves");
 saves.replaceChildren();
 for (const ability of abilities) {
 const st = savingThrowTotal(profile, session, ability, c, effMods);
 const bonus = st.total;
 const mode = saveMode(profile, session, ability, armor);
 const saveFacts = () => {
  const { profile: p, session: s } = _liveActor();
  const cond2 = conditionState(s, p);
  const em2 = activeEffectModifiers(p, s);
  const st2 = savingThrowTotal(p, s, ability, cond2, em2);
  const m2 = saveMode(p, s, ability, armorStats(p, s));
  let saveFloorVal = "";
  if (m2.rollFloor > 0) {
  if (m2.rollFloorSource) {
   const wrap = document.createElement("span");
   wrap.append(document.createTextNode(m2.rollFloor + " ("), createRuleLink(m2.rollFloorSource, m2.rollFloorSource, { profile: p, session: s }), document.createTextNode(")"));
   saveFloorVal = wrap;
  } else {
   saveFloorVal = m2.rollFloorSource ? (m2.rollFloor + " (" + m2.rollFloorSource + ")") : String(m2.rollFloor);
  }
  }
  return [
  ["Ability override", st2.substitutedFrom ? (_linkTextSources("Uses " + st2.substitutedFrom, p, s)) : ""],
  ["Modifier rule", st2.rigidNote ? (_linkTextSources(st2.rigidNote, p, s)) : ""],
  ["Training", st2.saveRank === 2 ? "Expertise" : st2.saveRank === 1 ? "Proficient" : "Not proficient"],
  ["Routine bonus", st2.adaptBonus > 0 ? (() => {
   if (typeof createRuleLink === "function") {
   const wrap = document.createElement("span");
   wrap.append(createRuleLink("Adaptability Routine", { kind: "classOption", name: "Adaptability Routine" }, { profile: p, session: s }), document.createTextNode(" (" + signed(st2.adaptBonus) + ", ½ proficiency)"));
   return wrap;
   }
   return "Adaptability Routine (" + signed(st2.adaptBonus) + ", ½ proficiency)";
  })() : ""],
  ["Item save bonuses", Array.isArray(st2.itemSaveSources) && st2.itemSaveSources.length ? st2.itemSaveSources.map(src => src.label + " (" + signed(src.value) + ")").join(", ") : ""],
  ["Minimum d20 roll", saveFloorVal],
  ["Advantage", _linkTextSources(m2.advantage, p, s)],
  ["Disadvantage", _linkTextSources(m2.disadvantage, p, s)],
  ["Condition", m2.automatic ? "Automatically fails as a natural 1." : (() => {
   const raw = String(m2.conditional || "").trim();
   if (!raw) return "";
   if (typeof document === "undefined") return raw;
   const sentences = raw.split(/\.\s+(?=[A-Z])/).map(s => s.trim()).filter(Boolean);
   if (sentences.length <= 1) return _linkTextSources(raw, p, s);
   const wrap = document.createElement("span");
   sentences.forEach((sent, idx) => {
   if (idx > 0) wrap.append(document.createTextNode(". "));
   const linked = _linkTextSources(sent, p, s);
   wrap.append(typeof linked === "string" ? document.createTextNode(linked) : linked);
   });
   return wrap;
  })()]
  ];
 };
 const isSaveAdjusted = Boolean(st.manualMod || st.itemSaveBonus || st.importTweakBonus || (st.importTweakOverride !== null && st.importTweakOverride !== undefined));
 const cell = appendText(saves, "div", "");
 cell.className = "stat statRowInline" + (st.saveRank === 2 ? " is-expertise" : st.saveRank === 1 ? " is-proficient" : "") + (isSaveAdjusted ? " is-adjusted" : "");
 const label = appendText(cell, "button", "");
 const saveBonusDisplay = st.displayTotal || (formatToHitDisplay(bonus, st.saveBonusDice));
 const mainSpan = appendText(label, "span", ability.slice(0, 3).toUpperCase() + " " + (mode.automatic ? "Fails" : saveBonusDisplay));
 mainSpan.className = "saveLabelMain";
 if (isSaveAdjusted) {
  const mark = appendText(mainSpan, "span", "*");
  mark.className = "adjustedMark";
  mark.setAttribute("aria-hidden", "true");
 }
 if (st.saveRank) {
  const tag = appendText(mainSpan, "small", st.saveRank === 2 ? "E" : "P");
  tag.className = "saveProfTag" + (st.saveRank === 2 ? " is-exp" : "");
 }
 const saveFormula = () => { const { profile: p, session: s } = _liveActor(); const cond2 = conditionState(s, p); return savingThrowTotal(p, s, ability, cond2, activeEffectModifiers(p, s)).formulaSpec; };
 label.type = "button";
 label.className = "detailName" + (isSaveAdjusted ? " is-adjusted" : "");
 label.setAttribute("aria-label", ability + " save " + (mode.automatic ? "automatically fails" : saveBonusDisplay) + (isSaveAdjusted ? " (adjusted)" : "") + ". Roll saving throw, inspect modifiers, or adjust.");
 const tileRight = appendText(label, "span", "");
 tileRight.className = "saveTileRight";
 if (!mode.automatic) displayRollBadge(tileRight, mode.advantage, mode.disadvantage, mode.badgeConditional !== undefined ? mode.badgeConditional : mode.conditional);
 const rollCue = appendText(tileRight, "span", "");
 rollCue.className = "saveRollCue";
 rollCue.setAttribute("aria-hidden", "true");
 rollCue.append(makeD20CueSvg(), document.createTextNode("Roll"));
 if (!mode.automatic && mode.rollFloor > 0) {
  const sf = appendText(mainSpan, "small", "min " + mode.rollFloor);
  sf.className = "saveFloorPill";
 }
 label.addEventListener("click", ev => {
  openSaveRollModal(ability, {
    trigger: ev.currentTarget,
    surfaceCtx: _activeSurf,
    profile,
    session,
    getFacts: saveFacts,
    getFormula: saveFormula
   });
   return;
  openStatModifierModal({
   title: ability + " saving throw",
   statKey: "save:" + ability,
   step: 1,
   getFacts: saveFacts,
   getFormula: saveFormula,
   trigger: ev.currentTarget
  });
 });
 }
 const saveStrip = getElementById("saveSituationalStrip");
 if (saveStrip) {
 renderSituationalStrip(saveStrip, resolveBroadSaveModifiers(profile, session), profile, session);
 }

 const sticky = !_activeSurf ? getElementById("stickyState") : null;
 if (!sticky) return;
 sticky.replaceChildren();
 appendText(sticky, "span", profile.name).className = "stickyForm";
 const hpLink = appendText(sticky, "a", "HP " + session.hp + "/" + maximum + (session.temp ? " (+" + session.temp + ")" : ""));
 hpLink.href = "#dashboard";
 hpLink.className = "stickyMetric";
 const acLink = appendText(sticky, "a", "AC " + ac);
 acLink.href = "#dashboard";
 appendText(sticky, "a", "Actions").href = "#action-economy";
 appendText(sticky, "a", "Effects " + effectCount).href = "#activeStatus";
}


function renderStatImportTweaksSection(container, statKey, onAfterRemove = null) {
 if (!container) return;
 container.replaceChildren();
 const pNow = app?.character?.profile;
 const sNow = app?.character?.session;
 if (!pNow || !sNow || pNow.isStatblock || !statKey) return;
 const twDelta = resolveImportTweakStatDelta(pNow, sNow, statKey);
 if (!twDelta.hasActive || !twDelta.tweaks.length) return;
 const sec = appendText(container, "div", "");
 sec.className = "statModImportSection";
 appendText(sec, "div", "Imported website modifier" + (twDelta.tweaks.length > 1 ? "s" : "")).className = "statModImportTitle";
 for (const tw of twDelta.tweaks) {
 const row = appendText(sec, "div", "");
 row.className = "statModImportRow";
 row.dataset.importTweakId = tw.id;
 const info = appendText(row, "div", "");
 info.className = "statModImportInfo";
 const line = appendText(info, "div", "");
 line.className = "statModImportLabelLine";
 appendText(line, "strong", tw.label || tw.target || tw.id);
 const tag = appendText(line, "span", tw.status === "kept" ? "Kept" : "Pending");
 tag.className = "statModImportTag" + (tw.status === "kept" ? " is-kept" : " is-pending");
 if (tw.matchSummary) appendText(info, "p", tw.matchSummary).className = "muted statModImportSummary";
 const rmBtn = appendText(row, "button", "Remove");
 rmBtn.type = "button";
 rmBtn.className = "danger";
 rmBtn.dataset.removeImportTweak = tw.id;
 rmBtn.addEventListener("click", () => {
  update("Removed imported tweak: " + (tw.label || tw.target || tw.id), next => {
  setImportTweakStatus(app.character.profile, next, tw.id, "removed");
  });
  if (typeof onAfterRemove === "function") onAfterRemove();
 });
 }
}

function renderStatModifierControls(container, { title, statKey, step = 1, unit = "", getMod = null, onAdjust = null, onReset = null, onAfterChange = null }) {
 const modHeader = appendText(container, "div", "");
 modHeader.className = "statModHeader";
 appendText(modHeader, "span", "Manual modifier").className = "muted";
 const modValue = appendText(modHeader, "b", "0");

 const ctrl = appendText(container, "div", "");
 ctrl.className = "statModControls";
 const bigStep = step * 5;
 const deltas = [-bigStep, -step, step, bigStep];
 const syncControls = () => {
 let totalMod = 0;
 if (typeof getMod === "function") {
  totalMod = Number(getMod()) || 0;
 } else {
  const s = app?.character?.session;
  const curMod = Number(s?.statModifiers?.[statKey]) || 0;
  const legacyAb = statKey && statKey.startsWith("ability:") ? (Number(s?.abilityAdjustments?.[statKey.slice("ability:".length)]) || 0) : 0;
  totalMod = curMod + legacyAb;
 }
 modValue.textContent = (totalMod === 0 ? "0" : signed(totalMod)) + unit;
 resetBtn.disabled = totalMod === 0;
 };
 deltas.forEach(delta => {
 const b = appendText(ctrl, "button", (delta > 0 ? "+" + delta : "−" + Math.abs(delta)) + unit);
 b.type = "button";
 b.addEventListener("click", () => {
  if (typeof onAdjust === "function") {
  onAdjust(delta);
  } else {
  update("Adjusted " + title + " (" + signed(delta) + unit + ")", next => {
   next.statModifiers = next.statModifiers || {};
   next.statModifiers[statKey] = (Number(next.statModifiers[statKey]) || 0) + delta;
   if (next.statModifiers[statKey] === 0) delete next.statModifiers[statKey];
  });
  }
  if (typeof onAfterChange === "function") onAfterChange();
  else syncControls();
 });
 });
 const resetBtn = appendText(ctrl, "button", "Reset");
 resetBtn.type = "button";
 resetBtn.addEventListener("click", () => {
 if (typeof onReset === "function") {
  onReset();
 } else {
  update("Reset " + title + " modifier", next => {
  if (next.statModifiers) delete next.statModifiers[statKey];
  if (statKey && statKey.startsWith("ability:") && next.abilityAdjustments) {
   delete next.abilityAdjustments[statKey.slice("ability:".length)];
  }
  });
 }
 if (typeof onAfterChange === "function") onAfterChange();
 else syncControls();
 });
 return { sync: syncControls };
}

function openStatModifierModal({ title, statKey, step = 1, unit = "", getFacts = null, getFormula = null, noteText = "", trigger = null, getMod = null, onAdjust = null, onReset = null, renderExtraActions = null }) {
 const actor = typeof resolvePlaySurfaceActor === "function" ? resolvePlaySurfaceActor() : (app?.character ? { profile: app.character.profile, session: app.character.session, surface: null } : null);
 if (!actor) return;
 const allowOverride = !actor.surface || Boolean(actor.surface.hostAdapter?.allowStatOverride);
 const { dialog, form, body, cancel, confirm } = createModalFrame(title, trigger, { size: "compact" });
 cancel.hidden = true;
 confirm.textContent = "Done";

 const factsWrap = appendText(body, "div", "");
 const importTweaksWrap = appendText(body, "div", "");
 const extraWrap = appendText(body, "div", "");
 let modCtrl = null;
 const sync = () => {
 factsWrap.replaceChildren();
 extraWrap.replaceChildren();
 if (allowOverride) renderStatImportTweaksSection(importTweaksWrap, statKey, sync);
 if (modCtrl) modCtrl.sync();
 if (getFormula) {
  renderFormulaBanner(factsWrap, getFormula());
 }
 if (getFacts) {
  renderFactGrid(factsWrap, getFacts(), { compact: true });
 }
 if (renderExtraActions) {
  renderExtraActions(extraWrap, sync);
 }
 };
 if (allowOverride) {
 modCtrl = renderStatModifierControls(body, { title, statKey, step, unit, getMod, onAdjust, onReset, onAfterChange: sync });
 }

 if (noteText) {
 appendText(body, "p", noteText).className = "muted";
 }

 sync();
 form.addEventListener("submit", e => { e.preventDefault(); dialog.close(); });
 dialog.showModal();
}

function openSaveRollModal(ability, opts = {}) {
 if (typeof openSaveRollModalImpl === "function" && (typeof projectSaveRollMath === "function")) {
  return openSaveRollModalImpl(ability, opts);
 }
 const loadAll = () => Promise.all([
  ensurePlaySurfaceLoaded(),
  ensureTurnEconomyLoaded()
 ]);
 loadAll().then(() => {
  if (typeof openSaveRollModalImpl === "function") openSaveRollModalImpl(ability, opts);
 }).catch(() => {});
 return null;
}
function openCheckRollModal(target, opts = {}) {
 if (typeof openCheckRollModalImpl === "function" && (typeof projectCheckRollMath === "function")) {
  return openCheckRollModalImpl(target, opts);
 }
 Promise.all([
  ensurePlaySurfaceLoaded(),
  ensureTurnEconomyLoaded()
 ]).then(() => {
  if (typeof openCheckRollModalImpl === "function") openCheckRollModalImpl(target, opts);
 }).catch(() => {});
 return null;
}

/* ============================================================================
   Lazy-Load Stubs for Cold Character Info, Binder & Override Dialogs (M8p.45a0)
   ============================================================================ */
function _callPlaySurfaceLazy(implName, ...args) {
 const fn = globalThis[implName];
 if (typeof fn === "function") return fn(...args);
 if (typeof ensurePlaySurfaceLoaded === "function") {
  return ensurePlaySurfaceLoaded().then(() => (typeof globalThis[implName] === "function" ? globalThis[implName](...args) : null));
 }
 return null;
}

function showCharacterInfo() {
 return _callPlaySurfaceLazy("showCharacterInfoImpl");
}

function renderBinderCharacterPages(profile, session) {
 if (typeof renderBinderCharacterPagesImpl === "function") {
  return renderBinderCharacterPagesImpl(profile, session);
 }
 if (typeof ensurePlaySurfaceLoaded === "function") {
  return ensurePlaySurfaceLoaded().then(() => {
   if (typeof renderBinderCharacterPagesImpl === "function" && (!app?.character || app.character.profile === profile)) {
    return renderBinderCharacterPagesImpl(profile, session);
   }
   return null;
  });
 }
 return null;
}

function openFanaticTempDialog(trigger) {
 return _callPlaySurfaceLazy("openFanaticTempDialogImpl", trigger);
}

function openSizeOverrideModal(trigger) {
 return _callPlaySurfaceLazy("openSizeOverrideModalImpl", trigger);
}

function openCastingOverrideDialog(kind, triggerEl) {
 return _callPlaySurfaceLazy("openCastingOverrideDialogImpl", kind, triggerEl);
}

function openManeuverOverrideDialog(triggerEl) {
 return _callPlaySurfaceLazy("openManeuverOverrideDialogImpl", triggerEl);
}

function openResourceMaxOverrideDialog(resId, triggerEl) {
 return _callPlaySurfaceLazy("openResourceMaxOverrideDialogImpl", resId, triggerEl);
}

/* ============================================================================
 Shared Actor-Agnostic Portrait Framing & Pan/Zoom Modal (Passes 6U.6a, M7u.10, M8p.40a0)
 ============================================================================ */
function openPortraitModal(trigger = null, targetOpts = null) {
 const isDraft = targetOpts?.actorType === "creator-draft" || targetOpts?.draftMode === true;
 if (!isDraft && isActorBuildLocked()) return;
 if (typeof openPortraitModalImpl === "function") return openPortraitModalImpl(trigger, targetOpts);
 if (typeof ensurePlaySurfaceLoaded === "function") {
  return ensurePlaySurfaceLoaded().then(() => (typeof openPortraitModalImpl === "function" ? openPortraitModalImpl(trigger, targetOpts) : null));
 }
 return null;
}
