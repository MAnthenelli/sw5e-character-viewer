/* ============================================================================
   Maintenance M5c + M6c: Global Search (Rule Elements & Lazy Sourcebook Text)
   Indexes all 22 SUPPORTED_RULE_ELEMENT_KINDS from structured catalog data.
   Zero runtime prose regex scraping; zero hardcoded rule-element name checks.
   ============================================================================ */

const GLOBAL_SEARCH_KIND_LABELS = Object.freeze({
  feat: "Feat",
  class: "Class",
  classFeature: "Class Feature",
  archetype: "Archetype",
  archetypeFeature: "Archetype Feature",
  classOption: "Customization",
  classImprovement: "Class Improvement",
  multiclassImprovement: "Multiclass Improvement",
  splashclassImprovement: "Splashclass Improvement",
  fightingStyle: "Fighting Style",
  fightingMastery: "Fighting Mastery",
  lightsaberForm: "Lightsaber Form",
  maneuver: "Maneuver",
  weaponFocus: "Weapon Focus",
  weaponSupremacy: "Weapon Supremacy",
  weaponProperty: "Weapon Property",
  armorProperty: "Armor & Shield Property",
  power: "Power",
  species: "Species",
  background: "Background",
  condition: "Condition",
  equipment: "Equipment"
});

const GLOBAL_SEARCH_PAGE_SIZE = 40;

const GLOBAL_SEARCH_RULE_CATEGORIES = Object.freeze([
  { id: "", label: "All", kinds: null },
  { id: "character", label: "Character", kinds: Object.freeze(["class", "classFeature", "archetype", "archetypeFeature", "species", "background"]) },
  { id: "powers", label: "Powers", kinds: Object.freeze(["power"]) },
  { id: "combat", label: "Combat", kinds: Object.freeze(["fightingStyle", "fightingMastery", "lightsaberForm", "maneuver", "weaponFocus", "weaponSupremacy"]) },
  { id: "feats", label: "Feats & Options", kinds: Object.freeze(["feat", "classOption", "classImprovement", "multiclassImprovement", "splashclassImprovement"]) },
  { id: "gear", label: "Gear & Conditions", kinds: Object.freeze(["equipment", "weaponProperty", "armorProperty", "condition"]) }
]);

const _GS_KIND_TO_CATEGORY = Object.create(null);
for (const cat of GLOBAL_SEARCH_RULE_CATEGORIES) {
  if (Array.isArray(cat.kinds)) {
    for (const k of cat.kinds) _GS_KIND_TO_CATEGORY[k] = cat.id;
  }
}

function getGlobalSearchRuleCategory(kind) {
  return _GS_KIND_TO_CATEGORY[String(kind || "")] || "character";
}

function _gsNorm(value) {
  if (typeof normalizeName === "function") return normalizeName(value);
  return String(value || "").trim().toLowerCase().replace(/\s+/g, " ");
}

function _gsSourceBook(raw) {
  if (!raw) return "";
  const formatted = typeof formatSourceBook === "function" ? formatSourceBook(raw) : String(raw);
  return String(formatted || "").trim();
}

function _gsHumanize(value) {
  if (typeof humanizeEnum === "function") return humanizeEnum(value);
  return String(value || "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ").trim();
}

const _GS_FALLBACK_PROFILE = Object.freeze({
  level: 1,
  proficiency: 2,
  scores: Object.freeze({
    Strength: 10,
    Dexterity: 10,
    Constitution: 10,
    Intelligence: 10,
    Wisdom: 10,
    Charisma: 10
  })
});

function _gsInterpolate(text, profile = null, session = null) {
  const raw = String(text || "");
  if (!raw || !raw.includes("{") || typeof interpolateRuleTokens !== "function") return raw;
  try {
    return interpolateRuleTokens(raw, profile || _GS_FALLBACK_PROFILE, session || null);
  } catch {
    return raw;
  }
}

function _gsExtractEffectsSummary(effects) {
  if (!Array.isArray(effects) || !effects.length) return { searchParts: [], displayParts: [] };
  const searchParts = [];
  const displayParts = [];
  for (const eff of effects) {
    if (!eff || typeof eff !== "object") continue;
    const typeLabel = eff.type ? _gsHumanize(eff.type) : "";
    const detail = [];
    if (eff.name) detail.push(eff.name);
    if (eff.title) detail.push(eff.title);
    if (eff.kind) detail.push(_gsHumanize(eff.kind));
    if (eff.target) detail.push(String(eff.target));
    if (eff.skill) detail.push(String(eff.skill));
    if (Array.isArray(eff.skills)) detail.push(eff.skills.join(", "));
    else if (eff.skills) detail.push(String(eff.skills));
    if (eff.ability) detail.push(String(eff.ability));
    if (Array.isArray(eff.abilities)) detail.push(eff.abilities.join(", "));
    if (eff.damageType) detail.push(String(eff.damageType));
    if (Array.isArray(eff.damageTypes)) detail.push(eff.damageTypes.join(", "));
    if (eff.condition) detail.push(String(eff.condition));
    if (eff.power) detail.push(String(eff.power));
    if (eff.mode) detail.push(_gsHumanize(eff.mode));
    if (eff.zone) detail.push(_gsHumanize(eff.zone));
    if (eff.surface) detail.push(String(eff.surface));
    if (eff.summary) detail.push(String(eff.summary));
    if (eff.note) detail.push(String(eff.note));
    if (eff.text) detail.push(String(eff.text));
    if (eff.cadence && eff.cadence !== "unlimited") detail.push(_gsHumanize(eff.cadence));
    if (eff.reactionKind) detail.push(_gsHumanize(eff.reactionKind) + " reaction");
    if (eff.durationSpec?.anchor && !["instant", "onUse", "permanent"].includes(eff.durationSpec.anchor)) {
      detail.push(_gsHumanize(eff.durationSpec.anchor));
    }
    if (Array.isArray(eff.turnTriggers)) {
      for (const trig of eff.turnTriggers) {
        if (trig?.note) detail.push(String(trig.note));
      }
    }
    const searchPiece = [typeLabel, detail.filter(Boolean).join(" ")].filter(Boolean).join(": ");
    if (searchPiece) searchParts.push(searchPiece);

    const humanLine = eff.summary || eff.note || eff.text || (eff.title ? (eff.title + (eff.text ? ": " + eff.text : "")) : "");
    if (humanLine) displayParts.push(String(humanLine).trim());
  }
  return { searchParts, displayParts };
}

function summarizeStructuredRuleElement(record, kind) {
  const searchParts = [];
  const displayParts = [];
  if (!record || typeof record !== "object") return { summaryText: "", summaryDisplay: "" };

  const addBoth = val => {
    const clean = String(val || "").trim();
    if (!clean) return;
    searchParts.push(clean);
    displayParts.push(clean);
  };
  const addSearchOnly = val => {
    const clean = String(val || "").trim();
    if (clean) searchParts.push(clean);
  };

  if (record.summary) addBoth(record.summary);
  if (record.prerequisite) addSearchOnly("Prerequisite: " + record.prerequisite);

  if (kind === "power") {
    const lvl = record.level ? ("Level " + record.level) : "At-will";
    addSearchOnly([record.type ? record.type + " Power" : "Power", lvl, record.alignment || ""].filter(Boolean).join(" · "));
    if (record.castingPeriodText) addBoth(record.castingPeriodText);
    if (record.range) addBoth("Range " + record.range);
    if (record.duration) addBoth((record.concentration ? "Concentration, " : "") + record.duration);
    if (Array.isArray(record.roles) && record.roles.length) addSearchOnly(record.roles.join(", "));
    if (record.combat) {
      if (record.combat.saveAbility) addSearchOnly(record.combat.saveAbility + " saving throw");
      if (record.combat.delivery && record.combat.delivery !== "none") addSearchOnly(_gsHumanize(record.combat.delivery));
      if (Array.isArray(record.combat.rolls)) {
        for (const r of record.combat.rolls) {
          const dice = [r.dice && r.die ? (r.dice + "d" + r.die) : "", r.flat ? ("+" + r.flat) : "", r.damageType || "", r.label || ""].filter(Boolean).join(" ");
          if (dice) addSearchOnly(dice);
        }
      }
    }
    if (record.activeEffects && typeof summarizePowerEffects === "function") {
      const sum = summarizePowerEffects(record.activeEffects);
      if (sum) addBoth(sum);
    } else if (record.effects && !Array.isArray(record.effects) && typeof summarizePowerEffects === "function") {
      const sum = summarizePowerEffects(record.effects);
      if (sum) addBoth(sum);
    }
  } else if (kind === "equipment") {
    const dmg = record.dice && record.die ? (record.dice + "d" + record.die + (record.damage ? " " + String(record.damage).toLowerCase() : "")) : "";
    if (dmg) addBoth(dmg);
    if (record.ac) addBoth("AC " + record.ac);
    if (record.classification) addBoth(_gsHumanize(record.classification));
    if (Array.isArray(record.properties) && record.properties.length) addBoth(record.properties.join(", "));
  } else if (kind === "class") {
    if (record.hitDie) addSearchOnly("Hit Die d" + record.hitDie);
    if (Array.isArray(record.savingThrows) && record.savingThrows.length) addBoth("Saves: " + record.savingThrows.join(", "));
    if (record.casterType && record.casterType !== "None") addBoth(record.casterType + " casting");
  } else if (kind === "species") {
    if (record.size) addSearchOnly("Size " + record.size);
    if (record.speed) addSearchOnly("Speed " + record.speed + " ft");
    if (Array.isArray(record.traits) && record.traits.length) {
      addBoth("Traits: " + record.traits.map(t => t.name).filter(Boolean).join(", "));
    }
  } else if (kind === "background") {
    if (Array.isArray(record.skills) && record.skills.length) addBoth("Skills: " + record.skills.join(", "));
    if (record.featureName) addSearchOnly("Feature: " + record.featureName);
    if (Array.isArray(record.featOptions) && record.featOptions.length) addBoth("Feats: " + record.featOptions.join(", "));
  } else if (kind === "maneuver") {
    if (record.type) addSearchOnly(record.type + " Maneuver");
    if (record.mechanics?.timing) addBoth(_gsHumanize(record.mechanics.timing));
    if (record.mechanics?.save) addBoth(record.mechanics.save + " save");
  } else if (kind === "weaponFocus" || kind === "weaponSupremacy") {
    if (record.group) addSearchOnly("Weapon group: " + record.group);
  } else if (kind === "condition") {
    if (record.leveled) addBoth("Leveled condition (1–" + (record.maxLevel || 6) + ")");
    if (Array.isArray(record.implies) && record.implies.length) addBoth("Implies: " + record.implies.join(", "));
  }

  if (record.durationSpec?.anchor && !["instant", "onUse", "permanent"].includes(record.durationSpec.anchor)) {
    addSearchOnly("Duration: " + _gsHumanize(record.durationSpec.anchor));
  }
  if (record.cadence && record.cadence !== "unlimited") addSearchOnly(_gsHumanize(record.cadence));
  if (record.reactionKind) addSearchOnly(_gsHumanize(record.reactionKind) + " reaction");
  if (Array.isArray(record.turnTriggers)) {
    for (const trig of record.turnTriggers) {
      if (trig?.note) addSearchOnly(String(trig.note));
    }
  }

  const effRes = _gsExtractEffectsSummary(Array.isArray(record.effects) ? record.effects : record.activeEffects);
  if (effRes.searchParts.length) searchParts.push(...effRes.searchParts);
  if (effRes.displayParts.length) displayParts.push(...effRes.displayParts);

  const dedupe = arr => {
    const out = [];
    const seen = new Set();
    for (const item of arr) {
      const clean = String(item || "").trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(clean);
    }
    return out;
  };
  const uniqSearch = dedupe(searchParts);
  const uniqDisplay = dedupe(displayParts);
  const joinedDisplay = uniqDisplay.slice(0, 3).join(" · ");
  const summaryDisplay = joinedDisplay.length > 135 ? (joinedDisplay.slice(0, 132) + "…") : joinedDisplay;
  return { summaryText: uniqSearch.join(" · ").toLowerCase(), summaryDisplay };
}

let _cachedGlobalSearchIndex = null;

function buildGlobalSearchIndex(forceRebuild = false) {
  if (_cachedGlobalSearchIndex && !forceRebuild) return _cachedGlobalSearchIndex;
  const entries = [];
  const seenIds = new Set();

  const pushEntry = ({
    kind,
    name,
    subtitle = "",
    source = "",
    description = "",
    summaryText = "",
    summaryDisplay = "",
    resolveSource = null,
    ownedKey = ""
  }) => {
    const cleanName = String(name || "").trim();
    if (!cleanName) return;
    const normName = _gsNorm(cleanName);
    const contextKey = subtitle ? _gsNorm(subtitle) : "";
    const id = kind + ":" + normName + (contextKey ? ":" + contextKey : "");
    if (seenIds.has(id)) return;
    seenIds.add(id);

    const fmtSource = _gsSourceBook(source);
    const kindLabel = GLOBAL_SEARCH_KIND_LABELS[kind] || _gsHumanize(kind);
    const descStr = String(description || "").trim();
    const fallbackDisplay = summaryDisplay || (subtitle ? subtitle : (descStr ? (descStr.length > 120 ? descStr.slice(0, 117) + "…" : descStr) : ""));

    entries.push({
      id,
      kind,
      kindLabel,
      category: getGlobalSearchRuleCategory(kind),
      name: cleanName,
      normName,
      subtitle: String(subtitle || "").trim(),
      source: fmtSource,
      titleText: cleanName.toLowerCase(),
      descText: descStr.toLowerCase(),
      summaryText: [subtitle, summaryText, kindLabel].filter(Boolean).join(" · ").toLowerCase(),
      summaryDisplay: fallbackDisplay,
      resolveSource: resolveSource || { kind, name: cleanName },
      ownedKey: ownedKey || (kind + ":" + normName)
    });
  };

  // 1. feat
  if (typeof SW5E_FEATS !== "undefined" && Array.isArray(SW5E_FEATS)) {
    for (const rec of SW5E_FEATS) {
      const { summaryText, summaryDisplay } = summarizeStructuredRuleElement(rec, "feat");
      pushEntry({
        kind: "feat",
        name: rec.name,
        subtitle: rec.prerequisite ? ("Prerequisite: " + rec.prerequisite) : "",
        source: rec.source,
        description: rec.rules || rec.description || "",
        summaryText,
        summaryDisplay
      });
    }
  }

  // 2. class + 3. classFeature
  if (typeof SW5E_CLASSES !== "undefined" && Array.isArray(SW5E_CLASSES)) {
    for (const cls of SW5E_CLASSES) {
      const clsSource = cls.source || "Player's Handbook";
      const clsDesc = typeof cls.rules === "string"
        ? cls.rules
        : Object.entries((cls.rules && typeof cls.rules === "object") ? cls.rules : {}).map(([fn, ft]) => fn + "\n" + ft).join("\n\n");
      const { summaryText, summaryDisplay } = summarizeStructuredRuleElement(cls, "class");
      pushEntry({
        kind: "class",
        name: cls.name,
        subtitle: cls.hitDie ? ("d" + cls.hitDie + " Hit Die") : "",
        source: clsSource,
        description: clsDesc,
        summaryText,
        summaryDisplay
      });

      const clsFeats = typeof classFeaturesWithLevels === "function"
        ? classFeaturesWithLevels({ className: cls.name, level: 20 })
        : [];
      for (const fe of clsFeats) {
        const featName = fe?.name;
        const featText = fe?.text || "";
        if (!featName || !featText) continue;
        const lvl = fe.level || null;
        const sub = cls.name + (lvl ? (" · Level " + lvl) : "");
        const matchingEffects = Array.isArray(cls.effects)
          ? cls.effects.filter(e => !lvl || !e?.when?.minLevel || e.when.minLevel === lvl)
          : [];
        const effSummary = _gsExtractEffectsSummary(matchingEffects).searchParts.join(" · ");
        pushEntry({
          kind: "classFeature",
          name: featName,
          subtitle: sub,
          source: clsSource,
          description: String(featText),
          summaryText: (sub + (effSummary ? " · " + effSummary : "")).toLowerCase(),
          summaryDisplay: sub,
          resolveSource: { kind: "classFeature", name: featName, className: cls.name },
          ownedKey: "classFeature:" + _gsNorm(cls.name) + ":" + _gsNorm(featName)
        });
      }
    }
  }

  // 4. archetype + 5. archetypeFeature
  if (typeof SW5E_ARCHETYPES !== "undefined" && Array.isArray(SW5E_ARCHETYPES)) {
    for (const arch of SW5E_ARCHETYPES) {
      const archDesc = typeof arch.rules === "string"
        ? arch.rules
        : Object.entries((arch.rules && typeof arch.rules === "object") ? arch.rules : {}).map(([fn, ft]) => fn + "\n" + ft).join("\n\n");
      const { summaryText, summaryDisplay } = summarizeStructuredRuleElement(arch, "archetype");
      const archSub = arch.className ? (arch.className + " Archetype") : "Archetype";
      pushEntry({
        kind: "archetype",
        name: arch.name,
        subtitle: archSub,
        source: arch.source || "",
        description: archDesc,
        summaryText: [archSub, arch.casterType && arch.casterType !== "None" ? (arch.casterType + " casting") : "", summaryText].filter(Boolean).join(" · ").toLowerCase(),
        summaryDisplay: summaryDisplay || archSub,
        resolveSource: { kind: "archetype", name: arch.name, className: arch.className || "" }
      });

      const featNames = Array.isArray(arch.features) ? arch.features : [];
      for (const featName of featNames) {
        const featText = typeof archetypeFeatureRule === "function"
          ? archetypeFeatureRule(arch.name, arch.className || "", featName)
          : "";
        if (!featText) continue;
        const sub = arch.name + (arch.className ? (" · " + arch.className) : "");
        pushEntry({
          kind: "archetypeFeature",
          name: featName,
          subtitle: sub,
          source: arch.source || "",
          description: String(featText),
          summaryText: sub.toLowerCase(),
          summaryDisplay: sub,
          resolveSource: { kind: "archetypeFeature", name: featName, archetypeName: arch.name, className: arch.className || "" },
          ownedKey: "archetypeFeature:" + _gsNorm(arch.name) + ":" + _gsNorm(featName)
        });
      }
    }
  }

  // 6. classOption
  if (typeof SW5E_CLASS_OPTIONS !== "undefined" && Array.isArray(SW5E_CLASS_OPTIONS)) {
    for (const rec of SW5E_CLASS_OPTIONS) {
      const { summaryText, summaryDisplay } = summarizeStructuredRuleElement(rec, "classOption");
      const sub = [rec.className, rec.poolName || rec.category].filter(Boolean).join(" · ");
      pushEntry({
        kind: "classOption",
        name: rec.name,
        subtitle: sub,
        source: rec.source,
        description: rec.description || "",
        summaryText: [sub, summaryText].filter(Boolean).join(" · ").toLowerCase(),
        summaryDisplay: summaryDisplay || sub
      });
    }
  }

  // 7. classImprovement
  if (typeof SW5E_CLASS_IMPROVEMENTS !== "undefined" && Array.isArray(SW5E_CLASS_IMPROVEMENTS)) {
    for (const rec of SW5E_CLASS_IMPROVEMENTS) {
      const title = rec.label || (rec.className + " Improvement");
      const { summaryText, summaryDisplay } = summarizeStructuredRuleElement(rec, "classImprovement");
      pushEntry({
        kind: "classImprovement",
        name: title,
        subtitle: rec.className || "",
        source: rec.source || "Expanded Content",
        description: rec.description || "",
        summaryText,
        summaryDisplay,
        resolveSource: { kind: "classImprovement", name: title },
        ownedKey: "classImprovement:" + _gsNorm(rec.className || title)
      });
    }
  }

  // 8. multiclassImprovement
  if (typeof SW5E_MULTICLASS_IMPROVEMENTS !== "undefined" && Array.isArray(SW5E_MULTICLASS_IMPROVEMENTS)) {
    for (const rec of SW5E_MULTICLASS_IMPROVEMENTS) {
      const title = (rec.className || rec.name) + " Multiclass Improvement";
      const { summaryText, summaryDisplay } = summarizeStructuredRuleElement(rec, "multiclassImprovement");
      pushEntry({
        kind: "multiclassImprovement",
        name: title,
        subtitle: rec.className || "",
        source: rec.source || "Expanded Content",
        description: rec.description || "",
        summaryText,
        summaryDisplay,
        resolveSource: { kind: "multiclassImprovement", name: title },
        ownedKey: "multiclassImprovement:" + _gsNorm(rec.className || rec.name)
      });
    }
  }

  // 9. splashclassImprovement
  if (typeof SW5E_SPLASHCLASS_IMPROVEMENTS !== "undefined" && Array.isArray(SW5E_SPLASHCLASS_IMPROVEMENTS)) {
    for (const rec of SW5E_SPLASHCLASS_IMPROVEMENTS) {
      const title = (rec.className || rec.name) + " Splashclass Improvement";
      const { summaryText, summaryDisplay } = summarizeStructuredRuleElement(rec, "splashclassImprovement");
      pushEntry({
        kind: "splashclassImprovement",
        name: title,
        subtitle: rec.className || "",
        source: rec.source || "Expanded Content",
        description: rec.description || "",
        summaryText,
        summaryDisplay,
        resolveSource: { kind: "splashclassImprovement", name: title },
        ownedKey: "splashclassImprovement:" + _gsNorm(rec.className || rec.name)
      });
    }
  }

  // 10. fightingStyle
  if (typeof SW5E_FIGHTING_STYLES !== "undefined" && Array.isArray(SW5E_FIGHTING_STYLES)) {
    for (const rec of SW5E_FIGHTING_STYLES) {
      const { summaryText, summaryDisplay } = summarizeStructuredRuleElement(rec, "fightingStyle");
      pushEntry({
        kind: "fightingStyle",
        name: rec.name,
        source: rec.source,
        description: rec.description || "",
        summaryText,
        summaryDisplay
      });
    }
  }

  // 11. fightingMastery
  if (typeof SW5E_FIGHTING_MASTERIES !== "undefined" && Array.isArray(SW5E_FIGHTING_MASTERIES)) {
    for (const rec of SW5E_FIGHTING_MASTERIES) {
      const { summaryText, summaryDisplay } = summarizeStructuredRuleElement(rec, "fightingMastery");
      pushEntry({
        kind: "fightingMastery",
        name: rec.name,
        source: rec.source,
        description: rec.description || "",
        summaryText,
        summaryDisplay
      });
    }
  }

  // 12. lightsaberForm
  if (typeof SW5E_LIGHTSABER_FORMS !== "undefined" && Array.isArray(SW5E_LIGHTSABER_FORMS)) {
    for (const rec of SW5E_LIGHTSABER_FORMS) {
      const { summaryText, summaryDisplay } = summarizeStructuredRuleElement(rec, "lightsaberForm");
      pushEntry({
        kind: "lightsaberForm",
        name: rec.name,
        source: rec.source,
        description: rec.description || "",
        summaryText,
        summaryDisplay
      });
    }
  }

  // 13. maneuver
  if (typeof SW5E_MANEUVERS !== "undefined" && Array.isArray(SW5E_MANEUVERS)) {
    for (const rec of SW5E_MANEUVERS) {
      const { summaryText, summaryDisplay } = summarizeStructuredRuleElement(rec, "maneuver");
      pushEntry({
        kind: "maneuver",
        name: rec.name,
        subtitle: rec.type || "",
        source: rec.source,
        description: rec.description || "",
        summaryText,
        summaryDisplay
      });
    }
  }

  // 14. weaponFocus
  if (typeof SW5E_WEAPON_FOCUSES !== "undefined" && Array.isArray(SW5E_WEAPON_FOCUSES)) {
    for (const rec of SW5E_WEAPON_FOCUSES) {
      const { summaryText, summaryDisplay } = summarizeStructuredRuleElement(rec, "weaponFocus");
      pushEntry({
        kind: "weaponFocus",
        name: rec.name,
        subtitle: rec.group || "",
        source: rec.source,
        description: rec.description || "",
        summaryText,
        summaryDisplay
      });
    }
  }

  // 15. weaponSupremacy
  if (typeof SW5E_WEAPON_SUPREMACIES !== "undefined" && Array.isArray(SW5E_WEAPON_SUPREMACIES)) {
    for (const rec of SW5E_WEAPON_SUPREMACIES) {
      const { summaryText, summaryDisplay } = summarizeStructuredRuleElement(rec, "weaponSupremacy");
      pushEntry({
        kind: "weaponSupremacy",
        name: rec.name,
        subtitle: rec.group || "",
        source: rec.source,
        description: rec.description || "",
        summaryText,
        summaryDisplay
      });
    }
  }

  // 16. weaponProperty
  if (typeof SW5E_WEAPON_PROPERTIES !== "undefined" && Array.isArray(SW5E_WEAPON_PROPERTIES)) {
    for (const rec of SW5E_WEAPON_PROPERTIES) {
      const { summaryText, summaryDisplay } = summarizeStructuredRuleElement(rec, "weaponProperty");
      pushEntry({
        kind: "weaponProperty",
        name: rec.name,
        source: rec.source,
        description: rec.description || "",
        summaryText,
        summaryDisplay
      });
    }
  }

  // 17. armorProperty
  if (typeof SW5E_ARMOR_PROPERTIES !== "undefined" && Array.isArray(SW5E_ARMOR_PROPERTIES)) {
    for (const rec of SW5E_ARMOR_PROPERTIES) {
      const { summaryText, summaryDisplay } = summarizeStructuredRuleElement(rec, "armorProperty");
      pushEntry({
        kind: "armorProperty",
        name: rec.name,
        subtitle: rec.appliesTo === "shield" ? "Shield Property" : "Armor Property",
        source: rec.source,
        description: rec.description || "",
        summaryText,
        summaryDisplay
      });
    }
  }

  // 18. power
  if (typeof SW5E_POWERS !== "undefined" && Array.isArray(SW5E_POWERS)) {
    for (const rec of SW5E_POWERS) {
      const { summaryText, summaryDisplay } = summarizeStructuredRuleElement(rec, "power");
      const lvl = rec.level ? ("Level " + rec.level) : "At-will";
      const sub = [lvl, rec.type ? (rec.type + " Power") : "Power", rec.alignment || ""].filter(Boolean).join(" · ");
      const desc = (rec.description || "") + (rec.higherLevel ? ("\n\nAt Higher Levels: " + rec.higherLevel) : "");
      pushEntry({
        kind: "power",
        name: rec.name,
        subtitle: sub,
        source: rec.source,
        description: desc,
        summaryText,
        summaryDisplay
      });
    }
  }

  // 19. species
  if (typeof SW5E_SPECIES !== "undefined" && Array.isArray(SW5E_SPECIES)) {
    for (const rec of SW5E_SPECIES) {
      const { summaryText, summaryDisplay } = summarizeStructuredRuleElement(rec, "species");
      const desc = (rec.traits || []).map(t => t.name + "\n" + (t.description || "")).join("\n\n");
      pushEntry({
        kind: "species",
        name: rec.name,
        subtitle: [rec.size, rec.speed ? (rec.speed + " ft") : ""].filter(Boolean).join(" · "),
        source: rec.source,
        description: desc,
        summaryText,
        summaryDisplay
      });
    }
  }

  // 20. background
  if (typeof SW5E_BACKGROUNDS !== "undefined" && Array.isArray(SW5E_BACKGROUNDS)) {
    for (const rec of SW5E_BACKGROUNDS) {
      const { summaryText, summaryDisplay } = summarizeStructuredRuleElement(rec, "background");
      const desc = [rec.featureName ? (rec.featureName + ": " + (rec.featureText || "")) : (rec.featureText || ""), rec.description || ""].filter(Boolean).join("\n\n");
      pushEntry({
        kind: "background",
        name: rec.name,
        subtitle: rec.featureName || "",
        source: rec.source,
        description: desc,
        summaryText,
        summaryDisplay
      });
    }
  }

  // 21. condition
  const indexedConds = new Set();
  if (typeof SW5E_CONDITION_DEFS !== "undefined" && Array.isArray(SW5E_CONDITION_DEFS)) {
    for (const rec of SW5E_CONDITION_DEFS) {
      indexedConds.add(_gsNorm(rec.name));
      const { summaryText, summaryDisplay } = summarizeStructuredRuleElement(rec, "condition");
      const desc = rec.rules || (typeof SW5E_CONDITIONS !== "undefined" ? SW5E_CONDITIONS[rec.name] : "") || "";
      pushEntry({
        kind: "condition",
        name: rec.name,
        source: rec.source || "Player's Handbook",
        description: desc,
        summaryText,
        summaryDisplay
      });
    }
  }
  if (typeof SW5E_CONDITIONS !== "undefined" && SW5E_CONDITIONS && typeof SW5E_CONDITIONS === "object") {
    for (const [condName, condRules] of Object.entries(SW5E_CONDITIONS)) {
      if (indexedConds.has(_gsNorm(condName))) continue;
      pushEntry({
        kind: "condition",
        name: condName,
        source: "Player's Handbook",
        description: String(condRules || ""),
        summaryText: "condition",
        summaryDisplay: "Condition"
      });
    }
  }

  // 22. equipment
  if (typeof SW5E_EQUIPMENT !== "undefined" && Array.isArray(SW5E_EQUIPMENT)) {
    for (const rec of SW5E_EQUIPMENT) {
      const { summaryText, summaryDisplay } = summarizeStructuredRuleElement(rec, "equipment");
      const cat = rec.category && typeof formatCategory === "function" ? formatCategory(rec.category) : _gsHumanize(rec.category || "");
      pushEntry({
        kind: "equipment",
        name: rec.name,
        subtitle: cat,
        source: rec.baseSource || rec.source,
        description: rec.description || "",
        summaryText: [cat, summaryText].filter(Boolean).join(" · ").toLowerCase(),
        summaryDisplay: summaryDisplay || cat
      });
    }
  }

  _cachedGlobalSearchIndex = entries;
  return entries;
}

function collectOwnedRuleElementKeys(profile = null, session = null) {
  const owned = new Set();
  if (!profile && !session) return owned;
  const p = profile || {};
  const s = session || {};
  const add = (kind, name) => {
    const nk = _gsNorm(name);
    if (nk) owned.add(kind + ":" + nk);
  };

  // Classes & class features (multiclass-aware, null-safe for monsters/NPCs)
  const clsList = typeof characterClasses === "function"
    ? characterClasses(p, s)
    : (p.className ? [{ name: p.className, level: p.level || 1, archetype: s.approach || p.approach || "" }] : []);
  for (const c of clsList) {
    if (!c?.name) continue;
    add("class", c.name);
    if (typeof classFeaturesWithLevels === "function") {
      try {
        const feats = classFeaturesWithLevels({ ...p, className: c.name, level: c.levels || c.level || 1 });
        for (const fe of feats) {
          if (fe?.name) owned.add("classFeature:" + _gsNorm(c.name) + ":" + _gsNorm(fe.name));
        }
      } catch {}
    }
    const archName = c.archetype || c.approach || (s.approaches && s.approaches[c.name]) || (s.classApproaches && s.classApproaches[c.name]) || "";
    if (archName) {
      add("archetype", archName);
      const archRec = typeof archetypeRecord === "function" ? archetypeRecord(archName, c.name) : null;
      if (Array.isArray(archRec?.features)) {
        for (const featName of archRec.features) {
          owned.add("archetypeFeature:" + _gsNorm(archRec.name) + ":" + _gsNorm(featName));
        }
      }
    }
  }
  const fallbackArch = s.approach || p.approach || "";
  if (fallbackArch) {
    add("archetype", fallbackArch);
    const archRec = typeof archetypeRecord === "function" ? archetypeRecord(fallbackArch, p.className || "") : null;
    if (archRec?.rules && typeof archRec.rules === "object") {
      for (const featName of Object.keys(archRec.rules)) {
        owned.add("archetypeFeature:" + _gsNorm(archRec.name) + ":" + _gsNorm(featName));
      }
    }
  }

  if (p.species) add("species", p.species);
  if (p.background) add("background", p.background);

  // Feats & feat-granted improvements
  const featList = Array.isArray(s.feats) ? s.feats : (Array.isArray(p.selectedFeats) ? p.selectedFeats : []);
  for (const f of featList) {
    const fName = typeof f === "string" ? f : f?.name;
    if (fName) add("feat", fName);
  }

  // Customizations
  for (const opt of (Array.isArray(s.classOptions) ? s.classOptions : [])) {
    add("classOption", typeof opt === "string" ? opt : opt?.name);
  }

  // Class / Multiclass / Splashclass improvements
  for (const imp of (Array.isArray(s.classImprovements) ? s.classImprovements : (s.classImprovement ? [s.classImprovement] : []))) {
    add("classImprovement", typeof imp === "string" ? imp : (imp?.className || imp?.name));
  }
  if (s.classImprovementsByClass && typeof s.classImprovementsByClass === "object") {
    for (const clsName of Object.keys(s.classImprovementsByClass)) {
      if (s.classImprovementsByClass[clsName]) add("classImprovement", clsName);
    }
  }
  for (const imp of (Array.isArray(s.multiclassImprovements) ? s.multiclassImprovements : [])) {
    add("multiclassImprovement", typeof imp === "string" ? imp : (imp?.className || imp?.name));
  }
  for (const imp of (Array.isArray(s.splashclassImprovements) ? s.splashclassImprovements : [])) {
    add("splashclassImprovement", typeof imp === "string" ? imp : (imp?.className || imp?.name));
  }

  // Combat options
  if (typeof ownedCombatOptions === "function") {
    try {
      for (const k of ["fightingStyle", "fightingMastery", "lightsaberForm", "maneuver", "weaponFocus", "weaponSupremacy"]) {
        const list = ownedCombatOptions(k, p, s);
        for (const item of (Array.isArray(list) ? list : [])) {
          add(k, typeof item === "string" ? item : item?.name);
        }
      }
    } catch {}
  } else {
    for (const x of (s.fightingStyles || [])) add("fightingStyle", x);
    for (const x of (s.fightingMasteries || [])) add("fightingMastery", x);
    for (const x of (s.lightsaberForms || [])) add("lightsaberForm", x);
    for (const x of (s.maneuvers || [])) add("maneuver", x);
  }

  // Powers
  if (typeof knownPowerRecords === "function") {
    try {
      for (const pType of ["Force", "Tech"]) {
        for (const rec of knownPowerRecords(p, pType, s)) {
          add("power", rec?.name);
        }
      }
    } catch {}
  } else {
    for (const pw of (s.powers || [])) add("power", typeof pw === "string" ? pw : pw?.name);
  }

  // Equipment & properties on carried/equipped items
  for (const eq of (Array.isArray(s.equipped) ? s.equipped : [])) {
    if (!eq?.name) continue;
    add("equipment", eq.name);
    const rule = typeof itemRule === "function" ? itemRule(eq.name) : null;
    const isArmorOrShield = Boolean(rule && (rule.category === "Armor" || rule.armor));
    for (const rawProp of (rule?.properties || [])) {
      const pName = typeof parsePropertySpec === "function" ? parsePropertySpec(rawProp).name : rawProp;
      add(isArmorOrShield ? "armorProperty" : "weaponProperty", pName);
    }
  }

  // Active conditions
  for (const cond of (Array.isArray(s.conditions) ? s.conditions : [])) {
    add("condition", typeof cond === "string" ? cond : cond?.name);
  }
  for (const eff of (Array.isArray(s.effects) ? s.effects : [])) {
    if (eff?.condition) add("condition", eff.condition);
    if (eff?.name && typeof SW5E_CONDITIONS !== "undefined" && SW5E_CONDITIONS[eff.name]) add("condition", eff.name);
  }

  return owned;
}

function queryGlobalSearch(index, options = {}, profile = null, session = null) {
  const list = Array.isArray(index) ? index : buildGlobalSearchIndex();
  const qRaw = String(options.query || "").trim().toLowerCase();
  const tokens = qRaw ? qRaw.split(/\s+/).filter(Boolean) : [];
  const fields = {
    title: options.fields?.title !== false,
    description: options.fields?.description !== false,
    summary: options.fields?.summary !== false
  };
  const anyFieldEnabled = fields.title || fields.description || fields.summary;
  if (tokens.length && !anyFieldEnabled) return [];

  const kindFilter = String(options.kind || "").trim();
  const categoryFilter = String(options.category || "").trim();
  const sourceFilter = String(options.sourcebook || "").trim();
  const ownedOnly = options.scope === "owned";
  const ownedKeys = (profile || session) ? collectOwnedRuleElementKeys(profile, session) : new Set();

  const matches = [];
  for (const entry of list) {
    if (kindFilter && entry.kind !== kindFilter) continue;
    if (categoryFilter && entry.category !== categoryFilter) continue;
    if (sourceFilter && entry.source !== sourceFilter) continue;
    const isOwned = ownedKeys.has(entry.ownedKey);
    if (ownedOnly && !isOwned) continue;

    let score = 0;
    if (tokens.length) {
      let ok = true;
      let allInTitle = fields.title;
      for (const tok of tokens) {
        const hitTitle = fields.title && entry.titleText.includes(tok);
        const hitSummary = fields.summary && entry.summaryText.includes(tok);
        const hitDesc = fields.description && entry.descText.includes(tok);
        if (!hitTitle) allInTitle = false;
        if (!hitTitle && !hitSummary && !hitDesc) {
          ok = false;
          break;
        }
        if (hitTitle) score += 32;
        else if (hitSummary) score += 16;
        else if (hitDesc) score += 5;
      }
      if (!ok) continue;
      if (fields.title && entry.normName === qRaw) score += 240;
      else if (fields.title && entry.normName.startsWith(qRaw)) score += 140;
      else if (fields.title && entry.titleText.includes(qRaw)) score += 60;
      if (allInTitle && tokens.length > 1) score += 20;
      if (isOwned) score += 10;
    }

    matches.push({ entry, isOwned, score });
  }

  matches.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.isOwned !== b.isOwned) return a.isOwned ? -1 : 1;
    return a.entry.name.localeCompare(b.entry.name) || a.entry.kindLabel.localeCompare(b.entry.kindLabel);
  });

  return matches;
}

/* ============================================================================
   Maintenance M6c: Lazy-Loaded Sourcebook Text Search Index & Helpers
   ============================================================================ */

let _cachedSourcebookIndex = null;
let _sourcebooksLoadPromise = null;

function stripSourcebookMarkdown(md) {
  const raw = String(md || "").replace(/\r\n?/g, "\n");
  return raw
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/^([_\-*])\1{2,}$/gm, " ")
    .replace(/^\|[\s:|\-]+\|?$/gm, " ")
    .replace(/\|/g, " ")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/\*([^*\n]+)\*/g, "$1")
    .replace(/_([^_\n]+)_/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

function ensureSourcebooksLoaded() {
  if (typeof SW5E_SOURCEBOOK_SECTIONS !== "undefined" && Array.isArray(SW5E_SOURCEBOOK_SECTIONS)) {
    return Promise.resolve(SW5E_SOURCEBOOK_SECTIONS);
  }
  if (_sourcebooksLoadPromise) return _sourcebooksLoadPromise;
  if (typeof loadLazyScript === "function") {
    _sourcebooksLoadPromise = loadLazyScript("catalogs/sourcebooks.js")
      .then(() => (typeof SW5E_SOURCEBOOK_SECTIONS !== "undefined" && Array.isArray(SW5E_SOURCEBOOK_SECTIONS) ? SW5E_SOURCEBOOK_SECTIONS : []))
      .catch(err => {
        _sourcebooksLoadPromise = null;
        throw err;
      });
    return _sourcebooksLoadPromise;
  }
  if (typeof document !== "undefined" && document.body) {
    _sourcebooksLoadPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "catalogs/sourcebooks.js";
      s.async = true;
      s.onload = () => resolve(typeof SW5E_SOURCEBOOK_SECTIONS !== "undefined" && Array.isArray(SW5E_SOURCEBOOK_SECTIONS) ? SW5E_SOURCEBOOK_SECTIONS : []);
      s.onerror = () => {
        _sourcebooksLoadPromise = null;
        reject(new Error("Failed to load catalogs/sourcebooks.js"));
      };
      document.body.appendChild(s);
    });
    return _sourcebooksLoadPromise;
  }
  return Promise.resolve([]);
}

function getSourcebookCategoryLabel(category) {
  const key = String(category || "").trim();
  if (typeof SW5E_SOURCEBOOK_CATEGORIES !== "undefined" && SW5E_SOURCEBOOK_CATEGORIES && SW5E_SOURCEBOOK_CATEGORIES[key]) {
    return SW5E_SOURCEBOOK_CATEGORIES[key];
  }
  const fallback = {
    coreRules: "Core Rules",
    characterCreation: "Character & Advancement",
    combat: "Combat",
    casting: "Force & Tech Casting",
    equipment: "Equipment & Gear",
    downtime: "Downtime & Factions",
    reference: "Conditions & Variants"
  };
  return fallback[key] || "Core Rules";
}

function extractSourcebookBlocksText(blocks) {
  if (!Array.isArray(blocks) || !blocks.length) return "";
  const parts = [];
  for (const b of blocks) {
    if (!b || typeof b !== "object") continue;
    if (b.title) parts.push(String(b.title));
    if (b.caption) parts.push(String(b.caption));
    if (b.text) parts.push(String(b.text));
    if (Array.isArray(b.headers)) parts.push(b.headers.join(" "));
    if (Array.isArray(b.rows)) {
      for (const row of b.rows) {
        if (Array.isArray(row)) parts.push(row.join(" "));
      }
    }
    if (Array.isArray(b.items)) {
      for (const item of b.items) {
        if (typeof item === "string") parts.push(item);
        else if (item && typeof item === "object") {
          if (item.term) parts.push(String(item.term));
          if (item.text) parts.push(String(item.text));
        }
      }
    }
    if (Array.isArray(b.refs)) {
      for (const ref of b.refs) {
        if (ref?.label || ref?.name) parts.push(String(ref.label || ref.name));
      }
    }
  }
  return parts.join(" ").replace(/\s+/g, " ").trim();
}

function buildSourcebookSearchIndex(forceRebuild = false) {
  if (_cachedSourcebookIndex && !forceRebuild) return _cachedSourcebookIndex;
  const rawList = (typeof SW5E_SOURCEBOOK_SECTIONS !== "undefined" && Array.isArray(SW5E_SOURCEBOOK_SECTIONS))
    ? SW5E_SOURCEBOOK_SECTIONS
    : [];
  const entries = [];
  const seenIds = new Set();
  const seenSignatures = new Set();
  rawList.forEach((sec, order) => {
    if (!sec || typeof sec !== "object") return;
    if (sec.excluded === true || sec.isChangelog === true) return;
    const title = String(sec.title || "").trim();
    const blocks = Array.isArray(sec.blocks) ? sec.blocks : [];
    const blocksText = extractSourcebookBlocksText(blocks);
    const text = String(sec.text || "").trim();
    if (!title || (!text && !blocksText)) return;
    const source = _gsSourceBook(sec.source || "");
    const chapterLabel = String(sec.chapterLabel || sec.chapterName || "").trim();
    const chapterName = String(sec.chapterName || chapterLabel).trim();
    const normTitle = _gsNorm(title);
    const id = String(sec.id || ("sb:" + order));
    const sig = source.toLowerCase() + "::" + chapterLabel.toLowerCase() + "::" + normTitle;
    if (seenIds.has(id) || seenSignatures.has(sig)) return;
    seenIds.add(id);
    seenSignatures.add(sig);

    const category = String(sec.category || "coreRules").trim() || "coreRules";
    const categoryLabel = getSourcebookCategoryLabel(category);
    const audited = Boolean(sec.audited);
    const summary = String(sec.summary || "").trim();
    const keywords = Array.isArray(sec.keywords) ? sec.keywords.map(k => String(k || "").trim()).filter(Boolean) : [];
    const ruleRefs = Array.isArray(sec.ruleRefs) ? sec.ruleRefs.filter(r => r && typeof r === "object" && r.name) : [];
    const catalogOverlapKinds = Array.isArray(sec.catalogOverlapKinds) ? sec.catalogOverlapKinds.map(k => String(k || "").trim()).filter(Boolean) : [];
    const hasCatalogOverlap = Boolean(sec.catalogDuplicate || catalogOverlapKinds.length);
    const rawPlainText = stripSourcebookMarkdown(text);
    const plainText = blocksText && audited ? blocksText : (rawPlainText || blocksText);
    const combinedBody = [rawPlainText, blocksText].filter(Boolean).join(" ");
    const summarySearch = [summary, keywords.join(" "), ruleRefs.map(r => r.label || r.name).join(" "), categoryLabel].filter(Boolean).join(" · ").toLowerCase();

    entries.push({
      id,
      isSourcebook: true,
      order,
      source,
      chapterNumber: Number.isFinite(sec.chapterNumber) ? sec.chapterNumber : 0,
      chapterLabel,
      chapterName,
      category,
      categoryLabel,
      audited,
      summary,
      keywords,
      ruleRefs,
      blocks,
      catalogOverlapKinds,
      hasCatalogOverlap,
      title,
      normTitle,
      text,
      plainText,
      titleText: (title + " " + chapterLabel).toLowerCase(),
      summaryText: summarySearch,
      bodyText: combinedBody.toLowerCase()
    });
  });
  if (entries.length) _cachedSourcebookIndex = entries;
  return entries;
}

function extractSourcebookSnippet(plainText, query = "", maxLen = 175) {
  const clean = String(plainText || "").trim();
  if (!clean) return "";
  const qRaw = String(query || "").trim().toLowerCase();
  const tokens = qRaw ? qRaw.split(/\s+/).filter(Boolean) : [];
  const lower = clean.toLowerCase();

  let hitIdx = -1;
  if (qRaw) {
    hitIdx = lower.indexOf(qRaw);
    if (hitIdx < 0) {
      for (const tok of tokens) {
        const idx = lower.indexOf(tok);
        if (idx >= 0 && (hitIdx < 0 || idx < hitIdx)) hitIdx = idx;
      }
    }
  }

  if (hitIdx < 0 || hitIdx < 48) {
    if (clean.length <= maxLen) return clean;
    const cut = clean.lastIndexOf(" ", maxLen - 1);
    return clean.slice(0, cut > 60 ? cut : maxLen - 1).trimEnd() + "…";
  }

  let start = Math.max(0, hitIdx - 48);
  if (start > 0) {
    const sp = clean.indexOf(" ", start);
    if (sp > 0 && sp < hitIdx) start = sp + 1;
  }
  let end = Math.min(clean.length, start + maxLen);
  if (end < clean.length) {
    const sp = clean.lastIndexOf(" ", end);
    if (sp > start + 60) end = sp;
  }
  const prefix = start > 0 ? "…" : "";
  const suffix = end < clean.length ? "…" : "";
  return prefix + clean.slice(start, end).trim() + suffix;
}

function querySourcebookSearch(index, options = {}) {
  const list = Array.isArray(index) ? index : buildSourcebookSearchIndex();
  const qRaw = String(options.query || "").trim().toLowerCase();
  const tokens = qRaw ? qRaw.split(/\s+/).filter(Boolean) : [];
  const fields = {
    title: options.fields?.title !== false,
    description: options.fields?.description !== false
  };
  if (tokens.length && !fields.title && !fields.description) return [];

  const sourceFilter = String(options.sourcebook || "").trim();
  const chapterFilter = String(options.chapter || "").trim();
  const categoryFilter = String(options.category || "").trim();
  const excludeOverlap = Boolean(options.excludeCatalogOverlap);
  const auditedOnly = Boolean(options.auditedOnly);

  const matches = [];
  for (const entry of list) {
    if (sourceFilter && entry.source !== sourceFilter) continue;
    if (chapterFilter && entry.chapterLabel !== chapterFilter) continue;
    if (categoryFilter && entry.category !== categoryFilter) continue;
    if (excludeOverlap && entry.hasCatalogOverlap) continue;
    if (auditedOnly && !entry.audited) continue;

    let score = 0;
    if (tokens.length) {
      let ok = true;
      let allInTitle = fields.title;
      for (const tok of tokens) {
        const hitTitle = fields.title && entry.titleText.includes(tok);
        const hitSummary = fields.description && entry.summaryText && entry.summaryText.includes(tok);
        const hitBody = fields.description && entry.bodyText.includes(tok);
        if (!hitTitle) allInTitle = false;
        if (!hitTitle && !hitSummary && !hitBody) {
          ok = false;
          break;
        }
        if (hitTitle) score += 32;
        else if (hitSummary) score += 18;
        else if (hitBody) score += 6;
      }
      if (!ok) continue;
      if (fields.title && entry.normTitle === qRaw) score += 240;
      else if (fields.title && entry.normTitle.startsWith(qRaw)) score += 120;
      else if (fields.title && entry.titleText.includes(qRaw)) score += 55;
      if (allInTitle && tokens.length > 1) score += 20;
      if (fields.description && entry.summaryText && entry.summaryText.includes(qRaw)) score += 40;
      if (fields.description && entry.bodyText.includes(qRaw)) score += 25;
      if (entry.audited) score += 12;
      if (entry.hasCatalogOverlap) score -= 25;
    }

    const useCuratedSummary = Boolean(
      entry.audited &&
      entry.summary &&
      (!qRaw || entry.titleText.includes(qRaw) || entry.summaryText.includes(qRaw))
    );
    const snippet = useCuratedSummary
      ? entry.summary
      : extractSourcebookSnippet(entry.plainText, qRaw);

    matches.push({
      entry,
      isOwned: false,
      score,
      snippet
    });
  }

  matches.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.entry.order - b.entry.order;
  });

  return matches;
}

function _appendSourcebookRuleRefs(container, refs) {
  if (!container || !Array.isArray(refs) || !refs.length) return;
  const row = appendText(container, "div", "");
  row.className = "sbReaderLinksRow";
  for (const ref of refs) {
    if (!ref || typeof ref !== "object" || !ref.name) continue;
    const label = String(ref.label || ref.name).trim();
    if (!label) continue;
    if (typeof createRuleLink === "function") {
      const linkSource = { kind: ref.kind || "feat", name: ref.name };
      if (ref.className) linkSource.className = ref.className;
      if (ref.archetypeName) linkSource.archetypeName = ref.archetypeName;
      row.append(createRuleLink(label, linkSource));
    } else {
      const span = appendText(row, "span", label);
      span.className = "sbReaderLinkFallback";
    }
  }
}

function renderSourcebookBlock(container, block) {
  if (!container || !block || typeof block !== "object") return null;
  const type = String(block.type || "").trim();
  if (!type) return null;

  if (type === "summary") {
    const card = appendText(container, "section", "");
    card.className = "sbReaderSummary";
    if (block.title) {
      const h = appendText(card, "h3", String(block.title));
      h.className = "sbReaderSummaryTitle";
    }
    if (block.text) {
      const p = appendText(card, "p", String(block.text));
      p.className = "sbReaderParagraph";
    }
    if (Array.isArray(block.items) && block.items.length) {
      const ul = appendText(card, "ul", "");
      ul.className = "sbReaderList";
      for (const item of block.items) {
        if (item) appendText(ul, "li", String(item));
      }
    }
    return card;
  }

  if (type === "heading") {
    const tag = Number(block.level) === 4 ? "h4" : "h3";
    const h = appendText(container, tag, String(block.text || ""));
    h.className = tag === "h4" ? "sbReaderSubheading" : "sbReaderHeading";
    return h;
  }

  if (type === "paragraph") {
    const wrap = appendText(container, "div", "");
    wrap.className = "sbReaderParagraphBlock";
    if (block.text) {
      const p = appendText(wrap, "p", String(block.text));
      p.className = "sbReaderParagraph";
    }
    if (Array.isArray(block.ruleRefs) && block.ruleRefs.length) {
      _appendSourcebookRuleRefs(wrap, block.ruleRefs);
    }
    return wrap;
  }

  if (type === "callout") {
    const tone = block.tone === "warning" ? "is-warning" : (block.tone === "tip" ? "is-tip" : "is-info");
    const box = appendText(container, "aside", "");
    box.className = "sbReaderCallout " + tone;
    if (block.title) {
      const titleEl = appendText(box, "div", String(block.title));
      titleEl.className = "sbReaderCalloutTitle";
    }
    if (block.text) {
      const p = appendText(box, "p", String(block.text));
      p.className = "sbReaderParagraph";
    }
    if (Array.isArray(block.items) && block.items.length) {
      const ul = appendText(box, "ul", "");
      ul.className = "sbReaderList";
      for (const item of block.items) {
        if (item) appendText(ul, "li", String(item));
      }
    }
    if (Array.isArray(block.ruleRefs) && block.ruleRefs.length) {
      _appendSourcebookRuleRefs(box, block.ruleRefs);
    }
    return box;
  }

  if (type === "table") {
    const headers = Array.isArray(block.headers) ? block.headers : [];
    const rows = Array.isArray(block.rows) ? block.rows : [];
    if (!headers.length && !rows.length) return null;
    const wrap = appendText(container, "div", "");
    wrap.className = "sbReaderTableWrap";
    const table = appendText(wrap, "table", "");
    table.className = "sbReaderTable";
    if (block.caption) {
      appendText(table, "caption", String(block.caption)).className = "sbReaderTableCaption";
    }
    if (headers.length) {
      const thead = appendText(table, "thead", "");
      const tr = appendText(thead, "tr", "");
      for (const hText of headers) {
        const th = appendText(tr, "th", String(hText ?? ""));
        th.scope = "col";
      }
    }
    if (rows.length) {
      const tbody = appendText(table, "tbody", "");
      for (const row of rows) {
        if (!Array.isArray(row)) continue;
        const tr = appendText(tbody, "tr", "");
        for (const cell of row) {
          appendText(tr, "td", String(cell ?? ""));
        }
      }
    }
    return wrap;
  }

  if (type === "list") {
    const items = Array.isArray(block.items) ? block.items : [];
    if (!items.length) return null;
    const wrap = appendText(container, "div", "");
    wrap.className = "sbReaderListBlock";
    if (block.title) {
      appendText(wrap, "h4", String(block.title)).className = "sbReaderSubheading";
    }
    const listEl = appendText(wrap, block.ordered ? "ol" : "ul", "");
    listEl.className = "sbReaderList";
    for (const item of items) {
      if (typeof item === "string") {
        appendText(listEl, "li", item);
      } else if (item && typeof item === "object") {
        const li = appendText(listEl, "li", "");
        if (item.ruleRef && item.ruleRef.name && typeof createRuleLink === "function") {
          const linkSource = { kind: item.ruleRef.kind || "feat", name: item.ruleRef.name };
          if (item.ruleRef.className) linkSource.className = item.ruleRef.className;
          if (item.ruleRef.archetypeName) linkSource.archetypeName = item.ruleRef.archetypeName;
          li.append(createRuleLink(String(item.term || item.ruleRef.name), linkSource));
          if (item.text) li.append(document.createTextNode(": " + String(item.text)));
        } else if (item.term) {
          appendText(li, "strong", String(item.term));
          if (item.text) li.append(document.createTextNode(": " + String(item.text)));
        } else if (item.text) {
          li.textContent = String(item.text);
        }
      }
    }
    return wrap;
  }

  if (type === "ruleLinks") {
    const refs = Array.isArray(block.refs) ? block.refs : [];
    if (!refs.length) return null;
    const sec = appendText(container, "section", "");
    sec.className = "sbReaderLinksSection";
    if (block.title) {
      appendText(sec, "h4", String(block.title)).className = "sbReaderSubheading";
    }
    _appendSourcebookRuleRefs(sec, refs);
    return sec;
  }

  return null;
}

function renderSourcebookReader(container, entry) {
  if (!container || !entry || typeof entry !== "object") return null;
  const reader = appendText(container, "div", "");
  reader.className = "sbReader";
  reader.dataset.audited = entry.audited ? "true" : "false";

  if (entry.hasCatalogOverlap && Array.isArray(entry.catalogOverlapKinds) && entry.catalogOverlapKinds.length) {
    const primaryKind = entry.catalogOverlapKinds[0];
    const kindLabel = GLOBAL_SEARCH_KIND_LABELS[primaryKind] || _gsHumanize(primaryKind);
    const notice = appendText(reader, "aside", "");
    notice.className = "sbReaderCallout is-info sbReaderOverlapNotice";
    const noticeText = appendText(notice, "p", "Individual " + kindLabel + " entries are indexed and searchable in the Rule Elements tab.");
    noticeText.className = "sbReaderParagraph";
    const jumpBtn = appendText(notice, "button", "Browse " + kindLabel + " in Rule Elements");
    jumpBtn.type = "button";
    jumpBtn.className = "sbReaderJumpBtn";
    jumpBtn.addEventListener("click", () => {
      const infoDialog = getElementById("infoModal");
      if (infoDialog && infoDialog.open) infoDialog.close();
      _gsState.mode = "rules";
      _gsState.kind = primaryKind;
      _gsState.category = "";
      _gsState.query = "";
      _gsState.page = 0;
      _gsState.activeIndex = 0;
      openGlobalSearchModal();
      const kindSel = getElementById("globalSearchKind");
      if (kindSel) kindSel.value = primaryKind;
      const input = getElementById("globalSearchInput");
      if (input) input.value = "";
      _renderGlobalSearchResults();
    });
  }

  if (entry.audited && Array.isArray(entry.blocks) && entry.blocks.length) {
    for (const block of entry.blocks) {
      renderSourcebookBlock(reader, block);
    }
    const hasRuleLinksBlock = entry.blocks.some(b => b && b.type === "ruleLinks");
    if (!hasRuleLinksBlock && Array.isArray(entry.ruleRefs) && entry.ruleRefs.length) {
      renderSourcebookBlock(reader, { type: "ruleLinks", title: "Related Rule Elements", refs: entry.ruleRefs });
    }
  }

  return reader;
}

function openSourcebookSection(entry, opts = {}) {
  if (!entry || typeof showInfo !== "function") return;
  const facts = [
    ["Sourcebook", entry.source || ""],
    ["Chapter", entry.chapterLabel || entry.chapterName || ""],
    ["Category", entry.categoryLabel || getSourcebookCategoryLabel(entry.category)]
  ].filter(([, v]) => Boolean(v));
  const useStructured = Boolean(entry.audited && Array.isArray(entry.blocks) && entry.blocks.length);
  showInfo(entry.title, facts, useStructured ? "" : (entry.text || ""), {
    push: Boolean(opts?.push),
    returnTo: opts?.returnTo || null,
    trigger: opts?.trigger || null,
    navKey: "sourcebook:" + entry.id,
    readOnly: true,
    afterRender: body => {
      if (useStructured || entry.hasCatalogOverlap) {
        const reader = renderSourcebookReader(body, entry);
        if (!useStructured && reader && body.firstChild) {
          const factsEl = body.querySelector(".infoFacts");
          if (factsEl && factsEl.nextSibling) body.insertBefore(reader, factsEl.nextSibling);
        }
      }
    }
  });
}

/* ============================================================================
   Lazy-Created Global Search Modal Controller
   ============================================================================ */

let _gsDialog = null;
let _gsTrigger = null;
let _gsSkipFocusRestore = false;
let _gsSourcebooksLoading = false;
let _gsSourcebooksError = "";
let _gsState = {
  mode: "rules",
  query: "",
  kind: "",
  category: "",
  sourcebook: "",
  bookSourcebook: "",
  bookChapter: "",
  bookCategory: "",
  hideOverlap: false,
  scope: "all",
  fields: { title: true, description: true, summary: true },
  page: 0,
  activeIndex: 0
};
let _gsLastPageItems = [];

function _populateSourcebookFilterOptions() {
  const bookSrcSel = getElementById("globalSearchBookSource");
  const bookChapSel = getElementById("globalSearchBookChapter");
  if (!bookSrcSel || !bookChapSel) return;
  const index = buildSourcebookSearchIndex();

  const curBook = _gsState.bookSourcebook;
  const books = [...new Set(index.map(e => e.source).filter(Boolean))];
  bookSrcSel.replaceChildren();
  const allBookOpt = document.createElement("option");
  allBookOpt.value = "";
  allBookOpt.textContent = "All sourcebooks";
  bookSrcSel.append(allBookOpt);
  for (const sb of books) {
    const opt = document.createElement("option");
    opt.value = sb;
    opt.textContent = sb;
    bookSrcSel.append(opt);
  }
  bookSrcSel.value = books.includes(curBook) ? curBook : "";
  _gsState.bookSourcebook = bookSrcSel.value;

  _populateSourcebookChapterOptions();
}

function _populateSourcebookChapterOptions() {
  const bookChapSel = getElementById("globalSearchBookChapter");
  if (!bookChapSel) return;
  const index = buildSourcebookSearchIndex();
  const selectedBook = _gsState.bookSourcebook;
  const chapters = [];
  const seen = new Set();
  for (const entry of index) {
    if (selectedBook && entry.source !== selectedBook) continue;
    const key = entry.chapterLabel;
    if (!key || seen.has(key)) continue;
    seen.add(key);
    chapters.push(key);
  }
  const curChap = _gsState.bookChapter;
  bookChapSel.replaceChildren();
  const allChapOpt = document.createElement("option");
  allChapOpt.value = "";
  allChapOpt.textContent = "All chapters";
  bookChapSel.append(allChapOpt);
  for (const ch of chapters) {
    const opt = document.createElement("option");
    opt.value = ch;
    opt.textContent = ch;
    bookChapSel.append(opt);
  }
  bookChapSel.value = chapters.includes(curChap) ? curChap : "";
  _gsState.bookChapter = bookChapSel.value;
}

function _renderGlobalSearchCategoryChips() {
  const row = getElementById("globalSearchCategoryRow");
  if (!row) return;
  const isBooks = _gsState.mode === "sourcebooks";
  const modeKey = isBooks ? "sourcebooks" : "rules";
  const activeId = isBooks ? _gsState.bookCategory : _gsState.category;

  // In-place sync when already rendered for the active mode: preserves keyboard focus and avoids DOM thrashing.
  if (row.dataset.renderedMode === modeKey) {
    const existing = row.querySelectorAll("button[data-gs-category]");
    if (existing.length > 0) {
      for (const btn of existing) {
        btn.setAttribute("aria-pressed", String(btn.dataset.gsCategory === activeId));
      }
      return;
    }
  }

  const hadFocusInRow = Boolean(document.activeElement && row.contains(document.activeElement));
  const focusedCat = hadFocusInRow ? document.activeElement?.dataset?.gsCategory : null;

  row.replaceChildren();
  row.dataset.renderedMode = modeKey;
  const lbl = appendText(row, "span", "Category:");
  lbl.className = "muted globalSearchFieldLabel";

  const items = isBooks
    ? [{ id: "", label: "All" }].concat(
        Object.entries(
          typeof SW5E_SOURCEBOOK_CATEGORIES !== "undefined" && SW5E_SOURCEBOOK_CATEGORIES
            ? SW5E_SOURCEBOOK_CATEGORIES
            : {
                coreRules: "Core Rules",
                characterCreation: "Character & Advancement",
                combat: "Combat",
                casting: "Force & Tech Casting",
                equipment: "Equipment & Gear",
                downtime: "Downtime & Factions",
                reference: "Conditions & Variants"
              }
        ).map(([id, label]) => ({ id, label }))
      )
    : GLOBAL_SEARCH_RULE_CATEGORIES;

  let refocusBtn = null;
  for (const item of items) {
    const btn = appendText(row, "button", item.label);
    btn.type = "button";
    btn.className = "pickerChip";
    btn.dataset.gsCategory = item.id;
    btn.setAttribute("aria-pressed", String(activeId === item.id));
    btn.addEventListener("click", () => {
      if (isBooks) _gsState.bookCategory = item.id;
      else _gsState.category = item.id;
      _gsState.page = 0;
      _gsState.activeIndex = 0;
      _renderGlobalSearchCategoryChips();
      _renderGlobalSearchResults();
    });
    if (hadFocusInRow && focusedCat !== null && item.id === focusedCat) refocusBtn = btn;
    row.append(btn);
  }
  if (refocusBtn && typeof refocusBtn.focus === "function") {
    refocusBtn.focus({ preventScroll: true });
  }
}

function _syncGlobalSearchModeUI() {
  const isBooks = _gsState.mode === "sourcebooks";
  const rulesBtn = getElementById("globalSearchModeRules");
  const booksBtn = getElementById("globalSearchModeBooks");
  const input = getElementById("globalSearchInput");
  const ownedBtn = getElementById("globalSearchOwnedOnly");
  const kindSel = getElementById("globalSearchKind");
  const srcSel = getElementById("globalSearchSource");
  const bookSrcSel = getElementById("globalSearchBookSource");
  const bookChapSel = getElementById("globalSearchBookChapter");
  const titleBtn = getElementById("globalSearchFieldTitle");
  const descBtn = getElementById("globalSearchFieldDesc");
  const sumBtn = getElementById("globalSearchFieldSummary");

  if (rulesBtn) rulesBtn.setAttribute("aria-pressed", String(!isBooks));
  if (booksBtn) booksBtn.setAttribute("aria-pressed", String(isBooks));
  if (input) {
    input.placeholder = isBooks
      ? "Search Player's Handbook, Wretched Hives & Expanded Content…"
      : "Search feats, powers, classes, gear, rules…";
    input.setAttribute("aria-label", isBooks ? "Search SW5e sourcebook text" : "Search all SW5e rule elements");
    if (input.value !== _gsState.query) input.value = _gsState.query;
  }
  if (ownedBtn) ownedBtn.hidden = isBooks;
  if (kindSel) {
    kindSel.hidden = isBooks;
    if (kindSel.value !== _gsState.kind) kindSel.value = _gsState.kind;
  }
  if (srcSel) {
    srcSel.hidden = isBooks;
    if (srcSel.value !== _gsState.sourcebook) srcSel.value = _gsState.sourcebook;
  }
  if (bookSrcSel) {
    bookSrcSel.hidden = !isBooks;
    if (bookSrcSel.value !== _gsState.bookSourcebook) bookSrcSel.value = _gsState.bookSourcebook;
  }
  if (bookChapSel) {
    bookChapSel.hidden = !isBooks;
    if (bookChapSel.value !== _gsState.bookChapter) bookChapSel.value = _gsState.bookChapter;
  }
  if (titleBtn) titleBtn.textContent = isBooks ? "Heading" : "Title";
  if (descBtn) descBtn.textContent = isBooks ? "Text" : "Description";
  if (sumBtn) sumBtn.hidden = isBooks;
  const hideOverlapBtn = getElementById("globalSearchHideOverlap");
  if (hideOverlapBtn) {
    hideOverlapBtn.hidden = !isBooks;
    hideOverlapBtn.setAttribute("aria-pressed", String(Boolean(_gsState.hideOverlap)));
  }
  _renderGlobalSearchCategoryChips();
}

function _setGlobalSearchMode(mode) {
  const nextMode = mode === "sourcebooks" ? "sourcebooks" : "rules";
  if (_gsState.mode === nextMode) return;
  _gsState.mode = nextMode;
  _gsState.page = 0;
  _gsState.activeIndex = 0;
  _syncGlobalSearchModeUI();

  if (nextMode === "sourcebooks") {
    if (typeof SW5E_SOURCEBOOK_SECTIONS !== "undefined" && Array.isArray(SW5E_SOURCEBOOK_SECTIONS)) {
      _gsSourcebooksError = "";
      _populateSourcebookFilterOptions();
      _renderGlobalSearchResults();
    } else {
      _gsSourcebooksLoading = true;
      _gsSourcebooksError = "";
      _renderGlobalSearchResults();
      ensureSourcebooksLoaded()
        .then(() => {
          _gsSourcebooksLoading = false;
          _gsSourcebooksError = "";
          _populateSourcebookFilterOptions();
          if (_gsState.mode === "sourcebooks") _renderGlobalSearchResults();
        })
        .catch(() => {
          _gsSourcebooksLoading = false;
          _gsSourcebooksError = "Could not load sourcebook text index.";
          if (_gsState.mode === "sourcebooks") _renderGlobalSearchResults();
        });
    }
  } else {
    _renderGlobalSearchResults();
  }
}

function _ensureGlobalSearchModal() {
  if (_gsDialog && _gsDialog.isConnected) return _gsDialog;
  if (typeof document === "undefined") return null;

  const index = buildGlobalSearchIndex();
  const sourcebooks = [...new Set(index.map(e => e.source).filter(Boolean))].sort();
  const kinds = (typeof SUPPORTED_RULE_ELEMENT_KINDS !== "undefined" ? SUPPORTED_RULE_ELEMENT_KINDS : Object.keys(GLOBAL_SEARCH_KIND_LABELS));

  const dialog = document.createElement("dialog");
  dialog.id = "globalSearchModal";
  dialog.className = "sheetDialog modalCatalog";
  dialog.setAttribute("aria-labelledby", "globalSearchTitle");

  const header = appendText(dialog, "header", "");
  header.className = "top dialogHeader";
  const h2 = appendText(header, "h2", "Search SW5e Rules");
  h2.id = "globalSearchTitle";
  const closeBtn = appendText(header, "button", "×");
  closeBtn.type = "button";
  closeBtn.id = "closeGlobalSearch";
  closeBtn.className = "dialogClose";
  closeBtn.setAttribute("aria-label", "Close global search");

  const body = appendText(dialog, "div", "");
  body.id = "globalSearchBody";
  body.className = "dialogBody catalogBody";

  const toolbar = appendText(body, "div", "");
  toolbar.className = "catalogToolbar globalSearchToolbar";

  // Row 0: Mode switcher (Rule Elements vs Sourcebook Text)
  const modeRow = appendText(toolbar, "div", "");
  modeRow.className = "pickerChips globalSearchModes";
  modeRow.setAttribute("role", "group");
  modeRow.setAttribute("aria-label", "Search mode");
  const modeLbl = appendText(modeRow, "span", "Mode:");
  modeLbl.className = "muted globalSearchFieldLabel";

  const modeRulesBtn = appendText(modeRow, "button", "Rule Elements");
  modeRulesBtn.type = "button";
  modeRulesBtn.id = "globalSearchModeRules";
  modeRulesBtn.className = "pickerChip";
  modeRulesBtn.setAttribute("aria-pressed", "true");
  modeRulesBtn.addEventListener("click", () => _setGlobalSearchMode("rules"));

  const modeBooksBtn = appendText(modeRow, "button", "Sourcebook Text");
  modeBooksBtn.type = "button";
  modeBooksBtn.id = "globalSearchModeBooks";
  modeBooksBtn.className = "pickerChip";
  modeBooksBtn.setAttribute("aria-pressed", "false");
  modeBooksBtn.addEventListener("click", () => _setGlobalSearchMode("sourcebooks"));

  // Row 1: Search input + Owned toggle
  const row1 = appendText(toolbar, "div", "");
  row1.className = "catalogToolbarRow";
  const input = document.createElement("input");
  input.type = "search";
  input.id = "globalSearchInput";
  input.placeholder = "Search feats, powers, classes, gear, rules…";
  input.setAttribute("aria-label", "Search all SW5e rule elements");
  input.setAttribute("aria-controls", "globalSearchList");
  input.autocomplete = "off";
  row1.append(input);

  const ownedBtn = appendText(row1, "button", "Owned only");
  ownedBtn.type = "button";
  ownedBtn.id = "globalSearchOwnedOnly";
  ownedBtn.className = "pickerChip";
  ownedBtn.setAttribute("aria-pressed", "false");

  const hideOverlapBtn = appendText(row1, "button", "Hide catalog duplicates");
  hideOverlapBtn.type = "button";
  hideOverlapBtn.id = "globalSearchHideOverlap";
  hideOverlapBtn.className = "pickerChip";
  hideOverlapBtn.setAttribute("aria-pressed", "false");
  hideOverlapBtn.hidden = true;
  hideOverlapBtn.addEventListener("click", () => {
    _gsState.hideOverlap = !_gsState.hideOverlap;
    hideOverlapBtn.setAttribute("aria-pressed", String(_gsState.hideOverlap));
    _gsState.page = 0;
    _gsState.activeIndex = 0;
    _renderGlobalSearchResults();
  });

  // Row 2: Kind + Sourcebook filters (Rule Elements) & Sourcebook + Chapter filters (Sourcebook Text)
  const row2 = appendText(toolbar, "div", "");
  row2.className = "catalogToolbarRow";

  const kindSel = document.createElement("select");
  kindSel.id = "globalSearchKind";
  kindSel.setAttribute("aria-label", "Filter by rule element kind");
  const allKindOpt = document.createElement("option");
  allKindOpt.value = "";
  allKindOpt.textContent = "All kinds (" + kinds.length + ")";
  kindSel.append(allKindOpt);
  for (const k of kinds) {
    const opt = document.createElement("option");
    opt.value = k;
    opt.textContent = GLOBAL_SEARCH_KIND_LABELS[k] || _gsHumanize(k);
    kindSel.append(opt);
  }
  row2.append(kindSel);

  const srcSel = document.createElement("select");
  srcSel.id = "globalSearchSource";
  srcSel.setAttribute("aria-label", "Filter by sourcebook");
  const allSrcOpt = document.createElement("option");
  allSrcOpt.value = "";
  allSrcOpt.textContent = "All sourcebooks";
  srcSel.append(allSrcOpt);
  for (const sb of sourcebooks) {
    const opt = document.createElement("option");
    opt.value = sb;
    opt.textContent = sb;
    srcSel.append(opt);
  }
  row2.append(srcSel);

  const bookSrcSel = document.createElement("select");
  bookSrcSel.id = "globalSearchBookSource";
  bookSrcSel.setAttribute("aria-label", "Filter sourcebook text by sourcebook");
  bookSrcSel.hidden = true;
  const allBookSrcOpt = document.createElement("option");
  allBookSrcOpt.value = "";
  allBookSrcOpt.textContent = "All sourcebooks";
  bookSrcSel.append(allBookSrcOpt);
  row2.append(bookSrcSel);

  const bookChapSel = document.createElement("select");
  bookChapSel.id = "globalSearchBookChapter";
  bookChapSel.setAttribute("aria-label", "Filter sourcebook text by chapter");
  bookChapSel.hidden = true;
  const allBookChapOpt = document.createElement("option");
  allBookChapOpt.value = "";
  allBookChapOpt.textContent = "All chapters";
  bookChapSel.append(allBookChapOpt);
  row2.append(bookChapSel);

  // Row 2b: Category filter pills (mode-aware)
  const catRow = appendText(toolbar, "div", "");
  catRow.id = "globalSearchCategoryRow";
  catRow.className = "pickerChips globalSearchCategories";
  catRow.setAttribute("role", "group");
  catRow.setAttribute("aria-label", "Category filter");

    // Row 3: Field-focus toggles (Title, Description, Summary / Effects)
  const row3 = appendText(toolbar, "div", "");
  row3.className = "pickerChips globalSearchFields";
  row3.setAttribute("role", "group");
  row3.setAttribute("aria-label", "Search fields");
  const fieldLbl = appendText(row3, "span", "Search in:");
  fieldLbl.className = "muted globalSearchFieldLabel";

  const makeFieldChip = (id, label, key) => {
    const btn = appendText(row3, "button", label);
    btn.type = "button";
    btn.id = id;
    btn.className = "pickerChip";
    btn.dataset.gsField = key;
    btn.setAttribute("aria-pressed", "true");
    btn.addEventListener("click", () => {
      _gsState.fields[key] = !_gsState.fields[key];
      btn.setAttribute("aria-pressed", String(_gsState.fields[key]));
      _gsState.page = 0;
      _gsState.activeIndex = 0;
      _renderGlobalSearchResults();
    });
    return btn;
  };
  makeFieldChip("globalSearchFieldTitle", "Title", "title");
  makeFieldChip("globalSearchFieldDesc", "Description", "description");
  makeFieldChip("globalSearchFieldSummary", "Summary / Effects", "summary");

  // Results list
  const list = appendText(body, "div", "");
  list.id = "globalSearchList";
  list.className = "library globalSearchList";
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", "Search results");

  // Footer with status + pagination
  const footer = appendText(dialog, "footer", "");
  footer.className = "dialogFooter catalogFooter";
  const footRow = appendText(footer, "div", "");
  footRow.className = "row wrap";
  const status = appendText(footRow, "p", "");
  status.id = "globalSearchStatus";
  status.className = "muted";
  status.setAttribute("role", "status");

  const nav = appendText(footRow, "nav", "");
  nav.id = "globalSearchPages";
  nav.className = "row";
  nav.setAttribute("aria-label", "Global search pages");
  nav.hidden = true;
  const prevBtn = appendText(nav, "button", "Previous");
  prevBtn.type = "button";
  prevBtn.id = "globalSearchPrev";
  const nextBtn = appendText(nav, "button", "Next");
  nextBtn.type = "button";
  nextBtn.id = "globalSearchNext";

  prevBtn.addEventListener("click", () => {
    if (_gsState.page > 0) {
      _gsState.page--;
      _gsState.activeIndex = 0;
      _renderGlobalSearchResults();
      body.scrollTop = 0;
    }
  });
  nextBtn.addEventListener("click", () => {
    _gsState.page++;
    _gsState.activeIndex = 0;
    _renderGlobalSearchResults();
    body.scrollTop = 0;
  });

  const onSearchChange = () => {
    _gsState.query = input.value;
    _gsState.page = 0;
    _gsState.activeIndex = 0;
    _renderGlobalSearchResults();
  };
  input.addEventListener("input", onSearchChange);

  kindSel.addEventListener("change", () => {
    _gsState.kind = kindSel.value;
    _gsState.page = 0;
    _gsState.activeIndex = 0;
    _renderGlobalSearchResults();
  });

  srcSel.addEventListener("change", () => {
    _gsState.sourcebook = srcSel.value;
    _gsState.page = 0;
    _gsState.activeIndex = 0;
    _renderGlobalSearchResults();
  });

  bookSrcSel.addEventListener("change", () => {
    _gsState.bookSourcebook = bookSrcSel.value;
    _gsState.bookChapter = "";
    _populateSourcebookChapterOptions();
    _gsState.page = 0;
    _gsState.activeIndex = 0;
    _renderGlobalSearchResults();
  });

  bookChapSel.addEventListener("change", () => {
    _gsState.bookChapter = bookChapSel.value;
    _gsState.page = 0;
    _gsState.activeIndex = 0;
    _renderGlobalSearchResults();
  });

  ownedBtn.addEventListener("click", () => {
    if (ownedBtn.disabled) return;
    _gsState.scope = _gsState.scope === "owned" ? "all" : "owned";
    ownedBtn.setAttribute("aria-pressed", String(_gsState.scope === "owned"));
    _gsState.page = 0;
    _gsState.activeIndex = 0;
    _renderGlobalSearchResults();
  });

  dialog.addEventListener("keydown", event => {
    if (event.key === "ArrowDown") {
      if (!_gsLastPageItems.length) return;
      event.preventDefault();
      _gsState.activeIndex = (_gsState.activeIndex + 1) % _gsLastPageItems.length;
      _syncGlobalSearchActiveRow();
    } else if (event.key === "ArrowUp") {
      if (!_gsLastPageItems.length) return;
      event.preventDefault();
      _gsState.activeIndex = (_gsState.activeIndex - 1 + _gsLastPageItems.length) % _gsLastPageItems.length;
      _syncGlobalSearchActiveRow();
    } else if (event.key === "Home" && event.target?.tagName !== "INPUT" && event.target?.tagName !== "SELECT") {
      if (!_gsLastPageItems.length) return;
      event.preventDefault();
      _gsState.activeIndex = 0;
      _syncGlobalSearchActiveRow();
    } else if (event.key === "End" && event.target?.tagName !== "INPUT" && event.target?.tagName !== "SELECT") {
      if (!_gsLastPageItems.length) return;
      event.preventDefault();
      _gsState.activeIndex = _gsLastPageItems.length - 1;
      _syncGlobalSearchActiveRow();
    } else if (event.key === "Enter") {
      const targetTag = event.target?.tagName;
      if (targetTag === "BUTTON" && !event.target.classList.contains("globalSearchRow")) return;
      if (targetTag === "SELECT") return;
      if (!_gsLastPageItems.length) return;
      event.preventDefault();
      const idx = Math.max(0, Math.min(_gsState.activeIndex, _gsLastPageItems.length - 1));
      _openGlobalSearchEntry(_gsLastPageItems[idx].entry);
    }
  });

  dialog.addEventListener("close", () => {
    if (_gsSkipFocusRestore) {
      _gsSkipFocusRestore = false;
      return;
    }
    const trig = _gsTrigger;
    _gsTrigger = null;
    const fallback = getElementById("openGlobalSearchBtn");
    if (typeof restoreDialogFocus === "function") {
      restoreDialogFocus(trig, fallback);
    } else if (trig && trig !== document.body && trig !== document.documentElement && trig.isConnected && typeof trig.focus === "function") {
      trig.focus({ preventScroll: true });
    } else if (fallback && fallback.isConnected && typeof fallback.focus === "function") {
      fallback.focus({ preventScroll: true });
    }
  });

  wireDialogDismissal(dialog, closeBtn);
  document.body.append(dialog);
  _gsDialog = dialog;
  return dialog;
}

function _syncGlobalSearchActiveRow() {
  const list = getElementById("globalSearchList");
  const input = getElementById("globalSearchInput");
  if (!list) return;
  const rows = [...list.querySelectorAll(".globalSearchRow")];
  rows.forEach((btn, idx) => {
    const active = idx === _gsState.activeIndex;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
    if (active) {
      if (input) input.setAttribute("aria-activedescendant", btn.id);
      if (typeof btn.scrollIntoView === "function") btn.scrollIntoView({ block: "nearest" });
    }
  });
  if (!rows.length && input) input.removeAttribute("aria-activedescendant");
}

function _openGlobalSearchEntry(entry) {
  if (!entry) return;
  const rawTrigger = _gsTrigger;
  const savedTrigger = (rawTrigger && rawTrigger !== document.body && rawTrigger !== document.documentElement && rawTrigger.isConnected)
    ? rawTrigger
    : getElementById("openGlobalSearchBtn");
  const savedPage = _gsState.page;
  const savedActiveIndex = _gsState.activeIndex;
  const returnTo = {
    label: "Search",
    originDialogId: "globalSearchModal",
    reopen: () => {
      _gsState.page = savedPage;
      _gsState.activeIndex = savedActiveIndex;
      openGlobalSearchModal(savedTrigger, { preserveState: true });
    }
  };
  _gsSkipFocusRestore = true;
  if (_gsDialog && _gsDialog.open) _gsDialog.close();
  if (entry.isSourcebook) {
    openSourcebookSection(entry, { push: false, returnTo });
  } else if (typeof openRuleElement === "function") {
    const profile = typeof app !== "undefined" ? app?.character?.profile : null;
    const session = typeof app !== "undefined" ? app?.character?.session : null;
    openRuleElement(entry.resolveSource, { push: false, profile, session, returnTo });
  }
  const infoDialog = getElementById("infoModal");
  if (infoDialog && savedTrigger && savedTrigger.isConnected) {
    infoDialog._trigger = savedTrigger;
  }
}

function _renderSourcebookSearchResults(list, status, pages, prevBtn, nextBtn) {
  if (_gsSourcebooksLoading) {
    _gsLastPageItems = [];
    list.replaceChildren();
    const loading = appendText(list, "p", "Loading sourcebook text…");
    loading.className = "muted globalSearchEmpty";
    status.textContent = "Loading…";
    if (pages) pages.hidden = true;
    return;
  }
  if (_gsSourcebooksError) {
    _gsLastPageItems = [];
    list.replaceChildren();
    const errEl = appendText(list, "p", _gsSourcebooksError);
    errEl.className = "danger globalSearchEmpty";
    status.textContent = "0 matches";
    if (pages) pages.hidden = true;
    return;
  }

  const anyField = _gsState.fields.title || _gsState.fields.description;
  if (!anyField && _gsState.query.trim()) {
    _gsLastPageItems = [];
    list.replaceChildren();
    const empty = appendText(list, "p", "Enable at least one search field (Heading or Text).");
    empty.className = "muted globalSearchEmpty";
    status.textContent = "0 matches";
    if (pages) pages.hidden = true;
    return;
  }

  const index = buildSourcebookSearchIndex();
  const allMatches = querySourcebookSearch(index, {
    query: _gsState.query,
    sourcebook: _gsState.bookSourcebook,
    chapter: _gsState.bookChapter,
    category: _gsState.bookCategory,
    excludeCatalogOverlap: _gsState.hideOverlap,
    fields: { title: _gsState.fields.title, description: _gsState.fields.description }
  });

  const total = allMatches.length;
  const maxPage = Math.max(0, Math.ceil(total / GLOBAL_SEARCH_PAGE_SIZE) - 1);
  if (_gsState.page > maxPage) _gsState.page = maxPage;

  const start = _gsState.page * GLOBAL_SEARCH_PAGE_SIZE;
  const pageItems = allMatches.slice(start, start + GLOBAL_SEARCH_PAGE_SIZE);
  _gsLastPageItems = pageItems;
  if (_gsState.activeIndex >= pageItems.length) _gsState.activeIndex = 0;

  list.replaceChildren();
  if (!pageItems.length) {
    const empty = appendText(list, "p", "No matching sourcebook sections found.");
    empty.className = "muted globalSearchEmpty";
    status.textContent = "0 matches";
    if (pages) pages.hidden = true;
    return;
  }

  pageItems.forEach((item, idx) => {
    const { entry, snippet } = item;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "gsResult_" + idx;
    btn.className = "globalSearchRow" + (idx === _gsState.activeIndex ? " is-active" : "");
    btn.setAttribute("role", "option");
    btn.setAttribute("aria-selected", String(idx === _gsState.activeIndex));
    btn.dataset.sourcebookId = entry.id;
    btn.dataset.sourcebook = entry.source;
    btn.dataset.sectionTitle = entry.title;

    const left = appendText(btn, "span", "");
    left.className = "globalSearchRowMain";
    appendText(left, "b", entry.title);
    const metaText = [entry.chapterLabel, entry.categoryLabel].filter(Boolean).join(" · ");
    const meta = appendText(left, "small", metaText);
    meta.className = "muted";
    if (snippet) {
      const sum = appendText(left, "small", snippet);
      sum.className = "globalSearchSummary";
    }

    const right = appendText(btn, "span", "");
    right.className = "globalSearchRowBadges";
    const bookBadge = appendText(right, "span", entry.source);
    bookBadge.className = "globalSearchKindBadge";
    if (entry.audited) {
      const structBadge = appendText(right, "span", "Structured");
      structBadge.className = "globalSearchStructuredBadge";
    } else if (entry.hasCatalogOverlap) {
      const ovBadge = appendText(right, "span", "Catalog ref");
      ovBadge.className = "globalSearchOverlapBadge";
    }

    btn.addEventListener("mouseenter", () => {
      _gsState.activeIndex = idx;
      _syncGlobalSearchActiveRow();
    });
    btn.addEventListener("click", () => {
      _gsState.activeIndex = idx;
      _openGlobalSearchEntry(entry);
    });
    list.append(btn);
  });

  const end = Math.min(total, start + pageItems.length);
  status.textContent = "Showing " + (start + 1) + "–" + end + " of " + total + " sourcebook section" + (total === 1 ? "" : "s");
  if (pages) {
    pages.hidden = total <= GLOBAL_SEARCH_PAGE_SIZE;
    if (prevBtn) prevBtn.disabled = _gsState.page <= 0;
    if (nextBtn) nextBtn.disabled = _gsState.page >= maxPage;
  }
  _syncGlobalSearchActiveRow();
}

function _renderGlobalSearchResults() {
  const list = getElementById("globalSearchList");
  const status = getElementById("globalSearchStatus");
  const pages = getElementById("globalSearchPages");
  const prevBtn = getElementById("globalSearchPrev");
  const nextBtn = getElementById("globalSearchNext");
  const ownedBtn = getElementById("globalSearchOwnedOnly");
  if (!list || !status) return;

  _syncGlobalSearchModeUI();
  if (_gsState.mode === "sourcebooks") {
    _renderSourcebookSearchResults(list, status, pages, prevBtn, nextBtn);
    return;
  }

  const hasChar = typeof app !== "undefined" && Boolean(app?.character);
  if (ownedBtn) {
    ownedBtn.disabled = !hasChar;
    if (!hasChar) {
      ownedBtn.title = "Load a character to filter by owned rule elements";
      if (_gsState.scope === "owned") {
        _gsState.scope = "all";
        ownedBtn.setAttribute("aria-pressed", "false");
      }
    } else {
      ownedBtn.removeAttribute("title");
      ownedBtn.setAttribute("aria-pressed", String(_gsState.scope === "owned"));
    }
  }

  const profile = hasChar ? app.character.profile : null;
  const session = hasChar ? app.character.session : null;
  const index = buildGlobalSearchIndex();

  const anyField = _gsState.fields.title || _gsState.fields.description || _gsState.fields.summary;
  if (!anyField && _gsState.query.trim()) {
    _gsLastPageItems = [];
    list.replaceChildren();
    const empty = appendText(list, "p", "Enable at least one search field (Title, Description, or Summary / Effects).");
    empty.className = "muted globalSearchEmpty";
    status.textContent = "0 matches";
    if (pages) pages.hidden = true;
    return;
  }

  const allMatches = queryGlobalSearch(index, _gsState, profile, session);
  const total = allMatches.length;
  const maxPage = Math.max(0, Math.ceil(total / GLOBAL_SEARCH_PAGE_SIZE) - 1);
  if (_gsState.page > maxPage) _gsState.page = maxPage;

  const start = _gsState.page * GLOBAL_SEARCH_PAGE_SIZE;
  const pageItems = allMatches.slice(start, start + GLOBAL_SEARCH_PAGE_SIZE);
  _gsLastPageItems = pageItems;
  if (_gsState.activeIndex >= pageItems.length) _gsState.activeIndex = 0;

  list.replaceChildren();
  if (!pageItems.length) {
    const empty = appendText(list, "p", "No matching rule elements found.");
    empty.className = "muted globalSearchEmpty";
    status.textContent = "0 matches";
    if (pages) pages.hidden = true;
    return;
  }

  pageItems.forEach((item, idx) => {
    const { entry, isOwned } = item;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "gsResult_" + idx;
    btn.className = "globalSearchRow" + (idx === _gsState.activeIndex ? " is-active" : "");
    btn.setAttribute("role", "option");
    btn.setAttribute("aria-selected", String(idx === _gsState.activeIndex));
    btn.dataset.ruleKind = entry.kind;
    btn.dataset.ruleName = entry.name;

    const left = appendText(btn, "span", "");
    left.className = "globalSearchRowMain";
    appendText(left, "b", entry.name);
    const subtitleText = _gsInterpolate(entry.subtitle, profile, session);
    const summaryText = _gsInterpolate(entry.summaryDisplay, profile, session);
    const metaParts = [subtitleText, entry.source].filter(Boolean);
    if (metaParts.length) {
      const meta = appendText(left, "small", metaParts.join(" · "));
      meta.className = "muted";
    }
    if (summaryText && summaryText !== subtitleText) {
      const sum = appendText(left, "small", summaryText);
      sum.className = "globalSearchSummary";
    }

    const right = appendText(btn, "span", "");
    right.className = "globalSearchRowBadges";
    const kindBadge = appendText(right, "span", entry.kindLabel);
    kindBadge.className = "globalSearchKindBadge";
    if (isOwned) {
      const ownedBadge = appendText(right, "span", "Owned");
      ownedBadge.className = "globalSearchOwnedBadge";
    }

    btn.addEventListener("mouseenter", () => {
      _gsState.activeIndex = idx;
      _syncGlobalSearchActiveRow();
    });
    btn.addEventListener("click", () => {
      _gsState.activeIndex = idx;
      _openGlobalSearchEntry(entry);
    });
    list.append(btn);
  });

  const end = Math.min(total, start + pageItems.length);
  status.textContent = "Showing " + (start + 1) + "–" + end + " of " + total + " rule element" + (total === 1 ? "" : "s");
  if (pages) {
    pages.hidden = total <= GLOBAL_SEARCH_PAGE_SIZE;
    if (prevBtn) prevBtn.disabled = _gsState.page <= 0;
    if (nextBtn) nextBtn.disabled = _gsState.page >= maxPage;
  }
  _syncGlobalSearchActiveRow();
}

function openGlobalSearchModal(trigger = null, opts = {}) {
  const dialog = _ensureGlobalSearchModal();
  if (!dialog) return;
  if (typeof closeMathPopover === "function" && typeof activeMathPopover !== "undefined" && activeMathPopover) {
    closeMathPopover(false);
  }
  if (!dialog.open) {
    _gsTrigger = trigger || document.activeElement || null;
  }
  const preserve = Boolean(opts?.preserveState);
  if (!preserve) {
    _gsState.page = 0;
    _gsState.activeIndex = 0;
  }
  _renderGlobalSearchResults();
  if (!dialog.open) dialog.showModal();
  const input = getElementById("globalSearchInput");
  if (input) {
    input.focus({ preventScroll: true });
    if (preserve) {
      const len = input.value.length;
      if (typeof input.setSelectionRange === "function") {
        try { input.setSelectionRange(len, len); } catch {}
      }
    } else {
      input.select();
    }
  }
}
