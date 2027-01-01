/* ============================================================================
   Phase 6.1–6.2: Lazy-Loaded Statblock Creator, Actions, Casting & Export (v181)
   Dedicated form-based Statblock Creator & Editor (separate from PC Creator)
   for both PC Companions and GM homebrew statblocks.
   Matches the Pass 5.1 unified statblock schema and preserves Pass 6.2 fields
   (actions, bonusActions, reactions, legendary, lair, casting, components)
   losslessly when editing existing statblocks.
   Loaded strictly on demand via loadLazyScript() and precached in sw.js shell.
   Zero runtime prose regex scraping; zero hardcoded monster/rule-element names;
   full sourcebook names only; pure, null-safe builder & validation helpers.
   ============================================================================ */

const SB_CREATOR_SIZES = Object.freeze([
  "Tiny", "Small", "Medium", "Large", "Huge", "Gargantuan"
]);

const SB_CREATOR_SIZE_DIE = Object.freeze({
  Tiny: 4, Small: 6, Medium: 8, Large: 10, Huge: 12, Gargantuan: 20
});

const SB_CREATOR_ENCOUNTER_FORMS = Object.freeze([
  "Humanoids",
  "Droids",
  "Beasts and Monstrosities",
  "Vehicles and Emplacements",
  "Units and Swarms",
  "Force Manifestations"
]);

const SB_CREATOR_CREATURE_TYPES = Object.freeze([
  "humanoid",
  "droid",
  "beast",
  "monstrosity",
  "construct",
  "aberration",
  "undead",
  "elemental",
  "plant",
  "force-entity",
  "swarm",
  "vehicle"
]);

const SB_CREATOR_ALIGNMENTS = Object.freeze([
  "unaligned",
  "any alignment",
  "lawful light",
  "neutral light",
  "chaotic light",
  "lawful balanced",
  "balanced",
  "chaotic balanced",
  "lawful dark",
  "neutral dark",
  "chaotic dark"
]);

const SB_CREATOR_SOURCES = Object.freeze([
  "Homebrew",
  "Scum and Villainy",
  "Fisto's Codex",
  "Player's Handbook",
  "Wretched Hives",
  "Expanded Content",
  "Starships of the Galaxy"
]);

const SB_CREATOR_SOURCE_ALIASES = Object.freeze({
  homebrew: "Homebrew",
  snv: "Scum and Villainy",
  "scum & villainy": "Scum and Villainy",
  "scum and villainy": "Scum and Villainy",
  fc: "Fisto's Codex",
  "fisto's codex": "Fisto's Codex",
  "fistos codex": "Fisto's Codex",
  phb: "Player's Handbook",
  "player's handbook": "Player's Handbook",
  wh: "Wretched Hives",
  "wretched hives": "Wretched Hives",
  ec: "Expanded Content",
  "expanded content": "Expanded Content",
  sotg: "Starships of the Galaxy",
  "starships of the galaxy": "Starships of the Galaxy"
});

const SB_CREATOR_CR_TABLE = Object.freeze([
  { cr: "0", crNumeric: 0, xp: 10, proficiencyBonus: 2, ac: 11, hp: 4, attackBonus: 2, damagePerRound: 1, saveDC: 11 },
  { cr: "1/8", crNumeric: 0.125, xp: 25, proficiencyBonus: 2, ac: 12, hp: 11, attackBonus: 3, damagePerRound: 3, saveDC: 12 },
  { cr: "1/4", crNumeric: 0.25, xp: 50, proficiencyBonus: 2, ac: 12, hp: 15, attackBonus: 4, damagePerRound: 5, saveDC: 12 },
  { cr: "1/2", crNumeric: 0.5, xp: 100, proficiencyBonus: 2, ac: 13, hp: 22, attackBonus: 4, damagePerRound: 7, saveDC: 13 },
  { cr: "1", crNumeric: 1, xp: 200, proficiencyBonus: 2, ac: 13, hp: 32, attackBonus: 4, damagePerRound: 10, saveDC: 13 },
  { cr: "2", crNumeric: 2, xp: 450, proficiencyBonus: 2, ac: 13, hp: 45, attackBonus: 5, damagePerRound: 15, saveDC: 13 },
  { cr: "3", crNumeric: 3, xp: 700, proficiencyBonus: 2, ac: 14, hp: 58, attackBonus: 5, damagePerRound: 20, saveDC: 13 },
  { cr: "4", crNumeric: 4, xp: 1100, proficiencyBonus: 2, ac: 15, hp: 70, attackBonus: 6, damagePerRound: 26, saveDC: 14 },
  { cr: "5", crNumeric: 5, xp: 1800, proficiencyBonus: 3, ac: 15, hp: 84, attackBonus: 7, damagePerRound: 32, saveDC: 14 },
  { cr: "6", crNumeric: 6, xp: 2300, proficiencyBonus: 3, ac: 16, hp: 98, attackBonus: 7, damagePerRound: 38, saveDC: 15 },
  { cr: "7", crNumeric: 7, xp: 2900, proficiencyBonus: 3, ac: 16, hp: 112, attackBonus: 7, damagePerRound: 44, saveDC: 15 },
  { cr: "8", crNumeric: 8, xp: 3900, proficiencyBonus: 3, ac: 16, hp: 125, attackBonus: 8, damagePerRound: 50, saveDC: 16 },
  { cr: "9", crNumeric: 9, xp: 5000, proficiencyBonus: 4, ac: 17, hp: 138, attackBonus: 8, damagePerRound: 56, saveDC: 16 },
  { cr: "10", crNumeric: 10, xp: 5900, proficiencyBonus: 4, ac: 17, hp: 150, attackBonus: 9, damagePerRound: 62, saveDC: 16 },
  { cr: "11", crNumeric: 11, xp: 7200, proficiencyBonus: 4, ac: 17, hp: 162, attackBonus: 9, damagePerRound: 68, saveDC: 17 },
  { cr: "12", crNumeric: 12, xp: 8400, proficiencyBonus: 4, ac: 18, hp: 174, attackBonus: 10, damagePerRound: 74, saveDC: 17 },
  { cr: "13", crNumeric: 13, xp: 10000, proficiencyBonus: 5, ac: 18, hp: 186, attackBonus: 10, damagePerRound: 80, saveDC: 17 },
  { cr: "14", crNumeric: 14, xp: 11500, proficiencyBonus: 5, ac: 18, hp: 198, attackBonus: 10, damagePerRound: 86, saveDC: 18 },
  { cr: "15", crNumeric: 15, xp: 13000, proficiencyBonus: 5, ac: 18, hp: 210, attackBonus: 10, damagePerRound: 92, saveDC: 18 },
  { cr: "16", crNumeric: 16, xp: 15000, proficiencyBonus: 5, ac: 19, hp: 224, attackBonus: 11, damagePerRound: 98, saveDC: 18 },
  { cr: "17", crNumeric: 17, xp: 18000, proficiencyBonus: 6, ac: 19, hp: 238, attackBonus: 11, damagePerRound: 106, saveDC: 19 },
  { cr: "18", crNumeric: 18, xp: 20000, proficiencyBonus: 6, ac: 19, hp: 252, attackBonus: 11, damagePerRound: 114, saveDC: 19 },
  { cr: "19", crNumeric: 19, xp: 22000, proficiencyBonus: 6, ac: 19, hp: 266, attackBonus: 12, damagePerRound: 122, saveDC: 19 },
  { cr: "20", crNumeric: 20, xp: 25000, proficiencyBonus: 6, ac: 19, hp: 280, attackBonus: 12, damagePerRound: 132, saveDC: 20 },
  { cr: "21", crNumeric: 21, xp: 33000, proficiencyBonus: 7, ac: 20, hp: 300, attackBonus: 13, damagePerRound: 144, saveDC: 20 },
  { cr: "22", crNumeric: 22, xp: 41000, proficiencyBonus: 7, ac: 20, hp: 325, attackBonus: 13, damagePerRound: 158, saveDC: 21 },
  { cr: "23", crNumeric: 23, xp: 50000, proficiencyBonus: 7, ac: 20, hp: 355, attackBonus: 14, damagePerRound: 172, saveDC: 21 },
  { cr: "24", crNumeric: 24, xp: 62000, proficiencyBonus: 7, ac: 20, hp: 385, attackBonus: 14, damagePerRound: 186, saveDC: 22 },
  { cr: "25", crNumeric: 25, xp: 75000, proficiencyBonus: 8, ac: 21, hp: 420, attackBonus: 15, damagePerRound: 202, saveDC: 22 },
  { cr: "26", crNumeric: 26, xp: 90000, proficiencyBonus: 8, ac: 21, hp: 460, attackBonus: 15, damagePerRound: 218, saveDC: 23 },
  { cr: "27", crNumeric: 27, xp: 105000, proficiencyBonus: 8, ac: 21, hp: 500, attackBonus: 16, damagePerRound: 234, saveDC: 23 },
  { cr: "28", crNumeric: 28, xp: 120000, proficiencyBonus: 8, ac: 21, hp: 545, attackBonus: 16, damagePerRound: 250, saveDC: 24 },
  { cr: "29", crNumeric: 29, xp: 135000, proficiencyBonus: 9, ac: 22, hp: 590, attackBonus: 17, damagePerRound: 265, saveDC: 24 },
  { cr: "30", crNumeric: 30, xp: 155000, proficiencyBonus: 9, ac: 22, hp: 640, attackBonus: 17, damagePerRound: 280, saveDC: 25 }
]);

const SB_CREATOR_ABILITIES = Object.freeze([
  { key: "Strength", short: "STR" },
  { key: "Dexterity", short: "DEX" },
  { key: "Constitution", short: "CON" },
  { key: "Intelligence", short: "INT" },
  { key: "Wisdom", short: "WIS" },
  { key: "Charisma", short: "CHA" }
]);

const SB_CREATOR_SKILLS = Object.freeze([
  { name: "Acrobatics", ability: "Dexterity" },
  { name: "Animal Handling", ability: "Wisdom" },
  { name: "Athletics", ability: "Strength" },
  { name: "Deception", ability: "Charisma" },
  { name: "Insight", ability: "Wisdom" },
  { name: "Intimidation", ability: "Charisma" },
  { name: "Investigation", ability: "Intelligence" },
  { name: "Lore", ability: "Intelligence" },
  { name: "Medicine", ability: "Wisdom" },
  { name: "Nature", ability: "Intelligence" },
  { name: "Perception", ability: "Wisdom" },
  { name: "Performance", ability: "Charisma" },
  { name: "Persuasion", ability: "Charisma" },
  { name: "Piloting", ability: "Intelligence" },
  { name: "Sleight of Hand", ability: "Dexterity" },
  { name: "Stealth", ability: "Dexterity" },
  { name: "Survival", ability: "Wisdom" },
  { name: "Technology", ability: "Intelligence" }
]);

const SB_CREATOR_DAMAGE_TYPES = Object.freeze([
  "acid", "cold", "energy", "fire", "force", "ion",
  "kinetic", "lightning", "necrotic", "poison", "psychic", "sonic"
]);

const SB_CREATOR_CONDITIONS = Object.freeze([
  "blinded", "charmed", "corroded", "deafened", "diseased",
  "exhaustion", "frightened", "grappled", "ignited", "incapacitated",
  "invisible", "paralyzed", "petrified", "poisoned", "prone",
  "restrained", "shocked", "slowed", "stunned", "unconscious", "weakened"
]);

const SB_CREATOR_COMMON_LANGUAGES = Object.freeze([
  "Galactic Basic", "Binary", "Bocce", "Bothese", "Durese",
  "Huttese", "Mando'a", "Rodese", "Shyriiwook", "Sith", "Twi'leki"
]);

const SB_CREATOR_TRAIT_CADENCES = Object.freeze([
  { value: "unlimited", label: "Passive / Unlimited" },
  { value: "perDay", label: "Uses / Day" },
  { value: "oncePerShortRest", label: "Uses per Short Rest" },
  { value: "oncePerLongRest", label: "Uses per Long Rest" },
  { value: "oncePerTurn", label: "Once per turn" },
  { value: "oncePerRound", label: "Once per round" },
  { value: "recharge", label: "Recharge (d6)" }
]);

const SB_CREATOR_REACTION_KINDS = Object.freeze([
  { value: "standard", label: "Standard Reaction" },
  { value: "special", label: "Special Reaction" }
]);

const SB_CREATOR_ALL_REACTION_KINDS = Object.freeze([
  "standard", "special", "legendary", "lair"
]);

const SB_CREATOR_DURATION_ANCHORS = Object.freeze([
  { value: "", label: "None / Unspecified" },
  { value: "instant", label: "Instantaneous" },
  { value: "onUse", label: "On use" },
  { value: "concentration", label: "Concentration" },
  { value: "permanent", label: "Permanent" },
  { value: "endOfOwnTurn", label: "End of own turn" },
  { value: "startOfOwnNextTurn", label: "Start of own next turn" },
  { value: "endOfOwnNextTurn", label: "End of own next turn" },
  { value: "endOfTargetTurn", label: "End of target's turn" },
  { value: "startOfTargetNextTurn", label: "Start of target's next turn" },
  { value: "endOfTargetNextTurn", label: "End of target's next turn" },
  { value: "startOfSourceNextTurn", label: "Start of source's next turn" },
  { value: "endOfSourceNextTurn", label: "End of source's next turn" },
  { value: "untilShortRest", label: "Until short rest" },
  { value: "untilShortOrLongRest", label: "Until short or long rest" },
  { value: "untilLongRest", label: "Until long rest" },
  { value: "timed", label: "Timed (rounds / min / hr / day)" }
]);

const SB_CREATOR_DURATION_UNITS = Object.freeze([
  { value: "round", label: "round(s)" },
  { value: "minute", label: "minute(s)" },
  { value: "hour", label: "hour(s)" },
  { value: "day", label: "day(s)" }
]);

const SB_CREATOR_TRIGGER_TIMINGS = Object.freeze([
  { value: "startOfTurn", label: "Start of turn" },
  { value: "endOfTurn", label: "End of turn" },
  { value: "enterArea", label: "Enter area" }
]);

const SB_CREATOR_TRIGGER_ACTORS = Object.freeze([
  { value: "target", label: "Target" },
  { value: "self", label: "Self" },
  { value: "source", label: "Source" }
]);

const SB_CREATOR_TRIGGER_KINDS = Object.freeze([
  { value: "repeatSave", label: "Repeat save" },
  { value: "damage", label: "Damage" },
  { value: "tempHP", label: "Temp HP" },
  { value: "heal", label: "Heal" },
  { value: "check", label: "Ability check" },
  { value: "condition", label: "Condition" },
  { value: "choice", label: "Choice" },
  { value: "prompt", label: "Prompt" }
]);

const SB_CREATOR_EFFECT_TYPES = Object.freeze([
  { value: "zeroHpStopper", label: "0 HP Stopper" },
  { value: "conditionRule", label: "Condition Rule" },
  { value: "saveMod", label: "Saving Throw Modifier" },
  { value: "conditionalCheckMod", label: "Skill Check Modifier" },
  { value: "acBonus", label: "AC Bonus" },
  { value: "damageReduction", label: "Damage Reduction" },
  { value: "defense", label: "Qualified Damage Defense" },
  { value: "passiveRetaliation", label: "Passive Retaliation (Thorns)" },
  { value: "attackDamageMod", label: "Attack / On-Miss Modifier" },
  { value: "critMod", label: "Critical Hit / Auto-Crit" },
  { value: "doubleRollTrigger", label: "Double-Roll Trigger" },
  { value: "rerollRule", label: "Reroll Rule" },
  { value: "actionGrant", label: "Action Economy Grant" },
  { value: "combatTrait", label: "Reaction / Combat Trait" },
  { value: "hideRule", label: "Hide / Stealth Rule" },
  { value: "resourcePool", label: "Tracked Resource Pool" },
  { value: "contextualNote", label: "Contextual Surface Note" }
]);

const SB_CREATOR_HIDE_RULE_KINDS = Object.freeze([
  { value: "obscurementEligibility", label: "Obscurement Eligibility" },
  { value: "observerPenalty", label: "Observer Perception Penalty" },
  { value: "stealthCheckMod", label: "Stealth Check Modifier" },
  { value: "stayHidden", label: "Stay Hidden Rule" },
  { value: "onHideTrigger", label: "On-Hide Trigger" }
]);

const SB_CREATOR_HIDE_STEALTH_MODES = Object.freeze([
  { value: "", label: "None" },
  { value: "advantage", label: "Advantage" },
  { value: "disadvantage", label: "Disadvantage" },
  { value: "noDisadvantage", label: "No Disadvantage" }
]);

const SB_CREATOR_EDITABLE_EFFECT_TYPE_SET = new Set(SB_CREATOR_EFFECT_TYPES.map(e => e.value));

const SB_CREATOR_EFFECT_TYPE_PREVIEWS = Object.freeze({
  zeroHpStopper: "Prevents dropping to 0 hit points (auto-drops to 1 HP or prompts for a save). Renders as a disappearing bonus pill in Defenses.",
  conditionRule: "Inflicts a SW5e condition, grants immunity/advantage/disadvantage/suppress against it, or attaches a save DC, target scope, and aura range.",
  saveMod: "Grants advantage, disadvantage, or a flat bonus to one or all saving throws (hoists broad modifiers into Situational Modifiers).",
  conditionalCheckMod: "Grants advantage, disadvantage, or a flat bonus to a specific SW5e skill check or all skills under a stated condition.",
  acBonus: "Adds a flat or conditional Armor Class bonus surfaced live in AC math and Defenses.",
  damageReduction: "Reduces incoming damage of specified damage types by a flat value or formula (e.g., Proficiency Bonus).",
  defense: "Grants qualified damage resistance, immunity, or vulnerability with sourceFilter (e.g., unenhancedWeapons) and bypass rules.",
  passiveRetaliation: "Zero-action/zero-reaction thorns triggered when hit or touched (unaffected by Shocked or reaction economy).",
  attackDamageMod: "Modifies attacks, damage bonuses, DPR overrides (maximize damage, auto-hit, damage multiplier, power carryover), bypass flags, on-miss damage, and HP/condition/creature-type predicates.",
  critMod: "Expands critical hit range, adds brutal/extra crit dice, or grants auto-crit conditions (e.g., against surprised targets).",
  doubleRollTrigger: "Triggers when advantage makes both rolls hit or disadvantage makes both rolls fail/miss (e.g., Weapon Supremacies, Teras Kasi Order).",
  rerollRule: "Declares a structured reroll rule (dieThreshold, saveReroll, missReroll, checkReroll, etc.) surfaced on rolls and DPR.",
  actionGrant: "Exposes an executable action, bonus action, reaction, or special interrupt (7-value targetScope, resolutionKind, unified cost, AoE/save/damage/riders/onMiss, triggerEvent, reflectMultiplier).",
  combatTrait: "Declares a combat or reaction trait (Damage Threshold, Pack Tactics, Charge/Pounce, Evasion, Siege Monster, Flyby, Reckless, Special Reaction Pool, or Extra Reaction).",
  hideRule: "Declares Hide-attempt obscurement eligibility, observer Perception penalties (e.g. motionless -10), Stealth check roll-mode modifiers, stay-hidden rules, or on-Hide triggers.",
  resourcePool: "Adds a tracked pip/charge pool in Resources that resets on short rest, long rest, turn, initiative, or trigger.",
  contextualNote: "Surfaces a concise effect-first pill or contextual rule reminder on a specific sheet surface (Defenses, Saves, Skills, Attacks, Combat, Rests, or Casting)."
});

const SB_CREATOR_TARGET_SCOPES = Object.freeze([
  { value: "self", label: "Self" },
  { value: "allies", label: "Allies" },
  { value: "selfOrAllies", label: "Self or Allies" },
  { value: "selfAndAllies", label: "Self & Allies" },
  { value: "hostile", label: "Hostile" },
  { value: "any", label: "Any" },
  { value: "none", label: "None" }
]);

const SB_CREATOR_DOUBLE_ROLL_MODES = Object.freeze([
  { value: "advDoubleHit", label: "Advantage: Both Hit" },
  { value: "disadvDoubleFail", label: "Disadvantage: Both Fail" },
  { value: "disadvDoubleMiss", label: "Disadvantage: Both Miss" }
]);

const SB_CREATOR_DAMAGE_ROLL_MODES = Object.freeze([
  { value: "", label: "None" },
  { value: "normal", label: "Normal" },
  { value: "pmax", label: "Advantage (pmax)" },
  { value: "pmin", label: "Disadvantage (pmin)" }
]);

const SB_CREATOR_AUTO_HIT_MODES = Object.freeze([
  { value: "", label: "Normal" },
  { value: "true", label: "Auto-Hit" },
  { value: "missToHit", label: "Miss → Hit" }
]);

const SB_CREATOR_TARGET_SCOPE_SET = new Set(SB_CREATOR_TARGET_SCOPES.map(s => s.value));

const SB_CREATOR_RESOLUTION_KINDS = Object.freeze([
  { value: "targeted", label: "Targeted" },
  { value: "selfToggle", label: "Self Toggle" },
  { value: "standardAction", label: "Standard Action" },
  { value: "delegated", label: "Delegated" },
  { value: "utility", label: "Utility" }
]);

const SB_CREATOR_RESOLUTION_KIND_SET = new Set(SB_CREATOR_RESOLUTION_KINDS.map(r => r.value));

const SB_CREATOR_STANDARD_ACTION_IDS = Object.freeze([
  { value: "dash", label: "Dash" },
  { value: "disengage", label: "Disengage" },
  { value: "dodge", label: "Dodge" },
  { value: "guard", label: "Guard" },
  { value: "help", label: "Help" },
  { value: "hide", label: "Hide" },
  { value: "grapple", label: "Grapple" },
  { value: "shove", label: "Shove" },
  { value: "escape-grapple", label: "Escape Grapple" },
  { value: "search", label: "Search" },
  { value: "useObject", label: "Use an Object" },
  { value: "stabilize", label: "Stabilize" }
]);

const SB_CREATOR_DELEGATE_TARGETS = Object.freeze([
  { value: "weaponAttack", label: "Weapon Attack" },
  { value: "castPower", label: "Cast Power" },
  { value: "move", label: "Move" },
  { value: "actionName", label: "Named Action" },
  { value: "multiattack", label: "Multiattack" }
]);

const SB_CREATOR_COST_POOLS = Object.freeze([
  { value: "", label: "None" },
  { value: "resource", label: "Resource Pool" },
  { value: "force", label: "Force Points" },
  { value: "tech", label: "Tech Points" },
  { value: "focus", label: "Focus Points" },
  { value: "superiority", label: "Superiority Die" },
  { value: "hitDice", label: "Hit Dice" },
  { value: "legendary", label: "Legendary Action" }
]);

const SB_CREATOR_AOE_SHAPES = Object.freeze([
  { value: "", label: "None" },
  { value: "cone", label: "Cone" },
  { value: "cube", label: "Cube" },
  { value: "cylinder", label: "Cylinder" },
  { value: "line", label: "Line" },
  { value: "sphere", label: "Sphere" },
  { value: "radius", label: "Radius" },
  { value: "square", label: "Square" }
]);

const SB_CREATOR_AOE_ORIGINS = Object.freeze([
  { value: "", label: "Default" },
  { value: "self", label: "Self" },
  { value: "point", label: "Point" },
  { value: "target", label: "Target" }
]);

const SB_CREATOR_SAVE_EFFECTS = Object.freeze([
  { value: "half", label: "Half on save" },
  { value: "none", label: "None on save" },
  { value: "custom", label: "Custom" }
]);

const SB_CREATOR_DAMAGE_KINDS = Object.freeze([
  { value: "damage", label: "Damage" },
  { value: "healing", label: "Healing" },
  { value: "tempHP", label: "Temp HP" }
]);

const SB_CREATOR_RIDER_TIMINGS = Object.freeze([
  { value: "onHit", label: "On Hit" },
  { value: "onCrit", label: "On Crit" },
  { value: "onFailedSave", label: "On Failed Save" },
  { value: "onSave", label: "On Save" },
  { value: "onMiss", label: "On Miss" },
  { value: "oncePerTurn", label: "Once / Turn" }
]);

const SB_CREATOR_REROLL_KINDS = Object.freeze([
  { value: "dieThreshold", label: "Die Threshold" },
  { value: "savageAttacker", label: "Best of Two (Savage)" },
  { value: "elvenAccuracy", label: "Triple Advantage" },
  { value: "missReroll", label: "Miss Reroll" },
  { value: "saveReroll", label: "Save Reroll" },
  { value: "poolReroll", label: "Pool Die Reroll" },
  { value: "checkReroll", label: "Check Reroll" }
]);

const SB_CREATOR_REROLL_SCOPES = Object.freeze([
  { value: "attack", label: "Attack" },
  { value: "damage", label: "Damage" },
  { value: "save", label: "Saving Throw" },
  { value: "skill", label: "Skill Check" },
  { value: "d20", label: "Any d20" },
  { value: "pool", label: "Resource Die" }
]);

const SB_CREATOR_AUTO_CRIT_CONDITIONS = Object.freeze([
  { value: "", label: "None" },
  { value: "surprised", label: "Surprised" },
  { value: "paralyzed", label: "Paralyzed" },
  { value: "unconscious", label: "Unconscious" },
  { value: "targetHasNotActed", label: "Target Has Not Acted" }
]);

const SB_CREATOR_RETALIATION_TRIGGERS = Object.freeze([
  { value: "meleeHit", label: "Melee Hit" },
  { value: "anyHit", label: "Any Hit" },
  { value: "touch", label: "Touch" },
  { value: "grappleEndOfTurn", label: "Grapple End of Turn" }
]);

const SB_CREATOR_DEFENSE_SOURCE_FILTERS = Object.freeze([
  { value: "any", label: "Any Source" },
  { value: "weapons", label: "Weapons" },
  { value: "unenhancedWeapons", label: "Unenhanced Weapons" },
  { value: "enhancedWeapons", label: "Enhanced Weapons" },
  { value: "forcePowers", label: "Force Powers" },
  { value: "techPowers", label: "Tech Powers" },
  { value: "meleeWeapons", label: "Melee Weapons" },
  { value: "traps", label: "Traps" }
]);

const SB_CREATOR_DEFENSE_BYPASSES = Object.freeze([
  { value: "enhanced", label: "Enhanced" },
  { value: "force", label: "Force" },
  { value: "tech", label: "Tech" },
  { value: "lightweapon", label: "Lightweapon" },
  { value: "vibroweapon", label: "Vibroweapon" }
]);

const SB_CREATOR_TRIGGER_EVENTS = Object.freeze([
  { value: "", label: "None (manual use)", preview: "Activated manually during the actor's turn without an automatic GM combat-step prompt." },
  { value: "onAttack", label: "On Attack (targeted)", preview: "Prompts in Step 1 when an attack is declared against the actor or a nearby ally." },
  { value: "onHit", label: "On Hit", preview: "Prompts when an attack hits (pre-damage AC boost/redirect or damage-phase mitigation/retaliation)." },
  { value: "onMiss", label: "On Miss", preview: "Prompts when an attack misses (e.g., riposte or counter-strike)." },
  { value: "onCrit", label: "On Critical Hit", preview: "Prompts when a critical hit is scored (e.g., crit downgrade or damage mitigation)." },
  { value: "onDamage", label: "On Dealing Damage", preview: "Prompts in Step 2 when dealing damage (attacker-side rider or follow-up)." },
  { value: "onTakeDamage", label: "On Taking Damage", preview: "Prompts in Step 2 when the actor takes damage (halve damage, deflect, or reflect)." },
  { value: "onSave", label: "On Saving Throw", preview: "Prompts in Step 1 when making a saving throw (bonus die or modifier)." },
  { value: "onFailedSave", label: "On Failed Save", preview: "Prompts in Step 1 when failing a saving throw (e.g., Legendary Resistance auto-succeed)." },
  { value: "onPowerCast", label: "On Power Cast", preview: "Prompts in Step 1 when a creature casts a Force or Tech power (counter-casting)." },
  { value: "onFall", label: "On Falling", preview: "Prompts in Step 2 when taking falling damage." },
  { value: "onKill", label: "On Kill / 0 HP", preview: "Prompts after reducing a target to 0 hit points." },
  { value: "onActionUse", label: "On Action / Movement", preview: "Off-turn trigger (such as Opportunity Attack or movement response); excluded from target-side attack prompts." },
  { value: "onRollInitiative", label: "On Roll Initiative", preview: "Prompts when initiative is rolled at encounter start." },
  { value: "onCombatStart", label: "On Combat Start", preview: "Prompts at the start of combat before Round 1 begins." },
  { value: "onFirstTurn", label: "On First Turn", preview: "Prompts on the actor's first turn of combat." }
]);

const SB_CREATOR_REACTION_PHASES = Object.freeze([
  { value: "", label: "None" },
  { value: "preDamage", label: "Pre-Damage (Step 1)" },
  { value: "damagePhase", label: "Damage Phase (Step 2)" }
]);

const SB_CREATOR_REACTION_MODIFIER_KINDS = Object.freeze([
  { value: "", label: "None / General", preview: "No specialized GM resolution modifier; displays as a contextual prompt." },
  { value: "acBoost", label: "AC Boost", preview: "Adds a flat number or die (e.g., 5 or 1d8) to AC in Step 1, potentially turning a hit into a miss." },
  { value: "damageMitigation", label: "Damage Mitigation", preview: "Reduces or halves incoming damage in Step 2 (e.g., Uncanny Dodge, Deflect Missiles)." },
  { value: "damageReflect", label: "Damage Reflect", preview: "Reduces incoming damage in Step 2 and can reflect damage back to the attacker." },
  { value: "saveOverride", label: "Auto-Succeed Save", preview: "Overrides a failed saving throw into an automatic success (e.g., Legendary Resistance)." },
  { value: "saveModifier", label: "Save Modifier", preview: "Adds a bonus, die, or reroll to a saving throw in Step 1." },
  { value: "counterCast", label: "Counter-Cast", preview: "Counters or disrupts an incoming Force or Tech power in Step 1." },
  { value: "imposeDisadvantage", label: "Impose Disadvantage", preview: "Imposes disadvantage on an incoming attack roll in Step 1." },
  { value: "grantAdvantage", label: "Grant Advantage", preview: "Grants advantage on an attack or saving throw in Step 1." },
  { value: "rollBonus", label: "Roll Bonus", preview: "Adds a bonus or die to an attack or save roll." },
  { value: "rollPenalty", label: "Roll Penalty", preview: "Subtracts a penalty or die from an incoming roll." },
  { value: "rollModifier", label: "Roll Modifier", preview: "General roll modification applied during resolution." },
  { value: "forcedReroll", label: "Forced Reroll", preview: "Forces the attacker or target to reroll a d20 in Step 1." },
  { value: "critDowngrade", label: "Crit Downgrade", preview: "Turns a critical hit into a normal hit." },
  { value: "redirect", label: "Redirect Attack", preview: "Redirects an attack or swaps positions with a nearby creature." },
  { value: "retaliate", label: "Retaliate", preview: "Makes a counter-attack or deals retaliation damage after an attack resolves." },
  { value: "zeroHpStopper", label: "0 HP Stopper", preview: "Prevents dropping to 0 hit points as a reaction." }
]);

const SB_CREATOR_TRIGGER_SCOPES = Object.freeze([
  { value: "", label: "Any" },
  { value: "melee", label: "Melee" },
  { value: "ranged", label: "Ranged" },
  { value: "weapon", label: "Weapon" },
  { value: "meleeWeapon", label: "Melee Weapon" },
  { value: "rangedWeapon", label: "Ranged Weapon" }
]);

const SB_CREATOR_MULTIATTACK_CATEGORIES = Object.freeze([
  { value: "melee", label: "Melee Attack" },
  { value: "ranged", label: "Ranged Attack" },
  { value: "forcePower", label: "Force Power" },
  { value: "techPower", label: "Tech Power" },
  { value: "anyPower", label: "Any Power" },
  { value: "anyAttack", label: "Any Attack" }
]);

const SB_CREATOR_MULTIATTACK_CONDITIONALS = Object.freeze([
  { value: "", label: "Always" },
  { value: "ifBothHit", label: "If both hit" }
]);

const SB_CREATOR_COMBAT_TRAIT_KINDS = Object.freeze([
  { value: "specialReactionPool", label: "Special Reaction Pool" },
  { value: "extraReactionPerRound", label: "Extra General Reaction / Round" },
  { value: "damageThreshold", label: "Damage Threshold" },
  { value: "packTactics", label: "Pack Tactics" },
  { value: "chargePounce", label: "Charge / Pounce" },
  { value: "evasion", label: "Evasion" },
  { value: "siegeMonster", label: "Siege Monster" },
  { value: "flyby", label: "Flyby" },
  { value: "reckless", label: "Reckless" },
  { value: "extraFirstRoundTurn", label: "Extra First-Round Turn" }
]);

const SB_CREATOR_COMBAT_TRAIT_KIND_SET = new Set(SB_CREATOR_COMBAT_TRAIT_KINDS.map(k => k.value));

const SB_CREATOR_SPECIAL_REACTION_SCOPES = Object.freeze([
  { value: "opportunityAttack", label: "Opportunity Attacks" },
  { value: "specificAction", label: "Specific Action(s)" },
  { value: "triggerEvent", label: "Trigger Event(s)" }
]);

const SB_CREATOR_SPECIAL_REACTION_CADENCES = Object.freeze([
  { value: "perRound", label: "Per Round" },
  { value: "everyOtherTurn", label: "Every Other Turn" }
]);

const SB_CREATOR_SPECIAL_REACTION_TRIGGERS = Object.freeze([
  { value: "onAttack", label: "On Attack" },
  { value: "onHit", label: "On Hit" },
  { value: "onMiss", label: "On Miss" },
  { value: "onTakeDamage", label: "On Take Damage" },
  { value: "onPowerCast", label: "On Power Cast" },
  { value: "onFailedSave", label: "On Failed Save" }
]);

const SB_CREATOR_CONTEXTUAL_SURFACES = Object.freeze([
  "skills", "saves", "attacks",
  "combat.action", "combat.bonus", "combat.reaction", "combat.special",
  "defenses", "rests", "casting"
]);

const SB_CREATOR_ACTION_ZONES = Object.freeze([
  { value: "action", label: "Action" },
  { value: "bonus", label: "Bonus action" },
  { value: "reaction", label: "Reaction" },
  { value: "special", label: "Free Action" }
]);

const SB_CREATOR_RESOURCE_RECHARGES = Object.freeze([
  { value: "long", label: "Long Rest / Day" },
  { value: "short", label: "Short or Long Rest" },
  { value: "turn", label: "Each Turn" },
  { value: "initiative", label: "Initiative" },
  { value: "trigger", label: "Trigger / Recharge" }
]);

const SB_CREATOR_ATTACK_KINDS = Object.freeze([
  { value: "meleeWeapon", label: "Melee Weapon Attack" },
  { value: "rangedWeapon", label: "Ranged Weapon Attack" },
  { value: "meleeOrRangedWeapon", label: "Melee or Ranged Weapon Attack" },
  { value: "meleeForce", label: "Melee Force Attack" },
  { value: "rangedForce", label: "Ranged Force Attack" },
  { value: "meleeTech", label: "Melee Tech Attack" },
  { value: "rangedTech", label: "Ranged Tech Attack" }
]);

const SB_CREATOR_POWER_TIERS = Object.freeze([
  "At will", "1st level", "2nd level", "3rd level", "4th level",
  "5th level", "6th level", "7th level", "8th level", "9th level"
]);

const SB_CREATOR_INNATE_TIERS = Object.freeze([
  { tier: "At will", level: 0 },
  { tier: "5/day", perDay: 5 },
  { tier: "3/day", perDay: 3 },
  { tier: "2/day", perDay: 2 },
  { tier: "1/day", perDay: 1 }
]);

const SB_CREATOR_FORCE_ALIGNMENTS = Object.freeze([
  { value: "all", label: "All alignments" },
  { value: "Universal", label: "Universal" },
  { value: "Light", label: "Light" },
  { value: "Dark", label: "Dark" }
]);

const SB_CREATOR_TABS = Object.freeze([
  { id: "identity", label: "Identity & CR" },
  { id: "combat", label: "Combat" },
  { id: "savesSkills", label: "Saves & Skills" },
  { id: "defenses", label: "Defenses" },
  { id: "actions", label: "Actions" },
  { id: "legendaryLair", label: "Legendary & Lair" },
  { id: "casting", label: "Casting" },
  { id: "traits", label: "Traits & Export" }
]);

/* ── Pure Math, Normalization & Schema Helpers ───────────────────────────── */

function sbCreatorNormalizeSource(rawSource) {
  const cleaned = String(rawSource || "").trim();
  if (!cleaned) return "Homebrew";
  return SB_CREATOR_SOURCE_ALIASES[cleaned.toLowerCase()] || cleaned;
}

function sbCreatorSlug(name) {
  return String(name || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "custom-statblock";
}

function sbCreatorAbilityMod(score) {
  const n = Number(score);
  return Math.floor(((Number.isFinite(n) ? n : 10) - 10) / 2);
}

function sbCreatorSigned(n) {
  const v = Number(n) || 0;
  return v >= 0 ? "+" + v : "\u2212" + Math.abs(v);
}

function sbCreatorFormatFormulaDisplay(formula) {
  return String(formula || "").trim().replace(/\s*-\s*/g, " \u2212 ");
}

function sbCreatorNormalizeFormulaData(formula) {
  return String(formula || "").trim().replace(/\u2212/g, "-").replace(/\s*([+-])\s*/g, " $1 ");
}

function _sbParseSenseNotes(rawNotes) {
  if (Array.isArray(rawNotes)) {
    return rawNotes.map(s => String(s || "").trim()).filter(Boolean);
  }
  return String(rawNotes || "").split(/;\s*/).map(s => s.trim()).filter(Boolean);
}

function sbCreatorCrMeta(crStr) {
  const key = String(crStr ?? "1").trim();
  const found = SB_CREATOR_CR_TABLE.find(r => r.cr === key);
  if (found) return { ...found };
  if (key.includes("/")) {
    const [num, den] = key.split("/").map(Number);
    const crNumeric = den ? Math.round((num / den) * 1000) / 1000 : 0;
    return { cr: key, crNumeric, xp: 10, proficiencyBonus: 2 };
  }
  const n = Number(key);
  const crNumeric = Number.isFinite(n) && n >= 0 ? n : 0;
  const pb = crNumeric >= 1 ? Math.max(2, Math.ceil(crNumeric / 4) + 1) : 2;
  return { cr: String(crNumeric), crNumeric, xp: 0, proficiencyBonus: pb };
}

function sbCreatorCrBenchmark(crStr) {
  const s = String(crStr ?? "0").trim();
  const exact = SB_CREATOR_CR_TABLE.find(r => r.cr === s);
  if (exact) return exact;
  const meta = sbCreatorCrMeta(s);
  let best = SB_CREATOR_CR_TABLE[0];
  let bestDist = Infinity;
  for (const row of SB_CREATOR_CR_TABLE) {
    const dist = Math.abs(row.crNumeric - meta.crNumeric);
    if (dist < bestDist) {
      bestDist = dist;
      best = row;
    }
  }
  return best;
}

function sbCreatorNextCrStep(crStr) {
  const cur = sbCreatorCrBenchmark(crStr);
  const idx = SB_CREATOR_CR_TABLE.findIndex(r => r.cr === cur.cr);
  if (idx >= 0 && idx < SB_CREATOR_CR_TABLE.length - 1) return SB_CREATOR_CR_TABLE[idx + 1].cr;
  if (idx > 0) return SB_CREATOR_CR_TABLE[idx - 1].cr;
  return "1";
}

function _sbClampInt(v, min, max) {
  return Math.max(min, Math.min(max, Math.round(Number(v) || 0)));
}

function _sbParseStructuredDiceTerms(formula) {
  const clean = String(formula || "").trim().replace(/−/g, "-").replace(/\s+/g, "");
  if (!clean) return { dice: [], flat: 0, valid: false };
  const parts = clean.match(/[+-]?[^+-]+/g);
  if (!parts || !parts.length) return { dice: [], flat: 0, valid: false };
  const dice = [];
  let flat = 0;
  for (const part of parts) {
    const dm = part.match(/^([+-]?)(\d+)d(\d+)$/i);
    if (dm) {
      const sign = dm[1] === "-" ? -1 : 1;
      const count = parseInt(dm[2], 10) || 0;
      const die = parseInt(dm[3], 10) || 0;
      if (count > 0 && die > 0) dice.push({ sign, count, die });
      continue;
    }
    const fm = part.match(/^([+-]?\d+)$/);
    if (fm) {
      flat += parseInt(fm[1], 10) || 0;
      continue;
    }
    return { dice: [], flat: 0, valid: false };
  }
  return { dice, flat, valid: dice.length > 0 || flat !== 0 };
}

function _sbFormatStructuredDiceTerms(dice, flat) {
  const segs = [];
  for (const d of dice) {
    const term = `${d.count}d${d.die}`;
    if (!segs.length) segs.push(d.sign < 0 ? `-${term}` : term);
    else segs.push(d.sign < 0 ? `- ${term}` : `+ ${term}`);
  }
  if (flat !== 0 || !segs.length) {
    if (!segs.length) segs.push(String(flat));
    else segs.push(flat > 0 ? `+ ${flat}` : `- ${Math.abs(flat)}`);
  }
  return segs.join(" ");
}

function _sbAverageStructuredDiceTerms(dice, flat) {
  let sum = 0;
  for (const d of dice) {
    sum += d.sign * d.count * ((d.die + 1) / 2);
  }
  return Math.max(1, Math.floor(sum) + flat);
}

function sbCreatorScaleDiceFormula(formula, ratio, fallbackAverage = 0) {
  const raw = sbCreatorNormalizeFormulaData(formula);
  const parsed = _sbParseStructuredDiceTerms(raw);
  const origAvg = parsed.valid
    ? _sbAverageStructuredDiceTerms(parsed.dice, parsed.flat)
    : Math.max(0, Math.round(Number(fallbackAverage) || sbCreatorComputeDiceAverage(raw)));
  if (origAvg <= 0 || !Number.isFinite(ratio) || ratio <= 0 || Math.abs(ratio - 1) < 1e-6) {
    return { formula: raw || (origAvg > 0 ? String(origAvg) : ""), average: origAvg };
  }
  const targetAvg = Math.max(1, Math.round(origAvg * ratio));
  if (!parsed.valid || !parsed.dice.length) {
    return { formula: String(targetAvg), average: targetAvg };
  }
  const scaledDice = parsed.dice.map(d => ({
    sign: d.sign,
    die: d.die,
    count: Math.max(1, Math.round(d.count * ratio))
  }));
  let scaledFlat = parsed.flat !== 0 ? Math.round(parsed.flat * ratio) : 0;
  let curAvg = _sbAverageStructuredDiceTerms(scaledDice, scaledFlat);

  const primary = scaledDice.find(d => d.sign > 0) || scaledDice[0];
  const stepAvg = (primary.die + 1) / 2;
  let guard = 0;
  while (Math.abs(targetAvg - curAvg) >= stepAvg && guard < 40) {
    if (targetAvg > curAvg) primary.count += 1;
    else if (primary.count > 1) primary.count -= 1;
    else break;
    curAvg = _sbAverageStructuredDiceTerms(scaledDice, scaledFlat);
    guard += 1;
  }

  const residual = targetAvg - curAvg;
  if (residual !== 0) {
    if (parsed.flat !== 0 || Math.abs(residual) >= 2) {
      scaledFlat += residual;
      curAvg = _sbAverageStructuredDiceTerms(scaledDice, scaledFlat);
    }
  }
  const nextFormula = _sbFormatStructuredDiceTerms(scaledDice, scaledFlat);
  return { formula: nextFormula, average: Math.max(1, curAvg) };
}

function _sbCollectScalableItemBuckets(draft) {
  const out = [];
  const pushBucket = (bucketKey, list) => {
    if (!Array.isArray(list)) return;
    list.forEach((item, index) => {
      if (item && typeof item === "object") out.push({ bucketKey, index, item });
    });
  };
  pushBucket("actions", draft?.actions);
  pushBucket("bonusActions", draft?.bonusActions);
  pushBucket("reactions", draft?.reactions);
  pushBucket("traits", draft?.traits);
  if (draft?.legendary?.enabled) pushBucket("legendary", draft.legendary.actions);
  if (draft?.lair?.enabled) pushBucket("lair", draft.lair.actions);
  return out;
}

function sbCreatorPreviewCrScale(draft, targetCr, opts = {}) {
  const d = draft && typeof draft === "object" ? draft : createStatblockCreatorDraft();
  const fromBench = sbCreatorCrBenchmark(opts.fromCr ?? d.cr ?? "1");
  const toBench = sbCreatorCrBenchmark(targetCr ?? d.cr ?? "1");
  const sameCr = fromBench.cr === toBench.cr;
  const direction = sameCr ? "same" : (toBench.crNumeric > fromBench.crNumeric ? "up" : "down");

  const deltaPB = toBench.proficiencyBonus - fromBench.proficiencyBonus;
  const deltaAC = toBench.ac - fromBench.ac;
  const hpRatio = sameCr ? 1 : (toBench.hp / Math.max(1, fromBench.hp));
  const deltaAtk = toBench.attackBonus - fromBench.attackBonus;
  const dmgRatio = sameCr ? 1 : (toBench.damagePerRound / Math.max(1, fromBench.damagePerRound));
  const deltaDC = toBench.saveDC - fromBench.saveDC;

  const beforePb = sbCreatorEffectivePb(d);
  const afterPb = sameCr
    ? beforePb
    : (d.manualPb ? _sbClampInt(beforePb + deltaPB, 1, 12) : toBench.proficiencyBonus);
  const beforeXp = sbCreatorEffectiveXp(d);
  const afterXp = sameCr ? beforeXp : (d.manualXp ? beforeXp : toBench.xp);

  const beforeAc = _sbClampInt(d.acValue || 10, 1, 30);
  const afterAc = sameCr ? beforeAc : _sbClampInt(beforeAc + deltaAC, 5, 30);

  const beforeHp = Math.max(1, Math.round(Number(d.hpAverage) || 1));
  const beforeHpFormula = String(d.hpFormula || "").trim();
  const beforeDiceCount = Math.max(0, Math.round(Number(d.hpDiceCount) || 0));
  const hpDieSize = Math.max(4, Math.round(Number(d.hpDieSize) || SB_CREATOR_SIZE_DIE[d.size] || 8));
  let afterHp = beforeHp;
  let afterHpFormula = beforeHpFormula;
  let afterDiceCount = beforeDiceCount;

  if (!sameCr) {
    const rawTargetHp = Math.max(1, Math.round(beforeHp * hpRatio));
    const conScore = Number(d.scores?.Constitution ?? 10);
    const conMod = sbCreatorAbilityMod(conScore);
    const avgPerDie = (hpDieSize + 1) / 2 + conMod;
    if ((beforeHpFormula || d.hpAutoSync) && beforeDiceCount > 0 && avgPerDie >= 1) {
      afterDiceCount = Math.max(1, Math.round(rawTargetHp / avgPerDie));
      const calc = sbCreatorComputeHitDice(d.size, afterDiceCount, conScore, hpDieSize);
      afterHp = calc.average;
      afterHpFormula = calc.formula;
    } else {
      afterHp = rawTargetHp;
    }
  }

  const attacks = [];
  const actionSaves = [];
  for (const { bucketKey, index, item } of _sbCollectScalableItemBuckets(d)) {
    const itemName = String(item.name || "Unnamed").trim() || "Unnamed";
    if (item.hasAttack && item.attack) {
      const beforeToHit = Number.isFinite(Number(item.attack.toHit)) ? Math.round(Number(item.attack.toHit)) : 0;
      const afterToHit = sameCr ? beforeToHit : _sbClampInt(beforeToHit + deltaAtk, -5, 25);
      const hits = (Array.isArray(item.attack.hits) ? item.attack.hits : []).map((h, hitIdx) => {
        const bForm = String(h?.formula || "").trim();
        const bAvg = Number.isFinite(Number(h?.average)) && Number(h.average) > 0
          ? Math.round(Number(h.average))
          : sbCreatorComputeDiceAverage(bForm);
        const scaled = sameCr
          ? { formula: bForm, average: bAvg }
          : sbCreatorScaleDiceFormula(bForm, dmgRatio, bAvg);
        return {
          hitIndex: hitIdx,
          damageType: String(h?.damageType || "").trim().toLowerCase(),
          beforeAverage: bAvg,
          afterAverage: scaled.average,
          beforeFormula: bForm,
          afterFormula: scaled.formula
        };
      });
      attacks.push({
        bucketKey,
        index,
        name: itemName,
        beforeToHit,
        afterToHit,
        hits
      });
    }

    if (Number.isFinite(Number(item.saveDC)) && Number(item.saveDC) > 0) {
      const bDc = Math.round(Number(item.saveDC));
      actionSaves.push({
        bucketKey,
        index,
        targetKind: "itemSaveDC",
        name: itemName,
        beforeDC: bDc,
        afterDC: sameCr ? bDc : _sbClampInt(bDc + deltaDC, 8, 30)
      });
    }
    (Array.isArray(item.effects) ? item.effects : []).forEach((eff, effIdx) => {
      if (eff && eff.save && Number.isFinite(Number(eff.save.dc)) && Number(eff.save.dc) > 0) {
        const bDc = Math.round(Number(eff.save.dc));
        actionSaves.push({
          bucketKey,
          index,
          effectIndex: effIdx,
          targetKind: "effectSave",
          name: itemName,
          ability: eff.save.ability || "",
          beforeDC: bDc,
          afterDC: sameCr ? bDc : _sbClampInt(bDc + deltaDC, 8, 30)
        });
      }
    });
    (Array.isArray(item.turnTriggers) ? item.turnTriggers : []).forEach((tr, trIdx) => {
      const rawDc = String(tr?.save?.dcFormula || "").trim();
      if (/^\d+$/.test(rawDc)) {
        const bDc = parseInt(rawDc, 10);
        actionSaves.push({
          bucketKey,
          index,
          triggerIndex: trIdx,
          targetKind: "triggerSave",
          name: itemName,
          ability: tr.save.ability || "",
          beforeDC: bDc,
          afterDC: sameCr ? bDc : _sbClampInt(bDc + deltaDC, 8, 30)
        });
      }
    });
  }

  const casting = (Array.isArray(d.casting) ? d.casting : []).map((blk, castIdx) => {
    const stats = sbCreatorComputeCastingStats(blk, d.scores, beforePb);
    const label = `${blk.innate ? "Innate " : ""}${blk.kind === "tech" ? "Techcasting" : "Forcecasting"}`;
    const beforeDC = stats.saveDC;
    const afterDC = sameCr ? beforeDC : _sbClampInt(beforeDC + deltaDC, 8, 30);
    const beforeAttack = stats.attackBonus;
    const afterAttack = sameCr ? beforeAttack : _sbClampInt(beforeAttack + deltaAtk, -5, 25);
    return {
      index: castIdx,
      label,
      kind: blk.kind === "tech" ? "tech" : "force",
      innate: Boolean(blk.innate),
      beforeDC,
      afterDC,
      beforeAttack,
      afterAttack
    };
  });

  const hasChanges = !sameCr && (
    fromBench.cr !== toBench.cr ||
    beforeAc !== afterAc ||
    beforeHp !== afterHp ||
    beforePb !== afterPb ||
    attacks.some(a => a.beforeToHit !== a.afterToHit || a.hits.some(h => h.beforeAverage !== h.afterAverage || h.beforeFormula !== h.afterFormula)) ||
    actionSaves.some(s => s.beforeDC !== s.afterDC) ||
    casting.some(c => c.beforeDC !== c.afterDC || c.beforeAttack !== c.afterAttack)
  );

  return {
    fromCr: fromBench.cr,
    toCr: toBench.cr,
    direction,
    hasChanges,
    benchmarks: { from: fromBench, to: toBench },
    deltas: { pb: deltaPB, ac: deltaAC, hpRatio, atk: deltaAtk, dmgRatio, dc: deltaDC },
    cr: { before: fromBench.cr, after: toBench.cr },
    xp: { before: beforeXp, after: afterXp },
    pb: { before: beforePb, after: afterPb },
    ac: { before: beforeAc, after: afterAc },
    hp: {
      before: beforeHp,
      after: afterHp,
      beforeFormula: beforeHpFormula,
      afterFormula: afterHpFormula,
      beforeDiceCount,
      afterDiceCount
    },
    attacks,
    actionSaves,
    casting
  };
}

function _sbCloneDraftForScaleRevert(draft) {
  const copy = {};
  for (const [k, v] of Object.entries(draft || {})) {
    if (k === "_crScaleRevert") continue;
    copy[k] = structuredClone(v);
  }
  return copy;
}

function sbCreatorApplyCrScale(draft, targetCr, opts = {}) {
  if (!draft || typeof draft !== "object") return { applied: false, preview: null };
  const preview = sbCreatorPreviewCrScale(draft, targetCr, opts);
  if (!preview.hasChanges) return { applied: false, preview };

  const snapshot = _sbCloneDraftForScaleRevert(draft);
  draft._crScaleRevert = {
    fromCr: preview.fromCr,
    toCr: preview.toCr,
    snapshot
  };

  draft.cr = preview.cr.after;
  draft._crBaselineCr = preview.cr.after;
  if (!draft.manualXp) draft.xp = preview.xp.after;
  draft.proficiencyBonus = preview.pb.after;
  draft.acValue = preview.ac.after;
  draft.hpAverage = preview.hp.after;
  draft.hpFormula = preview.hp.afterFormula;
  draft.hpDiceCount = preview.hp.afterDiceCount;

  const getBucket = (key) => {
    if (key === "legendary") return draft.legendary?.actions;
    if (key === "lair") return draft.lair?.actions;
    return draft[key];
  };

  for (const atk of preview.attacks) {
    const bucket = getBucket(atk.bucketKey);
    const item = Array.isArray(bucket) ? bucket[atk.index] : null;
    if (!item || !item.hasAttack || !item.attack) continue;
    item.attack.toHit = atk.afterToHit;
    for (const h of atk.hits) {
      if (item.attack.hits && item.attack.hits[h.hitIndex]) {
        item.attack.hits[h.hitIndex].average = h.afterAverage;
        item.attack.hits[h.hitIndex].formula = h.afterFormula;
      }
    }
    item.text = sbCreatorComposeAttackText(item);
    item._edited = true;
    if (atk.bucketKey === "legendary" && draft.legendary) draft.legendary._edited = true;
    if (atk.bucketKey === "lair" && draft.lair) draft.lair._edited = true;
  }

  for (const sv of preview.actionSaves) {
    const bucket = getBucket(sv.bucketKey);
    const item = Array.isArray(bucket) ? bucket[sv.index] : null;
    if (!item) continue;
    if (sv.targetKind === "itemSaveDC") {
      item.saveDC = String(sv.afterDC);
      if (item.hasAttack) item.text = sbCreatorComposeAttackText(item);
    } else if (sv.targetKind === "effectSave" && item.effects?.[sv.effectIndex]?.save) {
      item.effects[sv.effectIndex].save.dc = sv.afterDC;
    } else if (sv.targetKind === "triggerSave" && item.turnTriggers?.[sv.triggerIndex]?.save) {
      item.turnTriggers[sv.triggerIndex].save.dcFormula = String(sv.afterDC);
    }
    item._edited = true;
    if (sv.bucketKey === "legendary" && draft.legendary) draft.legendary._edited = true;
    if (sv.bucketKey === "lair" && draft.lair) draft.lair._edited = true;
  }

  for (const c of preview.casting) {
    const blk = Array.isArray(draft.casting) ? draft.casting[c.index] : null;
    if (!blk) continue;
    const mod = sbCreatorAbilityMod(draft.scores?.[blk.ability] ?? 10);
    const autoDC = 8 + preview.pb.after + mod;
    const autoAtk = preview.pb.after + mod;
    blk.saveDC = c.afterDC;
    blk.manualDC = c.afterDC !== autoDC;
    blk.attackBonus = c.afterAttack;
    blk.manualAttack = c.afterAttack !== autoAtk;
    if (!blk._noteEdited) {
      blk.note = sbCreatorFormatCastingNote(blk, draft.name, draft.scores, preview.pb.after);
    }
    blk._edited = true;
  }

  return { applied: true, preview };
}

function sbCreatorRevertCrScale(draft) {
  if (!draft || typeof draft !== "object" || !draft._crScaleRevert || !draft._crScaleRevert.snapshot) {
    return false;
  }
  const snap = structuredClone(draft._crScaleRevert.snapshot);
  const currentTab = draft.tab;
  for (const k of Object.keys(draft)) {
    delete draft[k];
  }
  Object.assign(draft, snap);
  draft.tab = currentTab || snap.tab || "identity";
  draft._crScaleRevert = null;
  return true;
}

function sbCreatorComputeHitDice(size, diceCount, conScore, overrideDieSize = null) {
  const count = Math.max(1, Math.min(99, Math.round(Number(diceCount) || 1)));
  const die = Number.isInteger(Number(overrideDieSize)) && Number(overrideDieSize) >= 4
    ? Number(overrideDieSize)
    : (SB_CREATOR_SIZE_DIE[size] || 8);
  const conMod = sbCreatorAbilityMod(conScore);
  const flat = count * conMod;
  const rawAvg = Math.floor(count * ((die + 1) / 2)) + flat;
  const avg = Math.max(1, rawAvg);
  const formula = flat === 0
    ? `${count}d${die}`
    : (flat > 0 ? `${count}d${die} + ${flat}` : `${count}d${die} - ${Math.abs(flat)}`);
  const terms = [{ value: `${count}d${die}`, raw: true }];
  if (flat !== 0) {
    terms.push({ label: "Constitution", value: flat, signed: true });
  }
  if (avg !== rawAvg) {
    terms.push({ label: "Minimum HP floor", value: avg - rawAvg, signed: true });
  }
  const formulaSpec = typeof buildFormulaSpec === "function"
    ? buildFormulaSpec({
        label: "Hit Points",
        rule: `${count}d${die} + ${count} × Constitution modifier`,
        terms,
        total: `${avg} HP`
      })
    : {
        label: "Hit Points",
        rule: `${count}d${die} + ${count} × Constitution modifier`,
        terms,
        total: `${avg} HP`
      };
  return { count, die, flat, average: avg, formula, formulaSpec };
}

function sbCreatorParseHitDiceFormula(formula, fallbackSize = "Medium") {
  const txt = String(formula || "").trim();
  const m = txt.match(/^(\d+)\s*d\s*(\d+)/i);
  if (m) {
    return {
      count: Math.max(1, Math.min(99, parseInt(m[1], 10) || 1)),
      die: Math.max(4, parseInt(m[2], 10) || (SB_CREATOR_SIZE_DIE[fallbackSize] || 8))
    };
  }
  return { count: 4, die: SB_CREATOR_SIZE_DIE[fallbackSize] || 8 };
}

function sbCreatorEffectivePb(draft) {
  const meta = sbCreatorCrMeta(draft?.cr);
  if (draft?.manualPb && Number.isInteger(Number(draft.proficiencyBonus)) && Number(draft.proficiencyBonus) >= 1) {
    return Number(draft.proficiencyBonus);
  }
  return meta.proficiencyBonus;
}

function sbCreatorEffectiveXp(draft) {
  const meta = sbCreatorCrMeta(draft?.cr);
  if (draft?.manualXp && Number.isFinite(Number(draft.xp)) && Number(draft.xp) >= 0) {
    return Math.round(Number(draft.xp));
  }
  return meta.xp;
}

function sbCreatorComputeSaveBonus(ability, entry, scores, pb) {
  if (!entry || entry.mode === "none") return null;
  const mod = sbCreatorAbilityMod(scores?.[ability] ?? 10);
  if (entry.mode === "proficient") return mod + pb;
  if (entry.mode === "custom") {
    const v = Number(entry.custom);
    return Number.isFinite(v) ? Math.round(v) : mod + pb;
  }
  return null;
}

function sbCreatorComputeSkillBonus(skillName, entry, scores, pb) {
  if (!entry || entry.mode === "none") return null;
  const sk = SB_CREATOR_SKILLS.find(s => s.name === skillName);
  const mod = sbCreatorAbilityMod(scores?.[sk?.ability || "Wisdom"] ?? 10);
  if (entry.mode === "proficient") return mod + pb;
  if (entry.mode === "expertise") return mod + pb * 2;
  if (entry.mode === "custom") {
    const v = Number(entry.custom);
    return Number.isFinite(v) ? Math.round(v) : mod + pb;
  }
  return null;
}

function sbCreatorComputePassivePerception(draft) {
  const pb = sbCreatorEffectivePb(draft);
  const percEntry = draft?.skills?.Perception;
  const percBonus = sbCreatorComputeSkillBonus("Perception", percEntry, draft?.scores, pb);
  const effectiveMod = percBonus !== null
    ? percBonus
    : sbCreatorAbilityMod(draft?.scores?.Wisdom ?? 10);
  const autoVal = 10 + effectiveMod;
  const rawOverride = draft?.senses?.passivePerceptionOverride;
  if (rawOverride !== "" && rawOverride !== null && rawOverride !== undefined && Number.isFinite(Number(rawOverride))) {
    return { value: Math.round(Number(rawOverride)), auto: autoVal, isManual: true };
  }
  return { value: autoVal, auto: autoVal, isManual: false };
}

function sbCreatorFormatSpeedRaw(speed) {
  const parts = [];
  const walk = Number(speed?.walk);
  if (Number.isFinite(walk) && walk >= 0) {
    if (walk > 0 || (!speed?.climb && !speed?.swim && !speed?.fly && !speed?.burrow && !speed?.crawl)) {
      parts.push(`${Math.round(walk)} ft.`);
    } else if (walk === 0) {
      parts.push("0 ft.");
    }
  } else {
    parts.push("30 ft.");
  }
  for (const mode of ["climb", "swim", "fly", "burrow", "crawl"]) {
    const v = Number(speed?.[mode]);
    if (Number.isFinite(v) && v > 0) {
      const hoverSuffix = mode === "fly" && speed?.hover ? " (hover)" : "";
      parts.push(`${mode} ${Math.round(v)} ft.${hoverSuffix}`);
    }
  }
  return parts.join(", ");
}

function sbCreatorFormatSensesRaw(senses, passivePerception) {
  const parts = [];
  for (const [key, label] of [
    ["blindsight", "blindsight"],
    ["darkvision", "darkvision"],
    ["tremorsense", "tremorsense"],
    ["truesight", "truesight"],
    ["telepathy", "telepathy"]
  ]) {
    const v = Number(senses?.[key]);
    if (Number.isFinite(v) && v > 0) {
      parts.push(`${label} ${Math.round(v)} ft.`);
    }
  }
  const notesList = _sbParseSenseNotes(senses?.notes);
  if (notesList.length) {
    const first = notesList[0];
    if (parts.length && /^blind beyond\b/i.test(first)) {
      const targetIdx = parts.findIndex(p => /^blindsight\b/i.test(p));
      const idx = targetIdx >= 0 ? targetIdx : 0;
      parts[idx] += ` (${first})`;
      for (let i = 1; i < notesList.length; i++) parts.push(notesList[i]);
    } else {
      for (const n of notesList) parts.push(n);
    }
  }
  parts.push(`passive Perception ${passivePerception}`);
  return parts.join(", ");
}

function _sbSplitDefenses(list, standardPool) {
  const stdSet = new Set(standardPool.map(x => x.toLowerCase()));
  const selected = [];
  const custom = [];
  for (const raw of (Array.isArray(list) ? list : [])) {
    const cleaned = String(raw || "").trim();
    if (!cleaned) continue;
    const low = cleaned.toLowerCase();
    if (stdSet.has(low)) {
      if (!selected.includes(low)) selected.push(low);
    } else if (!custom.includes(cleaned)) {
      custom.push(cleaned);
    }
  }
  return { selected, customText: custom.join("; ") };
}

function _sbMergeDefenses(selected, customText) {
  const out = [];
  for (const s of (Array.isArray(selected) ? selected : [])) {
    const c = String(s || "").trim();
    if (c && !out.includes(c)) out.push(c);
  }
  for (const piece of String(customText || "").split(/;\s*/)) {
    const c = piece.trim();
    if (c && !out.some(x => x.toLowerCase() === c.toLowerCase())) out.push(c);
  }
  return out;
}

function sbCreatorComputeDiceAverage(formula) {
  const txt = String(formula || "").trim().replace(/\u2212/g, "-");
  if (!txt) return 0;
  const m = txt.match(/^(\d+)\s*d\s*(\d+)(?:\s*([+-])\s*(\d+))?$/i);
  if (m) {
    const cnt = parseInt(m[1], 10) || 0;
    const die = parseInt(m[2], 10) || 0;
    const sign = m[3] === "-" ? -1 : 1;
    const mod = m[4] ? sign * (parseInt(m[4], 10) || 0) : 0;
    return Math.max(0, Math.floor(cnt * ((die + 1) / 2)) + mod);
  }
  const flat = parseInt(txt, 10);
  return Number.isFinite(flat) ? Math.max(0, flat) : 0;
}

function sbCreatorAttackKindLabel(kind) {
  const found = SB_CREATOR_ATTACK_KINDS.find(k => k.value === kind);
  return found ? found.label : "Melee Weapon Attack";
}

function sbCreatorComposeAttackText(act) {
  if (!act || !act.hasAttack || !act.attack) return String(act?.text || "").trim();
  const a = act.attack;
  const kindLabel = sbCreatorAttackKindLabel(a.kind);
  const hitNum = Number(a.toHit);
  const hitStr = Number.isFinite(hitNum) ? sbCreatorSigned(hitNum) : "+0";
  const parts = [`*${kindLabel}:* ${hitStr} to hit`];
  if (String(a.reach || "").trim()) parts.push("reach " + String(a.reach).trim());
  if (String(a.range || "").trim()) parts.push("range " + String(a.range).trim());
  parts.push(String(a.target || "").trim() || "one target");
  let out = parts.join(", ") + ".";

  const validHits = (Array.isArray(a.hits) ? a.hits : []).filter(h => String(h?.formula || "").trim() || Number(h?.average) > 0);
  if (validHits.length) {
    const hitParts = validHits.map(h => {
      const form = String(h.formula || "").trim();
      const avg = Number.isFinite(Number(h.average)) && Number(h.average) > 0
        ? Math.round(Number(h.average))
        : sbCreatorComputeDiceAverage(form);
      const dtype = String(h.damageType || "").trim().toLowerCase();
      return `${avg}${form ? ` (${form})` : ""}${dtype ? " " + dtype : ""} damage`;
    });
    out += " *Hit:* " + hitParts.join(" plus ") + ".";
  }
  if (Number.isFinite(Number(act.saveDC)) && Number(act.saveDC) > 0 && act.saveAbility) {
    out += ` The target must make a DC ${Math.round(Number(act.saveDC))} ${act.saveAbility} saving throw.`;
  }
  return out;
}

function sbCreatorOrdinal(n) {
  const v = Math.max(1, Math.round(Number(n) || 1));
  const mod100 = v % 100;
  if (mod100 >= 11 && mod100 <= 13) return v + "th";
  if (v % 10 === 1) return v + "st";
  if (v % 10 === 2) return v + "nd";
  if (v % 10 === 3) return v + "rd";
  return v + "th";
}

function sbCreatorCanonicalPowers(kind) {
  const targetType = String(kind || "force").toLowerCase() === "tech" ? "tech" : "force";
  if (typeof SW5E_POWERS === "undefined" || !SW5E_POWERS) return [];
  return Object.values(SW5E_POWERS)
    .filter(p => p && p.name && String(p.type || "").toLowerCase() === targetType)
    .sort((a, b) => (Number(a.level) || 0) - (Number(b.level) || 0) || String(a.name).localeCompare(String(b.name)));
}

function _sbCanonicalPowerName(rawName) {
  const cleaned = String(rawName || "").trim();
  if (!cleaned) return "";
  if (typeof SW5E_POWERS !== "undefined" && SW5E_POWERS) {
    const key = cleaned.toLowerCase().replace(/[^a-z0-9]+/g, "");
    for (const p of Object.values(SW5E_POWERS)) {
      if (p && p.name && String(p.name).toLowerCase().replace(/[^a-z0-9]+/g, "") === key) {
        return p.name;
      }
    }
  }
  return cleaned;
}

function _sbSortCastingPowers(powers, innate) {
  if (!Array.isArray(powers)) return [];
  return [...powers].sort((a, b) => {
    const aWill = /at[- ]will/i.test(String(a?.tier || "")) || Number(a?.level) === 0;
    const bWill = /at[- ]will/i.test(String(b?.tier || "")) || Number(b?.level) === 0;
    if (aWill !== bWill) return aWill ? -1 : 1;
    if (innate) {
      const aPd = Number.isFinite(Number(a?.perDay)) ? Number(a.perDay) : -1;
      const bPd = Number.isFinite(Number(b?.perDay)) ? Number(b.perDay) : -1;
      if (aPd !== bPd) return bPd - aPd;
    }
    const aLv = Number.isFinite(Number(a?.level)) ? Number(a.level) : 99;
    const bLv = Number.isFinite(Number(b?.level)) ? Number(b.level) : 99;
    return aLv - bLv;
  });
}

function sbCreatorComputeCastingStats(blk, scores, pb) {
  const ab = blk?.ability || (blk?.kind === "tech" ? "Intelligence" : "Wisdom");
  const mod = sbCreatorAbilityMod(scores?.[ab] ?? 10);
  const autoDC = 8 + pb + mod;
  const autoAttack = pb + mod;
  const saveDC = blk?.manualDC && Number.isFinite(Number(blk.saveDC)) ? Math.round(Number(blk.saveDC)) : autoDC;
  const attackBonus = blk?.manualAttack && Number.isFinite(Number(blk.attackBonus)) ? Math.round(Number(blk.attackBonus)) : autoAttack;
  let derivedMax = 0;
  for (const t of (blk?.powers || [])) {
    if (Number.isFinite(Number(t.level)) && Number(t.level) > derivedMax) derivedMax = Number(t.level);
  }
  const maxPowerLevel = blk?.innate ? derivedMax : Math.max(derivedMax, Math.max(0, Math.min(9, Math.round(Number(blk?.maxPowerLevel) || 0))));
  return { saveDC, attackBonus, autoDC, autoAttack, maxPowerLevel };
}

function sbCreatorFormatCastingNote(blk, sbName, scores, pb) {
  const stats = sbCreatorComputeCastingStats(blk, scores, pb);
  const actor = String(sbName || "").trim() || "The creature";
  const isTech = blk.kind === "tech";
  const label = isTech ? "tech" : "force";
  const capLabel = isTech ? "Tech" : "Force";
  const atkStr = sbCreatorSigned(stats.attackBonus);
  if (blk.innate) {
    return `${actor}'s innate ${label}casting ability is ${blk.ability} (power save DC ${stats.saveDC}, ${atkStr} to hit with ${label} attacks). It can innately cast the following ${label} powers:`;
  }
  const clPart = Number(blk.casterLevel) > 0 ? `${actor} is a ${sbCreatorOrdinal(blk.casterLevel)}-level ${label}caster. Its ` : `${actor}'s `;
  const ptsPart = Number(blk.points) > 0 ? `, ${Math.round(Number(blk.points))} ${label} points` : "";
  return `${clPart}${capLabel}casting ability is ${blk.ability} (power save DC ${stats.saveDC}, ${atkStr} to hit with ${label} attacks${ptsPart}). It knows the following ${label} powers:`;
}

function _sbDefaultDurationSpec() {
  return { anchor: "", value: 1, unit: "minute" };
}

function _sbHydrateDurationSpec(raw) {
  if (!raw || typeof raw !== "object" || !raw.anchor) return _sbDefaultDurationSpec();
  const anchor = String(raw.anchor);
  const val = Number.isFinite(Number(raw.value)) && Number(raw.value) > 0 ? Math.round(Number(raw.value)) : 1;
  const unit = SB_CREATOR_DURATION_UNITS.some(u => u.value === raw.unit) ? raw.unit : "minute";
  return { anchor, value: val, unit };
}

function _sbSerializeDurationSpec(ds) {
  if (!ds || !ds.anchor) return null;
  const anchor = String(ds.anchor).trim();
  if (!anchor) return null;
  if (anchor === "timed") {
    const val = Math.max(1, Math.round(Number(ds.value) || 1));
    const unit = SB_CREATOR_DURATION_UNITS.some(u => u.value === ds.unit) ? ds.unit : "minute";
    return { anchor: "timed", value: val, unit };
  }
  return { anchor };
}

function _sbDefaultTurnTrigger() {
  return {
    timing: "endOfTurn",
    actor: "target",
    kind: "repeatSave",
    inArea: false,
    saveAbility: "Constitution",
    saveDcFormula: "13",
    endOnSuccess: true,
    formula: "",
    note: "",
    _raw: null,
    _edited: true
  };
}

function _sbHydrateTurnTriggers(rawList) {
  if (!Array.isArray(rawList)) return [];
  return rawList.filter(t => t && typeof t === "object").map(t => ({
    timing: SB_CREATOR_TRIGGER_TIMINGS.some(x => x.value === t.timing) ? t.timing : "endOfTurn",
    actor: SB_CREATOR_TRIGGER_ACTORS.some(x => x.value === t.actor) ? t.actor : "target",
    kind: SB_CREATOR_TRIGGER_KINDS.some(x => x.value === t.kind) ? t.kind : "prompt",
    inArea: Boolean(t.inArea),
    saveAbility: String(t.save?.ability || ""),
    saveDcFormula: t.save?.dcFormula !== undefined && t.save?.dcFormula !== null
      ? String(t.save.dcFormula)
      : (Number.isFinite(Number(t.save?.dc)) ? String(t.save.dc) : ""),
    endOnSuccess: Boolean(t.endOnSuccess),
    formula: String(t.formula || ""),
    note: String(t.note || ""),
    _raw: structuredClone(t),
    _edited: false
  }));
}

function _sbSerializeTurnTriggers(list) {
  if (!Array.isArray(list) || !list.length) return [];
  const out = [];
  for (const t of list) {
    if (!t) continue;
    if (!t._edited && t._raw) {
      out.push(structuredClone(t._raw));
      continue;
    }
    const note = String(t.note || "").trim();
    if (!note) continue;
    const rec = {
      timing: t.timing || "endOfTurn",
      actor: t.actor || "target",
      kind: t.kind || "prompt"
    };
    if (t.inArea) rec.inArea = true;
    if (t.saveAbility) {
      const saveObj = { ability: t.saveAbility };
      if (String(t.saveDcFormula || "").trim()) saveObj.dcFormula = String(t.saveDcFormula).trim();
      rec.save = saveObj;
    }
    if (String(t.formula || "").trim()) rec.formula = sbCreatorNormalizeFormulaData(t.formula);
    if (t.endOnSuccess) rec.endOnSuccess = true;
    rec.note = note;
    out.push(rec);
  }
  return out;
}

function _sbCreatorCanonicalTargetScope(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (SB_CREATOR_TARGET_SCOPE_SET.has(s)) return s;
  const low = s.toLowerCase();
  if (low === "enemies" || low === "enemy") return "hostile";
  if (low === "target" || low === "area") return "any";
  if (low === "selforallies" || low === "self_or_allies") return "selfOrAllies";
  if (low === "selfandallies" || low === "self_and_allies" || low === "self+allies") return "selfAndAllies";
  return "";
}

function _sbParseSimpleDamageString(rawFormula) {
  const s = sbCreatorNormalizeFormulaData(rawFormula || "");
  if (!s) return null;
  const m = s.match(/^(\d+)d(\d+)(?:\s*([+-])\s*(\d+))?$/i);
  if (m) {
    const diceCount = parseInt(m[1], 10);
    const dieSize = parseInt(m[2], 10);
    const flat = m[4] ? (m[3] === "-" ? -parseInt(m[4], 10) : parseInt(m[4], 10)) : 0;
    const out = { diceCount, dieSize };
    if (flat !== 0) out.flat = flat;
    return out;
  }
  if (/^-?\d+$/.test(s)) {
    return { flat: parseInt(s, 10) };
  }
  return { formula: s };
}

function _sbFormatDamageObjToString(dmg) {
  if (!dmg || typeof dmg !== "object") return "";
  if (dmg.formula) return String(dmg.formula);
  const dc = Number(dmg.diceCount);
  const ds = Number(dmg.dieSize);
  const fl = Number(dmg.flat);
  if (Number.isFinite(dc) && dc > 0 && Number.isFinite(ds) && ds > 0) {
    if (Number.isFinite(fl) && fl !== 0) return `${dc}d${ds} ${fl > 0 ? "+" : "-"} ${Math.abs(fl)}`;
    return `${dc}d${ds}`;
  }
  if (Number.isFinite(fl) && fl !== 0) return String(fl);
  return "";
}

function _sbDefaultCostDraft() {
  return { pool: "", amount: "1", maxAmount: "", resourceId: "", perPowerLevel: false, dicePerPoint: "" };
}

function _sbHydrateCostDraft(raw) {
  if (!raw || typeof raw !== "object") return _sbDefaultCostDraft();
  return {
    pool: SB_CREATOR_COST_POOLS.some(p => p.value === raw.pool) ? raw.pool : "",
    amount: raw.amount !== undefined && raw.amount !== null ? String(raw.amount) : "1",
    maxAmount: raw.maxAmount !== undefined && raw.maxAmount !== null ? String(raw.maxAmount) : "",
    resourceId: String(raw.resourceId || ""),
    perPowerLevel: Boolean(raw.perPowerLevel),
    dicePerPoint: String(raw.dicePerPoint || "")
  };
}

function _sbSerializeCostDraft(costDraft) {
  if (!costDraft || !costDraft.pool) return null;
  const amtNum = Number(costDraft.amount);
  const out = {
    pool: costDraft.pool,
    amount: Number.isFinite(amtNum) && amtNum >= 0 ? Math.round(amtNum) : 1
  };
  const maxNum = Number(costDraft.maxAmount);
  if (String(costDraft.maxAmount || "").trim() !== "" && Number.isFinite(maxNum) && maxNum >= out.amount) {
    out.maxAmount = Math.round(maxNum);
  }
  if (String(costDraft.resourceId || "").trim()) out.resourceId = String(costDraft.resourceId).trim();
  if (costDraft.perPowerLevel) out.perPowerLevel = true;
  if (String(costDraft.dicePerPoint || "").trim()) out.dicePerPoint = String(costDraft.dicePerPoint).trim();
  return out;
}

function _sbDefaultRiderDraft() {
  return {
    timing: "onHit",
    formula: "",
    damageType: "",
    saveAbility: "",
    saveDC: "",
    condition: "",
    note: "",
    _raw: null
  };
}

function _sbDefaultCombatResolution() {
  return {
    resolutionKind: "",
    targetScope: "",
    standardActionId: "",
    standardActionIds: [],
    delegateTo: "",
    delegateActionName: "",
    delegateActionNames: "",
    delegatePowerType: "",
    delegateMaxLevel: "",
    aoe: { shape: "", size: "", width: "", height: "", origin: "", excludesSelf: false },
    save: { ability: "", dc: "", saveEffect: "half" },
    damage: { formula: "", damageType: "", kind: "damage" },
    riders: [],
    onMiss: { halfDamage: false, damageFormula: "", damageType: "", condition: "", note: "" }
  };
}

function _sbHydrateCombatResolution(raw) {
  const base = _sbDefaultCombatResolution();
  if (!raw || typeof raw !== "object") return base;
  base.resolutionKind = SB_CREATOR_RESOLUTION_KIND_SET.has(raw.resolutionKind) ? raw.resolutionKind : "";
  base.targetScope = _sbCreatorCanonicalTargetScope(raw.targetScope);
  base.standardActionId = String(raw.standardActionId || "");
  base.standardActionIds = Array.isArray(raw.standardActionIds)
    ? raw.standardActionIds.map(s => String(s || "").trim()).filter(Boolean)
    : [];
  base.delegateTo = String(raw.delegateTo || "");
  base.delegateActionName = String(raw.delegateActionName || "");
  base.delegateActionNames = Array.isArray(raw.delegateActionNames) ? raw.delegateActionNames.join(", ") : "";
  base.delegatePowerType = String(raw.delegatePowerFilter?.powerType || "");
  base.delegateMaxLevel = raw.delegatePowerFilter?.maxLevel !== undefined && raw.delegatePowerFilter?.maxLevel !== null
    ? String(raw.delegatePowerFilter.maxLevel) : "";
  if (raw.aoe && typeof raw.aoe === "object") {
    base.aoe = {
      shape: String(raw.aoe.shape || ""),
      size: raw.aoe.size !== undefined && raw.aoe.size !== null ? String(raw.aoe.size) : "",
      width: raw.aoe.width !== undefined && raw.aoe.width !== null ? String(raw.aoe.width) : "",
      height: raw.aoe.height !== undefined && raw.aoe.height !== null ? String(raw.aoe.height) : "",
      origin: String(raw.aoe.origin || ""),
      excludesSelf: Boolean(raw.aoe.excludesSelf)
    };
  }
  if (raw.save && typeof raw.save === "object") {
    base.save = {
      ability: String(raw.save.ability || ""),
      dc: Number.isFinite(Number(raw.save.dc)) ? String(raw.save.dc) : String(raw.save.dcFormula || ""),
      saveEffect: String(raw.save.saveEffect || "half")
    };
  }
  if (raw.damage && typeof raw.damage === "object") {
    base.damage = {
      formula: _sbFormatDamageObjToString(raw.damage),
      damageType: String(raw.damage.damageType || "").toLowerCase(),
      kind: String(raw.damage.kind || "damage")
    };
  }
  if (Array.isArray(raw.riders)) {
    base.riders = raw.riders.filter(r => r && typeof r === "object").map(r => ({
      timing: String(r.timing || "onHit"),
      formula: _sbFormatDamageObjToString(r),
      damageType: String(r.damageType || "").toLowerCase(),
      saveAbility: String(r.save?.ability || ""),
      saveDC: Number.isFinite(Number(r.save?.dc)) ? String(r.save.dc) : String(r.save?.dcFormula || ""),
      condition: String(r.condition || ""),
      note: String(r.note || ""),
      _raw: structuredClone(r)
    }));
  }
  if (raw.onMiss && typeof raw.onMiss === "object") {
    base.onMiss = {
      halfDamage: Boolean(raw.onMiss.halfDamage),
      damageFormula: String(raw.onMiss.damageFormula || ""),
      damageType: String(raw.onMiss.damageType || "").toLowerCase(),
      condition: String(raw.onMiss.condition || ""),
      note: String(raw.onMiss.note || "")
    };
  }
  return base;
}

function _sbSerializeCombatResolution(src, targetObj) {
  if (!src || !targetObj) return;
  if (SB_CREATOR_RESOLUTION_KIND_SET.has(src.resolutionKind)) {
    targetObj.resolutionKind = src.resolutionKind;
  }
  const scope = _sbCreatorCanonicalTargetScope(src.targetScope);
  if (scope) targetObj.targetScope = scope;
  if (src.resolutionKind === "standardAction") {
    const stdIds = Array.isArray(src.standardActionIds)
      ? [...new Set(src.standardActionIds.map(s => String(s || "").trim()).filter(Boolean))]
      : [];
    if (stdIds.length >= 2) {
      targetObj.standardActionIds = stdIds;
    } else if (stdIds.length === 1) {
      targetObj.standardActionId = stdIds[0];
    } else if (String(src.standardActionId || "").trim()) {
      targetObj.standardActionId = String(src.standardActionId).trim();
    }
  }
  if (src.resolutionKind === "delegated" && String(src.delegateTo || "").trim()) {
    targetObj.delegateTo = String(src.delegateTo).trim();
    if (String(src.delegateActionName || "").trim()) {
      targetObj.delegateActionName = String(src.delegateActionName).trim();
    }
    const dNames = String(src.delegateActionNames || "").split(/[,;]/).map(s => s.trim()).filter(Boolean);
    if (dNames.length) targetObj.delegateActionNames = dNames;
    const pType = String(src.delegatePowerType || "").trim();
    const mLvl = String(src.delegateMaxLevel || "").trim();
    if (pType || mLvl) {
      const pf = {};
      if (pType) pf.powerType = pType;
      if (mLvl && Number.isFinite(Number(mLvl))) pf.maxLevel = Math.max(0, Math.min(9, Math.round(Number(mLvl))));
      targetObj.delegatePowerFilter = pf;
    }
  }
  if (src.aoe && String(src.aoe.shape || "").trim()) {
    const sizeNum = Number(src.aoe.size);
    const aoeOut = { shape: String(src.aoe.shape).trim(), size: Number.isFinite(sizeNum) && sizeNum > 0 ? Math.round(sizeNum) : 15 };
    const wNum = Number(src.aoe.width);
    if (String(src.aoe.width || "").trim() && Number.isFinite(wNum) && wNum > 0) aoeOut.width = Math.round(wNum);
    const hNum = Number(src.aoe.height);
    if (String(src.aoe.height || "").trim() && Number.isFinite(hNum) && hNum > 0) aoeOut.height = Math.round(hNum);
    if (String(src.aoe.origin || "").trim()) aoeOut.origin = String(src.aoe.origin).trim();
    if (src.aoe.excludesSelf) aoeOut.excludesSelf = true;
    targetObj.aoe = aoeOut;
  }
  const saveAb = String(src.save?.ability || src.saveAbility || "").trim();
  const saveDcStr = String(src.save?.dc || src.saveDC || "").trim();
  if (saveAb) {
    const saveOut = { ability: saveAb };
    if (saveDcStr) {
      const n = Number(saveDcStr);
      if (/^\d+$/.test(saveDcStr) && Number.isFinite(n)) saveOut.dc = Math.round(n);
      else saveOut.dcFormula = saveDcStr;
    }
    if (src.save?.saveEffect && ["half", "none", "custom"].includes(src.save.saveEffect)) {
      saveOut.saveEffect = src.save.saveEffect;
    }
    targetObj.save = saveOut;
  }
  if (src.damage && (String(src.damage.formula || "").trim() || String(src.damage.damageType || "").trim())) {
    const parsed = _sbParseSimpleDamageString(src.damage.formula);
    if (parsed) {
      const dmgOut = { ...parsed };
      if (String(src.damage.damageType || "").trim()) dmgOut.damageType = String(src.damage.damageType).trim().toLowerCase();
      if (src.damage.kind && src.damage.kind !== "damage") dmgOut.kind = src.damage.kind;
      targetObj.damage = dmgOut;
    }
  }
  if (Array.isArray(src.riders) && src.riders.length) {
    const ridersOut = [];
    for (const r of src.riders) {
      if (!r) continue;
      const parsed = _sbParseSimpleDamageString(r.formula);
      const hasAny = Boolean(parsed || String(r.condition || "").trim() || String(r.saveAbility || "").trim() || String(r.note || "").trim());
      if (!hasAny) continue;
      const rOut = { timing: String(r.timing || "onHit") };
      if (parsed) Object.assign(rOut, parsed);
      if (String(r.damageType || "").trim()) rOut.damageType = String(r.damageType).trim().toLowerCase();
      if (String(r.saveAbility || "").trim()) {
        const rs = { ability: String(r.saveAbility).trim() };
        const rdc = String(r.saveDC || "").trim();
        if (rdc) {
          const n = Number(rdc);
          if (/^\d+$/.test(rdc) && Number.isFinite(n)) rs.dc = Math.round(n);
          else rs.dcFormula = rdc;
        }
        rOut.save = rs;
      }
      if (String(r.condition || "").trim()) rOut.condition = String(r.condition).trim();
      if (String(r.note || "").trim()) rOut.note = String(r.note).trim();
      ridersOut.push(rOut);
    }
    if (ridersOut.length) targetObj.riders = ridersOut;
  }
  if (src.onMiss && (src.onMiss.halfDamage || String(src.onMiss.damageFormula || "").trim() || String(src.onMiss.condition || "").trim() || String(src.onMiss.note || "").trim())) {
    const omOut = {};
    if (src.onMiss.halfDamage) omOut.halfDamage = true;
    if (String(src.onMiss.damageFormula || "").trim()) omOut.damageFormula = String(src.onMiss.damageFormula).trim();
    if (String(src.onMiss.damageType || "").trim()) omOut.damageType = String(src.onMiss.damageType).trim().toLowerCase();
    if (String(src.onMiss.condition || "").trim()) omOut.condition = String(src.onMiss.condition).trim();
    if (String(src.onMiss.note || "").trim()) omOut.note = String(src.onMiss.note).trim();
    targetObj.onMiss = omOut;
  }
}

function _sbHydrateAttackModes(rawModes) {
  if (!Array.isArray(rawModes)) return [];
  return rawModes.filter(m => m && typeof m === "object").map((m, idx) => ({
    id: String(m.id || `mode_${idx + 1}`),
    label: String(m.label || `Mode ${idx + 1}`),
    kind: String(m.kind || ""),
    toHit: m.toHit !== undefined && m.toHit !== null ? String(m.toHit) : "",
    reach: String(m.reach || ""),
    range: String(m.range || ""),
    formula: m.hits?.[0]?.formula ? String(m.hits[0].formula) : "",
    damageType: m.hits?.[0]?.damageType ? String(m.hits[0].damageType).toLowerCase() : "energy",
    condition: String(m.condition || ""),
    note: String(m.note || ""),
    _raw: structuredClone(m)
  }));
}

function _sbSerializeAttackModes(modes) {
  if (!Array.isArray(modes) || !modes.length) return [];
  const out = [];
  modes.forEach((m, idx) => {
    if (!m || !String(m.label || "").trim()) return;
    const label = String(m.label).trim();
    const rec = {
      id: String(m.id || sbCreatorSlug(label) || `mode_${idx + 1}`).trim(),
      label
    };
    if (String(m.kind || "").trim()) rec.kind = String(m.kind).trim();
    if (String(m.toHit || "").trim() !== "" && Number.isFinite(Number(m.toHit))) rec.toHit = Math.round(Number(m.toHit));
    if (String(m.reach || "").trim()) rec.reach = String(m.reach).trim();
    if (String(m.range || "").trim()) rec.range = String(m.range).trim();
    const form = sbCreatorNormalizeFormulaData(m.formula || "");
    if (form) {
      rec.hits = [{
        average: sbCreatorComputeDiceAverage(form),
        formula: form,
        damageType: String(m.damageType || "energy").trim().toLowerCase()
      }];
    } else if (Array.isArray(m._raw?.hits) && m._raw.hits.length) {
      rec.hits = structuredClone(m._raw.hits);
    }
    if (String(m.condition || "").trim()) rec.condition = String(m.condition).trim();
    if (String(m.note || "").trim()) rec.note = String(m.note).trim();
    out.push(rec);
  });
  return out;
}

function _sbDefaultEffectDraft(type, parentItem = null) {
  const baseName = String(parentItem?.name || "").trim();
  const baseSlug = sbCreatorSlug(baseName || "ability");
  if (type === "zeroHpStopper") {
    return {
      type: "zeroHpStopper",
      name: baseName,
      mode: "auto",
      resourceId: "",
      saveAbility: "",
      saveDCBase: "",
      saveDCIncrement: "",
      saveCountKey: "",
      allowMassiveDamage: false,
      note: "Drops to 1 hit point instead of 0 hit points when not killed outright.",
      _raw: null,
      _edited: true
    };
  }
  if (type === "conditionRule") {
    return {
      type: "conditionRule",
      condition: "stunned",
      mode: "inflict",
      saveAbility: "Constitution",
      saveDC: "13",
      targetScope: "",
      auraRadius: "",
      note: "",
      _raw: null,
      _edited: true
    };
  }
  if (type === "defense") {
    return {
      type: "defense",
      kind: "resistance",
      damageType: "kinetic",
      sourceFilter: "unenhancedWeapons",
      bypass: ["enhanced"],
      condition: "",
      note: "",
      _raw: null,
      _edited: true
    };
  }
  if (type === "passiveRetaliation") {
    return {
      type: "passiveRetaliation",
      trigger: "meleeHit",
      maxRangeFeet: "5",
      damageFormula: "1d6",
      damageType: "energy",
      reflectMultiplier: "",
      saveAbility: "",
      saveDC: "",
      condition: "",
      note: "",
      _raw: null,
      _edited: true
    };
  }
  if (type === "attackDamageMod") {
    return {
      type: "attackDamageMod",
      scope: "melee",
      attackBonus: "",
      damageBonus: "",
      extraDamageFormula: "",
      damageType: "energy",
      cadence: "",
      onMissHalfDamage: false,
      onMissFormula: "",
      onMissDamageType: "",
      onMissNote: "",
      ignoresResistance: false,
      ignoresImmunity: false,
      maximizeDamage: false,
      autoHit: "",
      damageMultiplier: "",
      alsoAppliesToPowers: false,
      when: _sbDefaultWhenDraft(),
      note: "",
      _raw: null,
      _edited: true
    };
  }
  if (type === "doubleRollTrigger") {
    return {
      type: "doubleRollTrigger",
      mode: "advDoubleHit",
      damageRollMode: "",
      sizeLimit: "",
      saveAbility: "",
      saveDC: "",
      condition: "",
      when: _sbDefaultWhenDraft(),
      note: "",
      _raw: null,
      _edited: true
    };
  }
  if (type === "critMod") {
    return {
      type: "critMod",
      autoCritCondition: "surprised",
      critMin: "",
      brutalDice: "",
      maxRangeFeet: "",
      critExtraDiceCount: "",
      critExtraDieSize: "",
      critExtraDamageType: "",
      note: "",
      _raw: null,
      _edited: true
    };
  }
  if (type === "rerollRule") {
    return {
      type: "rerollRule",
      scope: "attack",
      rerollKind: "dieThreshold",
      trigger: "nat1",
      rerollThreshold: "1",
      rerollLimit: "",
      mustUseNew: true,
      cadence: "",
      condition: "",
      pillLabel: "",
      note: "",
      _raw: null,
      _edited: true
    };
  }
  if (type === "saveMod") {
    return {
      type: "saveMod",
      abilities: "all",
      mode: "advantage",
      value: "",
      condition: "against Force powers and other magical effects",
      note: "",
      _raw: null,
      _edited: true
    };
  }
  if (type === "conditionalCheckMod") {
    return {
      type: "conditionalCheckMod",
      skills: "Perception",
      mode: "advantage",
      value: "",
      condition: "relying on sight or hearing",
      note: "",
      _raw: null,
      _edited: true
    };
  }
  if (type === "acBonus") {
    return {
      type: "acBonus",
      value: 2,
      condition: "",
      note: "",
      _raw: null,
      _edited: true
    };
  }
  if (type === "damageReduction") {
    return {
      type: "damageReduction",
      amount: "3",
      damageTypes: "kinetic",
      minDamage: 0,
      condition: "",
      note: "",
      _raw: null,
      _edited: true
    };
  }
  if (type === "actionGrant") {
    return {
      type: "actionGrant",
      zone: "special",
      name: baseName,
      summary: "",
      ..._sbDefaultCombatResolution(),
      cost: _sbDefaultCostDraft(),
      auraRadius: "",
      resourceId: "",
      sharedResource: false,
      toggleName: "",
      triggerEvent: "",
      _extraTriggerEvents: [],
      reactionPhase: "",
      reactionModifierKind: "",
      acBonus: "",
      triggerScope: "",
      damageMultiplier: "",
      reflectMultiplier: "",
      canReflectOnZero: false,
      singleAttack: false,
      autoSucceedSave: false,
      ccEnabled: false,
      ccActorMode: "skill",
      ccActorSkill: "",
      ccActorAbility: "",
      ccOpponentMode: "skill",
      ccOpponentSkills: "",
      ccOpponentAbility: "",
      _raw: null,
      _edited: true
    };
  }
  if (type === "combatTrait") {
    return {
      type: "combatTrait",
      kind: "specialReactionPool",
      id: "sb_" + baseSlug + "_sr",
      label: baseName ? baseName + " (Opportunity Attack)" : "Special Reaction (Opportunity Attack)",
      scope: "opportunityAttack",
      allowedActions: "Opportunity Attack",
      allowedTriggerEvents: [],
      count: 1,
      cadence: "perRound",
      value: 1,
      allyRadiusFeet: 5,
      minMoveFeet: 20,
      saveAbility: "Dexterity",
      note: "",
      _raw: null,
      _edited: true
    };
  }
  if (type === "hideRule") {
    return {
      type: "hideRule",
      kind: "obscurementEligibility",
      condition: "",
      requiresZeroMove: false,
      requiresProne: false,
      perceptionPenalty: "",
      observerDisadvantage: false,
      stealthMode: "",
      resourceId: "",
      note: "",
      _raw: null,
      _edited: true
    };
  }
  if (type === "resourcePool") {
    return {
      type: "resourcePool",
      id: "sb_" + baseSlug,
      name: baseName || "Custom Pool",
      max: "1",
      recharge: "long",
      rechargeNote: "",
      _raw: null,
      _edited: true
    };
  }
  return {
    type: "contextualNote",
    surface: "defenses",
    title: baseName || "Special Rule",
    pillLabel: "",
    pillTone: "",
    handledBy: "",
    text: "",
    _raw: null,
    _edited: true
  };
}

const SB_CREATOR_HANDLED_BY_OPTIONS = Object.freeze([
  Object.freeze({ value: "", label: "None" }),
  Object.freeze({ value: "weaponModal", label: "Weapon Modal" }),
  Object.freeze({ value: "castDialog", label: "Cast Dialog" }),
  Object.freeze({ value: "objectInteraction", label: "Object Interaction" }),
  Object.freeze({ value: "saveModal", label: "Save Modal" }),
  Object.freeze({ value: "checkModal", label: "Check Modal" }),
  Object.freeze({ value: "itemUseModal", label: "Item Use Modal" })
]);
const SB_CREATOR_HANDLED_BY_SET = new Set(SB_CREATOR_HANDLED_BY_OPTIONS.map(o => o.value).filter(Boolean));

function _sbDefaultWhenDraft() {
  return {
    targetHpBelowMax: false,
    targetHpHalfOrLess: false,
    selfHpHalfOrLess: false,
    targetConditions: "",
    targetCreatureTypes: ""
  };
}

function _sbHydrateWhenDraft(rawWhen) {
  const base = _sbDefaultWhenDraft();
  if (!rawWhen || typeof rawWhen !== "object") return base;
  base.targetHpBelowMax = Boolean(rawWhen.targetHpBelowMax);
  base.targetHpHalfOrLess = Boolean(rawWhen.targetHpHalfOrLess);
  base.selfHpHalfOrLess = Boolean(rawWhen.selfHpHalfOrLess);
  if (Array.isArray(rawWhen.targetConditions)) {
    base.targetConditions = rawWhen.targetConditions.map(s => String(s || "").trim()).filter(Boolean).join(", ");
  } else if (typeof rawWhen.targetConditions === "string") {
    base.targetConditions = rawWhen.targetConditions.trim();
  }
  if (Array.isArray(rawWhen.targetCreatureTypes)) {
    base.targetCreatureTypes = rawWhen.targetCreatureTypes.map(s => String(s || "").trim()).filter(Boolean).join(", ");
  } else if (typeof rawWhen.targetCreatureTypes === "string") {
    base.targetCreatureTypes = rawWhen.targetCreatureTypes.trim();
  }
  return base;
}

function _sbSerializeWhenDraft(whenDraft, rawWhen) {
  const out = {};
  if (rawWhen && typeof rawWhen === "object") {
    for (const [k, v] of Object.entries(rawWhen)) {
      if (["targetHpBelowMax", "targetHpHalfOrLess", "selfHpHalfOrLess", "targetConditions", "targetCreatureTypes"].includes(k)) continue;
      if (v !== undefined) out[k] = structuredClone(v);
    }
  }
  if (whenDraft && typeof whenDraft === "object") {
    if (whenDraft.targetHpBelowMax) out.targetHpBelowMax = true;
    if (whenDraft.targetHpHalfOrLess) out.targetHpHalfOrLess = true;
    if (whenDraft.selfHpHalfOrLess) out.selfHpHalfOrLess = true;
    const conds = String(whenDraft.targetConditions || "").split(/[,;]/).map(s => s.trim()).filter(Boolean);
    if (conds.length) out.targetConditions = [...new Set(conds)];
    const types = String(whenDraft.targetCreatureTypes || "").split(/[,;]/).map(s => s.trim().toLowerCase()).filter(Boolean);
    if (types.length) out.targetCreatureTypes = [...new Set(types)];
  }
  return Object.keys(out).length ? out : null;
}

function _sbHydrateEffects(rawList) {
  if (!Array.isArray(rawList)) return [];
  return rawList.filter(ef => ef && typeof ef === "object" && ef.type).map(ef => {
    const raw = structuredClone(ef);
    if (!SB_CREATOR_EDITABLE_EFFECT_TYPE_SET.has(ef.type)) {
      return { type: ef.type, _passthrough: true, _raw: raw, _edited: false };
    }
    if (ef.type === "zeroHpStopper") {
      return {
        type: "zeroHpStopper",
        name: String(ef.name || ""),
        mode: ef.mode === "prompt" ? "prompt" : "auto",
        resourceId: String(ef.resourceId || ""),
        saveAbility: String(ef.saveAbility || ""),
        saveDCBase: Number.isFinite(Number(ef.saveDCBase)) ? String(ef.saveDCBase) : "",
        saveDCIncrement: Number.isFinite(Number(ef.saveDCIncrement)) ? String(ef.saveDCIncrement) : "",
        saveCountKey: String(ef.saveCountKey || ""),
        allowMassiveDamage: Boolean(ef.allowMassiveDamage),
        note: String(ef.note || ""),
        _raw: raw,
        _edited: false
      };
    }
    if (ef.type === "conditionRule") {
      const condStr = Array.isArray(ef.condition) ? String(ef.condition[0] || "stunned") : String(ef.condition || "stunned");
      return {
        type: "conditionRule",
        condition: condStr.toLowerCase(),
        mode: String(ef.mode || "inflict"),
        saveAbility: String(ef.save?.ability || ""),
        saveDC: Number.isFinite(Number(ef.save?.dc)) ? String(ef.save.dc) : String(ef.save?.dcFormula || ""),
        targetScope: _sbCreatorCanonicalTargetScope(ef.targetScope),
        auraRadius: String(ef.auraRadius || ""),
        note: String(ef.note || ""),
        _raw: raw,
        _edited: false
      };
    }
    if (ef.type === "defense") {
      return {
        type: "defense",
        kind: ["resistance", "immunity", "vulnerability"].includes(ef.kind) ? ef.kind : "resistance",
        damageType: String(ef.damageType || "kinetic").toLowerCase(),
        sourceFilter: String(ef.sourceFilter || "any"),
        bypass: Array.isArray(ef.bypass) ? ef.bypass.map(b => String(b || "").trim()).filter(Boolean) : [],
        condition: String(ef.condition || ""),
        note: String(ef.note || ""),
        _raw: raw,
        _edited: false
      };
    }
    if (ef.type === "passiveRetaliation") {
      return {
        type: "passiveRetaliation",
        trigger: SB_CREATOR_RETALIATION_TRIGGERS.some(t => t.value === ef.trigger) ? ef.trigger : "meleeHit",
        maxRangeFeet: ef.maxRangeFeet !== undefined && ef.maxRangeFeet !== null ? String(ef.maxRangeFeet) : "",
        damageFormula: _sbFormatDamageObjToString(ef.damage),
        damageType: String(ef.damage?.damageType || "").toLowerCase(),
        reflectMultiplier: ef.reflectMultiplier !== undefined && ef.reflectMultiplier !== null ? String(ef.reflectMultiplier) : "",
        saveAbility: String(ef.save?.ability || ""),
        saveDC: Number.isFinite(Number(ef.save?.dc)) ? String(ef.save.dc) : String(ef.save?.dcFormula || ""),
        condition: String(ef.condition || ""),
        note: String(ef.note || ""),
        _raw: raw,
        _edited: false
      };
    }
    if (ef.type === "attackDamageMod") {
      return {
        type: "attackDamageMod",
        scope: String(ef.scope || "melee"),
        attackBonus: ef.attackBonus !== undefined && ef.attackBonus !== null ? String(ef.attackBonus) : "",
        damageBonus: ef.damageBonus !== undefined && ef.damageBonus !== null ? String(ef.damageBonus) : "",
        extraDamageFormula: String(ef.extraDamageFormula || ef.extraDice || ""),
        damageType: String(ef.damageType || "").toLowerCase(),
        cadence: String(ef.cadence || ""),
        onMissHalfDamage: Boolean(ef.onMiss?.halfDamage),
        onMissFormula: String(ef.onMiss?.damageFormula || ""),
        onMissDamageType: String(ef.onMiss?.damageType || "").toLowerCase(),
        onMissNote: String(ef.onMiss?.note || ""),
        ignoresResistance: Boolean(ef.ignoresResistance),
        ignoresImmunity: Boolean(ef.ignoresImmunity),
        maximizeDamage: Boolean(ef.maximizeDamage),
        autoHit: ef.autoHit === "missToHit" ? "missToHit" : (ef.autoHit === true ? "true" : ""),
        damageMultiplier: Number.isFinite(Number(ef.damageMultiplier)) && Number(ef.damageMultiplier) > 0 ? String(ef.damageMultiplier) : "",
        alsoAppliesToPowers: Boolean(ef.alsoAppliesToPowers),
        when: _sbHydrateWhenDraft(ef.when),
        note: String(ef.note || ""),
        _raw: raw,
        _edited: false
      };
    }
    if (ef.type === "doubleRollTrigger") {
      return {
        type: "doubleRollTrigger",
        mode: SB_CREATOR_DOUBLE_ROLL_MODES.some(m => m.value === ef.mode) ? ef.mode : "advDoubleHit",
        damageRollMode: (ef.damageRollMode === "normal" || ef.damageRollMode === "pmax" || ef.damageRollMode === "pmin") ? ef.damageRollMode : "",
        sizeLimit: String(ef.sizeLimit || ""),
        saveAbility: String(ef.save?.ability || ""),
        saveDC: Number.isFinite(Number(ef.save?.dc)) ? String(ef.save.dc) : String(ef.save?.dcFormula || ""),
        condition: String(ef.condition || ""),
        when: _sbHydrateWhenDraft(ef.when),
        note: String(ef.note || ""),
        _raw: raw,
        _edited: false
      };
    }
    if (ef.type === "critMod") {
      return {
        type: "critMod",
        autoCritCondition: String(ef.autoCritCondition || ""),
        critMin: ef.critMin !== undefined && ef.critMin !== null ? String(ef.critMin) : "",
        brutalDice: ef.brutalDice !== undefined && ef.brutalDice !== null ? String(ef.brutalDice) : "",
        maxRangeFeet: ef.maxRangeFeet !== undefined && ef.maxRangeFeet !== null ? String(ef.maxRangeFeet) : "",
        critExtraDiceCount: ef.critExtraDice?.diceCount !== undefined ? String(ef.critExtraDice.diceCount) : "",
        critExtraDieSize: ef.critExtraDice?.dieSize !== undefined ? String(ef.critExtraDice.dieSize) : "",
        critExtraDamageType: String(ef.critExtraDice?.damageType || "").toLowerCase(),
        note: String(ef.note || ""),
        _raw: raw,
        _edited: false
      };
    }
    if (ef.type === "rerollRule") {
      return {
        type: "rerollRule",
        scope: String(ef.scope || "attack"),
        rerollKind: String(ef.rerollKind || "dieThreshold"),
        trigger: String(ef.trigger || "nat1"),
        rerollThreshold: ef.rerollThreshold !== undefined && ef.rerollThreshold !== null ? String(ef.rerollThreshold) : "",
        rerollLimit: ef.rerollLimit !== undefined && ef.rerollLimit !== null ? String(ef.rerollLimit) : "",
        mustUseNew: ef.mustUseNew !== undefined ? Boolean(ef.mustUseNew) : true,
        cadence: String(ef.cadence || ""),
        condition: String(ef.condition || ""),
        pillLabel: String(ef.pillLabel || ""),
        note: String(ef.note || ""),
        _raw: raw,
        _edited: false
      };
    }
    if (ef.type === "saveMod") {
      const ab = ef.abilities === "all" ? "all" : (Array.isArray(ef.abilities) && ef.abilities.length === 1 ? String(ef.abilities[0]) : "all");
      return {
        type: "saveMod",
        abilities: ab,
        mode: String(ef.mode || "advantage"),
        value: ef.value !== undefined && ef.value !== null ? String(ef.value) : "",
        condition: String(ef.condition || ""),
        note: String(ef.note || ""),
        _raw: raw,
        _edited: false
      };
    }
    if (ef.type === "conditionalCheckMod") {
      const sk = ef.skills === "all" ? "all" : (Array.isArray(ef.skills) && ef.skills.length === 1 ? String(ef.skills[0]) : "all");
      return {
        type: "conditionalCheckMod",
        skills: sk,
        mode: String(ef.mode || "advantage"),
        value: ef.value !== undefined && ef.value !== null ? String(ef.value) : "",
        condition: String(ef.condition || ""),
        note: String(ef.note || ""),
        _raw: raw,
        _edited: false
      };
    }
    if (ef.type === "acBonus") {
      return {
        type: "acBonus",
        value: Number.isFinite(Number(ef.value)) ? Number(ef.value) : 1,
        condition: String(ef.condition || ""),
        note: String(ef.note || ""),
        _raw: raw,
        _edited: false
      };
    }
    if (ef.type === "damageReduction") {
      return {
        type: "damageReduction",
        amount: ef.amount !== undefined && ef.amount !== null ? (/^pb$/i.test(String(ef.amount).trim()) ? "Proficiency Bonus" : String(ef.amount)) : "1",
        damageTypes: Array.isArray(ef.damageTypes) ? ef.damageTypes.join(", ") : String(ef.damageTypes || "kinetic"),
        minDamage: Number.isFinite(Number(ef.minDamage)) ? Math.max(0, Math.round(Number(ef.minDamage))) : 0,
        condition: String(ef.condition || ""),
        note: String(ef.note || ""),
        _raw: raw,
        _edited: false
      };
    }
    if (ef.type === "actionGrant") {
      const rawTrigArr = Array.isArray(ef.triggerEvent)
        ? ef.triggerEvent.map(t => String(t || "").trim()).filter(Boolean)
        : (String(ef.triggerEvent || "").trim() ? [String(ef.triggerEvent).trim()] : []);
      const rawTrig = rawTrigArr[0] || "";
      const extraTrigs = rawTrigArr.slice(1);
      const rawCC = (ef.contestedCheck && typeof ef.contestedCheck === "object") ? ef.contestedCheck : null;
      const hasRawCC = Boolean(rawCC && (
        rawCC.actorSkill ||
        (Array.isArray(rawCC.actorSkillChoices) && rawCC.actorSkillChoices.length) ||
        rawCC.actorAbility ||
        (Array.isArray(rawCC.opponentSkills) && rawCC.opponentSkills.length) ||
        rawCC.opponentAbility
      ));
      const ccActorMode = (rawCC?.actorAbility && !rawCC?.actorSkill && !(Array.isArray(rawCC?.actorSkillChoices) && rawCC.actorSkillChoices.length)) ? "ability" : "skill";
      const ccActorSkill = (Array.isArray(rawCC?.actorSkillChoices) && rawCC.actorSkillChoices.length)
        ? rawCC.actorSkillChoices.filter(Boolean).join(", ")
        : String(rawCC?.actorSkill || "");
      const ccActorAbility = String(rawCC?.actorAbility || "");
      const ccOpponentMode = (rawCC?.opponentAbility && !(Array.isArray(rawCC?.opponentSkills) && rawCC.opponentSkills.length)) ? "ability" : "skill";
      const ccOpponentSkills = Array.isArray(rawCC?.opponentSkills) ? rawCC.opponentSkills.filter(Boolean).join(", ") : "";
      const ccOpponentAbility = String(rawCC?.opponentAbility || "");
      return {
        type: "actionGrant",
        zone: SB_CREATOR_ACTION_ZONES.some(z => z.value === ef.zone) ? ef.zone : "special",
        name: String(ef.name || ""),
        summary: String(ef.summary || ""),
        ..._sbHydrateCombatResolution(ef),
        cost: _sbHydrateCostDraft(ef.cost),
        auraRadius: String(ef.auraRadius || ""),
        resourceId: String(ef.resourceId || ""),
        sharedResource: Boolean(ef.sharedResource),
        toggleName: String(ef.toggleEffect?.name || ""),
        triggerEvent: rawTrig,
        _extraTriggerEvents: extraTrigs,
        reactionPhase: ef.reactionPhase === "preDamage" || ef.reactionPhase === "damagePhase" ? ef.reactionPhase : "",
        reactionModifierKind: String(ef.reactionModifierKind || ""),
        acBonus: ef.acBonus !== undefined && ef.acBonus !== null ? String(ef.acBonus) : "",
        triggerScope: String(ef.triggerScope || ""),
        damageMultiplier: Number.isFinite(Number(ef.damageMultiplier)) && Number(ef.damageMultiplier) > 0 && Number(ef.damageMultiplier) < 1 ? String(ef.damageMultiplier) : "",
        reflectMultiplier: ef.reflectMultiplier !== undefined && ef.reflectMultiplier !== null ? String(ef.reflectMultiplier) : "",
        canReflectOnZero: Boolean(ef.canReflectOnZero),
        singleAttack: Boolean(ef.singleAttack),
        autoSucceedSave: Boolean(ef.autoSucceedSave),
        ccEnabled: hasRawCC,
        ccActorMode,
        ccActorSkill,
        ccActorAbility,
        ccOpponentMode,
        ccOpponentSkills,
        ccOpponentAbility,
        _raw: raw,
        _edited: false
      };
    }
    if (ef.type === "combatTrait") {
      if (!SB_CREATOR_COMBAT_TRAIT_KIND_SET.has(ef.kind)) {
        return { type: ef.type, _passthrough: true, _raw: raw, _edited: false };
      }
      return {
        type: "combatTrait",
        kind: ef.kind,
        id: String(ef.id || ""),
        label: String(ef.label || ""),
        scope: SB_CREATOR_SPECIAL_REACTION_SCOPES.some(s => s.value === ef.scope) ? ef.scope : "opportunityAttack",
        allowedActions: Array.isArray(ef.allowedActions) ? ef.allowedActions.join(", ") : "",
        allowedTriggerEvents: Array.isArray(ef.allowedTriggerEvents) ? [...ef.allowedTriggerEvents] : [],
        count: Number.isFinite(Number(ef.count)) ? Math.max(1, Math.round(Number(ef.count))) : 1,
        cadence: ef.cadence === "everyOtherTurn" ? "everyOtherTurn" : "perRound",
        value: Number.isFinite(Number(ef.value)) ? Math.max(1, Math.round(Number(ef.value))) : (ef.kind === "damageThreshold" ? 10 : 1),
        allyRadiusFeet: Number.isFinite(Number(ef.allyRadiusFeet)) ? Math.max(5, Math.round(Number(ef.allyRadiusFeet))) : 5,
        minMoveFeet: Number.isFinite(Number(ef.minMoveFeet)) ? Math.max(5, Math.round(Number(ef.minMoveFeet))) : 20,
        saveAbility: String(ef.saveAbility || "Dexterity"),
        note: String(ef.note || ""),
        _raw: raw,
        _edited: false
      };
    }
    if (ef.type === "hideRule") {
      return {
        type: "hideRule",
        kind: SB_CREATOR_HIDE_RULE_KINDS.some(k => k.value === ef.kind) ? ef.kind : "obscurementEligibility",
        condition: String(ef.condition || ""),
        requiresZeroMove: Boolean(ef.requiresZeroMove),
        requiresProne: Boolean(ef.requiresProne),
        perceptionPenalty: ef.perceptionPenalty !== undefined && ef.perceptionPenalty !== null && ef.perceptionPenalty !== 0 ? String(ef.perceptionPenalty) : "",
        observerDisadvantage: Boolean(ef.observerDisadvantage),
        stealthMode: String(ef.stealthMode || ""),
        resourceId: String(ef.resourceId || ""),
        note: String(ef.note || ""),
        _raw: raw,
        _edited: false
      };
    }
    if (ef.type === "resourcePool") {
      return {
        type: "resourcePool",
        id: String(ef.id || ""),
        name: String(ef.name || ""),
        max: ef.max !== undefined && ef.max !== null ? String(ef.max) : "1",
        recharge: SB_CREATOR_RESOURCE_RECHARGES.some(r => r.value === ef.recharge) ? ef.recharge : "long",
        rechargeNote: String(ef.rechargeNote || ""),
        _raw: raw,
        _edited: false
      };
    }
    return {
      type: "contextualNote",
      surface: SB_CREATOR_CONTEXTUAL_SURFACES.includes(ef.surface) ? ef.surface : "defenses",
      title: String(ef.title || ""),
      pillLabel: String(ef.pillLabel || ""),
      pillTone: String(ef.pillTone || ""),
      handledBy: (typeof ef.handledBy === "string" && SB_CREATOR_HANDLED_BY_SET.has(ef.handledBy.trim())) ? ef.handledBy.trim() : "",
      text: String(ef.text || ""),
      _raw: raw,
      _edited: false
    };
  });
}

function _sbSerializeEffects(list, parentItem = null) {
  if (!Array.isArray(list) || !list.length) return [];
  const out = [];
  for (const ef of list) {
    if (!ef || !ef.type) continue;
    if (ef._passthrough || (!ef._edited && ef._raw)) {
      if (ef._raw) out.push(structuredClone(ef._raw));
      continue;
    }
    const preservedMeta = {};
    if (ef._raw && typeof ef._raw === "object") {
      for (const k of [
        "when", "modifiesActions", "durationSpec", "turnTriggers", "cadence", "reactionKind", "rechargeMin",
        "priority", "consumeEffect", "pointPool", "pointCost",
        "counterPowerType", "autoCounterMaxLevel", "sustainActionZone", "attackerOnly", "rerollRule",
        "cost", "requiresState", "activeEffect", "selfNote", "allyNote", "consumesItem", "poisonApply", "blockedByShield",
        "damageRollMode", "onMaxDamageDie", "downgradeImmunityToResistance", "ignoresShieldAC", "overrideDamageType",
        "attackBonusDie", "nextAttackMod", "secondaryTarget", "triggerDamageTypes", "triggerChoices", "targetDebuff", "tradeoff", "minDamageThreshold",
        "triggerEvent", "firstTurnOnly", "firstRoundOnly", "outOfCombatOnly", "requiresNotSurprised", "triggerPredicates",
        "bonusDie", "bonusFlat", "bonusAbility", "swapAbility", "grantAdvantage", "grantDisadvantage", "modifierMode",
        "triggerActor", "autoSucceedSave", "weaponRider",
        "actionFamily", "extraDamageFormula", "damageTypeOptions", "costOverride", "onHitEffect",
        "extraRiders", "triggerActions", "grantToTarget", "onUseTrigger", "optional", "attackForgo"
      ]) {
        if (ef._raw[k] !== undefined) preservedMeta[k] = structuredClone(ef._raw[k]);
      }
    }
    if (ef.type === "zeroHpStopper") {
      const rec = {
        ...preservedMeta,
        type: "zeroHpStopper",
        name: String(ef.name || parentItem?.name || "0 HP Stopper").trim(),
        mode: ef.mode === "prompt" ? "prompt" : "auto",
        note: String(ef.note || "").trim() || "Drops to 1 hit point instead of 0 hit points."
      };
      if (String(ef.resourceId || "").trim()) rec.resourceId = String(ef.resourceId).trim();
      if (String(ef.saveAbility || "").trim()) {
        rec.saveAbility = String(ef.saveAbility).trim();
        const dcBase = Number(ef.saveDCBase);
        if (Number.isFinite(dcBase) && dcBase > 0) rec.saveDCBase = Math.round(dcBase);
        const dcInc = Number(ef.saveDCIncrement);
        if (Number.isFinite(dcInc) && dcInc > 0) rec.saveDCIncrement = Math.round(dcInc);
        if (String(ef.saveCountKey || "").trim()) rec.saveCountKey = String(ef.saveCountKey).trim();
        else rec.saveCountKey = "sb_" + sbCreatorSlug(rec.name) + "_saves";
      }
      if (ef.allowMassiveDamage) rec.allowMassiveDamage = true;
      out.push(rec);
    } else if (ef.type === "conditionRule") {
      const condRaw = String(ef.condition || "stunned").trim();
      const condCap = condRaw ? condRaw.charAt(0).toUpperCase() + condRaw.slice(1) : "Stunned";
      const rec = {
        ...preservedMeta,
        type: "conditionRule",
        condition: Array.isArray(ef._raw?.condition) && ef._raw.condition.length > 1 ? structuredClone(ef._raw.condition) : condCap,
        mode: String(ef.mode || "inflict")
      };
      if (String(ef.saveAbility || "").trim()) {
        const saveObj = { ability: String(ef.saveAbility).trim() };
        const dcStr = String(ef.saveDC || "").trim();
        if (dcStr) {
          const num = Number(dcStr);
          if (Number.isFinite(num) && /^\d+$/.test(dcStr)) saveObj.dc = Math.round(num);
          else saveObj.dcFormula = dcStr;
        }
        rec.save = saveObj;
      }
      const crScope = _sbCreatorCanonicalTargetScope(ef.targetScope);
      if (crScope) rec.targetScope = crScope;
      if (String(ef.auraRadius || "").trim()) rec.auraRadius = String(ef.auraRadius).trim();
      if (String(ef.note || "").trim()) rec.note = String(ef.note).trim();
      out.push(rec);
    } else if (ef.type === "defense") {
      const rec = {
        ...preservedMeta,
        type: "defense",
        kind: ["resistance", "immunity", "vulnerability"].includes(ef.kind) ? ef.kind : "resistance",
        damageType: String(ef.damageType || "kinetic").trim().toLowerCase()
      };
      if (String(ef.sourceFilter || "").trim() && ef.sourceFilter !== "any") {
        rec.sourceFilter = String(ef.sourceFilter).trim();
      } else if (ef.sourceFilter === "any") {
        rec.sourceFilter = "any";
      }
      if (Array.isArray(ef.bypass) && ef.bypass.length) {
        rec.bypass = [...new Set(ef.bypass.map(b => String(b || "").trim()).filter(Boolean))];
      }
      if (String(ef.condition || "").trim()) rec.condition = String(ef.condition).trim();
      if (String(ef.note || "").trim()) rec.note = String(ef.note).trim();
      out.push(rec);
    } else if (ef.type === "passiveRetaliation") {
      const rec = {
        ...preservedMeta,
        type: "passiveRetaliation",
        trigger: SB_CREATOR_RETALIATION_TRIGGERS.some(t => t.value === ef.trigger) ? ef.trigger : "meleeHit"
      };
      const mr = Number(ef.maxRangeFeet);
      if (String(ef.maxRangeFeet || "").trim() && Number.isFinite(mr) && mr > 0) rec.maxRangeFeet = Math.round(mr);
      const parsedDmg = _sbParseSimpleDamageString(ef.damageFormula);
      if (parsedDmg) {
        rec.damage = {
          ...parsedDmg,
          ...(String(ef.damageType || "").trim() ? { damageType: String(ef.damageType).trim().toLowerCase() } : {})
        };
      }
      const rm = Number(ef.reflectMultiplier);
      if (String(ef.reflectMultiplier || "").trim() && Number.isFinite(rm) && rm > 0) rec.reflectMultiplier = rm;
      if (String(ef.saveAbility || "").trim()) {
        const sv = { ability: String(ef.saveAbility).trim() };
        const sdc = String(ef.saveDC || "").trim();
        if (sdc) {
          const n = Number(sdc);
          if (/^\d+$/.test(sdc) && Number.isFinite(n)) sv.dc = Math.round(n);
          else sv.dcFormula = sdc;
        }
        rec.save = sv;
      }
      if (String(ef.condition || "").trim()) rec.condition = String(ef.condition).trim();
      if (String(ef.note || "").trim()) rec.note = String(ef.note).trim();
      out.push(rec);
    } else if (ef.type === "attackDamageMod") {
      const rec = {
        ...preservedMeta,
        type: "attackDamageMod",
        scope: String(ef.scope || "melee")
      };
      if (String(ef.attackBonus || "").trim() !== "" && Number.isFinite(Number(ef.attackBonus))) rec.attackBonus = Math.round(Number(ef.attackBonus));
      if (String(ef.damageBonus || "").trim() !== "" && Number.isFinite(Number(ef.damageBonus))) rec.damageBonus = Math.round(Number(ef.damageBonus));
      if (String(ef.extraDamageFormula || "").trim()) rec.extraDamageFormula = String(ef.extraDamageFormula).trim();
      if (String(ef.damageType || "").trim()) rec.damageType = String(ef.damageType).trim().toLowerCase();
      if (String(ef.cadence || "").trim()) rec.cadence = String(ef.cadence).trim();
      if (ef.onMissHalfDamage || String(ef.onMissFormula || "").trim() || String(ef.onMissNote || "").trim()) {
        const om = {};
        if (ef.onMissHalfDamage) om.halfDamage = true;
        if (String(ef.onMissFormula || "").trim()) om.damageFormula = String(ef.onMissFormula).trim();
        if (String(ef.onMissDamageType || "").trim()) om.damageType = String(ef.onMissDamageType).trim().toLowerCase();
        if (String(ef.onMissNote || "").trim()) om.note = String(ef.onMissNote).trim();
        rec.onMiss = om;
      }
      if (ef.ignoresResistance) rec.ignoresResistance = true;
      if (ef.ignoresImmunity) rec.ignoresImmunity = true;
      if (ef.maximizeDamage) {
        rec.maximizeDamage = (ef._raw?.maximizeDamage && typeof ef._raw.maximizeDamage === "object")
          ? structuredClone(ef._raw.maximizeDamage)
          : true;
      } else {
        delete rec.maximizeDamage;
      }
      if (ef.autoHit === "missToHit") rec.autoHit = "missToHit";
      else if (ef.autoHit === "true" || ef.autoHit === true) rec.autoHit = true;
      else delete rec.autoHit;
      const admMult = Number(ef.damageMultiplier);
      if (String(ef.damageMultiplier || "").trim() && Number.isFinite(admMult) && admMult > 0) {
        rec.damageMultiplier = admMult;
      } else {
        delete rec.damageMultiplier;
      }
      if (ef.alsoAppliesToPowers) rec.alsoAppliesToPowers = true;
      else delete rec.alsoAppliesToPowers;
      const admWhen = _sbSerializeWhenDraft(ef.when, ef._raw?.when);
      if (admWhen) rec.when = admWhen;
      else delete rec.when;
      if (String(ef.note || "").trim()) rec.note = String(ef.note).trim();
      out.push(rec);
    } else if (ef.type === "doubleRollTrigger") {
      const rec = {
        ...preservedMeta,
        type: "doubleRollTrigger",
        mode: SB_CREATOR_DOUBLE_ROLL_MODES.some(m => m.value === ef.mode) ? ef.mode : "advDoubleHit"
      };
      if (ef.damageRollMode === "normal" || ef.damageRollMode === "pmax" || ef.damageRollMode === "pmin") {
        rec.damageRollMode = ef.damageRollMode;
      } else {
        delete rec.damageRollMode;
      }
      if (String(ef.sizeLimit || "").trim()) rec.sizeLimit = String(ef.sizeLimit).trim();
      if (String(ef.saveAbility || "").trim()) {
        const sv = { ability: String(ef.saveAbility).trim() };
        const sdc = String(ef.saveDC || "").trim();
        if (sdc) {
          const n = Number(sdc);
          if (/^\d+$/.test(sdc) && Number.isFinite(n)) sv.dc = Math.round(n);
          else sv.dcFormula = sdc;
        }
        rec.save = sv;
      }
      if (String(ef.condition || "").trim()) rec.condition = String(ef.condition).trim();
      const drtWhen = _sbSerializeWhenDraft(ef.when, ef._raw?.when);
      if (drtWhen) rec.when = drtWhen;
      else delete rec.when;
      rec.note = String(ef.note || parentItem?.text || "Double-roll trigger.").trim();
      out.push(rec);
    } else if (ef.type === "critMod") {
      const rec = {
        ...preservedMeta,
        type: "critMod"
      };
      if (String(ef.autoCritCondition || "").trim()) rec.autoCritCondition = String(ef.autoCritCondition).trim();
      const cm = Number(ef.critMin);
      if (String(ef.critMin || "").trim() && Number.isFinite(cm) && cm >= 16 && cm <= 20) rec.critMin = Math.round(cm);
      const bd = Number(ef.brutalDice);
      if (String(ef.brutalDice || "").trim() && Number.isFinite(bd) && bd > 0) rec.brutalDice = Math.round(bd);
      const mrf = Number(ef.maxRangeFeet);
      if (String(ef.maxRangeFeet || "").trim() && Number.isFinite(mrf) && mrf > 0) rec.maxRangeFeet = Math.round(mrf);
      const cedc = Number(ef.critExtraDiceCount);
      const ceds = Number(ef.critExtraDieSize);
      if (Number.isFinite(cedc) && cedc > 0 && Number.isFinite(ceds) && ceds > 0) {
        rec.critExtraDice = {
          diceCount: Math.round(cedc),
          dieSize: Math.round(ceds),
          ...(String(ef.critExtraDamageType || "").trim() ? { damageType: String(ef.critExtraDamageType).trim().toLowerCase() } : {})
        };
      }
      if (String(ef.note || "").trim()) rec.note = String(ef.note).trim();
      out.push(rec);
    } else if (ef.type === "rerollRule") {
      const rec = {
        ...preservedMeta,
        type: "rerollRule",
        scope: String(ef.scope || "attack"),
        trigger: String(ef.trigger || "nat1").trim() || "nat1"
      };
      if (String(ef.rerollKind || "").trim()) rec.rerollKind = String(ef.rerollKind).trim();
      const rt = Number(ef.rerollThreshold);
      if (String(ef.rerollThreshold || "").trim() && Number.isFinite(rt) && rt > 0) rec.rerollThreshold = Math.round(rt);
      const rl = Number(ef.rerollLimit);
      if (String(ef.rerollLimit || "").trim() && Number.isFinite(rl) && rl > 0) rec.rerollLimit = Math.round(rl);
      if (ef.mustUseNew) rec.mustUseNew = true;
      if (String(ef.cadence || "").trim()) rec.cadence = String(ef.cadence).trim();
      if (String(ef.condition || "").trim()) rec.condition = String(ef.condition).trim();
      if (String(ef.pillLabel || "").trim()) rec.pillLabel = String(ef.pillLabel).trim();
      if (String(ef.note || "").trim()) rec.note = String(ef.note).trim();
      out.push(rec);
    } else if (ef.type === "saveMod") {
      const rec = {
        ...preservedMeta,
        type: "saveMod",
        abilities: ef.abilities === "all" ? "all" : [String(ef.abilities || "Wisdom")],
        mode: String(ef.mode || "advantage")
      };
      const numVal = Number(ef.value);
      if (String(ef.value || "").trim() !== "" && Number.isFinite(numVal)) rec.value = Math.round(numVal);
      if (String(ef.condition || "").trim()) rec.condition = String(ef.condition).trim();
      if (String(ef.note || "").trim()) rec.note = String(ef.note).trim();
      out.push(rec);
    } else if (ef.type === "conditionalCheckMod") {
      const rec = {
        ...preservedMeta,
        type: "conditionalCheckMod",
        skills: ef.skills === "all" ? "all" : [String(ef.skills || "Perception")],
        mode: String(ef.mode || "advantage"),
        condition: String(ef.condition || "").trim() || "under the specified condition"
      };
      const numVal = Number(ef.value);
      if (String(ef.value || "").trim() !== "" && Number.isFinite(numVal)) rec.value = Math.round(numVal);
      if (String(ef.note || "").trim()) rec.note = String(ef.note).trim();
      out.push(rec);
    } else if (ef.type === "acBonus") {
      const rec = {
        ...preservedMeta,
        type: "acBonus",
        value: Number.isFinite(Number(ef.value)) ? Math.round(Number(ef.value)) : 1
      };
      if (String(ef.condition || "").trim()) rec.condition = String(ef.condition).trim();
      if (String(ef.note || "").trim()) rec.note = String(ef.note).trim();
      out.push(rec);
    } else if (ef.type === "damageReduction") {
      const amtStr = String(ef.amount || "1").trim();
      const amtNum = Number(amtStr);
      const types = String(ef.damageTypes || "kinetic").split(/[,;]/).map(s => s.trim().toLowerCase()).filter(Boolean);
      const rec = {
        ...preservedMeta,
        type: "damageReduction",
        amount: /^\d+$/.test(amtStr) && Number.isFinite(amtNum)
          ? Math.round(amtNum)
          : (/^proficiency\s*bonus$/i.test(amtStr) ? "PB" : amtStr),
        damageTypes: types.length ? types : ["kinetic"],
        minDamage: Math.max(0, Math.round(Number(ef.minDamage) || 0))
      };
      if (String(ef.condition || "").trim()) rec.condition = String(ef.condition).trim();
      if (String(ef.note || "").trim()) rec.note = String(ef.note).trim();
      out.push(rec);
    } else if (ef.type === "actionGrant") {
      const rec = {
        ...preservedMeta,
        type: "actionGrant",
        zone: SB_CREATOR_ACTION_ZONES.some(z => z.value === ef.zone) ? ef.zone : "special",
        name: String(ef.name || parentItem?.name || "Action").trim(),
        summary: String(ef.summary || parentItem?.text || "").trim()
      };
      delete rec.cost;
      _sbSerializeCombatResolution(ef, rec);
      const serCost = _sbSerializeCostDraft(ef.cost);
      if (serCost) rec.cost = serCost;
      if (String(ef.auraRadius || "").trim()) rec.auraRadius = String(ef.auraRadius).trim();
      if (String(ef.resourceId || "").trim()) rec.resourceId = String(ef.resourceId).trim();
      if (ef.sharedResource && rec.resourceId) rec.sharedResource = true;
      const primTrig = String(ef.triggerEvent || "").trim();
      if (primTrig) {
        const extra = Array.isArray(ef._extraTriggerEvents)
          ? ef._extraTriggerEvents.map(t => String(t || "").trim()).filter(t => t && t !== primTrig)
          : [];
        rec.triggerEvent = extra.length ? [primTrig, ...new Set(extra)] : primTrig;
      }
      if (ef.reactionPhase === "preDamage" || ef.reactionPhase === "damagePhase") rec.reactionPhase = ef.reactionPhase;
      if (String(ef.reactionModifierKind || "").trim()) rec.reactionModifierKind = String(ef.reactionModifierKind).trim();
      const acBonusStr = String(ef.acBonus || "").trim();
      if (acBonusStr) {
        rec.acBonus = /^-?\d+$/.test(acBonusStr) ? parseInt(acBonusStr, 10) : acBonusStr;
      }
      if (String(ef.triggerScope || "").trim()) rec.triggerScope = String(ef.triggerScope).trim();
      const dmNum = Number(ef.damageMultiplier);
      if (String(ef.damageMultiplier || "").trim() && Number.isFinite(dmNum) && dmNum > 0 && dmNum < 1) {
        rec.damageMultiplier = dmNum;
      }
      const rmNum = Number(ef.reflectMultiplier);
      if (String(ef.reflectMultiplier || "").trim() && Number.isFinite(rmNum) && rmNum > 0) {
        rec.reflectMultiplier = rmNum;
      }
      if (ef.canReflectOnZero) rec.canReflectOnZero = true;
      if (ef.singleAttack) rec.singleAttack = true;
      if (ef.autoSucceedSave) {
        rec.autoSucceedSave = true;
        if (!rec.triggerEvent) rec.triggerEvent = "onFailedSave";
        if (!rec.reactionPhase) rec.reactionPhase = "preDamage";
        if (!rec.reactionModifierKind) rec.reactionModifierKind = "saveOverride";
      }
      if (String(ef.toggleName || "").trim()) {
        rec.toggleEffect = ef._raw?.toggleEffect
          ? { ...structuredClone(ef._raw.toggleEffect), name: String(ef.toggleName).trim() }
          : { name: String(ef.toggleName).trim(), note: rec.summary || rec.name };
      }
      delete rec.contestedCheck;
      if (ef.ccEnabled) {
        const prevCC = (ef._raw?.contestedCheck && typeof ef._raw.contestedCheck === "object")
          ? structuredClone(ef._raw.contestedCheck)
          : {};
        delete prevCC.actorSkill;
        delete prevCC.actorSkillChoices;
        delete prevCC.actorAbility;
        delete prevCC.opponentSkills;
        delete prevCC.opponentAbility;
        if (ef.ccActorMode === "ability") {
          const ab = String(ef.ccActorAbility || "").trim();
          if (ab) prevCC.actorAbility = ab;
        } else {
          const sks = String(ef.ccActorSkill || "").split(/[,;]/).map(s => s.trim()).filter(Boolean);
          if (sks.length > 1) prevCC.actorSkillChoices = [...new Set(sks)];
          else if (sks.length === 1) prevCC.actorSkill = sks[0];
        }
        if (ef.ccOpponentMode === "ability") {
          const oab = String(ef.ccOpponentAbility || "").trim();
          if (oab) prevCC.opponentAbility = oab;
        } else {
          const osks = String(ef.ccOpponentSkills || "").split(/[,;]/).map(s => s.trim()).filter(Boolean);
          if (osks.length) prevCC.opponentSkills = [...new Set(osks)];
        }
        if (prevCC.actorSkill || prevCC.actorSkillChoices?.length || prevCC.actorAbility || prevCC.opponentSkills?.length || prevCC.opponentAbility) {
          rec.contestedCheck = prevCC;
        }
      }
      out.push(rec);
    } else if (ef.type === "combatTrait") {
      if (ef.kind === "extraReactionPerRound") {
        const rec = {
          ...preservedMeta,
          type: "combatTrait",
          kind: "extraReactionPerRound",
          value: Math.max(1, Math.min(5, Math.round(Number(ef.value) || 1))),
          maxPerTurn: 1,
          note: String(ef.note || parentItem?.text || "Can take an additional reaction each round (max 1 per turn).").trim()
        };
        out.push(rec);
      } else if (ef.kind === "damageThreshold") {
        out.push({
          ...preservedMeta,
          type: "combatTrait",
          kind: "damageThreshold",
          value: Math.max(1, Math.min(999, Math.round(Number(ef.value) || 10))),
          note: String(ef.note || parentItem?.text || `Ignores damage below threshold (${Math.max(1, Math.round(Number(ef.value) || 10))}).`).trim()
        });
      } else if (ef.kind === "packTactics") {
        out.push({
          ...preservedMeta,
          type: "combatTrait",
          kind: "packTactics",
          allyRadiusFeet: Math.max(5, Math.round(Number(ef.allyRadiusFeet) || 5)),
          note: String(ef.note || parentItem?.text || "Advantage on attacks when an ally is within 5 ft. of the target.").trim()
        });
      } else if (ef.kind === "chargePounce") {
        out.push({
          ...preservedMeta,
          type: "combatTrait",
          kind: "chargePounce",
          minMoveFeet: Math.max(5, Math.round(Number(ef.minMoveFeet) || 20)),
          note: String(ef.note || parentItem?.text || "Bonus effect after moving straight toward the target.").trim()
        });
      } else if (ef.kind === "evasion") {
        out.push({
          ...preservedMeta,
          type: "combatTrait",
          kind: "evasion",
          saveAbility: String(ef.saveAbility || "Dexterity"),
          onSuccessMultiplier: 0,
          onFailMultiplier: 0.5,
          note: String(ef.note || parentItem?.text || "Takes no damage on a successful save and half damage on a failed save.").trim()
        });
      } else if (["siegeMonster", "flyby", "reckless", "extraFirstRoundTurn"].includes(ef.kind)) {
        out.push({
          ...preservedMeta,
          type: "combatTrait",
          kind: ef.kind,
          note: String(ef.note || parentItem?.text || ef.kind).trim()
        });
      } else {
        const scope = SB_CREATOR_SPECIAL_REACTION_SCOPES.some(s => s.value === ef.scope) ? ef.scope : "opportunityAttack";
        const label = String(ef.label || parentItem?.name || "Special Reaction").trim();
        const id = String(ef.id || ("sb_" + sbCreatorSlug(label) + "_sr")).trim();
        const rec = {
          ...preservedMeta,
          type: "combatTrait",
          kind: "specialReactionPool",
          id,
          label,
          scope,
          count: Math.max(1, Math.min(10, Math.round(Number(ef.count) || 1))),
          cadence: ef.cadence === "everyOtherTurn" ? "everyOtherTurn" : "perRound",
          maxPerTurn: 1,
          note: String(ef.note || parentItem?.text || "Grants scoped special reactions (max 1 reaction per turn).").trim()
        };
        if (scope === "opportunityAttack") {
          rec.allowedActions = ["Opportunity Attack"];
        } else if (scope === "specificAction") {
          const acts = String(ef.allowedActions || "").split(/[,;]/).map(s => s.trim()).filter(Boolean);
          if (acts.length) rec.allowedActions = acts;
        } else if (scope === "triggerEvent") {
          const trigs = Array.isArray(ef.allowedTriggerEvents) ? ef.allowedTriggerEvents.filter(Boolean) : [];
          if (trigs.length) rec.allowedTriggerEvents = [...new Set(trigs)];
        }
        out.push(rec);
      }
    } else if (ef.type === "resourcePool") {
      const maxStr = String(ef.max || "1").trim();
      const maxNum = Number(maxStr);
      const rec = {
        ...preservedMeta,
        type: "resourcePool",
        id: String(ef.id || ("sb_" + sbCreatorSlug(ef.name || parentItem?.name || "pool"))).trim(),
        name: String(ef.name || parentItem?.name || "Resource Pool").trim(),
        max: /^\d+$/.test(maxStr) && Number.isFinite(maxNum) ? Math.max(1, Math.round(maxNum)) : (maxStr || 1),
        recharge: SB_CREATOR_RESOURCE_RECHARGES.some(r => r.value === ef.recharge) ? ef.recharge : "long"
      };
      if (String(ef.rechargeNote || "").trim()) rec.rechargeNote = String(ef.rechargeNote).trim();
      out.push(rec);
    } else if (ef.type === "hideRule") {
      const kind = SB_CREATOR_HIDE_RULE_KINDS.some(k => k.value === ef.kind) ? ef.kind : "obscurementEligibility";
      const rec = {
        ...preservedMeta,
        type: "hideRule",
        kind,
        note: String(ef.note || ef.condition || parentItem?.text || "Hide rule.").trim()
      };
      if (String(ef.condition || "").trim()) rec.condition = String(ef.condition).trim();
      if (ef.requiresZeroMove) rec.requiresZeroMove = true;
      if (ef.requiresProne) rec.requiresProne = true;
      const pen = Number(ef.perceptionPenalty);
      if (String(ef.perceptionPenalty || "").trim() && Number.isFinite(pen) && pen !== 0) {
        rec.perceptionPenalty = Math.trunc(pen);
      }
      if (ef.observerDisadvantage) rec.observerDisadvantage = true;
      if (String(ef.stealthMode || "").trim()) rec.stealthMode = String(ef.stealthMode).trim();
      if (String(ef.resourceId || "").trim()) rec.resourceId = String(ef.resourceId).trim();
      out.push(rec);

    } else if (ef.type === "contextualNote") {
      const rec = {
        ...preservedMeta,
        type: "contextualNote",
        surface: SB_CREATOR_CONTEXTUAL_SURFACES.includes(ef.surface) ? ef.surface : "defenses",
        title: String(ef.title || parentItem?.name || "Special Rule").trim(),
        text: String(ef.text || parentItem?.text || "").trim()
      };
      if (String(ef.pillLabel || "").trim()) rec.pillLabel = String(ef.pillLabel).trim();
      if (String(ef.pillTone || "").trim()) rec.pillTone = String(ef.pillTone).trim();
      delete rec.handledBy;
      const hb = String(ef.handledBy || "").trim();
      if (hb && SB_CREATOR_HANDLED_BY_SET.has(hb)) {
        rec.handledBy = hb;
      }
      out.push(rec);
    }
  }
  return out;
}

function sbCreatorFormatDurationLabel(ds) {
  if (!ds || !ds.anchor) return "";
  if (ds.anchor === "timed") {
    const v = Math.max(1, Math.round(Number(ds.value) || 1));
    const u = ds.unit || "minute";
    return `${v} ${u}${v === 1 ? "" : "s"}`;
  }
  const found = SB_CREATOR_DURATION_ANCHORS.find(a => a.value === ds.anchor);
  return found ? found.label : ds.anchor;
}

function sbCreatorSummarizeStructuredMechanics(item) {
  const chips = [];
  if (!item || typeof item !== "object") return chips;
  if (item.resolutionKind) {
    const rkLbl = SB_CREATOR_RESOLUTION_KINDS.find(r => r.value === item.resolutionKind)?.label || item.resolutionKind;
    const scLbl = item.targetScope ? (SB_CREATOR_TARGET_SCOPES.find(s => s.value === item.targetScope)?.label || item.targetScope) : "";
    chips.push(scLbl ? `${rkLbl} · ${scLbl}` : rkLbl);
  } else if (item.targetScope) {
    const scLbl = SB_CREATOR_TARGET_SCOPES.find(s => s.value === item.targetScope)?.label || item.targetScope;
    chips.push(`Scope: ${scLbl}`);
  }
  if (Array.isArray(item.standardActionIds) && item.standardActionIds.length >= 2) {
    chips.push(`Multi-Action: ${item.standardActionIds.join(" / ")}`);
  }
  if (item.aoe?.shape) chips.push(`AoE: ${item.aoe.size || 15} ft. ${item.aoe.shape}`);
  if (item.save?.ability) chips.push(`Save: ${item.save.dc ? `DC ${item.save.dc} ` : ""}${item.save.ability}`);
  if (item.damage?.formula) chips.push(`${item.damage.kind === "healing" ? "Heal" : item.damage.kind === "tempHP" ? "Temp HP" : "Dmg"}: ${item.damage.formula}${item.damage.damageType ? " " + item.damage.damageType : ""}`);
  if (Array.isArray(item.riders) && item.riders.length) chips.push(`${item.riders.length} rider${item.riders.length === 1 ? "" : "s"}`);
  if (item.onMiss && (item.onMiss.halfDamage || item.onMiss.damageFormula || item.onMiss.condition)) chips.push("On Miss");
  if (item.durationSpec?.anchor) {
    chips.push("Duration: " + sbCreatorFormatDurationLabel(item.durationSpec));
  }
  if (Array.isArray(item.turnTriggers)) {
    for (const tr of item.turnTriggers) {
      if (!tr) continue;
      const tLbl = SB_CREATOR_TRIGGER_TIMINGS.find(x => x.value === tr.timing)?.label || tr.timing;
      const kLbl = SB_CREATOR_TRIGGER_KINDS.find(x => x.value === tr.kind)?.label || tr.kind;
      chips.push(`Trigger: ${tLbl} (${tr.actor || "target"}) · ${kLbl}`);
    }
  }
  if (Array.isArray(item.effects)) {
    for (const ef of item.effects) {
      if (!ef || !ef.type) continue;
      if (ef.type === "zeroHpStopper") {
        chips.push(`0 HP Stopper (${ef.mode === "prompt" ? "Prompt" : "Auto"})`);
      } else if (ef.type === "conditionRule") {
        const cond = Array.isArray(ef.condition) ? ef.condition.join("/") : (ef.condition || "condition");
        const saveBit = ef.saveAbility ? ` · DC ${ef.saveDC || "?"} ${ef.saveAbility}` : "";
        chips.push(`Condition: ${cond} (${ef.mode || "inflict"}${saveBit})`);
      } else if (ef.type === "saveMod") {
        chips.push(`Save: ${ef.mode || "mod"} (${ef.abilities === "all" ? "all" : ef.abilities})`);
      } else if (ef.type === "conditionalCheckMod") {
        chips.push(`Skill: ${ef.mode || "mod"} (${ef.skills === "all" ? "all" : ef.skills})`);
      } else if (ef.type === "acBonus") {
        chips.push(`AC ${sbCreatorSigned(ef.value || 0)}`);
      } else if (ef.type === "damageReduction") {
        chips.push(`DR ${/^pb$/i.test(String(ef.amount || "").trim()) ? "Proficiency Bonus" : (ef.amount || 0)}`);
      } else if (ef.type === "defense") {
        chips.push(`${ef.kind || "resistance"}: ${ef.damageType || "kinetic"}${ef.sourceFilter && ef.sourceFilter !== "any" ? " (" + ef.sourceFilter + ")" : ""}`);
      } else if (ef.type === "passiveRetaliation") {
        chips.push(`Retaliation: ${ef.trigger || "meleeHit"}${ef.damageFormula ? " · " + ef.damageFormula : ""}${ef.reflectMultiplier ? " · " + ef.reflectMultiplier + "×" : ""}`);
      } else if (ef.type === "attackDamageMod") {
        const admBits = [ef.scope || "melee"];
        if (ef.maximizeDamage) admBits.push("Max Dmg");
        if (ef.autoHit === "missToHit") admBits.push("Miss→Hit");
        else if (ef.autoHit === "true" || ef.autoHit === true) admBits.push("Auto-Hit");
        if (ef.damageMultiplier) admBits.push(`${ef.damageMultiplier}×`);
        if (ef.alsoAppliesToPowers) admBits.push("+Powers");
        if (ef.onMissHalfDamage || ef.onMissFormula) admBits.push("On Miss");
        if (ef.when && (ef.when.targetHpBelowMax || ef.when.targetHpHalfOrLess || ef.when.selfHpHalfOrLess || ef.when.targetConditions || ef.when.targetCreatureTypes)) {
          admBits.push("Conditional");
        }
        chips.push(`Attack Mod: ${admBits.join(" · ")}`);
      } else if (ef.type === "doubleRollTrigger") {
        const drtModeLbl = SB_CREATOR_DOUBLE_ROLL_MODES.find(m => m.value === ef.mode)?.label || ef.mode || "advDoubleHit";
        const drtDmgLbl = ef.damageRollMode === "pmax" ? " · Dmg Adv" : (ef.damageRollMode === "pmin" ? " · Dmg Disadv" : (ef.damageRollMode === "normal" ? " · Dmg Normal" : ""));
        chips.push(`Double-Roll: ${drtModeLbl}${drtDmgLbl}${ef.condition ? " · " + ef.condition : ""}`);
      } else if (ef.type === "critMod") {
        chips.push(`Crit: ${ef.autoCritCondition ? "Auto (" + ef.autoCritCondition + ")" : (ef.critMin ? ef.critMin + "–20" : "Mod")}`);
      } else if (ef.type === "rerollRule") {
        chips.push(`Reroll: ${ef.rerollKind || "dieThreshold"} (${ef.scope || "attack"})`);
      } else if (ef.type === "actionGrant") {
        const bits = [ef.zone || "special"];
        if (ef.resolutionKind) bits.push(ef.resolutionKind);
        if (ef.targetScope) bits.push(SB_CREATOR_TARGET_SCOPES.find(s => s.value === ef.targetScope)?.label || ef.targetScope);
        if (ef.autoSucceedSave) bits.push("Auto-Succeed Save");
        else if (ef.triggerEvent) bits.push(ef.triggerEvent);
        if (ef.reactionPhase) bits.push(ef.reactionPhase === "preDamage" ? "Step 1" : "Step 2");
        if (ef.cost?.pool) bits.push(`Cost: ${ef.cost.amount || 1} ${ef.cost.pool}`);
        if (ef.reflectMultiplier) bits.push(`Reflect ${ef.reflectMultiplier}×`);
        if (ef.sharedResource && ef.resourceId) bits.push("Shared pool");
        if (ef.contestedCheck && typeof ef.contestedCheck === "object") {
          const cc = ef.contestedCheck;
          const aTxt = Array.isArray(cc.actorSkillChoices) && cc.actorSkillChoices.length
            ? cc.actorSkillChoices.join(" or ")
            : (cc.actorSkill || cc.actorAbility || "");
          const oTxt = Array.isArray(cc.opponentSkills) && cc.opponentSkills.length
            ? cc.opponentSkills.join(" or ")
            : (cc.opponentAbility || "");
          if (aTxt || oTxt) bits.push(`Contest: ${aTxt || "?"} vs ${oTxt || "?"}`);
        }
        chips.push(`Grant: ${bits.join(" · ")}`);
      } else if (ef.type === "combatTrait") {
        if (ef.kind === "extraReactionPerRound") {
          chips.push(`+${ef.value || 1} Reaction / Round`);
        } else if (ef.kind === "specialReactionPool") {
          const scLbl = SB_CREATOR_SPECIAL_REACTION_SCOPES.find(s => s.value === ef.scope)?.label || "Opportunity Attacks";
          chips.push(`Special Reactions: ${ef.count || 1} (${scLbl})`);
        } else if (ef.kind === "damageThreshold") {
          chips.push(`Damage Threshold ${ef.value || 10}`);
        } else {
          const kLbl = SB_CREATOR_COMBAT_TRAIT_KINDS.find(k => k.value === ef.kind)?.label || ef.kind || "trait";
          chips.push(`Trait: ${kLbl}`);
        }
      } else if (ef.type === "hideRule") {
        const hk = SB_CREATOR_HIDE_RULE_KINDS.find(k => k.value === ef.kind)?.label || ef.kind || "Hide Rule";
        const penNum = Number(ef.perceptionPenalty); const penFmt = Number.isFinite(penNum) && penNum < 0 ? "\u2212" + Math.abs(penNum) : ef.perceptionPenalty; const penStr = ef.perceptionPenalty ? ` (${penFmt} Perception)` : (ef.stealthMode ? ` (${ef.stealthMode})` : "");
        chips.push(`Hide: ${hk}${penStr}`);
      } else if (ef.type === "resourcePool") {
        chips.push(`Pool: ${ef.name || ef.id || "resource"} (${ef.max || 1})`);
      } else if (ef.type === "contextualNote") {
        chips.push(`Note: ${ef.surface || "defenses"}${ef.pillLabel ? " · " + ef.pillLabel : ""}`);
      } else {
        chips.push(`Effect: ${ef.type}`);
      }
    }
  }
  return chips;
}

function _sbCountStructuredMechanics(item) {
  if (!item || typeof item !== "object") return 0;
  return (item.resolutionKind ? 1 : 0)
    + (item.aoe?.shape ? 1 : 0)
    + (item.save?.ability ? 1 : 0)
    + (item.damage?.formula ? 1 : 0)
    + (Array.isArray(item.riders) ? item.riders.length : 0)
    + (item.onMiss && (item.onMiss.halfDamage || item.onMiss.damageFormula || item.onMiss.condition) ? 1 : 0)
    + (item.durationSpec?.anchor ? 1 : 0)
    + (Array.isArray(item.turnTriggers) ? item.turnTriggers.length : 0)
    + (Array.isArray(item.effects) ? item.effects.length : 0);
}

function _sbHydrateTraitItem(tr) {
  const cadence = tr.rechargeMin ? "recharge"
    : (tr.usesPerDay ? "perDay" : (tr.cadence || "unlimited"));
  const uses = tr.usesPerDay || tr.uses || 1;
  const rechargeMin = tr.rechargeMin || 5;
  return {
    name: String(tr.name || ""),
    text: String(tr.text || ""),
    cadence,
    uses: Number.isInteger(uses) && uses > 0 ? uses : 1,
    rechargeMin: Number.isInteger(rechargeMin) && rechargeMin >= 2 && rechargeMin <= 6 ? rechargeMin : 5,
    reactionKind: String(tr.reactionKind || ""),
    durationSpec: _sbHydrateDurationSpec(tr.durationSpec),
    turnTriggers: _sbHydrateTurnTriggers(tr.turnTriggers),
    effects: _sbHydrateEffects(tr.effects),
    _showMechanics: false,
    _newEffectType: "zeroHpStopper",
    _raw: structuredClone(tr),
    _edited: false
  };
}

function _sbCanonicalTraitLimResourceId(name, idx = 0) {
  if (typeof statblockItemKey === "function") {
    return "statblock:lim:" + statblockItemKey("trait", name, idx);
  }
  const slug = String(name || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  return `statblock:lim:trait:${slug || idx}:${idx}`;
}

function _sbSyncTraitLimResourceIds(entry, traitIdx = 0) {
  if (!entry || !Array.isArray(entry.effects) || !entry.effects.length) return entry;
  const hasOwnPool = entry.effects.some(ef => ef && ef.type === "resourcePool" && ef.id);
  if (hasOwnPool) return entry;
  const hasLimUses = (Number.isInteger(entry.usesPerDay) && entry.usesPerDay > 0)
    || (Number.isInteger(entry.uses) && entry.uses > 0)
    || entry.cadence === "oncePerShortRest"
    || entry.cadence === "oncePerLongRest";
  if (!hasLimUses) return entry;
  const canonicalId = _sbCanonicalTraitLimResourceId(entry.name, traitIdx);
  for (const ef of entry.effects) {
    if (!ef || ef.type !== "actionGrant" || ef.sharedResource) continue;
    const rid = String(ef.resourceId || "").trim();
    if (rid.startsWith("statblock:lim:trait:") || (!rid && ef.autoSucceedSave)) {
      ef.resourceId = canonicalId;
    }
  }
  return entry;
}

function _sbSerializeTraitItem(tr, traitIdx = 0) {
  if (!tr._edited && tr._raw) return _sbSyncTraitLimResourceIds(structuredClone(tr._raw), traitIdx);
  const entry = {
    name: String(tr.name || "").trim(),
    text: String(tr.text || "").trim()
  };
  if (tr.reactionKind && SB_CREATOR_ALL_REACTION_KINDS.includes(tr.reactionKind)) {
    entry.reactionKind = tr.reactionKind;
  }
  if (tr.cadence === "recharge") {
    entry.cadence = "recharge";
    entry.rechargeMin = Math.max(2, Math.min(6, Math.round(Number(tr.rechargeMin) || 5)));
  } else if (tr.cadence === "perDay") {
    entry.cadence = "perDay";
    entry.usesPerDay = Math.max(1, Math.min(20, Math.round(Number(tr.uses) || 1)));
  } else if (tr.cadence === "oncePerShortRest" || tr.cadence === "oncePerLongRest") {
    entry.cadence = tr.cadence;
    entry.uses = Math.max(1, Math.min(20, Math.round(Number(tr.uses) || 1)));
  } else if (tr.cadence === "oncePerTurn" || tr.cadence === "oncePerRound") {
    entry.cadence = tr.cadence;
  }
  const ds = _sbSerializeDurationSpec(tr.durationSpec);
  if (ds) entry.durationSpec = ds;
  const triggers = _sbSerializeTurnTriggers(tr.turnTriggers);
  if (triggers.length) entry.turnTriggers = triggers;
  const effs = _sbSerializeEffects(tr.effects, entry);
  if (effs.length) entry.effects = effs;
  return _sbSyncTraitLimResourceIds(entry, traitIdx);
}

function _sbHydrateLegendaryAction(la) {
  const cadence = la.rechargeMin ? "recharge"
    : (la.usesPerDay ? "perDay" : (la.cadence || "unlimited"));
  const uses = la.usesPerDay || la.uses || 1;
  const rechargeMin = la.rechargeMin || 5;
  return {
    name: String(la.name || ""),
    cost: Math.max(1, Math.min(3, Number(la.cost) || 1)),
    reactionKind: "legendary",
    cadence,
    uses: Number.isInteger(uses) && uses > 0 ? uses : 1,
    rechargeMin: Number.isInteger(rechargeMin) && rechargeMin >= 2 && rechargeMin <= 6 ? rechargeMin : 5,
    ..._sbHydrateCombatResolution(la),
    durationSpec: _sbHydrateDurationSpec(la.durationSpec),
    turnTriggers: _sbHydrateTurnTriggers(la.turnTriggers),
    effects: _sbHydrateEffects(la.effects),
    text: String(la.text || ""),
    _showMechanics: false,
    _newEffectType: "conditionRule",
    _raw: structuredClone(la),
    _edited: false
  };
}

function _sbSerializeLegendaryAction(la) {
  if (!la._edited && la._raw) return structuredClone(la._raw);
  const entry = {
    name: String(la.name || "").trim(),
    cost: Math.max(1, Math.min(3, Math.round(Number(la.cost) || 1))),
    reactionKind: "legendary",
    text: String(la.text || "").trim()
  };
  if (la.cadence === "recharge") {
    entry.cadence = "recharge";
    entry.rechargeMin = Math.max(2, Math.min(6, Math.round(Number(la.rechargeMin) || 5)));
  } else if (la.cadence === "perDay") {
    entry.cadence = "perDay";
    entry.usesPerDay = Math.max(1, Math.min(20, Math.round(Number(la.uses) || 1)));
  } else if (la.cadence === "oncePerShortRest" || la.cadence === "oncePerLongRest") {
    entry.cadence = la.cadence;
    entry.uses = Math.max(1, Math.min(20, Math.round(Number(la.uses) || 1)));
  } else if (la.cadence === "oncePerTurn" || la.cadence === "oncePerRound") {
    entry.cadence = la.cadence;
  }
  _sbSerializeCombatResolution(la, entry);
  const ds = _sbSerializeDurationSpec(la.durationSpec);
  if (ds) entry.durationSpec = ds;
  const triggers = _sbSerializeTurnTriggers(la.turnTriggers);
  if (triggers.length) entry.turnTriggers = triggers;
  const effs = _sbSerializeEffects(la.effects, entry);
  if (effs.length) entry.effects = effs;
  return entry;
}

function _sbHydrateLairAction(la) {
  const cadence = la.rechargeMin ? "recharge"
    : (la.usesPerDay ? "perDay" : (la.cadence || "oncePerRound"));
  const uses = la.usesPerDay || la.uses || 1;
  const rechargeMin = la.rechargeMin || 5;
  return {
    name: String(la.name || ""),
    reactionKind: "lair",
    cadence,
    uses: Number.isInteger(uses) && uses > 0 ? uses : 1,
    rechargeMin: Number.isInteger(rechargeMin) && rechargeMin >= 2 && rechargeMin <= 6 ? rechargeMin : 5,
    ..._sbHydrateCombatResolution(la),
    durationSpec: _sbHydrateDurationSpec(la.durationSpec),
    turnTriggers: _sbHydrateTurnTriggers(la.turnTriggers),
    effects: _sbHydrateEffects(la.effects),
    text: String(la.text || ""),
    _showMechanics: false,
    _newEffectType: "conditionRule",
    _raw: structuredClone(la),
    _edited: false
  };
}

function _sbSerializeLairAction(la) {
  if (!la._edited && la._raw) return structuredClone(la._raw);
  const entry = {
    ...(String(la.name || "").trim() ? { name: String(la.name).trim() } : {}),
    reactionKind: "lair",
    text: String(la.text || "").trim()
  };
  if (la.cadence === "recharge") {
    entry.cadence = "recharge";
    entry.rechargeMin = Math.max(2, Math.min(6, Math.round(Number(la.rechargeMin) || 5)));
  } else if (la.cadence === "perDay") {
    entry.cadence = "perDay";
    entry.usesPerDay = Math.max(1, Math.min(20, Math.round(Number(la.uses) || 1)));
  } else if (la.cadence === "oncePerShortRest" || la.cadence === "oncePerLongRest") {
    entry.cadence = la.cadence;
    entry.uses = Math.max(1, Math.min(20, Math.round(Number(la.uses) || 1)));
  } else if (la.cadence === "oncePerTurn" || la.cadence === "oncePerRound") {
    entry.cadence = la.cadence;
  }
  _sbSerializeCombatResolution(la, entry);
  const ds = _sbSerializeDurationSpec(la.durationSpec);
  if (ds) entry.durationSpec = ds;
  const triggers = _sbSerializeTurnTriggers(la.turnTriggers);
  if (triggers.length) entry.turnTriggers = triggers;
  const effs = _sbSerializeEffects(la.effects, entry);
  if (effs.length) entry.effects = effs;
  return entry;
}

function _sbDefaultMultiattackStep(defaultActionName = "") {
  if (defaultActionName) {
    return { targetKind: "actionName", actionName: defaultActionName, actionNames: [], category: "melee", count: 1, optional: false, conditional: "" };
  }
  return { targetKind: "category", actionName: "", actionNames: [], category: "melee", count: 2, optional: false, conditional: "" };
}

function _sbDefaultMultiattackMode(idx = 0, defaultActionName = "") {
  return {
    id: `mode_${idx + 1}`,
    label: idx === 0 ? "Primary Routine" : `Routine ${idx + 1}`,
    steps: [_sbDefaultMultiattackStep(defaultActionName)]
  };
}

function _sbHydrateMultiattackSpec(rawSpec) {
  if (!rawSpec || !Array.isArray(rawSpec.modes) || !rawSpec.modes.length) return [];
  return rawSpec.modes.map((m, idx) => ({
    id: String(m?.id || `mode_${idx + 1}`),
    label: String(m?.label || `Routine ${idx + 1}`),
    steps: Array.isArray(m?.steps) && m.steps.length
      ? m.steps.map(st => {
        const hasNames = Array.isArray(st?.actionNames) && st.actionNames.length > 0;
        const hasName = !hasNames && Boolean(String(st?.actionName || "").trim());
        const targetKind = hasNames ? "actionNames" : (hasName ? "actionName" : "category");
        return {
          targetKind,
          actionName: hasName ? String(st.actionName).trim() : "",
          actionNames: hasNames ? st.actionNames.map(s => String(s || "").trim()).filter(Boolean) : [],
          category: String(st?.category || "melee"),
          count: Number.isFinite(Number(st?.count)) ? Math.max(1, Math.min(10, Math.round(Number(st.count)))) : 1,
          optional: Boolean(st?.optional),
          conditional: String(st?.conditional || "")
        };
      })
      : [_sbDefaultMultiattackStep()]
  }));
}

function _sbSerializeMultiattackSpec(modes) {
  if (!Array.isArray(modes) || !modes.length) return null;
  const outModes = [];
  modes.forEach((m, idx) => {
    if (!m || !Array.isArray(m.steps)) return;
    const stepsOut = [];
    for (const st of m.steps) {
      if (!st) continue;
      const count = Math.max(1, Math.min(10, Math.round(Number(st.count) || 1)));
      const rec = { count };
      if (st.targetKind === "actionName" && String(st.actionName || "").trim()) {
        rec.actionName = String(st.actionName).trim();
      } else if (st.targetKind === "actionNames" && Array.isArray(st.actionNames) && st.actionNames.length) {
        const cleaned = [...new Set(st.actionNames.map(s => String(s || "").trim()).filter(Boolean))];
        if (cleaned.length === 1) rec.actionName = cleaned[0];
        else if (cleaned.length > 1) rec.actionNames = cleaned;
        else rec.category = "anyAttack";
      } else {
        rec.category = SB_CREATOR_MULTIATTACK_CATEGORIES.some(c => c.value === st.category) ? st.category : "melee";
      }
      if (st.optional) rec.optional = true;
      if (String(st.conditional || "").trim()) rec.conditional = String(st.conditional).trim();
      stepsOut.push(rec);
    }
    if (!stepsOut.length) return;
    const label = String(m.label || "").trim() || `Routine ${idx + 1}`;
    const id = String(m.id || sbCreatorSlug(label) || `mode_${idx + 1}`).trim();
    outModes.push({ id, label, steps: stepsOut });
  });
  return outModes.length ? { modes: outModes } : null;
}

function _sbHydrateActionItem(item, defaultReactionKind = "") {
  const cadence = item.rechargeMin ? "recharge"
    : (item.usesPerDay ? "perDay" : (item.cadence || "unlimited"));
  const uses = item.usesPerDay || item.uses || 1;
  const rechargeMin = item.rechargeMin || 5;
  const hasAttack = Boolean(item.attack && typeof item.attack === "object");
  const atk = hasAttack ? {
    kind: item.attack.kind || "meleeWeapon",
    toHit: Number.isFinite(Number(item.attack.toHit)) ? Math.round(Number(item.attack.toHit)) : 0,
    reach: String(item.attack.reach || ""),
    range: String(item.attack.range || ""),
    target: String(item.attack.target || "one target"),
    hits: Array.isArray(item.attack.hits) && item.attack.hits.length
      ? item.attack.hits.map(h => ({
        average: Number.isFinite(Number(h.average)) ? Math.round(Number(h.average)) : sbCreatorComputeDiceAverage(h.formula),
        formula: String(h.formula || ""),
        damageType: String(h.damageType || "energy").toLowerCase()
      }))
      : [{ average: 5, formula: "1d6 + 2", damageType: "energy" }],
    modes: _sbHydrateAttackModes(item.attack.modes),
    versatileHits: Array.isArray(item.attack.versatileHits) ? structuredClone(item.attack.versatileHits) : []
  } : {
    kind: "meleeWeapon",
    toHit: 4,
    reach: "5 ft.",
    range: "",
    target: "one target",
    hits: [{ average: 6, formula: "1d8 + 2", damageType: "energy" }],
    modes: [],
    versatileHits: []
  };
  const hydratedMaModes = _sbHydrateMultiattackSpec(item.multiattackSpec);
  const resMeta = _sbHydrateCombatResolution(item);
  return {
    name: String(item.name || ""),
    text: String(item.text || ""),
    isMultiattack: Boolean(item.isMultiattack),
    multiattackMode: hydratedMaModes.length ? "structured" : "flat",
    attackCount: Number.isFinite(Number(item.attackCount)) && Number(item.attackCount) >= 2 ? Math.min(10, Math.round(Number(item.attackCount))) : 2,
    multiattackModes: hydratedMaModes,
    cadence,
    uses: Number.isInteger(uses) && uses > 0 ? uses : 1,
    rechargeMin: Number.isInteger(rechargeMin) && rechargeMin >= 2 && rechargeMin <= 6 ? rechargeMin : 5,
    reactionKind: item.reactionKind || defaultReactionKind,
    hasAttack,
    attack: atk,
    saveDC: resMeta.save.dc,
    saveAbility: resMeta.save.ability,
    ...resMeta,
    durationSpec: _sbHydrateDurationSpec(item.durationSpec),
    turnTriggers: _sbHydrateTurnTriggers(item.turnTriggers),
    effects: _sbHydrateEffects(item.effects),
    _showMechanics: false,
    _newEffectType: defaultReactionKind ? "acBonus" : "conditionRule",
    _raw: structuredClone(item),
    _edited: false
  };
}

function _sbHydrateCastingBlock(blk, scores, pb) {
  const kind = blk.kind === "tech" ? "tech" : "force";
  const innate = Boolean(blk.innate);
  const ability = blk.ability || (kind === "tech" ? "Intelligence" : "Wisdom");
  const mod = sbCreatorAbilityMod(scores?.[ability] ?? 10);
  const autoDC = 8 + pb + mod;
  const autoAtk = pb + mod;
  const saveDC = Number.isFinite(Number(blk.saveDC)) ? Math.round(Number(blk.saveDC)) : autoDC;
  const attackBonus = Number.isFinite(Number(blk.attackBonus)) ? Math.round(Number(blk.attackBonus)) : autoAtk;
  return {
    kind,
    innate,
    casterLevel: Number.isFinite(Number(blk.casterLevel)) ? Math.round(Number(blk.casterLevel)) : (innate ? 0 : 1),
    ability,
    manualDC: Number.isFinite(Number(blk.saveDC)) && saveDC !== autoDC,
    saveDC,
    manualAttack: Number.isFinite(Number(blk.attackBonus)) && attackBonus !== autoAtk,
    attackBonus,
    points: Number.isFinite(Number(blk.points)) ? Math.round(Number(blk.points)) : (innate ? 0 : 8),
    maxPowerLevel: Number.isFinite(Number(blk.maxPowerLevel)) ? Math.round(Number(blk.maxPowerLevel)) : 0,
    note: String(blk.note || "").trim().replace(/^(?:Innate\s+)?(?:Force|Tech)[- ]?casting\.\s*/i, ""),
    powers: Array.isArray(blk.powers) ? blk.powers.map(t => ({
      tier: String(t.tier || "At will"),
      ...(Number.isFinite(Number(t.level)) ? { level: Number(t.level) } : {}),
      ...(Number.isFinite(Number(t.perDay)) ? { perDay: Number(t.perDay) } : {}),
      list: Array.isArray(t.list) ? t.list.map(_sbCanonicalPowerName).filter(Boolean) : []
    })) : [],
    _pickerSearch: "",
    _pickerLevel: "all",
    _pickerAlignment: "all",
    _innateTier: "At will",
    _noteEdited: false,
    _raw: structuredClone(blk),
    _edited: false
  };
}

function _sbSerializeActionItem(item, opts = {}) {
  if (!item._edited && item._raw) {
    return structuredClone(item._raw);
  }
  const entry = {
    name: String(item.name || "").trim(),
    text: String(item.text || "").trim() || (item.hasAttack ? sbCreatorComposeAttackText(item) : "")
  };
  if (opts.allowMultiattack && item.isMultiattack) {
    entry.isMultiattack = true;
    if (item.multiattackMode === "structured") {
      const spec = _sbSerializeMultiattackSpec(item.multiattackModes);
      if (spec) {
        entry.multiattackSpec = spec;
        const maxSteps = Math.max(...spec.modes.map(m => m.steps.reduce((acc, s) => acc + (Number(s.count) || 1), 0)));
        if (maxSteps >= 2) entry.attackCount = maxSteps;
      } else {
        entry.attackCount = Math.max(2, Math.min(10, Math.round(Number(item.attackCount) || 2)));
      }
    } else {
      entry.attackCount = Math.max(2, Math.min(10, Math.round(Number(item.attackCount) || 2)));
    }
  }
  if (opts.reactionKind) entry.reactionKind = item.reactionKind || opts.reactionKind;
  if (item.cadence === "recharge") {
    entry.cadence = "recharge";
    entry.rechargeMin = Math.max(2, Math.min(6, Math.round(Number(item.rechargeMin) || 5)));
  } else if (item.cadence === "perDay") {
    entry.cadence = "perDay";
    entry.usesPerDay = Math.max(1, Math.min(20, Math.round(Number(item.uses) || 1)));
  } else if (item.cadence === "oncePerShortRest" || item.cadence === "oncePerLongRest") {
    entry.cadence = item.cadence;
    entry.uses = Math.max(1, Math.min(20, Math.round(Number(item.uses) || 1)));
  } else if (item.cadence === "oncePerTurn" || item.cadence === "oncePerRound") {
    entry.cadence = item.cadence;
  }
  if (opts.allowAttack && item.hasAttack && item.attack) {
    const a = item.attack;
    const hits = (Array.isArray(a.hits) ? a.hits : [])
      .filter(h => String(h?.formula || "").trim() || Number(h?.average) > 0)
      .map(h => {
        const form = sbCreatorNormalizeFormulaData(h.formula);
        const avg = Number.isFinite(Number(h.average)) && Number(h.average) > 0
          ? Math.round(Number(h.average))
          : sbCreatorComputeDiceAverage(form);
        return {
          average: avg,
          formula: form || String(avg),
          damageType: String(h.damageType || "").trim().toLowerCase() || null
        };
      });
    const atkOut = {
      kind: a.kind || "meleeWeapon",
      toHit: Number.isFinite(Number(a.toHit)) ? Math.round(Number(a.toHit)) : 0
    };
    if (String(a.reach || "").trim()) atkOut.reach = String(a.reach).trim();
    if (String(a.range || "").trim()) atkOut.range = String(a.range).trim();
    if (String(a.target || "").trim()) atkOut.target = String(a.target).trim();
    if (hits.length) atkOut.hits = hits;
    const serModes = _sbSerializeAttackModes(a.modes);
    if (serModes.length) atkOut.modes = serModes;
    if (Array.isArray(a.versatileHits) && a.versatileHits.length) atkOut.versatileHits = structuredClone(a.versatileHits);
    entry.attack = atkOut;
  }
  _sbSerializeCombatResolution(item, entry);
  const ds = _sbSerializeDurationSpec(item.durationSpec);
  if (ds) entry.durationSpec = ds;
  const triggers = _sbSerializeTurnTriggers(item.turnTriggers);
  if (triggers.length) entry.turnTriggers = triggers;
  const effs = _sbSerializeEffects(item.effects, entry);
  if (effs.length) entry.effects = effs;
  return entry;
}

function normalizeStatblockParserWarnings(warnings) {
  if (!Array.isArray(warnings)) return [];
  const out = [];
  const seen = new Set();
  for (const w of warnings) {
    const text = String(w || "").trim();
    if (!text) continue;
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(text);
  }
  return out;
}

function createStatblockCreatorDraft(existingStatblock = null, opts = {}) {
  if (!existingStatblock || typeof existingStatblock !== "object") {
    const defaultHp = sbCreatorComputeHitDice("Medium", 4, 10, 8);
    return {
      mode: "create",
      tab: "identity",
      id: "",
      name: "",
      source: "Homebrew",
      encounterForm: "Humanoids",
      functionalFamily: "Homebrew",
      subFamily: "Custom",
      size: "Medium",
      creatureType: "humanoid",
      subtype: "",
      alignment: "unaligned",
      cr: "1",
      crMissing: false,
      crInferredFromLevel: null,
      manualXp: false,
      xp: 200,
      manualPb: false,
      proficiencyBonus: 2,
      acValue: 12,
      acSource: "",
      hpAverage: defaultHp.average,
      hpFormula: defaultHp.formula,
      hpDiceCount: defaultHp.count,
      hpDieSize: defaultHp.die,
      hpAutoSync: true,
      usesDeathSaves: false,
      speed: { walk: 30, climb: 0, swim: 0, fly: 0, hover: false, burrow: 0, crawl: 0 },
      scores: { Strength: 10, Dexterity: 10, Constitution: 10, Intelligence: 10, Wisdom: 10, Charisma: 10 },
      saves: {},
      skills: {},
      damageVulnerabilities: [],
      damageVulnerabilitiesCustom: "",
      damageResistances: [],
      damageResistancesCustom: "",
      damageImmunities: [],
      damageImmunitiesCustom: "",
      conditionImmunities: [],
      conditionImmunitiesCustom: "",
      senses: { blindsight: 0, darkvision: 0, tremorsense: 0, truesight: 0, telepathy: 0, passivePerceptionOverride: "", notes: "" },
      languages: ["Galactic Basic"],
      traits: [],
      actions: [],
      bonusActions: [],
      reactions: [],
      legendary: {
        enabled: false,
        count: 3,
        intro: "",
        actions: [],
        _raw: null,
        _edited: false
      },
      lair: {
        enabled: false,
        initiativeCount: 20,
        crInLairNote: "",
        intro: "",
        actions: [],
        regionalEffects: [],
        fadeNote: "",
        _raw: null,
        _edited: false
      },
      casting: [],
      sharedPools: [],
      qualifiedDefenses: [],
      notes: "",
      _taxonomyEdited: false,
      _crBaselineCr: "1",
      _crScaleRevert: null,
      _preserved: null
    };
  }

  const sb = existingStatblock;
  const crMeta = sbCreatorCrMeta(sb.cr ?? "0");
  const pb = Number.isInteger(sb.proficiencyBonus) ? sb.proficiencyBonus : crMeta.proficiencyBonus;
  const xp = Number.isInteger(sb.xp) ? sb.xp : crMeta.xp;
  const manualPb = pb !== crMeta.proficiencyBonus;
  const manualXp = xp !== crMeta.xp;

  const scores = {};
  for (const { key } of SB_CREATOR_ABILITIES) {
    const v = Number(sb.scores?.[key]);
    scores[key] = Number.isFinite(v) && v >= 1 ? Math.min(30, Math.round(v)) : 10;
  }

  const size = SB_CREATOR_SIZES.includes(sb.size) ? sb.size : "Medium";
  const parsedHd = sbCreatorParseHitDiceFormula(sb.hp?.formula, size);
  const hpAvg = Math.max(1, Number(sb.hp?.average) || 10);
  const hpFormula = String(sb.hp?.formula || "").trim();

  const saves = {};
  if (sb.saves && typeof sb.saves === "object") {
    for (const { key } of SB_CREATOR_ABILITIES) {
      if (Number.isFinite(sb.saves[key])) {
        const val = Math.round(sb.saves[key]);
        const profExpected = sbCreatorAbilityMod(scores[key]) + pb;
        saves[key] = val === profExpected
          ? { mode: "proficient", custom: val }
          : { mode: "custom", custom: val };
      }
    }
  }

  const skills = {};
  if (sb.skills && typeof sb.skills === "object") {
    for (const sk of SB_CREATOR_SKILLS) {
      if (Number.isFinite(sb.skills[sk.name])) {
        const val = Math.round(sb.skills[sk.name]);
        const mod = sbCreatorAbilityMod(scores[sk.ability]);
        if (val === mod + pb) skills[sk.name] = { mode: "proficient", custom: val };
        else if (val === mod + pb * 2) skills[sk.name] = { mode: "expertise", custom: val };
        else skills[sk.name] = { mode: "custom", custom: val };
      }
    }
  }

  const vuln = _sbSplitDefenses(sb.damageVulnerabilities, SB_CREATOR_DAMAGE_TYPES);
  const res = _sbSplitDefenses(sb.damageResistances, SB_CREATOR_DAMAGE_TYPES);
  const imm = _sbSplitDefenses(sb.damageImmunities, SB_CREATOR_DAMAGE_TYPES);
  const condImm = _sbSplitDefenses(sb.conditionImmunities, SB_CREATOR_CONDITIONS);

  const percExpected = 10 + (skills.Perception
    ? sbCreatorComputeSkillBonus("Perception", skills.Perception, scores, pb)
    : sbCreatorAbilityMod(scores.Wisdom));
  const rawPp = Number.isFinite(sb.senses?.passivePerception) ? Math.round(sb.senses.passivePerception) : null;
  const ppOverride = (rawPp !== null && rawPp !== percExpected) ? String(rawPp) : "";

  const traits = Array.isArray(sb.traits) ? sb.traits.map(tr => _sbHydrateTraitItem(tr)) : [];

  const actions = Array.isArray(sb.actions) ? sb.actions.map(a => _sbHydrateActionItem(a)) : [];
  const bonusActions = Array.isArray(sb.bonusActions) ? sb.bonusActions.map(a => _sbHydrateActionItem(a)) : [];
  const reactions = Array.isArray(sb.reactions) ? sb.reactions.map(a => _sbHydrateActionItem(a, "standard")) : [];
  const casting = Array.isArray(sb.casting) ? sb.casting.map(c => _sbHydrateCastingBlock(c, scores, pb)) : [];

  const legendary = sb.legendary ? {
    enabled: true,
    count: Math.max(1, Math.min(10, Number(sb.legendary.count) || 3)),
    intro: String(sb.legendary.intro || ""),
    actions: Array.isArray(sb.legendary.actions) ? sb.legendary.actions.map(la => _sbHydrateLegendaryAction(la)) : [],
    _raw: structuredClone(sb.legendary),
    _edited: false
  } : {
    enabled: false, count: 3, intro: "", actions: [], _raw: null, _edited: false
  };

  const lair = sb.lair ? {
    enabled: true,
    initiativeCount: Math.max(1, Math.min(30, Number(sb.lair.initiativeCount) || 20)),
    crInLairNote: String(sb.lair.crInLairNote || ""),
    intro: String(sb.lair.intro || ""),
    actions: Array.isArray(sb.lair.actions) ? sb.lair.actions.map(la => _sbHydrateLairAction(la)) : [],
    regionalEffects: Array.isArray(sb.lair.regionalEffects) ? [...sb.lair.regionalEffects] : [],
    fadeNote: String(sb.lair.fadeNote || ""),
    _raw: structuredClone(sb.lair),
    _edited: false
  } : {
    enabled: false, initiativeCount: 20, crInLairNote: "", intro: "", actions: [], regionalEffects: [], fadeNote: "", _raw: null, _edited: false
  };

  const rawTopEffects = Array.isArray(sb.effects) ? sb.effects : [];
  const sharedPools = rawTopEffects
    .filter(e => e && e.type === "resourcePool")
    .map(e => ({
      id: String(e.id || ("sb_" + sbCreatorSlug(e.name || "pool"))),
      name: String(e.name || "Shared Pool"),
      max: e.max !== undefined && e.max !== null ? String(e.max) : "1",
      recharge: SB_CREATOR_RESOURCE_RECHARGES.some(r => r.value === e.recharge) ? e.recharge : "long",
      rechargeNote: String(e.rechargeNote || ""),
      _raw: structuredClone(e),
      _edited: false
    }));
  const qualifiedDefenses = rawTopEffects
    .filter(e => e && e.type === "defense")
    .map(e => ({
      kind: ["resistance", "immunity", "vulnerability"].includes(e.kind) ? e.kind : "resistance",
      damageType: String(e.damageType || "kinetic").toLowerCase(),
      sourceFilter: String(e.sourceFilter || "any"),
      bypass: Array.isArray(e.bypass) ? e.bypass.map(b => String(b || "").trim()).filter(Boolean) : [],
      condition: String(e.condition || ""),
      _raw: structuredClone(e),
      _edited: false
    }));
  const otherTopEffects = rawTopEffects.filter(e => e && e.type !== "resourcePool" && e.type !== "defense").map(e => structuredClone(e));

  const preserved = {
    components: Array.isArray(sb.components) && sb.components.length ? structuredClone(sb.components) : undefined,
    taxonomyPath: Array.isArray(sb.taxonomyPath) && sb.taxonomyPath.length ? [...sb.taxonomyPath] : undefined,
    imageUrl: typeof sb.imageUrl === "string" && sb.imageUrl.trim() ? sb.imageUrl.trim() : undefined,
    imageUrls: Array.isArray(sb.imageUrls) && sb.imageUrls.length ? [...sb.imageUrls] : undefined,
    otherEffects: otherTopEffects.length ? otherTopEffects : undefined,
    audited: sb.audited === true ? true : undefined
  };

  const draftMode = opts && (opts.mode === "import" || opts.mode === "customize" || opts.mode === "create" || opts.mode === "edit")
    ? opts.mode
    : "edit";

  let draftId = String(sb.id || sbCreatorSlug(sb.name));
  if (draftMode === "customize") {
    const baseId = String(opts?.baseStatblockId || "");
    if (!draftId || draftId === baseId || !draftId.startsWith("custom-")) {
      const cleanBase = sbCreatorSlug(sb.id || sb.name).replace(/^custom-/, "") || "statblock";
      const suffix = typeof newID === "function"
        ? String(newID()).replace(/[^a-z0-9]+/gi, "").slice(0, 8).toLowerCase()
        : Date.now().toString(36);
      draftId = `custom-${cleanBase}-${suffix || Date.now().toString(36)}`;
    }
  }

  return {
    mode: draftMode,
    tab: "identity",
    id: draftId,
    name: String(sb.name || ""),
    source: sbCreatorNormalizeSource(sb.source || "Homebrew"),
    encounterForm: sb.encounterForm || "Humanoids",
    functionalFamily: String(sb.functionalFamily || "Homebrew"),
    subFamily: String(sb.subFamily || "Custom"),
    size,
    creatureType: String(sb.creatureType || "humanoid"),
    subtype: String(sb.subtype || ""),
    alignment: String(sb.alignment || "unaligned"),
    cr: crMeta.cr,
    crMissing: sb.crMissing === true,
    crInferredFromLevel: (sb.crMissing === true && Number.isInteger(sb.crInferredFromLevel) && sb.crInferredFromLevel >= 1 && sb.crInferredFromLevel <= 20)
      ? sb.crInferredFromLevel
      : null,
    manualXp,
    xp,
    manualPb,
    proficiencyBonus: pb,
    acValue: Number.isFinite(Number(sb.ac?.value)) ? Math.round(Number(sb.ac.value)) : 10,
    acSource: String(sb.ac?.source || ""),
    hpAverage: hpAvg,
    hpFormula,
    hpDiceCount: parsedHd.count,
    hpDieSize: parsedHd.die,
    hpAutoSync: false,
    usesDeathSaves: Boolean(sb.usesDeathSaves === true),
    speed: {
      walk: Number.isFinite(Number(sb.speed?.walk)) ? Math.round(Number(sb.speed.walk)) : 30,
      climb: Number.isFinite(Number(sb.speed?.climb)) ? Math.round(Number(sb.speed.climb)) : 0,
      swim: Number.isFinite(Number(sb.speed?.swim)) ? Math.round(Number(sb.speed.swim)) : 0,
      fly: Number.isFinite(Number(sb.speed?.fly)) ? Math.round(Number(sb.speed.fly)) : 0,
      hover: Boolean(sb.speed?.hover),
      burrow: Number.isFinite(Number(sb.speed?.burrow)) ? Math.round(Number(sb.speed.burrow)) : 0,
      crawl: Number.isFinite(Number(sb.speed?.crawl)) ? Math.round(Number(sb.speed.crawl)) : 0
    },
    scores,
    saves,
    skills,
    damageVulnerabilities: vuln.selected,
    damageVulnerabilitiesCustom: vuln.customText,
    damageResistances: res.selected,
    damageResistancesCustom: res.customText,
    damageImmunities: imm.selected,
    damageImmunitiesCustom: imm.customText,
    conditionImmunities: condImm.selected,
    conditionImmunitiesCustom: condImm.customText,
    senses: {
      blindsight: Number.isFinite(Number(sb.senses?.blindsight)) ? Math.round(Number(sb.senses.blindsight)) : 0,
      darkvision: Number.isFinite(Number(sb.senses?.darkvision)) ? Math.round(Number(sb.senses.darkvision)) : 0,
      tremorsense: Number.isFinite(Number(sb.senses?.tremorsense)) ? Math.round(Number(sb.senses.tremorsense)) : 0,
      truesight: Number.isFinite(Number(sb.senses?.truesight)) ? Math.round(Number(sb.senses.truesight)) : 0,
      telepathy: Number.isFinite(Number(sb.senses?.telepathy)) ? Math.round(Number(sb.senses.telepathy)) : 0,
      passivePerceptionOverride: ppOverride,
      notes: _sbParseSenseNotes(sb.senses?.notes).join("; ")
    },
    languages: Array.isArray(sb.languages) ? [...sb.languages] : [],
    traits,
    actions,
    bonusActions,
    reactions,
    legendary,
    lair,
    casting,
    sharedPools,
    qualifiedDefenses,
    notes: String(sb.notes || ""),
    _taxonomyEdited: false,
    _crBaselineCr: crMeta.cr,
    _crScaleRevert: null,
    _preserved: preserved
  };
}

function validateStatblockCreatorDraft(draft) {
  const errors = [];
  if (!draft || typeof draft !== "object") {
    return { valid: false, errors: [{ field: "name", tab: "identity", message: "Statblock draft is missing." }] };
  }
  if (!String(draft.name || "").trim()) {
    errors.push({ field: "name", tab: "identity", message: "Enter a statblock name." });
  }
  const ac = Number(draft.acValue);
  if (!Number.isFinite(ac) || ac < 1 || ac > 40) {
    errors.push({ field: "acValue", tab: "combat", message: "Armor Class must be between 1 and 40." });
  }
  const hp = Number(draft.hpAverage);
  if (!Number.isFinite(hp) || hp < 1) {
    errors.push({ field: "hpAverage", tab: "combat", message: "Hit Points must be at least 1." });
  }
  for (const { key } of SB_CREATOR_ABILITIES) {
    const sc = Number(draft.scores?.[key]);
    if (!Number.isFinite(sc) || sc < 1 || sc > 30) {
      errors.push({ field: "score:" + key, tab: "combat", message: `${key} score must be between 1 and 30.` });
    }
  }
  if (Array.isArray(draft.actions)) {
    draft.actions.forEach((a, idx) => {
      if (!String(a?.name || "").trim()) {
        errors.push({ field: "action:" + idx, tab: "actions", message: `Action #${idx + 1} needs a name.` });
      }
    });
  }
  if (Array.isArray(draft.bonusActions)) {
    draft.bonusActions.forEach((a, idx) => {
      if (!String(a?.name || "").trim()) {
        errors.push({ field: "bonus:" + idx, tab: "actions", message: `Bonus Action #${idx + 1} needs a name.` });
      }
    });
  }
  if (Array.isArray(draft.reactions)) {
    draft.reactions.forEach((a, idx) => {
      if (!String(a?.name || "").trim()) {
        errors.push({ field: "reaction:" + idx, tab: "actions", message: `Reaction #${idx + 1} needs a name.` });
      }
    });
  }
  if (draft.legendary?.enabled && Array.isArray(draft.legendary.actions)) {
    draft.legendary.actions.forEach((la, idx) => {
      if (!String(la?.name || "").trim()) {
        errors.push({ field: "legendary:" + idx, tab: "legendaryLair", message: `Legendary Action #${idx + 1} needs a name.` });
      }
    });
  }
  if (Array.isArray(draft.casting)) {
    const validAbSet = new Set(SB_CREATOR_ABILITIES.map(a => a.key));
    draft.casting.forEach((blk, idx) => {
      if (!blk || typeof blk !== "object") return;
      const label = (blk.innate ? "Innate " : "") + (blk.kind === "tech" ? "Techcasting" : "Forcecasting") + ` #${idx + 1}`;
      if (blk.ability && !validAbSet.has(blk.ability)) {
        errors.push({ field: "casting:ab:" + idx, tab: "casting", message: `${label}: invalid casting ability "${blk.ability}".` });
      }
      if (blk.manualDC) {
        const dc = Number(blk.saveDC);
        if (!Number.isFinite(dc) || dc < 1 || dc > 40) {
          errors.push({ field: "casting:dc:" + idx, tab: "casting", message: `${label}: manual Save DC must be between 1 and 40.` });
        }
      }
      if (blk.manualAttack) {
        const atk = Number(blk.attackBonus);
        if (!Number.isFinite(atk) || atk < -10 || atk > 30) {
          errors.push({ field: "casting:atk:" + idx, tab: "casting", message: `${label}: manual Attack Bonus must be between −10 and +30.` });
        }
      }
      if (!blk.innate) {
        const cl = Number(blk.casterLevel);
        if (blk.casterLevel !== undefined && blk.casterLevel !== "" && (!Number.isFinite(cl) || cl < 0 || cl > 20)) {
          errors.push({ field: "casting:lvl:" + idx, tab: "casting", message: `${label}: caster level must be between 0 and 20.` });
        }
        const pts = Number(blk.points);
        if (blk.points !== undefined && blk.points !== "" && (!Number.isFinite(pts) || pts < 0 || pts > 500)) {
          errors.push({ field: "casting:pts:" + idx, tab: "casting", message: `${label}: power points must be between 0 and 500.` });
        }
      }
    });
  }
  if (Array.isArray(draft.traits)) {
    draft.traits.forEach((tr, idx) => {
      if (!String(tr?.name || "").trim()) {
        errors.push({ field: "trait:" + idx, tab: "traits", message: `Trait #${idx + 1} needs a name.` });
      }
    });
  }
  const validSurfaceSet = typeof VALID_CONTEXTUAL_SURFACES !== "undefined"
    ? new Set(VALID_CONTEXTUAL_SURFACES)
    : new Set(SB_CREATOR_CONTEXTUAL_SURFACES);
  const validPrimSet = typeof SUPPORTED_PRIMITIVE_TYPES !== "undefined"
    ? new Set(SUPPORTED_PRIMITIVE_TYPES)
    : null;
  const checkStructured = (list, sectionLabel, tabId, sectionKey) => {
    if (!Array.isArray(list)) return;
    const sec = sectionKey || tabId;
    list.forEach((item, idx) => {
      if (!item || typeof item !== "object") return;
      const itemLabel = String(item.name || "").trim() || `${sectionLabel} #${idx + 1}`;
      if (item.durationSpec?.anchor === "timed") {
        const dv = Number(item.durationSpec.value);
        if (!Number.isFinite(dv) || dv < 1) {
          errors.push({ field: `${sec}:dur:${idx}`, tab: tabId, message: `${itemLabel}: timed duration value must be at least 1.` });
        }
      }
      if (Array.isArray(item.turnTriggers)) {
        item.turnTriggers.forEach((tr, tIdx) => {
          if (tr && !String(tr.note || "").trim()) {
            errors.push({ field: `${sec}:trig:${idx}:${tIdx}`, tab: tabId, message: `${itemLabel}: turn trigger #${tIdx + 1} needs a note.` });
          }
        });
      }
      if (Array.isArray(item.effects)) {
        item.effects.forEach((ef, eIdx) => {
          if (!ef || !ef.type) return;
          if (validPrimSet && !validPrimSet.has(ef.type)) {
            errors.push({ field: `${sec}:eff:${idx}:${eIdx}`, tab: tabId, message: `${itemLabel}: unsupported effect type "${ef.type}".` });
          }
          if (ef.type === "contextualNote" && ef._edited && !validSurfaceSet.has(ef.surface)) {
            errors.push({ field: `${sec}:eff:${idx}:${eIdx}`, tab: tabId, message: `${itemLabel}: invalid contextual note surface "${ef.surface}".` });
          }
          if (ef.type === "zeroHpStopper" && ef._edited && !String(ef.note || "").trim()) {
            errors.push({ field: `${sec}:eff:${idx}:${eIdx}`, tab: tabId, message: `${itemLabel}: 0 HP Stopper needs a note.` });
          }
        });
      }
    });
  };
  checkStructured(draft.actions, "Action", "actions", "actions");
  checkStructured(draft.bonusActions, "Bonus Action", "actions", "bonus");
  checkStructured(draft.reactions, "Reaction", "actions", "reaction");
  if (draft.legendary?.enabled) checkStructured(draft.legendary.actions, "Legendary Action", "legendaryLair", "legendary");
  if (draft.lair?.enabled) checkStructured(draft.lair.actions, "Lair Action", "legendaryLair", "lair");
  checkStructured(draft.traits, "Trait", "traits", "traits");
  return { valid: errors.length === 0, errors };
}

function buildStatblockFromDraft(draft) {
  const validation = validateStatblockCreatorDraft(draft);
  if (!validation.valid) {
    throw new Error(validation.errors[0].message);
  }

  const name = String(draft.name).trim();
  const crMeta = sbCreatorCrMeta(draft.cr);
  const pb = sbCreatorEffectivePb(draft);
  const xp = sbCreatorEffectiveXp(draft);

  const scores = {};
  for (const { key } of SB_CREATOR_ABILITIES) {
    scores[key] = Math.max(1, Math.min(30, Math.round(Number(draft.scores?.[key]) || 10)));
  }

  const savesOut = {};
  for (const { key } of SB_CREATOR_ABILITIES) {
    const b = sbCreatorComputeSaveBonus(key, draft.saves?.[key], scores, pb);
    if (b !== null) savesOut[key] = b;
  }

  const skillsOut = {};
  for (const sk of SB_CREATOR_SKILLS) {
    const b = sbCreatorComputeSkillBonus(sk.name, draft.skills?.[sk.name], scores, pb);
    if (b !== null) skillsOut[sk.name] = b;
  }

  const speedOut = {};
  const walk = Number(draft.speed?.walk);
  speedOut.walk = Number.isFinite(walk) && walk >= 0 ? Math.round(walk) : 30;
  for (const mode of ["climb", "swim", "fly", "burrow", "crawl"]) {
    const v = Number(draft.speed?.[mode]);
    if (Number.isFinite(v) && v > 0) speedOut[mode] = Math.round(v);
  }
  if (speedOut.fly && draft.speed?.hover) speedOut.hover = true;
  speedOut.raw = sbCreatorFormatSpeedRaw(speedOut);

  const ppInfo = sbCreatorComputePassivePerception(draft);
  const sensesOut = { passivePerception: ppInfo.value };
  for (const key of ["blindsight", "darkvision", "tremorsense", "truesight", "telepathy"]) {
    const v = Number(draft.senses?.[key]);
    if (Number.isFinite(v) && v > 0) sensesOut[key] = Math.round(v);
  }
  const senseNotes = _sbParseSenseNotes(draft.senses?.notes);
  if (senseNotes.length) sensesOut.notes = senseNotes;
  sensesOut.raw = sbCreatorFormatSensesRaw(sensesOut, ppInfo.value);

  const damageVulnerabilities = _sbMergeDefenses(draft.damageVulnerabilities, draft.damageVulnerabilitiesCustom);
  const damageResistances = _sbMergeDefenses(draft.damageResistances, draft.damageResistancesCustom);
  const damageImmunities = _sbMergeDefenses(draft.damageImmunities, draft.damageImmunitiesCustom);
  const conditionImmunities = _sbMergeDefenses(draft.conditionImmunities, draft.conditionImmunitiesCustom);
  const languages = (Array.isArray(draft.languages) ? draft.languages : [])
    .map(l => String(l || "").trim())
    .filter(Boolean);

  const traits = (Array.isArray(draft.traits) ? draft.traits : [])
    .filter(tr => tr && String(tr.name || "").trim())
    .map((tr, trIdx) => _sbSerializeTraitItem(tr, trIdx));

  // Actions, Bonus Actions, Reactions
  const actionsOut = (Array.isArray(draft.actions) ? draft.actions : [])
    .filter(a => a && String(a.name || "").trim())
    .map(a => _sbSerializeActionItem(a, { allowMultiattack: true, allowAttack: true }));

  const bonusOut = (Array.isArray(draft.bonusActions) ? draft.bonusActions : [])
    .filter(a => a && String(a.name || "").trim())
    .map(a => _sbSerializeActionItem(a, { allowAttack: true }));

  const reactionsOut = (Array.isArray(draft.reactions) ? draft.reactions : [])
    .filter(a => a && String(a.name || "").trim())
    .map(a => _sbSerializeActionItem(a, { reactionKind: "standard" }));

  // Legendary Actions
  let legendaryOut = undefined;
  if (draft.legendary?.enabled) {
    if (!draft.legendary._edited && draft.legendary._raw) {
      legendaryOut = structuredClone(draft.legendary._raw);
    } else {
      const legActs = (Array.isArray(draft.legendary.actions) ? draft.legendary.actions : [])
        .filter(la => la && String(la.name || "").trim())
        .map(la => _sbSerializeLegendaryAction(la));
      if (legActs.length) {
        const count = Math.max(1, Math.min(10, Math.round(Number(draft.legendary.count) || 3)));
        const intro = String(draft.legendary.intro || "").trim() ||
          `${name} can take ${count} legendary action${count === 1 ? "" : "s"}, choosing from the options below. Only one legendary action option can be used at a time and only at the end of another creature's turn. ${name} regains spent legendary actions at the start of its turn.`;
        legendaryOut = { count, intro, actions: legActs };
      }
    }
  }

  // Lair Actions & Regional Effects
  let lairOut = undefined;
  if (draft.lair?.enabled) {
    if (!draft.lair._edited && draft.lair._raw) {
      lairOut = structuredClone(draft.lair._raw);
    } else {
      const lairActs = (Array.isArray(draft.lair.actions) ? draft.lair.actions : [])
        .filter(la => la && (String(la.text || "").trim() || String(la.name || "").trim()))
        .map(la => _sbSerializeLairAction(la));
      const regEffects = (Array.isArray(draft.lair.regionalEffects) ? draft.lair.regionalEffects : [])
        .map(s => String(s || "").trim())
        .filter(Boolean);
      if (lairActs.length || regEffects.length) {
        const initCount = Math.max(1, Math.min(30, Math.round(Number(draft.lair.initiativeCount) || 20)));
        lairOut = {
          initiativeCount: initCount,
          ...(String(draft.lair.crInLairNote || "").trim() ? { crInLairNote: String(draft.lair.crInLairNote).trim() } : {}),
          intro: String(draft.lair.intro || "").trim() ||
            `On initiative count ${initCount} (losing initiative ties), ${name} can take a lair action to cause one of the following effects; it can't use the same effect two rounds in a row:`,
          actions: lairActs,
          ...(regEffects.length ? { regionalEffects: regEffects } : {}),
          ...(String(draft.lair.fadeNote || "").trim() ? { fadeNote: String(draft.lair.fadeNote).trim() } : {})
        };
      }
    }
  }

  // Force & Tech Casting Blocks
  const castingOut = (Array.isArray(draft.casting) ? draft.casting : []).map(blk => {
    if (!blk._edited && blk._raw) {
      const cloned = structuredClone(blk._raw);
      if (cloned.note) {
        cloned.note = String(cloned.note).trim().replace(/^(?:Innate\s+)?(?:Force|Tech)[- ]?casting\.\s*/i, "");
      }
      return cloned;
    }
    const kind = blk.kind === "tech" ? "tech" : "force";
    const innate = Boolean(blk.innate);
    const stats = sbCreatorComputeCastingStats(blk, scores, pb);
    const powers = _sbSortCastingPowers(
      (Array.isArray(blk.powers) ? blk.powers : [])
        .filter(t => Array.isArray(t.list) && t.list.length > 0)
        .map(t => ({
          tier: String(t.tier || "At will"),
          list: [...new Set(t.list.map(_sbCanonicalPowerName).filter(Boolean))],
          ...(Number.isFinite(Number(t.level)) ? { level: Number(t.level) } : {}),
          ...(Number.isFinite(Number(t.perDay)) ? { perDay: Number(t.perDay) } : {})
        })),
      innate
    );
    const customNote = blk._noteEdited ? String(blk.note || "").trim() : "";
    const out = {
      kind,
      innate,
      ...(!innate && Number(blk.casterLevel) > 0 ? { casterLevel: Math.max(1, Math.min(20, Math.round(Number(blk.casterLevel)))) } : {}),
      ability: blk.ability || (kind === "tech" ? "Intelligence" : "Wisdom"),
      saveDC: stats.saveDC,
      attackBonus: stats.attackBonus,
      ...(!innate && Number(blk.points) > 0 ? { points: Math.max(1, Math.round(Number(blk.points))) } : {}),
      ...(stats.maxPowerLevel > 0 ? { maxPowerLevel: stats.maxPowerLevel } : {}),
      note: customNote || sbCreatorFormatCastingNote(blk, name, scores, pb),
      powers
    };
    return out;
  });

  const preserved = draft._preserved || {};
  const acOut = { value: Math.max(1, Math.round(Number(draft.acValue) || 10)) };
  if (String(draft.acSource || "").trim()) acOut.source = String(draft.acSource).trim();

  const hpOut = { average: Math.max(1, Math.round(Number(draft.hpAverage) || 1)) };
  const normHpFormula = sbCreatorNormalizeFormulaData(draft.hpFormula);
  if (normHpFormula) hpOut.formula = normHpFormula;

  const sb = {
    id: (draft.mode === "edit" || draft.mode === "customize") && draft.id ? draft.id : sbCreatorSlug(name),
    name,
    source: sbCreatorNormalizeSource(draft.source),
    encounterForm: draft.encounterForm || "Humanoids",
    functionalFamily: String(draft.functionalFamily || "Homebrew").trim() || "Homebrew",
    subFamily: String(draft.subFamily || "Custom").trim() || "Custom",
    ...(!draft._taxonomyEdited && preserved.taxonomyPath?.length ? { taxonomyPath: [...preserved.taxonomyPath] } : {}),
    size: SB_CREATOR_SIZES.includes(draft.size) ? draft.size : "Medium",
    creatureType: String(draft.creatureType || "humanoid").trim() || "humanoid",
    ...(String(draft.subtype || "").trim() ? { subtype: String(draft.subtype).trim() } : {}),
    alignment: String(draft.alignment || "unaligned").trim() || "unaligned",
    ac: acOut,
    hp: hpOut,
    speed: speedOut,
    ...(Object.keys(savesOut).length ? { saves: savesOut } : {}),
    ...(Object.keys(skillsOut).length ? { skills: skillsOut } : {}),
    ...(damageVulnerabilities.length ? { damageVulnerabilities } : {}),
    ...(damageResistances.length ? { damageResistances } : {}),
    ...(damageImmunities.length ? { damageImmunities } : {}),
    ...(conditionImmunities.length ? { conditionImmunities } : {}),
    senses: sensesOut,
    ...(languages.length ? { languages } : {}),
    cr: crMeta.cr,
    crNumeric: crMeta.crNumeric,
    ...(draft.crMissing === true ? { crMissing: true } : {}),
    ...(draft.crMissing === true && Number.isInteger(draft.crInferredFromLevel) && draft.crInferredFromLevel >= 1 && draft.crInferredFromLevel <= 20
      ? { crInferredFromLevel: draft.crInferredFromLevel }
      : {}),
    xp,
    proficiencyBonus: pb,
    scores,
    ...(castingOut.length ? { casting: castingOut } : {}),
    ...(traits.length ? { traits } : {}),
    actions: actionsOut,
    ...(bonusOut.length ? { bonusActions: bonusOut } : {}),
    ...(reactionsOut.length ? { reactions: reactionsOut } : {}),
    ...(legendaryOut ? { legendary: legendaryOut } : {}),
    ...(lairOut ? { lair: lairOut } : {}),
    ...(preserved.audited === true ? { audited: true } : {}),
    ...(draft.usesDeathSaves === true ? { usesDeathSaves: true } : {}),
    ...((() => {
      const topEffs = [];
      for (const sp of (Array.isArray(draft.sharedPools) ? draft.sharedPools : [])) {
        if (!sp) continue;
        if (!sp._edited && sp._raw) {
          topEffs.push(structuredClone(sp._raw));
          continue;
        }
        const spName = String(sp.name || "").trim();
        const spId = String(sp.id || (spName ? "sb_" + sbCreatorSlug(spName) : "")).trim();
        if (!spName && !spId) continue;
        const maxStr = String(sp.max || "1").trim();
        const maxNum = Number(maxStr);
        const rec = {
          type: "resourcePool",
          id: spId || ("sb_" + sbCreatorSlug(spName || "pool")),
          name: spName || spId,
          max: /^\d+$/.test(maxStr) && Number.isFinite(maxNum) ? Math.max(1, Math.round(maxNum)) : (maxStr || 1),
          recharge: SB_CREATOR_RESOURCE_RECHARGES.some(r => r.value === sp.recharge) ? sp.recharge : "long"
        };
        if (String(sp.rechargeNote || "").trim()) rec.rechargeNote = String(sp.rechargeNote).trim();
        topEffs.push(rec);
      }
      for (const qd of (Array.isArray(draft.qualifiedDefenses) ? draft.qualifiedDefenses : [])) {
        if (!qd) continue;
        if (!qd._edited && qd._raw) {
          topEffs.push(structuredClone(qd._raw));
          continue;
        }
        const rec = {
          type: "defense",
          kind: ["resistance", "immunity", "vulnerability"].includes(qd.kind) ? qd.kind : "resistance",
          damageType: String(qd.damageType || "kinetic").trim().toLowerCase()
        };
        if (String(qd.sourceFilter || "").trim()) rec.sourceFilter = String(qd.sourceFilter).trim();
        if (Array.isArray(qd.bypass) && qd.bypass.length) {
          rec.bypass = [...new Set(qd.bypass.map(b => String(b || "").trim()).filter(Boolean))];
        }
        if (String(qd.condition || "").trim()) rec.condition = String(qd.condition).trim();
        topEffs.push(rec);
      }
      if (Array.isArray(preserved.otherEffects) && preserved.otherEffects.length) {
        for (const oe of preserved.otherEffects) topEffs.push(structuredClone(oe));
      }
      return topEffs.length ? { effects: topEffs } : {};
    })()),
    ...(preserved.components?.length ? { components: structuredClone(preserved.components) } : {}),
    ...(preserved.imageUrl ? { imageUrl: preserved.imageUrl } : {}),
    ...(preserved.imageUrls?.length ? { imageUrls: [...preserved.imageUrls] } : {}),
    ...(String(draft.notes || "").trim() ? { notes: String(draft.notes).trim() } : {})
  };

  return sb;
}

/* ── Homebrew Statblock JSON & Markdown Exporters (Lossless Roundtrip) ───── */

function _sbAsciiSigned(n) {
  const v = Math.round(Number(n) || 0);
  return v >= 0 ? "+" + v : String(v);
}

function _sbMdNameWithCadence(item) {
  let name = String(item?.name || "").trim();
  if (!name) return "Ability";
  if (item.rechargeMin && !/recharge\s+\d/i.test(name)) {
    name += item.rechargeMin === 6 ? " (Recharge 6)" : ` (Recharge ${item.rechargeMin}-6)`;
  } else if (item.cadence === "perDay" && item.usesPerDay && !/\d+\s*\/\s*day/i.test(name)) {
    name += ` (${item.usesPerDay}/Day)`;
  } else if (item.cadence === "oncePerShortRest" && !/short(?:\s+or\s+long)?\s+rest|\/rest/i.test(name)) {
    const u = Number(item.uses) || 1;
    name += u === 1 ? " (once per Short Rest)" : ` (${u} per Short Rest)`;
  } else if (item.cadence === "oncePerLongRest" && !/long\s+rest/i.test(name)) {
    const u = Number(item.uses) || 1;
    name += u === 1 ? " (once per Long Rest)" : ` (${u} per Long Rest)`;
  } else if (item.cadence === "oncePerTurn" && !/1\s*\/\s*turn/i.test(name)) {
    name += " (1/Turn)";
  } else if (item.cadence === "oncePerRound" && !/1\s*\/\s*round/i.test(name)) {
    name += " (1/Round)";
  }
  return name;
}

function _sbCompactEntryMeta(item) {
  if (!item || typeof item !== "object") return null;
  const ov = {};
  if (item.name) ov.name = item.name;
  if (item.text) ov.text = item.text;
  if (item.cadence) ov.cadence = item.cadence;
  if (item.rechargeMin !== undefined) ov.rechargeMin = item.rechargeMin;
  if (item.uses !== undefined) ov.uses = item.uses;
  if (item.usesPerDay !== undefined) ov.usesPerDay = item.usesPerDay;
  if (item.reactionKind) ov.reactionKind = item.reactionKind;
  if (item.isMultiattack !== undefined) ov.isMultiattack = item.isMultiattack;
  if (item.attackCount !== undefined) ov.attackCount = item.attackCount;
  if (item.multiattackSpec) ov.multiattackSpec = item.multiattackSpec;
  if (item.cost !== undefined) ov.cost = item.cost;
  if (item.resolutionKind) ov.resolutionKind = item.resolutionKind;
  if (item.targetScope) ov.targetScope = item.targetScope;
  if (item.standardActionId) ov.standardActionId = item.standardActionId;
  if (Array.isArray(item.standardActionIds) && item.standardActionIds.length >= 2) ov.standardActionIds = item.standardActionIds.slice();
  if (item.delegateTo) ov.delegateTo = item.delegateTo;
  if (item.delegateActionName) ov.delegateActionName = item.delegateActionName;
  if (Array.isArray(item.delegateActionNames) && item.delegateActionNames.length) ov.delegateActionNames = item.delegateActionNames;
  if (item.delegatePowerFilter) ov.delegatePowerFilter = item.delegatePowerFilter;
  if (item.aoe) ov.aoe = item.aoe;
  if (item.save) ov.save = item.save;
  if (item.damage) ov.damage = item.damage;
  if (Array.isArray(item.riders) && item.riders.length) ov.riders = item.riders;
  if (item.onMiss) ov.onMiss = item.onMiss;
  if (item.attack) ov.attack = item.attack;
  if (item.durationSpec) ov.durationSpec = item.durationSpec;
  if (Array.isArray(item.turnTriggers) && item.turnTriggers.length) ov.turnTriggers = item.turnTriggers;
  if (Array.isArray(item.effects) && item.effects.length) ov.effects = item.effects;
  if (item.usesDefaulted === true) ov.usesDefaulted = true;
  if (Array.isArray(item.referencedPowers) && item.referencedPowers.length) ov.referencedPowers = item.referencedPowers;
  return Object.keys(ov).length > 1 ? ov : null;
}

function _sbBuildMarkdownMeta(sb) {
  const meta = {};
  if (sb.id) meta.id = sb.id;
  if (sb.encounterForm) meta.encounterForm = sb.encounterForm;
  if (sb.functionalFamily) meta.functionalFamily = sb.functionalFamily;
  if (sb.subFamily) meta.subFamily = sb.subFamily;
  if (Array.isArray(sb.taxonomyPath) && sb.taxonomyPath.length) meta.taxonomyPath = sb.taxonomyPath;
  if (Number.isInteger(sb.proficiencyBonus)) meta.proficiencyBonus = sb.proficiencyBonus;
  if (sb.crMissing === true) meta.crMissing = true;
  if (Number.isInteger(sb.crInferredFromLevel) && sb.crInferredFromLevel >= 1 && sb.crInferredFromLevel <= 20) {
    meta.crInferredFromLevel = sb.crInferredFromLevel;
  }
  if (sb.audited === true) meta.audited = true;
  if (sb.usesDeathSaves === true) meta.usesDeathSaves = true;
  if (sb.imageUrl) meta.imageUrl = sb.imageUrl;
  if (Array.isArray(sb.imageUrls) && sb.imageUrls.length) meta.imageUrls = sb.imageUrls;
  if (sb.notes) meta.notes = sb.notes;
  if (Array.isArray(sb.effects) && sb.effects.length) meta.effects = sb.effects;
  if (Array.isArray(sb.casting) && sb.casting.length) {
    meta.casting = sb.casting.map(c => ({
      ...(c.ability ? { ability: c.ability } : {}),
      ...(Number.isInteger(c.casterLevel) ? { casterLevel: c.casterLevel } : {}),
      ...(Number.isFinite(c.saveDC) ? { saveDC: c.saveDC } : {}),
      ...(Number.isFinite(c.attackBonus) ? { attackBonus: c.attackBonus } : {}),
      ...(Number.isFinite(c.points) ? { points: c.points } : {}),
      ...(Number.isFinite(c.maxPowerLevel) ? { maxPowerLevel: c.maxPowerLevel } : {}),
      innate: Boolean(c.innate)
    }));
  }
  const mapList = arr => (Array.isArray(arr) ? arr.map(_sbCompactEntryMeta).filter(Boolean) : []);
  const traits = mapList(sb.traits);
  if (traits.length) meta.traits = traits;
  const actions = mapList(sb.actions);
  if (actions.length) meta.actions = actions;
  const bonusActions = mapList(sb.bonusActions);
  if (bonusActions.length) meta.bonusActions = bonusActions;
  const reactions = mapList(sb.reactions);
  if (reactions.length) meta.reactions = reactions;
  const legendaryActions = mapList(sb.legendary?.actions);
  if (legendaryActions.length) meta.legendaryActions = legendaryActions;
  const lairActions = mapList(sb.lair?.actions);
  if (lairActions.length) meta.lairActions = lairActions;
  if (Array.isArray(sb.components) && sb.components.length) {
    meta.components = sb.components.map(comp => ({
      ...(Array.isArray(comp.effects) && comp.effects.length ? { effects: comp.effects } : {}),
      ...(mapList(comp.traits).length ? { traits: mapList(comp.traits) } : {}),
      ...(mapList(comp.actions).length ? { actions: mapList(comp.actions) } : {})
    }));
  }
  return Object.keys(meta).length ? meta : null;
}

function exportStatblockToJson(statblock) {
  if (!statblock || typeof statblock !== "object") throw new Error("Invalid statblock for JSON export.");
  return JSON.stringify(statblock, null, 2);
}

function exportStatblockToMarkdown(statblock) {
  if (!statblock || typeof statblock !== "object" || !statblock.name) {
    throw new Error("Invalid statblock for Markdown export.");
  }
  const sb = statblock;
  const lines = [];
  lines.push(`##### ${sb.name}`);
  const subType = sb.subtype ? ` (${sb.subtype})` : "";
  lines.push(`*${sb.size || "Medium"} ${sb.creatureType || "humanoid"}${subType}, ${sb.alignment || "unaligned"}*`);
  lines.push("___");
  lines.push(`- **Armor Class** ${sb.ac?.value ?? 10}${sb.ac?.source ? ` (${sb.ac.source})` : ""}`);
  lines.push(`- **Hit Points** ${sb.hp?.average ?? 10}${sb.hp?.formula ? ` (${sb.hp.formula})` : ""}`);
  lines.push(`- **Speed** ${sb.speed?.raw || sbCreatorFormatSpeedRaw(sb.speed || { walk: 30 })}`);
  lines.push("___");
  lines.push("|STR|DEX|CON|INT|WIS|CHA|");
  lines.push("|:---:|:---:|:---:|:---:|:---:|:---:|");
  const scoreCells = SB_CREATOR_ABILITIES.map(({ key }) => {
    const sc = Number(sb.scores?.[key]) || 10;
    const mod = sbCreatorAbilityMod(sc);
    return `${sc} (${_sbAsciiSigned(mod)})`;
  });
  lines.push(`|${scoreCells.join("|")}|`);
  lines.push("___");

  if (sb.saves && Object.keys(sb.saves).length) {
    const saveParts = SB_CREATOR_ABILITIES
      .filter(({ key }) => Number.isFinite(sb.saves[key]))
      .map(({ key, short }) => `${short.charAt(0) + short.slice(1).toLowerCase()} ${_sbAsciiSigned(sb.saves[key])}`);
    if (saveParts.length) lines.push(`- **Saving Throws** ${saveParts.join(", ")}`);
  }
  if (sb.skills && Object.keys(sb.skills).length) {
    const skillParts = Object.entries(sb.skills)
      .filter(([, v]) => Number.isFinite(v))
      .map(([k, v]) => `${k} ${_sbAsciiSigned(v)}`);
    if (skillParts.length) lines.push(`- **Skills** ${skillParts.join(", ")}`);
  }
  if (sb.damageVulnerabilities?.length) lines.push(`- **Damage Vulnerabilities** ${sb.damageVulnerabilities.join("; ")}`);
  if (sb.damageResistances?.length) lines.push(`- **Damage Resistances** ${sb.damageResistances.join("; ")}`);
  if (sb.damageImmunities?.length) lines.push(`- **Damage Immunities** ${sb.damageImmunities.join("; ")}`);
  if (sb.conditionImmunities?.length) lines.push(`- **Condition Immunities** ${sb.conditionImmunities.join(", ")}`);
  if (sb.senses?.raw) lines.push(`- **Senses** ${sb.senses.raw}`);
  lines.push(`- **Languages** ${sb.languages?.length ? sb.languages.join(", ") : "—"}`);
  if (sb.source) lines.push(`- **Source** ${sbCreatorNormalizeSource(sb.source)}`);
  lines.push(`- **Challenge** ${sb.cr ?? "0"} (${(sb.xp || 0).toLocaleString("en-US")} XP)`);
  lines.push("___");

  // Traits
  for (const tr of (sb.traits || [])) {
    lines.push(`***${_sbMdNameWithCadence(tr)}.*** ${tr.text || ""}`.trim());
    lines.push("");
  }

  // Casting blocks (Forcecasting / Techcasting)
  for (const blk of (sb.casting || [])) {
    const title = (blk.innate ? "Innate " : "") + (blk.kind === "tech" ? "Techcasting" : "Forcecasting");
    const intro = String(blk.note || "").trim() ||
      sbCreatorFormatCastingNote(blk, sb.name, sb.scores || {}, sb.proficiencyBonus || 2);
    lines.push(`***${title}.*** ${intro}`);
    for (const tier of (blk.powers || [])) {
      if (Array.isArray(tier.list) && tier.list.length) {
        lines.push(`- ${tier.tier}: ${tier.list.join(", ")}`);
      }
    }
    lines.push("");
  }

  // Actions (Multiattack first)
  if (Array.isArray(sb.actions) && sb.actions.length) {
    lines.push("### Actions");
    const sorted = [
      ...sb.actions.filter(a => a.isMultiattack),
      ...sb.actions.filter(a => !a.isMultiattack)
    ];
    for (const act of sorted) {
      lines.push(`***${_sbMdNameWithCadence(act)}.*** ${act.text || ""}`.trim());
      lines.push("");
    }
  }

  // Bonus Actions
  if (Array.isArray(sb.bonusActions) && sb.bonusActions.length) {
    lines.push("### Bonus Actions");
    for (const ba of sb.bonusActions) {
      lines.push(`***${_sbMdNameWithCadence(ba)}.*** ${ba.text || ""}`.trim());
      lines.push("");
    }
  }

  // Reactions
  if (Array.isArray(sb.reactions) && sb.reactions.length) {
    lines.push("### Reactions");
    for (const rx of sb.reactions) {
      let rxName = _sbMdNameWithCadence(rx);
      if (rx.reactionKind === "special" && !/special\s+reaction/i.test(rxName)) {
        rxName += " (Special Reaction)";
      }
      lines.push(`***${rxName}.*** ${rx.text || ""}`.trim());
      lines.push("");
    }
  }

  // Legendary Actions
  if (sb.legendary && Array.isArray(sb.legendary.actions) && sb.legendary.actions.length) {
    lines.push("### Legendary Actions");
    const count = Math.max(1, Number(sb.legendary.count) || 3);
    const intro = String(sb.legendary.intro || "").trim() ||
      `${sb.name} can take ${count} legendary actions, choosing from the options below. Only one legendary action option can be used at a time and only at the end of another creature's turn. ${sb.name} regains spent legendary actions at the start of its turn.`;
    lines.push(intro);
    lines.push("");
    for (const la of sb.legendary.actions) {
      let laName = _sbMdNameWithCadence(la);
      const cost = Math.max(1, Number(la.cost) || 1);
      if (cost > 1 && !/costs?\s+\d+\s+actions?/i.test(laName)) {
        laName += ` (Costs ${cost} Actions)`;
      }
      lines.push(`***${laName}.*** ${la.text || ""}`.trim());
      lines.push("");
    }
  }

  // Lair Actions & Regional Effects
  if (sb.lair && ((sb.lair.actions && sb.lair.actions.length) || (sb.lair.regionalEffects && sb.lair.regionalEffects.length))) {
    lines.push("### Lair Actions");
    if (sb.lair.crInLairNote) {
      lines.push(`*CR in Lair:* ${sb.lair.crInLairNote}`);
    }
    const initCount = sb.lair.initiativeCount || 20;
    const lairIntro = String(sb.lair.intro || "").trim() ||
      `On initiative count ${initCount} (losing initiative ties), ${sb.name} can take a lair action to cause one of the following effects; it can't use the same effect two rounds in a row:`;
    lines.push(lairIntro);
    lines.push("");
    for (const la of (sb.lair.actions || [])) {
      if (la.name) {
        lines.push(`***${_sbMdNameWithCadence(la)}.*** ${la.text || ""}`.trim());
      } else {
        lines.push(`- ${la.text || ""}`.trim());
      }
    }
    lines.push("");
    if (Array.isArray(sb.lair.regionalEffects) && sb.lair.regionalEffects.length) {
      lines.push("### Regional Effects");
      for (const eff of sb.lair.regionalEffects) {
        lines.push(`- ${eff}`);
      }
      if (sb.lair.fadeNote) {
        lines.push("");
        lines.push(sb.lair.fadeNote);
      }
      lines.push("");
    }
  }

  // Vehicle & Emplacement Components
  if (Array.isArray(sb.components) && sb.components.length) {
    for (const comp of sb.components) {
      if (!comp || !comp.name) continue;
      lines.push(`### ${comp.name}`);
      if (comp.ac && Number.isFinite(Number(comp.ac.value))) {
        lines.push(`- **Armor Class** ${comp.ac.value}${comp.ac.source ? ` (${comp.ac.source})` : ""}`);
      }
      if (comp.hp && Number.isFinite(Number(comp.hp.average))) {
        lines.push(`- **Hit Points** ${comp.hp.average}${comp.hp.formula ? ` (${comp.hp.formula})` : ""}`);
      }
      if (comp.speed && (comp.speed.raw || Number.isFinite(Number(comp.speed.walk)))) {
        lines.push(`- **Speed** ${comp.speed.raw || sbCreatorFormatSpeedRaw(comp.speed)}`);
      }
      for (const tr of (comp.traits || [])) {
        lines.push(`***${_sbMdNameWithCadence(tr)}.*** ${tr.text || ""}`.trim());
        lines.push("");
      }
      for (const act of (comp.actions || [])) {
        lines.push(`***${_sbMdNameWithCadence(act)}.*** ${act.text || ""}`.trim());
        lines.push("");
      }
      lines.push("");
    }
  }

  // Lossless structured metadata comment (invisible in Markdown / GMBinder renderers)
  const metaPayload = _sbBuildMarkdownMeta(sb);
  if (metaPayload) {
    const safeJson = JSON.stringify(metaPayload).replace(/-->/g, "--\\u003e");
    lines.push(`<!-- sw5e-statblock-meta:v1 ${safeJson} -->`);
  }

  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

function _sbTriggerFileDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadStatblockJson(statblock) {
  const json = exportStatblockToJson(statblock);
  const filename = sbCreatorSlug(statblock.name) + ".statblock.json";
  _sbTriggerFileDownload(json, filename, "application/json");
  if (typeof notice !== "undefined") notice = "Exported JSON: " + filename;
  render();
  return json;
}

function downloadStatblockMarkdown(statblock) {
  const md = exportStatblockToMarkdown(statblock);
  const filename = sbCreatorSlug(statblock.name) + ".statblock.md";
  _sbTriggerFileDownload(md, filename, "text/markdown;charset=utf-8");
  if (typeof notice !== "undefined") notice = "Exported Markdown: " + filename;
  render();
  return md;
}

function copyStatblockExport(text, label) {
  if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => false);
  }
  return Promise.resolve(false);
}

function saveStatblockDraftToState(draft, opts = {}) {
  const sb = buildStatblockFromDraft(draft);
  const ensureDeps = [];
  if (typeof statblockToCharacter !== "function") {
    ensureDeps.push(loadLazyScript("application/importers/statblock-importer.js"));
  }
  if (typeof renderStatblockSheet !== "function") {
    ensureDeps.push(loadLazyScript("application/statblock-sheet.js"));
  }

  return Promise.all(ensureDeps).then(() => {
    if (typeof statblockToCharacter !== "function") {
      throw new Error("Statblock converter failed to load.");
    }
    const freshChar = statblockToCharacter(sb, { filename: sb.id + ".statblock" });
    const isEditingActive = draft.mode === "edit" && !opts.asNewSlot &&
      typeof app !== "undefined" && app.character?.profile?.isStatblock;

    if (isEditingActive) {
      const prevSession = app.character.session || {};
      const nextChar = structuredClone(freshChar);
      nextChar.profile.id = app.character.profile.id || freshChar.profile.id;
      nextChar.session.hp = Math.max(0, Math.min(sb.hp.average, Number.isFinite(prevSession.hp) ? prevSession.hp : sb.hp.average));
      nextChar.session.temp = Number(prevSession.temp) || 0;
      if (Array.isArray(prevSession.effects)) nextChar.session.effects = structuredClone(prevSession.effects);
      if (prevSession.statblockState && typeof prevSession.statblockState === "object") {
        nextChar.session.statblockState = {
          ...nextChar.session.statblockState,
          ...structuredClone(prevSession.statblockState)
        };
      }
      transact("Updated statblock: " + sb.name, () => nextChar);
      return nextChar;
    }

    const hasCurrent = Boolean(typeof app !== "undefined" && app.character);
    const useNewSlot = !hasCurrent || Boolean(opts.asNewSlot) || draft.mode === "create";
    const saveNotice = draft.mode === "import"
      ? "Imported statblock: " + sb.name
      : (draft.mode === "customize"
        ? "Customized statblock: " + sb.name
        : (draft.mode === "edit" ? "Saved statblock copy: " + sb.name : "Created statblock: " + sb.name));
    if (useNewSlot && typeof createCharacterSlot === "function") {
      createCharacterSlot(freshChar, {
        activate: true,
        notice: saveNotice
      });
    } else {
      transact(saveNotice, () => freshChar);
    }
    return freshChar;
  });
}

/* ── Lazy-Loaded Modal Controller & DOM Rendering ────────────────────────── */

let _sbCreatorDraft = null;
let _sbCreatorError = "";
let _sbCreatorSkillFilter = "";
let _sbCreatorParserWarnings = [];
let _sbCreatorParserWarningsDismissed = false;
let _sbCreatorScaleOpen = false;
let _sbCreatorScaleTarget = "";

function _captureSbCreatorFocus() {
  const dlg = getElementById("statblockCreatorModal");
  const active = typeof document !== "undefined" ? document.activeElement : null;
  if (!dlg || !active || !dlg.contains(active)) return null;
  if (active.classList?.contains("sbCreatorTab") && active.dataset?.tab) {
    return { kind: "tab", tab: active.dataset.tab };
  }
  if (active.dataset?.sbLang) {
    return { kind: "langChip", lang: active.dataset.sbLang };
  }
  if (active.classList?.contains("sbCreatorPowerOpenBtn") && active.dataset?.castBlock) {
    return { kind: "castPowerAdd", block: active.dataset.castBlock || "0", power: "" };
  }
  if (active.classList?.contains("sbCreatorPowerRemove") && active.dataset?.powerName) {
    return { kind: "castPowerRemove", block: active.dataset.castBlock || "0", power: active.dataset.powerName };
  }
  if (active.id) {
    return { kind: "id", id: active.id };
  }
  const pickerWrap = active.closest?.(".sbCreatorChoicePicker[id]");
  if (pickerWrap?.id) {
    return { kind: "id", id: pickerWrap.id + "_toggle" };
  }
  return null;
}

function _restoreSbCreatorFocus(snap) {
  if (!snap) return;
  const dlg = getElementById("statblockCreatorModal");
  if (!dlg || !dlg.open) return;
  const focusEl = (el) => {
    return focusVisibleElement(el);
  };
  const esc = (v) => (escapeCssAttrValue(v));
  if (snap.kind === "tab") {
    const tabBtn = dlg.querySelector(`.sbCreatorTab[data-tab="${esc(snap.tab)}"]`);
    if (focusEl(tabBtn)) {
      try { tabBtn.scrollIntoView({ block: "nearest", inline: "nearest" }); } catch {}
      return;
    }
  } else if (snap.kind === "langChip") {
    const chip = dlg.querySelector(`.pickerChip[data-sb-lang="${esc(snap.lang)}"]`);
    if (focusEl(chip)) return;
  } else if (snap.kind === "castPowerAdd") {
    if (focusEl(getElementById("sbCrCastOpenPicker_" + snap.block))) return;
  } else if (snap.kind === "castPowerRemove") {
    const nextRowRm = dlg.querySelector(`.sbCreatorPowerRemove[data-cast-block="${esc(snap.block)}"]`);
    if (focusEl(nextRowRm)) return;
    if (focusEl(getElementById("sbCrCastOpenPicker_" + snap.block))) return;
  } else if (snap.kind === "id") {
    if (focusEl(getElementById(snap.id))) return;
    if (snap.fallbackId && focusEl(getElementById(snap.fallbackId))) return;
    if (snap.id === "sbCreatorPrevBtn" && focusEl(getElementById("sbCreatorNextBtn"))) return;
    if (snap.id === "sbCreatorNextBtn" && focusEl(getElementById("sbCreatorPrevBtn"))) return;
    if ((snap.id === "sbCrScaleApplyBtn" || snap.id === "sbCrScaleCancelBtn" || snap.id === "sbCrScaleRevertBtn" || snap.id === "sbCrScaleTarget")
      && focusEl(getElementById("sbCrScaleToggleBtn"))) return;
  }
  focusEl(getElementById("statblockCreatorTitle"));
}

function _sbCreatorErrorFocusId(err) {
  const field = String(err?.field || "");
  if (!field) return "";
  if (field === "name") return "sbCrName";
  if (field === "acValue") return "sbCrAc";
  if (field === "hpAverage") return "sbCrHpAverage";
  if (field.startsWith("score:")) return "sbCrScore_" + field.slice("score:".length);
  const structMatch = field.match(/^([a-zA-Z]+):(dur|trig|eff):(\d+)(?::(\d+))?$/);
  if (structMatch) {
    const section = structMatch[1];
    const kind = structMatch[2];
    const idx = structMatch[3];
    const subIdx = structMatch[4] || "0";
    const prefix = section === "actions" ? "sbCrAct"
      : section === "bonus" ? "sbCrBonus"
      : section === "reaction" ? "sbCrReact"
      : (section === "legendary" || section === "legendaryLair") ? "sbCrLeg"
      : section === "lair" ? "sbCrLair"
      : section === "traits" ? "sbCrTrait"
      : "";
    if (prefix) {
      if (kind === "dur") return `${prefix}DurVal_${idx}`;
      if (kind === "trig") return `${prefix}TrigNote_${idx}_${subIdx}`;
      if (kind === "eff") return `${prefix}MechToggle_${idx}`;
    }
  }
  if (field.startsWith("action:")) return "sbCrActName_" + field.slice("action:".length);
  if (field.startsWith("bonus:")) return "sbCrBonusName_" + field.slice("bonus:".length);
  if (field.startsWith("reaction:")) return "sbCrReactName_" + field.slice("reaction:".length);
  if (field.startsWith("legendary:")) return "sbCrLegName_" + field.slice("legendary:".length);
  if (field.startsWith("trait:")) return "sbCrTraitName_" + field.slice("trait:".length);
  if (field.startsWith("casting:")) {
    const parts = field.split(":");
    const kind = parts[1];
    const idx = parts[2] ?? "0";
    if (kind === "ab") return "sbCrCastAb_" + idx;
    if (kind === "dc") return "sbCrCastDC_" + idx;
    if (kind === "atk") return "sbCrCastAtk_" + idx;
    if (kind === "lvl") return "sbCrCastLvl_" + idx;
    if (kind === "pts") return "sbCrCastPts_" + idx;
    return "sbCrCastAb_" + idx;
  }
  return "";
}

function _sbCreatorJumpToValidationError(err) {
  if (!_sbCreatorDraft || !err) return;
  _sbCreatorError = String(err.message || "Please fix validation errors before continuing.");
  if (err.tab) _sbCreatorDraft.tab = err.tab;
  const structMatch = String(err.field || "").match(/^([a-zA-Z]+):(dur|trig|eff):(\d+)(?::(\d+))?$/);
  if (structMatch && (structMatch[2] === "dur" || structMatch[2] === "trig")) {
    const section = structMatch[1];
    const idx = Number(structMatch[3]);
    const list = section === "actions" ? _sbCreatorDraft.actions
      : section === "bonus" ? _sbCreatorDraft.bonusActions
      : section === "reaction" ? _sbCreatorDraft.reactions
      : (section === "legendary" || section === "legendaryLair") ? _sbCreatorDraft.legendary?.actions
      : section === "lair" ? _sbCreatorDraft.lair?.actions
      : section === "traits" ? _sbCreatorDraft.traits
      : null;
    if (Array.isArray(list) && list[idx] && typeof list[idx] === "object") {
      list[idx]._showMechanics = true;
    }
  }
  const focusId = _sbCreatorErrorFocusId(err);
  _renderStatblockCreator({
    preserveScroll: false,
    focusOverride: focusId
      ? { kind: "id", id: focusId, fallbackId: err.tab ? `sbCreatorTab_${err.tab}` : "statblockCreatorTitle" }
      : (err.tab ? { kind: "tab", tab: err.tab } : null)
  });
  const target = focusId ? getElementById(focusId) : null;
  if (target) {
    try { target.scrollIntoView({ block: "center" }); } catch {}
  }
}

function _sbFindLegendaryResistanceIndex(traits) {
  if (!Array.isArray(traits)) return -1;
  return traits.findIndex(tr => {
    if (!tr || typeof tr !== "object") return false;
    if (/^legendary\s+resistance\b/i.test(String(tr.name || "").trim())) return true;
    return Array.isArray(tr.effects) && tr.effects.some(ef => ef?.type === "actionGrant" && Boolean(ef.autoSucceedSave));
  });
}

function _ensureStatblockCreatorModal() {
  let dlg = getElementById("statblockCreatorModal");
  if (dlg) return dlg;
  dlg = document.createElement("dialog");
  dlg.id = "statblockCreatorModal";
  dlg.className = "sheetDialog modalCatalog creatorModal statblockCreatorModal";
  dlg.setAttribute("aria-labelledby", "statblockCreatorTitle");
  dlg.innerHTML = `
    <header class="top dialogHeader">
      <div class="sbCreatorHeadTitle">
        <h2 id="statblockCreatorTitle" tabindex="-1">New statblock</h2>
        <span id="sbCreatorSub" class="muted sbCreatorSub"></span>
      </div>
      <button type="button" id="closeStatblockCreator" class="dialogClose" aria-label="Close statblock creator"><svg class="dialogCloseIcon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M4 4L12 12M12 4L4 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
    </header>
    <nav id="sbCreatorTabs" class="sbCreatorTabs" role="tablist" aria-label="Statblock creator sections"></nav>
    <section id="sbCreatorParserWarnings" class="importWarning sbCreatorWarnings" role="status" aria-live="polite" aria-label="Parser warnings" hidden></section>
    <div id="sbCreatorBody" class="dialogBody sbCreatorBody" role="tabpanel"></div>
    <p id="sbCreatorError" class="danger sbCreatorError" role="alert" hidden></p>
    <footer class="row wrap dialogFooter sbCreatorFooter">
      <label id="sbCreatorNewSlotWrap" class="sbImportCheck" hidden>
        <input type="checkbox" id="sbCreatorNewSlot">
        <span id="sbCreatorNewSlotLabel">Save as a new local slot</span>
      </label>
      <div class="row wrap sbCreatorFooterActions">
        <button type="button" id="sbCreatorPrevBtn">Back</button>
        <button type="button" id="sbCreatorNextBtn">Next</button>
        <button type="button" id="cancelStatblockCreator">Cancel</button>
        <button type="button" id="saveStatblockCreator" class="restPrimary">Save statblock</button>
      </div>
    </footer>
  `;
  document.body.append(dlg);

  wireDialogDismissal(dlg, getElementById("closeStatblockCreator"));
  getElementById("cancelStatblockCreator").addEventListener("click", () => dlg.close());
  dlg.addEventListener("close", () => {
    const onCancel = _sbCreatorOnCancel;
    _sbCreatorOnSave = null;
    _sbCreatorOnCancel = null;
    _sbCreatorActionLabel = "";
    _sbCreatorParserWarnings = [];
    _sbCreatorParserWarningsDismissed = false;
    _updateSbCreatorWarningsBanner();
    const skip = Boolean(dlg._skipTriggerFocus);
    dlg._skipTriggerFocus = false;
    const trig = dlg._trigger;
    dlg._trigger = null;
    if (!skip && typeof onCancel === "function") { onCancel(); return; }
    if (!skip) {
      const fallback = getElementById("characterName") || getElementById("emptyNewStatblockBtn") || getElementById("sheetMenuBtn");
      restoreDialogFocus(trig, fallback);
    }
  });

  if (typeof wireRovingKeyNav === "function") {
    wireRovingKeyNav(getElementById("sbCreatorTabs"), {
      itemSelector: ".sbCreatorTab",
      orientation: "horizontal",
      wrap: true,
      isActiveTarget: el => Boolean(el?.classList?.contains("sbCreatorTab")),
      onSelect: target => {
        const nextTab = target?.dataset?.tab;
        if (!nextTab || !_sbCreatorDraft) return;
        _sbCreatorDraft.tab = nextTab;
        _renderStatblockCreator({ preserveScroll: false, focusOverride: { kind: "tab", tab: nextTab } });
        getElementById("sbCreatorBody")?.scrollTo({ top: 0 });
        triggerAurebeshDecodeFlash(getElementById("sbCreatorBody") || getElementById("sbCreatorTabs"));
      }
    });
  }

  getElementById("sbCreatorPrevBtn").addEventListener("click", () => {
    if (!_sbCreatorDraft) return;
    const idx = SB_CREATOR_TABS.findIndex(t => t.id === _sbCreatorDraft.tab);
    if (idx > 0) {
      _sbCreatorDraft.tab = SB_CREATOR_TABS[idx - 1].id;
      _renderStatblockCreator({ preserveScroll: false });
      getElementById("sbCreatorBody")?.scrollTo({ top: 0 });
      triggerAurebeshDecodeFlash(getElementById("sbCreatorBody") || getElementById("sbCreatorTabs"));
    }
  });
  getElementById("sbCreatorNextBtn").addEventListener("click", () => {
    if (!_sbCreatorDraft) return;
    const idx = SB_CREATOR_TABS.findIndex(t => t.id === _sbCreatorDraft.tab);
    if (idx >= 0 && idx < SB_CREATOR_TABS.length - 1) {
      _sbCreatorDraft.tab = SB_CREATOR_TABS[idx + 1].id;
      _renderStatblockCreator({ preserveScroll: false });
      getElementById("sbCreatorBody")?.scrollTo({ top: 0 });
      triggerAurebeshDecodeFlash(getElementById("sbCreatorBody") || getElementById("sbCreatorTabs"));
    }
  });

  getElementById("saveStatblockCreator").addEventListener("click", () => {
    if (!_sbCreatorDraft) return;
    const v = validateStatblockCreatorDraft(_sbCreatorDraft);
    if (!v.valid) {
      _sbCreatorJumpToValidationError(v.errors[0]);
      return;
    }
    _sbCreatorError = "";
    const asNewSlot = Boolean(getElementById("sbCreatorNewSlot")?.checked);
    const customSave = _sbCreatorOnSave;
    _sbCreatorOnSave = null;
    _sbCreatorOnCancel = null;
    _sbCreatorActionLabel = "";
    dlg._skipTriggerFocus = true;
    dlg.close();
    if (typeof customSave === "function") {
      customSave(buildStatblockFromDraft(_sbCreatorDraft));
      return;
    }
    saveStatblockDraftToState(_sbCreatorDraft, { asNewSlot })
      .then(() => {
        getElementById("characterName")?.focus();
      })
      .catch(err => {
        if (typeof notice !== "undefined") notice = err?.message || "Could not save statblock.";
        render();
      });
  });

  return dlg;
}

function _sbCreatorLabeledField(parent, labelText, controlEl, extraClass = "") {
  const wrap = document.createElement("label");
  wrap.className = "sbCreatorField" + (extraClass ? " " + extraClass : "");
  appendText(wrap, "span", labelText).className = "sbCreatorLabel";
  wrap.append(controlEl);
  parent.append(wrap);
  return wrap;
}

function _sbCreatorMakeInput(type, value, attrs = {}) {
  const el = document.createElement("input");
  el.type = type;
  el.value = value ?? "";
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null && v !== false) el.setAttribute(k, String(v));
  }
  return el;
}

const _sbCreatorExpandedPickers = new Set();

function _sbCreatorOptionPreview(value, kind) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (kind === "effectType") {
    return SB_CREATOR_EFFECT_TYPE_PREVIEWS[raw] || "";
  }
  if (kind === "triggerEvent") {
    return SB_CREATOR_TRIGGER_EVENTS.find(t => t.value === raw)?.preview || "";
  }
  if (kind === "reactionModifierKind") {
    return SB_CREATOR_REACTION_MODIFIER_KINDS.find(m => m.value === raw)?.preview || "";
  }
  if (kind === "condition") {
    const condMap = typeof SW5E_CONDITIONS !== "undefined" && SW5E_CONDITIONS ? SW5E_CONDITIONS : {};
    const titleKey = raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
    const direct = condMap[raw] || condMap[titleKey];
    if (direct) return String(direct).trim();
    const norm = raw.toLowerCase();
    for (const [k, v] of Object.entries(condMap)) {
      if (k.toLowerCase() === norm) return String(v).trim();
    }
    return "";
  }
  if (kind === "skill") {
    if (raw.toLowerCase() === "all") return "Applies to all 18 SW5e skill checks.";
    const rec = SB_CREATOR_SKILLS.find(s => s.name.toLowerCase() === raw.toLowerCase());
    if (!rec) return "";
    return `${rec.name} (${rec.ability}) — SW5e skill check governed by ${rec.ability}.`;
  }
  return "";
}

function _sbCreatorFirstLine(text) {
  const clean = String(text || "").split(/\r?\n/).map(s => s.trim()).find(Boolean) || "";
  const stripped = clean.replace(/^[-•*]\s+/, "");
  return stripped.length > 110 ? stripped.slice(0, 107).trimEnd() + "…" : stripped;
}

function _sbCreatorChoicePicker({
  id = "",
  label = "",
  options = [],
  value = "",
  kind = "",
  placeholder = "Search options…",
  expandKey = "",
  getLabel = null,
  getCategory = null,
  getPreview = null,
  extraActionBtn = null,
  onSelect
}) {
  const wrap = document.createElement("div");
  wrap.className = "creatorChoicePicker sbCreatorChoicePicker";
  if (id) wrap.id = id;
  wrap.dataset.sbPickerKind = kind;
  wrap.dataset.selectedValue = String(value || "");

  const resolvedLabel = opt => (getLabel ? getLabel(opt) : String(opt || ""));
  const resolvedPreview = opt => (getPreview ? getPreview(opt) : _sbCreatorOptionPreview(opt, kind));
  const isOpen = expandKey ? _sbCreatorExpandedPickers.has(expandKey) : false;

  const card = document.createElement("div");
  card.className = "choiceRowCard sbCreatorChoiceCard";
  const infoCol = document.createElement("div");
  appendText(infoCol, "strong", (label ? label + ": " : "") + (resolvedLabel(value) || "None"));
  const summaryLine = _sbCreatorFirstLine(resolvedPreview(value));
  if (summaryLine) {
    appendText(infoCol, "p", summaryLine).className = "muted";
  }

  const actions = document.createElement("div");
  actions.className = "sbCreatorPickerActions";
  const toggleBtn = appendText(actions, "button", isOpen ? "Hide" : (value ? "Change" : "Choose"));
  toggleBtn.type = "button";
  toggleBtn.className = "creatorChoiceToggleBtn";
  toggleBtn.setAttribute("aria-expanded", String(isOpen));
  if (id) toggleBtn.id = id + "_toggle";
  toggleBtn.addEventListener("click", () => {
    if (expandKey) {
      if (_sbCreatorExpandedPickers.has(expandKey)) _sbCreatorExpandedPickers.delete(expandKey);
      else _sbCreatorExpandedPickers.add(expandKey);
    }
    _renderStatblockCreator();
  });
  if (extraActionBtn) actions.append(extraActionBtn);
  card.append(infoCol, actions);
  wrap.append(card);

  if (isOpen) {
    const bodyWrap = document.createElement("div");
    bodyWrap.className = "creatorInlinePickerBody";
    if (options.length <= 14 && typeof createChoiceChipGroup === "function") {
      const chips = createChoiceChipGroup({
        options,
        selected: value ? [value] : [],
        multi: false,
        getLabel: resolvedLabel,
        getPreview: resolvedPreview,
        onToggle: opt => {
          if (expandKey) _sbCreatorExpandedPickers.delete(expandKey);
          if (onSelect) onSelect(opt);
        }
      });
      bodyWrap.append(chips.element || chips);
    } else {
      const picker = createSearchablePicker({
        options,
        value: value || "",
        placeholder,
        getLabel: resolvedLabel,
        getCategory,
        getPreview: resolvedPreview,
        onSelect: opt => {
          if (expandKey) _sbCreatorExpandedPickers.delete(expandKey);
          if (onSelect) onSelect(opt);
        }
      });
      bodyWrap.append(picker.element || picker);
    }
    wrap.append(bodyWrap);
  }
  return wrap;
}

function _sbCreatorPillGroup({
  id = "",
  label = "",
  options = [],
  value = "",
  multi = false,
  selected = [],
  onSelect = null,
  onToggle = null,
  groupDataset = null,
  optionDatasetKey = ""
}) {
  const wrap = document.createElement("div");
  wrap.className = "sbCreatorPillField";
  if (id) wrap.id = id;
  if (label) {
    const lbl = appendText(wrap, "span", label);
    lbl.className = "sbCreatorLabel";
  }
  const group = document.createElement("div");
  group.className = "pickerChips sbCreatorPillGroup";
  group.setAttribute("role", "group");
  if (label) group.setAttribute("aria-label", label);
  if (groupDataset && typeof groupDataset === "object") {
    for (const [k, v] of Object.entries(groupDataset)) group.dataset[k] = String(v);
  }
  const selSet = new Set(multi ? (Array.isArray(selected) ? selected : []) : [value]);
  options.forEach((opt, idx) => {
    const optVal = typeof opt === "string" ? opt : opt.value;
    const optLabel = typeof opt === "string" ? opt : opt.label;
    const isPressed = selSet.has(optVal);
    const btn = appendText(group, "button", optLabel);
    btn.type = "button";
    btn.className = "pickerChip";
    btn.dataset.value = String(optVal);
    if (optionDatasetKey) btn.dataset[optionDatasetKey] = String(optVal);
    if (id) btn.id = `${id}_${idx}`;
    btn.setAttribute("aria-pressed", String(isPressed));
    btn.addEventListener("click", () => {
      if (multi && typeof onToggle === "function") onToggle(optVal, !isPressed);
      else if (typeof onSelect === "function") onSelect(optVal);
    });
    group.append(btn);
  });
  wrap.append(group);
  return wrap;
}

function _sbCollectAvailableResourcePools(draft) {
  const seen = new Map();
  const addPool = (id, name, isShared = false) => {
    const cleanId = String(id || "").trim();
    if (!cleanId || seen.has(cleanId)) return;
    seen.set(cleanId, { id: cleanId, name: String(name || cleanId).trim(), isShared });
  };
  for (const sp of (Array.isArray(draft?.sharedPools) ? draft.sharedPools : [])) {
    const id = String(sp?.id || (sp?.name ? "sb_" + sbCreatorSlug(sp.name) : "")).trim();
    addPool(id, sp?.name || id, true);
  }
  const allEntries = [
    ...(Array.isArray(draft?.traits) ? draft.traits : []),
    ...(Array.isArray(draft?.actions) ? draft.actions : []),
    ...(Array.isArray(draft?.bonusActions) ? draft.bonusActions : []),
    ...(Array.isArray(draft?.reactions) ? draft.reactions : [])
  ];
  for (const item of allEntries) {
    for (const ef of (Array.isArray(item?.effects) ? item.effects : [])) {
      if (ef?.type === "resourcePool") {
        const id = String(ef.id || (ef.name ? "sb_" + sbCreatorSlug(ef.name) : "")).trim();
        addPool(id, ef.name || id, false);
      }
    }
  }
  return [...seen.values()];
}

function _sbCollectSiblingActionNames(draft) {
  const names = [];
  const seen = new Set();
  for (const act of (Array.isArray(draft?.actions) ? draft.actions : [])) {
    const n = String(act?.name || "").trim();
    if (!n || act.isMultiattack || seen.has(n)) continue;
    seen.add(n);
    names.push(n);
  }
  for (const blk of (Array.isArray(draft?.casting) ? draft.casting : [])) {
    for (const tier of (Array.isArray(blk?.powers) ? blk.powers : [])) {
      for (const pName of (Array.isArray(tier?.list) ? tier.list : [])) {
        const n = String(pName || "").trim();
        if (!n || seen.has(n)) continue;
        seen.add(n);
        names.push(n);
      }
    }
  }
  return names;
}

function _sbCreatorMakeSelect(options, value, attrs = {}) {
  const sel = document.createElement("select");
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null && v !== false) sel.setAttribute(k, String(v));
  }
  for (const optData of options) {
    const opt = document.createElement("option");
    if (typeof optData === "string") {
      opt.value = optData;
      opt.textContent = optData;
    } else {
      opt.value = optData.value;
      opt.textContent = optData.label;
    }
    sel.append(opt);
  }
  sel.value = value ?? "";
  return sel;
}

function _renderSbTabIdentity(body, d) {
  const grid = appendText(body, "div", "");
  grid.className = "sbCreatorGrid";

  // Name
  const nameIn = _sbCreatorMakeInput("text", d.name, {
    id: "sbCrName",
    placeholder: "e.g., Astromech Companion, Mandalorian Commando",
    maxlength: "120",
    autocomplete: "off"
  });
  nameIn.addEventListener("input", () => {
    d.name = nameIn.value;
    if (_sbCreatorError && d.name.trim()) {
      _sbCreatorError = "";
      _updateSbCreatorErrorBanner();
    }
    _updateSbCreatorHeader();
  });
  _sbCreatorLabeledField(grid, "Statblock name *", nameIn, "is-wide");

  // Source (full sourcebook names, default Homebrew)
  const isCustomSrc = !SB_CREATOR_SOURCES.includes(d.source);
  const srcOpts = [...SB_CREATOR_SOURCES, ...(isCustomSrc && d.source ? [d.source] : [])];
  const srcSel = _sbCreatorMakeSelect(srcOpts, d.source, { id: "sbCrSource" });
  srcSel.addEventListener("change", () => {
    d.source = sbCreatorNormalizeSource(srcSel.value);
    _updateSbCreatorHeader();
  });
  _sbCreatorLabeledField(grid, "Source", srcSel);

  // Encounter Form
  const formSel = _sbCreatorMakeSelect(SB_CREATOR_ENCOUNTER_FORMS, d.encounterForm, { id: "sbCrEncounterForm" });
  formSel.addEventListener("change", () => { d.encounterForm = formSel.value; d._taxonomyEdited = true; });
  _sbCreatorLabeledField(grid, "Encounter form", formSel);

  // Functional Family
  const famIn = _sbCreatorMakeInput("text", d.functionalFamily, {
    id: "sbCrFamily",
    placeholder: "e.g., Homebrew, Companions, Bounty Hunters",
    maxlength: "80"
  });
  famIn.addEventListener("input", () => { d.functionalFamily = famIn.value; d._taxonomyEdited = true; });
  _sbCreatorLabeledField(grid, "Functional family", famIn);

  // Sub-Family
  const subFamIn = _sbCreatorMakeInput("text", d.subFamily, {
    id: "sbCrSubFamily",
    placeholder: "e.g., Custom, Droid Companion",
    maxlength: "80"
  });
  subFamIn.addEventListener("input", () => { d.subFamily = subFamIn.value; d._taxonomyEdited = true; });
  _sbCreatorLabeledField(grid, "Sub-family", subFamIn);

  // Size
  const sizeSel = _sbCreatorMakeSelect(SB_CREATOR_SIZES, d.size, { id: "sbCrSize" });
  sizeSel.addEventListener("change", () => {
    d.size = sizeSel.value;
    if (d.hpAutoSync) {
      const nextDie = SB_CREATOR_SIZE_DIE[d.size] || 8;
      d.hpDieSize = nextDie;
      const calc = sbCreatorComputeHitDice(d.size, d.hpDiceCount, d.scores.Constitution, nextDie);
      d.hpAverage = calc.average;
      d.hpFormula = calc.formula;
    }
    _updateSbCreatorHeader();
  });
  _sbCreatorLabeledField(grid, "Size", sizeSel);

  // Creature Type
  const typeIn = _sbCreatorMakeInput("text", d.creatureType, {
    id: "sbCrCreatureType",
    list: "sbCrCreatureTypeList",
    placeholder: "humanoid, droid, beast...",
    maxlength: "60"
  });
  typeIn.addEventListener("input", () => { d.creatureType = typeIn.value; _updateSbCreatorHeader(); });
  _sbCreatorLabeledField(grid, "Creature type", typeIn);

  const typeDl = document.createElement("datalist");
  typeDl.id = "sbCrCreatureTypeList";
  for (const t of SB_CREATOR_CREATURE_TYPES) {
    const o = document.createElement("option");
    o.value = t;
    typeDl.append(o);
  }
  grid.append(typeDl);

  // Subtype / Tag
  const tagIn = _sbCreatorMakeInput("text", d.subtype, {
    id: "sbCrSubtype",
    placeholder: "e.g., human, Class IV, Mandalorian",
    maxlength: "60"
  });
  tagIn.addEventListener("input", () => { d.subtype = tagIn.value; _updateSbCreatorHeader(); });
  _sbCreatorLabeledField(grid, "Subtype / Tag (optional)", tagIn);

  // Alignment
  const alignIn = _sbCreatorMakeInput("text", d.alignment, {
    id: "sbCrAlignment",
    list: "sbCrAlignmentList",
    placeholder: "unaligned, balanced, chaotic dark...",
    maxlength: "60"
  });
  alignIn.addEventListener("input", () => { d.alignment = alignIn.value; _updateSbCreatorHeader(); });
  _sbCreatorLabeledField(grid, "Alignment", alignIn);

  const alignDl = document.createElement("datalist");
  alignDl.id = "sbCrAlignmentList";
  for (const a of SB_CREATOR_ALIGNMENTS) {
    const o = document.createElement("option");
    o.value = a;
    alignDl.append(o);
  }
  grid.append(alignDl);

  // Challenge Rating / XP / PB Card
  const crCard = appendText(body, "div", "");
  crCard.className = "sbCreatorCard";
  appendText(crCard, "h3", "Challenge Rating, XP & Proficiency Bonus");

  if (d.crMissing === true) {
    const crWarn = appendText(crCard, "div", "");
    crWarn.id = "sbCrMissingWarning";
    crWarn.className = "importWarning";
    crWarn.setAttribute("role", "status");
    crWarn.setAttribute("aria-live", "polite");
    const infLvl = Number.isInteger(d.crInferredFromLevel) && d.crInferredFromLevel >= 1 && d.crInferredFromLevel <= 20
      ? d.crInferredFromLevel
      : null;
    const warnMsg = infLvl
      ? `Challenge Rating was missing on import and inferred as CR ${d.cr} from level ${infLvl}. Select a Challenge Rating below or confirm CR ${d.cr} to clear this warning.`
      : `Challenge Rating was missing on import and defaulted to CR ${d.cr} (excluded from GM encounter XP budgets). Select a Challenge Rating below or confirm CR ${d.cr} to clear this warning.`;
    const warnText = appendText(crWarn, "p", warnMsg);
    warnText.style.margin = "0 0 8px";
    const confirmBtn = appendText(crWarn, "button", `Confirm CR ${d.cr}`);
    confirmBtn.type = "button";
    confirmBtn.id = "sbCrConfirmBtn";
    confirmBtn.className = "sbCreatorMiniBtn";
    confirmBtn.addEventListener("click", () => {
      d.crMissing = false;
      d.crInferredFromLevel = null;
      _renderStatblockCreator();
      getElementById("sbCrChallenge")?.focus({ preventScroll: true });
    });
  }

  const crGrid = appendText(crCard, "div", "");
  crGrid.className = "sbCreatorGrid sbCreatorCrGrid";

  const crOpts = SB_CREATOR_CR_TABLE.map(r => ({
    value: r.cr,
    label: `CR ${r.cr} (${r.xp.toLocaleString()} XP)`
  }));
  if (d.cr && !SB_CREATOR_CR_TABLE.some(r => r.cr === d.cr)) {
    const cm = sbCreatorCrMeta(d.cr);
    crOpts.push({ value: d.cr, label: `CR ${d.cr} (${cm.xp.toLocaleString()} XP)` });
  }
  const crSel = _sbCreatorMakeSelect(crOpts, d.cr, { id: "sbCrChallenge" });
  crSel.addEventListener("change", () => {
    d.cr = crSel.value;
    d.crMissing = false;
    d.crInferredFromLevel = null;
    const m = sbCreatorCrMeta(d.cr);
    if (!d.manualXp) d.xp = m.xp;
    if (!d.manualPb) d.proficiencyBonus = m.proficiencyBonus;
    _renderStatblockCreator();
  });
  _sbCreatorLabeledField(crGrid, "Challenge Rating", crSel);

  // XP with manual override
  const xpWrap = document.createElement("div");
  xpWrap.className = "sbCreatorOverrideField";
  const xpIn = _sbCreatorMakeInput("number", sbCreatorEffectiveXp(d), {
    id: "sbCrXp", min: "0", max: "999999", step: "10"
  });
  xpIn.disabled = !d.manualXp;
  xpIn.addEventListener("input", () => {
    d.xp = Math.max(0, Math.round(Number(xpIn.value) || 0));
    _updateSbCreatorHeader();
  });
  const xpChkLabel = document.createElement("label");
  xpChkLabel.className = "sbCreatorInlineCheck";
  const xpChk = _sbCreatorMakeInput("checkbox", "", { id: "sbCrManualXp" });
  xpChk.checked = Boolean(d.manualXp);
  xpChk.addEventListener("change", () => {
    d.manualXp = xpChk.checked;
    if (!d.manualXp) d.xp = sbCreatorCrMeta(d.cr).xp;
    _renderStatblockCreator();
  });
  xpChkLabel.append(xpChk, document.createTextNode("Manual XP"));
  xpWrap.append(xpIn, xpChkLabel);
  _sbCreatorLabeledField(crGrid, "Experience Points", xpWrap);

  // PB with manual override
  const pbWrap = document.createElement("div");
  pbWrap.className = "sbCreatorOverrideField";
  const pbIn = _sbCreatorMakeInput("number", sbCreatorEffectivePb(d), {
    id: "sbCrPb", min: "1", max: "12", step: "1"
  });
  pbIn.disabled = !d.manualPb;
  pbIn.addEventListener("input", () => {
    d.proficiencyBonus = Math.max(1, Math.min(12, Math.round(Number(pbIn.value) || 2)));
  });
  const pbChkLabel = document.createElement("label");
  pbChkLabel.className = "sbCreatorInlineCheck";
  const pbChk = _sbCreatorMakeInput("checkbox", "", { id: "sbCrManualPb" });
  pbChk.checked = Boolean(d.manualPb);
  pbChk.addEventListener("change", () => {
    d.manualPb = pbChk.checked;
    if (!d.manualPb) d.proficiencyBonus = sbCreatorCrMeta(d.cr).proficiencyBonus;
    _renderStatblockCreator();
  });
  pbChkLabel.append(pbChk, document.createTextNode("Manual Proficiency Bonus"));
  pbWrap.append(pbIn, pbChkLabel);
  _sbCreatorLabeledField(crGrid, "Proficiency Bonus", pbWrap);

  // Opt-In CR Re-Scaling Assistant (Pass 6R.7c: non-destructive preview + apply + revert)
  const scaleBar = appendText(crCard, "div", "");
  scaleBar.className = "sbCreatorCrScaleBar";

  const scaleToggleBtn = appendText(scaleBar, "button", _sbCreatorScaleOpen ? "Hide CR scaler" : "Scale stats to CR");
  scaleToggleBtn.type = "button";
  scaleToggleBtn.id = "sbCrScaleToggleBtn";
  scaleToggleBtn.className = "sbCreatorMiniBtn";
  scaleToggleBtn.setAttribute("aria-expanded", String(_sbCreatorScaleOpen));
  scaleToggleBtn.addEventListener("click", () => {
    _sbCreatorScaleOpen = !_sbCreatorScaleOpen;
    if (_sbCreatorScaleOpen) {
      const baseCr = d._crBaselineCr || d.cr;
      _sbCreatorScaleTarget = (d.cr && d.cr !== baseCr) ? d.cr : sbCreatorNextCrStep(d.cr);
    }
    _renderStatblockCreator();
    if (_sbCreatorScaleOpen) getElementById("sbCrScaleTarget")?.focus({ preventScroll: true });
  });

  if (d._crScaleRevert) {
    const badge = appendText(scaleBar, "span", `Scaled CR ${d._crScaleRevert.fromCr} → ${d._crScaleRevert.toCr}`);
    badge.id = "sbCrScaleStatusBadge";
    badge.className = "sbCreatorCrScaleBadge";

    const revertBtn = appendText(scaleBar, "button", "Revert scale");
    revertBtn.type = "button";
    revertBtn.id = "sbCrScaleRevertBtn";
    revertBtn.className = "sbCreatorMiniBtn";
    revertBtn.addEventListener("click", () => {
      sbCreatorRevertCrScale(d);
      _sbCreatorScaleOpen = false;
      _sbCreatorScaleTarget = "";
      _renderStatblockCreator();
      getElementById("sbCrScaleToggleBtn")?.focus({ preventScroll: true });
    });
  }

  if (_sbCreatorScaleOpen) {
    const baseCr = (d._crBaselineCr && d._crBaselineCr !== d.cr) ? d._crBaselineCr : d.cr;
    const targetCr = _sbCreatorScaleTarget || sbCreatorNextCrStep(baseCr);
    const preview = sbCreatorPreviewCrScale(d, targetCr, { fromCr: baseCr });

    const panel = appendText(crCard, "section", "");
    panel.id = "sbCrScalePanel";
    panel.className = "sbCreatorCrScalePanel";
    panel.setAttribute("aria-label", "Scale stats to Challenge Rating");

    const pHead = appendText(panel, "div", "");
    pHead.className = "sbCreatorCrScaleHead";
    const pTitle = appendText(pHead, "strong", `Proportional SW5e CR Scaling (from CR ${preview.fromCr})`);
    pTitle.className = "sbCreatorCrScaleTitle";

    const targetSel = _sbCreatorMakeSelect(crOpts, preview.toCr, { id: "sbCrScaleTarget", "aria-label": "Target Challenge Rating" });
    targetSel.addEventListener("change", () => {
      _sbCreatorScaleTarget = targetSel.value;
      _renderStatblockCreator();
      getElementById("sbCrScaleTarget")?.focus({ preventScroll: true });
    });
    _sbCreatorLabeledField(panel, "Target Challenge Rating", targetSel);

    const fmtDelta = (n) => (n > 0 ? `+${n}` : (n < 0 ? `−${Math.abs(n)}` : "0"));
    const previewGrid = appendText(panel, "div", "");
    previewGrid.id = "sbCrScalePreview";
    previewGrid.className = "sbCreatorCrScaleGrid";

    const addPreviewRow = (label, beforeStr, afterStr, deltaNum) => {
      const row = appendText(previewGrid, "div", "");
      row.className = "sbCreatorCrScaleRow";
      const lbl = appendText(row, "span", label);
      lbl.className = "sbCreatorCrScaleLabel";
      const val = appendText(row, "span", `${beforeStr} → ${afterStr}`);
      val.className = "sbCreatorCrScaleVal";
      if (deltaNum !== null && deltaNum !== undefined) {
        const dEl = appendText(row, "span", fmtDelta(deltaNum));
        dEl.className = "sbCreatorCrScaleDelta" + (deltaNum > 0 ? " is-up" : (deltaNum < 0 ? " is-down" : ""));
      }
    };

    addPreviewRow("Proficiency Bonus", `+${preview.pb.before}`, `+${preview.pb.after}`, preview.pb.after - preview.pb.before);
    addPreviewRow("Armor Class", String(preview.ac.before), String(preview.ac.after), preview.ac.after - preview.ac.before);
    const hpBeforeTxt = preview.hp.beforeFormula
      ? `${preview.hp.before} (${sbCreatorFormatFormulaDisplay(preview.hp.beforeFormula)})`
      : String(preview.hp.before);
    const hpAfterTxt = preview.hp.afterFormula
      ? `${preview.hp.after} (${sbCreatorFormatFormulaDisplay(preview.hp.afterFormula)})`
      : String(preview.hp.after);
    addPreviewRow("Hit Points", hpBeforeTxt, hpAfterTxt, preview.hp.after - preview.hp.before);

    if (preview.attacks.length) {
      for (const a of preview.attacks) {
        const hitBefore = a.hits.map(h => `${h.beforeAverage}${h.beforeFormula ? ` (${sbCreatorFormatFormulaDisplay(h.beforeFormula)})` : ""}`).join(" + ");
        const hitAfter = a.hits.map(h => `${h.afterAverage}${h.afterFormula ? ` (${sbCreatorFormatFormulaDisplay(h.afterFormula)})` : ""}`).join(" + ");
        const bTxt = `${sbCreatorSigned(a.beforeToHit)} to hit${hitBefore ? ` · ${hitBefore}` : ""}`;
        const aTxt = `${sbCreatorSigned(a.afterToHit)} to hit${hitAfter ? ` · ${hitAfter}` : ""}`;
        addPreviewRow(`Attack · ${a.name}`, bTxt, aTxt, a.afterToHit - a.beforeToHit);
      }
    } else {
      const noAtk = appendText(previewGrid, "div", "Attacks: none on this statblock yet");
      noAtk.className = "sbCreatorCrScaleMuted";
    }

    if (preview.actionSaves.length) {
      for (const sv of preview.actionSaves) {
        const lbl = sv.ability ? `Save DC · ${sv.name} (${sv.ability})` : `Save DC · ${sv.name}`;
        addPreviewRow(lbl, `DC ${sv.beforeDC}`, `DC ${sv.afterDC}`, sv.afterDC - sv.beforeDC);
      }
    }

    if (preview.casting.length) {
      for (const c of preview.casting) {
        addPreviewRow(
          c.label,
          `DC ${c.beforeDC}, ${sbCreatorSigned(c.beforeAttack)}`,
          `DC ${c.afterDC}, ${sbCreatorSigned(c.afterAttack)}`,
          c.afterDC - c.beforeDC
        );
      }
    } else if (!preview.actionSaves.length) {
      const noDc = appendText(previewGrid, "div", "Save DCs & Casting: none on this statblock yet");
      noDc.className = "sbCreatorCrScaleMuted";
    }

    const note = appendText(panel, "p", "Preview only until applied. Every field stays freely editable afterward, and you can revert in one click.");
    note.className = "sbCreatorCrScaleNote";

    const actions = appendText(panel, "div", "");
    actions.className = "sbCreatorCrScaleActions";

    const applyBtn = appendText(actions, "button", `Apply CR ${preview.toCr} scaling`);
    applyBtn.type = "button";
    applyBtn.id = "sbCrScaleApplyBtn";
    applyBtn.className = "primary";
    applyBtn.disabled = !preview.hasChanges;
    if (!preview.hasChanges) {
      attachInlineDisabledHint(applyBtn, "sbCrScaleDisabledHint", {
        container: panel,
        tag: "p",
        initialText: "Choose a different target CR to preview scaling changes"
      });
    }
    applyBtn.addEventListener("click", () => {
      const res = sbCreatorApplyCrScale(d, preview.toCr, { fromCr: baseCr });
      if (res.applied) {
        d.crMissing = false;
        d.crInferredFromLevel = null;
        _sbCreatorScaleOpen = false;
        _sbCreatorScaleTarget = "";
        _renderStatblockCreator();
        getElementById("sbCrScaleRevertBtn")?.focus({ preventScroll: true });
      }
    });

    const cancelBtn = appendText(actions, "button", "Cancel");
    cancelBtn.type = "button";
    cancelBtn.id = "sbCrScaleCancelBtn";
    cancelBtn.addEventListener("click", () => {
      _sbCreatorScaleOpen = false;
      _sbCreatorScaleTarget = "";
      _renderStatblockCreator();
      getElementById("sbCrScaleToggleBtn")?.focus({ preventScroll: true });
    });
  }

  // Notes
  const notesTa = document.createElement("textarea");
  notesTa.id = "sbCrNotes";
  notesTa.rows = 3;
  notesTa.className = "sbCreatorTextarea";
  notesTa.placeholder = "Optional lore, tactics, or companion scaling notes...";
  notesTa.value = d.notes || "";
  notesTa.addEventListener("input", () => { d.notes = notesTa.value; });
  _sbCreatorLabeledField(body, "Notes (optional)", notesTa, "is-wide");
}

function _renderSbTabCombat(body, d) {
  // AC & HP row
  const topGrid = appendText(body, "div", "");
  topGrid.className = "sbCreatorSplitCards";

  // AC Card
  const acCard = appendText(topGrid, "div", "");
  acCard.className = "sbCreatorCard";
  appendText(acCard, "h3", "Armor Class");
  const acRow = appendText(acCard, "div", "");
  acRow.className = "sbCreatorAcStack";
  const acValIn = _sbCreatorMakeInput("number", d.acValue, { id: "sbCrAc", min: "1", max: "40" });
  acValIn.addEventListener("input", () => {
    const raw = Number(acValIn.value);
    d.acValue = acValIn.value.trim() !== "" && Number.isFinite(raw) ? Math.round(raw) : 0;
  });
  _sbCreatorLabeledField(acRow, "AC value *", acValIn);
  const acSrcIn = _sbCreatorMakeInput("text", d.acSource, {
    id: "sbCrAcSource",
    placeholder: "e.g., natural armor, composite armor",
    maxlength: "80"
  });
  acSrcIn.addEventListener("input", () => { d.acSource = acSrcIn.value; });
  _sbCreatorLabeledField(acRow, "Armor / Source note", acSrcIn);

  // HP Card with Hit-Dice Calculator
  const hpCard = appendText(topGrid, "div", "");
  hpCard.className = "sbCreatorCard";
  appendText(hpCard, "h3", "Hit Points & Hit-Dice Calculator");
  const hpRow = appendText(hpCard, "div", "");
  hpRow.className = "sbCreatorGrid";
  const hpAvgIn = _sbCreatorMakeInput("number", d.hpAverage, { id: "sbCrHpAverage", min: "1", max: "9999" });
  hpAvgIn.addEventListener("input", () => {
    const raw = Number(hpAvgIn.value);
    d.hpAverage = hpAvgIn.value.trim() !== "" && Number.isFinite(raw) ? Math.round(raw) : 0;
    d.hpAutoSync = false;
  });
  _sbCreatorLabeledField(hpRow, "Average / Max HP *", hpAvgIn);
  const hpFormIn = _sbCreatorMakeInput("text", d.hpFormula, {
    id: "sbCrHpFormula",
    placeholder: "e.g., 8d8 + 16",
    maxlength: "40"
  });
  hpFormIn.addEventListener("input", () => {
    d.hpFormula = hpFormIn.value;
    d.hpAutoSync = false;
  });
  _sbCreatorLabeledField(hpRow, "Hit-dice formula", hpFormIn);

  const hdCalcRow = appendText(hpCard, "div", "");
  hdCalcRow.className = "sbCreatorHdCalc";
  const hdCountIn = _sbCreatorMakeInput("number", d.hpDiceCount, { id: "sbCrHdCount", min: "1", max: "99" });
  const hdDieSel = _sbCreatorMakeSelect(
    [4, 6, 8, 10, 12, 20].map(n => ({ value: String(n), label: "d" + n })),
    String(d.hpDieSize || SB_CREATOR_SIZE_DIE[d.size] || 8),
    { id: "sbCrHdDie" }
  );
  const hdPreview = appendText(hpCard, "div", "");
  hdPreview.id = "sbCrHdPreview";
  hdPreview.className = "sbCreatorHdPreview";

  const refreshHdCalc = (applyToHp) => {
    d.hpDiceCount = Math.max(1, Math.min(99, Math.round(Number(hdCountIn.value) || 1)));
    d.hpDieSize = Number(hdDieSel.value) || 8;
    const calc = sbCreatorComputeHitDice(d.size, d.hpDiceCount, d.scores.Constitution, d.hpDieSize);
    hdPreview.replaceChildren();
    renderFormulaBanner(hdPreview, calc.formulaSpec);
    if (applyToHp) {
      d.hpAverage = calc.average;
      d.hpFormula = calc.formula;
      d.hpAutoSync = true;
      hpAvgIn.value = String(calc.average);
      hpFormIn.value = calc.formula;
    }
  };

  hdCountIn.addEventListener("input", () => refreshHdCalc(true));
  hdDieSel.addEventListener("change", () => refreshHdCalc(true));
  const applyHdBtn = appendText(hdCalcRow, "button", "Apply formula");
  applyHdBtn.type = "button";
  applyHdBtn.id = "sbCrApplyHdBtn";
  applyHdBtn.addEventListener("click", () => refreshHdCalc(true));

  hdCalcRow.prepend(
    (() => { const w = document.createElement("label"); w.className = "sbCreatorMiniField"; appendText(w, "span", "Dice"); w.append(hdCountIn); return w; })(),
    (() => { const w = document.createElement("label"); w.className = "sbCreatorMiniField"; appendText(w, "span", "Die"); w.append(hdDieSel); return w; })()
  );
  refreshHdCalc(false);

  const deathSavesLabel = document.createElement("label");
  deathSavesLabel.className = "sbCreatorInlineCheck";
  const deathSavesChk = _sbCreatorMakeInput("checkbox", "", { id: "sbCrUsesDeathSaves" });
  deathSavesChk.checked = Boolean(d.usesDeathSaves);
  deathSavesChk.addEventListener("change", () => {
    d.usesDeathSaves = deathSavesChk.checked;
  });
  deathSavesLabel.append(deathSavesChk, document.createTextNode("Uses death saving throws"));
  hpCard.append(deathSavesLabel);

  // Speeds Card
  const spdCard = appendText(body, "div", "");
  spdCard.className = "sbCreatorCard";
  const spdHead = appendText(spdCard, "div", "");
  spdHead.className = "sbCreatorCardHead";
  appendText(spdHead, "h3", "Speeds (ft.)");
  const spdPreview = appendText(spdHead, "span", sbCreatorFormatSpeedRaw(d.speed));
  spdPreview.id = "sbCrSpeedPreview";
  spdPreview.className = "muted";

  const spdGrid = appendText(spdCard, "div", "");
  spdGrid.className = "sbCreatorSpeedGrid";
  for (const [key, label] of [["walk", "Walk"], ["climb", "Climb"], ["swim", "Swim"], ["fly", "Fly"], ["burrow", "Burrow"], ["crawl", "Crawl"]]) {
    const inp = _sbCreatorMakeInput("number", d.speed[key] ?? 0, {
      id: "sbCrSpeed_" + key, min: "0", max: "300", step: "5"
    });
    inp.addEventListener("input", () => {
      d.speed[key] = Math.max(0, Math.round(Number(inp.value) || 0));
      if (key === "fly" && d.speed.fly === 0) d.speed.hover = false;
      const hoverChk = getElementById("sbCrSpeedHover");
      const hoverHint = getElementById("sbCrHoverHint");
      if (hoverChk) {
        hoverChk.disabled = !(d.speed.fly > 0);
        hoverChk.checked = Boolean(d.speed.hover && d.speed.fly > 0);
        if (hoverChk.disabled) hoverChk.setAttribute("aria-describedby", "sbCrHoverHint");
        else hoverChk.removeAttribute("aria-describedby");
      }
      if (hoverHint) hoverHint.hidden = d.speed.fly > 0;
      spdPreview.textContent = sbCreatorFormatSpeedRaw(d.speed);
    });
    _sbCreatorLabeledField(spdGrid, label, inp);
  }
  const hoverLabel = document.createElement("label");
  hoverLabel.className = "sbCreatorInlineCheck sbCreatorHoverCheck";
  const hoverChk = _sbCreatorMakeInput("checkbox", "", { id: "sbCrSpeedHover" });
  hoverChk.checked = Boolean(d.speed.hover && d.speed.fly > 0);
  hoverChk.disabled = !(d.speed.fly > 0);
  if (hoverChk.disabled) hoverChk.setAttribute("aria-describedby", "sbCrHoverHint");
  hoverChk.addEventListener("change", () => {
    d.speed.hover = hoverChk.checked;
    spdPreview.textContent = sbCreatorFormatSpeedRaw(d.speed);
  });
  hoverLabel.append(hoverChk, document.createTextNode("Hover"));
  const hoverHint = appendText(hoverLabel, "span", "(fly > 0 ft.)");
  hoverHint.id = "sbCrHoverHint";
  hoverHint.className = "modalDisabledHint";
  hoverHint.hidden = d.speed.fly > 0;
  spdGrid.append(hoverLabel);

  // 6 Ability Scores Card
  const abCard = appendText(body, "div", "");
  abCard.className = "sbCreatorCard";
  appendText(abCard, "h3", "Ability Scores");
  const abGrid = appendText(abCard, "div", "");
  abGrid.className = "sbCreatorAbilityGrid";
  for (const { key, short } of SB_CREATOR_ABILITIES) {
    const cell = appendText(abGrid, "div", "");
    cell.className = "sbCreatorAbTile";
    appendText(cell, "label", short).setAttribute("for", "sbCrScore_" + key);
    const modEl = appendText(cell, "strong", sbCreatorSigned(sbCreatorAbilityMod(d.scores[key])));
    modEl.className = "sbCreatorAbMod";
    modEl.id = "sbCrMod_" + key;
    const scIn = _sbCreatorMakeInput("number", d.scores[key], {
      id: "sbCrScore_" + key, min: "1", max: "30", "aria-label": key + " score"
    });
    scIn.addEventListener("input", () => {
      const raw = Number(scIn.value);
      const val = scIn.value.trim() !== "" && Number.isFinite(raw) ? Math.max(1, Math.min(30, Math.round(raw))) : 10;
      d.scores[key] = val;
      modEl.textContent = sbCreatorSigned(sbCreatorAbilityMod(val));
      if (key === "Constitution") {
        refreshHdCalc(Boolean(d.hpAutoSync));
      }
    });
    cell.append(scIn);
  }
}

function _renderSbTabSavesSkills(body, d) {
  const pb = sbCreatorEffectivePb(d);

  // Saving Throws Card
  const savesCard = appendText(body, "div", "");
  savesCard.className = "sbCreatorCard";
  const savesHead = appendText(savesCard, "div", "");
  savesHead.className = "sbCreatorCardHead";
  appendText(savesHead, "h3", "Saving Throws");
  appendText(savesHead, "span", `Proficiency Bonus +${pb}`).className = "muted";

  const saveGrid = appendText(savesCard, "div", "");
  saveGrid.className = "sbCreatorSaveRows";
  for (const { key } of SB_CREATOR_ABILITIES) {
    const entry = d.saves[key] || { mode: "none", custom: sbCreatorAbilityMod(d.scores[key]) + pb };
    const row = appendText(saveGrid, "div", "");
    row.className = "sbCreatorSkillRow";
    appendText(row, "span", key).className = "sbCreatorSkillName";

    const modeSel = _sbCreatorMakeSelect([
      { value: "none", label: "Not proficient" },
      { value: "proficient", label: "Proficient" },
      { value: "custom", label: "Custom" }
    ], entry.mode, { id: "sbCrSaveMode_" + key, "aria-label": key + " saving throw proficiency" });

    const customIn = _sbCreatorMakeInput("number", entry.custom ?? (sbCreatorAbilityMod(d.scores[key]) + pb), {
      id: "sbCrSaveCustom_" + key, min: "-20", max: "40", "aria-label": key + " custom saving throw bonus"
    });
    customIn.hidden = entry.mode !== "custom";
    customIn.className = "sbCreatorCustomBonus";

    const bonus = sbCreatorComputeSaveBonus(key, entry, d.scores, pb);
    const totalVal = bonus !== null ? bonus : sbCreatorAbilityMod(d.scores[key]);
    const totalEl = appendText(row, "strong", sbCreatorSigned(totalVal));
    totalEl.className = "sbCreatorBonusReadout" + (bonus !== null ? " is-proficient" : " muted");

    const syncRow = () => {
      const next = { mode: modeSel.value, custom: Math.round(Number(customIn.value) || 0) };
      if (next.mode === "none") delete d.saves[key];
      else d.saves[key] = next;
      customIn.hidden = next.mode !== "custom";
      const nb = sbCreatorComputeSaveBonus(key, next, d.scores, pb);
      totalEl.textContent = sbCreatorSigned(nb !== null ? nb : sbCreatorAbilityMod(d.scores[key]));
      totalEl.className = "sbCreatorBonusReadout" + (nb !== null ? " is-proficient" : " muted");
    };
    modeSel.addEventListener("change", () => {
      if (modeSel.value === "custom") {
        const prev = sbCreatorComputeSaveBonus(key, d.saves[key], d.scores, pb);
        const fallback = prev !== null ? prev : (sbCreatorAbilityMod(d.scores[key]) + pb);
        if (customIn.value.trim() === "" || !Number.isFinite(Number(customIn.value))) {
          customIn.value = String(fallback);
        }
      }
      syncRow();
    });
    customIn.addEventListener("input", syncRow);

    row.append(modeSel, customIn, totalEl);
  }

  // Skills Card
  const skillsCard = appendText(body, "div", "");
  skillsCard.className = "sbCreatorCard";
  const skillsHead = appendText(skillsCard, "div", "");
  skillsHead.className = "sbCreatorCardHead";
  appendText(skillsHead, "h3", "Skills");
  const filterIn = _sbCreatorMakeInput("search", _sbCreatorSkillFilter, {
    id: "sbCrSkillSearch",
    placeholder: "Filter skills...",
    "aria-label": "Filter skills",
    autocomplete: "off"
  });
  filterIn.className = "sbCreatorSkillFilter";
  skillsHead.append(filterIn);

  const skillList = appendText(skillsCard, "div", "");
  skillList.className = "sbCreatorSkillRows";

  const renderSkillRows = () => {
    skillList.replaceChildren();
    const q = _sbCreatorSkillFilter.trim().toLowerCase();
    for (const sk of SB_CREATOR_SKILLS) {
      if (q && !sk.name.toLowerCase().includes(q) && !sk.ability.toLowerCase().includes(q)) continue;
      const entry = d.skills[sk.name] || { mode: "none", custom: sbCreatorAbilityMod(d.scores[sk.ability]) + pb };
      const row = appendText(skillList, "div", "");
      row.className = "sbCreatorSkillRow";
      const lbl = appendText(row, "span", "");
      lbl.className = "sbCreatorSkillName";
      appendText(lbl, "span", sk.name);
      appendText(lbl, "small", ` (${sk.ability})`).className = "muted";

      const modeSel = _sbCreatorMakeSelect([
        { value: "none", label: "None" },
        { value: "proficient", label: "Proficient" },
        { value: "expertise", label: "Expertise" },
        { value: "custom", label: "Custom" }
      ], entry.mode, { id: "sbCrSkillMode_" + sk.name.replace(/\s+/g, ""), "aria-label": sk.name + " proficiency" });

      const customIn = _sbCreatorMakeInput("number", entry.custom ?? (sbCreatorAbilityMod(d.scores[sk.ability]) + pb), {
        id: "sbCrSkillCustom_" + sk.name.replace(/\s+/g, ""), min: "-20", max: "40", "aria-label": sk.name + " custom bonus"
      });
      customIn.hidden = entry.mode !== "custom";
      customIn.className = "sbCreatorCustomBonus";

      const bonus = sbCreatorComputeSkillBonus(sk.name, entry, d.scores, pb);
      const totalVal = bonus !== null ? bonus : sbCreatorAbilityMod(d.scores[sk.ability]);
      const totalEl = appendText(row, "strong", sbCreatorSigned(totalVal));
      totalEl.className = "sbCreatorBonusReadout" + (bonus !== null ? " is-proficient" : " muted");

      const syncSk = () => {
        const next = { mode: modeSel.value, custom: Math.round(Number(customIn.value) || 0) };
        if (next.mode === "none") delete d.skills[sk.name];
        else d.skills[sk.name] = next;
        customIn.hidden = next.mode !== "custom";
        const nb = sbCreatorComputeSkillBonus(sk.name, next, d.scores, pb);
        totalEl.textContent = sbCreatorSigned(nb !== null ? nb : sbCreatorAbilityMod(d.scores[sk.ability]));
        totalEl.className = "sbCreatorBonusReadout" + (nb !== null ? " is-proficient" : " muted");
      };
      modeSel.addEventListener("change", () => {
        if (modeSel.value === "custom") {
          const prev = sbCreatorComputeSkillBonus(sk.name, d.skills[sk.name], d.scores, pb);
          const fallback = prev !== null ? prev : (sbCreatorAbilityMod(d.scores[sk.ability]) + pb);
          if (prev !== null || customIn.value.trim() === "" || !Number.isFinite(Number(customIn.value))) {
            customIn.value = String(fallback);
          }
        }
        syncSk();
      });
      customIn.addEventListener("input", syncSk);

      row.append(modeSel, customIn, totalEl);
    }
  };
  filterIn.addEventListener("input", () => {
    _sbCreatorSkillFilter = filterIn.value;
    renderSkillRows();
  });
  renderSkillRows();
}

function _renderSbChipPickerCard(parent, title, pool, selectedList, customKey, draft, placeholder, idPrefix) {
  const card = appendText(parent, "div", "");
  card.className = "sbCreatorCard";
  appendText(card, "h3", title);
  const chips = appendText(card, "div", "");
  chips.className = "pickerChips";
  chips.setAttribute("role", "group");
  chips.setAttribute("aria-label", title);

  for (const item of pool) {
    const label = item.charAt(0).toUpperCase() + item.slice(1);
    const btn = appendText(chips, "button", label);
    btn.type = "button";
    btn.className = "pickerChip";
    btn.dataset.val = item;
    btn.id = `${idPrefix}_${item}`;
    const isSelected = selectedList.includes(item);
    btn.setAttribute("aria-pressed", String(isSelected));
    btn.addEventListener("click", () => {
      const idx = selectedList.indexOf(item);
      if (idx >= 0) selectedList.splice(idx, 1);
      else selectedList.push(item);
      btn.setAttribute("aria-pressed", String(selectedList.includes(item)));
    });
  }

  const customIn = _sbCreatorMakeInput("text", draft[customKey] || "", {
    id: idPrefix + "_custom",
    placeholder,
    maxlength: "180"
  });
  customIn.addEventListener("input", () => { draft[customKey] = customIn.value; });
  _sbCreatorLabeledField(card, "Custom / conditional entries (semicolon-separated)", customIn, "is-wide");
}

function _renderSbTabDefenses(body, d) {
  _renderSbChipPickerCard(
    body, "Damage Vulnerabilities", SB_CREATOR_DAMAGE_TYPES,
    d.damageVulnerabilities, "damageVulnerabilitiesCustom", d,
    "e.g., ion from heavy weapons", "sbCrVuln"
  );
  _renderSbChipPickerCard(
    body, "Damage Resistances", SB_CREATOR_DAMAGE_TYPES,
    d.damageResistances, "damageResistancesCustom", d,
    "e.g., kinetic and energy from nonenhanced weapons", "sbCrRes"
  );
  _renderSbChipPickerCard(
    body, "Damage Immunities", SB_CREATOR_DAMAGE_TYPES,
    d.damageImmunities, "damageImmunitiesCustom", d,
    "e.g., necrotic while in shadow", "sbCrImm"
  );
  _renderSbChipPickerCard(
    body, "Condition Immunities", SB_CREATOR_CONDITIONS,
    d.conditionImmunities, "conditionImmunitiesCustom", d,
    "e.g., custom condition", "sbCrCondImm"
  );

  // Qualified Damage Defenses (8.0d defense.sourceFilter + bypass[])
  if (!Array.isArray(d.qualifiedDefenses)) d.qualifiedDefenses = [];
  const qdCard = appendText(body, "div", "");
  qdCard.className = "sbCreatorCard";
  qdCard.id = "sbCrQualifiedDefensesCard";
  const qdHead = appendText(qdCard, "div", "");
  qdHead.className = "sbCreatorCardHead";
  appendText(qdHead, "h3", `Qualified Damage Defenses (${d.qualifiedDefenses.length})`);
  const addQdBtn = appendText(qdHead, "button", "+ Add qualified defense");
  addQdBtn.type = "button";
  addQdBtn.id = "sbCrAddQualDefBtn";
  addQdBtn.addEventListener("click", () => {
    d.qualifiedDefenses.push({
      kind: "resistance",
      damageType: "kinetic",
      sourceFilter: "unenhancedWeapons",
      bypass: ["enhanced"],
      condition: "",
      _raw: null,
      _edited: true
    });
    _renderStatblockCreator();
  });

  if (!d.qualifiedDefenses.length) {
    appendText(qdCard, "p", "No qualified defenses yet. Add source-filtered defenses (e.g., kinetic resistance from unenhanced weapons, bypassed by enhanced weapons).").className = "muted sbCreatorEmptyHint";
  } else {
    const qdList = appendText(qdCard, "div", "");
    qdList.className = "sbCreatorTraitList";
    d.qualifiedDefenses.forEach((qd, qIdx) => {
      const qRow = appendText(qdList, "div", "");
      qRow.className = "sbCreatorMechRow";
      const qTop = appendText(qRow, "div", "");
      qTop.className = "sbCreatorMechRowHead";
      appendText(qTop, "strong", `Qualified Defense #${qIdx + 1}`);
      const rmQd = appendText(qTop, "button", "Remove");
      rmQd.type = "button";
      rmQd.className = "sbCreatorRemoveBtn";
      rmQd.id = `sbCrQualDefRm_${qIdx}`;
      rmQd.addEventListener("click", () => {
        d.qualifiedDefenses.splice(qIdx, 1);
        _renderStatblockCreator();
      });

      const qKindPills = _sbCreatorPillGroup({
        id: `sbCrQualDefKind_${qIdx}`,
        label: "Defense kind",
        options: [
          { value: "resistance", label: "Resistance" },
          { value: "immunity", label: "Immunity" },
          { value: "vulnerability", label: "Vulnerability" }
        ],
        value: qd.kind || "resistance",
        onSelect: val => { qd.kind = val; qd._edited = true; _renderStatblockCreator(); }
      });
      qRow.append(qKindPills);

      const qDtPills = _sbCreatorPillGroup({
        id: `sbCrQualDefType_${qIdx}`,
        label: "Damage type",
        options: SB_CREATOR_DAMAGE_TYPES.map(dt => ({ value: dt, label: dt.charAt(0).toUpperCase() + dt.slice(1) })),
        value: qd.damageType || "kinetic",
        onSelect: val => { qd.damageType = val; qd._edited = true; _renderStatblockCreator(); }
      });
      qRow.append(qDtPills);

      const qSfPills = _sbCreatorPillGroup({
        id: `sbCrQualDefFilter_${qIdx}`,
        label: "Source filter",
        options: SB_CREATOR_DEFENSE_SOURCE_FILTERS,
        value: qd.sourceFilter || "any",
        onSelect: val => { qd.sourceFilter = val; qd._edited = true; _renderStatblockCreator(); }
      });
      qRow.append(qSfPills);

      const qBypassPills = _sbCreatorPillGroup({
        id: `sbCrQualDefBypass_${qIdx}`,
        label: "Bypassed by",
        options: SB_CREATOR_DEFENSE_BYPASSES,
        multi: true,
        selected: Array.isArray(qd.bypass) ? qd.bypass : [],
        onToggle: (val, checked) => {
          const cur = new Set(Array.isArray(qd.bypass) ? qd.bypass : []);
          if (checked) cur.add(val);
          else cur.delete(val);
          qd.bypass = [...cur];
          qd._edited = true;
          _renderStatblockCreator();
        }
      });
      qRow.append(qBypassPills);

      const qCondIn = _sbCreatorMakeInput("text", qd.condition || "", {
        id: `sbCrQualDefCond_${qIdx}`,
        placeholder: "Optional condition (e.g., from nonenhanced attacks)",
        maxlength: "160"
      });
      qCondIn.addEventListener("input", () => { qd.condition = qCondIn.value; qd._edited = true; });
      _sbCreatorLabeledField(qRow, "Condition (optional)", qCondIn, "is-wide");
    });
  }

  // Senses Card
  const senseCard = appendText(body, "div", "");
  senseCard.className = "sbCreatorCard";
  const senseHead = appendText(senseCard, "div", "");
  senseHead.className = "sbCreatorCardHead";
  appendText(senseHead, "h3", "Senses & Passive Perception");
  const ppInfo = sbCreatorComputePassivePerception(d);
  const sensePreview = appendText(senseHead, "span", sbCreatorFormatSensesRaw(d.senses, ppInfo.value));
  sensePreview.id = "sbCrSensesPreview";
  sensePreview.className = "muted";

  const senseGrid = appendText(senseCard, "div", "");
  senseGrid.className = "sbCreatorSpeedGrid";
  const updateSensePreview = () => {
    const pp = sbCreatorComputePassivePerception(d);
    sensePreview.textContent = sbCreatorFormatSensesRaw(d.senses, pp.value);
  };
  for (const [key, label] of [
    ["darkvision", "Darkvision (ft.)"],
    ["blindsight", "Blindsight (ft.)"],
    ["tremorsense", "Tremorsense (ft.)"],
    ["truesight", "Truesight (ft.)"],
    ["telepathy", "Telepathy (ft.)"]
  ]) {
    const inp = _sbCreatorMakeInput("number", d.senses[key] || 0, {
      id: "sbCrSense_" + key, min: "0", max: "5280", step: "5"
    });
    inp.addEventListener("input", () => {
      d.senses[key] = Math.max(0, Math.round(Number(inp.value) || 0));
      updateSensePreview();
    });
    _sbCreatorLabeledField(senseGrid, label, inp);
  }
  const ppIn = _sbCreatorMakeInput("number", d.senses.passivePerceptionOverride, {
    id: "sbCrPassivePerception",
    min: "1", max: "40",
    placeholder: "Auto (" + ppInfo.auto + ")"
  });
  ppIn.addEventListener("input", () => {
    d.senses.passivePerceptionOverride = ppIn.value.trim();
    updateSensePreview();
  });
  _sbCreatorLabeledField(senseGrid, `Passive Perception (auto ${ppInfo.auto})`, ppIn);

  const senseNotesIn = _sbCreatorMakeInput("text", d.senses.notes || "", {
    id: "sbCrSenseNotes",
    placeholder: "e.g., blind beyond this radius",
    maxlength: "160"
  });
  senseNotesIn.addEventListener("input", () => {
    d.senses.notes = senseNotesIn.value;
    updateSensePreview();
  });
  _sbCreatorLabeledField(senseCard, "Sense notes (optional, semicolon-separated)", senseNotesIn, "is-wide");

  // Languages Card
  const langCard = appendText(body, "div", "");
  langCard.className = "sbCreatorCard";
  appendText(langCard, "h3", "Languages");
  const langChips = appendText(langCard, "div", "");
  langChips.className = "pickerChips";
  langChips.setAttribute("role", "group");
  langChips.setAttribute("aria-label", "Common languages");

  const renderLangList = () => {
    langChips.replaceChildren();
    const allChoices = [...new Set([...SB_CREATOR_COMMON_LANGUAGES, ...d.languages])];
    for (const lang of allChoices) {
      const btn = appendText(langChips, "button", lang);
      btn.type = "button";
      btn.className = "pickerChip";
      btn.dataset.sbLang = lang;
      const active = d.languages.includes(lang);
      btn.setAttribute("aria-pressed", String(active));
      btn.addEventListener("click", () => {
        const idx = d.languages.indexOf(lang);
        if (idx >= 0) d.languages.splice(idx, 1);
        else d.languages.push(lang);
        renderLangList();
        const esc = escapeCssAttrValue(lang);
        const nextBtn = langChips.querySelector(`.pickerChip[data-sb-lang="${esc}"]`);
        focusVisibleElement(nextBtn);
      });
    }
  };
  renderLangList();

  const langAddRow = appendText(langCard, "div", "");
  langAddRow.className = "sbCreatorAddRow";
  const langIn = _sbCreatorMakeInput("text", "", {
    id: "sbCrLangInput",
    placeholder: "Add custom language (e.g., understands Galactic Basic but can't speak)",
    maxlength: "120"
  });
  const langAddBtn = appendText(langAddRow, "button", "Add language");
  langAddBtn.type = "button";
  langAddBtn.id = "sbCrAddLangBtn";
  const addCustomLang = () => {
    const val = langIn.value.trim();
    if (!val) return;
    if (!d.languages.includes(val)) d.languages.push(val);
    langIn.value = "";
    renderLangList();
  };
  langAddBtn.addEventListener("click", addCustomLang);
  langIn.addEventListener("keydown", ev => {
    if (ev.key === "Enter") { ev.preventDefault(); addCustomLang(); }
  });
  langAddRow.append(langIn, langAddBtn);
}

let _sbCreatorExportFormat = "json";
let _sbCreatorExportStatus = "";

function _sbSwapArray(arr, i, j) {
  const tmp = arr[i];
  arr[i] = arr[j];
  arr[j] = tmp;
}

function _renderSbCombatResolutionFields(container, target, opts) {
  const { idPrefix, touch, isActionGrant } = opts;
  if (!target.aoe) target.aoe = { shape: "", size: "", width: "", height: "", origin: "", excludesSelf: false };
  if (!target.save) target.save = { ability: "", dc: "", saveEffect: "half" };
  if (!target.damage) target.damage = { formula: "", damageType: "", kind: "damage" };
  if (!Array.isArray(target.riders)) target.riders = [];
  if (!target.onMiss) target.onMiss = { halfDamage: false, damageFormula: "", damageType: "", condition: "", note: "" };

  const rkPills = _sbCreatorPillGroup({
    id: `${idPrefix}ResKind`,
    label: "Resolution kind",
    options: [{ value: "", label: "Auto" }, ...SB_CREATOR_RESOLUTION_KINDS],
    value: target.resolutionKind || "",
    onSelect: val => { target.resolutionKind = val; touch(); _renderStatblockCreator(); }
  });
  container.append(rkPills);

  const scopePills = _sbCreatorPillGroup({
    id: `${idPrefix}Scope`,
    label: "Target scope",
    options: [{ value: "", label: "Auto" }, ...SB_CREATOR_TARGET_SCOPES],
    value: target.targetScope || "",
    onSelect: val => { target.targetScope = val; touch(); _renderStatblockCreator(); }
  });
  container.append(scopePills);

  if (target.resolutionKind === "standardAction") {
    const stdPicker = _sbCreatorChoicePicker({
      id: `${idPrefix}StdAct`,
      label: "Standard action ID (single)",
      options: SB_CREATOR_STANDARD_ACTION_IDS.map(s => s.value),
      value: target.standardActionId || "dash",
      kind: "standardActionId",
      placeholder: "Search standard actions…",
      expandKey: `${idPrefix}StdAct`,
      getLabel: val => SB_CREATOR_STANDARD_ACTION_IDS.find(s => s.value === val)?.label || val,
      onSelect: val => { target.standardActionId = val; touch(); _renderStatblockCreator(); }
    });
    container.append(stdPicker);

    const curIds = Array.isArray(target.standardActionIds) ? target.standardActionIds : [];
    const multiPills = _sbCreatorPillGroup({
      id: `${idPrefix}MultiStdActs`,
      label: "Multi-option standard actions (2+ opens sub-menu, e.g., Cunning Action / Nimble Escape)",
      options: SB_CREATOR_STANDARD_ACTION_IDS,
      multi: true,
      selected: curIds,
      groupDataset: { sbMultiStdIds: "true" },
      optionDatasetKey: "stdActionId",
      onToggle: (optVal) => {
        const nextIds = Array.isArray(target.standardActionIds) ? target.standardActionIds.slice() : [];
        const i = nextIds.indexOf(optVal);
        if (i >= 0) nextIds.splice(i, 1);
        else nextIds.push(optVal);
        target.standardActionIds = nextIds;
        if (nextIds.length === 1) target.standardActionId = nextIds[0];
        touch();
        _renderStatblockCreator();
      }
    });
    multiPills.classList.add("is-wide");
    container.append(multiPills);
  } else if (target.resolutionKind === "delegated") {
    const delPills = _sbCreatorPillGroup({
      id: `${idPrefix}DelTo`,
      label: "Delegate to",
      options: SB_CREATOR_DELEGATE_TARGETS,
      value: target.delegateTo || "actionName",
      onSelect: val => { target.delegateTo = val; touch(); _renderStatblockCreator(); }
    });
    container.append(delPills);

    const delGrid = appendText(container, "div", "");
    delGrid.className = "sbCreatorGrid";
    if (target.delegateTo === "actionName" || target.delegateTo === "multiattack") {
      const dnIn = _sbCreatorMakeInput("text", target.delegateActionName || "", {
        id: `${idPrefix}DelName`, placeholder: "e.g., Proto-saber", maxlength: "80"
      });
      dnIn.addEventListener("input", () => { target.delegateActionName = dnIn.value; touch(); });
      _sbCreatorLabeledField(delGrid, "Delegate action name", dnIn);

      const dnsIn = _sbCreatorMakeInput("text", target.delegateActionNames || "", {
        id: `${idPrefix}DelNames`, placeholder: "Comma-separated alternatives", maxlength: "160"
      });
      dnsIn.addEventListener("input", () => { target.delegateActionNames = dnsIn.value; touch(); });
      _sbCreatorLabeledField(delGrid, "Delegate action choices", dnsIn);
    }
    if (target.delegateTo === "castPower" || target.delegateTo === "multiattack") {
      const ptPills = _sbCreatorPillGroup({
        id: `${idPrefix}DelPwrType`,
        label: "Delegate power type",
        options: [
          { value: "", label: "Any" },
          { value: "force", label: "Force" },
          { value: "tech", label: "Tech" }
        ],
        value: target.delegatePowerType || "",
        onSelect: val => { target.delegatePowerType = val; touch(); _renderStatblockCreator(); }
      });
      container.append(ptPills);

      const mlIn = _sbCreatorMakeInput("number", target.delegateMaxLevel || "", {
        id: `${idPrefix}DelMaxLvl`, min: "0", max: "9", placeholder: "0–9"
      });
      mlIn.addEventListener("input", () => { target.delegateMaxLevel = mlIn.value.trim(); touch(); });
      _sbCreatorLabeledField(delGrid, "Max power level", mlIn);
    }
  }

  // Optional AoE
  const aoePills = _sbCreatorPillGroup({
    id: `${idPrefix}AoeShape`,
    label: "Area of effect (aoe)",
    options: SB_CREATOR_AOE_SHAPES,
    value: target.aoe.shape || "",
    onSelect: val => { target.aoe.shape = val; if (val && !target.aoe.size) target.aoe.size = "15"; touch(); _renderStatblockCreator(); }
  });
  container.append(aoePills);

  if (target.aoe.shape) {
    const aoeGrid = appendText(container, "div", "");
    aoeGrid.className = "sbCreatorGrid";
    const aoeSizeIn = _sbCreatorMakeInput("number", target.aoe.size || "15", {
      id: `${idPrefix}AoeSize`, min: "5", max: "500", step: "5"
    });
    aoeSizeIn.addEventListener("input", () => { target.aoe.size = aoeSizeIn.value.trim(); touch(); });
    _sbCreatorLabeledField(aoeGrid, "Size (ft.)", aoeSizeIn);

    const aoeWIn = _sbCreatorMakeInput("number", target.aoe.width || "", {
      id: `${idPrefix}AoeWidth`, min: "5", max: "200", step: "5", placeholder: "Optional"
    });
    aoeWIn.addEventListener("input", () => { target.aoe.width = aoeWIn.value.trim(); touch(); });
    _sbCreatorLabeledField(aoeGrid, "Width (ft.)", aoeWIn);

    const aoeOrigPills = _sbCreatorPillGroup({
      id: `${idPrefix}AoeOrigin`,
      label: "AoE origin",
      options: SB_CREATOR_AOE_ORIGINS,
      value: target.aoe.origin || "",
      onSelect: val => { target.aoe.origin = val; touch(); _renderStatblockCreator(); }
    });
    container.append(aoeOrigPills);

    const exLbl = document.createElement("label");
    exLbl.className = "sbCreatorInlineCheck";
    const exChk = _sbCreatorMakeInput("checkbox", "", { id: `${idPrefix}AoeExclSelf` });
    exChk.checked = Boolean(target.aoe.excludesSelf);
    exChk.addEventListener("change", () => { target.aoe.excludesSelf = exChk.checked; touch(); });
    exLbl.append(exChk, document.createTextNode("Excludes self"));
    container.append(exLbl);
  }

  // Optional Save & Structured Damage / Healing
  const sdGrid = appendText(container, "div", "");
  sdGrid.className = "sbCreatorGrid";

  const saveAbPills = _sbCreatorPillGroup({
    id: `${idPrefix}SaveAb`,
    label: "Saving throw (save)",
    options: [{ value: "", label: "None" }, ...SB_CREATOR_ABILITIES.map(a => ({ value: a.key, label: a.short }))],
    value: target.save.ability || "",
    onSelect: val => {
      target.save.ability = val;
      if (!isActionGrant) target.saveAbility = val;
      touch();
      _renderStatblockCreator();
    }
  });
  container.append(saveAbPills);

  if (target.save.ability) {
    const sDcIn = _sbCreatorMakeInput("text", target.save.dc || "", {
      id: `${idPrefix}SaveDc`, placeholder: "e.g., 16", maxlength: "24"
    });
    sDcIn.addEventListener("input", () => {
      target.save.dc = sDcIn.value.trim();
      if (!isActionGrant) target.saveDC = target.save.dc;
      touch();
    });
    _sbCreatorLabeledField(sdGrid, "Save DC", sDcIn);

    const sEffPills = _sbCreatorPillGroup({
      id: `${idPrefix}SaveEff`,
      label: "On successful save",
      options: SB_CREATOR_SAVE_EFFECTS,
      value: target.save.saveEffect || "half",
      onSelect: val => { target.save.saveEffect = val; touch(); _renderStatblockCreator(); }
    });
    container.append(sEffPills);
  }

  const dmgKindPills = _sbCreatorPillGroup({
    id: `${idPrefix}DmgKind`,
    label: "Structured damage / healing",
    options: SB_CREATOR_DAMAGE_KINDS,
    value: target.damage.kind || "damage",
    onSelect: val => { target.damage.kind = val; touch(); _renderStatblockCreator(); }
  });
  container.append(dmgKindPills);

  const dmgFormIn = _sbCreatorMakeInput("text", target.damage.formula || "", {
    id: `${idPrefix}DmgForm`, placeholder: "e.g., 5d8 or 9", maxlength: "32"
  });
  dmgFormIn.addEventListener("input", () => { target.damage.formula = dmgFormIn.value; touch(); });
  _sbCreatorLabeledField(sdGrid, target.damage.kind === "healing" ? "Healing amount / dice" : target.damage.kind === "tempHP" ? "Temp HP amount / dice" : "Damage dice / flat", dmgFormIn);

  if (target.damage.kind === "damage") {
    const dmgTypeIn = _sbCreatorMakeInput("text", target.damage.damageType || "", {
      id: `${idPrefix}DmgType`, placeholder: "e.g., psychic, kinetic, energy", maxlength: "32"
    });
    dmgTypeIn.addEventListener("input", () => { target.damage.damageType = dmgTypeIn.value; touch(); });
    _sbCreatorLabeledField(sdGrid, "Damage type", dmgTypeIn);
  }

  // Riders[]
  const rHead = appendText(container, "div", "");
  rHead.className = "sbCreatorMechSubHead";
  appendText(rHead, "span", `Riders (${target.riders.length})`).className = "sbCreatorLabel";
  const addRiderBtn = appendText(rHead, "button", "+ Add rider");
  addRiderBtn.type = "button";
  addRiderBtn.id = `${idPrefix}AddRider`;
  addRiderBtn.addEventListener("click", () => {
    target.riders.push(_sbDefaultRiderDraft());
    touch();
    _renderStatblockCreator();
  });

  target.riders.forEach((r, rIdx) => {
    const rBox = appendText(container, "div", "");
    rBox.className = "sbCreatorMaStepRow";
    const rTop = appendText(rBox, "div", "");
    rTop.className = "sbCreatorMechRowHead";
    appendText(rTop, "strong", `Rider #${rIdx + 1}`);
    const rmR = appendText(rTop, "button", "Remove");
    rmR.type = "button";
    rmR.className = "sbCreatorRemoveBtn";
    rmR.id = `${idPrefix}RmRider_${rIdx}`;
    rmR.addEventListener("click", () => {
      target.riders.splice(rIdx, 1);
      touch();
      _renderStatblockCreator();
    });

    const rtPills = _sbCreatorPillGroup({
      id: `${idPrefix}RiderTiming_${rIdx}`,
      label: "Timing",
      options: SB_CREATOR_RIDER_TIMINGS,
      value: r.timing || "onHit",
      onSelect: val => { r.timing = val; touch(); _renderStatblockCreator(); }
    });
    rBox.append(rtPills);

    const rGrid = appendText(rBox, "div", "");
    rGrid.className = "sbCreatorGrid";
    const rForm = _sbCreatorMakeInput("text", r.formula || "", {
      id: `${idPrefix}RiderForm_${rIdx}`, placeholder: "e.g., 1d8 or 2d6", maxlength: "24"
    });
    rForm.addEventListener("input", () => { r.formula = rForm.value; touch(); });
    _sbCreatorLabeledField(rGrid, "Extra damage", rForm);

    const rDt = _sbCreatorMakeInput("text", r.damageType || "", {
      id: `${idPrefix}RiderDt_${rIdx}`, placeholder: "e.g., sonic, poison", maxlength: "24"
    });
    rDt.addEventListener("input", () => { r.damageType = rDt.value; touch(); });
    _sbCreatorLabeledField(rGrid, "Damage type", rDt);

    const rCond = _sbCreatorMakeInput("text", r.condition || "", {
      id: `${idPrefix}RiderCond_${rIdx}`, placeholder: "e.g., Prone, Poisoned", maxlength: "40"
    });
    rCond.addEventListener("input", () => { r.condition = rCond.value; touch(); });
    _sbCreatorLabeledField(rGrid, "Condition", rCond);

    const rSaveDc = _sbCreatorMakeInput("text", r.saveDC || "", {
      id: `${idPrefix}RiderSaveDc_${rIdx}`, placeholder: "e.g., 13", maxlength: "16"
    });
    rSaveDc.addEventListener("input", () => { r.saveDC = rSaveDc.value.trim(); touch(); });
    _sbCreatorLabeledField(rGrid, "Rider save DC", rSaveDc);

    const rSaveAbPills = _sbCreatorPillGroup({
      id: `${idPrefix}RiderSaveAb_${rIdx}`,
      label: "Rider save ability",
      options: [{ value: "", label: "None" }, ...SB_CREATOR_ABILITIES.map(a => ({ value: a.key, label: a.short }))],
      value: r.saveAbility || "",
      onSelect: val => { r.saveAbility = val; touch(); _renderStatblockCreator(); }
    });
    rBox.append(rSaveAbPills);

    const rNote = _sbCreatorMakeInput("text", r.note || "", {
      id: `${idPrefix}RiderNote_${rIdx}`, placeholder: "Optional rider note", maxlength: "160"
    });
    rNote.addEventListener("input", () => { r.note = rNote.value; touch(); });
    _sbCreatorLabeledField(rBox, "Rider note", rNote, "is-wide");
  });

  // On Miss
  const omWrap = appendText(container, "div", "");
  omWrap.className = "sbCreatorActionToggles";
  const omHalfLbl = document.createElement("label");
  omHalfLbl.className = "sbCreatorInlineCheck";
  const omHalfChk = _sbCreatorMakeInput("checkbox", "", { id: `${idPrefix}OnMissHalf` });
  omHalfChk.checked = Boolean(target.onMiss.halfDamage);
  omHalfChk.addEventListener("change", () => { target.onMiss.halfDamage = omHalfChk.checked; touch(); });
  omHalfLbl.append(omHalfChk, document.createTextNode("On Miss: half damage"));
  omWrap.append(omHalfLbl);

  const omGrid = appendText(container, "div", "");
  omGrid.className = "sbCreatorGrid";
  const omFormIn = _sbCreatorMakeInput("text", target.onMiss.damageFormula || "", {
    id: `${idPrefix}OnMissForm`, placeholder: "e.g., 5 or 1d4", maxlength: "24"
  });
  omFormIn.addEventListener("input", () => { target.onMiss.damageFormula = omFormIn.value; touch(); });
  _sbCreatorLabeledField(omGrid, "On-miss damage formula", omFormIn);

  const omDtIn = _sbCreatorMakeInput("text", target.onMiss.damageType || "", {
    id: `${idPrefix}OnMissDt`, placeholder: "e.g., energy", maxlength: "24"
  });
  omDtIn.addEventListener("input", () => { target.onMiss.damageType = omDtIn.value; touch(); });
  _sbCreatorLabeledField(omGrid, "On-miss damage type", omDtIn);
}


function _sbRenderEffectWhenEditor(eRow, ef, idPrefix, idx, eIdx, touch) {
  if (!ef.when || typeof ef.when !== "object") ef.when = _sbDefaultWhenDraft();
  const wrap = appendText(eRow, "div", "");
  wrap.className = "sbCreatorSubSection";
  const lbl = appendText(wrap, "div", "Activation conditions (optional)");
  lbl.className = "sbCreatorSubHead";

  const checks = appendText(wrap, "div", "");
  checks.className = "sbCreatorActionToggles";
  for (const [prop, text, suf] of [
    ["targetHpBelowMax", "Target below max HP", "TgtBelow"],
    ["targetHpHalfOrLess", "Target ≤ 50% HP", "TgtHalf"],
    ["selfHpHalfOrLess", "Self ≤ 50% HP", "SelfHalf"]
  ]) {
    const l = document.createElement("label");
    l.className = "sbCreatorInlineCheck";
    const c = _sbCreatorMakeInput("checkbox", "", { id: `${idPrefix}EffWhen${suf}_${idx}_${eIdx}` });
    c.checked = Boolean(ef.when[prop]);
    c.addEventListener("change", () => { ef.when[prop] = c.checked; touch(); });
    l.append(c, document.createTextNode(text));
    checks.append(l);
  }

  const wGrid = appendText(wrap, "div", "");
  wGrid.className = "sbCreatorGrid";

  const wConds = _sbCreatorMakeInput("text", ef.when.targetConditions || "", {
    id: `${idPrefix}EffWhenTgtConds_${idx}_${eIdx}`,
    placeholder: "e.g., Prone, Frightened",
    maxlength: "120"
  });
  wConds.addEventListener("input", () => { ef.when.targetConditions = wConds.value; touch(); });
  _sbCreatorLabeledField(wGrid, "Target conditions", wConds);

  const wTypes = _sbCreatorMakeInput("text", ef.when.targetCreatureTypes || "", {
    id: `${idPrefix}EffWhenTgtTypes_${idx}_${eIdx}`,
    placeholder: "e.g., droid, construct",
    maxlength: "120"
  });
  wTypes.addEventListener("input", () => { ef.when.targetCreatureTypes = wTypes.value; touch(); });
  _sbCreatorLabeledField(wGrid, "Target creature types", wTypes);
}

function _renderSbStructuredMechanicsSection(row, item, opts) {
  const { idPrefix, idx, onMutate } = opts;
  if (!item.durationSpec) item.durationSpec = _sbDefaultDurationSpec();
  if (!Array.isArray(item.turnTriggers)) item.turnTriggers = [];
  if (!Array.isArray(item.effects)) item.effects = [];

  const bar = appendText(row, "div", "");
  bar.className = "sbCreatorMechBar";

  const toggleBtn = appendText(bar, "button", "Structured mechanics");
  toggleBtn.type = "button";
  toggleBtn.id = `${idPrefix}MechToggle_${idx}`;
  toggleBtn.setAttribute("aria-expanded", String(Boolean(item._showMechanics)));
  toggleBtn.addEventListener("click", () => {
    item._showMechanics = !item._showMechanics;
    _renderStatblockCreator();
  });

  const chipsWrap = appendText(bar, "div", "");
  chipsWrap.className = "sbCreatorMechChips";

  const syncMechSummary = () => {
    const count = _sbCountStructuredMechanics(item);
    const summaryChips = sbCreatorSummarizeStructuredMechanics(item);
    toggleBtn.textContent = count > 0 ? `Structured mechanics (${count})` : "Structured mechanics";
    toggleBtn.className = "sbCreatorMechToggle" + (count > 0 || item._showMechanics ? " is-active" : "");
    chipsWrap.replaceChildren();
    chipsWrap.hidden = !summaryChips.length;
    for (const label of summaryChips) {
      const chip = appendText(chipsWrap, "span", label);
      chip.className = "sbCreatorMechChip";
    }
  };
  syncMechSummary();

  const markDirty = () => {
    item._edited = true;
    syncMechSummary();
    if (typeof onMutate === "function") onMutate();
  };

  if (!item._showMechanics) return;

  const panel = appendText(row, "div", "");
  panel.className = "sbCreatorMechPanel";
  panel.id = `${idPrefix}MechPanel_${idx}`;

  // 0. Zone-Entry Action Capability & Resolution (8.0d Part 1-3)
  if (opts.isZoneEntry) {
    const capRow = appendText(panel, "div", "");
    capRow.className = "sbCreatorMechRow";
    const capHead = appendText(capRow, "div", "");
    capHead.className = "sbCreatorMechRowHead";
    appendText(capHead, "strong", "Action Capability & Resolution (8.0d)");
    _renderSbCombatResolutionFields(capRow, item, {
      idPrefix: `${idPrefix}Cap_${idx}_`,
      touch: markDirty,
      isActionGrant: false
    });
  }

  // A. Duration (durationSpec)
  const durGrid = appendText(panel, "div", "");
  durGrid.className = "sbCreatorGrid";
  const anchorSel = _sbCreatorMakeSelect(SB_CREATOR_DURATION_ANCHORS, item.durationSpec.anchor || "", {
    id: `${idPrefix}DurAnchor_${idx}`,
    "aria-label": "Duration anchor"
  });
  anchorSel.addEventListener("change", () => {
    item.durationSpec.anchor = anchorSel.value;
    markDirty();
    _renderStatblockCreator();
  });
  _sbCreatorLabeledField(durGrid, "Duration (durationSpec)", anchorSel);

  if (item.durationSpec.anchor === "timed") {
    const valIn = _sbCreatorMakeInput("number", item.durationSpec.value || 1, {
      id: `${idPrefix}DurVal_${idx}`, min: "1", max: "999", "aria-label": "Duration value"
    });
    valIn.addEventListener("input", () => {
      const raw = Number(valIn.value);
      item.durationSpec.value = valIn.value.trim() !== "" && Number.isFinite(raw) ? Math.round(raw) : 0;
      markDirty();
    });
    _sbCreatorLabeledField(durGrid, "Duration amount", valIn);

    const unitSel = _sbCreatorMakeSelect(SB_CREATOR_DURATION_UNITS, item.durationSpec.unit || "minute", {
      id: `${idPrefix}DurUnit_${idx}`, "aria-label": "Duration unit"
    });
    unitSel.addEventListener("change", () => {
      item.durationSpec.unit = unitSel.value;
      markDirty();
    });
    _sbCreatorLabeledField(durGrid, "Duration unit", unitSel);
  }

  // B. Turn Triggers (turnTriggers[])
  const trigHead = appendText(panel, "div", "");
  trigHead.className = "sbCreatorMechSubHead";
  appendText(trigHead, "span", `Turn Triggers (${item.turnTriggers.length})`).className = "sbCreatorLabel";
  const addTrigBtn = appendText(trigHead, "button", "+ Add turn trigger");
  addTrigBtn.type = "button";
  addTrigBtn.id = `${idPrefix}AddTrig_${idx}`;
  addTrigBtn.addEventListener("click", () => {
    item.turnTriggers.push(_sbDefaultTurnTrigger());
    markDirty();
    _renderStatblockCreator();
  });

  item.turnTriggers.forEach((tr, tIdx) => {
    const tRow = appendText(panel, "div", "");
    tRow.className = "sbCreatorMechRow";

    const tHead = appendText(tRow, "div", "");
    tHead.className = "sbCreatorMechRowHead";
    appendText(tHead, "strong", `Turn Trigger #${tIdx + 1}`);
    const rmTrig = appendText(tHead, "button", "Remove");
    rmTrig.type = "button";
    rmTrig.className = "sbCreatorRemoveBtn";
    rmTrig.id = `${idPrefix}RmTrig_${idx}_${tIdx}`;
    rmTrig.addEventListener("click", () => {
      item.turnTriggers.splice(tIdx, 1);
      markDirty();
      const nextId = item.turnTriggers.length
        ? `${idPrefix}RmTrig_${idx}_${Math.min(tIdx, item.turnTriggers.length - 1)}`
        : `${idPrefix}AddTrig_${idx}`;
      _renderStatblockCreator({ focusOverride: { kind: "id", id: nextId, fallbackId: `${idPrefix}AddTrig_${idx}` } });
    });

    const tGrid = appendText(tRow, "div", "");
    tGrid.className = "sbCreatorGrid";

    const timingSel = _sbCreatorMakeSelect(SB_CREATOR_TRIGGER_TIMINGS, tr.timing || "endOfTurn", {
      id: `${idPrefix}TrigTiming_${idx}_${tIdx}`
    });
    timingSel.addEventListener("change", () => { tr.timing = timingSel.value; tr._edited = true; markDirty(); });
    _sbCreatorLabeledField(tGrid, "Timing", timingSel);

    const actorSel = _sbCreatorMakeSelect(SB_CREATOR_TRIGGER_ACTORS, tr.actor || "target", {
      id: `${idPrefix}TrigActor_${idx}_${tIdx}`
    });
    actorSel.addEventListener("change", () => { tr.actor = actorSel.value; tr._edited = true; markDirty(); });
    _sbCreatorLabeledField(tGrid, "Actor", actorSel);

    const kindSel = _sbCreatorMakeSelect(SB_CREATOR_TRIGGER_KINDS, tr.kind || "repeatSave", {
      id: `${idPrefix}TrigKind_${idx}_${tIdx}`
    });
    kindSel.addEventListener("change", () => { tr.kind = kindSel.value; tr._edited = true; markDirty(); _renderStatblockCreator(); });
    _sbCreatorLabeledField(tGrid, "Trigger kind", kindSel);

    if (tr.kind === "repeatSave" || tr.kind === "condition") {
      const saveAbSel = _sbCreatorMakeSelect(
        [{ value: "", label: "None" }, ...SB_CREATOR_ABILITIES.map(a => ({ value: a.key, label: a.key }))],
        tr.saveAbility || "",
        { id: `${idPrefix}TrigSaveAb_${idx}_${tIdx}` }
      );
      saveAbSel.addEventListener("change", () => { tr.saveAbility = saveAbSel.value; tr._edited = true; markDirty(); });
      _sbCreatorLabeledField(tGrid, "Save ability", saveAbSel);

      const dcIn = _sbCreatorMakeInput("text", tr.saveDcFormula || "", {
        id: `${idPrefix}TrigSaveDC_${idx}_${tIdx}`, placeholder: "e.g., 13", maxlength: "24"
      });
      dcIn.addEventListener("input", () => { tr.saveDcFormula = dcIn.value; tr._edited = true; markDirty(); });
      _sbCreatorLabeledField(tGrid, "Save DC", dcIn);
    }

    if (tr.kind === "damage" || tr.kind === "tempHP" || tr.kind === "heal" || tr.kind === "check") {
      const formIn = _sbCreatorMakeInput("text", tr.formula || "", {
        id: `${idPrefix}TrigFormula_${idx}_${tIdx}`, placeholder: "e.g., 2d6 or 10", maxlength: "40"
      });
      formIn.addEventListener("input", () => { tr.formula = formIn.value; tr._edited = true; markDirty(); });
      _sbCreatorLabeledField(tGrid, "Formula (optional)", formIn);
    }

    const chkRow = appendText(tRow, "div", "");
    chkRow.className = "sbCreatorActionToggles";
    const areaLbl = document.createElement("label");
    areaLbl.className = "sbCreatorInlineCheck";
    const areaChk = _sbCreatorMakeInput("checkbox", "", { id: `${idPrefix}TrigArea_${idx}_${tIdx}` });
    areaChk.checked = Boolean(tr.inArea);
    areaChk.addEventListener("change", () => { tr.inArea = areaChk.checked; tr._edited = true; markDirty(); });
    areaLbl.append(areaChk, document.createTextNode("Only while in area/aura"));
    chkRow.append(areaLbl);

    if (tr.kind === "repeatSave" || tr.kind === "condition") {
      const endLbl = document.createElement("label");
      endLbl.className = "sbCreatorInlineCheck";
      const endChk = _sbCreatorMakeInput("checkbox", "", { id: `${idPrefix}TrigEnd_${idx}_${tIdx}` });
      endChk.checked = Boolean(tr.endOnSuccess);
      endChk.addEventListener("change", () => { tr.endOnSuccess = endChk.checked; tr._edited = true; markDirty(); });
      endLbl.append(endChk, document.createTextNode("Ends effect on success"));
      chkRow.append(endLbl);
    }

    const noteIn = _sbCreatorMakeInput("text", tr.note || "", {
      id: `${idPrefix}TrigNote_${idx}_${tIdx}`,
      placeholder: "e.g., Target repeats the DC 13 Constitution saving throw at the end of its turn.",
      maxlength: "240"
    });
    noteIn.addEventListener("input", () => { tr.note = noteIn.value; tr._edited = true; markDirty(); });
    _sbCreatorLabeledField(tRow, "Trigger note *", noteIn, "is-wide");
  });

  // C. Structured Effects (effects[])
  const effHead = appendText(panel, "div", "");
  effHead.className = "sbCreatorMechSubHead";
  appendText(effHead, "span", `Structured Effects (${item.effects.length})`).className = "sbCreatorLabel";

  const selectedEffType = item._newEffectType || "conditionRule";
  const addEffBtn = document.createElement("button");
  addEffBtn.type = "button";
  addEffBtn.textContent = "+ Add effect";
  addEffBtn.id = `${idPrefix}AddEff_${idx}`;
  addEffBtn.addEventListener("click", () => {
    item.effects.push(_sbDefaultEffectDraft(item._newEffectType || "conditionRule", item));
    markDirty();
    _renderStatblockCreator();
  });
  const newEffPicker = _sbCreatorChoicePicker({
    id: `${idPrefix}NewEffType_${idx}`,
    label: "Effect type",
    options: SB_CREATOR_EFFECT_TYPES.map(t => t.value),
    value: selectedEffType,
    kind: "effectType",
    expandKey: `${idPrefix}NewEffType_${idx}`,
    getLabel: val => SB_CREATOR_EFFECT_TYPES.find(t => t.value === val)?.label || val,
    extraActionBtn: addEffBtn,
    onSelect: val => {
      item._newEffectType = val;
      _renderStatblockCreator();
    }
  });
  panel.append(newEffPicker);

  item.effects.forEach((ef, eIdx) => {
    const eRow = appendText(panel, "div", "");
    eRow.className = "sbCreatorMechRow";

    const eHead = appendText(eRow, "div", "");
    eHead.className = "sbCreatorMechRowHead";
    const typeLabel = SB_CREATOR_EFFECT_TYPES.find(t => t.value === ef.type)?.label || ef.type;
    appendText(eHead, "strong", typeLabel + (ef._passthrough ? " (preserved)" : ""));
    const rmEff = appendText(eHead, "button", "Remove");
    rmEff.type = "button";
    rmEff.className = "sbCreatorRemoveBtn";
    rmEff.id = `${idPrefix}RmEff_${idx}_${eIdx}`;
    rmEff.addEventListener("click", () => {
      item.effects.splice(eIdx, 1);
      markDirty();
      const nextId = item.effects.length
        ? `${idPrefix}RmEff_${idx}_${Math.min(eIdx, item.effects.length - 1)}`
        : `${idPrefix}AddEff_${idx}`;
      _renderStatblockCreator({ focusOverride: { kind: "id", id: nextId, fallbackId: `${idPrefix}AddEff_${idx}` } });
    });

    if (ef._passthrough) {
      const summary = ef._raw?.note || ef._raw?.text || ef._raw?.summary || JSON.stringify(ef._raw).slice(0, 140);
      appendText(eRow, "p", summary).className = "muted sbCreatorEmptyHint";
      return;
    }

    const eGrid = appendText(eRow, "div", "");
    eGrid.className = "sbCreatorGrid";
    const touch = () => { ef._edited = true; markDirty(); };

    if (ef.type === "zeroHpStopper") {
      const zName = _sbCreatorMakeInput("text", ef.name || "", {
        id: `${idPrefix}EffName_${idx}_${eIdx}`, placeholder: "e.g., Second Heart, Relentless", maxlength: "80"
      });
      zName.addEventListener("input", () => { ef.name = zName.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Stopper name", zName);

      const zMode = _sbCreatorMakeSelect([
        { value: "auto", label: "Auto (drops to 1 HP)" },
        { value: "prompt", label: "Prompt (confirm / save)" }
      ], ef.mode || "auto", { id: `${idPrefix}EffMode_${idx}_${eIdx}` });
      zMode.addEventListener("change", () => { ef.mode = zMode.value; touch(); _renderStatblockCreator(); });
      _sbCreatorLabeledField(eGrid, "Trigger mode", zMode);

      const availZeroHpPools = _sbCollectAvailableResourcePools(_sbCreatorDraft);
      if (availZeroHpPools.length) {
        const zeroHpPoolPills = _sbCreatorPillGroup({
          id: `${idPrefix}EffPoolPick_${idx}_${eIdx}`,
          label: "Link resource pool",
          options: [
            { value: "", label: "None" },
            ...availZeroHpPools.map(pl => ({ value: pl.id, label: pl.name + (pl.isShared ? " (Shared)" : "") }))
          ],
          value: availZeroHpPools.some(pl => pl.id === ef.resourceId) ? ef.resourceId : "",
          onSelect: val => { ef.resourceId = val; touch(); _renderStatblockCreator(); }
        });
        eRow.append(zeroHpPoolPills);
      }

      const zSaveAb = _sbCreatorMakeSelect(
        [{ value: "", label: "None" }, ...SB_CREATOR_ABILITIES.map(a => ({ value: a.key, label: a.key }))],
        ef.saveAbility || "",
        { id: `${idPrefix}EffSaveAb_${idx}_${eIdx}` }
      );
      zSaveAb.addEventListener("change", () => { ef.saveAbility = zSaveAb.value; touch(); _renderStatblockCreator(); });
      _sbCreatorLabeledField(eGrid, "Save ability (optional)", zSaveAb);

      if (ef.saveAbility) {
        const zDcBase = _sbCreatorMakeInput("number", ef.saveDCBase || "10", {
          id: `${idPrefix}EffDcBase_${idx}_${eIdx}`, min: "1", max: "35"
        });
        zDcBase.addEventListener("input", () => { ef.saveDCBase = zDcBase.value; touch(); });
        _sbCreatorLabeledField(eGrid, "Base save DC", zDcBase);

        const zDcInc = _sbCreatorMakeInput("number", ef.saveDCIncrement || "5", {
          id: `${idPrefix}EffDcInc_${idx}_${eIdx}`, min: "0", max: "10"
        });
        zDcInc.addEventListener("input", () => { ef.saveDCIncrement = zDcInc.value; touch(); });
        _sbCreatorLabeledField(eGrid, "DC increment per use", zDcInc);
      }

      const zMassLbl = document.createElement("label");
      zMassLbl.className = "sbCreatorInlineCheck";
      const zMassChk = _sbCreatorMakeInput("checkbox", "", { id: `${idPrefix}EffMass_${idx}_${eIdx}` });
      zMassChk.checked = Boolean(ef.allowMassiveDamage);
      zMassChk.addEventListener("change", () => { ef.allowMassiveDamage = zMassChk.checked; touch(); });
      zMassLbl.append(zMassChk, document.createTextNode("Triggers even on massive damage"));
      eRow.append(zMassLbl);

      const zNote = _sbCreatorMakeInput("text", ef.note || "", {
        id: `${idPrefix}EffNote_${idx}_${eIdx}`, placeholder: "Drops to 1 hit point instead of 0 hit points.", maxlength: "240"
      });
      zNote.addEventListener("input", () => { ef.note = zNote.value; touch(); });
      _sbCreatorLabeledField(eRow, "Stopper rule note *", zNote, "is-wide");
    } else if (ef.type === "conditionRule") {
      const condValues = [...SB_CREATOR_CONDITIONS];
      if (ef.condition && !condValues.includes(ef.condition)) condValues.push(ef.condition);
      const condPicker = _sbCreatorChoicePicker({
        id: `${idPrefix}EffCond_${idx}_${eIdx}`,
        label: "Condition",
        options: condValues,
        value: ef.condition || "stunned",
        kind: "condition",
        placeholder: "Search SW5e conditions…",
        expandKey: `${idPrefix}EffCond_${idx}_${eIdx}`,
        getLabel: c => c.charAt(0).toUpperCase() + c.slice(1),
        onSelect: val => {
          ef.condition = val;
          touch();
          _renderStatblockCreator();
        }
      });
      eRow.insertBefore(condPicker, eGrid);

      const mSel = _sbCreatorMakeSelect([
        { value: "inflict", label: "Inflict" },
        { value: "immunity", label: "Immunity" },
        { value: "advantage", label: "Advantage vs" },
        { value: "disadvantage", label: "Disadvantage vs" },
        { value: "ignore", label: "Ignore" },
        { value: "suppress", label: "Suppress" },
        { value: "endTrigger", label: "End trigger" },
        { value: "note", label: "Note" }
      ], ef.mode || "inflict", { id: `${idPrefix}EffMode_${idx}_${eIdx}` });
      mSel.addEventListener("change", () => { ef.mode = mSel.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Mode", mSel);

      const sAb = _sbCreatorMakeSelect(
        [{ value: "", label: "None" }, ...SB_CREATOR_ABILITIES.map(a => ({ value: a.key, label: a.key }))],
        ef.saveAbility || "",
        { id: `${idPrefix}EffSaveAb_${idx}_${eIdx}` }
      );
      sAb.addEventListener("change", () => { ef.saveAbility = sAb.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Save ability", sAb);

      const sDc = _sbCreatorMakeInput("text", ef.saveDC || "", {
        id: `${idPrefix}EffSaveDC_${idx}_${eIdx}`, placeholder: "e.g., 15", maxlength: "24"
      });
      sDc.addEventListener("input", () => { ef.saveDC = sDc.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Save DC", sDc);

      const auraIn = _sbCreatorMakeInput("text", ef.auraRadius || "", {
        id: `${idPrefix}EffAura_${idx}_${eIdx}`, placeholder: "e.g., 30 ft.", maxlength: "30"
      });
      auraIn.addEventListener("input", () => { ef.auraRadius = auraIn.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Aura / range (optional)", auraIn);

      const crScopePills = _sbCreatorPillGroup({
        id: `${idPrefix}EffCrScope_${idx}_${eIdx}`,
        label: "Target scope",
        options: [{ value: "", label: "Default" }, ...SB_CREATOR_TARGET_SCOPES],
        value: ef.targetScope || "",
        onSelect: val => { ef.targetScope = val; touch(); _renderStatblockCreator(); }
      });
      eRow.append(crScopePills);

      const cNote = _sbCreatorMakeInput("text", ef.note || "", {
        id: `${idPrefix}EffNote_${idx}_${eIdx}`, placeholder: "Rule summary...", maxlength: "240"
      });
      cNote.addEventListener("input", () => { ef.note = cNote.value; touch(); });
      _sbCreatorLabeledField(eRow, "Rule note", cNote, "is-wide");
    } else if (ef.type === "defense") {
      const defKindPills = _sbCreatorPillGroup({
        id: `${idPrefix}EffDefKind_${idx}_${eIdx}`,
        label: "Defense kind",
        options: [
          { value: "resistance", label: "Resistance" },
          { value: "immunity", label: "Immunity" },
          { value: "vulnerability", label: "Vulnerability" }
        ],
        value: ef.kind || "resistance",
        onSelect: val => { ef.kind = val; touch(); _renderStatblockCreator(); }
      });
      eRow.insertBefore(defKindPills, eGrid);

      const defDtPills = _sbCreatorPillGroup({
        id: `${idPrefix}EffDefDt_${idx}_${eIdx}`,
        label: "Damage type",
        options: SB_CREATOR_DAMAGE_TYPES.map(dt => ({ value: dt, label: dt.charAt(0).toUpperCase() + dt.slice(1) })),
        value: ef.damageType || "kinetic",
        onSelect: val => { ef.damageType = val; touch(); _renderStatblockCreator(); }
      });
      eRow.append(defDtPills);

      const defSfPills = _sbCreatorPillGroup({
        id: `${idPrefix}EffDefSf_${idx}_${eIdx}`,
        label: "Source filter",
        options: SB_CREATOR_DEFENSE_SOURCE_FILTERS,
        value: ef.sourceFilter || "any",
        onSelect: val => { ef.sourceFilter = val; touch(); _renderStatblockCreator(); }
      });
      eRow.append(defSfPills);

      const defBypassPills = _sbCreatorPillGroup({
        id: `${idPrefix}EffDefBypass_${idx}_${eIdx}`,
        label: "Bypassed by",
        options: SB_CREATOR_DEFENSE_BYPASSES,
        multi: true,
        selected: Array.isArray(ef.bypass) ? ef.bypass : [],
        onToggle: (val, checked) => {
          const cur = new Set(Array.isArray(ef.bypass) ? ef.bypass : []);
          if (checked) cur.add(val);
          else cur.delete(val);
          ef.bypass = [...cur];
          touch();
          _renderStatblockCreator();
        }
      });
      eRow.append(defBypassPills);

      const defCond = _sbCreatorMakeInput("text", ef.condition || "", {
        id: `${idPrefix}EffDefCond_${idx}_${eIdx}`, placeholder: "Optional condition...", maxlength: "160"
      });
      defCond.addEventListener("input", () => { ef.condition = defCond.value; touch(); });
      _sbCreatorLabeledField(eRow, "Condition (optional)", defCond, "is-wide");
    } else if (ef.type === "passiveRetaliation") {
      const prTrigPills = _sbCreatorPillGroup({
        id: `${idPrefix}EffPrTrig_${idx}_${eIdx}`,
        label: "Retaliation trigger",
        options: SB_CREATOR_RETALIATION_TRIGGERS,
        value: ef.trigger || "meleeHit",
        onSelect: val => { ef.trigger = val; touch(); _renderStatblockCreator(); }
      });
      eRow.insertBefore(prTrigPills, eGrid);

      const prRange = _sbCreatorMakeInput("number", ef.maxRangeFeet || "", {
        id: `${idPrefix}EffPrRange_${idx}_${eIdx}`, min: "0", max: "500", step: "5", placeholder: "5"
      });
      prRange.addEventListener("input", () => { ef.maxRangeFeet = prRange.value.trim(); touch(); });
      _sbCreatorLabeledField(eGrid, "Max range (ft.)", prRange);

      const prDmg = _sbCreatorMakeInput("text", ef.damageFormula || "", {
        id: `${idPrefix}EffPrDmg_${idx}_${eIdx}`, placeholder: "e.g., 4 or 2d6", maxlength: "24"
      });
      prDmg.addEventListener("input", () => { ef.damageFormula = prDmg.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Retaliation damage", prDmg);

      const prDt = _sbCreatorMakeInput("text", ef.damageType || "", {
        id: `${idPrefix}EffPrDt_${idx}_${eIdx}`, placeholder: "e.g., psychic, energy", maxlength: "24"
      });
      prDt.addEventListener("input", () => { ef.damageType = prDt.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Damage type", prDt);

      const prRefl = _sbCreatorMakeInput("text", ef.reflectMultiplier || "", {
        id: `${idPrefix}EffPrRefl_${idx}_${eIdx}`, placeholder: "e.g., 0.5 or 1", maxlength: "12"
      });
      prRefl.addEventListener("input", () => { ef.reflectMultiplier = prRefl.value.trim(); touch(); });
      _sbCreatorLabeledField(eGrid, "Reflect multiplier (optional)", prRefl);

      const prNote = _sbCreatorMakeInput("text", ef.note || "", {
        id: `${idPrefix}EffPrNote_${idx}_${eIdx}`, placeholder: "Concise thorns rule summary...", maxlength: "200"
      });
      prNote.addEventListener("input", () => { ef.note = prNote.value; touch(); });
      _sbCreatorLabeledField(eRow, "Rule note", prNote, "is-wide");
    } else if (ef.type === "attackDamageMod") {
      const admScopePills = _sbCreatorPillGroup({
        id: `${idPrefix}EffAdmScope_${idx}_${eIdx}`,
        label: "Attack scope",
        options: [
          { value: "melee", label: "Melee" },
          { value: "ranged", label: "Ranged" },
          { value: "weaponGroup", label: "Weapon" },
          { value: "power", label: "Power" },
          { value: "all", label: "All" }
        ],
        value: ef.scope || "melee",
        onSelect: val => { ef.scope = val; touch(); _renderStatblockCreator(); }
      });
      eRow.insertBefore(admScopePills, eGrid);

      const admAutoHitPills = _sbCreatorPillGroup({
        id: `${idPrefix}EffAdmAutoHit_${idx}_${eIdx}`,
        label: "Hit override",
        options: SB_CREATOR_AUTO_HIT_MODES,
        value: ef.autoHit === "missToHit" ? "missToHit" : (ef.autoHit === "true" || ef.autoHit === true ? "true" : ""),
        onSelect: val => { ef.autoHit = val; touch(); _renderStatblockCreator(); }
      });
      eRow.insertBefore(admAutoHitPills, eGrid);

      const admAtk = _sbCreatorMakeInput("number", ef.attackBonus || "", {
        id: `${idPrefix}EffAdmAtk_${idx}_${eIdx}`, min: "-10", max: "20", placeholder: "Optional"
      });
      admAtk.addEventListener("input", () => { ef.attackBonus = admAtk.value.trim(); touch(); });
      _sbCreatorLabeledField(eGrid, "Attack bonus", admAtk);

      const admDmg = _sbCreatorMakeInput("number", ef.damageBonus || "", {
        id: `${idPrefix}EffAdmDmg_${idx}_${eIdx}`, min: "-10", max: "40", placeholder: "Optional"
      });
      admDmg.addEventListener("input", () => { ef.damageBonus = admDmg.value.trim(); touch(); });
      _sbCreatorLabeledField(eGrid, "Damage bonus", admDmg);

      const admMult = _sbCreatorMakeInput("number", ef.damageMultiplier || "", {
        id: `${idPrefix}EffAdmDmgMult_${idx}_${eIdx}`, min: "0.5", max: "10", step: "0.5", placeholder: "2"
      });
      admMult.addEventListener("input", () => { ef.damageMultiplier = admMult.value.trim(); touch(); });
      _sbCreatorLabeledField(eGrid, "Damage multiplier", admMult);

      const admOmForm = _sbCreatorMakeInput("text", ef.onMissFormula || "", {
        id: `${idPrefix}EffAdmOmForm_${idx}_${eIdx}`, placeholder: "5", maxlength: "24"
      });
      admOmForm.addEventListener("input", () => { ef.onMissFormula = admOmForm.value; touch(); });
      _sbCreatorLabeledField(eGrid, "On-miss damage formula", admOmForm);

      const admOmDt = _sbCreatorMakeInput("text", ef.onMissDamageType || "", {
        id: `${idPrefix}EffAdmOmDt_${idx}_${eIdx}`, placeholder: "e.g., energy", maxlength: "24"
      });
      admOmDt.addEventListener("input", () => { ef.onMissDamageType = admOmDt.value; touch(); });
      _sbCreatorLabeledField(eGrid, "On-miss damage type", admOmDt);

      const admFlags = appendText(eRow, "div", "");
      admFlags.className = "sbCreatorActionToggles";
      for (const [prop, lbl, suf] of [
        ["maximizeDamage", "Maximize damage", "MaxDmg"],
        ["alsoAppliesToPowers", "Also applies to powers", "Powers"],
        ["onMissHalfDamage", "Half damage on miss", "OmHalf"],
        ["ignoresResistance", "Ignores resistance", "IgnRes"],
        ["ignoresImmunity", "Ignores immunity", "IgnImm"]
      ]) {
        const l = document.createElement("label");
        l.className = "sbCreatorInlineCheck";
        const c = _sbCreatorMakeInput("checkbox", "", { id: `${idPrefix}EffAdm${suf}_${idx}_${eIdx}` });
        c.checked = Boolean(ef[prop]);
        c.addEventListener("change", () => { ef[prop] = c.checked; touch(); });
        l.append(c, document.createTextNode(lbl));
        admFlags.append(l);
      }

      const admNote = _sbCreatorMakeInput("text", ef.note || "", {
        id: `${idPrefix}EffAdmNote_${idx}_${eIdx}`, placeholder: "Concise attack/damage rule summary...", maxlength: "200"
      });
      admNote.addEventListener("input", () => { ef.note = admNote.value; touch(); });
      _sbCreatorLabeledField(eRow, "Rule note", admNote, "is-wide");

      _sbRenderEffectWhenEditor(eRow, ef, idPrefix, idx, eIdx, touch);
    } else if (ef.type === "doubleRollTrigger") {
      const drtModePills = _sbCreatorPillGroup({
        id: `${idPrefix}EffDrtMode_${idx}_${eIdx}`,
        label: "Double-roll mode",
        options: SB_CREATOR_DOUBLE_ROLL_MODES,
        value: ef.mode || "advDoubleHit",
        onSelect: val => { ef.mode = val; touch(); _renderStatblockCreator(); }
      });
      eRow.insertBefore(drtModePills, eGrid);

      const drtDmgModePills = _sbCreatorPillGroup({
        id: `${idPrefix}EffDrtDmgMode_${idx}_${eIdx}`,
        label: "Damage roll mode (optional)",
        options: SB_CREATOR_DAMAGE_ROLL_MODES,
        value: ef.damageRollMode || "",
        onSelect: val => { ef.damageRollMode = val; touch(); _renderStatblockCreator(); }
      });
      eRow.insertBefore(drtDmgModePills, eGrid);

      const drtCond = _sbCreatorMakeInput("text", ef.condition || "", {
        id: `${idPrefix}EffDrtCond_${idx}_${eIdx}`, placeholder: "e.g., Prone, Restrained", maxlength: "40"
      });
      drtCond.addEventListener("input", () => { ef.condition = drtCond.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Inflicted condition (optional)", drtCond);

      const drtSize = _sbCreatorMakeInput("text", ef.sizeLimit || "", {
        id: `${idPrefix}EffDrtSize_${idx}_${eIdx}`, placeholder: "e.g., Large or smaller", maxlength: "40"
      });
      drtSize.addEventListener("input", () => { ef.sizeLimit = drtSize.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Size limit (optional)", drtSize);

      const drtSaveDc = _sbCreatorMakeInput("text", ef.saveDC || "", {
        id: `${idPrefix}EffDrtSaveDc_${idx}_${eIdx}`, placeholder: "e.g., 15", maxlength: "24"
      });
      drtSaveDc.addEventListener("input", () => { ef.saveDC = drtSaveDc.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Save DC (optional)", drtSaveDc);

      const drtSaveAbPills = _sbCreatorPillGroup({
        id: `${idPrefix}EffDrtSaveAb_${idx}_${eIdx}`,
        label: "Save ability (optional)",
        options: [{ value: "", label: "None" }, ...SB_CREATOR_ABILITIES.map(a => ({ value: a.key, label: a.key }))],
        value: ef.saveAbility || "",
        onSelect: val => { ef.saveAbility = val; touch(); _renderStatblockCreator(); }
      });
      eRow.append(drtSaveAbPills);

      const drtNote = _sbCreatorMakeInput("text", ef.note || "", {
        id: `${idPrefix}EffDrtNote_${idx}_${eIdx}`, placeholder: "e.g., Both rolls hit: target is knocked prone.", maxlength: "200"
      });
      drtNote.addEventListener("input", () => { ef.note = drtNote.value; touch(); });
      _sbCreatorLabeledField(eRow, "Rule note *", drtNote, "is-wide");

      _sbRenderEffectWhenEditor(eRow, ef, idPrefix, idx, eIdx, touch);
    } else if (ef.type === "critMod") {
      const acPills = _sbCreatorPillGroup({
        id: `${idPrefix}EffCritAuto_${idx}_${eIdx}`,
        label: "Auto-crit condition",
        options: SB_CREATOR_AUTO_CRIT_CONDITIONS,
        value: ef.autoCritCondition || "",
        onSelect: val => { ef.autoCritCondition = val; touch(); _renderStatblockCreator(); }
      });
      eRow.insertBefore(acPills, eGrid);

      const cmMin = _sbCreatorMakeInput("number", ef.critMin || "", {
        id: `${idPrefix}EffCritMin_${idx}_${eIdx}`, min: "16", max: "20", placeholder: "19"
      });
      cmMin.addEventListener("input", () => { ef.critMin = cmMin.value.trim(); touch(); });
      _sbCreatorLabeledField(eGrid, "Crit threshold (16–20)", cmMin);

      const cmBrut = _sbCreatorMakeInput("number", ef.brutalDice || "", {
        id: `${idPrefix}EffCritBrut_${idx}_${eIdx}`, min: "1", max: "6", placeholder: "Optional"
      });
      cmBrut.addEventListener("input", () => { ef.brutalDice = cmBrut.value.trim(); touch(); });
      _sbCreatorLabeledField(eGrid, "Brutal extra dice", cmBrut);

      const cmRange = _sbCreatorMakeInput("number", ef.maxRangeFeet || "", {
        id: `${idPrefix}EffCritRange_${idx}_${eIdx}`, min: "5", max: "120", step: "5", placeholder: "ft."
      });
      cmRange.addEventListener("input", () => { ef.maxRangeFeet = cmRange.value.trim(); touch(); });
      _sbCreatorLabeledField(eGrid, "Max range (ft.)", cmRange);
    } else if (ef.type === "rerollRule") {
      const rrKindPills = _sbCreatorPillGroup({
        id: `${idPrefix}EffRrKind_${idx}_${eIdx}`,
        label: "Reroll kind",
        options: SB_CREATOR_REROLL_KINDS,
        value: ef.rerollKind || "dieThreshold",
        onSelect: val => { ef.rerollKind = val; touch(); _renderStatblockCreator(); }
      });
      eRow.insertBefore(rrKindPills, eGrid);

      const rrScopePills = _sbCreatorPillGroup({
        id: `${idPrefix}EffRrScope_${idx}_${eIdx}`,
        label: "Roll scope",
        options: SB_CREATOR_REROLL_SCOPES,
        value: ef.scope || "attack",
        onSelect: val => { ef.scope = val; touch(); _renderStatblockCreator(); }
      });
      eRow.append(rrScopePills);

      const rrTrig = _sbCreatorMakeInput("text", ef.trigger || "nat1", {
        id: `${idPrefix}EffRrTrig_${idx}_${eIdx}`, placeholder: "e.g., nat1, fail", maxlength: "32"
      });
      rrTrig.addEventListener("input", () => { ef.trigger = rrTrig.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Trigger", rrTrig);

      const rrThresh = _sbCreatorMakeInput("number", ef.rerollThreshold || "", {
        id: `${idPrefix}EffRrThresh_${idx}_${eIdx}`, min: "1", max: "12", placeholder: "2"
      });
      rrThresh.addEventListener("input", () => { ef.rerollThreshold = rrThresh.value.trim(); touch(); });
      _sbCreatorLabeledField(eGrid, "Die threshold (≤ N)", rrThresh);

      const rrPill = _sbCreatorMakeInput("text", ef.pillLabel || "", {
        id: `${idPrefix}EffRrPill_${idx}_${eIdx}`, placeholder: "Effect-first pill label", maxlength: "60"
      });
      rrPill.addEventListener("input", () => { ef.pillLabel = rrPill.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Pill label", rrPill);

      const rrMustLbl = document.createElement("label");
      rrMustLbl.className = "sbCreatorInlineCheck";
      const rrMustChk = _sbCreatorMakeInput("checkbox", "", { id: `${idPrefix}EffRrMust_${idx}_${eIdx}` });
      rrMustChk.checked = Boolean(ef.mustUseNew);
      rrMustChk.addEventListener("change", () => { ef.mustUseNew = rrMustChk.checked; touch(); });
      rrMustLbl.append(rrMustChk, document.createTextNode("Must use new roll"));
      eRow.append(rrMustLbl);
    } else if (ef.type === "saveMod") {
      const abSel = _sbCreatorMakeSelect(
        [{ value: "all", label: "All saving throws" }, ...SB_CREATOR_ABILITIES.map(a => ({ value: a.key, label: a.key }))],
        ef.abilities || "all",
        { id: `${idPrefix}EffAb_${idx}_${eIdx}` }
      );
      abSel.addEventListener("change", () => { ef.abilities = abSel.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Abilities", abSel);

      const mSel = _sbCreatorMakeSelect([
        { value: "advantage", label: "Advantage" },
        { value: "disadvantage", label: "Disadvantage" },
        { value: "bonus", label: "Flat bonus" }
      ], ef.mode || "advantage", { id: `${idPrefix}EffMode_${idx}_${eIdx}` });
      mSel.addEventListener("change", () => { ef.mode = mSel.value; touch(); _renderStatblockCreator(); });
      _sbCreatorLabeledField(eGrid, "Modifier mode", mSel);

      if (ef.mode === "bonus") {
        const vIn = _sbCreatorMakeInput("number", ef.value || "2", {
          id: `${idPrefix}EffVal_${idx}_${eIdx}`, min: "-20", max: "20"
        });
        vIn.addEventListener("input", () => { ef.value = vIn.value; touch(); });
        _sbCreatorLabeledField(eGrid, "Bonus value", vIn);
      }

      const condIn = _sbCreatorMakeInput("text", ef.condition || "", {
        id: `${idPrefix}EffCond_${idx}_${eIdx}`, placeholder: "e.g., against Force powers", maxlength: "160"
      });
      condIn.addEventListener("input", () => { ef.condition = condIn.value; touch(); });
      _sbCreatorLabeledField(eRow, "Condition (optional)", condIn, "is-wide");
    } else if (ef.type === "conditionalCheckMod") {
      const skillValues = ["all", ...SB_CREATOR_SKILLS.map(s => s.name)];
      if (ef.skills && !skillValues.includes(ef.skills)) skillValues.push(ef.skills);
      const skillPicker = _sbCreatorChoicePicker({
        id: `${idPrefix}EffSkill_${idx}_${eIdx}`,
        label: "Skill(s)",
        options: skillValues,
        value: ef.skills || "Perception",
        kind: "skill",
        placeholder: "Search SW5e skills…",
        expandKey: `${idPrefix}EffSkill_${idx}_${eIdx}`,
        getLabel: val => val === "all" ? "All skills" : val,
        getCategory: val => {
          if (val === "all") return "All";
          return SB_CREATOR_SKILLS.find(s => s.name === val)?.ability || "Other";
        },
        onSelect: val => {
          ef.skills = val;
          touch();
          _renderStatblockCreator();
        }
      });
      eRow.insertBefore(skillPicker, eGrid);

      const mSel = _sbCreatorMakeSelect([
        { value: "advantage", label: "Advantage" },
        { value: "disadvantage", label: "Disadvantage" },
        { value: "bonus", label: "Flat bonus" }
      ], ef.mode || "advantage", { id: `${idPrefix}EffMode_${idx}_${eIdx}` });
      mSel.addEventListener("change", () => { ef.mode = mSel.value; touch(); _renderStatblockCreator(); });
      _sbCreatorLabeledField(eGrid, "Modifier mode", mSel);

      if (ef.mode === "bonus") {
        const vIn = _sbCreatorMakeInput("number", ef.value || "2", {
          id: `${idPrefix}EffVal_${idx}_${eIdx}`, min: "-20", max: "20"
        });
        vIn.addEventListener("input", () => { ef.value = vIn.value; touch(); });
        _sbCreatorLabeledField(eGrid, "Bonus value", vIn);
      }

      const condIn = _sbCreatorMakeInput("text", ef.condition || "", {
        id: `${idPrefix}EffCond_${idx}_${eIdx}`, placeholder: "e.g., relying on sight or smell", maxlength: "160"
      });
      condIn.addEventListener("input", () => { ef.condition = condIn.value; touch(); });
      _sbCreatorLabeledField(eRow, "Condition", condIn, "is-wide");
    } else if (ef.type === "acBonus") {
      const vIn = _sbCreatorMakeInput("number", ef.value ?? 2, {
        id: `${idPrefix}EffVal_${idx}_${eIdx}`, min: "-10", max: "20"
      });
      vIn.addEventListener("input", () => { ef.value = Math.round(Number(vIn.value) || 0); touch(); });
      _sbCreatorLabeledField(eGrid, "AC bonus", vIn);

      const condIn = _sbCreatorMakeInput("text", ef.condition || "", {
        id: `${idPrefix}EffCond_${idx}_${eIdx}`, placeholder: "e.g., against one melee attack", maxlength: "160"
      });
      condIn.addEventListener("input", () => { ef.condition = condIn.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Condition (optional)", condIn);
    } else if (ef.type === "damageReduction") {
      const amtIn = _sbCreatorMakeInput("text", ef.amount || "3", {
        id: `${idPrefix}EffAmt_${idx}_${eIdx}`, placeholder: "e.g., 3 or Proficiency Bonus", maxlength: "24"
      });
      amtIn.addEventListener("input", () => { ef.amount = amtIn.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Reduction amount", amtIn);

      const dtIn = _sbCreatorMakeInput("text", ef.damageTypes || "kinetic", {
        id: `${idPrefix}EffDtypes_${idx}_${eIdx}`, placeholder: "e.g., kinetic, energy", maxlength: "120"
      });
      dtIn.addEventListener("input", () => { ef.damageTypes = dtIn.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Damage types", dtIn);

      const minIn = _sbCreatorMakeInput("number", ef.minDamage ?? 0, {
        id: `${idPrefix}EffMin_${idx}_${eIdx}`, min: "0", max: "20"
      });
      minIn.addEventListener("input", () => { ef.minDamage = Math.max(0, Math.round(Number(minIn.value) || 0)); touch(); });
      _sbCreatorLabeledField(eGrid, "Minimum damage", minIn);

      const condIn = _sbCreatorMakeInput("text", ef.condition || "", {
        id: `${idPrefix}EffCond_${idx}_${eIdx}`, placeholder: "e.g., from nonenhanced weapons", maxlength: "160"
      });
      condIn.addEventListener("input", () => { ef.condition = condIn.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Condition (optional)", condIn);
    } else if (ef.type === "actionGrant") {
      const zonePills = _sbCreatorPillGroup({
        id: `${idPrefix}EffZone_${idx}_${eIdx}`,
        label: "Action zone",
        options: SB_CREATOR_ACTION_ZONES,
        value: ef.zone || "special",
        onSelect: val => { ef.zone = val; touch(); _renderStatblockCreator(); }
      });
      eRow.insertBefore(zonePills, eGrid);

      const nIn = _sbCreatorMakeInput("text", ef.name || "", {
        id: `${idPrefix}EffName_${idx}_${eIdx}`, placeholder: "Action label", maxlength: "80"
      });
      nIn.addEventListener("input", () => { ef.name = nIn.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Grant name", nIn);

      const auraIn = _sbCreatorMakeInput("text", ef.auraRadius || "", {
        id: `${idPrefix}EffAura_${idx}_${eIdx}`, placeholder: "e.g., 10 ft.", maxlength: "30"
      });
      auraIn.addEventListener("input", () => { ef.auraRadius = auraIn.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Aura / range (optional)", auraIn);

      _renderSbCombatResolutionFields(eRow, ef, {
        idPrefix: `${idPrefix}Eff_${idx}_${eIdx}_`,
        touch,
        isActionGrant: true
      });

      // Unified actionGrant.cost builder (zero <select>)
      if (!ef.cost) ef.cost = _sbDefaultCostDraft();
      const costPoolPills = _sbCreatorPillGroup({
        id: `${idPrefix}EffCostPool_${idx}_${eIdx}`,
        label: "Unified cost pool",
        options: SB_CREATOR_COST_POOLS,
        value: ef.cost.pool || "",
        onSelect: val => { ef.cost.pool = val; touch(); _renderStatblockCreator(); }
      });
      eRow.append(costPoolPills);
      if (ef.cost.pool) {
        const cGrid = appendText(eRow, "div", "");
        cGrid.className = "sbCreatorGrid";
        const cAmt = _sbCreatorMakeInput("number", ef.cost.amount || "1", {
          id: `${idPrefix}EffCostAmt_${idx}_${eIdx}`, min: "0", max: "99"
        });
        cAmt.addEventListener("input", () => { ef.cost.amount = cAmt.value.trim(); touch(); });
        _sbCreatorLabeledField(cGrid, "Cost amount", cAmt);

        const cMax = _sbCreatorMakeInput("number", ef.cost.maxAmount || "", {
          id: `${idPrefix}EffCostMax_${idx}_${eIdx}`, min: "0", max: "99", placeholder: "Optional"
        });
        cMax.addEventListener("input", () => { ef.cost.maxAmount = cMax.value.trim(); touch(); });
        _sbCreatorLabeledField(cGrid, "Max amount", cMax);

        if (ef.cost.pool === "resource") {
          const availCostPools = _sbCollectAvailableResourcePools(_sbCreatorDraft);
          if (availCostPools.length) {
            const costPoolPick = _sbCreatorPillGroup({
              id: `${idPrefix}EffCostPoolPick_${idx}_${eIdx}`,
              label: "Cost resource pool",
              options: [
                { value: "", label: "None" },
                ...availCostPools.map(pl => ({ value: pl.id, label: pl.name + (pl.isShared ? " (Shared)" : "") }))
              ],
              value: availCostPools.some(pl => pl.id === ef.cost.resourceId) ? ef.cost.resourceId : "",
              onSelect: val => { ef.cost.resourceId = val; touch(); _renderStatblockCreator(); }
            });
            eRow.append(costPoolPick);
          }
        }
      }

      // Phase 7 GM Combat Trigger & Reaction Phase Authoring (zero <select>)
      const trigPicker = _sbCreatorChoicePicker({
        id: `${idPrefix}EffTrigEvent_${idx}_${eIdx}`,
        label: "GM Trigger Event",
        options: SB_CREATOR_TRIGGER_EVENTS.map(t => t.value),
        value: ef.triggerEvent || "",
        kind: "triggerEvent",
        placeholder: "Search trigger events…",
        expandKey: `${idPrefix}EffTrigEvent_${idx}_${eIdx}`,
        getLabel: val => SB_CREATOR_TRIGGER_EVENTS.find(t => t.value === val)?.label || (val || "None (manual use)"),
        onSelect: val => {
          ef.triggerEvent = val;
          if (!val) ef._extraTriggerEvents = [];
          if (val && !ef.reactionPhase) {
            ef.reactionPhase = (val === "onTakeDamage" || val === "onDamage" || val === "onFall" || val === "onCrit")
              ? "damagePhase"
              : "preDamage";
          }
          touch();
          _renderStatblockCreator();
        }
      });
      eRow.append(trigPicker);

      const phasePills = _sbCreatorPillGroup({
        id: `${idPrefix}EffRxPhase_${idx}_${eIdx}`,
        label: "Resolution phase",
        options: SB_CREATOR_REACTION_PHASES,
        value: ef.reactionPhase || "",
        onSelect: val => { ef.reactionPhase = val; touch(); _renderStatblockCreator(); }
      });
      eRow.append(phasePills);

      const modKindPicker = _sbCreatorChoicePicker({
        id: `${idPrefix}EffRxModKind_${idx}_${eIdx}`,
        label: "Reaction / Interrupt Modifier",
        options: SB_CREATOR_REACTION_MODIFIER_KINDS.map(m => m.value),
        value: ef.reactionModifierKind || "",
        kind: "reactionModifierKind",
        placeholder: "Search modifier kinds…",
        expandKey: `${idPrefix}EffRxModKind_${idx}_${eIdx}`,
        getLabel: val => SB_CREATOR_REACTION_MODIFIER_KINDS.find(m => m.value === val)?.label || (val || "None / General"),
        onSelect: val => {
          ef.reactionModifierKind = val;
          if (val === "saveOverride") ef.autoSucceedSave = true;
          touch();
          _renderStatblockCreator();
        }
      });
      eRow.append(modKindPicker);

      const trigScopePills = _sbCreatorPillGroup({
        id: `${idPrefix}EffTrigScope_${idx}_${eIdx}`,
        label: "Trigger attack scope",
        options: SB_CREATOR_TRIGGER_SCOPES,
        value: ef.triggerScope || "",
        onSelect: val => { ef.triggerScope = val; touch(); _renderStatblockCreator(); }
      });
      eRow.append(trigScopePills);

      // Conditional modifier details (AC boost, Damage Mitigation/Reflect, Auto-Succeed Save)
      const modGrid = appendText(eRow, "div", "");
      modGrid.className = "sbCreatorGrid";
      if (ef.reactionModifierKind === "acBoost" || ef.acBonus) {
        const acIn = _sbCreatorMakeInput("text", ef.acBonus || "", {
          id: `${idPrefix}EffAcBonus_${idx}_${eIdx}`,
          placeholder: "e.g., 5 or 1d8",
          maxlength: "24"
        });
        acIn.addEventListener("input", () => { ef.acBonus = acIn.value; touch(); });
        _sbCreatorLabeledField(modGrid, "AC bonus (number or dice)", acIn);
      }

      const flagRow = appendText(eRow, "div", "");
      flagRow.className = "sbCreatorActionToggles";

      const autoSaveLbl = document.createElement("label");
      autoSaveLbl.className = "sbCreatorInlineCheck";
      const autoSaveChk = _sbCreatorMakeInput("checkbox", "", { id: `${idPrefix}EffAutoSave_${idx}_${eIdx}` });
      autoSaveChk.checked = Boolean(ef.autoSucceedSave);
      autoSaveChk.addEventListener("change", () => {
        ef.autoSucceedSave = autoSaveChk.checked;
        if (ef.autoSucceedSave) {
          if (!ef.triggerEvent) ef.triggerEvent = "onFailedSave";
          if (!ef.reactionPhase) ef.reactionPhase = "preDamage";
          if (!ef.reactionModifierKind) ef.reactionModifierKind = "saveOverride";
        }
        touch();
        _renderStatblockCreator();
      });
      autoSaveLbl.append(autoSaveChk, document.createTextNode("Auto-succeed failed save (Legendary Resistance)"));
      flagRow.append(autoSaveLbl);

      if (ef.reactionModifierKind === "damageMitigation" || ef.reactionModifierKind === "damageReflect" || ef.damageMultiplier || ef.canReflectOnZero) {
        const halfLbl = document.createElement("label");
        halfLbl.className = "sbCreatorInlineCheck";
        const halfChk = _sbCreatorMakeInput("checkbox", "", { id: `${idPrefix}EffHalfDmg_${idx}_${eIdx}` });
        halfChk.checked = String(ef.damageMultiplier) === "0.5";
        halfChk.addEventListener("change", () => {
          ef.damageMultiplier = halfChk.checked ? "0.5" : "";
          touch();
        });
        halfLbl.append(halfChk, document.createTextNode("Halve incoming damage (0.5×)"));
        flagRow.append(halfLbl);

        const reflLbl = document.createElement("label");
        reflLbl.className = "sbCreatorInlineCheck";
        const reflChk = _sbCreatorMakeInput("checkbox", "", { id: `${idPrefix}EffReflect_${idx}_${eIdx}` });
        reflChk.checked = Boolean(ef.canReflectOnZero);
        reflChk.addEventListener("change", () => {
          ef.canReflectOnZero = reflChk.checked;
          touch();
        });
        reflLbl.append(reflChk, document.createTextNode("Can reflect on 0 damage"));
        flagRow.append(reflLbl);

        const rmIn = _sbCreatorMakeInput("text", ef.reflectMultiplier || "", {
          id: `${idPrefix}EffReflMult_${idx}_${eIdx}`, placeholder: "e.g., 0.5 or 1", maxlength: "12"
        });
        rmIn.addEventListener("input", () => { ef.reflectMultiplier = rmIn.value.trim(); touch(); });
        _sbCreatorLabeledField(modGrid, "Reflect multiplier", rmIn);
      }

      if (ef.reactionModifierKind === "acBoost" || ef.singleAttack) {
        const saLbl = document.createElement("label");
        saLbl.className = "sbCreatorInlineCheck";
        const saChk = _sbCreatorMakeInput("checkbox", "", { id: `${idPrefix}EffSingleAtk_${idx}_${eIdx}` });
        saChk.checked = Boolean(ef.singleAttack);
        saChk.addEventListener("change", () => { ef.singleAttack = saChk.checked; touch(); });
        saLbl.append(saChk, document.createTextNode("Single-attack AC boost (does not persist)"));
        flagRow.append(saLbl);
      }

      // Shared Resource Pool linking
      const availPools = _sbCollectAvailableResourcePools(_sbCreatorDraft);
      if (availPools.length) {
        const poolPills = _sbCreatorPillGroup({
          id: `${idPrefix}EffPoolPick_${idx}_${eIdx}`,
          label: "Link resource pool",
          options: [
            { value: "", label: "None" },
            ...availPools.map(pl => ({ value: pl.id, label: pl.name + (pl.isShared ? " (Shared)" : "") }))
          ],
          value: availPools.some(pl => pl.id === ef.resourceId) ? ef.resourceId : "",
          onSelect: val => {
            ef.resourceId = val;
            const picked = availPools.find(pl => pl.id === val);
            ef.sharedResource = Boolean(picked && picked.isShared);
            touch();
            _renderStatblockCreator();
          }
        });
        eRow.append(poolPills);
      }
      const sharedLbl = document.createElement("label");
      sharedLbl.className = "sbCreatorInlineCheck";
      const sharedChk = _sbCreatorMakeInput("checkbox", "", { id: `${idPrefix}EffSharedRes_${idx}_${eIdx}` });
      sharedChk.checked = Boolean(ef.sharedResource);
      sharedChk.addEventListener("change", () => { ef.sharedResource = sharedChk.checked; touch(); });
      sharedLbl.append(sharedChk, document.createTextNode("Shared resource pool"));
      eRow.append(sharedLbl);

      const ccToggle = _sbCreatorPillGroup({
        id: `${idPrefix}EffCcToggle_${idx}_${eIdx}`,
        label: "Contested check",
        options: [
          { value: "none", label: "None" },
          { value: "contested", label: "Contested" }
        ],
        value: ef.ccEnabled ? "contested" : "none",
        onSelect: val => {
          ef.ccEnabled = val === "contested";
          if (ef.ccEnabled && !ef.ccActorMode) ef.ccActorMode = "skill";
          if (ef.ccEnabled && !ef.ccOpponentMode) ef.ccOpponentMode = "skill";
          touch();
          _renderStatblockCreator();
        }
      });
      eRow.append(ccToggle);

      if (ef.ccEnabled) {
        const actorModePills = _sbCreatorPillGroup({
          id: `${idPrefix}EffCcActorMode_${idx}_${eIdx}`,
          label: "Actor check type",
          options: [
            { value: "skill", label: "Skill" },
            { value: "ability", label: "Ability" }
          ],
          value: ef.ccActorMode === "ability" ? "ability" : "skill",
          onSelect: val => { ef.ccActorMode = val; touch(); _renderStatblockCreator(); }
        });
        eRow.append(actorModePills);

        if (ef.ccActorMode === "ability") {
          const actorAbPills = _sbCreatorPillGroup({
            id: `${idPrefix}EffCcActorAb_${idx}_${eIdx}`,
            label: "Actor ability",
            options: [
              { value: "", label: "None" },
              ...SB_CREATOR_ABILITIES.map(a => ({ value: a.key, label: a.key }))
            ],
            value: ef.ccActorAbility || "",
            onSelect: val => { ef.ccActorAbility = val; touch(); _renderStatblockCreator(); }
          });
          eRow.append(actorAbPills);
        } else {
          const curActorSkills = String(ef.ccActorSkill || "").split(/[,;]/).map(s => s.trim()).filter(Boolean);
          const actorSkillOpts = SB_CREATOR_SKILLS.map(s => ({ value: s.name, label: s.name }));
          for (const extra of curActorSkills) {
            if (!actorSkillOpts.some(o => o.value === extra)) actorSkillOpts.push({ value: extra, label: extra });
          }
          const actorSkPills = _sbCreatorPillGroup({
            id: `${idPrefix}EffCcActorSk_${idx}_${eIdx}`,
            label: "Actor skill(s)",
            options: actorSkillOpts,
            multi: true,
            selected: curActorSkills,
            onToggle: (val, isSel) => {
              const nextSet = new Set(String(ef.ccActorSkill || "").split(/[,;]/).map(s => s.trim()).filter(Boolean));
              if (isSel) nextSet.add(val); else nextSet.delete(val);
              ef.ccActorSkill = [...nextSet].join(", ");
              touch();
              _renderStatblockCreator();
            }
          });
          eRow.append(actorSkPills);
        }

        const oppModePills = _sbCreatorPillGroup({
          id: `${idPrefix}EffCcOppMode_${idx}_${eIdx}`,
          label: "Opponent check type",
          options: [
            { value: "skill", label: "Skill" },
            { value: "ability", label: "Ability" }
          ],
          value: ef.ccOpponentMode === "ability" ? "ability" : "skill",
          onSelect: val => { ef.ccOpponentMode = val; touch(); _renderStatblockCreator(); }
        });
        eRow.append(oppModePills);

        if (ef.ccOpponentMode === "ability") {
          const oppAbPills = _sbCreatorPillGroup({
            id: `${idPrefix}EffCcOppAb_${idx}_${eIdx}`,
            label: "Opponent ability",
            options: [
              { value: "", label: "None" },
              ...SB_CREATOR_ABILITIES.map(a => ({ value: a.key, label: a.key }))
            ],
            value: ef.ccOpponentAbility || "",
            onSelect: val => { ef.ccOpponentAbility = val; touch(); _renderStatblockCreator(); }
          });
          eRow.append(oppAbPills);
        } else {
          const curOppSkills = String(ef.ccOpponentSkills || "").split(/[,;]/).map(s => s.trim()).filter(Boolean);
          const oppSkillOpts = SB_CREATOR_SKILLS.map(s => ({ value: s.name, label: s.name }));
          for (const extra of curOppSkills) {
            if (!oppSkillOpts.some(o => o.value === extra)) oppSkillOpts.push({ value: extra, label: extra });
          }
          const oppSkPills = _sbCreatorPillGroup({
            id: `${idPrefix}EffCcOppSk_${idx}_${eIdx}`,
            label: "Opponent skill(s)",
            options: oppSkillOpts,
            multi: true,
            selected: curOppSkills,
            onToggle: (val, isSel) => {
              const nextSet = new Set(String(ef.ccOpponentSkills || "").split(/[,;]/).map(s => s.trim()).filter(Boolean));
              if (isSel) nextSet.add(val); else nextSet.delete(val);
              ef.ccOpponentSkills = [...nextSet].join(", ");
              touch();
              _renderStatblockCreator();
            }
          });
          eRow.append(oppSkPills);
        }
      }

      const sumIn = _sbCreatorMakeInput("text", ef.summary || "", {
        id: `${idPrefix}EffSum_${idx}_${eIdx}`, placeholder: "Concise combat summary...", maxlength: "240"
      });
      sumIn.addEventListener("input", () => { ef.summary = sumIn.value; touch(); });
      _sbCreatorLabeledField(eRow, "Summary", sumIn, "is-wide");
    } else if (ef.type === "combatTrait") {
      const kindPills = _sbCreatorPillGroup({
        id: `${idPrefix}EffCtKind_${idx}_${eIdx}`,
        label: "Reaction trait type",
        options: SB_CREATOR_COMBAT_TRAIT_KINDS,
        value: ef.kind || "specialReactionPool",
        onSelect: val => { ef.kind = val; touch(); _renderStatblockCreator(); }
      });
      eRow.insertBefore(kindPills, eGrid);

      if (ef.kind === "extraReactionPerRound") {
        const valIn = _sbCreatorMakeInput("number", ef.value ?? 1, {
          id: `${idPrefix}EffCtVal_${idx}_${eIdx}`, min: "1", max: "5"
        });
        valIn.addEventListener("input", () => {
          ef.value = Math.max(1, Math.min(5, Math.round(Number(valIn.value) || 1)));
          touch();
        });
        _sbCreatorLabeledField(eGrid, "Extra reactions per round", valIn);
      } else if (ef.kind === "damageThreshold") {
        const dtValIn = _sbCreatorMakeInput("number", ef.value ?? 10, {
          id: `${idPrefix}EffCtVal_${idx}_${eIdx}`, min: "1", max: "999"
        });
        dtValIn.addEventListener("input", () => {
          ef.value = Math.max(1, Math.min(999, Math.round(Number(dtValIn.value) || 10)));
          touch();
        });
        _sbCreatorLabeledField(eGrid, "Damage threshold", dtValIn);
      } else if (ef.kind === "packTactics") {
        const ptRadIn = _sbCreatorMakeInput("number", ef.allyRadiusFeet ?? 5, {
          id: `${idPrefix}EffCtRad_${idx}_${eIdx}`, min: "5", max: "60", step: "5"
        });
        ptRadIn.addEventListener("input", () => {
          ef.allyRadiusFeet = Math.max(5, Math.round(Number(ptRadIn.value) || 5));
          touch();
        });
        _sbCreatorLabeledField(eGrid, "Ally radius (ft.)", ptRadIn);
      } else if (ef.kind === "chargePounce") {
        const cpMoveIn = _sbCreatorMakeInput("number", ef.minMoveFeet ?? 20, {
          id: `${idPrefix}EffCtMove_${idx}_${eIdx}`, min: "5", max: "120", step: "5"
        });
        cpMoveIn.addEventListener("input", () => {
          ef.minMoveFeet = Math.max(5, Math.round(Number(cpMoveIn.value) || 20));
          touch();
        });
        _sbCreatorLabeledField(eGrid, "Minimum move (ft.)", cpMoveIn);
      } else if (ef.kind === "evasion") {
        const evAbPills = _sbCreatorPillGroup({
          id: `${idPrefix}EffCtEvAb_${idx}_${eIdx}`,
          label: "Evasion save ability",
          options: SB_CREATOR_ABILITIES.map(a => ({ value: a.key, label: a.short })),
          value: ef.saveAbility || "Dexterity",
          onSelect: val => { ef.saveAbility = val; touch(); _renderStatblockCreator(); }
        });
        eRow.append(evAbPills);
      } else if (["siegeMonster", "flyby", "reckless", "extraFirstRoundTurn"].includes(ef.kind)) {
        // Pure flag combat traits: note field below captures any custom summary
      } else {
        const lblIn = _sbCreatorMakeInput("text", ef.label || "", {
          id: `${idPrefix}EffCtLabel_${idx}_${eIdx}`, placeholder: "e.g., Sentinel Mastery (Opportunity Attack)", maxlength: "80"
        });
        lblIn.addEventListener("input", () => { ef.label = lblIn.value; touch(); });
        _sbCreatorLabeledField(eGrid, "Pool label", lblIn);

        const cntIn = _sbCreatorMakeInput("number", ef.count ?? 1, {
          id: `${idPrefix}EffCtCount_${idx}_${eIdx}`, min: "1", max: "10"
        });
        cntIn.addEventListener("input", () => {
          ef.count = Math.max(1, Math.min(10, Math.round(Number(cntIn.value) || 1)));
          touch();
        });
        _sbCreatorLabeledField(eGrid, "Special reactions", cntIn);

        const scopePills = _sbCreatorPillGroup({
          id: `${idPrefix}EffCtScope_${idx}_${eIdx}`,
          label: "Special reaction scope",
          options: SB_CREATOR_SPECIAL_REACTION_SCOPES,
          value: ef.scope || "opportunityAttack",
          onSelect: val => { ef.scope = val; touch(); _renderStatblockCreator(); }
        });
        eRow.append(scopePills);

        const cadPills = _sbCreatorPillGroup({
          id: `${idPrefix}EffCtCadence_${idx}_${eIdx}`,
          label: "Pool cadence",
          options: SB_CREATOR_SPECIAL_REACTION_CADENCES,
          value: ef.cadence || "perRound",
          onSelect: val => { ef.cadence = val; touch(); _renderStatblockCreator(); }
        });
        eRow.append(cadPills);

        if (ef.scope === "specificAction") {
          const actIn = _sbCreatorMakeInput("text", ef.allowedActions || "", {
            id: `${idPrefix}EffCtActions_${idx}_${eIdx}`, placeholder: "e.g., Opportunity Attack, Deflection", maxlength: "160"
          });
          actIn.addEventListener("input", () => { ef.allowedActions = actIn.value; touch(); });
          _sbCreatorLabeledField(eRow, "Allowed action names (comma-separated)", actIn, "is-wide");
        } else if (ef.scope === "triggerEvent") {
          const trigMulti = _sbCreatorPillGroup({
            id: `${idPrefix}EffCtTrigs_${idx}_${eIdx}`,
            label: "Allowed trigger events",
            options: SB_CREATOR_SPECIAL_REACTION_TRIGGERS,
            multi: true,
            selected: Array.isArray(ef.allowedTriggerEvents) ? ef.allowedTriggerEvents : [],
            onToggle: (val, checked) => {
              const cur = new Set(Array.isArray(ef.allowedTriggerEvents) ? ef.allowedTriggerEvents : []);
              if (checked) cur.add(val);
              else cur.delete(val);
              ef.allowedTriggerEvents = [...cur];
              touch();
              _renderStatblockCreator();
            }
          });
          eRow.append(trigMulti);
        }
      }

      const ctNote = _sbCreatorMakeInput("text", ef.note || "", {
        id: `${idPrefix}EffCtNote_${idx}_${eIdx}`, placeholder: "Rule summary (max 1 reaction per turn enforced automatically)...", maxlength: "240"
      });
      ctNote.addEventListener("input", () => { ef.note = ctNote.value; touch(); });
      _sbCreatorLabeledField(eRow, "Rule note", ctNote, "is-wide");
    } else if (ef.type === "resourcePool") {
      const nameIn = _sbCreatorMakeInput("text", ef.name || "", {
        id: `${idPrefix}EffName_${idx}_${eIdx}`, placeholder: "Pool display name", maxlength: "80"
      });
      nameIn.addEventListener("input", () => { ef.name = nameIn.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Pool name", nameIn);

      const maxIn = _sbCreatorMakeInput("text", ef.max || "1", {
        id: `${idPrefix}EffMax_${idx}_${eIdx}`, placeholder: "e.g., 1 or 3", maxlength: "24"
      });
      maxIn.addEventListener("input", () => { ef.max = maxIn.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Max uses", maxIn);

      const rechSel = _sbCreatorMakeSelect(SB_CREATOR_RESOURCE_RECHARGES, ef.recharge || "long", {
        id: `${idPrefix}EffRech_${idx}_${eIdx}`
      });
      rechSel.addEventListener("change", () => { ef.recharge = rechSel.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Recharge", rechSel);
    } else if (ef.type === "hideRule") {
      const kindPills = _sbCreatorPillGroup({
        id: `${idPrefix}EffHideKind_${idx}_${eIdx}`,
        label: "Hide rule kind",
        options: SB_CREATOR_HIDE_RULE_KINDS,
        value: ef.kind || "obscurementEligibility",
        onSelect: val => { ef.kind = val; touch(); _renderStatblockCreator(); }
      });
      eRow.append(kindPills);

      const condIn = _sbCreatorMakeInput("text", ef.condition || "", {
        id: `${idPrefix}EffHideCond_${idx}_${eIdx}`, placeholder: "e.g., lightly obscured", maxlength: "160"
      });
      condIn.addEventListener("input", () => { ef.condition = condIn.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Condition", condIn);

      const penIn = _sbCreatorMakeInput("number", ef.perceptionPenalty || "", {
        id: `${idPrefix}EffHidePen_${idx}_${eIdx}`, placeholder: "\u221210", min: "-20", max: "0"
      });
      penIn.addEventListener("input", () => { ef.perceptionPenalty = penIn.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Observer Perception penalty", penIn);

      const availHidePools = _sbCollectAvailableResourcePools(_sbCreatorDraft);
      if (availHidePools.length) {
        const hidePoolPick = _sbCreatorPillGroup({
          id: `${idPrefix}EffHidePoolPick_${idx}_${eIdx}`,
          label: "Link resource pool",
          options: [
            { value: "", label: "None" },
            ...availHidePools.map(pl => ({ value: pl.id, label: pl.name + (pl.isShared ? " (Shared)" : "") }))
          ],
          value: availHidePools.some(pl => pl.id === ef.resourceId) ? ef.resourceId : "",
          onSelect: val => { ef.resourceId = val; touch(); _renderStatblockCreator(); }
        });
        eRow.append(hidePoolPick);
      }

      const smPills = _sbCreatorPillGroup({
        id: `${idPrefix}EffHideMode_${idx}_${eIdx}`,
        label: "Stealth check mode",
        options: SB_CREATOR_HIDE_STEALTH_MODES,
        value: ef.stealthMode || "",
        onSelect: val => { ef.stealthMode = val; touch(); _renderStatblockCreator(); }
      });
      eRow.append(smPills);

      const hideFlags = [
        ...(ef.requiresZeroMove ? ["requiresZeroMove"] : []),
        ...(ef.requiresProne ? ["requiresProne"] : []),
        ...(ef.observerDisadvantage ? ["observerDisadvantage"] : [])
      ];
      const flagPills = _sbCreatorPillGroup({
        id: `${idPrefix}EffHideFlags_${idx}_${eIdx}`,
        label: "Conditions & observer flags",
        options: [
          { value: "requiresZeroMove", label: "Requires 0 ft movement" },
          { value: "requiresProne", label: "Requires Prone" },
          { value: "observerDisadvantage", label: "Observer Perception disadvantage" }
        ],
        multi: true,
        selected: hideFlags,
        onToggle: (key, on) => { ef[key] = Boolean(on); touch(); _renderStatblockCreator(); }
      });
      eRow.append(flagPills);

      const noteIn = _sbCreatorMakeInput("text", ef.note || "", {
        id: `${idPrefix}EffHideNote_${idx}_${eIdx}`, placeholder: "Concise Hide rule note...", maxlength: "240"
      });
      noteIn.addEventListener("input", () => { ef.note = noteIn.value; touch(); });
      _sbCreatorLabeledField(eRow, "Rule note", noteIn, "is-wide");
    } else if (ef.type === "contextualNote") {
      const surfSel = _sbCreatorMakeSelect(
        SB_CREATOR_CONTEXTUAL_SURFACES.map(s => ({ value: s, label: s })),
        ef.surface || "defenses",
        { id: `${idPrefix}EffSurf_${idx}_${eIdx}` }
      );
      surfSel.addEventListener("change", () => { ef.surface = surfSel.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Surface", surfSel);

      const titleIn = _sbCreatorMakeInput("text", ef.title || "", {
        id: `${idPrefix}EffTitle_${idx}_${eIdx}`, placeholder: "Rule title", maxlength: "80"
      });
      titleIn.addEventListener("input", () => { ef.title = titleIn.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Title", titleIn);

      const pillIn = _sbCreatorMakeInput("text", ef.pillLabel || "", {
        id: `${idPrefix}EffPill_${idx}_${eIdx}`, placeholder: "Effect-first pill label (optional)", maxlength: "60"
      });
      pillIn.addEventListener("input", () => { ef.pillLabel = pillIn.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Pill label (effect-first)", pillIn);

      const toneSel = _sbCreatorMakeSelect([
        { value: "", label: "Default" },
        { value: "bonus", label: "Bonus" },
        { value: "resistance", label: "Resistance" },
        { value: "vulnerability", label: "Vulnerability" },
        { value: "concentration", label: "Concentration" }
      ], ef.pillTone || "", { id: `${idPrefix}EffTone_${idx}_${eIdx}` });
      toneSel.addEventListener("change", () => { ef.pillTone = toneSel.value; touch(); });
      _sbCreatorLabeledField(eGrid, "Pill tone", toneSel);

      const handledPills = _sbCreatorPillGroup({
        id: `${idPrefix}EffHandledBy_${idx}_${eIdx}`,
        label: "Handled by modal (optional)",
        options: SB_CREATOR_HANDLED_BY_OPTIONS,
        value: ef.handledBy || "",
        onSelect: val => { ef.handledBy = val; touch(); _renderStatblockCreator(); }
      });
      eRow.append(handledPills);

      const txtIn = _sbCreatorMakeInput("text", ef.text || "", {
        id: `${idPrefix}EffText_${idx}_${eIdx}`, placeholder: "Concise rule text...", maxlength: "240"
      });
      txtIn.addEventListener("input", () => { ef.text = txtIn.value; touch(); });
      _sbCreatorLabeledField(eRow, "Rule text", txtIn, "is-wide");
    }
  });
}

function _renderSbActionEditorCard(parent, opts) {
  const { title, list, addButtons, idPrefix, allowMultiattack, allowAttack, allowReactionKind, emptyHint } = opts;
  const card = appendText(parent, "div", "");
  card.className = "sbCreatorCard";
  const head = appendText(card, "div", "");
  head.className = "sbCreatorCardHead";
  appendText(head, "h3", `${title} (${list.length})`);
  const btnGroup = appendText(head, "div", "");
  btnGroup.className = "sbCreatorHeadBtns";
  for (const cfg of addButtons) {
    const b = appendText(btnGroup, "button", cfg.label);
    b.type = "button";
    b.id = cfg.id;
    if (cfg.primary) b.className = "restPrimary";
    b.addEventListener("click", () => {
      cfg.onAdd();
      _renderStatblockCreator();
      const targetIdx = cfg.insertTop ? 0 : (list.length - 1);
      getElementById(`${idPrefix}Name_${targetIdx}`)?.focus();
    });
  }

  if (!list.length) {
    appendText(card, "p", emptyHint).className = "muted sbCreatorEmptyHint";
    return;
  }

  const listWrap = appendText(card, "div", "");
  listWrap.className = "sbCreatorTraitList";

  list.forEach((item, idx) => {
    const row = appendText(listWrap, "div", "");
    row.className = "sbCreatorTraitItem";

    const topRow = appendText(row, "div", "");
    topRow.className = "sbCreatorTraitTop";

    const nameIn = _sbCreatorMakeInput("text", item.name, {
      id: `${idPrefix}Name_${idx}`,
      placeholder: allowMultiattack ? "Action name (e.g., Vibroblade, Thermal Detonator)" : "Name",
      maxlength: "100",
      "aria-label": `${title} ${idx + 1} name`
    });
    nameIn.addEventListener("input", () => { item.name = nameIn.value; item._edited = true; });
    topRow.append(nameIn);

    const ctrlBtns = appendText(topRow, "div", "");
    ctrlBtns.className = "sbCreatorTraitBtns";

    const upBtn = appendText(ctrlBtns, "button", "Up");
    upBtn.type = "button";
    upBtn.id = `${idPrefix}Up_${idx}`;
    upBtn.disabled = idx === 0;
    upBtn.setAttribute("aria-label", `Move ${title} ${idx + 1} up`);
    upBtn.addEventListener("click", () => {
      if (idx > 0) {
        _sbSwapArray(list, idx - 1, idx);
        const nextIdx = idx - 1;
        const nextId = nextIdx > 0 ? `${idPrefix}Up_${nextIdx}` : `${idPrefix}Down_0`;
        _renderStatblockCreator({ focusOverride: { kind: "id", id: nextId, fallbackId: `${idPrefix}Name_${nextIdx}` } });
      }
    });

    const downBtn = appendText(ctrlBtns, "button", "Down");
    downBtn.type = "button";
    downBtn.id = `${idPrefix}Down_${idx}`;
    downBtn.disabled = idx === list.length - 1;
    downBtn.setAttribute("aria-label", `Move ${title} ${idx + 1} down`);
    downBtn.addEventListener("click", () => {
      if (idx < list.length - 1) {
        _sbSwapArray(list, idx, idx + 1);
        const nextIdx = idx + 1;
        const nextId = nextIdx < list.length - 1 ? `${idPrefix}Down_${nextIdx}` : `${idPrefix}Up_${nextIdx}`;
        _renderStatblockCreator({ focusOverride: { kind: "id", id: nextId, fallbackId: `${idPrefix}Name_${nextIdx}` } });
      }
    });

    const rmBtn = appendText(ctrlBtns, "button", "Remove");
    rmBtn.type = "button";
    rmBtn.id = `${idPrefix}Rm_${idx}`;
    rmBtn.className = "sbCreatorRemoveBtn";
    rmBtn.setAttribute("aria-label", `Remove ${title} ${idx + 1}`);
    rmBtn.addEventListener("click", () => {
      list.splice(idx, 1);
      const fallbackAddId = addButtons[addButtons.length - 1]?.id || "statblockCreatorTitle";
      const nextId = list.length ? `${idPrefix}Name_${Math.min(idx, list.length - 1)}` : fallbackAddId;
      _renderStatblockCreator({ focusOverride: { kind: "id", id: nextId, fallbackId: fallbackAddId } });
    });

    // Toggles row (Multiattack / Structured Attack)
    if (allowMultiattack || allowAttack) {
      const toggleRow = appendText(row, "div", "");
      toggleRow.className = "sbCreatorActionToggles";
      if (allowMultiattack) {
        const mLbl = document.createElement("label");
        mLbl.className = "sbCreatorInlineCheck";
        const mChk = _sbCreatorMakeInput("checkbox", "", { id: `${idPrefix}Multi_${idx}` });
        mChk.checked = Boolean(item.isMultiattack);
        mChk.addEventListener("change", () => {
          item.isMultiattack = mChk.checked;
          if (item.isMultiattack) item.hasAttack = false;
          item._edited = true;
          _renderStatblockCreator();
        });
        mLbl.append(mChk, document.createTextNode("Multiattack"));
        toggleRow.append(mLbl);
      }
      if (allowAttack && !item.isMultiattack) {
        const aLbl = document.createElement("label");
        aLbl.className = "sbCreatorInlineCheck";
        const aChk = _sbCreatorMakeInput("checkbox", "", { id: `${idPrefix}HasAtk_${idx}` });
        aChk.checked = Boolean(item.hasAttack);
        aChk.addEventListener("change", () => {
          item.hasAttack = aChk.checked;
          item._edited = true;
          _renderStatblockCreator();
        });
        aLbl.append(aChk, document.createTextNode("Weapon / Special Attack"));
        toggleRow.append(aLbl);
      }
    }

    // Usage Cadence & Recharge row
    const metaRow = appendText(row, "div", "");
    metaRow.className = "sbCreatorTraitMeta";
    const cadSel = _sbCreatorMakeSelect(SB_CREATOR_TRAIT_CADENCES, item.cadence || "unlimited", {
      id: `${idPrefix}Cadence_${idx}`,
      "aria-label": `${title} ${idx + 1} cadence`
    });
    cadSel.addEventListener("change", () => {
      item.cadence = cadSel.value;
      item._edited = true;
      _renderStatblockCreator();
    });
    _sbCreatorLabeledField(metaRow, "Usage cadence", cadSel);

    if (item.cadence === "perDay" || item.cadence === "oncePerShortRest" || item.cadence === "oncePerLongRest") {
      const usesIn = _sbCreatorMakeInput("number", item.uses || 1, {
        id: `${idPrefix}Uses_${idx}`, min: "1", max: "20"
      });
      usesIn.addEventListener("input", () => {
        item.uses = Math.max(1, Math.min(20, Math.round(Number(usesIn.value) || 1)));
        item._edited = true;
      });
      _sbCreatorLabeledField(metaRow, "Uses", usesIn);
    } else if (item.cadence === "recharge") {
      const rechSel = _sbCreatorMakeSelect(
        [2, 3, 4, 5, 6].map(n => ({ value: String(n), label: n === 6 ? "Recharge 6" : `Recharge ${n}–6` })),
        String(item.rechargeMin || 5),
        { id: `${idPrefix}Recharge_${idx}` }
      );
      rechSel.addEventListener("change", () => {
        item.rechargeMin = Math.max(2, Math.min(6, parseInt(rechSel.value, 10) || 5));
        item._edited = true;
      });
      _sbCreatorLabeledField(metaRow, "Recharge roll", rechSel);
    }

    if (allowReactionKind) {
      const rkPills = _sbCreatorPillGroup({
        id: `${idPrefix}ReactionKind_${idx}`,
        label: "Reaction type",
        options: SB_CREATOR_REACTION_KINDS,
        value: item.reactionKind === "special" ? "special" : "standard",
        onSelect: val => {
          item.reactionKind = val;
          item._edited = true;
          _renderStatblockCreator();
        }
      });
      row.append(rkPills);

      const hasRxGrant = Array.isArray(item.effects) && item.effects.some(e => e && e.type === "actionGrant");
      if (!hasRxGrant) {
        const cfgRow = appendText(row, "div", "");
        cfgRow.className = "sbCreatorActionToggles";
        const cfgBtn = appendText(cfgRow, "button", "+ Configure GM reaction trigger");
        cfgBtn.type = "button";
        cfgBtn.id = `${idPrefix}CfgRxTrig_${idx}`;
        cfgBtn.className = "sbCreatorMechToggle";
        cfgBtn.addEventListener("click", () => {
          if (!Array.isArray(item.effects)) item.effects = [];
          const ag = _sbDefaultEffectDraft("actionGrant", item);
          ag.zone = "reaction";
          ag.triggerEvent = "onHit";
          ag.reactionPhase = "preDamage";
          ag.reactionModifierKind = "acBoost";
          item.effects.push(ag);
          item._showMechanics = true;
          item._edited = true;
          _renderStatblockCreator();
        });
      }
    }

    // Structured Multiattack Builder (attackCount / multiattackSpec — zero <select>)
    if (allowMultiattack && item.isMultiattack) {
      const maBox = appendText(row, "div", "");
      maBox.className = "sbCreatorMultiattackBox";
      maBox.id = `${idPrefix}MaBox_${idx}`;

      const siblingActions = _sbCollectSiblingActionNames(_sbCreatorDraft);
      const maModePills = _sbCreatorPillGroup({
        id: `${idPrefix}MaMode_${idx}`,
        label: "Multiattack structure",
        options: [
          { value: "flat", label: "Flat attack count" },
          { value: "structured", label: "Composite / branching routines" }
        ],
        value: item.multiattackMode === "structured" ? "structured" : "flat",
        onSelect: val => {
          item.multiattackMode = val;
          if (val === "structured" && (!Array.isArray(item.multiattackModes) || !item.multiattackModes.length)) {
            item.multiattackModes = [_sbDefaultMultiattackMode(0, siblingActions[0] || "")];
          }
          item._edited = true;
          _renderStatblockCreator();
        }
      });
      maBox.append(maModePills);

      if (item.multiattackMode !== "structured") {
        const flatGrid = appendText(maBox, "div", "");
        flatGrid.className = "sbCreatorGrid";
        const cntIn = _sbCreatorMakeInput("number", item.attackCount || 2, {
          id: `${idPrefix}MaCount_${idx}`, min: "2", max: "10", "aria-label": "Multiattack count"
        });
        cntIn.addEventListener("input", () => {
          item.attackCount = Math.max(2, Math.min(10, Math.round(Number(cntIn.value) || 2)));
          item._edited = true;
        });
        _sbCreatorLabeledField(flatGrid, "Attack count", cntIn);

        const presetPills = _sbCreatorPillGroup({
          id: `${idPrefix}MaPresets_${idx}`,
          label: "Quick count",
          options: [
            { value: "2", label: "2×" },
            { value: "3", label: "3×" },
            { value: "4", label: "4×" }
          ],
          value: String(item.attackCount || 2),
          onSelect: val => {
            item.attackCount = parseInt(val, 10) || 2;
            item._edited = true;
            _renderStatblockCreator();
          }
        });
        flatGrid.append(presetPills);
      } else {
        if (!Array.isArray(item.multiattackModes) || !item.multiattackModes.length) {
          item.multiattackModes = [_sbDefaultMultiattackMode(0, siblingActions[0] || "")];
        }
        const modesHead = appendText(maBox, "div", "");
        modesHead.className = "sbCreatorMechSubHead";
        appendText(modesHead, "span", `Routines / Branches (${item.multiattackModes.length})`).className = "sbCreatorLabel";
        const addModeBtn = appendText(modesHead, "button", "+ Add routine");
        addModeBtn.type = "button";
        addModeBtn.id = `${idPrefix}MaAddMode_${idx}`;
        addModeBtn.addEventListener("click", () => {
          item.multiattackModes.push(_sbDefaultMultiattackMode(item.multiattackModes.length, siblingActions[0] || ""));
          item._edited = true;
          _renderStatblockCreator();
        });

        item.multiattackModes.forEach((mode, mIdx) => {
          const mCard = appendText(maBox, "div", "");
          mCard.className = "sbCreatorMechRow sbCreatorMaModeCard";

          const mHead = appendText(mCard, "div", "");
          mHead.className = "sbCreatorMechRowHead";
          appendText(mHead, "strong", `Routine #${mIdx + 1}`);
          const rmModeBtn = appendText(mHead, "button", "Remove");
          rmModeBtn.type = "button";
          rmModeBtn.className = "sbCreatorRemoveBtn";
          rmModeBtn.id = `${idPrefix}MaRmMode_${idx}_${mIdx}`;
          rmModeBtn.disabled = item.multiattackModes.length <= 1;
          rmModeBtn.addEventListener("click", () => {
            if (item.multiattackModes.length > 1) {
              item.multiattackModes.splice(mIdx, 1);
              item._edited = true;
              _renderStatblockCreator();
            }
          });

          const mLblIn = _sbCreatorMakeInput("text", mode.label || "", {
            id: `${idPrefix}MaModeLbl_${idx}_${mIdx}`,
            placeholder: "e.g., Bite + 2× Claws",
            maxlength: "80"
          });
          mLblIn.addEventListener("input", () => {
            mode.label = mLblIn.value;
            mode.id = sbCreatorSlug(mode.label) || `mode_${mIdx + 1}`;
            item._edited = true;
          });
          _sbCreatorLabeledField(mCard, "Routine label", mLblIn, "is-wide");

          if (!Array.isArray(mode.steps)) mode.steps = [_sbDefaultMultiattackStep(siblingActions[0] || "")];
          mode.steps.forEach((st, sIdx) => {
            const sBox = appendText(mCard, "div", "");
            sBox.className = "sbCreatorMaStepRow";

            const sHead = appendText(sBox, "div", "");
            sHead.className = "sbCreatorMechRowHead";
            appendText(sHead, "span", `Step ${sIdx + 1}`).className = "sbCreatorLabel";
            const rmStepBtn = appendText(sHead, "button", "Remove step");
            rmStepBtn.type = "button";
            rmStepBtn.className = "sbCreatorRemoveBtn";
            rmStepBtn.id = `${idPrefix}MaRmStep_${idx}_${mIdx}_${sIdx}`;
            rmStepBtn.disabled = mode.steps.length <= 1;
            rmStepBtn.addEventListener("click", () => {
              if (mode.steps.length > 1) {
                mode.steps.splice(sIdx, 1);
                item._edited = true;
                _renderStatblockCreator();
              }
            });

            const tkPills = _sbCreatorPillGroup({
              id: `${idPrefix}MaStepKind_${idx}_${mIdx}_${sIdx}`,
              label: "Target type",
              options: [
                { value: "actionName", label: "Specific action" },
                { value: "actionNames", label: "Choice of actions" },
                { value: "category", label: "Category" }
              ],
              value: st.targetKind || "category",
              onSelect: val => {
                st.targetKind = val;
                if (val === "actionName" && !st.actionName && siblingActions[0]) st.actionName = siblingActions[0];
                if (val === "actionNames" && (!st.actionNames || !st.actionNames.length) && siblingActions.length) {
                  st.actionNames = siblingActions.slice(0, 2);
                }
                item._edited = true;
                _renderStatblockCreator();
              }
            });
            sBox.append(tkPills);

            if (st.targetKind === "actionName") {
              if (siblingActions.length) {
                const actPills = _sbCreatorPillGroup({
                  id: `${idPrefix}MaStepActPick_${idx}_${mIdx}_${sIdx}`,
                  label: "Action",
                  options: siblingActions.map(n => ({ value: n, label: n })),
                  value: st.actionName || "",
                  onSelect: val => { st.actionName = val; item._edited = true; _renderStatblockCreator(); }
                });
                sBox.append(actPills);
              }
              const actIn = _sbCreatorMakeInput("text", st.actionName || "", {
                id: `${idPrefix}MaStepAct_${idx}_${mIdx}_${sIdx}`, placeholder: "Exact action name", maxlength: "80"
              });
              actIn.addEventListener("input", () => { st.actionName = actIn.value; item._edited = true; });
              _sbCreatorLabeledField(sBox, siblingActions.length ? "Custom / exact action name" : "Action name", actIn, "is-wide");
            } else if (st.targetKind === "actionNames") {
              if (siblingActions.length) {
                const actMulti = _sbCreatorPillGroup({
                  id: `${idPrefix}MaStepActsPick_${idx}_${mIdx}_${sIdx}`,
                  label: "Allowed actions (pick 2+)",
                  options: siblingActions.map(n => ({ value: n, label: n })),
                  multi: true,
                  selected: Array.isArray(st.actionNames) ? st.actionNames : [],
                  onToggle: (val, checked) => {
                    const cur = new Set(Array.isArray(st.actionNames) ? st.actionNames : []);
                    if (checked) cur.add(val);
                    else cur.delete(val);
                    st.actionNames = [...cur];
                    item._edited = true;
                    _renderStatblockCreator();
                  }
                });
                sBox.append(actMulti);
              }
              const actsIn = _sbCreatorMakeInput("text", (st.actionNames || []).join(", "), {
                id: `${idPrefix}MaStepActs_${idx}_${mIdx}_${sIdx}`, placeholder: "Comma-separated action names", maxlength: "160"
              });
              actsIn.addEventListener("input", () => {
                st.actionNames = actsIn.value.split(/[,;]/).map(s => s.trim()).filter(Boolean);
                item._edited = true;
              });
              _sbCreatorLabeledField(sBox, "Choice action names", actsIn, "is-wide");
            } else {
              const catPills = _sbCreatorPillGroup({
                id: `${idPrefix}MaStepCat_${idx}_${mIdx}_${sIdx}`,
                label: "Action category",
                options: SB_CREATOR_MULTIATTACK_CATEGORIES,
                value: st.category || "melee",
                onSelect: val => { st.category = val; item._edited = true; _renderStatblockCreator(); }
              });
              sBox.append(catPills);
            }

            const sGrid = appendText(sBox, "div", "");
            sGrid.className = "sbCreatorGrid";
            const sCntIn = _sbCreatorMakeInput("number", st.count || 1, {
              id: `${idPrefix}MaStepCnt_${idx}_${mIdx}_${sIdx}`, min: "1", max: "10"
            });
            sCntIn.addEventListener("input", () => {
              st.count = Math.max(1, Math.min(10, Math.round(Number(sCntIn.value) || 1)));
              item._edited = true;
            });
            _sbCreatorLabeledField(sGrid, "Count", sCntIn);

            const condPills = _sbCreatorPillGroup({
              id: `${idPrefix}MaStepCond_${idx}_${mIdx}_${sIdx}`,
              label: "Condition",
              options: SB_CREATOR_MULTIATTACK_CONDITIONALS,
              value: st.conditional || "",
              onSelect: val => { st.conditional = val; item._edited = true; _renderStatblockCreator(); }
            });
            sGrid.append(condPills);

            const optLbl = document.createElement("label");
            optLbl.className = "sbCreatorInlineCheck";
            const optChk = _sbCreatorMakeInput("checkbox", "", { id: `${idPrefix}MaStepOpt_${idx}_${mIdx}_${sIdx}` });
            optChk.checked = Boolean(st.optional);
            optChk.addEventListener("change", () => { st.optional = optChk.checked; item._edited = true; });
            optLbl.append(optChk, document.createTextNode("Optional step (e.g., if recharge is available)"));
            sBox.append(optLbl);
          });

          const addStepBtn = appendText(mCard, "button", "+ Add step");
          addStepBtn.type = "button";
          addStepBtn.id = `${idPrefix}MaAddStep_${idx}_${mIdx}`;
          addStepBtn.addEventListener("click", () => {
            mode.steps.push(_sbDefaultMultiattackStep(siblingActions[0] || ""));
            item._edited = true;
            _renderStatblockCreator();
          });
        });
      }
    }

    // Structured Attack Builder
    if (allowAttack && item.hasAttack && !item.isMultiattack) {
      const atkBox = appendText(row, "div", "");
      atkBox.className = "sbCreatorAttackBox";

      const atkGrid = appendText(atkBox, "div", "");
      atkGrid.className = "sbCreatorGrid";

      const kindSel = _sbCreatorMakeSelect(SB_CREATOR_ATTACK_KINDS, item.attack.kind || "meleeWeapon", {
        id: `${idPrefix}AtkKind_${idx}`
      });
      kindSel.addEventListener("change", () => { item.attack.kind = kindSel.value; item._edited = true; });
      _sbCreatorLabeledField(atkGrid, "Attack type", kindSel);

      const toHitIn = _sbCreatorMakeInput("number", item.attack.toHit ?? 4, {
        id: `${idPrefix}AtkHit_${idx}`, min: "-10", max: "30"
      });
      toHitIn.addEventListener("input", () => { item.attack.toHit = Math.round(Number(toHitIn.value) || 0); item._edited = true; });
      _sbCreatorLabeledField(atkGrid, "To-hit bonus", toHitIn);

      const reachIn = _sbCreatorMakeInput("text", item.attack.reach || "", {
        id: `${idPrefix}AtkReach_${idx}`, placeholder: "e.g., 5 ft., 10 ft.", maxlength: "30"
      });
      reachIn.addEventListener("input", () => { item.attack.reach = reachIn.value; item._edited = true; });
      _sbCreatorLabeledField(atkGrid, "Reach", reachIn);

      const rangeIn = _sbCreatorMakeInput("text", item.attack.range || "", {
        id: `${idPrefix}AtkRange_${idx}`, placeholder: "e.g., 80/320 ft.", maxlength: "30"
      });
      rangeIn.addEventListener("input", () => { item.attack.range = rangeIn.value; item._edited = true; });
      _sbCreatorLabeledField(atkGrid, "Range", rangeIn);

      const targetIn = _sbCreatorMakeInput("text", item.attack.target || "one target", {
        id: `${idPrefix}AtkTarget_${idx}`, placeholder: "one target", maxlength: "50"
      });
      targetIn.addEventListener("input", () => { item.attack.target = targetIn.value; item._edited = true; });
      _sbCreatorLabeledField(atkGrid, "Target", targetIn);

      // Optional Save DC + Ability
      const saveWrap = appendText(atkBox, "div", "");
      saveWrap.className = "sbCreatorGrid";
      const saveDcIn = _sbCreatorMakeInput("number", item.save?.dc || item.saveDC || "", {
        id: `${idPrefix}SaveDC_${idx}`, min: "1", max: "35", placeholder: "Optional"
      });
      saveDcIn.addEventListener("input", () => {
        item.saveDC = saveDcIn.value.trim();
        if (!item.save) item.save = { ability: "", dc: "", saveEffect: "half" };
        item.save.dc = item.saveDC;
        item._edited = true;
      });
      _sbCreatorLabeledField(saveWrap, "Optional Save DC", saveDcIn);

      const saveAbOpts = [{ value: "", label: "None" }, ...SB_CREATOR_ABILITIES.map(a => ({ value: a.key, label: a.key }))];
      const saveAbSel = _sbCreatorMakeSelect(saveAbOpts, item.save?.ability || item.saveAbility || "", { id: `${idPrefix}SaveAb_${idx}` });
      saveAbSel.addEventListener("change", () => {
        item.saveAbility = saveAbSel.value;
        if (!item.save) item.save = { ability: "", dc: "", saveEffect: "half" };
        item.save.ability = item.saveAbility;
        item._edited = true;
      });
      _sbCreatorLabeledField(saveWrap, "Save ability", saveAbSel);

      // Multi-hit Damage Rolls
      const hitsHead = appendText(atkBox, "div", "");
      hitsHead.className = "sbCreatorCardHead";
      appendText(hitsHead, "span", "Damage rolls").className = "sbCreatorLabel";
      const addHitBtn = appendText(hitsHead, "button", "+ Add damage roll");
      addHitBtn.type = "button";
      addHitBtn.id = `${idPrefix}AddHit_${idx}`;
      addHitBtn.addEventListener("click", () => {
        item.attack.hits.push({ average: 7, formula: "2d6", damageType: "energy" });
        item._edited = true;
        _renderStatblockCreator();
      });

      const hitsWrap = appendText(atkBox, "div", "");
      hitsWrap.className = "sbCreatorHitsList";
      (item.attack.hits || []).forEach((h, hIdx) => {
        const hRow = appendText(hitsWrap, "div", "");
        hRow.className = "sbCreatorHitRow";

        const formIn = _sbCreatorMakeInput("text", h.formula || "", {
          id: `${idPrefix}HitForm_${idx}_${hIdx}`,
          placeholder: "e.g., 2d6 + 4",
          "aria-label": `Damage roll ${hIdx + 1} dice`
        });
        const avgIn = _sbCreatorMakeInput("number", h.average ?? 0, {
          id: `${idPrefix}HitAvg_${idx}_${hIdx}`,
          min: "0", max: "999",
          "aria-label": `Damage roll ${hIdx + 1} average`
        });
        formIn.addEventListener("input", () => {
          h.formula = formIn.value;
          const autoAvg = sbCreatorComputeDiceAverage(h.formula);
          if (autoAvg > 0) {
            h.average = autoAvg;
            avgIn.value = String(autoAvg);
          }
          item._edited = true;
        });
        avgIn.addEventListener("input", () => {
          h.average = Math.max(0, Math.round(Number(avgIn.value) || 0));
          item._edited = true;
        });

        const dmgOpts = SB_CREATOR_DAMAGE_TYPES.map(dt => ({ value: dt, label: dt.charAt(0).toUpperCase() + dt.slice(1) }));
        if (h.damageType && !SB_CREATOR_DAMAGE_TYPES.includes(h.damageType)) {
          dmgOpts.push({ value: h.damageType, label: h.damageType });
        }
        const dmgSel = _sbCreatorMakeSelect(dmgOpts, h.damageType || "energy", {
          id: `${idPrefix}HitType_${idx}_${hIdx}`,
          "aria-label": `Damage roll ${hIdx + 1} type`
        });
        dmgSel.addEventListener("change", () => { h.damageType = dmgSel.value; item._edited = true; });

        const rmHit = appendText(hRow, "button", "");
        rmHit.append(createDialogCloseIcon());
        rmHit.type = "button";
        rmHit.className = "sbCreatorRemoveBtn sbCreatorMiniRemove";
        rmHit.disabled = item.attack.hits.length <= 1;
        rmHit.setAttribute("aria-label", `Remove damage roll ${hIdx + 1}`);
        rmHit.addEventListener("click", () => {
          if (item.attack.hits.length > 1) {
            item.attack.hits.splice(hIdx, 1);
            item._edited = true;
            _renderStatblockCreator();
          }
        });

        hRow.prepend(formIn, avgIn, dmgSel);
      });

      // Alternate Attack Modes (attack.modes[] — e.g., Two-Handed, Half-HP Swarm, Alternate Fire)
      if (!Array.isArray(item.attack.modes)) item.attack.modes = [];
      const modesHead = appendText(atkBox, "div", "");
      modesHead.className = "sbCreatorMechSubHead";
      appendText(modesHead, "span", `Alternate Attack Modes (${item.attack.modes.length})`).className = "sbCreatorLabel";
      const addAtkModeBtn = appendText(modesHead, "button", "+ Add attack mode");
      addAtkModeBtn.type = "button";
      addAtkModeBtn.id = `${idPrefix}AddAtkMode_${idx}`;
      addAtkModeBtn.addEventListener("click", () => {
        item.attack.modes.push({
          id: `mode_${item.attack.modes.length + 1}`,
          label: item.attack.modes.length === 0 ? "Two-Handed" : `Mode ${item.attack.modes.length + 1}`,
          kind: "",
          toHit: "",
          reach: "",
          range: "",
          formula: item.attack.hits?.[0]?.formula || "1d10 + 3",
          damageType: item.attack.hits?.[0]?.damageType || "kinetic",
          condition: "",
          note: "",
          _raw: null
        });
        item._edited = true;
        _renderStatblockCreator();
      });

      item.attack.modes.forEach((m, mIdx) => {
        const mRow = appendText(atkBox, "div", "");
        mRow.className = "sbCreatorMaStepRow";
        const mTop = appendText(mRow, "div", "");
        mTop.className = "sbCreatorMechRowHead";
        appendText(mTop, "strong", `Attack Mode #${mIdx + 1}`);
        const rmMode = appendText(mTop, "button", "Remove");
        rmMode.type = "button";
        rmMode.className = "sbCreatorRemoveBtn";
        rmMode.id = `${idPrefix}RmAtkMode_${idx}_${mIdx}`;
        rmMode.addEventListener("click", () => {
          item.attack.modes.splice(mIdx, 1);
          item._edited = true;
          _renderStatblockCreator();
        });

        const mGrid = appendText(mRow, "div", "");
        mGrid.className = "sbCreatorGrid";
        const mLbl = _sbCreatorMakeInput("text", m.label || "", {
          id: `${idPrefix}AtkModeLbl_${idx}_${mIdx}`, placeholder: "e.g., Two-Handed, Half HP", maxlength: "60"
        });
        mLbl.addEventListener("input", () => { m.label = mLbl.value; m.id = sbCreatorSlug(m.label) || `mode_${mIdx + 1}`; item._edited = true; });
        _sbCreatorLabeledField(mGrid, "Mode label", mLbl);

        const mForm = _sbCreatorMakeInput("text", m.formula || "", {
          id: `${idPrefix}AtkModeForm_${idx}_${mIdx}`, placeholder: "e.g., 1d10 + 3", maxlength: "24"
        });
        mForm.addEventListener("input", () => { m.formula = mForm.value; item._edited = true; });
        _sbCreatorLabeledField(mGrid, "Damage formula", mForm);

        const mDt = _sbCreatorMakeInput("text", m.damageType || "", {
          id: `${idPrefix}AtkModeDt_${idx}_${mIdx}`, placeholder: "e.g., kinetic", maxlength: "24"
        });
        mDt.addEventListener("input", () => { m.damageType = mDt.value; item._edited = true; });
        _sbCreatorLabeledField(mGrid, "Damage type", mDt);

        const mCond = _sbCreatorMakeInput("text", m.condition || "", {
          id: `${idPrefix}AtkModeCond_${idx}_${mIdx}`, placeholder: "e.g., two-handed, half HP or fewer", maxlength: "80"
        });
        mCond.addEventListener("input", () => { m.condition = mCond.value; item._edited = true; });
        _sbCreatorLabeledField(mGrid, "Condition (optional)", mCond);
      });

      const genRow = appendText(atkBox, "div", "");
      genRow.className = "sbCreatorAttackGenRow";
      const genBtn = appendText(genRow, "button", "Auto-fill attack description");
      genBtn.type = "button";
      genBtn.id = `${idPrefix}GenText_${idx}`;
      genBtn.addEventListener("click", () => {
        item.text = sbCreatorComposeAttackText(item);
        item._edited = true;
        const ta = getElementById(`${idPrefix}Text_${idx}`);
        if (ta) ta.value = item.text;
      });
    }

    const descTa = document.createElement("textarea");
    descTa.id = `${idPrefix}Text_${idx}`;
    descTa.rows = 2;
    descTa.className = "sbCreatorTextarea";
    descTa.placeholder = item.isMultiattack
      ? "e.g., The creature makes two weapon attacks."
      : "Describe the attack, save DC, or effect...";
    descTa.setAttribute("aria-label", `${title} ${idx + 1} description`);
    descTa.value = item.text || "";
    descTa.addEventListener("input", () => { item.text = descTa.value; item._edited = true; });
    row.append(descTa);

    _renderSbStructuredMechanicsSection(row, item, { idPrefix, idx, isZoneEntry: true });
  });
}

function _renderSbTabActions(body, d) {
  const pb = sbCreatorEffectivePb(d);
  const bestMod = Math.max(sbCreatorAbilityMod(d.scores.Strength), sbCreatorAbilityMod(d.scores.Dexterity));
  const defaultHit = pb + bestMod;

  // 1. Actions (Multiattack + Attacks + Recharge / Special Actions)
  _renderSbActionEditorCard(body, {
    title: "Actions",
    list: d.actions,
    idPrefix: "sbCrAct",
    allowMultiattack: true,
    allowAttack: true,
    emptyHint: "No actions yet. Add Multiattack, weapon or special attacks, or Recharge abilities.",
    addButtons: [
      {
        id: "sbCrAddMultiattackBtn",
        label: "+ Multiattack",
        insertTop: true,
        onAdd: () => {
          d.actions.unshift({
            name: "Multiattack",
            isMultiattack: true,
            multiattackMode: "flat",
            attackCount: 2,
            multiattackModes: [],
            text: `${d.name.trim() || "The creature"} makes two weapon attacks.`,
            cadence: "unlimited",
            uses: 1,
            rechargeMin: 5,
            reactionKind: "",
            hasAttack: false,
            attack: { kind: "meleeWeapon", toHit: defaultHit, reach: "5 ft.", range: "", target: "one target", hits: [{ average: 7, formula: "1d8 + 3", damageType: "energy" }] },
            saveDC: "",
            saveAbility: "",
            _raw: null,
            _edited: true
          });
        }
      },
      {
        id: "sbCrAddActionBtn",
        label: "+ Add action",
        onAdd: () => {
          d.actions.push({
            name: "",
            isMultiattack: false,
            text: "",
            cadence: "unlimited",
            uses: 1,
            rechargeMin: 5,
            reactionKind: "",
            hasAttack: true,
            attack: { kind: "meleeWeapon", toHit: defaultHit, reach: "5 ft.", range: "", target: "one target", hits: [{ average: 7, formula: "1d8 + 3", damageType: "energy" }] },
            saveDC: "",
            saveAbility: "",
            _raw: null,
            _edited: true
          });
        }
      }
    ]
  });

  // 2. Bonus Actions
  _renderSbActionEditorCard(body, {
    title: "Bonus Actions",
    list: d.bonusActions,
    idPrefix: "sbCrBonus",
    allowMultiattack: false,
    allowAttack: true,
    emptyHint: "No bonus actions yet.",
    addButtons: [
      {
        id: "sbCrAddBonusBtn",
        label: "+ Add bonus action",
        onAdd: () => {
          d.bonusActions.push({
            name: "",
            isMultiattack: false,
            text: "",
            cadence: "unlimited",
            uses: 1,
            rechargeMin: 5,
            reactionKind: "",
            hasAttack: false,
            attack: { kind: "meleeWeapon", toHit: defaultHit, reach: "5 ft.", range: "", target: "one target", hits: [{ average: 5, formula: "1d6 + 2", damageType: "energy" }] },
            saveDC: "",
            saveAbility: "",
            _raw: null,
            _edited: true
          });
        }
      }
    ]
  });

  // 3. Reactions (reactionKind: "standard" | "special")
  _renderSbActionEditorCard(body, {
    title: "Reactions",
    list: d.reactions,
    idPrefix: "sbCrReact",
    allowMultiattack: false,
    allowAttack: false,
    allowReactionKind: true,
    emptyHint: "No reactions yet. Reactions automatically enforce reaction-blocking conditions.",
    addButtons: [
      {
        id: "sbCrAddReactionBtn",
        label: "+ Add reaction",
        onAdd: () => {
          d.reactions.push({
            name: "",
            isMultiattack: false,
            text: "",
            cadence: "unlimited",
            uses: 1,
            rechargeMin: 5,
            reactionKind: "standard",
            hasAttack: false,
            attack: null,
            saveDC: "",
            saveAbility: "",
            durationSpec: _sbDefaultDurationSpec(),
            turnTriggers: [],
            effects: [],
            _showMechanics: false,
            _newEffectType: "acBonus",
            _raw: null,
            _edited: true
          });
        }
      }
    ]
  });

  // 4. Shared Resource Pools (top-level sb.effects[] resourcePools linked via sharedResource: true)
  if (!Array.isArray(d.sharedPools)) d.sharedPools = [];
  const spCard = appendText(body, "div", "");
  spCard.className = "sbCreatorCard";
  spCard.id = "sbCrSharedPoolsCard";
  const spHead = appendText(spCard, "div", "");
  spHead.className = "sbCreatorCardHead";
  appendText(spHead, "h3", `Shared Resource Pools (${d.sharedPools.length})`);
  const addSpBtn = appendText(spHead, "button", "+ Add shared pool");
  addSpBtn.type = "button";
  addSpBtn.id = "sbCrAddSharedPoolBtn";
  addSpBtn.addEventListener("click", () => {
    const baseSlug = sbCreatorSlug(d.name || "statblock");
    const num = d.sharedPools.length + 1;
    d.sharedPools.push({
      id: `sb_${baseSlug}_shared_${num}`,
      name: num === 1 ? "Channel the Force" : `Shared Pool ${num}`,
      max: "2",
      recharge: "long",
      rechargeNote: "",
      _raw: null,
      _edited: true
    });
    _renderStatblockCreator();
    getElementById(`sbCrSharedPoolName_${d.sharedPools.length - 1}`)?.focus();
  });

  if (!d.sharedPools.length) {
    appendText(spCard, "p", "No shared pools yet. Add a shared pool (e.g., Channel the Force 2/Day) and link it from multiple actions, bonus actions, or reactions.").className = "muted sbCreatorEmptyHint";
  } else {
    const spList = appendText(spCard, "div", "");
    spList.className = "sbCreatorTraitList";
    d.sharedPools.forEach((sp, spIdx) => {
      const spRow = appendText(spList, "div", "");
      spRow.className = "sbCreatorTraitItem sbCreatorSharedPoolRow";

      const spTop = appendText(spRow, "div", "");
      spTop.className = "sbCreatorMechRowHead";
      appendText(spTop, "strong", sp.name || `Shared Pool #${spIdx + 1}`);
      const rmSp = appendText(spTop, "button", "Remove");
      rmSp.type = "button";
      rmSp.className = "sbCreatorRemoveBtn";
      rmSp.id = `sbCrSharedPoolRm_${spIdx}`;
      rmSp.addEventListener("click", () => {
        d.sharedPools.splice(spIdx, 1);
        _renderStatblockCreator();
      });

      const spGrid = appendText(spRow, "div", "");
      spGrid.className = "sbCreatorGrid";
      const spNameIn = _sbCreatorMakeInput("text", sp.name || "", {
        id: `sbCrSharedPoolName_${spIdx}`, placeholder: "e.g., Channel the Force", maxlength: "80"
      });
      spNameIn.addEventListener("input", () => { sp.name = spNameIn.value; sp._edited = true; });
      _sbCreatorLabeledField(spGrid, "Pool name", spNameIn);

      const spMaxIn = _sbCreatorMakeInput("text", sp.max || "2", {
        id: `sbCrSharedPoolMax_${spIdx}`, placeholder: "2", maxlength: "24"
      });
      spMaxIn.addEventListener("input", () => { sp.max = spMaxIn.value; sp._edited = true; });
      _sbCreatorLabeledField(spGrid, "Max uses", spMaxIn);

      const rechPills = _sbCreatorPillGroup({
        id: `sbCrSharedPoolRech_${spIdx}`,
        label: "Recharge",
        options: SB_CREATOR_RESOURCE_RECHARGES,
        value: sp.recharge || "long",
        onSelect: val => { sp.recharge = val; sp._edited = true; _renderStatblockCreator(); }
      });
      spRow.append(rechPills);
    });
  }
}

function _renderSbTabLegendaryLair(body, d) {
  // 1. Legendary Actions Card
  const legCard = appendText(body, "div", "");
  legCard.className = "sbCreatorCard";
  const legHead = appendText(legCard, "div", "");
  legHead.className = "sbCreatorCardHead";
  appendText(legHead, "h3", "Legendary Actions");
  const legEnLbl = document.createElement("label");
  legEnLbl.className = "sbCreatorInlineCheck";
  const legEnChk = _sbCreatorMakeInput("checkbox", "", { id: "sbCrLegEnabled" });
  legEnChk.checked = Boolean(d.legendary.enabled);
  legEnChk.addEventListener("change", () => {
    d.legendary.enabled = legEnChk.checked;
    d.legendary._edited = true;
    _renderStatblockCreator();
  });
  legEnLbl.append(legEnChk, document.createTextNode("Enable Legendary Actions"));
  legHead.append(legEnLbl);

  if (!d.legendary.enabled) {
    appendText(legCard, "p", "Enable Legendary Actions to configure a per-round Legendary Action pool and 1–3 action options.").className = "muted sbCreatorEmptyHint";
  } else {
    const legTop = appendText(legCard, "div", "");
    legTop.className = "sbCreatorGrid";
    const cntIn = _sbCreatorMakeInput("number", d.legendary.count || 3, { id: "sbCrLegCount", min: "1", max: "10" });
    cntIn.addEventListener("input", () => {
      d.legendary.count = Math.max(1, Math.min(10, Math.round(Number(cntIn.value) || 3)));
      d.legendary._edited = true;
    });
    _sbCreatorLabeledField(legTop, "Actions per round (default 3)", cntIn);

    const addLegWrap = appendText(legTop, "div", "");
    addLegWrap.className = "sbCreatorField sbCreatorAlignEnd";
    const addLegBtn = appendText(addLegWrap, "button", "+ Add legendary action");
    addLegBtn.type = "button";
    addLegBtn.id = "sbCrAddLegBtn";
    addLegBtn.className = "restPrimary";
    addLegBtn.addEventListener("click", () => {
      d.legendary.actions.push({
        name: "", cost: 1, reactionKind: "legendary", cadence: "unlimited", uses: 1, rechargeMin: 5,
        durationSpec: _sbDefaultDurationSpec(), turnTriggers: [], effects: [],
        text: "", _showMechanics: false, _newEffectType: "conditionRule", _raw: null, _edited: true
      });
      d.legendary._edited = true;
      _renderStatblockCreator();
      getElementById("sbCrLegName_" + (d.legendary.actions.length - 1))?.focus();
    });

    const introTa = document.createElement("textarea");
    introTa.id = "sbCrLegIntro";
    introTa.rows = 2;
    introTa.className = "sbCreatorTextarea";
    introTa.placeholder = "Optional intro text (leave blank for standard SW5e Legendary Actions intro)...";
    introTa.value = d.legendary.intro || "";
    introTa.addEventListener("input", () => { d.legendary.intro = introTa.value; d.legendary._edited = true; });
    _sbCreatorLabeledField(legCard, "Legendary Actions intro", introTa, "is-wide");

    const legList = appendText(legCard, "div", "");
    legList.className = "sbCreatorTraitList";
    d.legendary.actions.forEach((la, idx) => {
      const row = appendText(legList, "div", "");
      row.className = "sbCreatorTraitItem";
      const topRow = appendText(row, "div", "");
      topRow.className = "sbCreatorTraitTop";

      const nameIn = _sbCreatorMakeInput("text", la.name, {
        id: "sbCrLegName_" + idx,
        placeholder: "Legendary action name (e.g., Move, Strike)",
        maxlength: "100",
        "aria-label": `Legendary action ${idx + 1} name`
      });
      nameIn.addEventListener("input", () => { la.name = nameIn.value; la._edited = true; d.legendary._edited = true; });
      topRow.append(nameIn);

      const costSel = _sbCreatorMakeSelect([
        { value: "1", label: "Cost 1" },
        { value: "2", label: "Cost 2" },
        { value: "3", label: "Cost 3" }
      ], String(la.cost || 1), { id: "sbCrLegCost_" + idx, "aria-label": `Legendary action ${idx + 1} cost` });
      costSel.className = "sbCreatorCompactSelect";
      costSel.addEventListener("change", () => {
        la.cost = Math.max(1, Math.min(3, parseInt(costSel.value, 10) || 1));
        la._edited = true;
        d.legendary._edited = true;
      });
      topRow.append(costSel);

      const ctrlBtns = appendText(topRow, "div", "");
      ctrlBtns.className = "sbCreatorTraitBtns";
      const upBtn = appendText(ctrlBtns, "button", "Up");
      upBtn.type = "button";
      upBtn.id = "sbCrLegUp_" + idx;
      upBtn.disabled = idx === 0;
      upBtn.setAttribute("aria-label", `Move legendary action ${idx + 1} up`);
      upBtn.addEventListener("click", () => {
        if (idx > 0) {
          _sbSwapArray(d.legendary.actions, idx - 1, idx);
          d.legendary._edited = true;
          const nextIdx = idx - 1;
          const nextId = nextIdx > 0 ? "sbCrLegUp_" + nextIdx : "sbCrLegDown_0";
          _renderStatblockCreator({ focusOverride: { kind: "id", id: nextId, fallbackId: "sbCrLegName_" + nextIdx } });
        }
      });
      const downBtn = appendText(ctrlBtns, "button", "Down");
      downBtn.type = "button";
      downBtn.id = "sbCrLegDown_" + idx;
      downBtn.disabled = idx === d.legendary.actions.length - 1;
      downBtn.setAttribute("aria-label", `Move legendary action ${idx + 1} down`);
      downBtn.addEventListener("click", () => {
        if (idx < d.legendary.actions.length - 1) {
          _sbSwapArray(d.legendary.actions, idx, idx + 1);
          d.legendary._edited = true;
          const nextIdx = idx + 1;
          const nextId = nextIdx < d.legendary.actions.length - 1 ? "sbCrLegDown_" + nextIdx : "sbCrLegUp_" + nextIdx;
          _renderStatblockCreator({ focusOverride: { kind: "id", id: nextId, fallbackId: "sbCrLegName_" + nextIdx } });
        }
      });
      const rmBtn = appendText(ctrlBtns, "button", "Remove");
      rmBtn.type = "button";
      rmBtn.id = "sbCrLegRm_" + idx;
      rmBtn.className = "sbCreatorRemoveBtn";
      rmBtn.setAttribute("aria-label", `Remove legendary action ${idx + 1}`);
      rmBtn.addEventListener("click", () => {
        d.legendary.actions.splice(idx, 1);
        d.legendary._edited = true;
        const nextId = d.legendary.actions.length
          ? "sbCrLegName_" + Math.min(idx, d.legendary.actions.length - 1)
          : "sbCrAddLegBtn";
        _renderStatblockCreator({ focusOverride: { kind: "id", id: nextId, fallbackId: "sbCrAddLegBtn" } });
      });

      const ta = document.createElement("textarea");
      ta.id = "sbCrLegText_" + idx;
      ta.rows = 2;
      ta.className = "sbCreatorTextarea";
      ta.placeholder = "Describe the legendary action effect...";
      ta.setAttribute("aria-label", `Legendary action ${idx + 1} description`);
      ta.value = la.text || "";
      ta.addEventListener("input", () => { la.text = ta.value; la._edited = true; d.legendary._edited = true; });
      row.append(ta);

      const legMeta = appendText(row, "div", "");
      legMeta.className = "sbCreatorTraitMeta";
      const legCad = _sbCreatorMakeSelect(SB_CREATOR_TRAIT_CADENCES, la.cadence || "unlimited", {
        id: "sbCrLegCadence_" + idx, "aria-label": `Legendary action ${idx + 1} cadence`
      });
      legCad.addEventListener("change", () => {
        la.cadence = legCad.value;
        la._edited = true;
        d.legendary._edited = true;
        _renderStatblockCreator();
      });
      _sbCreatorLabeledField(legMeta, "Usage cadence", legCad);
      if (la.cadence === "perDay" || la.cadence === "oncePerShortRest" || la.cadence === "oncePerLongRest") {
        const usesIn = _sbCreatorMakeInput("number", la.uses || 1, { id: "sbCrLegUses_" + idx, min: "1", max: "20" });
        usesIn.addEventListener("input", () => { la.uses = Math.max(1, Math.min(20, Math.round(Number(usesIn.value) || 1))); la._edited = true; d.legendary._edited = true; });
        _sbCreatorLabeledField(legMeta, "Uses", usesIn);
      } else if (la.cadence === "recharge") {
        const rechSel = _sbCreatorMakeSelect(
          [2, 3, 4, 5, 6].map(n => ({ value: String(n), label: n === 6 ? "Recharge 6" : `Recharge ${n}–6` })),
          String(la.rechargeMin || 5),
          { id: "sbCrLegRecharge_" + idx }
        );
        rechSel.addEventListener("change", () => { la.rechargeMin = Math.max(2, Math.min(6, parseInt(rechSel.value, 10) || 5)); la._edited = true; d.legendary._edited = true; });
        _sbCreatorLabeledField(legMeta, "Recharge roll", rechSel);
      }

      _renderSbStructuredMechanicsSection(row, la, {
        idPrefix: "sbCrLeg",
        idx,
        isZoneEntry: true,
        onMutate: () => { d.legendary._edited = true; }
      });
    });
  }

  // 2. Lair Actions & Regional Effects Card
  const lairCard = appendText(body, "div", "");
  lairCard.className = "sbCreatorCard";
  const lairHead = appendText(lairCard, "div", "");
  lairHead.className = "sbCreatorCardHead";
  appendText(lairHead, "h3", "Lair Actions & Regional Effects");
  const lairEnLbl = document.createElement("label");
  lairEnLbl.className = "sbCreatorInlineCheck";
  const lairEnChk = _sbCreatorMakeInput("checkbox", "", { id: "sbCrLairEnabled" });
  lairEnChk.checked = Boolean(d.lair.enabled);
  lairEnChk.addEventListener("change", () => {
    d.lair.enabled = lairEnChk.checked;
    d.lair._edited = true;
    _renderStatblockCreator();
  });
  lairEnLbl.append(lairEnChk, document.createTextNode("Enable Lair Actions"));
  lairHead.append(lairEnLbl);

  if (!d.lair.enabled) {
    appendText(lairCard, "p", "Enable Lair Actions to add initiative-count lair effects and regional effects.").className = "muted sbCreatorEmptyHint";
  } else {
    const lairTop = appendText(lairCard, "div", "");
    lairTop.className = "sbCreatorGrid";
    const initIn = _sbCreatorMakeInput("number", d.lair.initiativeCount || 20, { id: "sbCrLairInit", min: "1", max: "30" });
    initIn.addEventListener("input", () => {
      d.lair.initiativeCount = Math.max(1, Math.min(30, Math.round(Number(initIn.value) || 20)));
      d.lair._edited = true;
    });
    _sbCreatorLabeledField(lairTop, "Initiative count (default 20)", initIn);

    const crLairIn = _sbCreatorMakeInput("text", d.lair.crInLairNote || "", {
      id: "sbCrLairCrNote", placeholder: "e.g., CR increases by 1 while in its lair", maxlength: "160"
    });
    crLairIn.addEventListener("input", () => { d.lair.crInLairNote = crLairIn.value; d.lair._edited = true; });
    _sbCreatorLabeledField(lairTop, "CR in lair note (optional)", crLairIn);

    const lairActHead = appendText(lairCard, "div", "");
    lairActHead.className = "sbCreatorCardHead";
    appendText(lairActHead, "span", `Lair Actions (${d.lair.actions.length})`).className = "sbCreatorLabel";
    const addLairActBtn = appendText(lairActHead, "button", "+ Add lair action");
    addLairActBtn.type = "button";
    addLairActBtn.id = "sbCrAddLairActBtn";
    addLairActBtn.addEventListener("click", () => {
      d.lair.actions.push({
        name: "", reactionKind: "lair", cadence: "oncePerRound", uses: 1, rechargeMin: 5,
        durationSpec: _sbDefaultDurationSpec(), turnTriggers: [], effects: [],
        text: "", _showMechanics: false, _newEffectType: "conditionRule", _raw: null, _edited: true
      });
      d.lair._edited = true;
      _renderStatblockCreator();
      getElementById("sbCrLairActText_" + (d.lair.actions.length - 1))?.focus();
    });

    const lairList = appendText(lairCard, "div", "");
    lairList.className = "sbCreatorTraitList";
    d.lair.actions.forEach((la, idx) => {
      const row = appendText(lairList, "div", "");
      row.className = "sbCreatorTraitItem";
      const topRow = appendText(row, "div", "");
      topRow.className = "sbCreatorTraitTop";
      const nameIn = _sbCreatorMakeInput("text", la.name || "", {
        id: "sbCrLairActName_" + idx, placeholder: "Optional lair action title", maxlength: "100",
        "aria-label": `Lair action ${idx + 1} title`
      });
      nameIn.addEventListener("input", () => { la.name = nameIn.value; la._edited = true; d.lair._edited = true; });
      topRow.append(nameIn);
      const rmBtn = appendText(topRow, "button", "Remove");
      rmBtn.type = "button";
      rmBtn.id = "sbCrLairActRm_" + idx;
      rmBtn.className = "sbCreatorRemoveBtn";
      rmBtn.setAttribute("aria-label", `Remove lair action ${idx + 1}`);
      rmBtn.addEventListener("click", () => {
        d.lair.actions.splice(idx, 1);
        d.lair._edited = true;
        const nextId = d.lair.actions.length
          ? "sbCrLairActName_" + Math.min(idx, d.lair.actions.length - 1)
          : "sbCrAddLairActBtn";
        _renderStatblockCreator({ focusOverride: { kind: "id", id: nextId, fallbackId: "sbCrAddLairActBtn" } });
      });
      const ta = document.createElement("textarea");
      ta.id = "sbCrLairActText_" + idx;
      ta.rows = 2;
      ta.className = "sbCreatorTextarea";
      ta.placeholder = "Describe the lair action effect...";
      ta.setAttribute("aria-label", `Lair action ${idx + 1} description`);
      ta.value = la.text || "";
      ta.addEventListener("input", () => { la.text = ta.value; la._edited = true; d.lair._edited = true; });
      row.append(ta);

      const lairMeta = appendText(row, "div", "");
      lairMeta.className = "sbCreatorTraitMeta";
      const lairCad = _sbCreatorMakeSelect(SB_CREATOR_TRAIT_CADENCES, la.cadence || "oncePerRound", {
        id: "sbCrLairCadence_" + idx, "aria-label": `Lair action ${idx + 1} cadence`
      });
      lairCad.addEventListener("change", () => {
        la.cadence = lairCad.value;
        la._edited = true;
        d.lair._edited = true;
        _renderStatblockCreator();
      });
      _sbCreatorLabeledField(lairMeta, "Usage cadence", lairCad);
      if (la.cadence === "perDay" || la.cadence === "oncePerShortRest" || la.cadence === "oncePerLongRest") {
        const usesIn = _sbCreatorMakeInput("number", la.uses || 1, { id: "sbCrLairUses_" + idx, min: "1", max: "20" });
        usesIn.addEventListener("input", () => { la.uses = Math.max(1, Math.min(20, Math.round(Number(usesIn.value) || 1))); la._edited = true; d.lair._edited = true; });
        _sbCreatorLabeledField(lairMeta, "Uses", usesIn);
      } else if (la.cadence === "recharge") {
        const rechSel = _sbCreatorMakeSelect(
          [2, 3, 4, 5, 6].map(n => ({ value: String(n), label: n === 6 ? "Recharge 6" : `Recharge ${n}–6` })),
          String(la.rechargeMin || 5),
          { id: "sbCrLairRecharge_" + idx }
        );
        rechSel.addEventListener("change", () => { la.rechargeMin = Math.max(2, Math.min(6, parseInt(rechSel.value, 10) || 5)); la._edited = true; d.lair._edited = true; });
        _sbCreatorLabeledField(lairMeta, "Recharge roll", rechSel);
      }

      _renderSbStructuredMechanicsSection(row, la, {
        idPrefix: "sbCrLair",
        idx,
        isZoneEntry: true,
        onMutate: () => { d.lair._edited = true; }
      });
    });

    const regHead = appendText(lairCard, "div", "");
    regHead.className = "sbCreatorCardHead";
    appendText(regHead, "span", `Regional Effects (${d.lair.regionalEffects.length})`).className = "sbCreatorLabel";
    const addRegBtn = appendText(regHead, "button", "+ Add regional effect");
    addRegBtn.type = "button";
    addRegBtn.id = "sbCrAddRegionalBtn";
    addRegBtn.addEventListener("click", () => {
      d.lair.regionalEffects.push("");
      d.lair._edited = true;
      _renderStatblockCreator();
      getElementById("sbCrRegional_" + (d.lair.regionalEffects.length - 1))?.focus();
    });

    const regList = appendText(lairCard, "div", "");
    regList.className = "sbCreatorTraitList";
    d.lair.regionalEffects.forEach((eff, idx) => {
      const row = appendText(regList, "div", "");
      row.className = "sbCreatorAddRow";
      const inp = _sbCreatorMakeInput("text", eff, {
        id: "sbCrRegional_" + idx,
        placeholder: "Describe a regional effect around the lair...",
        maxlength: "300",
        "aria-label": `Regional effect ${idx + 1}`
      });
      inp.addEventListener("input", () => { d.lair.regionalEffects[idx] = inp.value; d.lair._edited = true; });
      const rmBtn = appendText(row, "button", "Remove");
      rmBtn.type = "button";
      rmBtn.id = "sbCrRegionalRm_" + idx;
      rmBtn.className = "sbCreatorRemoveBtn";
      rmBtn.setAttribute("aria-label", `Remove regional effect ${idx + 1}`);
      rmBtn.addEventListener("click", () => {
        d.lair.regionalEffects.splice(idx, 1);
        d.lair._edited = true;
        const nextId = d.lair.regionalEffects.length
          ? "sbCrRegional_" + Math.min(idx, d.lair.regionalEffects.length - 1)
          : "sbCrAddRegionalBtn";
        _renderStatblockCreator({ focusOverride: { kind: "id", id: nextId, fallbackId: "sbCrAddRegionalBtn" } });
      });
      row.append(inp, rmBtn);
    });

    const fadeIn = _sbCreatorMakeInput("text", d.lair.fadeNote || "", {
      id: "sbCrLairFade",
      placeholder: "e.g., If the creature dies, these effects fade over 1d10 days.",
      maxlength: "200"
    });
    fadeIn.addEventListener("input", () => { d.lair.fadeNote = fadeIn.value; d.lair._edited = true; });
    _sbCreatorLabeledField(lairCard, "Regional effects fade note (optional)", fadeIn, "is-wide");
  }
}

function _sbAddPowerToBlock(blk, powerRecord) {
  if (!blk || !powerRecord || !powerRecord.name) return;
  const pName = powerRecord.name;
  const pLvl = Math.max(0, Math.min(9, Number(powerRecord.level) || 0));

  if (blk.innate) {
    const tierName = blk._innateTier || "At will";
    const meta = SB_CREATOR_INNATE_TIERS.find(t => t.tier === tierName) || { tier: tierName };
    let bucket = blk.powers.find(t => t.tier.toLowerCase() === tierName.toLowerCase());
    if (!bucket) {
      bucket = { tier: meta.tier, ...(meta.level !== undefined ? { level: meta.level } : {}), ...(meta.perDay ? { perDay: meta.perDay } : {}), list: [] };
      blk.powers.push(bucket);
      blk.powers = _sbSortCastingPowers(blk.powers, true);
    }
    if (!bucket.list.includes(pName)) bucket.list.push(pName);
  } else {
    const tierName = SB_CREATOR_POWER_TIERS[pLvl] || (sbCreatorOrdinal(pLvl) + " level");
    let bucket = blk.powers.find(t => Number(t.level) === pLvl || t.tier.toLowerCase() === tierName.toLowerCase());
    if (!bucket) {
      bucket = { tier: tierName, level: pLvl, list: [] };
      blk.powers.push(bucket);
      blk.powers.sort((a, b) => (Number(a.level) ?? 99) - (Number(b.level) ?? 99));
    }
    if (!bucket.list.includes(pName)) bucket.list.push(pName);
    if (pLvl > (Number(blk.maxPowerLevel) || 0)) blk.maxPowerLevel = pLvl;
  }
  blk._edited = true;
}

function _sbRemovePowerFromBlock(blk, pName) {
  if (!blk || !Array.isArray(blk.powers)) return;
  for (let i = blk.powers.length - 1; i >= 0; i--) {
    const t = blk.powers[i];
    const idx = t.list.indexOf(pName);
    if (idx >= 0) t.list.splice(idx, 1);
    if (!t.list.length) blk.powers.splice(i, 1);
  }
  blk._edited = true;
}

function _sbBlockHasPower(blk, pName) {
  return (blk.powers || []).some(t => (t.list || []).includes(pName));
}

function _renderSbTabCasting(body, d) {
  const pb = sbCreatorEffectivePb(d);

  const addCard = appendText(body, "div", "");
  addCard.className = "sbCreatorCard";
  const addHead = appendText(addCard, "div", "");
  addHead.className = "sbCreatorCardHead";
  appendText(addHead, "h3", `Force & Tech Casting Blocks (${d.casting.length})`);
  const addBtns = appendText(addHead, "div", "");
  addBtns.className = "sbCreatorHeadBtns";

  const addBlock = (kind, innate) => {
    const ability = kind === "tech" ? "Intelligence" : "Wisdom";
    const mod = sbCreatorAbilityMod(d.scores[ability]);
    d.casting.push({
      kind,
      innate,
      casterLevel: innate ? 0 : Math.max(1, Math.min(20, Math.round(sbCreatorCrMeta(d.cr).crNumeric) || 1)),
      ability,
      manualDC: false,
      saveDC: 8 + pb + mod,
      manualAttack: false,
      attackBonus: pb + mod,
      points: innate ? 0 : 12,
      maxPowerLevel: 0,
      note: "",
      powers: [],
      _pickerSearch: "",
      _pickerLevel: "all",
      _pickerAlignment: "all",
      _innateTier: "At will",
      _noteEdited: false,
      _raw: null,
      _edited: true
    });
    _renderStatblockCreator({ focusOverride: { kind: "id", id: "sbCrCastAb_" + (d.casting.length - 1) } });
  };

  for (const [id, label, kind, innate] of [
    ["sbCrAddForceCastBtn", "+ Forcecasting", "force", false],
    ["sbCrAddTechCastBtn", "+ Techcasting", "tech", false],
    ["sbCrAddInnateForceBtn", "+ Innate Force", "force", true],
    ["sbCrAddInnateTechBtn", "+ Innate Tech", "tech", true]
  ]) {
    const b = appendText(addBtns, "button", label);
    b.type = "button";
    b.id = id;
    b.addEventListener("click", () => addBlock(kind, innate));
  }

  if (!d.casting.length) {
    appendText(addCard, "p", "No casting blocks yet. Add a Forcecasting or Techcasting block to configure Save DC, Attack Bonus, Force/Tech Points, and canonical powers from the SW5e power catalog.").className = "muted sbCreatorEmptyHint";
    return;
  }

  d.casting.forEach((blk, bIdx) => {
    const card = appendText(body, "div", "");
    card.className = "sbCreatorCard sbCreatorCastingCard";
    const stats = sbCreatorComputeCastingStats(blk, d.scores, pb);

    const head = appendText(card, "div", "");
    head.className = "sbCreatorCardHead";
    const title = (blk.innate ? "Innate " : "") + (blk.kind === "tech" ? "Techcasting" : "Forcecasting");
    const powerCount = (blk.powers || []).reduce((acc, t) => acc + (Array.isArray(t.list) ? t.list.length : 0), 0);
    appendText(head, "h3", powerCount ? `${title} · ${powerCount} power${powerCount === 1 ? "" : "s"}` : title);
    const rmBtn = appendText(head, "button", "Remove block");
    rmBtn.type = "button";
    rmBtn.className = "sbCreatorRemoveBtn";
    rmBtn.id = "sbCrRmCast_" + bIdx;
    rmBtn.addEventListener("click", () => {
      d.casting.splice(bIdx, 1);
      const nextId = d.casting.length
        ? "sbCrRmCast_" + Math.min(bIdx, d.casting.length - 1)
        : "sbCrAddForceCastBtn";
      _renderStatblockCreator({ focusOverride: { kind: "id", id: nextId, fallbackId: "sbCrAddForceCastBtn" } });
    });

    const grid = appendText(card, "div", "");
    grid.className = "sbCreatorGrid sbCreatorCrGrid";

    const abSel = _sbCreatorMakeSelect(
      SB_CREATOR_ABILITIES.map(a => ({ value: a.key, label: a.key })),
      blk.ability || (blk.kind === "tech" ? "Intelligence" : "Wisdom"),
      { id: "sbCrCastAb_" + bIdx }
    );
    abSel.addEventListener("change", () => {
      blk.ability = abSel.value;
      blk._edited = true;
      _renderStatblockCreator();
    });
    _sbCreatorLabeledField(grid, "Casting ability", abSel);

    // Save DC (auto/manual)
    const dcWrap = document.createElement("div");
    dcWrap.className = "sbCreatorOverrideField";
    const dcIn = _sbCreatorMakeInput("number", stats.saveDC, { id: "sbCrCastDC_" + bIdx, min: "1", max: "40" });
    dcIn.disabled = !blk.manualDC;
    dcIn.addEventListener("input", () => { blk.saveDC = Math.round(Number(dcIn.value) || stats.autoDC); blk._edited = true; });
    const dcChkLbl = document.createElement("label");
    dcChkLbl.className = "sbCreatorInlineCheck";
    const dcChk = _sbCreatorMakeInput("checkbox", "", { id: "sbCrCastManualDC_" + bIdx });
    dcChk.checked = Boolean(blk.manualDC);
    dcChk.addEventListener("change", () => {
      blk.manualDC = dcChk.checked;
      if (!blk.manualDC) blk.saveDC = stats.autoDC;
      blk._edited = true;
      _renderStatblockCreator();
    });
    dcChkLbl.append(dcChk, document.createTextNode(`Manual DC (auto ${stats.autoDC})`));
    dcWrap.append(dcIn, dcChkLbl);
    _sbCreatorLabeledField(grid, "Power Save DC", dcWrap);

    // Attack Bonus (auto/manual)
    const atkWrap = document.createElement("div");
    atkWrap.className = "sbCreatorOverrideField";
    const atkIn = _sbCreatorMakeInput("number", stats.attackBonus, { id: "sbCrCastAtk_" + bIdx, min: "-10", max: "30" });
    atkIn.disabled = !blk.manualAttack;
    atkIn.addEventListener("input", () => { blk.attackBonus = Math.round(Number(atkIn.value) || stats.autoAttack); blk._edited = true; });
    const atkChkLbl = document.createElement("label");
    atkChkLbl.className = "sbCreatorInlineCheck";
    const atkChk = _sbCreatorMakeInput("checkbox", "", { id: "sbCrCastManualAtk_" + bIdx });
    atkChk.checked = Boolean(blk.manualAttack);
    atkChk.addEventListener("change", () => {
      blk.manualAttack = atkChk.checked;
      if (!blk.manualAttack) blk.attackBonus = stats.autoAttack;
      blk._edited = true;
      _renderStatblockCreator();
    });
    atkChkLbl.append(atkChk, document.createTextNode(`Manual Attack (auto ${sbCreatorSigned(stats.autoAttack)})`));
    atkWrap.append(atkIn, atkChkLbl);
    _sbCreatorLabeledField(grid, "Power Attack Bonus", atkWrap);

    if (!blk.innate) {
      const clIn = _sbCreatorMakeInput("number", blk.casterLevel || 1, { id: "sbCrCastLvl_" + bIdx, min: "1", max: "20" });
      clIn.addEventListener("input", () => { blk.casterLevel = Math.max(1, Math.min(20, Math.round(Number(clIn.value) || 1))); blk._edited = true; });
      _sbCreatorLabeledField(grid, "Caster level", clIn);

      const ptsIn = _sbCreatorMakeInput("number", blk.points || 0, { id: "sbCrCastPts_" + bIdx, min: "0", max: "500" });
      ptsIn.addEventListener("input", () => { blk.points = Math.max(0, Math.round(Number(ptsIn.value) || 0)); blk._edited = true; });
      _sbCreatorLabeledField(grid, blk.kind === "tech" ? "Tech Points" : "Force Points", ptsIn);

      const maxLvlSel = _sbCreatorMakeSelect(
        [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => ({ value: String(n), label: n === 0 ? "At-Will only" : `${sbCreatorOrdinal(n)} level` })),
        String(stats.maxPowerLevel),
        { id: "sbCrCastMaxLvl_" + bIdx }
      );
      maxLvlSel.addEventListener("change", () => { blk.maxPowerLevel = parseInt(maxLvlSel.value, 10) || 0; blk._edited = true; });
      _sbCreatorLabeledField(grid, "Max Power Level", maxLvlSel);
    }

    // Optional Casting Intro Note (auto-generated when left blank)
    const noteWrap = appendText(card, "div", "");
    noteWrap.className = "sbCreatorCastNoteRow";
    const noteHead = appendText(noteWrap, "div", "");
    noteHead.className = "sbCreatorCastNoteHead";
    appendText(noteHead, "label", "Casting intro note (optional — auto-updates from stats when blank)").setAttribute("for", "sbCrCastNote_" + bIdx);
    const resetNoteBtn = appendText(noteHead, "button", "Reset auto");
    resetNoteBtn.type = "button";
    resetNoteBtn.id = "sbCrCastNoteReset_" + bIdx;
    resetNoteBtn.className = "sbCreatorMiniBtn";
    resetNoteBtn.hidden = !blk._noteEdited && !String(blk.note || "").trim();
    const noteTa = document.createElement("textarea");
    noteTa.id = "sbCrCastNote_" + bIdx;
    noteTa.rows = 2;
    noteTa.className = "sbCreatorTextarea";
    noteTa.placeholder = sbCreatorFormatCastingNote(blk, d.name, d.scores, pb);
    noteTa.value = blk._noteEdited ? String(blk.note || "") : "";
    noteTa.addEventListener("input", () => {
      blk.note = noteTa.value;
      blk._noteEdited = Boolean(noteTa.value.trim());
      blk._edited = true;
      resetNoteBtn.hidden = !blk._noteEdited;
    });
    resetNoteBtn.addEventListener("click", () => {
      blk.note = "";
      blk._noteEdited = false;
      blk._edited = true;
      _renderStatblockCreator();
    });
    noteWrap.append(noteTa);

    // Selected Powers by Tier (UT-WIZ-5: compact level-grouped hairline list + shared createSearchablePicker modal)
    const selBox = appendText(card, "div", "");
    selBox.className = "sbCreatorSelectedPowers";
    if (!blk.powers.length) {
      appendText(selBox, "p", "No powers selected yet. Use the button below to add canonical powers.").className = "muted sbCreatorEmptyHint";
    } else {
      for (const tier of blk.powers) {
        const tGroup = appendText(selBox, "div", "");
        tGroup.className = "sbPowerTierGroup";
        appendText(tGroup, "div", tier.tier).className = "sbPowerTierHeading muted";
        const rowList = appendText(tGroup, "div", "");
        rowList.className = "sbPowerTierRows";
        for (const pName of tier.list) {
          const pRow = appendText(rowList, "div", "");
          pRow.className = "swAction sbCreatorPowerItem";
          const nameBtn = appendText(pRow, "button", "");
          nameBtn.type = "button";
          nameBtn.className = "rowTrigger sbCreatorPowerName";
          appendText(nameBtn, "span", pName).className = "rowTriggerTitle";
          const catalogPow = typeof SW5E_POWERS !== "undefined" ? SW5E_POWERS[pName] : null;
          if (catalogPow) {
            const metaParts = [];
            if (catalogPow.alignment) metaParts.push(catalogPow.alignment);
            if (catalogPow.castingPeriodText || catalogPow.castingPeriod) metaParts.push(catalogPow.castingPeriodText || catalogPow.castingPeriod);
            if (catalogPow.concentration) metaParts.push("Concentration");
            if (metaParts.length) appendText(nameBtn, "small", metaParts.join(" · ")).className = "muted";
          }
          nameBtn.addEventListener("click", () => {
            openRuleElement({ kind: "power", name: pName }, { trigger: nameBtn, readOnly: true });
          });
          const rmPBtn = appendText(pRow, "button", "");
          rmPBtn.append(createDialogCloseIcon());
          rmPBtn.type = "button";
          rmPBtn.className = "sbCreatorPowerRemove";
          rmPBtn.dataset.castBlock = String(bIdx);
          rmPBtn.dataset.powerName = pName;
          rmPBtn.setAttribute("aria-label", `Remove ${pName}`);
          rmPBtn.addEventListener("click", () => {
            _sbRemovePowerFromBlock(blk, pName);
            _renderStatblockCreator({ focusOverride: { kind: "castPowerRemove", block: String(bIdx), power: pName } });
          });
        }
      }
    }

    // Action row to open shared createSearchablePicker() modal
    const pickerLaunchRow = appendText(card, "div", "");
    pickerLaunchRow.className = "sbCreatorCastActions";
    if (blk.innate) {
      const tierSel = _sbCreatorMakeSelect(
        SB_CREATOR_INNATE_TIERS.map(t => ({ value: t.tier, label: "Add as " + t.tier })),
        blk._innateTier || "At will",
        { id: "sbCrCastInnateTier_" + bIdx, "aria-label": "Innate usage tier" }
      );
      tierSel.className = "sbCreatorCompactSelect";
      tierSel.addEventListener("change", () => { blk._innateTier = tierSel.value; });
      pickerLaunchRow.append(tierSel);
    }
    const openPickerBtn = appendText(pickerLaunchRow, "button", blk.kind === "tech" ? "+ Add Tech powers" : "+ Add Force powers");
    openPickerBtn.type = "button";
    openPickerBtn.id = "sbCrCastOpenPicker_" + bIdx;
    openPickerBtn.className = "sbCreatorPowerOpenBtn";
    openPickerBtn.dataset.castBlock = String(bIdx);
    openPickerBtn.addEventListener("click", () => {
      _openSbCastPowerPickerModal(blk, bIdx, openPickerBtn);
    });
  });
}

function _openSbCastPowerPickerModal(blk, bIdx, trigger) {
  const isTech = blk.kind === "tech";
  const allPowers = sbCreatorCanonicalPowers(blk.kind);
  const byName = new Map(allPowers.map(p => [p.name, p]));
  const title = isTech ? "Add Tech Powers" : "Add Force Powers";
  const modal = createModalFrame(title, trigger, { size: "reading", fallbackFocus: trigger });
  modal.dialog.id = "sbCreatorCastPowerModal";
  modal.cancel.hidden = true;
  modal.confirm.textContent = "Done";

  // Optional Force alignment filter & innate usage tier inside picker modal
  const filterRow = appendText(modal.body, "div", "");
  filterRow.className = "sbCreatorCastModalFilters";
  let alignVal = String(blk._pickerAlignment || "all");
  if (!isTech) {
    const alignSel = _sbCreatorMakeSelect(
      SB_CREATOR_FORCE_ALIGNMENTS,
      alignVal,
      { id: "sbCrCastModalAlignFilter", "aria-label": "Filter Force alignment" }
    );
    alignSel.addEventListener("change", () => {
      alignVal = alignSel.value;
      blk._pickerAlignment = alignVal;
      mountPicker();
    });
    filterRow.append(alignSel);
  }
  if (blk.innate) {
    const tierSel = _sbCreatorMakeSelect(
      SB_CREATOR_INNATE_TIERS.map(t => ({ value: t.tier, label: "Add as " + t.tier })),
      blk._innateTier || "At will",
      { id: "sbCrCastModalInnateTier", "aria-label": "Innate usage tier" }
    );
    tierSel.addEventListener("change", () => { blk._innateTier = tierSel.value; });
    filterRow.append(tierSel);
  }
  if (!filterRow.childElementCount) filterRow.hidden = true;

  const pickerHost = appendText(modal.body, "div", "");
  pickerHost.id = "sbCrCastPickerHost";

  const currentSelected = () => {
    const out = [];
    for (const t of (blk.powers || [])) {
      for (const n of (t.list || [])) {
        if (!out.includes(n)) out.push(n);
      }
    }
    return out;
  };

  const mountPicker = () => {
    pickerHost.replaceChildren();
    const filteredPowers = allPowers.filter(p => {
      if (!isTech && alignVal !== "all" && String(p.alignment || "") !== alignVal) return false;
      return true;
    });
    const opts = filteredPowers.map(p => p.name);
    const picker = createSearchablePicker({
      options: opts,
      selected: currentSelected(),
      multi: true,
      maxSelect: 999,
      placeholder: `Search canonical ${isTech ? "tech" : "force"} powers...`,
      searchId: "sbCrCastModalSearch",
      chipsId: "sbCrCastModalLevelChips",
      chipsAriaLabel: "Filter power level",
      previewId: "sbCrCastModalPreview",
      categoriesOrder: SB_CREATOR_POWER_TIERS,
      includeAllCategory: true,
      searchAcrossCategories: true,
      selectLabel: "Add",
      selectedLabel: "Added",
      getCategory: (name) => {
        const p = byName.get(name);
        return p ? (SB_CREATOR_POWER_TIERS[p.level] || "At-Will") : "At-Will";
      },
      getSummary: (name) => {
        const p = byName.get(name);
        if (!p) return "";
        const lvlLbl = p.level === 0 ? "At-Will" : sbCreatorOrdinal(p.level) + " level";
        const parts = [lvlLbl];
        if (p.alignment) parts.push(p.alignment);
        if (p.castingPeriodText || p.castingPeriod) parts.push(p.castingPeriodText || p.castingPeriod);
        if (p.concentration) parts.push("Concentration");
        return parts.join(" · ");
      },
      getSearchText: (name) => {
        const p = byName.get(name);
        if (!p) return name;
        return [p.name, p.alignment || "", ...(Array.isArray(p.roles) ? p.roles : [])].join(" ");
      },
      getPreview: (name) => {
        const p = byName.get(name);
        if (!p) return "";
        const bits = [];
        const lvlLbl = p.level === 0 ? "At-Will" : sbCreatorOrdinal(p.level) + " level";
        bits.push([lvlLbl, p.alignment || (isTech ? "Tech" : "Force"), p.castingPeriodText || p.castingPeriod || "", p.range || "", p.duration || ""].filter(Boolean).join(" · "));
        if (p.description) bits.push(String(p.description).slice(0, 260) + (String(p.description).length > 260 ? "…" : ""));
        return bits.join("\n");
      },
      onSelect: (_opt, nextSelected) => {
        const nextSet = new Set(nextSelected || []);
        const prevList = currentSelected();
        for (const n of prevList) {
          if (!nextSet.has(n)) _sbRemovePowerFromBlock(blk, n);
        }
        for (const n of nextSet) {
          if (!_sbBlockHasPower(blk, n)) {
            const p = byName.get(n);
            if (p) _sbAddPowerToBlock(blk, p);
          }
        }
      }
    });
    pickerHost.append(picker.element);
  };

  mountPicker();
  modal.dialog.addEventListener("close", () => {
    _renderStatblockCreator({ focusOverride: { kind: "castPowerAdd", block: String(bIdx), power: "" } });
  });
  modal.dialog.showModal();
  getElementById("sbCrCastModalSearch")?.focus({ preventScroll: true });
}

function _renderSbTabTraits(body, d) {
  // Structured Traits Card
  const traitsCard = appendText(body, "div", "");
  traitsCard.className = "sbCreatorCard";
  const traitsHead = appendText(traitsCard, "div", "");
  traitsHead.className = "sbCreatorCardHead";
  appendText(traitsHead, "h3", `Structured Traits (${d.traits.length})`);
  const traitsBtnGroup = appendText(traitsHead, "div", "");
  traitsBtnGroup.className = "sbCreatorHeadBtns";

  const addLrBtn = appendText(traitsBtnGroup, "button", "+ Legendary Resistance");
  addLrBtn.type = "button";
  addLrBtn.id = "sbCrAddLrPresetBtn";
  addLrBtn.addEventListener("click", () => {
    const existingIdx = _sbFindLegendaryResistanceIndex(d.traits);
    if (existingIdx >= 0) {
      showGmWorkspaceNotice("Legendary Resistance is already on this statblock.");
      const existingInput = getElementById("sbCrTraitName_" + existingIdx);
      if (existingInput) {
        try { existingInput.scrollIntoView({ block: "center" }); } catch {}
        existingInput.focus({ preventScroll: true });
      }
      return;
    }
    const lrGrant = _sbDefaultEffectDraft("actionGrant", { name: "Legendary Resistance" });
    lrGrant.zone = "special";
    lrGrant.name = "Legendary Resistance";
    lrGrant.summary = "Choose to succeed on a failed saving throw.";
    lrGrant.triggerEvent = "onFailedSave";
    lrGrant.reactionPhase = "preDamage";
    lrGrant.reactionModifierKind = "saveOverride";
    lrGrant.autoSucceedSave = true;
    const lrName = "Legendary Resistance (3/Day)";
    lrGrant.resourceId = _sbCanonicalTraitLimResourceId(lrName, d.traits.length);
    d.traits.push({
      name: lrName,
      text: `If ${d.name.trim() || "the creature"} fails a saving throw, it can choose to succeed instead.`,
      cadence: "perDay",
      uses: 3,
      rechargeMin: 5,
      reactionKind: "",
      durationSpec: _sbDefaultDurationSpec(),
      turnTriggers: [],
      effects: [lrGrant],
      _showMechanics: false,
      _newEffectType: "combatTrait",
      _raw: null,
      _edited: true
    });
    _renderStatblockCreator({ focusOverride: { kind: "id", id: "sbCrTraitName_" + (d.traits.length - 1) } });
  });

  const addTraitBtn = appendText(traitsBtnGroup, "button", "+ Add trait");
  addTraitBtn.type = "button";
  addTraitBtn.id = "sbCrAddTraitBtn";
  addTraitBtn.className = "restPrimary";
  addTraitBtn.addEventListener("click", () => {
    d.traits.push({
      name: "", text: "", cadence: "unlimited", uses: 1, rechargeMin: 5, reactionKind: "",
      durationSpec: _sbDefaultDurationSpec(), turnTriggers: [], effects: [],
      _showMechanics: false, _newEffectType: "zeroHpStopper", _raw: null, _edited: true
    });
    _renderStatblockCreator();
    const lastInput = getElementById("sbCrTraitName_" + (d.traits.length - 1));
    lastInput?.focus();
  });

  if (!d.traits.length) {
    appendText(traitsCard, "p", "No traits yet. Add passive traits or limited-use traits (such as per-day, rest-based, or recharge abilities).").className = "muted sbCreatorEmptyHint";
  } else {
    const listWrap = appendText(traitsCard, "div", "");
    listWrap.className = "sbCreatorTraitList";
    d.traits.forEach((tr, idx) => {
      const row = appendText(listWrap, "div", "");
      row.className = "sbCreatorTraitItem";

      const topRow = appendText(row, "div", "");
      topRow.className = "sbCreatorTraitTop";

      const nameIn = _sbCreatorMakeInput("text", tr.name, {
        id: "sbCrTraitName_" + idx,
        placeholder: "Trait name (e.g., Pack Tactics, Magic Resistance)",
        maxlength: "100",
        "aria-label": `Trait ${idx + 1} name`
      });
      nameIn.addEventListener("input", () => { tr.name = nameIn.value; tr._edited = true; });
      topRow.append(nameIn);

      const ctrlBtns = appendText(topRow, "div", "");
      ctrlBtns.className = "sbCreatorTraitBtns";
      const upBtn = appendText(ctrlBtns, "button", "Up");
      upBtn.type = "button";
      upBtn.id = "sbCrTraitUp_" + idx;
      upBtn.disabled = idx === 0;
      upBtn.setAttribute("aria-label", `Move trait ${idx + 1} up`);
      upBtn.addEventListener("click", () => {
        if (idx > 0) {
          _sbSwapArray(d.traits, idx - 1, idx);
          const nextIdx = idx - 1;
          const nextId = nextIdx > 0 ? "sbCrTraitUp_" + nextIdx : "sbCrTraitDown_0";
          _renderStatblockCreator({ focusOverride: { kind: "id", id: nextId, fallbackId: "sbCrTraitName_" + nextIdx } });
        }
      });

      const downBtn = appendText(ctrlBtns, "button", "Down");
      downBtn.type = "button";
      downBtn.id = "sbCrTraitDown_" + idx;
      downBtn.disabled = idx === d.traits.length - 1;
      downBtn.setAttribute("aria-label", `Move trait ${idx + 1} down`);
      downBtn.addEventListener("click", () => {
        if (idx < d.traits.length - 1) {
          _sbSwapArray(d.traits, idx, idx + 1);
          const nextIdx = idx + 1;
          const nextId = nextIdx < d.traits.length - 1 ? "sbCrTraitDown_" + nextIdx : "sbCrTraitUp_" + nextIdx;
          _renderStatblockCreator({ focusOverride: { kind: "id", id: nextId, fallbackId: "sbCrTraitName_" + nextIdx } });
        }
      });

      const rmBtn = appendText(ctrlBtns, "button", "Remove");
      rmBtn.type = "button";
      rmBtn.id = "sbCrTraitRm_" + idx;
      rmBtn.className = "sbCreatorRemoveBtn";
      rmBtn.setAttribute("aria-label", `Remove trait ${idx + 1}`);
      rmBtn.addEventListener("click", () => {
        d.traits.splice(idx, 1);
        const nextId = d.traits.length
          ? "sbCrTraitName_" + Math.min(idx, d.traits.length - 1)
          : "sbCrAddTraitBtn";
        _renderStatblockCreator({ focusOverride: { kind: "id", id: nextId, fallbackId: "sbCrAddTraitBtn" } });
      });

      const metaRow = appendText(row, "div", "");
      metaRow.className = "sbCreatorTraitMeta";
      const cadSel = _sbCreatorMakeSelect(SB_CREATOR_TRAIT_CADENCES, tr.cadence || "unlimited", {
        id: "sbCrTraitCadence_" + idx,
        "aria-label": `Trait ${idx + 1} cadence`
      });
      cadSel.addEventListener("change", () => {
        tr.cadence = cadSel.value;
        tr._edited = true;
        _renderStatblockCreator();
      });
      _sbCreatorLabeledField(metaRow, "Usage cadence", cadSel);

      if (tr.cadence === "perDay" || tr.cadence === "oncePerShortRest" || tr.cadence === "oncePerLongRest") {
        const usesIn = _sbCreatorMakeInput("number", tr.uses || 1, {
          id: "sbCrTraitUses_" + idx, min: "1", max: "20"
        });
        usesIn.addEventListener("input", () => {
          tr.uses = Math.max(1, Math.min(20, Math.round(Number(usesIn.value) || 1)));
          tr._edited = true;
        });
        _sbCreatorLabeledField(metaRow, "Uses", usesIn);
      } else if (tr.cadence === "recharge") {
        const rechSel = _sbCreatorMakeSelect(
          [2, 3, 4, 5, 6].map(n => ({ value: String(n), label: n === 6 ? "Recharge 6" : `Recharge ${n}–6` })),
          String(tr.rechargeMin || 5),
          { id: "sbCrTraitRecharge_" + idx }
        );
        rechSel.addEventListener("change", () => {
          tr.rechargeMin = Math.max(2, Math.min(6, parseInt(rechSel.value, 10) || 5));
          tr._edited = true;
        });
        _sbCreatorLabeledField(metaRow, "Recharge roll", rechSel);
      }

      const descTa = document.createElement("textarea");
      descTa.id = "sbCrTraitText_" + idx;
      descTa.rows = 2;
      descTa.className = "sbCreatorTextarea";
      descTa.placeholder = "Describe how this trait works...";
      descTa.setAttribute("aria-label", `Trait ${idx + 1} description`);
      descTa.value = tr.text || "";
      descTa.addEventListener("input", () => { tr.text = descTa.value; tr._edited = true; });
      row.append(descTa);

      _renderSbStructuredMechanicsSection(row, tr, { idPrefix: "sbCrTrait", idx });
    });
  }

  // Live Summary Card
  const revCard = appendText(body, "div", "");
  revCard.className = "sbCreatorCard";
  appendText(revCard, "h3", "Live Summary");
  const dl = appendText(revCard, "dl", "");
  dl.className = "infoFacts";
  const pb = sbCreatorEffectivePb(d);
  const xp = sbCreatorEffectiveXp(d);
  const pp = sbCreatorComputePassivePerception(d);
  const featureBits = [];
  if (d.actions.length) featureBits.push(`${d.actions.length} action${d.actions.length === 1 ? "" : "s"}`);
  if (d.bonusActions.length) featureBits.push(`${d.bonusActions.length} bonus`);
  if (d.reactions.length) featureBits.push(`${d.reactions.length} reaction${d.reactions.length === 1 ? "" : "s"}`);
  if (d.legendary?.enabled && d.legendary.actions.length) featureBits.push(`${d.legendary.actions.length} legendary`);
  if (d.lair?.enabled && (d.lair.actions.length || d.lair.regionalEffects.length)) featureBits.push(`${d.lair.actions.length} lair`);
  if (d.casting.length) featureBits.push(`${d.casting.length} casting`);
  if (d.traits.length) featureBits.push(`${d.traits.length} trait${d.traits.length === 1 ? "" : "s"}`);

  const allEntries = [
    ...d.traits,
    ...d.actions,
    ...d.bonusActions,
    ...d.reactions,
    ...(d.legendary?.enabled ? d.legendary.actions : []),
    ...(d.lair?.enabled ? d.lair.actions : [])
  ];
  const structuredCounts = {
    effects: 0, durations: 0, triggers: 0, zeroHp: 0,
    multiattackSpecs: 0, gmTriggers: 0, autoSaves: 0, reactionTraits: 0,
    sharedPools: Array.isArray(d.sharedPools) ? d.sharedPools.length : 0,
    qualifiedDefenses: Array.isArray(d.qualifiedDefenses) ? d.qualifiedDefenses.length : 0,
    capabilities: 0
  };
  for (const it of allEntries) {
    if (it?.isMultiattack && it.multiattackMode === "structured" && Array.isArray(it.multiattackModes) && it.multiattackModes.length) {
      structuredCounts.multiattackSpecs++;
    }
    if (it?.resolutionKind) structuredCounts.capabilities++;
    if (it?.durationSpec?.anchor) structuredCounts.durations++;
    if (Array.isArray(it?.turnTriggers)) structuredCounts.triggers += it.turnTriggers.length;
    if (Array.isArray(it?.effects)) {
      structuredCounts.effects += it.effects.length;
      structuredCounts.zeroHp += it.effects.filter(e => e?.type === "zeroHpStopper").length;
      structuredCounts.gmTriggers += it.effects.filter(e => e?.type === "actionGrant" && e.triggerEvent).length;
      structuredCounts.autoSaves += it.effects.filter(e => e?.type === "actionGrant" && e.autoSucceedSave).length;
      structuredCounts.reactionTraits += it.effects.filter(e => e?.type === "combatTrait" && (e.kind === "specialReactionPool" || e.kind === "extraReactionPerRound")).length;
    }
  }
  const structBits = [];
  if (structuredCounts.effects) structBits.push(`${structuredCounts.effects} effect${structuredCounts.effects === 1 ? "" : "s"}`);
  if (structuredCounts.multiattackSpecs) structBits.push(`${structuredCounts.multiattackSpecs} multiattack spec`);
  if (structuredCounts.gmTriggers) structBits.push(`${structuredCounts.gmTriggers} GM trigger${structuredCounts.gmTriggers === 1 ? "" : "s"}`);
  if (structuredCounts.autoSaves) structBits.push(`${structuredCounts.autoSaves} auto-save`);
  if (structuredCounts.reactionTraits) structBits.push(`${structuredCounts.reactionTraits} reaction pool`);
  if (structuredCounts.capabilities) structBits.push(`${structuredCounts.capabilities} capability-tagged`);
  if (structuredCounts.qualifiedDefenses) structBits.push(`${structuredCounts.qualifiedDefenses} qualified defense${structuredCounts.qualifiedDefenses === 1 ? "" : "s"}`);
  if (structuredCounts.sharedPools) structBits.push(`${structuredCounts.sharedPools} shared pool${structuredCounts.sharedPools === 1 ? "" : "s"}`);
  if (structuredCounts.zeroHp) structBits.push(`${structuredCounts.zeroHp} 0 HP stopper${structuredCounts.zeroHp === 1 ? "" : "s"}`);
  if (structuredCounts.durations) structBits.push(`${structuredCounts.durations} duration${structuredCounts.durations === 1 ? "" : "s"}`);
  if (structuredCounts.triggers) structBits.push(`${structuredCounts.triggers} turn trigger${structuredCounts.triggers === 1 ? "" : "s"}`);

  const facts = [
    ["Name", d.name.trim() || "(Unnamed statblock)"],
    ["Creature", [d.size, d.creatureType + (d.subtype ? ` (${d.subtype})` : ""), d.alignment].filter(Boolean).join(" · ")],
    ["Challenge", `CR ${d.cr} (${xp.toLocaleString()} XP) · Proficiency Bonus +${pb}`],
    ["AC / HP", `AC ${d.acValue}${d.acSource ? ` (${d.acSource})` : ""} · HP ${d.hpAverage}${d.hpFormula ? ` (${sbCreatorFormatFormulaDisplay(d.hpFormula)})` : ""}`],
    ["Speed", sbCreatorFormatSpeedRaw(d.speed)],
    ["Senses", sbCreatorFormatSensesRaw(d.senses, pp.value)],
    ["Features", featureBits.length ? featureBits.join(" · ") : "None yet"],
    ...(structBits.length ? [["Structured rules", structBits.join(" · ")]] : []),
    ["Source", sbCreatorNormalizeSource(d.source)]
  ];
  for (const [k, v] of facts) {
    const row = appendText(dl, "div", "");
    if (String(v).length > 34) row.className = "is-wide";
    appendText(row, "dt", k);
    appendText(row, "dd", v);
  }

  // Homebrew Export Card (JSON & Markdown)
  const expCard = appendText(body, "div", "");
  expCard.className = "sbCreatorCard sbCreatorExportCard";
  const expHead = appendText(expCard, "div", "");
  expHead.className = "sbCreatorCardHead";
  appendText(expHead, "h3", "Homebrew Export (JSON & Markdown)");
  const getLiveBuiltSb = () => {
    const v = validateStatblockCreatorDraft(d);
    if (!v.valid) return { sb: null, errors: v.errors };
    try { return { sb: buildStatblockFromDraft(d), errors: [] }; } catch { return { sb: null, errors: v.errors }; }
  };
  const initialBuild = getLiveBuiltSb();

  const expBtns = appendText(expCard, "div", "");
  expBtns.className = "row wrap sbCreatorExportBtns";

  const exportDisabledHintId = "sbCrExportDisabledHint";
  const makeExpBtn = (id, label, onClick, primary = false) => {
    const b = appendText(expBtns, "button", label);
    b.type = "button";
    b.id = id;
    if (primary) b.className = "restPrimary";
    b.disabled = !initialBuild.sb;
    if (!initialBuild.sb) b.setAttribute("aria-describedby", exportDisabledHintId);
    b.addEventListener("click", onClick);
    return b;
  };
  if (!initialBuild.sb) {
    const firstErr = initialBuild.errors[0] || { message: "Complete required fields to export", tab: "" };
    const hintRow = appendText(expCard, "div", "");
    hintRow.className = "row wrap";
    const expHint = appendText(hintRow, "p", firstErr.message || "Complete required fields to export");
    expHint.id = exportDisabledHintId;
    expHint.className = "modalDisabledHint";
    if (firstErr.tab) {
      const targetTab = SB_CREATOR_TABS.find(t => t.id === firstErr.tab);
      const jumpBtn = appendText(hintRow, "button", `Fix on ${targetTab ? targetTab.label : "tab"}`);
      jumpBtn.type = "button";
      jumpBtn.id = "sbCrExportJumpBtn";
      jumpBtn.className = "swActionUseBtn";
      jumpBtn.addEventListener("click", () => _sbCreatorJumpToValidationError(firstErr));
    }
  }

  makeExpBtn("sbCrExportJsonBtn", "Download JSON", () => {
    const liveSb = getLiveBuiltSb().sb;
    if (!liveSb) return;
    downloadStatblockJson(liveSb);
    _sbCreatorExportStatus = "Downloaded " + sbCreatorSlug(liveSb.name) + ".statblock.json";
    const stEl = getElementById("sbCrExportStatus");
    if (stEl) { stEl.textContent = _sbCreatorExportStatus; stEl.hidden = false; }
  }, true);

  makeExpBtn("sbCrCopyJsonBtn", "Copy JSON", () => {
    const liveSb = getLiveBuiltSb().sb;
    if (!liveSb) return;
    copyStatblockExport(exportStatblockToJson(liveSb), "JSON").then(ok => {
      _sbCreatorExportStatus = ok ? "Copied JSON to clipboard." : "JSON ready in preview below.";
      const stEl = getElementById("sbCrExportStatus");
      if (stEl) { stEl.textContent = _sbCreatorExportStatus; stEl.hidden = false; }
    });
  });

  makeExpBtn("sbCrExportMdBtn", "Download Markdown", () => {
    const liveSb = getLiveBuiltSb().sb;
    if (!liveSb) return;
    downloadStatblockMarkdown(liveSb);
    _sbCreatorExportStatus = "Downloaded " + sbCreatorSlug(liveSb.name) + ".statblock.md";
    const stEl = getElementById("sbCrExportStatus");
    if (stEl) { stEl.textContent = _sbCreatorExportStatus; stEl.hidden = false; }
  });

  makeExpBtn("sbCrCopyMdBtn", "Copy Markdown", () => {
    const liveSb = getLiveBuiltSb().sb;
    if (!liveSb) return;
    copyStatblockExport(exportStatblockToMarkdown(liveSb), "Markdown").then(ok => {
      _sbCreatorExportStatus = ok ? "Copied Markdown to clipboard." : "Markdown ready in preview below.";
      const stEl = getElementById("sbCrExportStatus");
      if (stEl) { stEl.textContent = _sbCreatorExportStatus; stEl.hidden = false; }
    });
  });

  const stMsg = appendText(expCard, "p", _sbCreatorExportStatus);
  stMsg.id = "sbCrExportStatus";
  stMsg.className = "muted sbCreatorEmptyHint";
  stMsg.hidden = !_sbCreatorExportStatus;

  if (initialBuild.sb) {
    const det = appendText(expCard, "details", "");
    det.id = "sbCrExportPreviewDetails";
    det.className = "featureAccordion sbCreatorExportPreviewDetails";
    appendText(det, "summary", "Preview exported JSON / Markdown");
    const fmtRow = appendText(det, "div", "");
    fmtRow.className = "pickerChips sbCreatorExportFmtToggle";
    const pre = appendText(det, "pre", "");
    pre.id = "sbCrExportPreview";
    pre.className = "sbCreatorExportPre";

    const updatePreview = () => {
      const liveSb = getLiveBuiltSb().sb || initialBuild.sb;
      pre.textContent = _sbCreatorExportFormat === "markdown"
        ? exportStatblockToMarkdown(liveSb)
        : exportStatblockToJson(liveSb);
      for (const b of fmtRow.querySelectorAll("button")) {
        b.setAttribute("aria-pressed", String(b.dataset.fmt === _sbCreatorExportFormat));
      }
    };
    det.addEventListener("toggle", () => { if (det.open) updatePreview(); });
    for (const [fmt, lbl] of [["json", "JSON"], ["markdown", "Markdown"]]) {
      const fb = appendText(fmtRow, "button", lbl);
      fb.type = "button";
      fb.className = "pickerChip";
      fb.dataset.fmt = fmt;
      fb.id = "sbCrPreviewFmt_" + fmt;
      fb.addEventListener("click", () => {
        _sbCreatorExportFormat = fmt;
        updatePreview();
      });
    }
    updatePreview();
  }
}

function _updateSbCreatorHeader() {
  if (!_sbCreatorDraft) return;
  const titleEl = getElementById("statblockCreatorTitle");
  const subEl = getElementById("sbCreatorSub");
  const d = _sbCreatorDraft;
  if (titleEl) {
    titleEl.textContent = d.mode === "import"
      ? "Edit imported statblock"
      : (d.mode === "customize"
        ? "Customize statblock copy"
        : (d.mode === "edit" ? "Edit statblock" : "New statblock"));
  }
  if (subEl) {
    const bits = [
      d.name.trim() || "Untitled",
      `CR ${d.cr}`,
      sbCreatorNormalizeSource(d.source)
    ];
    subEl.textContent = bits.join(" · ");
  }
}

function _updateSbCreatorErrorBanner() {
  const errEl = getElementById("sbCreatorError");
  if (!errEl) return;
  if (_sbCreatorError) {
    errEl.textContent = _sbCreatorError;
    errEl.hidden = false;
  } else {
    errEl.hidden = true;
    errEl.textContent = "";
  }
}

function _updateSbCreatorWarningsBanner() {
  const warnEl = getElementById("sbCreatorParserWarnings");
  if (!warnEl) return;
  if (!_sbCreatorParserWarnings.length || _sbCreatorParserWarningsDismissed) {
    warnEl.hidden = true;
    warnEl.replaceChildren();
    return;
  }
  warnEl.hidden = false;
  warnEl.replaceChildren();
  const head = appendText(warnEl, "div", "");
  head.className = "sbCreatorWarnHead";
  const title = appendText(head, "strong", `Parser warnings (${_sbCreatorParserWarnings.length})`);
  title.className = "sbCreatorWarnTitle";
  const dismissBtn = appendText(head, "button", "Dismiss");
  dismissBtn.type = "button";
  dismissBtn.id = "sbCreatorDismissWarnings";
  dismissBtn.className = "sbCreatorWarnDismiss";
  dismissBtn.addEventListener("click", () => {
    _sbCreatorParserWarningsDismissed = true;
    _updateSbCreatorWarningsBanner();
    getElementById("statblockCreatorTitle")?.focus({ preventScroll: true });
  });
  const list = appendText(warnEl, "ul", "");
  list.className = "sbCreatorWarnList";
  for (const w of _sbCreatorParserWarnings) {
    appendText(list, "li", w);
  }
}

function _renderStatblockCreator(opts = {}) {
  const d = _sbCreatorDraft;
  if (!d) return;
  const focusSnap = opts.focusOverride || _captureSbCreatorFocus();
  const bodyBefore = getElementById("sbCreatorBody");
  const prevScrollTop = opts.preserveScroll === false ? 0 : (bodyBefore ? bodyBefore.scrollTop : 0);

  _updateSbCreatorHeader();
  _updateSbCreatorWarningsBanner();
  _updateSbCreatorErrorBanner();

  // Tabs (UT-WIZ-2 / DS-3: borderless underline tabs + mobile jump menu mirroring .creatorStepper)
  const tabsEl = getElementById("sbCreatorTabs");
  if (tabsEl) {
    tabsEl.replaceChildren();
    const mobWrap = document.createElement("div");
    mobWrap.className = "sbCreatorTabsMobile";
    const mobSel = document.createElement("select");
    mobSel.id = "sbCreatorMobileTabSelect";
    mobSel.className = "creatorMobileStepSelect";
    mobSel.setAttribute("aria-label", "Jump to statblock section");
    SB_CREATOR_TABS.forEach((tab, idx) => {
      const btn = appendText(tabsEl, "button", `${idx + 1}. ${tab.label}`);
      const isSelected = d.tab === tab.id;
      btn.type = "button";
      btn.id = "sbCreatorTab_" + tab.id;
      btn.role = "tab";
      btn.className = "sbCreatorTab";
      btn.dataset.tab = tab.id;
      btn.tabIndex = isSelected ? 0 : -1;
      btn.setAttribute("aria-selected", String(isSelected));
      btn.setAttribute("aria-controls", "sbCreatorBody");
      btn.addEventListener("click", () => {
        d.tab = tab.id;
        _renderStatblockCreator({ preserveScroll: false, focusOverride: { kind: "tab", tab: tab.id } });
        getElementById("sbCreatorBody")?.scrollTo({ top: 0 });
        triggerAurebeshDecodeFlash(getElementById("sbCreatorBody") || tabsEl);
      });
      const opt = document.createElement("option");
      opt.value = tab.id;
      opt.textContent = `Step ${idx + 1} of ${SB_CREATOR_TABS.length}: ${tab.label}`;
      if (isSelected) opt.selected = true;
      mobSel.append(opt);
    });
    mobSel.addEventListener("change", () => {
      if (!mobSel.value) return;
      d.tab = mobSel.value;
      _renderStatblockCreator({ preserveScroll: false, focusOverride: { kind: "id", id: "sbCreatorMobileTabSelect" } });
      getElementById("sbCreatorBody")?.scrollTo({ top: 0 });
      triggerAurebeshDecodeFlash(getElementById("sbCreatorBody") || tabsEl);
    });
    mobWrap.append(mobSel);
    tabsEl.append(mobWrap);
    const activeTabBtn = tabsEl.querySelector('.sbCreatorTab[aria-selected="true"]');
    try { activeTabBtn?.scrollIntoView({ block: "nearest", inline: "nearest" }); } catch {}
  }

  // Body
  const body = getElementById("sbCreatorBody");
  if (body) {
    body.setAttribute("aria-labelledby", "sbCreatorTab_" + d.tab);
    body.replaceChildren();
    if (d.tab === "identity") _renderSbTabIdentity(body, d);
    else if (d.tab === "combat") _renderSbTabCombat(body, d);
    else if (d.tab === "savesSkills") _renderSbTabSavesSkills(body, d);
    else if (d.tab === "defenses") _renderSbTabDefenses(body, d);
    else if (d.tab === "actions") _renderSbTabActions(body, d);
    else if (d.tab === "legendaryLair") _renderSbTabLegendaryLair(body, d);
    else if (d.tab === "casting") _renderSbTabCasting(body, d);
    else _renderSbTabTraits(body, d);
    if (prevScrollTop > 0) body.scrollTop = prevScrollTop;
  }

  // Footer controls
  const idx = SB_CREATOR_TABS.findIndex(t => t.id === d.tab);
  const prevBtn = getElementById("sbCreatorPrevBtn");
  const nextBtn = getElementById("sbCreatorNextBtn");
  if (prevBtn) prevBtn.hidden = idx <= 0;
  if (nextBtn) nextBtn.hidden = idx >= SB_CREATOR_TABS.length - 1;

  const newSlotWrap = getElementById("sbCreatorNewSlotWrap");
  const newSlotChk = getElementById("sbCreatorNewSlot");
  const newSlotLbl = getElementById("sbCreatorNewSlotLabel");
  const hasCurrent = Boolean(typeof app !== "undefined" && app.character);
  if (newSlotWrap && newSlotChk && newSlotLbl) {
    if (_sbCreatorOnSave) {
      newSlotWrap.hidden = true;
    } else if (d.mode === "edit") {
      newSlotWrap.hidden = false;
      newSlotLbl.textContent = "Save as a new local slot (keep original)";
    } else if (hasCurrent) {
      newSlotWrap.hidden = false;
      newSlotLbl.textContent = "Save as new slot (keep " + (app.character.profile?.name || "current sheet") + ")";
    } else {
      newSlotWrap.hidden = true;
    }
  }
  const saveSbBtn = getElementById("saveStatblockCreator");
  if (saveSbBtn) saveSbBtn.textContent = _sbCreatorActionLabel || "Save statblock";
  if (focusSnap) _restoreSbCreatorFocus(focusSnap);
}

let _sbCreatorOnSave = null;
let _sbCreatorOnCancel = null;
let _sbCreatorActionLabel = "";

function openStatblockCreatorModal(trigger = null, opts = {}) {
  _sbCreatorExpandedPickers.clear();
  const dlg = _ensureStatblockCreatorModal();
  dlg._trigger = trigger || document.activeElement || null;
  _sbCreatorOnSave = typeof opts?.onSave === "function" ? opts.onSave : null;
  _sbCreatorOnCancel = typeof opts?.onCancel === "function" ? opts.onCancel : null;
  _sbCreatorActionLabel = typeof opts?.actionLabel === "string" ? opts.actionLabel : "";
  _sbCreatorError = "";
  _sbCreatorSkillFilter = "";
  _sbCreatorExportStatus = "";
  _sbCreatorParserWarnings = normalizeStatblockParserWarnings(opts?.parserWarnings);
  _sbCreatorParserWarningsDismissed = false;
  _sbCreatorScaleOpen = false;
  _sbCreatorScaleTarget = "";
  const existing = opts && opts.statblock ? opts.statblock : null;
  _sbCreatorDraft = createStatblockCreatorDraft(existing, { mode: opts?.mode, baseStatblockId: opts?.baseStatblockId });
  if (opts && opts.tab && SB_CREATOR_TABS.some(t => t.id === opts.tab)) {
    _sbCreatorDraft.tab = opts.tab;
  }

  const newSlotChk = getElementById("sbCreatorNewSlot");
  if (newSlotChk) {
    newSlotChk.checked = typeof opts?.asNewSlot === "boolean"
      ? opts.asNewSlot
      : _sbCreatorDraft.mode !== "edit";
  }

  _renderStatblockCreator();
  if (!dlg.open) dlg.showModal();
  const focusTarget = (typeof opts?.focusId === "string" && opts.focusId)
    ? getElementById(opts.focusId)
    : null;
  (focusTarget || getElementById("statblockCreatorTitle"))?.focus();
}

if (typeof globalThis !== "undefined") {
  globalThis.SB_CREATOR_EFFECT_TYPES = SB_CREATOR_EFFECT_TYPES;
  globalThis.SB_CREATOR_TARGET_SCOPES = SB_CREATOR_TARGET_SCOPES;
  globalThis.SB_CREATOR_DAMAGE_ROLL_MODES = SB_CREATOR_DAMAGE_ROLL_MODES;
}
