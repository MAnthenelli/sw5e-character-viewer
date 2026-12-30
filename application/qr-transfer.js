/**
 * SW5e Character Viewer — Offline Character-Only QR Transfer Codec & PNG Renderer
 * Protocol v1: Byte 0 = 0x01, Bytes 1..N = raw RFC 1951 deflate-raw of UTF-8 JSON {"p":{...},"s":{...}}
 * Strictly QR Byte Mode (zero Base45, zero Base64, zero URI/text encoding).
 * Adaptive ECC: M when wireBytes <= 1,809 B (<= V35-M), L when 1,810..2,953 B (<= V40-L).
 * Lazy-loaded only; excluded from index.html and precached in sw.js DEFERRED_SHELL_PATHS.
 */

const SW5E_QR_VERSION_BYTE = 0x01;
const SW5E_QR_MAX_BYTES = 2953;
const SW5E_QR_ECC_M_MAX_BYTES = 1809;
const SW5E_QR_QUIET_MODULES = 4;
const SW5E_QR_TARGET_WIDTH = 864;
const SW5E_QR_CAPTION_TOP_GAP = 16;
const SW5E_QR_CAPTION_BOTTOM_PAD = 28;
const SW5E_QR_CAPTION_HEIGHT = SW5E_QR_CAPTION_TOP_GAP + 34 + 26 + 22 + SW5E_QR_CAPTION_BOTTOM_PAD;
const SW5E_QR_VENDOR_ENCODER_SRC = "application/vendor/qrcodegen.js";
const SW5E_QR_VENDOR_DECODER_SRC = "application/vendor/jsqr.js";

const SW5E_QR_PROFILE_DROP_KEYS = Object.freeze([
  "scores",
  "training",
  "archetypeFlavor",
  "warnings",
  "hitDie",
  "proficiency",
  "portraitDataUrl",
  "portrait"
]);

const SW5E_QR_SESSION_UI_DROP_KEYS = Object.freeze([
  "binderOpen",
  "binderTab",
  "_lastTempHpEndedNotice",
  "customPalette",
  "factionSymbolLayout",
  "uiDecorators",
  "appearanceOverrides",
  "faction",
  "factionSymbol",
  "portraitDataUrl",
  "portrait"
]);

const SW5E_QR_STANDARD_SKILLS = Object.freeze([
  "Acrobatics", "Animal Handling", "Athletics", "Deception", "Insight",
  "Intimidation", "Investigation", "Lore", "Medicine", "Nature",
  "Perception", "Performance", "Persuasion", "Piloting", "Sleight of Hand",
  "Stealth", "Survival", "Technology"
]);

let _sw5eQrEncoderLoadPromise = null;
let _sw5eQrDecoderLoadPromise = null;

/** @param {any} value */
function _qrClone(value) {
  if (typeof structuredClone === "function") {
    try { return structuredClone(value); } catch {}
  }
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

/** @param {any} v */
function _qrIsPlainObject(v) {
  return Boolean(v && typeof v === "object" && !Array.isArray(v));
}

/** @param {any} a @param {any} b */
function _qrDeepEqual(a, b) {
  if (a === b) return true;
  if (a == null || b == null) return false;
  if (typeof a !== typeof b) return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!_qrDeepEqual(a[i], b[i])) return false;
    }
    return true;
  }
  if (typeof a === "object") {
    const ka = Object.keys(a);
    const kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    for (let i = 0; i < ka.length; i++) {
      const k = ka[i];
      if (!Object.prototype.hasOwnProperty.call(b, k)) return false;
      if (!_qrDeepEqual(a[k], b[k])) return false;
    }
    return true;
  }
  return false;
}

/** @returns {any} */
function _qrGetGlobal() {
  return typeof globalThis !== "undefined" ? globalThis : (typeof window !== "undefined" ? window : {});
}

/** @returns {any} */
function _qrGetEncoderLib() {
  const g = _qrGetGlobal();
  return g.SW5E_QRCODEGEN || null;
}

/** @returns {any} */
function _qrGetDecoderFn() {
  const g = _qrGetGlobal();
  return typeof g.jsQR === "function" ? g.jsQR : null;
}

/** @returns {Promise<any>} */
function ensureQrEncoderLoaded() {
  const existing = _qrGetEncoderLib();
  if (existing && existing.QrCode && existing.Ecc) return Promise.resolve(existing);
  if (_sw5eQrEncoderLoadPromise) return _sw5eQrEncoderLoadPromise;
  const g = _qrGetGlobal();
  if (typeof g.loadLazyScript === "function") {
    _sw5eQrEncoderLoadPromise = Promise.resolve(g.loadLazyScript(SW5E_QR_VENDOR_ENCODER_SRC)).then(() => {
      const lib = _qrGetEncoderLib();
      if (!lib) throw new Error("Failed to initialize QR encoder");
      return lib;
    }).catch(err => {
      _sw5eQrEncoderLoadPromise = null;
      throw err;
    });
    return _sw5eQrEncoderLoadPromise;
  }
  return Promise.reject(new Error("QR encoder not loaded"));
}

/** @returns {Promise<any>} */
function ensureJsQrLoaded() {
  const existing = _qrGetDecoderFn();
  if (existing) return Promise.resolve(existing);
  if (_sw5eQrDecoderLoadPromise) return _sw5eQrDecoderLoadPromise;
  const g = _qrGetGlobal();
  if (typeof g.loadLazyScript === "function") {
    _sw5eQrDecoderLoadPromise = Promise.resolve(g.loadLazyScript(SW5E_QR_VENDOR_DECODER_SRC)).then(() => {
      const fn = _qrGetDecoderFn();
      if (!fn) throw new Error("Failed to initialize jsQR decoder");
      return fn;
    }).catch(err => {
      _sw5eQrDecoderLoadPromise = null;
      throw err;
    });
    return _sw5eQrDecoderLoadPromise;
  }
  return Promise.reject(new Error("jsQR decoder not loaded"));
}

/** @param {any} input */
function _qrUnwrapCharacter(input) {
  if (!_qrIsPlainObject(input)) return null;
  // Explicitly reject GM encounters and full-library backups
  if (input.format === "sw5e-gm-encounter" || input.format === "sw5e-character-viewer-library") return null;
  if (Array.isArray(input.combatants) || typeof input.round === "number" && Array.isArray(input.rounds)) return null;
  const candidate = _qrIsPlainObject(input.character) ? input.character : input;
  if (candidate.format === "sw5e-gm-encounter" || candidate.format === "sw5e-character-viewer-library") return null;
  if (Array.isArray(candidate.combatants)) return null;
  if (!_qrIsPlainObject(candidate.profile) || !_qrIsPlainObject(candidate.session)) return null;
  if (candidate.profile.isStatblock === true) return null;
  return candidate;
}

/** @returns {any[]} */
function _qrGetStatblockCatalog() {
  const g = _qrGetGlobal();
  const raw = typeof SW5E_STATBLOCKS !== "undefined" ? SW5E_STATBLOCKS : g.SW5E_STATBLOCKS;
  if (Array.isArray(raw)) return raw;
  if (raw && Array.isArray(raw.entries)) return raw.entries;
  return [];
}

/** @returns {any[]} */
function _qrGetCompanionTraitsCatalog() {
  const g = _qrGetGlobal();
  const raw = typeof SW5E_COMPANION_TRAITS !== "undefined" ? SW5E_COMPANION_TRAITS : g.SW5E_COMPANION_TRAITS;
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === "object") {
    const out = [];
    for (const list of Object.values(raw)) {
      if (Array.isArray(list)) out.push(...list);
    }
    return out;
  }
  return [];
}

/** @param {any} comp @returns {any} */
function _qrFindCatalogStatblock(comp) {
  if (!_qrIsPlainObject(comp)) return null;
  const catalog = _qrGetStatblockCatalog();
  if (!catalog.length) return null;
  const targetId = typeof comp.statblockId === "string" && comp.statblockId.trim()
    ? comp.statblockId.trim()
    : (_qrIsPlainObject(comp.statblock) && typeof comp.statblock.id === "string" ? comp.statblock.id.trim() : "");
  const targetName = typeof comp.statblockName === "string" && comp.statblockName.trim()
    ? comp.statblockName.trim()
    : (_qrIsPlainObject(comp.statblock) && typeof comp.statblock.name === "string" ? comp.statblock.name.trim() : "");
  if (targetId) {
    const byId = catalog.find(sb => sb && sb.id === targetId);
    if (byId) return byId;
  }
  if (targetName) {
    const lower = targetName.toLowerCase();
    const byName = catalog.find(sb => sb && typeof sb.name === "string" && sb.name.toLowerCase() === lower);
    if (byName) return byName;
  }
  return null;
}

/** @param {string} traitId @param {string} [kind] @returns {any} */
function _qrFindCatalogCompanionTrait(traitId, kind) {
  if (!traitId) return null;
  const g = _qrGetGlobal();
  if (typeof g.findCompanionTrait === "function") {
    const hit = g.findCompanionTrait(traitId, kind || "");
    if (hit) return hit;
  }
  const list = _qrGetCompanionTraitsCatalog();
  if (!list.length) return null;
  if (kind) {
    const exact = list.find(t => t && t.id === traitId && (!t.nature || t.nature === kind));
    if (exact) return exact;
  }
  return list.find(t => t && t.id === traitId) || null;
}

/** @param {any} trait @returns {any} */
function _qrBuildCompanionTraitSnapshot(trait) {
  if (!trait || !trait.id) return null;
  return {
    id: trait.id,
    name: trait.name,
    nature: trait.nature,
    category: trait.category || "",
    source: trait.source || "Expanded Content",
    summary: trait.summary || "",
    text: trait.text || "",
    effects: Array.isArray(trait.effects) ? _qrClone(trait.effects) : [],
    ...(trait.choiceSpec ? { choiceSpec: _qrClone(trait.choiceSpec) } : {}),
    ...(trait.sizeStep ? { sizeStep: _qrClone(trait.sizeStep) } : {}),
    ...(trait.hitDieStepUp ? { hitDieStepUp: true } : {})
  };
}

/** @param {any} comp @returns {any} */
function _qrBuildTemplateGrantFromCompanion(comp) {
  const sbName = (_qrIsPlainObject(comp.statblock) && typeof comp.statblock.name === "string" && comp.statblock.name.trim())
    ? comp.statblock.name.trim()
    : (typeof comp.statblockName === "string" && comp.statblockName.trim() ? comp.statblockName.trim() : comp.name);
  return {
    kind: comp.kind || "custom",
    name: sbName || "Companion",
    hitDieSize: comp.hitDieSize,
    acMode: comp.acMode,
    extraTraits: comp.extraTraits,
    bondRadius: comp.bondRadius,
    telepathyRange: comp.telepathyRange,
    overPbPenalty: comp.overPbPenalty,
    sourceName: comp.grantSource || "",
    scalingNote: comp.grantScalingNote || ""
  };
}

/** @param {any} comp @param {any} profile @param {any} session @returns {any} */
function _qrBuildMatchingGrantTemplate(comp, profile, session) {
  const g = _qrGetGlobal();
  if (typeof g.buildCompanionTemplateFromGrant !== "function") return null;
  if (typeof g.resolvePcCompanionGrants === "function") {
    const grants = g.resolvePcCompanionGrants(profile, session);
    if (Array.isArray(grants) && grants.length) {
      const match = grants.find(gr =>
        gr &&
        (!comp.kind || gr.kind === comp.kind) &&
        (!comp.grantSource || gr.sourceName === comp.grantSource)
      ) || grants.find(gr => gr && comp.kind && gr.kind === comp.kind);
      if (match) {
        const tpl = g.buildCompanionTemplateFromGrant(match, profile, session);
        if (tpl && _qrIsPlainObject(tpl.statblock)) return tpl;
      }
    }
  }
  if (comp.sourceType === "template" || comp.sourceType === "grant") {
    const tpl = g.buildCompanionTemplateFromGrant(_qrBuildTemplateGrantFromCompanion(comp), profile, session);
    if (tpl && _qrIsPlainObject(tpl.statblock)) return tpl;
  }
  return null;
}

/** @param {any} profile */
function _qrComputeTotalLevel(profile) {
  if (_qrIsPlainObject(profile) && Array.isArray(profile.classes) && profile.classes.length) {
    let total = 0;
    for (const c of profile.classes) {
      if (!c) continue;
      const lvl = Number(c.levels ?? c.level);
      if (Number.isFinite(lvl) && lvl > 0) total += Math.round(lvl);
    }
    if (total > 0) return Math.max(1, Math.min(20, total));
  }
  const rawLvl = Number(profile && profile.level);
  return Number.isFinite(rawLvl) && rawLvl > 0 ? Math.max(1, Math.min(20, Math.round(rawLvl))) : 1;
}

/**
 * Compact a character object for QR wire protocol v1.
 * Subtractive strip only: preserves all unknown future keys losslessly.
 * @param {any} input
 */
function compactCharacterForQr(input) {
  const charObj = _qrUnwrapCharacter(input);
  if (!charObj) return { ok: false, reason: "unsupported-payload" };

  const p = _qrClone(charObj.profile);
  const s = _qrClone(charObj.session);

  // 1. Strip derived / recomputable / portrait keys from profile
  for (const k of SW5E_QR_PROFILE_DROP_KEYS) {
    if (k in p) delete p[k];
  }
  const g = _qrGetGlobal();
  // Conditionally strip speciesTraits / backgroundFeature ONLY when rebuildable identically from catalogs
  if ("speciesTraits" in p && typeof g.speciesRecord === "function" && p.species) {
    const spRec = g.speciesRecord(p.species);
    let rebuiltTraits = null;
    if (spRec && Array.isArray(spRec.traits)) {
      const baseTraits = spRec.traits.map(t => t && t.name).filter(Boolean);
      if (p.speciesHalfHumanParent && typeof g.resolveHalfHumanHeritageSpec === "function") {
        const hh = g.resolveHalfHumanHeritageSpec(spRec, p.speciesHalfHumanParent);
        if (hh && hh.inheritedTraitLabel && !baseTraits.some(t => String(t).toLowerCase() === String(hh.inheritedTraitLabel).toLowerCase())) {
          baseTraits.push(hh.inheritedTraitLabel);
        }
      }
      rebuiltTraits = baseTraits;
    }
    if (rebuiltTraits && _qrDeepEqual(p.speciesTraits, rebuiltTraits)) {
      delete p.speciesTraits;
    }
  }
  if ("backgroundFeature" in p && typeof g.backgroundRecord === "function" && p.background) {
    const bgRec = g.backgroundRecord(p.background);
    const rebuiltBgFeat = (bgRec && bgRec.featureName)
      ? { name: bgRec.featureName, text: bgRec.featureText || "" }
      : null;
    if (rebuiltBgFeat && _qrDeepEqual(p.backgroundFeature, rebuiltBgFeat)) {
      delete p.backgroundFeature;
    }
  }

  // Compact baseTraining: omit zero-valued standard skill entries and tag _zbt for lossless restore
  if (_qrIsPlainObject(p.baseTraining)) {
    const sparseTraining = {};
    let strippedZeros = false;
    for (const [sk, val] of Object.entries(p.baseTraining)) {
      if (val === 0 && SW5E_QR_STANDARD_SKILLS.includes(sk)) {
        strippedZeros = true;
      } else {
        sparseTraining[sk] = val;
      }
    }
    if (strippedZeros) {
      p.baseTraining = sparseTraining;
      p._zbt = 1;
    }
  }

  // Per-class derived keys (preserve .levels and unknown future keys)
  if (Array.isArray(p.classes)) {
    p.classes = p.classes.map(cls => {
      if (!_qrIsPlainObject(cls)) return cls;
      const out = { ...cls };
      delete out.hitDie;
      delete out.archetypeFlavor;
      return out;
    });
    if (p.classes.length > 0 && _qrIsPlainObject(p.classes[0])) {
      if (p.className === p.classes[0].name) delete p.className;
      const totalLevel = p.classes.reduce((sum, c) => sum + (Number(c && c.levels) || 0), 0);
      if (totalLevel > 0 && Number(p.level) === totalLevel) delete p.level;
    }
  }

  // 2. Build fresh session defaults baseline
  const defaultSession = typeof g.applySharedSessionDefaults === "function"
    ? g.applySharedSessionDefaults({})
    : {};

  // Strip UI-only appearance / transient / portrait keys
  for (const k of SW5E_QR_SESSION_UI_DROP_KEYS) {
    if (k in s) delete s[k];
  }

  for (const arr of [p.selectedFeats, s.feats]) if (Array.isArray(arr)) for (const f of arr) { const r = f && typeof featRule === "function" ? featRule(f.name) : null; const ct = r?.rules || r?.description || r?.summary || ""; if (ct && f.rules === ct) delete f.rules; }
  // Strip duplicate session.feats when equal to profile.selectedFeats
  if (Object.prototype.hasOwnProperty.call(s, "feats") &&
      Array.isArray(p.selectedFeats) &&
      _qrDeepEqual(s.feats, p.selectedFeats)) {
    delete s.feats;
  }

  // Strip session keys deeply equal to applySharedSessionDefaults({})
  for (const k of Object.keys(s)) {
    if (k === "companions") continue;
    if (Object.prototype.hasOwnProperty.call(defaultSession, k) && _qrDeepEqual(s[k], defaultSession[k])) {
      delete s[k];
    }
  }

  // 3. Compact companions[] (strip rebuildable statblocks when catalog lookup succeeds)
  if (Array.isArray(s.companions)) {
    if (s.companions.length === 0) {
      delete s.companions;
    } else {
      s.companions = s.companions.map(rawComp => {
        if (!_qrIsPlainObject(rawComp)) return rawComp;
        const comp = { ...rawComp };
        delete comp.portraitDataUrl;
        delete comp.portrait;
        // Strip rebuildable catalog companion trait snapshots (preserve custom/renamed snapshots)
        if (_qrIsPlainObject(comp.selectedTraitSnapshots)) {
          const keptSnaps = {};
          for (const [tid, snap] of Object.entries(comp.selectedTraitSnapshots)) {
            const catTrait = _qrFindCatalogCompanionTrait(tid, comp.kind);
            const builtSnap = catTrait ? _qrBuildCompanionTraitSnapshot(catTrait) : null;
            const isCatalogMatch = Boolean(
              builtSnap && _qrIsPlainObject(snap) && _qrDeepEqual(snap, builtSnap)
            );
            if (!isCatalogMatch) {
              keptSnaps[tid] = snap;
            }
          }
          if (Object.keys(keptSnaps).length === 0) {
            delete comp.selectedTraitSnapshots;
          } else {
            comp.selectedTraitSnapshots = keptSnaps;
          }
        }
        const catalogSb = _qrFindCatalogStatblock(comp);
        if (catalogSb) {
          if (!comp.statblockId && typeof catalogSb.id === "string" && catalogSb.id.trim()) {
            comp.statblockId = catalogSb.id.trim();
          }
          if (!comp.statblockName && typeof catalogSb.name === "string" && catalogSb.name.trim()) {
            comp.statblockName = catalogSb.name.trim();
          }
          // Strip statblock only when rebuildable identically from catalog (never discard user-edited statblock fields)
          let rebuildable = !comp.statblock || _qrDeepEqual(comp.statblock, catalogSb);
          if (!rebuildable && typeof g.createCompanionRecord === "function") {
            const pcLevel = _qrComputeTotalLevel(p);
            const rebuiltBase = g.createCompanionRecord(catalogSb, { pcLevel });
            if (rebuiltBase && _qrDeepEqual(comp.statblock, rebuiltBase.statblock)) {
              rebuildable = true;
            }
          }
          if (rebuildable) {
            delete comp.statblock;
            delete comp.baseStatblock;
            delete comp.rawStatblock;
          }
        } else if (_qrIsPlainObject(comp.statblock)) {
          const rebuiltTpl = _qrBuildMatchingGrantTemplate(comp, charObj.profile, charObj.session);
          if (rebuiltTpl && _qrIsPlainObject(rebuiltTpl.statblock) && _qrDeepEqual(comp.statblock, rebuiltTpl.statblock)) {
            if (!comp.statblockName && typeof comp.statblock.name === "string" && comp.statblock.name.trim()) {
              comp.statblockName = comp.statblock.name.trim();
            }
            delete comp.statblock;
            delete comp.baseStatblock;
            delete comp.rawStatblock;
          }
        }
        return comp;
      });
    }
  }

  return { ok: true, compact: { p, s } };
}

/**
 * Rebuild a full character object from compact QR payload { p, s }.
 * Preserves all unknown future keys on profile, session, and companions[].
 * @param {any} compact
 */
function expandCharacterFromQr(compact) {
  if (!_qrIsPlainObject(compact) || !_qrIsPlainObject(compact.p) || !_qrIsPlainObject(compact.s)) {
    return { ok: false, reason: "invalid-character-payload" };
  }
  const profile = _qrClone(compact.p);
  const session = _qrClone(compact.s);
  if (profile._zbt) {
    delete profile._zbt;
    if (_qrIsPlainObject(profile.baseTraining)) {
      const restored = {};
      for (const sk of SW5E_QR_STANDARD_SKILLS) {
        restored[sk] = Object.prototype.hasOwnProperty.call(profile.baseTraining, sk) ? profile.baseTraining[sk] : 0;
      }
      for (const [sk, val] of Object.entries(profile.baseTraining)) {
        if (!Object.prototype.hasOwnProperty.call(restored, sk)) restored[sk] = val;
      }
      profile.baseTraining = restored;
    }
  }

  // Restore session.feats duplicate if omitted on encode
  if (!Object.prototype.hasOwnProperty.call(session, "feats") && Array.isArray(profile.selectedFeats)) {
    session.feats = _qrClone(profile.selectedFeats);
  }

  const g = _qrGetGlobal();
  const pcLevel = _qrComputeTotalLevel(profile);

  if (typeof g.applySharedSessionDefaults === "function") {
    g.applySharedSessionDefaults(session);
  }
  // Reconstruct stripped speciesTraits and backgroundFeature from catalogs before normalization
  if (!profile.isStatblock && profile.speciesTraits === undefined && profile.species && typeof g.speciesRecord === "function") {
    const sp = g.speciesRecord(profile.species);
    if (sp && Array.isArray(sp.traits)) {
      const baseTraits = sp.traits.map(t => t && t.name).filter(Boolean);
      if (profile.speciesHalfHumanParent && typeof g.resolveHalfHumanHeritageSpec === "function") {
        const hh = g.resolveHalfHumanHeritageSpec(sp, profile.speciesHalfHumanParent);
        if (hh && hh.inheritedTraitLabel && !baseTraits.some(t => String(t).toLowerCase() === String(hh.inheritedTraitLabel).toLowerCase())) {
          baseTraits.push(hh.inheritedTraitLabel);
        }
      }
      profile.speciesTraits = baseTraits;
    }
  }
  if (!profile.isStatblock && profile.backgroundFeature === undefined && profile.background && typeof g.backgroundRecord === "function") {
    const bg = g.backgroundRecord(profile.background);
    if (bg) {
      profile.backgroundFeature = bg.featureName ? { name: bg.featureName, text: bg.featureText || "" } : null;
    }
  }
  const character = { profile, session };
  if (typeof g.normalizeLoadedCharacter === "function") {
    g.normalizeLoadedCharacter(character);
  }

  // Rebuild companions whose statblocks or trait snapshots were stripped (after profile hydration)
  if (Array.isArray(session.companions) && session.companions.length) {
    let rebuiltAny = false;
    session.companions = session.companions.map(rawComp => {
      if (!_qrIsPlainObject(rawComp)) return rawComp;
      const kept = _qrClone(rawComp);
      // Restore catalog trait snapshots for selectedTraits when omitted
      if (Array.isArray(kept.selectedTraits) && kept.selectedTraits.length) {
        if (!_qrIsPlainObject(kept.selectedTraitSnapshots)) kept.selectedTraitSnapshots = {};
        for (const tid of kept.selectedTraits) {
          if (tid && !Object.prototype.hasOwnProperty.call(kept.selectedTraitSnapshots, tid)) {
            const catTrait = _qrFindCatalogCompanionTrait(tid, kept.kind);
            const snap = catTrait ? _qrBuildCompanionTraitSnapshot(catTrait) : null;
            if (snap) {
              kept.selectedTraitSnapshots[tid] = snap;
              rebuiltAny = true;
            }
          }
        }
      }
      if (_qrIsPlainObject(kept.statblock)) return kept;
      const catalogSb = _qrFindCatalogStatblock(kept);
      if (!catalogSb) {
        const rebuiltTpl = _qrBuildMatchingGrantTemplate(kept, profile, session);
        if (rebuiltTpl && _qrIsPlainObject(rebuiltTpl.statblock)) {
          kept.statblock = _qrClone(rebuiltTpl.statblock);
          rebuiltAny = true;
          return kept;
        }
        return kept;
      }
      rebuiltAny = true;
      if (typeof g.createCompanionRecord === "function") {
        const rebuilt = g.createCompanionRecord(catalogSb, {
          ...kept,
          pcLevel,
          ownerProfile: profile,
          ownerSession: session
        });
        // Overlay every kept field so custom overrides, runtime state, and unknown future keys are preserved
        const merged = { ...rebuilt };
        for (const [k, v] of Object.entries(kept)) {
          if (k === "statblock" || k === "baseStatblock" || k === "rawStatblock") continue;
          merged[k] = _qrClone(v);
        }
        if (!merged.statblock) merged.statblock = _qrClone(catalogSb);
        return merged;
      }
      kept.statblock = _qrClone(catalogSb);
      return kept;
    });
    if (rebuiltAny && typeof g.normalizeLoadedCharacter === "function") {
      g.normalizeLoadedCharacter(character);
    }
  }
  return { ok: true, character };
}

/** @returns {any} */
function _qrGetNodeZlib() {
  const g = _qrGetGlobal();
  if (g.__SW5E_QR_ZLIB__ && typeof g.__SW5E_QR_ZLIB__.deflateRawSync === "function") {
    return g.__SW5E_QR_ZLIB__;
  }
  return null;
}

/** @param {Uint8Array} bytes @returns {Promise<{ ok: true, data: Uint8Array } | { ok: false, reason: string }>} */
async function _qrDeflateRaw(bytes) {
  const nodeZlib = _qrGetNodeZlib();
  if (nodeZlib) {
    try {
      const buf = nodeZlib.deflateRawSync(bytes, { level: 9 });
      return { ok: true, data: new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength) };
    } catch {
      return { ok: false, reason: "compression-failed" };
    }
  }
  const g = _qrGetGlobal();
  if (typeof g.CompressionStream !== "function") {
    return { ok: false, reason: "compression-unsupported" };
  }
  try {
    const cs = new g.CompressionStream("deflate-raw");
    const outPromise = new Response(cs.readable).arrayBuffer();
    const writer = cs.writable.getWriter();
    await writer.write(bytes);
    await writer.close();
    const out = await outPromise;
    return { ok: true, data: new Uint8Array(out) };
  } catch {
    return { ok: false, reason: "compression-failed" };
  }
}

/** @param {Uint8Array} bytes @returns {Promise<{ ok: true, data: Uint8Array } | { ok: false, reason: string }>} */
async function _qrInflateRaw(bytes) {
  const nodeZlib = _qrGetNodeZlib();
  if (nodeZlib) {
    try {
      const buf = nodeZlib.inflateRawSync(bytes);
      return { ok: true, data: new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength) };
    } catch {
      return { ok: false, reason: "corrupt-deflate" };
    }
  }
  const g = _qrGetGlobal();
  if (typeof g.DecompressionStream !== "function") {
    return { ok: false, reason: "compression-unsupported" };
  }
  try {
    const ds = new g.DecompressionStream("deflate-raw");
    const outPromise = new Response(ds.readable).arrayBuffer();
    const writer = ds.writable.getWriter();
    await writer.write(bytes);
    await writer.close();
    const out = await outPromise;
    return { ok: true, data: new Uint8Array(out) };
  } catch {
    return { ok: false, reason: "corrupt-deflate" };
  }
}

/** @param {number} byteLength @returns {"M" | "L" | null} */
function chooseQrEcc(byteLength) {
  if (!Number.isFinite(byteLength) || byteLength < 0) return null;
  if (byteLength <= SW5E_QR_ECC_M_MAX_BYTES) return "M";
  if (byteLength <= SW5E_QR_MAX_BYTES) return "L";
  return null;
}

/**
 * Encode a character into protocol v1 binary wire bytes (0x01 + raw deflate-raw UTF-8 JSON).
 * @param {any} character
 */
async function encodeCharacterToQrBytes(character) {
  const compacted = compactCharacterForQr(character);
  if (!compacted.ok) return compacted;

  const jsonStr = JSON.stringify(compacted.compact);
  const rawUtf8 = new TextEncoder().encode(jsonStr);
  const compressed = await _qrDeflateRaw(rawUtf8);
  if (!compressed.ok) return compressed;

  const wireBytes = new Uint8Array(1 + compressed.data.length);
  wireBytes[0] = SW5E_QR_VERSION_BYTE;
  wireBytes.set(compressed.data, 1);

  if (wireBytes.length > SW5E_QR_MAX_BYTES) {
    return {
      ok: false,
      reason: "exceeds-single-qr",
      wireBytes: wireBytes.length,
      maxBytes: SW5E_QR_MAX_BYTES
    };
  }
  const ecc = chooseQrEcc(wireBytes.length) || "L";
  return {
    ok: true,
    wireBytes,
    byteLength: wireBytes.length,
    ecc,
    compactJsonBytes: rawUtf8.length
  };
}

/**
 * Decode protocol v1 binary wire bytes back into a hydrated character object.
 * Never mutates global app state.
 * @param {Uint8Array | number[]} inputBytes
 */
async function decodeCharacterFromQrBytes(inputBytes) {
  if (!inputBytes || typeof inputBytes.length !== "number" || inputBytes.length < 2) {
    return { ok: false, reason: "invalid-wire-bytes" };
  }
  const bytes = inputBytes instanceof Uint8Array ? inputBytes : new Uint8Array(inputBytes);
  const version = bytes[0];
  if (version !== SW5E_QR_VERSION_BYTE) {
    return { ok: false, reason: "unsupported-version", version };
  }
  const deflated = bytes.subarray(1);
  const inflated = await _qrInflateRaw(deflated);
  if (!inflated.ok) return inflated;

  let parsed;
  try {
    const jsonStr = new TextDecoder("utf-8", { fatal: true }).decode(inflated.data);
    parsed = JSON.parse(jsonStr);
  } catch {
    return { ok: false, reason: "invalid-json" };
  }
  if (!_qrIsPlainObject(parsed) || !_qrIsPlainObject(parsed.p) || !_qrIsPlainObject(parsed.s)) {
    return { ok: false, reason: "unsupported-payload" };
  }
  if (parsed.format === "sw5e-gm-encounter" || Array.isArray(parsed.combatants)) {
    return { ok: false, reason: "unsupported-payload" };
  }
  // Hydrate lazy catalogs (species/backgrounds/classes/archetypes/statblocks/companionTraits) + companions module before expansion
  {
    const g = _qrGetGlobal();
    try {
      const reqSession = (!Object.prototype.hasOwnProperty.call(parsed.s, "feats") && Array.isArray(parsed.p.selectedFeats))
        ? { ...parsed.s, feats: parsed.p.selectedFeats }
        : parsed.s;
      const reqCats = typeof g.requiredCatalogsForCharacter === "function"
        ? g.requiredCatalogsForCharacter({ profile: parsed.p, session: reqSession })
        : [];
      const comps = Array.isArray(parsed.s.companions) ? parsed.s.companions : [];
      const needCompStatblock = comps.some(c => _qrIsPlainObject(c) && !_qrIsPlainObject(c.statblock));
      const needCompTraits = comps.some(c => _qrIsPlainObject(c) && Array.isArray(c.selectedTraits) && c.selectedTraits.length > 0);
      const toLoad = new Set(reqCats);
      if (needCompStatblock) toLoad.add("statblocks");
      if (needCompTraits) toLoad.add("companionTraits");
      if (toLoad.size > 0 && typeof g.ensureLazyCatalogs === "function") {
        await g.ensureLazyCatalogs([...toLoad]);
      } else {
        if (needCompStatblock && _qrGetStatblockCatalog().length === 0 && typeof g.loadLazyScript === "function") {
          await g.loadLazyScript("catalogs/statblocks.js");
        }
        if (needCompTraits && _qrGetCompanionTraitsCatalog().length === 0 && typeof g.loadLazyScript === "function") {
          await g.loadLazyScript("catalogs/companion-traits.js");
        }
      }
      if ((needCompStatblock || needCompTraits) && typeof g.createCompanionRecord !== "function" && typeof g.loadLazyScript === "function") {
        await g.loadLazyScript("application/companions.js");
      }
    } catch {}
  }
  const expanded = expandCharacterFromQr(parsed);
  if (!expanded.ok) return expanded;
  return {
    ok: true,
    character: expanded.character,
    version,
    wireBytes: bytes.length
  };
}

/**
 * Encode a character into wire bytes + ISO/IEC 18004:2015 QR code matrix.
 * @param {any} character
 */
async function encodeCharacterQrCode(character) {
  const encoded = await encodeCharacterToQrBytes(character);
  if (!encoded.ok) return encoded;
  const lib = _qrGetEncoderLib() || await ensureQrEncoderLoaded();
  const eccObj = encoded.ecc === "M" ? lib.Ecc.MEDIUM : lib.Ecc.LOW;
  const qr = lib.QrCode.encodeBinary(encoded.wireBytes, eccObj);
  return {
    ...encoded,
    qr,
    qrVersion: qr.version,
    moduleCount: qr.size
  };
}

/**
 * Decode an ImageData-like object ({ data, width, height }) using jsQR.
 * ALWAYS reads code.binaryData — NEVER code.data.
 * @param {{ data: Uint8ClampedArray | Uint8Array, width: number, height: number }} imageData
 * @param {{ allowInvert?: boolean }} [options]
 */
function decodeQrImageData(imageData, options) {
  if (!imageData || !imageData.data || !imageData.width || !imageData.height) {
    return { ok: false, reason: "invalid-image-data" };
  }
  const jsQrFn = _qrGetDecoderFn();
  if (!jsQrFn) return { ok: false, reason: "decoder-not-loaded" };
  const allowInvert = !options || options.allowInvert !== false;
  let code = jsQrFn(imageData.data, imageData.width, imageData.height, { inversionAttempts: "dontInvert" });
  if (!code && allowInvert) {
    code = jsQrFn(imageData.data, imageData.width, imageData.height, { inversionAttempts: "attemptBoth" });
  }
  if (!code || !code.binaryData) {
    return { ok: false, reason: "qr-not-found" };
  }
  // CRITICAL: extract raw binary bytes directly from code.binaryData, never UTF-8 string
  return {
    ok: true,
    wireBytes: new Uint8Array(code.binaryData),
    version: code.version,
    location: code.location
  };
}

/** @param {any} profile @returns {string} */
function characterQrFilename(profile) {
  const slug = String((profile && profile.name) || "character")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "character";
  return slug + "-sw5e-qr.png";
}

/** @param {any} profile @returns {string} */
function formatQrClassSummary(profile) {
  const totalLevel = _qrComputeTotalLevel(profile);
  const classes = _qrIsPlainObject(profile) && Array.isArray(profile.classes) ? profile.classes.filter(c => c && c.name) : [];
  if (classes.length > 0) {
    const clsParts = classes.map(c => `${c.name} ${Number(c.levels ?? c.level) || 1}`);
    return `Level ${totalLevel} · ${clsParts.join(" / ")}`;
  }
  const clsName = profile && typeof profile.className === "string" && profile.className.trim() ? profile.className.trim() : "Character";
  return `Level ${totalLevel} · ${clsName} ${totalLevel}`;
}

/**
 * Pure headless RGBA buffer renderer for QR modules + quiet zone + caption band.
 * Used for both testing in Node (without DOM canvas) and geometry parity checks.
 * @param {{ size: number, getModule: (x: number, y: number) => boolean }} qr
 * @param {{ quietModules?: number, includeCaptionBand?: boolean, invert?: boolean, extraTopPx?: number, extraLeftPx?: number }} [opts]
 */
function renderQrModulesToRgba(qr, opts) {
  const options = opts && typeof opts === "object" ? opts : {};
  const moduleCount = qr.size;
  const quietModules = Number.isFinite(options.quietModules) ? Math.max(4, Math.floor(Number(options.quietModules))) : SW5E_QR_QUIET_MODULES;
  const scale = Math.max(4, Math.floor(SW5E_QR_TARGET_WIDTH / (moduleCount + quietModules * 2)));
  const quietPx = quietModules * scale;
  const qrWidth = (moduleCount + quietModules * 2) * scale;
  const captionHeight = options.includeCaptionBand === false ? 0 : SW5E_QR_CAPTION_HEIGHT;
  const extraTopPx = Number.isFinite(options.extraTopPx) ? Math.max(0, Math.floor(Number(options.extraTopPx))) : 0;
  const extraLeftPx = Number.isFinite(options.extraLeftPx) ? Math.max(0, Math.floor(Number(options.extraLeftPx))) : 0;
  const width = qrWidth + extraLeftPx;
  const height = qrWidth + captionHeight + extraTopPx;

  const invert = Boolean(options.invert);
  const bg = invert ? 0 : 255;
  const fg = invert ? 255 : 0;

  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = bg;
    data[i + 1] = bg;
    data[i + 2] = bg;
    data[i + 3] = 255;
  }

  for (let my = 0; my < moduleCount; my++) {
    for (let mx = 0; mx < moduleCount; mx++) {
      if (!qr.getModule(mx, my)) continue;
      const startX = extraLeftPx + quietPx + mx * scale;
      const startY = extraTopPx + quietPx + my * scale;
      for (let dy = 0; dy < scale; dy++) {
        let rowOffset = ((startY + dy) * width + startX) * 4;
        for (let dx = 0; dx < scale; dx++) {
          data[rowOffset] = fg;
          data[rowOffset + 1] = fg;
          data[rowOffset + 2] = fg;
          data[rowOffset + 3] = 255;
          rowOffset += 4;
        }
      }
    }
  }

  return { data, width, height, qrWidth, scale, quietPx, captionHeight };
}

/**
 * Clamp text with ellipsis to fit within maxWidth on a CanvasRenderingContext2D.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} text
 * @param {number} maxWidth
 */
function _qrClampText(ctx, text, maxWidth) {
  const s = String(text || "").trim();
  if (!s || ctx.measureText(s).width <= maxWidth) return s;
  let end = s.length;
  while (end > 1 && ctx.measureText(s.slice(0, end) + "…").width > maxWidth) {
    end--;
  }
  return s.slice(0, end) + "…";
}

/**
 * Render a QR code card (crisp integer-scaled QR + caption band) onto an HTMLCanvasElement.
 * @param {HTMLCanvasElement} canvas
 * @param {{ size: number, getModule: (x: number, y: number) => boolean }} qr
 * @param {any} profile
 */
function renderCharacterQrToCanvas(canvas, qr, profile) {
  const moduleCount = qr.size;
  const scale = Math.max(4, Math.floor(SW5E_QR_TARGET_WIDTH / (moduleCount + SW5E_QR_QUIET_MODULES * 2)));
  const quietPx = SW5E_QR_QUIET_MODULES * scale;
  const qrWidth = (moduleCount + SW5E_QR_QUIET_MODULES * 2) * scale;
  const width = qrWidth;
  const height = qrWidth + SW5E_QR_CAPTION_HEIGHT;

  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "#000000";
  for (let my = 0; my < moduleCount; my++) {
    for (let mx = 0; mx < moduleCount; mx++) {
      if (qr.getModule(mx, my)) {
        ctx.fillRect(quietPx + mx * scale, quietPx + my * scale, scale, scale);
      }
    }
  }

  // Caption band beneath QR
  const centerX = Math.floor(width / 2);
  const maxTextWidth = Math.max(120, qrWidth - 48);
  let y = qrWidth + SW5E_QR_CAPTION_TOP_GAP;

  ctx.textAlign = "center";
  ctx.textBaseline = "top";

  ctx.font = "700 28px system-ui, -apple-system, sans-serif";
  ctx.fillStyle = "#111827";
  const nameLine = _qrClampText(ctx, (profile && profile.name) || "Character", maxTextWidth);
  ctx.fillText(nameLine, centerX, y);
  y += 34;

  ctx.font = "500 18px system-ui, -apple-system, sans-serif";
  ctx.fillStyle = "#374151";
  const classLine = _qrClampText(ctx, formatQrClassSummary(profile), maxTextWidth);
  ctx.fillText(classLine, centerX, y);
  y += 26;

  ctx.font = "400 13px system-ui, -apple-system, sans-serif";
  ctx.fillStyle = "#6B7280";
  ctx.fillText("SW5e Character QR", centerX, y);

  return { width, height, scale, quietPx, qrWidth, captionHeight: SW5E_QR_CAPTION_HEIGHT };
}

/**
 * Render a character directly to a PNG Blob/DataURL card.
 * @param {any} character
 */
async function renderCharacterQrPng(character) {
  const encoded = await encodeCharacterQrCode(character);
  if (!encoded.ok) return encoded;
  const charObj = _qrUnwrapCharacter(character);
  const profile = charObj ? charObj.profile : {};
  if (typeof document === "undefined" || typeof document.createElement !== "function") {
    return { ok: false, reason: "canvas-unavailable" };
  }
  const canvas = document.createElement("canvas");
  const layout = renderCharacterQrToCanvas(canvas, encoded.qr, profile);
  const blob = await new Promise(resolve => {
    if (typeof canvas.toBlob === "function") {
      canvas.toBlob(b => resolve(b), "image/png");
    } else {
      resolve(null);
    }
  });
  const dataUrl = typeof canvas.toDataURL === "function" ? canvas.toDataURL("image/png") : "";
  return {
    ok: true,
    blob,
    dataUrl,
    filename: characterQrFilename(profile),
    byteLength: encoded.byteLength,
    ecc: encoded.ecc,
    qrVersion: encoded.qrVersion,
    moduleCount: encoded.moduleCount,
    ...layout
  };
}

/** @param {string} msg */
function _qrNotify(msg) {
  if (!msg) return;
  try {
    if (typeof notice !== "undefined") notice = msg;
    if (typeof _syncFeedbackToast === "function") _syncFeedbackToast(msg);
  } catch {}
}

/** @param {string} reason @param {any} [extra] @returns {string} */
function _qrDecodeErrorMessage(reason, extra) {
  switch (reason) {
    case "exceeds-single-qr": {
      const wb = Number(extra && extra.wireBytes) || 0;
      const mb = Number(extra && extra.maxBytes) || SW5E_QR_MAX_BYTES;
      return `This character exceeds single-frame QR capacity (${wb.toLocaleString("en-US")} B / ${mb.toLocaleString("en-US")} B). Export JSON instead to preserve every field.`;
    }
    case "compression-unsupported":
      return "This browser does not support offline deflate-raw compression (CompressionStream / DecompressionStream). Export JSON instead.";
    case "compression-failed":
      return "Could not compress this character for QR transfer. Export JSON instead.";
    case "qr-not-found":
      return "No QR code found in this image. Try a clearer photo with even lighting and the full white border visible.";
    case "unsupported-version":
      return "This QR code uses an unsupported SW5e QR protocol version.";
    case "unsupported-payload":
    case "invalid-character-payload":
      return "This QR code is not a valid SW5e character transfer (encounters, statblocks, and full-library backups are excluded).";
    case "corrupt-deflate":
    case "invalid-json":
    case "invalid-wire-bytes":
      return "This QR code does not contain a readable SW5e character transfer.";
    case "decoder-not-loaded":
      return "QR decoder could not be loaded offline.";
    default:
      return "Could not read a valid SW5e character from this QR code.";
  }
}

/**
 * Open #qrExportDialog to render and download/copy a character-only QR PNG card.
 * @param {HTMLElement | null} [trigger]
 */
function openQrExportDialog(trigger = null) {
  const existing = document.getElementById("qrExportDialog");
  if (existing && existing.open) {
    existing.focus();
    return existing;
  }
  const charObj = typeof app !== "undefined" && app && app.character ? app.character : null;
  if (!charObj || !charObj.profile || !charObj.session || charObj.profile.isStatblock) {
    _qrNotify("QR photo export is available for player characters only.");
    return null;
  }
  const frame = createModalFrame("Export QR photo", trigger, {
    size: "reading",
    fallbackFocus: document.getElementById("sheetMenuBtn")
  });
  const { dialog, body, actions, cancel, confirm } = frame;
  dialog.id = "qrExportDialog";
  cancel.textContent = "Done";
  confirm.type = "button";
  confirm.textContent = "Download PNG";
  confirm.disabled = true;

  const statusP = document.createElement("p");
  statusP.className = "muted qrStatusText";
  statusP.setAttribute("role", "status");
  statusP.textContent = "Generating QR code…";
  body.append(statusP);

  let activeObjectUrl = "";
  const revokeActiveUrl = () => {
    if (activeObjectUrl && typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
      try { URL.revokeObjectURL(activeObjectUrl); } catch {}
      activeObjectUrl = "";
    }
  };
  dialog.addEventListener("close", revokeActiveUrl);

  dialog.showModal();
  cancel.focus();

  renderCharacterQrPng(charObj).then(res => {
    if (!dialog.isConnected) return;
    body.replaceChildren();
    if (!res || !res.ok) {
      const errP = document.createElement("p");
      errP.className = "importWarning";
      errP.setAttribute("role", "alert");
      errP.textContent = _qrDecodeErrorMessage(res && res.reason, res);
      body.append(errP);

      const hintP = document.createElement("p");
      hintP.className = "muted qrHintText";
      hintP.textContent = "JSON backup always captures your complete character, portrait, and appearance preferences.";
      body.append(hintP);

      confirm.disabled = false;
      confirm.textContent = "Export JSON instead";
      confirm.onclick = () => {
        dialog.close();
        document.getElementById("exportBackup")?.click();
      };
      return;
    }

    const previewWrap = document.createElement("div");
    previewWrap.className = "qrPreviewFrame";
    const img = document.createElement("img");
    img.className = "qrPreviewImg";
    img.alt = "QR code for " + ((charObj.profile && charObj.profile.name) || "character");
    if (res.blob && typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
      activeObjectUrl = URL.createObjectURL(res.blob);
      img.src = activeObjectUrl;
    } else if (res.dataUrl) {
      img.src = res.dataUrl;
    }
    previewWrap.append(img);
    body.append(previewWrap);

    const metaP = document.createElement("p");
    metaP.className = "qrMetaLine";
    metaP.textContent = `${res.byteLength.toLocaleString("en-US")} B / ${SW5E_QR_MAX_BYTES.toLocaleString("en-US")} B · V${res.qrVersion} · ECC ${res.ecc}`;
    body.append(metaP);

    const noteP = document.createElement("p");
    noteP.className = "muted qrHintText";
    noteP.textContent = "Portraits and appearance preferences are omitted. Catalog companion statblocks rebuild automatically on import.";
    body.append(noteP);

    const feedbackP = document.createElement("p");
    feedbackP.className = "muted qrFeedbackInline";
    feedbackP.setAttribute("role", "status");
    feedbackP.hidden = true;
    body.append(feedbackP);

    const canCopyPng = Boolean(
      res.blob &&
      typeof navigator !== "undefined" &&
      navigator.clipboard &&
      typeof navigator.clipboard.write === "function" &&
      typeof ClipboardItem === "function"
    );
    if (canCopyPng) {
      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.id = "qrCopyImageBtn";
      copyBtn.textContent = "Copy image";
      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.write([new ClipboardItem({ "image/png": res.blob })]);
          feedbackP.className = "muted qrFeedbackInline";
          feedbackP.textContent = "QR image copied to clipboard.";
          feedbackP.hidden = false;
          _qrNotify("Copied QR photo to clipboard.");
        } catch {
          feedbackP.className = "importWarning qrFeedbackInline";
          feedbackP.textContent = "Could not copy image to clipboard. Use Download PNG instead.";
          feedbackP.hidden = false;
        }
      });
      actions.insertBefore(copyBtn, confirm);
    }

    confirm.disabled = false;
    confirm.id = "qrDownloadPngBtn";
    confirm.textContent = "Download PNG";
    confirm.onclick = () => {
      const a = document.createElement("a");
      let tempUrl = "";
      if (res.blob && typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
        tempUrl = URL.createObjectURL(res.blob);
        a.href = tempUrl;
      } else {
        a.href = res.dataUrl;
      }
      a.download = res.filename || characterQrFilename(charObj.profile);
      document.body.append(a);
      a.click();
      a.remove();
      if (tempUrl) {
        setTimeout(() => {
          try { URL.revokeObjectURL(tempUrl); } catch {}
        }, 1000);
      }
      _qrNotify("Exported QR photo: " + (res.filename || characterQrFilename(charObj.profile)));
    };
  }).catch(() => {
    if (!dialog.isConnected) return;
    body.replaceChildren();
    const errP = document.createElement("p");
    errP.className = "importWarning";
    errP.setAttribute("role", "alert");
    errP.textContent = "Could not generate QR code offline. Export JSON instead.";
    body.append(errP);
    confirm.disabled = false;
    confirm.textContent = "Export JSON instead";
    confirm.onclick = () => {
      dialog.close();
      document.getElementById("exportBackup")?.click();
    };
  });

  return dialog;
}

/** @param {File | Blob} file @returns {Promise<{ width: number, height: number, source: CanvasImageSource, cleanup: () => void }>} */
async function _qrLoadImageSource(file) {
  if (typeof createImageBitmap === "function") {
    const bmp = await createImageBitmap(file);
    return {
      width: bmp.width,
      height: bmp.height,
      source: bmp,
      cleanup: () => { try { bmp.close(); } catch {} }
    };
  }
  const objUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("image-load-failed"));
      el.src = objUrl;
    });
    return {
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      source: img,
      cleanup: () => { try { URL.revokeObjectURL(objUrl); } catch {} }
    };
  } catch (err) {
    try { URL.revokeObjectURL(objUrl); } catch {}
    throw err;
  }
}

/**
 * Open #qrImportDialog supporting photo upload and live rear-camera scan via bundled jsQR.
 * @param {HTMLElement | null} [trigger]
 */
function openQrImportDialog(trigger = null) {
  const existing = document.getElementById("qrImportDialog");
  if (existing && existing.open) {
    existing.focus();
    return existing;
  }
  const hasActiveChar = Boolean(typeof app !== "undefined" && app && app.character);
  const frame = createModalFrame("Import from QR photo", trigger, {
    size: "reading",
    fallbackFocus: hasActiveChar ? document.getElementById("sheetMenuBtn") : document.getElementById("emptyImportBtn")
  });
  const { dialog, body, cancel, confirm } = frame;
  dialog.id = "qrImportDialog";
  cancel.textContent = "Cancel";
  confirm.hidden = true;

  let activeStream = null;
  let rafId = 0;
  let scanning = false;
  let lastScanMs = 0;
  let handedOff = false;

  const introP = document.createElement("p");
  introP.className = "muted qrHintText";
  introP.textContent = "Upload a saved SW5e character QR PNG or scan one with your camera. Works completely offline.";
  body.append(introP);

  const actionsRow = document.createElement("div");
  actionsRow.className = "qrImportActions";

  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.id = "qrImportFileInput";
  fileInput.accept = "image/*";
  fileInput.hidden = true;

  const uploadBtn = document.createElement("button");
  uploadBtn.type = "button";
  uploadBtn.id = "qrUploadPhotoBtn";
  uploadBtn.className = "restPrimary";
  uploadBtn.textContent = "Upload QR photo";
  uploadBtn.addEventListener("click", () => fileInput.click());

  const cameraBtn = document.createElement("button");
  cameraBtn.type = "button";
  cameraBtn.id = "qrStartCameraBtn";
  cameraBtn.textContent = "Scan with camera";

  const stopCameraBtn = document.createElement("button");
  stopCameraBtn.type = "button";
  stopCameraBtn.id = "qrStopCameraBtn";
  stopCameraBtn.textContent = "Stop camera";
  stopCameraBtn.hidden = true;

  actionsRow.append(fileInput, uploadBtn, cameraBtn, stopCameraBtn);
  body.append(actionsRow);

  const cameraWrap = document.createElement("div");
  cameraWrap.className = "qrCameraWrap";
  cameraWrap.hidden = true;
  const videoEl = document.createElement("video");
  videoEl.className = "qrCameraVideo";
  videoEl.setAttribute("playsinline", "");
  videoEl.muted = true;
  videoEl.autoplay = true;
  cameraWrap.append(videoEl);
  body.append(cameraWrap);

  const errorBox = document.createElement("p");
  errorBox.id = "qrImportError";
  errorBox.className = "importWarning qrFeedbackInline";
  errorBox.setAttribute("role", "alert");
  errorBox.hidden = true;
  body.append(errorBox);

  const statusBox = document.createElement("p");
  statusBox.id = "qrImportStatus";
  statusBox.className = "muted qrFeedbackInline";
  statusBox.setAttribute("role", "status");
  statusBox.hidden = true;
  body.append(statusBox);

  const showError = msg => {
    statusBox.hidden = true;
    errorBox.textContent = msg;
    errorBox.hidden = false;
  };
  const showStatus = msg => {
    errorBox.hidden = true;
    statusBox.textContent = msg;
    statusBox.hidden = false;
  };
  const clearMessages = () => {
    errorBox.hidden = true;
    statusBox.hidden = true;
  };

  const stopCamera = () => {
    scanning = false;
    if (rafId && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(rafId);
    }
    rafId = 0;
    if (activeStream) {
      const tracks = typeof activeStream.getTracks === "function" ? activeStream.getTracks() : [];
      for (const track of tracks) {
        try { track.stop(); } catch {}
      }
      activeStream = null;
    }
    try { videoEl.srcObject = null; } catch {}
    cameraWrap.hidden = true;
    stopCameraBtn.hidden = true;
    cameraBtn.hidden = false;
  };

  dialog.addEventListener("close", ev => {
    stopCamera();
    if (handedOff) {
      // Prevent createModalFrame's default bubble-phase close listener from pulling focus away from #importDialog
      ev.stopImmediatePropagation();
      dialog.remove();
    }
  }, true);

  stopCameraBtn.addEventListener("click", () => {
    stopCamera();
    clearMessages();
  });

  const handleDecodedWireBytes = async wireBytes => {
    showStatus("Decoding character data…");
    const decoded = await decodeCharacterFromQrBytes(wireBytes);
    if (!decoded || !decoded.ok) {
      showError(_qrDecodeErrorMessage(decoded && decoded.reason, decoded));
      return false;
    }
    handedOff = true;
    stopCamera();
    dialog.close();
    try {
      if (typeof ensureWebsiteImporterLoaded === "function") {
        await ensureWebsiteImporterLoaded();
      }
      if (typeof openQrCharacterImportReview === "function") {
        openQrCharacterImportReview(decoded.character, {
          trigger,
          qrVersion: decoded.version,
          wireBytes: decoded.wireBytes
        });
      } else {
        _qrNotify("Unable to open character import review.");
      }
    } catch {
      _qrNotify("Unable to load character import review offline.");
    }
    return true;
  };

  fileInput.addEventListener("change", async ev => {
    const file = ev.target && ev.target.files ? ev.target.files[0] : null;
    ev.target.value = "";
    if (!file) return;
    stopCamera();
    clearMessages();
    showStatus("Scanning QR photo…");
    let loaded = null;
    try {
      await ensureJsQrLoaded();
      loaded = await _qrLoadImageSource(file);
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) throw new Error("canvas-unavailable");

      const tryPass = (w, h) => {
        canvas.width = w;
        canvas.height = h;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(loaded.source, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        return decodeQrImageData(imageData, { allowInvert: true });
      };

      const maxDim = Math.max(loaded.width, loaded.height);
      let scanRes = tryPass(loaded.width, loaded.height);
      if (!scanRes.ok && maxDim > 1600) {
        const ratio = 1600 / maxDim;
        scanRes = tryPass(Math.max(1, Math.round(loaded.width * ratio)), Math.max(1, Math.round(loaded.height * ratio)));
      }
      if (!scanRes.ok) {
        showError(_qrDecodeErrorMessage(scanRes.reason, scanRes));
        return;
      }
      await handleDecodedWireBytes(scanRes.wireBytes);
    } catch {
      showError("Could not read this image file. Choose a PNG, JPEG, or WebP photo containing a SW5e QR code.");
    } finally {
      if (loaded && typeof loaded.cleanup === "function") loaded.cleanup();
    }
  });

  cameraBtn.addEventListener("click", async () => {
    clearMessages();
    if (typeof navigator === "undefined" || !navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
      showError("Live camera scanning is unavailable in this browser. Use Upload QR photo instead.");
      return;
    }
    try {
      await ensureJsQrLoaded();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false
      });
      if (!dialog.isConnected || !dialog.open) {
        const tracks = typeof stream.getTracks === "function" ? stream.getTracks() : [];
        for (const t of tracks) { try { t.stop(); } catch {} }
        return;
      }
      activeStream = stream;
      videoEl.srcObject = stream;
      cameraWrap.hidden = false;
      cameraBtn.hidden = true;
      stopCameraBtn.hidden = false;
      showStatus("Point camera at a SW5e character QR code…");
      if (typeof videoEl.play === "function") {
        videoEl.play().catch(() => {});
      }

      const scanCanvas = document.createElement("canvas");
      const scanCtx = scanCanvas.getContext("2d", { willReadFrequently: true });
      scanning = true;
      lastScanMs = 0;

      const tick = async now => {
        if (!scanning || !dialog.open) return;
        if (now - lastScanMs >= 150 && videoEl.readyState >= 2 && videoEl.videoWidth > 0 && videoEl.videoHeight > 0 && scanCtx) {
          lastScanMs = now;
          const maxDim = Math.max(videoEl.videoWidth, videoEl.videoHeight);
          const ratio = maxDim > 960 ? 960 / maxDim : 1;
          const w = Math.max(1, Math.round(videoEl.videoWidth * ratio));
          const h = Math.max(1, Math.round(videoEl.videoHeight * ratio));
          scanCanvas.width = w;
          scanCanvas.height = h;
          scanCtx.drawImage(videoEl, 0, 0, w, h);
          const imgData = scanCtx.getImageData(0, 0, w, h);
          const res = decodeQrImageData(imgData, { allowInvert: false });
          if (res.ok) {
            stopCamera();
            await handleDecodedWireBytes(res.wireBytes);
            return;
          }
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    } catch {
      stopCamera();
      showError("Camera access was denied or unavailable. Use Upload QR photo instead.");
    }
  });

  dialog.showModal();
  uploadBtn.focus();
  return dialog;
}

