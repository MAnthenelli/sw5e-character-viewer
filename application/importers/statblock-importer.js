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
  const perLong = combined.match(/(?:(\d+)\s*\/\s*|\b(once|\d+)\s+per\s+)long\s+rest\b/i);
  if (perLong) {
    out.cadence = "oncePerLongRest";
    const raw = perLong[1] || perLong[2] || "1";
    out.uses = /^once$/i.test(raw) ? 1 : parseInt(raw, 10);
    return out;
  }
  const perShort = combined.match(/(?:(\d+)\s*\/\s*|\b(once|\d+)\s+per\s+)(?:short(?:\s+or\s+long)?\s+rest|rest|encounter)\b/i);
  if (perShort) {
    out.cadence = "oncePerShortRest";
    const raw = perShort[1] || perShort[2] || "1";
    out.uses = /^once$/i.test(raw) ? 1 : parseInt(raw, 10);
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
    const fullHitClause = hitClauseM[1];
    let primaryClause = fullHitClause;
    // Extract versatile 2H or half-HP swarm alternate damage before cutting primaryClause
    const versatile2HM = fullHitClause.match(/\bor\s+(\d+)\s*\(([^)]+)\)\s*([a-z]+)?\s*damage\s+if\s+(?:used|wielded)\s+(?:with|in)\s+two\s+hands\b/i);
    const halfHpModeM = !versatile2HM
      ? fullHitClause.match(/\bor\s+(\d+)\s*\(([^)]+)\)\s*([a-z]+)?\s*damage\s+if\s+the\s+(?:swarm|creature|unit|mob|formation|uprising)\s+has\s+half\s+(?:of\s+)?its\s+hit\s+points\s+or\s+fewer\b/i)
      : null;

    // Cut before save-gated, versatile-2H, half-HP, or start-of-turn secondary damage clauses
    const stopIdx = primaryClause.search(/\b(?:or\s+\d+\s*\([^)]+\)\s*[a-z]*\s*damage\s+if\s+(?:(?:used|wielded)\s+(?:with|in)\s+two\s+hands|the\s+(?:swarm|creature|unit|mob|formation|uprising)\s+has\s+half)|if\s+the\s+target|on\s+a\s+failed\s+save|must\s+(?:make|succeed\s+on)\s+a\s+DC|and\s+(?:each|the)\s+(?:creature|target)\s+(?:within|must)|at\s+the\s+start\s+of\s+each|while\s+grappled|while\s+swallowed|on\s+the\s+first\s+successful)\b/i);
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
    if (hits.length) {
      atk.hits = hits;
      if (versatile2HM) {
        const twoHandHit = {
          average: parseInt(versatile2HM[1], 10),
          formula: _sbClean(versatile2HM[2]).replace(/\s*([+-])\s*/g, " $1 "),
          damageType: _sbNormalizeDamageType(versatile2HM[3]) || hits[0].damageType
        };
        const versatileHits = [twoHandHit, ...hits.slice(1).map(h => ({ ...h }))];
        atk.versatileHits = versatileHits;
        atk.modes = [
          { id: "one-handed", label: "One-Handed", hits: hits.map(h => ({ ...h })) },
          { id: "two-handed", label: "Two-Handed", hits: versatileHits.map(h => ({ ...h })), note: "Used with two hands." }
        ];
      } else if (halfHpModeM) {
        const halfHit = {
          average: parseInt(halfHpModeM[1], 10),
          formula: _sbClean(halfHpModeM[2]).replace(/\s*([+-])\s*/g, " $1 "),
          damageType: _sbNormalizeDamageType(halfHpModeM[3]) || hits[0].damageType
        };
        const halfHits = [halfHit, ...hits.slice(1).map(h => ({ ...h }))];
        atk.modes = [
          { id: "full", label: "Full Strength (> Half HP)", hits: hits.map(h => ({ ...h })) },
          { id: "halfHp", label: "Half Strength (≤ Half HP)", hits: halfHits.map(h => ({ ...h })), note: "When at half HP or fewer." }
        ];
      }
    }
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

const SB_KNOWN_DAMAGE_TYPES = new Set([
  "acid", "cold", "energy", "fire", "force", "ion",
  "kinetic", "lightning", "necrotic", "poison", "psychic", "sonic", "true"
]);

function _sbExtractReactionAcBonus(text) {
  const flatM = text.match(/(?:\+(\d+)\s+(?:bonus\s+)?(?:to\s+)?(?:its\s+|his\s+|her\s+|their\s+)?AC\b|\badds?\s+(\d+)\s+to\s+(?:its\s+|his\s+|her\s+|their\s+)?AC\b|\bgains?\s+\+(\d+)\s+(?:to\s+)?AC\b)/i);
  if (flatM) {
    const val = parseInt(flatM[1] || flatM[2] || flatM[3], 10);
    if (Number.isFinite(val) && val > 0) return val;
  }
  const diceM = text.match(/\badds?\s+(\d*d\d+(?:\s*[+-]\s*\d+)?)\s+to\s+(?:its\s+|his\s+|her\s+|their\s+)?AC\b/i);
  if (diceM) return _sbClean(diceM[1]);
  return undefined;
}

function _sbExtractTriggerScope(text) {
  const lead = String(text || "").slice(0, 150);
  if (/\bmelee\s+weapon\s+attack\b/i.test(lead)) return "meleeWeapon";
  if (/\branged\s+weapon\s+attack\b/i.test(lead)) return "rangedWeapon";
  if (/\bmelee\s+attack\b/i.test(lead)) return "melee";
  if (/\branged\s+attack\b/i.test(lead)) return "ranged";
  if (/\bweapon\s+attack\b/i.test(lead)) return "weapon";
  return "";
}

const SB_CANONICAL_TARGET_SCOPES = new Set(["self", "allies", "selfOrAllies", "selfAndAllies", "hostile", "any", "none"]);

function _sbCanonicalTargetScope(rawScope, fallback = "hostile") {
  const s = String(rawScope || "").trim();
  if (SB_CANONICAL_TARGET_SCOPES.has(s)) return s;
  const low = s.toLowerCase();
  if (low === "selfandallies" || low === "self_and_allies" || low === "self+allies") return "selfAndAllies";
  if (low === "selforallies" || low === "self_or_allies") return "selfOrAllies";
  if (low === "area") return "any";
  if (low === "target" || low === "enemies" || low === "enemy") return "hostile";
  if (low === "ally") return "allies";
  return fallback;
}

function _sbCapitalizeCondition(cond) {
  const c = String(cond || "").trim().toLowerCase();
  if (!c) return "";
  return c.charAt(0).toUpperCase() + c.slice(1);
}

function _sbParseDiceStruct(rawFormula, damageType, kind = "damage", doublesOnCrit = false) {
  const f = _sbClean(rawFormula || "").replace(/\s*([+-])\s*/g, " $1 ");
  const dt = kind === "healing" ? "healing" : (kind === "tempHP" ? "tempHP" : (_sbNormalizeDamageType(damageType) || "kinetic"));
  if (!f) return null;
  const simpleDice = f.match(/^(\d+)d(\d+)(?:\s*([+-])\s*(\d+))?$/i);
  if (simpleDice) {
    const out = {
      diceCount: parseInt(simpleDice[1], 10),
      dieSize: parseInt(simpleDice[2], 10),
      damageType: dt,
      kind,
      doublesOnCrit: Boolean(doublesOnCrit)
    };
    if (simpleDice[3] && simpleDice[4]) {
      const flatVal = parseInt(simpleDice[4], 10) * (simpleDice[3] === "-" ? -1 : 1);
      if (flatVal !== 0) out.flat = flatVal;
    }
    return out;
  }
  const flatOnly = f.match(/^(\d+)$/);
  if (flatOnly) {
    return {
      flat: parseInt(flatOnly[1], 10),
      damageType: dt,
      kind,
      doublesOnCrit: Boolean(doublesOnCrit)
    };
  }
  return {
    formula: f,
    damageType: dt,
    kind,
    doublesOnCrit: Boolean(doublesOnCrit)
  };
}

function _sbParseAoe(text) {
  const txt = String(text || "");
  if (!txt) return null;
  const excludesSelf = /\b(?:each\s+other\s+creature|of\s+(?:its|his|her|their|[A-Z][a-z]+['’]s)\s+choice|cone|line)\b/i.test(txt);
  const lineM = txt.match(/\b(\d+)[- ]?(?:foot|ft\.?)\s*(?:long|by|x|×)\s*(?:and\s+)?(\d+)[- ]?(?:foot|ft\.?)\s*wide\s+line\b/i) ||
    txt.match(/\bline\s+(?:that\s+is\s+)?(\d+)\s*(?:feet|ft\.?)\s+long\s+and\s+(\d+)\s*(?:feet|ft\.?)\s+wide\b/i);
  if (lineM) {
    return {
      shape: "line",
      size: parseInt(lineM[1], 10),
      width: parseInt(lineM[2], 10),
      origin: "self",
      excludesSelf: true
    };
  }
  const radShapeM = txt.match(/\b(\d+)[- ]?(?:foot|ft\.?)[- ]radius\s+(sphere|cylinder)\b/i);
  if (radShapeM) {
    const origin = /\bcentered\s+on\s+(?:that|a|the)\s+point\b|\bpoint\s+(?:it|he|she|they|[A-Z][a-z]+)\s+can\s+see\b/i.test(txt)
      ? "point"
      : (/\bcentered\s+on\s+the\s+target\b/i.test(txt) ? "target" : "self");
    return {
      shape: radShapeM[2].toLowerCase(),
      size: parseInt(radShapeM[1], 10),
      origin,
      ...(origin === "self" && excludesSelf ? { excludesSelf: true } : {})
    };
  }
  const shapeM = txt.match(/\b(\d+)[- ]?(?:foot|ft\.?)[- ](cone|cube|line|sphere|radius|cylinder|square)\b/i);
  if (shapeM) {
    const shape = shapeM[2].toLowerCase();
    const origin = (shape === "cone" || shape === "line")
      ? "self"
      : (/\b(?:that|a|the)\s+point\b|\bpoint\s+(?:it|he|she|they|[A-Z][a-z]+)\s+can\s+see\b/i.test(txt)
        ? "point"
        : (/\b(?:of|around)\s+the\s+target\b/i.test(txt) ? "target" : "self"));
    return {
      shape,
      size: parseInt(shapeM[1], 10),
      origin,
      ...(origin === "self" && (excludesSelf || shape === "cone" || shape === "line") ? { excludesSelf: true } : {})
    };
  }
  const eachWithinM = txt.match(/\beach\s+(?:other\s+)?(?:creature|enemy|hostile\s+creature|friendly\s+creature|ally)(?:\s+of\s+[^.,;]{1,35})?\s+within\s+(\d+)\s*(?:feet|ft\.?)\b/i);
  if (eachWithinM) {
    return {
      shape: "radius",
      size: parseInt(eachWithinM[1], 10),
      origin: "self",
      excludesSelf: true
    };
  }
  return null;
}

function _sbParseSave(text) {
  const txt = String(text || "");
  const m = txt.match(/\bDC\s+(\d+)\s+(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)\s+saving\s+throw\b/i);
  if (!m) return null;
  const ability = SB_ABILITY_MAP[m[2].toLowerCase()];
  const dc = parseInt(m[1], 10);
  let saveEffect = "none";
  if (/\b(?:half\s+as\s+much|takes?\s+half\s+(?:damage|the\s+damage)|half\s+damage\s+on\s+a\s+success)\b/i.test(txt)) {
    saveEffect = "half";
  } else if (/\bon\s+a\s+success(?:ful\s+save)?,\s+(?:it|the\s+target|a\s+creature)\s+(?!takes?\s+no|suffers?\s+no|is\s+not|isn['’]t)/i.test(txt)) {
    saveEffect = "custom";
  }
  return { ability, dc, saveEffect };
}

function _sbNormalizeContestedCheck(rawCc) {
  if (!rawCc || typeof rawCc !== "object") return null;
  const cleanStr = v => { const s = _sbClean(v ?? ""); return s || null; };
  const normSkill = v => {
    const s = cleanStr(v);
    if (!s) return null;
    return SB_SKILL_MAP[s.toLowerCase()] || s;
  };
  const normAbility = v => {
    const s = cleanStr(v);
    if (!s) return null;
    return SB_ABILITY_MAP[s.toLowerCase()] || s;
  };
  const cleanSkillList = arr => {
    if (!Array.isArray(arr)) return null;
    const out = [], seen = new Set();
    for (const item of arr) {
      const sk = normSkill(item);
      if (!sk || seen.has(sk.toLowerCase())) continue;
      seen.add(sk.toLowerCase());
      out.push(sk);
    }
    return out.length ? out : null;
  };
  const actorSkill = normSkill(rawCc.actorSkill);
  const actorSkillChoices = cleanSkillList(rawCc.actorSkillChoices);
  const actorAbility = normAbility(rawCc.actorAbility);
  const opponentSkills = cleanSkillList(rawCc.opponentSkills);
  const opponentAbility = normAbility(rawCc.opponentAbility);
  if (!actorSkill && !actorSkillChoices && !actorAbility && !opponentSkills && !opponentAbility) return null;
  const out = {};
  if (actorSkill) out.actorSkill = actorSkill;
  if (actorSkillChoices) out.actorSkillChoices = actorSkillChoices;
  if (actorAbility) out.actorAbility = actorAbility;
  if (opponentSkills) out.opponentSkills = opponentSkills;
  if (opponentAbility) out.opponentAbility = opponentAbility;
  const oppAdv = cleanStr(rawCc.opponentAdvantageCondition);
  if (oppAdv) out.opponentAdvantageCondition = oppAdv;
  if (rawCc.onFailEffect && typeof rawCc.onFailEffect === "object") {
    const feName = cleanStr(rawCc.onFailEffect.name);
    const feNote = cleanStr(rawCc.onFailEffect.note);
    if (feName || feNote) {
      out.onFailEffect = {
        ...(feName ? { name: feName } : {}),
        ...(feNote ? { note: feNote } : {}),
        ...(rawCc.onFailEffect.durationSpec ? { durationSpec: structuredClone(rawCc.onFailEffect.durationSpec) } : {})
      };
    }
  } else {
    const feStr = cleanStr(rawCc.onFailEffect);
    if (feStr) out.onFailEffect = feStr;
  }
  const failCond = cleanStr(rawCc.onFailCondition);
  if (failCond) out.onFailCondition = failCond;
  const failEnd = cleanStr(rawCc.onFailEndEffect);
  if (failEnd) out.onFailEndEffect = failEnd;
  const cdNote = cleanStr(rawCc.cooldownNote);
  if (cdNote) out.cooldownNote = cdNote;
  if (rawCc.optional === true) out.optional = true;
  return out;
}

function _sbParseContestedCheck(text) {
  const txt = String(text || "");
  if (!txt || !/\bcontest(?:ed|s)?\b/i.test(txt)) return null;

  const AB = "(?:Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)";
  const extractSkillsFromClause = clause => {
    const found = [], seen = new Set();
    const re = new RegExp(`\\b${AB}\\s*\\(([^)]+)\\)`, "gi");
    let m;
    while ((m = re.exec(clause)) !== null) {
      const k = _sbClean(m[1]).toLowerCase();
      const canon = SB_SKILL_MAP[k];
      if (canon && !seen.has(canon.toLowerCase())) {
        seen.add(canon.toLowerCase());
        found.push(canon);
      }
    }
    return found;
  };

  // Pattern A: "initiates an? <Ability> contest"
  const initM = txt.match(new RegExp(`\\binitiates?\\s+an?\\s+(${AB})\\s+contest\\b`, "i"));
  if (initM) {
    const ab = SB_ABILITY_MAP[initM[1].toLowerCase()];
    if (ab) return { actorAbility: ab, opponentAbility: ab };
  }

  // Pattern B: Skill-vs-skill contests (actor check followed by contested / contests with)
  const contestSplitM = txt.match(/\b(?:makes?\s+a\s+contested|contested\s+by|contests?\s+(?:this\s+attempt\s+|it\s+)?with)\b/i);
  if (contestSplitM && contestSplitM.index > 0) {
    const before = txt.slice(0, contestSplitM.index);
    const after = txt.slice(contestSplitM.index, contestSplitM.index + 160);
    const oppSentence = after.split(/[.!]/)[0] || after;
    const actorSkills = extractSkillsFromClause(before);
    const oppSkills = extractSkillsFromClause(oppSentence);

    if (actorSkills.length && oppSkills.length) {
      const out = {};
      if (actorSkills.length > 1) out.actorSkillChoices = actorSkills;
      else out.actorSkill = actorSkills[0];
      out.opponentSkills = oppSkills;
      return out;
    }

    // Pattern C: Ability-vs-ability contest ("make a Strength check contested by the target's Strength check")
    const abBeforeMatches = [...before.matchAll(new RegExp(`\\b(${AB})\\s+(?:ability\\s+)?check\\b`, "gi"))];
    const abAfterM = oppSentence.match(new RegExp(`\\b(${AB})\\s+(?:ability\\s+)?check\\b`, "i"));
    if (abBeforeMatches.length && abAfterM) {
      const aAb = SB_ABILITY_MAP[abBeforeMatches[abBeforeMatches.length - 1][1].toLowerCase()];
      const oAb = SB_ABILITY_MAP[abAfterM[1].toLowerCase()];
      if (aAb && oAb) {
        return { actorAbility: aAb, opponentAbility: oAb };
      }
    }
  }

  return null;
}

function _sbParseDamageAndSecondary(text, hasAttack) {
  const txt = String(text || "");
  if (hasAttack || !txt) return { damage: null, secondaryRiders: [] };

  // Healing / Temp HP
  const healM = txt.match(/\b(?:regains?|restores?)\s+(\d+)(?:\s*\(([^)]+)\))?\s+(temporary\s+)?hit\s+points?\b/i);
  if (healM) {
    const isTemp = Boolean(healM[3]);
    const formula = healM[2] ? _sbClean(healM[2]) : String(parseInt(healM[1], 10));
    return {
      damage: _sbParseDiceStruct(formula, isTemp ? "tempHP" : "healing", isTemp ? "tempHP" : "healing", false),
      secondaryRiders: []
    };
  }

  // Compound dual-type damage: e.g., "35 (5d6 psychic + 5d6 sonic) damage"
  const compoundM = txt.match(/\b(?:takes?|taking|deals?)\s+\d+\s*\(\s*(\d+d\d+(?:\s*[+-]\s*\d+)?)\s+([a-z]+)\s*\+\s*(\d+d\d+(?:\s*[+-]\s*\d+)?)\s+([a-z]+)\s*\)\s*damage\b/i);
  if (compoundM) {
    const d1 = _sbParseDiceStruct(compoundM[1], compoundM[2], "damage", false);
    const d2 = _sbParseDiceStruct(compoundM[3], compoundM[4], "damage", false);
    const secondaryRiders = d2 ? [{
      timing: "onFailedSave",
      ...(d2.diceCount ? { diceCount: d2.diceCount, dieSize: d2.dieSize } : {}),
      ...(d2.flat !== undefined ? { flat: d2.flat } : {}),
      damageType: d2.damageType,
      doublesOnCrit: false,
      note: `Additional ${_sbClean(compoundM[3])} ${d2.damageType} damage on a failed save.`
    }] : [];
    return { damage: d1, secondaryRiders };
  }

  // Standard dice damage: e.g., "50 (10d8 + 5) lightning damage"
  const diceM = txt.match(/\b(?:takes?|taking|deals?)\s+\d+\s*\(([^)]+)\)\s*([a-z]+)\s+damage\b/i);
  if (diceM) {
    const d1 = _sbParseDiceStruct(diceM[1], diceM[2], "damage", false);
    return { damage: d1, secondaryRiders: [] };
  }

  // Flat damage fallback
  const flatM = txt.match(/\b(?:takes?|taking|deals?)\s+(\d+)\s+([a-z]+)\s+damage\b/i);
  if (flatM && SB_KNOWN_DAMAGE_TYPES.has(_sbNormalizeDamageType(flatM[2]))) {
    return { damage: _sbParseDiceStruct(flatM[1], flatM[2], "damage", false), secondaryRiders: [] };
  }

  return { damage: null, secondaryRiders: [] };
}

function _sbParseOnMiss(text) {
  const txt = String(text || "");
  if (!txt) return null;
  const flatMissM = txt.match(/\bwhen\s+(?:it|he|she|they|[A-Z][a-z]+)\s+misses?\s+with\s+[^.,;]+,\s*the\s+target\s+(?:still\s+)?takes?\s+(\d+)(?:\s*\(([^)]+)\))?\s*([a-z]+)?\s*damage\b/i);
  if (flatMissM) {
    return {
      damageFormula: flatMissM[2] ? _sbClean(flatMissM[2]) : String(parseInt(flatMissM[1], 10)),
      ...(flatMissM[3] ? { damageType: _sbNormalizeDamageType(flatMissM[3]) } : {}),
      note: _sbClean(flatMissM[0])
    };
  }
  if (/\bon\s+a\s+miss(?:ed\s+attack)?,\s*(?:the\s+target\s+)?(?:still\s+)?takes?\s+half\b/i.test(txt)) {
    return { halfDamage: true, note: "Target takes half damage on a miss." };
  }
  const missNoteM = txt.match(/\bon\s+a\s+miss,\s*([^.]{5,140}\.?)/i);
  if (missNoteM) {
    return { note: _sbClean(missNoteM[1]) };
  }
  return null;
}

function _sbParseRiders(text, entry, saveObj, durationSpec, secondaryRiders = []) {
  const riders = [...secondaryRiders];
  const txt = String(text || "");
  if (!txt) return riders;

  if (entry.attack) {
    // Once-per-turn extra weapon hit damage (e.g., "plus 4 (1d8) on the first successful weapon hit each turn")
    const optHitM = txt.match(/\bplus\s+\d+\s*\(([^)]+)\)(?:\s+([a-z]+))?(?:\s+damage)?\s+on\s+the\s+first\s+(?:successful\s+)?(?:weapon\s+)?hit\s+each\s+(?:turn|round)\b/i);
    if (optHitM) {
      const primaryType = (entry.attack.hits && entry.attack.hits[0]?.damageType) || "energy";
      const parsed = _sbParseDiceStruct(optHitM[1], optHitM[2] || primaryType, "damage", true);
      if (parsed) {
        riders.push({
          timing: "oncePerTurn",
          ...(parsed.diceCount ? { diceCount: parsed.diceCount, dieSize: parsed.dieSize } : {}),
          ...(parsed.flat !== undefined ? { flat: parsed.flat } : {}),
          damageType: parsed.damageType,
          doublesOnCrit: true,
          note: _sbClean(optHitM[0])
        });
      }
    }
    // On-hit save-gated condition or damage (e.g., "The target must succeed on a DC 13 Constitution saving throw or become poisoned.")
    if (saveObj) {
      const condRx = /\b(?:be|is|becomes?|falls?|knocked)\s+(?:also\s+)?(blinded|charmed|deafened|diseased|frightened|grappled|ignited|incapacitated|paralyzed|petrified|poisoned|prone|restrained|shocked|slowed|stunned|unconscious)\b/gi;
      const seenCond = new Set();
      let cm;
      while ((cm = condRx.exec(txt))) {
        const cond = SB_CONDITION_MAP[cm[1].toLowerCase()] || cm[1].toLowerCase();
        if (seenCond.has(cond)) continue;
        seenCond.add(cond);
        riders.push({
          timing: "onHit",
          save: { ...saveObj },
          condition: _sbCapitalizeCondition(cond),
          ...(durationSpec ? { durationSpec } : {}),
          note: `DC ${saveObj.dc} ${saveObj.ability} save or ${_sbCapitalizeCondition(cond)}.`
        });
      }
    }
  } else if (saveObj) {
    // Non-attack save-gated conditions (e.g., "is deafened, and is knocked prone", "is restrained until...", "become frightened for 1 minute")
    const condRx = /\b(?:be|is|becomes?|falls?|knocked)\s+(?:also\s+)?(blinded|charmed|deafened|diseased|frightened|grappled|ignited|incapacitated|paralyzed|petrified|poisoned|prone|restrained|shocked|slowed|stunned|unconscious)\b/gi;
    const seenCond = new Set();
    let cm;
    while ((cm = condRx.exec(txt))) {
      const cond = SB_CONDITION_MAP[cm[1].toLowerCase()] || cm[1].toLowerCase();
      if (seenCond.has(cond)) continue;
      seenCond.add(cond);
      riders.push({
        timing: "onFailedSave",
        condition: _sbCapitalizeCondition(cond),
        ...(durationSpec ? { durationSpec } : {}),
        note: `On a failed DC ${saveObj.dc} ${saveObj.ability} save, target is ${_sbCapitalizeCondition(cond)}.`
      });
    }
  }
  return riders;
}

const _SB_STD_ACTION_LABEL_MAP = Object.freeze({
  dash: "Dash",
  disengage: "Disengage",
  dodge: "Dodge",
  guard: "Guard",
  help: "Help",
  hide: "Hide",
  grapple: "Grapple",
  shove: "Shove",
  "escape-grapple": "Escape Grapple",
  search: "Search",
  useObject: "Use an Object",
  stabilize: "Stabilize"
});

function _sbDetectStandardActionIds(name, text) {
  const nLow = String(name || "").toLowerCase().replace(/\s*\([^)]*\)\s*$/, "").trim();
  const txt = String(text || "");
  const stdMap = {
    dash: "dash",
    disengage: "disengage",
    dodge: "dodge",
    guard: "guard",
    help: "help",
    hide: "hide",
    grapple: "grapple",
    shove: "shove",
    search: "search",
    useanobject: "useObject",
    useobject: "useObject",
    stabilize: "stabilize"
  };
  // Multi-option list: "take the Dash, Disengage, or Hide action(s)"
  const multiM = txt.match(/\btakes?\s+the\s+((?:(?:Dash|Disengage|Dodge|Guard|Help|Hide|Search|Use\s+an\s+Object)(?:\s*,\s*|\s*,?\s+or\s+))+(?:Dash|Disengage|Dodge|Guard|Help|Hide|Search|Use\s+an\s+Object))\s+actions?\b/i);
  if (multiM) {
    const out = [];
    const seen = new Set();
    const reTok = /\b(Dash|Disengage|Dodge|Guard|Help|Hide|Search|Use\s+an\s+Object)\b/gi;
    let m;
    while ((m = reTok.exec(multiM[1])) !== null) {
      const k = m[1].toLowerCase().replace(/\s+/g, "");
      const id = stdMap[k] || "";
      if (id && !seen.has(id)) { seen.add(id); out.push(id); }
    }
    if (out.length >= 2) return out;
  }
  if (/^cunning\s+action$/i.test(nLow)) return ["dash", "disengage", "hide"];
  if (/^nimble\s+escape$/i.test(nLow)) return ["disengage", "hide"];
  if (/^(?:commando|nimble)$/i.test(nLow) && /\bbonus\s+action\b/i.test(txt) && /\bhide\b/i.test(txt) && /\bdash\b/i.test(txt)) {
    return ["dash", "hide"];
  }
  if (stdMap[nLow] && new RegExp(`\\b(?:takes?\\s+the\\s+${nLow}\\s+action|guards?\\s+one\\s+creature|helps?\\s+one)`, "i").test(txt)) {
    return [stdMap[nLow]];
  }
  const takesM = txt.match(/\btakes?\s+the\s+(Dash|Disengage|Dodge|Guard|Help|Hide|Search|Use\s+an\s+Object)\s+action\b/i);
  if (takesM) {
    const k = takesM[1].toLowerCase().replace(/\s+/g, "");
    const id = stdMap[k] || "";
    if (id) return [id];
  }
  return [];
}

function _sbDetectStandardActionId(name, text) {
  const ids = _sbDetectStandardActionIds(name, text);
  return ids.length === 1 ? ids[0] : "";
}

function _sbDeriveQualifiedDefenseEffects(dmgRes, dmgImm, dmgVuln, existingEffects = []) {
  const out = [];
  const exists = (kind, dt, sf) => existingEffects.some(e =>
    e && e.type === "defense" && e.kind === kind && e.damageType === dt && (e.sourceFilter || "") === sf
  ) || out.some(e => e.kind === kind && e.damageType === dt && (e.sourceFilter || "") === sf);

  const pairs = [
    ["resistance", dmgRes],
    ["immunity", dmgImm],
    ["vulnerability", dmgVuln]
  ];
  for (const [kind, list] of pairs) {
    if (!Array.isArray(list)) continue;
    for (const raw of list) {
      const m = String(raw || "").match(/^([a-z]+)\s+from\s+(.+)$/i);
      if (!m) continue;
      const dt = _sbNormalizeDamageType(m[1]) || m[1].toLowerCase();
      const qual = m[2].toLowerCase().trim();
      let sourceFilter = "";
      let bypass;
      if (/\bunenhanced\s+(?:weapons?|attacks?)\b|\bnon-?enhanced\s+(?:weapons?|attacks?)\b|\bnon-?magical\s+(?:weapons?|attacks?)\b/i.test(qual)) {
        sourceFilter = "unenhancedWeapons";
        bypass = ["enhanced"];
      } else if (/\bunenhanced\b|\bnon-?enhanced\b|\bnon-?magical\b/i.test(qual)) {
        sourceFilter = "any";
        bypass = ["enhanced"];
      } else if (/\benhanced\s+weapons?\b/i.test(qual)) {
        sourceFilter = "enhancedWeapons";
      } else if (/\bmelee\s+weapons?\b/i.test(qual)) {
        sourceFilter = "meleeWeapons";
      } else if (/\bweapons?\b/i.test(qual)) {
        sourceFilter = "weapons";
      } else if (/\bforce\s+powers?\b/i.test(qual)) {
        sourceFilter = "forcePowers";
      } else if (/\btech\s+powers?\b/i.test(qual)) {
        sourceFilter = "techPowers";
      } else if (/\btraps?\b/i.test(qual)) {
        sourceFilter = "traps";
      }
      if (sourceFilter && !exists(kind, dt, sourceFilter)) {
        out.push({
          type: "defense",
          kind,
          damageType: dt,
          sourceFilter,
          ...(bypass ? { bypass } : {}),
          note: `${kind === "immunity" ? "Immune" : (kind === "vulnerability" ? "Vulnerable" : "Resistant")} to ${dt} damage from ${qual}.`
        });
      }
    }
  }
  return out;
}

function _sbInferZoneCapabilities(entry, sectionKey, name, text, saveObj, aoeObj, damageObj, refs, contestedCheckObj = null) {
  const baseName = _sbClean(String(name || "").replace(/\s*\([^)]*\)\s*$/, ""));
  // 1. Multiattack -> delegated / multiattack
  if (entry.isMultiattack) {
    const names = [];
    let hasPower = false;
    let powerType = "";
    if (entry.multiattackSpec && Array.isArray(entry.multiattackSpec.modes)) {
      for (const m of entry.multiattackSpec.modes) {
        for (const st of (m.steps || [])) {
          if (st.actionName && !names.includes(st.actionName)) names.push(st.actionName);
          if (Array.isArray(st.actionNames)) {
            for (const an of st.actionNames) if (an && !names.includes(an)) names.push(an);
          }
          if (st.category === "forcePower") { hasPower = true; powerType = "force"; }
          else if (st.category === "techPower") { hasPower = true; powerType = "tech"; }
          else if (st.category === "anyPower") { hasPower = true; }
        }
      }
    } else if (refs) {
      const matched = _sbMaMatchRefName(text, refs);
      if (matched) names.push(matched);
    }
    const out = {
      resolutionKind: "delegated",
      delegateTo: "multiattack",
      targetScope: hasPower ? "any" : "hostile"
    };
    if (names.length === 1) out.delegateActionName = names[0];
    else if (names.length > 1) out.delegateActionNames = names;
    if (hasPower) out.delegatePowerFilter = powerType ? { powerType } : {};
    return out;
  }

  // 2. Standard Action (Multi-option Cunning Action / Nimble Escape / Commando OR Single Standard Action)
  const stdIds = _sbDetectStandardActionIds(baseName, text);
  if (stdIds.length >= 2) {
    return { resolutionKind: "standardAction", standardActionIds: stdIds, targetScope: "self" };
  }
  if (stdIds.length === 1) {
    const stdId = stdIds[0];
    const ts = (stdId === "guard" || stdId === "help" || stdId === "stabilize") ? "allies"
      : ((stdId === "grapple" || stdId === "shove") ? "hostile" : "self");
    return { resolutionKind: "standardAction", standardActionId: stdId, targetScope: ts };
  }

  // 3. Direct attack roll -> targeted / hostile
  if (entry.attack) {
    return { resolutionKind: "targeted", targetScope: "hostile" };
  }

  // 4. Delegated weapon/named attack (e.g., Opportunity Attack, Kinetic Combat, Legendary Attack)
  if (!saveObj && !damageObj && /\bmakes?\s+(?:one|a|an)\s+[^.]{1,50}?\battack\b/i.test(text) && !/\bwhen\s+another\s+creature\s+damages\b/i.test(text)) {
    const matched = refs ? _sbMaMatchRefName(text, refs) : null;
    if (matched) {
      return { resolutionKind: "delegated", delegateTo: "actionName", delegateActionName: matched, targetScope: "hostile" };
    }
    return { resolutionKind: "delegated", delegateTo: "weaponAttack", targetScope: "hostile" };
  }

  // 5. Delegated power casting (e.g., Legendary Cast a Power / At-Will Power)
  if (!saveObj && !damageObj && /\bcasts?\s+(?:a|an|one)\s+(?:at[- ]will\s+)?(?:(force|tech)\s+)?power\b/i.test(text)) {
    const pm = text.match(/\bcasts?\s+(?:a|an|one)\s+(at[- ]will\s+)?(?:(force|tech)\s+)?power\b/i);
    const filter = {};
    if (pm && pm[2]) filter.powerType = pm[2].toLowerCase();
    if (pm && pm[1]) filter.atWillOnly = true;
    return { resolutionKind: "delegated", delegateTo: "castPower", delegatePowerFilter: filter, targetScope: "any" };
  }

  // 6. Delegated movement / teleport (without attack/damage/save)
  if (!saveObj && !damageObj && /\b(?:teleports?\s+(?:up\s+to\s+)?\d+|moves?\s+(?:up\s+to\s+)?(?:its|his|her|their|half))\b/i.test(text)) {
    return { resolutionKind: "delegated", delegateTo: "move", targetScope: "self" };
  }

  // 7. Healing / supportive single-target or ally action
  const _isSimultaneousSelfAndAllies = /\b(?:(?:itself|himself|herself|themselves|it|he|she|they|you)\s+and\s+(?:each|all|every|any|up\s+to\s+\w+|its|his|her|their|your)\s+(?:friendly\s+creatures?|allies|ally|companion|companions)|(?:the\s+[\w'-]+(?:\s+[\w'-]+){0,2})\s+and\s+(?:each|all|every|any|its|his|her|their)\s+(?:friendly\s+creatures?|allies|ally|companion|companions))\b/i.test(text);
  if (damageObj && (damageObj.kind === "healing" || damageObj.kind === "tempHP")) {
    const selfOnly = !_isSimultaneousSelfAndAllies && /\b(?:regains?|gains?)\s+\d+[^.]*hit\s+points\b/i.test(text) && !/\b(?:touches?|target|creature|ally|humanoid|beast)\b/i.test(text);
    const selfOrAllies = !_isSimultaneousSelfAndAllies && /\b(?:itself\s+or\s+an?\s+ally|willing\s+creature|one\s+creature)\b/i.test(text);
    return {
      resolutionKind: "targeted",
      targetScope: _isSimultaneousSelfAndAllies ? "selfAndAllies" : (selfOnly ? "self" : (selfOrAllies ? "selfOrAllies" : "allies"))
    };
  }

  // 7b. Simultaneous self + allies buff / aura / flat tempHP (runs before AoE hostile fallback)
  if (_isSimultaneousSelfAndAllies && !saveObj && (!damageObj || damageObj.kind === "healing" || damageObj.kind === "tempHP") && /\b(?:gains?|regains?|have|has|add|adds|immune|resistance|advantage|cannot\s+be|can't\s+be|bonus|temporary\s+hit\s+points|hit\s+points)\b/i.test(text)) {
    return { resolutionKind: "targeted", targetScope: "selfAndAllies" };
  }

  // 8. Save / Contested Check / AoE / Damaging action -> targeted
  if (saveObj || contestedCheckObj || damageObj || aoeObj) {
    const isAny = !contestedCheckObj && /\beach\s+creature\s+within\b/i.test(text) && !/\bof\s+(?:its|his|her|their|[A-Z][a-z]+['’]s)\s+choice\b/i.test(text);
    return { resolutionKind: "targeted", targetScope: isAny ? "any" : "hostile" };
  }

  // 9. Self-buff / stance (defensive stance, advantage on next roll)
  if (/\b(?:enters?\s+a\s+[^.,;]*stance|gains?\s+(?:advantage|a\s+\+\d+)|reduces?\s+(?:its|his|her|their)\s+remaining\s+speed[^.]*gains?\s+advantage)\b/i.test(text)) {
    return { resolutionKind: "selfToggle", targetScope: "self" };
  }

  // 10. Ally-targeted utility (e.g., Aura of Protection taking damage for an ally)
  if (/\b(?:creature|ally)\s+within\s+\d+\s*(?:feet|ft\.?)\b/i.test(text) && /\b(?:takes?\s+that\s+damage\s+instead|gains?\s+advantage|regains?)\b/i.test(text)) {
    return { resolutionKind: "targeted", targetScope: "allies" };
  }

  // 11. Fallback utility
  const isSelf = /\b(?:itself|himself|herself|themselves|on\s+(?:itself|himself|herself|themselves))\b/i.test(text);
  return { resolutionKind: "utility", targetScope: isSelf ? "self" : "none" };
}

function _sbExtractTriggerDamageTypes(text, triggerEvent) {
  if (triggerEvent !== "onTakeDamage" && triggerEvent !== "onDamage") return null;
  const raw = String(text || "");
  if (!raw) return null;
  // Match strictly inside the trigger clause (before any period/semicolon or retaliation clause).
  // Require at least one explicit damage-type word immediately before "damage" without digits.
  const verbRe = triggerEvent === "onDamage"
    ? /\b(?:when|whenever|if)\b[^.;]{0,140}?\b(?:deals?|takes?|inflicts?)\s+([a-z][a-z,\s&]+?)\s+damage\b/i
    : /\b(?:when|whenever|if)\b[^.;]{0,140}?\b(?:takes?|suffers?|hit\s+by\s+an?\s+attack\s+that\s+deals?)\s+([a-z][a-z,\s&]+?)\s+damage\b/i;
  const m = raw.match(verbRe);
  if (!m || !m[1]) return null;
  // Guard against crossing an untyped "takes damage," into a later retaliation clause (e.g. "when it takes damage, the attacker takes 5 fire damage")
  const prefix = m[0].slice(0, m[0].length - m[1].length - " damage".length);
  if (/\btakes?\s+damage\b/i.test(prefix)) return null;
  const chunk = m[1].trim();
  if (!chunk || /\d/.test(chunk)) return null;
  const types = _sbParseDamageReductionTypes(chunk);
  return types.length ? types : null;
}

function _sbExtractCombatTimingFlags(text) {
  const s = String(text || "");
  if (!s) return { firstTurnOnly: false, firstRoundOnly: false, onRollInitiative: false, onCombatStart: false };
  const firstTurnOnly = /\b(?:on|during)\s+(?:its|his|her|their|the\s+[a-z0-9'’ -]{1,35}['’]s)\s+first\s+turn(?:\s+(?:in|of)\s+(?:a\s+)?combat)?\b/i.test(s) ||
    /\b(?:on|during)\s+the\s+first\s+turn\s+(?:in|of)\s+(?:a\s+)?combat\b/i.test(s);
  const firstRoundOnly = !firstTurnOnly &&
    /\b(?:during|in|on)\s+the\s+first\s+round\s+of\s+(?:a\s+)?combat\b/i.test(s);
  const isSummonOrPassiveInit =
    /\bsummoned\s+in\s+this\s+way\s+roll\s+initiative\b/i.test(s) ||
    /\broll\s+initiative\s+and\s+act\s+in\s+the\s+next\s+available\s+turn\b/i.test(s) ||
    /\brolls?\s+initiative\s+with\s+(?:advantage|disadvantage)\b/i.test(s);
  const onRollInitiative = !isSummonOrPassiveInit && (
    /\bwhen\s+(?:the\s+[a-z0-9'’ -]{1,35}|it|he|she|they)\s+rolls?\s+(?:for\s+)?initiative\b/i.test(s) ||
    /\bwhen\s+rolling\s+(?:for\s+)?initiative\b/i.test(s) ||
    /\bwhenever\s+(?:the\s+[a-z0-9'’ -]{1,35}|it|he|she|they)\s+rolls?\s+(?:for\s+)?initiative\b/i.test(s)
  );
  const onCombatStart = !isSummonOrPassiveInit && !onRollInitiative &&
    /\bwhen\s+combat\s+begins\b/i.test(s);
  return { firstTurnOnly, firstRoundOnly, onRollInitiative, onCombatStart };
}

function _sbDeriveReactionActionGrant(entry, name, text, durationSpec, turnTriggers, refs = null) {
  let triggerEvent = "";
  let reactionPhase = "";
  let reactionModifierKind = "";
  let acBonus;
  let damageMultiplier;
  let canReflectOnZero = false;
  let reflectMultiplier;
  let autoSucceedSave = false;
  let singleAttack = false;
  let attackerOnly = false;

  const extractedAc = _sbExtractReactionAcBonus(text);

  if (/\b(?:casts?|casting)\s+(?:a\s+|an\s+)?(?:force\s+|tech\s+)?power\b|\bcounter(?:ing)?\s+(?:a\s+|the\s+)?(?:force\s+|tech\s+)?power\b/i.test(text)) {
    triggerEvent = "onPowerCast";
    reactionPhase = "preDamage";
    reactionModifierKind = "counterCast";
  } else if (/\b(?:falls?|falling)\b[\s\S]{0,80}\b(?:damage|feet|ft\.?)\b/i.test(text)) {
    triggerEvent = "onFall";
    reactionPhase = "damagePhase";
    reactionModifierKind = "damageMitigation";
  } else if (/\bfails?\s+(?:a|an|its|his|her|their)\s+(?:(?:ability|skill)\s+check(?:\s+or\s+saving\s+throw)?|saving\s+throw(?:\s+or\s+(?:ability|skill)\s+check)?)\b/i.test(text)) {
    const _rxFailSave = /\bsaving\s+throw\b/i.test(text);
    const _rxFailCheck = /\b(?:ability|skill)\s+check\b/i.test(text);
    triggerEvent = (_rxFailSave && _rxFailCheck) ? ["onFailedSave", "onFailedCheck"] : (_rxFailCheck ? "onFailedCheck" : "onFailedSave");
    reactionPhase = "preDamage";
    if (_rxFailSave && /\bsucceed\s+instead\b/i.test(text)) {
      reactionModifierKind = "saveOverride";
      autoSucceedSave = true;
    } else if (/\breroll\b/i.test(text)) {
      reactionModifierKind = "forcedReroll";
    } else {
      reactionModifierKind = _rxFailCheck ? "rollModifier" : "saveModifier";
    }
  } else if (/\bmakes?\s+(?:a|an|its|his|her|their)\s+(?:attack\s+roll,?\s*(?:an?\s+)?(?:ability|skill)\s+check,?\s*(?:or\s+)?(?:a\s+)?saving\s+throw|(?:ability|skill)\s+check(?:\s+or\s+saving\s+throw)?|saving\s+throw(?:\s+or\s+(?:ability|skill)\s+check)?)\b/i.test(text)) {
    const _rxMkAtk = /\battack\s+roll\b/i.test(text);
    const _rxMkSave = /\bsaving\s+throw\b/i.test(text);
    const _rxMkCheck = /\b(?:ability|skill)\s+check\b/i.test(text);
    if (_rxMkCheck && _rxMkSave && _rxMkAtk) {
      triggerEvent = ["onAttack", "onSave", "onCheck"];
      attackerOnly = ["onAttack"];
    } else if (_rxMkAtk && _rxMkSave) {
      triggerEvent = ["onAttack", "onSave"];
      attackerOnly = ["onAttack"];
    } else if (_rxMkAtk && _rxMkCheck) {
      triggerEvent = ["onAttack", "onCheck"];
      attackerOnly = ["onAttack"];
    } else if (_rxMkCheck && _rxMkSave) triggerEvent = ["onSave", "onCheck"];
    else if (_rxMkCheck) triggerEvent = "onCheck";
    else triggerEvent = "onSave";
    reactionPhase = "preDamage";
    reactionModifierKind = _rxMkCheck ? "rollModifier" : "saveModifier";
  } else if (/\bcritical\s+hit\b/i.test(text)) {
    triggerEvent = "onCrit";
    reactionPhase = "preDamage";
    reactionModifierKind = "critDowngrade";
  } else if (/\bmisses?\s+(?:(?:the|with|an?|its|his|her|their)\s+){0,3}(?:melee\s+|ranged\s+|weapon\s+)?attack\b/i.test(text)) {
    triggerEvent = "onMiss";
    reactionPhase = "preDamage";
    reactionModifierKind = "rollModifier";
  } else if (extractedAc !== undefined) {
    acBonus = extractedAc;
    triggerEvent = /\b(?:(?:when|is|are)\s+hit\s+by|hits?\s+(?:the\s+|it\b|him\b|her\b|them\b))\b/i.test(text) ? "onHit" : "onAttack";
    reactionPhase = "preDamage";
    reactionModifierKind = "acBoost";
    if (/\bagainst\s+(?:that|the\s+triggering)\s+attack\b/i.test(text) && !/\buntil\s+the\s+start\s+of\b/i.test(text)) {
      singleAttack = true;
    }
  } else if (/\bimposes?\s+disadvantage\s+on\s+(?:the\s+|that\s+)?attack|\bdisadvantage\s+on\s+(?:the\s+|that\s+)?attack\s+roll\b/i.test(text)) {
    triggerEvent = "onAttack";
    reactionPhase = "preDamage";
    reactionModifierKind = "imposeDisadvantage";
  } else if (/\b(?:must\s+)?reroll\s+(?:the\s+|that\s+)?attack\b/i.test(text)) {
    triggerEvent = "onAttack";
    reactionPhase = "preDamage";
    reactionModifierKind = "forcedReroll";
  } else if (/\bredirect(?:s)?\s+(?:the\s+|that\s+)?attack\b|\bchoose\s+a\s+new\s+target\b/i.test(text)) {
    triggerEvent = "onAttack";
    reactionPhase = "preDamage";
    reactionModifierKind = "redirect";
  } else if (/\breduced\s+to\s+0\s+hit\s+points\b[\s\S]{0,160}\b1\s+hit\s+point\s+instead\b/i.test(text)) {
    triggerEvent = "onTakeDamage";
    reactionPhase = "damagePhase";
    reactionModifierKind = "zeroHpStopper";
  } else if (/\breduces?\s+(?:the\s+(?:attack['’]?s\s+)?)?damage\b/i.test(text) && /\breflect\b/i.test(text)) {
    triggerEvent = "onTakeDamage";
    reactionPhase = "damagePhase";
    reactionModifierKind = "damageReflect";
    canReflectOnZero = true;
    reflectMultiplier = 1;
  } else if (/\b(?:takes?|deals?)\s+(?:[a-z]+\s+)?damage\s+equal\s+to\s+half\s+the\s+damage\b/i.test(text)) {
    triggerEvent = "onTakeDamage";
    reactionPhase = "damagePhase";
    reactionModifierKind = "retaliate";
    reflectMultiplier = 0.5;
    singleAttack = true;
  } else if (/\bhalves?\s+(?:the\s+(?:attack['’]?s\s+)?)?damage\b|\btakes?\s+half\s+(?:the\s+|that\s+|as\s+much\s+)?damage\b/i.test(text)) {
    triggerEvent = /\b(?:hits?|hit\s+by)\b/i.test(text) ? "onHit" : "onTakeDamage";
    reactionPhase = "damagePhase";
    reactionModifierKind = "damageMitigation";
    damageMultiplier = 0.5;
  } else if (/\breduces?\s+(?:the\s+(?:attack['’]?s\s+)?)?damage\b|\btakes?\s+(?:that\s+|the\s+)?damage\s+instead\b/i.test(text)) {
    triggerEvent = "onTakeDamage";
    reactionPhase = "damagePhase";
    reactionModifierKind = "damageMitigation";
  } else if (/\bwhen\s+[^.;]{0,120}\b(?:takes?(?:\s+[a-z,\s&]+?)?\s+damage|damages?)\b/i.test(text)) {
    triggerEvent = "onTakeDamage";
    reactionPhase = "damagePhase";
    reactionModifierKind = "damageMitigation";
  } else if (/\bwhen\s+[^.,;]{0,70}\bhits?\b|\bwhen\s+hit\s+by\b/i.test(text)) {
    triggerEvent = "onHit";
    reactionPhase = "damagePhase";
    reactionModifierKind = "damageMitigation";
  } else if (/\b(?:when|in\s+response\s+to)\s+[^.,;]{0,70}\b(?:attacks?|attacked|targeted\s+by\s+an?\s+attack)\b/i.test(text)) {
    triggerEvent = "onAttack";
    reactionPhase = "preDamage";
    reactionModifierKind = "rollModifier";
  }

  const timing = _sbExtractCombatTimingFlags(text);
  if (!triggerEvent && timing.onRollInitiative) {
    triggerEvent = "onRollInitiative";
    reactionPhase = "preDamage";
    reactionModifierKind = "rollModifier";
  } else if (!triggerEvent && timing.onCombatStart) {
    triggerEvent = "onCombatStart";
    reactionPhase = "preDamage";
    reactionModifierKind = "rollModifier";
  }

  if (!triggerEvent && !entry.sharedResourceId) return null;

  const triggerScope = triggerEvent ? _sbExtractTriggerScope(text) : "";
  const triggerDamageTypes = triggerEvent ? _sbExtractTriggerDamageTypes(text, triggerEvent) : null;
  const saveObj = _sbParseSave(text);
  const { damage: rxDamage, secondaryRiders } = _sbParseDamageAndSecondary(text, false);
  const rxRiders = _sbParseRiders(text, entry, saveObj, durationSpec, secondaryRiders);
  let resolutionKind = "utility";
  let targetScope = "self";
  if (reactionModifierKind === "acBoost" && !singleAttack && /\buntil\s+the\s+start\s+of\b/i.test(text)) {
    resolutionKind = "selfToggle";
    targetScope = "self";
  } else if (reactionModifierKind === "retaliate" || saveObj || rxDamage) {
    resolutionKind = "targeted";
    targetScope = "hostile";
  } else if (/\b(?:creature|ally)\s+within\s+\d+\s*(?:feet|ft\.?)\b/i.test(text) && /\btakes?\s+that\s+damage\s+instead\b/i.test(text)) {
    resolutionKind = "targeted";
    targetScope = "allies";
  }
  const cost = entry.sharedResourceId
    ? { pool: "resource", amount: 1, resourceId: entry.sharedResourceId }
    : undefined;
  return {
    type: "actionGrant",
    zone: "reaction",
    name: name || "Reaction",
    summary: text,
    resolutionKind,
    targetScope,
    reactionKind: entry.reactionKind || "standard",
    ...(triggerEvent ? { triggerEvent } : {}),
    ...(attackerOnly ? { attackerOnly } : {}),
    ...(triggerDamageTypes?.length ? { triggerDamageTypes } : {}),
    ...(reactionPhase ? { reactionPhase } : {}),
    ...(reactionModifierKind ? { reactionModifierKind } : {}),
    ...(acBonus !== undefined ? { acBonus } : {}),
    ...(singleAttack ? { singleAttack: true } : {}),
    ...(damageMultiplier !== undefined ? { damageMultiplier } : {}),
    ...(canReflectOnZero ? { canReflectOnZero: true } : {}),
    ...(reflectMultiplier !== undefined ? { reflectMultiplier } : {}),
    ...(autoSucceedSave ? { autoSucceedSave: true } : {}),
    ...(triggerScope ? { triggerScope } : {}),
    ...(saveObj ? { save: saveObj } : {}),
    ...(rxDamage ? { damage: rxDamage } : {}),
    ...(rxRiders.length ? { riders: rxRiders } : {}),
    ...(cost ? { cost } : {}),
    ...(entry.cadence ? { cadence: entry.cadence } : {}),
    ...(entry.rechargeMin ? { rechargeMin: entry.rechargeMin } : {}),
    ...(entry.sharedResourceId ? { resourceId: entry.sharedResourceId, sharedResource: true } : {}),
    ...(timing.firstTurnOnly && triggerEvent !== "onRollInitiative" && triggerEvent !== "onCombatStart" ? { firstTurnOnly: true } : {}),
    ...(timing.firstRoundOnly && triggerEvent !== "onRollInitiative" && triggerEvent !== "onCombatStart" ? { firstRoundOnly: true } : {}),
    ...(durationSpec ? { durationSpec } : {}),
    ...(turnTriggers.length ? { turnTriggers } : {})
  };
}

function _sbParseDamageReductionTypes(rawChunk) {
  const cleaned = String(rawChunk || "")
    .replace(/\b(?:all|any|incoming|weapon|attacks?|from|unenhanced|non-?enhanced|non-?magical)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return [];
  const out = [];
  for (const tok of cleaned.split(/\s*(?:,|&|\band\b|\bor\b)\s*/i)) {
    const dt = _sbNormalizeDamageType(tok);
    if (dt && SB_KNOWN_DAMAGE_TYPES.has(dt) && !out.includes(dt)) out.push(dt);
  }
  return out;
}

function _sbDeriveEntryEffects(entry, sectionKey, sbSlug = "", entryIdx = 0, refs = null) {
  if (!entry || typeof entry !== "object") return;
  // Normalize any legacy targetScope values ("area"/"target"/"enemies") on pre-existing entries/effects
  if (entry.targetScope && !SB_CANONICAL_TARGET_SCOPES.has(entry.targetScope)) {
    entry.targetScope = _sbCanonicalTargetScope(entry.targetScope);
  }
  if (Array.isArray(entry.effects) && entry.effects.length) {
    for (const ef of entry.effects) {
      if (ef && ef.targetScope && !SB_CANONICAL_TARGET_SCOPES.has(ef.targetScope)) {
        ef.targetScope = _sbCanonicalTargetScope(ef.targetScope);
      }
      if (ef && ef.contestedCheck) {
        const normCc = _sbNormalizeContestedCheck(ef.contestedCheck);
        if (normCc) ef.contestedCheck = normCc;
        else delete ef.contestedCheck;
      }
    }
    if (entry.contestedCheck) {
      const normEntryCc = _sbNormalizeContestedCheck(entry.contestedCheck);
      if (normEntryCc) entry.contestedCheck = normEntryCc;
      else delete entry.contestedCheck;
    }
    return; // Preserve explicit audited effects[] verbatim
  }
  const name = _sbClean(entry.name || "");
  const baseName = _sbClean(name.replace(/\s*\([^)]*\)\s*$/, "")) || name;
  const text = _sbCleanProse(entry.text || "");
  if (!text) return;

  const derived = [];
  const durationSpec = entry.durationSpec || _sbParseDurationSpec(text, name);
  const turnTriggers = Array.isArray(entry.turnTriggers) && entry.turnTriggers.length ? [...entry.turnTriggers] : [];

  // Save-based repeat save at end/start of turn
  const saveObj = _sbParseSave(text);
  const contestedCheckObj = _sbNormalizeContestedCheck(entry.contestedCheck) || _sbParseContestedCheck(text);
  const aoeObj = _sbParseAoe(text);
  const { damage: parsedDamage, secondaryRiders } = _sbParseDamageAndSecondary(text, Boolean(entry.attack));
  const parsedOnMiss = _sbParseOnMiss(text);
  const parsedRiders = _sbParseRiders(text, entry, saveObj, durationSpec, secondaryRiders);
  let contestRangeFeet = null;
  let contestRiders = [];
  let contestToggleEffect = null;
  if (contestedCheckObj) {
    const rm = text.match(/\bwithin\s+(\d+)\s*(?:feet|ft\.?)\b/i);
    if (rm) contestRangeFeet = parseInt(rm[1], 10);
    const condHits = [];
    const seenCond = new Set();
    const condWord = "(?:blinded|charmed|charm|deafened|diseased|frightened|frighten|grappled|incapacitated|paralyzed|petrified|poisoned|prone|restrained|shocked|slowed|stunned|unconscious)";
    const condRe = new RegExp(`\\b(?:is|are|becomes?|falls?|attempts?\\s+to)\\s+(?:also\\s+)?(${condWord})(?:\\s+or\\s+(?:become\\s+)?(${condWord}))?\\b`, "gi");
    const baseVerbMap = { charm: "Charmed", frighten: "Frightened" };
    let cm;
    while ((cm = condRe.exec(text)) !== null) {
      for (const rawHit of [cm[1], cm[2]]) {
        if (!rawHit) continue;
        const low = rawHit.toLowerCase();
        const canon = baseVerbMap[low] || SB_CONDITION_MAP[low] || low;
        const ck = canon.toLowerCase();
        if (!seenCond.has(ck)) {
          seenCond.add(ck);
          condHits.push(canon);
        }
      }
    }
    if (condHits.length) {
      contestRiders = condHits.map(cond => ({
        timing: "onFailedSave",
        condition: cond,
        ...(durationSpec ? { durationSpec } : {}),
        note: `${cond} on failed contested check (${name || "Contested Check"}).`
      }));
    }
    contestToggleEffect = {
      name: name || "Contested Check",
      ...(durationSpec ? { durationSpec } : {}),
      note: text.length > 240 ? text.slice(0, 237).trimEnd() + "..." : text
    };
  }

  if (!turnTriggers.length && /\brepeat(?:s)?\s+the\s+(?:saving\s+throw|save)\s+at\s+the\s+(start|end)\s+of\s+each\s+of\s+(?:its|their|his|her)\s+turns\b|\bat\s+the\s+(start|end)\s+of\s+each\s+of\s+(?:its|their|his|her)\s+turns\b[^.]{0,80}\brepeat(?:s)?\s+the\s+(?:saving\s+throw|save)\b/i.test(text)) {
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
    const condRx = /\b(?:be|is|becomes?|falls?|knocked)\s+(?:also\s+)?(blinded|charmed|deafened|diseased|frightened|grappled|ignited|incapacitated|paralyzed|petrified|poisoned|prone|restrained|shocked|slowed|stunned|unconscious)\b/i;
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

  // Zone-entry top-level 8.0d capability & combat-resolution stamping (actions, bonusActions, reactions, legendary, lair)
  const isZoneSection = sectionKey === "action" || sectionKey === "bonusAction" || sectionKey === "reaction" || sectionKey === "legendary" || sectionKey === "lair";
  let zoneCap = null;
  if (isZoneSection) {
    zoneCap = _sbInferZoneCapabilities(entry, sectionKey, name, text, saveObj, aoeObj, parsedDamage, refs, contestedCheckObj);
  }

  // Reaction-specific structured actionGrant (triggerEvent, reactionPhase, reactionModifierKind, acBonus, reflectMultiplier, 8.0d capability)
  let rxGrant = null;
  if (sectionKey === "reaction") {
    rxGrant = _sbDeriveReactionActionGrant(entry, name, text, durationSpec, turnTriggers, refs);
    if (rxGrant) {
      if (contestedCheckObj && !rxGrant.contestedCheck) {
        rxGrant.contestedCheck = contestedCheckObj;
        if (contestRangeFeet && !rxGrant.rangeFeet) rxGrant.rangeFeet = contestRangeFeet;
        if (contestRiders.length && !rxGrant.riders) rxGrant.riders = contestRiders;
        if (contestToggleEffect && !rxGrant.toggleEffect) rxGrant.toggleEffect = contestToggleEffect;
      }
      derived.push(rxGrant);
      zoneCap = {
        resolutionKind: rxGrant.resolutionKind,
        targetScope: rxGrant.targetScope
      };
    }
  }

  if (isZoneSection && zoneCap) {
    if (!entry.resolutionKind) entry.resolutionKind = zoneCap.resolutionKind;
    if (!entry.targetScope) entry.targetScope = _sbCanonicalTargetScope(zoneCap.targetScope);
    if (Array.isArray(zoneCap.standardActionIds) && zoneCap.standardActionIds.length && !entry.standardActionIds) {
      entry.standardActionIds = zoneCap.standardActionIds.slice();
    } else if (zoneCap.standardActionId && !entry.standardActionId) {
      entry.standardActionId = zoneCap.standardActionId;
    }
    if (zoneCap.delegateTo && !entry.delegateTo) entry.delegateTo = zoneCap.delegateTo;
    if (zoneCap.delegateActionName && !entry.delegateActionName) entry.delegateActionName = zoneCap.delegateActionName;
    if (zoneCap.delegateActionNames && !entry.delegateActionNames) entry.delegateActionNames = zoneCap.delegateActionNames;
    if (zoneCap.delegatePowerFilter && !entry.delegatePowerFilter) entry.delegatePowerFilter = zoneCap.delegatePowerFilter;
    if (aoeObj && !entry.aoe) entry.aoe = aoeObj;
    if (saveObj && !entry.save) entry.save = saveObj;
    if (contestedCheckObj && !entry.contestedCheck) entry.contestedCheck = contestedCheckObj;
    if (parsedDamage && !entry.damage) entry.damage = parsedDamage;
    if (parsedRiders.length && !entry.riders) entry.riders = parsedRiders;
    else if (contestRiders.length && !entry.riders) entry.riders = contestRiders;
    if (parsedOnMiss && !entry.onMiss) entry.onMiss = parsedOnMiss;
  }

  // Innate active-at-combat-start power on bonusAction (e.g., "This power is already active at the beginning of the encounter")
  if (sectionKey === "bonusAction" && /\b(?:already\s+active\s+at\s+the\s+(?:beginning|start)\s+of\s+(?:the\s+)?(?:encounter|combat)|begins?\s+(?:the\s+)?(?:encounter|combat)\s+with\s+this\s+power\s+active)\b/i.test(text)) {
    const usesConc = /\bconcentration\b/i.test(name + " " + text);
    const powNames = normalizeStatblockPowerNames(baseName);
    derived.push({
      type: "innateActiveEffect",
      power: powNames[0] || baseName,
      permanent: false,
      noConcentration: !usesConc,
      usesConcentration: usesConc,
      activeAtCombatStart: true
    });
  }

  // Legendary / Lair actionGrant with unified cost (keeping top-level numeric legendary.actions[].cost intact)
  if ((sectionKey === "legendary" || sectionKey === "lair") && zoneCap) {
    const legCost = sectionKey === "legendary" ? { pool: "legendary", amount: Number(entry.cost) || 1 } : undefined;
    derived.push({
      type: "actionGrant",
      zone: "special",
      name: name || (sectionKey === "legendary" ? "Legendary Action" : "Lair Action"),
      summary: text,
      resolutionKind: entry.resolutionKind || zoneCap.resolutionKind,
      targetScope: entry.targetScope || _sbCanonicalTargetScope(zoneCap.targetScope),
      reactionKind: sectionKey === "legendary" ? "legendary" : "lair",
      ...(Array.isArray(entry.standardActionIds) && entry.standardActionIds.length ? { standardActionIds: entry.standardActionIds.slice() } : (entry.standardActionId ? { standardActionId: entry.standardActionId } : {})),
      ...(entry.delegateTo ? { delegateTo: entry.delegateTo } : {}),
      ...(entry.delegateActionName ? { delegateActionName: entry.delegateActionName } : {}),
      ...(entry.delegateActionNames ? { delegateActionNames: entry.delegateActionNames } : {}),
      ...(entry.delegatePowerFilter ? { delegatePowerFilter: entry.delegatePowerFilter } : {}),
      ...(legCost ? { cost: legCost } : {}),
      ...(aoeObj ? { aoe: aoeObj } : {}),
      ...(saveObj ? { save: saveObj } : {}),
      ...(contestedCheckObj ? { contestedCheck: contestedCheckObj } : {}),
      ...(contestedCheckObj && contestRangeFeet ? { rangeFeet: contestRangeFeet } : {}),
      ...(parsedDamage ? { damage: parsedDamage } : {}),
      ...(parsedRiders.length ? { riders: parsedRiders } : (contestedCheckObj && contestRiders.length ? { riders: contestRiders } : {})),
      ...(contestedCheckObj && contestToggleEffect ? { toggleEffect: contestToggleEffect } : {}),
      ...(durationSpec ? { durationSpec } : {}),
      ...(turnTriggers.length ? { turnTriggers } : {})
    });
  }

  // Shared-resource actionGrant linking for non-reaction sections (actions, bonusActions, traits)
  if (sectionKey !== "reaction" && sectionKey !== "legendary" && sectionKey !== "lair" && entry.sharedResourceId) {
    const zone = sectionKey === "action" ? "action" : (sectionKey === "bonusAction" ? "bonus" : "special");
    const cap = zoneCap || { resolutionKind: "utility", targetScope: "self" };
    derived.push({
      type: "actionGrant",
      zone,
      name: name || "Action",
      summary: text,
      resolutionKind: entry.resolutionKind || cap.resolutionKind,
      targetScope: entry.targetScope || _sbCanonicalTargetScope(cap.targetScope),
      ...(Array.isArray(entry.standardActionIds) && entry.standardActionIds.length ? { standardActionIds: entry.standardActionIds.slice() } : (entry.standardActionId ? { standardActionId: entry.standardActionId } : {})),
      ...(entry.delegateTo ? { delegateTo: entry.delegateTo } : {}),
      ...(entry.delegateActionName ? { delegateActionName: entry.delegateActionName } : {}),
      ...(entry.delegateActionNames ? { delegateActionNames: entry.delegateActionNames } : {}),
      ...(aoeObj ? { aoe: aoeObj } : {}),
      ...(saveObj ? { save: saveObj } : {}),
      ...(contestedCheckObj ? { contestedCheck: contestedCheckObj } : {}),
      ...(contestedCheckObj && contestRangeFeet ? { rangeFeet: contestRangeFeet } : {}),
      ...(parsedDamage ? { damage: parsedDamage } : {}),
      ...(parsedRiders.length ? { riders: parsedRiders } : (contestedCheckObj && contestRiders.length ? { riders: contestRiders } : {})),
      ...(contestedCheckObj && contestToggleEffect ? { toggleEffect: contestToggleEffect } : {}),
      cost: { pool: "resource", amount: 1, resourceId: entry.sharedResourceId },
      resourceId: entry.sharedResourceId,
      sharedResource: true,
      cadence: entry.cadence || "unlimited",
      ...(durationSpec ? { durationSpec } : {}),
      ...(turnTriggers.length ? { turnTriggers } : {})
    });
  }

  // Standalone contestedCheck actionGrant for non-reaction, non-legendary, non-lair, non-sharedResource action / bonusAction entries (GAP-22 / M8p.37b)
  if ((sectionKey === "action" || sectionKey === "bonusAction") && !entry.sharedResourceId && contestedCheckObj) {
    derived.push({
      type: "actionGrant",
      zone: sectionKey === "bonusAction" ? "bonus" : "action",
      name: name || "Contested Check",
      summary: text,
      resolutionKind: "targeted",
      targetScope: entry.targetScope || "hostile",
      cadence: entry.cadence || "unlimited",
      contestedCheck: contestedCheckObj,
      ...(contestRangeFeet ? { rangeFeet: contestRangeFeet } : {}),
      ...(contestRiders.length ? { riders: contestRiders } : {}),
      ...(contestToggleEffect ? { toggleEffect: contestToggleEffect } : {}),
      ...(durationSpec ? { durationSpec } : {}),
      ...(turnTriggers.length ? { turnTriggers } : {})
    });
  }

  // Multi-option bonus-action standard-action containers (Cunning Action, Nimble Escape, Commando, Nimble)
  if ((sectionKey === "trait" || sectionKey === "bonusAction") && !entry.sharedResourceId) {
    const multiStdIds = (Array.isArray(entry.standardActionIds) && entry.standardActionIds.length >= 2)
      ? entry.standardActionIds.slice()
      : ((sectionKey === "trait" && /\bbonus\s+action\b/i.test(text)) ? _sbDetectStandardActionIds(baseName, text) : []);
    if (multiStdIds.length >= 2) {
      const labels = multiStdIds.map(id => _SB_STD_ACTION_LABEL_MAP[id] || id);
      for (const lbl of labels) {
        derived.push({
          type: "actionUpgrade",
          targetAction: lbl,
          newZone: "bonus",
          summary: `Take the ${lbl} action as a bonus action`
        });
      }
      derived.push({
        type: "actionGrant",
        zone: "bonus",
        name: baseName || "Cunning Action",
        summary: `Take the ${labels.join(", ")} action as a bonus action`,
        modifiesActions: labels,
        resolutionKind: "standardAction",
        targetScope: "self",
        standardActionIds: multiStdIds,
        cadence: entry.cadence || "unlimited",
        durationSpec: durationSpec || { anchor: "instant" }
      });
    }
  }

  // Trait-specific structured effects (import-time structured parsing)
  if (sectionKey === "trait") {
    // Hide obscurement eligibility & terrain camouflage (hideRule producer parity)
    if (/\bmask\s+of\s+the\s+wild\b/i.test(baseName) || /\battempt\s+to\s+hide\s+even\s+when\b[\s\S]{0,80}\blightly\s+obscured\b/i.test(text)) {
      const condM = text.match(/\blightly\s+obscured\s+by\s+([^.]+)/i);
      derived.push({
        type: "hideRule",
        kind: "obscurementEligibility",
        condition: condM ? ("lightly obscured by " + _sbClean(condM[1])) : "lightly obscured",
        note: text
      });
    } else if (/\bnaturally\s+stealthy\b/i.test(baseName) || /\battempt\s+to\s+hide\s+even\s+when\b[\s\S]{0,80}\bobscured\s+only\s+by\s+a\s+creature\b/i.test(text)) {
      derived.push({
        type: "hideRule",
        kind: "obscurementEligibility",
        condition: "obscured only by a creature at least one size larger",
        note: text
      });
    } else if (/\b(?:born\s+of\s+the\s+dark\s+side|shadow\s+stealth)\b/i.test(baseName) || (/\b(?:dim\s+light|darkness)\b/i.test(text) && /\b(?:attempt\s+to\s+hide|take\s+the\s+Hide\s+action)\b/i.test(text))) {
      derived.push({
        type: "hideRule",
        kind: "obscurementEligibility",
        condition: "in dim light or darkness",
        note: text
      });
    }
    if (/\b(?:camouflage|watery\s+stealth)\b/i.test(baseName) || /\badvantage\s+on\s+Dexterity\s*\(Stealth\)\s+checks\s+made\s+to\s+hide\b/i.test(text)) {
      const camM = text.match(/\bto\s+hide\s+(in\s+[^.]+|while\s+[^.]+)/i);
      derived.push({
        type: "hideRule",
        kind: "stealthCheckMod",
        stealthMode: "advantage",
        condition: camM ? _sbClean(camM[1]) : (baseName || "matching terrain"),
        note: text
      });
    }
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
    const _sbLimTraitResId = () => {
      const slug = String(entry.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
      return `statblock:lim:trait:${slug || entryIdx}:${entryIdx}`;
    };
    // Legendary Resistance / auto-succeed failed save trait
    if (/\bfails?\s+a\s+saving\s+throw\b[\s\S]{0,120}\bchoose\s+to\s+succeed\s+instead\b/i.test(text)) {
      const hasExplicitUses = (Number.isInteger(entry.usesPerDay) && entry.usesPerDay > 0) || (Number.isInteger(entry.uses) && entry.uses > 0);
      let resId;
      if (hasExplicitUses) {
        resId = _sbLimTraitResId();
      } else {
        resId = "sb_" + (sbSlug || "statblock") + "_" + _sbSlug(baseName || "legendary-resistance");
        derived.push({
          type: "resourcePool",
          id: resId,
          name: baseName || "Legendary Resistance",
          max: 3,
          recharge: entry.cadence === "oncePerShortRest" ? "short" : "long"
        });
      }
      derived.push({
        type: "actionGrant",
        zone: "special",
        name: baseName || "Legendary Resistance",
        resolutionKind: "utility",
        targetScope: "self",
        triggerEvent: "onFailedSave",
        reactionPhase: "preDamage",
        reactionModifierKind: "saveOverride",
        autoSucceedSave: true,
        summary: "Choose to succeed on a failed saving throw",
        cost: { pool: "resource", amount: 1, resourceId: resId },
        resourceId: resId,
        cadence: entry.cadence || "perDay",
        durationSpec: { anchor: "onUse" }
      });
    }
    // Check / multi-domain self-applicable traits (Defiant, Lucky, failed-check rerolls)
    const _isAllyOnlyTrait = /\b(?:give|grant)\s+(?:one|an)\s+ally\b|\bfriendly\s+creature\s+can\s+end\b/i.test(text);
    const _hasExistingCheckGrant = derived.some(d => d && d.type === "actionGrant" && d.triggerEvent && (Array.isArray(d.triggerEvent) ? d.triggerEvent : [d.triggerEvent]).some(ev => ev === "onCheck" || ev === "onFailedCheck"));
    if (!_isAllyOnlyTrait && !_hasExistingCheckGrant) {
      const _hasExplicitTraitUses = (Number.isInteger(entry.usesPerDay) && entry.usesPerDay > 0) || (Number.isInteger(entry.uses) && entry.uses > 0);
      const _defiantMatch = text.match(/\b(?:roll|add)\s+(?:a\s+)?(\d*d\d+)\b[\s\S]{0,30}\bto\s+(?:a|an)\s+(?:(?:attack\s+roll,?\s*)?(?:an?\s+)?(?:ability|skill)\s+check(?:,?\s*or\s+saving\s+throw)?)\b/i);
      const _luckyMatch = /\battack\s+roll,?\s*(?:an?\s+)?(?:ability|skill)\s+check,?\s*or\s+(?:a\s+)?saving\s+throw\b/i.test(text) && /\badditional\s+d20\b/i.test(text);
      const _failCheckRerollMatch = /\bfails?\s+(?:a|an|its|his|her|their|one\s+of\s+these)\s+(?:ability|skill)\s+checks?(?:\s+or\s+saving\s+throws?)?\b[\s\S]{0,120}\breroll\b/i.test(text);
      if (_luckyMatch) {
        const resId = _hasExplicitTraitUses ? _sbLimTraitResId() : ("sb_" + (sbSlug || "statblock") + "_" + _sbSlug(baseName || "lucky"));
        if (!_hasExplicitTraitUses) {
          derived.push({
            type: "resourcePool",
            id: resId,
            name: baseName || "Lucky",
            max: 1,
            recharge: entry.cadence === "oncePerShortRest" ? "short" : "long"
          });
        }
        derived.push({
          type: "actionGrant",
          zone: "special",
          name: baseName || "Lucky",
          summary: text,
          resolutionKind: "utility",
          targetScope: "self",
          triggerEvent: ["onAttack", "onSave", "onCheck"],
          attackerOnly: ["onAttack"],
          reactionPhase: "preDamage",
          reactionModifierKind: "rollModifier",
          cost: { pool: "resource", amount: 1, resourceId: resId },
          resourceId: resId,
          cadence: entry.cadence || "perDay",
          durationSpec: { anchor: "onUse" }
        });
      } else if (_defiantMatch) {
        const hasAtk = /\battack\s+roll\b/i.test(text);
        const hasSave = /\bsaving\s+throw\b/i.test(text);
        const rawDie = _defiantMatch[1].toLowerCase();
        const dieStr = rawDie.startsWith("d") ? "1" + rawDie : rawDie;
        const trigEv = hasAtk && hasSave ? ["onAttack", "onSave", "onCheck"] : (hasSave ? ["onSave", "onCheck"] : "onCheck");
        const resId = _hasExplicitTraitUses ? _sbLimTraitResId() : ("sb_" + (sbSlug || "statblock") + "_" + _sbSlug(baseName || "defiant"));
        if (!_hasExplicitTraitUses) {
          derived.push({
            type: "resourcePool",
            id: resId,
            name: baseName || "Defiant",
            max: 1,
            die: dieStr,
            recharge: entry.cadence === "oncePerShortRest" ? "short" : "long"
          });
        }
        derived.push({
          type: "actionGrant",
          zone: "special",
          name: baseName || "Defiant",
          summary: text,
          resolutionKind: "utility",
          targetScope: "self",
          triggerEvent: trigEv,
          ...(hasAtk && hasSave ? { attackerOnly: ["onAttack"] } : {}),
          bonusDie: dieStr,
          cost: { pool: "resource", amount: 1, resourceId: resId },
          resourceId: resId,
          cadence: entry.cadence || "perDay",
          durationSpec: { anchor: "onUse" }
        });
      } else if (_failCheckRerollMatch) {
        const hasSave = /\bsaving\s+throws?\b/i.test(text);
        const trigEv = hasSave ? ["onFailedSave", "onFailedCheck"] : "onFailedCheck";
        const _ptCostMatch = text.match(/\b(?:expend|spend)\s+(one|a|an|\d+)\s+(force|tech)\s+points?\b/i);
        let _rerollCostObj = null;
        if (_ptCostMatch) {
          const rawAmt = _ptCostMatch[1].toLowerCase();
          const amt = (rawAmt === "one" || rawAmt === "a" || rawAmt === "an") ? 1 : (parseInt(rawAmt, 10) || 1);
          _rerollCostObj = { cost: { pool: _ptCostMatch[2].toLowerCase(), amount: amt } };
        } else if (_hasExplicitTraitUses) {
          _rerollCostObj = { resourceId: _sbLimTraitResId(), cost: { pool: "resource", amount: 1, resourceId: _sbLimTraitResId() } };
        }
        derived.push({
          type: "actionGrant",
          zone: "special",
          name: baseName ? (baseName + " Reroll") : "Check Reroll",
          summary: text,
          resolutionKind: "utility",
          targetScope: "self",
          triggerEvent: trigEv,
          reactionPhase: "preDamage",
          reactionModifierKind: "forcedReroll",
          ...(_rerollCostObj || {}),
          ...(entry.cadence ? { cadence: entry.cadence } : {}),
          durationSpec: { anchor: "onUse" }
        });
      }
    }
    // Broadened 0-HP survival stopper (active & passive voice: "reduces ... to 0 hit points", "is reduced to 0 hit points", "would drop to 0 hit points")
    if (/\b(?:reduces?(?:\s+[^.,;]{1,45})?|is\s+reduced|would\s+(?:be\s+reduced|drop))\s+to\s+0\s+hit\s+points\b[\s\S]{0,240}\b(?:drops?\s+to\s+|reduced\s+to\s+|with\s+|has\s+)?1\s+hit\s+point\s+instead\b/i.test(text)) {
      const hasSave = /\bConstitution\s+saving\s+throw\b/i.test(text);
      const hasExplicitUses = (Number.isInteger(entry.usesPerDay) && entry.usesPerDay > 0) || (Number.isInteger(entry.uses) && entry.uses > 0);
      const resId = hasExplicitUses ? _sbLimTraitResId() : "";
      derived.push({
        type: "zeroHpStopper",
        name: baseName || "Drop to 1 HP",
        mode: hasSave ? "prompt" : "auto",
        ...(resId ? { resourceId: resId } : {}),
        ...(hasSave ? { saveAbility: "Constitution" } : {}),
        note: text
      });
    }
    // Self-referential death saving throw opt-in (strictly reject other-creature, aura, or disintegration traits)
    if (/\bdeath\s+sav(?:ing\s+throws?|es?)\b/i.test(text)) {
      const isNegativeOther =
        /\bwithout\s+making\s+death\s+sav/i.test(text) ||
        /\bdies?\s+immediately\b/i.test(text) ||
        /\bdisintegrat/i.test(text) ||
        /\b(?:enemies|hostile\s+creatures?|allies|friendly\s+creatures?|creatures?\s+within|any\s+number\s+of\s+creatures?|each\s+creature|another\s+creature|other\s+creatures?|the\s+target|a\s+target|a\s+creature\s+(?:is\s+reduced|within))\b/i.test(text) ||
        /\b(?:disadvantage|advantage)\s+on\b[\s\S]{0,60}\bdeath\s+sav/i.test(text) ||
        /\bdeath\s+sav[\s\S]{0,40}\b(?:disadvantage|advantage)\b/i.test(text);
      const isSelfDeathSaves =
        !isNegativeOther &&
        /\b(?:makes?|rolls?|uses?)\s+death\s+sav(?:ing\s+throws?|es?)\b/i.test(text) &&
        (
          /\b(?:when|if)\s+(?:the\s+\w+(?:\s+\w+){0,2}|it|he|she|they|this\s+creature)\s+(?:drops?|is\s+reduced|falls?)\s+to\s+0\s+hit\s+points\b/i.test(text) ||
          /\b(?:when|if)\s+reduced\s+to\s+0\s+hit\s+points\b/i.test(text) ||
          /^\s*(?:the\s+\w+(?:\s+\w+){0,2}|it|he|she|they)\s+makes?\s+death\s+sav/i.test(text) ||
          /\bas\s+a\s+(?:player\s+character|pc)\b/i.test(text) ||
          /\bdoesn['’]t\s+die\s+outright\b/i.test(text) ||
          /\binstead\s+of\s+dying\s+(?:outright|immediately)\b/i.test(text)
        );
      if (isSelfDeathSaves) {
        derived.push({
          type: "combatTrait",
          kind: "usesDeathSaves",
          note: text
        });
      }
    }
    // Special Reaction Pool (e.g., "up to three special reactions, usable only for opportunity attacks")
    const spRxM = text.match(/(?:take|gain|make)\s+(?:up\s+to\s+)?(a|an|one|two|three|four|five|\d+)\s+(?:additional\s+|extra\s+)?special\s+reactions?\b/i) ||
      text.match(/(?:take|gain|make)\s+(?:up\s+to\s+)?(a|an|one|two|three|four|five|\d+)?\s*(?:additional\s+|extra\s+)?reactions?\b[\s\S]{0,80}\b(?:usable\s+)?only\s+for\s+opportunity\s+attacks?\b/i);
    if (spRxM) {
      const count = _sbMaCountToken(spRxM[1]) || 1;
      const isOA = /\bopportunity\s+attacks?\b/i.test(text);
      derived.push({
        type: "combatTrait",
        kind: "specialReactionPool",
        id: "sb_" + (sbSlug || "statblock") + "_" + _sbSlug(baseName || "special-reaction"),
        label: (baseName || "Special Reaction") + (isOA ? " (Opportunity Attack)" : ""),
        scope: isOA ? "opportunityAttack" : "specificAction",
        ...(isOA ? { allowedActions: ["Opportunity Attack"] } : {}),
        count,
        cadence: "perRound",
        maxPerTurn: 1,
        note: text
      });
    } else {
      // Extra general reaction(s) per round (e.g., "can take a second reaction each round", "two reactions per round")
      const exRxM = text.match(/(?:can\s+take|gains?|has)\s+(?:(a\s+second|an?\s+(?:additional|extra))|(one|two|three|four|\d+)\s+(?:additional|extra)|(two|three|four|\d+))\s+reactions?\s+(?:each|per)\s+round\b/i);
      if (exRxM) {
        let extraVal = 1;
        if (exRxM[2]) extraVal = _sbMaCountToken(exRxM[2]) || 1;
        else if (exRxM[3]) extraVal = Math.max(1, (_sbMaCountToken(exRxM[3]) || 2) - 1);
        derived.push({
          type: "combatTrait",
          kind: "extraReactionPerRound",
          value: extraVal,
          maxPerTurn: 1,
          note: text
        });
      }
    }
    // Passive flat damage reduction (e.g., "reduces incoming kinetic and energy damage by 2")
    const drM = text.match(/\breduces?\s+(?:all\s+|any\s+|incoming\s+)?([a-z,\s&]+?)\s+damage(?:\s+(?:it\s+takes|taken|from\s+[^.,;]+))?\s+by\s+(\d+)\b/i);
    const drSubM = !drM ? text.match(/\bsubtracts?\s+(\d+)\s+from\s+(?:any\s+|all\s+|incoming\s+)?([a-z,\s&]+?)\s+damage\b/i) : null;
    if (drM || drSubM) {
      const amount = parseInt(drM ? drM[2] : drSubM[1], 10);
      const damageTypes = _sbParseDamageReductionTypes(drM ? drM[1] : drSubM[2]);
      if (amount > 0 && damageTypes.length) {
        const condM = text.match(/\b(while\s+wearing\s+[^.,;]+|from\s+(?:unenhanced|non-?enhanced|non-?magical)[^.,;]+)\b/i);
        derived.push({
          type: "damageReduction",
          amount,
          damageTypes,
          minDamage: 0,
          ...(condM ? { condition: _sbClean(condM[1]) } : {}),
          note: text
        });
      }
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
      const dtVal = parseInt(dtM[1], 10);
      derived.push({
        type: "combatTrait",
        kind: "damageThreshold",
        value: dtVal,
        note: `Damage threshold ${dtVal}: immune to damage unless a single attack or effect deals at least ${dtVal} damage.`
      });
      derived.push({
        type: "contextualNote",
        surface: "defenses",
        title: name || "Damage Threshold",
        pillLabel: `Damage threshold ${dtVal}`,
        pillTone: "resistance",
        text: `Damage threshold ${dtVal}: immune to damage unless a single attack or effect deals at least ${dtVal} damage.`
      });
    }
    if (/\bpack\s+tactics\b/i.test(name) || /\badvantage\s+on\s+(?:an\s+)?attack\s+rolls?\s+against\s+a\s+creature\s+if\s+at\s+least\s+one\s+of\s+[^.,;]{1,35}\s+allies\s+is\s+within\s+(\d+)\s*(?:feet|ft\.?)\b/i.test(text)) {
      const radM = text.match(/\bwithin\s+(\d+)\s*(?:feet|ft\.?)\b/i);
      derived.push({
        type: "combatTrait",
        kind: "packTactics",
        allyRadiusFeet: radM ? parseInt(radM[1], 10) : 5,
        note: text
      });
    }
    if (/\bsiege\s+monster\b/i.test(name) || /\bdeals?\s+double\s+damage\s+to\s+objects\s+and\s+structures\b/i.test(text)) {
      derived.push({
        type: "combatTrait",
        kind: "siegeMonster",
        note: text
      });
    }
    if (/\bflyby\b/i.test(name) || /\bdoesn['’]t\s+provoke\s+opportunity\s+attacks\s+when\s+(?:it|he|she|they)\s+fl(?:ies|y)\s+out\s+of\b/i.test(text)) {
      derived.push({
        type: "combatTrait",
        kind: "flyby",
        note: text
      });
    }
    const chargeM = text.match(/\bmoves?\s+at\s+least\s+(\d+)\s*(?:feet|ft\.?)\s+straight\s+toward\b/i);
    if (chargeM) {
      derived.push({
        type: "combatTrait",
        kind: "chargePounce",
        minMoveFeet: parseInt(chargeM[1], 10),
        note: text
      });
    }
    // Evasion / Avoidance
    const evaM = text.match(/\bsubjected\s+to\s+an\s+effect\s+that\s+allows\s+[^.,;]{1,40}\s+to\s+make\s+a\s+(?:(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)\s+)?saving\s+throw\s+to\s+take\s+only\s+half\s+damage\b/i);
    if (evaM) {
      const saveAb = evaM[1] ? SB_ABILITY_MAP[evaM[1].toLowerCase()] : "all";
      derived.push({
        type: "combatTrait",
        kind: "evasion",
        saveAbility: saveAb,
        onSuccessMultiplier: 0,
        onFailMultiplier: 0.5,
        note: text
      });
      derived.push({
        type: "contextualNote",
        surface: "defenses",
        title: baseName || "Evasion",
        pillLabel: "0 dmg on save, ½ on fail",
        pillTone: "resistance",
        text
      });
    }
    // Passive retaliation (zero-action/zero-reaction thorns)
    const retM = text.match(/\b(?:whenever|when)\s+a\s+creature\s+(?:within\s+(\d+)\s*(?:feet|ft\.?)\s+)?(touches?\s+[^.,;]{1,30}\s+or\s+hits?\s+[^.,;]{1,30}\s+with\s+a\s+melee\s+attack|hits?\s+[^.,;]{1,30}\s+with\s+a\s+melee\s+attack|hits?\s+[^.,;]{1,30}\s+with\s+an\s+attack)\s*,\s*(?:it|the\s+attacker|the\s+creature)\s+takes?\s+(\d+)(?:\s*\(([^)]+)\))?\s*([a-z]+)\s+damage\b/i);
    if (retM) {
      const trigger = /touches?/i.test(retM[2]) ? "touch" : (/melee/i.test(retM[2]) ? "meleeHit" : "anyHit");
      const maxRangeFeet = retM[1] ? parseInt(retM[1], 10) : undefined;
      const dmgFormula = retM[4] ? _sbClean(retM[4]) : String(parseInt(retM[3], 10));
      const dmgType = _sbNormalizeDamageType(retM[5]) || "psychic";
      const dmgStruct = _sbParseDiceStruct(dmgFormula, dmgType, "damage", false);
      if (dmgStruct) {
        derived.push({
          type: "passiveRetaliation",
          trigger,
          ...(maxRangeFeet ? { maxRangeFeet } : {}),
          damage: dmgStruct,
          note: text
        });
        derived.push({
          type: "contextualNote",
          surface: "defenses",
          title: baseName || "Retaliation",
          pillLabel: `${dmgFormula} ${dmgType} to attacker`,
          pillTone: "bonus",
          text
        });
      }
    }
    // Auto-crit condition (e.g., Assassinate: "any hit ... against a surprised creature is a critical hit")
    const autoCritM = text.match(/\bany\s+hit\s+[^.,;]{1,35}\s+scores?\s+against\s+a\s+(surprised|paralyzed|unconscious)\s+creature\s+is\s+a\s+critical\s+hit\b/i);
    if (autoCritM) {
      derived.push({
        type: "critMod",
        autoCritCondition: autoCritM[1].toLowerCase(),
        note: text
      });
    }
    // Miss-damage trait (e.g., "When she misses with it, the target still takes 5 energy damage.")
    if (parsedOnMiss) {
      derived.push({
        type: "attackDamageMod",
        scope: "melee",
        onMiss: parsedOnMiss,
        note: text
      });
    }
    // Pass 8.D2 DPR parity derivations (maximizeDamage, autoHit, offensive damageMultiplier, alsoAppliesToPowers, HP-threshold when predicates)
    const dprWhen = {};
    if (/\b(?:target|creature)\s+(?:has\s+half\s+(?:of\s+)?its\s+hit\s+points\s+or\s+(?:fewer|less)|is\s+(?:at\s+or\s+below\s+half|below\s+half)\s+(?:of\s+)?its\s+(?:maximum\s+)?hit\s+points)\b/i.test(text)) {
      dprWhen.targetHpHalfOrLess = true;
    } else if (/\b(?:has\s+half\s+(?:of\s+)?its\s+hit\s+points\s+or\s+(?:fewer|less)|at\s+half\s+(?:of\s+)?its\s+(?:maximum\s+)?hit\s+points\s+or\s+(?:fewer|less))\b/i.test(text)) {
      dprWhen.selfHpHalfOrLess = true;
    }
    const dprAlsoPowers = /\b(?:also\s+applies?\s+to\s+(?:force|tech)?\s*powers?|weapon\s+attacks?\s+and\s+(?:force|tech)?\s*powers?|(?:force|tech)\s+powers?\s+(?:it|the\s+[a-z-]+)\s+casts?)\b/i.test(text);
    const hasMaxDmg = /\b(?:deals?\s+maximum\s+damage|use\s+the\s+highest\s+number\s+possible\s+for\s+each\s+die|maximum\s+possible\s+damage)\b/i.test(text);
    const hasMissToHit = /\bturn(?:s)?\s+a\s+miss(?:ed)?(?:\s+attack)?\s+into\s+a\s+hit\b/i.test(text);
    const hasAutoHit = hasMissToHit || /\b(?:automatically\s+hits?|hits?\s+automatically)\b/i.test(text);
    const doubleDmgM = text.match(/\bdeals?\s+double\s+damage(?:\s+to\s+([^.,;]+))?/i);
    if (hasMaxDmg || hasAutoHit || doubleDmgM || (dprAlsoPowers && Object.keys(dprWhen).length > 0)) {
      const adm = { type: "attackDamageMod", scope: "all", note: text };
      if (hasMaxDmg) adm.maximizeDamage = true;
      if (hasAutoHit) adm.autoHit = hasMissToHit ? "missToHit" : true;
      if (doubleDmgM) {
        adm.damageMultiplier = 2;
        const tgtPhrase = String(doubleDmgM[1] || "").toLowerCase();
        const cTypes = [];
        if (/\bdroids?\b/.test(tgtPhrase)) cTypes.push("droid");
        if (/\bconstructs?\b/.test(tgtPhrase)) cTypes.push("construct");
        if (/\bstructures?\b|\bobjects?\b/.test(tgtPhrase)) cTypes.push("structure");
        if (cTypes.length) dprWhen.targetCreatureTypes = cTypes;
      }
      if (dprAlsoPowers) adm.alsoAppliesToPowers = true;
      if (Object.keys(dprWhen).length) adm.when = dprWhen;
      derived.push(adm);
    } else if (dprAlsoPowers) {
      const existingAdm = derived.find(e => e.type === "attackDamageMod");
      if (existingAdm) {
        existingAdm.alsoAppliesToPowers = true;
      } else if (/\b(?:extra|additional|bonus)\s+damage\b|\bdamage\s+rolls?\b/i.test(text)) {
        derived.push({ type: "attackDamageMod", scope: "all", alsoAppliesToPowers: true, note: text });
      }
    }
    // Innate active effect at combat start or permanently active
    const innateStartM = text.match(/\b(?:begins?\s+(?:the\s+)?(?:encounter|combat)\s+with\s+([A-Z][A-Za-z' -]{2,35})\s+active|has\s+([A-Z][A-Za-z' -]{2,35})\s+permanently\s+active|is\s+permanently\s+under\s+the\s+effects?\s+of\s+([A-Z][A-Za-z' -]{2,35}))\b/i);
    if (innateStartM) {
      const rawPow = _sbClean(innateStartM[1] || innateStartM[2] || innateStartM[3]);
      const isPerm = /\bpermanently\b/i.test(innateStartM[0]);
      const usesConc = /\bconcentration\b/i.test(text) && !/\bwithout\s+(?:requiring\s+)?concentration\b/i.test(text);
      const powNames = normalizeStatblockPowerNames(rawPow);
      derived.push({
        type: "innateActiveEffect",
        power: powNames[0] || rawPow,
        permanent: isPerm,
        noConcentration: !usesConc,
        usesConcentration: usesConc,
        activeAtCombatStart: true
      });
    }
    // Concentration advantage (e.g., War Caster)
    if (/\badvantage\s+on\s+Constitution\s+saving\s+throws\s+(?:made\s+)?to\s+maintain\s+concentration\b/i.test(text)) {
      derived.push({
        type: "concentrationMod",
        advantage: true,
        note: text
      });
    }
    // Condition save advantage (e.g., "advantage on saving throws against being frightened")
    const condAdvM = text.match(/\badvantage\s+on\s+saving\s+throws\s+against\s+being\s+(charmed|frightened|poisoned|paralyzed|stunned|restrained)\b/i);
    if (condAdvM) {
      const cond = SB_CONDITION_MAP[condAdvM[1].toLowerCase()] || condAdvM[1].toLowerCase();
      derived.push({
        type: "conditionRule",
        condition: cond,
        mode: "advantage",
        note: text
      });
    }
    // Initiative & first-turn / first-round trait extraction (M7p.58b2 Producer-Parity)
    const traitTiming = _sbExtractCombatTimingFlags(text);
    const hasSurpriseOrTiming = /\bsurprises?\s+a\s+creature\b/i.test(text) || traitTiming.firstTurnOnly || traitTiming.firstRoundOnly;
    if (hasSurpriseOrTiming && /\bhits?\s+(?:it|a\s+creature|a\s+target)\s+with\s+an\s+attack\b/i.test(text)) {
      const extraDmgM = text.match(/\b(?:deals?|takes?)\s+(?:an\s+)?(?:extra|additional)\s+(?:\d+\s*\()?(\d+d\d+(?:\s*[+-]\s*\d+)?)\)?(?:\s+([a-z]+))?\s+damage\b/i);
      if (extraDmgM && !derived.some(e => e && e.type === "attackDamageMod" && e.conditionKind === "surprised")) {
        const dmgFormula = _sbClean(extraDmgM[1]);
        const dmgType = _sbNormalizeDamageType(extraDmgM[2]) || "weapon";
        const dmgStruct = _sbParseDiceStruct(dmgFormula, dmgType, "damage", true);
        const hasExplicitUses = (Number.isInteger(entry.usesPerDay) && entry.usesPerDay > 0) || (Number.isInteger(entry.uses) && entry.uses > 0);
        const resId = hasExplicitUses ? _sbLimTraitResId() : "";
        const timingTags = {
          ...(traitTiming.firstTurnOnly ? { firstTurnOnly: true } : {}),
          ...(traitTiming.firstRoundOnly ? { firstRoundOnly: true } : {})
        };
        if (dmgStruct) {
          derived.push({
            type: "actionGrant",
            zone: "special",
            name: baseName || "Surprise Attack",
            summary: text,
            resolutionKind: "targeted",
            targetScope: "hostile",
            triggerEvent: "onHit",
            triggerScope: "attack",
            attackerOnly: true,
            damage: dmgStruct,
            cadence: entry.cadence || "unlimited",
            durationSpec: { anchor: resId ? "onUse" : "instant" },
            ...(resId ? { resourceId: resId, cost: { pool: "resource", amount: 1, resourceId: resId } } : {}),
            ...timingTags
          });
        }
        derived.push({
          type: "attackDamageMod",
          scope: "weapon",
          extraDice: dmgFormula,
          damageType: dmgType,
          doublesOnCrit: true,
          ...(/\bsurpris/i.test(text) ? { conditionKind: "surprised" } : {}),
          ...(entry.cadence ? { cadence: entry.cadence } : {}),
          label: baseName || "Surprise Attack",
          note: text,
          ...timingTags
        });
      }
    }
    if ((traitTiming.onRollInitiative || traitTiming.onCombatStart) && !derived.some(e => e && e.type === "actionGrant" && (e.triggerEvent === "onRollInitiative" || e.triggerEvent === "onCombatStart"))) {
      const hasExplicitUses = (Number.isInteger(entry.usesPerDay) && entry.usesPerDay > 0) || (Number.isInteger(entry.uses) && entry.uses > 0);
      const resId = hasExplicitUses ? _sbLimTraitResId() : "";
      const initTrigger = traitTiming.onRollInitiative ? "onRollInitiative" : "onCombatStart";
      derived.push({
        type: "actionGrant",
        zone: "special",
        name: baseName || (initTrigger === "onCombatStart" ? "Combat Start Trigger" : "Initiative Trigger"),
        summary: text,
        resolutionKind: "utility",
        targetScope: "self",
        triggerEvent: initTrigger,
        durationSpec: { anchor: "onUse" },
        ...(entry.cadence ? { cadence: entry.cadence } : {}),
        ...(resId ? { resourceId: resId, cost: { pool: "resource", amount: 1, resourceId: resId } } : {})
      });
    }
  }

  // Stamp firstTurnOnly / firstRoundOnly onto eligible derived combat effects across all sections
  const entryTiming = _sbExtractCombatTimingFlags(text);
  if ((entryTiming.firstTurnOnly || entryTiming.firstRoundOnly) && derived.length) {
    for (const ef of derived) {
      if (!ef || (ef.type !== "actionGrant" && ef.type !== "attackDamageMod" && ef.type !== "contextualNote")) continue;
      if (ef.triggerEvent === "onRollInitiative" || ef.triggerEvent === "onCombatStart") continue;
      if (entryTiming.firstTurnOnly && !ef.firstTurnOnly && !ef.firstRoundOnly) ef.firstTurnOnly = true;
      else if (entryTiming.firstRoundOnly && !ef.firstRoundOnly && !ef.firstTurnOnly) ef.firstRoundOnly = true;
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


const SB_MA_NUM_WORDS = Object.freeze({
  a: 1, an: 1, one: 1, once: 1, single: 1,
  two: 2, twice: 2,
  three: 3, thrice: 3,
  four: 4, five: 5, six: 6, seven: 7, eight: 8
});

function _sbMaCountToken(tok) {
  if (tok === null || tok === undefined) return null;
  const low = String(tok).trim().toLowerCase();
  if (/^\d+$/.test(low)) return parseInt(low, 10);
  return SB_MA_NUM_WORDS[low] || null;
}

function _sbMaNorm(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function _sbMaSingular(w) {
  if (w.length <= 3) return w;
  if (w.endsWith("ies")) return w.slice(0, -3) + "y";
  if (w.endsWith("es") && /(sh|ch|x|z|s)es$/.test(w)) return w.slice(0, -2);
  if (w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}

function _sbMaTokens(s) {
  return _sbMaNorm(s).split(/\s+/).filter(Boolean).map(_sbMaSingular);
}

function _sbMaSlug(s, idx) {
  const base = String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 42);
  return base || ("mode_" + (idx + 1));
}

function _sbMaStripLeadSubject(text) {
  const m = String(text || "").match(/^[^,;:.]{0,65}?\b(?:can\s+|may\s+)?(?:makes?|make|uses?|use|casts?|cast|throws?|throw|fires?|fire|takes?|take|attacks?(?=\s+(?:twice|thrice)\b))\s+(.+)$/i);
  return m ? m[1].trim() : String(text || "").trim();
}

function _sbMaCollectRefs(actions, bonusActions, casting) {
  const actList = (Array.isArray(actions) ? actions : []).filter(a => a && !a.isMultiattack && a.name);
  const bonusList = (Array.isArray(bonusActions) ? bonusActions : []).filter(a => a && a.name);
  const powerList = [];
  if (Array.isArray(casting)) {
    for (const c of casting) {
      for (const grp of (c && Array.isArray(c.powers) ? c.powers : [])) {
        for (const p of (Array.isArray(grp.list) ? grp.list : [])) {
          const pname = typeof p === "string" ? p : (p && p.name ? p.name : "");
          if (pname) powerList.push({ name: pname, powerType: c.kind || "force" });
        }
      }
    }
  }
  return { actions: actList, bonusActions: bonusList, powers: powerList };
}

function _sbMaMatchRefName(phrase, refs) {
  const withoutSubj = _sbMaStripLeadSubject(phrase);
  const rawNorm = _sbMaNorm(withoutSubj);
  if (!rawNorm) return null;
  const hasLiteralStrikeRef = refs.actions.some(a => _sbMaNorm(a.name) === "strike") || refs.bonusActions.some(b => _sbMaNorm(b.name) === "strike");
  let protectedNorm = rawNorm.replace(/\bunarmed\s+strikes?\b/g, "unarmed_strike_tok");
  if (hasLiteralStrikeRef) {
    protectedNorm = protectedNorm.replace(/\bstrikes?\b/g, "literal_strike_tok");
  }
  const pClean = protectedNorm
    .replace(/\b(attacks?|strikes?|weapon|melee|ranged|with|its|his|her|their|the|a|an|one|two|three|four|five|six|once|twice|thrice|additional|more|uses?|use|casts?|cast|throws?|throw|fires?|fire|makes?|make|takes?|take|action|of|either|each|can|may|if|available|per|round|while|it|is|only|form|as|bonus|then|and|or|he|she|they)\b/g, " ")
    .replace(/unarmed_strike_tok/g, "unarmed strike")
    .replace(/literal_strike_tok/g, "strike")
    .replace(/\s+/g, " ")
    .trim();
  if (!pClean) return null;
  if (/^(force|tech)?\s*power$/.test(pClean)) return null;

  const pCompact = pClean.replace(/\s+/g, "");
  const pToks = _sbMaTokens(pClean);
  const pOff = /\boff\s*hand\b/.test(rawNorm) || pCompact.includes("offhand");

  const candidates = [
    ...refs.actions.map(a => ({ name: a.name, bonus: 20 })),
    ...refs.powers.map(p => ({ name: p.name, bonus: 10 })),
    ...refs.bonusActions.map(b => ({ name: b.name, bonus: 5 }))
  ];

  let best = null;
  let bestScore = 0;

  for (const cand of candidates) {
    const cFull = String(cand.name || "").toLowerCase();
    const cNorm = _sbMaNorm(cand.name);
    const cCompact = cNorm.replace(/\s+/g, "");
    const cToks = _sbMaTokens(cand.name);
    if (!cNorm) continue;

    const parenM = cFull.match(/\(([^)]+)\)/);
    let parenBonus = 0;
    if (parenM) {
      const pInside = _sbMaNorm(parenM[1]);
      if (pInside && rawNorm.includes(pInside)) parenBonus = 15;
    }

    const cOff = /\boff\s*hand\b/.test(cNorm) || cCompact.includes("offhand");
    if (cOff !== pOff) continue;

    let score = 0;
    if (cNorm === pClean || cCompact === pCompact) {
      score = 100 + cand.bonus + parenBonus;
    } else if (cToks.join(" ") === pToks.join(" ")) {
      score = 95 + cand.bonus + parenBonus;
    } else if (cCompact.length >= 4 && pCompact.includes(cCompact)) {
      score = 82 + cCompact.length + cand.bonus + parenBonus;
    } else if (pCompact.length >= 4 && cCompact.includes(pCompact)) {
      if (/\b(burst|barrage|volley|slam)\b/.test(cNorm) && !/\b(burst|barrage|volley|slam)\b/.test(rawNorm)) {
        score = 45 + pCompact.length;
      } else {
        score = 72 + pCompact.length + cand.bonus + parenBonus;
      }
    } else {
      const overlap = pToks.filter(t => cToks.includes(t) && t.length >= 3);
      if (overlap.length > 0 && overlap.length === pToks.length) {
        score = 68 + overlap.length * 5 + cand.bonus + parenBonus;
      } else if (overlap.length > 0 && overlap.length === cToks.length) {
        score = 62 + overlap.length * 5 + cand.bonus + parenBonus;
      } else if (pClean.includes("fragmentation") && cNorm.includes("frag grenade")) {
        score = 85 + cand.bonus;
      } else if ((pClean === "fist" || pClean === "fists") && (cNorm === "claw" || cNorm === "unarmed strike" || cNorm === "slam")) {
        score = 55;
      } else if ((pClean === "leg" || pClean === "legs") && cNorm.includes("leg")) {
        score = 65;
      } else if (pClean === "sword" && cNorm.includes("sword")) {
        score = 65;
      } else if (pClean === "pistol" && cNorm.includes("pistol")) {
        score = 65;
      } else if (pClean === "blaster" && cNorm.includes("blaster")) {
        score = 65;
      } else if (pClean === "shield" && cNorm.includes("shield")) {
        score = 65;
      } else if (pClean === "detonator" && cNorm.includes("detonator")) {
        score = 65;
      } else if (pClean === "grenade" && cNorm.includes("grenade")) {
        score = 60;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      best = cand.name;
    }
  }
  return bestScore >= 50 ? best : null;
}

function _sbMaCategoryFromPhrase(phrase) {
  const low = String(phrase || "").toLowerCase();
  if (/\bforce\s+power\b/.test(low)) return "forcePower";
  if (/\btech\s+power\b/.test(low)) return "techPower";
  if (/\bcasts?\s+(?:a|one|an)?\s*power\b/.test(low)) return "anyPower";
  if (/\bmelee\b/.test(low)) return "melee";
  if (/\branged\b/.test(low)) return "ranged";
  if (/\b(weapon\s+attacks?|attacks?|strikes?)\b/.test(low)) return "anyAttack";
  return null;
}

function _sbMaStepLabel(step) {
  const c = step.count || 1;
  const prefix = c > 1 ? c + "× " : "";
  const base = step.actionName
    ? step.actionName
    : (Array.isArray(step.actionNames) && step.actionNames.length
      ? step.actionNames.join(" / ")
      : ({
          melee: "Melee Attack",
          ranged: "Ranged Attack",
          forcePower: "Force Power",
          techPower: "Tech Power",
          anyPower: "Power",
          anyAttack: "Attack"
        }[step.category] || "Attack"));
  return prefix + base + (step.optional ? " (opt.)" : "");
}

function _sbMaMergeDuplicateSteps(steps) {
  const merged = [];
  for (const st of steps) {
    if (!st || !(st.count >= 1)) continue;
    const prev = merged.find(m =>
      Boolean(m.optional) === Boolean(st.optional) &&
      (m.conditional || "") === (st.conditional || "") &&
      ((m.actionName && m.actionName === st.actionName) ||
       (m.category && m.category === st.category) ||
       (Array.isArray(m.actionNames) && Array.isArray(st.actionNames) && m.actionNames.join("|") === st.actionNames.join("|")))
    );
    if (prev) prev.count += st.count;
    else merged.push({ ...st });
  }
  return merged;
}

function _sbMaParseBranchSteps(branchText, refs) {
  let cleaned = String(branchText || "").trim().replace(/[.;,]+$/, "").trim();
  if (!cleaned) return [];

  const enumM = cleaned.match(/^.*?\bmakes?\s+(?:one|two|three|four|five|six|seven|eight|\d+)\s+(?:(?:melee|ranged|weapon)\s+)?attacks?\s*[:,]\s*(.+)$/i);
  if (enumM && /\b(one|two|three|four|five|once|twice|thrice|either|\d+)\b/i.test(enumM[1])) {
    cleaned = enumM[1].trim();
  }

  const comboM = cleaned.match(/\bany\s+combination\s+of\s+(one|two|three|four|five|six|\d+)\s+(.+?)\s+and\s+(.+)$/i);
  if (comboM) {
    const cnt = _sbMaCountToken(comboM[1]) || 2;
    const a1 = _sbMaMatchRefName(comboM[2], refs);
    const a2 = _sbMaMatchRefName(comboM[3], refs);
    if (a1 && a2 && a1 !== a2) {
      return [{ actionNames: [a1, a2], count: cnt }];
    }
  }

  const parts = cleaned
    .split(/\s*(?:,\s*and\s+then\s+|\s+and\s+then\s+|,\s*and\s+|\s+and\s+|,\s*(?=(?:one|two|three|four|five|six|once|twice|thrice|a|an|\d+|uses?|casts?|makes?|throws?|fires?|takes?)\b))/i)
    .map(p => p.trim())
    .filter(Boolean);

  const steps = [];
  for (const rawPart of parts) {
    if (/\bas\s+a\s+bonus\s+action\b/i.test(rawPart)) continue;
    const isOpt = /\bif\s+(?:available|it\s+can)\b/i.test(rawPart);
    const part = rawPart.replace(/,?\s*\bif\s+(?:available|it\s+can)\b/gi, "").trim();
    if (!part) continue;

    const afterSubj = _sbMaStripLeadSubject(part);
    let count = null;
    const cntM = afterSubj.match(/\b(one|two|three|four|five|six|seven|eight|once|twice|thrice|\d+)\b/i);
    if (cntM) count = _sbMaCountToken(cntM[1]);
    if (!count) count = 1;

    const castPowerM = part.match(/\bcasts?\s+([A-Z][A-Za-z0-9/\-' ]+?)\s+(once|twice|thrice|\d+\s+times?)\b/);
    if (castPowerM) {
      const matchedPow = _sbMaMatchRefName(castPowerM[1], refs);
      const cPow = _sbMaCountToken(castPowerM[2].replace(/\s+times?$/i, "")) || 1;
      if (matchedPow) {
        steps.push({ actionName: matchedPow, count: cPow, ...(isOpt ? { optional: true } : {}) });
        continue;
      }
    }

    if (/\bor\b/i.test(part)) {
      const stripped = afterSubj
        .replace(/^(?:(?:one|two|three|four|five|six|once|twice|thrice|a|an|\d+)\s+)?(?:(?:weapon|melee|ranged)\s+)?(?:attacks?\s+)?(?:with\s+)?(?:either\s+)?(?:of\s+)?/i, "");
      const rawAlts = stripped.split(/\s*(?:,\s*or\s+|\s+or\s+|,\s*)/i).map(x => x.trim()).filter(Boolean);
      const matchedAlts = [];
      for (const alt of rawAlts) {
        const m = _sbMaMatchRefName(alt, refs);
        if (m && !matchedAlts.includes(m)) matchedAlts.push(m);
      }
      if (matchedAlts.length >= 2) {
        steps.push({ actionNames: matchedAlts, count, ...(isOpt ? { optional: true } : {}) });
        continue;
      }
      if (matchedAlts.length === 1 && /\bgrenade\b/i.test(part)) {
        const allGrenades = refs.actions.filter(a => /\bgrenade\b/i.test(a.name)).map(a => a.name);
        if (allGrenades.length >= 2) {
          steps.push({ actionNames: allGrenades, count, ...(isOpt ? { optional: true } : {}) });
          continue;
        }
      }
      if (/\bmelee\b/i.test(part) && /\branged\b/i.test(part)) {
        steps.push({ category: "anyAttack", count, ...(isOpt ? { optional: true } : {}) });
        continue;
      }
    }

    if (/\bcasts?\s+(?:a|one|an)?\s*force\s+power\b/i.test(part)) {
      steps.push({ category: "forcePower", count, ...(isOpt ? { optional: true } : {}) });
      continue;
    }
    if (/\bcasts?\s+(?:a|one|an)?\s*tech\s+power\b/i.test(part)) {
      steps.push({ category: "techPower", count, ...(isOpt ? { optional: true } : {}) });
      continue;
    }
    if (/\bcasts?\s+(?:a|one|an)?\s*power\b/i.test(part)) {
      steps.push({ category: "anyPower", count, ...(isOpt ? { optional: true } : {}) });
      continue;
    }

    const matched = _sbMaMatchRefName(part, refs);
    if (matched) {
      steps.push({ actionName: matched, count, ...(isOpt ? { optional: true } : {}) });
      continue;
    }

    const cat = _sbMaCategoryFromPhrase(part);
    if (cat) {
      steps.push({ category: cat, count, ...(isOpt ? { optional: true } : {}) });
    }
  }

  return _sbMaMergeDuplicateSteps(steps);
}

function _sbParseMultiattackSpec(rawText, actions, bonusActions, casting) {
  const text = String(rawText || "").replace(/\s+/g, " ").trim();
  if (!text) return { attackCount: 2, multiattackSpec: undefined };
  const refs = _sbMaCollectRefs(actions, bonusActions, casting);
  const cleanedFull = text.replace(/\bIt\s+can(?:'|’)?t\s+make\s+both\s+attacks\s+against\s+the\s+same\s+target\.?/i, "").trim();

  let flatCount = 0;
  const countMatches = [...cleanedFull.matchAll(/\b(one|two|three|four|five|six|seven|eight|twice|thrice|\d+)\s+(?:(?:melee|ranged|weapon|[A-Za-z0-9'\-]+\s+){0,3})?(?:attacks?|strikes?)\b/gi)];
  for (const m of countMatches) {
    const c = _sbMaCountToken(m[1]);
    if (c && c > flatCount) flatCount = c;
  }
  if (!flatCount && /\battacks?\s+twice\b/i.test(cleanedFull)) flatCount = 2;
  if (!flatCount && /\bcasts?\s+.+?\s+twice\b/i.test(cleanedFull)) flatCount = 2;

  const withoutBonusNote = cleanedFull.replace(/\s+and\s+can\s+make\s+(?:one|two|three|\d+)\s+offhand[^.]*as\s+a\s+bonus\s+action\.?/i, ".").trim();
  const isComplex = /\bor\b|\beither\b|\binstead\b|\bcan replace\b|\bmay replace\b|\balternatively\b|\band\b|\bplus\b|\bfollowed by\b|\bthen\b|:|\bforce power\b|\btech power\b|\bcast\b|\bcasts\b|\buse[sd]?\b|\bhalf\b/i.test(withoutBonusNote);

  if (!isComplex) {
    return { attackCount: Math.max(2, flatCount || 2), multiattackSpec: undefined };
  }

  const halfHpM = cleanedFull.match(/^(.+?)\s*(?:,\s*or\s+|\s+while\s+it\s+is\s+above\s+half\s+HP,?\s+and\s+)(.+?)(?:\s+if\s+it\s+has\s+half\s+its\s+hit\s+points\s+or\s+fewer|\s+while\s+below)\.?$/i);
  if (halfHpM) {
    const s1 = _sbMaParseBranchSteps(halfHpM[1], refs);
    let s2 = _sbMaParseBranchSteps(halfHpM[2], refs);
    if (s1.length && s2.length) {
      if (s2.length === 1 && s2[0].category === "anyAttack" && s1.length === 1 && s1[0].actionName) {
        s2 = [{ actionName: s1[0].actionName, count: s2[0].count, conditional: "halfHp" }];
      } else {
        s2 = s2.map(st => ({ ...st, conditional: "halfHp" }));
      }
      const modes = [
        { id: "full_hp", label: s1.map(_sbMaStepLabel).join(" + ") + " (> Half HP)", steps: s1 },
        { id: "half_hp", label: s2.map(_sbMaStepLabel).join(" + ") + " (≤ Half HP)", steps: s2 }
      ];
      const maxC = Math.max(flatCount, ...modes.map(m => m.steps.reduce((acc, st) => acc + st.count, 0)));
      return { attackCount: Math.max(2, maxC), multiattackSpec: { modes } };
    }
  }

  let preludeSteps = [];
  let body = cleanedFull;
  const preludeM = body.match(/^[^.]+?\b(can\s+use|uses?)\s+(?:its|his|her|their)\s+([^.]+?)\.\s*(?:It|He|She|They)\s+then\s+(.+)$/i);
  if (preludeM) {
    const preAct = _sbMaMatchRefName(preludeM[2], refs);
    if (preAct) {
      preludeSteps.push({ actionName: preAct, count: 1, optional: /^can\b/i.test(preludeM[1]) });
      body = preludeM[3].trim();
    }
  }

  let replaceSpec = null;
  const insteadM = body.match(/\.\s*(?:It|He|She|They)\s+can\s+use\s+(?:its|his|her|their)\s+([^.]+?)\s+instead\s+of\s+(?:its|his|her|their)\s+([^.]+?)\.?$/i);
  if (insteadM) {
    const newAct = _sbMaMatchRefName(insteadM[1], refs);
    const oldAct = _sbMaMatchRefName(insteadM[2], refs);
    if (newAct && oldAct) {
      replaceSpec = { kind: "insteadOf", newAct, oldAct };
      body = body.slice(0, insteadM.index).trim();
    }
  } else {
    const repOneM = body.match(/\.\s*(?:It|He|She|They)\s+can\s+replace\s+(?:one|a|an)\s+([^.]*?)\s*with\s+(?:a|an|one\s+use\s+of)?\s*([^.]+?)\.?$/i);
    if (repOneM) {
      const newAct = _sbMaMatchRefName(repOneM[2], refs);
      const oldAct = _sbMaMatchRefName(repOneM[1], refs);
      if (newAct) {
        replaceSpec = { kind: "replaceOne", newAct, oldAct };
        body = body.slice(0, repOneM.index).trim();
      }
    }
  }

  const eachRepM = body.match(/^(.+?),\s*each\s+of\s+which\s+(?:it|he|she|they)\s+can\s+replace\s+with\s+(?:one\s+use\s+of\s+|a\s+|an\s+)?([^.]+?)\.?$/i);
  if (eachRepM) {
    const baseSteps = _sbMaParseBranchSteps(eachRepM[1], refs);
    const altAct = _sbMaMatchRefName(eachRepM[2], refs);
    if (baseSteps.length === 1 && baseSteps[0].actionName && altAct && altAct !== baseSteps[0].actionName) {
      const steps = [...preludeSteps, { actionNames: [baseSteps[0].actionName, altAct], count: baseSteps[0].count }];
      const modes = [{ id: _sbMaSlug(steps.map(_sbMaStepLabel).join("_"), 0), label: steps.map(_sbMaStepLabel).join(" + "), steps }];
      return { attackCount: Math.max(2, baseSteps[0].count), multiattackSpec: { modes } };
    }
  }

  const choseM = body.match(/^(.+?)\s+and\s+can\s+choo?se\s+to\s+make\s+(.+?)\s+or\s+(.+?)\.?$/i);
  if (choseM) {
    const baseSteps = _sbMaParseBranchSteps(choseM[1], refs);
    const opt1Steps = _sbMaParseBranchSteps(choseM[2], refs);
    const opt2Steps = _sbMaParseBranchSteps(choseM[3], refs);
    if (baseSteps.length && opt1Steps.length && opt2Steps.length) {
      const m1Steps = _sbMaMergeDuplicateSteps([...preludeSteps, ...baseSteps, ...opt1Steps]);
      const m2Steps = _sbMaMergeDuplicateSteps([...preludeSteps, ...baseSteps, ...opt2Steps]);
      const modes = [
        { id: _sbMaSlug(m1Steps.map(_sbMaStepLabel).join("_"), 0), label: m1Steps.map(_sbMaStepLabel).join(" + "), steps: m1Steps },
        { id: _sbMaSlug(m2Steps.map(_sbMaStepLabel).join("_"), 1), label: m2Steps.map(_sbMaStepLabel).join(" + "), steps: m2Steps }
      ];
      if (modes[0].id === modes[1].id) modes[1].id += "_2";
      const maxC = Math.max(flatCount, ...modes.map(m => m.steps.reduce((a, s) => a + s.count, 0)));
      return { attackCount: Math.max(2, maxC), multiattackSpec: { modes } };
    }
  }

  const thenOrM = body.match(/^(.+?)\s+and\s+then\s+can\s+make\s+(.+?)\s+or\s+(.+?)\.?$/i);
  if (thenOrM) {
    const baseSteps = _sbMaParseBranchSteps(thenOrM[1], refs);
    const opt1Steps = _sbMaParseBranchSteps(thenOrM[2], refs);
    const opt2Steps = _sbMaParseBranchSteps(thenOrM[3], refs);
    if (baseSteps.length && opt1Steps.length && opt2Steps.length) {
      const m1Steps = _sbMaMergeDuplicateSteps([...preludeSteps, ...baseSteps, ...opt1Steps]);
      const m2Steps = _sbMaMergeDuplicateSteps([...preludeSteps, ...baseSteps, ...opt2Steps]);
      const modes = [
        { id: _sbMaSlug(m1Steps.map(_sbMaStepLabel).join("_"), 0), label: m1Steps.map(_sbMaStepLabel).join(" + "), steps: m1Steps },
        { id: _sbMaSlug(m2Steps.map(_sbMaStepLabel).join("_"), 1), label: m2Steps.map(_sbMaStepLabel).join(" + "), steps: m2Steps }
      ];
      if (modes[0].id === modes[1].id) modes[1].id += "_2";
      const maxC = Math.max(flatCount, ...modes.map(m => m.steps.reduce((a, s) => a + s.count, 0)));
      return { attackCount: Math.max(2, maxC), multiattackSpec: { modes } };
    }
  }

  const itThenM = body.match(/^([^.]+)\.\s*(?:It|He|She|They)\s+then\s+makes?\s+(.+?)\.?$/i);
  if (itThenM) {
    const baseSteps = _sbMaParseBranchSteps(itThenM[1], refs);
    const tailSteps = _sbMaParseBranchSteps(itThenM[2], refs);
    if (baseSteps.length && tailSteps.length) {
      const merged = _sbMaMergeDuplicateSteps([...preludeSteps, ...baseSteps, ...tailSteps]);
      const modes = [{ id: _sbMaSlug(merged.map(_sbMaStepLabel).join("_"), 0), label: merged.map(_sbMaStepLabel).join(" + "), steps: merged }];
      const maxC = Math.max(flatCount, merged.reduce((a, s) => a + s.count, 0));
      return { attackCount: Math.max(2, maxC), multiattackSpec: { modes } };
    }
  }

  let rawBranches = body.split(/\s*(?:\.\s*Alternatively,?\s*|;\s*or\s+)/i).map(s => s.trim()).filter(Boolean);
  const expandedBranches = [];
  for (const rb of rawBranches) {
    if (/:\s*/.test(rb) && !/\bor\s+(?:it|he|she|they|casts?|makes?|uses?|takes?|fires?)\b/i.test(rb)) {
      expandedBranches.push(rb);
      continue;
    }
    if (/\band\s+(?:uses?|fires?|throws?)\b/i.test(rb) && !/,\s*or\s+(?:it|he|she|they|casts?|makes?|fires?)\b/i.test(rb)) {
      expandedBranches.push(rb);
      continue;
    }
    const subParts = rb.split(/\s*,?\s+\bor\b\s+(?=(?:it|he|she|they|casts?|makes?|uses?|takes?|fires?|throws?|one|two|three|four|five|six|\d+)\b)/i);
    if (subParts.length > 1) {
      const looksLikeTopLevel = subParts.every(sp => sp.length >= 4) && !/\b(?:and|either)\s*$/i.test(subParts[0]);
      if (looksLikeTopLevel) {
        expandedBranches.push(...subParts.map(s => s.trim()));
        continue;
      }
    }
    expandedBranches.push(rb);
  }

  const modes = [];
  const usedIds = new Set();
  const pushMode = steps => {
    const merged = _sbMaMergeDuplicateSteps(steps);
    if (!merged.length) return;
    const label = merged.map(_sbMaStepLabel).join(" + ");
    let id = _sbMaSlug(label, modes.length);
    let n = 2;
    while (usedIds.has(id)) { id = _sbMaSlug(label, modes.length) + "_" + (n++); }
    usedIds.add(id);
    modes.push({ id, label, steps: merged });
  };

  for (const br of expandedBranches) {
    const brSteps = _sbMaParseBranchSteps(br, refs);
    if (!brSteps.length) continue;
    const fullSteps = [...preludeSteps, ...brSteps];
    pushMode(fullSteps);

    if (replaceSpec) {
      if (replaceSpec.kind === "insteadOf") {
        const replaced = fullSteps.map(st =>
          st.actionName === replaceSpec.oldAct ? { ...st, actionName: replaceSpec.newAct } : { ...st }
        );
        pushMode(replaced);
      } else if (replaceSpec.kind === "replaceOne") {
        const idx = fullSteps.findIndex(st =>
          (replaceSpec.oldAct && st.actionName === replaceSpec.oldAct) ||
          (!replaceSpec.oldAct && st.count >= 2 && (st.actionName || st.category))
        );
        if (idx >= 0) {
          const nextSteps = fullSteps.map(st => ({ ...st }));
          if (nextSteps[idx].count > 1) {
            nextSteps[idx].count -= 1;
            nextSteps.push({ actionName: replaceSpec.newAct, count: 1 });
          } else {
            nextSteps[idx] = { actionName: replaceSpec.newAct, count: 1 };
          }
          pushMode(nextSteps);
        }
      }
    }
  }

  if (modes.length === 1 && modes[0].steps.length === 1 && !modes[0].steps[0].actionNames && !modes[0].steps[0].optional && !modes[0].steps[0].conditional && modes[0].steps[0].category !== "forcePower" && modes[0].steps[0].category !== "techPower" && modes[0].steps[0].category !== "anyPower") {
    return { attackCount: Math.max(2, flatCount || modes[0].steps[0].count || 2), multiattackSpec: undefined };
  }

  const maxC = Math.max(flatCount || 0, ...modes.map(m => m.steps.reduce((a, s) => a + s.count, 0)));
  return {
    attackCount: Math.max(2, maxC || 2),
    multiattackSpec: modes.length ? { modes } : undefined
  };
}

function _sbApplyDefaultLegendaryResistanceUses(entry, warnings = null) {
  if (!entry || typeof entry !== "object") return;
  const nameStr = String(entry.name || "");
  const textStr = String(entry.text || "");
  const isLr = /\blegendary\s+resistance\b/i.test(nameStr) ||
    /\bfails?\s+a\s+saving\s+throw\b[\s\S]{0,120}\bchoose\s+to\s+succeed\s+instead\b/i.test(textStr);
  if (!isLr) return;
  const hasExplicit =
    (Number.isInteger(entry.usesPerDay) && entry.usesPerDay > 0) ||
    (Number.isInteger(entry.uses) && entry.uses > 0) ||
    (Number.isInteger(entry.rechargeMin) && entry.rechargeMin > 0) ||
    entry.cadence === "oncePerShortRest" ||
    entry.cadence === "oncePerLongRest" ||
    entry.cadence === "recharge" ||
    (Array.isArray(entry.effects) && entry.effects.some(e => e && e.type === "resourcePool"));
  if (hasExplicit) return;
  entry.cadence = "perDay";
  entry.usesPerDay = 3;
  entry.usesDefaulted = true;
  if (Array.isArray(warnings)) {
    const msg = "Legendary Resistance had no explicit uses; defaulted to 3/day.";
    if (!warnings.includes(msg)) warnings.push(msg);
  }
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

  const sbSlug = _sbSlug(raw.id || raw.name);
  const maRefs = _sbMaCollectRefs(actions, bonusActions, normalizedCasting);
  if (traits) traits.forEach((tr, idx) => {
    _sbApplyDefaultLegendaryResistanceUses(tr, warnings);
    _sbDeriveEntryEffects(tr, "trait", sbSlug, idx, maRefs);
  });
  actions.forEach((act, actIdx) => {
    if (/^multiattack\b/i.test(act?.name || "")) act.isMultiattack = true;
    if (act && act.isMultiattack) {
      const derivedMa = _sbParseMultiattackSpec(act.text || act.description || "", actions, bonusActions, normalizedCasting);
      if (!(Number.isFinite(Number(act.attackCount)) && Number(act.attackCount) >= 1)) {
        act.attackCount = derivedMa.attackCount;
      }
      if (!act.multiattackSpec && derivedMa.multiattackSpec) {
        act.multiattackSpec = derivedMa.multiattackSpec;
      }
    }
    _sbDeriveEntryEffects(act, "action", sbSlug, actIdx, maRefs);
  });
  if (bonusActions) bonusActions.forEach((ba, idx) => _sbDeriveEntryEffects(ba, "bonusAction", sbSlug, idx, maRefs));
  if (reactions) reactions.forEach((rx, idx) => _sbDeriveEntryEffects(rx, "reaction", sbSlug, idx, maRefs));

  const legendaryNorm = raw.legendary ? structuredClone(raw.legendary) : undefined;
  if (legendaryNorm && Array.isArray(legendaryNorm.actions)) {
    legendaryNorm.actions.forEach((la, idx) => _sbDeriveEntryEffects(la, "legendary", sbSlug, idx, maRefs));
  }
  const lairNorm = raw.lair ? structuredClone(raw.lair) : undefined;
  if (lairNorm && Array.isArray(lairNorm.actions)) {
    lairNorm.actions.forEach((la, idx) => _sbDeriveEntryEffects(la, "lair", sbSlug, idx, maRefs));
  }

  const topEffects = Array.isArray(raw.effects) && raw.effects.length ? structuredClone(raw.effects) : [];
  const qualDefs = _sbDeriveQualifiedDefenseEffects(dmgRes, dmgImm, dmgVuln, topEffects);
  if (qualDefs.length) topEffects.push(...qualDefs);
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
    ...(raw.crMissing === true ? { crMissing: true } : {}),
    ...(Number.isInteger(raw.crInferredFromLevel) && raw.crInferredFromLevel >= 1 && raw.crInferredFromLevel <= 20 ? { crInferredFromLevel: raw.crInferredFromLevel } : {}),
    scores,
    ...(normalizedCasting?.length ? { casting: normalizedCasting } : {}),
    ...(traits?.length ? { traits } : {}),
    actions,
    ...(bonusActions?.length ? { bonusActions } : {}),
    ...(reactions?.length ? { reactions } : {}),
    ...(legendaryNorm ? { legendary: legendaryNorm } : {}),
    ...(lairNorm ? { lair: lairNorm } : {}),
    ...(raw.audited === true ? { audited: true } : {}),
    ...(raw.usesDeathSaves === true ? { usesDeathSaves: true } : {}),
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
    ...(m.usesDeathSaves === true ? { usesDeathSaves: true } : {}),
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
    if (ov.usesDefaulted === true) entry.usesDefaulted = true;
    if (ov.reactionKind) entry.reactionKind = ov.reactionKind;
    if (ov.isMultiattack !== undefined) entry.isMultiattack = ov.isMultiattack;
    if (ov.attackCount !== undefined) entry.attackCount = ov.attackCount;
    if (ov.multiattackSpec) entry.multiattackSpec = structuredClone(ov.multiattackSpec);
    if (ov.cost !== undefined) entry.cost = ov.cost;
    if (ov.resolutionKind) entry.resolutionKind = ov.resolutionKind;
    if (ov.targetScope) entry.targetScope = _sbCanonicalTargetScope(ov.targetScope);
    if (Array.isArray(ov.standardActionIds) && ov.standardActionIds.length) entry.standardActionIds = ov.standardActionIds.slice();
    if (ov.standardActionId) entry.standardActionId = ov.standardActionId;
    if (ov.delegateTo) entry.delegateTo = ov.delegateTo;
    if (ov.delegateActionName) entry.delegateActionName = ov.delegateActionName;
    if (Array.isArray(ov.delegateActionNames) && ov.delegateActionNames.length) entry.delegateActionNames = [...ov.delegateActionNames];
    if (ov.delegatePowerFilter) entry.delegatePowerFilter = structuredClone(ov.delegatePowerFilter);
    if (ov.aoe) entry.aoe = structuredClone(ov.aoe);
    if (ov.save) entry.save = structuredClone(ov.save);
    if (ov.damage) entry.damage = structuredClone(ov.damage);
    if (Array.isArray(ov.riders) && ov.riders.length) entry.riders = structuredClone(ov.riders);
    if (ov.onMiss) entry.onMiss = structuredClone(ov.onMiss);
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
  if (meta.crMissing === true) sb.crMissing = true;
  if (Number.isInteger(meta.crInferredFromLevel) && meta.crInferredFromLevel >= 1 && meta.crInferredFromLevel <= 20) {
    sb.crInferredFromLevel = meta.crInferredFromLevel;
  }
  if (meta.audited === true) sb.audited = true;
  if (meta.usesDeathSaves === true) sb.usesDeathSaves = true;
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
  let activeSharedPool = null;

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
    const sharedMeta = (activeSharedPool && activeSharedPool.section === targetSec && !cadenceMeta.usesPerDay && !cadenceMeta.uses && !cadenceMeta.rechargeMin)
      ? { sharedResourceId: activeSharedPool.id }
      : {};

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
      reactions.push({ name: cleanRxName, text, reactionKind: isSpecialRx ? "special" : "standard", ...cadenceMeta, ...sharedMeta });
    } else if (targetSec === "bonus") {
      const atk = _sbParseAttack(text);
      bonusActions.push({ name: entryName, text, ...cadenceMeta, ...sharedMeta, ...(atk ? { attack: atk } : {}) });
    } else if (targetSec === "actions") {
      const atk = _sbParseAttack(text);
      const isMulti = /^multiattack\b/i.test(entryName);
      actions.push({ name: entryName, text, ...(isMulti ? { isMultiattack: true } : {}), ...cadenceMeta, ...sharedMeta, ...(atk ? { attack: atk } : {}) });
    } else if (targetSec === "component" && curComp) {
      const atk = _sbParseAttack(text);
      if (atk || /attack|fire|move|action/i.test(text.slice(0, 80))) {
        curComp.actions.push({ name: entryName, text, ...cadenceMeta, ...(atk ? { attack: atk } : {}) });
      } else {
        curComp.traits.push({ name: entryName, text, ...cadenceMeta });
      }
    } else {
      traits.push({ name: entryName, text, ...cadenceMeta, ...sharedMeta, ...(isNoAction ? { noAction: true } : {}) });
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
      if (secLow === "traits" || secLow === "features" || secLow === "special traits") { flushPending(); activeSharedPool = null; section = "traits"; continue; }
      if (secLow === "actions") { flushPending(); activeSharedPool = null; section = "actions"; continue; }
      if (secLow === "bonus actions") { flushPending(); activeSharedPool = null; section = "bonus"; continue; }
      if (secLow === "reactions") { flushPending(); activeSharedPool = null; section = "reactions"; continue; }
      if (secLow === "legendary actions") { flushPending(); activeSharedPool = null; section = "legendary"; if (!legendary) legendary = { count: 3, intro: "", actions: [] }; continue; }
      if (secLow === "lair actions") { flushPending(); activeSharedPool = null; section = "lair"; if (!lair) lair = { initiativeCount: 20, actions: [] }; continue; }
      if (secLow === "regional effects") { flushPending(); activeSharedPool = null; section = "regional"; if (!lair) lair = { initiativeCount: 20, actions: [] }; continue; }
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
    } else if ((section === "actions" || section === "bonus" || section === "reactions" || section === "traits") && line) {
      const cleanNote = _sbCleanProse(line);
      const sharedM = cleanNote.match(/\b(\d+)\s+shared\s+uses?\s*(?:per\s+|\/\s*)?(day|long\s+rest|short\s+or\s+long\s+rest|short\s+rest|rest)\b(?:\s+of\s+([A-Z][A-Za-z0-9'’\- ]+?))?(?:\s+(?:for|between|among|across)\b|\s*[:.]|$)/i) ||
        cleanNote.match(/\bshares?\s+(\d+)\s+uses?\s*(?:per\s+|\/\s*)?(day|long\s+rest|short\s+or\s+long\s+rest|short\s+rest|rest)\b(?:\s+of\s+([A-Z][A-Za-z0-9'’\- ]+?))?(?:\s+(?:for|between|among|across)\b|\s*[:.]|$)/i);
      if (sharedM) {
        const maxUses = parseInt(sharedM[1], 10);
        const recharge = /short/i.test(sharedM[2]) ? "short" : "long";
        const poolName = _sbClean((sharedM[3] || "").replace(/[:.]+$/, "")) || "Shared Uses";
        const poolId = "sb_" + _sbSlug(sb.name) + "_" + _sbSlug(poolName);
        if (maxUses > 0 && !extraEffects.some(e => e.type === "resourcePool" && e.id === poolId)) {
          extraEffects.push({ type: "resourcePool", id: poolId, name: poolName, max: maxUses, recharge });
        }
        activeSharedPool = { id: poolId, name: poolName, max: maxUses, recharge, section };
      } else if (cleanNote && section !== "traits") {
        sectionNotes.push(cleanNote);
      }
    }
  }
  flushPending();

  // Infer CR, XP, and Proficiency Bonus for leveled NPCs/casters without a Challenge line, and persist CR-status metadata
  if (!hasChallenge && !mdMeta) {
    let inferredLevel = Number.isInteger(npcLevel) && npcLevel >= 1 && npcLevel <= 20 ? npcLevel : null;
    let inferredSource = inferredLevel ? "subtitle" : null;
    if (!inferredLevel && casting.length) {
      let maxCl = null;
      for (const blk of casting) {
        const cl = Number(blk?.casterLevel);
        if (Number.isInteger(cl) && cl >= 1 && cl <= 20 && (maxCl === null || cl > maxCl)) {
          maxCl = cl;
        }
      }
      if (maxCl !== null) {
        inferredLevel = maxCl;
        inferredSource = "caster level";
      }
    }
    if (inferredLevel) {
      const ci = _sbParseCR(String(inferredLevel));
      sb.cr = ci.cr;
      sb.crNumeric = ci.crNumeric;
      sb.xp = ci.xp;
      sb.proficiencyBonus = ci.proficiencyBonus;
      sb.crMissing = true;
      sb.crInferredFromLevel = inferredLevel;
      const ord = inferredLevel === 1 ? "1st" : inferredLevel === 2 ? "2nd" : inferredLevel === 3 ? "3rd" : `${inferredLevel}th`;
      if (Array.isArray(warnings)) {
        warnings.push(`No Challenge line found; inferred CR ${ci.cr} (${ci.xp.toLocaleString("en-US")} XP, Proficiency Bonus +${ci.proficiencyBonus}) from ${ord}-level ${inferredSource}.`);
      }
    } else {
      sb.crMissing = true;
      if (Array.isArray(warnings)) {
        warnings.push("No Challenge line found; defaulted CR to 0 (Proficiency Bonus +2) and marked CR as unconfirmed.");
      }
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

const SB_PDF_HEADER_LABELS = [
  "Armor Class", "Hit Points", "Speed", "Saving Throws", "Skills",
  "Damage Vulnerabilities", "Damage Resistances", "Damage Immunities",
  "Condition Immunities", "Senses", "Languages", "Challenge", "Initiative"
];
const SB_PDF_HEADER_LABEL_RX = new RegExp("^(" + SB_PDF_HEADER_LABELS.map(l => l.replace(/\s+/g, "\\s+")).join("|") + ")\\s*:?\\s*(.*)$", "i");
const SB_PDF_SECTION_RX = /^(Traits|Features|Special\s+Traits|Actions|Bonus\s+Actions|Reactions|Legendary\s+Actions|Lair\s+Actions|Regional\s+Effects)\s*:?$/i;
const SB_PDF_ABILITY_RX = /^(STR|DEX|CON|INT|WIS|CHA)$/i;
const SB_PDF_SUBTITLE_RX = /^(Tiny|Small|Medium|Large|Huge|Gargantuan)\s+[a-z]/i;

function _sbLooksLikeVerticalPdfText(rawText) {
  const txt = String(rawText || "").replace(/\r\n/g, "\n").trim();
  if (!txt) return false;
  // Already markdown or Fisto's Codex
  if (/\*\*\s*(?:Armor\s+Class|Hit\s+Points)\s*\*\*/i.test(txt) || /^\|\s*STR\s*\|\s*DEX\s*\|/im.test(txt)) return false;
  const hasAC = /^\s*Armor\s+Class\s*:?(?:\s+\d+|\s*\n\s*\d+)/im.test(txt);
  const hasHP = /^\s*Hit\s+Points\s*:?(?:\s+\d+|\s*\n\s*\d+)/im.test(txt);
  const hasVertStats = /^\s*STR\s*\n\s*\d+/im.test(txt) && /^\s*DEX\s*\n\s*\d+/im.test(txt) && /^\s*CON\s*\n\s*\d+/im.test(txt);
  return Boolean((hasAC && hasHP) || (hasAC && hasVertStats) || (hasHP && hasVertStats));
}

function _sbTitleCaseAllCaps(line) {
  const clean = _sbClean(line);
  if (!clean) return clean;
  if (clean === clean.toUpperCase() && /[A-Z]{3,}/.test(clean)) {
    return clean.split(/\s+/).map(w => {
      if (/[0-9\-]/.test(w) || w.length <= 2) return w;
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    }).join(" ");
  }
  return clean;
}

function _sbIsPdfEntryTitleLine(line) {
  const s = _sbClean(line);
  if (!s || s.length > 72) return false;
  // Must end with period (standalone title line like "Force Resistance." or "Conquering Presence (1/Day).")
  if (!/\.$/.test(s)) return false;
  if (/^(?:Hit|Melee|Ranged|At|While|When|If|On|Each|One|The|It|He|She|They|A|An)\b/.test(s) && /\s/.test(s)) return false;
  const core = s.replace(/\.$/, "").replace(/\s*\([^)]+\)\s*$/, "").trim();
  if (!core || core.length > 52) return false;
  const words = core.split(/\s+/);
  if (words.length < 1 || words.length > 6) return false;
  const smallWords = new Set(["of", "the", "a", "an", "in", "on", "to", "for", "and", "or", "with", "by", "from"]);
  return words.every((w, idx) => {
    if (idx > 0 && smallWords.has(w.toLowerCase())) return true;
    return /^[A-Z][A-Za-z0-9'’\-]*$/.test(w);
  });
}

function _sbSplitInlinePdfEntry(line) {
  const s = _sbClean(line);
  if (!s || s.length < 12) return null;
  const m = s.match(/^([A-Z][A-Za-z0-9'’\-]+(?:\s+(?:[A-Z][A-Za-z0-9'’\-]+|of|the|a|an|in|on|to|for|and|or|with|by)){0,5}(?:\s*\([^)]+\))?)\.\s+([A-Z].+)$/);
  if (!m) return null;
  if (!_sbIsPdfEntryTitleLine(m[1] + ".")) return null;
  return { title: _sbClean(m[1]), body: _sbClean(m[2]) };
}

function _sbNormalizeVerticalPdfText(rawText) {
  const rawLines = String(rawText || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const lines = rawLines.map(l => _sbClean(l)).filter(Boolean);
  if (!lines.length) return String(rawText || "");

  const out = [];
  let i = 0;

  // 1. Header lines before first stat label (Title, optional role/descriptor, size/type/alignment subtitle)
  const preHeader = [];
  while (i < lines.length && !SB_PDF_HEADER_LABEL_RX.test(lines[i]) && !SB_PDF_ABILITY_RX.test(lines[i])) {
    preHeader.push(lines[i]);
    i++;
  }
  if (preHeader.length) {
    const title = _sbTitleCaseAllCaps(preHeader[0]);
    out.push("## " + title);
    const subIdx = preHeader.findIndex((l, idx) => idx > 0 && SB_PDF_SUBTITLE_RX.test(l));
    if (subIdx > 0) {
      out.push("*" + preHeader[subIdx] + "*");
    } else if (preHeader.length > 1) {
      out.push("*" + preHeader[preHeader.length - 1] + "*");
    }
  } else {
    out.push("## Imported Statblock");
  }

  // 2. Parse header stats, vertical ability table, sections, and entries
  let inBody = false;
  let curEntryTitle = "";
  let curEntryTokens = [];
  const flushPdfEntry = () => {
    if (!curEntryTitle) return;
    const body = curEntryTokens.join(" ").replace(/\s+/g, " ").trim();
    out.push("***" + curEntryTitle + ".***" + (body ? " " + body : ""));
    curEntryTitle = "";
    curEntryTokens = [];
  };

  while (i < lines.length) {
    const line = lines[i];

    // Section heading (ACTIONS, BONUS ACTIONS, REACTIONS, LEGENDARY ACTIONS, etc.)
    const secM = line.match(SB_PDF_SECTION_RX);
    if (secM) {
      flushPdfEntry();
      inBody = true;
      const rawSec = _sbClean(secM[1]).toLowerCase();
      const canonSec = rawSec.replace(/\b\w/g, c => c.toUpperCase());
      out.push("### " + canonSec);
      i++;
      continue;
    }

    // Vertical 6-ability block (STR / 20 (+5) / DEX / 11 (+0) ...)
    if (!inBody && SB_PDF_ABILITY_RX.test(line)) {
      const abVals = {};
      let j = i;
      while (j < lines.length && SB_PDF_ABILITY_RX.test(lines[j])) {
        const ab = lines[j].toUpperCase();
        j++;
        if (j < lines.length && /^\d+(?:\s*\([+-]?\d+\))?$/.test(lines[j])) {
          let val = lines[j];
          j++;
          if (j < lines.length && /^\([+-]?\d+\)$/.test(lines[j])) {
            val += " " + lines[j];
            j++;
          }
          abVals[ab] = val;
        }
      }
      if (Object.keys(abVals).length >= 6) {
        out.push("| STR | DEX | CON | INT | WIS | CHA |");
        out.push("| --- | --- | --- | --- | --- | --- |");
        out.push(`| ${abVals.STR || "10 (+0)"} | ${abVals.DEX || "10 (+0)"} | ${abVals.CON || "10 (+0)"} | ${abVals.INT || "10 (+0)"} | ${abVals.WIS || "10 (+0)"} | ${abVals.CHA || "10 (+0)"} |`);
        i = j;
        continue;
      }
    }

    // Vertical or same-line header stat label
    const hdrM = !inBody ? line.match(SB_PDF_HEADER_LABEL_RX) : null;
    if (hdrM) {
      const label = _sbClean(hdrM[1]).replace(/\b\w/g, c => c.toUpperCase());
      let val = _sbClean(hdrM[2]);
      i++;
      if (!val && i < lines.length && !SB_PDF_HEADER_LABEL_RX.test(lines[i]) && !SB_PDF_ABILITY_RX.test(lines[i]) && !SB_PDF_SECTION_RX.test(lines[i])) {
        val = lines[i];
        i++;
      }
      out.push(`**${label}** ${val}`);
      if (/^challenge$/i.test(label)) inBody = true;
      continue;
    }

    // Body traits/actions: detect standalone title line ("Force Resistance.") or inline ("Force Resistance. the creature has...")
    if (_sbIsPdfEntryTitleLine(line)) {
      flushPdfEntry();
      inBody = true;
      curEntryTitle = line.replace(/\.$/, "").trim();
      i++;
      continue;
    }
    const inlineEnt = _sbSplitInlinePdfEntry(line);
    if (inlineEnt) {
      flushPdfEntry();
      inBody = true;
      curEntryTitle = inlineEnt.title;
      curEntryTokens.push(inlineEnt.body);
      i++;
      continue;
    }

    inBody = true;
    if (curEntryTitle) {
      curEntryTokens.push(line);
    } else {
      out.push(line);
    }
    i++;
  }
  flushPdfEntry();
  return out.join("\n");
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
  if (_sbLooksLikeVerticalPdfText(txt)) {
    return "pdf-text";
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
    const rawStr = format === "pdf-text" ? _sbNormalizeVerticalPdfText(String(input || "")) : String(input || "");
    const clean = _sbStripFistoMarkup(rawStr);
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
    "pdf-text": "PDF / Plain-Text Statblock",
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

function _isGmStatblockImportMode() {
  return getAppMode() === "gm" && !_sbImportOnImport;
}

function _finishGmStatblockSave(statblocks, sourceFilenames, opts = {}) {
  const list = Array.isArray(statblocks) ? statblocks.filter(Boolean) : [];
  if (!list.length) return { createdSlots: [], added: [] };
  const charObjs = list.map((sb, i) => statblockToCharacter(sb, { filename: (sourceFilenames && sourceFilenames[i]) || "" }));
  const createdSlots = createCharacterSlotsBatch(charObjs, {
    activate: false,
    render: false,
    recordUndo: false
  });
  let addRes = { added: [], encounterName: "" };
  if (opts.addToEncounter && typeof addImportedStatblocksToGmEncounter === "function") {
    addRes = addImportedStatblocksToGmEncounter(list);
  }
  const count = list.length;
  const label = count === 1 ? list[0].name : (count + " statblocks");
  const msg = addRes.added.length
    ? ("Imported " + label + " and added to " + (addRes.encounterName || "encounter") + ".")
    : ("Imported " + label + " to library.");
  if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  showGmWorkspaceNotice(msg);
  restoreDialogFocus(opts.trigger || null, getElementById("gmImportStatblockBtn") || getElementById("modeGmBtn"));
  return { createdSlots, added: addRes.added, message: msg };
}

function _isStatblockBatchMode() {
  return Boolean(_sbImportDraft && Array.isArray(_sbImportDraft.statblocks) && _sbImportDraft.statblocks.length > 1 && !_sbImportOnImport);
}

function _handoffStatblockImportToCreator(targetIdx) {
  const dlg = getElementById("statblockImportModal");
  if (!dlg || !_sbImportDraft || !_sbImportDraft.statblocks[targetIdx]) return;
  const gmMode = _isGmStatblockImportMode();
  const addToEnc = gmMode && Boolean(getElementById("sbImportAddToEnc")?.checked && !getElementById("sbImportAddToEncWrap")?.hidden);
  const customImport = _sbImportOnImport;
  const customCancel = _sbImportOnCancel;
  const customActionLabel = _sbImportActionLabel;
  const origTrigger = dlg._trigger || document.activeElement || null;
  const sourceFilename = _sbImportDraft.sourceFilenames?.[targetIdx] || _sbImportDraft.filename || "";
  _sbImportOnImport = null;
  _sbImportOnCancel = null;
  _sbImportActionLabel = "";
  const hasCurrent = Boolean(typeof app !== "undefined" && app.character);
  const newSlotEl = getElementById("sbImportNewSlot");
  const asNewSlot = gmMode || !hasCurrent || !newSlotEl || newSlotEl.closest("#sbImportNewSlotWrap")?.hidden || Boolean(newSlotEl.checked);
  const gmSaveCallback = gmMode
    ? (savedSb => _finishGmStatblockSave([savedSb], [sourceFilename], { addToEncounter: addToEnc, trigger: origTrigger }))
    : customImport;
  const handoff = buildStatblockImportEditHandoff(_sbImportDraft, targetIdx, {
    asNewSlot,
    onSave: gmSaveCallback,
    onCancel: customCancel,
    actionLabel: gmMode ? (addToEnc ? "Save & add to encounter" : "Save to library") : customActionLabel
  });
  if (!handoff) return;
  dlg._skipTriggerFocus = true;
  dlg.close();
  openStatblockCreatorShell(origTrigger, handoff);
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
  const tryFocus = el => focusVisibleElement(el);
  const esc = v => escapeCssAttrValue(v);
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
      <button type="button" id="closeStatblockImport" class="dialogClose" aria-label="Close statblock importer"><svg class="dialogCloseIcon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M4 4L12 12M12 4L4 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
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
      <label id="sbImportAddToEncWrap" class="sbImportCheck" hidden>
        <input type="checkbox" id="sbImportAddToEnc" checked>
        <span id="sbImportAddToEncLabel">Also add to active encounter</span>
      </label>
    </div>
    <footer class="row wrap dialogFooter restFooter sbImportFooter">
      <button type="button" id="cancelStatblockImport">Cancel</button>
      <button type="button" id="importAndEditStatblock" disabled>Import &amp; edit</button>
      <button type="button" id="confirmStatblockImport" class="restPrimary" disabled>Import statblock</button>
    </footer>
  `;
  document.body.append(dlg);

  wireDialogDismissal(dlg, getElementById("closeStatblockImport"));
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
      const isGm = getAppMode() === "gm";
      const emptyEl = getElementById("emptySheet");
      const fallback = isGm
        ? (getElementById("gmImportStatblockBtn") || getElementById("modeGmBtn"))
        : ((emptyEl && !emptyEl.hidden)
          ? (getElementById("emptyImportStatblockBtn") || getElementById("sheetMenuBtn"))
          : getElementById("sheetMenuBtn"));
      restoreDialogFocus(trig, fallback);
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

  wireRovingKeyNav(getElementById("sbImportMultiList"), {
    itemSelector: ".sbImportPickBtn",
    orientation: "vertical",
    wrap: false,
    isActiveTarget: el => Boolean(el?.classList?.contains("sbImportPickBtn"))
  });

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

  getElementById("sbImportAddToEnc")?.addEventListener("change", () => {
    _updateStatblockImportActionBar();
  });

  getElementById("confirmStatblockImport").addEventListener("click", () => {
    if (!_sbImportDraft || !_sbImportDraft.statblocks.length) return;
    const gmMode = _isGmStatblockImportMode();
    const origTrigger = dlg._trigger || null;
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
    if (gmMode) {
      const addToEnc = Boolean(getElementById("sbImportAddToEnc")?.checked && !getElementById("sbImportAddToEncWrap")?.hidden);
      let selectedSbs = [];
      let selectedFiles = [];
      if (list.length > 1) {
        const selection = buildStatblockBatchSelection(_sbImportDraft, _sbImportCheckedSet, _sbImportSelectedIdx);
        if (!selection.statblocks.length) return;
        selectedSbs = selection.statblocks;
        selectedFiles = selection.sourceFilenames || [];
      } else {
        const sb = list[_sbImportSelectedIdx] || list[0];
        if (!sb) return;
        selectedSbs = [sb];
        selectedFiles = [_sbImportDraft.filename || ""];
      }
      dlg._skipTriggerFocus = true;
      dlg.close();
      _finishGmStatblockSave(selectedSbs, selectedFiles, { addToEncounter: addToEnc, trigger: origTrigger });
      return;
    }
    const hasCurrent = Boolean(typeof app !== "undefined" && app.character);

    if (list.length > 1) {
      const selection = buildStatblockBatchSelection(_sbImportDraft, _sbImportCheckedSet, _sbImportSelectedIdx);
      if (!selection.statblocks.length) return;
      const singleReplace = selection.statblocks.length === 1 && hasCurrent && !getElementById("sbImportNewSlot")?.checked;
      const charObjs = selection.statblocks.map((sb, i) => statblockToCharacter(sb, { filename: selection.sourceFilenames[i] || "" }));
      dlg._skipTriggerFocus = true;
      dlg.close();

      const finishBatchLoad = () => {
        if (singleReplace) {
          transact("Loaded statblock: " + selection.statblocks[0].name, () => charObjs[0]);
        } else {
          createCharacterSlotsBatch(charObjs, {
            activate: true,
            activateIndex: selection.activateIndex,
            notice: selection.summaryNotice,
            undoLabel: selection.undoLabel
          });
        }
        getElementById("characterName")?.focus();
      };

      if (typeof renderStatblockSheet !== "function") {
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
      if (asNewSlot) {
        createCharacterSlotsBatch([charObj], {
          activate: true,
          activateIndex: 0,
          notice: "Imported statblock: " + sb.name,
          undoLabel: "Import statblock: " + sb.name
        });
      } else {
        transact("Loaded statblock: " + sb.name, () => charObj);
      }
      getElementById("characterName")?.focus();
    };

    if (typeof renderStatblockSheet !== "function") {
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

let _setSbImportFooterHint = null;
function _syncSbImportFooterHint(controls, reason) {
  const list = (Array.isArray(controls) ? controls : [controls]).filter(Boolean);
  if (!list.length) return;
  if (!_setSbImportFooterHint || !getElementById("sbImportFooterDisabledHint")) {
    const footerEl = list[0].closest(".sbImportFooter") || list[0].parentElement;
    _setSbImportFooterHint = attachInlineDisabledHint(list, "sbImportFooterDisabledHint", {
      container: footerEl,
      before: getElementById("cancelStatblockImport")
    });
  }
  _setSbImportFooterHint(reason || "", list);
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
  const addToEncWrap = getElementById("sbImportAddToEncWrap");
  const addToEncChk = getElementById("sbImportAddToEnc");
  const addToEncLbl = getElementById("sbImportAddToEncLabel");
  const gmMode = _isGmStatblockImportMode();
  const activeEnc = gmMode && typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null;

  if (!_sbImportDraft || !_sbImportDraft.statblocks?.length) {
    if (confirmBtn) {
      confirmBtn.disabled = true;
      confirmBtn.textContent = _sbImportActionLabel || "Import statblock";
    }
    if (editBtn) {
      editBtn.disabled = true;
    }
    _syncSbImportFooterHint([editBtn, confirmBtn], "Paste or upload a valid statblock to import");
    if (batchControls) batchControls.hidden = true;
    if (selectedMeta) selectedMeta.textContent = "";
    if (selectAllBtn) selectAllBtn.removeAttribute("aria-describedby");
    if (selectNoneBtn) selectNoneBtn.removeAttribute("aria-describedby");
    if (newSlotWrap) newSlotWrap.hidden = true;
    if (addToEncWrap) addToEncWrap.hidden = true;
    return;
  }

  const list = _sbImportDraft.statblocks;
  const batchMode = _isStatblockBatchMode();
  const hasCurrent = Boolean(typeof app !== "undefined" && app.character);

  if (editBtn) {
    editBtn.disabled = false;
  }

  if (addToEncWrap) {
    if (gmMode && activeEnc) {
      addToEncWrap.hidden = false;
      if (addToEncLbl) {
        addToEncLbl.textContent = "Also add to active encounter (" + activeEnc.name + ") — stays in GM Mode";
      }
    } else {
      addToEncWrap.hidden = true;
    }
  }
  const willAddToEnc = Boolean(gmMode && activeEnc && addToEncChk?.checked);

  if (batchMode) {
    const count = _sbImportCheckedSet.size;
    if (batchControls) batchControls.hidden = false;
    if (selectedMeta) selectedMeta.textContent = ` · ${count} selected`;
    if (selectAllBtn) {
      selectAllBtn.disabled = count === list.length;
      if (selectAllBtn.disabled) selectAllBtn.setAttribute("aria-describedby", "sbImportSelectedMeta");
      else selectAllBtn.removeAttribute("aria-describedby");
    }
    if (selectNoneBtn) {
      selectNoneBtn.disabled = count === 0;
      if (selectNoneBtn.disabled) selectNoneBtn.setAttribute("aria-describedby", "sbImportSelectedMeta");
      else selectNoneBtn.removeAttribute("aria-describedby");
    }
    if (confirmBtn) {
      confirmBtn.textContent = willAddToEnc ? `Import & add (${count})` : `Import selected (${count})`;
      confirmBtn.disabled = count === 0;
    }
    _syncSbImportFooterHint([editBtn, confirmBtn], count === 0 ? "Select at least one statblock to import" : "");
    if (newSlotWrap) {
      if (!gmMode && count === 1 && hasCurrent) {
        newSlotWrap.hidden = false;
        if (newSlotLbl) newSlotLbl.textContent = "Save as a new local slot (keep " + (app.character.profile?.name || "current sheet") + ")";
      } else {
        newSlotWrap.hidden = true;
      }
    }
  } else {
    if (batchControls) batchControls.hidden = true;
    if (selectedMeta) selectedMeta.textContent = "";
    if (selectAllBtn) selectAllBtn.removeAttribute("aria-describedby");
    if (selectNoneBtn) selectNoneBtn.removeAttribute("aria-describedby");
    if (confirmBtn) {
      confirmBtn.textContent = _sbImportActionLabel || (gmMode ? (willAddToEnc ? "Import & add to encounter" : "Import to library") : "Import statblock");
      confirmBtn.disabled = false;
    }
    _syncSbImportFooterHint([editBtn, confirmBtn], "");
    if (newSlotWrap) {
      if (!gmMode && hasCurrent && !_sbImportOnImport) {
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
    ["Challenge", `CR ${sb.cr} (${(sb.xp || 0).toLocaleString()} XP) · Proficiency +${sb.proficiencyBonus || 2}`],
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
  const addToEnc = getElementById("sbImportAddToEnc");
  if (addToEnc) addToEnc.checked = true;
  _renderStatblockImportPreview();
  if (!dlg.open) dlg.showModal();
  getElementById("statblockImportTitle")?.focus();
}
