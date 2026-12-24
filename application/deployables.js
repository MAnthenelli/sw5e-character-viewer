// ============================================================================
// Deployable Battlefield Objects — Primitive Resolution & Core Lifecycle Engine (Pass M8p.6)
// Lazy-loaded module (excluded from index.html, precached in sw.js).
// Zero prose regex scraping, zero hardcoded entity-name branching.
// ============================================================================
const DEPLOYABLE_CATEGORIES = Object.freeze([
  "fortification", "turret", "trap", "explosive", "consumable", "barrier", "decoy", "restraint", "utility"
]);
const DEPLOYABLE_OVERFLOW_POLICIES = Object.freeze(["block", "replace-oldest", "stack"]);
const DEPLOYABLE_SAVE_RULES = Object.freeze(["auto-fail-str-dex-con", "owner-pb", "none"]);
const DEPLOYABLE_SHORT_REST_POLICIES = Object.freeze(["expire", "keep", "repair-half"]);
const DEPLOYABLE_LONG_REST_POLICIES = Object.freeze(["expire", "keep", "repair-full", "reset-destroyed"]);
const DEPLOYABLE_DETONATION_MODES = Object.freeze(["impact", "timer"]);
const DEPLOYABLE_ACTOR_SCOPES = Object.freeze(["owner", "ally", "any"]);
const DEPLOYABLE_ACTION_COSTS = Object.freeze(["reaction", "bonus", "action", "free"]);

function normalizeDeployableInitiativeTrigger(raw) {
  if (!raw || typeof raw !== "object") return null;
  const count = Number(raw.count);
  if (!Number.isFinite(count)) return null;
  return {
    count: Math.trunc(count),
    losesTies: raw.losesTies !== false,
    autoDetonateOnTurn: raw.autoDetonateOnTurn !== false
  };
}

function normalizeDeployableDetonationModes(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const item of raw) {
    const mode = String(item || "").trim().toLowerCase();
    if (DEPLOYABLE_DETONATION_MODES.includes(mode) && !out.includes(mode)) out.push(mode);
  }
  return out;
}

function normalizeDeployableInteraction(raw, idx = 0) {
  if (!raw || typeof raw !== "object") return null;
  const label = String(raw.label || "").trim();
  if (!label) return null;
  const actorScopeRaw = String(raw.actorScope || "owner").trim().toLowerCase();
  const actorScope = DEPLOYABLE_ACTOR_SCOPES.includes(actorScopeRaw) ? actorScopeRaw : "owner";
  const costRaw = String(raw.actionCost || "action").trim().toLowerCase();
  const actionCost = DEPLOYABLE_ACTION_COSTS.includes(costRaw) ? costRaw : "action";
  const consumeCharge = raw.consumeCharge != null && Number.isFinite(Number(raw.consumeCharge))
    ? Math.max(0, Math.trunc(Number(raw.consumeCharge)))
    : 0;
  return {
    id: String(raw.id || `int_${idx + 1}`).trim(),
    label,
    actorScope,
    actionCost,
    condition: String(raw.condition || "").trim(),
    effectKind: String(raw.effectKind || "custom").trim() || "custom",
    formula: raw.formula != null ? String(raw.formula).trim() : "",
    excludeCreatureTypes: Array.isArray(raw.excludeCreatureTypes)
      ? raw.excludeCreatureTypes.map(t => String(t || "").trim().toLowerCase()).filter(Boolean)
      : [],
    consumeCharge
  };
}

function normalizeDeployableMode(raw, idx = 0) {
  if (!raw || typeof raw !== "object") return null;
  const id = String(raw.id || `mode_${idx + 1}`).trim();
  const label = String(raw.label || id).trim();
  if (!id || !label) return null;
  return {
    id,
    label,
    footprint: String(raw.footprint || "").trim(),
    cover: String(raw.cover || "").trim(),
    summary: String(raw.summary || "").trim()
  };
}

function normalizeDeployableRuntimeEntry(raw, idx = 0) {
  if (!raw || typeof raw !== "object") return null;
  const name = String(raw.name || raw.sourceName || "").trim();
  const templateId = String(raw.templateId || raw.id || "").trim();
  if (!name && !templateId) return null;
  const categoryRaw = String(raw.category || "utility").trim().toLowerCase();
  const category = DEPLOYABLE_CATEGORIES.includes(categoryRaw) ? categoryRaw : "utility";
  const saveRuleRaw = String(raw.saveRule || "auto-fail-str-dex-con").trim();
  const saveRule = DEPLOYABLE_SAVE_RULES.includes(saveRuleRaw) ? saveRuleRaw : "auto-fail-str-dex-con";
  const shortRaw = String(raw.shortRestPolicy || "expire").trim();
  const shortRestPolicy = DEPLOYABLE_SHORT_REST_POLICIES.includes(shortRaw) ? shortRaw : "expire";
  const longRaw = String(raw.longRestPolicy || "expire").trim();
  const longRestPolicy = DEPLOYABLE_LONG_REST_POLICIES.includes(longRaw) ? longRaw : "expire";
  const maxHp = raw.maxHp != null && Number.isFinite(Number(raw.maxHp)) ? Math.max(0, Math.trunc(Number(raw.maxHp))) : null;
  const hpRaw = raw.hp != null && Number.isFinite(Number(raw.hp)) ? Math.max(0, Math.trunc(Number(raw.hp))) : maxHp;
  const hp = maxHp !== null && hpRaw !== null ? Math.min(maxHp, hpRaw) : hpRaw;
  const ac = raw.ac != null && Number.isFinite(Number(raw.ac)) ? Math.trunc(Number(raw.ac)) : null;
  const chargesMax = raw.chargesMax != null && Number.isFinite(Number(raw.chargesMax)) ? Math.max(0, Math.trunc(Number(raw.chargesMax))) : null;
  const chargesRaw = raw.charges != null && Number.isFinite(Number(raw.charges)) ? Math.max(0, Math.trunc(Number(raw.charges))) : chargesMax;
  const charges = chargesMax !== null && chargesRaw !== null ? Math.min(chargesMax, chargesRaw) : chargesRaw;
  const detModeRaw = String(raw.detonationMode || "").trim().toLowerCase();
  const detonationMode = DEPLOYABLE_DETONATION_MODES.includes(detModeRaw) ? detModeRaw : "";
  const id = String(raw.id || `dep_${idx + 1}`).trim();
  return {
    id,
    templateId: templateId || id,
    sourceName: String(raw.sourceName || name || templateId).trim(),
    sourceKind: String(raw.sourceKind || "custom").trim() || "custom",
    name: name || templateId,
    category,
    mode: String(raw.mode || "").trim(),
    ac,
    maxHp,
    hp,
    damageThreshold: raw.damageThreshold != null && Number.isFinite(Number(raw.damageThreshold))
      ? Math.max(0, Math.trunc(Number(raw.damageThreshold)))
      : 0,
    damageImmunities: Array.isArray(raw.damageImmunities)
      ? raw.damageImmunities.map(x => String(x || "").trim().toLowerCase()).filter(Boolean)
      : [],
    damageResistances: Array.isArray(raw.damageResistances)
      ? raw.damageResistances.map(x => String(x || "").trim().toLowerCase()).filter(Boolean)
      : [],
    damageVulnerabilities: Array.isArray(raw.damageVulnerabilities)
      ? raw.damageVulnerabilities.map(x => String(x || "").trim().toLowerCase()).filter(Boolean)
      : [],
    saveRule,
    charges,
    chargesMax,
    consumeOnZeroCharges: Boolean(raw.consumeOnZeroCharges),
    slotLevel: raw.slotLevel != null && Number.isFinite(Number(raw.slotLevel)) ? Math.max(0, Math.trunc(Number(raw.slotLevel))) : 0,
    concentrationName: String(raw.concentrationName || "").trim(),
    duration: String(raw.duration || "").trim(),
    shortRestPolicy,
    longRestPolicy,
    collapsed: Boolean(raw.collapsed),
    armed: raw.armed !== false,
    zeroHpEffect: String(raw.zeroHpEffect || "").trim(),
    detonationMode,
    initiativeTrigger: normalizeDeployableInitiativeTrigger(raw.initiativeTrigger),
    note: String(raw.note || "").trim(),
    ...(raw.specialNote ? { specialNote: String(raw.specialNote).trim() } : {}),
    ...(raw.ownerOnlyDefuse ? { ownerOnlyDefuse: true } : {}),
    ...(raw.ownerCombatantId ? { ownerCombatantId: String(raw.ownerCombatantId).trim() } : {}),
    ...(raw.ownerName ? { ownerName: String(raw.ownerName).trim() } : {}),
    ...(raw.itemId ? { itemId: String(raw.itemId).trim() } : {}),
    ...(raw.lastAction ? { lastAction: String(raw.lastAction).trim() } : {}),
    ...(raw.cachedDetonationSpec && typeof raw.cachedDetonationSpec === "object"
      ? { cachedDetonationSpec: JSON.parse(JSON.stringify(raw.cachedDetonationSpec)) }
      : {}),
    interactions: Array.isArray(raw.interactions)
      ? raw.interactions.map((it, i) => normalizeDeployableInteraction(it, i)).filter(Boolean)
      : [],
    createdAt: raw.createdAt != null && Number.isFinite(Number(raw.createdAt)) ? Math.trunc(Number(raw.createdAt)) : (idx + 1)
  };
}

function _resolveDeployableFormulaToken(token, profile, session, opts = {}) {
  const key = String(token || "").trim();
  if (!key) return 0;
  const low = key.toLowerCase();
  if (low === "slotlevel") return Math.max(0, Math.trunc(Number(opts?.slotLevel) || 0));
  if (low === "level" || low === "characterlevel") return Math.max(1, Math.trunc(Number(profile?.level) || 1));
  if (low === "prof" || low === "pb") {
    return Number.isFinite(Number(profile?.pb))
      ? Math.trunc(Number(profile.pb))
      : (Math.ceil(Math.max(1, Math.trunc(Number(profile?.level) || 1)) / 4) + 1);
  }
  if (low.startsWith("classlevel:")) {
    const clsName = key.slice("classlevel:".length).trim();
    if (!profile || !clsName) return 0;
    return Math.max(0, Math.trunc(Number(classLevelOf(profile, clsName)) || 0));
  }
  const abilMap = {
    strmod: "Strength", dexmod: "Dexterity", conmod: "Constitution",
    intmod: "Intelligence", wismod: "Wisdom", chamod: "Charisma"
  };
  if (abilMap[low]) {
    if (!profile) return 0;
    const sc = effectiveScores(profile, session);
    return modifier(sc?.[abilMap[low]] ?? 10);
  }
  if (low === "techmod" || low === "techsavedc" || low === "techdc" || low === "forcemod" || low === "forcesavedc" || low === "forcedc") {
    if (!profile) return low.includes("dc") ? 10 : 0;
    const cast = castingStats(profile, session);
    if (low === "techmod") return Number(cast?.techMod) || 0;
    if (low === "techsavedc" || low === "techdc") return Number(cast?.techDC) || 10;
    if (low === "forcemod") return Number(cast?.forceMod) || 0;
    return Number(cast?.forceDC) || 10;
  }
  return 0;
}

function _evalDeployableNumericFormula(expr, profile, session = null, opts = {}) {
  if (expr == null || expr === "") return null;
  if (typeof expr === "number") return Number.isFinite(expr) ? Math.trunc(expr) : null;
  const src = String(expr).trim();
  if (!src) return null;
  if (/^-?\d+(\.\d+)?$/.test(src)) return Math.trunc(Number(src));
  const tokens = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) { i++; continue; }
    if ("+-*/(),".includes(ch)) { tokens.push({ kind: "op", val: ch }); i++; continue; }
    if (/\d/.test(ch)) {
      let j = i;
      while (j < src.length && /[\d.]/.test(src[j])) j++;
      tokens.push({ kind: "num", val: Number(src.slice(i, j)) });
      i = j;
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      let j = i;
      while (j < src.length && /[A-Za-z0-9_:]/.test(src[j])) j++;
      const ident = src.slice(i, j);
      const identLow = ident.toLowerCase();
      let k = j;
      while (k < src.length && /\s/.test(src[k])) k++;
      if ((identLow === "max" || identLow === "min") && src[k] === "(") {
        tokens.push({ kind: "fn", val: identLow });
      } else {
        tokens.push({ kind: "num", val: _resolveDeployableFormulaToken(ident, profile, session, opts) });
      }
      i = j;
      continue;
    }
    return null;
  }
  let pos = 0;
  const peek = () => tokens[pos] || null;
  const consume = () => tokens[pos++] || null;
  const parseExpr = () => {
    let left = parseTerm();
    while (peek() && peek().kind === "op" && (peek().val === "+" || peek().val === "-")) {
      const op = consume().val;
      const right = parseTerm();
      left = op === "+" ? (left + right) : (left - right);
    }
    return left;
  };
  const parseTerm = () => {
    let left = parseUnary();
    while (peek() && peek().kind === "op" && (peek().val === "*" || peek().val === "/")) {
      const op = consume().val;
      const right = parseUnary();
      if (op === "*") left = left * right;
      else left = right === 0 ? 0 : Math.floor(left / right);
    }
    return left;
  };
  const parseUnary = () => {
    if (peek() && peek().kind === "op" && (peek().val === "+" || peek().val === "-")) {
      const op = consume().val;
      const val = parseUnary();
      return op === "-" ? -val : val;
    }
    return parsePrimary();
  };
  const parsePrimary = () => {
    const tok = peek();
    if (!tok) return 0;
    if (tok.kind === "num") { consume(); return Number.isFinite(tok.val) ? tok.val : 0; }
    if (tok.kind === "fn") {
      const fnName = consume().val;
      const args = [];
      if (peek() && peek().kind === "op" && peek().val === "(") {
        consume();
        if (!(peek() && peek().kind === "op" && peek().val === ")")) {
          args.push(parseExpr());
          while (peek() && peek().kind === "op" && peek().val === ",") {
            consume();
            args.push(parseExpr());
          }
        }
        if (peek() && peek().kind === "op" && peek().val === ")") consume();
      }
      if (!args.length) return 0;
      return fnName === "max" ? Math.max(...args) : Math.min(...args);
    }
    if (tok.kind === "op" && tok.val === "(") {
      consume();
      const val = parseExpr();
      if (peek() && peek().kind === "op" && peek().val === ")") consume();
      return val;
    }
    consume();
    return 0;
  };
  const res = parseExpr();
  return Number.isFinite(res) ? Math.floor(res) : null;
}

function resolveDeployableTemplate(rawSpec, profile, session = null, opts = {}) {
  const spec = (rawSpec && typeof rawSpec === "object") ? rawSpec : {};
  const srcName = String(spec.source?.name || spec.sourceName || spec.name || "Deployable").trim();
  const srcKind = String(spec.source?.kind || spec.sourceKind || "custom").trim() || "custom";
  const id = String(spec.id || spec.templateId || normalizeName(spec.name || srcName)).trim();
  const name = String(spec.name || srcName || id).trim();
  const categoryRaw = String(spec.category || "utility").trim().toLowerCase();
  const category = DEPLOYABLE_CATEGORIES.includes(categoryRaw) ? categoryRaw : "utility";
  const overflowRaw = String(spec.overflowPolicy || "block").trim().toLowerCase();
  const overflowPolicy = DEPLOYABLE_OVERFLOW_POLICIES.includes(overflowRaw) ? overflowRaw : "block";
  const saveRuleRaw = String(spec.saveRule || "auto-fail-str-dex-con").trim();
  const saveRule = DEPLOYABLE_SAVE_RULES.includes(saveRuleRaw) ? saveRuleRaw : "auto-fail-str-dex-con";
  const shortRaw = String(spec.shortRestPolicy || "expire").trim();
  const shortRestPolicy = DEPLOYABLE_SHORT_REST_POLICIES.includes(shortRaw) ? shortRaw : "expire";
  const longRaw = String(spec.longRestPolicy || "expire").trim();
  const longRestPolicy = DEPLOYABLE_LONG_REST_POLICIES.includes(longRaw) ? longRaw : "expire";
  const formulaOpts = { slotLevel: opts?.slotLevel ?? spec.source?.castLevel ?? spec.slotLevel ?? 0 };
  const ac = spec.ac != null && Number.isFinite(Number(spec.ac))
    ? Math.trunc(Number(spec.ac))
    : _evalDeployableNumericFormula(spec.acFormula, profile, session, formulaOpts);
  const maxHpRaw = spec.maxHp != null && Number.isFinite(Number(spec.maxHp))
    ? Math.trunc(Number(spec.maxHp))
    : _evalDeployableNumericFormula(spec.maxHpFormula, profile, session, formulaOpts);
  const maxHp = maxHpRaw !== null ? Math.max(0, maxHpRaw) : null;
  const maxInstEval = spec.maxInstances != null && Number.isFinite(Number(spec.maxInstances))
    ? Math.trunc(Number(spec.maxInstances))
    : (spec.maxInstancesFormula != null
      ? _evalDeployableNumericFormula(spec.maxInstancesFormula, profile, session, formulaOpts)
      : 1);
  const maxInstances = maxInstEval !== null ? Math.max(1, maxInstEval) : 1;
  const chargesMax = spec.chargesMax != null && Number.isFinite(Number(spec.chargesMax))
    ? Math.max(0, Math.trunc(Number(spec.chargesMax)))
    : null;
  return {
    id,
    templateId: id,
    name,
    sourceName: srcName,
    sourceKind: srcKind,
    source: spec.source || { kind: srcKind, name: srcName },
    category,
    ac,
    acFormula: spec.acFormula || null,
    maxHp,
    maxHpFormula: spec.maxHpFormula || null,
    damageThreshold: spec.damageThreshold != null && Number.isFinite(Number(spec.damageThreshold))
      ? Math.max(0, Math.trunc(Number(spec.damageThreshold)))
      : 0,
    damageImmunities: Array.isArray(spec.damageImmunities)
      ? spec.damageImmunities.map(x => String(x || "").trim().toLowerCase()).filter(Boolean)
      : [],
    damageResistances: Array.isArray(spec.damageResistances)
      ? spec.damageResistances.map(x => String(x || "").trim().toLowerCase()).filter(Boolean)
      : [],
    damageVulnerabilities: Array.isArray(spec.damageVulnerabilities)
      ? spec.damageVulnerabilities.map(x => String(x || "").trim().toLowerCase()).filter(Boolean)
      : [],
    saveRule,
    maxInstances,
    maxInstancesFormula: spec.maxInstancesFormula != null ? String(spec.maxInstancesFormula) : "1",
    overflowPolicy,
    duration: String(spec.duration || "").trim(),
    concentrationLinked: Boolean(spec.concentrationLinked),
    concentrationName: String(spec.concentrationName || (spec.concentrationLinked ? srcName : "")).trim(),
    shortRestPolicy,
    longRestPolicy,
    chargesMax,
    consumeOnZeroCharges: Boolean(spec.consumeOnZeroCharges),
    modes: Array.isArray(spec.modes)
      ? spec.modes.map((m, i) => normalizeDeployableMode(m, i)).filter(Boolean).map(m => (
          profile && m.summary && m.summary.includes("{")
            ? { ...m, summary: String(interpolateRuleTokens(m.summary, profile, session) || m.summary).trim() }
            : m
        ))
      : [],
    zeroHpEffect: (() => {
      const rawZ = String(spec.zeroHpEffect || "").trim();
      return (profile && rawZ.includes("{")) ? String(interpolateRuleTokens(rawZ, profile, session) || rawZ).trim() : rawZ;
    })(),
    detonationModes: normalizeDeployableDetonationModes(spec.detonationModes),
    ...(spec.ownerOnlyDefuse ? { ownerOnlyDefuse: true } : {}),
    initiativeTrigger: normalizeDeployableInitiativeTrigger(spec.initiativeTrigger),
    interactions: Array.isArray(spec.interactions)
      ? spec.interactions.map((it, i) => normalizeDeployableInteraction(it, i)).filter(Boolean).map(it => {
          if (!profile) return it;
          const next = { ...it };
          if (next.condition && next.condition.includes("{")) {
            next.condition = String(interpolateRuleTokens(next.condition, profile, session) || next.condition).trim();
          }
          if (next.formula && next.formula.includes("{")) {
            next.formula = String(interpolateRuleTokens(next.formula, profile, session) || next.formula).trim();
          }
          return next;
        })
      : [],
    note: (() => {
      const rawN = (spec.scaledNote
        ? formatCastScaledText(String(spec.scaledNote), spec.castScaling || null, formulaOpts.slotLevel, String(spec.note || ""), null, profile)
        : String(spec.note || "")).trim();
      return (profile && rawN.includes("{")) ? String(interpolateRuleTokens(rawN, profile, session) || rawN).trim() : rawN;
    })()
  };
}

function resolveDeployableTemplates(profile, session = null, evalCtx = null) {
  const all = collectCharacterEffects(profile, session, evalCtx);
  const out = [];
  for (const e of all) {
    if (e && e.type === "deployableObject") {
      out.push(resolveDeployableTemplate(e, profile, session));
    }
  }
  return out;
}

function deployBattlefieldObject(profile, session, spec, opts = {}) {
  if (!session || typeof session !== "object") {
    return { ok: false, reason: "noSession", maxInstances: 0, activeCount: 0, removed: [], instance: null };
  }
  if (!Array.isArray(session.deployables)) session.deployables = [];
  const tpl = resolveDeployableTemplate(spec, profile, session, opts);
  const matching = session.deployables.filter(d => d && d.templateId === tpl.id);
  const removed = [];
  if (tpl.overflowPolicy === "block" && matching.length >= tpl.maxInstances) {
    return { ok: false, reason: "instanceCap", maxInstances: tpl.maxInstances, activeCount: matching.length, removed: [], instance: null };
  }
  if (tpl.overflowPolicy === "replace-oldest" && matching.length >= tpl.maxInstances) {
    const sorted = matching.slice().sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    const dropCount = matching.length - tpl.maxInstances + 1;
    const dropIds = new Set(sorted.slice(0, dropCount).map(d => d.id));
    for (const d of session.deployables) {
      if (d && dropIds.has(d.id)) removed.push(d);
    }
    session.deployables = session.deployables.filter(d => !(d && dropIds.has(d.id)));
  }
  const requestedMode = String(opts?.mode || "").trim();
  const activeMode = requestedMode || (tpl.modes[0]?.id || "");
  const requestedDet = String(opts?.detonationMode || "").trim().toLowerCase();
  const detonationMode = tpl.detonationModes.includes(requestedDet)
    ? requestedDet
    : (tpl.detonationModes[0] || "");
  const initiativeTrigger = detonationMode === "impact"
    ? null
    : (normalizeDeployableInitiativeTrigger(opts?.initiativeTrigger) || tpl.initiativeTrigger);
  const createdAt = Number.isFinite(Number(opts?.createdAt))
    ? Math.trunc(Number(opts.createdAt))
    : (Date.now() + session.deployables.length);
  const uniqueId = String(opts?.id || `dep_${tpl.id}_${createdAt}_${Math.random().toString(36).slice(2, 6)}`);
  const instance = normalizeDeployableRuntimeEntry({
    id: uniqueId,
    templateId: tpl.id,
    sourceName: tpl.sourceName,
    sourceKind: tpl.sourceKind,
    name: String(opts?.name || tpl.name).trim(),
    category: tpl.category,
    mode: activeMode,
    ac: tpl.ac,
    maxHp: tpl.maxHp,
    hp: tpl.maxHp,
    damageThreshold: tpl.damageThreshold,
    damageImmunities: tpl.damageImmunities.slice(),
    damageResistances: tpl.damageResistances.slice(),
    damageVulnerabilities: tpl.damageVulnerabilities.slice(),
    saveRule: tpl.saveRule,
    charges: tpl.chargesMax,
    chargesMax: tpl.chargesMax,
    consumeOnZeroCharges: tpl.consumeOnZeroCharges,
    slotLevel: Math.max(0, Math.trunc(Number(opts?.slotLevel) || 0)),
    concentrationName: tpl.concentrationLinked
      ? String(opts?.concentrationName || tpl.concentrationName || tpl.sourceName || tpl.name).trim()
      : "",
    duration: tpl.duration,
    shortRestPolicy: tpl.shortRestPolicy,
    longRestPolicy: tpl.longRestPolicy,
    collapsed: false,
    armed: opts?.armed !== false,
    zeroHpEffect: tpl.zeroHpEffect,
    detonationMode,
    initiativeTrigger,
    ...(tpl.ownerOnlyDefuse ? { ownerOnlyDefuse: true } : {}),
    note: String(opts?.note || tpl.note || "").trim(),
    interactions: tpl.interactions.map(it => ({ ...it })),
    createdAt
  }, session.deployables.length);
  session.deployables.push(instance);
  return {
    ok: true,
    reason: "",
    maxInstances: tpl.maxInstances,
    activeCount: session.deployables.filter(d => d && d.templateId === tpl.id).length,
    removed,
    instance
  };
}

function damageDeployableObject(session, deployableId, rawAmount, opts = {}) {
  if (!session || !Array.isArray(session.deployables)) {
    return { ok: false, reason: "notFound", applied: 0, immune: false, resisted: false, vulnerable: false, blockedByThreshold: false, collapsed: false, destroyed: false, zeroHpEffect: "", instance: null };
  }
  const idx = session.deployables.findIndex(d => d && d.id === deployableId);
  if (idx < 0) {
    return { ok: false, reason: "notFound", applied: 0, immune: false, resisted: false, vulnerable: false, blockedByThreshold: false, collapsed: false, destroyed: false, zeroHpEffect: "", instance: null };
  }
  const d = session.deployables[idx];
  const amount = Math.max(0, Math.trunc(Number(rawAmount) || 0));
  const dmgType = String(opts?.damageType || "").trim().toLowerCase();
  const isMeleeWeapon = opts?.isMeleeWeapon === true || opts?.attackKind === "meleeWeapon";
  const isWeapon = opts?.isWeapon === true || isMeleeWeapon || opts?.attackKind === "rangedWeapon";
  const imm = Array.isArray(d.damageImmunities) ? d.damageImmunities : [];
  const res = Array.isArray(d.damageResistances) ? d.damageResistances : [];
  const vuln = Array.isArray(d.damageVulnerabilities) ? d.damageVulnerabilities : [];
  const isImmune = (dmgType && imm.includes(dmgType))
    || (imm.includes("non-melee-weapon") && !isMeleeWeapon);
  if (isImmune || amount === 0) {
    return { ok: true, reason: isImmune ? "immune" : "", applied: 0, immune: Boolean(isImmune), resisted: false, vulnerable: false, blockedByThreshold: false, collapsed: Boolean(d.collapsed), destroyed: false, zeroHpEffect: "", instance: d };
  }
  const isResisted = Boolean(dmgType && (res.includes(dmgType) || (isWeapon && res.includes(`${dmgType}:weapon`))));
  const isVulnerable = Boolean(dmgType && vuln.includes(dmgType));
  let eff = amount;
  if (isResisted && !isVulnerable) eff = Math.floor(eff / 2);
  else if (isVulnerable && !isResisted) eff = eff * 2;
  const threshold = Math.max(0, Math.trunc(Number(d.damageThreshold) || 0));
  if (threshold > 0 && eff < threshold) {
    return { ok: true, reason: "damageThreshold", applied: 0, immune: false, resisted: isResisted, vulnerable: isVulnerable, blockedByThreshold: true, collapsed: Boolean(d.collapsed), destroyed: false, zeroHpEffect: "", instance: d };
  }
  if (d.hp == null) {
    return { ok: true, reason: "intangible", applied: 0, immune: false, resisted: isResisted, vulnerable: isVulnerable, blockedByThreshold: false, collapsed: Boolean(d.collapsed), destroyed: false, zeroHpEffect: "", instance: d };
  }
  const prevHp = Math.max(0, Math.trunc(Number(d.hp) || 0));
  const nextHp = Math.max(0, prevHp - eff);
  d.hp = nextHp;
  if (nextHp === 0) {
    const repairable = d.longRestPolicy === "repair-full" || d.longRestPolicy === "reset-destroyed";
    if (repairable) {
      d.collapsed = true;
      return { ok: true, reason: "collapsed", applied: eff, immune: false, resisted: isResisted, vulnerable: isVulnerable, blockedByThreshold: false, collapsed: true, destroyed: false, zeroHpEffect: d.zeroHpEffect || "", instance: d };
    }
    session.deployables.splice(idx, 1);
    return { ok: true, reason: "destroyed", applied: eff, immune: false, resisted: isResisted, vulnerable: isVulnerable, blockedByThreshold: false, collapsed: false, destroyed: true, zeroHpEffect: d.zeroHpEffect || "", instance: d };
  }
  return { ok: true, reason: "", applied: eff, immune: false, resisted: isResisted, vulnerable: isVulnerable, blockedByThreshold: false, collapsed: Boolean(d.collapsed), destroyed: false, zeroHpEffect: "", instance: d };
}

function healDeployableObject(session, deployableId, amount) {
  if (!session || !Array.isArray(session.deployables)) return { ok: false, healed: 0, instance: null };
  const d = session.deployables.find(item => item && item.id === deployableId);
  if (!d || d.maxHp == null) return { ok: false, healed: 0, instance: d || null };
  const delta = Math.max(0, Math.trunc(Number(amount) || 0));
  const prev = Math.max(0, Math.trunc(Number(d.hp) || 0));
  const next = Math.min(d.maxHp, prev + delta);
  d.hp = next;
  if (next > 0) d.collapsed = false;
  return { ok: true, healed: next - prev, instance: d };
}

function useDeployableCharge(session, deployableId, amount = 1) {
  if (!session || !Array.isArray(session.deployables)) return { ok: false, consumed: false, remaining: null, instance: null };
  const idx = session.deployables.findIndex(item => item && item.id === deployableId);
  if (idx < 0) return { ok: false, consumed: false, remaining: null, instance: null };
  const d = session.deployables[idx];
  if (d.charges == null) return { ok: true, consumed: false, remaining: null, instance: d };
  const spend = Math.max(1, Math.trunc(Number(amount) || 1));
  if (d.charges < spend) return { ok: false, consumed: false, remaining: d.charges, instance: d };
  d.charges = Math.max(0, d.charges - spend);
  if (d.charges === 0 && d.consumeOnZeroCharges) {
    session.deployables.splice(idx, 1);
    return { ok: true, consumed: true, remaining: 0, instance: d };
  }
  return { ok: true, consumed: false, remaining: d.charges, instance: d };
}

function setDeployableMode(session, deployableId, modeId) {
  if (!session || !Array.isArray(session.deployables)) return { ok: false, instance: null };
  const d = session.deployables.find(item => item && item.id === deployableId);
  if (!d) return { ok: false, instance: null };
  d.mode = String(modeId || "").trim();
  return { ok: true, instance: d };
}

function removeDeployableObject(session, deployableId) {
  if (!session || !Array.isArray(session.deployables)) return { ok: false, removed: null };
  const idx = session.deployables.findIndex(item => item && item.id === deployableId);
  if (idx < 0) return { ok: false, removed: null };
  const [removed] = session.deployables.splice(idx, 1);
  return { ok: true, removed };
}

function applyRestToDeployables(deployables, restKind) {
  const list = Array.isArray(deployables) ? deployables : [];
  const next = [];
  const removed = [];
  const repaired = [];
  const isLong = String(restKind || "").toLowerCase() === "long";
  for (const raw of list) {
    if (!raw || typeof raw !== "object") continue;
    const d = structuredClone(raw);
    const policy = isLong ? (d.longRestPolicy || "expire") : (d.shortRestPolicy || "expire");
    if (policy === "expire") {
      removed.push(d);
      continue;
    }
    if (!isLong && policy === "repair-half") {
      if (d.maxHp != null && d.maxHp > 0) {
        const half = Math.floor(d.maxHp / 2);
        const prev = Math.max(0, Math.trunc(Number(d.hp) || 0));
        if (prev < half) {
          d.hp = half;
          if (d.hp > 0) d.collapsed = false;
          repaired.push(d);
        }
      }
    } else if (isLong && (policy === "repair-full" || policy === "reset-destroyed")) {
      let changed = false;
      if (d.maxHp != null && d.hp !== d.maxHp) { d.hp = d.maxHp; changed = true; }
      if (d.collapsed) { d.collapsed = false; changed = true; }
      if (d.chargesMax != null && d.charges !== d.chargesMax) { d.charges = d.chargesMax; changed = true; }
      if (changed) repaired.push(d);
    }
    next.push(d);
  }
  return { next, removed, repaired };
}

function resolveDeployableOwnerActions(profile, session = null) {
  const list = Array.isArray(session?.deployables) ? session.deployables : [];
  if (!list.length) return [];
  const activeEffectNames = new Set();
  for (const e of (Array.isArray(session?.effects) ? session.effects : [])) {
    const nm = String(e?.name || "").trim().toLowerCase();
    if (nm) activeEffectNames.add(nm);
  }
  for (const c of (Array.isArray(session?.conditions) ? session.conditions : [])) {
    const nm = String(typeof c === "string" ? c : (c?.name || "")).trim().toLowerCase();
    if (nm) activeEffectNames.add(nm);
  }
  const condBlocked = Boolean(
    activeEffectNames.has("incapacitated")
    || activeEffectNames.has("paralyzed")
    || activeEffectNames.has("petrified")
    || activeEffectNames.has("stunned")
    || activeEffectNames.has("unconscious")
    || activeEffectNames.has("dead")
    || activeEffectNames.has("shocked")
  );
  const blocked = condBlocked || (session != null && typeof session.hp === "number" && session.hp <= 0);
  const reactionUsed = Boolean(
    session?.reactionUsed
    || session?.turnEconomy?.reactionUsed
    || (session?.playerCombat?.active && session?.playerCombat?.turnEconomy?.reactionUsed)
  );
  const canReactNow = !blocked && !reactionUsed;
  const out = [];
  for (const d of list) {
    if (!d || d.collapsed || d.armed === false) continue;
    if (!Array.isArray(d.interactions) || !d.interactions.length) continue;
    for (const it of d.interactions) {
      if (!it || (it.actorScope !== "owner" && it.actorScope !== "any")) continue;
      if (it.actionCost !== "reaction") continue;
      const summaryParts = [];
      if (it.condition) summaryParts.push(it.condition);
      if (it.formula) summaryParts.push(it.formula);
      const summary = summaryParts.join(" — ") || `${d.name} (${it.effectKind})`;
      const reactionBlocked = blocked || !canReactNow;
      const depKey = `deployable:${d.id}:${it.id}`;
      const normLbl = typeof normalizeName === "function" ? normalizeName(it.label) : String(it.label || "").trim().toLowerCase();
      const normSrc = typeof normalizeName === "function" ? normalizeName(d.sourceName || d.name) : String(d.sourceName || d.name || "").trim().toLowerCase();
      out.push({
        id: depKey,
        key: depKey,
        canonicalKey: depKey,
        baseKey: normLbl,
        sourceKey: normSrc,
        name: it.label,
        title: it.label,
        zone: "reaction",
        originalZone: "reaction",
        summary,
        source: { kind: d.sourceKind || "custom", name: d.sourceName || d.name },
        fromDeployableId: d.id,
        deployableName: d.name,
        deployableTemplateId: d.templateId,
        interactionId: it.id,
        interactionEffectKind: it.effectKind,
        resolutionKind: "utility",
        targetScope: "any",
        reactionKind: "standard",
        cadence: "unlimited",
        available: !reactionBlocked,
        disabled: reactionBlocked,
        disabledReason: reactionBlocked ? (blocked ? "Incapacitated" : (reactionUsed ? "Reaction already used" : "Reaction unavailable")) : "",
        active: false,
        grant: {
          type: "actionGrant",
          zone: "reaction",
          name: it.label,
          summary,
          resolutionKind: "utility",
          targetScope: "any",
          fromDeployableId: d.id,
          interactionId: it.id
        }
      });
    }
  }
  return out;
}

function _formatDeployableTokenLabel(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  const low = s.toLowerCase();
  if (low === "non-melee-weapon" || low === "non-melee-weapons") return "Non-melee weapons";
  if (low.endsWith(":weapon")) {
    const base = low.slice(0, -":weapon".length);
    return base.charAt(0).toUpperCase() + base.slice(1) + " weapons";
  }
  return s.replace(/[-_]+/g, " ").replace(/\b\w/g, ch => ch.toUpperCase());
}

function _formatDeployableDamageList(list) {
  if (!Array.isArray(list) || !list.length) return "";
  return list.map(_formatDeployableTokenLabel).filter(Boolean).join(", ");
}

function _formatDeployableSaveRule(saveRule) {
  const sr = String(saveRule || "none").trim();
  if (sr === "auto-fail-str-dex-con") return "Auto-fails Strength, Dexterity, Constitution saves";
  if (sr === "owner-pb") return "Uses owner Proficiency Bonus";
  return "";
}

function _formatDeployableActionCost(cost) {
  const c = String(cost || "action").trim().toLowerCase();
  if (c === "reaction") return "Reaction";
  if (c === "bonus") return "Bonus Action";
  if (c === "free") return "Free Action";
  return "Action";
}

function _formatDeployableActorScope(scope) {
  const s = String(scope || "owner").trim().toLowerCase();
  if (s === "ally") return "Ally";
  if (s === "any") return "Any";
  return "Owner";
}

function _formatDeployableRestPolicy(shortPol, longPol) {
  const labelMap = {
    expire: "expires",
    keep: "persists",
    "repair-half": "repairs half",
    "repair-full": "repairs full",
    "reset-destroyed": "resets destroyed"
  };
  const sTxt = labelMap[shortPol] || shortPol || "expires";
  const lTxt = labelMap[longPol] || longPol || "expires";
  if (sTxt === lTxt) return `Rest: ${sTxt}`;
  return `Short rest: ${sTxt} · Long rest: ${lTxt}`;
}

function _findDeployableTemplateForInstance(instance, profile, session) {
  if (!instance || typeof instance !== "object") return null;
  const tplId = String(instance.templateId || "").trim();
  if (tplId && profile && typeof resolveDeployableTemplates === "function") {
    const tpls = resolveDeployableTemplates(profile, session);
    const match = tpls.find(t => t && (t.id === tplId || t.templateId === tplId));
    if (match) return match;
  }
  if (instance.sourceKind === "power" && instance.sourceName && typeof powerRule === "function") {
    const pRec = powerRule(instance.sourceName);
    const raw = (Array.isArray(pRec?.activeEffects) ? pRec.activeEffects : []).find(e => e && e.type === "deployableObject" && (!tplId || e.id === tplId));
    if (raw) return resolveDeployableTemplate({ ...raw, source: { kind: "power", name: pRec.name } }, profile, session, { slotLevel: instance.slotLevel || 0 });
  }
  if (instance.sourceKind === "equipment" && instance.sourceName && typeof itemRule === "function") {
    const iRec = itemRule(instance.sourceName);
    if (iRec?.deployableSpec && typeof iRec.deployableSpec === "object") {
      return resolveDeployableTemplate({ ...iRec.deployableSpec, source: { kind: "equipment", name: iRec.name } }, profile, session);
    }
  }
  return null;
}

function deployPowerObjectsIfAny(profile, session, power, opts = {}) {
  if (!session || typeof session !== "object" || !power || typeof power !== "object") {
    return { deployed: [], removed: [], blocked: [] };
  }
  if (opts.deployObject === false) return { deployed: [], removed: [], blocked: [] };
  const effectsList = Array.isArray(power.activeEffects) ? power.activeEffects : [];
  const rawDeps = effectsList.filter(e => e && e.type === "deployableObject");
  if (!rawDeps.length) return { deployed: [], removed: [], blocked: [] };
  const slotLevel = Math.max(0, Math.trunc(Number(opts.slotLevel) || 0));
  const deployed = [];
  const removed = [];
  const blocked = [];
  for (const raw of rawDeps) {
    const tpl = resolveDeployableTemplate({
      ...raw,
      source: raw.source || { kind: "power", name: power.name }
    }, profile, session, { slotLevel });
    const count = (tpl.modes.length > 0 && opts.mode === tpl.modes[0]?.id && raw.maxInstancesFormula && String(raw.maxInstancesFormula).includes("slotLevel"))
      ? 1
      : Math.max(1, Math.min(Number(opts.count) || tpl.maxInstances || 1, tpl.maxInstances || 1));
    const res = deployBattlefieldObject(profile, session, {
      ...raw,
      source: raw.source || { kind: "power", name: power.name }
    }, {
      slotLevel,
      mode: opts.mode || "",
      concentrationName: power.concentration ? power.name : (opts.concentrationName || "")
    });
    if (res.ok && res.instance) {
      deployed.push(res.instance);
      if (Array.isArray(res.removed) && res.removed.length) removed.push(...res.removed);
      // Spawn additional instances when multi-instance count > 1 (e.g., overcharged multi-pack)
      for (let i = 1; i < count; i++) {
        const extra = deployBattlefieldObject(profile, session, {
          ...raw,
          source: raw.source || { kind: "power", name: power.name }
        }, {
          slotLevel,
          mode: opts.mode || "",
          concentrationName: power.concentration ? power.name : (opts.concentrationName || ""),
          name: count > 1 ? `${tpl.name} ${i + 1}` : tpl.name
        });
        if (extra.ok && extra.instance) {
          deployed.push(extra.instance);
          if (Array.isArray(extra.removed) && extra.removed.length) removed.push(...extra.removed);
        } else if (!extra.ok) {
          blocked.push(extra);
          break;
        }
      }
      if (count > 1 && deployed[0]) deployed[0].name = `${tpl.name} 1`;
    } else if (!res.ok) {
      blocked.push(res);
    }
  }
  if (opts.appendLastRoll && deployed.length) {
    session.lastRoll = (session.lastRoll ? session.lastRoll + " · " : "") + "Deployed: " + deployed.map(d => d.name).join(", ");
  }
  return { deployed, removed, blocked };
}

function deployEquipmentObjectIfAny(profile, session, item, rule, opts = {}) {
  if (!session || typeof session !== "object" || !rule || !rule.deployableSpec || typeof rule.deployableSpec !== "object") {
    return { ok: false, reason: "noSpec", instance: null, removed: [] };
  }
  const srcName = String(rule.name || item?.name || rule.deployableSpec.name || "Deployable").trim();
  return deployBattlefieldObject(profile, session, {
    ...rule.deployableSpec,
    source: rule.deployableSpec.source || { kind: "equipment", name: srcName }
  }, {
    mode: opts.mode || "",
    detonationMode: opts.detonationMode || "",
    note: opts.note || ""
  });
}

function _deployableActorIsExcluded(profile, excludeTypes) {
  if (!Array.isArray(excludeTypes) || !excludeTypes.length) return false;
  const spName = String(profile?.species || profile?.creatureType || "").toLowerCase();
  if (!spName) return false;
  for (const t of excludeTypes) {
    if (t && spName.includes(t.toLowerCase())) return true;
  }
  if (typeof speciesRecord === "function" && (excludeTypes.includes("droid") || excludeTypes.includes("construct"))) {
    const sp = speciesRecord(profile?.species || "");
    if (sp?.traits?.some(tr => /^droid$/i.test(String(tr?.name || "")))) return true;
  }
  return false;
}

function _companionCreatureIsExcluded(comp, excludeTypes) {
  if (!Array.isArray(excludeTypes) || !excludeTypes.length) return false;
  const cType = String(comp?.statblock?.type || comp?.statblock?.creatureType || comp?.type || "").toLowerCase();
  if (!cType) return false;
  return excludeTypes.some(t => t && cType.includes(t.toLowerCase()));
}

function _formatDeployableInteractionFormula(rawFormula, profile, session, slotLevel = 0) {
  let out = String(rawFormula || "").trim();
  if (!out) return "";
  out = out.replace(/\b(techMod|forceMod|strMod|dexMod|conMod|intMod|wisMod|chaMod|pb|prof|slotLevel)\b/gi, tok => {
    const val = _resolveDeployableFormulaToken(tok, profile, session, { slotLevel });
    return String(val);
  });
  out = out.replace(/\+\s*-(\d+)/g, "\u2212 $1").replace(/\+\s*0\b/g, "").replace(/\s{2,}/g, " ").trim();
  return out;
}

function openDeployableModal(deployableId, trigger = null, opts = {}) {
  const existing = getElementById("deployableModal");
  if (existing && existing.open) existing.close();

  const getCtx = () => {
    if (opts && opts.actor && opts.actor.profile && opts.actor.session) return opts.actor;
    if (typeof app !== "undefined" && app?.character?.profile && app?.character?.session) return app.character;
    return null;
  };
  const ctx0 = getCtx();
  if (!ctx0) return null;
  const inst0 = (Array.isArray(ctx0.session.deployables) ? ctx0.session.deployables : []).find(d => d && d.id === deployableId);
  if (!inst0) return null;

  const runMutate = (label, fn) => {
    if (typeof opts.hostMutate === "function") {
      return opts.hostMutate(label, fn);
    }
    if (typeof update === "function") {
      return update(label, fn);
    }
    fn(ctx0.session, ctx0.profile);
    if (typeof renderCompanionBar === "function") renderCompanionBar(ctx0.profile, ctx0.session);
    return undefined;
  };

  const { dialog, form, body, actions, confirm, cancel } = createModalFrame(inst0.name || "Deployable", trigger, {
    size: "reading"
  });
  dialog.id = "deployableModal";
  dialog.classList.add("deployableModal");
  if (typeof bindDialogPlaySurfaceContext === "function") bindDialogPlaySurfaceContext(dialog, opts.surfaceCtx || null);
  confirm.hidden = true;
  if (cancel) cancel.textContent = "Close";

  let feedbackText = "";
  let feedbackKind = "";

  const renderBody = () => {
    const ctx = getCtx();
    const profile = ctx?.profile || ctx0.profile;
    const session = ctx?.session || ctx0.session;
    const d = (Array.isArray(session?.deployables) ? session.deployables : []).find(item => item && item.id === deployableId);
    if (!d) {
      dialog.close();
      return;
    }
    const tpl = _findDeployableTemplateForInstance(d, profile, session);
    const titleEl = dialog.querySelector("h2");
    if (titleEl) titleEl.textContent = d.name || "Deployable";

    body.replaceChildren();

    // Header metadata (Tier-0 unboxed category + clickable .ruleLink to source)
    const metaRow = appendText(body, "div", "");
    metaRow.className = "deployableMetaRow";
    const catTxt = appendText(metaRow, "span", _formatDeployableTokenLabel(d.category || "utility"));
    catTxt.className = "deployableCategoryTag";
    if (d.sourceName) {
      metaRow.append(document.createTextNode(" · "));
      const srcLink = createRuleLink(d.sourceName, { kind: d.sourceKind || "custom", name: d.sourceName }, { profile, session });
      metaRow.append(srcLink);
    }
    if (d.concentrationName) {
      const cTag = appendText(metaRow, "span", "C · Concentration");
      cTag.className = "compBarConcTag";
    }
    if (d.collapsed) {
      const colTag = appendText(metaRow, "span", "Collapsed");
      colTag.className = "deployableStateTag is-warn";
    }

    if (feedbackText) {
      const fb = appendText(body, "div", feedbackText);
      fb.className = "deployableFeedback" + (feedbackKind === "warn" ? " is-warn" : (feedbackKind === "danger" ? " is-danger" : (feedbackKind === "ok" ? " is-ok" : "")));
      fb.setAttribute("role", "status");
    }

    // Mini-statblock strip (ONLY non-null/applicable fields)
    const statItems = [];
    if (d.ac != null) statItems.push(["AC", String(d.ac)]);
    if (d.damageThreshold > 0) statItems.push(["Damage Threshold", String(d.damageThreshold)]);
    if (d.duration) statItems.push(["Duration", d.duration]);
    const restText = _formatDeployableRestPolicy(d.shortRestPolicy, d.longRestPolicy);
    if (restText) statItems.push(["Policy", restText]);
    if (d.detonationMode) statItems.push(["Detonation", _formatDeployableTokenLabel(d.detonationMode)]);
    const immText = _formatDeployableDamageList(d.damageImmunities);
    if (immText) statItems.push(["Immunities", immText]);
    const resText = _formatDeployableDamageList(d.damageResistances);
    if (resText) statItems.push(["Resistances", resText]);
    const vulText = _formatDeployableDamageList(d.damageVulnerabilities);
    if (vulText) statItems.push(["Vulnerabilities", vulText]);
    const saveText = _formatDeployableSaveRule(d.saveRule);
    if (saveText) statItems.push(["Save Rule", saveText]);

    if (statItems.length) {
      const grid = appendText(body, "dl", "");
      grid.className = "deployableStatGrid";
      for (const [k, v] of statItems) {
        const dt = appendText(grid, "dt", k);
        dt.className = "deployableStatLabel";
        const dd = appendText(grid, "dd", v);
        dd.className = "deployableStatVal";
      }
    }

    // HP control (if destructible)
    if (d.maxHp != null) {
      const hpRow = appendText(body, "div", "");
      hpRow.className = "deployableControlRow";
      const hpLabel = appendText(hpRow, "span", `HP ${d.hp}/${d.maxHp}`);
      hpLabel.className = "deployableControlLabel" + (d.hp === 0 ? " is-zero" : "");

      const stepper = appendText(hpRow, "div", "");
      stepper.className = "resourcePoolControls";
      const decBtn = appendText(stepper, "button", "\u2212");
      decBtn.type = "button";
      decBtn.setAttribute("aria-label", `Decrease ${d.name} HP by 1`);
      decBtn.disabled = d.hp <= 0;
      decBtn.addEventListener("click", () => {
        let out = null;
        runMutate(`Damage ${d.name} (−1 HP)`, next => {
          out = damageDeployableObject(next, d.id, 1);
        });
        if (out?.destroyed) {
          feedbackText = out.zeroHpEffect ? `${d.name} destroyed — ${out.zeroHpEffect}` : `${d.name} destroyed.`;
          dialog.close();
          return;
        }
        feedbackText = out?.collapsed
          ? `${d.name} collapsed at 0 HP${out.zeroHpEffect ? " — " + out.zeroHpEffect : "."}`
          : `${d.name} HP: ${out?.instance?.hp ?? Math.max(0, d.hp - 1)}/${d.maxHp}`;
        feedbackKind = out?.collapsed ? "danger" : "";
        renderBody();
      });
      const incBtn = appendText(stepper, "button", "+");
      incBtn.type = "button";
      incBtn.setAttribute("aria-label", `Increase ${d.name} HP by 1`);
      incBtn.disabled = d.hp >= d.maxHp;
      incBtn.addEventListener("click", () => {
        let out = null;
        runMutate(`Repair ${d.name} (+1 HP)`, next => {
          out = healDeployableObject(next, d.id, 1);
        });
        feedbackText = `Repaired ${d.name} (+${out?.healed ?? 0} HP).`;
        feedbackKind = "ok";
        renderBody();
      });

      const dmgWrap = appendText(hpRow, "div", "");
      dmgWrap.className = "deployableInlineInput";
      const dmgInput = document.createElement("input");
      dmgInput.type = "number";
      dmgInput.inputMode = "numeric";
      dmgInput.min = "1";
      dmgInput.step = "1";
      dmgInput.placeholder = "Dmg";
      dmgInput.id = "deployableDamageInput";
      dmgInput.setAttribute("aria-label", `Damage amount for ${d.name}`);
      const dmgApplyBtn = appendText(dmgWrap, "button", "Damage");
      dmgApplyBtn.type = "button";
      dmgApplyBtn.className = "deployableActionBtn";
      dmgApplyBtn.addEventListener("click", () => {
        const amt = Math.max(0, Math.trunc(Number(dmgInput.value) || 0));
        if (amt <= 0) return;
        let out = null;
        runMutate(`Damage ${d.name} (${amt})`, next => {
          out = damageDeployableObject(next, d.id, amt);
        });
        if (!out?.ok) return;
        if (out.immune) {
          feedbackText = `${d.name} is immune to that damage.`;
          feedbackKind = "warn";
        } else if (out.blockedByThreshold) {
          feedbackText = `Blocked by Damage Threshold ${d.damageThreshold} (${amt} damage ignored).`;
          feedbackKind = "warn";
        } else if (out.destroyed) {
          if (typeof opts.onFeedback === "function") {
            opts.onFeedback(out.zeroHpEffect ? `${d.name} destroyed — ${out.zeroHpEffect}` : `${d.name} destroyed.`);
          }
          dialog.close();
          return;
        } else if (out.collapsed) {
          feedbackText = `${d.name} collapsed at 0 HP${out.zeroHpEffect ? " — " + out.zeroHpEffect : "."}`;
          feedbackKind = "danger";
        } else {
          feedbackText = `Applied ${out.applied} damage to ${d.name} (${out.instance.hp}/${d.maxHp} HP).`;
          feedbackKind = "";
        }
        renderBody();
      });
      dmgWrap.append(dmgInput);
      dmgWrap.append(dmgApplyBtn);

      // Repair / Heal control when damaged or collapsed
      if (d.hp < d.maxHp || d.collapsed) {
        const repWrap = appendText(body, "div", "");
        repWrap.className = "deployableControlRow";
        const repInput = document.createElement("input");
        repInput.type = "number";
        repInput.inputMode = "numeric";
        repInput.min = "1";
        repInput.step = "1";
        repInput.value = String(Math.max(1, d.maxHp - d.hp));
        repInput.id = "deployableRepairInput";
        repInput.setAttribute("aria-label", `Repair HP amount for ${d.name}`);
        const repBtn = appendText(repWrap, "button", d.collapsed ? "Repair & Restore" : "Repair");
        repBtn.type = "button";
        repBtn.className = "deployableActionBtn";
        repBtn.addEventListener("click", () => {
          const amt = Math.max(1, Math.trunc(Number(repInput.value) || 0));
          let out = null;
          runMutate(`Repair ${d.name} (+${amt} HP)`, next => {
            out = healDeployableObject(next, d.id, amt);
          });
          feedbackText = `Repaired ${d.name} (+${out?.healed ?? 0} HP · ${out?.instance?.hp ?? d.hp}/${d.maxHp}).`;
          feedbackKind = "ok";
          renderBody();
        });
        repWrap.append(repInput);
        repWrap.append(repBtn);
      }
    }

    // Charges control (if charge-based)
    if (d.chargesMax != null) {
      const chgRow = appendText(body, "div", "");
      chgRow.className = "deployableControlRow";
      appendText(chgRow, "span", `Charges ${d.charges}/${d.chargesMax}`).className = "deployableControlLabel";
      const chgStepper = appendText(chgRow, "div", "");
      chgStepper.className = "resourcePoolControls";
      const spendChgBtn = appendText(chgStepper, "button", "\u2212");
      spendChgBtn.type = "button";
      spendChgBtn.setAttribute("aria-label", `Spend 1 charge on ${d.name}`);
      spendChgBtn.disabled = d.charges <= 0;
      spendChgBtn.addEventListener("click", () => {
        let out = null;
        runMutate(`Use charge on ${d.name}`, next => {
          out = useDeployableCharge(next, d.id, 1);
        });
        if (out?.consumed) {
          dialog.close();
          return;
        }
        feedbackText = `Charges remaining: ${out?.remaining ?? 0}/${d.chargesMax}`;
        feedbackKind = "";
        renderBody();
      });
      const addChgBtn = appendText(chgStepper, "button", "+");
      addChgBtn.type = "button";
      addChgBtn.setAttribute("aria-label", `Restore 1 charge on ${d.name}`);
      addChgBtn.disabled = d.charges >= d.chargesMax;
      addChgBtn.addEventListener("click", () => {
        runMutate(`Restore charge on ${d.name}`, next => {
          const found = (next.deployables || []).find(item => item && item.id === d.id);
          if (found && found.chargesMax != null) found.charges = Math.min(found.chargesMax, (found.charges || 0) + 1);
        });
        feedbackText = `Charges remaining: ${Math.min(d.chargesMax, d.charges + 1)}/${d.chargesMax}`;
        feedbackKind = "ok";
        renderBody();
      });
    }

    // Mode Switcher (pickerChip buttons, zero native dropdowns)
    const modes = Array.isArray(tpl?.modes) ? tpl.modes : [];
    if (modes.length > 0) {
      const modeSec = appendText(body, "div", "");
      modeSec.className = "deployableSection";
      appendText(modeSec, "h3", "Mode").className = "deployableSectionTitle";
      const chipRow = appendText(modeSec, "div", "");
      chipRow.className = "row wrap";
      chipRow.setAttribute("role", "group");
      chipRow.setAttribute("aria-label", "Deployable mode");
      for (const m of modes) {
        const btn = appendText(chipRow, "button", m.label);
        btn.type = "button";
        btn.className = "pickerChip";
        btn.dataset.modeId = m.id;
        btn.setAttribute("aria-pressed", String(d.mode === m.id));
        btn.addEventListener("click", () => {
          runMutate(`${d.name}: mode ${m.label}`, next => {
            setDeployableMode(next, d.id, m.id);
          });
          feedbackText = `Mode set to ${m.label}.`;
          feedbackKind = "";
          renderBody();
        });
      }
      const activeMode = modes.find(m => m.id === d.mode) || modes[0];
      if (activeMode) {
        const modeDetails = [activeMode.footprint, activeMode.cover, activeMode.summary].filter(Boolean).join(" · ");
        if (modeDetails) {
          const mNote = appendText(modeSec, "p", modeDetails);
          mNote.className = "muted deployableSubNote";
        }
      }
    }

    // Data-driven Interactions (ZERO hardcoded entity names)
    const interactions = Array.isArray(d.interactions) ? d.interactions : [];
    if (interactions.length > 0) {
      const intSec = appendText(body, "div", "");
      intSec.className = "deployableSection";
      appendText(intSec, "h3", "Actions & Interactions").className = "deployableSectionTitle";
      for (const it of interactions) {
        const card = appendText(intSec, "div", "");
        card.className = "deployableInteractionRow";
        if (opts.interactionId && opts.interactionId === it.id) card.classList.add("is-highlighted");
        const head = appendText(card, "div", "");
        head.className = "deployableInteractionHead";
        const info = appendText(head, "div", "");
        info.className = "deployableInteractionInfo";
        appendText(info, "strong", it.label);
        const metaParts = [_formatDeployableActionCost(it.actionCost), _formatDeployableActorScope(it.actorScope)];
        if (it.formula) metaParts.push(_formatDeployableInteractionFormula(it.formula, profile, session, d.slotLevel || 0));
        if (it.consumeCharge > 0) metaParts.push(`Uses ${it.consumeCharge} chg`);
        appendText(info, "span", metaParts.join(" · ")).className = "deployableInteractionMeta";
        if (it.condition) appendText(info, "p", it.condition).className = "muted deployableSubNote";

        let selectedTargetVal = "external";
        let healInput = null;
        if (it.effectKind === "heal") {
          const comps = Array.isArray(session?.companions) ? session.companions.filter(c => c && typeof c === "object") : [];
          const selfExcluded = _deployableActorIsExcluded(profile, it.excludeCreatureTypes);
          const pickWrap = appendText(card, "div", "");
          pickWrap.className = "allyTargetPicker";
          const pickRow = appendText(pickWrap, "div", "");
          pickRow.className = "row wrap";
          const targetChoices = [{ value: "external", label: "External ally" }];
          if (!selfExcluded) targetChoices.push({ value: "self", label: `Self (${profile.name || "Owner"})` });
          for (const c of comps) {
            if (!_companionCreatureIsExcluded(c, it.excludeCreatureTypes)) {
              targetChoices.push({ value: `comp:${c.id}`, label: c.name || "Companion", compId: c.id });
            }
          }
          for (const tc of targetChoices) {
            const tBtn = appendText(pickRow, "button", tc.label);
            tBtn.type = "button";
            tBtn.className = "allyTargetChip";
            tBtn.setAttribute("aria-pressed", String(selectedTargetVal === tc.value));
            tBtn.addEventListener("click", () => {
              selectedTargetVal = tc.value;
              for (const el of pickRow.querySelectorAll("button")) {
                el.setAttribute("aria-pressed", String(el === tBtn));
              }
            });
          }
          const hRow = appendText(pickWrap, "div", "");
          hRow.className = "deployableInlineInput";
          const hLbl = appendText(hRow, "label", "Rolled heal HP");
          hLbl.className = "muted";
          healInput = document.createElement("input");
          healInput.type = "number";
          healInput.inputMode = "numeric";
          healInput.min = "0";
          healInput.step = "1";
          healInput.placeholder = "0";
          healInput.setAttribute("aria-label", `Rolled healing amount for ${it.label}`);
          hRow.append(healInput);
        }

        const actBtn = appendText(head, "button", it.effectKind === "detonate" ? "Detonate" : "Trigger");
        actBtn.type = "button";
        actBtn.className = "deployableActionBtn";
        actBtn.dataset.interactionId = it.id;
        actBtn.disabled = Boolean(it.consumeCharge > 0 && d.charges != null && d.charges < it.consumeCharge);
        actBtn.addEventListener("click", () => {
          const healAmt = healInput ? Math.max(0, Math.trunc(Number(healInput.value) || 0)) : 0;
          let out = null;
          let appliedTarget = "";
          runMutate(`${d.name}: ${it.label}`, (next, prof) => {
            if (it.consumeCharge > 0) {
              out = useDeployableCharge(next, d.id, it.consumeCharge);
            }
            if (it.effectKind === "heal" && healAmt > 0) {
              if (selectedTargetVal === "self" && typeof recoverHP === "function") {
                recoverHP(next, healAmt, hitPointMaximum(prof || profile, next));
                appliedTarget = `${prof?.name || profile.name || "Self"} (+${healAmt} HP)`;
              } else if (selectedTargetVal.startsWith("comp:") && Array.isArray(next.companions)) {
                const cid = selectedTargetVal.slice("comp:".length);
                const comp = next.companions.find(c => c && String(c.id) === cid);
                if (comp) {
                  if (typeof applyAllyTargetedOutcomeToCompanion === "function") {
                    applyAllyTargetedOutcomeToCompanion(comp, prof || profile, next, { healAmount: healAmt, ownerName: prof?.name || profile.name || "Owner" });
                  } else {
                    const maxC = Number(comp.statblock?.hp?.average) || 1;
                    comp.hp = Math.min(maxC, (Number(comp.hp) || 0) + healAmt);
                  }
                  appliedTarget = `${comp.name || "Companion"} (+${healAmt} HP)`;
                }
              }
            }
            const parts = [`${d.name}: ${it.label}`];
            if (it.formula) parts.push(it.formula);
            if (appliedTarget) parts.push(appliedTarget);
            next.lastRoll = parts.join(" · ");
          });
          if (out?.consumed) {
            dialog.close();
            return;
          }
          feedbackText = `Triggered ${it.label}${appliedTarget ? " → " + appliedTarget : ""}${it.consumeCharge > 0 && out?.remaining != null ? ` (${out.remaining}/${d.chargesMax} chg left)` : ""}.`;
          feedbackKind = "ok";
          renderBody();
        });
      }
    }

    if (d.note) {
      const noteEl = appendText(body, "p", d.note);
      noteEl.className = "muted deployableSubNote";
    }
  };

  // Footer Dismiss / Remove button
  const dismissBtn = appendText(actions, "button", "Dismiss / Remove");
  dismissBtn.type = "button";
  dismissBtn.className = "deployableDismissBtn";
  dismissBtn.addEventListener("click", () => {
    runMutate(`Dismiss ${inst0.name}`, next => {
      removeDeployableObject(next, deployableId);
      next.lastRoll = `Dismissed ${inst0.name}`;
    });
    dialog.close();
  });

  form.addEventListener("submit", ev => {
    ev.preventDefault();
    dialog.close();
  });
  dialog.addEventListener("close", () => {
    if (typeof restoreDialogFocus === "function") restoreDialogFocus(trigger);
    dialog.remove();
  });

  renderBody();
  dialog.showModal();
  return dialog;
}

function openDeployableDeployModal(rawSpec, trigger = null, opts = {}) {
  const existing = getElementById("deployableDeployModal");
  if (existing && existing.open) existing.close();

  const getCtx = () => {
    if (opts && opts.actor && opts.actor.profile && opts.actor.session) return opts.actor;
    if (typeof app !== "undefined" && app?.character?.profile && app?.character?.session) return app.character;
    return null;
  };
  const ctx0 = getCtx();
  if (!ctx0 || !rawSpec || typeof rawSpec !== "object") return null;

  const tpl = resolveDeployableTemplate(rawSpec, ctx0.profile, ctx0.session, opts);
  const matching = (Array.isArray(ctx0.session.deployables) ? ctx0.session.deployables : []).filter(d => d && d.templateId === tpl.id);
  const activeCount = matching.length;
  const atCap = activeCount >= tpl.maxInstances;
  const isBlocked = tpl.overflowPolicy === "block" && atCap;
  const willReplaceOldest = tpl.overflowPolicy === "replace-oldest" && atCap;

  const runMutate = (label, fn) => {
    if (typeof opts.hostMutate === "function") return opts.hostMutate(label, fn);
    if (typeof opts.surfaceCtx?.mutate === "function") return opts.surfaceCtx.mutate(label, fn);
    if (typeof opts.hostAdapter?.mutate === "function") return opts.hostAdapter.mutate(label, fn);
    if (typeof update === "function") return update(label, fn);
    fn(ctx0.session, ctx0.profile);
    if (typeof renderCompanionBar === "function") renderCompanionBar(ctx0.profile, ctx0.session);
    return undefined;
  };

  const { dialog, form, body, confirm, cancel } = createModalFrame(tpl.name || "Deploy", trigger, {
    size: "reading"
  });
  dialog.id = "deployableDeployModal";
  dialog.classList.add("deployableModal");
  if (typeof bindDialogPlaySurfaceContext === "function") bindDialogPlaySurfaceContext(dialog, opts.surfaceCtx || null);
  confirm.textContent = isBlocked ? "Cap Reached" : (willReplaceOldest ? "Replace & Deploy" : "Deploy");
  confirm.classList.add("restPrimary");
  confirm.disabled = isBlocked;
  if (cancel) cancel.textContent = "Cancel";

  let selectedMode = String(opts.initialMode || tpl.modes[0]?.id || "");

  const renderBody = () => {
    body.replaceChildren();

    // Header metadata
    const metaRow = appendText(body, "div", "");
    metaRow.className = "deployableMetaRow";
    appendText(metaRow, "span", _formatDeployableTokenLabel(tpl.category || "utility")).className = "deployableCategoryTag";
    if (tpl.sourceName) {
      metaRow.append(document.createTextNode(" · "));
      metaRow.append(createRuleLink(tpl.sourceName, { kind: tpl.sourceKind || "custom", name: tpl.sourceName }, { profile: ctx0.profile, session: ctx0.session }));
    }
    const capTag = appendText(metaRow, "span", `${activeCount}/${tpl.maxInstances} active`);
    capTag.className = "deployableStateTag" + (isBlocked ? " is-warn" : "");
    if (tpl.concentrationLinked) {
      const cTag = appendText(metaRow, "span", "C · Concentration");
      cTag.className = "compBarConcTag";
    }

    // Instance cap feedback banner
    if (isBlocked) {
      const fb = appendText(body, "div", `${activeCount}/${tpl.maxInstances} active — cap reached. Dismiss or remove an existing instance before deploying another.`);
      fb.className = "deployableFeedback is-warn";
      fb.setAttribute("role", "status");
    } else if (willReplaceOldest) {
      const fb = appendText(body, "div", `${activeCount}/${tpl.maxInstances} active — deploying will replace the oldest active instance.`);
      fb.className = "deployableFeedback is-warn";
      fb.setAttribute("role", "status");
    }

    // Mini stat grid (non-null fields only)
    const statItems = [];
    if (tpl.ac != null) statItems.push(["AC", String(tpl.ac)]);
    if (tpl.maxHp != null) statItems.push(["HP", String(tpl.maxHp)]);
    if (tpl.damageThreshold > 0) statItems.push(["Damage Threshold", String(tpl.damageThreshold)]);
    if (tpl.duration) statItems.push(["Duration", tpl.duration]);
    const restText = _formatDeployableRestPolicy(tpl.shortRestPolicy, tpl.longRestPolicy);
    if (restText) statItems.push(["Policy", restText]);
    if (statItems.length) {
      const grid = appendText(body, "dl", "");
      grid.className = "deployableStatGrid";
      for (const [k, v] of statItems) {
        appendText(grid, "dt", k).className = "deployableStatLabel";
        appendText(grid, "dd", v).className = "deployableStatVal";
      }
    }

    // Mode selection (pickerChip buttons, zero native <select>)
    if (tpl.modes.length > 0) {
      const modeSec = appendText(body, "div", "");
      modeSec.className = "deployableSection";
      appendText(modeSec, "h3", "Mode").className = "deployableSectionTitle";
      const chipRow = appendText(modeSec, "div", "");
      chipRow.className = "row wrap";
      chipRow.setAttribute("role", "group");
      chipRow.setAttribute("aria-label", "Select deployable mode");
      for (const m of tpl.modes) {
        const btn = appendText(chipRow, "button", m.label);
        btn.type = "button";
        btn.className = "pickerChip";
        btn.dataset.modeId = m.id;
        btn.setAttribute("aria-pressed", String(selectedMode === m.id));
        btn.addEventListener("click", () => {
          selectedMode = m.id;
          renderBody();
        });
      }
      const activeMode = tpl.modes.find(m => m.id === selectedMode) || tpl.modes[0];
      if (activeMode) {
        const modeDetails = [activeMode.footprint, activeMode.cover, activeMode.summary].filter(Boolean).join(" · ");
        if (modeDetails) {
          const mNote = appendText(modeSec, "p", modeDetails);
          mNote.className = "muted deployableSubNote";
        }
      }
    }

    if (tpl.note) {
      const noteEl = appendText(body, "p", tpl.note);
      noteEl.className = "muted deployableSubNote";
    }
  };

  form.addEventListener("submit", ev => {
    ev.preventDefault();
    if (isBlocked) return;
    if (typeof opts.onConfirm === "function") {
      dialog.close();
      opts.onConfirm(selectedMode);
      return;
    }
    const modeRec = tpl.modes.find(m => m.id === selectedMode);
    const modeSuffix = modeRec?.label ? ` (${modeRec.label})` : "";
    let depRes = null;
    runMutate(`Deployed ${tpl.name}${modeSuffix}`, (next, prof) => {
      depRes = deployBattlefieldObject(prof || ctx0.profile, next, rawSpec, {
        mode: selectedMode,
        slotLevel: opts.slotLevel
      });
    });
    if (depRes && !depRes.ok && depRes.reason === "instanceCap") {
      if (typeof opts.onFeedback === "function") {
        opts.onFeedback(`${tpl.name}: ${depRes.activeCount}/${depRes.maxInstances} active (cap reached).`);
      }
    } else if (depRes?.ok && depRes.removed?.length && typeof opts.onFeedback === "function") {
      opts.onFeedback(`Deployed ${tpl.name}${modeSuffix} (replaced oldest instance).`);
    }
    dialog.close();
  });

  renderBody();
  dialog.showModal();
  return dialog;
}

function _resolveUnpairedDeployableZone(ud, zones, fallback) {
  if (!zones || typeof zones !== "object") return fallback;
  const explicit = String(ud?.deployZone || ud?.actionZone || ud?.actionCost || "").trim().toLowerCase();
  if (explicit === "bonus" && zones.bonus) return zones.bonus;
  if (explicit === "reaction" && zones.reaction) return zones.reaction;
  if (explicit === "free" && zones.free) return zones.free;
  if (explicit === "action" && zones.action) return zones.action;
  const note = String(ud?.note || "").toLowerCase();
  if (/\bas a bonus action\b/.test(note) && !/\baction or bonus action\b/.test(note) && zones.bonus) return zones.bonus;
  if (/\bas a reaction\b/.test(note) && !/\baction or reaction\b/.test(note) && zones.reaction) return zones.reaction;
  return zones.action || fallback;
}

function triggerPlayViewArchetypeDeploy(rawSpec, trigger, opts = {}) {
  const actor = opts.actor || (typeof app !== "undefined" ? app.character : null);
  if (!actor?.profile || !actor?.session || !rawSpec) return null;
  const surfCtx = opts.surfaceCtx || (typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null);
  const hostMutate = typeof opts.hostMutate === "function"
    ? opts.hostMutate
    : (typeof surfCtx?.hostAdapter?.mutate === "function" ? surfCtx.hostAdapter.mutate.bind(surfCtx.hostAdapter) : null);
  const tpl = resolveDeployableTemplate(rawSpec, actor.profile, actor.session, opts);
  const runConfirm = modeId => {
    const modeRec = modeId ? tpl.modes.find(m => m.id === modeId) : null;
    const modeSuffix = modeRec?.label ? ` (${modeRec.label})` : "";
    const title = opts.title || tpl.name;
    const labelPrefix = opts.isConcentrationActivate ? "Activated " : "Deployed ";
    let depRes = null;
    const doMut = (next, prof) => {
      if (typeof opts.beforeDeploy === "function") opts.beforeDeploy(next, prof || actor.profile);
      depRes = deployBattlefieldObject(prof || actor.profile, next, rawSpec, {
        mode: modeId || undefined,
        concentrationName: opts.concentrationName || (tpl.concentrationLinked ? (tpl.concentrationName || tpl.name) : "")
      });
    };
    if (hostMutate) hostMutate(labelPrefix + title + modeSuffix, doMut);
    else if (typeof update === "function") update(labelPrefix + title + modeSuffix + (opts.toastSuffix || ""), doMut);
    if (depRes && typeof opts.onResult === "function") opts.onResult(tpl.name, depRes, modeSuffix);
    return depRes;
  };
  if (tpl.modes.length > 1 && !opts.skipModal) {
    return openDeployableDeployModal(rawSpec, trigger, {
      actor,
      surfaceCtx: surfCtx || null,
      hostMutate,
      onConfirm: runConfirm,
      onFeedback: opts.onFeedback
    });
  }
  return runConfirm("");
}

function buildPlayViewArchetypeDeployableIndex(profile, session) {
  const byId = new Map();
  const byKey = new Map();
  const matchedIds = new Set();
  const all = resolveCombatEffects(profile, session)?.deployableObjects || [];
  for (const r of all) {
    if (!r || typeof r !== "object") continue;
    const sk = String(r.source?.kind || r.sourceKind || "").trim().toLowerCase();
    if (sk === "equipment" || sk === "power") continue;
    const did = String(r.id || r.templateId || normalizeName(r.name || r.sourceName || "")).trim();
    if (did) byId.set(did, r);
  }
  for (const d of byId.values()) {
    for (const k of [d.name, d.id, d.sourceName]) {
      const n = normalizeName(k || "");
      if (n && !byKey.has(n)) byKey.set(n, d);
    }
  }
  const notifyResult = (nm, res, ms = "") => {
    const msg = !res
      ? ""
      : (!res.ok && res.reason === "instanceCap"
        ? `${nm}: ${res.activeCount}/${res.maxInstances} active (cap reached).`
        : (res.ok && Array.isArray(res.removed) && res.removed.length
          ? `Deployed ${nm}${ms} (replaced oldest instance).`
          : ""));
    if (msg && typeof notice !== "undefined") {
      notice = msg;
      if (typeof _syncFeedbackToast === "function") _syncFeedbackToast(notice);
    }
  };
  const evalCap = r => {
    const t = resolveDeployableTemplate(r, profile, session);
    const activeCount = (Array.isArray(session?.deployables) ? session.deployables : []).filter(d => d && d.templateId === t.id).length;
    return {
      id: t.id,
      name: t.name,
      maxInstances: t.maxInstances,
      activeCount,
      isBlocked: t.overflowPolicy === "block" && activeCount >= t.maxInstances,
      concentrationLinked: t.concentrationLinked,
      ac: t.ac,
      maxHp: t.maxHp,
      duration: t.duration
    };
  };
  return {
    byId,
    byKey,
    matchedIds,
    findPaired: ga => ga && byKey.size
      ? (byKey.get(normalizeName(ga.name || "")) || byKey.get(normalizeName(ga.title || "")) || byKey.get(normalizeName(ga.canonicalKey || "")) || null)
      : null,
    evalCap,
    notifyResult
  };
}

function applyPlayViewPairedDeployable(ctx) {
  const { index, ga, ag, title, srcName, profile, session, linkedRes, secondaryRes, canSpend, isToggleEffect, toggleActive, agEffectMeta, finalExtras, useHandler, spendFn, fallbackConfirmFn, mkEl, mkBtn, interp, surfaceCtx, hostMutate } = ctx;
  const paired = !ga?.fromDeployableId ? index?.findPaired?.(ga) : null;
  if (!paired) return { extras: finalExtras, useHandler, useLabel: "", disabled: false };
  const pc = index.evalCap(paired);
  index.matchedIds.add(pc.id);
  const nextExtras = Array.isArray(finalExtras) ? finalExtras.slice() : [];
  nextExtras.push(mkEl("span", "actionCostPill" + (pc.isBlocked ? " is-empty" : ""), `${pc.activeCount}/${pc.maxInstances}`));
  if (pc.isBlocked && !toggleActive) nextExtras.push(mkEl("span", "actionReqPill", "Cap reached"));
  const toastSuffix = (ga.usingFallbackCost && ga.fallbackCost && typeof _formatFallbackCostBadge === "function")
    ? ` (Fallback: ${_formatFallbackCostBadge(ga.fallbackCost)})`
    : "";
  const invoke = (trig, extraOpts = {}) => triggerPlayViewArchetypeDeploy(paired, trig, {
    actor: { profile, session },
    surfaceCtx: surfaceCtx || null,
    hostMutate: hostMutate || null,
    title,
    toastSuffix,
    onResult: index.notifyResult,
    ...extraOpts
  });
  if (isToggleEffect && pc.concentrationLinked) {
    if (!toggleActive) {
      const cn = ag.toggleEffect?.name || paired.concentrationName || title;
      const runActivate = trig => invoke(trig, {
        title: cn,
        isConcentrationActivate: true,
        concentrationName: cn,
        beforeDeploy: (next, prof) => {
          if (canSpend && typeof spendFn === "function") spendFn(prof, next, ga, linkedRes, secondaryRes, ag, srcName, title);
          if (typeof applyToggleEffectGrant === "function") {
            applyToggleEffectGrant(next, ag, { profile: prof, fallbackTitle: title, meta: agEffectMeta });
          } else if (typeof conditionEntry === "function" && Array.isArray(next.effects)) {
            if (!next.effects.some(e => normalizeName(e.name) === normalizeName(cn))) {
              next.effects.push(conditionEntry(cn, 1, false, {
                id: newID(),
                note: typeof interp === "function" ? interp(ag.toggleEffect?.note || ag.summary || cn) : cn,
                persistent: false,
                ...agEffectMeta
              }));
            }
            if (ag.toggleEffect?.concentration) next.concentration = cn;
          }
        }
      });
      return {
        extras: nextExtras,
        useLabel: "",
        disabled: false,
        useHandler: ev => {
          const tr = ev?.currentTarget || null;
          if (typeof applyToggleEffectGrant !== "function" && typeof ensureActiveEffectsLoaded === "function") {
            ensureActiveEffectsLoaded().then(() => runActivate(tr));
          } else {
            runActivate(tr);
          }
        }
      };
    }
    if (pc.maxInstances > 1 && !pc.isBlocked) {
      const addBtn = mkBtn("swActionUseBtn", "+ Deploy");
      addBtn.setAttribute("aria-label", `Deploy another ${pc.name}`);
      addBtn.addEventListener("click", ev => invoke(ev?.currentTarget || null));
      nextExtras.push(addBtn);
    }
    return { extras: nextExtras, useHandler, useLabel: "", disabled: false };
  }
  return {
    extras: nextExtras,
    useLabel: pc.isBlocked ? "Cap" : "Deploy",
    disabled: pc.isBlocked,
    useHandler: ev => {
      if (pc.isBlocked) {
        index.notifyResult(pc.name || title, { ok: false, reason: "instanceCap", activeCount: pc.activeCount, maxInstances: pc.maxInstances });
        return;
      }
      const tr = ev?.currentTarget || null;
      const go = () => invoke(tr, {
        beforeDeploy: canSpend && typeof spendFn === "function"
          ? (next, prof) => spendFn(prof, next, ga, linkedRes, secondaryRes, ag, srcName, title)
          : null
      });
      if (ga.usingFallbackCost && ga.fallbackCost && ga.fallbackAffordable && typeof fallbackConfirmFn === "function") {
        fallbackConfirmFn(ga, title, tr, go);
      } else {
        go();
      }
    }
  };
}

function renderPlayViewUnpairedDeployables(ctx) {
  const { index, profile, session, zoneNode, zones, renderedNames, renderedReg, actionEntryFn, detailsFn, mkEl, surfaceCtx, hostMutate } = ctx;
  if (!index || (!zoneNode && !zones) || typeof actionEntryFn !== "function") return;
  for (const ud of index.byId.values()) {
    const uc = index.evalCap(ud);
    const uk = normalizeName(uc.name);
    if (index.matchedIds.has(uc.id) || (uk && renderedNames.has(uk))) continue;
    if (uk) renderedNames.add(uk);
    const targetZone = _resolveUnpairedDeployableZone(ud, zones, zoneNode);
    if (!targetZone) continue;
    const un = String(ud.note || "").trim();
    const parts = [];
    if (uc.ac != null) parts.push(`AC ${uc.ac}`);
    if (uc.maxHp != null) parts.push(`HP ${uc.maxHp}`);
    if (uc.duration) parts.push(uc.duration);
    if (un) parts.push(un.length > 120 ? `${un.slice(0, 117)}…` : un);
    const summary = parts.join(" · ") || "Deployable battlefield object";
    const extras = [mkEl("span", "actionCostPill" + (uc.isBlocked ? " is-empty" : ""), `${uc.activeCount}/${uc.maxInstances}`)];
    if (uc.isBlocked) extras.push(mkEl("span", "actionReqPill", "Cap reached"));
    const facts = [
      ["Capacity", `${uc.activeCount}/${uc.maxInstances} active`],
      ...(uc.ac != null ? [["AC", String(uc.ac)]] : []),
      ...(uc.maxHp != null ? [["HP", String(uc.maxHp)]] : []),
      ...(uc.duration ? [["Duration", uc.duration]] : [])
    ];
    const row = actionEntryFn(targetZone, uc.name, summary, {
      actionId: `deployable-template:${uc.id}`,
      canonicalName: uc.name,
      registry: renderedReg,
      use: ev => {
        const tr = ev?.currentTarget || null;
        if (uc.isBlocked) {
          index.notifyResult(uc.name, { ok: false, reason: "instanceCap", activeCount: uc.activeCount, maxInstances: uc.maxInstances });
          return;
        }
        triggerPlayViewArchetypeDeploy(ud, tr, {
          actor: { profile, session },
          surfaceCtx: surfaceCtx || null,
          hostMutate: hostMutate || null,
          onResult: index.notifyResult
        });
      },
      useLabel: uc.isBlocked ? "Cap" : "Deploy",
      disabled: uc.isBlocked,
      extras,
      details: typeof detailsFn === "function"
        ? detailsFn(String(ud.source?.name || ud.sourceName || uc.name), String(ud.source?.kind || ud.sourceKind || "archetype"), uc.name, summary, facts, ud.source || null)
        : undefined
    });
    if (row?.dataset) row.dataset.deployableTemplateId = uc.id;
  }
}

function mountCastDeployableToggle(container, power, onChange) {
  const raw = Array.isArray(power?.activeEffects) ? power.activeEffects.find(e => e && e.type === "deployableObject") : null;
  if (!raw || !container) return null;
  let checked = true;
  let mode = String(raw.modes?.[0]?.id || "");
  const emit = () => { if (typeof onChange === "function") onChange({ checked, mode }); };
  const wrap = appendText(container, "div", "");
  wrap.className = "castPreControl deployableCastToggle";
  wrap.id = "castDeployableGroup";
  const lbl = appendText(wrap, "label", "");
  lbl.className = "row";
  const chk = document.createElement("input");
  chk.type = "checkbox";
  chk.id = "castDeployableToggle";
  chk.checked = true;
  let modesWrap = null;
  chk.addEventListener("change", () => {
    checked = chk.checked;
    if (modesWrap) modesWrap.hidden = !checked;
    emit();
  });
  lbl.append(chk);
  appendText(lbl, "span", "Deploy to Field Assets");
  const modes = Array.isArray(raw.modes) ? raw.modes : [];
  if (modes.length) {
    modesWrap = appendText(wrap, "div", "");
    modesWrap.className = "row wrap";
    modesWrap.style.marginTop = "6px";
    modesWrap.setAttribute("role", "group");
    modesWrap.setAttribute("aria-label", "Initial deployable mode");
    for (const m of modes) {
      const b = appendText(modesWrap, "button", m.label || m.id);
      b.type = "button";
      b.className = "swPropChip";
      b.dataset.deployMode = m.id;
      b.setAttribute("aria-pressed", String(mode === m.id));
      b.addEventListener("click", () => {
        mode = m.id;
        for (const el of modesWrap.querySelectorAll("button")) {
          el.setAttribute("aria-pressed", String(el === b));
        }
        emit();
      });
    }
  }
  emit();
  return wrap;
}

function _formatDeployableChipTelemetry(d) {
  const parts = [];
  if (d.maxHp != null) {
    parts.push(`${d.hp}/${d.maxHp} HP`);
    if (d.ac != null) parts.push(`AC ${d.ac}`);
  } else if (d.chargesMax != null) {
    parts.push(`${d.charges}/${d.chargesMax} chg`);
    if (d.duration) parts.push(d.duration);
  } else if (d.duration) {
    if (d.armed !== false) parts.push("Armed");
    parts.push(d.duration);
  } else if (d.ac != null) {
    parts.push(`AC ${d.ac}`);
  } else if (d.armed !== false) {
    parts.push("Armed");
  }
  return parts.join(" · ");
}

function renderDeployableChips(listEl, deployables, opts) {
  if (!listEl || !Array.isArray(deployables)) return;
  for (const d of deployables) {
    const isZero = d.maxHp != null && d.hp <= 0;
    const isLow = d.maxHp != null && d.maxHp > 0 && !isZero && (d.hp / d.maxHp) <= 0.25;
    const isMid = d.maxHp != null && d.maxHp > 0 && !isZero && !isLow && (d.hp / d.maxHp) <= 0.5;
    const chip = appendText(listEl, "button", "");
    chip.type = "button";
    chip.className = "compBarChip deployableChip" + (isZero ? " is-zero" : (isLow ? " is-low" : (isMid ? " is-mid" : "")));
    chip.dataset.deployableId = d.id;
    chip.setAttribute("aria-haspopup", "dialog");
    const modeLbl = d.mode ? String(d.mode).replace(/[-_]+/g, " ").replace(/\b\w/g, ch => ch.toUpperCase()) : "";
    appendText(chip, "strong", modeLbl ? `${d.name || "Deployable"} · ${modeLbl}` : (d.name || "Deployable"));
    const statsTxt = _formatDeployableChipTelemetry(d);
    if (statsTxt) appendText(chip, "span", statsTxt).className = "compBarStats";
    if (d.collapsed) appendText(chip, "small", "Collapsed").className = "compBarConcTag";
    else if (d.armed === false) appendText(chip, "small", "Arming").className = "compBarConcTag";
    if (d.concentrationName) {
      const ct = appendText(chip, "small", "C");
      ct.className = "compBarConcTag";
      ct.setAttribute("aria-label", "Concentrating: " + d.concentrationName);
    }
    chip.addEventListener("click", ev => {
      const modalOpts = (typeof isShowcaseDemoMounted === "function" && isShowcaseDemoMounted())
        ? { actor: app.character, hostMutate: (_l, fn) => { if (typeof fn === "function") fn(app.character.session, app.character.profile); if (typeof renderCompanionBar === "function") renderCompanionBar(app.character.profile, app.character.session); if (typeof render === "function") render(); } }
        : undefined;
      openDeployableModal(d.id, ev.currentTarget, modalOpts);
    });
  }
}


