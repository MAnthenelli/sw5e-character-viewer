/* ============================================================================
   Phase 5.3 + Pass 5R.70b: Lazy-Loaded Statblock Picker & N-Level Tree Browser
   Progressive N-level hierarchical tree navigation & breadcrumbs over the
   458-entry unified statblock catalog (catalogs/statblocks.js), loaded
   strictly on demand via loadLazyScript() and precached in sw.js for offline
   PWA play. Zero hardcoded monster/rule-element names; zero runtime prose
   regex scraping; full sourcebook names only; pure, null-safe tree/filter/sort
   helpers.
   ============================================================================ */

const SB_BROWSER_PAGE_SIZE = 40;

const SB_ENCOUNTER_FORM_ORDER = Object.freeze([
  "Humanoids",
  "Droids",
  "Beasts and Monstrosities",
  "Vehicles and Emplacements",
  "Units and Swarms",
  "Force Manifestations"
]);

const SB_CR_VALUES = Object.freeze([
  { cr: "0", numeric: 0 },
  { cr: "1/8", numeric: 0.125 },
  { cr: "1/4", numeric: 0.25 },
  { cr: "1/2", numeric: 0.5 },
  ...Array.from({ length: 30 }, (_, i) => ({ cr: String(i + 1), numeric: i + 1 }))
]);

const SB_ABILITY_KEYS = Object.freeze([
  ["Strength", "STR"],
  ["Dexterity", "DEX"],
  ["Constitution", "CON"],
  ["Intelligence", "INT"],
  ["Wisdom", "WIS"],
  ["Charisma", "CHA"]
]);

function normalizeStatblockCreatureType(rawType, encounterForm = "") {
  const low = String(rawType || "").trim().toLowerCase();
  if (!low) {
    if (encounterForm === "Humanoids") return "Humanoid";
    if (encounterForm === "Droids") return "Droid";
    if (encounterForm === "Units and Swarms") return "Swarm";
    if (encounterForm === "Vehicles and Emplacements") return "Construct";
    if (encounterForm === "Force Manifestations") return "Force-Entity";
    return "Other";
  }
  if (low.startsWith("swarm")) return "Swarm";
  if (low.includes("force-entity")) return "Force-Entity";
  if (low.includes("construct")) return "Construct";
  if (low.includes("droid")) return "Droid";
  if (low.includes("aberration")) return "Aberration";
  if (low.includes("undead")) return "Undead";
  if (low.includes("elemental")) return "Elemental";
  if (low.includes("sentient creature")) return "Sentient Creature";
  if (low === "plant" || low === "tree") return "Plant";
  if (low.includes("beast")) return "Beast";
  if (low.includes("humanoid") || low === "human" || low === "tech-caster") return "Humanoid";
  if (encounterForm === "Humanoids") return "Humanoid";
  return low.charAt(0).toUpperCase() + low.slice(1);
}

function _sbBrowserSigned(n) {
  const v = Number(n) || 0;
  return v >= 0 ? "+" + v : "\u2212" + Math.abs(v);
}

function _sbBrowserMod(score) {
  return Math.floor(((Number(score) || 10) - 10) / 2);
}

function _sbBrowserTags(sb) {
  const tags = [];
  if (Array.isArray(sb.actions) && sb.actions.some(a => a && a.isMultiattack)) tags.push("Multiattack");
  if (Array.isArray(sb.actions) && sb.actions.some(a => a && a.rechargeMin)) tags.push("Recharge");
  if (Array.isArray(sb.bonusActions) && sb.bonusActions.length) tags.push("Bonus Action");
  if (Array.isArray(sb.reactions) && sb.reactions.length) tags.push("Reactions");
  if (sb.legendary?.actions?.length) tags.push("Legendary");
  if (sb.lair?.actions?.length) tags.push("Lair");
  if (Array.isArray(sb.casting) && sb.casting.length) {
    const hasForce = sb.casting.some(c => c && c.kind !== "tech");
    const hasTech = sb.casting.some(c => c && c.kind === "tech");
    if (hasForce) tags.push("Forcecasting");
    if (hasTech) tags.push("Techcasting");
  }
  if (Array.isArray(sb.components) && sb.components.length) tags.push("Vehicle Components");
  return tags;
}

function _sbNormalizeTaxonomyPath(sb) {
  if (Array.isArray(sb?.taxonomyPath) && sb.taxonomyPath.length) {
    return sb.taxonomyPath.map(s => String(s || "").trim()).filter(Boolean);
  }
  const fallback = [];
  for (const seg of [sb?.encounterForm, sb?.functionalFamily, sb?.subFamily]) {
    const s = String(seg || "").trim();
    if (s && fallback[fallback.length - 1] !== s) fallback.push(s);
  }
  return fallback;
}

let _sbBrowserIndexCache = null;

function buildStatblockBrowserIndex(rawList = null) {
  const src = Array.isArray(rawList)
    ? rawList
    : (typeof SW5E_STATBLOCKS !== "undefined" && Array.isArray(SW5E_STATBLOCKS) ? SW5E_STATBLOCKS : []);
  if (!rawList && _sbBrowserIndexCache && _sbBrowserIndexCache.length === src.length) {
    return _sbBrowserIndexCache;
  }
  const indexed = src.filter(s => s && typeof s === "object" && s.name).map(sb => {
    const canonicalType = normalizeStatblockCreatureType(sb.creatureType, sb.encounterForm);
    const tags = _sbBrowserTags(sb);
    const taxonomyPath = _sbNormalizeTaxonomyPath(sb);
    const powerNames = [];
    for (const blk of (sb.casting || [])) {
      for (const tier of (blk.powers || [])) {
        for (const p of (tier.list || [])) {
          if (p) powerNames.push(p);
        }
      }
    }
    const searchParts = [
      sb.name,
      ...taxonomyPath,
      sb.encounterForm,
      sb.functionalFamily,
      sb.subFamily,
      sb.size,
      sb.creatureType,
      canonicalType,
      sb.subtype,
      sb.alignment,
      sb.source,
      "cr " + sb.cr,
      ...tags,
      ...(sb.traits || []).map(t => t?.name || ""),
      ...(sb.actions || []).map(a => a?.name || ""),
      ...(sb.bonusActions || []).map(a => a?.name || ""),
      ...(sb.reactions || []).map(r => r?.name || ""),
      ...(sb.legendary?.actions || []).map(l => l?.name || ""),
      ...powerNames
    ];
    return {
      sb,
      id: sb.id || sb.name,
      name: sb.name,
      nameLower: String(sb.name || "").toLowerCase(),
      encounterForm: sb.encounterForm || taxonomyPath[0] || "",
      functionalFamily: sb.functionalFamily || (taxonomyPath.length >= 3 ? taxonomyPath[1] : "") || "",
      subFamily: sb.subFamily || taxonomyPath[taxonomyPath.length - 1] || "",
      taxonomyPath,
      taxonomyLabel: taxonomyPath.join(" \u203a "),
      canonicalType,
      source: sb.source || "",
      cr: String(sb.cr ?? "0"),
      crNumeric: Number.isFinite(Number(sb.crNumeric)) ? Number(sb.crNumeric) : 0,
      xp: Number(sb.xp) || 0,
      ac: Number(sb.ac?.value) || 10,
      hp: Number(sb.hp?.average) || 1,
      tags,
      searchText: searchParts.filter(Boolean).join(" ").toLowerCase()
    };
  });
  if (!rawList) _sbBrowserIndexCache = indexed;
  return indexed;
}

function buildStatblockTaxonomyTree(indexedList) {
  const list = Array.isArray(indexedList) ? indexedList : buildStatblockBrowserIndex();
  const rootMap = { name: "All statblocks", path: [], depth: 0, count: 0, childMap: new Map() };

  for (const item of list) {
    rootMap.count += 1;
    const segments = Array.isArray(item.taxonomyPath) && item.taxonomyPath.length
      ? item.taxonomyPath
      : _sbNormalizeTaxonomyPath(item);
    let cur = rootMap;
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      if (!cur.childMap.has(seg)) {
        cur.childMap.set(seg, {
          name: seg,
          path: segments.slice(0, i + 1),
          depth: i + 1,
          count: 0,
          childMap: new Map()
        });
      }
      cur = cur.childMap.get(seg);
      cur.count += 1;
    }
  }

  function finalize(rawNode) {
    const entries = [...rawNode.childMap.values()];
    if (rawNode.depth === 0) {
      entries.sort((a, b) => {
        const ia = SB_ENCOUNTER_FORM_ORDER.indexOf(a.name);
        const ib = SB_ENCOUNTER_FORM_ORDER.indexOf(b.name);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return a.name.localeCompare(b.name);
      });
    } else {
      entries.sort((a, b) => a.name.localeCompare(b.name));
    }
    const children = entries.map(finalize);
    return {
      name: rawNode.name,
      path: rawNode.path,
      depth: rawNode.depth,
      count: rawNode.count,
      isLeaf: children.length === 0,
      children
    };
  }

  return finalize(rootMap);
}

function _findTreeNode(tree, pathArr) {
  if (!tree) return null;
  let cur = tree;
  for (const seg of (pathArr || [])) {
    const next = (cur.children || []).find(c => c.name === seg);
    if (!next) return null;
    cur = next;
  }
  return cur;
}

function resolveStatblockTreeNode(tree, pathArr = []) {
  const safePath = Array.isArray(pathArr) ? pathArr.filter(Boolean) : [];
  let node = tree;
  let parentNode = null;
  const validPath = [];
  const breadcrumbs = [{
    label: "All statblocks",
    path: [],
    count: tree ? tree.count : 0,
    isCurrent: false
  }];

  for (const seg of safePath) {
    const next = (node?.children || []).find(c => c.name === seg);
    if (!next) break;
    parentNode = node;
    node = next;
    validPath.push(seg);
    breadcrumbs.push({
      label: next.name,
      path: next.path.slice(),
      count: next.count,
      isCurrent: false
    });
  }

  if (breadcrumbs.length) breadcrumbs[breadcrumbs.length - 1].isCurrent = true;
  return { node, parentNode, validPath, breadcrumbs };
}

function getStatblockFilterOptions(indexedList, activeEncounterForm = "") {
  const list = Array.isArray(indexedList) ? indexedList : buildStatblockBrowserIndex();
  const formCounts = new Map();
  const familySet = new Set();
  const typeSet = new Set();
  const sourceSet = new Set();
  const crMap = new Map();

  for (const item of list) {
    if (item.encounterForm) formCounts.set(item.encounterForm, (formCounts.get(item.encounterForm) || 0) + 1);
    if (item.functionalFamily && (!activeEncounterForm || item.encounterForm === activeEncounterForm)) {
      familySet.add(item.functionalFamily);
    }
    if (item.canonicalType) typeSet.add(item.canonicalType);
    if (item.source) sourceSet.add(item.source);
    if (!crMap.has(item.cr)) crMap.set(item.cr, item.crNumeric);
  }

  const forms = [...formCounts.keys()].sort((a, b) => {
    const ia = SB_ENCOUNTER_FORM_ORDER.indexOf(a);
    const ib = SB_ENCOUNTER_FORM_ORDER.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b);
  });

  const families = [...familySet].sort((a, b) => a.localeCompare(b));
  const creatureTypes = [...typeSet].sort((a, b) => a.localeCompare(b));
  const sources = [...sourceSet].sort((a, b) => a.localeCompare(b));
  const crs = [...crMap.entries()]
    .map(([cr, numeric]) => ({ cr, numeric }))
    .sort((a, b) => a.numeric - b.numeric);

  return { forms, formCounts, families, creatureTypes, sources, crs };
}

function filterAndSortStatblocks(indexedList, filters = {}) {
  const list = Array.isArray(indexedList) ? indexedList : buildStatblockBrowserIndex();
  const queryRaw = String(filters.query || "").trim().toLowerCase();
  const tokens = queryRaw ? queryRaw.split(/\s+/).filter(Boolean) : [];
  const taxonomyPath = Array.isArray(filters.taxonomyPath)
    ? filters.taxonomyPath.map(s => String(s || "").trim()).filter(Boolean)
    : [];
  const encounterForm = String(filters.encounterForm || "").trim();
  const functionalFamily = String(filters.functionalFamily || "").trim();
  const subFamily = String(filters.subFamily || "").trim();
  const creatureType = String(filters.creatureType || "").trim();
  const source = String(filters.source || "").trim();
  const crExact = filters.crExact !== undefined && filters.crExact !== null && String(filters.crExact).trim() !== ""
    ? String(filters.crExact).trim()
    : "";
  const hasMin = filters.crMin !== undefined && filters.crMin !== null && String(filters.crMin).trim() !== "";
  const hasMax = filters.crMax !== undefined && filters.crMax !== null && String(filters.crMax).trim() !== "";
  const crMinNum = hasMin ? Number(filters.crMin) : null;
  const crMaxNum = hasMax ? Number(filters.crMax) : null;
  const sort = String(filters.sort || "name-asc");

  const filtered = list.filter(item => {
    if (taxonomyPath.length) {
      const itemPath = Array.isArray(item.taxonomyPath) ? item.taxonomyPath : [];
      if (itemPath.length < taxonomyPath.length) return false;
      for (let i = 0; i < taxonomyPath.length; i++) {
        if (itemPath[i] !== taxonomyPath[i]) return false;
      }
    }
    if (encounterForm && item.encounterForm !== encounterForm) return false;
    if (functionalFamily && item.functionalFamily !== functionalFamily) return false;
    if (subFamily && item.subFamily !== subFamily) return false;
    if (creatureType && item.canonicalType !== creatureType) return false;
    if (source && item.source !== source) return false;
    if (crExact && item.cr !== crExact) return false;
    if (crMinNum !== null && Number.isFinite(crMinNum) && item.crNumeric < crMinNum) return false;
    if (crMaxNum !== null && Number.isFinite(crMaxNum) && item.crNumeric > crMaxNum) return false;
    if (tokens.length) {
      for (const tok of tokens) {
        if (!item.searchText.includes(tok)) return false;
      }
    }
    return true;
  });

  filtered.sort((a, b) => {
    if (sort === "name-desc") return b.name.localeCompare(a.name);
    if (sort === "cr-asc") return (a.crNumeric - b.crNumeric) || a.name.localeCompare(b.name);
    if (sort === "cr-desc") return (b.crNumeric - a.crNumeric) || a.name.localeCompare(b.name);
    if (sort === "hp-desc") return (b.hp - a.hp) || a.name.localeCompare(b.name);
    if (sort === "ac-desc") return (b.ac - a.ac) || a.name.localeCompare(b.name);
    return a.name.localeCompare(b.name);
  });

  return filtered;
}

/* ── Pass 5R.70c: Structured Rich Preview Model (Zero Runtime Regex Scraping) ─ */

function _sbBrowserFormatCadenceLabel(cadence, rechargeMin) {
  const r = Number(rechargeMin);
  if (Number.isFinite(r) && r >= 2 && r <= 6) {
    return r === 6 ? "Recharge 6" : `Recharge ${r}–6`;
  }
  const c = String(cadence || "").trim();
  if (c === "oncePerTurn") return "1/Turn";
  if (c === "oncePerRound") return "1/Round";
  if (c === "oncePerShortRest") return "1/SR";
  if (c === "oncePerLongRest") return "1/LR";
  if (c === "perDay") return "Per Day";
  if (c === "recharge") return "Recharge";
  return "";
}

function _sbBrowserFormatReactionKindLabel(kind) {
  const k = String(kind || "").trim();
  if (k === "special") return "Special Reaction";
  if (k === "legendary") return "Legendary Action";
  if (k === "lair") return "Lair Action";
  if (k === "standard") return "Reaction";
  return "";
}

function _sbBrowserFormatDamageFormula(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  return s.replace(/\s-\s/g, " − ").replace(/^-/, "−");
}

function _sbBrowserFormatAttackSummary(attack) {
  if (!attack || typeof attack !== "object") return null;
  const hitBadge = Number.isFinite(Number(attack.toHit))
    ? `${_sbBrowserSigned(attack.toHit)} to hit`
    : "";
  const hitParts = [];
  if (Array.isArray(attack.hits)) {
    for (const h of attack.hits) {
      if (!h || typeof h !== "object") continue;
      const dice = _sbBrowserFormatDamageFormula(h.formula || (h.average !== undefined ? String(h.average) : ""));
      const piece = [dice, h.damageType ? String(h.damageType).trim() : ""].filter(Boolean).join(" ");
      if (piece) hitParts.push(piece);
    }
  }
  const damageBadge = hitParts.join(" + ");
  const reachOrRange = String(attack.reach || attack.range || "").trim();
  if (!hitBadge && !damageBadge && !reachOrRange) return null;
  return { hitBadge, damageBadge, reachOrRange };
}

function _sbBrowserCollectAllEffects(sb) {
  const out = [];
  if (!sb || typeof sb !== "object") return out;
  const pushArr = (arr, itemName, bucket) => {
    if (!Array.isArray(arr)) return;
    for (const e of arr) {
      if (e && typeof e === "object" && e.type) {
        out.push({ effect: e, itemName: itemName || "", bucket: bucket || "statblock" });
      }
    }
  };
  pushArr(sb.effects, sb.name || "", "statblock");
  const buckets = [
    ["trait", sb.traits],
    ["action", sb.actions],
    ["bonusAction", sb.bonusActions],
    ["reaction", sb.reactions],
    ["legendary", sb.legendary?.actions],
    ["lair", sb.lair?.actions],
    ["component", sb.components]
  ];
  for (const [bName, arr] of buckets) {
    if (!Array.isArray(arr)) continue;
    for (const it of arr) {
      if (!it || typeof it !== "object") continue;
      pushArr(it.effects, it.name || "", bName);
    }
  }
  return out;
}

function _sbBrowserFormatTurnTriggerLabel(trigs) {
  if (!Array.isArray(trigs) || !trigs.length) return "";
  const timings = new Set();
  const kinds = new Set();
  for (const t of trigs) {
    if (!t || typeof t !== "object") continue;
    if (t.timing === "startOfTurn") timings.add("Start of turn");
    else if (t.timing === "endOfTurn") timings.add("End of turn");
    else if (t.timing === "enterArea") timings.add("Enter area");
    if (t.kind === "repeatSave") kinds.add("repeat save");
    else if (t.kind === "damage") kinds.add("damage");
    else if (t.kind === "tempHP") kinds.add("temp HP");
    else if (t.kind === "heal") kinds.add("heal");
    else if (t.kind === "condition") kinds.add("condition");
    else if (t.kind) kinds.add(String(t.kind));
  }
  const tPart = [...timings].slice(0, 2).join("/");
  const kPart = [...kinds].slice(0, 2).join(", ");
  return [tPart, kPart].filter(Boolean).join(" · ") || "Turn trigger";
}

function _sbBrowserExtractActionBadges(item, bucket) {
  const badges = [];
  const seen = new Set();
  const add = (text, tone = "neutral") => {
    const clean = String(text || "").trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    badges.push({ text: clean, tone });
  };

  if (item?.isMultiattack) add("Multiattack", "blue");
  const atk = _sbBrowserFormatAttackSummary(item?.attack);
  if (atk) {
    if (atk.hitBadge) add(atk.hitBadge, "blue");
    if (atk.damageBadge) add(atk.damageBadge, "neutral");
  }
  const topCadence = _sbBrowserFormatCadenceLabel(item?.cadence, item?.rechargeMin);
  if (topCadence) add(topCadence, item?.rechargeMin ? "blue" : "neutral");

  if (Number.isFinite(Number(item?.cost)) && Number(item.cost) > 1) {
    add(`Costs ${item.cost} Actions`, "gold");
  }
  if (item?.reactionKind && item.reactionKind !== "standard" && bucket !== "legendary" && bucket !== "lair") {
    add(_sbBrowserFormatReactionKindLabel(item.reactionKind), item.reactionKind === "special" ? "blue" : "gold");
  }

  for (const e of (item?.effects || [])) {
    if (!e || typeof e !== "object") continue;
    const eCad = _sbBrowserFormatCadenceLabel(e.cadence, e.rechargeMin);
    if (eCad) add(eCad, e.rechargeMin ? "blue" : "neutral");
    if (e.reactionKind && e.reactionKind !== "standard" && bucket !== "legendary" && bucket !== "lair") {
      add(_sbBrowserFormatReactionKindLabel(e.reactionKind), e.reactionKind === "special" ? "blue" : "gold");
    }
    if (e.auraRadius) add(`Aura ${e.auraRadius}`, "blue");
    if (e.type === "zeroHpStopper") add("0 HP Stopper", "gold");
    if (Array.isArray(e.turnTriggers) && e.turnTriggers.length) {
      add(_sbBrowserFormatTurnTriggerLabel(e.turnTriggers), "gold");
    }
    if (e.type === "conditionRule" && e.mode === "inflict" && e.condition) {
      const conds = Array.isArray(e.condition) ? e.condition.join("/") : String(e.condition);
      const dcPart = e.save?.dc ? ` (DC ${e.save.dc}${e.save.ability ? " " + e.save.ability : ""})` : "";
      add(`Inflicts ${conds}${dcPart}`, "gold");
    }
  }
  return badges;
}

function buildStatblockPreviewModel(sb) {
  if (!sb || typeof sb !== "object") return null;

  const allEffects = _sbBrowserCollectAllEffects(sb);
  const rawHighlights = [];
  const seenHl = new Set();
  const pushHighlight = (priority, kind, label, detail, tone = "blue") => {
    const lbl = String(label || "").trim();
    const det = String(detail || "").trim();
    if (!lbl) return;
    const key = `${kind}|${lbl.toLowerCase()}|${det.toLowerCase()}`;
    if (seenHl.has(key)) return;
    seenHl.add(key);
    rawHighlights.push({ priority, kind, label: lbl, detail: det, tone });
  };

  // Item-level structured recharge/reaction metadata
  for (const [bName, arr] of [
    ["action", sb.actions],
    ["bonusAction", sb.bonusActions],
    ["reaction", sb.reactions],
    ["legendary", sb.legendary?.actions],
    ["lair", sb.lair?.actions]
  ]) {
    for (const it of (arr || [])) {
      if (!it || typeof it !== "object") continue;
      if (it.rechargeMin) {
        pushHighlight(2, "recharge", _sbBrowserFormatCadenceLabel(it.cadence, it.rechargeMin), it.name || "", "blue");
      }
      if (it.reactionKind && it.reactionKind !== "standard") {
        pushHighlight(4, "reactionKind", _sbBrowserFormatReactionKindLabel(it.reactionKind), it.name || "", bName === "reaction" ? "blue" : "gold");
      }
    }
  }

  // Structured effects[] highlights
  for (const { effect: e, itemName } of allEffects) {
    if (e.type === "zeroHpStopper") {
      pushHighlight(1, "zeroHpStopper", "0 HP Stopper", e.name || itemName || "Prevents drop to 0 HP", "gold");
    }
    if (Array.isArray(e.turnTriggers) && e.turnTriggers.length) {
      pushHighlight(2, "turnTrigger", "Turn Trigger", `${itemName ? itemName + " · " : ""}${_sbBrowserFormatTurnTriggerLabel(e.turnTriggers)}`, "gold");
    }
    if (e.rechargeMin) {
      pushHighlight(2, "recharge", _sbBrowserFormatCadenceLabel(e.cadence, e.rechargeMin), e.name || itemName || "", "blue");
    }
    if (e.auraRadius) {
      pushHighlight(3, "aura", `Aura ${e.auraRadius}`, e.title || e.name || itemName || "", "blue");
    }
    if (e.reactionKind && e.reactionKind !== "standard") {
      pushHighlight(4, "reactionKind", _sbBrowserFormatReactionKindLabel(e.reactionKind), e.name || itemName || "", e.reactionKind === "special" ? "blue" : "gold");
    }
    if (e.type === "conditionRule" && e.condition) {
      const condStr = Array.isArray(e.condition) ? e.condition.join(", ") : String(e.condition);
      if (e.mode === "inflict") {
        const dcStr = e.save?.dc ? `DC ${e.save.dc}${e.save.ability ? " " + e.save.ability : ""}` : (itemName || "");
        pushHighlight(5, "conditionRule", `Inflicts ${condStr}`, dcStr, "gold");
      } else if (e.mode === "advantage") {
        pushHighlight(6, "conditionRule", `Adv vs ${condStr}`, itemName || "", "blue");
      }
    }
    if (e.type === "saveMod") {
      const abs = Array.isArray(e.abilities) ? (e.abilities.length >= 6 ? "All saves" : e.abilities.join("/")) : (e.abilities === "all" ? "All saves" : String(e.abilities || "Saves"));
      const modeText = e.mode === "advantage" ? "Advantage"
        : e.mode === "bonus" && Number.isFinite(Number(e.value)) ? _sbBrowserSigned(e.value)
        : (e.mode || "Mod");
      pushHighlight(6, "saveMod", `Save ${modeText}`, `${abs}${itemName ? " · " + itemName : ""}`, "blue");
    }
    if (e.type === "resourcePool") {
      const rec = e.recharge === "short" ? "SR" : e.recharge === "long" ? "LR" : (e.recharge || "");
      const maxStr = e.max !== undefined ? `${e.max}${rec ? "/" + rec : ""}` : rec;
      pushHighlight(6, "resourcePool", e.name || itemName || "Resource", maxStr, "blue");
    }
    if (e.type === "damageReduction") {
      const types = Array.isArray(e.damageTypes) ? e.damageTypes.join("/") : "";
      pushHighlight(5, "damageReduction", `DR ${e.amount || ""}`.trim(), types || itemName || "", "blue");
    }
    if (e.type === "actionGrant") {
      if (e.toggleEffect?.concentration) {
        pushHighlight(5, "actionGrant", "Concentration", e.name || itemName || "", "gold");
      } else if (e.targetScope === "selfOrAllies" || e.targetScope === "selfAndAllies") {
        pushHighlight(6, "actionGrant", e.targetScope === "selfAndAllies" ? "Self and Allies" : "Self or Allies", e.name || itemName || "", "blue");
      } else if (e.cadence && e.cadence !== "unlimited") {
        pushHighlight(7, "actionGrant", _sbBrowserFormatCadenceLabel(e.cadence, e.rechargeMin) || "Action", e.name || itemName || "", "blue");
      }
    }
    if (e.type === "concentrationMod") {
      pushHighlight(5, "concentrationMod", "Concentration", e.advantage ? "Advantage" : (e.note || itemName || ""), "gold");
    }
    if (e.type === "critMod" && e.critMin) {
      pushHighlight(7, "critMod", `Crit ${e.critMin}–20`, itemName || "", "gold");
    }
  }

  rawHighlights.sort((a, b) => (a.priority - b.priority) || a.label.localeCompare(b.label));

  // Defenses, senses, languages
  const sensesList = sb.senses?.raw
    ? String(sb.senses.raw).split(",").map(s => s.trim()).filter(Boolean)
    : [];
  const defenses = {
    vulnerabilities: Array.isArray(sb.damageVulnerabilities) ? sb.damageVulnerabilities.filter(Boolean) : [],
    resistances: Array.isArray(sb.damageResistances) ? sb.damageResistances.filter(Boolean) : [],
    immunities: Array.isArray(sb.damageImmunities) ? sb.damageImmunities.filter(Boolean) : [],
    conditionImmunities: Array.isArray(sb.conditionImmunities) ? sb.conditionImmunities.filter(Boolean) : [],
    senses: sensesList,
    languages: Array.isArray(sb.languages) ? sb.languages.filter(Boolean) : []
  };
  defenses.hasAny = Boolean(
    defenses.vulnerabilities.length ||
    defenses.resistances.length ||
    defenses.immunities.length ||
    defenses.conditionImmunities.length ||
    defenses.senses.length ||
    defenses.languages.length
  );

  // Casting summary
  const casting = (Array.isArray(sb.casting) ? sb.casting : []).map(blk => {
    const tiers = (Array.isArray(blk.powers) ? blk.powers : [])
      .map(t => ({
        tier: String(t.tier || "").trim(),
        list: Array.isArray(t.list) ? t.list.filter(Boolean) : [],
        perDay: t.perDay || null,
        level: Number.isFinite(t.level) ? t.level : null
      }))
      .filter(t => t.list.length > 0);
    const allPowers = tiers.flatMap(t => t.list);
    return {
      title: (blk.innate ? "Innate " : "") + (blk.kind === "tech" ? "Techcasting" : "Forcecasting"),
      kind: blk.kind === "tech" ? "tech" : "force",
      innate: Boolean(blk.innate),
      ability: blk.ability || "",
      saveDC: Number.isFinite(Number(blk.saveDC)) ? Number(blk.saveDC) : null,
      attackBonus: Number.isFinite(Number(blk.attackBonus)) ? Number(blk.attackBonus) : null,
      points: Number.isFinite(Number(blk.points)) ? Number(blk.points) : null,
      maxPowerLevel: Number.isFinite(Number(blk.maxPowerLevel)) ? Number(blk.maxPowerLevel) : null,
      tiers,
      totalPowers: allPowers.length,
      previewPowers: allPowers.slice(0, 12),
      extraPowersCount: Math.max(0, allPowers.length - 12)
    };
  });

  // Action economy sections with structured badges
  const mapItems = (items, bucket, maxLen) => (Array.isArray(items) ? items : []).map(it => {
    const clean = String(it?.text || "").replace(/\*+/g, "").trim();
    return {
      name: it?.name || "",
      badges: _sbBrowserExtractActionBadges(it, bucket),
      summary: clean.length > maxLen ? clean.slice(0, maxLen - 3) + "…" : clean
    };
  });

  const actionSections = [];
  if (sb.actions?.length) actionSections.push({ key: "actions", title: "Actions", items: mapItems(sb.actions, "action", 180) });
  if (sb.bonusActions?.length) actionSections.push({ key: "bonusActions", title: "Bonus Actions", items: mapItems(sb.bonusActions, "bonusAction", 160) });
  if (sb.reactions?.length) actionSections.push({ key: "reactions", title: "Reactions", items: mapItems(sb.reactions, "reaction", 160) });
  if (sb.legendary?.actions?.length) {
    actionSections.push({
      key: "legendary",
      title: `Legendary Actions (${sb.legendary.count || 3}/round)`,
      items: mapItems(sb.legendary.actions, "legendary", 150)
    });
  }
  if (sb.lair?.actions?.length) {
    actionSections.push({
      key: "lair",
      title: "Lair Actions",
      items: mapItems(sb.lair.actions, "lair", 150)
    });
  }

  return {
    effectsSummary: {
      totalEffects: allEffects.length,
      highlights: rawHighlights.map(({ kind, label, detail, tone }) => ({ kind, label, detail, tone }))
    },
    defenses,
    casting,
    actionSections
  };
}

/* ── Lazy-Loaded Modal Controller & DOM Rendering ────────────────────────── */

const _sbBrowserState = {
  query: "",
  taxonomyPath: [],
  source: "",
  crMin: "",
  crMax: "",
  sort: "name-asc",
  page: 0,
  selectedId: "",
  mobilePane: "list"
};

function _sbBrowserHasNonPathFilters() {
  return Boolean(
    _sbBrowserState.query ||
    _sbBrowserState.source ||
    _sbBrowserState.crMin !== "" ||
    _sbBrowserState.crMax !== ""
  );
}

function _sbBrowserHasActiveFilters() {
  return Boolean(
    _sbBrowserState.taxonomyPath.length > 0 ||
    _sbBrowserHasNonPathFilters()
  );
}

function _sbBrowserResetFilters() {
  _sbBrowserState.query = "";
  _sbBrowserState.taxonomyPath = [];
  _sbBrowserState.source = "";
  _sbBrowserState.crMin = "";
  _sbBrowserState.crMax = "";
  _sbBrowserState.sort = "name-asc";
  _sbBrowserState.page = 0;
}

let _sbBrowserOnSelect = null;
let _sbBrowserOnCancel = null;
let _sbBrowserActionLabel = "";

function _sbBrowserLoadIntoSheet(sb, asNewSlot, opts = {}) {
  if (!sb) return Promise.resolve();
  const dlg = getElementById("statblockBrowserModal");
  const customSelect = _sbBrowserOnSelect;
  _sbBrowserOnSelect = null;
  _sbBrowserOnCancel = null;
  _sbBrowserActionLabel = "";
  if (dlg && dlg.open) {
    dlg._skipTriggerFocus = true;
    dlg.close();
  }
  if (typeof customSelect === "function") {
    customSelect(structuredClone(sb));
    return Promise.resolve();
  }

  const ensureDeps = [];
  if (typeof statblockToCharacter !== "function" && typeof loadLazyScript === "function") {
    ensureDeps.push(loadLazyScript("application/importers/statblock-importer.js"));
  }
  if (typeof renderStatblockSheet !== "function" && typeof loadLazyScript === "function") {
    ensureDeps.push(loadLazyScript("application/statblock-sheet.js"));
  }

  return Promise.all(ensureDeps).then(() => {
    if (typeof statblockToCharacter !== "function") {
      if (typeof notice !== "undefined") notice = "Could not load statblock converter.";
      if (typeof render === "function") render();
      return;
    }
    const charObj = statblockToCharacter(sb, { filename: (sb.id || "statblock") + ".statblock" });
    const hasCurrent = Boolean(typeof app !== "undefined" && app.character);
    const useNewSlot = !hasCurrent || Boolean(asNewSlot);
    if (useNewSlot && typeof createCharacterSlot === "function") {
      const prevSlotId = typeof app !== "undefined" ? app.activeSlotId : null;
      const prevChar = hasCurrent ? structuredClone(app.character) : null;
      const actionNotice = opts.explicitNewSlot
        ? ("Saved new slot: " + sb.name)
        : ("Loaded statblock: " + sb.name);
      const rec = createCharacterSlot(charObj, { activate: true, notice: actionNotice, render: false });
      if (rec && typeof app !== "undefined" && Array.isArray(app.history)) {
        app.history.push({
          label: actionNotice,
          slotUndo: {
            createdSlotId: rec.id,
            previousSlotId: prevSlotId,
            previousCharacter: prevChar
          }
        });
        if (typeof save === "function") save();
      }
      if (typeof render === "function") render();
    } else if (typeof transact === "function") {
      transact("Loaded statblock: " + sb.name, () => charObj);
    }
    getElementById("characterName")?.focus();
  }).catch(() => {
    if (typeof notice !== "undefined") notice = "Could not load statblock sheet module.";
    if (typeof render === "function") render();
  });
}

let _sbBrowserCustomIdSeq = 0;

function _sbBrowserFreshCustomId(baseStatblock) {
  const rawBase = String(baseStatblock?.id || baseStatblock?.name || "statblock")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "statblock";
  const cleanBase = rawBase.replace(/^custom-/, "") || "statblock";
  const rawSuffix = typeof newID === "function"
    ? String(newID()).replace(/[^a-z0-9]+/gi, "").slice(0, 8).toLowerCase()
    : "";
  _sbBrowserCustomIdSeq += 1;
  const suffix = rawSuffix ? `${rawSuffix}-${_sbBrowserCustomIdSeq}` : `${Date.now().toString(36)}-${_sbBrowserCustomIdSeq}`;
  let candidate = `custom-${cleanBase}-${suffix}`;
  if (candidate === String(baseStatblock?.id || "")) {
    _sbBrowserCustomIdSeq += 1;
    candidate = `custom-${cleanBase}-${suffix}-${_sbBrowserCustomIdSeq}`;
  }
  return candidate;
}

function buildStatblockCustomizeHandoff(sb, opts = {}) {
  if (!sb || typeof sb !== "object" || !String(sb.name || "").trim()) return null;
  const clone = structuredClone(sb);
  const baseId = String(sb.id || "");
  clone.id = _sbBrowserFreshCustomId(sb);
  const handoff = {
    statblock: clone,
    baseStatblockId: baseId,
    mode: "customize",
    asNewSlot: typeof opts?.asNewSlot === "boolean" ? opts.asNewSlot : true,
    parserWarnings: []
  };
  if (typeof opts?.onSave === "function") handoff.onSave = opts.onSave;
  if (typeof opts?.onCancel === "function") handoff.onCancel = opts.onCancel;
  if (typeof opts?.actionLabel === "string" && opts.actionLabel.trim()) handoff.actionLabel = opts.actionLabel;
  return handoff;
}

function _sbBrowserCustomizeCopy(sb) {
  if (!sb || typeof sb !== "object") return Promise.resolve();
  const dlg = getElementById("statblockBrowserModal");
  const trig = dlg?._trigger || getElementById("sheetMenuBtn") || null;
  const customSelect = _sbBrowserOnSelect;
  const customCancel = _sbBrowserOnCancel;
  const customActionLabel = _sbBrowserActionLabel;
  const handoff = buildStatblockCustomizeHandoff(sb, {
    asNewSlot: true,
    onSave: customSelect,
    onCancel: customCancel,
    actionLabel: customActionLabel
  });
  if (!handoff) return Promise.resolve();

  _sbBrowserOnSelect = null;
  _sbBrowserOnCancel = null;
  _sbBrowserActionLabel = "";
  if (dlg && dlg.open) {
    dlg._skipTriggerFocus = true;
    dlg.close();
  }

  if (typeof openStatblockCreatorShell === "function") {
    return openStatblockCreatorShell(trig, handoff);
  }
  if (typeof openStatblockCreatorModal === "function") {
    openStatblockCreatorModal(trig, handoff);
    return Promise.resolve();
  }
  if (typeof loadLazyScript === "function") {
    return loadLazyScript("application/statblock-creator.js")
      .then(() => {
        if (typeof openStatblockCreatorModal === "function") openStatblockCreatorModal(trig, handoff);
      })
      .catch(() => {
        if (typeof notice !== "undefined") notice = "Could not load Statblock Creator module.";
        if (typeof render === "function") render();
      });
  }
  return Promise.resolve();
}

function _ensureStatblockBrowserModal() {
  let dlg = getElementById("statblockBrowserModal");
  if (dlg) return dlg;
  dlg = document.createElement("dialog");
  dlg.id = "statblockBrowserModal";
  dlg.className = "sheetDialog modalCatalog statblockBrowserModal";
  dlg.setAttribute("aria-labelledby", "statblockBrowserTitle");
  dlg.innerHTML = `
    <header class="top dialogHeader">
      <div class="sbBrowserHeadTitle">
        <h2 id="statblockBrowserTitle" tabindex="-1">Statblock library</h2>
        <span id="sbBrowserCount" class="muted sbBrowserCount" role="status" aria-live="polite"></span>
      </div>
      <button type="button" id="closeStatblockBrowser" class="dialogClose" aria-label="Close statblock library">×</button>
    </header>
    <div class="dialogBody sbBrowserBody">
      <div class="catalogToolbar sbBrowserToolbar">
        <div class="catalogToolbarRow sbBrowserSearchRow">
          <input type="search" id="sbBrowserSearch" placeholder="Search name, category, type, source, traits, actions, or powers" aria-label="Search statblocks" autocomplete="off">
          <select id="sbBrowserSort" aria-label="Sort statblocks">
            <option value="name-asc">Name A–Z</option>
            <option value="name-desc">Name Z–A</option>
            <option value="cr-asc">CR (low → high)</option>
            <option value="cr-desc">CR (high → low)</option>
            <option value="hp-desc">HP (high → low)</option>
            <option value="ac-desc">AC (high → low)</option>
          </select>
          <button type="button" id="sbBrowserResetBtn" hidden>Reset filters</button>
        </div>
        <div class="sbBrowserFilterRow">
          <select id="sbBrowserSourceFilter" aria-label="Filter by sourcebook"></select>
          <div class="sbBrowserCrRange">
            <select id="sbBrowserCrMin" aria-label="Minimum CR"></select>
            <span class="muted sbBrowserCrDash" aria-hidden="true">–</span>
            <select id="sbBrowserCrMax" aria-label="Maximum CR"></select>
          </div>
        </div>
        <div id="sbBrowserTreeShell" class="sbBrowserTreeShell">
          <div class="sbBrowserBreadcrumbBar">
            <button type="button" id="sbBrowserUpBtn" class="sbTreeUpBtn" hidden>← Up</button>
            <nav id="sbBrowserBreadcrumbs" class="sbBrowserBreadcrumbs" aria-label="Statblock category path"></nav>
          </div>
          <div id="sbBrowserTreeBranches" class="sbBrowserTreeBranches" role="group" aria-label="Browse subcategories"></div>
        </div>
      </div>
      <div id="sbBrowserMobileTabs" class="sbBrowserMobileTabs" role="tablist" aria-label="Statblock browser view">
        <button type="button" id="sbMobileTabList" class="sbMobileTabBtn" role="tab" aria-selected="true" aria-controls="sbBrowserListPane">List</button>
        <button type="button" id="sbMobileTabPreview" class="sbMobileTabBtn" role="tab" aria-selected="false" aria-controls="sbBrowserPreview">Preview</button>
      </div>
      <div id="sbBrowserSplit" class="sbBrowserSplit" data-mobile-pane="list">
        <div id="sbBrowserListPane" class="sbBrowserListPane">
          <div id="sbBrowserList" class="library sbBrowserList" role="list" aria-label="Matching statblocks"></div>
          <div class="sbBrowserListFooter">
            <span id="sbBrowserPageStatus" class="muted"></span>
            <nav id="sbBrowserPages" class="row" aria-label="Statblock library pages" hidden>
              <button type="button" id="sbBrowserPrevPage">Previous</button>
              <button type="button" id="sbBrowserNextPage">Next</button>
            </nav>
          </div>
        </div>
        <aside id="sbBrowserPreview" class="sbBrowserPreviewPane" aria-label="Statblock preview"></aside>
      </div>
    </div>
    <footer class="row wrap dialogFooter sbBrowserFooter">
      <label id="sbBrowserNewSlotWrap" class="sbImportCheck" hidden>
        <input type="checkbox" id="sbBrowserNewSlot" checked>
        <span id="sbBrowserNewSlotLabel">Save as a new local slot</span>
      </label>
      <div class="row wrap sbBrowserFooterActions">
        <button type="button" id="cancelStatblockBrowser">Close</button>
        <button type="button" id="sbBrowserLoadBtn" class="sbBrowserPrimaryBtn" disabled>Load into sheet</button>
      </div>
    </footer>
  `;
  document.body.append(dlg);

  if (typeof wireDialogDismissal === "function") {
    wireDialogDismissal(dlg, getElementById("closeStatblockBrowser"));
  }
  getElementById("cancelStatblockBrowser").addEventListener("click", () => dlg.close());
  dlg.addEventListener("close", () => {
    const onCancel = _sbBrowserOnCancel;
    _sbBrowserOnSelect = null;
    _sbBrowserOnCancel = null;
    _sbBrowserActionLabel = "";
    const skip = Boolean(dlg._skipTriggerFocus);
    dlg._skipTriggerFocus = false;
    const trig = dlg._trigger;
    dlg._trigger = null;
    if (!skip && typeof onCancel === "function") { onCancel(); return; }
    if (!skip) {
      if (typeof restoreDialogFocus === "function") {
        restoreDialogFocus(trig, getElementById("sheetMenuBtn"));
      } else if (trig && trig.isConnected && typeof trig.focus === "function") {
        trig.focus({ preventScroll: true });
      }
    }
  });

  // Escape closes cleanly (handles both native cancel and synthetic keydown events)
  dlg.addEventListener("keydown", ev => {
    if (ev.key === "Escape" && dlg.open) {
      ev.preventDefault();
      dlg.close();
    }
  });

  const loadActiveSelected = () => {
    const indexed = buildStatblockBrowserIndex();
    const sel = indexed.find(i => i.id === _sbBrowserState.selectedId);
    if (!sel) return false;
    const asNewSlot = Boolean(getElementById("sbBrowserNewSlot")?.checked);
    _sbBrowserLoadIntoSheet(sel.sb, asNewSlot);
    return true;
  };

  const sbMobileTabs = getElementById("sbBrowserMobileTabs");
  const sbMobileTabList = getElementById("sbMobileTabList");
  const sbMobileTabPreview = getElementById("sbMobileTabPreview");
  sbMobileTabList.addEventListener("click", () => {
    _sbBrowserState.mobilePane = "list";
    _syncMobilePaneTabs();
  });
  sbMobileTabPreview.addEventListener("click", () => {
    _sbBrowserState.mobilePane = "preview";
    _syncMobilePaneTabs();
  });
  if (typeof wireRovingKeyNav === "function") {
    wireRovingKeyNav(sbMobileTabs, {
      orientation: "horizontal",
      wrap: true,
      getItems: () => [sbMobileTabList, sbMobileTabPreview].filter(t => t && !t.disabled),
      onSelect: target => {
        _sbBrowserState.mobilePane = target === sbMobileTabPreview ? "preview" : "list";
        _syncMobilePaneTabs();
        target.focus({ preventScroll: true });
      }
    });
  }

  getElementById("sbBrowserSearch").addEventListener("input", ev => {
    _sbBrowserState.query = ev.target.value;
    _sbBrowserState.page = 0;
    _renderStatblockBrowser();
  });
  getElementById("sbBrowserSearch").addEventListener("keydown", ev => {
    if (ev.key === "ArrowDown") {
      const firstBtn = getElementById("sbBrowserList")?.querySelector(".sbBrowserSelectBtn");
      if (firstBtn) {
        ev.preventDefault();
        const firstRow = firstBtn.closest(".sbBrowserRow");
        if (firstRow && firstRow.dataset.statblockId && _sbBrowserState.selectedId !== firstRow.dataset.statblockId) {
          _sbBrowserState.selectedId = firstRow.dataset.statblockId;
          _renderStatblockBrowser({ restoreListFocus: true });
        } else {
          firstBtn.focus({ preventScroll: true });
          firstRow?.scrollIntoView?.({ block: "nearest" });
        }
      }
    } else if (ev.key === "Enter") {
      if (_sbBrowserState.selectedId) {
        ev.preventDefault();
        loadActiveSelected();
      }
    }
  });
  getElementById("sbBrowserList").addEventListener("keydown", ev => {
    if (ev.key === "Enter") {
      if (ev.target && ev.target.classList && ev.target.classList.contains("sbBrowserSelectBtn")) {
        ev.preventDefault();
        loadActiveSelected();
      }
      return;
    }
    if (ev.key !== "ArrowDown" && ev.key !== "ArrowUp" && ev.key !== "Home" && ev.key !== "End") return;
    const rows = [...getElementById("sbBrowserList").querySelectorAll(".sbBrowserSelectBtn")];
    if (!rows.length) return;
    const curIdx = rows.findIndex(b => b === document.activeElement || b.getAttribute("aria-pressed") === "true");
    let nextIdx = curIdx;
    if (ev.key === "ArrowDown") nextIdx = Math.min(rows.length - 1, curIdx + 1);
    else if (ev.key === "ArrowUp") nextIdx = Math.max(0, (curIdx === -1 ? 0 : curIdx - 1));
    else if (ev.key === "Home") nextIdx = 0;
    else if (ev.key === "End") nextIdx = rows.length - 1;
    const targetRow = rows[nextIdx]?.closest(".sbBrowserRow");
    if (!targetRow) return;
    ev.preventDefault();
    _sbBrowserState.selectedId = targetRow.dataset.statblockId || "";
    _renderStatblockBrowser({ restoreListFocus: true });
  });
  getElementById("sbBrowserSort").addEventListener("change", ev => {
    _sbBrowserState.sort = ev.target.value || "name-asc";
    _sbBrowserState.page = 0;
    _renderStatblockBrowser();
  });
  getElementById("sbBrowserSourceFilter").addEventListener("change", ev => {
    _sbBrowserState.source = ev.target.value;
    _sbBrowserState.page = 0;
    _renderStatblockBrowser();
  });
  getElementById("sbBrowserCrMin").addEventListener("change", ev => {
    _sbBrowserState.crMin = ev.target.value;
    if (_sbBrowserState.crMin !== "" && _sbBrowserState.crMax !== "" && Number(_sbBrowserState.crMin) > Number(_sbBrowserState.crMax)) {
      _sbBrowserState.crMax = _sbBrowserState.crMin;
    }
    _sbBrowserState.page = 0;
    _renderStatblockBrowser();
  });
  getElementById("sbBrowserCrMax").addEventListener("change", ev => {
    _sbBrowserState.crMax = ev.target.value;
    if (_sbBrowserState.crMin !== "" && _sbBrowserState.crMax !== "" && Number(_sbBrowserState.crMax) < Number(_sbBrowserState.crMin)) {
      _sbBrowserState.crMin = _sbBrowserState.crMax;
    }
    _sbBrowserState.page = 0;
    _renderStatblockBrowser();
  });
  getElementById("sbBrowserUpBtn").addEventListener("click", () => {
    if (_sbBrowserState.taxonomyPath.length > 0) {
      _sbBrowserState.taxonomyPath = _sbBrowserState.taxonomyPath.slice(0, -1);
      _sbBrowserState.page = 0;
      _renderStatblockBrowser();
    }
  });
  getElementById("sbBrowserResetBtn").addEventListener("click", () => {
    _sbBrowserResetFilters();
    _renderStatblockBrowser();
    getElementById("sbBrowserSearch")?.focus();
  });
  getElementById("sbBrowserPrevPage").addEventListener("click", () => {
    if (_sbBrowserState.page > 0) {
      _sbBrowserState.page -= 1;
      _renderStatblockBrowser();
      getElementById("sbBrowserList")?.scrollTo({ top: 0 });
    }
  });
  getElementById("sbBrowserNextPage").addEventListener("click", () => {
    _sbBrowserState.page += 1;
    _renderStatblockBrowser();
    getElementById("sbBrowserList")?.scrollTo({ top: 0 });
  });
  getElementById("sbBrowserLoadBtn").addEventListener("click", () => {
    const indexed = buildStatblockBrowserIndex();
    const sel = indexed.find(i => i.id === _sbBrowserState.selectedId);
    if (!sel) return;
    const asNewSlot = Boolean(getElementById("sbBrowserNewSlot")?.checked);
    _sbBrowserLoadIntoSheet(sel.sb, asNewSlot);
  });

  return dlg;
}

function _populateSelect(selectEl, allLabel, options, currentValue) {
  selectEl.replaceChildren();
  const allOpt = document.createElement("option");
  allOpt.value = "";
  allOpt.textContent = allLabel;
  selectEl.append(allOpt);
  for (const optData of options) {
    const opt = document.createElement("option");
    if (typeof optData === "string") {
      opt.value = optData;
      opt.textContent = optData;
    } else {
      opt.value = optData.value;
      opt.textContent = optData.label;
    }
    selectEl.append(opt);
  }
  selectEl.value = currentValue;
}

function _syncMobilePaneTabs(selectedName = "", matchCount = null) {
  const split = getElementById("sbBrowserSplit");
  const listTab = getElementById("sbMobileTabList");
  const prevTab = getElementById("sbMobileTabPreview");
  if (!split || !listTab || !prevTab) return;
  const pane = _sbBrowserState.mobilePane === "preview" ? "preview" : "list";
  split.dataset.mobilePane = pane;
  const bodyEl = split.closest(".sbBrowserBody");
  if (bodyEl) bodyEl.dataset.mobilePane = pane;
  listTab.setAttribute("aria-selected", String(pane === "list"));
  prevTab.setAttribute("aria-selected", String(pane === "preview"));
  if (matchCount !== null) {
    listTab.textContent = `List (${matchCount})`;
  }
  if (selectedName) {
    prevTab.textContent = `Preview: ${selectedName}`;
    prevTab.disabled = false;
    prevTab.removeAttribute("title");
  } else if (matchCount === 0) {
    prevTab.textContent = "Preview";
    prevTab.disabled = true;
    prevTab.title = "No matching statblock to preview";
  }
}

function _renderStatblockBrowserPreview(entry) {
  const pane = getElementById("sbBrowserPreview");
  const loadBtn = getElementById("sbBrowserLoadBtn");
  if (!pane) return;
  pane.replaceChildren();

  if (!entry || !entry.sb) {
    appendText(pane, "p", "No statblocks match your current filters. Adjust or reset filters to browse the library.").className = "muted sbBrowserEmptyPreview";
    if (loadBtn) {
      loadBtn.disabled = true;
      loadBtn.title = "Select a statblock to load into the sheet";
    }
    return;
  }

  const sb = entry.sb;
  const model = buildStatblockPreviewModel(sb);
  if (loadBtn) {
    loadBtn.disabled = false;
    loadBtn.removeAttribute("title");
    loadBtn.textContent = _sbBrowserActionLabel || "Load into sheet";
  }

  // Header, Frameless Artwork & 1-click Preview Actions (Pass 5R.70d)
  const head = appendText(pane, "div", "");
  head.className = "sbBrowserPreviewHead";
  const hero = appendText(head, "div", "");
  hero.className = "sbBrowserPreviewHero";
  const heroInfo = appendText(hero, "div", "");
  heroInfo.className = "sbBrowserPreviewHeroInfo";
  const titleWrap = appendText(heroInfo, "div", "");
  titleWrap.className = "sbBrowserPreviewTitleWrap";
  appendText(titleWrap, "h3", sb.name);
  const metaLine = [
    [sb.size, sb.creatureType + (sb.subtype ? ` (${sb.subtype})` : "")].filter(Boolean).join(" "),
    sb.alignment
  ].filter(Boolean).join(", ");
  if (metaLine) appendText(titleWrap, "div", metaLine).className = "muted sbBrowserPreviewMeta";

  const taxonomy = entry.taxonomyLabel || [sb.encounterForm, sb.functionalFamily, sb.subFamily].filter(Boolean).join(" › ");
  const subRow = appendText(heroInfo, "div", "");
  subRow.className = "sbBrowserPreviewTaxonomy";
  if (taxonomy) appendText(subRow, "span", taxonomy).className = "muted";
  if (sb.source) {
    const srcPill = appendText(subRow, "span", sb.source);
    srcPill.className = "sbBrowserSourcePill";
  }

  if (typeof resolveStatblockArtwork === "function" && typeof createArtworkFigure === "function") {
    const sbArt = resolveStatblockArtwork(sb);
    if (sbArt) {
      const artSlot = document.createElement("div");
      artSlot.id = "sbBrowserPreviewArt";
      artSlot.className = "sbBrowserPreviewArt";
      const fig = createArtworkFigure(sbArt, {
        variant: "statblockPreview",
        onAllFailed: () => { artSlot.hidden = true; }
      });
      if (fig) {
        artSlot.append(fig);
        hero.append(artSlot);
      }
    }
  }

  const previewActions = appendText(head, "div", "");
  previewActions.className = "sbBrowserPreviewActions";
  const hasCurrent = Boolean(typeof app !== "undefined" && app.character);
  const pLoadBtn = appendText(previewActions, "button", _sbBrowserActionLabel || "Load into sheet");
  pLoadBtn.type = "button";
  pLoadBtn.id = "sbPreviewLoadBtn";
  pLoadBtn.className = "sbBrowserPrimaryBtn sbPreviewActionBtn";
  pLoadBtn.addEventListener("click", () => {
    _sbBrowserLoadIntoSheet(sb, !hasCurrent);
  });
  if (!_sbBrowserOnSelect) {
    const pSaveBtn = appendText(previewActions, "button", "Save as new slot");
    pSaveBtn.type = "button";
    pSaveBtn.id = "sbPreviewSaveSlotBtn";
    pSaveBtn.className = "sbPreviewActionBtn";
    pSaveBtn.addEventListener("click", () => {
      _sbBrowserLoadIntoSheet(sb, true, { explicitNewSlot: true });
    });
  }
  const pCustomizeBtn = appendText(previewActions, "button", "Customize copy");
  pCustomizeBtn.type = "button";
  pCustomizeBtn.id = "sbPreviewCustomizeBtn";
  pCustomizeBtn.className = "sbPreviewActionBtn";
  pCustomizeBtn.addEventListener("click", () => {
    _sbBrowserCustomizeCopy(sb);
  });

  // Compact stat tiles
  const tiles = appendText(pane, "div", "");
  tiles.className = "sbBrowserStatTiles";
  const tileData = [
    ["CR", `${sb.cr} (${entry.xp.toLocaleString()} XP)`],
    ["AC", sb.ac?.value + (sb.ac?.source ? ` (${sb.ac.source})` : "")],
    ["HP", sb.hp?.average + (sb.hp?.formula ? ` (${sb.hp.formula})` : "")],
    ["Speed", sb.speed?.raw || "30 ft."]
  ];
  for (const [k, v] of tileData) {
    const cell = appendText(tiles, "div", "");
    cell.className = "sbBrowserStatTile";
    appendText(cell, "span", k).className = "sbBrowserStatLabel";
    appendText(cell, "strong", String(v)).className = "sbBrowserStatVal";
  }

  // 6 Ability Scores strip
  if (sb.scores) {
    const abGrid = appendText(pane, "div", "");
    abGrid.className = "sbBrowserAbilities";
    for (const [full, abbr] of SB_ABILITY_KEYS) {
      const val = Number(sb.scores[full]) || 10;
      const cell = appendText(abGrid, "div", "");
      cell.className = "sbBrowserAbCell";
      appendText(cell, "span", abbr).className = "sbBrowserAbLabel";
      appendText(cell, "strong", _sbBrowserSigned(_sbBrowserMod(val)));
      appendText(cell, "small", String(val)).className = "muted";
    }
  }

  // Feature tags
  if (entry.tags.length) {
    const tagRow = appendText(pane, "div", "");
    tagRow.className = "sbBrowserTagRow";
    for (const t of entry.tags) {
      appendText(tagRow, "span", t).className = "sbBrowserTag";
    }
  }

  // Structured effects[] highlights
  if (model && model.effectsSummary.highlights.length) {
    const effSec = appendText(pane, "div", "");
    effSec.className = "sbBrowserPreviewSec sbPreviewEffectsSec";
    const effHead = appendText(effSec, "div", "");
    effHead.className = "sbPreviewSecHeader";
    appendText(effHead, "h4", "Structured Mechanics");
    if (model.effectsSummary.totalEffects > 0) {
      appendText(effHead, "span", `${model.effectsSummary.totalEffects} effect${model.effectsSummary.totalEffects === 1 ? "" : "s"}`).className = "muted sbPreviewSecMeta";
    }
    const hlWrap = appendText(effSec, "div", "");
    hlWrap.className = "sbPreviewEffectsGrid";
    const visibleHl = model.effectsSummary.highlights.slice(0, 8);
    for (const hl of visibleHl) {
      const pill = appendText(hlWrap, "span", "");
      pill.className = `sbPreviewEffectPill is-${hl.tone || "blue"}`;
      pill.dataset.effectKind = hl.kind;
      appendText(pill, "strong", hl.label);
      if (hl.detail) {
        appendText(pill, "span", hl.detail).className = "sbPreviewEffectDetail";
      }
    }
    if (model.effectsSummary.highlights.length > 8) {
      appendText(hlWrap, "span", `+${model.effectsSummary.highlights.length - 8} more`).className = "sbPreviewEffectPill is-neutral";
    }
  }

  // Saves & Skills facts
  const dl = appendText(pane, "dl", "");
  dl.className = "infoFacts sbBrowserFacts";
  const facts = [];
  if (sb.saves && Object.keys(sb.saves).length) {
    facts.push(["Saves", Object.entries(sb.saves).map(([k, v]) => `${k} ${_sbBrowserSigned(v)}`).join(", ")]);
  }
  if (sb.skills && Object.keys(sb.skills).length) {
    facts.push(["Skills", Object.entries(sb.skills).map(([k, v]) => `${k} ${_sbBrowserSigned(v)}`).join(", ")]);
  }
  for (const [k, v] of facts) {
    const row = appendText(dl, "div", "");
    if (String(v).length > 34) row.className = "is-wide";
    appendText(row, "dt", k);
    appendText(row, "dd", v);
  }
  if (!facts.length) dl.remove();

  // Defenses, Senses & Languages semantic pills
  if (model && model.defenses.hasAny) {
    const defSec = appendText(pane, "div", "");
    defSec.className = "sbBrowserPreviewSec sbPreviewDefenses";
    appendText(defSec, "h4", "Defenses, Senses & Languages");
    const defGroups = [
      ["Vulnerabilities", model.defenses.vulnerabilities, "is-vulnerability"],
      ["Resistances", model.defenses.resistances, "is-resistance"],
      ["Immunities", model.defenses.immunities, "is-immunity"],
      ["Condition Immunities", model.defenses.conditionImmunities, "is-cond-immunity"],
      ["Senses", model.defenses.senses, "is-sense"],
      ["Languages", model.defenses.languages, "is-language"]
    ];
    for (const [label, items, toneClass] of defGroups) {
      if (!items.length) continue;
      const grp = appendText(defSec, "div", "");
      grp.className = "sbDefenseGroup";
      appendText(grp, "span", label).className = "sbDefenseGroupLabel";
      const chipWrap = appendText(grp, "div", "");
      chipWrap.className = "sbDefenseChips";
      for (const itemText of items) {
        appendText(chipWrap, "span", itemText).className = `sbDefensePill ${toneClass}`;
      }
    }
  }

  // Casting summary cards
  if (model && model.casting.length) {
    const sec = appendText(pane, "div", "");
    sec.className = "sbBrowserPreviewSec sbPreviewCasting";
    appendText(sec, "h4", "Casting");
    for (const c of model.casting) {
      const card = appendText(sec, "div", "");
      card.className = "sbPreviewCastCard";
      const headLine = appendText(card, "div", "");
      headLine.className = "sbPreviewCastHead";
      appendText(headLine, "strong", c.title);
      const statChips = appendText(headLine, "div", "");
      statChips.className = "sbPreviewCastStats";
      if (c.ability) appendText(statChips, "span", c.ability).className = "sbPreviewBadge is-neutral";
      if (c.saveDC) appendText(statChips, "span", `DC ${c.saveDC}`).className = "sbPreviewBadge is-blue";
      if (c.attackBonus !== null) appendText(statChips, "span", `${_sbBrowserSigned(c.attackBonus)} to hit`).className = "sbPreviewBadge is-blue";
      if (c.points) appendText(statChips, "span", `${c.points} pts`).className = "sbPreviewBadge is-blue";
      if (c.maxPowerLevel) appendText(statChips, "span", `Max Lv ${c.maxPowerLevel}`).className = "sbPreviewBadge is-neutral";
      if (c.innate && c.tiers.length) {
        const innateSummary = c.tiers.map(t => `${t.tier}: ${t.list.length}`).join(" · ");
        appendText(statChips, "span", innateSummary).className = "sbPreviewBadge is-gold";
      }
      if (c.previewPowers.length) {
        const previewPowers = c.previewPowers.join(", ") + (c.extraPowersCount > 0 ? ` (+${c.extraPowersCount} more)` : "");
        appendText(card, "p", previewPowers).className = "muted sbBrowserCastPowers";
      }
    }
  }

  // Traits
  if (sb.traits?.length) {
    const sec = appendText(pane, "div", "");
    sec.className = "sbBrowserPreviewSec";
    appendText(sec, "h4", "Traits");
    const listEl = appendText(sec, "ul", "");
    listEl.className = "sbBrowserPreviewItems";
    for (const t of sb.traits) {
      const li = appendText(listEl, "li", "");
      const rowHead = appendText(li, "div", "");
      rowHead.className = "sbPreviewItemHead";
      appendText(rowHead, "strong", t.name);
      const tBadges = _sbBrowserExtractActionBadges(t, "trait");
      for (const b of tBadges) {
        appendText(rowHead, "span", b.text).className = `sbPreviewBadge is-${b.tone}`;
      }
      const clean = String(t.text || "").replace(/\*+/g, "").trim();
      if (clean) {
        appendText(li, "span", clean.length > 180 ? clean.slice(0, 177) + "…" : clean).className = "sbPreviewItemText";
      }
    }
  }

  // Actions / Bonus Actions / Reactions / Legendary / Lair Actions with structured badges
  if (model && model.actionSections.length) {
    for (const aSec of model.actionSections) {
      const sec = appendText(pane, "div", "");
      sec.className = "sbBrowserPreviewSec";
      appendText(sec, "h4", aSec.title);
      const listEl = appendText(sec, "ul", "");
      listEl.className = "sbBrowserPreviewItems";
      for (const it of aSec.items) {
        const li = appendText(listEl, "li", "");
        if (it.name || it.badges.length) {
          const rowHead = appendText(li, "div", "");
          rowHead.className = "sbPreviewItemHead";
          if (it.name) appendText(rowHead, "strong", it.name);
          for (const b of it.badges) {
            appendText(rowHead, "span", b.text).className = `sbPreviewBadge is-${b.tone}`;
          }
        }
        if (it.summary) {
          appendText(li, "span", it.summary).className = "sbPreviewItemText";
        }
      }
    }
  }

  // Vehicle Components
  if (sb.components?.length) {
    const sec = appendText(pane, "div", "");
    sec.className = "sbBrowserPreviewSec";
    appendText(sec, "h4", "Vehicle Components");
    const listEl = appendText(sec, "ul", "");
    listEl.className = "sbBrowserPreviewItems";
    for (const c of sb.components) {
      const li = appendText(listEl, "li", "");
      const bits = [c.ac?.value ? `AC ${c.ac.value}` : "", c.hp?.average ? `HP ${c.hp.average}` : ""].filter(Boolean).join(" · ");
      appendText(li, "strong", c.name + (bits ? ` (${bits})` : ""));
    }
  }
}

function _renderStatblockTreeNav(fullTree, filteredTree, hasNonPathFilters) {
  const resolved = resolveStatblockTreeNode(fullTree, _sbBrowserState.taxonomyPath);
  if (resolved.validPath.length !== _sbBrowserState.taxonomyPath.length) {
    _sbBrowserState.taxonomyPath = resolved.validPath.slice();
  }

  const upBtn = getElementById("sbBrowserUpBtn");
  if (upBtn) {
    upBtn.hidden = resolved.validPath.length === 0;
  }

  const crumbNav = getElementById("sbBrowserBreadcrumbs");
  if (crumbNav) {
    crumbNav.replaceChildren();
    resolved.breadcrumbs.forEach((crumb, idx) => {
      if (idx > 0) {
        const sep = document.createElement("span");
        sep.className = "sbTreeCrumbSep";
        sep.setAttribute("aria-hidden", "true");
        sep.textContent = "\u203a";
        crumbNav.append(sep);
      }
      const liveNode = _findTreeNode(filteredTree, crumb.path);
      const liveCount = liveNode ? liveNode.count : 0;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sbTreeCrumbBtn" + (crumb.isCurrent ? " is-current" : "");
      btn.dataset.crumbDepth = String(crumb.path.length);
      btn.dataset.crumbPath = crumb.path.join(" > ");
      if (crumb.isCurrent) btn.setAttribute("aria-current", "location");
      appendText(btn, "span", crumb.label);
      appendText(btn, "span", String(liveCount)).className = "sbTreeCount";
      btn.addEventListener("click", () => {
        _sbBrowserState.taxonomyPath = crumb.path.slice();
        _sbBrowserState.page = 0;
        _renderStatblockBrowser();
      });
      crumbNav.append(btn);
    });
  }

  const branchesEl = getElementById("sbBrowserTreeBranches");
  if (branchesEl) {
    branchesEl.replaceChildren();
    const isLeafActive = Boolean(resolved.node && resolved.node.isLeaf && resolved.parentNode);
    const displayParent = isLeafActive ? resolved.parentNode : resolved.node;
    const rawChildren = displayParent ? displayParent.children : [];

    branchesEl.setAttribute(
      "aria-label",
      isLeafActive
        ? `Subcategories in ${displayParent.name}`
        : (resolved.validPath.length === 0 ? "Browse encounter forms" : `Subcategories in ${resolved.node.name}`)
    );

    let shownCount = 0;
    for (const child of rawChildren) {
      const liveChild = _findTreeNode(filteredTree, child.path);
      const liveCount = liveChild ? liveChild.count : 0;
      const isSelectedLeaf = isLeafActive && child.name === resolved.node.name;
      if (hasNonPathFilters && liveCount === 0 && !isSelectedLeaf) continue;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sbTreeBranchBtn" + (child.isLeaf ? " is-leaf" : " is-branch") + (isSelectedLeaf ? " is-active" : "");
      btn.dataset.treeSegment = child.name;
      btn.dataset.treePath = child.path.join(" > ");
      btn.dataset.treeDepth = String(child.depth);
      btn.dataset.treeLeaf = String(child.isLeaf);
      if (child.depth === 1) btn.dataset.form = child.name;
      if (child.isLeaf) btn.setAttribute("aria-pressed", String(isSelectedLeaf));

      appendText(btn, "span", child.name).className = "sbTreeBranchLabel";
      appendText(btn, "span", String(liveCount)).className = "sbTreeCount";
      if (!child.isLeaf) {
        const chev = appendText(btn, "span", "\u203a");
        chev.className = "sbTreeChevron";
        chev.setAttribute("aria-hidden", "true");
      }

      btn.addEventListener("click", () => {
        if (isSelectedLeaf) {
          _sbBrowserState.taxonomyPath = resolved.parentNode.path.slice();
        } else {
          _sbBrowserState.taxonomyPath = child.path.slice();
        }
        _sbBrowserState.page = 0;
        _renderStatblockBrowser();
      });
      branchesEl.append(btn);
      shownCount += 1;
    }

    if (shownCount === 0) {
      const msg = appendText(branchesEl, "span", "No subcategories match the active filters.");
      msg.className = "muted sbTreeEmptyHint";
    }
  }

  return resolved;
}

function _captureStatblockBrowserFocus() {
  const dlg = getElementById("statblockBrowserModal");
  const ae = typeof document !== "undefined" ? document.activeElement : null;
  if (!dlg || !dlg.open || !ae || !dlg.contains(ae)) return null;
  if (ae.classList?.contains("sbTreeBranchBtn")) {
    return { kind: "treeBranch", path: ae.dataset.treePath || "", leaf: ae.dataset.treeLeaf === "true" };
  }
  if (ae.classList?.contains("sbTreeCrumbBtn")) {
    return { kind: "treeCrumb", path: ae.dataset.crumbPath || "" };
  }
  if (ae.classList?.contains("sbBrowserSelectBtn")) {
    const row = ae.closest(".sbBrowserRow");
    return { kind: "listRow", id: row?.dataset?.statblockId || "" };
  }
  if (ae.id) {
    return { kind: "id", id: ae.id };
  }
  return null;
}

function _restoreStatblockBrowserFocus(focusInfo) {
  if (!focusInfo) return;
  const dlg = getElementById("statblockBrowserModal");
  if (!dlg || !dlg.open) return;
  const tryFocus = el => (typeof focusVisibleElement === "function")
    ? focusVisibleElement(el)
    : Boolean(el && el.isConnected && !el.hidden && !el.disabled && typeof el.focus === "function" && (el.focus({ preventScroll: true }), document.activeElement === el));
  const esc = v => (typeof escapeCssAttrValue === "function") ? escapeCssAttrValue(v) : String(v);
  if (focusInfo.kind === "treeBranch") {
    const escaped = esc(focusInfo.path);
    if (focusInfo.leaf && tryFocus(dlg.querySelector(`.sbTreeBranchBtn[data-tree-path="${escaped}"]`))) return;
    if (tryFocus(dlg.querySelector(".sbTreeBranchBtn"))) return;
    if (tryFocus(dlg.querySelector(".sbTreeCrumbBtn.is-current"))) return;
    tryFocus(getElementById("sbBrowserSearch"));
    return;
  }
  if (focusInfo.kind === "treeCrumb") {
    const escaped = esc(focusInfo.path);
    if (tryFocus(dlg.querySelector(`.sbTreeCrumbBtn[data-crumb-path="${escaped}"]`))) return;
    if (tryFocus(dlg.querySelector(".sbTreeCrumbBtn.is-current"))) return;
    tryFocus(getElementById("sbBrowserSearch"));
    return;
  }
  if (focusInfo.kind === "listRow" && focusInfo.id) {
    const escaped = esc(focusInfo.id);
    const rowBtn = dlg.querySelector(`.sbBrowserRow[data-statblock-id="${escaped}"] .sbBrowserSelectBtn`);
    if (tryFocus(rowBtn)) return;
  }
  if (focusInfo.kind === "id") {
    const el = getElementById(focusInfo.id);
    if (tryFocus(el)) return;
    if (focusInfo.id === "sbBrowserUpBtn") {
      if (tryFocus(dlg.querySelector(".sbTreeCrumbBtn.is-current"))) return;
    } else if (focusInfo.id === "sbBrowserPrevPage") {
      if (tryFocus(getElementById("sbBrowserNextPage"))) return;
    } else if (focusInfo.id === "sbBrowserNextPage") {
      if (tryFocus(getElementById("sbBrowserPrevPage"))) return;
    } else if (focusInfo.id === "sbBrowserWidenSearchBtn") {
      if (tryFocus(dlg.querySelector(".sbTreeCrumbBtn.is-current"))) return;
    }
    tryFocus(getElementById("sbBrowserSearch"));
  }
}

function _renderStatblockBrowser(renderOpts = {}) {
  const savedFocus = renderOpts.restoreListFocus ? null : _captureStatblockBrowserFocus();
  const indexed = buildStatblockBrowserIndex();
  const opts = getStatblockFilterOptions(indexed, _sbBrowserState.taxonomyPath[0] || "");
  const hasNonPathFilters = _sbBrowserHasNonPathFilters();

  // Sync inputs
  const searchEl = getElementById("sbBrowserSearch");
  if (searchEl && searchEl.value !== _sbBrowserState.query) searchEl.value = _sbBrowserState.query;
  const sortEl = getElementById("sbBrowserSort");
  if (sortEl) sortEl.value = _sbBrowserState.sort;
  const resetBtn = getElementById("sbBrowserResetBtn");
  if (resetBtn) resetBtn.hidden = !_sbBrowserHasActiveFilters();

  // Populate crisp filter controls (Source: 3 options; CR Min/Max: numeric metadata)
  _populateSelect(getElementById("sbBrowserSourceFilter"), "All sources", opts.sources, _sbBrowserState.source);
  const crOpts = opts.crs.map(c => ({ value: String(c.numeric), label: "CR " + c.cr }));
  _populateSelect(getElementById("sbBrowserCrMin"), "Min CR", crOpts, _sbBrowserState.crMin);
  _populateSelect(getElementById("sbBrowserCrMax"), "Max CR", crOpts, _sbBrowserState.crMax);

  // Build full & filter-scoped N-level trees and render breadcrumbs + branches
  const scopedWithoutPath = filterAndSortStatblocks(indexed, {
    query: _sbBrowserState.query,
    source: _sbBrowserState.source,
    crMin: _sbBrowserState.crMin,
    crMax: _sbBrowserState.crMax,
    sort: _sbBrowserState.sort
  });
  const fullTree = buildStatblockTaxonomyTree(indexed);
  const filteredTree = buildStatblockTaxonomyTree(scopedWithoutPath);
  const resolved = _renderStatblockTreeNav(fullTree, filteredTree, hasNonPathFilters);

  // Filter & sort within active taxonomy path
  const matches = filterAndSortStatblocks(indexed, _sbBrowserState);
  const totalPages = Math.max(1, Math.ceil(matches.length / SB_BROWSER_PAGE_SIZE));
  if (_sbBrowserState.page >= totalPages) _sbBrowserState.page = totalPages - 1;
  if (_sbBrowserState.page < 0) _sbBrowserState.page = 0;

  const start = _sbBrowserState.page * SB_BROWSER_PAGE_SIZE;
  const pageItems = matches.slice(start, start + SB_BROWSER_PAGE_SIZE);

  // Maintain selection
  let selectedEntry = matches.find(m => m.id === _sbBrowserState.selectedId) || null;
  if (!selectedEntry && pageItems.length) {
    selectedEntry = pageItems[0];
    _sbBrowserState.selectedId = selectedEntry.id;
  } else if (!selectedEntry) {
    _sbBrowserState.selectedId = "";
  }

  // Counts & pagination
  const countEl = getElementById("sbBrowserCount");
  if (countEl) {
    countEl.textContent = matches.length === indexed.length
      ? `${indexed.length} statblocks`
      : `${matches.length} of ${indexed.length} statblocks`;
  }
  const pageStatusEl = getElementById("sbBrowserPageStatus");
  if (pageStatusEl) {
    pageStatusEl.textContent = matches.length
      ? `Showing ${start + 1}–${start + pageItems.length} of ${matches.length}`
      : "0 matches";
  }
  const pagesNav = getElementById("sbBrowserPages");
  const prevBtn = getElementById("sbBrowserPrevPage");
  const nextBtn = getElementById("sbBrowserNextPage");
  if (pagesNav && prevBtn && nextBtn) {
    pagesNav.hidden = matches.length <= SB_BROWSER_PAGE_SIZE;
    prevBtn.disabled = _sbBrowserState.page <= 0;
    if (prevBtn.disabled) prevBtn.title = "Already on first page";
    else prevBtn.removeAttribute("title");
    nextBtn.disabled = _sbBrowserState.page >= totalPages - 1;
    if (nextBtn.disabled) nextBtn.title = "Already on last page";
    else nextBtn.removeAttribute("title");
  }

  // New slot checkbox (hidden in companion attach mode)
  const hasCurrent = Boolean(typeof app !== "undefined" && app.character);
  const newSlotWrap = getElementById("sbBrowserNewSlotWrap");
  const newSlotLbl = getElementById("sbBrowserNewSlotLabel");
  if (newSlotWrap && newSlotLbl) {
    if (hasCurrent && !_sbBrowserOnSelect) {
      newSlotWrap.hidden = false;
      newSlotLbl.textContent = "Save as new slot (keep " + (app.character.profile?.name || "current sheet") + ")";
    } else {
      newSlotWrap.hidden = true;
    }
  }
  const mainLoadBtn = getElementById("sbBrowserLoadBtn");
  if (mainLoadBtn) mainLoadBtn.textContent = _sbBrowserActionLabel || "Load into sheet";

  // Render list rows
  const listEl = getElementById("sbBrowserList");
  const atLeaf = Boolean(resolved.node && resolved.node.isLeaf);
  if (listEl) {
    listEl.replaceChildren();
    if (!pageItems.length) {
      const emptyWrap = appendText(listEl, "div", "");
      emptyWrap.className = "sbBrowserEmptyState";
      appendText(emptyWrap, "p", "No statblocks match your current category and filters.").className = "muted sbBrowserEmptyList";
      if (_sbBrowserState.taxonomyPath.length > 0 && scopedWithoutPath.length > 0) {
        const widenBtn = appendText(emptyWrap, "button", `Show ${scopedWithoutPath.length} matches across all categories`);
        widenBtn.type = "button";
        widenBtn.id = "sbBrowserWidenSearchBtn";
        widenBtn.addEventListener("click", () => {
          _sbBrowserState.taxonomyPath = [];
          _sbBrowserState.page = 0;
          _renderStatblockBrowser();
        });
      }
    } else {
      for (const item of pageItems) {
        const isSel = selectedEntry && item.id === selectedEntry.id;
        const row = appendText(listEl, "div", "");
        row.className = "item sbBrowserRow" + (isSel ? " is-selected" : "");
        row.setAttribute("role", "listitem");
        row.dataset.statblockId = item.id;

        const selBtn = appendText(row, "button", "");
        selBtn.type = "button";
        selBtn.className = "rowTrigger sbBrowserSelectBtn";
        selBtn.setAttribute("aria-pressed", String(Boolean(isSel)));

        const topLine = appendText(selBtn, "span", "");
        topLine.className = "sbBrowserRowTop";
        appendText(topLine, "strong", item.name);
        appendText(topLine, "span", "CR " + item.cr).className = "sbBrowserCrBadge";

        const subParts = atLeaf
          ? [item.canonicalType, `AC ${item.ac}`, `HP ${item.hp}`, item.source]
          : [item.subFamily, item.canonicalType, `AC ${item.ac}`, `HP ${item.hp}`, item.source];
        appendText(selBtn, "small", subParts.filter(Boolean).join(" · ")).className = "muted";

        selBtn.addEventListener("click", () => {
          _sbBrowserState.selectedId = item.id;
          if (typeof window !== "undefined" && window.innerWidth <= 760) {
            _sbBrowserState.mobilePane = "preview";
          }
          _renderStatblockBrowser({ restoreListFocus: !(typeof window !== "undefined" && window.innerWidth <= 760) });
        });

        const right = appendText(row, "div", "");
        right.className = "rowActions";
        const loadNowBtn = appendText(right, "button", _sbBrowserOnSelect ? "Attach" : "Load");
        loadNowBtn.type = "button";
        loadNowBtn.className = "sbBrowserQuickLoadBtn";
        loadNowBtn.setAttribute("aria-label", _sbBrowserOnSelect ? ("Attach " + item.name + " as companion") : ("Load " + item.name + " into sheet"));
        loadNowBtn.addEventListener("click", () => {
          const asNewSlot = Boolean(getElementById("sbBrowserNewSlot")?.checked);
          _sbBrowserLoadIntoSheet(item.sb, asNewSlot);
        });
      }
    }
  }

  // Render preview pane & sync mobile tabs
  _renderStatblockBrowserPreview(selectedEntry);
  _syncMobilePaneTabs(selectedEntry ? selectedEntry.name : "", matches.length);

  if (renderOpts.restoreListFocus && selectedEntry) {
    const activeRow = listEl?.querySelector(`.sbBrowserRow[data-statblock-id="${CSS.escape(selectedEntry.id)}"]`);
    const activeBtn = activeRow?.querySelector(".sbBrowserSelectBtn");
    if (activeBtn) activeBtn.focus({ preventScroll: true });
    if (activeRow && typeof activeRow.scrollIntoView === "function") {
      activeRow.scrollIntoView({ block: "nearest" });
    }
  } else if (savedFocus) {
    _restoreStatblockBrowserFocus(savedFocus);
  }
}

function openStatblockBrowserModal(trigger = null, opts = {}) {
  const dlg = _ensureStatblockBrowserModal();
  dlg._trigger = trigger || document.activeElement || null;
  _sbBrowserOnSelect = typeof opts?.onSelect === "function" ? opts.onSelect : null;
  _sbBrowserOnCancel = typeof opts?.onCancel === "function" ? opts.onCancel : null;
  _sbBrowserActionLabel = typeof opts?.actionLabel === "string" ? opts.actionLabel : "";
  _sbBrowserState.mobilePane = "list";
  _renderStatblockBrowser();
  if (!dlg.open) dlg.showModal();
  getElementById("sbBrowserSearch")?.focus();
}
