// Website-specific names, presentation fields and compatibility decisions live here.
const supportedBuilder = "0.7.6";
const _IMPORTER_SKIP_RESOURCE_IDS = new Set(["forcePoints", "techPoints", "tempForce", "tempTech", "superiority", "hitDice"]);
const finiteOr = (value, fallback = 0) => typeof value === "number" && Number.isFinite(value) ? value : fallback;
const finiteOrNull = value => typeof value === "number" && Number.isFinite(value) ? value : null;
const nonnegative = value => Math.max(0, Math.floor(finiteOr(value)));
const _nonnegCount = v => {
  const n = typeof v === "number" ? v : (typeof v === "string" && v.trim() !== "" ? Number(v.trim()) : NaN);
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
};
function foldImporterResourceKey(raw) {
  return String(raw || "")
    .replace(/[\u2018\u2019\u02BC\u0060\u00B4]/g, "'")
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}
function foldImporterResourceSlug(raw) {
  return foldImporterResourceKey(raw)
    .replace(/'/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
function _hasFrenziedApproach(profile, session) {
  if (normalizeName(session?.approach || "") === "frenzied approach") return true;
  if (session?.approaches && typeof session.approaches === "object") {
    for (const arch of Object.values(session.approaches)) {
      if (normalizeName(arch || "") === "frenzied approach") return true;
    }
  }
  return Array.isArray(profile?.classes) && profile.classes.some(c =>
    normalizeName(c?.name || "") === "berserker" && normalizeName(c?.archetype || "") === "frenzied approach"
  );
}
function _buildImporterResourceLookup(profile, session) {
  const byKey = new Map();
  const bySlug = new Map();
  const byId = new Map();
  const register = (entry, aliases = []) => {
    if (!entry?.id || byId.has(entry.id)) return;
    byId.set(entry.id, entry);
    const idRaw = String(entry.id);
    const idTail = idRaw.includes(":") ? idRaw.split(":").slice(1).join(":") : "";
    const idCamel = idRaw.replace(/([a-z0-9])([A-Z])/g, "$1 $2");
    const idTailCamel = idTail ? idTail.replace(/([a-z0-9])([A-Z])/g, "$1 $2") : "";
    const labelRaw = String(entry.label || "");
    const baseLabel = labelRaw.replace(/\s*[\[\(][^\]\)]*[\]\)]/g, "").trim();
    const candidates = [idRaw, idCamel, idTail, idTailCamel, labelRaw, baseLabel, ...aliases];
    for (const cand of candidates) {
      const k = foldImporterResourceKey(cand);
      if (k && !byKey.has(k)) byKey.set(k, entry);
      const s = foldImporterResourceSlug(cand);
      if (s && !bySlug.has(s)) bySlug.set(s, entry);
    }
  };
  for (const r of characterResources(profile, session)) {
    if (!r?.id || _IMPORTER_SKIP_RESOURCE_IDS.has(r.id) || /^(hlc|hitDice|effCharge|statblock):/.test(r.id)) continue;
    const aliases = (r.id === "fyrnock_leap" || r.id === "leap") ? ["leap", "jump"] : [];
    register(r, aliases);
  }
  if (_hasFrenziedApproach(profile, session) && !byId.has("frenzy")) {
    register({ id: "frenzy", label: "Frenzy", max: 0, syntheticCounter: true });
  }
  return { byKey, bySlug, byId };
}
function _resolveImporterResourcePool(lookup, rawName) {
  if (!lookup || !rawName) return null;
  const k = foldImporterResourceKey(rawName);
  if (k && lookup.byKey.has(k)) return lookup.byKey.get(k);
  const s = foldImporterResourceSlug(rawName);
  if (s && lookup.bySlug.has(s)) return lookup.bySlug.get(s);
  return null;
}
function _writeImporterSpentValue(session, pool, rawCount) {
  if (!session || !pool?.id) return;
  if (!session.spent || typeof session.spent !== "object") session.spent = {};
  const used = _nonnegCount(rawCount);
  const val = pool.max > 0 ? Math.min(used, pool.max) : used;
  session.spent[pool.id] = val;
  if (pool.id === "calmAndCollected") session.spent.calm_and_collected = val;
  if (pool.id === "superiorityMasteryD4") session.spent.superiority_mastery_d4 = val;
}
function _collectNoteResourceSuggestions(profile, session, previewProfile, previewSession, rawFtu) {
  const suggestions = {};
  const suggestionMeta = {};
  const notesText = typeof profile?.notes === "string" ? profile.notes : "";
  if (!notesText.trim()) return { suggestions, suggestionMeta };
  const baseLookup = _buildImporterResourceLookup(profile, session);
  const previewLookup = _buildImporterResourceLookup(previewProfile, previewSession);
  const coveredByStructured = new Set();
  if (rawFtu && typeof rawFtu === "object" && !Array.isArray(rawFtu)) {
    for (const [rk, rv] of Object.entries(rawFtu)) {
      if (typeof rv !== "number" && !(typeof rv === "string" && rv.trim() !== "")) continue;
      const m = _resolveImporterResourcePool(previewLookup, rk);
      if (m?.id) coveredByStructured.add(m.id);
    }
  }
  for (const rawLine of notesText.split(/\r?\n/)) {
    const match = rawLine.match(/^\s*(.+?)\s+used\s+(\d+)\s+times?\b/i);
    if (!match) continue;
    const rawName = String(match[1] || "").replace(/^[\s•*·\-]+/, "").trim();
    const count = _nonnegCount(match[2]);
    if (!rawName || count <= 0) continue;
    const pool = _resolveImporterResourcePool(previewLookup, rawName);
    if (!pool?.id || coveredByStructured.has(pool.id) || (pool.id in suggestions)) continue;
    suggestions[pool.id] = count;
    suggestionMeta[pool.id] = {
      id: pool.id,
      label: pool.label || pool.id,
      max: Number(pool.max) || 0,
      requiresApproach: !baseLookup.byId.has(pool.id),
      sourceText: rawName
    };
  }
  return { suggestions, suggestionMeta };
}
function _applyWebsiteFeaturesTimesUsed(profile, session, rawFtu) {
  if (!rawFtu || typeof rawFtu !== "object" || Array.isArray(rawFtu)) return;
  const entries = Object.entries(rawFtu);
  if (!entries.length) return;
  const lookup = _buildImporterResourceLookup(profile, session);
  for (const [rk, rv] of entries) {
    const used = _nonnegCount(rv);
    const m = used > 0 ? _resolveImporterResourcePool(lookup, rk) : null;
    if (!m) continue;
    _writeImporterSpentValue(session, m, used);
  }
}
function _clampWebsiteImportedResources(profile, session) {
  if (!profile || !session) return;
  session.highLevelCasting = defaultHighLevelCasting(session.highLevelCasting);
  const c = castingStats(profile, session);
  session.forceUsed = clamp(_nonnegCount(session.forceUsed), 0, Math.max(0, Number(c.forceMax) || 0));
  session.techUsed = clamp(_nonnegCount(session.techUsed), 0, Math.max(0, Number(c.techMax) || 0));
  session.superiorityUsed = clamp(_nonnegCount(session.superiorityUsed), 0, Math.max(0, Number(superiorityStats(profile, session).qty) || 0));
  if (session.spent && typeof session.spent === "object") {
    for (const r of characterResources(profile, session)) {
      if (r?.id && (r.id in session.spent)) session.spent[r.id] = clamp(_nonnegCount(session.spent[r.id]), 0, Math.max(0, Number(r.max) || 0));
    }
  }
}

function detectArchetype(className, baseClass, rawFeatures) {
  if (typeof baseClass?.archetype === "string" && baseClass.archetype.trim()) {
    const exact = archetypeRecord(baseClass.archetype, className);
    return exact ? exact.name : baseClass.archetype.trim();
  }
  if (typeof baseClass?.archetype?.name === "string" && baseClass.archetype.name.trim()) {
    const exact = archetypeRecord(baseClass.archetype.name, className);
    return exact ? exact.name : baseClass.archetype.name.trim();
  }
  if (!rawFeatures.length || typeof SW5E_ARCHETYPES === "undefined") return "";
  const candidates = SW5E_ARCHETYPES.filter(a => normalizeName(a.className) === normalizeName(className));
  const featureNames = new Set(rawFeatures.map(f => normalizeName(f.name)));
  const featureTexts = rawFeatures.map(f => (f.name + " " + f.content).toLowerCase()).join("\n");

  let bestName = "";
  let bestScore = 0;
  for (const arch of candidates) {
    let score = 0;
    if (featureTexts.includes(arch.name.toLowerCase())) score += 4;
    for (const heading of arch.features || []) {
      const h = normalizeName(heading);
      if (h.length < 4) continue;
      if (featureNames.has(h)) score += 3;
      else if ([...featureNames].some(fn => fn.includes(h) || h.includes(fn))) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestName = arch.name;
    }
  }
  return bestScore >= 3 ? bestName : "";
}


function extractWebsiteImportTweaks(raw, allEquipment = []) {
  const out = [];
  if (!raw || typeof raw !== "object") return out;
  const fmtSigned = n => (n >= 0 ? ("+" + n) : ("−" + Math.abs(n)));
  const push = rec => {
    out.push({
      status: "pending",
      matchKind: "manual",
      matchSummary: "",
      matchedSources: [],
      statKey: "",
      itemId: "",
      elementKey: "",
      ...rec
    });
  };

  // 1. Ability score, saving throw, and skill numeric tweaks (individual records, never grouped)
  for (const ability of abilities) {
    const abNode = raw.tweaks?.abilityScores?.[ability];
    if (!abNode || typeof abNode !== "object") continue;
    const scoreNode = abNode.score || abNode;
    const scBonus = finiteOr(scoreNode?.bonus, 0);
    const scOverride = finiteOrNull(scoreNode?.override);
    if (scBonus !== 0) {
      push({
        id: "tweak:ability:" + ability + ":bonus",
        category: "ability",
        target: ability,
        field: "bonus",
        mode: "bonus",
        value: scBonus,
        statKey: "ability:" + ability,
        label: ability + " " + fmtSigned(scBonus)
      });
    }
    if (scOverride !== null) {
      push({
        id: "tweak:ability:" + ability + ":override",
        category: "ability",
        target: ability,
        field: "override",
        mode: "override",
        value: scOverride,
        statKey: "ability:" + ability,
        label: ability + " override " + scOverride
      });
    }
    const svNode = abNode.savingThrow;
    if (svNode && typeof svNode === "object") {
      const svBonus = finiteOr(svNode.bonus, 0);
      const svOverride = finiteOrNull(svNode.override);
      if (svBonus !== 0) {
        push({
          id: "tweak:save:" + ability + ":bonus",
          category: "save",
          target: ability,
          field: "bonus",
          mode: "bonus",
          value: svBonus,
          statKey: "save:" + ability,
          label: ability + " Save " + fmtSigned(svBonus)
        });
      }
      if (svOverride !== null) {
        push({
          id: "tweak:save:" + ability + ":override",
          category: "save",
          target: ability,
          field: "override",
          mode: "override",
          value: svOverride,
          statKey: "save:" + ability,
          label: ability + " Save override " + fmtSigned(svOverride)
        });
      }
    }
  }

  for (const [skillName, ability] of Object.entries(skills)) {
    const skNode = raw.tweaks?.abilityScores?.[ability]?.skills?.[skillName];
    if (!skNode || typeof skNode !== "object") continue;
    const skBonus = finiteOr(skNode.bonus, 0);
    const skOverride = finiteOrNull(skNode.override);
    if (skBonus !== 0) {
      push({
        id: "tweak:skill:" + skillName + ":bonus",
        category: "skill",
        target: skillName,
        field: "bonus",
        mode: "bonus",
        value: skBonus,
        statKey: "skill:" + skillName,
        label: skillName + " " + fmtSigned(skBonus)
      });
    }
    if (skOverride !== null) {
      push({
        id: "tweak:skill:" + skillName + ":override",
        category: "skill",
        target: skillName,
        field: "override",
        mode: "override",
        value: skOverride,
        statKey: "skill:" + skillName,
        label: skillName + " override " + fmtSigned(skOverride)
      });
    }
  }

  // 2. Hit Points maximum tweaks
  const hpBonus = finiteOr(raw.tweaks?.hitPoints?.maximum?.bonus, 0);
  const hpOverride = finiteOrNull(raw.tweaks?.hitPoints?.maximum?.override);
  if (hpBonus !== 0) {
    push({
      id: "tweak:hpMax:bonus",
      category: "hpMax",
      target: "Max HP",
      field: "bonus",
      mode: "bonus",
      value: hpBonus,
      statKey: "hpMax",
      label: "Max HP " + fmtSigned(hpBonus)
    });
  }
  if (hpOverride !== null) {
    push({
      id: "tweak:hpMax:override",
      category: "hpMax",
      target: "Max HP",
      field: "override",
      mode: "override",
      value: hpOverride,
      statKey: "hpMax",
      label: "Max HP override " + hpOverride
    });
  }

  // 3. Armor Class tweaks
  const acBonus = finiteOr(raw.tweaks?.armorClass?.bonus, 0);
  const acOverride = finiteOrNull(raw.tweaks?.armorClass?.override);
  if (acBonus !== 0) {
    push({
      id: "tweak:ac:bonus",
      category: "ac",
      target: "Armor Class",
      field: "bonus",
      mode: "bonus",
      value: acBonus,
      statKey: "ac",
      label: "Armor Class " + fmtSigned(acBonus)
    });
  }
  if (acOverride !== null) {
    push({
      id: "tweak:ac:override",
      category: "ac",
      target: "Armor Class",
      field: "override",
      mode: "override",
      value: acOverride,
      statKey: "ac",
      label: "Armor Class override " + acOverride
    });
  }

  // 4. Initiative tweaks
  const initBonus = finiteOr(raw.tweaks?.initiative?.bonus, 0);
  const initOverride = finiteOrNull(raw.tweaks?.initiative?.override);
  if (initBonus !== 0) {
    push({
      id: "tweak:initiative:bonus",
      category: "initiative",
      target: "Initiative",
      field: "bonus",
      mode: "bonus",
      value: initBonus,
      statKey: "initiative",
      label: "Initiative " + fmtSigned(initBonus)
    });
  }
  if (initOverride !== null) {
    push({
      id: "tweak:initiative:override",
      category: "initiative",
      target: "Initiative",
      field: "override",
      mode: "override",
      value: initOverride,
      statKey: "initiative",
      label: "Initiative override " + fmtSigned(initOverride)
    });
  }

  // 5. Unarmed strike tweaks (individual records per field)
  const uRaw = raw.tweaks?.unarmed;
  if (uRaw && typeof uRaw === "object") {
    const uDie = nonnegative(uRaw.damageDice?.dieSize);
    const uHitB = finiteOr(uRaw.toHit?.bonus, 0);
    const uHitOv = finiteOrNull(uRaw.toHit?.override);
    const uDmgB = finiteOr(uRaw.damage?.bonus, 0);
    const uDmgOv = typeof uRaw.damage?.override === "string" && uRaw.damage.override.trim() ? uRaw.damage.override.trim() : null;
    if (uDie > 0) {
      push({
        id: "tweak:unarmed:dieSize",
        category: "unarmed",
        target: "Unarmed strike",
        field: "dieSize",
        mode: "override",
        value: "1d" + uDie,
        rawValue: uDie,
        elementKey: "weapon:unarmed",
        label: "Unarmed strike die 1d" + uDie
      });
    }
    if (uHitB !== 0) {
      push({
        id: "tweak:unarmed:toHitBonus",
        category: "unarmed",
        target: "Unarmed strike",
        field: "toHitBonus",
        mode: "bonus",
        value: uHitB,
        elementKey: "weapon:unarmed",
        label: "Unarmed strike to-hit " + fmtSigned(uHitB)
      });
    }
    if (uHitOv !== null) {
      push({
        id: "tweak:unarmed:toHitOverride",
        category: "unarmed",
        target: "Unarmed strike",
        field: "toHitOverride",
        mode: "override",
        value: uHitOv,
        elementKey: "weapon:unarmed",
        label: "Unarmed strike to-hit override " + fmtSigned(uHitOv)
      });
    }
    if (uDmgB !== 0) {
      push({
        id: "tweak:unarmed:damageBonus",
        category: "unarmed",
        target: "Unarmed strike",
        field: "damageBonus",
        mode: "bonus",
        value: uDmgB,
        elementKey: "weapon:unarmed",
        label: "Unarmed strike damage " + fmtSigned(uDmgB)
      });
    }
    if (uDmgOv !== null) {
      push({
        id: "tweak:unarmed:damageOverride",
        category: "unarmed",
        target: "Unarmed strike",
        field: "damageOverride",
        mode: "override",
        value: uDmgOv,
        elementKey: "weapon:unarmed",
        label: "Unarmed strike damage override " + uDmgOv
      });
    }
  }

  // 6. Equipment & custom equipment item tweaks (individual records per item × field)
  for (const eq of (Array.isArray(allEquipment) ? allEquipment : [])) {
    if (!eq || !eq.id) continue;
    const storeKind = itemOverrideKindFor(eq);
    const elKey = storeKind + ":" + eq.id;
    if (eq.attackBonus) {
      push({
        id: "tweak:item:" + eq.id + ":attackBonus",
        category: "item",
        target: eq.name,
        itemId: eq.id,
        elementKey: elKey,
        field: "attackBonus",
        mode: "bonus",
        value: eq.attackBonus,
        label: eq.name + " to-hit " + fmtSigned(eq.attackBonus)
      });
    }
    if (eq.toHitOverride !== null && eq.toHitOverride !== undefined) {
      push({
        id: "tweak:item:" + eq.id + ":toHitOverride",
        category: "item",
        target: eq.name,
        itemId: eq.id,
        elementKey: elKey,
        field: "toHitOverride",
        mode: "override",
        value: eq.toHitOverride,
        label: eq.name + " to-hit override " + fmtSigned(eq.toHitOverride)
      });
    }
    if (eq.damageBonus) {
      push({
        id: "tweak:item:" + eq.id + ":damageBonus",
        category: "item",
        target: eq.name,
        itemId: eq.id,
        elementKey: elKey,
        field: "damageBonus",
        mode: "bonus",
        value: eq.damageBonus,
        label: eq.name + " damage " + fmtSigned(eq.damageBonus)
      });
    }
    if (typeof eq.damageOverride === "string" && eq.damageOverride.trim()) {
      push({
        id: "tweak:item:" + eq.id + ":damageOverride",
        category: "item",
        target: eq.name,
        itemId: eq.id,
        elementKey: elKey,
        field: "damageOverride",
        mode: "override",
        value: eq.damageOverride.trim(),
        label: eq.name + " damage override " + eq.damageOverride.trim()
      });
    }
    if (eq.acBonus) {
      push({
        id: "tweak:item:" + eq.id + ":acBonus",
        category: "item",
        target: eq.name,
        itemId: eq.id,
        elementKey: elKey,
        field: "acBonus",
        mode: "bonus",
        value: eq.acBonus,
        label: eq.name + " AC " + fmtSigned(eq.acBonus)
      });
    }
    if (eq.saveBonus) {
      push({
        id: "tweak:item:" + eq.id + ":saveBonus",
        category: "item",
        target: eq.name,
        itemId: eq.id,
        elementKey: elKey,
        field: "saveBonus",
        mode: "bonus",
        value: eq.saveBonus,
        label: eq.name + " saves " + fmtSigned(eq.saveBonus)
      });
    }
  }
  return out;
}

function enforceEquippedHandCapacity(profile, session) {
 const hi = resolveHandCapacity(profile, session);
 const capacity = Number.isFinite(hi?.capacity) ? hi.capacity : 2, bypassed = Boolean(hi?.bypassed), handsUsedBefore = actorHandsUsed(profile, session);
 if (!Array.isArray(session?.equipped) || bypassed || handsUsedBefore <= capacity) return { enforced: false, bypassed, capacity, handsUsedBefore, handsUsedAfter: handsUsedBefore, unequipped: [], warning: "" };
 let used = 0; const unequipped = [];
 for (const it of session.equipped) {
  if (!it || typeof it !== "object" || it.stored) continue;
  const eqQty = itemEquippedQty(it);
  const per = eqQty > 0 ? itemHandsPerUnit(it, profile, session) : 0;
  if (per <= 0) continue;
  const fitQty = Math.min(eqQty, Math.floor(Math.max(0, capacity - used) / per));
  if (fitQty < eqQty) {
   setItemEquippedQty(it, fitQty);
   unequipped.push({ id: it.id || null, name: it.name || "", previousQty: eqQty, equippedQty: fitQty, removedQty: eqQty - fitQty, handsPerUnit: per });
  }
  used += fitQty * per;
 }
 const names = unequipped.map(u => u.removedQty > 1 ? `${u.name} (×${u.removedQty})` : u.name).join(", ");
 const warning = unequipped.length ? `Unequipped ${names} on import to stay within your ${capacity}-hand capacity (kept in inventory; adjust or override Hand Limits in Preferences).` : "";
 return { enforced: unequipped.length > 0, bypassed, capacity, handsUsedBefore, handsUsedAfter: actorHandsUsed(profile, session), unequipped, warning };
}
function readWebsiteExport(raw, filename) {
  if (!raw || raw.builderVersion !== supportedBuilder || typeof raw.name !== "string" || !raw.name.trim()) {
    throw new Error("Choose a character JSON export from SW5e website builder " + supportedBuilder + ".");
  }
  if (!Array.isArray(raw.classes) || raw.classes.length === 0) {
    throw new Error("The export is missing class information.");
  }
  const rawFeatures = Array.isArray(raw.customFeatures)
    ? raw.customFeatures.filter(x => typeof x?.name === "string" && typeof x?.content === "string")
    : [];
  const findFeature = name => rawFeatures.find(entry => normalizeName(entry.name) === normalizeName(name));

  const parsedClasses = raw.classes.map((entry, idx) => {
    const rec = classRecord(entry?.name);
    if (!rec) {
      throw new Error("Unknown SW5e class: " + (entry?.name || "(none)") + ".");
    }
    const lvls = entry?.levels;
    if (!Number.isInteger(lvls) || lvls < 1 || lvls > 20) {
      throw new Error("Character level must be between 1 and 20.");
    }
    const explicitArch = typeof entry?.archetype === "string" && entry.archetype.trim()
      ? (archetypeRecord(entry.archetype, rec.name)?.name || entry.archetype.trim())
      : (typeof entry?.archetype?.name === "string" && entry.archetype.name.trim()
        ? (archetypeRecord(entry.archetype.name, rec.name)?.name || entry.archetype.name.trim())
        : "");
    const detectedArch = explicitArch || detectArchetype(rec.name, entry, rawFeatures);
    return {
      raw: entry,
      cls: rec,
      name: rec.name,
      levels: lvls,
      hitDie: rec.hitDie,
      archetypeFlavor: rec.archetypeFlavorName || "Archetype",
      explicitArchetype: explicitArch,
      detectedArchetype: detectedArch,
      isStarting: idx === 0
    };
  });

  const level = parsedClasses.reduce((sum, pc) => sum + pc.levels, 0);
  if (!Number.isInteger(level) || level < 1 || level > 20) {
    throw new Error("Character level must be between 1 and 20.");
  }
  const baseEntry = parsedClasses[0];
  const baseClass = baseEntry.raw;
  const cls = baseEntry.cls;
  const sp = speciesRecord(raw.species?.name);
  if (!sp) {
    throw new Error("Unknown SW5e species: " + (raw.species?.name || "(none)") + ".");
  }

  const allAsiEntries = parsedClasses.flatMap(pc =>
    (Array.isArray(pc.raw.abilityScoreImprovements) ? pc.raw.abilityScoreImprovements : [])
      .map(entry => ({ entry, className: pc.name }))
  );
  const featAsi = {};
  const selectedFeats = [
    [raw.background?.feat, raw.background?.name || "Background"],
    ...(allAsiEntries.filter(x => x.entry?.type === "Feat").map(x => [x.entry, x.className + " advancement"])),
    ...((raw.customFeats || []).map(entry => [entry, "Custom feat"]))
  ].filter(([entry]) => typeof entry?.name === "string" && entry.name.trim()).map(([entry, source], idx) => {
    const rule = featRule(entry.name);
    const choiceStr = entry.choice || entry.choiceName || entry.selectedOption || "";
    const abEff = Array.isArray(rule?.effects) ? rule.effects.find(e => e && e.type === "abilityBonus") : null;
    const effAb = abEff ? (abEff.ability === "$choice" ? (abilities.includes(choiceStr) ? choiceStr : "") : (abilities.includes(abEff.ability) ? abEff.ability : "")) : "";
    const explicitAb = (abilities.includes(entry.abilityChoice) ? entry.abilityChoice : "")
      || (Array.isArray(entry.abilitiesIncreased) && abilities.includes(entry.abilitiesIncreased[0]?.name) ? entry.abilitiesIncreased[0].name : "");
    const abilityChoice = explicitAb || (rule?.attributes?.length === 1 ? rule.attributes[0] : effAb);
    if (abilityChoice && abilities.includes(abilityChoice)) {
      featAsi[abilityChoice] = (featAsi[abilityChoice] || 0) + (Number(abEff?.value) || 1);
    }
    return {
      instanceId: "feat-" + idx,
      name: entry.name.trim(),
      source,
      rules: entry.content || rule?.rules || rule?.description || rule?.summary || "",
      abilityChoice,
      choice: choiceStr
    };
  });

  // Numeric Ability Score Improvements from class advancement across all classes
  const asiBonuses = {};
  let asiPicksCount = 0;
  for (const { entry } of allAsiEntries) {
    if (entry?.type === "Ability Score Improvement") {
      asiPicksCount++;
    }
    if (entry?.type === "Ability Score Improvement" && Array.isArray(entry.abilitiesIncreased)) {
      for (const inc of entry.abilitiesIncreased) {
        if (abilities.includes(inc?.name)) {
          asiBonuses[inc.name] = (asiBonuses[inc.name] || 0) + finiteOr(inc.value);
        }
      }
    }
  }

  // Species ASI: fixed single-ability species bonuses + explicit player choices in species.abilityScoreImprovement
  const baseScores = {};
  const scoreOverrides = {};
  const optionIdx = nonnegative(raw.species?.abilityScoreImprovementSelectedOption);
  const speciesOption = sp.abilitiesIncreased?.[optionIdx] || sp.abilitiesIncreased?.[0] || [];
  const selectedIncreases = raw.species?.abilityScoreImprovement || {};

  for (const ability of abilities) {
    const base = raw.baseAbilityScores?.[ability];
    if (!Number.isInteger(base) || base < 1 || base > 30) {
      throw new Error("The export is missing a valid " + ability + " score.");
    }
    const fixedSpeciesDelta = speciesOption
      .filter(entry => Array.isArray(entry.abilities) && entry.abilities.length === 1 && entry.abilities[0] === ability)
      .reduce((total, entry) => total + finiteOr(entry.amount), 0);
    const chosenSpeciesDelta = finiteOr(selectedIncreases[ability], 0);
    const tweakNode = raw.tweaks?.abilityScores?.[ability];
    const scoreTweak = tweakNode?.score || tweakNode;
    baseScores[ability] = base + fixedSpeciesDelta + chosenSpeciesDelta + (asiBonuses[ability] || 0);
    scoreOverrides[ability] = finiteOrNull(scoreTweak?.override);
  }

  const suggestedApproaches = {};
  for (const pc of parsedClasses) {
    if (pc.detectedArchetype) suggestedApproaches[pc.name] = pc.detectedArchetype;
  }
  const suggestedApproach = baseEntry.detectedArchetype || "";
  const berserkerEntry = parsedClasses.find(pc => normalizeName(pc.name) === "berserker") || null;
  const isBerserker = Boolean(berserkerEntry);
  const berserkerLevel = berserkerEntry ? berserkerEntry.levels : 0;
  const dewbackText = isBerserker ? (findFeature("Dewback's Instinct")?.content.toLowerCase() || "") : "";
  const dewback = [...new Set((dewbackText.match(/[a-z]+/g) || []).filter(name => name !== "true" && damageTypes.includes(name)))];
  const hasLeap = isBerserker && Boolean(findFeature("Fyrnock's Instinct"));

  const step = cls.levelChanges[String(baseEntry.levels)] || {};
  const berserkerStep = berserkerEntry ? (berserkerEntry.cls.levelChanges[String(berserkerLevel)] || {}) : {};
  const hpBonus = finiteOr(raw.tweaks?.hitPoints?.maximum?.bonus);
  const hpOverride = finiteOrNull(raw.tweaks?.hitPoints?.maximum?.override);
  // SW5e Ch. 6: 1st-level max HP applies only to starting class; secondary classes use post-1st-level HP for every level.
  const hpDice = parsedClasses.reduce((total, pc, idx) => {
    if (idx === 0) {
      return total + pc.cls.firstHP + Array.from({length: pc.levels - 1}, (_, i) =>
        finiteOr(pc.raw.hitPoints?.[i], pc.cls.averageHP)).reduce((sum, value) => sum + value, 0);
    }
    return total + Array.from({length: pc.levels}, (_, i) =>
      finiteOr(pc.raw.hitPoints?.[i], pc.cls.averageHP)).reduce((sum, value) => sum + value, 0);
  }, 0);
  const speciesHp = sp?.hpPerLevel ? level * sp.hpPerLevel : 0;
  const extraHpBonus = hpBonus === speciesHp ? 0 : hpBonus;

  const ownEquipment = (raw.equipment || []).filter(entry => typeof entry?.name === "string" && entry.name.trim()).map((entry, index) => ({
    id: "import-" + index,
    name: entry.name.trim(),
    quantity: nonnegative(entry.quantity) || 1,
    equipped: entry.equipped === true,
    equippedQty: entry.equipped === true ? 1 : 0,
    damageBonus: finiteOr(entry.tweaks?.damage?.bonus),
    damageOverride: entry.tweaks?.damage?.override ?? null,
    attackBonus: finiteOr(entry.tweaks?.toHit?.bonus ?? entry.tweaks?.attack?.bonus),
    toHitOverride: finiteOrNull(entry.tweaks?.toHit?.override ?? entry.tweaks?.attack?.override),
    acBonus: finiteOr(entry.tweaks?.armorClass?.bonus ?? entry.tweaks?.ac?.bonus),
    saveBonus: finiteOr(entry.tweaks?.savingThrow?.bonus ?? entry.tweaks?.save?.bonus)
  }));

  const customEquipment = (raw.customEquipment || []).filter(entry => typeof entry?.name === "string" && entry.name.trim()).map((entry, index) => ({
    id: "custom-item-" + index,
    name: entry.name.trim(),
    quantity: nonnegative(entry.quantity) || 1,
    equipped: entry.equipped === true,
    equippedQty: entry.equipped === true ? 1 : 0,
    damageBonus: finiteOr(entry.tweaks?.damage?.bonus),
    damageOverride: entry.tweaks?.damage?.override ?? null,
    attackBonus: finiteOr(entry.tweaks?.toHit?.bonus ?? entry.tweaks?.attack?.bonus),
    toHitOverride: finiteOrNull(entry.tweaks?.toHit?.override ?? entry.tweaks?.attack?.override),
    acBonus: finiteOr(entry.tweaks?.armorClass?.bonus ?? entry.tweaks?.ac?.bonus),
    saveBonus: finiteOr(entry.tweaks?.savingThrow?.bonus ?? entry.tweaks?.save?.bonus),
    customRule: {
      name: entry.name.trim(),
      category: entry.equipmentCategory || "Gear",
      cost: finiteOr(entry.cost),
      weight: finiteOr(entry.weight),
      properties: Array.isArray(entry.properties) ? entry.properties.filter(x => typeof x === "string") : [],
      description: entry.description || ""
    }
  }));
  const allEquipment = [...ownEquipment, ...customEquipment];
  normalizeEquippedQuantities({ equipped: allEquipment });

  const baseTraining = {};
  const explicitTraining = {};
  const skillTweaks = {};
  for (const [name, ability] of Object.entries(skills)) {
    const node = raw.tweaks?.abilityScores?.[ability]?.skills?.[name];
    const rank = node?.proficiency;
    if (rank !== undefined) explicitTraining[name] = rank;
    baseTraining[name] = rank === "Expertise" ? 2 : rank === "Proficient" ? 1 : 0;
    const bonus = finiteOr(node?.bonus, 0);
    const override = finiteOrNull(node?.override);
    if (bonus !== 0 || override !== null) skillTweaks[name] = { bonus, override };
  }
  const saveTweaks = {};
  for (const ability of abilities) {
    const st = raw.tweaks?.abilityScores?.[ability]?.savingThrow;
    if (!st || typeof st !== "object") continue;
    const bonus = finiteOr(st.bonus, 0);
    const override = finiteOrNull(st.override);
    const proficiency = st.proficiency ?? null;
    if (bonus !== 0 || override !== null || proficiency) saveTweaks[ability] = { proficiency, bonus, override };
  }

  const characteristics = normalizeCharacteristics(raw.characteristics);

  const bgRec = backgroundRecord(raw.background?.name);
  const backgroundFeature = bgRec?.featureName
    ? {name: bgRec.featureName, text: bgRec.featureText}
    : (raw.background?.feature ? {name: raw.background.feature, text: ""} : null);

  const acTweak = raw.tweaks?.armorClass;
  const initTweak = raw.tweaks?.initiative;
  const unarmedRaw = raw.tweaks?.unarmed;
  const unarmedTweak = unarmedRaw ? {
    dieSize: nonnegative(unarmedRaw.damageDice?.dieSize),
    toHitBonus: finiteOr(unarmedRaw.toHit?.bonus),
    toHitOverride: finiteOrNull(unarmedRaw.toHit?.override),
    damageBonus: finiteOr(unarmedRaw.damage?.bonus),
    damageOverride: unarmedRaw.damage?.override ?? null
  } : null;

  // SW5e Ch. 6: Extra Attack does not stack across classes; take the highest single-class attack count.
  const attacks = parsedClasses.reduce((best, pc) => {
    if (pc.name === "Fighter") {
      const fAtk = pc.levels >= 20 ? 4 : pc.levels >= 11 ? 3 : pc.levels >= 5 ? 2 : 1;
      return Math.max(best, fAtk);
    }
    const hasEA = Object.entries(pc.cls.levelChanges)
      .some(([lvl, s]) => Number(lvl) <= pc.levels && /Extra Attack/i.test(s.Features || ""));
    return Math.max(best, hasEA ? 2 : 1);
  }, 1);

  const rageRaw = berserkerStep.Rages;
  const rageMax = isBerserker ? (String(rageRaw).toLowerCase() === "unlimited" ? 99 : parseNumericStat(rageRaw)) : 0;
  const rageDamage = isBerserker ? parseNumericStat(berserkerStep["Rage Damage"]) : 0;

  const cleanList = arr => Array.isArray(arr) ? arr.filter(x => typeof x === "string" && x.trim()).map(x => x.trim()) : [];
  const collectClassProp = prop => parsedClasses.flatMap(pc => [...cleanList(pc.raw[prop]), ...cleanList(pc.raw.archetype?.[prop])]);
  const forcePowers = [...new Set(collectClassProp("forcePowers"))];
  const techPowers = [...new Set(collectClassProp("techPowers"))];
  const customForcePowers = cleanList(raw.customForcePowers);
  const customTechPowers = cleanList(raw.customTechPowers);
  const rawManeuverNames = [...cleanList(raw.maneuvers), ...cleanList(raw.customManeuvers), ...collectClassProp("maneuvers"), ...rawFeatures.map(f => maneuverRule(f.name)?.name).filter(Boolean)];
  const maneuvers = [];
  const seenManeuvers = new Set();
  for (const mn of rawManeuverNames) {
    const canon = maneuverRule(mn)?.name || mn;
    const key = normalizeName(canon);
    if (!key || seenManeuvers.has(key)) continue;
    seenManeuvers.add(key);
    maneuvers.push(canon);
  }

  const profile = {
    id: String(raw.id || ""),
    name: raw.name.trim(),
    version: raw.builderVersion,
    filename,
    level,
    species: sp.name,
    speciesTraits: sp.traits.map(t => t.name),
    background: raw.background?.name || "",
    backgroundFeature,
    className: cls.name,
    classes: parsedClasses.map(pc => ({
      name: pc.name,
      levels: pc.levels,
      archetype: pc.explicitArchetype || "",
      hitDie: pc.hitDie,
      archetypeFlavor: pc.archetypeFlavor,
      isStarting: pc.isStarting
    })),
    archetypeFlavor: cls.archetypeFlavorName || "Archetype",
    ...(Object.keys(featAsi).length ? { featAsi } : {}),
    baseScores,
    scoreOverrides,
    asiPicksCount,
    scores: baseScores,
    baseTraining,
    explicitTraining,
    skillTweaks,
    saveTweaks,
    settings: {
      isEnforcingForcePrerequisites: raw.settings?.isEnforcingForcePrerequisites !== false,
      isFixedHitPoints: Boolean(raw.settings?.isFixedHitPoints),
      abilityScoreMethod: typeof raw.settings?.abilityScoreMethod === "string" ? raw.settings.abilityScoreMethod : ""
    },
    training: baseTraining,
    proficiency: 2 + Math.floor((level - 1) / 4),
    attacks,
    rageMax,
    rageDamage,
    leapMax: hasLeap ? 2 + [5, 9, 13, 17].filter(required => berserkerLevel >= required).length : 0,
    dewback,
    hpDice,
    hpBonus,
    extraHpBonus,
    hpOverride,
    hitDie: cls.hitDie,
    acBonus: finiteOr(acTweak?.bonus),
    acOverride: finiteOrNull(acTweak?.override),
    initiativeBonus: finiteOr(initTweak?.bonus),
    initiativeOverride: finiteOrNull(initTweak?.override),
    unarmedTweak,
    forcePowers,
    techPowers,
    customForcePowers,
    customTechPowers,
    maneuvers,
    selectedFeats,
    customFeatures: rawFeatures,
    customProficiencies: Array.isArray(raw.customProficiencies) ? raw.customProficiencies.filter(x => typeof x === "string") : [],
    customLanguages: Array.isArray(raw.customLanguages) ? raw.customLanguages.filter(x => typeof x === "string") : [],
    experiencePoints: nonnegative(raw.experiencePoints),
    characteristics,
    notes: typeof raw.notes === "string" ? raw.notes : "",
    warnings: allEquipment.filter(item => !itemRule(item.name, item)).map(item => "No catalog match for " + item.name + ".")
  };

  const current = raw.currentStats || {};
  const structured = current.featuresTimesUsed || {};
  const spent = {};

  const temp = _nonnegCount(current.temporaryHitPoints);
  const suggestedTempSource = temp > 0 && selectedFeats.some(f => normalizeName(f.name) === "fanatic") ? "Fanatic" : "";

  const hitDiceTotals = {};
  for (const pc of parsedClasses) {
    const key = "d" + pc.hitDie;
    hitDiceTotals[key] = (hitDiceTotals[key] || 0) + pc.levels;
  }
  const rawHitDiceUsed = {};
  if (current.hitDiceUsed && typeof current.hitDiceUsed === "object" && !Array.isArray(current.hitDiceUsed)) {
    for (const [rawDieKey, rawUsed] of Object.entries(current.hitDiceUsed)) {
      const mDie = String(rawDieKey || "").trim().toLowerCase().match(/^d?(\d+)$/);
      if (!mDie) continue;
      const canonKey = "d" + mDie[1];
      rawHitDiceUsed[canonKey] = (rawHitDiceUsed[canonKey] || 0) + _nonnegCount(rawUsed);
    }
  }
  const hitDiceByDie = {};
  let hitDiceTotal = 0;
  for (const [dieKey, maxDice] of Object.entries(hitDiceTotals)) {
    const rem = clamp(maxDice - (rawHitDiceUsed[dieKey] || 0), 0, maxDice);
    hitDiceByDie[dieKey] = rem;
    hitDiceTotal += rem;
  }

  const hlc = current.highLevelCasting || {};
  const session = applySharedSessionDefaults({
    temp,
    tempSource: suggestedTempSource,
    inspiration: Boolean(current.hasInspiration),
    credits: nonnegative(raw.credits),
    hitDiceByDie,
    hitDice: hitDiceTotal,
    equipped: allEquipment,
    feats: [...selectedFeats],
    powers: [...new Set([...forcePowers, ...customForcePowers, ...techPowers, ...customTechPowers])],
    maneuvers: [...new Set(maneuvers)],
    fightingStyles: [...new Set([...rawFeatures.map(f => {
      const nm = String(f.name || "").replace(/\s*[:(\-–]\s*(force|tech)-?casting\)?$/i, "").trim();
      return fightingStyleRule(nm)?.name;
    }), ...[...cleanList(raw.fightingStyles), ...collectClassProp("fightingStyles")].map(n => {
      const nm = String(n || "").replace(/\s*[:(\-–]\s*(force|tech)-?casting\)?$/i, "").trim();
      return fightingStyleRule(nm, { allowBare: true })?.name;
    })].filter(Boolean))],
    fightingMasteries: [...new Set([...rawFeatures.map(f => fightingMasteryRule(f.name)?.name), ...[...cleanList(raw.fightingMasteries), ...collectClassProp("fightingMasteries")].map(n => fightingMasteryRule(n, { allowBare: true })?.name)].filter(Boolean))],
    lightsaberForms: [...new Set([...rawFeatures.map(f => f.name), ...cleanList(raw.lightsaberForms), ...collectClassProp("lightsaberForms")].map(n => lightsaberFormRule(n)?.name).filter(Boolean))],
    weaponFocuses: [...new Set([...rawFeatures.map(f => weaponFocusRule(f.name)?.name), ...[...cleanList(raw.weaponFocuses), ...collectClassProp("weaponFocuses")].map(n => weaponFocusRule(n, { allowBare: true })?.name)].filter(Boolean))],
    weaponSupremacies: [...new Set([...rawFeatures.map(f => weaponSupremacyRule(f.name)?.name), ...[...cleanList(raw.weaponSupremacies), ...collectClassProp("weaponSupremacies")].map(n => weaponSupremacyRule(n, { allowBare: true })?.name)].filter(Boolean))],
    classOptions: (() => {
      const out = [];
      const seenNonRep = new Set();
      for (const f of rawFeatures) {
        const rule = typeof classOptionRule === "function" ? classOptionRule(f.name) : null;
        if (!rule) continue;
        const k = normalizeName(rule.name);
        if (rule.repeatable || !seenNonRep.has(k)) {
          out.push(rule.name);
          if (!rule.repeatable) seenNonRep.add(k);
        }
      }
      return out;
    })(),
    classOptionChoices: dewback.length ? { "Dewback's Instinct": [...dewback] } : {},
    combatOptionChoices: (() => {
      const out = {};
      const allStyleEntries = [...rawFeatures.map(f => f.name), ...cleanList(raw.fightingStyles), ...collectClassProp("fightingStyles")];
      for (const rawName of allStyleEntries) {
        const m = String(rawName || "").match(/^disruption(?:\s+fighting)?(?:\s+style)?\s*[:(\-–]\s*(force|tech)-?casting\)?$/i);
        if (m) out["Disruption Style"] = [m[1].toLowerCase() === "tech" ? "Tech-casting" : "Force-casting"];
      }
      return out;
    })(),
    forceAffinity: (() => {
      for (const f of rawFeatures) {
        const m = String(f.name || "").match(/force\s*affinity\s*[:\-–]?\s*(ashla|bendu|bogan)/i) ||
          String(f.name || "").match(/^(ashla|bendu|bogan)$/i);
        if (m) return m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase();
      }
      return "";
    })(),
    channelForceChoice: (() => {
      const rawCf = String(raw.channelForceChoice || "").trim();
      if (/^cause\s+harm$/i.test(rawCf)) return "Cause Harm";
      if (/^lend\s+aid$/i.test(rawCf)) return "Lend Aid";
      const cfPool = [
        ...rawFeatures,
        ...parsedClasses.flatMap(pc => Array.isArray(pc.raw.features) ? pc.raw.features : [])
      ];
      for (const f of cfPool) {
        const nm = typeof f === "string" ? f : String(f?.name || "");
        const m = nm.match(/(?:channel\s+the\s+force\s*[:·\-–]\s*)?(cause\s+harm|lend\s+aid)$/i);
        if (m) return /^cause/i.test(m[1]) ? "Cause Harm" : "Lend Aid";
      }
      return "";
    })(),
    classImprovementEnabled: parsedClasses.some(pc => pc.levels >= 3) && (selectedFeats.some(f => normalizeName(f.name) === "class improvement") || Boolean(raw.classImprovementEnabled)),
    multiclassImprovements: (() => {
      const validMc = new Map((typeof SW5E_MULTICLASS_IMPROVEMENTS !== "undefined" ? SW5E_MULTICLASS_IMPROVEMENTS : []).map(x => [normalizeName(x.className), x.className]));
      const rawMc = [
        ...(Array.isArray(raw.multiclassImprovements) ? raw.multiclassImprovements : []),
        ...(Array.isArray(raw.multiclassImprovement) ? raw.multiclassImprovement : [])
      ];
      const out = [];
      for (const item of rawMc) {
        const canon = validMc.get(normalizeName(typeof item === "string" ? item : item?.name || item?.className));
        if (canon && !out.includes(canon)) out.push(canon);
      }
      return out;
    })(),
    spent,
    approach: baseEntry.explicitArchetype || "",
    approaches: parsedClasses.reduce((acc, pc) => {
      if (pc.explicitArchetype) acc[pc.name] = pc.explicitArchetype;
      return acc;
    }, {}),
    exhaustion: clamp(_nonnegCount(current.exhaustion), 0, 6),
    effects: (Array.isArray(current.conditions) ? current.conditions : []).flatMap((condition, index) => {
      const text = typeof condition === "string" ? condition : condition?.name;
      if (typeof text !== "string") return [];
      const match = text.match(/^([^ (]+)(?:\s*\((\d+)\)|\s+(\d+))?$/);
      const name = recognizedCondition(match?.[1]) || text;
      const value = nonnegative(condition?.value ?? condition?.level ?? Number(match?.[2] || match?.[3])) || 1;
      return [conditionEntry(name, value, Boolean(condition?.context), {id: "import-" + index, note: "", persistent: true})];
    }),
    death: {
      successes: clamp(_nonnegCount(current.deathSaves?.successes), 0, 3),
      failures: clamp(_nonnegCount(current.deathSaves?.failures), 0, 3)
    },
    forceUsed: _nonnegCount(current.forcePointsUsed),
    techUsed: _nonnegCount(current.techPointsUsed),
    superiorityUsed: _nonnegCount(current.superiorityDiceUsed),
    highLevelCasting: defaultHighLevelCasting(hlc)
  });
  const exhaustionEntries = session.effects.filter(effect => effect.name === "Exhaustion");
  session.exhaustion = Math.max(session.exhaustion, ...exhaustionEntries.map(effect => Math.min(6, effect.value)));
  session.effects = session.effects.filter(effect => effect.name !== "Exhaustion");
  session.importTweaks = extractWebsiteImportTweaks(raw, allEquipment);
  if (typeof reconcileCharacterChoices === "function") reconcileCharacterChoices(profile, session, { markReconciled: true });
  if (typeof enforceEquippedHandCapacity === "function") {
    const handRes = enforceEquippedHandCapacity(profile, session);
    if (handRes?.enforced && handRes.warning) {
      if (!Array.isArray(profile.warnings)) profile.warnings = [];
      if (!profile.warnings.includes(handRes.warning)) profile.warnings.push(handRes.warning);
    }
  }
  analyzeImportTweaks(profile, session);
  _applyWebsiteFeaturesTimesUsed(profile, session, structured);
  _clampWebsiteImportedResources(profile, session);
  let previewProfile = profile;
  let previewSession = session;
  const hasSuggestedArch = Boolean(suggestedApproach) || Object.values(suggestedApproaches || {}).some(Boolean);
  if (hasSuggestedArch) {
    previewProfile = structuredClone(profile);
    previewSession = structuredClone(session);
    if (!previewSession.approaches || typeof previewSession.approaches !== "object") previewSession.approaches = {};
    if (suggestedApproach) previewSession.approach = suggestedApproach;
    for (const [clsName, archName] of Object.entries(suggestedApproaches || {})) {
      if (!archName) continue;
      previewSession.approaches[clsName] = archName;
      const entry = (previewProfile.classes || []).find(c => normalizeName(c.name) === normalizeName(clsName));
      if (entry && !entry.archetype) entry.archetype = archName;
    }
    if (typeof reconcileCharacterChoices === "function") {
      reconcileCharacterChoices(previewProfile, previewSession, { reconcileArchetypeChoices: true, markReconciled: true });
    }
  }
  const { suggestions, suggestionMeta } = _collectNoteResourceSuggestions(profile, session, previewProfile, previewSession, structured);
  const hitPointsLost = _nonnegCount(current.hitPointsLost);
  const maxHP = hitPointMaximum(profile, session);
  session.hp = clamp(maxHP - hitPointsLost, 0, maxHP);
  profile.hpMax = maxHP;
  return {character: {profile, session}, suggestedApproach, suggestedApproaches, suggestions, suggestionMeta, suggestedTempSource, importTweaks: session.importTweaks, hitPointsLost, rawFeaturesTimesUsed: structured};
}

function confirmWebsiteImport(draft, choices = {}) {
  const character = structuredClone(draft.character);
  const {profile, session} = character;
  if (!session.approaches || typeof session.approaches !== "object") session.approaches = {};
  if (choices.approach) {
    if (draft.suggestedApproach) session.approach = draft.suggestedApproach;
    if (draft.suggestedApproaches && typeof draft.suggestedApproaches === "object") {
      for (const [clsName, archName] of Object.entries(draft.suggestedApproaches)) {
        if (archName) {
          session.approaches[clsName] = archName;
          const entry = (profile.classes || []).find(c => normalizeName(c.name) === normalizeName(clsName));
          if (entry && !entry.archetype) entry.archetype = archName;
        }
      }
    }
  }
  for (const [key, val] of Object.entries(choices || {})) {
    if (key.startsWith("approach:") && val) {
      const clsName = key.slice("approach:".length);
      const archName = draft.suggestedApproaches?.[clsName];
      if (archName) {
        session.approaches[clsName] = archName;
        if (normalizeName(clsName) === normalizeName(profile.className)) session.approach = archName;
      }
    }
  }
  if (typeof choices.tempSource === "string") session.tempSource = choices.tempSource.trim();
  if (typeof reconcileCharacterChoices === "function") reconcileCharacterChoices(profile, session, { reconcileArchetypeChoices: true, markReconciled: true });
  analyzeImportTweaks(profile, session);
  if (choices && typeof choices === "object") {
    if (choices.tweakDecisions && typeof choices.tweakDecisions === "object") {
      for (const [twId, decision] of Object.entries(choices.tweakDecisions)) {
        setImportTweakStatus(profile, session, twId, decision);
      }
    }
    for (const [key, val] of Object.entries(choices)) {
      if (key.startsWith("tweakDecision:") && typeof val === "string") {
        setImportTweakStatus(profile, session, key.slice("tweakDecision:".length), val);
      }
    }
  }
  const liveResourceLookup = _buildImporterResourceLookup(profile, session);
  for (const [key, rawCount] of Object.entries(draft.suggestions || {})) {
    const approved = choices[key] !== undefined
      ? Boolean(choices[key])
      : (key === "fyrnock_leap" && choices.leap !== undefined ? Boolean(choices.leap) : false);
    if (!approved) continue;
    const pool = _resolveImporterResourcePool(liveResourceLookup, key);
    if (!pool) continue;
    _writeImporterSpentValue(session, pool, rawCount);
  }
  if (draft?.rawFeaturesTimesUsed) _applyWebsiteFeaturesTimesUsed(profile, session, draft.rawFeaturesTimesUsed);
  _clampWebsiteImportedResources(profile, session);
  const confirmedMaxHP = hitPointMaximum(profile, session);
  profile.hpMax = confirmedMaxHP;
  if (Number.isFinite(draft?.hitPointsLost)) {
    session.hp = clamp(confirmedMaxHP - Math.max(0, Math.floor(draft.hitPointsLost)), 0, confirmedMaxHP);
  } else {
    session.hp = clamp(session.hp, 0, confirmedMaxHP);
  }
  return character;
}
