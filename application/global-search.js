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
  focusProperty: "Casting Property",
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
  { id: "gear", label: "Gear & Conditions", kinds: Object.freeze(["equipment", "weaponProperty", "armorProperty", "focusProperty", "condition"]) }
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
    if (typeof buildEquipmentSearchTokens === "function") {
      const roleTokens = buildEquipmentSearchTokens(record);
      if (roleTokens.length) addSearchOnly(roleTokens.join(" "));
    }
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
    const cleanForDisplay = raw => typeof stripOrFormatInlineMarkdown === "function"
      ? stripOrFormatInlineMarkdown(raw, { singleLine: true })
      : String(raw || "").trim();
    const cleanSummaryDisplay = summaryDisplay ? cleanForDisplay(summaryDisplay) : "";
    const cleanDescDisplay = descStr ? cleanForDisplay(descStr) : "";
    const fallbackDisplay = cleanSummaryDisplay || (subtitle ? cleanForDisplay(subtitle) : (cleanDescDisplay ? (cleanDescDisplay.length > 120 ? cleanDescDisplay.slice(0, 117) + "…" : cleanDescDisplay) : ""));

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

  // 17b. focusProperty
  if (typeof SW5E_FOCUS_PROPERTIES !== "undefined" && Array.isArray(SW5E_FOCUS_PROPERTIES)) {
    for (const rec of SW5E_FOCUS_PROPERTIES) {
      const { summaryText, summaryDisplay } = summarizeStructuredRuleElement(rec, "focusProperty");
      pushEntry({
        kind: "focusProperty",
        name: rec.name,
        subtitle: rec.prerequisite || "Casting Property",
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
    const propCategory = rule?.armor === "Shield" ? "Shield" : (rule?.castingFocus ? "Focus" : (rule?.category || ""));
    const isArmorOrShield = Boolean(rule && (rule.category === "Armor" || rule.armor === "Shield"));
    const isFocus = Boolean(rule && (rule.castingFocus || rule.category === "Focus" || rule.category === "DataRecordingAndStorage"));
    for (const rawProp of (rule?.properties || [])) {
      const hit = typeof resolveEquipmentPropertyKind === "function"
        ? resolveEquipmentPropertyKind(rawProp, propCategory, rule)
        : null;
      if (hit?.kind && hit?.baseName) {
        add(hit.kind, hit.baseName);
      } else {
        const pName = typeof parsePropertySpec === "function" ? parsePropertySpec(rawProp).name : rawProp;
        add(isFocus ? "focusProperty" : (isArmorOrShield ? "armorProperty" : "weaponProperty"), pName);
      }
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
  const hasActor = Boolean(profile || session);
  const prioritizeOwned = options.prioritizeOwned !== false && hasActor;
  const ownedKeys = hasActor ? collectOwnedRuleElementKeys(profile, session) : new Set();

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

    matches.push({ entry, isOwned, tier: isOwned ? "owned" : "all", score });
  }

  matches.sort((a, b) => {
    if (prioritizeOwned && a.isOwned !== b.isOwned) return a.isOwned ? -1 : 1;
    if (b.score !== a.score) return b.score - a.score;
    if (a.isOwned !== b.isOwned) return a.isOwned ? -1 : 1;
    return a.entry.name.localeCompare(b.entry.name) || a.entry.kindLabel.localeCompare(b.entry.kindLabel);
  });

  return matches;
}

function resolveGlobalSearchSheetTarget(entry, profile = null, session = null) {
  if (!entry || typeof entry !== "object") return null;
  const kind = String(entry.kind || "").trim();
  const name = String(entry.name || "").trim();
  if (!kind || !name) return null;
  const norm = _gsNorm(name);
  const s = session || {};

  if (kind === "condition") {
    return { surface: "status", tabKey: "", name, kind, itemId: "" };
  }
  if (kind === "power") {
    const rec = typeof powerRecord === "function" ? powerRecord(name) : null;
    const isTech = rec
      ? String(rec.type || "").toLowerCase() === "tech"
      : String(entry.subtitle || "").toLowerCase().includes("tech power");
    return { surface: "binder", tabKey: isTech ? "techPowers" : "forcePowers", name, kind, itemId: "" };
  }
  if (kind === "equipment") {
    const list = Array.isArray(s.equipped) ? s.equipped : [];
    const eq = list.find(item => item && _gsNorm(item.name) === norm) || null;
    const itemId = eq && eq.id ? String(eq.id) : "";
    return {
      surface: eq && eq.equipped ? "actions" : "binder",
      tabKey: "inventory",
      name: eq?.name || name,
      kind,
      itemId
    };
  }
  if (kind === "weaponProperty" || kind === "armorProperty" || kind === "focusProperty") {
    const list = Array.isArray(s.equipped) ? s.equipped : [];
    let owner = null;
    for (const eq of list) {
      if (!eq?.name) continue;
      const rule = typeof itemRule === "function" ? itemRule(eq.name) : null;
      const props = Array.isArray(rule?.properties) ? rule.properties : [];
      if (props.some(rawProp => _gsNorm(typeof parsePropertySpec === "function" ? parsePropertySpec(rawProp).name : rawProp) === norm)) {
        owner = eq;
        break;
      }
    }
    return {
      surface: "binder",
      tabKey: "inventory",
      name: owner?.name || name,
      kind,
      itemId: owner?.id ? String(owner.id) : ""
    };
  }
  if (kind === "maneuver") return { surface: "actions", tabKey: "maneuvers", name, kind, itemId: "" };
  if (kind === "fightingStyle") return { surface: "binder", tabKey: "fightingStyles", name, kind, itemId: "" };
  if (kind === "fightingMastery" || kind === "weaponFocus" || kind === "weaponSupremacy") {
    return { surface: "binder", tabKey: "fightingMasteries", name, kind, itemId: "" };
  }
  if (kind === "lightsaberForm") return { surface: "binder", tabKey: "lightsaberForms", name, kind, itemId: "" };
  if (kind === "feat") return { surface: "actions", tabKey: "feats", name, kind, itemId: "" };
  if (kind === "class") return { surface: "binder", tabKey: "class", name, kind, itemId: "" };
  if (kind === "classFeature" || kind === "classOption" || kind === "classImprovement" || kind === "multiclassImprovement" || kind === "splashclassImprovement") {
    return { surface: "actions", tabKey: "class", name, kind, itemId: "" };
  }
  if (kind === "archetype") return { surface: "binder", tabKey: "archetype", name, kind, itemId: "" };
  if (kind === "archetypeFeature") return { surface: "actions", tabKey: "archetype", name, kind, itemId: "" };
  if (kind === "species" || kind === "background") return { surface: "binder", tabKey: "background", name, kind, itemId: "" };
  return { surface: "binder", tabKey: "class", name, kind, itemId: "" };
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
   Lazy-Created Global Search Modal Controller (Converged M7p.UIC.9)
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
  fieldSelections: [],
  bookFieldSelections: [],
  page: 0,
  activeIndex: 0
};
let _gsLastPageItems = [];
let _gsSetOwnedDisabledHint = null;
let _gsFacetController = null;
let _gsFacetValueMap = new Map();

function _gsHasActiveFilters() {
  if (_gsState.mode === "sourcebooks") {
    return Boolean(
      _gsState.query.trim() ||
      _gsState.bookCategory ||
      _gsState.bookSourcebook ||
      _gsState.bookChapter ||
      _gsState.hideOverlap ||
      (_gsState.bookFieldSelections && _gsState.bookFieldSelections.length > 0)
    );
  }
  return Boolean(
    _gsState.query.trim() ||
    _gsState.category ||
    _gsState.kind ||
    _gsState.sourcebook ||
    _gsState.scope === "owned" ||
    (_gsState.fieldSelections && _gsState.fieldSelections.length > 0)
  );
}

function _gsResetFilters() {
  _gsState.query = "";
  _gsState.page = 0;
  _gsState.activeIndex = 0;
  if (_gsState.mode === "sourcebooks") {
    _gsState.bookCategory = "";
    _gsState.bookSourcebook = "";
    _gsState.bookChapter = "";
    _gsState.hideOverlap = false;
    _gsState.bookFieldSelections = [];
  } else {
    _gsState.category = "";
    _gsState.kind = "";
    _gsState.sourcebook = "";
    _gsState.scope = "all";
    _gsState.fieldSelections = [];
  }
  _gsSyncFieldsFromSelections();
  const input = getElementById("globalSearchInput");
  if (input) input.value = "";
}

function _gsSyncFieldsFromSelections() {
  if (_gsState.mode === "sourcebooks") {
    const sel = Array.isArray(_gsState.bookFieldSelections) ? _gsState.bookFieldSelections : [];
    if (!sel.length) {
      _gsState.fields = { title: true, description: true, summary: true };
    } else {
      _gsState.fields = {
        title: sel.includes("title"),
        description: sel.includes("description"),
        summary: false
      };
    }
    return;
  }
  const sel = Array.isArray(_gsState.fieldSelections) ? _gsState.fieldSelections : [];
  if (!sel.length) {
    _gsState.fields = { title: true, description: true, summary: true };
  } else {
    _gsState.fields = {
      title: sel.includes("title"),
      description: sel.includes("description"),
      summary: sel.includes("summary")
    };
  }
}

function _gsGetSelectedFacetKeys() {
  const keys = [];
  if (_gsState.mode === "sourcebooks") {
    if (_gsState.bookCategory) keys.push(("bcat:" + _gsState.bookCategory).toLowerCase());
    if (_gsState.bookSourcebook) keys.push(("bsource:" + _gsState.bookSourcebook).toLowerCase());
    if (_gsState.bookChapter) keys.push(("bchapter:" + _gsState.bookChapter).toLowerCase());
    for (const f of (_gsState.bookFieldSelections || [])) keys.push("bfield:" + f);
    return keys;
  }
  if (_gsState.category) keys.push(("cat:" + _gsState.category).toLowerCase());
  if (_gsState.kind) keys.push(("kind:" + _gsState.kind).toLowerCase());
  if (_gsState.sourcebook) keys.push(("source:" + _gsState.sourcebook).toLowerCase());
  for (const f of (_gsState.fieldSelections || [])) keys.push("field:" + f);
  return keys;
}

function _gsApplyFacetSelection(nextSelected) {
  const prevKeys = new Set(_gsGetSelectedFacetKeys());
  const nextList = Array.isArray(nextSelected) ? nextSelected.map(k => String(k || "").toLowerCase()) : [];

  const pickSingle = (prefix) => {
    const matches = nextList.filter(k => k.startsWith(prefix));
    if (!matches.length) return "";
    // Prefer the newly added key when toggling between options in a single-select group
    const newlyAdded = matches.find(k => !prevKeys.has(k));
    const chosenKey = newlyAdded || matches[matches.length - 1];
    return _gsFacetValueMap.get(chosenKey) ?? chosenKey.slice(prefix.length);
  };

  if (_gsState.mode === "sourcebooks") {
    const prevBook = _gsState.bookSourcebook;
    _gsState.bookCategory = pickSingle("bcat:");
    _gsState.bookSourcebook = pickSingle("bsource:");
    _gsState.bookChapter = pickSingle("bchapter:");
    if (_gsState.bookSourcebook !== prevBook && _gsState.bookChapter) {
      const sbIndex = buildSourcebookSearchIndex();
      const valid = sbIndex.some(e => (!_gsState.bookSourcebook || e.source === _gsState.bookSourcebook) && e.chapterLabel === _gsState.bookChapter);
      if (!valid) _gsState.bookChapter = "";
    }
    _gsState.bookFieldSelections = nextList
      .filter(k => k.startsWith("bfield:"))
      .map(k => k.slice("bfield:".length));
  } else {
    _gsState.category = pickSingle("cat:");
    _gsState.kind = pickSingle("kind:");
    _gsState.sourcebook = pickSingle("source:");
    _gsState.fieldSelections = nextList
      .filter(k => k.startsWith("field:"))
      .map(k => k.slice("field:".length));
  }

  _gsSyncFieldsFromSelections();
  _gsState.page = 0;
  _gsState.activeIndex = 0;
  _renderGlobalSearchResults();
}

function _gsBuildRulesFacetData(index) {
  _gsFacetValueMap = new Map();
  const selectedKeys = _gsGetSelectedFacetKeys();
  const selectedSet = new Set(selectedKeys);

  const catCounts = new Map();
  const kindCounts = new Map();
  const srcCounts = new Map();
  for (const entry of index) {
    if (entry.category) catCounts.set(entry.category, (catCounts.get(entry.category) || 0) + 1);
    if (entry.kind) kindCounts.set(entry.kind, (kindCounts.get(entry.kind) || 0) + 1);
    if (entry.source) srcCounts.set(entry.source, (srcCounts.get(entry.source) || 0) + 1);
  }

  const groups = [];
  const selectedOptions = [];
  let totalAvailable = 0;

  const pushGroup = (id, label, rawOpts) => {
    const visible = [];
    for (const o of rawOpts) {
      const key = o.key.toLowerCase();
      _gsFacetValueMap.set(key, o.rawValue);
      const selected = selectedSet.has(key);
      if (o.count === 0 && !selected) continue;
      const rec = {
        key,
        label: o.label,
        chipLabel: o.chipLabel || o.label,
        groupId: id,
        groupLabel: label,
        count: o.count,
        selected
      };
      visible.push(rec);
      if (selected) selectedOptions.push(rec);
    }
    if (visible.length) {
      totalAvailable += visible.length;
      groups.push({ id, label, shortLabel: label, options: visible });
    }
  };

  pushGroup(
    "category",
    "Category",
    GLOBAL_SEARCH_RULE_CATEGORIES.filter(c => c.id).map(c => ({
      key: "cat:" + c.id,
      rawValue: c.id,
      label: c.label,
      count: catCounts.get(c.id) || 0
    }))
  );

  const kinds = (typeof SUPPORTED_RULE_ELEMENT_KINDS !== "undefined"
    ? [...new Set([...SUPPORTED_RULE_ELEMENT_KINDS, ...Object.keys(GLOBAL_SEARCH_KIND_LABELS)])]
    : Object.keys(GLOBAL_SEARCH_KIND_LABELS));
  pushGroup(
    "kind",
    "Kind",
    kinds.map(k => ({
      key: "kind:" + k,
      rawValue: k,
      label: GLOBAL_SEARCH_KIND_LABELS[k] || _gsHumanize(k),
      count: kindCounts.get(k) || 0
    }))
  );

  const sourcebooks = [...srcCounts.keys()].sort();
  pushGroup(
    "source",
    "Sourcebook",
    sourcebooks.map(sb => ({
      key: "source:" + sb,
      rawValue: sb,
      label: sb,
      count: srcCounts.get(sb) || 0
    }))
  );

  pushGroup(
    "field",
    "Search in",
    [
      { key: "field:title", rawValue: "title", label: "Title", chipLabel: "In: Title", count: index.length },
      { key: "field:description", rawValue: "description", label: "Description", chipLabel: "In: Description", count: index.length },
      { key: "field:summary", rawValue: "summary", label: "Summary / Effects", chipLabel: "In: Summary", count: index.length }
    ]
  );

  return { groups, totalAvailable, selectedOptions };
}

function _gsBuildSourcebookFacetData(index) {
  _gsFacetValueMap = new Map();
  const selectedKeys = _gsGetSelectedFacetKeys();
  const selectedSet = new Set(selectedKeys);

  const catLabels = (typeof SW5E_SOURCEBOOK_CATEGORIES !== "undefined" && SW5E_SOURCEBOOK_CATEGORIES)
    ? SW5E_SOURCEBOOK_CATEGORIES
    : {
        coreRules: "Core Rules",
        characterCreation: "Character & Advancement",
        combat: "Combat",
        casting: "Force & Tech Casting",
        equipment: "Equipment & Gear",
        downtime: "Downtime & Factions",
        reference: "Conditions & Variants"
      };

  const catCounts = new Map();
  const srcCounts = new Map();
  const chapCounts = new Map();
  const chapOrder = [];
  for (const entry of index) {
    if (entry.category) catCounts.set(entry.category, (catCounts.get(entry.category) || 0) + 1);
    if (entry.source) srcCounts.set(entry.source, (srcCounts.get(entry.source) || 0) + 1);
    if (!_gsState.bookSourcebook || entry.source === _gsState.bookSourcebook) {
      if (entry.chapterLabel) {
        if (!chapCounts.has(entry.chapterLabel)) chapOrder.push(entry.chapterLabel);
        chapCounts.set(entry.chapterLabel, (chapCounts.get(entry.chapterLabel) || 0) + 1);
      }
    }
  }

  const groups = [];
  const selectedOptions = [];
  let totalAvailable = 0;

  const pushGroup = (id, label, rawOpts) => {
    const visible = [];
    for (const o of rawOpts) {
      const key = o.key.toLowerCase();
      _gsFacetValueMap.set(key, o.rawValue);
      const selected = selectedSet.has(key);
      if (o.count === 0 && !selected) continue;
      const rec = {
        key,
        label: o.label,
        chipLabel: o.chipLabel || o.label,
        groupId: id,
        groupLabel: label,
        count: o.count,
        selected
      };
      visible.push(rec);
      if (selected) selectedOptions.push(rec);
    }
    if (visible.length) {
      totalAvailable += visible.length;
      groups.push({ id, label, shortLabel: label, options: visible });
    }
  };

  pushGroup(
    "bcat",
    "Category",
    Object.entries(catLabels).map(([id, label]) => ({
      key: "bcat:" + id,
      rawValue: id,
      label,
      count: catCounts.get(id) || 0
    }))
  );

  pushGroup(
    "bsource",
    "Sourcebook",
    [...srcCounts.keys()].map(sb => ({
      key: "bsource:" + sb,
      rawValue: sb,
      label: sb,
      count: srcCounts.get(sb) || 0
    }))
  );

  pushGroup(
    "bchapter",
    "Chapter",
    chapOrder.map(ch => ({
      key: "bchapter:" + ch,
      rawValue: ch,
      label: ch,
      count: chapCounts.get(ch) || 0
    }))
  );

  pushGroup(
    "bfield",
    "Search in",
    [
      { key: "bfield:title", rawValue: "title", label: "Heading", chipLabel: "In: Heading", count: index.length },
      { key: "bfield:description", rawValue: "description", label: "Text", chipLabel: "In: Text", count: index.length }
    ]
  );

  return { groups, totalAvailable, selectedOptions };
}

function _ensureGlobalSearchFacetController() {
  if (_gsFacetController) return _gsFacetController;
  if (typeof createLibraryFacetFilterController !== "function") return null;
  _gsFacetController = createLibraryFacetFilterController({
    triggerBtn: getElementById("globalSearchFilterBtn"),
    panelEl: getElementById("globalSearchFilterPanel"),
    chipsEl: getElementById("globalSearchActiveFacetChips"),
    dialogEl: getElementById("globalSearchModal"),
    label: "Filters",
    searchPlaceholder: "Filter categories, kinds, sourcebooks…",
    emptyMessage: "No matching filters.",
    onChange: nextSelected => _gsApplyFacetSelection(nextSelected)
  });
  return _gsFacetController;
}

function _syncGlobalSearchModeUI() {
  const isBooks = _gsState.mode === "sourcebooks";
  const rulesBtn = getElementById("globalSearchModeRules");
  const booksBtn = getElementById("globalSearchModeBooks");
  const input = getElementById("globalSearchInput");
  const ownedBtn = getElementById("globalSearchOwnedOnly");
  const hideOverlapBtn = getElementById("globalSearchHideOverlap");

  if (rulesBtn) {
    rulesBtn.setAttribute("aria-selected", String(!isBooks));
    rulesBtn.tabIndex = !isBooks ? 0 : -1;
  }
  if (booksBtn) {
    booksBtn.setAttribute("aria-selected", String(isBooks));
    booksBtn.tabIndex = isBooks ? 0 : -1;
  }
  if (input) {
    input.placeholder = isBooks
      ? "Search Player's Handbook, Wretched Hives & Expanded Content…"
      : "Search feats, powers, classes, gear, rules…";
    input.setAttribute("aria-label", isBooks ? "Search SW5e sourcebook text" : "Search all SW5e rule elements");
    if (input.value !== _gsState.query) input.value = _gsState.query;
  }
  if (ownedBtn) ownedBtn.hidden = isBooks;
  if (isBooks && _gsSetOwnedDisabledHint) _gsSetOwnedDisabledHint("");
  if (hideOverlapBtn) {
    hideOverlapBtn.hidden = !isBooks;
    hideOverlapBtn.setAttribute("aria-pressed", String(Boolean(_gsState.hideOverlap)));
  }
}

function _setGlobalSearchMode(mode) {
  const nextMode = mode === "sourcebooks" ? "sourcebooks" : "rules";
  if (_gsState.mode === nextMode) return;
  _gsState.mode = nextMode;
  _gsState.page = 0;
  _gsState.activeIndex = 0;
  _gsSyncFieldsFromSelections();
  if (_gsFacetController) _gsFacetController.reset();
  _syncGlobalSearchModeUI();
  const activeTab = getElementById(nextMode === "sourcebooks" ? "globalSearchModeBooks" : "globalSearchModeRules");
  if (activeTab && typeof triggerAurebeshDecodeFlash === "function") {
    triggerAurebeshDecodeFlash(activeTab);
  }

  if (nextMode === "sourcebooks") {
    if (typeof SW5E_SOURCEBOOK_SECTIONS !== "undefined" && Array.isArray(SW5E_SOURCEBOOK_SECTIONS)) {
      _gsSourcebooksError = "";
      _renderGlobalSearchResults();
    } else {
      _gsSourcebooksLoading = true;
      _gsSourcebooksError = "";
      _renderGlobalSearchResults();
      ensureSourcebooksLoaded()
        .then(() => {
          _gsSourcebooksLoading = false;
          _gsSourcebooksError = "";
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

  const dialog = document.createElement("dialog");
  dialog.id = "globalSearchModal";
  dialog.className = "sheetDialog modalCatalog";
  dialog.setAttribute("aria-labelledby", "globalSearchTitle");

  const header = appendText(dialog, "header", "");
  header.className = "top dialogHeader";
  const h2 = appendText(header, "h2", "Search SW5e Rules");
  h2.id = "globalSearchTitle";
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.id = "closeGlobalSearch";
  closeBtn.className = "dialogClose";
  closeBtn.setAttribute("aria-label", "Close global search");
  const svgNS = "http://www.w3.org/2000/svg";
  const closeIcon = document.createElementNS(svgNS, "svg");
  closeIcon.setAttribute("class", "dialogCloseIcon");
  closeIcon.setAttribute("viewBox", "0 0 16 16");
  closeIcon.setAttribute("width", "16");
  closeIcon.setAttribute("height", "16");
  closeIcon.setAttribute("aria-hidden", "true");
  closeIcon.setAttribute("focusable", "false");
  const closePath = document.createElementNS(svgNS, "path");
  closePath.setAttribute("d", "M4 4L12 12M12 4L4 12");
  closePath.setAttribute("fill", "none");
  closePath.setAttribute("stroke", "currentColor");
  closePath.setAttribute("stroke-width", "1.8");
  closePath.setAttribute("stroke-linecap", "round");
  closeIcon.append(closePath);
  closeBtn.append(closeIcon);
  header.append(closeBtn);

  const body = appendText(dialog, "div", "");
  body.id = "globalSearchBody";
  body.className = "dialogBody catalogBody";

  const toolbar = appendText(body, "div", "");
  toolbar.className = "catalogToolbar globalSearchToolbar";

  // Row 1: Borderless underline Mode tabs (.combatTabs) + search input + Owned / Hide duplicates toggle
  const row1 = appendText(toolbar, "div", "");
  row1.className = "globalSearchHeaderRow1";

  const modeTabs = appendText(row1, "div", "");
  modeTabs.id = "globalSearchModeTabs";
  modeTabs.className = "combatTabs globalSearchModeTabs";
  modeTabs.setAttribute("role", "tablist");
  modeTabs.setAttribute("aria-label", "Search mode");

  const modeRulesBtn = appendText(modeTabs, "button", "Rule Elements");
  modeRulesBtn.type = "button";
  modeRulesBtn.id = "globalSearchModeRules";
  modeRulesBtn.setAttribute("role", "tab");
  modeRulesBtn.setAttribute("aria-selected", "true");
  modeRulesBtn.tabIndex = 0;
  modeRulesBtn.addEventListener("click", () => _setGlobalSearchMode("rules"));

  const modeBooksBtn = appendText(modeTabs, "button", "Sourcebook Text");
  modeBooksBtn.type = "button";
  modeBooksBtn.id = "globalSearchModeBooks";
  modeBooksBtn.setAttribute("role", "tab");
  modeBooksBtn.setAttribute("aria-selected", "false");
  modeBooksBtn.tabIndex = -1;
  modeBooksBtn.addEventListener("click", () => _setGlobalSearchMode("sourcebooks"));

  if (typeof wireRovingKeyNav === "function") {
    wireRovingKeyNav(modeTabs, {
      orientation: "horizontal",
      wrap: true,
      itemSelector: "button[role='tab']",
      onSelect: target => {
        _setGlobalSearchMode(target.id === "globalSearchModeBooks" ? "sourcebooks" : "rules");
        target.focus({ preventScroll: true });
      }
    });
  }

  const queryControls = appendText(row1, "div", "");
  queryControls.className = "globalSearchQueryControls";

  const input = document.createElement("input");
  input.type = "search";
  input.id = "globalSearchInput";
  input.placeholder = "Search feats, powers, classes, gear, rules…";
  input.setAttribute("aria-label", "Search all SW5e rule elements");
  input.setAttribute("aria-controls", "globalSearchList");
  input.autocomplete = "off";
  queryControls.append(input);

  const ownedBtn = appendText(queryControls, "button", "Owned only");
  ownedBtn.type = "button";
  ownedBtn.id = "globalSearchOwnedOnly";
  ownedBtn.className = "pickerChip";
  ownedBtn.setAttribute("aria-pressed", "false");

  const hideOverlapBtn = appendText(queryControls, "button", "Hide catalog duplicates");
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

  // Row 2: Filters popover trigger + removable active facet chips (createLibraryFacetFilterController)
  const row2 = appendText(toolbar, "div", "");
  row2.className = "globalSearchHeaderRow2";
  if (typeof attachInlineDisabledHint === "function") {
    _gsSetOwnedDisabledHint = attachInlineDisabledHint(ownedBtn, "globalSearchOwnedHint", {
      container: toolbar,
      before: row2
    });
  }

  const filterBtn = appendText(row2, "button", "Filters");
  filterBtn.type = "button";
  filterBtn.id = "globalSearchFilterBtn";
  filterBtn.className = "libFacetTrigger";
  filterBtn.setAttribute("aria-expanded", "false");
  filterBtn.setAttribute("aria-controls", "globalSearchFilterPanel");

  const chipsEl = appendText(row2, "div", "");
  chipsEl.id = "globalSearchActiveFacetChips";
  chipsEl.className = "libActiveFacetChips";
  chipsEl.hidden = true;

  const filterPanel = appendText(toolbar, "div", "");
  filterPanel.id = "globalSearchFilterPanel";
  filterPanel.className = "libFacetPanel";
  filterPanel.setAttribute("role", "region");
  filterPanel.setAttribute("aria-label", "Search filters");
  filterPanel.hidden = true;

  // Results list
  const list = appendText(body, "div", "");
  list.id = "globalSearchList";
  list.className = "library globalSearchList";
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", "Search results");

  // Footer with status + shared library-shell pagination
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
  const pageInd = appendText(nav, "span", "");
  pageInd.id = "globalSearchPageIndicator";
  pageInd.className = "libPageIndicator muted";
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

  ownedBtn.addEventListener("click", () => {
    if (ownedBtn.disabled) return;
    _gsState.scope = _gsState.scope === "owned" ? "all" : "owned";
    ownedBtn.setAttribute("aria-pressed", String(_gsState.scope === "owned"));
    _gsState.page = 0;
    _gsState.activeIndex = 0;
    _renderGlobalSearchResults();
  });

  dialog.addEventListener("keydown", event => {
    const inFacetPanel = Boolean(event.target && typeof event.target.closest === "function" && event.target.closest("#globalSearchFilterPanel"));
    if (inFacetPanel) return;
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
      const isRowTrigger = Boolean(
        event.target?.classList?.contains("gsResultItem") ||
        event.target?.classList?.contains("gsResultTrigger")
      );
      if (targetTag === "BUTTON" && !isRowTrigger) return;
      if (targetTag === "SELECT") return;
      if (!_gsLastPageItems.length) return;
      event.preventDefault();
      const idx = Math.max(0, Math.min(_gsState.activeIndex, _gsLastPageItems.length - 1));
      const activeItem = _gsLastPageItems[idx];
      if (event.shiftKey && activeItem?.isOwned && _canJumpToSheetFromGlobalSearch()) {
        const profile = typeof app !== "undefined" ? app?.character?.profile : null;
        const session = typeof app !== "undefined" ? app?.character?.session : null;
        _jumpToGlobalSearchEntry(activeItem.entry, profile, session);
        return;
      }
      _openGlobalSearchEntry(activeItem.entry);
    }
  });

  dialog.addEventListener("close", () => {
    if (_gsFacetController) _gsFacetController.reset();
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
  _ensureGlobalSearchFacetController();
  return dialog;
}

function _syncGlobalSearchActiveRow() {
  const list = getElementById("globalSearchList");
  const input = getElementById("globalSearchInput");
  if (!list) return;
  const rows = [...list.querySelectorAll(".gsResultItem")];
  rows.forEach((row, idx) => {
    const active = idx === _gsState.activeIndex;
    row.classList.toggle("is-active", active);
    row.setAttribute("aria-selected", String(active));
    if (active) {
      if (input) input.setAttribute("aria-activedescendant", row.id);
      if (typeof row.scrollIntoView === "function") row.scrollIntoView({ block: "nearest" });
    }
  });
  if (!rows.length && input) input.removeAttribute("aria-activedescendant");
}

function _canJumpToSheetFromGlobalSearch() {
  if (typeof app === "undefined" || !app?.character) return false;
  if (app.character.profile?.isStatblock) return false;
  if (typeof document !== "undefined") {
    if (document.body?.dataset?.appMode === "gm") return false;
    const emptyEl = getElementById("emptySheet");
    if (emptyEl && !emptyEl.hidden) return false;
    const compDlg = getElementById("companionModal");
    if (compDlg && compDlg.open) return false;
  }
  return true;
}

function _jumpToGlobalSearchEntry(entry, profile = null, session = null) {
  if (!entry || !_canJumpToSheetFromGlobalSearch()) return { jumped: false };
  const target = resolveGlobalSearchSheetTarget(entry, profile, session);
  if (!target) return { jumped: false };
  _gsSkipFocusRestore = true;
  if (_gsDialog && _gsDialog.open) _gsDialog.close();
  if (typeof jumpToSheetRuleElement === "function") {
    return jumpToSheetRuleElement(target);
  }
  if (target.tabKey && typeof openAndFocusBinderTab === "function") {
    return openAndFocusBinderTab(target.tabKey, { highlightName: target.name, highlightItemId: target.itemId, focusTarget: true });
  }
  return { jumped: false };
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

function _renderSourcebookSearchResults(list, status, pages, prevBtn, nextBtn, pageInd) {
  if (_gsSourcebooksLoading) {
    _gsLastPageItems = [];
    list.replaceChildren();
    renderLibraryEmptyState(list, {
      domainPlural: "sourcebook sections",
      wrapClass: "libEmptyState globalSearchEmpty",
      message: "Loading sourcebook text…"
    });
    status.textContent = "Loading…";
    if (pages) pages.hidden = true;
    return;
  }
  if (_gsSourcebooksError) {
    _gsLastPageItems = [];
    list.replaceChildren();
    renderLibraryEmptyState(list, {
      domainPlural: "sourcebook sections",
      wrapClass: "libEmptyState globalSearchEmpty",
      message: _gsSourcebooksError,
      messageClass: "danger"
    });
    status.textContent = "0 matches";
    if (pages) pages.hidden = true;
    return;
  }

  const index = buildSourcebookSearchIndex();
  const facetCtrl = _ensureGlobalSearchFacetController();
  if (facetCtrl) {
    facetCtrl.render({
      selectedKeys: _gsGetSelectedFacetKeys(),
      facetData: _gsBuildSourcebookFacetData(index)
    });
  }

  const allMatches = querySourcebookSearch(index, {
    query: _gsState.query,
    sourcebook: _gsState.bookSourcebook,
    chapter: _gsState.bookChapter,
    category: _gsState.bookCategory,
    excludeCatalogOverlap: _gsState.hideOverlap,
    fields: { title: _gsState.fields.title, description: _gsState.fields.description }
  });

  const total = allMatches.length;
  const totalPages = Math.max(1, Math.ceil(total / GLOBAL_SEARCH_PAGE_SIZE));
  if (_gsState.page >= totalPages) _gsState.page = totalPages - 1;
  if (_gsState.page < 0) _gsState.page = 0;

  const start = _gsState.page * GLOBAL_SEARCH_PAGE_SIZE;
  const pageItems = allMatches.slice(start, start + GLOBAL_SEARCH_PAGE_SIZE);
  _gsLastPageItems = pageItems;
  if (_gsState.activeIndex >= pageItems.length) _gsState.activeIndex = 0;

  renderLibraryPagination({
    totalFiltered: total,
    totalCatalog: index.length,
    page: _gsState.page,
    totalPages,
    domainPlural: "sourcebook sections",
    statusEl: status,
    pageLabelEl: pageInd,
    navEl: pages,
    prevBtn,
    nextBtn,
    describedById: "globalSearchStatus"
  });

  list.replaceChildren();
  if (!pageItems.length) {
    renderLibraryEmptyState(list, {
      domainPlural: "sourcebook sections",
      wrapClass: "libEmptyState globalSearchEmpty",
      message: "No matching sourcebook sections found.",
      canClearFilters: _gsHasActiveFilters(),
      clearBtnId: "globalSearchClearFiltersBtn",
      onClearFilters: () => {
        _gsResetFilters();
        _renderGlobalSearchResults();
      }
    });
    _syncGlobalSearchActiveRow();
    return;
  }

  pageItems.forEach((item, idx) => {
    const { entry, snippet } = item;
    const metaText = [entry.chapterLabel, entry.categoryLabel].filter(Boolean).join(" · ");
    const pills = [{ label: entry.source, className: "libMetaPill globalSearchKindBadge" }];
    if (entry.audited) {
      pills.push({ label: "Structured", className: "libMetaPill globalSearchStructuredBadge" });
    } else if (entry.hasCatalogOverlap) {
      pills.push({ label: "Catalog ref", className: "libMetaPill globalSearchOverlapBadge" });
    }
    const { row, trigger } = createLibraryRow(list, {
      rowClass: "item libRow gsResultItem" + (idx === _gsState.activeIndex ? " is-active" : ""),
      role: "option",
      dataset: {
        sourcebookId: entry.id,
        sourcebook: entry.source,
        sectionTitle: entry.title
      },
      triggerClass: "rowTrigger libRowTrigger gsResultTrigger",
      titleTag: "b",
      title: entry.title,
      pills,
      summary: metaText,
      onInspect: () => {
        _gsState.activeIndex = idx;
        _openGlobalSearchEntry(entry);
      }
    });
    row.id = "gsResult_" + idx;
    row.setAttribute("aria-selected", String(idx === _gsState.activeIndex));
    if (snippet) {
      const sum = appendText(trigger, "small", snippet);
      sum.className = "globalSearchSummary";
    }
    row.addEventListener("mouseenter", () => {
      _gsState.activeIndex = idx;
      _syncGlobalSearchActiveRow();
    });
    row.addEventListener("click", event => {
      if (event.target && typeof event.target.closest === "function" && (event.target.closest(".globalSearchJumpBtn") || event.target.closest(".gsResultTrigger"))) return;
      _gsState.activeIndex = idx;
      _openGlobalSearchEntry(entry);
    });
  });

  _syncGlobalSearchActiveRow();
}

function _renderGlobalSearchResults() {
  const list = getElementById("globalSearchList");
  const status = getElementById("globalSearchStatus");
  const pages = getElementById("globalSearchPages");
  const prevBtn = getElementById("globalSearchPrev");
  const nextBtn = getElementById("globalSearchNext");
  const pageInd = getElementById("globalSearchPageIndicator");
  const ownedBtn = getElementById("globalSearchOwnedOnly");
  if (!list || !status) return;

  _gsSyncFieldsFromSelections();
  _syncGlobalSearchModeUI();
  if (_gsState.mode === "sourcebooks") {
    _renderSourcebookSearchResults(list, status, pages, prevBtn, nextBtn, pageInd);
    return;
  }

  const hasChar = typeof app !== "undefined" && Boolean(app?.character);
  if (ownedBtn) {
    ownedBtn.disabled = !hasChar;
    if (!hasChar) {
      if (_gsSetOwnedDisabledHint) _gsSetOwnedDisabledHint("Load a character to filter by owned rule elements");
      if (_gsState.scope === "owned") {
        _gsState.scope = "all";
        ownedBtn.setAttribute("aria-pressed", "false");
      }
    } else {
      if (_gsSetOwnedDisabledHint) _gsSetOwnedDisabledHint("");
      ownedBtn.setAttribute("aria-pressed", String(_gsState.scope === "owned"));
    }
  }

  const profile = hasChar ? app.character.profile : null;
  const session = hasChar ? app.character.session : null;
  const index = buildGlobalSearchIndex();

  const facetCtrl = _ensureGlobalSearchFacetController();
  if (facetCtrl) {
    facetCtrl.render({
      selectedKeys: _gsGetSelectedFacetKeys(),
      facetData: _gsBuildRulesFacetData(index)
    });
  }

  const allMatches = queryGlobalSearch(index, _gsState, profile, session);
  const total = allMatches.length;
  const totalPages = Math.max(1, Math.ceil(total / GLOBAL_SEARCH_PAGE_SIZE));
  if (_gsState.page >= totalPages) _gsState.page = totalPages - 1;
  if (_gsState.page < 0) _gsState.page = 0;

  const start = _gsState.page * GLOBAL_SEARCH_PAGE_SIZE;
  const pageItems = allMatches.slice(start, start + GLOBAL_SEARCH_PAGE_SIZE);
  _gsLastPageItems = pageItems;
  if (_gsState.activeIndex >= pageItems.length) _gsState.activeIndex = 0;

  renderLibraryPagination({
    totalFiltered: total,
    totalCatalog: index.length,
    page: _gsState.page,
    totalPages,
    domainPlural: "rule elements",
    statusEl: status,
    pageLabelEl: pageInd,
    navEl: pages,
    prevBtn,
    nextBtn,
    describedById: "globalSearchStatus"
  });

  list.replaceChildren();
  if (!pageItems.length) {
    renderLibraryEmptyState(list, {
      domainPlural: "rule elements",
      wrapClass: "libEmptyState globalSearchEmpty",
      message: "No matching rule elements found.",
      canClearFilters: _gsHasActiveFilters(),
      clearBtnId: "globalSearchClearFiltersBtn",
      onClearFilters: () => {
        _gsResetFilters();
        _renderGlobalSearchResults();
      }
    });
    _syncGlobalSearchActiveRow();
    return;
  }

  const totalOwned = allMatches.reduce((n, m) => n + (m.isOwned ? 1 : 0), 0);
  const totalOther = total - totalOwned;
  const showGroups = hasChar && totalOwned > 0 && _gsState.scope !== "owned";
  const canJump = _canJumpToSheetFromGlobalSearch();
  let renderedOwnedHeader = false;
  let renderedOtherHeader = false;

  const appendGroupHeader = (groupId, label, count) => {
    const hdr = document.createElement("div");
    hdr.className = "globalSearchGroupHeader";
    hdr.setAttribute("role", "presentation");
    hdr.dataset.gsGroup = groupId;
    appendText(hdr, "span", label);
    const cnt = appendText(hdr, "span", String(count));
    cnt.className = "globalSearchGroupCount";
    list.append(hdr);
  };

  pageItems.forEach((item, idx) => {
    const { entry, isOwned } = item;
    if (showGroups) {
      if (isOwned && !renderedOwnedHeader) {
        renderedOwnedHeader = true;
        appendGroupHeader("owned", "On your sheet", totalOwned);
      } else if (!isOwned && !renderedOtherHeader) {
        renderedOtherHeader = true;
        appendGroupHeader("other", "All rules", totalOther);
      }
    }

    const rawSubtitleText = _gsInterpolate(entry.subtitle, profile, session);
    const rawSummaryText = _gsInterpolate(entry.summaryDisplay, profile, session);
    const subtitleText = typeof stripOrFormatInlineMarkdown === "function"
      ? stripOrFormatInlineMarkdown(rawSubtitleText, { singleLine: true })
      : rawSubtitleText;
    const summaryText = typeof stripOrFormatInlineMarkdown === "function"
      ? stripOrFormatInlineMarkdown(rawSummaryText, { singleLine: true })
      : rawSummaryText;
    const metaParts = [subtitleText, entry.source].filter(Boolean);

    const pills = [{ label: entry.kindLabel, className: "libMetaPill globalSearchKindBadge" }];
    if (isOwned) {
      pills.push({ label: "On sheet", className: "libMetaPill globalSearchOwnedBadge", tone: "owned" });
    }

    const { row, trigger, actions } = createLibraryRow(list, {
      rowClass: "item libRow gsResultItem" + (idx === _gsState.activeIndex ? " is-active" : "") + (isOwned ? " is-owned" : ""),
      role: "option",
      dataset: {
        ruleKind: entry.kind,
        ruleName: entry.name,
        owned: String(Boolean(isOwned))
      },
      triggerClass: "rowTrigger libRowTrigger gsResultTrigger",
      titleTag: "b",
      title: entry.name,
      pills,
      summary: metaParts.join(" · "),
      onInspect: () => {
        _gsState.activeIndex = idx;
        _openGlobalSearchEntry(entry);
      }
    });
    row.id = "gsResult_" + idx;
    row.setAttribute("aria-selected", String(idx === _gsState.activeIndex));

    if (summaryText && summaryText !== subtitleText) {
      const sum = appendText(trigger, "small", summaryText);
      sum.className = "globalSearchSummary";
    }

    if (isOwned && canJump) {
      const jumpTarget = resolveGlobalSearchSheetTarget(entry, profile, session);
      const jumpBtn = appendText(actions, "button", "Go to sheet");
      jumpBtn.type = "button";
      jumpBtn.className = "globalSearchJumpBtn";
      jumpBtn.setAttribute("aria-label", "Go to " + entry.name + " on sheet");
      if (jumpTarget) {
        jumpBtn.dataset.jumpSurface = jumpTarget.surface || "";
        jumpBtn.dataset.jumpTab = jumpTarget.tabKey || "";
      }
      jumpBtn.addEventListener("click", event => {
        event.stopPropagation();
        _gsState.activeIndex = idx;
        _jumpToGlobalSearchEntry(entry, profile, session);
      });
    }

    row.addEventListener("mouseenter", () => {
      _gsState.activeIndex = idx;
      _syncGlobalSearchActiveRow();
    });
    row.addEventListener("click", event => {
      if (event.target && typeof event.target.closest === "function" && (event.target.closest(".globalSearchJumpBtn") || event.target.closest(".gsResultTrigger"))) return;
      _gsState.activeIndex = idx;
      _openGlobalSearchEntry(entry);
    });
  });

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
