const abilities = ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"];
const skills = {
 Acrobatics: "Dexterity", "Animal Handling": "Wisdom", Athletics: "Strength",
 Deception: "Charisma", Insight: "Wisdom", Intimidation: "Charisma",
 Investigation: "Intelligence", Lore: "Intelligence", Medicine: "Wisdom", Nature: "Intelligence",
 Perception: "Wisdom", Performance: "Charisma", Persuasion: "Charisma", Piloting: "Intelligence",
 "Sleight of Hand": "Dexterity", Stealth: "Dexterity", Survival: "Wisdom", Technology: "Intelligence"
};
const SKILL_METADATA = Object.freeze({
 Acrobatics: Object.freeze({
 name: "Acrobatics",
 ability: "Dexterity",
 summary: "Balance on tricky surfaces, stay upright, and perform acrobatic stunts.",
 source: "Player's Handbook",
 chapter: "Chapter 7: Using Ability Scores",
 sourcebookId: "phb:7:using-ability-scores:dexterity",
 rules: "Your Dexterity (Acrobatics) check covers your attempt to stay on your feet in a tricky situation, such as when you're trying to run across a sheet of ice, balance on a tightrope, or stay upright on a rocking spaceship's deck. The GM might also call for a Dexterity (Acrobatics) check to see if you can perform acrobatic stunts, including dives, rolls, somersaults, and flips."
 }),
 "Animal Handling": Object.freeze({
 name: "Animal Handling",
 ability: "Wisdom",
 summary: "Calm domesticated animals, read their intentions, and control mounts.",
 source: "Player's Handbook",
 chapter: "Chapter 7: Using Ability Scores",
 sourcebookId: "phb:7:using-ability-scores:wisdom",
 rules: "When there is any question whether you can calm down a domesticated animal, keep a mount from getting spooked, or intuit an animal's intentions, the GM might call for a Wisdom (Animal Handling) check. You also make a Wisdom (Animal Handling) check to control your mount when you attempt a risky maneuver."
 }),
 Athletics: Object.freeze({
 name: "Athletics",
 ability: "Strength",
 summary: "Climb, jump, swim, and handle strenuous physical exertion.",
 source: "Player's Handbook",
 chapter: "Chapter 7: Using Ability Scores",
 sourcebookId: "phb:7:using-ability-scores:strength",
 rules: "Your Strength (Athletics) check covers difficult situations you encounter while climbing, jumping, or swimming. Examples include the following activities:\n- You attempt to climb a sheer or slippery cliff, avoid hazards while scaling a wall, or cling to a surface while something is trying to knock you off.\n- You try to jump an unusually long distance or pull off a stunt midjump.\n- You struggle to swim or stay afloat in treacherous currents, storm-tossed waves, or areas of thick seaweed. Or another creature tries to push or pull you underwater or otherwise interfere with your swimming."
 }),
 Deception: Object.freeze({
 name: "Deception",
 ability: "Charisma",
 summary: "Hide the truth verbally or through actions, fast-talk, and disguise intent.",
 source: "Player's Handbook",
 chapter: "Chapter 7: Using Ability Scores",
 sourcebookId: "phb:7:using-ability-scores:charisma",
 rules: "Your Charisma (Deception) check determines whether you can convincingly hide the truth, either verbally or through your actions. This deception can encompass everything from misleading others through ambiguity to telling outright lies. Typical situations include trying to fast-talk a guard, con a merchant, earn money through gambling, pass yourself off in a disguise, dull someone's suspicions with false assurances, or maintain a straight face while telling a blatant lie."
 }),
 Insight: Object.freeze({
 name: "Insight",
 ability: "Wisdom",
 summary: "Determine a creature's true intentions from body language and speech.",
 source: "Player's Handbook",
 chapter: "Chapter 7: Using Ability Scores",
 sourcebookId: "phb:7:using-ability-scores:wisdom",
 rules: "Your Wisdom (Insight) check decides whether you can determine the true intentions of a creature, such as when searching out a lie or predicting someone's next move. Doing so involves gleaning clues from body language, speech habits, and changes in mannerisms."
 }),
 Intimidation: Object.freeze({
 name: "Intimidation",
 ability: "Charisma",
 summary: "Influence others through overt threats, hostility, or physical coercion.",
 source: "Player's Handbook",
 chapter: "Chapter 7: Using Ability Scores",
 sourcebookId: "phb:7:using-ability-scores:charisma",
 rules: "When you attempt to influence someone through overt threats, hostile actions, and physical violence, the GM might ask you to make a Charisma (Intimidation) check. Examples include trying to pry information out of a prisoner, convincing street thugs to back down from a confrontation, or using the edge of a broken bottle to convince a sneering vizier to reconsider a decision."
 }),
 Investigation: Object.freeze({
 name: "Investigation",
 ability: "Intelligence",
 summary: "Look for clues, make deductions, and uncover hidden details.",
 source: "Player's Handbook",
 chapter: "Chapter 7: Using Ability Scores",
 sourcebookId: "phb:7:using-ability-scores:intelligence",
 rules: "When you look around for clues and make deductions based on those clues, you make an Intelligence (Investigation) check. You might deduce the location of a hidden object, discern from the appearance of a wound what kind of weapon dealt it, or determine the weakest point in a tunnel that could cause it to collapse. Poring through ancient materials in search of a hidden fragment of knowledge might also call for an Intelligence (Investigation) check."
 }),
 Lore: Object.freeze({
 name: "Lore",
 ability: "Intelligence",
 summary: "Recall knowledge about the Force, artifacts, history, and religions.",
 source: "Player's Handbook",
 chapter: "Chapter 7: Using Ability Scores",
 sourcebookId: "phb:7:using-ability-scores:intelligence",
 rules: "Your Intelligence (Lore) check measures your ability to recall information about the Force, artifacts, histories, and religions."
 }),
 Medicine: Object.freeze({
 name: "Medicine",
 ability: "Wisdom",
 summary: "Stabilize a dying companion or diagnose an illness or injury.",
 source: "Player's Handbook",
 chapter: "Chapter 7: Using Ability Scores",
 sourcebookId: "phb:7:using-ability-scores:wisdom",
 rules: "A Wisdom (Medicine) check lets you try to stabilize a dying companion or diagnose an illness."
 }),
 Nature: Object.freeze({
 name: "Nature",
 ability: "Intelligence",
 summary: "Recall lore about terrain, plants, animals, weather, and natural cycles.",
 source: "Player's Handbook",
 chapter: "Chapter 7: Using Ability Scores",
 sourcebookId: "phb:7:using-ability-scores:intelligence",
 rules: "Your Intelligence (Nature) check measures your ability to recall lore about terrain, plants and animals, the weather, and natural cycles."
 }),
 Perception: Object.freeze({
 name: "Perception",
 ability: "Wisdom",
 summary: "Spot, hear, or detect hidden creatures, objects, and surroundings.",
 source: "Player's Handbook",
 chapter: "Chapter 7: Using Ability Scores",
 sourcebookId: "phb:7:using-ability-scores:wisdom",
 rules: "Your Wisdom (Perception) check lets you spot, hear, or otherwise detect the presence of something. It measures your general awareness of your surroundings and the keenness of your senses. For example, you might try to hear a conversation through a closed door, eavesdrop under an open window, or hear monsters moving stealthily in the forest. Or you might try to spot things that are obscured or easy to miss, whether they are raiders lying in ambush on a road, thugs hiding in the shadows of an alley, or light under a closed secret door."
 }),
 Performance: Object.freeze({
 name: "Performance",
 ability: "Charisma",
 summary: "Delight an audience with music, dance, acting, or storytelling.",
 source: "Player's Handbook",
 chapter: "Chapter 7: Using Ability Scores",
 sourcebookId: "phb:7:using-ability-scores:charisma",
 rules: "Your Charisma (Performance) check determines how well you can delight an audience with music, dance, acting, storytelling, or some other form of entertainment."
 }),
 Persuasion: Object.freeze({
 name: "Persuasion",
 ability: "Charisma",
 summary: "Influence others in good faith using tact, social graces, and etiquette.",
 source: "Player's Handbook",
 chapter: "Chapter 7: Using Ability Scores",
 sourcebookId: "phb:7:using-ability-scores:charisma",
 rules: "When you attempt to influence someone or a group of people with tact, social graces, or good nature, the GM might ask you to make a Charisma (Persuasion) check. Typically, you use persuasion when acting in good faith, to foster friendships, make cordial requests, or exhibit proper etiquette. Examples of persuading others include convincing a chamberlain to let your party see the ruler, negotiating peace between warring tribes, or inspiring a crowd of townsfolk."
 }),
 Piloting: Object.freeze({
 name: "Piloting",
 ability: "Intelligence",
 summary: "Control vehicles, aircraft, and spaceships in maneuvers or dogfights.",
 source: "Player's Handbook",
 chapter: "Chapter 7: Using Ability Scores",
 sourcebookId: "phb:7:using-ability-scores:intelligence",
 rules: "Your Intelligence (Piloting) check measures your ability to control vehicles, aircraft, and spaceships. Piloting governs your ability to maneuver through tight spaces and debris fields or dogfight with enemy craft."
 }),
 "Sleight of Hand": Object.freeze({
 name: "Sleight of Hand",
 ability: "Dexterity",
 summary: "Perform manual trickery, conceal objects, or pick pockets.",
 source: "Player's Handbook",
 chapter: "Chapter 7: Using Ability Scores",
 sourcebookId: "phb:7:using-ability-scores:dexterity",
 rules: "Whenever you attempt an act of legerdemain or manual trickery, such as planting something on someone else or concealing an object on your person, make a Dexterity (Sleight of Hand) check. The GM might also call for a Dexterity (Sleight of Hand) check to determine whether you can lift a wallet off another person or slip something out of another person's pocket."
 }),
 Stealth: Object.freeze({
 name: "Stealth",
 ability: "Dexterity",
 summary: "Conceal yourself from enemies, slink past guards, and move unseen.",
 source: "Player's Handbook",
 chapter: "Chapter 7: Using Ability Scores",
 sourcebookId: "phb:7:using-ability-scores:dexterity",
 rules: "Make a Dexterity (Stealth) check when you attempt to conceal yourself from enemies, slink past guards, slip away without being noticed, or sneak up on someone without being seen or heard."
 }),
 Survival: Object.freeze({
 name: "Survival",
 ability: "Wisdom",
 summary: "Follow tracks, hunt, navigate harsh terrain, and avoid natural hazards.",
 source: "Player's Handbook",
 chapter: "Chapter 7: Using Ability Scores",
 sourcebookId: "phb:7:using-ability-scores:wisdom",
 rules: "The GM might ask you to make a Wisdom (Survival) check to follow tracks, hunt wild game, guide your group through frozen wastelands, identify signs that rancors live nearby, predict the weather, or avoid quicksand and other natural hazards."
 }),
 Technology: Object.freeze({
 name: "Technology",
 ability: "Intelligence",
 summary: "Recall info on droids, ships, and computers; interface or stabilize droids.",
 source: "Player's Handbook",
 chapter: "Chapter 7: Using Ability Scores",
 sourcebookId: "phb:7:using-ability-scores:intelligence",
 rules: "Your Intelligence (Technology) checks measure your ability to recall information about droids, vehicles, spaceships, aircraft, and computers, as well as your ability to interface with them. Technology can also be used to stabilize a droid or construct."
 })
});
function skillMetadata(skillName) {
 const target = normalizeName(skillName);
 if (!target) return null;
 const key = Object.keys(SKILL_METADATA).find(k => normalizeName(k) === target);
 return key ? SKILL_METADATA[key] : null;
}
function skillRuleEntry(skillName) {
 const meta = skillMetadata(skillName);
 if (!meta) return null;
 return {
 name: meta.name,
 ability: meta.ability,
 summary: meta.summary,
 source: meta.source,
 chapter: meta.chapter,
 sourcebookId: meta.sourcebookId,
 rules: meta.rules
 };
}
function skillSummaryLine(skillName, { includeAbility = true } = {}) {
 const meta = skillMetadata(skillName);
 if (!meta) return "";
 return includeAbility ? (meta.ability + " · " + meta.summary) : meta.summary;
}
const damageTypes = ["acid", "cold", "energy", "fire", "force", "ion", "kinetic", "lightning", "necrotic", "poison", "psychic", "sonic", "true"];
const categoryLabels = {
 AlcoholicBeverage: "Alcoholic Beverage",
 DataRecordingAndStorage: "Data Recording & Storage",
 GamingSet: "Gaming Set",
 LifeSupport: "Life Support",
 MusicalInstrument: "Musical Instrument",
 WeaponOrArmorAccessory: "Weapon or Armor Accessory"
};
const formatCategory = raw => categoryLabels[raw] || raw || "";
const _normalizeNameCache = new Map();
const normalizeName = name => {
 if (typeof name === "string") {
 const cached = _normalizeNameCache.get(name);
 if (cached !== undefined) return cached;
 const norm = (name.includes("’") ? name.replaceAll("’", "'") : name).trim().toLowerCase();
 if (_normalizeNameCache.size < 32768) _normalizeNameCache.set(name, norm);
 return norm;
 }
 return String(name || "").replaceAll("’", "'").trim().toLowerCase();
};
const _normalizeSearchPhrase = value => normalizeName(value).replace(/\s+/g, " ");
function librarySearchRelevanceTier(name, query) {
 const q = _normalizeSearchPhrase(query);
 if (!q) return 4;
 const n = _normalizeSearchPhrase(name);
 if (!n) return 4;
 if (n === q) return 0;
 if (n.startsWith(q)) return 1;
 let idx = n.indexOf(q);
 while (idx !== -1) {
 if (idx === 0 || /[^a-z0-9]/.test(n[idx - 1])) return 2;
 idx = n.indexOf(q, idx + 1);
 }
 if (n.includes(q)) return 3;
 if (q.includes(" ")) {
 const tokens = q.split(" ").filter(Boolean);
 if (tokens.length > 1 && tokens.every(tok => n.includes(tok))) return 3;
 }
 return 4;
}
function rankLibrarySearchMatches(rows, query, opts = null) {
 const list = Array.isArray(rows) ? rows.slice() : [];
 if (list.length <= 1) return list;
 const o = opts && typeof opts === "object" ? opts : {};
 const getName = typeof o.getName === "function"
 ? o.getName
 : (row => {
 if (!row || typeof row !== "object") return String(row || "");
 if (row.item && typeof row.item === "object" && row.item.name != null) return String(row.item.name);
 if (row.p && typeof row.p === "object" && row.p.name != null) return String(row.p.name);
 if (row.entry && typeof row.entry === "object" && row.entry.name != null) return String(row.entry.name);
 return String(row.name || "");
 });
 const defaultAlpha = (a, b) => getName(a).localeCompare(getName(b));
 const tieBreaker = typeof o.tieBreaker === "function" ? o.tieBreaker : defaultAlpha;
 const primaryGroup = typeof o.primaryGroup === "function" ? o.primaryGroup : null;
 const q = _normalizeSearchPhrase(query);
 if (!q) {
 return list.sort((a, b) => (primaryGroup ? primaryGroup(a, b) : 0) || tieBreaker(a, b));
 }
 const decorated = list.map((row, index) => ({
 row,
 index,
 tier: librarySearchRelevanceTier(getName(row), q)
 }));
 decorated.sort((a, b) =>
 (primaryGroup ? primaryGroup(a.row, b.row) : 0)
 || (a.tier - b.tier)
 || tieBreaker(a.row, b.row)
 || (a.index - b.index)
 );
 return decorated.map(d => d.row);
}
const byName = records => new Map((records || []).map(record => [normalizeName(record.name), record]));
let classCatalog = byName(typeof SW5E_CLASSES !== "undefined" ? SW5E_CLASSES : []);
let speciesCatalog = byName(typeof SW5E_SPECIES !== "undefined" ? SW5E_SPECIES : []);
let backgroundCatalog = byName(typeof SW5E_BACKGROUNDS !== "undefined" ? SW5E_BACKGROUNDS : []);
let equipmentRules = byName(typeof SW5E_EQUIPMENT !== "undefined" ? SW5E_EQUIPMENT : []);
let equipmentRulesCompact = new Map((typeof SW5E_EQUIPMENT !== "undefined" ? SW5E_EQUIPMENT : []).map(item => [normalizeName(item.name).replace(/[\s-]+/g, ""), item]));
let featRules = byName(typeof SW5E_FEATS !== "undefined" ? SW5E_FEATS : []);
let powerRules = byName(typeof SW5E_POWERS !== "undefined" ? SW5E_POWERS : []);
function refreshCatalogCaches() {
 if (speciesCatalog.size === 0 && typeof SW5E_SPECIES !== "undefined" && Array.isArray(SW5E_SPECIES) && SW5E_SPECIES.length) {
 speciesCatalog = byName(SW5E_SPECIES);
 }
 if (backgroundCatalog.size === 0 && typeof SW5E_BACKGROUNDS !== "undefined" && Array.isArray(SW5E_BACKGROUNDS) && SW5E_BACKGROUNDS.length) {
 backgroundCatalog = byName(SW5E_BACKGROUNDS);
 }
 if (equipmentRules.size === 0 && typeof SW5E_EQUIPMENT !== "undefined" && Array.isArray(SW5E_EQUIPMENT) && SW5E_EQUIPMENT.length) {
 equipmentRules = byName(SW5E_EQUIPMENT);
 equipmentRulesCompact = new Map(SW5E_EQUIPMENT.map(item => [normalizeName(item.name).replace(/[\s-]+/g, ""), item]));
 }
 if (powerRules.size === 0 && typeof SW5E_POWERS !== "undefined" && Array.isArray(SW5E_POWERS) && SW5E_POWERS.length) {
 powerRules = byName(SW5E_POWERS);
 }
 if (featRules.size === 0 && typeof SW5E_FEATS !== "undefined" && Array.isArray(SW5E_FEATS) && SW5E_FEATS.length) {
 featRules = byName(SW5E_FEATS);
 }
 if (maneuverRules.size === 0 && typeof SW5E_MANEUVERS !== "undefined" && Array.isArray(SW5E_MANEUVERS) && SW5E_MANEUVERS.length) {
 maneuverRules = byName(SW5E_MANEUVERS);
 }
 if (fightingStyleRules.size === 0 && typeof SW5E_FIGHTING_STYLES !== "undefined" && Array.isArray(SW5E_FIGHTING_STYLES) && SW5E_FIGHTING_STYLES.length) {
 fightingStyleRules = byName(SW5E_FIGHTING_STYLES);
 }
 if (fightingMasteryRules.size === 0 && typeof SW5E_FIGHTING_MASTERIES !== "undefined" && Array.isArray(SW5E_FIGHTING_MASTERIES) && SW5E_FIGHTING_MASTERIES.length) {
 fightingMasteryRules = byName(SW5E_FIGHTING_MASTERIES);
 }
 if (lightsaberFormRules.size === 0 && typeof SW5E_LIGHTSABER_FORMS !== "undefined" && Array.isArray(SW5E_LIGHTSABER_FORMS) && SW5E_LIGHTSABER_FORMS.length) {
 lightsaberFormRules = byName(SW5E_LIGHTSABER_FORMS);
 }
 if (classCatalog.size === 0 && typeof SW5E_CLASSES !== "undefined" && Array.isArray(SW5E_CLASSES) && SW5E_CLASSES.length) {
 classCatalog = byName(SW5E_CLASSES);
 }
}
let maneuverRules = byName(typeof SW5E_MANEUVERS !== "undefined" ? SW5E_MANEUVERS : []);
let fightingStyleRules = byName(typeof SW5E_FIGHTING_STYLES !== "undefined" ? SW5E_FIGHTING_STYLES : []);
let fightingMasteryRules = byName(typeof SW5E_FIGHTING_MASTERIES !== "undefined" ? SW5E_FIGHTING_MASTERIES : []);
let lightsaberFormRules = byName(typeof SW5E_LIGHTSABER_FORMS !== "undefined" ? SW5E_LIGHTSABER_FORMS : []);
const weaponPropertyRules = byName(typeof SW5E_WEAPON_PROPERTIES !== "undefined" ? SW5E_WEAPON_PROPERTIES : []);
const armorPropertyRules = byName(typeof SW5E_ARMOR_PROPERTIES !== "undefined" ? SW5E_ARMOR_PROPERTIES : []);
const focusPropertyRules = byName(typeof SW5E_FOCUS_PROPERTIES !== "undefined" ? SW5E_FOCUS_PROPERTIES : []);
const weaponFocusRules = byName(typeof SW5E_WEAPON_FOCUSES !== "undefined" ? SW5E_WEAPON_FOCUSES : []);
const weaponSupremacyRules = byName(typeof SW5E_WEAPON_SUPREMACIES !== "undefined" ? SW5E_WEAPON_SUPREMACIES : []);
function weaponFocusRule(name, opts = null) {
 const k = normalizeName(name);
 if (!k) return null;
 const direct = weaponFocusRules.get(k);
 if (direct) return direct;
 if (opts?.allowBare) {
 const stripped = k.replace(/\s+weapon\s+focus$/i, "").replace(/\s+focus$/i, "").replace(/\s+weapon$/i, "").trim();
 return weaponFocusRules.get(stripped + " focus") || weaponFocusRules.get(stripped + " weapon focus") || null;
 }
 return null;
}
const SW5E_SOURCEBOOK_NAMES = {
 phb: "Player's Handbook",
 ec: "Expanded Content",
 wh: "Wretched Hives",
 snv: "Scum and Villainy",
 sotg: "Starships of the Galaxy"
};
function formatSourceBook(src) {
 const raw = String(src || "").trim();
 if (!raw) return "";
 return SW5E_SOURCEBOOK_NAMES[raw.toLowerCase()] || raw;
}
function featChoiceKind(rule) {
 if (!rule) return "";
 if (rule.mechanics?.choiceKind) return rule.mechanics.choiceKind;
 if (rule.choiceSpec && (rule.choiceSpec.count || 1) <= 1) return rule.choiceSpec.kind || "";
 return "";
}
function ownedWeaponFocusGroups(profile, session) {
 const groups = new Set();
 const addName = nm => {
 const rec = weaponFocusRule(nm, { allowBare: true });
 if (rec?.group) groups.add(rec.group);
 };
 for (const f of session?.feats || []) {
 const fRule = featRule(typeof f === "string" ? f : f?.name);
 if (featChoiceKind(fRule) === "weaponFocus" && f?.choice) addName(f.choice);
 }
 for (const nm of Array.isArray(profile?.weaponFocuses) ? profile.weaponFocuses : []) addName(nm);
 for (const nm of Array.isArray(session?.weaponFocuses) ? session.weaponFocuses : []) addName(nm);
 return groups;
}
function _matchesWeaponProfToken(token, rule) {
 const t = normalizeName(token);
 if (!t || !rule) return false;
 const cls = normalizeName(rule.proficiencyClassification || rule.classification || "");
 const nm = normalizeName(rule.name || "");
 if (t === nm || t === cls) return true;
 if (t === "all weapons") return true;
 if (t === "simple weapons" || t === "all simple weapons") return cls.startsWith("simple");
 if (t === "martial weapons" || t === "all martial weapons") return cls.startsWith("martial");
 if (t === "all blasters" || t === "blasters") return !cls.startsWith("exotic") && cls.includes("blaster");
 if (t === "simple blasters") return cls === "simpleblaster";
 if (t === "martial blasters") return cls === "martialblaster";
 if (t === "martial blasters (burst/rapid)" || t === "martial blasters burst rapid") {
 if (cls !== "martialblaster") return false;
 const wp = weaponPropertyProfile(rule.properties || []);
 return Boolean(wp?.modes?.some(m => m.params?.mode === "burst" || m.params?.mode === "rapid"));
 }
 if (t === "martial blasters (non-two-handed)" || t === "martial blasters non two handed") {
 if (cls !== "martialblaster") return false;
 const wp = weaponPropertyProfile(rule.properties || []);
 return !Boolean(wp?.twoHanded);
 }
 if (t === "blasters (burst/rapid, non-two-handed)" || t === "blasters burst rapid non two handed") {
 if (cls.startsWith("exotic") || !cls.includes("blaster")) return false;
 const wp = weaponPropertyProfile(rule.properties || []);
 return !Boolean(wp?.twoHanded) && Boolean(wp?.modes?.some(m => m.params?.mode === "burst" || m.params?.mode === "rapid"));
 }
 if (t === "sonic blasters") return cls.includes("blaster") && normalizeName(rule.damage || rule.damageType || "") === "sonic";
 if (t === "vibroweapons (thrown)" || t === "vibroweapons thrown") {
 if (cls.startsWith("exotic") || !cls.includes("vibroweapon")) return false;
 const wp = weaponPropertyProfile(rule.properties || []);
 return Boolean(wp?.thrown);
 }
 if (t === "all vibroweapons" || t === "vibroweapons") return !cls.startsWith("exotic") && cls.includes("vibroweapon");
 if (t === "simple vibroweapons") return cls === "simplevibroweapon";
 if (t === "martial vibroweapons") return cls === "martialvibroweapon";
 if (t === "all lightweapons" || t === "lightweapons") return !cls.startsWith("exotic") && cls.includes("lightweapon");
 if (t === "simple lightweapons") return cls === "simplelightweapon";
 if (t === "martial lightweapons") return cls === "martiallightweapon";
 return false;
}
function wieldingProficientWeaponGroup(profile, session, groupName, opts = null) {
 const want = normalizeName(groupName);
 if (!want || !session) return false;
 const equippedWeapons = (session.equipped || []).filter(item => {
 if (!item || !item.equipped) return false;
 const rule = itemRule(item.name, item);
 return rule && rule.category === "Weapon";
 });
 if (!equippedWeapons.length) return false;
 const nonRecursiveProf = rule => {
 const clsRec = classRecord(profile?.className);
 const tokens = [
 ...(Array.isArray(clsRec?.weaponProficiencies) ? clsRec.weaponProficiencies : []),
 ...(Array.isArray(profile?.customProficiencies) ? profile.customProficiencies : []),
 ...(Array.isArray(session?.customProficiencies) ? session.customProficiencies : [])
 ];
 for (const eff of (Array.isArray(opts?.collectedEffects) ? opts.collectedEffects : [])) {
 if (eff?.type === "proficiency" && eff.kind === "weapon" && eff.target) tokens.push(eff.target);
 }
 return tokens.some(tok => _matchesWeaponProfToken(tok, rule));
 };
 for (const item of equippedWeapons) {
 const { rule, modalModeName } = activeWeaponRule(item);
 const grp = weaponClassOf(modalModeName || item.name);
 if (normalizeName(grp) !== want) continue;
 const prof = opts?.noRecurse
 ? nonRecursiveProf(rule)
 : (isWeaponProficient(profile, session, rule));
 if (prof) return true;
 }
 return false;
}
function wieldingProficientWeapon(profile, session, opts = null) {
 if (!session) return false;
 const equippedWeapons = (session.equipped || []).filter(item => {
 if (!item || !item.equipped) return false;
 const rule = itemRule(item.name, item);
 return rule && rule.category === "Weapon";
 });
 if (!equippedWeapons.length) return false;
 const nonRecursiveProf = rule => {
 const tokens = [
 ...(Array.isArray(profile?.customProficiencies) ? profile.customProficiencies : []),
 ...(Array.isArray(session?.customProficiencies) ? session.customProficiencies : [])
 ];
 const clsList = characterClasses(profile, session);
 for (const cEntry of clsList) {
 const clsRec = classRecord(cEntry.name);
 if (!clsRec) continue;
 const wProfs = cEntry.isStarting ? clsRec.weaponProficiencies : clsRec.multiclassProficiencies;
 if (Array.isArray(wProfs)) tokens.push(...wProfs);
 }
 for (const eff of (Array.isArray(opts?.collectedEffects) ? opts.collectedEffects : [])) {
 if (eff?.type === "proficiency" && eff.kind === "weapon" && eff.target) tokens.push(eff.target);
 }
 return tokens.some(tok => _matchesWeaponProfToken(tok, rule));
 };
 for (const item of equippedWeapons) {
 const { rule } = activeWeaponRule(item);
 if (!rule) continue;
 const prof = opts?.noRecurse
 ? nonRecursiveProf(rule)
 : (isWeaponProficient(profile, session, rule));
 if (prof) return true;
 }
 return false;
}
function weaponSupremacyRule(name, opts = null) {
 const k = normalizeName(name);
 if (!k) return null;
 const direct = weaponSupremacyRules.get(k);
 if (direct) return direct;
 if (opts?.allowBare) {
 const stripped = k.replace(/\s+weapon\s+supremacy$/i, "").replace(/\s+supremacy$/i, "").replace(/\s+weapon$/i, "").trim();
 return weaponSupremacyRules.get(stripped + " supremacy") || weaponSupremacyRules.get(stripped + " weapon supremacy") || null;
 }
 return null;
}
function ownedWeaponSupremacyGroups(profile, session) {
 const groups = new Set();
 const addName = nm => {
 const rec = weaponSupremacyRule(nm, { allowBare: true });
 if (rec?.group) groups.add(rec.group);
 };
 for (const f of session?.feats || []) {
 const fRule = featRule(typeof f === "string" ? f : f?.name);
 if (featChoiceKind(fRule) === "weaponSupremacy" && f?.choice) addName(f.choice);
 }
 for (const nm of Array.isArray(profile?.weaponSupremacies) ? profile.weaponSupremacies : []) addName(nm);
 for (const nm of Array.isArray(session?.weaponSupremacies) ? session.weaponSupremacies : []) addName(nm);
 return groups;
}
const weaponClassOf = name => (SW5E_WEAPON_CLASS_MAP[normalizeName(name)]) || "";
function parseModalModes(properties) {
 return weaponPropertyProfile(properties).modalModes;
}
const modifier = score => Math.floor((score - 10) / 2);
const signed = value => { const n = Number(value) || 0; return n < 0 ? "−" + Math.abs(n) : "+" + n; };
function buildFormulaSpec({ label, rule, terms, total, arrowTo } = {}) {
 return {
 ...(label ? { label } : {}),
 ...(rule ? { rule } : {}),
 terms: (terms || []).filter(t => t && t.value !== null && t.value !== undefined && t.value !== ""),
 ...(total !== undefined && total !== null && total !== "" ? { total: String(total) } : {}),
 ...(arrowTo ? { arrowTo: String(arrowTo) } : {})
 };
}
function _pushSignedTerm(terms, label, value, extra = null) {
 const n = Number(value) || 0;
 if (!n) return;
 terms.push({ label, value: n, signed: true, ...(extra || {}) });
}
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const rollDie = sides => 1 + Math.floor(Math.random() * sides);
const classRecord = name => {
 if (classCatalog.size === 0 && typeof SW5E_CLASSES !== "undefined") refreshCatalogCaches();
 return classCatalog.get(normalizeName(name)) || null;
};
const speciesRecord = name => {
 if (speciesCatalog.size === 0 && typeof SW5E_SPECIES !== "undefined") refreshCatalogCaches();
 return speciesCatalog.get(normalizeName(name)) || null;
};
const backgroundRecord = name => {
 if (backgroundCatalog.size === 0 && typeof SW5E_BACKGROUNDS !== "undefined") refreshCatalogCaches();
 return backgroundCatalog.get(normalizeName(name)) || null;
};
const archetypeRecord = (name, className = "") => {
 if (!name || typeof SW5E_ARCHETYPES === "undefined") return null;
 const target = normalizeName(name);
 const clsTarget = normalizeName(className);
 return SW5E_ARCHETYPES.find(a => normalizeName(a.name) === target && (!clsTarget || normalizeName(a.className) === clsTarget)) ||
 SW5E_ARCHETYPES.find(a => normalizeName(a.name) === target) || null;
};
const itemRule = (name, item = null) => {
 if (equipmentRules.size === 0 && typeof SW5E_EQUIPMENT !== "undefined") refreshCatalogCaches();
 return equipmentRules.get(normalizeName(name)) || equipmentRulesCompact.get(normalizeName(name).replace(/[\s-]+/g, "")) || item?.customRule || null;
};
const featRule = name => {
 if (featRules.size === 0 && typeof SW5E_FEATS !== "undefined") refreshCatalogCaches();
 return featRules.get(normalizeName(name)) || null;
};
const powerRule = name => {
 if (powerRules.size === 0 && typeof SW5E_POWERS !== "undefined") refreshCatalogCaches();
 return powerRules.get(normalizeName(name)) || null;
};
function maneuverRule(name) {
 if (maneuverRules.size === 0 && typeof SW5E_MANEUVERS !== "undefined") refreshCatalogCaches();
 return maneuverRules.get(normalizeName(name)) || null;
}
function fightingStyleRule(name, opts = null) {
 if (fightingStyleRules.size === 0 && typeof SW5E_FIGHTING_STYLES !== "undefined") refreshCatalogCaches();
 const k = normalizeName(name);
 if (!k) return null;
 const direct = fightingStyleRules.get(k);
 if (direct) return direct;
 if (opts?.allowBare) {
 const stripped = k.replace(/\s+fighting\s+style$/i, "").replace(/\s+style$/i, "").trim();
 return fightingStyleRules.get(stripped + " style") || null;
 }
 return null;
}
function fightingMasteryRule(name, opts = null) {
 if (fightingMasteryRules.size === 0 && typeof SW5E_FIGHTING_MASTERIES !== "undefined") refreshCatalogCaches();
 const k = normalizeName(name);
 if (!k) return null;
 const direct = fightingMasteryRules.get(k);
 if (direct) return direct;
 if (opts?.allowBare) {
 const stripped = k.replace(/\s+fighting\s+mastery$/i, "").replace(/\s+mastery$/i, "").trim();
 return fightingMasteryRules.get(stripped + " mastery") || null;
 }
 return null;
}
function lightsaberFormRule(name) {
 if (lightsaberFormRules.size === 0 && typeof SW5E_LIGHTSABER_FORMS !== "undefined") refreshCatalogCaches();
 const k = normalizeName(name);
 if (!k) return null;
 const direct = lightsaberFormRules.get(k);
 if (direct) return direct;
 const stripped = k.replace(/^form\s+[ivx]+\s*[:\-–]\s*/i, "").replace(/\s+lightsaber\s+form$/i, "").trim();
 const aliased = (stripped === "ysannite" || stripped === "ysannite form") ? "ysannanite form" : stripped;
 return lightsaberFormRules.get(aliased) || lightsaberFormRules.get(aliased + " form") || null;
}
const classOptionRule = name => (typeof SW5E_CLASS_OPTIONS !== "undefined" ? SW5E_CLASS_OPTIONS : []).find(o => normalizeName(o.name) === normalizeName(name)) || null;
const classImprovementRule = className => (typeof SW5E_CLASS_IMPROVEMENTS !== "undefined" ? SW5E_CLASS_IMPROVEMENTS : []).find(ci => normalizeName(ci.className) === normalizeName(className)) || null;
const classPoolMeta = className => (typeof SW5E_CLASS_POOL_META !== "undefined" ? SW5E_CLASS_POOL_META[className] : null) || null;
function ownedClassOptions(profile, session) {
 const names = Array.isArray(session?.classOptions) ? session.classOptions : [];
 const seen = new Set();
 const out = [];
 for (const n of names) {
 const k = normalizeName(n);
 if (!k || seen.has(k)) continue;
 seen.add(k);
 const rule = classOptionRule(n);
 if (rule) out.push(rule);
 }
 return out;
}
const hasClassOption = (profile, session, name) => ownedClassOptions(profile, session).some(o => normalizeName(o.name) === normalizeName(name));
function sw5eMinRollThreshold(die) {
 const sides = Number(String(die || "").replace(/^1?d/i, ""));
 return (SW5E_MIN_ROLL_THRESHOLD[sides]) || 0;
}
function formatDiceWithMin(diceCount, dieSize, minPerDie) {
 const count = Math.floor(Number(diceCount) || 0);
 const sides = Number(String(dieSize || "").replace(/^1?d/i, "")) || 0;
 const floor = Math.floor(Number(minPerDie) || 0);
 if (count <= 0 || sides <= 0) return "";
 const base = count + "d" + sides;
 if (floor <= 0) return base;
 return count === 1 ? (base + " (min " + floor + ")") : (base + " (min " + floor + "/die)");
}
function formatDieWithMin(dieSize, minPerDie) {
 const sides = Number(String(dieSize || "").replace(/^1?d/i, "")) || 0;
 const floor = Math.floor(Number(minPerDie) || 0);
 if (sides <= 0) return String(dieSize || "");
 return floor > 0 ? ("d" + sides + " (min " + floor + ")") : ("d" + sides);
}
function parseDiceFormula(input, options = {}) {
 const allowSuffix = Boolean(options && options.allowSuffix);
 if (input && typeof input === "object" && !Array.isArray(input)) {
 const count = Number(input.count ?? 0);
 const die = Number(input.die ?? 0);
 const bonus = Number(input.bonus ?? 0);
 const suffix = input.suffix == null ? "" : String(input.suffix).trim();
 if (!Number.isInteger(count) || count < 0) {
 throw new Error(`Invalid dice formula count: ${JSON.stringify(input)}`);
 }
 if (!Number.isInteger(die) || die < 0 || (count > 0 && die < 1) || (count === 0 && die !== 0)) {
 throw new Error(`Invalid dice formula die size: ${JSON.stringify(input)}`);
 }
 if (!Number.isInteger(bonus)) {
 throw new Error(`Invalid dice formula bonus: ${JSON.stringify(input)}`);
 }
 if (suffix && !allowSuffix) {
 throw new Error(`Unexpected dice formula suffix "${suffix}"`);
 }
 let terms = [];
 if (Array.isArray(input.terms) && input.terms.length) {
 terms = input.terms.map(t => {
 const tc = Number(t?.count);
 const td = Number(t?.die);
 if (!Number.isInteger(tc) || tc < 1 || !Number.isInteger(td) || td < 1) {
 throw new Error(`Invalid dice formula term: ${JSON.stringify(t)}`);
 }
 return { count: tc, die: td };
 });
 } else if (count > 0) {
 terms = [{ count, die }];
 }
 return { count, die, bonus, terms, suffix };
 }
 if (typeof input !== "string") {
 throw new Error(`Invalid dice formula: expected string or structured object, got ${input === null ? "null" : typeof input}`);
 }
 const raw = input.trim();
 if (!raw) {
 throw new Error("Invalid dice formula: empty string");
 }
 const terms = [];
 let bonus = 0;
 let pos = 0;
 let sign = 1;
 let termIndex = 0;
 const skipSpaces = () => {
 while (pos < raw.length && /\s/.test(raw[pos])) pos++;
 };
 while (pos < raw.length) {
 skipSpaces();
 if (termIndex === 0) {
 if (raw[pos] === "-" || raw[pos] === "−") {
 sign = -1;
 pos++;
 skipSpaces();
 } else if (raw[pos] === "+") {
 throw new Error(`Invalid dice formula "${input}": leading '+' is not supported`);
 }
 } else {
 const ch = raw[pos];
 if (ch === "+") {
 sign = 1;
 pos++;
 skipSpaces();
 } else if (ch === "-" || ch === "−") {
 sign = -1;
 pos++;
 skipSpaces();
 } else {
 const plusM = raw.slice(pos).match(/^plus(?=\s)/i);
 if (plusM) {
 sign = 1;
 pos += plusM[0].length;
 skipSpaces();
 } else {
 break;
 }
 }
 if (pos >= raw.length) {
 throw new Error(`Invalid dice formula "${input}": trailing operator`);
 }
 }
 const rest = raw.slice(pos);
 const diceM = rest.match(/^(\d+)\s*d\s*(\d+)(?=$|\s|[+\-−])/i);
 if (diceM) {
 if (sign < 0) {
 throw new Error(`Invalid dice formula "${input}": negative dice terms are not supported`);
 }
 const c = Number(diceM[1]);
 const d = Number(diceM[2]);
 if (!Number.isInteger(c) || c < 1 || !Number.isInteger(d) || d < 1) {
 throw new Error(`Invalid dice formula "${input}": dice count and die size must be positive integers`);
 }
 terms.push({ count: c, die: d });
 pos += diceM[0].length;
 termIndex++;
 continue;
 }
 const numM = rest.match(/^(\d+)(?=$|\s|[+\-−])/);
 if (numM) {
 bonus += sign * Number(numM[1]);
 pos += numM[0].length;
 termIndex++;
 continue;
 }
 if (termIndex > 0 && allowSuffix) {
 throw new Error(`Invalid dice formula "${input}": expected dice or integer after operator`);
 }
 throw new Error(`Invalid dice formula "${input}": unrecognized token at "${rest}"`);
 }
 skipSpaces();
 const suffix = raw.slice(pos).trim();
 if (termIndex === 0) {
 throw new Error(`Invalid dice formula "${input}": no dice or integer terms found`);
 }
 if (suffix && !allowSuffix) {
 throw new Error(`Invalid dice formula "${input}": unrecognized trailing text "${suffix}"`);
 }
 const primary = terms[0] || { count: 0, die: 0 };
 return {
 count: primary.count,
 die: primary.die,
 bonus,
 terms,
 suffix
 };
}
function formatDiceFormula(spec, options = {}) {
 if (!spec || typeof spec !== "object" || Array.isArray(spec)) {
 throw new Error(`Invalid dice spec for formatDiceFormula: ${JSON.stringify(spec)}`);
 }
 const minusSign = typeof options.minusSign === "string" && options.minusSign.length ? options.minusSign : "−";
 const includeSuffix = options.includeSuffix !== false;
 const count = Number(spec.count ?? 0);
 const die = Number(spec.die ?? 0);
 const bonus = Number(spec.bonus ?? 0);
 const suffix = spec.suffix == null ? "" : String(spec.suffix).trim();
 if (!Number.isInteger(count) || count < 0) {
 throw new Error(`Invalid dice spec count: ${JSON.stringify(spec)}`);
 }
 if (!Number.isInteger(die) || die < 0 || (count > 0 && die < 1) || (count === 0 && die !== 0)) {
 throw new Error(`Invalid dice spec die size: ${JSON.stringify(spec)}`);
 }
 if (!Number.isInteger(bonus)) {
 throw new Error(`Invalid dice spec bonus: ${JSON.stringify(spec)}`);
 }
 let terms = [];
 if (Array.isArray(spec.terms) && spec.terms.length > 1) {
 const rest = spec.terms.slice(1).map(t => {
 const tc = Number(t?.count);
 const td = Number(t?.die);
 if (!Number.isInteger(tc) || tc < 1 || !Number.isInteger(td) || td < 1) {
 throw new Error(`Invalid dice spec term: ${JSON.stringify(t)}`);
 }
 return { count: tc, die: td };
 });
 if (count > 0) {
 terms = [{ count, die }, ...rest];
 } else {
 const t0c = Number(spec.terms[0]?.count);
 const t0d = Number(spec.terms[0]?.die);
 if (!Number.isInteger(t0c) || t0c < 1 || !Number.isInteger(t0d) || t0d < 1) {
 throw new Error(`Invalid dice spec term: ${JSON.stringify(spec.terms[0])}`);
 }
 terms = [{ count: t0c, die: t0d }, ...rest];
 }
 } else if (count > 0) {
 terms = [{ count, die }];
 } else if (Array.isArray(spec.terms) && spec.terms.length === 1) {
 const tc = Number(spec.terms[0]?.count);
 const td = Number(spec.terms[0]?.die);
 if (!Number.isInteger(tc) || tc < 1 || !Number.isInteger(td) || td < 1) {
 throw new Error(`Invalid dice spec term: ${JSON.stringify(spec.terms[0])}`);
 }
 terms = [{ count: tc, die: td }];
 }
 let out = "";
 if (terms.length > 0) {
 const base = terms.map(t => `${t.count}d${t.die}`).join(" + ");
 if (bonus === 0) out = base;
 else if (bonus > 0) out = `${base} + ${bonus}`;
 else out = `${base} ${minusSign} ${Math.abs(bonus)}`;
 } else {
 out = bonus < 0 ? `${minusSign}${Math.abs(bonus)}` : String(bonus);
 }
 if (includeSuffix && suffix) out += ` ${suffix}`;
 return out;
}
let _inScholarCaAbility = false;
function scholarCriticalAnalysisAbility(profile, session) {
 let override = null;
 if (!_inScholarCaAbility) {
 _inScholarCaAbility = true;
 try {
 const dEff = resolveDefenseEffects(profile, session);
 override = (dEff?.combatTraits || []).find(ct => ct.kind === "scholarAbilityOverride") || null;
 } finally {
 _inScholarCaAbility = false;
 }
 }
 if (!override) return "Intelligence";
 const norm = normalizeName(override.ability);
 if (norm === "wisdom") return "Wisdom";
 if (norm === "charisma") return "Charisma";
 const sc = effectiveScores(profile, session);
 const wisM = modifier(sc.Wisdom), chaM = modifier(sc.Charisma), intM = modifier(sc.Intelligence);
 if (wisM >= chaM && wisM >= intM) return "Wisdom";
 if (chaM >= wisM && chaM >= intM) return "Charisma";
 return "Intelligence";
}
function generalManeuverOverrides(profile, session) {
 const dEff = resolveDefenseEffects(profile, session);
 return (dEff?.combatTraits || [])
 .filter(ct => ct.kind === "generalManeuverOverride" && ct.target && ct.target !== "chosen")
 .map(ct => ct.target);
}
let _inMonkFocusAbility = false;
function monkFocusAbility(profile, session, baseClassOnly = true) {
 const sc = effectiveScores(profile, session);
 let override = null;
 if (!_inMonkFocusAbility) {
 _inMonkFocusAbility = true;
 try {
 const dEff = resolveDefenseEffects(profile, session);
 override = (dEff?.combatTraits || []).find(ct => ct.kind === "focusAbilityOverride" && (!ct.baseClassOnly || baseClassOnly)) || null;
 } finally {
 _inMonkFocusAbility = false;
 }
 }
 if (override?.ability) {
 const norm = normalizeName(override.ability);
 if (norm === "strength") return "Strength";
 if (norm === "constitution") return "Constitution";
 if (norm === "intelligence") return "Intelligence";
 }
 return modifier(sc.Wisdom) >= modifier(sc.Charisma) ? "Wisdom" : "Charisma";
}
const _CAST_AB_MAP = { strength: "Strength", str: "Strength", dexterity: "Dexterity", dex: "Dexterity", constitution: "Constitution", con: "Constitution", intelligence: "Intelligence", int: "Intelligence", wisdom: "Wisdom", wis: "Wisdom", charisma: "Charisma", cha: "Charisma" };
function _normalizeCastingAbilityName(raw) { return _CAST_AB_MAP[String(raw || "").trim().toLowerCase()] || ""; }
function resolveForceCastingContext(profile, session = null, opts = null) {
 const o = (opts && typeof opts === "object") ? opts : null;
 const rawAl = String(o?.alignment || o?.power?.alignment || "").trim().toLowerCase();
 const alignment = (rawAl === "light" || rawAl === "dark" || rawAl === "universal") ? rawAl : "";
 const explicitAb = _normalizeCastingAbilityName(o?.forceAbility);
 const normU = v => { const n = _normalizeCastingAbilityName(v); return (n === "Wisdom" || n === "Charisma") ? n : ""; };
 const choiceAb = normU(o?.choice);
 const sessionU = normU(session?.universalForceAbility);
 if (!profile || typeof profile !== "object") {
 const [ability, source] = explicitAb ? [explicitAb, "explicit"]
 : alignment === "light" ? ["Wisdom", "light"]
 : alignment === "dark" ? ["Charisma", "dark"]
 : choiceAb ? [choiceAb, "choice"]
 : sessionU ? [sessionU, "session"]
 : ["Wisdom or Charisma", "fallback"];
 return { ability, mod: 0, dc: null, attack: null, alignment, source, lightAbility: "Wisdom", lightMod: 0, darkAbility: "Charisma", darkMod: 0, universalChoice: sessionU, isNullProfile: true };
 }
 const c = o?.casting || ((!_inCastingStats) ? castingStats(profile, session) : null);
 const sc = effectiveScores(profile, session);
 const prof = Number.isFinite(Number(profile?.proficiency)) ? Number(profile.proficiency) : 2;
 const lightAbility = c?.lightAbility || "Wisdom", darkAbility = c?.darkAbility || "Charisma";
 const lightMod = Number.isFinite(c?.lightMod) ? c.lightMod : modifier(sc[lightAbility]);
 const darkMod = Number.isFinite(c?.darkMod) ? c.darkMod : modifier(sc[darkAbility]);
 const lightDC = Number.isFinite(c?.lightDC) ? c.lightDC : (8 + prof + lightMod);
 const lightAttack = Number.isFinite(c?.lightAttack) ? c.lightAttack : (prof + lightMod);
 const darkDC = Number.isFinite(c?.darkDC) ? c.darkDC : (8 + prof + darkMod);
 const darkAttack = Number.isFinite(c?.darkAttack) ? c.darkAttack : (prof + darkMod);
 const dcB = (Number.isFinite(c?.forceDC) && Number.isFinite(c?.forceMod)) ? (c.forceDC - (8 + prof + c.forceMod)) : 0;
 const atkB = (Number.isFinite(c?.forceAttack) && Number.isFinite(c?.forceMod)) ? (c.forceAttack - (prof + c.forceMod)) : 0;
 const hasSbForce = isStatblockProfile(profile) && Array.isArray(profile?.statblock?.casting) && profile.statblock.casting.some(b => b && b.kind !== "tech");
 let grantedAb = "", grantedAny = false;
 if (!explicitAb && o?.power?.name) {
 const gp = resolveGrantedPowers(profile, session).byName?.get(normalizeName(o.power.name));
 if (gp?.castingAbility === "Wisdom" || gp?.castingAbility === "Charisma") grantedAb = gp.castingAbility;
 else if (gp?.castingAbility === "Wisdom or Charisma") grantedAny = true;
 }
 const pick = (ab, src) => ab === lightAbility ? { ability: lightAbility, mod: lightMod, dc: lightDC, attack: lightAttack, source: src }
 : ab === darkAbility ? { ability: darkAbility, mod: darkMod, dc: darkDC, attack: darkAttack, source: src }
 : (() => { const m = modifier(sc[ab]); return { ability: ab, mod: m, dc: 8 + prof + m + dcB, attack: prof + m + atkB, source: src }; })();
 let r;
 if (explicitAb) r = pick(explicitAb, "explicit");
 else if (hasSbForce && c) r = { ability: c.forceAbility || lightAbility, mod: Number.isFinite(c.forceMod) ? c.forceMod : modifier(sc[c.forceAbility || lightAbility]), dc: Number.isFinite(c.forceDC) ? c.forceDC : lightDC, attack: Number.isFinite(c.forceAttack) ? c.forceAttack : lightAttack, source: "statblock" };
 else if (grantedAb) r = pick(grantedAb, "granted");
 else if (!grantedAny && alignment === "light") r = { ability: lightAbility, mod: lightMod, dc: lightDC, attack: lightAttack, source: lightAbility !== "Wisdom" ? "override" : "light" };
 else if (!grantedAny && alignment === "dark") r = { ability: darkAbility, mod: darkMod, dc: darkDC, attack: darkAttack, source: darkAbility !== "Charisma" ? "override" : "dark" };
 else if (choiceAb === "Wisdom") r = { ability: lightAbility, mod: lightMod, dc: lightDC, attack: lightAttack, source: "choice" };
 else if (choiceAb === "Charisma") r = { ability: darkAbility, mod: darkMod, dc: darkDC, attack: darkAttack, source: "choice" };
 else if (sessionU === "Wisdom") r = { ability: lightAbility, mod: lightMod, dc: lightDC, attack: lightAttack, source: "session" };
 else if (sessionU === "Charisma") r = { ability: darkAbility, mod: darkMod, dc: darkDC, attack: darkAttack, source: "session" };
 else r = lightMod >= darkMod ? { ability: lightAbility, mod: lightMod, dc: lightDC, attack: lightAttack, source: "highest" } : { ability: darkAbility, mod: darkMod, dc: darkDC, attack: darkAttack, source: "highest" };
 return { ...r, alignment, lightAbility, lightMod, darkAbility, darkMod, universalChoice: sessionU, isNullProfile: false };
}
function interpolateRuleTokens(str, profile, session, opts = null) {
 const raw = String(str || "");
 if (!raw.includes("{")) return raw;
 const s = raw
  .replace(/(\d+)\s*×(?=\s*\d+)/g, "$1\uE000")
  .replace(/(\d+)(\s+[+\-\u2212]\s+)(?=\d+)/g, (_, a, op) => a + op.replace("+", "\uE001").replace("-", "\uE002").replace("\u2212", "\uE003"));
 const lvl = Number(profile?.level || 1);
 const prof = Number(profile?.proficiency || 2);
 const sc = effectiveScores(profile, session);
 const strM = modifier(sc.Strength);
 const dexM = modifier(sc.Dexterity);
 const conM = modifier(sc.Constitution);
 const intM = modifier(sc.Intelligence);
 const wisM = modifier(sc.Wisdom);
 const chaM = modifier(sc.Charisma);
 const wisChaM = Math.max(1, wisM, chaM);
 const caAb = scholarCriticalAnalysisAbility(profile, session);
 const caMod = Math.max(1, modifier(sc[caAb]));
 const focusAb = /\{(?:(?:half)?focus(?:DC|Attack|ModSigned|ModMin1)|(?:half)?monkLevelPlusFocusMod)\}/i.test(s) ? monkFocusAbility(profile, session, true) : (wisM >= chaM ? "Wisdom" : "Charisma");
 const focusAbMod = modifier(sc[focusAb]);
 const manFocusDC = Number(session?.statModifiers?.focusDC) || 0;
 const manFocusAtk = Number(session?.statModifiers?.focusAttack) || 0;
 const focusDC = 8 + prof + focusAbMod + manFocusDC;
 const step = classLevelStep(profile) || {};
 const _mcL = (cl, f, raw) => raw > 0 ? multiclassScaledLevel(profile, session, cl, f) : (raw || lvl);
 const _cSt = (cl, raw, n) => raw > 0 && n > 0 ? (classRecord(cl)?.levelChanges?.[String(Math.min(20, n))] || step) : step;
 const monkLvlTok = classLevelOf(profile, "Monk");
 const maLvlTok = monkLvlTok > 0 ? _mcL("Monk", "Martial Arts", monkLvlTok) : 0;
 const monkStepTok = maLvlTok > 0
 ? (classRecord("Monk")?.levelChanges?.[String(Math.min(20, maLvlTok))] || classLevelStepFor(profile, "Monk"))
 : step;
 const guardLvlTok = classLevelOf(profile, "Guardian");
 const guardStepTok = guardLvlTok > 0 ? classLevelStepFor(profile, "Guardian") : step;
 const scoutLvlTok = classLevelOf(profile, "Scout");
 const scoutStepTok = scoutLvlTok > 0 ? classLevelStepFor(profile, "Scout") : step;
 const consLvlTok = classLevelOf(profile, "Consular");
 const engLvlTok = classLevelOf(profile, "Engineer");
 const figLvlTok = classLevelOf(profile, "Fighter");
 const opLvlTok = classLevelOf(profile, "Operative");
 const schLvlTok = classLevelOf(profile, "Scholar");
 const sentLvlTok = classLevelOf(profile, "Sentinel");
 const sentStepTok = sentLvlTok > 0 ? classLevelStepFor(profile, "Sentinel") : step;
 const maDie = monkStepTok["Martial Arts"] || "d4";
 const auraRadius = guardStepTok["Aura Radius"] || "5 ft.";
 const routineRadius = scoutStepTok["Routine Radius"] || "5 ft.";
 const needsSupTok = /\{(?:supDie|supQty|supMinRoll|maneuverDC|physicalManeuverDC|mentalManeuverDC|generalManeuverDC)\}/.test(s);
 const supTokInfo = (needsSupTok && session) ? superiorityStats(profile, session) : null;
 const supDie = (supTokInfo && supTokInfo.size) || step["Superiority Dice Size"] || (lvl >= 17 ? "d12" : lvl >= 13 ? "d10" : lvl >= 9 ? "d8" : lvl >= 5 ? "d6" : "d4");
 const supMinRoll = sw5eMinRollThreshold(supDie) || 2;
 const physManMod = Math.max(strM, dexM, conM);
 const mentManMod = Math.max(intM, wisM, chaM);
 const genManMod = Math.max(physManMod, mentManMod);
 const modTerm = m => m > 0 ? (" + " + m) : (m < 0 ? (" \u2212 " + Math.abs(m)) : "");
 const forceModVal = Math.max(wisM, chaM);
 const encouragingAllies = lvl >= 17 ? 6 : lvl >= 13 ? 5 : lvl >= 9 ? 4 : lvl >= 5 ? 3 : 2;
 const rageDmgVal = Number((effectiveRageStats(profile, session).rageDamage) || parseNumericStat(step["Rage Damage"]) || 2);
 const forceRecVal = consularForceRecoveryAmount(profile, session, Math.max(wisM, chaM));
 const forceShieldUses = 2 + [5, 9, 13, 17].filter(req => (consLvlTok || lvl) >= req).length;
 const paLvlTok = _mcL("Engineer", "Potent Aptitude", engLvlTok);
 const paStepTok = _cSt("Engineer", engLvlTok, paLvlTok);
 const potentAptitudeDie = paStepTok["Potent Aptitude"] || step["Potent Aptitude"] || (paLvlTok >= 17 ? "d12" : paLvlTok >= 13 ? "d10" : paLvlTok >= 9 ? "d8" : paLvlTok >= 5 ? "d6" : "d4");
 const potentAptitudeUses = 2 + [5, 9, 13, 17].filter(req => paLvlTok >= req).length;
 const infuseBonus = (engLvlTok || lvl) >= 15 ? 3 : (engLvlTok || lvl) >= 10 ? 2 : 1;
 const engModLvlTok = engLvlTok || lvl;
 const engStepTok = engLvlTok > 0 ? (classRecord("Engineer")?.levelChanges?.[String(Math.min(20, engLvlTok))] || step) : step;
 const engModSlotsRaw = parseNumericStat(engStepTok?.["Modification Slots"]);
 const engineerModSlots = engModSlotsRaw > 0
 ? engModSlotsRaw
 : (engModLvlTok >= 17 ? 9 : engModLvlTok >= 13 ? 8 : engModLvlTok >= 11 ? 7 : engModLvlTok >= 9 ? 6 : engModLvlTok >= 5 ? 5 : engModLvlTok >= 3 ? 4 : 0);
 const secondWindLvlTok = _mcL("Fighter", "Second Wind", figLvlTok);
 const actionSurgeUses = (figLvlTok || lvl) >= 17 ? "2 uses" : "1 use";
 const indomitableUses = (figLvlTok || lvl) >= 17 ? "3 uses" : (figLvlTok || lvl) >= 13 ? "2 uses" : "1 use";
 const guardianSpiritAC = String(Math.max(2, 1 + Math.max(wisM, chaM)));
 const cfLvlTok = _mcL("Guardian", "Channel the Force", guardLvlTok);
 const cfUsesNum = 2 + [5, 9, 13, 17].filter(req => cfLvlTok >= req).length;
 const channelForceUses = cfUsesNum + " uses";
 const fsLvlTok = _mcL("Guardian", "Focused Strikes", guardLvlTok);
 const fsStepTok = _cSt("Guardian", guardLvlTok, fsLvlTok);
 const focusedStrikesMax = fsStepTok["Focused Strikes"] || step["Focused Strikes"] || (fsLvlTok >= 17 ? "6d8" : fsLvlTok >= 13 ? "5d8" : fsLvlTok >= 9 ? "4d8" : fsLvlTok >= 5 ? "3d8" : "2d8");
 const focusedStrikesMaxPoints = String(parseInt(focusedStrikesMax, 10) || 2);
 const guardEffectiveLvlTok = guardLvlTok || lvl;
 const guardianMaxPowerLevel = String(parseInt(guardStepTok["Max Power Level"], 10) || (guardEffectiveLvlTok >= 17 ? 5 : guardEffectiveLvlTok >= 13 ? 4 : guardEffectiveLvlTok >= 9 ? 3 : guardEffectiveLvlTok >= 5 ? 2 : 1));
 const aurasKnownCount = guardStepTok["Auras Known"] || ((guardLvlTok || lvl) >= 18 ? "3" : (guardLvlTok || lvl) >= 10 ? "2" : "1");
 const dexPlusLevelVal = dexM + (monkLvlTok || lvl);
 const dexPlusLevelSigned = signed(dexPlusLevelVal);
 const dexPlusLevelTerm = modTerm(dexPlusLevelVal);
 const slowFallReduction = String((monkLvlTok || lvl) * 5);
 const saLvlTok = _mcL("Operative", "Sneak Attack", opLvlTok);
 const saStepTok = _cSt("Operative", opLvlTok, saLvlTok);
 const sneakAttackDice = saStepTok["Sneak Attack"] || step["Sneak Attack"] || (Math.ceil(saLvlTok / 2) + "d6");
 const saDiceCount = Number(String(sneakAttackDice).match(/^(\d+)d/i)?.[1]) || Math.max(1, Math.ceil(saLvlTok / 2));
 const halfSneakAttackDiceUp = Math.max(1, Math.ceil(saDiceCount / 2)) + "d6";
 const halfSneakAttackDiceDown = Math.max(1, Math.floor(saDiceCount / 2)) + "d6";
 const skillsExploitUses = 2 + [5, 9, 13, 17].filter(req => (opLvlTok || lvl) >= req).length;
 const supQtyTok = (supTokInfo && supTokInfo.qty) || parseNumericStat(step["Superiority Dice Quantity"]) || (lvl >= 19 ? 12 : lvl >= 17 ? 11 : lvl >= 15 ? 10 : lvl >= 13 ? 9 : lvl >= 11 ? 8 : lvl >= 9 ? 7 : lvl >= 7 ? 6 : lvl >= 5 ? 5 : lvl >= 3 ? 4 : 3);
 const sageAdviceReset = (schLvlTok || lvl) >= 13 ? "short or long rest" : "long rest";
 const calmAndCollectedUses = (schLvlTok || lvl) >= 17 ? "6 uses" : "5 uses";
 const rqLvlTok = _mcL("Scout", "Ranger's Quarry", scoutLvlTok);
 const rqStepTok = _cSt("Scout", scoutLvlTok, rqLvlTok);
 const rawQuarryDie = rqStepTok["Ranger's Quarry"] || step["Ranger's Quarry"] || (rqLvlTok >= 17 ? "d12" : rqLvlTok >= 13 ? "d10" : rqLvlTok >= 9 ? "d8" : rqLvlTok >= 5 ? "d6" : "d4");
 const quarryDie = /^d/i.test(String(rawQuarryDie)) ? ("1" + rawQuarryDie) : String(rawQuarryDie);
 const quarryDuration = rqLvlTok >= 17 ? "24 hours" : rqLvlTok >= 9 ? "8 hours" : "1 hour";
 const routinesKnownCount = scoutStepTok["Routines Known"] && scoutStepTok["Routines Known"] !== "—" ? scoutStepTok["Routines Known"] : ((scoutLvlTok || lvl) >= 15 ? "3" : (scoutLvlTok || lvl) >= 7 ? "2" : "1");
 const kcLvlTok = _mcL("Sentinel", "Kinetic Combat", sentLvlTok);
 const kcStepTok = _cSt("Sentinel", sentLvlTok, kcLvlTok);
 const kineticCombatDie = kcStepTok["Kinetic Combat"] && kcStepTok["Kinetic Combat"] !== "—" ? kcStepTok["Kinetic Combat"] : (kcLvlTok >= 17 ? "d12" : kcLvlTok >= 13 ? "d10" : kcLvlTok >= 9 ? "d8" : kcLvlTok >= 5 ? "d6" : "d4");
 const kineticCombatMax = String(parseNumericStat(String(kineticCombatDie).replace(/^1?d/i, "")) || 4);
 const idealsKnownCount = sentStepTok["Ideals Known"] && sentStepTok["Ideals Known"] !== "—" ? sentStepTok["Ideals Known"] : ((sentLvlTok || lvl) >= 11 ? "4" : (sentLvlTok || lvl) >= 6 ? "3" : "2");
 const idealManifestsMax = sentStepTok["Ideal Manifests"] && sentStepTok["Ideal Manifests"] !== "—" ? sentStepTok["Ideal Manifests"] : ((sentLvlTok || lvl) >= 17 ? "4" : (sentLvlTok || lvl) >= 9 ? "3" : "2");
 const versatileCountVal = 2 + [5, 9, 13, 17].filter(req => (schLvlTok || lvl) >= req).length;
 const fighterVersatileCountVal = 2 + [5, 9, 13, 17].filter(req => (figLvlTok || lvl) >= req).length;
 const survivorHealVal = Math.max(0, 5 + conM);
 const halfLevelPlusWisChaModVal = Math.max(1, Math.floor((sentLvlTok > 0 ? sentLvlTok : lvl) / 2) + forceModVal);
 const twoXWisChaScoreVal = 2 * Math.max(Number(sc.Wisdom) || 10, Number(sc.Charisma) || 10);
 const highJumpWisChaVal = Math.max(0, 3 + 2 * Math.max(wisM, chaM));
 const rawModsMap = { wisChaMod: forceModVal, intMod: intM, wisMod: wisM, chaMod: chaM, strMod: strM, dexMod: dexM, conMod: conM };
 const manManeuverDCTok = Number(session?.statModifiers?.maneuverDC) || 0;
 const maneuverDCVal = supTokInfo ? (supTokInfo.generalDC || (8 + prof + genManMod + manManeuverDCTok)) : (8 + prof + genManMod + manManeuverDCTok);
 const physManeuverDCVal = supTokInfo ? supTokInfo.physicalDC : (8 + prof + physManMod + manManeuverDCTok);
 const mentManeuverDCVal = supTokInfo ? supTokInfo.mentalDC : (8 + prof + mentManMod + manManeuverDCTok);
 const genManeuverDCVal = supTokInfo ? supTokInfo.generalDC : (8 + prof + genManMod + manManeuverDCTok);
 const hasProfile = Boolean(profile && typeof profile === "object");
 const csSpec = opts?.castScaling || opts?.power?.effects?.castScaling || null;
 const csVals = csSpec ? resolveCastScalingValues(csSpec, opts?.castLevel ?? opts?.entry?.castLevel ?? opts?.power?.level ?? null, hasProfile ? profile : null) : null;
 const sCs = csVals ? s.replace(/\{([a-zA-Z0-9_]+)\}/g, (m, k) => (Object.prototype.hasOwnProperty.call(csVals, k) ? String(csVals[k]) : m)) : s;
 const needsCastInfo = /\{(?:force(?:Ability|DC|Attack|Mod|ModSigned|ModTerm|ModMin1)|halfForceMod|2xForceMod|lightForceMod|darkForceMod|scholarLevelPlusForceMod|tech(?:Ability|DC|Attack|Mod|ModSigned|ModTerm|ModMin1)|halfTechMod|halfMaxTechPowerLevel)\}/.test(sCs);
 const castInfo = (!_inCastingStats && hasProfile && needsCastInfo) ? castingStats(profile, session) : null;
 const needsForceCtx = /\{(?:force(?:Ability|DC|Attack|Mod|ModSigned|ModTerm|ModMin1)|halfForceMod|2xForceMod|lightForceMod|darkForceMod|scholarLevelPlusForceMod)\}/.test(sCs);
 const fcCtx = needsForceCtx ? resolveForceCastingContext(profile, session, opts ? { ...opts, casting: opts.casting || castInfo } : (castInfo ? { casting: castInfo } : null)) : null;
 const effForceModVal = (fcCtx && !fcCtx.isNullProfile) ? fcCtx.mod : ((castInfo && Number.isFinite(castInfo.forceMod)) ? castInfo.forceMod : forceModVal);
 const forceDCVal = (fcCtx && Number.isFinite(fcCtx.dc)) ? fcCtx.dc : (castInfo?.forceDC || (8 + prof + effForceModVal));
 const forceAttackVal = (fcCtx && Number.isFinite(fcCtx.attack)) ? fcCtx.attack : ((castInfo && Number.isFinite(castInfo.forceAttack)) ? castInfo.forceAttack : (prof + effForceModVal));
 const effTechAbility = castInfo?.techAbility || "Intelligence";
 const effTechModVal = (castInfo && Number.isFinite(castInfo.techMod)) ? castInfo.techMod : intM;
 const techDCVal = castInfo?.techDC || (8 + prof + effTechModVal);
 const techAttackVal = (castInfo && Number.isFinite(castInfo.techAttack)) ? castInfo.techAttack : (prof + effTechModVal);
 const normUnivChoice = normalizeUniversalForceAbility(opts?.choice || session?.universalForceAbility);
 const wisChaAb = hasProfile
 ? (normUnivChoice || (wisM >= chaM ? "Wisdom" : "Charisma"))
 : (normUnivChoice || "Wisdom or Charisma");
 const wisChaEffMod = hasProfile ? (wisChaAb === "Wisdom" ? wisM : chaM) : 0;
 const wisChaEffMin1 = Math.max(1, wisChaEffMod);
 const twoXForceModVal = effForceModVal < 0 ? ("\u2212" + Math.abs(2 * effForceModVal)) : String(2 * effForceModVal);
 const optChoiceStr = (opts && typeof opts.choice === "string" && opts.choice.trim()) ? opts.choice.trim() : "chosen-type";
 const halfMaxTechLvlVal = castInfo?.maxTechLevel >= 1 ? ("Level " + Math.max(1, Math.round(castInfo.maxTechLevel / 2))) : "½ Max Power Level";
 const walkVal = ((sCs.includes("{halfWalk}") || sCs.includes("{walkSpeed}")) && session) ? (speedBreakdown(profile, session).live || 30) : (speciesRecord(profile?.species)?.speed || 30);
 const halfWalkVal = Math.floor(walkVal / 10) * 5;
 const invBonusVal = sCs.includes("{investigationBonus}") ? (() => {
 if (!hasProfile) return "+Investigation";
 const tr = effectiveTraining(profile, session);
 const rank = tr.Investigation || 0;
 const skEff = resolveSkillEffects(profile, session, "Investigation", "Intelligence");
 const abMod = modifier(sc[skEff.effectiveAbility || "Intelligence"]);
 const man = Number(session?.statModifiers?.["skill:Investigation"]) || 0;
 return signed(Math.max(0, abMod + Math.floor(rank * prof) + (skEff.bonus || 0) + man));
 })() : "";
 const hasEffVal = opts?.entry != null && opts.entry.value !== undefined && opts.entry.value !== null && opts.entry.value !== "" && Number.isFinite(Number(opts.entry.value));
 const effValNum = hasEffVal ? Number(opts.entry.value) : null;
 const effectValue = hasEffVal ? String(effValNum) : "bonus";
 const effectValueSigned = hasEffVal ? signed(effValNum) : "+bonus";
 const _t = { effectValue, effectValueSigned, prof, proficiency: prof, profSigned: hasProfile ? signed(prof) : "+Proficiency Bonus", "2xProf": 2 * prof, "5xProf": 5 * prof, oneHalfProf: Math.floor(prof * 1.5), halfProf: Math.max(1, Math.floor(prof / 2)), halfProfUp: Math.max(1, Math.ceil(prof / 2)), halfProfFeet: String(Math.floor(prof / 2) * 5), level: lvl, scoutLevel: String((classLevelOf(profile, "Scout")) || lvl), halfScoutLevel: String(Math.max(1, Math.floor((scoutLvlTok || lvl) / 2))), scoutLevelPlusIntMod: Math.max(1, (scoutLvlTok || lvl) + intM), secondWindLevel: secondWindLvlTok, "5xLevel": 5 * lvl, halfLevel: Math.max(1, Math.floor(lvl / 2)), guardianLevel: guardLvlTok || lvl, guardianLevelPlusDexModTerm: modTerm((guardLvlTok || lvl) + dexM), wisChaAbility: wisChaAb, wisChaModSigned: hasProfile ? signed(wisChaEffMod) : "+Wisdom or Charisma modifier", halfGuardianLevel: String(Math.max(1, Math.floor((guardLvlTok || lvl) / 2))), ceilHalfLevel: Math.max(1, Math.ceil(lvl / 2)), levelPlusCon: Math.max(1, lvl + conM), levelPlusCha: Math.max(1, lvl + chaM), strMod: Math.max(1, strM), strModSigned: signed(strM), strModFloor0: Math.max(0, strM), strScore2x: String((Number(sc.Strength) || 10) * 2), highJump2x: Math.max(0, 3 + 2 * strM), halfStrConMod: String(Math.max(1, Math.floor(Math.max(strM, conM) / 2))), halfStrDexMod: String(Math.max(1, Math.floor(Math.max(strM, dexM) / 2))), halfStrMod: Math.max(1, Math.floor(strM / 2)), halfDexMod: Math.max(1, Math.floor(dexM / 2)), halfConMod: Math.max(1, Math.floor(conM / 2)), halfIntMod: Math.max(1, Math.floor(intM / 2)), halfIntModUp: Math.max(1, Math.ceil(intM / 2)), halfWisMod: Math.max(1, Math.floor(wisM / 2)), halfChaMod: Math.max(1, Math.floor(chaM / 2)), dexMod: dexM, dexModSigned: signed(dexM), dexAC: hasProfile ? String(10 + dexM) : "10 + Dexterity modifier", conMod: conM, conModSigned: signed(conM), conModTerm: modTerm(conM), conModMin1: Math.max(1, conM), survivorHeal: survivorHealVal, intMod: intM, intModSigned: signed(intM), intModTerm: modTerm(intM), intModMin1: Math.max(1, intM), intModFloor0: Math.max(0, intM), halfIntModFloor0: Math.max(0, Math.floor(intM / 2)), wisMod: Math.max(1, wisM), wisModSigned: signed(wisM), wisModMin1: Math.max(1, wisM), wisModFloor0: Math.max(0, wisM), wisScore: String(Number(sc.Wisdom) || 10), chaMod: Math.max(1, chaM), chaModSigned: signed(chaM), chaModMin1: Math.max(1, chaM), chaModTerm: modTerm(chaM), throwRange: Math.max(5, 30 + strM * 5), dcSTR: 8 + prof + strM, dcDEX: 8 + prof + dexM, dcCON: 8 + prof + conM, dcINT: 8 + prof + intM, intScorePlusProf: String((Number(sc.Intelligence) || 10) + prof), dcWIS: 8 + prof + wisM, dcCHA: 8 + prof + chaM, weaponAttackDC: "DC 8 + weapon attack bonus", weaponAbilityMod: "governing ability modifier", weaponHalfReload: "half reload ammo (minimum 2)", maneuverDC: maneuverDCVal, physicalManeuverDC: physManeuverDCVal, mentalManeuverDC: mentManeuverDCVal, generalManeuverDC: genManeuverDCVal, forceAbility: fcCtx ? fcCtx.ability : "Wisdom or Charisma", forceDC: hasProfile ? String(forceDCVal) : "Force DC", forceAttack: hasProfile ? signed(forceAttackVal) : "+force attack", techAbility: effTechAbility, techDC: hasProfile ? String(techDCVal) : "Tech DC", techAttack: hasProfile ? signed(techAttackVal) : "+tech attack", techModSigned: hasProfile ? signed(effTechModVal) : "+techcasting modifier", techModTerm: hasProfile ? modTerm(effTechModVal) : " + techcasting modifier", techModMin1: hasProfile ? String(Math.max(1, effTechModVal)) : "techcasting modifier (minimum 1)", halfTechMod: hasProfile ? String(Math.max(1, Math.floor(effTechModVal / 2))) : "half techcasting modifier (minimum 1)", techMod: hasProfile ? String(effTechModVal) : "techcasting modifier", halfMaxTechPowerLevel: halfMaxTechLvlVal, wisChaMod: hasProfile ? String(wisChaEffMin1) : "Wisdom or Charisma modifier", forceModSigned: hasProfile ? signed(effForceModVal) : "+forcecasting modifier", forceModTerm: hasProfile ? modTerm(effForceModVal) : " + forcecasting modifier", forceModMin1: hasProfile ? String(Math.max(1, effForceModVal)) : "forcecasting modifier (minimum 1)", halfForceMod: hasProfile ? String(Math.max(1, Math.floor(effForceModVal / 2))) : "half forcecasting modifier (minimum 1)", "2xForceMod": hasProfile ? twoXForceModVal : "twice your forcecasting modifier", lightForceMod: hasProfile ? String(fcCtx ? fcCtx.lightMod : wisM) : "Wisdom modifier", darkForceMod: hasProfile ? String(fcCtx ? fcCtx.darkMod : chaM) : "Charisma modifier", forceMod: hasProfile ? String(effForceModVal) : "forcecasting modifier", focusAttack: signed(prof + focusAbMod + manFocusAtk), focusModSigned: focusAbMod ? signed(focusAbMod) : "", focusModMin1: Math.max(1, focusAbMod), monkLevelPlusDexModTerm: modTerm((monkLvlTok || lvl) + dexM), halfMonkLevelPlusFocusMod: String(Math.max(1, Math.floor((monkLvlTok || lvl) / 2) + focusAbMod)), halfOperativeLevelPlusChaMod: String(Math.max(1, Math.floor((opLvlTok || lvl) / 2) + chaM)), caAbility: caAb, caMod, halfCaMod: Math.max(1, Math.floor(caMod / 2)), quarterScholarPlusProf: String(Math.floor((schLvlTok || lvl) / 4) + prof), scholarLevel: schLvlTok || lvl, scholarLevelPlusForceMod: Math.max(1, (schLvlTok || lvl) + effForceModVal), halfScholarLevelPlusCaMod: String(Math.max(1, Math.floor((schLvlTok || lvl) / 2) + caMod)), "2xCaMod": Math.max(2, 2 * caMod), maneuverMod: Math.max(1, genManMod), versatileCount: versatileCountVal, fighterVersatileCount: fighterVersatileCountVal, fighterLevel: figLvlTok || lvl, halfFighterLevel: String(Math.max(1, Math.floor((figLvlTok || lvl) / 2))), fighterLevelPlusChaMod: Math.max(1, (figLvlTok || lvl) + chaM), halfLevelPlusWisChaMod: halfLevelPlusWisChaModVal, "2xWisChaScore": twoXWisChaScoreVal, highJumpWisCha: highJumpWisChaVal, sneakAttackDice, halfSneakAttackDiceUp, halfSneakAttackDiceDown, skillsExploitUses, supQty: supQtyTok, sageAdviceReset, calmAndCollectedUses, focusDC, halfFocusModMin1: Math.max(1, Math.floor(focusAbMod / 2)), monkLevelPlusFocusMod: String(Math.max(1, focusAbMod) + (monkLvlTok || lvl)), maDie, martialArtsDie: maDie, auraRadius, routineRadius, supDie: (!sCs.includes("{supMinRoll}") && !/minimum roll threshold/i.test(sCs) && supTokInfo?.minRollThreshold > 0) ? formatDieWithMin(supDie, supTokInfo.minRollThreshold) : supDie, supMinRoll, physicalManeuverModSigned: signed(physManMod), mentalManeuverModSigned: signed(mentManMod), generalManeuverModSigned: signed(genManMod), physicalManeuverModTerm: modTerm(physManMod), mentalManeuverModTerm: modTerm(mentManMod), generalManeuverModTerm: modTerm(genManMod), physicalManeuverModMin0: Math.max(0, physManMod), mentalManeuverModMin0: Math.max(0, mentManMod), generalManeuverModMin0: Math.max(0, genManMod), physicalManeuverMod: physManMod, mentalManeuverMod: mentManMod, generalManeuverMod: genManMod, encouragingSpeechAllies: encouragingAllies, rageDamage: rageDmgVal, berserkerLevel: String((classLevelOf(profile, "Berserker")) || lvl), halfBerserkerLevelPlusChaMod: String(Math.max(1, Math.floor((((classLevelOf(profile, "Berserker")) || lvl)) / 2) + chaM)), consularLevel: consLvlTok || lvl, halfConsularLevel: String(Math.max(1, Math.floor((consLvlTok || lvl) / 2))), "5xConsularLevel": String(5 * (consLvlTok || lvl)), forceBarrierMax: Math.max(1, 2 * (consLvlTok || lvl) + forceModVal), halfConsularLevelPlusForceMod: String(Math.max(1, Math.floor((consLvlTok || lvl) / 2) + forceModVal)), forceRecoveryAmount: forceRecVal, forceShieldUses, potentAptitudeDie, potentAptitudeUses, infuseBonus, engineerLevel: engLvlTok || lvl, "5xEngineerLevel": String(5 * (engLvlTok || lvl)), halfEngineerLevel: String(Math.max(1, Math.floor((engLvlTok || lvl) / 2))), engineerLevelPlusIntMod: Math.max(1, (engLvlTok || lvl) + intM), engineerLevelPlusIntModTerm: modTerm((engLvlTok || lvl) + intM), engineerLevelPlusConModTerm: modTerm((engLvlTok || lvl) + conM), engineerModSlots, actionSurgeUses, indomitableUses, guardianSpiritAC, channelForceUses, focusedStrikesMax, focusedStrikesMaxPoints, guardianMaxPowerLevel, aurasKnownCount, dexPlusLevelSigned, dexPlusLevelTerm, slowFallReduction, quarryDie, quarryDuration, personalBarrierMax: Math.max(1, 2 * (scoutLvlTok || lvl) + intM), routinesKnownCount, kineticCombatDie, kineticCombatMax, sentinelLevel: sentLvlTok || lvl, halfSentinelLevel: String(Math.max(1, Math.floor((sentLvlTok || lvl) / 2))), sentinelLevelPlusDexModTerm: modTerm((sentLvlTok || lvl) + dexM), idealsKnownCount, idealManifestsMax, halfWalk: halfWalkVal, walkSpeed: walkVal, investigationBonus: invBonusVal, choice: optChoiceStr };
 return sCs
 .replace(/8\s*\+\s*\{(?:prof|proficiency)\}\s*\+\s*\{(wisChaMod|intMod|wisMod|chaMod|strMod|dexMod|conMod)\}/g, (_, k) => String(8 + prof + rawModsMap[k]))
 .replace(/\{([a-zA-Z0-9_]+)\}/g, (m, k) => (Object.prototype.hasOwnProperty.call(_t, k) ? String(_t[k]) : m))
 .replace(/(\d+)\s*×\s*(\d+)/g, (_, a, b) => String(Number(a) * Number(b)))
 .replace(/(?<![a-zA-Z0-9_.\uE000-\uE003×*/+\-\u2212])(?<![\uE000-\uE003×*/\-\u2212]\s+)(\d+(?:\s+[+\-\u2212]\s+[-\u2212]?\d+)+)(?!\s*[×*/]|\s*d\d|[\d.\-\u2013])/g, (expr, _g1, offset, full) => {
  const prev = full.slice(Math.max(0, offset - 4), offset);
  const tokens = expr.trim().split(/\s+/);
  let total = Number(tokens[0]);
  let hasSub = false;
  for (let i = 1; i + 1 < tokens.length; i += 2) {
   const op = tokens[i];
   if (op !== "+") hasSub = true;
   const val = Number(tokens[i + 1].replace("\u2212", "-"));
   total += op === "+" ? val : -val;
  }
  if (/\+\s+$/.test(prev) && (total < 0 || hasSub)) return expr;
  return total < 0 ? ("\u2212" + Math.abs(total)) : String(total);
 })
 .replaceAll("\uE000", "×")
 .replaceAll("\uE001", "+")
 .replaceAll("\uE002", "-")
 .replaceAll("\uE003", "\u2212");
}
function safeInterpolateRuleTokens(str, profile = null, session = null, opts = null) {
 const raw = String(str ?? "");
 if (!raw || !raw.includes("{")) return raw;
 try {
 return interpolateRuleTokens(raw, profile, session, opts);
 } catch {
 return raw;
 }
}
const _parsePropertySpecCache = new Map();
function parsePropertySpec(value) {
 if (typeof value === "string") {
 const cached = _parsePropertySpecCache.get(value);
 if (cached) return cached;
 }
 const raw = String(value || "").trim();
 const parenthetical = raw.match(/\(([^)]+)\)/)?.[1]?.trim() || "";
 const rawName = raw.replace(/\s*\([^)]*\)/g, "").trim();
 const number = rawName.match(/\s+(\d+)\s*$/);
 const spec = Object.freeze({ parenthetical, number: number ? Number(number[1]) : null, name: rawName.replace(/\s+\d+\s*$/, "") });
 if (typeof value === "string" && _parsePropertySpecCache.size < 4096) _parsePropertySpecCache.set(value, spec);
 return spec;
}
function resolvePropertyTokens(value, number, parenthetical) {
 if (value === "$param") return number;
 if (value === "$paren") return parenthetical;
 if (typeof value === "string") return value.replaceAll("$param", number ?? "").replaceAll("$paren", parenthetical);
 if (Array.isArray(value)) return value.map(entry => resolvePropertyTokens(entry, number, parenthetical));
 if (value && typeof value === "object") {
 return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, resolvePropertyTokens(entry, number, parenthetical)]));
 }
 return value;
}
const _weaponPropertyProfileCache = new Map();
function _propertyListCacheKey(properties) {
 if (!Array.isArray(properties)) return null;
 if (properties.length === 0) return "";
 let key = "";
 for (let i = 0; i < properties.length; i++) {
 if (typeof properties[i] !== "string") return null;
 key += (i ? "\u0001" : "") + properties[i];
 }
 return key;
}
function weaponPropertyProfile(properties) {
 const _cacheKey = _propertyListCacheKey(properties);
 if (_cacheKey !== null) {
 const _hit = _weaponPropertyProfileCache.get(_cacheKey);
 if (_hit) return _hit;
 }
 const effects = (properties || []).flatMap(value => {
 const spec = parsePropertySpec(value);
 const record = weaponPropertyRules.get(normalizeName(spec.name));
 const effNum = (spec.number !== null && Number.isFinite(spec.number))
 ? spec.number
 : (record?.defaultParam !== undefined ? record.defaultParam : spec.number);
 const effParen = spec.parenthetical || record?.defaultParen || "";
 return (record?.effects || []).map(effect => ({
 ...resolvePropertyTokens(effect, effNum, effParen), property: record.name
 }));
 });
 const typed = effects.filter(effect => effect.type === "weaponRule");
 const pick = kind => typed.find(effect => effect.kind === kind)?.params;
 const restriction = pick("fireModeRestriction");
 const modes = typed.filter(effect => effect.kind === "fireMode" && (!restriction || restriction.modes.includes(effect.params.mode)));
 const double = pick("doubleWeapon");
 const offhand = double?.offhandDamage ? (() => { try { const p = parseDiceFormula(double.offhandDamage, { allowSuffix: true }); return p.count > 0 ? p : null; } catch { return null; } })() : null;
 const light = pick("lightOverride");
 const illuminationBase = pick("illumination");
 const abilityChoices = typed.filter(effect => effect.kind === "abilityChoice").map(effect => effect.params);
 const modalRaw = pick("modal")?.modes || "";
 const modalModes = modalRaw
 ? modalRaw.split(/,|\band\b/i)
 .map(s => s.trim().replace(/^tech-staff$/i, "techstaff").replace(/^double-saber$/i, "doublesaber"))
 .filter(Boolean)
 : [];
 const ammunition = pick("ammunition") || null;
 const thrown = pick("thrown") || null;
 const specialParams = pick("special") || null;
 const rangeCandidates = [
 pick("range")?.range,
 ammunition?.range,
 thrown?.range,
 specialParams?.range,
 ...(properties || []).map(value => parsePropertySpec(value).parenthetical)
 ].filter(Boolean);
 const range = rangeCandidates.find(value => /^(?:range\s+)?\d+(?:\s*\/\s*\d+)?$/i.test(value));
 const rangeMatch = range?.match(/^(?:range\s+)?(\d+)(?:\s*\/\s*(\d+))?$/i);
 const rangeSpec = rangeMatch
 ? (rangeMatch[2]
 ? { normal: Number(rangeMatch[1]), long: Number(rangeMatch[2]), text: rangeMatch[1] + "/" + rangeMatch[2] }
 : { normal: Number(rangeMatch[1]), long: null, text: rangeMatch[1] })
 : null;
 const reachBonus = typed
 .filter(effect => effect.kind === "reach" && Number.isFinite(effect.params?.bonusFeet))
 .reduce((sum, effect) => sum + effect.params.bonusFeet, 0);
 const keen = effects
 .filter(effect => effect.type === "critMod" && Number.isFinite(effect.critRangeDelta))
 .reduce((sum, effect) => sum + effect.critRangeDelta, 0);
 const strengthReq = typed.find(effect => effect.kind === "abilityReq" && effect.params.ability === "Strength")?.params || null;
 const smartRaw = pick("smartStats")?.values || "";
 const smartParts = smartRaw.match(/^(\d+)\s*(?:\/|,)\s*\+?(\d+)$/);
 const smart = smartParts ? { dexScore: Number(smartParts[1]), proficiencyBonus: Number(smartParts[2]) } : null;
 const switchRaw = pick("switch")?.alternateDamage || "";
 const switchParsed = switchRaw ? (() => { try { const p = parseDiceFormula(switchRaw, { allowSuffix: true }); return p.count > 0 ? p : null; } catch { return null; } })() : null;
 const switchTypes = switchParsed?.suffix ? switchParsed.suffix.split("/").map(s => s.trim().toLowerCase()).filter(Boolean) : [];
 const switchSpec = switchParsed && switchTypes.length
 ? { dice: switchParsed.count, die: switchParsed.die, types: switchTypes, type: switchTypes[0] }
 : null;
 const versatileRaw = pick("versatile")?.twoHandedDamage || "";
 const versatileParsed = versatileRaw ? (() => { try { const p = parseDiceFormula(versatileRaw); return p.count > 0 ? p : null; } catch { return null; } })() : null;
 const versatile = versatileParsed ? { dice: versatileParsed.count, die: versatileParsed.die } : null;
 const vicious = effects
 .filter(effect => effect.type === "attackDamageMod" && Number.isFinite(Number(effect.viciousBonusOnMaxDie)) && effect.viciousBonusOnMaxDie !== "")
 .reduce((sum, effect) => sum + Number(effect.viciousBonusOnMaxDie), 0);
 const _wppOut = {
 modes, restriction, range, rangeSpec, ammunition, modalModes, reachBonus, keen,
 heavy: typed.some(effect => effect.kind === "heavy"),
 lightWeapon: Boolean(pick("light")),
 interlocking: pick("interlocking") || null,
 finesse: abilityChoices.find(params => params.mode !== "mighty")?.abilities || null,
 mighty: abilityChoices.find(params => params.mode === "mighty")?.abilities || null,
 dexterityMin: typed.find(effect => effect.kind === "abilityReq" && effect.params.ability === "Dexterity")?.params.minScore,
 strengthMin: strengthReq?.minScore,
 strengthBlocksFireModes: strengthReq?.blocksFireModes || [],
 fixed: pick("fixedGrip"),
 doubleProp: double ? (offhand ? { dice: offhand.count, die: offhand.die, type: offhand.suffix ? offhand.suffix.toLowerCase() : undefined } : {}) : null,
 light,
 illumination: illuminationBase && !light?.suppress ? light || illuminationBase : null,
 luminousSuppressed: Boolean(illuminationBase && light?.suppress),
 conversion: typed.find(effect => effect.kind === "saveConversion"),
 outcomes: typed.filter(effect => effect.kind === "hitOutcome"),
 conditionRules: effects.filter(effect => effect.type === "conditionRule"),
 modifiesActions: [...new Set(effects.flatMap(effect => Array.isArray(effect.modifiesActions) ? effect.modifiesActions : []))],
 reload: pick("reload")?.shots,
 returning: Boolean(pick("returning")),
 silent: Boolean(pick("silent")),
 smart,
 special: Boolean(specialParams),
 specialRange: specialParams?.range || "",
 specialized: pick("specialized")?.bypassesProperty || "",
 switchSpec,
 thrown,
 twoHanded: Boolean(pick("twoHanded")),
 versatile,
 vicious,
 defensive: effects.find(effect => effect.tradeoff?.kind === "defensive"),
 reckless: effects.find(effect => effect.tradeoff?.kind === "reckless"),
 dire: effects.find(effect => effect.tradeoff?.kind === "dire"),
 piercing: effects.find(effect => effect.tradeoff?.kind === "piercing"),
 brutal: effects.filter(effect => effect.type === "critMod" && Number.isFinite(effect.brutalDice))
 };
 Object.freeze(_wppOut);
 if (_cacheKey !== null && _weaponPropertyProfileCache.size < 4096) _weaponPropertyProfileCache.set(_cacheKey, _wppOut);
 return _wppOut;
}
const _armorPropertyProfileCache = new Map();
function armorPropertyProfile(properties) {
 const _cacheKey = _propertyListCacheKey(properties);
 if (_cacheKey !== null) {
 const _hit = _armorPropertyProfileCache.get(_cacheKey);
 if (_hit) return _hit;
 }
 let anchor = false;
 let interlocking = 0;
 let lambent = false;
 let imbalanced = false;
 let versatile = 0;
 let versatileProp = "";
 let strengthMin = 0;
 let absorptive = 0;
 let spikedProp = "";
 let barbedProp = "";
 let magneticDC = 0;
 let reactiveVal = 0;
 let responsiveVal = 0;
 let chargingMax = 0;
 let obtrusive = false;
 const defenseSummaries = [];
 for (const raw of (properties || [])) {
 const spec = parsePropertySpec(raw);
 const rule = propertyRule(spec.name, "Armor");
 if (!rule) continue;
 const key = normalizeName(rule.name);
 const param = Number.isFinite(spec.number) ? spec.number : (Number.isFinite(rule.defaultParam) ? rule.defaultParam : null);
 const paren = spec.parenthetical || rule.defaultParen || "";
 const effs = (rule.effects || []).map(effect => resolvePropertyTokens(effect, param, paren));
 if (rule.defenseSummary) defenseSummaries.push(String(raw));
 if (key === "anchor") anchor = true;
 if (key === "interlocking") interlocking = Math.max(interlocking, Number(param) || 1);
 if (key === "lambent") lambent = true;
 if (key === "imbalanced") imbalanced = true;
 if (key === "spiked" && !spikedProp) spikedProp = String(raw);
 if (key === "barbed" && !barbedProp) barbedProp = String(raw);
 if (key === "magnetic") magneticDC = Math.max(magneticDC, Number(param) || 1);
 if (key === "reactive") reactiveVal = Math.max(reactiveVal, Number(param) || 1);
 if (key === "responsive") responsiveVal = Math.max(responsiveVal, Number(param) || 1);
 if (key === "obtrusive") obtrusive = true;
 if (key === "versatile" && !versatileProp) versatileProp = String(raw);
 for (const e of effs) {
 if (e.type === "acBonus" && key === "versatile") {
 versatile = Math.max(versatile, Number(e.value) || Number(param) || 1);
 } else if (e.type === "weaponRule" && e.kind === "abilityReq" && e.params?.ability === "Strength") {
 const req = Number(e.params?.minScore) || Number(param) || 0;
 if (req > strengthMin) strengthMin = req;
 } else if (e.type === "damageReduction" && key === "absorptive") {
 absorptive += Number(e.amount) || Number(param) || 1;
 } else if (e.type === "resourcePool" && e.id === "armor_charging") {
 chargingMax += Number(e.max) || Number(param) || 1;
 }
 }
 }
 const _appOut = {
 anchor, interlocking, lambent, imbalanced, versatile, versatileProp,
 strengthMin, absorptive, spikedProp, barbedProp, magneticDC, reactiveVal, responsiveVal, chargingMax, obtrusive,
 defenseSummaries
 };
 Object.freeze(_appOut);
 if (_cacheKey !== null && _armorPropertyProfileCache.size < 4096) _armorPropertyProfileCache.set(_cacheKey, _appOut);
 return _appOut;
}
function activeWeaponRule(item) {
 if (item && item._conjuredRule) return { rule: item._conjuredRule, modalModes: [], modalModeName: "" };
 const base = itemRule(item.name, item);
 if (!base) return {};
 const modalModes = parseModalModes(base.properties);
 const index = modalModes.length ? Math.max(0, Number(item.modalIndex) || 0) % modalModes.length : -1;
 const modalModeName = modalModes[index] || "";
 const mode = modalModeName ? itemRule(modalModeName) : null;
 const active = mode ? { ...mode, name: base.name,
 proficiencyClassification: base.classification,
 baseClassification: base.classification,
 baseCost: base.cost,
 baseWeight: base.weight,
 baseSource: base.source,
 secondaryClassifications: base.secondaryClassifications || [],
 properties: [...(mode.properties || []), ...(base.properties || []).filter(property => normalizeName(parsePropertySpec(property).name) === "modal")],
 effects: [...(base.effects || []), ...(mode.effects || [])]
 } : base;
 return { rule: active, modalModes, modalModeName };
}
function weaponDefenseEntry(session, item, properties) {
 const cap = properties.defensive?.tradeoff.maxPenalty;
 if (!(cap > 0) || !item.equipped || item.id == null) return null;
 return (session?.effects || []).find(entry => entry.weaponDefense?.itemId === item.id &&
 Number.isInteger(entry.weaponDefense.amount) && entry.weaponDefense.amount > 0 && entry.weaponDefense.amount <= cap) || null;
}
function weaponRecklessEntry(session, item, properties) {
 const cap = properties.reckless?.tradeoff.maxPenalty;
 if (!(cap > 0) || !item.equipped || item.id == null) return null;
 return (session?.effects || []).find(entry => entry.weaponReckless?.itemId === item.id &&
 Number.isInteger(entry.weaponReckless.amount) && entry.weaponReckless.amount > 0 && entry.weaponReckless.amount <= cap) || null;
}
function startWeaponTurn(session) {
 delete session.weaponAttackStarted;
 session.effects = (session.effects || []).filter(entry => !entry.weaponDefense && !entry.weaponReckless);
}
function recordWeaponAttack(session, item, defensive, amount = 0, phase = "ownTurn", reckless = null, recklessAmount = 0) {
 if (phase !== "ownTurn") return;
 if (!session.weaponAttackStarted && item?.equipped && item.id != null && Number.isInteger(amount) &&
 amount > 0 && amount <= (defensive?.tradeoff.maxPenalty || 0)) {
 session.effects.push({
 id: newID(), name: item.name + " Defensive",
 weaponDefense: { itemId: item.id, amount }, durationSpec: defensive.durationSpec,
 source: { kind: "property", propertyKind: "weaponProperty", name: "Defensive", parent: { kind: "equipment", name: item.name, itemId: item.id } },
 note: "+" + amount + " AC and −" + amount + " to attack and damage with this weapon until the start of your next turn"
 });
 }
 if (!session.weaponAttackStarted && item?.equipped && item.id != null && Number.isInteger(recklessAmount) &&
 recklessAmount > 0 && recklessAmount <= (reckless?.tradeoff.maxPenalty || 0)) {
 session.effects.push({
 id: newID(), name: item.name + " Reckless",
 weaponReckless: { itemId: item.id, amount: recklessAmount }, durationSpec: reckless.durationSpec,
 source: { kind: "property", propertyKind: "weaponProperty", name: "Reckless", parent: { kind: "equipment", name: item.name, itemId: item.id } },
 note: "−" + recklessAmount + " AC and +" + recklessAmount + " to attack and damage with this weapon until the start of your next turn"
 });
 }
 session.weaponAttackStarted = true;
}
function weaponLoadedShots(item, capacity, mode = "") {
 if (!Number.isInteger(capacity) || capacity < 1) return null;
 const loaded = item.weaponLoad?.[mode];
 return Number.isInteger(loaded) ? Math.max(0, Math.min(capacity, loaded)) : capacity;
}
function setWeaponLoadedShots(item, mode, value) {
 item.weaponLoad = { ...item.weaponLoad, [mode]: value };
}
function weaponAttackOptions(stats) {
 const properties = stats.weaponProperties;
 const usesAmmo = Boolean(stats.ranged || stats.effectiveReload > 0);
 const options = properties?.restriction ? [] : [{
 key: "standard",
 label: stats.noAttackRoll ? "Use" : "Attack",
 ammoCost: usesAmmo ? 1 : 0,
 ...(stats.noAttackRoll ? { noAttackRoll: true } : {})
 }];
 if (stats.ranged) {
 const blockedModes = stats.strShort ? (properties?.strengthBlocksFireModes || []) : [];
 for (const mode of properties?.modes || []) {
 const params = mode.params;
 if (blockedModes.includes(params.mode)) continue;
 options.push({ ...params, key: params.mode, label: mode.property, saveDC: params.saveAbility ? 8 + stats.toHit : null });
 }
 }
 if (stats.ranged && stats.improvisedMelee) {
 const imp = stats.improvisedMelee;
 options.push({
 key: "improvisedMelee",
 label: imp.label || "Improvised Melee",
 ammoCost: 0,
 melee: true,
 ability: imp.ability || "Strength",
 proficient: imp.proficient !== false,
 dice: imp.dice || 1,
 die: imp.die || 4,
 improvisedDie: imp.dieText || ((imp.dice || 1) + "d" + (imp.die || 4)),
 damageType: imp.damageType || "kinetic",
 ...(imp.sourceName ? { sourceName: imp.sourceName } : {})
 });
 }
 const conversion = stats.melee && properties?.conversion;
 if (conversion) {
 const params = conversion.params;
 options.push({ ...params, key: "conversion", label: conversion.property, ammoCost: 0,
 saveDC: Number.isFinite(params.dcCap) ? Math.min(8 + stats.toHit, params.dcCap) : null,
 durationSpec: conversion.durationSpec,
 ...(conversion.turnTriggers?.length ? { turnTriggers: conversion.turnTriggers } : {}) });
 }
 return options;
}
function weaponConcentrationDC(outcome, damageTaken) {
 if (outcome?.trigger !== "concentrationSave" || !Number.isFinite(damageTaken) || damageTaken <= 0) return null;
 return Math.max(outcome.dcFloor, Math.floor(damageTaken * outcome.damageMultiplier));
}
function propertyRule(propString, category = "") {
 const raw = String(propString || "").trim();
 if (!raw || raw === "—") return null;
 const isArmor = category === "Armor" || category === "Shield";
 const isFocus = category === "Focus" || category === "DataRecordingAndStorage";
 const order = isFocus
 ? [focusPropertyRules, weaponPropertyRules, armorPropertyRules]
 : (isArmor ? [armorPropertyRules, weaponPropertyRules, focusPropertyRules] : [weaponPropertyRules, armorPropertyRules, focusPropertyRules]);
 const base = normalizeName(parsePropertySpec(raw).name);
 const firstWord = base.split(/\s+/)[0];
 for (const map of order) {
 const hit = map.get(base) || map.get(firstWord);
 if (hit) return hit;
 }
 return null;
}
const featureCache = new Map();
function readFeatures(text) {
 if (!text) return new Map();
 const records = new Map();
 const sections = String(text).replaceAll("\r", "").split(/^#{3,4} /m).slice(1);
 for (const section of sections) {
 const newline = section.indexOf("\n");
 if (newline < 0) continue;
 records.set(normalizeName(section.slice(0, newline).trim()), section.slice(newline + 1).trim());
 }
 return records;
}
function parsedClassFeatures(className) {
 const key = "class:" + normalizeName(className);
 if (!featureCache.has(key)) {
 const cls = classRecord(className);
 if (!cls) return new Map();
 featureCache.set(key, readFeatures(cls.rules || ""));
 }
 return featureCache.get(key);
}
function parsedArchetypeFeatures(archetypeName, className = "") {
 const key = "arch:" + normalizeName(className) + ":" + normalizeName(archetypeName);
 if (!featureCache.has(key)) {
 const arch = archetypeRecord(archetypeName, className);
 if (!arch) return new Map();
 featureCache.set(key, readFeatures(arch.rules || ""));
 }
 return featureCache.get(key);
}
function classRule(profileOrName, featureName) {
 if (featureName === undefined) {
 const prof = typeof app !== "undefined" ? app?.character?.profile : null;
 if (prof) return classRule(prof, profileOrName);
 return parsedClassFeatures("Berserker").get(normalizeName(profileOrName)) || "";
 }
 const key = normalizeName(featureName);
 if (typeof profileOrName === "string") {
 return parsedClassFeatures(profileOrName).get(key) || "";
 }
 if (!profileOrName) return "";
 const primary = profileOrName.className;
 if (primary) {
 const hit = parsedClassFeatures(primary).get(key);
 if (hit) return hit;
 }
 for (const cEntry of characterClasses(profileOrName)) {
 if (!cEntry?.name || normalizeName(cEntry.name) === normalizeName(primary)) continue;
 const hit = parsedClassFeatures(cEntry.name).get(key);
 if (hit) return hit;
 }
 return "";
}
function approachRule(profileOrName, sessionOrFeature, maybeFeature) {
 if (sessionOrFeature === undefined) {
 const prof = typeof app !== "undefined" ? app?.character?.profile : null;
 const sess = typeof app !== "undefined" ? app?.character?.session : null;
 return parsedArchetypeFeatures(sess?.approach || "", prof?.className || "").get(normalizeName(profileOrName)) || "";
 }
 if (maybeFeature === undefined) {
 return parsedArchetypeFeatures(profileOrName, "").get(normalizeName(sessionOrFeature)) || "";
 }
 return parsedArchetypeFeatures(sessionOrFeature?.approach || "", profileOrName?.className || "").get(normalizeName(maybeFeature)) || "";
}
function characterClasses(profile, session = null) {
 if (!profile) return [];
 const rawList = Array.isArray(profile.classes) && profile.classes.length
 ? profile.classes
 : (profile.className ? [{ name: profile.className, levels: Number(profile.level) || 1, archetype: profile.approach || "", isStarting: true }] : []);
 const out = [];
 const approachesMap = session?.approaches && typeof session.approaches === "object" ? session.approaches : null;
 for (let i = 0; i < rawList.length; i++) {
 const item = rawList[i];
 if (!item || !item.name) continue;
 const rec = classRecord(item.name);
 const name = rec?.name || item.name;
 const levels = Math.max(1, Number(item.levels ?? item.level) || 1);
 const isStarting = item.isStarting !== undefined ? Boolean(item.isStarting) : (i === 0);
 let archName = "";
 if (approachesMap) {
 const matchedKey = Object.keys(approachesMap).find(k => normalizeName(k) === normalizeName(name));
 if (matchedKey && approachesMap[matchedKey]) archName = approachesMap[matchedKey];
 }
 if (!archName && isStarting && session?.approach) archName = session.approach;
 if (!archName && item.archetype) archName = typeof item.archetype === "string" ? item.archetype : (item.archetype?.name || "");
 if (!archName && isStarting && profile.approach) archName = profile.approach;
 const archRec = archName ? archetypeRecord(archName, name) : null;
 out.push({
 name,
 levels,
 hitDie: item.hitDie || rec?.hitDie || 8,
 archetype: archRec?.name || archName || "",
 archetypeFlavor: item.archetypeFlavor || rec?.archetypeFlavorName || "Archetype",
 isStarting,
 record: rec,
 archetypeRecord: archRec
 });
 }
 return out;
}
function hasClass(profile, targetClass) {
 return classLevelOf(profile, targetClass) > 0;
}
function formatClassSummary(profile, session = null) {
 const entries = characterClasses(profile, session);
 if (!entries.length) return profile?.className || "";
 if (entries.length === 1) return entries[0].name;
 return entries.map(c => c.name + " " + c.levels).join(" / ");
}
function formatMulticlassPrerequisites(clsOrName) {
 const cls = typeof clsOrName === "string" ? (classRecord(clsOrName)) : clsOrName;
 const reqs = Array.isArray(cls?.multiclassPrerequisites) ? cls.multiclassPrerequisites : [];
 if (!reqs.length) return "None";
 return reqs.map(clause => {
 const abs = Array.isArray(clause.abilities) ? clause.abilities : [];
 const min = Number(clause.min) || 13;
 return abs.join(" or ") + " " + min;
 }).join(", ");
}
function checkClassMulticlassPrerequisite(profile, session, clsOrName) {
 const cls = typeof clsOrName === "string" ? (classRecord(clsOrName)) : clsOrName;
 if (!cls) return { met: false, className: String(clsOrName || ""), requirementsText: "", unmetText: "Unknown class" };
 const reqs = Array.isArray(cls.multiclassPrerequisites) ? cls.multiclassPrerequisites : [];
 const requirementsText = formatMulticlassPrerequisites(cls);
 if (!reqs.length) return { met: true, className: cls.name, requirementsText, unmetText: "" };
 if (isPrerequisitesDisabled(profile, session)) {
 return { met: true, className: cls.name, requirementsText, unmetText: "", bypassed: true };
 }
 const scores = profile ? effectiveScores(profile, session) : (profile?.scores || {});
 const unmetParts = [];
 for (const clause of reqs) {
 const abs = Array.isArray(clause.abilities) ? clause.abilities : [];
 const min = Number(clause.min) || 13;
 const metClause = abs.some(ab => (Number(scores[ab]) || 0) >= min);
 if (!metClause) {
 const curDesc = abs.map(ab => ab + " " + (Number(scores[ab]) || 0)).join(" / ");
 unmetParts.push(abs.join(" or ") + " " + min + " (current: " + curDesc + ")");
 }
 }
 return {
 met: unmetParts.length === 0,
 className: cls.name,
 requirementsText,
 unmetText: unmetParts.join("; ")
 };
}
function checkMulticlassEligibility(profile, session, targetClassName) {
 const targetCls = classRecord(targetClassName);
 if (!profile || !targetCls) {
 return { eligible: false, currentMet: false, targetMet: false, currentUnmet: [], targetUnmet: [], requirementsText: "", reason: "Invalid character or class." };
 }
 const existing = characterClasses(profile, session);
 if (existing.some(c => normalizeName(c.name) === normalizeName(targetCls.name))) {
 return {
 eligible: false,
 currentMet: true,
 targetMet: true,
 currentUnmet: [],
 targetUnmet: [],
 requirementsText: formatMulticlassPrerequisites(targetCls),
 reason: "Already has levels in " + targetCls.name + "."
 };
 }
 const currentUnmet = [];
 for (const cEntry of existing) {
 const res = checkClassMulticlassPrerequisite(profile, session, cEntry.record || cEntry.name);
 if (!res.met) currentUnmet.push(res);
 }
 const targetRes = checkClassMulticlassPrerequisite(profile, session, targetCls);
 const targetUnmet = targetRes.met ? [] : [targetRes];
 const reasons = [];
 for (const u of currentUnmet) reasons.push("Current class " + u.className + " requires " + u.unmetText);
 if (!targetRes.met) reasons.push(targetCls.name + " requires " + targetRes.unmetText);
 return {
 eligible: currentUnmet.length === 0 && targetRes.met,
 currentMet: currentUnmet.length === 0,
 targetMet: targetRes.met,
 currentUnmet,
 targetUnmet,
 requirementsText: targetRes.requirementsText,
 reason: reasons.join(" · ")
 };
}
function classExtraAttackCount(clsRec, classLevel, archRec = null) {
 const lvl = Math.max(0, Number(classLevel) || 0);
 if (lvl <= 0) return 1;
 let best = 1;
 const _scanEffects = effs => {
 for (const ef of (Array.isArray(effs) ? effs : [])) {
 if (!ef || ef.type !== "combatTrait" || ef.kind !== "extraAttack") continue;
 const minL = Number(ef.when?.minLevel || ef.when?.minClassLevel || 1);
 const maxL = Number(ef.when?.maxLevel || 20);
 if (lvl >= minL && lvl <= maxL && Number.isFinite(Number(ef.value))) {
 best = Math.max(best, Number(ef.value));
 }
 }
 };
 _scanEffects(clsRec?.effects);
 _scanEffects(archRec?.effects);
 return best;
}
function checkMulticlassFeatureConflicts(profile, session, targetClassName, targetClassLevel, targetArchetypeName = "") {
 const notices = [];
 if (!profile || !targetClassName) return notices;
 const targetCls = classRecord(targetClassName);
 if (!targetCls) return notices;
 const tLvl = Math.max(1, Number(targetClassLevel) || 1);
 const existing = characterClasses(profile, session);
 const otherClasses = existing.filter(c => normalizeName(c.name) !== normalizeName(targetCls.name));
 if (!otherClasses.length) return notices;
 const targetEntry = existing.find(c => normalizeName(c.name) === normalizeName(targetCls.name)) || null;
 const targetArch = targetArchetypeName
 ? archetypeRecord(targetArchetypeName, targetCls.name)
 : (targetEntry?.archetypeRecord || null);
 const targetTier = classExtraAttackCount(targetCls, tLvl, targetArch);
 const prevTargetTier = classExtraAttackCount(targetCls, tLvl - 1, targetArch);
 if (targetTier >= 2 && targetTier > prevTargetTier) {
 let bestOther = 1;
 let bestOtherLabel = "";
 for (const oc of otherClasses) {
 const clsTier = classExtraAttackCount(oc.record, oc.levels, null);
 const fullTier = classExtraAttackCount(oc.record, oc.levels, oc.archetypeRecord);
 if (fullTier > bestOther) {
 bestOther = fullTier;
 bestOtherLabel = (fullTier > clsTier && oc.archetype)
 ? (oc.name + " (" + oc.archetype + ")")
 : oc.name;
 }
 }
 if (bestOther >= 2 && targetTier <= bestOther) {
 const targetSourceLabel = (classExtraAttackCount(targetCls, tLvl, null) < targetTier && targetArch?.name)
 ? (targetCls.name + " (" + targetArch.name + ")")
 : targetCls.name;
 notices.push({
 kind: "extraAttack",
 stacks: false,
 title: "Extra Attack does not stack (Player's Handbook Ch. 6)",
 note: "You already have Extra Attack from " + bestOtherLabel + " (" + bestOther + " attacks per Attack action). Gaining Extra Attack from " + targetSourceLabel + " does not add additional attacks."
 });
 }
 }
 const _hasUnarmoredAtLevel = (clsRec, lvl) => (clsRec?.effects || []).some(ef => {
 if (!ef || ef.type !== "acFormula" || !ef.requiresUnarmored) return false;
 const minL = Number(ef.when?.minLevel || ef.when?.minClassLevel || 1);
 return lvl >= minL;
 });
 const _unlocksUnarmoredAtLevel = (clsRec, lvl) => (clsRec?.effects || []).some(ef => {
 if (!ef || ef.type !== "acFormula" || !ef.requiresUnarmored) return false;
 const minL = Number(ef.when?.minLevel || ef.when?.minClassLevel || 1);
 return lvl === minL;
 });
 if (_unlocksUnarmoredAtLevel(targetCls, tLvl)) {
 const priorHolder = otherClasses.find(oc => _hasUnarmoredAtLevel(oc.record, oc.levels));
 if (priorHolder) {
 notices.push({
 kind: "unarmoredDefense",
 stacks: false,
 title: "Unarmored Defense cannot be gained twice (Player's Handbook Ch. 6)",
 note: "You already have Unarmored Defense from " + priorHolder.name + ". Per Player's Handbook Ch. 6, you cannot gain Unarmored Defense again from " + targetCls.name + "."
 });
 }
 }
 return notices;
}
function archetypeFeatureRule(archetypeName, className, featureHeading) {
 if (!archetypeName || !featureHeading) return "";
 return parsedArchetypeFeatures(archetypeName, className || "").get(normalizeName(featureHeading)) || "";
}
function hitDiceMaxByDie(profile) {
 if (isStatblockProfile(profile)) {
 const rawFormula = String(profile.statblock?.hp?.formula || profile.hpFormula || "").trim();
 if (rawFormula) {
 try {
 const parsed = parseDiceFormula(rawFormula);
 if (parsed.count > 0 && parsed.die > 0) {
 const count = Math.max(1, parsed.count);
 const die = Math.max(4, parsed.die);
 return [{ die, key: "d" + die, max: count }];
 }
 } catch {}
 }
 }
 const entries = characterClasses(profile, null);
 const map = new Map();
 for (const c of entries) {
 const die = Number(c.hitDie || c.record?.hitDie || 8) || 8;
 map.set(die, (map.get(die) || 0) + (Number(c.levels) || 0));
 }
 if (!map.size && profile?.level) {
 const die = Number(profile.hitDie) || 8;
 map.set(die, Math.max(1, Number(profile.level) || 1));
 }
 return [...map.entries()]
 .sort((a, b) => b[0] - a[0])
 .map(([die, max]) => ({ die, key: "d" + die, max }));
}
function hitDiceState(profile, session = null) {
 const maxPools = hitDiceMaxByDie(profile);
 const totalMax = maxPools.reduce((s, p) => s + p.max, 0);
 const rawByDie = session?.hitDiceByDie && typeof session.hitDiceByDie === "object" ? session.hitDiceByDie : null;
 const hasRawKeys = rawByDie && maxPools.some(p => Number.isFinite(Number(rawByDie[p.key])));
 const pools = [];
 if (maxPools.length === 1) {
 const p = maxPools[0];
 const cur = hasRawKeys
 ? clamp(Math.floor(Number(rawByDie[p.key])), 0, p.max)
 : clamp(Number.isFinite(Number(session?.hitDice)) ? Math.floor(Number(session.hitDice)) : p.max, 0, p.max);
 pools.push({ die: p.die, key: p.key, current: cur, max: p.max });
 } else if (hasRawKeys) {
 for (const p of maxPools) {
 const val = Number.isFinite(Number(rawByDie[p.key])) ? Math.floor(Number(rawByDie[p.key])) : p.max;
 pools.push({ die: p.die, key: p.key, current: clamp(val, 0, p.max), max: p.max });
 }
 } else {
 let budget = Number.isFinite(Number(session?.hitDice)) ? clamp(Math.floor(Number(session.hitDice)), 0, totalMax) : totalMax;
 for (const p of maxPools) {
 const take = Math.min(p.max, budget);
 pools.push({ die: p.die, key: p.key, current: take, max: p.max });
 budget = Math.max(0, budget - take);
 }
 }
 const totalCurrent = pools.reduce((s, p) => s + p.current, 0);
 const compPen = computeCompanionOverPbPenalties(profile, session);
 const companionHitDicePenalty = Math.max(0, Number(compPen?.hitDice) || 0);
 const tempHitDiceMaxReductions = getTempMaxPoolReductions(session, "hitDice");
 const tempHitDiceMaxReduction = tempHitDiceMaxReductions.reduce((s, r) => s + r.amount, 0);
 const availableHitDiceMax = Math.max(0, totalMax - companionHitDicePenalty - tempHitDiceMaxReduction);
 return { pools, totalCurrent, totalMax, companionHitDicePenalty, tempHitDiceMaxReduction, tempHitDiceMaxReductions, availableHitDiceMax, isMultiDie: pools.length > 1 };
}
function syncHitDiceTotal(session, profile) {
 if (!session) return 0;
 const st = hitDiceState(profile, session);
 session.hitDiceByDie = {};
 for (const p of st.pools) session.hitDiceByDie[p.key] = p.current;
 session.hitDice = st.totalCurrent;
 return st.totalCurrent;
}
function spendAnyHitDie(session, profile, preferredKey = "") {
 if (!session) return null;
 const st = hitDiceState(profile, session);
 if (!session.hitDiceByDie || typeof session.hitDiceByDie !== "object") session.hitDiceByDie = {};
 for (const p of st.pools) session.hitDiceByDie[p.key] = p.current;
 let chosen = preferredKey ? st.pools.find(p => p.key === preferredKey && p.current > 0) : null;
 if (!chosen) {
 const reversed = [...st.pools].reverse();
 chosen = reversed.find(p => p.current > 0) || null;
 }
 if (!chosen) return null;
 session.hitDiceByDie[chosen.key] = Math.max(0, chosen.current - 1);
 syncHitDiceTotal(session, profile);
 return chosen.key;
}
function recoverHitDice(session, profile, count = 1) {
 if (!session || count <= 0) return 0;
 const st = hitDiceState(profile, session);
 if (!session.hitDiceByDie || typeof session.hitDiceByDie !== "object") session.hitDiceByDie = {};
 for (const p of st.pools) session.hitDiceByDie[p.key] = p.current;
 let remaining = Math.max(0, Math.floor(count));
 let gained = 0;
 for (const p of st.pools) {
 if (remaining <= 0) break;
 const missing = Math.max(0, p.max - p.current);
 if (!missing) continue;
 const add = Math.min(missing, remaining);
 session.hitDiceByDie[p.key] = p.current + add;
 remaining -= add;
 gained += add;
 }
 syncHitDiceTotal(session, profile);
 return gained;
}
function _readArchetypeTableRow(arch, lvl) {
 const raw = arch?.leveledTable?.[String(lvl || 1)];
 if (!raw) return {};
 if (Array.isArray(raw)) {
 const out = {};
 for (const item of raw) if (item && item.key) out[item.key] = item.value;
 return out;
 }
 return raw;
}
function classLevelStepFor(profile, className) {
 const cls = classRecord(className);
 const lvl = classLevelOf(profile, className);
 if (!cls || lvl <= 0) return {};
 return cls.levelChanges?.[String(Math.min(20, lvl))] || {};
}
function classLevelStep(profile) {
 const entries = characterClasses(profile, null);
 const primary = entries[0];
 if (!primary?.record) return {};
 return primary.record.levelChanges?.[String(Math.min(20, primary.levels))] || {};
}
function archetypeLevelStep(profile, session) {
 const entries = characterClasses(profile, session);
 const primary = entries[0];
 if (!primary?.archetypeRecord) return {};
 return _readArchetypeTableRow(primary.archetypeRecord, primary.levels);
}
function archetypeMechanics(profile, session) {
 const entries = characterClasses(profile, session);
 return entries[0]?.archetypeRecord?.mechanics || null;
}
function archetypePassiveSummary(profile, session) {
 const entries = characterClasses(profile, session);
 const out = {
 speeds: {}, walkBonus: 0, resistances: [], immunities: [], senses: [],
 slowedStep: null, acBonus: 0, acSources: [], unarmoredBase: 0, unarmoredBaseSource: "",
 hpPerLevel: 0, critRangeBonus: 0, initBonus: null, initAdv: false,
 saveProfs: [], saveBonuses: {}, armorProfs: [], weaponProfs: [],
 weaponNotes: [], extraAttack: false, castingDCBonus: 0, castingAttackBonus: 0
 };
 const effects = session?.effects || [];
 const hasEff = name => effects.some(e => normalizeName(e.name) === normalizeName(name));
 for (const entry of entries) {
 const mech = entry.archetypeRecord?.mechanics || null;
 if (!mech?.passives) continue;
 const lvl = entry.levels;
 for (const p of mech.passives) {
 if (p.minLevel && lvl < p.minLevel) continue;
 if (p.requireRage && !session?.rage) continue;
 if (p.requireEffect && !hasEff(p.requireEffect)) continue;
 if (p.speeds) Object.assign(out.speeds, p.speeds);
 if (p.walkBonus) out.walkBonus += p.walkBonus;
 for (const r of p.resistances || []) if (!out.resistances.includes(r)) out.resistances.push(r);
 for (const im of p.immunities || []) if (!out.immunities.includes(im)) out.immunities.push(im);
 for (const im of p.condImmunities || []) if (!out.immunities.includes(im)) out.immunities.push(im);
 for (const s of p.senses || []) if (!out.senses.includes(s)) out.senses.push(s);
 if (p.darkvision) {
 const idx = out.senses.findIndex(x => /^Darkvision\s+\d+/i.test(x));
 if (idx < 0) out.senses.push("Darkvision " + p.darkvision + " ft");
 }
 if (p.slowedStep && (!out.slowedStep || p.slowedStep < out.slowedStep)) out.slowedStep = p.slowedStep;
 if (p.acBonus) { out.acBonus += p.acBonus; out.acSources.push((p.name || "Archetype") + " (+" + p.acBonus + ")"); }
 if (p.unarmoredBase && p.unarmoredBase > out.unarmoredBase) {
 out.unarmoredBase = p.unarmoredBase;
 out.unarmoredBaseSource = p.name || entry.archetype || (session?.approach || "Archetype");
 }
 if (p.hpPerLevel) out.hpPerLevel += p.hpPerLevel;
 if (p.critRange && (20 - p.critRange) > out.critRangeBonus) out.critRangeBonus = 20 - p.critRange;
 if (p.initBonus) out.initBonus = p.initBonus;
 if (p.initAdv) out.initAdv = true;
 for (const sp of p.saveProfs || []) if (!out.saveProfs.includes(sp)) out.saveProfs.push(sp);
 if (p.saveBonuses) {
 for (const [k, v] of Object.entries(p.saveBonuses)) out.saveBonuses[k] = (out.saveBonuses[k] || 0) + v;
 }
 for (const ap of p.proficiencies?.armor || []) if (!out.armorProfs.includes(ap)) out.armorProfs.push(ap);
 for (const wp of p.proficiencies?.weapons || []) if (!out.weaponProfs.includes(wp)) out.weaponProfs.push(wp);
 if (p.weaponNote && !out.weaponNotes.includes(p.weaponNote)) out.weaponNotes.push(p.weaponNote);
 if (p.extraAttack) out.extraAttack = true;
 if (p.castingDCBonus) out.castingDCBonus += p.castingDCBonus;
 if (p.castingAttackBonus) out.castingAttackBonus += p.castingAttackBonus;
 }
 }
 return out;
}
function archetypeActionMaxUses(act, profile, session) {
 if (!act || act.uses === undefined || act.uses === null) return 0;
 const lvl = profile?.level || 1;
 if (typeof act.uses === "number") return act.uses;
 if (typeof act.uses === "object") {
 let val = 0;
 for (const [k, v] of Object.entries(act.uses)) {
 if (lvl >= Number(k)) val = v;
 }
 return val;
 }
 const scores = effectiveScores(profile, session);
 const prof = profile?.proficiency || 2;
 if (act.uses === "PROF") return prof;
 if (act.uses === "HALF_PROF") return Math.max(1, Math.floor(prof / 2));
 if (act.uses === "WIS_CHA") return Math.max(1, modifier(scores.Wisdom), modifier(scores.Charisma));
 if (act.uses === "INT") return Math.max(1, modifier(scores.Intelligence));
 if (act.uses === "WIS") return Math.max(1, modifier(scores.Wisdom));
 if (act.uses === "CHA") return Math.max(1, modifier(scores.Charisma));
 if (act.uses === "STR") return Math.max(1, modifier(scores.Strength));
 if (act.uses === "DEX") return Math.max(1, modifier(scores.Dexterity));
 if (act.uses === "CON") return Math.max(1, modifier(scores.Constitution));
 return 0;
}
function hasFeat(session, name) {
 const target = normalizeName(name);
 return (session?.feats || []).some(feat => normalizeName(feat.name) === target);
}
function isRepeatableFeat(rule) {
 return Boolean(rule?.repeatable);
}
function parseNumericStat(value) {
 if (typeof value === "number" && Number.isFinite(value)) return value;
 const m = String(value || "").match(/-?\d+/);
 return m ? Number(m[0]) : 0;
}
function parseTextPassiveEffects(text, onlyPassiveClause = true) {
 const result = {speeds: {}, resistances: [], immunities: [], senses: [], slowedStep: null, notes: []};
 if (!text) return result;
 const passiveText = onlyPassiveClause ? String(text).split(/\n\s*Additionally,\s+as a bonus action/i)[0] : String(text);
 const low = passiveText.toLowerCase();
 for (const [rx, key] of [
 [/\b(?:climbing|climb)\s+speed\s+equal\s+to\s+(?:your|its)\s+walking\s+speed\b/i, "climb"],
 [/\b(?:swimming|swim)\s+speed\s+equal\s+to\s+(?:your|its)\s+walking\s+speed\b/i, "swim"],
 [/\b(?:flying|fly)\s+speed\s+equal\s+to\s+(?:your|its)\s+walking\s+speed\b/i, "fly"]
 ]) {
 if (rx.test(passiveText)) result.speeds[key] = "walk";
 }
 if (/swimming speed and a climbing speed equal to your walking speed/i.test(passiveText) ||
 /climbing speed and a swimming speed equal to your walking speed/i.test(passiveText)) {
 result.speeds.climb = "walk";
 result.speeds.swim = "walk";
 }
 for (const [mode, key] of [["climbing|climb", "climb"], ["swimming|swim", "swim"], ["flying|fly", "fly"], ["burrowing|burrow", "burrow"]]) {
 const m = passiveText.match(new RegExp("\\b(?:" + mode + ")\\s+speed\\s+of\\s+(\\d+)\\s*(?:feet|ft)", "i"));
 if (m) result.speeds[key] = Number(m[1]);
 }
 if (/each slowed level only reduces your speed by 5 feet/i.test(low)) {
 result.slowedStep = 5;
 }
 for (const cond of ["Blinded", "Charmed", "Deafened", "Diseased", "Frightened", "Paralyzed", "Petrified", "Poisoned", "Shocked", "Stunned"]) {
 if (new RegExp("immune to (?:the )?" + cond.toLowerCase(), "i").test(low)) {
 result.immunities.push(cond);
 }
 }
 if (/resistance to falling damage/i.test(low)) result.resistances.push("falling");
 for (const sense of ["Darkvision", "Blindsight", "Tremorsense", "Truesight"]) {
 const m = passiveText.match(new RegExp("\\b" + sense + "\\b[^.\\n]*?(\\d+)\\s*(?:feet|ft)", "i"));
 if (m) result.senses.push(sense + " " + m[1] + " ft");
 }
 if (/see normally in (?:enhanced )?darkness/i.test(low)) result.senses.push("See in enhanced darkness");
 if (/opportunity attacks against you are made with disadvantage/i.test(low)) result.notes.push("Opportunity attacks against you have disadvantage");
 return result;
}
function ownedCombatOptions(profile, session) {
 if (!ownedCombatOptions._busy) {
 return _cachedFor("ownedCO", profile, session, () => _ownedCombatOptionsUncached(profile, session));
 }
 return _ownedCombatOptionsUncached(profile, session);
}
function _ownedCombatOptionsUncached(profile, session) {
 const styles = new Map();
 const masteries = new Map();
 const forms = new Map();
 const addStyle = name => {
 const r = fightingStyleRule(name);
 if (r) styles.set(normalizeName(r.name), r);
 };
 const addMastery = name => {
 const r = fightingMasteryRule(name);
 if (r) masteries.set(normalizeName(r.name), r);
 };
 const addForm = name => {
 const r = lightsaberFormRule(name);
 if (r) forms.set(normalizeName(r.name), r);
 };
 for (const s of session?.fightingStyles || []) addStyle(s);
 for (const m of session?.fightingMasteries || []) addMastery(m);
 for (const f of session?.lightsaberForms || []) addForm(f);
 for (const feat of session?.feats || []) {
 if (!feat.choice) continue;
 addStyle(feat.choice);
 addMastery(feat.choice);
 addForm(feat.choice);
 }
 if (!session?._importReconciled) {
 for (const cf of profile?.customFeatures || []) {
 addStyle(cf.name);
 addMastery(cf.name);
 addForm(cf.name);
 }
 }
 if (!ownedCombatOptions._busy) {
 ownedCombatOptions._busy = true;
 try {
 for (const cg of resolveCombatEffects(profile, session).combatOptionGrants || []) {
 const opt = String(cg.option || "").trim();
 if (!opt) continue;
 if (cg.kind === "fightingStyle") {
 const r = fightingStyleRule(opt, { allowBare: true });
 if (r) styles.set(normalizeName(r.name), r);
 } else if (cg.kind === "fightingMastery") {
 const r = fightingMasteryRule(opt, { allowBare: true });
 if (r) masteries.set(normalizeName(r.name), r);
 } else if (cg.kind === "lightsaberForm") {
 const r = lightsaberFormRule(opt, { allowBare: true });
 if (r) forms.set(normalizeName(r.name), r);
 }
 }
 } finally {
 ownedCombatOptions._busy = false;
 }
 }
 return {
 styles: [...styles.values()],
 masteries: [...masteries.values()],
 forms: [...forms.values()]
 };
}
function ruleElementGrantSpecInfo(specOrKind) {
 const raw = typeof specOrKind === "string"
 ? specOrKind
 : (specOrKind?.grantsRuleElementKind || specOrKind?.kind || "");
 const k = String(raw || "").trim();
 if (!k) return null;
 if (k === "fightingStyle" || k === "fightingStyles") {
 return {
 grantKind: "fightingStyle",
 poolKey: "fightingStyles",
 canonicalize: v => (fightingStyleRule(v, { allowBare: true })?.name) || String(v || "").trim()
 };
 }
 if (k === "fightingMastery" || k === "fightingMasteries") {
 return {
 grantKind: "fightingMastery",
 poolKey: "fightingMasteries",
 canonicalize: v => (fightingMasteryRule(v, { allowBare: true })?.name) || String(v || "").trim()
 };
 }
 if (k === "lightsaberForm" || k === "lightsaberForms") {
 return {
 grantKind: "lightsaberForm",
 poolKey: "lightsaberForms",
 canonicalize: v => (lightsaberFormRule(v)?.name) || String(v || "").trim()
 };
 }
 if (k === "maneuver" || k === "maneuvers") {
 return {
 grantKind: "maneuver",
 poolKey: "maneuvers",
 canonicalize: v => (maneuverRule(v)?.name) || String(v || "").trim()
 };
 }
 if (k === "power" || k === "forcePowers" || k === "forceAtWill" || k === "techPowers" || k === "techPowerLevel1") {
 return {
 grantKind: "power",
 poolKey: "powers",
 canonicalize: v => (powerRule(v)?.name) || String(v || "").trim()
 };
 }
 return null;
}
function _isGrantedChildAttributedElsewhere(session, grantKind, childNorm, excludeSource = null) {
 if (!session || !grantKind || !childNorm) return false;
 const info = ruleElementGrantSpecInfo(grantKind);
 if (!info) return false;
 const canonNorm = v => normalizeName(info.canonicalize(v));
 const ownedClassOptNorms = new Set((Array.isArray(session.classOptions) ? session.classOptions : []).map(normalizeName));
 for (const [optName, picks] of Object.entries(session.classOptionChoices || {})) {
 const optNorm = normalizeName(optName);
 if (excludeSource?.type === "classOption" && optNorm === normalizeName(excludeSource.name)) continue;
 if (!ownedClassOptNorms.has(optNorm)) continue;
 const rule = classOptionRule(optName);
 const optInfo = ruleElementGrantSpecInfo(rule?.choiceSpec);
 if (!optInfo || optInfo.grantKind !== grantKind) continue;
 const list = Array.isArray(picks) ? picks : (picks ? [picks] : []);
 if (list.some(v => canonNorm(v) === childNorm)) return true;
 }
 const feats = Array.isArray(session.feats) ? session.feats : [];
 for (let i = 0; i < feats.length; i++) {
 if (excludeSource?.type === "feat" && excludeSource.index === i) continue;
 const f = feats[i];
 if (!f || typeof f !== "object") continue;
 const fRule = featRule(f.name);
 const ck = featChoiceKind(fRule);
 const fInfo = ruleElementGrantSpecInfo(ck) || ruleElementGrantSpecInfo(fRule?.choiceSpec) || ruleElementGrantSpecInfo(fRule?.extraChoiceSpec);
 const hasUpgradeFormGrant = grantKind === "lightsaberForm" && Array.isArray(fRule?.effects)
 && fRule.effects.some(e => e?.type === "combatOptionGrant" && e.kind === "lightsaberForm");
 if ((fInfo && fInfo.grantKind === grantKind) || hasUpgradeFormGrant) {
 const vals = [
 ...(f.choice ? [f.choice] : []),
 ...(Array.isArray(f.multiChoice) ? f.multiChoice : []),
 ...(grantKind === "power" && Array.isArray(f.powersChoice) ? f.powersChoice : [])
 ];
 if (vals.some(v => canonNorm(v) === childNorm)) return true;
 }
 }
 if (grantKind === "lightsaberForm" || grantKind === "power") {
 for (const [featName, picks] of Object.entries(session.archetypeFeatureChoices || {})) {
 if (excludeSource?.type === "archetypeFeature" && normalizeName(featName) === normalizeName(excludeSource.name)) continue;
 const list = Array.isArray(picks) ? picks : (picks ? [picks] : []);
 if (list.some(v => canonNorm(v) === childNorm)) return true;
 }
 }
 return false;
}
function syncGrantedRuleElementPool(session, prevPicks, nextPicks, specOrKind, opts = {}) {
 const info = ruleElementGrantSpecInfo(specOrKind);
 if (!info || !session || typeof session !== "object") return { added: [], removed: [], poolKey: "", grantKind: "" };
 const toList = raw => (Array.isArray(raw) ? raw : (raw ? [raw] : [])).map(info.canonicalize).filter(Boolean);
 const prevList = toList(prevPicks);
 const nextList = toList(nextPicks);
 const nextNorms = new Set(nextList.map(normalizeName));
 const removed = [];
 const added = [];
 if (info.poolKey === "powers") {
 if (!Array.isArray(session.powers) && nextList.length) {
 session.powers = (opts.profile)
 ? [...activePowerNames(opts.profile, session)]
 : [];
 }
 } else if (!Array.isArray(session[info.poolKey]) && nextList.length) {
 session[info.poolKey] = [];
 }
 if (Array.isArray(session[info.poolKey])) {
 for (const oldVal of prevList) {
 const oldNorm = normalizeName(oldVal);
 if (!oldNorm || nextNorms.has(oldNorm)) continue;
 if (_isGrantedChildAttributedElsewhere(session, info.grantKind, oldNorm, opts.excludeSource || null)) continue;
 const beforeLen = session[info.poolKey].length;
 session[info.poolKey] = session[info.poolKey].filter(x => normalizeName(info.canonicalize(x)) !== oldNorm && normalizeName(x) !== oldNorm);
 if (session[info.poolKey].length < beforeLen) {
 removed.push(oldVal);
 if ((info.poolKey === "fightingStyles" || info.poolKey === "fightingMasteries") && session.combatOptionChoices && typeof session.combatOptionChoices === "object") {
 for (const ck of Object.keys(session.combatOptionChoices)) {
 const ckNorm = normalizeName(ck);
 if (ckNorm === oldNorm || ckNorm.startsWith(oldNorm + ":")) delete session.combatOptionChoices[ck];
 }
 }
 }
 }
 for (const newVal of nextList) {
 const newNorm = normalizeName(newVal);
 if (!newNorm) continue;
 if (!session[info.poolKey].some(x => normalizeName(info.canonicalize(x)) === newNorm || normalizeName(x) === newNorm)) {
 session[info.poolKey].push(newVal);
 added.push(newVal);
 }
 }
 }
 return { added, removed, poolKey: info.poolKey, grantKind: info.grantKind };
}
function hasDualWieldMasteryEligible(profile, session) {
 if (!session) return false;
 const sh = equippedUnanchoredShield(session);
 const blockingPhysicalShield = shieldOccupiesHand(sh);
 if (blockingPhysicalShield) return false;
 const traits = characterTraits(profile, session);
 const weapons = (session.equipped || []).filter(item => item.equipped && itemRule(item.name, item)?.category === "Weapon");
 const twfCandidates = weapons.filter(w => {
 const st = weaponStats(profile, w, false, session);
 return st && !st.doubleProp && (st.light || (traits.twfIgnoreLight && !st.twoHanded));
 });
 const totalTwfCount = twfCandidates.reduce((n, w) => n + Math.max(1, (w.detached ? 2 : (itemEquippedQty(w)))), 0);
 return totalTwfCount >= 2;
}
function hasDuelistMasteryEligible(profile, session) {
 if (!session) return false;
 const weapons = (session.equipped || []).filter(item => item.equipped && itemRule(item.name, item)?.category === "Weapon");
 const totalCount = weapons.reduce((n, w) => n + Math.max(1, (w.detached ? 2 : (itemEquippedQty(w)))), 0);
 if (totalCount !== 1 || weapons.length !== 1) return false;
 const st = weaponStats(profile, weapons[0], false, session);
 return Boolean(st && st.proficient && !st.twoHanded && !st.useTwoHands);
}
function hasBonusAction(profile, session, targetAction = "", excludeSourceName = "") {
 if (!profile && !session) return false;
 const actNorm = normalizeName(targetAction);
 if (!actNorm) return false;
 const gerundNorm = s => s === "applying poison" ? "apply poison"
 : (s === "throwing grenades and setting mines" ? "throw grenades and set mines" : s);
 const normTarget = gerundNorm(actNorm);
 const exNorm = normalizeName(excludeSourceName);
 const resEff = resolveResourceEffects(profile, session);
 if (resEff?.actionUpgrades?.some(u => {
 if (u.newZone !== "bonus") return false;
 if (exNorm && normalizeName(u.source?.name || "") === exNorm) return false;
 return gerundNorm(normalizeName(u.targetAction)) === normTarget;
 })) {
 return true;
 }
 const matchRe = actNorm === "apply poison"
 ? /apply(?:ing)?\s+poisons?\b/i
 : actNorm === "throw grenades and set mines"
 ? /throw(?:ing)?\s+grenades|set(?:ting)?\s+mines/i
 : actNorm === "throw grenades"
 ? /throw(?:ing)?\s+grenades/i
 : actNorm === "controlled beast melee attack"
 ? /controlled\s+beast|mount(?:ed)?\s+(?:melee\s+)?attack/i
 : actNorm === "vehicle action"
 ? /vehicle\s+action/i
 : new RegExp("\\b" + actNorm.replace(/[.*+?^$()|[\]\\]/g, "\\$&") + "\\b", "i");
 if (resEff?.actionGrants?.some(g => g.zone === "bonus" && matchRe.test(String(g.name || "")) && (!exNorm || normalizeName(g.source?.name || g.name) !== exNorm))) {
 return true;
 }
 return false;
}
function hasBonusActionDash(profile, session, excludeSourceName = "") {
 return hasBonusAction(profile, session, "dash", excludeSourceName);
}
function hasDualMeleePowerAttackEligible(profile, session) {
 if (!session) return false;
 const sh = equippedUnanchoredShield(session);
 const blockingPhysicalShield = shieldOccupiesHand(sh);
 if (blockingPhysicalShield) return false;
 const weapons = (session.equipped || []).filter(item => item.equipped && itemRule(item.name, item)?.category === "Weapon");
 let separateCount = 0;
 for (const w of weapons) {
 const wr = itemRule(w.name, w);
 if (!wr) continue;
 const props = weaponPropertyProfile(wr.properties);
 const twoH = Boolean(props.twoHanded && !w.detached);
 const use2H = Boolean(w.twoHanded && !w.detached);
 if (twoH || use2H) continue;
 const prof = isWeaponProficient(profile, session, wr);
 if (!prof) continue;
 separateCount += Math.max(1, w.detached ? 2 : (itemEquippedQty(w)));
 }
 return separateCount >= 2;
}
function hasVersatileStyleEligible(profile, session) {
 if (!session) return false;
 return (session.equipped || []).some(item => {
 if (!item.equipped) return false;
 const wr = itemRule(item.name, item);
 if (wr?.category !== "Weapon") return false;
 const st = weaponStats(profile, item, false, session);
 return Boolean(st && st.proficient && st.melee && st.versatile);
 });
}
function hasSplashclassImprovement(profile, session, clsName) {
 const target = normalizeName(clsName);
 if (!target) return false;
 const names = new Set([
 ...(Array.isArray(profile?.splashclassImprovements) ? profile.splashclassImprovements : []),
 ...(Array.isArray(session?.splashclassImprovements) ? session.splashclassImprovements : []),
 ...((session?.feats || []).filter(f => featChoiceKind(featRule(typeof f === "string" ? f : f?.name)) === "class" && f?.choice).map(f => f.choice))
 ].map(normalizeName));
 if (!names.has(target)) return false;
 if (typeof SW5E_SPLASHCLASS_IMPROVEMENTS !== "undefined") {
 const rec = SW5E_SPLASHCLASS_IMPROVEMENTS.find(x => normalizeName(x.className || x.name) === target);
 if (rec && !checkImprovementPrerequisite(profile, session, rec).met) return false;
 }
 return true;
}
function pruneStaleEffects(profile, session) {
 if (!session || !Array.isArray(session.effects)) return;
 for (let _prunePass = 0; _prunePass < 3; _prunePass++) {
 const _prevLen = session.effects.length;
 const _prevRage = Boolean(session.rage);
 const _prevConc = String(session.concentration || "") + "|" + String(session.concentration2 || "");
 _pruneStaleEffectsOnce(profile, session);
 const _nextConc = String(session.concentration || "") + "|" + String(session.concentration2 || "");
 if (session.effects.length === _prevLen && Boolean(session.rage) === _prevRage && _nextConc === _prevConc) break;
 }
}
function _pruneStaleEffectsOnce(profile, session) {
 if (!session || !Array.isArray(session.effects)) return;
 const opts = ownedCombatOptions(profile, session);
 const ownedForms = new Set(opts.forms.map(f => normalizeName(f.name)));
 const ownedStyles = new Set(opts.styles.map(s => normalizeName(s.name)));
 const ownedMasteries = new Set(opts.masteries.map(m => normalizeName(m.name)));
 const ownedManeuvers = new Set((Array.isArray(session?.maneuvers) ? session.maneuvers : []).map(m => normalizeName(maneuverRule(m)?.name || m)));
 const selfOnlyManeuverEffects = new Set([
 "body over bother", "mind over matter", "daring escape", "deliberate movement",
 "assess the situation", "assist", "conceal", "deceive", "empathize", "flex",
 "flourish", "handle animal", "investigate", "naturalize", "perceive", "perform",
 "persuade", "pilot", "program", "study", "survive", "threaten", "tumble",
 "evasive footwork", "feinting attack", "one step ahead", "one with shadows",
 "one with the force", "parry", "self-preservation", "wild senses", "wrestle and drag"
 ]);
 const arm = equippedRule(session, "armor");
 const sh = equippedRule(session, "shield");
 const shHasImbalanced = Boolean(sh && armorPropertyProfile(sh.properties).imbalanced);
 const spName = normalizeName(profile?.species);
 const activeGrants = resolveResourceEffects(profile || {}, session).actionGrants || [];
 session.effects = session.effects.filter(entry => {
 if (entry.weaponDefense) {
 const item = (session.equipped || []).find(gear => gear.id === entry.weaponDefense.itemId);
 return item && Boolean(weaponDefenseEntry({ effects: [entry] }, item, weaponPropertyProfile(activeWeaponRule(item).rule?.properties)));
 }
 if (entry.weaponReckless) {
 const item = (session.equipped || []).find(gear => gear.id === entry.weaponReckless.itemId);
 return item && Boolean(weaponRecklessEntry({ effects: [entry] }, item, weaponPropertyProfile(activeWeaponRule(item).rule?.properties)));
 }
 return true;
 });
 for (const item of session.equipped || []) {
 if (!item.equipped) {
 if (item.anchored) item.anchored = false;
 if (item.interlocked) item.interlocked = false;
 if (item.lambentActive) item.lambentActive = false;
 if (item.holdingOneHand) item.holdingOneHand = false;
 if (equipmentGroup(itemRule(item.name, item)) === "shield" && item.twoHanded) item.twoHanded = false;
 } else if (item.holdingOneHand && !isWeaponHoldingOneHand(item, profile, session)) {
 item.holdingOneHand = false;
 }
 }
 const _eqShForPrune = (session.equipped || []).find(eq => eq && eq.equipped && equipmentGroup(itemRule(eq.name, eq)) === "shield");
 const _eqShProfPrune = _eqShForPrune ? armorPropertyProfile(itemRule(_eqShForPrune.name, _eqShForPrune)?.properties) : null;
 const _eqShAnchoredPrune = Boolean(_eqShForPrune && _eqShProfPrune?.anchor && isShieldItemAnchored(_eqShForPrune, session));
 if (_eqShAnchoredPrune && _eqShForPrune.interlocked) _eqShForPrune.interlocked = false;
 session.effects = (session.effects || []).filter(entry => {
 const k = normalizeName(entry?.name);
 if (k === "shield anchored") return Boolean(_eqShForPrune && _eqShProfPrune?.anchor);
 if (k === "shields interlocked") return Boolean(_eqShForPrune && _eqShProfPrune?.interlocking > 0 && !_eqShAnchoredPrune);
 if (k === "lambent shield light") return Boolean(_eqShForPrune && _eqShProfPrune?.lambent);
 return true;
 });
 if (session.concentration2) {
 const maxConcNow = (resolveCastingEffects(profile, session).maxConcurrentConcentration) || 1;
 if (maxConcNow < 2) {
 endConcentration(session, session.concentration2, { reason: "prune", profile });
 }
 }
 const activeConcCount = [session.concentration, session.concentration2].filter(Boolean).length;
 if (activeConcCount < 2) {
 for (const ef of session.effects) {
 if (Array.isArray(ef.turnTriggers) && ef.turnTriggers.some(t => t && t.fromDualConcentration)) {
 ef.turnTriggers = ef.turnTriggers.filter(t => !(t && t.fromDualConcentration));
 }
 }
 }
 if (session.rage?.source === "Splashclass") {
 const condSet = new Set(session.effects.map(e => normalizeName(e.name)));
 const _allowsHeavyRage = Boolean(resolveDefenseEffects(profile, session).combatTraits.some(ct => ct.kind === "rageInHeavyArmor"));
 if (!hasSplashclassImprovement(profile, session, "Berserker") || (arm && arm.armor === "Heavy" && !_allowsHeavyRage) || condSet.has("unconscious") || condSet.has("dead")) {
 session.rage = null;
 }
 }
 const kept = [];
 const prunedConcNames = [];
 const activeConcSet = new Set(
 (activeConcentrations(session))
 .map(normalizeName)
 .filter(Boolean)
 );
 const _notePrunedEffect = eff => {
 if (!eff || !eff.name) return;
 if (eff.fromConcentration || activeConcSet.has(normalizeName(eff.name))) {
 prunedConcNames.push(eff.name);
 }
 };
 for (let i = session.effects.length - 1; i >= 0; i--) {
 const e = session.effects[i];
 const key = normalizeName(e.name);
 const lf = lightsaberFormRule(e.name);
 if (lf) {
 if (!ownedForms.has(normalizeName(lf.name)) || (lf.durationSpec?.anchor === "instant" && !(lf.effects || []).some(ef => ef?.type === "actionGrant" && normalizeName(ef.toggleEffect?.name) === key))) continue;
 } else if (
 [...(SW5E_WEAPON_FOCUSES), ...(SW5E_WEAPON_SUPREMACIES)]
 .some(rec => (rec.effects || []).some(ef => ef.type === "actionGrant" && normalizeName(ef.toggleEffect?.name) === key)) &&
 !activeGrants.some(g => normalizeName(g?.toggleEffect?.name) === key)
 ) {
 continue;
 } else if (key === "blindfighting: doubled" && !ownedStyles.has("blindfighting style")) {
 continue;
 } else if (key === "sharpshooter mark" && !ownedStyles.has("sharpshooter style")) {
 continue;
 } else if (key === "equilibrium mark" && (!ownedStyles.has("equilibrium style") || Boolean(equippedUnanchoredShield(session)) || (arm && arm.armor !== "Light"))) {
 continue;
 } else if (key === "defense mark" && (!ownedStyles.has("defense style") || !arm || (arm.armor !== "Medium" && arm.armor !== "Heavy") || !(() => {
 const tr = characterTraits(profile, session);
 if (tr.armorProficiencies.has(arm.armor)) return true;
 return resolveProficiencyEffects(profile, session).armors.some(ap => {
 const t = String(ap.target || "").toLowerCase();
 return t.includes("all") || t.includes(arm.armor.toLowerCase());
 });
 return false;
 })())) {
 continue;
 } else if (key === "secured: light shield" && (!ownedStyles.has("secured style") || Boolean(equippedUnanchoredShield(session)) || !hasEquippedFixedWeapon(session))) {
 continue;
 } else if (key === "dual wield ac" && (!ownedMasteries.has("dual wield mastery") || !hasDualWieldMasteryEligible(profile, session))) {
 continue;
 } else if ((key === "defensive stance" || key === "sentinel defensive stance") && !ownedMasteries.has("sentinel mastery")) {
 continue;
 } else if (key === "duelist mastery (+prof ac)" && (!ownedMasteries.has("duelist mastery") || !hasDuelistMasteryEligible(profile, session))) {
 continue;
 } else if (key === "secured mastery (+prof ac)" && (!ownedMasteries.has("secured mastery") || !hasEquippedFixedWeapon(session))) {
 continue;
 } else if (key === "defensive ball" && (spName !== "colicoid" || Boolean(sh))) {
 continue;
 } else if (e.source?.kind === "classImprovement" && !activeGrants.some(g => g?.source?.kind === "classImprovement" && (normalizeName(g.name) === key || normalizeName(g.toggleEffect?.name) === key || normalizeName(g.source?.name) === normalizeName(e.source?.name)))) {
 continue;
 } else if (!e.source && typeof SW5E_CLASS_IMPROVEMENTS !== "undefined" && SW5E_CLASS_IMPROVEMENTS.some(ci => (ci.effects || []).some(ef => ef.type === "actionGrant" && normalizeName(ef.toggleEffect?.name) === key)) && !activeGrants.some(g => g?.source?.kind === "classImprovement" && normalizeName(g.toggleEffect?.name) === key)) {
 continue;
 } else if (key === "force shield" && classLevelOf(profile, "Consular") < 2) {
 continue;
 } else if (key === "empty body" && classLevelOf(profile, "Monk") < 18) {
 continue;
 } else if (key === "step of the wind" && classLevelOf(profile, "Monk") < 11) {
 continue;
 } else if (key === "critical analysis" && !hasClass(profile, "Scholar") && !hasSplashclassImprovement(profile, session, "Scholar")) {
 continue;
 } else if ((key === "ranger's quarry" || key === "ranger’s quarry") && !hasClass(profile, "Scout") && !hasSplashclassImprovement(profile, session, "Scout")) {
 continue;
 } else if ((key === "force-empowered self: deflection" || key === "force-empowered self: slow time") && classLevelOf(profile, "Sentinel") < 2 && !hasSplashclassImprovement(profile, session, "Sentinel")) {
 continue;
 } else if (key === "imbalanced shield" && !shHasImbalanced) {
 continue;
 } else if (e.source?.kind === "maneuver" && selfOnlyManeuverEffects.has(normalizeName(e.source.name || e.name)) && !ownedManeuvers.has(normalizeName(e.source.name || e.name))) {
 continue;
 } else if (e.fromActionGrant && e.source && (e.source.kind || e.source.name)) {
 const sKind = normalizeName(e.source.kind);
 const sName = normalizeName(e.source.name);
 const sItemId = e.source.itemId || "";
 if (!(sKind === "statblock" && profile?.statblock) && !activeGrants.some(g => (!sKind || normalizeName(g?.source?.kind) === sKind) && (!sName || normalizeName(g?.source?.name) === sName) && (!sItemId || g?.source?.itemId === sItemId))) continue;
 } else if (e.fromCrossFeatureTrigger && e.source && (e.source.kind || e.source.name)) {
 const sKind = normalizeName(e.source.kind);
 const sName = normalizeName(e.source.name);
 const activeXfts = resolveCrossFeatureTriggers(profile || {}, session) || [];
 const stillTriggered = activeXfts.some(t => {
 const tKind = normalizeName(t?.source?.kind);
 const tName = normalizeName(t?.source?.name || t?.sourceName);
 if (sKind && tKind !== sKind) return false;
 if (sName && tName !== sName) return false;
 return true;
 });
 if (!stillTriggered) continue;
 }
 kept.push(e);
 }
 kept.reverse();
 const keptSet = new Set(kept);
 for (const eff of session.effects) {
 if (!keptSet.has(eff)) _notePrunedEffect(eff);
 }
 session.effects = kept;
 if (prunedConcNames.length) {
 for (const cName of prunedConcNames) {
 endConcentration(session, cName, { reason: "prune", profile });
 }
 }
 const _activeInvIds = new Set((session.equipped || []).filter(eq => eq && !eq.stored && (eq.quantity === undefined || Number(eq.quantity) > 0)).map(eq => eq.id).filter(Boolean));
 if (Array.isArray(session.consumableEffects) && session.consumableEffects.length) {
 session.consumableEffects = session.consumableEffects.filter(ce => !ce?.targetItemId || _activeInvIds.has(ce.targetItemId));
 }
 const _keepAnimWeapon = w => {
 if (!w || typeof w !== "object") return false;
 if (w.source === "adhoc") return true;
 const refId = w.itemId || w.id;
 return Boolean(refId && _activeInvIds.has(refId));
 };
 for (const ef of session.effects) {
 if (ef && Array.isArray(ef.animatedWeapons) && ef.animatedWeapons.length) {
 ef.animatedWeapons = ef.animatedWeapons.filter(_keepAnimWeapon);
 }
 }
 if (session.animatedWeaponDefaults && typeof session.animatedWeaponDefaults === "object" && !Array.isArray(session.animatedWeaponDefaults)) {
 for (const [defKey, defList] of Object.entries(session.animatedWeaponDefaults)) {
 if (!Array.isArray(defList)) {
 delete session.animatedWeaponDefaults[defKey];
 continue;
 }
 const nextList = defList.filter(_keepAnimWeapon);
 if (nextList.length) session.animatedWeaponDefaults[defKey] = nextList;
 else delete session.animatedWeaponDefaults[defKey];
 }
 }
}
function activeLightsaberForms(session) {
 const seen = new Set();
 const list = [];
 for (const eff of session?.effects || []) {
 const rule = lightsaberFormRule(eff.name);
 if (rule && !seen.has(normalizeName(rule.name))) {
 seen.add(normalizeName(rule.name));
 list.push(rule);
 }
 }
 return list;
}
function resourceMaxOverride(session, id) {
 if (!session || !id || !session.statModifiers || typeof session.statModifiers !== "object") return 0;
 const direct = Number(session.statModifiers["resourceMax:" + id]);
 if (Number.isFinite(direct) && direct !== 0) return direct;
 const legacyMap = { forcePoints: "forceMax", techPoints: "techMax", focus: "focusMax", superiority: "superiorityMax" };
 const legacyKey = legacyMap[id];
 if (legacyKey) {
 const leg = Number(session.statModifiers[legacyKey]);
 if (Number.isFinite(leg) && leg !== 0) return leg;
 }
 return 0;
}
function isOverridableResourcePool(res) {
 if (!res || !res.id || !(Number(res.max) > 0)) return false;
 const id = String(res.id);
 if (id === "hitDice" || id === "tempForce" || id === "tempTech" || id === "successes" || id === "failures") return false;
 if (id.startsWith("hitDice:") || id.startsWith("hlc:") || id.startsWith("statblock:rech:") || id.startsWith("effCharge:")) return false;
 return true;
}
function normalizeFallbackPoolKey(pool) {
 const k = String(pool || "").trim().toLowerCase();
 if (k === "focus") return "focus";
 if (k === "force" || k === "forcepoints") return "force";
 if (k === "tech" || k === "techpoints") return "tech";
 if (k === "hitdice") return "hitDice";
 return "";
}
function getTempMaxPoolReductions(session, pool = "") {
 const raw = Array.isArray(session?.tempMaxPoolReductions) ? session.tempMaxPoolReductions : [];
 const norm = normalizeTempMaxPoolReductions(raw);
 const filterPool = pool ? normalizeFallbackPoolKey(pool) : "";
 return filterPool ? norm.filter(r => r.pool === filterPool) : norm;
}
function totalTempMaxPoolReduction(session, pool) {
 const canonicalPool = normalizeFallbackPoolKey(pool);
 if (!canonicalPool) return 0;
 return getTempMaxPoolReductions(session, canonicalPool).reduce((sum, r) => sum + r.amount, 0);
}
function addTempMaxPoolReduction(session, entry) {
 if (!session || typeof session !== "object" || !entry || typeof entry !== "object") return null;
 const pool = normalizeFallbackPoolKey(entry.pool);
 const amount = Math.trunc(Number(entry.amount) || 0);
 if (!pool || !(amount > 0)) return null;
 const until = String(entry.until || "long").trim().toLowerCase() === "short" ? "short" : "long";
 const source = String(entry.source || "").trim() || "Feature";
 const sourceKind = String(entry.sourceKind || "").trim();
 const list = getTempMaxPoolReductions(session);
 const usedIds = new Set(list.map(r => r.id));
 let id = String(entry.id || "").trim();
 if (!id || usedIds.has(id)) {
 let n = list.length + 1;
 while (usedIds.has("tmpr_" + n)) n++;
 id = "tmpr_" + n;
 }
 const record = { id, pool, amount, until, source, ...(sourceKind ? { sourceKind } : {}) };
 list.push(record);
 session.tempMaxPoolReductions = list;
 return record;
}
function clearTempMaxPoolReductionsForRest(session, restKind) {
 if (!session || typeof session !== "object") return 0;
 const kind = String(restKind || "").trim().toLowerCase();
 if (kind !== "short" && kind !== "long") return 0;
 const current = getTempMaxPoolReductions(session);
 if (!current.length) {
 session.tempMaxPoolReductions = [];
 return 0;
 }
 const remaining = kind === "long"
 ? []
 : current.filter(r => r.until !== "short");
 const cleared = current.length - remaining.length;
 session.tempMaxPoolReductions = remaining;
 return cleared;
}
function buildResourceMaxBreakdown(baseMax, manualMax, reductions, effectiveMax) {
 const terms = [{ kind: "base", label: "Base", value: Number(baseMax) || 0 }];
 const man = Number(manualMax) || 0;
 if (man !== 0) {
 terms.push({ kind: "manual", label: "Manual modifier", value: man });
 }
 for (const r of (Array.isArray(reductions) ? reductions : [])) {
 if (!r || !(r.amount > 0)) continue;
 terms.push({
 kind: "tempMaxReduction",
 label: r.source || "Temporary reduction",
 value: -r.amount,
 until: r.until,
 untilLabel: r.until === "short" ? "until Short Rest" : "until Long Rest",
 source: r.source || "Feature",
 ...(r.sourceKind ? { sourceKind: r.sourceKind } : {})
 });
 }
 return {
 baseMax: Number(baseMax) || 0,
 manualMax: man,
 tempMaxReduction: (Array.isArray(reductions) ? reductions : []).reduce((s, r) => s + (Number(r?.amount) || 0), 0),
 effectiveMax: Number(effectiveMax) || 0,
 terms
 };
}
function focusStats(profile, session) {
 const safeProf = Number(profile?.proficiency) || 2;
 const monkLvl = classLevelOf(profile, "Monk");
 const hasFocus = Boolean(profile && !isStatblockProfile(profile) && monkLvl >= 2);
 const scores = effectiveScores(profile || {}, session || {});
 const ability = monkFocusAbility(profile, session, true);
 const mod = modifier(scores[ability] ?? 10);
 const monkResStep = monkLvl > 0 ? classLevelStepFor(profile, "Monk") : {};
 const stepFocusMax = parseNumericStat(monkResStep["Focus Points"]);
 const focusPoolModBonus = resolveCastingEffects(profile, session).focusMaxBonus || 0;
 const traits = profile ? characterTraits(profile, session) : {};
 const focusExtra = stepFocusMax > 0
 ? (focusPoolModBonus > 0 ? focusPoolModBonus : (traits.focusMaxHalfForceMod ? Math.max(1, Math.floor(Math.max(modifier(scores.Wisdom), modifier(scores.Charisma)) / 2)) : 0))
 : 0;
 const baseFocusMax = stepFocusMax + focusExtra;
 const manualFocusDC = Number(session?.statModifiers?.focusDC) || 0;
 const manualFocusAttack = Number(session?.statModifiers?.focusAttack) || 0;
 const manualFocusMax = resourceMaxOverride(session, "focus");
 const tempFocusMaxReductions = getTempMaxPoolReductions(session, "focus");
 const tempFocusMaxReduction = tempFocusMaxReductions.reduce((s, r) => s + r.amount, 0);
 const unreducedFocusMax = baseFocusMax > 0 ? Math.max(1, baseFocusMax + manualFocusMax) : 0;
 const focusMax = unreducedFocusMax > 0 ? Math.max(0, unreducedFocusMax - tempFocusMaxReduction) : 0;
 const focusRemaining = Math.max(0, focusMax - Math.max(0, Number(session?.spent?.focus) || 0));
 const focusMaxBreakdown = buildResourceMaxBreakdown(baseFocusMax, manualFocusMax, tempFocusMaxReductions, focusMax);
 const baseFocusDC = 8 + safeProf + mod;
 const baseFocusAttack = safeProf + mod;
 const focusDC = baseFocusDC + manualFocusDC;
 const focusAttack = baseFocusAttack + manualFocusAttack;
 const dcTerms = [{ value: 8 }, { label: "Proficiency", value: safeProf, signed: true }, { label: ability, value: mod, signed: true }];
 _pushSignedTerm(dcTerms, "Manual modifier", manualFocusDC);
 const atkTerms = [{ label: "Proficiency", value: safeProf, signed: true }, { label: ability, value: mod, signed: true }];
 _pushSignedTerm(atkTerms, "Manual modifier", manualFocusAttack);
 const formulaSpecs = [
 buildFormulaSpec({
 label: "Focus Save DC",
 rule: "8 + Proficiency + " + ability + (manualFocusDC ? " + Manual modifier" : ""),
 terms: dcTerms,
 total: String(focusDC)
 }),
 buildFormulaSpec({
 label: "Focus Attack",
 rule: "Proficiency + " + ability + (manualFocusAttack ? " + Manual modifier" : ""),
 terms: atkTerms,
 total: signed(focusAttack)
 })
 ];
 return {
 hasFocus,
 monkLevel: monkLvl,
 ability,
 mod,
 prof: safeProf,
 baseFocusDC,
 baseFocusAttack,
 manualFocusDC,
 manualFocusAttack,
 manualFocusMax,
 baseFocusMax,
 tempFocusMaxReduction,
 tempFocusMaxReductions,
 focusMaxBreakdown,
 focusMax,
 focusRemaining,
 focusDC,
 focusAttack,
 formulaSpecs
 };
}
function superiorityStats(profile, session) {
 const scores = effectiveScores(profile, session);
 const lvl = profile?.level || 1;
 const entries = characterClasses(profile, session);
 let baseQty = 0;
 let baseKnownCap = 0;
 let baseSupClassesLevel = 0;
 let maxScaledSupLevel = 0;
 let supSourceCount = 0;
 const dieSteps = ["d4", "d6", "d8", "d10", "d12"];
 const pickMaxDie = (a, b) => (dieSteps.indexOf(b) > dieSteps.indexOf(a) ? b : a);
 let singleTableSize = "";
 let anyDieStepUp = false;
 for (const entry of entries) {
 const cls = entry.record;
 const arch = entry.archetypeRecord;
 const cLvl = entry.levels;
 const cNorm = normalizeName(entry.name);
 const isFighterCls = cNorm === "fighter";
 const isScholarCls = cNorm === "scholar";
 const mcSupLvl = isFighterCls ? multiclassScaledLevel(profile, session, "Fighter", "Superiority Dice")
 : isScholarCls ? multiclassScaledLevel(profile, session, "Scholar", "Maneuvers & Superiority Dice") : cLvl;
 const cStep = cls?.levelChanges?.[String(Math.min(20, cLvl))] || {};
 const mcStep = (isFighterCls || isScholarCls) && mcSupLvl > 0
 ? (cls?.levelChanges?.[String(Math.min(20, mcSupLvl))] || cStep)
 : cStep;
 const archStep = arch ? _readArchetypeTableRow(arch, cLvl) : {};
 const archSup = arch?.superiority || arch?.mechanics?.superiority || null;
 const stepQty = parseNumericStat(mcStep["Superiority Dice Quantity"]);
 const archTableQty = parseNumericStat(archStep["Superiority Dice Quantity"]);
 let archBonusQty = 0;
 if (archSup?.bonusDice) {
 for (const [k, v] of Object.entries(archSup.bonusDice)) if (cLvl >= Number(k)) archBonusQty = v;
 }
 let archReplaceQty = 0;
 if (archSup?.replaceDice) {
 for (const [k, v] of Object.entries(archSup.replaceDice)) if (cLvl >= Number(k)) archReplaceQty = v;
 }
 const entryQty = archReplaceQty > 0 ? archReplaceQty : ((archSup?.replaceBase && archTableQty > 0) ? archTableQty : (stepQty + archTableQty + archBonusQty));
 const stepKnown = parseNumericStat((isScholarCls ? mcStep : cStep)["Maneuvers Known"]);
 const archTableKnown = parseNumericStat(archStep["Maneuvers Known"]);
 let archBonusKnown = 0;
 if (archSup?.bonusManeuvers) {
 for (const [k, v] of Object.entries(archSup.bonusManeuvers)) if (cLvl >= Number(k)) archBonusKnown = v;
 }
 let archReplaceKnown = 0;
 if (archSup?.replaceManeuvers) {
 for (const [k, v] of Object.entries(archSup.replaceManeuvers)) if (cLvl >= Number(k)) archReplaceKnown = v;
 }
 const entryKnown = archReplaceKnown > 0 ? archReplaceKnown : ((archSup?.replaceBase && archTableKnown > 0) ? archTableKnown : (stepKnown + archTableKnown + archBonusKnown));
 if (entryQty > 0 || entryKnown > 0 || archSup) {
 baseQty += entryQty;
 baseKnownCap += entryKnown;
 supSourceCount++;
 baseSupClassesLevel += cLvl;
 if ((isFighterCls || isScholarCls) && mcSupLvl > maxScaledSupLevel) maxScaledSupLevel = mcSupLvl;
 const tblSize = mcStep["Superiority Dice Size"] || cStep["Superiority Dice Size"] || archStep["Superiority Dice Size"] || "";
 if (tblSize && tblSize !== "—") singleTableSize = pickMaxDie(singleTableSize, tblSize);
 if (archSup?.dieStepUp && cLvl >= (archSup.dieStepUpLevel || 3)) anyDieStepUp = true;
 }
 }
 let styleBonus = 0;
 let masteryBonus = 0;
 let extraManeuverBase = 0;
 let extraManeuverUpgradeGrants = [];
 let grantScaledDie = "";
 let splashFighterD4Max = 0;
 if (typeof resolveCombatEffects === "function") {
 const cGrants = resolveCombatEffects(profile, session).combatOptionGrants || [];
 for (const cg of cGrants) {
 if (Number.isFinite(cg.ifAlreadyHaveDice)) {
 extraManeuverUpgradeGrants.push(cg);
 } else {
 if (Number.isFinite(cg.superiorityDice)) styleBonus += cg.superiorityDice;
 else if (cg.superiorityDice === "proficiency" && cg.die === "d4") splashFighterD4Max = Math.max(splashFighterD4Max, profile?.proficiency || 2);
 if (cg.kind === "maneuver" && Number.isFinite(cg.count)) extraManeuverBase += cg.count;
 }
 if (typeof cg.dieScaling === "string" && cg.dieScaling.includes("/")) {
 let picked = "d4";
 for (const seg of cg.dieScaling.split("/")) {
 const [dieTok, atLvl] = seg.split("@");
 if (!atLvl || lvl >= Number(atLvl)) picked = dieTok.trim();
 }
 grantScaledDie = pickMaxDie(grantScaledDie, picked);
 }
 }
 for (const cg of extraManeuverUpgradeGrants) {
 masteryBonus += (baseQty + styleBonus) > 0 ? cg.ifAlreadyHaveDice : (Number.isFinite(cg.superiorityDice) ? cg.superiorityDice : 1);
 }
 }
 const hasMastery = extraManeuverUpgradeGrants.length > 0;
 const baseQtyTotal = baseQty + styleBonus + masteryBonus;
 const manualSuperiorityMax = resourceMaxOverride(session, "superiority");
 const qty = baseQtyTotal > 0 ? Math.max(1, baseQtyTotal + manualSuperiorityMax) : 0;
 const combinedSupLevel = Math.min(lvl, Math.max(baseSupClassesLevel, maxScaledSupLevel));
 const dieLevel = combinedSupLevel > 0 ? combinedSupLevel : lvl;
 const scaledSize = dieLevel >= 17 ? "d12" : dieLevel >= 13 ? "d10" : dieLevel >= 9 ? "d8" : dieLevel >= 5 ? "d6" : "d4";
 let rawSize = pickMaxDie(pickMaxDie(singleTableSize, scaledSize), grantScaledDie) || "d4";
 if (anyDieStepUp) {
 const idx = dieSteps.indexOf(rawSize);
 if (idx >= 0 && idx < dieSteps.length - 1) rawSize = dieSteps[idx + 1];
 }
 const size = qty > 0 ? rawSize : "";
 const used = Math.max(0, Number(session?.superiorityUsed) || 0);
 const remaining = Math.max(0, qty - used);
 const rawModOf = ab => modifier(scores[ab]);
 const _bestAb = list => list.reduce((best, ab) => { const m = rawModOf(ab); return m > best.mod ? { ability: ab, mod: m } : best; }, { ability: list[0], mod: rawModOf(list[0]) });
 const physBest = _bestAb(["Strength", "Dexterity", "Constitution"]);
 const mentBest = _bestAb(["Intelligence", "Wisdom", "Charisma"]);
 const genBest = mentBest.mod > physBest.mod ? mentBest : physBest;
 const physicalMod = physBest.mod;
 const mentalMod = mentBest.mod;
 const generalMod = genBest.mod;
 const prof = profile?.proficiency || 2;
 const manualManeuverDC = Number(session?.statModifiers?.maneuverDC) || 0;
 const physicalDC = 8 + prof + physicalMod + manualManeuverDC;
 const mentalDC = 8 + prof + mentalMod + manualManeuverDC;
 const generalDC = 8 + prof + generalMod + manualManeuverDC;
 const _mkSupSpec = (label, best, dc) => {
 const terms = [{ value: 8 }, { label: "Proficiency", value: prof, signed: true }, { label: best.ability, value: best.mod, signed: true }];
 _pushSignedTerm(terms, "Manual modifier", manualManeuverDC);
 return buildFormulaSpec({ label, rule: "8 + Proficiency + " + best.ability + (manualManeuverDC ? " + Manual modifier" : ""), terms, total: String(dc) });
 };
 const formulaSpecs = [
 _mkSupSpec("Physical Maneuver DC", physBest, physicalDC),
 _mkSupSpec("Mental Maneuver DC", mentBest, mentalDC),
 _mkSupSpec("General Maneuver DC", genBest, generalDC)
 ];
 const masteryManeuvers = extraManeuverUpgradeGrants.reduce((sum, cg) => sum + ((baseKnownCap + extraManeuverBase) > 0 ? (cg.ifAlreadyHaveCount || 3) : (cg.count || 1)), 0);
 const knownCap = baseKnownCap + extraManeuverBase + masteryManeuvers;
 const perfectManeuver = collectCharacterEffects(profile, session).some(e => e.type === "rollFloor" && e.scope === "superiorityDie" && !e.condition);
 const minRollThreshold = perfectManeuver && size ? sw5eMinRollThreshold(size) : 0;
 const splashBest = rawModOf("Strength") >= rawModOf("Dexterity") ? { ability: "Strength", mod: rawModOf("Strength") } : { ability: "Dexterity", mod: rawModOf("Dexterity") };
 const splashFighterDC = 8 + prof + splashBest.mod + manualManeuverDC;
 const splashFormulaSpecs = [_mkSupSpec("Maneuver Save DC", splashBest, splashFighterDC)];
 return {
 qty, baseQty: baseQtyTotal, manualSuperiorityMax, size, used, remaining, knownCap,
 freeD4Max: hasMastery ? prof : 0,
 splashFighterD4Max,
 minRollThreshold,
 splashFighterDC,
 manualManeuverDC,
 physicalMod, mentalMod, generalMod,
 physicalDC, mentalDC, generalDC,
 physicalAbility: physBest.ability, mentalAbility: mentBest.ability, generalAbility: genBest.ability,
 formulaSpecs,
 splashFormulaSpecs,
 dcFor: type => (qty === 0 && splashFighterD4Max > 0) ? splashFighterDC : (type === "Physical" ? physicalDC : type === "Mental" ? mentalDC : generalDC)
 };
}
function passiveFeatureProfile(profile, session) {
 const sp = speciesRecord(profile?.species);
 const speeds = {...(sp?.speeds || {})};
 const resistances = [...(sp?.resistances || [])];
 const immunities = [...(sp?.immunities || [])];
 const senses = [...(sp?.senses || [])];
 let slowedStep = null;
 for (const cf of profile?.customFeatures || []) {
 if (classOptionRule(cf.name)) continue;
 const parsed = parseTextPassiveEffects(cf.content, true);
 Object.assign(speeds, parsed.speeds);
 for (const r of parsed.resistances) if (!resistances.includes(r)) resistances.push(r);
 for (const im of parsed.immunities) if (!immunities.includes(im)) immunities.push(im);
 for (const s of parsed.senses) {
 if (s.startsWith("Darkvision ") && senses.some(x => x.startsWith("Darkvision ")) && /increases its range by 30 feet/i.test(cf.content || "")) {
 const idx = senses.findIndex(x => x.startsWith("Darkvision "));
 const cur = parseNumericStat(senses[idx]) || 60;
 senses[idx] = "Darkvision " + (cur + 30) + " ft";
 } else if (!senses.includes(s)) {
 senses.push(s);
 }
 }
 if (parsed.slowedStep !== null) slowedStep = parsed.slowedStep;
 }
 const archP = archetypePassiveSummary(profile, session);
 Object.assign(speeds, archP.speeds);
 for (const r of archP.resistances) if (!resistances.includes(r)) resistances.push(r);
 for (const im of archP.immunities) if (!immunities.includes(im)) immunities.push(im);
 for (const s of archP.senses) if (!senses.includes(s)) senses.push(s);
 if (archP.slowedStep && (!slowedStep || archP.slowedStep < slowedStep)) slowedStep = archP.slowedStep;
 return {speeds, resistances, immunities, senses, slowedStep};
}
function summarizePowerEffects(eff, choice = "", castLevel = null) {
 if (!eff) return "";
 const parts = [];
 if (choice) parts.push(choice);
 if (eff.acBonus) parts.push(signed(eff.acBonus) + " AC");
 if (eff.acBase) parts.push("AC " + eff.acBase + " + Dexterity");
 if (eff.speedBonus) parts.push("+" + eff.speedBonus + " ft");
 if (eff.speedMultiplier === 2) parts.push("×2 speed");
 if (eff.speedMultiplier === 0.5) parts.push("×½ speed");
 if (eff.speedZero) parts.push("Speed 0");
 if (eff.flySpeedZero) parts.push("Fly speed 0");
 if (eff.climbSpeed) parts.push("Climb");
 if (eff.resistances?.length) parts.push("Resist " + eff.resistances.join(", "));
 if (eff.immunities?.length) parts.push("Immune " + eff.immunities.join(", "));
 if (eff.appliesConditions?.length) parts.push(eff.appliesConditions.join(", "));
 if (eff.slowedLevels) parts.push("Slowed +" + eff.slowedLevels);
 if (eff.noReactions) parts.push("No reactions");
 if (eff.noHealing) parts.push("Cannot regain HP");
 const _scaledDieVal = (eff.castScaling?.die && Number.isFinite(castLevel))
 ? (resolveCastScalingValues({ die: eff.castScaling.die }, castLevel)?.die || "")
 : "";
 const _scaleRollBonus = raw => {
 const s = String(raw || "").trim();
 if (!_scaledDieVal || !/^[+\-\u2212]?\d*d\d+$/i.test(s)) return s;
 return (s.startsWith("-") || s.startsWith("\u2212") ? "\u2212" : "+") + _scaledDieVal;
 };
 if (eff.attackBonus) parts.push(_scaleRollBonus(eff.attackBonus) + " attacks");
 if (eff.weaponAttackBonus) {
 let wb = eff.weaponAttackBonus;
 if (eff.upcastWeaponBonus?.steps && Number.isFinite(castLevel)) {
 for (const [reqLvl, val] of eff.upcastWeaponBonus.steps) {
 if (castLevel >= reqLvl) wb = val;
 }
 }
 parts.push("+" + wb + " weapon hit");
 }
 if (eff.weaponDamageDice) parts.push(eff.weaponDamageDice + " damage");
 if (eff.saveBonus) parts.push(_scaleRollBonus(eff.saveBonus) + " saves");
 if (eff.checkBonus) parts.push(_scaleRollBonus(eff.checkBonus) + " checks");
 if (eff.allSaveAdv) parts.push("Advantage on all saves");
 if (eff.incomingAdvantage) parts.push("Incoming advantage");
 if (eff.incomingDisadvantage) parts.push("Incoming disadvantage");
 if (eff.ignoreExhaustion) parts.push("Ignore exhaustion");
 if (eff.senses?.length) parts.push(eff.senses.join(", "));
 return parts.join(" · ");
}
function activeEffectModifiers(profile, session) {
 return _cachedFor("activeEffectModifiers", profile, session, () => _activeEffectModifiersUncached(profile, session));
 return _activeEffectModifiersUncached(profile, session);
}
function _activeEffectModifiersUncached(profile, session) {
 const innateList = resolveInnateActiveEffects(profile, session);
 const combinedRaw = [...(session?.effects || [])];
 for (const ie of innateList) {
 if (!combinedRaw.some(e => normalizeName(e.name) === normalizeName(ie.name))) {
 combinedRaw.push(ie);
 }
 }
 const entries = combinedRaw.map(e => ({name: normalizeName(e.name), raw: e}));
 const has = target => entries.some(e => e.name === normalizeName(target));
 const scores = effectiveScores(profile, session);
 let acBonus = 0;
 const acSources = [];
 let unarmoredBase = 0;
 let unarmoredBaseSource = "";
 let speedBonus = 0;
 let speedMultiplier = 1;
 const speedSources = [];
 const altSpeeds = {};
 const resistances = [];
 const immunities = [];
 const senses = [];
 const rollModifiers = [];
 const tacticalNotes = [];
 const defensiveTacticalNotes = [];
 const pushTacticalNote = (msg, isDefensive = false) => {
 tacticalNotes.push(msg);
 if (isDefensive) defensiveTacticalNotes.push(msg);
 };
 let dexSaveBonus = 0;
 let allSaveBonus = 0;
 let maxHPBonus = 0;
 let incomingDisadvantage = false;
 let coverBonus = 0;
 let coverSource = "";
 const applyCover = (val, label) => { if (val > coverBonus) { coverBonus = val; coverSource = label; } };
 const defTraitsNow = resolveDefenseEffects(profile, session).combatTraits || [];
 const coverStepUp = defTraitsNow.some(ct => ct.kind === "coverStepUp");
 if (has("Three-quarters cover")) applyCover(5, "Three-quarters cover (+5)");
 else if (has("Half cover")) applyCover(coverStepUp ? 5 : 3, coverStepUp ? "Half cover → Three-quarters (+5 · Cover Strategist)" : "Half cover (+3)");
 else if (has("One-quarter cover")) applyCover(coverStepUp ? 3 : 2, coverStepUp ? "One-quarter → Half (+3 · Cover Strategist)" : "One-quarter cover (+2)");
 if (has("Empty Body")) {
 if (!resistances.includes("all (except force)")) resistances.push("all (except force)");
 }
 if (has("Step of the Wind")) {
 altSpeeds.fly = "walk";
 tacticalNotes.push("Step of the Wind: flying speed equal to walking speed until end of turn (fall if ending in the air unsupported)");
 }
 let auraHatredBonus = 0;
 let sharpshooterBonus = 0;
 const auraPresEntry = entries.find(e => e.name === "aura of presence")?.raw;
 if (auraPresEntry) {
 const wMod = Math.max(0, Number(auraPresEntry.value) || 0);
 if (wMod > 0) {
 allSaveBonus += wMod;
 rollModifiers.push("Aura of Presence (" + signed(wMod) + " saves)");
 }
 }
 const auraHatredEntry = entries.find(e => e.name === "aura of hatred")?.raw;
 if (auraHatredEntry) {
 const cMod = Math.max(1, auraHatredEntry.value || 1);
 auraHatredBonus = cMod;
 tacticalNotes.push("Aura of Hatred: +" + cMod + " to first melee weapon damage roll each round");
 }
 const auraVigorEntry = entries.find(e => e.name === "aura of vigor (guardian)")?.raw;
 if (auraVigorEntry) {
 pushTacticalNote("Aura of Vigor (Guardian): gain +" + Math.max(1, auraVigorEntry.value || 1) + " temporary HP at start of turn", true);
 }
 if (has("Aura of Warding")) {
 pushTacticalNote("Aura of Warding: resistance to damage from force powers", true);
 }
 const ssEntry = entries.find(e => e.name === "sharpshooter's routine")?.raw;
 if (ssEntry && (ssEntry.fromOwnerCast === true || (ssEntry.targetScope !== "allies" && ssEntry.targetScope !== "self"))) {
 const ownsSelfRoutine = Boolean(profile && ownedClassOptions(profile, session).some(o => normalizeName(o.name) === "sharpshooter's routine"));
 if (!ownsSelfRoutine) {
 const ssVal = Math.max(0, Number(ssEntry.value) || 0);
 if (ssVal > 0) {
 sharpshooterBonus = ssVal;
 rollModifiers.push("Sharpshooter's Routine (" + signed(ssVal) + " first weapon attack/turn)");
 }
 }
 }
 const crbResolved = resolveConsumableRollBonuses(profile, session);
 for (const crb of crbResolved.eligible) {
 if (crb.isPower) continue;
 const domTag = (crb.domainChosenOnGrant && crb.chosenDomain)
 ? (" · " + crb.chosenDomain)
 : (crb.rollDomains.length && crb.rollDomains.length < 4 ? (" · " + crb.rollDomains.filter(d => d !== "initiative").join("/")) : "");
 const endTag = crb.endsEffectOnUse ? "end no action: " : (crb.endsPowerOnUse ? "ends power: " : "");
 rollModifiers.push(crb.effectName + " (" + endTag + crb.bonusDisplay + domTag + ")");
 }
 const caSelfActiveEntry = entries.find(e => e.name === "critical analysis")?.raw;
 if (caSelfActiveEntry) {
 const caModeNow = normalizeCriticalAnalysisTargetMode(caSelfActiveEntry.targetMode, "hostile");
 if (caModeNow === "ally") {
 const caAbLive = profile ? scholarCriticalAnalysisAbility(profile, session) : "Intelligence";
 const caModLive = Math.max(1, modifier((scores && scores[caAbLive]) ?? 10));
 tacticalNotes.push("Critical Analysis (Ally): analyzed ally can end it (no action) to add +" + caModLive + " to 1 attack roll, ability check, or saving throw (once per short or long rest per ally)");
 }
 }
 let oaDisadvantage = false;
 if (has("Force Shield")) {
 const bonus = Math.max(1, modifier(scores.Wisdom), modifier(scores.Charisma));
 acBonus += bonus;
 acSources.push("Force Shield (" + signed(bonus) + ")");
 }
 const ashlaEntry = entries.find(e => e.name === "force affinity: ashla")?.raw;
 if (ashlaEntry) {
 const ashlaLvl = Math.max(1, ashlaEntry.value || 1);
 maxHPBonus += ashlaLvl;
 rollModifiers.push("Force Affinity: Ashla (+" + ashlaLvl + " Max HP)");
 }
 if (has("Force-Empowered Self: Deflection")) {
 const entry = entries.find(e => e.name === "force-empowered self: deflection")?.raw;
 const bonus = entry?.value || 2;
 acBonus += bonus;
 acSources.push("Force-Empowered Self (Deflection " + signed(bonus) + ")");
 }
 if (has("Force-Empowered Self: Slow Time")) {
 const entry = entries.find(e => e.name === "force-empowered self: slow time")?.raw;
 const bonus = entry?.value || 10;
 speedBonus += bonus;
 speedSources.push("Force-Empowered Self (Slow Time +" + bonus + " ft)");
 }
 if (has("Hidden")) incomingDisadvantage = true;
 let strConSaveBonus = 0;
 let bodyOverBother = has("Body Over Bother");
 let mindOverMatter = has("Mind Over Matter");
 let damageReduction = 0;
 let attackDamageBonus = 0;
 let blindfightingDoubled = has("Blindfighting: Doubled");
 const valueOf = target => entries.find(e => e.name === normalizeName(target))?.raw?.value || 0;
 if (has("Evasive Footwork")) {
 const v = valueOf("Evasive Footwork") || 1;
 acBonus += v;
 acSources.push("Evasive Footwork (" + signed(v) + ")");
 }
 if (has("Primal Endurance")) {
 const v = valueOf("Primal Endurance") || 1;
 acBonus += v;
 acSources.push("Primal Endurance (" + signed(v) + ")");
 }
 if (has("Steady the Nerves")) {
 const v = valueOf("Steady the Nerves") || 1;
 allSaveBonus += v;
 rollModifiers.push("Steady the Nerves (" + signed(v) + " saves)");
 }
 if (has("Precise Movements")) {
 const v = valueOf("Precise Movements") || 5;
 speedBonus += v;
 speedSources.push("Precise Movements (+" + v + " ft)");
 }
 if (has("Wrestle and Drag")) {
 tacticalNotes.push("Wrestle and Drag: drag grappled creature at full speed until end of turn");
 }
 if (has("Deliberate Movement")) {
 tacticalNotes.push("Deliberate Movement: ignore unenhanced difficult terrain until end of turn");
 }
 if (has("Charge")) {
 const v = valueOf("Charge") || 5;
 speedBonus += v;
 speedSources.push("Charge (+" + v + " ft)");
 tacticalNotes.push("Charge: ignore unenhanced difficult terrain until start of next turn");
 }
 if (has("Incite")) {
 const v = valueOf("Incite") || 1;
 attackDamageBonus += v;
 rollModifiers.push("Incite (" + signed(v) + " damage)");
 }
 if (has("Adrenaline Hit")) {
 const v = valueOf("Adrenaline Hit") || 1;
 damageReduction += v;
 pushTacticalNote("Adrenaline Hit: reduce incoming damage by " + v, true);
 }
 let enhancementInjectionBonus = 0;
 const abilityCheckBonuses = {};
 if (has("Enhancement Injection") && (session?.temp || 0) > 0) {
 const v = valueOf("Enhancement Injection") || 1;
 strConSaveBonus += v;
 enhancementInjectionBonus = v;
 abilityCheckBonuses.Strength = (abilityCheckBonuses.Strength || 0) + v;
 abilityCheckBonuses.Constitution = (abilityCheckBonuses.Constitution || 0) + v;
 rollModifiers.push("Enhancement Injection (" + signed(v) + " Strength/Constitution checks & saves)");
 }
 if (has("Equilibrium Mark")) {
 const eqArm = equippedRule(session, "armor");
 const eqEligible = !equippedUnanchoredShield(session) && (!eqArm || eqArm.armor === "Light");
 if (eqEligible) {
 const eqBonus = Math.max(1, Math.floor(modifier(scores.Dexterity) / 2));
 acBonus += eqBonus;
 dexSaveBonus += eqBonus;
 acSources.push("Equilibrium Mark (" + signed(eqBonus) + " vs marked)");
 rollModifiers.push("Equilibrium Mark (" + signed(eqBonus) + " Dexterity saves vs marked)");
 }
 }
 if (has("Defense Mark")) {
 const defRed = Math.max(1, Math.floor(Math.max(modifier(scores.Strength), modifier(scores.Constitution)) / 2));
 pushTacticalNote("Defense Mark: reduce damage from marked target by " + defRed + " (min 1 reduction, floor 1 damage)", true);
 }
 if (has("Secured: Light Shield") && !equippedUnanchoredShield(session)) {
 acBonus += 1;
 acSources.push("Secured: Light Shield (+1)");
 }
 if (has("Dual Wield AC")) {
 const v = valueOf("Dual Wield AC") || 1;
 acBonus += v;
 acSources.push("Dual Wield Mastery (" + signed(v) + ")");
 }
 if (has("Duelist Mastery (+prof AC)")) {
 const v = profile?.proficiency || 2;
 acBonus += v;
 acSources.push("Duelist Mastery (" + signed(v) + " vs 1 melee hit)");
 }
 if (has("Secured Mastery (+prof AC)")) {
 const v = profile?.proficiency || 2;
 acBonus += v;
 acSources.push("Secured Mastery (" + signed(v) + " vs 1 hit)");
 }
 let initiativeFlatBonus = 0;
 const initiativeFlatSources = [];
 let conSaveBonus = 0;
 const skillBonuses = {};
 const addSkillBonus = (skName, val) => { skillBonuses[skName] = (skillBonuses[skName] || 0) + val; };
 if (enhancementInjectionBonus) addSkillBonus("Athletics", enhancementInjectionBonus);
 let feintingAttackAdv = has("Feinting Attack");
 if (has("One Step Ahead")) {
 const v = valueOf("One Step Ahead") || 1;
 initiativeFlatBonus += v;
 initiativeFlatSources.push("One Step Ahead (" + signed(v) + ")");
 rollModifiers.push("One Step Ahead (" + signed(v) + " Initiative)");
 }
 if (has("Self-Preservation")) {
 const v = valueOf("Self-Preservation") || 1;
 allSaveBonus += v;
 rollModifiers.push("Self-Preservation (" + signed(v) + " save)");
 }
 if (has("Firewall")) {
 const v = valueOf("Firewall") || 1;
 allSaveBonus += v;
 rollModifiers.push("Firewall (" + signed(v) + " vs tech save)");
 }
 if (has("Heads Up")) {
 const v = valueOf("Heads Up") || 1;
 allSaveBonus += v;
 rollModifiers.push("Heads Up (" + signed(v) + " save)");
 }
 if (has("One with the Force")) {
 const v = valueOf("One with the Force") || 1;
 conSaveBonus += v;
 rollModifiers.push("One with the Force (" + signed(v) + " Constitution concentration save)");
 }
 if (has("Targeted Strike")) {
 const v = valueOf("Targeted Strike") || 1;
 attackDamageBonus += v;
 rollModifiers.push("Targeted Strike (" + signed(v) + " attack & damage)");
 }
 for (const [mName, mSkill] of [
 ["Assist", "Medicine"], ["Conceal", "Stealth"], ["Deceive", "Deception"], ["Empathize", "Insight"],
 ["Flex", "Athletics"], ["Flourish", "Sleight of Hand"], ["Handle Animal", "Animal Handling"],
 ["Investigate", "Investigation"], ["Naturalize", "Nature"], ["Perceive", "Perception"],
 ["Perform", "Performance"], ["Persuade", "Persuasion"], ["Pilot", "Piloting"],
 ["Program", "Technology"], ["Study", "Lore"], ["Survive", "Survival"],
 ["Threaten", "Intimidation"], ["Tumble", "Acrobatics"]
 ]) {
 if (has(mName)) { const v = valueOf(mName) || 1; addSkillBonus(mSkill, v); rollModifiers.push(mName + " (+" + v + " " + mSkill + ")"); }
 }
 const assessManEntry = entries.find(e => e.name === "assess the situation" && e.raw?.source?.kind !== "power");
 if (assessManEntry) { const v = Number(assessManEntry.raw?.value) || 1; addSkillBonus("Perception", v); addSkillBonus("Investigation", v); rollModifiers.push("Assess the Situation (+" + v + " Perception/Investigation)"); }
 if (has("Wild Senses")) { const v = valueOf("Wild Senses") || 1; addSkillBonus("Perception", v); addSkillBonus("Survival", v); rollModifiers.push("Wild Senses (+" + v + " Perception/Survival)"); }
 if (bodyOverBother) rollModifiers.push("Body Over Bother (Strength/Dexterity/Constitution saves use best physical modifier)");
 if (mindOverMatter) rollModifiers.push("Mind Over Matter (Intelligence/Wisdom/Charisma saves use best mental modifier)");
 const removedResistances = [];
 let allSaveAdv = false;
 let dexSaveDisadv = false;
 const dexSaveDisadvSources = [];
 const abilityCheckAdv = new Set();
 const abilityCheckDisadv = new Set();
 const abilitySaveDisadv = new Set();
 const abilitySaveDisadvSources = {};
 let allCheckDisadv = false;
 const allCheckDisadvSources = [];
 let allAttackAdv = false;
 let meleeWeaponAdv = false;
 let allAttackDisadv = false;
 let speedMax = null;
 const speedMaxSources = [];
 let weaponAttackBonus = has("Targeted Strike") ? (valueOf("Targeted Strike") || 1) : 0;
 let weaponDamageBonus = 0;
 const weaponDamageDice = [];
 let meleeUsesForceMod = false;
 let strConSaveProf = false;
 let initiativeAdv = false;
 let flySpeedZero = false;
 let carryingMultiplier = 1;
 const skillExpertiseGrants = [];
 let unarmedDieStep = 0;
 let unarmedBonus = 0;
 for (const {raw} of entries) {
 const p = powerRule(raw.name);
 const eff = p?.effects;
 if (eff) {
 if (raw.targetScope === "allies" && !raw.casterCombatantId) continue;
 if (eff.charges?.perTurn && raw.surgeActive === false) continue;
 const castLvl = raw.castLevel || eff.baseLevel || p.level || 1;
 const choice = String(raw.choice || "").trim();
 const choices = Array.isArray(raw.choices) ? raw.choices : (choice ? [choice] : []);
 if (eff.charges?.dynamicCover && (raw.charges ?? eff.charges.base) > 0) {
 const chCount = raw.charges ?? eff.charges.base;
 const covBonus = chCount >= 3 ? 5 : chCount === 2 ? 3 : 2;
 applyCover(covBonus, p.name + " (+" + covBonus + " · " + chCount + " piles)");
 }
 const ae = Array.isArray(p.activeEffects) ? p.activeEffects : [];
 const isCasterTargetDebuff = Boolean(eff.targetDebuff && raw.fromConcentration);
 if (!isCasterTargetDebuff && eff.acBonus && !ae.some(x => x.type === "acBonus" && !x.condition && Number.isFinite(x.value))) {
 acBonus += eff.acBonus;
 acSources.push(p.name + " (" + signed(eff.acBonus) + ")");
 }
 if (eff.acBase && eff.acBase > unarmoredBase) {
 unarmoredBase = eff.acBase;
 unarmoredBaseSource = p.name + " (" + eff.acBase + " + Dexterity)";
 }
 if (eff.speedBonus && !ae.some(x => x.type === "speed" && (!x.mode || x.mode === "walk") && Number.isFinite(x.bonus))) {
 speedBonus += eff.speedBonus;
 speedSources.push(p.name + " (+" + eff.speedBonus + " ft)");
 }
 if (eff.speedMultiplier && !ae.some(x => x.type === "speed" && (!x.mode || x.mode === "walk") && Number.isFinite(x.multiplier))) {
 speedMultiplier *= eff.speedMultiplier;
 speedSources.push(p.name + " (×" + (eff.speedMultiplier === 0.5 ? "½" : eff.speedMultiplier) + ")");
 }
 if (!isCasterTargetDebuff && eff.flySpeedZero) flySpeedZero = true;
 if (!isCasterTargetDebuff && Number.isFinite(eff.speedMax) && eff.speedMax >= 0) {
 speedMax = speedMax === null ? eff.speedMax : Math.min(speedMax, eff.speedMax);
 speedMaxSources.push(p.name + " (max " + eff.speedMax + " ft)");
 }
 if (eff.climbSpeed) altSpeeds.climb = eff.climbSpeed;
 for (const r of eff.resistances || []) if (!resistances.includes(r)) resistances.push(r);
 for (const im of eff.immunities || []) if (!immunities.includes(im)) immunities.push(im);
 for (const s of eff.senses || []) if (!senses.includes(s)) senses.push(s);
 if (!isCasterTargetDebuff && eff.dexSaveBonus) dexSaveBonus += eff.dexSaveBonus;
 if (eff.allSaveBonus && !ae.some(x => x.type === "saveMod" && x.abilities === "all" && Number.isFinite(x.value))) allSaveBonus += eff.allSaveBonus;
 if (eff.maxHPBase) {
 if (!ae.some(x => x.type === "hpMod" && Number.isFinite(x.flat))) maxHPBonus += eff.maxHPBase + Math.max(0, castLvl - (eff.baseLevel || 1)) * (eff.maxHPPerUpcast || 0);
 }
 if (!isCasterTargetDebuff && eff.dexSaveDisadv) {
 dexSaveDisadv = true;
 dexSaveDisadvSources.push(p.name);
 }
 if (!isCasterTargetDebuff && Array.isArray(eff.saveDisadvAbilities)) {
 for (const ab of eff.saveDisadvAbilities) {
 abilitySaveDisadv.add(ab);
 if (!abilitySaveDisadvSources[ab]) abilitySaveDisadvSources[ab] = [];
 abilitySaveDisadvSources[ab].push(p.name);
 }
 }
 if (eff.allSaveAdv && !ae.some(x => x.type === "saveMod" && x.abilities === "all" && x.mode === "advantage")) allSaveAdv = true;
 if (eff.incomingDisadvantage) incomingDisadvantage = true;
 if (eff.allAttackAdv) allAttackAdv = true;
 if (eff.meleeWeaponAdv) meleeWeaponAdv = true;
 if (!isCasterTargetDebuff && eff.allAttackDisadv) allAttackDisadv = true;
 if (!isCasterTargetDebuff && eff.allCheckDisadv) {
 allCheckDisadv = true;
 allCheckDisadvSources.push(p.name);
 }
 if (eff.meleeUsesForceMod) meleeUsesForceMod = true;
 if (eff.strConSaveProf) strConSaveProf = true;
 if (eff.upcastWeaponBonus) {
 let stepBonus = 1;
 for (const [lvlReq, val] of eff.upcastWeaponBonus.steps || []) {
 if (castLvl >= lvlReq) stepBonus = val;
 }
 if (!ae.some(x => x.type === "attackDamageMod" && Number.isFinite(x.attackBonus))) weaponAttackBonus += stepBonus;
 if (eff.weaponDamageBonus && !ae.some(x => x.type === "attackDamageMod" && Number.isFinite(x.damageBonus))) weaponDamageBonus += stepBonus;
 } else {
 if (eff.weaponAttackBonus && !ae.some(x => x.type === "attackDamageMod" && Number.isFinite(x.attackBonus))) weaponAttackBonus += eff.weaponAttackBonus;
 if (eff.weaponDamageBonus && !ae.some(x => x.type === "attackDamageMod" && Number.isFinite(x.damageBonus))) weaponDamageBonus += eff.weaponDamageBonus;
 }
 if (eff.weaponDamageDice && !ae.some(x => x.type === "attackDamageMod" && x.extraDice)) {
 if (!(eff.charges && !eff.charges.perTurn && raw.charges === 0)) {
 weaponDamageDice.push(eff.weaponDamageDice + " (" + p.name + ")");
 }
 }
 if (eff.choiceKind === "energyDamageType" || eff.choiceKind === "absorbEnergyDamageType" || eff.choiceKind === "disperseDamageType") {
 const dt = choice.toLowerCase();
 if (dt) {
 if (eff.removesChosenResistance) {
 if (!isCasterTargetDebuff && !removedResistances.includes(dt)) removedResistances.push(dt);
 pushTacticalNote(p.name + ": loses " + dt + " resistance and takes +2d6 " + dt + " damage", true);
 } else if (!isCasterTargetDebuff) {
 if (!resistances.includes(dt)) resistances.push(dt);
 }
 }
 } else if (eff.choiceKind === "forceEnlightenment" || eff.choiceKind === "enhanceDroid") {
 const cLow = choice.toLowerCase();
 const hasAdvPrim = ab => ae.some(x => x.type === "conditionalCheckMod" && x.ability === ab && x.mode === "advantage");
 if (cLow.includes("strength") || cLow.includes("servomotor")) {
 if (!hasAdvPrim("Strength")) abilityCheckAdv.add("Strength");
 if (!ae.some(x => x.type === "sizeMod" && Number.isFinite(x.carryMultiplier))) carryingMultiplier = Math.max(carryingMultiplier, 2);
 } else if (cLow.includes("dexterity") || cLow.includes("motivator")) {
 if (!hasAdvPrim("Dexterity")) abilityCheckAdv.add("Dexterity");
 if (!ae.some(x => x.type === "combatTrait" && /falling 20 ft/i.test(x.note || ""))) pushTacticalNote(p.name + ": no falling damage from ≤20 ft while not incapacitated", true);
 } else if (cLow.includes("constitution") || cLow.includes("power core")) {
 if (!hasAdvPrim("Constitution")) abilityCheckAdv.add("Constitution");
 } else if (cLow.includes("intelligence") || cLow.includes("databanks")) {
 if (!hasAdvPrim("Intelligence")) abilityCheckAdv.add("Intelligence");
 } else if (cLow.includes("wisdom") || cLow.includes("sensors")) {
 if (!hasAdvPrim("Wisdom")) abilityCheckAdv.add("Wisdom");
 } else if (cLow.includes("charisma") || cLow.includes("relations")) {
 if (!hasAdvPrim("Charisma")) abilityCheckAdv.add("Charisma");
 }
 } else if (eff.choiceKind === "alterSelf") {
 const cLow = choice.toLowerCase();
 if (cLow.includes("aquatic")) {
 if (!ae.some(x => x.type === "speed" && x.mode === "swim")) altSpeeds.swim = "walk";
 } else if (cLow.includes("natural weapons")) {
 if (!ae.some(x => x.type === "weaponRule" && x.kind === "unarmedDieStepUp")) unarmedDieStep += 1;
 if (!ae.some(x => x.type === "attackDamageMod" && x.scope === "unarmed" && Number.isFinite(x.attackBonus))) unarmedBonus += 1;
 }
 } else if (eff.choiceKind === "bestowCurse" || eff.choiceKind === "bestowVirus") {
 if (abilities.includes(choice) && !(eff.targetDebuff && raw.fromConcentration)) {
 abilityCheckDisadv.add(choice);
 abilitySaveDisadv.add(choice);
 } else if (choice) {
 tacticalNotes.push(p.name + ": " + choice);
 }
 } else if (eff.choiceKind === "abilityCheckDisadv") {
 if (abilities.includes(choice) && !(eff.targetDebuff && raw.fromConcentration)) abilityCheckDisadv.add(choice);
 } else if (eff.choiceKind === "skillExpertise") {
 if (choice && skills[choice]) skillExpertiseGrants.push(choice);
 }
 if ((eff.attackBonus || eff.saveBonus || eff.checkBonus) && !isCasterTargetDebuff) {
 const hasAtkPrim = ae.some(x => x.type === "attackDamageMod" && (x.attackBonusDie || Number.isFinite(x.attackBonus)));
 const hasSavePrim = ae.some(x => x.type === "saveMod");
 const hasCheckPrim = ae.some(x => x.type === "conditionalCheckMod" || x.type === "skillBonus");
 const bits = [
 (eff.attackBonus && !hasAtkPrim) ? eff.attackBonus + " attacks" : "",
 (eff.saveBonus && !hasSavePrim) ? eff.saveBonus + " saves" : "",
 (eff.checkBonus && !hasCheckPrim) ? eff.checkBonus + " checks" : ""
 ].filter(Boolean).join(", ");
 if (bits) rollModifiers.push(p.name + " (" + bits + ")");
 }
 for (const n of eff.notes || []) tacticalNotes.push(p.name + ": " + interpolateRuleTokens(n, profile, session, { power: p, entry: raw }));
 continue;
 }
 const cf = (profile?.customFeatures || []).find(f => normalizeName(f.name) === normalizeName(raw.name));
 if (cf && !classOptionRule(cf.name)) {
 const activeClause = String(cf.content || "").split(/\n\s*Additionally,\s+as a bonus action/i)[1] || cf.content;
 const parsed = parseTextPassiveEffects(activeClause, false);
 Object.assign(altSpeeds, parsed.speeds);
 for (const s of parsed.senses) if (!senses.includes(s)) senses.push(s);
 for (const n of parsed.notes) tacticalNotes.push(cf.name + ": " + n);
 }
 }
 let critRangeBonus = 0;
 let nimanForceMelee = false;
 for (const activeForm of activeLightsaberForms(session)) {
 const fm = activeForm.mechanics;
 if (!fm) continue;
 if (fm.summary) {
 tacticalNotes.push(activeForm.name + ": " + interpolateRuleTokens(fm.summary, profile, session));
 }
 }
 if (coverBonus > 0) {
 acBonus += coverBonus;
 dexSaveBonus += coverBonus;
 acSources.push(coverSource);
 }
 const archP = archetypePassiveSummary(profile, session);
 if (archP.acBonus) { acBonus += archP.acBonus; acSources.push(...archP.acSources); }
 if (archP.unarmoredBase && archP.unarmoredBase > unarmoredBase) {
 unarmoredBase = archP.unarmoredBase;
 unarmoredBaseSource = archP.unarmoredBaseSource;
 }
 if (archP.initAdv) initiativeAdv = true;
 if (archP.initBonus) {
 const abMap = {INT: "Intelligence", WIS: "Wisdom", CHA: "Charisma", STR: "Strength", DEX: "Dexterity", CON: "Constitution"};
 const iv = archP.initBonus === "PROF" ? (profile?.proficiency || 2)
 : archP.initBonus === "HALF_PROF" ? Math.floor((profile?.proficiency || 2) / 2)
 : abMap[archP.initBonus] ? modifier(effectiveScores(profile, session)[abMap[archP.initBonus]])
 : Number(archP.initBonus) || 0;
 if (iv) {
 initiativeFlatBonus += iv;
 initiativeFlatSources.push((session?.approach || "Archetype") + " (" + signed(iv) + ")");
 }
 }
 if (archP.saveBonuses?.all) allSaveBonus += archP.saveBonuses.all;
 if (archP.critRangeBonus) critRangeBonus += archP.critRangeBonus;
 return {
 acBonus, acSources,
 unarmoredBase, unarmoredBaseSource,
 speedBonus, speedMultiplier, speedSources,
 altSpeeds, resistances, immunities, senses,
 rollModifiers, oaDisadvantage,
 tacticalNotes,
 defensiveTacticalNotes,
 dexSaveBonus, allSaveBonus, maxHPBonus, incomingDisadvantage,
 critRangeBonus, nimanForceMelee,
 strConSaveBonus, bodyOverBother, mindOverMatter, damageReduction, attackDamageBonus, blindfightingDoubled,
 removedResistances,
 allSaveAdv,
 dexSaveDisadv, dexSaveDisadvSources, abilityCheckAdv, abilityCheckDisadv, abilitySaveDisadv, abilitySaveDisadvSources,
 allCheckDisadv, allCheckDisadvSources, speedMax, speedMaxSources,
 allAttackAdv, meleeWeaponAdv, allAttackDisadv, weaponAttackBonus, weaponDamageBonus, weaponDamageDice,
 meleeUsesForceMod, strConSaveProf, initiativeAdv,
 flySpeedZero, carryingMultiplier, skillExpertiseGrants, unarmedDieStep, unarmedBonus,
 initiativeFlatBonus, initiativeFlatSources, conSaveBonus, skillBonuses, abilityCheckBonuses, enhancementInjectionBonus, feintingAttackAdv,
 auraHatredBonus, sharpshooterBonus
 };
}
function isStatblockProfile(profile) {
 return Boolean(profile && profile.isStatblock && profile.statblock);
}
function savingThrowTotal(profile, session, ability, c = null, effMods = null) {
 const cond = c || conditionState(session, profile);
 const mods = effMods || activeEffectModifiers(profile, session);
 const traits = characterTraits(profile, session);
 let saveRank = traits.savingThrowRanks?.get(ability) || (traits.savingThrows.has(ability) ? 1 : 0);
 if (mods.strConSaveProf && (ability === "Strength" || ability === "Constitution")) saveRank = Math.max(saveRank, 1);
 const _ownsAdaptRoutine = Array.isArray(session?.classOptions) && session.classOptions.some(n => normalizeName(typeof n === "string" ? n : n?.name) === "adaptability routine");
 const _adaptSuppressedByCond = _ownsAdaptRoutine && (session?.effects || []).some(e => { const k = normalizeName(e?.name); return k === "unconscious" || k === "dead"; });
 const adaptBonus = (saveRank === 0 && !_adaptSuppressedByCond && (session?.effects || []).some(e => normalizeName(e.name) === "adaptability routine" && (e.targetScope || "self") === "self" && e.choice === ability)) ? Math.floor(profile.proficiency / 2) : 0;
 let baseMod = effectiveModifier(profile, session, ability, cond);
 let substitutedFrom = "";
 const _genManList = generalManeuverOverrides(profile, session);
 if (mods.bodyOverBother && ["Strength", "Dexterity", "Constitution"].includes(ability)) {
 const isBobGeneral = _genManList.some(v => normalizeName(v) === "body over bother");
 const bobPool = isBobGeneral ? abilities : ["Strength", "Dexterity", "Constitution"];
 const best = bobPool.reduce((acc, ab) => {
 const m = effectiveModifier(profile, session, ab, cond);
 return m > acc.mod ? {ab, mod: m} : acc;
 }, {ab: ability, mod: baseMod});
 if (best.mod > baseMod) {
 baseMod = best.mod;
 substitutedFrom = best.ab + " (Body Over Bother)";
 }
 }
 if (mods.mindOverMatter && ["Intelligence", "Wisdom", "Charisma"].includes(ability)) {
 const isMomGeneral = _genManList.some(v => normalizeName(v) === "mind over matter");
 const momPool = isMomGeneral ? abilities : ["Intelligence", "Wisdom", "Charisma"];
 const best = momPool.reduce((acc, ab) => {
 const m = effectiveModifier(profile, session, ab, cond);
 return m > acc.mod ? {ab, mod: m} : acc;
 }, {ab: ability, mod: baseMod});
 if (best.mod > baseMod) {
 baseMod = best.mod;
 substitutedFrom = best.ab + " (Mind Over Matter)";
 }
 }
 const saveEff = resolveSaveEffects(profile, session, ability);
 if (Array.isArray(saveEff?.swapAbilities) && saveEff.swapAbilities.length) {
 for (const sw of saveEff.swapAbilities) {
 if (!sw?.ability) continue;
 const altMod = effectiveModifier(profile, session, sw.ability, cond);
 if (altMod > baseMod) {
 baseMod = altMod;
 substitutedFrom = sw.ability + " (" + sw.source + ")";
 }
 }
 }
 let rigidNote = "";
 if (ability === "Dexterity" && baseMod > 0 && !substitutedFrom) {
 const hasDexCap3 = resolveDefenseEffects(profile, session).combatTraits.some(ct => ct.kind === "dexCap3");
 if (hasDexCap3 && baseMod > 3) {
 baseMod = 3;
 rigidNote = "Muscled Menace (max +3 Dexterity)";
 }
 if (saveEff?.halfPositiveMod) {
 baseMod = Math.floor(baseMod / 2);
 rigidNote = rigidNote ? (rigidNote + "; Rigid armor (½ Dexterity)") : "Rigid armor (½ Dexterity)";
 }
 }
 const anchorDexSaveBonus = (ability === "Dexterity" && session)
 ? (armorStats(profile, session).anchorCoverAC || 0) : 0;
 const effectBonus =
 (ability === "Dexterity" ? ((mods.dexSaveBonus || 0) + anchorDexSaveBonus) : 0) +
 ((ability === "Strength" || ability === "Constitution") ? (mods.strConSaveBonus || 0) : 0) +
 (ability === "Constitution" ? (mods.conSaveBonus || 0) : 0) +
 (mods.allSaveBonus || 0) +
 (saveEff?.bonus || 0);
 const manualMod = Number(session?.statModifiers?.["save:" + ability]) || 0;
 const itemSaves = resolveEquippedItemSaveBonuses(profile, session);
 const itemSaveBonus = itemSaves.total || 0;
 const saveImportTw = resolveImportTweakStatDelta(profile, session, "save:" + ability);
 const importTweakBonus = saveImportTw.bonus || 0;
 const importTweakOverride = saveImportTw.override;
 const saveBonusDice = [], saveBonusDieEntries = [], seenDie = new Set();
 const addDie = (raw, src) => {
 const s = String(raw || "").trim();
 if (!s) return;
 const neg = s[0] === "-" || s[0] === "−", d = s.replace(/^[+−-]\s*/, "").trim();
 if (!d) return;
 const tok = (neg ? "−" : "+") + d;
 saveBonusDice.push(tok);
 saveBonusDieEntries.push({ die: tok, unsignedDie: d, neg, source: src || "Effect" });
 if (src) seenDie.add(normalizeName(src));
 };
 (saveEff?.saveBonusDieEntries || []).forEach(e => addDie(e.die, e.source));
 if (!saveBonusDice.length) (saveEff?.saveBonusDice || []).forEach(t => addDie(t, "Effect"));
 for (const raw of (session?.effects || [])) {
 if (!raw || typeof raw !== "object" || raw.active === false || raw.targetScope === "allies") continue;
 const nm = String(raw.name || "").trim(), rec = nm ? powerRule(nm) : null;
 if ((rec?.effects?.targetDebuff && raw.fromConcentration) || (nm && seenDie.has(normalizeName(nm)))) continue;
 if ((rec?.activeEffects || []).some(x => x?.type === "saveMod" && x.mode === "die") || (raw.effects || []).some(x => x?.type === "saveMod" && x.mode === "die")) continue;
 const sb = (typeof raw.saveBonus === "string" && raw.saveBonus.trim()) ? raw.saveBonus : rec?.effects?.saveBonus;
 if (typeof sb === "string" && /\d*d\d+/i.test(sb)) addDie(sb, nm || "Effect");
 }
 const fmtDisp = t => formatToHitDisplay(t, saveBonusDice);
 const _pushDieTerms = terms => {
 for (const de of saveBonusDieEntries) {
 terms.push({ label: de.source || "Bonus die", value: de.die, source: de.source && de.source !== "Effect" ? de.source : undefined });
 }
 };
 const _pushSaveEffectTerms = terms => {
 const modEffOnly = effectBonus - (saveEff?.bonus || 0);
 _pushSignedTerm(terms, "Active effects", modEffOnly);
 if (Array.isArray(saveEff?.bonusSources) && saveEff.bonusSources.length) {
 for (const bs of saveEff.bonusSources) _pushSignedTerm(terms, bs.label || "Effect", bs.value, bs.source ? { source: bs.source } : null);
 } else {
 _pushSignedTerm(terms, "Active effects", saveEff?.bonus || 0);
 }
 };
 if (isStatblockProfile(profile) && profile.statblock.saves && Number.isFinite(profile.statblock.saves[ability])) {
 const sbBase = profile.statblock.saves[ability];
 const sbScoreDelta = effectiveModifier(profile, session, ability, cond) - modifier(profile.scores?.[ability] ?? 10);
 const sbTotal = sbBase + sbScoreDelta + effectBonus + manualMod;
 const sbTerms = [{ label: "Statblock base", value: sbBase, signed: true }];
 _pushSignedTerm(sbTerms, ability + " change", sbScoreDelta);
 _pushSaveEffectTerms(sbTerms);
 _pushSignedTerm(sbTerms, "Manual modifier", manualMod);
 _pushDieTerms(sbTerms);
 const formulaSpec = buildFormulaSpec({ label: ability + " Saving Throw", rule: "Statblock base + Bonuses", terms: sbTerms, total: fmtDisp(sbTotal) });
 return { total: sbTotal, baseMod, saveRank: Math.max(saveRank, 1), adaptBonus: 0, effectBonus, itemSaveBonus: 0, itemSaveSources: [], manualMod, substitutedFrom, rigidNote, saveBonusDice, saveBonusDieEntries, displayTotal: fmtDisp(sbTotal), formulaSpec };
 }
 const finalTotal = importTweakOverride !== null ? (importTweakOverride + manualMod) : (baseMod + saveRank * profile.proficiency + adaptBonus + effectBonus + itemSaveBonus + importTweakBonus + manualMod);
 const terms = [];
 let rule = "1d20 + " + ability + " + Proficiency + Bonuses";
 if (importTweakOverride !== null) {
 rule = "Imported override" + (manualMod ? " + Manual modifier" : "");
 terms.push({ label: "Imported override", value: importTweakOverride, signed: true });
 } else {
 const abLbl = substitutedFrom ? ability + " (" + substitutedFrom + ")" : ability;
 terms.push({ label: abLbl, value: baseMod, signed: true });
 if (saveRank === 2) _pushSignedTerm(terms, "Expertise", 2 * profile.proficiency);
 else if (saveRank === 1) _pushSignedTerm(terms, "Proficiency", profile.proficiency);
 else _pushSignedTerm(terms, "½ Proficiency", adaptBonus, { source: "Adaptability Routine" });
 _pushSaveEffectTerms(terms);
 if (itemSaveBonus) {
 const itemSrcList = (itemSaves.sources || []).map(s => (typeof s === "string" ? { label: s, source: { kind: "equipment", name: s } } : s));
 _pushSignedTerm(terms, "Equipped items", itemSaveBonus, itemSrcList.length ? { sources: itemSrcList } : null);
 }
 _pushSignedTerm(terms, "Imported tweak", importTweakBonus);
 }
 _pushSignedTerm(terms, "Manual modifier", manualMod);
 _pushDieTerms(terms);
 const formulaSpec = buildFormulaSpec({ label: ability + " Saving Throw", rule, terms, total: fmtDisp(finalTotal) });
 return { total: finalTotal, baseMod, saveRank, adaptBonus, effectBonus, itemSaveBonus, itemSaveSources: itemSaves.sources, importTweakBonus, importTweakOverride, manualMod, substitutedFrom, rigidNote, saveBonusDice, saveBonusDieEntries, displayTotal: fmtDisp(finalTotal), formulaSpec };
}
function characterTraits(profile, session) {
 return _cachedFor("characterTraits", profile, session, () => _characterTraitsUncached(profile, session));
 return _characterTraitsUncached(profile, session);
}
function _characterTraitsUncached(profile, session) {
 const clsEntries = characterClasses(profile, session);
 const startingEntry = clsEntries[0] || null;
 const cls = startingEntry?.record || classRecord(profile?.className);
 const sp = speciesRecord(profile?.species);
 const speciesTraits = new Set((profile?.speciesTraits || sp?.traits?.map(t => t.name) || []).map(normalizeName));
 const isBerserker = hasClass(profile, "Berserker");
 const isMonk = hasClass(profile, "Monk");
 const isSentinel = hasClass(profile, "Sentinel");
 const isConsular = hasClass(profile, "Consular");
 const isFighter = hasClass(profile, "Fighter");
 const isGuardian = hasClass(profile, "Guardian");
 const isOperative = hasClass(profile, "Operative");
 const isScholar = hasClass(profile, "Scholar");
 const isScout = hasClass(profile, "Scout");
 const isEngineer = hasClass(profile, "Engineer");
 const armorProficiencies = new Set();
 const _addArmorToken = entry => {
 const low = String(entry || "").toLowerCase();
 if (low.includes("all armor")) {
 armorProficiencies.add("Light");
 armorProficiencies.add("Medium");
 armorProficiencies.add("Heavy");
 armorProficiencies.add("Shield");
 } else {
 if (low.includes("light armor") || low === "light") { armorProficiencies.add("Light"); armorProficiencies.add("Shield"); }
 if (low.includes("medium armor") || low === "medium") { armorProficiencies.add("Medium"); armorProficiencies.add("Shield"); }
 if (low.includes("heavy armor") || low === "heavy") { armorProficiencies.add("Heavy"); armorProficiencies.add("Shield"); }
 if (low.includes("shield")) armorProficiencies.add("Shield");
 }
 };
 for (const cEntry of clsEntries) {
 const list = cEntry.isStarting ? (cEntry.record?.armorProficiencies || []) : (cEntry.record?.multiclassProficiencies || []);
 for (const tok of list) _addArmorToken(tok);
 }
 const weaponProficiencies = new Set();
 const weaponChecks = [];
 const _addWeaponList = rawList => {
 const rawWepText = (rawList || []).join(", ").toLowerCase();
 if (rawWepText.includes("all vibroweapons")) {
 weaponProficiencies.add("SimpleVibroweapon");
 weaponProficiencies.add("MartialVibroweapon");
 } else if (rawWepText.includes("simple vibroweapons")) {
 weaponProficiencies.add("SimpleVibroweapon");
 }
 if (rawWepText.includes("all blasters")) {
 weaponProficiencies.add("SimpleBlaster");
 weaponProficiencies.add("MartialBlaster");
 } else if (rawWepText.includes("simple blasters")) {
 weaponProficiencies.add("SimpleBlaster");
 }
 if (rawWepText.includes("all lightweapons")) {
 weaponProficiencies.add("SimpleLightweapon");
 weaponProficiencies.add("MartialLightweapon");
 } else if (rawWepText.includes("simple lightweapons")) {
 weaponProficiencies.add("SimpleLightweapon");
 }
 if (rawWepText.includes("martial vibroweapons with the finesse property")) {
 weaponChecks.push(r => (r.proficiencyClassification || r.classification) === "MartialVibroweapon" && Boolean(weaponPropertyProfile(r.properties).finesse));
 }
 if (rawWepText.includes("martial lightweapons with the finesse property")) {
 weaponChecks.push(r => (r.proficiencyClassification || r.classification) === "MartialLightweapon" && Boolean(weaponPropertyProfile(r.properties).finesse));
 }
 if (rawWepText.includes("martial vibroweapons that lack the dexterity")) {
 weaponChecks.push(r => {
 const wp = weaponPropertyProfile(r.properties);
 return (r.proficiencyClassification || r.classification) === "MartialVibroweapon" && !wp.dexterityMin && !wp.heavy && !wp.special && !wp.twoHanded;
 });
 }
 if (rawWepText.includes("martial blasters that lack the auto")) {
 weaponChecks.push(r => { const wp = weaponPropertyProfile(r.properties); return (r.proficiencyClassification || r.classification) === "MartialBlaster" && !wp.restriction && !wp.special && !wp.strengthMin && !wp.twoHanded; });
 }
 if (rawWepText.includes("techblade")) {
 weaponProficiencies.add("techblade");
 weaponChecks.push(r => normalizeName(r.name).includes("techblade"));
 }
 };
 for (const cEntry of clsEntries) {
 const list = cEntry.isStarting ? (cEntry.record?.weaponProficiencies || []) : (cEntry.record?.multiclassProficiencies || []);
 _addWeaponList(list);
 }
 for (const w of sp?.weaponProficiencies || []) weaponProficiencies.add(normalizeName(w));
 for (const a of sp?.armorProficiencies || []) armorProficiencies.add(a);
 for (const cp of profile?.customProficiencies || []) {
 _addArmorToken(cp);
 const low = normalizeName(cp);
 if (low) {
 weaponProficiencies.add(low);
 weaponChecks.push(r => _matchesWeaponProfToken(cp, r));
 }
 }
 const step = classLevelStep(profile);
 const monkStep = isMonk ? classLevelStepFor(profile, "Monk") : {};
 const scores = effectiveScores(profile, session);
 const monkUnarmoredAbility = isMonk ? monkFocusAbility(profile, session, true) : "Wisdom";
 let unarmoredDefense = "";
 let unarmoredDefenseClass = "";
 let unarmoredDefenseAllowsShield = false;
 for (const cEntry of clsEntries) {
 const udEffs = (cEntry.record?.effects || []).filter(ef => {
 if (!ef || ef.type !== "acFormula" || !ef.requiresUnarmored) return false;
 const minL = Number(ef.when?.minLevel || ef.when?.minClassLevel || 1);
 return cEntry.levels >= minL;
 });
 if (!udEffs.length) continue;
 unarmoredDefenseClass = normalizeName(cEntry.name);
 unarmoredDefenseAllowsShield = udEffs.some(ef => Boolean(ef.allowShield));
 const secondaryAbs = [...new Set(udEffs.flatMap(ef => (ef.abilities || []).filter(ab => ab && ab !== "Dexterity")))];
 if (secondaryAbs.length === 1) {
 unarmoredDefense = secondaryAbs[0];
 } else if (secondaryAbs.length > 1) {
 unarmoredDefense = (monkUnarmoredAbility && !unarmoredDefenseAllowsShield)
 ? monkUnarmoredAbility
 : secondaryAbs.reduce((best, ab) => (modifier(scores[ab]) > modifier(scores[best]) ? ab : best), secondaryAbs[0]);
 }
 break;
 }
 const unarmoredMovement = isMonk ? parseNumericStat(monkStep["Unarmored Movement"]) : 0;
 const _mcStepFor = (cName, feat) => {
 const ml = multiclassScaledLevel(profile, session, cName, feat);
 return ml > 0 ? (classRecord(cName)?.levelChanges?.[String(Math.min(20, ml))] || {}) : {};
 };
 const maStep = isMonk ? _mcStepFor("Monk", "Martial Arts") : {};
 const saStep = isOperative ? _mcStepFor("Operative", "Sneak Attack") : {};
 const rqStep = isScout ? _mcStepFor("Scout", "Ranger's Quarry") : {};
 const martialArtsDie = isMonk ? parseNumericStat(String(maStep["Martial Arts"] || "").replace(/^1d/i, "")) : 0;
 const sneakAttack = saStep["Sneak Attack"] || "";
 const rangersQuarry = rqStep["Ranger's Quarry"] || "";
 const savingThrowRanks = new Map();
 for (const ab of cls?.savingThrows || []) savingThrowRanks.set(ab, 1);
 if (isMonk && classLevelOf(profile, "Monk") >= 14) {
 for (const ab of abilities) savingThrowRanks.set(ab, Math.max(1, savingThrowRanks.get(ab) || 0));
 }
 let featSpeedBonus = 0;
 const featSpeedSources = [];
 let armorExpertLightSpeed = false;
 let armorExpertMedMastery = false;
 let armorExpertHeavyCritImmune = false;
 let carryingMultiplier = 1;
 let passiveBonus = 0;
 let castingDCBonus = 0;
 let castingAttackBonus = 0;
 let corrodedIgnore = 0;
 let initiativeProf = false;
 const opts = ownedCombatOptions(profile, session);
 if (isOperative && classLevelOf(profile, "Operative") >= 15) {
 savingThrowRanks.set("Wisdom", Math.max(savingThrowRanks.get("Wisdom") || 0, 1));
 }
 let classOptSpeedBonus = 0;
 let classOptUnarmedStep = 0;
 let classOptUnarmedFinesse = false;
 let classOptUnarmedCrit = 0;
 let monkArmorAllowed = false;
 const monkArmorAllowedTiers = new Set();
 const extraMonkWeapons = new Set();
 let monkUsesForceMod = false;
 let focusMaxHalfForceMod = false;
 let classOptCarryingDouble = false;
 let classOptInitProf = false;
 let classOptUnlocksForms = false;
 for (const co of ownedClassOptions(profile, session)) {
 const m = co.mechanics;
 if (!m) continue;
 for (const ap of m.armorProf || []) armorProficiencies.add(ap);
 if (m.weaponProfCategory === "Lightweapon") {
 weaponProficiencies.add("SimpleLightweapon");
 weaponProficiencies.add("MartialLightweapon");
 }
 if (m.unarmedDieStep) classOptUnarmedStep += m.unarmedDieStep;
 if (m.unarmedFinesse) classOptUnarmedFinesse = true;
 if (m.unarmedCritBonus) classOptUnarmedCrit += m.unarmedCritBonus;
 if (m.monkArmorAllowed) { monkArmorAllowed = true; monkArmorAllowedTiers.add("Light"); monkArmorAllowedTiers.add("Medium"); }
 if (m.monkUsesForceMod) monkUsesForceMod = true;
 if (m.focusMaxHalfForceMod) focusMaxHalfForceMod = true;
 if (m.unlocksLightsaberForms) classOptUnlocksForms = true;
 }
 const pEffTraits = resolveProficiencyEffects(profile, session);
 if (pEffTraits) {
 const _applyArmorTarget = tgt => {
 const low = String(tgt || "").toLowerCase();
 if (low.includes("all")) { armorProficiencies.add("Light"); armorProficiencies.add("Medium"); armorProficiencies.add("Heavy"); armorProficiencies.add("Shield"); }
 if (low.includes("light")) armorProficiencies.add("Light");
 if (low.includes("medium")) armorProficiencies.add("Medium");
 if (low.includes("heavy")) armorProficiencies.add("Heavy");
 if (low.includes("shield")) armorProficiencies.add("Shield");
 };
 const _armorGrants = pEffTraits.armors || [];
 for (const ap of _armorGrants.filter(a => !Array.isArray(a.upgradeIfAlreadyHave))) _applyArmorTarget(ap.target);
 for (const ap of _armorGrants.filter(a => Array.isArray(a.upgradeIfAlreadyHave))) {
 const hasAllReq = ap.upgradeIfAlreadyHave.length > 0 && ap.upgradeIfAlreadyHave.every(req => armorProficiencies.has(req));
 if (hasAllReq && ap.upgradeTarget) _applyArmorTarget(ap.upgradeTarget);
 else _applyArmorTarget(ap.target);
 }
 for (const wp of pEffTraits.weapons || []) {
 const t = String(wp.target || "").trim();
 if (!t) continue;
 weaponProficiencies.add(t);
 weaponProficiencies.add(normalizeName(t));
 weaponChecks.push(r => _matchesWeaponProfToken(t, r));
 }
 }
 const cEffTraits = resolveCombatEffects(profile, session);
 const dEffTraits = resolveDefenseEffects(profile, session);
 for (const ct of dEffTraits?.combatTraits || []) {
 if (ct.kind === "monkArmorAllowed") {
 monkArmorAllowed = true;
 const tiers = Array.isArray(ct.armorTiers) && ct.armorTiers.length ? ct.armorTiers : ["Light", "Medium"];
 for (const tr of tiers) monkArmorAllowedTiers.add(tr);
 }
 }
 let thrownVibroMonkWeapons = false;
 for (const wr of cEffTraits?.weaponRules || []) {
 if (wr.kind === "chosenMonkWeapons") {
 if (wr.params?.weapon) extraMonkWeapons.add(normalizeName(wr.params.weapon));
 if (Array.isArray(wr.params?.weapons)) {
 for (const wn of wr.params.weapons) if (wn) extraMonkWeapons.add(normalizeName(wn));
 }
 if (wr.params?.thrownVibroweapons) thrownVibroMonkWeapons = true;
 }
 }
 if (cEffTraits?.weaponRules?.some(wr => wr.kind === "monkUsesForceMod")) monkUsesForceMod = true;
 if (cEffTraits?.weaponRules?.some(wr => wr.kind === "unarmedFinesse")) classOptUnarmedFinesse = true;
 const effUnarmedCritMods = (cEffTraits?.critMods || []).filter(cm => cm.scope === "unarmed" && (Number.isFinite(cm.critRangeDelta) || Number.isFinite(cm.rangeBonus)));
 for (const cm of effUnarmedCritMods) classOptUnarmedCrit += Number.isFinite(cm.critRangeDelta) ? cm.critRangeDelta : cm.rangeBonus;
 const superiorityBonus = (cEffTraits?.combatOptionGrants || []).reduce((s, cg) => s + (Number.isFinite(cg.superiorityDice) ? cg.superiorityDice : 0), 0);
 const unarmedDieStep = (cEffTraits?.weaponRules || []).filter(wr => wr.kind === "unarmedDieStepUp").reduce((s, wr) => s + Number(wr.params?.steps || 1), 0) + classOptUnarmedStep;
 const twfAddAbilityMod = Boolean(cEffTraits?.attackDamageMods?.some(am => am.scope === "twf" && am.addAbilityMod));
 const dwfAddAbilityModToHit = Boolean(cEffTraits?.attackDamageMods?.some(am => am.scope === "dwf" && am.addAbilityModToHit));
 const twfIgnoreLight = Boolean(cEffTraits?.weaponRules?.some(wr => wr.kind === "twfIgnoreLight" || wr.params?.twfIgnoreLight));
 const dwfIgnoreLight = Boolean(cEffTraits?.weaponRules?.some(wr => wr.kind === "dwfIgnoreLight" || wr.params?.dwfIgnoreLight));
 const ignoreObtrusiveShield = Boolean(dEffTraits?.combatTraits?.some(ct => ct.kind === "ignoreObtrusiveShield"));
 const reduceStrengthReqStep = (cEffTraits?.weaponRules || []).filter(wr => wr.kind === "reduceStrengthReqStep" && wr.source?.kind !== "equipment").reduce((s, wr) => s + Number(wr.params?.steps || 1), 0);
 const shieldBonusToDexSaves = Boolean(collectCharacterEffects(profile, session).some(e => e.type === "saveMod" && e.shieldAcBonus));
 const effMedHeavyDR = (dEffTraits?.damageReductions || []).some(dr => String(dr.amount || "").toUpperCase() === "PB" && Array.isArray(dr.armorTiers) && dr.armorTiers.includes("Medium") && dr.armorTiers.includes("Heavy"));
 const medHeavyArmorDmgReduction = effMedHeavyDR ? (profile?.proficiency || 2) : 0;
 const noCloseRangedDisadv = Boolean(dEffTraits?.combatTraits?.some(ct => ct.kind === "noCloseRangedDisadv"));
 const noLongRangeDisadv = Boolean(dEffTraits?.combatTraits?.some(ct => ct.kind === "noLongRangeDisadv"));
 const noThrownLongRangeDisadv = Boolean(dEffTraits?.combatTraits?.some(ct => ct.kind === "noThrownLongRangeDisadv"));
 const minDamageThresholds = new Set();
 const minDamageThresholdSources = new Map();
 for (const am of cEffTraits?.attackDamageMods || []) {
 if (!am.minDamageThreshold) continue;
 const srcLbl = am.sourceName || am.label || "";
 if (am.scope === "twoHandedMelee") { minDamageThresholds.add("twoHandedMelee"); if (srcLbl) minDamageThresholdSources.set("twoHandedMelee", srcLbl); }
 if (am.scope === "closeBlaster" || am.scope === "blaster30ft") { minDamageThresholds.add("blaster30ft"); if (srcLbl) minDamageThresholdSources.set("blaster30ft", srcLbl); }
 if (am.scope === "blaster") { minDamageThresholds.add("blaster"); if (srcLbl) minDamageThresholdSources.set("blaster", srcLbl); }
 }
 const powerAttacks = new Set();
 for (const am of cEffTraits?.attackDamageMods || []) {
 if (!am.tradeoff) continue;
 if (am.scope === "twoHandedMelee") powerAttacks.add("twoHandedMelee");
 if (am.scope === "rangedBlasterOver30" || am.scope === "blasterOver30ft") powerAttacks.add("blasterOver30ft");
 if (am.scope === "doubleWeapon") powerAttacks.add("doubleWeapon");
 if (am.scope === "versatileWeapon") powerAttacks.add("versatileWeapon");
 if (am.scope === "dualMelee") powerAttacks.add("dualMelee");
 }
 const coverReductions = new Map();
 for (const ct of dEffTraits?.combatTraits || []) {
 if (ct.kind !== "coverReduction" || ct.weaponGroup) continue;
 if (ct.range === ">30 ft" || ct.range === "<=30 ft") {
 const step = Number.isFinite(Number(ct.value)) && Number(ct.value) > 0 ? Number(ct.value) : 1;
 coverReductions.set(ct.range, (coverReductions.get(ct.range) || 0) + step);
 }
 }
 const catMap = {
 "simple vibroweapons": "SimpleVibroweapon", "martial vibroweapons": "MartialVibroweapon",
 "simple blasters": "SimpleBlaster", "martial blasters": "MartialBlaster",
 "simple lightweapons": "SimpleLightweapon", "martial lightweapons": "MartialLightweapon"
 };
 for (const feat of session?.feats || []) {
 const picks = [
 ...(Array.isArray(feat.multiChoice) ? feat.multiChoice : []),
 ...(feat.choice ? [feat.choice] : [])
 ];
 for (const pk of picks) {
 if (!pk) continue;
 const lowChoice = normalizeName(pk);
 if (catMap[lowChoice]) weaponProficiencies.add(catMap[lowChoice]);
 else if (itemRule(pk)?.category === "Weapon") weaponProficiencies.add(lowChoice);
 }
 }
 const archP = archetypePassiveSummary(profile, session);
 for (const ap of archP.armorProfs) armorProficiencies.add(ap);
 const armorExpertTraits = (dEffTraits?.combatTraits || []).filter(ct => ct.kind === "armorExpertProgressive");
 const armorExpertSource = armorExpertTraits[0]?.source || "Heavy Armor Mastery";
 for (let aeIdx = 0; aeIdx < armorExpertTraits.length; aeIdx++) {
 const hadLight = armorProficiencies.has("Light");
 const hadMed = armorProficiencies.has("Medium");
 const hadHeavy = armorProficiencies.has("Heavy");
 if (!hadLight) armorProficiencies.add("Light");
 else armorExpertLightSpeed = true;
 if (hadLight) {
 if (!hadMed) armorProficiencies.add("Medium");
 else armorExpertMedMastery = true;
 }
 if (hadMed) {
 if (!hadHeavy) armorProficiencies.add("Heavy");
 else armorExpertHeavyCritImmune = true;
 }
 }
 for (const wp of archP.weaponProfs) weaponProficiencies.add(wp);
 let weaponExpertBlasterAdv = false;
 let weaponExpertLightAdv = false;
 let weaponExpertVibroAdv = false;
 const weaponExpertRules = (cEffTraits?.weaponRules || []).filter(wr => wr.kind === "weaponExpertCategory").slice(0, 2);
 for (const weRule of weaponExpertRules) {
 const cats = Array.isArray(weRule.categories) ? weRule.categories : ["Blaster", "Lightweapon", "Vibroweapon"];
 if (cats.includes("Blaster")) {
 const hadBlasters = weaponProficiencies.has("SimpleBlaster") && weaponProficiencies.has("MartialBlaster");
 if (hadBlasters) weaponExpertBlasterAdv = true;
 else { weaponProficiencies.add("SimpleBlaster"); weaponProficiencies.add("MartialBlaster"); }
 }
 if (cats.includes("Lightweapon")) {
 const hadLights = weaponProficiencies.has("SimpleLightweapon") && weaponProficiencies.has("MartialLightweapon");
 if (hadLights) weaponExpertLightAdv = true;
 else { weaponProficiencies.add("SimpleLightweapon"); weaponProficiencies.add("MartialLightweapon"); }
 }
 if (cats.includes("Vibroweapon")) {
 const hadVibros = weaponProficiencies.has("SimpleVibroweapon") && weaponProficiencies.has("MartialVibroweapon");
 if (hadVibros) weaponExpertVibroAdv = true;
 else { weaponProficiencies.add("SimpleVibroweapon"); weaponProficiencies.add("MartialVibroweapon"); }
 }
 }
 for (const sp of archP.saveProfs) savingThrowRanks.set(sp, Math.max(savingThrowRanks.get(sp) || 0, 1));
 for (const picks of Object.values(session?.speciesTraitChoices || {})) {
 for (const p of (Array.isArray(picks) ? picks : [])) {
 const it = itemRule(p);
 if (it?.category === "Weapon") weaponProficiencies.add(normalizeName(p));
 }
 }
 if (typeof resolveProficiencyEffects === "function") {
 const profEffAll = resolveProficiencyEffects(profile, session);
 for (const wp of profEffAll.weapons) {
 if (wp.target) {
 weaponProficiencies.add(normalizeName(wp.target));
 weaponChecks.push(r => _matchesWeaponProfToken(wp.target, r));
 }
 }
 for (const sp of profEffAll.saves) {
 const targets = sp.target === "all" ? abilities : abilities.filter(ab => normalizeName(ab) === normalizeName(sp.target));
 for (const ab of targets) {
 const cur = savingThrowRanks.get(ab) || 0;
 if (sp.upgradeToExpertise && cur >= 1) savingThrowRanks.set(ab, 2);
 else savingThrowRanks.set(ab, Math.max(cur, Number.isFinite(sp.rank) ? sp.rank : 1));
 }
 }
 }
 if (dEffTraits?.combatTraits) {
 for (const ct of dEffTraits.combatTraits) {
 if (ct.kind === "corrodedIgnore") corrodedIgnore += Number(ct.value) || 1;
 }
 }
 if (typeof resolveSkillEffects === "function") {
 const pPerc = resolveSkillEffects(profile, session, "Perception", "Wisdom").passiveBonus || 0;
 const pInv = resolveSkillEffects(profile, session, "Investigation", "Intelligence").passiveBonus || 0;
 passiveBonus = Math.max(pPerc, pInv);
 }
 if (archP.castingDCBonus) castingDCBonus += archP.castingDCBonus;
 if (archP.castingAttackBonus) castingAttackBonus += archP.castingAttackBonus;
 const savingThrows = new Set([...savingThrowRanks.entries()].filter(([, r]) => r > 0).map(([ab]) => ab));
 return {
 isBerserker, isMonk, isSentinel, isConsular, isFighter, isGuardian, isOperative, isScholar, isScout, isEngineer,
 savageAttacks: speciesTraits.has("savage attacks"),
 dangerSense: isBerserker && classLevelOf(profile, "Berserker") >= 3,
 unarmoredDefense,
 unarmoredDefenseClass: unarmoredDefenseClass ? (unarmoredDefenseClass.charAt(0).toUpperCase() + unarmoredDefenseClass.slice(1)) : "",
 unarmoredDefenseAllowsShield,
 unarmoredMovement,
 martialArtsDie,
 sneakAttack,
 rangersQuarry,
 weaponProficiencies,
 weaponChecks,
 armorProficiencies,
 savingThrows,
 savingThrowRanks,
 featSpeedBonus,
 featSpeedSources,
 armorExpertLightSpeed,
 armorExpertMedMastery,
 armorExpertHeavyCritImmune,
 armorExpertSource,
 weaponExpertBlasterAdv,
 weaponExpertLightAdv,
 weaponExpertVibroAdv,
 carryingMultiplier,
 passiveBonus,
 castingDCBonus,
 castingAttackBonus,
 corrodedIgnore,
 superiorityBonus,
 unarmedDieStep,
 twfAddAbilityMod,
 dwfAddAbilityModToHit,
 twfIgnoreLight,
 dwfIgnoreLight,
 ignoreObtrusiveShield,
 reduceStrengthReqStep,
 shieldBonusToDexSaves,
 medHeavyArmorDmgReduction,
 noCloseRangedDisadv,
 noLongRangeDisadv,
 noThrownLongRangeDisadv,
 minDamageThresholds, minDamageThresholdSources,
 powerAttacks,
 coverReductions,
 alert: initiativeProf || classOptInitProf || Boolean(collectCharacterEffects(profile, session).some(e => e.type === "initiativeMod" && e.proficiency)),
 hasAlertFeat: Boolean((session?.feats || []).some(f => normalizeName(typeof f === "string" ? f : f?.name) === "alert")),
 classOptSpeedBonus, classOptUnarmedFinesse, classOptUnarmedCrit, monkArmorAllowed, monkArmorAllowedTiers, extraMonkWeapons, thrownVibroMonkWeapons, monkUsesForceMod, focusMaxHalfForceMod, classOptCarryingDouble, classOptUnlocksForms,
 observant: passiveBonus > 0,
 brawny: Boolean(dEffTraits && dEffTraits.carryMultiplier >= 2),
 durable: Boolean((resolveHpEffects(profile, session).hitDieMin > 0)),
 fanatic: Boolean(collectCharacterEffects(profile, session).some(e => e.type === "hpMod" && e.trigger === "creatureDropsTo0"))
 };
}
function computeEffectiveScores(profile, session, opts = {}) {
 const abilityNames = abilities;
 const base = profile?.baseScores || profile?.scores || {};
 const overrides = profile?.scoreOverrides || {};
 const result = {};
 const emptyAbEff = { bonuses: {}, floors: {}, scoreOverrides: {}, caps: {}, scholarAbilityOverride: null };
 let abEff;
 if (opts && opts.abilityEffects) {
 abEff = opts.abilityEffects;
 } else if (opts && Array.isArray(opts.collectedEffects)) {
 abEff = resolveAbilityEffectsFromList(opts.collectedEffects);
 } else {
 abEff = resolveAbilityEffects(profile, session);
 }
 const bonuses = abEff?.bonuses || {};
 const floors = abEff?.floors || {};
 const scoreOverrides = abEff?.scoreOverrides || {};
 const caps = abEff?.caps || {};
 const getImportTw = ab => resolveImportTweakStatDelta(profile, session, "ability:" + ab);
 const hasManagedOverride = ab => Array.isArray(session?.importTweaks)
 && session.importTweaks.some(t => t && t.category === "ability" && t.target === ab && t.mode === "override");
 const clampScore = v => clamp(v, 1, 30);
 for (const ability of abilityNames) {
 const abImportTw = getImportTw(ability);
 const hasManagedOv = hasManagedOverride(ability);
 const effectiveOv = hasManagedOv ? abImportTw.override : (overrides[ability] ?? null);
 if (effectiveOv !== null && effectiveOv !== undefined) {
 const manualAdjOv = (Number(session?.statModifiers?.["ability:" + ability]) || 0) + (Number(session?.abilityAdjustments?.[ability]) || 0);
 result[ability] = clampScore(Number(effectiveOv) + manualAdjOv);
 continue;
 }
 const rawScore = base[ability];
 let score = (rawScore !== null && rawScore !== undefined && rawScore !== "" && Number.isFinite(Number(rawScore))) ? Number(rawScore) : 10;
 const cap = caps[ability] || 20;
 if (abImportTw.bonus) score = clampScore(score + abImportTw.bonus);
 for (const feat of session?.feats || []) {
 const rule = featRule(feat.name);
 const hasAbilityBonusEff = Array.isArray(rule?.effects) && rule.effects.some(e => e.type === "abilityBonus");
 if (hasAbilityBonusEff) continue;
 const chosen = feat.abilityChoice || (rule?.attributes?.length === 1 ? rule.attributes[0] : "");
 if (chosen === ability && score < cap) score = Math.min(cap, score + 1);
 }
 if (bonuses[ability]) score = Math.min(cap, score + bonuses[ability]);
 if (floors[ability] && score < floors[ability]) score = floors[ability];
 const manualAdj = (Number(session?.statModifiers?.["ability:" + ability]) || 0) + (Number(session?.abilityAdjustments?.[ability]) || 0);
 if (manualAdj) score = clampScore(score + manualAdj);
 result[ability] = score;
 }
 if (scoreOverrides && Object.keys(scoreOverrides).length) {
 let caAb = "Intelligence";
 const rawOv = abEff?.scholarAbilityOverride;
 if (rawOv) {
 const norm = normalizeName(rawOv);
 if (norm === "wisdom") caAb = "Wisdom";
 else if (norm === "charisma") caAb = "Charisma";
 else {
 const modFn = modifier;
 const wisM = modFn(result.Wisdom), chaM = modFn(result.Charisma), intM = modFn(result.Intelligence);
 if (wisM >= chaM && wisM >= intM) caAb = "Wisdom";
 else if (chaM >= wisM && chaM >= intM) caAb = "Charisma";
 else caAb = "Intelligence";
 }
 }
 for (const [ab, ov] of Object.entries(scoreOverrides)) {
 const abImportTw = getImportTw(ab);
 const hasManagedOv = hasManagedOverride(ab);
 const effectiveOv = hasManagedOv ? abImportTw.override : (overrides[ab] ?? null);
 if (effectiveOv !== null && effectiveOv !== undefined) continue;
 if (ov?.target === "$caScore" && Number.isFinite(result[caAb])) {
 const manualAdj = (Number(session?.statModifiers?.["ability:" + ab]) || 0) + (Number(session?.abilityAdjustments?.[ab]) || 0);
 const targetVal = clampScore(result[caAb] + manualAdj);
 result[ab] = ov.exact ? targetVal : Math.max(result[ab], targetVal);
 }
 }
 }
 return result;
}
function effectiveScores(profile, session) {
 return _cachedFor("effectiveScores", profile, session, () => _effectiveScoresUncached(profile, session));
}
function _effectiveScoresUncached(profile, session) {
 return computeEffectiveScores(profile, session);
}
function abilityScoreBreakdown(profile, session, ability) {
 const abName = abilities.find(a => a.toLowerCase() === String(ability || "").toLowerCase()) || ability;
 const baseScores = profile?.baseScores || profile?.scores || {};
 const overrides = profile?.scoreOverrides || {};
 const abEff = resolveAbilityEffects(profile, session);
 const abImportTw = resolveImportTweakStatDelta(profile, session, "ability:" + abName);
 const hasManagedOv = Array.isArray(session?.importTweaks) && session.importTweaks.some(t => t && t.category === "ability" && t.target === abName && t.mode === "override");
 const effectiveOv = hasManagedOv ? abImportTw.override : (overrides[abName] ?? null);
 const manualMod = (Number(session?.statModifiers?.["ability:" + abName]) || 0) + (Number(session?.abilityAdjustments?.[abName]) || 0);
 const clampScore = v => clamp(v, 1, 30);
 const rawBase = baseScores[abName];
 const base = (rawBase !== null && rawBase !== undefined && rawBase !== "" && Number.isFinite(Number(rawBase))) ? Number(rawBase) : 10;
 const cap = abEff?.caps?.[abName] || 20;
 let featAsiBonus = 0, effectBonus = 0, floorApplied = 0, capApplied = false;
 const effectSources = [];
 const terms = [];
 let score;
 if (effectiveOv !== null && effectiveOv !== undefined) {
 const ovVal = Number(effectiveOv);
 score = clampScore(ovVal + manualMod);
 terms.push({ label: "Override", value: ovVal });
 _pushSignedTerm(terms, "Manual modifier", manualMod);
 } else {
 let cur = base;
 terms.push({ label: "Base score", value: base });
 if (abImportTw.bonus) {
 const nxt = clampScore(cur + abImportTw.bonus);
 const d = nxt - cur;
 cur = nxt;
 _pushSignedTerm(terms, "Imported tweak", d);
 }
 for (const feat of session?.feats || []) {
 const rule = featRule(feat.name);
 if (Array.isArray(rule?.effects) && rule.effects.some(e => e.type === "abilityBonus")) continue;
 const chosen = feat.abilityChoice || (rule?.attributes?.length === 1 ? rule.attributes[0] : "");
 if (chosen === abName && cur < cap) {
 cur = Math.min(cap, cur + 1);
 featAsiBonus += 1;
 effectSources.push({ label: feat.name, value: 1, source: { kind: "feat", name: feat.name } });
 terms.push({ label: feat.name, value: 1, signed: true, source: { kind: "feat", name: feat.name } });
 } else if (chosen === abName && cur >= cap) capApplied = true;
 }
 const rawEffBonus = abEff?.bonuses?.[abName] || 0;
 if (rawEffBonus) {
 const nxt = Math.min(cap, cur + rawEffBonus);
 if (cur + rawEffBonus > cap) capApplied = true;
 effectBonus = nxt - cur;
 cur = nxt;
 _pushSignedTerm(terms, "Active effects", effectBonus);
 }
 const floorVal = abEff?.floors?.[abName] || 0;
 if (floorVal && cur < floorVal) {
 floorApplied = floorVal - cur;
 cur = floorVal;
 _pushSignedTerm(terms, "Floor (" + floorVal + ")", floorApplied);
 }
 if (manualMod) {
 const nxt = clampScore(cur + manualMod);
 _pushSignedTerm(terms, "Manual modifier", nxt - cur);
 cur = nxt;
 }
 const scOv = abEff?.scoreOverrides?.[abName];
 if (scOv?.target === "$caScore") {
 const allEff = effectiveScores(profile, session);
 const ovTarget = allEff?.[abName];
 if (Number.isFinite(ovTarget) && ovTarget !== cur) {
 _pushSignedTerm(terms, "Score override", ovTarget - cur);
 cur = ovTarget;
 }
 }
 score = cur;
 }
 const mod = modifier(score);
 const formulaSpec = buildFormulaSpec({
 label: abName,
 rule: (effectiveOv !== null && effectiveOv !== undefined) ? "Override" + (manualMod ? " + Manual modifier" : "") : "Base + Feats + Active effects" + (manualMod ? " + Manual modifier" : ""),
 terms,
 total: String(score),
 arrowTo: signed(mod)
 });
 return {
 ability: abName, base, speciesBonus: 0, featAsiBonus, effectBonus, effectSources,
 floorApplied, capApplied, manualMod, importTweakBonus: abImportTw.bonus || 0,
 score, modifier: mod, formulaSpec
 };
}
function effectiveTraining(profile, session) {
 return _cachedFor("effectiveTraining", profile, session, () => _effectiveTrainingUncached(profile, session));
}
function _effectiveTrainingUncached(profile, session) {
 const base = profile?.baseTraining || profile?.training || {};
 const result = {...base};
 for (const feat of session?.feats || []) {
 const fr = featRule(feat.name);
 const sk = fr?.mechanics?.skillGrant;
 const hasUnifiedSkillProf = Array.isArray(fr?.effects) && fr.effects.some(e => e.type === "proficiency" && e.kind === "skill" && e.target === sk);
 if (sk && !hasUnifiedSkillProf && profile?.explicitTraining?.[sk] === undefined) {
 result[sk] = Math.min(2, (result[sk] || 0) + 1);
 }
 for (const picked of feat.multiChoice || []) {
 if (skills[picked]) result[picked] = Math.max(result[picked] || 0, 1);
 }
 }
 for (const [optName, choices] of Object.entries(session?.classOptionChoices || {})) {
 const optRec = classOptionRule(optName);
 const ck = optRec?.choiceSpec?.kind || "";
 if (ck === "proficientSkills" || ck === "proficientSkillsOrTools") continue;
 const owned = Array.isArray(session?.classOptions) && session.classOptions.some(x => normalizeName(x) === normalizeName(optRec?.name || optName));
 if (optRec && !owned) continue;
 for (const picked of (Array.isArray(choices) ? choices : [])) {
 if (skills[picked]) result[picked] = Math.max(result[picked] || 0, 1);
 }
 }
 for (const choices of Object.values(session?.speciesTraitChoices || {})) {
 for (const picked of (Array.isArray(choices) ? choices : [])) {
 if (skills[picked]) result[picked] = Math.max(result[picked] || 0, 1);
 }
 }
 for (const mcEntry of Object.values(session?.multiclassProficiencyChoices || {})) {
 for (const picked of (Array.isArray(mcEntry?.skills) ? mcEntry.skills : [])) {
 if (skills[picked]) result[picked] = Math.max(result[picked] || 0, 1);
 }
 }
 if (session) {
 const effMods = activeEffectModifiers(profile, session);
 for (const sk of effMods.skillExpertiseGrants || []) {
 if ((result[sk] || 0) >= 1) result[sk] = 2;
 }
 for (const e of session.effects || []) {
 if (normalizeName(e.name) === "sage advice" && e.choice && skills[e.choice]) {
 result[e.choice] = Math.max(result[e.choice] || 0, 1);
 }
 }
 }
 const initFeats=new Set((profile?.selectedFeats||[]).map(f=>normalizeName(f?.name||f)));
 for (const e of collectCharacterEffects(profile, session)) {
 if (e.type === "proficiency" && e.kind === "skill" && e.target && skills[e.target] && Number.isFinite(e.rank) && e.rank >= 1) {
 const baked=e.source?.kind==="feat"&&profile?.explicitTraining?.[e.target]!==undefined&&initFeats.has(normalizeName(e.source.name));
 if (e.upgradeToExpertise && !baked && (result[e.target] || 0) >= 1) {
 result[e.target] = 2;
 } else {
 result[e.target] = Math.max(result[e.target] || 0, Math.min(2, e.rank));
 }
 }
 }
 if (isStatblockProfile(profile) && profile.statblock.skills) {
 const pb = profile.statblock.proficiencyBonus || profile.proficiency || 2;
 for (const [sk, bonus] of Object.entries(profile.statblock.skills)) {
 const numBonus = Number(bonus);
 if (!skills[sk] || !Number.isFinite(numBonus)) continue;
 const abMod = modifier(profile.scores?.[skills[sk]] ?? 10);
 if (numBonus >= abMod + 2 * pb) result[sk] = Math.max(result[sk] || 0, 2);
 else if (numBonus >= abMod + pb) result[sk] = Math.max(result[sk] || 0, 1);
 }
 }
 for (const [sk, rank] of Object.entries(session?.skillOverrides || {})) {
 if (skills[sk] && Number.isFinite(rank) && (rank === 0 || rank === 0.5 || rank === 1 || rank === 2)) {
 result[sk] = rank;
 }
 }
 return result;
}
function speciesHpBonus(profile, session) {
 const sp = speciesRecord(profile?.species);
 return sp?.hpPerLevel ? profile.level * sp.hpPerLevel : 0;
}
function featHpBonus(profile, session) {
 const hpEff = resolveHpEffects(profile, session);
 const featSources = (hpEff.sources || []).filter(s => s.kind === "feat" && Number.isFinite(s.perLevel));
 if (!featSources.length) return 0;
 let total = 0;
 for (const s of featSources) {
 const bonus = s.perLevel * (profile?.level || 1);
 const wasImportedWithFeat = (profile?.selectedFeats || []).some(f => normalizeName(f.name) === normalizeName(s.name));
 if (wasImportedWithFeat && (profile?.extraHpBonus || 0) >= bonus) continue;
 total += bonus;
 }
 return total;
}
function hitPointBreakdown(profile, session) {
 const p = profile || {};
 const s = session || null;
 const isStatblock = isStatblockProfile(p);
 const hasManagedHpOv = Array.isArray(s?.importTweaks) && s.importTweaks.some(t => t && t.category === "hpMax" && t.mode === "override");
 const hpTw = resolveImportTweakStatDelta(p, s, "hpMax");
 const effHpOv = hasManagedHpOv ? hpTw.override : p.hpOverride;
 const manualMod = Number(s?.statModifiers?.hpMax) || 0;
 const importTweakBonus = hpTw.bonus || 0;
 if (effHpOv !== null && effHpOv !== undefined) {
 const baseMax = Math.max(1, effHpOv);
 const maxHp = Math.max(1, baseMax + manualMod);
 const terms = [{ label: isStatblock ? "Statblock HP" : "Override", value: effHpOv }];
 if (effHpOv < 1) _pushSignedTerm(terms, "Minimum HP floor", 1 - effHpOv);
 _pushSignedTerm(terms, "Manual modifier", manualMod);
 if (baseMax + manualMod < 1) _pushSignedTerm(terms, "Minimum HP floor", 1 - (baseMax + manualMod));
 return {
 maxHp, baseMax, hpDice: 0, conHp: 0, speciesHp: 0, featHp: 0, extraBonus: 0,
 effHp: 0, archHp: 0, effectHp: 0, compMaxHpPen: 0, manualMod, importTweakBonus,
 hpOverride: effHpOv, isStatblock,
 formulaSpec: buildFormulaSpec({ label: "Maximum HP", rule: (isStatblock ? "Statblock HP" : "Override") + (manualMod ? " + Manual modifier" : ""), terms, total: String(maxHp) })
 };
 }
 const scores = effectiveScores(p, s);
 const lvl = p.level || 1;
 const hpDice = Number(p.hpDice) || 0;
 const conHp = lvl * modifier(scores.Constitution ?? 10);
 const speciesHp = speciesHpBonus(p, s);
 const featHp = featHpBonus(p, s);
 const managedHpBonusTw = Array.isArray(s?.importTweaks)
 ? s.importTweaks.find(t => t && t.category === "hpMax" && t.mode === "bonus")
 : null;
 const extraBonus = managedHpBonusTw
 ? (managedHpBonusTw.status === "removed"
 ? 0
 : (managedHpBonusTw.status === "kept"
 ? (Number(managedHpBonusTw.value) || 0)
 : ((Number(managedHpBonusTw.value) || 0) === speciesHp ? 0 : (Number(managedHpBonusTw.value) || 0))))
 : (p.extraHpBonus ?? Math.max(0, (p.hpBonus || 0) - speciesHp));
 const effHp = s ? (activeEffectModifiers(p, s).maxHPBonus || 0) : 0;
 const archHp = s ? (archetypePassiveSummary(p, s).hpPerLevel || 0) * lvl : 0;
 let effectHp = 0;
 const effectHpEntries = [];
 if (typeof resolveHpEffects === "function") {
 const hpEff = resolveHpEffects(p, s);
 for (const src of hpEff.sources) {
 if (src.kind === "species" && speciesHp > 0) continue;
 if (src.kind === "feat" && Number.isFinite(src.perLevel)) continue;
 if (src.kind === "archetype" && archHp > 0) continue;
 const amt = (Number.isFinite(src.perLevel) ? src.perLevel * lvl : 0) + (Number.isFinite(src.flat) ? src.flat : 0);
 if (amt) {
 effectHp += amt;
 effectHpEntries.push({ label: src.name || "Effect", value: amt, source: src.sourceObj || src.name || undefined });
 }
 }
 }
 const compMaxHpPen = s ? Math.max(0, Number(computeCompanionOverPbPenalties(p, s)?.maxHp) || 0) : 0;
 const rawBaseMax = hpDice + conHp + speciesHp + featHp + extraBonus + effHp + archHp + effectHp - compMaxHpPen;
 const baseMax = Math.max(1, rawBaseMax);
 const maxHp = Math.max(1, baseMax + manualMod);
 const terms = [{ label: "Hit Dice", value: hpDice }];
 _pushSignedTerm(terms, "Constitution", conHp);
 _pushSignedTerm(terms, "Species", speciesHp, p.species ? { source: { kind: "species", name: p.species } } : null);
 _pushSignedTerm(terms, "Feats", featHp);
 _pushSignedTerm(terms, "Extra HP", extraBonus);
 _pushSignedTerm(terms, "Active effects", effHp);
 _pushSignedTerm(terms, "Archetype", archHp);
 for (const ee of effectHpEntries) _pushSignedTerm(terms, ee.label, ee.value, ee.source ? { source: ee.source } : null);
 _pushSignedTerm(terms, "Companion penalty", -compMaxHpPen);
 if (rawBaseMax < 1) _pushSignedTerm(terms, "Minimum HP floor", 1 - rawBaseMax);
 _pushSignedTerm(terms, "Manual modifier", manualMod);
 if (baseMax + manualMod < 1) _pushSignedTerm(terms, "Minimum HP floor", 1 - (baseMax + manualMod));
 const formulaSpec = buildFormulaSpec({
 label: "Maximum HP",
 rule: "Hit Dice + Constitution + Bonuses" + (manualMod ? " + Manual modifier" : ""),
 terms,
 total: String(maxHp)
 });
 return {
 maxHp, baseMax, hpDice, conHp, speciesHp, featHp, extraBonus, effHp, archHp,
 effectHp, compMaxHpPen, manualMod, importTweakBonus, hpOverride: null, isStatblock,
 formulaSpec
 };
}
function baseMaxHP(profile, session) {
 const bd = hitPointBreakdown(profile, session);
 if (bd.hpOverride === null && (profile?.hpDice == null || profile?.level == null)) return NaN;
 return bd.baseMax;
}
const DEFENSIVE_COMBAT_TRAIT_KINDS = new Set([
 "antiStealthAura",
 "armorExpertProgressive",
 "corrodedIgnore",
 "coverReduction",
 "coverStepUp",
 "damageThreshold",
 "dexCap3",
 "evasion",
 "flyby",
 "guardAllyDexSaveAdv",
 "guardNormalDamage",
 "halfForceForcedMove",
 "ignoreHeavyArmorStr",
 "ignoreObtrusiveShield",
 "incomingCritReduction",
 "maxDexAC",
 "monkArmorAllowed",
 "noDisintegrate",
 "noIncomingAdvantage",
 "noSurprise",
 "noUnseenAdvantage",
 "noZeroHpUnconscious",
 "oaDisadvantage",
 "rageInHeavyArmor",
 "regulatedRerollMaxDamage",
 "sensorObscured"
]);
function defenseProfile(profile, session = null) {
 return _cachedFor("defenseProfile", profile, session, () => _defenseProfileUncached(profile, session));
 return _defenseProfileUncached(profile, session);
}
function _defenseProfileUncached(profile, session = null) {
 const passive = passiveFeatureProfile(profile, session);
 const effMods = session ? activeEffectModifiers(profile, session) : {resistances: [], immunities: [], senses: [], rollModifiers: [], tacticalNotes: [], defensiveTacticalNotes: []};
 const c = session ? conditionState(session, profile) : null;
 const resistances = [
 ...(session?.rage ? ["kinetic", "energy", ...(profile.dewback || [])] : []),
 ...passive.resistances,
 ...effMods.resistances,
 ...(c?.resistances || [])
 ];
 const immunities = [
 ...passive.immunities,
 ...effMods.immunities,
 ...(c ? [...c.immunities] : [])
 ];
 let senses = [...new Set([...passive.senses, ...effMods.senses])];
 const extraNotes = [...effMods.tacticalNotes];
 const defNotes = [...(effMods.defensiveTacticalNotes || [])];
 const pushNote = (n, isDefensive) => { extraNotes.push(n); if (isDefensive) defNotes.push(n); };
 if (session) {
 const tr = characterTraits(profile, session);
 const arm = armorStats(profile, session);
 if (tr.medHeavyArmorDmgReduction && arm.armor && (arm.armor.armor === "Medium" || arm.armor.armor === "Heavy") && !arm.armorNonproficient) {
 pushNote("Defense Mastery: reduce weapon damage by " + tr.medHeavyArmorDmgReduction + " (min 1)", true);
 }
 if (tr.shieldBonusToDexSaves && arm.shieldBonus > 0 && !(c && c.incapacitated)) {
 pushNote("Shield Mastery: +" + arm.shieldBonus + " to Dexterity saves vs powers and harmful effects", true);
 }
 if (arm.shield && !arm.shieldAnchored && resolveCombatEffects(profile, session).weaponRules.some(wr => wr.kind === "improvisedShield")) {
 const shLabel = String(arm.shield.name || arm.shield.armor || "");
 const shProps = /heavy/i.test(shLabel) ? "Heavy" : /light/i.test(shLabel) ? "Light, Fixed" : "";
 extraNotes.push("Shield Style: proficient as improvised weapon" + (shProps ? " (" + shProps + ")" : ""));
 }
 for (const eq of [arm.armor, arm.shield].filter(Boolean)) {
 for (const prop of armorPropertyProfile(eq.properties).defenseSummaries) {
 pushNote(eq.name + ": " + prop, true);
 }
 }
 }
 const removedSet = new Set((effMods.removedResistances || []).map(r => r.toLowerCase()));
 const spDef = speciesRecord(profile?.species);
 const vulnerabilities = [...new Set(spDef?.vulnerabilities || [])];
 const defEff = resolveDefenseEffects(profile, session);
 const conditionalResistances = [];
 const conditionalImmunities = [];
 const conditionalVulnerabilities = [];
 if (defEff) {
 const _defenseQualLabel = entry => {
 if (entry.condition) return entry.condition;
 const parts = [];
 if (entry.sourceFilter && entry.sourceFilter !== "any") {
 const sfMap = {
 weapons: "from weapons",
 unenhancedWeapons: "from unenhanced weapons",
 enhancedWeapons: "from enhanced weapons",
 forcePowers: "from force powers",
 techPowers: "from tech powers",
 meleeWeapons: "from melee weapons",
 traps: "from traps"
 };
 parts.push(sfMap[entry.sourceFilter] || entry.sourceFilter);
 }
 if (Array.isArray(entry.bypass) && entry.bypass.length) {
 parts.push("bypassed by " + entry.bypass.join(", "));
 }
 return parts.join("; ");
 };
 for (const r of defEff.resistances) {
 const q = _defenseQualLabel(r);
 if (!q) resistances.push(r.damageType);
 else {
 conditionalResistances.push(`${r.damageType} (${q})`);
 pushNote(`Resistance to ${r.damageType} ${q} (${r.source})`, true);
 }
 }
 for (const im of defEff.immunities) {
 const q = _defenseQualLabel(im);
 if (!q) immunities.push(im.damageType);
 else {
 conditionalImmunities.push(`${im.damageType} (${q})`);
 pushNote(`Immunity to ${im.damageType} ${q} (${im.source})`, true);
 }
 }
 for (const v of defEff.vulnerabilities) {
 const q = _defenseQualLabel(v);
 if (!q) vulnerabilities.push(v.damageType);
 else {
 conditionalVulnerabilities.push(`${v.damageType} (${q})`);
 pushNote(`Vulnerability to ${v.damageType} ${q} (${v.source})`, true);
 }
 }
 const _baseSenses = defEff.senses.filter(sn => !sn.extend);
 const _extendSenses = defEff.senses.filter(sn => sn.extend);
 const _halfStackKinds = new Set(_baseSenses.filter(sn => sn.halfStack).map(sn => sn.kind));
 const _seenBaseSenseByKind = new Map();
 for (const sn of _baseSenses) {
 if (sn.kind === "enhancedDarkvision") {
 const lbl = "See in enhanced darkness";
 if (!senses.includes(lbl)) senses.push(lbl);
 continue;
 }
 const kindTitle = sn.kind === "senseInvisible"
 ? "Sense Invisible"
 : (sn.kind.charAt(0).toUpperCase() + sn.kind.slice(1));
 const rng = sn.rangePerProf ? (sn.rangePerProf * (profile?.proficiency || 2)) : (sn.range || 0);
 const re = new RegExp("^" + kindTitle + "(?:\\s+(\\d+)\\s*ft)?$", "i");
 const idx = senses.findIndex(x => re.test(x));
 const alreadySeen = _seenBaseSenseByKind.has(sn.kind);
 if (idx >= 0) {
 if (rng > 0) {
 const cur = Number(senses[idx].match(re)?.[1] || 0);
 if (_halfStackKinds.has(sn.kind) && cur > 0 && alreadySeen) {
 const combined = Math.max(cur, rng) + Math.floor(Math.min(cur, rng) / 2);
 senses[idx] = kindTitle + " " + combined + " ft";
 } else if (rng > cur) {
 senses[idx] = kindTitle + " " + rng + " ft";
 }
 }
 } else {
 senses.push(kindTitle + (rng ? " " + rng + " ft" : ""));
 }
 if (rng > 0) _seenBaseSenseByKind.set(sn.kind, rng);
 }
 for (const sn of _extendSenses) {
 const kindTitle = sn.kind.charAt(0).toUpperCase() + sn.kind.slice(1);
 const rng = sn.rangePerProf ? (sn.rangePerProf * (profile?.proficiency || 2)) : (sn.range || 0);
 if (rng <= 0) continue;
 const re = new RegExp("^" + kindTitle + "\\s+(\\d+)\\s*ft$", "i");
 const idx = senses.findIndex(x => re.test(x));
 if (idx >= 0) {
 const cur = Number(senses[idx].match(re)[1]) || 0;
 const addRng = sn.extendRange || rng;
 senses[idx] = kindTitle + " " + (cur + addRng) + " ft";
 } else {
 senses.push(kindTitle + " " + rng + " ft");
 }
 }
 if (effMods.blindfightingDoubled) {
 senses = senses.map(s => {
 const m = s.match(/^Blindsight\s+(\d+)\s*ft$/i);
 return m ? ("Blindsight " + (Number(m[1]) * 2) + " ft") : s;
 });
 }
 for (const ct of defEff.combatTraits) {
 if (ct.note) pushNote(`${ct.note} (${ct.source})`, DEFENSIVE_COMBAT_TRAIT_KINDS.has(ct.kind));
 }
 for (const dr of defEff.damageReductions) {
 if (dr.source === "Defense Mastery") continue;
 const amtKey = String(dr.amount || "").trim().toLowerCase();
 const amtVal = amtKey === "pb" ? (profile?.proficiency || 2)
 : amtKey === "strmod" ? Math.max(0, modifier(effectiveScores(profile, session).Strength))
 : dr.amount;
 const drLabel = (dr.damageTypes && dr.damageTypes.length === 1 && dr.damageTypes[0] === "weapon") ? "weapon damage" : (dr.damageTypes || ["damage"]).join("/");
 const condPart = dr.condition ? (" " + dr.condition) : "";
 pushNote(`Reduce ${drLabel}${condPart} by ${amtVal} (min ${dr.minDamage ?? 0}) (${dr.source})`, true);
 }
 }
 for (const cn of resolveContextualNotes(profile, session, "defenses")) {
 const sameDefTitle = cn.title && (normalizeName(cn.title) === normalizeName(cn.source) || normalizeName(cn.title).startsWith(normalizeName(cn.source) + " ("));
 pushNote(sameDefTitle ? `${cn.title}: ${cn.text}` : `${cn.title}: ${cn.text} (${cn.source})`, true);
 }
 for (const cr of resolveCastingEffects(profile, session).restrictions) {
 if (cr.note) extraNotes.push(`${cr.note} (${cr.source})`);
 }
 const conditionImmunities = [];
 if (defEff) {
 for (const ci of defEff.conditionImmunities || []) {
 if (ci.mode !== "advantage") conditionImmunities.push(ci.condition);
 pushNote(`${ci.mode === "advantage" ? "Advantage vs" : "Immune to"} ${ci.condition} (${ci.source})`, true);
 }
 for (const cr of defEff.conditionRules || []) {
 if (cr.mode === "disadvantage") {
 pushNote(`Disadvantage vs ${(cr.conditions || [cr.condition]).join(", ")}${cr.note ? " — " + cr.note : ""} (${cr.source})`, true);
 } else if (cr.mode === "ignore" || cr.mode === "endTrigger" || cr.mode === "note") {
 if (cr.note) pushNote(`${cr.note} (${cr.source})`, true);
 }
 }
 for (const br of defEff.biologyRules || []) {
 if (br.note) pushNote(`${br.note} (${br.source})`, true);
 }
 }
 for (const src of resolveAttunementEffects(profile, session).sources) {
 extraNotes.push(`Attunement: ${src}`);
 }
 for (const comp of resolveCombatEffects(profile, session).companionGrants) {
 const cNote = comp.scalingNote ? interpolateRuleTokens(comp.scalingNote, profile, session) : "";
 extraNotes.push(`Companion (${comp.kind || "ally"}): ${comp.name || comp.sourceName}${cNote ? " — " + cNote : ""}`);
 }
 if (typeof resolveResourceEffects === "function") {
 const resEff = resolveResourceEffects(profile, session);
 for (const au of resEff.actionUpgrades || []) {
 if (au.source?.kind === "weaponSupremacy") continue;
 const srcLabel = au.source?.name || "Effect";
 if (au.newZone) {
 extraNotes.push(`Action Upgrade: ${au.targetAction} → ${au.newZone} (${srcLabel})`);
 } else {
 const auSum = au.summary
 ? (interpolateRuleTokens(String(au.summary), profile, session)).trim()
 : "";
 extraNotes.push(`Action Upgrade: ${au.targetAction}${auSum ? " — " + auSum : ""} (${srcLabel})`);
 }
 }
 for (const ms of resEff.multiclassScales || []) {
 extraNotes.push(`Multiclass Scaling: ${ms.targetClass} ${ms.targetFeature} (${ms.source?.name || "Effect"})`);
 }
 }
 if (isStatblockProfile(profile)) {
 const sb = profile.statblock;
 for (const r of (sb.damageResistances || [])) resistances.push(r);
 for (const im of (sb.damageImmunities || [])) immunities.push(im);
 for (const v of (sb.damageVulnerabilities || [])) vulnerabilities.push(v);
 for (const ci of (sb.conditionImmunities || [])) conditionImmunities.push(ci);
 if (sb.senses && typeof sb.senses === "object") {
 for (const [sk, label] of [["darkvision", "Darkvision"], ["blindsight", "Blindsight"], ["tremorsense", "Tremorsense"], ["truesight", "Truesight"], ["telepathy", "Telepathy"]]) {
 if (Number.isFinite(sb.senses[sk]) && sb.senses[sk] > 0) {
 const entry = `${label} ${sb.senses[sk]} ft`;
 if (!senses.includes(entry)) senses.push(entry);
 }
 }
 }
 }
 const immSet = new Set(immunities.map(x => String(x).toLowerCase()));
 return {
 resistances: [...new Set(resistances)].filter(r => !removedSet.has(String(r).toLowerCase()) && !immSet.has(String(r).toLowerCase())),
 vulnerabilities: [...new Set(vulnerabilities)],
 immunities: [...new Set(immunities)],
 conditionalResistances: [...new Set(conditionalResistances)],
 conditionalImmunities: [...new Set(conditionalImmunities)],
 conditionalVulnerabilities: [...new Set(conditionalVulnerabilities)],
 conditionImmunities: [...new Set(conditionImmunities)],
 senses,
 rollModifiers: effMods.rollModifiers,
 tacticalNotes: (() => {
 const out = [], seen = new Set();
 for (const n of extraNotes) {
 const core = normalizeName(String(n || "").replace(/\s*\([^()]*\)\s*$/, ""));
 if (!core || seen.has(core)) continue;
 seen.add(core);
 out.push(n);
 }
 return out;
 })(),
 defensiveNotes: (() => {
 const out = [], seen = new Set();
 for (const n of defNotes) {
 const core = normalizeName(String(n || "").replace(/\s*\([^()]*\)\s*$/, ""));
 if (!core || seen.has(core)) continue;
 seen.add(core);
 out.push(n);
 }
 return out;
 })()
 };
}
function classFeaturesForClass(className, classLevel) {
 const cls = classRecord(className);
 if (!cls?.levelChanges) return [];
 const cap = Math.max(1, Math.min(20, Number(classLevel) || 1));
 const list = [];
 const seen = new Set();
 for (let lvl = 1; lvl <= cap; lvl++) {
 const raw = cls.levelChanges[String(lvl)]?.Features || "";
 for (const part of raw.split(",")) {
 const cleaned = part.replace(/\s*\([^)]*\)\s*$/, "").trim();
 if (!cleaned || /^[\d\uFFFD—–-]+$/.test(cleaned)) continue;
 const key = normalizeName(cleaned);
 if (seen.has(key)) continue;
 seen.add(key);
 const text = classRule(cls.name, cleaned);
 list.push({name: cleaned, level: lvl, text, className: cls.name});
 }
 }
 return list;
}
function classFeaturesWithLevels(profile) {
 if (!profile?.className) return [];
 const clsLvl = classLevelOf(profile, profile.className) || profile?.level || 1;
 return classFeaturesForClass(profile.className, clsLvl);
}
function classifyCustomProficiency(name) {
 const s = String(name || "").trim();
 if (!s) return "tool";
 const low = s.toLowerCase();
 const norm = normalizeName(s);
 if (/\b(armor|shield|shields)\b/.test(low)) return "armor";
 const eq = itemRule(s);
 if (eq?.category === "Armor") return "armor";
 if (eq?.category === "Weapon") return "weapon";
 if (typeof SW5E_ALL_TOOLS !== "undefined" && SW5E_ALL_TOOLS.some(t => normalizeName(t) === norm)) return "tool";
 if (/blaster|vibro|lightweapon|saber|sword|pistol|rifle|axe|spear|whip|weapon/.test(low)) return "weapon";
 return "tool";
}
function isRawProficiencyPlaceholder(raw) {
 const s = String(raw || "").trim();
 if (!s) return true;
 if (/^none$/i.test(s)) return true;
 if (/\(choose\)$/i.test(s)) return true;
 if (/\bof your choice\b|\byour choice\b|\bchoose\s+(?:one|two|three|any|\d+)\b/i.test(s)) return true;
 if (/^(?:any\s+one|one\s+of\s+your\s+choice|two\s+of\s+your\s+choice|one\s+type\s+of|two\s+types\s+of|one\s+set\s+of|one\s+specialist'?s\s+kit|one\s+(?:musical\s+)?instrument|one\s+(?:extra|more|additional)?\s*language|two\s+languages|three\s+languages|three\s+exotic\s+weapons)\b/i.test(s)) return true;
 if (/^(?:regardless\s+of\s+whether|the\s+language\(s\)\s+associated\s+with)\b/i.test(s)) return true;
 if (/\bor\b/i.test(s) && /\b(?:kit|implements|instrument|gaming\s+set|language)\b/i.test(s)) return true;
 return false;
}
function _splitOutsideParens(text, sep) {
 const out = [];
 let depth = 0;
 let cur = "";
 for (let i = 0; i < text.length; i++) {
 const ch = text[i];
 if (ch === "(") { depth++; cur += ch; continue; }
 if (ch === ")") { depth = Math.max(0, depth - 1); cur += ch; continue; }
 if (depth === 0 && ch === sep) {
 out.push(cur);
 cur = "";
 continue;
 }
 cur += ch;
 }
 if (cur) out.push(cur);
 return out;
}
function _splitSpeciesLanguageList(body) {
 const commaParts = _splitOutsideParens(body, ",").map(s => s.trim()).filter(Boolean);
 const out = [];
 for (const part of commaParts) {
 const stripped = part.replace(/^and\s+/i, "").trim();
 if (!stripped) continue;
 let depth = 0;
 let cur = "";
 for (let i = 0; i < stripped.length; i++) {
 const ch = stripped[i];
 if (ch === "(") { depth++; cur += ch; continue; }
 if (ch === ")") { depth = Math.max(0, depth - 1); cur += ch; continue; }
 if (depth === 0 && /^\s+and\s+/i.test(stripped.slice(i))) {
 const m = stripped.slice(i).match(/^\s+and\s+/i);
 if (cur.trim()) out.push(cur.trim());
 cur = "";
 i += m[0].length - 1;
 continue;
 }
 cur += ch;
 }
 if (cur.trim()) out.push(cur.trim());
 }
 return out;
}
function extractConcreteSpeciesLanguages(rawText) {
 const raw = String(rawText || "").trim();
 if (!raw) return [];
 const out = [];
 for (const clause of _splitOutsideParens(raw, ";")) {
 const c = clause.trim();
 if (!c) continue;
 const prefixMatch = c.match(/^(understands\s+)(.+)$/i);
 const prefix = prefixMatch ? prefixMatch[1] : "";
 const body = prefixMatch ? prefixMatch[2] : c;
 const pieces = _splitSpeciesLanguageList(body);
 const kept = pieces.filter(p => !isRawProficiencyPlaceholder(p));
 if (prefix) {
 if (kept.length) out.push(prefix + kept.join(", "));
 } else {
 for (const k of kept) out.push(k);
 }
 }
 return out;
}
function startingClassToolChoiceSpec(cls) {
 if (!cls) return null;
 const rawList = Array.isArray(cls.toolProficienciesList)
 ? cls.toolProficienciesList
 : (Array.isArray(cls.toolProficiencies) ? cls.toolProficiencies : (cls.toolProficiencies ? [cls.toolProficiencies] : []));
 const fixedTools = rawList.map(t => String(t || "").trim()).filter(t => t && !isRawProficiencyPlaceholder(t));
 for (const entry of rawList) {
 const low = String(entry || "").trim().toLowerCase();
 if (!low || low === "none") continue;
 if (low.includes("specialist's kit") && /choice|one\b/i.test(low)) {
 return {
 className: cls.name,
 kind: "specialistKit",
 count: 1,
 fixedTools,
 label: cls.name + " — Specialist's kit",
 poolLabel: "Specialist's kit"
 };
 }
 if (low === "any one" || low === "one of your choice") {
 return {
 className: cls.name,
 kind: "allTools",
 count: 1,
 fixedTools,
 label: cls.name + " — Tool proficiency",
 poolLabel: "Tool proficiency"
 };
 }
 }
 return null;
}
function characterProficiencies(profile, session = null) {
 return _cachedFor("characterProficiencies", profile, session, () => _characterProficienciesUncached(profile, session));
 return _characterProficienciesUncached(profile, session);
}
function _characterProficienciesUncached(profile, session = null) {
 const cls = classRecord(profile?.className);
 const sp = speciesRecord(profile?.species);
 const bg = backgroundRecord(profile?.background);
 const armor = [];
 const weapons = [];
 const tools = [];
 const languages = [];
 const toolClassOwners = new Map();
 const recordToolClassOwner = (toolName, className) => {
 const clean = String(toolName || "").trim();
 const clsKey = normalizeName(className);
 if (!clean || !clsKey || isRawProficiencyPlaceholder(clean)) return;
 const tKey = normalizeName(clean.replace(/\s*\(Expertise\)$/i, ""));
 if (!toolClassOwners.has(tKey)) toolClassOwners.set(tKey, new Set());
 toolClassOwners.get(tKey).add(clsKey);
 };
 const pushUnique = (arr, name, source) => {
 const raw = String(name || "").trim();
 const clean = arr === languages ? canonicalizeLanguageName(raw) : raw;
 if (!clean || isRawProficiencyPlaceholder(clean)) return;
 const key = normalizeName(clean);
 const existing = arr.find(e => normalizeName(e.name) === key);
 if (existing) {
 if (source && !existing.source.includes(source)) existing.source += ", " + source;
 } else {
 arr.push({name: clean, source: source || ""});
 }
 };
 const _joinWeaponProfList = list => {
 const out = [];
 let buf = "";
 for (const raw of (list || [])) {
 const s = String(raw || "").trim();
 if (!s) continue;
 if (buf) {
 buf += ", " + s;
 if (/\bproperties\b/i.test(s) || /^and\s+/i.test(s)) {
 out.push(buf);
 buf = "";
 }
 } else if (/\bthat lack the\b/i.test(s) && !/\bproperties\b/i.test(s)) {
 buf = s;
 } else {
 out.push(s);
 }
 }
 if (buf) out.push(buf);
 return out;
 };
 for (const cEntry of characterClasses(profile, session)) {
 const cRec = cEntry.record;
 if (!cRec) continue;
 if (cEntry.isStarting) {
 for (const a of (cRec.armorProficiencies || [])) pushUnique(armor, a, cRec.name);
 for (const w of _joinWeaponProfList(cRec.weaponProficiencies)) pushUnique(weapons, w, cRec.name);
 const clsTools = Array.isArray(cRec.toolProficiencies) ? cRec.toolProficiencies
 : (Array.isArray(cRec.toolProficienciesList) ? cRec.toolProficienciesList : cRec.toolProficiencies);
 if (Array.isArray(clsTools)) {
 for (const t of clsTools) { pushUnique(tools, t, cRec.name); recordToolClassOwner(t, cRec.name); }
 } else if (typeof clsTools === "string" && clsTools.trim()) {
 pushUnique(tools, clsTools, cRec.name);
 recordToolClassOwner(clsTools, cRec.name);
 }
 const startToolSpec = startingClassToolChoiceSpec(cRec);
 const chosenStartTool = String(session?.startingClassToolChoice || "").trim();
 if (startToolSpec && chosenStartTool) {
 pushUnique(tools, chosenStartTool, cRec.name);
 recordToolClassOwner(chosenStartTool, cRec.name);
 }
 } else {
 const mcSrc = cRec.name + " (multiclass)";
 for (const p of (cRec.multiclassProficiencies || [])) {
 const low = String(p || "").toLowerCase();
 if (/armor|shield/.test(low)) pushUnique(armor, p, mcSrc);
 else if (/blaster|vibro|lightweapon|techblade|weapon/.test(low)) pushUnique(weapons, p, mcSrc);
 else { pushUnique(tools, p, mcSrc); recordToolClassOwner(p, cRec.name); }
 }
 const mcChoicesMap = session?.multiclassProficiencyChoices || {};
 const mcChoiceKey = Object.keys(mcChoicesMap).find(k => normalizeName(k) === normalizeName(cRec.name));
 const mcTools = mcChoiceKey && Array.isArray(mcChoicesMap[mcChoiceKey]?.tools) ? mcChoicesMap[mcChoiceKey].tools : [];
 for (const t of mcTools) { pushUnique(tools, t, mcSrc); recordToolClassOwner(t, cRec.name); }
 }
 }
 if (sp) {
 for (const a of (sp.armorProficiencies || [])) pushUnique(armor, a + (/armor|shield/i.test(a) ? "" : " armor"), sp.name);
 for (const w of (sp.weaponProficiencies || [])) pushUnique(weapons, w, sp.name);
 if (sp.languagesText) {
 for (const concreteLang of extractConcreteSpeciesLanguages(sp.languagesText)) {
 pushUnique(languages, concreteLang, sp.name);
 }
 }
 }
 {
  const bgChoices = session?.backgroundChoices || {};
  const bgSwaps = profile?.creationProvenance?.backgroundSwaps || null;
  const swappedFixedTools = new Set((bgSwaps?.removedTools || []).map(normalizeName));
  const swappedFixedLangs = new Set((bgSwaps?.removedLanguages || []).map(normalizeName));
  const bgSource = (bg?.name || profile?.background || "Custom Background") + " background";
  const allBgTools = Object.entries(bgChoices).filter(([k]) => k.startsWith("tool:")).flatMap(([, v]) => Array.isArray(v) ? v : []);
  const allBgLangs = Object.entries(bgChoices).filter(([k]) => k.startsWith("lang:")).flatMap(([, v]) => Array.isArray(v) ? v : []);
  if (bg) {
   const bgSpecs = typeof backgroundChoiceSpecs === "function" ? backgroundChoiceSpecs(bg) : null;
   const hasToolEffect = (bg.effects || []).some(e => e.type === "proficiency" && e.kind === "tool");
   const hasLangEffect = (bg.effects || []).some(e => e.type === "proficiency" && e.kind === "language");
   const toolSpecs = Array.isArray(bgSpecs) ? bgSpecs.filter(x => x.category === "tool") : [];
   const langSpecs = Array.isArray(bgSpecs) ? bgSpecs.filter(x => x.category === "language") : [];
   allBgTools.filter(Boolean).forEach(t => pushUnique(tools, t, bgSource));
   if (!toolSpecs.length && !hasToolEffect && bg.toolProficiencies && !swappedFixedTools.has(normalizeName(bg.toolProficiencies))) {
    pushUnique(tools, bg.toolProficiencies, bgSource);
   }
   allBgLangs.filter(Boolean).forEach(l => pushUnique(languages, l, bgSource));
   if (!langSpecs.length && !hasLangEffect && bg.languages && !swappedFixedLangs.has(normalizeName(bg.languages))) {
    pushUnique(languages, bg.languages, bgSource);
   }
  } else {
   allBgTools.filter(Boolean).forEach(t => pushUnique(tools, t, bgSource));
   allBgLangs.filter(Boolean).forEach(l => pushUnique(languages, l, bgSource));
  }
 }
 const cpExp = [];
 const upgradeToolExp = (entry, src) => {
 if (!/\(Expertise\)$/i.test(entry.name)) entry.name += " (Expertise)";
 if (src && !(entry.source || "").includes(src)) entry.source = entry.source ? entry.source + ", " + src : src;
 };
 for (const cp of (profile?.customProficiencies || [])) {
 const kind = classifyCustomProficiency(cp);
 if (kind !== "armor" && kind !== "weapon" && /\s*\(Expertise\)$/i.test(cp)) cpExp.push(cp);
 else pushUnique(kind === "armor" ? armor : (kind === "weapon" ? weapons : tools), cp, "Custom");
 }
 for (const feat of (session?.feats || [])) {
 const fName = feat.name || "";
 const fn = normalizeName(fName);
 const fRule = featRule(fName);
 const fck = featChoiceKind(fRule);
 if (feat.choice && (fck === "weaponCategory" || fck === "weapon")) {
 pushUnique(weapons, feat.choice, fName + " feat");
 }
 if (fRule?.choiceSpec?.kind === "exoticWeapons") {
 const exPicks = feat.multiChoice?.length ? feat.multiChoice : (feat.choice ? [feat.choice] : []);
 if (exPicks.length) exPicks.forEach(w => pushUnique(weapons, w, fName + " feat"));
 }
 const weCatEff = (fRule?.effects || []).find(e => e.type === "weaponRule" && e.kind === "weaponExpertCategory");
 if (weCatEff) {
 const cats = Array.isArray(weCatEff.categories) ? weCatEff.categories : ["Blaster", "Lightweapon", "Vibroweapon"];
 if (cats.includes("Blaster")) pushUnique(weapons, "All blasters", fName + " feat");
 if (cats.includes("Lightweapon")) pushUnique(weapons, "All lightweapons", fName + " feat");
 if (cats.includes("Vibroweapon")) pushUnique(weapons, "All vibroweapons", fName + " feat");
 }
 const chosenToolsOrLangs = (feat.multiChoice?.length ? feat.multiChoice : (feat.choice ? [feat.choice] : []));
 const pushToolOrUpgrade = (tName) => {
 const normT = normalizeName(tName);
 const existing = tools.find(entry => normalizeName(entry.name.replace(/\s*\(Expertise\)$/i, "")) === normT);
 if (existing) upgradeToolExp(existing, fName + " feat");
 else pushUnique(tools, tName, fName + " feat");
 };
 const fExtra = typeof extraFeatChoiceSpec === "function" ? extraFeatChoiceSpec(fRule, profile, session) : (fRule?.extraChoiceSpec || null);
 const hasToolProfEff = (fRule?.effects || []).some(e => e.type === "proficiency" && e.kind === "tool");
 if (fExtra && ["artisanImplements", "specialistKit", "gamingSet", "musicalInstrument"].includes(fExtra.kind)) {
 if (chosenToolsOrLangs.length && !hasToolProfEff) {
 chosenToolsOrLangs.forEach(t => fExtra.allowOwnedUpgrade ? pushToolOrUpgrade(t) : pushUnique(tools, t, fName + " feat"));
 }
 } else if (fExtra?.kind === "skillsOrTools") {
 for (const p of chosenToolsOrLangs) {
 if (!skills[p]) pushUnique(tools, p, fName + " feat");
 }
 } else if (fExtra?.kind === "languages") {
 if (chosenToolsOrLangs.length) chosenToolsOrLangs.forEach(l => pushUnique(languages, l, fName + " feat"));
 }
 }
 for (const [optName, picks] of Object.entries(session?.classOptionChoices || {})) {
  const spec = typeof classOptionGrantSpec === "function" ? classOptionGrantSpec(optName) : null;
  const optRec = typeof SW5E_CLASS_OPTIONS !== "undefined"
   ? SW5E_CLASS_OPTIONS.find(o => normalizeName(o.name) === normalizeName(optName))
   : null;
  for (const p of (Array.isArray(picks) ? picks : [])) {
   if (!p || skills[p]) continue;
   if (spec?.kind === "languages") {
    pushUnique(languages, p, optName);
   } else if (spec?.kind === "lightBlastersOrVibro" || spec?.kind === "allWeapons" || spec?.kind === "blastersOrVibro") {
    pushUnique(weapons, p, optName);
   } else if (spec?.kind === "skillsOrTools" || spec?.kind === "allTools") {
    pushUnique(tools, p, optName);
    if (optRec?.className) recordToolClassOwner(p, optRec.className);
   }
  }
 }
 for (const [traitName, picks] of Object.entries(session?.speciesTraitChoices || {})) {
  const traitSource = (profile?.species || "Species") + " · " + traitName;
  for (const p of (Array.isArray(picks) ? picks : [])) {
   if (!p || skills[p]) continue;
   if (/^languages$/i.test(traitName)) {
    pushUnique(languages, p, traitSource);
   } else {
    pushUnique(itemRule(p)?.category === "Weapon" ? weapons : tools, p, traitSource);
   }
  }
 }
 const baseLangs = (sp?.languagesText || "").toLowerCase();
 const normLangKey = l => canonicalizeLanguageName(l).toLowerCase();
 const overlapLangKeys = new Set(
  Object.values(profile?.creationProvenance?.overlapReplacements?.languages || {}).map(normLangKey)
 );
 const halfHumanLangKeys = new Set(
  (profile?.speciesHalfHumanParent && sp
   ? (resolveHalfHumanHeritageSpec(sp, profile.speciesHalfHumanParent)?.languages || [])
   : []
  ).map(normLangKey)
 );
 for (const lang of (profile?.customLanguages || [])) {
  const canon = canonicalizeLanguageName(lang);
  const canonLow = canon.toLowerCase();
  if (canon && !baseLangs.includes(canonLow)) {
   const source = overlapLangKeys.has(canonLow)
    ? (bg?.name ? bg.name + " background" : "Background")
    : (halfHumanLangKeys.has(canonLow) ? profile.speciesHalfHumanParent + " heritage" : "Custom");
   pushUnique(languages, canon, source);
  }
 }
 if (typeof resolveProficiencyEffects === "function") {
 const pe = resolveProficiencyEffects(profile, session);
 const _hasArmorTier = tier => armor.some(a => {
 const low = String(a.name || "").toLowerCase();
 return low.includes("all") || low.includes(String(tier || "").toLowerCase());
 });
 for (const ap of pe.armors.filter(a => !Array.isArray(a.upgradeIfAlreadyHave))) pushUnique(armor, ap.target, ap.source || "Feature");
 for (const ap of pe.armors.filter(a => Array.isArray(a.upgradeIfAlreadyHave))) {
 const hasAll = ap.upgradeIfAlreadyHave.length > 0 && ap.upgradeIfAlreadyHave.every(_hasArmorTier);
 pushUnique(armor, (hasAll && ap.upgradeTarget) ? ap.upgradeTarget : ap.target, ap.source || "Feature");
 }
 for (const wp of pe.weapons) pushUnique(weapons, wp.target, wp.source || "Feature");
 const _swBgTools = new Set((profile?.creationProvenance?.backgroundSwaps?.removedTools || []).map(normalizeName));
 for (const tp of pe.tools) {
 if (!tp.upgradeToExpertise) {
 if (tp.sourceKind === "background" && _swBgTools.has(normalizeName(tp.target))) continue;
 pushUnique(tools, tp.target, tp.source || "Feature");
 if (tp.sourceClassName || tp.sourceKind === "class") {
 recordToolClassOwner(tp.target, tp.sourceClassName || tp.source);
 }
 }
 }
 for (const tp of pe.tools) {
 if (!tp.upgradeToExpertise) continue;
 if (tp.scope === "classTools") {
 const ownerCls = normalizeName(tp.sourceClassName || tp.source);
 for (const entry of tools) {
 const baseKey = normalizeName(entry.name.replace(/\s*\(Expertise\)$/i, ""));
 if (ownerCls && toolClassOwners.get(baseKey)?.has(ownerCls)) {
 upgradeToolExp(entry, tp.source);
 if (tp.existingOnly) entry.autoExpertise = true;
 }
 }
 continue;
 }
 const normT = normalizeName(tp.target);
 const existing = tools.find(entry => normalizeName(entry.name.replace(/\s*\(Expertise\)$/i, "")) === normT);
 if (existing) {
 upgradeToolExp(existing, tp.source);
 if (tp.existingOnly) existing.autoExpertise = true;
 } else if (!tp.existingOnly) {
 pushUnique(tools, tp.target, tp.source || "Feature");
 }
 }
 for (const lp of pe.languages) pushUnique(languages, lp.target, lp.source || "Feature");
 }
 for (const cp of cpExp) {
 const base = normalizeName(cp.replace(/\s*\(Expertise\)$/i, ""));
 const ex = tools.find(e => normalizeName(e.name.replace(/\s*\(Expertise\)$/i, "")) === base);
 if (ex) upgradeToolExp(ex, "Expertise");
 else pushUnique(tools, cp, "Custom");
 }
 return {armor, weapons, tools, languages};
}
function hasHalfHumanHeritageSpec(sp) {
 return Boolean(
 sp &&
 sp.halfHumanTableEntries &&
 typeof sp.halfHumanTableEntries === "object" &&
 Object.keys(sp.halfHumanTableEntries).length > 0
 );
}
function _lookupHalfHumanHeritageEntry(sp, rawParent) {
 if (!hasHalfHumanHeritageSpec(sp)) return null;
 const raw = String(rawParent || "").trim();
 if (!raw) return null;
 const entries = sp.halfHumanTableEntries;
 const targetNorm = normalizeName(raw);
 const matchedKey = Object.keys(entries).find(k => normalizeName(k) === targetNorm) || "";
 if (matchedKey) {
 return {
 matched: true,
 parentKey: matchedKey,
 parentSpecies: _resolveHalfHumanParentSpecies(matchedKey),
 inheritedTraitLabel: String(entries[matchedKey] || "").trim()
 };
 }
 return {
 matched: false,
 parentKey: raw,
 parentSpecies: null,
 inheritedTraitLabel: ""
 };
}
function resolveSpeciesHeritageRecord(profile) {
 const sp = speciesRecord(profile?.species);
 if (!hasHalfHumanHeritageSpec(sp)) return null;
 const rawParent = String(profile?.speciesHalfHumanParent || profile?.choices?.halfHumanParent || "").trim();
 if (!rawParent) return null;
 const lookup = _lookupHalfHumanHeritageEntry(sp, rawParent);
 if (!lookup) return null;
 if (lookup.matched) {
 return {
 parentKey: lookup.parentKey,
 parentSpecies: lookup.parentSpecies,
 inheritedTraitLabel: lookup.inheritedTraitLabel
 };
 }
 return {
 parentKey: rawParent,
 parentSpecies: speciesRecord(rawParent) || null,
 inheritedTraitLabel: ""
 };
}
function _parseSpeciesAsiToken(token) {
 const low = String(token || "").trim().toLowerCase();
 if (low === "any one" || low === "any 1") return { flexible: true, count: 1 };
 if (low === "any two" || low === "any 2") return { flexible: true, count: 2 };
 if (low === "any three" || low === "any 3") return { flexible: true, count: 3 };
 if (low === "any four" || low === "any 4") return { flexible: true, count: 4 };
 return { flexible: false, count: 1 };
}
function _resolveHalfHumanParentSpecies(parentKey) {
 const raw = String(parentKey || "").trim();
 if (!raw) return null;
 const direct = speciesRecord(raw);
 if (direct) return direct;
 if (typeof SW5E_SPECIES === "undefined" || !Array.isArray(SW5E_SPECIES)) return null;
 const compact = v => String(v || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
 const c = compact(raw);
 const exact = SW5E_SPECIES.find(s => compact(s.name) === c);
 if (exact) return exact;
 const prefix = SW5E_SPECIES.find(s => compact(s.name).startsWith(c));
 if (prefix) return prefix;
 let best = null;
 let bestDist = Infinity;
 for (const s of SW5E_SPECIES) {
 const cand = compact(s.name);
 if (Math.abs(cand.length - c.length) > 1) continue;
 let diff = 0;
 const minLen = Math.min(cand.length, c.length);
 for (let i = 0; i < minLen; i++) {
 if (cand[i] !== c[i]) diff++;
 }
 diff += Math.abs(cand.length - c.length);
 if (diff <= 2 && diff < bestDist) {
 bestDist = diff;
 best = s;
 }
 }
 return best;
}
function resolveHalfHumanHeritageSpec(sp, parentKey) {
 if (!hasHalfHumanHeritageSpec(sp)) return null;
 const lookup = _lookupHalfHumanHeritageEntry(sp, parentKey);
 if (!lookup || !lookup.matched) {
 return {
 parentKey: "",
 parentSpecies: null,
 inheritedTraitLabel: "",
 sizeOptions: [sp.size || "Medium"],
 speed: Number(sp.speed) || 30,
 languages: [sp.language || "Galactic Basic"].filter(Boolean),
 abilitiesIncreased: []
 };
 }
 const matchedKey = lookup.parentKey;
 const parentSpecies = lookup.parentSpecies;
 const inheritedTraitLabel = lookup.inheritedTraitLabel;
 const baseSize = sp.size || "Medium";
 const parentSize = parentSpecies?.size || "";
 const sizeOptions = parentSize && normalizeName(parentSize) !== normalizeName(baseSize)
 ? [baseSize, parentSize]
 : [baseSize];
 const langs = [];
 const pushLang = l => {
 const clean = String(l || "").trim();
 if (clean && !langs.some(x => normalizeName(x) === normalizeName(clean))) langs.push(clean);
 };
 pushLang(sp.language || "Galactic Basic");
 if (parentSpecies?.language) pushLang(parentSpecies.language);
 const baseParentAsi = Array.isArray(parentSpecies?.abilitiesIncreased) && parentSpecies.abilitiesIncreased.some(opt => Array.isArray(opt) && opt.length > 0)
 ? parentSpecies.abilitiesIncreased
 : [[{ abilities: ["Any one"], amount: 2 }, { abilities: ["Any one"], amount: 1 }]];
 const inheritedAsi = [];
 const seenSig = new Set();
 const pushAsiOpt = opt => {
 if (!Array.isArray(opt) || !opt.length) return;
 const sig = opt.map(it => (Array.isArray(it?.abilities) ? it.abilities.join("|") : "") + ":" + (Number(it?.amount) || 1)).join(";");
 if (!seenSig.has(sig)) {
 seenSig.add(sig);
 inheritedAsi.push(opt);
 }
 };
 for (const opt of baseParentAsi) {
 if (Array.isArray(opt) && opt.length) pushAsiOpt(opt);
 }
 for (const opt of baseParentAsi) {
 if (!Array.isArray(opt) || !opt.length) continue;
 for (let i = 0; i < opt.length; i++) {
 const item = opt[i];
 const rawAbs = Array.isArray(item?.abilities) ? item.abilities : [];
 if (rawAbs.length === 1 && _parseSpeciesAsiToken(rawAbs[0]).flexible) continue;
 const swapped = opt.map((it, idx) => idx === i
 ? { abilities: ["Any one"], amount: Number(it?.amount) || 1 }
 : { abilities: Array.isArray(it?.abilities) ? [...it.abilities] : [], amount: Number(it?.amount) || 1 });
 pushAsiOpt(swapped);
 }
 }
 return {
 parentKey: matchedKey,
 parentSpecies,
 inheritedTraitLabel,
 sizeOptions,
 speed: Number(parentSpecies?.speed) || Number(sp.speed) || 30,
 languages: langs,
 abilitiesIncreased: inheritedAsi
 };
}
function expandSpeciesAsiOptionsSpec(sp, halfHumanParent = "") {
 if (!sp) return [];
 let rawOptions = Array.isArray(sp.abilitiesIncreased) ? sp.abilitiesIncreased : [];
 const hasNonEmpty = rawOptions.some(opt => Array.isArray(opt) && opt.length > 0);
 if (!hasNonEmpty && hasHalfHumanHeritageSpec(sp)) {
 const hh = resolveHalfHumanHeritageSpec(sp, halfHumanParent);
 rawOptions = hh?.abilitiesIncreased || [];
 }
 const allAbs = Array.isArray(abilities) ? [...abilities] : ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"];
 const norm = v => String(v || "").trim().toLowerCase();
 return rawOptions
 .filter(opt => Array.isArray(opt) && opt.length > 0)
 .map((opt, optIdx) => {
 const slots = [];
 let slotCounter = 0;
 const summaryParts = [];
 for (const item of opt) {
 const amount = Number(item?.amount) || 1;
 const rawAbs = Array.isArray(item?.abilities) ? item.abilities : [];
 if (rawAbs.length === 1) {
 const parsed = _parseSpeciesAsiToken(rawAbs[0]);
 if (parsed.flexible) {
 summaryParts.push("+" + amount + " to " + rawAbs[0].toLowerCase());
 for (let k = 0; k < parsed.count; k++) {
 slots.push({
 id: optIdx + ":" + (slotCounter++),
 amount,
 fixed: false,
 options: [...allAbs],
 label: "+" + amount + " ability choice" + (parsed.count > 1 ? " (" + (k + 1) + " of " + parsed.count + ")" : "")
 });
 }
 } else {
 const canonical = allAbs.find(a => norm(a) === norm(rawAbs[0])) || rawAbs[0];
 summaryParts.push(canonical + " +" + amount);
 slots.push({
 id: optIdx + ":" + (slotCounter++),
 amount,
 fixed: true,
 ability: canonical,
 options: [canonical],
 label: canonical + " +" + amount
 });
 }
 } else if (rawAbs.length > 1) {
 const choices = rawAbs.map(a => allAbs.find(x => norm(x) === norm(a)) || a);
 summaryParts.push("+" + amount + " to " + choices.join(" or "));
 slots.push({
 id: optIdx + ":" + (slotCounter++),
 amount,
 fixed: false,
 options: choices,
 label: "+" + amount + " (" + choices.join(" or ") + ")"
 });
 }
 }
 return {
 index: optIdx,
 label: summaryParts.join(", "),
 slots
 };
 });
}
function formatSpeciesAsiSpecSummary(sp, halfHumanParent = "") {
 if (!sp) return "";
 if (hasHalfHumanHeritageSpec(sp) && !halfHumanParent) return "Based on non-human heritage";
 const opts = expandSpeciesAsiOptionsSpec(sp, halfHumanParent);
 if (!opts.length) return "None";
 return opts.map(o => o.label).join(" or ");
}
function inferFixedSpeciesAsi(sp, halfHumanParent = "") {
 if (!sp) return null;
 const opts = expandSpeciesAsiOptionsSpec(sp, halfHumanParent);
 if (opts.length !== 1) return null;
 if (!opts[0].slots.length || opts[0].slots.some(s => !s.fixed)) return null;
 const out = {};
 for (const s of opts[0].slots) {
 out[s.ability] = (out[s.ability] || 0) + s.amount;
 }
 return out;
}
function resolveSpeciesAsiAllocation(sp, opts = {}) {
 const allAbs = Array.isArray(abilities) ? [...abilities] : ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"];
 const bonuses = Object.fromEntries(allAbs.map(a => [a, 0]));
 if (!sp) return { bonuses, complete: false, remaining: 0, option: null, options: [] };
 const halfHumanParent = String(opts.halfHumanParent || "").trim();
 if (hasHalfHumanHeritageSpec(sp) && !halfHumanParent) {
 return { bonuses, complete: false, remaining: 1, option: null, options: [] };
 }
 const expanded = expandSpeciesAsiOptionsSpec(sp, halfHumanParent);
 if (!expanded.length) return { bonuses, complete: true, remaining: 0, option: null, options: [] };
 const idx = Math.max(0, Math.min(expanded.length - 1, Number(opts.optionIndex) || 0));
 const option = expanded[idx];
 const picks = opts.picks && typeof opts.picks === "object" ? opts.picks : {};
 const chosenAbilities = new Set();
 let remaining = 0;
 for (const slot of option.slots) {
 if (slot.fixed) {
 bonuses[slot.ability] = (bonuses[slot.ability] || 0) + slot.amount;
 chosenAbilities.add(slot.ability);
 }
 }
 for (const slot of option.slots) {
 if (slot.fixed) continue;
 const picked = picks[slot.id] || "";
 const valid = picked && slot.options.includes(picked) && !chosenAbilities.has(picked);
 if (valid) {
 bonuses[picked] = (bonuses[picked] || 0) + slot.amount;
 chosenAbilities.add(picked);
 } else {
 remaining++;
 }
 }
 return { bonuses, complete: remaining === 0, remaining, option, options: expanded };
}
function _normalizeAsiMap(raw) {
 const allAbs = Array.isArray(abilities) ? abilities : ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"];
 const out = {};
 if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
 for (const ab of allAbs) {
 const n = Number(raw[ab]);
 if (Number.isFinite(n) && n > 0) out[ab] = Math.round(n);
 }
 return out;
}
function applySpeciesRespec(profile, session, opts = {}) {
 if (!profile || !session || profile.isStatblock) {
 return { ok: false, reason: "Species respec is only available for player characters." };
 }
 const sp = speciesRecord(opts.speciesName);
 if (!sp) return { ok: false, reason: "Unknown species." };
 const prevSpecies = profile.species || "";
 const isHeritage = hasHalfHumanHeritageSpec(sp);
 let heritageKey = "";
 let inheritedTraitLabel = "";
 if (isHeritage) {
 const hh = resolveHalfHumanHeritageSpec(sp, opts.halfHumanParent || "");
 if (!hh || !hh.parentKey) {
 return { ok: false, reason: "Select a non-human parent species for " + sp.name + "." };
 }
 heritageKey = hh.parentKey;
 inheritedTraitLabel = hh.inheritedTraitLabel || "";
 profile.speciesHalfHumanParent = heritageKey;
 if (profile.choices && typeof profile.choices === "object") delete profile.choices.halfHumanParent;
 if (opts.halfHumanSize) {
 const baseSz = sp.size || "Medium";
 session.sizeOverride = normalizeName(opts.halfHumanSize) !== normalizeName(baseSz) ? opts.halfHumanSize : "";
 }
 } else {
 delete profile.speciesHalfHumanParent;
 if (profile.choices && typeof profile.choices === "object") delete profile.choices.halfHumanParent;
 if (session.sizeOverride && normalizeName(session.sizeOverride) === normalizeName(sp.size || "Medium")) {
 session.sizeOverride = "";
 }
 }
 profile.species = sp.name;
 profile.size = sp.size || "Medium";
 const baseTraits = Array.isArray(sp.traits) ? sp.traits.map(t => t.name).filter(Boolean) : [];
 if (inheritedTraitLabel && !baseTraits.some(t => normalizeName(t) === normalizeName(inheritedTraitLabel))) {
 baseTraits.push(inheritedTraitLabel);
 }
 profile.speciesTraits = baseTraits;
 let appliedAsi = null;
 if (opts.reallocateAsi !== false && opts.newAsi && typeof opts.newAsi === "object") {
 const prevAsi = opts.removePreviousAsi && typeof opts.removePreviousAsi === "object"
 ? _normalizeAsiMap(opts.removePreviousAsi)
 : _normalizeAsiMap(profile.speciesAsi);
 const nextAsi = _normalizeAsiMap(opts.newAsi);
 const allAbs = Array.isArray(abilities) ? abilities : ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"];
 if (!profile.baseScores || typeof profile.baseScores !== "object") {
 profile.baseScores = { ...(profile.scores || {}) };
 }
 if (!profile.scores || typeof profile.scores !== "object") {
 profile.scores = { ...profile.baseScores };
 }
 for (const ab of allAbs) {
 const cur = Number.isFinite(Number(profile.baseScores[ab])) ? Number(profile.baseScores[ab]) : 10;
 const delta = (nextAsi[ab] || 0) - (prevAsi[ab] || 0);
 const updated = clamp(cur + delta, 1, 30);
 profile.baseScores[ab] = updated;
 profile.scores[ab] = updated;
 }
 if (Object.keys(nextAsi).length) profile.speciesAsi = nextAsi;
 else delete profile.speciesAsi;
 appliedAsi = nextAsi;
 } else if (normalizeName(prevSpecies) !== normalizeName(sp.name) && opts.reallocateAsi === false) {
 delete profile.speciesAsi;
 }
 let clearedSpeciesChoice = false;
 const lvl = Number(profile.level) || 1;
 const spChoiceEligible = Boolean(sp.choiceSpec && lvl >= (Number(sp.choiceSpec.minLevel) || 1));
 if (opts.speciesChoice !== undefined) {
 const want = String(opts.speciesChoice || "").trim();
 session.speciesChoice = (spChoiceEligible && (!Array.isArray(sp.choiceSpec.options) || sp.choiceSpec.options.includes(want))) ? want : "";
 } else if (!spChoiceEligible || (session.speciesChoice && Array.isArray(sp.choiceSpec.options) && !sp.choiceSpec.options.includes(session.speciesChoice))) {
 if (session.speciesChoice) clearedSpeciesChoice = true;
 session.speciesChoice = "";
 }
 const validTraitSpecs = typeof speciesTraitChoiceSpecs === "function" ? speciesTraitChoiceSpecs(sp, session) : [];
 const validTraitKeys = new Set(validTraitSpecs.map(s => s.traitName));
 const removedTraitChoices = [];
 if (session.speciesTraitChoices && typeof session.speciesTraitChoices === "object") {
 for (const k of Object.keys(session.speciesTraitChoices)) {
 if (!validTraitKeys.has(k)) {
 removedTraitChoices.push(k);
 delete session.speciesTraitChoices[k];
 }
 }
 } else {
 session.speciesTraitChoices = {};
 }
 pruneStaleEffects(profile, session);
 if (Number.isFinite(Number(session.hp))) {
 session.hp = Math.min(Number(session.hp), hitPointMaximum(profile, session));
 }
 return {
 ok: true,
 species: sp.name,
 halfHumanParent: heritageKey,
 asiApplied: appliedAsi,
 clearedSpeciesChoice,
 removedTraitChoices
 };
}
function applyBackgroundRespec(profile, session, opts = {}) {
 if (!profile || !session || profile.isStatblock) {
 return { ok: false, reason: "Background respec is only available for player characters." };
 }
 const isCustom = Boolean(opts.customBackground);
 const bg = isCustom ? null : backgroundRecord(opts.backgroundName);
 if (!isCustom && !bg) return { ok: false, reason: "Unknown background." };

 const prevBgName = String(profile.background || "").trim();
 const prevBgRec = prevBgName ? backgroundRecord(prevBgName) : null;
 const prevSwaps = profile.creationProvenance?.backgroundSwaps || null;
 const prevWasCustom = Boolean(prevSwaps?.customBackground || (prevBgName && !prevBgRec));
 const targetBgName = isCustom
 ? (String(opts.backgroundName || "").trim() || "Custom Background")
 : bg.name;
 const changedBg = isCustom !== prevWasCustom || normalizeName(prevBgName) !== normalizeName(targetBgName);

 // Collect previously background-granted skills before mutating profile.background
 const prevBgSkills = [];
 if (prevSwaps?.customBackground && Array.isArray(prevSwaps.customSkills)) {
 prevBgSkills.push(...prevSwaps.customSkills.filter(Boolean));
 } else if (prevBgRec && Array.isArray(prevBgRec.skills)) {
 for (const sk of prevBgRec.skills) {
 const mapped = prevSwaps?.skills?.[sk] || sk;
 if (mapped) prevBgSkills.push(mapped);
 }
 }

 const _isGrantedOutsideBg = skName => {
    const skNorm = normalizeName(skName);
    const sp = speciesRecord(profile?.species);
    if (sp) {
      if ((sp.effects || []).some(ef => ef?.type === "proficiency" && ef.kind === "skill" && normalizeName(ef.target) === skNorm)) return true;
      if ((sp.skills || []).some(s => normalizeName(s) !== "any" && normalizeName(s) === skNorm)) return true;
    }
    const spChoices = Array.isArray(session?.speciesSkillChoices) ? session.speciesSkillChoices : [];
    if (spChoices.some(s => normalizeName(s) === skNorm)) return true;
    const arch = archetypeRecord(session?.approach, profile?.className);
    if (arch && typeof textGrantsSkill === "function" && textGrantsSkill(arch.rules, skName)) return true;
    for (const feat of session?.feats || []) {
      const rule = typeof featRule === "function" ? featRule(feat.name) : null;
      if ((rule?.effects || []).some(ef => ef?.type === "proficiency" && ef.kind === "skill" && (normalizeName(ef.target) === skNorm || (normalizeName(ef.target) === "$choice" && normalizeName(feat.choice) === skNorm)))) return true;
    }
    return false;
  };

 profile.background = targetBgName;
 if (isCustom) {
 const cfName = String(opts.backgroundFeature?.name || "").trim();
 const cfText = String(opts.backgroundFeature?.text || "");
 profile.backgroundFeature = cfName ? { name: cfName, text: cfText } : null;
 } else {
 profile.backgroundFeature = bg.featureName
 ? { name: bg.featureName, text: bg.featureText || "" }
 : null;
 }

 const newSpecs = (!isCustom && typeof backgroundChoiceSpecs === "function") ? backgroundChoiceSpecs(bg) : [];
 const validKeys = new Set(newSpecs.map(s => s.slotKey));
 const removedChoices = [];
 if (changedBg || isCustom) {
 if (session.backgroundChoices && typeof session.backgroundChoices === "object") {
 removedChoices.push(...Object.keys(session.backgroundChoices));
 }
 session.backgroundChoices = {};
 } else if (session.backgroundChoices && typeof session.backgroundChoices === "object") {
 for (const k of Object.keys(session.backgroundChoices)) {
 if (!validKeys.has(k)) {
 removedChoices.push(k);
 delete session.backgroundChoices[k];
 }
 }
 } else {
 session.backgroundChoices = {};
 }

 if (!profile.baseTraining || typeof profile.baseTraining !== "object") profile.baseTraining = {};
 const nextProvSwaps = {};

 if (isCustom) {
 const cSkills = [...new Set((Array.isArray(opts.customSkills) ? opts.customSkills : []).filter(Boolean))].slice(0, 2);
 const cSkillSet = new Set(cSkills.map(normalizeName));
 for (const oldSk of prevBgSkills) {
 if (!cSkillSet.has(normalizeName(oldSk)) && Number(profile.baseTraining[oldSk]) === 1 && !_isGrantedOutsideBg(oldSk)) {
 profile.baseTraining[oldSk] = 0;
 }
 }
 for (const sk of cSkills) {
 profile.baseTraining[sk] = Math.max(1, Number(profile.baseTraining[sk]) || 0);
 }
 const cSlots = Array.isArray(opts.customProfSlots) ? opts.customProfSlots.slice(0, 2) : [];
 cSlots.forEach((slot, i) => {
 if (!slot || typeof slot.value !== "string" || !slot.value.trim()) return;
 const isLang = slot.kind === "language";
 const val = isLang ? canonicalizeLanguageName(slot.value) : slot.value.trim();
 if (!val) return;
 session.backgroundChoices[(isLang ? "lang:custom" : "tool:custom") + (i + 1)] = [val];
 });
 nextProvSwaps.customBackground = true;
 if (cSkills.length) nextProvSwaps.customSkills = cSkills;
 } else {
 if (opts.backgroundChoices && typeof opts.backgroundChoices === "object") {
 for (const spec of newSpecs) {
 const picks = opts.backgroundChoices[spec.slotKey];
 if (Array.isArray(picks) && picks.length) {
 session.backgroundChoices[spec.slotKey] = [...new Set(picks.filter(Boolean))].slice(0, spec.count || 1);
 }
 }
 }
 const inSwaps = (opts.backgroundSwaps && typeof opts.backgroundSwaps === "object") ? opts.backgroundSwaps : null;
 // Skill swaps
 const cleanSkillSwaps = {};
 if (inSwaps?.skills && typeof inSwaps.skills === "object") {
 for (const [orig, rep] of Object.entries(inSwaps.skills)) {
 const o = String(orig || "").trim();
 const r = String(rep || "").trim();
 if (o && r && normalizeName(o) !== normalizeName(r)) cleanSkillSwaps[o] = r;
 }
 }
 const hasSkillSwapChange = Object.keys(cleanSkillSwaps).length > 0 || Boolean(prevSwaps?.skills && Object.keys(prevSwaps.skills).length > 0) || prevWasCustom;
 if (hasSkillSwapChange) {
 const keepBgSkills = new Set((bg.skills || []).map(sk => normalizeName(cleanSkillSwaps[sk] || sk)));
 for (const oldSk of prevBgSkills) {
 if (!keepBgSkills.has(normalizeName(oldSk)) && Number(profile.baseTraining[oldSk]) === 1 && !_isGrantedOutsideBg(oldSk)) {
 profile.baseTraining[oldSk] = 0;
 }
 }
 for (const [orig, rep] of Object.entries(cleanSkillSwaps)) {
 if (!keepBgSkills.has(normalizeName(orig)) && Number(profile.baseTraining[orig]) === 1 && !_isGrantedOutsideBg(orig)) {
 profile.baseTraining[orig] = 0;
 }
 profile.baseTraining[rep] = Math.max(1, Number(profile.baseTraining[rep]) || 0);
 }
 if (!changedBg && prevSwaps?.skills && typeof prevSwaps.skills === "object") {
 for (const orig of Object.keys(prevSwaps.skills)) {
 if (!cleanSkillSwaps[orig] && (bg.skills || []).some(sk => normalizeName(sk) === normalizeName(orig))) {
 profile.baseTraining[orig] = Math.max(1, Number(profile.baseTraining[orig]) || 0);
 }
 }
 }
 if (prevWasCustom) {
 for (const sk of (bg.skills || [])) {
 const effSk = cleanSkillSwaps[sk] || sk;
 if (effSk) profile.baseTraining[effSk] = Math.max(1, Number(profile.baseTraining[effSk]) || 0);
 }
 }
 }
 if (Object.keys(cleanSkillSwaps).length) nextProvSwaps.skills = cleanSkillSwaps;

 // Choice-spec slot swaps & unused default kit cleanup
 const cleanSlotSwaps = {};
 const specByKey = new Map(newSpecs.map(s => [s.slotKey, s]));
 if (inSwaps?.slotSwaps && typeof inSwaps.slotSwaps === "object") {
 for (const [sk, rawSw] of Object.entries(inSwaps.slotSwaps)) {
 const spec = specByKey.get(sk);
 if (!spec) continue;
 const maxC = Math.max(1, Number(spec.count) || 1);
 const rawArr = Array.isArray(rawSw) ? rawSw : (rawSw && typeof rawSw === "object" ? [rawSw] : []);
 const entries = rawArr
 .filter(e => e && typeof e.value === "string" && e.value.trim())
 .slice(0, maxC)
 .map(e => ({
 kind: e.kind === "language" ? "language" : "tool",
 value: e.kind === "language" ? canonicalizeLanguageName(e.value) : e.value.trim()
 }))
 .filter(e => Boolean(e.value));
 if (!entries.length) continue;
 cleanSlotSwaps[sk] = (maxC > 1 || entries.length > 1) ? entries : entries[0];
 const cap = Math.max(0, maxC - entries.length);
 if (cap <= 0) {
 if (session.backgroundChoices[sk]) removedChoices.push(sk);
 delete session.backgroundChoices[sk];
 } else if (Array.isArray(session.backgroundChoices[sk])) {
 const trimmed = session.backgroundChoices[sk].filter(Boolean).slice(0, cap);
 if (trimmed.length) session.backgroundChoices[sk] = trimmed;
 else delete session.backgroundChoices[sk];
 }
 const swTools = entries.filter(e => e.kind !== "language").map(e => e.value);
 const swLangs = entries.filter(e => e.kind === "language").map(e => e.value);
 if (swTools.length) session.backgroundChoices["tool:swap:" + sk] = swTools;
 if (swLangs.length) session.backgroundChoices["lang:swap:" + sk] = swLangs;
 }
 }
 if (Object.keys(cleanSlotSwaps).length) nextProvSwaps.slotSwaps = cleanSlotSwaps;

 // Fixed tool & language swaps
 const removedTools = [];
 const removedLanguages = [];
 if (inSwaps?.fixedToolSwaps && typeof inSwaps.fixedToolSwaps === "object") {
 for (const [origTool, sw] of Object.entries(inSwaps.fixedToolSwaps)) {
 const o = String(origTool || "").trim();
 if (!o || !sw || typeof sw.value !== "string" || !sw.value.trim()) continue;
 const isLang = sw.kind === "language";
 const val = isLang ? canonicalizeLanguageName(sw.value) : sw.value.trim();
 if (!val) continue;
 removedTools.push(o);
 session.backgroundChoices[(isLang ? "lang:swap:fixed:" : "tool:swap:fixed:") + normalizeName(o)] = [val];
 }
 }
 if (inSwaps?.fixedLanguageSwaps && typeof inSwaps.fixedLanguageSwaps === "object") {
 for (const [origLang, sw] of Object.entries(inSwaps.fixedLanguageSwaps)) {
 const o = canonicalizeLanguageName(origLang);
 if (!o || !sw || typeof sw.value !== "string" || !sw.value.trim()) continue;
 const isLang = sw.kind === "language";
 const val = isLang ? canonicalizeLanguageName(sw.value) : sw.value.trim();
 if (!val) continue;
 removedLanguages.push(o);
 session.backgroundChoices[(isLang ? "lang:swap:fixed:" : "tool:swap:fixed:") + normalizeName(o)] = [val];
 }
 }
 if (removedTools.length) nextProvSwaps.removedTools = [...new Set(removedTools)];
 if (removedLanguages.length) nextProvSwaps.removedLanguages = [...new Set(removedLanguages)];
 }

 if (Object.keys(nextProvSwaps).length) {
 if (!profile.creationProvenance || typeof profile.creationProvenance !== "object") {
 profile.creationProvenance = { version: 1 };
 }
 profile.creationProvenance.backgroundSwaps = nextProvSwaps;
 } else if (profile.creationProvenance && typeof profile.creationProvenance === "object") {
 delete profile.creationProvenance.backgroundSwaps;
 }

 if (!Array.isArray(session.feats)) session.feats = [];
 const removedFeats = [];
 const shouldReplace = opts.replaceBackgroundFeat !== false && (changedBg || Boolean(opts.newBackgroundFeat));
 if (shouldReplace) {
 const isPrevBgFeat = f => {
 const src = String(f?.source || "");
 return (prevBgName && normalizeName(src) === normalizeName(prevBgName)) || /background/i.test(src);
 };
 const kept = [];
 for (const f of session.feats) {
 if (isPrevBgFeat(f)) removedFeats.push(f.name);
 else kept.push(f);
 }
 session.feats = kept;
 }
 let addedFeat = "";
 const wantFeat = String(opts.newBackgroundFeat || "").trim();
 if (wantFeat) {
 const fRule = featRule(wantFeat);
 if (fRule) {
 const alreadyOwned = !fRule.repeatable && session.feats.some(f => normalizeName(f.name) === normalizeName(fRule.name));
 if (!alreadyOwned) {
 const instId = "feat-" + newID();
 session.feats.push({
 instanceId: instId,
 name: fRule.name,
 source: targetBgName,
 rules: fRule.rules || fRule.description || fRule.summary || "",
 abilityChoice: (Array.isArray(fRule.attributes) && fRule.attributes.length === 1) ? fRule.attributes[0] : "",
 choice: ""
 });
 addedFeat = fRule.name;
 }
 }
 }
 pruneStaleEffects(profile, session);
 if (Number.isFinite(Number(session.hp))) {
 session.hp = Math.min(Number(session.hp), hitPointMaximum(profile, session));
 }
 return {
 ok: true,
 background: targetBgName,
 featureName: profile.backgroundFeature?.name || "",
 choiceSpecs: newSpecs,
 removedChoices,
 removedFeats,
 addedFeat
 };
}
function characterLanguages(profile, session = null) {
 const sp = speciesRecord(profile?.species);
 const heritage = resolveSpeciesHeritageRecord(profile);
 const parts = [];
 const addL = raw => {
 const c = canonicalizeLanguageName(raw);
 if (c && !parts.some(p => p.toLowerCase().includes(c.toLowerCase()))) parts.push(c);
 };
 if (heritage?.parentSpecies) {
 for (const raw of [sp?.language || "Galactic Basic", heritage.parentSpecies.language]) {
 for (const piece of String(raw || "").split(/,|\band\b/i)) {
 const clean = piece.trim();
 if (clean && !/choice|additional|extra|one other|associated with/i.test(clean)) addL(clean);
 }
 }
 } else if (sp?.languagesText) {
 parts.push(sp.languagesText);
 }
 for (const [k, picks] of Object.entries(session?.backgroundChoices || {})) {
 if (k.startsWith("lang:")) (Array.isArray(picks) ? picks : []).forEach(addL);
 }
 (Array.isArray(session?.speciesTraitChoices?.Languages) ? session.speciesTraitChoices.Languages : []).forEach(addL);
 (profile?.customLanguages || []).forEach(addL);
 for (const feat of (session?.feats || [])) {
 const fRule = featRule(feat?.name);
 const fExtra = typeof extraFeatChoiceSpec === "function" ? extraFeatChoiceSpec(fRule, profile, session) : (fRule?.extraChoiceSpec || null);
 if (fExtra?.kind !== "languages") continue;
 (Array.isArray(feat.multiChoice) && feat.multiChoice.length ? feat.multiChoice : (feat.choice ? [feat.choice] : [])).forEach(addL);
 }
 if (typeof resolveProficiencyEffects === "function") {
 const _swBgLangs = new Set((profile?.creationProvenance?.backgroundSwaps?.removedLanguages || []).map(normalizeName));
 for (const lp of resolveProficiencyEffects(profile, session).languages) {
 if (lp.sourceKind === "background" && _swBgLangs.has(normalizeName(lp.target))) continue;
 addL(lp.target);
 }
 }
 return parts.join(", ");
}
const SW5E_LANGUAGE_ALIASES = Object.freeze({
 catherese: "Catharese", gunganese: "Gungan", ithorian: "Ithorese",
 "jawa trade language": "Jawaese", "mon calamarian": "Mon Cal",
 zabrak: "Zabraki", chiss: "Cheunh", weequay: "Sriluurian", rodian: "Rodese"
});
function canonicalizeLanguageName(name) {
 const raw = String(name || "").trim().replace(/[\u2018\u2019]/g, "'");
 if (!raw) return "";
 const key = raw.toLowerCase();
 if (Object.prototype.hasOwnProperty.call(SW5E_LANGUAGE_ALIASES, key)) return SW5E_LANGUAGE_ALIASES[key];
 if (typeof SW5E_LANGUAGE_RULES !== "undefined" && SW5E_LANGUAGE_RULES) {
  for (const k of Object.keys(SW5E_LANGUAGE_RULES)) if (k.toLowerCase() === key) return k;
 }
 return raw;
}
function resolveKnownLanguageSet(profile, session = null, opts = null) {
 const norm = s => canonicalizeLanguageName(s).toLowerCase();
 const isPlaceholder = s => /of your choice|choose|additional|extra|one other|associated with|any language/i.test(String(s || ""));
 const known = new Set();
 const basePool = Array.isArray(opts?.basePool) && opts.basePool.length
 ? opts.basePool
 : [
 ...(typeof SW5E_LANGUAGES !== "undefined" && Array.isArray(SW5E_LANGUAGES) ? SW5E_LANGUAGES : []),
 ...(typeof SW5E_LANGUAGE_RULES !== "undefined" && SW5E_LANGUAGE_RULES ? Object.keys(SW5E_LANGUAGE_RULES) : [])
 ];
 const baseNormSet = new Set(basePool.map(norm).filter(Boolean));
 const scanLanguageProse = rawText => {
 const text = String(rawText || "").trim();
 if (!text) return;
 const concreteLangStr = text
 .replace(/\b(?:either|your\s+choice\s+of)\s+[^,;.]+?\s+or\s+[^,;.]+/gi, "")
 .replace(/\b(?:one|two|three|\d+)\s+(?:additional|extra|other)\s+languages?[^,.;]*/gi, "");
 for (const piece of concreteLangStr.split(/,|\band\b/i)) {
 const clean = piece.trim();
 if (clean && !isPlaceholder(clean)) {
 const nk = norm(clean);
 if (baseNormSet.has(nk)) known.add(nk);
 }
 }
 for (const cand of basePool) {
 const c = String(cand || "").trim();
 if (!c || known.has(norm(c))) continue;
 const rx = new RegExp("\\b" + c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i");
 if (rx.test(concreteLangStr)) known.add(norm(c));
 }
 };
 const addKnown = val => {
 const clean = String(val || "").trim();
 if (!clean) return;
 if (isPlaceholder(clean)) {
 scanLanguageProse(clean);
 return;
 }
 known.add(norm(clean));
 };
 if (profile) {
 if (typeof characterProficiencies === "function") {
 const profs = characterProficiencies(profile, session);
 for (const l of (profs?.languages || [])) {
 addKnown(typeof l === "string" ? l : l?.name);
 }
 }
 const langStr = characterLanguages(profile, session);
 if (langStr) scanLanguageProse(langStr);
 }
 if (session && typeof session === "object") {
 const scanChoiceMap = mapObj => {
 if (!mapObj || typeof mapObj !== "object") return;
 for (const val of Object.values(mapObj)) {
 const arr = Array.isArray(val) ? val : (val ? [val] : []);
 for (const item of arr) {
 const nk = norm(item);
 if (nk && baseNormSet.has(nk)) known.add(nk);
 }
 }
 };
 scanChoiceMap(session.archetypeFeatureChoices);
 scanChoiceMap(session.classOptionChoices);
 }
 const extra = opts?.extraKnown;
 if (extra) {
 const extraList = extra instanceof Map ? [...extra.values()] : (extra instanceof Set || Array.isArray(extra) ? [...extra] : []);
 for (const v of extraList) {
 const raw = typeof v === "string" ? v : v?.name;
 addKnown(raw);
 if (raw && !baseNormSet.has(norm(raw))) scanLanguageProse(raw);
 }
 }
 return known;
}
function resolveSelectableLanguages(profile, session = null, currentPick = null, opts = null) {
 const norm = s => canonicalizeLanguageName(s).toLowerCase();
 const rawPool = Array.isArray(opts?.basePool) && opts.basePool.length
 ? opts.basePool
 : [
 ...(typeof SW5E_LANGUAGES !== "undefined" && Array.isArray(SW5E_LANGUAGES) ? SW5E_LANGUAGES : []),
 ...(opts?.includeRuleLanguages && typeof SW5E_LANGUAGE_RULES !== "undefined" && SW5E_LANGUAGE_RULES
 ? Object.keys(SW5E_LANGUAGE_RULES)
 : [])
 ];
 const seenPool = new Set();
 const basePool = [];
 for (const item of rawPool) {
 const clean = canonicalizeLanguageName(item);
 const nk = norm(clean);
 if (!clean || seenPool.has(nk)) continue;
 seenPool.add(nk);
 basePool.push(clean);
 }
 if (!basePool.length) return [];
 const keepSet = new Set();
 const keepArr = Array.isArray(currentPick) ? currentPick : (currentPick ? [currentPick] : []);
 for (const p of keepArr) {
 const nk = norm(p);
 if (nk) keepSet.add(nk);
 }
 const known = resolveKnownLanguageSet(profile, session, {
 basePool,
 extraKnown: opts?.extraKnown || null
 });
 const out = basePool.filter(lang => {
 const nk = norm(lang);
 return keepSet.has(nk) || !known.has(nk);
 });
 if (opts?.sort) out.sort((a, b) => a.localeCompare(b));
 return out;
}
function resistanceNames(profile, session = null) {
 return defenseProfile(profile, session).resistances;
}
function sizeBreakdown(profile, session = null) {
 const override = String(session?.sizeOverride || "").trim();
 const sp = speciesRecord(profile?.species);
 let baseSize = String(sp?.size || "").trim() || "Medium";
 let sourceLabel = sp?.name ? sp.name : "Default";
 if (profile?.isStatblock && String(profile?.statblock?.size || "").trim()) {
 baseSize = String(profile.statblock.size).trim();
 sourceLabel = "Statblock";
 } else if (sp && hasHalfHumanHeritageSpec(sp)) {
 const hhParent = String(profile?.speciesHalfHumanParent || profile?.choices?.halfHumanParent || "").trim();
 const hh = resolveHalfHumanHeritageSpec(sp, hhParent);
 const explicitHhSize = String(profile?.speciesHalfHumanSize || profile?.choices?.halfHumanSize || "").trim();
 if (explicitHhSize && hh?.sizeOptions?.length) {
 const matched = hh.sizeOptions.find(opt => normalizeName(opt) === normalizeName(explicitHhSize));
 if (matched) { baseSize = matched; sourceLabel = sp.name || "Half-Human Heritage"; }
 } else if (!String(profile?.size || "").trim() && hh?.sizeOptions?.length === 1 && hh.sizeOptions[0]) {
 baseSize = hh.sizeOptions[0];
 sourceLabel = sp.name || "Half-Human Heritage";
 } else if (String(profile?.size || "").trim()) {
 baseSize = String(profile.size).trim();
 sourceLabel = "Profile";
 }
 } else if (String(profile?.size || "").trim()) {
 baseSize = String(profile.size).trim();
 sourceLabel = sp?.name || "Profile";
 }
 const size = override || baseSize;
 const sizeModSources = override ? [{ label: "Manual override", value: override }] : [];
 const terms = [{ label: override ? "Override" : sourceLabel, value: size, raw: true }];
 const formulaSpec = buildFormulaSpec({
 label: "Character Size",
 rule: override ? "Override (replaces " + baseSize + ")" : "Species size",
 terms,
 total: size
 });
 return { size, baseSize, override, sourceLabel, sizeModSources, formulaSpec };
}
function effectiveCharacterSize(profile, session = null) {
 return sizeBreakdown(profile, session).size;
}
const _pNum = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : null; };
function containerCompartments(it) {
 return it && typeof it === "object" ? (itemRule(it.name, it)?.effects || []).filter(e => e?.type === "containerRule").map((e, i) => ({
 pocketIndex: i, kind: e.kind || "bulkStorage", pocketCount: _pNum(e.pocketCount) && Math.floor(e.pocketCount),
 maxItemWeightLb: _pNum(e.maxItemWeightLb), maxItemWeightExclusive: e.maxItemWeightExclusive === true,
 totalCapacityLb: _pNum(e.totalCapacityLb), volumeCuFt: _pNum(e.volumeCuFt),
 allowedCategories: Array.isArray(e.allowedCategories) ? e.allowedCategories.slice() : null,
 ammoFamily: typeof e.ammoFamily === "string" ? e.ammoFamily.trim() : "",
 ammoCount: _pNum(e.ammoCount) && Math.floor(e.ammoCount),
 alternateAmmo: Array.isArray(e.alternateAmmo) ? e.alternateAmmo.filter(a => a?.ammoFamily) : [],
 hiddenInvestigationDc: Number.isFinite(Number(e.hiddenInvestigationDc)) ? Number(e.hiddenInvestigationDc) : null,
 requiresEquipped: e.requiresEquipped === true, note: typeof e.note === "string" ? e.note : "", rule: e
 })) : [];
}
const _cActive = (c, m) => Boolean(c && c.stored !== true && (c.quantity === undefined || !Number.isFinite(Number(c.quantity)) || Number(c.quantity) > 0) && (!m?.requiresEquipped || (c.equipped === true && !(c.equippedQty != null && Number(c.equippedQty) <= 0))));
function activeContainers(s) {
 const o = [];
 for (const item of s?.equipped || []) {
 if (!item || typeof item !== "object" || item.stored === true) continue;
 const comps = containerCompartments(item).filter(c => _cActive(item, c));
 if (comps.length) o.push({ item, containerId: item.id || "", name: item.name || "", compartments: comps });
 }
 return o;
}
function _cUnitWt(it) {
 const r = itemRule(it?.name, it); let w = Number(r?.weight) || 0;
 if (r?.properties) for (const p of r.properties) for (const e of propertyRule(p, r.armor === "Shield" ? "Shield" : r.category)?.effects || []) if (e.type === "weightMultiplier" && e.target === "selfItem" && Number.isFinite(e.multiplier)) w *= e.multiplier;
 return w;
}
const _cKey=v=>String(v||"").toLowerCase().replace(/[^a-z0-9]/g,"");
function _cAmmo(m,it,r){
 if(!m?.ammoFamily)return{matched:false,family:"",slotCost:0,maxCount:null,isAlternate:false};
 const wp=(r?.effects||[]).find(e=>e.type==="weaponRule"&&(e.kind==="standardAmmo"||e.kind==="specializedAmmo"))?.params;
 const na=_cKey(wp?.ammoFamily||wp?.ammoType||""),nt=_cKey(r?.name||it?.name||""),hit=f=>{const nf=_cKey(f);return Boolean(nf&&(na?na===nf:nt===nf));};
 if(hit(m.ammoFamily))return{matched:true,family:m.ammoFamily,slotCost:1,maxCount:m.ammoCount,isAlternate:false};
 for(const a of m.alternateAmmo)if(hit(a.ammoFamily))return{matched:true,family:a.ammoFamily,slotCost:_pNum(a.slotCost)||1,maxCount:_pNum(a.maxCount)&&Math.floor(a.maxCount),isAlternate:true};
 return{matched:false,family:"",slotCost:0,maxCount:null,isAlternate:false};
}
function _cWalk(it,byId,fn){
 const seen=new Set(it?.id?[it.id]:[]);
 for(let cur=typeof it?.containerId==="string"?it.containerId.trim():"";cur;){
  if(seen.has(cur))return fn(null,true);seen.add(cur);const p=byId.get(cur);
  if(!p)return fn(null,false);if(fn(p,false))return true;
  cur=typeof p.containerId==="string"?p.containerId.trim():"";
 }
 return false;
}
const _cById=s=>new Map((s?.equipped||[]).filter(i=>i?.id).map(i=>[i.id,i]));
const _isStoredDeep=(it,m)=>!it||it.stored===true||_cWalk(it,m,p=>p?.stored===true);
function _cSubWt(it,s,ex="",sn=null){
 if(!it||typeof it!=="object"||it.stored===true||(ex&&it.id===ex))return 0;
 let w=_cUnitWt(it)*Math.max(1,Number(it.quantity)||1);const id=it.id||"";
 if(id){const v=sn||new Set();if(v.has(id))return w;v.add(id);for(const c of s?.equipped||[])if(c&&c.containerId===id&&c.stored!==true)w+=_cSubWt(c,s,ex,v);}
 return w;
}
function _cCompOcc(cItem,m,s,ex=""){
 const cid=cItem?.id||"",ch=[],fc={},pu=m.kind!=="ammoSlot";let up=0,ua=0,uw=0;
 for(const it of s?.equipped||[]){
  if(!it||typeof it!=="object"||it.stored===true||(ex&&it.id===ex)||it.containerId!==cid||(Number.isInteger(it.pocketIndex)&&it.pocketIndex>=0?it.pocketIndex:0)!==m.pocketIndex)continue;
  const q=Math.max(1,Number(it.quantity)||1);ch.push(it);up+=pu?q:1;uw+=_cSubWt(it,s,ex);
  if(m.ammoFamily){const a=_cAmmo(m,it,itemRule(it.name,it));if(a.matched){ua+=a.slotCost*q;const k=normalizeName(a.family);fc[k]=(fc[k]||0)+q;}}
 }
 return{pocketIndex:m.pocketIndex,kind:m.kind,usedPockets:up,maxPockets:m.pocketCount,usedAmmoSlots:ua,maxAmmoSlots:m.ammoCount,usedWeightLb:Math.round(uw*1000)/1000,maxWeightLb:m.totalCapacityLb,familyCounts:fc,children:ch};
}
function containerOccupancy(cItem,s,pIdx=null){
 const comps=containerCompartments(cItem),sm=(pIdx!=null?comps.filter(c=>c.pocketIndex===pIdx):comps).map(c=>_cCompOcc(cItem,c,s)),ch=[];
 let up=0,mp=null,ua=0,ma=null,uw=0,mw=null;
 for(const x of sm){up+=x.usedPockets;ua+=x.usedAmmoSlots;uw+=x.usedWeightLb;ch.push(...x.children);if(x.maxPockets!==null)mp=(mp||0)+x.maxPockets;if(x.maxAmmoSlots!==null)ma=(ma||0)+x.maxAmmoSlots;if(x.maxWeightLb!==null)mw=(mw||0)+x.maxWeightLb;}
 return{usedPockets:up,maxPockets:mp,usedAmmoSlots:ua,maxAmmoSlots:ma,usedWeightLb:Math.round(uw*1000)/1000,maxWeightLb:mw,children:ch,compartments:sm};
}
function _cFit(it,r,cItem,m,s){
 const no=reason=>({ok:false,reason,pocketIndex:m.pocketIndex,compartment:m});
 if(!_cActive(cItem,m))return no("Container must be equipped");
 if(m.allowedCategories?.length&&!m.allowedCategories.includes(r?.category||""))return no("Requires "+m.allowedCategories.join(", "));
 const q=Math.max(1,Number(it.quantity)||1),occ=_cCompOcc(cItem,m,s,it.id||"");
 if(m.ammoFamily){
  const a=_cAmmo(m,it,r);
  if(!a.matched)return no("Only accepts "+m.ammoFamily);
  if(a.maxCount!==null&&(occ.familyCounts[normalizeName(a.family)]||0)+q>a.maxCount)return no("Exceeds max "+a.maxCount);
  if(m.ammoCount!==null&&occ.usedAmmoSlots+a.slotCost*q>m.ammoCount)return no("Exceeds ammo capacity");
 }
 const uw=_cUnitWt(it),subW=_cSubWt(it,s),ew=uw+Math.max(0,subW-uw*q);
 if(m.maxItemWeightLb!==null&&(m.maxItemWeightExclusive?!(ew<m.maxItemWeightLb):ew>m.maxItemWeightLb+1e-9))return no("Exceeds item weight cap");
 const pn=m.kind==="ammoSlot"&&m.ammoFamily?0:q;
 if(m.pocketCount!==null&&pn>0&&occ.usedPockets+pn>m.pocketCount)return no("No free pockets");
 if(m.totalCapacityLb!==null&&occ.usedWeightLb+subW>m.totalCapacityLb+1e-9)return no("Exceeds weight capacity");
 return{ok:true,reason:"",pocketIndex:m.pocketIndex,compartment:m};
}
function canPlaceItemInContainer(it, cItem, s, pIdx = null) {
 const no = reason => ({ ok: false, reason, pocketIndex: null, compartment: null });
 if (!it || typeof it !== "object" || !cItem || typeof cItem !== "object") return no("Invalid item");
 if (it.stored === true) return no("Item is stored");
 if (cItem.stored === true) return no("Container is stored");
 if (it.id && cItem.id && (it.id === cItem.id || _cWalk({ id: it.id, containerId: cItem.id }, _cById(s), (p, cyc) => cyc || p?.id === it.id))) return no("Cycle");
 const comps = containerCompartments(cItem); if (!comps.length) return no("Not a container");
 const r = itemRule(it.name, it);
 if (pIdx != null) return Number.isInteger(pIdx) && pIdx >= 0 && pIdx < comps.length ? _cFit(it, r, cItem, comps[pIdx], s) : no("Bad pocket");
 let err = null; for (const m of comps) { const res = _cFit(it, r, cItem, m, s); if (res.ok) return res; err ||= res; } return err;
}
function assignItemToContainer(s, itId, cId, pIdx = null) {
 const l = s?.equipped || [], it = l.find(e => e?.id === itId), c = l.find(e => e?.id === cId);
 if (!it || !c) return { ok: false, reason: "Not found", pocketIndex: null };
 const res = canPlaceItemInContainer(it, c, s, pIdx);
 if (res.ok) { it.containerId = c.id; it.pocketIndex = res.pocketIndex; it.stored = false; }
 return res;
}
function unassignItemFromContainer(s, itId) {
 const it = (s?.equipped || []).find(e => e?.id === itId); if (!it) return false;
 const had = it.containerId !== undefined || it.pocketIndex !== undefined;
 delete it.containerId; delete it.pocketIndex; return had;
}
function carryingStats(profile, session) {
 const scores = effectiveScores(profile, session);
 const traits = characterTraits(profile, session);
 const defCarry = resolveDefenseEffects(profile, session);
 let mult = traits.carryingMultiplier || 1;
 const defCarryMult = (defCarry && defCarry.carryMultiplier && defCarry.carryMultiplier !== 1) ? defCarry.carryMultiplier : 1;
 const effCarry = session ? (activeEffectModifiers(profile, session).carryingMultiplier || 1) : 1;
 const effSize = effectiveCharacterSize(profile, session);
 const sizeMult = effSize === "Tiny" ? 0.5 : effSize === "Large" ? 2 : effSize === "Huge" ? 4 : effSize === "Gargantuan" ? 8 : 1;
 let totalMult = mult * sizeMult;
 if (defCarryMult === 2 && totalMult === 2) totalMult = 3;
 else totalMult *= defCarryMult;
 if (effCarry > 1) totalMult *= effCarry;
 const encumberedAt = Math.floor(scores.Strength * 5 * totalMult);
 const heavilyEncumberedAt = Math.floor(scores.Strength * 10 * totalMult);
 const capacity = Math.floor(scores.Strength * 15 * totalMult);
 const maxLoad = capacity * 2;
 const mode = normalizeEncumbranceMode(session?.encumbranceMode);
 const lightExemptRules = (defCarry?.weightMultipliers || []).filter(wm => wm.target === "lightItems" && Number.isFinite(wm.maxItemWeight) && wm.maxItemWeight > 0 && Number.isFinite(wm.maxCount) && wm.maxCount > 0);
 const itemsById = _cById(session);
 const carriedRows = [];
 let carriedRaw = 0;
 for (const item of session?.equipped || []) {
 if (_isStoredDeep(item, itemsById)) continue;
 const rule = itemRule(item.name, item);
 let weight = Number(rule?.weight) || 0;
 let selfItemMultApplied = false;
 if (rule?.properties) {
 const catHint = rule.armor === "Shield" ? "Shield" : rule.category;
 for (const p of rule.properties) {
 const pr = propertyRule(p, catHint);
 for (const ef of pr?.effects || []) {
 if (ef.type === "weightMultiplier" && ef.target === "selfItem" && Number.isFinite(ef.multiplier)) {
 weight *= ef.multiplier;
 selfItemMultApplied = true;
 }
 }
 }
 }
 if (defCarry) {
 for (const wm of defCarry.weightMultipliers) {
 if (wm.target === "lightItems") continue;
 if (wm.target === "selfItem" && selfItemMultApplied) continue;
 const match = wm.target === "all"
 || (wm.target === "selfItem" && normalizeName(wm.itemName) === normalizeName(item.name))
 || (wm.target === "armor" && rule?.category === "Armor")
 || (wm.target === "shield" && rule?.armor === "Shield");
 if (match) weight *= wm.multiplier;
 }
 }
 const qty = Math.max(1, Number(item.quantity) || 1);
 carriedRaw += weight * qty;
 carriedRows.push({ item, unitWeight: weight, qty });
 }
 let exemptWeight = 0;
 let exemptCount = 0;
 const exemptSources = [];
 if (lightExemptRules.length && carriedRows.length) {
 const remainingUnits = carriedRows.map(r => ({ ...r, remaining: r.qty }));
 for (const wm of lightExemptRules) {
 const eligible = remainingUnits
 .filter(u => {
 if (u.remaining <= 0 || !(u.unitWeight > 0 && u.unitWeight <= wm.maxItemWeight)) return false;
 if (wm.itemId && u.item.id && wm.itemId === u.item.id) return false;
 if (!wm.itemId && wm.itemName && normalizeName(wm.itemName) === normalizeName(u.item.name)) return false;
 return true;
 })
 .sort((a, b) => {
 const aIn = wm.itemId && a.item.containerId === wm.itemId ? 1 : 0;
 const bIn = wm.itemId && b.item.containerId === wm.itemId ? 1 : 0;
 if (aIn !== bIn) return bIn - aIn;
 return b.unitWeight - a.unitWeight;
 });
 let slotsLeft = Math.floor(wm.maxCount);
 let ruleSaved = 0;
 let ruleCount = 0;
 for (const u of eligible) {
 if (slotsLeft <= 0) break;
 const take = Math.min(u.remaining, slotsLeft);
 if (take <= 0) continue;
 u.remaining -= take;
 slotsLeft -= take;
 ruleSaved += u.unitWeight * (1 - wm.multiplier) * take;
 ruleCount += take;
 }
 if (ruleCount > 0) {
 exemptWeight += ruleSaved;
 exemptCount += ruleCount;
 exemptSources.push({ label: wm.source || "Item", count: ruleCount, saved: Math.round(ruleSaved * 10) / 10, sourceObj: wm.sourceObj || null });
 }
 }
 }
 const carried = Math.max(0, carriedRaw - exemptWeight);
 const rounded = Math.round(carried * 10) / 10;
 const roundedExempt = Math.round(exemptWeight * 10) / 10;
 const overloaded = rounded > maxLoad;
 const overCapacity = !overloaded && rounded > capacity;
 const heavilyEncumbered = mode === "variant" && !overloaded && !overCapacity && rounded > heavilyEncumberedAt;
 const encumbered = mode === "variant"
 ? (!overloaded && !overCapacity && !heavilyEncumbered && rounded > encumberedAt)
 : overCapacity;
 const strScore = scores.Strength ?? 10;
 const carryTerms = [{ label: "Strength", value: strScore }, { label: "Base factor", value: 15, op: "×" }];
 if (totalMult !== 1) carryTerms.push({ label: "Size / feature multiplier", value: +totalMult.toFixed(2), op: "×" });
 const formulaSpec = buildFormulaSpec({
 label: "Carrying Capacity",
 rule: mode === "variant"
 ? "Strength × 15 × Size/Feature Multiplier (Variant: ×5 Encumbered · ×10 Heavy · ×30 Max Load)"
 : "Strength × 15 × Size/Feature Multiplier (Max Load ×30)",
 terms: carryTerms,
 total: capacity + " lb"
 });
 return {
 mode,
 carried: rounded,
 exemptWeight: roundedExempt,
 exemptCount,
 exemptSources,
 encumberedAt,
 heavilyEncumberedAt,
 capacity,
 maxLoad,
 encumbered,
 heavilyEncumbered,
 overCapacity,
 overloaded,
 hasDisadvantage: overloaded || overCapacity || heavilyEncumbered,
 formulaSpec
 };
}
function isWeaponProficient(profile, session, rule) {
 if (!rule) return false;
 if (rule._conjuredProficient) return true;
 const {weaponProficiencies, weaponChecks} = characterTraits(profile, session);
 const cls = rule.proficiencyClassification || rule.classification;
 if (weaponProficiencies.has(cls) || weaponProficiencies.has(normalizeName(rule.name))) return true;
 return weaponChecks.some(fn => fn(rule));
}
function monkMartialArtsActive(profile, session, traits = null) {
 const t = traits || characterTraits(profile, session);
 if (!t.isMonk) return false;
 const eqArm = session ? equippedRule(session, "armor") : null;
 const eqSh = session ? equippedUnanchoredShield(session) : null;
 if (eqSh) return false;
 if (eqArm && !(t.monkArmorAllowed && (t.monkArmorAllowedTiers?.size ? t.monkArmorAllowedTiers.has(eqArm.armor) : (eqArm.armor === "Light" || eqArm.armor === "Medium")))) return false;
 return true;
}
function isUnarmedBonusAttackEligible(profile, session, traits = null) {
 const eqSh = session ? equippedUnanchoredShield(session) : null;
 if (eqSh) return false;
 if (monkMartialArtsActive(profile, session, traits)) return true;
 const eqArm = session ? equippedRule(session, "armor") : null;
 return !eqArm;
}
function matchesTurnConditionWeaponScope(weaponInfo, scope) {
 const s = String(scope || "any").trim().toLowerCase();
 if (!s || s === "any") return true;
 if (!weaponInfo || typeof weaponInfo !== "object") return false;
 if (s === "unarmed") return Boolean(weaponInfo.isUnarmed || weaponInfo.unarmed);
 if (s === "thrown") {
  if (weaponInfo.isThrown || weaponInfo.thrown) return true;
  return Boolean(Array.isArray(weaponInfo.properties) && weaponPropertyProfile(weaponInfo.properties)?.thrown);
 }
 if (s === "ranged") return Boolean(weaponInfo.isRanged || weaponInfo.ranged || String(weaponInfo.kind || "").toLowerCase() === "ranged");
 if (s === "melee") {
  if (weaponInfo.isMelee || weaponInfo.melee || weaponInfo.isUnarmed || weaponInfo.unarmed || String(weaponInfo.kind || "").toLowerCase() === "melee") return true;
  const hasWeaponSignal = Boolean(weaponInfo.name || weaponInfo.weaponName || weaponInfo.id || weaponInfo.kind || weaponInfo.category || weaponInfo.weaponType || Array.isArray(weaponInfo.properties) || weaponInfo.isRanged !== undefined || weaponInfo.ranged !== undefined);
  return hasWeaponSignal && !weaponInfo.isRanged && !weaponInfo.ranged && String(weaponInfo.kind || "").toLowerCase() !== "ranged";
 }
 return false;
}
function isUnconditionalUnlimitedExtraDiceMod(am) {
 if (!am || !am.extraDice) return false;
 if (am.condition || am.conditionKind) return false;
 if (am.firstTurnOnly || am.firstRoundOnly || am.requiresNotSurprised || am.outOfCombatOnly) return false;
 const cadenceKey = am.cadence || (am.oncePerTurn ? "oncePerTurn" : (am.oncePerRound ? "oncePerRound" : ""));
 const isLimitedCadence = Boolean(am.oncePerRound || am.oncePerTurn || (cadenceKey && cadenceKey !== "unlimited"));
 return !isLimitedCadence;
}
function parseHeadlineExtraDiceMod(am, fmtFn) {
 if (!isUnconditionalUnlimitedExtraDiceMod(am)) return null;
 const ed = typeof fmtFn === "function" ? fmtFn(am.extraDice) : String(am.extraDice || "").trim();
 if (!ed) return null;
 let parsed = null;
 try {
 parsed = parseDiceFormula(ed, { allowSuffix: true });
 } catch {
 return null;
 }
 if (!parsed || !(parsed.count > 0) || !(parsed.die > 0)) return null;
 const rawDt = am.damageType != null ? String(am.damageType).trim() : "";
 const rawDtLow = rawDt.toLowerCase();
 const isWeaponType = !rawDtLow || rawDtLow === "weapon";
 const isUnresolvedChoice = rawDtLow === "$choice";
 const suffixLow = parsed.suffix ? String(parsed.suffix).trim().toLowerCase() : "";
 const damageType = isWeaponType
 ? (suffixLow || "")
 : (isUnresolvedChoice ? "" : rawDtLow);
 return {
 count: parsed.count,
 die: parsed.die,
 bonus: parsed.bonus || 0,
 damageType,
 isWeaponType: isWeaponType && !suffixLow,
 doublesOnCrit: am.doublesOnCrit !== false,
 label: am.label || am.sourceName || "Feature",
 sourceName: am.sourceName || am.label || "Feature",
 source: am.source || (am.sourceName ? { name: am.sourceName } : null)
 };
}
function applyHeadlineExtraDice(baseDice, baseDie, baseDamageType, extraEntries, damageBreakdown) {
 let dice = Number(baseDice) || 0;
 const die = Number(baseDie) || 0;
 const baseTypeLow = String(baseDamageType || "").trim().toLowerCase();
 let extraBonus = 0;
 const headlineExtraDice = [];
 for (const m of (extraEntries || [])) {
 if (!m || !(m.count > 0) || !(m.die > 0)) continue;
 if (m.bonus) extraBonus += m.bonus;
 const mType = m.isWeaponType ? baseTypeLow : String(m.damageType || "").trim().toLowerCase();
 const canMergeIntoBase = Boolean(dice > 0 && die > 0 && m.die === die && mType === baseTypeLow && m.doublesOnCrit !== false);
 if (canMergeIntoBase) {
 dice += m.count;
 } else {
 headlineExtraDice.push({
 count: m.count,
 die: m.die,
 damageType: mType,
 doublesOnCrit: m.doublesOnCrit !== false,
 label: m.label,
 ...(m.source ? { source: m.source } : {})
 });
 }
 if (Array.isArray(damageBreakdown)) {
 damageBreakdown.push({
 label: m.label,
 dice: m.count + "d" + m.die,
 count: m.count,
 die: m.die,
 damageType: mType,
 isWeaponType: Boolean(m.isWeaponType),
 mergedIntoHeadline: canMergeIntoBase,
 doublesOnCrit: m.doublesOnCrit !== false,
 ...(m.source ? { source: m.source } : {})
 });
 }
 }
 return { dice, extraBonus, headlineExtraDice };
}
function isHeadlineAttackBonusDieMod(am) {
 if (!am || !am.attackBonusDie) return false;
 const ck = am.cadence || (am.oncePerTurn ? "oncePerTurn" : (am.oncePerRound ? "oncePerRound" : ""));
 if (am.oncePerRound || am.oncePerTurn || (ck && ck !== "unlimited")) return false;
 if (am.conditionKind || am.requiresRangersQuarryTarget || am.requiresTargetCondition || am.targetCondition) return false;
 return !(am.condition && am.source?.kind !== "activePower" && am.source?.kind !== "activeEffect");
}
function parseHeadlineAttackBonusDieMod(am, fmtFn) {
 if (!isHeadlineAttackBonusDieMod(am)) return null;
 const raw = (typeof fmtFn === "function" ? fmtFn(am.attackBonusDie) : String(am.attackBonusDie || "")).trim();
 const m = raw.replace(/^[+\-\u2212]\s*/, "").match(/^(\d*)d(\d+)$/i);
 if (!m) return null;
 const count = Math.max(1, Number(m[1]) || 1), dieSize = Number(m[2]);
 if (!(dieSize > 0)) return null;
 const die = count + "d" + dieSize, isNeg = raw.startsWith("-") || raw.startsWith("\u2212");
 const src = am.source || (am.sourceName ? { name: am.sourceName } : null);
 return { die, dice: die, count, dieSize, sign: isNeg ? "-" : "+", signed: (isNeg ? "\u2212" : "+") + die, label: am.label || am.sourceName || "Effect", sourceName: am.sourceName || am.label || "Effect", ...(src ? { source: src } : {}) };
}
function applyHeadlineAttackBonusDice(entries, attackBreakdown) {
 const out = [];
 for (const e of (entries || [])) {
 if (!e || !(e.count > 0) || !(e.dieSize > 0)) continue;
 out.push({ ...e });
 if (Array.isArray(attackBreakdown)) attackBreakdown.push({ label: e.label, die: e.die, dice: e.die, count: e.count, dieSize: e.dieSize, sign: e.sign, signed: e.signed, ...(e.source ? { source: e.source } : {}) });
 }
 return out;
}
function formatToHitDisplay(toHit, attackBonusDice) {
 const flatNum = Number.isFinite(Number(toHit)) ? Math.trunc(Number(toHit)) : 0;
 const base = signed(flatNum);
 if (!Array.isArray(attackBonusDice) || !attackBonusDice.length) return base;
 const list = [];
 const buckets = new Map();
 for (let i = 0; i < attackBonusDice.length; i++) {
 const r = attackBonusDice[i];
 if (!r) continue;
 const s = String(typeof r === "object" ? (r.die || r.dice || "") : r).trim();
 if (!s) continue;
 const neg = (typeof r === "object" && (r.sign === "-" || r.sign === "\u2212")) || s[0] === "-" || s[0] === "\u2212";
 const d = s.replace(/^[+\u2212-]\s*/, "").trim();
 if (!d) continue;
 const m = d.match(/^(\d*)d(\d+)$/i);
 if (m) {
 const c = m[1] ? Number(m[1]) : 1;
 const sz = Number(m[2]);
 if (!(c > 0) || !(sz > 0)) continue;
 const key = (neg ? "-" : "+") + "|" + sz;
 if (buckets.has(key)) {
 const b = buckets.get(key);
 b.c += c;
 b.d = b.c + "d" + b.sz;
 } else {
 const entry = { d: c + "d" + sz, neg, c, sz, i };
 buckets.set(key, entry);
 list.push(entry);
 }
 } else {
 list.push({ d, neg, c: 0, sz: 0, i });
 }
 }
 if (!list.length) return base;
 list.sort((a, b) => (a.neg - b.neg) || (b.sz - a.sz) || (b.c - a.c) || (a.i - b.i));
 const diceStr = list.map((e, idx) => (idx === 0 ? (e.neg ? "\u2212" : "+") : (e.neg ? " \u2212 " : " + ")) + e.d).join("");
 if (flatNum === 0) return diceStr;
 return diceStr + (flatNum > 0 ? (" + " + flatNum) : (" \u2212 " + Math.abs(flatNum)));
}
function computeStatblockAttackStats(item, profile, session, opts = {}) {
 const a = item?.attack;
 if (!a || typeof a !== "object") return null;
 const kindLow = String(a.kind || "").toLowerCase();
 const isPower = kindLow.includes("force") || kindLow.includes("tech") || kindLow.includes("power");
 const isMelee = kindLow.includes("melee") || (Boolean(a.reach) && !kindLow.includes("ranged"));
 const isRanged = kindLow.includes("ranged") || (Boolean(a.range) && !a.reach);
 const isWeapon = !isPower;
 const interp = typeof opts.interpFn === "function"
 ? (v => opts.interpFn(v, profile, session))
 : (v => (interpolateRuleTokens(String(v || ""), profile, session)));
 let attackBonus = 0;
 let damageBonus = 0;
 const extraDice = [];
 const rawAttackBonusDice = [];
 let critMin = 20;
 let brutalDice = 0;
 const brutalDiceSources = [];
 const autoCritConditions = [];
 const rerollRules = [];
 const modifiers = [];
 const attackBreakdown = [];
 const damageBreakdown = [];
 if (opts.combatEffects || (profile)) {
 try {
 const ce = opts.combatEffects || resolveCombatEffects(profile, session);
 const matchSc = sc => { const s = String(sc || "all").toLowerCase(); return s === "all" || (s === "melee" && isMelee) || (s === "ranged" && isRanged) || (s === "weapon" && isWeapon) || (s === "power" && isPower); };
 for (const m of (ce.attackDamageMods || [])) {
 if (!matchSc(m.scope)) continue;
 if (m.attackBonusDie) {
 const parsedDie = parseHeadlineAttackBonusDieMod(m, interp);
 if (parsedDie) {
 rawAttackBonusDice.push(parsedDie);
 modifiers.push(`${parsedDie.signed} to hit (${parsedDie.sourceName || "Effect"})`);
 }
 }
 const cadenceKey = m.cadence || (m.oncePerTurn ? "oncePerTurn" : (m.oncePerRound ? "oncePerRound" : ""));
 const isLimitedCadence = Boolean(m.oncePerRound || m.oncePerTurn || (cadenceKey && cadenceKey !== "unlimited"));
 if (m.condition || m.conditionKind || isLimitedCadence) continue;
 if (Number.isFinite(m.attackBonus) && m.attackBonus !== 0) {
 attackBonus += m.attackBonus;
 attackBreakdown.push({ label: m.sourceName || "Effect", value: m.attackBonus, ...(m.source ? { source: m.source } : {}) });
 modifiers.push(`${signed(m.attackBonus)} to hit (${m.sourceName || "Effect"})`);
 }
 if (Number.isFinite(m.damageBonus) && m.damageBonus !== 0) {
 damageBonus += m.damageBonus;
 damageBreakdown.push({ label: m.sourceName || "Effect", value: m.damageBonus, ...(m.source ? { source: m.source } : {}) });
 modifiers.push(`${signed(m.damageBonus)} damage (${m.sourceName || "Effect"})`);
 }
 if (m.extraDice) {
 const cleanDt = m.damageType && String(m.damageType).trim().toLowerCase() !== "weapon" ? String(m.damageType).trim() : "";
 extraDice.push({ dice: String(m.extraDice), damageType: cleanDt, source: m.sourceName || "Effect", ...(m.source ? { sourceObj: m.source } : {}) });
 modifiers.push(`+${m.extraDice}${cleanDt ? " " + cleanDt : ""} (${m.sourceName || "Effect"})`);
 }
 }
 for (const cm of (ce.critMods || [])) {
 if (!matchSc(cm.scope)) continue;
 if (Number.isFinite(cm.critMin) && cm.critMin >= 16 && cm.critMin < critMin) {
 critMin = Math.max(16, cm.critMin);
 modifiers.push(`Crit ${critMin}\u201320 (${cm.sourceName || "Effect"})`);
 }
 if (Number.isFinite(cm.brutalDice) && cm.brutalDice > 0) {
 const bDice = Math.trunc(cm.brutalDice);
 brutalDice += bDice;
 brutalDiceSources.push({ label: cm.sourceName || "Effect", brutalDice: bDice, ...(cm.source ? { source: cm.source } : {}) });
 modifiers.push(`+${bDice} brutal crit ${bDice === 1 ? "die" : "dice"} (${cm.sourceName || "Effect"})`);
 }
 const ck = cm.autoCritCondition ? String(cm.autoCritCondition).trim() : "";
 if (ck && !autoCritConditions.some(x => x.condition === ck)) {
 autoCritConditions.push({ condition: ck, label: cm.sourceName || "Effect", ...(cm.source ? { source: cm.source } : {}) });
 modifiers.push(`Auto-crit vs. ${ck} (${cm.sourceName || "Effect"})`);
 }
 }
 for (const rr of (ce.rerollRules || [])) {
 if (!rr || typeof rr !== "object") continue;
 const rSc = String(rr.scope || "").toLowerCase();
 if (rSc !== "damage" && rSc !== "attack" && rSc !== "d20" && rSc !== "weapondamage") continue;
 const label = formatRerollRuleLabel(rr);
 rerollRules.push({ ...rr, label, ...(rr.source ? { source: rr.source } : {}) });
 modifiers.push(`${label} (${rr.sourceName || "Effect"})`);
 }
 } catch {}
 }
 let weaponRiders = [];
 let weaponRidersByPhase = { preAttack: [], onHit: [], onCrit: [], onMiss: [], onKill: [], onTradeoff: [] };
 if (isWeapon && profile) {
 try {
 const synthWeaponDesc = {
 name: String(item?.name || ""),
 isMelee,
 isRanged,
 isUnarmed: Boolean(a.isUnarmed || /unarmed/i.test(String(item?.name || ""))),
 isFinesse: Boolean(a.finesse),
 isThrown: Boolean(a.thrown),
 isHeavy: Boolean(a.heavy),
 ability: String(a.ability || "")
 };
 const rOut = resolveWeaponAttackRiders(profile, session, synthWeaponDesc, { hideUnavailable: false });
 if (rOut && Array.isArray(rOut.all)) {
 weaponRiders = rOut.all;
 const _rb = bucketWeaponAttackRiders(rOut);
 weaponRidersByPhase = {
 preAttack: [..._rb.preAttack, ..._rb.replaceAttack],
 onHit: _rb.onHit,
 onCrit: _rb.onCrit,
 onMiss: _rb.onMiss,
 onKill: _rb.onKill,
 onTradeoff: _rb.onTradeoff
 };
 }
 } catch {}
 }
 const baseToHit = Number.isFinite(Number(a.toHit)) ? Number(a.toHit) : null;
 const toHit = baseToHit !== null ? baseToHit + attackBonus : null;
 const attackBonusDice = applyHeadlineAttackBonusDice(rawAttackBonusDice, attackBreakdown);
 const toHitDisplay = toHit !== null ? formatToHitDisplay(toHit, attackBonusDice) : "";
 return {
 baseToHit,
 toHit,
 toHitDisplay,
 attackBonus,
 attackBonusDice,
 damageBonus,
 extraDice,
 critMin,
 brutalDice,
 brutalDiceSources,
 autoCritConditions,
 rerollRules,
 weaponRiders,
 weaponRidersByPhase,
 modifiers,
 attackBreakdown,
 damageBreakdown
 };
}
function unarmedWeaponStats(profile, raging, session = null) {
 const scores = effectiveScores(profile, session);
 const traits = characterTraits(profile, session);
 const maActive = monkMartialArtsActive(profile, session, traits);
 const c = session ? conditionState(session, profile) : null;
 const modOf = ab => c ? effectiveModifier(profile, session, ab, c) : modifier(scores[ab]);
 const sp = speciesRecord(profile?.species);
 const spUnarmed = sp?.unarmed || null;
 const uCEffPre = resolveCombatEffects(profile, session);
 const effUnarmedFinesse = Boolean((uCEffPre?.weaponRules || []).some(wr => (wr.kind === "unarmedDie" || wr.kind === "naturalWeapon") && wr.params?.finesse));
 const unarmedFinesse = Boolean(maActive || traits.classOptUnarmedFinesse || spUnarmed?.finesse || effUnarmedFinesse);
 const uHasFocusedRage = Boolean(uCEffPre?.weaponRules?.some(wr => wr.kind === "focusedRage"));
 const useDex = unarmedFinesse && modOf("Dexterity") > modOf("Strength") && (!raging || uHasFocusedRage);
 let ability = useDex ? "Dexterity" : "Strength";
 let vowSpiritApplied = false;
 if (traits.monkUsesForceMod) {
 const bestF = modOf("Wisdom") >= modOf("Charisma") ? "Wisdom" : "Charisma";
 if (modOf(bestF) > modOf(ability)) {
 ability = bestF;
 vowSpiritApplied = true;
 }
 }
 const uNimanWr = (uCEffPre?.weaponRules || []).find(wr => matchesNimanForceMeleeRule(wr, { unarmed: true })) || null;
 const effModsU = session ? activeEffectModifiers(profile, session) : {};
 let nimanUnarmedApplied = false;
 if (uNimanWr || effModsU.nimanForceMelee) {
 const bestF = modOf("Wisdom") >= modOf("Charisma") ? "Wisdom" : "Charisma";
 if (modOf(bestF) > modOf(ability)) {
 ability = bestF;
 nimanUnarmedApplied = true;
 vowSpiritApplied = false;
 }
 }
 const effUnarmedCaRule = (uCEffPre?.weaponRules || []).find(wr => (wr.kind === "unarmedDie" || wr.kind === "naturalWeapon") && wr.params?.useCaAbility);
 let unarmedCaApplied = false;
 if (effUnarmedCaRule) {
 const caAb = scholarCriticalAnalysisAbility(profile, session);
 if (modOf(caAb) > modOf(ability)) {
 ability = caAb;
 unarmedCaApplied = true;
 nimanUnarmedApplied = false;
 vowSpiritApplied = false;
 }
 }
 const uAbSrc = unarmedCaApplied
 ? { source: effUnarmedCaRule.sourceObj || (effUnarmedCaRule.source && typeof effUnarmedCaRule.source === "object" ? effUnarmedCaRule.source : { kind: "classOption", name: effUnarmedCaRule.source || "Unarmed Strike" }) }
 : (nimanUnarmedApplied
 ? { source: uNimanWr?.source || { kind: "lightsaberForm", name: "Niman Form" } }
 : (vowSpiritApplied
 ? { source: { kind: "classOption", name: "Vow of Spirit" } }
 : ((maActive && useDex && !traits.classOptUnarmedFinesse && !spUnarmed?.finesse)
 ? { source: { kind: "classFeature", name: "Martial Arts", className: "Monk" } }
 : {})));
 const uDefTraits = (session) ? resolveDefenseEffects(profile, session).combatTraits : [];
 const uHasPuny = uDefTraits.some(ct => ct.kind === "puny");
 const uHasFragile = uDefTraits.some(ct => ct.kind === "fragile");
 let abMod = modOf(ability);
 let rawAbMod = modifier(scores[ability]);
 const uPunyCapped = Boolean(uHasPuny && ability === "Strength" && rawAbMod > 3);
 const uFragileCapped = Boolean(!uPunyCapped && uHasFragile && ability === "Strength" && rawAbMod > 3);
 if (uPunyCapped || uFragileCapped) {
 rawAbMod = 3;
 if (abMod > 3) abMod = 3;
 }
 const uCEff = uCEffPre;
 const uCombatEff = session ? uCEff : null;
 const uReachRule = (uCombatEff?.weaponRules || []).find(wr => wr.kind === "reach" && wr.params?.bonusFeet);
 const rawUnarmedTweak = profile.unarmedTweak || {};
 const _uTwStatus = field => {
 if (!Array.isArray(session?.importTweaks)) return null;
 const rec = session.importTweaks.find(t => t && t.category === "unarmed" && t.field === field);
 return rec ? rec.status : null;
 };
 const tweak = {
 dieSize: _uTwStatus("dieSize") === "removed" ? 0 : (rawUnarmedTweak.dieSize || 0),
 toHitBonus: _uTwStatus("toHitBonus") === "removed" ? 0 : (rawUnarmedTweak.toHitBonus || 0),
 toHitOverride: _uTwStatus("toHitOverride") === "removed" ? null : (rawUnarmedTweak.toHitOverride ?? null),
 damageBonus: _uTwStatus("damageBonus") === "removed" ? 0 : (rawUnarmedTweak.damageBonus || 0),
 damageOverride: _uTwStatus("damageOverride") === "removed" ? null : (rawUnarmedTweak.damageOverride ?? null)
 };
 const stepDie = (base, steps) => {
 const ladder = [0, 4, 6, 8];
 const idx = ladder.indexOf(base);
 if (idx < 0) return base;
 return ladder[Math.min(ladder.length - 1, idx + steps)];
 };
 let gauntDice = 0, gauntDie = 0, gauntDamageType = "";
 for (const wr of (uCEff?.weaponRules || [])) {
 if ((wr.kind === "unarmedDie" || wr.kind === "naturalWeapon") && wr.params?.die) {
 try {
 const gp = parseDiceFormula(String(wr.params.die), { allowSuffix: true });
 if (gp.count > 0 && gp.die > 0 && gp.count * gp.die > gauntDice * gauntDie) {
 gauntDice = gp.count; gauntDie = gp.die;
 gauntDamageType = String(wr.params.damageType || "");
 }
 } catch {}
 }
 }
 const otherBaseDie = Math.max(tweak.dieSize || 0, maActive ? (traits.martialArtsDie || 0) : 0, spUnarmed?.die || 0);
 const useGauntlet = gauntDie > 0 && (gauntDice * gauntDie) >= otherBaseDie;
 const baseDie = Math.max(otherBaseDie, gauntDie);
 const totalUnarmedSteps = (traits.unarmedDieStep || 0) + (effModsU.unarmedDieStep || 0);
 const die = totalUnarmedSteps ? Math.max(baseDie, stepDie(baseDie, totalUnarmedSteps)) : baseDie;
 const dice = die ? (useGauntlet && die === gauntDie ? gauntDice : 1) : 0;
 const uAbLabel = ability || "Strength";
 const finesseDelta = useDex ? (modOf("Dexterity") - modOf("Strength")) : 0;
 const isFinesseWorkaround = Boolean(useDex && finesseDelta > 0 && tweak.toHitBonus === finesseDelta);
 const effTweakHit = isFinesseWorkaround ? 0 : (tweak.toHitBonus || 0);
 const effTweakDmg = (isFinesseWorkaround && (tweak.damageBonus === finesseDelta || tweak.damageBonus === modOf("Dexterity"))) ? 0 : (tweak.damageBonus || 0);
 let uEffAtkBonus = 0, uEffDmgBonus = 0;
 const uEffAtkEntries = [], uEffDmgEntries = [], attackAdvantageSources = [], attackDisadvantageSources = [];
 for (const am of (uCEff?.attackDamageMods || [])) {
 const uSc = String(am.scope || "").trim().toLowerCase();
 const uRm = String(am.rollMode || "").trim().toLowerCase();
 if ((uRm === "advantage" || uRm === "disadvantage") && (!uSc || uSc === "unarmed" || uSc === "unarmedorimprovised" || uSc === "melee" || uSc === "meleeweapon" || uSc === "weapon" || uSc === "any") && (!am.ability || normalizeName(am.ability) === normalizeName(ability)) && !am.weaponGroup && !am.optional && !am.targetSpecific && !am.consumeEffectOnAttack && !am.condition) {
 const rmLbl = String(am.label || am.sourceName || am.source?.name || "Feature").trim();
 const dst = uRm === "advantage" ? attackAdvantageSources : attackDisadvantageSources;
 if (rmLbl && !dst.includes(rmLbl)) dst.push(rmLbl);
 }
 if (uSc !== "unarmed") continue;
 const cad = am.cadence || (am.oncePerTurn ? "oncePerTurn" : (am.oncePerRound ? "oncePerRound" : ""));
 if (am.condition || (cad && cad !== "unlimited")) continue;
 const srcObj = am.source || (am.sourceName ? { name: am.sourceName } : null);
 if (Number.isFinite(am.attackBonus) && am.attackBonus !== 0) {
 uEffAtkBonus += am.attackBonus;
 uEffAtkEntries.push({ label: am.sourceName || "Unarmed Feature", value: am.attackBonus, source: srcObj });
 }
 if (Number.isFinite(am.damageBonus) && am.damageBonus !== 0) {
 uEffDmgBonus += am.damageBonus;
 uEffDmgEntries.push({ label: am.sourceName || "Unarmed Feature", value: am.damageBonus, source: srcObj });
 }
 }
 const uAtkBreak = tweak.toHitOverride != null
 ? [{ label: "Override", value: tweak.toHitOverride }]
 : [
 { label: uAbLabel, value: abMod, ...uAbSrc },
 { label: "Proficiency", value: profile.proficiency },
 ...(effTweakHit ? [{ label: "Unarmed Bonus", value: effTweakHit }] : []),
 ...(effModsU.unarmedBonus ? [{ label: "Unarmed Feature", value: effModsU.unarmedBonus }] : []),
 ...uEffAtkEntries
 ];
 const uRageSyn = resolveRageDamageSynergies(profile, session, { combatEffects: uCEffPre, skipCasting: true });
 const uRage = (raging && uRageSyn.isWeaponEligible({ melee: true, ability })) ? uRageSyn.rageDamage : 0;
 const uDmgBreak = [
 ...(rawAbMod ? [{ label: uAbLabel, value: rawAbMod, ...uAbSrc }] : []),
 ...(uRage ? [{ label: "Rage", value: uRage }] : []),
 ...(effTweakDmg ? [{ label: "Unarmed Bonus", value: effTweakDmg }] : []),
 ...(effModsU.unarmedBonus ? [{ label: "Unarmed Feature", value: effModsU.unarmedBonus }] : []),
 ...uEffDmgEntries,
 ...(effModsU.attackDamageBonus ? [{ label: "Active Effects", value: effModsU.attackDamageBonus }] : [])
 ];
 const toHit = tweak.toHitOverride ?? (abMod + profile.proficiency + effTweakHit + (effModsU.unarmedBonus || 0) + uEffAtkBonus);
 const dmgBonus = rawAbMod + uRage + effTweakDmg + (effModsU.unarmedBonus || 0) + uEffDmgBonus + (effModsU.attackDamageBonus || 0);
 const hasEnhancedUnarmed = Boolean(uCEff?.weaponRules?.some(wr => wr.kind === "enhancedStrikes" || ((wr.kind === "unarmedDie" || wr.kind === "naturalWeapon") && wr.params?.enhanced)));
 const uOv = getElementOverride(session, "weapon", "unarmed", "Unarmed strike");
 let uFinalToHit = toHit;
 let uFinalDmgBonus = dmgBonus;
 let uFinalAtkBreak = uAtkBreak;
 let uFinalDmgBreak = uDmgBreak;
 let uFinalOverride = tweak.damageOverride || null;
 let uHasManualOverride = Boolean(tweak.toHitOverride != null || effTweakHit !== 0 || effTweakDmg !== 0 || tweak.damageOverride || (tweak.dieSize > 0 && tweak.dieSize > Math.max(maActive ? (traits.martialArtsDie || 0) : 0, spUnarmed?.die || 0, gauntDie)));
 const uExtraNotes = [];
 if (uOv) {
 if (uOv.toHitOverride !== null && uOv.toHitOverride !== undefined && Number.isFinite(Number(uOv.toHitOverride))) {
 uFinalToHit = Number(uOv.toHitOverride);
 uFinalAtkBreak = [{ label: "Manual Override", value: uFinalToHit }];
 uHasManualOverride = true;
 } else if (Number.isFinite(Number(uOv.toHitBonus)) && Number(uOv.toHitBonus) !== 0) {
 const thb = Number(uOv.toHitBonus);
 uFinalToHit += thb;
 uFinalAtkBreak = [...uAtkBreak, { label: "Manual", value: thb }];
 uHasManualOverride = true;
 }
 if (Number.isFinite(Number(uOv.damageBonus)) && Number(uOv.damageBonus) !== 0) {
 const db = Number(uOv.damageBonus);
 uFinalDmgBonus += db;
 uFinalDmgBreak = [...uDmgBreak, { label: "Manual", value: db }];
 uHasManualOverride = true;
 }
 if (typeof uOv.damageOverride === "string" && uOv.damageOverride.trim()) {
 uFinalOverride = uOv.damageOverride.trim();
 uHasManualOverride = true;
 }
 if (typeof uOv.note === "string" && uOv.note.trim()) {
 uExtraNotes.push("Manual override: " + uOv.note.trim());
 uHasManualOverride = true;
 }
 const uBypassSum = formatElementRestrictionBypassSummary(uOv);
 if (uBypassSum) {
 uExtraNotes.push("Manual override: " + uBypassSum);
 uHasManualOverride = true;
 }
 }
 const uDamageType = (useGauntlet && gauntDamageType) ? gauntDamageType : "kinetic";
 const uMatchingExtraMods = (uCEff?.attackDamageMods || []).filter(am => {
 const sc = String(am.scope || "").toLowerCase();
 return (sc === "weapon" || sc === "melee" || sc === "all" || sc === "unarmed" || sc === "unarmedorimprovised")
 && (am.extraDice || am.extraWeaponDice > 0 || am.attackBonusDie)
 && !am.weaponGroup
 && (!am.ability || normalizeName(am.ability) === normalizeName(ability));
 });
 const uHeadlineParsed = [];
 const uHeadlineAtkDice = [];
 const uConditionalExtraNotes = [];
 const uFmtToken = v => (typeof v === "string" && v.includes("{"))
 ? interpolateRuleTokens(v, profile, session)
 : String(v || "").trim();
 for (const am of uMatchingExtraMods) {
 if (am.attackBonusDie) {
 const parsedAtkDie = parseHeadlineAttackBonusDieMod(am, uFmtToken);
 if (parsedAtkDie) {
 uHeadlineAtkDice.push(parsedAtkDie);
 } else {
 const abd = uFmtToken(am.attackBonusDie);
 if (abd) {
 const prefix = /^[+\-\u2212]/.test(abd) ? abd : ("+" + abd);
 uConditionalExtraNotes.push(`${am.label || am.sourceName}: ${prefix} to attack rolls`);
 }
 }
 }
 if (am.extraDice) {
 const parsedHead = parseHeadlineExtraDiceMod(am, v => (typeof v === "string" && v.includes("{")) ? interpolateRuleTokens(v, profile, session) : String(v || "").trim());
 if (parsedHead) {
 uHeadlineParsed.push(parsedHead);
 continue;
 }
 }
 if (am.extraWeaponDice > 0 && !am.extraDice) {
 uConditionalExtraNotes.push((am.label || am.sourceName) + ": +" + am.extraWeaponDice + " weapon " + (am.extraWeaponDice === 1 ? "die" : "dice"));
 } else if (am.extraDice) {
 const dt = am.damageType && String(am.damageType).trim().toLowerCase() !== "weapon" ? String(am.damageType).trim() : "";
 const hasDt = dt && String(am.extraDice).toLowerCase().includes(dt.toLowerCase());
 uConditionalExtraNotes.push((am.label || am.sourceName) + ": +" + am.extraDice + (dt && !hasDt ? " " + dt : ""));
 }
 }
 const uMerged = applyHeadlineExtraDice(dice, die, uDamageType, uHeadlineParsed, uFinalDmgBreak);
 const uFinalDice = uMerged.dice;
 uFinalDmgBonus += uMerged.extraBonus;
 const uAttackBonusDice = applyHeadlineAttackBonusDice(uHeadlineAtkDice, uFinalAtkBreak);
 let naturalWeaponName = "";
 for (const wr of (uCEff?.weaponRules || [])) {
 if (!wr || wr.kind !== "naturalWeapon") continue;
 if (wr.params?.ranged === true || wr.params?.modifiesBaseAttack === true) continue;
 const cleaned = String(wr.params?.name || "").trim().replace(/\s*\([^)]*\)\s*$/, "").trim();
 if (cleaned) {
 naturalWeaponName = cleaned;
 break;
 }
 }
 return {
 name: "Unarmed strike",
 naturalWeaponName,
 toHit: uFinalToHit,
 attackBonusDice: uAttackBonusDice,
 toHitDisplay: formatToHitDisplay(uFinalToHit, uAttackBonusDice),
 baseDice: dice,
 dice: uFinalDice, die,
 headlineExtraDice: uMerged.headlineExtraDice,
 flat: uFinalDice ? 0 : Math.max(1, 1 + uFinalDmgBonus),
 bonus: uFinalDice ? uFinalDmgBonus : 1 + uFinalDmgBonus,
 hasManualOverride: uHasManualOverride,
 attackAdvantageSources, attackDisadvantageSources,
 attackBreakdown: uFinalAtkBreak,
 damageBreakdown: uFinalDmgBreak,
 override: uFinalOverride,
 type: uDamageType,
 melee: true, ranged: false, finesse: unarmedFinesse, versatile: null, twoHanded: false,
 light: false, thrown: false, reach: false, reload: "", proficient: true,
 disadvantage: false, ability, notes: [
 ...(nimanUnarmedApplied ? [((uNimanWr?.params?.label || uNimanWr?.sourceName || "Niman") + " (" + ability + ")")] : []),
 ...(hasEnhancedUnarmed ? ["Enhanced Strikes (counts as enhanced)"] : []),
 ...(traits.classOptUnarmedCrit ? ["Crit " + Math.max(16, 20 - traits.classOptUnarmedCrit) + "–20 (" + ((uCEff?.critMods || []).filter(cm => cm.scope === "unarmed" && cm.sourceName).map(cm => cm.sourceName).join(", ") || "Unarmed Critical") + ")"] : []),
 ...(uPunyCapped ? ["Puny (Strength bonus capped at +3)"] : []),
 ...uExtraNotes,
 ...(uFragileCapped ? ["Fragile (Strength bonus capped at +3)"] : []),
 ...(uReachRule ? [uReachRule.sourceName + ": +" + uReachRule.params.bonusFeet + " ft reach" + (uReachRule.params.onYourTurnOnly ? " on your turn" : "")] : []),
 ...uConditionalExtraNotes,
 ...(() => {
 const qOn = (session?.effects || []).some(e => normalizeName(e.name) === "ranger's quarry");
 if (traits.rangersQuarry && qOn) return ["+1" + traits.rangersQuarry + " (Ranger’s Quarry, once per turn)"];
 if (qOn && session && hasSplashclassImprovement(profile, session, "Scout")) return ["+1d4 (Splashclass Ranger’s Quarry, once per turn)"];
 return [];
 })(),
 ...(classLevelOf(profile, "Scout") >= 20 ? ["Foe Slayer (" + signed(modifier(scores.Intelligence)) + " hit or damage, once per turn)"] : []),
 ...(() => { const _bLvl = classLevelOf(profile, "Berserker"); return _bLvl >= 9 ? ["Brutal Critical (+" + (_bLvl >= 17 ? 3 : _bLvl >= 13 ? 2 : 1) + " crit " + (_bLvl >= 13 ? "dice" : "die") + ")"] : []; })()
 ]
 };
}
function matchesNimanForceMeleeRule(wr, opts = {}) {
 if (!wr || wr.kind !== "nimanForceMelee") return false;
 const grps = Array.isArray(wr.params?.weaponGroups) ? wr.params.weaponGroups : null;
 if (opts.unarmed) {
 if (grps && grps.length) return false;
 const sc = String(wr.params?.scope || "").trim().toLowerCase();
 if (sc && sc !== "all" && sc !== "melee" && sc !== "unarmed") return false;
 return true;
 }
 if (!grps || !grps.length) return true;
 const cls = String(opts.classification || "").toLowerCase();
 return grps.some(g => cls.includes(String(g).toLowerCase()));
}
function resolveConjuredOverrideAbility(spec, profile, session, modOf) {
 if (!spec) return null;
 const key = String(spec).trim();
 const low = key.toLowerCase();
 if (low === "focus") {
 return monkFocusAbility(profile, session, true);
 }
 if (low === "force") return modOf("Wisdom") >= modOf("Charisma") ? "Wisdom" : "Charisma";
 if (low === "tech") return "Intelligence";
 const canonical = ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"].find(a => a.toLowerCase() === low);
 return canonical || null;
}
function resolveWeaponAbilityAndSmart(profile, session, item, rule, weaponProperties, modeCtx) {
 const { isBlaster, melee, finesse, twoHanded, scores, modOf, traits, effMods, raging, cEffWep, wDefTraits, noAbilityDamage } = modeCtx;
 const isMighty = Boolean(weaponProperties.mighty);
 const proficient = isWeaponProficient(profile, session, rule);
 const isChosenMonkWep = Boolean(traits.extraMonkWeapons?.has(normalizeName(rule.name || item.name || "")));
 const isThrownVibroMonkWep = Boolean(traits.thrownVibroMonkWeapons && /Vibroweapon/i.test(rule.classification || "") && !/^Exotic/i.test(rule.classification || "") && weaponProperties.thrown);
 const isMonkWeapon = Boolean(
 rule._conjuredMonkWeapon || (
 monkMartialArtsActive(profile, session, traits) && (
 isChosenMonkWep ||
 isThrownVibroMonkWep ||
 (/Vibroweapon/i.test(rule.classification || "") &&
 proficient &&
 !weaponProperties.heavy && !twoHanded && !weaponProperties.special && !weaponProperties.dexterityMin)
 )
 )
 );
 const hasFirestorm = Boolean(isBlaster && proficient && (cEffWep?.weaponRules || []).some(wr => wr.kind === "firestorm"));
 const canChooseStrDex = finesse || isMighty || isMonkWeapon || hasFirestorm;
 let ability = isBlaster ? "Dexterity" : "Strength";
 let nimanApplied = false;
 let conjuredAbilityApplied = false;
 if (canChooseStrDex) {
 if (item.useAbility === "Dexterity") ability = "Dexterity";
 else if (item.useAbility === "Strength") ability = "Strength";
 else if (hasFirestorm) ability = modOf("Strength") > modOf("Dexterity") ? "Strength" : "Dexterity";
 else ability = (modOf("Dexterity") > modOf("Strength") && (!raging || Boolean(cEffWep?.weaponRules?.some(wr => wr.kind === "focusedRage")))) ? "Dexterity" : "Strength";
 }
 if (rule._conjuredAbilityOverride) {
 const ovAb = resolveConjuredOverrideAbility(rule._conjuredAbilityOverride, profile, session, modOf);
 if (ovAb) {
 if (item.useAbility && normalizeName(item.useAbility) === normalizeName(ovAb)) {
 ability = ovAb;
 conjuredAbilityApplied = true;
 } else if (!item.useAbility && modOf(ovAb) > modOf(ability)) {
 ability = ovAb;
 conjuredAbilityApplied = true;
 }
 }
 }
 let criticalAnalysisApplied = false;
 const nimanWr = cEffWep?.weaponRules?.find(wr => matchesNimanForceMeleeRule(wr, { classification: rule.classification })) || null;
 const hasNimanRule = Boolean(nimanWr);
 const nimanLabel = nimanWr?.params?.label || "Niman";
 if (melee && (hasNimanRule || effMods.nimanForceMelee || effMods.meleeUsesForceMod || (isMonkWeapon && traits.monkUsesForceMod)) && !item.useAbility) {
 const wisM = modOf("Wisdom");
 const chaM = modOf("Charisma");
 const bestForceAb = wisM >= chaM ? "Wisdom" : "Charisma";
 if (modOf(bestForceAb) > modOf(ability)) {
 ability = bestForceAb;
 nimanApplied = true;
 conjuredAbilityApplied = false;
 }
 }
 const hasSplashScholarCA = Boolean(session && hasSplashclassImprovement(profile, session, "Scholar"));
 const hasCAWeaponRule = Boolean(cEffWep?.weaponRules?.some(wr => {
 if (wr.kind !== "criticalAnalysisWeapon") return false;
 const excl = Array.isArray(wr.params?.excludeProperties) ? wr.params.excludeProperties : [];
 return !excl.some(p => Boolean(weaponProperties[normalizeName(p)]));
 }));
 const activeCaMode = getActiveCriticalAnalysisTargetMode(session);
 const hasCA = Boolean((traits.isScholar || hasSplashScholarCA) && (finesse || isBlaster || hasCAWeaponRule) && (activeCaMode === "hostile" || activeCaMode === "area"));
 if (hasCA && !item.useAbility) {
 const caAb = traits.isScholar ? scholarCriticalAnalysisAbility(profile, session) : "Intelligence";
 if (modOf(caAb) > modOf(ability)) {
 ability = caAb;
 criticalAnalysisApplied = true;
 }
 }
 const hasPuny = wDefTraits.some(ct => ct.kind === "puny");
 const hasFragile = wDefTraits.some(ct => ct.kind === "fragile");
 let abilityMod = modOf(ability);
 let damageAbilityMod = modifier(scores[ability]);
 const punyCapped = Boolean(hasPuny && ability === "Strength" && damageAbilityMod > 3);
 const fragileCapped = Boolean(!punyCapped && hasFragile && ability === "Strength" && damageAbilityMod > 3);
 if (punyCapped || fragileCapped) {
 damageAbilityMod = 3;
 if (abilityMod > 3) abilityMod = 3;
 }
 const smart = weaponProperties.smart;
 let effectiveProf = proficient ? profile.proficiency : 0;
 if (smart) {
 abilityMod = modifier(smart.dexScore);
 damageAbilityMod = abilityMod;
 effectiveProf = proficient ? smart.proficiencyBonus : 0;
 }
 if (noAbilityDamage) damageAbilityMod = 0;
 const smartSrc = smart ? { source: { kind: "property", propertyKind: "weaponProperty", name: "Smart" } } : {};
 const nimanSrc = (!smart && nimanApplied && hasNimanRule)
 ? { source: nimanWr?.source || { kind: "lightsaberForm", name: "Niman Form" } }
 : ((!smart && conjuredAbilityApplied && rule._conjuredSource)
 ? { source: rule._conjuredSource }
 : {});
 const monkSrc = (!smart && !hasNimanRule && nimanApplied && isMonkWeapon && traits.monkUsesForceMod)
 ? { source: { kind: "classOption", name: "Vow of Spirit" } }
 : ((!smart && !nimanApplied && !conjuredAbilityApplied && isMonkWeapon && !finesse && !isMighty && ability === "Dexterity")
 ? { source: { kind: "classFeature", name: "Martial Arts", className: "Monk" } }
 : {});
 const caSrc = (!smart && !nimanApplied && !conjuredAbilityApplied && criticalAnalysisApplied)
 ? { source: traits.isScholar ? { kind: "classFeature", name: "Critical Analysis", className: "Scholar" } : { kind: "splashclassImprovement", name: "Splashclass Improvement (Scholar)" } }
 : {};
 return {
 isMighty, isMonkWeapon, hasFirestorm, canChooseStrDex, ability, nimanApplied, hasNimanRule, nimanLabel,
 conjuredAbilityApplied,
 criticalAnalysisApplied, abilityMod, damageAbilityMod, punyCapped, fragileCapped,
 proficient, smart, effectiveProf, smartSrc, nimanSrc, monkSrc, caSrc
 };
}
function resolveWeaponRequirements(scores, traits, rule, weaponProperties, modeCtx) {
 const { isBlaster, twoHanded, useTwoHands, light, versatile, hasOversized, wDefTraits, itemStrSteps, ignoreStrengthReq, ignoreStrengthReqSource, charStrStepRules, itemStrStepRules } = modeCtx;
 const hasUndersized = wDefTraits.some(ct => ct.kind === "undersized");
 const hasPintsized = wDefTraits.some(ct => ct.kind === "pintsized");
 const isMartialWep = /^Martial/i.test(rule.classification || "");
 const undersizedBlocked = Boolean(hasUndersized && isMartialWep && twoHanded && !light);
 const undersizedVers2H = Boolean(hasUndersized && isMartialWep && versatile);
 const pintsizedBlocked = Boolean(hasPintsized && (twoHanded || versatile));
 const pintsized2H = Boolean(hasPintsized && !twoHanded && !versatile && !light);
 const dexReq = weaponProperties.dexterityMin;
 const baseStrReq = weaponProperties.strengthMin || 0;
 const dexShort = Boolean(dexReq && scores.Dexterity < dexReq);
 const strSources = [];
 const fmtStep = n => "−" + n + " step" + (n === 1 ? "" : "s");
 if (baseStrReq > 0 && ignoreStrengthReq) {
 strSources.push({ label: ignoreStrengthReqSource || "Mount", detail: "Strength requirement ignored" });
 }
 if (baseStrReq > 0) {
 if (Array.isArray(charStrStepRules) && charStrStepRules.length) {
 for (const wr of charStrStepRules) {
 const st = Number(wr.params?.steps || 1);
 if (st > 0) strSources.push({ label: wr.sourceName || wr.source?.name || "Feature", detail: fmtStep(st) });
 }
 } else if ((traits.reduceStrengthReqStep || 0) > 0) {
 strSources.push({ label: "Strength requirement reduction", detail: fmtStep(traits.reduceStrengthReqStep) });
 }
 if (Array.isArray(itemStrStepRules) && itemStrStepRules.length) {
 for (const wr of itemStrStepRules) {
 const st = Number(wr.params?.steps || 1);
 if (st > 0) strSources.push({ label: wr.sourceName || wr.source?.name || rule.name || "Equipment", detail: fmtStep(st) });
 }
 } else if ((itemStrSteps || 0) > 0) {
 strSources.push({ label: rule.name || "Equipment", detail: fmtStep(itemStrSteps) });
 }
 if (hasOversized && isBlaster) {
 const ovTrait = wDefTraits.find(ct => ct.kind === "oversized");
 strSources.push({ label: ovTrait?.sourceName || ovTrait?.source?.name || "Oversized", detail: fmtStep(1) });
 }
 if (!twoHanded && useTwoHands) {
 strSources.push({ label: "Two-handed grip", detail: fmtStep(1) });
 }
 }
 let effectiveStrReq = ignoreStrengthReq ? 0 : baseStrReq;
 let strSteps = (traits.reduceStrengthReqStep || 0) + (itemStrSteps || 0);
 if (hasOversized && isBlaster) strSteps += 1;
 if (!twoHanded && useTwoHands) strSteps += 1;
 for (let s = 0; s < strSteps && effectiveStrReq > 0; s++) {
 effectiveStrReq = effectiveStrReq <= 11 ? 0 : effectiveStrReq - 2;
 }
 const strShort = Boolean(effectiveStrReq && scores.Strength < effectiveStrReq);
 const strengthReq = {
 base: baseStrReq,
 effective: effectiveStrReq,
 ignored: Boolean(baseStrReq > 0 && ignoreStrengthReq),
 sources: strSources
 };
 return {
 dexReq, dexShort, baseStrReq, effectiveStrReq, strShort,
 strengthReq,
 propertyOverrides: { strengthReq },
 undersizedBlocked, undersizedVers2H, pintsizedBlocked, pintsized2H
 };
}
function weaponEnhancementEffectsFor(session, item) {
 if (!session || !item || !Array.isArray(session.consumableEffects)) return [];
 const itemNorm = normalizeName(item.name || "");
 return session.consumableEffects.filter(ce => {
 if (!ce || !ce.enhancement) return false;
 if (ce.targetItemId && item.id) return ce.targetItemId === item.id;
 return Boolean(!ce.targetItemId && ce.targetWeaponName && normalizeName(ce.targetWeaponName) === itemNorm);
 });
}
function mergeWeaponEnhancementProperties(baseProps, enhancementEffects) {
 const properties = [...(baseProps || [])];
 const applied = [];
 for (const ce of (enhancementEffects || [])) {
 const enh = ce?.enhancement || {};
 const gp = enh.grantProperty;
 let grantedLabel = "";
 if (gp && gp.name) {
 const targetKey = normalizeName(gp.name);
 const baseNum = Number(gp.baseNumber) || 13;
 const inc = Number(gp.increment) || 1;
 const maxNum = Number(gp.maxNumber) || 18;
 const idx = properties.findIndex(p => normalizeName(parsePropertySpec(p).name) === targetKey);
 if (idx >= 0) {
 const curNum = parsePropertySpec(properties[idx]).number ?? baseNum;
 const nextNum = Math.min(maxNum, curNum + inc);
 grantedLabel = gp.name + " " + nextNum;
 properties[idx] = grantedLabel;
 } else {
 grantedLabel = gp.name + " " + baseNum;
 properties.push(grantedLabel);
 }
 }
 applied.push({
 id: ce.id || "",
 name: ce.name || "Enhancement",
 damageBonus: Number(enh.damageBonus) || 0,
 grantedLabel,
 duration: ce.duration || "1 minute",
 source: ce.source || { kind: "equipment", name: ce.name || "Enhancement" }
 });
 }
 return { properties, applied };
}
function weaponPoisonEffectsFor(session, item) {
 if (!session || !item || !Array.isArray(session.consumableEffects)) return [];
 const itemNorm = normalizeName(item.name || "");
 return session.consumableEffects.filter(ce => {
 if (!ce || !ce.poison) return false;
 if (ce.targetItemId && item.id) return ce.targetItemId === item.id;
 return Boolean(!ce.targetItemId && ce.targetWeaponName && normalizeName(ce.targetWeaponName) === itemNorm);
 });
}
function weaponPoisonCompartmentSpec(rule) {
 if (!rule || !Array.isArray(rule.effects)) return null;
 const eff = rule.effects.find(e => e && e.type === "weaponRule" && e.kind === "poisonCompartment");
 return eff?.params || null;
}
function isEquipmentConsumptionTracked(session) {
 return session?.trackEquipmentConsumption !== false;
}
function carriedInventoryCount(session, itemName) {
 if (!session || !Array.isArray(session.equipped) || !itemName) return 0;
 const target = normalizeName(itemName);
 return session.equipped
 .filter(e => e && !e.stored && normalizeName(e.name) === target)
 .reduce((sum, e) => sum + Math.max(1, Number(e.quantity) || 1), 0);
}
function missingRequiredItemReason(session, itemName, count = 1) {
 if (!itemName || !isEquipmentConsumptionTracked(session)) return "";
 const need = Math.max(1, Math.floor(Number(count) || 1));
 const have = carriedInventoryCount(session, itemName);
 if (have >= need) return "";
 return "Requires " + need + " " + itemName + " (" + have + " carried)";
}
function carriedPoisonItems(session) {
 if (!session || !Array.isArray(session.equipped)) return [];
 return session.equipped.filter(eq => {
 if (!eq || eq.stored) return false;
 const rec = itemRule(eq.name, eq);
 if (!rec) return false;
 if (typeof consumableSpec === "function") {
 return Boolean(consumableSpec(rec)?.poisonEligible);
 }
 return Array.isArray(rec.effects) && rec.effects.some(
 e => e && e.type === "consumableRule" && (e.kind === "poison" || Boolean(e.params?.poisonEligible))
 );
 });
}
function missingPoisonItemReason(session) {
 if (!isEquipmentConsumptionTracked(session)) return "";
 const list = carriedPoisonItems(session);
 if (list.length > 0) return "";
 return "Requires Poison in inventory (0 carried)";
}
function consumeInventoryItem(session, itemName, count = 1) {
 const want = Math.max(1, Math.floor(Number(count) || 1));
 if (!session || !Array.isArray(session.equipped) || !itemName) {
 return { consumed: 0, remaining: 0, itemName: itemName || "" };
 }
 const target = normalizeName(itemName);
 let left = want;
 const nextEquipped = [];
 for (const entry of session.equipped) {
 if (left > 0 && entry && !entry.stored && normalizeName(entry.name) === target) {
 const qty = Math.max(1, Number(entry.quantity) || 1);
 if (qty > left) {
 entry.quantity = qty - left;
 if (entry.equippedQty !== undefined && Number.isFinite(Number(entry.equippedQty))) {
 entry.equippedQty = Math.max(0, Math.min(entry.quantity, Math.trunc(Number(entry.equippedQty))));
 entry.equipped = entry.equippedQty > 0;
 }
 left = 0;
 nextEquipped.push(entry);
 } else {
 left -= qty;
 }
 } else {
 nextEquipped.push(entry);
 }
 }
 session.equipped = nextEquipped;
 return {
 consumed: want - left,
 remaining: carriedInventoryCount(session, itemName),
 itemName
 };
}
function weaponStandardAmmoSpec(rule) {
 if (!rule || rule.category !== "Weapon") return null;
 const effs = Array.isArray(rule.effects) ? rule.effects : [];
 const ref = effs.find(e => e && e.type === "weaponRule" && e.kind === "standardAmmoRef" && e.params?.ammoName);
 if (ref) {
 return { ammoName: ref.params.ammoName, perShot: !ref.params.usesReloadNumber };
 }
 const proj = effs.find(e => e && e.type === "weaponRule" && e.kind === "projectileTypes" && Array.isArray(e.params?.types));
 if (proj) {
 const types = proj.params.types.map(t => String(t || "").toLowerCase());
 if (types.includes("arrow")) return { ammoName: "Arrow", perShot: true };
 if (types.includes("bolt")) return { ammoName: "Bolt", perShot: true };
 if (types.includes("dart")) return { ammoName: "Dart", perShot: true };
 }
 const props = Array.isArray(rule.properties) ? rule.properties : [];
 for (const p of props) {
 const pn = normalizeName(parsePropertySpec(p).name);
 if (pn === "power cell") return { ammoName: "Power cell", perShot: false };
 if (pn === "slug cartridge") return { ammoName: "Slug cartridge", perShot: true };
 }
 return null;
}
function isWeaponCompatibleWithEnhancement(rule, item, params) {
 const targets = (params?.targetClassifications || []).map(s => String(s || "").toLowerCase());
 if (!targets.length) return rule?.category === "Weapon";
 const cls = String(rule?.classification || "").toLowerCase();
 const nm = String(item?.name || rule?.name || "").toLowerCase();
 if (targets.includes("handwraps") && /handwraps/.test(nm)) return true;
 if (rule?.category !== "Weapon") return false;
 if (targets.includes("vibroweapon") && cls.includes("vibroweapon")) return true;
 if (targets.includes("lightweapon") && cls.includes("lightweapon")) return true;
 if (targets.includes("blaster") && cls.includes("blaster")) return true;
 return false;
}
function isWeaponCompatibleWithSpecializedAmmo(rule, params) {
 if (!rule || !params) return false;
 if (params.projectileType) {
 const want = String(params.projectileType).toLowerCase();
 return (rule.effects || []).some(e =>
 e && e.type === "weaponRule" && e.kind === "projectileTypes" &&
 Array.isArray(e.params?.types) &&
 e.params.types.some(t => String(t || "").toLowerCase() === want)
 );
 }
 if (rule.category !== "Weapon") return false;
 if (!/blaster/i.test(rule.classification || "")) return false;
 const props = rule.properties || [];
 const hasProp = target => props.some(p => normalizeName(parsePropertySpec(p).name) === target);
 const fam = String(params.ammoFamily || "");
 const eligible = (params.eligibleDamageTypes || []).map(s => String(s || "").toLowerCase());
 const baseDmg = String(rule.damage || "").toLowerCase();
 const stdAmmo = normalizeName(weaponStandardAmmoSpec(rule)?.ammoName || "");
 if (fam === "powerCell") {
 if (!hasProp("power cell") && stdAmmo !== "power cell") return false;
 return !eligible.length || eligible.includes(baseDmg);
 }
 if (fam === "slugCartridge") {
 if (!hasProp("slug cartridge") && stdAmmo !== "slug cartridge") return false;
 return !eligible.length || eligible.includes(baseDmg);
 }
 return false;
}
const PROJECTILE_TYPE_PLURALS = {
 arrow: "arrows",
 bolt: "bolts",
 dart: "darts",
 missile: "missiles",
 rocket: "rockets",
 torpedo: "torpedoes",
 projectortank: "projector tanks",
 flechettemag: "flechette mags",
 flechetteclip: "flechette clips",
 canister: "projector canisters",
 snare: "snares"
};
const STANDARD_AMMO_PLURALS = {
 "power cell": "power cells",
 "slug cartridge": "slug cartridges",
 "power generator": "power generators"
};
function weaponAmmoRequirement(rule, _seen = null) {
 if (!rule || rule.category !== "Weapon") return null;
 const modalModes = parseModalModes(rule.properties);
 if (modalModes.length) {
 const seen = _seen || new Set();
 const selfKey = normalizeName(rule.name || "");
 if (selfKey) seen.add(selfKey);
 for (const modeName of modalModes) {
 const modeKey = normalizeName(modeName);
 if (!modeKey || seen.has(modeKey)) continue;
 seen.add(modeKey);
 const modeRule = itemRule(modeName);
 if (modeRule) {
 const modeReq = weaponAmmoRequirement(modeRule, seen);
 if (modeReq) return modeReq;
 }
 }
 return null;
 }
 const r = rule;
 const effs = Array.isArray(r.effects) ? r.effects : [];
 const proj = effs.find(e => e && e.type === "weaponRule" && e.kind === "projectileTypes" && Array.isArray(e.params?.types) && e.params.types.length > 0);
 if (proj) {
 const types = [...new Set(proj.params.types.map(t => String(t || "").toLowerCase()).filter(Boolean))];
 if (types.length) {
 let label = "projectiles";
 if (types.length === 1) {
 label = PROJECTILE_TYPE_PLURALS[types[0]] || "ammunition";
 } else if (types.length === 2) {
 const a = PROJECTILE_TYPE_PLURALS[types[0]];
 const b = PROJECTILE_TYPE_PLURALS[types[1]];
 if (a && b) label = a + " or " + b;
 }
 return { kind: "projectileTypes", types, launcherName: r.name || "", label };
 }
 }
 const std = weaponStandardAmmoSpec(r);
 if (std?.ammoName) {
 const norm = normalizeName(std.ammoName);
 const label = STANDARD_AMMO_PLURALS[norm] || (std.ammoName.toLowerCase() + "s");
 return { kind: "standardAmmo", ammoName: std.ammoName, resolvedRule: r, label };
 }
 const hasLauncherGrenade = Number(r.dice || 0) === 0 && Number(r.die || 0) === 0 &&
 effs.some(e => e && e.type === "weaponRule" && e.kind === "grenadeRange");
 if (hasLauncherGrenade) {
 return { kind: "grenade", label: "grenades" };
 }
 return null;
}
function isInventoryItemCompatibleAmmo(ammoRule, req) {
 if (!req || !ammoRule) return false;
 const effs = Array.isArray(ammoRule.effects) ? ammoRule.effects : [];
 if (req.kind === "standardAmmo") {
 if (normalizeName(ammoRule.name) === normalizeName(req.ammoName)) return true;
 return effs.some(e =>
 e && e.type === "weaponRule" && e.kind === "specializedAmmo" &&
 isWeaponCompatibleWithSpecializedAmmo(req.resolvedRule, e.params)
 );
 }
 if (req.kind === "projectileTypes") {
 const typeSet = new Set(req.types || []);
 for (const e of effs) {
 if (!e || e.type !== "weaponRule" || !e.params) continue;
 if (e.kind === "standardAmmo" && typeSet.has(String(e.params.ammoFamily || "").toLowerCase())) {
 return true;
 }
 if (e.kind === "specializedAmmo" && typeSet.has(String(e.params.projectileType || "").toLowerCase())) {
 return true;
 }
 if (e.kind === "areaAmmo") {
 const launcher = e.params.launcher || "";
 if (launcher && req.launcherName && normalizeName(launcher) === normalizeName(req.launcherName)) {
 return true;
 }
 if (launcher) {
 const launcherRule = itemRule(launcher);
 const lProj = (launcherRule?.effects || []).find(
 le => le && le.type === "weaponRule" && le.kind === "projectileTypes" && Array.isArray(le.params?.types)
 );
 if (lProj && lProj.params.types.length === 1 && typeSet.has(String(lProj.params.types[0] || "").toLowerCase())) {
 return true;
 }
 }
 }
 }
 return false;
 }
 if (req.kind === "grenade") {
 return effs.some(e =>
 e && e.type === "weaponRule" && e.kind === "explosive" &&
 (e.params?.explosiveKind === "grenade" || e.params?.explosiveKind === "thermalDetonator")
 );
 }
 return false;
}
function weaponHasCompatibleCarriedAmmo(session, rule) {
 const req = weaponAmmoRequirement(rule);
 if (!req) return true;
 if (!session || !Array.isArray(session.equipped)) return false;
 for (const entry of session.equipped) {
 if (!entry || entry.stored) continue;
 if ((Number(entry.quantity) || 1) <= 0) continue;
 if (req.kind === "standardAmmo" && normalizeName(entry.name) === normalizeName(req.ammoName)) {
 return true;
 }
 const ammoRule = itemRule(entry.name, entry);
 if (ammoRule && isInventoryItemCompatibleAmmo(ammoRule, req)) return true;
 }
 return false;
}
function weaponMissingAmmoNotice(session, rule) {
 if (!session || !rule || rule.category !== "Weapon") return "";
 if (!isEquipmentConsumptionTracked(session)) return "";
 const req = weaponAmmoRequirement(rule);
 if (!req) return "";
 if (weaponHasCompatibleCarriedAmmo(session, rule)) return "";
 return "No compatible " + req.label + " in inventory";
}
function weaponLoadedAmmoSpec(item) {
 if (!item?.loadedAmmo) return null;
 const ammoRule = itemRule(item.loadedAmmo);
 if (!ammoRule) return null;
 const eff = (ammoRule.effects || []).find(e => e?.type === "weaponRule" && (e.kind === "specializedAmmo" || e.kind === "standardAmmo"));
 if (!eff) return null;
 return { rule: ammoRule, effect: eff, params: eff.params || {}, isSpecialized: eff.kind === "specializedAmmo" };
}
function resolveWeaponDiceAndDamageType(item, rule, weaponProperties, traits, modeCtx) {
 const { versatile, useTwoHands, melee, isMonkWeapon, loadedAmmo } = modeCtx;
 const switchSpec = weaponProperties.switchSpec;
 const switchActiveType = !switchSpec ? ""
 : (typeof item.switchMode === "string" && switchSpec.types.includes(item.switchMode.toLowerCase()))
 ? item.switchMode.toLowerCase()
 : (item.switchMode ? switchSpec.types[0] : "");
 const switchActive = Boolean(switchActiveType);
 let dice = switchActive ? switchSpec.dice : (versatile && useTwoHands && melee ? versatile.dice : rule.dice);
 let die = switchActive ? switchSpec.die : (versatile && useTwoHands && melee ? versatile.die : rule.die);
 if (!switchActive && Number(loadedAmmo?.params?.overrideDice) > 0 && Number(loadedAmmo?.params?.overrideDie) > 0) {
 dice = Number(loadedAmmo.params.overrideDice);
 die = Number(loadedAmmo.params.overrideDie);
 }
 if (isMonkWeapon && !switchActive && traits.martialArtsDie && ((1 + traits.martialArtsDie) / 2) > (dice * (1 + die) / 2)) {
 dice = 1;
 die = traits.martialArtsDie;
 }
 const ammoOverrideType = loadedAmmo?.params?.overrideDamageType ? String(loadedAmmo.params.overrideDamageType).toLowerCase() : "";
 const damageType = weaponProperties.conversion?.params.damageType ||
 ammoOverrideType ||
 (switchActive ? switchActiveType : (rule.damage || "kinetic").toLowerCase());
 return { switchSpec, switchActiveType, switchActive, dice, die, damageType };
}
function buildWeaponBreakdowns(item, rule, calc) {
 const {
 ability, abilityMod, damageAbilityMod, effectiveProf, smart, smartSrc, nimanSrc, monkSrc, caSrc,
 recklessAmount, defensiveAmount, rageBonus, heavyDmgBonus, stanceHit, effMods
 } = calc;
 const abLabel = ability || "Strength";
 const defensiveSrc = { kind: "property", propertyKind: "weaponProperty", name: "Defensive" };
 const recklessSrc = { kind: "property", propertyKind: "weaponProperty", name: "Reckless" };
 const attackBreakdown = item.toHitOverride != null
 ? [
 { label: "Override", value: item.toHitOverride },
 ...(recklessAmount ? [{ label: "Reckless", value: recklessAmount, source: recklessSrc }] : []),
 ...(defensiveAmount ? [{ label: "Defensive", value: -defensiveAmount, source: defensiveSrc }] : [])
 ]
 : [
 { label: smart ? "Smart (" + abLabel + ")" : abLabel, value: abilityMod, ...smartSrc, ...nimanSrc, ...monkSrc, ...caSrc },
 ...(effectiveProf ? [{ label: smart ? "Smart Proficiency" : "Proficiency", value: effectiveProf, ...smartSrc }] : []),
 ...(item.attackBonus ? [{ label: "Item Bonus", value: item.attackBonus }] : []),
 ...(recklessAmount ? [{ label: "Reckless", value: recklessAmount, source: recklessSrc }] : []),
 ...(defensiveAmount ? [{ label: "Defensive", value: -defensiveAmount, source: defensiveSrc }] : []),
 ...(effMods.weaponAttackBonus ? [{ label: "Active Effects", value: effMods.weaponAttackBonus }] : [])
 ];
 const damageBreakdown = [
 ...(damageAbilityMod ? [{ label: smart ? "Smart (" + abLabel + ")" : abLabel, value: damageAbilityMod, ...smartSrc, ...nimanSrc, ...monkSrc, ...caSrc }] : []),
 ...(rule.flat ? [{ label: "Base", value: rule.flat }] : []),
 ...(item.damageBonus ? [{ label: "Item Bonus", value: item.damageBonus }] : []),
 ...(rageBonus ? [{ label: "Rage", value: rageBonus }] : []),
 ...(heavyDmgBonus ? [{ label: "Heavy", value: heavyDmgBonus, source: { kind: "property", propertyKind: "weaponProperty", name: "Heavy" } }] : []),
 ...(recklessAmount ? [{ label: "Reckless", value: recklessAmount, source: recklessSrc }] : []),
 ...(defensiveAmount ? [{ label: "Defensive", value: -defensiveAmount, source: defensiveSrc }] : []),
 ...(effMods.attackDamageBonus ? [{ label: "Active Effects", value: effMods.attackDamageBonus }] : []),
 ...(effMods.weaponDamageBonus ? [{ label: "Weapon Effects", value: effMods.weaponDamageBonus }] : [])
 ];
 const toHit = item.toHitOverride != null
 ? item.toHitOverride + stanceHit
 : (abilityMod + effectiveProf + (item.attackBonus || 0) + stanceHit + (effMods.weaponAttackBonus || 0));
 return { attackBreakdown, damageBreakdown, toHit };
}
function resolveWeaponMinRollThresholds(profile, session, rule, traits, calc) {
 const {
 dice, die, isTwoHandedMelee, isBlaster, proficient, raging, wepGroup,
 damageAbilityMod, rageBonus, heavyDmgBonus, enhancementDmgBonus, stanceDmg, effMods, item, cEffWep
 } = calc;
 const minRollMap = { 4: 2, 6: 2, 8: 3, 10: 4, 12: 5, 20: 8 };
 const dieFloor = minRollMap[die] || 0;
 const preGroupDmg = (cEffWep?.attackDamageMods || []).reduce((sum, am) => {
 if (!am.weaponGroup || !proficient || normalizeName(am.weaponGroup) !== normalizeName(wepGroup || "")) return sum;
 if (am.condition || am.oncePerRound || am.oncePerTurn) return sum;
 return sum + (Number.isFinite(am.damageBonus) ? am.damageBonus : 0);
 }, 0);
 const wepDmgFlat = damageAbilityMod + (rule.flat || 0) + (item.damageBonus || 0) + rageBonus + heavyDmgBonus + (enhancementDmgBonus || 0) + preGroupDmg + stanceDmg + (effMods.attackDamageBonus || 0) + (effMods.weaponDamageBonus || 0);
 const minTotal = dieFloor && dice ? (dieFloor * dice + wepDmgFlat) : 0;
 let minRollPerDie = 0;
 let minRollTotal = 0;
 let minRollSource = "";
 let minRollCondition = "";
 const minRollGrants = [];
 const pushGrant = (sourceName, condition, perDie, total) => {
 if (!(perDie > 0)) return;
 minRollGrants.push({
 sourceName: String(sourceName || "Minimum Roll Threshold").trim(),
 condition: String(condition || "").trim(),
 perDie,
 total,
 conditional: Boolean(String(condition || "").trim())
 });
 };
 const applyPrimary = (sourceName, condition, perDie, total) => {
 const isCond = Boolean(String(condition || "").trim());
 const primaryIsCond = Boolean(minRollCondition);
 if (!(perDie > 0)) return;
 if (!minRollPerDie) {
 minRollPerDie = perDie;
 minRollTotal = total;
 minRollSource = sourceName;
 minRollCondition = String(condition || "").trim();
 return;
 }
 if (!isCond && (primaryIsCond || perDie >= minRollPerDie)) {
 minRollPerDie = perDie;
 minRollTotal = total;
 minRollSource = sourceName;
 minRollCondition = "";
 } else if (isCond && primaryIsCond && perDie > minRollPerDie) {
 minRollPerDie = perDie;
 minRollTotal = total;
 minRollSource = sourceName;
 minRollCondition = String(condition || "").trim();
 }
 };
 let gwNote = "";
 const blasterNotes = [];
 if (proficient && isTwoHandedMelee && traits.minDamageThresholds.has("twoHandedMelee")) {
 applyPrimary("Great Weapon Style", "", dieFloor, minTotal);
 pushGrant("Great Weapon Style", "", dieFloor, minTotal);
 gwNote = dieFloor
 ? ("Great Weapon Style: min " + dieFloor + " per d" + die + " (min " + minTotal + " total)")
 : "Minimum roll threshold (Great Weapon Style)";
 }
 if (isBlaster) {
 if (traits.minDamageThresholds.has("blaster30ft")) {
 applyPrimary("Snapshot Style", "≤30 ft", dieFloor, minTotal);
 pushGrant("Snapshot Style", "≤30 ft", dieFloor, minTotal);
 blasterNotes.push(dieFloor
 ? ("Snapshot Style (≤30 ft): min " + dieFloor + " per d" + die + " (min " + minTotal + " total)")
 : "≤30 ft: minimum roll threshold (Snapshot Style)");
 }
 if (traits.minDamageThresholds.has("blaster")) {
 const blasterMinSrc = traits.minDamageThresholdSources?.get("blaster") || "Explosive";
 applyPrimary(blasterMinSrc, "", dieFloor, minTotal);
 pushGrant(blasterMinSrc, "", dieFloor, minTotal);
 blasterNotes.push(dieFloor
 ? (blasterMinSrc + ": min " + dieFloor + " per d" + die + " (min " + minTotal + " total)")
 : (blasterMinSrc + ": minimum roll threshold"));
 }
 }
 if (dieFloor > 0 && cEffWep?.attackDamageMods?.length) {
 const meleeWep = !isBlaster && !calc.thrownMode;
 for (const am of cEffWep.attackDamageMods) {
 if (!am.minDamageThreshold) continue;
 const sc = String(am.scope || "").toLowerCase();
 if (sc === "twohandedmelee" || sc === "closeblaster" || sc === "blaster30ft" || sc === "blaster") continue;
 if ((sc === "melee" || sc === "meleeweapon") && !meleeWep) continue;
 if ((sc === "ranged" || sc === "rangedweapon") && !isBlaster && !calc.thrownMode) continue;
 if (sc === "power" || sc === "explosive" || sc === "canister" || sc === "poison") continue;
 if (am.weaponGroup && (!proficient || normalizeName(am.weaponGroup) !== normalizeName(wepGroup || ""))) continue;
 if (am.when?.proficient === false && proficient) continue;
 if (am.when?.proficient === true && !proficient) continue;
 const explicitThr = (typeof am.minDamageThreshold === "number" && Number.isFinite(am.minDamageThreshold) && am.minDamageThreshold > 0) ? am.minDamageThreshold : dieFloor;
 const src = am.sourceName || am.source?.name || "Minimum Roll Threshold";
 const cond = am.condition ? String(am.condition) : "";
 const tot = dice ? (explicitThr * dice + wepDmgFlat) : 0;
 applyPrimary(src, cond, explicitThr, tot);
 pushGrant(src, cond, explicitThr, tot);
 }
 }
 return { minRollPerDie, minRollTotal, minRollSource, minRollCondition, minRollGrants, gwNote, blasterNotes };
}
function applyWeaponCombatEffects(profile, session, item, rule, weaponProperties, traits, cEff, state) {
 const {
 melee, ranged, isBlaster, thrownMode, versatile, isTwoHandedMelee, hasEmptyOffHand,
 ability, damageAbilityMod, wepGroup, proficient, prof,
 twoHanded, useTwoHands, light, heavy, doubleProp, baseStrReq, scores, modOf,
 hasFireMode, hasSaveFireMode, attackBreakdown, damageBreakdown, notes
 } = state;
 let { toHit, critMin, critDice } = state;
 let effWepDmgBonus = 0;
 let overrideDamageType = "";
 const overrideDamageTypeOptions = [];
  let meleeDisadv = false, noDisadvantage = false;
  const attackAdvantageSources = [], attackDisadvantageSources = [];
  if (!cEff) return { toHit, effWepDmgBonus, overrideDamageType, overrideDamageTypeOptions, mergedExtraDice: [], mergedAttackBonusDice: [], critMin, critDice, critFlatBonus: 0, critExtraDice: [], autoCritConditions: [], doubleRollTriggers: [], damageRollMode: "normal", tradeoffs: [], ignoresResistance: false, ignoresImmunity: false, downgradeImmunityToResistance: false, ignoresShieldAC: false, meleeDisadv, noDisadvantage, attackAdvantageSources, attackDisadvantageSources };
 const matchesWeaponSource = e => {
 const srcItem = e.source?.kind === "property" ? e.source.itemName : (e.source?.kind === "equipment" ? e.source.name : "");
 if (e.source?.itemId != null && item.id != null) return e.source.itemId === item.id;
 return !srcItem || normalizeName(srcItem) === normalizeName(item.name);
 };
 const fmtVal = v => {
 if (v == null) return "";
 if (typeof v === "number") return String(v);
 if (typeof v === "string") {
 return v.includes("{")
 ? interpolateRuleTokens(v, profile, session)
 : v;
 }
 if (typeof v === "object") {
 const parts = [];
 const evalPB = expr => {
 if (typeof expr === "number" && Number.isFinite(expr)) return Math.abs(expr);
 const s = String(expr || "").trim();
 if (/^PB$/i.test(s)) return prof;
 const m = s.match(/^([\d.]+)\s*\*\s*PB$/i);
 if (m) return Math.floor(Number(m[1]) * prof);
 const n = Number(s);
 return Number.isFinite(n) ? Math.abs(n) : s;
 };
 const rawSummary = v.summary || v.text || v.label ? String(v.summary || v.text || v.label) : "";
 const summaryTxt = rawSummary.includes("{")
 ? interpolateRuleTokens(rawSummary, profile, session)
 : rawSummary;
 const summaryCoversKind = (v.kind === "forgoAdvantage" && /^forgo advantage\b/i.test(summaryTxt))
 || (v.kind === "forgoProficiency" && /^forgo proficiency/i.test(summaryTxt));
 if (!summaryCoversKind) {
 if (v.kind === "forgoAdvantage") parts.push("forgo advantage");
 else if (v.kind === "forgoProficiency") parts.push("forgo proficiency bonus");
 }
 if (v.attackPenalty) parts.push("−" + evalPB(v.attackPenalty) + " attack");
 else if (v.attack) parts.push(String(v.attack) + " attack");
 if (v.damageBonus) parts.push("+" + evalPB(v.damageBonus) + " damage");
 else if (v.damage) parts.push(String(v.damage) + " damage");
 if (summaryTxt) parts.push(summaryTxt);
 return parts.join(" / ");
 }
 return "";
 };
 let ignoresResistance = false;
 const ignoresResistanceTypes = new Set();
 let ignoresImmunity = false;
 const ignoresImmunityTypes = new Set();
 let downgradeImmunity = false;
 const downgradeImmunityTypes = new Set();
 let ignoresShieldAC = false;
 let hasPmax = false;
 let hasPmin = false;
 const tradeoffs = [];
 const mergedExtraDice = [];
 const mergedAttackBonusDice = [];
 let burstGunningTradeoff = null;
 let burstLineOption = false;
 let burstLineSourceName = "";
 let rapidDoubleOneSet = false;
 let rapidDoubleSourceName = "";
 let burstAbilityModOnSaveSuccess = 0;
 let burstAbilityModOnSaveSuccessSource = "";
 const burstMaxSaveRolls = new Set();
 let burstMaxSaveRollsSource = "";
 const _cadenceLabels = {
 oncePerTurn: "once per turn",
 oncePerRound: "once per round",
 oncePerShortRest: "once per short rest",
 oncePerLongRest: "once per long rest",
 perDay: "per day",
 recharge: "recharge"
 };
 const skipGenericAmScopes = new Set(["explosive", "poison", "canister", "power", "twohandedmelee", "blasterover30ft", "rangedblasterover30", "doubleweapon", "versatileweapon", "dualmelee", "burstrapid", "opportunityattack"]);
 for (const am of cEff.attackDamageMods) {
 if (!matchesWeaponSource(am)) continue;
 const sc = String(am.scope || "").toLowerCase();
 if (sc === "burstrapid") {
 const hasBurst = hasFireMode("burst");
 const hasRapid = hasFireMode("rapid");
 if (hasBurst || hasRapid) {
 if (am.tradeoff) {
 const td = typeof am.tradeoff === "object"
 ? { ...am.tradeoff, scope: am.scope, sourceName: am.sourceName }
 : { kind: "custom", label: String(am.tradeoff), scope: am.scope, sourceName: am.sourceName };
 tradeoffs.push(td);
 burstGunningTradeoff = {
 ...td,
 dcPenalty: prof,
 burstDamageBonus: hasBurst ? prof : 0,
 rapidDamageBonus: hasRapid ? (2 * prof) : 0
 };
 }
 if (am.onMiss) {
 const missVal = am.onMiss === true || am.onMiss?.abilityMod === true
 ? Math.max(0, damageAbilityMod)
 : (typeof am.onMiss?.abilityMod === "string" ? Math.max(0, modifier(scores[am.onMiss.abilityMod] || 10)) : 0);
 if (missVal > burstAbilityModOnSaveSuccess) {
 burstAbilityModOnSaveSuccess = missVal;
 burstAbilityModOnSaveSuccessSource = am.sourceName || "";
 }
 }
 }
 continue;
 }
 if (skipGenericAmScopes.has(sc)) {
 if (am.tradeoff) {
 const powerAttackEligible =
 (sc === "twohandedmelee" && proficient && isTwoHandedMelee)
 || ((sc === "blasterover30ft" || sc === "rangedblasterover30") && proficient && isBlaster)
 || (sc === "doubleweapon" && proficient && doubleProp && melee && !thrownMode)
 || (sc === "versatileweapon" && proficient && melee && !thrownMode && versatile)
 || (sc === "dualmelee" && proficient && melee && !thrownMode && !twoHanded && !useTwoHands && (!session || hasDualMeleePowerAttackEligible(profile, session)));
 if (powerAttackEligible) {
 tradeoffs.push(typeof am.tradeoff === "object"
 ? { ...am.tradeoff, scope: am.scope, sourceName: am.sourceName }
 : { kind: "custom", label: String(am.tradeoff), scope: am.scope, sourceName: am.sourceName });
 }
 }
 continue;
 }
 if (((sc === "melee" || sc === "meleeweapon") && !melee) || ((sc === "ranged" || sc === "rangedweapon") && !ranged)) continue;
 if (sc === "thrown" && !thrownMode) continue;
 if (sc === "unarmed" && !/unarmed/i.test(item.name || "")) continue;
 if (sc === "unarmedorimprovised" && !/unarmed|improvised/i.test(String(item.name || "") + " " + String(rule?.classification || ""))) continue;
 if (sc === "twf" && (twoHanded || useTwoHands || !(light || traits.twfIgnoreLight))) continue;
 if (sc === "dwf" && !doubleProp) continue;
 if (sc === "blasterwithin30ft" && !(isBlaster && proficient)) continue;
 if (sc === "onehandedmeleeemptyoffhand" && !(melee && !thrownMode && !twoHanded && !useTwoHands && hasEmptyOffHand)) continue;
 if (sc === "onehandedsingleweapon") {
 const eqWeps = session ? (session.equipped || []).filter(it => it.equipped && itemRule(it.name, it)?.category === "Weapon") : [];
 const totalWepCount = eqWeps.reduce((n, w) => n + Math.max(1, (w.detached ? 2 : (itemEquippedQty(w)))), 0);
 if (!(proficient && !twoHanded && !useTwoHands && eqWeps.length <= 1 && totalWepCount <= 1)) continue;
 }
 if (am.ability && normalizeName(am.ability) !== normalizeName(ability)) continue;
 if (am.weaponGroup && (!proficient || normalizeName(am.weaponGroup) !== normalizeName(wepGroup || ""))) continue;
 if (am.when?.proficient === false && proficient) continue;
 if (am.when?.proficient === true && !proficient) continue;
 const cadenceKey = am.cadence || (am.oncePerTurn ? "oncePerTurn" : (am.oncePerRound ? "oncePerRound" : ""));
 const isLimitedCadence = Boolean(am.oncePerRound || am.oncePerTurn || (cadenceKey && cadenceKey !== "unlimited"));
  const amRm = String(am.rollMode || "").trim().toLowerCase();
  if (amRm === "advantage" || amRm === "disadvantage") {
   const rmLbl = String(am.label || am.sourceName || am.source?.name || "Feature").trim();
   if (!am.optional && !am.targetSpecific && !am.consumeEffectOnAttack && !am.condition) {
    const dst = amRm === "advantage" ? attackAdvantageSources : attackDisadvantageSources;
    if (rmLbl && !dst.includes(rmLbl)) dst.push(rmLbl);
   } else {
    const cn = am.note ? interpolateRuleTokens(String(am.note), profile, session) : `${rmLbl}: ${amRm === "advantage" ? "Advantage" : "Disadvantage"}${am.condition ? ` (${interpolateRuleTokens(String(am.condition), profile, session)})` : ""}`;
    if (cn && !notes.includes(cn)) notes.push(cn);
   }
  }
 if (!am.condition && !isLimitedCadence && Number.isFinite(am.attackBonus) && am.attackBonus !== 0) {
 toHit += am.attackBonus;
 if (item.toHitOverride == null) attackBreakdown.push({ label: am.sourceName || "Feature", value: am.attackBonus, source: am.source || (am.sourceName ? { name: am.sourceName } : null) });
 }
 if (!am.condition && !isLimitedCadence && Number.isFinite(am.damageBonus) && am.damageBonus !== 0) {
 effWepDmgBonus += am.damageBonus;
 damageBreakdown.push({ label: am.sourceName || "Feature", value: am.damageBonus, source: am.source || (am.sourceName ? { name: am.sourceName } : null) });
 }
 if (!am.condition && !isLimitedCadence && am.overrideDamageType) {
 if (typeof am.overrideDamageType === "string" && am.overrideDamageType.trim()) {
 overrideDamageType = am.overrideDamageType.trim().toLowerCase();
 } else if (Array.isArray(am.overrideDamageType)) {
 const ovOpts = am.overrideDamageType.map(t => String(t || "").trim().toLowerCase()).filter(Boolean);
 if (ovOpts.length === 1) {
 overrideDamageType = ovOpts[0];
 } else if (ovOpts.length > 1) {
 for (const t of ovOpts) {
 if (!overrideDamageTypeOptions.includes(t)) overrideDamageTypeOptions.push(t);
 }
 }
 }
 }
 let emittedLimitedNote = false;
 let emittedLimitedNoteTxt = "";
 if (isLimitedCadence) {
 if (am.note) {
 const evalAtkRaw = am.attackBonus != null
 ? (interpolateRuleTokens(String(am.attackBonus), profile, session))
 : null;
 const evalAtkNum = evalAtkRaw != null ? Number(String(evalAtkRaw).replace(/\u2212/g, "-")) : null;
 if (evalAtkNum === null || !Number.isFinite(evalAtkNum) || evalAtkNum > 0) {
 const noteTxt = interpolateRuleTokens(am.note, profile, session);
 if (!notes.includes(noteTxt)) notes.push(noteTxt);
 emittedLimitedNoteTxt = noteTxt;
 }
 emittedLimitedNote = true;
 } else {
 const cParts = [];
 if (Number.isFinite(am.attackBonus) && am.attackBonus !== 0) cParts.push(signed(am.attackBonus) + " attack");
 if (Number.isFinite(am.damageBonus) && am.damageBonus !== 0) cParts.push(signed(am.damageBonus) + (am.damageType ? " " + am.damageType : "") + " damage");
 if (cParts.length) {
 const cadLabel = _cadenceLabels[cadenceKey] || cadenceKey;
 notes.push(`${am.label || am.sourceName}: ${cParts.join(" / ")} (${cadLabel})`);
 }
 }
 }
 if (am.ignoresResistance) {
 if (am.ignoresResistance === true) {
 ignoresResistance = true;
 notes.push(`${am.sourceName}: ignores damage resistance`);
 } else if (Array.isArray(am.ignoresResistance) && am.ignoresResistance.length) {
 for (const dt of am.ignoresResistance) if (dt) ignoresResistanceTypes.add(String(dt).trim().toLowerCase());
 notes.push(`${am.sourceName}: ignores ${am.ignoresResistance.join("/")} resistance`);
 } else if (typeof am.ignoresResistance === "string") {
 ignoresResistanceTypes.add(am.ignoresResistance.trim().toLowerCase());
 notes.push(`${am.sourceName}: ignores ${am.ignoresResistance} resistance`);
 }
 }
 if (am.ignoresImmunity) {
 if (am.ignoresImmunity === true) {
 ignoresImmunity = true;
 notes.push(`${am.sourceName}: ignores damage immunity`);
 } else if (Array.isArray(am.ignoresImmunity) && am.ignoresImmunity.length) {
 for (const dt of am.ignoresImmunity) if (dt) ignoresImmunityTypes.add(String(dt).trim().toLowerCase());
 notes.push(`${am.sourceName}: ignores ${am.ignoresImmunity.join("/")} immunity`);
 } else if (typeof am.ignoresImmunity === "string") {
 ignoresImmunityTypes.add(am.ignoresImmunity.trim().toLowerCase());
 notes.push(`${am.sourceName}: ignores ${am.ignoresImmunity} immunity`);
 }
 }
 if (am.addAbilityMod) {
 if (sc !== "twf" || (!twoHanded && !useTwoHands && (light || traits.twfIgnoreLight))) {
 notes.push(`${am.sourceName}: add ability modifier to Two-Weapon Fighting off-hand damage`);
 }
 }
 if (am.addAbilityModToHit) {
 if (sc !== "dwf" || Boolean(doubleProp)) {
 notes.push(`${am.sourceName}: add ability modifier to Double-Weapon Fighting bonus attack roll`);
 }
 }
 if (am.extraDamageFormula && am.source?.kind !== "property" && !emittedLimitedNote) { const edf = fmtVal(am.extraDamageFormula); if (edf) notes.push(`${am.sourceName}: ${/^[+\-\u2212]/.test(edf) ? edf : "+" + edf} damage`); }
 if (am.viciousBonusOnMaxDie !== undefined && am.source?.kind !== "property") notes.push(`${am.sourceName}: +${am.viciousBonusOnMaxDie} on max damage die`);
 let projectedHeadlineAtkDie = false;
 if (am.attackBonusDie) {
 const parsedAtkDie = parseHeadlineAttackBonusDieMod(am, fmtVal);
 if (parsedAtkDie) {
 mergedAttackBonusDice.push(parsedAtkDie);
 projectedHeadlineAtkDie = true;
 } else {
 const abd = fmtVal(am.attackBonusDie);
 if (abd) {
 const prefix = /^[+\-\u2212]/.test(abd) ? abd : ("+" + abd);
 notes.push(`${am.label || am.sourceName}: ${prefix} to attack rolls`);
 }
 }
 }
 if (am.extraDice) {
 const parsedHead = parseHeadlineExtraDiceMod(am, fmtVal);
 if (parsedHead) {
 mergedExtraDice.push(parsedHead);
 } else {
 const ed = fmtVal(am.extraDice);
 if (ed) {
 const dt = am.damageType && String(am.damageType).trim().toLowerCase() !== "weapon" ? String(am.damageType).trim() : "";
 const hasDt = dt && ed.toLowerCase().includes(dt.toLowerCase());
 const extraLine = `${am.label || am.sourceName}: +${ed}${dt && !hasDt ? " " + dt : ""}`;
 const alreadyInLimitedNote = Boolean(emittedLimitedNoteTxt && emittedLimitedNoteTxt.toLowerCase().includes(extraLine.toLowerCase()));
 if (!alreadyInLimitedNote) notes.push(extraLine);
 }
 }
 }
 if (am.extraWeaponDice > 0) notes.push(`${am.label || am.sourceName}: +${am.extraWeaponDice} weapon ${am.extraWeaponDice === 1 ? "die" : "dice"}`);
 if (am.downgradeImmunityToResistance) {
 if (am.downgradeImmunityToResistance === true) {
 downgradeImmunity = true;
 notes.push(`${am.sourceName}: treats damage immunity as resistance`);
 } else if (Array.isArray(am.downgradeImmunityToResistance) && am.downgradeImmunityToResistance.length) {
 for (const dt of am.downgradeImmunityToResistance) if (dt) downgradeImmunityTypes.add(String(dt).trim().toLowerCase());
 notes.push(`${am.sourceName}: treats ${am.downgradeImmunityToResistance.join("/")} immunity as resistance`);
 } else if (typeof am.downgradeImmunityToResistance === "string") {
 downgradeImmunityTypes.add(am.downgradeImmunityToResistance.trim().toLowerCase());
 notes.push(`${am.sourceName}: treats ${am.downgradeImmunityToResistance} immunity as resistance`);
 }
 }
 if (am.ignoresShieldAC) {
 ignoresShieldAC = true;
 if (sc !== "onehandedmeleeemptyoffhand" || !traits.powerAttacks.has("versatileWeapon")) {
 notes.push(`${am.sourceName}: ignores target shield AC bonus`);
 }
 }
 if (am.damageRollMode === "pmax") {
 hasPmax = true;
 notes.push(`${am.sourceName}: roll damage twice, take higher`);
 } else if (am.damageRollMode === "pmin") {
 hasPmin = true;
 notes.push(`${am.sourceName}: roll damage twice, take lower`);
 }
 if (am.tradeoff && !(am.source?.kind === "property" && am.tradeoff.trigger)) {
 tradeoffs.push(typeof am.tradeoff === "object"
 ? { ...am.tradeoff, sourceName: am.sourceName }
 : { kind: "custom", label: String(am.tradeoff), sourceName: am.sourceName });
 const tr = fmtVal(am.tradeoff);
 if (tr) notes.push(am.sourceName + ": " + tr);
 }
 if (am.condition && !emittedLimitedNote && !projectedHeadlineAtkDie && !(am.source?.kind === "property" && am.extraDamageFormula)) { const cd = fmtVal(am.condition); if (cd) notes.push(`${am.sourceName}: ${cd}`); }
 }
 for (const wr of cEff.weaponRules) {
 if (wr.kind === "enhancedStrikes") {
 if (wr.params?.scope === "extraMonkWeapons" && traits.extraMonkWeapons?.has(normalizeName(rule?.name || item?.name || ""))) {
 notes.push(`${wr.sourceName}: ${wr.params?.name || "Counts as enhanced"}`);
 }
 continue;
 }
 if (wr.kind === "naturalWeapon" || wr.kind === "unarmedDie" || wr.kind === "chosenMonkWeapons" || wr.kind === "firestorm") continue;
 if (!matchesWeaponSource(wr)) continue;
 if (wr.weaponGroup && normalizeName(wr.weaponGroup) !== normalizeName(wepGroup || "")) continue;
 if (wr.scope === "blaster" && !(ranged && /blaster/i.test(String(rule?.classification || "") + " " + String(wepGroup || "") + " " + String(item?.subcategory || "") + " " + String(item?.name || "")))) continue;
 if (wr.kind === "reach" && wr.params?.bonusFeet) {
 if (wr.weaponGroup) continue;
 if (wr.scope === "unarmed" || wr.params?.unarmedOnly) continue;
 if (melee) notes.push(`${wr.sourceName}: +${wr.params.bonusFeet} ft reach${wr.params.onYourTurnOnly ? " on your turn" : ""}`);
 continue;
 }
 if (wr.kind === "meleeDisadvantage") {
 if (melee) {
 meleeDisadv = true;
 notes.push(`${wr.sourceName}: ${wr.params?.name || "Melee attacks have disadvantage"}`);
 }
 continue;
 }
 if (wr.kind === "noDisadvantage") {
 const reqProps = Array.isArray(wr.params?.requireAnyProperty) ? wr.params.requireAnyProperty : null;
 const propOk = !reqProps || !reqProps.length || reqProps.some(p => {
 const pn = normalizeName(p);
 if (pn === "heavy") return Boolean(heavy);
 if (pn === "strength") return Boolean(baseStrReq > 0 || weaponProperties?.strengthMin > 0);
 return false;
 });
 if (propOk) {
 noDisadvantage = true;
 notes.push(`${wr.sourceName}: ${wr.params?.name || "Attack rolls cannot suffer from disadvantage"}`);
 }
 continue;
 }
 if (wr.kind === "shiiChoPush") {
 notes.push("Shii-Cho: push 5 ft (Strength DC " + (8 + toHit) + ")");
 continue;
 }
 if (wr.kind === "djemSoStrBonus" && ability === "Strength") {
 const hf = Math.max(1, Math.floor(Math.max(modOf("Wisdom"), modOf("Charisma")) / 2));
 notes.push("Djem So: +" + hf + " to one Strength attack");
 continue;
 }
 if (wr.kind === "oneHanded" && proficient) {
 const stepUp = Number(wr.params?.strengthStepUp || 1);
 const maxStr = Number(wr.params?.maxStrength || 21);
 const oneHandStr = baseStrReq ? Math.min(maxStr, baseStrReq + 2 * stepUp) : Number(wr.params?.strengthBase || 11);
 const unmet1H = scores.Strength < oneHandStr;
 notes.push(`${wr.sourceName}: 1H wield (Strength ${oneHandStr}${unmet1H ? " unmet" : ""}, normal range only)`);
 continue;
 }
 if (wr.kind === "saveConversion" && wr.source?.kind !== "property" && wr.source?.kind !== "weaponProperty") {
 const sc = String(wr.params?.scope || "").toLowerCase();
 if ((sc === "melee" && !melee) || (sc === "ranged" && !ranged)) continue;
 const saveAb = wr.params?.ability || "Dexterity";
 notes.push(`${wr.sourceName}: may replace attack with DC ${8 + toHit} ${saveAb} save (adv/disadv flips save)`);
 continue;
 }
 if (!wr.params?.name) continue;
 notes.push(`${wr.sourceName}: ${wr.params.name}`);
 }
 let lowestCritBase = critMin;
 let totalCritDelta = 0;
 let critFlatBonus = 0;
 let doubleAbilityModApplied = false;
 const critExtraDice = [];
 const autoCritConditions = [];
 const seenAutoCrit = new Set();
 const hasFuriousThrowCrit = Boolean(thrownMode && proficient && (cEff.weaponRules || []).some(wr => wr.kind === "furiousThrow"));
 for (const cm of cEff.critMods) {
 if (!matchesWeaponSource(cm)) continue;
 const csc = String(cm.scope || "").toLowerCase();
 const meleeCritEligible = melee || (hasFuriousThrowCrit && cm.source?.kind === "class");
 if ((csc === "melee" && !meleeCritEligible) || (csc === "ranged" && !ranged)) continue;
 if (csc === "melee_dex" && !(melee && ability === "Dexterity")) continue;
 if (csc === "unarmed" && !/unarmed/i.test(item.name || "")) continue;
 if (csc === "burstrapid" && !hasSaveFireMode) continue;
 if (csc === "power" || csc === "canister" || csc === "explosive" || csc === "poison") continue;
 if (cm.weaponGroup && (!proficient || normalizeName(cm.weaponGroup) !== normalizeName(wepGroup || ""))) continue;
 if (Number.isFinite(cm.critMin) && cm.critMin < lowestCritBase) {
 lowestCritBase = Math.max(16, cm.critMin);
 }
 const delta = Number(cm.critRangeDelta);
 if (Number.isFinite(delta) && delta > 0 && cm.source?.kind !== "property") {
 totalCritDelta += delta;
 }
 if (cm.source?.kind !== "property" && Number.isFinite(cm.brutalDice)) {
 critDice += cm.brutalDice;
 const label = cm.source?.kind === "class" && normalizeName(cm.sourceName) === "berserker" ? "Brutal Critical" : cm.sourceName;
 notes.push(label + ": +" + cm.brutalDice + (cm.brutalDice === 1 ? " crit die" : " crit dice"));
 }
 if (cm.critExtraDice && typeof cm.critExtraDice === "object") {
 const dc = Number(cm.critExtraDice.diceCount);
 const ds = Number(cm.critExtraDice.dieSize);
 if (Number.isFinite(dc) && dc > 0 && Number.isFinite(ds) && ds > 0) {
 const dt = cm.critExtraDice.damageType || "";
 critExtraDice.push({ diceCount: dc, dieSize: ds, ...(dt ? { damageType: dt } : {}), sourceName: cm.sourceName });
 notes.push(`${cm.sourceName}: +${dc}d${ds}${dt ? " " + dt : ""} on crit`);
 }
 }
 if (cm.autoCritCondition) {
 const condList = Array.isArray(cm.autoCritCondition) ? cm.autoCritCondition : [cm.autoCritCondition];
 for (const ac of condList) {
 const acStr = String(ac || "").trim();
 if (!acStr) continue;
 const acKey = acStr.toLowerCase() + "|" + (Number.isFinite(cm.maxRangeFeet) ? cm.maxRangeFeet : "");
 if (!seenAutoCrit.has(acKey)) {
 seenAutoCrit.add(acKey);
 autoCritConditions.push({
 condition: acStr,
 ...(Number.isFinite(cm.maxRangeFeet) ? { maxRangeFeet: cm.maxRangeFeet } : {}),
 sourceName: cm.sourceName
 });
 notes.push(`${cm.sourceName}: auto-crit vs ${acStr}${Number.isFinite(cm.maxRangeFeet) ? " (≤" + cm.maxRangeFeet + " ft)" : ""}`);
 }
 }
 }
 if (Number.isFinite(Number(cm.critFlatBonus)) && Number(cm.critFlatBonus) !== 0) {
 const fb = Number(cm.critFlatBonus);
 critFlatBonus += fb;
 notes.push(`${cm.sourceName}: +${fb} damage on crit`);
 }
 if (typeof cm.critBonusFormula === "string" && cm.critBonusFormula.trim()) {
 const rawFormula = cm.critBonusFormula.trim();
 const interp = interpolateRuleTokens(rawFormula, profile, session);
 const evalNum = Number(String(interp).trim());
 if (Number.isFinite(evalNum) && evalNum !== 0) {
 critFlatBonus += evalNum;
 notes.push(`${cm.sourceName}: +${evalNum} damage on crit`);
 } else {
 notes.push(`${cm.sourceName}: +${interp} damage on crit`);
 }
 }
 if (cm.doubleAbilityMod) {
 if (!doubleAbilityModApplied && Number.isFinite(damageAbilityMod) && damageAbilityMod !== 0) {
 critFlatBonus += damageAbilityMod;
 doubleAbilityModApplied = true;
 }
 notes.push(`${cm.sourceName}: double ability modifier on crit`);
 }
 if (Array.isArray(cm.maxDamageOnSaveRoll)) {
 const hasOtherMaxOn1 = cEff.critMods.some(other => {
 if (other === cm || !Array.isArray(other.maxDamageOnSaveRoll) || !other.maxDamageOnSaveRoll.includes(1)) return false;
 if (!matchesWeaponSource(other)) return false;
 const osc = String(other.scope || "").toLowerCase();
 if (osc === "power" || osc === "canister" || osc === "explosive" || osc === "poison") return false;
 if ((osc === "melee" && !melee) || (osc === "ranged" && !ranged)) return false;
 if (osc === "burstrapid" && !hasSaveFireMode) return false;
 if (other.weaponGroup && (!proficient || normalizeName(other.weaponGroup) !== normalizeName(wepGroup || ""))) return false;
 return true;
 });
 const rolls = (hasOtherMaxOn1 && Array.isArray(cm.stackMaxDamageOnSaveRoll)) ? cm.stackMaxDamageOnSaveRoll : cm.maxDamageOnSaveRoll;
 if (hasSaveFireMode && (csc === "burstrapid" || Boolean(cm.weaponGroup))) {
 for (const r of rolls) if (Number.isFinite(Number(r))) burstMaxSaveRolls.add(Number(r));
 if (cm.sourceName) burstMaxSaveRollsSource = cm.sourceName;
 } else {
 notes.push(`${cm.sourceName}: max damage on natural ${rolls.join(" or ")} save`);
 }
 }
 if (cm.burstLineOption && hasFireMode("burst")) {
 burstLineOption = true;
 if (cm.sourceName) burstLineSourceName = cm.sourceName;
 }
 if (cm.rapidDoubleOneSet && hasFireMode("rapid")) {
 rapidDoubleOneSet = true;
 if (cm.sourceName) rapidDoubleSourceName = cm.sourceName;
 }
 }
 critMin = Math.max(16, lowestCritBase - totalCritDelta);
 if (critMin < 20) {
 const critIdx = notes.findIndex(n => /^Crit\s+\d+/.test(n));
 if (critIdx >= 0) notes[critIdx] = "Crit " + critMin + "–20";
 else notes.push("Crit " + critMin + "–20");
 }
 const damageRerollRules = [];
 for (const rr of cEff.rerollRules) {
 const rrScope = String(rr.scope || "").toLowerCase();
 if (rrScope === "damage" || rrScope === "weapondamage" || rrScope === "meleedamage" || rrScope === "rangeddamage") {
 if (rrScope === "meleedamage" && !melee) continue;
 if (rrScope === "rangeddamage" && !ranged) continue;
 if (rr.weaponGroup && (!proficient || normalizeName(rr.weaponGroup) !== normalizeName(wepGroup || ""))) continue;
 damageRerollRules.push({
 ...rr,
 sourceName: rr.sourceName || rr.source?.name || "Reroll",
 condition: rr.condition ? String(rr.condition) : "",
 summary: formatRerollRuleNote(rr, profile, session, "damage roll")
 });
 continue;
 }
 if (rr.scope === "melee" && !melee) continue;
 if (rr.scope === "ranged" && !ranged) continue;
 if (!rr.scope || rr.scope === "attack" || rr.scope === "melee" || rr.scope === "ranged" || rr.scope === "d20") {
 if (Array.isArray(rr.abilities) && rr.abilities.length && !rr.abilities.some(a => normalizeName(a) === normalizeName(ability))) continue;
 notes.push(formatRerollRuleNote(rr, profile, session, "attack roll"));
 }
 }
 const doubleRollTriggers = [];
 for (const drt of (cEff.doubleRollTriggers || [])) {
 if (!matchesWeaponSource(drt)) continue;
 const dsc = String(drt.scope || "").toLowerCase();
 if (dsc && dsc !== "attack" && dsc !== "weapon" && dsc !== "melee" && dsc !== "ranged" && dsc !== "all") continue;
 if ((dsc === "melee" && !melee) || (dsc === "ranged" && !ranged)) continue;
 if (drt.weaponGroup && (!proficient || normalizeName(drt.weaponGroup) !== normalizeName(wepGroup || ""))) continue;
 doubleRollTriggers.push({ ...drt });
 }
 for (const ct of cEff.combatTraits || []) {
 if (ct && ct.kind === "noDisadvVsAnalyzedTarget") {
 noDisadvantage = true;
 notes.push(`${ct.sourceName || "Targeted Analysis"}: Attack rolls against your Critical Analysis target cannot suffer from disadvantage`);
 }
 }
 const damageRollMode = (hasPmax && hasPmin) ? "normal" : (hasPmax ? "pmax" : (hasPmin ? "pmin" : "normal"));
 const burstRapid = hasSaveFireMode ? {
 gunningTradeoff: burstGunningTradeoff,
 burstLineOption,
 burstLineSourceName,
 rapidDoubleOneSet,
 rapidDoubleSourceName,
 maxDamageOnSaveRoll: [...burstMaxSaveRolls].sort((a, b) => a - b),
 maxDamageOnSaveRollSourceName: burstMaxSaveRollsSource,
 abilityModForSaveSuccess: burstAbilityModOnSaveSuccess,
 abilityModForSaveSuccessSourceName: burstAbilityModOnSaveSuccessSource
 } : null;
 return {
 burstRapid,
 toHit,
 effWepDmgBonus,
 mergedExtraDice,
 mergedAttackBonusDice,
 critMin,
 critDice,
 critFlatBonus,
 critExtraDice,
 autoCritConditions,
 doubleRollTriggers,
 damageRerollRules,
 damageRollMode,
 tradeoffs,
 ignoresResistance: ignoresResistance ? true : (ignoresResistanceTypes.size ? [...ignoresResistanceTypes] : false),
 ignoresImmunity: ignoresImmunity ? true : (ignoresImmunityTypes.size ? [...ignoresImmunityTypes] : false),
 downgradeImmunityToResistance: downgradeImmunity ? true : (downgradeImmunityTypes.size ? [...downgradeImmunityTypes] : false),
 ignoresShieldAC,
 overrideDamageType,
 overrideDamageTypeOptions,
  meleeDisadv, noDisadvantage, attackAdvantageSources, attackDisadvantageSources };
}
function weaponStats(profile, item, raging, session = null) {
 if (item === "unarmed") return unarmedWeaponStats(profile, raging, session);
 const { rule, modalModes, modalModeName } = activeWeaponRule(item);
 if (!rule || rule.category !== "Weapon") return null;
 const isSpecialWeapon = !rule.dice || !rule.die;
 const activeEnhancements = session ? weaponEnhancementEffectsFor(session, item) : [];
 const mergedEnh = mergeWeaponEnhancementProperties(rule.properties || [], activeEnhancements);
 const props = mergedEnh.properties;
 const weaponProperties = weaponPropertyProfile(props);
 const rawLoadedAmmo = weaponLoadedAmmoSpec(item);
 const loadedAmmoActive = (rawLoadedAmmo?.isSpecialized && isWeaponCompatibleWithSpecializedAmmo(rule, rawLoadedAmmo.params)) ? rawLoadedAmmo : null;
 const loadedAmmoDisplay = loadedAmmoActive || (rawLoadedAmmo && !rawLoadedAmmo.isSpecialized && isInventoryItemCompatibleAmmo(rawLoadedAmmo.rule, weaponAmmoRequirement(rule)) ? rawLoadedAmmo : null);
 const hasFireMode = mode => weaponProperties.modes.some(entry => entry.params.mode === mode);
 const hasSaveFireMode = hasFireMode("burst") || hasFireMode("rapid");
 const isBlaster = (() => {
 const cls = [
 rule.classification, rule.weaponCategory, rule.category, rule.weaponGroup,
 item?.classification, item?.weaponCategory, item?.category, item?.weaponGroup
 ].filter(Boolean).join(" ");
 if (/blaster/i.test(cls)) return true;
 if (/(vibroweapon|lightweapon|thrown)/i.test(cls)) return false;
 const isRangedStruct = Boolean(
 weaponProperties.rangeSpec ||
 item?.isRanged === true ||
 item?.ranged === true ||
 rule.isRanged === true ||
 rule.ranged === true
 );
 const isMeleeStruct = Boolean(item?.isMelee === true || item?.melee === true || rule.isMelee === true || rule.melee === true);
 if (isRangedStruct && !isMeleeStruct && !weaponProperties.thrown) {
 if ((Number(weaponProperties.reload) || 0) > 0 || hasFireMode("burst") || hasFireMode("rapid") || hasFireMode("auto")) {
 return true;
 }
 }
 return false;
 })();
 const cEff = resolveCombatEffects(profile, session);
 const cEffWep = session ? cEff : null;
 const wDefTraitsAll = resolveDefenseEffects(profile, session).combatTraits;
 const wDefTraits = session ? wDefTraitsAll : [];
 const finesseGrantRule = (cEffWep?.weaponRules || []).find(wr => {
 if (wr.kind !== "finesseGrant") return false;
 const excludes = wr.params?.excludeProperties || [];
 return !excludes.some(ex => props.some(p => normalizeName(p) === normalizeName(ex) || p.toLowerCase().startsWith(String(ex).toLowerCase())));
 });
 const finesse = Boolean(weaponProperties.finesse || finesseGrantRule);
 const versatile = weaponProperties.versatile;
 const hasThrowAnything = Boolean((cEffWep?.weaponRules || []).some(wr => wr.kind === "throwAnything") && /(Lightweapon|Vibroweapon)/i.test(rule.classification || "") && isWeaponProficient(profile, session, rule));
 const thrown = Boolean(weaponProperties.thrown || hasThrowAnything);
 const light = weaponProperties.lightWeapon;
 const interlocking = Boolean(weaponProperties.interlocking);
 const detached = Boolean(interlocking && item.detached);
 const doubleProp = detached ? null : weaponProperties.doubleProp;
 const reach = weaponProperties.reachBonus > 0;
 const twoHanded = weaponProperties.twoHanded;
 const hasOversized = wDefTraits.some(ct => ct.kind === "oversized");
 const oversizedHeavy = Boolean(hasOversized && /(Lightweapon|Vibroweapon)/i.test(rule.classification || "") && !weaponProperties.dexterityMin && !light);
 const matchesOwnEquipmentRule = wr => {
 if (wr.source?.kind !== "equipment") return false;
 if (wr.source?.itemId != null && item.id != null) return wr.source.itemId === item.id;
 return normalizeName(wr.source?.name || "") === normalizeName(item.name || "");
 };
 const ownUnconditionalWeaponRules = (rule.effects || []).filter(e => e.type === "weaponRule" && !e.when);
 const activeOwnWeaponRules = (cEffWep?.weaponRules || []).filter(matchesOwnEquipmentRule);
 const ownWeaponRules = [...ownUnconditionalWeaponRules, ...activeOwnWeaponRules];
 const noAttackRollRule = ownWeaponRules.find(wr => wr.kind === "noAttackRoll") || null;
 const noAttackRoll = Boolean(noAttackRollRule);
 const noAttackRollLabel = noAttackRollRule?.params?.label || "No attack roll";
 const ruleReloadShots = ownWeaponRules.reduce((max, wr) => (wr.kind === "reload" && Number(wr.params?.shots) > max) ? Number(wr.params.shots) : max, 0);
 const baseReload = weaponProperties.reload || ruleReloadShots || 0;
 const reloadMods = (cEffWep?.weaponRules || []).filter(wr => {
 if (wr.kind !== "reloadMod") return false;
 if (wr.source?.kind === "equipment" && !matchesOwnEquipmentRule(wr)) return false;
 const sc = String(wr.scope || "").trim();
 if (!sc || sc === "all" || sc === "weapon") return true;
 if (sc === "blaster") return isBlaster;
 if (sc === "fixed") return Boolean(weaponProperties.fixed);
 const wName = String(item?.name || rule?.name || "");
 if (sc === "integratedGrenadeLauncher") return /grenade\s*launcher/i.test(wName);
 if (sc === "integratedProjector") return /projector/i.test(wName);
 if (sc === "integratedRocketLauncher") return /rocket\s*launcher/i.test(wName);
 return false;
 });
 let effectiveReload = baseReload;
 if (effectiveReload > 0 && reloadMods.length) {
 let reloadMult = 1;
 let reloadDelta = 0;
 for (const rm of reloadMods) {
 const mult = Number(rm.params?.multiplier ?? rm.multiplier);
 const delta = Number(rm.params?.delta ?? rm.delta);
 if (Number.isFinite(mult) && mult > 0) reloadMult *= mult;
 if (Number.isFinite(delta) && delta !== 0) reloadDelta += delta;
 }
 effectiveReload = Math.max(1, Math.round(effectiveReload * reloadMult) + reloadDelta);
 }
 const reloadActionOnly = ownWeaponRules.some(wr => wr.kind === "reloadActionOnly");
 const noFreeHandReload = Boolean(
 (cEffWep?.weaponRules || []).some(wr =>
 (wr.kind === "noFreeHandReload" || (wr.kind === "reload" && wr.params?.noFreeHand)) &&
 (!wr.scope || (wr.scope === "blaster" && isBlaster))
 )
 );
 const noAbilityDamage = ownWeaponRules.some(wr => wr.kind === "noAbilityDamage");
 const charStrStepRules = (cEffWep?.weaponRules || []).filter(wr => wr.kind === "reduceStrengthReqStep" && wr.source?.kind !== "equipment");
 const itemStrStepRules = activeOwnWeaponRules.filter(wr => wr.kind === "reduceStrengthReqStep");
 const itemStrSteps = itemStrStepRules.reduce((s, wr) => s + Number(wr.params?.steps || 1), 0);
 const deployReqRule = ownWeaponRules.find(wr => wr.kind === "requiresDeployUnlessStr") || null;
 const projectileTypes = new Set();
 for (const wr of ownWeaponRules) {
 if (wr.kind === "projectileTypes" && Array.isArray(wr.params?.types)) {
 for (const pt of wr.params.types) projectileTypes.add(String(pt || "").toLowerCase());
 }
 }
 const heavy = weaponProperties.heavy || oversizedHeavy;
 const reload = effectiveReload ? ("Reload " + effectiveReload) : "";
 const ammoProp = weaponProperties.ammunition
 ? (weaponProperties.ammunition.ammoType + (weaponProperties.rangeSpec ? " (range " + weaponProperties.rangeSpec.text + ")" : ""))
 : (weaponProperties.specialRange ? ("special (" + weaponProperties.specialRange + ")") : "");
 const shield = session ? equippedUnanchoredShield(session) : null;
 const hasPhysicalShield = shieldOccupiesHand(shield);
 const hasStrProp = Boolean(weaponProperties.strengthMin);
 const canGripTwoHands = Boolean((versatile || doubleProp || (hasStrProp && !twoHanded)) && !hasPhysicalShield);
 const useTwoHands = Boolean(canGripTwoHands && (doubleProp ? (item.twoHanded !== false) : Boolean(item.twoHanded)));
 const thrownMode = Boolean(thrown && item.thrownMode);
 const ranged = isBlaster || thrownMode;
 const melee = !ranged;
 const scores = effectiveScores(profile, session);
 const c = session ? conditionState(session, profile) : null;
 const modOf = ab => c ? effectiveModifier(profile, session, ab, c) : modifier(scores[ab]);
 const traits = characterTraits(profile, session);
 const effMods = session ? activeEffectModifiers(profile, session) : { critRangeBonus: 0, nimanForceMelee: false };
 const ignoreStrRule = (cEffWep?.weaponRules || []).find(wr => {
 if (wr.kind !== "ignoreStrengthReq") return false;
 const scope = wr.params?.scope || "";
 if (scope === "twoHandedNonFixedBlaster" && !(isBlaster && twoHanded && !weaponProperties.fixed)) return false;
 if (wr.params?.requiresProne && !c?.prone) return false;
 return true;
 }) || null;
 const ignoreStrengthReq = Boolean(ignoreStrRule);
 const ignoreStrengthReqSource = ignoreStrRule?.sourceName || ignoreStrRule?.source?.name || "";
 const abState = resolveWeaponAbilityAndSmart(profile, session, item, rule, weaponProperties, {
 isBlaster, melee, finesse, twoHanded, scores, modOf, traits, effMods, raging, cEffWep, wDefTraits, noAbilityDamage
 });
 const {
 isMighty, isMonkWeapon, hasFirestorm, canChooseStrDex, ability, nimanApplied, nimanLabel,
 conjuredAbilityApplied,
 criticalAnalysisApplied, abilityMod, damageAbilityMod, punyCapped, fragileCapped,
 proficient, smart, effectiveProf, smartSrc, nimanSrc, monkSrc, caSrc
 } = abState;
 const reqState = resolveWeaponRequirements(scores, traits, rule, weaponProperties, {
 isBlaster, twoHanded, useTwoHands, light, versatile, hasOversized, wDefTraits, itemStrSteps, ignoreStrengthReq, ignoreStrengthReqSource, charStrStepRules, itemStrStepRules
 });
 const {
 dexReq, dexShort, baseStrReq, effectiveStrReq, strShort, propertyOverrides,
 undersizedBlocked, undersizedVers2H, pintsizedBlocked, pintsized2H
 } = reqState;
 const improvisedMeleeRule = ranged ? (cEffWep?.weaponRules || []).find(wr =>
 (wr.kind === "firestorm" && isBlaster && proficient) ||
 wr.kind === "improvisedMelee" ||
 Boolean(wr.params?.improvisedMelee)
 ) || null : null;
 let improvisedMelee = null;
 if (improvisedMeleeRule) {
 const dieOrder = ["1d4", "1d6", "1d8", "1d10", "1d12"];
 let bestDie = "1d4";
 let bestMax = 4;
 for (const wr of (cEffWep?.weaponRules || [])) {
 const cand = wr.params?.improvisedDie || (wr.kind === "improvisedWeapon" ? wr.params?.die : "");
 const m = /^(\d+)d(\d+)$/i.exec(String(cand || "").trim());
 if (m) {
 const mx = Number(m[1]) * Number(m[2]);
 if (mx > bestMax) { bestMax = mx; bestDie = Number(m[1]) + "d" + Number(m[2]); }
 }
 }
 const stepUps = (cEffWep?.weaponRules || []).filter(wr => wr.kind === "improvisedDieStepUp" && wr.source?.kind !== "property").reduce((s, wr) => s + Number(wr.params?.steps || 1), 0);
 if (stepUps > 0) {
 const idx = dieOrder.indexOf(bestDie);
 if (idx >= 0) bestDie = dieOrder[Math.min(dieOrder.length - 1, idx + stepUps)];
 }
 const dm = /^(\d+)d(\d+)$/i.exec(bestDie) || ["1d4", "1", "4"];
 improvisedMelee = {
 label: "Improvised Melee",
 dice: Number(dm[1]),
 die: Number(dm[2]),
 dieText: bestDie,
 damageType: "kinetic",
 ability: "Strength",
 ammoCost: 0,
 proficient: true,
 sourceName: improvisedMeleeRule.sourceName || improvisedMeleeRule.source?.name || ""
 };
 }
 const diceState = resolveWeaponDiceAndDamageType(item, rule, weaponProperties, traits, {
 versatile, useTwoHands, melee, isMonkWeapon, loadedAmmo: loadedAmmoActive
 });
 const { switchSpec, switchActiveType, switchActive, dice, die, damageType } = diceState;
 const enhancementDmgBonus = mergedEnh.applied.reduce((s, a) => s + (Number(a.damageBonus) || 0), 0);
 const defensiveAmount = weaponDefenseEntry(session, item, weaponProperties)?.weaponDefense.amount || 0;
 const recklessAmount = weaponRecklessEntry(session, item, weaponProperties)?.weaponReckless.amount || 0;
 const heavyDmgBonus = (heavy && ability === "Strength") ? Math.max(1, Math.floor(damageAbilityMod / 2)) : 0;
 const stanceHit = recklessAmount - defensiveAmount;
 const stanceDmg = recklessAmount - defensiveAmount;
 const rageSyn = resolveRageDamageSynergies(profile, session, { combatEffects: cEffWep, skipCasting: true });
 const { hasFocusedRage, hasRangedStrRage, hasFuriousThrow } = rageSyn;
 const hasReturningAttacks = Boolean(cEffWep?.weaponRules?.some(wr => wr.kind === "returningAttacks"));
 const rageEligible = raging && rageSyn.isWeaponEligible({ melee, ranged, thrownMode, proficient, ability });
 const rageBonus = rageEligible ? rageSyn.rageDamage : 0;
 const wepGroup = weaponClassOf(modalModeName || item.name);
 const ownedFocusGroups = ownedWeaponFocusGroups(profile, session);
 const ownedSupGroups = ownedWeaponSupremacyGroups(profile, session);
 const hasFocus = Boolean(proficient && wepGroup && ownedFocusGroups.has(wepGroup));
 const hasSupremacy = Boolean(proficient && wepGroup && ownedSupGroups.has(wepGroup));
 const { attackBreakdown, damageBreakdown, toHit: baseToHit } = buildWeaponBreakdowns(item, rule, {
 ability, abilityMod, damageAbilityMod, effectiveProf, smart, smartSrc, nimanSrc, monkSrc, caSrc,
 recklessAmount, defensiveAmount, rageBonus, heavyDmgBonus, stanceHit, effMods
 });
 for (const enh of mergedEnh.applied) {
 if (enh.damageBonus) {
 damageBreakdown.push({ label: enh.name, value: enh.damageBonus, source: { kind: "equipment", name: enh.name } });
 }
 }
 const prof = profile.proficiency || 2;
 const notes = [];
 if (!proficient) notes.push("Not proficient");
 if (punyCapped) notes.push("Puny (Strength bonus capped at +3)");
 if (fragileCapped) notes.push("Fragile (Strength bonus capped at +3)");
 if (undersizedBlocked) notes.push("Undersized: cannot use non-light two-handed martial weapons");
 if (undersizedVers2H) notes.push("Undersized: must wield in two hands");
 if (pintsizedBlocked) notes.push("Pintsized: cannot wield two-handed or versatile weapons");
 if (pintsized2H) notes.push("Pintsized: must wield in two hands");
 if (nimanApplied) notes.push((nimanLabel || "Niman") + " (" + ability + ")");
 if (conjuredAbilityApplied) notes.push((rule._conjuredAbilityLabel || rule.name || "Conjured Weapon") + " (" + ability + ")");
 if (Array.isArray(rule._conjuredNotes)) {
 for (const cn of rule._conjuredNotes) {
 if (cn && !notes.includes(cn)) notes.push(cn);
 }
 }
 if (criticalAnalysisApplied) notes.push("Critical Analysis (" + ability + ")");
 if (traits.sneakAttack && (finesse || !melee)) notes.push("Sneak Attack +" + traits.sneakAttack);
 const totalCritBonus = (effMods.critRangeBonus || 0) + weaponProperties.keen;
 if (totalCritBonus > 0) notes.push("Crit " + Math.max(16, 20 - totalCritBonus) + "–20");
 if (heavyDmgBonus > 0) notes.push("Heavy (+" + heavyDmgBonus + " Strength damage)");
 if (isMighty) notes.push("Mighty (Strength or Dexterity)");
 let baseCritDice = 0;
 for (const effect of weaponProperties.brutal) {
 baseCritDice += effect.brutalDice;
 notes.push(effect.property + ": +" + effect.brutalDice + (effect.brutalDice === 1 ? " crit die" : " crit dice"));
 }
 if (weaponProperties.vicious > 0) notes.push("Vicious +" + weaponProperties.vicious + " on max die");
 if (smart) notes.push("Smart (" + smart.dexScore + "/+" + smart.proficiencyBonus + ")");
 if (switchSpec) notes.push("Switch (" + switchSpec.dice + "d" + switchSpec.die + " " + switchSpec.types.join("/") + ")");
 if (weaponProperties.returning) notes.push("Returning (returns to hand after thrown attack)");
 else if (thrown && hasReturningAttacks) notes.push("Returning Attacks (returns to hand after thrown attack)");
 if (weaponProperties.silent) notes.push("Silent (Dexterity (Stealth) vs. Wisdom (Perception) to stay hidden on ranged attack)");
 if (weaponProperties.specialized) notes.push("Specialized (" + weaponProperties.specialized + ")");
 if (thrown) notes.push("Thrown" + (weaponProperties.rangeSpec ? " (range " + weaponProperties.rangeSpec.text + ")" : (hasThrowAnything ? " (range 20/60, Throw Anything)" : "")));
 if (hasFirestorm) notes.push("Firestorm (Strength or Dexterity within 30 ft)");
 if (thrown && proficient && hasFuriousThrow) notes.push("Furious Throw (Rage & Reckless Attack apply to thrown attacks)");
 if (dexShort) notes.push("Dexterity " + dexReq + " unmet");
 if (strShort) {
 notes.push("Strength " + effectiveStrReq + " unmet");
 if (weaponProperties.modes.some(m => weaponProperties.strengthBlocksFireModes.includes(m.params.mode))) {
 notes.push("Burst/Penetrating/Rapid unavailable (Strength requirement unmet)");
 }
 } else if (baseStrReq > 0 && ignoreStrengthReq) {
 notes.push((ignoreStrengthReqSource || "Mount") + ": Strength " + baseStrReq + " requirement ignored");
 }
 if (deployReqRule) {
 const reqMin = Number(deployReqRule.params?.minScore) || 19;
 const depName = normalizeName(deployReqRule.params?.activeEffect || "");
 const isDeployed = Boolean(depName && (session?.effects || []).some(e => normalizeName(e.name) === depName));
 if (!isDeployed && scores.Strength < reqMin) {
 notes.push("Must deploy before firing (Strength " + reqMin + " unmet)");
 }
 }
 const groupReachByLabel = new Map();
 for (const wr of (cEffWep?.weaponRules || [])) {
 if (wr.kind !== "reach" || !wr.weaponGroup || !proficient || !wr.params?.bonusFeet) continue;
 if (normalizeName(wr.weaponGroup) !== normalizeName(wepGroup || "")) continue;
 const lbl = wr.params.label || wr.sourceName || "Reach";
 groupReachByLabel.set(lbl, Math.max(groupReachByLabel.get(lbl) || 0, Number(wr.params.bonusFeet) || 0));
 }
 let groupReachBonus = 0;
 const groupReachTags = [];
 for (const [lbl, ft] of groupReachByLabel.entries()) {
 groupReachBonus += ft;
 groupReachTags.push(lbl + " +" + ft + " ft");
 }
 const totalReachFt = 5 + weaponProperties.reachBonus + groupReachBonus;
 if (groupReachBonus > 0) notes.push("Reach " + totalReachFt + " ft (" + groupReachTags.join(", ") + ")");
 else if (reach) notes.push("Reach " + totalReachFt + " ft");
 if (reload) notes.push(reload);
 if (ammoProp) notes.push(ammoProp);
 else if (weaponProperties.rangeSpec && !thrown) notes.push("Range " + weaponProperties.rangeSpec.text + " ft");
 const isTwoHandedMelee = melee && twoHanded && /Vibroweapon|Lightweapon/i.test(rule.classification || "");
 const minRollState = resolveWeaponMinRollThresholds(profile, session, rule, traits, {
 dice, die, isTwoHandedMelee, isBlaster, proficient, raging, wepGroup,
 damageAbilityMod, rageBonus, heavyDmgBonus, enhancementDmgBonus, stanceDmg, effMods, item, cEffWep
 });
 const { minRollPerDie, minRollTotal, minRollSource, minRollCondition, minRollGrants = [] } = minRollState;
 const minRollNotes = [];
 if (minRollState.gwNote) { notes.push(minRollState.gwNote); minRollNotes.push(minRollState.gwNote); }
 if (proficient && isTwoHandedMelee && traits.powerAttacks.has("twoHandedMelee")) {
 notes.push("Power: −" + prof + " attack / +" + (2 * prof) + " damage");
 }
 if ((ranged || thrownMode) && traits.noCloseRangedDisadv) notes.push("No 5-ft disadvantage");
 if (ranged || thrownMode) {
 if (traits.noLongRangeDisadv) notes.push("No long-range disadvantage");
 const groupCoverSteps = new Map();
 if (proficient && wepGroup) {
 for (const ct of wDefTraits) {
 if (ct.kind === "coverReduction" && ct.weaponGroup && normalizeName(ct.weaponGroup) === normalizeName(wepGroup) && (ct.range === "<=30 ft" || ct.range === ">30 ft")) {
 const step = Number.isFinite(Number(ct.value)) && Number(ct.value) > 0 ? Number(ct.value) : 1;
 groupCoverSteps.set(ct.range, (groupCoverSteps.get(ct.range) || 0) + step);
 }
 }
 }
 const closeCoverSteps = (traits.coverReductions.get("<=30 ft") || 0) + (groupCoverSteps.get("<=30 ft") || 0);
 const farCoverSteps = (traits.coverReductions.get(">30 ft") || 0) + (groupCoverSteps.get(">30 ft") || 0);
 if (closeCoverSteps > 0) notes.push("≤30 ft cover −" + closeCoverSteps);
 if (farCoverSteps > 0) notes.push(">30 ft cover −" + farCoverSteps);
 }
 if (isBlaster) {
 for (const bn of minRollState.blasterNotes) { notes.push(bn); minRollNotes.push(bn); }
 if (proficient && traits.powerAttacks.has("blasterOver30ft")) {
 notes.push(">30 ft −" + prof + " attack / +" + (2 * prof) + " damage");
 }
 }
 const isAreaProjectile = projectileTypes.has("canister") || projectileTypes.has("projectortank") || projectileTypes.has("flechetteclip") || projectileTypes.has("flechettemag");
 const isExplosiveProjectile = projectileTypes.has("missile") || projectileTypes.has("rocket");
 if (session && (isAreaProjectile || isExplosiveProjectile)) {
 const hasCanMax1 = isAreaProjectile && Boolean(cEffWep?.critMods?.some(cm => String(cm.scope || "").toLowerCase() === "canister" && Array.isArray(cm.maxDamageOnSaveRoll)));
 const hasExpMax1 = isExplosiveProjectile && Boolean(cEffWep?.critMods?.some(cm => String(cm.scope || "").toLowerCase() === "explosive" && Array.isArray(cm.maxDamageOnSaveRoll)));
 const areaSingular = projectileTypes.has("canister") ? "canister" : "projector tank/flechette";
 const areaPlural = projectileTypes.has("canister") ? "canisters" : "projector tanks/flechettes";
 const expSingular = (projectileTypes.has("rocket") && !projectileTypes.has("missile")) ? "rocket" : "missile";
 const expPlural = (projectileTypes.has("rocket") && !projectileTypes.has("missile")) ? "rockets" : "missiles";
 if (hasCanMax1) notes.push("Area Style: " + areaPlural + " natural 1 save = max damage");
 if (hasExpMax1) notes.push("Explosives Style: " + expPlural + " natural 1 save = max damage");
 const canDcInt = 8 + prof + modifier(scores.Intelligence);
 if (isAreaProjectile && cEffWep?.attackDamageMods?.some(am => am.scope === "canister" && am.tradeoff)) {
 notes.push("Area Mastery: " + areaSingular + " DC " + canDcInt + " (if higher)");
 notes.push("Area Mastery: " + areaPlural + " cover −1 step (ignore 1/4)");
 notes.push("Area Mastery: " + areaPlural + " −" + prof + " DC for +" + prof + " damage");
 }
 if (isExplosiveProjectile && cEffWep?.attackDamageMods?.some(am => am.scope === "explosive" && am.tradeoff)) {
 notes.push("Explosives Mastery: " + expSingular + " DC " + canDcInt + " (if higher)");
 notes.push("Explosives Mastery: " + expPlural + " −" + prof + " DC for +" + prof + " damage");
 }
 }
 for (const enh of mergedEnh.applied) {
 const eParts = [enh.damageBonus ? ("+" + enh.damageBonus + " damage") : "", enh.grantedLabel || ""].filter(Boolean).join(", ");
 if (eParts) notes.push(enh.name + ": " + eParts + " (" + enh.duration + ")");
 }
 const rawActivePoisons = session ? weaponPoisonEffectsFor(session, item) : [];
 const hasPoisonStyleMax1 = Boolean(cEffWep?.critMods?.some(cm => String(cm.scope || "").toLowerCase() === "poison" && Array.isArray(cm.maxDamageOnSaveRoll)));
 const hasPoisonMastery = Boolean(cEffWep?.attackDamageMods?.some(am => String(am.scope || "").toLowerCase() === "poison" && am.tradeoff));
 const poisonMasteryDc = 8 + prof + modifier(scores.Intelligence || 10);
 const activePoisons = rawActivePoisons.map(ce => {
 const pp = ce.poison || {};
 const baseSaveDC = Number(pp.saveDC) || 14;
 const masteryUpgraded = Boolean(hasPoisonMastery && poisonMasteryDc > baseSaveDC);
 const saveDC = masteryUpgraded ? poisonMasteryDc : baseSaveDC;
 const saveAbility = pp.saveAbility || "Constitution";
 const damage = pp.damage || "2d4 poison";
 const halfOnSuccess = pp.halfOnSuccess !== false;
 const shotsMax = Number(pp.shotsMax) || 0;
 const shotsRemaining = shotsMax > 0 ? Math.max(0, Number(pp.shotsRemaining ?? shotsMax)) : 0;
 const duration = ce.duration || "1 minute";
 const tradeoffText = hasPoisonMastery ? ("−" + prof + " DC for +" + (2 * prof) + " damage") : "";
 const pBits = [
 "DC " + saveDC + " " + saveAbility + (masteryUpgraded ? " (Poisoner Mastery)" : ""),
 damage + (halfOnSuccess ? " (half on success)" : ""),
 shotsMax > 0 ? (shotsRemaining + "/" + shotsMax + " shots") : "",
 duration,
 hasPoisonStyleMax1 ? "Roll of 1 on save = max damage" : "",
 hasPoisonMastery ? "+1 hit/ammo · " + tradeoffText : ""
 ].filter(Boolean);
 notes.push((ce.name || "Poison") + ": " + pBits.join(" · "));
 return {
 id: ce.id || "",
 name: ce.name || "Poison",
 saveDC,
 baseSaveDC,
 saveAbility,
 damage,
 halfOnSuccess,
 shotsMax,
 shotsRemaining,
 duration,
 masteryUpgraded,
 nat1Max: hasPoisonStyleMax1,
 extraHit: hasPoisonMastery,
 tradeoffText,
 source: ce.source || { kind: "equipment", name: ce.name || "Poison" }
 };
 });
 const standardAmmo = weaponStandardAmmoSpec(rule);
 if (loadedAmmoActive) {
 const ap = loadedAmmoActive.params;
 const ammoBits = [];
 if (ap.overrideDice > 0 && ap.overrideDie > 0) {
 ammoBits.push(ap.overrideDice + "d" + ap.overrideDie + " " + (ap.overrideDamageType || "kinetic") + " on hit");
 } else if (ap.overrideDamageType) {
 ammoBits.push("deals " + ap.overrideDamageType + " damage");
 }
 if (ap.areaHazard) ammoBits.push(ap.areaHazard);
 else if (ap.saveAbility && ap.saveDC) {
 const trigPrefix = ap.hitOrMiss
 ? ("hit or miss" + (ap.blastRadiusFeet ? " (" + ap.blastRadiusFeet + "-ft radius)" : "") + ": ")
 : (ap.blastRadiusFeet ? ("hit (" + ap.blastRadiusFeet + "-ft radius): ") : "hit ");
 ammoBits.push(trigPrefix + "DC " + ap.saveDC + " " + ap.saveAbility + " save or " + (ap.extraDamage || "") + (ap.onFailCondition ? " + " + ap.onFailCondition : "") + (ap.halfOnSuccess ? " (half on success)" : ""));
 }
 if (ap.onHitNote) ammoBits.push("hit: " + ap.onHitNote);
 if (ap.specialNote) ammoBits.push(ap.specialNote);
 if (ap.zeroHpEffect) ammoBits.push("0 HP: " + ap.zeroHpEffect);
 if (ap.note) ammoBits.push(ap.note);
 if (ammoBits.length) notes.push(loadedAmmoActive.rule.name + ": " + ammoBits.join(" · "));
 if (ap.gunningEligible && cEffWep) {
 if (cEffWep.critMods?.some(cm => String(cm.scope || "").toLowerCase() === "burstrapid" && Array.isArray(cm.maxDamageOnSaveRoll))) {
 notes.push("Gunning Style: specialized ammo natural 1 save = max damage");
 }
 if (cEffWep.attackDamageMods?.some(am => String(am.scope || "").toLowerCase() === "burstrapid" && am.tradeoff)) {
 notes.push("Gunning Mastery: extends to specialized ammo saves");
 }
 }
 }
 if (thrownMode && traits.noThrownLongRangeDisadv && !notes.includes("No long-range disadvantage")) notes.push("No long-range disadvantage");
 if ((thrownMode || thrown) && wDefTraitsAll.some(ct => ct.kind === "thrownFreeDrawAndStep")) {
 notes.push("Throwing Style: free draw & 5 ft step without opportunity attacks on thrown attack");
 }
 if (proficient && doubleProp && traits.powerAttacks.has("doubleWeapon")) {
 if (melee && !thrownMode) notes.push("Power: −" + prof + " attack / +" + (useTwoHands || twoHanded ? Math.floor(prof * 1.5) : prof) + " damage");
 notes.push("Twin-Blade Mastery: max damage die grants +1 to next attack");
 }
 if (proficient && melee && !twoHanded && !useTwoHands && traits.powerAttacks.has("dualMelee") && (!session || hasDualMeleePowerAttackEligible(profile, session))) {
 notes.push("Dual-wield power: −" + prof + " attack / +" + prof + " damage");
 }
 if (hasFocus) notes.push(wepGroup + " Focus (+1 damage)");
 if (hasSupremacy) notes.push(wepGroup + " Supremacy (+1 hit)");
 if (twoHanded && Boolean(proficient && (cEffWep?.weaponRules || []).some(wr => wr.kind === "ignoreTwoHanded"))) {
 notes.push("Titan's Power: ignore two-handed");
 }
 const onMissEffects = [];
 for (const am of (cEffWep?.attackDamageMods || [])) {
 if (!am.onMiss) continue;
 const sc = String(am.scope || "").toLowerCase();
 if ((sc === "meleeweapon" || sc === "melee") && !melee) continue;
 if ((sc === "rangedweapon" || sc === "ranged") && !ranged) continue;
 if (sc === "power" || sc === "explosive" || sc === "canister" || sc === "poison") continue;
 if (sc === "burstrapid" && !(hasFireMode("burst") || hasFireMode("rapid"))) continue;
 if (am.weaponGroup && (!proficient || normalizeName(am.weaponGroup) !== normalizeName(wepGroup || ""))) continue;
 if (am.when?.proficient === false && proficient) continue;
 if (am.when?.proficient === true && !proficient) continue;
 if (typeof am.onMiss === "string") {
 const missVal = Math.max(0, modifier(scores[am.onMiss] || 10));
 const dt = am.sameDamageType === false && am.damageType ? am.damageType : damageType;
 onMissEffects.push({ abilityMod: am.onMiss, damage: missVal, damageType: dt, sourceName: am.sourceName || "Miss damage" });
 notes.push((am.sourceName || "Miss damage") + ": miss deals " + missVal + " " + dt + " damage");
 } else if (typeof am.onMiss === "object") {
 const om = am.onMiss;
 const dt = om.damageType || (om.sameDamageType !== false ? damageType : "");
 const parts = [];
 let computedVal = null;
 if (om.abilityMod) {
 computedVal = om.abilityMod === true
 ? Math.max(0, damageAbilityMod)
 : Math.max(0, modifier(scores[om.abilityMod] || 10));
 parts.push(computedVal + (dt ? " " + dt : "") + " damage");
 } else if (om.damageFormula) {
 parts.push(om.damageFormula + (dt ? " " + dt : "") + " damage");
 } else if (om.halfDamage) {
 parts.push("half damage" + (dt ? " (" + dt + ")" : ""));
 }
 if (om.condition) parts.push("inflicts " + om.condition);
 if (om.endsEffect) parts.push("ends " + om.endsEffect);
 if (om.note && !parts.length) parts.push(om.note);
 onMissEffects.push({ ...om, ...(computedVal !== null ? { damage: computedVal } : {}), ...(dt ? { damageType: dt } : {}), sourceName: am.sourceName || "Miss effect" });
 if (parts.length && sc !== "burstrapid") {
 notes.push((am.sourceName || "Miss effect") + ": miss " + (om.abilityMod || om.damageFormula || om.halfDamage ? "deals " : "") + parts.join(", "));
 }
 }
 }
 const isLightWep = /Lightweapon/i.test(rule.classification || "");
 const isVibroWep = /Vibroweapon/i.test(rule.classification || "");
 if ((isBlaster && traits.weaponExpertBlasterAdv) || (isLightWep && traits.weaponExpertLightAdv) || (isVibroWep && traits.weaponExpertVibroAdv)) {
 notes.push("Weapon Expert: 1/turn advantage on damage roll");
 }
 if (modalModeName) notes.push("Mode: " + modalModeName);
 for (const wd of effMods.weaponDamageDice || []) notes.push(wd);
 if (melee && effMods.auraHatredBonus > 0) notes.push("+" + effMods.auraHatredBonus + " (Aura of Hatred, 1st hit/rd)");
 if (effMods.sharpshooterBonus > 0) notes.push("+" + effMods.sharpshooterBonus + " hit (Sharpshooter's Routine, 1st/turn)");
 const quarryEffectOn = (session?.effects || []).some(e => normalizeName(e.name) === "ranger's quarry" || normalizeName(e.name) === "ranger’s quarry");
 if (traits.rangersQuarry && quarryEffectOn) {
 notes.push("+1" + traits.rangersQuarry + " (Ranger’s Quarry, once per turn)");
 } else if (quarryEffectOn && session && hasSplashclassImprovement(profile, session, "Scout")) {
 notes.push("+1d4 (Splashclass Ranger’s Quarry, once per turn)");
 }
 if (classLevelOf(profile, "Scout") >= 20) {
 const fsIntMod = modifier(effectiveScores(profile, session).Intelligence);
 notes.push("Foe Slayer (" + signed(fsIntMod) + " hit or damage, once per turn)");
 }
 for (const wn of archetypePassiveSummary(profile, session).weaponNotes || []) notes.push(wn);
 if (session) {
 for (const cn of resolveContextualNotes(profile, session, "attacks")) {
 if (cn.ability && normalizeName(cn.ability) === normalizeName(ability)) {
 notes.push(cn.source + ": " + cn.text);
 }
 }
 }
 const hasUnifiedSpeciesCrit = Boolean(cEffWep?.critMods?.some(cm => cm.source?.kind === "species" && cm.brutalDice));
 if (melee && traits.savageAttacks && !hasUnifiedSpeciesCrit) notes.push("Savage Attacks (+1 crit die)");
 if (detached) notes.push("Detached (2 weapons)");
 const _shOffHand = session ? equippedUnanchoredShield(session) : null;
 const _equippedWepCount = session
 ? (session.equipped || []).filter(eq => eq.equipped && itemRule(eq.name, eq)?.category === "Weapon")
 .reduce((n, eq) => n + Math.max(1, eq.detached ? 2 : (itemEquippedQty(eq))), 0)
 : 1;
 const hasEmptyOffHand = !shieldOccupiesHand(_shOffHand) && _equippedWepCount <= 1;
 const applied = applyWeaponCombatEffects(profile, session, item, rule, weaponProperties, traits, cEff, {
 melee, ranged, isBlaster, thrownMode, versatile, isTwoHandedMelee, hasEmptyOffHand,
 ability, damageAbilityMod, wepGroup, proficient, prof,
 twoHanded, useTwoHands, light, heavy, doubleProp, baseStrReq, scores, modOf,
 hasFireMode, hasSaveFireMode,
 toHit: baseToHit,
 critMin: Math.max(16, 20 - totalCritBonus),
 critDice: baseCritDice,
 attackBreakdown, damageBreakdown, notes
 });
 const { burstRapid = null, toHit, effWepDmgBonus, overrideDamageType = "", overrideDamageTypeOptions = [], mergedExtraDice = [], mergedAttackBonusDice = [], critMin, critDice, critFlatBonus = 0, critExtraDice = [], autoCritConditions = [], doubleRollTriggers = [], damageRerollRules = [], damageRollMode = "normal", tradeoffs = [], ignoresResistance = false, ignoresImmunity = false, downgradeImmunityToResistance = false, ignoresShieldAC = false, meleeDisadv, noDisadvantage, attackAdvantageSources = [], attackDisadvantageSources = [] } = applied;
 const effectiveDamageType = overrideDamageType || damageType;
 const baseDice = dice;
 const mergedHeadline = applyHeadlineExtraDice(dice, die, effectiveDamageType, mergedExtraDice, damageBreakdown);
 const finalDice = mergedHeadline.dice;
 const headlineExtraDice = mergedHeadline.headlineExtraDice;
 if (traits.powerAttacks.has("versatileWeapon")) {
 if (melee && !thrownMode && (twoHanded || useTwoHands)) {
 notes.push("Versatile Mastery: hit forces Strength save DC " + (8 + toHit) + " (push 5 ft & step in)");
 } else if (melee && !thrownMode && !twoHanded && !useTwoHands && hasEmptyOffHand) {
 notes.push("Versatile Mastery: 1/turn pull target's shield (empty off-hand)");
 }
 if (proficient && melee && !thrownMode && versatile) {
 notes.push("Power: −" + prof + " attack / +" + (useTwoHands ? Math.floor(prof * 1.5) : prof) + " damage");
 }
 }
 const conjuredBonusDmg = Number.isFinite(Number(rule._conjuredBonusDamage)) ? Number(rule._conjuredBonusDamage) : 0;
 if (conjuredBonusDmg !== 0) {
 const cLabel = rule._conjuredBonusDamageLabel || rule.name || "Conjured Weapon";
 damageBreakdown.push({ label: cLabel, value: conjuredBonusDmg, ...(rule._conjuredSource ? { source: rule._conjuredSource } : {}) });
 }
 const infusedWep = session ? resolveInfusedEquipmentBonus(profile, session, item) : null;
 if (infusedWep && infusedWep.bonus > 0) {
 attackBreakdown.push({ label: infusedWep.sourceName, value: infusedWep.bonus });
 damageBreakdown.push({ label: infusedWep.sourceName, value: infusedWep.bonus });
 notes.push(infusedWep.sourceName + " (+" + infusedWep.bonus + " attack & damage)");
 }
 const wepOv = getElementOverride(session, "weapon", item.id || item.name, item.name);
 let finalToHit = toHit + (infusedWep?.bonus || 0);
 let finalBonus = damageAbilityMod + (rule.flat || 0) + (item.damageBonus || 0) + conjuredBonusDmg + rageBonus + heavyDmgBonus + enhancementDmgBonus + stanceDmg + (effMods.attackDamageBonus || 0) + (effMods.weaponDamageBonus || 0) + effWepDmgBonus + (mergedHeadline.extraBonus || 0) + (infusedWep?.bonus || 0);
 let finalAttackBreakdown = attackBreakdown;
 let finalDamageBreakdown = damageBreakdown;
 let finalDamageOverride = item.damageOverride || (!(dice > 0 && die > 0) ? "Special" : null);
 let hasManualOverride = Boolean(
 item.attackBonus ||
 item.damageBonus ||
 (item.toHitOverride !== null && item.toHitOverride !== undefined && Number.isFinite(Number(item.toHitOverride))) ||
 (typeof item.damageOverride === "string" && item.damageOverride.trim())
 );
 if (wepOv) {
 if (wepOv.toHitOverride !== null && wepOv.toHitOverride !== undefined && Number.isFinite(Number(wepOv.toHitOverride))) {
 finalToHit = Number(wepOv.toHitOverride);
 finalAttackBreakdown = [{ label: "Manual Override", value: finalToHit }];
 hasManualOverride = true;
 } else if (Number.isFinite(Number(wepOv.toHitBonus)) && Number(wepOv.toHitBonus) !== 0) {
 const thb = Number(wepOv.toHitBonus);
 finalToHit += thb;
 finalAttackBreakdown = [...attackBreakdown, { label: "Manual", value: thb }];
 hasManualOverride = true;
 }
 if (Number.isFinite(Number(wepOv.damageBonus)) && Number(wepOv.damageBonus) !== 0) {
 const db = Number(wepOv.damageBonus);
 finalBonus += db;
 finalDamageBreakdown = [...damageBreakdown, { label: "Manual", value: db }];
 hasManualOverride = true;
 }
 if (typeof wepOv.damageOverride === "string" && wepOv.damageOverride.trim()) {
 finalDamageOverride = wepOv.damageOverride.trim();
 hasManualOverride = true;
 }
 if (typeof wepOv.note === "string" && wepOv.note.trim()) {
 notes.push("Manual override: " + wepOv.note.trim());
 hasManualOverride = true;
 }
 const wepBypassSum = formatElementRestrictionBypassSummary(wepOv);
 if (wepBypassSum) {
 notes.push("Manual override: " + wepBypassSum);
 hasManualOverride = true;
 }
 }
 const attackBonusDice = applyHeadlineAttackBonusDice(mergedAttackBonusDice, finalAttackBreakdown);
 const dedupedNotes = [];
 const seenNotes = new Set();
 for (const n of notes) {
 const key = String(n || "").trim().toLowerCase();
 if (!key || seenNotes.has(key)) continue;
 seenNotes.add(key);
 dedupedNotes.push(n);
 }
 return {
 name: item.name,
 toHit: finalToHit,
 attackBonusDice,
 toHitDisplay: formatToHitDisplay(finalToHit, attackBonusDice),
 baseDice,
 dice: finalDice, die,
 headlineExtraDice,
 type: effectiveDamageType,
 overrideDamageType: overrideDamageType || null,
 overrideDamageTypeOptions,
 bonus: finalBonus,
 hasManualOverride,
 modalModes, modalModeName, interlocking, detached, canGripTwoHands, hasFocus, hasSupremacy, wepGroup,
 switchSpec, switchActive, switchActiveType, strShort, defensiveAmount, recklessAmount, canChooseStrDex, hasFirestorm, strDexRangeFt: hasFirestorm ? 30 : 0, hasRangedStrRage, rageBonus, heavyDmgBonus,
 enhancementDmgBonus, activeEnhancements: mergedEnh.applied, activePoisons, loadedAmmo: loadedAmmoDisplay ? loadedAmmoDisplay.rule.name : "", loadedAmmoIsSpecialized: Boolean(loadedAmmoActive), standardAmmo,
 effectiveProperties: props,
 effectiveStrengthReq: effectiveStrReq, propertyOverrides, improvisedMelee, burstRapid,
 weaponProperties, critDice, critFlatBonus, critExtraDice, autoCritConditions, doubleRollTriggers, damageRerollRules, damageRollMode, tradeoffs, reloadMods, onMissEffects, ignoresResistance, ignoresImmunity, downgradeImmunityToResistance, ignoresShieldAC,
 abilityMod,
 override: finalDamageOverride,
 melee, ranged, finesse, versatile, useTwoHands, twoHanded, light, thrown, thrownMode,
 reach, reload, effectiveReload, reloadActionOnly, noFreeHandReload, noAttackRoll, noAttackRollLabel, noAbilityDamage, doubleProp, proficient, ability,
 heavy,
 disadvantage: noDisadvantage ? false : (dexShort || strShort || meleeDisadv || undersizedBlocked || pintsizedBlocked),
 critMin,
 minRollPerDie,
 minRollTotal,
 minRollSource,
 minRollCondition,
 minRollGrants,
 minRollNotes,
  isBlaster, attackAdvantageSources, attackDisadvantageSources, attackBreakdown: finalAttackBreakdown,
 damageBreakdown: finalDamageBreakdown,
 notes: dedupedNotes
 };
}
function formatWeaponToHitDisplay(stats, extraPenalty = 0, extraBonusDice = null) {
 if (!stats) return "+0";
 const pen = Number(extraPenalty) || 0;
 const extraDice = Array.isArray(extraBonusDice) ? extraBonusDice.filter(Boolean) : [];
 if (!pen && !extraDice.length && stats.toHitDisplay) return String(stats.toHitDisplay);
 const base = (Number(stats.toHit) || 0) - pen;
 const baseDice = Array.isArray(stats.attackBonusDice) ? stats.attackBonusDice : [];
 const mergedDice = extraDice.length ? baseDice.concat(extraDice) : baseDice;
 if (mergedDice.length) {
 return formatToHitDisplay(base, mergedDice);
 }
 return signed(base);
}
function formatWeaponAttackBreakdownTerm(t, signedFn = signed) {
 if (!t) return null;
 if (t.die || t.dice) {
 const rawDie = String(t.die || t.dice).trim();
 if (!rawDie) return null;
 const isNeg = t.sign === "-" || t.sign === "\u2212" || rawDie.startsWith("-") || rawDie.startsWith("\u2212");
 const cleanDie = rawDie.replace(/^[+\u2212-]/, "");
 return {
 label: t.label || "Bonus die",
 value: (isNeg ? "\u2212" : "+") + cleanDie,
 signed: true,
 ...(t.source ? { source: t.source } : {})
 };
 }
 if (t.value === null || t.value === undefined || !Number.isFinite(Number(t.value))) return null;
 return {
 label: t.label || "Modifier",
 value: signedFn(Number(t.value)),
 signed: true,
 ...(t.source ? { source: t.source } : {})
 };
}
function formatWeaponRiderAdjustedDamage(stats, riderMods, opts = {}) {
 const o = opts && typeof opts === "object" ? opts : {};
 const isCrit = Boolean(o.isCrit);
 const diceMult = Math.max(1, Number(o.diceMultiplier) || 1);
 const damageChange = Number(o.damageChange) || 0;
 const hasSpecialNoDice = Boolean(o.hasSpecialNoDice);
 const includeConditionalMinRoll = Boolean(o.includeConditionalMinRoll);
 const rm = riderMods && typeof riderMods === "object" ? riderMods : null;
 if (rm && rm.damageMultiplier === 0) return "0 damage (no damage on hit)";
 const extraTerms = Array.isArray(rm?.extraDamageTerms) ? rm.extraDamageTerms : [];
 const hasMult = Boolean(rm && rm.damageMultiplier != null && Number.isFinite(Number(rm.damageMultiplier)) && Number(rm.damageMultiplier) !== 1);
 const multSuffix = hasMult ? (" \u00D7" + rm.damageMultiplier) : "";
 const scaleTerms = (list, doubles) => list.map(t => ({ count: (isCrit && doubles) ? t.count * 2 : t.count, die: t.die }));
 if (rm && rm.replaceDamage) {
 if (!rm.replaceDamageFormula) return "No damage";
 const rType = String(rm.replaceDamageType || (rm.replaceDamageKind === "healing" ? "healing" : "")).trim().toLowerCase();
 const comps = [];
 if ((rm.replaceDamageTerms?.length || 0) > 0 || (Number(rm.replaceDamageBonus) || 0) !== 0) {
 comps.push({ terms: scaleTerms(rm.replaceDamageTerms || [], rm.replaceDamageDoublesOnCrit !== false), bonus: Number(rm.replaceDamageBonus) || 0, damageType: rType });
 }
 for (const ex of extraTerms) {
 if ((ex.terms?.length || 0) > 0 || (Number(ex.bonus) || 0) !== 0) {
 comps.push({ terms: scaleTerms(ex.terms || [], ex.doublesOnCrit !== false), bonus: Number(ex.bonus) || 0, damageType: String(ex.damageType || rType).trim().toLowerCase() });
 }
 }
 return (comps.length ? formatGroupedDamageNotation(comps) : ((isCrit ? (rm.replaceDamageCritFormula || rm.replaceDamageFormula) : rm.replaceDamageFormula) + (rType ? " " + rType : ""))) + multSuffix;
 }
 const typedStats = (rm?.overrideDamageType && stats) ? { ...stats, type: String(rm.overrideDamageType).trim().toLowerCase() } : stats;
 const effStats = (diceMult > 1 || damageChange !== 0) ? { ...typedStats, dice: (Number(typedStats?.dice) || 0) * diceMult, bonus: (Number(typedStats?.bonus) || 0) + damageChange } : typedStats;
 if (!rm || (!extraTerms.length && !hasMult)) {
 if (hasSpecialNoDice) return isCrit ? "" : "Special";
 return isCrit ? critDamageNotation(typedStats, { diceMultiplier: diceMult, damageChange, includeConditionalMinRoll }) : damageNotation(effStats, { includeConditionalMinRoll });
 }
 const comps = [];
 if (!hasSpecialNoDice && typedStats && !typedStats.override) comps.push(..._weaponDamageComponents(typedStats, isCrit, diceMult, damageChange, { includeConditionalMinRoll }));
 for (const ex of extraTerms) {
 if ((ex.terms?.length || 0) > 0 || (Number(ex.bonus) || 0) !== 0) {
 comps.push({ terms: scaleTerms(ex.terms || [], ex.doublesOnCrit !== false), bonus: Number(ex.bonus) || 0, damageType: String(ex.damageType || typedStats?.type || "").trim().toLowerCase() });
 }
 }
 return (comps.length ? formatGroupedDamageNotation(comps) : (hasSpecialNoDice ? (isCrit ? "" : "Special") : (isCrit ? critDamageNotation(typedStats, { diceMultiplier: diceMult, damageChange, includeConditionalMinRoll }) : damageNotation(effStats, { includeConditionalMinRoll })))) + multSuffix;
}
function formatWeaponSecondaryTargetCue(terms) {
 if (!Array.isArray(terms) || !terms.length) return "";
 return terms.map(t => {
 const f = String(t?.formula || "").trim();
 const dt = String(t?.damageType || "").trim();
 const src = String(t?.sourceName || "").trim();
 if (f) return "+" + f + (dt ? " " + dt : "") + (src ? " (" + src + ")" : "");
 return src ? (src + ": secondary target") : "";
 }).filter(Boolean).join(" · ");
}
function buildWeaponDamagePhaseGrants(stats, resultRiderMods, doubleRollTriggers, activeGrantKeys, opts = {}) {
 const o = opts && typeof opts === "object" ? opts : {};
 const activeSet = activeGrantKeys instanceof Set
 ? activeGrantKeys
 : new Set(Array.isArray(activeGrantKeys) ? activeGrantKeys.map(k => String(k || "").trim()).filter(Boolean) : []);
 const conditionalGrants = [];
 let minRoll = null;
 const seenMinRollKeys = new Set();
 const dieSize = Math.max(0, Math.trunc(Number(stats?.die) || 0));
 const baseDice = Math.max(0, Math.trunc(Number(stats?.dice) || 0)) * Math.max(1, Math.trunc(Number(o.diceMultiplier) || 1));
 const critExtraBase = o.isCrit ? (baseDice + Math.max(0, Math.trunc(Number(stats?.critDice) || 0))) : 0;
 const totalDice = baseDice + critExtraBase;
 const baseBonus = (Number(stats?.bonus) || 0) + (Number(o.damageChange) || 0) + (o.isCrit ? (Number(stats?.critFlatBonus) || 0) : 0);
 const makeMinRollObj = (perDieVal, rawSrc, rawCond, fallbackTotal) => {
 const perDie = Math.max(0, Math.trunc(Number(perDieVal) || 0));
 if (!(perDie > 0 && dieSize > 0)) return null;
 const srcName = String(rawSrc || "Minimum Roll Threshold").trim();
 const cond = String(rawCond || "").trim();
 const key = "minRoll:" + normalizeName(srcName) + (cond ? (":" + normalizeName(cond)) : "");
 const isConditional = Boolean(cond);
 const isActive = !isConditional || activeSet.has(key);
 const computedMinTotal = totalDice > 0 ? (perDie * totalDice + baseBonus) : (Number(fallbackTotal) || 0);
 const shortLabel = "min " + perDie + " per d" + dieSize + (computedMinTotal > 0 ? (" (min " + computedMinTotal + " total)") : "");
 const summary = srcName + (cond ? (" (" + cond + ")") : "") + ": " + shortLabel;
 return {
 key,
 kind: "minRoll",
 perDie,
 die: dieSize,
 total: computedMinTotal,
 sourceName: srcName,
 condition: cond,
 conditional: isConditional,
 active: isActive,
 shortLabel,
 summary
 };
 };
 const primaryMinObj = makeMinRollObj(stats?.minRollPerDie, stats?.minRollSource, stats?.minRollCondition, stats?.minRollTotal);
 if (primaryMinObj) {
 minRoll = primaryMinObj;
 seenMinRollKeys.add(primaryMinObj.key);
 if (primaryMinObj.conditional) conditionalGrants.push(primaryMinObj);
 }
 if (Array.isArray(stats?.minRollGrants)) {
 for (const mg of stats.minRollGrants) {
 const obj = makeMinRollObj(mg?.perDie, mg?.sourceName, mg?.condition, mg?.total);
 if (!obj || seenMinRollKeys.has(obj.key)) continue;
 seenMinRollKeys.add(obj.key);
 if (!minRoll || (obj.conditional && obj.active && obj.perDie > (minRoll.perDie || 0))) minRoll = obj;
 if (obj.conditional) conditionalGrants.push(obj);
 }
 }
 const rerollRules = (Array.isArray(stats?.damageRerollRules) ? stats.damageRerollRules : []).map((rr, idx) => {
 const srcName = String(rr?.sourceName || rr?.source?.name || "Damage Reroll").trim();
 const cond = String(rr?.condition || "").trim();
 const key = "damageReroll:" + normalizeName(srcName) + ":" + idx;
 const isConditional = Boolean(cond);
 const isActive = !isConditional || activeSet.has(key);
 const item = {
 key,
 kind: "reroll",
 sourceName: srcName,
 condition: cond,
 conditional: isConditional,
 active: isActive,
 shortLabel: String(rr?.summary || srcName).trim(),
 summary: String(rr?.summary || srcName).trim(),
 source: rr?.source || null
 };
 if (isConditional) conditionalGrants.push(item);
 return item;
 });
 const maximizeDamage = resultRiderMods?.maximizeDamage || null;
 const damageRollMode = (resultRiderMods?.damageRollMode === "pmax" || stats?.damageRollMode === "pmax")
 ? "pmax"
 : (stats?.damageRollMode || "normal");
 const damageRollModeSources = Array.isArray(resultRiderMods?.damageRollModeSources) ? resultRiderMods.damageRollModeSources : [];
 const critDiceCount = Math.max(0, Math.trunc(Number(stats?.critDice) || 0));
 const critExtraDice = Array.isArray(stats?.critExtraDice) ? stats.critExtraDice : [];
 const critFlatBonus = Number(stats?.critFlatBonus) || 0;
 const critParts = [];
 if (critDiceCount > 0 && dieSize > 0) critParts.push("+" + critDiceCount + "d" + dieSize);
 for (const cd of critExtraDice) {
 const cCnt = Math.max(0, Math.trunc(Number(cd?.diceCount ?? cd?.count) || 0));
 const cDie = Math.max(0, Math.trunc(Number(cd?.dieSize ?? cd?.die) || 0));
 if (cCnt > 0 && cDie > 0) critParts.push("+" + cCnt + "d" + cDie + (cd?.damageType ? (" " + cd.damageType) : ""));
 }
 if (critFlatBonus !== 0) critParts.push((critFlatBonus > 0 ? "+" : "−") + Math.abs(critFlatBonus));
 const critBonus = critParts.length ? { critDice: critDiceCount, critExtraDice, critFlatBonus, summary: critParts.join(" ") } : null;
 const secondaryTargetTerms = Array.isArray(resultRiderMods?.secondaryTargetTerms) ? resultRiderMods.secondaryTargetTerms : [];
 const damageDoubleRollTriggers = (Array.isArray(doubleRollTriggers) ? doubleRollTriggers : []).filter(d => Boolean(d && d.damageRollMode));
 const hasAny = Boolean(
 minRoll ||
 rerollRules.length > 0 ||
 maximizeDamage ||
 damageRollMode !== "normal" ||
 critBonus ||
 secondaryTargetTerms.length > 0 ||
 damageDoubleRollTriggers.length > 0
 );
 return {
 minRoll,
 rerollRules,
 maximizeDamage,
 damageRollMode,
 damageRollModeSources,
 critBonus,
 secondaryTargetTerms,
 doubleRollTriggers: damageDoubleRollTriggers,
 conditionalGrants,
 hasAny
 };
}
function formatWeaponMaximizeCue(m) {
 if (!m || typeof m !== "object") return "";
 const die = String(m.resolvedDieFormula || m.dieFormula || "").trim();
 const src = String(m.sourceName || "Maximize").trim();
 return src + ": maximize damage" + (m.onRollMin != null ? " on " + m.onRollMin + "+" : "") + (die ? " (" + die + ")" : "") + (m.minimizeOnFail ? "; minimize on fail" : "");
}
function formatWeaponDoubleRollEffectCue(effects) {
 if (!Array.isArray(effects) || !effects.length) return "";
 return effects
 .filter(e => e && e.damageRollMode !== "pmax")
 .map(e => {
 const bits = [];
 if (e.save?.ability) bits.push((e.save.dc ? ("DC " + e.save.dc + " ") : "") + e.save.ability + " save");
 if (e.condition) bits.push(e.condition);
 if (e.note) bits.push(e.note);
 return (e.sourceName ? (e.sourceName + ": ") : "") + (bits.join(" — ") || e.modeLabel || "Double-roll effect");
 })
 .filter(Boolean)
 .join(" · ");
}
function formatWeaponDoubleRollTriggerSummary(drt) {
 if (!drt || typeof drt !== "object") return "";
 const bits = [];
 if (drt.damageRollMode === "pmax") bits.push("Roll weapon damage twice and take the higher result.");
 if (drt.save?.ability) bits.push((drt.save.dc ? ("DC " + drt.save.dc + " ") : "") + drt.save.ability + " save" + (drt.condition ? (" or " + drt.condition) : ""));
 else if (drt.condition) bits.push(drt.condition);
 if (drt.note && drt.damageRollMode !== "pmax" && !bits.some(b => b.toLowerCase().includes(String(drt.note).toLowerCase()))) {
 bits.push(String(drt.note));
 }
 return bits.join(" · ");
}
function buildWeaponBreakdownModel(profile, session, item, stats, opts = {}) {
 if (!stats || typeof stats !== "object") {
 return {
 name: opts?.name || item?.name || "Unarmed strike",
 isConjured: false,
 hasSpecialNoDice: false,
 wRule: null,
 formulas: [],
 rollMode: null,
 facts: {
 conjuredSource: null,
 grantedBy: null,
 attackNote: "",
 damageNote: "",
 rollMode: "",
 loadedAmmo: null,
 enhancements: [],
 poisons: [],
 proficiency: "",
 minRoll: null,
 critRange: "",
 critBonus: ""
 },
 notes: [],
 properties: {
 list: [],
 category: "Weapon",
 light: null,
 illumination: null,
 luminousSuppressed: false,
 outcomes: [],
 concentrationOutcome: null
 }
 };
 }
 const o = opts && typeof opts === "object" ? opts : {};
 const name = o.name || item?.name || "Unarmed strike";
 const option = o.option || null;
 const phase = o.phase || "action";
 const extraPenalty = Number(o.extraPenalty) || 0;
 const damageChange = Number(o.damageChange) || 0;
 const diceMult = Math.max(1, Number(option?.onFailure?.diceMultiplier) || 1);
 const profVal = Number(profile?.proficiency) || 0;
 const extraHit = (Number(stats.toHit) || 0) - (Number(stats.abilityMod) || 0) - (stats.proficient ? profVal : 0);
 const baseDiceCount = (stats.baseDice !== undefined && stats.baseDice !== null) ? stats.baseDice : stats.dice;
 const effBaseDice = (baseDiceCount && stats.die) ? (baseDiceCount * diceMult) : 0;
 const dmgBase = (effBaseDice && stats.die) ? (effBaseDice + "d" + stats.die) : "1";
 const extraDmg = (stats.bonus || 0) - (stats.abilityMod || 0);
 const abLabel = String(stats.ability || "Strength");
 const atkTerms = Array.isArray(stats.attackBreakdown) && stats.attackBreakdown.length
 ? stats.attackBreakdown.map(t => formatWeaponAttackBreakdownTerm(t, signed)).filter(Boolean)
 : [
 { label: abLabel, value: signed(stats.abilityMod || 0), signed: true },
 ...(stats.proficient ? [{ label: "Proficiency", value: signed(profVal), signed: true }] : []),
 ...(extraHit ? [{ label: "Modifier", value: signed(extraHit), signed: true }] : [])
 ];
 const riderMods = o.riderModifiers && typeof o.riderModifiers === "object" ? o.riderModifiers : null;
 const riderAtkFlat = Number(riderMods?.attackBonusFlat) || 0;
 const riderAtkDice = Array.isArray(riderMods?.attackBonusDice) ? riderMods.attackBonusDice : [];
 if (extraPenalty !== 0) {
 atkTerms.push({ label: "Tradeoff", value: signed(-extraPenalty), signed: true });
 }
 if (riderMods && Array.isArray(riderMods.provenanceTerms)) {
 for (const pt of riderMods.provenanceTerms) {
 if (pt && (pt.label === "Attack bonus" || pt.label === "Attack die")) {
 atkTerms.push({ label: pt.sourceName || pt.label, value: pt.value, signed: true, source: pt.sourceName || "" });
 }
 }
 }
 let dmgTerms = [{ value: dmgBase, raw: true }];
 if (riderMods && riderMods.replaceDamage) {
 dmgTerms = riderMods.replaceDamageFormula
 ? [{ label: "Replacement", value: riderMods.replaceDamageFormula + (riderMods.replaceDamageType ? (" " + riderMods.replaceDamageType) : ""), raw: true }]
 : [{ label: "Replacement", value: "No damage", raw: true }];
 } else {
 if (Array.isArray(stats.damageBreakdown) && stats.damageBreakdown.length) {
 const baseTypeLow = String(stats.type || "").trim().toLowerCase();
 for (const t of stats.damageBreakdown) {
 if (t.value) {
 dmgTerms.push({ label: t.label, value: signed(t.value), signed: true, ...(t.source ? { source: t.source } : {}) });
 } else if (t.dice) {
 const tType = String(t.damageType || "").trim().toLowerCase();
 const dtSuffix = (tType && tType !== baseTypeLow) ? (" " + tType) : "";
 dmgTerms.push({ label: t.label, value: "+" + t.dice + dtSuffix, signed: true, ...(t.source ? { source: t.source } : {}) });
 }
 }
 } else {
 if (stats.abilityMod) dmgTerms.push({ label: abLabel, value: signed(stats.abilityMod), signed: true });
 if (extraDmg) dmgTerms.push({ label: "Modifier", value: signed(extraDmg), signed: true });
 }
 if (damageChange !== 0) {
 dmgTerms.push({ label: "Tradeoff", value: signed(damageChange), signed: true });
 }
 }
 if (riderMods && Array.isArray(riderMods.extraDamageTerms)) {
 const baseTypeLow = String(riderMods.replaceDamage ? (riderMods.replaceDamageType || "") : (stats.type || "")).trim().toLowerCase();
 for (const ex of riderMods.extraDamageTerms) {
 const exType = String(ex.damageType || "").trim().toLowerCase();
 const dtSuffix = (exType && exType !== baseTypeLow) ? (" " + exType) : "";
 dmgTerms.push({ label: ex.sourceName || "Rider", value: "+" + ex.formula + dtSuffix, signed: true, source: ex.sourceName || "" });
 }
 }
 if (riderMods && riderMods.damageMultiplier !== null && riderMods.damageMultiplier !== undefined) {
 dmgTerms.push({
 label: "Multiplier",
 value: riderMods.damageMultiplier === 0 ? "0 damage (no damage on hit)" : ("\u00D7" + riderMods.damageMultiplier),
 raw: true
 });
 }
 const rollsAttack = !stats.weaponProperties?.restriction && !stats.noAttackRoll && !option?.saveAbility && !option?.noAttackRoll;
 const hasSpecialNoDice = Boolean((!stats.dice || !stats.die) && stats.override === "Special");
 const attackTotalStr = formatWeaponToHitDisplay(stats, extraPenalty - riderAtkFlat, riderAtkDice);
 const dmgTotalStr = formatWeaponRiderAdjustedDamage(stats, riderMods, {
 isCrit: false,
 diceMultiplier: diceMult,
 damageChange,
 hasSpecialNoDice
 });
 const showDamageFormula = Boolean(!hasSpecialNoDice || (riderMods && (riderMods.replaceDamage || riderMods.extraDamageTerms?.length > 0 || riderMods.damageMultiplier !== null)));
 const formulas = [
 ...(rollsAttack ? [{
 label: "Attack",
 rule: "1d20 + Ability + Proficiency (if proficient) + Bonuses",
 terms: atkTerms,
 total: attackTotalStr
 }] : []),
 ...(showDamageFormula ? [{
 label: (riderMods?.replaceDamage && riderMods?.replaceDamageKind === "healing") ? "Healing" : "Damage",
 rule: "Weapon Dice + Ability + Bonuses",
 terms: dmgTerms,
 total: dmgTotalStr
 }] : [])
 ];
 const rawRollMode = o.rollMode !== undefined ? o.rollMode : ((session && typeof attackMode === "function") ? attackMode(session, stats, phase, profile) : null);
 const advParts = rawRollMode?.advantage ? [String(rawRollMode.advantage)] : [];
 const disadvParts = rawRollMode?.disadvantage ? [String(rawRollMode.disadvantage)] : [];
 if (rollsAttack && o.spendInspiration === true && !advParts.includes("Inspiration")) advParts.push("Inspiration");
  for (const s of (stats?.attackAdvantageSources || [])) if (s && !advParts.includes(s)) advParts.push(s);
  for (const s of (stats?.attackDisadvantageSources || [])) if (s && !disadvParts.includes(s)) disadvParts.push(s);
 for (const s of (riderMods?.advantageSources || [])) { if (s && !advParts.includes(s)) advParts.push(s); }
 for (const s of (riderMods?.disadvantageSources || [])) { if (s && !disadvParts.includes(s)) disadvParts.push(s); }
 const mergedAdv = advParts.join(", "), mergedDisadv = disadvParts.join(", ");
 let rollModeInfo = null;
 if (rollsAttack) {
 if (riderMods?.forgoAdvantageApplied) {
 rollModeInfo = { tone: "straight", advantage: "", disadvantage: "", forgoneBy: riderMods.forgoAdvantageSource || "", summary: "Straight roll (Advantage forgone: " + (riderMods.forgoAdvantageSource || "Rider") + ")" };
 } else if (mergedAdv && mergedDisadv) {
 rollModeInfo = { tone: "straight", advantage: mergedAdv, disadvantage: mergedDisadv, summary: "Straight roll (Advantage: " + mergedAdv + " vs. Disadvantage: " + mergedDisadv + ")" };
 } else if (mergedAdv) {
 rollModeInfo = { tone: "advantage", advantage: mergedAdv, disadvantage: "", summary: "Advantage (" + mergedAdv + ")" };
 } else if (mergedDisadv) {
 rollModeInfo = { tone: "disadvantage", advantage: "", disadvantage: mergedDisadv, summary: "Disadvantage (" + mergedDisadv + ")" };
 }
 }
 const wRule = item ? activeWeaponRule(item).rule : null;
 const props = stats.weaponProperties || null;
 const removedOnDetach = (item?.detached && props?.interlocking?.removesProperties)
 ? new Set(props.interlocking.removesProperties.map(normalizeName))
 : null;
 const rawWProps = (stats.effectiveProperties?.length ? stats.effectiveProperties : wRule?.properties) || [];
 const wProps = rawWProps.filter(p => p && p !== "\u2014" && (!removedOnDetach || !removedOnDetach.has(normalizeName(parsePropertySpec(p).name))));
 const propKeys = new Set(wProps.map(p => normalizeName(p)));
 const outcomes = Array.isArray(props?.outcomes) ? props.outcomes : [];
 const concentrationOutcome = outcomes.find(effect => effect?.params?.trigger === "concentrationSave") || null;
 const cleanNotes = [];
 const seen = new Set();
 for (const n of (stats.notes || [])) {
 const s = String(n || "").trim();
 if (!s || /max\(|floor\(/i.test(s)) continue;
 const k = s.toLowerCase();
 if (seen.has(k)) continue;
 seen.add(k);
 cleanNotes.push(s);
 }
 const filteredNotes = cleanNotes.filter(n => !propKeys.has(normalizeName(n)) && !/^not proficient$/i.test(n));
 const dp = Array.isArray(o.dedupeNotePrefixes) ? o.dedupeNotePrefixes.map(x => String(x || "").trim().toLowerCase()).filter(Boolean) : [];
 const dedupedNotes = filteredNotes.filter(n => {
 const low = String(n || "").toLowerCase();
 if ((stats.activePoisons || []).some(p => low.startsWith(String(p.name || "").toLowerCase() + ":"))) return false;
 if ((stats.activeEnhancements || []).some(e => low.startsWith(String(e.name || "").toLowerCase() + ":"))) return false;
 if (dp.length && dp.some(px => low === px || low.startsWith(px + ":") || low.startsWith(px + " (") || low.includes("(" + px + ","))) return false;
 return true;
 });
 if (stats.burstRapid && typeof stats.burstRapid === "object") {
 const br = stats.burstRapid;
 const pushUniqueBrNote = line => {
 const txt = String(line || "").trim();
 if (!txt) return;
 const k = txt.toLowerCase();
 if (!seen.has(k)) { seen.add(k); dedupedNotes.push(txt); }
 };
 if (br.gunningTradeoff) {
 const gt = br.gunningTradeoff;
 const gtSrc = gt.sourceName || "Save tradeoff";
 const dcPen = Math.max(0, Number(gt.dcPenalty) || 0);
 if (Number(gt.burstDamageBonus) > 0) pushUniqueBrNote(gtSrc + ": burst \u2212" + dcPen + " DC for +" + Number(gt.burstDamageBonus) + " damage");
 if (Number(gt.rapidDamageBonus) > 0) pushUniqueBrNote(gtSrc + ": rapid \u2212" + dcPen + " DC for +" + Number(gt.rapidDamageBonus) + " damage");
 }
 if (Number(br.abilityModForSaveSuccess) > 0) {
 const ssSrc = br.abilityModForSaveSuccessSourceName || br.gunningTradeoff?.sourceName || "Save tradeoff";
 pushUniqueBrNote(ssSrc + ": succeeded burst/rapid save deals " + Number(br.abilityModForSaveSuccess) + " damage");
 }
 if (Array.isArray(br.maxDamageOnSaveRoll) && br.maxDamageOnSaveRoll.length > 0) {
 const mdSrc = br.maxDamageOnSaveRollSourceName || "Burst/Rapid";
 pushUniqueBrNote(mdSrc + ": max damage on " + br.maxDamageOnSaveRoll.join(" or ") + " on the d20 save");
 }
 if (br.burstLineOption) {
 const blSrc = br.burstLineSourceName || "Burst";
 pushUniqueBrNote(blSrc + ": burst may spray a 20\u00D75 ft line");
 }
 if (br.rapidDoubleOneSet) {
 const rdSrc = br.rapidDoubleSourceName || "Rapid";
 pushUniqueBrNote(rdSrc + ": rapid may double one damage die set");
 }
 }
 const isConjured = Boolean(item?.conjured || wRule?._conjured);
 const conjuredSource = (isConjured && wRule?._conjuredSource)
 ? { label: wRule._conjuredSourceName || wRule._conjuredSource.name || name, source: wRule._conjuredSource }
 : null;
 const grantedBy = o.grantedBy
 ? {
 label: o.grantedBy.label || o.grantedBy.source?.name || "Feature",
 source: o.grantedBy.source || null,
 condition: o.grantedBy.condition || ""
 }
 : null;
 let minRoll = null;
 if (stats.minRollPerDie > 0) {
 const condPrefix = stats.minRollCondition ? (stats.minRollCondition + ": ") : "";
 const minStr = condPrefix
 + (formatDiceWithMin(stats.dice, stats.die, stats.minRollPerDie))
 + (stats.minRollTotal ? (" (min " + stats.minRollTotal + " total)") : "");
 minRoll = {
 text: minStr,
 sourceName: stats.minRollSource || "",
 source: stats.minRollSource || null
 };
 }
 const loadedAmmo = stats.loadedAmmo
 ? { name: stats.loadedAmmo, source: { kind: "equipment", name: stats.loadedAmmo } }
 : null;
 const enhancements = (stats.activeEnhancements || []).map(enh => ({
 name: enh.name,
 source: enh.source || { kind: "equipment", name: enh.name },
 detail: [
 enh.damageBonus ? ("+" + enh.damageBonus + " damage") : "",
 enh.grantedLabel || "",
 enh.duration || ""
 ].filter(Boolean).join(", ")
 }));
 const poisons = (stats.activePoisons || []).map(pois => ({
 name: pois.name,
 source: pois.source || { kind: "equipment", name: pois.name },
 detail: [
 "DC " + pois.saveDC + " " + pois.saveAbility + (pois.masteryUpgraded ? " (Poisoner Mastery)" : ""),
 pois.damage + (pois.halfOnSuccess ? " (half on success)" : ""),
 pois.shotsMax > 0 ? (pois.shotsRemaining + "/" + pois.shotsMax + " shots") : "",
 pois.duration,
 pois.nat1Max ? "Roll of 1 on save = max damage" : "",
 pois.extraHit ? "+1 hit/ammo" : "",
 pois.tradeoffText || ""
 ].filter(Boolean).join(" · ")
 }));
 const critBonusParts = [];
 if (stats.critDice > 0) {
 critBonusParts.push("+" + stats.critDice + " extra weapon " + (stats.critDice === 1 ? "die" : "dice"));
 }
 if (Array.isArray(stats.critExtraDice) && stats.critExtraDice.length) {
 for (const cd of stats.critExtraDice) {
 if (cd && cd.diceCount > 0 && cd.dieSize > 0) {
 critBonusParts.push("+" + cd.diceCount + "d" + cd.dieSize + (cd.damageType ? (" " + cd.damageType) : ""));
 }
 }
 }
 if (Number(stats.critFlatBonus) > 0) {
 critBonusParts.push("+" + Number(stats.critFlatBonus) + " damage");
 }
 return {
 name,
 isConjured,
 hasSpecialNoDice,
 wRule,
 formulas,
 rollMode: rollModeInfo,
 facts: {
 conjuredSource,
 grantedBy,
 attackNote: stats.noAttackRoll ? (stats.noAttackRollLabel || "No attack roll") : "",
 damageNote: hasSpecialNoDice ? "Special (see weapon rules)" : "",
 rollMode: rollModeInfo ? rollModeInfo.summary : "",
 loadedAmmo,
 enhancements,
 poisons,
 proficiency: stats.proficient ? "" : "Not proficient",
 minRoll,
 critRange: (() => { const cm = Math.max(16, (Number(stats.critMin) || 20) - (Number(riderMods?.critRangeDelta) || 0)); return cm < 20 ? (cm + "\u201320") : ""; })(),
 critBonus: critBonusParts.join(" · ")
 },
 notes: dedupedNotes,
 properties: {
 list: wProps,
 category: wRule?.category || "Weapon",
 light: props?.light || null,
 illumination: props?.illumination || null,
 luminousSuppressed: Boolean(props?.luminousSuppressed),
 outcomes,
 concentrationOutcome
 }
 };
}
function _weaponDamageComponents(stats, isCrit, diceMult = 1, damageChange = 0, opts = {}) {
 const includeConditionalMinRoll = Boolean(opts && opts.includeConditionalMinRoll);
 const baseDice = Math.max(0, Number(stats.dice) || 0) * diceMult, dieSize = Math.max(0, Number(stats.die) || 0);
 const hasBase = Boolean(baseDice > 0 && dieSize > 0);
 const baseBonus = (Number(stats.bonus) || 0) + damageChange + (isCrit ? (Number(stats.critFlatBonus) || 0) : 0);
 const comps = [{
 count: hasBase ? (isCrit ? baseDice * 2 + Math.max(0, Number(stats.critDice) || 0) : baseDice) : 0,
 die: hasBase ? dieSize : 0,
 bonus: hasBase ? baseBonus : Math.max(1, baseBonus),
 damageType: stats.type || "",
 minRollPerDie: (hasBase && stats.minRollPerDie > 0 && (!stats.minRollCondition || includeConditionalMinRoll)) ? stats.minRollPerDie : 0,
 forceFlat: !hasBase
 }];
 for (const ex of (Array.isArray(stats.headlineExtraDice) ? stats.headlineExtraDice : [])) {
 const cnt = Number(ex?.count) || 0, d = Number(ex?.die) || 0;
 if (cnt > 0 && d > 0) comps.push({ count: isCrit ? cnt * 2 : cnt, die: d, bonus: 0, damageType: String(ex?.damageType || "").trim().toLowerCase() });
 }
 if (isCrit) {
 for (const cd of (Array.isArray(stats.critExtraDice) ? stats.critExtraDice : [])) {
 const cnt = Number(cd?.diceCount ?? cd?.count) || 0, d = Number(cd?.dieSize ?? cd?.die) || 0;
 if (cnt > 0 && d > 0) comps.push({ count: cnt, die: d, bonus: 0, damageType: String(cd?.damageType || stats.type || "").trim().toLowerCase() });
 }
 }
 return comps;
}
function critDamageNotation(stats, opts = {}) {
 if (!stats || typeof stats !== "object") return "";
 if (stats.override) return String(stats.override);
 const o = opts && typeof opts === "object" ? opts : {};
 return formatGroupedDamageNotation(_weaponDamageComponents(stats, true, Math.max(1, Number(o.diceMultiplier) || 1), Number(o.damageChange) || 0, { includeConditionalMinRoll: Boolean(o.includeConditionalMinRoll) }));
}
function buildWeaponAttackResourcePlan(profile, session, item, stats, opts = {}) {
 const o = opts && typeof opts === "object" ? opts : {};
 const sess = (session && typeof session === "object") ? session : {};
 const emptyPlan = {
 consumesWeaponAmmo: false,
 weaponAmmoCost: 0,
 manualAmmoCost: false,
 reloadCap: 0,
 loadedShots: null,
 loadedAmmoSpend: 0,
 perShotAmmoName: "",
 perShotCarried: 0,
 inventoryAmmoSpend: 0,
 isConsumableThrow: false,
 thrownEquippedQty: 0,
 thrownWeaponSpend: 0,
 hasShotPoison: false,
 poisonShotSpend: 0,
 hasAmmoChoice: false,
 riderSpends: [],
 blockers: [],
 canCommit: true,
 hasStateMutation: false,
 summaryItems: []
 };
 if (!stats || typeof stats !== "object") return emptyPlan;
 const props = stats.weaponProperties || {};
 const option = o.option || null;
 const replaceRider = o.replaceAttackRider || null;
 const isSpecialMelee = Boolean(o.isSpecialMelee);
 const stagedRiders = Array.isArray(o.stagedPreAttackRiders) ? o.stagedPreAttackRiders.filter(Boolean) : [];
 const trackConsumption = isEquipmentConsumptionTracked(sess);
 const deductPerShotAmmo = o.deductPerShotAmmo !== undefined ? Boolean(o.deductPerShotAmmo) : trackConsumption;
 const deductThrownWeapon = o.deductThrownWeapon !== undefined ? Boolean(o.deductThrownWeapon) : trackConsumption;
 const trackFirstAttack = Boolean(o.trackFirstAttack);
 const hasExternalCommit = Boolean(o.hasExternalCommit);
 const tradeoffs = o.tradeoffs && typeof o.tradeoffs === "object" ? o.tradeoffs : {};
 const reloadCap = Math.max(0, Number(props.reload || stats.effectiveReload || 0));
 const loadedShots = (item && !item.unarmed && reloadCap > 0)
 ? weaponLoadedShots(item, reloadCap, stats.modalModeName)
 : null;
 const perShotStdAmmo = (!stats.loadedAmmoIsSpecialized && reloadCap === 0 && stats.standardAmmo?.perShot) ? stats.standardAmmo : null;
 const perShotCarried = (perShotStdAmmo)
 ? carriedInventoryCount(sess, perShotStdAmmo.ammoName)
 : 0;
 const hasReturningRule = Boolean(
 props.returning ||
 (profile &&
 (resolveCombatEffects(profile, sess).weaponRules || []).some(w => w && w.kind === "returningAttacks"))
 );
 const isConsumableThrow = Boolean(item && !item.unarmed && !item.conjured && stats.thrownMode && !hasReturningRule);
 const thrownEquippedQty = (isConsumableThrow) ? itemEquippedQty(item) : 0;
 const hasShotPoison = (stats.activePoisons || []).some(p => p && p.shotsMax > 0 && p.shotsRemaining > 0);
 const usesWeaponAmmoBase = Boolean(stats.ranged || reloadCap > 0 || perShotStdAmmo);
 let consumesWeaponAmmo = false;
 let weaponAmmoCost = 0;
 let manualAmmoCost = false;
 if (isSpecialMelee) {
 consumesWeaponAmmo = false;
 weaponAmmoCost = 0;
 manualAmmoCost = false;
 } else if (replaceRider) {
 const explicitConsumes = typeof replaceRider.consumesWeaponAmmo === "boolean"
 ? replaceRider.consumesWeaponAmmo
 : (typeof replaceRider.action?.weaponRider?.consumesWeaponAmmo === "boolean"
 ? replaceRider.action.weaponRider.consumesWeaponAmmo
 : (typeof replaceRider.power?.weaponRider?.consumesWeaponAmmo === "boolean"
 ? replaceRider.power.weaponRider.consumesWeaponAmmo
 : usesWeaponAmmoBase));
 consumesWeaponAmmo = Boolean(explicitConsumes && usesWeaponAmmoBase);
 weaponAmmoCost = consumesWeaponAmmo ? Math.max(1, Number(option?.ammoCost) || 1) : 0;
 } else if (option) {
 if (option.ammoCost == null) {
 manualAmmoCost = true;
 consumesWeaponAmmo = false;
 weaponAmmoCost = 0;
 } else {
 weaponAmmoCost = Math.max(0, Number(option.ammoCost) || 0);
 consumesWeaponAmmo = weaponAmmoCost > 0;
 }
 }
 const shotNeed = consumesWeaponAmmo ? Math.max(1, weaponAmmoCost) : 0;
 const loadedAmmoSpend = (loadedShots != null && consumesWeaponAmmo && weaponAmmoCost > 0) ? weaponAmmoCost : 0;
 const inventoryAmmoSpend = (perShotStdAmmo && consumesWeaponAmmo && deductPerShotAmmo && shotNeed > 0) ? shotNeed : 0;
 const thrownWeaponSpend = (!isSpecialMelee && !replaceRider && isConsumableThrow && deductThrownWeapon && thrownEquippedQty > 0) ? 1 : 0;
 const poisonShotSpend = (!isSpecialMelee && hasShotPoison && (!replaceRider || consumesWeaponAmmo))
 ? Math.max(1, weaponAmmoCost || 1)
 : 0;
 const blockers = [];
 if (loadedShots != null && loadedAmmoSpend > loadedShots) {
 blockers.push({
 kind: "loadedAmmo",
 message: "Needs " + loadedAmmoSpend + " loaded ammo (" + loadedShots + "/" + reloadCap + " loaded)"
 });
 }
 if (perShotStdAmmo && consumesWeaponAmmo && trackConsumption && perShotCarried < shotNeed) {
 blockers.push({
 kind: "inventoryAmmo",
 message: "Requires " + shotNeed + " " + perShotStdAmmo.ammoName + " (" + perShotCarried + " carried)"
 });
 }
 const riderSpendAmounts = (o.riderSpendAmounts && typeof o.riderSpendAmounts === "object") ? o.riderSpendAmounts : null;
 const riderSpends = [];
 const pushRiderSpend = (r, role) => {
 if (!r || typeof r !== "object") return;
 if (r.available === false) {
 blockers.push({
 kind: "riderUnavailable",
 riderKey: r.canonicalKey || r.id || r.name,
 message: (r.name || "Rider") + ": " + (r.disabledReason || "Unavailable")
 });
 }
 const toggleName = r.grant?.toggleEffect?.name || r.action?.grant?.toggleEffect?.name || "";
 if (role === "preAttack" && toggleName && r.active === true) return;
 const cost = r.cost && typeof r.cost === "object" ? r.cost : null;
 const minAmt = Math.max(0, Math.trunc(Number(cost?.amount) || 0));
 const rawMaxAmt = (cost?.maxAmount != null && cost.maxAmount !== "")
 ? (typeof cost.maxAmount === "string"
 ? Number(interpolateRuleTokens(cost.maxAmount, profile, sess))
 : Number(cost.maxAmount))
 : minAmt;
 const maxAmt = (Number.isFinite(rawMaxAmt) && rawMaxAmt > minAmt) ? Math.trunc(rawMaxAmt) : minAmt;
 const isVariable = Boolean(cost?.variable || maxAmt > minAmt || (cost?.dicePerPoint != null && String(cost.dicePerPoint).trim() !== ""));
 let resolvedAmt = minAmt;
 if (isVariable && riderSpendAmounts) {
 const grant = (r.grant && typeof r.grant === "object") ? r.grant : ((r.action?.grant && typeof r.action.grant === "object") ? r.action.grant : null);
 const explicitSpend = _resolveRiderSpendAmount(r, grant, riderSpendAmounts);
 if (explicitSpend !== undefined) {
 if (explicitSpend <= 0) {
 resolvedAmt = 0;
 } else {
 const remRaw = r.remaining ?? r.action?.remaining ?? cost?.charges?.remaining;
 const lo = Math.max(1, minAmt);
 const hi = (remRaw !== null && remRaw !== undefined && Number.isFinite(Number(remRaw)))
 ? Math.min(maxAmt, Math.max(0, Math.trunc(Number(remRaw))))
 : maxAmt;
 resolvedAmt = hi < lo ? 0 : Math.max(lo, Math.min(hi, explicitSpend));
 }
 }
 }
 riderSpends.push({
 id: r.id || "",
 canonicalKey: r.canonicalKey || "",
 name: r.name || r.title || "",
 kind: r.kind || "actionGrant",
 phase: r.phase || role,
 cost,
 pool: cost?.pool || null,
 amount: resolvedAmt,
 ...(isVariable ? { minAmount: minAmt, maxAmount: maxAmt, variable: true } : {}),
 resourceId: cost?.resourceId || r.action?.linkedRes?.id || "",
 costLabel: r.costLabel || "Free",
 freeD4Fallback: Boolean(r.freeD4Fallback),
 freeD4Source: r.freeD4Source || "",
 toggleEffectName: toggleName
 });
 };
 if (replaceRider) pushRiderSpend(replaceRider, "replaceAttack");
 for (const sr of stagedRiders) pushRiderSpend(sr, "preAttack");
 const hasTradeoffValues = Boolean(
 (Number(tradeoffs.defensive) || 0) > 0 ||
 (Number(tradeoffs.reckless) || 0) > 0 ||
 (Number(tradeoffs.dire) || 0) > 0 ||
 (Number(tradeoffs.piercing) || 0) > 0
 );
 const hasAmmoChoice = Boolean(
 (perShotStdAmmo && consumesWeaponAmmo && perShotCarried > 0) ||
 (!replaceRider && isConsumableThrow && thrownEquippedQty > 0)
 );
 const hasStateMutation = Boolean(
 loadedAmmoSpend > 0 ||
 inventoryAmmoSpend > 0 ||
 thrownWeaponSpend > 0 ||
 poisonShotSpend > 0 ||
 trackFirstAttack ||
 hasTradeoffValues ||
 riderSpends.length > 0 ||
 hasExternalCommit
 );
 const summaryItems = [];
 if (loadedAmmoSpend > 0 && loadedShots != null) {
 summaryItems.push(loadedAmmoSpend + " ammo (" + Math.max(0, loadedShots - loadedAmmoSpend) + "/" + reloadCap + " left)");
 } else if (manualAmmoCost) {
 summaryItems.push("Manual ammo");
 }
 if (inventoryAmmoSpend > 0 && perShotStdAmmo) {
 summaryItems.push("−" + inventoryAmmoSpend + " " + perShotStdAmmo.ammoName);
 }
 if (thrownWeaponSpend > 0) {
 summaryItems.push("−1 thrown " + (item?.name || "weapon"));
 }
 if (poisonShotSpend > 0) {
 summaryItems.push("−" + poisonShotSpend + " poison " + (poisonShotSpend === 1 ? "shot" : "shots"));
 }
 for (const rs of riderSpends) {
 if (rs.costLabel && rs.costLabel !== "Free") summaryItems.push(rs.name + ": " + rs.costLabel);
 else if (rs.toggleEffectName) summaryItems.push("Activate " + rs.name);
 }
 return {
 consumesWeaponAmmo,
 weaponAmmoCost,
 manualAmmoCost,
 reloadCap,
 loadedShots,
 loadedAmmoSpend,
 perShotAmmoName: perShotStdAmmo ? String(perShotStdAmmo.ammoName || "") : "",
 perShotCarried,
 inventoryAmmoSpend,
 isConsumableThrow,
 thrownEquippedQty,
 thrownWeaponSpend,
 hasShotPoison,
 poisonShotSpend,
 hasAmmoChoice,
 riderSpends,
 blockers,
 canCommit: blockers.length === 0,
 hasStateMutation,
 summaryItems
 };
}
function resolveEnhancedShotStatus(profile, session, item, stats, opts = {}) {
 const o = (opts && typeof opts === "object") ? opts : {};
 const sess = (session && typeof session === "object") ? session : {};
 const isRanged = Boolean(stats?.ranged || item?.ranged || item?.isRanged);
 const isBlaster = Boolean(
 stats?.isBlaster ||
 /blaster/i.test([item?.classification, item?.weaponCategory, item?.category, item?.weaponGroup].filter(Boolean).join(" "))
 );
 let hasFeatureEnhancedShot = false;
 if (profile && typeof profile === "object" && (isBlaster || isRanged)) {
 const effs = collectCharacterEffects(profile, sess);
 hasFeatureEnhancedShot = effs.some(e =>
 e && e.type === "weaponRule" && e.kind === "enhancedShot" &&
 (!e.scope || (e.scope === "blaster" && isBlaster) || (e.scope === "ranged" && isRanged))
 );
 }
 const hasEnhancedWeapon = Boolean(
 item?.enhanced ||
 item?.isEnhanced ||
 stats?.enhanced ||
 stats?.isEnhanced ||
 stats?.enhancedStrikes ||
 (Number(item?.attackBonus) || 0) > 0 ||
 (Number(item?.damageBonus) || 0) > 0 ||
 (Array.isArray(stats?.activeEnhancements) && stats.activeEnhancements.length > 0)
 );
 const activeRiders = Array.isArray(o.activeRiders) ? o.activeRiders : [];
 const hasAmplifiedShotActive = activeRiders.some(r => Boolean(r && r.enhancesShot === true));
 const reasons = [];
 if (hasFeatureEnhancedShot) reasons.push("Enhanced Shot feature");
 if (hasEnhancedWeapon) reasons.push("Enhanced weapon");
 if (hasAmplifiedShotActive) reasons.push("Amplified Shot active");
 const active = Boolean(hasFeatureEnhancedShot || hasEnhancedWeapon || hasAmplifiedShotActive);
 return {
 active,
 reasons,
 label: active ? ("Enhanced Shot (" + reasons.join(", ") + ")") : "",
 hasFeatureEnhancedShot,
 hasEnhancedWeapon,
 hasAmplifiedShotActive
 };
}
const WEAPON_ATTACK_FLOW_STEPS = Object.freeze(["prepare", "outcome", "result"]);

function resolveWeaponAttackVerbs(stats, opts = {}) {
 const o = (opts && typeof opts === "object") ? opts : {};
 const s = (stats && typeof stats === "object") ? stats : {};
 const isCastFlow = Boolean(o.isCastFlow);
 const isThrown = Boolean(s.thrownMode || o.thrownMode || o.isThrownMode);
 const isMelee = Boolean(o.isMeleeOverride || s.melee || s.unarmed || o.unarmed || isThrown);
 const isRangedFirearm = Boolean(
 !o.isMeleeOverride && !isThrown && (s.isBlaster || (s.ranged && !isMelee))
 );
 const step1Heading = isCastFlow
 ? "Prepare & Cast"
 : (isRangedFirearm ? "Prepare & Fire" : "Prepare & Attack");
 const commitVerb = isRangedFirearm ? "Fire" : "Attack";
 const repeatVerb = isCastFlow ? "Cast again" : "Attack again";
 return {
 isRangedFirearm,
 isCastFlow,
 step1Heading,
 commitVerb,
 repeatVerb
 };
}

function _createZeroTradeoffs() {
  return { defensive: 0, reckless: 0, dire: 0, piercing: 0 };
}

const FOLLOW_UP_ATTACK_DEFAULTS = Object.freeze({
  rerollSameTarget: Object.freeze({
    preserveOriginalModifiers: true,
    consumesWeaponAmmo: false,
    consumesBonusAction: false
  }),
  rerollNewTarget: Object.freeze({
    preserveOriginalModifiers: true,
    consumesWeaponAmmo: false,
    consumesBonusAction: false
  }),
  repeatAttack: Object.freeze({
    preserveOriginalModifiers: false,
    consumesWeaponAmmo: true,
    consumesBonusAction: false
  }),
  bonusWeaponAttack: Object.freeze({
    preserveOriginalModifiers: false,
    consumesWeaponAmmo: true,
    consumesBonusAction: true
  })
});

const WEAPON_ATTACK_FLOW_SET_KEYS = Object.freeze([
  "stagedPreAttackKeys",
  "committedPreAttackKeys",
  "selectedTradeoffKeys",
  "activeDamageGrantKeys",
  "selectedPostRollKeys",
  "appliedPostRollKeys",
  "selectedDoubleRollKeys",
  "postRollAdjustKeys"
]);

function _cloneWeaponAttackFlowState(flowState) {
  const cloned = {
    ...flowState,
    riderSpendAmounts: { ...(flowState.riderSpendAmounts || {}) },
    contestOutcomes: { ...(flowState.contestOutcomes || {}) },
    selectedDiceTradeoffs: { ...(flowState.selectedDiceTradeoffs || {}) },
    selectedSaveAbilities: { ...(flowState.selectedSaveAbilities || {}) },
    selectedDcFormulas: { ...(flowState.selectedDcFormulas || {}) },
    riderSaveOutcomes: { ...(flowState.riderSaveOutcomes || {}) },
    pipelineSteps: Array.isArray(flowState.pipelineSteps) ? flowState.pipelineSteps.slice() : null,
    tradeoffs: { ..._createZeroTradeoffs(), ...(flowState.tradeoffs || {}) },
    undoStack: Array.isArray(flowState.undoStack) ? flowState.undoStack.slice() : [],
    commitSummary: Array.isArray(flowState.commitSummary) ? flowState.commitSummary.slice() : []
  };
  for (const key of WEAPON_ATTACK_FLOW_SET_KEYS) {
    const raw = flowState[key];
    cloned[key] = new Set(raw instanceof Set ? [...raw] : Array.isArray(raw) ? raw : []);
  }
  return cloned;
}

function createWeaponAttackModalFlowState(opts = {}) {
  const options = (opts && typeof opts === "object") ? opts : {};
  const state = {
    name: String(options.name || "Unarmed strike"),
    phase: String(options.phase || "action"),
    isOpportunityAttack: Boolean(options.isOpportunityAttack || options.phase === "opportunityAttack"),
    trackFirstAttack: Boolean(options.trackFirstAttack),
    hasExternalCommit: Boolean(options.hasExternalCommit),
    isCastFlow: Boolean(options.isCastFlow),
    threeStepFlow: options.threeStepFlow !== false,
    selectedModeKey: String(options.selectedModeKey || ""),
    riderSpendAmounts: {},
    contestOutcomes: {},
    selectedDiceTradeoffs: {},
    selectedSaveAbilities: {},
    selectedDcFormulas: {},
    riderSaveOutcomes: {},
    pipelineSteps: null,
    selectedActionUpgradeDamageType: "",
    tradeoffs: _createZeroTradeoffs(),
    deductPerShotAmmo: null,
    deductThrownWeapon: null,
    spendInspiration: false,
    includeKill: false,
    step: "",
    committed: false,
    commitMutated: false,
    undoCount: 0,
    undoStack: [],
    commitSummary: [],
    postRiderSpent: false,
    outcome: "",
    grantedBy: options.grantedBy || null,
    isFollowUpAttack: Boolean(options.isFollowUpAttack),
    followUpDepth: Number(options.followUpDepth) || 0,
    followUpContext: options.followUpContext || null,
    followUpOrigin: options.followUpOrigin || null,
    followUpSpend: options.followUpSpend || null,
    gunningTradeoff: Boolean(options.gunningTradeoff),
    burstLine: Boolean(options.burstLine),
    rapidDoubleOneSet: Boolean(options.rapidDoubleOneSet),
    targetRangeFt: options.targetRangeFt ?? null,
    abilityOverride: String(options.abilityOverride || "")
  };
  for (const key of WEAPON_ATTACK_FLOW_SET_KEYS) {
    state[key] = new Set();
  }
  return state;
}

function resetWeaponAttackModalFlowStateForRepeat(flowState) {
  const state = (flowState && typeof flowState === "object") ? flowState : createWeaponAttackModalFlowState();
  Object.assign(state, {
    committed: false,
    commitMutated: false,
    undoCount: 0,
    undoStack: [],
    postRiderSpent: false,
    outcome: "",
    includeKill: false,
    spendInspiration: false,
    commitSummary: [],
    step: "prepare",
    riderSpendAmounts: {},
    contestOutcomes: {},
    selectedDiceTradeoffs: {},
    selectedSaveAbilities: {},
    selectedDcFormulas: {},
    riderSaveOutcomes: {},
    pipelineSteps: null,
    selectedActionUpgradeDamageType: "",
    isFollowUpAttack: false,
    followUpDepth: 0,
    followUpContext: null,
    followUpOrigin: null,
    followUpSpend: null,
    rollMode: undefined,
    attackBonusMod: 0,
    isEnhancedShot: false,
    gunningTradeoff: false,
    burstLine: false,
    rapidDoubleOneSet: false,
    targetRangeFt: null,
    abilityOverride: ""
  });
  for (const key of WEAPON_ATTACK_FLOW_SET_KEYS) {
    state[key] = new Set();
  }
  return state;
}

function resolveFollowUpAttackSpec(riderOrSpec) {
  const weaponRider = riderOrSpec?.weaponRider;
  const normalized = _normalizeFollowUpAttack(
    riderOrSpec?.followUpAttack || weaponRider?.followUpAttack || riderOrSpec
  );
  if (!normalized) return null;
  const defaults = FOLLOW_UP_ATTACK_DEFAULTS[normalized.kind];
  return {
    kind: normalized.kind,
    targetConstraint: normalized.targetConstraint || "",
    preserveOriginalModifiers: normalized.preserveOriginalModifiers ?? Boolean(defaults.preserveOriginalModifiers),
    rollMode: normalized.rollMode || null,
    attackBonusMod: normalized.attackBonusMod ?? 0,
    consumesWeaponAmmo: normalized.consumesWeaponAmmo ?? Boolean(defaults.consumesWeaponAmmo),
    consumesBonusAction: Boolean(
      riderOrSpec?.consumesBonusAction ||
      weaponRider?.consumesBonusAction ||
      (riderOrSpec?.zone === "bonus" && weaponRider?.consumesBonusAction !== false) ||
      defaults.consumesBonusAction
    ),
    rangeFeet: normalized.rangeFeet ?? null
  };
}

function beginWeaponAttackFollowUpPure(flowState, rider, opts = {}) {
  const sourceState = flowState && typeof flowState === "object"
    ? flowState
    : createWeaponAttackModalFlowState();
  if (sourceState.isFollowUpAttack || (Number(sourceState.followUpDepth) || 0) >= 1) {
    return {
      ok: false,
      reason: "follow-up-recursion-blocked",
      flowState: sourceState,
      spec: null,
      spend: null
    };
  }
  const spec = resolveFollowUpAttackSpec(rider);
  if (!spec) {
    return {
      ok: false,
      reason: "invalid-follow-up",
      flowState: sourceState,
      spec: null,
      spend: null
    };
  }
  const cost = rider?.cost;
  const spendAmount = Number(opts?.spendAmount ?? cost?.amount) || 0;
  const origin = _cloneWeaponAttackFlowState(sourceState);
  const nextState = _cloneWeaponAttackFlowState(sourceState);
  const spend = {
    bonusAction: spec.consumesBonusAction,
    resourceSpends: cost?.pool && cost.pool !== "none" && spendAmount > 0
      ? [{
        pool: cost.pool,
        resourceId: cost.resourceId || cost.pool,
        amount: spendAmount,
        name: String(rider?.name || "")
      }]
      : [],
    sharedCadenceGroup: typeof rider?.sharedCadenceGroup === "string" ? rider.sharedCadenceGroup.trim() : "",
    ammoCost: spec.consumesWeaponAmmo ? (Number(opts?.ammoCost) > 0 ? Number(opts.ammoCost) : 1) : 0
  };
  Object.assign(nextState, {
    isFollowUpAttack: true,
    followUpDepth: (Number(sourceState.followUpDepth) || 0) + 1,
    followUpOrigin: origin,
    followUpSpend: spend,
    followUpContext: {
      ...spec,
      sourceRiderKey: String(rider?.canonicalKey || rider?.id || ""),
      sourceRiderName: String(rider?.name || "")
    },
    step: "outcome",
    committed: true,
    outcome: "",
    includeKill: false,
    postRiderSpent: false,
    riderSpendAmounts: {},
    deductPerShotAmmo: spec.consumesWeaponAmmo
  });
  const resetStartIndex = spec.preserveOriginalModifiers ? 3 : 0;
  for (const key of WEAPON_ATTACK_FLOW_SET_KEYS.slice(resetStartIndex)) {
    nextState[key] = new Set();
  }
  if (!spec.preserveOriginalModifiers) {
    Object.assign(nextState, {
      tradeoffs: _createZeroTradeoffs(),
      isEnhancedShot: false,
      spendInspiration: false,
      contestOutcomes: {},
      selectedActionUpgradeDamageType: "",
      rollMode: undefined,
      attackBonusMod: 0
    });
  }
  if (spec.rollMode) nextState.rollMode = spec.rollMode;
  if (spec.attackBonusMod) nextState.attackBonusMod = spec.attackBonusMod;
  return { ok: true, flowState: nextState, spec, spend, origin };
}

function refundWeaponAttackFollowUpPure(flowState) {
  if (!flowState?.isFollowUpAttack || !flowState.followUpOrigin) {
    return {
      ok: false,
      reason: "no-active-follow-up",
      flowState: flowState || null,
      refund: null
    };
  }
  const spend = flowState.followUpSpend || {};
  const restored = Object.assign(_cloneWeaponAttackFlowState(flowState.followUpOrigin), {
    isFollowUpAttack: false,
    followUpDepth: 0,
    followUpContext: null,
    followUpOrigin: null,
    followUpSpend: null
  });
  return {
    ok: true,
    flowState: restored,
    refund: {
      bonusAction: Boolean(spend.bonusAction),
      resourceSpends: (spend.resourceSpends || []).map(entry => ({ ...entry })),
      sharedCadenceGroup: String(spend.sharedCadenceGroup || ""),
      ammoRefund: Number(spend.ammoCost) || 0
    }
  };
}

function resolveWeaponAttackNextStep(flow, currentStep = "prepare") {
 const cur = String(currentStep || flow?.activeStep || "prepare");
 const skipOutcome = Boolean(flow?.skipOutcomeStep || flow?.resultStep?.outcomeKind === "auto");
 const skipResult = Boolean(flow?.skipResultStep);
 if (cur === "prepare") {
 if (!skipOutcome) return "outcome";
 if (!skipResult) return "result";
 return "done";
 }
 if (cur === "outcome") {
 return !skipResult ? "result" : "done";
 }
 return "done";
}

function resolveWeaponAttackBackTarget(flow, currentStep = "") {
 const cur = String(currentStep || flow?.activeStep || "");
 const skipOutcome = Boolean(flow?.skipOutcomeStep || flow?.resultStep?.outcomeKind === "auto");
 if (cur === "result") return !skipOutcome ? "outcome" : "prepare";
 if (cur === "outcome") return "prepare";
 return "";
}

function transitionWeaponAttackStepPure(flowState, targetStep, opts = {}) {
 const o = (opts && typeof opts === "object") ? opts : {};
 const src = (flowState && typeof flowState === "object") ? flowState : createWeaponAttackModalFlowState();
 const st = o.mutateInPlace ? src : _cloneWeaponAttackFlowState(src);
 const target = String(targetStep || "").trim();
 if (target === "outcome") {
 const fromResult = st.step === "result";
 st.step = "outcome";
 st.committed = true;
 st.outcome = "";
 st.includeKill = false;
 st.activeDamageGrantKeys = new Set();
 if (fromResult) {
 for (const key of WEAPON_ATTACK_FLOW_SET_KEYS.slice(4, 7)) st[key] = new Set();
 st.riderSpendAmounts = {};
 st.postRiderSpent = false;
 }
 return { ok: true, step: "outcome", direction: fromResult ? "back" : "forward", flowState: st };
 }
 if (target === "result") {
 const validOutcomes = new Set(["hit", "crit", "miss", "failedSave", "failedSaveMax", "saved", "succeeded", "failed"]);
 const nextOutcome = o.outcome !== undefined ? String(o.outcome || "") : String(st.outcome || "");
 if (!o.skipOutcomeStep && !validOutcomes.has(nextOutcome)) {
 return { ok: false, reason: "missing-outcome", step: st.step || "outcome", flowState: st };
 }
 st.step = "result";
 st.committed = true;
 st.outcome = validOutcomes.has(nextOutcome) ? nextOutcome : "";
 return { ok: true, step: "result", direction: "forward", flowState: st };
 }
 if (target === "prepare") {
 const wasCommitted = Boolean(st.committed || st.step === "outcome" || st.step === "result");
 const restoredStaged = new Set([...st.stagedPreAttackKeys, ...st.committedPreAttackKeys]);
 Object.assign(st, { step: "prepare", committed: false, commitMutated: false, outcome: "", includeKill: false, stagedPreAttackKeys: restoredStaged, committedPreAttackKeys: new Set(), riderSpendAmounts: {}, commitSummary: [], postRiderSpent: false });
 for (const key of WEAPON_ATTACK_FLOW_SET_KEYS.slice(3)) st[key] = new Set();
 return { ok: true, step: "prepare", direction: wasCommitted ? "back" : "stay", flowState: st };
 }
 return { ok: false, reason: "invalid-step", step: st.step || "prepare", flowState: st };
}
function buildSpecialMeleeAttackInfo(P, S, o) {
 P = P && typeof P === "object" ? P : {}; S = S && typeof S === "object" ? S : {}; o = o && typeof o === "object" ? o : {};
 const hP = Boolean(P.scores), cond = hP ? (conditionState(S, P) || {}) : {}, arm = hP ? armorStats(P, S) : null;
 const rk = hP ? (+effectiveTraining(P, S)?.Athletics || 0) : 0, sFx = hP ? resolveSkillEffects(P, S, "Athletics", "Strength", cond) : null;
 const ab = sFx?.effectiveAbility || "Strength", fxB = (hP ? (+activeEffectModifiers(P, S)?.skillBonuses?.Athletics || 0) : 0) + (+sFx?.bonus || 0);
 const prof = +P.proficiency || (+P.level > 0 ? Math.floor((+P.level - 1) / 4) + 2 : 2);
 const hProf = (hP && !rk && (characterTraits(P, S)?.isSentinel || sFx?.halfProficiency)) ? Math.floor(prof / 2) : 0;
 const bAb = Math.floor(((P.scores?.[ab] ?? 10) - 10) / 2), abM = hP ? (effectiveModifier(P, S, ab, cond) ?? bAb) : 0;
 const mM = +S?.statModifiers?.["skill:Athletics"] || 0, iT = (hP && resolveImportTweakStatDelta(P, S, "skill:Athletics")) || { bonus: 0, override: null };
 const sbD = (P.isStatblock && typeof P.statblock?.skills?.Athletics === "number") ? P.statblock.skills.Athletics - (bAb + rk * prof) : 0;
 const hasO = iT.override != null, skillMod = hasO ? iT.override + mM : abM + rk * prof + hProf + fxB + sbD + (+iT.bonus || 0) + mM;
 const bonusDice = Array.isArray(sFx?.bonusDice) ? [...sFx.bonusDice] : [], checkDisplay = formatToHitDisplay(skillMod, bonusDice), skillLabel = ab + " (Athletics)";
 const rP = [ab], eP = [signed(abM)];
 for (const [l, v] of [[rk === 2 ? "Expertise" : rk === 1 ? "Proficiency" : hProf > 0 ? "Half Proficiency" : "", rk ? rk * prof : hProf], ["Feature Bonus", fxB], ["Statblock Bonus", sbD], ["Import Tweak", +iT.bonus || 0], ["Manual Modifier", mM]]) if (l && v) { rP.push(l); eP.push((v < 0 ? "\u2212 " : "+ ") + Math.abs(v)); }
 const dR = bonusDice.map(d => " + " + (d?.source || d?.die || "Bonus Die")).join("");
 const dE = bonusDice.map(d => { const r = String(d?.die || d || "").trim().replace(/^[+\u2212-]/, ""); return r ? ((d?.sign === "-" || d?.sign === "\u2212" ? " \u2212 " : " + ") + r) : ""; }).join("");
 const fRule = (hasO ? ("Override" + (mM ? " + Manual Modifier" : "")) : rP.join(" + ")) + dR;
 const fEq = (hasO ? (signed(iT.override) + (mM ? ((mM < 0 ? " \u2212 " : " + ") + Math.abs(mM)) : "")) : eP.join(" ")) + dE + " = " + checkDisplay;
 const mR = hP ? checkMode(P, S, ab, "Athletics", arm) : null, adv = [], dis = [];
 const pS = (a, r) => { if (r) for (const x of String(r).split(/,\s*/)) { const c = x.trim(); if (c && !a.includes(c)) a.push(c); } };
 pS(adv, mR?.advantage); pS(dis, mR?.disadvantage); if (o.spendInspiration) pS(adv, "Inspiration"); if (o.helpAdvLabel) pS(adv, o.helpAdvLabel);
 const rollMode = adv.length && dis.length ? { mode: "normal", tone: "", summary: "Normal (Advantage & Disadvantage cancel)", advSources: adv, disSources: dis }
 : adv.length ? { mode: "advantage", tone: "advantage", summary: "Advantage (" + adv.join(", ") + ")", advSources: adv, disSources: dis }
 : dis.length ? { mode: "disadvantage", tone: "disadvantage", summary: "Disadvantage (" + dis.join(", ") + ")", advSources: adv, disSources: dis }
 : { mode: "normal", tone: "", summary: "Normal", advSources: adv, disSources: dis };
 const szO = ["Tiny", "Small", "Medium", "Large", "Huge", "Gargantuan"], actorSize = effectiveCharacterSize(P, S) || "Medium";
 const szI = szO.findIndex(z => z.toLowerCase() === String(actorSize).trim().toLowerCase());
 const maxTargetSize = szO[Math.min(5, (szI >= 0 ? szI : 2) + 1)], handCap = actorHandCapacity(P, S), handsUsed = actorHandsUsed(P, S);
 const freeHandBypassed = isHandLimitsBypassed(P, S), hasFreeHand = Boolean(freeHandBypassed || weaponHasFreeHand(S, null, P));
 const modes = [
  { key: "special:grapple", id: "grapple", label: "Grapple", shortEffect: "Target grappled", desc: skillLabel + " " + checkDisplay + " · Target grappled", resultNote: "Target gains the grappled condition (speed becomes 0; ends if you are incapacitated or forced apart). Occupies 1 free hand.", requiresFreeHand: true },
  { key: "special:shove", id: "shove", label: "Shove (Push 5 ft)", shortEffect: "Push 5 ft", desc: skillLabel + " " + checkDisplay + " · Push 5 ft away", resultNote: "Target is pushed 5 feet away from you.", requiresFreeHand: false },
  { key: "special:trip", id: "trip", label: "Trip (Knock Prone)", shortEffect: "Knock prone", desc: skillLabel + " " + checkDisplay + " · Knock prone", resultNote: "Target gains the prone condition.", requiresFreeHand: false }
 ];
 return { skillLabel, skillMod, bonusDice, checkDisplay, formulaSpec: { label: skillLabel, rule: fRule, equation: fEq }, rollMode, actorSize, maxTargetSize, handCap, handsUsed, freeHandBypassed, hasFreeHand, modes };
}
function buildWeaponAttackFlowModel(profile, session, item, stats, flowState = {}) {
 const fs = flowState && typeof flowState === "object" ? flowState : {};
 const name = fs.name || item?.name || "Unarmed strike";
 const verbs = resolveWeaponAttackVerbs(stats, {
 isCastFlow: Boolean(fs.isCastFlow),
 thrownMode: Boolean(item?.thrownMode || stats?.thrownMode || fs.thrownMode),
 unarmed: Boolean(item?.unarmed || stats?.unarmed)
 });
  if (!stats || typeof stats !== "object") {
    const zeroTradeoffs = _createZeroTradeoffs();
    const emptyBreakdown = buildWeaponBreakdownModel(null, null, null, null, { name });
    const emptyRiderModifiers = computeSelectedWeaponRiderModifiers(null, null, null, []);
    return {
      valid: false,
      name,
      verbs,
      enhancedShotStatus: resolveEnhancedShotStatus(profile, session, item, null),
      phase: fs.phase || "action",
      activeStep: "prepare",
      backTarget: "",
      skipPrepareStep: false,
      skipOutcomeStep: true,
      skipResultStep: true,
      phaseIsolation: {
        showSetupControls: true,
        showPreOutcomeAdjusters: false,
        showOutcomePicker: false,
        showDamagePhaseGrants: false,
        showPostOutcomeRiders: false,
        showRepeatActions: false
      },
      outcomeStep: {
        outcomeKind: "auto",
        outcomeChoices: [],
        selectedOutcome: "",
        allowPostRollAdjusters: [],
        hasAllowPostRollAdjusters: false,
        attackLabel: "",
        saveAbility: "",
        saveDC: null,
        saveHalfOnSuccess: false,
        rollMode: null
      },
      prepareChoiceCount: 0,
      attackOptions: [],
      modeChoices: [],
      selectedModeKey: "",
      selectedOption: null,
      selectedReplaceRider: null,
      riderBuckets: { preAttack: [], replaceAttack: [], onHit: [], onCrit: [], onMiss: [], onKill: [], onTradeoff: [], all: [] },
      stagedPreAttackRiders: [],
      modalAttackOptions: [],
      selectedModalAttackOptions: [],
      doubleRollTriggers: [],
      selectedDoubleRollTriggers: [],
      tradeoffLimits: zeroTradeoffs,
      tradeoffs: { ...zeroTradeoffs },
      hasTradeoffs: false,
      extraPenalty: 0,
      damageChange: 0,
      isSaveMode: false,
      isNoAttackRoll: false,
      rollsAttack: false,
      canSpendInspiration: false,
      spendInspiration: false,
      breakdown: emptyBreakdown,
      riderModifiers: emptyRiderModifiers,
      preparePreview: {
        attackLabel: "",
        damageNotation: "",
        critDamageNotation: "",
        saveAbility: "",
        saveDC: null,
        saveHalfOnSuccess: false,
        rollMode: null,
        ignoresShieldAC: false,
        coverReduction: 0,
        dcPenalty: 0,
        critRangeDelta: 0,
        damageRollMode: "normal",
        secondaryTargetTerms: [],
        maximizeDamage: null,
        damageMultiplier: null,
        provenanceTerms: [],
        riderModifiers: null
      },
      resultStep: {
        outcomeKind: "auto",
        outcomeChoices: [],
        selectedOutcome: "",
        legalPostRollRiders: [],
        selectedPostRollRiders: [],
        hasAnyPostRollRiders: false,
        hasPropertyOutcomes: false,
        hasActivePoisons: false,
        hasDoubleRollTriggers: false,
        doubleRollTriggers: [],
        selectedDoubleRollTriggers: [],
        activeDoubleRollEffects: [],
        damageRollMode: "normal",
        damageRollModeSources: [],
        critRangeDelta: 0,
        saveHalfOnSuccess: false,
        resultDamageNotation: "",
        secondaryTargetTerms: [],
        maximizeDamage: null,
        damageMultiplier: null,
        provenanceTerms: [],
        riderModifiers: null
      },
      resourcePlan: buildWeaponAttackResourcePlan(null, null, null, null),
      steps: [],
      breadcrumbs: [],
      isFollowUpAttack: Boolean(fs.isFollowUpAttack),
      followUpDepth: Number(fs.followUpDepth) || 0,
      followUpContext: fs.followUpContext || null,
      followUpRiders: []
    };
  }
  const sess = (session && typeof session === "object") ? session : {};
  const phase = fs.phase || "action";
  const followUpContext = (fs.followUpContext && typeof fs.followUpContext === "object") ? fs.followUpContext : null;
  const isFollowUpAttack = Boolean(fs.isFollowUpAttack || followUpContext);
  const followUpDepth = Number(fs.followUpDepth) || (isFollowUpAttack ? 1 : 0);
  const followUpAttackBonus = Number(followUpContext?.attackBonusMod ?? fs.attackBonusMod) || 0;
  const followUpRollMode = fs.rollMode !== undefined ? fs.rollMode : (followUpContext?.rollMode || undefined);
 const combatTiming = (fs.combatTiming && typeof fs.combatTiming === "object")
 ? fs.combatTiming
 : (sess.playerCombat && typeof sess.playerCombat === "object" && sess.playerCombat.active === true
 ? {
 inCombat: true,
 round: Number(sess.playerCombat.round) || 1,
 phase: String(sess.playerCombat.phase || "onTurn"),
 hasActedInCombat: Boolean(sess.playerCombat.hasActedInCombat),
 surprised: Boolean(sess.playerCombat.surprised && (Number(sess.playerCombat.round) || 1) === 1 && !sess.playerCombat.hasActedInCombat)
 }
 : null);
 const props = stats.weaponProperties || {};
 const attackOptions = weaponAttackOptions(stats) || [];
 const riderOpts = {
  phase,
  isOpportunityAttack: fs.isOpportunityAttack != null ? Boolean(fs.isOpportunityAttack) : (phase === "opportunityAttack")
 };
 if (combatTiming) riderOpts.combatTiming = combatTiming;
 if (fs.usedSharedCadenceGroups) riderOpts.usedSharedCadenceGroups = fs.usedSharedCadenceGroups;
 const rawRiders = resolveWeaponAttackRiders(profile, sess, item || stats, riderOpts);
 const riderBuckets = bucketWeaponAttackRiders(rawRiders);
 const modeChoices = [
 ...attackOptions.map(opt => ({
 key: opt.key,
 kind: "option",
 label: opt.label,
 ammoCost: opt.ammoCost,
 consumesWeaponAmmo: opt.ammoCost == null ? null : opt.ammoCost > 0,
 available: true,
 disabledReason: "",
 option: opt,
 rider: null
 })),
 ...riderBuckets.replaceAttack.map(r => ({
 key: "replace:" + (r.canonicalKey || r.id || normalizeName(r.name)),
 kind: "replaceAttack",
 label: r.name || r.title || "Special attack",
 ammoCost: r.consumesWeaponAmmo === true ? 1 : 0,
 consumesWeaponAmmo: r.consumesWeaponAmmo !== false,
 available: r.available !== false,
 disabledReason: r.disabledReason || "",
 costLabel: r.costLabel || "Free",
 option: null,
 rider: r
 }))
 ];
 const allowSpecialMelee = Boolean(phase === "action" && !fs.isCastFlow && (!stats?.ranged || item?.unarmed));
 const specialMeleeInfo = allowSpecialMelee
 ? buildSpecialMeleeAttackInfo(profile, sess, {
 spendInspiration: Boolean(fs.spendInspiration && canSpendInspiration(profile, sess)),
 helpAdvLabel: String(fs.helpAdvLabel || "")
 })
 : null;
 if (specialMeleeInfo) for (const sm of specialMeleeInfo.modes) modeChoices.push({ key: sm.key, kind: "specialMelee", id: sm.id, label: sm.label, ammoCost: 0, consumesWeaponAmmo: false, available: true, disabledReason: "", costLabel: "1 attack", desc: sm.desc, option: null, rider: null, specialMelee: sm });
 let selectedReplaceRider = null, selectedSpecialMelee = null, selectedOption = null, selectedModeKey = String(fs.selectedModeKey || "");
 const _findRepl = (rk) => riderBuckets.replaceAttack.find(r => r && (r.canonicalKey === rk || r.id === rk || normalizeName(r.name) === normalizeName(rk))) || null;
 if (fs.selectedReplaceRiderKey) {
 selectedReplaceRider = _findRepl(String(fs.selectedReplaceRiderKey));
 if (selectedReplaceRider) selectedModeKey = "replace:" + (selectedReplaceRider.canonicalKey || selectedReplaceRider.id || normalizeName(selectedReplaceRider.name));
 } else if (selectedModeKey.startsWith("replace:")) {
 selectedReplaceRider = _findRepl(selectedModeKey.slice(8));
 } else if (selectedModeKey.startsWith("special:") && specialMeleeInfo) {
 selectedSpecialMelee = specialMeleeInfo.modes.find(m => m.key === selectedModeKey) || null;
 }
 if (!selectedReplaceRider && !selectedSpecialMelee) {
 selectedOption = attackOptions.find(o => o.key === selectedModeKey) || attackOptions[0] || null;
 selectedModeKey = selectedOption ? selectedOption.key : "";
 }
 const isSpecialMeleeMode = Boolean(selectedSpecialMelee);
 const isImprovisedMeleeMode = Boolean(!isSpecialMeleeMode && !selectedReplaceRider && selectedOption?.key === "improvisedMelee");
 const _fsScores = profile ? effectiveScores(profile, sess) : {};
 const _fsStrMod = modifier(Number(_fsScores.Strength) || 10);
 const _fsDexMod = modifier(Number(_fsScores.Dexterity) || 10);
 const _fsProf = Number.isFinite(Number(profile?.proficiency)) ? Number(profile.proficiency) : (Number(profile?.level) > 0 ? Math.floor((Number(profile.level) - 1) / 4) + 2 : 2);
 const _fsRaging = Boolean(sess?.rage?.active);
 const _fsRageDmg = _fsRaging ? (sess?.rage?.source === "Splashclass" ? 2 : effectiveRageStats(profile, sess).rageDamage) : 0;
 const firestormMaxRangeFt = stats.hasFirestorm ? (Number(stats.strDexRangeFt) || 30) : 0;
 const targetRangeFt = (fs.targetRangeFt !== undefined && fs.targetRangeFt !== null && fs.targetRangeFt !== "") ? Number(fs.targetRangeFt) : null;
 const firestormBeyondRange = Boolean(stats.hasFirestorm && !isImprovisedMeleeMode && Number.isFinite(targetRangeFt) && targetRangeFt > firestormMaxRangeFt);
 const requestedAbilOv = String(fs.abilityOverride || "").trim();
 const firestormEffectiveAbility = stats.hasFirestorm && !isImprovisedMeleeMode
 ? (firestormBeyondRange ? "Dexterity" : ((requestedAbilOv === "Strength" || requestedAbilOv === "Dexterity") ? requestedAbilOv : (stats.ability || "Dexterity")))
 : "";
 let effectiveFlowStats = stats;
 if (isImprovisedMeleeMode) {
 const impAbil = selectedOption.ability || "Strength";
 const impAbMod = impAbil === "Dexterity" ? _fsDexMod : _fsStrMod;
 const impProf = selectedOption.proficient !== false;
 const impToHit = impAbMod + (impProf ? _fsProf : 0);
 const impRage = (_fsRaging && impAbil === "Strength") ? _fsRageDmg : 0;
 const impBonus = impAbMod + impRage;
 effectiveFlowStats = {
 ...stats,
 melee: true,
 ranged: false,
 isBlaster: false,
 ability: impAbil,
 abilityMod: impAbMod,
 proficient: impProf,
 toHit: impToHit,
 attackBonusDice: [],
 toHitDisplay: formatToHitDisplay(impToHit, []),
 baseDice: Number(selectedOption.dice) || 1,
 dice: Number(selectedOption.dice) || 1,
 die: Number(selectedOption.die) || 4,
 type: selectedOption.damageType || "kinetic",
 bonus: impBonus,
 rageBonus: impRage,
 headlineExtraDice: [],
 effectiveReload: 0,
 weaponProperties: { ...(stats.weaponProperties || {}), reload: 0 },
 attackBreakdown: [
 { label: impAbil, value: impAbMod },
 ...(impProf ? [{ label: "Proficiency", value: _fsProf }] : [])
 ],
 damageBreakdown: [
 ...(impAbMod ? [{ label: impAbil, value: impAbMod }] : []),
 ...(impRage ? [{ label: "Rage", value: impRage }] : [])
 ]
 };
 } else if (stats.hasFirestorm && firestormEffectiveAbility && firestormEffectiveAbility !== stats.ability) {
 const newMod = firestormEffectiveAbility === "Strength" ? _fsStrMod : _fsDexMod;
 const oldMod = Number(stats.abilityMod) || 0;
 const abDelta = newMod - oldMod;
 const oldRage = Number(stats.rageBonus) || 0;
 const newRage = (_fsRaging && stats.hasRangedStrRage && firestormEffectiveAbility === "Strength") ? _fsRageDmg : 0;
 const rageDelta = newRage - oldRage;
 const newToHit = (Number(stats.toHit) || 0) + abDelta;
 const newBonus = (Number(stats.bonus) || 0) + abDelta + rageDelta;
 const remapBd = (arr) => Array.isArray(arr) ? arr.map(t => (t && (t.label === stats.ability || t.label === "Strength" || t.label === "Dexterity")) ? { ...t, label: firestormEffectiveAbility, value: newMod } : t) : arr;
 let nextDmgBd = remapBd(stats.damageBreakdown);
 if (Array.isArray(nextDmgBd)) {
 nextDmgBd = nextDmgBd.filter(t => !(t && t.label === "Rage"));
 if (newRage) nextDmgBd.push({ label: "Rage", value: newRage });
 }
 effectiveFlowStats = {
 ...stats,
 ability: firestormEffectiveAbility,
 abilityMod: newMod,
 toHit: newToHit,
 toHitDisplay: formatToHitDisplay(newToHit, stats.attackBonusDice || []),
 bonus: newBonus,
 rageBonus: newRage,
 attackBreakdown: remapBd(stats.attackBreakdown),
 damageBreakdown: nextDmgBd
 };
 }
 const firestormRangeState = stats.hasFirestorm && !isImprovisedMeleeMode ? {
 hasFirestorm: true,
 maxRangeFt: firestormMaxRangeFt,
 targetRangeFt,
 beyondRange: firestormBeyondRange,
 effectiveAbility: firestormEffectiveAbility,
 forcedReason: firestormBeyondRange ? ("Beyond " + firestormMaxRangeFt + " ft — Dexterity required (Strength unavailable beyond " + firestormMaxRangeFt + " ft)") : ""
 } : null;
 const replaceGrant = selectedReplaceRider?.action?.grant || null;
 const replacePower = selectedReplaceRider?.power || null;
 const replaceSave = replaceGrant?.save || replacePower?.combat?.save || null;
 const isSaveMode = Boolean(!isSpecialMeleeMode && (selectedReplaceRider ? replaceSave : selectedOption?.saveAbility));
 const isNoAttackRoll = Boolean(
 !isSpecialMeleeMode && !isSaveMode && (
 selectedOption?.noAttackRoll ||
 stats.noAttackRoll ||
 (selectedReplaceRider && (replaceGrant?.resolutionKind === "utility" || replaceGrant?.resolutionKind === "selfToggle"))
 )
 );
 const rollsAttack = Boolean(!isSpecialMeleeMode && !isSaveMode && !isNoAttackRoll && !props.restriction && (selectedOption || selectedReplaceRider));
 const defensiveMax = (phase !== "reaction" && !sess.weaponAttackStarted) ? (Number(props.defensive?.tradeoff?.maxPenalty) || 0) : 0;
 const recklessMax = (phase !== "reaction" && !sess.weaponAttackStarted) ? (Number(props.reckless?.tradeoff?.maxPenalty) || 0) : 0;
 const direMax = Number(props.dire?.tradeoff?.maxPenalty) || 0;
 const piercingMax = Number(props.piercing?.tradeoff?.maxBonus) || 0;
 const tradeoffLimits = { defensive: defensiveMax, reckless: recklessMax, dire: direMax, piercing: piercingMax };
 const hasTradeoffs = Boolean(rollsAttack && (defensiveMax > 0 || recklessMax > 0 || direMax > 0 || piercingMax > 0));
 const rawTr = fs.tradeoffs && typeof fs.tradeoffs === "object" ? fs.tradeoffs : {};
 const clampTr = (v, max) => rollsAttack ? Math.max(0, Math.min(max, Math.floor(Number(v) || 0))) : 0;
 const tradeoffs = {
 defensive: clampTr(rawTr.defensive, defensiveMax),
 reckless: clampTr(rawTr.reckless, recklessMax),
 dire: clampTr(rawTr.dire, direMax),
 piercing: clampTr(rawTr.piercing, piercingMax)
 };
 const extraPenalty = rollsAttack ? (tradeoffs.defensive + tradeoffs.dire - tradeoffs.reckless - tradeoffs.piercing) : 0;
 const damageChange = rollsAttack ? (tradeoffs.dire - tradeoffs.defensive + tradeoffs.reckless - tradeoffs.piercing) : 0;
 const _toStrSet = (v, t) => new Set((v instanceof Set ? [...v] : Array.isArray(v) ? v : []).map(k => t ? String(k || "").trim() : String(k || "")).filter(k => !t || k));
 const stagedKeySet = _toStrSet(fs.stagedPreAttackKeys);
 const selectedTradeoffKeySet = new Set([...stagedKeySet, ..._toStrSet(fs.selectedTradeoffKeys)]);
 const stagedPreAttackRiders = riderBuckets.preAttack.filter(r =>
 r && (stagedKeySet.has(r.canonicalKey) || stagedKeySet.has(r.id) || stagedKeySet.has(r.name))
 );
 const existingRiderKeys = new Set(
 riderBuckets.all.flatMap(r => {
 const keys = [normalizeName(r?.name || ""), String(r?.canonicalKey || "")];
 if (r?.source?.kind === "activePower" || r?.sourceKind === "activePower") {
 keys.push(normalizeName(r?.sourceName || ""), normalizeName(r?.source?.name || ""));
 }
 return keys.filter(Boolean);
 })
 );
 const activeFireModeKey = selectedOption?.key
 ? (String(selectedOption.key).toLowerCase().includes("rapid") ? "rapid" : (String(selectedOption.key).toLowerCase().includes("burst") ? "burst" : ""))
 : "";
 const modalAttackOptions = resolveWeaponModalAttackOptions(profile, sess, item, stats, {
 phase,
 isOpportunityAttack: fs.isOpportunityAttack != null ? Boolean(fs.isOpportunityAttack) : (phase === "reaction" || phase === "opportunityAttack"),
 fireMode: activeFireModeKey,
 selectedOption,
 existingRiderKeys,
 ...(combatTiming ? { combatTiming } : {})
 });
 const selectedModalAttackOptions = modalAttackOptions.filter(opt =>
 opt && (
 selectedTradeoffKeySet.has(opt.key) ||
 selectedTradeoffKeySet.has(opt.canonicalKey) ||
 selectedTradeoffKeySet.has(opt.id) ||
 selectedTradeoffKeySet.has(opt.name) ||
 (fs.ignoresShieldAC === true && opt.kind === "ignoresShieldAC")
 )
 );
  const followUpSource = followUpContext?.sourceRiderName || "Follow-up attack";
  const normalizedFollowUpRollMode = (followUpRollMode === "advantage" || followUpRollMode === "disadvantage" || followUpRollMode === "normal")
    ? {
      advantage: followUpRollMode === "advantage" ? followUpSource : "",
      disadvantage: followUpRollMode === "disadvantage" ? followUpSource : ""
    }
    : followUpRollMode;
  const baseRawRollMode = normalizedFollowUpRollMode !== undefined
    ? normalizedFollowUpRollMode
    : ((sess && typeof attackMode === "function") ? attackMode(sess, stats, phase, profile) : null);
  const step1SelectedRiders = [
    ...(selectedReplaceRider ? [selectedReplaceRider] : []),
    ...stagedPreAttackRiders,
    ...selectedModalAttackOptions
  ];
  const _flowDmgTypeChoice = String(fs.selectedActionUpgradeDamageType || fs.selectedDamageType || fs.overrideDamageType || "").trim().toLowerCase();
  const _flowSelectedUpgrades = Array.isArray(fs.selectedActionUpgrades) ? fs.selectedActionUpgrades : null;
  const _flowRiderSpendAmounts = (fs.riderSpendAmounts && typeof fs.riderSpendAmounts === "object") ? fs.riderSpendAmounts : null;
  const _riderModOpts = { baseRollMode: baseRawRollMode, contestOutcomes: fs.contestOutcomes || null, overrideDamageType: _flowDmgTypeChoice, selectedActionUpgradeDamageType: _flowDmgTypeChoice, selectedActionUpgrades: _flowSelectedUpgrades, riderSpendAmounts: _flowRiderSpendAmounts };
  const step1RiderMods = computeSelectedWeaponRiderModifiers(profile, sess, stats, step1SelectedRiders, _riderModOpts);
  const canInspire = Boolean((rollsAttack || isSpecialMeleeMode) && canSpendInspiration(profile, sess));
  const spendInspiration = Boolean(canInspire && fs.spendInspiration);
  const step1AtkFlat = (Number(step1RiderMods?.attackBonusFlat) || 0) + followUpAttackBonus;
  const breakdownRiderModifiers = followUpAttackBonus
    ? {
      ...step1RiderMods,
      attackBonusFlat: step1AtkFlat,
      provenanceTerms: [
        ...(step1RiderMods?.provenanceTerms || []),
        { label: "Attack bonus", sourceName: followUpSource, value: signed(followUpAttackBonus) }
      ]
    }
    : step1RiderMods;
  const _br = stats.burstRapid && typeof stats.burstRapid === "object" ? stats.burstRapid : null;
  const _isBurstMode = Boolean(isSaveMode && !selectedReplaceRider && activeFireModeKey === "burst");
  const _isRapidMode = Boolean(isSaveMode && !selectedReplaceRider && activeFireModeKey === "rapid");
  const _gt = _br?.gunningTradeoff || null;
  const _gtEligibleBonus = _gt
    ? (_isBurstMode ? Math.max(0, Number(_gt.burstDamageBonus) || 0) : (_isRapidMode ? Math.max(0, Number(_gt.rapidDamageBonus) || 0) : 0))
    : 0;
  const _gtAvailable = Boolean(_gt && _gtEligibleBonus > 0);
  const _gtActive = Boolean(_gtAvailable && fs.gunningTradeoff);
  const _gtDcPenalty = _gtActive ? Math.max(0, Number(_gt.dcPenalty) || 0) : 0;
  const _gtDmgBonus = _gtActive ? _gtEligibleBonus : 0;
  const _burstLineAvailable = Boolean(_isBurstMode && _br?.burstLineOption);
  const _burstLineActive = Boolean(_burstLineAvailable && fs.burstLine);
  const _burstAreaLabel = _isBurstMode
    ? (_burstLineActive ? "20\u00D75 ft line" : ((selectedOption?.area?.size || 10) + "-ft cube"))
    : "";
  const _rapidDoubleAvailable = Boolean(_isRapidMode && _br?.rapidDoubleOneSet);
  const _rapidDoubleActive = Boolean(_rapidDoubleAvailable && fs.rapidDoubleOneSet);
  const _hasMaxDamageOnSave1 = Boolean(isSaveMode && Array.isArray(_br?.maxDamageOnSaveRoll) && _br.maxDamageOnSaveRoll.includes(1));
  const _saveSuccessDamage = (isSaveMode && Number(_br?.abilityModForSaveSuccess) > 0) ? Math.trunc(Number(_br.abilityModForSaveSuccess)) : 0;
  const burstRapidState = (_br && isSaveMode && (_isBurstMode || _isRapidMode)) ? {
    hasBurstRapid: true,
    mode: _isBurstMode ? "burst" : "rapid",
    gunningTradeoffAvailable: _gtAvailable,
    gunningTradeoffActive: _gtActive,
    gunningSourceName: _gt?.sourceName || "",
    gunningDcPenalty: _gtAvailable ? Math.max(0, Number(_gt.dcPenalty) || 0) : 0,
    gunningDamageBonus: _gtEligibleBonus,
    burstLineAvailable: _burstLineAvailable,
    burstLineActive: _burstLineActive,
    areaLabel: _burstAreaLabel,
    rapidDoubleOneSetAvailable: _rapidDoubleAvailable,
    rapidDoubleOneSetActive: _rapidDoubleActive,
    hasMaxDamageOnSave1: _hasMaxDamageOnSave1,
    saveSuccessDamage: _saveSuccessDamage
  } : null;
  const effectiveDamageChange = damageChange + _gtDmgBonus;
  const dedupeNotePrefixes = [...new Set([
    ...riderBuckets.all,
    ...modalAttackOptions
  ].flatMap(r => [r?.name, r?.sourceName, r?.source?.name]).map(v => String(v || "").trim().toLowerCase()).filter(Boolean))];
  const breakdown = buildWeaponBreakdownModel(profile, sess, item, effectiveFlowStats, {
    name,
    phase,
    rollMode: normalizedFollowUpRollMode,
    option: selectedOption,
    extraPenalty,
    damageChange: effectiveDamageChange,
    riderModifiers: breakdownRiderModifiers,
    spendInspiration,
    grantedBy: fs.grantedBy || null,
    dedupeNotePrefixes
  });
 const diceMult = Math.max(1, Number(selectedOption?.onFailure?.diceMultiplier) || 1);
 const _dmgFmtOpts = { diceMultiplier: diceMult, damageChange: effectiveDamageChange, hasSpecialNoDice: breakdown.hasSpecialNoDice };
 const normalDmgText = formatWeaponRiderAdjustedDamage(effectiveFlowStats, step1RiderMods, { ..._dmgFmtOpts, isCrit: false });
 const critDmgText = (rollsAttack && (!breakdown.hasSpecialNoDice || step1RiderMods?.replaceDamage || (step1RiderMods?.extraDamageTerms?.length || 0) > 0 || step1RiderMods?.damageMultiplier !== null))
 ? formatWeaponRiderAdjustedDamage(effectiveFlowStats, step1RiderMods, { ..._dmgFmtOpts, isCrit: true })
 : "";
 const saveAbility = selectedReplaceRider
 ? String(replaceSave?.ability || "")
 : String(selectedOption?.saveAbility || "");
 let saveDC = null;
 if (isSaveMode) {
 if (selectedReplaceRider) {
 if (replaceSave?.dc != null && replaceSave.dc !== "" && Number.isFinite(Number(replaceSave.dc))) {
 saveDC = Number(replaceSave.dc);
 } else if (replaceSave?.dcFormula) {
 const rawFormula = String(replaceSave.dcFormula).trim();
 const tok = rawFormula.includes("{") ? rawFormula : ("{" + rawFormula + "}");
 const resolvedStr = String(interpolateRuleTokens(tok, profile, sess) || "").trim();
 const parsed = Number(resolvedStr);
 if (resolvedStr !== "" && Number.isFinite(parsed)) saveDC = parsed;
 }
 } else if (selectedOption) {
 saveDC = Number.isFinite(selectedOption.dcCap)
 ? Math.min(8 + (Number(effectiveFlowStats.toHit) || 0) - extraPenalty, selectedOption.dcCap)
 : (Number.isFinite(selectedOption.saveDC)
 ? (8 + (Number(effectiveFlowStats.toHit) || 0) - extraPenalty)
 : null);
 }
 if (saveDC != null && Number(step1RiderMods?.dcPenalty) > 0) {
 saveDC -= Math.trunc(Number(step1RiderMods.dcPenalty));
 }
 if (saveDC != null && _gtDcPenalty > 0) {
 saveDC -= _gtDcPenalty;
 }
 }
 const saveHalfOnSuccess = Boolean(
 isSaveMode && (
 selectedReplaceRider
 ? String(replaceSave?.saveEffect || "").trim().toLowerCase() === "half"
 : selectedOption?.onSuccess?.halfDamage
 )
 );
 const step1AtkDice = Array.isArray(step1RiderMods?.attackBonusDice) ? step1RiderMods.attackBonusDice : [];
 const attackLabel = isSpecialMeleeMode
 ? (specialMeleeInfo.skillLabel + " " + specialMeleeInfo.checkDisplay)
 : (rollsAttack
 ? formatWeaponToHitDisplay(effectiveFlowStats, extraPenalty - step1AtkFlat, step1AtkDice)
 : (isSaveMode
 ? ((saveDC != null ? ("DC " + saveDC + " ") : "") + (saveAbility ? (saveAbility + " save") : "Save"))
 : (effectiveFlowStats.noAttackRollLabel || "No attack roll")));
 const resourcePlan = buildWeaponAttackResourcePlan(profile, sess, item, effectiveFlowStats, {
 option: isSpecialMeleeMode ? null : selectedOption,
 replaceAttackRider: isSpecialMeleeMode ? null : selectedReplaceRider,
 isSpecialMelee: isSpecialMeleeMode,
 stagedPreAttackRiders: isSpecialMeleeMode ? [] : stagedPreAttackRiders,
 deductPerShotAmmo: fs.deductPerShotAmmo,
 deductThrownWeapon: fs.deductThrownWeapon,
 trackFirstAttack: isSpecialMeleeMode ? false : Boolean(fs.trackFirstAttack),
 hasExternalCommit: Boolean(fs.hasExternalCommit),
 phase,
 tradeoffs: isSpecialMeleeMode ? {} : tradeoffs,
 riderSpendAmounts: isSpecialMeleeMode ? null : _flowRiderSpendAmounts
 });
 if (spendInspiration) {
 resourcePlan.hasStateMutation = true;
 if (!resourcePlan.summaryItems.includes("Spent Inspiration")) resourcePlan.summaryItems.push("Spent Inspiration");
 }
 const outcomeKind = isSpecialMeleeMode ? "contest" : (isSaveMode ? "save" : (isNoAttackRoll ? "auto" : "attack"));
 const outcomeChoices = outcomeKind === "contest"
 ? [
 { id: "succeeded", label: "Succeeded" },
 { id: "failed", label: "Failed" }
 ]
 : (outcomeKind === "attack"
 ? [
 { id: "hit", label: "Hit" },
 { id: "crit", label: "Critical Hit" },
 { id: "miss", label: "Miss" }
 ]
 : (outcomeKind === "save"
 ? [
 { id: "failedSave", label: "Failed Save" },
 ...(_hasMaxDamageOnSave1 ? [{ id: "failedSaveMax", label: "Failed Save (1 on the d20)" }] : []),
 { id: "saved", label: "Saved" }
 ]
 : []));
 const validOutcomeIds = new Set(outcomeChoices.map(c => c.id));
 const selectedOutcome = validOutcomeIds.has(String(fs.outcome || "")) ? String(fs.outcome) : "";
 const allowsOnHitOnSave = Boolean(!isSaveMode || selectedOption?.onFailure?.onHitEffects || selectedOption?.declaredTarget);
 const flowTradeoffKinds = [];
 if (Array.isArray(fs.selectedTradeoffKinds)) {
 for (const tk of fs.selectedTradeoffKinds) { if (tk && !flowTradeoffKinds.includes(tk)) flowTradeoffKinds.push(tk); }
 }
 if (step1RiderMods?.forgoAdvantageApplied && !flowTradeoffKinds.includes("forgoAdvantage")) {
 flowTradeoffKinds.push("forgoAdvantage");
 }
 for (const opt of selectedModalAttackOptions) {
 if (opt?.kind === "forgoProficiency" && !flowTradeoffKinds.includes("forgoProficiency")) flowTradeoffKinds.push("forgoProficiency");
 if (opt?.kind === "forgoAdvantage" && !flowTradeoffKinds.includes("forgoAdvantage")) flowTradeoffKinds.push("forgoAdvantage");
 }
 const activeStepRiders = [selectedReplaceRider, ...stagedPreAttackRiders].filter(Boolean);
 const enhancedShotStatus = resolveEnhancedShotStatus(profile, sess, item, stats, { activeRiders: activeStepRiders });
 const effectiveIsEnhancedShot = fs.isEnhancedShot !== undefined ? Boolean(fs.isEnhancedShot) : Boolean(enhancedShotStatus.active);
 const legalPostRollRiders = filterWeaponRidersForOutcome(riderBuckets, selectedOutcome, {
 allowsOnHitEffects: allowsOnHitOnSave,
 includeKill: Boolean(fs.includeKill),
 isEnhancedShot: effectiveIsEnhancedShot,
 isFollowUpAttack,
 followUpDepth,
 selectedTradeoffKinds: flowTradeoffKinds,
 activeRiders: activeStepRiders,
 session: sess,
 usedSharedCadenceGroups: fs.usedSharedCadenceGroups || null
 });
 const followUpRiders = isFollowUpAttack ? [] : legalPostRollRiders.filter(r => Boolean(r && r.followUpAttack));
 const hasAnyPostRollRiders = Boolean(
 riderBuckets.onHit.length > 0 ||
 riderBuckets.onCrit.length > 0 ||
 riderBuckets.onMiss.length > 0 ||
 riderBuckets.onKill.length > 0 ||
 riderBuckets.onTradeoff.length > 0
 );
 const hasPropertyOutcomes = Boolean((props.outcomes || []).length > 0);
 const hasActivePoisons = Boolean((stats.activePoisons || []).length > 0);
 const rawPostKeys = fs.selectedPostRollKeys ?? fs.appliedPostRollKeys ?? fs.stagedPostRollKeys ?? [];
 const postKeySet = _toStrSet(rawPostKeys);
 const postRiderPool = legalPostRollRiders.length
 ? legalPostRollRiders
 : [...riderBuckets.onHit, ...riderBuckets.onCrit, ...riderBuckets.onMiss, ...riderBuckets.onKill, ...riderBuckets.onTradeoff];
 const selectedPostRollRiders = postKeySet.size
 ? postRiderPool.filter(r => r && (postKeySet.has(r.canonicalKey) || postKeySet.has(r.id) || postKeySet.has(r.name)))
 : [];
 const hasSaveRoll = Boolean(
 isSaveMode ||
 Boolean(selectedOption?.saveAbility) ||
 [selectedReplaceRider, ...stagedPreAttackRiders, ...selectedModalAttackOptions, ...selectedPostRollRiders].some(r => r && (
 r.save?.ability ||
 r.action?.grant?.save?.ability ||
 r.power?.combat?.save?.ability ||
 (Array.isArray(r.riders) && r.riders.some(sr => sr?.save?.ability))
 )) ||
 (Array.isArray(stats.activePoisons) && stats.activePoisons.some(p => p && (p.saveAbility || p.save?.ability || p.saveDC != null || p.dc != null))) ||
 (Array.isArray(props.outcomes) && props.outcomes.some(o => o && (o.saveAbility || o.save?.ability || o.params?.saveAbility || o.params?.save?.ability))) ||
 Boolean(item && !item.unarmed && weaponLoadedAmmoSpec(item)?.params?.saveAbility && weaponLoadedAmmoSpec(item)?.params?.saveDC != null)
 );
 const effectiveToHitForDrt = rollsAttack
 ? ((Number(stats.toHit) || 0) - extraPenalty + step1AtkFlat)
 : stats.toHit;
 const drtCtxBase = {
 effectiveToHit: effectiveToHitForDrt,
 hasAttackRoll: Boolean(rollsAttack),
 hasSaveRoll: Boolean(hasSaveRoll),
 rollMode: breakdown?.rollMode || baseRawRollMode || null,
 forgoAdvantageApplied: Boolean(step1RiderMods?.forgoAdvantageApplied)
 };
 const baseDoubleRollTriggers = resolveWeaponDoubleRollTriggers(profile, sess, stats, drtCtxBase);
 const doubleRollTriggers = (selectedOutcome)
 ? resolveWeaponDoubleRollTriggers(profile, sess, stats, { ...drtCtxBase, outcome: selectedOutcome })
 : baseDoubleRollTriggers;
 const hasDoubleRollTriggers = baseDoubleRollTriggers.length > 0;
 const hasCritExtras = Boolean(
 rollsAttack && (
 (Number(stats.critDice) || 0) > 0 ||
 (Array.isArray(stats.critExtraDice) && stats.critExtraDice.length > 0) ||
 (Number(stats.critFlatBonus) || 0) > 0
 )
 );
 const wModeN = modeChoices.filter(m => m.kind !== "specialMelee").length;
 let prepareChoiceCount = (wModeN > 1 || isSpecialMeleeMode ? 1 : 0) + (riderBuckets.preAttack.length > 0 || modalAttackOptions.length > 0 ? 1 : 0) + (hasTradeoffs ? 1 : 0) + (resourcePlan.hasAmmoChoice ? 1 : 0) + (canInspire ? 1 : 0);
 const skipPrepareStep = Boolean(!isSpecialMeleeMode && prepareChoiceCount === 0 && resourcePlan.canCommit && wModeN === 1 && !fs.hasFocusWarning && !fs.hasRegripBlock);
 const hasBaseDamagePhaseGrants = Boolean(
 (Number(stats.minRollPerDie) || 0) > 0 ||
 (Array.isArray(stats.minRollGrants) && stats.minRollGrants.length > 0) ||
 (Array.isArray(stats.damageRerollRules) && stats.damageRerollRules.length > 0) ||
 stats.damageRollMode === "pmax" ||
 stats.damageRollMode === "pmin"
 );
 const skipOutcomeStep = Boolean(outcomeKind === "auto");
 const skipResultStep = Boolean(
 !isSpecialMeleeMode && !hasSaveRoll && !hasAnyPostRollRiders && !hasPropertyOutcomes && !hasActivePoisons && !hasCritExtras && !hasDoubleRollTriggers && !hasBaseDamagePhaseGrants
 );
 const isThreeStep = Boolean(fs.threeStepFlow || fs.step === "outcome");
 const preOutcomeAdjustRiders = (riderBuckets.preAttack || []).filter(r => Boolean(r && r.allowPostRollBeforeOutcome));
 let activeStep = fs.step === "result"
 ? "result"
 : (fs.step === "outcome" ? "outcome" : (fs.step === "prepare" ? "prepare" : ""));
 if (isThreeStep) {
 if (!activeStep) {
 if (skipPrepareStep && !skipOutcomeStep) activeStep = "outcome";
 else if (skipPrepareStep && !skipResultStep) activeStep = "result";
 else activeStep = "prepare";
 } else if (activeStep === "outcome" && skipOutcomeStep) {
 activeStep = !skipResultStep ? "result" : "prepare";
 } else if (activeStep === "result" && skipResultStep) {
 activeStep = !skipOutcomeStep ? "outcome" : "prepare";
 }
 } else {
 if (!activeStep) {
 activeStep = (skipPrepareStep && !skipResultStep) ? "result" : "prepare";
 } else if (activeStep === "result" && skipResultStep) {
 activeStep = "prepare";
 }
 }
 const rawDrtKeys = fs.selectedDoubleRollKeys ?? fs.activeDoubleRollKeys ?? [];
 const drtKeySet = _toStrSet(rawDrtKeys);
 const allowsDoubleRollOutcome = !selectedOutcome || selectedOutcome === "hit" || selectedOutcome === "crit" || selectedOutcome === "failedSave" || selectedOutcome === "failedSaveMax";
 const selectedDoubleRollTriggers = (drtKeySet.size && allowsDoubleRollOutcome)
 ? doubleRollTriggers.filter(d => d && (drtKeySet.has(d.key) || drtKeySet.has(d.id) || drtKeySet.has(d.mode) || drtKeySet.has(d.sourceName)))
 : [];
 const resultRiderMods = (selectedPostRollRiders.length || selectedDoubleRollTriggers.length)
 ? computeSelectedWeaponRiderModifiers(profile, sess, effectiveFlowStats, [...step1SelectedRiders, ...selectedPostRollRiders], { ..._riderModOpts, outcome: selectedOutcome, activeDoubleRollTriggers: selectedDoubleRollTriggers })
 : step1RiderMods;
 const rawGrantKeys = fs.activeDamageGrantKeys ?? [];
 const activeDamageGrantKeySet = _toStrSet(rawGrantKeys, true);
 const damagePhaseGrants = buildWeaponDamagePhaseGrants(effectiveFlowStats, resultRiderMods, doubleRollTriggers, activeDamageGrantKeySet, {
 isCrit: selectedOutcome === "crit",
 diceMultiplier: diceMult,
 damageChange: effectiveDamageChange
 });
 const includeConditionalMinRoll = Boolean(damagePhaseGrants.minRoll?.conditional && damagePhaseGrants.minRoll?.active);
 const _computeMaxSaveDamageStr = () => {
 const baseDiceCount = Math.max(0, Number(effectiveFlowStats.dice) || 0) * diceMult;
 const baseDieSize = Math.max(0, Number(effectiveFlowStats.die) || 0);
 let diceMaxTotal = baseDiceCount * baseDieSize;
 for (const ed of (Array.isArray(effectiveFlowStats.headlineExtraDice) ? effectiveFlowStats.headlineExtraDice : [])) {
 const c = Math.max(0, Number(ed?.diceCount ?? ed?.count) || 0);
 const d = Math.max(0, Number(ed?.dieSize ?? ed?.die) || 0);
 diceMaxTotal += c * d;
 }
 let riderFlat = Math.trunc(Number(resultRiderMods?.bonusDamage) || 0);
 for (const term of (Array.isArray(resultRiderMods?.extraDamageTerms) ? resultRiderMods.extraDamageTerms : [])) {
 const c = Math.max(0, Number(term?.diceCount ?? term?.count) || 0);
 const d = Math.max(0, Number(term?.dieSize ?? term?.die) || 0);
 const b = Number(term?.bonus) || 0;
 diceMaxTotal += c * d;
 riderFlat += b;
 }
 const bonusTotal = (Number(effectiveFlowStats.bonus) || 0) + effectiveDamageChange + riderFlat;
 const dmgMult = (resultRiderMods?.damageMultiplier !== null && resultRiderMods?.damageMultiplier !== undefined && Number.isFinite(Number(resultRiderMods.damageMultiplier)))
 ? Number(resultRiderMods.damageMultiplier)
 : 1;
 const maxTotal = Math.max(0, Math.floor((diceMaxTotal + bonusTotal) * dmgMult));
 return maxTotal + (effectiveFlowStats.type ? (" " + effectiveFlowStats.type) : "");
 };
 const _formatRapidDoubleNotation = () => {
 const baseSet = formatDiceFormula({
 count: Math.max(0, Number(effectiveFlowStats.dice) || 0),
 die: Math.max(0, Number(effectiveFlowStats.die) || 0),
 bonus: 0
 });
 const totalBonus = (Number(effectiveFlowStats.bonus) || 0) + effectiveDamageChange + (Number(resultRiderMods?.bonusDamage) || 0);
 const bonusPart = totalBonus ? (" " + (totalBonus > 0 ? "+" : "\u2212") + " " + Math.abs(totalBonus)) : "";
 return "2 \u00D7 (" + baseSet + ")" + bonusPart + (effectiveFlowStats.type ? (" " + effectiveFlowStats.type) : "");
 };
 const _saveSuccessDmgStr = (_saveSuccessDamage > 0)
 ? (_saveSuccessDamage + (effectiveFlowStats.type ? (" " + effectiveFlowStats.type) : ""))
 : "";
 const resultDamageNotation = selectedOutcome === "crit"
 ? formatWeaponRiderAdjustedDamage(effectiveFlowStats, resultRiderMods, { ..._dmgFmtOpts, isCrit: true, includeConditionalMinRoll })
 : (selectedOutcome === "failedSaveMax"
 ? _computeMaxSaveDamageStr()
 : ((selectedOutcome === "saved" && !saveHalfOnSuccess && _saveSuccessDamage > 0)
 ? _saveSuccessDmgStr
 : ((selectedOutcome === "failedSave" && _rapidDoubleActive)
 ? _formatRapidDoubleNotation()
 : ((selectedOutcome === "hit" || selectedOutcome === "failedSave" || (selectedOutcome === "saved" && saveHalfOnSuccess))
 ? formatWeaponRiderAdjustedDamage(effectiveFlowStats, resultRiderMods, { ..._dmgFmtOpts, isCrit: false, includeConditionalMinRoll })
 : ""))));
 const prepareSummaryParts = [];
 if (selectedSpecialMelee) prepareSummaryParts.push(selectedSpecialMelee.label);
 else if (selectedReplaceRider) prepareSummaryParts.push(selectedReplaceRider.name);
 else if (selectedOption) prepareSummaryParts.push(selectedOption.label);
 if (_gtActive) prepareSummaryParts.push((_gt?.sourceName || "Forgo Proficiency") + " (\u2212" + _gtDcPenalty + " DC / +" + _gtDmgBonus + " damage)");
 if (_burstLineActive) prepareSummaryParts.push("20\u00D75 ft line");
 if (_rapidDoubleActive) prepareSummaryParts.push("Double one die set");
 for (const sr of stagedPreAttackRiders) prepareSummaryParts.push(sr.name);
 for (const mo of selectedModalAttackOptions) prepareSummaryParts.push(mo.label || mo.name);
 if (extraPenalty !== 0 || damageChange !== 0) {
 prepareSummaryParts.push("Tradeoff");
 }
 const prepareSummary = prepareSummaryParts.join(" · ") || (skipPrepareStep ? "Standard" : "");
 const selectedOutcomeObj = outcomeChoices.find(c => c.id === selectedOutcome) || null;
 const resultSummary = selectedOutcomeObj ? selectedOutcomeObj.label : "";
 const backTarget = isThreeStep
 ? (activeStep === "result" ? (!skipOutcomeStep ? "outcome" : "prepare") : (activeStep === "outcome" ? "prepare" : ""))
 : (activeStep === "result" ? "prepare" : "");
 const isDamagingOutcome = Boolean(
 selectedOutcome === "hit" ||
 selectedOutcome === "crit" ||
 selectedOutcome === "failedSave" ||
 selectedOutcome === "failedSaveMax" ||
 (selectedOutcome === "saved" && (saveHalfOnSuccess || _saveSuccessDamage > 0))
 );
 const phaseIsolation = isThreeStep
 ? {
 showSetupControls: activeStep === "prepare",
 showPreOutcomeAdjusters: activeStep === "outcome",
 showOutcomePicker: activeStep === "outcome",
 showDamagePhaseGrants: activeStep === "result" && isDamagingOutcome,
 showPostOutcomeRiders: activeStep === "result" && Boolean(selectedOutcome || outcomeKind === "auto"),
 showRepeatActions: activeStep === "result"
 }
 : {
 showSetupControls: activeStep === "prepare",
 showPreOutcomeAdjusters: activeStep === "result",
 showOutcomePicker: activeStep === "result",
 showDamagePhaseGrants: activeStep === "result" && isDamagingOutcome,
 showPostOutcomeRiders: activeStep === "result",
 showRepeatActions: activeStep === "result"
 };
 const prepareStep = {
 id: "prepare", index: 1, label: (isImprovisedMeleeMode || isSpecialMeleeMode) ? "Prepare & Attack" : verbs.step1Heading, summary: prepareSummary,
 status: activeStep === "prepare" ? "active" : (skipPrepareStep && !fs.committed ? "skipped" : "completed"),
 clickable: isThreeStep ? (activeStep === "outcome" || activeStep === "result") : (activeStep === "result")
 };
 const resultStepItem = {
 id: "result", index: isThreeStep ? 3 : 2, label: "Resolve Result",
 summary: isThreeStep ? "" : resultSummary,
 status: skipResultStep ? "skipped" : (activeStep === "result" ? "active" : "upcoming"),
 clickable: isThreeStep ? false : Boolean(!skipResultStep && activeStep === "prepare" && fs.committed)
 };
 const steps = isThreeStep
 ? [prepareStep, { id: "outcome", index: 2, label: "Roll & Outcome", summary: resultSummary, status: skipOutcomeStep ? "skipped" : (activeStep === "outcome" ? "active" : (activeStep === "result" ? "completed" : "upcoming")), clickable: Boolean(!skipOutcomeStep && activeStep === "result") }, resultStepItem]
 : [prepareStep, resultStepItem];
 const _flowDmgMeta = (rm) => ({
 critRangeDelta: Number(rm?.critRangeDelta) || 0,
 damageRollMode: (rm?.damageRollMode === "pmax" || stats.damageRollMode === "pmax") ? "pmax" : (stats.damageRollMode || "normal"),
 secondaryTargetTerms: Array.isArray(rm?.secondaryTargetTerms) ? rm.secondaryTargetTerms : [],
 maximizeDamage: rm?.maximizeDamage || null,
 damageMultiplier: rm?.damageMultiplier ?? null,
 overrideDamageType: rm?.overrideDamageType || stats.overrideDamageType || null,
 damageTypeOptions: Array.from(new Set([...(stats.overrideDamageTypeOptions || []), ...(rm?.overrideDamageTypeOptions || [])])),
 damageTypes: Array.from(new Set([String((rm?.replaceDamage ? rm.replaceDamageType : (rm?.overrideDamageType || stats.type)) || "").trim().toLowerCase(), ...((rm?.extraDamageTerms || []).map(t => String(t?.damageType || "").trim().toLowerCase()))].filter(Boolean))),
 provenanceTerms: Array.isArray(rm?.provenanceTerms) ? rm.provenanceTerms : [],
 riderModifiers: rm
 });
 const breadcrumbs = steps.filter(s => s.status !== "skipped" || s.clickable);
 const effectiveVerbs = isSpecialMeleeMode
 ? { ...verbs, step1Heading: "Prepare & Attack", commitVerb: selectedSpecialMelee.id === "grapple" ? "Grapple" : (selectedSpecialMelee.id === "shove" ? "Shove" : "Trip") }
 : (isImprovisedMeleeMode ? { ...verbs, isRangedFirearm: false, step1Heading: "Prepare & Attack", commitVerb: "Attack" } : verbs);
 const effectiveBreakdown = isSpecialMeleeMode
 ? { ...breakdown, formulas: [specialMeleeInfo.formulaSpec], rollMode: specialMeleeInfo.rollMode, facts: {}, notes: [], properties: { list: [], outcomes: [] } }
 : breakdown;
 return {
 valid: modeChoices.length > 0,
 name,
 verbs: effectiveVerbs,
 isSpecialMeleeMode,
 isImprovisedMeleeMode,
 effectiveStats: effectiveFlowStats,
 firestormRangeState,
 burstRapidState,
 specialMelee: isSpecialMeleeMode ? { ...specialMeleeInfo, selected: selectedSpecialMelee } : null,
 enhancedShotStatus,
 phase,
 activeStep,
 backTarget,
 skipPrepareStep,
 skipOutcomeStep,
 skipResultStep,
 phaseIsolation,
 outcomeStep: {
 outcomeKind,
 outcomeChoices,
 selectedOutcome,
 allowPostRollAdjusters: preOutcomeAdjustRiders,
 hasAllowPostRollAdjusters: preOutcomeAdjustRiders.length > 0,
 attackLabel,
 saveAbility,
 saveDC,
 saveHalfOnSuccess,
 rollMode: effectiveBreakdown.rollMode
 },
 prepareChoiceCount,
 attackOptions,
 modeChoices,
 selectedModeKey,
 selectedOption,
 selectedReplaceRider,
 riderBuckets,
 stagedPreAttackRiders,
 modalAttackOptions,
 selectedModalAttackOptions,
 doubleRollTriggers,
 selectedDoubleRollTriggers,
 tradeoffLimits,
 tradeoffs,
 hasTradeoffs,
 extraPenalty,
 damageChange,
 isSaveMode,
 isNoAttackRoll,
 rollsAttack,
 canSpendInspiration: canInspire,
 spendInspiration,
 riderModifiers: step1RiderMods,
 damagePhaseGrants,
 breakdown: effectiveBreakdown,
 preparePreview: {
 attackLabel,
 damageNotation: isSpecialMeleeMode ? "" : normalDmgText,
 critDamageNotation: isSpecialMeleeMode ? "" : critDmgText,
 saveAbility,
 saveDC,
 saveHalfOnSuccess,
 saveSuccessDamage: _saveSuccessDamage,
 burstAreaLabel: _burstAreaLabel,
 rapidDoubleOneSetActive: _rapidDoubleActive,
 gunningTradeoffActive: _gtActive,
 gunningDcPenalty: _gtDcPenalty,
 gunningDamageBonus: _gtDmgBonus,
 rollMode: effectiveBreakdown.rollMode,
 ignoresShieldAC: Boolean(step1RiderMods?.ignoresShieldAC),
 coverReduction: Number(step1RiderMods?.coverReduction) || 0,
 dcPenalty: Number(step1RiderMods?.dcPenalty) || 0,
 ..._flowDmgMeta(step1RiderMods)
 },
 resultStep: {
 outcomeKind,
 outcomeChoices,
 selectedOutcome,
 isMaxDamage: selectedOutcome === "failedSaveMax",
 requiresExplicitOutcome: isSpecialMeleeMode,
 legalPostRollRiders,
 selectedPostRollRiders,
 hasAnyPostRollRiders,
 hasPropertyOutcomes,
 hasActivePoisons,
 hasDoubleRollTriggers,
 doubleRollTriggers,
 selectedDoubleRollTriggers,
 activeDoubleRollEffects: Array.isArray(resultRiderMods?.activeDoubleRollEffects) ? resultRiderMods.activeDoubleRollEffects : [],
 damageRollModeSources: Array.isArray(resultRiderMods?.damageRollModeSources) ? resultRiderMods.damageRollModeSources : [],
 saveHalfOnSuccess,
 saveSuccessDamage: _saveSuccessDamage,
 resultDamageNotation,
 damagePhaseGrants,
 ..._flowDmgMeta(resultRiderMods)
 },
 resourcePlan,
 steps,
 breadcrumbs,
 isFollowUpAttack,
 followUpDepth,
 followUpContext,
 followUpRiders,
 dynamicPipeline: (typeof planDynamicAttackPipeline === "function")
 ? planDynamicAttackPipeline(profile, session, { riderBuckets, followUpRiders, prepareChoiceCount, modeChoices, hasTradeoffs, canSpendInspiration: canInspire, resultStep: { outcomeKind, selectedOutcome, legalPostRollRiders, hasPropertyOutcomes, hasActivePoisons }, damageChange, skipPrepareStep, skipOutcomeStep, skipResultStep }, fs, { item, stats, resultRiderMods, selectedOutcome })
 : null
 };
}
function resolveConjuredWeapons(profile, session = null, raging = false) {
 if (!profile || !session) return [];
 const cEff = resolveCombatEffects(profile, session);
 const rules = Array.isArray(cEff?.conjuredWeapons)
 ? cEff.conjuredWeapons
 : (cEff?.weaponRules || []).filter(wr => wr && wr.kind === "conjuredWeapon");
 if (!rules.length) return [];
 const traits = characterTraits(profile, session);
 const interp = txt => {
 const raw = String(txt ?? "");
 if (!raw || !raw.includes("{")) return raw;
 return interpolateRuleTokens(raw, profile, session);
 };
 const results = [];
 const seenIds = new Set();
 for (const wr of rules) {
 const p = wr?.params && typeof wr.params === "object" ? wr.params : {};
 const name = String(p.name || wr.sourceName || wr.source?.name || "Conjured Weapon").trim();
 const slug = String(p.id || normalizeName(name) || ("conjured_" + results.length)).trim();
 const id = "conjured:" + slug;
 if (seenIds.has(id)) continue;
 seenIds.add(id);
 const castLevel = Number.isFinite(Number(wr.source?.castLevel)) ? Number(wr.source.castLevel) : 0;
 let dice = 1;
 let die = 4;
 if (p.useMartialArtsDie) {
 dice = 1;
 die = (traits.martialArtsDie && traits.martialArtsDie > 0) ? traits.martialArtsDie : 4;
 } else if (p.die) {
 try {
 const parsed = parseDiceFormula(String(p.die), { allowSuffix: true });
 if (parsed.count > 0 && parsed.die > 0) {
 dice = parsed.count;
 die = parsed.die;
 }
 } catch {}
 }
 if (Array.isArray(p.upcastSteps) && p.upcastSteps.length && castLevel > 0) {
 let stepDice = null;
 for (const step of p.upcastSteps) {
 if (!Array.isArray(step) || step.length < 2) continue;
 const [reqLvl, val] = step;
 if (castLevel >= Number(reqLvl) && Number.isFinite(Number(val)) && Number(val) > 0) {
 stepDice = Number(val);
 }
 }
 if (stepDice !== null) dice = stepDice;
 }
 let bonusDamage = 0;
 if (Number.isFinite(Number(p.bonusDamage))) {
 bonusDamage += Number(p.bonusDamage);
 }
 if (p.bonusDamageFormula != null && String(p.bonusDamageFormula).trim()) {
 const evaluated = interp(p.bonusDamageFormula).trim();
 const num = Number(evaluated.replace(/^[+]/, "").replace(/^−/, "-"));
 if (Number.isFinite(num)) bonusDamage += num;
 }
 const props = Array.isArray(p.properties) ? p.properties.map(x => String(x || "").trim()).filter(Boolean) : [];
 const extraNotes = [];
 if (p.cannotDisarmWhileConscious) extraNotes.push("Cannot be disarmed while conscious");
 if (p.lightRadius && (Number(p.lightRadius.bright) > 0 || Number(p.lightRadius.dim) > 0)) {
 const br = Number(p.lightRadius.bright) || 0;
 const dm = Number(p.lightRadius.dim) || 0;
 extraNotes.push("Sheds " + br + " ft. bright light" + (dm ? " / +" + dm + " ft. dim light" : ""));
 }
 if (Array.isArray(p.notes)) {
 for (const n of p.notes) {
 const clean = interp(n).trim();
 if (clean) extraNotes.push(clean);
 }
 }
 const syntheticRule = {
 name,
 category: "Weapon",
 classification: String(p.classification || (p.monkWeapon ? "Simple Vibroweapon" : "Simple Lightweapon")),
 dice,
 die,
 damage: String(p.damageType || "kinetic"),
 damageType: String(p.damageType || "kinetic"),
 properties: props,
 effects: [],
 _conjured: true,
 _conjuredProficient: p.proficient !== false,
 _conjuredMonkWeapon: Boolean(p.monkWeapon),
 _conjuredAbilityOverride: p.abilityOverride || null,
 _conjuredAbilityLabel: p.abilityLabel || name,
 _conjuredBonusDamage: bonusDamage,
 _conjuredBonusDamageLabel: p.bonusDamageLabel || name,
 _conjuredBonusDamageType: p.bonusDamageType || String(p.damageType || "kinetic"),
 _conjuredSource: wr.source || (wr.sourceName ? { name: wr.sourceName } : null),
 _conjuredSourceName: wr.sourceName || wr.source?.name || name,
 _conjuredNotes: extraNotes
 };
 const syntheticItem = {
 id,
 name,
 equipped: true,
 quantity: 1,
 conjured: true,
 _conjuredRule: syntheticRule
 };
 const stats = weaponStats(profile, syntheticItem, raging, session);
 if (!stats) continue;
 results.push({
 id,
 name,
 item: syntheticItem,
 stats,
 damageNotation: damageNotation(stats),
 source: syntheticRule._conjuredSource,
 sourceName: syntheticRule._conjuredSourceName,
 conjured: true,
 thrownCapable: Boolean(stats.thrown),
 returning: Boolean(stats.weaponProperties?.returning),
 cannotDisarmWhileConscious: Boolean(p.cannotDisarmWhileConscious),
 lightRadius: p.lightRadius || null,
 castLevel
 });
 }
 return results;
}
function isEligibleAnimatedWeapon(item, spec = null) {
 if (!item || typeof item !== "object") return false;
 if (item.stored) return false;
 if (item.quantity !== undefined && Number(item.quantity) <= 0) return false;
 const active = activeWeaponRule(item);
 const rule = active?.rule || itemRule(item.name, item);
 if (!rule || rule.category !== "Weapon") return false;
 const cls = String(rule.proficiencyClassification || rule.classification || "").toLowerCase().replace(/\s+/g, "");
 const filter = String(spec?.filter || "lightOrVibro");
 if (filter === "lightOrVibro") return cls.includes("lightweapon") || cls.includes("vibroweapon");
 if (filter === "lightweapon") return cls.includes("lightweapon");
 if (filter === "vibroweapon") return cls.includes("vibroweapon");
 if (filter === "melee") return !cls.includes("blaster") && !Boolean(rule.ranged);
 if (filter === "anyWeapon") return true;
 return false;
}
function resolveEligibleAnimatedWeapons(profile, session = null, spec = null) {
 if (!session || !Array.isArray(session.equipped)) return [];
 const out = [];
 for (const item of session.equipped) {
 if (!isEligibleAnimatedWeapon(item, spec)) continue;
 const active = activeWeaponRule(item);
 const rule = active?.rule || itemRule(item.name, item);
 if (!rule) continue;
 const damageType = String(rule.damageType || rule.damage || "kinetic").trim().toLowerCase() || "kinetic";
 out.push({
 id: item.id,
 itemId: item.id,
 name: String(item.name || rule.name || "Weapon").trim(),
 damageType,
 classification: String(rule.classification || ""),
 quantity: Math.max(1, Math.trunc(Number(item.quantity) || 1)),
 equipped: Boolean(item.equipped),
 attackBonus: Number(item.attackBonus) || 0,
 damageBonus: Number(item.damageBonus) || 0,
 source: "inventory",
 item
 });
 }
 return out;
}
function resolveWeaponSelectSpecForEffect(profile, session, effectName) {
 const key = normalizeName(effectName);
 if (!key) return null;
 if (typeof powerRule === "function") {
 const pow = powerRule(effectName);
 if (pow && pow.weaponSelectSpec && typeof pow.weaponSelectSpec === "object") {
 return {
 spec: pow.weaponSelectSpec,
 sourceKind: "power",
 sourceName: pow.name,
 sourceClassName: "",
 baseLevel: Number(pow.level) || 0
 };
 }
 }
 if (profile && session) {
 const grants = resolveResourceEffects(profile, session).actionGrants || [];
 for (const g of grants) {
 if (!g || !g.weaponSelectSpec || typeof g.weaponSelectSpec !== "object") continue;
 if (normalizeName(g.toggleEffect?.name) === key || normalizeName(g.name) === key) {
 return {
 spec: g.weaponSelectSpec,
 sourceKind: g.source?.kind || "archetype",
 sourceName: g.source?.name || g.name,
 sourceClassName: g.source?.className || "",
 baseLevel: 0
 };
 }
 }
 }
 return null;
}
function resolveAnimatedWeaponAttacks(profile, session = null) {
 if (!profile || !session || !Array.isArray(session.effects) || !session.effects.length) return [];
 const activeConds = new Set(session.effects.map(e => normalizeName(e?.name)).filter(Boolean));
 const cState = conditionState(session, profile);
 const hasEndedByCondition = c => {
 const nc = normalizeName(c);
 if (!nc) return false;
 if (nc === "incapacitated" && cState?.incapacitated) return true;
 return activeConds.has(nc);
 };
 const cast = castingStats(profile, session);
 const invById = new Map();
 for (const eq of session.equipped || []) {
 if (eq && eq.id && !eq.stored && (eq.quantity === undefined || Number(eq.quantity) > 0)) {
 invById.set(eq.id, eq);
 }
 }
 const formatSignedBonus = n => (n > 0 ? ("+" + n) : n < 0 ? ("\u2212" + Math.abs(n)) : "");
 const cards = [];
 for (const ef of session.effects) {
 if (!ef || !ef.name) continue;
 const resolved = resolveWeaponSelectSpecForEffect(profile, session, ef.name);
 if (!resolved || !resolved.spec) continue;
 const spec = resolved.spec;
 if (Array.isArray(spec.endsOnConditions) && spec.endsOnConditions.some(hasEndedByCondition)) {
 continue;
 }
 const dmgSpec = spec.damage && typeof spec.damage === "object" ? spec.damage : {};
 const scaling = dmgSpec.scaling && typeof dmgSpec.scaling === "object" ? dmgSpec.scaling : null;
 const baseLevel = Number(scaling?.baseLevel ?? resolved.baseLevel) || 0;
 const castLevel = Number.isFinite(Number(ef.castLevel)) && Number(ef.castLevel) > 0
 ? Number(ef.castLevel)
 : baseLevel;
 let diceCount = Number(dmgSpec.diceCount) || 1;
 const dieSize = Number(dmgSpec.dieSize) || 8;
 if (scaling && scaling.mode === "upcast" && castLevel > baseLevel) {
 const stepLevels = Math.max(1, Number(scaling.stepLevels ?? scaling.everyLevels) || 1);
 const perStep = Number(scaling.perStepDice ?? scaling.dicePerLevel) || 1;
 diceCount += Math.floor((castLevel - baseLevel) / stepLevels) * perStep;
 }
 const attackKind = String(spec.attackKind || "force");
 const attackMode = String(spec.attackMode || "melee");
 const abilityMod = dmgSpec.addAbilityMod
 ? (attackKind === "tech" ? (Number(cast?.techMod) || 0) : (Number(cast?.forceMod) || 0))
 : 0;
 const baseToHit = attackKind === "tech" ? (Number(cast?.techAttack) || 0) : (Number(cast?.forceAttack) || 0);
 const saveDC = attackKind === "tech" ? (Number(cast?.techDC) || 0) : (Number(cast?.forceDC) || 0);
 const moveRangeFeet = Number(spec.moveRangeFeet) || 0;
 const attackReachFeet = Number(spec.attackReachFeet) || 0;
 let auraRadiusFeet = Number(spec.auraRadiusFeet) || 0;
 if (auraRadiusFeet && Number(spec.upcastAuraRadiusFeet) > 0 && Number(spec.upcastAuraMinLevel) > 0 && castLevel >= Number(spec.upcastAuraMinLevel)) {
 auraRadiusFeet = Number(spec.upcastAuraRadiusFeet);
 }
 const rawSelected = Array.isArray(ef.animatedWeapons) ? ef.animatedWeapons : [];
 const maxCount = Number(spec.maxCount) > 0 ? Number(spec.maxCount) : rawSelected.length;
 const selected = rawSelected.slice(0, maxCount);
 if (!selected.length) {
 const bonus = abilityMod;
 const damageType = "weapon";
 const dmgText = formatGroupedDamageNotation([{ count: diceCount, die: dieSize, bonus, damageType }]);
 const statSig = attackMode === "save"
 ? JSON.stringify(["__generic__", "save", spec.saveAbility || "Dexterity", saveDC, spec.saveEffect || "half", diceCount, dieSize, bonus, damageType, auraRadiusFeet])
 : JSON.stringify(["__generic__", attackMode, attackKind, baseToHit, diceCount, dieSize, bonus, damageType, moveRangeFeet, attackReachFeet]);
 cards.push({
 effectName: ef.name,
 sourceKind: resolved.sourceKind,
 sourceName: resolved.sourceName,
 sourceClassName: resolved.sourceClassName || "",
 actionZone: spec.actionZone || null,
 attackKind,
 attackMode,
 toHit: attackMode === "save" ? null : baseToHit,
 saveAbility: attackMode === "save" ? (spec.saveAbility || "Dexterity") : null,
 saveDC: attackMode === "save" ? saveDC : null,
 saveEffect: attackMode === "save" ? (spec.saveEffect || "half") : null,
 dice: diceCount,
 die: dieSize,
 bonus,
 damageType,
 damageNotation: dmgText,
 doublesOnCrit: Boolean(dmgSpec.doublesOnCrit),
 moveRangeFeet,
 attackReachFeet,
 auraRadiusFeet,
 castLevel,
 count: 1,
 weaponName: ef.name,
 label: ef.name,
 weapons: [],
 statSig,
 isGenericFallback: true
 });
 continue;
 }
 const groupedBySig = new Map();
 const effectCards = [];
 for (const sel of selected) {
 if (!sel || typeof sel !== "object") continue;
 const isInv = sel.source !== "adhoc";
 const liveItem = isInv ? invById.get(sel.itemId || sel.id) : null;
 const liveRule = liveItem ? (activeWeaponRule(liveItem).rule || itemRule(liveItem.name, liveItem)) : null;
 const weaponName = String(liveItem?.name || sel.name || ef.name).trim();
 const damageType = String(liveRule?.damageType || liveRule?.damage || sel.damageType || "kinetic").trim().toLowerCase() || "kinetic";
 const itemAtkBonus = liveItem ? (Number(liveItem.attackBonus) || 0) : 0;
 const itemDmgBonus = liveItem ? (Number(liveItem.damageBonus) || 0) : 0;
 const toHit = attackMode === "save" ? null : (baseToHit + itemAtkBonus);
 const bonus = abilityMod + itemDmgBonus;
 const dmgText = formatGroupedDamageNotation([{ count: diceCount, die: dieSize, bonus, damageType }]);
 const statSig = attackMode === "save"
 ? JSON.stringify([normalizeName(weaponName), "save", spec.saveAbility || "Dexterity", saveDC, spec.saveEffect || "half", diceCount, dieSize, bonus, damageType, auraRadiusFeet])
 : JSON.stringify([normalizeName(weaponName), attackMode, attackKind, toHit, diceCount, dieSize, bonus, damageType, moveRangeFeet, attackReachFeet]);
 const weaponEntry = {
 id: sel.id || sel.itemId || "",
 itemId: isInv ? (sel.itemId || sel.id || "") : "",
 name: weaponName,
 damageType,
 source: isInv ? "inventory" : "adhoc"
 };
 const existing = groupedBySig.get(statSig);
 if (existing) {
 existing.count += 1;
 existing.weapons.push(weaponEntry);
 existing.label = existing.count + "\u00d7 " + existing.weaponName;
 } else {
 const card = {
 effectName: ef.name,
 sourceKind: resolved.sourceKind,
 sourceName: resolved.sourceName,
 sourceClassName: resolved.sourceClassName || "",
 actionZone: spec.actionZone || null,
 attackKind,
 attackMode,
 toHit,
 saveAbility: attackMode === "save" ? (spec.saveAbility || "Dexterity") : null,
 saveDC: attackMode === "save" ? saveDC : null,
 saveEffect: attackMode === "save" ? (spec.saveEffect || "half") : null,
 dice: diceCount,
 die: dieSize,
 bonus,
 damageType,
 damageNotation: dmgText,
 doublesOnCrit: Boolean(dmgSpec.doublesOnCrit),
 moveRangeFeet,
 attackReachFeet,
 auraRadiusFeet,
 castLevel,
 count: 1,
 weaponName,
 label: weaponName,
 weapons: [weaponEntry],
 statSig,
 isGenericFallback: false
 };
 groupedBySig.set(statSig, card);
 effectCards.push(card);
 }
 }
 for (const c of effectCards) cards.push(c);
 }
 return cards;
}
function formatGroupedDamageNotation(components, options = {}) {
 const list = Array.isArray(components) ? components : (components ? [components] : []);
 const minusSign = (typeof options.minusSign === "string" && options.minusSign.length) ? options.minusSign : "−";
 const includeType = options.includeType !== false;
 const groupOrder = [];
 const groups = new Map();
 const getGroup = rawType => {
 const display = String(rawType == null ? "" : rawType).trim();
 const key = display.toLowerCase();
 if (!groups.has(key)) {
 const g = { key, display, diceBuckets: new Map(), bonus: 0, hasForceFlat: false };
 groups.set(key, g);
 groupOrder.push(g);
 }
 return groups.get(key);
 };
 const addDieTerm = (g, count, die, minRollPerDie) => {
 const c = Number(count) || 0;
 const d = Number(die) || 0;
 if (c <= 0 || d <= 0) return;
 const m = Number(minRollPerDie) > 0 ? Math.trunc(Number(minRollPerDie)) : 0;
 const bKey = d + "|" + m;
 if (g.diceBuckets.has(bKey)) {
 g.diceBuckets.get(bKey).count += c;
 } else {
 g.diceBuckets.set(bKey, { count: c, die: d, minRollPerDie: m });
 }
 };
 for (const comp of list) {
 if (!comp || typeof comp !== "object") continue;
 const g = getGroup(comp.damageType != null ? comp.damageType : comp.type);
 const compMin = (Number(comp.minRollPerDie) > 0 && !comp.minRollCondition) ? Math.trunc(Number(comp.minRollPerDie)) : 0;
 if (Array.isArray(comp.terms) && comp.terms.length) {
 for (const t of comp.terms) {
 if (!t) continue;
 const tMin = (Number(t.minRollPerDie) > 0 && !t.minRollCondition) ? Math.trunc(Number(t.minRollPerDie)) : compMin;
 addDieTerm(g, t.count != null ? t.count : t.dice, t.die != null ? t.die : t.dieSize, tMin);
 }
 } else {
 addDieTerm(g, comp.count != null ? comp.count : comp.dice, comp.die != null ? comp.die : comp.dieSize, compMin);
 }
 const bVal = Number(comp.bonus != null ? comp.bonus : (comp.flat != null ? comp.flat : 0));
 if (Number.isFinite(bVal) && bVal !== 0) g.bonus += Math.trunc(bVal);
 if (comp.forceFlat) g.hasForceFlat = true;
 }
 const outParts = [];
 for (const g of groupOrder) {
 const terms = Array.from(g.diceBuckets.values()).sort((a, b) => (b.die - a.die) || (b.minRollPerDie - a.minRollPerDie));
 let expr = "";
 if (terms.length > 0) {
 expr = terms.map(t => (t.minRollPerDie > 0)
 ? formatDiceWithMin(t.count, t.die, t.minRollPerDie)
 : (t.count + "d" + t.die)
 ).join(" + ");
 if (g.bonus > 0) expr += " + " + g.bonus;
 else if (g.bonus < 0) expr += " " + minusSign + " " + Math.abs(g.bonus);
 } else if (g.bonus !== 0 || g.hasForceFlat) {
 const flatVal = g.hasForceFlat ? Math.max(1, g.bonus) : g.bonus;
 expr = flatVal < 0 ? (minusSign + Math.abs(flatVal)) : String(flatVal);
 }
 if (!expr) continue;
 const typeSuffix = (includeType && g.display) ? (" " + g.display) : "";
 outParts.push(expr + typeSuffix);
 }
 return outParts.join(" + ");
}
function damageNotation(stats, opts = {}) {
 if (!stats || typeof stats !== "object") return "";
 if (stats.override) return String(stats.override);
 const o = opts && typeof opts === "object" ? opts : {};
 return formatGroupedDamageNotation(_weaponDamageComponents(stats, false, 1, 0, { includeConditionalMinRoll: Boolean(o.includeConditionalMinRoll) }));
}
function equipmentGroup(rule) {
 if (rule?.armor === "Shield") return "shield";
 if (rule?.category === "Armor") return "armor";
 if (rule?.category === "Weapon") return "weapon";
 if (rule?.castingFocus && typeof rule.castingFocus === "object") return "focus";
 return "";
}
function buildEquipmentSearchTokens(rule) {
 if (!rule || typeof rule !== "object") return [];
 const out = [];
 const seen = new Set();
 const add = raw => {
 const clean = String(raw || "")
 .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
 .replace(/[_-]+/g, " ")
 .replace(/\s+/g, " ")
 .trim()
 .toLowerCase();
 if (!clean || seen.has(clean)) return;
 seen.add(clean);
 out.push(clean);
 };
 const grp = equipmentGroup(rule);
 if (grp) add(grp);
 if (grp === "shield") {
 const tier = shieldTierOf(rule);
 if (tier) add(tier + " shield");
 if (!shieldOccupiesHand(rule)) {
 add("forearm");
 add("forearm shield");
 }
 } else if (grp === "armor" && typeof rule.armor === "string" && rule.armor.trim()) {
 add(rule.armor + " armor");
 }
 if (rule.castingFocus && typeof rule.castingFocus === "object") {
 add("focus");
 add("casting focus");
 const domain = String(rule.castingFocus.domain || "").trim().toLowerCase();
 if (domain) {
 add(domain);
 add(domain + " focus");
 add(domain + " casting focus");
 }
 const mount = String(rule.castingFocus.mount || "").trim().toLowerCase();
 if (mount) {
 add(mount);
 if (mount === "forearm") add("forearm mounted");
 else if (mount === "hand") add("handheld");
 }
 }
 if (typeof rule.mountSlot === "string" && rule.mountSlot.trim()) {
 const slot = rule.mountSlot.trim().toLowerCase();
 add(slot);
 if (slot === "forearm") add("forearm mounted");
 }
 const effects = Array.isArray(rule.effects) ? rule.effects : [];
 for (const eff of effects) {
 if (!eff || typeof eff !== "object") continue;
 if (eff.type === "consumableRule") {
 add("consumable");
 if (eff.kind) add(eff.kind);
 if (eff.params && typeof eff.params.substanceKind === "string" && eff.params.substanceKind.trim()) {
 add(eff.params.substanceKind);
 }
 } else if (eff.type === "weaponRule") {
 if (eff.kind === "explosive" || (eff.params && eff.params.explosiveKind)) {
 add("explosive");
 if (eff.params && eff.params.explosiveKind) add(eff.params.explosiveKind);
 } else if (eff.kind === "specializedAmmo" || eff.kind === "areaAmmo" || eff.kind === "standardAmmo") {
 add("ammunition");
 add("ammo");
 add(eff.kind);
 }
 }
 }
 return out;
}
function equippedRule(session, group) {
 return (session?.equipped || []).filter(item => item.equipped).map(item => itemRule(item.name, item))
 .find(rule => equipmentGroup(rule) === group);
}
function _hasSessionEffectNorm(session, normName) {
 return Boolean(session && Array.isArray(session.effects) && session.effects.some(e => e && normalizeName(e.name) === normName));
}
function isShieldItemAnchored(eq, session = null) {
 if (!eq || !eq.equipped) return false;
 if (eq.anchored) return true;
 if (!session) return false;
 const rule = itemRule(eq.name, eq);
 return Boolean(equipmentGroup(rule) === "shield" && armorPropertyProfile(rule?.properties).anchor && _hasSessionEffectNorm(session, "shield anchored"));
}
function isShieldItemInterlocked(eq, session = null) {
 if (!eq || !eq.equipped || isShieldItemAnchored(eq, session)) return false;
 if (eq.interlocked) return true;
 if (!session) return false;
 const rule = itemRule(eq.name, eq);
 return Boolean(equipmentGroup(rule) === "shield" && armorPropertyProfile(rule?.properties).interlocking > 0 && _hasSessionEffectNorm(session, "shields interlocked"));
}
function isShieldItemLambentActive(eq, session = null) {
 if (!eq || !eq.equipped) return false;
 if (eq.lambentActive) return true;
 if (!session) return false;
 const rule = itemRule(eq.name, eq);
 return Boolean(equipmentGroup(rule) === "shield" && armorPropertyProfile(rule?.properties).lambent && _hasSessionEffectNorm(session, "lambent shield light"));
}
function syncShieldItemStateFromEffect(session, effectName, isActive) {
 if (!session || !effectName) return;
 const key = normalizeName(effectName);
 if (key !== "shield anchored" && key !== "shields interlocked" && key !== "lambent shield light") return;
 const sh = (session.equipped || []).find(eq => eq && eq.equipped && equipmentGroup(itemRule(eq.name, eq)) === "shield");
 if (!sh) return;
 const prof = armorPropertyProfile(itemRule(sh.name, sh)?.properties);
 if (key === "shield anchored") {
 if (isActive && prof.anchor) {
 sh.anchored = true;
 sh.interlocked = false;
 if (Array.isArray(session.effects)) {
 session.effects = session.effects.filter(e => !e || normalizeName(e.name) !== "shields interlocked");
 }
 } else if (!isActive) {
 sh.anchored = false;
 }
 } else if (key === "shields interlocked") {
 sh.interlocked = Boolean(isActive && prof.interlocking > 0 && !isShieldItemAnchored(sh, session));
 } else if (key === "lambent shield light") {
 sh.lambentActive = Boolean(isActive && prof.lambent);
 }
}
function equippedUnanchoredShield(session) {
 const item = (session?.equipped || []).find(eq => eq.equipped && !isShieldItemAnchored(eq, session) && equipmentGroup(itemRule(eq.name, eq)) === "shield");
 return item ? itemRule(item.name, item) : null;
}
function shieldTierOf(rule) {
 if (!rule || rule.armor !== "Shield") return "";
 if (Number(rule.ac) >= 3 || /heavy/i.test(rule.name || "")) return "Heavy";
 if (Number(rule.ac) === 2 || /medium/i.test(rule.name || "")) return "Medium";
 return "Light";
}
function shieldOccupiesHand(rule) {
 if (!rule || rule.armor !== "Shield") return false;
 if (rule.mountSlot === "forearm" || shieldTierOf(rule) === "Light") return false;
 return true;
}
function armorStats(profile, session) {
 return _cachedFor("armorStats", profile, session, () => _armorStatsUncached(profile, session));
 return _armorStatsUncached(profile, session);
}
function _armorStatsUncached(profile, session) {
 const armor = equippedRule(session, "armor");
 const shield = equippedRule(session, "shield");
 const scores = effectiveScores(profile, session);
 const sp = speciesRecord(profile?.species);
 const traits = characterTraits(profile, session);
 const effMods = activeEffectModifiers(profile, session);
 const rawDex = modifier(scores.Dexterity);
 const defTraitsForCap = resolveDefenseEffects(profile, session).combatTraits || [];
 const hasDexCap3 = defTraitsForCap.some(ct => ct.kind === "dexCap3");
 const maxDexACFromTraits = defTraitsForCap
 .filter(ct => ct.kind === "maxDexAC" && Number.isFinite(ct.value))
 .reduce((min, ct) => Math.min(min, ct.value), Infinity);
 const maxDexCap = Math.min(
 maxDexACFromTraits,
 hasDexCap3 ? 3 : Infinity
 );
 const dex = Number.isFinite(maxDexCap) ? Math.min(rawDex, maxDexCap) : rawDex;
 const unanchoredShield = equippedUnanchoredShield(session);
 const allowUnarmored = Boolean(traits.unarmoredDefense && !armor && (traits.unarmoredDefenseAllowsShield || !unanchoredShield));
 const unarmoredExtra = allowUnarmored ? modifier(scores[traits.unarmoredDefense]) : 0;
 let unarmoredAC = 10 + dex + unarmoredExtra;
 const _unarmoredAbilityMap = { str: "Strength", dex: "Dexterity", con: "Constitution", int: "Intelligence", wis: "Wisdom", cha: "Charisma" };
 const _unarmoredAbilityRaw = String(traits.unarmoredDefense || "").trim();
 const _unarmoredAbilityName = _unarmoredAbilityMap[_unarmoredAbilityRaw.slice(0, 3).toLowerCase()] || _unarmoredAbilityRaw;
 let unarmoredLabel = allowUnarmored ? "Unarmored Defense (10 + Dexterity + " + _unarmoredAbilityName + ")" : "Unarmored (10 + Dexterity)";
 const nat = sp?.naturalArmor;
 if (nat) {
 const natAC = nat.base + (nat.addDex ? dex : 0);
 if (!armor && natAC > unarmoredAC) {
 unarmoredAC = natAC;
 unarmoredLabel = sp.name + " Natural Armor (" + nat.base + (nat.addDex ? " + Dexterity" : "") + ")";
 }
 }
 if (!armor && effMods.unarmoredBase && (effMods.unarmoredBase + dex) > unarmoredAC) {
 unarmoredAC = effMods.unarmoredBase + dex;
 unarmoredLabel = effMods.unarmoredBaseSource;
 }
 let base = armor ? Number.parseInt(armor.ac, 10) || 10 : unarmoredAC;
 const rawLimit = Number(armor?.ac?.match(/max (\d+)/i)?.[1] || Infinity);
 const limit = (armor?.armor === "Medium" && traits.armorExpertMedMastery && scores.Dexterity >= 16 && rawLimit === 2) ? 3 : rawLimit;
 let armorDex = /Dex modifier/i.test(armor?.ac || "") ? Math.min(dex, limit) : 0;
 if (armor && nat) {
 const natAC = nat.base + (nat.addDex ? dex : 0);
 if (nat.noArmorBenefit) {
 base = natAC;
 armorDex = 0;
 } else if (nat.allowLightArmor && armor.armor === "Light" && natAC > (base + armorDex)) {
 base = natAC;
 armorDex = 0;
 }
 }
 const isLightShield = Boolean(shield && (shield.mountSlot === "forearm" || shieldTierOf(shield) === "Light"));
 const wieldingHeavyWeapon = (session?.equipped || []).some(item => {
 if (!item.equipped || item.stored) return false;
 const { rule: wr } = activeWeaponRule(item);
 return wr?.category === "Weapon" && weaponPropertyProfile(wr.properties).heavy;
 });
 const armorProf = armorPropertyProfile(armor?.properties);
 const shieldProf = armorPropertyProfile(shield?.properties);
 const shieldItem = (session?.equipped || []).find(i => i.equipped && equipmentGroup(itemRule(i.name, i)) === "shield");
 const shieldHasAnchor = shieldProf.anchor;
 const shieldAnchored = Boolean(shieldHasAnchor && isShieldItemAnchored(shieldItem, session));
 const shieldHasInterlocking = shieldProf.interlocking > 0;
 const shieldInterlockingVal = shieldProf.interlocking;
 const shieldInterlocked = Boolean(shieldHasInterlocking && isShieldItemInterlocked(shieldItem, session) && !shieldAnchored);
 const interlockingAC = shieldInterlocked ? shieldInterlockingVal : 0;
 const shieldHasLambent = shieldProf.lambent;
 const shieldLambentActive = Boolean(shieldHasLambent && isShieldItemLambentActive(shieldItem, session));
 const shieldHasImbalanced = shieldProf.imbalanced;
 const shieldImbalancedActive = Boolean(shieldHasImbalanced && (session?.effects || []).some(e => normalizeName(e.name) === "imbalanced shield"));
 const shieldVersProp = shieldProf.versatileProp;
 const shieldVersBonus = (shieldProf.versatile > 0 && shieldItem?.twoHanded && !shieldAnchored) ? shieldProf.versatile : 0;
 const anchorCoverAC = shieldAnchored ? (Number(shield?.ac) >= 3 ? 5 : Number(shield?.ac) >= 2 ? 3 : 2) : 0;
 const defACPre = resolveDefenseEffects(profile, session);
 const _armTraits = defACPre?.combatTraits || [];
 const _hasUndersizedArm = _armTraits.some(ct => ct.kind === "undersized");
 const _hasPintsizedArm = _armTraits.some(ct => ct.kind === "pintsized");
 const shieldTier = shieldTierOf(shield);
 const shieldSizeBlocked = Boolean(
 (_hasPintsizedArm && (shieldTier === "Medium" || shieldTier === "Heavy")) ||
 (_hasUndersizedArm && shieldTier === "Heavy")
 );
 const shieldSizeBlockedReason = !shieldSizeBlocked ? "" : (_hasPintsizedArm ? "Pintsized: cannot use medium or heavy shields" : "Undersized: cannot use heavy shields");
 const lightShieldHandsFull = Boolean(isLightShield && !shieldAnchored && !weaponHasFreeHand(session, null, profile));
 const lightShieldSuppressed = Boolean(isLightShield && !shieldAnchored && (wieldingHeavyWeapon || lightShieldHandsFull));
 const lightShieldSuppressedReason = !lightShieldSuppressed ? "" : (wieldingHeavyWeapon ? "Heavy weapon" : "Hand full");
 const shieldBonus = (lightShieldSuppressed || shieldAnchored || shieldSizeBlocked || shieldImbalancedActive) ? 0 : ((Number(shield?.ac) || 0) + shieldVersBonus);
 const _hasIgnoreHeavyArmorStr = _armTraits.some(ct => ct.kind === "ignoreHeavyArmorStr");
 const strengthShort = (rule, prof) => {
 if (!rule) return false;
 if (_hasIgnoreHeavyArmorStr && rule?.armor === "Heavy") return false;
 const minStr = prof ? prof.strengthMin : armorPropertyProfile(rule?.properties).strengthMin;
 return minStr > 0 && scores.Strength < minStr;
 };
 const effArmProfs = new Set();
 for (const ap of resolveProficiencyEffects(profile, session).armors) {
 const t = String(ap.target || "").toLowerCase();
 if (t.includes("all")) { effArmProfs.add("Light"); effArmProfs.add("Medium"); effArmProfs.add("Heavy"); effArmProfs.add("Shield"); }
 if (t.includes("light")) effArmProfs.add("Light");
 if (t.includes("medium")) effArmProfs.add("Medium");
 if (t.includes("heavy")) effArmProfs.add("Heavy");
 if (t.includes("shield")) effArmProfs.add("Shield");
 }
 const armorNonproficient = Boolean(
 armor && !traits.armorProficiencies.has(armor.armor) && !effArmProfs.has(armor.armor)
 );
 const shieldNonproficient = Boolean(
 shieldSizeBlocked ||
 (shield && !traits.armorProficiencies.has(shieldTier) && !effArmProfs.has(shieldTier) && !effArmProfs.has("Shield"))
 );
 const nonproficient = armorNonproficient || shieldNonproficient;
 let weaponStanceAC = 0;
 const stanceSources = [];
 for (const eq of (session?.equipped || []).filter(i => i.equipped)) {
 const { rule: wr } = activeWeaponRule(eq);
 if (wr?.category !== "Weapon") continue;
 const wProps = wr.properties || [];
 const defense = weaponDefenseEntry(session, eq, weaponPropertyProfile(wProps));
 if (defense) {
 const amount = defense.weaponDefense.amount;
 weaponStanceAC += amount;
 stanceSources.push(eq.name + " Defensive (+" + amount + ")");
 }
 const reckless = weaponRecklessEntry(session, eq, weaponPropertyProfile(wProps));
 if (reckless) {
 const amount = reckless.weaponReckless.amount;
 weaponStanceAC -= amount;
 stanceSources.push(eq.name + " Reckless (−" + amount + ")");
 }
 }
 const strSpeedPenalty = (strengthShort(armor, armorProf) || (!shieldAnchored && strengthShort(shield, shieldProf))) ? 10 : 0;
 const absorptive = armorProf.absorptive + (shieldAnchored ? 0 : shieldProf.absorptive);
 const spikedProp = shieldAnchored ? "" : shieldProf.spikedProp;
 const barbedProp = armorProf.barbedProp;
 const magneticDC = shieldAnchored ? 0 : shieldProf.magneticDC;
 const reactiveVal = armorProf.reactiveVal;
 const responsiveVal = shieldAnchored ? 0 : shieldProf.responsiveVal;
 const chargingMax = armorProf.chargingMax + (shieldAnchored ? 0 : shieldProf.chargingMax);
 const extraACSources = [...effMods.acSources, ...stanceSources];
 if (anchorCoverAC) extraACSources.push("Anchor cover (+" + anchorCoverAC + ")");
 if (interlockingAC) extraACSources.push("Interlocking (+" + interlockingAC + ")");
 const defAC = resolveDefenseEffects(profile, session);
 let primitiveACBonus = 0;
 const acTermEntries = [];
 const winningFormulaAbilities = new Set();
 if (!armor && allowUnarmored && traits.unarmoredDefense) {
 winningFormulaAbilities.add("Dexterity");
 winningFormulaAbilities.add(traits.unarmoredDefense);
 } else if (!armor || armorDex > 0) {
 winningFormulaAbilities.add("Dexterity");
 }
 if (defAC) {
 const hasNoArmorBenefit = Boolean(nat?.noArmorBenefit || defAC.acFormulas.some(af => af.noArmorBenefit));
 if (hasNoArmorBenefit && armor) {
 base = 10 + dex;
 armorDex = 0;
 unarmoredLabel = "Unarmored (10 + Dexterity)";
 winningFormulaAbilities.clear();
 winningFormulaAbilities.add("Dexterity");
 }
 for (const af of defAC.acFormulas) {
 if (af.swapDexWith) continue;
 if (Array.isArray(af.armorTiers) && af.armorTiers.length) {
 if (hasNoArmorBenefit || !armor || !af.armorTiers.includes(armor.armor) || !/Dex modifier/i.test(armor.ac || "")) continue;
 const altMods = (af.abilities || []).map(abName => ({ abName, m: modifier(scores[abName]) })).filter(x => Number.isFinite(x.m));
 if (!altMods.length) continue;
 altMods.sort((a, b) => b.m - a.m);
 const bestAlt = Math.min(altMods[0].m, limit);
 if (bestAlt > armorDex) {
 armorDex = bestAlt;
 winningFormulaAbilities.delete("Dexterity");
 winningFormulaAbilities.add(altMods[0].abName);
 extraACSources.push(`${af.label || af.source} (${(af.abilities || []).join("/")})`);
 }
 continue;
 }
 if (af.requiresUnarmored && !af.noArmorBenefit && armor && !(af.allowLightArmor && armor.armor === "Light")) continue;
 if (af.allowShield === false && unanchoredShield) continue;
 let val = Number(af.base) || 10;
 for (const abName of af.abilities || []) {
 let m = modifier(scores[abName]);
 if (abName === "Dexterity" && Number.isFinite(af.maxDex)) m = Math.min(m, af.maxDex);
 val += m;
 }
 if (val > base + armorDex) {
 base = val;
 armorDex = 0;
 unarmoredLabel = af.label || af.source;
 winningFormulaAbilities.clear();
 for (const abName of af.abilities || []) winningFormulaAbilities.add(abName);
 }
 }
 for (const af of defAC.acFormulas) {
 if (!af.swapDexWith) continue;
 if (winningFormulaAbilities.has("Dexterity") && !winningFormulaAbilities.has(af.swapDexWith)) {
 const swapMod = modifier(scores[af.swapDexWith]);
 if (Number.isFinite(swapMod)) {
 if (armor && !hasNoArmorBenefit) {
 const cappedSwap = Math.min(swapMod, limit);
 if (cappedSwap > armorDex) {
 armorDex = cappedSwap;
 winningFormulaAbilities.delete("Dexterity");
 winningFormulaAbilities.add(af.swapDexWith);
 extraACSources.push(`${af.label || af.source} (${af.swapDexWith})`);
 }
 } else if (swapMod > dex) {
 base = base - dex + swapMod;
 winningFormulaAbilities.delete("Dexterity");
 winningFormulaAbilities.add(af.swapDexWith);
 unarmoredLabel = (unarmoredLabel ? (unarmoredLabel + " · ") : "") + (af.label || af.source);
 }
 }
 }
 }
 for (const ab of defAC.acBonuses) {
 if (!ab.condition) {
 let bonusVal = ab.value;
 if (ab.excludeFormulaAbilities && Array.isArray(ab.abilityOptions)) {
 const eligible = ab.abilityOptions.filter(opt => !winningFormulaAbilities.has(opt.ability));
 bonusVal = eligible.length ? Math.max(...eligible.map(opt => opt.value)) : 0;
 }
 if (bonusVal) {
 primitiveACBonus += bonusVal;
 acTermEntries.push({ label: ab.source || "Effect", value: bonusVal, source: ab.sourceObj || ab.source || undefined });
 extraACSources.push(`${ab.source} (${signed(bonusVal)})`);
 }
 }
 }
 }
 if (session) {
 const equippedArmorItem = armor ? (session.equipped || []).find(i => i.equipped && equipmentGroup(itemRule(i.name, i)) === "armor") : null;
 const _infNoArmor = Boolean(defAC?.acFormulas?.some(af => af.noArmorBenefit) || nat?.noArmorBenefit);
 const infArmor = (equippedArmorItem && !_infNoArmor) ? resolveInfusedEquipmentBonus(profile, session, equippedArmorItem) : null;
 const infShield = (!infArmor && shieldItem && !shieldAnchored) ? resolveInfusedEquipmentBonus(profile, session, shieldItem) : null;
 const infDef = infArmor || infShield;
 if (infDef && infDef.bonus > 0) {
 primitiveACBonus += infDef.bonus;
 acTermEntries.push({ label: infDef.sourceName || "Infusion", value: infDef.bonus, source: infDef.sourceName || undefined });
 extraACSources.push(`${infDef.sourceName} (+${infDef.bonus})`);
 }
 }
 const itemAC = resolveEquippedItemACBonuses(profile, session, { shieldAnchored, lightShieldSuppressed, shieldSizeBlocked, shieldImbalancedActive });
 const itemACBonus = itemAC.total || 0;
 const manualACMod = Number(session?.statModifiers?.ac) || 0;
 if (manualACMod) extraACSources.push("Manual modifier (" + signed(manualACMod) + ")");
 if (isStatblockProfile(profile)) {
 const sbAcVal = Number(profile.statblock.ac?.value) || 10;
 const sbAcSrc = profile.statblock.ac?.source || "Natural / Armor";
 unarmoredLabel = sbAcSrc;
 base = sbAcVal;
 armorDex = 0;
 }
 const hasManagedAcOv = !isStatblockProfile(profile) && Array.isArray(session?.importTweaks) && session.importTweaks.some(t => t && t.category === "ac" && t.mode === "override");
 const hasManagedAcBonus = !isStatblockProfile(profile) && Array.isArray(session?.importTweaks) && session.importTweaks.some(t => t && t.category === "ac" && t.mode === "bonus");
 const acImportTw = resolveImportTweakStatDelta(profile, session, "ac");
 const effectiveAcOverride = isStatblockProfile(profile)
 ? (Number(profile.statblock.ac?.value) || 10)
 : (hasManagedAcOv ? acImportTw.override : (profile?.acOverride ?? null));
 const effectiveExportAcBonus = isStatblockProfile(profile)
 ? 0
 : (hasManagedAcBonus ? (acImportTw.bonus || 0) : (profile?.acBonus || 0));
 let computed = (effectiveAcOverride ?? (base + armorDex + shieldBonus + effectiveExportAcBonus)) + effMods.acBonus + weaponStanceAC + anchorCoverAC + interlockingAC + primitiveACBonus + itemACBonus + manualACMod;
 const acTerms = [];
 let acRule;
 if (effectiveAcOverride !== null && effectiveAcOverride !== undefined) {
 acRule = (isStatblockProfile(profile) ? (unarmoredLabel || "Statblock AC") : "Override") + " + Bonuses";
 acTerms.push({ label: isStatblockProfile(profile) ? (unarmoredLabel || "Statblock AC") : "Override", value: effectiveAcOverride });
 } else if (armor) {
 acRule = armor.name + (armorDex ? " + Dexterity" : "") + (shieldBonus ? " + Shield" : "");
 acTerms.push({ label: armor.name + " base", value: base, source: { kind: "equipment", name: armor.name } });
 const winAb = [...winningFormulaAbilities][0] || "Dexterity";
 _pushSignedTerm(acTerms, winAb + (armorDex < rawDex && winAb === "Dexterity" ? " (capped)" : ""), armorDex);
 _pushSignedTerm(acTerms, shield?.name || "Shield", shieldBonus, shield?.name ? { source: { kind: "equipment", name: shield.name } } : null);
 _pushSignedTerm(acTerms, "Export bonus", effectiveExportAcBonus);
 } else {
 acRule = unarmoredLabel || "10 + Dexterity";
 acTerms.push({ label: unarmoredLabel || "Unarmored base", value: base });
 _pushSignedTerm(acTerms, shield?.name || "Shield", shieldBonus, shield?.name ? { source: { kind: "equipment", name: shield.name } } : null);
 _pushSignedTerm(acTerms, "Export bonus", effectiveExportAcBonus);
 }
 _pushSignedTerm(acTerms, "Active effects", effMods.acBonus);
 _pushSignedTerm(acTerms, "Weapon stance", weaponStanceAC);
 _pushSignedTerm(acTerms, "Anchor cover", anchorCoverAC);
 _pushSignedTerm(acTerms, "Interlocking", interlockingAC);
 for (const ae of acTermEntries) _pushSignedTerm(acTerms, ae.label, ae.value, ae.source ? { source: ae.source } : null);
 if (itemACBonus) {
 const itemSrcs = (itemAC.sources || []).map(s => (typeof s === "string" ? { label: s, source: { kind: "equipment", name: s } } : s));
 _pushSignedTerm(acTerms, "Equipped items", itemACBonus, itemSrcs.length ? { sources: itemSrcs } : null);
 }
 _pushSignedTerm(acTerms, "Manual modifier", manualACMod);
 const formulaSpec = buildFormulaSpec({ label: "Armor Class", rule: acRule, terms: acTerms, total: String(computed) });
 return {
 value: computed,
 formulaSpec,
 armor, shield,
 unarmoredLabel,
 unarmoredDefenseClass: allowUnarmored ? (traits.unarmoredDefenseClass || "") : "",
 effectBonus: effMods.acBonus + weaponStanceAC,
 itemACBonus,
 itemACSources: itemAC.sources,
 formulaParts: {
 base,
 armorDex,
 dex,
 dexLimit: limit,
 allowUnarmored,
 unarmoredAbility: allowUnarmored ? traits.unarmoredDefense : "",
 unarmoredExtra,
 shieldBonus,
 exportBonus: effectiveExportAcBonus,
 acOverride: isStatblockProfile(profile) ? null : effectiveAcOverride,
 allEffectBonus: effMods.acBonus + weaponStanceAC + anchorCoverAC + interlockingAC + primitiveACBonus,
 itemACBonus,
 manualACMod
 },
 effectSources: extraACSources,
 speedPenalty: strSpeedPenalty,
 absorptive,
 lightShieldSuppressed, lightShieldSuppressedReason, shieldSizeBlocked, shieldSizeBlockedReason, shieldHasAnchor, shieldAnchored, anchorCoverAC, shieldHasInterlocking, shieldInterlockingVal, shieldInterlocked, interlockingAC, shieldHasLambent, shieldLambentActive, shieldHasImbalanced, shieldImbalancedActive, shieldVersProp, shieldVersBonus, chargingMax,
 spikedProp,
 barbedProp,
 magneticDC,
 reactiveVal,
 responsiveVal,
 shieldBonus,
 heavy: armor?.armor === "Heavy",
 armorNonproficient,
 shieldNonproficient,
 nonproficient,
 stealth: Boolean(armor?.properties?.some(property => property.toLowerCase() === "bulky") && !(armor?.armor === "Medium" && traits.armorExpertMedMastery))
 };
}
function speedBreakdown(profile, session, conditions = null) {
 const sp = speciesRecord(profile?.species);
 const sbSpd = isStatblockProfile(profile) ? profile.statblock.speed : null;
 const heritage = !sbSpd ? resolveSpeciesHeritageRecord(profile) : null;
 const base = sbSpd ? (Number.isFinite(sbSpd.walk) ? sbSpd.walk : 0) : (Number(heritage?.parentSpecies?.speed) || sp?.speed || 30);
 const traits = characterTraits(profile, session);
 const armor = armorStats(profile, session);
 const effMods = activeEffectModifiers(profile, session);
 const passive = passiveFeatureProfile(profile, session);
 const _armorTierAllowed = !armor.armor || (traits.monkArmorAllowed && (traits.monkArmorAllowedTiers?.size ? traits.monkArmorAllowedTiers.has(armor.armor.armor) : (armor.armor.armor === "Light" || armor.armor.armor === "Medium")));
 const unarmoredBonus = (_armorTierAllowed && (!armor.shield || armor.shieldAnchored)) ? traits.unarmoredMovement : 0;
 const armorExpertBonus = (traits.armorExpertLightSpeed && armor.armor?.armor === "Light") ? 5 : 0;
 const featBonus = traits.featSpeedBonus + armorExpertBonus;
 const featSources = [...traits.featSpeedSources, ...(armorExpertBonus ? [(traits.armorExpertSource || "Armor Mastery") + " (+5 ft in light armor)"] : [])];
 const archWalkBonus = archetypePassiveSummary(profile, session).walkBonus || 0;
 const spdEff = resolveDefenseEffects(profile, session).speeds || [];
 let effWalkBonus = 0;
 const effWalkSources = [];
 let effWalkBase = base;
 let effWalkMult = 1;
 const effWalkMultSources = [];
 const effAltRel = {};
 const effAltNumeric = {};
 let effSlowedStep = passive.slowedStep;
 let standFromProneFeet = null;
 // Jump aggregation (additive fields on speed primitive, per M8p.26a spike §3.2)
 let runningStartFeet = 10;
 let jumpMult = 1;
 let longJumpMult = 1;
 let highJumpMult = 1;
 let highJumpModMult = 1;
 let jumpFlatBonus = 0;
 let longJumpFlatBonus = 0;
 let highJumpFlatBonus = 0;
 const jumpMultipliers = [];
 const jumpFlatBonuses = [];
 const jumpSources = [];
 const jumpHighestAbilities = ["Strength"];
 let jumpReplaceAbility = null;
 const _validJumpAbilities = ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"];
 const _normJumpAbility = raw => {
  const low = String(raw || "").trim().toLowerCase();
  if (low === "force" || low === "forceability" || low === "forcecasting" || low === "light" || low === "lightforce" || low === "dark" || low === "darkforce") {
   const al = low.startsWith("light") ? "light" : (low.startsWith("dark") ? "dark" : "universal");
   const ab = resolveForceCastingContext(profile, session, { alignment: al })?.ability;
   return _validJumpAbilities.includes(ab) ? ab : null;
  }
  if (low === "tech" || low === "techability" || low === "techcasting") {
   const ab = (!_inCastingStats && profile) ? (castingStats(profile, session)?.techAbility || "Intelligence") : "Intelligence";
   return _validJumpAbilities.includes(ab) ? ab : null;
  }
  return _validJumpAbilities.find(a => a.toLowerCase() === low) || null;
 };
 for (const se of spdEff) {
 if (Number.isFinite(se.slowedStep) && se.slowedStep > 0 && (!effSlowedStep || se.slowedStep < effSlowedStep)) {
 effSlowedStep = se.slowedStep;
 }
 if (Number.isFinite(se.standFromProneFeet) && se.standFromProneFeet > 0 && (!standFromProneFeet || se.standFromProneFeet < standFromProneFeet)) {
 standFromProneFeet = se.standFromProneFeet;
 }
 if (Number.isFinite(se.runningJumpFeet) && se.runningJumpFeet >= 0 && se.runningJumpFeet < runningStartFeet) {
 runningStartFeet = Math.trunc(se.runningJumpFeet);
 jumpSources.push({ label: se.source || "Effect", detail: runningStartFeet === 0 ? "No running start required" : `Running start ${runningStartFeet} ft`, sourceObj: se.sourceObj || null });
 }
 if (Number.isFinite(se.jumpMultiplier) && se.jumpMultiplier > 0 && se.jumpMultiplier !== 1) {
 jumpMult *= se.jumpMultiplier;
 jumpMultipliers.push({ kind: "jumpMultiplier", value: se.jumpMultiplier, source: se.source || "Effect", sourceObj: se.sourceObj || null });
 jumpSources.push({ label: se.source || "Effect", detail: `×${se.jumpMultiplier} jump distance`, sourceObj: se.sourceObj || null });
 }
 if (Number.isFinite(se.longJumpMultiplier) && se.longJumpMultiplier > 0 && se.longJumpMultiplier !== 1) {
 longJumpMult *= se.longJumpMultiplier;
 jumpMultipliers.push({ kind: "longJumpMultiplier", value: se.longJumpMultiplier, source: se.source || "Effect", sourceObj: se.sourceObj || null });
 jumpSources.push({ label: se.source || "Effect", detail: `×${se.longJumpMultiplier} long jump score`, sourceObj: se.sourceObj || null });
 }
 if (Number.isFinite(se.highJumpMultiplier) && se.highJumpMultiplier > 0 && se.highJumpMultiplier !== 1) {
 highJumpMult *= se.highJumpMultiplier;
 jumpMultipliers.push({ kind: "highJumpMultiplier", value: se.highJumpMultiplier, source: se.source || "Effect", sourceObj: se.sourceObj || null });
 jumpSources.push({ label: se.source || "Effect", detail: `×${se.highJumpMultiplier} high jump`, sourceObj: se.sourceObj || null });
 }
 if (Number.isFinite(se.highJumpModMultiplier) && se.highJumpModMultiplier > 0 && se.highJumpModMultiplier !== 1) {
 highJumpModMult *= se.highJumpModMultiplier;
 jumpMultipliers.push({ kind: "highJumpModMultiplier", value: se.highJumpModMultiplier, source: se.source || "Effect", sourceObj: se.sourceObj || null });
 jumpSources.push({ label: se.source || "Effect", detail: `×${se.highJumpModMultiplier} high jump mod`, sourceObj: se.sourceObj || null });
 }
 if (Number.isFinite(se.jumpFlatBonus) && se.jumpFlatBonus !== 0) {
 jumpFlatBonus += se.jumpFlatBonus;
 jumpFlatBonuses.push({ kind: "jumpFlatBonus", value: se.jumpFlatBonus, source: se.source || "Effect", sourceObj: se.sourceObj || null });
 jumpSources.push({ label: se.source || "Effect", detail: `${signed(se.jumpFlatBonus)} ft jump`, sourceObj: se.sourceObj || null });
 }
 if (Number.isFinite(se.longJumpFlatBonus) && se.longJumpFlatBonus !== 0) {
 longJumpFlatBonus += se.longJumpFlatBonus;
 jumpFlatBonuses.push({ kind: "longJumpFlatBonus", value: se.longJumpFlatBonus, source: se.source || "Effect", sourceObj: se.sourceObj || null });
 jumpSources.push({ label: se.source || "Effect", detail: `${signed(se.longJumpFlatBonus)} ft long jump`, sourceObj: se.sourceObj || null });
 }
 if (Number.isFinite(se.highJumpFlatBonus) && se.highJumpFlatBonus !== 0) {
 highJumpFlatBonus += se.highJumpFlatBonus;
 jumpFlatBonuses.push({ kind: "highJumpFlatBonus", value: se.highJumpFlatBonus, source: se.source || "Effect", sourceObj: se.sourceObj || null });
 jumpSources.push({ label: se.source || "Effect", detail: `${signed(se.highJumpFlatBonus)} ft high jump`, sourceObj: se.sourceObj || null });
 }
 const jAb = _normJumpAbility(se.jumpAbility);
 if (jAb) {
 const jMode = String(se.jumpAbilityMode || "highest").toLowerCase();
 if (jMode === "replace") {
 jumpReplaceAbility = jAb;
 jumpSources.push({ label: se.source || "Effect", detail: `Jump uses ${jAb}`, sourceObj: se.sourceObj || null });
 } else {
 if (!jumpHighestAbilities.includes(jAb)) jumpHighestAbilities.push(jAb);
 jumpSources.push({ label: se.source || "Effect", detail: `Jump may use ${jAb}`, sourceObj: se.sourceObj || null });
 }
 }
 const mode = String(se.mode || "walk").toLowerCase();
 if (mode === "walk") {
 if (Number.isFinite(se.base)) effWalkBase = Math.max(effWalkBase, se.base);
 if (Number.isFinite(se.bonus) && se.bonus !== 0) {
 effWalkBonus += se.bonus;
 effWalkSources.push((se.source || "Effect") + " (" + signed(se.bonus) + " ft)");
 }
 if (Number.isFinite(se.multiplier) && se.multiplier >= 0) {
 effWalkMult *= se.multiplier;
 if (se.multiplier !== 1) {
 effWalkMultSources.push({ label: se.source || "Effect", multiplier: se.multiplier, sourceObj: se.sourceObj || null });
 }
 }
 } else if (["climb", "swim", "fly", "burrow", "crawl"].includes(mode)) {
 if (se.equalsWalk || se.base === "walk") effAltRel[mode] = "walk";
 else if (se.halfWalk || se.base === "halfWalk") { if (effAltRel[mode] !== "walk") effAltRel[mode] = "halfWalk"; }
 else if (Number.isFinite(se.base)) effAltNumeric[mode] = Math.max(effAltNumeric[mode] || 0, se.base);
 }
 }
 // Resolve winning jump ability & derived distances (both score and mod from SAME winning ability)
 const effScores = profile ? effectiveScores(profile, session) : {};
 const getAbScore = ab => {
  const raw = effScores?.[ab];
  return Number.isFinite(Number(raw)) ? Number(raw) : 10;
 };
 let jumpAbility = "Strength";
 if (jumpReplaceAbility) {
  jumpAbility = jumpReplaceAbility;
 } else {
  let bestScore = getAbScore("Strength");
  for (const candAb of jumpHighestAbilities) {
   const cScore = getAbScore(candAb);
   if (cScore > bestScore) {
    bestScore = cScore;
    jumpAbility = candAb;
   }
  }
 }
 const jumpAbilityScore = getAbScore(jumpAbility);
 const jumpAbilityMod = modifier(jumpAbilityScore);
 const longFlat = jumpFlatBonus + longJumpFlatBonus;
 const highFlat = jumpFlatBonus + highJumpFlatBonus;
 const longRunning = Math.max(0, Math.floor((jumpAbilityScore * longJumpMult + longFlat) * jumpMult));
 const longStanding = runningStartFeet === 0 ? longRunning : Math.floor(longRunning / 2);
 const highRunning = Math.max(0, Math.floor(((3 + jumpAbilityMod * highJumpModMult) * highJumpMult + highFlat) * jumpMult));
 const highStanding = runningStartFeet === 0 ? highRunning : Math.floor(highRunning / 2);
 const jump = {
  ability: jumpAbility,
  abilityScore: jumpAbilityScore,
  abilityMod: jumpAbilityMod,
  runningStartFeet,
  longRunning,
  longStanding,
  highRunning,
  highStanding,
  jumpMultiplier: jumpMult,
  longJumpMultiplier: longJumpMult,
  highJumpMultiplier: highJumpMult,
  highJumpModMultiplier: highJumpModMult,
  jumpFlatBonus,
  longJumpFlatBonus,
  highJumpFlatBonus,
  multipliers: jumpMultipliers,
  flatBonuses: jumpFlatBonuses,
  sources: jumpSources
 };
 const manualSpeedMod = Number(session?.statModifiers?.speed) || 0;
 const rawBase = Math.max(0, effWalkBase + unarmoredBonus + featBonus + (traits.classOptSpeedBonus || 0) + archWalkBonus + effMods.speedBonus + effWalkBonus + manualSpeedMod - armor.speedPenalty);
 const scaled = Math.floor(rawBase * effMods.speedMultiplier * effWalkMult);
 const carry = carryingStats(profile, session);
 const speedZeroedByEffect = effWalkMult === 0;
 let live = conditions ? movementSpeed(scaled, conditions, effSlowedStep) : scaled;
 if (speedZeroedByEffect || carry.overloaded) live = 0;
 else if (carry.overCapacity) live = Math.min(live, 5);
 else if (carry.heavilyEncumbered) live = Math.max(0, live - 20);
 else if (carry.encumbered) live = Math.max(0, live - 10);
 if (effMods.speedMax !== null && Number.isFinite(effMods.speedMax)) {
 live = Math.min(live, effMods.speedMax);
 }
 const modes = {};
 const flyHalved = Boolean((spdEff || []).some(se => se.mode === "fly" && se.armorHalved) && armor.armor && (armor.armor.armor === "Medium" || armor.armor.armor === "Heavy"));
 const resolveAltCand = cand => {
 if (cand === "walk") return live;
 if (cand === "halfWalk") return Math.floor(live / 10) * 5;
 if (typeof cand === "number" && cand > 0) {
 const mScaled = Math.floor(cand * effMods.speedMultiplier);
 return conditions ? movementSpeed(mScaled, conditions, effSlowedStep) : mScaled;
 }
 return null;
 };
 for (const key of ["climb", "swim", "fly", "burrow", "crawl"]) {
 let bestMode = null;
 for (const cand of [sbSpd?.[key], passive.speeds[key], effAltRel[key], effAltNumeric[key], effMods.altSpeeds[key]]) {
 const resolved = resolveAltCand(cand);
 if (resolved !== null && (bestMode === null || resolved > bestMode)) bestMode = resolved;
 }
 if (bestMode !== null) modes[key] = bestMode;
 if (key === "fly" && flyHalved && modes.fly) {
 modes.fly = Math.floor(modes.fly / 2);
 }
 if (key === "fly" && effMods.flySpeedZero) {
 modes.fly = 0;
 }
 if (effMods.speedMax !== null && Number.isFinite(effMods.speedMax) && typeof modes[key] === "number") {
 modes[key] = Math.min(modes[key], effMods.speedMax);
 }
 if (speedZeroedByEffect) {
 modes[key] = 0;
 }
 }
 const spdTerms = [{ label: "Base speed", value: effWalkBase }];
 _pushSignedTerm(spdTerms, "Unarmored Movement", unarmoredBonus);
 _pushSignedTerm(spdTerms, "Feats", featBonus);
 _pushSignedTerm(spdTerms, "Class options", traits.classOptSpeedBonus || 0);
 _pushSignedTerm(spdTerms, "Archetype", archWalkBonus);
 _pushSignedTerm(spdTerms, "Active effects", effMods.speedBonus);
 _pushSignedTerm(spdTerms, "Speed bonuses", effWalkBonus);
 _pushSignedTerm(spdTerms, "Armor penalty", -(armor.speedPenalty || 0));
 _pushSignedTerm(spdTerms, "Manual modifier", manualSpeedMod);
 const totalSpdMult = effMods.speedMultiplier * effWalkMult;
 const spdAfterCond = conditions ? movementSpeed(scaled, conditions, effSlowedStep) : scaled;
 const encPen = (speedZeroedByEffect || carry.overloaded) ? -spdAfterCond
 : carry.overCapacity ? Math.min(0, 5 - spdAfterCond)
 : carry.heavilyEncumbered ? Math.max(-spdAfterCond, -20)
 : carry.encumbered ? Math.max(-spdAfterCond, -10) : 0;
 const spdCondDelta = spdAfterCond - scaled;
 const spdCapDelta = (effMods.speedMax !== null && Number.isFinite(effMods.speedMax)) ? Math.min(0, effMods.speedMax - (spdAfterCond + encPen)) : 0;
 if (speedZeroedByEffect || (conditions && spdAfterCond === 0 && scaled > 0)) {
 const zeroTerms = [{ label: speedZeroedByEffect ? "Effect speed lock" : "Condition speed lock", value: 0 }];
 const formulaSpec = buildFormulaSpec({ label: "Walking Speed", rule: "Speed reduced to 0 ft", terms: zeroTerms, total: "0 ft" });
 return {
 speciesBase: base, unarmoredBonus, featBonus, featSources,
 effectBonus: effMods.speedBonus, effectMultiplier: effMods.speedMultiplier, effectSources: effMods.speedSources,
 primitiveWalkBonus: effWalkBonus, primitiveWalkSources: effWalkSources, primitiveWalkMultiplier: effWalkMult, primitiveWalkMultiplierSources: effWalkMultSources,
 armorPenalty: armor.speedPenalty, manualMod: manualSpeedMod, slowedStep: effSlowedStep, standFromProneFeet, jump,
 encumbered: carry.encumbered, heavilyEncumbered: carry.heavilyEncumbered, overCapacity: carry.overCapacity, overloaded: carry.overloaded, carry, modes,
 notes: [
 ...(effMods.tacticalNotes || []),
 ...((resolveDefenseEffects(profile, session).speeds).flatMap(sp => {
 const out = [];
 if (Number.isFinite(sp.jumpMultiplier) && sp.jumpMultiplier > 1) out.push(`${sp.source}: ×${sp.jumpMultiplier} jump distance`);
 if (sp.ignoreDifficultTerrain === true) {
 const dtLbl = (sp.sourceObj?.kind === "class" && normalizeName(sp.source) === "scout") ? "Pathfinder" : sp.source;
 out.push(`${dtLbl}: ignore difficult terrain`);
 } else if (typeof sp.ignoreDifficultTerrain === "string" && !sp.note) {
 out.push(`${sp.source}: ignore ${sp.ignoreDifficultTerrain} difficult terrain`);
 }
 if (sp.note) out.push(`${sp.source}: ${interpolateRuleTokens(sp.note, profile, session)}`);
 return out;
 }))
 ],
 live, formulaSpec
 };
 }
 if (totalSpdMult !== 1) _pushSignedTerm(spdTerms, "Speed multiplier (×" + totalSpdMult + ")", scaled - rawBase);
 _pushSignedTerm(spdTerms, "Conditions", spdCondDelta);
 _pushSignedTerm(spdTerms, "Encumbrance", encPen);
 _pushSignedTerm(spdTerms, "Speed cap", spdCapDelta);
 const formulaSpec = buildFormulaSpec({
 label: "Walking Speed",
 rule: "Base + Bonuses − Penalties" + (totalSpdMult !== 1 ? " × Multiplier" : ""),
 terms: spdTerms,
 total: live + " ft"
 });
 return {
 speciesBase: base,
 unarmoredBonus,
 featBonus,
 featSources,
 effectBonus: effMods.speedBonus,
 effectMultiplier: effMods.speedMultiplier,
 effectSources: effMods.speedSources,
 primitiveWalkBonus: effWalkBonus,
 primitiveWalkSources: effWalkSources,
 primitiveWalkMultiplier: effWalkMult,
 primitiveWalkMultiplierSources: effWalkMultSources,
 armorPenalty: armor.speedPenalty,
 manualMod: manualSpeedMod,
 slowedStep: effSlowedStep,
 standFromProneFeet,
 jump,
 encumbered: carry.encumbered,
 heavilyEncumbered: carry.heavilyEncumbered,
 overCapacity: carry.overCapacity,
 overloaded: carry.overloaded,
 carry,
 modes,
 notes: [
 ...(effMods.tacticalNotes || []),
 ...((resolveDefenseEffects(profile, session).speeds).flatMap(sp => {
 const out = [];
 if (Number.isFinite(sp.jumpMultiplier) && sp.jumpMultiplier > 1) out.push(`${sp.source}: ×${sp.jumpMultiplier} jump distance`);
 if (sp.ignoreDifficultTerrain === true) {
 const dtLbl = (sp.sourceObj?.kind === "class" && normalizeName(sp.source) === "scout") ? "Pathfinder" : sp.source;
 out.push(`${dtLbl}: ignore difficult terrain`);
 } else if (typeof sp.ignoreDifficultTerrain === "string" && !sp.note) {
 out.push(`${sp.source}: ignore ${sp.ignoreDifficultTerrain} difficult terrain`);
 }
 if (sp.note) out.push(`${sp.source}: ${interpolateRuleTokens(sp.note, profile, session)}`);
 return out;
 }))
 ],
 live,
 formulaSpec
 };
}
function initiativeBreakdown(profile, session, conditions = null) {
 const p = profile || {};
 const s = session || null;
 const cond = conditions || conditionState(s, p);
 const scores = effectiveScores(p, s);
 const traits = characterTraits(p, s);
 const effMods = activeEffectModifiers(p, s);
 const initEff = typeof resolveInitiativeEffects === "function" ? resolveInitiativeEffects(p, s) : { bonus: 0, advantage: false, advantageSources: [], proficiency: false, halfProficiency: false, abilityAdds: [], abilityOverrides: [], dice: [], sources: [] };
 const prof = Number(p.proficiency) || (p.level > 0 ? Math.floor((p.level - 1) / 4) + 2 : 2);
 const dexMod = effectiveModifier(p, s, "Dexterity", cond);
 let ability = "Dexterity", abilityMod = dexMod, overrideSource = "";
 for (const ov of initEff.abilityOverrides || []) {
 const rawAb = String(ov?.ability || "");
 const isForce = rawAb.toLowerCase() === "forcecasting";
 let resolvedAb = rawAb;
 if (isForce) {
 const csAb = typeof castingStats === "function" ? castingStats(p, s)?.forceAbility : "";
 resolvedAb = (csAb && csAb !== "Wisdom" && csAb !== "Charisma")
 ? csAb
 : (modifier(scores.Charisma ?? 10) > modifier(scores.Wisdom ?? 10) ? "Charisma" : "Wisdom");
 }
 if (!resolvedAb) continue;
 const cand = effectiveModifier(p, s, resolvedAb, cond);
 if (ov.mode === "replace" || cand > abilityMod) {
 abilityMod = cand; ability = resolvedAb; overrideSource = ov.source || "Feature";
 }
 }
 const halfProfInit = ((traits.isSentinel || initEff.halfProficiency) && !traits.alert && !initEff.proficiency) ? Math.floor(prof / 2) : 0;
 const profBonus = (traits.alert || initEff.proficiency) ? prof : halfProfInit;
 const profLabel = (traits.alert || initEff.proficiency) ? "Proficiency" : (halfProfInit > 0 ? "½ Proficiency" : "");
 const abilityAddEntries = (initEff.abilityAdds || []).map(a => ({
 label: a.ability, value: Math.max(Number.isFinite(a.minBonus) ? a.minBonus : -Infinity, modifier(scores[a.ability] ?? 10)), source: a.source
 }));
 const abilityAddTotal = abilityAddEntries.reduce((sum, x) => sum + x.value, 0);
 const exportBonus = Number(p.initiativeBonus) || 0;
 const effFlat = Number(effMods.initiativeFlatBonus) || 0;
 const initEffBonus = Number(initEff.bonus) || 0;
 const manualMod = Number(s?.statModifiers?.initiative) || 0;
 const initTw = resolveImportTweakStatDelta(p, s, "initiative");
 const importTweakBonus = initTw.bonus || 0;
 const rawSbInit = p.statblock?.initiative;
 const hasSbInit = isStatblockProfile(p) && rawSbInit !== null && rawSbInit !== undefined && rawSbInit !== "" && Number.isFinite(Number(rawSbInit));
 const hasOverride = (p.initiativeOverride !== null && p.initiativeOverride !== undefined) || hasSbInit;
 const overrideVal = (p.initiativeOverride !== null && p.initiativeOverride !== undefined) ? Number(p.initiativeOverride) : (hasSbInit ? Number(p.statblock.initiative) : 0);
 const total = (hasOverride ? overrideVal : (abilityMod + profBonus + exportBonus)) + effFlat + initEffBonus + abilityAddTotal + importTweakBonus + manualMod;
 const bonusDice = Array.isArray(initEff.dice) ? initEff.dice.slice() : [];
 const displayTotal = formatToHitDisplay(total, bonusDice.map(d => String(d).replace(/\s*\([^)]*\)\s*$/, "")));
 const terms = [];
 if (hasOverride) {
 terms.push({ label: hasSbInit && p.initiativeOverride == null ? "Statblock Initiative" : "Override", value: overrideVal, signed: true });
 } else {
 terms.push({ label: ability + (overrideSource ? " (" + overrideSource + ")" : ""), value: abilityMod, signed: true });
 _pushSignedTerm(terms, profLabel, profBonus, halfProfInit > 0 && traits.isSentinel ? { source: { kind: "classFeature", name: "Led by the Force", className: "Sentinel" } } : null);
 _pushSignedTerm(terms, "Export bonus", exportBonus);
 }
 _pushSignedTerm(terms, "Active effects", effFlat);
 _pushSignedTerm(terms, "Initiative bonus", initEffBonus);
 for (const aa of abilityAddEntries) _pushSignedTerm(terms, aa.label, aa.value, aa.source ? { source: aa.source } : null);
 _pushSignedTerm(terms, "Imported tweak", importTweakBonus);
 _pushSignedTerm(terms, "Manual modifier", manualMod);
 for (const d of bonusDice) {
 const m = String(d).match(/^(.+?)\s*\(([^)]+)\)\s*$/);
 const dieTok = m ? m[1].trim() : String(d).trim();
 const src = m ? m[2].trim() : "Bonus die";
 terms.push({ label: src, value: dieTok.startsWith("+") || dieTok.startsWith("−") || dieTok.startsWith("-") ? dieTok : "+" + dieTok, source: m ? src : undefined });
 }
 const cm = (typeof checkMode === "function") ? checkMode(p, s || {}, ability, null, typeof armorStats === "function" ? armorStats(p, s) : null) : null;
 const advantage = Boolean(effMods.initiativeAdv || initEff.advantage || cm?.advantage);
 const disadvantage = Boolean(effMods.initiativeDisadv || cm?.disadvantage);
 const rollMode = (advantage && disadvantage) ? "normal" : (advantage ? "advantage" : (disadvantage ? "disadvantage" : "normal"));
 const rule = hasOverride ? "Override + Bonuses" : ("1d20 + " + ability + (profLabel ? " + " + profLabel : "") + (manualMod ? " + Manual modifier" : ""));
 return {
 total, displayTotal, ability, abilityMod, profBonus, profLabel, bonusDice,
 advantage, disadvantage, rollMode, manualMod, importTweakBonus,
 formulaSpec: buildFormulaSpec({ label: "Initiative", rule, terms, total: displayTotal })
 };
}
function passiveScoreBreakdown(profile, session, skillName, conditions = null) {
 const p = profile || {};
 const s = session || null;
 const cond = conditions || conditionState(s, p);
 const sk = String(skillName || "Perception");
 const defaultAb = (typeof skills === "object" && skills?.[sk]) || "Wisdom";
 const training = effectiveTraining(p, s);
 const traits = characterTraits(p, s);
 const skEff = typeof resolveSkillEffects === "function" ? resolveSkillEffects(p, s, sk, defaultAb, cond) : null;
 const ability = skEff?.effectiveAbility || defaultAb;
 const abilityMod = effectiveModifier(p, s, ability, cond);
 const prof = Number(p.proficiency) || (p.level > 0 ? Math.floor((p.level - 1) / 4) + 2 : 2);
 const trainingRank = Number(training?.[sk]) || 0;
 const profBonus = trainingRank * prof;
 const halfProfBonus = (!trainingRank && (traits.isSentinel || skEff?.halfProficiency)) ? Math.floor(prof / 2) : 0;
 const passiveBonus = skEff ? (skEff.passiveBonus || 0) : (traits.passiveBonus || 0);
 const manualMod = Number(s?.statModifiers?.["passive" + sk]) || 0;
 const pTw = resolveImportTweakStatDelta(p, s, "passive:" + sk);
 const importTweakBonus = pTw.bonus || 0;
 const total = 10 + abilityMod + profBonus + halfProfBonus + passiveBonus + importTweakBonus + manualMod;
 const terms = [{ value: 10 }, { label: ability, value: abilityMod, signed: true }];
 if (trainingRank === 2) _pushSignedTerm(terms, "Expertise", profBonus);
 else if (trainingRank === 1) _pushSignedTerm(terms, "Proficiency", profBonus);
 else _pushSignedTerm(terms, "½ Proficiency", halfProfBonus, traits.isSentinel ? { source: { kind: "classFeature", name: "Led by the Force", className: "Sentinel" } } : null);
 _pushSignedTerm(terms, "Passive bonuses", passiveBonus);
 _pushSignedTerm(terms, "Imported tweak", importTweakBonus);
 _pushSignedTerm(terms, "Manual modifier", manualMod);
 return {
 total, skill: sk, ability, abilityMod, trainingRank, profBonus, halfProfBonus,
 passiveBonus, manualMod, importTweakBonus,
 formulaSpec: buildFormulaSpec({ label: "Passive " + sk, rule: "10 + " + ability + " + Proficiency + Bonuses", terms, total: String(total) })
 };
}
function skillBreakdown(profile, session, skillName, conditions = null) {
 const p = profile || {};
 const s = session || null;
 const cond = conditions || conditionState(s, p);
 const sk = String(skillName || "");
 const ability = (typeof skills === "object" && skills?.[sk]) || "Dexterity";
 const training = effectiveTraining(p, s);
 const traits = characterTraits(p, s);
 const skEff = typeof resolveSkillEffects === "function" ? resolveSkillEffects(p, s, sk, ability, cond) : null;
 const governingAbility = skEff?.effectiveAbility || ability;
 const abilityMod = effectiveModifier(p, s, governingAbility, cond);
 const prof = Number(p.proficiency) || (p.level > 0 ? Math.floor((p.level - 1) / 4) + 2 : 2);
 const rank = Number(training?.[sk]) || 0;
 const profBonus = rank * prof;
 const halfProfBonus = (!rank && (traits.isSentinel || skEff?.halfProficiency)) ? Math.floor(prof / 2) : 0;
 const modEff = Number(activeEffectModifiers(p, s)?.skillBonuses?.[sk]) || 0;
 const skBonus = Number(skEff?.bonus) || 0;
 const effectBonus = modEff + skBonus;
 const sbBase = (isStatblockProfile(p) && Number.isFinite(p.statblock?.skills?.[sk])) ? p.statblock.skills[sk] : null;
 const sbSkillDelta = sbBase !== null ? (sbBase - (modifier(p.scores?.[governingAbility] ?? 10) + profBonus + halfProfBonus)) : 0;
 const skTw = resolveImportTweakStatDelta(p, s, "skill:" + sk);
 const importTweakBonus = skTw.bonus || 0;
 const importTweakOverride = skTw.override !== undefined ? skTw.override : null;
 const manualMod = Number(s?.statModifiers?.["skill:" + sk]) || 0;
 const bonusDice = Array.isArray(skEff?.bonusDice) ? skEff.bonusDice.slice() : [];
 const total = importTweakOverride !== null
 ? (importTweakOverride + manualMod)
 : (abilityMod + profBonus + halfProfBonus + effectBonus + sbSkillDelta + importTweakBonus + manualMod);
 const displayTotal = formatToHitDisplay(total, bonusDice.map(d => (typeof d === "string" ? d : d.die)));
 const terms = [];
 if (importTweakOverride !== null) {
 terms.push({ label: "Imported override", value: importTweakOverride, signed: true });
 } else {
 terms.push({ label: governingAbility, value: abilityMod, signed: true });
 if (rank === 2) _pushSignedTerm(terms, "Expertise", profBonus);
 else if (rank === 1) _pushSignedTerm(terms, "Proficiency", profBonus);
 else _pushSignedTerm(terms, "½ Proficiency", halfProfBonus, traits.isSentinel ? { source: { kind: "classFeature", name: "Led by the Force", className: "Sentinel" } } : null);
 _pushSignedTerm(terms, "Active effects", modEff);
 if (Array.isArray(skEff?.bonusSources) && skEff.bonusSources.length) {
 for (const bs of skEff.bonusSources) _pushSignedTerm(terms, bs.label || "Effect", bs.value, bs.source ? { source: bs.source } : null);
 } else {
 _pushSignedTerm(terms, "Active effects", skBonus);
 }
 _pushSignedTerm(terms, "Statblock", sbSkillDelta);
 _pushSignedTerm(terms, "Imported tweak", importTweakBonus);
 }
 _pushSignedTerm(terms, "Manual modifier", manualMod);
 for (const d of bonusDice) {
 const tok = typeof d === "string" ? d : String(d?.die || "").trim();
 if (!tok) continue;
 const src = typeof d === "object" ? (d.source || "Bonus die") : "Bonus die";
 terms.push({ label: src, value: /^[+−-]/.test(tok) ? tok : "+" + tok, source: (typeof d === "object" && d.source) ? d.source : undefined });
 }
 return {
 skill: sk, ability, governingAbility, abilityMod, rank, profBonus, halfProfBonus,
 effectBonus, bonusDice, sbSkillDelta, importTweakBonus, importTweakOverride, manualMod,
 total, displayTotal,
 formulaSpec: buildFormulaSpec({
 label: sk,
 rule: importTweakOverride !== null ? ("Imported override" + (manualMod ? " + Manual modifier" : "")) : ("1d20 + " + governingAbility + " + Proficiency + Bonuses"),
 terms,
 total: displayTotal
 })
 };
}
function concentrationBreakdown(profile, session, conditions = null) {
 const p = profile || {};
 const s = session || null;
 const cond = conditions || conditionState(s, p);
 const conSave = savingThrowTotal(p, s, "Constitution", cond);
 const saveEff = typeof resolveSaveEffects === "function" ? resolveSaveEffects(p, s, "Constitution") : null;
 const concentrationBonus = Number(saveEff?.concentrationBonus) || 0;
 const concentrationAdv = Boolean(saveEff?.concentrationAdv);
 const concentrationRollFloor = Number(saveEff?.concentrationRollFloor) || 0;
 const concTotal = conSave.total + concentrationBonus;
 const concList = typeof activeConcentrations === "function"
 ? activeConcentrations(s)
 : [s?.concentration, s?.concentration2].filter(Boolean);
 const isDualConc = concList.length >= 2;
 const dualCombinedLevels = isDualConc ? concList.reduce((sum, name) => {
 const key = normalizeName(name);
 const eff = (s?.effects || []).find(e => e && e.fromConcentration && normalizeName(e.name) === key);
 const pwr = typeof powerRule === "function" ? powerRule(name) : null;
 return sum + Number(eff?.castLevel ?? pwr?.level ?? 0);
 }, 0) : 0;
 const dmgBaseDC = isDualConc ? (10 + dualCombinedLevels) : 10;
 const saveDisp = formatToHitDisplay(concTotal, conSave.saveBonusDice);
 const concTerms = [{ label: "Constitution saving throw", value: conSave.displayTotal || formatToHitDisplay(conSave.total, conSave.saveBonusDice), raw: true }];
 _pushSignedTerm(concTerms, "Concentration bonus", concentrationBonus);
 const formulaSpec = buildFormulaSpec({
 label: isDualConc ? "Dual Concentration" : "Concentration",
 rule: "max(" + dmgBaseDC + ", floor(Damage / 2))",
 terms: concTerms,
 total: "DC " + dmgBaseDC + "+"
 });
 return { conSave, concTotal, saveDisp, concentrationBonus, concentrationAdv, concentrationRollFloor, isDualConc, dualCombinedLevels, dmgBaseDC, formulaSpec };
}
function proficiencyBonusBreakdown(profile, session) {
 const p = profile || {};
 const isStatblock = isStatblockProfile(p);
 const level = Math.max(1, Number(p.level) || 1);
 const cr = isStatblock ? (p.statblock?.cr ?? p.statblock?.challengeRating ?? "0") : null;
 const value = Number(p.proficiency) || Math.floor((level - 1) / 4) + 2;
 const formulaSpec = isStatblock
 ? buildFormulaSpec({
 label: "Proficiency Bonus",
 rule: "Challenge Rating " + cr,
 terms: [{ label: "Challenge Rating", value: String(cr), raw: true }],
 arrowTo: signed(value)
 })
 : buildFormulaSpec({
 label: "Proficiency Bonus",
 rule: "floor((Level − 1) / 4) + 2",
 terms: [{ label: "Level", value: String(level), raw: true }],
 arrowTo: signed(value)
 });
 return { value, isStatblock, level, cr, formulaSpec };
}
function hasEquippedFixedWeapon(session) {
 return (session?.equipped || []).some(item => {
 if (!item.equipped) return false;
 const { rule } = activeWeaponRule(item);
 return rule?.category === "Weapon" && Boolean(weaponPropertyProfile(rule.properties).fixed);
 });
}
function weaponIgnoresTwoHanded(profile,session,weaponRule){return Boolean(profile&&weaponRule&&resolveCombatEffects(profile,session).weaponRules.some(w=>w.kind==="ignoreTwoHanded")&&isWeaponProficient(profile,session,weaponRule));}
function _isHandsFreeWeapon(a, p) { return p.fixed?.occupiesHands === 0 || (a.effects || []).some(e => e.type === "weaponRule" && e.kind === "handsFree" && e.params?.occupiesHands === 0); }
function canWeaponHoldOneHand(it, prof = null, sess = null) {
 if (!it || typeof it !== "object" || it.stored || (itemEquippedQty(it)) <= 0) return false;
 const { rule: a } = activeWeaponRule(it);
 if (a?.category !== "Weapon") return false;
 const p = weaponPropertyProfile(a.properties);
 return Boolean(p.twoHanded && !_isHandsFreeWeapon(a, p) && !weaponIgnoresTwoHanded(prof, sess, a));
}
function isWeaponHoldingOneHand(it, prof = null, sess = null) { return Boolean(it?.holdingOneHand === true && canWeaponHoldOneHand(it, prof, sess)); }
function resolveWeaponHoldingOneHandState(it, prof = null, sess = null) {
 const eligible = canWeaponHoldOneHand(it, prof, sess), holdingOneHand = Boolean(eligible && it.holdingOneHand === true);
 const bypassed = isHandLimitsBypassed(prof, sess);
 const handCapacity = actorHandCapacity(prof, sess), handsUsed = actorHandsUsed(prof, sess), handsFree = Math.max(0, handCapacity - handsUsed), canGripTwoHands = !holdingOneHand || bypassed || handsFree >= 1;
 return { eligible, holdingOneHand, handCapacity, handsUsed, handsFree, bypassed, canGripTwoHands, blockedReason: canGripTwoHands ? "" : (handsUsed >= handCapacity ? `Hands full (${handsUsed}/${handCapacity})` : `Needs 1 free hand (${handsFree} free)`) };
}
function buildGmOiActionMeta(act, name) { return act ? { objectInteraction: { costKind: act.costKind || "objectInteraction", ruleKey: act.ruleKey || "", operation: act.operation || "", itemName: name || "", label: act.label || "Object Interaction" } } : null; }
function applyStandaloneOiUsage(next, act) {
 if (!next || !act || !next.playerCombat?.active) return;
 if (!next.playerCombat.turnEconomy || typeof next.playerCombat.turnEconomy !== "object") {
  next.playerCombat.turnEconomy = typeof createDefaultTurnEconomy === "function"
   ? createDefaultTurnEconomy(Boolean(next.reactionUsed))
   : { objectInteractionUsed: false, objectInteractionCount: 0, freeObjectInteractionsUsed: {} };
 }
 const te = next.playerCombat.turnEconomy;
 if (act.costKind === "objectInteraction") {
  te.objectInteractionUsed = true;
  te.objectInteractionCount = Math.max(1, Number(te.objectInteractionCount) || 0);
 } else if (act.costKind === "free" && act.ruleKey) {
  te.freeObjectInteractionsUsed = { ...(te.freeObjectInteractionsUsed || {}), [act.ruleKey]: Math.max(0, Number(te.freeObjectInteractionsUsed?.[act.ruleKey]) || 0) + 1 };
 }
}
function resolveWeaponRegripOiMeta(prof, sess, item, h1, te = null) {
 if (!item) return { act: null, gmMeta: null };
 const row = (resolveObjectInteractions(prof, sess, te)?.sections?.equipped || []).find(r => r && (item.id != null ? r.entryId === item.id : r.name === item.name));
 const act = (row?.actions || []).find(a => a?.operation === "regrip" && a.subOperation === (h1 ? "holdOneHand" : "gripTwoHands")) || null;
 return { act, gmMeta: buildGmOiActionMeta(act, item.name) };
}
function actorHandCapacity(profile,session){return resolveHandCapacity(profile,session).capacity;}
function itemHandsPerUnit(it,profile=null,session=null){if(!it||typeof it!=="object"||it.stored)return 0;const br=itemRule(it.name,it);const grp=equipmentGroup(br);if(grp==="shield")return(isShieldItemAnchored(it,session)||!shieldOccupiesHand(br))?0:(it.twoHanded?2:1);if(grp==="focus")return br?.castingFocus?.mount==="hand"?1:0;const{rule:a}=activeWeaponRule(it);if(a?.category!=="Weapon")return 0;const p=weaponPropertyProfile(a.properties);if(_isHandsFreeWeapon(a,p))return 0;if(p.interlocking&&it.detached)return 2;const i2=weaponIgnoresTwoHanded(profile,session,a);if(p.twoHanded&&!i2)return isWeaponHoldingOneHand(it,profile,session)?1:2;return(it.twoHanded===true||(p.doubleProp&&!(it.detached&&p.interlocking)&&it.twoHanded!==false))?2:1;}
function actorHandsUsed(profile,session,opts=null){if(!session||!Array.isArray(session.equipped))return 0;const ex=opts?.excludeItem||null,rel=opts?.releasingWeapon||null;let u=0;for(const g of session.equipped){if(!g||g.stored||(ex&&(g===ex||(ex.id&&g.id===ex.id))))continue;const eq=itemEquippedQty(g);if(eq<=0)continue;const per=itemHandsPerUnit(g,profile,session);if(per<=0)continue;u+=(rel&&(g===rel||(rel.id&&g.id===rel.id))&&per===2)?((eq-1)*per+1):(eq*per);}return u;}
function maxEquippableQtyForItem(profile,session,it){if(!it||typeof it!=="object")return 0;const q=itemStackQuantity(it);if(q<=0)return 0;const grp=equipmentGroup(itemRule(it.name,it));const per=itemHandsPerUnit({...it,stored:false},profile,session);const cap=(grp==="armor"||grp==="shield"||grp==="focus")?Math.min(q,1):q;if(per<=0||isHandLimitsBypassed(profile,session))return cap;return Math.max(0,Math.min(cap,Math.floor(Math.max(0,actorHandCapacity(profile,session)-actorHandsUsed(profile,session,{excludeItem:it}))/per)));}
function shouldShowUnarmedStrikeAction(profile,session){return isHandLimitsBypassed(profile,session)||actorHandsUsed(profile,session)<actorHandCapacity(profile,session);}
function weaponHasFreeHand(session,releasingWeapon=null,profile=null){return isHandLimitsBypassed(profile,session)||actorHandsUsed(profile,session,{releasingWeapon})<actorHandCapacity(profile,session);}
function weaponUnusableReason(session,item,profile=null){const sh=equippedUnanchoredShield(session),{rule:br}=activeWeaponRule(item),wp=weaponPropertyProfile(br?.properties||[]),cap=actorHandCapacity(profile,session),byp=isHandLimitsBypassed(profile,session);const hfi=Boolean(profile&&resolveCombatEffects(profile,session).weaponRules.some(w=>w.kind==="fixedIgnoreFullHand"&&w.params?.ignoreFullHand!==false));if(wp.fixed?.requiresFreeHand&&!hfi&&!weaponHasFreeHand(session,null,profile))return "Requires a free hand";if(isWeaponHoldingOneHand(item,profile,session))return "Held in 1 hand (regrip with 2 hands to attack)";if(!sh||!shieldOccupiesHand(sh))return "";const i2=weaponIgnoresTwoHanded(profile,session,br);if(!byp&&wp.twoHanded&&!i2&&(cap-(sh.twoHanded?2:1))<2)return "Requires two free hands (shield equipped)";if(profile&&characterTraits(profile,session).ignoreObtrusiveShield)return "";if(!byp&&cap<=2&&(shieldTierOf(sh)==="Heavy"||armorPropertyProfile(sh.properties).obtrusive)&&!wp.lightWeapon)return "Requires light weapon (heavy shield equipped)";return "";}
function canUseWeapon(session, item, profile = null) {
 return !weaponUnusableReason(session, item, profile);
}
function resolveTechFocusExemptReason(profile, session, precomputedCast = null) {
  const defEff = resolveDefenseEffects(profile, session);
  if ((defEff?.biologyRules || []).some(b => b && b.kind === "droid")) return "droid";
  const castEff = resolveCastingEffects(profile, session);
  if (castEff?.techNoFocusRequired === true) return "no-focus-required";
  const cast = precomputedCast || ((profile || session) ? castingStats(profile || {}, session || {}) : null);
  const techPowers = Array.isArray(cast?.techPowers) ? cast.techPowers : [];
  const isPoolTechCaster = Boolean(
    (cast?.techMax > 0)
    || (cast?.baseTechMax > 0)
    || cast?.techUsesForcePoints
    || (cast?.techKnownCap > 0)
  );
  if (techPowers.length > 0 && !isPoolTechCaster) {
    const granted = resolveGrantedPowers(profile, session);
    if (techPowers.every(pName => granted?.byName?.get(normalizeName(pName))?.noFocusRequired === true)) {
      return "no-focus-required";
    }
  }
  return "";
}
function equipmentLimitsSummary(profile, session) {
 const eqList = Array.isArray(session?.equipped) ? session.equipped : [];
 const activeItems = eqList.filter(it => {
 if (!it || typeof it !== "object" || it.stored) return false;
 const eqQty = itemEquippedQty(it);
 return eqQty > 0;
 });
 const armStats = (profile || session) ? armorStats(profile || {}, session || {}) : null;
 const armorEntry = activeItems.find(it => equipmentGroup(itemRule(it.name, it)) === "armor") || null;
 const armorRule = armorEntry ? itemRule(armorEntry.name, armorEntry) : null;
 const shieldEntry = activeItems.find(it => equipmentGroup(itemRule(it.name, it)) === "shield") || null;
 const shieldRule = shieldEntry ? itemRule(shieldEntry.name, shieldEntry) : null;
 const handInfo = resolveHandCapacity(profile, session);
 const handsCapacity = Number.isFinite(handInfo?.capacity) ? handInfo.capacity : 2;
 const handBypassed = Boolean(handInfo?.bypassed);
 const handsUsed = actorHandsUsed(profile, session);
 const handsFree = Math.max(0, handsCapacity - handsUsed);
 const heldItems = [];
 const forearmItems = [];
 for (const it of activeItems) {
 const br = itemRule(it.name, it);
 const grp = equipmentGroup(br);
 const eqQty = itemEquippedQty(it);
 const per = itemHandsPerUnit(it, profile, session);
 const holdingOneHand = isWeaponHoldingOneHand(it, profile, session);
 if (per > 0) {
 heldItems.push({
 id: it.id || null,
 name: it.name || br?.name || "",
 group: grp,
 equippedQty: eqQty,
 handsPerUnit: per,
 handsUsed: eqQty * per,
 holdingOneHand
 });
 } else if (br?.mountSlot === "forearm" || br?.castingFocus?.mount === "forearm") {
 forearmItems.push({
 id: it.id || null,
 name: it.name || br?.name || "",
 group: grp,
 mount: "forearm"
 });
 }
 }
 const focusEntry = activeItems.find(it => equipmentGroup(itemRule(it.name, it)) === "focus") || null;
 const focusRule = focusEntry ? itemRule(focusEntry.name, focusEntry) : null;
 const focusMeta = focusRule?.castingFocus && typeof focusRule.castingFocus === "object" ? focusRule.castingFocus : null;
 const cast = profile || session ? castingStats(profile || {}, session || {}) : null;
 const hasTech = Boolean(cast?.hasTech);
 const hasForce = Boolean(cast?.hasForce);
 const techFocusExemptReason = hasTech ? resolveTechFocusExemptReason(profile, session, cast) : "";
 const missingTechFocus = Boolean(hasTech && !techFocusExemptReason && (!focusMeta || focusMeta.domain !== "tech"));
 const att = attunementStats(profile, session);
 const attMax = Number.isFinite(att?.max) ? att.max : 3;
 const attunedItems = eqList
 .filter(it => it && typeof it === "object" && it.attuned)
 .map(it => ({ id: it.id || null, name: it.name || "" }));
 return {
 armor: {
 equipped: Boolean(armorEntry),
 item: armorEntry,
 name: armorEntry?.name || "",
 tier: armorRule?.armor || "",
 ac: armorRule?.ac || "",
 nonproficient: Boolean(armStats?.armorNonproficient),
 max: 1
 },
 shield: {
 equipped: Boolean(shieldEntry),
 item: shieldEntry,
 name: shieldEntry?.name || "",
 tier: shieldRule ? shieldTierOf(shieldRule) : "",
 mount: shieldRule ? (shieldOccupiesHand(shieldRule) ? "hand" : "forearm") : "",
 handsUsed: shieldEntry ? itemHandsPerUnit(shieldEntry, profile, session) : 0,
 bonus: armStats ? (Number(armStats.shieldBonus) || 0) : 0,
 suppressed: Boolean(armStats?.lightShieldSuppressed),
 suppressedReason: armStats?.lightShieldSuppressedReason || "",
 anchored: Boolean(armStats?.shieldAnchored),
 sizeBlocked: Boolean(armStats?.shieldSizeBlocked),
 sizeBlockedReason: armStats?.shieldSizeBlockedReason || "",
 nonproficient: Boolean(armStats?.shieldNonproficient),
 max: 1
 },
 hands: {
 used: handsUsed,
 capacity: handsCapacity,
 rawCapacity: Number.isFinite(handInfo?.rawCapacity) ? handInfo.rawCapacity : handsCapacity,
 free: handsFree,
 base: handInfo?.base ?? 2,
 extraHands: handInfo?.extraHands ?? 0,
 maxActiveHands: handInfo?.maxActiveHands ?? null,
 bypassed: handBypassed,
 overridden: Boolean(handInfo?.overridden),
 overrideValue: handInfo?.overrideValue ?? null,
 full: handBypassed ? false : handsFree <= 0,
 overCapacity: handBypassed ? false : handsUsed > handsCapacity,
 sources: Array.isArray(handInfo?.sources) ? handInfo.sources : [],
 heldItems,
 forearmItems
 },
 focus: {
 equipped: Boolean(focusEntry),
 item: focusEntry,
 name: focusEntry?.name || "",
 domain: focusMeta?.domain || "",
 mount: focusMeta?.mount || "",
 handsUsed: focusEntry ? itemHandsPerUnit(focusEntry, profile, session) : 0,
 hasTech,
 hasForce,
 techFocusExemptReason,
 missingTechFocus,
 max: 1
 },
 attunement: {
 used: attunedItems.length,
 max: attMax,
 overCapacity: attunedItems.length > attMax,
 items: attunedItems,
 sources: Array.isArray(att?.sources) ? att.sources : []
 }
 };
}
function castingFocusStatus(profile, session, power, opts = {}) {
 const optObj = opts && typeof opts === "object" ? opts : {};
 const lim = equipmentLimitsSummary(profile, session);
 const f = lim.focus;
 const eqFocus = f && f.equipped ? { id: f.item?.id ?? null, name: f.name || "", domain: f.domain || "", mount: f.mount || "", item: f.item || null } : null;
 const rawType = power && typeof power === "object" ? String(power.powerType || power.type || "").trim().toLowerCase() : "";
 const domain = rawType === "tech" ? "tech" : (rawType === "force" ? "force" : "");
 const mk = (ex = {}) => Object.assign({ required: false, satisfied: true, blocked: false, exempt: false, exemptReason: "", domain, equippedFocus: eqFocus, carriedFocus: null, swapConflict: null, reason: "" }, ex);
 if (domain !== "tech") return mk();
 const isCompProf = Boolean(profile?.isCompanion);
 const isStatblock = Boolean(profile?.isStatblock || (isStatblockProfile(profile)));
 if (isStatblock && !isCompProf) return mk({ exempt: true, exemptReason: "statblock" });
 if (!session || !Array.isArray(session.equipped)) return mk({ exempt: true, exemptReason: "no-inventory" });
 const exemptReason = resolveTechFocusExemptReason(profile, session);
 if (exemptReason) return mk({ exempt: true, exemptReason });
 const gpEntry = power?.name ? resolveGrantedPowers(profile, session)?.byName?.get(normalizeName(power.name)) : null;
 if (gpEntry?.noFocusRequired === true && optObj.castingWithPoints !== true) {
  return mk({ exempt: true, exemptReason: "no-focus-required" });
 }
 if (isCompProf && !session.equipped.length) return mk({ exempt: true, exemptReason: "companion-statblock" });
 if ((optObj.isInnateOnly || power.isInnateAtWill || power.innateOnly) && (!gpEntry || gpEntry.noFocusRequired === true)) {
  return mk({ exempt: true, exemptReason: "innate" });
 }
 if (eqFocus && eqFocus.domain === "tech") return mk({ required: true });
 let carriedFocus = null;
 for (const it of session.equipped) {
 if (!it || typeof it !== "object" || it.stored) continue;
 const qty = itemStackQuantity(it);
 if (qty <= 0) continue;
 const eqQty = itemEquippedQty(it);
 if (eqQty > 0) continue;
 const rule = itemRule(it.name, it);
 if (rule?.castingFocus?.domain === "tech") { carriedFocus = { id: it.id ?? null, name: it.name || "", domain: "tech", mount: rule.castingFocus.mount || "", item: it }; break; }
 }
 const swapConflict = eqFocus && eqFocus.domain !== "tech" ? { id: eqFocus.id, name: eqFocus.name, domain: eqFocus.domain, mount: eqFocus.mount } : null;
 const reason = carriedFocus ? ("Tech focus required (" + carriedFocus.name + " is carried)") : "Tech focus required (e.g., Wristpad)";
 return mk({ required: true, satisfied: false, blocked: true, carriedFocus, swapConflict, reason });
}
function canSpendInspiration(profile, session) {
 if (!profile || typeof profile !== "object" || !session || typeof session !== "object") return false;
 if (profile.isStatblock || (isStatblockProfile(profile))) return false;
 return session.inspiration === true;
}
let _inCastingStats = false;
function castingStats(profile, session) {
 const run = () => {
 if (_inCastingStats) return null;
 _inCastingStats = true;
 try { return _castingStatsUncached(profile, session); }
 finally { _inCastingStats = false; }
 };
 return _cachedFor("castingStats", profile, session, run);
 return run();
}
function _castingStatsUncached(profile, session) {
 const cls = classRecord(profile?.className);
 const arch = archetypeRecord(session?.approach, profile?.className);
 const step = classLevelStep(profile);
 const archStep = archetypeLevelStep(profile, session);
 const scores = effectiveScores(profile, session);
 const c = session ? conditionState(session, profile) : null;
 const modOf = ab => c ? effectiveModifier(profile, session, ab, c) : modifier(scores[ab]);
 const allSessionPowers = Array.isArray(session?.powers) ? session.powers : null;
 const forcePowers = allSessionPowers
 ? allSessionPowers.filter(n => (powerRule(n)?.type || "Force") === "Force")
 : [...new Set([...(profile?.forcePowers || []), ...(profile?.customForcePowers || [])])];
 const techPowers = allSessionPowers
 ? allSessionPowers.filter(n => powerRule(n)?.type === "Tech")
 : [...new Set([...(profile?.techPowers || []), ...(profile?.customTechPowers || [])])];
 const granted = resolveGrantedPowers(profile, session);
 for (const gp of granted.force) {
 if (!forcePowers.some(n => normalizeName(n) === normalizeName(gp.name))) forcePowers.push(gp.name);
 }
 for (const gp of granted.tech) {
 if (!techPowers.some(n => normalizeName(n) === normalizeName(gp.name))) techPowers.push(gp.name);
 }
 const nonCountingSet = new Set(granted.nonCountingSet || []);
 for (const ft of (session?.feats || [])) {
 if (ft && typeof ft === "object" && Array.isArray(ft.powersChoice)) {
 for (const pn of ft.powersChoice) {
 const nk = normalizeName(pn);
 if (nk) nonCountingSet.add(nk);
 }
 }
 }
 const forceKnownUsed = forcePowers.filter(n => !nonCountingSet.has(normalizeName(n))).length;
 const techKnownUsed = techPowers.filter(n => !nonCountingSet.has(normalizeName(n))).length;
 const forceBonusKnown = Math.max(0, forcePowers.length - forceKnownUsed);
 const techBonusKnown = Math.max(0, techPowers.length - techKnownUsed);
 let hasForceFeat = false;
 let hasTechFeat = false;
 let featMaxForceLevel = 0;
 let featMaxTechLevel = 0;
 const charLvlForFeats = Number(profile?.level || 1);
 for (const ft of (session?.feats || [])) {
 const fRule = featRule(typeof ft === "string" ? ft : ft?.name);
 if (!fRule) continue;
 const cs = fRule.choiceSpec;
 const fKind = cs?.kind || fRule.mechanics?.choiceKind || "";
 const slots = Array.isArray(cs?.leveledSlots)
 ? cs.leveledSlots
 : (Array.isArray(fRule.mechanics?.leveledLevels)
 ? fRule.mechanics.leveledLevels
 : (fRule.mechanics?.leveledLevel ? [{ level: fRule.mechanics.leveledLevel, minLevel: 1 }] : []));
 if (fKind === "forcePowers" || fRule.mechanics?.unlocksForce) {
 hasForceFeat = true;
 for (const sl of slots) {
 if (charLvlForFeats >= (sl.minLevel || 1)) featMaxForceLevel = Math.max(featMaxForceLevel, Number(sl.level) || 0);
 }
 }
 if (fKind === "techPowers" || fRule.mechanics?.unlocksTech) {
 hasTechFeat = true;
 for (const sl of slots) {
 if (charLvlForFeats >= (sl.minLevel || 1)) featMaxTechLevel = Math.max(featMaxTechLevel, Number(sl.level) || 0);
 }
 }
 }
 const castEff = resolveCastingEffects(profile, session);
 const forceUnlocks = (castEff?.castingUnlocks || []).filter(u => u.powerType === "force");
 const clsEntries = characterClasses(profile, session);
 const forceContributors = [];
 const techContributors = [];
 let hasHybridTechOnForce = false;
 let hasHybridForceOnTech = false;
 let hybridTechMaxLvl = 0;
 let hybridForceMaxLvl = 0;
 for (const entry of clsEntries) {
 const eCls = entry.record;
 const eArch = entry.archetypeRecord;
 const eLvl = entry.levels;
 const eStep = eCls?.levelChanges?.[String(Math.min(20, eLvl))] || {};
 const eArchStep = eArch ? _readArchetypeTableRow(eArch, eLvl) : {};
 const eArchCast = eArch?.casting || eArch?.mechanics?.casting || null;
 const eOverride = Boolean(eArchCast?.overrideTable);
 const eBaseMax = parseNumericStat(eStep["Max Power Level"]);
 const eArchMax = parseNumericStat(eArchStep["Max Power Level"]);
 const eClsPotMax = parseNumericStat(eCls?.levelChanges?.["20"]?.["Max Power Level"]) || Math.round((Number(eCls?.casterRatio) || 0) * 9);
 const eArchPotMax = parseNumericStat((eArch ? _readArchetypeTableRow(eArch, 20) : {})["Max Power Level"]) || (eArch?.casterType && eArch.casterType !== "None" ? 4 : 0);
 if (eArchCast?.usesBasePoints && (!eArchCast.minLevel || eLvl >= eArchCast.minLevel)) {
 if (eArchCast.type === "Tech") {
 hasHybridTechOnForce = true;
 hybridTechMaxLvl = Math.max(hybridTechMaxLvl, eBaseMax);
 } else if (eArchCast.type === "Force") {
 hasHybridForceOnTech = true;
 hybridForceMaxLvl = Math.max(hybridForceMaxLvl, eBaseMax);
 }
 }
 const eIsBaseForce = eCls?.casterType === "Force";
 const eIsArchForce = !eArchCast?.usesBasePoints && (eArch?.casterType === "Force" || eArchCast?.type === "Force" || Boolean(eArchStep["Force Points"]));
 if (eIsBaseForce || eIsArchForce) {
 const pts = parseNumericStat((eOverride && eArchStep["Force Points"] !== undefined) ? eArchStep["Force Points"] : (eIsBaseForce ? eStep["Force Points"] : eArchStep["Force Points"]));
 const known = parseNumericStat((eOverride && eArchStep["Force Powers Known"] !== undefined) ? eArchStep["Force Powers Known"] : (eIsBaseForce ? eStep["Force Powers Known"] : eArchStep["Force Powers Known"]));
 const maxL = (eOverride && eArchMax > 0) ? eArchMax : (eIsBaseForce ? eBaseMax : eArchMax);
 const potMax = (eOverride && eArchPotMax > 0) ? eArchPotMax : (eIsBaseForce ? eClsPotMax : (eArchPotMax || 4));
 if (pts > 0 || known > 0 || maxL > 0) {
 forceContributors.push({ className: entry.name, levels: eLvl, points: pts, known, maxLvl: maxL, potentialMaxLvl: potMax || 4 });
 }
 }
 const eIsBaseTech = eCls?.casterType === "Tech";
 const eIsArchTech = !eArchCast?.usesBasePoints && (eArch?.casterType === "Tech" || eArchCast?.type === "Tech" || Boolean(eArchStep["Tech Points"]));
 if (eIsBaseTech || eIsArchTech) {
 const pts = parseNumericStat((eOverride && eArchStep["Tech Points"] !== undefined) ? eArchStep["Tech Points"] : (eIsBaseTech ? eStep["Tech Points"] : eArchStep["Tech Points"]));
 const known = parseNumericStat((eOverride && eArchStep["Tech Powers Known"] !== undefined) ? eArchStep["Tech Powers Known"] : (eIsBaseTech ? eStep["Tech Powers Known"] : eArchStep["Tech Powers Known"]));
 const maxL = (eOverride && eArchMax > 0) ? eArchMax : (eIsBaseTech ? eBaseMax : eArchMax);
 const potMax = (eOverride && eArchPotMax > 0) ? eArchPotMax : (eIsBaseTech ? eClsPotMax : (eArchPotMax || 4));
 if (pts > 0 || known > 0 || maxL > 0) {
 techContributors.push({ className: entry.name, levels: eLvl, points: pts, known, maxLvl: maxL, potentialMaxLvl: potMax || 4 });
 }
 }
 }
 const isForceClass = forceContributors.length > 0 || hasHybridForceOnTech;
 const isTechClass = techContributors.length > 0 || hasHybridTechOnForce;
 const forceBase = forceContributors.reduce((s, c) => s + c.points, 0);
 const techBase = techContributors.reduce((s, c) => s + c.points, 0);
 let unlockedForceKnown = 0;
 let unlockedForceMaxLvl = 0;
 for (const fu of forceUnlocks) {
 const fuOpt = fu.sourceName ? classOptionRule(fu.sourceName) : null;
 const fuClsLvl = (fuOpt?.className) ? Number(classLevelOf(profile, fuOpt.className, session) || 0) : 0;
 const fuLvl = fuClsLvl > 0 ? fuClsLvl : (profile?.level || 1);
 const baseK = Number.isFinite(Number(fu.baseKnown)) ? Number(fu.baseKnown) : 0;
 const schedK = Array.isArray(fu.knownSchedule) ? fu.knownSchedule.filter(req => fuLvl >= req).length : 0;
 unlockedForceKnown = Math.max(unlockedForceKnown, baseK + schedK);
 if (fu.maxLevelSchedule && typeof fu.maxLevelSchedule === "object") {
 for (const [reqLvl, maxL] of Object.entries(fu.maxLevelSchedule)) {
 if (fuLvl >= Number(reqLvl)) unlockedForceMaxLvl = Math.max(unlockedForceMaxLvl, Number(maxL) || 0);
 }
 }
 }
 const baseForceKnownCap = forceContributors.reduce((s, c) => s + c.known, 0);
 const forceKnownCap = Math.max(baseForceKnownCap, unlockedForceKnown);
 const techKnownCap = techContributors.reduce((s, c) => s + c.known, 0);
 const rawModOf = ab => modifier(scores[ab]);
 const wisMod = rawModOf("Wisdom");
 const chaMod = rawModOf("Charisma");
 const intMod = rawModOf("Intelligence");
 const fRep = castEff?.forceAbilityReplaces || {};
 let lightAbility = "Wisdom";
 let lightMod = wisMod;
 const lightOvAb = fRep.Wisdom || castEff?.forceAbilityOverride || "";
 if (lightOvAb && scores[lightOvAb] !== undefined) {
 const ovMod = rawModOf(lightOvAb);
 if (castEff?.forceAbilityReplace || ovMod > lightMod) { lightMod = ovMod; lightAbility = lightOvAb; }
 }
 let darkAbility = "Charisma";
 let darkMod = chaMod;
 const darkOvAb = fRep.Charisma || castEff?.forceAbilityOverride || "";
 if (darkOvAb && scores[darkOvAb] !== undefined) {
 const ovMod = rawModOf(darkOvAb);
 if (castEff?.forceAbilityReplace || ovMod > darkMod) { darkMod = ovMod; darkAbility = darkOvAb; }
 }
 const forceAbility = lightMod >= darkMod ? lightAbility : darkAbility;
 const forceMod = Math.max(lightMod, darkMod);
 const lightAtkMod = modOf(lightAbility);
 const darkAtkMod = modOf(darkAbility);
 const forceAtkMod = modOf(forceAbility);
 let techAbility = "Intelligence";
 let techMod = intMod;
 if (castEff?.techAbilityOverride && scores[castEff.techAbilityOverride] !== undefined) {
 const ovMod = rawModOf(castEff.techAbilityOverride);
 if (castEff.techAbilityReplace || ovMod > techMod) { techMod = ovMod; techAbility = castEff.techAbilityOverride; }
 }
 const techAtkMod = modOf(techAbility);
 const isBendu = classLevelOf(profile, "Consular") >= 3 && normalizeName(session?.forceAffinity) === "bendu";
 const forceMax = forceBase > 0 ? Math.max(1, forceBase + (isBendu ? (lightMod + darkMod) : forceMod)) : 0;
 const techMax = techBase > 0 ? Math.max(1, techBase + techMod) : 0;
 const _multiclassMaxPower = contributors => {
 if (!contributors.length) return { casterLevel: 0, maxLevel: 0 };
 if (contributors.length === 1) {
 return {
 casterLevel: Math.floor(contributors[0].levels * (contributors[0].potentialMaxLvl / 9) + 1e-9),
 maxLevel: contributors[0].maxLvl
 };
 }
 const effCL = Math.floor(contributors.reduce((s, c) => s + c.levels * (c.potentialMaxLvl / 9), 0) + 1e-9);
 const maxL = effCL <= 0 ? 0 : Math.min(9, Math.ceil(effCL / 2));
 return { casterLevel: effCL, maxLevel: maxL };
 };
 const forceMC = _multiclassMaxPower(forceContributors);
 const techMC = _multiclassMaxPower(techContributors);
 const baseMaxForceLevel = Math.max(forceMC.maxLevel, hybridForceMaxLvl);
 const maxForceLevel = Math.max(baseMaxForceLevel, unlockedForceMaxLvl, featMaxForceLevel);
 const baseMaxTechLevel = Math.max(techMC.maxLevel, hybridTechMaxLvl);
 const maxTechLevel = Math.max(baseMaxTechLevel, featMaxTechLevel);
 let mcExtraForce = 0;
 let mcExtraTech = 0;
 if (typeof resolveResourceEffects === "function") {
 const clsList = Array.isArray(profile?.classes) && profile.classes.length ? profile.classes : [{ name: profile?.className || "", levels: profile?.level || 1 }];
 for (const ms of resolveResourceEffects(profile, session).multiclassScales || []) {
 const otherLvls = clsList.filter(cl => normalizeName(cl.name) !== normalizeName(ms.targetClass)).reduce((s, cl) => s + Number(cl.levels || cl.level || 0), 0);
 if (Number.isFinite(ms.extraForcePointsPerLevel) && ms.extraForcePointsPerLevel > 0) {
 mcExtraForce += otherLvls * ms.extraForcePointsPerLevel;
 }
 if (Number.isFinite(ms.extraTechPointsPerTwoLevels) && ms.extraTechPointsPerTwoLevels > 0) {
 mcExtraTech += Math.floor(otherLvls / 2) * ms.extraTechPointsPerTwoLevels;
 }
 }
 }
 const compPen = computeCompanionOverPbPenalties(profile, session);
 let effForceMax = Math.max(0, forceMax + (castEff?.forceMaxBonus || 0) + mcExtraForce - (compPen.forcePoints || 0));
 let effTechMax = Math.max(0, techMax + (castEff?.techMaxBonus || 0) + mcExtraTech - (compPen.techPoints || 0));
 const baseDCBonus = characterTraits(profile, session).castingDCBonus || 0;
 const baseAtkBonus = characterTraits(profile, session).castingAttackBonus || 0;
 const fDCBonus = baseDCBonus + (castEff?.forceDCBonus || 0);
 const fAtkBonus = baseAtkBonus + (castEff?.forceAttackBonus || 0);
 const tDCBonus = baseDCBonus + (castEff?.techDCBonus || 0);
 const tAtkBonus = baseAtkBonus + (castEff?.techAttackBonus || 0);
 const forceDCBonuses = [
 ...(baseDCBonus !== 0 ? [{ label: "Feature bonus", value: baseDCBonus, source: null }] : []),
 ...(Array.isArray(castEff?.forceDCBonuses) ? castEff.forceDCBonuses : [])
 ];
 const forceAttackBonuses = [
 ...(baseAtkBonus !== 0 ? [{ label: "Feature bonus", value: baseAtkBonus, source: null }] : []),
 ...(Array.isArray(castEff?.forceAttackBonuses) ? castEff.forceAttackBonuses : [])
 ];
 const techDCBonuses = [
 ...(baseDCBonus !== 0 ? [{ label: "Feature bonus", value: baseDCBonus, source: null }] : []),
 ...(Array.isArray(castEff?.techDCBonuses) ? castEff.techDCBonuses : [])
 ];
 const techAttackBonuses = [
 ...(baseAtkBonus !== 0 ? [{ label: "Feature bonus", value: baseAtkBonus, source: null }] : []),
 ...(Array.isArray(castEff?.techAttackBonuses) ? castEff.techAttackBonuses : [])
 ];
 let sbForceBlock = null;
 let sbTechBlock = null;
 if (isStatblockProfile(profile) && Array.isArray(profile.statblock.casting)) {
 for (const blk of profile.statblock.casting) {
 if (blk.kind === "tech") {
 if (!sbTechBlock || (!blk.innate && sbTechBlock.innate)) sbTechBlock = blk;
 } else {
 if (!sbForceBlock || (!blk.innate && sbForceBlock.innate)) sbForceBlock = blk;
 }
 }
 if (sbForceBlock) {
 if (Number.isFinite(sbForceBlock.points) && sbForceBlock.points > 0) effForceMax = Math.max(effForceMax, sbForceBlock.points);
 }
 if (sbTechBlock) {
 if (Number.isFinite(sbTechBlock.points) && sbTechBlock.points > 0) effTechMax = Math.max(effTechMax, sbTechBlock.points);
 }
 }
 const sbMaxForceLvl = sbForceBlock ? Math.max(maxForceLevel, Number(sbForceBlock.maxPowerLevel) || 0) : maxForceLevel;
 const sbMaxTechLvl = sbTechBlock ? Math.max(maxTechLevel, Number(sbTechBlock.maxPowerLevel) || 0) : maxTechLevel;
 const sbForceAb = sbForceBlock?.ability || forceAbility;
 const sbTechAb = sbTechBlock?.ability || techAbility;
 const baseForceMax = effForceMax;
 const baseTechMax = effTechMax;
 const manForceMax = resourceMaxOverride(session, "forcePoints");
 const manTechMax = resourceMaxOverride(session, "techPoints");
 const tempForceMaxReductions = getTempMaxPoolReductions(session, "force");
 const tempTechMaxReductions = getTempMaxPoolReductions(session, "tech");
 const tempForceMaxReduction = tempForceMaxReductions.reduce((s, r) => s + r.amount, 0);
 const tempTechMaxReduction = tempTechMaxReductions.reduce((s, r) => s + r.amount, 0);
 if (baseForceMax > 0) effForceMax = Math.max(0, Math.max(1, baseForceMax + manForceMax) - tempForceMaxReduction);
 if (baseTechMax > 0) effTechMax = Math.max(0, Math.max(1, baseTechMax + manTechMax) - tempTechMaxReduction);
 const forceMaxBreakdown = buildResourceMaxBreakdown(baseForceMax, baseForceMax > 0 ? manForceMax : 0, tempForceMaxReductions, effForceMax);
 const techMaxBreakdown = buildResourceMaxBreakdown(baseTechMax, baseTechMax > 0 ? manTechMax : 0, tempTechMaxReductions, effTechMax);
 const manFDC = Number(session?.statModifiers?.forceDC) || 0;
 const manFAtk = Number(session?.statModifiers?.forceAttack) || 0;
 const manTDC = Number(session?.statModifiers?.techDC) || 0;
 const manTAtk = Number(session?.statModifiers?.techAttack) || 0;
 const profBonus = Number.isFinite(Number(profile?.proficiency)) ? Number(profile.proficiency) : 2;
 const finalForceDC = (Number.isFinite(sbForceBlock?.saveDC) ? sbForceBlock.saveDC : (8 + profBonus + forceMod)) + fDCBonus + manFDC;
 const finalForceAtk = (Number.isFinite(sbForceBlock?.attackBonus) ? sbForceBlock.attackBonus : (profBonus + forceAtkMod)) + fAtkBonus + manFAtk;
 const finalTechDC = (Number.isFinite(sbTechBlock?.saveDC) ? sbTechBlock.saveDC : (8 + profBonus + techMod)) + tDCBonus + manTDC;
 const finalTechAtk = (Number.isFinite(sbTechBlock?.attackBonus) ? sbTechBlock.attackBonus : (profBonus + techAtkMod)) + tAtkBonus + manTAtk;
 const finalLightDC = sbForceBlock ? finalForceDC : (8 + profBonus + lightMod + fDCBonus + manFDC);
 const finalLightAtk = sbForceBlock ? finalForceAtk : (profBonus + lightAtkMod + fAtkBonus + manFAtk);
 const finalDarkDC = sbForceBlock ? finalForceDC : (8 + profBonus + darkMod + fDCBonus + manFDC);
 const finalDarkAtk = sbForceBlock ? finalForceAtk : (profBonus + darkAtkMod + fAtkBonus + manFAtk);
 const hasTech = techPowers.length > 0 || effTechMax > 0 || baseTechMax > 0 || hasTechFeat || Boolean(hasHybridTechOnForce && (effForceMax > 0 || baseForceMax > 0)) || Boolean(sbTechBlock);
 const hasTechSaveOrAttack = techPowers.some(n => {
  const cb = powerRule(n)?.combat;
  return Boolean(cb && (cb.hasSave || cb.hasAttack || cb.saveAbility || cb.delivery === "save" || cb.delivery === "attack"));
 });
 const isTechCasterSource = Boolean(
  isTechClass || effTechMax > 0 || baseTechMax > 0 || hasTechFeat
  || Boolean(hasHybridTechOnForce && (effForceMax > 0 || baseForceMax > 0))
  || Boolean(sbTechBlock)
 );
 const showTechDcBadge = Boolean(hasTech && (isTechCasterSource || hasTechSaveOrAttack || manTDC !== 0 || manTAtk !== 0));
 return {
 hasForce: forcePowers.length > 0 || effForceMax > 0 || baseForceMax > 0 || hasForceFeat || forceUnlocks.length > 0 || Boolean(hasHybridForceOnTech && (effTechMax > 0 || baseTechMax > 0)) || Boolean(sbForceBlock),
 hasTech,
 hasTechSaveOrAttack,
 showTechDcBadge,
 forceUsesFocusPoints: Boolean(forceUnlocks.some(u => u.usesFocusPoints) && !isForceClass),
 forceUniversalOnly: Boolean(!isForceClass && !hasForceFeat && forceUnlocks.length > 0 && forceUnlocks.every(u => u.universalOnly)),
 forcePowers,
 techPowers,
 forceGranted: granted.force,
 techGranted: granted.tech,
 forceKnownCap,
 techKnownCap,
 forceKnownUsed,
 techKnownUsed,
 forceBonusKnown,
 techBonusKnown,
 nonCountingPowerSet: nonCountingSet,
 techUsesForcePoints: Boolean(hasHybridTechOnForce && effForceMax > 0),
 forceUsesTechPoints: Boolean(hasHybridForceOnTech && effTechMax > 0),
 effectiveForceCasterLevel: forceMC.casterLevel,
 effectiveTechCasterLevel: techMC.casterLevel,
 forceKnownByClass: forceContributors.map(c => ({ className: c.className, levels: c.levels, knownCap: c.known, maxLevel: c.maxLvl })),
 techKnownByClass: techContributors.map(c => ({ className: c.className, levels: c.levels, knownCap: c.known, maxLevel: c.maxLvl })),
 baseForceMax,
 baseTechMax,
 manualForceMax: baseForceMax > 0 ? manForceMax : 0,
 manualTechMax: baseTechMax > 0 ? manTechMax : 0,
 tempForceMaxReduction,
 tempForceMaxReductions,
 tempTechMaxReduction,
 tempTechMaxReductions,
 forceMaxBreakdown,
 techMaxBreakdown,
 forceMax: effForceMax,
 techMax: effTechMax,
 forceRemaining: Math.max(0, effForceMax - Math.max(0, Number(session?.forceUsed) || 0)),
 techRemaining: Math.max(0, effTechMax - Math.max(0, Number(session?.techUsed) || 0)),
 tempForce: Math.max(0, Number(session?.tempForce) || 0),
 tempTech: Math.max(0, Number(session?.tempTech) || 0),
 forceTotalRemaining: Math.max(0, effForceMax - Math.max(0, Number(session?.forceUsed) || 0)) + Math.max(0, Number(session?.tempForce) || 0),
 techTotalRemaining: Math.max(0, effTechMax - Math.max(0, Number(session?.techUsed) || 0)) + Math.max(0, Number(session?.tempTech) || 0),
 maxForceLevel: sbMaxForceLvl,
 maxTechLevel: sbMaxTechLvl,
 forceAbility: sbForceAb,
 techAbility: sbTechAb,
 forceMod: sbForceBlock ? rawModOf(sbForceAb) : forceMod,
 lightMod: sbForceBlock ? rawModOf(sbForceAb) : lightMod,
 darkMod: sbForceBlock ? rawModOf(sbForceAb) : darkMod,
 techMod: sbTechBlock ? rawModOf(sbTechAb) : techMod,
 universalForceAbility: normalizeUniversalForceAbility(session?.universalForceAbility),
 manualForceDC: manFDC,
 manualForceAttack: manFAtk,
 manualTechDC: manTDC,
 manualTechAttack: manTAtk,
 forceDCBonus: fDCBonus,
 forceAttackBonus: fAtkBonus,
 techDCBonus: tDCBonus,
 techAttackBonus: tAtkBonus,
 forceDCBonuses,
 forceAttackBonuses,
 techDCBonuses,
 techAttackBonuses,
 forceDC: finalForceDC,
 forceAttack: finalForceAtk,
 techDC: finalTechDC,
 techAttack: finalTechAtk,
 lightDC: finalLightDC,
 lightAttack: finalLightAtk,
 lightAbility: sbForceBlock ? sbForceAb : lightAbility,
 darkDC: finalDarkDC,
 darkAttack: finalDarkAtk,
 darkAbility: sbForceBlock ? sbForceAb : darkAbility,
 itemDCs: (castEff?.itemDCMods || []).map(m => ({
 source: m.sourceName,
 formula: m.dcFormula || "",
 dc: m.dcFormula ? (8 + profBonus + modifier(scores.Intelligence || 10)) : null,
 note: m.note || ""
 })),
 castingRestrictions: castEff ? castEff.restrictions : [],
 castingNotes: castEff ? castEff.notes : []
 };
}
function statblockInnateCastingUses(profile, session = null) {
 const byName = new Map();
 const pools = [];
 const atWillSet = new Set();
 if (!isStatblockProfile(profile) || !Array.isArray(profile.statblock?.casting)) {
 return { byName, pools, atWillSet };
 }
 const spentMap = (session && typeof session.spent === "object" && session.spent) || {};
 for (const blk of profile.statblock.casting) {
 if (!blk || typeof blk !== "object") continue;
 const isInnate = Boolean(blk.innate);
 const kind = blk.kind === "tech" ? "Tech" : "Force";
 const tiers = Array.isArray(blk.powers) && blk.powers.length
 ? blk.powers
 : Object.entries(blk.groups || {}).map(([tier, list]) => ({ tier, list }));
 for (const tier of tiers) {
 if (!tier || !Array.isArray(tier.list)) continue;
 const perDay = Number.isInteger(Number(tier.perDay)) && Number(tier.perDay) > 0 ? Number(tier.perDay) : 0;
 const isInnateAtWill = isInnate && !perDay;
 for (const rawName of tier.list) {
 const name = String(rawName || "").trim();
 const key = normalizeName(name);
 if (!key) continue;
 if (perDay > 0) {
 const id = "sbInnate:" + key;
 if (!byName.has(key)) {
 const spent = Math.max(0, Math.min(perDay, Number(spentMap[id]) || 0));
 const entry = {
 id,
 name,
 kind,
 innate: isInnate,
 max: perDay,
 spent,
 remaining: Math.max(0, perDay - spent),
 tierLabel: tier.tier || (perDay + "/day")
 };
 byName.set(key, entry);
 pools.push(entry);
 }
 } else if (isInnateAtWill) {
 atWillSet.add(key);
 }
 }
 }
 }
 return { byName, pools, atWillSet };
}
function highLevelCastingMinLevel(profile, session, casting = null) {
 const entries = characterClasses(profile, session);
 let best = null;
 for (const entry of entries) {
 const eCls = entry.record;
 const eArch = entry.archetypeRecord;
 const eArchCast = eArch?.casting || eArch?.mechanics?.casting || null;
 const eOverride = Boolean(eArchCast?.overrideTable);
 const eClsPot = parseNumericStat(eCls?.levelChanges?.["20"]?.["Max Power Level"]) || Math.round((Number(eCls?.casterRatio) || 0) * 9);
 const eArchPot = parseNumericStat((eArch ? _readArchetypeTableRow(eArch, 20) : {})["Max Power Level"]) || (eArch?.casterType && eArch.casterType !== "None" ? 4 : 0);
 const hasBaseCast = eCls?.casterType === "Force" || eCls?.casterType === "Tech";
 const hasArchCast = !eArchCast?.usesBasePoints && (eArch?.casterType === "Force" || eArch?.casterType === "Tech" || eArchCast?.type === "Force" || eArchCast?.type === "Tech");
 if (!hasBaseCast && !hasArchCast) continue;
 const potMax = (eOverride && eArchPot > 0) ? eArchPot : (hasBaseCast ? eClsPot : (eArchPot || 4));
 if (!best || entry.levels > best.levels || (entry.levels === best.levels && potMax > best.potMax)) {
 best = { levels: entry.levels, potMax };
 }
 }
 if (best) {
 if (best.potMax >= 9) return 6;
 if (best.potMax >= 7) return 5;
 if (best.potMax >= 4) return 4;
 }
 const cast = casting || castingStats(profile, session);
 if (Math.max(cast?.maxForceLevel || 0, cast?.maxTechLevel || 0) >= 4) return 4;
 return 6;
}
function statblockItemKey(prefix, name, idx) {
 const slug = String(name || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
 return `${prefix}:${slug || idx}:${idx}`;
}
function _resolveCastingResourceSource(profile, session, powerKind) {
 const isTech = powerKind === "tech";
 const featName = isTech ? "Techcasting" : "Forcecasting";
 const fallback = { kind: "sourcebook", id: "phb:10:force-and-tech-casting:force-and-tech-points", name: featName };
 if (isStatblockProfile(profile)) {
 const sb = profile.statblock;
 const rx = isTech ? /techcasting/i : /forcecasting/i;
 const hit = (sb?.traits || []).find(t => t && rx.test(String(t.name || "")));
 if (hit) {
 return {
 kind: "statblock",
 name: hit.name,
 section: "trait",
 statblockId: sb.id || "",
 statblockName: sb.name || "",
 ...(sb.name ? { parent: { kind: "statblock", name: sb.name, section: "statblock", statblockId: sb.id || "", statblockName: sb.name || "" } } : {})
 };
 }
 return fallback;
 }
 const entries = characterClasses(profile, session);
 for (const c of entries) {
 if (c?.name && classRule(c.name, featName)) {
 return { kind: "classFeature", name: featName, className: c.name, parent: { kind: "class", name: c.name } };
 }
 }
 for (const c of entries) {
 const archName = c?.archetype || (c === entries[0] ? (session?.approach || profile?.approach || "") : "");
 if (archName && archetypeFeatureRule(archName, c.name || "", featName)) {
 return { kind: "archetypeFeature", name: featName, archetypeName: archName, className: c.name || "", parent: { kind: "archetype", name: archName, className: c.name || "" } };
 }
 }
 if (typeof resolveResourceEffects === "function") {
 const mod = (resolveResourceEffects(profile, session).pointPoolMods || []).find(m => m && m.pool === powerKind && m.source?.name);
 if (mod?.source) return mod.source;
 }
 return fallback;
}
function _resolveSuperiorityResourceSource(profile, session) {
 if (classLevelOf(profile, "Fighter") > 0) {
 return { kind: "classFeature", name: "Combat Superiority", className: "Fighter", parent: { kind: "class", name: "Fighter" } };
 }
 if (classLevelOf(profile, "Scholar") > 0) {
 return { kind: "classFeature", name: "Academic Superiority", className: "Scholar", parent: { kind: "class", name: "Scholar" } };
 }
 const entries = characterClasses(profile, session);
 for (const c of entries) {
 const archName = c?.archetype || (c === entries[0] ? (session?.approach || profile?.approach || "") : "");
 const archRec = archName ? archetypeRecord(archName, c.name || "") : null;
 if (archRec) {
 const supFeat = (archRec.features || []).find(fn => /superiority/i.test(String(fn || "")));
 if (supFeat && archetypeFeatureRule(archRec.name, archRec.className || c.name || "", supFeat)) {
 return {
 kind: "archetypeFeature",
 name: supFeat,
 archetypeName: archRec.name,
 className: archRec.className || c.name || "",
 parent: { kind: "archetype", name: archRec.name, className: archRec.className || c.name || "" }
 };
 }
 }
 }
 const ownedOpts = ownedCombatOptions(profile, session);
 if (ownedOpts?.fightingMasteries?.some(m => normalizeName(m) === "superiority mastery")) {
 return { kind: "fightingMastery", name: "Superiority Mastery" };
 }
 if (ownedOpts?.fightingStyles?.some(s => normalizeName(s) === "superiority style")) {
 return { kind: "fightingStyle", name: "Superiority Style" };
 }
 if (typeof collectCharacterEffects === "function") {
 const grant = collectCharacterEffects(profile, session).find(e => e && e.type === "combatOptionGrant" && (Number(e.superiorityDice) > 0 || e.kind === "maneuver") && e.source?.name);
 if (grant?.source) return grant.source;
 }
 return { kind: "sourcebook", id: "phb:6:customization-options:class-features", name: "Superiority" };
}
function _resolveFocusResourceSource(profile, session) {
 if (classLevelOf(profile, "Monk") > 0) {
 return { kind: "classFeature", name: "Focus", className: "Monk", parent: { kind: "class", name: "Monk" } };
 }
 if (typeof resolveResourceEffects === "function") {
 const mod = (resolveResourceEffects(profile, session).pointPoolMods || []).find(m => m && m.pool === "focus" && m.source?.name);
 if (mod?.source) return mod.source;
 }
 return { kind: "classFeature", name: "Focus", className: "Monk", parent: { kind: "class", name: "Monk" } };
}
function resolveResourcePoolRestRestore(pool) {
 if (!pool || typeof pool !== "object") return null;
 const r = pool.rechargeRate;
 const rec = Number(r?.recoverAmount), hrs = Number(r?.perUnusedHours);
 const ok = rec > 0 && hrs > 0 && Number.isFinite(rec) && Number.isFinite(hrs);
 const raw = pool.restRestore;
 const pick = (k, mult) => {
 const v = raw?.[k];
 return v !== undefined && Number.isFinite(Number(v)) && Number(v) >= 0 ? Math.floor(Number(v)) : (ok ? Math.floor((mult * rec) / hrs) : 0);
 };
 const s = pick("short", 1), l = pick("long", 8);
 return s > 0 || l > 0 ? { ...(s > 0 ? { short: s } : {}), ...(l > 0 ? { long: l } : {}) } : null;
}
function characterResources(profile, session) {
 const list = [];
 const _baseResKey = s => normalizeName(String(s || "").replace(/\s*\[[^\]]*\]/g, "").replace(/\s*\([^)]*\)/g, ""));
 const _seenIds = new Set();
 const _seenLabels = new Set();
 const _seenBase = new Set();
 const _seenSources = new Set();
 const registerResource = (item, sourceName = "", opts = {}) => {
 if (!item || !item.id) return false;
 const nLbl = normalizeName(item.label || "");
 const bLbl = _baseResKey(item.label || "");
 const nSrc = normalizeName(sourceName || "");
 if (_seenIds.has(item.id) || (nLbl && _seenLabels.has(nLbl))) return false;
 if (!opts.allowSameSource && bLbl && _seenBase.has(bLbl)) return false;
 if (!opts.allowSameSource && nSrc && _seenSources.has(nSrc)) return false;
 if (!opts.allowSameSource && nLbl && [..._seenSources].some(sn => sn && nLbl.includes(sn))) return false;
 if (opts.allowSameSource && ((bLbl && _seenBase.has(bLbl)) || (nSrc && (_seenBase.has(nSrc) || _seenSources.has(nSrc))) || (nLbl && [..._seenSources].some(sn => sn && nLbl.includes(sn))))) return false;
 _seenIds.add(item.id);
 if (nLbl) _seenLabels.add(nLbl);
 if (!opts.allowSameSource) {
 if (bLbl) _seenBase.add(bLbl);
 if (nSrc) _seenSources.add(nSrc);
 }
 list.push(item);
 return true;
 };
 const step = classLevelStep(profile);
 const scores = effectiveScores(profile, session);
 const traits = characterTraits(profile, session);
 const casting = castingStats(profile, session);
 const spentOf = key => Math.max(0, Number(session?.spent?.[key]) || 0);
 const effRageMax = effectiveRageStats(profile, session).rageMax;
 if (effRageMax && effRageMax < 99) {
 list.push({
 id: "rage",
 label: "Rage",
 value: Math.max(0, effRageMax - spentOf("rage")),
 max: effRageMax,
 resetOn: "long",
 source: { kind: "classFeature", name: "Rage", className: "Berserker", parent: { kind: "class", name: "Berserker" } }
 });
 }
 if (profile.leapMax && !((resolveResourceEffects(profile, session).pools || []).some(p => p.id === "fyrnock_leap"))) {
 list.push({
 id: "leap",
 label: "Fyrnock’s leap",
 value: Math.max(0, profile.leapMax - spentOf("leap")),
 max: profile.leapMax,
 resetOn: "long",
 source: { kind: "classOption", name: "Fyrnock's Instinct", parent: { kind: "class", name: "Berserker" } }
 });
 }
 const forcePoolSource = (casting.forceMax > 0 || casting.baseForceMax > 0 || casting.hasForce) ? _resolveCastingResourceSource(profile, session, "force") : null;
 const techPoolSource = (casting.techMax > 0 || casting.baseTechMax > 0 || casting.hasTech) ? _resolveCastingResourceSource(profile, session, "tech") : null;
 if (casting.forceMax > 0 || casting.baseForceMax > 0) {
 list.push({
 id: "forcePoints",
 label: "Force Points",
 value: casting.forceRemaining,
 max: casting.forceMax,
 resetOn: "long",
 source: forcePoolSource
 });
 }
 if (casting.techMax > 0 || casting.baseTechMax > 0) {
 list.push({
 id: "techPoints",
 label: "Tech Points",
 value: casting.techRemaining,
 max: casting.techMax,
 resetOn: "short",
 source: techPoolSource
 });
 }
 if (isStatblockProfile(profile)) {
 const sb = profile.statblock;
 const st = (session && typeof session.statblockState === "object" && session.statblockState) || {};
 if (sb.legendary && Array.isArray(sb.legendary.actions) && sb.legendary.actions.length) {
 const legMax = Math.max(1, Number(sb.legendary.count) || 3);
 const legUsed = Math.max(0, Math.min(legMax, Number(st.legendaryUsed) || 0));
 const sbParentSrc = sb.name ? { kind: "statblock", name: sb.name, section: "statblock", statblockId: sb.id || "", statblockName: sb.name || "" } : null;
 list.push({
 id: "statblock:legendary",
 label: "Legendary Actions",
 value: legMax - legUsed,
 max: legMax,
 resetOn: "turn",
 source: sbParentSrc
 });
 }
 const _addSbItems = (items, prefix) => {
 (items || []).forEach((it, idx) => {
 const key = statblockItemKey(prefix, it.name, idx);
 if (it.rechargeMin) {
 const spent = Boolean(st.rechargeSpent?.[key]);
 list.push({
 id: "statblock:rech:" + key,
 label: it.name,
 value: spent ? 0 : 1,
 max: 1,
 resetOn: "trigger",
 source: {
 kind: "statblock",
 name: it.name,
 section: prefix,
 statblockId: sb.id || "",
 statblockName: sb.name || "",
 ...(sb.name ? { parent: { kind: "statblock", name: sb.name, section: "statblock", statblockId: sb.id || "", statblockName: sb.name || "" } } : {})
 }
 });
 } else if (Array.isArray(it.effects) && it.effects.some(ef => ef && ef.type === "resourcePool" && ef.id)) {
 return;
 } else {
 const limMax = (Number.isInteger(it.usesPerDay) && it.usesPerDay > 0) ? it.usesPerDay
 : (Number.isInteger(it.uses) && it.uses > 0) ? it.uses
 : (it.cadence === "oncePerShortRest" || it.cadence === "oncePerLongRest") ? 1 : 0;
 if (limMax > 0) {
 const spent = Math.max(0, Math.min(limMax, Number(st.limitedSpent?.[key]) || 0));
 list.push({
 id: "statblock:lim:" + key,
 label: it.name,
 value: limMax - spent,
 max: limMax,
 resetOn: it.cadence === "oncePerShortRest" ? "short" : "long",
 source: {
 kind: "statblock",
 name: it.name,
 section: prefix,
 statblockId: sb.id || "",
 statblockName: sb.name || "",
 ...(sb.name ? { parent: { kind: "statblock", name: sb.name, section: "statblock", statblockId: sb.id || "", statblockName: sb.name || "" } } : {})
 }
 });
 }
 }
 });
 };
 const sortedActs = [...(sb.actions || []).filter(a => a.isMultiattack), ...(sb.actions || []).filter(a => !a.isMultiattack)];
 _addSbItems(sb.traits, "trait");
 _addSbItems(sortedActs, "act");
 _addSbItems(sb.bonusActions, "bonus");
 _addSbItems(sb.reactions, "react");
 const innateInfo = statblockInnateCastingUses(profile, session);
 for (const ip of innateInfo.pools) {
 list.push({
 id: ip.id,
 label: ip.name + " (" + ip.tierLabel + ")",
 value: ip.remaining,
 max: ip.max,
 resetOn: "long",
 powerType: String(ip.kind || "").toLowerCase(),
 source: {
 kind: "power",
 name: ip.name,
 ...(sb.name ? { parent: { kind: "statblock", name: sb.name, section: "statblock", statblockId: sb.id || "", statblockName: sb.name || "" } } : {})
 }
 });
 }
 }
 if (casting.hasForce) {
 list.push({
 id: "tempForce",
 label: "Temp Force Points",
 value: casting.tempForce,
 max: Math.max(10, casting.tempForce + 5),
 resetOn: "long",
 powerType: "force",
 source: forcePoolSource
 });
 }
 if (casting.hasTech) {
 list.push({
 id: "tempTech",
 label: "Temp Tech Points",
 value: casting.tempTech,
 max: Math.max(10, casting.tempTech + 5),
 resetOn: "long",
 powerType: "tech",
 source: techPoolSource
 });
 }
 const maxPowerLevel = Math.max(casting.maxForceLevel, casting.maxTechLevel);
 const hlcMin = highLevelCastingMinLevel(profile, session, casting);
 const _structuredCastSlotLevels = new Set(
 ((resolveResourceEffects(profile, session).pools || []))
 .map(p => Number(p?.castSlotLevel) || 0)
 .filter(n => n > 0)
 );
 if (hlcMin > 0 && maxPowerLevel >= hlcMin) {
 for (let lvl = hlcMin; lvl <= Math.min(9, maxPowerLevel); lvl++) {
 if (casting.forceUsesFocusPoints && !casting.techMax && _structuredCastSlotLevels.has(lvl)) continue;
 const key = "level" + lvl;
 const used = normalizeHighLevelSlotUsed(session?.highLevelCasting?.[key]);
 const hlcPowerType = (casting.maxForceLevel >= lvl && !(casting.maxTechLevel >= lvl))
 ? "force"
 : (casting.maxTechLevel >= lvl && !(casting.maxForceLevel >= lvl))
 ? "tech"
 : "";
 list.push({
 id: "hlc:" + key,
 label: lvl + "th-level slot",
 value: used ? 0 : 1,
 max: 1,
 resetOn: "long",
 ...(hlcPowerType ? { powerType: hlcPowerType } : {}),
 source: hlcPowerType === "tech" ? (techPoolSource || _resolveCastingResourceSource(profile, session, "tech")) : (forcePoolSource || techPoolSource || _resolveCastingResourceSource(profile, session, "force"))
 });
 }
 }
 const consularLvl = classLevelOf(profile, "Consular");
 if (consularLvl > 0) {
 list.push({
 id: "forceRecovery",
 label: "Force Recovery",
 value: Math.max(0, 1 - spentOf("forceRecovery")),
 max: 1,
 resetOn: "long",
 powerType: "force",
 restOnly: true,
 source: { kind: "classFeature", name: "Force Recovery", className: "Consular", parent: { kind: "class", name: "Consular" } }
 });
 if (consularLvl >= 2) {
 const shieldMax = 2 + [5, 9, 13, 17].filter(req => consularLvl >= req).length;
 list.push({
 id: "forceShield",
 label: "Force Shield",
 value: Math.max(0, shieldMax - spentOf("forceShield")),
 max: shieldMax,
 resetOn: "long",
 powerType: "force",
 source: { kind: "classFeature", name: "Force Shield", className: "Consular", parent: { kind: "class", name: "Consular" } }
 });
 }
 if (consularLvl >= 20 && session.signaturePower) {
 const sigRule = powerRule(session.signaturePower);
 if (sigRule && sigRule.type === "Force" && sigRule.level === 3) {
 list.push({
 id: "signaturePower",
 label: "Signature Power (" + sigRule.name + ")",
 value: Math.max(0, 1 - spentOf("signaturePower")),
 max: 1,
 resetOn: "short",
 powerType: "force",
 source: { kind: "power", name: sigRule.name, parent: { kind: "classFeature", name: "One with the Force", className: "Consular", parent: { kind: "class", name: "Consular" } } }
 });
 }
 }
 }
 if (traits.isGuardian) {
 const cfLvl = multiclassScaledLevel(profile, session, "Guardian", "Channel the Force");
 const cfMax = 2 + [5, 9, 13, 17].filter(req => cfLvl >= req).length;
 list.push({
 id: "channelForce",
 label: "Channel the Force",
 value: Math.max(0, cfMax - spentOf("channelForce")),
 max: cfMax,
 resetOn: "short",
 powerType: "force",
 source: { kind: "classFeature", name: "Channel the Force", className: "Guardian", parent: { kind: "class", name: "Guardian" } }
 });
 }
 const fighterLvl = classLevelOf(profile, "Fighter");
 if (fighterLvl > 0) {
 list.push({
 id: "secondWind",
 label: "Second Wind",
 value: Math.max(0, 1 - spentOf("secondWind")),
 max: 1,
 resetOn: "short",
 source: { kind: "classFeature", name: "Second Wind", className: "Fighter", parent: { kind: "class", name: "Fighter" } }
 });
 if (fighterLvl >= 2) {
 const surgeMax = fighterLvl >= 17 ? 2 : 1;
 list.push({
 id: "actionSurge",
 label: "Action Surge",
 value: Math.max(0, surgeMax - spentOf("actionSurge")),
 max: surgeMax,
 resetOn: "short",
 source: { kind: "classFeature", name: "Action Surge", className: "Fighter", parent: { kind: "class", name: "Fighter" } }
 });
 }
 if (fighterLvl >= 9) {
 const indMax = fighterLvl >= 17 ? 3 : fighterLvl >= 13 ? 2 : 1;
 list.push({
 id: "indomitable",
 label: "Indomitable",
 value: Math.max(0, indMax - spentOf("indomitable")),
 max: indMax,
 resetOn: "long",
 source: { kind: "classFeature", name: "Indomitable", className: "Fighter", parent: { kind: "class", name: "Fighter" } }
 });
 }
 }
 const scholarLvl = classLevelOf(profile, "Scholar");
 if (scholarLvl >= 2) {
 list.push({
 id: "sageAdvice",
 label: "Sage Advice",
 value: Math.max(0, 1 - spentOf("sageAdvice")),
 max: 1,
 resetOn: scholarLvl >= 13 ? "short" : "long",
 source: { kind: "classFeature", name: "Sage Advice", className: "Scholar", parent: { kind: "class", name: "Scholar" } }
 });
 }
 const sup = superiorityStats(profile, session);
 if (sup.qty > 0) {
 list.push({
 id: "superiority",
 label: "Superiority Dice" + (sup.size ? " · " + (sup.minRollThreshold > 0 ? formatDieWithMin(sup.size, sup.minRollThreshold) : sup.size) : ""),
 value: sup.remaining,
 max: sup.qty,
 resetOn: "short",
 source: _resolveSuperiorityResourceSource(profile, session)
 });
 }
 if (sup.freeD4Max > 0) {
 const chosenFreeD4 = session.combatOptionChoices?.["Superiority Mastery: Free d4 Maneuver"]?.[0] || "";
 const smSpent = session?.spent?.superiority_mastery_d4 !== undefined ? spentOf("superiority_mastery_d4") : spentOf("superiorityMasteryD4");
 list.push({
 id: "superiorityMasteryD4",
 label: chosenFreeD4 ? ("Superiority Mastery (d4 · " + chosenFreeD4 + ")") : "Superiority Mastery (d4)",
 value: Math.max(0, sup.freeD4Max - smSpent),
 max: sup.freeD4Max,
 resetOn: "long",
 source: { kind: "fightingMastery", name: "Superiority Mastery" }
 });
 }
 if (traits.isEngineer || step["Potent Aptitude"]) {
 const paLvl = traits.isEngineer ? multiclassScaledLevel(profile, session, "Engineer", "Potent Aptitude") : (profile.level || 1);
 const paStep = traits.isEngineer && paLvl > 0 ? (classRecord("Engineer")?.levelChanges?.[String(Math.min(20, paLvl))] || step) : step;
 const paMax = 2 + [5, 9, 13, 17].filter(req => paLvl >= req).length;
 const paCls = traits.isEngineer ? "Engineer" : (profile?.className || "Engineer");
 list.push({
 id: "potentAptitude",
 label: "Potent Aptitude (" + (paStep["Potent Aptitude"] || step["Potent Aptitude"] || "d4") + ")",
 value: Math.max(0, paMax - spentOf("potentAptitude")),
 max: paMax,
 resetOn: "short",
 source: { kind: "classFeature", name: "Potent Aptitude", className: paCls, parent: { kind: "class", name: paCls } }
 });
 }
 const operativeLvl = classLevelOf(profile, "Operative");
 if (operativeLvl >= 3) {
 list.push({
 id: "badFeeling",
 label: "Bad Feeling",
 value: Math.max(0, 1 - spentOf("badFeeling")),
 max: 1,
 resetOn: "long",
 source: { kind: "classFeature", name: "Bad Feeling", className: "Operative", parent: { kind: "class", name: "Operative" } }
 });
 }
 if (operativeLvl >= 20) {
 list.push({
 id: "strokeOfLuck",
 label: "Stroke of Luck",
 value: Math.max(0, 1 - spentOf("strokeOfLuck")),
 max: 1,
 resetOn: "short",
 source: { kind: "classFeature", name: "Stroke of Luck", className: "Operative", parent: { kind: "class", name: "Operative" } }
 });
 }
 if (scholarLvl >= 14) {
 const ccMax = scholarLvl >= 17 ? 6 : 5;
 const ccSpent = session?.spent?.calm_and_collected !== undefined ? spentOf("calm_and_collected") : spentOf("calmAndCollected");
 list.push({
 id: "calmAndCollected",
 label: "Calm and Collected",
 value: Math.max(0, ccMax - ccSpent),
 max: ccMax,
 resetOn: "long",
 source: { kind: "classFeature", name: "Calm and Collected", className: "Scholar", parent: { kind: "class", name: "Scholar" } }
 });
 }
 const focStats = focusStats(profile, session);
 if (focStats.focusMax > 0 || focStats.baseFocusMax > 0) {
 list.push({
 id: "focus",
 label: "Focus Points",
 value: focStats.focusRemaining,
 max: focStats.focusMax,
 baseMax: focStats.baseFocusMax,
 manualMax: focStats.manualFocusMax,
 tempMaxReduction: focStats.tempFocusMaxReduction,
 tempMaxReductions: focStats.tempFocusMaxReductions,
 maxBreakdown: focStats.focusMaxBreakdown,
 resetOn: "short",
 source: _resolveFocusResourceSource(profile, session)
 });
 }
 const sentinelResStep = classLevelStepFor(profile, "Sentinel");
 const idealMax = parseNumericStat(sentinelResStep["Ideal Manifests"]);
 if (traits.isSentinel && idealMax > 0) {
 list.push({
 id: "idealManifests",
 label: "Ideal Manifests",
 value: Math.max(0, idealMax - spentOf("idealManifests")),
 max: idealMax,
 resetOn: "long",
 source: { kind: "classFeature", name: "Sentinel Ideals", className: "Sentinel", parent: { kind: "class", name: "Sentinel" } }
 });
 }
 const seenFeatRes = new Set();
 for (const ft of (session?.feats || [])) {
 const rec = featRule(ft.name);
 const ca = rec?.combatAction;
 if (!ca?.uses) continue;
 if ((rec?.effects || []).filter(e => e.type === "resourcePool").length >= 2) continue;
 const featKey = normalizeName(rec.name);
 if (seenFeatRes.has(featKey)) continue;
 seenFeatRes.add(featKey);
 const key = "featAct:" + featKey;
 list.push({
 id: key,
 label: rec.name,
 value: Math.max(0, ca.uses - spentOf(key)),
 max: ca.uses,
 resetOn: ca.resetOn || "short",
 source: { kind: "feat", name: rec.name }
 });
 }
 const _gpFreeNormNames = new Set(
 resolveGrantedPowers(profile, session).all.filter(g => g.freeCasts > 0).map(g => normalizeName(g.name))
 );
 const archMech = archetypeMechanics(profile, session);
 const archRecForRes = archetypeRecord(session?.approach, profile?.className);
 const archLabel = archRecForRes?.name || session?.approach || "Archetype";
 const archPowerType = resolveResourcePowerType({ source: { kind: "archetype", name: archLabel, className: profile?.className || "" } }, profile, session, casting);
 for (const act of (archMech?.actions || [])) {
 if (act.minLevel && (profile?.level || 1) < act.minLevel) continue;
 const maxU = archetypeActionMaxUses(act, profile, session);
 if (maxU <= 0) continue;
 const actNorm = normalizeName(act.name + " " + (act.summary || ""));
 if ([..._gpFreeNormNames].some(pn => pn && actNorm.includes(pn))) continue;
 const key = "archAct:" + normalizeName(act.name);
 const actPt = String(act.powerType || archPowerType || "").toLowerCase();
 const archCls = archRecForRes?.className || profile?.className || "";
 const archFeatName = act.sourceFeature || act.name;
 const archActSource = (archetypeFeatureRule(archLabel, archCls, archFeatName))
 ? { kind: "archetypeFeature", name: archFeatName, archetypeName: archLabel, className: archCls, parent: { kind: "archetype", name: archLabel, className: archCls } }
 : { kind: "archetype", name: archLabel, className: archCls };
 list.push({
 id: key,
 label: act.resourceLabel || act.name,
 value: Math.max(0, maxU - spentOf(key)),
 max: maxU,
 resetOn: act.resetOn || "long",
 ...(actPt ? { powerType: actPt } : {}),
 source: archActSource
 });
 }
 for (const r of list) {
 _seenIds.add(r.id);
 const nLbl = normalizeName(r.label || "");
 const bLbl = _baseResKey(r.label || "");
 if (nLbl) _seenLabels.add(nLbl);
 if (bLbl) _seenBase.add(bLbl);
 }
 for (const eff of (session?.effects || [])) {
 if (eff && Number(eff.chargesMax) > 0) {
 const rawCh = String(eff.chargeLabel || "").trim();
 const isDupLabel = !rawCh || normalizeName(rawCh) === normalizeName(eff.name) || normalizeName(eff.name).includes(normalizeName(rawCh));
 const chLabel = isDupLabel ? "" : (" · " + rawCh);
 const effPw = powerRule(eff.name);
 const effPt = String(eff.powerType || effPw?.type || "").toLowerCase();
 const effSrc = (eff.source && typeof eff.source === "object" && (eff.source.name || eff.source.id))
 ? eff.source
 : (effPw ? { kind: "power", name: effPw.name } : { name: eff.name });
 registerResource({
 id: "effCharge:" + eff.id,
 label: eff.name + chLabel,
 value: clamp(Number(eff.charges) || 0, 0, Number(eff.chargesMax)),
 max: Number(eff.chargesMax),
 resetOn: "effect",
 effectId: eff.id,
 perTurnCharges: Boolean(eff.perTurnCharges),
 ...(effPt ? { powerType: effPt } : {}),
 source: effSrc
 }, eff.name);
 }
 }
 const hdNow = hitDiceState(profile, session);
 if (hdNow.isMultiDie) {
 for (const pool of hdNow.pools) {
 registerResource({
 id: "hitDice:" + pool.key,
 label: "Hit Dice · " + pool.key,
 value: pool.current,
 max: pool.max,
 resetOn: "long-half",
 isHitDiePool: true,
 restOnly: true,
 source: { kind: "sourcebook", id: "phb:8:adventuring:resting", name: "Hit Dice" }
 }, "hitDice:" + pool.key, { allowSameSource: true });
 }
 } else {
 registerResource({
 id: "hitDice",
 label: "Hit Dice · d" + (hdNow.pools[0]?.die || profile.hitDie || 8),
 value: hdNow.totalCurrent,
 max: hdNow.totalMax || profile.level,
 resetOn: "long-half",
 isHitDiePool: true,
 restOnly: true,
 source: { kind: "sourcebook", id: "phb:8:adventuring:resting", name: "Hit Dice" }
 });
 }
 for (const gp of resolveGrantedPowers(profile, session).all) {
 if (!(gp.freeCasts > 0)) continue;
 const gpId = "gpFree:" + normalizeName(gp.name);
 const gpParent = Array.isArray(gp.sources) && gp.sources.find(s => s && (s.name || s.id)) || null;
 registerResource({
 id: gpId,
 label: gp.name + " (Free Cast)",
 value: Math.max(0, gp.freeCasts - spentOf(gpId)),
 max: gp.freeCasts,
 resetOn: gp.recharge || "long",
 powerType: String(gp.powerType || "").toLowerCase(),
 source: { kind: "power", name: gp.name, ...(gpParent ? { parent: gpParent } : {}) }
 }, gp.sourceName || gp.name, { allowSameSource: true });
 }
 if (typeof resolveResourceEffects === "function") {
 const mergedPools = [];
 const stackableIds = new Set(["armor_charging"]);
 for (const pool of resolveResourceEffects(profile, session).pools) {
 const pid = pool.id || ("eff_" + normalizeName(pool.name || "pool"));
 const evaluatedMax = evaluateResourceMax(pool.max, profile, scores, casting, pool.min);
 const maxVal = Number.isFinite(evaluatedMax) ? evaluatedMax : 1;
 if (maxVal <= 0) continue;
 const existing = stackableIds.has(pid) ? mergedPools.find(mp => mp.pid === pid) : null;
 if (existing) {
 existing.maxVal += maxVal;
 } else {
 mergedPools.push({ pid, pool, maxVal });
 }
 }
 const restRollByPoolId = new Map();
 if (session?.restRollValues) {
 for (const spec of resolveRestTriggerChoices(profile, session, "")) {
 const rId = spec.restTrigger?.resourceId;
 const vals = rId ? session.restRollValues[spec.featureName] : null;
 if (rId && Array.isArray(vals) && vals.length) restRollByPoolId.set(rId, vals);
 }
 }
 for (const { pid, pool, maxVal } of mergedPools) {
 const baseLbl = pool.name || pool.source?.name || "Feature";
 const savedRolls = restRollByPoolId.get(pid);
 const rollSuffix = savedRolls ? ("Rolled: " + savedRolls.join(", ")) : "";
 const lbl = rollSuffix ? (baseLbl + " · " + rollSuffix) : baseLbl;
 const noteStr = [pool.rechargeNote || "", rollSuffix].filter(Boolean).join(" · ");
 const unitStr = typeof pool.unit === "string" ? pool.unit.trim() : "";
 const rr = pool.rechargeRate;
 const rec = Number(rr?.recoverAmount), hrs = Number(rr?.perUnusedHours);
 const normRate = rec > 0 && hrs > 0 && Number.isFinite(rec) && Number.isFinite(hrs) ? { recoverAmount: rec, perUnusedHours: hrs } : null;
 const restRestore = resolveResourcePoolRestRestore(pool);
 registerResource({
 id: pid,
 label: lbl,
 value: Math.max(0, maxVal - (session?.spent?.[pid] !== undefined ? spentOf(pid) : (pid === "power_surge" ? Math.max(0, maxVal - 1) : (pid === "armor_charging" || pool.recharge === "trigger" ? maxVal : 0)))),
 max: maxVal,
 note: noteStr,
 resetOn: pool.recharge || "long",
 powerType: resolveResourcePowerType(pool, profile, session, casting),
 ...(unitStr ? { unit: unitStr } : {}),
 ...(normRate ? { rechargeRate: normRate } : {}),
 ...(restRestore ? { restRestore } : {}),
 ...(pool.restOnly ? { restOnly: true } : {}),
 ...(pool.source ? { source: pool.source } : {})
 }, pool.source?.name || "", { allowSameSource: true });
 }
 }
 for (const r of list) {
 if (!r || !r.id) continue;
 if (r.id === "forcePoints") {
 r.baseMax = casting.baseForceMax;
 r.manualMax = casting.manualForceMax;
 r.tempMaxReduction = casting.tempForceMaxReduction || 0;
 r.tempMaxReductions = casting.tempForceMaxReductions || [];
 r.maxBreakdown = casting.forceMaxBreakdown || null;
 r.overridable = true;
 continue;
 }
 if (r.id === "techPoints") {
 r.baseMax = casting.baseTechMax;
 r.manualMax = casting.manualTechMax;
 r.tempMaxReduction = casting.tempTechMaxReduction || 0;
 r.tempMaxReductions = casting.tempTechMaxReductions || [];
 r.maxBreakdown = casting.techMaxBreakdown || null;
 r.overridable = true;
 continue;
 }
 if (r.id === "focus") {
 r.baseMax = focStats.baseFocusMax;
 r.manualMax = focStats.manualFocusMax;
 r.tempMaxReduction = focStats.tempFocusMaxReduction || 0;
 r.tempMaxReductions = focStats.tempFocusMaxReductions || [];
 r.maxBreakdown = focStats.focusMaxBreakdown || null;
 r.overridable = true;
 continue;
 }
 if (r.isHitDiePool) {
 r.baseMax = r.max;
 r.manualMax = 0;
 r.tempMaxReduction = hdNow.tempHitDiceMaxReduction || 0;
 r.tempMaxReductions = hdNow.tempHitDiceMaxReductions || [];
 r.overridable = false;
 continue;
 }
 if (r.id === "superiority") {
 r.baseMax = sup.baseQty;
 r.manualMax = sup.manualSuperiorityMax;
 r.overridable = true;
 continue;
 }
 const canOv = isOverridableResourcePool(r);
 r.overridable = canOv;
 if (canOv) {
 const baseMaxVal = Number(r.max) || 0;
 const delta = resourceMaxOverride(session, r.id);
 r.baseMax = baseMaxVal;
 r.manualMax = delta;
 if (delta !== 0) {
 const spent = Math.max(0, baseMaxVal - (Number(r.value) || 0));
 r.max = Math.max(1, baseMaxVal + delta);
 r.value = Math.max(0, r.max - spent);
 }
 } else {
 r.baseMax = r.max;
 r.manualMax = 0;
 }
 }
 return list;
}
function restOnlyResources(profile, session) {
 return characterResources(profile, session).filter(r => Boolean(r && r.restOnly));
}
const INVENTORY_RESOURCE_GROUPS = Object.freeze([
 Object.freeze({ id: "ammunition", label: "Ammunition" }),
 Object.freeze({ id: "consumables", label: "Consumables" }),
 Object.freeze({ id: "explosives", label: "Explosives" }),
 Object.freeze({ id: "chargedGear", label: "Charged & Expendable Gear" })
]);
const _INV_RES_GROUP_MAP = new Map(INVENTORY_RESOURCE_GROUPS.map(g => [g.id, g]));
const _AMMO_WR_KINDS = new Set(["standardAmmo", "specializedAmmo", "areaAmmo", "weaponEnhancement"]);
function itemHasUseRule(rule, item = null) {
 if (item && typeof item === "object") {
 if (item.itemUseRule && typeof item.itemUseRule === "object") return true;
 if (Array.isArray(item.effects) && item.effects.some(e => e?.type === "itemUseRule")) return true;
 }
 if (rule && typeof rule === "object" && Array.isArray(rule.effects) && rule.effects.some(e => e?.type === "itemUseRule")) return true;
 return false;
}
function classifyInventoryResource(rule, item = null) {
 if (!rule && !item) return null;
 const cat = String(rule?.category || "").trim();
 const wr = String(rule?.weaponRule?.kind || "").trim();
 const cr = String(rule?.consumableRule?.kind || "").trim();
 const eff = Array.isArray(rule?.effects) ? rule.effects : [];
 const spec = (rule && typeof consumableSpec === "function") ? consumableSpec(rule) : null;
 if (cat === "Explosive" || wr === "explosive") return "explosives";
 if (cat === "Ammunition" || _AMMO_WR_KINDS.has(wr)) return "ammunition";
 if ((cr && cr !== "traumakitEnhancement") || spec) return "consumables";
 const hasExpendableIu = cat !== "Weapon" && cat !== "Armor" && eff.some(e => e?.type === "itemUseRule" && Array.isArray(e.activities) && e.activities.some(a => a?.cost && (a.cost.consumeItem || Number(a.cost.charges) > 0 || a.cost.pool)));
 if (
 hasExpendableIu ||
 eff.some(e => e && ((e.type === "actionGrant" && e.consumesItem?.name?.trim()) || e.type === "resourcePool" || (cat !== "Weapon" && cat !== "Armor" && e.type === "rerollRule"))) ||
 Number(item?.chargesMax) > 0 || Number(rule?.chargesMax) > 0 || Number(rule?.maxUses) > 1
 ) return "chargedGear";
 return null;
}
function characterInventoryResources(profile, session) {
 const empty = { groups: [], items: [], totalItems: 0, totalUnits: 0 };
 if (!session || typeof session !== "object" || !Array.isArray(session.equipped) || !session.equipped.length) return empty;
 const normFn = normalizeName;
 const carried = [];
 const qtyByName = new Map();
 for (const item of session.equipped) {
 if (!item || typeof item !== "object" || item.stored) continue;
 const raw = item.quantity !== undefined ? item.quantity : item.qty;
 const quantity = (raw === undefined || raw === null || raw === "") ? 1 : Number(raw);
 const name = String(item.name || "").trim();
 if (!name || !Number.isFinite(quantity) || quantity <= 0) continue;
 carried.push({ item, name, quantity });
 const k = normFn(name);
 qtyByName.set(k, (qtyByName.get(k) || 0) + quantity);
 }
 if (!carried.length) return empty;
 const grouped = new Map(INVENTORY_RESOURCE_GROUPS.map(g => [g.id, []]));
 const items = [];
 let totalUnits = 0;
 for (const { item, name, quantity } of carried) {
 const rule = itemRule(name, item);
 const groupId = classifyInventoryResource(rule, item);
 if (!groupId) continue;
 const spec = (rule && typeof consumableSpec === "function") ? consumableSpec(rule) : null;
 const uses = (spec && typeof consumableUsesRemaining === "function") ? consumableUsesRemaining(item, spec) : null;
 const cMax = Number(item.chargesMax) > 0 ? Number(item.chargesMax) : (Number(rule?.chargesMax) > 0 ? Number(rule.chargesMax) : 0);
 const charges = cMax > 0 ? { current: Number.isFinite(Number(item.charges)) ? Math.max(0, Number(item.charges)) : cMax, max: cMax } : null;
 const fg = (Array.isArray(rule?.effects) ? rule.effects : []).find(e => e?.type === "actionGrant" && e.consumesItem?.name?.trim());
 const consumesItem = fg ? { name: fg.consumesItem.name.trim(), quantity: Math.max(1, Number(fg.consumesItem.quantity) || 1) } : null;
 const fuelAvailable = consumesItem ? (qtyByName.get(normFn(consumesItem.name)) || 0) : null;
 const itemId = item.id ? String(item.id) : "";
 const entry = {
 id: "inv:" + (itemId || normFn(name)), itemId, name, label: name, group: groupId,
 groupLabel: _INV_RES_GROUP_MAP.get(groupId)?.label || groupId, category: String(rule?.category || "").trim(),
 quantity, equipped: Boolean(item.equipped), uses, charges, consumesItem, fuelAvailable,
 hasItemUseRule: Boolean(!spec && itemHasUseRule(rule, item)), canUse: Boolean(spec || itemHasUseRule(rule, item)), useVerb: spec?.verb || (itemHasUseRule(rule, item) ? "Use" : ""), combatZone: spec?.combat ?? null, spec: spec || null,
 source: { kind: "equipment", name, ...(itemId ? { itemId } : {}) }
 };
 grouped.get(groupId).push(entry);
 items.push(entry);
 totalUnits += quantity;
 }
 const groups = [];
 for (const g of INVENTORY_RESOURCE_GROUPS) {
 const list = grouped.get(g.id);
 if (!list.length) continue;
 list.sort((a, b) => a.name.localeCompare(b.name));
 groups.push({ id: g.id, label: g.label, items: list, totalItems: list.length, totalUnits: list.reduce((s, it) => s + it.quantity, 0) });
 }
 return { groups, items, totalItems: items.length, totalUnits };
}
function textGrantsSkill(text, skillName) {
 if (!text) return false;
 const skillRx = new RegExp("\\b" + skillName.toLowerCase().replace(/ /g, "\\s+") + "\\b", "i");
 const sentences = String(text).split(/(?<=[.!?\n])\s+/);
 return sentences.some(sentence => /proficienc|expertise/i.test(sentence) && skillRx.test(sentence));
}
function skillProvenance(profile, session, skillName, rank) {
 if (!rank) return "";
 const grants = [];
 const bg = backgroundRecord(profile.background);
 const bgSw = profile?.creationProvenance?.backgroundSwaps || null;
 const skNorm = normalizeName(skillName);
 const isBgSwappedOut = bgSw?.skills && Object.keys(bgSw.skills).some(k => normalizeName(k) === skNorm);
 const isBgCustomOrSwappedIn = (Array.isArray(bgSw?.customSkills) && bgSw.customSkills.some(s => normalizeName(s) === skNorm)) ||
 (bgSw?.skills && Object.values(bgSw.skills).some(s => normalizeName(s) === skNorm));
 if (isBgCustomOrSwappedIn || (bg && !isBgSwappedOut && (bg.skills || []).some(s => normalizeName(s) === skNorm))) {
 grants.push((bg?.name || profile.background || "Custom Background") + " (background)");
 }
 const cls = classRecord(profile.className);
 if (cls) {
 const list = cls.skillChoicesList || [];
 if (list.some(s => normalizeName(s) === "any") || list.some(s => normalizeName(s) === normalizeName(skillName))) {
 grants.push(cls.name + " (class)");
 }
 }
 const sp = speciesRecord(profile.species);
 const spHasSkillEffect = Boolean(sp && (sp.effects || []).some(ef => ef?.type === "proficiency" && ef.kind === "skill" && normalizeName(ef.target) === normalizeName(skillName)));
 if (sp && (spHasSkillEffect || (sp.skills || []).some(s => normalizeName(s) === "any" || normalizeName(s) === normalizeName(skillName)))) {
 grants.push(sp.name + " (species)");
 }
 const arch = archetypeRecord(session?.approach, profile.className);
 if (arch && textGrantsSkill(arch.rules, skillName)) {
 grants.push(arch.name + " (archetype)");
 }
 const featGrants = [];
 for (const feat of session?.feats || []) {
 const rule = featRule(feat.name);
 if (rule?.mechanics?.skillGrant && normalizeName(rule.mechanics.skillGrant) === normalizeName(skillName)) {
 featGrants.push(feat.name + " (feat)");
 }
 }
 if (rank === 2) {
 if (grants.length && featGrants.length) {
 return grants.join(" or ") + " + " + featGrants.join(", ") + " → Expertise";
 }
 const all = [...grants, ...featGrants];
 return all.length ? all.join(" + ") + " (Expertise)" : "Custom / manual Expertise";
 }
 const all = [...grants, ...featGrants];
 return all.length ? all.join(" or ") : "Custom / manual proficiency";
}
function skillProvenanceSources(profile, session, skillName, rank) {
 if (!rank) return [];
 const items = [];
 const bg = backgroundRecord(profile?.background);
 const bgSw = profile?.creationProvenance?.backgroundSwaps || null;
 const skNorm = normalizeName(skillName);
 const isBgSwappedOut = bgSw?.skills && Object.keys(bgSw.skills).some(k => normalizeName(k) === skNorm);
 const isBgCustomOrSwappedIn = (Array.isArray(bgSw?.customSkills) && bgSw.customSkills.some(s => normalizeName(s) === skNorm)) ||
 (bgSw?.skills && Object.values(bgSw.skills).some(s => normalizeName(s) === skNorm));
 if (isBgCustomOrSwappedIn || (bg && !isBgSwappedOut && (bg.skills || []).some(s => normalizeName(s) === skNorm))) {
 const bgLabelName = bg?.name || profile?.background || "Custom Background";
 items.push({ label: bgLabelName + " (Background)", source: { kind: "background", name: bgLabelName } });
 }
 const cls = classRecord(profile?.className);
 if (cls) {
 const list = cls.skillChoicesList || [];
 if (list.some(s => normalizeName(s) === "any") || list.some(s => normalizeName(s) === normalizeName(skillName))) {
 items.push({ label: cls.name + " (Class)", source: { kind: "class", name: cls.name } });
 }
 }
 const sp = speciesRecord(profile?.species);
 const spHasSkillEffect = Boolean(sp && (sp.effects || []).some(ef => ef?.type === "proficiency" && ef.kind === "skill" && normalizeName(ef.target) === normalizeName(skillName)));
 if (sp && (spHasSkillEffect || (sp.skills || []).some(s => normalizeName(s) === "any" || normalizeName(s) === normalizeName(skillName)))) {
 items.push({ label: sp.name + " (Species)", source: { kind: "species", name: sp.name } });
 }
 const arch = archetypeRecord(session?.approach, profile?.className);
 if (arch && textGrantsSkill(arch.rules, skillName)) {
 items.push({ label: arch.name + " (Archetype)", source: { kind: "archetype", name: arch.name, className: profile?.className || "" } });
 }
 for (const feat of session?.feats || []) {
 const rule = featRule(feat.name);
 const hasSkillEffect = (rule?.effects || []).some(ef => ef.type === "proficiency" && ef.kind === "skill" && (normalizeName(ef.target) === normalizeName(skillName) || normalizeName(ef.target) === "$choice" && normalizeName(feat.choice) === normalizeName(skillName)));
 if (hasSkillEffect || (rule?.mechanics?.skillGrant && normalizeName(rule.mechanics.skillGrant) === normalizeName(skillName))) {
 items.push({ label: (rule?.name || feat.name) + " (Feat)", source: { kind: "feat", name: rule?.name || feat.name } });
 }
 }
 return items;
}
function _resolveGlobalRuleToggle(key, profile = null, session = null) {
 if (session && typeof session === "object" && typeof session[key] === "boolean") return session[key];
 if (profile && typeof profile === "object" && typeof profile[key] === "boolean") return profile[key];
 return Boolean(getGlobalRules()?.[key]);
 return Boolean(typeof app === "object" && app?.globalRules?.[key]);
}
function isPrerequisitesDisabled(profile = null, session = null) { return _resolveGlobalRuleToggle("ignorePrerequisites", profile, session); }
function isHandLimitsBypassed(profile = null, session = null) { return _resolveGlobalRuleToggle("ignoreHandLimits", profile, session); }
function checkClassOptionPrerequisite(profile, session, opt) {
 if (isPrerequisitesDisabled(profile, session)) return { met: true, reason: "", bypassed: true };
 const raw = String(opt?.prerequisite || "").trim();
 const minLvl = Number.isFinite(Number(opt?.minLevel)) && Number(opt.minLevel) > 0 ? Number(opt.minLevel) : 0;
 const reasons = [];
 const levelMatch = raw.match(/(\d+)(?:st|nd|rd|th)\s+level/i);
 const reqLvl = minLvl || (levelMatch ? Number(levelMatch[1]) : 0);
 const optOwnerLvl = (opt?.className && classLevelOf(profile, opt.className) > 0)
 ? classLevelOf(profile, opt.className)
 : (profile?.level || 1);
 if (reqLvl > 0 && optOwnerLvl < reqLvl) {
 reasons.push("Requires Level " + reqLvl);
 }
 const archList = (Array.isArray(opt?.archetypes) && opt.archetypes.length)
 ? opt.archetypes
 : (opt?.archetype ? [opt.archetype] : []);
 if (archList.length) {
 const clsList = characterClasses(profile, session);
 const ownerEntry = opt.className ? clsList.find(c => normalizeName(c.name) === normalizeName(opt.className)) : null;
 const activeArch = normalizeName(ownerEntry?.archetype || (ownerEntry?.isStarting !== false ? (session?.approach || profile?.approach || profile?.archetype || "") : ""));
 if (!activeArch || !archList.some(a => normalizeName(a) === activeArch)) {
 reasons.push("Requires " + archList.join(" or "));
 }
 }
 if (raw) {
 const parts = raw.split(",").map(p => p.trim()).filter(Boolean);
 for (const part of parts) {
 if (/^\d+(?:st|nd|rd|th)\s+level$/i.test(part)) continue;
 const owned = (session?.classOptions || []).some(n => normalizeName(n) === normalizeName(part));
 if (!owned) reasons.push("Requires " + part);
 }
 }
 const grantsForce = Boolean(
 opt?.choiceSpec?.kind === "forcePowers" ||
 (opt?.effects || []).some(e => e.type === "grantPower" && normalizeName(e.powerType) === "force")
 );
 const grantsTech = Boolean(
 opt?.choiceSpec?.kind === "techPowerLevel1" ||
 opt?.choiceSpec?.kind === "techPowers" ||
 (opt?.effects || []).some(e => e.type === "grantPower" && normalizeName(e.powerType) === "tech")
 );
 if (grantsForce || grantsTech) {
 const castEff = resolveCastingEffects(profile, session);
 const permForceIns = (castEff.restrictions || []).find(r => r.kind === "forceInsensitive");
 const permTechIns = (castEff.restrictions || []).find(r => r.kind === "techInsensitive");
 if (grantsForce && permForceIns) {
 reasons.push("Blocked by " + (permForceIns.source || "Force-Insensitive") + " (Force-Insensitive)");
 }
 if (grantsTech && permTechIns) {
 reasons.push("Blocked by " + (permTechIns.source || "Tech-Insensitive") + " (Tech-Insensitive)");
 }
 }
 return {met: reasons.length === 0, reason: reasons.join(" · ")};
}
function findDependentPowers(profile, session, powerName, opts = {}) {
 const targetKey = normalizeName(powerName);
 if (!targetKey || isPrerequisitesDisabled(profile, session)) return [];
 const list = Array.isArray(opts?.knownPowers)
 ? opts.knownPowers
 : (activePowerNames(profile, session));
 const deps = [];
 const seen = new Set();
 for (const nm of list) {
 const k = normalizeName(nm);
 if (!k || k === targetKey || seen.has(k)) continue;
 const rule = powerRule(nm);
 if (rule?.prerequisite && normalizeName(rule.prerequisite) === targetKey) {
 seen.add(k);
 deps.push(rule.name);
 }
 }
 return deps;
}
function findDependentManeuvers(profile, session, maneuverName, opts = {}) {
 const targetKey = normalizeName(maneuverName);
 if (!targetKey || isPrerequisitesDisabled(profile, session)) return [];
 const list = Array.isArray(opts?.knownManeuvers)
 ? opts.knownManeuvers
 : (Array.isArray(session?.maneuvers) ? session.maneuvers : []);
 const catalog = typeof SW5E_MANEUVERS !== "undefined" && Array.isArray(SW5E_MANEUVERS) ? SW5E_MANEUVERS : [];
 const deps = [];
 const seen = new Set();
 for (const nm of list) {
 const k = normalizeName(nm);
 if (!k || k === targetKey || seen.has(k)) continue;
 const entry = catalog.find(m => normalizeName(m.name) === k);
 const raw = String(entry?.prerequisite || "").trim();
 if (!raw || !/\bmaneuver$/i.test(raw)) continue;
 let reqName = raw.replace(/\s+maneuver$/i, "").trim();
 if (normalizeName(reqName) === k) reqName = reqName.replace(/\s*\((?:Improved|Greater)\)$/i, "").trim();
 if (normalizeName(reqName) === targetKey) {
 seen.add(k);
 deps.push(entry.name);
 }
 }
 return deps;
}
function findDependentClassOptions(profile, session, optName, opts = {}) {
 const targetKey = normalizeName(optName);
 if (!targetKey || isPrerequisitesDisabled(profile, session)) return [];
 const list = Array.isArray(opts?.knownOptions)
 ? opts.knownOptions
 : (Array.isArray(session?.classOptions) ? session.classOptions : []);
 const deps = [];
 const seen = new Set();
 for (const nm of list) {
 const k = normalizeName(nm);
 if (!k || k === targetKey || seen.has(k)) continue;
 const rule = classOptionRule(nm);
 const raw = String(rule?.prerequisite || "").trim();
 if (!raw) continue;
 const parts = raw.split(",").map(p => p.trim()).filter(Boolean);
 if (parts.some(p => normalizeName(p) === targetKey)) {
 seen.add(k);
 deps.push(rule.name);
 }
 }
 return deps;
}
function checkPowerPrerequisite(profile, session, power) {
 if (!power) return { met: true, reason: "" };
 if (isPrerequisitesDisabled(profile, session)) return { met: true, reason: "", bypassed: true };
 const reasons = [];
 const casting = profile ? castingStats(profile, session) : null;
 if (power.type === "Force" && casting?.forceUniversalOnly && normalizeName(power.alignment) !== "universal") {
 reasons.push("Requires Universal Force power");
 }
 if (power.level > 0 && casting) {
 const maxLvl = power.type === "Tech" ? casting.maxTechLevel : casting.maxForceLevel;
 if (maxLvl > 0 && power.level > maxLvl) {
 reasons.push("Requires Level " + power.level + " " + power.type.toLowerCase() + "casting");
 }
 }
 const raw = String(power?.prerequisite || "").trim();
 if (raw) {
 const known = new Set(activePowerNames(profile, session).map(normalizeName));
 if (!known.has(normalizeName(raw))) {
 reasons.push("Requires " + raw);
 }
 }
 return {met: reasons.length === 0, reason: reasons.join(" · ")};
}
function checkCombatOptionPrerequisite(profile, session, def, entry) {
 const raw = String(entry?.prerequisite || "").trim();
 if (!raw) return {met: true, reason: ""};
 if (isPrerequisitesDisabled(profile, session)) return { met: true, reason: "", bypassed: true };
 profile = profile || { baseScores: {}, scores: {} };
 const reasons = [];
 const casting = castingStats(profile, session);
 const training = effectiveTraining(profile, session);
 const profMatch = raw.match(/^Proficiency (?:in|with) (.+)$/i);
 if (profMatch) {
 const skillName = profMatch[1].trim();
 const matchedSkill = Object.keys(skills).find(s => normalizeName(s) === normalizeName(skillName));
 if (matchedSkill && !(training[matchedSkill] >= 1)) {
 reasons.push("Requires proficiency in " + matchedSkill);
 }
 } else if (/^The ability to cast force powers$/i.test(raw)) {
 const lightStrat = (resolveDefenseEffects(profile, session).combatTraits || []).some(ct => ct.kind === "unlocksLightsaberForms");
 const isForceInsensitive = Boolean((casting.castingRestrictions || []).some(r => r.kind === "forceInsensitive"));
 if ((!casting.hasForce || isForceInsensitive) && !(lightStrat && /formfighting/i.test(entry?.name || ""))) {
 reasons.push(isForceInsensitive ? "Blocked by Force-Insensitive" : "Requires forcecasting");
 }
 } else if (/^The ability to cast tech powers$/i.test(raw)) {
 const isTechInsensitive = Boolean((casting.castingRestrictions || []).some(r => r.kind === "techInsensitive"));
 if (!casting.hasTech || isTechInsensitive) reasons.push(isTechInsensitive ? "Blocked by Tech-Impaired" : "Requires techcasting");
 } else if (/\bmaneuver$/i.test(raw)) {
 let reqName = raw.replace(/\s+maneuver$/i, "").trim();
 if (normalizeName(reqName) === normalizeName(entry?.name)) {
 reqName = reqName.replace(/\s*\((?:Improved|Greater)\)$/i, "").trim();
 }
 const hasManeuver = (session?.maneuvers || []).some(m => normalizeName(m) === normalizeName(reqName));
 if (!hasManeuver) reasons.push("Requires " + reqName);
 } else if (/^Companion$/i.test(raw)) {
 const hasComp = (resolveCombatEffects(profile, session).companionGrants.length > 0)
 || (Array.isArray(session?.companions) && session.companions.length > 0);
 if (!hasComp) reasons.push("Requires a Companion");
 }
 return {met: reasons.length === 0, reason: reasons.join(" · ")};
}
function evaluateFeatPrerequisite(feat, ctx = null) {
 const _bypassPrereq = ctx?.ignorePrerequisites === true
 || (ctx?.ignorePrerequisites !== false && isPrerequisitesDisabled(ctx?.profile || null, ctx?.session || null));
 if (_bypassPrereq) return { met: true, reason: "", bypassed: true };
 const raw = String(feat?.prerequisite || "").trim();
 const reasons = Array.isArray(ctx?.extraReasons) ? ctx.extraReasons.filter(Boolean) : [];
 const grantsForce = Boolean(
 feat?.mechanics?.unlocksForce ||
 feat?.choiceSpec?.kind === "forcePowers" ||
 (feat?.effects || []).some(e => e?.type === "grantPower" && e.powerType === "force")
 );
 const grantsTech = Boolean(
 feat?.mechanics?.unlocksTech ||
 feat?.choiceSpec?.kind === "techPowers" ||
 (feat?.effects || []).some(e => e?.type === "grantPower" && e.powerType === "tech")
 );
 if (!raw && reasons.length === 0 && !grantsForce && !grantsTech && feat?.requiresTargetKind !== "cybernetics") {
 return { met: true, reason: "" };
 }
 const level = Math.max(1, Number(ctx?.level) || 1);
 const scores = (ctx && ctx.scores && typeof ctx.scores === "object") ? ctx.scores : {};
 const size = String(ctx?.size || "Medium").trim() || "Medium";
 const hasSpecies = ctx?.hasSpecies !== undefined ? Boolean(ctx.hasSpecies) : true;
 const creatureType = String(ctx?.creatureType || "").trim();
 const hasCreatureType = Boolean(creatureType);
 const isDroid = Boolean(ctx?.isDroid) || (hasCreatureType && /\bdroids?\b/i.test(creatureType));
 const isDroidSpecies = (ctx?.isDroidSpecies !== undefined ? Boolean(ctx.isDroidSpecies) : isDroid) || (hasCreatureType && /\bdroids?\b/i.test(creatureType));
 const isHumanoidType = hasCreatureType ? (/\bhumanoids?\b/i.test(creatureType) && !isDroid) : (hasSpecies && !isDroidSpecies);
 const isBeastOrHumanoidType = hasCreatureType ? (/\b(beasts?|humanoids?)\b/i.test(creatureType) && !isDroid) : (hasSpecies && !isDroidSpecies);
 const noCybernetics = Boolean(ctx?.noCybernetics);
 const noCyberneticsSource = String(ctx?.noCyberneticsSource || "trait").trim() || "trait";
 const isForceInsensitive = Boolean(ctx?.isForceInsensitive);
 const hasPermForceInsensitive = Boolean(ctx?.hasPermForceInsensitive);
 const permForceSource = String(ctx?.permForceSource || "").trim();
 const isTechInsensitive = Boolean(ctx?.isTechInsensitive);
 const hasPermTechInsensitive = Boolean(ctx?.hasPermTechInsensitive);
 const permTechSource = String(ctx?.permTechSource || "").trim();
 const hasForce = Boolean(ctx?.hasForce);
 const hasTech = Boolean(ctx?.hasTech);
 const maxForceLevel = Number(ctx?.maxForceLevel) || 0;
 const maxTechLevel = Number(ctx?.maxTechLevel) || 0;
 const hasFeatFn = typeof ctx?.hasFeatFn === "function" ? ctx.hasFeatFn : (() => false);
 const sep = typeof ctx?.reasonSeparator === "string" ? ctx.reasonSeparator : " · ";
 if (raw) {
 const segments = raw.split(";").map(s => s.trim()).filter(Boolean);
 for (const seg of segments) {
 const orAbMatch = seg.match(/^((?:Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)(?:,\s*(?:Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma))*(?:,?\s+or\s+(?:Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)))\s+(\d+)$/i);
 if (orAbMatch) {
 const reqScore = Number(orAbMatch[2]);
 const abNames = orAbMatch[1].match(/Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma/gi) || [];
 const ok = abNames.some(ab => {
 const canonical = abilities.find(a => a.toLowerCase() === ab.toLowerCase());
 const val = canonical ? Number(scores[canonical]) : NaN;
 return canonical && Number.isFinite(val) && val >= reqScore;
 });
 if (!ok) reasons.push("Requires " + seg);
 continue;
 }
 for (const part of seg.split(",").map(p => p.trim()).filter(Boolean)) {
 const lvlM = part.match(/^(\d+)(?:st|nd|rd|th)\s+level$/i);
 if (lvlM) {
 const reqLvl = Number(lvlM[1]);
 if (level < reqLvl) reasons.push("Requires Level " + reqLvl);
 continue;
 }
 const abM = part.match(/^(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)\s+(\d+)$/i);
 if (abM) {
 const canonical = abilities.find(a => a.toLowerCase() === abM[1].toLowerCase());
 const reqScore = Number(abM[2]);
 const val = canonical ? Number(scores[canonical]) : NaN;
 if (!canonical || !Number.isFinite(val) || val < reqScore) {
 reasons.push("Requires " + (canonical || abM[1]) + " " + reqScore);
 }
 continue;
 }
 const sizeM = part.match(/^size\s+(Tiny|Small|Medium|Large|Huge)$/i);
 if (sizeM) {
 if ((!hasSpecies && !hasCreatureType) || size.toLowerCase() !== sizeM[1].toLowerCase()) {
 reasons.push("Requires size " + sizeM[1]);
 }
 continue;
 }
 if (/^Type droid$/i.test(part)) {
 if ((!hasSpecies && !hasCreatureType) || !isDroid) reasons.push("Requires droid species");
 continue;
 }
 if (/^Type humanoid$/i.test(part)) {
 if (hasCreatureType ? !isHumanoidType : (hasSpecies && isDroidSpecies)) reasons.push("Requires humanoid species");
 continue;
 }
 if (/^Type beast or humanoid$/i.test(part)) {
 if (hasCreatureType ? !isBeastOrHumanoidType : (hasSpecies && isDroidSpecies)) reasons.push("Requires beast or humanoid species");
 continue;
 }
 const castLvlM = part.match(/^The ability to cast (\d+)(?:st|nd|rd|th)-level (force|tech) powers$/i);
 if (castLvlM) {
 const reqLvl = Number(castLvlM[1]);
 const kind = castLvlM[2].toLowerCase();
 if (kind === "force" && isForceInsensitive) reasons.push("Blocked by Force-Insensitive");
 else if (kind === "tech" && isTechInsensitive) reasons.push("Blocked by Tech-Insensitive");
 else {
 const maxLvl = kind === "tech" ? maxTechLevel : maxForceLevel;
 if (maxLvl < reqLvl) reasons.push("Requires Level " + reqLvl + " " + kind + "casting");
 }
 continue;
 }
 if (/^the ability to cast force or tech powers$/i.test(part)) {
 const okForce = hasForce && !isForceInsensitive;
 const okTech = hasTech && !isTechInsensitive;
 if (!okForce && !okTech) reasons.push("Requires forcecasting or techcasting");
 continue;
 }
 if (/^The ability to cast force powers$/i.test(part)) {
 if (isForceInsensitive) reasons.push("Blocked by Force-Insensitive");
 else if (!hasForce) reasons.push("Requires forcecasting");
 continue;
 }
 if (/^The ability to cast tech powers$/i.test(part)) {
 if (isTechInsensitive) reasons.push("Blocked by Tech-Insensitive");
 else if (!hasTech) reasons.push("Requires techcasting");
 continue;
 }
 const featM = part.match(/^(.+)\s+feat$/i);
 if (featM) {
 const reqName = featM[1].trim();
 if (!hasFeatFn(reqName)) reasons.push("Requires " + reqName + " feat");
 continue;
 }
 }
 }
 }
 if (grantsForce && hasPermForceInsensitive && !reasons.some(r => /Force-Insensitive/i.test(r))) {
 reasons.push(permForceSource ? ("Blocked by " + permForceSource + " (Force-Insensitive)") : "Blocked by Force-Insensitive");
 }
 if (grantsTech && hasPermTechInsensitive && !reasons.some(r => /Tech-Insensitive/i.test(r))) {
 reasons.push(permTechSource ? ("Blocked by " + permTechSource + " (Tech-Insensitive)") : "Blocked by Tech-Insensitive");
 }
 if (feat?.requiresTargetKind === "cybernetics" && noCybernetics) {
 reasons.push("Blocked by " + noCyberneticsSource + " (not a valid target for cybernetic augmentations)");
 }
 return { met: reasons.length === 0, reason: reasons.join(sep) };
}
function checkFeatPrerequisite(profile, session, feat) {
 if (!feat || typeof feat !== "object") return { met: true, reason: "" };
 if (isPrerequisitesDisabled(profile, session)) return { met: true, reason: "", bypassed: true };
 const scores = effectiveScores(profile, session);
 const featGrantsCasting = Boolean(
 feat?.mechanics?.unlocksForce ||
 feat?.mechanics?.unlocksTech ||
 feat?.choiceSpec?.kind === "forcePowers" ||
 feat?.choiceSpec?.kind === "techPowers" ||
 (feat?.effects || []).some(e => e?.type === "grantPower" && (e.powerType === "force" || e.powerType === "tech"))
 );
 const featNorm = feat?.name ? normalizeName(feat.name) : "";
 const castingSession = (featGrantsCasting && featNorm && Array.isArray(session?.feats) && session.feats.some(f => normalizeName(typeof f === "string" ? f : f?.name) === featNorm))
 ? { ...session, feats: session.feats.filter(f => normalizeName(typeof f === "string" ? f : f?.name) !== featNorm) }
 : session;
 const casting = castingStats(profile, castingSession);
 const sp = speciesRecord(profile?.species);
 const defEff = resolveDefenseEffects(profile, session);
 const castEff = resolveCastingEffects(profile, session);
 const isDroidSpecies = Boolean((sp?.effects || []).some(e => e.type === "biologyRule" && e.kind === "droid"));
 const isDroid = isDroidSpecies || (defEff.biologyRules || []).some(b => b.kind === "droid");
 const noCyberneticsTrait = (defEff.combatTraits || []).find(ct => ct.kind === "noCybernetics") || null;
 const isForceInsensitive = (castEff.restrictions || []).some(r => r.kind === "forceInsensitive");
 const permForceRec = (castEff.restrictions || []).find(r => r.kind === "forceInsensitive" && r.permanent) || null;
 const isTechInsensitive = (castEff.restrictions || []).some(r => r.kind === "techInsensitive");
 const permTechRec = (castEff.restrictions || []).find(r => r.kind === "techInsensitive" && r.permanent) || null;
 const sbCreatureType = profile?.isStatblock ? String(profile?.statblock?.creatureType || profile?.statblock?.type || "").trim() : "";
 return evaluateFeatPrerequisite(feat, {
 level: profile?.level || 1,
 scores,
 size: effectiveCharacterSize(profile, session),
 hasSpecies: !profile?.isStatblock,
 creatureType: sbCreatureType,
 isDroid,
 isDroidSpecies,
 noCybernetics: Boolean(noCyberneticsTrait),
 noCyberneticsSource: noCyberneticsTrait?.source || "trait",
 isForceInsensitive,
 hasPermForceInsensitive: Boolean(permForceRec),
 permForceSource: permForceRec?.source || "Force-Insensitive",
 isTechInsensitive,
 hasPermTechInsensitive: Boolean(permTechRec),
 permTechSource: permTechRec?.source || "Tech-Insensitive",
 hasForce: Boolean(casting?.hasForce),
 hasTech: Boolean(casting?.hasTech),
 maxForceLevel: Number(casting?.maxForceLevel) || 0,
 maxTechLevel: Number(casting?.maxTechLevel) || 0,
 hasFeatFn: reqName => hasFeat(session, reqName),
 profile,
 session,
 ignorePrerequisites: false,
 reasonSeparator: " · "
 });
}
function attunementStats(profile, session = null) {
 const eff = resolveAttunementEffects(profile, session);
 const base = 3;
 return {
 max: Math.max(0, base + (eff.slotDelta || 0)),
 modSlotDelta: eff.modSlotDelta || 0,
 sources: eff.sources || []
 };
}
function classLevelOf(profile, targetClass) {
 const classes = Array.isArray(profile?.classes) && profile.classes.length
 ? profile.classes
 : [{ name: profile?.className || "", levels: profile?.level || 1 }];
 const targetNorm = normalizeName(targetClass);
 return classes.filter(c => normalizeName(c.name) === targetNorm).reduce((s, c) => s + Number(c.levels || c.level || 0), 0);
}
function exhaustionReductionBonus(profile, session) {
 if (!profile) return 0;
 const defEff = resolveDefenseEffects(profile, session);
 return (defEff?.biologyRules || [])
 .filter(br => br.kind === "restMod" && Number.isFinite(Number(br.extraExhaustionReduction)) && Number(br.extraExhaustionReduction) > 0)
 .reduce((sum, br) => sum + Number(br.extraExhaustionReduction), 0);
}
const SW5E_WEALTH_BY_LEVEL = Object.freeze({
 1: 0,
 2: 1000,
 3: 2500,
 4: 5000,
 5: 10000,
 6: 20000,
 7: 35000,
 8: 50000,
 9: 75000,
 10: 125000,
 11: 175000,
 12: 250000,
 13: 350000,
 14: 500000,
 15: 750000,
 16: 1250000,
 17: 2500000,
 18: 5000000,
 19: 7500000,
 20: 10000000
});
/**
 * PHB Chapter 5 "Wealth by Level" baseline target in credits.
 * Level 1 returns 0 (uses class starting wealth variant); Levels 2-20 return table values;
 * non-finite/invalid/<=1 return 0; levels >20 clamp to Level 20 (10,000,000 cr).
 */
function phbWealthByLevel(level) {
 const n = Math.floor(Number(level));
 if (!Number.isFinite(n) || n <= 1) return 0;
 return SW5E_WEALTH_BY_LEVEL[Math.min(20, n)] || 0;
}
/**
 * Pure bonus starting credits from active biologyRule.startingCreditsPerLevelProf effects.
 * Formula: level * prof * sum(startingCreditsPerLevelProf). Works for full profiles and
 * lightweight { species, level } drafts without hardcoded species names.
 */
function startingCreditsPerLevelProfBonus(profile, session = null) {
 if (!profile || typeof profile !== "object") return 0;
 const lvlRaw = Math.floor(Number(profile.level));
 const level = Number.isFinite(lvlRaw) && lvlRaw >= 1 ? Math.min(20, lvlRaw) : 1;
 const profRaw = Math.floor(Number(profile.proficiency));
 const prof = Number.isFinite(profRaw) && profRaw >= 2 ? profRaw : (Math.floor((level - 1) / 4) + 2);
 const defEff = resolveDefenseEffects(profile, session);
 const perLevelProf = (defEff?.biologyRules || [])
 .filter(br => Number.isFinite(Number(br.startingCreditsPerLevelProf)) && Number(br.startingCreditsPerLevelProf) > 0)
 .reduce((sum, br) => sum + Number(br.startingCreditsPerLevelProf), 0);
 return perLevelProf > 0 ? level * prof * perLevelProf : 0;
}
function effectiveRageStats(profile, session) {
 const isBerserker = normalizeName(profile?.className) === "berserker" || classLevelOf(profile, "Berserker") > 0;
 if (!isBerserker) return { rageMax: profile?.rageMax || 0, rageDamage: profile?.rageDamage || 0 };
 const rLvl = multiclassScaledLevel(profile, session, "Berserker", "Rages");
 const dLvl = multiclassScaledLevel(profile, session, "Berserker", "Rage Damage");
 const bCls = classRecord("Berserker");
 const rStep = bCls?.levelChanges?.[String(Math.min(20, Math.max(1, rLvl)))] || {};
 const dStep = bCls?.levelChanges?.[String(Math.min(20, Math.max(1, dLvl)))] || {};
 const rageRaw = rStep["Rages"];
 const computedMax = rageRaw !== undefined
 ? (String(rageRaw).toLowerCase() === "unlimited" ? 99 : parseNumericStat(rageRaw))
 : (profile?.rageMax || 0);
 const computedDmg = dStep["Rage Damage"] !== undefined
 ? parseNumericStat(dStep["Rage Damage"])
 : (profile?.rageDamage || 0);
  return {
  rageMax: computedMax || profile?.rageMax || 0,
  rageDamage: computedDmg || profile?.rageDamage || 0
  };
 }
function resolveRageDamageSynergies(profile, session = null, opts = null) {
 const o = opts && typeof opts === "object" ? opts : {};
 const rawRage = session?.rage || null;
 const isRaging = Boolean(rawRage);
 const evalRaging = o.assumeRaging ? true : isRaging;
 const evalSession = (o.assumeRaging && !isRaging)
  ? { ...(session || {}), rage: { active: true } }
  : session;
 const isSplashRage = Boolean(rawRage?.source === "Splashclass");
 const baseRageStats = effectiveRageStats(profile, session);
 const rageDamage = isSplashRage ? 2 : (Number(baseRageStats?.rageDamage) || 0);
 const rageMax = Number(baseRageStats?.rageMax) || 0;

 const combatEff = o.combatEffects && !o.assumeRaging
  ? o.combatEffects
  : (profile ? resolveCombatEffects(profile, evalSession) : null);
 const weaponRules = Array.isArray(combatEff?.weaponRules) ? combatEff.weaponRules : [];
 const attackDamageMods = Array.isArray(combatEff?.attackDamageMods) ? combatEff.attackDamageMods : [];

 const hasFocusedRage = weaponRules.some(wr => wr && wr.kind === "focusedRage");
 const hasRangedStrRage = weaponRules.some(wr => wr && wr.kind === "rangedStrRage");
 const hasFuriousThrow = weaponRules.some(wr => wr && wr.kind === "furiousThrow");

 const allTargetMods = attackDamageMods
  .filter(am => am && am.appliesRageDamageToAllTargets === true)
  .map(am => ({
   scope: String(am.scope || "").trim(),
   label: String(am.label || am.sourceName || am.source?.name || "").trim()
  }));
 const appliesToBurstRapidAllTargets = allTargetMods.some(m => String(m.scope || "").toLowerCase() === "burstrapid");

 const castEff = o.skipCasting
  ? null
  : (o.castingEffects && !o.assumeRaging
   ? o.castingEffects
   : (profile ? resolveCastingEffects(profile, evalSession) : null));
 const castingSynergies = (Array.isArray(castEff?.castingModifiers) ? castEff.castingModifiers : [])
  .filter(cm => cm && cm.kind === "damageModBonus" && cm.bonusFormula === "rageDamage")
  .map(cm => ({
   powerType: String(cm.castingScope?.powerType || "").trim(),
   delivery: Array.isArray(cm.castingScope?.delivery) ? cm.castingScope.delivery.map(d => String(d || "").trim()).filter(Boolean) : [],
   singleTargetNote: String(cm.singleTargetNote || "").trim(),
   label: String(cm.label || cm.sourceName || cm.source?.name || "").trim()
  }));

 const isWeaponEligible = (spec = {}) => {
  const s = spec && typeof spec === "object" ? spec : {};
  const ability = String(s.ability || "");
  const melee = Boolean(s.melee);
  const ranged = Boolean(s.ranged);
  const thrownMode = Boolean(s.thrownMode);
  const proficient = Boolean(s.proficient);
  return Boolean(
   (melee && (ability === "Strength" || (ability === "Dexterity" && hasFocusedRage))) ||
   (ranged && ability === "Strength" && hasRangedStrRage) ||
   (thrownMode && proficient && (ability === "Strength" || (ability === "Dexterity" && hasFocusedRage)) && hasFuriousThrow)
  );
 };

 const buildDescriptionClauses = (dmgValue = rageDamage) => {
  const dmgTxt = signed(dmgValue);
  const meleeAbs = hasFocusedRage ? "Strength or Dexterity" : "Strength";
  const attackTargets = [meleeAbs + " melee weapon attacks"];
  if (hasRangedStrRage) attackTargets.push("ranged weapon attacks using Strength");
  if (hasFuriousThrow) attackTargets.push("proficient thrown weapon attacks");
  const joinedTargets = attackTargets.length <= 2
   ? attackTargets.join(" and ")
   : attackTargets.slice(0, -1).join(", ") + ", and " + attackTargets[attackTargets.length - 1];
  const clauses = [dmgTxt + " damage on " + joinedTargets + "."];
  for (const mod of allTargetMods) {
   const scopeLow = mod.scope.toLowerCase();
   const scopeTxt = scopeLow === "burstrapid" ? "Burst and Rapid" : (mod.scope || "multi-target");
   clauses.push("Rage damage applies to all targets of " + scopeTxt + " attacks.");
  }
  for (const cs of castingSynergies) {
   const pt = cs.powerType ? (cs.powerType + " power ") : "power ";
   const delivParts = cs.delivery.map(d => {
    const dl = d.toLowerCase();
    if (dl === "attack") return "attack";
    if (dl === "save") return "saving throw";
    return d;
   });
   const delivTxt = delivParts.length
    ? (delivParts.length === 1 ? delivParts[0] : delivParts.slice(0, -1).join(", ") + " or " + delivParts[delivParts.length - 1])
    : "";
   const targetTxt = cs.singleTargetNote
    ? (cs.singleTargetNote.toLowerCase() === "1 target" ? "1 target of " : cs.singleTargetNote + " of ")
    : "";
   const suffix = delivTxt ? (delivTxt + " damage rolls") : "damage rolls";
   clauses.push(dmgTxt + " damage on " + targetTxt + pt + suffix + ".");
  }
  return clauses;
 };

 return {
  raging: evalRaging,
  isSplashRage,
  rageDamage,
  rageMax,
  hasFocusedRage,
  hasRangedStrRage,
  hasFuriousThrow,
  allTargetMods,
  appliesToBurstRapidAllTargets,
  castingSynergies,
  isWeaponEligible,
  buildDescriptionClauses
 };
}
function consularForceRecoveryAmount(profile, session, modOverride = null) {
 const mod = modOverride !== null ? modOverride : (() => {
 const scores = effectiveScores(profile, session);
 return Math.max(modifier(scores.Wisdom), modifier(scores.Charisma));
 })();
 const classes = Array.isArray(profile?.classes) && profile.classes.length
 ? profile.classes
 : [{ name: profile?.className || "", levels: profile?.level || 1 }];
 let consularLvl = 0;
 let otherLvl = 0;
 for (const cl of classes) {
 const lv = Number(cl.levels || cl.level || 0);
 if (normalizeName(cl.name) === "consular") consularLvl += lv;
 else otherLvl += lv;
 }
 if (!consularLvl) consularLvl = profile?.level || 1;
 const hasMc = (resolveResourceEffects(profile, session).multiclassScales || []).some(
 ms => normalizeName(ms.targetClass) === "consular" && normalizeName(ms.targetFeature) === "force recovery"
 );
 return Math.max(1, Math.floor(consularLvl / 2) + (hasMc ? Math.floor(otherLvl / 2) : 0) + mod);
}
function multiclassScaledLevel(profile, session, targetClass, targetFeature = "") {
 const classes = Array.isArray(profile?.classes) && profile.classes.length
 ? profile.classes
 : [{ name: profile?.className || "", levels: profile?.level || 1 }];
 const targetNorm = normalizeName(targetClass);
 const featNorm = normalizeName(targetFeature);
 let baseLvl = 0;
 let otherLvl = 0;
 for (const cl of classes) {
 const lv = Number(cl.levels || cl.level || 0);
 if (normalizeName(cl.name) === targetNorm) baseLvl += lv;
 else otherLvl += lv;
 }
 let bonus = 0;
 for (const ms of resolveResourceEffects(profile, session).multiclassScales || []) {
 if (normalizeName(ms.targetClass) !== targetNorm) continue;
 if (featNorm && ms.targetFeature && normalizeName(ms.targetFeature) !== featNorm) continue;
 const ratio = Number(ms.ratio);
 if (Number.isFinite(ratio) && ratio > 0) {
 bonus = Math.max(bonus, Math.floor(otherLvl * ratio));
 }
 }
 return baseLvl + bonus;
}
function evaluateResourceMax(formula, profile, scores, casting, minFloor = 1) {
 if (typeof formula === "number" && Number.isFinite(formula)) return formula;
 const num = Number(formula);
 if (formula !== "" && formula !== null && formula !== undefined && Number.isFinite(num)) return num;
 const raw = String(formula || "").trim();
 if (!raw) return NaN;
 const s = raw.toLowerCase();
 if (s.includes("$param")) return 1; // parameterized item property (resolved at equip time)
 const pb = profile?.proficiency || 2;
 const lvl = profile?.level || 1;
 const sc = scores || (profile ? effectiveScores(profile, null) : { Strength: 10, Dexterity: 10, Constitution: 10, Intelligence: 10, Wisdom: 10, Charisma: 10 });
 const cast = casting || { techAbility: "Intelligence", forceAbility: "Wisdom" };
 const modMap = {
 str: modifier(sc.Strength), strength: modifier(sc.Strength),
 dex: modifier(sc.Dexterity), dexterity: modifier(sc.Dexterity),
 con: modifier(sc.Constitution), constitution: modifier(sc.Constitution),
 int: modifier(sc.Intelligence), intelligence: modifier(sc.Intelligence),
 wis: modifier(sc.Wisdom), wisdom: modifier(sc.Wisdom),
 cha: modifier(sc.Charisma), charisma: modifier(sc.Charisma),
 tech: modifier(sc[cast.techAbility || "Intelligence"]),
 force: modifier(sc[cast.forceAbility || "Wisdom"]),
 wisorcha: Math.max(modifier(sc.Wisdom), modifier(sc.Charisma), cast.hasForce && cast.forceAbility ? modifier(sc[cast.forceAbility]) : -Infinity),
 pb, proficiency: pb, level: lvl
 };
 const termVal = tok => {
 const t = tok.trim().replace(/_/g, " ");
 if (/^\d+$/.test(t)) return Number(t);
 if (/^ceil\((?:pb|proficiency)\/2\)$/.test(t)) return Math.ceil(pb / 2);
 if (/^(?:half|floor\((?:pb|proficiency)\/2\)|(?:pb|proficiency)\/2)$/.test(t)) return Math.floor(pb / 2);
 const mm = t.match(/^(str|strength|dex|dexterity|con|constitution|int|intelligence|wis|wisdom|cha|charisma|tech|force|wisorcha|pb|proficiency|level)(?:\s*mod)?$/);
 if (mm && mm[1] in modMap) return modMap[mm[1]];
 return NaN;
 };
 const tern = s.match(/^level\s*>=\s*(\d+)\s*\?\s*(\d+)\s*:\s*(\d+)$/);
 if (tern) return lvl >= Number(tern[1]) ? Number(tern[2]) : Number(tern[3]);
 const maxCall = s.match(/^max\(\s*(\d+)\s*,\s*(.+?)\s*\)$/);
 if (maxCall) {
 const inner = termVal(maxCall[2]);
 return Number.isFinite(inner) ? Math.max(Number(maxCall[1]), inner) : NaN;
 }
 const parts = s.split("+").map(termVal);
 if (!parts.every(Number.isFinite)) return NaN;
 const sum = parts.reduce((a, b) => a + b, 0);
 return Math.max(Number.isFinite(minFloor) ? minFloor : 1, sum);
}
function checkImprovementPrerequisite(profile, session, record, opts = null) {
 const prereq = String(record?.prerequisite || "").trim();
 if (!prereq || /^none$/i.test(prereq)) return { met: true, missing: [] };
 if (isPrerequisitesDisabled(profile, session)) return { met: true, missing: [], bypassed: true };
 const classes = Array.isArray(profile?.classes) && profile.classes.length
 ? profile.classes
 : [{ name: profile?.className || "", levels: profile?.level || 1 }];
 const classLevelOf = clsName => {
 const target = normalizeName(clsName);
 return classes.filter(c => normalizeName(c.name) === target).reduce((s, c) => s + Number(c.levels || c.level || 0), 0);
 };
 const missing = [];
 const clauses = prereq.split(/,\s*(?:and\s+)?/i).map(x => x.trim()).filter(Boolean);
 for (const cl of clauses) {
 let m;
 if ((m = cl.match(/^at least (\d+) levels? in ([a-z]+)$/i))) {
 const need = Number(m[1]), cls = m[2];
 if (classLevelOf(cls) < need) missing.push(`Requires ${need}+ levels in ${cls}`);
 } else if ((m = cl.match(/^no levels? in ([a-z]+)$/i))) {
 const cls = m[1];
 if (classLevelOf(cls) > 0) missing.push(`Cannot have levels in ${cls}`);
 } else if (/ability to cast force powers/i.test(cl)) {
 let hasF = false;
 if (opts && Array.isArray(opts.collectedEffects)) {
 const effs = opts.collectedEffects;
 const removedFI = effs.some(e => e.type === "combatTrait" && e.kind === "removeForceInsensitive");
 const isFI = !removedFI && effs.some(e => e.type === "castingRestriction" && e.kind === "forceInsensitive");
 if (!isFI) {
 const arch = archetypeRecord(session?.approach, profile?.className);
 const fClasses = new Set(["consular", "guardian", "sentinel"]);
 const featList = Array.isArray(session?.feats) ? session.feats : (profile?.feats || []);
 hasF = Boolean(
 classes.some(c => fClasses.has(normalizeName(c.name)))
 || (arch && (/force/i.test(String(arch.casterType || "")) || /force/i.test(String(arch.castingType || "")) || Boolean(arch.levelChanges && Object.values(arch.levelChanges).some(st => st && st["Force Powers Known"]))))
 || (profile?.forcePowers?.length)
 || (profile?.customForcePowers?.length)
 || (Array.isArray(session?.powers) && session.powers.some(n => (powerRule(n)?.type || "Force") === "Force"))
 || effs.some(e => e.type === "grantPower" && normalizeName(e.powerType) === "force")
 || featList.some(f => { const fr = featRule(typeof f === "string" ? f : f?.name); return Boolean(fr?.choiceSpec?.kind === "forcePowers" || fr?.mechanics?.unlocksForce); })
 );
 }
 } else {
 hasF = Boolean(castingStats(profile, session).hasForce);
 }
 if (!hasF) missing.push("Requires ability to cast force powers");
 } else if (/ability to cast tech powers/i.test(cl)) {
 if (!castingStats(profile, session).hasTech) missing.push("Requires ability to cast tech powers");
 } else if ((m = cl.match(/^(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)\s+(\d+)\s+or\s+higher$/i))) {
 const ab = m[1][0].toUpperCase() + m[1].slice(1).toLowerCase();
 const sc = effectiveScores(profile, session)[ab] || 10;
 if (sc < Number(m[2])) missing.push(`Requires ${ab} ${m[2]}+`);
 } else {
 missing.push(`Unparsed prerequisite: ${cl}`);
 }
 }
 return { met: missing.length === 0, missing };
}
function featBudgetStats(profile, session = null) {
 const hasClass = Boolean(profile?.className);
 const hasBg = Boolean(profile?.background);
 const hasBudget = hasClass || hasBg;
 const backgroundExpected = hasBg ? 1 : 0;
 let asiSlotsTotal = 0;
 const asiSlotsByClass = [];
 if (hasClass) {
 for (const cEntry of characterClasses(profile, session)) {
 const cls = cEntry.record;
 const cLvl = Math.max(1, Number(cEntry.levels) || 1);
 let clsSlots = 0;
 if (cls?.levelChanges) {
 for (let i = 1; i <= cLvl; i++) {
 if (/Ability Score Improvement/i.test(String(cls.levelChanges[String(i)]?.Features || ""))) {
 clsSlots++;
 }
 }
 }
 asiSlotsTotal += clsSlots;
 if (clsSlots > 0) asiSlotsByClass.push({ className: cEntry.name, levels: cLvl, slots: clsSlots });
 }
 }
 const asiPicksCount = Math.max(0, Number(profile?.asiPicksCount) || 0);
 const advancementExpected = Math.max(0, asiSlotsTotal - asiPicksCount);
 const expected = backgroundExpected + advancementExpected;
 const feats = Array.isArray(session?.feats) ? session.feats : [];
 const bonusCount = feats.filter(f => normalizeName(f?.source) === "custom feat").length;
 const counted = Math.max(0, feats.length - bonusCount);
 return {
 hasBudget,
 counted,
 expected,
 bonusCount,
 totalOwned: feats.length,
 backgroundExpected,
 advancementExpected,
 asiSlotsTotal,
 asiSlotsByClass,
 asiPicksCount,
 delta: counted - expected
 };
}
function elementOverrideKey(kind, idOrName) {
 const k = String(kind || "element").trim();
 const id = String(idOrName || "").trim();
 if (!id) return "";
 return (k === "weapon" || k === "equipment") ? (k + ":" + id) : (k + ":" + normalizeName(id));
}
function getElementOverride(session, kind, idOrName, fallbackName = "") {
 const map = session?.elementOverrides;
 if (!map || typeof map !== "object") return null;
 const primary = elementOverrideKey(kind, idOrName);
 if (primary && map[primary] && typeof map[primary] === "object") return map[primary];
 if (fallbackName) {
 const fb = elementOverrideKey(kind, fallbackName);
 if (fb && map[fb] && typeof map[fb] === "object") return map[fb];
 const fbNorm = kind + ":" + normalizeName(fallbackName);
 if (map[fbNorm] && typeof map[fbNorm] === "object") return map[fbNorm];
 }
 return null;
}
const ELEMENT_RESTRICTION_BYPASS_KEYS = [
 "bypassRestrictions",
 "bypassPrerequisites",
 "bypassCastingRestrictions",
 "bypassStateRestrictions",
 "bypassResourceRestrictions"
];
function _normalizeRestrictionBypassType(restrictionType) {
 const raw = String(restrictionType || "").trim().toLowerCase();
 if (!raw || raw === "any") return "any";
 if (raw === "all") return "all";
 if (raw === "prerequisite" || raw === "prerequisites" || raw === "prereq" || raw === "prereqs") return "prerequisites";
 if (raw === "casting" || raw === "castingrestriction" || raw === "castingrestrictions" || raw === "cast") return "casting";
 if (raw === "state" || raw === "armor" || raw === "rage" || raw === "armorrage" || raw === "armororrage" || raw === "shield" || raw === "condition") return "state";
 if (raw === "resource" || raw === "resources" || raw === "eligibility" || raw === "resourceoreligibility" || raw === "cost" || raw === "uses") return "resources";
 return raw;
}
function getElementRestrictionBypasses(session, kind, idOrName, fallbackName = "") {
 const ov = getElementOverride(session, kind, idOrName, fallbackName);
 const nested = ov && typeof ov.restrictionBypasses === "object" && ov.restrictionBypasses ? ov.restrictionBypasses : null;
 const all = Boolean(ov && (ov.bypassRestrictions === true || nested?.all === true));
 const prerequisites = Boolean(all || (ov && (ov.bypassPrerequisites === true || nested?.prerequisites === true)));
 const casting = Boolean(all || (ov && (ov.bypassCastingRestrictions === true || nested?.casting === true)));
 const state = Boolean(all || (ov && (ov.bypassStateRestrictions === true || nested?.state === true)));
 const resources = Boolean(all || (ov && (ov.bypassResourceRestrictions === true || nested?.resources === true)));
 return {
 all,
 prerequisites,
 casting,
 state,
 resources,
 hasAny: Boolean(all || prerequisites || casting || state || resources)
 };
}
function hasElementRestrictionBypass(session, kind, idOrName, fallbackName = "", restrictionType = "any") {
 const b = getElementRestrictionBypasses(session, kind, idOrName, fallbackName);
 if (!b.hasAny) return false;
 const normType = _normalizeRestrictionBypassType(restrictionType);
 if (normType === "any") return b.hasAny;
 if (normType === "all") return b.all || (b.prerequisites && b.casting && b.state && b.resources);
 if (normType === "prerequisites") return b.prerequisites;
 if (normType === "casting") return b.casting;
 if (normType === "state") return b.state;
 if (normType === "resources") return b.resources;
 return b.all;
}
function formatElementRestrictionBypassSummary(ov) {
 if (!ov || typeof ov !== "object") return "";
 const nested = typeof ov.restrictionBypasses === "object" && ov.restrictionBypasses ? ov.restrictionBypasses : null;
 if (ov.bypassRestrictions === true || nested?.all === true) return "Bypass all restrictions";
 const labels = [];
 if (ov.bypassPrerequisites === true || nested?.prerequisites === true) labels.push("Prerequisites");
 if (ov.bypassCastingRestrictions === true || nested?.casting === true) labels.push("Casting");
 if (ov.bypassStateRestrictions === true || nested?.state === true) labels.push("Armor/Rage/State");
 if (ov.bypassResourceRestrictions === true || nested?.resources === true) labels.push("Resources/Eligibility");
 return labels.length ? ("Bypass: " + labels.join(", ")) : "";
}
function hasElementOverride(session, kind, idOrName, fallbackName = "") {
 const ov = getElementOverride(session, kind, idOrName, fallbackName);
 if (!ov) return false;
 return Object.values(ov).some(v => {
 if (v === null || v === undefined || v === "" || v === 0 || v === false) return false;
 if (typeof v === "object") return Object.values(v).some(Boolean);
 return true;
 });
}
function itemOverrideKindFor(item, rule = null) {
 const r = rule || (item ? itemRule(item.name, item) : null);
 return r?.category === "Weapon" ? "weapon" : "equipment";
}
function isEquipmentItemBonusActive(item, rule = null) {
 if (!item || typeof item !== "object" || item.stored) return false;
 const r = rule || (itemRule(item.name, item));
 const group = equipmentGroup(r);
 if (group === "weapon" || group === "armor" || group === "shield") return Boolean(item.equipped);
 const needsEquip = Boolean(
 r && (
 r.category === "Clothing" ||
 r.category === "WeaponOrArmorAccessory" ||
 (Array.isArray(r.effects) && r.effects.some(e => e && e.when?.carried !== true))
 )
 );
 return needsEquip ? Boolean(item.equipped) : true;
}
function resolveItemMathTweaks(item, session = null, rule = null) {
 const empty = {
 toHitBonus: 0,
 toHitOverride: null,
 damageBonus: 0,
 damageOverride: null,
 acBonus: 0,
 saveBonus: 0,
 note: "",
 hasImported: false,
 hasManual: false,
 hasAny: false,
 storeKind: "equipment",
 storeKey: "",
 rawOverride: null
 };
 if (!item || typeof item !== "object") return empty;
 const storeKind = itemOverrideKindFor(item, rule);
 const itemKey = item.id || item.name || "";
 const storeKey = elementOverrideKey(storeKind, itemKey);
 const ov = session ? getElementOverride(session, storeKind, itemKey, item.name) : null;
 const numOr0 = v => (v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v))) ? Number(v) : 0;
 const numOrNull = v => (v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v))) ? Number(v) : null;
 const strOrEmpty = v => (typeof v === "string" ? v.trim() : "");
 const _isItemTwRemoved = field => Boolean(
 item.id && Array.isArray(session?.importTweaks) &&
 session.importTweaks.some(t => t && t.category === "item" && t.itemId === item.id && t.field === field && t.status === "removed")
 );
 const impAtk = _isItemTwRemoved("attackBonus") ? 0 : numOr0(item.attackBonus);
 const impHitOv = _isItemTwRemoved("toHitOverride") ? null : numOrNull(item.toHitOverride);
 const impDmg = _isItemTwRemoved("damageBonus") ? 0 : numOr0(item.damageBonus);
 const impDmgOv = _isItemTwRemoved("damageOverride") ? null : (strOrEmpty(item.damageOverride) || null);
 const impAc = _isItemTwRemoved("acBonus") ? 0 : numOr0(item.acBonus);
 const impSave = _isItemTwRemoved("saveBonus") ? 0 : numOr0(item.saveBonus);
 const impNote = strOrEmpty(item.customNote);
 const hasImported = Boolean(impAtk !== 0 || impHitOv !== null || impDmg !== 0 || impDmgOv || impAc !== 0 || impSave !== 0 || impNote);
 const ovAtk = numOr0(ov?.toHitBonus);
 const ovHitOv = numOrNull(ov?.toHitOverride);
 const ovDmg = numOr0(ov?.damageBonus);
 const ovDmgOv = strOrEmpty(ov?.damageOverride) || null;
 const ovAc = numOr0(ov?.acBonus);
 const ovSave = numOr0(ov?.saveBonus);
 const ovNote = strOrEmpty(ov?.note);
 const ovBypassSummary = formatElementRestrictionBypassSummary(ov);
 const hasRestrictionBypass = Boolean(ovBypassSummary);
 const hasManual = Boolean(ovAtk !== 0 || ovHitOv !== null || ovDmg !== 0 || ovDmgOv || ovAc !== 0 || ovSave !== 0 || ovNote || hasRestrictionBypass);
 return {
 toHitBonus: impAtk + ovAtk,
 toHitOverride: ovHitOv !== null ? ovHitOv : impHitOv,
 damageBonus: impDmg + ovDmg,
 damageOverride: ovDmgOv || impDmgOv,
 acBonus: impAc + ovAc,
 saveBonus: impSave + ovSave,
 note: [impNote, ovNote].filter(Boolean).join(" · "),
 bypassSummary: ovBypassSummary,
 hasRestrictionBypass,
 hasImported,
 hasManual,
 hasAny: hasImported || hasManual,
 storeKind,
 storeKey,
 rawOverride: ov
 };
}
function formatItemTweakSummary(tw) {
 if (!tw || !tw.hasAny) return "";
 const fmt = signed;
 const parts = [];
 if (tw.toHitOverride !== null && tw.toHitOverride !== undefined) parts.push("To-Hit " + fmt(tw.toHitOverride));
 else if (tw.toHitBonus) parts.push(fmt(tw.toHitBonus) + " to hit");
 if (tw.damageOverride) parts.push("Damage " + tw.damageOverride);
 else if (tw.damageBonus) parts.push(fmt(tw.damageBonus) + " dmg");
 if (tw.acBonus) parts.push(fmt(tw.acBonus) + " AC");
 if (tw.saveBonus) parts.push(fmt(tw.saveBonus) + " saves");
 if (tw.bypassSummary) parts.push(tw.bypassSummary);
 if (!parts.length && tw.note) parts.push(tw.note);
 return parts.join(" · ");
}
function resolveEquippedItemACBonuses(profile, session, opts = {}) {
 const empty = { total: 0, sources: [] };
 if (!session || !Array.isArray(session.equipped) || isStatblockProfile(profile)) return empty;
 let total = 0;
 const sources = [];
 for (const eq of session.equipped) {
 const r = itemRule(eq?.name, eq);
 if (!isEquipmentItemBonusActive(eq, r)) continue;
 const grp = equipmentGroup(r);
 if (grp === "shield" && (opts.shieldAnchored || opts.lightShieldSuppressed || opts.shieldSizeBlocked || opts.shieldImbalancedActive)) continue;
 const tw = resolveItemMathTweaks(eq, session, r);
 if (tw.acBonus) {
 total += tw.acBonus;
 sources.push({ label: (eq.name || "Item") + " (item)", value: tw.acBonus, itemId: eq.id || "", itemName: eq.name || "" });
 }
 }
 return { total, sources };
}
function resolveEquippedItemSaveBonuses(profile, session) {
 const empty = { total: 0, sources: [] };
 if (!session || !Array.isArray(session.equipped) || isStatblockProfile(profile)) return empty;
 let total = 0;
 const sources = [];
 for (const eq of session.equipped) {
 const r = itemRule(eq?.name, eq);
 if (!isEquipmentItemBonusActive(eq, r)) continue;
 const grp = equipmentGroup(r);
 if (grp === "shield" && isShieldItemAnchored(eq, session)) continue;
 const tw = resolveItemMathTweaks(eq, session, r);
 if (tw.saveBonus) {
 total += tw.saveBonus;
 sources.push({ label: (eq.name || "Item") + " (item)", value: tw.saveBonus, itemId: eq.id || "", itemName: eq.name || "" });
 }
 }
 return { total, sources };
}
function getActiveImportTweaks(profile, session, filter = null) {
 if (!profile || !session || profile.isStatblock || isStatblockProfile(profile) || !Array.isArray(session.importTweaks)) return [];
 return session.importTweaks.filter(t => {
 if (!t || t.status === "removed") return false;
 if (!filter || typeof filter !== "object") return true;
 if (filter.category && t.category !== filter.category) return false;
 if (filter.target && t.target !== filter.target) return false;
 if (filter.statKey && t.statKey !== filter.statKey) return false;
 if (filter.itemId && t.itemId !== filter.itemId) return false;
 if (filter.status && t.status !== filter.status) return false;
 return true;
 });
}
function resolveImportTweakStatDelta(profile, session, statKey) {
 const empty = { bonus: 0, override: null, hasActive: false, hasPending: false, hasKept: false, tweaks: [] };
 if (!profile || !session || !statKey || profile.isStatblock || isStatblockProfile(profile) || !Array.isArray(session.importTweaks)) return empty;
 const active = session.importTweaks.filter(t => t && t.statKey === statKey && t.status !== "removed");
 if (!active.length) return empty;
 let bonus = 0;
 let override = null;
 let hasPending = false;
 let hasKept = false;
 for (const tw of active) {
 if (tw.status === "pending") hasPending = true;
 if (tw.status === "kept") hasKept = true;
 if (tw.mode === "override" && Number.isFinite(Number(tw.value))) {
 override = Number(tw.value);
 } else if (tw.mode === "bonus" && Number.isFinite(Number(tw.value))) {
 bonus += Number(tw.value);
 }
 }
 return { bonus, override, hasActive: true, hasPending, hasKept, tweaks: active };
}
function hasAdjustedStat(profile, session, statKey) {
 if (!profile || !session || !statKey || profile.isStatblock || isStatblockProfile(profile)) return false;
 if (Number(session.statModifiers?.[statKey]) || 0) return true;
 if (statKey.startsWith("ability:")) {
 const ab = statKey.slice("ability:".length);
 if (Number(session.abilityAdjustments?.[ab]) || 0) return true;
 }
 return resolveImportTweakStatDelta(profile, session, statKey).hasActive;
}
function _formatImportTweakSigned(n) {
 const num = Number(n);
 if (!Number.isFinite(num)) return String(n ?? "");
 return num >= 0 ? ("+" + num) : ("−" + Math.abs(num));
}
function _dedupeMatchedSources(sources) {
 const out = [];
 const seen = new Set();
 for (const s of (sources || [])) {
 if (!s || !s.name) continue;
 const key = (s.kind || "") + "|" + normalizeName(s.name) + "|" + normalizeName(s.detail || "");
 if (seen.has(key)) continue;
 seen.add(key);
 out.push(s);
 }
 return out;
}
function evaluateImportTweakMatch(profile, session, tweak) {
 if (!tweak || typeof tweak !== "object") return null;
 const base = { ...tweak, matchedSources: Array.isArray(tweak.matchedSources) ? [...tweak.matchedSources] : [] };
 if (!profile || !session || profile.isStatblock || isStatblockProfile(profile)) {
 return {
 ...base,
 matchKind: "manual",
 matchSummary: "Custom imported modifier (" + (base.label || base.target || "stat") + ").",
 matchedSources: []
 };
 }
 const allEffects = collectCharacterEffects(profile, session);
 const numVal = Number(base.value);
 const isNum = Number.isFinite(numVal);
 const fmtVal = isNum ? (base.mode === "override" ? String(numVal) : _formatImportTweakSigned(numVal)) : String(base.value ?? "");
 const formatSrcList = list => list.map(s => s.detail && normalizeName(s.detail) !== normalizeName(s.name) ? (s.name + " (" + s.detail + ")") : s.name).join(", ");
 if (base.category === "ability" && base.target) {
 const ab = base.target;
 const sources = [];
 let sumBonus = 0;
 for (const ef of allEffects) {
 if (ef.type === "abilityBonus" && ef.ability === ab && Number.isFinite(Number(ef.value)) && Number(ef.value) !== 0) {
 const v = Number(ef.value);
 sumBonus += v;
 sources.push({ kind: ef.source?.kind || "", name: ef.source?.name || "Feature", detail: ef.source?.detail || "", effectValue: v });
 }
 if (ef.type === "abilityFloor" && ef.ability === ab && Number.isFinite(Number(ef.floor))) {
 sources.push({ kind: ef.source?.kind || "", name: ef.source?.name || "Feature", detail: "floor " + ef.floor, effectValue: Number(ef.floor) });
 }
 }
 for (const ft of (session.feats || [])) {
 const rule = featRule(ft.name);
 const hasStruct = Array.isArray(rule?.effects) && rule.effects.some(e => e.type === "abilityBonus");
 if (hasStruct) continue;
 const chosen = ft.abilityChoice || (rule?.attributes?.length === 1 ? rule.attributes[0] : "");
 if (chosen === ab) {
 sumBonus += 1;
 sources.push({ kind: "feat", name: rule?.name || ft.name, detail: "+1 " + ab, effectValue: 1 });
 }
 }
 const dedup = _dedupeMatchedSources(sources);
 if (base.mode === "bonus" && isNum && dedup.length && sumBonus !== 0) {
 if (numVal === sumBonus || dedup.some(s => s.effectValue === numVal)) {
 return {
 ...base,
 matchKind: "already_calculated",
 matchSummary: "Already calculated by " + formatSrcList(dedup) + " — keeping this tweak may double-count it.",
 matchedSources: dedup
 };
 }
 return {
 ...base,
 matchKind: "possible_rule_match",
 matchSummary: "Matches active " + ab + " feature " + formatSrcList(dedup) + " — was this intended?",
 matchedSources: dedup
 };
 }
 if (base.mode === "override" && isNum && dedup.length) {
 const exact = dedup.some(s => s.effectValue === numVal);
 return {
 ...base,
 matchKind: exact ? "already_calculated" : "possible_rule_match",
 matchSummary: exact
 ? ("Already calculated by " + formatSrcList(dedup) + " (" + ab + " " + numVal + ") — keeping this tweak may override active effects.")
 : ("Matches " + formatSrcList(dedup) + " — was this intended?"),
 matchedSources: dedup
 };
 }
 return {
 ...base,
 matchKind: "manual",
 matchSummary: "Custom imported " + ab + " modifier (" + fmtVal + "). No matching active rule feature detected.",
 matchedSources: []
 };
 }
 if (base.category === "hpMax") {
 const sources = [];
 const lvl = Number(profile.level) || 1;
 const spHp = speciesHpBonus(profile, session);
 if (spHp > 0) {
 sources.push({ kind: "species", name: profile.species || "Species", detail: "+" + spHp + " HP", effectValue: spHp });
 }
 if (typeof resolveHpEffects === "function") {
 const hpEff = resolveHpEffects(profile, session);
 for (const s of (hpEff?.sources || [])) {
 if (s.kind === "species" && spHp > 0) continue;
 const val = (Number.isFinite(s.perLevel) ? s.perLevel * lvl : 0) + (Number.isFinite(s.flat) ? s.flat : 0);
 if (val !== 0) {
 sources.push({ kind: s.kind || "", name: s.name || "Feature", detail: _formatImportTweakSigned(val) + " HP", effectValue: val });
 }
 }
 }
 const dedup = _dedupeMatchedSources(sources);
 const totalHp = dedup.reduce((acc, s) => acc + (Number(s.effectValue) || 0), 0);
 if (base.mode === "bonus" && isNum && dedup.length) {
 const exactSrc = dedup.find(s => s.effectValue === numVal);
 if (exactSrc || numVal === totalHp) {
 const hitList = exactSrc ? [exactSrc] : dedup;
 return {
 ...base,
 matchKind: "already_calculated",
 matchSummary: "Already calculated by " + formatSrcList(hitList) + " — keeping this tweak may double-count it.",
 matchedSources: hitList
 };
 }
 return {
 ...base,
 matchKind: "possible_rule_match",
 matchSummary: "Matches active HP feature " + formatSrcList(dedup) + " — was this intended?",
 matchedSources: dedup
 };
 }
 return {
 ...base,
 matchKind: "manual",
 matchSummary: "Custom imported Max HP modifier (" + fmtVal + "). No matching active HP feature detected.",
 matchedSources: []
 };
 }
 if (base.category === "ac") {
 const activeSources = [];
 const possibleSources = [];
 const scores = effectiveScores(profile, session);
 const traits = characterTraits(profile, session);
 const defAC = resolveDefenseEffects(profile, session);
 const armorEquipped = (session.equipped || []).some(i => i?.equipped && equipmentGroup(itemRule(i.name, i)) === "armor");
 if (!armorEquipped && traits.unarmoredDefense) {
 const extraMod = modifier(scores[traits.unarmoredDefense] ?? 10);
 if (extraMod > 0) {
 activeSources.push({
 kind: "class",
 name: traits.unarmoredDefenseClass || profile.className || "Class",
 detail: "Unarmored Defense (+" + extraMod + " " + traits.unarmoredDefense + ")",
 effectValue: extraMod
 });
 }
 }
 for (const af of (defAC.acFormulas || [])) {
 if (af.requiresUnarmored && armorEquipped) continue;
 const baseDelta = (Number(af.base) || 10) - 10;
 const extraAb = (Array.isArray(af.abilities) ? af.abilities : [])
 .filter(ab => ab !== "Dexterity")
 .reduce((s, ab) => s + modifier(scores[ab] ?? 10), 0);
 const delta = baseDelta + extraAb;
 if (delta > 0) {
 activeSources.push({
 kind: af.sourceObj?.kind || "",
 name: af.sourceObj?.name || af.label || "AC Formula",
 detail: af.label || ("+" + delta + " AC"),
 effectValue: delta
 });
 }
 }
 for (const ab of (defAC.acBonuses || [])) {
 const val = Number(ab.value) || 0;
 if (!val) continue;
 const rec = {
 kind: ab.sourceObj?.kind || "",
 name: ab.sourceObj?.name || ab.source || "AC Bonus",
 detail: ab.condition ? (_formatImportTweakSigned(val) + " AC (" + ab.condition + ")") : (_formatImportTweakSigned(val) + " AC"),
 effectValue: val
 };
 if (ab.condition) possibleSources.push(rec);
 else activeSources.push(rec);
 }
 if (typeof knownPowerRecords === "function") {
 const knownPowers = [...(knownPowerRecords(profile, "Force", session) || []), ...(knownPowerRecords(profile, "Tech", session) || [])];
 for (const p of knownPowers) {
 for (const ef of (Array.isArray(p?.effects) ? p.effects : [])) {
 if (ef.type === "acFormula" && Number.isFinite(Number(ef.base))) {
 const d = Number(ef.base) - 10;
 if (d > 0) possibleSources.push({ kind: "power", name: p.name, detail: "Base AC " + ef.base + " (+" + d + ")", effectValue: d });
 } else if (ef.type === "acBonus" && Number.isFinite(Number(ef.value)) && Number(ef.value) !== 0) {
 possibleSources.push({ kind: "power", name: p.name, detail: _formatImportTweakSigned(ef.value) + " AC", effectValue: Number(ef.value) });
 }
 }
 }
 }
 const activeDedup = _dedupeMatchedSources(activeSources);
 const possibleDedup = _dedupeMatchedSources(possibleSources);
 const activeSum = activeDedup.reduce((acc, s) => acc + (Number(s.effectValue) || 0), 0);
 if (base.mode === "bonus" && isNum) {
 const exactActive = activeDedup.find(s => s.effectValue === numVal);
 if (exactActive || (activeDedup.length && activeSum === numVal)) {
 const hits = exactActive ? [exactActive] : activeDedup;
 return {
 ...base,
 matchKind: "already_calculated",
 matchSummary: "Already calculated by " + formatSrcList(hits) + " — keeping this tweak may double-count it.",
 matchedSources: hits
 };
 }
 const exactPossible = possibleDedup.find(s => s.effectValue === numVal);
 const anyMatch = exactPossible ? [exactPossible] : [...activeDedup, ...possibleDedup];
 if (anyMatch.length) {
 return {
 ...base,
 matchKind: "possible_rule_match",
 matchSummary: "Matches " + formatSrcList(anyMatch) + " — was this intended?",
 matchedSources: anyMatch
 };
 }
 }
 return {
 ...base,
 matchKind: "manual",
 matchSummary: "Custom imported Armor Class modifier (" + fmtVal + "). No matching active AC feature detected.",
 matchedSources: []
 };
 }
 if (base.category === "initiative") {
 const initEff = resolveInitiativeEffects(profile, session);
 const scores = effectiveScores(profile, session);
 const sources = [];
 let totalInit = 0;
 for (const ef of allEffects) {
 if (ef.type !== "initiativeMod") continue;
 let val = 0;
 if (Number.isFinite(Number(ef.bonus))) val += Number(ef.bonus);
 if (ef.abilityAdd && scores[ef.abilityAdd] != null) {
 const abMod = modifier(scores[ef.abilityAdd]);
 val += Number.isFinite(Number(ef.minBonus)) ? Math.max(Number(ef.minBonus), abMod) : abMod;
 }
 if (ef.proficiency) val += (profile.proficiency || 2);
 else if (ef.halfProficiency) val += Math.floor((profile.proficiency || 2) / 2);
 totalInit += val;
 sources.push({
 kind: ef.source?.kind || "",
 name: ef.source?.name || "Feature",
 detail: val ? (_formatImportTweakSigned(val) + " initiative") : (ef.advantage ? "Advantage on initiative" : (ef.die ? ("+" + ef.die + " initiative") : "Initiative modifier")),
 ...(val ? { effectValue: val } : {})
 });
 }
 const dedup = _dedupeMatchedSources(sources);
 if (base.mode === "bonus" && isNum && dedup.length) {
 const exact = dedup.find(s => s.effectValue === numVal);
 if (exact || (totalInit !== 0 && totalInit === numVal)) {
 const hits = exact ? [exact] : dedup;
 return {
 ...base,
 matchKind: "already_calculated",
 matchSummary: "Already calculated by " + formatSrcList(hits) + " — keeping this tweak may double-count it.",
 matchedSources: hits
 };
 }
 return {
 ...base,
 matchKind: "possible_rule_match",
 matchSummary: "Matches " + formatSrcList(dedup) + " — was this intended?",
 matchedSources: dedup
 };
 }
 return {
 ...base,
 matchKind: "manual",
 matchSummary: "Custom imported Initiative modifier (" + fmtVal + "). No matching active initiative feature detected.",
 matchedSources: []
 };
 }
 if (base.category === "save" && base.target) {
 const ab = base.target;
 const sources = [];
 let totalSave = 0;
 for (const ef of allEffects) {
 if (ef.type !== "saveMod") continue;
 const applies = ef.abilities === "all" || (Array.isArray(ef.abilities) && ef.abilities.includes(ab));
 if (!applies) continue;
 const val = (ef.mode === "bonus" && Number.isFinite(Number(ef.value)) && !ef.condition) ? Number(ef.value) : 0;
 totalSave += val;
 sources.push({
 kind: ef.source?.kind || "",
 name: ef.source?.name || "Feature",
 detail: val ? (_formatImportTweakSigned(val) + " " + ab + " save") : (ef.condition || ef.mode || "Save modifier"),
 ...(val ? { effectValue: val } : {})
 });
 }
 const dedup = _dedupeMatchedSources(sources);
 if (base.mode === "bonus" && isNum && dedup.length) {
 const exact = dedup.find(s => s.effectValue === numVal);
 if (exact || (totalSave !== 0 && totalSave === numVal)) {
 const hits = exact ? [exact] : dedup;
 return {
 ...base,
 matchKind: "already_calculated",
 matchSummary: "Already calculated by " + formatSrcList(hits) + " — keeping this tweak may double-count it.",
 matchedSources: hits
 };
 }
 return {
 ...base,
 matchKind: "possible_rule_match",
 matchSummary: "Matches " + formatSrcList(dedup) + " — was this intended?",
 matchedSources: dedup
 };
 }
 return {
 ...base,
 matchKind: "manual",
 matchSummary: "Custom imported " + ab + " saving throw modifier (" + fmtVal + "). No matching active save feature detected.",
 matchedSources: []
 };
 }
 if (base.category === "skill" && base.target) {
 const sk = base.target;
 const sources = [];
 let totalSk = 0;
 for (const ef of allEffects) {
 if (ef.type !== "conditionalCheckMod") continue;
 const applies = ef.skills === "all" || (Array.isArray(ef.skills) && ef.skills.includes(sk));
 if (!applies) continue;
 const val = (ef.mode === "bonus" && Number.isFinite(Number(ef.value)) && !ef.condition) ? Number(ef.value) : 0;
 totalSk += val;
 sources.push({
 kind: ef.source?.kind || "",
 name: ef.source?.name || "Feature",
 detail: val ? (_formatImportTweakSigned(val) + " " + sk) : (ef.condition || ef.mode || "Skill modifier"),
 ...(val ? { effectValue: val } : {})
 });
 }
 const dedup = _dedupeMatchedSources(sources);
 if (base.mode === "bonus" && isNum && dedup.length) {
 const exact = dedup.find(s => s.effectValue === numVal);
 if (exact || (totalSk !== 0 && totalSk === numVal)) {
 const hits = exact ? [exact] : dedup;
 return {
 ...base,
 matchKind: "already_calculated",
 matchSummary: "Already calculated by " + formatSrcList(hits) + " — keeping this tweak may double-count it.",
 matchedSources: hits
 };
 }
 return {
 ...base,
 matchKind: "possible_rule_match",
 matchSummary: "Matches " + formatSrcList(dedup) + " — was this intended?",
 matchedSources: dedup
 };
 }
 return {
 ...base,
 matchKind: "manual",
 matchSummary: "Custom imported " + sk + " modifier (" + fmtVal + "). No matching active skill feature detected.",
 matchedSources: []
 };
 }
 if (base.category === "unarmed") {
 const scores = effectiveScores(profile, session);
 const traits = characterTraits(profile, session);
 const cEff = resolveCombatEffects(profile, session);
 const sources = [];
 let bestDie = traits.martialArtsDie || 0;
 if (bestDie > 0) sources.push({ kind: "class", name: profile.className || "Class", detail: "1d" + bestDie + " unarmed", effectValue: bestDie });
 for (const wr of (cEff?.weaponRules || [])) {
 if (wr.kind === "unarmedDie" || wr.kind === "naturalWeapon") {
 let ds = 0;
 if (wr.params?.die) { try { ds = parseDiceFormula(String(wr.params.die), { allowSuffix: true }).die || 0; } catch {} }
 if (ds > bestDie) bestDie = ds;
 sources.push({ kind: wr.source?.kind || "", name: wr.source?.name || "Unarmed feature", detail: wr.params?.die || "Unarmed die", ...(ds ? { effectValue: ds } : {}) });
 }
 }
 const dedup = _dedupeMatchedSources(sources);
 if (base.field === "dieSize") {
 const reqDie = Number(base.rawValue) || 0;
 if (bestDie >= reqDie && dedup.length) {
 return {
 ...base,
 matchKind: "already_calculated",
 matchSummary: "Already calculated by " + formatSrcList(dedup) + " — keeping this tweak is redundant.",
 matchedSources: dedup
 };
 }
 } else if ((base.field === "toHitBonus" || base.field === "damageBonus") && isNum) {
 const dexMod = modifier(scores.Dexterity ?? 10);
 const strMod = modifier(scores.Strength ?? 10);
 const finesseDelta = dexMod - strMod;
 const usesFinesseUnarmed = Boolean(
 traits.martialArts ||
 (cEff?.weaponRules || []).some(wr => wr.kind === "unarmedDie" && wr.params?.finesse)
 );
 if (usesFinesseUnarmed && finesseDelta > 0 && (numVal === finesseDelta || (base.field === "damageBonus" && numVal === dexMod))) {
 const finSrc = dedup.length ? dedup : [{ kind: "class", name: profile.className || "Class", detail: "Dexterity unarmed strikes" }];
 return {
 ...base,
 matchKind: "already_calculated",
 matchSummary: "Already calculated by " + formatSrcList(finSrc) + " (Dexterity unarmed strikes) — keeping this tweak may double-count it.",
 matchedSources: finSrc
 };
 }
 }
 if (dedup.length) {
 return {
 ...base,
 matchKind: "possible_rule_match",
 matchSummary: "Matches " + formatSrcList(dedup) + " — was this intended?",
 matchedSources: dedup
 };
 }
 return {
 ...base,
 matchKind: "manual",
 matchSummary: "Custom imported Unarmed strike modifier (" + fmtVal + ").",
 matchedSources: []
 };
 }
 if (base.category === "item") {
 const sources = [];
 if (base.field === "attackBonus" || base.field === "damageBonus") {
 for (const ef of allEffects) {
 if (ef.type !== "attackDamageMod") continue;
 const val = base.field === "attackBonus" ? Number(ef.attackBonus) : Number(ef.damageBonus);
 if (Number.isFinite(val) && val !== 0) {
 sources.push({
 kind: ef.source?.kind || "",
 name: ef.source?.name || "Feature",
 detail: _formatImportTweakSigned(val) + (base.field === "attackBonus" ? " attack" : " damage"),
 effectValue: val
 });
 }
 }
 } else if (base.field === "acBonus") {
 const defAC = resolveDefenseEffects(profile, session);
 for (const ab of (defAC.acBonuses || [])) {
 if (Number(ab.value)) {
 sources.push({ kind: ab.sourceObj?.kind || "", name: ab.sourceObj?.name || ab.source || "Feature", detail: _formatImportTweakSigned(ab.value) + " AC", effectValue: Number(ab.value) });
 }
 }
 }
 const dedup = _dedupeMatchedSources(sources);
 const exact = isNum ? dedup.find(s => s.effectValue === numVal) : null;
 if (exact) {
 return {
 ...base,
 matchKind: "possible_rule_match",
 matchSummary: "Matches " + formatSrcList([exact]) + " — was this an enhanced item bonus or already-calculated feature?",
 matchedSources: [exact]
 };
 }
 return {
 ...base,
 matchKind: "manual",
 matchSummary: "Custom imported item modifier on " + (base.target || "equipment") + " (" + fmtVal + ").",
 matchedSources: []
 };
 }
 return {
 ...base,
 matchKind: "manual",
 matchSummary: "Custom imported modifier (" + fmtVal + ").",
 matchedSources: []
 };
}
function analyzeImportTweaks(profile, session, tweaks = null) {
 const list = Array.isArray(tweaks) ? tweaks : (Array.isArray(session?.importTweaks) ? session.importTweaks : []);
 if (!list.length) return [];
 const analyzed = list.map(tw => evaluateImportTweakMatch(profile, session, tw)).filter(Boolean);
 if (!tweaks && session && Array.isArray(session.importTweaks)) {
 session.importTweaks = analyzed;
 }
 return analyzed;
}
function setImportTweakStatus(profile, session, tweakId, status) {
 if (!profile || !session || !tweakId || !Array.isArray(session.importTweaks)) return null;
 if (!["pending", "kept", "removed"].includes(status)) return null;
 const tw = session.importTweaks.find(t => t && t.id === tweakId);
 if (!tw) return null;
 tw.status = status;
 const isActive = status !== "removed";
 const numVal = Number(tw.value);
 if (tw.category === "ability" && tw.mode === "override" && profile.scoreOverrides) {
 profile.scoreOverrides[tw.target] = isActive && Number.isFinite(numVal) ? numVal : null;
 } else if (tw.category === "hpMax") {
 if (tw.mode === "override") profile.hpOverride = isActive && Number.isFinite(numVal) ? numVal : null;
 else if (tw.mode === "bonus") {
 const spHp = speciesHpBonus(profile, session);
 profile.extraHpBonus = !isActive ? 0 : (status === "kept" ? (Number.isFinite(numVal) ? numVal : 0) : (numVal === spHp ? 0 : (Number.isFinite(numVal) ? numVal : 0)));
 }
 } else if (tw.category === "ac") {
 if (tw.mode === "override") profile.acOverride = isActive && Number.isFinite(numVal) ? numVal : null;
 else if (tw.mode === "bonus") profile.acBonus = isActive && Number.isFinite(numVal) ? numVal : 0;
 } else if (tw.category === "initiative") {
 if (tw.mode === "override") profile.initiativeOverride = isActive && Number.isFinite(numVal) ? numVal : null;
 else if (tw.mode === "bonus") profile.initiativeBonus = isActive && Number.isFinite(numVal) ? numVal : 0;
 } else if (tw.category === "unarmed" && profile.unarmedTweak) {
 if (tw.field === "dieSize") profile.unarmedTweak.dieSize = isActive ? (Number(tw.rawValue) || 0) : 0;
 else if (tw.field === "toHitBonus") profile.unarmedTweak.toHitBonus = isActive && Number.isFinite(numVal) ? numVal : 0;
 else if (tw.field === "toHitOverride") profile.unarmedTweak.toHitOverride = isActive && Number.isFinite(numVal) ? numVal : null;
 else if (tw.field === "damageBonus") profile.unarmedTweak.damageBonus = isActive && Number.isFinite(numVal) ? numVal : 0;
 else if (tw.field === "damageOverride") profile.unarmedTweak.damageOverride = isActive ? String(tw.value) : null;
 } else if (tw.category === "item" && tw.itemId && Array.isArray(session.equipped)) {
 const eq = session.equipped.find(i => i && i.id === tw.itemId);
 if (eq) {
 if (tw.field === "attackBonus") eq.attackBonus = isActive && Number.isFinite(numVal) ? numVal : 0;
 else if (tw.field === "toHitOverride") eq.toHitOverride = isActive && Number.isFinite(numVal) ? numVal : null;
 else if (tw.field === "damageBonus") eq.damageBonus = isActive && Number.isFinite(numVal) ? numVal : 0;
 else if (tw.field === "damageOverride") eq.damageOverride = isActive ? String(tw.value) : null;
 else if (tw.field === "acBonus") eq.acBonus = isActive && Number.isFinite(numVal) ? numVal : 0;
 else if (tw.field === "saveBonus") eq.saveBonus = isActive && Number.isFinite(numVal) ? numVal : 0;
 }
 }
 return tw;
}
function formatPrerequisiteChainNotice(res) {
 if (!res || !Array.isArray(res.missingPrereqs) || !res.missingPrereqs.length) return "";
 const plural = res.missingPrereqs.length > 1 ? "s" : "";
 return "Auto-unlocked prerequisite" + plural + ": " + res.missingPrereqs.join(" → ") + " (for " + res.target + ")";
}
function resolvePrerequisiteChain(kind, targetName, profile = null, session = null, opts = {}) {
 const rawKind = String(kind || "").trim();
 const normKind = (() => {
 const k = rawKind.toLowerCase();
 if (["power", "forcepower", "techpower", "forcepowers", "techpowers", "forceleveled", "techleveled", "forceatwill", "techatwill"].includes(k)) return "power";
 if (["maneuver", "maneuvers"].includes(k)) return "maneuver";
 if (["classoption", "classoptions", "customization", "classcustomizations"].includes(k)) return "classOption";
 if (["feat", "feats"].includes(k)) return "feat";
 return "combatOption";
 })();
 const budgetRaw = opts && opts.remainingBudget !== undefined && opts.remainingBudget !== null
 ? Number(opts.remainingBudget)
 : Infinity;
 const remainingBudget = Number.isFinite(budgetRaw) ? Math.max(0, budgetRaw) : Infinity;
 const emptyResult = (name, reason = "") => ({
 kind: normKind,
 target: String(name || "").trim(),
 alreadyOwned: false,
 chain: [],
 missingPrereqs: [],
 totalCost: 0,
 remainingBudget,
 budgetSufficient: true,
 nonChainUnmet: reason ? [reason] : [],
 canAutoUnlock: false,
 metDirectly: false,
 canSelect: false,
 reason,
 unlockNotice: ""
 });
 if (!targetName) return emptyResult("", "No target specified");
 const safeProfile = profile && typeof profile === "object" ? profile : null;
 const safeSession = session && typeof session === "object" ? session : {};
 const targetKey = normalizeName(targetName);
 const prereqsBypassed = opts?.ignorePrerequisites === true
 || (opts?.ignorePrerequisites !== false && isPrerequisitesDisabled(safeProfile, safeSession));
 const bypassedDirectResult = (resKind, recName) => {
 const budgetSufficient = 1 <= remainingBudget;
 return {
 kind: resKind,
 target: recName,
 alreadyOwned: false,
 chain: [recName],
 missingPrereqs: [],
 totalCost: 1,
 remainingBudget,
 budgetSufficient,
 nonChainUnmet: [],
 canAutoUnlock: false,
 metDirectly: budgetSufficient,
 canSelect: budgetSufficient,
 reason: budgetSufficient ? "" : "Cap reached (0 slots remaining)",
 unlockNotice: "",
 bypassed: true
 };
 };
 const alreadyOwnedResult = (resKind, recName, reason = "Already known") => ({
 kind: resKind, target: recName, alreadyOwned: true, chain: [], missingPrereqs: [],
 totalCost: 0, remainingBudget, budgetSufficient: true, nonChainUnmet: [],
 canAutoUnlock: false, metDirectly: false, canSelect: false, reason, unlockNotice: ""
 });
 const finalizeChainResult = (resKind, recName, chain, nonChainUnmet) => {
 const missingPrereqs = chain.slice(0, -1);
 const totalCost = chain.length;
 const budgetSufficient = totalCost <= remainingBudget;
 const metDirectly = missingPrereqs.length === 0 && nonChainUnmet.length === 0 && budgetSufficient;
 const canAutoUnlock = missingPrereqs.length > 0 && nonChainUnmet.length === 0 && budgetSufficient;
 let reason = "";
 if (nonChainUnmet.length) {
 const parts = [...nonChainUnmet];
 if (missingPrereqs.length) parts.push("Requires " + missingPrereqs.join(" → "));
 reason = parts.join(" · ");
 } else if (!budgetSufficient) {
 reason = missingPrereqs.length
 ? "Requires " + missingPrereqs.join(" → ") + " · Needs " + totalCost + " slots (" + remainingBudget + " remaining) to auto-unlock"
 : "Cap reached (0 slots remaining)";
 } else if (canAutoUnlock) {
 reason = "Auto-unlocks " + missingPrereqs.join(" → ") + " (" + totalCost + " slots)";
 }
 const res = {
 kind: resKind, target: recName, alreadyOwned: false, chain, missingPrereqs, totalCost,
 remainingBudget, budgetSufficient, nonChainUnmet, canAutoUnlock, metDirectly,
 canSelect: metDirectly || canAutoUnlock, reason, unlockNotice: ""
 };
 if (missingPrereqs.length) res.unlockNotice = formatPrerequisiteChainNotice(res);
 return res;
 };
 if (normKind === "power") {
 const allPowers = typeof SW5E_POWERS !== "undefined" && Array.isArray(SW5E_POWERS) ? SW5E_POWERS : [];
 const targetRec = allPowers.find(p => normalizeName(p?.name) === targetKey && (!opts.powerType || normalizeName(p.type) === normalizeName(opts.powerType)))
 || allPowers.find(p => normalizeName(p?.name) === targetKey);
 if (!targetRec) return emptyResult(targetName, "Power not found");
 const ownedSet = new Set(
 (opts && opts.ownedNames
 ? [...opts.ownedNames]
 : (safeProfile ? activePowerNames(safeProfile, safeSession) : (safeSession.powers || []))
 ).map(normalizeName)
 );
 const alreadyOwned = ownedSet.has(normalizeName(targetRec.name));
 if (alreadyOwned) {
 return alreadyOwnedResult("power", targetRec.name, "Already known");
 }
 if (prereqsBypassed) return bypassedDirectResult("power", targetRec.name);
 const visited = new Set();
 const chainRecs = [];
 const nonChainUnmet = [];
 const addUniqueReason = r => { if (r && !nonChainUnmet.includes(r)) nonChainUnmet.push(r); };
 const walkPower = rec => {
 const k = normalizeName(rec.name);
 if (visited.has(k)) return;
 visited.add(k);
 const prereqRaw = String(rec.prerequisite || "").trim();
 if (prereqRaw && !ownedSet.has(normalizeName(prereqRaw))) {
 const parentRec = allPowers.find(p => normalizeName(p?.name) === normalizeName(prereqRaw));
 if (parentRec) {
 walkPower(parentRec);
 } else {
 addUniqueReason("Requires " + prereqRaw);
 }
 }
 chainRecs.push(rec);
 };
 walkPower(targetRec);
 const casting = safeProfile ? castingStats(safeProfile, safeSession) : null;
 const restrictions = Array.isArray(opts.castingRestrictions)
 ? opts.castingRestrictions
 : (casting?.castingRestrictions || []);
 const isForceIns = restrictions.some(r => r && r.kind === "forceInsensitive");
 const isTechIns = restrictions.some(r => r && r.kind === "techInsensitive");
 for (const rec of chainRecs) {
 if (rec.type === "Force" && isForceIns) addUniqueReason("Blocked by Force-Insensitive");
 if (rec.type === "Tech" && isTechIns) addUniqueReason("Blocked by Tech-Insensitive");
 if (opts && opts.maxLevel !== undefined && opts.maxLevel !== null && Number.isFinite(Number(opts.maxLevel))) {
 const capLvl = Number(opts.maxLevel);
 if ((rec.level || 0) > capLvl) {
 addUniqueReason(capLvl === 0
 ? ("Requires an at-will " + rec.type.toLowerCase() + " power")
 : ("Requires Level " + rec.level + " " + rec.type.toLowerCase() + "casting"));
 }
 } else if ((rec.level || 0) > 0 && casting) {
 const maxLvl = rec.type === "Tech" ? casting.maxTechLevel : casting.maxForceLevel;
 if ((maxLvl > 0 && rec.level > maxLvl) || (maxLvl === 0 && opts.enforceZeroMaxLevel)) {
 addUniqueReason("Requires Level " + rec.level + " " + rec.type.toLowerCase() + "casting");
 }
 }
 if (typeof opts.checkNonChain === "function") {
 const extra = opts.checkNonChain(rec);
 if (extra && !extra.met && extra.reason) addUniqueReason(extra.reason);
 }
 }
 const chain = chainRecs.map(r => r.name);
 return finalizeChainResult("power", targetRec.name, chain, nonChainUnmet);
 }
 if (normKind === "maneuver") {
 const allMan = typeof SW5E_MANEUVERS !== "undefined" && Array.isArray(SW5E_MANEUVERS) ? SW5E_MANEUVERS : [];
 const targetRec = allMan.find(m => normalizeName(m?.name) === targetKey);
 if (!targetRec) return emptyResult(targetName, "Maneuver not found");
 const ownedSet = new Set(
 (opts && opts.ownedNames ? [...opts.ownedNames] : (safeSession.maneuvers || [])).map(normalizeName)
 );
 if (ownedSet.has(normalizeName(targetRec.name))) {
 return alreadyOwnedResult("maneuver", targetRec.name, "Already known");
 }
 if (prereqsBypassed) return bypassedDirectResult("maneuver", targetRec.name);
 const visited = new Set();
 const chainRecs = [];
 const nonChainUnmet = [];
 const addUniqueReason = r => { if (r && !nonChainUnmet.includes(r)) nonChainUnmet.push(r); };
 const walkManeuver = rec => {
 const k = normalizeName(rec.name);
 if (visited.has(k)) return;
 visited.add(k);
 const raw = String(rec.prerequisite || "").trim();
 if (raw && /\bmaneuver$/i.test(raw)) {
 let reqName = raw.replace(/\s+maneuver$/i, "").trim();
 if (normalizeName(reqName) === normalizeName(rec.name)) {
 reqName = reqName.replace(/\s*\((?:Improved|Greater)\)$/i, "").trim();
 }
 if (reqName && !ownedSet.has(normalizeName(reqName))) {
 const parentRec = allMan.find(m => normalizeName(m?.name) === normalizeName(reqName));
 if (parentRec) {
 walkManeuver(parentRec);
 } else {
 addUniqueReason("Requires " + reqName);
 }
 }
 }
 chainRecs.push(rec);
 };
 walkManeuver(targetRec);
 const chainNames = chainRecs.map(r => r.name);
 const tempSession = {
 ...safeSession,
 maneuvers: [...new Set([...(safeSession.maneuvers || []), ...chainNames])]
 };
 for (const rec of chainRecs) {
 if (typeof opts.checkNonChain === "function") {
 const extra = opts.checkNonChain(rec);
 if (extra && !extra.met && extra.reason) addUniqueReason(extra.reason);
 } else if (typeof checkCombatOptionPrerequisite === "function") {
 const chk = checkCombatOptionPrerequisite(safeProfile, tempSession, null, rec);
 if (chk && !chk.met && chk.reason) addUniqueReason(chk.reason);
 }
 }
 return finalizeChainResult("maneuver", targetRec.name, chainNames, nonChainUnmet);
 }
 if (normKind === "classOption") {
 const allOpts = typeof SW5E_CLASS_OPTIONS !== "undefined" && Array.isArray(SW5E_CLASS_OPTIONS) ? SW5E_CLASS_OPTIONS : [];
 const clsNorm = normalizeName(opts.className || safeProfile?.className || "");
 const targetRec = (clsNorm ? allOpts.find(o => normalizeName(o?.name) === targetKey && normalizeName(o?.className) === clsNorm) : null)
 || allOpts.find(o => normalizeName(o?.name) === targetKey);
 if (!targetRec) return emptyResult(targetName, "Customization not found");
 const ownedSet = new Set(
 (opts && opts.ownedNames ? [...opts.ownedNames] : (safeSession.classOptions || [])).map(normalizeName)
 );
 if (!targetRec.repeatable && ownedSet.has(normalizeName(targetRec.name))) {
 return alreadyOwnedResult("classOption", targetRec.name, "Already owned");
 }
 if (prereqsBypassed) return bypassedDirectResult("classOption", targetRec.name);
 const visited = new Set();
 const chainRecs = [];
 const nonChainUnmet = [];
 const addUniqueReason = r => { if (r && !nonChainUnmet.includes(r)) nonChainUnmet.push(r); };
 const optClsNorm = normalizeName(targetRec.className || opts.className || "");
 const walkClassOpt = rec => {
 const k = normalizeName(rec.name);
 if (visited.has(k)) return;
 visited.add(k);
 const raw = String(rec.prerequisite || "").trim();
 if (raw) {
 const parts = raw.split(",").map(p => p.trim()).filter(Boolean);
 for (const part of parts) {
 if (/^\d+(?:st|nd|rd|th)\s+level$/i.test(part)) continue;
 if (ownedSet.has(normalizeName(part))) continue;
 const parentRec = allOpts.find(o => normalizeName(o?.name) === normalizeName(part) && (!optClsNorm || normalizeName(o?.className) === optClsNorm))
 || allOpts.find(o => normalizeName(o?.name) === normalizeName(part));
 if (parentRec) {
 walkClassOpt(parentRec);
 }
 }
 }
 chainRecs.push(rec);
 };
 walkClassOpt(targetRec);
 const chainNames = chainRecs.map(r => r.name);
 const tempSession = {
 ...safeSession,
 classOptions: [...new Set([...(safeSession.classOptions || []), ...chainNames])]
 };
 const effProfile = safeProfile
 ? (Number.isFinite(Number(opts.classLevel))
 ? { ...safeProfile, level: Number(opts.classLevel), classes: [{ name: targetRec.className || safeProfile.className || "", levels: Number(opts.classLevel) }] }
 : safeProfile)
 : (opts.className || targetRec.className
 ? { className: opts.className || targetRec.className, level: Number.isFinite(Number(opts.classLevel)) ? Number(opts.classLevel) : 1 }
 : null);
 for (const rec of chainRecs) {
 if (typeof opts.checkNonChain === "function") {
 const extra = opts.checkNonChain(rec);
 if (extra && !extra.met && extra.reason) addUniqueReason(extra.reason);
 } else if (typeof checkClassOptionPrerequisite === "function") {
 const chk = checkClassOptionPrerequisite(effProfile, tempSession, rec);
 if (chk && !chk.met && chk.reason) addUniqueReason(chk.reason);
 }
 }
 return finalizeChainResult("classOption", targetRec.name, chainNames, nonChainUnmet);
 }
 if (normKind === "feat") {
 const allFeats = typeof SW5E_FEATS !== "undefined" && Array.isArray(SW5E_FEATS) ? SW5E_FEATS : [];
 const targetRec = allFeats.find(f => normalizeName(f?.name) === targetKey);
 if (!targetRec) return emptyResult(targetName, "Feat not found");
 const ownedList = opts && Array.isArray(opts.ownedNames)
 ? opts.ownedNames.filter(Boolean)
 : (Array.isArray(safeSession.feats) ? safeSession.feats.map(f => (typeof f === "string" ? f : f?.name)).filter(Boolean) : []);
 const ownedSet = new Set(ownedList.map(normalizeName));
 const repeatable = isRepeatableFeat(targetRec);
 const ownedCount = ownedList.filter(n => normalizeName(n) === normalizeName(targetRec.name)).length;
 const atMaxRepeats = Boolean(targetRec.maxCount && ownedCount >= targetRec.maxCount);
 if ((!repeatable && ownedCount > 0) || atMaxRepeats) {
 return alreadyOwnedResult("feat", targetRec.name, "Already owned");
 }
 if (prereqsBypassed) return bypassedDirectResult("feat", targetRec.name);
 const visited = new Set();
 const chainRecs = [];
 const nonChainUnmet = [];
 const addUniqueReason = r => { if (r && !nonChainUnmet.includes(r)) nonChainUnmet.push(r); };
 const walkFeat = rec => {
 const k = normalizeName(rec.name);
 if (visited.has(k)) return;
 visited.add(k);
 const raw = String(rec.prerequisite || "").trim();
 if (raw) {
 const segments = raw.split(";").map(s => s.trim()).filter(Boolean);
 for (const seg of segments) {
 for (const part of seg.split(",").map(p => p.trim()).filter(Boolean)) {
 const featM = part.match(/^(.+)\s+feat$/i);
 if (!featM) continue;
 const reqName = featM[1].trim();
 if (!reqName || ownedSet.has(normalizeName(reqName))) continue;
 const parentRec = allFeats.find(f => normalizeName(f?.name) === normalizeName(reqName));
 if (parentRec) {
 walkFeat(parentRec);
 } else {
 addUniqueReason("Requires " + reqName + " feat");
 }
 }
 }
 }
 chainRecs.push(rec);
 };
 walkFeat(targetRec);
 const chainNames = chainRecs.map(r => r.name);
 const tempFeats = Array.isArray(safeSession.feats) ? [...safeSession.feats] : [];
 const tempFeatKeys = new Set(tempFeats.map(f => normalizeName(typeof f === "string" ? f : f?.name)));
 for (const nm of [...ownedList, ...chainNames]) {
 const nk = normalizeName(nm);
 if (nk && !tempFeatKeys.has(nk)) {
 tempFeatKeys.add(nk);
 tempFeats.push({ name: nm });
 }
 }
 const tempSession = { ...safeSession, feats: tempFeats };
 const effProfile = safeProfile
 ? (opts && opts.level !== undefined && opts.level !== null && Number.isFinite(Number(opts.level))
 ? { ...safeProfile, level: Number(opts.level) }
 : safeProfile)
 : {
 level: (opts && opts.level !== undefined && opts.level !== null && Number.isFinite(Number(opts.level)))
 ? Number(opts.level)
 : 1,
 scores: {},
 baseScores: {}
 };
 for (const rec of chainRecs) {
 if (typeof opts.checkNonChain === "function") {
 const extra = opts.checkNonChain(rec, chainNames);
 if (extra && !extra.met && extra.reason) addUniqueReason(extra.reason);
 } else if (typeof checkFeatPrerequisite === "function") {
 const chk = checkFeatPrerequisite(effProfile, tempSession, rec);
 if (chk && !chk.met && chk.reason) addUniqueReason(chk.reason);
 }
 }
 return finalizeChainResult("feat", targetRec.name, chainNames, nonChainUnmet);
 }
 const pools = [
 ...(typeof SW5E_FIGHTING_STYLES !== "undefined" ? SW5E_FIGHTING_STYLES : []),
 ...(typeof SW5E_FIGHTING_MASTERIES !== "undefined" ? SW5E_FIGHTING_MASTERIES : []),
 ...(typeof SW5E_LIGHTSABER_FORMS !== "undefined" ? SW5E_LIGHTSABER_FORMS : [])
 ];
 const entry = pools.find(e => normalizeName(e?.name) === targetKey);
 if (!entry) return emptyResult(targetName, "Option not found");
 const ownedCombatSet = new Set(
 (opts && Array.isArray(opts.ownedNames)
 ? opts.ownedNames
 : [
 ...(safeSession.fightingStyles || []),
 ...(safeSession.fightingMasteries || []),
 ...(safeSession.lightsaberForms || [])
 ]
 ).map(normalizeName)
 );
 if (ownedCombatSet.has(normalizeName(entry.name))) {
 return alreadyOwnedResult("combatOption", entry.name, "Already known");
 }
 if (prereqsBypassed) return bypassedDirectResult("combatOption", entry.name);
 const chk = typeof opts.checkNonChain === "function"
 ? opts.checkNonChain(entry)
 : (checkCombatOptionPrerequisite(safeProfile, safeSession, null, entry));
 const nonChainUnmet = chk && !chk.met && chk.reason ? [chk.reason] : [];
 const budgetSufficient = 1 <= remainingBudget;
 const metDirectly = nonChainUnmet.length === 0 && budgetSufficient;
 return {
 kind: "combatOption",
 target: entry.name,
 alreadyOwned: false,
 chain: [entry.name],
 missingPrereqs: [],
 totalCost: 1,
 remainingBudget,
 budgetSufficient,
 nonChainUnmet,
 canAutoUnlock: false,
 metDirectly,
 canSelect: metDirectly,
 reason: nonChainUnmet.length ? nonChainUnmet.join(" · ") : (!budgetSufficient ? "Cap reached (0 slots remaining)" : ""),
 unlockNotice: ""
 };
}
const SW5E_COMPANION_NATURES = [
 "Beast",
 "Droid",
 "Humanoid",
 "Tracker Droid",
 "Turret"
];
const SW5E_COMPANION_NATURE_SPECS = Object.freeze({
 beast: Object.freeze({
 kind: "beast",
 label: "Beast",
 source: "Expanded Content",
 imageUrl: "assets/artwork/companions/beast.webp",
 prerequisite: "Proficiency in Animal Handling",
 creatureType: "beast",
 encounterForm: "Beasts and Monstrosities",
 size: "Tiny",
 hitDieSize: 4,
 speed: 20,
 acMode: "unarmored",
 standardArray: [16, 14, 12, 10, 8],
 fixedScores: { Intelligence: 6 },
 defaultScores: { Strength: 14, Dexterity: 16, Constitution: 12, Intelligence: 6, Wisdom: 10, Charisma: 8 },
 damageResistances: [],
 damageVulnerabilities: [],
 conditionImmunities: [],
 forceInsensitive: false,
 droidSystems: false,
 languages: ["understands simple commands in two languages and hand signals (cannot speak)"],
 summary: "Tiny beast (1d4 Hit Die, 20 ft., AC 10 + Dexterity, 1d4 kinetic natural weapon; Intelligence 6 + 16/14/12/10/8 array). Scales with your level and proficiency bonus via the Follower table."
 }),
 droid: Object.freeze({
 kind: "droid",
 label: "Droid",
 source: "Expanded Content",
 imageUrl: "assets/artwork/companions/droid.webp",
 prerequisite: "Proficiency with astrotech's implements",
 creatureType: "droid",
 encounterForm: "Droids",
 size: "Small",
 droidClass: "Class II",
 hitDieSize: 6,
 speed: 25,
 acMode: "unarmored",
 standardArray: [16, 14, 14, 12, 10, 8],
 fixedScores: {},
 defaultScores: { Strength: 10, Dexterity: 14, Constitution: 14, Intelligence: 16, Wisdom: 12, Charisma: 8 },
 damageResistances: ["necrotic", "poison", "psychic"],
 damageVulnerabilities: ["ion"],
 conditionImmunities: ["poisoned", "diseased"],
 forceInsensitive: true,
 droidSystems: true,
 languages: ["Binary", "understands Galactic Basic and one other language (cannot speak)"],
 summary: "Class I–V droid (1d6 Class II / 1d8 Class I/III/IV/V Hit Die, AC 10 + Dexterity, necrotic/poison/psychic resistance, ion vulnerability, Force Insensitive). Scales with your level and proficiency bonus via the Follower table."
 }),
 humanoid: Object.freeze({
 kind: "humanoid",
 label: "Humanoid",
 source: "Expanded Content",
 imageUrl: "assets/artwork/companions/humanoid.webp",
 prerequisite: "Proficiency in Intimidation or Persuasion",
 creatureType: "humanoid",
 encounterForm: "Humanoids",
 size: "Medium",
 hitDieSize: 8,
 speed: 30,
 acMode: "unarmored",
 standardArray: [16, 14, 14, 12, 10, 8],
 fixedScores: {},
 defaultScores: { Strength: 12, Dexterity: 16, Constitution: 14, Intelligence: 10, Wisdom: 14, Charisma: 8 },
 damageResistances: [],
 damageVulnerabilities: [],
 conditionImmunities: [],
 forceInsensitive: false,
 droidSystems: false,
 languages: ["Galactic Basic", "one additional language"],
 summary: "Tiny (1d4, 20 ft.), Small (1d6, 25 ft.), or Medium (1d8, 30 ft.) humanoid companion (AC 10 + Dexterity, 16/14/14/12/10/8 array). Scales with your level and proficiency bonus via the Follower table."
 }),
 tracker_droid: Object.freeze({
 kind: "tracker_droid",
 label: "Tracker Droid",
 source: "Expanded Content",
 imageUrl: "assets/artwork/companions/tracker_droid.webp",
 prerequisite: "The ability to cast tech powers",
 creatureType: "droid",
 encounterForm: "Droids",
 size: "Tiny",
 hitDieSize: 4,
 speed: 20,
 acMode: "unarmored",
 standardArray: [16, 14, 12, 10, 8, 6],
 fixedScores: {},
 defaultScores: { Strength: 6, Dexterity: 16, Constitution: 12, Intelligence: 14, Wisdom: 10, Charisma: 8 },
 damageResistances: ["necrotic", "poison", "psychic"],
 damageVulnerabilities: ["ion"],
 conditionImmunities: ["poisoned", "diseased"],
 forceInsensitive: true,
 droidSystems: true,
 languages: ["Binary", "understands Galactic Basic and one other language (cannot speak)"],
 summary: "Tiny tracker droid (1d4 Hit Die, 20 ft., AC 10 + Dexterity, integrated finesse shockprod, valid target of tracker droid interface, necrotic/poison/psychic resistance, ion vulnerability). Scales with your level and proficiency bonus."
 }),
 turret: Object.freeze({
 kind: "turret",
 label: "Turret",
 source: "Expanded Content",
 imageUrl: "assets/artwork/companions/turret.webp",
 prerequisite: "Proficiency with artillerist's kit",
 creatureType: "construct",
 encounterForm: "Vehicles and Emplacements",
 size: "Small",
 hitDieSize: 6,
 speed: 25,
 acMode: "pcIntelligence",
 standardArray: [16, 14, 12, 8],
 fixedScores: { Charisma: 6 },
 defaultScores: { Strength: 12, Dexterity: 16, Constitution: 14, Intelligence: 14, Wisdom: 8, Charisma: 6 },
 damageResistances: ["necrotic", "poison", "psychic"],
 damageVulnerabilities: ["ion"],
 conditionImmunities: ["poisoned", "diseased"],
 forceInsensitive: true,
 droidSystems: true,
 languages: ["—"],
 summary: "Small portable construct (1d6 Hit Die, 25 ft. deployed / your speed undeployed, AC equals your Intelligence score, integrated vibroweapon 1d8 kinetic and blaster 1d6 energy/kinetic, remote control 120 ft.)."
 })
});
function normalizeCompanionKind(rawKind) {
 const s = String(rawKind || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
 if (!s) return "custom";
 if (s === "tracker_droid" || s === "trackerdroid" || (s.includes("tracker") && s.includes("droid"))) return "tracker_droid";
 if (s === "droid" || s.includes("droid")) return "droid";
 if (s === "turret" || s.includes("turret")) return "turret";
 if (s === "beast" || s.includes("beast")) return "beast";
 if (s === "humanoid" || s.includes("humanoid")) return "humanoid";
 return "custom";
}
function companionNatureSpec(rawKind) {
 const k = normalizeCompanionKind(rawKind);
 return SW5E_COMPANION_NATURE_SPECS[k] || null;
}
function companionBondRadius(level) {
 const lvl = Math.max(1, Math.min(20, Math.floor(Number(level) || 1)));
 if (lvl >= 17) return 60;
 if (lvl >= 11) return 30;
 return 10;
}
function _companionKindDisplayLabel(kind) {
 const k = normalizeCompanionKind(kind);
 if (k === "tracker_droid") return "Tracker Droid";
 if (k === "droid") return "Droid";
 if (k === "beast") return "Beast";
 if (k === "turret") return "Turret";
 if (k === "humanoid") return "Humanoid";
 const raw = String(kind || "").trim();
 return raw ? raw.charAt(0).toUpperCase() + raw.slice(1) : "Companion";
}
function resolveBuildCompanionGrants(profile, session = null) {
 if (!profile || profile.isStatblock) return [];
 const raw = resolveCombatEffects(profile, session)?.companionGrants || [];
 if (!raw.length) return [];
 const norm = s => (normalizeName(s));
 const feats = Array.isArray(session?.feats) ? session.feats : [];
 const byKey = new Map();
 const out = [];
 for (let i = 0; i < raw.length; i++) {
 const g = raw[i];
 if (!g || typeof g !== "object") continue;
 if (g.source?.kind === "power") continue;
 const sourceName = String(g.sourceName || g.source?.name || "Feature").trim();
 const rawKind = String(g.kind || "").trim();
 let resolvedKind = "";
 let unresolvedGrantChoice = false;
 if (rawKind === "$choice" || rawKind.toLowerCase() === "chosen") {
 const matchedFeat = feats.find(f => f && typeof f === "object" && norm(f.name) === norm(sourceName) && String(f.choice || "").trim());
 if (matchedFeat) {
 resolvedKind = normalizeCompanionKind(matchedFeat.choice);
 } else {
 unresolvedGrantChoice = true;
 resolvedKind = "custom";
 }
 } else {
 resolvedKind = normalizeCompanionKind(rawKind);
 }
 const kindLabel = _companionKindDisplayLabel(resolvedKind);
 let name = String(g.name || "").trim() || (kindLabel + " Companion");
 if (name.includes("$choice")) name = name.replace(/\$choice/g, kindLabel);
 const extraTraits = Number.isFinite(Number(g.extraTraits)) && Number(g.extraTraits) >= 0 ? Math.floor(Number(g.extraTraits)) : 0;
 const overPbPenalty = (g.overPbPenalty && typeof g.overPbPenalty === "object" && g.overPbPenalty.pool)
 ? { pool: String(g.overPbPenalty.pool), amountPerTrait: Math.max(0, Number(g.overPbPenalty.amountPerTrait) || 0) }
 : null;
 const dedupeKey = `${norm(sourceName)}|${resolvedKind}|${norm(name)}`;
 const existing = byKey.get(dedupeKey);
 if (existing) {
 if (extraTraits > existing.extraTraits) existing.extraTraits = extraTraits;
 if (!existing.overPbPenalty && overPbPenalty) existing.overPbPenalty = overPbPenalty;
 continue;
 }
 const entry = {
 id: `build-grant-${i}-${resolvedKind.replace(/[^a-z0-9]+/g, "-")}`,
 kind: resolvedKind,
 kindLabel,
 name,
 sourceName,
 sourceKind: String(g.source?.kind || ""),
 unresolvedGrantChoice,
 extraTraits,
 bondRadius: Number.isFinite(Number(g.bondRadius)) && Number(g.bondRadius) > 0 ? Number(g.bondRadius) : 0,
 overPbPenalty
 };
 byKey.set(dedupeKey, entry);
 out.push(entry);
 }
 return out;
}
function matchBuildCompanionGrant(companion, grants) {
 if (!companion || !Array.isArray(grants) || !grants.length) return null;
 const norm = s => (normalizeName(s));
 const cSource = norm(companion.grantSource);
 const cKind = normalizeCompanionKind(companion.kind);
 if (cSource) {
 const exact = grants.find(g => g && !g.unresolvedGrantChoice && norm(g.sourceName) === cSource && (g.kind === "custom" || g.kind === cKind));
 if (exact) return exact;
 const bySource = grants.find(g => g && !g.unresolvedGrantChoice && norm(g.sourceName) === cSource);
 if (bySource) return bySource;
 }
 if (companion.sourceType === "grant" || (grants.length === 1 && companion.scaleWithPc && companion.hpScalingMode === "hitDie")) {
 const byKind = grants.find(g => g && !g.unresolvedGrantChoice && g.kind === cKind);
 if (byKind) return byKind;
 }
 return null;
}
function companionTraitSubChoiceSpec(trait) {
 if (!trait || typeof trait !== "object") return null;
 if (trait.choiceSpec && typeof trait.choiceSpec === "object") {
 const count = Math.max(1, Math.floor(Number(trait.choiceSpec.count) || 1));
 return {
 kind: String(trait.choiceSpec.kind || "choice"),
 count,
 label: String(trait.choiceSpec.label || trait.name || "Choice")
 };
 }
 const effs = Array.isArray(trait.effects) ? trait.effects : [];
 for (const ef of effs) {
 if (!ef || typeof ef !== "object" || ef.type !== "proficiency") continue;
 if (ef.kind === "skillOrTool") {
 return {
 kind: "skillOrTool",
 count: Math.max(1, Math.floor(Number(ef.count) || 1)),
 label: "Skill or Tool"
 };
 }
 if (ef.kind === "language" && Number(ef.count) > 0) {
 return {
 kind: "language",
 count: Math.max(1, Math.floor(Number(ef.count))),
 label: "Language"
 };
 }
 const targetLower = String(ef.target || "").toLowerCase();
 if (targetLower.includes("chosen") || targetLower.includes("$choice")) {
 return {
 kind: String(ef.kind || "choice"),
 count: Math.max(1, Math.floor(Number(ef.count) || 1)),
 label: String(ef.target || trait.name || "Choice")
 };
 }
 }
 return null;
}
function evaluateCompanionTraitSubChoices(companion) {
 if (!companion || typeof companion !== "object") return [];
 const selectedTraits = resolveCompanionSelectedTraits(companion);
 if (!selectedTraits.length) return [];
 const byTraitId = new Map();
 for (const tr of selectedTraits) {
 const spec = companionTraitSubChoiceSpec(tr);
 if (!spec) continue;
 const tid = String(tr._selectedTraitId || tr.id || "").trim();
 if (!tid) continue;
 const prev = byTraitId.get(tid);
 if (prev) {
 prev.requiredCount += spec.count;
 prev.instanceCount += 1;
 } else {
 byTraitId.set(tid, {
 traitId: tid,
 traitName: String(tr.name || tid),
 kind: spec.kind,
 label: spec.label,
 requiredCount: spec.count,
 instanceCount: 1
 });
 }
 }
 const choiceMap = (companion.traitChoices && typeof companion.traitChoices === "object")
 ? companion.traitChoices
 : {};
 const results = [];
 for (const entry of byTraitId.values()) {
 const rawVal = choiceMap[entry.traitId];
 const selectedChoices = Array.isArray(rawVal)
 ? rawVal.map(v => String(v || "").trim()).filter(Boolean)
 : (typeof rawVal === "string" && rawVal.trim() ? [rawVal.trim()] : []);
 results.push({
 ...entry,
 selectedChoices,
 remaining: Math.max(0, entry.requiredCount - selectedChoices.length),
 overCap: Math.max(0, selectedChoices.length - entry.requiredCount)
 });
 }
 return results;
}
function computeCompanionOverPbPenalties(profile, session = null) {
 const empty = { forcePoints: 0, techPoints: 0, hitDice: 0, maxHp: 0, details: [] };
 if (!profile || profile.isStatblock || !session || !Array.isArray(session.companions) || !session.companions.length) {
 return empty;
 }
 const pcLevel = Math.max(1, Math.min(20, Math.floor(Number(profile.level) || 1)));
 const pcPb = Number.isFinite(Number(profile.proficiency))
 ? Number(profile.proficiency)
 : (Math.floor((pcLevel - 1) / 4) + 2);
 let cachedGrants = null;
 let forcePoints = 0;
 let techPoints = 0;
 let hitDice = 0;
 let maxHp = 0;
 const details = [];
 for (const c of session.companions) {
 if (!c || typeof c !== "object") continue;
 const selectedCount = Array.isArray(c.selectedTraits) ? c.selectedTraits.length : 0;
 const effPb = c.scaleWithPc ? pcPb : (Number(c.statblock?.proficiencyBonus) || 2);
 const overCount = Math.max(0, selectedCount - effPb);
 if (overCount <= 0) continue;
 let pen = c.overPbPenalty && typeof c.overPbPenalty === "object" && c.overPbPenalty.pool ? c.overPbPenalty : null;
 if (!pen) {
 if (cachedGrants === null) cachedGrants = resolveBuildCompanionGrants(profile, session);
 const matched = matchBuildCompanionGrant(c, cachedGrants);
 if (matched?.overPbPenalty?.pool) pen = matched.overPbPenalty;
 }
 if (!pen || !pen.pool) continue;
 const per = Math.max(0, Number(pen.amountPerTrait) || 0);
 const total = overCount * per;
 if (total <= 0) continue;
 if (pen.pool === "forcePoints") forcePoints += total;
 else if (pen.pool === "techPoints") techPoints += total;
 else if (pen.pool === "hitDice") hitDice += total;
 else if (pen.pool === "maxHp") maxHp += total;
 details.push({
 companionId: c.id || "",
 companionName: c.name || "Companion",
 pool: pen.pool,
 overCount,
 amountPerTrait: per,
 total
 });
 }
 return { forcePoints, techPoints, hitDice, maxHp, details };
}
function computeCompanionFollowerProgression(level, opts = {}) {
 const lvl = Math.max(1, Math.min(20, Math.floor(Number(level) || 1)));
 const pb = Math.floor((lvl - 1) / 4) + 2;
 const baseTraits = 2 + Math.floor((lvl - 1) / 4);
 const extraTraits = Math.max(0, Math.floor(Number(opts?.extraTraits) || 0));
 const totalTraits = baseTraits + extraTraits;
 const traitsOverPb = Math.max(0, totalTraits - pb);
 const hasHelpful = lvl >= 2;
 const hasCompanionClass = lvl >= 3;
 const classFeatureCount = [3, 7, 11, 15, 18].filter(n => lvl >= n).length;
 const asiCount = [4, 8, 12, 16, 19].filter(n => lvl >= n).length;
 const expertiseCount = (lvl >= 14 ? 2 : (lvl >= 6 ? 1 : 0));
 const hasCompanionFreedom = lvl >= 10;
 const hasFeat = lvl >= 10;
 const hasCapstone = lvl >= 20;
 const bondRadius = Number.isFinite(Number(opts?.bondRadius)) && Number(opts.bondRadius) > 0
 ? Number(opts.bondRadius)
 : companionBondRadius(lvl);
 const actionEconomyMode = hasCompanionFreedom ? "independent" : "bonusActionDirected";
 const actionEconomySummary = hasCompanionFreedom
 ? "Companion Freedom (L10+): acts independently without requiring your bonus action."
 : "Requires your bonus action to direct; otherwise can only take Dash, Dodge, Disengage, Guard, or Hide.";
 return {
 level: lvl,
 pb,
 baseTraits,
 extraTraits,
 totalTraits,
 traitsOverPb,
 hasHelpful,
 hasCompanionClass,
 classFeatureCount,
 asiCount,
 expertiseCount,
 hasCompanionFreedom,
 hasFeat,
 hasCapstone,
 bondRadius,
 actionEconomyMode,
 actionEconomySummary,
 initiativeRule: "Both you and your companion roll initiative and act together on the lesser result."
 };
}
function computeCompanionMaxHp(companion, profile = null, opts = {}) {
 const sb = companion?.statblock || {};
 const isPc = Boolean(profile && !profile.isStatblock);
 const scaleWithPc = Boolean(companion?.scaleWithPc && isPc);
 const pcLevel = isPc ? Math.max(1, Math.min(20, Math.floor(Number(profile.level) || 1))) : 1;
 const sm = (companion?.statModifiers && typeof companion.statModifiers === "object") ? companion.statModifiers : {};
 const manualHpMax = Number(sm.hpMax) || 0;
 const signed = n => {
 const v = Number(n) || 0;
 return v >= 0 ? "+ " + v : "\u2212 " + Math.abs(v);
 };
 if (companion?.hpScalingMode === "hitDie") {
 const spec = companionNatureSpec(companion.kind);
 const dieSize = Math.max(4, Math.min(12, Math.floor(Number(companion.hitDieSize) || spec?.hitDieSize || 6)));
 const baseCon = Number(sb.scores?.Constitution);
 const conAdj = Number(sm["ability:Constitution"]) || 0;
 const effCon = Number.isFinite(opts?.effectiveCon)
 ? Number(opts.effectiveCon)
 : Math.max(1, (Number.isFinite(baseCon) ? baseCon : 10) + conAdj);
 const conMod = Math.floor((effCon - 10) / 2);
 const level = scaleWithPc ? pcLevel : 1;
 const avgPerLevel = Math.floor(dieSize / 2) + 1;
 const level1Hp = Math.max(1, dieSize + conMod);
 const perHigherLevel = Math.max(1, avgPerLevel + conMod);
 const higherLevels = Math.max(0, level - 1);
 const effectHpBonus = Number(opts?.effectHpBonus) || 0;
 const baseTotal = level1Hp + higherLevels * perHigherLevel;
 const maxHp = Math.max(1, baseTotal + effectHpBonus + manualHpMax);
 const conStr = conMod >= 0 ? `+ ${conMod}` : `\u2212 ${Math.abs(conMod)}`;
 const formulaNote = higherLevels > 0
 ? `${level}d${dieSize}: (${dieSize} ${conStr}) + ${higherLevels} × (${avgPerLevel} ${conStr})${effectHpBonus ? ` ${signed(effectHpBonus)}` : ""}${manualHpMax ? ` ${signed(manualHpMax)}` : ""} = ${maxHp}`
 : `1d${dieSize}: ${dieSize} ${conStr}${effectHpBonus ? ` ${signed(effectHpBonus)}` : ""}${manualHpMax ? ` ${signed(manualHpMax)}` : ""} = ${maxHp}`;
 return {
 mode: "hitDie",
 maxHp,
 baseHp: baseTotal,
 hitDieSize: dieSize,
 level,
 conMod,
 avgPerLevel,
 level1Hp,
 perHigherLevel,
 effectHpBonus,
 manualHpMax,
 hitDiceNotation: `${level}d${dieSize}`,
 formulaNote
 };
 }
 const effectHpBonus = Number(opts?.effectHpBonus) || 0;
 const baseHp = Math.max(1, Number(sb.hp?.average) || 1);
 const hpPerPcLevel = scaleWithPc ? Math.max(0, Number(companion?.hpPerPcLevel) || 0) : 0;
 const maxHp = Math.max(1, baseHp + (hpPerPcLevel > 0 ? pcLevel * hpPerPcLevel : 0) + effectHpBonus + manualHpMax);
 const formulaNote = hpPerPcLevel > 0
 ? `Base ${baseHp} + ${pcLevel} × ${hpPerPcLevel}${effectHpBonus ? ` ${signed(effectHpBonus)}` : ""}${manualHpMax ? ` ${signed(manualHpMax)}` : ""} = ${maxHp}`
 : (sb.hp?.formula ? `${baseHp} (${sb.hp.formula})${effectHpBonus ? ` ${signed(effectHpBonus)}` : ""}${manualHpMax ? ` ${signed(manualHpMax)}` : ""}` : `${maxHp} HP`);
 return {
 mode: "flat",
 maxHp,
 baseHp,
 hitDieSize: 0,
 level: pcLevel,
 conMod: 0,
 avgPerLevel: 0,
 level1Hp: baseHp,
 perHigherLevel: hpPerPcLevel,
 effectHpBonus,
 manualHpMax,
 hitDiceNotation: sb.hp?.formula || "",
 formulaNote
 };
}
function resolveCompanionSelectedTraits(companion) {
 if (!companion || typeof companion !== "object") return [];
 const ids = Array.isArray(companion.selectedTraits) ? companion.selectedTraits : [];
 if (!ids.length) return [];
 const snaps = (companion.selectedTraitSnapshots && typeof companion.selectedTraitSnapshots === "object")
 ? companion.selectedTraitSnapshots
 : null;
 const out = [];
 for (let i = 0; i < ids.length; i++) {
 const id = String(ids[i] || "").trim();
 if (!id) continue;
 let tr = null;
 if (typeof findCompanionTrait === "function") {
 tr = findCompanionTrait(id, companion.kind);
 }
 if (!tr && snaps && snaps[id]) {
 tr = snaps[id];
 }
 if (!tr) continue;
 out.push({
 ...structuredClone(tr),
 _selectedTraitId: tr.id || id,
 _selectedInstanceIdx: i
 });
 }
 return out;
}
function _formatCompanionOverPbPenaltyLabel(overPbCount, pen) {
 if (!overPbCount || !pen || !pen.pool) return "";
 const per = Math.max(0, Number(pen.amountPerTrait) || 0);
 const total = overPbCount * per;
 if (total <= 0) return "";
 if (pen.pool === "forcePoints") return `−${total} Max Force Point${total === 1 ? "" : "s"}`;
 if (pen.pool === "techPoints") return `−${total} Max Tech Point${total === 1 ? "" : "s"}`;
 if (pen.pool === "hitDice") return `−${total} Available Hit Di${total === 1 ? "e" : "ce"}`;
 if (pen.pool === "maxHp") return `−${total} Max HP`;
 return "";
}
function computeCompanionTraitBudget(companion, progression, effectivePb, opts = null) {
 const selectedIds = Array.isArray(companion?.selectedTraits) ? companion.selectedTraits : [];
 const selectedCount = selectedIds.length;
 const baseTraits = Number(progression?.baseTraits) || Math.max(2, Number(effectivePb) || 2);
 const extraTraits = Math.max(0, Number(progression?.extraTraits) || 0);
 const totalTraits = Math.max(1, Number(progression?.totalTraits) || (baseTraits + extraTraits));
 const pb = Math.max(2, Number(effectivePb) || 2);
 const overPbCount = Math.max(0, selectedCount - pb);
 const rawPen = (companion?.overPbPenalty && typeof companion.overPbPenalty === "object" && companion.overPbPenalty.pool)
 ? companion.overPbPenalty
 : (opts?.overPbPenalty && typeof opts.overPbPenalty === "object" && opts.overPbPenalty.pool ? opts.overPbPenalty : null);
 const overPbPenalty = rawPen || null;
 const overPbPenaltyTotal = (overPbCount > 0 && overPbPenalty)
 ? overPbCount * Math.max(0, Number(overPbPenalty.amountPerTrait) || 0)
 : 0;
 return {
 selectedCount,
 baseTraits,
 extraTraits,
 totalTraits,
 baseRemaining: Math.max(0, baseTraits - selectedCount),
 remaining: Math.max(0, totalTraits - selectedCount),
 overBudget: Math.max(0, selectedCount - totalTraits),
 isLegalOverPb: selectedCount > baseTraits && selectedCount <= totalTraits,
 pb,
 overPbCount,
 overPbPenalty,
 overPbPenaltyTotal,
 overPbPenaltyLabel: _formatCompanionOverPbPenaltyLabel(overPbCount, overPbPenalty)
 };
}
function _compAdjustHitDamageFormula(hit, delta) {
 if (!hit || typeof hit !== "object") return hit;
 const d = Math.trunc(Number(delta) || 0);
 if (!d) return { ...hit };
 const out = { ...hit };
 if (typeof formatDiceFormula === "function") {
 const p = parseDiceFormula(String(hit.formula || ""));
 if (p.count > 0 && p.die > 0) {
 const nb = p.bonus + d;
 out.formula = formatDiceFormula({ ...p, bonus: nb });
 out.average = Number.isFinite(Number(hit.average))
 ? Math.max(1, Number(hit.average) + d)
 : Math.max(1, Math.floor(p.terms.reduce((s, t) => s + (t.count * (t.die + 1)) / 2, 0)) + nb);
 return out;
 }
 const fv = Math.max(1, (Number.isFinite(Number(hit.average)) ? Number(hit.average) : p.bonus) + d);
 out.average = fv;
 out.formula = String(fv);
 return out;
 }
 if (Number.isFinite(Number(hit.average))) out.average = Math.max(1, Number(hit.average) + d);
 return out;
}
function _compUpgradeHitDieFormula(act, newDie) {
 const nd = Number(newDie);
 if (!act?.attack?.hits?.length || !(nd > 0)) return;
 const h0 = act.attack.hits[0];
 const rawF = String(h0.formula || "").trim();
 if (!rawF) return;
 const p = parseDiceFormula(rawF);
 const flatBaseMod = p.count === 0 ? rawF.match(/^(\d+)\s*([+\-−])\s*(\d+)$/) : null;
 const bonus = flatBaseMod ? (flatBaseMod[2] === "+" ? Number(flatBaseMod[3]) : -Number(flatBaseMod[3])) : p.bonus;
 const count = p.count > 0 ? p.count : 1;
 const terms = p.terms.length > 1 ? [{ count, die: nd }, ...p.terms.slice(1)] : [{ count, die: nd }];
 h0.average = Math.max(1, Math.floor(terms.reduce((s, t) => s + (t.count * (t.die + 1)) / 2, 0)) + bonus);
 h0.formula = formatDiceFormula({ ...p, count, die: nd, bonus, terms });
}
function buildCompanionScaledActions(companion, core = null) {
 const sb = companion?.statblock && typeof companion.statblock === "object" && !Array.isArray(companion.statblock) ? companion.statblock : {};
 const abList = ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"];
 const abMod = s => Math.floor(((Number.isFinite(Number(s)) ? Number(s) : 10) - 10) / 2);
 const sgn = n => { const v = Math.trunc(Number(n) || 0); return v >= 0 ? "+" + v : "−" + Math.abs(v); };
 const norm = s => (normalizeName(s));
 const effPb = core ? core.effectivePb : Math.max(2, Math.trunc(Number(sb.proficiencyBonus) || 2));
 const pbDelta = core ? core.pbDelta : 0;
 const sbScores = {}, effScores = {};
 for (const ab of abList) {
 sbScores[ab] = Number.isFinite(Number(sb.scores?.[ab])) ? Math.max(1, Math.trunc(Number(sb.scores[ab]))) : 10;
 effScores[ab] = core?.effectiveScores && Number.isFinite(Number(core.effectiveScores[ab])) ? Math.max(1, Math.trunc(Number(core.effectiveScores[ab]))) : sbScores[ab];
 }
 const actions = (Array.isArray(sb.actions) ? sb.actions : []).map(a => structuredClone(a));
 const nwDie = Number(core?.naturalWeaponDieOverride) || 0;
 const spDie = Number(core?.shockprodDieOverride) || 0;
 const tvDie = Number(core?.turretVibroDieOverride) || 0;
 const tbDie = Number(core?.turretBlasterDieOverride) || 0;
 const wrEffs = [];
 if (Array.isArray(core?.allEff) && core.allEff.length) {
 for (const ef of core.allEff) if (ef?.type === "weaponRule") wrEffs.push(ef);
 } else {
 for (const tr of (Array.isArray(core?.selectedTraits) ? core.selectedTraits : [])) {
 for (const ef of (Array.isArray(tr?.effects) ? tr.effects : [])) {
 if (ef?.type === "weaponRule") wrEffs.push({ ...ef, source: ef.source || { kind: "statblock", name: tr.name || "Trait" } });
 }
 }
 }
 const baseModRules = wrEffs.filter(w => w.params?.modifiesBaseAttack);
 const matchBase = (act, tk) => {
 const k = String(tk || "").toLowerCase().replace(/[^a-z0-9]/g, "");
 return Boolean(k && String(act?.name || "").toLowerCase().replace(/[^a-z0-9]/g, "").includes(k));
 };
 const isBaseTplSb = String(sb.id || "").startsWith("comp-tpl-");
 for (const act of actions) {
 if (!act || typeof act !== "object") continue;
 const nm = String(act.name || "").toLowerCase();
 let stepDie = 0;
 if (nwDie && nm.includes("natural weapon")) stepDie = nwDie;
 else if (spDie && (nm.includes("shockprod") || nm.includes("shock prod"))) stepDie = spDie;
 else if (tvDie && nm.includes("vibroweapon")) stepDie = tvDie;
 else if (tbDie && nm.includes("blaster")) stepDie = tbDie;
 const isTplWeapon = act.baseTemplateWeapon === true || (isBaseTplSb && act.baseTemplateWeapon !== false);
 if (!isTplWeapon && stepDie) _compUpgradeHitDieFormula(act, stepDie);
 if (!act.attack || typeof act.attack !== "object") continue;
 const origAb = abList.includes(act.attack.ability) ? act.attack.ability : "";
 let activeAb = origAb;
 const modBy = Array.isArray(act.modifiedByTraits) ? [...act.modifiedByTraits] : [];
 for (const mr of baseModRules) {
 if (!matchBase(act, mr.params.modifiesBaseAttack)) continue;
 let touched = false;
 if (mr.params.finesse === true) {
 act.attack.finesse = true;
 if (abMod(effScores.Dexterity) > abMod(effScores.Strength) && activeAb === "Strength") {
 activeAb = "Dexterity";
 act.attack.ability = "Dexterity";
 }
 touched = true;
 }
 if (mr.params.reach === true) {
 act.attack.reach = (Number(mr.params.reachFeet) > 0 ? Math.trunc(Number(mr.params.reachFeet)) : 10) + " ft.";
 touched = true;
 }
 if (touched && mr.source?.name && !modBy.some(x => x.name === mr.source.name)) modBy.push({ name: String(mr.source.name), source: mr.source });
 }
 if (modBy.length) act.modifiedByTraits = modBy;
 if (isTplWeapon && activeAb && Number.isFinite(Number(act.attack.toHit))) {
 const liveMod = abMod(effScores[activeAb]);
 const liveToHit = effPb + liveMod;
 act.attack.baseToHit = liveToHit;
 act.attack.toHit = liveToHit;
 if (Array.isArray(act.attack.hits) && act.attack.hits.length) {
 const h0 = act.attack.hits[0];
 const rawF = String(h0.formula || "").trim();
 const p = rawF ? parseDiceFormula(rawF) : { count: 0, die: 0, bonus: 0, terms: [] };
 const dc = Number(act.attack.baseDieCount) > 0 ? Math.trunc(Number(act.attack.baseDieCount)) : (p.count > 0 ? p.count : 1);
 const ds = stepDie || (Number(act.attack.baseDieSize) > 0 ? Math.trunc(Number(act.attack.baseDieSize)) : (p.die > 0 ? p.die : 1));
 const terms = p.terms.length > 1 ? [{ count: dc, die: ds }, ...p.terms.slice(1)] : [{ count: dc, die: ds }];
 const avg = ds > 1 ? Math.max(1, Math.floor(terms.reduce((s, t) => s + (t.count * (t.die + 1)) / 2, 0)) + liveMod) : Math.max(1, dc + liveMod);
 const formula = ds > 1 ? formatDiceFormula({ ...p, count: dc, die: ds, bonus: liveMod, terms }) : (liveMod === 0 ? String(dc) : `${dc} ${liveMod > 0 ? "+" : "−"} ${Math.abs(liveMod)}`);
 act.attack.hits = act.attack.hits.map((h, i) => i === 0 ? { ...h, average: avg, formula } : h);
 }
 } else if (Number.isFinite(Number(act.attack.toHit))) {
 if (isTplWeapon && stepDie) _compUpgradeHitDieFormula(act, stepDie);
 const baseToHit = Number(act.attack.toHit);
 const abDelta = origAb && activeAb ? abMod(effScores[activeAb]) - abMod(sbScores[origAb]) : 0;
 act.attack.baseToHit = baseToHit;
 act.attack.toHit = baseToHit + pbDelta + abDelta;
 if (abDelta && Array.isArray(act.attack.hits) && act.attack.hits.length) {
 act.attack.hits = act.attack.hits.map((h, i) => i === 0 ? _compAdjustHitDamageFormula(h, abDelta) : h);
 }
 }
 if (typeof act.text === "string" && act.text) {
 let t = act.text;
 if (Number.isFinite(Number(act.attack.toHit))) t = t.replace(/([+−-])\d+(\s+to hit\b)/i, sgn(act.attack.toHit) + "$2");
 if (act.attack.reach) t = t.replace(/(\breach\s+)\d+\s*ft\.?/i, "$1" + act.attack.reach);
 const h0 = act.attack.hits?.[0];
 if (h0?.formula && Number.isFinite(Number(h0.average))) t = t.replace(/(\bHit:\s*)\d+\s*\([^)]+\)/i, "$1" + h0.average + " (" + h0.formula + ")");
 act.text = t;
 }
 }
 const synthRules = wrEffs.filter(w => w.params?.synthesizesAction === true);
 const intCounts = new Map();
 for (const sr of synthRules) {
 if (sr.kind === "integratedWeapon") {
 const k = String(sr.params.scope || sr.params.weaponName || sr.params.name || "").trim().toLowerCase();
 if (k) intCounts.set(k, (intCounts.get(k) || 0) + 1);
 }
 }
 const seenInt = new Set();
 const dieFromRef = (ref, fb) => {
 const r = String(ref || "").toLowerCase();
 if (r === "shockprod") return spDie || (companion?.kind === "tracker_droid" ? 0 : 6);
 if (r === "naturalweapon") return nwDie || (Number(fb) > 0 ? Number(fb) : 4);
 if (r === "turretvibro") return tvDie || (Number(fb) > 0 ? Number(fb) : 8);
 if (r === "turretblaster") return tbDie || (Number(fb) > 0 ? Number(fb) : 6);
 return Number(fb) > 0 ? Number(fb) : 4;
 };
 for (const sr of synthRules) {
 const p = sr.params || {};
 if (sr.kind === "integratedWeapon") {
 const k = String(p.scope || p.weaponName || p.name || "").trim().toLowerCase();
 if (!k || seenInt.has(k)) continue;
 seenInt.add(k);
 const reloadBonus = Math.max(0, (intCounts.get(k) || 1) - 1) * (Number(p.reloadDeltaPerAdditionalPick) || 1);
 const rawName = String(p.weaponName || p.name || "Integrated Weapon").trim();
 const actName = /^integrated\b/i.test(rawName) ? rawName : "Integrated " + rawName;
 if (actions.some(a => norm(a?.name) === norm(actName))) continue;
 const isMelee = p.attackKind === "meleeWeapon";
 const ab = abList.includes(p.ability) ? p.ability : (isMelee ? "Strength" : "Dexterity");
 const toHit = effPb + abMod(effScores[ab]);
 actions.push({
 name: actName,
 text: (isMelee ? "Melee" : "Ranged") + " Weapon Attack: " + sgn(toHit) + " to hit. Fires loaded munition" + (reloadBonus > 0 ? " (+" + reloadBonus + " reload from repeat picks)" : "") + ".",
 attack: { kind: isMelee ? "melee" : "ranged", ability: ab, baseToHit: toHit, toHit, ...(reloadBonus > 0 ? { reloadBonus } : {}), hits: [] },
 synthesizedFromTrait: true,
 ...(reloadBonus > 0 ? { reloadBonus } : {}),
 ...(sr.source ? { source: sr.source } : {})
 });
 continue;
 }
 const actName = String(p.name || p.weaponName || (sr.kind === "unarmedDie" ? "Unarmed Strike" : "Natural Weapon")).trim();
 if (!actName || actions.some(a => norm(a?.name) === norm(actName))) continue;
 const isRanged = p.attackKind === "rangedWeapon" || Boolean(p.ranged);
 let ab = abList.includes(p.ability) ? p.ability : (isRanged ? "Dexterity" : "Strength");
 if (p.finesse === true && abMod(effScores.Dexterity) > abMod(effScores.Strength)) ab = "Dexterity";
 const mod = abMod(effScores[ab]);
 const toHit = effPb + mod;
 const dmgType = String(p.damageType || "kinetic").trim();
 const dieCount = Math.max(1, Math.trunc(Number(p.dieCount) || 1));
 const dieSize = p.damageDieRef ? dieFromRef(p.damageDieRef, p.dieSize || p.die) : (Number(p.dieSize || p.die) || 4);
 const hitObj = dieSize > 0
 ? { average: Math.max(1, Math.floor((dieCount * (dieSize + 1)) / 2) + mod), formula: formatDiceFormula({ count: dieCount, die: dieSize, bonus: mod }), damageType: dmgType }
 : { average: Math.max(1, 1 + mod), formula: String(Math.max(1, 1 + mod)), damageType: dmgType };
 const rangeStr = isRanged ? ((Number(p.rangeNormal) || 30) + "/" + (Number(p.rangeLong) || 90) + " ft.") : "";
 const reachStr = !isRanged ? ((Number(p.reachFeet) || 5) + " ft.") : "";
 actions.push({
 name: actName,
 text: (isRanged ? "Ranged" : "Melee") + " Weapon Attack: " + sgn(toHit) + " to hit, " + (isRanged ? "range " + rangeStr : "reach " + reachStr) + ", one target. Hit: " + hitObj.average + " (" + hitObj.formula + ") " + dmgType + " damage.",
 attack: { kind: isRanged ? "ranged" : "melee", ability: ab, baseToHit: toHit, toHit, ...(p.finesse === true ? { finesse: true } : {}), ...(sr.kind === "unarmedDie" ? { isUnarmed: true } : {}), ...(rangeStr ? { range: rangeStr } : {}), ...(reachStr ? { reach: reachStr } : {}), hits: [hitObj] },
 synthesizedFromTrait: true,
 ...(sr.source ? { source: sr.source } : {})
 });
 }
 const bonusActions = (Array.isArray(sb.bonusActions) ? sb.bonusActions : []).map(b => structuredClone(b));
 if (core?.hpScalingMode === "hitDie" && core?.progression?.hasHelpful && !bonusActions.some(b => String(b?.name || "").toLowerCase() === "helpful")) {
 const helpfulDef = (typeof SW5E_COMPANION_BASE_FEATURES !== "undefined" && SW5E_COMPANION_BASE_FEATURES?.helpful)
 ? structuredClone(SW5E_COMPANION_BASE_FEATURES.helpful)
 : {
 name: "Helpful",
 cadence: "unlimited",
 text: "Follower (2nd level): Your companion can take the Help action as a bonus action, but it can only help you in this way.",
 effects: [
 { type: "actionUpgrade", targetAction: "Help", newZone: "bonus", featureName: "Helpful", standardActionId: "help", summary: "Take the Help action as a bonus action (can only help your bonded owner in this way)." },
 { type: "actionGrant", zone: "bonus", name: "Helpful", cadence: "unlimited", summary: "Take the Help action as a bonus action (can only help your bonded owner in this way).", resolutionKind: "standardAction", targetScope: "allies", standardActionId: "help", durationSpec: { anchor: "instant" }, modifiesActions: ["Help"] }
 ]
 };
 bonusActions.push(helpfulDef);
 }
 return { actions, bonusActions };
}
function computeCompanionCoreStats(companion, profile = null, session = null) {
 if (!companion || typeof companion !== "object") return null;
 const sb = companion.statblock || {};
 const isPc = Boolean(profile && !profile.isStatblock);
 const pcLevel = isPc ? Math.max(1, Math.min(20, Math.floor(Number(profile.level) || 1))) : 1;
 const pcPb = isPc
 ? (Number(profile.proficiency) || (Math.floor((pcLevel - 1) / 4) + 2))
 : (Number(sb.proficiencyBonus) || 2);
 const basePb = Number(sb.proficiencyBonus) || 2;
 const scaleWithPc = Boolean(companion.scaleWithPc && isPc);
 const pbDelta = scaleWithPc ? (pcPb - basePb) : 0;
 const effectivePb = scaleWithPc ? pcPb : basePb;
 const acMode = (companion.acMode === "pcIntelligence" || companion.acMode === "unarmored") ? companion.acMode : "statblock";
 const hpScalingMode = companion.hpScalingMode === "hitDie" ? "hitDie" : "flat";
 const sm = (companion.statModifiers && typeof companion.statModifiers === "object") ? companion.statModifiers : {};
 const abList = ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"];
 const abMod = score => Math.floor(((Number.isFinite(Number(score)) ? Number(score) : 10) - 10) / 2);
 const normKey = s => (normalizeName(s));
 const pcScores = (isPc)
 ? effectiveScores(profile, session)
 : (profile?.scores || {});
 const pcInt = Number.isFinite(Number(pcScores?.Intelligence)) ? Math.max(1, Number(pcScores.Intelligence)) : null;
 const baseScores = {};
 const sbScores = {};
 const effectiveScoresMap = {};
 const effectAbilityBonus = {};
 const abModDelta = {};
 for (const ab of abList) {
 const sbVal = Number(sb.scores?.[ab]) || 10;
 const bVal = (ab === "Intelligence" && acMode === "pcIntelligence" && scaleWithPc && pcInt !== null)
 ? pcInt
 : sbVal;
 const mAdj = Number(sm["ability:" + ab]) || 0;
 sbScores[ab] = sbVal;
 baseScores[ab] = bVal;
 effectiveScoresMap[ab] = Math.max(1, bVal + mAdj);
 effectAbilityBonus[ab] = 0;
 abModDelta[ab] = abMod(effectiveScoresMap[ab]) - abMod(sbVal);
 }
 const condsPre = Array.isArray(companion.conditions) ? companion.conditions : [];
 const synEffList = [];
 const seenEffN = new Set();
 for (const ef of (Array.isArray(companion.effects) ? companion.effects : [])) {
 if (!ef || !ef.name) continue;
 synEffList.push(ef);
 seenEffN.add(normKey(ef.name));
 }
 for (const cn of condsPre) {
 const nk = normKey(cn);
 if (!nk || seenEffN.has(nk)) continue;
 seenEffN.add(nk);
 synEffList.push({ name: cn, value: 1 });
 }
 const selectedTraitList = resolveCompanionSelectedTraits(companion);
 const sizeOrder = ["Tiny", "Small", "Medium", "Large", "Huge"];
 let effectiveSize = String(sb.size || "Medium");
 let effectiveHitDieSize = Number(companion.hitDieSize) || 0;
 let sizeWalkOverride = null;
 let naturalWeaponDieOverride = 0;
 let shockprodDieOverride = 0;
 let turretVibroDieOverride = 0;
 let turretBlasterDieOverride = 0;
 let hitDieStepUps = 0;
 for (const st of selectedTraitList) {
 const ss = st.sizeStep;
 if (ss && typeof ss === "object") {
 const curIdx = sizeOrder.indexOf(effectiveSize);
 const nextIdx = sizeOrder.indexOf(ss.size);
 if (nextIdx >= curIdx) {
 if (ss.size) effectiveSize = ss.size;
 if (Number(ss.hitDieSize) > 0) effectiveHitDieSize = Math.max(effectiveHitDieSize, Number(ss.hitDieSize));
 if (Number.isFinite(Number(ss.walkSpeed))) sizeWalkOverride = Number(ss.walkSpeed);
 if (Number(ss.naturalWeaponDie) > 0) naturalWeaponDieOverride = Math.max(naturalWeaponDieOverride, Number(ss.naturalWeaponDie));
 if (Number(ss.shockprodDie) > 0) shockprodDieOverride = Math.max(shockprodDieOverride, Number(ss.shockprodDie));
 if (Number(ss.turretVibroDie) > 0) turretVibroDieOverride = Math.max(turretVibroDieOverride, Number(ss.turretVibroDie));
 if (Number(ss.turretBlasterDie) > 0) turretBlasterDieOverride = Math.max(turretBlasterDieOverride, Number(ss.turretBlasterDie));
 }
 }
 if (st.hitDieStepUp) hitDieStepUps++;
 }
 if (hpScalingMode === "hitDie" && hitDieStepUps > 0) {
 const spec = companionNatureSpec(companion.kind);
 const baseDie = effectiveHitDieSize || Number(companion.hitDieSize) || spec?.hitDieSize || 6;
 effectiveHitDieSize = Math.min(12, baseDie + hitDieStepUps * 2);
 }
 const traitChoiceMap = (companion.traitChoices && typeof companion.traitChoices === "object") ? companion.traitChoices : null;
 const projectedChoiceTraits = [];
 const resolvedSkillOrToolTraitIds = new Set();
 if (traitChoiceMap) {
 const seenTraitIds = new Set();
 for (const st of selectedTraitList) {
 const tid = String(st?._selectedTraitId || st?.id || "").trim();
 if (!tid || seenTraitIds.has(tid)) continue;
 const spec = companionTraitSubChoiceSpec(st);
 if (!spec) continue;
 seenTraitIds.add(tid);
 const rawVal = traitChoiceMap[tid];
 const picks = Array.isArray(rawVal)
 ? rawVal.map(v => String(v || "").trim()).filter(Boolean)
 : (typeof rawVal === "string" && rawVal.trim() ? [rawVal.trim()] : []);
 if (!picks.length) continue;
 if (spec.kind === "feat") {
 for (const pk of picks) {
 const fr = featRule(pk);
 if (fr && Array.isArray(fr.effects) && fr.effects.length) {
 projectedChoiceTraits.push({ name: fr.name, effects: fr.effects });
 }
 }
 } else if (spec.kind === "skill" || spec.kind === "skillOrTool") {
 resolvedSkillOrToolTraitIds.add(tid);
 const skEffs = picks.map(pk => ({
 type: "proficiency",
 kind: skills?.[pk] ? "skill" : "tool",
 target: pk,
 rank: 1
 }));
 projectedChoiceTraits.push({ name: String(st.name || tid), effects: skEffs });
 }
 }
 }
 const mergedTraitsForEff = [
 ...(Array.isArray(sb.traits) ? sb.traits : []),
 ...selectedTraitList.map(t => {
 const tid = String(t?._selectedTraitId || t?.id || "").trim();
 if (!resolvedSkillOrToolTraitIds.has(tid) || !Array.isArray(t.effects)) return t;
 return {
 ...t,
 effects: t.effects.filter(e => !(e?.type === "proficiency" && (e.kind === "skill" || e.kind === "skillOrTool") && /^chosen\b|\$choice/i.test(String(e.target || ""))))
 };
 }),
 ...projectedChoiceTraits
 ].map(t =>
 hpScalingMode === "hitDie" && (Number(t?.sizeStep?.hitDieSize) > 0 || t?.hitDieStepUp) && Array.isArray(t.effects)
 ? { ...t, effects: t.effects.filter(e => e?.type !== "hpMod" || e.additive === true) } : t
 );
 const effSynSb = { ...sb, size: effectiveSize, traits: mergedTraitsForEff };
 const effSynProfile = {
 isStatblock: true,
 name: companion.name || sb.name || "Companion",
 level: pcLevel,
 proficiency: effectivePb,
 scores: baseScores,
 statblock: effSynSb
 };
 const effSynSession = {
 effects: synEffList,
 statModifiers: sm,
 spent: companion.spent || {},
 concentration: String(companion.concentration || ""),
 equipped: Array.isArray(companion.equipped) ? companion.equipped : [],
 credits: Number.isFinite(Number(companion.credits)) ? Math.max(0, Math.trunc(Number(companion.credits))) : 0,
 consumableEffects: Array.isArray(companion.consumableEffects) ? companion.consumableEffects : [],
 encumbranceMode: companion.encumbranceMode || "standard",
 ignoreHandLimits: normalizeIgnoreHandLimitsOverride(companion.ignoreHandLimits),
 handCapacityOverride: normalizeHandCapacityOverride(companion.handCapacityOverride),
 statblockState: {
 rechargeSpent: { ...(companion.rechargeSpent || {}) },
 legendaryUsed: 0,
 limitedSpent: { ...(companion.limitedSpent || {}) },
 componentHp: {}
 }
 };
 const allEff = collectCharacterEffects(effSynProfile, effSynSession);
 const abilityCaps = {};
 const abilityCapDeltas = {};
 const abilityFloors = {};
 for (const ef of allEff) {
 if (!ef || !ef.type) continue;
 if (ef.type === "abilityBonus" && ef.ability && abList.includes(ef.ability) && Number.isFinite(Number(ef.value))) {
 effectAbilityBonus[ef.ability] += Number(ef.value);
 } else if (ef.type === "abilityFloor" && ef.ability && abList.includes(ef.ability) && Number.isFinite(Number(ef.floor))) {
 abilityFloors[ef.ability] = Math.max(abilityFloors[ef.ability] || 0, Number(ef.floor));
 } else if (ef.type === "abilityCapRaise") {
 const targets = ef.ability === "all" ? abList : (abList.includes(ef.ability) ? [ef.ability] : []);
 for (const ab of targets) {
 if (Number.isFinite(Number(ef.cap))) abilityCaps[ab] = Math.max(abilityCaps[ab] || 20, Number(ef.cap));
 if (Number.isFinite(Number(ef.capDelta))) abilityCapDeltas[ab] = (abilityCapDeltas[ab] || 0) + Number(ef.capDelta);
 }
 }
 }
 for (const ab of abList) {
 const mAdj = Number(sm["ability:" + ab]) || 0;
 const bonus = effectAbilityBonus[ab] || 0;
 const rawTotal = baseScores[ab] + mAdj + bonus;
 let score = Math.max(1, rawTotal);
 if (bonus !== 0) {
 const cap = Math.max(20, abilityCaps[ab] || 20, baseScores[ab]) + (abilityCapDeltas[ab] || 0);
 if (score > cap && mAdj <= 0) score = cap;
 }
 if (abilityFloors[ab] && score < abilityFloors[ab]) score = abilityFloors[ab];
 effectiveScoresMap[ab] = score;
 abModDelta[ab] = abMod(score) - abMod(sbScores[ab]);
 }
 effSynProfile.scores = { ...effectiveScoresMap };
 let effectAcBonus = 0;
 let bestAcFormulaVal = 0;
 let bestAcFormulaLabel = "";
 let effectHpBonus = 0;
 let effectSpeedBonus = 0;
 let effectSpeedMultiplier = 1;
 const extraSpeedModes = {};
 const effectSenses = [];
 let defEff = null;
 defEff = resolveDefenseEffects(effSynProfile, effSynSession);
 for (const f of (defEff?.acFormulas || [])) {
 if (!f || !Number.isFinite(Number(f.base))) continue;
 let val = Number(f.base);
 for (const ab of (Array.isArray(f.abilities) ? f.abilities : [])) {
 let mod = abMod(effectiveScoresMap[ab] ?? 10);
 if (ab === "Dexterity" && Number.isFinite(Number(f.maxDex))) mod = Math.min(mod, Number(f.maxDex));
 val += mod;
 }
 if (val > bestAcFormulaVal) {
 bestAcFormulaVal = val;
 bestAcFormulaLabel = String(f.label || f.sourceName || "");
 }
 }
 for (const b of (defEff?.acBonuses || [])) {
 if (b && !b.condition && Number.isFinite(Number(b.value))) effectAcBonus += Number(b.value);
 }
 for (const sp of (defEff?.speeds || [])) {
 if (!sp) continue;
 const mode = sp.mode || "walk";
 if (mode === "walk") {
 if (Number.isFinite(Number(sp.bonus))) effectSpeedBonus += Number(sp.bonus);
 if (sp.multiplier !== null && sp.multiplier !== "" && sp.multiplier !== undefined && Number.isFinite(Number(sp.multiplier)) && Number(sp.multiplier) >= 0) effectSpeedMultiplier *= Number(sp.multiplier);
 } else {
 extraSpeedModes[mode] = sp.base;
 }
 }
 for (const sn of (defEff?.senses || [])) {
 if (sn && sn.kind) effectSenses.push(sn);
 }
 for (const ef of allEff) {
 if (ef && ef.type === "hpMod") {
 if (Number.isFinite(Number(ef.flat))) effectHpBonus += Number(ef.flat);
 if (Number.isFinite(Number(ef.perLevel))) effectHpBonus += Number(ef.perLevel) * (scaleWithPc ? pcLevel : 1);
 }
 }
 const ashlaCompEff = synEffList.find(e => e && normKey(e.name) === "force affinity: ashla");
 if (ashlaCompEff) effectHpBonus += Math.max(1, Math.trunc(Number(ashlaCompEff.value) || 1));
 const rawSbAc = Number(sb.ac?.value) || 10;
 const unadjBaseAc = acMode === "pcIntelligence"
 ? effectiveScoresMap.Intelligence
 : (acMode === "unarmored" ? (10 + abMod(effectiveScoresMap.Dexterity)) : rawSbAc);
 const baseAc = (acMode !== "pcIntelligence" && bestAcFormulaVal > unadjBaseAc) ? bestAcFormulaVal : unadjBaseAc;
 const effectiveAcSource = (acMode !== "pcIntelligence" && bestAcFormulaVal > unadjBaseAc && bestAcFormulaLabel)
 ? bestAcFormulaLabel
 : (sb.ac?.source || "");
 const acDelta = (acMode !== "pcIntelligence" && scaleWithPc && companion.scaleAcWithPb) ? pbDelta : 0;
 const manualAc = Number(sm.ac) || 0;
 const effectiveAc = Math.max(1, baseAc + acDelta + effectAcBonus + manualAc);
 const hpCompArg = (hpScalingMode === "hitDie" && effectiveHitDieSize > 0 && effectiveHitDieSize !== companion.hitDieSize)
 ? { ...companion, hitDieSize: effectiveHitDieSize }
 : companion;
 const hpInfo = computeCompanionMaxHp(hpCompArg, profile, {
 effectiveCon: effectiveScoresMap.Constitution,
 effectHpBonus
 });
 const baseHp = hpInfo.baseHp;
 const hpPerPcLevel = scaleWithPc && hpScalingMode !== "hitDie" ? Math.max(0, Number(companion.hpPerPcLevel) || 0) : 0;
 const manualHpMax = hpInfo.manualHpMax;
 const effectiveMaxHp = hpInfo.maxHp;
 const hpFormulaNote = hpInfo.formulaNote;
 const liveBuildGrants = isPc ? resolveBuildCompanionGrants(profile, session) : [];
 const matchedBuildGrant = liveBuildGrants.length ? matchBuildCompanionGrant(companion, liveBuildGrants) : null;
 const effectiveExtraTraits = Math.max(Number(companion.extraTraits) || 0, Number(matchedBuildGrant?.extraTraits) || 0);
 const effectiveBondRadius = Math.max(Number(companion.bondRadius) || 0, Number(matchedBuildGrant?.bondRadius) || 0);
 const progression = computeCompanionFollowerProgression(scaleWithPc ? pcLevel : 1, {
 extraTraits: effectiveExtraTraits,
 bondRadius: effectiveBondRadius
 });
 const traitBudget = computeCompanionTraitBudget(companion, progression, effectivePb, {
 overPbPenalty: matchedBuildGrant?.overPbPenalty || null
 });
 const baseWalk = sizeWalkOverride !== null
 ? sizeWalkOverride
 : (Number.isFinite(Number(sb.speed?.walk)) ? Number(sb.speed.walk) : 30);
 const manualSpeed = Number(sm.speed) || 0;
 const effectiveWalk = Math.max(0, Math.round((baseWalk + effectSpeedBonus + manualSpeed) * effectSpeedMultiplier));
 const speedParts = [`${effectiveWalk} ft.`];
 for (const [m, rawB] of Object.entries(extraSpeedModes)) {
 const mv = rawB === "walk" ? effectiveWalk : (rawB === "halfWalk" ? Math.floor(effectiveWalk / 2) : Number(rawB));
 if (Number.isFinite(mv) && mv > 0) speedParts.push(`${m} ${mv} ft.`);
 }
 const effectiveSpeedText = speedParts.join(", ");
 const hp = Math.max(0, Math.min(effectiveMaxHp, Number.isFinite(Number(companion.hp)) ? Number(companion.hp) : effectiveMaxHp));
 const temp = Math.max(0, Number(companion.temp) || 0);
 const incapSet = new Set(["Incapacitated", "Paralyzed", "Petrified", "Stunned", "Unconscious"]);
 const canAct = hp > 0 && !condsPre.some(c => incapSet.has(c));
 const concentration = canAct ? String(companion.concentration || "").trim() : "";
 const hpPct = Math.round((hp / Math.max(1, effectiveMaxHp)) * 100);
 const _coreBase = {
 pcLevel,
 pcPb,
 basePb,
 effectivePb,
 pbDelta,
 scaleWithPc,
 acMode,
 hpScalingMode,
 effectiveScores: effectiveScoresMap,
 selectedTraits: selectedTraitList,
 naturalWeaponDieOverride,
 shockprodDieOverride,
 turretVibroDieOverride,
 turretBlasterDieOverride,
 allEff,
 progression
 };
 const _scaledCombat = buildCompanionScaledActions(companion, _coreBase);
 const scaledActions = _scaledCombat.actions;
 const scaledBonusActions = _scaledCombat.bonusActions;
 return {
 pcLevel,
 pcPb,
 basePb,
 effectivePb,
 pbDelta,
 scaleWithPc,
 acMode,
 hpScalingMode,
 sm,
 baseScores,
 effectiveScores: effectiveScoresMap,
 effectAbilityBonus,
 abModDelta,
 selectedTraits: selectedTraitList,
 effectiveSize,
 effectiveHitDieSize,
 sizeWalkOverride,
 naturalWeaponDieOverride,
 shockprodDieOverride,
 turretVibroDieOverride,
 turretBlasterDieOverride,
 effSynSb,
 effSynProfile,
 effSynSession,
 allEff,
 defEff,
 effectAcBonus,
 bestAcFormulaVal,
 bestAcFormulaLabel,
 baseAc,
 effectiveAcSource,
 acDelta,
 manualAc,
 effectiveAc,
 effectHpBonus,
 hpInfo,
 baseHp,
 hpPerPcLevel,
 manualHpMax,
 effectiveMaxHp,
 hpFormulaNote,
 baseWalk,
 effectSpeedBonus,
 effectSpeedMultiplier,
 extraSpeedModes,
 manualSpeed,
 effectiveWalk,
 effectiveSpeedText,
 effectSenses,
 progression,
 traitBudget,
 hp,
 temp,
 hpPct,
 isZeroHp: hp <= 0,
 isLowHp: hp > 0 && hpPct <= 25,
 conds: condsPre,
 canAct,
 concentration,
 scaledActions,
 scaledBonusActions
 };
}
function computeCompanionBarStats(companion, profile = null, session = null) {
 const core = computeCompanionCoreStats(companion, profile, session);
 if (!core) return null;
 return {
 hp: core.hp,
 maxHp: core.effectiveMaxHp,
 temp: core.temp,
 ac: core.effectiveAc,
 hpPct: core.hpPct,
 isZeroHp: core.isZeroHp,
 isLowHp: core.isLowHp,
 condCount: core.conds.length,
 concentration: core.concentration,
 hpScalingMode: core.hpScalingMode,
 hitDieSize: core.hpInfo.hitDieSize,
 hitDiceNotation: core.hpInfo.hitDiceNotation,
 effectiveSize: core.effectiveSize,
 effectiveSpeedText: core.effectiveSpeedText,
 selectedTraitCount: core.selectedTraits.length
 };
}
function computeClassRespecHpDice(classesList) {
 if (!Array.isArray(classesList) || !classesList.length) return 1;
 let total = 0;
 for (let i = 0; i < classesList.length; i++) {
 const entry = classesList[i];
 const rec = classRecord(entry?.name);
 const hd = Number(entry?.hitDie || rec?.hitDie) || 8;
 const lvl = Math.max(1, Math.round(Number(entry?.levels ?? entry?.level) || 1));
 const avg = Math.floor(hd / 2) + 1;
 const isStart = entry?.isStarting !== undefined ? Boolean(entry.isStarting) : (i === 0);
 total += isStart ? (hd + Math.max(0, lvl - 1) * avg) : (lvl * avg);
 }
 return Math.max(1, total);
}
function _unlockedClassFeatureNames(classesList) {
 const names = new Set();
 for (const c of (classesList || [])) {
 const rec = classRecord(c.name);
 if (!rec?.levelChanges) continue;
 const maxLvl = Math.max(1, Math.min(20, Number(c.levels) || 1));
 for (let lv = 1; lv <= maxLvl; lv++) {
 const raw = String(rec.levelChanges[String(lv)]?.Features || "").trim();
 if (!raw || raw === "—" || raw === "-") continue;
 for (const part of raw.split(",")) {
 const nm = normalizeName(part);
 if (nm) names.add(nm);
 }
 }
 }
 return names;
}
function applyClassRespec(profile, session, opts = {}) {
 if (!profile || !session || typeof profile !== "object" || typeof session !== "object" || profile.isStatblock) {
 return { ok: false, reason: "Class respec is only available for player characters." };
 }
 const rawClasses = Array.isArray(opts.classes) ? opts.classes : [];
 if (!rawClasses.length) {
 return { ok: false, reason: "At least one class is required." };
 }
 const existingEntries = characterClasses(profile, session);
 const existingByNorm = new Map(existingEntries.map(e => [normalizeName(e.name), e]));
 const seen = new Set();
 const validated = [];
 let totalLevel = 0;
 for (const item of rawClasses) {
 const rec = classRecord(item?.name);
 if (!rec) return { ok: false, reason: "Unknown class: " + String(item?.name || "") };
 const normKey = normalizeName(rec.name);
 if (seen.has(normKey)) return { ok: false, reason: "Duplicate class: " + rec.name };
 seen.add(normKey);
 const levels = Math.round(Number(item?.levels ?? item?.level));
 if (!Number.isFinite(levels) || levels < 1 || levels > 20) {
 return { ok: false, reason: rec.name + " level must be between 1 and 20." };
 }
 totalLevel += levels;
 const prevEntry = existingByNorm.get(normKey);
 const unlockLvl = typeof archetypeUnlockLevel === "function" ? archetypeUnlockLevel(rec.name) : 3;
 let arch = typeof item.archetype === "string" ? item.archetype.trim() : "";
 if (!arch && prevEntry?.archetype) arch = prevEntry.archetype;
 if (!arch && session.approaches && typeof session.approaches === "object") {
 const mk = Object.keys(session.approaches).find(k => normalizeName(k) === normKey);
 if (mk && session.approaches[mk]) arch = String(session.approaches[mk]).trim();
 }
 if (levels < unlockLvl) arch = "";
 validated.push({
 name: rec.name,
 levels,
 archetype: arch,
 hitDie: Number(rec.hitDie) || 8,
 archetypeFlavor: rec.archetypeFlavorName || "Archetype",
 isStarting: Boolean(item.isStarting)
 });
 }
 if (totalLevel < 1 || totalLevel > 20) {
 return { ok: false, reason: "Total character level must be between 1 and 20." };
 }
 let startIdx = validated.findIndex(c => c.isStarting);
 if (startIdx < 0) startIdx = 0;
 const starting = validated.splice(startIdx, 1)[0];
 starting.isStarting = true;
 for (const sec of validated) sec.isStarting = false;
 const ordered = [starting, ...validated];
 const maxHpBefore = hitPointMaximum(profile, session);
 const prevHdState = hitDiceState(profile, session);
 const prevHdPoolMap = new Map((prevHdState?.pools || []).map(p => [p.key, p]));
 profile.classes = ordered.map(c => ({ ...c }));
 profile.level = totalLevel;
 profile.proficiency = Math.floor((totalLevel - 1) / 4) + 2;
 profile.className = starting.name;
 profile.hitDie = starting.hitDie;
 profile.archetypeFlavor = starting.archetypeFlavor;
 profile.approach = starting.archetype || "";
 session.approach = starting.archetype || "";
 const nextApproaches = {};
 for (const c of profile.classes) {
 if (c.archetype) nextApproaches[c.name] = c.archetype;
 }
 session.approaches = nextApproaches;
 let bestAttacks = 1;
 let nextRageMax = 0;
 let nextRageDamage = 0;
 for (const c of profile.classes) {
 const cRec = classRecord(c.name);
 const cArchRec = c.archetype ? archetypeRecord(c.archetype, c.name) : null;
 bestAttacks = Math.max(bestAttacks, classExtraAttackCount(cRec, c.levels, cArchRec));
 const step = cRec?.levelChanges?.[String(c.levels)] || null;
 if (step && step.Rages !== undefined) {
 const rVal = String(step.Rages).toLowerCase() === "unlimited"
 ? 99
 : (parseNumericStat(step.Rages));
 nextRageMax = Math.max(nextRageMax, rVal);
 }
 if (step && step["Rage Damage"] !== undefined) {
 const rdVal = parseNumericStat(step["Rage Damage"]);
 nextRageDamage = Math.max(nextRageDamage, rdVal);
 }
 }
 profile.attacks = bestAttacks;
 profile.rageMax = nextRageMax;
 profile.rageDamage = nextRageDamage;
 if (nextRageMax === 0) session.rage = null;
 const secondaryNormSet = new Set(profile.classes.filter(c => !c.isStarting).map(c => normalizeName(c.name)));
 if (session.multiclassProficiencyChoices && typeof session.multiclassProficiencyChoices === "object") {
 const keptMc = {};
 for (const [k, v] of Object.entries(session.multiclassProficiencyChoices)) {
 if (secondaryNormSet.has(normalizeName(k))) keptMc[k] = v;
 }
 session.multiclassProficiencyChoices = keptMc;
 }
 const newStartEntry = profile.classes.find(c => c.isStarting);
 const newStartRec = newStartEntry ? classRecord(newStartEntry.name) : null;
 const newStartToolSpec = startingClassToolChoiceSpec(newStartRec);
 if (!newStartToolSpec) {
 session.startingClassToolChoice = "";
 } else if (session.startingClassToolChoice) {
 const chosenNorm = normalizeName(session.startingClassToolChoice);
 const fixedNorm = new Set((newStartToolSpec.fixedTools || []).map(normalizeName));
 const allowedPool = newStartToolSpec.kind === "specialistKit"
 ? (typeof SW5E_SPECIALIST_KITS !== "undefined" ? SW5E_SPECIALIST_KITS : [])
 : (typeof SW5E_ALL_TOOLS !== "undefined" ? SW5E_ALL_TOOLS : []);
 const allowedNorm = new Set(allowedPool.map(normalizeName));
 if (fixedNorm.has(chosenNorm) || (allowedNorm.size > 0 && !allowedNorm.has(chosenNorm))) {
 session.startingClassToolChoice = "";
 }
 }
 const classLevelMap = new Map(profile.classes.map(c => [normalizeName(c.name), c.levels]));
 if (Array.isArray(session.classOptions) && typeof SW5E_CLASS_OPTIONS !== "undefined" && Array.isArray(SW5E_CLASS_OPTIONS)) {
 const optByNorm = new Map(SW5E_CLASS_OPTIONS.map(o => [normalizeName(o.name), o]));
 const keptOpts = [];
 const removedOptNorms = new Set();
 for (const optName of session.classOptions) {
 const rec = optByNorm.get(normalizeName(optName));
 if (!rec || !rec.className) {
 keptOpts.push(optName);
 continue;
 }
 const clsLvl = classLevelMap.get(normalizeName(rec.className)) || 0;
 const minLvl = Number(rec.minLevel) || 1;
 if (clsLvl >= minLvl) {
 keptOpts.push(optName);
 } else {
 removedOptNorms.add(normalizeName(optName));
 }
 }
 session.classOptions = keptOpts;
 if (removedOptNorms.size && session.classOptionChoices && typeof session.classOptionChoices === "object") {
 for (const k of Object.keys(session.classOptionChoices)) {
 if (removedOptNorms.has(normalizeName(k))) {
 const prevPicks = session.classOptionChoices[k];
 const optRec = optByNorm.get(normalizeName(k));
 delete session.classOptionChoices[k];
 if (optRec?.choiceSpec && ruleElementGrantSpecInfo(optRec.choiceSpec)) {
 syncGrantedRuleElementPool(session, prevPicks, [], optRec.choiceSpec, { profile, excludeSource: { type: "classOption", name: k } });
 }
 }
 }
 }
 }
 const unlockedFeatures = _unlockedClassFeatureNames(profile.classes);
 if (!unlockedFeatures.has("force affinity")) session.forceAffinity = "";
 if (!unlockedFeatures.has("channel the force")) session.channelForceChoice = "";
 if (!unlockedFeatures.has("signature power")) session.signaturePower = "";
 if (!profile.classes.some(c => c.levels >= 20)) session.classChoice = "";
 session.levelHistory = [];
 if (opts.recalculateHp !== false) {
 profile.hpDice = computeClassRespecHpDice(profile.classes);
 }
 const newMaxPools = hitDiceMaxByDie(profile);
 const nextByDie = {};
 for (const p of newMaxPools) {
 const prevPool = prevHdPoolMap.get(p.key);
 if (prevPool) {
 const gained = Math.max(0, p.max - prevPool.max);
 nextByDie[p.key] = clamp(prevPool.current + gained, 0, p.max);
 } else {
 nextByDie[p.key] = p.max;
 }
 }
 session.hitDiceByDie = nextByDie;
 syncHitDiceTotal(session, profile);
 if (typeof reconcileCharacterChoices === "function") {
 reconcileCharacterChoices(profile, session, { markReconciled: true });
 }
 pruneStaleEffects(profile, session);
 const maxHpAfter = hitPointMaximum(profile, session);
 if ((Number(session.hp) || 0) > 0) {
 session.hp = clamp((Number(session.hp) || 0) + (maxHpAfter - maxHpBefore), 1, maxHpAfter);
 } else {
 session.hp = Math.min(Number(session.hp) || 0, maxHpAfter);
 }
 return { ok: true, classes: profile.classes, level: profile.level, maxHpBefore, maxHpAfter };
}
function resolveResourcePowerType(pool, profile, session, casting = null) {
 if (!pool || typeof pool !== "object") return "";
 const explicit = String(pool.powerType || "").trim().toLowerCase();
 if (explicit === "force" || explicit === "tech") return explicit;
 const id = String(pool.id || "");
 if (id === "forcePoints" || id === "tempForce" || id === "channelForce" || id === "forceShield" || id === "forceRecovery" || id === "signaturePower") return "force";
 if (id === "techPoints" || id === "tempTech") return "tech";
 const src = pool.source && typeof pool.source === "object" ? pool.source : null;
 if (src) {
 if (src.kind === "power") {
 const pw = powerRule(src.name);
 const pt = String(pw?.type || "").trim().toLowerCase();
 if (pt === "force" || pt === "tech") return pt;
 }
 if (src.kind === "archetype") {
 const arch = archetypeRecord(src.name, src.className || profile?.className);
 const archCast = String(arch?.casterType || arch?.casting?.type || arch?.mechanics?.casting?.type || arch?.mechanics?.casting?.kind || "").trim().toLowerCase();
 if (archCast === "force") return "force";
 const clsName = src.className || arch?.className || "";
 const clsRec = clsName ? classRecord(clsName) : null;
 if (String(clsRec?.casterType || "").trim().toLowerCase() === "force") return "force";
 }
 if (src.kind === "class" || src.kind === "classFeature" || src.kind === "classOption") {
 const clsKey = src.className || (src.kind === "class" ? src.name : "");
 const clsRec = clsKey ? classRecord(clsKey) : null;
 if (String(clsRec?.casterType || "").trim().toLowerCase() === "force") return "force";
 if (src.kind === "classOption") {
 const opt = classOptionRule(src.name);
 if ((opt?.effects || []).some(e => e && e.type === "grantPower" && String(e.powerType || "").toLowerCase() === "force")) return "force";
 }
 }
 if (src.kind === "classImprovement" || src.kind === "splashclassImprovement" || src.kind === "multiclassImprovement") {
 let impCls = src.className || (src.parent?.kind === "class" ? src.parent.name : "");
 if (!impCls && src.name) {
 const impArr = src.kind === "classImprovement"
 ? (typeof SW5E_CLASS_IMPROVEMENTS !== "undefined" ? SW5E_CLASS_IMPROVEMENTS : [])
 : src.kind === "splashclassImprovement"
 ? (typeof SW5E_SPLASHCLASS_IMPROVEMENTS !== "undefined" ? SW5E_SPLASHCLASS_IMPROVEMENTS : [])
 : (typeof SW5E_MULTICLASS_IMPROVEMENTS !== "undefined" ? SW5E_MULTICLASS_IMPROVEMENTS : []);
 const nk = normalizeName(src.name);
 const rec = impArr.find(r => r && (
 normalizeName(r.label) === nk ||
 normalizeName(r.name) === nk ||
 normalizeName((r.className || r.name || "") + " " + (src.kind === "classImprovement" ? "Improvement" : src.kind === "splashclassImprovement" ? "Splashclass Improvement" : "Multiclass Improvement")) === nk
 ));
 if (rec?.className) impCls = rec.className;
 }
 const clsRec = impCls ? classRecord(impCls) : null;
 if (String(clsRec?.casterType || "").trim().toLowerCase() === "force") return "force";
 }
 if (src.kind === "feat") {
 const ft = featRule(src.name);
 if ((ft?.effects || []).some(e => e && e.type === "grantPower" && String(e.powerType || "").toLowerCase() === "force")) return "force";
 }
 }
 if (Number(pool.castSlotLevel) > 0 && casting) {
 if (casting.hasForce && !casting.hasTech) return "force";
 if (casting.hasTech && !casting.hasForce) return "tech";
 }
 return "";
}
const FORCE_ALIGNMENT_TONES = Object.freeze(["light", "dark", "neutral"]);
function resolveForceAlignmentTone(alignment) {
 const raw = String(alignment == null ? "" : alignment).trim().toLowerCase().replace(/\s+/g, " ");
 if (!raw || raw === "unaligned") return "light";
 if (/\bnon[-\s]?(?:light|dark|good|evil|balanced|neutral)\b/.test(raw)) return "light";
 if (/\b(?:light|good|lg|ng|cg|ll|nl|cl)\b/.test(raw)) return "light";
 if (/\b(?:dark|evil|le|ne|ce|ld|nd|cd)\b/.test(raw)) return "dark";
 if (/\b(?:balanced|universal|neutral|ln|tn|cn|lb|nb|cb|n)\b/.test(raw)) return "neutral";
 return "light";
}
function resolveActorForceAlignmentTone(profile, session, opts = {}) {
 const enabled = opts && opts.alignmentForceColor !== undefined
 ? Boolean(opts.alignmentForceColor)
 : (getAlignmentForceColor());
 if (!enabled) return "light";
 const raw = profile?.characteristics?.alignment
 || profile?.statblock?.alignment
 || session?.characteristics?.alignment
 || "";
 return resolveForceAlignmentTone(raw);
}
const SW5E_CR_XP = Object.freeze({
 "0": 10, "1/8": 25, "1/4": 50, "1/2": 100,
 "1": 200, "2": 450, "3": 700, "4": 1100, "5": 1800,
 "6": 2300, "7": 2900, "8": 3900, "9": 5000, "10": 5900,
 "11": 7200, "12": 8400, "13": 10000, "14": 11500, "15": 13000,
 "16": 15000, "17": 18000, "18": 20000, "19": 22000, "20": 25000,
 "21": 33000, "22": 41000, "23": 50000, "24": 62000, "25": 75000,
 "26": 90000, "27": 105000, "28": 120000, "29": 135000, "30": 155000
});
function normalizeCrString(raw) {
 if (raw === null || raw === undefined || raw === "") return null;
 if (typeof raw === "number") {
 if (!Number.isFinite(raw) || raw < 0) return null;
 if (raw === 0) return "0";
 if (Math.abs(raw - 0.125) < 0.002) return "1/8";
 if (Math.abs(raw - 0.25) < 0.002) return "1/4";
 if (Math.abs(raw - 0.5) < 0.002) return "1/2";
 return String(Math.trunc(raw));
 }
 const s = String(raw).trim().replace(/^cr\s*/i, "").trim();
 if (!s || s === "\u2014" || s === "-") return null;
 if (s === "1/8" || s === "0.125") return "1/8";
 if (s === "1/4" || s === "0.25") return "1/4";
 if (s === "1/2" || s === "0.5") return "1/2";
 if (/^\d+$/.test(s)) return String(parseInt(s, 10));
 const n = Number(s);
 if (Number.isFinite(n) && n >= 0) {
 if (n === 0) return "0";
 if (Math.abs(n - 0.125) < 0.002) return "1/8";
 if (Math.abs(n - 0.25) < 0.002) return "1/4";
 if (Math.abs(n - 0.5) < 0.002) return "1/2";
 return String(Math.trunc(n));
 }
 return null;
}
function xpForCr(cr) {
 const norm = normalizeCrString(cr);
 if (norm === null) return null;
 return Object.prototype.hasOwnProperty.call(SW5E_CR_XP, norm) ? SW5E_CR_XP[norm] : null;
}
function resolveStatblockAttackModes(attack) {
 if (!attack || typeof attack !== "object") return [];
 const baseHits = Array.isArray(attack.hits) ? attack.hits.map(h => (h && typeof h === "object" ? { ...h } : h)).filter(Boolean) : [];
 const baseToHit = Number.isFinite(Number(attack.toHit)) ? Math.trunc(Number(attack.toHit)) : null;
 const baseReach = String(attack.reach || "").trim();
 const baseRange = String(attack.range || "").trim();
 const baseKind = String(attack.kind || "").trim();
 if (Array.isArray(attack.modes) && attack.modes.length > 0) {
 return attack.modes
 .filter(m => m && typeof m === "object")
 .map((m, idx) => ({
 id: String(m.id || ("mode-" + (idx + 1))).trim(),
 label: String(m.label || ("Mode " + (idx + 1))).trim(),
 kind: String(m.kind || baseKind).trim(),
 reach: m.reach !== undefined ? String(m.reach || "").trim() : baseReach,
 range: m.range !== undefined ? String(m.range || "").trim() : baseRange,
 toHit: Number.isFinite(Number(m.toHit)) ? Math.trunc(Number(m.toHit)) : baseToHit,
 hits: Array.isArray(m.hits) ? m.hits.map(h => (h && typeof h === "object" ? { ...h } : h)).filter(Boolean) : baseHits,
 ...(m.save ? { save: { ...m.save } } : {}),
 ...(m.condition ? { condition: m.condition } : {}),
 ...(m.ammoCost !== undefined ? { ammoCost: m.ammoCost } : {}),
 ...(m.note ? { note: String(m.note) } : {}),
 synthesized: false
 }));
 }
 const versatileHits = Array.isArray(attack.versatileHits)
 ? attack.versatileHits.map(h => (h && typeof h === "object" ? { ...h } : h)).filter(Boolean)
 : [];
 const hasVersatile = versatileHits.length > 0;
 const isMeleeOrRanged = /^meleeOrRanged/i.test(baseKind);
 if (!hasVersatile && !isMeleeOrRanged) return [];
 const isPower = /power$/i.test(baseKind);
 const meleeKind = isPower ? "meleePower" : "meleeWeapon";
 const rangedKind = isPower ? "rangedPower" : "rangedWeapon";
 if (isMeleeOrRanged && hasVersatile) {
 return [
 {
 id: "melee-1h",
 label: baseReach ? ("Melee 1H (" + baseReach + ")") : "Melee (1H)",
 kind: meleeKind,
 reach: baseReach || "5 ft.",
 range: "",
 toHit: baseToHit,
 hits: baseHits,
 synthesized: true
 },
 {
 id: "melee-2h",
 label: baseReach ? ("Melee 2H (" + baseReach + ")") : "Melee (2H Versatile)",
 kind: meleeKind,
 reach: baseReach || "5 ft.",
 range: "",
 toHit: baseToHit,
 hits: versatileHits,
 synthesized: true
 },
 {
 id: "ranged",
 label: baseRange ? ("Ranged (" + baseRange + ")") : "Ranged",
 kind: rangedKind,
 reach: "",
 range: baseRange,
 toHit: baseToHit,
 hits: baseHits,
 synthesized: true
 }
 ];
 }
 if (isMeleeOrRanged) {
 return [
 {
 id: "melee",
 label: baseReach ? ("Melee (" + baseReach + ")") : "Melee",
 kind: meleeKind,
 reach: baseReach || "5 ft.",
 range: "",
 toHit: baseToHit,
 hits: baseHits,
 synthesized: true
 },
 {
 id: "ranged",
 label: baseRange ? ("Ranged (" + baseRange + ")") : "Ranged",
 kind: rangedKind,
 reach: "",
 range: baseRange,
 toHit: baseToHit,
 hits: baseHits,
 synthesized: true
 }
 ];
 }
 return [
 {
 id: "one-handed",
 label: "One-handed",
 kind: baseKind || "meleeWeapon",
 reach: baseReach,
 range: baseRange,
 toHit: baseToHit,
 hits: baseHits,
 synthesized: true
 },
 {
 id: "two-handed",
 label: "Two-handed (Versatile)",
 kind: baseKind || "meleeWeapon",
 reach: baseReach,
 range: baseRange,
 toHit: baseToHit,
 hits: versatileHits,
 synthesized: true
 }
 ];
}
function _normalizeSaveOutcome(raw) {
 const s = String(raw || "").trim().toLowerCase();
 if (s === "success" || s === "succeeded" || s === "saved" || s === "save" || s === "pass" || s === "passed") {
  return "success";
 }
 return "fail";
}
function _normalizeSaveStateChanges(rawList) {
 if (!Array.isArray(rawList)) return [];
 const out = [];
 for (const entry of rawList) {
  if (!entry || typeof entry !== "object") continue;
  const label = String(entry.label || entry.name || "").trim();
  const detail = String(entry.detail || entry.note || entry.text || "").trim();
  if (!label && !detail) continue;
  out.push({
   kind: String(entry.kind || "state").trim(),
   label: label || detail,
   detail: label ? detail : "",
   delta: entry.delta !== undefined ? entry.delta : null,
   resourceId: entry.resourceId ? String(entry.resourceId) : "",
   cadence: entry.cadence ? String(entry.cadence) : "",
   amount: Number.isFinite(Number(entry.amount)) ? Number(entry.amount) : null
  });
 }
 return out;
}
function _computeSaveNeedMath(effectiveDc, flatTotal, bonusDice, autoFail, autoFailSources) {
 if (autoFail) {
  const srcTxt = Array.isArray(autoFailSources) && autoFailSources.length ? (" (" + autoFailSources.join(", ") + ")") : "";
  return { needOnD20: null, needOnD20Range: null, needLabel: "Automatically fails" + srcTxt };
 }
 if (!Number.isFinite(effectiveDc) || effectiveDc <= 0 || flatTotal === null || !Number.isFinite(flatTotal)) {
  return { needOnD20: null, needOnD20Range: null, needLabel: "" };
 }
 const dcInt = Math.trunc(effectiveDc);
 const needOnD20 = dcInt - flatTotal;
 let dMin = 0;
 let dMax = 0;
 let hasD = false;
 for (const raw of (Array.isArray(bonusDice) ? bonusDice : [])) {
  if (!raw) continue;
  const txt = String(typeof raw === "object" ? (raw.die || raw.dice || "") : raw).trim();
  const neg = (typeof raw === "object" && (raw.sign === "-" || raw.sign === "\u2212")) || txt[0] === "-" || txt[0] === "\u2212";
  const m = txt.replace(/^[+\u2212-]\s*/, "").match(/^(\d*)d(\d+)$/i);
  if (!m) continue;
  const c = m[1] ? Number(m[1]) : 1;
  const sz = Number(m[2]);
  if (!(c > 0) || !(sz > 0)) continue;
  hasD = true;
  if (neg) { dMin -= c * sz; dMax -= c; }
  else { dMin += c; dMax += c * sz; }
 }
 const lo = hasD ? (dcInt - (flatTotal + dMax)) : needOnD20;
 const hi = hasD ? (dcInt - (flatTotal + dMin)) : needOnD20;
 const needOnD20Range = { min: lo, max: hi };
 let needLabel = "";
 if (hi <= 1) needLabel = "Auto-succeeds (DC met)";
 else if (lo > 20) needLabel = "Impossible (needs " + lo + "+)";
 else {
  const cLo = Math.max(1, lo);
  const cHi = Math.min(20, hi);
  needLabel = cLo === cHi ? ("Needs " + cLo + "+ on d20") : ("Needs " + cLo + "\u2013" + cHi + "+ on d20");
 }
 return { needOnD20, needOnD20Range, needLabel };
}
function _buildSaveDamageResult(options, outcome, evasionTrait) {
 const rawDmg = (options.incomingDamage && typeof options.incomingDamage === "object")
  ? options.incomingDamage
  : ((options.damage && typeof options.damage === "object" && !Array.isArray(options.damage)) ? options.damage : {});
 const components = Array.isArray(options.damageComponents)
  ? options.damageComponents
  : (Array.isArray(options.incomingDamage)
   ? options.incomingDamage
   : (Array.isArray(rawDmg.components) ? rawDmg.components : []));
 const rawAmt = rawDmg.amount !== undefined
  ? rawDmg.amount
  : (options.incomingDamageAmount !== undefined
   ? options.incomingDamageAmount
   : (typeof options.incomingDamage === "number"
    ? options.incomingDamage
    : (options.isConcentration === true ? undefined : options.damageTaken)));
 const parsedAmt = (rawAmt !== null && rawAmt !== undefined && rawAmt !== "") ? Number(rawAmt) : NaN;
 const incomingAmount = (Number.isFinite(parsedAmt) && parsedAmt >= 0) ? parsedAmt : null;
 const baseNotation = components.length ? formatGroupedDamageNotation(components) : String(rawDmg.notation || "").trim();
 const hasDamage = Boolean(baseNotation || incomingAmount !== null);
 if (!hasDamage) {
  return {
   hasDamage: false,
   baseNotation: "",
   effectiveNotation: "",
   multiplier: 0,
   multiplierLabel: "",
   mitigationMode: "none",
   evasion: null,
   incomingAmount: null,
   effectiveAmount: null,
   components: []
  };
 }
 const saveEffect = String(options.saveEffect || rawDmg.saveEffect || "").trim().toLowerCase();
 const halfOnSuccess = Boolean(options.halfOnSuccess === true || rawDmg.halfOnSuccess === true || saveEffect === "half");
 const expSucc = options.onSuccessMultiplier !== undefined ? options.onSuccessMultiplier : rawDmg.onSuccessMultiplier;
 const expFail = options.onFailMultiplier !== undefined ? options.onFailMultiplier : rawDmg.onFailMultiplier;
 const baseSuccMult = (expSucc !== undefined && expSucc !== null && Number.isFinite(Number(expSucc)))
  ? Math.max(0, Number(expSucc))
  : (halfOnSuccess ? 0.5 : 0);
 const baseFailMult = (expFail !== undefined && expFail !== null && Number.isFinite(Number(expFail)))
  ? Math.max(0, Number(expFail))
  : 1;
 const isHalfForSave = halfOnSuccess || baseSuccMult === 0.5;
 let multiplier = outcome === "success" ? baseSuccMult : baseFailMult;
 let mitigationMode = multiplier === 0 ? "none" : (multiplier === 0.5 ? "half" : "full");
 let evasion = null;
 if (evasionTrait && isHalfForSave) {
  const evMult = outcome === "success" ? evasionTrait.onSuccessMultiplier : evasionTrait.onFailMultiplier;
  if (evMult < multiplier) {
   multiplier = evMult;
   mitigationMode = multiplier === 0 ? "evasion_none" : (multiplier === 0.5 ? "evasion_half" : mitigationMode);
   evasion = {
    applied: true,
    source: evasionTrait.source || "",
    note: evasionTrait.note || "",
    saveAbility: evasionTrait.saveAbility,
    multiplier
   };
  }
 }
 let multiplierLabel = "";
 if (multiplier === 0) multiplierLabel = evasion ? "No damage (0\u00d7, evasion)" : "No damage (0\u00d7)";
 else if (multiplier === 0.5) multiplierLabel = evasion ? "Half damage (\u00bd\u00d7, evasion)" : "Half damage (\u00bd\u00d7)";
 else if (multiplier === 1) multiplierLabel = "Full damage (1\u00d7)";
 else multiplierLabel = multiplier + "\u00d7 damage";
 const effectiveNotation = baseNotation
  ? (multiplier === 0 ? "0" : (multiplier === 0.5 ? ("\u00bd \u00d7 " + baseNotation) : (multiplier === 1 ? baseNotation : (multiplier + "\u00d7 " + baseNotation))))
  : "";
 const effectiveAmount = incomingAmount !== null ? Math.floor(incomingAmount * multiplier) : null;
 return {
  hasDamage: true,
  baseNotation,
  effectiveNotation,
  multiplier,
  multiplierLabel,
  mitigationMode,
  evasion,
  incomingAmount,
  effectiveAmount,
  components: components.slice()
 };
}
function _filterSaveRiders(options, outcome) {
 const rawRiders = Array.isArray(options.riders) ? options.riders : [];
 const matched = [];
 const conditions = Array.isArray(options.conditions) ? options.conditions.filter(Boolean).map(String) : [];
 const speedPenalties = Array.isArray(options.speedPenalties) ? options.speedPenalties.filter(Boolean) : [];
 const secondaryTargets = Array.isArray(options.secondaryTargets) ? options.secondaryTargets.filter(Boolean) : [];
 const notes = [];
 const pushUnique = (arr, val) => {
  if (!val) return;
  const k = typeof val === "string" ? val.trim().toLowerCase() : JSON.stringify(val);
  if (!k) return;
  if (!arr.some(x => (typeof x === "string" ? x.trim().toLowerCase() : JSON.stringify(x)) === k)) arr.push(val);
 };
 for (const r of rawRiders) {
  if (!r || typeof r !== "object") continue;
  const t = String(r.timing || r.when || r.trigger || "").trim().toLowerCase();
  const isFailOnly = t === "onfailedsave" || t === "onfail" || t === "fail" || t === "failed";
  const isSaveOnly = t === "onsave" || t === "onsuccess" || t === "success" || t === "saved";
  if (isFailOnly && outcome !== "fail") continue;
  if (isSaveOnly && outcome !== "success") continue;
  matched.push(r);
  if (Array.isArray(r.condition)) {
   for (const c of r.condition) pushUnique(conditions, String(c || "").trim());
  } else if (r.condition) {
   pushUnique(conditions, String(r.condition).trim());
  }
  if (Array.isArray(r.conditions)) {
   for (const c of r.conditions) pushUnique(conditions, String(c || "").trim());
  }
  if (r.speedPenalty) pushUnique(speedPenalties, r.speedPenalty);
  if (Array.isArray(r.speedPenalties)) {
   for (const sp of r.speedPenalties) pushUnique(speedPenalties, sp);
  }
  if (r.secondaryTarget) pushUnique(secondaryTargets, r.secondaryTarget);
  if (Array.isArray(r.secondaryTargets)) {
   for (const st of r.secondaryTargets) pushUnique(secondaryTargets, st);
  }
  if (r.note) pushUnique(notes, String(r.note).trim());
 }
 return { matched, conditions, speedPenalties, secondaryTargets, notes };
}
function buildSaveResolutionResultModel(profile, session = null, opts = {}) {
 const options = (opts && typeof opts === "object") ? opts : {};
 const rawPersp = String(options.perspective || "defender").trim().toLowerCase();
 const perspective = (rawPersp === "source" || rawPersp === "attacker") ? "source" : "defender";
 const outcome = _normalizeSaveOutcome(options.outcome);
 const outcomeLabel = perspective === "source"
  ? (outcome === "success" ? "Saved" : "Failed Save")
  : (outcome === "success" ? "Succeeded" : "Failed");
 const defProfile = perspective === "source" ? (options.targetProfile || null) : profile;
 const defSession = perspective === "source" ? (options.targetSession || null) : session;
 const rawSaveCtx = defProfile ? resolveSaveModalContext(defProfile, defSession, options.ability || "", options) : null;
 const canonAbility = (options.saveMath && options.saveMath.ability)
  || (rawSaveCtx && rawSaveCtx.ability)
  || String(options.ability || "").trim();
 const abilityShort = canonAbility ? canonAbility.slice(0, 3).toUpperCase() : "";
 const preMath = (options.saveMath && typeof options.saveMath === "object") ? options.saveMath : null;
 const dcVal = preMath && Number.isFinite(Number(preMath.dc))
  ? Number(preMath.dc)
  : (Number.isFinite(Number(options.dc)) ? Number(options.dc) : (rawSaveCtx ? rawSaveCtx.dc : null));
 const hasBaseTotal = Boolean(
  (preMath && (Number.isFinite(Number(preMath.projectedFlatTotal)) || Number.isFinite(Number(preMath.baseTotal))))
  || rawSaveCtx
 );
 const baseTotal = preMath && Number.isFinite(Number(preMath.projectedFlatTotal))
  ? Math.trunc(Number(preMath.projectedFlatTotal))
  : (preMath && Number.isFinite(Number(preMath.baseTotal))
   ? Math.trunc(Number(preMath.baseTotal))
   : (rawSaveCtx ? Math.trunc(Number(rawSaveCtx.baseTotal) || 0) : null));
 const baseBonusDice = preMath && Array.isArray(preMath.bonusDice)
  ? preMath.bonusDice.slice()
  : (preMath && Array.isArray(preMath.baseBonusDice)
   ? preMath.baseBonusDice.slice()
   : (rawSaveCtx && Array.isArray(rawSaveCtx.baseBonusDice) ? rawSaveCtx.baseBonusDice.slice() : []));
 const displayTotal = (preMath && preMath.totalDisplay)
  ? String(preMath.totalDisplay)
  : (hasBaseTotal ? formatToHitDisplay(baseTotal, baseBonusDice) : "");
 const isConcentration = Boolean(
  options.isConcentration === true
  || preMath?.isConcentration === true
  || rawSaveCtx?.isConcentration === true
 );
 const activeConcentrations = Array.isArray(options.activeConcentrations)
  ? options.activeConcentrations.filter(Boolean).map(String)
  : (Array.isArray(preMath?.activeConcentrations)
   ? preMath.activeConcentrations.slice()
   : (Array.isArray(rawSaveCtx?.activeConcentrations) ? rawSaveCtx.activeConcentrations.slice() : []));
 const concDcRaw = options.concentrationDc !== undefined
  ? options.concentrationDc
  : (preMath?.concentrationDc !== undefined ? preMath.concentrationDc : (rawSaveCtx ? rawSaveCtx.concentrationDc : null));
 const concDc = (concDcRaw !== null && concDcRaw !== undefined && Number.isFinite(Number(concDcRaw)) && Number(concDcRaw) > 0)
  ? Math.trunc(Number(concDcRaw))
  : null;
 const effectiveDc = (preMath && Number.isFinite(Number(preMath.effectiveDc)) && Number(preMath.effectiveDc) > 0)
  ? Math.trunc(Number(preMath.effectiveDc))
  : (Number.isFinite(Number(options.effectiveDc)) && Number(options.effectiveDc) > 0
   ? Math.trunc(Number(options.effectiveDc))
   : (Number.isFinite(dcVal) && dcVal > 0 ? Math.trunc(dcVal) : (isConcentration ? concDc : null)));
 const autoFail = Boolean(preMath?.autoFail || options.autoFail);
 const autoFailSources = Array.isArray(preMath?.autoFailSources) ? preMath.autoFailSources.slice() : [];
 const needInfo = (preMath && preMath.needLabel)
  ? {
   needOnD20: preMath.needOnD20 !== undefined ? preMath.needOnD20 : null,
   needOnD20Range: preMath.needOnD20Range || null,
   needLabel: String(preMath.needLabel)
  }
  : _computeSaveNeedMath(effectiveDc, baseTotal, baseBonusDice, autoFail, autoFailSources);
 const saveMath = {
  dc: dcVal,
  effectiveDc,
  baseTotal,
  baseBonusDice,
  displayTotal,
  needOnD20: needInfo.needOnD20,
  needOnD20Range: needInfo.needOnD20Range,
  needLabel: needInfo.needLabel,
  rollMode: preMath?.rollMode || options.rollMode || "normal",
  autoFail,
  autoFailSources,
  formulaEq: preMath?.formulaEq || rawSaveCtx?.baseFormula || "",
  formulaTerms: Array.isArray(preMath?.formulaTerms) ? preMath.formulaTerms.slice() : []
 };
 const evasionTrait = defProfile ? resolveSaveEvasionMitigation(defProfile, defSession, canonAbility) : null;
 const damage = _buildSaveDamageResult(options, outcome, evasionTrait);
 const concTracked = Boolean(isConcentration && (activeConcentrations.length > 0 || options.isConcentration === true));
 const concStatus = !concTracked ? "none" : (outcome === "success" ? "kept" : "ended");
 const concentration = {
  active: activeConcentrations.length > 0,
  tracked: concTracked,
  status: concStatus,
  label: concStatus === "kept"
   ? "Concentration kept"
   : (concStatus === "ended" ? "Concentration ended" : ""),
  dc: concDc,
  activeConcentrations
 };
 const riders = _filterSaveRiders(options, outcome);
 const grants = resolveSaveOutcomeGrants(profile, session, {
  ...options,
  ability: canonAbility,
  outcome,
  perspective,
  saveContext: perspective === "defender" ? rawSaveCtx : null,
  damageDealt: damage.hasDamage && damage.multiplier > 0,
  effectiveMultiplier: damage.multiplier
 });
 const stateChanges = _normalizeSaveStateChanges(options.stateChanges);
 const sections = {
  saveMath: Boolean(saveMath.dc !== null || saveMath.effectiveDc !== null || saveMath.displayTotal),
  damage: damage.hasDamage,
  concentration: concentration.tracked,
  riders: Boolean(
   riders.matched.length
   || riders.conditions.length
   || riders.speedPenalties.length
   || riders.secondaryTargets.length
   || riders.notes.length
  ),
  grants: grants.all.length > 0,
  stateChanges: stateChanges.length > 0
 };
 const hasSummaryContent = Object.values(sections).some(Boolean);
 return {
  perspective,
  ability: canonAbility,
  abilityShort,
  outcome,
  outcomeLabel,
  isConcentration,
  saveMath,
  damage,
  concentration,
  riders,
  grants,
  stateChanges,
  sections,
  hasSummaryContent
 };
}

