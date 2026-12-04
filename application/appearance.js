/* ============================================================================
   Pass 6T.1 + Pass 6T.7c + Pass 6T.30b.2:
   Two-Layer Theme Architecture, Class Presets & 3-Axis Sheet Decorators
   Lazy-loaded via loadLazyScript("application/appearance.js"); precached in sw.js.
   Separates global base theme (data-theme) from per-character faction skin (data-faction)
   and 3-axis sheet-wide UI decorators (session.uiDecorators: headerAccent, panelFlair,
   portraitFrame), with 1-click SW5e class-based theme presets backed by frozen registries
   in application/state.js.
   Zero external CDN dependencies; strict docs/ui-style-guide.md compliance.
   ============================================================================ */

function _disableAppearanceButton(btn, reason) {
  btn.disabled = true;
  btn.title = reason;
}

function applyClassThemePreset(presetId) {
  if (!app.character || !app.character.session) return false;
  const preset = typeof getClassThemePresetById === "function" ? getClassThemePresetById(presetId) : null;
  if (!preset) return false;
  const activeTheme = typeof normalizeBaseTheme === "function"
    ? normalizeBaseTheme(app.theme, Boolean(app.light))
    : (app.light ? "light" : "dark");
  const activeFaction = typeof normalizeFactionSkin === "function"
    ? normalizeFactionSkin(app.character.session.faction)
    : "";
  const activeDec = typeof normalizeUiDecorators === "function"
    ? normalizeUiDecorators(app.character.session.uiDecorators)
    : { headerAccent: "none", panelFlair: "none", portraitFrame: "none" };
  if (
    activeTheme === preset.baseTheme &&
    activeFaction === preset.faction &&
    activeDec.headerAccent === preset.headerAccent &&
    activeDec.panelFlair === (preset.panelFlair || "none") &&
    activeDec.portraitFrame === preset.portraitFrame
  ) {
    return false;
  }
  const prevTheme = activeTheme;
  const prevLight = Boolean(app.light);
  app.theme = preset.baseTheme;
  app.light = preset.baseTheme === "light";
  if (typeof update === "function") {
    update("Applied " + preset.label + " theme preset", session => {
      session.faction = preset.faction;
      session.uiDecorators = typeof normalizeUiDecorators === "function"
        ? normalizeUiDecorators({ headerAccent: preset.headerAccent, panelFlair: preset.panelFlair, portraitFrame: preset.portraitFrame })
        : { headerAccent: preset.headerAccent, panelFlair: preset.panelFlair || "none", portraitFrame: preset.portraitFrame };
    });
    if (Array.isArray(app.history) && app.history.length) {
      const top = app.history[app.history.length - 1];
      top.previousTheme = prevTheme;
      top.previousLight = prevLight;
      if (typeof save === "function") save();
    }
  } else {
    app.character.session.faction = preset.faction;
    app.character.session.uiDecorators = { headerAccent: preset.headerAccent, panelFlair: preset.panelFlair || "none", portraitFrame: preset.portraitFrame };
    if (typeof save === "function") save();
    if (typeof render === "function") render();
  }
  return true;
}

function _ensureAppearanceModal() {
  let dlg = document.getElementById("appearanceModal");
  if (dlg) return dlg;
  dlg = document.createElement("dialog");
  dlg.id = "appearanceModal";
  dlg.className = "sheetDialog modalCatalog";
  dlg.setAttribute("aria-labelledby", "appearanceModalTitle");
  dlg.innerHTML = [
    '<div class="dialogHeader">',
    '  <div><h2 id="appearanceModalTitle" tabindex="-1">Appearance</h2><div id="appearanceModalSub" class="muted">Global base theme, class presets, decorators &amp; faction skin</div></div>',
    '  <button type="button" id="closeAppearanceModal" class="dialogClose" aria-label="Close">×</button>',
    '</div>',
    '<div class="dialogBody appearanceBody">',
    '  <section class="appearanceSection" aria-labelledby="appearanceBaseThemeHeading">',
    '    <div class="appearanceSectionHead">',
    '      <h3 id="appearanceBaseThemeHeading">Base Theme</h3>',
    '      <span id="appearanceBaseThemeActive" class="muted"></span>',
    '    </div>',
    '    <div id="appearanceThemeGrid" class="appearanceGrid" role="group" aria-labelledby="appearanceBaseThemeHeading"></div>',
    '  </section>',
    '  <section class="appearanceSection" aria-labelledby="appearanceClassPresetHeading">',
    '    <div class="appearanceSectionHead">',
    '      <h3 id="appearanceClassPresetHeading">Class Theme Presets</h3>',
    '      <span id="appearanceClassPresetActive" class="muted"></span>',
    '    </div>',
    '    <p id="appearanceClassPresetNote" class="muted appearanceNote" hidden></p>',
    '    <div id="appearanceClassPresetGrid" class="appearanceGrid" role="group" aria-labelledby="appearanceClassPresetHeading"></div>',
    '  </section>',
    '  <section class="appearanceSection" aria-labelledby="appearanceDecoratorHeading">',
    '    <div class="appearanceSectionHead">',
    '      <h3 id="appearanceDecoratorHeading">Sheet Decorators &amp; Flair</h3>',
    '      <span id="appearanceDecoratorActive" class="muted"></span>',
    '    </div>',
    '    <p id="appearanceDecoratorNote" class="muted appearanceNote" hidden></p>',
    '    <div class="appearanceSubGroup">',
    '      <span id="appearanceHeaderDecoratorLabel" class="appearanceSubLabel muted">Header &amp; Banner</span>',
    '      <div id="appearanceHeaderDecoratorGrid" class="appearanceGrid" role="group" aria-labelledby="appearanceHeaderDecoratorLabel"></div>',
    '    </div>',
    '    <div class="appearanceSubGroup">',
    '      <span id="appearancePanelDecoratorLabel" class="appearanceSubLabel muted">Panels &amp; Dividers</span>',
    '      <div id="appearancePanelDecoratorGrid" class="appearanceGrid" role="group" aria-labelledby="appearancePanelDecoratorLabel"></div>',
    '    </div>',
    '    <div class="appearanceSubGroup">',
    '      <span id="appearancePortraitDecoratorLabel" class="appearanceSubLabel muted">Portrait Frame</span>',
    '      <div id="appearancePortraitDecoratorGrid" class="appearanceGrid" role="group" aria-labelledby="appearancePortraitDecoratorLabel"></div>',
    '    </div>',
    '  </section>',
    '  <section class="appearanceSection" aria-labelledby="appearanceFactionHeading">',
    '    <div class="appearanceSectionHead">',
    '      <h3 id="appearanceFactionHeading">Faction Skin</h3>',
    '      <span id="appearanceFactionActive" class="muted"></span>',
    '    </div>',
    '    <p id="appearanceFactionNote" class="muted appearanceNote" hidden></p>',
    '    <div class="appearanceFilterRow">',
    '      <input type="search" id="appearanceFactionSearch" class="appearanceSearch" placeholder="Filter factions..." aria-label="Filter faction skins" autocomplete="off">',
    '    </div>',
    '    <div id="appearanceFactionGrid" class="appearanceGrid" role="group" aria-labelledby="appearanceFactionHeading"></div>',
    '  </section>',
    '</div>',
    '<footer class="row wrap dialogFooter">',
    '  <button type="button" id="closeAppearanceDone" class="restPrimary">Done</button>',
    '</footer>'
  ].join("\n");
  document.body.appendChild(dlg);

  const closeDlg = () => {
    if (dlg.open) dlg.close();
  };
  dlg.querySelector("#closeAppearanceModal").addEventListener("click", closeDlg);
  dlg.querySelector("#closeAppearanceDone").addEventListener("click", closeDlg);
  dlg.addEventListener("click", ev => {
    if (ev.target === dlg) closeDlg();
  });
  dlg.addEventListener("close", () => {
    if (typeof restoreDialogFocus === "function") restoreDialogFocus(dlg);
  });
  dlg.querySelector("#appearanceFactionSearch").addEventListener("input", () => {
    renderAppearanceModal();
  });
  return dlg;
}

function _renderDecoratorSubGroup(gridEl, items, opts) {
  if (!gridEl) return;
  gridEl.textContent = "";
  for (const d of items) {
    const btn = document.createElement("button");
    btn.type = "button";
    const selected = opts.hasChar ? (d.id === opts.activeId) : (d.id === "none");
    btn.className = "appearanceOptionBtn appearanceDecBtn" + (selected ? " is-selected" : "");
    btn.setAttribute(opts.dataAttr, d.id);
    btn.setAttribute("aria-pressed", String(selected));
    if (!opts.hasChar) {
      _disableAppearanceButton(btn, opts.disabledReason);
    }
    const headRow = document.createElement("span");
    headRow.className = "appearanceDecHead";
    const swatch = document.createElement("span");
    swatch.className = "appearanceDecSwatch";
    swatch.setAttribute("aria-hidden", "true");
    swatch.dataset.swatchKind = opts.kind;
    swatch.dataset.swatchId = d.id;
    const titleSpan = document.createElement("span");
    titleSpan.className = "appearanceOptionTitle";
    titleSpan.textContent = d.label;
    headRow.append(swatch, titleSpan);
    const sumSpan = document.createElement("span");
    sumSpan.className = "appearanceOptionSummary muted";
    sumSpan.textContent = d.summary;
    btn.append(headRow, sumSpan);
    btn.addEventListener("click", () => {
      if (!app.character || !app.character.session) return;
      if (d.id === opts.activeId) return;
      if (typeof update === "function") {
        update(opts.undoLabel, session => {
          const cur = typeof normalizeUiDecorators === "function"
            ? normalizeUiDecorators(session.uiDecorators)
            : { headerAccent: "none", panelFlair: "none", portraitFrame: "none" };
          session.uiDecorators = { ...cur, [opts.axisKey]: d.id };
        });
      } else {
        const cur = typeof normalizeUiDecorators === "function"
          ? normalizeUiDecorators(app.character.session.uiDecorators)
          : { headerAccent: "none", panelFlair: "none", portraitFrame: "none" };
        app.character.session.uiDecorators = { ...cur, [opts.axisKey]: d.id };
        if (typeof save === "function") save();
        if (typeof render === "function") render();
      }
      renderAppearanceModal();
    });
    gridEl.appendChild(btn);
  }
}

function renderAppearanceModal() {
  const dlg = _ensureAppearanceModal();
  const baseThemes = typeof BASE_THEMES !== "undefined" ? BASE_THEMES : [
    { id: "dark", label: "Dark", summary: "Clean high-contrast dark slate", ready: true },
    { id: "light", label: "Light", summary: "Clean high-contrast daylight paper", ready: true },
    { id: "starfield", label: "Default", summary: "Deep-space starfield & translucent panels", ready: true }
  ];
  const factionSkins = typeof FACTION_SKINS !== "undefined" ? FACTION_SKINS : [
    { id: "", label: "None (Default)", summary: "No faction skin overlay", ready: true }
  ];
  const classPresets = typeof SW5E_CLASS_THEME_PRESETS !== "undefined" ? SW5E_CLASS_THEME_PRESETS : [];
  const headerDecorators = typeof SW5E_HEADER_DECORATORS !== "undefined" ? SW5E_HEADER_DECORATORS : [
    { id: "none", label: "Clean (Default)", summary: "Standard uncluttered sheet header" }
  ];
  const panelDecorators = typeof SW5E_PANEL_DECORATORS !== "undefined" ? SW5E_PANEL_DECORATORS : [
    { id: "none", label: "Clean (Default)", summary: "Standard uncluttered panel frames" }
  ];
  const portraitDecorators = typeof SW5E_PORTRAIT_DECORATORS !== "undefined" ? SW5E_PORTRAIT_DECORATORS : [
    { id: "none", label: "Clean (Default)", summary: "Standard portrait without extra frame" }
  ];
  const activeTheme = typeof normalizeBaseTheme === "function"
    ? normalizeBaseTheme(app.theme, Boolean(app.light))
    : (app.light ? "light" : "dark");
  const hasChar = Boolean(app.character && app.character.session);
  const activeFaction = hasChar && typeof normalizeFactionSkin === "function"
    ? normalizeFactionSkin(app.character.session.faction)
    : "";
  const activeDecorators = hasChar && typeof normalizeUiDecorators === "function"
    ? normalizeUiDecorators(app.character.session.uiDecorators)
    : { headerAccent: "none", panelFlair: "none", portraitFrame: "none" };
  const suggestedPreset = hasChar && typeof resolveClassThemePreset === "function"
    ? resolveClassThemePreset(app.character.profile, app.character.session)
    : null;

  // 1. Base Theme
  const activeThemeMeta = baseThemes.find(t => t.id === activeTheme) || baseThemes[0];
  const activeThemeLabel = dlg.querySelector("#appearanceBaseThemeActive");
  if (activeThemeLabel) activeThemeLabel.textContent = "Global · " + (activeThemeMeta?.label || activeTheme);

  const themeGrid = dlg.querySelector("#appearanceThemeGrid");
  themeGrid.textContent = "";
  for (const t of baseThemes) {
    const btn = document.createElement("button");
    btn.type = "button";
    const selected = t.id === activeTheme;
    btn.className = "appearanceOptionBtn" + (selected ? " is-selected" : "");
    btn.dataset.appearanceTheme = t.id;
    btn.setAttribute("aria-pressed", String(selected));
    const titleSpan = document.createElement("span");
    titleSpan.className = "appearanceOptionTitle";
    titleSpan.textContent = t.label;
    const sumSpan = document.createElement("span");
    sumSpan.className = "appearanceOptionSummary muted";
    sumSpan.textContent = t.summary;
    btn.append(titleSpan, sumSpan);
    btn.addEventListener("click", () => {
      if (t.id === activeTheme) return;
      if (typeof setBaseTheme === "function") {
        setBaseTheme(t.id);
      } else {
        app.theme = t.id;
        app.light = t.id === "light";
        if (typeof save === "function") save();
        if (typeof render === "function") render();
      }
      renderAppearanceModal();
    });
    themeGrid.appendChild(btn);
  }

  // 2. Class Theme Presets
  const orderedPresets = suggestedPreset
    ? [suggestedPreset, ...classPresets.filter(p => p.id !== suggestedPreset.id)]
    : [...classPresets];
  const matchedPreset = hasChar
    ? classPresets.find(p =>
        p.baseTheme === activeTheme &&
        p.faction === activeFaction &&
        p.headerAccent === activeDecorators.headerAccent &&
        (p.panelFlair || "none") === activeDecorators.panelFlair &&
        p.portraitFrame === activeDecorators.portraitFrame)
    : null;
  const presetActiveLabel = dlg.querySelector("#appearanceClassPresetActive");
  if (presetActiveLabel) {
    presetActiveLabel.textContent = hasChar
      ? (matchedPreset ? ("Active · " + matchedPreset.label) : (suggestedPreset ? ("Suggested · " + suggestedPreset.label) : "Optional 1-click pairings"))
      : "Per-character";
  }
  const presetNote = dlg.querySelector("#appearanceClassPresetNote");
  if (presetNote) {
    presetNote.hidden = hasChar;
    if (!hasChar) presetNote.textContent = "Open or create a character to apply a class theme preset.";
  }
  const presetGrid = dlg.querySelector("#appearanceClassPresetGrid");
  presetGrid.textContent = "";
  for (const p of orderedPresets) {
    const btn = document.createElement("button");
    btn.type = "button";
    const selected = Boolean(matchedPreset && matchedPreset.id === p.id);
    const isSuggested = Boolean(suggestedPreset && suggestedPreset.id === p.id);
    btn.className = "appearanceOptionBtn appearancePresetBtn" + (selected ? " is-selected" : "") + (isSuggested ? " is-suggested" : "");
    btn.dataset.appearancePreset = p.id;
    btn.setAttribute("aria-pressed", String(selected));
    if (!hasChar) {
      _disableAppearanceButton(btn, "Open or create a character to apply a class preset");
    }
    const headRow = document.createElement("span");
    headRow.className = "appearancePresetHead";
    const iconSpan = document.createElement("span");
    iconSpan.className = "swUiIcon appearancePresetIcon";
    iconSpan.setAttribute("aria-hidden", "true");
    if (typeof applySvgMaskIcon === "function" && p.iconUrl) {
      applySvgMaskIcon(iconSpan, "./" + p.iconUrl);
    }
    const titleSpan = document.createElement("span");
    titleSpan.className = "appearanceOptionTitle";
    titleSpan.textContent = p.label;
    headRow.append(iconSpan, titleSpan);
    if (isSuggested) {
      const badge = document.createElement("span");
      badge.className = "appearancePresetTag";
      badge.textContent = "Your class";
      headRow.append(badge);
    }
    const sumSpan = document.createElement("span");
    sumSpan.className = "appearanceOptionSummary muted";
    sumSpan.textContent = p.summary;
    btn.append(headRow, sumSpan);
    btn.addEventListener("click", () => {
      if (!app.character || !app.character.session) return;
      if (applyClassThemePreset(p.id)) renderAppearanceModal();
    });
    presetGrid.appendChild(btn);
  }

  // 3. Sheet Decorators & Flair (3 Orthogonal Axes with Pure-CSS Swatches)
  const activeHeaderMeta = headerDecorators.find(d => d.id === activeDecorators.headerAccent) || headerDecorators[0];
  const activePanelMeta = panelDecorators.find(d => d.id === activeDecorators.panelFlair) || panelDecorators[0];
  const activePortraitMeta = portraitDecorators.find(d => d.id === activeDecorators.portraitFrame) || portraitDecorators[0];
  const decActiveLabel = dlg.querySelector("#appearanceDecoratorActive");
  if (decActiveLabel) {
    decActiveLabel.textContent = hasChar
      ? ("This character · " + (activeHeaderMeta?.label || "Clean") + " / " + (activePanelMeta?.label || "Clean") + " / " + (activePortraitMeta?.label || "Clean"))
      : "Per-character";
  }
  const decNote = dlg.querySelector("#appearanceDecoratorNote");
  if (decNote) {
    decNote.hidden = hasChar;
    if (!hasChar) decNote.textContent = "Open or create a character to customize sheet decorators and flair.";
  }

  _renderDecoratorSubGroup(dlg.querySelector("#appearanceHeaderDecoratorGrid"), headerDecorators, {
    kind: "header",
    activeId: activeDecorators.headerAccent,
    hasChar,
    dataAttr: "data-appearance-header-decorator",
    disabledReason: "Open or create a character to set header decorators",
    undoLabel: "Changed header decorator",
    axisKey: "headerAccent"
  });

  _renderDecoratorSubGroup(dlg.querySelector("#appearancePanelDecoratorGrid"), panelDecorators, {
    kind: "panel",
    activeId: activeDecorators.panelFlair,
    hasChar,
    dataAttr: "data-appearance-panel-decorator",
    disabledReason: "Open or create a character to set panel decorators",
    undoLabel: "Changed panel decorator",
    axisKey: "panelFlair"
  });

  _renderDecoratorSubGroup(dlg.querySelector("#appearancePortraitDecoratorGrid"), portraitDecorators, {
    kind: "portrait",
    activeId: activeDecorators.portraitFrame,
    hasChar,
    dataAttr: "data-appearance-portrait-decorator",
    disabledReason: "Open or create a character to set portrait decorators",
    undoLabel: "Changed portrait decorator",
    axisKey: "portraitFrame"
  });

  // 4. Faction Skin
  const activeFactionMeta = factionSkins.find(f => f.id === activeFaction) || factionSkins[0];
  const activeFactionLabel = dlg.querySelector("#appearanceFactionActive");
  if (activeFactionLabel) {
    activeFactionLabel.textContent = hasChar
      ? ("This character · " + (activeFactionMeta?.label || "None"))
      : "Per-character";
  }
  const factionNote = dlg.querySelector("#appearanceFactionNote");
  if (factionNote) {
    factionNote.hidden = hasChar;
    if (!hasChar) factionNote.textContent = "Open or create a character to choose a per-character faction skin.";
  }

  const searchInput = dlg.querySelector("#appearanceFactionSearch");
  const query = String(searchInput?.value || "").trim().toLowerCase();
  const factionGrid = dlg.querySelector("#appearanceFactionGrid");
  factionGrid.textContent = "";
  const filteredFactions = factionSkins.filter(f => {
    if (!query) return true;
    return f.label.toLowerCase().includes(query) || f.id.toLowerCase().includes(query) || f.summary.toLowerCase().includes(query);
  });
  if (!filteredFactions.length) {
    const emptyMsg = document.createElement("p");
    emptyMsg.className = "muted appearanceEmpty";
    emptyMsg.textContent = "No faction skins match \"" + searchInput.value.trim() + "\".";
    factionGrid.appendChild(emptyMsg);
    return;
  }
  for (const f of filteredFactions) {
    const btn = document.createElement("button");
    btn.type = "button";
    const selected = hasChar ? (f.id === activeFaction) : (f.id === "");
    btn.className = "appearanceOptionBtn" + (selected ? " is-selected" : "");
    btn.dataset.appearanceFaction = f.id;
    btn.setAttribute("aria-pressed", String(selected));
    if (!hasChar) {
      _disableAppearanceButton(btn, "Open or create a character to set a faction skin");
    }
    const titleSpan = document.createElement("span");
    titleSpan.className = "appearanceOptionTitle";
    titleSpan.textContent = f.label;
    const sumSpan = document.createElement("span");
    sumSpan.className = "appearanceOptionSummary muted";
    sumSpan.textContent = f.summary;
    btn.append(titleSpan, sumSpan);
    btn.addEventListener("click", () => {
      if (!app.character || !app.character.session) return;
      if (f.id === activeFaction) return;
      if (typeof update === "function") {
        update("Changed faction skin", session => {
          session.faction = f.id;
        });
      } else {
        app.character.session.faction = f.id;
        if (typeof save === "function") save();
        if (typeof render === "function") render();
      }
      renderAppearanceModal();
    });
    factionGrid.appendChild(btn);
  }
}

function openAppearanceModal(trigger) {
  const dlg = _ensureAppearanceModal();
  if (!dlg.open) dlg._trigger = trigger || document.activeElement || null;
  const searchInput = dlg.querySelector("#appearanceFactionSearch");
  if (searchInput) searchInput.value = "";
  renderAppearanceModal();
  if (!dlg.open) dlg.showModal();
  dlg.querySelector("#appearanceModalTitle")?.focus();
}
