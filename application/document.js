const getElementById = id => (typeof resolvePlaySurfaceNode === "function" ? resolvePlaySurfaceNode(id) : null) || document.getElementById(id);

function appendText(parent, tag, value) {
  const element = document.createElement(tag);
  element.textContent = value;
  parent.append(element);
  return element;
}

function createDialogCloseIcon() {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "dialogCloseIcon");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("width", "16");
  svg.setAttribute("height", "16");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", "M4 4L12 12M12 4L4 12");
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.8");
  path.setAttribute("stroke-linecap", "round");
  svg.appendChild(path);
  return svg;
}

function upgradeDialogCloseButton(btn) {
  if (!btn || !btn.classList || !btn.classList.contains("dialogClose")) return btn;
  if (!btn.getAttribute("aria-label")) btn.setAttribute("aria-label", "Close");
  if (btn.querySelector && btn.querySelector("svg.dialogCloseIcon")) return btn;
  const txt = (btn.textContent || "").trim();
  if (txt === "" || txt === "×" || txt === "x" || txt === "X" || txt === "✕") {
    btn.textContent = "";
    btn.appendChild(createDialogCloseIcon());
  }
  return btn;
}

function upgradeDialogCloseButtons(root) {
  const scope = root || (typeof document !== "undefined" ? document : null);
  if (!scope) return;
  if (scope.classList && scope.classList.contains("dialogClose")) {
    upgradeDialogCloseButton(scope);
  }
  if (typeof scope.querySelectorAll === "function") {
    for (const btn of scope.querySelectorAll("button.dialogClose")) {
      upgradeDialogCloseButton(btn);
    }
  }
}

(function installDialogCloseIconHook() {
  if (typeof HTMLDialogElement !== "undefined" && HTMLDialogElement.prototype && !HTMLDialogElement.prototype.__sw5eDialogClosePatched) {
    for (const method of ["showModal", "show"]) {
      const orig = HTMLDialogElement.prototype[method];
      if (typeof orig === "function") {
        HTMLDialogElement.prototype[method] = function(...args) {
          upgradeDialogCloseButtons(this);
          return orig.apply(this, args);
        };
      }
    }
    HTMLDialogElement.prototype.__sw5eDialogClosePatched = true;
  }
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => upgradeDialogCloseButtons(document), { once: true });
    } else {
      upgradeDialogCloseButtons(document);
    }
  }
})();

function getDialogTabbables(dialog) {
  if (!dialog || typeof dialog.querySelectorAll !== "function") return [];
  const selector = [
    'button:not([disabled]):not([tabindex="-1"])',
    'a[href]:not([tabindex="-1"])',
    'input:not([disabled]):not([type="hidden"]):not([tabindex="-1"])',
    'select:not([disabled]):not([tabindex="-1"])',
    'textarea:not([disabled]):not([tabindex="-1"])',
    'summary:not([tabindex="-1"])',
    '[tabindex]:not([tabindex="-1"])'
  ].join(", ");
  return [...dialog.querySelectorAll(selector)].filter(el => isElementFocusableVisible(el));
}

(function installModalFocusTrap() {
  if (typeof document === "undefined" || document.__sw5eModalFocusTrapInstalled) return;
  document.__sw5eModalFocusTrapInstalled = true;
  document.addEventListener("keydown", event => {
    if (event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey) return;
    const openDialogs = [...document.querySelectorAll("dialog[open]")];
    if (!openDialogs.length) return;
    const topDialog = openDialogs[openDialogs.length - 1];
    if (!topDialog || (typeof topDialog.matches === "function" && !topDialog.matches(":modal") && topDialog.getAttribute("aria-modal") !== "true")) return;
    const tabbables = getDialogTabbables(topDialog);
    if (!tabbables.length) {
      event.preventDefault();
      if (typeof topDialog.focus === "function") topDialog.focus({ preventScroll: true });
      return;
    }
    const first = tabbables[0];
    const last = tabbables[tabbables.length - 1];
    const active = document.activeElement;
    const sameRadioGroup = (a, b) => Boolean(a && b && a.tagName === "INPUT" && b.tagName === "INPUT" && a.type === "radio" && b.type === "radio" && a.name && a.name === b.name);
    if (event.shiftKey) {
      if (!topDialog.contains(active) || active === first || sameRadioGroup(active, first)) {
        event.preventDefault();
        last.focus({ preventScroll: true });
      }
    } else if (!topDialog.contains(active) || active === last || sameRadioGroup(active, last)) {
      event.preventDefault();
      first.focus({ preventScroll: true });
    }
  });
})();

function wireDialogDismissal(dialog, closeButton) {
  upgradeDialogCloseButtons(dialog);
  if (closeButton) {
    upgradeDialogCloseButton(closeButton);
    closeButton.addEventListener("click", () => dialog.close());
  }
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
}

function escapeCssAttrValue(value) {
  const str = String(value ?? "");
  return (typeof CSS !== "undefined" && typeof CSS.escape === "function")
    ? CSS.escape(str)
    : str.replace(/["\\]/g, "\\$&");
}

function isElementFocusableVisible(el) {
  if (typeof document === "undefined") return false;
  return Boolean(
    el && el !== document.body && el !== document.documentElement &&
    el.isConnected && !el.disabled && !el.hidden &&
    typeof el.focus === "function" &&
    (!el.closest || !el.closest("[hidden]")) &&
    (el.offsetParent !== null || (typeof el.getClientRects === "function" && el.getClientRects().length > 0))
  );
}

function focusVisibleElement(el, opts = {}) {
  if (!isElementFocusableVisible(el)) return false;
  try {
    el.focus({ preventScroll: opts.preventScroll !== false });
    if (typeof opts.selectionStart === "number" && typeof el.setSelectionRange === "function") {
      try { el.setSelectionRange(opts.selectionStart, opts.selectionEnd ?? opts.selectionStart); } catch { /* ignore */ }
    }
    return true;
  } catch {
    return false;
  }
}

function wireRovingKeyNav(container, opts = {}) {
  if (!container || typeof container.addEventListener !== "function") return;
  const {
    itemSelector = "",
    orientation = "vertical",
    wrap = false,
    getItems = null,
    isActiveTarget = null,
    onSelect = null
  } = opts;
  const prevKey = orientation === "horizontal" ? "ArrowLeft" : "ArrowUp";
  const nextKey = orientation === "horizontal" ? "ArrowRight" : "ArrowDown";
  container.addEventListener("keydown", ev => {
    if (ev.key !== prevKey && ev.key !== nextKey && ev.key !== "Home" && ev.key !== "End") return;
    const active = typeof document !== "undefined" ? document.activeElement : null;
    if (typeof isActiveTarget === "function" && !isActiveTarget(active, ev)) return;
    const items = typeof getItems === "function"
      ? getItems(container)
      : (itemSelector ? [...container.querySelectorAll(itemSelector)].filter(el => !el.disabled && !el.hidden) : []);
    if (!items.length) return;
    const cur = items.indexOf(active);
    if (cur < 0 && typeof isActiveTarget === "function") return;
    let next = cur;
    if (ev.key === "Home") next = 0;
    else if (ev.key === "End") next = items.length - 1;
    else if (ev.key === nextKey) next = wrap ? (cur + 1) % items.length : Math.min(items.length - 1, cur + 1);
    else if (ev.key === prevKey) next = wrap ? (cur - 1 + items.length) % items.length : Math.max(0, cur <= 0 ? 0 : cur - 1);
    const target = items[next];
    if (!target) return;
    ev.preventDefault();
    if (typeof onSelect === "function") onSelect(target, next, ev);
    else if (typeof target.focus === "function") target.focus({ preventScroll: true });
  });
}

function restoreDialogFocus(trigger, fallback = null) {
  if (typeof document === "undefined") return false;
  const canFocus = el => (typeof focusVisibleElement === "function")
    ? (el && el !== document.body && el !== document.documentElement && focusVisibleElement(el))
    : Boolean(
        el && el !== document.body && el !== document.documentElement &&
        el.isConnected && !el.disabled && !el.hidden &&
        typeof el.focus === "function" &&
        (!el.closest || !el.closest("[hidden]")) &&
        (el.offsetParent !== null || (typeof el.getClientRects === "function" && el.getClientRects().length > 0)) &&
        (() => { try { el.focus({ preventScroll: true }); return true; } catch { return false; } })()
      );
  const candidates = [
    trigger,
    fallback,
    document.getElementById("characterName"),
    document.getElementById("sheetMenuBtn"),
    document.getElementById("emptyNewCharacterBtn")
  ];
  for (const el of candidates) {
    if (canFocus(el)) return true;
  }
  return false;
}

/* Shared §4.7 inline disabled-reason pill & hint helpers (Zero hover-only title= duplication) */
function appendDisabledReasonPill(container, reason, opts = {}) {
  const text = String(reason || "").trim();
  if (!container || !text) return null;
  const { before = null, dedupeRoot = null, className = "actionReqPill" } = opts || {};
  if (typeof container.querySelector === "function" && container.querySelector(".actionReqPill")) return null;
  if (
    typeof container.querySelector === "function" &&
    /^no uses remaining$/i.test(text) &&
    container.querySelector(".actionCostPill.is-empty")
  ) {
    return null;
  }
  if (dedupeRoot && String(dedupeRoot.textContent || "").toLowerCase().includes(text.toLowerCase())) return null;
  const pill = document.createElement("span");
  pill.className = className;
  pill.textContent = text;
  if (before && before.parentNode === container) container.insertBefore(pill, before);
  else container.appendChild(pill);
  return pill;
}

function attachInlineDisabledHint(controls, hintId, opts = {}) {
  const {
    container = null,
    before = null,
    tag = "span",
    className = "modalDisabledHint",
    initialText = ""
  } = opts || {};
  const ctrlList = (Array.isArray(controls) ? controls : [controls]).filter(Boolean);
  const host = container || (before && before.parentElement) || (ctrlList[0] && ctrlList[0].parentElement) || null;
  const hint = document.createElement(tag);
  if (hintId) hint.id = hintId;
  hint.className = className;
  hint.hidden = true;
  if (host) {
    if (before && before.parentNode === host) host.insertBefore(hint, before);
    else host.appendChild(hint);
  }
  const setHint = (reasonText, nextControls) => {
    const msg = String(reasonText || "").trim();
    hint.textContent = msg;
    hint.hidden = !msg;
    const targets = nextControls !== undefined
      ? (Array.isArray(nextControls) ? nextControls : [nextControls]).filter(Boolean)
      : ctrlList;
    for (const ctrl of targets) {
      if (msg && hintId && ctrl.disabled !== false) ctrl.setAttribute("aria-describedby", hintId);
      else ctrl.removeAttribute("aria-describedby");
    }
  };
  setHint.element = hint;
  if (initialText) setHint(initialText);
  return setHint;
}

/* Canonical Rule Element Row primitive shared by actionEntry() and collectionRow() */
function createRuleElementRow(parent, {
  name,
  summary = "",
  details = null,
  mode = null,
  onSummaryClick = null,
  summaryTitle = "View calculation",
  rowClass = "swActionRow",
  actionsClass = "swActionRight",
  alwaysCreateActions = false,
  extras = null,
  leadingIcon = null
} = {}) {
  const rawSummary = summary && String(summary).includes("{")
    ? (typeof safeInterpolateRuleTokens === "function"
      ? safeInterpolateRuleTokens(summary, typeof app !== "undefined" ? app?.character?.profile : null, typeof app !== "undefined" ? app?.character?.session : null)
      : (interpolateRuleTokens(summary, typeof app !== "undefined" ? app?.character?.profile : null, typeof app !== "undefined" ? app?.character?.session : null)))
    : summary;
  const cleanRawSummary = rawSummary
    ? (stripOrFormatInlineMarkdown(rawSummary, { singleLine: true }))
    : "";
  const fmtSummary = cleanRawSummary ? String(cleanRawSummary)
    .replace(/(^|[\s(\/])-(?=\d)/g, "$1−")
    .replace(/\bBA\b/g, "bonus action")
    .replace(/\b1st\+\s*lvl\b/gi, "1st-level+")
    .replace(/(\d+(?:st|nd|rd|th))-lvl\b/gi, "$1-level")
    .replace(/(\d+×)lvl\b/gi, "$1 level")
    .replace(/\/lvl\b/gi, " per level")
    .replace(/\bpts\b/gi, "points") : "";
  summary = fmtSummary;
  const row = appendText(parent, "div", "");
  row.className = rowClass;

  const isSplitSummary = Boolean(summary && onSummaryClick);
  const leftHost = isSplitSummary ? appendText(row, "div", "") : row;
  if (isSplitSummary) leftHost.className = "swActionLeft";

  const prependLeadingIcon = bEl => {
    if (!leadingIcon || !bEl) return;
    prependUiIcon(bEl, leadingIcon, { className: "swUiIcon--row", hostClass: "has-leading-icon" });
  };

  if (details) {
    const trigger = appendText(leftHost, "button", "");
    trigger.type = "button";
    trigger.className = "rowTrigger";
    trigger.setAttribute("aria-label", name + (summary ? ", " + summary : "") + ". View rules.");
    const titleB = appendText(trigger, "b", name);
    prependLeadingIcon(titleB);
    if (summary && !isSplitSummary) {
      const sub = appendText(trigger, "small", summary);
      sub.className = "muted";
      if (mode) displayRollBadge(sub, mode.advantage, mode.disadvantage);
    }
    trigger.addEventListener("click", details);
  } else {
    const stat = appendText(leftHost, "div", "");
    stat.className = "rowStatic";
    const statB = appendText(stat, "b", name);
    prependLeadingIcon(statB);
    if (summary && !isSplitSummary) {
      const sub = appendText(stat, "small", summary);
      sub.className = "muted";
      if (mode) displayRollBadge(sub, mode.advantage, mode.disadvantage);
    }
  }

  if (isSplitSummary) {
    const line = appendText(leftHost, "button", summary);
    line.type = "button";
    line.className = "actionCalcBtn";
    line.setAttribute("aria-label", summary + ". " + summaryTitle);
    line.addEventListener("click", onSummaryClick);
    if (mode) displayRollBadge(line, mode.advantage, mode.disadvantage);
  }

  let actions = null;
  const hasExtras = Boolean(extras && extras.length);
  if (alwaysCreateActions || hasExtras) {
    actions = appendText(row, "div", "");
    actions.className = actionsClass;
    if (hasExtras) {
      for (const extra of extras) actions.append(extra);
    }
  }
  return { row, actions };
}

function collectionButton(root, text, label, key, value) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = text;
  if (label) button.setAttribute("aria-label", label);
  button.dataset[key] = value;
  root.append(button);
  return button;
}

function humanizeEnum(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  return raw
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/* Shared pure inline Markdown tokenizer, plain-text sanitizer & DOM formatter
   (zero innerHTML, zero mechanics regex scraping; safe in Browser & headless Node) */
const _INLINE_MD_TOKEN_RE = /((?<![\w*])\*\*\*[^*\n]+\*\*\*(?![\w*])|(?<![\w*])\*\*\*[^*\n]+\*\*[^*\n]+\*(?![\w*])|(?<![\w*])\*[^*\n]+\*\*[^*\n]+\*\*\*(?![\w*])|(?<![\w*])\*(?!\s)[^*\n]+\*\*[^*\n]+\*\*[^*\n]+(?<!\s)\*(?![\w*])|\*\*[^*\n]+\*\*|__[^_\n]+__|(?<![\w_])_[^_\n]+_(?![\w_])|(?<![\w*])\*(?!\s)[^*\n]+(?<!\s)\*(?![\w*]))/g;

function tokenizeInlineMarkdown(rawText, depth = 0) {
  const text = String(rawText ?? "").replace(/\uFFFD/g, "—");
  if (!text) return [];
  if (depth > 4) return [{ type: "text", text }];
  const tokens = [];
  const re = new RegExp(_INLINE_MD_TOKEN_RE.source, "g");
  let lastIndex = 0;
  let match;
  while ((match = re.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: "text", text: text.slice(lastIndex, match.index) });
    }
    const tok = match[0];
    if (tok.startsWith("***") && tok.endsWith("***") && tok.length > 6) {
      tokens.push({ type: "strongEm", children: tokenizeInlineMarkdown(tok.slice(3, -3), depth + 1) });
    } else if (tok.startsWith("***") && tok.endsWith("*") && !tok.endsWith("**")) {
      tokens.push({ type: "em", children: tokenizeInlineMarkdown(tok.slice(1, -1), depth + 1) });
    } else if (tok.startsWith("*") && !tok.startsWith("**") && tok.endsWith("***")) {
      tokens.push({ type: "em", children: tokenizeInlineMarkdown(tok.slice(1, -1), depth + 1) });
    } else if ((tok.startsWith("**") && tok.endsWith("**") && tok.length > 4) || (tok.startsWith("__") && tok.endsWith("__") && tok.length > 4)) {
      tokens.push({ type: "strong", children: tokenizeInlineMarkdown(tok.slice(2, -2), depth + 1) });
    } else {
      tokens.push({ type: "em", children: tokenizeInlineMarkdown(tok.slice(1, -1), depth + 1) });
    }
    lastIndex = re.lastIndex;
  }
  if (lastIndex < text.length) {
    tokens.push({ type: "text", text: text.slice(lastIndex) });
  }
  return tokens;
}

function _flattenInlineTokensToText(tokens) {
  let out = "";
  for (const tok of tokens) {
    if (tok.type === "text") out += tok.text;
    else if (tok.children) out += _flattenInlineTokensToText(tok.children);
  }
  return out;
}

function _appendInlineTokensToDom(parent, tokens) {
  for (const tok of tokens) {
    if (tok.type === "text") {
      parent.append(document.createTextNode(tok.text));
    } else if (tok.type === "strongEm") {
      const strong = document.createElement("strong");
      const em = document.createElement("em");
      _appendInlineTokensToDom(em, tok.children);
      strong.append(em);
      parent.append(strong);
    } else if (tok.type === "strong") {
      const strong = document.createElement("strong");
      _appendInlineTokensToDom(strong, tok.children);
      parent.append(strong);
    } else if (tok.type === "em") {
      const em = document.createElement("em");
      _appendInlineTokensToDom(em, tok.children);
      parent.append(em);
    }
  }
}

/* Pure DOM inline markdown renderer (zero innerHTML, preserves <strong> & <em>) */
function appendInlineRules(parent, rawText, depth = 0) {
  const tokens = tokenizeInlineMarkdown(rawText, depth);
  _appendInlineTokensToDom(parent, tokens);
}

/* Pure plain-text inline & block Markdown sanitizer (safe in Browser & Node VM) */
function stripOrFormatInlineMarkdown(rawText, opts = null) {
  let text = String(rawText ?? "").replace(/\r\n?/g, "\n").replace(/\uFFFD/g, "—");
  if (!text) return "";
  const o = opts && typeof opts === "object" ? opts : {};
  if ((o.interpolate === true || o.profile !== undefined) && text.includes("{")) {
    const prof = o.profile !== undefined ? o.profile : (typeof app !== "undefined" ? app?.character?.profile : null);
    const sess = o.session !== undefined ? o.session : (typeof app !== "undefined" ? app?.character?.session : null);
    if (typeof safeInterpolateRuleTokens === "function") text = safeInterpolateRuleTokens(text, prof, sess, o.interpOpts || null);
    else text = interpolateRuleTokens(text, prof, sess, o.interpOpts || null);
  }
  const stripLeadingBullet = o.stripLeadingBullet !== false;
  const stripBlockMarkers = o.stripBlockMarkers !== false;
  const singleLine = Boolean(o.singleLine);
  const lines = text.split("\n");
  const outLines = [];
  for (const rawLine of lines) {
    let line = rawLine.trim();
    if (!line) {
      if (!singleLine && outLines.length && outLines[outLines.length - 1] !== "") outLines.push("");
      continue;
    }
    if (stripBlockMarkers) {
      line = line.replace(/^(?:>(?!\d)\s?)+/, "").trim();
      if (!line) continue;
      if (/^([_\-*])\1{2,}$/.test(line)) continue;
      if (/^\|[\s:|\-]+\|?$/.test(line)) continue;
      line = line.replace(/^#{1,6}\s+/, "");
      if (line.startsWith("|") && line.includes("|", 1)) {
        const cells = line.replace(/^\|/, "").replace(/\|$/, "").split("|")
          .map(c => _flattenInlineTokensToText(tokenizeInlineMarkdown(c.trim())).trim())
          .filter(Boolean);
        if (cells.length) outLines.push(cells.join(" · "));
        continue;
      }
    }
    if (stripLeadingBullet) {
      line = line.replace(/^[-*•]\s+/, "");
    }
    const clean = _flattenInlineTokensToText(tokenizeInlineMarkdown(line)).replace(/[ \t]{2,}/g, " ").trim();
    if (clean) outLines.push(clean);
  }
  while (outLines.length && outLines[outLines.length - 1] === "") outLines.pop();
  if (singleLine) {
    return outLines.filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
  }
  return outLines.join("\n").trim();
}

/* Shared pure DOM rule-text formatter (inline or block mode; zero innerHTML) */
function renderFormattedRuleText(parent, rawText, opts = null) {
  const o = opts && typeof opts === "object" ? opts : {};
  let text = String(rawText ?? "").replace(/\r\n?/g, "\n").replace(/\uFFFD/g, "—").trim();
  const target = parent || (typeof document !== "undefined" ? document.createDocumentFragment() : null);
  if (!text || !target) return target;
  if ((o.interpolate === true || o.profile !== undefined) && text.includes("{")) {
    const prof = o.profile !== undefined ? o.profile : (typeof app !== "undefined" ? app?.character?.profile : null);
    const sess = o.session !== undefined ? o.session : (typeof app !== "undefined" ? app?.character?.session : null);
    if (typeof safeInterpolateRuleTokens === "function") text = safeInterpolateRuleTokens(text, prof, sess, o.interpOpts || null);
    else text = interpolateRuleTokens(text, prof, sess, o.interpOpts || null);
  }
  const hasBlockSyntax = text.includes("\n")
    || /^#{1,6}\s+/.test(text)
    || /^>(?!\d)\s?/.test(text)
    || /^([_\-*])\1{2,}$/.test(text)
    || (text.startsWith("|") && text.includes("|", 1));
  const mode = o.mode === "block" || o.mode === "inline" ? o.mode : (o.inline === true ? "inline" : (hasBlockSyntax ? "block" : "inline"));
  if (mode === "block") {
    renderRulesLines(target, text.split("\n"));
    return target;
  }
  const stripBlock = o.stripBlockMarkers !== false;
  const stripBullet = o.stripLeadingBullet !== false;
  const inlineParts = [];
  for (const rawLine of text.split("\n")) {
    let line = rawLine.trim();
    if (!line) continue;
    if (stripBlock) {
      line = line.replace(/^(?:>(?!\d)\s?)+/, "").trim();
      if (!line) continue;
      if (/^([_\-*])\1{2,}$/.test(line)) continue;
      if (/^\|[\s:|\-]+\|?$/.test(line)) continue;
      line = line.replace(/^#{1,6}\s+/, "");
      if (line.startsWith("|") && line.includes("|", 1)) {
        const cells = line.replace(/^\|/, "").replace(/\|$/, "").split("|").map(c => c.trim()).filter(Boolean);
        if (cells.length) inlineParts.push(cells.join(" · "));
        continue;
      }
    }
    if (stripBullet) {
      line = line.replace(/^[-*•]\s+/, "");
    }
    if (line) inlineParts.push(line);
  }
  const inlineText = inlineParts.join(" ").replace(/[ \t]{2,}/g, " ").trim();
  if (inlineText) appendInlineRules(target, inlineText);
  return target;
}

function stripRedundantArchetypeHeader(text, archName) {
  const lines = String(text || "").replaceAll("\r", "").trim().split("\n");
  if (lines.length > 1 && archName) {
    const firstClean = lines[0].replace(/[*_]/g, "").trim().toLowerCase();
    if (firstClean.startsWith(archName.toLowerCase() + ":")) {
      return lines.slice(1).join("\n").trim();
    }
  }
  return String(text || "").trim();
}

function isNowrapTableColumn(headerText, sampleCell) {
  const h = String(headerText || "").trim().toLowerCase();
  const s = String(sampleCell || "").trim();
  if (/^(level|lvl|die|dice|d\d+|roll|cost|points?|pts|range|cr|weight|bonus|mod|ac|hp|str|dex|con|int|wis|cha)$/i.test(h)) return true;
  if (/^(\d+d\d+|d\d+|\d+\s*[–-]\s*\d+|[+-]?\d+)$/i.test(s)) return true;
  return false;
}

function renderRulesLines(container, lines) {
  let ul = null;
  let ol = null;
  let table = null;
  let tableColNowrap = [];

  const resetContainers = () => {
    ul = null;
    ol = null;
    table = null;
    tableColNowrap = [];
  };

  let i = 0;
  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();
    if (!trimmed) {
      resetContainers();
      i++;
      continue;
    }

    if (trimmed.startsWith(">")) {
      resetContainers();
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      const bq = document.createElement("blockquote");
      bq.className = "statblock";
      renderRulesLines(bq, quoteLines);
      container.append(bq);
      continue;
    }

    if (/^([_\-*])\1{2,}$/.test(trimmed)) {
      resetContainers();
      container.append(document.createElement("hr"));
      i++;
      continue;
    }

    const hMatch = trimmed.match(/^(#{1,6})\s+(.*)$/);
    if (hMatch) {
      resetContainers();
      const level = hMatch[1].length >= 4 ? "h4" : "h3";
      const h = document.createElement(level);
      appendInlineRules(h, hMatch[2].trim());
      container.append(h);
      i++;
      continue;
    }

    if (trimmed.startsWith("|") && trimmed.includes("|", 1)) {
      ul = null;
      ol = null;
      if (/^\|[\s:|\-]+\|?$/.test(trimmed)) {
        i++;
        continue;
      }
      const rawCols = trimmed.replace(/^\|/, "").replace(/\|$/, "").split("|").map(c => c.trim());
      if (!table) {
        const scrollWrap = document.createElement("div");
        scrollWrap.className = "tableScroll";
        table = document.createElement("table");
        scrollWrap.append(table);
        container.append(scrollWrap);
        const headRow = table.createTHead().insertRow();
        tableColNowrap = rawCols.map(c => isNowrapTableColumn(c, ""));
        rawCols.forEach((col, idx) => {
          const th = document.createElement("th");
          th.scope = "col";
          if (tableColNowrap[idx]) th.className = "nowrapCol";
          appendInlineRules(th, col);
          headRow.append(th);
        });
      } else {
        const tbody = table.tBodies[0] || table.createTBody();
        const row = tbody.insertRow();
        rawCols.forEach((col, idx) => {
          const td = document.createElement("td");
          if (tableColNowrap[idx] || isNowrapTableColumn("", col)) td.className = "nowrapCol";
          appendInlineRules(td, col);
          row.append(td);
        });
      }
      i++;
      continue;
    }

    const ulMatch = trimmed.match(/^[-*•]\s+(.*)$/);
    if (ulMatch) {
      ol = null;
      table = null;
      if (!ul) ul = appendText(container, "ul", "");
      const li = document.createElement("li");
      appendInlineRules(li, ulMatch[1]);
      ul.append(li);
      i++;
      continue;
    }

    const olMatch = trimmed.match(/^\d+[.)]\s+(.*)$/);
    if (olMatch) {
      ul = null;
      table = null;
      if (!ol) ol = appendText(container, "ol", "");
      const li = document.createElement("li");
      appendInlineRules(li, olMatch[1]);
      ol.append(li);
      i++;
      continue;
    }

    resetContainers();
    const p = document.createElement("p");
    appendInlineRules(p, trimmed);
    container.append(p);
    i++;
  }
}

function renderRules(body, content, opts = null) {
  let text = String(content || "").replaceAll("\r", "").trim();
  if (!text) return null;
  if (text.includes("{")) {
    const _rProf = opts && opts.profile !== undefined ? opts.profile : (typeof app !== "undefined" ? app?.character?.profile : null);
    const _rSess = opts && opts.session !== undefined ? opts.session : (typeof app !== "undefined" ? app?.character?.session : null);
    if (typeof safeInterpolateRuleTokens === "function") text = safeInterpolateRuleTokens(text, _rProf, _rSess);
    else text = interpolateRuleTokens(text, _rProf, _rSess);
  }
  const rulesBox = appendText(body, "div", "");
  rulesBox.className = "ruleText";
  renderRulesLines(rulesBox, text.split("\n"));
  return rulesBox;
}

const appendRules = renderRules;

const _WIDE_FACT_LABELS = new Set(["properties", "sheet effects", "chosen powers", "prerequisite", "hp breakdown", "squeezing", "progression", "sources", "attuned items", "granted by", "feat bonuses", "active effects"]);
const _TOTAL_FACT_LABELS = new Set(["armor class", "total", "initiative bonus", "check bonus", "bonus", "current hp", "current size", "current bonus"]);

function renderFactGrid(parent, facts, { compact = false } = {}) {
  const entries = (facts || []).filter(([, value]) => value !== null && value !== undefined && value !== false && value !== "");
  if (!entries.length) return null;
  const list = appendText(parent, "dl", "");
  list.className = compact ? "infoFacts infoFactsCompact" : "infoFacts";
  entries.forEach(([label, value], idx) => {
    const pair = appendText(list, "div", "");
    const isNode = typeof Node !== "undefined" && value instanceof Node;
    const strVal = isNode ? String(value.textContent || "") : String(value);
    const plainVal = isNode ? strVal : stripOrFormatInlineMarkdown(strVal, { singleLine: true });
    const low = String(label || "").toLowerCase();
    const isTotal = _TOTAL_FACT_LABELS.has(low) && (idx === entries.length - 1 || idx === 0);
    const isChipWrap = isNode && Boolean(value.classList?.contains("swPropChips") || value.querySelector?.(".swPropChips"));
    const isWide = isTotal || isChipWrap || plainVal.length > 28 || _WIDE_FACT_LABELS.has(low);
    if (isWide) pair.classList.add("is-wide");
    if (isTotal) pair.classList.add("is-total");
    appendText(pair, "dt", label);
    const dd = document.createElement("dd");
    if (isNode) {
      dd.append(value);
    } else {
      renderFormattedRuleText(dd, strVal, { mode: "inline" });
    }
    pair.append(dd);
  });
  return list;
}

let _infoNavStack = [];
let _infoReturnOrigin = null;
let _infoReturningToOrigin = false;
let _infoSuppressFocusRestore = false;

const INFO_ORIGIN_DIALOG_LABELS = {
  globalSearchModal: "Search",
  setupAuditModal: "Setup Audit",
  featCatalog: "Feats",
  itemCatalog: "Equipment",
  powerCatalog: "Powers",
  optionCatalog: "Combat Options",
  statblockBrowserModal: "Statblocks",
  statblockImportModal: "Statblock Import",
  statblockCreatorModal: "Statblock Creator",
  companionModal: "Companion",
  compTraitPickerModal: "Companion Traits",
  characterCreatorModal: "Character Creator",
  characterLevelerModal: "Level Up",
  castDialog: "Cast Power",
  importDialog: "Import",
  restDialog: "Rest",
  characterManagerModal: "Characters",
  preferencesModal: "Preferences"
};

function registerInfoOriginDialogLabel(dialogId, label) {
  const cleanId = String(dialogId || "").trim();
  const cleanLabel = String(label || "").trim();
  if (!cleanId || !cleanLabel) return false;
  INFO_ORIGIN_DIALOG_LABELS[cleanId] = cleanLabel;
  return true;
}

function normalizeInfoReturnOrigin(returnTo) {
  if (!returnTo || typeof returnTo !== "object") return null;
  const label = String(returnTo.label || "").trim();
  const reopen = typeof returnTo.reopen === "function" ? returnTo.reopen : null;
  if (!label || !reopen) return null;
  return {
    label,
    reopen,
    originDialogId: String(returnTo.originDialogId || "").trim()
  };
}

function resolveInfoOriginLabel(dialogEl) {
  if (!dialogEl) return "";
  const id = String(dialogEl.id || "").trim();
  if (id && INFO_ORIGIN_DIALOG_LABELS[id]) return INFO_ORIGIN_DIALOG_LABELS[id];
  const labelledBy = dialogEl.getAttribute?.("aria-labelledby");
  let headingText = "";
  if (labelledBy && typeof getElementById === "function") {
    headingText = String(getElementById(labelledBy)?.textContent || "").trim();
  }
  if (!headingText && typeof dialogEl.querySelector === "function") {
    headingText = String(dialogEl.querySelector("h2, h1")?.textContent || "").trim();
  }
  if (headingText) {
    return headingText.length > 24 ? headingText.slice(0, 23).trimEnd() + "…" : headingText;
  }
  return "Previous Modal";
}

function detectOpenOriginModal(infoDialog, triggerEl) {
  if (typeof document === "undefined") return null;
  let originDlg = null;
  if (triggerEl && typeof triggerEl.closest === "function") {
    const candidate = triggerEl.closest("dialog[open]");
    if (candidate && candidate !== infoDialog) originDlg = candidate;
  }
  if (!originDlg && typeof document.querySelectorAll === "function") {
    const openDialogs = [...document.querySelectorAll("dialog[open]")].filter(d => d !== infoDialog);
    if (openDialogs.length) originDlg = openDialogs[openDialogs.length - 1];
  }
  if (!originDlg) return null;
  const label = resolveInfoOriginLabel(originDlg);
  if (!label) return null;
  const savedTrigger = triggerEl && originDlg.contains?.(triggerEl) ? triggerEl : null;
  return {
    label,
    originDialogId: String(originDlg.id || "").trim(),
    reopen: () => {
      if (!originDlg.open && typeof originDlg.showModal === "function") {
        try { originDlg.showModal(); } catch {}
      }
      if (savedTrigger && savedTrigger.isConnected && typeof savedTrigger.focus === "function") {
        savedTrigger.focus({ preventScroll: true });
      } else if (typeof originDlg.querySelector === "function") {
        const fallback = originDlg.querySelector("input:not([disabled]):not([hidden]), button:not([disabled]):not([hidden])");
        if (fallback && typeof fallback.focus === "function") fallback.focus({ preventScroll: true });
      }
    }
  };
}

function getInfoReturnOrigin() {
  return _infoReturnOrigin ? { ..._infoReturnOrigin } : null;
}

function _syncInfoNavChrome() {
  const navWrap = typeof getElementById === "function" ? getElementById("infoHeaderNav") : null;
  const originBtn = typeof getElementById === "function" ? getElementById("infoOriginBack") : null;
  const backBtn = typeof getElementById === "function" ? getElementById("infoBack") : null;
  const hasOrigin = Boolean(_infoReturnOrigin && _infoReturnOrigin.label);
  const hasStackBack = _infoNavStack.length > 1;
  if (originBtn) {
    originBtn.hidden = !hasOrigin;
    if (hasOrigin) {
      originBtn.textContent = "← Back to " + _infoReturnOrigin.label;
      originBtn.setAttribute("aria-label", "Back to " + _infoReturnOrigin.label);
    } else {
      originBtn.textContent = "";
      originBtn.removeAttribute("aria-label");
    }
  }
  if (backBtn) backBtn.hidden = !hasStackBack;
  if (navWrap) navWrap.hidden = !hasOrigin && !hasStackBack;
}

function clearInfoNavStack() {
  _infoNavStack = [];
  _infoReturnOrigin = null;
  _syncInfoNavChrome();
  const crumbsEl = typeof getElementById === "function" ? getElementById("infoBreadcrumbs") : null;
  if (crumbsEl) {
    crumbsEl.replaceChildren();
    crumbsEl.hidden = true;
  }
}

function returnToInfoOrigin() {
  const origin = _infoReturnOrigin;
  if (!origin || typeof origin.reopen !== "function") return false;
  const infoDialog = typeof getElementById === "function" ? getElementById("infoModal") : null;
  _infoReturningToOrigin = true;
  try {
    if (infoDialog && infoDialog.open) infoDialog.close();
    else clearInfoNavStack();
  } finally {
    _infoReturningToOrigin = false;
  }
  origin.reopen();
  return true;
}


/* ============================================================================
   SW5e Official Artwork Resolution & Offline-Safe Lazy Rendering (Pass 4R.12)
   ============================================================================ */
function _isAllowedArtworkUrl(u) {
  if (typeof u !== "string") return false;
  const s = u.trim();
  return Boolean(s && (s.startsWith("assets/artwork/") || s.startsWith("assets/icons/") || s.startsWith("https://")));
}

function resolveClassArtwork(className) {
  if (!className) return null;
  const nk = _normRuleKey(className);
  const rec = typeof classRecord === "function"
    ? classRecord(className)
    : (typeof SW5E_CLASSES !== "undefined" ? SW5E_CLASSES.find(c => _normRuleKey(c.name) === nk) : null);
  if (!rec) return null;
  const rawUrls = Array.isArray(rec.imageUrls) && rec.imageUrls.length
    ? rec.imageUrls
    : (rec.imageUrl ? [rec.imageUrl] : []);
  const urls = [...new Set(rawUrls.filter(_isAllowedArtworkUrl).map(u => u.trim()))];
  const fb = SW5E_STATBLOCK_FALLBACK_ICONS.humanoid;
  const isFallback = !urls.length;
  return {
    kind: "class",
    name: rec.name,
    sourceName: rec.name,
    isHeritageFallback: false,
    isFallback,
    url: isFallback ? fb.url : urls[0],
    urls: isFallback ? [fb.url] : urls,
    fallbackUrl: fb.url,
    fallbackKey: "humanoid",
    fallbackLabel: "Class",
    alt: isFallback ? (rec.name + " (Class icon)") : (rec.name + " class artwork")
  };
}

function resolveArchetypeArtwork(archetypeName, className = "") {
  if (!archetypeName) return null;
  const nk = _normRuleKey(archetypeName);
  const rec = typeof archetypeRecord === "function"
    ? archetypeRecord(archetypeName, className)
    : (typeof SW5E_ARCHETYPES !== "undefined"
      ? SW5E_ARCHETYPES.find(a => _normRuleKey(a.name) === nk && (!className || _normRuleKey(a.className) === _normRuleKey(className)))
        || SW5E_ARCHETYPES.find(a => _normRuleKey(a.name) === nk)
      : null);
  if (!rec) return null;
  const rawUrls = Array.isArray(rec.imageUrls) && rec.imageUrls.length
    ? rec.imageUrls
    : (rec.imageUrl ? [rec.imageUrl] : []);
  const urls = [...new Set(rawUrls.filter(_isAllowedArtworkUrl).map(u => u.trim()))];
  const fb = SW5E_STATBLOCK_FALLBACK_ICONS.humanoid;
  const isFallback = !urls.length;
  const clsLabel = rec.className || className || "Archetype";
  return {
    kind: "archetype",
    name: rec.name,
    className: rec.className || className || "",
    sourceName: rec.name,
    isHeritageFallback: false,
    isFallback,
    url: isFallback ? fb.url : urls[0],
    urls: isFallback ? [fb.url] : urls,
    fallbackUrl: fb.url,
    fallbackKey: "humanoid",
    fallbackLabel: clsLabel,
    alt: isFallback ? (rec.name + " (" + clsLabel + " icon)") : (rec.name + " archetype artwork")
  };
}

function resolveSpeciesHeritageName(profile) {
  if (!profile || typeof profile !== "object") return "";
  const rec = resolveSpeciesHeritageRecord(profile);
  if (rec) return String(rec.parentSpecies?.name || rec.parentKey || "").trim();
  return String(profile.speciesHalfHumanParent || profile.choices?.halfHumanParent || "").trim();
}

function resolveSpeciesArtworkInfo(speciesName, heritageParent = "") {
  if (!speciesName && !heritageParent) return null;
  if (typeof resolveSpeciesArtwork === "function") {
    return resolveSpeciesArtwork(speciesName, heritageParent);
  }
  return null;
}

const SW5E_STATBLOCK_FALLBACK_ICONS = Object.freeze({
  aberration: { url: "assets/icons/fallbacks/aberration.svg", label: "Aberration" },
  beast: { url: "assets/icons/fallbacks/beast.svg", label: "Beast" },
  droid: { url: "assets/icons/fallbacks/droid.svg", label: "Droid" },
  "force-manifestation": { url: "assets/icons/fallbacks/force-manifestation.svg", label: "Force Manifestation" },
  humanoid: { url: "assets/icons/fallbacks/humanoid.svg", label: "Humanoid" },
  plant: { url: "assets/icons/fallbacks/plant.svg", label: "Plant" },
  starfighter: { url: "assets/icons/fallbacks/starfighter.svg", label: "Starfighter" },
  swarm: { url: "assets/icons/fallbacks/swarm.svg", label: "Unit & Swarm" },
  turret: { url: "assets/icons/fallbacks/turret.svg", label: "Emplacement" },
  undead: { url: "assets/icons/fallbacks/undead.svg", label: "Undead" },
  "vehicle-walker": { url: "assets/icons/fallbacks/vehicle-walker.svg", label: "Vehicle" }
});

function resolveStatblockFallbackIcon(sb) {
  if (!sb || typeof sb !== "object") return null;
  const form = String(sb.encounterForm || "").trim().toLowerCase();
  const fam = String(sb.functionalFamily || "").trim().toLowerCase();
  const ctype = String(sb.creatureType || "").trim().toLowerCase();

  let key = "humanoid";
  if (fam === "aberrations and sithspawn" || fam === "alien hives and biotech horrors" || ctype === "aberration") {
    key = "aberration";
  } else if (fam === "plants" || ctype === "plant") {
    key = "plant";
  } else if (fam === "undead and reanimated" || ctype === "undead") {
    key = "undead";
  } else if (fam === "aerospace craft") {
    key = "starfighter";
  } else if (fam === "emplacements") {
    key = "turret";
  } else if (form === "vehicles and emplacements" || fam === "ground vehicles") {
    key = "vehicle-walker";
  } else if (form === "units and swarms" || fam === "creature swarms" || fam === "droid swarms" || fam === "formations") {
    key = "swarm";
  } else if (form === "force manifestations" || fam === "force spirits and manifestations" || ctype === "force-entity") {
    key = "force-manifestation";
  } else if (form === "droids" || ctype === "droid" || ctype === "construct") {
    key = "droid";
  } else if (form === "beasts and monstrosities" || fam === "beasts" || ctype === "beast" || ctype === "monstrosity") {
    key = "beast";
  } else if (form === "humanoids" || ctype === "humanoid") {
    key = "humanoid";
  }
  const entry = SW5E_STATBLOCK_FALLBACK_ICONS[key] || SW5E_STATBLOCK_FALLBACK_ICONS.humanoid;
  return { iconKey: key, url: entry.url, label: entry.label };
}

function _isValidStatblockArtUrl(u) {
  if (typeof u !== "string") return false;
  const s = u.trim();
  if (!s) return false;
  return s.startsWith("assets/") || s.startsWith("./assets/") || s.startsWith("https://") || s.startsWith("data:image/");
}

function resolveStatblockArtwork(sb) {
  if (!sb || typeof sb !== "object") return null;
  const fb = resolveStatblockFallbackIcon(sb) || { iconKey: "humanoid", url: "assets/icons/fallbacks/humanoid.svg", label: "Humanoid" };
  const rawUrls = Array.isArray(sb.imageUrls) && sb.imageUrls.length
    ? sb.imageUrls
    : (sb.imageUrl ? [sb.imageUrl] : []);
  const urls = rawUrls.map(u => (typeof u === "string" ? u.trim() : "")).filter(_isValidStatblockArtUrl);
  const name = String(sb.name || "Statblock").trim() || "Statblock";
  if (urls.length) {
    return {
      kind: "statblock",
      name,
      sourceName: name,
      url: urls[0],
      urls,
      fallbackUrl: fb.url,
      fallbackLabel: fb.label,
      fallbackKey: fb.iconKey,
      isFallback: false,
      alt: name + " artwork"
    };
  }
  return {
    kind: "statblock",
    name,
    sourceName: fb.label,
    url: fb.url,
    urls: [fb.url],
    fallbackUrl: fb.url,
    fallbackLabel: fb.label,
    fallbackKey: fb.iconKey,
    isFallback: true,
    alt: name + " (" + fb.label + " icon)"
  };
}

const SW5E_COMPANION_ARTWORK = Object.freeze({
  beast: Object.freeze({ url: "assets/artwork/companions/beast.webp", label: "Beast", fallbackKey: "beast" }),
  droid: Object.freeze({ url: "assets/artwork/companions/droid.webp", label: "Droid", fallbackKey: "droid" }),
  humanoid: Object.freeze({ url: "assets/artwork/companions/humanoid.webp", label: "Humanoid", fallbackKey: "humanoid" }),
  tracker_droid: Object.freeze({ url: "assets/artwork/companions/tracker_droid.webp", label: "Tracker Droid", fallbackKey: "droid" }),
  turret: Object.freeze({ url: "assets/artwork/companions/turret.webp", label: "Turret", fallbackKey: "turret" })
});

function _normalizeCompanionArtKind(rawKind) {
  return normalizeCompanionKind(rawKind);
}

function resolveCompanionFallbackIcon(companion) {
  if (!companion || typeof companion !== "object") return null;
  const kind = _normalizeCompanionArtKind(companion.kind);
  const sb = (companion.statblock && typeof companion.statblock === "object") ? companion.statblock : null;
  const sbFam = String(sb?.functionalFamily || "").trim().toLowerCase();
  const hasSpecificSbTaxonomy = Boolean(sb && ((sbFam && sbFam !== "companions") || kind === "custom"));
  if (hasSpecificSbTaxonomy) {
    const sbFb = resolveStatblockFallbackIcon(sb);
    if (sbFb) return sbFb;
  }
  const natureArt = SW5E_COMPANION_ARTWORK[kind];
  if (natureArt) {
    const entry = SW5E_STATBLOCK_FALLBACK_ICONS[natureArt.fallbackKey] || SW5E_STATBLOCK_FALLBACK_ICONS.humanoid;
    return { iconKey: natureArt.fallbackKey, url: entry.url, label: entry.label };
  }
  return resolveStatblockFallbackIcon(sb || companion) || {
    iconKey: "humanoid",
    url: SW5E_STATBLOCK_FALLBACK_ICONS.humanoid.url,
    label: SW5E_STATBLOCK_FALLBACK_ICONS.humanoid.label
  };
}

function resolveCompanionArtwork(companion, opts = {}) {
  if (!companion || typeof companion !== "object") return null;
  const kind = _normalizeCompanionArtKind(companion.kind);
  const sb = (companion.statblock && typeof companion.statblock === "object") ? companion.statblock : null;
  const fb = resolveCompanionFallbackIcon(companion) || {
    iconKey: "humanoid",
    url: "assets/icons/fallbacks/humanoid.svg",
    label: "Humanoid"
  };
  const natureArt = SW5E_COMPANION_ARTWORK[kind] || null;
  const name = String(companion.name || sb?.name || natureArt?.label || "Companion").trim() || "Companion";
  const cfg = _portraitDefaultsFallback(opts.portrait !== undefined ? opts.portrait : companion.portrait);
  const isPortraitConfigured = hasCustomPortraitConfig(cfg);

  const rawUrls = [];
  if (Array.isArray(companion.imageUrls)) rawUrls.push(...companion.imageUrls);
  else if (companion.imageUrl) rawUrls.push(companion.imageUrl);
  if (sb) {
    if (Array.isArray(sb.imageUrls)) rawUrls.push(...sb.imageUrls);
    else if (sb.imageUrl) rawUrls.push(sb.imageUrl);
  }
  const seen = new Set();
  const baseUrls = [];
  for (const u of rawUrls) {
    const s = typeof u === "string" ? u.trim() : "";
    if (!s || seen.has(s) || !_isValidStatblockArtUrl(s)) continue;
    seen.add(s);
    baseUrls.push(s);
  }

  let baseArt;
  if (baseUrls.length) {
    baseArt = {
      sourceName: name,
      url: baseUrls[0],
      urls: baseUrls,
      isFallback: false,
      alt: name + " artwork"
    };
  } else if (natureArt && companion.sourceType !== "library") {
    baseArt = {
      sourceName: natureArt.label,
      url: natureArt.url,
      urls: [natureArt.url],
      isFallback: false,
      alt: name + " (" + natureArt.label + " artwork)"
    };
  } else {
    baseArt = {
      sourceName: fb.label,
      url: fb.url,
      urls: [fb.url],
      isFallback: true,
      alt: name + " (" + fb.label + " icon)"
    };
  }

  const presetMeta = cfg.presetId
    ? getPortraitPresetById(cfg.presetId)
    : null;
  const hasArtwork = Boolean(cfg.artworkUrl);
  const artworkLabel = hasArtwork ? (cfg.artworkLabel || _deriveArtworkLabelFromUrl(cfg.artworkUrl)) : "";
  const hasCustom = Boolean(cfg.customDataUrl);

  const availableSources = [
    { key: "auto", label: "Auto", detail: baseArt.sourceName || "Companion artwork", available: true },
    { key: "preset", label: "SVG Preset", detail: presetMeta ? presetMeta.label : "Faction crest or class icon", available: true }
  ];
  if (hasArtwork) {
    availableSources.push({ key: "artwork", label: "Library art", detail: artworkLabel, available: true });
  }
  if (hasCustom) {
    availableSources.push({ key: "custom", label: "Custom", detail: "Uploaded image", available: true });
  }

  let resolvedSource = baseArt.isFallback ? "fallback" : "companion";
  let activeUrl = baseArt.url;
  let activeUrls = baseArt.urls;
  let activeSourceName = baseArt.sourceName;
  let isFallback = baseArt.isFallback;
  let isSvgPreset = false;
  let presetId = "";
  let presetCategory = "";
  let alt = baseArt.alt;

  if (cfg.source === "custom" && hasCustom) {
    resolvedSource = "custom";
    activeUrl = cfg.customDataUrl;
    activeUrls = [cfg.customDataUrl];
    activeSourceName = "Custom";
    isFallback = false;
    alt = name + " custom portrait";
  } else if (cfg.source === "artwork" && hasArtwork) {
    resolvedSource = "artwork";
    activeUrl = cfg.artworkUrl;
    activeUrls = [cfg.artworkUrl];
    activeSourceName = artworkLabel;
    isFallback = false;
    alt = name + " — " + artworkLabel + " artwork";
  } else if (cfg.source === "preset" && presetMeta) {
    resolvedSource = "preset";
    activeUrl = presetMeta.url;
    activeUrls = [presetMeta.url];
    activeSourceName = presetMeta.label;
    isFallback = false;
    isSvgPreset = true;
    presetId = presetMeta.id;
    presetCategory = presetMeta.category;
    alt = name + " — " + presetMeta.label + " crest";
  } else if (hasCustom && cfg.source === "auto") {
    resolvedSource = "custom";
    activeUrl = cfg.customDataUrl;
    activeUrls = [cfg.customDataUrl];
    activeSourceName = "Custom";
    isFallback = false;
    alt = name + " custom portrait";
  } else {
    const safeIdx = baseArt.urls.length ? (cfg.imageIndex % baseArt.urls.length) : 0;
    activeUrl = baseArt.urls[safeIdx] || fb.url;
    activeUrls = baseArt.urls;
  }

  return {
    kind: "companion",
    companionKind: kind,
    source: cfg.source,
    resolvedSource,
    name,
    sourceName: activeSourceName,
    url: activeUrl,
    urls: activeUrls,
    fallbackUrl: fb.url,
    finalFallbackUrl: fb.url,
    fallbackLabel: fb.label,
    fallbackKey: fb.iconKey,
    isFallback,
    isSvgPreset,
    presetId,
    presetCategory,
    isPortraitConfigured,
    portrait: cfg,
    availableSources,
    pendingSpeciesLoad: false,
    alt
  };
}

function createArtworkFigure(art, opts = {}) {
  if (typeof document === "undefined" || !art || !art.url) return null;
  const urls = Array.isArray(art.urls) && art.urls.length ? art.urls.filter(Boolean) : [art.url];
  if (!urls.length) return null;
  const variant = opts.variant || "modal";
  const isFramed = Boolean(opts.framed || art.framed);
  const fig = document.createElement("figure");
  const startsFallback = Boolean(art.isFallback);
  fig.className = "swArtFrame swArtFrame--" + variant + (isFramed ? " swArtFrame--framed" : "") + (startsFallback ? " is-fallback" : "") + " is-loading";
  fig.dataset.artMode = isFramed ? "framed" : "frameless";
  fig.dataset.artKind = opts.kind || art.kind || "";
  fig.dataset.artName = opts.entityName || art.name || "";
  fig.dataset.artFallback = startsFallback ? "true" : "false";
  if (art.fallbackKey) fig.dataset.artFallbackKey = art.fallbackKey;
  if (art.sourceName) fig.dataset.artSource = art.sourceName;
  if (art.isHeritageFallback) fig.dataset.artHeritage = "true";

  const vp = document.createElement("div");
  vp.className = "swArtViewport";
  const img = document.createElement("img");
  img.className = "swArtImg";
  img.loading = "lazy";
  img.decoding = "async";
  img.referrerPolicy = "no-referrer";
  if (opts.decorative) {
    fig.setAttribute("aria-hidden", "true");
    img.alt = "";
  } else {
    img.alt = opts.alt || art.alt || ((art.sourceName || art.name || "SW5e") + " artwork");
  }

  let activeIdx = 0;
  let fallbackAttempted = startsFallback;
  const failed = new Set();
  const markLoaded = () => {
    fig.classList.remove("is-loading");
    fig.classList.add("is-loaded");
    fig.hidden = false;
    delete fig.dataset.artFailed;
    if (typeof opts.onLoaded === "function") opts.onLoaded(fig);
  };
  const updateCycleBtn = () => {
    if (!cycleBtn) return;
    const alive = urls.filter((_, i) => !failed.has(i));
    if (alive.length <= 1) {
      cycleBtn.hidden = true;
      return;
    }
    cycleBtn.hidden = false;
    const pos = alive.indexOf(urls[activeIdx]);
    cycleBtn.textContent = (pos >= 0 ? pos + 1 : 1) + " / " + alive.length;
  };
  const setSrcIdx = (idx) => {
    activeIdx = idx;
    img.dataset.artIndex = String(idx);
    img.src = urls[idx];
    updateCycleBtn();
    if (img.complete && img.naturalWidth > 0) markLoaded();
  };

  let cycleBtn = null;
  img.addEventListener("load", () => {
    if (img.naturalWidth > 0) markLoaded();
  });
  img.addEventListener("error", () => {
    failed.add(activeIdx);
    const nextIdx = urls.findIndex((_, i) => !failed.has(i));
    if (nextIdx >= 0) {
      setSrcIdx(nextIdx);
      return;
    }
    if (!fallbackAttempted && art.fallbackUrl && art.fallbackUrl !== img.getAttribute("src")) {
      fallbackAttempted = true;
      fig.classList.add("is-fallback");
      fig.dataset.artFallback = "true";
      if (cycleBtn) cycleBtn.hidden = true;
      img.alt = opts.decorative ? "" : ((art.name || "Statblock") + " (" + (art.fallbackLabel || "Fallback") + " icon)");
      img.src = art.fallbackUrl;
      if (img.complete && img.naturalWidth > 0) markLoaded();
      return;
    }
    fig.classList.remove("is-loading", "is-loaded");
    fig.hidden = true;
    fig.dataset.artFailed = "true";
    if (typeof opts.onAllFailed === "function") opts.onAllFailed(fig);
  });

  vp.append(img);
  fig.append(vp);

  const captionText = opts.caption !== undefined
    ? String(opts.caption || "")
    : (art.isHeritageFallback && art.sourceName ? (art.sourceName + " heritage") : "");
  if (captionText || urls.length > 1) {
    const cap = document.createElement("figcaption");
    cap.className = "swArtCaption";
    if (captionText) {
      const capSpan = document.createElement("span");
      capSpan.className = "swArtCaptionText";
      capSpan.textContent = captionText;
      cap.append(capSpan);
    }
    if (urls.length > 1) {
      cycleBtn = document.createElement("button");
      cycleBtn.type = "button";
      cycleBtn.className = "swArtCycleBtn";
      cycleBtn.setAttribute("aria-label", "Switch " + (art.name || "class") + " artwork");
      cycleBtn.addEventListener("click", ev => {
        ev.stopPropagation();
        for (let step = 1; step <= urls.length; step++) {
          const cand = (activeIdx + step) % urls.length;
          if (!failed.has(cand)) {
            setSrcIdx(cand);
            break;
          }
        }
      });
      cap.append(cycleBtn);
    }
    fig.append(cap);
  }

  setSrcIdx(0);
  return fig;
}

function mountSpeciesArtworkAsync(host, speciesName, heritageParent = "", opts = {}) {
  if (!host || (!speciesName && !heritageParent)) {
    if (host) {
      host.replaceChildren();
      host.hidden = true;
    }
    return;
  }
  const token = (Number(host._artToken) || 0) + 1;
  host._artToken = token;
  const renderNow = (requireConnected = false) => {
    if (host._artToken !== token) return;
    if (requireConnected && !host.isConnected) return;
    host.replaceChildren();
    const art = resolveSpeciesArtworkInfo(speciesName, heritageParent);
    if (!art) {
      host.hidden = true;
      if (typeof opts.onEmpty === "function") opts.onEmpty();
      return;
    }
    const fig = createArtworkFigure(art, {
      ...opts,
      kind: "species",
      entityName: art.name,
      onAllFailed: (f) => {
        host.hidden = true;
        if (typeof opts.onAllFailed === "function") opts.onAllFailed(f);
      }
    });
    if (!fig) {
      host.hidden = true;
      if (typeof opts.onEmpty === "function") opts.onEmpty();
      return;
    }
    host.hidden = false;
    host.append(fig);
    if (typeof opts.onMounted === "function") opts.onMounted(fig);
  };
  if (typeof resolveSpeciesArtwork === "function") {
    renderNow(false);
    return;
  }
  host.hidden = true;
  if (typeof loadSpeciesFlavorCatalog === "function") {
    loadSpeciesFlavorCatalog().then(() => renderNow(true)).catch(() => {});
  } else if (typeof loadLazyScript === "function") {
    loadLazyScript("catalogs/species-flavor.js").then(() => renderNow(true)).catch(() => {});
  }
}


/* ============================================================================
   Head-and-Shoulders Character Portraits & Focal Pan/Zoom (Pass 6U.6a)
   ============================================================================ */
function _deriveArtworkLabelFromUrl(url) {
  const s = String(url || "").trim();
  if (!s) return "Library artwork";
  const base = s.split("/").pop() || "";
  const stem = base.replace(/\.[a-z0-9]+$/i, "");
  if (!stem) return "Library artwork";
  return stem
    .split(/[-_]+/)
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function filterArtworkIndex(entries, opts = {}) {
  const list = Array.isArray(entries) ? entries : [];
  if (!list.length) return [];
  const category = typeof opts.category === "string" ? opts.category.trim().toLowerCase() : "all";
  const activeTags = [];
  if (Array.isArray(opts.tags)) {
    for (const t of opts.tags) {
      const n = String(t || "").trim().toLowerCase();
      if (n && !activeTags.includes(n)) activeTags.push(n);
    }
  } else if (opts.tags instanceof Set) {
    for (const t of opts.tags) {
      const n = String(t || "").trim().toLowerCase();
      if (n && !activeTags.includes(n)) activeTags.push(n);
    }
  } else if (typeof opts.tag === "string" && opts.tag.trim()) {
    activeTags.push(opts.tag.trim().toLowerCase());
  }

  const rawQuery = typeof opts.query === "string" ? opts.query.trim().toLowerCase() : "";
  const queryTokens = rawQuery
    ? rawQuery
        .split(/\s+/)
        .map(tok => tok.replace(/[^a-z0-9'-]+/g, "").trim())
        .filter(Boolean)
    : [];

  const scored = [];
  for (let i = 0; i < list.length; i++) {
    const entry = list[i];
    if (!entry || typeof entry !== "object") continue;
    if (category && category !== "all" && entry.category !== category) continue;
    const entryTags = Array.isArray(entry.tags) ? entry.tags : [];
    if (activeTags.length) {
      let allTagsPresent = true;
      for (const reqTag of activeTags) {
        if (!entryTags.includes(reqTag)) {
          allTagsPresent = false;
          break;
        }
      }
      if (!allTagsPresent) continue;
    }

    if (!queryTokens.length) {
      scored.push({ entry, score: 0, idx: i });
      continue;
    }

    const labelLow = String(entry.label || "").toLowerCase();
    const labelFlat = labelLow.replace(/['’]/g, "");
    const subLow = String(entry.subtitle || "").toLowerCase();
    const catLow = String(entry.category || "").toLowerCase();
    const idLow = String(entry.id || "").toLowerCase();

    let totalScore = 0;
    let matchedAll = true;
    for (const tok of queryTokens) {
      const tokFlat = tok.replace(/['’]/g, "");
      let tokScore = 0;
      if (labelLow === tok || labelFlat === tokFlat) {
        tokScore = 100;
      } else if (labelLow.startsWith(tok) || labelFlat.startsWith(tokFlat)) {
        tokScore = 80;
      } else if (entryTags.includes(tok) || (tokFlat && entryTags.includes(tokFlat))) {
        tokScore = 70;
      } else if (labelLow.includes(tok) || (tokFlat && labelFlat.includes(tokFlat))) {
        tokScore = 50;
      } else if (entryTags.some(t => t.startsWith(tok) || (tokFlat && t.startsWith(tokFlat)))) {
        tokScore = 40;
      } else if (subLow.includes(tok) || catLow.includes(tok) || idLow.includes(tok) || entryTags.some(t => t.includes(tok) || (tokFlat && t.includes(tokFlat)))) {
        tokScore = 20;
      }
      if (!tokScore) {
        matchedAll = false;
        break;
      }
      totalScore += tokScore;
    }
    if (matchedAll) {
      scored.push({ entry, score: totalScore, idx: i });
    }
  }

  if (queryTokens.length) {
    scored.sort((a, b) => (b.score - a.score) || (a.idx - b.idx));
  }
  return scored.map(s => s.entry);
}

function ensureArtworkIndexCatalog() {
  if (typeof SW5E_ARTWORK_INDEX !== "undefined" && Array.isArray(SW5E_ARTWORK_INDEX)) {
    return Promise.resolve(SW5E_ARTWORK_INDEX);
  }
  if (typeof loadLazyScript === "function") {
    return loadLazyScript("catalogs/artwork-index.js").then(() =>
      (typeof SW5E_ARTWORK_INDEX !== "undefined" && Array.isArray(SW5E_ARTWORK_INDEX)) ? SW5E_ARTWORK_INDEX : []
    );
  }
  return Promise.resolve([]);
}

function _portraitDefaultsFallback(raw) {
  return normalizePortraitConfig(raw);
}

function portraitUrlFingerprint(url) {
  const s = String(url || "");
  if (s.startsWith("data:") && s.length > 96) {
    return "data:" + s.length + ":" + s.slice(0, 32) + ":" + s.slice(-24);
  }
  return s;
}

function compressPortraitImageSource(imgSource, opts = {}) {
  if (!imgSource || typeof document === "undefined") {
    throw new Error("Image compression requires a browser canvas.");
  }
  const origW = Number(imgSource.naturalWidth || imgSource.width) || 0;
  const origH = Number(imgSource.naturalHeight || imgSource.height) || 0;
  if (origW <= 0 || origH <= 0) {
    throw new Error("This file could not be decoded as a valid image.");
  }
  const lim = (typeof SW5E_PORTRAIT_LIMITS !== "undefined" && SW5E_PORTRAIT_LIMITS) || {
    maxDimension: 384, minDimension: 160, maxDataUrlChars: 160000,
    webpQuality: 0.82, jpegQuality: 0.84, minQuality: 0.45
  };
  const maxDim = Math.max(64, Number(opts.maxDimension) || lim.maxDimension);
  const minDim = Math.max(64, Math.min(maxDim, Number(opts.minDimension) || lim.minDimension));
  const maxChars = Math.max(4096, Number(opts.maxDataUrlChars) || lim.maxDataUrlChars);
  const minQ = Math.max(0.2, Math.min(0.95, Number(opts.minQuality) || lim.minQuality));
  const preferredMime = opts.mimeType || "image/webp";

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext && canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context is unavailable.");

  const surfaceFill = (() => {
    try {
      const val = getComputedStyle(document.documentElement).getPropertyValue("--surface").trim();
      return val || "rgb(25, 35, 44)";
    } catch {
      return "rgb(25, 35, 44)";
    }
  })();

  const maxOrig = Math.max(origW, origH);
  const dimCandidates = [];
  const startDim = Math.min(maxOrig, maxDim);
  for (const d of [startDim, 288, 224, minDim]) {
    const clamped = Math.min(maxOrig, Math.max(minDim, Math.round(d)));
    if (clamped <= startDim && !dimCandidates.includes(clamped)) dimCandidates.push(clamped);
  }
  if (!dimCandidates.length) dimCandidates.push(startDim);

  const encodeAt = (w, h, mime, quality) => {
    canvas.width = w;
    canvas.height = h;
    ctx.clearRect(0, 0, w, h);
    if (mime === "image/jpeg") {
      ctx.fillStyle = surfaceFill;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(imgSource, 0, 0, w, h);
    const out = canvas.toDataURL(mime, quality);
    if (typeof out === "string" && out.startsWith("data:" + mime + ";base64,")) {
      return { dataUrl: out, mimeType: mime };
    }
    return null;
  };

  let activeMime = preferredMime;
  const probe = encodeAt(Math.max(1, Math.min(16, origW)), Math.max(1, Math.min(16, origH)), activeMime, 0.8);
  if (!probe) activeMime = "image/jpeg";

  const startQ = activeMime === "image/webp" ? (Number(opts.webpQuality) || lim.webpQuality) : (Number(opts.jpegQuality) || lim.jpegQuality);
  const qSteps = [startQ, 0.72, 0.62, 0.52, minQ]
    .map(q => Math.round(Math.max(minQ, Math.min(0.95, q)) * 100) / 100)
    .filter((q, i, arr) => arr.indexOf(q) === i);

  for (const targetMax of dimCandidates) {
    const scale = maxOrig > targetMax ? (targetMax / maxOrig) : 1;
    const w = Math.max(1, Math.round(origW * scale));
    const h = Math.max(1, Math.round(origH * scale));
    for (const q of qSteps) {
      const encoded = encodeAt(w, h, activeMime, q) || encodeAt(w, h, "image/jpeg", q);
      if (!encoded) continue;
      if (encoded.dataUrl.length <= maxChars) {
        const bytes = estimatePortraitDataUrlBytes(encoded.dataUrl);
        return {
          dataUrl: encoded.dataUrl,
          mimeType: encoded.mimeType,
          width: w,
          height: h,
          originalWidth: origW,
          originalHeight: origH,
          chars: encoded.dataUrl.length,
          bytes
        };
      }
    }
  }
  throw new Error("Image is still too large after compression. Try a smaller or simpler image.");
}

function compressCustomPortraitFile(file, opts = {}) {
  return new Promise((resolve, reject) => {
    if (!file || typeof file !== "object") {
      reject(new Error("Choose an image file to upload."));
      return;
    }
    const lim = (typeof SW5E_PORTRAIT_LIMITS !== "undefined" && SW5E_PORTRAIT_LIMITS) || {
      maxInputFileBytes: 15 * 1024 * 1024
    };
    const maxBytes = Number(opts.maxInputFileBytes) || lim.maxInputFileBytes;
    if (Number.isFinite(Number(file.size)) && Number(file.size) > maxBytes) {
      reject(new Error("Choose an image file under 15 MB."));
      return;
    }
    const mime = String(file.type || "").trim().toLowerCase();
    const fname = String(file.name || "").trim().toLowerCase();
    if (mime) {
      if (!mime.startsWith("image/") || mime.includes("svg")) {
        reject(new Error("Please choose a raster image file (PNG, JPEG, WebP, or GIF)."));
        return;
      }
    } else if (fname && /\.[a-z0-9]+$/i.test(fname) && !/\.(?:png|jpe?g|webp|gif|bmp|avif)$/i.test(fname)) {
      reject(new Error("Please choose a raster image file (PNG, JPEG, WebP, or GIF)."));
      return;
    }
    if (typeof FileReader === "undefined" || typeof Image === "undefined") {
      reject(new Error("Offline image upload is unavailable in this environment."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the selected image file."));
    reader.onload = () => {
      const rawUrl = typeof reader.result === "string" ? reader.result : "";
      if (!rawUrl.startsWith("data:image/")) {
        reject(new Error("Please choose a raster image file (PNG, JPEG, WebP, or GIF)."));
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          resolve(compressPortraitImageSource(img, opts));
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = () => reject(new Error("This file could not be decoded as a valid image."));
      img.src = rawUrl;
    };
    try {
      reader.readAsDataURL(file);
    } catch {
      reject(new Error("Could not read the selected image file."));
    }
  });
}

function resolveCharacterPortrait(profile, session = null, opts = {}) {
  if (!profile || typeof profile !== "object") return null;
  const sp = session?.portrait && typeof session.portrait === "object" ? session.portrait : null;
  const pp = typeof profile.portrait === "string" ? { source: "artwork", artworkUrl: profile.portrait }
    : (profile.portrait && typeof profile.portrait === "object" ? profile.portrait : null);
  const hasSp = Boolean(sp && (sp.customDataUrl || sp.artworkUrl || sp.presetId || (sp.source && String(sp.source).trim().toLowerCase() !== "auto")));
  const rawP = opts.portrait !== undefined ? opts.portrait : (hasSp ? sp : (pp || sp));
  const cfg = _portraitDefaultsFallback(rawP);
  if (rawP && typeof rawP === "object" && !String(rawP.source || "").trim() && cfg.artworkUrl) cfg.source = "artwork";
  const fbEntry = SW5E_STATBLOCK_FALLBACK_ICONS.humanoid;

  if (profile.isStatblock && profile.statblock) {
    const sbArt = resolveStatblockArtwork(profile.statblock);
    const urls = Array.isArray(sbArt?.urls) && sbArt.urls.length ? sbArt.urls : [sbArt?.url || fbEntry.url];
    const safeIdx = urls.length ? (cfg.imageIndex % urls.length) : 0;
    return {
      kind: "statblock",
      source: "statblock",
      resolvedSource: "statblock",
      name: String(profile.name || sbArt?.name || "Statblock").trim() || "Statblock",
      sourceName: sbArt?.sourceName || sbArt?.name || "Statblock",
      url: urls[safeIdx] || fbEntry.url,
      urls,
      fallbackUrl: sbArt?.fallbackUrl || fbEntry.url,
      finalFallbackUrl: sbArt?.fallbackUrl || fbEntry.url,
      fallbackLabel: sbArt?.fallbackLabel || fbEntry.label,
      isFallback: Boolean(sbArt?.isFallback),
      alt: sbArt?.alt || ((profile.name || "Statblock") + " portrait"),
      portrait: cfg,
      availableSources: [],
      pendingSpeciesLoad: false
    };
  }

  const mcEntries = characterClasses(profile, session || {});
  const primaryEntry = mcEntries.find(e => e.isStarting) || mcEntries[0] || null;
  const primaryClass = String(primaryEntry?.name || profile.className || "").trim();
  const primaryArch = String(
    primaryEntry?.archetype
    || (primaryClass && session?.approaches ? session.approaches[primaryClass] : "")
    || session?.approach
    || profile.approach
    || ""
  ).trim();
  const spName = String(profile.species || "").trim();
  const spHeritage = resolveSpeciesHeritageName(profile);

  const customArt = cfg.customDataUrl ? {
    kind: "custom",
    name: String(profile.name || "Character").trim() || "Character",
    sourceName: "Custom",
    url: cfg.customDataUrl,
    urls: [cfg.customDataUrl],
    fallbackUrl: fbEntry.url,
    isFallback: false,
    alt: (profile.name || "Character") + " custom portrait"
  } : null;
  const presetMeta = cfg.presetId
    ? getPortraitPresetById(cfg.presetId)
    : null;
  const presetArt = presetMeta ? {
    kind: "preset",
    name: String(profile.name || "Character").trim() || "Character",
    sourceName: presetMeta.label,
    presetId: presetMeta.id,
    presetCategory: presetMeta.category,
    url: presetMeta.url,
    urls: [presetMeta.url],
    fallbackUrl: fbEntry.url,
    isFallback: false,
    isSvgPreset: true,
    alt: (profile.name || "Character") + " — " + presetMeta.label + " crest"
  } : null;
  const libraryArtLabel = cfg.artworkUrl ? (cfg.artworkLabel || _deriveArtworkLabelFromUrl(cfg.artworkUrl)) : "";
  const libraryArt = cfg.artworkUrl ? {
    kind: "artwork",
    name: String(profile.name || "Character").trim() || "Character",
    sourceName: libraryArtLabel,
    url: cfg.artworkUrl,
    urls: [cfg.artworkUrl],
    fallbackUrl: fbEntry.url,
    isFallback: false,
    alt: (profile.name || "Character") + " — " + libraryArtLabel + " artwork"
  } : null;
  const archArt = primaryArch ? resolveArchetypeArtwork(primaryArch, primaryClass) : null;
  const clsArt = primaryClass ? resolveClassArtwork(primaryClass) : null;
  const spArt = (spName || spHeritage) ? resolveSpeciesArtworkInfo(spName, spHeritage) : null;

  const availableSources = [
    { key: "auto", label: "Auto", detail: "", available: true }
  ];
  if (primaryArch) {
    availableSources.push({
      key: "archetype",
      label: "Archetype",
      detail: primaryArch,
      available: Boolean(archArt && !archArt.isFallback)
    });
  }
  if (primaryClass) {
    availableSources.push({
      key: "class",
      label: "Class",
      detail: primaryClass,
      available: Boolean(clsArt && !clsArt.isFallback)
    });
  }
  const speciesCatalogLoaded = typeof resolveSpeciesArtwork === "function";
  if (spName || spHeritage) {
    availableSources.push({
      key: "species",
      label: "Species",
      detail: spHeritage ? (spName + " (" + spHeritage + ")") : spName,
      available: speciesCatalogLoaded ? Boolean(spArt && spArt.url) : true,
      loaded: speciesCatalogLoaded
    });
  }
  availableSources.push({
    key: "preset",
    label: "SVG Preset",
    detail: presetMeta ? presetMeta.label : "Faction crest or class icon",
    available: true
  });
  if (libraryArt) {
    availableSources.push({
      key: "artwork",
      label: "Library art",
      detail: libraryArt.sourceName,
      available: true
    });
  }
  if (customArt) {
    availableSources.push({
      key: "custom",
      label: "Custom",
      detail: "Uploaded image",
      available: true
    });
  }

  const humanoidFallback = {
    kind: "fallback",
    name: String(profile.name || "Character").trim() || "Character",
    sourceName: fbEntry.label,
    url: fbEntry.url,
    urls: [fbEntry.url],
    fallbackUrl: fbEntry.url,
    isFallback: true,
    alt: (profile.name || "Character") + " portrait icon"
  };

  let chosen = null;
  let resolvedSource = "fallback";
  let pendingSpeciesLoad = false;

  if (cfg.source === "custom" && customArt) {
    chosen = customArt;
    resolvedSource = "custom";
  } else if (cfg.source === "artwork" && libraryArt) {
    chosen = libraryArt;
    resolvedSource = "artwork";
  } else if (cfg.source === "preset" && presetArt) {
    chosen = presetArt;
    resolvedSource = "preset";
  } else if (cfg.source === "archetype" && archArt) {
    chosen = archArt;
    resolvedSource = archArt.isFallback ? "fallback" : "archetype";
  } else if (cfg.source === "class" && clsArt) {
    chosen = clsArt;
    resolvedSource = clsArt.isFallback ? "fallback" : "class";
  } else if (cfg.source === "species") {
    if (spArt && spArt.url) {
      chosen = spArt;
      resolvedSource = "species";
    } else {
      pendingSpeciesLoad = Boolean((spName || spHeritage) && !speciesCatalogLoaded);
      if (archArt && !archArt.isFallback) {
        chosen = archArt;
        resolvedSource = "archetype";
      } else if (clsArt && !clsArt.isFallback) {
        chosen = clsArt;
        resolvedSource = "class";
      } else {
        chosen = humanoidFallback;
        resolvedSource = "fallback";
      }
    }
  } else {
    if (customArt) {
      chosen = customArt;
      resolvedSource = "custom";
    } else if (archArt && !archArt.isFallback) {
      chosen = archArt;
      resolvedSource = "archetype";
    } else if (clsArt && !clsArt.isFallback) {
      chosen = clsArt;
      resolvedSource = "class";
    } else if (spArt && spArt.url) {
      chosen = spArt;
      resolvedSource = "species";
    } else {
      chosen = humanoidFallback;
      resolvedSource = "fallback";
    }
  }

  const urls = Array.isArray(chosen.urls) && chosen.urls.length ? chosen.urls.filter(Boolean) : [chosen.url || fbEntry.url];
  const safeIdx = urls.length ? (cfg.imageIndex % urls.length) : 0;
  const activeUrl = urls[safeIdx] || fbEntry.url;
  const secondaryFallback = (resolvedSource !== "class" && clsArt && !clsArt.isFallback)
    ? clsArt.url
    : fbEntry.url;
  const charName = String(profile.name || chosen.name || "Character").trim() || "Character";

  return {
    kind: chosen.kind || "character",
    source: cfg.source,
    resolvedSource,
    name: charName,
    sourceName: chosen.sourceName || chosen.name || "",
    url: activeUrl,
    urls,
    fallbackUrl: secondaryFallback,
    finalFallbackUrl: fbEntry.url,
    fallbackLabel: fbEntry.label,
    isFallback: Boolean(chosen.isFallback),
    isSvgPreset: Boolean(chosen.isSvgPreset),
    presetId: chosen.presetId || "",
    presetCategory: chosen.presetCategory || "",
    alt: chosen.isSvgPreset
      ? (chosen.alt || (charName + " — " + (chosen.sourceName || "Preset") + " crest"))
      : (chosen.isFallback ? (charName + " (portrait icon)") : (charName + " portrait")),
    portrait: cfg,
    availableSources,
    pendingSpeciesLoad
  };
}

function applyPortraitCropStyles(imgEl, portraitCfg, isFallback = false) {
  if (!imgEl || !imgEl.style) return;
  const st = imgEl.style, cfg = _portraitDefaultsFallback(portraitCfg), fit = portraitCfg?.cardFit;
  const reset = isFallback || fit === "contain-cutout" || fit === "contain-mat";
  const inPv = !!(imgEl.classList?.contains?.("swPortrait--preview") || imgEl.closest?.("#portraitModalPreview"));
  const fx = reset ? "50%" : cfg.focalX + "%", fy = reset ? "50%" : cfg.focalY + "%", z = reset ? 1 : cfg.zoom;
  const oy = (!reset && portraitCfg?.userAdjusted !== true && !inPv && z > 1 && cfg.focalY <= 20) ? "0%" : fy;
  st.objectPosition = fx + " " + fy;
  st.transformOrigin = fx + " " + oy;
  st.transform = "scale(" + z + ")";
  st.setProperty("--portrait-focal-x", fx);
  st.setProperty("--portrait-focal-y", fy);
  st.setProperty("--portrait-zoom", String(z));
}

function computePortraitPanBounds(boxW, boxH, naturalW, naturalH, zoom) {
  const w = Number(boxW) > 0 ? Number(boxW) : 184;
  const h = Number(boxH) > 0 ? Number(boxH) : w;
  const rawZ = Number(zoom);
  const z = Number.isFinite(rawZ) ? Math.min(2.5, Math.max(1, rawZ)) : 1;
  const nw = Number(naturalW);
  const nh = Number(naturalH);
  if (nw > 0 && nh > 0) {
    const coverScale = Math.max(w / nw, h / nh);
    const renderedW = nw * coverScale;
    const renderedH = nh * coverScale;
    const travelX = Math.max(0, renderedW * z - w);
    const travelY = Math.max(0, renderedH * z - h);
    return {
      boxW: w,
      boxH: h,
      zoom: z,
      renderedW,
      renderedH,
      travelX,
      travelY,
      canPanX: travelX > 0.5,
      canPanY: travelY > 0.5
    };
  }
  const span = Math.max(80, w);
  const fallbackTravel = span * Math.max(1, z);
  return {
    boxW: w,
    boxH: h,
    zoom: z,
    renderedW: w,
    renderedH: h,
    travelX: fallbackTravel,
    travelY: fallbackTravel,
    canPanX: true,
    canPanY: true
  };
}

function computePortraitDragFocal(origX, origY, dxPx, dyPx, bounds) {
  const baseX = Number.isFinite(Number(origX)) ? Math.min(100, Math.max(0, Number(origX))) : 50;
  const baseY = Number.isFinite(Number(origY)) ? Math.min(100, Math.max(0, Number(origY))) : 20;
  const dx = Number.isFinite(Number(dxPx)) ? Number(dxPx) : 0;
  const dy = Number.isFinite(Number(dyPx)) ? Number(dyPx) : 0;
  const b = bounds || computePortraitPanBounds(184, 184, 0, 0, 1);
  const dxPct = b.canPanX && b.travelX > 0 ? (dx / b.travelX) * 100 : 0;
  const dyPct = b.canPanY && b.travelY > 0 ? (dy / b.travelY) * 100 : 0;
  return {
    focalX: Math.round(Math.min(100, Math.max(0, baseX - dxPct))),
    focalY: Math.round(Math.min(100, Math.max(0, baseY - dyPct)))
  };
}

function normalizePortraitWheelZoomDelta(ev) {
  if (!ev) return 0;
  const rawY = Number(ev.deltaY);
  if (!Number.isFinite(rawY) || rawY === 0) return 0;
  const mode = Number(ev.deltaMode) || 0;
  const pxY = mode === 1 ? rawY * 16 : (mode === 2 ? rawY * 240 : rawY);
  if (!Number.isFinite(pxY) || pxY === 0) return 0;
  if (ev.ctrlKey) {
    const dz = -pxY * 0.01;
    return Math.max(-0.25, Math.min(0.25, dz));
  }
  const dz = -pxY * 0.001;
  return Math.max(-0.2, Math.min(0.2, dz));
}

function _isSvgPortraitUrl(url) {
  const u = String(url || "").trim().toLowerCase();
  return /\.svg(?:[?#].*)?$/.test(u) || u.startsWith("data:image/svg+xml");
}

const SW5E_UI_ICONS = Object.freeze({
  credit: "./assets/icons/micro/credit.svg",
  creditSw5e: "./assets/icons/sw5e-ui/credit-sw5e.svg",
  lightsaber: "./assets/icons/micro/lightsaber.svg",
  blaster: "./assets/icons/micro/blaster.svg",
  shieldAc: "./assets/icons/micro/shield-ac.svg",
  holocronJedi: "./assets/icons/micro/holocron-jedi.svg",
  holocronSith: "./assets/icons/micro/holocron-sith.svg",
  techCog: "./assets/icons/micro/tech-cog.svg",
  superiorityDie: "./assets/icons/micro/superiority-die.svg",
  concentration: "./assets/icons/micro/concentration.svg",
  shortRest: "./assets/icons/micro/short-rest.svg",
  longRest: "./assets/icons/micro/long-rest.svg",
  sw5eLogo: "./assets/icons/sw5e-ui/sw5e-logo.svg",
  sw5eLogoAlt: "./assets/icons/sw5e-ui/sw5e-logo-alt.svg",
  schoolLightside: "./assets/icons/sw5e-ui/schools/lightside.svg",
  schoolDarkside: "./assets/icons/sw5e-ui/schools/darkside.svg",
  schoolUniversal: "./assets/icons/sw5e-ui/schools/universal.svg",
  schoolTech: "./assets/icons/sw5e-ui/schools/tech.svg",
  schoolGeneral: "./assets/icons/sw5e-ui/schools/general.svg",
  schoolMental: "./assets/icons/sw5e-ui/schools/mental.svg",
  schoolPhysical: "./assets/icons/sw5e-ui/schools/physical.svg",
  condCorroded: "./assets/icons/sw5e-ui/conditions/corroded.svg",
  condShocked: "./assets/icons/sw5e-ui/conditions/shocked.svg",
  condSlowed: "./assets/icons/sw5e-ui/conditions/slowed.svg",
  condWeakened: "./assets/icons/sw5e-ui/conditions/weakened.svg",
  damageIon: "./assets/icons/sw5e-ui/damage/ion.svg"
});

const SW5E_POWER_SCHOOL_ICON_KEYS = Object.freeze({
  light: "schoolLightside",
  dark: "schoolDarkside",
  universal: "schoolUniversal",
  tech: "schoolTech"
});

const SW5E_MANEUVER_CATEGORY_ICON_KEYS = Object.freeze({
  general: "schoolGeneral",
  mental: "schoolMental",
  physical: "schoolPhysical"
});

const SW5E_CONDITION_ICON_KEYS = Object.freeze({
  corroded: "condCorroded",
  shocked: "condShocked",
  slowed: "condSlowed",
  weakened: "condWeakened"
});

const SW5E_DAMAGE_TYPE_ICON_KEYS = Object.freeze({
  ion: "damageIon"
});

function resolvePowerSchoolIconKey(powerOrType, alignmentOpt) {
  const isObj = powerOrType && typeof powerOrType === "object";
  const typeStr = String(isObj ? (powerOrType.type || "") : (powerOrType || "")).trim().toLowerCase();
  const alignStr = String(isObj ? (powerOrType.alignment || "") : (alignmentOpt || "")).trim().toLowerCase();
  if (typeStr === "tech") return SW5E_POWER_SCHOOL_ICON_KEYS.tech;
  if (alignStr && Object.prototype.hasOwnProperty.call(SW5E_POWER_SCHOOL_ICON_KEYS, alignStr)) {
    return SW5E_POWER_SCHOOL_ICON_KEYS[alignStr];
  }
  if (typeStr === "force") return SW5E_POWER_SCHOOL_ICON_KEYS.universal;
  return "";
}

function resolveManeuverCategoryIconKey(maneuverOrType) {
  const raw = (maneuverOrType && typeof maneuverOrType === "object") ? maneuverOrType.type : maneuverOrType;
  const key = String(raw || "").trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(SW5E_MANEUVER_CATEGORY_ICON_KEYS, key)
    ? SW5E_MANEUVER_CATEGORY_ICON_KEYS[key]
    : "";
}

function resolveConditionIconKey(conditionName) {
  const key = String(conditionName || "").trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(SW5E_CONDITION_ICON_KEYS, key)
    ? SW5E_CONDITION_ICON_KEYS[key]
    : "";
}

function resolveDamageTypeIconKey(damageType) {
  const key = String(damageType || "").trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(SW5E_DAMAGE_TYPE_ICON_KEYS, key)
    ? SW5E_DAMAGE_TYPE_ICON_KEYS[key]
    : "";
}

function resolveUiIconUrl(iconKeyOrUrl) {
  const key = String(iconKeyOrUrl || "").trim();
  if (!key) return "";
  if (Object.prototype.hasOwnProperty.call(SW5E_UI_ICONS, key)) return SW5E_UI_ICONS[key];
  if (key.includes("/") || /\.svg(?:[?#].*)?$/i.test(key) || key.startsWith("data:image/svg+xml")) return key;
  return "";
}

const _svgDataUriCache = Object.create(null);

function resolveSvgDataUri(rawUrl) {
  const urlStr = String(rawUrl || "").trim();
  if (!urlStr) return "";
  if (urlStr.startsWith("data:image/svg+xml")) return urlStr;
  const cleanKey = urlStr.replace(/^\.\//, "");
  if (Object.prototype.hasOwnProperty.call(_svgDataUriCache, cleanKey)) {
    return _svgDataUriCache[cleanKey];
  }
  const bundle = typeof SW5E_SVG_BUNDLE !== "undefined" && SW5E_SVG_BUNDLE ? SW5E_SVG_BUNDLE : null;
  if (!bundle) return "";
  const rawSvg = Object.prototype.hasOwnProperty.call(bundle, cleanKey)
    ? bundle[cleanKey]
    : (Object.prototype.hasOwnProperty.call(bundle, urlStr) ? bundle[urlStr] : "");
  if (!rawSvg) return "";
  const encoded = encodeURIComponent(rawSvg)
    .replace(/\(/g, "%28")
    .replace(/\)/g, "%29")
    .replace(/'/g, "%27");
  const dataUri = "data:image/svg+xml;charset=utf-8," + encoded;
  _svgDataUriCache[cleanKey] = dataUri;
  return dataUri;
}

function applySvgMaskIcon(el, rawUrl) {
  if (!el) return "";
  const urlStr = String(rawUrl || "").trim();
  if (!urlStr) {
    el.style.maskImage = "";
    el.style.webkitMaskImage = "";
    return "";
  }
  const dataUri = resolveSvgDataUri(urlStr);
  const safeUrl = dataUri || String(urlStr).replace(/["'()\\]/g, "");
  const cssUrl = 'url("' + safeUrl + '")';
  el.style.maskImage = cssUrl;
  el.style.webkitMaskImage = cssUrl;
  return cssUrl;
}

function createSvgMaskIcon(iconKeyOrUrl, opts = {}) {
  if (typeof document === "undefined" || typeof document.createElement !== "function") return null;
  const url = resolveUiIconUrl(iconKeyOrUrl);
  if (!url) return null;
  const el = document.createElement("span");
  if (!el) return null;
  el.className = "swUiIcon" + (opts.className ? " " + String(opts.className).trim() : "");
  const key = String(iconKeyOrUrl || "").trim();
  if (Object.prototype.hasOwnProperty.call(SW5E_UI_ICONS, key)) {
    if (!el.dataset) el.dataset = {};
    el.dataset.uiIcon = key;
  }
  if (opts.size && el.style && typeof el.style.setProperty === "function") {
    el.style.setProperty("--ui-icon-size", String(opts.size));
  }
  if (typeof el.setAttribute === "function") {
    if (opts.decorative === false && opts.ariaLabel) {
      el.setAttribute("role", "img");
      el.setAttribute("aria-label", String(opts.ariaLabel));
    } else {
      el.setAttribute("aria-hidden", "true");
    }
  }
  if (el.style) applySvgMaskIcon(el, url);
  return el;
}

function prependUiIcon(hostEl, iconKeyOrNode, opts = {}) {
  if (!hostEl || (hostEl.nodeType !== undefined && hostEl.nodeType !== 1) || !iconKeyOrNode) return null;
  const iconEl = typeof iconKeyOrNode === "string"
    ? createSvgMaskIcon(iconKeyOrNode, opts)
    : (iconKeyOrNode && iconKeyOrNode.nodeType === 1 ? iconKeyOrNode : null);
  if (!iconEl) return null;
  if (opts.hostClass) {
    if (hostEl.classList && typeof hostEl.classList.add === "function") {
      hostEl.classList.add(opts.hostClass);
    } else if (typeof hostEl.className === "string") {
      const cls = hostEl.className.split(/\s+/).filter(Boolean);
      if (!cls.includes(opts.hostClass)) hostEl.className = [...cls, opts.hostClass].join(" ");
    }
  }
  if (typeof hostEl.prepend === "function") hostEl.prepend(iconEl);
  else if (typeof hostEl.insertBefore === "function") hostEl.insertBefore(iconEl, hostEl.firstChild || null);
  else if (Array.isArray(hostEl.children)) hostEl.children.unshift(iconEl);
  return iconEl;
}

function hydrateStaticUiIcons(root) {
  const scope = root || (typeof document !== "undefined" ? document : null);
  if (!scope || typeof scope.querySelectorAll !== "function") return 0;
  let count = 0;
  for (const el of scope.querySelectorAll("[data-ui-icon]")) {
    const url = resolveUiIconUrl(el.dataset.uiIcon);
    if (!url) continue;
    applySvgMaskIcon(el, url);
    if (!el.hasAttribute("aria-label")) el.setAttribute("aria-hidden", "true");
    count++;
  }
  return count;
}

function createPortraitElement(portraitData, opts = {}) {
  if (typeof document === "undefined" || !portraitData || !portraitData.url) return null;
  const variant = opts.variant || "header";
  const cfg = _portraitDefaultsFallback(portraitData.portrait);
  const shape = opts.shape || cfg.shape || "circle";
  const startsFallback = Boolean(portraitData.isFallback);
  const isSvgPreset = Boolean(portraitData.isSvgPreset);

  const wrap = document.createElement("span");
  wrap.className = "swPortrait swPortrait--" + variant + " swPortrait--" + shape
    + (startsFallback ? " is-fallback" : "")
    + (isSvgPreset ? " is-svg-preset is-loaded" : " is-loading");
  wrap.dataset.portraitShape = shape;
  wrap.dataset.portraitSource = portraitData.resolvedSource || portraitData.source || "auto";
  wrap.dataset.portraitFallback = startsFallback ? "true" : "false";
  wrap.dataset.portraitSvgPreset = isSvgPreset ? "true" : "false";
  if (portraitData.presetId) wrap.dataset.portraitPreset = portraitData.presetId;
  wrap.dataset.portraitZoom = String(cfg.zoom);
  wrap.dataset.portraitFocalX = String(cfg.focalX);
  wrap.dataset.portraitFocalY = String(cfg.focalY);

  if (isSvgPreset) {
    const svgEl = document.createElement("span");
    svgEl.className = "swPortraitSvg";
    applySvgMaskIcon(svgEl, portraitData.url);
    svgEl.style.transform = cfg.zoom > 1 ? ("scale(" + cfg.zoom + ")") : "scale(1)";
    if (opts.decorative) {
      wrap.setAttribute("aria-hidden", "true");
      svgEl.setAttribute("aria-hidden", "true");
    } else {
      svgEl.setAttribute("role", "img");
      svgEl.setAttribute("aria-label", opts.alt || portraitData.alt || ((portraitData.name || "Character") + " crest"));
    }
    wrap.append(svgEl);
    if (typeof opts.onLoaded === "function") opts.onLoaded(wrap, svgEl);
    return wrap;
  }

  const img = document.createElement("img");
  img.className = "swPortraitImg";
  img.loading = opts.loading === "lazy" ? "lazy" : "eager";
  img.decoding = "async";
  img.draggable = false;
  img.setAttribute("draggable", "false");
  img.addEventListener("dragstart", ev => ev.preventDefault());
  img.referrerPolicy = "no-referrer";
  if (opts.decorative) {
    wrap.setAttribute("aria-hidden", "true");
    img.alt = "";
  } else {
    img.alt = opts.alt || portraitData.alt || ((portraitData.name || "Character") + " portrait");
  }
  applyPortraitCropStyles(img, cfg, startsFallback);
  wrap.append(img);

  const resolveImgSrc = raw => {
    if (_isSvgPortraitUrl(raw)) {
      const dataUri = resolveSvgDataUri(raw);
      if (dataUri) return dataUri;
    }
    return raw;
  };

  let step = 0;
  let currentUrl = resolveImgSrc(portraitData.url);
  let settled = false;
  const fallbacks = [];
  if (portraitData.fallbackUrl && portraitData.fallbackUrl !== portraitData.url) fallbacks.push(portraitData.fallbackUrl);
  if (portraitData.finalFallbackUrl && portraitData.finalFallbackUrl !== portraitData.url && !fallbacks.includes(portraitData.finalFallbackUrl)) {
    fallbacks.push(portraitData.finalFallbackUrl);
  }
  const defaultFbUrl = SW5E_STATBLOCK_FALLBACK_ICONS?.humanoid?.url || "";
  if (defaultFbUrl && defaultFbUrl !== portraitData.url && !fallbacks.includes(defaultFbUrl)) {
    fallbacks.push(defaultFbUrl);
  }

  const markLoaded = () => {
    if (settled && wrap.classList.contains("is-loaded")) return;
    settled = true;
    wrap.classList.remove("is-loading");
    wrap.classList.add("is-loaded");
    if (typeof opts.onLoaded === "function") opts.onLoaded(wrap, img);
  };

  const advanceFallback = () => {
    if (step < fallbacks.length) {
      const nextUrl = fallbacks[step++];
      const resolvedNext = resolveImgSrc(nextUrl);
      currentUrl = resolvedNext;
      settled = false;
      const isFinalSvg = _isSvgPortraitUrl(nextUrl) || _isSvgPortraitUrl(resolvedNext) || nextUrl === portraitData.finalFallbackUrl;
      if (isFinalSvg) {
        wrap.classList.add("is-fallback");
        wrap.dataset.portraitFallback = "true";
        applyPortraitCropStyles(img, cfg, true);
      }
      img.src = resolvedNext;
      checkComplete();
      return;
    }
    settled = true;
    wrap.classList.remove("is-loading");
    wrap.classList.add("is-fallback");
    wrap.dataset.portraitFallback = "true";
    applyPortraitCropStyles(img, cfg, true);
  };

  const checkComplete = () => {
    if (settled || !img.complete) return;
    if (img.naturalWidth > 0) {
      markLoaded();
    } else if (currentUrl) {
      advanceFallback();
    }
  };

  img.addEventListener("load", () => {
    if (!img.getAttribute("src")) return;
    markLoaded();
  });
  img.addEventListener("error", () => {
    advanceFallback();
  });

  img.src = currentUrl;
  checkComplete();
  if (!settled && typeof queueMicrotask === "function") {
    queueMicrotask(() => checkComplete());
  }
  return wrap;
}

const SW5E_INFO_VIEW_KIND_LABELS = Object.freeze({
  power: "Power",
  equipment: "Equipment",
  weapon: "Equipment",
  armor: "Equipment",
  feat: "Feat",
  class: "Class",
  classFeature: "Class Feature",
  archetype: "Archetype",
  archetypeFeature: "Archetype Feature",
  species: "Species",
  speciesTrait: "Species Trait",
  companionTrait: "Companion Trait",
  background: "Background",
  customization: "Customization",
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
  armorProperty: "Armor Property",
  condition: "Condition",
  sourcebook: "Sourcebook",
  statblock: "Statblock",
  companion: "Companion",
  skill: "Skill"
});

function extractInfoModalFeedbackContext(entry, renderedFacts = null) {
  const itemName = String(entry?.name || "").trim();
  const rawNav = String(entry?.navKey || "").trim();
  const navKind = rawNav.includes(":") ? rawNav.split(":")[0].trim() : "";
  const kindKey = String(entry?.ruleKind || navKind || "").trim();
  const kindLabel = SW5E_INFO_VIEW_KIND_LABELS[kindKey] || "";
  const activeView = kindLabel ? ("Rule Inspect · " + kindLabel) : "Rule Inspect";
  let sourcebook = String(entry?.sourcebook || "").trim();
  if (!sourcebook) {
    const facts = Array.isArray(renderedFacts)
      ? renderedFacts
      : (typeof entry?.facts === "function" ? entry.facts() : (Array.isArray(entry?.facts) ? entry.facts : []));
    for (const pair of (facts || [])) {
      if (!Array.isArray(pair) || pair.length < 2) continue;
      const lbl = String(pair[0] || "").trim().toLowerCase();
      if (lbl !== "source" && lbl !== "sourcebook") continue;
      const rawVal = pair[1];
      const strVal = (rawVal && typeof rawVal === "object" && "textContent" in rawVal)
        ? String(rawVal.textContent || "").trim()
        : String(rawVal || "").trim();
      if (strVal) {
        sourcebook = strVal;
        break;
      }
    }
  }
  return {
    category: "bug",
    activeView,
    itemName,
    sourcebook
  };
}

function getCurrentInfoModalFeedbackContext() {
  const infoDialog = typeof getElementById === "function" ? getElementById("infoModal") : null;
  if (infoDialog && infoDialog._feedbackContext) {
    return { ...infoDialog._feedbackContext };
  }
  const top = _infoNavStack.length ? _infoNavStack[_infoNavStack.length - 1] : null;
  if (top) return extractInfoModalFeedbackContext(top);
  const titleEl = typeof getElementById === "function" ? getElementById("infoTitle") : null;
  return {
    category: "bug",
    activeView: "Rule Inspect",
    itemName: String(titleEl?.textContent || "").trim(),
    sourcebook: ""
  };
}

function canJumpToOwnedInventoryItem(itemId) {
  const idStr = String(itemId || "").trim();
  if (!idStr) return false;
  if (typeof app === "undefined" || !app?.character?.session || app.character.profile?.isStatblock || app.mountedActorTarget) return false;
  const equipped = app.character.session.equipped;
  if (!Array.isArray(equipped) || !equipped.some(e => e && String(e.id || "") === idStr)) return false;
  if (typeof document === "undefined" || typeof getElementById !== "function") return false;
  if (document.body?.dataset?.appMode === "gm") return false;
  const emptySheet = getElementById("emptySheet");
  if (emptySheet && !emptySheet.hidden) return false;
  const binder = getElementById("binderDetails");
  if (!binder || !binder.isConnected || (typeof binder.closest === "function" && binder.closest("[hidden]"))) return false;
  const invTab = getElementById("inventoryTab");
  if (invTab && invTab.hidden) return false;
  for (const blockId of ["companionModal", "itemCatalog", "globalSearchModal"]) {
    const dlg = getElementById(blockId);
    if (dlg && dlg.open) return false;
  }
  return true;
}

function _renderInfoEntry(entry) {
  if (!entry) return;
  const titleEl = getElementById("infoTitle");
  if (titleEl) titleEl.textContent = entry.name;
  _syncInfoNavChrome();
  const crumbsEl = getElementById("infoBreadcrumbs");
  if (crumbsEl) {
    crumbsEl.replaceChildren();
    if (_infoNavStack.length > 1) {
      crumbsEl.hidden = false;
      _infoNavStack.forEach((item, idx) => {
        if (idx > 0) {
          const sep = appendText(crumbsEl, "span", "›");
          sep.className = "infoCrumbSep";
          sep.setAttribute("aria-hidden", "true");
        }
        if (idx < _infoNavStack.length - 1) {
          const btn = appendText(crumbsEl, "button", item.name);
          btn.type = "button";
          btn.className = "infoCrumbBtn";
          btn.addEventListener("click", () => jumpInfoModal(idx));
        } else {
          const cur = appendText(crumbsEl, "span", item.name);
          cur.className = "infoCrumbCurrent";
          cur.setAttribute("aria-current", "page");
        }
      });
    } else {
      crumbsEl.hidden = true;
    }
  }
  const body = getElementById("infoBody");
  if (!body) return;
  body.replaceChildren();
  const mountInfoArtwork = () => {
    if (entry.artwork && entry.artwork.url) {
      const slot = document.createElement("div");
      slot.className = "swArtModalSlot";
      const usePortrait = Boolean(entry.artwork.isPortraitConfigured && typeof createPortraitElement === "function");
      const visual = usePortrait
        ? createPortraitElement(entry.artwork, { variant: "companionInfo", loading: "eager" })
        : createArtworkFigure(entry.artwork, {
            variant: "modal",
            onAllFailed: () => { slot.hidden = true; }
          });
      if (visual) {
        slot.append(visual);
        body.append(slot);
      }
    } else if (entry.artworkSpecies) {
      const slot = document.createElement("div");
      slot.className = "swArtModalSlot";
      slot.hidden = true;
      body.append(slot);
      mountSpeciesArtworkAsync(slot, entry.artworkSpecies, entry.artworkHeritage || "", {
        variant: "modal"
      });
    }
  };
  const renderEntryCore = () => {
    mountInfoArtwork();
    const facts = typeof entry.facts === "function" ? entry.facts() : entry.facts;
    const infoDlgRef = getElementById("infoModal");
    if (infoDlgRef) infoDlgRef._feedbackContext = extractInfoModalFeedbackContext(entry, facts);
    if (entry.ownedItemId && !entry.readOnly && !entry.fromInventory && canJumpToOwnedInventoryItem(entry.ownedItemId)) {
      const jumpBar = appendText(body, "div", "");
      jumpBar.className = "infoActionBar";
      const jumpBtn = appendText(jumpBar, "button", "View in Inventory");
      jumpBtn.type = "button";
      jumpBtn.id = "infoViewInInventoryBtn";
      jumpBtn.className = "infoInventoryJumpBtn";
      jumpBtn.addEventListener("click", () => {
        const targetId = entry.ownedItemId;
        const dlg = getElementById("infoModal");
        if (dlg && dlg.open) {
          _infoSuppressFocusRestore = true;
          try { dlg.close(); } finally { _infoSuppressFocusRestore = false; }
        }
        if (typeof openAndFocusBinderTab === "function") {
          openAndFocusBinderTab("inventory", { highlightItemId: targetId, focusTarget: true });
        }
      });
    }
    renderFactGrid(body, facts);
    if (entry.rulesText) renderRules(body, entry.rulesText);
    if (typeof entry.afterRender === "function") entry.afterRender(body);
  };
  const curSess = typeof app !== "undefined" ? app?.character?.session : null;
  const curProf = typeof app !== "undefined" ? app?.character?.profile : null;
  if (curSess && entry.name && !entry.readOnly && !curProf?.isStatblock) {
    const ovKind = entry.ruleKind || (entry.navKey && entry.navKey.includes(":") ? entry.navKey.split(":")[0] : "element");
    const ovKey = entry.ruleKey || entry.name;
    const isItemKind = ovKind === "weapon" || ovKind === "equipment";
    const matchedEq = (isItemKind && ovKey !== "unarmed" && Array.isArray(curSess.equipped))
      ? (curSess.equipped.find(e => e.id === ovKey) || curSess.equipped.find(e => normalizeName(e.name) === normalizeName(entry.name)) || null)
      : null;
    const itemTw = (matchedEq) ? resolveItemMathTweaks(matchedEq, curSess) : null;
    const activeOv = getElementOverride(curSess, ovKind, ovKey, entry.name);
    const isOv = Boolean(
      (activeOv && typeof hasElementOverride === "function" && hasElementOverride(curSess, ovKind, ovKey, entry.name)) ||
      (itemTw && itemTw.hasAny)
    );
    if (isOv) {
      const ovBan = appendText(body, "div", "");
      ovBan.className = "overrideBanner is-adjusted";
      const parts = [];
      const bypassSum = (activeOv)
        ? formatElementRestrictionBypassSummary(activeOv)
        : "";
      if (itemTw && itemTw.hasAny) {
        const sum = formatItemTweakSummary(itemTw);
        if (sum) parts.push(sum);
        if (bypassSum && !parts.some(p => p.includes(bypassSum))) parts.push(bypassSum);
        if (itemTw.note && !sum.includes(itemTw.note)) parts.push(itemTw.note);
      } else if (activeOv) {
        if (activeOv.toHitOverride != null) parts.push("To-Hit " + signed(activeOv.toHitOverride));
        else if (activeOv.toHitBonus) parts.push("To-Hit " + signed(activeOv.toHitBonus));
        if (activeOv.dcOverride != null) parts.push("DC " + activeOv.dcOverride);
        else if (activeOv.dcBonus) parts.push("DC " + signed(activeOv.dcBonus));
        if (activeOv.damageOverride) parts.push("Damage " + activeOv.damageOverride);
        else if (activeOv.damageBonus) parts.push("Damage " + signed(activeOv.damageBonus));
        if (activeOv.acBonus) parts.push("AC " + signed(activeOv.acBonus));
        if (activeOv.saveBonus) parts.push("Saves " + signed(activeOv.saveBonus));
        if (bypassSum) parts.push(bypassSum);
        if (activeOv.note) parts.push(activeOv.note);
      }
      const prefix = (itemTw && itemTw.hasImported && !itemTw.hasManual) ? "Imported item bonus *: " : "Manual override *: ";
      appendText(ovBan, "span", prefix + (parts.join(" · ") || "Active"));
      const editOvBtn = appendText(ovBan, "button", "Edit override *");
      editOvBtn.type = "button";
      editOvBtn.className = "swPropChip is-adjusted";
      editOvBtn.addEventListener("click", ev => {
        openElementOverrideDialog(ovKind, ovKey, entry.name, ev.currentTarget, { onSave: () => _renderInfoEntry(entry) });
      });
    }
    renderEntryCore();
    if (!isOv) {
      const ovFoot = appendText(body, "div", "");
      ovFoot.className = "row wrap";
      ovFoot.style.marginTop = "12px";
      const addOvBtn = appendText(ovFoot, "button", "Override");
      addOvBtn.type = "button";
      addOvBtn.className = "swPropChip";
      addOvBtn.addEventListener("click", ev => {
        openElementOverrideDialog(ovKind, ovKey, entry.name, ev.currentTarget, { onSave: () => _renderInfoEntry(entry) });
      });
    }
  } else {
    renderEntryCore();
  }
  body.scrollTop = 0;
}

function _focusInfoModalNavTarget() {
  if (typeof document === "undefined" || typeof getElementById !== "function") return;
  const dlg = getElementById("infoModal");
  if (!dlg || !dlg.open) return;
  const ae = document.activeElement;
  const aeValid = Boolean(
    ae && ae !== document.body && ae !== document.documentElement &&
    ae.isConnected && dlg.contains(ae) && !ae.hidden && !ae.disabled &&
    (!ae.closest || !ae.closest("[hidden]"))
  );
  if (aeValid) return;
  const backBtn = getElementById("infoBack");
  const originBtn = getElementById("infoOriginBack");
  const closeBtn = getElementById("closeInfo");
  const target = [backBtn, originBtn, closeBtn].find(
    el => el && el.isConnected && !el.hidden && !el.disabled && typeof el.focus === "function"
  );
  if (target) target.focus({ preventScroll: true });
}

function popInfoModal() {
  if (_infoNavStack.length <= 1) return false;
  _infoNavStack.pop();
  _renderInfoEntry(_infoNavStack[_infoNavStack.length - 1]);
  _focusInfoModalNavTarget();
  return true;
}

function jumpInfoModal(index) {
  const idx = Number(index);
  if (!Number.isInteger(idx) || idx < 0 || idx >= _infoNavStack.length - 1) return false;
  _infoNavStack = _infoNavStack.slice(0, idx + 1);
  _renderInfoEntry(_infoNavStack[_infoNavStack.length - 1]);
  _focusInfoModalNavTarget();
  return true;
}

function showInfo(name, facts, rulesText, opts = {}) {
  const infoDialog = getElementById("infoModal");
  if (infoDialog && !infoDialog._focusRestoreWired) {
    infoDialog._focusRestoreWired = true;
    infoDialog.addEventListener("close", () => {
      if (infoDialog.open) return;
      const returning = _infoReturningToOrigin || _infoSuppressFocusRestore;
      clearInfoNavStack();
      infoDialog._feedbackContext = null;
      const trig = infoDialog._trigger;
      infoDialog._trigger = null;
      let targetTrig = trig;
      if (targetTrig && !targetTrig.isConnected && targetTrig.dataset?.skill && typeof document !== "undefined") {
        targetTrig = document.querySelector('#skillList button.skillCell[data-skill="' + targetTrig.dataset.skill.replace(/"/g, '\\"') + '"]');
      }
      if (!returning) {
        restoreDialogFocus(targetTrig);
      }
    });
  }
  const wasOpen = Boolean(infoDialog && infoDialog.open);
  const activeTrig = opts?.trigger || (typeof document !== "undefined" ? document.activeElement : null);
  if (infoDialog && !wasOpen) infoDialog._trigger = activeTrig;
  const entry = {
    name: String(name || ""),
    facts: facts || [],
    rulesText: rulesText || "",
    afterRender: opts?.afterRender || null,
    navKey: opts?.navKey || String(name || "").trim().toLowerCase(),
    ruleKind: opts?.ruleKind || "",
    ruleKey: opts?.ruleKey || "",
    ownedItemId: opts?.ownedItemId ? String(opts.ownedItemId) : "",
    fromInventory: Boolean(opts?.fromInventory),
    sourcebook: opts?.sourcebook || "",
    readOnly: Boolean(opts?.readOnly),
    artwork: opts?.artwork || null,
    artworkSpecies: opts?.artworkSpecies || "",
    artworkHeritage: opts?.artworkHeritage || ""
  };
  if (opts?.push && wasOpen && _infoNavStack.length) {
    const top = _infoNavStack[_infoNavStack.length - 1];
    if (top.navKey !== entry.navKey) _infoNavStack.push(entry);
    else _infoNavStack[_infoNavStack.length - 1] = entry;
  } else {
    _infoNavStack = [entry];
    const explicitOrigin = normalizeInfoReturnOrigin(opts?.returnTo);
    _infoReturnOrigin = explicitOrigin || detectOpenOriginModal(infoDialog, activeTrig);
  }
  _renderInfoEntry(entry);
  if (infoDialog && !wasOpen) infoDialog.showModal();
  else if (wasOpen) _focusInfoModalNavTarget();
}

/* Lightweight non-blocking Popover for read-only math breakdowns */
let activeMathPopover = null;
let _mathPopoverEscapeGuard = false;
let _mathPopoverEscapeGuardTimer = null;

function _armMathPopoverEscapeGuard() {
  _mathPopoverEscapeGuard = true;
  if (_mathPopoverEscapeGuardTimer !== null) {
    clearTimeout(_mathPopoverEscapeGuardTimer);
  }
  _mathPopoverEscapeGuardTimer = setTimeout(() => {
    _mathPopoverEscapeGuard = false;
    _mathPopoverEscapeGuardTimer = null;
  }, 0);
}

function isMathPopoverEscapeGuarded() {
  return Boolean(activeMathPopover || _mathPopoverEscapeGuard);
}

function closeMathPopover(restoreFocus = true) {
  if (!activeMathPopover) return;
  const pop = activeMathPopover;
  activeMathPopover = null;
  const trig = pop._trigger;
  if (pop.isConnected) {
    try { if (typeof pop.hidePopover === "function" && pop.matches(":popover-open")) pop.hidePopover(); } catch {}
    pop.remove();
  }
  if (restoreFocus) {
    if (typeof restoreDialogFocus === "function") {
      restoreDialogFocus(trig);
    } else if (trig && trig.isConnected && typeof trig.focus === "function") {
      trig.focus({preventScroll: true});
    }
  }
}

const _FORMULA_ABILITY_FULL_MAP = { STR: "Strength", DEX: "Dexterity", CON: "Constitution", INT: "Intelligence", WIS: "Wisdom", CHA: "Charisma" };
const _expandFormulaAbilityNames = t => String(t ?? "").replace(/\b(STR|DEX|CON|INT|WIS|CHA)\b/g, c => _FORMULA_ABILITY_FULL_MAP[c] || c).replace(/\bProf\b/g, "Proficiency");

function renderFormulaBanner(parent, formulaSpec) {
  if (!parent || !formulaSpec) return null;
  const specs = (Array.isArray(formulaSpec) ? formulaSpec : [formulaSpec]).filter(Boolean);
  if (!specs.length) return null;
  const wrap = appendText(parent, "div", "");
  wrap.className = "formulaBanner";
  for (const spec of specs) {
    const row = appendText(wrap, "div", "");
    row.className = "formulaLine";
    if (spec.rule) {
      const ruleEl = appendText(row, "div", (spec.label ? spec.label + " · " : "") + "Formula: " + _expandFormulaAbilityNames(spec.rule));
      ruleEl.className = "formulaRule";
    }
    const eqEl = appendText(row, "div", "");
    eqEl.className = "formulaEq";
    if (spec.equation) {
      appendText(eqEl, "span", _expandFormulaAbilityNames(spec.equation));
    } else if (Array.isArray(spec.terms) && spec.terms.length) {
      const activeTerms = spec.terms.filter(t => t && t.value !== null && t.value !== undefined && t.value !== "");
      activeTerms.forEach((t, idx) => {
        const raw = String(t.value).trim();
        const isNeg = raw.startsWith("-") || raw.startsWith("−");
        const cleanVal = raw.replace(/^[+−-]/, "");
        const hasLabel = Boolean(t.label || (Array.isArray(t.sources) && t.sources.length));
        if (idx > 0) {
          const op = t.op || ((t.signed && isNeg && !t.raw && hasLabel) ? "+" : (isNeg ? "−" : "+"));
          appendText(eqEl, "span", " " + op + " ").className = "formulaOp";
        } else if (isNeg && !t.raw && !hasLabel) {
          appendText(eqEl, "span", "−").className = "formulaOp";
        }
        const termSpan = appendText(eqEl, "span", "");
        termSpan.className = "formulaTerm";
        if (t.raw) {
          termSpan.textContent = _expandFormulaAbilityNames(raw);
        } else if (hasLabel) {
          const expandedLabel = _expandFormulaAbilityNames(t.label);
          const displayVal = idx === 0 ? (isNeg ? "−" + cleanVal : cleanVal) : cleanVal;
          const valSuffix = " (" + (t.signed ? (isNeg ? "−" + cleanVal : "+" + cleanVal) : displayVal) + ")";
          if (Array.isArray(t.sources) && t.sources.length) {
            termSpan.append(renderSourceLinks(t.sources, { separator: ", " }), document.createTextNode(valSuffix));
          } else if (t.source) {
            termSpan.append(createRuleLink(expandedLabel, t.source), document.createTextNode(valSuffix));
          } else {
            termSpan.textContent = expandedLabel + valSuffix;
          }
        } else {
          termSpan.textContent = (idx === 0 && !isNeg) ? raw : cleanVal;
        }
      });
    }
    if (spec.total !== undefined && spec.total !== null && spec.total !== "") {
      appendText(eqEl, "span", " = ").className = "formulaOp";
      appendText(eqEl, "strong", String(spec.total)).className = "formulaTotal";
    }
    if (spec.arrowTo) {
      appendText(eqEl, "span", " → ").className = "formulaOp";
      appendText(eqEl, "strong", String(spec.arrowTo)).className = "formulaTotal";
    }
  }
  return wrap;
}

function showMathPopover(trigger, title, facts, noteText = "", actions = [], formula = null, extraContent = null) {
  const sameTrigger = activeMathPopover && activeMathPopover._trigger === trigger;
  closeMathPopover(sameTrigger);
  if (sameTrigger) return;

  const entries = (facts || []).filter(([, v]) => v !== null && v !== undefined && v !== false && v !== "");
  const pop = document.createElement("div");
  pop.className = "mathPopover";
  pop.setAttribute("role", "dialog");
  pop.setAttribute("aria-label", title);
  pop._trigger = trigger;

  const supportsPopover = typeof pop.showPopover === "function";
  if (supportsPopover) {
    pop.setAttribute("popover", "auto");
  } else {
    pop.style.position = "fixed";
    pop.style.zIndex = "40";
  }

  const head = appendText(pop, "div", "");
  head.className = "mathPopoverHead";
  appendText(head, "h3", title);
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "mathPopoverClose";
  closeBtn.setAttribute("aria-label", "Close " + title);
  closeBtn.appendChild(createDialogCloseIcon());
  closeBtn.addEventListener("click", () => closeMathPopover(true));
  head.append(closeBtn);

  if (formula) {
    renderFormulaBanner(pop, formula);
  }
  if (entries.length) {
    renderFactGrid(pop, entries, { compact: true });
  }
  if (noteText) {
    const appendPopoverNoteText = (el, txt) => {
      const m = String(txt || "").match(/^([^:]{2,48}):\s+(.*)$/);
      if (m) {
        const linkEl = createRuleLink(m[1].trim(), m[1].trim());
        if (linkEl && linkEl.nodeType === 1) {
          el.append(linkEl, document.createTextNode(": "));
          renderFormattedRuleText(el, m[2], { mode: "inline" });
          return;
        }
      }
      renderFormattedRuleText(el, txt, { mode: "inline" });
    };
    const parts = String(noteText).split(/\s*·\s*|\n+/).map(s => s.trim()).filter(Boolean);
    if (parts.length > 1) {
      const ul = appendText(pop, "ul", "");
      ul.className = "popoverNotesList";
      for (const part of parts) {
        const li = appendText(ul, "li", "");
        appendPopoverNoteText(li, part);
      }
    } else {
      const note = appendText(pop, "div", "");
      note.className = "mathPopoverNote";
      appendPopoverNoteText(note, noteText);
    }
  }

  if (typeof extraContent === "function") {
    extraContent(pop);
  } else if (extraContent) {
    pop.append(extraContent);
  }

  if (Array.isArray(actions) && actions.length) {
    const actRow = appendText(pop, "div", "");
    actRow.className = "row wrap mathPopoverActions";
    for (const act of actions) {
      if (!act || !act.label) continue;
      const b = appendText(actRow, "button", act.label);
      b.type = "button";
      if (act.cls) b.className = act.cls;
      b.addEventListener("click", ev => {
        if (act.close !== false) closeMathPopover();
        act.onClick?.(ev);
      });
    }
  }

  document.body.append(pop);
  activeMathPopover = pop;

  pop.tabIndex = -1;
  if (supportsPopover) {
    pop.addEventListener("toggle", ev => {
      if (ev.newState === "closed") {
        const wasActive = activeMathPopover === pop;
        if (wasActive) activeMathPopover = null;
        pop.remove();
        if (wasActive) {
          restoreDialogFocus(pop._trigger);
        }
      }
    });
    pop.showPopover();
  }

  const rect = trigger?.getBoundingClientRect ? trigger.getBoundingClientRect() : {left: 24, bottom: 24, top: 24};
  const popRect = pop.getBoundingClientRect();
  const vw = window.innerWidth || 1024;
  const vh = window.innerHeight || 768;
  let left = Math.min(Math.max(12, rect.left), Math.max(12, vw - popRect.width - 12));
  let top = rect.bottom + 6;
  if (top + popRect.height > vh - 12) {
    top = rect.top - popRect.height - 6;
  }
  top = Math.max(12, Math.min(top, Math.max(12, vh - popRect.height - 12)));
  pop.style.position = "fixed";
  pop.style.left = Math.round(left) + "px";
  pop.style.top = Math.round(top) + "px";
  focusVisibleElement(pop);
}

if (typeof document !== "undefined") {
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && activeMathPopover) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      _armMathPopoverEscapeGuard();
      closeMathPopover(true);
    }
  }, true);
  document.addEventListener("cancel", event => {
    if (event.target && event.target.tagName === "DIALOG" && isMathPopoverEscapeGuarded()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (activeMathPopover) {
        _armMathPopoverEscapeGuard();
        closeMathPopover(true);
      }
    }
  }, true);
  document.addEventListener("click", event => {
    if (!activeMathPopover) return;
    if (activeMathPopover.contains(event.target)) return;
    if (activeMathPopover._trigger && activeMathPopover._trigger.contains(event.target)) return;
    closeMathPopover();
  });
}

/* Unified ModalFrame primitive (replaces legacy collectionDialog) */
function createModalFrame(title, trigger, opts = {}) {
  const dialog = document.createElement("dialog");
  dialog.className = "sheetDialog" + (opts.size === "reading" ? " modalReading" : opts.size === "catalog" ? " modalCatalog" : opts.size === "compact" ? " modalCompact" : "");
  const form = appendText(dialog, "form", "");
  form.method = "dialog";

  const header = appendText(form, "header", "");
  header.className = "top dialogHeader";
  const heading = appendText(header, "h2", title);
  heading.id = "modalFrameTitle_" + Math.random().toString(36).slice(2, 8);
  dialog.setAttribute("aria-labelledby", heading.id);
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "dialogClose";
  closeBtn.setAttribute("aria-label", "Close " + title);
  closeBtn.appendChild(createDialogCloseIcon());
  header.append(closeBtn);

  const body = appendText(form, "div", "");
  body.className = "dialogBody modalFormFields";

  const actions = appendText(form, "footer", "");
  actions.className = "dialogFooter";
  const cancel = appendText(actions, "button", "Cancel");
  cancel.type = "button";
  const confirm = appendText(actions, "button", "Confirm");
  confirm.className = "restPrimary";

  dialog.addEventListener("close", () => {
    dialog.remove();
    restoreDialogFocus(trigger, opts.fallbackFocus || getElementById("actionsTab") || null);
  });
  wireDialogDismissal(dialog, closeBtn);
  cancel.addEventListener("click", () => dialog.close());
  if (typeof bindDialogPlaySurfaceContext === "function") bindDialogPlaySurfaceContext(dialog);
  document.body.append(dialog);

  return {
    dialog, form, header, body, actions, cancel, confirm,
    field(tag, label) {
      const wrapper = appendText(body, "label", label);
      return appendText(wrapper, tag, "");
    },
    note(value) {
      const p = appendText(body, "p", value);
      p.className = "muted";
      return p;
    }
  };
}

const collectionDialog = createModalFrame;

const CANONICAL_STEP_BREADCRUMB_STATUSES = Object.freeze(["active", "completed", "upcoming"]);
const STEP_BREADCRUMB_STATUS_ALIASES = Object.freeze({
  active: "active",
  current: "active",
  completed: "completed",
  complete: "completed",
  done: "completed",
  upcoming: "upcoming"
});

function normalizeStepBreadcrumbStatus(raw) {
  const key = String(raw == null ? "" : raw).trim().toLowerCase();
  return STEP_BREADCRUMB_STATUS_ALIASES[key] || "upcoming";
}

/* Shared Step Breadcrumb Bar primitive for phased modals (openWeaponAttack, #gmActionResolutionModal, #castDialog) */
function createStepBreadcrumbs(steps, options = {}) {
  const opts = options && typeof options === "object" ? options : {};
  const list = Array.isArray(steps) ? steps.filter(Boolean) : [];
  const nav = document.createElement("nav");
  nav.className = "stepBreadcrumbs" + (opts.className ? (" " + opts.className) : "");
  if (opts.id) nav.id = opts.id;
  nav.setAttribute("aria-label", opts.ariaLabel || "Modal steps");
  nav.dataset.stepCount = String(list.length);

  const showBack = typeof opts.onBack === "function" && opts.showBack !== false;
  if (showBack) {
    const backBtn = document.createElement("button");
    backBtn.type = "button";
    backBtn.className = "stepBreadcrumbBack";
    backBtn.textContent = opts.backLabel || "← Back";
    backBtn.addEventListener("click", ev => opts.onBack(ev));
    nav.append(backBtn);
  }

  const ol = document.createElement("ol");
  ol.className = "stepBreadcrumbList";
  nav.append(ol);

  let activeEl = null;
  for (let i = 0; i < list.length; i++) {
    const step = list[i];
    const li = document.createElement("li");
    const status = normalizeStepBreadcrumbStatus(step.status);
    li.className = "stepBreadcrumbItem is-" + status;
    li.dataset.stepId = String(step.id || i);
    li.dataset.stepStatus = status;

    const isClickable = Boolean(step.clickable && typeof opts.onSelect === "function");
    const el = document.createElement(isClickable ? "button" : "span");
    el.className = "stepBreadcrumbNode" + (isClickable ? " is-clickable" : "");
    if (isClickable) {
      el.type = "button";
      el.addEventListener("click", ev => opts.onSelect(step.id, step, ev));
    }
    if (status === "active") {
      el.setAttribute("aria-current", "step");
      activeEl = el;
    }

    const num = document.createElement("span");
    num.className = "stepBreadcrumbIndex";
    num.setAttribute("aria-hidden", "true");
    num.textContent = String(step.index != null ? step.index : (i + 1));
    el.append(num);

    const textWrap = document.createElement("span");
    textWrap.className = "stepBreadcrumbText";
    const labelEl = document.createElement("span");
    labelEl.className = "stepBreadcrumbLabel";
    labelEl.textContent = String(step.label || "");
    textWrap.append(labelEl);

    if (step.summary) {
      const sumEl = document.createElement("span");
      sumEl.className = "stepBreadcrumbSummary";
      sumEl.textContent = String(step.summary);
      textWrap.append(sumEl);
    }
    el.append(textWrap);
    li.append(el);
    ol.append(li);
  }

  if (activeEl && typeof requestAnimationFrame === "function") {
    requestAnimationFrame(() => {
      if (typeof activeEl.scrollIntoView === "function") {
        activeEl.scrollIntoView({ inline: "nearest", block: "nearest" });
      }
    });
  }

  return nav;
}

/* SearchablePicker primitive (replaces every >3-option inspectable <select>; zero-info-icon click-to-inspect grammar) */
function createSearchablePicker({
  options,
  value = "",
  selected: selectedProp = null,
  placeholder = "Search options",
  onSelect,
  getCategory = null,
  getPreview = null,
  getLabel = null,
  getSummary = null,
  getSearchText = null,
  isDisabled = null,
  multi = false,
  maxSelect = 1,
  selectLabel = "Select",
  selectedLabel = "Selected",
  onAdd = null,
  onRemove = null,
  getCount = null,
  canAdd = null,
  addLabel = "Add",
  removeLabel = "Remove",
  searchId = "",
  chipsId = "",
  chipsAriaLabel = "",
  previewId = "",
  categoriesOrder = null,
  defaultCategory = "",
  includeAllCategory = true,
  searchAcrossCategories = false,
  alwaysIncludeOptions = null,
  decorateOption = null,
  profile = undefined,
  session = undefined
}) {
  const _pProf = profile !== undefined ? profile : (typeof app !== "undefined" ? app?.character?.profile : null);
  const _pSess = session !== undefined ? session : (typeof app !== "undefined" ? app?.character?.session : null);
  const _interpPicker = txt => {
    const raw = String(txt ?? "");
    if (!raw || !raw.includes("{")) return raw;
    return safeInterpolateRuleTokens(raw, _pProf, _pSess);
  };
  const wrap = document.createElement("div");
  wrap.className = "searchablePicker";
  let selectedValues = Array.isArray(selectedProp)
    ? selectedProp.filter(Boolean)
    : (value ? [value] : []);
  const rawCategories = getCategory ? [...new Set(options.map(o => getCategory(o)).filter(Boolean))] : [];
  const categories = Array.isArray(categoriesOrder) && categoriesOrder.length
    ? [
        ...categoriesOrder.filter(c => rawCategories.includes(c)),
        ...rawCategories.filter(c => !categoriesOrder.includes(c)).sort()
      ]
    : rawCategories.sort();
  let activeCategory = defaultCategory && categories.includes(defaultCategory)
    ? defaultCategory
    : (includeAllCategory ? "" : (categories[0] || ""));
  let previewName = "";

  const isSelected = opt => selectedValues.some(v => v === opt);

  const search = document.createElement("input");
  search.type = "search";
  search.className = "pickerSearch";
  if (searchId) search.id = searchId;
  search.placeholder = placeholder;
  search.setAttribute("aria-label", placeholder);
  search.autocomplete = "off";
  wrap.append(search);

  const isCategoryTabs = Array.isArray(categoriesOrder) && categoriesOrder.length > 0;
  let chipsWrap = null;
  if (categories.length > 1) {
    chipsWrap = appendText(wrap, "div", "");
    chipsWrap.className = isCategoryTabs ? "pickerChips is-category-tabs" : "pickerChips";
    if (isCategoryTabs) chipsWrap.dataset.pickerTabs = "true";
    if (chipsId) chipsWrap.id = chipsId;
    if (chipsAriaLabel) {
      chipsWrap.setAttribute("role", "group");
      chipsWrap.setAttribute("aria-label", chipsAriaLabel);
    }
  }

  const list = appendText(wrap, "div", "");
  list.className = "pickerList";

  const previewBox = appendText(wrap, "div", "");
  previewBox.className = "pickerPreview";
  if (previewId) previewBox.id = previewId;
  previewBox.setAttribute("aria-live", "polite");
  previewBox.hidden = true;

  const renderPreview = name => {
    previewBox.replaceChildren();
    if (!name || !getPreview) {
      previewBox.hidden = true;
      return;
    }
    const text = _interpPicker(getPreview(name));
    if (!text) {
      previewBox.hidden = true;
      return;
    }
    appendText(previewBox, "strong", getLabel ? (getLabel(name) || name) : name);
    renderRules(previewBox, text);
    previewBox.hidden = false;
  };

  const renderChips = () => {
    if (!chipsWrap) return;
    chipsWrap.replaceChildren();
    const chipList = includeAllCategory ? ["", ...categories] : categories;
    for (const cat of chipList) {
      const btn = appendText(chipsWrap, "button", cat || "All");
      btn.type = "button";
      btn.className = "pickerChip";
      btn.setAttribute("aria-pressed", String(activeCategory === cat));
      btn.addEventListener("click", () => {
        activeCategory = cat;
        if (searchAcrossCategories && search.value) search.value = "";
        renderChips();
        renderList();
      });
    }
  };

  const triggerSelect = opt => {
    if (multi) {
      const exists = isSelected(opt);
      if (exists) {
        selectedValues = selectedValues.filter(v => v !== opt);
      } else if (selectedValues.length < maxSelect) {
        selectedValues = [...selectedValues, opt];
      } else {
        return;
      }
    } else {
      selectedValues = [opt];
    }
    if (getPreview && getPreview(opt)) {
      previewName = opt;
      renderPreview(previewName);
    }
    if (onSelect) onSelect(opt, [...selectedValues]);
    renderList();
  };

  const renderList = () => {
    const activeInList = typeof document !== "undefined" && document.activeElement && list.contains(document.activeElement) ? document.activeElement : null;
    const focusOpt = activeInList ? (activeInList.closest(".pickerRow")?.dataset?.opt || "") : "";
    const focusAction = activeInList ? (activeInList.dataset?.pickerAction || "") : "";
    const focusCls = activeInList ? (activeInList.classList.contains("pickerSelectBtn") ? ".pickerSelectBtn" : (activeInList.classList.contains("pickerRemoveBtn") ? ".pickerRemoveBtn" : ".pickerOptionBtn")) : "";
    list.replaceChildren();
    const q = search.value.trim().toLowerCase();
    const alwaysSet = Array.isArray(alwaysIncludeOptions) && alwaysIncludeOptions.length ? new Set(alwaysIncludeOptions) : null;
    const filtered = options.filter(opt => {
      if (alwaysSet && alwaysSet.has(opt)) return true;
      if (activeCategory && getCategory && !(q && searchAcrossCategories) && getCategory(opt) !== activeCategory) return false;
      if (!q) return true;
      if (String(opt).toLowerCase().includes(q)) return true;
      if (getLabel && String(getLabel(opt) || "").toLowerCase().includes(q)) return true;
      if (getSummary && String(getSummary(opt) || "").toLowerCase().includes(q)) return true;
      if (getSearchText && String(getSearchText(opt) || "").toLowerCase().includes(q)) return true;
      return false;
    });
    if (!filtered.length) {
      const empty = appendText(list, "p", "No matching options.");
      empty.className = "muted";
      empty.style.padding = "8px 10px";
      return;
    }
    const useAddRemove = typeof onAdd === "function" && typeof onRemove === "function";
    const atCap = multi && selectedValues.length >= maxSelect;
    for (const opt of filtered.slice(0, 80)) {
      const hasPrev = Boolean(getPreview && getPreview(opt));
      const count = useAddRemove && typeof getCount === "function"
        ? Math.max(0, Number(getCount(opt)) || 0)
        : (isSelected(opt) ? 1 : 0);
      const sel = useAddRemove ? count > 0 : isSelected(opt);
      const allowAdd = useAddRemove
        ? (typeof canAdd === "function" ? Boolean(canAdd(opt, count)) : !sel)
        : false;
      const inspecting = hasPrev && previewName === opt;
      const displayLabel = getLabel ? (getLabel(opt) || opt) : opt;
      const disReason = useAddRemove
        ? (allowAdd && isDisabled ? isDisabled(opt) : false)
        : (!sel && isDisabled ? isDisabled(opt) : false);
      const isAddDis = Boolean(disReason) || Boolean(atCap && !sel);
      const isDis = useAddRemove ? (!sel && isAddDis) : isAddDis;
      const row = appendText(list, "div", "");
      row.className = "pickerRow" + (sel ? " is-selected" : "") + (inspecting ? " is-inspecting" : "") + (isDis ? " is-disabled" : "");
      row.dataset.opt = opt;

      const inspectBtn = appendText(row, "button", "");
      inspectBtn.type = "button";
      inspectBtn.className = "pickerOptionBtn rowTrigger";
      const titleEl = appendText(inspectBtn, "span", displayLabel);
      titleEl.className = "rowTriggerTitle";
      const rawSummaryText = getSummary ? _interpPicker(String(getSummary(opt) || "")).trim() : "";
      const summaryText = rawSummaryText ? stripOrFormatInlineMarkdown(rawSummaryText, { singleLine: true }) : "";
      if (summaryText) {
        const subEl = appendText(inspectBtn, "span", summaryText);
        subEl.className = "pickerRowSub";
      }
      if (hasPrev) {
        inspectBtn.setAttribute("aria-expanded", String(inspecting));
        inspectBtn.setAttribute("aria-label", opt + ". Inspect description.");
      } else {
        inspectBtn.setAttribute("aria-label", opt);
      }
      inspectBtn.addEventListener("click", () => {
        if (hasPrev) {
          previewName = previewName === opt ? "" : opt;
          renderPreview(previewName);
          renderList();
        } else if (useAddRemove) {
          if (allowAdd && !isAddDis) onAdd(opt);
        } else if (!isDis) {
          triggerSelect(opt);
        }
      });

      if (useAddRemove) {
        const actions = appendText(row, "div", "");
        actions.className = "pickerRowActions rowActions";
        if (allowAdd) {
          const addBtn = appendText(actions, "button", addLabel);
          addBtn.type = "button";
          addBtn.className = "pickerSelectBtn pickerAddBtn";
          addBtn.dataset.opt = opt;
          addBtn.dataset.pickerAction = "add";
          addBtn.setAttribute("aria-label", addLabel + " " + displayLabel);
          if (isAddDis) {
            addBtn.disabled = true;
            const addDisText = typeof disReason === "string" && disReason ? disReason : "Selection limit reached";
            appendDisabledReasonPill(actions, addDisText, { before: addBtn, dedupeRoot: row });
          }
          addBtn.addEventListener("click", () => {
            if (!addBtn.disabled) onAdd(opt);
          });
        }
        if (sel) {
          const rmBtn = appendText(actions, "button", removeLabel);
          rmBtn.type = "button";
          rmBtn.className = allowAdd ? "pickerRemoveBtn" : "pickerSelectBtn pickerRemoveBtn";
          rmBtn.dataset.opt = opt;
          rmBtn.dataset.pickerAction = "remove";
          rmBtn.setAttribute("aria-label", removeLabel + " " + displayLabel);
          rmBtn.addEventListener("click", () => onRemove(opt));
        }
      } else {
        const selectBtn = appendText(row, "button", sel ? selectedLabel : selectLabel);
        selectBtn.type = "button";
        selectBtn.className = "pickerSelectBtn";
        selectBtn.dataset.opt = opt;
        selectBtn.setAttribute("aria-pressed", String(sel));
        selectBtn.setAttribute("aria-label", (sel ? selectedLabel : selectLabel) + " " + opt);
        if (isDis) {
          selectBtn.disabled = true;
          const selDisText = typeof disReason === "string" && disReason ? disReason : "Selection limit reached";
          appendDisabledReasonPill(row, selDisText, { before: selectBtn, dedupeRoot: row });
        }
        selectBtn.addEventListener("click", () => {
          if (!selectBtn.disabled) triggerSelect(opt);
        });
        if (typeof decorateOption === "function") {
          decorateOption(opt, { row, inspectBtn, selectBtn, titleEl });
        }
      }
    }
    if (filtered.length > 80) {
      const more = appendText(list, "p", "Showing first 80 of " + filtered.length + " — type to narrow.");
      more.className = "muted";
      more.style.padding = "6px 10px";
    }
    if (focusOpt) {
      const targetRow = [...list.querySelectorAll(".pickerRow")].find(r => r.dataset.opt === focusOpt);
      const targetBtn = (focusAction ? targetRow?.querySelector(`button[data-picker-action="${focusAction}"]`) : null)
        || targetRow?.querySelector(focusCls)
        || targetRow?.querySelector("button:not(:disabled)");
      if (targetBtn && !targetBtn.disabled) targetBtn.focus({ preventScroll: true });
    }
  };

  search.addEventListener("input", renderList);
  if (selectedValues[0] && getPreview && getPreview(selectedValues[0])) {
    previewName = selectedValues[0];
    renderPreview(previewName);
  }
  renderChips();
  renderList();

  return {
    element: wrap,
    search,
    chipsWrap,
    list,
    previewBox,
    getValue: () => selectedValues[0] || "",
    getValues: () => [...selectedValues],
    setValue: v => {
      selectedValues = Array.isArray(v) ? v.filter(Boolean) : (v ? [v] : []);
      if (selectedValues[0] && getPreview && getPreview(selectedValues[0])) {
        previewName = selectedValues[0];
        renderPreview(previewName);
      } else if (!selectedValues.length) {
        previewName = "";
        renderPreview("");
      }
      renderList();
    },
    refreshPreview: optOverride => {
      const target = optOverride !== undefined ? optOverride : (previewName || selectedValues[0] || "");
      previewName = target;
      renderPreview(target);
    }
  };
}

let _choiceChipDisabledHintSeq = 0;

/* Unified short-list chip picker (<= 14 options) with consistent full-description preview */
function createChoiceChipGroup({ options = [], selected = [], multi = false, getPreview = null, getLabel = null, getSummary = null, isDisabled = null, onToggle, profile = undefined, session = undefined }) {
  const _pProf = profile !== undefined ? profile : (typeof app !== "undefined" ? app?.character?.profile : null);
  const _pSess = session !== undefined ? session : (typeof app !== "undefined" ? app?.character?.session : null);
  const _interpChip = txt => {
    const raw = String(txt ?? "");
    if (!raw || !raw.includes("{")) return raw;
    return safeInterpolateRuleTokens(raw, _pProf, _pSess);
  };
  const wrap = document.createElement("div");
  wrap.className = "choiceChipGroup";
  const chips = appendText(wrap, "div", "");
  chips.className = "directChips";

  let current = Array.isArray(selected) ? [...selected] : (selected ? [selected] : []);
  let previewBox = null;
  let activePreview = "";
  const buttons = [];

  const showPreview = opt => {
    if (!previewBox || !getPreview) return;
    const txt = opt ? _interpChip(getPreview(opt)) : "";
    previewBox.replaceChildren();
    if (!txt) {
      previewBox.hidden = true;
      return;
    }
    activePreview = opt;
    appendText(previewBox, "strong", opt);
    renderRules(previewBox, txt);
    previewBox.hidden = false;
  };

  const hasSummaries = Boolean(getSummary && options.some(o => Boolean(String(getSummary(o) || "").trim())));
  if (hasSummaries) chips.classList.add("has-summaries");

  for (const opt of options) {
    const label = getLabel ? getLabel(opt) : opt;
    const rawSummaryText = hasSummaries ? _interpChip(String(getSummary(opt) || "")).trim() : "";
    const summaryText = rawSummaryText ? stripOrFormatInlineMarkdown(rawSummaryText, { singleLine: true }) : "";
    const btn = appendText(chips, "button", "");
    btn.type = "button";
    btn.dataset.opt = opt;
    const lblEl = appendText(btn, "span", label);
    lblEl.className = "pickerChipLabel";
    if (hasSummaries && summaryText) {
      const subEl = appendText(btn, "span", summaryText);
      subEl.className = "pickerRowSub";
    }
    btn.addEventListener("click", () => {
      if (btn.disabled) return;
      if (onToggle) onToggle(opt);
      showPreview(opt);
    });
    btn.addEventListener("mouseenter", () => showPreview(opt));
    btn.addEventListener("focus", () => showPreview(opt));
    buttons.push(btn);
  }

  const chipHintId = "choiceChipDisabledHint_" + (++_choiceChipDisabledHintSeq);
  const setChipDisabledHint = attachInlineDisabledHint([], chipHintId, { container: wrap });

  if (getPreview && options.some(o => Boolean(getPreview(o)))) {
    previewBox = appendText(wrap, "div", "");
    previewBox.className = "pickerPreview";
    previewBox.hidden = true;
    const initialOpt = current.find(o => getPreview(o)) || options.find(o => getPreview(o)) || "";
    if (initialOpt) showPreview(initialOpt);
  }

  const sync = (nextSelected, { atCap = false } = {}) => {
    current = Array.isArray(nextSelected) ? [...nextSelected] : (nextSelected ? [nextSelected] : []);
    const normSet = new Set(current.map(_normRuleKey));
    const disabledReasons = [];
    const seenReasons = new Set();
    for (const btn of buttons) {
      const opt = btn.dataset.opt;
      const on = normSet.has(_normRuleKey(opt));
      btn.setAttribute("aria-pressed", String(on));
      const disReason = !on && isDisabled ? isDisabled(opt) : false;
      const disabled = Boolean(disReason) || Boolean(multi && atCap && !on);
      btn.disabled = disabled;
      if (disabled) {
        const reasonText = typeof disReason === "string" && disReason ? disReason : "Selection limit reached";
        if (!seenReasons.has(reasonText)) {
          seenReasons.add(reasonText);
          disabledReasons.push(reasonText);
        }
      }
    }
    setChipDisabledHint(disabledReasons.join(" · "), buttons);
  };
  sync(current);

  return { element: wrap, chips, buttons, sync, showPreview, getPreviewName: () => activePreview };
}

/* Standardized raw die-roll input field:
   - Starts blank (placeholder "—"), never pre-filled
   - Accepts ONLY the raw die roll (diceCount .. diceCount * dieSides)
   - Roll button populates ONLY the raw die roll
   - Automatically adds modifier/multiplier and shows a live total preview */
function dieKeypadColumns(dieSides) {
  const sides = Number(dieSides) || 0;
  if (sides === 12) return 6;
  if (sides === 10) return 5;
  if (sides === 8) return 4;
  if (sides <= 6) return Math.max(1, sides);
  return Math.ceil(sides / 2);
}

function createDieRollField(body, {
  diceCount = 1,
  dieSides = 6,
  modifier = 0,
  modifierLabel = "",
  multiplier = 1,
  minFloor = 0,
  unit = "",
  label = "",
  formatPreview = null,
  impactPreview = null,
  onChange = null
}) {
  const diceNotation = diceCount + "d" + dieSides;
  const minVal = diceCount;
  const maxVal = diceCount * dieSides;

  const box = appendText(body, "div", "");
  box.className = "dieRollBox";

  const banner = appendText(box, "div", "");
  banner.className = "dieLiveBanner";
  const bannerLeft = appendText(banner, "div", "");
  const formulaEl = appendText(bannerLeft, "div", "");
  formulaEl.className = "dieLiveFormula";
  const totalEl = appendText(bannerLeft, "div", "");
  totalEl.className = "dieLiveTotal";
  const impactEl = appendText(banner, "div", "");
  impactEl.className = "dieLiveImpact";

  const padLabel = appendText(box, "small", (label || ("Die roll (" + diceNotation + ")")) + (diceCount === 1 && dieSides <= 12 ? " — type, roll, or tap a value" : ""));
  padLabel.className = "muted";

  const row = appendText(box, "div", "");
  row.className = "dieInputRow";
  const input = document.createElement("input");
  Object.assign(input, {
    type: "number",
    min: minVal,
    max: maxVal,
    value: "",
    placeholder: "—",
    required: true
  });
  input.setAttribute("aria-label", label || ("Raw die roll (" + diceNotation + ")"));
  row.append(input);

  const rollBtn = document.createElement("button");
  rollBtn.type = "button";
  rollBtn.className = "dieRollBtn";
  rollBtn.textContent = "Roll " + diceNotation;
  row.append(rollBtn);

  const keyBtns = [];
  if (diceCount === 1 && dieSides <= 12) {
    const keypad = appendText(box, "div", "");
    keypad.className = "dieKeypad";
    const dieCols = dieKeypadColumns(dieSides);
    keypad.dataset.dieSides = String(dieSides);
    keypad.style.setProperty("--die-cols", String(dieCols));
    for (let v = 1; v <= dieSides; v++) {
      const kb = appendText(keypad, "button", String(v));
      kb.type = "button";
      kb.className = "dieKeyBtn";
      kb.dataset.dieValue = String(v);
      kb.setAttribute("aria-pressed", "false");
      kb.setAttribute("aria-label", "Record roll of " + v);
      kb.addEventListener("click", () => {
        input.value = String(v);
        syncPreview();
      });
      keyBtns.push(kb);
    }
  }

  const computeTotal = raw => {
    const base = raw * multiplier + modifier;
    return Math.max(minFloor, Math.max(0, base));
  };

  const syncKeypad = rawVal => {
    for (const kb of keyBtns) {
      kb.setAttribute("aria-pressed", String(rawVal !== null && Number(kb.dataset.dieValue) === rawVal));
    }
  };

  const syncPreview = () => {
    const rawStr = input.value.trim();
    if (!rawStr) {
      syncKeypad(null);
      if (formatPreview) {
        formulaEl.textContent = formatPreview(null, null);
        totalEl.textContent = "—";
      } else if (modifier !== 0) {
        const modText = (modifier > 0 ? "+ " + modifier : "− " + Math.abs(modifier)) + (modifierLabel ? " (" + modifierLabel + ")" : "");
        formulaEl.textContent = diceNotation + " " + modText;
        totalEl.textContent = "— " + (unit || "");
      } else if (multiplier !== 1) {
        formulaEl.textContent = diceNotation + " × " + multiplier;
        totalEl.textContent = "— " + (unit || "");
      } else {
        formulaEl.textContent = "Enter " + minVal + "–" + maxVal;
        totalEl.textContent = "— " + (unit || "");
      }
      impactEl.textContent = impactPreview ? (impactPreview(null, null) || "") : "";
      if (onChange) onChange(null, null);
      return;
    }
    const raw = clamp(Math.floor(Number(rawStr) || minVal), minVal, maxVal);
    const total = computeTotal(raw);
    syncKeypad(raw);
    if (formatPreview) {
      formulaEl.textContent = formatPreview(raw, total);
      totalEl.textContent = total + (unit ? " " + unit : "");
    } else if (modifier !== 0) {
      const modText = (modifier > 0 ? "+ " + modifier : "− " + Math.abs(modifier)) + (modifierLabel ? " (" + modifierLabel + ")" : "");
      const floorNote = minFloor > 0 && total === minFloor && raw * multiplier + modifier < minFloor ? " (min " + minFloor + ")" : "";
      formulaEl.textContent = "Roll " + raw + " " + modText + floorNote;
      totalEl.textContent = "+" + total + (unit ? " " + unit : "");
    } else if (multiplier !== 1) {
      formulaEl.textContent = "Roll " + raw + " × " + multiplier;
      totalEl.textContent = "+" + total + (unit ? " " + unit : "");
    } else {
      formulaEl.textContent = "Raw roll (" + diceNotation + ")";
      totalEl.textContent = "+" + total + (unit ? " " + unit : "");
    }
    impactEl.textContent = impactPreview ? (impactPreview(raw, total) || "") : "";
    if (onChange) onChange(raw, total);
  };

  rollBtn.addEventListener("click", () => {
    let rolled = 0;
    for (let i = 0; i < diceCount; i++) rolled += rollDie(dieSides);
    input.value = String(rolled);
    syncPreview();
  });
  input.addEventListener("input", syncPreview);
  syncPreview();

  return {
    input,
    rollBtn,
    getRaw: () => {
      const rawStr = input.value.trim();
      if (!rawStr) return NaN;
      return clamp(Math.floor(Number(rawStr)), minVal, maxVal);
    },
    getTotal: () => {
      const rawStr = input.value.trim();
      if (!rawStr) return NaN;
      return computeTotal(clamp(Math.floor(Number(rawStr)), minVal, maxVal));
    },
    syncPreview
  };
}


/* ============================================================================
   Pass 14: Universal Rule-Element Resolver, Parent Provenance & .ruleLink UI
   ============================================================================ */

const SUPPORTED_RULE_ELEMENT_KINDS = Object.freeze([
  "feat", "class", "classFeature", "archetype", "archetypeFeature",
  "classOption", "classImprovement", "multiclassImprovement", "splashclassImprovement",
  "fightingStyle", "fightingMastery", "lightsaberForm", "maneuver",
  "weaponFocus", "weaponSupremacy", "weaponProperty", "armorProperty",
  "power", "species", "background", "condition", "equipment"
]);

function _normRuleKey(s) {
  if (typeof normalizeName === "function") return normalizeName(s);
  return String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
}

function _fmtSrcBook(s) {
  if (!s) return "";
  return formatSourceBook(s);
}

function _canonicalRuleKind(rawKind, sourceObj = null) {
  const k = String(rawKind || "").trim();
  if (!k) return "";
  const low = k.toLowerCase();
  if (low === "activepower" || low === "innatepower" || low === "power") return "power";
  if (low === "shieldproperty" || low === "armorproperty") return "armorProperty";
  if (low === "weaponproperty") return "weaponProperty";
  if (low === "focusproperty" || low === "castingproperty") return "focusProperty";
  if (low === "speciestrait") return "speciesTrait";
  if (low === "companiontrait") return "companionTrait";
  if (low === "sourcebook" || low === "corerule" || low === "sourcebooksection") return "sourcebook";
  if (low === "property") {
    if (sourceObj?.propertyKind === "armorProperty") return "armorProperty";
    if (sourceObj?.propertyKind === "weaponProperty") return "weaponProperty";
    if (sourceObj?.propertyKind === "focusProperty") return "focusProperty";
    return "property";
  }
  const exact = SUPPORTED_RULE_ELEMENT_KINDS.find(x => x.toLowerCase() === low);
  return exact || k;
}

function _inferRuleParent(kind, name, record, sourceObj, profile, session) {
  if (sourceObj?.parent && (sourceObj.parent.name || sourceObj.parent.kind)) {
    return sourceObj.parent;
  }
  const nk = _normRuleKey(name);
  const featList = Array.isArray(session?.feats) ? session.feats : (Array.isArray(profile?.selectedFeats) ? profile.selectedFeats : []);
  const findGrantingFeat = (matchKinds) => {
    for (const f of featList) {
      const fName = typeof f === "string" ? f : f?.name;
      const fRule = typeof featRule === "function" ? featRule(fName) : null;
      if (!fRule) continue;
      const fck = featChoiceKind(fRule);
      const fExtra = fRule?.extraChoiceSpec?.kind || "";
      if (!matchKinds.includes(fck) && !matchKinds.includes(fExtra)) continue;
      const picks = [
        ...(typeof f === "object" && f?.choice ? [f.choice] : []),
        ...(typeof f === "object" && Array.isArray(f?.multiChoice) ? f.multiChoice : [])
      ].filter(Boolean);
      const recGroup = record?.group ? _normRuleKey(record.group) : "";
      const recCls = record?.className ? _normRuleKey(record.className) : "";
      if (picks.some(p => {
        const np = _normRuleKey(p);
        return np === nk || (recGroup && np === recGroup) || (recCls && np === recCls);
      })) {
        return { kind: "feat", name: fRule.name };
      }
    }
    return null;
  };

  if (kind === "weaponFocus") return findGrantingFeat(["weaponFocus"]);
  if (kind === "weaponSupremacy") return findGrantingFeat(["weaponSupremacy"]);
  if (kind === "classImprovement") {
    const f = findGrantingFeat(["classImprovement"]);
    if (f) return f;
    if (record?.className) return { kind: "class", name: record.className };
    return null;
  }
  if (kind === "multiclassImprovement") {
    const f = findGrantingFeat(["multiclassImprovements"]);
    if (f) return f;
    return null;
  }
  if (kind === "splashclassImprovement") {
    const f = findGrantingFeat(["class"]);
    if (f) return f;
    return null;
  }
  if (kind === "fightingStyle" || kind === "fightingMastery" || kind === "lightsaberForm" || kind === "maneuver") {
    const f = findGrantingFeat([kind]);
    if (f) return f;
    if (!profile && !session) return null;
    let isOwned = false;
    if (kind === "maneuver") {
      const ownedMans = Array.isArray(session?.maneuvers) ? session.maneuvers : [];
      isOwned = ownedMans.some(m => _normRuleKey(typeof m === "string" ? m : m?.name) === nk);
    } else if (profile) {
      const owned = ownedCombatOptions(profile, session || {});
      const arr = kind === "fightingStyle"
        ? (owned?.styles || [])
        : (kind === "fightingMastery" ? (owned?.masteries || []) : (owned?.forms || []));
      isOwned = arr.some(x => _normRuleKey(typeof x === "string" ? x : x?.name) === nk);
    } else {
      const list = kind === "fightingStyle"
        ? session?.fightingStyles
        : (kind === "fightingMastery" ? session?.fightingMasteries : session?.lightsaberForms);
      isOwned = Array.isArray(list) && list.some(x => _normRuleKey(typeof x === "string" ? x : x?.name) === nk);
    }
    if (!isOwned) return null;
    if (session?.approach && profile?.className && kind === "lightsaberForm") {
      return { kind: "archetype", name: session.approach, className: profile.className };
    }
    if (profile?.className) return { kind: "class", name: profile.className };
    return null;
  }
  if (kind === "speciesTrait") {
    const spName = record?.speciesName || sourceObj?.speciesName || sourceObj?.species || profile?.species || "";
    return spName ? { kind: "species", name: spName } : null;
  }
  if (kind === "classFeature") {
    const clsName = record?.className || sourceObj?.className || profile?.className || "";
    return clsName ? { kind: "class", name: clsName } : null;
  }
  if (kind === "classOption") {
    const clsName = record?.className || sourceObj?.className || profile?.className || "";
    return clsName ? { kind: "class", name: clsName } : null;
  }
  if (kind === "archetype") {
    const clsName = record?.className || sourceObj?.className || profile?.className || "";
    return clsName ? { kind: "class", name: clsName } : null;
  }
  if (kind === "archetypeFeature") {
    const archName = record?.archetypeName || sourceObj?.archetypeName || sourceObj?.archetype || session?.approach || profile?.approach || "";
    const clsName = record?.className || sourceObj?.className || profile?.className || "";
    return archName ? { kind: "archetype", name: archName, className: clsName } : null;
  }
  if (kind === "weaponProperty" || kind === "armorProperty" || kind === "focusProperty") {
    if (sourceObj?.itemName) return { kind: "equipment", name: sourceObj.itemName, itemId: sourceObj.itemId || "" };
    return null;
  }
  if (kind === "statblock") {
    const sec = String(sourceObj?.section || "").trim();
    const sbName = String(sourceObj?.statblockName || profile?.statblock?.name || "").trim();
    const sbId = String(sourceObj?.statblockId || profile?.statblock?.id || "").trim();
    if (sec && sec !== "statblock" && sbName && _normRuleKey(sbName) !== nk) {
      return { kind: "statblock", name: sbName, statblockId: sbId, section: "statblock" };
    }
    return null;
  }
  if (kind === "power") {
    if (profile) {
      const gpRes = resolveGrantedPowers(profile, session);
      const gpList = Array.isArray(gpRes) ? gpRes : (Array.isArray(gpRes?.list) ? gpRes.list : (Array.isArray(gpRes?.powers) ? gpRes.powers : []));
      const gp = gpList.find(g => _normRuleKey(g.power || g.name) === nk);
      if (gp?.source && (gp.source.name || gp.source.kind)) return gp.source;
    }
    if (profile) {
      const ie = resolveInnateActiveEffects(profile, session).find(g => _normRuleKey(g.power) === nk);
      if (ie?.source && (ie.source.name || ie.source.kind)) return ie.source;
    }
    return null;
  }
  return null;
}

function buildProvenanceChain(source, profile = null, session = null) {
  const chain = [];
  if (!source) return chain;
  const seen = new Set();
  const rootKey = _canonicalRuleKind(source.kind, source) + ":" + _normRuleKey(source.name);
  seen.add(rootKey);

  let cur = source;
  for (let depth = 0; depth < 6; depth++) {
    const res = resolveRuleElement(cur, profile, session, { skipChain: true });
    const nextParent = cur?.parent || res?.parent || null;
    if (!nextParent || !nextParent.name) break;
    const nextKind = _canonicalRuleKind(nextParent.kind, nextParent);
    const nextKey = nextKind + ":" + _normRuleKey(nextParent.name);
    if (seen.has(nextKey)) break;
    seen.add(nextKey);
    const parentResolved = resolveRuleElement(nextParent, profile, session, { skipChain: true });
    if (!parentResolved) break;
    chain.push({
      label: parentResolved.name,
      source: { ...nextParent, kind: parentResolved.kind, name: parentResolved.name }
    });
    cur = { ...nextParent, kind: parentResolved.kind, name: parentResolved.name };
  }
  return chain;
}

function _resolveDocumentActor(explicitProfile = undefined, explicitSession = undefined) {
  const surfaceActor = typeof resolvePlaySurfaceActor === "function"
    ? resolvePlaySurfaceActor(explicitProfile ?? null, explicitSession ?? null)
    : null;
  const profile = explicitProfile !== undefined && explicitProfile !== null
    ? explicitProfile
    : (surfaceActor?.profile ?? (typeof app !== "undefined" ? app?.character?.profile : null));
  const session = explicitSession !== undefined && explicitSession !== null
    ? explicitSession
    : (surfaceActor?.session ?? (typeof app !== "undefined" ? app?.character?.session : null));
  return { profile, session };
}

const SW5E_DOUBLE_ROLL_TRIGGERS_SOURCEBOOK_ID = "phb:7:using-ability-scores:double-roll-triggers";

function resolveRelatedCoreRules(record) {
  if (!record || typeof record !== "object") return [];
  const out = [];
  const seen = new Set();
  const pushRef = (ref) => {
    if (!ref || typeof ref !== "object") return;
    const id = String(ref.id || ref.sourcebookId || "").trim();
    const name = String(ref.name || ref.label || "").trim();
    const key = id || _normRuleKey(name);
    if (!key || seen.has(key)) return;
    seen.add(key);
    out.push({
      label: String(ref.label || name || id).trim(),
      source: { kind: "sourcebook", ...(id ? { id } : {}), ...(name ? { name } : {}) }
    });
  };
  const effs = Array.isArray(record.effects) ? record.effects : [];
  if (effs.some(e => e && e.type === "doubleRollTrigger")) {
    pushRef({
      id: SW5E_DOUBLE_ROLL_TRIGGERS_SOURCEBOOK_ID,
      name: "Double-Roll Triggers",
      label: "Double-Roll Triggers"
    });
  }
  if (Array.isArray(record.coreRuleRefs)) {
    for (const ref of record.coreRuleRefs) pushRef(ref);
  }
  return out;
}

function dedupeFeatSubPicks(selection) {
  const norm = v => String(v || "").trim().toLowerCase();
  const powersChoice = [];
  const powerKeys = new Set();
  if (Array.isArray(selection?.powersChoice)) {
    for (const raw of selection.powersChoice) {
      const s = String(raw || "").trim();
      const k = norm(s);
      if (!k || powerKeys.has(k)) continue;
      powerKeys.add(k);
      powersChoice.push(s);
    }
  }
  const multiList = Array.isArray(selection?.multiChoice)
    ? selection.multiChoice.map(v => String(v || "").trim()).filter(Boolean)
    : [];
  const multiKeys = new Set(multiList.map(norm));
  const selectionList = [];
  const selKeys = new Set(powerKeys);
  const rawChoice = String(selection?.choice || "").trim();
  if (rawChoice) {
    const choiceParts = rawChoice.includes(",")
      ? rawChoice.split(",").map(s => s.trim()).filter(Boolean)
      : [rawChoice];
    const shouldSplit = choiceParts.length > 1 && choiceParts.some(p => {
      const pk = norm(p);
      return selKeys.has(pk) || multiKeys.has(pk);
    });
    const candidates = shouldSplit ? choiceParts : [rawChoice];
    for (const item of candidates) {
      const k = norm(item);
      if (!k || selKeys.has(k)) continue;
      selKeys.add(k);
      selectionList.push(item);
    }
  }
  for (const item of multiList) {
    const k = norm(item);
    if (!k || selKeys.has(k)) continue;
    selKeys.add(k);
    selectionList.push(item);
  }
  return { selectionList, powersChoice, allPicks: [...selectionList, ...powersChoice] };
}
function formatSelectionProvenanceLabel(raw) {
  if (raw === null || raw === undefined) return "";
  const cleaned = String(raw).trim().replace(/\s+/g, " ");
  if (!cleaned) return "";
  const key = cleaned.toLowerCase();
  const map = {
    background: "Background",
    asi: "Ability Score Improvement",
    species: "Species",
    class: "Class",
    archetype: "Archetype",
    custom: "Custom",
    bonus: "Bonus",
    feat: "Feat",
    grant: "Grant",
    advancement: "Advancement",
    levelup: "Level Up",
    "level-up": "Level Up",
    level_up: "Level Up",
    character: "Character",
    manual: "Manual",
    override: "Override",
    creator: "Character Creator",
    import: "Import",
    catalog: "Catalog"
  };
  if (Object.prototype.hasOwnProperty.call(map, key)) return map[key];
  if (/^[a-z]+$/.test(cleaned)) return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  return cleaned;
}
function resolveRuleElement(source, profile = null, session = null, opts = {}) {
  if (!source) return null;
  const srcObj = typeof source === "string" ? { name: source } : source;
  const rawId = String(srcObj.id || srcObj.sourcebookId || "").trim();
  const rawName = String(srcObj.name || "").trim();
  if (!rawName && !rawId) return null;
  const nk = _normRuleKey(rawName);
  const rawKind = _canonicalRuleKind(srcObj.kind, srcObj);

  const finalize = (kind, name, facts, rulesText, record, extra = {}) => {
    const parent = _inferRuleParent(kind, name, record, srcObj, profile, session);
    const relatedCoreRules = kind === "sourcebook" ? [] : resolveRelatedCoreRules(record);
    const out = {
      kind,
      name,
      facts: (facts || []).filter(f => Array.isArray(f) && f[0] && f[1] !== null && f[1] !== undefined && f[1] !== false && f[1] !== ""),
      rulesText: String(rulesText || ""),
      record: record || null,
      parent,
      relatedCoreRules,
      navKey: kind + ":" + _normRuleKey(name),
      ...extra
    };
    if (!opts.skipChain) {
      out.provenanceChain = buildProvenanceChain({ ...srcObj, kind, name, ...(parent ? { parent } : {}) }, profile, session);
    }
    return out;
  };

  const tryKind = (k) => {
    switch (k) {
      case "feat": {
        const rec = typeof featRule === "function" ? featRule(rawName) : (typeof SW5E_FEATS !== "undefined" ? SW5E_FEATS.find(f => _normRuleKey(f.name) === nk) : null);
        if (!rec) return null;
        const sel = (session?.feats || []).find(f => _normRuleKey(typeof f === "string" ? f : f?.name) === _normRuleKey(rec.name)) || null;
        const facts = [
          ["Kind", "Feat"],
          ["Category", typeof categoryOf === "function" ? categoryOf("feat", rec) : (rec.category || "")],
          ["Selected via", formatSelectionProvenanceLabel(sel?.source)],
          ["Ability choice", sel?.abilityChoice || ""],
          ["Prerequisite", rec.prerequisite || ""],
          ["Source", _fmtSrcBook(rec.source)]
        ];
        const { selectionList, powersChoice } = dedupeFeatSubPicks(sel);
        return finalize("feat", rec.name, facts, sel?.rules || rec.rules || rec.text || rec.description || "", rec, { selectionList, powersChoice });
      }
      case "class": {
        const rec = typeof classRecord === "function" ? classRecord(rawName) : (typeof SW5E_CLASSES !== "undefined" ? SW5E_CLASSES.find(c => _normRuleKey(c.name) === nk) : null);
        if (!rec) return null;
        const casterLabel = (() => {
          const ct = String(rec.casterType || "").trim();
          if (!ct || /^none$/i.test(ct)) return "";
          const ratio = Number(rec.casterRatio) || 0;
          const tier = ratio >= 0.99 ? "Full" : (ratio >= 0.6 ? "Two-Thirds" : (ratio >= 0.45 ? "Half" : (ratio > 0 ? "Third" : "")));
          return ct + "casting" + (tier ? " (" + tier + ")" : "");
        })();
        const rawTools = Array.isArray(rec.toolProficienciesList)
          ? rec.toolProficienciesList
          : (Array.isArray(rec.toolProficiencies) ? rec.toolProficiencies : (rec.toolProficiencies ? [rec.toolProficiencies] : []));
        const toolsLabel = rawTools.map(t => String(t || "").trim()).filter(t => t && !/^none$/i.test(t)).join(", ");
        const facts = [
          ["Kind", "Class"],
          ["Hit Die", rec.hitDie ? "d" + rec.hitDie : (rec.hitDiceDieType ? "d" + rec.hitDiceDieType : "")],
          ["Casting", casterLabel],
          ["Saving Throws", Array.isArray(rec.savingThrows) ? rec.savingThrows.join(", ") : ""],
          ["Armor Proficiencies", Array.isArray(rec.armorProficiencies) ? rec.armorProficiencies.join(", ") : ""],
          ["Weapon Proficiencies", Array.isArray(rec.weaponProficiencies) ? rec.weaponProficiencies.join(", ") : ""],
          ["Tool Proficiencies", toolsLabel],
          ["Skills", rec.skillChoices || ""],
          ["Archetypes", rec.archetypeFlavorName || ""],
          ["Source", _fmtSrcBook(rec.source || "Player's Handbook")]
        ];
        const featEntries = classFeaturesForClass(rec.name, 20).filter(fe => fe && fe.name && String(fe.text || "").trim());
        let body = featEntries.map(fe => "### " + fe.name + (fe.level ? " (Level " + fe.level + ")" : "") + "\n" + fe.text).join("\n\n");
        if (!body) {
          if (typeof rec.rules === "string" && rec.rules.trim()) {
            body = rec.rules.trim();
          } else if (rec.rules && typeof rec.rules === "object" && !Array.isArray(rec.rules)) {
            body = Object.entries(rec.rules).map(([fn, ft]) => "### " + fn + "\n" + (ft || "")).join("\n\n");
          } else if (rec.features && typeof rec.features === "object" && !Array.isArray(rec.features)) {
            body = Object.entries(rec.features).map(([fn, ft]) => "### " + fn + "\n" + (ft || "")).join("\n\n");
          } else {
            body = rec.summary || "";
          }
        }
        return finalize("class", rec.name, facts, body, rec, { artwork: resolveClassArtwork(rec.name) });
      }
      case "classFeature": {
        const clsName = srcObj.className || profile?.className || "";
        const txt = (clsName) ? classRule(clsName, rawName) : "";
        let foundCls = clsName;
        let foundTxt = txt;
        let foundName = rawName;
        if (!foundTxt && typeof SW5E_CLASSES !== "undefined") {
          for (const cls of SW5E_CLASSES) {
            const hitTxt = classRule(cls.name, rawName);
            if (hitTxt) {
              foundCls = cls.name;
              foundTxt = hitTxt;
              break;
            }
          }
        }
        if (!foundTxt) return null;
        let featLvl = "";
        if (foundCls) {
          const cLvl = (profile && typeof classLevelOf === "function" && classLevelOf(profile, foundCls)) || 20;
          const hit = classFeaturesWithLevels({ ...(profile || {}), className: foundCls, level: cLvl }).find(fe => _normRuleKey(fe.name) === _normRuleKey(foundName));
          if (hit?.level) featLvl = "Level " + hit.level;
        }
        const clsRec = typeof classRecord === "function" ? classRecord(foundCls) : null;
        const facts = [
          ["Kind", "Class Feature"],
          ["Class", foundCls],
          ["Level", featLvl],
          ["Source", _fmtSrcBook(clsRec?.source)]
        ];
        return finalize("classFeature", foundName, facts, foundTxt, { name: foundName, className: foundCls });
      }
      case "archetype": {
        const rec = typeof archetypeRecord === "function"
          ? archetypeRecord(rawName, srcObj.className || profile?.className || "")
          : (typeof SW5E_ARCHETYPES !== "undefined" ? SW5E_ARCHETYPES.find(a => _normRuleKey(a.name) === nk) : null);
        if (!rec) return null;
        const facts = [
          ["Kind", "Archetype"],
          ["Class", rec.className || ""],
          ["Source", _fmtSrcBook(rec.source)]
        ];
        const body = typeof rec.rules === "string"
          ? rec.rules
          : (rec.rules && typeof rec.rules === "object" && !Array.isArray(rec.rules)
            ? Object.entries(rec.rules).map(([fn, ft]) => "### " + fn + "\n" + ft).join("\n\n")
            : "");
        return finalize("archetype", rec.name, facts, body, rec, { artwork: resolveArchetypeArtwork(rec.name, rec.className) });
      }
      case "archetypeFeature": {
        const explicitArch = srcObj.archetypeName || srcObj.archetype || "";
        const archName = explicitArch || session?.approach || profile?.approach || "";
        const clsName = srcObj.className || profile?.className || "";
        let foundTxt = (archName)
          ? archetypeFeatureRule(archName, clsName, rawName)
          : ((profile && !explicitArch) ? approachRule(profile, session || { approach: archName }, rawName) : "");
        let foundName = rawName;
        let foundArch = archName;
        let foundCls = clsName;
        if (!foundTxt && typeof SW5E_ARCHETYPES !== "undefined") {
          const searchPool = (pool) => {
            for (const a of pool) {
              const hitTxt = archetypeFeatureRule(a.name, a.className || "", rawName);
              if (hitTxt) {
                foundArch = a.name;
                foundCls = a.className || foundCls;
                foundName = (Array.isArray(a.features) ? a.features.find(fn => _normRuleKey(fn) === nk) : "") || rawName;
                foundTxt = hitTxt;
                return true;
              }
              const aMap = (a.rules && typeof a.rules === "object" && !Array.isArray(a.rules)) ? a.rules : {};
              const matchKey = Object.keys(aMap).find(fk => _normRuleKey(fk) === nk);
              if (matchKey) {
                foundArch = a.name;
                foundCls = a.className || foundCls;
                foundName = matchKey;
                foundTxt = aMap[matchKey];
                return true;
              }
            }
            return false;
          };
          const preferred = archName ? SW5E_ARCHETYPES.filter(a => _normRuleKey(a.name) === _normRuleKey(archName)) : [];
          if (!preferred.length || !searchPool(preferred)) {
            searchPool(SW5E_ARCHETYPES);
          }
        }
        if (!foundTxt) return null;
        const archRec = typeof archetypeRecord === "function" && foundArch ? archetypeRecord(foundArch, foundCls) : null;
        const facts = [
          ["Kind", "Archetype Feature"],
          ["Archetype", foundArch],
          ["Class", foundCls],
          ["Source", _fmtSrcBook(archRec?.source)]
        ];
        return finalize("archetypeFeature", foundName, facts, foundTxt, { name: foundName, archetypeName: foundArch, className: foundCls });
      }
      case "classOption": {
        const rec = typeof classOptionRule === "function"
          ? classOptionRule(rawName)
          : (typeof SW5E_CLASS_OPTIONS !== "undefined" ? SW5E_CLASS_OPTIONS.find(o => _normRuleKey(o.name) === nk) : null);
        if (!rec) return null;
        const facts = [
          ["Kind", rec.poolName || rec.category || "Customization"],
          ["Prerequisite", rec.prerequisite || ""],
          ["Source", _fmtSrcBook(rec.source)]
        ];
        return finalize("classOption", rec.name, facts, rec.description || "", rec);
      }
      case "classImprovement": {
        if (typeof SW5E_CLASS_IMPROVEMENTS === "undefined") return null;
        const rec = SW5E_CLASS_IMPROVEMENTS.find(x =>
          _normRuleKey(x.label) === nk ||
          _normRuleKey(x.className) === nk ||
          _normRuleKey((x.className || "") + " improvement") === nk
        );
        if (!rec) return null;
        const facts = [
          ["Kind", "Class Improvement"],
          ["Prerequisite", rec.prerequisite || ""],
          ["Source", _fmtSrcBook(rec.source || "Expanded Content")]
        ];
        return finalize("classImprovement", rec.label || (rec.className + " Improvement"), facts, rec.description || "", rec);
      }
      case "multiclassImprovement": {
        if (typeof SW5E_MULTICLASS_IMPROVEMENTS === "undefined") return null;
        const bare = nk.replace(/\s*multiclass improvement\s*$/i, "").trim();
        const rec = SW5E_MULTICLASS_IMPROVEMENTS.find(x =>
          _normRuleKey(x.name) === nk ||
          _normRuleKey(x.className) === nk ||
          _normRuleKey(x.className) === bare ||
          _normRuleKey((x.className || "") + " multiclass improvement") === nk
        );
        if (!rec) return null;
        const facts = [
          ["Kind", "Multiclass Improvement"],
          ["Class", rec.className || ""],
          ["Prerequisite", rec.prerequisite || ""],
          ["Source", _fmtSrcBook(rec.source || "Expanded Content")]
        ];
        return finalize("multiclassImprovement", (rec.className || rec.name) + " Multiclass Improvement", facts, rec.description || "", rec);
      }
      case "splashclassImprovement": {
        if (typeof SW5E_SPLASHCLASS_IMPROVEMENTS === "undefined") return null;
        const bare = nk.replace(/\s*splashclass improvement\s*$/i, "").trim();
        const rec = SW5E_SPLASHCLASS_IMPROVEMENTS.find(x =>
          _normRuleKey(x.name) === nk ||
          _normRuleKey(x.className) === nk ||
          _normRuleKey(x.className) === bare ||
          _normRuleKey((x.className || "") + " splashclass improvement") === nk
        );
        if (!rec) return null;
        const facts = [
          ["Kind", "Splashclass Improvement"],
          ["Class", rec.className || ""],
          ["Prerequisite", rec.prerequisite || ""],
          ["Source", _fmtSrcBook(rec.source || "Expanded Content")]
        ];
        return finalize("splashclassImprovement", (rec.className || rec.name) + " Splashclass Improvement", facts, rec.description || "", rec);
      }
      case "fightingStyle": {
        const rec = fightingStyleRule(rawName);
        if (!rec) return null;
        return finalize("fightingStyle", rec.name, [
          ["Kind", "Fighting Style"],
          ["Prerequisite", rec.prerequisite || ""],
          ["Source", _fmtSrcBook(rec.source)]
        ], rec.description || "", rec);
      }
      case "fightingMastery": {
        const rec = fightingMasteryRule(rawName);
        if (!rec) return null;
        return finalize("fightingMastery", rec.name, [
          ["Kind", "Fighting Mastery"],
          ["Prerequisite", rec.prerequisite || ""],
          ["Source", _fmtSrcBook(rec.source)]
        ], rec.description || "", rec);
      }
      case "lightsaberForm": {
        const rec = lightsaberFormRule(rawName);
        if (!rec) return null;
        return finalize("lightsaberForm", rec.name, [
          ["Kind", "Lightsaber Form"],
          ["Prerequisite", rec.prerequisite || ""],
          ["Source", _fmtSrcBook(rec.source)]
        ], rec.description || "", rec);
      }
      case "maneuver": {
        const rec = maneuverRule(rawName);
        if (!rec) return null;
        const facts = [
          ["Kind", "Maneuver"],
          ["Category", rec.type || ""],
          ["Timing", rec.mechanics?.timing && typeof formatTimingLabel === "function" ? formatTimingLabel(rec.mechanics.timing) : (rec.mechanics?.timing || "")]
        ];
        if (rec.mechanics?.save && profile) {
          const sup = superiorityStats(profile, session || {});
          const hasSup = Boolean(
            (sup && (sup.qty > 0 || sup.knownCap > 0 || sup.freeD4Max > 0 || sup.splashFighterD4Max > 0)) ||
            (Array.isArray(session?.maneuvers) && session.maneuvers.length > 0)
          );
          if (hasSup) {
            const fullAb = { STR: "Strength", DEX: "Dexterity", CON: "Constitution", INT: "Intelligence", WIS: "Wisdom", CHA: "Charisma" };
            const versatileList = generalManeuverOverrides(profile, session || {});
            const effType = versatileList.some(v => _normRuleKey(v) === _normRuleKey(rec.name)) ? "General" : (rec.type || "General");
            facts.push(["Save DC", "DC " + sup.dcFor(effType) + " " + (fullAb[rec.mechanics.save] || rec.mechanics.save) + (sup.manualManeuverDC ? " *" : "")]);
          }
        }
        if (rec.prerequisite) facts.push(["Prerequisite", rec.prerequisite]);
        if (rec.source) facts.push(["Source", _fmtSrcBook(rec.source)]);
        return finalize("maneuver", rec.name, facts, rec.description || "", rec);
      }
      case "weaponFocus": {
        const rec = weaponFocusRule(rawName, { allowBare: true });
        if (!rec) return null;
        return finalize("weaponFocus", rec.name, [
          ["Kind", "Weapon Focus"],
          ["Weapon Group", rec.group || "—"],
          ["Source", _fmtSrcBook(rec.source)]
        ], rec.description || "", rec);
      }
      case "weaponSupremacy": {
        const rec = weaponSupremacyRule(rawName, { allowBare: true });
        if (!rec) return null;
        return finalize("weaponSupremacy", rec.name, [
          ["Kind", "Weapon Supremacy"],
          ["Weapon Group", rec.group || "—"],
          ["Source", _fmtSrcBook(rec.source)]
        ], rec.description || "", rec);
      }
      case "weaponProperty": {
        const pName = parsePropertySpec(rawName).name;
        const pnk = _normRuleKey(pName);
        const rec = typeof SW5E_WEAPON_PROPERTIES !== "undefined" ? SW5E_WEAPON_PROPERTIES.find(x => _normRuleKey(x.name) === pnk) : null;
        if (!rec) return null;
        const strOvInfo = _resolveStrengthPropertyOverride(rec, srcObj.strengthReqOverride);
        return finalize("weaponProperty", rec.name, [
          ["Kind", "Weapon Property"],
          ["Property", strOvInfo ? strOvInfo.effectiveLabel : (srcObj.rawProperty && _normRuleKey(srcObj.rawProperty) !== pnk ? srcObj.rawProperty : "")],
          ["Effective requirement", strOvInfo ? strOvInfo.mathLine : ""],
          ["Active modifiers", strOvInfo ? strOvInfo.sourcesText : ""]
        ], rec.description || "", rec);
      }
      case "armorProperty": {
        const pName = parsePropertySpec(rawName).name;
        const pnk = _normRuleKey(pName);
        const rec = typeof SW5E_ARMOR_PROPERTIES !== "undefined" ? SW5E_ARMOR_PROPERTIES.find(x => _normRuleKey(x.name) === pnk) : null;
        if (!rec) return null;
        return finalize("armorProperty", rec.name, [
          ["Kind", rec.appliesTo === "shield" ? "Shield Property" : "Armor Property"],
          ["Property", srcObj.rawProperty && _normRuleKey(srcObj.rawProperty) !== pnk ? srcObj.rawProperty : ""]
        ], rec.description || "", rec);
      }
      case "focusProperty": {
        const pName = parsePropertySpec(rawName).name;
        const pnk = _normRuleKey(pName);
        const rec = typeof SW5E_FOCUS_PROPERTIES !== "undefined" ? SW5E_FOCUS_PROPERTIES.find(x => _normRuleKey(x.name) === pnk) : null;
        if (!rec) return null;
        return finalize("focusProperty", rec.name, [
          ["Kind", "Casting Property"],
          ["Property", srcObj.rawProperty && _normRuleKey(srcObj.rawProperty) !== pnk ? srcObj.rawProperty : ""],
          ["Prerequisite", rec.prerequisite || ""],
          ["Source", _fmtSrcBook(rec.source)]
        ], rec.description || "", rec);
      }
      case "property": {
        return tryKind("weaponProperty") || tryKind("armorProperty") || tryKind("focusProperty");
      }
      case "power": {
        const rec = typeof powerRule === "function" ? powerRule(rawName) : (typeof SW5E_POWERS !== "undefined" ? SW5E_POWERS.find(p => _normRuleKey(p.name) === nk) : null);
        if (!rec) return null;
        const costTxt = rec.level
          ? ("Level " + rec.level + (" (" + powerPointCost(rec.level) + " points)"))
          : "At-will";
        const facts = [
          ["Kind", (rec.type || "") + " Power"],
          ["Alignment", rec.alignment || ""],
          ["Level", costTxt],
          ["Casting time", rec.castingPeriodText || ""],
          ["Range", rec.range || ""],
          ["Duration", (rec.concentration ? "Concentration, " : "") + (rec.duration || "")],
          ["Prerequisite", rec.prerequisite || ""],
          ["Source", rec.source ? _fmtSrcBook(rec.source) : ""],
          ["Sheet effects", summarizePowerEffects(rec.effects)]
        ];
        const body = (rec.description || "") + (rec.higherLevel ? "\n\nAt Higher Levels: " + rec.higherLevel : "");
        return finalize("power", rec.name, facts, body, rec);
      }
      case "species": {
        const rec = typeof speciesRecord === "function" ? speciesRecord(rawName) : (typeof SW5E_SPECIES !== "undefined" ? SW5E_SPECIES.find(s => _normRuleKey(s.name) === nk) : null);
        if (!rec) return null;
        const facts = [
          ["Kind", "Species"],
          ["Size", rec.size || ""],
          ["Speed", rec.speed ? rec.speed + " ft" : ""],
          ["Languages", rec.languagesText || (Array.isArray(rec.languages) ? rec.languages.join(", ") : (rec.language || ""))],
          ["Source", _fmtSrcBook(rec.source)]
        ];
        const body = (rec.traits || []).map(t => "### " + t.name + "\n" + (t.description || "")).join("\n\n");
        const spHeritage = (profile && _normRuleKey(profile.species) === _normRuleKey(rec.name))
          ? resolveSpeciesHeritageName(profile)
          : String(srcObj.heritageParent || "").trim();
        return finalize("species", rec.name, facts, body, rec, {
          artworkSpecies: rec.name,
          artworkHeritage: spHeritage,
          artwork: resolveSpeciesArtworkInfo(rec.name, spHeritage)
        });
      }
      case "speciesTrait": {
        const expSp = String(srcObj.speciesName || srcObj.species || (srcObj.parent?.kind === "species" ? srcObj.parent.name : "") || "").trim();
        let fSp = null, fTr = null;
        const trySp = sp => { const h = sp?.traits?.find(t => t && _normRuleKey(t.name) === nk); if (h) { fSp = sp; fTr = h; return true; } return false; };
        if (expSp && typeof speciesRecord === "function") trySp(speciesRecord(expSp));
        if (!fTr && profile?.species && typeof speciesRecord === "function") {
          trySp(speciesRecord(profile.species));
          if (!fTr) trySp(speciesRecord(resolveSpeciesHeritageName(profile)));
        }
        if (!fTr && typeof SW5E_SPECIES !== "undefined") for (const sp of SW5E_SPECIES) if (trySp(sp)) break;
        if (!fTr || !fSp) return null;
        return finalize("speciesTrait", fTr.name, [["Kind", "Species Trait"], ["Source", _fmtSrcBook(fSp.source)]], fTr.description || "", { ...fTr, speciesName: fSp.name });
      }
      case "companionTrait": {
        if (typeof SW5E_COMPANION_TRAITS === "undefined") return null;
        const wn = String(srcObj.nature || "").trim().toLowerCase();
        const rec = (wn && SW5E_COMPANION_TRAITS.find(t => t && _normRuleKey(t.name) === nk && String(t.nature || "").toLowerCase() === wn)) || SW5E_COMPANION_TRAITS.find(t => t && _normRuleKey(t.name) === nk);
        if (!rec) return null;
        return finalize("companionTrait", rec.name, [["Kind", "Companion Trait"], ["Nature", rec.nature ? rec.nature[0].toUpperCase() + rec.nature.slice(1) : ""], ["Category", rec.category || ""], ["Source", _fmtSrcBook(rec.source || "Expanded Content")]], rec.text || rec.description || rec.summary || "", rec);
      }
      case "background": {
        const rec = typeof backgroundRecord === "function" ? backgroundRecord(rawName) : (typeof SW5E_BACKGROUNDS !== "undefined" ? SW5E_BACKGROUNDS.find(b => _normRuleKey(b.name) === nk) : null);
        if (!rec) return null;
        const facts = [
          ["Kind", "Background"],
          ["Skills", Array.isArray(rec.skills) ? rec.skills.join(", ") : (rec.skillProficiencies || "")],
          ["Tools", Array.isArray(rec.tools) ? rec.tools.join(", ") : (rec.toolProficiencies || "")],
          ["Languages", rec.languages || ""],
          ["Feature", rec.featureName || ""],
          ["Starting Equipment", rec.equipment || ""],
          ["Feat Options", Array.isArray(rec.featOptions) && rec.featOptions.length ? rec.featOptions.join(", ") : ""],
          ["Source", _fmtSrcBook(rec.source)]
        ];
        const body = [rec.featureText || "", rec.description || ""].filter(Boolean).join("\n\n");
        return finalize("background", rec.name, facts, body, rec);
      }
      case "condition": {
        if (typeof SW5E_CONDITIONS === "undefined") return null;
        const matchKey = Object.keys(SW5E_CONDITIONS).find(ck => _normRuleKey(ck) === nk);
        if (!matchKey) return null;
        return finalize("condition", matchKey, [["Kind", "Condition"]], SW5E_CONDITIONS[matchKey], { name: matchKey });
      }
      case "equipment": {
        const equippedItem = (session?.equipped || []).find(eq =>
          (srcObj.itemId && eq.id === srcObj.itemId) || _normRuleKey(eq.name) === nk
        ) || null;
        const rec = equippedItem
          ? activeWeaponRule(equippedItem).rule
          : (typeof itemRule === "function" ? itemRule(rawName) : null);
        if (!rec && !equippedItem) return null;
        const itemName = equippedItem?.name || rec?.name || rawName;
        const displayClass = rec?.baseClassification || rec?.classification || "";
        const displayCost = rec?.baseCost ?? rec?.cost;
        const displayWeight = rec?.baseWeight ?? rec?.weight;
        const displaySource = rec?.baseSource || rec?.source;
        const displayTier = (rec?.armor && !/^(unknown|none)$/i.test(rec.armor)) ? rec.armor : "";
        const propCategory = rec?.armor === "Shield" ? "Shield" : (rec?.castingFocus ? "Focus" : (rec?.category || ""));
        const eqStats = equippedItem && profile && session && rec?.category === "Weapon" ? weaponStats(profile, equippedItem, Boolean(session.rage), session) : null;
        const eqPropOverrides = eqStats ? { ...eqStats.propertyOverrides, ...(eqStats.weaponProperties?.light ? { illumination: eqStats.weaponProperties.light } : {}) } : null;
        const eqStrReqOv = eqPropOverrides?.strengthReq || null;
        const rawSrcProps = (eqStats?.effectiveProperties?.length ? eqStats.effectiveProperties : rec?.properties) || [];
        const rawProps = (Array.isArray(rawSrcProps) ? rawSrcProps : []).filter(p => p && String(p).trim() && String(p).trim() !== "—");
        const resolvedProps = rawProps.map(raw => {
          const hit = resolveEquipmentPropertyKind(raw, propCategory, rec);
          const trimmed = String(raw).trim();
          const capLabel = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
          if (!hit) return { label: capLabel, kind: "", name: capLabel, rawProperty: capLabel, itemName, itemId: equippedItem?.id || "" };
          const strOvInfo = hit.kind === "weaponProperty" ? _resolveStrengthPropertyOverride(hit.record, eqStrReqOv) : null;
          const effLabel = strOvInfo ? strOvInfo.effectiveLabel : hit.displayLabel;
          return {
            label: effLabel,
            kind: hit.kind,
            name: hit.baseName,
            rawProperty: effLabel,
            ...(strOvInfo ? { strengthReqOverride: eqStrReqOv } : {}),
            itemName,
            itemId: equippedItem?.id || ""
          };
        });
        const propFactVal = resolvedProps.length
          ? (typeof document !== "undefined"
              ? renderEquipmentPropertyLinks(rawProps, { category: propCategory, rec, itemName, itemId: equippedItem?.id || "", propertyOverrides: eqPropOverrides, profile, session, push: true })
              : resolvedProps.map(p => p.label).join(", "))
          : "";
        const facts = [
          ["Kind", "Equipment"],
          ["Category", rec?.category && typeof formatCategory === "function" ? formatCategory(rec.category) : (rec?.category || "")],
          ["Classification", (displayClass && typeof cleanClassification === "function" ? cleanClassification(displayClass) : displayClass) || displayTier],
          ["Damage", rec?.dice && rec.die ? rec.dice + "d" + rec.die + " " + (rec.damage || "").toLowerCase() : ""],
          ["Armor Class", rec?.ac || ""],
          ["Properties", propFactVal],
          ["Cost", displayCost && typeof currency === "function" ? currency(displayCost) : ""],
          ["Weight", Number(displayWeight) > 0 ? displayWeight + " lb" : ""],
          ["Source", _fmtSrcBook(displaySource)]
        ];
        return finalize("equipment", itemName, facts, rec?.description || "", rec, { equippedItem, properties: resolvedProps });
      }
      case "statblock": {
        let sb = (profile?.isStatblock && profile?.statblock) ? profile.statblock : null;
        const wantId = String(srcObj.statblockId || "").trim();
        const wantSbName = String(srcObj.statblockName || "").trim();
        if (!sb && typeof SW5E_STATBLOCKS !== "undefined" && Array.isArray(SW5E_STATBLOCKS)) {
          sb = (wantId && SW5E_STATBLOCKS.find(s => s && s.id === wantId))
            || (wantSbName && SW5E_STATBLOCKS.find(s => s && _normRuleKey(s.name) === _normRuleKey(wantSbName)))
            || SW5E_STATBLOCKS.find(s => s && _normRuleKey(s.name) === nk)
            || null;
        } else if (sb && wantId && sb.id && sb.id !== wantId && typeof SW5E_STATBLOCKS !== "undefined" && Array.isArray(SW5E_STATBLOCKS)) {
          const byId = SW5E_STATBLOCKS.find(s => s && s.id === wantId);
          if (byId) sb = byId;
        }
        if (!sb) return null;
        const sec = String(srcObj.section || "").trim();
        const isWholeSb = sec === "statblock" || (_normRuleKey(sb.name) === nk && (!sec || sec === "statblock"));
        if (isWholeSb) {
          const typeLine = [
            sb.size,
            (sb.creatureType || "") + (sb.subtype ? " (" + sb.subtype + ")" : ""),
            sb.alignment
          ].filter(Boolean).join(" · ");
          const condImmNode = (Array.isArray(sb.conditionImmunities) && sb.conditionImmunities.length)
            ? renderSourceLinks(sb.conditionImmunities.map(ci => {
                const cap = String(ci || "").trim();
                const titled = cap ? cap.charAt(0).toUpperCase() + cap.slice(1) : "";
                return { label: cap, source: { kind: "condition", name: titled || cap } };
              }), { profile, session, push: true })
            : "";
          const facts = [
            ["Challenge", sb.cr !== undefined ? ("CR " + sb.cr + " (" + (sb.xp || 0).toLocaleString() + " XP)") : ""],
            ["Proficiency Bonus", "+" + (sb.proficiencyBonus || profile?.proficiency || 2)],
            ["Creature", typeLine],
            ["Armor Class", sb.ac?.value ? (sb.ac.value + (sb.ac.source ? " (" + sb.ac.source + ")" : "")) : ""],
            ["Hit Points", sb.hp?.average ? (sb.hp.average + (sb.hp.formula ? " (" + sb.hp.formula + ")" : "")) : ""],
            ["Speed", sb.speed?.raw || "30 ft."],
            ["Senses", sb.senses?.raw || "—"],
            ["Languages", (Array.isArray(sb.languages) && sb.languages.length) ? sb.languages.join(", ") : "—"],
            ["Condition Immunities", condImmNode],
            ["Encounter Form", [sb.encounterForm, sb.functionalFamily, sb.subFamily].filter(Boolean).join(" › ")],
            ["Source", _fmtSrcBook(sb.source || "Homebrew")]
          ];
          return finalize("statblock", sb.name || rawName, facts, sb.notes || "", sb, {
            readOnly: true,
            artwork: resolveStatblockArtwork(sb),
            afterRender: body => renderStatblockTraitsList(body, sb, profile, session)
          });
        }
        const buckets = [
          ["Trait", sb.traits || []],
          ["Action", sb.actions || []],
          ["Bonus Action", sb.bonusActions || []],
          ["Reaction", sb.reactions || []],
          ["Legendary Action", sb.legendary?.actions || []],
          ["Lair Action", sb.lair?.actions || []]
        ];
        for (const comp of (sb.components || [])) {
          if (comp?.traits?.length) buckets.push([comp.name + " Trait", comp.traits]);
          if (comp?.actions?.length) buckets.push([comp.name + " Action", comp.actions]);
        }
        let matched = null;
        let matchedCat = "Feature";
        for (const [cat, list] of buckets) {
          const hit = (list || []).find(it => it && _normRuleKey(it.name) === nk);
          if (hit) { matched = hit; matchedCat = cat; break; }
        }
        if (!matched) return null;
        const facts = [["Type", matchedCat]];
        if (matched.rechargeMin) facts.push(["Recharge", "Roll d6 at start of turn; recharges on " + matched.rechargeMin + "–6"]);
        else if (matched.cadence && matched.cadence !== "unlimited") {
          const cl = formatCadenceLabel(matched.cadence, matched.rechargeMin);
          if (cl) facts.push(["Cadence", cl]);
        }
        const cleanText = String(matched.text || "").replace(/\*+/g, "").trim();
        return finalize("statblock", matched.name || rawName, facts, cleanText, matched, { readOnly: true });
      }
      case "sourcebook": {
        if (typeof SW5E_SOURCEBOOK_SECTIONS === "undefined" || !Array.isArray(SW5E_SOURCEBOOK_SECTIONS)) return null;
        const sec = (rawId && SW5E_SOURCEBOOK_SECTIONS.find(s => s && s.id === rawId))
          || (nk && SW5E_SOURCEBOOK_SECTIONS.find(s => s && _normRuleKey(s.title) === nk))
          || null;
        if (!sec) return null;
        const facts = [
          ["Sourcebook", sec.source || ""],
          ["Chapter", sec.chapterLabel || sec.chapterName || ""]
        ];
        return finalize("sourcebook", sec.title || rawName || sec.id, facts, sec.text || sec.summary || "", sec, {
          id: sec.id,
          sourcebookId: sec.id,
          navKey: "sourcebook:" + sec.id,
          readOnly: true
        });
      }
      default:
        return null;
    }
  };

  if (rawKind === "sourcebook") {
    return tryKind("sourcebook");
  }
  if (rawKind && rawKind !== "action" && rawKind !== "custom") {
    const direct = tryKind(rawKind);
    if (direct) return direct;
  }

  const fallbackOrder = [
    "feat", "power", "weaponSupremacy", "weaponFocus",
    "classOption", "classImprovement", "multiclassImprovement", "splashclassImprovement",
    "fightingMastery", "fightingStyle", "lightsaberForm", "maneuver",
    "archetypeFeature", "classFeature", "archetype", "class",
    "species", "speciesTrait", "background", "condition", "equipment", "weaponProperty", "armorProperty", "focusProperty", "companionTrait"
  ];
  for (const k of fallbackOrder) {
    const hit = tryKind(k);
    if (hit) return hit;
  }
  return null;
}

function resolveEquipmentPropertyKind(rawProp, category = "", rec = null) {
  const raw = String(rawProp || "").trim();
  if (!raw || raw === "—") return null;
  const pName = parsePropertySpec(raw).name;
  const pnk = _normRuleKey(pName);
  if (!pnk) return null;
  const firstWord = pnk.split(/\s+/)[0];
  const isArmor = category === "Armor" || category === "Shield"
    || rec?.armor === "Shield" || rec?.category === "Armor" || rec?.category === "Shield";
  const isFocus = category === "Focus" || category === "DataRecordingAndStorage"
    || Boolean(rec?.castingFocus) || rec?.category === "Focus" || rec?.category === "DataRecordingAndStorage";
  const wpList = typeof SW5E_WEAPON_PROPERTIES !== "undefined" && Array.isArray(SW5E_WEAPON_PROPERTIES) ? SW5E_WEAPON_PROPERTIES : [];
  const apList = typeof SW5E_ARMOR_PROPERTIES !== "undefined" && Array.isArray(SW5E_ARMOR_PROPERTIES) ? SW5E_ARMOR_PROPERTIES : [];
  const fpList = typeof SW5E_FOCUS_PROPERTIES !== "undefined" && Array.isArray(SW5E_FOCUS_PROPERTIES) ? SW5E_FOCUS_PROPERTIES : [];
  const order = isFocus
    ? [["focusProperty", fpList], ["weaponProperty", wpList], ["armorProperty", apList]]
    : (isArmor
        ? [["armorProperty", apList], ["weaponProperty", wpList], ["focusProperty", fpList]]
        : [["weaponProperty", wpList], ["armorProperty", apList], ["focusProperty", fpList]]);
  for (const [kind, list] of order) {
    const hit = list.find(x => x && _normRuleKey(x.name) === pnk)
      || (firstWord && firstWord !== pnk ? list.find(x => x && _normRuleKey(x.name) === firstWord) : null);
    if (hit) {
      const displayLabel = raw.charAt(0).toUpperCase() + raw.slice(1);
      return { kind, record: hit, baseName: hit.name, displayLabel };
    }
  }
  return null;
}

function _normalizePropertyOverrides(raw, legacyIllum = null) {
  if (raw && typeof raw === "object") {
    if ("illumination" in raw || "strengthReq" in raw) return { illumination: raw.illumination || legacyIllum || null, strengthReq: raw.strengthReq || null };
    if ("bright" in raw || "dim" in raw || "suppress" in raw) return { illumination: raw, strengthReq: null };
  }
  return { illumination: legacyIllum || null, strengthReq: null };
}
function _resolveStrengthPropertyOverride(pRule, strOv) {
  if (!strOv || !(strOv.base > 0) || (!strOv.ignored && !(strOv.effective < strOv.base)) || pRule?.appliesTo) return null;
  if (!(pRule?.effects || []).some(e => e.type === "weaponRule" && e.kind === "abilityReq" && e.params?.ability === "Strength")) return null;
  const name = pRule?.name || "Strength", ignored = Boolean(strOv.ignored || strOv.effective <= 0);
  return {
    effectiveLabel: ignored ? `${name} (ignored)` : `${name} ${strOv.effective}`,
    mathLine: `Base ${name} ${strOv.base} \u2192 ${ignored ? "Ignored" : `Effective ${name} ${strOv.effective}`}`,
    sourcesText: (strOv.sources || []).filter(s => s?.label).map(s => s.detail ? `${s.label} (${s.detail})` : s.label).join(" \u00B7 ")
  };
}
function renderEquipmentPropertyLinks(properties, opts = {}) {
  const list = (Array.isArray(properties) ? properties : []).filter(p => p && String(p).trim() && String(p).trim() !== "—");
  if (!list.length) return "";
  const { category = "", rec = null, itemName = "", itemId = "", propertyOverrides = null, illuminationOverride = null, profile = null, session = null, push = true } = opts || {};
  const { illumination: illumOv, strengthReq: strReqOv } = _normalizePropertyOverrides(propertyOverrides, illuminationOverride);
  const wrap = document.createElement("span");
  wrap.className = "ruleLinkChain";
  let count = 0;
  for (const prop of list) {
    const raw = String(prop).trim();
    const displayProp = raw.charAt(0).toUpperCase() + raw.slice(1);
    const hit = resolveEquipmentPropertyKind(raw, category, rec);
    const luminousOverride = illumOv && (hit?.record?.effects || []).some(e => e.type === "weaponRule" && e.kind === "illumination");
    if (luminousOverride && illumOv.suppress) continue;
    if (count > 0) {
      const sep = document.createElement("span");
      sep.className = "ruleLinkSep";
      sep.textContent = ", ";
      wrap.append(sep);
    }
    if (hit) {
      const strOvInfo = hit.kind === "weaponProperty" ? _resolveStrengthPropertyOverride(hit.record, strReqOv) : null;
      const linkLabel = strOvInfo ? strOvInfo.effectiveLabel : hit.displayLabel;
      const link = createRuleLink(linkLabel, {
        kind: hit.kind,
        name: hit.baseName,
        rawProperty: linkLabel,
        ...(strOvInfo ? { strengthReqOverride: strReqOv } : {}),
        ...(itemName ? { itemName } : {}),
        ...(itemId ? { itemId } : {})
      }, { push, profile, session, ...(strOvInfo ? { className: "is-adjusted" } : {}) });
      wrap.append(link);
    } else {
      const span = document.createElement("span");
      span.textContent = displayProp;
      wrap.append(span);
    }
    count++;
  }
  return count > 0 ? wrap : "";
}

function createRuleLink(label, source, opts = {}) {
  const display = String(label || (typeof source === "string" ? source : source?.name) || "").trim();
  if (!display) return document.createTextNode("");
  const { profile, session } = _resolveDocumentActor(opts.profile, opts.session);
  const srcKind = typeof source === "object" && source ? _canonicalRuleKind(source.kind, source) : "";
  const resolved = resolveRuleElement(source || display, profile, session, { skipChain: true });
  const sbLoaded = typeof SW5E_SOURCEBOOK_SECTIONS !== "undefined" && Array.isArray(SW5E_SOURCEBOOK_SECTIONS);
  const sbId = typeof source === "object" && source ? String(source.id || source.sourcebookId || "").trim() : "";
  const isDeferredSourcebook = !resolved && srcKind === "sourcebook" && !sbLoaded && Boolean(sbId || display);
  if (!resolved && !isDeferredSourcebook) return document.createTextNode(display);

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = opts.className ? ("ruleLink " + opts.className) : "ruleLink";
  btn.textContent = display;
  btn.dataset.ruleKind = resolved ? resolved.kind : "sourcebook";
  btn.dataset.ruleName = resolved ? resolved.name : display;
  const resolvedSbId = resolved?.id || resolved?.sourcebookId || sbId;
  if (btn.dataset.ruleKind === "sourcebook" && resolvedSbId) {
    btn.dataset.sourcebookId = resolvedSbId;
  }
  btn.addEventListener("click", ev => {
    ev.stopPropagation();
    const srcPayload = typeof source === "object" && source
      ? { ...source, kind: btn.dataset.ruleKind, name: btn.dataset.ruleName, ...(resolvedSbId ? { id: resolvedSbId } : {}) }
      : { kind: btn.dataset.ruleKind, name: btn.dataset.ruleName };
    openRuleElement(srcPayload, {
      push: opts.push ?? Boolean(getElementById("infoModal")?.open),
      returnTo: opts.returnTo || null,
      trigger: opts.trigger || btn,
      profile,
      session
    });
  });
  return btn;
}

function createSourcebookLink(label, sourcebookId, opts = {}) {
  const id = String(sourcebookId || "").trim();
  const display = String(label || id).trim();
  if (!display || !id) return document.createTextNode(display);
  return createRuleLink(display, { kind: "sourcebook", id, name: display }, opts);
}

function openSourcebookSectionById(sourcebookIdOrTitle, opts = {}) {
  const query = String(sourcebookIdOrTitle || "").trim();
  if (!query) return Promise.resolve(false);
  const infoDialog = typeof getElementById === "function" ? getElementById("infoModal") : null;
  const shouldPush = opts.push ?? Boolean(infoDialog && infoDialog.open);
  if (activeMathPopover) {
    closeMathPopover(false);
  }
  const findSection = () => {
    const list = typeof SW5E_SOURCEBOOK_SECTIONS !== "undefined" && Array.isArray(SW5E_SOURCEBOOK_SECTIONS) ? SW5E_SOURCEBOOK_SECTIONS : [];
    const nk = _normRuleKey(query);
    return list.find(e => e && e.id === query) || list.find(e => e && _normRuleKey(e.title) === nk) || null;
  };
  const openMatched = () => {
    const entry = findSection();
    if (!entry) return false;
    if (typeof openSourcebookSection === "function") {
      openSourcebookSection(entry, {
        push: shouldPush,
        returnTo: opts?.returnTo || null,
        trigger: opts?.trigger || null
      });
      return true;
    }
    const facts = [
      ["Sourcebook", entry.source || ""],
      ["Chapter", entry.chapterLabel || entry.chapterName || ""]
    ].filter(([, v]) => Boolean(v));
    showInfo(entry.title, facts, entry.text || entry.summary || "", {
      push: shouldPush,
      returnTo: opts?.returnTo || null,
      trigger: opts?.trigger || null,
      navKey: "sourcebook:" + entry.id,
      ruleKind: "sourcebook",
      sourcebook: entry.source || "",
      readOnly: true
    });
    return true;
  };
  if (typeof SW5E_SOURCEBOOK_SECTIONS !== "undefined" && Array.isArray(SW5E_SOURCEBOOK_SECTIONS) && (typeof openSourcebookSection === "function" || typeof loadLazyScript !== "function")) {
    return Promise.resolve(openMatched());
  }
  const loadGs = (typeof openSourcebookSection === "function" && typeof ensureSourcebooksLoaded === "function")
    ? Promise.resolve()
    : (typeof loadLazyScript === "function" ? loadLazyScript("application/global-search.js") : Promise.resolve());
  return loadGs.then(() => {
    if (typeof ensureSourcebooksLoaded === "function") return ensureSourcebooksLoaded();
    if (typeof ensureLazyCatalogs === "function") return ensureLazyCatalogs(["sourcebooks"]);
    return null;
  }).then(() => openMatched()).catch(() => false);
}

function renderSourceLinks(items, opts = {}) {
  const list = (Array.isArray(items) ? items : [items]).filter(Boolean);
  const wrap = document.createElement("span");
  if (opts.className) wrap.className = opts.className;
  const sep = opts.separator ?? ", ";
  list.forEach((item, idx) => {
    if (idx > 0) {
      if (sep.trim() === "›") {
        const sp = appendText(wrap, "span", "›");
        sp.className = "ruleLinkSep";
        sp.setAttribute("aria-hidden", "true");
      } else {
        wrap.append(document.createTextNode(sep));
      }
    }
    const label = typeof item === "string" ? item : (item.label || item.name || item.source?.name || "");
    const src = typeof item === "string" ? item : (item.source || item);
    wrap.append(createRuleLink(label, src, opts));
    if (typeof item === "object" && item.suffix) {
      wrap.append(document.createTextNode(item.suffix));
    }
  });
  return wrap;
}

function renderConditionRuleLinks(conditionRules, opts = {}) {
  const list = (Array.isArray(conditionRules) ? conditionRules : [conditionRules]).filter(cr => cr && cr.condition);
  if (!list.length) return null;
  const { profile, session } = _resolveDocumentActor(opts.profile, opts.session);
  const push = opts.push ?? true;
  const interp = str => {
    const s = String(str || "").trim();
    if (!s) return "";
    return interpolateRuleTokens(s, profile, session);
  };
  const wrap = document.createElement("span");
  list.forEach((cr, idx) => {
    if (idx > 0) wrap.append(document.createTextNode("; "));
    const conds = (Array.isArray(cr.condition) ? cr.condition : [cr.condition]).map(c => String(c || "").trim()).filter(Boolean);
    const linkItems = conds.map(cn => ({
      label: cn,
      source: { kind: "condition", name: cn.charAt(0).toUpperCase() + cn.slice(1) }
    }));
    const linksNode = renderSourceLinks(linkItems, { profile, session, push });
    if (cr.mode === "immunity") {
      wrap.append(document.createTextNode("Immune: "), linksNode);
    } else if (cr.mode === "advantage") {
      wrap.append(document.createTextNode("Advantage vs "), linksNode);
    } else if (cr.mode === "disadvantage") {
      wrap.append(document.createTextNode("Disadvantage vs "), linksNode);
    } else if (cr.mode === "inflict") {
      const saveBit = cr.save?.ability
        ? (cr.save.dc ? ("DC " + cr.save.dc + " " + cr.save.ability) : (cr.save.dcFormula ? ("DC " + interp(cr.save.dcFormula) + " " + cr.save.ability) : cr.save.ability))
        : "";
      if (saveBit) wrap.append(document.createTextNode(saveBit + " · "), linksNode);
      else wrap.append(document.createTextNode("Inflicts "), linksNode);
    } else if (cr.note) {
      const cleanCrNote = stripOrFormatInlineMarkdown(interp(cr.note), { singleLine: true });
      if (cleanCrNote) wrap.append(linksNode, document.createTextNode(" · " + cleanCrNote));
      else wrap.append(linksNode);
    } else {
      wrap.append(linksNode);
    }
  });
  return wrap;
}

function renderStatblockTraitsList(body, sb, profile = null, session = null) {
  if (!body || !sb || !Array.isArray(sb.traits) || !sb.traits.length) return;
  const h3 = appendText(body, "h3", "Traits (" + sb.traits.length + ")");
  h3.className = "infoSubHead";
  const ul = appendText(body, "ul", "");
  ul.className = "infoLinkList";
  for (const tr of sb.traits) {
    if (!tr || !tr.name) continue;
    const li = appendText(ul, "li", "");
    const src = { kind: "statblock", name: tr.name, statblockId: sb.id || "", statblockName: sb.name || "", section: "feature" };
    li.append(createRuleLink(tr.name, src, { profile, session, push: true }));
    const rawSum = formatStatblockTraitSummary(tr, profile, session);
    const sum = rawSum ? stripOrFormatInlineMarkdown(rawSum, { singleLine: true }) : "";
    if (sum) {
      const shortSum = sum.length > 110 ? sum.slice(0, 107).replace(/\s+\S*$/, "") + "…" : sum;
      li.append(document.createTextNode(" — " + shortSum));
    }
  }
}

const RULE_KIND_LAZY_CATALOGS = {
  class: "classes",
  classFeature: "classes",
  power: "powers",
  species: "species",
  background: "backgrounds",
  feat: "feats",
  classOption: "classOptions",
  maneuver: "combatOptions",
  fightingStyle: "combatOptions",
  fightingMastery: "combatOptions",
  lightsaberForm: "combatOptions",
  classImprovement: "classOptions",
  multiclassImprovement: "classOptions",
  splashclassImprovement: "classOptions",
  speciesTrait: "species",
  archetype: "archetypes",
  archetypeFeature: "archetypes",
  equipment: "equipment",
  weapon: "equipment",
  armor: "equipment",
  item: "equipment",
  statblock: "statblocks",
  sourcebook: "sourcebooks"
};

function registerRuleKindLazyCatalog(kind, catalogKey) {
  const cleanKind = String(kind || "").trim();
  const cleanKey = String(catalogKey || "").trim();
  if (!cleanKind || !cleanKey) return false;
  RULE_KIND_LAZY_CATALOGS[cleanKind] = cleanKey;
  return true;
}

function openRuleElement(source, opts = {}) {
  if (source && typeof source === "object" && ((typeof _canonicalRuleKind === "function" ? _canonicalRuleKind(source.kind, source) : String(source.kind || "").trim().toLowerCase()) === "sourcebook" || /^(corerule|sourcebooksection)$/i.test(String(source.kind || "").trim()))) {
    const sbTarget = String(source.id || source.sourcebookId || source.name || "").trim();
    if (!sbTarget) return false;
    openSourcebookSectionById(sbTarget, opts);
    return true;
  }
  if (!opts._hydrated && typeof ensureLazyCatalogs === "function" && typeof isLazyCatalogLoaded === "function") {
    const srcKind = typeof source === "object" && source ? String(source.kind || "").trim() : "";
    const needKey = RULE_KIND_LAZY_CATALOGS[srcKind] || "";
    if (needKey && !isLazyCatalogLoaded(needKey)) {
      ensureLazyCatalogs([needKey])
        .then(() => openRuleElement(source, { ...opts, _hydrated: true }))
        .catch(() => openRuleElement(source, { ...opts, _hydrated: true }));
      return true;
    }
  }
  const profile = opts.profile ?? (_resolveDocumentActor(opts.profile, opts.session).profile);
  const session = opts.session ?? (_resolveDocumentActor(opts.profile, opts.session).session);
  const resolved = resolveRuleElement(source, profile, session);
  if (!resolved) {
    if (!opts._hydrated && typeof ensureLazyCatalogs === "function" && typeof isLazyCatalogLoaded === "function") {
      const unloaded = ["classes", "classOptions", "combatOptions", "archetypes", "powers", "species", "backgrounds", "equipment", "feats"].filter(k => !isLazyCatalogLoaded(k));
      if (unloaded.length) {
        ensureLazyCatalogs(unloaded)
          .then(() => openRuleElement(source, { ...opts, _hydrated: true }))
          .catch(() => {});
        return true;
      }
    }
    return false;
  }

  const infoDialog = typeof getElementById === "function" ? getElementById("infoModal") : null;
  const shouldPush = opts.push ?? Boolean(infoDialog && infoDialog.open);
  if (activeMathPopover) {
    closeMathPopover(false);
  }

  if (resolved.kind === "equipment") {
    const itemOpts = { push: shouldPush, returnTo: opts?.returnTo || null, trigger: opts?.trigger || null, profile, session };
    if (typeof showItem === "function") {
      showItem(resolved.name, resolved.equippedItem || null, itemOpts);
      return true;
    }
    if (typeof ensureCollectionsLoaded === "function") {
      ensureCollectionsLoaded().then(loaded => {
        if (loaded && typeof showItem === "function") {
          showItem(resolved.name, resolved.equippedItem || null, itemOpts);
        }
      });
      return true;
    }
  }

  const facts = [...resolved.facts];
  if (Array.isArray(opts.extraFacts) && opts.extraFacts.length) {
    for (const ef of opts.extraFacts) {
      if (Array.isArray(ef) && ef[0] && ef[1]) facts.push(ef);
    }
  }
  if (resolved.kind === "feat") {
    if (resolved.selectionList?.length) {
      facts.splice(Math.min(4, facts.length), 0, ["Selection", renderSourceLinks(resolved.selectionList.map(s => ({ label: s, source: s })), { push: true, profile, session })]);
    }
    if (resolved.powersChoice?.length) {
      facts.splice(Math.min(5, facts.length), 0, ["Chosen powers", renderSourceLinks(resolved.powersChoice.map(p => ({ label: p, source: { kind: "power", name: p } })), { push: true, profile, session })]);
    }
  }
  if (resolved.provenanceChain?.length) {
    facts.push([
      "Granted by",
      renderSourceLinks(resolved.provenanceChain, { separator: " › ", className: "ruleLinkChain", push: true, profile, session })
    ]);
  }
  if (resolved.relatedCoreRules?.length) {
    facts.push([
      "Core rules",
      renderSourceLinks(resolved.relatedCoreRules, { separator: ", ", className: "ruleLinkChain", push: true, profile, session })
    ]);
  }
  showInfo(opts.title || resolved.name, facts, opts.rulesText || resolved.rulesText, { push: shouldPush, returnTo: opts?.returnTo || null, trigger: opts?.trigger || null, navKey: resolved.navKey, ruleKind: opts.ruleKind || resolved.kind, ruleKey: opts.ruleKey || resolved.name, readOnly: Boolean(opts.readOnly || resolved.readOnly), artwork: resolved.artwork || null, artworkSpecies: resolved.artworkSpecies || "", artworkHeritage: resolved.artworkHeritage || "", afterRender: opts.afterRender || resolved.afterRender || null });
  return true;
}

function openElementOverrideDialog(kind, key, label, triggerEl = null, opts = {}) {
  const activeSurface = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null;
  if (activeSurface && activeSurface.adapter?.readOnly) return;
  const { profile: actorProfile, session: sess } = _resolveDocumentActor(opts.profile, opts.session);
  if (!sess || !actorProfile || actorProfile.isStatblock) return;
  const normKind = String(kind || "element").trim();
  const isWeapon = normKind === "weapon";
  const isEquipment = normKind === "equipment";
  const isPower = normKind === "power";
  const eqItem = ((isWeapon || isEquipment) && String(key || "") !== "unarmed" && Array.isArray(sess.equipped))
    ? (sess.equipped.find(e => e.id === key) || sess.equipped.find(e => normalizeName(e.name) === normalizeName(label || key)) || null)
    : null;
  const effectiveKey = eqItem?.id || key;
  const storeKey = elementOverrideKey(normKind, effectiveKey);
  if (!storeKey) return;
  const cur = (getElementOverride(sess, normKind, effectiveKey, label || eqItem?.name || "")) || {};
  const itemTw = (eqItem) ? resolveItemMathTweaks(eqItem, sess) : null;
  const { dialog, form, body, note, confirm } = createModalFrame("Override · " + (label || eqItem?.name || key), triggerEl);
  note("Manual overrides persist across reloads, apply live to calculations, and can be reset to calculated values at any time.");
  const activeImportItemTweaks = (actorProfile)
    ? (eqItem?.id
        ? getActiveImportTweaks(actorProfile, sess, { category: "item", itemId: eqItem.id })
        : (isWeapon && String(key || "") === "unarmed"
            ? getActiveImportTweaks(actorProfile, sess, { category: "unarmed" })
            : []))
    : [];
  if (activeImportItemTweaks.length) {
    const sec = appendText(body, "div", "");
    sec.className = "statModImportSection overrideImportNote";
    appendText(sec, "div", "Imported website modifier" + (activeImportItemTweaks.length > 1 ? "s" : "")).className = "statModImportTitle";
    for (const tw of activeImportItemTweaks) {
      const row = appendText(sec, "div", "");
      row.className = "statModImportRow";
      row.dataset.importTweakId = tw.id;
      const info = appendText(row, "div", "");
      info.className = "statModImportInfo";
      const line = appendText(info, "div", "");
      line.className = "statModImportLabelLine";
      appendText(line, "strong", tw.label || tw.target || tw.id);
      const tag = appendText(line, "span", tw.status === "kept" ? "Kept" : "Pending");
      tag.className = "statModImportTag" + (tw.status === "kept" ? " is-kept" : " is-pending");
      if (tw.matchSummary) appendText(info, "p", tw.matchSummary).className = "muted statModImportSummary";
      const rmBtn = appendText(row, "button", "Remove");
      rmBtn.type = "button";
      rmBtn.className = "danger";
      rmBtn.dataset.removeImportTweak = tw.id;
      rmBtn.addEventListener("click", () => {
        dialog.close();
        update("Removed imported tweak: " + (tw.label || tw.target || tw.id), next => {
          setImportTweakStatus(actorProfile, next, tw.id, "removed");
        });
        if (typeof opts.onSave === "function") opts.onSave();
      });
    }
  } else if (itemTw?.hasImported) {
    const impHint = appendText(body, "p", "Includes imported website item bonus(es) — edit any field or click Reset to calculated to clear.");
    impHint.className = "overrideImportNote";
  }

  const grid = appendText(body, "div", "");
  grid.className = "overrideFormGrid";
  const makeField = (id, lbl, type, val, placeholder) => {
    const wrap = appendText(grid, "label", "");
    wrap.className = "overrideField";
    appendText(wrap, "span", lbl).className = "muted";
    const inp = document.createElement("input");
    inp.type = type;
    inp.id = id;
    if (val !== undefined && val !== null && val !== "") inp.value = String(val);
    if (placeholder) inp.placeholder = placeholder;
    wrap.append(inp);
    return inp;
  };

  let toHitBonusIn = null, toHitOverrideIn = null, dmgBonusIn = null, dmgOverrideIn = null, dcBonusIn = null, dcOverrideIn = null;
  let acBonusIn = null, saveBonusIn = null;
  if (isWeapon || isPower) {
    const initHitBonus = itemTw ? (itemTw.toHitBonus || "") : (cur.toHitBonus ?? "");
    const initHitOv = itemTw ? (itemTw.toHitOverride ?? "") : (cur.toHitOverride ?? "");
    const initDmgBonus = itemTw ? (itemTw.damageBonus || "") : (cur.damageBonus ?? "");
    const initDmgOv = itemTw ? (itemTw.damageOverride ?? "") : (cur.damageOverride ?? "");
    toHitBonusIn = makeField("ovToHitBonus", "To-hit bonus (+/-)", "number", initHitBonus, "0");
    toHitOverrideIn = makeField("ovToHitOverride", "To-hit exact override", "number", initHitOv, "Auto");
    if (isPower) {
      dcBonusIn = makeField("ovDcBonus", "Save DC bonus (+/-)", "number", cur.dcBonus ?? "", "0");
      dcOverrideIn = makeField("ovDcOverride", "Save DC exact override", "number", cur.dcOverride ?? "", "Auto");
    }
    dmgBonusIn = makeField("ovDmgBonus", "Damage bonus (+/-)", "number", initDmgBonus, "0");
    dmgOverrideIn = makeField("ovDmgOverride", "Damage notation override", "text", initDmgOv, "e.g. 2d8+4 energy");
  }
  if (isEquipment || (isWeapon && Boolean(eqItem))) {
    const initAcBonus = itemTw ? (itemTw.acBonus || "") : (cur.acBonus ?? "");
    const initSaveBonus = itemTw ? (itemTw.saveBonus || "") : (cur.saveBonus ?? "");
    acBonusIn = makeField("ovAcBonus", "AC bonus (+/-)", "number", initAcBonus, "0");
    saveBonusIn = makeField("ovSaveBonus", "All saves bonus (+/-)", "number", initSaveBonus, "0");
  }
  const initNote = itemTw ? (itemTw.note || "") : (cur.note ?? "");
  const noteIn = makeField("ovNote", "House rule / override note", "text", initNote, "Optional custom rule or adjustment note");
  if (noteIn?.parentElement) noteIn.parentElement.classList.add("overrideField--full");

  // Contextual per-element restriction bypass controls (Pass 8.F7a)
  const initBypasses = getElementRestrictionBypasses(sess, normKind, effectiveKey, label || eqItem?.name || "");
  const bypassState = {
    all: Boolean(initBypasses.all),
    prerequisites: Boolean(!initBypasses.all && cur.bypassPrerequisites === true),
    casting: Boolean(!initBypasses.all && cur.bypassCastingRestrictions === true),
    state: Boolean(!initBypasses.all && cur.bypassStateRestrictions === true),
    resources: Boolean(!initBypasses.all && cur.bypassResourceRestrictions === true)
  };
  const showCastingBypass = isPower || (!isWeapon && !isEquipment) || cur.bypassCastingRestrictions === true;
  const bypassDefs = [
    {
      key: "prerequisites",
      id: "ovBypassPrereq",
      title: "Unmet prerequisites",
      sub: "Ignore level, class, or prerequisite requirements"
    },
    ...(showCastingBypass ? [{
      key: "casting",
      id: "ovBypassCasting",
      title: "Casting restrictions",
      sub: "Ignore Force/Tech insensitivity & high-level caps"
    }] : []),
    {
      key: "state",
      id: "ovBypassState",
      title: "Armor, shield & rage blocks",
      sub: "Ignore armor, shield, rage, or runtime state gates"
    },
    {
      key: "resources",
      id: "ovBypassResource",
      title: "Resource & eligibility gates",
      sub: "Ignore point-pool, use-count, or action eligibility gates"
    }
  ];

  const bypassSection = appendText(body, "div", "");
  bypassSection.className = "overrideBypassSection";
  bypassSection.dataset.overrideBypassSection = "true";
  const bypassHeader = appendText(bypassSection, "div", "");
  bypassHeader.className = "overrideBypassHeader";
  appendText(bypassHeader, "span", "Restriction bypasses").className = "overrideBypassTitle";
  const bypassBadge = appendText(bypassHeader, "span", "");
  bypassBadge.className = "overrideBypassStatus";
  bypassBadge.id = "ovBypassStatusBadge";

  const makeBypassSwitch = (id, titleText, subText, isMaster = false) => {
    const row = document.createElement("div");
    row.id = id;
    row.className = "overrideBypassToggle" + (isMaster ? " overrideBypassToggle--master" : "");
    const textWrap = appendText(row, "span", "");
    textWrap.className = "overrideBypassToggleText";
    const tEl = appendText(textWrap, "span", titleText);
    tEl.className = "overrideBypassToggleTitle";
    const sEl = appendText(textWrap, "span", subText);
    sEl.className = "overrideBypassToggleSub muted";

    const seg = document.createElement("div");
    seg.className = "overrideBypassSeg";
    seg.setAttribute("role", "group");
    seg.setAttribute("aria-label", titleText);

    const enforceBtn = document.createElement("button");
    enforceBtn.type = "button";
    enforceBtn.className = "overrideBypassSegBtn";
    enforceBtn.dataset.bypassChoice = "enforce";
    enforceBtn.setAttribute("aria-pressed", "true");
    enforceBtn.textContent = "Enforce";

    const bypassBtn = document.createElement("button");
    bypassBtn.type = "button";
    bypassBtn.className = "overrideBypassSegBtn";
    bypassBtn.dataset.bypassChoice = "bypass";
    bypassBtn.setAttribute("aria-pressed", "false");
    bypassBtn.textContent = "Bypass";

    seg.append(enforceBtn, bypassBtn);
    row.append(seg);
    row._enforceBtn = enforceBtn;
    row._bypassBtn = bypassBtn;
    return row;
  };

  const masterBypassRow = makeBypassSwitch(
    "ovBypassAll",
    "Bypass all restrictions",
    "Allow direct use even if prerequisites, casting rules, armor/rage, or resources would block it.",
    true
  );
  bypassSection.append(masterBypassRow);

  const bypassGrid = appendText(bypassSection, "div", "");
  bypassGrid.className = "overrideBypassGrid";
  const subBypassRows = {};
  for (const def of bypassDefs) {
    const row = makeBypassSwitch(def.id, def.title, def.sub, false);
    row.dataset.bypassKey = def.key;
    subBypassRows[def.key] = row;
    bypassGrid.append(row);
  }

  const syncBypassUI = () => {
    const anyOn = Boolean(
      bypassState.all ||
      bypassState.prerequisites ||
      bypassState.casting ||
      bypassState.state ||
      bypassState.resources
    );
    masterBypassRow.classList.toggle("is-adjusted", bypassState.all);
    masterBypassRow._enforceBtn.setAttribute("aria-pressed", String(!bypassState.all));
    masterBypassRow._enforceBtn.classList.toggle("is-selected", !bypassState.all);
    masterBypassRow._bypassBtn.setAttribute("aria-pressed", String(bypassState.all));
    masterBypassRow._bypassBtn.classList.toggle("is-selected", bypassState.all);
    masterBypassRow._bypassBtn.textContent = bypassState.all ? "Bypass *" : "Bypass";

    for (const def of bypassDefs) {
      const row = subBypassRows[def.key];
      const effectiveOn = bypassState.all || Boolean(bypassState[def.key]);
      row.classList.toggle("is-adjusted", effectiveOn);
      row.classList.toggle("is-included-by-all", bypassState.all);
      row._enforceBtn.setAttribute("aria-pressed", String(!effectiveOn));
      row._enforceBtn.classList.toggle("is-selected", !effectiveOn);
      row._bypassBtn.setAttribute("aria-pressed", String(effectiveOn));
      row._bypassBtn.classList.toggle("is-selected", effectiveOn);
      row._bypassBtn.textContent = bypassState.all ? "All *" : (effectiveOn ? "Bypass *" : "Bypass");
    }
    bypassBadge.hidden = !anyOn;
    bypassBadge.classList.toggle("is-adjusted", anyOn);
    bypassBadge.textContent = bypassState.all ? "* All restrictions bypassed" : (anyOn ? "* Bypass active" : "");
  };

  masterBypassRow._enforceBtn.addEventListener("click", () => {
    if (!bypassState.all) return;
    bypassState.all = false;
    syncBypassUI();
  });
  masterBypassRow._bypassBtn.addEventListener("click", () => {
    if (bypassState.all) return;
    bypassState.all = true;
    bypassState.prerequisites = false;
    bypassState.casting = false;
    bypassState.state = false;
    bypassState.resources = false;
    syncBypassUI();
  });
  for (const def of bypassDefs) {
    const row = subBypassRows[def.key];
    row._enforceBtn.addEventListener("click", () => {
      if (bypassState.all) {
        bypassState.all = false;
        for (const other of bypassDefs) {
          bypassState[other.key] = other.key !== def.key;
        }
      } else if (bypassState[def.key]) {
        bypassState[def.key] = false;
      } else {
        return;
      }
      syncBypassUI();
    });
    row._bypassBtn.addEventListener("click", () => {
      if (bypassState.all || bypassState[def.key]) return;
      bypassState[def.key] = true;
      syncBypassUI();
    });
  }
  syncBypassUI();

  const clearItemImportedFields = next => {
    if (Array.isArray(next.importTweaks) && actorProfile) {
      for (const tw of next.importTweaks) {
        if (!tw || tw.status === "removed") continue;
        if ((eqItem?.id && tw.category === "item" && tw.itemId === eqItem.id) || (isWeapon && String(key || "") === "unarmed" && tw.category === "unarmed")) {
          setImportTweakStatus(actorProfile, next, tw.id, "removed");
        }
      }
    }
    if (!eqItem || !Array.isArray(next.equipped)) return;
    const target = next.equipped.find(e => e.id === eqItem.id);
    if (!target) return;
    target.attackBonus = 0;
    target.damageBonus = 0;
    target.toHitOverride = null;
    target.damageOverride = null;
    target.acBonus = 0;
    target.saveBonus = 0;
    delete target.customNote;
  };
  const deleteStoreKeys = next => {
    if (!next.elementOverrides) return;
    delete next.elementOverrides[storeKey];
    if (eqItem?.name) {
      const nameKey = normKind + ":" + normalizeName(eqItem.name);
      if (nameKey !== storeKey) delete next.elementOverrides[nameKey];
    }
  };

  const footer = form.querySelector("footer");
  const resetBtn = appendText(footer, "button", "Reset to calculated");
  resetBtn.type = "button";
  resetBtn.className = "danger";
  resetBtn.disabled = !(hasElementOverride(sess, normKind, effectiveKey, label || eqItem?.name || "") || Boolean(itemTw?.hasImported) || activeImportItemTweaks.length > 0);
  resetBtn.addEventListener("click", () => {
    dialog.close();
    update("Reset " + (label || eqItem?.name || key) + " override", next => {
      deleteStoreKeys(next);
      clearItemImportedFields(next);
    });
    if (typeof opts.onSave === "function") opts.onSave();
  });

  confirm.textContent = "Save override";
  form.addEventListener("submit", ev => {
    ev.preventDefault();
    const nextOv = {};
    const readNum = (el) => {
      if (!el || el.value.trim() === "") return null;
      const n = Number(el.value);
      return Number.isFinite(n) ? n : null;
    };
    if (isWeapon || isPower) {
      const thb = readNum(toHitBonusIn); if (thb !== null && thb !== 0) nextOv.toHitBonus = thb;
      const tho = readNum(toHitOverrideIn); if (tho !== null) nextOv.toHitOverride = tho;
      const db = readNum(dmgBonusIn); if (db !== null && db !== 0) nextOv.damageBonus = db;
      const dOv = (dmgOverrideIn?.value || "").trim(); if (dOv) nextOv.damageOverride = dOv;
      if (isPower) {
        const dcb = readNum(dcBonusIn); if (dcb !== null && dcb !== 0) nextOv.dcBonus = dcb;
        const dco = readNum(dcOverrideIn); if (dco !== null) nextOv.dcOverride = dco;
      }
    }
    if (acBonusIn) {
      const acb = readNum(acBonusIn); if (acb !== null && acb !== 0) nextOv.acBonus = acb;
    }
    if (saveBonusIn) {
      const svb = readNum(saveBonusIn); if (svb !== null && svb !== 0) nextOv.saveBonus = svb;
    }
    const nVal = (noteIn?.value || "").trim();
    if (nVal) nextOv.note = nVal;
    if (bypassState.all) {
      nextOv.bypassRestrictions = true;
    } else {
      if (bypassState.prerequisites) nextOv.bypassPrerequisites = true;
      if (bypassState.casting) nextOv.bypassCastingRestrictions = true;
      if (bypassState.state) nextOv.bypassStateRestrictions = true;
      if (bypassState.resources) nextOv.bypassResourceRestrictions = true;
    }
    dialog.close();
    update("Updated " + (label || eqItem?.name || key) + " override", next => {
      next.elementOverrides = next.elementOverrides || {};
      clearItemImportedFields(next);
      deleteStoreKeys(next);
      if (Object.keys(nextOv).length) next.elementOverrides[storeKey] = nextOv;
    });
    if (typeof opts.onSave === "function") opts.onSave();
  });
  dialog.showModal();
}

/* Interactive Binder proficiency & language inspection helpers (M6d) */
function resolveProficiencyInfo(rawName, category = "proficiency", profile = null, session = null) {
  const cleanRaw = String(rawName || "").trim();
  if (!cleanRaw) return null;
  const hasExpertise = /\(Expertise\)$/i.test(cleanRaw);
  const baseName = cleanRaw.replace(/\s*\(Expertise\)$/i, "").trim();
  const strippedParen = baseName.replace(/\s*\([^)]*\)\s*$/g, "").trim();
  const nk = _normRuleKey(baseName);
  const nkStripped = _normRuleKey(strippedParen);

  if (category === "language") {
    const canonLang = typeof canonicalizeLanguageName === "function" ? canonicalizeLanguageName(strippedParen || baseName) : (strippedParen || baseName);
    const nkCanon = _normRuleKey(canonLang);
    if (typeof SW5E_LANGUAGE_RULES !== "undefined") {
      const lKey = Object.keys(SW5E_LANGUAGE_RULES).find(k => _normRuleKey(k) === nkCanon || _normRuleKey(k) === nk || _normRuleKey(k) === nkStripped);
      if (lKey) {
        const cleanedBody = String(SW5E_LANGUAGE_RULES[lKey] || "").replace(/\(SW5e PHB Ch\. 4\)/g, "(Player's Handbook, Chapter 4)");
        return {
          name: lKey,
          kind: "Language",
          facts: [["Kind", "Language"], ["Source", "Player's Handbook"]],
          rulesText: cleanedBody,
          navKey: "language:" + _normRuleKey(lKey)
        };
      }
    }
    if (typeof SW5E_SPECIES !== "undefined") {
      const spMatch = SW5E_SPECIES.find(s =>
        _normRuleKey(s.name) === nkStripped ||
        String(s.languagesText || "").toLowerCase().includes(nkStripped)
      );
      const langTrait = (spMatch?.traits || []).find(t => _normRuleKey(t.name) === "languages");
      if (langTrait?.description) {
        return {
          name: strippedParen || baseName,
          kind: "Language",
          facts: [["Kind", "Language"], ["Associated Species", spMatch.name], ["Source", _fmtSrcBook(spMatch.source || "Expanded Content")]],
          rulesText: langTrait.description,
          navKey: "language:" + nkStripped
        };
      }
    }
    return {
      name: strippedParen || baseName,
      kind: "Language",
      facts: [["Kind", "Language"], ["Source", "Player's Handbook"]],
      rulesText: "You can speak, read, and write " + (strippedParen || baseName) + " (subject to any species vocal or script restrictions noted on your character sheet).",
      navKey: "language:" + nkStripped
    };
  }

  const resolved = resolveRuleElement({ kind: "equipment", name: baseName }, profile, session, { skipChain: true })
    || resolveRuleElement({ kind: "equipment", name: strippedParen }, profile, session, { skipChain: true });
  if (resolved) {
    return {
      ...resolved,
      hasExpertise,
      isRuleElement: true
    };
  }

  if (typeof SW5E_PROFICIENCY_CATEGORY_RULES !== "undefined") {
    const catKeys = Object.keys(SW5E_PROFICIENCY_CATEGORY_RULES);
    const exactKey = catKeys.find(k => _normRuleKey(k) === nk || _normRuleKey(k) === nkStripped)
      || catKeys.find(k => nk.includes(_normRuleKey(k)));
    if (exactKey) {
      const kindLabel = category === "tool" ? "Tool Proficiency" : (category === "armor" ? "Armor Proficiency" : "Weapon & Armor Proficiency");
      const expNote = hasExpertise ? "\n\n**Expertise:** Your proficiency bonus is doubled for any ability check you make using this proficiency." : "";
      return {
        name: cleanRaw,
        kind: kindLabel,
        facts: [["Kind", kindLabel], ["Category", exactKey], ["Source", "Player's Handbook"]],
        rulesText: SW5E_PROFICIENCY_CATEGORY_RULES[exactKey] + expNote,
        navKey: "proficiency:" + nk
      };
    }
  }

  const anyRule = resolveRuleElement(baseName, profile, session, { skipChain: true });
  if (anyRule) return { ...anyRule, hasExpertise, isRuleElement: true };

  const fallbackKind = category === "tool" ? "Tool Proficiency" : "Weapon & Armor Proficiency";
  return {
    name: cleanRaw,
    kind: fallbackKind,
    facts: [["Kind", fallbackKind], ["Source", "Player's Handbook"]],
    rulesText: category === "tool"
      ? ("Proficiency with " + baseName + " lets you add your proficiency bonus to any ability checks you make using it." + (hasExpertise ? " Because you have Expertise, your proficiency bonus is doubled." : ""))
      : ("Proficiency with " + baseName + " lets you add your proficiency bonus to attack rolls or use this equipment without non-proficiency penalties."),
    navKey: "proficiency:" + nk
  };
}

function openBinderProficiencyInfo(name, category = "proficiency", sourceText = "", opts = {}) {
  const { profile, session } = _resolveDocumentActor(opts.profile, opts.session);
  const info = resolveProficiencyInfo(name, category, profile, session);
  if (!info) return false;
  if (info.isRuleElement) {
    return openRuleElement({ kind: info.kind, name: info.name }, {
      push: opts.push,
      profile,
      session,
      extraFacts: [
        ...(sourceText ? [["Granted by", sourceText]] : []),
        ...(info.hasExpertise ? [["Mastery", "Expertise (double proficiency bonus)"]] : [])
      ]
    });
  }
  const facts = [...info.facts];
  if (sourceText) facts.push(["Granted by", sourceText]);
  showInfo(info.name, facts, info.rulesText, {
    push: opts.push,
    navKey: info.navKey,
    readOnly: true
  });
  return true;
}

function _linkTextSources(rawText, profile, session) {
  const s = String(rawText || "").trim();
  if (!s || typeof document === "undefined" || typeof createRuleLink !== "function") return s;
  const sep = s.includes("; ") ? "; " : ", ";
  const parts = s.split(sep === "; " ? /\s*;\s*/ : /\s*,\s*/).filter(Boolean);
  if (!parts.length) return s;
  const wrap = document.createElement("span");
  let linkedAny = false;
  parts.forEach((part, idx) => {
    if (idx > 0) wrap.append(document.createTextNode(sep));
    const m = part.match(/^([^(:]+?)(\s*[(:].*)$/);
    const cand = m ? m[1].trim() : part;
    const tail = m ? m[2] : "";
    const el = createRuleLink(cand, cand, { profile, session });
    if (el.nodeType === 1) {
      linkedAny = true;
      wrap.append(el);
      if (tail) wrap.append(document.createTextNode(tail));
    } else {
      const pm = part.match(/^(.*?)\(([^()]+)\)(\.?)$/);
      const pEl = pm ? createRuleLink(pm[2].trim(), pm[2].trim(), { profile, session }) : null;
      if (pEl && pEl.nodeType === 1) {
        linkedAny = true;
        wrap.append(document.createTextNode(pm[1] + "("), pEl, document.createTextNode(")" + (pm[3] || "")));
      } else {
        wrap.append(document.createTextNode(part));
      }
    }
  });
  return linkedAny ? wrap : s;
}

function renderSituationalStrip(container, items, profile, session) {
  if (!container) return;
  container.replaceChildren();
  if (getHideSituationalPills()) {
    container.hidden = true;
    return;
  }
  const list = Array.isArray(items) ? items : [];
  container.hidden = !list.length;
  if (!list.length) return;
  appendText(container, "span", "Situational").className = "situationalLabel";
  for (const item of list) {
    const btn = appendText(container, "button", item.label);
    btn.type = "button";
    btn.className = "situationalPill" + (item.tone === "adv" ? " is-adv" : item.tone === "disadv" ? " is-disadv" : "");
    btn.setAttribute("aria-haspopup", "dialog");
    btn.addEventListener("click", ev => {
      const srcVal = (item.sources && item.sources.length && typeof renderSourceLinks === "function")
        ? renderSourceLinks(item.sources, { separator: ", ", profile, session })
        : (item.sources || []).map(s => s.name).join(", ");
      showMathPopover(ev.currentTarget, item.label, [
        ["Applies to", item.appliesTo || ""],
        ["Rule", item.detail || ""],
        ["Source", srcVal]
      ]);
    });
  }
}

if (typeof document !== "undefined") {
  hydrateStaticUiIcons(document);
  if (typeof document.addEventListener === "function") {
    document.addEventListener("DOMContentLoaded", () => hydrateStaticUiIcons(document));
  }
}
