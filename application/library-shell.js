/* ============================================================================
   Pass M7p.39n: Unified Library Shell & Taxonomy-Tree Renderer
   Shared lazy-loaded module (excluded from index.html, precached in sw.js)
   providing locked common terminology, N-level taxonomy-tree engine & DOM
   renderers, breadcrumb navigation, empty-state recovery, pagination,
   focus preservation, and uniform [Title + Metadata Pills + Summary | Action]
   row formatting across all SW5e rule-element & statblock libraries.
   Zero info-circle icons; zero forbidden title= attributes; pure CSS custom properties.
   ============================================================================ */

const LIBRARY_SHELL_COPY = Object.freeze({
  hideCategories: "Hide categories",
  showCategories: "Show categories",
  reset: "Reset",
  up: "\u2190 Up",
  availableHeader: "Available",
  prereqsNotMetHeader: "Prerequisites Not Met",
  clearFilters: "Clear filters",
  searchAll: "Search all",
  previous: "Previous",
  next: "Next",
  noCategoriesMatch: "No categories match the active filters."
});

function _libNormalizeDomain(domainPlural) {
  const clean = String(domainPlural || "items").trim().toLowerCase();
  return clean || "items";
}

function _libCapitalize(str) {
  const s = String(str || "").trim();
  return s ? (s.charAt(0).toUpperCase() + s.slice(1)) : "";
}

function getLibraryShellStrings(domainPlural, domainSingularTitle = "") {
  const plural = _libNormalizeDomain(domainPlural);
  const titlePrefix = String(domainSingularTitle || "").trim()
    || _libCapitalize(plural.endsWith("s") ? plural.slice(0, -1) : plural);
  return Object.freeze({
    domainPlural: plural,
    title: `${titlePrefix} library`,
    searchPlaceholder: `Search ${plural}\u2026`,
    hideCategories: LIBRARY_SHELL_COPY.hideCategories,
    showCategories: LIBRARY_SHELL_COPY.showCategories,
    reset: LIBRARY_SHELL_COPY.reset,
    up: LIBRARY_SHELL_COPY.up,
    allRoot: `All ${plural}`,
    availableHeader: LIBRARY_SHELL_COPY.availableHeader,
    prereqsNotMetHeader: LIBRARY_SHELL_COPY.prereqsNotMetHeader,
    clearFilters: LIBRARY_SHELL_COPY.clearFilters,
    searchAll: LIBRARY_SHELL_COPY.searchAll,
    previous: LIBRARY_SHELL_COPY.previous,
    next: LIBRARY_SHELL_COPY.next
  });
}

function formatLibraryShowingCount(shown, total, domainPlural = "items") {
  const s = Math.max(0, Number(shown) || 0);
  const t = Math.max(0, Number(total) || 0);
  const domain = _libNormalizeDomain(domainPlural);
  return `Showing ${s} of ${t} ${domain}`;
}

function formatLibraryPageLabel(pageIndex, totalPages) {
  const total = Math.max(1, Number(totalPages) || 1);
  const current = Math.min(total, Math.max(1, (Number(pageIndex) || 0) + 1));
  return `Page ${current} of ${total}`;
}

/* ── Pure N-Level Taxonomy Tree Engine ─────────────────────────────────────── */

function libraryPathKey(pathArr) {
  if (!Array.isArray(pathArr)) return "";
  return pathArr.map(s => String(s || "").trim()).filter(Boolean).join(" > ");
}

function ensureLibraryPathExpanded(expandedPaths, pathArr) {
  if (!(expandedPaths instanceof Set)) return;
  const segs = Array.isArray(pathArr)
    ? pathArr.map(s => String(s || "").trim()).filter(Boolean)
    : [];
  for (let i = 1; i <= segs.length; i++) {
    expandedPaths.add(libraryPathKey(segs.slice(0, i)));
  }
}

function buildLibraryTaxonomyTree(items, opts = {}) {
  const list = Array.isArray(items) ? items : [];
  const rootLabel = String(opts.rootLabel || "All items").trim() || "All items";
  const getPath = typeof opts.getPath === "function"
    ? opts.getPath
    : (it => (Array.isArray(it?.taxonomyPath) ? it.taxonomyPath : []));
  const compareChildren = typeof opts.compareChildren === "function"
    ? opts.compareChildren
    : ((_parentName, _depth, a, b) => a.name.localeCompare(b.name));

  const rootMap = { name: rootLabel, path: [], depth: 0, count: 0, childMap: new Map() };

  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    if (typeof opts.filterEntry === "function" && !opts.filterEntry(item)) continue;
    rootMap.count += 1;
    const rawSegs = getPath(item);
    const segments = Array.isArray(rawSegs)
      ? rawSegs.map(s => String(s || "").trim()).filter(Boolean)
      : [];
    let cur = rootMap;
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      if (!cur.childMap.has(seg)) {
        cur.childMap.set(seg, {
          name: seg,
          path: segments.slice(0, i + 1),
          depth: i + 1,
          count: 0,
          childMap: new Map()
        });
      }
      cur = cur.childMap.get(seg);
      cur.count += 1;
    }
  }

  function finalize(rawNode) {
    const entries = [...rawNode.childMap.values()];
    entries.sort((a, b) => compareChildren(rawNode.name, rawNode.depth, a, b));
    const children = entries.map(finalize);
    return {
      name: rawNode.name,
      path: rawNode.path,
      depth: rawNode.depth,
      count: rawNode.count,
      isLeaf: children.length === 0,
      children
    };
  }

  return finalize(rootMap);
}

function findLibraryTreeNode(tree, pathArr = []) {
  if (!tree) return null;
  const safePath = Array.isArray(pathArr)
    ? pathArr.map(s => String(s || "").trim()).filter(Boolean)
    : [];
  let cur = tree;
  for (const seg of safePath) {
    const next = (cur.children || []).find(c => c.name === seg);
    if (!next) return null;
    cur = next;
  }
  return cur;
}

function resolveLibraryTreeNode(tree, pathArr = []) {
  const safePath = Array.isArray(pathArr)
    ? pathArr.map(s => String(s || "").trim()).filter(Boolean)
    : [];
  let node = tree || null;
  let parentNode = null;
  const validPath = [];
  const breadcrumbs = [{
    label: tree?.name || "All items",
    path: [],
    count: tree ? tree.count : 0,
    isCurrent: false
  }];

  for (const seg of safePath) {
    const next = (node?.children || []).find(c => c.name === seg);
    if (!next) break;
    parentNode = node;
    node = next;
    validPath.push(seg);
    breadcrumbs.push({
      label: next.name,
      path: next.path.slice(),
      count: next.count,
      isCurrent: false
    });
  }

  if (breadcrumbs.length) breadcrumbs[breadcrumbs.length - 1].isCurrent = true;
  return { node, parentNode, validPath, breadcrumbs };
}

/* ── Shared DOM Renderers ──────────────────────────────────────────────────── */

function _libAppend(parent, tag, text) {
  if (typeof appendText === "function") return appendText(parent, tag, text);
  const el = document.createElement(tag);
  if (text !== undefined && text !== null && text !== "") el.textContent = String(text);
  parent.append(el);
  return el;
}

function syncLibrarySidebarVisibility(opts = {}) {
  const collapsed = Boolean(opts.collapsed);
  if (opts.splitEl) opts.splitEl.dataset.sidebarCollapsed = String(collapsed);
  if (opts.sidebarEl) opts.sidebarEl.hidden = collapsed;
  if (opts.toggleBtn) {
    opts.toggleBtn.setAttribute("aria-expanded", String(!collapsed));
    opts.toggleBtn.classList.toggle("is-active", !collapsed);
    opts.toggleBtn.textContent = collapsed
      ? LIBRARY_SHELL_COPY.showCategories
      : LIBRARY_SHELL_COPY.hideCategories;
  }
}

function renderLibraryBreadcrumbs(crumbNavEl, opts = {}) {
  const resolved = opts.resolved;
  if (!resolved) return;
  const filteredTree = opts.filteredTree || null;
  const upBtn = opts.upBtn || null;
  const barEl = opts.barEl || (opts.hideAtRoot && crumbNavEl && typeof crumbNavEl.closest === "function"
    ? crumbNavEl.closest(".itemTreeBreadcrumbBar")
    : null);
  const atRoot = resolved.validPath.length === 0;
  const crumbClass = opts.crumbClass || "libTreeCrumbBtn";
  const sepClass = opts.sepClass || "libTreeCrumbSep";
  const countClass = opts.countClass || "libTreeCount";

  if (opts.hideAtRoot && atRoot) {
    if (barEl) barEl.hidden = true;
    if (upBtn) {
      upBtn.textContent = LIBRARY_SHELL_COPY.up;
      upBtn.hidden = true;
    }
    if (crumbNavEl) crumbNavEl.replaceChildren();
    return;
  }

  if (barEl) barEl.hidden = false;
  if (upBtn) {
    upBtn.textContent = LIBRARY_SHELL_COPY.up;
    upBtn.hidden = atRoot;
  }

  if (!crumbNavEl) return;
  crumbNavEl.replaceChildren();
  resolved.breadcrumbs.forEach((crumb, idx) => {
    if (idx > 0) {
      const sep = document.createElement("span");
      sep.className = sepClass;
      sep.setAttribute("aria-hidden", "true");
      sep.textContent = "\u203a";
      crumbNavEl.append(sep);
    }
    const liveNode = findLibraryTreeNode(filteredTree, crumb.path);
    const liveCount = liveNode ? liveNode.count : 0;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = crumbClass + (crumb.isCurrent ? " is-current" : "");
    btn.dataset.crumbDepth = String(crumb.path.length);
    btn.dataset.crumbPath = libraryPathKey(crumb.path);
    if (crumb.isCurrent) btn.setAttribute("aria-current", "location");
    _libAppend(btn, "span", crumb.label);
    _libAppend(btn, "span", String(liveCount)).className = countClass;
    btn.addEventListener("click", () => {
      if (typeof opts.onSelectPath === "function") opts.onSelectPath(crumb.path.slice());
    });
    crumbNavEl.append(btn);
  });
}

function renderLibraryTreeSidebar(treeListEl, opts = {}) {
  if (!treeListEl || !opts.fullTree) return;
  const fullTree = opts.fullTree;
  const filteredTree = opts.filteredTree || fullTree;
  const resolved = opts.resolved || resolveLibraryTreeNode(fullTree, []);
  const expandedPaths = opts.expandedPaths instanceof Set ? opts.expandedPaths : new Set();
  const hasActiveSearch = Boolean(opts.hasActiveSearch);

  const nodeClass = opts.nodeClass || "itemTreeNodeBtn";
  const rootClass = opts.rootClass || "itemTreeRootBtn";
  const groupClass = opts.groupClass || "itemTreeGroup";
  const itemClass = opts.itemClass || "itemTreeItem";
  const rowClass = opts.rowClass || "itemTreeRow";
  const expanderClass = opts.expanderClass || "itemTreeExpanderBtn";
  const spacerClass = opts.spacerClass || "itemTreeLeafSpacer";
  const labelClass = opts.labelClass || "itemTreeNodeLabel";
  const countClass = opts.countClass || "itemTreeCount";
  const emptyHintClass = opts.emptyHintClass || "muted itemTreeEmptyHint";

  treeListEl.replaceChildren();
  const activeKey = libraryPathKey(resolved.validPath);

  const rootBtn = document.createElement("button");
  rootBtn.type = "button";
  rootBtn.className = `${nodeClass} ${rootClass}` + (activeKey === "" ? " is-active" : "");
  rootBtn.dataset.treePath = "";
  rootBtn.dataset.treeSegment = fullTree.name;
  rootBtn.dataset.treeDepth = "0";
  rootBtn.dataset.treeLeaf = "false";
  rootBtn.setAttribute("aria-pressed", String(activeKey === ""));
  _libAppend(rootBtn, "span", fullTree.name).className = labelClass;
  _libAppend(rootBtn, "span", String(filteredTree ? filteredTree.count : 0)).className = countClass;
  rootBtn.addEventListener("click", () => {
    if (typeof opts.onSelectRoot === "function") opts.onSelectRoot();
  });
  treeListEl.append(rootBtn);

  let shownTopBranches = 0;
  function renderBranch(nodes, depth) {
    const ul = document.createElement("ul");
    ul.className = groupClass;
    ul.dataset.depth = String(depth);
    let rendered = 0;
    for (const child of nodes) {
      const liveNode = findLibraryTreeNode(filteredTree, child.path);
      const liveCount = liveNode ? liveNode.count : 0;
      const pathKey = libraryPathKey(child.path);
      const isSelected = pathKey === activeKey;
      const isAncestor = Boolean(activeKey && activeKey.startsWith(pathKey + " > "));
      if (hasActiveSearch && liveCount === 0 && !isSelected && !isAncestor) continue;

      const li = document.createElement("li");
      li.className = itemClass;
      const row = document.createElement("div");
      row.className = rowClass;

      const isExpanded = !child.isLeaf && expandedPaths.has(pathKey);
      if (!child.isLeaf) {
        const expBtn = document.createElement("button");
        expBtn.type = "button";
        expBtn.className = expanderClass + (isExpanded ? " is-expanded" : "");
        expBtn.dataset.treeExpanderPath = pathKey;
        expBtn.setAttribute("aria-expanded", String(isExpanded));
        expBtn.setAttribute("aria-label", (isExpanded ? "Collapse " : "Expand ") + child.name);
        const glyph = document.createElement("span");
        glyph.setAttribute("aria-hidden", "true");
        glyph.textContent = isExpanded ? "\u25be" : "\u25b8";
        expBtn.append(glyph);
        expBtn.addEventListener("click", () => {
          if (typeof opts.onToggleExpand === "function") opts.onToggleExpand(pathKey);
        });
        row.append(expBtn);
      } else {
        const spacer = document.createElement("span");
        spacer.className = spacerClass;
        spacer.setAttribute("aria-hidden", "true");
        row.append(spacer);
      }

      const nodeBtn = document.createElement("button");
      nodeBtn.type = "button";
      nodeBtn.className = nodeClass
        + (child.isLeaf ? " is-leaf" : " is-branch")
        + (isSelected ? " is-active" : "")
        + (!isSelected && isAncestor ? " is-ancestor" : "");
      nodeBtn.dataset.treePath = pathKey;
      nodeBtn.dataset.treeSegment = child.name;
      nodeBtn.dataset.treeDepth = String(child.depth);
      nodeBtn.dataset.treeLeaf = String(child.isLeaf);
      nodeBtn.setAttribute("aria-pressed", String(isSelected));
      _libAppend(nodeBtn, "span", child.name).className = labelClass;
      _libAppend(nodeBtn, "span", String(liveCount)).className = countClass;
      nodeBtn.addEventListener("click", () => {
        if (typeof opts.onSelectNode === "function") opts.onSelectNode(child, isSelected, pathKey);
      });
      row.append(nodeBtn);
      li.append(row);

      if (!child.isLeaf && isExpanded) {
        const childUl = renderBranch(child.children, depth + 1);
        if (childUl) li.append(childUl);
      }
      ul.append(li);
      rendered += 1;
    }
    if (depth === 1) shownTopBranches = rendered;
    return rendered > 0 ? ul : null;
  }

  const rootUl = renderBranch(fullTree.children || [], 1);
  if (rootUl) treeListEl.append(rootUl);
  if (shownTopBranches === 0) {
    _libAppend(treeListEl, "p", opts.emptyHint || LIBRARY_SHELL_COPY.noCategoriesMatch).className = emptyHintClass;
  }
}

function renderLibraryBranchStrip(branchesEl, opts = {}) {
  if (!branchesEl || !opts.resolved) return;
  const resolved = opts.resolved;
  const filteredTree = opts.filteredTree || null;
  const hasNonPathFilters = Boolean(opts.hasNonPathFilters);

  const btnClass = opts.btnClass || "sbTreeBranchBtn";
  const labelClass = opts.labelClass || "sbTreeBranchLabel";
  const countClass = opts.countClass || "sbTreeCount";
  const chevronClass = opts.chevronClass || "sbTreeChevron";
  const emptyHintClass = opts.emptyHintClass || "muted sbTreeEmptyHint";

  branchesEl.replaceChildren();
  const isLeafActive = Boolean(resolved.node && resolved.node.isLeaf && resolved.parentNode);
  const displayParent = isLeafActive ? resolved.parentNode : resolved.node;
  const rawChildren = displayParent ? displayParent.children : [];

  branchesEl.setAttribute(
    "aria-label",
    isLeafActive
      ? `Subcategories in ${displayParent.name}`
      : (resolved.validPath.length === 0
        ? (opts.rootAriaLabel || "Browse categories")
        : `Subcategories in ${resolved.node.name}`)
  );

  let shownCount = 0;
  for (const child of rawChildren) {
    const liveChild = findLibraryTreeNode(filteredTree, child.path);
    const liveCount = liveChild ? liveChild.count : 0;
    const isSelectedLeaf = isLeafActive && child.name === resolved.node.name;
    if (hasNonPathFilters && liveCount === 0 && !isSelectedLeaf) continue;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = btnClass + (child.isLeaf ? " is-leaf" : " is-branch") + (isSelectedLeaf ? " is-active" : "");
    btn.dataset.treeSegment = child.name;
    btn.dataset.treePath = libraryPathKey(child.path);
    btn.dataset.treeDepth = String(child.depth);
    btn.dataset.treeLeaf = String(child.isLeaf);
    if (child.depth === 1 && opts.depth1DataAttr) btn.dataset[opts.depth1DataAttr] = child.name;
    if (child.isLeaf) btn.setAttribute("aria-pressed", String(isSelectedLeaf));

    _libAppend(btn, "span", child.name).className = labelClass;
    _libAppend(btn, "span", String(liveCount)).className = countClass;
    if (!child.isLeaf) {
      const chev = _libAppend(btn, "span", "\u203a");
      chev.className = chevronClass;
      chev.setAttribute("aria-hidden", "true");
    }

    btn.addEventListener("click", () => {
      if (typeof opts.onSelectBranch === "function") {
        opts.onSelectBranch(child, isSelectedLeaf, resolved.parentNode);
      }
    });
    branchesEl.append(btn);
    shownCount += 1;
  }

  if (shownCount === 0) {
    _libAppend(branchesEl, "span", opts.emptyHint || LIBRARY_SHELL_COPY.noCategoriesMatch).className = emptyHintClass;
  }
}

function renderLibrarySectionHeader(containerEl, kind = "available") {
  if (!containerEl) return null;
  const label = kind === "locked"
    ? LIBRARY_SHELL_COPY.prereqsNotMetHeader
    : LIBRARY_SHELL_COPY.availableHeader;
  const h = _libAppend(containerEl, "h3", label);
  h.className = "libSectionHeading";
  return h;
}

function renderLibraryEmptyState(containerEl, opts = {}) {
  if (!containerEl) return null;
  const domain = _libNormalizeDomain(opts.domainPlural);
  const wrap = document.createElement("div");
  wrap.className = opts.wrapClass || "libEmptyState";
  const msgText = opts.message || `No ${domain} match your current category and filters.`;
  _libAppend(wrap, "p", msgText).className = opts.messageClass || "muted";

  const actions = document.createElement("div");
  actions.className = "libEmptyActions";
  let hasAction = false;

  if (opts.canSearchAll && typeof opts.onSearchAll === "function") {
    const countSuffix = Number(opts.outsidePathCount) > 0 ? ` (${opts.outsidePathCount})` : "";
    const widenBtn = _libAppend(actions, "button", LIBRARY_SHELL_COPY.searchAll + countSuffix);
    widenBtn.type = "button";
    if (opts.widenBtnId) widenBtn.id = opts.widenBtnId;
    widenBtn.className = "libEmptyActionBtn";
    widenBtn.addEventListener("click", opts.onSearchAll);
    hasAction = true;
  }

  if (opts.canClearFilters && typeof opts.onClearFilters === "function") {
    const clearBtn = _libAppend(actions, "button", LIBRARY_SHELL_COPY.clearFilters);
    clearBtn.type = "button";
    if (opts.clearBtnId) clearBtn.id = opts.clearBtnId;
    clearBtn.className = "libEmptyActionBtn";
    clearBtn.addEventListener("click", opts.onClearFilters);
    hasAction = true;
  }

  if (hasAction) wrap.append(actions);
  containerEl.append(wrap);
  return wrap;
}

function renderLibraryPagination(opts = {}) {
  const totalFiltered = Math.max(0, Number(opts.totalFiltered) || 0);
  const totalCatalog = Math.max(totalFiltered, Number(opts.totalCatalog) || totalFiltered);
  const page = Math.max(0, Number(opts.page) || 0);
  const totalPages = Math.max(1, Number(opts.totalPages) || 1);
  const domainPlural = _libNormalizeDomain(opts.domainPlural);

  const showingText = formatLibraryShowingCount(totalFiltered, totalCatalog, domainPlural);
  const pageText = formatLibraryPageLabel(page, totalPages);

  if (opts.countEl) {
    opts.countEl.textContent = showingText;
  }
  if (opts.statusEl) {
    opts.statusEl.textContent = showingText;
  }
  if (opts.pageLabelEl) {
    opts.pageLabelEl.textContent = pageText;
    opts.pageLabelEl.hidden = totalPages < 2;
  }
  if (opts.navEl) {
    opts.navEl.hidden = totalPages < 2;
  }
  if (opts.prevBtn) {
    opts.prevBtn.textContent = LIBRARY_SHELL_COPY.previous;
    opts.prevBtn.disabled = page <= 0;
    if (opts.describedById) {
      if (opts.prevBtn.disabled) opts.prevBtn.setAttribute("aria-describedby", opts.describedById);
      else opts.prevBtn.removeAttribute("aria-describedby");
    }
  }
  if (opts.nextBtn) {
    opts.nextBtn.textContent = LIBRARY_SHELL_COPY.next;
    opts.nextBtn.disabled = page >= totalPages - 1;
    if (opts.describedById) {
      if (opts.nextBtn.disabled) opts.nextBtn.setAttribute("aria-describedby", opts.describedById);
      else opts.nextBtn.removeAttribute("aria-describedby");
    }
  }
  return { showingText, pageText };
}

/* ── Uniform [Title + Metadata Pills + Summary | Right Action] Row Builder ─── */

function createLibraryRow(containerEl, opts = {}) {
  const row = document.createElement("div");
  row.className = opts.rowClass || "item catalogItem libRow";
  if (opts.role) row.setAttribute("role", opts.role);
  if (opts.dataset && typeof opts.dataset === "object") {
    for (const [k, v] of Object.entries(opts.dataset)) {
      if (v !== undefined && v !== null) row.dataset[k] = String(v);
    }
  }

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = opts.triggerClass || "rowTrigger libRowTrigger";
  if (opts.ariaPressed !== undefined && opts.ariaPressed !== null) {
    trigger.setAttribute("aria-pressed", String(Boolean(opts.ariaPressed)));
  }

  const topLine = document.createElement("span");
  topLine.className = opts.topLineClass || "libRowTop";
  const titleEl = document.createElement(opts.titleTag || "b");
  titleEl.className = "libRowTitle";
  titleEl.textContent = String(opts.title || "");
  topLine.append(titleEl);

  const pills = Array.isArray(opts.pills) ? opts.pills.filter(p => p && String(p.label || "").trim()) : [];
  if (pills.length) {
    const pillWrap = document.createElement("span");
    pillWrap.className = "libRowPills";
    for (const pill of pills) {
      const span = document.createElement("span");
      const tone = pill.tone ? ` is-${pill.tone}` : "";
      span.className = (pill.className || "libMetaPill") + tone;
      span.textContent = String(pill.label).trim();
      pillWrap.append(span);
    }
    topLine.append(pillWrap);
  }
  trigger.append(topLine);

  if (opts.summary) {
    const sub = document.createElement("small");
    sub.className = opts.summaryClass || "muted";
    sub.textContent = String(opts.summary);
    trigger.append(sub);
  }

  if (typeof opts.onInspect === "function") {
    trigger.addEventListener("click", opts.onInspect);
  }
  row.append(trigger);

  const actions = document.createElement("div");
  actions.className = opts.actionsClass || "rowActions";
  row.append(actions);

  if (containerEl) containerEl.append(row);
  return { row, trigger, actions };
}

/* ── Shared Keyboard Focus Capture & Restoration ───────────────────────────── */

function captureLibraryFocus(dlg, opts = {}) {
  const ae = typeof document !== "undefined" ? document.activeElement : null;
  if (!dlg || !dlg.open || !ae || !dlg.contains(ae)) return null;
  const ignoreIds = opts.ignoreIds instanceof Set ? opts.ignoreIds : null;
  if (ignoreIds && ae.id && ignoreIds.has(ae.id)) return null;
  if (typeof opts.customCapture === "function") {
    const custom = opts.customCapture(ae);
    if (custom) return custom;
  }
  if (opts.treeNodeClass && ae.classList?.contains(opts.treeNodeClass)) {
    return { kind: "treeNode", path: ae.dataset.treePath || "" };
  }
  if (opts.treeExpanderClass && ae.classList?.contains(opts.treeExpanderClass)) {
    return { kind: "treeExpander", path: ae.dataset.treeExpanderPath || "" };
  }
  if (opts.treeBranchClass && ae.classList?.contains(opts.treeBranchClass)) {
    return { kind: "treeBranch", path: ae.dataset.treePath || "", leaf: ae.dataset.treeLeaf === "true" };
  }
  if (opts.crumbClass && ae.classList?.contains(opts.crumbClass)) {
    return { kind: "treeCrumb", path: ae.dataset.crumbPath || "" };
  }
  if (ae.id) return { kind: "id", id: ae.id };
  return null;
}

function restoreLibraryFocus(dlg, focusInfo, opts = {}) {
  if (!focusInfo || !dlg || !dlg.open) return;
  const tryFocus = el => (typeof focusVisibleElement === "function")
    ? focusVisibleElement(el)
    : Boolean(el && el.isConnected && !el.hidden && !el.disabled && typeof el.focus === "function" && (el.focus({ preventScroll: true }), document.activeElement === el));
  const esc = v => (typeof escapeCssAttrValue === "function")
    ? escapeCssAttrValue(v)
    : String(v).replace(/["\\]/g, "\\$&");
  const fallbackSearch = () => opts.searchId ? tryFocus(getElementById(opts.searchId)) : false;
  const crumbSel = opts.crumbClass ? `.${opts.crumbClass}` : ".libTreeCrumbBtn";

  if (typeof opts.customRestore === "function" && opts.customRestore(focusInfo, tryFocus, esc)) {
    return;
  }
  if (focusInfo.kind === "treeNode" && opts.treeNodeClass) {
    if (tryFocus(dlg.querySelector(`.${opts.treeNodeClass}[data-tree-path="${esc(focusInfo.path)}"]`))) return;
    if (tryFocus(dlg.querySelector(`.${opts.treeNodeClass}.is-active`))) return;
    if (tryFocus(dlg.querySelector(`${crumbSel}.is-current`))) return;
    fallbackSearch();
    return;
  }
  if (focusInfo.kind === "treeExpander" && opts.treeExpanderClass) {
    if (tryFocus(dlg.querySelector(`.${opts.treeExpanderClass}[data-tree-expander-path="${esc(focusInfo.path)}"]`))) return;
    if (opts.treeNodeClass && tryFocus(dlg.querySelector(`.${opts.treeNodeClass}[data-tree-path="${esc(focusInfo.path)}"]`))) return;
    fallbackSearch();
    return;
  }
  if (focusInfo.kind === "treeBranch" && opts.treeBranchClass) {
    if (focusInfo.leaf && tryFocus(dlg.querySelector(`.${opts.treeBranchClass}[data-tree-path="${esc(focusInfo.path)}"]`))) return;
    if (tryFocus(dlg.querySelector(`.${opts.treeBranchClass}`))) return;
    if (tryFocus(dlg.querySelector(`${crumbSel}.is-current`))) return;
    fallbackSearch();
    return;
  }
  if (focusInfo.kind === "treeCrumb") {
    if (tryFocus(dlg.querySelector(`${crumbSel}[data-crumb-path="${esc(focusInfo.path)}"]`))) return;
    if (tryFocus(dlg.querySelector(`${crumbSel}.is-current`))) return;
    fallbackSearch();
    return;
  }
  if (focusInfo.kind === "id") {
    if (tryFocus(getElementById(focusInfo.id))) return;
    if (opts.upIds && opts.upIds.includes(focusInfo.id)) {
      if (tryFocus(dlg.querySelector(`${crumbSel}.is-current`))) return;
    } else if (opts.prevPageId && focusInfo.id === opts.prevPageId && opts.nextPageId) {
      if (tryFocus(getElementById(opts.nextPageId))) return;
    } else if (opts.nextPageId && focusInfo.id === opts.nextPageId && opts.prevPageId) {
      if (tryFocus(getElementById(opts.prevPageId))) return;
    }
    fallbackSearch();
  }
}


/* ── Pass M7p.39n.2: Reusable Multi-Select Tag / Property Facet Filter ─────── */

function _libFacetNorm(value) {
  if (typeof normalizeName === "function") return normalizeName(value);
  return String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function normalizeLibraryFacetSelection(selected) {
  if (!selected) return [];
  const raw = selected instanceof Set
    ? [...selected]
    : (Array.isArray(selected) ? selected : [selected]);
  const seen = new Set();
  const out = [];
  for (const entry of raw) {
    const clean = String(entry || "").trim();
    if (!clean) continue;
    const dedupe = clean.toLowerCase();
    if (seen.has(dedupe)) continue;
    seen.add(dedupe);
    out.push(clean);
  }
  return out;
}

function itemMatchesLibraryFacets(itemTags, selectedKeys) {
  const selected = normalizeLibraryFacetSelection(selectedKeys);
  if (!selected.length) return true;
  if (!itemTags) return false;

  let exactSet = null;
  let normSet = null;
  if (itemTags instanceof Set) {
    exactSet = itemTags;
  } else if (Array.isArray(itemTags)) {
    exactSet = new Set(itemTags);
  } else if (typeof itemTags === "object") {
    if (itemTags.keys instanceof Set) exactSet = itemTags.keys;
    else if (Array.isArray(itemTags.keys)) exactSet = new Set(itemTags.keys);
    if (itemTags.norms instanceof Set) normSet = itemTags.norms;
    else if (Array.isArray(itemTags.norms)) normSet = new Set(itemTags.norms);
  }

  if (!exactSet || exactSet.size === 0) return false;
  if (!normSet) {
    normSet = new Set();
    for (const k of exactSet) {
      const s = String(k || "");
      const colonIdx = s.indexOf(":");
      normSet.add(_libFacetNorm(colonIdx >= 0 ? s.slice(colonIdx + 1) : s));
    }
  }

  for (const sel of selected) {
    const selLower = sel.toLowerCase();
    if (exactSet.has(sel) || exactSet.has(selLower)) continue;
    if (sel.includes(":")) return false;
    const selNorm = _libFacetNorm(sel);
    if (!selNorm || !normSet.has(selNorm)) return false;
  }
  return true;
}

function buildLibraryFacetGroups(items, opts = {}) {
  const list = Array.isArray(items) ? items : [];
  const rawGroups = Array.isArray(opts.groups) ? opts.groups : [];
  const getItemKeys = typeof opts.getItemKeys === "function" ? opts.getItemKeys : (() => []);
  const selectedList = normalizeLibraryFacetSelection(opts.selectedKeys);
  const selectedSet = new Set(selectedList.map(k => k.toLowerCase()));
  const hideZeroCount = opts.hideZeroCount !== false;
  const allOptionsByKey = opts.allOptionsByKey instanceof Map ? opts.allOptionsByKey : null;
  const ambiguousNames = opts.ambiguousNames instanceof Set ? opts.ambiguousNames : new Set();

  const counts = new Map();
  for (const item of list) {
    const rawKeys = getItemKeys(item);
    const keyIter = rawKeys instanceof Set ? rawKeys : (Array.isArray(rawKeys) ? rawKeys : []);
    const seenForItem = new Set();
    for (const k of keyIter) {
      const keyStr = String(k || "").trim().toLowerCase();
      if (!keyStr || seenForItem.has(keyStr)) continue;
      seenForItem.add(keyStr);
      counts.set(keyStr, (counts.get(keyStr) || 0) + 1);
    }
  }

  const outGroups = [];
  const optionLookup = new Map();
  let totalAvailable = 0;

  for (const grp of rawGroups) {
    if (!grp || !Array.isArray(grp.options)) continue;
    const grpId = String(grp.id || "").trim();
    const grpLabel = String(grp.label || "").trim();
    const grpShortLabel = String(grp.shortLabel || grpLabel).trim();
    const visibleOptions = [];

    for (const opt of grp.options) {
      if (!opt || !opt.key) continue;
      const key = String(opt.key).trim().toLowerCase();
      const label = String(opt.label || opt.name || opt.key).trim();
      const count = counts.get(key) || 0;
      const selected = selectedSet.has(key);
      const isAmbiguous = ambiguousNames.has(_libFacetNorm(label));
      const chipLabel = (isAmbiguous && grpShortLabel) ? (label + " (" + grpShortLabel + ")") : label;
      const record = {
        key,
        label,
        chipLabel,
        groupId: grpId,
        groupLabel: grpLabel,
        count,
        selected
      };
      optionLookup.set(key, record);
      if (hideZeroCount && count === 0 && !selected) continue;
      visibleOptions.push(record);
    }

    if (visibleOptions.length) {
      totalAvailable += visibleOptions.length;
      outGroups.push({
        id: grpId,
        label: grpLabel,
        shortLabel: grpShortLabel,
        options: visibleOptions
      });
    }
  }

  const selectedOptions = [];
  for (const rawKey of selectedList) {
    const key = rawKey.toLowerCase();
    const found = optionLookup.get(key) || (allOptionsByKey ? allOptionsByKey.get(key) : null);
    if (found) {
      selectedOptions.push({
        key: found.key,
        label: found.label,
        chipLabel: found.chipLabel || found.label,
        groupId: found.groupId || "",
        groupLabel: found.groupLabel || "",
        count: counts.get(found.key) || 0,
        selected: true
      });
    } else {
      const colonIdx = rawKey.indexOf(":");
      const fallbackLabel = colonIdx >= 0 ? rawKey.slice(colonIdx + 1) : rawKey;
      selectedOptions.push({
        key,
        label: fallbackLabel,
        chipLabel: fallbackLabel,
        groupId: "",
        groupLabel: "",
        count: counts.get(key) || 0,
        selected: true
      });
    }
  }

  return {
    groups: outGroups,
    totalAvailable,
    selectedOptions
  };
}

function createLibraryFacetFilterController(opts = {}) {
  const triggerBtn = opts.triggerBtn || null;
  const panelEl = opts.panelEl || null;
  const chipsEl = opts.chipsEl || null;
  const dialogEl = opts.dialogEl || null;
  const baseLabel = String(opts.label || "Properties").trim() || "Properties";
  const searchPlaceholder = String(opts.searchPlaceholder || "Filter properties…");
  const emptyMessage = String(opts.emptyMessage || "No matching properties.");
  const onChange = typeof opts.onChange === "function" ? opts.onChange : (() => {});

  let open = false;
  let searchQuery = "";
  let currentSelected = [];
  let lastFacetData = { groups: [], totalAvailable: 0, selectedOptions: [] };

  let searchInput = null;
  let clearPanelBtn = null;
  let doneBtn = null;
  let groupsWrap = null;

  function _ensurePanelStructure() {
    if (!panelEl || searchInput) return;
    panelEl.replaceChildren();
    const header = document.createElement("div");
    header.className = "libFacetPanelHeader";

    searchInput = document.createElement("input");
    searchInput.type = "search";
    searchInput.className = "libFacetSearchInput";
    searchInput.placeholder = searchPlaceholder;
    searchInput.setAttribute("aria-label", searchPlaceholder.replace(/…$/, ""));
    searchInput.autocomplete = "off";
    searchInput.addEventListener("input", () => {
      searchQuery = searchInput.value.trim().toLowerCase();
      _renderGroupsOnly();
    });
    header.append(searchInput);

    clearPanelBtn = document.createElement("button");
    clearPanelBtn.type = "button";
    clearPanelBtn.className = "libFacetClearBtn";
    clearPanelBtn.textContent = "Clear";
    clearPanelBtn.hidden = true;
    clearPanelBtn.addEventListener("click", () => {
      if (currentSelected.length) {
        onChange([]);
      }
    });
    header.append(clearPanelBtn);

    doneBtn = document.createElement("button");
    doneBtn.type = "button";
    doneBtn.className = "libFacetDoneBtn";
    doneBtn.textContent = "Done";
    doneBtn.addEventListener("click", () => {
      setOpen(false, { restoreFocus: true });
    });
    header.append(doneBtn);

    panelEl.append(header);

    groupsWrap = document.createElement("div");
    groupsWrap.className = "libFacetGroupsWrap";
    panelEl.append(groupsWrap);
  }

  function _toggleKey(key) {
    const keyLower = String(key || "").trim().toLowerCase();
    if (!keyLower) return;
    const exists = currentSelected.some(k => k.toLowerCase() === keyLower);
    const next = exists
      ? currentSelected.filter(k => k.toLowerCase() !== keyLower)
      : [...currentSelected, keyLower];
    onChange(next);
  }

  function _renderGroupsOnly() {
    if (!groupsWrap) return;
    groupsWrap.replaceChildren();
    const groups = Array.isArray(lastFacetData?.groups) ? lastFacetData.groups : [];
    const showGroupHeadings = groups.length > 0;
    let renderedCount = 0;

    for (const grp of groups) {
      const matchingOpts = searchQuery
        ? grp.options.filter(o => o.label.toLowerCase().includes(searchQuery))
        : grp.options;
      if (!matchingOpts.length) continue;

      const section = document.createElement("div");
      section.className = "libFacetGroup";
      section.dataset.facetGroup = grp.id || "";

      if (showGroupHeadings && grp.label) {
        const heading = _libAppend(section, "div", grp.label);
        heading.className = "libFacetGroupHeading";
      }

      const grid = document.createElement("div");
      grid.className = "libFacetOptionGrid";
      grid.setAttribute("role", "group");
      if (grp.label) grid.setAttribute("aria-label", grp.label);

      for (const opt of matchingOpts) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "libFacetOptionBtn" + (opt.selected ? " is-selected" : "");
        btn.dataset.facetKey = opt.key;
        btn.setAttribute("aria-pressed", String(Boolean(opt.selected)));
        _libAppend(btn, "span", opt.label).className = "libFacetOptionLabel";
        _libAppend(btn, "span", String(opt.count)).className = "libFacetOptionCount";
        btn.addEventListener("click", () => _toggleKey(opt.key));
        grid.append(btn);
        renderedCount += 1;
      }

      section.append(grid);
      groupsWrap.append(section);
    }

    if (renderedCount === 0) {
      const hint = _libAppend(groupsWrap, "p", emptyMessage);
      hint.className = "muted libFacetEmptyHint";
    }
  }

  function _renderChips() {
    if (!chipsEl) return;
    chipsEl.replaceChildren();
    const selectedOpts = Array.isArray(lastFacetData?.selectedOptions) ? lastFacetData.selectedOptions : [];
    chipsEl.hidden = selectedOpts.length === 0;
    if (!selectedOpts.length) return;

    const multiGroupSelected = new Set(selectedOpts.map(o => o.groupId).filter(Boolean)).size > 1;
    for (const opt of selectedOpts) {
      const displayLabel = multiGroupSelected ? (opt.chipLabel || opt.label) : opt.label;
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "libActiveFacetChip";
      chip.dataset.facetKey = opt.key;
      chip.setAttribute("aria-label", "Remove " + displayLabel + " property filter");
      _libAppend(chip, "span", displayLabel).className = "libActiveFacetChipLabel";
      const x = _libAppend(chip, "span", "×");
      x.className = "libActiveFacetChipRemove";
      x.setAttribute("aria-hidden", "true");
      chip.addEventListener("click", () => _toggleKey(opt.key));
      chipsEl.append(chip);
    }

    if (selectedOpts.length >= 2) {
      const clearBtn = document.createElement("button");
      clearBtn.type = "button";
      clearBtn.className = "libActiveFacetClearBtn";
      clearBtn.textContent = "Clear";
      clearBtn.setAttribute("aria-label", "Clear all property filters");
      clearBtn.addEventListener("click", () => onChange([]));
      chipsEl.append(clearBtn);
    }
  }

  function _syncTrigger() {
    if (!triggerBtn) return;
    const count = currentSelected.length;
    const hasAny = (lastFacetData?.totalAvailable || 0) > 0 || count > 0;
    if (!hasAny && open) {
      open = false;
      if (panelEl) panelEl.hidden = true;
    }
    triggerBtn.hidden = !hasAny;
    triggerBtn.textContent = count > 0 ? (baseLabel + " (" + count + ")") : baseLabel;
    triggerBtn.classList.toggle("is-active", count > 0 || open);
    triggerBtn.setAttribute("aria-expanded", String(open));
  }

  function setOpen(nextOpen, { restoreFocus = false } = {}) {
    const wantOpen = Boolean(nextOpen);
    if (wantOpen && (lastFacetData?.totalAvailable || 0) === 0 && currentSelected.length === 0) {
      open = false;
      if (panelEl) panelEl.hidden = true;
      _syncTrigger();
      return;
    }
    open = wantOpen;
    if (open) {
      _ensurePanelStructure();
      if (panelEl) panelEl.hidden = false;
      if (clearPanelBtn) clearPanelBtn.hidden = currentSelected.length === 0;
      _renderGroupsOnly();
      if (searchInput) searchInput.focus({ preventScroll: true });
    } else {
      if (panelEl) panelEl.hidden = true;
      if (restoreFocus && triggerBtn && !triggerBtn.hidden) {
        triggerBtn.focus({ preventScroll: true });
      }
    }
    _syncTrigger();
  }

  function render(state = {}) {
    currentSelected = normalizeLibraryFacetSelection(state.selectedKeys);
    lastFacetData = state.facetData || { groups: [], totalAvailable: 0, selectedOptions: [] };
    _syncTrigger();
    _renderChips();
    if (open && panelEl) {
      _ensurePanelStructure();
      panelEl.hidden = false;
      if (clearPanelBtn) clearPanelBtn.hidden = currentSelected.length === 0;
      _renderGroupsOnly();
    } else if (panelEl) {
      panelEl.hidden = true;
    }
  }

  function reset() {
    searchQuery = "";
    if (searchInput) searchInput.value = "";
    setOpen(false, { restoreFocus: false });
  }

  if (triggerBtn) {
    triggerBtn.addEventListener("click", () => {
      setOpen(!open, { restoreFocus: open });
    });
  }

  if (dialogEl) {
    dialogEl.addEventListener("keydown", ev => {
      if (open && ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        setOpen(false, { restoreFocus: true });
      }
    });
    dialogEl.addEventListener("click", ev => {
      if (!open) return;
      const target = ev.target;
      if (!target) return;
      const path = typeof ev.composedPath === "function" ? ev.composedPath() : [];
      if (panelEl && (panelEl.contains(target) || path.includes(panelEl))) return;
      if (triggerBtn && (triggerBtn.contains(target) || path.includes(triggerBtn))) return;
      if (chipsEl && (chipsEl.contains(target) || path.includes(chipsEl))) return;
      if (target.isConnected === false) return;
      setOpen(false, { restoreFocus: false });
    });
  }

  return {
    isOpen: () => open,
    setOpen,
    close: optsClose => setOpen(false, optsClose),
    render,
    reset
  };
}

/* ── Pass M7p.39o: Power Library (#powerCatalog) Taxonomy Tree & Shell Renderer ── */

const POWER_ALIGN_ORDER = Object.freeze({ Light: 0, Universal: 1, Dark: 2 });

const POWER_LEVEL_ORDER = Object.freeze({
  "At-will": 0, "Level 1": 1, "Level 2": 2, "Level 3": 3, "Level 4": 4,
  "Level 5": 5, "Level 6": 6, "Level 7": 7, "Level 8": 8, "Level 9": 9
});
function _powerLevelRank(label) {
  return Object.prototype.hasOwnProperty.call(POWER_LEVEL_ORDER, label) ? POWER_LEVEL_ORDER[label] : 99;
}

function resolvePowerTaxonomyPath(power) {
  if (!power || typeof power !== "object") return [];
  const levelLabel = power.level ? ("Level " + power.level) : "At-will";
  const roles = typeof powerRolesOf === "function"
    ? powerRolesOf(power)
    : (Array.isArray(power.roles) ? power.roles : []);
  const primaryRole = (roles && roles[0]) || "Utility";
  if (power.type === "Force") {
    return [levelLabel, power.alignment || "Universal", primaryRole];
  }
  return [levelLabel, primaryRole];
}

function buildPowerTaxonomyTree(powers, powerType = "Force") {
  const list = Array.isArray(powers) ? powers : [];
  const rootLabel = typeof getLibraryShellStrings === "function"
    ? getLibraryShellStrings("powers").allRoot
    : "All powers";
  return buildLibraryTaxonomyTree(list, {
    rootLabel,
    getPath: entry => resolvePowerTaxonomyPath(entry && entry.p ? entry.p : entry),
    compareChildren: (_parentName, depth, a, b) => {
      if (depth === 0) {
        return _powerLevelRank(a.name) - _powerLevelRank(b.name) || a.name.localeCompare(b.name);
      }
      if (depth === 1 && powerType === "Force") {
        const ra = Object.prototype.hasOwnProperty.call(POWER_ALIGN_ORDER, a.name) ? POWER_ALIGN_ORDER[a.name] : 99;
        const rb = Object.prototype.hasOwnProperty.call(POWER_ALIGN_ORDER, b.name) ? POWER_ALIGN_ORDER[b.name] : 99;
        if (ra !== rb) return ra - rb;
      }
      return a.name.localeCompare(b.name);
    }
  });
}

function computePowerTaxonomyState(rawPowers = null, opts = {}) {
  const src = Array.isArray(rawPowers)
    ? rawPowers
    : (typeof SW5E_POWERS !== "undefined" && Array.isArray(SW5E_POWERS) ? SW5E_POWERS : []);
  const powerType = opts.powerType || "Force";
  const query = String(opts.query || "").trim().toLowerCase();
  const timingFilter = String(opts.timingFilter || "").trim();
  const availOnly = Boolean(opts.availOnly);
  const sortMode = String(opts.sortMode || "available");
  const taxonomyPath = Array.isArray(opts.taxonomyPath)
    ? opts.taxonomyPath.map(s => String(s || "").trim()).filter(Boolean)
    : [];
  const profile = opts.profile || null;
  const session = opts.session || null;
  const knownSet = opts.knownSet instanceof Set
    ? opts.knownSet
    : new Set((profile && session && typeof activePowerNames === "function" ? activePowerNames(profile, session) : []).map(normalizeName));
  const remainingPowerBudget = Number.isFinite(opts.remainingPowerBudget) ? opts.remainingPowerBudget : Infinity;

  const typedPowers = src.filter(p => p && p.type === powerType);
  const fullTree = buildPowerTaxonomyTree(typedPowers, powerType);

  const annotated = typedPowers.filter(p => {
    if (timingFilter) {
      if (timingFilter === "Special") {
        if (["Action", "BonusAction", "Reaction"].includes(p.castingPeriod)) return false;
      } else if (typeof powerMatchesCastingPeriod === "function" ? !powerMatchesCastingPeriod(p, timingFilter) : p.castingPeriod !== timingFilter) {
        return false;
      }
    }
    if (query && !_powerSearchText(p).includes(query)) return false;
    return true;
  }).map(p => {
    const owned = knownSet.has(normalizeName(p.name));
    const prereq = (profile && session && typeof checkPowerPrerequisite === "function")
      ? checkPowerPrerequisite(profile, session, p)
      : { met: true, reason: "" };
    const chain = (!owned && !prereq.met && profile && session && typeof resolvePrerequisiteChain === "function")
      ? resolvePrerequisiteChain("power", p.name, profile, session, { remainingBudget: remainingPowerBudget, powerType })
      : null;
    const canAutoUnlock = Boolean(chain && chain.canAutoUnlock);
    return { p, owned, prereq, chain, canAutoUnlock, taxonomyPath: resolvePowerTaxonomyPath(p) };
  }).filter(item => !availOnly || item.owned || item.prereq.met || item.canAutoUnlock);

  const filteredTree = buildPowerTaxonomyTree(annotated, powerType);
  const resolved = resolveLibraryTreeNode(fullTree, taxonomyPath);
  const filteredNode = findLibraryTreeNode(filteredTree, resolved.validPath);

  let items = annotated.filter(item => {
    if (!resolved.validPath.length) return true;
    const pPath = item.taxonomyPath;
    if (pPath.length < resolved.validPath.length) return false;
    for (let i = 0; i < resolved.validPath.length; i++) {
      if (pPath[i] !== resolved.validPath[i]) return false;
    }
    return true;
  });

  const byName = (a, b) => a.p.name.localeCompare(b.p.name);
  const byAvail = (a, b) => Number(b.owned || b.prereq.met || b.canAutoUnlock) - Number(a.owned || a.prereq.met || a.canAutoUnlock);
  if (query && (sortMode === "available" || sortMode === "name") && typeof rankLibrarySearchMatches === "function") {
    items = rankLibrarySearchMatches(items, query, {
      getName: item => item.p.name,
      primaryGroup: sortMode === "available" ? byAvail : null,
      tieBreaker: sortMode === "available"
        ? ((a, b) => a.p.level - b.p.level || byName(a, b))
        : byName
    });
  } else {
    items.sort((a, b) => {
      if (sortMode === "level-asc") return a.p.level - b.p.level || byName(a, b);
      if (sortMode === "level-desc") return b.p.level - a.p.level || byName(a, b);
      if (sortMode === "name") return byName(a, b);
      if (sortMode === "name-desc") return byName(b, a);
      if (sortMode === "timing") return (a.p.castingPeriod || "").localeCompare(b.p.castingPeriod || "") || a.p.level - b.p.level || byName(a, b);
      if (sortMode === "alignment") return (a.p.alignment || "").localeCompare(b.p.alignment || "") || a.p.level - b.p.level || byName(a, b);
      if (sortMode === "owned") return Number(b.owned) - Number(a.owned) || a.p.level - b.p.level || byName(a, b);
      return byAvail(a, b) || a.p.level - b.p.level || byName(a, b);
    });
  }

  return {
    fullTree,
    filteredTree,
    resolved,
    filteredNode,
    items,
    outsideAllCount: filteredTree.count,
    totalCount: fullTree.count,
    matchedCount: items.length
  };
}

function _syncPowerSidebarVisibility() {
  if (typeof syncLibrarySidebarVisibility !== "function") return;
  syncLibrarySidebarVisibility({
    collapsed: Boolean(powerLibraryState.sidebarCollapsed),
    splitEl: getElementById("powerCatalogSplit"),
    sidebarEl: getElementById("powerTreeSidebar"),
    toggleBtn: getElementById("powerTreeToggleBtn")
  });
}

function _capturePowerCatalogFocus() {
  if (typeof captureLibraryFocus !== "function") return null;
  return captureLibraryFocus(getElementById("powerCatalog"), {
    ignoreIds: new Set(["powerSearch", "powerTimingFilter", "powerSort"]),
    treeNodeClass: "itemTreeNodeBtn",
    treeExpanderClass: "itemTreeExpanderBtn",
    crumbClass: "itemTreeCrumbBtn"
  });
}

function _restorePowerCatalogFocus(focusInfo) {
  if (typeof restoreLibraryFocus !== "function") return;
  restoreLibraryFocus(getElementById("powerCatalog"), focusInfo, {
    treeNodeClass: "itemTreeNodeBtn",
    treeExpanderClass: "itemTreeExpanderBtn",
    crumbClass: "itemTreeCrumbBtn",
    searchId: "powerSearch",
    upIds: ["powerTreeUpBtn", "powerCatalogWidenBtn", "powerCatalogClearFiltersBtn"],
    prevPageId: "previousPowerPage",
    nextPageId: "nextPowerPage"
  });
}

function _renderPowerCatalogTreeNav(taxState, hasActiveFilters) {
  const { fullTree, filteredTree, resolved } = taxState;
  if (resolved.validPath.length !== powerLibraryState.taxonomyPath.length) {
    powerLibraryState.taxonomyPath = resolved.validPath.slice();
  }
  if (!(powerLibraryState.expandedPaths instanceof Set)) {
    powerLibraryState.expandedPaths = new Set();
  }

  const resetBtn = getElementById("powerResetFiltersBtn");
  if (resetBtn) {
    resetBtn.textContent = typeof LIBRARY_SHELL_COPY !== "undefined" ? LIBRARY_SHELL_COPY.reset : "Reset";
    resetBtn.hidden = !(hasActiveFilters || resolved.validPath.length > 0);
  }

  if (typeof renderLibraryBreadcrumbs === "function") {
    renderLibraryBreadcrumbs(getElementById("powerTreeBreadcrumbs"), {
      resolved,
      filteredTree,
      hideAtRoot: true,
      barEl: getElementById("powerTreeBreadcrumbBar"),
      upBtn: getElementById("powerTreeUpBtn"),
      crumbClass: "itemTreeCrumbBtn",
      sepClass: "itemTreeCrumbSep",
      countClass: "itemTreeCount",
      onSelectPath: nextPath => {
        powerLibraryState.taxonomyPath = nextPath;
        if (typeof ensureLibraryPathExpanded === "function") {
          ensureLibraryPathExpanded(powerLibraryState.expandedPaths, nextPath);
        }
        powerLibraryPage = 0;
        renderPowerLibrary();
      }
    });
  }

  if (typeof renderLibraryTreeSidebar === "function") {
    renderLibraryTreeSidebar(getElementById("powerTreeList"), {
      fullTree,
      filteredTree,
      resolved,
      expandedPaths: powerLibraryState.expandedPaths,
      hasActiveSearch: hasActiveFilters,
      nodeClass: "itemTreeNodeBtn",
      rootClass: "itemTreeRootBtn",
      groupClass: "itemTreeGroup",
      itemClass: "itemTreeItem",
      rowClass: "itemTreeRow",
      expanderClass: "itemTreeExpanderBtn",
      spacerClass: "itemTreeLeafSpacer",
      labelClass: "itemTreeNodeLabel",
      countClass: "itemTreeCount",
      emptyHintClass: "muted itemTreeEmptyHint",
      emptyHint: "No categories match the active filters.",
      onSelectRoot: () => {
        powerLibraryState.taxonomyPath = [];
        powerLibraryPage = 0;
        renderPowerLibrary();
      },
      onToggleExpand: pathKey => {
        if (powerLibraryState.expandedPaths.has(pathKey)) powerLibraryState.expandedPaths.delete(pathKey);
        else powerLibraryState.expandedPaths.add(pathKey);
        renderPowerLibrary();
      },
      onSelectNode: (child, isSelected, pathKey) => {
        if (isSelected && child.isLeaf) {
          powerLibraryState.taxonomyPath = child.path.slice(0, -1);
        } else {
          powerLibraryState.taxonomyPath = child.path.slice();
          if (!child.isLeaf) powerLibraryState.expandedPaths.add(pathKey);
          if (typeof ensureLibraryPathExpanded === "function") {
            ensureLibraryPathExpanded(powerLibraryState.expandedPaths, child.path.slice(0, -1));
          }
        }
        powerLibraryPage = 0;
        renderPowerLibrary();
      }
    });
  }
}

function renderPowerLibraryShell() {
  const list = getElementById("powerCatalogList");
  if (!list || typeof SW5E_POWERS === "undefined") return;
  const savedFocus = _capturePowerCatalogFocus();
  const { profile, session } = app.character;
  const knownSet = new Set(activePowerNames(profile, session).map(normalizeName));
  const title = getElementById("powerCatalogTitle");
  if (title) {
    title.textContent = typeof getLibraryShellStrings === "function"
      ? getLibraryShellStrings("powers", powerLibraryType + " power").title
      : (powerLibraryType + " power library");
  }
  const query = (getElementById("powerSearch")?.value || "").trim().toLowerCase();
  const timingFilter = getElementById("powerTimingFilter")?.value || "";
  const sortMode = getElementById("powerSort")?.value || "available";
  const availOnly = getElementById("powerAvailableOnly")?.getAttribute("aria-pressed") === "true";

  const casting = typeof castingStats === "function" ? castingStats(profile, session) : null;
  const knownCap = casting ? (powerLibraryType === "Tech" ? (casting.techKnownCap || 0) : (casting.forceKnownCap || 0)) : 0;
  const knownUsed = casting ? (powerLibraryType === "Tech" ? (casting.techKnownUsed || 0) : (casting.forceKnownUsed || 0)) : 0;
  const remainingPowerBudget = knownCap > 0 ? Math.max(0, knownCap - knownUsed) : Infinity;

  const taxState = computePowerTaxonomyState(SW5E_POWERS, {
    powerType: powerLibraryType,
    query,
    timingFilter,
    availOnly,
    sortMode,
    taxonomyPath: powerLibraryState.taxonomyPath,
    profile,
    session,
    knownSet,
    remainingPowerBudget
  });

  const hasNonPathFilters = Boolean(query || timingFilter || availOnly);
  _renderPowerCatalogTreeNav(taxState, hasNonPathFilters);
  _syncPowerSidebarVisibility();

  const matches = taxState.items;
  const totalPages = Math.max(1, Math.ceil(matches.length / powerLibraryPageSize));
  powerLibraryPage = clamp(powerLibraryPage, 0, totalPages - 1);
  const start = powerLibraryPage * powerLibraryPageSize;
  const slice = matches.slice(start, start + powerLibraryPageSize);

  list.replaceChildren();
  if (!slice.length) {
    const hasScopedPath = powerLibraryState.taxonomyPath.length > 0;
    if (typeof renderLibraryEmptyState === "function") {
      renderLibraryEmptyState(list, {
        domainPlural: "powers",
        wrapClass: "itemCatalogEmptyState libEmptyState",
        canSearchAll: hasScopedPath && taxState.outsideAllCount > 0,
        outsidePathCount: taxState.outsideAllCount,
        widenBtnId: "powerCatalogWidenBtn",
        onSearchAll: () => {
          powerLibraryState.taxonomyPath = [];
          powerLibraryPage = 0;
          renderPowerLibrary();
        },
        canClearFilters: hasNonPathFilters || hasScopedPath,
        clearBtnId: "powerCatalogClearFiltersBtn",
        onClearFilters: () => {
          const sEl = getElementById("powerSearch");
          if (sEl) sEl.value = "";
          const tEl = getElementById("powerTimingFilter");
          if (tEl) tEl.value = "";
          const avEl = getElementById("powerAvailableOnly");
          if (avEl) avEl.setAttribute("aria-pressed", "false");
          powerLibraryState.taxonomyPath = [];
          powerLibraryPage = 0;
          renderPowerLibrary();
        }
      });
    } else {
      appendText(list, "p", "No powers match your current category and filters.").className = "muted";
    }
  }

  const hasLockedInMatches = sortMode === "available" && matches.some(it => !it.owned && !it.prereq.met && !it.canAutoUnlock);
  let showedAvailableHeader = false;
  let showedLockedHeader = false;
  for (const { p, owned, prereq, chain, canAutoUnlock } of slice) {
    const isLocked = !owned && !prereq.met && !canAutoUnlock;
    if (sortMode === "available" && hasLockedInMatches && !isLocked && !showedAvailableHeader) {
      showedAvailableHeader = true;
      if (typeof renderLibrarySectionHeader === "function") renderLibrarySectionHeader(list, "available");
      else appendText(list, "h3", "Available").className = "libSectionHeading";
    }
    if (sortMode === "available" && isLocked && !showedLockedHeader) {
      showedLockedHeader = true;
      if (typeof renderLibrarySectionHeader === "function") renderLibrarySectionHeader(list, "locked");
      else appendText(list, "h3", "Prerequisites Not Met").className = "libSectionHeading";
    }
    const statusReason = !owned && !prereq.met ? (chain?.reason || prereq.reason) : "";
    const pills = [
      { label: p.level ? ("Level " + p.level) : "At-will", tone: "neutral" }
    ];
    if (p.alignment) pills.push({ label: p.alignment, tone: "neutral" });
    if (p.concentration) pills.push({ label: "Concentration", tone: "gold" });
    if (owned) pills.push({ label: "Known", tone: "blue" });
    const rolesText = (typeof powerRolesOf === "function" ? powerRolesOf(p) : (p.roles || [])).join(", ");
    const summary = [
      statusReason,
      p.level ? (powerPointCost(p.level) + " pts") : "",
      p.castingPeriodText,
      p.duration,
      rolesText
    ].filter(Boolean).join(" · ");
    const libSchoolKey = typeof resolvePowerSchoolIconKey === "function" ? resolvePowerSchoolIconKey(p) : "";
    let actions;
    if (typeof createLibraryRow === "function") {
      const built = createLibraryRow(list, {
        rowClass: "item catalogItem libRow",
        triggerClass: "rowTrigger libRowTrigger",
        topLineClass: "libRowTop",
        titleTag: "b",
        title: p.name,
        pills,
        summary,
        onInspect: () => showPowerInfo(p)
      });
      if (libSchoolKey && typeof prependUiIcon === "function") {
        const titleEl = built.trigger.querySelector(".libRowTitle");
        if (titleEl) prependUiIcon(titleEl, libSchoolKey, { className: "swUiIcon--inline", hostClass: "has-ui-icon" });
      }
      actions = built.actions;
    } else {
      actions = collectionRow(list, p.name, summary, () => showPowerInfo(p), libSchoolKey ? { leadingIcon: libSchoolKey } : null);
    }
    const btnLabel = owned ? "Remove" : (canAutoUnlock ? "Add + Prereq" : (!prereq.met ? "Locked" : "Add"));
    const btn = ownedControl(actions, btnLabel, p.name, () => {
      if (owned) removeKnownPower(p.name);
      else if (canAutoUnlock) addKnownPowerChain(chain);
      else if (prereq.met) addKnownPower(p.name);
    });
    if (isLocked) {
      btn.disabled = true;
      if (statusReason) btn.setAttribute("aria-label", "Locked: " + p.name + " — " + statusReason);
      if (statusReason && typeof appendDisabledReasonPill === "function") {
        appendDisabledReasonPill(actions, statusReason, { before: btn, dedupeRoot: actions.parentElement });
      }
    }
  }

  if (typeof renderLibraryPagination === "function") {
    renderLibraryPagination({
      totalFiltered: matches.length,
      totalCatalog: taxState.totalCount,
      page: powerLibraryPage,
      totalPages,
      domainPlural: "powers",
      statusEl: getElementById("powerPageStatus"),
      pageLabelEl: getElementById("powerPageIndicator"),
      navEl: getElementById("powerPages"),
      prevBtn: getElementById("previousPowerPage"),
      nextBtn: getElementById("nextPowerPage"),
      describedById: "powerPageStatus"
    });
  } else {
    const status = getElementById("powerPageStatus");
    if (status) status.textContent = "Showing " + matches.length + " of " + taxState.totalCount + " powers";
    const nav = getElementById("powerPages");
    if (nav) {
      nav.hidden = totalPages <= 1;
      getElementById("previousPowerPage").disabled = powerLibraryPage <= 0;
      getElementById("nextPowerPage").disabled = powerLibraryPage >= totalPages - 1;
    }
  }
  if (savedFocus) _restorePowerCatalogFocus(savedFocus);
}

/* ── Pass M7p.39p: Combat-Option Library (#optionCatalog) Unified Shell ─────── */

const OPTION_TYPE_ORDER = ["General", "Physical", "Mental"];
const OPTION_TIMING_ORDER = [
  "Action",
  "Bonus action",
  "Reaction",
  "Replace 1 attack",
  "No action",
  "Passive",
  "Passive upgrade",
  "1 minute (out of combat)",
  "Special"
];
const OPTION_PREREQ_ORDER = ["No Prerequisite", "With Prerequisite"];

function optionLibraryDomainMeta(def) {
  const domainPlural = String(def?.label || "options").trim().toLowerCase() || "options";
  const rawSing = String(def?.singular || "Combat option").trim();
  const singularTitle = rawSing
    ? (rawSing.charAt(0).toUpperCase() + rawSing.slice(1).toLowerCase())
    : "Combat option";
  const strings = typeof getLibraryShellStrings === "function"
    ? getLibraryShellStrings(domainPlural, singularTitle)
    : {
        domainPlural,
        title: `${singularTitle} library`,
        searchPlaceholder: `Search ${domainPlural}…`,
        hideCategories: "Hide categories",
        showCategories: "Show categories",
        reset: "Reset",
        up: "← Up",
        allRoot: `All ${domainPlural}`,
        availableHeader: "Available",
        prereqsNotMetHeader: "Prerequisites Not Met",
        clearFilters: "Clear filters",
        searchAll: "Search all",
        previous: "Previous",
        next: "Next"
      };
  return { domainPlural, singularTitle, strings };
}

function resolveOptionTaxonomyPath(def, entry) {
  if (!entry || typeof entry !== "object") return [];
  const timingLabel = typeof formatTimingLabel === "function"
    ? (formatTimingLabel(entry.mechanics?.timing || "free") || "No action")
    : String(entry.mechanics?.timing || "No action");
  if (entry.type) {
    return [String(entry.type).trim(), timingLabel];
  }
  if (def?.key === "lightsaberForms") {
    return [entry.prerequisite ? "With Prerequisite" : "No Prerequisite"];
  }
  return [timingLabel];
}

function _compareOptionTreeChildren(def, _parentName, depth, a, b) {
  if (def?.key === "maneuvers" && depth === 0) {
    const ia = OPTION_TYPE_ORDER.indexOf(a.name);
    const ib = OPTION_TYPE_ORDER.indexOf(b.name);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  }
  if (def?.key === "lightsaberForms" && depth === 0) {
    const ia = OPTION_PREREQ_ORDER.indexOf(a.name);
    const ib = OPTION_PREREQ_ORDER.indexOf(b.name);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  }
  const ta = OPTION_TIMING_ORDER.indexOf(a.name);
  const tb = OPTION_TIMING_ORDER.indexOf(b.name);
  if (ta !== -1 || tb !== -1) return (ta === -1 ? 99 : ta) - (tb === -1 ? 99 : tb);
  return a.name.localeCompare(b.name);
}

function buildOptionTaxonomyTree(entries, def) {
  const list = Array.isArray(entries) ? entries : [];
  const meta = optionLibraryDomainMeta(def);
  return buildLibraryTaxonomyTree(list, {
    rootLabel: meta.strings.allRoot,
    getPath: item => (Array.isArray(item?.taxonomyPath) ? item.taxonomyPath : resolveOptionTaxonomyPath(def, item?.entry || item)),
    compareChildren: (parentName, depth, a, b) => _compareOptionTreeChildren(def, parentName, depth, a, b)
  });
}

function computeOptionTaxonomyState(entries, opts = {}) {
  const def = opts.def || (typeof activeOptionDef !== "undefined" ? activeOptionDef : null) || (typeof combatOptionDefs !== "undefined" ? combatOptionDefs[0] : null);
  const catalog = Array.isArray(entries) ? entries : [];
  const query = String(opts.query || "").trim().toLowerCase();
  const timingFilter = String(opts.timingFilter || "").trim().toLowerCase();
  const availOnly = Boolean(opts.availOnly);
  const sortMode = String(opts.sortMode || "available");
  const taxonomyPath = Array.isArray(opts.taxonomyPath) ? opts.taxonomyPath : [];
  const profile = opts.profile || null;
  const session = opts.session || null;
  const ownedSet = opts.ownedSet instanceof Set
    ? opts.ownedSet
    : new Set((Array.isArray(session?.[def?.key]) ? session[def.key] : []).map(normalizeName));
  const remainingOptBudget = Number.isFinite(opts.remainingOptBudget) ? opts.remainingOptBudget : Infinity;

  const fullTree = buildOptionTaxonomyTree(catalog, def);

  const chainKindMap = {
    maneuvers: "maneuver",
    fightingStyles: "fightingStyle",
    fightingMasteries: "fightingMastery",
    lightsaberForms: "lightsaberForm"
  };
  const chainKind = chainKindMap[def?.key] || "combatOption";

  const annotated = catalog.filter(entry => {
    if (timingFilter) {
      const tm = String(entry.mechanics?.timing || "free").toLowerCase();
      if (timingFilter === "free") {
        if (["action", "bonus", "reaction"].includes(tm)) return false;
      } else if (tm !== timingFilter) return false;
    }
    if (query && !_optionSearchText(entry).includes(query)) return false;
    return true;
  }).map(entry => {
    const owned = ownedSet.has(normalizeName(entry.name));
    const prereq = (profile && session && typeof checkCombatOptionPrerequisite === "function")
      ? checkCombatOptionPrerequisite(profile, session, def, entry)
      : { met: true, reason: "" };
    const chain = (!owned && !prereq.met && profile && session && typeof resolvePrerequisiteChain === "function")
      ? resolvePrerequisiteChain(chainKind, entry.name, profile, session, { remainingBudget: remainingOptBudget })
      : null;
    const canAutoUnlock = Boolean(chain && chain.canAutoUnlock);
    return {
      entry,
      owned,
      prereq,
      chain,
      canAutoUnlock,
      taxonomyPath: resolveOptionTaxonomyPath(def, entry)
    };
  }).filter(item => !availOnly || item.owned || item.prereq.met || item.canAutoUnlock);

  const filteredTree = buildOptionTaxonomyTree(annotated, def);
  const resolved = resolveLibraryTreeNode(fullTree, taxonomyPath);
  const filteredNode = findLibraryTreeNode(filteredTree, resolved.validPath);

  let items = annotated.filter(item => {
    if (!resolved.validPath.length) return true;
    const pPath = item.taxonomyPath;
    if (pPath.length < resolved.validPath.length) return false;
    for (let i = 0; i < resolved.validPath.length; i++) {
      if (pPath[i] !== resolved.validPath[i]) return false;
    }
    return true;
  });

  const byName = (a, b) => a.entry.name.localeCompare(b.entry.name);
  const byAvail = (a, b) => Number(b.owned || b.prereq.met || b.canAutoUnlock) - Number(a.owned || a.prereq.met || a.canAutoUnlock);
  if (query && (sortMode === "available" || sortMode === "name") && typeof rankLibrarySearchMatches === "function") {
    items = rankLibrarySearchMatches(items, query, {
      getName: item => item.entry.name,
      primaryGroup: sortMode === "available" ? byAvail : null,
      tieBreaker: byName
    });
  } else {
    items.sort((a, b) => {
      if (sortMode === "name") return byName(a, b);
      if (sortMode === "name-desc") return byName(b, a);
      if (sortMode === "timing") return String(a.entry.mechanics?.timing || "z").localeCompare(String(b.entry.mechanics?.timing || "z")) || byName(a, b);
      if (sortMode === "type") return String(a.entry.type || "z").localeCompare(String(b.entry.type || "z")) || byName(a, b);
      if (sortMode === "owned") return Number(b.owned) - Number(a.owned) || byName(a, b);
      return byAvail(a, b) || byName(a, b);
    });
  }

  return {
    fullTree,
    filteredTree,
    resolved,
    filteredNode,
    items,
    outsideAllCount: filteredTree.count,
    totalCount: fullTree.count,
    matchedCount: items.length
  };
}

function _syncOptionSidebarVisibility() {
  if (typeof syncLibrarySidebarVisibility !== "function") return;
  syncLibrarySidebarVisibility({
    collapsed: Boolean(optionLibraryState.sidebarCollapsed),
    splitEl: getElementById("optionCatalogSplit"),
    sidebarEl: getElementById("optionTreeSidebar"),
    toggleBtn: getElementById("optionTreeToggleBtn")
  });
}

function _captureOptionCatalogFocus() {
  if (typeof captureLibraryFocus !== "function") return null;
  return captureLibraryFocus(getElementById("optionCatalog"), {
    ignoreIds: new Set(["optionSearch", "optionTimingFilter", "optionSort"]),
    treeNodeClass: "itemTreeNodeBtn",
    treeExpanderClass: "itemTreeExpanderBtn",
    crumbClass: "itemTreeCrumbBtn"
  });
}

function _restoreOptionCatalogFocus(focusInfo) {
  if (typeof restoreLibraryFocus !== "function") return;
  restoreLibraryFocus(getElementById("optionCatalog"), focusInfo, {
    treeNodeClass: "itemTreeNodeBtn",
    treeExpanderClass: "itemTreeExpanderBtn",
    crumbClass: "itemTreeCrumbBtn",
    searchId: "optionSearch",
    upIds: ["optionTreeUpBtn", "optionCatalogWidenBtn", "optionCatalogClearFiltersBtn"],
    prevPageId: "previousOptionPage",
    nextPageId: "nextOptionPage"
  });
}

function _renderOptionCatalogTreeNav(taxState, hasActiveFilters) {
  const { fullTree, filteredTree, resolved } = taxState;
  if (resolved.validPath.length !== optionLibraryState.taxonomyPath.length) {
    optionLibraryState.taxonomyPath = resolved.validPath.slice();
  }
  if (!(optionLibraryState.expandedPaths instanceof Set)) {
    optionLibraryState.expandedPaths = new Set();
  }

  const resetBtn = getElementById("optionResetFiltersBtn");
  if (resetBtn) {
    resetBtn.textContent = typeof LIBRARY_SHELL_COPY !== "undefined" ? LIBRARY_SHELL_COPY.reset : "Reset";
    resetBtn.hidden = !(hasActiveFilters || resolved.validPath.length > 0);
  }

  renderLibraryBreadcrumbs(getElementById("optionTreeBreadcrumbs"), {
    resolved,
    filteredTree,
    hideAtRoot: true,
    barEl: getElementById("optionTreeBreadcrumbBar"),
    upBtn: getElementById("optionTreeUpBtn"),
    crumbClass: "itemTreeCrumbBtn",
    sepClass: "itemTreeCrumbSep",
    countClass: "itemTreeCount",
    onSelectPath: nextPath => {
      optionLibraryState.taxonomyPath = nextPath;
      ensureLibraryPathExpanded(optionLibraryState.expandedPaths, nextPath);
      optionLibraryPage = 0;
      renderOptionLibrary();
    }
  });

  renderLibraryTreeSidebar(getElementById("optionTreeList"), {
    fullTree,
    filteredTree,
    resolved,
    expandedPaths: optionLibraryState.expandedPaths,
    hasActiveSearch: hasActiveFilters,
    nodeClass: "itemTreeNodeBtn",
    rootClass: "itemTreeRootBtn",
    groupClass: "itemTreeGroup",
    itemClass: "itemTreeItem",
    rowClass: "itemTreeRow",
    expanderClass: "itemTreeExpanderBtn",
    spacerClass: "itemTreeLeafSpacer",
    labelClass: "itemTreeNodeLabel",
    countClass: "itemTreeCount",
    emptyHintClass: "muted itemTreeEmptyHint",
    emptyHint: "No categories match the active filters.",
    onSelectRoot: () => {
      optionLibraryState.taxonomyPath = [];
      optionLibraryPage = 0;
      renderOptionLibrary();
    },
    onToggleExpand: pathKey => {
      if (optionLibraryState.expandedPaths.has(pathKey)) optionLibraryState.expandedPaths.delete(pathKey);
      else optionLibraryState.expandedPaths.add(pathKey);
      renderOptionLibrary();
    },
    onSelectNode: (child, isSelected, pathKey) => {
      if (isSelected && child.isLeaf) {
        optionLibraryState.taxonomyPath = child.path.slice(0, -1);
      } else {
        optionLibraryState.taxonomyPath = child.path.slice();
        if (!child.isLeaf) optionLibraryState.expandedPaths.add(pathKey);
        ensureLibraryPathExpanded(optionLibraryState.expandedPaths, child.path.slice(0, -1));
      }
      optionLibraryPage = 0;
      renderOptionLibrary();
    }
  });
}

function renderOptionLibraryShell() {
  const def = activeOptionDef;
  const list = getElementById("optionCatalogList");
  if (!def || !list) return;
  const savedFocus = _captureOptionCatalogFocus();
  const { profile, session } = app.character;
  const ownedSet = new Set((session[def.key] || []).map(normalizeName));
  const meta = optionLibraryDomainMeta(def);

  const title = getElementById("optionCatalogTitle");
  if (title) title.textContent = meta.strings.title;
  const closeBtn = getElementById("closeOptionCatalog");
  if (closeBtn) closeBtn.setAttribute("aria-label", "Close " + meta.strings.title.toLowerCase());
  const searchEl = getElementById("optionSearch");
  if (searchEl) {
    searchEl.setAttribute("placeholder", meta.strings.searchPlaceholder);
    searchEl.setAttribute("aria-label", "Search " + meta.domainPlural);
  }

  const query = (searchEl?.value || "").trim().toLowerCase();
  const timingVal = getElementById("optionTimingFilter")?.value || "";
  const sortMode = getElementById("optionSort")?.value || "available";
  const availOnly = getElementById("optionAvailableOnly")?.getAttribute("aria-pressed") === "true";

  const sup = def.key === "maneuvers" && typeof superiorityStats === "function" ? superiorityStats(profile, session) : null;
  const remainingOptBudget = (def.key === "maneuvers" && sup && sup.knownCap > 0)
    ? Math.max(0, sup.knownCap - (session.maneuvers || []).length)
    : Infinity;

  const catalog = def.catalog();
  const taxState = computeOptionTaxonomyState(catalog, {
    def,
    query,
    timingFilter: timingVal,
    availOnly,
    sortMode,
    taxonomyPath: optionLibraryState.taxonomyPath,
    profile,
    session,
    ownedSet,
    remainingOptBudget
  });

  const hasNonPathFilters = Boolean(query || timingVal || availOnly);
  _renderOptionCatalogTreeNav(taxState, hasNonPathFilters);
  _syncOptionSidebarVisibility();

  const matches = taxState.items;
  const totalPages = Math.max(1, Math.ceil(matches.length / optionLibraryPageSize));
  optionLibraryPage = clamp(optionLibraryPage, 0, totalPages - 1);
  const start = optionLibraryPage * optionLibraryPageSize;
  const slice = matches.slice(start, start + optionLibraryPageSize);

  list.replaceChildren();
  if (!slice.length) {
    const hasScopedPath = optionLibraryState.taxonomyPath.length > 0;
    renderLibraryEmptyState(list, {
      domainPlural: meta.domainPlural,
      wrapClass: "itemCatalogEmptyState libEmptyState",
      canSearchAll: hasScopedPath && taxState.outsideAllCount > 0,
      outsidePathCount: taxState.outsideAllCount,
      widenBtnId: "optionCatalogWidenBtn",
      onSearchAll: () => {
        optionLibraryState.taxonomyPath = [];
        optionLibraryPage = 0;
        renderOptionLibrary();
      },
      canClearFilters: hasNonPathFilters || hasScopedPath,
      clearBtnId: "optionCatalogClearFiltersBtn",
      onClearFilters: () => {
        const sEl = getElementById("optionSearch");
        if (sEl) sEl.value = "";
        const tEl = getElementById("optionTimingFilter");
        if (tEl) tEl.value = "";
        const avEl = getElementById("optionAvailableOnly");
        if (avEl) avEl.setAttribute("aria-pressed", "false");
        optionLibraryState.taxonomyPath = [];
        optionLibraryPage = 0;
        renderOptionLibrary();
      }
    });
  }

  const hasLockedInMatches = sortMode === "available" && matches.some(it => !it.owned && !it.prereq.met && !it.canAutoUnlock);
  let showedAvailableHeader = false;
  let showedLockedHeader = false;
  for (const { entry, owned, prereq, chain, canAutoUnlock } of slice) {
    const isLocked = !owned && !prereq.met && !canAutoUnlock;
    if (sortMode === "available" && hasLockedInMatches && !isLocked && !showedAvailableHeader) {
      showedAvailableHeader = true;
      renderLibrarySectionHeader(list, "available");
    }
    if (sortMode === "available" && isLocked && !showedLockedHeader) {
      showedLockedHeader = true;
      renderLibrarySectionHeader(list, "locked");
    }
    const evalSummary = entry.mechanics?.summary && typeof interpolateRuleTokens === "function"
      ? interpolateRuleTokens(entry.mechanics.summary, profile, session)
      : entry.mechanics?.summary;
    const statusReason = !owned && !prereq.met ? (chain?.reason || prereq.reason) : "";
    const timingLabel = entry.mechanics?.timing ? formatTimingLabel(entry.mechanics.timing) : "";
    const pills = [];
    if (entry.type) pills.push({ label: entry.type, tone: "neutral" });
    if (timingLabel) pills.push({ label: timingLabel, tone: "neutral" });
    if (owned) pills.push({ label: def.key === "maneuvers" ? "Known" : "Owned", tone: "blue" });
    const summary = [statusReason, evalSummary].filter(Boolean).join(" · ") || def.singular;
    const libOptIconKey = (def.key === "maneuvers" && typeof resolveManeuverCategoryIconKey === "function")
      ? resolveManeuverCategoryIconKey(entry)
      : "";
    const built = createLibraryRow(list, {
      rowClass: "item catalogItem libRow",
      triggerClass: "rowTrigger libRowTrigger",
      topLineClass: "libRowTop",
      titleTag: "b",
      title: entry.name,
      pills,
      summary,
      onInspect: () => showCombatOptionInfo(def, entry.name)
    });
    if (libOptIconKey && typeof prependUiIcon === "function") {
      const titleEl = built.trigger.querySelector(".libRowTitle");
      if (titleEl) prependUiIcon(titleEl, libOptIconKey, { className: "swUiIcon--inline", hostClass: "has-ui-icon" });
    }
    const actions = built.actions;
    const btnLabel = owned ? "Remove" : (canAutoUnlock ? "Add + Prereq" : (!prereq.met ? "Locked" : "Add"));
    const btn = ownedControl(actions, btnLabel, entry.name, event => {
      if (owned) removeCombatOption(def.key, entry.name);
      else if (canAutoUnlock) addCombatOptionChain(def.key, chain, event?.currentTarget || null);
      else if (prereq.met) addCombatOption(def.key, entry.name, event?.currentTarget || null);
    });
    if (isLocked) {
      btn.disabled = true;
      if (statusReason) btn.setAttribute("aria-label", "Locked: " + entry.name + " — " + statusReason);
      if (statusReason && typeof appendDisabledReasonPill === "function") {
        appendDisabledReasonPill(actions, statusReason, { before: btn, dedupeRoot: actions.parentElement });
      }
    }
  }

  renderLibraryPagination({
    totalFiltered: matches.length,
    totalCatalog: taxState.totalCount,
    page: optionLibraryPage,
    totalPages,
    domainPlural: meta.domainPlural,
    statusEl: getElementById("optionPageStatus"),
    pageLabelEl: getElementById("optionPageIndicator"),
    navEl: getElementById("optionPages"),
    prevBtn: getElementById("previousOptionPage"),
    nextBtn: getElementById("nextOptionPage"),
    describedById: "optionPageStatus"
  });
  if (savedFocus) _restoreOptionCatalogFocus(savedFocus);
}

