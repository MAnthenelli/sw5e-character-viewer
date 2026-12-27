const knownConditions = Object.keys(SW5E_CONDITIONS);
const conditionFields = {
  Exhaustion: ["Level", 6],
  Slowed: ["Levels", 4],
  Corroded: ["Levels", 3],
  Ignited: ["Fire damage per turn", 999],
  "Force-Empowered Self: Deflection": ["AC bonus (rolled Kinetic Combat die)", 12],
  "Force-Empowered Self: Slow Time": ["Speed bonus (5 × Kinetic Combat die)", 60],
  "Force Affinity: Ashla": ["Light side power level (+Maximum & current HP for 1 minute)", 9],
  "Evasive Footwork": ["AC bonus (rolled superiority die)", 12],
  "Steady the Nerves": ["Saving throw bonus (rolled superiority die)", 12],
  "Precise Movements": ["Speed bonus in feet (5 × superiority die)", 60],
  "Charge": ["Speed bonus in feet (5 × superiority die)", 60],
  "Incite": ["Bonus weapon/attack damage (ally's maneuver modifier)", 10],
  "Adrenaline Hit": ["Incoming damage reduction (ally's maneuver modifier)", 10],
  "Enhancement Injection": ["Strength / Constitution check & save bonus (maneuver modifier)", 10],
  "Primal Endurance": ["AC bonus (rolled superiority die)", 12],
  "Dual Wield AC": ["AC bonus (+1 per forgone TWF attack)", 3],
  "Blade Focus: Parry": ["AC bonus (+1 per forgone attack)", 4],
  "One Step Ahead": ["Initiative bonus (rolled superiority die)", 12],
  "Parry": ["Melee damage reduction (superiority die + maneuver modifier)", 22],
  "Self-Preservation": ["Saving throw bonus (rolled superiority die)", 12],
  "Firewall": ["Tech save bonus (rolled superiority die)", 12],
  "One with the Force": ["Constitution concentration save bonus (rolled superiority die)", 12],
  "Heads Up": ["Saving throw bonus (ally superiority die)", 12],
  "Targeted Strike": ["Attack & damage bonus (ally superiority die)", 12],
  "Assist": ["Medicine check bonus (rolled superiority die)", 12],
  "Conceal": ["Stealth check bonus (rolled superiority die)", 12],
  "Deceive": ["Deception check bonus (rolled superiority die)", 12],
  "Empathize": ["Insight check bonus (rolled superiority die)", 12],
  "Flex": ["Athletics check bonus (rolled superiority die)", 12],
  "Flourish": ["Sleight of Hand check bonus (rolled superiority die)", 12],
  "Handle Animal": ["Animal Handling check bonus (rolled superiority die)", 12],
  "Investigate": ["Investigation check bonus (rolled superiority die)", 12],
  "Naturalize": ["Nature check bonus (rolled superiority die)", 12],
  "Perceive": ["Perception check bonus (rolled superiority die)", 12],
  "Perform": ["Performance check bonus (rolled superiority die)", 12],
  "Persuade": ["Persuasion check bonus (rolled superiority die)", 12],
  "Pilot": ["Piloting check bonus (rolled superiority die)", 12],
  "Program": ["Technology check bonus (rolled superiority die)", 12],
  "Study": ["Lore check bonus (rolled superiority die)", 12],
  "Survive": ["Survival check bonus (rolled superiority die)", 12],
  "Threaten": ["Intimidation check bonus (rolled superiority die)", 12],
  "Tumble": ["Acrobatics check bonus (rolled superiority die)", 12],
  "Assess the Situation": ["Perception/Investigation bonus (rolled superiority die)", 12],
  "Wild Senses": ["Perception/Survival bonus (rolled superiority die)", 12],
  "Aura of Presence": ["Guardian Wisdom modifier (bonus to all saves)", 10],
  "Aura of Hatred": ["Guardian Charisma modifier (bonus on first melee hit/round)", 10],
  "Aura of Vigor (Guardian)": ["Guardian Wisdom/Charisma modifier (temporary HP per turn)", 10],
  "Sharpshooter's Routine": ["Scout Intelligence modifier (bonus on first attack/turn)", 10],
  "Potent Aptitude": { label: "Potent Aptitude die size", kind: "dieSize", options: ["d4", "d6", "d8", "d10", "d12"], defaultDie: "d4" },
  "Emergency Planning": { label: "Emergency Planning die size", kind: "dieSize", options: ["d8", "d10", "d12"], defaultDie: "d8" },
  "Supplements": { label: "Supplements die size", kind: "dieSize", options: ["d4", "d6", "d8", "d10", "d12"], defaultDie: "d4" },
  "Critical Analysis (Ally)": ["Scholar Intelligence modifier (bonus to 1 roll)", 10]
};
const contextualConditions = {
  Frightened: "Source is within line of sight",
  Blinded: "A power or special sense compensates for blindness",
  Invisible: "The relevant creature can detect you with a power or special sense"
};

const classCombatStates = [
{
id: "state:one-quarter-cover",
name: "One-quarter cover",
group: "classStates",
kind: "state",
preview: "+2 bonus to AC and Dexterity saving throws (SW5e one-quarter cover).",
rules: "A target with one-quarter cover has a +2 bonus to AC and Dexterity saving throws."
},
{
id: "state:half-cover",
name: "Half cover",
group: "classStates",
kind: "state",
preview: "+3 bonus to AC and Dexterity saving throws (SW5e half cover).",
rules: "A target with half cover has a +3 bonus to AC and Dexterity saving throws."
},
{
id: "state:guarded",
name: "Guarded",
group: "classStates",
kind: "state",
preview: "Ally within 5 ft took the Guard action: incoming attacks have disadvantage.",
rules: "Until the start of the guarding ally's next turn, any attack roll made against you has disadvantage while within 5 feet, and the ally can intercept a hit."
},
{
id: "state:steady-aim",
name: "Steady Aim",
group: "classStates",
kind: "state",
preview: "Operative Class Improvement: advantage on next attack roll this turn; speed becomes 0 until end of turn.",
rules: "As a bonus action (Cunning Action), you give yourself advantage on your next attack roll on the current turn. You can use this only if you haven't moved during this turn, and your speed becomes 0 until the end of the current turn."
},
{
id: "state:empty-body",
name: "Empty Body",
group: "classStates",
kind: "state",
durationSpec: { anchor: "timed", value: 1, unit: "minute" },
preview: "Monk L18 (4 Focus): Invisible and resistance to all damage except force damage for 1 minute.",
rules: "You become invisible for 1 minute. During that time, you also have resistance to all damage except force damage."
},
{
id: "state:step-of-the-wind",
name: "Step of the Wind",
group: "classStates",
kind: "state",
durationSpec: { anchor: "endOfOwnTurn" },
turnTriggers: [
{ timing: "endOfTurn", actor: "self", kind: "prompt", note: "You fall if you end your turn in the air and nothing else is holding you aloft." }
],
preview: "Monk L11 (2 Focus): Flying speed equal to your walking speed until the end of your turn.",
rules: "When you use your bonus action to Dash at 11th level or higher, you can spend 2 focus points to gain a flying speed equal to your walking speed until the end of your turn, though you fall if you end your speed in the air and nothing else is holding you aloft."
},
{
id: "state:aura-of-presence",
name: "Aura of Presence",
group: "classStates",
kind: "state",
preview: "Guardian Aura: add Wisdom modifier to all saving throws while within the aura.",
rules: "Whenever you or a friendly creature within the Guardian Aura makes a saving throw, the creature adds the Guardian's Wisdom modifier to the roll."
},
{
id: "state:aura-of-conviction",
name: "Aura of Conviction",
group: "classStates",
kind: "state",
saveConditional: { abilities: "all", text: "Advantage on saves against Charmed or Frightened (Aura of Conviction).", local: false },
preview: "Guardian Aura: advantage on saving throws against being charmed or frightened.",
rules: "You and friendly creatures within the Guardian Aura have advantage on saving throws against effects that would cause you to be charmed or frightened."
},
{
id: "state:aura-of-hatred",
name: "Aura of Hatred",
group: "classStates",
kind: "state",
preview: "Guardian Aura: add Charisma modifier (minimum +1) to first melee weapon damage roll each round.",
rules: "You and friendly creatures within the Guardian Aura gain a bonus to the first melee weapon damage roll each round equal to the Guardian's Charisma modifier (minimum +1)."
},
{
id: "state:aura-of-vigor-guard",
name: "Aura of Vigor (Guardian)",
group: "classStates",
kind: "state",
tempHPAction: { mode: "entryValue", sourceName: "Aura of Vigor" },
turnTriggers: [
{ timing: "startOfTurn", actor: "self", kind: "tempHP", inArea: true, note: "Gain Guardian's forcecasting modifier (minimum +1) temporary HP at start of turn." }
],
preview: "Guardian Aura: gain Guardian's forcecasting modifier (minimum +1) temporary HP at start of turn.",
rules: "Whenever a friendly creature starts its turn within the Guardian Aura, it gains temporary hit points equal to the Guardian's Wisdom or Charisma modifier (minimum 1)."
},
{
id: "state:aura-of-warding",
name: "Aura of Warding",
group: "classStates",
kind: "state",
preview: "Guardian Aura: resistance to damage from force powers.",
rules: "You and friendly creatures within the Guardian Aura have resistance to damage from force powers."
},
{
id: "state:sage-advice",
name: "Sage Advice",
group: "classStates",
kind: "state",
choiceKind: "anySkill",
durationSpec: { anchor: "timed", value: 1, unit: "hour" },
preview: "Scholar Sage Advice: gain proficiency in the chosen skill for 1 hour.",
rules: "A Scholar advised you on a chosen skill: you gain proficiency in that skill for 1 hour (or add half/full Critical Analysis ability modifier on first check with Expert's/Master's Advice)."
},
{
id: "state:adaptability-routine",
name: "Adaptability Routine",
group: "classStates",
kind: "state",
choiceKind: "anyAbility",
durationSpec: { anchor: "startOfSourceNextTurn" },
preview: "Scout Routine: +{halfProf} to a non-proficient saving throw until start of Scout's next turn.",
rules: "While within the Scout's routine radius, you add half your proficiency bonus to saving throws with the chosen ability if you are not already proficient."
},
{
id: "state:mavens-routine",
name: "Maven's Routine",
group: "classStates",
kind: "state",
durationSpec: { anchor: "startOfSourceNextTurn" },
preview: "Scout Routine: resistance to damage from tech powers.",
rules: "While within the Scout's routine radius, you have resistance to damage from tech powers."
},
{
id: "state:mesmers-routine",
name: "Mesmer's Routine",
group: "classStates",
kind: "state",
durationSpec: { anchor: "startOfSourceNextTurn" },
saveConditional: { abilities: "all", text: "Advantage on saves against being Incapacitated or put to sleep (Mesmer's Routine).", local: false },
preview: "Scout Routine: advantage on saving throws against being incapacitated or put to sleep.",
rules: "While within the Scout's routine radius, you have advantage on saving throws against effects that would incapacitate you or put you to sleep."
},
{
id: "state:nomads-routine",
name: "Nomad's Routine",
group: "classStates",
kind: "state",
durationSpec: { anchor: "startOfSourceNextTurn" },
saveConditional: { abilities: ["Constitution"], text: "Advantage on Constitution saves against unenhanced exhaustion (Nomad's Routine).", local: true },
preview: "Scout Routine: advantage on Constitution saves against unenhanced exhaustion and extreme environments.",
rules: "While within the Scout's routine radius, you have advantage on Constitution saving throws to avoid exhaustion from unenhanced sources."
},
{
id: "state:responders-routine",
name: "Responder's Routine",
group: "classStates",
kind: "state",
durationSpec: { anchor: "onUse" },
preview: "Scout Routine: {profSigned} to Initiative checks.",
rules: "While within the Scout's routine radius, you can add your proficiency bonus to your Initiative check."
},
{
id: "state:sharpshooters-routine",
name: "Sharpshooter's Routine",
group: "classStates",
kind: "state",
durationSpec: { anchor: "startOfSourceNextTurn" },
preview: "Scout Routine: {effectValueSigned} (Scout Intelligence modifier) to your first weapon attack roll each turn.",
rules: "While within the Scout's routine radius, add the Scout's Intelligence modifier (minimum +1) to your first weapon attack roll before the start of your next turn."
},
{
id: "state:striders-routine",
name: "Strider's Routine",
group: "classStates",
kind: "state",
durationSpec: { anchor: "startOfSourceNextTurn" },
preview: "Scout Routine: each slowed level only reduces speed by 5 feet.",
rules: "While within the Scout's routine radius, each slowed level only reduces your speed by 5 feet (unless reduced to 0)."
},
{
id: "state:wardens-routine",
name: "Warden's Routine",
group: "classStates",
kind: "state",
durationSpec: { anchor: "startOfSourceNextTurn" },
preview: "Scout Routine: gain climbing and swimming speed equal to your walking speed.",
rules: "While within the Scout's routine radius, you gain a climbing, swimming, and crawling speed equal to your walking speed."
},
{
id: "state:three-quarters-cover",
name: "Three-quarters cover",
group: "classStates",
kind: "state",
preview: "+5 bonus to AC and Dexterity saving throws (applied automatically).",
rules: "A target with three-quarters cover has a +5 bonus to AC and Dexterity saving throws."
},
{
id: "state:dodging",
name: "Dodging",
group: "classStates",
kind: "state",
preview: "Incoming attacks have disadvantage; advantage on Dexterity saving throws.",
rules: "Until the start of your next turn, any attack roll made against you has disadvantage if you can see the attacker, and you make Dexterity saving throws with advantage."
},
{
id: "state:hidden",
name: "Hidden",
group: "classStates",
kind: "state",
preview: "Unseen and unheard; outgoing attacks have advantage and incoming attacks have disadvantage.",
rules: "When a creature can't see you, you have advantage on attack rolls against it, and attack rolls against you have disadvantage."
},
{
id: "state:force-shield",
name: "Force Shield",
group: "classStates",
kind: "state",
durationSpec: { anchor: "startOfOwnNextTurn" },
preview: "Consular Reaction: +{forceModMin1} AC until start of your next turn.",
rules: "When you are hit by an attack, you can use your reaction to shroud yourself in Force energy. Until the start of your next turn, you have a bonus to AC equal to your Wisdom or Charisma modifier (minimum +1)."
},
{
id: "state:fes-deflection",
name: "Force-Empowered Self: Deflection",
group: "classStates",
kind: "state",
durationSpec: { anchor: "startOfOwnNextTurn" },
preview: "Sentinel (no action, 1 Force Point): adds rolled Kinetic Combat die to AC.",
rules: "When you are the target of an attack, roll a Kinetic Combat die and add it to your AC (no action required)."
},
{
id: "state:force-affinity-ashla",
name: "Force Affinity: Ashla",
group: "classStates",
kind: "state",
durationSpec: { anchor: "timed", value: 1, unit: "minute" },
preview: "Consular Level 3 Ashla (self or ally, 1 minute): hit point maximum and current HP increase by the light side power's level (maximum 1 instance).",
rules: "Consular 3rd-level Force Affinity (Ashla): When you successfully cast a light side power, either your or the target's (your choice) hit point maximum and current hit points increase by an amount equal to the power's level. This effect lasts for 1 minute. You can only have one instance of this effect active at a time."
},
{
id: "state:fes-slow-time",
name: "Force-Empowered Self: Slow Time",
group: "classStates",
kind: "state",
durationSpec: { anchor: "endOfOwnTurn" },
preview: "Sentinel (no action when moving, 1 Force Point): increases speed by 5 × Kinetic Combat die until end of turn.",
rules: "When you move on your turn, roll a Kinetic Combat die to increase your speed by 5 × the amount rolled until the end of your turn."
},
{
id: "state:rangers-quarry",
name: "Ranger’s Quarry",
group: "classStates",
kind: "state",
durationSpec: { anchor: "timed", value: 1, unit: "hour" },
preview: "Marked target; add Quarry die once per turn on weapon attacks and track with advantage.",
rules: "Scout Ranger's Quarry: You have advantage on Wisdom (Perception) or Wisdom (Survival) checks to find the target, and once per turn you can apply your Ranger's Quarry bonus."
},
{
id: "state:critical-analysis",
name: "Critical Analysis",
group: "classStates",
kind: "state",
durationSpec: { anchor: "timed", value: 1, unit: "minute" },
preview: "Scholar: hostile/area targets use Critical Analysis ability for finesse & blaster rolls; ally targets can end it to add your modifier to 1 roll.",
rules: "Scholar Critical Analysis: Choose a target mode (Hostile, Ally, Self, or archetype-unlocked Object/Area). Against a Hostile target (or Area via Surveyed Area), attack and damage rolls with finesse weapons or blasters may use Intelligence (or Wisdom or Charisma with Rancor's Discipline) instead of Strength or Dexterity. An analyzed Ally can end the effect (no action) to add your Critical Analysis modifier to one attack roll, ability check, or saving throw (once per rest per ally)."
},
{
id: "state:critical-analysis-ally",
name: "Critical Analysis (Ally)",
group: "classStates",
kind: "state",
durationSpec: { anchor: "timed", value: 1, unit: "minute" },
preview: "Scholar analyzed you (friendly): end this effect (no action) to add the Scholar's Intelligence modifier to one attack, check, or save.",
rules: "When a Scholar analyzes a friendly creature, you can end Critical Analysis on yourself (no action required) to add the Scholar's Intelligence modifier to one attack roll, ability check, or saving throw."
},
{
id: "state:potent-aptitude",
name: "Potent Aptitude",
group: "classStates",
kind: "state",
durationSpec: { anchor: "timed", value: 10, unit: "minute" },
preview: "Hold an Engineer Potent Aptitude die to add to an ability check, attack roll, or saving throw.",
rules: "Once within the next 10 minutes, you can roll your Potent Aptitude die and add the number rolled to one ability check, attack roll, or saving throw."
},
{
id: "state:emergency-planning",
name: "Emergency Planning",
group: "classStates",
kind: "state",
preview: "Hold an unrolled Emergency Planning die (d8, d10, or d12) for one chosen roll domain (attack, ability check, or saving throw).",
rules: "You hold an unrolled Emergency Planning die for the chosen roll domain (attack roll, ability check, or saving throw). You can decide to roll and add it after rolling the d20 but before the outcome is determined. Once rolled, it is lost."
},
{
id: "state:supplements",
name: "Supplements",
group: "classStates",
kind: "state",
durationSpec: { anchor: "untilShortOrLongRest" },
preview: "Hold a Supplements superiority die until your next short or long rest (no effect on droids or constructs).",
rules: "Once before the end of your next short or long rest, you may add this superiority die to one ability check, attack roll, or saving throw after rolling the d20 but before the outcome is determined. Has no effect on droids or constructs."
}
];

function _buildOngoingPowerEffects() {
  return (typeof SW5E_POWERS !== "undefined" ? SW5E_POWERS : [])
    .filter(p => p.ongoing)
    .map(p => {
      const firstSentence = (p.description || "").split(/\n+/)[0].replace(/\s+/g, " ").trim();
      const preview = [
        p.type + (p.level ? " Level " + p.level : " At-will"),
        p.duration,
        p.concentration ? "Concentration" : "",
        firstSentence
      ].filter(Boolean).join(" · ");
      return {
        id: "power:" + normalizeName(p.name),
        name: p.name,
        group: "powers",
        kind: "power",
        concentration: p.concentration,
        duration: p.duration,
        preview,
        rules: p.description + (p.higherLevel ? "\n\nAt Higher Levels: " + p.higherLevel : "")
      };
    });
}
const ongoingPowerEffects = _buildOngoingPowerEffects();

const ongoingManeuverEffects = [
  {id: "man:body-over-bother", name: "Body Over Bother", group: "maneuvers", kind: "maneuver", preview: "Strength, Dexterity, or Constitution saving throws use your highest physical ability modifier.", rules: "When you are forced to make a Strength, Dexterity, or Constitution saving throw, you can expend a superiority die to change the saving throw ability to your maneuver ability modifier."},
  {id: "man:mind-over-matter", name: "Mind Over Matter", group: "maneuvers", kind: "maneuver", preview: "Intelligence, Wisdom, or Charisma saving throws use your highest mental ability modifier.", rules: "When you are forced to make an Intelligence, Wisdom, or Charisma saving throw, you can expend a superiority die to change the saving throw ability to your maneuver ability modifier."},
  {id: "man:evasive-footwork", name: "Evasive Footwork", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} AC (rolled superiority die) until you stop moving.", rules: "When you move, you can expend one superiority die, rolling the die and adding the number rolled to your AC until you stop moving."},
  {id: "man:steady-the-nerves", name: "Steady the Nerves", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (rolled superiority die) to all saving throws until end of next turn.", rules: "Until the end of the maneuver user's next turn, you have a bonus to any saving throws you make equal to the superiority die rolled."},
  {id: "man:precise-movements", name: "Precise Movements", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} ft speed and move through hostile spaces as difficult terrain.", rules: "Your speed increases by 5 times the superiority die rolled, and you can move through the space of hostile creatures as if it were difficult terrain."},
  {id: "man:charge", name: "Charge", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} ft speed and ignore unenhanced difficult terrain until next turn.", rules: "Until the start of the ally's next turn, you can move an additional distance equal to 5 times the superiority die rolled and ignore unenhanced difficult terrain."},
  {id: "man:incite", name: "Incite", group: "maneuvers", kind: "maneuver", preview: "Add ally's maneuver modifier ({effectValueSigned}) to every damage roll until start of their next turn.", rules: "You can add the ally's maneuver ability modifier to every damage roll you make until the start of their next turn."},
  {id: "man:adrenaline-hit", name: "Adrenaline Hit", group: "maneuvers", kind: "maneuver", preview: "Reduce incoming damage by {effectValue} (ally's maneuver modifier) until start of their next turn.", rules: "Until the start of the ally's next turn, when you would take damage, the amount is reduced by an amount equal to their maneuver ability modifier."},
  {id: "man:enhancement-injection", name: "Enhancement Injection", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} to Strength and Constitution checks and saving throws while temporary HP lasts (1 minute).", rules: "While you have the temporary hit points from Enhancement Injection, you gain a bonus equal to the user's maneuver ability modifier to Strength and Constitution checks and saving throws."},
  {id: "man:primal-endurance", name: "Primal Endurance", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} AC (rolled superiority die) until start of ally's next turn.", rules: "Add the superiority die rolled to AC until the beginning of the user's next turn."},
  {id: "man:daring-escape", name: "Daring Escape", group: "maneuvers", kind: "maneuver", preview: "Disengaged; advantage on checks and saves to break grapple, restrain, or slow this turn.", rules: "You take the Disengage action and have advantage on ability checks and saving throws to break effects that would grapple, restrain, or slow you until the end of your turn."},
  {id: "man:deliberate-movement", name: "Deliberate Movement", group: "maneuvers", kind: "maneuver", preview: "Dashed; ignore unenhanced difficult terrain until end of turn.", rules: "You take the Dash action and ignore the effects of unenhanced difficult terrain until the end of your turn."},
  {id: "man:agonizing-lethargy", name: "Agonizing Lethargy", group: "maneuvers", kind: "maneuver", preview: "Debuff: take 1d6 necrotic damage for each attack you make until start of attacker's next turn.", rules: "On a failed Constitution save, you take 1d6 necrotic damage for each attack you make until the start of the attacker's next turn."},
  {id: "man:befogging-ichor", name: "Befogging Ichor", group: "maneuvers", kind: "maneuver", preview: "Debuff: cannot take reactions; must move half speed in random direction on your turn.", rules: "You can't take reactions until the start of your next turn and on your turn must use your movement to move half your speed in a random direction (d8)."},
  {id: "man:distracting-blow", name: "Distracting Blow", group: "maneuvers", kind: "maneuver", preview: "Debuff: next attack roll against you by another attacker has advantage.", rules: "The next attack roll against you by an attacker other than the maneuver user has advantage if made before the start of their next turn."},
  {id: "man:effective-flanking", name: "Effective Flanking", group: "maneuvers", kind: "maneuver", preview: "Debuff: next attack roll against you adds the attacker's superiority die (and damage if Improved/Greater).", rules: "The attacker's superiority die (and maneuver modifier if Greater) is added to the first attack roll against you before the start of their next turn."},
  {id: "man:goading-attack", name: "Goading Attack", group: "maneuvers", kind: "maneuver", durationSpec: {anchor: "endOfSourceNextTurn"}, preview: "Debuff: disadvantage on attack rolls against targets other than the goading attacker.", rules: "You have disadvantage on all attack rolls against targets other than the attacker until the end of their next turn."},
  {id: "man:neuroblock", name: "Neuroblock", group: "maneuvers", kind: "maneuver", durationSpec: {anchor: "startOfSourceNextTurn"}, preview: "Debuff: next attack has disadvantage and you cannot regain hit points until attacker's next turn.", rules: "Your next attack has disadvantage and you cannot regain hit points until the start of the attacker's next turn."},
  {id: "man:world-on-fire", name: "World on Fire", group: "maneuvers", kind: "maneuver", durationSpec: {anchor: "endOfSourceNextTurn"}, preview: "Debuff: shed 5-ft dim light and cannot become invisible until end of attacker's next turn.", rules: "You shed dim light in a 5-foot radius, cannot become invisible until the end of the attacker's next turn, and become visible if already invisible."},
  {id: "man:wracking-torment", name: "Wracking Torment", group: "maneuvers", kind: "maneuver", preview: "Debuff: lose resistance to triggering attack/power damage types until end of turn.", rules: "Until the end of the turn, you lose resistance to the damage types of the triggering attack or power."},
  {id: "man:hacked-communications", name: "Hacked Communications", group: "maneuvers", kind: "maneuver", preview: "Debuff: commlinks and communication devices disabled until rebooted.", rules: "Your communication devices are disabled until rebooted."},
  {id: "man:one-step-ahead", name: "One Step Ahead", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (rolled superiority die) to Initiative.", rules: "When you roll initiative and you are not surprised, expend a superiority die and add the number rolled to your Initiative check."},
  {id: "man:feinting-attack", name: "Feinting Attack", group: "maneuvers", kind: "maneuver", preview: "Advantage on your next attack roll against the feinted target this turn.", rules: "Bonus action: you have advantage on your next attack roll against the chosen target within 5 ft this turn, adding superiority die to damage on hit."},
  {id: "man:parry", name: "Parry", group: "maneuvers", kind: "maneuver", preview: "Reduce next incoming melee attack damage by {effectValue} (superiority die + maneuver modifier).", rules: "Reaction when damaged by a melee attack: reduce the damage by the superiority die roll + your maneuver ability modifier."},
  {id: "man:self-preservation", name: "Self-Preservation", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (rolled superiority die) to your saving throw against an effect you can see.", rules: "Reaction when making a saving throw against an effect you can see: add the rolled superiority die to the result."},
  {id: "man:firewall", name: "Firewall", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (rolled superiority die) to a saving throw against a tech power.", rules: "Reaction when you or an ally within 60 ft make a saving throw against a tech power: add the rolled superiority die to the save."},
  {id: "man:one-with-the-force", name: "One with the Force", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (rolled superiority die) to a Constitution saving throw to maintain Force concentration.", rules: "Once per turn on a Constitution saving throw to maintain concentration on a force power: add the rolled superiority die."},
  {id: "man:heads-up", name: "Heads Up", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (ally superiority die) to your saving throw.", rules: "An ally used Heads Up to add their rolled superiority die to your saving throw."},
  {id: "man:targeted-strike", name: "Targeted Strike", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (ally superiority die) to your next attack roll and damage roll.", rules: "An ally used Targeted Strike to add their rolled superiority die to your attack roll and damage roll."},
  {id: "man:assist", name: "Assist", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (rolled superiority die) to Wisdom (Medicine) checks.", rules: "When you make a Medicine check, expend a superiority die and add it to the roll."},
  {id: "man:conceal", name: "Conceal", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (rolled superiority die) to Dexterity (Stealth) checks.", rules: "When you make a Stealth check, expend a superiority die and add it to the roll."},
  {id: "man:deceive", name: "Deceive", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (rolled superiority die) to Charisma (Deception) checks.", rules: "When you make a Deception check, expend a superiority die and add it to the roll."},
  {id: "man:empathize", name: "Empathize", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (rolled superiority die) to Wisdom (Insight) checks.", rules: "When you make an Insight check, expend a superiority die and add it to the roll."},
  {id: "man:flex", name: "Flex", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (rolled superiority die) to Strength (Athletics) checks.", rules: "When you make an Athletics check, expend a superiority die and add it to the roll."},
  {id: "man:flourish", name: "Flourish", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (rolled superiority die) to Dexterity (Sleight of Hand) checks.", rules: "When you make a Sleight of Hand check, expend a superiority die and add it to the roll."},
  {id: "man:handle-animal", name: "Handle Animal", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (rolled superiority die) to Wisdom (Animal Handling) checks.", rules: "When you make an Animal Handling check, expend a superiority die and add it to the roll."},
  {id: "man:investigate", name: "Investigate", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (rolled superiority die) to Intelligence (Investigation) checks.", rules: "When you make an Investigation check, expend a superiority die and add it to the roll."},
  {id: "man:naturalize", name: "Naturalize", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (rolled superiority die) to Intelligence (Nature) checks.", rules: "When you make a Nature check, expend a superiority die and add it to the roll."},
  {id: "man:perceive", name: "Perceive", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (rolled superiority die) to Wisdom (Perception) checks.", rules: "When you make a Perception check, expend a superiority die and add it to the roll."},
  {id: "man:perform", name: "Perform", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (rolled superiority die) to Charisma (Performance) checks.", rules: "When you make a Performance check, expend a superiority die and add it to the roll."},
  {id: "man:persuade", name: "Persuade", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (rolled superiority die) to Charisma (Persuasion) checks.", rules: "When you make a Persuasion check, expend a superiority die and add it to the roll."},
  {id: "man:pilot", name: "Pilot", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (rolled superiority die) to Intelligence (Piloting) checks.", rules: "When you make a Piloting check, expend a superiority die and add it to the roll."},
  {id: "man:program", name: "Program", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (rolled superiority die) to Intelligence (Technology) checks.", rules: "When you make a Technology check, expend a superiority die and add it to the roll."},
  {id: "man:study", name: "Study", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (rolled superiority die) to Intelligence (Lore) checks.", rules: "When you make a Lore check, expend a superiority die and add it to the roll."},
  {id: "man:survive", name: "Survive", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (rolled superiority die) to Wisdom (Survival) checks.", rules: "When you make a Survival check, expend a superiority die and add it to the roll."},
  {id: "man:threaten", name: "Threaten", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (rolled superiority die) to Charisma (Intimidation) checks.", rules: "When you make an Intimidation check, expend a superiority die and add it to the roll."},
  {id: "man:tumble", name: "Tumble", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (rolled superiority die) to Dexterity (Acrobatics) checks.", rules: "When you make an Acrobatics check, expend a superiority die and add it to the roll."},
  {id: "man:assess-the-situation", name: "Assess the Situation", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (rolled superiority die) to Perception or Investigation checks.", rules: "Bonus action: make a Wisdom (Perception) or Intelligence (Investigation) check adding the rolled superiority die."},
  {id: "man:wild-senses", name: "Wild Senses", group: "maneuvers", kind: "maneuver", preview: "{effectValueSigned} (rolled superiority die) to Perception or Survival checks.", rules: "Add the rolled superiority die to a Wisdom (Perception) or Wisdom (Survival) check with your companion."},
  {id: "man:wrestle-and-drag", name: "Wrestle and Drag", group: "maneuvers", kind: "maneuver", durationSpec: {anchor: "endOfOwnTurn"}, preview: "Drag a grappled creature at full speed (not halved) until end of turn.", rules: "Until the end of your turn, you can drag a grappled creature with you without your speed being halved."}
];

const combatOptionEffects = [
  {id: "opt:blindfighting-doubled", name: "Blindfighting: Doubled", group: "classStates", kind: "state", durationSpec: {anchor: "startOfOwnNextTurn"}, preview: "Blindfighting Style: Blindsight range doubled until start of your next turn.", rules: "You used your bonus action to double the range of your blindsight until the start of your next turn."},
  {id: "opt:equilibrium-mark", name: "Equilibrium Mark", group: "classStates", kind: "state", durationSpec: {anchor: "endOfOwnNextTurn"}, preview: "Equilibrium Style: +{halfDexMod} AC and Dexterity saves against marked target.", rules: "While wearing light or no armor and not wielding a shield, you gain a bonus to AC and Dexterity saving throws against effects the marked target controls equal to half your Dexterity modifier (minimum +1)."},
  {id: "opt:defense-mark", name: "Defense Mark", group: "classStates", kind: "state", durationSpec: {anchor: "endOfOwnNextTurn"}, preview: "Defense Style: reduce damage from marked target by {halfStrConMod} (floor 1 damage).", rules: "While wearing medium or heavy armor with which you are proficient, damage dealt to you by the marked target is reduced by half your Strength or Constitution modifier (minimum 1, floor 1 damage)."},
  {id: "opt:sharpshooter-mark", name: "Sharpshooter Mark", group: "classStates", kind: "state", durationSpec: {anchor: "startOfOwnNextTurn"}, preview: "Sharpshooter Style: marked visible target >30 ft provokes a ranged blaster opportunity attack if it moves 5+ ft before start of next turn.", rules: "You marked a visible target greater than 30 feet from you. If that target moves at least 5 feet before the start of your next turn, it provokes an opportunity attack from you, and you can make a ranged weapon attack with a blaster weapon for that opportunity attack."},
  {id: "opt:secured-shield", name: "Secured: Light Shield", group: "classStates", kind: "state", durationSpec: {anchor: "startOfOwnNextTurn"}, preview: "Secured Style: treating fixed weapon as a light shield (+1 AC; cannot attack with it).", rules: "Until the start of your next turn, you treat your fixed weapon as a light shield (+1 AC) and cannot make attacks with it."},
  {id: "opt:dual-wield-ac", name: "Dual Wield AC", group: "classStates", kind: "state", durationSpec: {anchor: "startOfOwnNextTurn"}, preview: "Dual Wield Mastery: +1 AC per forgone Two-Weapon Fighting attack until next turn.", rules: "For each Two-Weapon Fighting attack you forgo, gain +1 AC until the start of your next turn."},
  {id: "opt:defensive-stance", name: "Sentinel Defensive Stance", group: "classStates", kind: "state", durationSpec: {anchor: "startOfOwnNextTurn"}, preview: "Sentinel Mastery: {prof} special opportunity attack reactions until start of next turn.", rules: "While in your defensive stance, you have a number of special reactions equal to your proficiency bonus that you can only use to make opportunity attacks."},
  {id: "opt:trakata-distracted", name: "Trakata Form (Distracted)", group: "maneuvers", kind: "state", preview: "Debuff: disadvantage on your next attack roll against the Trakata user.", rules: "A creature flourished its lightsaber with Trakata Form; you have disadvantage on the next attack roll you make against it."},
  {id: "opt:duelist-mastery-ac", name: "Duelist Mastery (+prof AC)", displayName: "Duelist Mastery (+{prof} AC)", group: "classStates", kind: "state", durationSpec: {anchor: "onUse"}, preview: "Duelist Mastery: +{prof} AC against one melee attack.", rules: "Reaction while wielding a one-handed weapon: add your proficiency bonus to your AC against one melee attack."},
  {id: "opt:secured-mastery-ac", name: "Secured Mastery (+prof AC)", displayName: "Secured Mastery (+{prof} AC)", group: "classStates", kind: "state", durationSpec: {anchor: "startOfOwnNextTurn"}, preview: "Secured Mastery: +{prof} AC against one attack (forgo fixed weapon attack).", rules: "Forgo an attack with a fixed weapon to add your proficiency bonus to your AC against one attack."},
  {id: "opt:blade-focus-parry", name: "Blade Focus: Parry", group: "classStates", kind: "state", durationSpec: {anchor: "startOfOwnNextTurn"}, preview: "Blade Focus: +1 AC per forgone attack until the start of your next turn.", rules: "When you take the Attack action while wielding a proficient blade weapon, forgo one or more attacks to gain +1 AC per forgone attack until the start of your next turn."},
  {id: "opt:polearm-focus-choke-up", name: "Polearm Focus: Choke Up", group: "classStates", kind: "state", durationSpec: {anchor: "startOfOwnNextTurn"}, preview: "Polearm Focus: +5 ft reach until the start of your next turn.", rules: "When you take the Attack action while wielding a proficient polearm weapon, forgo one attack to increase your reach by 5 feet until the start of your next turn."}
];

const effectCatalog = [
  ...knownConditions.map(name => ({
    id: "cond:" + name.toLowerCase(),
    name,
    group: "conditions",
    kind: "condition",
    preview: (SW5E_CONDITIONS[name] || "").split("\n")[0].replace(/^- /, ""),
    rules: SW5E_CONDITIONS[name] || ""
  })),
  ...classCombatStates,
  ...combatOptionEffects,
  ...ongoingManeuverEffects,
  ...ongoingPowerEffects,
  ...damageTypes.filter(t => t !== "true").map(type => ({
    id: "res:" + type,
    name: type[0].toUpperCase() + type.slice(1) + " resistance",
    group: "resistances",
    kind: "resistance",
    damageType: type,
    preview: "Half damage from " + type + " damage sources.",
    rules: "You have resistance to " + type + " damage from this active effect."
  })),
  ...knownConditions.filter(c => c !== "Invisible").map(cond => ({
    id: "imm:" + cond.toLowerCase(),
    name: "Immune to " + cond,
    group: "immunities",
    kind: "immunity",
    immuneTo: cond,
    preview: "Suppresses the " + cond + " condition while active.",
    rules: "While this effect is active, you are immune to the " + cond + " condition."
  }))
];

const effectCatalogByName = new Map(effectCatalog.map(item => [item.name.toLowerCase(), item]));
function resolveEffectCatalogDef(name, sourceKind = "") {
  const key = String(name || "").trim().toLowerCase();
  if (!key) return null;
  const kindNorm = String(sourceKind || "").trim().toLowerCase();
  if (kindNorm) {
    const exact = effectCatalog.find(item => item.name.toLowerCase() === key && String(item.kind || "").toLowerCase() === kindNorm);
    if (exact) return exact;
  }
  return effectCatalogByName.get(key) || effectCatalog.find(item => item.name.toLowerCase() === key) || null;
}
function refreshConditionCatalogs() {
  if (ongoingPowerEffects.length > 0 || typeof SW5E_POWERS === "undefined" || !Array.isArray(SW5E_POWERS) || !SW5E_POWERS.length) return;
  const built = _buildOngoingPowerEffects();
  const seenIds = new Set(effectCatalog.map(x => x.id));
  for (const item of built) {
    ongoingPowerEffects.push(item);
    if (!seenIds.has(item.id)) {
      effectCatalog.push(item);
      seenIds.add(item.id);
    }
    const k = item.name.toLowerCase();
    if (!effectCatalogByName.has(k)) {
      effectCatalogByName.set(k, item);
    }
  }
}
const effectGroupLabels = {
  conditions: "Conditions",
  classStates: "Class, style & species states",
  maneuvers: "Maneuver buffs & debuffs",
  powers: "Ongoing powers",
  resistances: "Damage resistances",
  immunities: "Condition immunities"
};

const recognizedCondition = text => knownConditions.find(name => name.toLowerCase() === String(text).toLowerCase());

function resolveEffectTurnMeta(name, extra = {}) {
  const hasExplicitDur = Boolean(extra && extra.durationSpec && typeof extra.durationSpec === "object" && extra.durationSpec.anchor);
  const hasExplicitTrig = Boolean(extra && Array.isArray(extra.turnTriggers) && extra.turnTriggers.length);
  if (hasExplicitDur && hasExplicitTrig) {
    return { durationSpec: extra.durationSpec, turnTriggers: extra.turnTriggers };
  }
  const key = typeof normalizeName === "function" ? normalizeName(name) : String(name || "").trim().toLowerCase();
  if (!key) return {};
  const candidates = [];
  if (typeof SW5E_CONDITION_DEFS !== "undefined" && Array.isArray(SW5E_CONDITION_DEFS)) {
    const cd = SW5E_CONDITION_DEFS.find(d => (typeof normalizeName === "function" ? normalizeName(d.name) : String(d.name || "").toLowerCase()) === key);
    if (cd) candidates.push(cd);
  }
  if (typeof classCombatStates !== "undefined" && Array.isArray(classCombatStates)) {
    const cs = classCombatStates.find(d => (typeof normalizeName === "function" ? normalizeName(d.name) : String(d.name || "").toLowerCase()) === key);
    if (cs) candidates.push(cs);
  }
  if (typeof combatOptionEffects !== "undefined" && Array.isArray(combatOptionEffects)) {
    const coe = combatOptionEffects.find(d => (typeof normalizeName === "function" ? normalizeName(d.name) : String(d.name || "").toLowerCase()) === key);
    if (coe) candidates.push(coe);
  }
  if (typeof ongoingManeuverEffects !== "undefined" && Array.isArray(ongoingManeuverEffects)) {
    const ome = ongoingManeuverEffects.find(d => (typeof normalizeName === "function" ? normalizeName(d.name) : String(d.name || "").toLowerCase()) === key);
    if (ome) candidates.push(ome);
  }
  if (typeof powerRule === "function") { const r = powerRule(name); if (r) candidates.push(r); }
  { const r = maneuverRule(name); if (r) candidates.push(r); }
  { const r = lightsaberFormRule(name); if (r) candidates.push(r); }
  { const r = fightingStyleRule(name); if (r) candidates.push(r); }
  { const r = fightingMasteryRule(name); if (r) candidates.push(r); }
  if (typeof classOptionRule === "function") { const r = classOptionRule(name); if (r) candidates.push(r); }
  if (typeof featRule === "function") { const r = featRule(name); if (r) candidates.push(r); }
  let durationSpec = hasExplicitDur ? extra.durationSpec : null;
  let turnTriggers = hasExplicitTrig ? extra.turnTriggers : null;
  for (const rec of candidates) {
    if (!durationSpec && rec?.durationSpec?.anchor) durationSpec = rec.durationSpec;
    if (!turnTriggers && Array.isArray(rec?.turnTriggers) && rec.turnTriggers.length) turnTriggers = rec.turnTriggers;
    if (durationSpec && turnTriggers) break;
  }
  const out = {};
  if (durationSpec) out.durationSpec = durationSpec;
  if (Array.isArray(turnTriggers) && turnTriggers.length) out.turnTriggers = turnTriggers;
  return out;
}

function conditionEntry(name, value, context, extra = {}) {
  const out = { name, value, context, ...extra };
  if (out.dieSize !== undefined) {
    const normDie = normalizeConsumableDieSize(out.dieSize);
    if (normDie) out.dieSize = normDie;
    else delete out.dieSize;
  }
  if (out.chosenDomain !== undefined) {
    const normDom = normalizeConsumableRollDomain(out.chosenDomain);
    if (normDom) out.chosenDomain = normDom;
    else delete out.chosenDomain;
  }
  const meta = resolveEffectTurnMeta(name, out);
  if (!out.durationSpec && meta.durationSpec) out.durationSpec = meta.durationSpec;
  if ((!Array.isArray(out.turnTriggers) || !out.turnTriggers.length) && meta.turnTriggers?.length) {
    out.turnTriggers = meta.turnTriggers;
  }
  return out;
}

let _inUDS = 0;
function actorUsesDeathSaves(profile, session = null, opts = null) {
  if (
    !profile ||
    !profile.isStatblock ||
    profile.isCompanion === true ||
    profile.usesDeathSaves === true ||
    profile.statblock?.usesDeathSaves === true
  ) {
    return true;
  }
  if (opts && "h" in opts) return Boolean(opts.h);
  if (!_inUDS && typeof resolveDefenseEffects === "function") {
    _inUDS = 1;
    try {
      return Boolean((resolveDefenseEffects(profile, session)?.combatTraits || []).some(c => c?.kind === "usesDeathSaves"));
    } finally {
      _inUDS = 0;
    }
  }
  return Boolean(
    profile.statblock &&
    [profile.statblock.effects, ...(profile.statblock.traits || []).map(t => t?.effects)].some(
      list => Array.isArray(list) && list.some(e => e?.type === "combatTrait" && e.kind === "usesDeathSaves")
    )
  );
}

function conditionState(session, profile = null) {
  if (typeof _cachedFor === "function") return _cachedFor("conditionState", profile, session, () => _conditionStateUncached(session, profile));
  return _conditionStateUncached(session, profile);
}
function _conditionStateUncached(session, profile = null) {
  session = session || {};
  const entries = session.effects || [];
  const immunities = new Set();
  const resistances = new Set();
  const removedResistances = new Set();
  const prof = profile || (typeof app !== "undefined" ? app?.character?.profile : null);
  if (prof && typeof passiveFeatureProfile === "function") {
    const passive = passiveFeatureProfile(prof, session);
    for (const im of passive.immunities) immunities.add(im);
  }
  for (const entry of entries) {
    const def = resolveEffectCatalogDef(entry.name, entry.source?.kind);
    if (def?.kind === "immunity") immunities.add(def.immuneTo);
    if (def?.kind === "resistance") resistances.add(def.damageType);
    const p = entry.source?.kind === "maneuver" ? null : powerRule(entry.name);
    if (p?.effects && !(p.effects.charges?.perTurn && entry.surgeActive === false) && !(entry.targetScope === "allies" && !entry.casterCombatantId)) {
      for (const im of p.effects.immunities || []) immunities.add(im);
      for (const r of p.effects.resistances || []) resistances.add(r);
      if ((p.effects.choiceKind === "energyDamageType" || p.effects.choiceKind === "absorbEnergyDamageType" || p.effects.choiceKind === "disperseDamageType") && entry.choice) {
        const dt = String(entry.choice).toLowerCase();
        const isCasterDebuff = Boolean(p.effects.targetDebuff && entry.fromConcentration);
        if (p.effects.removesChosenResistance) {
          if (!isCasterDebuff) removedResistances.add(dt);
        } else if (!isCasterDebuff) {
          resistances.add(dt);
        }
      }
    }
  }
  for (const dt of removedResistances) resistances.delete(dt);

  const immLower = new Set([...immunities].map(x => String(x || "").toLowerCase()));
  const suppressedConditions = new Set();
  const suppressedLower = new Set();
  let maxIgnoredSlowed = 0;
  if (typeof resolveDefenseEffects === "function") {
    const defEffCond = resolveDefenseEffects(prof, session);
    for (const ci of defEffCond.conditionImmunities || []) {
      if (ci.mode === "advantage") continue;
      const cName = String(ci.condition || "");
      if (cName) { immunities.add(cName); immLower.add(cName.toLowerCase()); }
    }
    for (const cr of defEffCond.conditionRules || []) {
      if (!cr) continue;
      const appliesToSelf = !cr.targetScope || cr.targetScope === "self" || cr.targetScope === "selfOrAllies" || cr.targetScope === "selfAndAllies";
      if (!appliesToSelf) continue;
      const cList = Array.isArray(cr.conditions) ? cr.conditions : (Array.isArray(cr.condition) ? cr.condition : (cr.condition ? [cr.condition] : []));
      if (cr.mode === "suppress") {
        for (const cName of cList) {
          const clean = String(cName || "").trim();
          if (clean) { suppressedConditions.add(clean); suppressedLower.add(clean.toLowerCase()); }
        }
      } else if (cr.mode === "ignore" && Number.isFinite(cr.maxLevel) && cr.maxLevel > 0) {
        for (const cName of cList) {
          if (String(cName || "").trim().toLowerCase() === "slowed") {
            maxIgnoredSlowed = Math.max(maxIgnoredSlowed, Number(cr.maxLevel));
          }
        }
      }
    }
  }
  const isImmuneCond = name => immunities.has(name) || immLower.has(String(name || "").toLowerCase());
  const isSuppressedCond = name => suppressedLower.has("all") || suppressedLower.has(String(name || "").toLowerCase());
  const activeEntries = entries.filter(entry => !isImmuneCond(entry.name) && !isSuppressedCond(entry.name));
  const powerConditions = new Set();
  let powerSlowed = 0;
  let powerSpeedZero = false;
  let powerNoReactions = false;
  let powerNoHealing = false;
  let powerIncomingAdv = false;
  let powerIncomingDisadv = false;
  let ignoreExhaustion = false;
  let powerExhaustion = 0;
  let powerSuppressInvisible = false;

  for (const entry of activeEntries) {
    const p = entry.source?.kind === "maneuver" ? null : powerRule(entry.name);
    const eff = p?.effects;
    if (!eff || (eff.charges?.perTurn && entry.surgeActive === false)) continue;
    if (eff.targetDebuff && entry.fromConcentration) continue;
    if (entry.targetScope === "allies" && !entry.casterCombatantId) continue;
    for (const cond of eff.appliesConditions || []) {
      if (!isImmuneCond(cond) && !isSuppressedCond(cond)) powerConditions.add(cond);
    }
    if (eff.choiceKind === "blindOrDeafen" && entry.choice && !isImmuneCond(entry.choice) && !isSuppressedCond(entry.choice)) {
      powerConditions.add(entry.choice);
    }
    if (eff.slowedLevels) powerSlowed += eff.slowedLevels;
    if (eff.speedZero) powerSpeedZero = true;
    if (eff.noReactions) powerNoReactions = true;
    if (eff.noHealing) powerNoHealing = true;
    if (eff.incomingAdvantage) powerIncomingAdv = true;
    if (eff.incomingDisadvantage) powerIncomingDisadv = true;
    if (eff.ignoreExhaustion) ignoreExhaustion = true;
    if (eff.exhaustionLevels) powerExhaustion += eff.exhaustionLevels;
    if (eff.suppressInvisible) powerSuppressInvisible = true;
  }
  if (isImmuneCond("Exhaustion") || isSuppressedCond("Exhaustion")) ignoreExhaustion = true;
  let hasNoZeroHpUnconscious = false;
  let hasUsesDeathSavesTrait = false;
  if (typeof resolveDefenseEffects === "function") {
    const def = resolveDefenseEffects(prof, session);
    const combatTraits = def.combatTraits || [];
    if (
      !ignoreExhaustion &&
      def.conditionImmunities.some(ci => ci.mode !== "advantage" && String(ci.condition || "").toLowerCase() === "exhaustion")
    ) {
      ignoreExhaustion = true;
    }
    hasNoZeroHpUnconscious = combatTraits.some(x => x.kind === "noZeroHpUnconscious");
    hasUsesDeathSavesTrait = combatTraits.some(x => x.kind === "usesDeathSaves");
  }
  const has = name => activeEntries.some(e => normalizeName(e.name) === normalizeName(name)) || powerConditions.has(name);
  const sum = (name, max) => Math.min(
    max,
    activeEntries
      .filter(e => normalizeName(e.name) === normalizeName(name))
      .reduce((acc, e) => acc + (Number(e.value ?? e.level) || 1), 0)
  );
  const context = name => activeEntries.some(e => e.name === name && e.context);
  const controlPain = has("Control Pain") || hasNoZeroHpUnconscious;
  const rawExhaustion = session.exhaustion || 0;
  const exhaustion = ignoreExhaustion ? 0 : Math.min(5, rawExhaustion + powerExhaustion);
  const usesDeathSaves = actorUsesDeathSaves(prof, session, { h: hasUsesDeathSavesTrait });
  const knockedOut = Boolean(session.knockedOut) && session.hp === 0;
  const dead =
    (!ignoreExhaustion && rawExhaustion >= 6) ||
    (!controlPain && usesDeathSaves && (session.death?.failures || 0) >= 3) ||
    (!controlPain && !usesDeathSaves && session.hp === 0 && !knockedOut);
  const unconscious = (!controlPain && session.hp === 0 && (usesDeathSaves || knockedOut)) || has("Unconscious");
  const stunned = has("Stunned");
  const petrified = has("Petrified");
  const paralyzed = has("Paralyzed");
  const blinded = has("Blinded") && (powerConditions.has("Blinded") || activeEntries.some(entry => entry.name === "Blinded" && !entry.context));
  const invisibleSuppressed = powerSuppressInvisible || has("World on Fire");
  const invisible = !invisibleSuppressed && ((has("Invisible") && (powerConditions.has("Invisible") || activeEntries.some(entry => entry.name === "Invisible" && !entry.context))) || has("Empty Body"));
  const incapacitated = dead || unconscious || stunned || petrified || paralyzed || has("Incapacitated");
  const prone = unconscious || has("Prone");
  const grappled = has("Grappled");
  const charmed = has("Charmed");
  const restrained = has("Restrained");
  const ignited = has("Ignited")
    ? Math.max(1, ...activeEntries.filter(e => normalizeName(e.name) === "ignited").map(e => Number(e.value ?? e.level) || 1))
    : 0;
  if (petrified) {
    resistances.add("all");
    immunities.add("poison");
    immunities.add("Poisoned");
    immunities.add("Diseased");
  }
  const speedZeroSources = [
    unconscious && "Unconscious",
    stunned && "Stunned",
    petrified && "Petrified",
    paralyzed && "Paralyzed",
    grappled && "Grappled",
    powerSpeedZero && "Active power"
  ].filter(Boolean);
  const speedZero = speedZeroSources.length > 0;
  const rawSlowed = restrained || exhaustion >= 5 ? 4 : Math.min(4, sum("Slowed", 4) + powerSlowed + Number(exhaustion >= 2));
  const slowed = (maxIgnoredSlowed > 0 && rawSlowed > 0 && rawSlowed <= maxIgnoredSlowed) ? 0 : rawSlowed;
  const dodging = has("Dodging") && !incapacitated && !speedZero && slowed < 4;
  const operativeLevel = prof
    ? (typeof classLevelOf === "function" ? classLevelOf(prof, "Operative") : (normalizeName(prof.className) === "operative" ? (prof.level || 1) : 0))
    : 0;
  const elusiveSuppresses = !incapacitated && operativeLevel >= 18;
  const _noIncAdvTraits = (prof && typeof resolveDefenseEffects === "function")
    ? (resolveDefenseEffects(prof, session).combatTraits || []).filter(ct => ct.kind === "noIncomingAdvantage")
    : [];
  const noIncomingAdvantageActive = _noIncAdvTraits.length > 0;
  const incomingAdvantageSources = (elusiveSuppresses || noIncomingAdvantageActive) ? [] : [
    blinded && "Blinded",
    unconscious && "Unconscious",
    stunned && "Stunned",
    petrified && "Petrified",
    paralyzed && "Paralyzed",
    restrained && "Restrained",
    powerIncomingAdv && "Active power",
    activeEntries.some(e => normalizeName(e.name) === "distracting blow") && "Distracting Blow"
  ].filter(Boolean);
  const incomingDisadvantageSources = [
    invisible && "Invisible",
    dodging && "Dodging",
    has("Hidden") && "Hidden",
    has("Guarded") && "Guarded",
    powerIncomingDisadv && "Active power"
  ].filter(Boolean);
  return {
    dead, unconscious, incapacitated, prone, petrified, paralyzed, stunned, dodging, controlPain,
    usesDeathSaves, knockedOut,
    charmed, grappled, ignited,
    poisoned: has("Poisoned") && !petrified,
    diseased: has("Diseased") && !petrified,
    blinded, sightBlocked: has("Blinded"), deafened: has("Deafened"),
    invisible, hidden: has("Hidden"), frightened: context("Frightened") || powerConditions.has("Frightened"),
    restrained, shocked: has("Shocked"), weakened: has("Weakened"),
    noReactions: (has("Shocked") && !(prof && typeof resolveDefenseEffects === "function" && resolveDefenseEffects(prof, session).combatTraits.some(ct => ct.kind === "shockedReactionChoice"))) || powerNoReactions || activeEntries.some(e => normalizeName(e.name) === "befogging ichor" || normalizeName(e.name) === "imbalanced shield"),
    noHealing: powerNoHealing || activeEntries.some(e => normalizeName(e.name) === "neuroblock"),
    ignoreExhaustion,
    immunities,
    suppressedConditions: [...suppressedConditions],
    resistances: [...resistances],
    automaticSaveFailure: unconscious || stunned || petrified || paralyzed,
    speedZero,
    speedZeroSources,
    slowed,
    corroded: Math.max(0, sum("Corroded", 3) - (prof && typeof characterTraits === "function" ? (characterTraits(prof, session).corrodedIgnore || 0) : 0)),
    exhaustion,
    incomingAdvantage: incomingAdvantageSources.length > 0,
    incomingAdvantageSources,
    elusiveActive: elusiveSuppresses,
    noIncomingAdvantageActive,
    noIncomingAdvantageTraits: _noIncAdvTraits,
    incomingDisadvantage: incomingDisadvantageSources.length > 0,
    incomingDisadvantageSources,
    nearbyCritical: unconscious || paralyzed
  };
}
function effectiveModifier(profile, session, ability, conditions) {
  const scores = effectiveScores(profile, session);
  const mod = modifier(scores[ability]);
  return conditions.weakened && mod > 0 ? Math.floor(mod / 2) : mod;
}

function hitPointMaximum(profile, session) {
  const base = baseMaxHP(profile, session);
  const manualHpMod = Number(session?.statModifiers?.hpMax) || 0;
  const adjusted = Math.max(1, base + manualHpMod);
  const c = conditionState(session, profile);
  return c.exhaustion >= 4 ? Math.max(1, Math.floor(adjusted / 2)) : adjusted;
}

function movementSpeed(base, conditions, slowedStep = null) {
  if (conditions.speedZero || conditions.slowed === 4) return 0;
  if (slowedStep && conditions.slowed > 0) {
    return Math.max(0, base - conditions.slowed * slowedStep);
  }
  return Math.max(0, base - [0, 15, 25, 30][conditions.slowed]);
}

function dedupeSources(list) {
  const out = [];
  const seen = new Set();
  for (const raw of (list || [])) {
    const s = String(raw || "").trim();
    if (!s) continue;
    const k = s.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(s);
  }
  return out;
}

function checkMode(profile, session, ability, skill, armor) {
  const c = conditionState(session, profile);
  const traits = characterTraits(profile, session);
  const effMods = activeEffectModifiers(profile, session);
  const advSources = [];
  if (session.rage && ability === "Strength") advSources.push("Rage");
  // Varactyl's Instinct DEX check advantage is collected via effect-engine conditionalCheckMod
  if (effMods.abilityCheckAdv?.has(ability)) advSources.push("Active power");
  const skillEff = resolveSkillEffects(profile, session, skill, ability, c);
  if (skillEff) {
    for (const s of skillEff.advantage) {
      if (session.rage && ability === "Strength" && normalizeName(s) === "berserker") continue;
      advSources.push(s);
    }
  }
  const disSources = [
    c.exhaustion > 0 && "Exhaustion",
    c.poisoned && "Poisoned",
    c.frightened && "Frightened",
    effMods.allCheckDisadv && (effMods.allCheckDisadvSources?.join(", ") || "Active power"),
    effMods.abilityCheckDisadv?.has(ability) && "Active power",
    armor?.nonproficient && ["Strength", "Dexterity"].includes(ability) && "Armor proficiency",
    ...(skillEff ? skillEff.disadvantage : [])
  ].filter(Boolean);
  if (["Strength", "Dexterity", "Constitution"].includes(ability)) {
    const carry = carryingStats(profile, session);
    if (carry.hasDisadvantage) disSources.push(carry.overloaded ? "Overloaded" : carry.overCapacity ? "Over carrying capacity" : "Heavily encumbered");
  }
  const localSkillCond = [
    ...(skillEff && Array.isArray(skillEff.localConditional) ? skillEff.localConditional : (skillEff ? skillEff.conditional : []))
  ].filter(Boolean);
  const abCheckBonus = Number(effMods.abilityCheckBonuses?.[ability]) || 0;
  const fullSkillCond = [
    c.sightBlocked && "Checks requiring sight automatically fail",
    c.deafened && "Checks requiring hearing automatically fail",
    classLevelOf(profile, "Berserker") >= 18 && ability === "Strength" && ("Indomitable Might: minimum total " + (effectiveScores(profile, session).Strength || 10)),
    abCheckBonus > 0 && ("Enhancement Injection: " + signed(abCheckBonus) + " to " + ability + " checks while temporary HP lasts"),
    ...(skillEff ? skillEff.conditional : [])
  ].filter(Boolean);
  return {
    advantage: dedupeSources(advSources).join(", "),
    disadvantage: dedupeSources(disSources).join(", "),
    bonus: abCheckBonus,
    automatic: c.incapacitated && ["Strength", "Dexterity", "Constitution"].includes(ability),
    conditional: fullSkillCond.join(". "),
    badgeConditional: localSkillCond.join(". ")
  };
}

function saveMode(profile, session, ability, armor) {
  const c = conditionState(session, profile);
  const traits = characterTraits(profile, session);
  const effMods = activeEffectModifiers(profile, session);
  const advSources = [];
  const sp = speciesRecord(profile?.species);
  if (ability === "Strength" && session?.rage) advSources.push("Rage");
  // Acklay's Instinct CON save advantage is collected via effect-engine saveMod
  if (ability === "Dexterity" && c.dodging) advSources.push("Dodging");
  if (effMods.allSaveAdv) advSources.push("Active power");
  const saveEff = resolveSaveEffects(profile, session, ability);
  if (saveEff) {
    for (const s of saveEff.advantage) {
      if (session.rage && ability === "Strength" && normalizeName(s) === "berserker") continue;
      advSources.push(s);
    }
  }
  const disSources = [
    ability === "Dexterity" && effMods.dexSaveDisadv && (effMods.dexSaveDisadvSources?.join(", ") || "Active power"),
    effMods.abilitySaveDisadv?.has(ability) && (effMods.abilitySaveDisadvSources?.[ability]?.join(", ") || "Active power"),
    c.exhaustion >= 3 && "Exhaustion",
    c.restrained && ability === "Dexterity" && "Restrained",
    armor?.nonproficient && ["Strength", "Dexterity"].includes(ability) && "Armor proficiency",
    ...(saveEff ? saveEff.disadvantage : [])
  ].filter(Boolean);
  const condParts = [...(saveEff ? saveEff.conditional : [])];
  const localCondParts = [...(saveEff && Array.isArray(saveEff.localConditional) ? saveEff.localConditional : (saveEff ? saveEff.conditional : []))];
  const pushLocal = msg => { condParts.push(msg); localCondParts.push(msg); };
  const hasCond = re => condParts.some(p => re.test(p));
  if (ability === "Dexterity" && traits.dangerSense && !c.sightBlocked && !c.deafened && !c.incapacitated && !hasCond(/effects you can see|danger sense/i)) {
    pushLocal("Danger Sense grants advantage against effects you can see.");
  }
  const _shSaveBonus = Number(armor?.shieldBonus ?? armor?.formulaParts?.shieldBonus ?? 0) || 0;
  if (ability === "Dexterity" && traits.shieldBonusToDexSaves && _shSaveBonus > 0 && !c.incapacitated && !hasCond(/shield mastery/i)) {
    pushLocal("Shield Mastery: +" + _shSaveBonus + " shield bonus to Dexterity saves vs powers and harmful effects.");
  }
  if (ability === "Dexterity" && armor?.shieldAnchored && armor?.anchorCoverAC > 0) {
    pushLocal("Anchored shield cover: +" + armor.anchorCoverAC + " to Dexterity saving throws.");
  }
  const hasEvasionLvl = typeof classLevelOf === "function"
    ? (classLevelOf(profile, "Operative") >= 7 || classLevelOf(profile, "Monk") >= 7)
    : ((traits.isMonk || traits.isOperative) && (profile.level || 1) >= 7);
  if (ability === "Dexterity" && hasEvasionLvl && !hasCond(/evasion/i)) {
    pushLocal("Evasion: take 0 damage on success, half damage on failure.");
  }
  const ownedClassOptKeys = new Set((Array.isArray(session?.classOptions) ? session.classOptions : []).map(n => normalizeName(typeof n === "string" ? n : n?.name)));
  for (const eff of (session?.effects || [])) {
    if (!eff?.name || eff.targetScope === "allies") continue;
    const effKey = normalizeName(eff.name);
    if (ownedClassOptKeys.has(effKey)) continue;
    const stateDef = classCombatStates.find(d => d.saveConditional && normalizeName(d.name) === effKey);
    if (!stateDef) continue;
    const sc = stateDef.saveConditional;
    if (sc.abilities !== "all" && (!Array.isArray(sc.abilities) || !sc.abilities.includes(ability))) continue;
    if (condParts.some(p => normalizeName(p).includes(effKey))) continue;
    if (sc.local) pushLocal(sc.text);
    else condParts.push(sc.text);
  }
  const dedupedCond = dedupeSources(condParts);
  const conditional = dedupedCond.join(" ");
  const narrowRibbonRe = /addiction|substance|\baging\b|death saving throws|unenhanced exhaustion|extreme (?:cold|heat)/i;
  const badgeConditional = dedupeSources(localCondParts).filter(s => !narrowRibbonRe.test(s)).join(" ");
  if (["Strength", "Dexterity", "Constitution"].includes(ability)) {
    const carry = carryingStats(profile, session);
    if (carry.hasDisadvantage) disSources.push(carry.overloaded ? "Overloaded" : carry.overCapacity ? "Over carrying capacity" : "Heavily encumbered");
  }
  if (saveEff?.noDisadvantage) disSources.length = 0;
  return {
    advantage: dedupeSources(advSources).join(", "),
    disadvantage: dedupeSources(disSources).join(", "),
    noDisadvantage: Boolean(saveEff?.noDisadvantage),
    conditional,
    badgeConditional,
    concentrationBonus: saveEff?.concentrationBonus || 0,
    concentrationRollFloor: saveEff?.concentrationRollFloor || 0,
    rollFloor: saveEff?.rollFloor || 0,
    rollFloorSource: saveEff?.rollFloorSource || "",
    automatic: c.automaticSaveFailure && ["Strength", "Dexterity"].includes(ability)
  };
}

const CONSUMABLE_ROLL_BONUS_DOMAINS = Object.freeze(["attack", "check", "save", "initiative"]);
const CONSUMABLE_ROLL_BONUS_DIE_SIZES = Object.freeze(["d4", "d6", "d8", "d10", "d12"]);
let _consumableRollBonusCatalogCache = null;

function normalizeConsumableDieSize(raw, fallback = "") {
  if (raw === null || raw === undefined || raw === "") return fallback;
  if (typeof raw === "number" && Number.isFinite(raw)) {
    const n = Math.trunc(raw);
    if (n === 4 || n === 6 || n === 8 || n === 10 || n === 12) return "d" + n;
    if (fallback === "ceil") {
      for (const sz of [4, 6, 8, 10, 12]) {
        if (n <= sz) return "d" + sz;
      }
      return "d12";
    }
    return fallback;
  }
  const s = String(raw).trim().toLowerCase().replace(/^[+\u2212-]\s*/, "");
  const m = s.match(/^(?:1\s*)?d(4|6|8|10|12)$/);
  if (m) return "d" + m[1];
  const mNum = s.match(/^(4|6|8|10|12)$/);
  if (mNum) return "d" + mNum[1];
  return fallback;
}

function normalizeConsumableRollDomain(raw) {
  const s = String(raw || "").trim().toLowerCase();
  return CONSUMABLE_ROLL_BONUS_DOMAINS.includes(s) ? s : "";
}

function _cloneCrbValue(val) {
  if (val === null || val === undefined || typeof val !== "object") return val;
  if (Array.isArray(val)) return val.map(_cloneCrbValue);
  const out = {};
  for (const [k, v] of Object.entries(val)) out[k] = _cloneCrbValue(v);
  return out;
}

function _scanNodeForConsumableRollBonus(node, owner, ownerKind, isPower, outByKey, outList) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const item of node) _scanNodeForConsumableRollBonus(item, owner, ownerKind, isPower, outByKey, outList);
    return;
  }
  if (node.consumableRollBonus && typeof node.consumableRollBonus === "object" && !Array.isArray(node.consumableRollBonus)) {
    const crb = node.consumableRollBonus;
    const effectName = String(crb.effectName || node.name || node.title || owner?.name || "").trim();
    const key = normalizeName(effectName);
    if (key) {
      const rec = {
        ...crb,
        effectName,
        ownerName: String(owner?.name || "").trim(),
        ownerKind,
        isPower: Boolean(isPower || crb.endsPowerOnUse === true),
        durationSpec: node.durationSpec || owner?.durationSpec || crb.durationSpec || null,
        castScaling: node.castScaling || owner?.effects?.castScaling || null,
        levelTiers: []
      };
      const existing = outByKey.get(key);
      if (!existing) {
        if (rec.die && normalizeConsumableDieSize(rec.die)) {
          rec.levelTiers.push(normalizeConsumableDieSize(rec.die));
        }
        outByKey.set(key, rec);
        outList.push(rec);
      } else {
        const tierDie = rec.die ? normalizeConsumableDieSize(rec.die) : "";
        if (tierDie && !existing.levelTiers.includes(tierDie)) {
          existing.levelTiers.push(tierDie);
        }
        if (!existing.durationSpec && rec.durationSpec) existing.durationSpec = rec.durationSpec;
        if (!existing.castScaling && rec.castScaling) existing.castScaling = rec.castScaling;
        if (!existing.condition && rec.condition) existing.condition = rec.condition;
        if (!existing.noEffectOnCreatureTypes && rec.noEffectOnCreatureTypes) {
          existing.noEffectOnCreatureTypes = rec.noEffectOnCreatureTypes.slice();
        }
      }
    }
  }
  for (const k of ["effects", "activeEffects", "features", "traits", "actions", "bonusActions", "reactions"]) {
    if (Array.isArray(node[k])) {
      _scanNodeForConsumableRollBonus(node[k], owner, ownerKind, isPower, outByKey, outList);
    }
  }
}

function getConsumableRollBonusCatalogSpecs(opts = {}) {
  if (_consumableRollBonusCatalogCache && !opts?.invalidate) {
    return _consumableRollBonusCatalogCache;
  }
  const byKey = new Map();
  const list = [];
  const sources = [
    ["class", typeof SW5E_CLASSES !== "undefined" ? SW5E_CLASSES : [], false],
    ["classOption", typeof SW5E_CLASS_OPTIONS !== "undefined" ? SW5E_CLASS_OPTIONS : [], false],
    ["archetype", typeof SW5E_ARCHETYPES !== "undefined" ? SW5E_ARCHETYPES : [], false],
    ["power", typeof SW5E_POWERS !== "undefined" ? SW5E_POWERS : [], true],
    ["feat", typeof SW5E_FEATS !== "undefined" ? SW5E_FEATS : [], false],
    ["species", typeof SW5E_SPECIES !== "undefined" ? SW5E_SPECIES : [], false],
    ["background", typeof SW5E_BACKGROUNDS !== "undefined" ? SW5E_BACKGROUNDS : [], false],
    ["maneuver", typeof SW5E_MANEUVERS !== "undefined" ? SW5E_MANEUVERS : [], false]
  ];
  for (const [ownerKind, arr, isPower] of sources) {
    if (!Array.isArray(arr)) continue;
    for (const owner of arr) {
      _scanNodeForConsumableRollBonus(owner, owner, ownerKind, isPower, byKey, list);
    }
  }
  _consumableRollBonusCatalogCache = { byKey, list };
  return _consumableRollBonusCatalogCache;
}

function resolveConsumableRollBonusSpec(entryOrName, opts = {}) {
  if (entryOrName && typeof entryOrName === "object" && entryOrName.consumableRollBonus && typeof entryOrName.consumableRollBonus === "object") {
    const crb = entryOrName.consumableRollBonus;
    const effectName = String(crb.effectName || entryOrName.name || "").trim();
    return {
      ...crb,
      effectName,
      isPower: Boolean(entryOrName.source?.kind === "power" || entryOrName.fromConcentration || crb.endsPowerOnUse === true),
      durationSpec: entryOrName.durationSpec || crb.durationSpec || null,
      castScaling: entryOrName.castScaling || null,
      levelTiers: Array.isArray(crb.levelTiers) ? crb.levelTiers.slice() : []
    };
  }
  const rawName = typeof entryOrName === "string" ? entryOrName : String(entryOrName?.name || "").trim();
  const key = normalizeName(rawName);
  if (!key) return null;
  const reg = getConsumableRollBonusCatalogSpecs(opts);
  const direct = reg.byKey.get(key);
  if (direct) return direct;
  const foundByOwner = reg.list.find(s => s.ownerName && normalizeName(s.ownerName) === key);
  return foundByOwner || null;
}

function _actorCreatureTypesForConsumableBonus(profile, session) {
  const types = new Set();
  if (!profile || typeof profile !== "object") return types;
  const sbType = String(profile.statblock?.type || profile.type || "").toLowerCase();
  if (sbType) {
    if (sbType.includes("droid")) types.add("droid");
    if (sbType.includes("construct") || sbType.includes("turret")) types.add("construct");
  }
  const speciesLow = String(profile.species || "").toLowerCase();
  if (speciesLow.includes("droid")) types.add("droid");
  if (speciesLow.includes("construct")) types.add("construct");
  const bio = resolveDefenseEffects(profile, session)?.biologyRules || [];
  for (const b of bio) {
    const k = String(b?.kind || "").toLowerCase();
    if (k === "droid" || k === "construct") types.add(k);
  }
  if (typeof isDroidOrConstruct === "function" && isDroidOrConstruct(profile)) {
    if (!types.has("construct")) types.add("droid");
  }
  return types;
}

function _resolveConsumableBonusDieSize(spec, entry, profile) {
  if (!spec || spec.die === undefined) return "";
  const explicitDie = normalizeConsumableDieSize(entry?.dieSize);
  if (explicitDie) return explicitDie;
  const hasMultiTiers = Array.isArray(spec.levelTiers) && spec.levelTiers.length > 1;
  const specDie = normalizeConsumableDieSize(spec.die);
  if (specDie && !hasMultiTiers) return specDie;
  if (typeof spec.die === "string" && /^\{[a-zA-Z][a-zA-Z0-9]*\}$/.test(spec.die) && spec.castScaling) {
    const tokenKey = spec.die.slice(1, -1);
    const castLvl = Number(entry?.castLevel) || 0;
    const scaleProf = Number(entry?.casterLevel) > 0
      ? { ...(profile || {}), level: Number(entry.casterLevel) }
      : (profile || null);
    const scaled = resolveCastScalingValues(spec.castScaling, castLvl, scaleProf);
    if (scaled && scaled[tokenKey]) {
      const normScaled = normalizeConsumableDieSize(scaled[tokenKey]);
      if (normScaled) return normScaled;
    }
  }
  if (entry?.value !== undefined && entry?.value !== null && Number.isFinite(Number(entry.value))) {
    const valNum = Number(entry.value);
    if (!hasMultiTiers || valNum > 1) {
      const legacyDie = normalizeConsumableDieSize(valNum, "ceil");
      if (legacyDie) return legacyDie;
    }
  }
  if (specDie) return specDie;
  const fd = conditionFields[spec.effectName];
  if (fd && typeof fd === "object" && !Array.isArray(fd) && fd.defaultDie) {
    return normalizeConsumableDieSize(fd.defaultDie, "d4");
  }
  return "d4";
}

function _resolveConsumableBonusFlat(spec, entry) {
  if (!spec || spec.flat === undefined) return 0;
  const valNum = Number(entry?.value);
  if (Number.isFinite(valNum) && valNum > 0) return Math.trunc(valNum);
  const specFlat = String(spec.flat).trim();
  if (/^[+-]?\d+$/.test(specFlat)) return Math.trunc(Number(specFlat));
  return Math.max(1, Number.isFinite(valNum) ? Math.trunc(valNum) : 1);
}

function formatConsumableRollBonusDetail(entry, opts = {}) {
  if (!entry || typeof entry !== "object") return "";
  const spec = opts.spec || resolveConsumableRollBonusSpec(entry);
  if (!spec) return "";
  const hasDie = spec.die !== undefined || Boolean(normalizeConsumableDieSize(entry.dieSize));
  const domSuffix = (spec.domainChosenOnGrant && entry.chosenDomain) ? " \u00b7 " + entry.chosenDomain : "";
  if (hasDie) {
    const dieSize = _resolveConsumableBonusDieSize(spec, entry, opts.profile || null) || "d4";
    const dieFormula = "1" + dieSize;
    const fmt = formatToHitDisplay(0, [dieFormula]);
    return fmt + domSuffix;
  }
  const flatVal = _resolveConsumableBonusFlat(spec, entry);
  const flatFmt = formatToHitDisplay(flatVal);
  return flatFmt + (spec.endsEffectOnUse ? " to 1 roll" : "") + domSuffix;
}

function resolveConsumableRollBonuses(profile, session, ctx = {}, opts = {}) {
  const effects = Array.isArray(session?.effects) ? session.effects : [];
  const reqDomain = normalizeConsumableRollDomain(ctx?.domain || "");
  const actorTypes = _actorCreatureTypesForConsumableBonus(profile, session);
  const extraTargetTypes = Array.isArray(ctx?.targetCreatureTypes) ? ctx.targetCreatureTypes : [];
  for (const t of extraTargetTypes) {
    const tl = String(t || "").trim().toLowerCase();
    if (tl) actorTypes.add(tl);
  }
  const all = [];
  const eligible = [];
  const ineligible = [];
  const seenEligibleKeys = new Set();

  for (let i = 0; i < effects.length; i++) {
    const entry = effects[i];
    if (!entry || typeof entry !== "object" || !entry.name) continue;
    const spec = resolveConsumableRollBonusSpec(entry, opts);
    if (!spec) continue;
    const effectKey = normalizeName(spec.effectName || entry.name);
    const domains = Array.isArray(spec.rollDomains) ? spec.rollDomains.map(normalizeConsumableRollDomain).filter(Boolean) : [];
    const chosenDomain = normalizeConsumableRollDomain(entry.chosenDomain || "");
    const hasDie = spec.die !== undefined;
    const dieSize = hasDie ? _resolveConsumableBonusDieSize(spec, entry, profile) : "";
    const dieFormula = dieSize ? ("1" + dieSize) : "";
    const flatBonus = !hasDie ? _resolveConsumableBonusFlat(spec, entry) : 0;
    const bonusDisplay = hasDie ? formatToHitDisplay(0, [dieFormula]) : formatToHitDisplay(flatBonus);

    let reason = "";
    if (reqDomain && !domains.includes(reqDomain)) {
      reason = "domain-mismatch";
    } else if (spec.domainChosenOnGrant && chosenDomain && reqDomain) {
      const domainMatch = chosenDomain === reqDomain || (chosenDomain === "check" && reqDomain === "initiative");
      if (!domainMatch) reason = "chosen-domain-mismatch";
    }
    if (!reason && Array.isArray(spec.noEffectOnCreatureTypes) && spec.noEffectOnCreatureTypes.length) {
      const excludedHit = spec.noEffectOnCreatureTypes.find(t => actorTypes.has(String(t || "").toLowerCase()));
      if (excludedHit) reason = "creature-type-excluded:" + excludedHit;
    }
    if (!reason && spec.maxPerCreature === 1 && seenEligibleKeys.has(effectKey)) {
      reason = "duplicate-max-per-creature";
    }

    const item = {
      id: entry.id || (effectKey + ":" + i),
      effectIndex: i,
      effectName: String(entry.name || spec.effectName),
      specEffectName: String(spec.effectName || entry.name),
      effectKey,
      label: String(entry.name || spec.effectName),
      dieSize,
      dieFormula,
      flatBonus,
      attackBonusDice: dieFormula ? [dieFormula] : [],
      bonusDisplay,
      rollDomains: domains,
      chosenDomain,
      domainChosenOnGrant: Boolean(spec.domainChosenOnGrant),
      afterRollBeforeOutcome: Boolean(spec.afterRollBeforeOutcome),
      condition: String(spec.condition || ""),
      consumeOnUse: spec.consumeOnUse !== false,
      maxPerCreature: Number(spec.maxPerCreature) || 1,
      endsPowerOnUse: Boolean(spec.endsPowerOnUse),
      endsEffectOnUse: Boolean(spec.endsEffectOnUse),
      restLimitedPerTarget: String(spec.restLimitedPerTarget || ""),
      noEffectOnCreatureTypes: Array.isArray(spec.noEffectOnCreatureTypes) ? spec.noEffectOnCreatureTypes.slice() : [],
      fromConcentration: Boolean(entry.fromConcentration),
      isPower: Boolean(spec.isPower || entry.source?.kind === "power"),
      source: entry.source || null,
      ineligibleReason: reason
    };
    all.push(item);
    if (!reason) {
      seenEligibleKeys.add(effectKey);
      eligible.push(item);
    } else {
      ineligible.push(item);
    }
  }
  return { eligible, ineligible, all };
}

function computeSelectedConsumableRollBonuses(selectedItems) {
  const list = Array.isArray(selectedItems) ? selectedItems : [];
  let flatBonus = 0;
  const bonusDice = [];
  const labels = [];
  for (const it of list) {
    if (!it || typeof it !== "object") continue;
    if (it.dieFormula) bonusDice.push(it.dieFormula);
    else if (Number.isFinite(Number(it.flatBonus)) && Number(it.flatBonus) !== 0) {
      flatBonus += Math.trunc(Number(it.flatBonus));
    }
    if (it.effectName || it.label) {
      labels.push((it.effectName || it.label) + (it.bonusDisplay ? " (" + it.bonusDisplay + ")" : ""));
    }
  }
  return {
    flatBonus,
    bonusDice,
    summaryLabel: labels.join(", ")
  };
}

function applyConsumableRollBonusEffectPure(session, specOrName, opts = {}) {
  if (!session || typeof session !== "object") return { applied: false, replacedEntries: [], entry: null };
  const spec = typeof specOrName === "object" && specOrName?.consumableRollBonus
    ? resolveConsumableRollBonusSpec(specOrName, opts)
    : resolveConsumableRollBonusSpec(specOrName, opts);
  const name = String(opts.name || spec?.effectName || (typeof specOrName === "string" ? specOrName : specOrName?.name || "")).trim();
  if (!name) return { applied: false, replacedEntries: [], entry: null };
  const key = normalizeName(spec?.effectName || name);
  if (!Array.isArray(session.effects)) session.effects = [];
  const replacedEntries = [];
  const maxOne = !spec || spec.maxPerCreature === 1;
  if (maxOne) {
    const existingIdx = session.effects.findIndex(ef => {
      if (!ef || !ef.name) return false;
      const efSpec = resolveConsumableRollBonusSpec(ef, opts);
      const efKey = normalizeName(efSpec?.effectName || ef.name);
      return efKey === key;
    });
    if (existingIdx >= 0) {
      if (opts.replace === false) {
        return { applied: false, reason: "already-active", replacedEntries: [], entry: session.effects[existingIdx] };
      }
      const next = [];
      for (const ef of session.effects) {
        const efSpec = ef && ef.name ? resolveConsumableRollBonusSpec(ef, opts) : null;
        const efKey = normalizeName(efSpec?.effectName || ef?.name || "");
        if (efKey === key) replacedEntries.push(_cloneCrbValue(ef));
        else next.push(ef);
      }
      session.effects = next;
    }
  }
  const extra = { ...(opts.extra || {}) };
  if (spec?.die !== undefined) {
    const isDynamicScaled = typeof spec.die === "string" && /^\{/.test(spec.die) && Boolean(spec.castScaling);
    if (opts.dieSize) {
      extra.dieSize = normalizeConsumableDieSize(opts.dieSize, "d4");
    } else if (!isDynamicScaled) {
      extra.dieSize = normalizeConsumableDieSize(spec.die, "d4");
    }
  }
  if (opts.chosenDomain !== undefined) {
    const normDom = normalizeConsumableRollDomain(opts.chosenDomain);
    if (normDom) extra.chosenDomain = normDom;
  }
  if (opts.durationSpec) extra.durationSpec = _cloneCrbValue(opts.durationSpec);
  else if (spec?.durationSpec && !extra.durationSpec) extra.durationSpec = _cloneCrbValue(spec.durationSpec);
  if (opts.source) extra.source = _cloneCrbValue(opts.source);
  if (opts.casterLevel !== undefined) extra.casterLevel = Number(opts.casterLevel) || 1;
  if (opts.castLevel !== undefined) extra.castLevel = Number(opts.castLevel) || 0;
  if (opts.fromConcentration !== undefined) extra.fromConcentration = Boolean(opts.fromConcentration);
  const val = spec?.die !== undefined ? 1 : Math.max(1, Math.trunc(Number(opts.value) || 1));
  const entry = conditionEntry(name, val, Boolean(opts.context), extra);
  session.effects.push(entry);
  return { applied: true, replacedEntries, entry };
}

function consumeConsumableRollBonusesPure(session, itemsOrIds, opts = {}) {
  const emptyReceipt = {
    removedEffects: [],
    prevConcentration: String(session?.concentration || ""),
    prevConcentration2: Object.prototype.hasOwnProperty.call(session || {}, "concentration2") ? String(session.concentration2 || "") : undefined,
    prevEndedInnateConcentrations: Array.isArray(session?.endedInnateConcentrations) ? session.endedInnateConcentrations.slice() : null,
    prevDeployables: Array.isArray(session?.deployables) ? _cloneCrbValue(session.deployables) : null,
    endedConcentrations: []
  };
  if (!session || typeof session !== "object" || !Array.isArray(session.effects)) {
    return { ok: false, consumedCount: 0, receipt: emptyReceipt, summary: "" };
  }
  const rawList = Array.isArray(itemsOrIds) ? itemsOrIds : (itemsOrIds ? [itemsOrIds] : []);
  if (!rawList.length) return { ok: true, consumedCount: 0, receipt: emptyReceipt, summary: "" };

  const targetIndices = new Set();
  const matchedMeta = [];
  for (const ref of rawList) {
    if (!ref) continue;
    let idx = -1;
    let metaSpec = null;
    if (typeof ref === "object") {
      if (Number.isInteger(ref.effectIndex) && ref.effectIndex >= 0 && ref.effectIndex < session.effects.length) {
        idx = ref.effectIndex;
      } else {
        const refKey = normalizeName(ref.effectName || ref.name || "");
        idx = session.effects.findIndex((ef, i) => !targetIndices.has(i) && ef && normalizeName(ef.name) === refKey);
      }
      metaSpec = ref;
    } else {
      const refStr = String(ref).trim();
      idx = session.effects.findIndex((ef, i) => !targetIndices.has(i) && ef && (ef.id === refStr || normalizeName(ef.name) === normalizeName(refStr)));
    }
    if (idx < 0 || targetIndices.has(idx)) continue;
    const ef = session.effects[idx];
    const spec = resolveConsumableRollBonusSpec(ef, opts) || metaSpec;
    if (spec && spec.consumeOnUse === false) continue;
    targetIndices.add(idx);
    matchedMeta.push({ index: idx, entry: ef, spec });
  }

  if (!targetIndices.size) return { ok: true, consumedCount: 0, receipt: emptyReceipt, summary: "" };

  const receipt = {
    ...emptyReceipt,
    removedEffects: matchedMeta
      .sort((a, b) => a.index - b.index)
      .map(m => ({ index: m.index, entry: _cloneCrbValue(m.entry) })),
    endedConcentrations: []
  };

  session.effects = session.effects.filter((_, idx) => !targetIndices.has(idx));

  const concEndKeys = new Set();
  for (const m of matchedMeta) {
    if (!m.spec?.endsPowerOnUse) continue;
    const pName = String(m.spec.specEffectName || m.spec.effectName || m.entry.name || "").trim();
    const pKey = normalizeName(pName);
    if (!pKey || concEndKeys.has(pKey)) continue;
    const isConc1 = Boolean(session.concentration && normalizeName(session.concentration) === pKey);
    const isConc2 = Boolean(session.concentration2 && normalizeName(session.concentration2) === pKey);
    if (isConc1 || isConc2) {
      concEndKeys.add(pKey);
      const endRes = endConcentration(session, pName, { reason: "end", profile: opts.profile || null });
      receipt.endedConcentrations.push({ powerName: pName, result: endRes });
    }
  }

  const names = matchedMeta.map(m => String(m.entry?.name || m.spec?.effectName || "").trim()).filter(Boolean);
  return {
    ok: true,
    consumedCount: receipt.removedEffects.length,
    receipt,
    summary: names.join(", ")
  };
}

function refundConsumableRollBonusesPure(session, receipt, opts = {}) {
  if (!session || typeof session !== "object" || !receipt || typeof receipt !== "object") {
    return { ok: false, restoredCount: 0 };
  }
  if (!Array.isArray(session.effects)) session.effects = [];
  if (Array.isArray(receipt.endedConcentrations) && receipt.endedConcentrations.length) {
    session.concentration = String(receipt.prevConcentration || "");
    if (receipt.prevConcentration2 !== undefined) {
      session.concentration2 = String(receipt.prevConcentration2 || "");
    }
    if (receipt.prevEndedInnateConcentrations === null) {
      delete session.endedInnateConcentrations;
    } else if (Array.isArray(receipt.prevEndedInnateConcentrations)) {
      session.endedInnateConcentrations = receipt.prevEndedInnateConcentrations.slice();
    }
    if (Array.isArray(receipt.prevDeployables)) {
      session.deployables = _cloneCrbValue(receipt.prevDeployables);
    }
  }
  const toRestore = Array.isArray(receipt.removedEffects)
    ? [...receipt.removedEffects].sort((a, b) => a.index - b.index)
    : [];
  let restoredCount = 0;
  for (const rec of toRestore) {
    if (!rec || !rec.entry) continue;
    const key = normalizeName(rec.entry.name || "");
    const alreadyPresent = session.effects.some(ef => ef && ef.id && rec.entry.id ? ef.id === rec.entry.id : (ef && normalizeName(ef.name) === key && (rec.entry.dieSize ? ef.dieSize === rec.entry.dieSize : ef.value === rec.entry.value)));
    if (alreadyPresent) continue;
    const insertAt = Math.min(Math.max(0, Number(rec.index) || 0), session.effects.length);
    session.effects.splice(insertAt, 0, _cloneCrbValue(rec.entry));
    restoredCount++;
  }
  return { ok: true, restoredCount };
}


