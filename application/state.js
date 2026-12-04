const SW5E_APP_VERSION = "v527";
const storageKey = "sw5e-character-viewer:v1";
const historyLimit = 30;
let storageIssue = "";

const _isPlainSessionObj = v => Boolean(v && typeof v === "object" && !Array.isArray(v));
const _isFiniteNum = v => typeof v === "number" && Number.isFinite(v);

const DEFAULT_BASE_THEME = "starfield";

const BASE_THEMES = Object.freeze([
  Object.freeze({ id: "dark", label: "Dark", summary: "Clean high-contrast dark slate", ready: true }),
  Object.freeze({ id: "light", label: "Light", summary: "Clean high-contrast daylight paper", ready: true }),
  Object.freeze({ id: "starfield", label: "Default", summary: "Deep-space starfield & translucent panels", ready: true }),
  Object.freeze({ id: "holopad", label: "Holopad", summary: "Chamfered datapad & holotable coordinate grid", ready: true }),
  Object.freeze({ id: "ship-hud", label: "Ship HUD", summary: "Tactical cockpit wireframe display & targeting reticles", ready: true })
]);

const FACTION_SKINS = Object.freeze([
  Object.freeze({ id: "", label: "None (Default)", summary: "No faction skin overlay", crestUrl: "", ready: true }),
  Object.freeze({ id: "old-republic", label: "Old Republic", summary: "Deep Coruscant navy, holo-blue & Senate gold", crestUrl: "assets/factions/old-republic.svg", ready: true }),
  Object.freeze({ id: "galactic-republic", label: "Galactic Republic", summary: "Titanium slate, armor steel & Clone crimson", crestUrl: "assets/factions/galactic-republic.svg", ready: true }),
  Object.freeze({ id: "sith-empire", label: "Sith Empire", summary: "Cold obsidian-gunmetal, Imperial red & steel-white", crestUrl: "assets/factions/sith-empire.svg", ready: true }),
  Object.freeze({ id: "jedi-order", label: "Jedi Order", summary: "Calm temple slate, parchment-gold & saber cyan/emerald", crestUrl: "assets/factions/jedi-order.svg", ready: true }),
  Object.freeze({ id: "sith", label: "Sith", summary: "Deep obsidian, Sith crimson & ember gold", crestUrl: "assets/factions/sith.svg", ready: true }),
  Object.freeze({ id: "mandalorian", label: "Mandalorian", summary: "Brushed beskar gunmetal, tarnished silver & forge-orange/sage-teal", crestUrl: "assets/factions/mandalorian.svg", ready: true }),
  Object.freeze({ id: "bounty-hunter", label: "Bounty Hunter / Guild", summary: "Weathered olive-charcoal, amber-ochre & rust with chain-code strip", crestUrl: "assets/factions/bounty-hunter-house-benelex.svg", aurebeshDecode: true, ready: true }),
  Object.freeze({ id: "hutt-cartel", label: "Hutt Cartel", summary: "Smoky plum-charcoal, tarnished gold & cantina-jade with credit-chip pips", crestUrl: "assets/factions/hutt-cartel.svg", ready: true }),
  Object.freeze({ id: "galactic-empire", label: "Galactic Empire", summary: "Imperial gunmetal, crisp crimson & stark military corners with rank-plaque pips", crestUrl: "assets/factions/galactic-empire.svg", ready: true }),
  Object.freeze({ id: "rebel-alliance", label: "Rebel Alliance", summary: "Olive-charcoal, flightsuit orange & field-stencil corners with domino pips", crestUrl: "assets/factions/rebel-alliance.svg", ready: true }),
  Object.freeze({ id: "cis", label: "Confederacy of Independent Systems", summary: "Navy-slate, droid-console cyan & amber with angled separatist corners and 60° hex pips", crestUrl: "assets/factions/cis.svg", ready: true }),
  Object.freeze({ id: "new-republic", label: "New Republic", summary: "Midnight-navy, cobalt & gold with diplomatic corners and command-dot pips", crestUrl: "assets/factions/new-republic.svg", ready: true }),
  Object.freeze({ id: "first-order", label: "First Order", summary: "Obsidian, crimson & chrome with razor-edged corners and cuff-bar pips", crestUrl: "assets/factions/first-order.svg", ready: true }),
  Object.freeze({ id: "resistance", label: "Resistance", summary: "Weathered olive, burnt orange & patchwork-bracket corners with field-cell pips", crestUrl: "assets/factions/resistance.svg", ready: true }),
  Object.freeze({ id: "fulcrum", label: "Fulcrum", summary: "Indigo-slate, saber white & cyan with covert-ops corners and chevron-node pips", crestUrl: "assets/factions/fulcrum.svg", ready: true }),
  Object.freeze({ id: "galactic-senate", label: "Galactic Senate", summary: "Midnight-blue, royal blue & bronze with classical architectural corners and rotunda-arc pips", crestUrl: "assets/factions/galactic-senate.svg", ready: true }),
  Object.freeze({ id: "black-sun", label: "Black Sun", summary: "Obsidian-indigo, emerald & gold with syndicate faceted corners and solar-ray pips", crestUrl: "assets/factions/black-sun.svg", ready: true }),
  Object.freeze({ id: "crimson-dawn", label: "Crimson Dawn", summary: "Velvet-burgundy, blood-crimson & gold with luxe underworld corners and crescent-node pips", crestUrl: "assets/factions/crimson-dawn.svg", ready: true }),
  Object.freeze({ id: "pyke-syndicate", label: "Pyke Syndicate", summary: "Mine-obsidian & amber-kessoline with mask-slit beveled corners and crystalline spice-cell pips", crestUrl: "assets/factions/pyke-syndicate.svg", ready: true }),
  Object.freeze({ id: "chiss-ascendancy", label: "Chiss Ascendancy", summary: "Glacial-navy, ice-cyan & crimson with strict 90° minimalist corners and precision-grid pips", crestUrl: "assets/factions/chiss-ascendancy.svg", ready: true }),
  Object.freeze({ id: "eternal-empire", label: "Eternal Empire", summary: "Spire-charcoal, royal gold & cyan with Zakuul art-deco filigree corners and gilded-spire pips", crestUrl: "assets/factions/eternal-empire.svg", ready: true }),
  Object.freeze({ id: "inquisitorius", label: "Inquisitorius", summary: "Abyssal-black, crimson & chrome with gothic-cut corners and inquisitor-notch pips", crestUrl: "assets/factions/galactic-empire.svg", ready: true }),
  Object.freeze({ id: "trade-federation", label: "Trade Federation", summary: "Ledger-slate, bronze & teal with corporate-ledger corners and tally-bar pips", crestUrl: "assets/factions/trade-federation.svg", ready: true })
]);

const _BASE_THEME_SET = new Set(BASE_THEMES.map(t => t.id));
const _FACTION_SKIN_SET = new Set(FACTION_SKINS.map(f => f.id));
const _FACTION_SKIN_MAP = new Map(FACTION_SKINS.map(f => [f.id, f]));

function normalizeBaseTheme(raw, fallbackLight = false) {
  const s = String(raw || "").trim().toLowerCase();
  if (s === "default") return DEFAULT_BASE_THEME;
  if (_BASE_THEME_SET.has(s)) return s;
  return fallbackLight ? "light" : DEFAULT_BASE_THEME;
}

function normalizeFactionSkin(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (!s || s === "none" || s === "default") return "";
  return _FACTION_SKIN_SET.has(s) ? s : "";
}

function getFactionSkinById(raw) {
  const id = normalizeFactionSkin(raw);
  return _FACTION_SKIN_MAP.get(id) || null;
}

const SW5E_HEADER_DECORATORS = Object.freeze([
  Object.freeze({ id: "none", label: "Clean (Default)", summary: "Standard uncluttered sheet header" }),
  Object.freeze({ id: "class-emblem", label: "Class Emblem", summary: "Tinted SW5e class crest across top, sheet, and binder headers" }),
  Object.freeze({ id: "holo-rule", label: "Datapad Rule", summary: "Stepped Star Wars datapad hairline rule across sheet headers" }),
  Object.freeze({ id: "telemetry-bar", label: "Tactical Strip", summary: "Bridge-console command strip and top datum accent rails" })
]);

const SW5E_PANEL_DECORATORS = Object.freeze([
  Object.freeze({ id: "none", label: "Clean (Default)", summary: "Standard uncluttered panel frames" }),
  Object.freeze({ id: "corner-notches", label: "Corner Brackets", summary: "Crisp 4-corner L-brackets and accent-tipped section dividers" }),
  Object.freeze({ id: "datapad-bezel", label: "Datapad Bezel", summary: "Recessed top rail, bevel caps, and center-weighted dividers" }),
  Object.freeze({ id: "holo-trim", label: "Holo Trim", summary: "Tinted perimeter rim, subtle edge glow, and dual-tone hairlines" })
]);

const SW5E_PORTRAIT_DECORATORS = Object.freeze([
  Object.freeze({ id: "none", label: "Clean (Default)", summary: "Standard portrait without extra frame" }),
  Object.freeze({ id: "holo-ring", label: "Holo Ring", summary: "Crisp double-ring accent border around portrait" }),
  Object.freeze({ id: "targeting-brackets", label: "Reticle Brackets", summary: "L-shaped tactical corner brackets around portrait" }),
  Object.freeze({ id: "gilded-crest", label: "Crest Halo", summary: "Warm gilded double-ring halo around portrait" })
]);

const SW5E_CLASS_THEME_PRESETS = Object.freeze([
  Object.freeze({ id: "berserker", label: "Berserker", baseTheme: "ship-hud", faction: "mandalorian", headerAccent: "telemetry-bar", panelFlair: "corner-notches", portraitFrame: "targeting-brackets", iconUrl: "assets/classes/berserker.svg", summary: "Ship HUD · Mandalorian · Tactical Strip & Reticle" }),
  Object.freeze({ id: "consular", label: "Consular", baseTheme: "starfield", faction: "jedi-order", headerAccent: "class-emblem", panelFlair: "holo-trim", portraitFrame: "gilded-crest", iconUrl: "assets/classes/consular.svg", summary: "Default · Jedi Order · Class Emblem & Crest Halo" }),
  Object.freeze({ id: "engineer", label: "Engineer", baseTheme: "holopad", faction: "galactic-republic", headerAccent: "holo-rule", panelFlair: "datapad-bezel", portraitFrame: "targeting-brackets", iconUrl: "assets/classes/engineer.svg", summary: "Holopad · Galactic Republic · Datapad Rule & Reticle" }),
  Object.freeze({ id: "fighter", label: "Fighter", baseTheme: "ship-hud", faction: "rebel-alliance", headerAccent: "telemetry-bar", panelFlair: "corner-notches", portraitFrame: "targeting-brackets", iconUrl: "assets/classes/fighter.svg", summary: "Ship HUD · Rebel Alliance · Tactical Strip & Reticle" }),
  Object.freeze({ id: "guardian", label: "Guardian", baseTheme: "starfield", faction: "old-republic", headerAccent: "class-emblem", panelFlair: "holo-trim", portraitFrame: "gilded-crest", iconUrl: "assets/classes/guardian.svg", summary: "Default · Old Republic · Class Emblem & Crest Halo" }),
  Object.freeze({ id: "monk", label: "Monk", baseTheme: "holopad", faction: "jedi-order", headerAccent: "class-emblem", panelFlair: "holo-trim", portraitFrame: "holo-ring", iconUrl: "assets/classes/monk.svg", summary: "Holopad · Jedi Order · Class Emblem & Holo Ring" }),
  Object.freeze({ id: "operative", label: "Operative", baseTheme: "holopad", faction: "fulcrum", headerAccent: "holo-rule", panelFlair: "datapad-bezel", portraitFrame: "holo-ring", iconUrl: "assets/classes/operative.svg", summary: "Holopad · Fulcrum · Datapad Rule & Holo Ring" }),
  Object.freeze({ id: "scholar", label: "Scholar", baseTheme: "holopad", faction: "galactic-senate", headerAccent: "class-emblem", panelFlair: "holo-trim", portraitFrame: "gilded-crest", iconUrl: "assets/classes/scholar.svg", summary: "Holopad · Galactic Senate · Class Emblem & Crest Halo" }),
  Object.freeze({ id: "scout", label: "Scout", baseTheme: "ship-hud", faction: "bounty-hunter", headerAccent: "telemetry-bar", panelFlair: "corner-notches", portraitFrame: "targeting-brackets", iconUrl: "assets/classes/scout.svg", summary: "Ship HUD · Bounty Hunter · Tactical Strip & Reticle" }),
  Object.freeze({ id: "sentinel", label: "Sentinel", baseTheme: "starfield", faction: "new-republic", headerAccent: "holo-rule", panelFlair: "datapad-bezel", portraitFrame: "holo-ring", iconUrl: "assets/classes/sentinel.svg", summary: "Default · New Republic · Datapad Rule & Holo Ring" })
]);

const _HEADER_DECORATOR_SET = new Set(SW5E_HEADER_DECORATORS.map(d => d.id));
const _PANEL_DECORATOR_SET = new Set(SW5E_PANEL_DECORATORS.map(d => d.id));
const _PORTRAIT_DECORATOR_SET = new Set(SW5E_PORTRAIT_DECORATORS.map(d => d.id));
const _CLASS_THEME_PRESET_MAP = new Map(SW5E_CLASS_THEME_PRESETS.map(p => [p.id, p]));

function normalizeHeaderDecorator(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (!s || s === "default") return "none";
  return _HEADER_DECORATOR_SET.has(s) ? s : "none";
}

function normalizePanelDecorator(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (!s || s === "default") return "none";
  return _PANEL_DECORATOR_SET.has(s) ? s : "none";
}

function normalizePortraitDecorator(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (!s || s === "default") return "none";
  return _PORTRAIT_DECORATOR_SET.has(s) ? s : "none";
}

function normalizeUiDecorators(raw) {
  if (!_isPlainSessionObj(raw)) return { headerAccent: "none", panelFlair: "none", portraitFrame: "none" };
  return {
    headerAccent: normalizeHeaderDecorator(raw.headerAccent),
    panelFlair: normalizePanelDecorator(raw.panelFlair),
    portraitFrame: normalizePortraitDecorator(raw.portraitFrame)
  };
}

function getClassThemePresetById(raw) {
  const key = String(raw || "").trim().toLowerCase();
  return key ? (_CLASS_THEME_PRESET_MAP.get(key) || null) : null;
}

function resolveClassThemePreset(profile, session) {
  if (!profile || profile.isStatblock) return null;
  const primaryName = (Array.isArray(profile.classes) && profile.classes[0]?.name) || profile.className || "";
  return getClassThemePresetById(primaryName);
}


const SW5E_CANONICAL_ALIGNMENTS = Object.freeze([
  "Lawful Light", "Neutral Light", "Chaotic Light",
  "Lawful Balanced", "Neutral Balanced", "Chaotic Balanced",
  "Lawful Dark", "Neutral Dark", "Chaotic Dark"
]);

const SW5E_ALIGNMENT_ROLL_TABLES = Object.freeze({
  morality: Object.freeze([
    { min: 1, max: 2, label: "Light", summary: "Usually the needs of others outweigh my own" },
    { min: 3, max: 4, label: "Dark", summary: "Usually my needs outweigh others'" },
    { min: 5, max: 6, label: "Balanced", summary: "Usually circumstances dictate whose needs are more important" }
  ]),
  society: Object.freeze([
    { min: 1, max: 2, label: "Lawful", summary: "The means are as important as the end" },
    { min: 3, max: 4, label: "Chaotic", summary: "The ends justify the means" },
    { min: 5, max: 6, label: "Neutral", summary: "Either the ends or the means may be more important, depending" }
  ])
});

function rollSw5eAlignment(rng = Math.random) {
  const rollD6 = () => 1 + Math.floor(rng() * 6);
  const moralityRoll = rollD6();
  const societyRoll = rollD6();
  const mRow = SW5E_ALIGNMENT_ROLL_TABLES.morality.find(r => moralityRoll >= r.min && moralityRoll <= r.max) || SW5E_ALIGNMENT_ROLL_TABLES.morality[2];
  const sRow = SW5E_ALIGNMENT_ROLL_TABLES.society.find(r => societyRoll >= r.min && societyRoll <= r.max) || SW5E_ALIGNMENT_ROLL_TABLES.society[2];
  return {
    alignment: sRow.label + " " + mRow.label,
    morality: mRow.label,
    society: sRow.label,
    moralityRoll,
    societyRoll
  };
}

const CHARACTERISTIC_KEY_MAP = Object.freeze({
  alignment: "alignment",
  gender: "gender",
  sex: "gender",
  "sex / gender": "gender",
  placeofbirth: "placeOfBirth",
  "place of birth": "placeOfBirth",
  age: "age",
  height: "height",
  weight: "weight",
  eyes: "eyes",
  skin: "skin",
  hair: "hair",
  appearance: "appearance",
  personalitytraits: "personalityTraits",
  "personality traits": "personalityTraits",
  personality: "personalityTraits",
  ideals: "ideals",
  ideal: "ideals",
  bonds: "bonds",
  bond: "bonds",
  flaws: "flaws",
  flaw: "flaws",
  backstory: "backstory"
});

const CHARACTERISTIC_ORDER = Object.freeze([
  "alignment", "gender", "placeOfBirth", "age", "height", "weight",
  "eyes", "skin", "hair", "appearance", "personalityTraits",
  "ideals", "bonds", "flaws", "backstory"
]);

const CHARACTERISTIC_LABELS = Object.freeze({
  alignment: "Alignment",
  gender: "Sex / Gender",
  placeOfBirth: "Place of Birth",
  age: "Age",
  height: "Height",
  weight: "Weight",
  eyes: "Eyes",
  skin: "Skin",
  hair: "Hair",
  appearance: "Appearance",
  personalityTraits: "Personality Traits",
  ideals: "Ideals",
  bonds: "Bonds",
  flaws: "Flaws",
  backstory: "Backstory"
});

function normalizeCharacteristics(raw) {
  if (!_isPlainSessionObj(raw)) return {};
  const out = {};
  const entries = Object.entries(raw);
  // First pass: preserve already-canonical camelCase keys
  for (const [k, v] of entries) {
    if (typeof v !== "string") continue;
    const trimmed = v.trim();
    if (!trimmed) continue;
    if (CHARACTERISTIC_ORDER.includes(k)) {
      out[k] = trimmed;
    }
  }
  // Second pass: map legacy/Title Case SW5e Website Builder keys without clobbering canonical values
  for (const [k, v] of entries) {
    if (typeof v !== "string") continue;
    const trimmed = v.trim();
    if (!trimmed) continue;
    if (CHARACTERISTIC_ORDER.includes(k)) continue;
    const normKey = k.trim().toLowerCase().replace(/\s+/g, " ");
    const mapped = CHARACTERISTIC_KEY_MAP[normKey] || CHARACTERISTIC_KEY_MAP[normKey.replace(/\s+/g, "")];
    if (mapped) {
      if (!out[mapped]) out[mapped] = trimmed;
    } else {
      out[k.trim()] = trimmed;
    }
  }
  return out;
}

let fallbackID = 0;
const newID = () => globalThis.crypto?.randomUUID?.() || Date.now() + "-" + (++fallbackID);

const SW5E_PORTRAIT_SOURCES = Object.freeze(["auto", "archetype", "class", "species", "preset", "custom"]);
const SW5E_PORTRAIT_SHAPES = Object.freeze(["circle", "rounded"]);
const SW5E_PORTRAIT_PRESET_CATEGORIES = Object.freeze([
  Object.freeze({ id: "all", label: "All" }),
  Object.freeze({ id: "faction", label: "Factions" }),
  Object.freeze({ id: "faction-bonus", label: "Bonus Crests" }),
  Object.freeze({ id: "class", label: "Classes" })
]);
const SW5E_PORTRAIT_PRESETS = Object.freeze([
  // 23 Primary Faction Crests (assets/factions/)
  Object.freeze({ id: "faction:black-sun", label: "Black Sun", category: "faction", url: "assets/factions/black-sun.svg" }),
  Object.freeze({ id: "faction:bounty-hunter-batuu", label: "Bounty Hunters (Batuu)", category: "faction", url: "assets/factions/bounty-hunter-batuu.svg" }),
  Object.freeze({ id: "faction:bounty-hunter-house-benelex", label: "House Benelex", category: "faction", url: "assets/factions/bounty-hunter-house-benelex.svg" }),
  Object.freeze({ id: "faction:chiss-ascendancy", label: "Chiss Ascendancy", category: "faction", url: "assets/factions/chiss-ascendancy.svg" }),
  Object.freeze({ id: "faction:cis", label: "CIS (Separatists)", category: "faction", url: "assets/factions/cis.svg" }),
  Object.freeze({ id: "faction:crimson-dawn", label: "Crimson Dawn", category: "faction", url: "assets/factions/crimson-dawn.svg" }),
  Object.freeze({ id: "faction:eternal-empire", label: "Eternal Empire", category: "faction", url: "assets/factions/eternal-empire.svg" }),
  Object.freeze({ id: "faction:first-order", label: "First Order", category: "faction", url: "assets/factions/first-order.svg" }),
  Object.freeze({ id: "faction:fulcrum", label: "Fulcrum", category: "faction", url: "assets/factions/fulcrum.svg" }),
  Object.freeze({ id: "faction:galactic-empire", label: "Galactic Empire", category: "faction", url: "assets/factions/galactic-empire.svg" }),
  Object.freeze({ id: "faction:galactic-republic", label: "Galactic Republic", category: "faction", url: "assets/factions/galactic-republic.svg" }),
  Object.freeze({ id: "faction:galactic-senate", label: "Galactic Senate", category: "faction", url: "assets/factions/galactic-senate.svg" }),
  Object.freeze({ id: "faction:hutt-cartel", label: "Hutt Cartel", category: "faction", url: "assets/factions/hutt-cartel.svg" }),
  Object.freeze({ id: "faction:jedi-order", label: "Jedi Order", category: "faction", url: "assets/factions/jedi-order.svg" }),
  Object.freeze({ id: "faction:mandalorian", label: "Mandalorian", category: "faction", url: "assets/factions/mandalorian.svg" }),
  Object.freeze({ id: "faction:new-republic", label: "New Republic", category: "faction", url: "assets/factions/new-republic.svg" }),
  Object.freeze({ id: "faction:old-republic", label: "Old Republic", category: "faction", url: "assets/factions/old-republic.svg" }),
  Object.freeze({ id: "faction:pyke-syndicate", label: "Pyke Syndicate", category: "faction", url: "assets/factions/pyke-syndicate.svg" }),
  Object.freeze({ id: "faction:rebel-alliance", label: "Rebel Alliance", category: "faction", url: "assets/factions/rebel-alliance.svg" }),
  Object.freeze({ id: "faction:resistance", label: "Resistance", category: "faction", url: "assets/factions/resistance.svg" }),
  Object.freeze({ id: "faction:sith", label: "Sith", category: "faction", url: "assets/factions/sith.svg" }),
  Object.freeze({ id: "faction:sith-empire", label: "Sith Empire", category: "faction", url: "assets/factions/sith-empire.svg" }),
  Object.freeze({ id: "faction:trade-federation", label: "Trade Federation", category: "faction", url: "assets/factions/trade-federation.svg" }),
  // 14 Bonus Faction Crests (assets/factions/bonus/)
  Object.freeze({ id: "faction-bonus:clan-mudhorn", label: "Clan Mudhorn", category: "faction-bonus", url: "assets/factions/bonus/clan-mudhorn.svg" }),
  Object.freeze({ id: "faction-bonus:clan-vizsla", label: "Clan Vizsla", category: "faction-bonus", url: "assets/factions/bonus/clan-vizsla.svg" }),
  Object.freeze({ id: "faction-bonus:clan-wren", label: "Clan Wren", category: "faction-bonus", url: "assets/factions/bonus/clan-wren.svg" }),
  Object.freeze({ id: "faction-bonus:corporate-sector-authority", label: "Corporate Sector Authority", category: "faction-bonus", url: "assets/factions/bonus/corporate-sector-authority.svg" }),
  Object.freeze({ id: "faction-bonus:czerka-corporation", label: "Czerka Corporation", category: "faction-bonus", url: "assets/factions/bonus/czerka-corporation.svg" }),
  Object.freeze({ id: "faction-bonus:inferno-squad", label: "Inferno Squad", category: "faction-bonus", url: "assets/factions/bonus/inferno-squad.svg" }),
  Object.freeze({ id: "faction-bonus:jedi-order-sw5e", label: "Jedi Order (SW5e)", category: "faction-bonus", url: "assets/factions/bonus/jedi-order-sw5e.svg" }),
  Object.freeze({ id: "faction-bonus:nihil", label: "Nihil", category: "faction-bonus", url: "assets/factions/bonus/nihil.svg" }),
  Object.freeze({ id: "faction-bonus:nite-owls", label: "Nite Owls", category: "faction-bonus", url: "assets/factions/bonus/nite-owls.svg" }),
  Object.freeze({ id: "faction-bonus:rogue-squadron", label: "Rogue Squadron", category: "faction-bonus", url: "assets/factions/bonus/rogue-squadron.svg" }),
  Object.freeze({ id: "faction-bonus:shadow-collective", label: "Shadow Collective", category: "faction-bonus", url: "assets/factions/bonus/shadow-collective.svg" }),
  Object.freeze({ id: "faction-bonus:the-exchange", label: "The Exchange", category: "faction-bonus", url: "assets/factions/bonus/the-exchange.svg" }),
  Object.freeze({ id: "faction-bonus:wolfpack", label: "Wolfpack", category: "faction-bonus", url: "assets/factions/bonus/wolfpack.svg" }),
  Object.freeze({ id: "faction-bonus:zann-consortium", label: "Zann Consortium", category: "faction-bonus", url: "assets/factions/bonus/zann-consortium.svg" }),
  // 10 SW5e Class Icons (assets/classes/)
  Object.freeze({ id: "class:berserker", label: "Berserker", category: "class", url: "assets/classes/berserker.svg" }),
  Object.freeze({ id: "class:consular", label: "Consular", category: "class", url: "assets/classes/consular.svg" }),
  Object.freeze({ id: "class:engineer", label: "Engineer", category: "class", url: "assets/classes/engineer.svg" }),
  Object.freeze({ id: "class:fighter", label: "Fighter", category: "class", url: "assets/classes/fighter.svg" }),
  Object.freeze({ id: "class:guardian", label: "Guardian", category: "class", url: "assets/classes/guardian.svg" }),
  Object.freeze({ id: "class:monk", label: "Monk", category: "class", url: "assets/classes/monk.svg" }),
  Object.freeze({ id: "class:operative", label: "Operative", category: "class", url: "assets/classes/operative.svg" }),
  Object.freeze({ id: "class:scholar", label: "Scholar", category: "class", url: "assets/classes/scholar.svg" }),
  Object.freeze({ id: "class:scout", label: "Scout", category: "class", url: "assets/classes/scout.svg" }),
  Object.freeze({ id: "class:sentinel", label: "Sentinel", category: "class", url: "assets/classes/sentinel.svg" })
]);
const _SW5E_PORTRAIT_PRESET_MAP = new Map(SW5E_PORTRAIT_PRESETS.map(p => [p.id, p]));

function getPortraitPresetById(id) {
  const key = typeof id === "string" ? id.trim().toLowerCase() : "";
  return key ? (_SW5E_PORTRAIT_PRESET_MAP.get(key) || null) : null;
}

function normalizePortraitPresetId(raw) {
  const found = getPortraitPresetById(raw);
  return found ? found.id : "";
}

const SW5E_PORTRAIT_LIMITS = Object.freeze({
  maxDimension: 384,
  minDimension: 160,
  maxDataUrlChars: 160000,
  maxInputFileBytes: 15 * 1024 * 1024,
  webpQuality: 0.82,
  jpegQuality: 0.84,
  minQuality: 0.45
});
const SW5E_PORTRAIT_DEFAULTS = Object.freeze({
  source: "auto",
  shape: "circle",
  zoom: 1,
  focalX: 50,
  focalY: 20,
  imageIndex: 0,
  presetId: "",
  customDataUrl: ""
});

function estimatePortraitDataUrlBytes(dataUrl) {
  if (typeof dataUrl !== "string") return 0;
  const comma = dataUrl.indexOf(";base64,");
  if (comma < 0) return 0;
  const b64 = dataUrl.slice(comma + 8).trim();
  if (!b64) return 0;
  const pad = b64.endsWith("==") ? 2 : (b64.endsWith("=") ? 1 : 0);
  return Math.max(0, Math.floor((b64.length * 3) / 4) - pad);
}

function normalizePortraitConfig(raw) {
  const src = _isPlainSessionObj(raw) ? raw : {};
  const rawSource = typeof src.source === "string" ? src.source.trim().toLowerCase() : "";
  const rawShape = typeof src.shape === "string" ? src.shape.trim().toLowerCase() : "";
  const shape = SW5E_PORTRAIT_SHAPES.includes(rawShape) ? rawShape : SW5E_PORTRAIT_DEFAULTS.shape;
  const numZoom = Number(src.zoom);
  const zoom = Number.isFinite(numZoom)
    ? Math.round(Math.min(2.5, Math.max(1, numZoom)) * 100) / 100
    : SW5E_PORTRAIT_DEFAULTS.zoom;
  const numX = Number(src.focalX);
  const focalX = Number.isFinite(numX)
    ? Math.round(Math.min(100, Math.max(0, numX)))
    : SW5E_PORTRAIT_DEFAULTS.focalX;
  const numY = Number(src.focalY);
  const focalY = Number.isFinite(numY)
    ? Math.round(Math.min(100, Math.max(0, numY)))
    : SW5E_PORTRAIT_DEFAULTS.focalY;
  const numIdx = Number(src.imageIndex);
  const imageIndex = Number.isInteger(numIdx) && numIdx >= 0 ? numIdx : 0;
  const presetId = normalizePortraitPresetId(src.presetId);
  const rawCustom = typeof src.customDataUrl === "string" ? src.customDataUrl.trim() : "";
  const customDataUrl = (
    rawCustom.length <= SW5E_PORTRAIT_LIMITS.maxDataUrlChars &&
    /^data:image\/(?:webp|png|jpeg|jpg|gif);base64,[A-Za-z0-9+/=]+$/i.test(rawCustom)
  ) ? rawCustom : "";
  let source = SW5E_PORTRAIT_SOURCES.includes(rawSource) ? rawSource : SW5E_PORTRAIT_DEFAULTS.source;
  if (source === "custom" && !customDataUrl) source = SW5E_PORTRAIT_DEFAULTS.source;
  if (source === "preset" && !presetId) source = SW5E_PORTRAIT_DEFAULTS.source;
  return { source, shape, zoom, focalX, focalY, imageIndex, presetId, customDataUrl };
}


const SW5E_IMPORT_TWEAK_STATUSES = Object.freeze(["pending", "kept", "removed"]);
const SW5E_IMPORT_TWEAK_MATCH_KINDS = Object.freeze(["already_calculated", "possible_rule_match", "manual"]);

function normalizeImportTweakRecord(raw, idx = 0) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const id = typeof raw.id === "string" && raw.id.trim() ? raw.id.trim() : ("tweak-" + idx);
  const category = typeof raw.category === "string" && raw.category.trim() ? raw.category.trim() : "stat";
  const target = typeof raw.target === "string" ? raw.target.trim() : "";
  const field = typeof raw.field === "string" && raw.field.trim() ? raw.field.trim() : "bonus";
  const mode = raw.mode === "override" ? "override" : "bonus";
  const rawVal = raw.value;
  let value = 0;
  if (typeof rawVal === "number" && Number.isFinite(rawVal)) value = rawVal;
  else if (typeof rawVal === "string" && rawVal.trim()) value = rawVal.trim();
  else return null;
  const status = SW5E_IMPORT_TWEAK_STATUSES.includes(raw.status) ? raw.status : "pending";
  const matchKind = SW5E_IMPORT_TWEAK_MATCH_KINDS.includes(raw.matchKind) ? raw.matchKind : "manual";
  const matchedSources = Array.isArray(raw.matchedSources)
    ? raw.matchedSources
        .filter(s => s && typeof s === "object" && typeof s.name === "string" && s.name.trim())
        .map(s => ({
          kind: typeof s.kind === "string" ? s.kind.trim() : "",
          name: s.name.trim(),
          detail: typeof s.detail === "string" ? s.detail.trim() : "",
          ...(Number.isFinite(Number(s.effectValue)) ? { effectValue: Number(s.effectValue) } : {})
        }))
    : [];
  const out = {
    id,
    category,
    target,
    field,
    mode,
    value,
    statKey: typeof raw.statKey === "string" ? raw.statKey.trim() : "",
    itemId: typeof raw.itemId === "string" ? raw.itemId.trim() : "",
    elementKey: typeof raw.elementKey === "string" ? raw.elementKey.trim() : "",
    label: typeof raw.label === "string" && raw.label.trim() ? raw.label.trim() : (target || id),
    status,
    matchKind,
    matchSummary: typeof raw.matchSummary === "string" ? raw.matchSummary.trim() : "",
    matchedSources
  };
  if (Number.isFinite(Number(raw.rawValue))) out.rawValue = Number(raw.rawValue);
  return out;
}

function defaultHighLevelCasting(raw) {
  const src = _isPlainSessionObj(raw) ? raw : {};
  return {
    level4: Boolean(src.level4),
    level5: Boolean(src.level5),
    level6: Boolean(src.level6),
    level7: Boolean(src.level7),
    level8: Boolean(src.level8),
    level9: Boolean(src.level9)
  };
}

function applySharedSessionDefaults(session) {
  if (!session || typeof session !== "object") return session;
  // Numeric counters & pools (preserve explicit 0)
  if (!_isFiniteNum(session.hp)) session.hp = 0;
  if (!_isFiniteNum(session.temp)) session.temp = 0;
  if (!_isFiniteNum(session.credits)) session.credits = 0;
  if (!_isFiniteNum(session.exhaustion)) session.exhaustion = 0;
  if (!_isFiniteNum(session.forceUsed)) session.forceUsed = 0;
  if (!_isFiniteNum(session.techUsed)) session.techUsed = 0;
  if (!_isFiniteNum(session.tempForce)) session.tempForce = 0;
  if (!_isFiniteNum(session.tempTech)) session.tempTech = 0;
  if (!_isFiniteNum(session.superiorityUsed)) session.superiorityUsed = 0;
  // Boolean flags (preserve explicit false)
  if (typeof session.inspiration !== "boolean") session.inspiration = false;
  if (typeof session.trackEquipmentConsumption !== "boolean") session.trackEquipmentConsumption = true;
  if (typeof session.classImprovementEnabled !== "boolean") session.classImprovementEnabled = false;
  if (typeof session.reckless !== "boolean") session.reckless = false;
  // String choices & active labels (preserve explicit "")
  if (typeof session.tempSource !== "string") session.tempSource = "";
  if (typeof session.approach !== "string") session.approach = "";
  if (typeof session.concentration !== "string") session.concentration = "";
  if (typeof session.sizeOverride !== "string") session.sizeOverride = "";
  if (typeof session.classChoice !== "string") session.classChoice = "";
  if (typeof session.channelForceChoice !== "string") session.channelForceChoice = "";
  if (typeof session.signaturePower !== "string") session.signaturePower = "";
  if (typeof session.forceAffinity !== "string") session.forceAffinity = "";
  // Nullable active state
  if (session.rage === undefined) session.rage = null;
  // Collections (arrays)
  if (!Array.isArray(session.equipped)) {
    session.equipped = [];
  } else {
    session.equipped = session.equipped
      .filter(it => it && typeof it === "object")
      .map(it => {
        if (it.attackBonus !== undefined && !_isFiniteNum(Number(it.attackBonus))) it.attackBonus = 0;
        else if (it.attackBonus !== undefined) it.attackBonus = Number(it.attackBonus);
        if (it.damageBonus !== undefined && !_isFiniteNum(Number(it.damageBonus))) it.damageBonus = 0;
        else if (it.damageBonus !== undefined) it.damageBonus = Number(it.damageBonus);
        if (it.acBonus !== undefined && !_isFiniteNum(Number(it.acBonus))) it.acBonus = 0;
        else if (it.acBonus !== undefined) it.acBonus = Number(it.acBonus);
        if (it.saveBonus !== undefined && !_isFiniteNum(Number(it.saveBonus))) it.saveBonus = 0;
        else if (it.saveBonus !== undefined) it.saveBonus = Number(it.saveBonus);
        if (it.toHitOverride !== undefined && it.toHitOverride !== null) {
          it.toHitOverride = _isFiniteNum(Number(it.toHitOverride)) ? Number(it.toHitOverride) : null;
        }
        if (it.damageOverride !== undefined && it.damageOverride !== null && typeof it.damageOverride !== "string") {
          it.damageOverride = String(it.damageOverride);
        }
        if (it.customNote !== undefined && typeof it.customNote !== "string") {
          it.customNote = "";
        }
        return it;
      });
  }
  if (!Array.isArray(session.feats)) session.feats = [];
  if (!Array.isArray(session.powers)) session.powers = [];
  if (!Array.isArray(session.maneuvers)) session.maneuvers = [];
  if (!Array.isArray(session.fightingStyles)) session.fightingStyles = [];
  if (!Array.isArray(session.fightingMasteries)) session.fightingMasteries = [];
  if (!Array.isArray(session.lightsaberForms)) session.lightsaberForms = [];
  if (!Array.isArray(session.weaponFocuses)) session.weaponFocuses = [];
  if (!Array.isArray(session.weaponSupremacies)) session.weaponSupremacies = [];
  if (!Array.isArray(session.classOptions)) session.classOptions = [];
  if (!Array.isArray(session.multiclassImprovements)) session.multiclassImprovements = [];
  if (!Array.isArray(session.effects)) session.effects = [];
  if (!Array.isArray(session.consumableEffects)) session.consumableEffects = [];
  if (!Array.isArray(session.levelHistory)) session.levelHistory = [];
  session.faction = normalizeFactionSkin(session.faction);
  session.uiDecorators = normalizeUiDecorators(session.uiDecorators);
  if (!Array.isArray(session.importTweaks)) {
    session.importTweaks = [];
  } else {
    session.importTweaks = session.importTweaks.map((tw, idx) => normalizeImportTweakRecord(tw, idx)).filter(Boolean);
  }
  if (!Array.isArray(session.companions)) {
    session.companions = [];
  } else {
    session.companions = session.companions
      .filter(c => c && typeof c === "object")
      .map((c, idx) => {
        if (!c.id || typeof c.id !== "string") c.id = "comp-" + idx;
        if (typeof c.name !== "string" || !c.name.trim()) c.name = String(c.statblock?.name || "Companion");
        if (!Array.isArray(c.conditions)) c.conditions = [];
        if (!Array.isArray(c.effects)) c.effects = [];
        if (!_isPlainSessionObj(c.rechargeSpent)) c.rechargeSpent = {};
        if (!_isPlainSessionObj(c.limitedSpent)) c.limitedSpent = {};
        if (!_isPlainSessionObj(c.spent)) c.spent = {};
        if (!_isPlainSessionObj(c.statModifiers)) c.statModifiers = {};
        if (typeof c.reactionUsed !== "boolean") c.reactionUsed = false;
        if (!_isFiniteNum(c.temp)) c.temp = 0;
        if (!_isFiniteNum(c.forceUsed)) c.forceUsed = 0;
        if (!_isFiniteNum(c.techUsed)) c.techUsed = 0;
        if (typeof c.concentration !== "string") c.concentration = "";
        if (!Array.isArray(c.selectedTraits)) {
          c.selectedTraits = [];
        } else {
          c.selectedTraits = c.selectedTraits.filter(x => typeof x === "string" && x.trim()).map(x => x.trim());
        }
        if (!_isPlainSessionObj(c.selectedTraitSnapshots)) c.selectedTraitSnapshots = {};
        if (c.overPbPenalty !== undefined && c.overPbPenalty !== null) {
          if (!_isPlainSessionObj(c.overPbPenalty) || !c.overPbPenalty.pool || !_isFiniteNum(c.overPbPenalty.amountPerTrait)) {
            c.overPbPenalty = null;
          }
        }
        return c;
      });
  }
  // Maps (plain objects)
  if (!_isPlainSessionObj(session.approaches)) session.approaches = {};
  if (!_isPlainSessionObj(session.spent)) session.spent = {};
  if (!_isPlainSessionObj(session.classOptionChoices)) session.classOptionChoices = {};
  if (!_isPlainSessionObj(session.combatOptionChoices)) session.combatOptionChoices = {};
  if (!_isPlainSessionObj(session.speciesTraitChoices)) session.speciesTraitChoices = {};
  if (!_isPlainSessionObj(session.backgroundChoices)) session.backgroundChoices = {};
  if (!_isPlainSessionObj(session.archetypeFeatureChoices)) session.archetypeFeatureChoices = {};
  if (!_isPlainSessionObj(session.multiclassProficiencyChoices)) session.multiclassProficiencyChoices = {};
  if (!_isPlainSessionObj(session.abilityAdjustments)) session.abilityAdjustments = {};
  if (!_isPlainSessionObj(session.skillOverrides)) session.skillOverrides = {};
  if (!_isPlainSessionObj(session.statModifiers)) session.statModifiers = {};
  if (!_isPlainSessionObj(session.elementOverrides)) session.elementOverrides = {};
  if (!_isPlainSessionObj(session.restRollValues)) session.restRollValues = {};
  if (session.infusedItem !== undefined && session.infusedItem !== null && !_isPlainSessionObj(session.infusedItem)) {
    session.infusedItem = null;
  }
  if (session.statblockState !== undefined && !_isPlainSessionObj(session.statblockState)) {
    session.statblockState = { rechargeSpent: {}, legendaryUsed: 0, limitedSpent: {}, componentHp: {} };
  }
  // Structured sub-objects
  if (!_isPlainSessionObj(session.death)) {
    session.death = { successes: 0, failures: 0 };
  } else {
    if (!_isFiniteNum(session.death.successes)) session.death.successes = 0;
    if (!_isFiniteNum(session.death.failures)) session.death.failures = 0;
  }
  if (!_isPlainSessionObj(session.highLevelCasting)) {
    session.highLevelCasting = defaultHighLevelCasting();
  } else {
    for (const k of ["level4", "level5", "level6", "level7", "level8", "level9"]) {
      if (typeof session.highLevelCasting[k] !== "boolean") session.highLevelCasting[k] = false;
    }
  }
  session.portrait = normalizePortraitConfig(session.portrait);
  return session;
}

function normalizeLoadedCharacter(character) {
  if (!character?.profile || !character?.session) return null;
  const {profile, session} = character;
  if (!profile.baseScores) profile.baseScores = {...(profile.scores || {})};
  if (!Array.isArray(profile.classes) || !profile.classes.length) {
    if (profile.className) {
      const baseRec = typeof classRecord === "function" ? classRecord(profile.className) : null;
      profile.classes = [{
        name: profile.className,
        levels: Number(profile.level) || 1,
        archetype: session.approach || profile.approach || "",
        hitDie: profile.hitDie || baseRec?.hitDie || 8,
        archetypeFlavor: profile.archetypeFlavor || baseRec?.archetypeFlavorName || "Archetype",
        isStarting: true
      }];
    } else {
      profile.classes = [];
    }
  } else if (!profile.isStatblock) {
    const cleanedClasses = [];
    for (const rawC of profile.classes) {
      if (!rawC || !rawC.name) continue;
      const cRec = typeof classRecord === "function" ? classRecord(rawC.name) : null;
      cleanedClasses.push({
        ...rawC,
        name: cRec?.name || String(rawC.name).trim(),
        levels: Math.max(1, Math.round(Number(rawC.levels ?? rawC.level) || 1)),
        hitDie: Number(rawC.hitDie || cRec?.hitDie) || 8,
        archetypeFlavor: rawC.archetypeFlavor || cRec?.archetypeFlavorName || "Archetype",
        isStarting: Boolean(rawC.isStarting)
      });
    }
    if (cleanedClasses.length) {
      let startIdx = cleanedClasses.findIndex(c => c.isStarting);
      if (startIdx < 0) startIdx = 0;
      const startingEntry = cleanedClasses.splice(startIdx, 1)[0];
      startingEntry.isStarting = true;
      for (const sec of cleanedClasses) sec.isStarting = false;
      profile.classes = [startingEntry, ...cleanedClasses];
      profile.className = startingEntry.name;
      profile.hitDie = startingEntry.hitDie;
      if (profile.archetypeFlavor !== undefined || profile.classes.length > 1) {
        profile.archetypeFlavor = startingEntry.archetypeFlavor;
      }
      if (profile.classes.length > 1) {
        const sumLevels = profile.classes.reduce((s, c) => s + c.levels, 0);
        profile.level = Math.max(1, Math.min(20, sumLevels));
      } else if (!Number.isFinite(Number(profile.level)) || Number(profile.level) < 1) {
        profile.level = Math.max(1, Math.min(20, startingEntry.levels));
      }
      if (profile.proficiency !== undefined || profile.classes.length > 1) {
        profile.proficiency = Math.floor((Math.max(1, Number(profile.level) || 1) - 1) / 4) + 2;
      }
    }
  }
  if (!profile.baseTraining) profile.baseTraining = {...(profile.training || {})};
  if (!profile.explicitTraining) profile.explicitTraining = {};
  profile.characteristics = normalizeCharacteristics(profile.characteristics);
  if (typeof profile.notes !== "string") profile.notes = "";
  if (!Array.isArray(profile.customLanguages)) profile.customLanguages = [];
  if (!Array.isArray(profile.customProficiencies)) profile.customProficiencies = [];
  if (typeof profile.speciesHalfHumanParent === "string") {
    const hhTrim = profile.speciesHalfHumanParent.trim();
    if (hhTrim) profile.speciesHalfHumanParent = hhTrim;
    else delete profile.speciesHalfHumanParent;
  } else if (profile.speciesHalfHumanParent !== undefined) {
    delete profile.speciesHalfHumanParent;
  }
  if (_isPlainSessionObj(profile.speciesAsi)) {
    const cleanAsi = {};
    for (const ab of ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"]) {
      const v = Number(profile.speciesAsi[ab]);
      if (Number.isFinite(v) && v > 0) cleanAsi[ab] = Math.round(v);
    }
    if (Object.keys(cleanAsi).length) profile.speciesAsi = cleanAsi;
    else delete profile.speciesAsi;
  } else if (profile.speciesAsi !== undefined) {
    delete profile.speciesAsi;
  }
  if (_isPlainSessionObj(profile.backgroundFeature)) {
    const bfName = typeof profile.backgroundFeature.name === "string" ? profile.backgroundFeature.name.trim() : "";
    if (bfName) {
      profile.backgroundFeature = {
        name: bfName,
        text: typeof profile.backgroundFeature.text === "string" ? profile.backgroundFeature.text : ""
      };
    } else {
      profile.backgroundFeature = null;
    }
  }

  // Legacy session migrations whose fallbacks derive from profile (must run before shared defaults)
  if (!Array.isArray(session.powers)) {
    session.powers = [...new Set([
      ...(profile.forcePowers || []),
      ...(profile.customForcePowers || []),
      ...(profile.techPowers || []),
      ...(profile.customTechPowers || [])
    ])];
  }
  if (!Array.isArray(session.maneuvers)) session.maneuvers = [...(profile.maneuvers || [])];
  if (typeof session.forceAffinity !== "string") {
    const cfNames = (profile.customFeatures || []).map(f => String(f.name || "").toLowerCase());
    session.forceAffinity = cfNames.some(n => /\bashla\b/.test(n)) ? "Ashla"
      : cfNames.some(n => /\bbendu\b/.test(n)) ? "Bendu"
      : cfNames.some(n => /\bbogan\b/.test(n)) ? "Bogan" : "";
  }
  {
    const totals = {};
    for (const c of profile.classes) {
      const key = "d" + (c.hitDie || (typeof classRecord === "function" ? classRecord(c.name)?.hitDie : 8) || 8);
      totals[key] = (totals[key] || 0) + (Number(c.levels || c.level) || 0);
    }
    if (!Object.keys(totals).length && profile?.isStatblock && profile?.statblock && typeof hitDiceMaxByDie === "function") {
      for (const hd of hitDiceMaxByDie(profile)) {
        totals[hd.key] = hd.max;
      }
    }
    if (!_isPlainSessionObj(session.hitDiceByDie)) {
      if (Object.keys(totals).length === 1 && _isFiniteNum(session.hitDice)) {
        const onlyKey = Object.keys(totals)[0];
        session.hitDiceByDie = { [onlyKey]: clamp(session.hitDice, 0, totals[onlyKey]) };
      } else if (Object.keys(totals).length) {
        session.hitDiceByDie = { ...totals };
      } else {
        session.hitDiceByDie = {};
      }
    } else if (!profile.isStatblock && Object.keys(totals).length) {
      for (const existingKey of Object.keys(session.hitDiceByDie)) {
        if (!(existingKey in totals)) delete session.hitDiceByDie[existingKey];
      }
      let hdSum = 0;
      for (const [k, maxVal] of Object.entries(totals)) {
        const prevVal = Number(session.hitDiceByDie[k]);
        const clampedVal = Number.isFinite(prevVal) ? Math.max(0, Math.min(maxVal, Math.floor(prevVal))) : maxVal;
        session.hitDiceByDie[k] = clampedVal;
        hdSum += clampedVal;
      }
      session.hitDice = hdSum;
    }
  }

  // Apply shared session defaults (identical between fresh import and reload/restore)
  applySharedSessionDefaults(session);

  // Post-default legacy migrations
  if (session.approach && profile.className && !session.approaches[profile.className]) {
    session.approaches[profile.className] = session.approach;
  }
  if (!_isFiniteNum(session.hitDice)) {
    session.hitDice = Object.values(session.hitDiceByDie).reduce((s, n) => s + (_isFiniteNum(n) ? n : 0), 0);
  }
  for (const item of session.equipped) {
    // Turn and attack scope cannot be recovered from the old persisted toggles.
    delete item.defensiveActive;
    delete item.direActive;
  }
  if (typeof reconcileCharacterChoices === "function") reconcileCharacterChoices(profile, session, { markReconciled: true });
  return character;
}

const windowNamePrefix = "SW5E_STATE_V1:";

function _slotDisplayName(character, fallback = "Unnamed character") {
  const raw = String(character?.profile?.name || "").trim();
  return raw || fallback;
}

function formatCharacterSlotSubtitle(character) {
  if (!character?.profile) return "";
  const { profile, session } = character;
  if (profile.isStatblock && profile.statblock) {
    const sb = profile.statblock;
    const baseType = String(sb.creatureType || "").trim();
    const typePart = baseType ? (baseType + (sb.subtype ? " (" + sb.subtype + ")" : "")) : (sb.subtype ? String(sb.subtype) : "");
    const typeLine = [sb.size, typePart].filter(Boolean).join(" ");
    return "CR " + (sb.cr ?? "0") + (typeLine ? " · " + typeLine : "");
  }
  const parts = [];
  if (Number.isFinite(Number(profile.level)) && Number(profile.level) > 0) {
    parts.push("Level " + Number(profile.level));
  }
  if (profile.species) parts.push(String(profile.species));
  const mc = typeof characterClasses === "function" ? characterClasses(profile, session) : [];
  const clsDisp = typeof formatClassSummary === "function"
    ? formatClassSummary(profile, session)
    : (profile.className || "");
  if (mc.length > 1 && clsDisp) {
    return (parts.length ? parts.join(" ") + " · " : "") + clsDisp;
  }
  if (profile.className) parts.push(String(profile.className));
  return parts.join(" ");
}

function _makeSlotRecord(character, opts = {}) {
  const normalized = normalizeLoadedCharacter(character);
  if (!normalized) return null;
  const now = opts.updatedAt || new Date().toISOString();
  const id = String(opts.id || "").trim() || ("slot-" + newID());
  const name = String(opts.name || "").trim() || _slotDisplayName(normalized);
  return {
    id,
    name,
    updatedAt: now,
    character: normalized
  };
}

function parseStoredState(raw) {
  if (!raw) return null;
  let stored;
  try {
    stored = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    return null;
  }
  if (!stored || typeof stored !== "object" || Array.isArray(stored)) return null;

  // Schema 2: multi-character local slot store
  if (stored.schema === 2 && Array.isArray(stored.slots) && Array.isArray(stored.history)) {
    const slots = [];
    const seenIds = new Set();
    for (const rawSlot of stored.slots) {
      if (!rawSlot || !rawSlot.character?.profile || !rawSlot.character?.session) continue;
      const rec = _makeSlotRecord(rawSlot.character, {
        id: rawSlot.id && !seenIds.has(String(rawSlot.id)) ? String(rawSlot.id) : ("slot-" + newID()),
        name: rawSlot.name,
        updatedAt: rawSlot.updatedAt
      });
      if (!rec) continue;
      seenIds.add(rec.id);
      slots.push(rec);
    }
    let activeSlotId = typeof stored.activeSlotId === "string" && slots.some(s => s.id === stored.activeSlotId)
      ? stored.activeSlotId
      : null;
    let activeChar = activeSlotId ? slots.find(s => s.id === activeSlotId).character : null;
    // Preserve in-memory app.character mutations when parseStoredState(JSON.stringify(app)) is called
    if (stored.character && stored.character.profile && stored.character.session) {
      const normTop = normalizeLoadedCharacter(stored.character);
      if (normTop) {
        if (activeSlotId) {
          const target = slots.find(s => s.id === activeSlotId);
          target.character = normTop;
          target.name = _slotDisplayName(normTop, target.name);
          activeChar = normTop;
        } else {
          const created = _makeSlotRecord(normTop);
          slots.push(created);
          activeSlotId = created.id;
          activeChar = created.character;
        }
      }
    }
    const theme = normalizeBaseTheme(stored.theme, Boolean(stored.light));
    return {
      schema: 2,
      activeSlotId,
      slots,
      character: activeChar,
      history: stored.history,
      theme,
      light: theme === "light"
    };
  }

  // Schema 1 (legacy single-character save): seamlessly migrate into slot store without data loss
  if (stored.schema === 1 && Array.isArray(stored.history) &&
      (!stored.character || (stored.character.profile && stored.character.session))) {
    const normalized = normalizeLoadedCharacter(stored.character);
    const slots = [];
    let activeSlotId = null;
    if (normalized) {
      const migrated = _makeSlotRecord(normalized, {
        id: normalized.profile?.id ? ("slot-" + String(normalized.profile.id)) : ("slot-" + newID())
      });
      if (migrated) {
        slots.push(migrated);
        activeSlotId = migrated.id;
      }
    }
    const theme = normalizeBaseTheme(stored.theme, Boolean(stored.light));
    return {
      schema: 2,
      activeSlotId,
      slots,
      character: activeSlotId ? slots[0].character : null,
      history: stored.history,
      theme,
      light: theme === "light"
    };
  }
  return null;
}

function readSavedState() {
  for (const getter of [
    () => localStorage.getItem(storageKey),
    () => (typeof sessionStorage !== "undefined" ? sessionStorage.getItem(storageKey) : null),
    () => (typeof window !== "undefined" && typeof window.name === "string" && window.name.startsWith(windowNamePrefix)
      ? window.name.slice(windowNamePrefix.length) : null)
  ]) {
    try {
      const parsed = parseStoredState(getter());
      if (parsed) return parsed;
    } catch {}
  }
  return { schema: 2, activeSlotId: null, slots: [], character: null, history: [], theme: DEFAULT_BASE_THEME, light: false };
}

let app = readSavedState();
let notice = storageIssue;

function _ensureSlotsState() {
  if (!Array.isArray(app.slots)) app.slots = [];
  if (app.schema !== 2) app.schema = 2;
  if (app.activeSlotId && !app.slots.some(s => s.id === app.activeSlotId)) {
    app.activeSlotId = null;
  }
}

function syncActiveSlot() {
  _ensureSlotsState();
  if (!app.character) {
    app.activeSlotId = null;
    return null;
  }
  let slot = app.activeSlotId ? app.slots.find(s => s.id === app.activeSlotId) : null;
  if (!slot) {
    slot = _makeSlotRecord(app.character);
    if (!slot) return null;
    app.slots.push(slot);
    app.activeSlotId = slot.id;
    app.character = slot.character;
    return slot;
  }
  slot.character = app.character;
  const profName = String(app.character?.profile?.name || "").trim();
  if (profName) slot.name = profName;
  slot.updatedAt = new Date().toISOString();
  return slot;
}

function _serializeApp(keepHistory = null) {
  syncActiveSlot();
  const hist = keepHistory === null
    ? (app.history || [])
    : (keepHistory > 0 ? (app.history || []).slice(-keepHistory) : []);
  const theme = normalizeBaseTheme(app.theme, Boolean(app.light));
  return JSON.stringify({
    schema: 2,
    activeSlotId: app.activeSlotId || null,
    slots: app.slots,
    history: hist,
    theme,
    light: theme === "light"
  });
}

function save() {
  const payload = _serializeApp(null);
  const slimPayload = keep => _serializeApp(keep);
  try {
    localStorage.setItem(storageKey, payload);
    return;
  } catch (err) {
    const errName = String(err?.name || "");
    const isQuota = /quota/i.test(errName) || err?.code === 22 || err?.code === 1014;
    if (isQuota) {
      for (const keep of [5, 0]) {
        try {
          localStorage.setItem(storageKey, slimPayload(keep));
          return;
        } catch {}
      }
    }
  }
  // Fallback Tier 2: sessionStorage (survives reload in this tab)
  try {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem(storageKey, slimPayload(5));
      notice = "Saved for this session — use Sheet ▾ → Export character to save permanently.";
      return;
    }
  } catch {}
  // Fallback Tier 3: window.name (survives reload even on strict file:// where localStorage & sessionStorage are blocked)
  try {
    if (typeof window !== "undefined") {
      window.name = windowNamePrefix + slimPayload(0);
      notice = "Saved in tab memory — survives reload; use Export character to keep permanently.";
      return;
    }
  } catch {}
  notice = "Browser storage unavailable (browser storage restricted). Use Export character to save.";
}

function listCharacterSlots() {
  _ensureSlotsState();
  return app.slots.map(slot => ({
    id: slot.id,
    name: slot.name || _slotDisplayName(slot.character),
    subtitle: formatCharacterSlotSubtitle(slot.character),
    level: Number(slot.character?.profile?.level) || 0,
    isStatblock: Boolean(slot.character?.profile?.isStatblock),
    portrait: typeof resolveCharacterPortrait === "function"
      ? resolveCharacterPortrait(slot.character?.profile, slot.character?.session)
      : null,
    updatedAt: slot.updatedAt || "",
    active: slot.id === app.activeSlotId
  }));
}

function getActiveCharacterSlot() {
  _ensureSlotsState();
  if (!app.activeSlotId) return null;
  return app.slots.find(s => s.id === app.activeSlotId) || null;
}

function createCharacterSlot(character, opts = {}) {
  _ensureSlotsState();
  if (app.activeSlotId) syncActiveSlot();
  const activate = opts.activate !== false;
  const rec = _makeSlotRecord(structuredClone(character), { name: opts.name });
  if (!rec) return null;
  app.slots.push(rec);
  if (activate) {
    app.activeSlotId = rec.id;
    app.character = rec.character;
    app.history = [];
  }
  if (opts.notice !== undefined) {
    notice = opts.notice;
  } else if (activate) {
    notice = "Saved character " + rec.name;
  }
  save();
  if (opts.render !== false && typeof render === "function") render();
  return rec;
}

function createCharacterSlotsBatch(characters, opts = {}) {
  _ensureSlotsState();
  if (!Array.isArray(characters) || !characters.length) return [];
  if (app.activeSlotId) syncActiveSlot();
  const prevSlotId = app.activeSlotId || null;
  const prevChar = app.character ? structuredClone(app.character) : null;
  const created = [];
  for (const ch of characters) {
    if (!ch || typeof ch !== "object") continue;
    const rec = _makeSlotRecord(structuredClone(ch));
    if (!rec) continue;
    app.slots.push(rec);
    created.push(rec);
  }
  if (!created.length) return [];
  const activate = opts.activate !== false;
  const activateIdx = Number.isInteger(opts.activateIndex) && opts.activateIndex >= 0 && opts.activateIndex < created.length
    ? opts.activateIndex
    : 0;
  if (activate) {
    app.activeSlotId = created[activateIdx].id;
    app.character = created[activateIdx].character;
    app.history = [];
  }
  if (opts.recordUndo !== false) {
    const undoLabel = opts.undoLabel || (created.length === 1
      ? ("Import statblock: " + created[0].name)
      : ("Import " + created.length + " statblocks"));
    app.history.push({
      label: undoLabel,
      slotUndo: {
        createdSlotIds: created.map(r => r.id),
        previousSlotId: prevSlotId,
        previousCharacter: prevChar
      }
    });
    if (app.history.length > historyLimit) app.history.shift();
  }
  const finalNotice = opts.notice !== undefined
    ? opts.notice
    : (created.length === 1
      ? ("Saved character " + created[0].name)
      : ("Imported " + created.length + " statblocks into saved slots"));
  notice = finalNotice;
  save();
  if (opts.notice !== undefined) notice = finalNotice;
  if (opts.render !== false && typeof render === "function") render();
  return created;
}

function switchCharacterSlot(slotId) {
  _ensureSlotsState();
  syncActiveSlot();
  const target = app.slots.find(s => s.id === slotId);
  if (!target) return false;
  if (app.activeSlotId === target.id && app.character === target.character) {
    return true;
  }
  app.activeSlotId = target.id;
  app.character = target.character;
  app.history = [];
  target.updatedAt = new Date().toISOString();
  notice = "Switched to " + (target.name || _slotDisplayName(target.character));
  save();
  if (typeof render === "function") render();
  return true;
}

function renameCharacterSlot(slotId, newName) {
  _ensureSlotsState();
  const trimmed = String(newName || "").trim();
  if (!trimmed) return false;
  const target = app.slots.find(s => s.id === slotId);
  if (!target) return false;
  target.name = trimmed;
  if (target.character?.profile) target.character.profile.name = trimmed;
  target.updatedAt = new Date().toISOString();
  if (target.id === app.activeSlotId && app.character?.profile) {
    app.character.profile.name = trimmed;
  }
  notice = "Renamed character to " + trimmed;
  save();
  if (typeof render === "function") render();
  return true;
}

function duplicateCharacterSlot(slotId, opts = {}) {
  _ensureSlotsState();
  syncActiveSlot();
  const source = app.slots.find(s => s.id === slotId);
  if (!source) return null;
  const clone = structuredClone(source.character);
  const baseName = source.name || _slotDisplayName(clone);
  const copyName = baseName + " (Copy)";
  if (clone.profile) {
    clone.profile.name = copyName;
    clone.profile.id = newID();
  }
  const activate = opts.activate !== false;
  return createCharacterSlot(clone, {
    activate,
    name: copyName,
    notice: "Duplicated " + baseName,
    render: opts.render
  });
}

function deleteCharacterSlot(slotId) {
  _ensureSlotsState();
  const idx = app.slots.findIndex(s => s.id === slotId);
  if (idx < 0) return false;
  const [removed] = app.slots.splice(idx, 1);
  const removedName = removed.name || _slotDisplayName(removed.character);
  if (app.activeSlotId === slotId) {
    const next = app.slots[idx] || app.slots[idx - 1] || app.slots[0] || null;
    app.activeSlotId = next ? next.id : null;
    app.character = next ? next.character : null;
    app.history = [];
  }
  notice = "Deleted " + removedName;
  save();
  if (typeof render === "function") render();
  return true;
}

function closeActiveCharacter() {
  _ensureSlotsState();
  syncActiveSlot();
  app.activeSlotId = null;
  app.character = null;
  app.history = [];
  notice = "";
  save();
  if (typeof render === "function") render();
}

function transact(label, change) {
  const previous = structuredClone(app.character);
  app.character = change(structuredClone(app.character));
  app.history.push({label, character: previous});
  if (app.history.length > historyLimit) app.history.shift();
  const concNote = app.character?.session?._lastConcentrationPrompt;
  if (concNote) delete app.character.session._lastConcentrationPrompt;
  notice = concNote ? (label + " · " + concNote) : label;
  syncActiveSlot();
  save();
  if (typeof render === "function") render();
}

function update(label, change) {
  transact(label, character => {
    change(character.session, character.profile);
    if (typeof pruneStaleEffects === "function") pruneStaleEffects(character.profile, character.session);
    character.session.hp = Math.min(character.session.hp, hitPointMaximum(character.profile, character.session));
    if (conditionState(character.session, character.profile).dead) {
      endRage(character.session);
      if (typeof endConcentration === "function") endConcentration(character.session); else character.session.concentration = "";
    }
    return character;
  });
}

function undo() {
  const previous = app.history.pop();
  if (!previous) return;
  if (previous.slotUndo) {
    _ensureSlotsState();
    const { createdSlotId, createdSlotIds, previousSlotId, previousCharacter } = previous.slotUndo;
    const idsToRemove = Array.isArray(createdSlotIds)
      ? createdSlotIds
      : (createdSlotId ? [createdSlotId] : []);
    for (const rid of idsToRemove) {
      const idx = app.slots.findIndex(s => s.id === rid);
      if (idx >= 0) app.slots.splice(idx, 1);
    }
    const prevSlot = previousSlotId ? app.slots.find(s => s.id === previousSlotId) : null;
    app.activeSlotId = prevSlot ? prevSlot.id : null;
    app.character = prevSlot ? prevSlot.character : (previousCharacter || null);
    notice = "Undid " + previous.label.toLowerCase();
    save();
    if (typeof render === "function") render();
    return;
  }
  app.character = previous.character;
  if (typeof previous.previousTheme === "string") {
    app.theme = normalizeBaseTheme(previous.previousTheme, Boolean(previous.previousLight));
    app.light = app.theme === "light";
  }
  notice = "Undid " + previous.label.toLowerCase();
  syncActiveSlot();
  save();
  if (typeof render === "function") render();
}

function exportStateJSON() {
  if (!app.character) return "";
  return JSON.stringify({
    format: "sw5e-character-viewer-backup",
    schema: 1,
    exportedAt: new Date().toISOString(),
    character: app.character
  }, null, 2);
}
