/* ============================================================================
   Phase 5.2 / 5R.69e / 5R.72a / 5R.72b: Lazy-Loaded Multi-Format Statblock Importer (v352)
   Supports:
     1. SW5e JSON (sw5e_source_complete/monster.json & unified Pass 5.1/5R JSON)
     2. Markdown (sw5e_statblocks.md paste or .md file)
     3. Fisto's Codex text (fistos_codex.txt GMBinder/Homebrewery blockquote paste or .txt file)
   Loaded strictly on demand via loadLazyScript() and precached in sw.js shell.
   ============================================================================ */

const SB_ABILITY_MAP = {
  str: "Strength", strength: "Strength",
  dex: "Dexterity", dexterity: "Dexterity",
  con: "Constitution", constitution: "Constitution",
  int: "Intelligence", intelligence: "Intelligence", inteligence: "Intelligence",
  wis: "Wisdom", wisdom: "Wisdom",
  cha: "Charisma", charisma: "Charisma"
};

const SB_SKILL_MAP = {
  acrobatics: "Acrobatics",
  "animal handling": "Animal Handling",
  athletics: "Athletics",
  aathletics: "Athletics",
  atheletics: "Athletics",
  athlethics: "Athletics",
  deception: "Deception",
  history: "Lore",
  insight: "Insight",
  intimidation: "Intimidation",
  intimidaion: "Intimidation",
  intimidate: "Intimidation",
  investigation: "Investigation",
  lore: "Lore",
  medicine: "Medicine",
  nature: "Nature",
  perception: "Perception",
  percpection: "Perception",
  preception: "Perception",
  performance: "Performance",
  persuasion: "Persuasion",
  piloting: "Piloting",
  "sleight of hand": "Sleight of Hand",
  "slieght of hand": "Sleight of Hand",
  stealth: "Stealth",
  stealh: "Stealth",
  survival: "Survival",
  surivial: "Survival",
  technology: "Technology",
  technoloy: "Technology",
  tech: "Technology"
};

const SB_POWER_ALIASES = {
  "force pull/push": ["Force Push/Pull"],
  "turbulance": ["Turbulence"],
  "improved force camoflauge": ["Improved Force Camouflage"],
  "force camoflauge": ["Force Camouflage"],
  "server force": ["Sever Force"],
  "sever": ["Sever Force"],
  "psyhcic charge": ["Psychic Charge"],
  "tech overide": ["Tech Override"],
  "becon of hope": ["Beacon of Hope"],
  "ionic stike": ["Ionic Strike"],
  "concealed caltrop": ["Concealed Caltrops"],
  "dimish tech": ["Diminish Tech"],
  "scorching ray": ["Shocking Ray"],
  "charge powercell": ["Capacity Boost"],
  "charge power cell": ["Capacity Boost"],
  "telekinetic gust": ["Telekinetic Storm"],
  "darness": ["Darkness"],
  "phase walk": ["Phasewalk"],
  "force lighting": ["Force Lightning"],
  "sever force telekinetic storm": ["Sever Force", "Telekinetic Storm"],
  "stun droid sever force": ["Stun Droid", "Sever Force"],
  "force lightning horror": ["Force Lightning", "Horror"]
};

const SB_CR_XP = {
  "0": 10, "1/8": 25, "1/4": 50, "1/2": 100,
  "1": 200, "2": 450, "3": 700, "4": 1100, "5": 1800,
  "6": 2300, "7": 2900, "8": 3900, "9": 5000, "10": 5900,
  "11": 7200, "12": 8400, "13": 10000, "14": 11500, "15": 13000,
  "16": 15000, "17": 18000, "18": 20000, "19": 22000, "20": 25000,
  "21": 33000, "22": 41000, "23": 50000, "24": 62000, "25": 75000,
  "26": 90000, "27": 105000, "28": 120000, "29": 135000, "30": 155000
};

const SB_SOURCE_MAP = {
  snv: "Scum and Villainy",
  "scum & villainy": "Scum and Villainy",
  "scum and villainy": "Scum and Villainy",
  phb: "Player's Handbook",
  wh: "Wretched Hives",
  ec: "Expanded Content",
  sotg: "Starships of the Galaxy",
  fc: "Fisto's Codex",
  "fisto's codex": "Fisto's Codex",
  "fistos codex": "Fisto's Codex",
  homebrew: "Homebrew"
};

const SB_DAMAGE_TYPE_MAP = {
  bludgeoning: "kinetic",
  piercing: "kinetic",
  slashing: "kinetic",
  thunder: "sonic",
  radiant: "energy",
  acid: "acid",
  cold: "cold",
  energy: "energy",
  fire: "fire",
  force: "force",
  ion: "ion",
  kinetic: "kinetic",
  lightning: "lightning",
  necrotic: "necrotic",
  poison: "poison",
  psychic: "psychic",
  sonic: "sonic",
  true: "true"
};

const SB_CONDITION_MAP = {
  blinded: "blinded",
  charmed: "charmed",
  deafened: "deafened",
  diseased: "diseased",
  disease: "diseased",
  exhaustion: "exhaustion",
  exhausted: "exhaustion",
  exaustion: "exhaustion",
  frightened: "frightened",
  grappled: "grappled",
  ignited: "ignited",
  incapacitated: "incapacitated",
  invisible: "invisible",
  paralyzed: "paralyzed",
  petrified: "petrified",
  poisoned: "poisoned",
  poison: "poisoned",
  prone: "prone",
  restrained: "restrained",
  shocked: "shocked",
  slowed: "slowed",
  stunned: "stunned",
  unconscious: "unconscious"
};

const SB_VALID_SIZES = {
  tiny: "Tiny",
  small: "Small",
  medium: "Medium",
  large: "Large",
  huge: "Huge",
  gargantuan: "Gargantuan",
  garagantuan: "Gargantuan"
};

let _sbPowerLookupCache = null;
function _sbPowerLookup() {
  if (_sbPowerLookupCache && _sbPowerLookupCache.size > 0) return _sbPowerLookupCache;
  const map = new Map();
  if (typeof SW5E_POWERS !== "undefined" && SW5E_POWERS) {
    for (const p of Object.values(SW5E_POWERS)) {
      if (p && p.name) {
        const key = String(p.name).toLowerCase().replace(/[^a-z0-9]+/g, "");
        if (key) map.set(key, p.name);
      }
    }
  }
  _sbPowerLookupCache = map;
  return map;
}

function normalizeStatblockPowerNames(rawItem) {
  const cleaned = String(rawItem || "")
    .replace(/<\/?[a-z][^>]*>/gi, "").replace(/[*_`]/g, "")
    .replace(/\s*\([^)]*\)\s*$/, "")
    .trim()
    .replace(/[.,;]+$/, "")
    .trim();
  if (!cleaned) return [];
  const low = cleaned.toLowerCase().replace(/\s+/g, " ");
  const lookup = _sbPowerLookup();
  if (SB_POWER_ALIASES[low]) {
    return SB_POWER_ALIASES[low].map(target => {
      const k = target.toLowerCase().replace(/[^a-z0-9]+/g, "");
      return lookup.get(k) || target;
    });
  }
  const nk = low.replace(/[^a-z0-9]+/g, "");
  if (lookup.has(nk)) return [lookup.get(nk)];
  return [cleaned];
}

function _sbClean(s) {
  return String(s || "")
    .replace(/\uFFFD/g, "—")
    .replace(/\u00A0/g, " ")
    .replace(/[ \t]+/g, " ")
    .trim();
}

function _sbCleanProse(s) {
  return _sbClean(s)
    .replace(/\*+/g, "")
    .replace(/\b(\d+)dl0\b/g, "$1d10")
    .replace(/\bl(\d+d\d+)\b/g, "1$1")
    .replace(/\bld(\d+)\b/g, "1d$1")
    .replace(/(\d+d\d+)\s*([+-])\s*(\d+)/g, "$1 $2 $3")
    .replace(/(\d+)\s*ft\.\./gi, "$1 ft.")
    .replace(/(\d+)ft\b\.?/gi, "$1 ft.")
    .replace(/[ \t]+/g, " ")
    .trim();
}

function _sbSlug(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "statblock";
}

function _sbFullSource(rawSource, fallback = "Homebrew") {
  const cleaned = _sbClean(rawSource);
  if (!cleaned) return fallback;
  const low = cleaned.toLowerCase();
  return SB_SOURCE_MAP[low] || cleaned;
}

function _sbNormalizeDamageType(rawType) {
  if (!rawType) return null;
  const k = String(rawType).trim().toLowerCase().replace(/[^a-z]+/g, "");
  if (!k || k === "unknown") return null;
  return SB_DAMAGE_TYPE_MAP[k] || k;
}

function _sbNormalizeDefenses(raw) {
  const items = Array.isArray(raw) ? raw : (raw ? String(raw).split(/\s*;\s*/).filter(Boolean) : []);
  const out = [];
  const pushUnique = val => {
    const c = _sbClean(val).toLowerCase().replace(/[.]+$/, "").trim();
    if (c && !out.includes(c)) out.push(c);
  };
  for (const entry of items) {
    const cleaned = _sbClean(entry).replace(/[.]+$/, "").trim();
    if (!cleaned || cleaned === "—" || cleaned === "-" || /^none$/i.test(cleaned)) continue;
    for (const semiPart of cleaned.split(/\s*;\s*/)) {
      let part = semiPart.trim().replace(/^and\s+/i, "").trim();
      if (!part) continue;
      // Preserve qualifier suffix like "from unenhanced weapons" / "from non-enhanced attacks"
      const qualM = part.match(/^(.+?)\s+(from\s+(?:non-?enhanced|unenhanced|non-?magical)[^;]*)$/i);
      const qualifier = qualM
        ? qualM[2].toLowerCase().replace(/\bnon-?enhanced\b/g, "unenhanced").replace(/\bunenchanced\b/g, "unenhanced").trim()
        : "";
      const head = (qualM ? qualM[1] : part)
        .replace(/\bdamage\b(?!\s+from\b)/gi, "")
        .replace(/\s+/g, " ")
        .trim();
      // Split compound lists like "kinetic, ion, and energy" or "energy & kinetic"
      const tokens = head
        .split(/\s*(?:,|&|\band\b)\s*/i)
        .map(t => t.trim())
        .filter(Boolean);
      if (tokens.length > 1 && tokens.every(t => /^[a-z]+$/i.test(t))) {
        for (const t of tokens) {
          const dt = _sbNormalizeDamageType(t) || t.toLowerCase();
          pushUnique(qualifier ? `${dt} ${qualifier}` : dt);
        }
      } else {
        const single = tokens.length === 1 && /^[a-z]+$/i.test(tokens[0])
          ? (_sbNormalizeDamageType(tokens[0]) || tokens[0].toLowerCase())
          : head.toLowerCase();
        if (single) pushUnique(qualifier ? `${single} ${qualifier}` : single);
      }
    }
  }
  return out.length ? out : undefined;
}

function _sbNormalizeConditionImmunities(raw) {
  const items = Array.isArray(raw) ? raw : (_sbParseList(raw) || []);
  const out = [];
  for (const entry of items) {
    const cleaned = _sbClean(entry).replace(/[.]+$/, "").trim();
    if (!cleaned || cleaned === "—" || cleaned === "-" || /^none$/i.test(cleaned)) continue;
    for (const tok of cleaned.split(/\s*(?:,|;|&|\band\b)\s*/i)) {
      const low = tok.trim().toLowerCase().replace(/[.]+$/, "");
      if (!low) continue;
      const canon = SB_CONDITION_MAP[low] || low;
      if (canon && !out.includes(canon)) out.push(canon);
    }
  }
  return out.length ? out : undefined;
}

function _sbParseCR(raw) {
  const txt = _sbClean(raw);
  const m = txt.match(/(\d+\/\d+|\d+(?:\.\d+)?)/);
  const crStr = m ? m[1] : "0";
  let crNumeric = 0;
  if (crStr.includes("/")) {
    const [num, den] = crStr.split("/").map(Number);
    crNumeric = den ? Math.round((num / den) * 1000) / 1000 : 0;
  } else {
    crNumeric = Number(crStr) || 0;
  }
  const xpM = txt.match(/\(([\d,]+)\s*(?:XP)?\)/i);
  const xp = xpM ? parseInt(xpM[1].replace(/,/g, ""), 10) : (SB_CR_XP[crStr] ?? 0);
  const proficiencyBonus = crNumeric >= 1 ? Math.max(2, Math.ceil(crNumeric / 4) + 1) : 2;
  return { cr: crStr, crNumeric, xp, proficiencyBonus };
}

function _sbParseAC(raw) {
  const txt = _sbClean(raw).replace(/^Armor\s+Class\s*:?\s*/i, "");
  const m = txt.match(/(\d+)\s*(?:\((.+)\))?$/);
  if (!m) return { value: 10 };
  const out = { value: parseInt(m[1], 10) || 10 };
  if (m[2] && _sbClean(m[2])) out.source = _sbClean(m[2]);
  return out;
}

function _sbParseHP(raw) {
  const txt = _sbClean(raw)
    .replace(/\b(\d+)dl0\b/g, "$1d10")
    .replace(/\bl(\d+d\d+)\b/g, "1$1");
  const m = txt.match(/(\d+)\s*(?:\(([^)]+)\))?/);
  if (!m) return { average: 1 };
  const out = { average: Math.max(1, parseInt(m[1], 10) || 1) };
  if (m[2] && _sbClean(m[2])) {
    out.formula = _sbClean(m[2]).replace(/\s*([+-])\s*/g, " $1 ");
  }
  return out;
}

function _sbParseSpeed(raw) {
  const txt = _sbClean(raw).replace(/(\d+)\s*ft\.?/gi, "$1 ft.").replace(/,\s*$/, "");
  const out = {};
  const mWalk = txt.match(/^(\d+)\s*ft/i);
  if (mWalk) out.walk = parseInt(mWalk[1], 10);
  for (const mode of ["climb", "swim", "fly", "burrow", "crawl"]) {
    const m = txt.match(new RegExp("\\b" + mode + "\\s+(\\d+)\\s*ft", "i"));
    if (m) out[mode] = parseInt(m[1], 10);
  }
  if (/\bhover\b/i.test(txt)) out.hover = true;
  out.raw = txt || "30 ft.";
  if (out.walk === undefined && Object.keys(out).length === 1) out.walk = 30;
  return out;
}

function _sbParseSaves(raw) {
  const saves = {};
  const txt = _sbClean(raw)
    .replace(/\b(Str|Dex|Con|Int|Wis|Cha)\.\s*/gi, "$1 ")
    .replace(/\b(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma|Str|Dex|Con|Int|Wis|Cha)\s*,\s*([+-]?\d+)/gi, "$1 $2");
  const re = /\b(Strength|Dexterity|Constitution|Intelligence|Inteligence|Wisdom|Charisma|Str|Dex|Con|Int|Wis|Cha)\s*([+-]?\s*\d+)/gi;
  let m;
  while ((m = re.exec(txt))) {
    const ab = SB_ABILITY_MAP[m[1].toLowerCase()];
    if (ab) saves[ab] = parseInt(m[2].replace(/\s+/g, ""), 10);
  }
  return Object.keys(saves).length ? saves : undefined;
}

function _sbParseSkills(raw) {
  const skillsOut = {};
  const txt = _sbClean(raw)
    .replace(/\((?:Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma|Str|Dex|Con|Int|Wis|Cha)\)/gi, "");
  const re = /\b([A-Za-z][A-Za-z ]+?)\s*,?\s*([+-]?\s*\d+)/g;
  let m;
  while ((m = re.exec(txt))) {
    const k = m[1].trim().toLowerCase().replace(/\s+/g, " ");
    const canon = SB_SKILL_MAP[k];
    if (canon) skillsOut[canon] = parseInt(m[2].replace(/\s+/g, ""), 10);
  }
  return Object.keys(skillsOut).length ? skillsOut : undefined;
}

function _sbParseSenses(raw) {
  const txt = _sbClean(raw)
    .replace(/(\d+)\s*ft\.?/gi, "$1 ft.")
    .replace(/\b(Darkvision|Blindsight|Tremorsense|Truesight|Telepathy)\b/g, m => m.toLowerCase())
    .replace(/\bPassive\s+Perception\b/gi, "passive Perception");
  if (!txt || txt === "-" || txt === "—") return undefined;
  const out = {};
  const pp = txt.match(/passive\s+perception\s*[+]?(\d+)/i);
  if (pp) out.passivePerception = parseInt(pp[1], 10);
  for (const [key, rx] of [
    ["darkvision", /darkvision\s+(\d+)\s*f(?:ee)?t/i],
    ["blindsight", /blindsight\s+(\d+)\s*f(?:ee)?t/i],
    ["tremorsense", /tremorsense\s+(\d+)\s*f(?:ee)?t/i],
    ["truesight", /truesight\s+(\d+)\s*f(?:ee)?t/i],
    ["telepathy", /telepathy\s+(\d+)\s*f(?:ee)?t/i]
  ]) {
    const m = txt.match(rx);
    if (m) out[key] = parseInt(m[1], 10);
  }
  const senseNotes = [];
  const parenRe = /\(([^)]+)\)/g;
  let pm;
  while ((pm = parenRe.exec(txt))) {
    const note = _sbClean(pm[1]);
    if (note && !senseNotes.includes(note)) senseNotes.push(note);
  }
  const senseSegments = txt.split(/,\s*(?![^()]*\))/).map(s => _sbClean(s.replace(/\([^)]*\)/g, ""))).filter(Boolean);
  for (const seg of senseSegments) {
    if (/^passive\s+perception\s*[+]?\d+$/i.test(seg)) continue;
    if (/^(darkvision|blindsight|tremorsense|truesight|telepathy)\s+\d+\s*f(?:ee)?t\.?$/i.test(seg)) continue;
    if (!senseNotes.includes(seg)) senseNotes.push(seg);
  }
  if (senseNotes.length) out.notes = senseNotes;
  out.raw = txt;
  return out;
}

function _sbParseList(raw) {
  const txt = _sbClean(raw);
  if (!txt || txt === "—" || txt === "-" || /^none$/i.test(txt)) return undefined;
  const items = txt.split(/;\s*|,\s*(?![^()]*\))/).map(s => s.trim()).filter(Boolean);
  return items.length ? items : undefined;
}

function _sbParseLanguages(raw) {
  const txt = _sbClean(raw);
  if (!txt || txt === "—" || txt === "-" || /^none$/i.test(txt)) return undefined;
  const outsideParens = txt.replace(/\([^)]*\)/g, "");
  if (/\bunderstands\b/i.test(outsideParens) || /\bcan['’]?t\s+speak\b/i.test(outsideParens)) {
    const parts = txt.split(/;\s*|,\s*(?=(?:telepathy|understands)\b)/i).map(s => s.trim()).filter(Boolean);
    return parts.length ? parts : [txt];
  }
  return _sbParseList(txt);
}

function _sbParseSubtitle(rawSub) {
  const sub = _sbClean(rawSub);
  const out = { size: "Medium", creatureType: "humanoid", alignment: "unaligned" };
  if (!sub) return out;
  // Dual-form subtitle: "Medium (humanoid form) or Large (beast form) force-entity, lawful light"
  const dualM = sub.match(/^(Tiny|Small|Medium|Large|Huge|Gargantuan|Garagantuan)\s*\([^)]+\)\s+or\s+(?:Tiny|Small|Medium|Large|Huge|Gargantuan)\s*\([^)]+\)\s+([^,]+?)(?:,\s*(.+))?$/i);
  if (dualM) {
    out.size = SB_VALID_SIZES[dualM[1].toLowerCase()] || "Medium";
    out.creatureType = _sbClean(dualM[2]);
    if (dualM[3]) out.alignment = _sbClean(dualM[3]);
    return out;
  }
  // Standard subtitle: "Medium humanoid (human), lawful neutral" or "Small (yoda species), lawful light"
  const sm = sub.match(/^(Tiny|Small|Medium|Large|Huge|Gargantuan|Garagantuan)\s+([^,(]*?)(?:\s*\(([^)]+)\))?(?:,\s*(.+))?$/i);
  if (sm) {
    out.size = SB_VALID_SIZES[sm[1].toLowerCase()] || "Medium";
    let ct = _sbClean(sm[2]);
    let al = sm[4] ? _sbClean(sm[4]) : "";
    // Handle missing comma before alignment: "Huge beast lawful neutral"
    if (!al) {
      const fusedAl = ct.match(/^(.+?)\s+((?:lawful|neutral|chaotic)\s+(?:light|balanced|dark|good|neutral|evil)|unaligned|neutral|any(?:\s+\w+)?\s+alignment)$/i);
      if (fusedAl) {
        ct = _sbClean(fusedAl[1]);
        al = _sbClean(fusedAl[2]);
      }
    }
    out.creatureType = ct || "humanoid";
    if (sm[3]) out.subtype = _sbClean(sm[3]);
    if (al) out.alignment = al;
    const lvlM = sub.match(/\b(\d+)(?:st|nd|rd|th)[- ]level\b/i);
    if (lvlM) {
      const lv = parseInt(lvlM[1], 10);
      if (lv >= 1 && lv <= 20) out.npcLevel = lv;
    }
    return out;
  }
  // Missing size: "Droid (appears human), unaligned"
  const noSizeM = sub.match(/^([A-Za-z-]+)(?:\s*\(([^)]+)\))?(?:,\s*(.+))?$/i);
  if (noSizeM) {
    out.creatureType = _sbClean(noSizeM[1]).toLowerCase();
    if (noSizeM[2]) out.subtype = _sbClean(noSizeM[2]);
    if (noSizeM[3]) out.alignment = _sbClean(noSizeM[3]);
    return out;
  }
  out.creatureType = sub;
  return out;
}

function _sbParseCadence(name, restriction = "") {
  const combined = (String(name || "") + " " + String(restriction || "")).trim();
  const out = {};
  const rech = combined.match(/\brecharge\s+(\d)(?:\s*[–—-]\s*6)?\b/i);
  if (rech) {
    const min = parseInt(rech[1], 10);
    if (min >= 2 && min <= 6) {
      out.cadence = "recharge";
      out.rechargeMin = min;
      return out;
    }
  }
  const perDay = combined.match(/(\d+)\s*\/\s*day\b/i);
  if (perDay) {
    out.cadence = "perDay";
    out.usesPerDay = parseInt(perDay[1], 10);
    return out;
  }
  const perLong = combined.match(/(\d+)\s*\/\s*long\s+rest\b/i);
  if (perLong) {
    out.cadence = "oncePerLongRest";
    out.uses = parseInt(perLong[1], 10);
    return out;
  }
  const perShort = combined.match(/(\d+)\s*\/\s*(?:short(?:\s+or\s+long)?\s+rest|rest|encounter)\b/i);
  if (perShort) {
    out.cadence = "oncePerShortRest";
    out.uses = parseInt(perShort[1], 10);
    return out;
  }
  const perUses = combined.match(/\(\s*(\d+)\s+uses?\b/i);
  if (perUses) {
    out.cadence = "oncePerLongRest";
    out.uses = parseInt(perUses[1], 10);
    return out;
  }
  const perTurn = combined.match(/(\d+)\s*\/\s*turn\b/i);
  if (perTurn && parseInt(perTurn[1], 10) === 1) {
    out.cadence = "oncePerTurn";
    return out;
  }
  const perRound = combined.match(/(\d+)\s*\/\s*round\b/i);
  if (perRound && parseInt(perRound[1], 10) === 1) {
    out.cadence = "oncePerRound";
    return out;
  }
  return out;
}

function _sbParseAttack(text) {
  const txt = _sbCleanProse(text);
  const m = txt.match(/\b(Melee|Ranged)(?:\s+or\s+(Melee|Ranged))?\s+(Weapon|Force|Tech|Spell|Power)\s+(?:Attack|Atack|Ateack)\s*[:.]?\s*([+-]?\d+)\.?\s+to\s+hit/i);
  if (!m) return undefined;
  const kindPrefix = m[2] ? "meleeOrRanged" : m[1].toLowerCase();
  const rawSuffix = m[3].toLowerCase();
  const kindSuffix = rawSuffix === "power" ? "Power" : (rawSuffix.charAt(0).toUpperCase() + rawSuffix.slice(1));
  const atk = {
    kind: kindPrefix + kindSuffix,
    toHit: parseInt(m[4], 10)
  };
  const reachM = txt.match(/\breach\s+(\d+\s*ft\.?)/i);
  if (reachM) atk.reach = reachM[1].replace(/(\d+)\s*ft\.?/i, "$1 ft.");
  const rangeM = txt.match(/\brang(?:e|ed)\s+(\d+(?:\/\d+)?)(?:\s*ft\.?)?/i);
  if (rangeM) atk.range = rangeM[1] + " ft.";
  const tgtM = txt.match(/,\s*([^.,]*(?:target|creature)[^.,]*)\./i);
  if (tgtM) atk.target = _sbClean(tgtM[1]);

  // Scope hit-damage extraction strictly to the primary unconditional Hit clause
  const hitClauseM = txt.match(/(?<!to\s)\bHit\s*:?\s*(.+)$/i);
  if (hitClauseM) {
    let primaryClause = hitClauseM[1];
    // Cut before save-gated, versatile-2H, half-HP, or start-of-turn secondary damage clauses
    const stopIdx = primaryClause.search(/\b(?:or\s+\d+\s*\([^)]+\)\s*[a-z]*\s*damage\s+if\s+(?:used\s+with\s+two\s+hands|the\s+(?:swarm|creature|unit)\s+has\s+half)|if\s+the\s+target|on\s+a\s+failed\s+save|must\s+(?:make|succeed\s+on)\s+a\s+DC|and\s+(?:each|the)\s+(?:creature|target)\s+(?:within|must)|at\s+the\s+start\s+of\s+each|while\s+grappled|while\s+swallowed)\b/i);
    if (stopIdx > 0) primaryClause = primaryClause.slice(0, stopIdx);
    // Also stop at the first sentence boundary if the next sentence introduces a save or secondary rider
    const firstSentEnd = primaryClause.search(/\.\s+[A-Z]/);
    if (firstSentEnd > 0) primaryClause = primaryClause.slice(0, firstSentEnd + 1);

    const hits = [];
    const hitRe = /(\d+)\s*\(([^)]+)\)\s*([a-z]+)?\s*damage/gi;
    let hm;
    while ((hm = hitRe.exec(primaryClause))) {
      hits.push({
        average: parseInt(hm[1], 10),
        formula: _sbClean(hm[2]).replace(/\s*([+-])\s*/g, " $1 "),
        damageType: _sbNormalizeDamageType(hm[3])
      });
    }
    // Flat damage fallback (e.g., "Hit: 1 kinetic damage." or "plus 2 necrotic damage")
    if (!hits.length) {
      const flatRe = /\b(\d+)\s+([a-z]+)\s+damage\b/gi;
      let fm;
      while ((fm = flatRe.exec(primaryClause))) {
        hits.push({
          average: parseInt(fm[1], 10),
          formula: String(parseInt(fm[1], 10)),
          damageType: _sbNormalizeDamageType(fm[2])
        });
      }
    }
    if (hits.length) atk.hits = hits;
  }
  return atk;
}

function _sbParseCastingBlock(name, bodyText, warnings = null) {
  const combinedName = _sbClean(name);
  const text = String(bodyText || "").trim();
  const isTech = /tech/i.test(combinedName) || /\btech[- ]?casting\b|\btech\s+power/i.test(text);
  const kind = isTech ? "tech" : "force";
  const innate = /\binnate\b/i.test(combinedName) || /\binnately\s+(?:cast|know)/i.test(text);

  // Split inline multi-tier lines into separate lines before parsing
  const expandedText = text.replace(
    /\s+(?=(?:At[- ]will|\d+\s*\/\s*day(?:\s+each)?|\d+(?:st|nd|rd|th)\s*[- ]?level(?:\s*\([^)]*\))?)\s*:)/gi,
    "\n"
  );
  const lines = expandedText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const noteLines = [];
  const powers = [];
  const lookup = _sbPowerLookup();

  for (const line of lines) {
    const cleanLine = line.replace(/^[-*•]\s*/, "").replace(/<br\s*\/?>/gi, "").replace(/\*+/g, "").trim();
    const tierM = cleanLine.match(/^((?:at[- ]will|\d+\s*\/\s*day(?:\s+each)?|\d+(?:st|nd|rd|th)?\s*[- ]?level(?:\s*\([^)]*\))?))\s*:\s*(.+)$/i);
    if (tierM) {
      const tierRaw = _sbClean(tierM[1]);
      // Strip trailing prose accidentally glued after last power on inline-tier statblocks
      let rawList = tierM[2].replace(/[*_]/g, "");
      const proseCut = rawList.search(/\s+(?:The\s+[A-Z]|It\s+knows|Its\s+)/);
      if (proseCut > 0) {
        noteLines.push(rawList.slice(proseCut).trim());
        rawList = rawList.slice(0, proseCut).trim();
      }
      const list = [];
      for (const piece of rawList.split(/,\s*/)) {
        for (const canon of normalizeStatblockPowerNames(piece)) {
          if (canon && !list.includes(canon)) {
            list.push(canon);
            if (Array.isArray(warnings) && lookup.size > 0) {
              const nk = canon.toLowerCase().replace(/[^a-z0-9]+/g, "");
              if (!lookup.has(nk)) {
                const msg = `Unrecognized power name "${canon}" (not found in SW5E_POWERS).`;
                if (!warnings.includes(msg)) warnings.push(msg);
              }
            }
          }
        }
      }
      if (list.length) {
        const entry = { tier: tierRaw, list };
        if (/at[- ]will/i.test(tierRaw)) entry.level = 0;
        else {
          const lm = tierRaw.match(/^(\d+)(?:st|nd|rd|th)?\s*[- ]?level/i);
          if (lm) entry.level = parseInt(lm[1], 10);
          const dm = tierRaw.match(/^(\d+)\s*\/\s*day/i);
          if (dm) entry.perDay = parseInt(dm[1], 10);
        }
        powers.push(entry);
      }
    } else if (cleanLine) {
      noteLines.push(cleanLine);
    }
  }

  const note = _sbCleanProse(noteLines.join(" "))
    .replace(/^(?:Innate\s+)?(?:Force|Tech)[- ]?casting\.\s*/i, "")
    .replace(/\bforceasting\b/gi, "forcecasting")
    .replace(/\binteligence\b/gi, "Intelligence");
  const block = { kind, innate };
  const clM = note.match(/(\d+)(?:st|nd|rd|th)[- ]level\s+(?:force|tech)[- ]?caster/i);
  if (clM) block.casterLevel = parseInt(clM[1], 10);
  const abM = note.match(/\b(Strength|Dexterity|Constitution|Intelligence|Inteligence|Wisdom|Charisma)\b/i);
  block.ability = abM ? SB_ABILITY_MAP[abM[1].toLowerCase()] : (kind === "tech" ? "Intelligence" : "Wisdom");
  const dcM = note.match(/\bsave\s+DC\s+(\d+)/i);
  if (dcM) block.saveDC = parseInt(dcM[1], 10);
  const atkM = note.match(/([+-]\d+)\s+to\s+hit/i);
  if (atkM) block.attackBonus = parseInt(atkM[1], 10);
  const ptsM = note.match(/(\d+)\s+(?:force|tech)\s+points?/i);
  if (ptsM) block.points = parseInt(ptsM[1], 10);
  const maxLvl = powers.reduce((mx, p) => Math.max(mx, Number(p.level) || 0), 0);
  if (maxLvl > 0) block.maxPowerLevel = maxLvl;
  if (note) block.note = note;
  block.powers = powers;
  return block;
}

function _sbInferEncounterForm(creatureType, name = "", components = null) {
  const ct = String(creatureType || "").toLowerCase();
  const nm = String(name || "").toLowerCase();
  if (Array.isArray(components) && components.length) return "Vehicles and Emplacements";
  if (/swarm|squad|mob|riot|uprising|brawl/.test(ct) || /\bswarm\b|\bsquad\b/.test(nm)) return "Units and Swarms";
  if (/vehicle|emplacement|turret|speeder|walker|tank|starfighter/.test(ct) || /\bturret\b|\bspeeder\b|\bwalker\b|\btank\b/.test(nm)) return "Vehicles and Emplacements";
  if (/droid|construct/.test(ct)) return "Droids";
  if (/force[- ]?entity|celestial|fiend|elemental/.test(ct) || /\bforce ghost\b|\bforce spirit\b|\bstarweird\b/.test(nm)) return "Force Manifestations";
  if (/beast|monstrosity|aberration|plant|ooze|dragon|undead/.test(ct)) return "Beasts and Monstrosities";
  return "Humanoids";
}

function _sbInferTaxonomy(raw) {
  const encounterForm = raw.encounterForm || _sbInferEncounterForm(raw.creatureType, raw.name, raw.components);
  const ct = String(raw.creatureType || "").toLowerCase();
  const sub = String(raw.subtype || "").toLowerCase();
  const nm = String(raw.name || "").toLowerCase();
  const hasForce = Array.isArray(raw.casting) && raw.casting.some(c => c.kind === "force");
  const hasTech = Array.isArray(raw.casting) && raw.casting.some(c => c.kind === "tech");

  let functionalFamily = raw.functionalFamily || "";
  let subFamily = raw.subFamily || "";

  if (!functionalFamily || functionalFamily === "Imported Statblocks" || functionalFamily === "SW5e Monster JSON") {
    if (encounterForm === "Humanoids") {
      if (hasForce || /\bjedi\b|\bsith\b|\binquisitor\b|\bnightsister\b|\bforce\b/.test(nm)) {
        functionalFamily = "Force Users and Traditions";
        subFamily = /\bsith\b|\binquisitor\b|\bdark\b/.test(nm) ? "Dark Side Force Users" : (/\bjedi\b/.test(nm) ? "Jedi Order" : "Force Traditions");
      } else if (/\btrooper\b|\bimperial\b|\brebel\b|\bclone\b|\bcommando\b|\bofficer\b|\badmiral\b|\bsoldier\b/.test(nm)) {
        functionalFamily = "Military and Enforcers";
        subFamily = /\bofficer\b|\badmiral\b|\bcommander\b/.test(nm) ? "Officers and Commanders" : "Troopers and Soldiers";
      } else if (/\bmandalorian\b|\bbounty\b|\bassassin\b|\bmercenary\b|\bhunter\b|\bpirate\b|\bsmuggler\b|\bhutt\b|\bcrime\b/.test(nm)) {
        functionalFamily = "Underworld and Bounty Hunters";
        subFamily = /\bmandalorian\b/.test(nm) ? "Mandalorians" : "Hunters and Scoundrels";
      } else {
        functionalFamily = hasTech ? "Tech Specialists and Engineers" : "Civilians and Specialists";
        subFamily = sub ? (sub.charAt(0).toUpperCase() + sub.slice(1)) : "General Humanoids";
      }
    } else if (encounterForm === "Droids") {
      if (/\bbattle\b|\bassassin\b|\bwar\b|\bcommando\b|\bdroideka\b|\bsecurity\b|\bprobe\b/.test(nm)) {
        functionalFamily = "Combat Droids";
        subFamily = /\bprobe\b|\brecon\b|\btracker\b/.test(nm) ? "Probe and Recon Droids" : "Infantry and Assault Droids";
      } else {
        functionalFamily = "Utility and Service Droids";
        subFamily = /\bastromech\b|\bprotocol\b|\bmedical\b/.test(nm) ? "Astromech, Protocol, and Medical" : "General Droids";
      }
    } else if (encounterForm === "Beasts and Monstrosities") {
      if (/undead/.test(ct) || /\bzombie\b|\bspirit\b|\bmnggal\b/.test(nm)) {
        functionalFamily = "Undead and Reanimated";
        subFamily = "Undead Creatures";
      } else if (/plant/.test(ct)) {
        functionalFamily = "Plants";
        subFamily = "Plants";
      } else if (/aberration/.test(ct) || /\brakghoul\b|\bterentatek\b|\bsithspawn\b/.test(nm)) {
        functionalFamily = "Aberrations and Sithspawn";
        subFamily = "Sithspawn and Aberrations";
      } else {
        functionalFamily = "Beasts";
        subFamily = /monstrosity/.test(ct) ? "Monstrosities" : "Wild Beasts";
      }
    } else if (encounterForm === "Vehicles and Emplacements") {
      if (/\bturret\b|\bcannon\b|\bgun\b|\bemplacement\b/.test(nm)) {
        functionalFamily = "Emplacements";
        subFamily = "Turrets and Heavy Weapons";
      } else if (/\bstarfighter\b|\bbomber\b/.test(nm)) {
        functionalFamily = "Aerospace Craft";
        subFamily = "Starfighters and Bombers";
      } else {
        functionalFamily = "Ground Vehicles";
        subFamily = /\bwalker\b|\bat-/.test(nm) ? "Walkers" : "Speeders and Tanks";
      }
    } else if (encounterForm === "Units and Swarms") {
      functionalFamily = /droid/.test(ct) || /\bdroid\b/.test(nm) ? "Droid Swarms" : (/humanoid/.test(ct) || /\bsquad\b|\bmob\b|\briot\b/.test(nm) ? "Formations" : "Creature Swarms");
      subFamily = functionalFamily;
    } else {
      functionalFamily = "Force Spirits and Manifestations";
      subFamily = "Force Manifestations";
    }
  }
  if (!subFamily || subFamily === "Imported") subFamily = functionalFamily;

  const taxonomyPath = Array.isArray(raw.taxonomyPath) && raw.taxonomyPath.length
    ? raw.taxonomyPath.map(_sbClean).filter(Boolean)
    : [encounterForm, functionalFamily, subFamily];

  const hasExplicitFamily = Boolean(raw.functionalFamily && raw.functionalFamily !== "Imported Statblocks" && raw.functionalFamily !== "SW5e Monster JSON");
  const hasExplicitSub = Boolean(raw.subFamily && raw.subFamily !== "Imported");
  return {
    encounterForm: raw.encounterForm || taxonomyPath[0] || encounterForm,
    functionalFamily: hasExplicitFamily ? raw.functionalFamily : (taxonomyPath[1] || functionalFamily),
    subFamily: hasExplicitSub ? raw.subFamily : (taxonomyPath[taxonomyPath.length - 1] || subFamily),
    taxonomyPath
  };
}

function _sbParseDurationSpec(text, name = "") {
  const txt = String(text || "");
  if (/\bconcentration\b/i.test(String(name || ""))) return { anchor: "concentration" };
  if (/\buntil\s+the\s+end\s+of\s+(?:its|his|her|their)\s+next\s+turn\b/i.test(txt)) return { anchor: "endOfOwnNextTurn" };
  if (/\buntil\s+the\s+start\s+of\s+(?:its|his|her|their)\s+next\s+turn\b/i.test(txt)) return { anchor: "startOfOwnNextTurn" };
  if (/\buntil\s+the\s+end\s+of\s+the\s+target['’]s\s+next\s+turn\b/i.test(txt)) return { anchor: "endOfTargetNextTurn" };
  if (/\buntil\s+the\s+start\s+of\s+the\s+target['’]s\s+next\s+turn\b/i.test(txt)) return { anchor: "startOfTargetNextTurn" };
  if (/\buntil\s+the\s+end\s+of\s+its\s+turn\b/i.test(txt)) return { anchor: "endOfOwnTurn" };
  if (/\buntil\s+(?:it\s+finishes\s+a\s+)?short\s+or\s+long\s+rest\b/i.test(txt)) return { anchor: "untilShortOrLongRest" };
  if (/\buntil\s+(?:it\s+finishes\s+a\s+)?long\s+rest\b/i.test(txt)) return { anchor: "untilLongRest" };
  if (/\buntil\s+(?:it\s+finishes\s+a\s+)?short\s+rest\b/i.test(txt)) return { anchor: "untilShortRest" };
  const timedM = txt.match(/\b(?:for|up\s+to)\s+(\d+)\s+(round|minute|hour|day)s?\b/i);
  if (timedM) {
    const val = parseInt(timedM[1], 10);
    if (val > 0) return { anchor: "timed", value: val, unit: timedM[2].toLowerCase() };
  }
  return null;
}

function _sbDeriveEntryEffects(entry, sectionKey) {
  if (!entry || typeof entry !== "object") return;
  if (Array.isArray(entry.effects) && entry.effects.length) return; // Preserve explicit audited effects[] verbatim
  const name = _sbClean(entry.name || "");
  const text = _sbCleanProse(entry.text || "");
  if (!text) return;

  const derived = [];
  const durationSpec = entry.durationSpec || _sbParseDurationSpec(text, name);
  const turnTriggers = Array.isArray(entry.turnTriggers) && entry.turnTriggers.length ? [...entry.turnTriggers] : [];

  // Save-based repeat save at end/start of turn
  const saveM = text.match(/\bDC\s+(\d+)\s+(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)\s+saving\s+throw/i);
  const saveObj = saveM ? { ability: SB_ABILITY_MAP[saveM[2].toLowerCase()], dc: parseInt(saveM[1], 10) } : null;

  if (!turnTriggers.length && /\brepeat\s+the\s+saving\s+throw\s+at\s+the\s+(start|end)\s+of\s+each\s+of\s+(?:its|their|his|her)\s+turns\b/i.test(text)) {
    const tm = text.match(/\bat\s+the\s+(start|end)\s+of\s+each/i);
    turnTriggers.push({
      timing: tm && tm[1].toLowerCase() === "start" ? "startOfTurn" : "endOfTurn",
      actor: "target",
      kind: "repeatSave",
      ...(saveObj ? { save: { ability: saveObj.ability, dcFormula: String(saveObj.dc) } } : {}),
      endOnSuccess: true,
      note: "Target repeats saving throw to end the effect."
    });
  }

  // Condition infliction via saving throw
  if (saveObj) {
    const condRx = /\b(?:be|is|becomes?|falls?|knocked)\s+(blinded|charmed|deafened|diseased|frightened|grappled|ignited|incapacitated|paralyzed|petrified|poisoned|prone|restrained|shocked|slowed|stunned|unconscious)\b/i;
    const cm = text.match(condRx);
    if (cm) {
      const cond = SB_CONDITION_MAP[cm[1].toLowerCase()] || cm[1].toLowerCase();
      derived.push({
        type: "conditionRule",
        condition: cond,
        mode: "inflict",
        save: saveObj,
        ...(durationSpec ? { durationSpec } : {}),
        ...(turnTriggers.length ? { turnTriggers } : {}),
        note: `DC ${saveObj.dc} ${saveObj.ability} save or ${cond}.`
      });
    }
  }

  // Trait-specific structured effects (import-time structured parsing)
  if (sectionKey === "trait") {
    if (/\bdisadvantage\s+on\s+saving\s+throws\s+against\s+effects\s+that\s+would\s+deal\s+ion\b/i.test(text) || /^circuitry$/i.test(name)) {
      derived.push({
        type: "saveMod",
        abilities: "all",
        mode: "disadvantage",
        condition: "against effects that deal ion or lightning damage"
      });
    } else if (/\badvantage\s+on\s+saving\s+throws\s+against\s+(force|tech|force\s+and\s+tech|spells?\s+and\s+other\s+magical|powers?)/i.test(text)) {
      const rm = text.match(/\bagainst\s+([^.,;]+)/i);
      derived.push({
        type: "saveMod",
        abilities: "all",
        mode: "advantage",
        condition: "against " + _sbClean(rm ? rm[1] : "powers")
      });
    }
    if (/\badvantage\s+on\s+Wisdom\s*\(Perception\)\s+checks/i.test(text)) {
      const pm = text.match(/checks\s+that\s+rely\s+on\s+([^.,;]+)/i);
      derived.push({
        type: "conditionalCheckMod",
        skills: ["Perception"],
        mode: "advantage",
        condition: pm ? `relying on ${_sbClean(pm[1])}` : "Perception checks"
      });
    }
    if (/\breduces?\s+(?:the\s+\w+\s+|it\s+)?to\s+0\s+hit\s+points\b[\s\S]{0,240}\b1\s+hit\s+point\s+instead\b/i.test(text)) {
      const hasSave = /\bConstitution\s+saving\s+throw\b/i.test(text);
      derived.push({
        type: "zeroHpStopper",
        name: name || "Drop to 1 HP",
        mode: hasSave ? "prompt" : "auto",
        ...(hasSave ? { saveAbility: "Constitution" } : {}),
        note: text
      });
    }
    if (/\bsunlight\s+sensitivity\b/i.test(name) || (/\bwhile\s+in\s+sunlight\b/i.test(text) && /\bdisadvantage\s+on\s+attack\s+rolls\b/i.test(text))) {
      derived.push({
        type: "biologyRule",
        kind: "sunlightSensitivity",
        note: text
      });
    }
    if (/\bdamage\s+threshold\s+of\s+(\d+)\b/i.test(text)) {
      const dtM = text.match(/\bdamage\s+threshold\s+of\s+(\d+)\b/i);
      derived.push({
        type: "contextualNote",
        surface: "defenses",
        title: name || "Damage Threshold",
        pillLabel: `Damage threshold ${dtM[1]}`,
        pillTone: "resistance",
        text: `Damage threshold ${dtM[1]}: immune to damage unless a single attack or effect deals at least ${dtM[1]} damage.`
      });
    }
    if (/\bpack\s+tactics\b/i.test(name) || /\bsiege\s+monster\b/i.test(name) || /\bflyby\b/i.test(name)) {
      derived.push({
        type: "contextualNote",
        surface: "attacks",
        title: name,
        text
      });
    }
  }

  if (durationSpec && !entry.durationSpec && derived.length) entry.durationSpec = durationSpec;
  if (turnTriggers.length && !entry.turnTriggers) entry.turnTriggers = turnTriggers;
  if (derived.length) entry.effects = derived;
}

function _sbNormalizeCastingArray(castingArr, warnings = null) {
  if (!Array.isArray(castingArr) || !castingArr.length) return undefined;
  const lookup = _sbPowerLookup();
  return castingArr.map(blk => {
    if (!blk || typeof blk !== "object") return blk;
    const out = structuredClone(blk);
    if (out.ability && SB_ABILITY_MAP[String(out.ability).toLowerCase()]) {
      out.ability = SB_ABILITY_MAP[String(out.ability).toLowerCase()];
    }
    if (out.note) {
      out.note = _sbCleanProse(out.note)
        .replace(/^(?:Innate\s+)?(?:Force|Tech)[- ]?casting\.\s*/i, "")
        .replace(/\bforceasting\b/gi, "forcecasting");
    }
    if (Array.isArray(out.powers)) {
      let maxLvl = Number(out.maxPowerLevel ?? out.maxLevel) || 0;
      out.powers = out.powers.map(tier => {
        if (!tier || typeof tier !== "object") return tier;
        const tOut = { ...tier };
        const canonList = [];
        for (const p of (tier.list || [])) {
          for (const cn of normalizeStatblockPowerNames(p)) {
            if (cn && !canonList.includes(cn)) {
              canonList.push(cn);
              if (Array.isArray(warnings) && lookup.size > 0) {
                const nk = cn.toLowerCase().replace(/[^a-z0-9]+/g, "");
                if (!lookup.has(nk)) {
                  const msg = `Unrecognized power name "${cn}" (not found in SW5E_POWERS).`;
                  if (!warnings.includes(msg)) warnings.push(msg);
                }
              }
            }
          }
        }
        tOut.list = canonList;
        if (Number(tOut.level) > maxLvl) maxLvl = Number(tOut.level);
        return tOut;
      }).filter(t => t && Array.isArray(t.list) && t.list.length);
      if (maxLvl > 0 && !out.maxPowerLevel) out.maxPowerLevel = maxLvl;
    }
    return out;
  });
}

function _sbNormalizeUnifiedRecord(raw, fallbackSource = "Homebrew", warnings = null) {
  if (!raw || typeof raw !== "object" || !raw.name) return null;
  const crInfo = typeof raw.cr === "string" || typeof raw.cr === "number"
    ? _sbParseCR(String(raw.cr) + (Number.isFinite(raw.xp) ? " (" + raw.xp + " XP)" : ""))
    : { cr: "0", crNumeric: 0, xp: 10, proficiencyBonus: 2 };
  const scores = {};
  for (const ab of ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"]) {
    const v = Number(raw.scores?.[ab]);
    scores[ab] = Number.isFinite(v) && v >= 1 ? Math.round(v) : 10;
  }
  const acVal = Number(raw.ac?.value ?? raw.ac);
  const hpAvg = Number(raw.hp?.average ?? raw.hp);

  const normalizedCasting = _sbNormalizeCastingArray(raw.casting, warnings);
  const tax = _sbInferTaxonomy({ ...raw, casting: normalizedCasting });
  const dmgVuln = _sbNormalizeDefenses(raw.damageVulnerabilities);
  const dmgRes = _sbNormalizeDefenses(raw.damageResistances);
  const dmgImm = _sbNormalizeDefenses(raw.damageImmunities);
  const condImm = _sbNormalizeConditionImmunities(raw.conditionImmunities);

  const traits = raw.traits?.length ? structuredClone(raw.traits) : undefined;
  const actions = Array.isArray(raw.actions) ? structuredClone(raw.actions) : [];
  const bonusActions = raw.bonusActions?.length ? structuredClone(raw.bonusActions) : undefined;
  const reactions = raw.reactions?.length
    ? structuredClone(raw.reactions).map(r => ({ ...r, reactionKind: r.reactionKind || "standard" }))
    : undefined;

  if (traits) traits.forEach(tr => _sbDeriveEntryEffects(tr, "trait"));
  actions.forEach(act => {
    if (/^multiattack\b/i.test(act?.name || "")) act.isMultiattack = true;
    _sbDeriveEntryEffects(act, "action");
  });
  if (bonusActions) bonusActions.forEach(ba => _sbDeriveEntryEffects(ba, "bonusAction"));
  if (reactions) reactions.forEach(rx => _sbDeriveEntryEffects(rx, "reaction"));

  const topEffects = Array.isArray(raw.effects) && raw.effects.length ? structuredClone(raw.effects) : [];
  const hasTraitBio = Array.isArray(traits) && traits.some(tr => Array.isArray(tr?.effects) && tr.effects.some(e => e?.type === "biologyRule"));
  const ctLow = String(raw.creatureType || "").toLowerCase();
  if (!hasTraitBio && !topEffects.some(e => e?.type === "biologyRule") && (/\bdroid\b/.test(ctLow) || /\bconstruct\b/.test(ctLow))) {
    topEffects.push({
      type: "biologyRule",
      kind: /\bdroid\b/.test(ctLow) ? "droid" : "construct",
      note: /\bdroid\b/.test(ctLow)
        ? "Droid biology: does not require air, food, drink, or sleep."
        : "Construct biology: does not require air, food, drink, or sleep."
    });
  }

  const sb = {
    id: String(raw.id || _sbSlug(raw.name)),
    name: _sbClean(raw.name),
    source: _sbFullSource(raw.source, fallbackSource),
    encounterForm: tax.encounterForm,
    functionalFamily: tax.functionalFamily,
    subFamily: tax.subFamily,
    taxonomyPath: tax.taxonomyPath,
    size: SB_VALID_SIZES[String(raw.size || "Medium").toLowerCase()] || raw.size || "Medium",
    creatureType: _sbClean(raw.creatureType || "humanoid"),
    ...(raw.subtype ? { subtype: _sbClean(raw.subtype) } : {}),
    alignment: _sbClean(raw.alignment || "unaligned"),
    ac: { value: Number.isFinite(acVal) ? acVal : 10, ...(raw.ac?.source ? { source: _sbClean(raw.ac.source) } : {}) },
    hp: { average: Math.max(1, Number.isFinite(hpAvg) ? hpAvg : 10), ...(raw.hp?.formula ? { formula: _sbClean(raw.hp.formula).replace(/\s*([+-])\s*/g, " $1 ") } : {}) },
    speed: raw.speed && typeof raw.speed === "object" ? { ...raw.speed, raw: raw.speed.raw || ((raw.speed.walk || 30) + " ft.") } : _sbParseSpeed(raw.speed || "30 ft."),
    ...(raw.saves && Object.keys(raw.saves).length ? { saves: { ...raw.saves } } : {}),
    ...(raw.skills && Object.keys(raw.skills).length ? { skills: { ...raw.skills } } : {}),
    ...(dmgVuln?.length ? { damageVulnerabilities: dmgVuln } : {}),
    ...(dmgRes?.length ? { damageResistances: dmgRes } : {}),
    ...(dmgImm?.length ? { damageImmunities: dmgImm } : {}),
    ...(condImm?.length ? { conditionImmunities: condImm } : {}),
    ...(raw.senses ? { senses: typeof raw.senses === "object" ? { ...raw.senses } : _sbParseSenses(raw.senses) } : {}),
    ...(raw.languages?.length ? { languages: [...raw.languages] } : {}),
    cr: crInfo.cr,
    crNumeric: Number.isFinite(raw.crNumeric) ? raw.crNumeric : crInfo.crNumeric,
    xp: Number.isInteger(raw.xp) ? raw.xp : crInfo.xp,
    proficiencyBonus: Number.isInteger(raw.proficiencyBonus) ? raw.proficiencyBonus : crInfo.proficiencyBonus,
    scores,
    ...(normalizedCasting?.length ? { casting: normalizedCasting } : {}),
    ...(traits?.length ? { traits } : {}),
    actions,
    ...(bonusActions?.length ? { bonusActions } : {}),
    ...(reactions?.length ? { reactions } : {}),
    ...(raw.legendary ? { legendary: structuredClone(raw.legendary) } : {}),
    ...(raw.lair ? { lair: structuredClone(raw.lair) } : {}),
    ...(raw.audited === true ? { audited: true } : {}),
    ...(topEffects.length ? { effects: topEffects } : {}),
    ...(raw.components?.length ? { components: structuredClone(raw.components) } : {}),
    ...(typeof raw.imageUrl === "string" && raw.imageUrl.trim() ? { imageUrl: raw.imageUrl.trim() } : {}),
    ...(Array.isArray(raw.imageUrls) && raw.imageUrls.length ? { imageUrls: raw.imageUrls.filter(u => typeof u === "string" && u.trim()).map(u => u.trim()) } : {}),
    ...(raw.notes ? { notes: _sbClean(raw.notes) } : {})
  };
  return sb;
}

function parseSw5eMonsterJsonRecord(m, warnings = null) {
  if (!m || typeof m !== "object" || !m.name) return null;
  const crInfo = _sbParseCR(String(m.challengeRating ?? "0"));
  if (Number.isFinite(Number(m.experiencePoints))) crInfo.xp = Number(m.experiencePoints);

  const typesArr = Array.isArray(m.types) ? m.types : [];
  const typeMain = typesArr.join(", ") || "humanoid";
  const scores = {
    Strength: Number(m.strength) || 10,
    Dexterity: Number(m.dexterity) || 10,
    Constitution: Number(m.constitution) || 10,
    Intelligence: Number(m.intelligence) || 10,
    Wisdom: Number(m.wisdom) || 10,
    Charisma: Number(m.charisma) || 10
  };
  const saves = _sbParseSaves(Array.isArray(m.savingThrows) ? m.savingThrows.join(", ") : String(m.savingThrows || ""));
  const skillsOut = _sbParseSkills(Array.isArray(m.skills) ? m.skills.join(", ") : String(m.skills || ""));
  const senses = _sbParseSenses(Array.isArray(m.senses) ? m.senses.join(", ") : String(m.senses || ""));
  const langs = Array.isArray(m.languages) ? m.languages.map(_sbClean).filter(Boolean) : _sbParseLanguages(m.languages);

  const collectDef = (parsed, other, fallbackArr) => {
    const out = [];
    for (const src of [parsed, other, fallbackArr]) {
      if (Array.isArray(src)) {
        for (const item of src) {
          const c = _sbClean(item);
          if (c && !out.includes(c)) out.push(c);
        }
      }
    }
    return out.length ? out : undefined;
  };
  const damageResistances = _sbNormalizeDefenses(collectDef(m.damageResistancesParsed, m.damageResistancesOther, m.damageResistances));
  const damageImmunities = _sbNormalizeDefenses(collectDef(m.damageImmunitiesParsed, m.damageImmunitiesOther, m.damageImmunities));
  const damageVulnerabilities = _sbNormalizeDefenses(collectDef(m.damageVulnerabilitiesParsed, m.damageVulnerabilitiesOther, m.damageVulnerabilities));
  const conditionImmunities = _sbNormalizeConditionImmunities(collectDef(m.conditionImmunitiesParsed, m.conditionImmunitiesOther, m.conditionImmunities));

  const traits = [];
  const actions = [];
  const bonusActions = [];
  const reactions = [];
  const casting = [];
  const legendaryActions = [];
  let legendaryIntro = "";
  let legendaryCount = 3;

  for (const b of (Array.isArray(m.behaviors) ? m.behaviors : [])) {
    const bName = _sbClean(b.name || "");
    const bDesc = _sbCleanProse(b.description || "");
    const bType = String(b.monsterBehaviorType || "Trait").toLowerCase();
    const rest = _sbClean(b.restrictions || "");
    const fullName = rest && !bName.toLowerCase().includes(rest.toLowerCase()) ? `${bName} (${rest})` : bName;
    const cadenceMeta = _sbParseCadence(fullName, rest);

    if (bType === "trait" && /(?:force|tech)[- ]?casting/i.test(bName)) {
      casting.push(_sbParseCastingBlock(bName, b.description || "", warnings));
      continue;
    }

    if (bType === "legendary") {
      if (/^legendary\s+actions?$/i.test(bName) || (!bName && /legendary\s+actions?/i.test(bDesc))) {
        legendaryIntro = bDesc;
        const cm = bDesc.match(/take\s+(\d+)\s+legendary\s+actions?/i);
        if (cm) legendaryCount = parseInt(cm[1], 10);
      } else {
        const costM = (fullName + " " + bDesc).match(/costs?\s+(\d+)\s+actions?/i);
        legendaryActions.push({
          name: fullName || "Legendary Action",
          cost: costM ? parseInt(costM[1], 10) : 1,
          reactionKind: "legendary",
          text: bDesc
        });
      }
      continue;
    }

    const entry = { name: fullName || "Ability", text: bDesc, ...cadenceMeta };
    if (bType === "action") {
      if (/^multiattack\b/i.test(bName)) entry.isMultiattack = true;
      if (b.attackType && b.attackType !== "None" && Number.isFinite(Number(b.attackBonus))) {
        const kind = b.attackType === "MeleeWeapon" ? "meleeWeapon"
          : b.attackType === "RangedWeapon" ? "rangedWeapon"
          : b.attackType === "MeleePower" ? "meleePower"
          : b.attackType === "RangedPower" ? "rangedPower"
          : "weapon";
        const atk = {
          kind,
          toHit: Number(b.attackBonus),
          ...(b.range ? { range: _sbClean(b.range) } : {}),
          ...(b.numberOfTargets ? { target: _sbClean(b.numberOfTargets) } : {})
        };
        if (b.damage || b.damageRoll) {
          atk.hits = [{
            average: Number(b.damage) || 0,
            formula: _sbClean(b.damageRoll || "").replace(/\s*([+-])\s*/g, " $1 "),
            damageType: _sbNormalizeDamageType(b.damageType)
          }];
        }
        entry.attack = atk;
      } else {
        const parsedAtk = _sbParseAttack(bDesc);
        if (parsedAtk) entry.attack = parsedAtk;
      }
      actions.push(entry);
    } else if (bType === "reaction") {
      entry.reactionKind = "standard";
      reactions.push(entry);
    } else if (bType === "bonus" || bType === "bonusaction") {
      const parsedAtk = _sbParseAttack(bDesc);
      if (parsedAtk) entry.attack = parsedAtk;
      bonusActions.push(entry);
    } else {
      traits.push(entry);
    }
  }

  return _sbNormalizeUnifiedRecord({
    id: _sbSlug(m.name),
    name: _sbClean(m.name),
    source: _sbFullSource(m.contentSource, "Scum and Villainy"),
    size: _sbClean(m.size || "Medium"),
    creatureType: _sbClean(typeMain),
    alignment: _sbClean(m.alignment || "unaligned"),
    ac: { value: Number(m.armorClass) || 10, ...(m.armorType ? { source: _sbClean(m.armorType) } : {}) },
    hp: { average: Math.max(1, Number(m.hitPoints) || 1), ...(m.hitPointRoll ? { formula: _sbClean(m.hitPointRoll).replace(/\s*([+-])\s*/g, " $1 ") } : {}) },
    speed: _sbParseSpeed(m.speeds || (Number.isFinite(Number(m.speed)) ? m.speed + " ft." : "30 ft.")),
    saves,
    skills: skillsOut,
    damageVulnerabilities,
    damageResistances,
    damageImmunities,
    conditionImmunities,
    senses,
    languages: langs,
    cr: crInfo.cr,
    crNumeric: crInfo.crNumeric,
    xp: crInfo.xp,
    proficiencyBonus: crInfo.proficiencyBonus,
    scores,
    casting: casting.length ? casting : undefined,
    traits: traits.length ? traits : undefined,
    actions,
    bonusActions: bonusActions.length ? bonusActions : undefined,
    reactions: reactions.length ? reactions : undefined,
    legendary: legendaryActions.length ? { count: legendaryCount, intro: legendaryIntro, actions: legendaryActions } : undefined,
    notes: _sbClean(m.flavorText || "")
  }, "Scum and Villainy", warnings);
}

function _sbStripFistoMarkup(rawText) {
  return String(rawText || "")
    .replace(/\r\n/g, "\n")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<img\b[^>]*>/gi, "")
    .replace(/<\/?(?:div|span|p|section|article|blockquote|em|i|b|strong|u|small|sup|sub)\b[^>]*>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/\\(?:pagebreak|columnbreak|pagebreakNum)/gi, "\n")
    .split("\n")
    .map(line => line.replace(/^\s*>\s?/, ""))
    .join("\n");
}

const SB_SECTION_HEADING_RX = /^(?:traits|features|special\s+traits|actions|bonus\s+actions|reactions|legendary\s+actions|lair\s+actions|regional\s+effects)$/i;

function _sbHasStatblockBody(linesArr) {
  return linesArr.some(l =>
    /\*\*\s*(?:Armor\s+Class|Hit\s+Points)\s*\*\*/i.test(l) ||
    /^\|\s*STR\s*\|\s*DEX\s*\|\s*CON\s*\|\s*INT\s*\|\s*WIS\s*\|\s*CHA\s*\|/i.test(l.trim()) ||
    /\*\*\s*Challenge\s*\*\*/i.test(l)
  );
}

function _sbSplitMarkdownBlocks(cleanText) {
  const lines = cleanText.split("\n");
  const blocks = [];
  let cur = null;

  const isHeading = line => /^\s*(#{1,6})\s+(.+?)\s*$/.exec(line);
  const looksLikeStatblockStart = idx => {
    let seenNonEmpty = 0;
    for (let j = idx + 1; j < lines.length && seenNonEmpty < 16; j++) {
      const l = lines[j].trim();
      if (!l || /^_{3,}$/.test(l) || /^-{3,}$/.test(l)) continue;
      if (/^#{1,6}\s+/.test(l)) return false;
      seenNonEmpty++;
      if (
        /^(?:-\s*)?\*\*\s*(?:Armor\s+Class|Hit\s+Points)\s*\*\*/i.test(l) ||
        /^\|\s*STR\s*\|\s*DEX\s*\|\s*CON\s*\|\s*INT\s*\|\s*WIS\s*\|\s*CHA\s*\|/i.test(l)
      ) return true;
    }
    return false;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const hm = isHeading(line);
    if (hm) {
      const hLevel = hm[1].length;
      const hTitle = _sbClean(hm[2]);
      const isCompHeading = Boolean(cur && /^(?:hull|control:|movement:|weapons?:|shields?:)/i.test(hTitle));
      const isSecHeading = Boolean(cur && SB_SECTION_HEADING_RX.test(hTitle));
      if (!isCompHeading && !isSecHeading && looksLikeStatblockStart(i)) {
        if (cur && _sbHasStatblockBody(cur.lines)) blocks.push(cur);
        cur = { name: hTitle, level: hLevel, lines: [] };
        continue;
      }
      // Sibling or parent narrative heading (e.g., "## Encounter Notes" or "## After the Encounter") closes current statblock
      if (cur && !isCompHeading && !isSecHeading && hLevel <= cur.level) {
        if (_sbHasStatblockBody(cur.lines)) blocks.push(cur);
        cur = null;
        continue;
      }
    }
    if (cur) {
      if (/^\s*---+\s*$/.test(line)) {
        if (_sbHasStatblockBody(cur.lines)) {
          blocks.push(cur);
          cur = null;
        }
        continue;
      }
      cur.lines.push(line);
    }
  }
  if (cur && _sbHasStatblockBody(cur.lines)) blocks.push(cur);
  return blocks;
}

function _sbExtractMarkdownMeta(lines) {
  let meta = null;
  const cleanLines = [];
  for (const raw of lines) {
    const m = String(raw || "").match(/<!--\s*sw5e-statblock-meta:v1\s+(\{[\s\S]*\})\s*-->/);
    if (m) {
      try {
        meta = JSON.parse(m[1].replace(/--\\u003e/g, "-->"));
      } catch {
        meta = null;
      }
      const stripped = String(raw || "").replace(/<!--\s*sw5e-statblock-meta:v1\s+\{[\s\S]*\}\s*-->/, "").trim();
      if (stripped) cleanLines.push(stripped);
      continue;
    }
    cleanLines.push(raw);
  }
  return { cleanLines, meta };
}

function _sbApplyEntryOverlay(entries, overlayList) {
  if (!Array.isArray(entries) || !Array.isArray(overlayList) || !overlayList.length) return;
  const normKey = s => String(s || "").toLowerCase().replace(/(?:\s*\([^)]*\))+\s*$/g, "").replace(/[^a-z0-9]+/g, "");
  const byName = new Map();
  for (const ov of overlayList) {
    if (!ov || typeof ov !== "object") continue;
    const k = normKey(ov.name);
    if (k && !byName.has(k)) byName.set(k, ov);
  }
  entries.forEach((entry, idx) => {
    if (!entry || typeof entry !== "object") return;
    const ov = byName.get(normKey(entry.name)) || (overlayList[idx] && normKey(overlayList[idx].name) === normKey(entry.name) ? overlayList[idx] : null);
    if (!ov) return;
    if (ov.name) entry.name = ov.name;
    if (ov.text) entry.text = ov.text;
    if (ov.cadence) entry.cadence = ov.cadence;
    if (ov.rechargeMin !== undefined) entry.rechargeMin = ov.rechargeMin;
    if (ov.uses !== undefined) entry.uses = ov.uses;
    if (ov.usesPerDay !== undefined) entry.usesPerDay = ov.usesPerDay;
    if (ov.reactionKind) entry.reactionKind = ov.reactionKind;
    if (ov.isMultiattack !== undefined) entry.isMultiattack = ov.isMultiattack;
    if (ov.cost !== undefined) entry.cost = ov.cost;
    if (ov.attack) entry.attack = structuredClone(ov.attack);
    if (ov.durationSpec) entry.durationSpec = structuredClone(ov.durationSpec);
    if (Array.isArray(ov.turnTriggers) && ov.turnTriggers.length) entry.turnTriggers = structuredClone(ov.turnTriggers);
    if (Array.isArray(ov.effects) && ov.effects.length) entry.effects = structuredClone(ov.effects);
    if (Array.isArray(ov.referencedPowers) && ov.referencedPowers.length) entry.referencedPowers = [...ov.referencedPowers];
  });
}

function _sbApplyMarkdownMeta(sb, meta) {
  if (!sb || !meta || typeof meta !== "object") return sb;
  if (meta.id) sb.id = String(meta.id);
  if (meta.encounterForm) sb.encounterForm = String(meta.encounterForm);
  if (meta.functionalFamily) sb.functionalFamily = String(meta.functionalFamily);
  if (meta.subFamily) sb.subFamily = String(meta.subFamily);
  if (Array.isArray(meta.taxonomyPath) && meta.taxonomyPath.length) sb.taxonomyPath = [...meta.taxonomyPath];
  if (Number.isInteger(meta.proficiencyBonus)) sb.proficiencyBonus = meta.proficiencyBonus;
  if (meta.audited === true) sb.audited = true;
  if (typeof meta.imageUrl === "string" && meta.imageUrl.trim()) sb.imageUrl = meta.imageUrl.trim();
  if (Array.isArray(meta.imageUrls) && meta.imageUrls.length) sb.imageUrls = [...meta.imageUrls];
  if (typeof meta.notes === "string" && meta.notes.trim()) sb.notes = meta.notes;
  if (Array.isArray(meta.effects) && meta.effects.length) sb.effects = structuredClone(meta.effects);
  if (Array.isArray(meta.casting) && meta.casting.length && Array.isArray(sb.casting)) {
    meta.casting.forEach((mc, idx) => {
      const target = sb.casting[idx];
      if (!mc || !target) return;
      if (mc.ability) target.ability = mc.ability;
      if (Number.isInteger(mc.casterLevel)) target.casterLevel = mc.casterLevel;
      if (Number.isFinite(mc.saveDC)) target.saveDC = mc.saveDC;
      if (Number.isFinite(mc.attackBonus)) target.attackBonus = mc.attackBonus;
      if (Number.isFinite(mc.points)) target.points = mc.points;
      if (Number.isFinite(mc.maxPowerLevel)) target.maxPowerLevel = mc.maxPowerLevel;
      if (typeof mc.innate === "boolean") target.innate = mc.innate;
    });
  }
  _sbApplyEntryOverlay(sb.traits, meta.traits);
  _sbApplyEntryOverlay(sb.actions, meta.actions);
  _sbApplyEntryOverlay(sb.bonusActions, meta.bonusActions);
  _sbApplyEntryOverlay(sb.reactions, meta.reactions);
  if (sb.legendary && meta.legendaryActions) _sbApplyEntryOverlay(sb.legendary.actions, meta.legendaryActions);
  if (sb.lair && meta.lairActions) _sbApplyEntryOverlay(sb.lair.actions, meta.lairActions);
  if (Array.isArray(sb.components) && Array.isArray(meta.components)) {
    sb.components.forEach((comp, idx) => {
      const mc = meta.components[idx];
      if (!comp || !mc) return;
      if (Array.isArray(mc.effects) && mc.effects.length) comp.effects = structuredClone(mc.effects);
      _sbApplyEntryOverlay(comp.traits, mc.traits);
      _sbApplyEntryOverlay(comp.actions, mc.actions);
    });
  }
  return sb;
}

function _sbParseSingleMarkdownBlock(name, lines, fallbackSource = "Homebrew", warnings = null) {
  const extractedMeta = _sbExtractMarkdownMeta(lines);
  lines = extractedMeta.cleanLines;
  const mdMeta = extractedMeta.meta;
  const sb = {
    id: _sbSlug(name),
    name: _sbClean(name),
    source: fallbackSource,
    size: "Medium",
    creatureType: "humanoid",
    alignment: "unaligned",
    ac: { value: 10 },
    hp: { average: 10 },
    speed: { walk: 30, raw: "30 ft." },
    cr: "0",
    crNumeric: 0,
    xp: 10,
    proficiencyBonus: 2,
    scores: { Strength: 10, Dexterity: 10, Constitution: 10, Intelligence: 10, Wisdom: 10, Charisma: 10 },
    actions: []
  };

  const traits = [];
  const actions = [];
  const bonusActions = [];
  const reactions = [];
  const casting = [];
  let legendary = null;
  let lair = null;
  const components = [];
  let curComp = null;

  let section = "header"; // header | traits | actions | bonus | reactions | legendary | lair | regional | component
  let pendingEntry = null;
  let pendingCasting = null;
  let hasAC = false;
  let hasHP = false;
  let hasScoresTable = false;
  let hasChallenge = false;
  let npcLevel = null;
  let explicitInitiative = null;
  const standaloneCasting = { force: null, tech: null };
  const extraEffects = [];
  const sectionNotes = [];

  const flushPending = () => {
    if (pendingCasting) {
      casting.push(_sbParseCastingBlock(pendingCasting.name, pendingCasting.lines.join("\n"), warnings));
      pendingCasting = null;
    }
    if (!pendingEntry) return;
    const text = _sbCleanProse(pendingEntry.lines.join(" "));
    const entryName = _sbClean(pendingEntry.name);
    const cadenceMeta = _sbParseCadence(entryName);
    const isNoAction = /\(\s*no\s+action\s*\)/i.test(entryName);
    const targetSec = pendingEntry.forceSection || (isNoAction && (section === "actions" || section === "bonus") ? "traits" : section);

    if (targetSec === "lair") {
      if (!lair) lair = { initiativeCount: 20, actions: [] };
      lair.actions.push({ reactionKind: "lair", ...(entryName ? { name: entryName } : {}), ...cadenceMeta, text });
    } else if (targetSec === "regional") {
      if (!lair) lair = { initiativeCount: 20, actions: [] };
      if (!Array.isArray(lair.regionalEffects)) lair.regionalEffects = [];
      lair.regionalEffects.push(entryName ? `${entryName}. ${text}` : text);
    } else if (targetSec === "legendary") {
      if (!legendary) legendary = { count: 3, intro: "", actions: [] };
      const costM = (entryName + " " + text).match(/costs?\s+(\d+)\s+actions?/i);
      legendary.actions.push({
        name: entryName,
        cost: costM ? parseInt(costM[1], 10) : 1,
        reactionKind: "legendary",
        ...cadenceMeta,
        text
      });
    } else if (targetSec === "reactions") {
      const isSpecialRx = /\(special\s+reaction\)/i.test(entryName);
      const cleanRxName = isSpecialRx ? _sbClean(entryName.replace(/\s*\(special\s+reaction\)/gi, "")) : entryName;
      reactions.push({ name: cleanRxName, text, reactionKind: isSpecialRx ? "special" : "standard", ...cadenceMeta });
    } else if (targetSec === "bonus") {
      const atk = _sbParseAttack(text);
      bonusActions.push({ name: entryName, text, ...cadenceMeta, ...(atk ? { attack: atk } : {}) });
    } else if (targetSec === "actions") {
      const atk = _sbParseAttack(text);
      const isMulti = /^multiattack\b/i.test(entryName);
      actions.push({ name: entryName, text, ...(isMulti ? { isMultiattack: true } : {}), ...cadenceMeta, ...(atk ? { attack: atk } : {}) });
    } else if (targetSec === "component" && curComp) {
      const atk = _sbParseAttack(text);
      if (atk || /attack|fire|move|action/i.test(text.slice(0, 80))) {
        curComp.actions.push({ name: entryName, text, ...cadenceMeta, ...(atk ? { attack: atk } : {}) });
      } else {
        curComp.traits.push({ name: entryName, text, ...cadenceMeta });
      }
    } else {
      traits.push({ name: entryName, text, ...cadenceMeta, ...(isNoAction ? { noAction: true } : {}) });
    }
    pendingEntry = null;
  };

  let inScoreTable = false;
  let scoreHeaders = [];

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();
    if (!line || /^_{3,}$/.test(line)) {
      if (inScoreTable) inScoreTable = false;
      if (section === "regional" && pendingEntry) flushPending();
      continue;
    }

    // Subtitle: *Medium humanoid (human), lawful neutral* or *Medium humanoid, 12th-level sentinel (Path of Shadows)*
    if (section === "header" && /^\*[^*]+\*$/.test(line) && !/^\*\*/.test(line)) {
      const parsedSub = _sbParseSubtitle(line.slice(1, -1));
      sb.size = parsedSub.size;
      sb.creatureType = parsedSub.creatureType;
      if (parsedSub.subtype) sb.subtype = parsedSub.subtype;
      if (parsedSub.alignment) sb.alignment = parsedSub.alignment;
      if (parsedSub.npcLevel) npcLevel = parsedSub.npcLevel;
      continue;
    }

    // Ability score pipe table
    if (line.startsWith("|") && line.endsWith("|")) {
      const cells = line.split("|").slice(1, -1).map(c => c.trim());
      if (cells.length >= 6 && cells.every(c => /^(str|dex|con|int|wis|cha)$/i.test(c))) {
        flushPending();
        scoreHeaders = cells.map(c => SB_ABILITY_MAP[c.toLowerCase()]);
        inScoreTable = true;
        continue;
      }
      if (inScoreTable && cells.every(c => /^:?-+:?$/.test(c))) continue;
      if (inScoreTable && cells.length >= 6 && scoreHeaders.length >= 6) {
        for (let cIdx = 0; cIdx < 6; cIdx++) {
          const nm = cells[cIdx].match(/(-?\d+)/);
          if (nm && scoreHeaders[cIdx]) {
            sb.scores[scoreHeaders[cIdx]] = Math.max(1, Math.min(30, Math.abs(parseInt(nm[1], 10)) || 10));
          }
        }
        hasScoresTable = true;
        inScoreTable = false;
        continue;
      }
    }

    // Header stat fields (bulleted or unbulleted, in any order): **Hit Points** 96, **Armor Class** 17, **Combat Skills** ..., **Force Save DC** 16, etc.
    const statM = line.match(/^(?:-\s*)?\*\*\s*([^*]+?)\s*\*\*\s*:?\s*(.+)$/);
    if (statM && (section === "header" || section === "component")) {
      const key = statM[1].trim().replace(/\.$/, "").toLowerCase();
      const val = _sbClean(statM[2]);
      if (section === "component" && curComp) {
        if (key === "armor class") { curComp.ac = _sbParseAC(val); continue; }
        if (key === "hit points") { curComp.hp = _sbParseHP(val); continue; }
        if (key === "speed") { curComp.speed = _sbParseSpeed(val); continue; }
      }
      if (section === "header") {
        let matchedHeader = true;
        if (key === "armor class") { flushPending(); sb.ac = _sbParseAC(val); hasAC = true; }
        else if (key === "hit points") { flushPending(); sb.hp = _sbParseHP(val); hasHP = true; }
        else if (key === "initiative") {
          flushPending();
          const im = val.match(/([+-]?\d+)/);
          if (im) explicitInitiative = parseInt(im[1], 10);
        }
        else if (key === "speed") {
          flushPending();
          sb.speed = _sbParseSpeed(val);
          if (/ignores?\s+difficult\s+terrain/i.test(val)) {
            extraEffects.push({ type: "speed", mode: "walk", ignoreDifficultTerrain: true, note: val });
          }
        }
        else if (key === "saving throws") {
          flushPending();
          sb.saves = _sbParseSaves(val);
          const advRe = /\b(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma|Str|Dex|Con|Int|Wis|Cha)\s*[+-]?\d+\s*\(\s*advantage\s*\)/gi;
          let am;
          while ((am = advRe.exec(val))) {
            const ab = SB_ABILITY_MAP[am[1].toLowerCase()];
            if (ab) extraEffects.push({ type: "saveMod", abilities: [ab], mode: "advantage", condition: `${ab} saving throws`, note: `Advantage on ${ab} saving throws.` });
          }
          const semiIdx = val.indexOf(";");
          if (semiIdx > 0) {
            const extraSaveNote = _sbClean(val.slice(semiIdx + 1));
            if (extraSaveNote) {
              extraEffects.push({ type: "contextualNote", surface: "saves", title: "Saving Throws", pillLabel: extraSaveNote.length <= 36 ? extraSaveNote : "Situational save bonus", text: extraSaveNote });
            }
          }
        }
        else if (key === "skills" || key === "combat skills") { flushPending(); sb.skills = _sbParseSkills(val); }
        else if (/^damage\s+vulnerabilit/i.test(key)) { flushPending(); sb.damageVulnerabilities = _sbNormalizeDefenses(val); }
        else if (/^damage\s+resistance/i.test(key)) { flushPending(); sb.damageResistances = _sbNormalizeDefenses(val); }
        else if (/^damage\s+immunit/i.test(key)) { flushPending(); sb.damageImmunities = _sbNormalizeDefenses(val); }
        else if (/^condition\s+immunit/i.test(key)) { flushPending(); sb.conditionImmunities = _sbNormalizeConditionImmunities(val); }
        else if (key === "senses") { flushPending(); sb.senses = _sbParseSenses(val); }
        else if (key === "languages") { flushPending(); sb.languages = _sbParseLanguages(val); }
        else if (key === "source") { flushPending(); sb.source = _sbFullSource(val, fallbackSource); }
        else if (/^force\s+save\s+dc$/i.test(key)) {
          flushPending();
          const dm = val.match(/(\d+)/);
          if (dm) {
            if (!standaloneCasting.force) standaloneCasting.force = {};
            standaloneCasting.force.saveDC = parseInt(dm[1], 10);
          }
        }
        else if (/^force\s+attack(?:\s+bonus)?$/i.test(key)) {
          flushPending();
          const am = val.match(/([+-]?\d+)/);
          if (am) {
            if (!standaloneCasting.force) standaloneCasting.force = {};
            standaloneCasting.force.attackBonus = parseInt(am[1], 10);
          }
        }
        else if (/^tech\s+save\s+dc$/i.test(key)) {
          flushPending();
          const dm = val.match(/(\d+)/);
          if (dm) {
            if (!standaloneCasting.tech) standaloneCasting.tech = {};
            standaloneCasting.tech.saveDC = parseInt(dm[1], 10);
          }
        }
        else if (/^tech\s+attack(?:\s+bonus)?$/i.test(key)) {
          flushPending();
          const am = val.match(/([+-]?\d+)/);
          if (am) {
            if (!standaloneCasting.tech) standaloneCasting.tech = {};
            standaloneCasting.tech.attackBonus = parseInt(am[1], 10);
          }
        }
        else if (key === "challenge") {
          flushPending();
          const ci = _sbParseCR(val);
          sb.cr = ci.cr;
          sb.crNumeric = ci.crNumeric;
          sb.xp = ci.xp;
          sb.proficiencyBonus = ci.proficiencyBonus;
          hasChallenge = true;
          section = "traits";
        }
        else {
          matchedHeader = false;
        }
        if (matchedHeader) continue;

        // Non-header bold line in header section (e.g., GM-authored traits with no **Challenge** line or mid-header trait)
        if (!line.startsWith("-")) {
          flushPending();
          const eName = _sbClean(statM[1]).replace(/\.$/, "");
          if (/(?:force|tech)[- ]?casting/i.test(eName)) {
            pendingCasting = { name: eName, lines: val ? [val] : [] };
          } else {
            pendingEntry = { name: eName, lines: val ? [val] : [], forceSection: "traits" };
          }
          continue;
        }
      }
    }

    // Section headers: **Traits**, ### Traits, **Actions**, ### Actions, **Bonus Actions**, **Reactions**, **Legendary Actions**, **Lair Actions**, **Regional Effects**
    const secM = line.match(/^(#{2,6}\s+|\*\*\s*)([A-Za-z][A-Za-z0-9 :'\-()]+?)\s*(?:\*\*)?$/);
    if (secM) {
      const isHashHeading = secM[1].trim().startsWith("#");
      const secTitle = secM[2].trim();
      const secLow = secTitle.toLowerCase();
      if (secLow === "traits" || secLow === "features" || secLow === "special traits") { flushPending(); section = "traits"; continue; }
      if (secLow === "actions") { flushPending(); section = "actions"; continue; }
      if (secLow === "bonus actions") { flushPending(); section = "bonus"; continue; }
      if (secLow === "reactions") { flushPending(); section = "reactions"; continue; }
      if (secLow === "legendary actions") { flushPending(); section = "legendary"; if (!legendary) legendary = { count: 3, intro: "", actions: [] }; continue; }
      if (secLow === "lair actions") { flushPending(); section = "lair"; if (!lair) lair = { initiativeCount: 20, actions: [] }; continue; }
      if (secLow === "regional effects") { flushPending(); section = "regional"; if (!lair) lair = { initiativeCount: 20, actions: [] }; continue; }
      if (/^(?:hull|control:|movement:|weapons?:|shields?:)/i.test(secTitle)) {
        flushPending();
        section = "component";
        curComp = { name: secTitle, traits: [], actions: [] };
        components.push(curComp);
        continue;
      }
      // Deeper non-standard subheading inside a statblock (e.g., "### Venom Rules"): treat as a clean trait sub-entry instead of gluing raw ### into previous attack
      if (isHashHeading && section !== "header") {
        flushPending();
        pendingEntry = { name: secTitle, lines: [], forceSection: "traits" };
        continue;
      }
    }

    // Bold-italic entry start: ***Name.*** Description... or ***Name***. Description...
    // Also supports double-asterisk bold entry start (**Name.** Description...) inside non-header sections
    const entryM = line.match(/^\*{3}([^*]+?)\*{3}\.?\s*(.*)$/) ||
      (section !== "header" ? line.match(/^\*{2}([^*]+?\.)\*{2}\s*(.*)$/) || line.match(/^\*{2}([^*]+?)\*{2}\.\s*(.*)$/) : null);
    if (entryM) {
      flushPending();
      if (section === "header") section = "traits";
      const eName = _sbClean(entryM[1]).replace(/\.$/, "");
      const eRest = entryM[2] || "";
      if (section === "traits" && /(?:force|tech)[- ]?casting/i.test(eName)) {
        pendingCasting = { name: eName, lines: eRest ? [eRest] : [] };
      } else {
        pendingEntry = { name: eName, lines: eRest ? [eRest] : [] };
      }
      continue;
    }

    // Bullet item inside Lair Actions / Regional Effects
    if ((section === "lair" || section === "regional") && /^[-*•]\s+/.test(line)) {
      flushPending();
      pendingEntry = { name: "", lines: [line.replace(/^[-*•]\s+/, "")] };
      continue;
    }

    // Continuation lines
    if (pendingCasting) {
      pendingCasting.lines.push(line);
    } else if (pendingEntry) {
      pendingEntry.lines.push(line);
    } else if (section === "legendary" && legendary && !legendary.actions.length) {
      legendary.intro = _sbCleanProse((legendary.intro ? legendary.intro + " " : "") + line);
      const cm = legendary.intro.match(/take\s+(\d+)\s+legendary\s+actions?/i);
      if (cm) legendary.count = parseInt(cm[1], 10);
    } else if (section === "lair" && lair && !lair.actions.length) {
      const crNoteM = line.match(/^\*?CR\s+in\s+Lair:?\*?\s*(.+)$/i);
      if (crNoteM) {
        lair.crInLairNote = _sbCleanProse(crNoteM[1]);
      } else {
        lair.intro = _sbCleanProse((lair.intro ? lair.intro + " " : "") + line);
        const im = lair.intro.match(/initiative\s+count\s+(\d+)/i);
        if (im) lair.initiativeCount = parseInt(im[1], 10);
      }
    } else if (section === "regional" && lair && Array.isArray(lair.regionalEffects) && lair.regionalEffects.length) {
      lair.fadeNote = _sbCleanProse((lair.fadeNote ? lair.fadeNote + " " : "") + line);
    } else if ((section === "actions" || section === "bonus" || section === "reactions") && line) {
      const cleanNote = _sbCleanProse(line);
      if (cleanNote) sectionNotes.push(cleanNote);
    }
  }
  flushPending();

  // Infer Proficiency Bonus for leveled NPCs without a Challenge line, and emit per-statblock warnings for missing core fields
  if (!hasChallenge && !mdMeta) {
    if (npcLevel) {
      const inferredPB = Math.max(2, Math.ceil(npcLevel / 4) + 1);
      sb.proficiencyBonus = inferredPB;
      const ord = npcLevel === 1 ? "1st" : npcLevel === 2 ? "2nd" : npcLevel === 3 ? "3rd" : `${npcLevel}th`;
      if (Array.isArray(warnings)) {
        warnings.push(`No Challenge line found; inferred Proficiency Bonus +${inferredPB} from ${ord}-level subtitle and defaulted CR to 0.`);
      }
    } else if (Array.isArray(warnings)) {
      warnings.push("No Challenge line found; defaulted CR to 0 (Proficiency Bonus +2).");
    }
  }
  if (!hasScoresTable && !mdMeta && Array.isArray(warnings)) {
    warnings.push("No ability score table found; defaulted ability scores to 10.");
  }
  if (!hasAC && !components.length && !mdMeta && Array.isArray(warnings)) {
    warnings.push("No Armor Class line found; defaulted AC to 10.");
  }
  if (!hasHP && !components.length && !mdMeta && Array.isArray(warnings)) {
    warnings.push("No Hit Points line found; defaulted HP to 10.");
  }

  // Synthesize or merge standalone **Force/Tech Save DC** & **Force/Tech Attack** lines
  for (const kind of ["force", "tech"]) {
    const sc = standaloneCasting[kind];
    if (!sc || (sc.saveDC === undefined && sc.attackBonus === undefined)) continue;
    const existing = casting.find(c => c.kind === kind);
    if (existing) {
      if (sc.saveDC !== undefined && !Number.isFinite(existing.saveDC)) existing.saveDC = sc.saveDC;
      if (sc.attackBonus !== undefined && !Number.isFinite(existing.attackBonus)) existing.attackBonus = sc.attackBonus;
    } else {
      let ability = kind === "tech" ? "Intelligence" : "Wisdom";
      if (kind === "force") {
        const pb = sb.proficiencyBonus || 2;
        const wisMod = Math.floor(((sb.scores.Wisdom || 10) - 10) / 2);
        const chaMod = Math.floor(((sb.scores.Charisma || 10) - 10) / 2);
        const wisMatch = (sc.saveDC !== undefined && 8 + pb + wisMod === sc.saveDC) || (sc.attackBonus !== undefined && pb + wisMod === sc.attackBonus);
        const chaMatch = (sc.saveDC !== undefined && 8 + pb + chaMod === sc.saveDC) || (sc.attackBonus !== undefined && pb + chaMod === sc.attackBonus);
        if (chaMatch && !wisMatch) ability = "Charisma";
        else if (wisMatch && !chaMatch) ability = "Wisdom";
        else ability = chaMod > wisMod ? "Charisma" : "Wisdom";
      }
      casting.push({
        kind,
        innate: false,
        ability,
        ...(sc.saveDC !== undefined ? { saveDC: sc.saveDC } : {}),
        ...(sc.attackBonus !== undefined ? { attackBonus: sc.attackBonus } : {}),
        ...(npcLevel ? { casterLevel: npcLevel } : {}),
        powers: []
      });
    }
  }

  // Apply explicit Initiative override if it differs from Dexterity modifier
  if (explicitInitiative !== null) {
    const dexMod = Math.floor(((sb.scores.Dexterity || 10) - 10) / 2);
    if (explicitInitiative !== dexMod) {
      const sign = explicitInitiative >= 0 ? "+" : "";
      extraEffects.push({
        type: "initiativeMod",
        bonus: explicitInitiative - dexMod,
        note: `Statblock Initiative ${sign}${explicitInitiative}`
      });
    }
  }

  if (extraEffects.length) {
    sb.effects = [...(sb.effects || []), ...extraEffects];
  }
  if (sectionNotes.length) {
    sb.notes = [sb.notes, ...sectionNotes].filter(Boolean).join(" ");
  }

  if (casting.length) sb.casting = casting;
  if (traits.length) sb.traits = traits;
  sb.actions = actions;
  if (bonusActions.length) sb.bonusActions = bonusActions;
  if (reactions.length) sb.reactions = reactions;
  if (legendary && legendary.actions.length) sb.legendary = legendary;
  if (lair && (lair.actions?.length || lair.regionalEffects?.length)) sb.lair = lair;
  if (components.length) sb.components = components;
  if (mdMeta) _sbApplyMarkdownMeta(sb, mdMeta);

  return _sbNormalizeUnifiedRecord(sb, fallbackSource, warnings);
}

function detectStatblockFormat(rawInput) {
  if (rawInput && typeof rawInput === "object") {
    const first = Array.isArray(rawInput) ? rawInput[0] : rawInput;
    if (first?.format === "sw5e-character-viewer-backup" && first.character?.profile?.statblock) return "unified-json";
    if (first && (Array.isArray(first.behaviors) || first.armorClass !== undefined || first.challengeRating !== undefined)) return "sw5e-json";
    if (first && first.name && (first.ac || first.hp || first.actions)) return "unified-json";
    return "unknown";
  }
  const txt = String(rawInput || "").trim().replace(/^\uFEFF/, "");
  if (!txt) return "unknown";
  if (txt.startsWith("{") || txt.startsWith("[")) {
    try {
      const parsed = JSON.parse(txt);
      return detectStatblockFormat(parsed);
    } catch {
      return "unknown";
    }
  }
  if (/^\s*>\s*(?:#{1,6}\s+|-\s*\*\*Armor Class\*\*)/m.test(txt) || /\\(?:pagebreak|columnbreak)|<div\s+style=/i.test(txt)) {
    return "fistos-codex";
  }
  if (/\*\*\s*(?:Armor\s+Class|Hit\s+Points)\s*\*\*/i.test(txt) || /^\|\s*STR\s*\|\s*DEX\s*\|\s*CON\s*\|\s*INT\s*\|\s*WIS\s*\|\s*CHA\s*\|/im.test(txt)) {
    return "markdown";
  }
  return "unknown";
}

function parseStatblockInput(input, opts = {}) {
  const format = detectStatblockFormat(input);
  if (format === "unknown") {
    throw new Error("Could not recognize statblock format. Paste SW5e JSON, Markdown statblock text, or Fisto's Codex text.");
  }

  const statblocks = [];
  const warningsByIndex = [];
  const seenIds = new Map();

  const pushRecord = (rec, recWarnings) => {
    if (!rec) return;
    const baseId = rec.id || _sbSlug(rec.name);
    const prevCount = seenIds.get(baseId) || 0;
    seenIds.set(baseId, prevCount + 1);
    if (prevCount > 0) rec.id = `${baseId}-${prevCount + 1}`;
    statblocks.push(rec);
    warningsByIndex.push(recWarnings);
  };

  if (format === "sw5e-json" || format === "unified-json") {
    const parsed = typeof input === "string" ? JSON.parse(input.replace(/^\uFEFF/, "")) : input;
    if (parsed?.format === "sw5e-character-viewer-backup" && parsed.character?.profile?.statblock) {
      const rw = [];
      const norm = _sbNormalizeUnifiedRecord(parsed.character.profile.statblock, parsed.character.profile.statblock.source || "Homebrew", rw);
      pushRecord(norm, rw);
    } else {
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of arr) {
        if (!item || typeof item !== "object") continue;
        const rw = [];
        const isMonsterJson = Array.isArray(item.behaviors) || item.armorClass !== undefined || item.challengeRating !== undefined;
        const rec = isMonsterJson
          ? parseSw5eMonsterJsonRecord(item, rw)
          : _sbNormalizeUnifiedRecord(item, _sbFullSource(opts.source || item.source, "Homebrew"), rw);
        pushRecord(rec, rw);
      }
    }
  } else {
    const clean = _sbStripFistoMarkup(String(input || ""));
    const blocks = _sbSplitMarkdownBlocks(clean);
    const defaultSource = format === "fistos-codex" ? "Fisto's Codex" : _sbFullSource(opts.source, "Homebrew");
    for (const blk of blocks) {
      const rw = [];
      const rec = _sbParseSingleMarkdownBlock(blk.name, blk.lines, defaultSource, rw);
      pushRecord(rec, rw);
    }
  }

  if (!statblocks.length) {
    throw new Error("No valid statblock entries were found in the provided input.");
  }

  const warnings = [];
  const warningsById = {};
  const multi = statblocks.length > 1;
  for (let i = 0; i < statblocks.length; i++) {
    const sb = statblocks[i];
    const rw = warningsByIndex[i] || [];
    warningsById[sb.id] = rw;
    for (const w of rw) {
      warnings.push(multi ? `${sb.name}: ${w}` : w);
    }
  }

  const formatLabels = {
    "sw5e-json": "SW5e Monster JSON",
    "unified-json": "SW5e Statblock JSON",
    "markdown": "Markdown Statblock",
    "fistos-codex": "Fisto's Codex Text"
  };
  return {
    format,
    formatLabel: formatLabels[format] || "Statblock",
    statblocks,
    warnings,
    warningsByIndex,
    warningsById
  };
}

function parseStatblockBatchFiles(fileEntries, opts = {}) {
  const entries = Array.isArray(fileEntries) ? fileEntries.filter(e => e && typeof e === "object") : [];
  if (!entries.length) {
    throw new Error("Choose at least one statblock file (.json, .md, or .txt).");
  }
  const statblocks = [];
  const warningsByIndex = [];
  const sourceFilenames = [];
  const loadedFiles = [];
  const fileErrors = [];
  const formats = new Set();
  const seenIds = new Map();
  let singleFormatLabel = "";

  for (const entry of entries) {
    const fileName = String(entry.name || "file").trim() || "file";
    const text = String(entry.text || "");
    try {
      const res = parseStatblockInput(text, opts);
      formats.add(res.format);
      if (!singleFormatLabel) singleFormatLabel = res.formatLabel;
      loadedFiles.push(fileName);
      for (let i = 0; i < res.statblocks.length; i++) {
        const rec = structuredClone(res.statblocks[i]);
        const baseId = rec.id || _sbSlug(rec.name);
        const prevCount = seenIds.get(baseId) || 0;
        seenIds.set(baseId, prevCount + 1);
        if (prevCount > 0) rec.id = `${baseId}-${prevCount + 1}`;
        statblocks.push(rec);
        warningsByIndex.push(Array.isArray(res.warningsByIndex?.[i]) ? [...res.warningsByIndex[i]] : []);
        sourceFilenames.push(fileName);
      }
    } catch (err) {
      fileErrors.push(`${fileName}: ${err?.message || "Could not parse statblock file."}`);
    }
  }

  if (!statblocks.length) {
    throw new Error(fileErrors[0] || "No valid statblock entries were found in the selected files.");
  }

  const warnings = [];
  const warningsById = {};
  const multi = statblocks.length > 1;
  for (let i = 0; i < statblocks.length; i++) {
    const sb = statblocks[i];
    const rw = warningsByIndex[i] || [];
    warningsById[sb.id] = rw;
    for (const w of rw) {
      warnings.push(multi ? `${sb.name}: ${w}` : w);
    }
  }

  const format = formats.size === 1 ? [...formats][0] : "mixed";
  const formatLabel = loadedFiles.length > 1
    ? `Multi-file batch (${loadedFiles.length} files)`
    : (singleFormatLabel || "Statblock");

  return {
    format,
    formatLabel,
    statblocks,
    warnings,
    warningsByIndex,
    warningsById,
    sourceFilenames,
    loadedFiles,
    fileErrors
  };
}

function buildStatblockBatchSelection(draft, checkedIndices, activeIdx = 0) {
  if (!draft || typeof draft !== "object" || !Array.isArray(draft.statblocks) || !draft.statblocks.length) {
    return {
      selectedIndices: [],
      statblocks: [],
      sourceFilenames: [],
      activateIndex: 0,
      totalWarnings: 0,
      summaryNotice: "",
      undoLabel: ""
    };
  }
  const len = draft.statblocks.length;
  const rawList = checkedIndices instanceof Set ? [...checkedIndices] : (Array.isArray(checkedIndices) ? checkedIndices : []);
  const selectedIndices = [...new Set(rawList.filter(i => Number.isInteger(i) && i >= 0 && i < len))].sort((a, b) => a - b);
  const statblocks = selectedIndices.map(i => draft.statblocks[i]);
  const sourceFilenames = selectedIndices.map(i => (Array.isArray(draft.sourceFilenames) && draft.sourceFilenames[i]) || draft.filename || "");
  const activePos = selectedIndices.indexOf(activeIdx);
  const activateIndex = activePos >= 0 ? activePos : 0;
  let totalWarnings = 0;
  for (const i of selectedIndices) {
    totalWarnings += Array.isArray(draft.warningsByIndex?.[i]) ? draft.warningsByIndex[i].length : 0;
  }
  let summaryNotice = "";
  let undoLabel = "";
  if (statblocks.length === 1) {
    summaryNotice = "Imported statblock: " + statblocks[0].name;
    undoLabel = "Import statblock: " + statblocks[0].name;
  } else if (statblocks.length > 1) {
    const activeName = statblocks[activateIndex]?.name || statblocks[0].name;
    const warnSuffix = totalWarnings > 0 ? ` · ${totalWarnings} ${totalWarnings === 1 ? "note" : "notes"}` : "";
    summaryNotice = `Imported ${statblocks.length} statblocks into saved slots (viewing ${activeName})${warnSuffix}`;
    undoLabel = `Import ${statblocks.length} statblocks`;
  }
  return {
    selectedIndices,
    statblocks,
    sourceFilenames,
    activateIndex,
    totalWarnings,
    summaryNotice,
    undoLabel
  };
}

function statblockToCharacter(statblock, opts = {}) {
  const sb = _sbNormalizeUnifiedRecord(statblock, statblock?.source || "Homebrew");
  if (!sb) throw new Error("Invalid statblock record.");

  const forcePowers = [];
  const techPowers = [];
  for (const blk of (sb.casting || [])) {
    const target = blk.kind === "tech" ? techPowers : forcePowers;
    for (const tier of (blk.powers || [])) {
      for (const pName of (tier.list || [])) {
        if (pName && !target.includes(pName)) target.push(pName);
      }
    }
  }

  const allPowers = [...new Set([...forcePowers, ...techPowers])];
  const componentHp = {};
  for (const comp of (sb.components || [])) {
    if (comp?.name && comp.hp?.average) {
      componentHp[comp.name] = comp.hp.average;
    }
  }

  const profile = {
    id: "sb-" + sb.id + "-" + (typeof newID === "function" ? newID() : Date.now()),
    name: sb.name,
    isStatblock: true,
    actorKind: "statblock",
    statblock: sb,
    className: "",
    species: "",
    background: "",
    classes: [],
    level: Math.max(1, Math.min(20, Math.round(sb.crNumeric || 1))),
    proficiency: sb.proficiencyBonus || 2,
    size: sb.size || "Medium",
    scores: { ...sb.scores },
    baseScores: { ...sb.scores },
    hpOverride: sb.hp.average,
    hpFormula: sb.hp.formula || "",
    training: {},
    baseTraining: {},
    explicitTraining: {},
    forcePowers,
    techPowers,
    customForcePowers: [],
    customTechPowers: [],
    customProficiencies: [],
    customLanguages: [...(sb.languages || [])],
    customFeatures: [],
    characteristics: { alignment: sb.alignment || "" },
    notes: sb.notes || "",
    source: sb.source || "Homebrew",
    filename: opts.filename || (sb.id + ".statblock")
  };

  const session = {
    hp: sb.hp.average,
    temp: 0,
    powers: allPowers,
    statblockState: {
      rechargeSpent: {},
      legendaryUsed: 0,
      limitedSpent: {},
      componentHp
    }
  };
  if (typeof applySharedSessionDefaults === "function") {
    applySharedSessionDefaults(session);
  }
  const character = { profile, session };
  return typeof normalizeLoadedCharacter === "function" ? normalizeLoadedCharacter(character) : character;
}

/* ── Lazy-Loaded Statblock Importer Modal UI ─────────────────────────────── */

let _sbImportDraft = null;
let _sbImportSelectedIdx = 0;
let _sbImportFilterQuery = "";
let _sbImportCheckedSet = new Set();

function buildStatblockImportEditHandoff(draft, selectedIdx = 0, opts = {}) {
  if (!draft || typeof draft !== "object" || !Array.isArray(draft.statblocks)) return null;
  const idx = Number.isInteger(selectedIdx) && selectedIdx >= 0 && selectedIdx < draft.statblocks.length ? selectedIdx : 0;
  const sb = draft.statblocks[idx];
  if (!sb || typeof sb !== "object") return null;
  const rawWarnings = Array.isArray(draft.warningsByIndex)
    ? (draft.warningsByIndex[idx] || [])
    : (draft.warnings || []);
  const parserWarnings = [];
  const seen = new Set();
  for (const w of (Array.isArray(rawWarnings) ? rawWarnings : [])) {
    const s = String(w || "").trim();
    if (!s) continue;
    const key = s.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    parserWarnings.push(s);
  }
  const handoff = {
    statblock: structuredClone(sb),
    mode: "import",
    parserWarnings,
    asNewSlot: typeof opts?.asNewSlot === "boolean" ? opts.asNewSlot : true,
    importFormatLabel: String(draft.formatLabel || "")
  };
  if (typeof opts?.onSave === "function") handoff.onSave = opts.onSave;
  if (typeof opts?.onCancel === "function") handoff.onCancel = opts.onCancel;
  if (typeof opts?.actionLabel === "string" && opts.actionLabel.trim()) handoff.actionLabel = opts.actionLabel;
  return handoff;
}

function _countStatblockStructuredEffects(sb) {
  if (!sb || typeof sb !== "object") return 0;
  let total = Array.isArray(sb.effects) ? sb.effects.length : 0;
  for (const arr of [sb.traits, sb.actions, sb.bonusActions, sb.reactions, sb.legendary?.actions, sb.lair?.actions]) {
    for (const entry of (arr || [])) {
      if (Array.isArray(entry?.effects)) total += entry.effects.length;
    }
  }
  for (const comp of (sb.components || [])) {
    if (Array.isArray(comp?.effects)) total += comp.effects.length;
    for (const arr of [comp?.traits, comp?.actions]) {
      for (const entry of (arr || [])) {
        if (Array.isArray(entry?.effects)) total += entry.effects.length;
      }
    }
  }
  return total;
}

function _isStatblockBatchMode() {
  return Boolean(_sbImportDraft && Array.isArray(_sbImportDraft.statblocks) && _sbImportDraft.statblocks.length > 1 && !_sbImportOnImport);
}

function _handoffStatblockImportToCreator(targetIdx) {
  const dlg = getElementById("statblockImportModal");
  if (!dlg || !_sbImportDraft || !_sbImportDraft.statblocks[targetIdx]) return;
  const customImport = _sbImportOnImport;
  const customCancel = _sbImportOnCancel;
  const customActionLabel = _sbImportActionLabel;
  const origTrigger = dlg._trigger || document.activeElement || null;
  _sbImportOnImport = null;
  _sbImportOnCancel = null;
  _sbImportActionLabel = "";
  const hasCurrent = Boolean(typeof app !== "undefined" && app.character);
  const newSlotEl = getElementById("sbImportNewSlot");
  const asNewSlot = !hasCurrent || !newSlotEl || newSlotEl.closest("#sbImportNewSlotWrap")?.hidden || Boolean(newSlotEl.checked);
  const handoff = buildStatblockImportEditHandoff(_sbImportDraft, targetIdx, {
    asNewSlot,
    onSave: customImport,
    onCancel: customCancel,
    actionLabel: customActionLabel
  });
  if (!handoff) return;
  dlg._skipTriggerFocus = true;
  dlg.close();
  if (typeof openStatblockCreatorShell === "function") {
    openStatblockCreatorShell(origTrigger, handoff);
  } else if (typeof openStatblockCreatorModal === "function") {
    openStatblockCreatorModal(origTrigger, handoff);
  }
}

function _captureStatblockImportFocus() {
  const dlg = getElementById("statblockImportModal");
  const active = document.activeElement;
  if (!dlg || !active || !dlg.contains(active)) return null;
  if (active.dataset?.sbImportIdx != null) return { kind: "pickBtn", idx: String(active.dataset.sbImportIdx) };
  if (active.dataset?.sbCheckIdx != null) return { kind: "rowCheck", idx: String(active.dataset.sbCheckIdx) };
  if (active.dataset?.sbEditIdx != null) return { kind: "rowEditBtn", idx: String(active.dataset.sbEditIdx) };
  if (active.id) return { kind: "id", id: active.id };
  return null;
}

function _restoreStatblockImportFocus(focusState) {
  if (!focusState) return;
  const dlg = getElementById("statblockImportModal");
  if (!dlg || !dlg.open) return;
  const tryFocus = el => (typeof focusVisibleElement === "function")
    ? focusVisibleElement(el)
    : Boolean(el && !el.disabled && el.offsetParent !== null && typeof el.focus === "function" && (el.focus({ preventScroll: true }), true));
  const esc = v => (typeof escapeCssAttrValue === "function") ? escapeCssAttrValue(v) : String(v);
  if (focusState.kind === "pickBtn") {
    if (tryFocus(dlg.querySelector(`.sbImportPickBtn[data-sb-import-idx="${esc(focusState.idx)}"]`)) || tryFocus(dlg.querySelector(".sbImportPickBtn"))) return;
  } else if (focusState.kind === "rowCheck") {
    if (tryFocus(dlg.querySelector(`.sbImportRowCheck[data-sb-check-idx="${esc(focusState.idx)}"]`)) || tryFocus(dlg.querySelector(".sbImportRowCheck"))) return;
  } else if (focusState.kind === "rowEditBtn") {
    if (tryFocus(dlg.querySelector(`.sbImportRowEditBtn[data-sb-edit-idx="${esc(focusState.idx)}"]`)) || tryFocus(dlg.querySelector(".sbImportRowEditBtn"))) return;
  } else if (focusState.kind === "id") {
    if (tryFocus(getElementById(focusState.id))) return;
    if (focusState.id === "sbImportSelectAllBtn" && tryFocus(getElementById("sbImportSelectNoneBtn"))) return;
    if (focusState.id === "sbImportSelectNoneBtn" && tryFocus(getElementById("sbImportSelectAllBtn"))) return;
  }
  tryFocus(getElementById("statblockImportTitle"));
}

function _ensureStatblockImportModal() {
  let dlg = getElementById("statblockImportModal");
  if (dlg) return dlg;
  dlg = document.createElement("dialog");
  dlg.id = "statblockImportModal";
  dlg.className = "sheetDialog modalCatalog statblockImportModal";
  dlg.setAttribute("aria-labelledby", "statblockImportTitle");
  dlg.innerHTML = `
    <header class="top dialogHeader">
      <h2 id="statblockImportTitle" tabindex="-1">Import statblock</h2>
      <button type="button" id="closeStatblockImport" class="dialogClose" aria-label="Close statblock importer">×</button>
    </header>
    <div class="dialogBody sbImportBody">
      <p class="muted sbImportLead">Paste or upload one or more statblocks in SW5e JSON (<code>monster.json</code> or unified statblock JSON), Markdown (<code>sw5e_statblocks.md</code>), or Fisto’s Codex text format.</p>
      <div class="row wrap sbImportToolbar">
        <button type="button" id="sbImportFileBtn">Choose file(s) (.json, .md, .txt)</button>
        <input type="file" id="sbImportFileInput" accept=".json,.md,.txt,application/json,text/markdown,text/plain" multiple hidden>
        <button type="button" id="sbImportClearBtn">Clear</button>
        <span id="sbImportFormatBadge" class="sbFormatBadge" hidden></span>
      </div>
      <p id="sbImportFileSummary" class="muted sbImportFileSummary" hidden></p>
      <label class="sbImportField">
        <span>Statblock text or JSON</span>
        <textarea id="sbImportTextarea" class="sbImportTextarea" rows="8" placeholder="Paste SW5e monster JSON, Markdown statblock (##### Name ...), or Fisto's Codex blockquote text here..."></textarea>
      </label>
      <p id="sbImportError" class="danger sbImportError" role="alert" hidden></p>
      <div id="sbImportWarnings" class="importWarning sbImportWarnings" role="status" hidden></div>
      <div id="sbImportMultiWrap" class="sbImportMultiWrap" hidden>
        <div class="sbImportMultiHeader">
          <span class="sbImportMultiTitle">Detected statblocks (<span id="sbImportMultiCount">0</span><span id="sbImportSelectedMeta"></span>)</span>
          <div id="sbImportBatchControls" class="sbImportBatchControls" hidden>
            <button type="button" id="sbImportSelectAllBtn" class="sbImportBatchBtn">Select all</button>
            <button type="button" id="sbImportSelectNoneBtn" class="sbImportBatchBtn">Select none</button>
          </div>
          <input type="search" id="sbImportMultiFilter" class="sbImportMultiFilter" placeholder="Filter statblocks by name or CR..." aria-label="Filter statblocks" hidden>
        </div>
        <div id="sbImportMultiList" class="sbImportMultiList" role="listbox" aria-label="Detected statblocks"></div>
      </div>
      <div id="sbImportPreview" class="sbImportPreview" hidden></div>
      <label id="sbImportNewSlotWrap" class="sbImportCheck" hidden>
        <input type="checkbox" id="sbImportNewSlot" checked>
        <span id="sbImportNewSlotLabel">Save as a new local slot</span>
      </label>
    </div>
    <footer class="row wrap dialogFooter restFooter sbImportFooter">
      <button type="button" id="cancelStatblockImport">Cancel</button>
      <button type="button" id="importAndEditStatblock" disabled>Import &amp; edit</button>
      <button type="button" id="confirmStatblockImport" class="restPrimary" disabled>Import statblock</button>
    </footer>
  `;
  document.body.append(dlg);

  if (typeof wireDialogDismissal === "function") {
    wireDialogDismissal(dlg, getElementById("closeStatblockImport"));
  }
  getElementById("cancelStatblockImport").addEventListener("click", () => dlg.close());
  dlg.addEventListener("close", () => {
    const onCancel = _sbImportOnCancel;
    _sbImportOnImport = null;
    _sbImportOnCancel = null;
    _sbImportActionLabel = "";
    const skip = Boolean(dlg._skipTriggerFocus);
    dlg._skipTriggerFocus = false;
    const trig = dlg._trigger;
    dlg._trigger = null;
    if (!skip && typeof onCancel === "function") { onCancel(); return; }
    if (!skip) {
      const emptyEl = getElementById("emptySheet");
      const fallback = (emptyEl && !emptyEl.hidden)
        ? (getElementById("emptyImportStatblockBtn") || getElementById("sheetMenuBtn"))
        : getElementById("sheetMenuBtn");
      if (typeof restoreDialogFocus === "function") {
        restoreDialogFocus(trig, fallback);
      } else if (trig && trig.isConnected && typeof trig.focus === "function") {
        trig.focus({ preventScroll: true });
      }
    }
  });

  const fileInput = getElementById("sbImportFileInput");
  const textarea = getElementById("sbImportTextarea");
  const multiFilter = getElementById("sbImportMultiFilter");

  getElementById("sbImportFileBtn").addEventListener("click", () => fileInput.click());
  getElementById("sbImportClearBtn").addEventListener("click", () => {
    textarea.value = "";
    _sbImportDraft = null;
    _sbImportSelectedIdx = 0;
    _sbImportFilterQuery = "";
    _sbImportCheckedSet = new Set();
    if (multiFilter) multiFilter.value = "";
    _renderStatblockImportPreview();
    textarea.focus();
  });

  fileInput.addEventListener("change", async ev => {
    const files = Array.from(ev.target.files || []);
    ev.target.value = "";
    if (!files.length) return;
    const errEl = getElementById("sbImportError");
    errEl.hidden = true;
    try {
      for (const f of files) {
        if (f.size > 10_000_000) throw new Error(`Choose statblock files under 10 MB (${f.name} is too large).`);
      }
      if (files.length === 1) {
        textarea.value = await files[0].text();
        _parseAndUpdateStatblockDraft(textarea.value, files[0].name);
      } else {
        const entries = await Promise.all(files.map(async f => ({ name: f.name, text: await f.text() })));
        const res = parseStatblockBatchFiles(entries);
        textarea.value = "";
        _sbImportDraft = { ...res, filename: res.loadedFiles[0] || "" };
        _sbImportSelectedIdx = 0;
        _sbImportFilterQuery = "";
        _sbImportCheckedSet = new Set(res.statblocks.map((_, i) => i));
        if (multiFilter) multiFilter.value = "";
        const partialErr = res.fileErrors?.length ? `Skipped ${res.fileErrors.length} file(s): ${res.fileErrors.join(" · ")}` : "";
        _renderStatblockImportPreview(partialErr);
      }
    } catch (e) {
      _sbImportDraft = null;
      _sbImportCheckedSet = new Set();
      _renderStatblockImportPreview(e.message || "Could not read statblock file.");
    }
  });

  textarea.addEventListener("input", () => {
    const val = textarea.value.trim();
    if (!val) {
      _sbImportDraft = null;
      _sbImportCheckedSet = new Set();
      _renderStatblockImportPreview();
      return;
    }
    _parseAndUpdateStatblockDraft(val, "");
  });

  if (multiFilter) {
    multiFilter.addEventListener("input", () => {
      _sbImportFilterQuery = multiFilter.value.trim().toLowerCase();
      _renderStatblockImportMultiList();
    });
  }

  if (typeof wireRovingKeyNav === "function") {
    wireRovingKeyNav(getElementById("sbImportMultiList"), {
      itemSelector: ".sbImportPickBtn",
      orientation: "vertical",
      wrap: false,
      isActiveTarget: el => Boolean(el?.classList?.contains("sbImportPickBtn"))
    });
  }

  getElementById("sbImportSelectAllBtn")?.addEventListener("click", () => {
    if (!_sbImportDraft?.statblocks?.length) return;
    const focusState = _captureStatblockImportFocus();
    _sbImportCheckedSet = new Set(_sbImportDraft.statblocks.map((_, i) => i));
    _renderStatblockImportMultiList();
    _updateStatblockImportActionBar();
    _restoreStatblockImportFocus(focusState);
  });

  getElementById("sbImportSelectNoneBtn")?.addEventListener("click", () => {
    const focusState = _captureStatblockImportFocus();
    _sbImportCheckedSet = new Set();
    _renderStatblockImportMultiList();
    _updateStatblockImportActionBar();
    _restoreStatblockImportFocus(focusState);
  });

  getElementById("importAndEditStatblock").addEventListener("click", () => {
    _handoffStatblockImportToCreator(_sbImportSelectedIdx);
  });

  getElementById("confirmStatblockImport").addEventListener("click", () => {
    if (!_sbImportDraft || !_sbImportDraft.statblocks.length) return;
    const customImport = _sbImportOnImport;
    _sbImportOnImport = null;
    _sbImportOnCancel = null;
    _sbImportActionLabel = "";

    if (typeof customImport === "function") {
      const sb = _sbImportDraft.statblocks[_sbImportSelectedIdx] || _sbImportDraft.statblocks[0];
      if (!sb) return;
      dlg._skipTriggerFocus = true;
      dlg.close();
      customImport(structuredClone(sb));
      return;
    }

    const list = _sbImportDraft.statblocks;
    const hasCurrent = Boolean(typeof app !== "undefined" && app.character);

    if (list.length > 1) {
      const selection = buildStatblockBatchSelection(_sbImportDraft, _sbImportCheckedSet, _sbImportSelectedIdx);
      if (!selection.statblocks.length) return;
      const singleReplace = selection.statblocks.length === 1 && hasCurrent && !getElementById("sbImportNewSlot")?.checked;
      const charObjs = selection.statblocks.map((sb, i) => statblockToCharacter(sb, { filename: selection.sourceFilenames[i] || "" }));
      dlg._skipTriggerFocus = true;
      dlg.close();

      const finishBatchLoad = () => {
        if (singleReplace && typeof transact === "function") {
          transact("Loaded statblock: " + selection.statblocks[0].name, () => charObjs[0]);
        } else if (typeof createCharacterSlotsBatch === "function") {
          createCharacterSlotsBatch(charObjs, {
            activate: true,
            activateIndex: selection.activateIndex,
            notice: selection.summaryNotice,
            undoLabel: selection.undoLabel
          });
        } else if (typeof createCharacterSlot === "function") {
          for (let i = 0; i < charObjs.length; i++) {
            createCharacterSlot(charObjs[i], {
              activate: i === selection.activateIndex,
              notice: i === selection.activateIndex ? selection.summaryNotice : undefined,
              render: i === charObjs.length - 1
            });
          }
        }
        getElementById("characterName")?.focus();
      };

      if (typeof renderStatblockSheet !== "function" && typeof loadLazyScript === "function") {
        loadLazyScript("application/statblock-sheet.js").then(finishBatchLoad, finishBatchLoad);
      } else {
        finishBatchLoad();
      }
      return;
    }

    const sb = list[_sbImportSelectedIdx] || list[0];
    if (!sb) return;
    const asNewSlot = !hasCurrent || Boolean(getElementById("sbImportNewSlot")?.checked);
    const charObj = statblockToCharacter(sb, { filename: _sbImportDraft.filename || "" });
    dlg._skipTriggerFocus = true;
    dlg.close();

    const finishLoad = () => {
      if (asNewSlot && typeof createCharacterSlotsBatch === "function") {
        createCharacterSlotsBatch([charObj], {
          activate: true,
          activateIndex: 0,
          notice: "Imported statblock: " + sb.name,
          undoLabel: "Import statblock: " + sb.name
        });
      } else if (asNewSlot && typeof createCharacterSlot === "function") {
        createCharacterSlot(charObj, { activate: true, notice: "Imported statblock: " + sb.name });
      } else if (typeof transact === "function") {
        transact("Loaded statblock: " + sb.name, () => charObj);
      }
      getElementById("characterName")?.focus();
    };

    if (typeof renderStatblockSheet !== "function" && typeof loadLazyScript === "function") {
      loadLazyScript("application/statblock-sheet.js").then(finishLoad, finishLoad);
    } else {
      finishLoad();
    }
  });

  return dlg;
}

function _parseAndUpdateStatblockDraft(rawText, filename = "") {
  try {
    const res = parseStatblockInput(rawText);
    _sbImportDraft = { ...res, filename };
    _sbImportSelectedIdx = 0;
    _sbImportFilterQuery = "";
    _sbImportCheckedSet = new Set(res.statblocks.map((_, i) => i));
    const mf = getElementById("sbImportMultiFilter");
    if (mf) mf.value = "";
    _renderStatblockImportPreview();
  } catch (err) {
    _sbImportDraft = null;
    _sbImportCheckedSet = new Set();
    _renderStatblockImportPreview(err.message || "Could not parse statblock.");
  }
}

function _updateStatblockImportActionBar() {
  const confirmBtn = getElementById("confirmStatblockImport");
  const editBtn = getElementById("importAndEditStatblock");
  const selectedMeta = getElementById("sbImportSelectedMeta");
  const batchControls = getElementById("sbImportBatchControls");
  const selectAllBtn = getElementById("sbImportSelectAllBtn");
  const selectNoneBtn = getElementById("sbImportSelectNoneBtn");
  const newSlotWrap = getElementById("sbImportNewSlotWrap");
  const newSlotLbl = getElementById("sbImportNewSlotLabel");

  if (!_sbImportDraft || !_sbImportDraft.statblocks?.length) {
    if (confirmBtn) {
      confirmBtn.disabled = true;
      confirmBtn.textContent = _sbImportActionLabel || "Import statblock";
      confirmBtn.title = "Paste or upload a valid statblock to import";
    }
    if (editBtn) {
      editBtn.disabled = true;
      editBtn.title = "Paste or upload a valid statblock to import and edit";
    }
    if (batchControls) batchControls.hidden = true;
    if (selectedMeta) selectedMeta.textContent = "";
    if (newSlotWrap) newSlotWrap.hidden = true;
    return;
  }

  const list = _sbImportDraft.statblocks;
  const batchMode = _isStatblockBatchMode();
  const hasCurrent = Boolean(typeof app !== "undefined" && app.character);

  if (editBtn) {
    editBtn.disabled = false;
    editBtn.removeAttribute("title");
  }

  if (batchMode) {
    const count = _sbImportCheckedSet.size;
    if (batchControls) batchControls.hidden = false;
    if (selectedMeta) selectedMeta.textContent = ` · ${count} selected`;
    if (selectAllBtn) {
      selectAllBtn.disabled = count === list.length;
      if (selectAllBtn.disabled) selectAllBtn.title = "All statblocks are already selected";
      else selectAllBtn.removeAttribute("title");
    }
    if (selectNoneBtn) {
      selectNoneBtn.disabled = count === 0;
      if (selectNoneBtn.disabled) selectNoneBtn.title = "No statblocks are currently selected";
      else selectNoneBtn.removeAttribute("title");
    }
    if (confirmBtn) {
      confirmBtn.textContent = `Import selected (${count})`;
      confirmBtn.disabled = count === 0;
      if (count === 0) confirmBtn.title = "Select at least one statblock to import";
      else confirmBtn.removeAttribute("title");
    }
    if (newSlotWrap) {
      if (count === 1 && hasCurrent) {
        newSlotWrap.hidden = false;
        if (newSlotLbl) newSlotLbl.textContent = "Save as a new local slot (keep " + (app.character.profile?.name || "current sheet") + ")";
      } else {
        newSlotWrap.hidden = true;
      }
    }
  } else {
    if (batchControls) batchControls.hidden = true;
    if (selectedMeta) selectedMeta.textContent = "";
    if (confirmBtn) {
      confirmBtn.textContent = _sbImportActionLabel || "Import statblock";
      confirmBtn.disabled = false;
      confirmBtn.removeAttribute("title");
    }
    if (newSlotWrap) {
      if (hasCurrent && !_sbImportOnImport) {
        newSlotWrap.hidden = false;
        if (newSlotLbl) newSlotLbl.textContent = "Save as a new local slot (keep " + (app.character.profile?.name || "current sheet") + ")";
      } else {
        newSlotWrap.hidden = true;
      }
    }
  }
}

function _renderStatblockImportMultiList() {
  const multiList = getElementById("sbImportMultiList");
  const multiFilter = getElementById("sbImportMultiFilter");
  if (!multiList || !_sbImportDraft) return;
  const list = _sbImportDraft.statblocks || [];
  const batchMode = _isStatblockBatchMode();
  if (multiFilter) multiFilter.hidden = list.length <= 3;

  const q = _sbImportFilterQuery;
  const indexed = list.map((s, idx) => ({ s, idx })).filter(({ s, idx }) => {
    if (!q) return true;
    const srcFile = String(_sbImportDraft.sourceFilenames?.[idx] || "").toLowerCase();
    return s.name.toLowerCase().includes(q)
      || ("cr " + String(s.cr).toLowerCase()).includes(q)
      || String(s.encounterForm || "").toLowerCase().includes(q)
      || (srcFile && srcFile.includes(q));
  });

  const prevScrollTop = multiList.scrollTop;
  multiList.replaceChildren();
  const limit = 80;
  const slice = indexed.slice(0, limit);
  if (!slice.length) {
    const empty = appendText(multiList, "p", "No statblocks match your filter.");
    empty.className = "muted sbImportMultiEmpty";
    return;
  }
  const hasMultipleFiles = Array.isArray(_sbImportDraft.loadedFiles) && _sbImportDraft.loadedFiles.length > 1;
  for (const { s, idx } of slice) {
    const isSel = idx === _sbImportSelectedIdx;
    const isChecked = _sbImportCheckedSet.has(idx);
    const row = document.createElement("div");
    row.className = "sbImportPickRow" + (isSel ? " is-previewing" : "") + (batchMode && !isChecked ? " is-unchecked" : "");

    if (batchMode) {
      const checkLabel = document.createElement("label");
      checkLabel.className = "sbImportRowCheckWrap";
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.className = "sbImportRowCheck";
      cb.checked = isChecked;
      cb.dataset.sbCheckIdx = String(idx);
      cb.setAttribute("aria-label", `Select ${s.name} for batch import`);
      cb.addEventListener("change", () => {
        if (cb.checked) _sbImportCheckedSet.add(idx);
        else _sbImportCheckedSet.delete(idx);
        row.classList.toggle("is-unchecked", !cb.checked);
        _updateStatblockImportActionBar();
      });
      checkLabel.append(cb);
      row.append(checkLabel);
    }

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sbImportPickBtn" + (isSel ? " is-selected" : "");
    btn.setAttribute("role", "option");
    btn.setAttribute("aria-selected", isSel ? "true" : "false");
    btn.dataset.sbImportIdx = String(idx);
    const titleSpan = document.createElement("span");
    titleSpan.className = "sbImportPickName";
    titleSpan.textContent = s.name;
    const metaWrap = document.createElement("span");
    metaWrap.className = "sbImportPickMetaWrap";
    const metaSpan = document.createElement("span");
    metaSpan.className = "sbImportPickMeta";
    const fileSuffix = hasMultipleFiles && _sbImportDraft.sourceFilenames?.[idx] ? ` · ${_sbImportDraft.sourceFilenames[idx]}` : "";
    metaSpan.textContent = `CR ${s.cr} · ${s.encounterForm || "Statblock"}${fileSuffix}`;
    metaWrap.append(metaSpan);
    const itemWarns = _sbImportDraft.warningsByIndex?.[idx] || [];
    if (itemWarns.length) {
      const warnPill = document.createElement("span");
      warnPill.className = "sbImportPickWarn";
      warnPill.textContent = `${itemWarns.length} ${itemWarns.length === 1 ? "note" : "notes"}`;
      metaWrap.append(warnPill);
    }
    btn.append(titleSpan, metaWrap);
    btn.addEventListener("click", () => {
      const focusState = _captureStatblockImportFocus();
      _sbImportSelectedIdx = idx;
      _renderStatblockImportPreview();
      _restoreStatblockImportFocus(focusState);
    });
    row.append(btn);

    const rowEditBtn = document.createElement("button");
    rowEditBtn.type = "button";
    rowEditBtn.className = "sbImportRowEditBtn";
    rowEditBtn.dataset.sbEditIdx = String(idx);
    rowEditBtn.setAttribute("aria-label", `Import and edit ${s.name}`);
    rowEditBtn.textContent = "Import & edit";
    rowEditBtn.addEventListener("click", () => {
      _sbImportSelectedIdx = idx;
      _handoffStatblockImportToCreator(idx);
    });
    row.append(rowEditBtn);

    multiList.append(row);
  }
  if (indexed.length > limit) {
    const more = appendText(multiList, "p", `Showing first ${limit} of ${indexed.length} matches. Narrow your search above.`);
    more.className = "muted sbImportMultiEmpty";
  }
  if (prevScrollTop > 0) multiList.scrollTop = prevScrollTop;
}

function _renderStatblockImportPreview(errorMsg = "") {
  const errEl = getElementById("sbImportError");
  const warnEl = getElementById("sbImportWarnings");
  const badge = getElementById("sbImportFormatBadge");
  const fileSummary = getElementById("sbImportFileSummary");
  const multiWrap = getElementById("sbImportMultiWrap");
  const multiCount = getElementById("sbImportMultiCount");
  const preview = getElementById("sbImportPreview");

  if (errorMsg) {
    errEl.textContent = errorMsg;
    errEl.hidden = false;
  } else {
    errEl.hidden = true;
    errEl.textContent = "";
  }

  if (!_sbImportDraft || !_sbImportDraft.statblocks.length) {
    badge.hidden = true;
    if (fileSummary) { fileSummary.hidden = true; fileSummary.textContent = ""; }
    if (warnEl) { warnEl.hidden = true; warnEl.replaceChildren(); }
    multiWrap.hidden = true;
    preview.hidden = true;
    preview.replaceChildren();
    _updateStatblockImportActionBar();
    return;
  }

  badge.textContent = _sbImportDraft.formatLabel;
  badge.hidden = false;

  if (fileSummary) {
    if (Array.isArray(_sbImportDraft.loadedFiles) && _sbImportDraft.loadedFiles.length > 1) {
      fileSummary.textContent = `Loaded ${_sbImportDraft.loadedFiles.length} files: ${_sbImportDraft.loadedFiles.join(", ")}`;
      fileSummary.hidden = false;
    } else {
      fileSummary.hidden = true;
      fileSummary.textContent = "";
    }
  }

  if (warnEl) {
    const warns = Array.isArray(_sbImportDraft.warningsByIndex)
      ? (_sbImportDraft.warningsByIndex[_sbImportSelectedIdx] || [])
      : (_sbImportDraft.warnings || []);
    if (warns.length) {
      warnEl.hidden = false;
      warnEl.replaceChildren();
      const head = appendText(warnEl, "strong", `Import notes (${warns.length}): `);
      head.className = "sbWarnHead";
      appendText(warnEl, "span", warns.slice(0, 3).join(" · ") + (warns.length > 3 ? ` (+${warns.length - 3} more)` : ""));
    } else {
      warnEl.hidden = true;
      warnEl.replaceChildren();
    }
  }

  const list = _sbImportDraft.statblocks;
  if (list.length > 1) {
    multiWrap.hidden = false;
    multiCount.textContent = String(list.length);
    _renderStatblockImportMultiList();
  } else {
    multiWrap.hidden = true;
  }

  _updateStatblockImportActionBar();

  const sb = list[_sbImportSelectedIdx] || list[0];
  preview.hidden = false;
  preview.replaceChildren();

  const head = appendText(preview, "div", "");
  head.className = "sbPreviewHead";
  appendText(head, "strong", sb.name);
  const subParts = [
    sb.size + " " + sb.creatureType + (sb.subtype ? " (" + sb.subtype + ")" : ""),
    sb.alignment
  ].filter(Boolean);
  appendText(head, "span", subParts.join(", ")).className = "muted";

  const dl = appendText(preview, "dl", "");
  dl.className = "infoFacts";
  const taxPath = Array.isArray(sb.taxonomyPath) && sb.taxonomyPath.length
    ? sb.taxonomyPath.join(" › ")
    : [sb.encounterForm, sb.functionalFamily, sb.subFamily].filter(Boolean).join(" › ");
  const facts = [
    ["Challenge", `CR ${sb.cr} (${(sb.xp || 0).toLocaleString()} XP) · Prof +${sb.proficiencyBonus || 2}`],
    ["Armor Class", sb.ac.value + (sb.ac.source ? " (" + sb.ac.source + ")" : "")],
    ["Hit Points", sb.hp.average + (sb.hp.formula ? " (" + sb.hp.formula + ")" : "")],
    ["Speed", sb.speed?.raw || "30 ft."],
    ["Taxonomy", taxPath || sb.encounterForm || "Statblock"],
    ["Source", sb.source || "Homebrew"]
  ];
  const featureCounts = [];
  if (sb.traits?.length) featureCounts.push(sb.traits.length + " trait" + (sb.traits.length === 1 ? "" : "s"));
  if (sb.actions?.length) featureCounts.push(sb.actions.length + " action" + (sb.actions.length === 1 ? "" : "s"));
  const rechCount = (sb.actions || []).filter(a => a.rechargeMin).length;
  if (rechCount) featureCounts.push(rechCount + " recharge");
  if (sb.bonusActions?.length) featureCounts.push(sb.bonusActions.length + " bonus");
  if (sb.reactions?.length) featureCounts.push(sb.reactions.length + " reaction" + (sb.reactions.length === 1 ? "" : "s"));
  if (sb.legendary?.actions?.length) featureCounts.push(sb.legendary.actions.length + " legendary");
  if (sb.lair?.actions?.length) featureCounts.push(sb.lair.actions.length + " lair");
  const effectCount = _countStatblockStructuredEffects(sb);
  if (effectCount) featureCounts.push(effectCount + " structured effect" + (effectCount === 1 ? "" : "s"));
  if (sb.casting?.length) {
    const cSum = sb.casting.map(c => {
      const pCount = (c.powers || []).reduce((acc, t) => acc + (t.list?.length || 0), 0);
      return (c.innate ? "Innate " : "") + (c.kind === "tech" ? "Tech" : "Force") + (c.saveDC ? " DC " + c.saveDC : "") + (pCount ? ` (${pCount} powers)` : "");
    }).join(" · ");
    facts.push(["Casting", cSum]);
  }
  if (sb.components?.length) featureCounts.push(sb.components.length + " vehicle component" + (sb.components.length === 1 ? "" : "s"));
  if (featureCounts.length) facts.push(["Features", featureCounts.join(" · ")]);

  for (const [k, v] of facts) {
    const row = appendText(dl, "div", "");
    if (String(v).length > 34) row.className = "is-wide";
    appendText(row, "dt", k);
    appendText(row, "dd", v);
  }
}

let _sbImportOnImport = null;
let _sbImportOnCancel = null;
let _sbImportActionLabel = "";

function openStatblockImportModal(trigger = null, opts = {}) {
  const dlg = _ensureStatblockImportModal();
  dlg._trigger = trigger || document.activeElement || null;
  _sbImportOnImport = typeof opts?.onImport === "function" ? opts.onImport : null;
  _sbImportOnCancel = typeof opts?.onCancel === "function" ? opts.onCancel : null;
  _sbImportActionLabel = typeof opts?.actionLabel === "string" ? opts.actionLabel : "";
  _sbImportDraft = null;
  _sbImportSelectedIdx = 0;
  _sbImportFilterQuery = "";
  _sbImportCheckedSet = new Set();
  const ta = getElementById("sbImportTextarea");
  if (ta) ta.value = "";
  const mf = getElementById("sbImportMultiFilter");
  if (mf) mf.value = "";
  _renderStatblockImportPreview();
  if (!dlg.open) dlg.showModal();
  getElementById("statblockImportTitle")?.focus();
}
