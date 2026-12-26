/* ============================================================================
   Pass 6T.1 + Pass 6T.7c + Pass 6T.30b.2 + Pass M7u.14b + Pass M7u.14c + Pass M7u.26a + Pass M7u.28:
   Unobstructed Live-Preview Docked Global Preferences Drawer (#preferencesModal)
   with 1-Tap Peek Sheet Mode & 6 Dedicated Pages (Base Themes, Color Palette,
   Symbol / Crest, Decorators, Display, Inventory & Rules), Pinned Live Preview
   + Atomic Undo, Shared wireRovingKeyNav(), and Zero Nested Scrollboxes.
   Lazy-loaded via loadLazyScript("application/appearance.js"); precached in sw.js.
   Preserves backward-compatible openAppearanceModal() / renderAppearanceModal()
   and { tab: "theme" } -> "themes" entry points (2-way synced with #inventoryPane
   and #abilitiesPane).
   Zero external CDN dependencies; strict docs/ui-style-guide.md compliance.
   ============================================================================ */

const PREFERENCES_TABS = Object.freeze(["themes", "palette", "symbol", "decorators", "display", "inventory"]);
const PREFERENCES_APPEARANCE_TABS = Object.freeze(["themes", "palette", "symbol", "decorators"]);
const BASE_THEME_DISPLAY_ORDER = Object.freeze(["starfield", "dark", "light", "holopad", "ship-hud"]);
const STARFIELD_PERF_LOCAL_KEY = "sw5e.starfield.perf.v1";
const STARFIELD_MOTION_MODES = Object.freeze(["auto", "static", "animated"]);
const SYMBOL_CATEGORIES = Object.freeze([
  Object.freeze({ id: "all", label: "All" }),
  Object.freeze({ id: "faction", label: "Factions" }),
  Object.freeze({ id: "faction-bonus", label: "Bonus Crests" }),
  Object.freeze({ id: "class", label: "Classes" })
]);
const SYMBOL_CATEGORY_LABELS = Object.freeze({
  "faction": "Faction",
  "faction-bonus": "Bonus Crest",
  "class": "Class"
});

let _activePreferencesTab = "themes";
let _activeSymbolCategory = "all";

function _disableAppearanceButton(btn, describedById = "") {
  btn.disabled = true;
  if (describedById) {
    btn.setAttribute("aria-describedby", describedById);
  } else {
    btn.removeAttribute("aria-describedby");
  }
}

function _enableAppearanceButton(btn) {
  btn.disabled = false;
  btn.removeAttribute("aria-describedby");
}

function normalizePreferencesTab(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (s === "theme") return "themes";
  return PREFERENCES_TABS.includes(s) ? s : "themes";
}

function setPreferencesPeek(peek, opts = {}) {
  const dlg = document.getElementById("preferencesModal");
  if (!dlg) return false;
  const next = Boolean(peek);
  const wasPeek = dlg.dataset.prefPeek === "true";
  const body = dlg.querySelector(".prefBody");
  const peekBtn = dlg.querySelector("#prefPeekBtn");
  const peekBar = dlg.querySelector("#prefPeekBar");
  const restoreBtn = dlg.querySelector("#prefRestoreBtn");
  if (next && !wasPeek && body) {
    dlg._savedPrefScrollTop = body.scrollTop || 0;
  }
  if (next) {
    dlg.dataset.prefPeek = "true";
  } else {
    delete dlg.dataset.prefPeek;
  }
  if (peekBtn) peekBtn.setAttribute("aria-pressed", String(next));
  if (peekBar) peekBar.hidden = !next;
  if (!next && wasPeek && body && typeof dlg._savedPrefScrollTop === "number") {
    body.scrollTop = dlg._savedPrefScrollTop;
  }
  if (typeof document !== "undefined" && document.body) {
    document.body.classList.toggle("has-pref-drawer-open", Boolean(dlg.open && !next));
  }
  if (opts.focus !== false && dlg.open) {
    if (next && restoreBtn) restoreBtn.focus();
    else if (!next && peekBtn) peekBtn.focus();
  }
  return next;
}

function setPreferencesTab(tabId, opts = {}) {
  const prev = _activePreferencesTab;
  const next = normalizePreferencesTab(tabId);
  _activePreferencesTab = next;
  const dlg = document.getElementById("preferencesModal");
  if (!dlg) return next;
  const tabs = dlg.querySelectorAll('[role="tab"][data-pref-tab]');
  for (const tab of tabs) {
    const isActive = tab.dataset.prefTab === next;
    tab.setAttribute("aria-selected", String(isActive));
    tab.tabIndex = isActive ? 0 : -1;
    tab.classList.toggle("is-active", isActive);
    if (isActive) {
      if (prev !== next) {
        triggerAurebeshDecodeFlash(tab);
      }
      if (typeof tab.scrollIntoView === "function") {
        tab.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
      if (opts.focus) tab.focus();
    }
  }
  const panels = dlg.querySelectorAll('[role="tabpanel"][data-pref-panel]');
  for (const panel of panels) {
    panel.hidden = panel.dataset.prefPanel !== next;
  }
  const livePreview = dlg.querySelector("#appearanceLivePreview");
  if (livePreview) {
    livePreview.hidden = !PREFERENCES_APPEARANCE_TABS.includes(next);
  }
  if (prev !== next && !opts.preserveScroll) {
    const body = dlg.querySelector(".prefBody");
    if (body) body.scrollTop = 0;
  }
  return next;
}

function _isCharAppearanceTarget() {
  return isCharacterAppearanceTarget();
}

function _getActiveAppearance() {
  return getEffectiveAppearance();
}

function applyClassThemePreset(presetId) {
  const preset = getClassThemePresetById(presetId);
  if (!preset) return false;
  const activeTheme = getActiveBaseTheme();
  const eff = _getActiveAppearance();
  const activeFaction = eff.faction || "";
  const activeDec = eff.uiDecorators || { headerAccents: [], panelFlairs: [], portraitFrames: [], headerAccent: "none", panelFlair: "none", portraitFrame: "none" };
  const presetDec = normalizeUiDecorators({ headerAccent: preset.headerAccent, panelFlair: preset.panelFlair, portraitFrame: preset.portraitFrame });
  if (
    activeTheme === preset.baseTheme &&
    activeFaction === preset.faction &&
    activeDec.headerAccents.join(" ") === presetDec.headerAccents.join(" ") &&
    activeDec.panelFlairs.join(" ") === presetDec.panelFlairs.join(" ") &&
    activeDec.portraitFrames.join(" ") === presetDec.portraitFrames.join(" ")
  ) {
    return false;
  }
  if (_isCharAppearanceTarget()) {
    if (isShowcaseDemoMounted()) {
      setBaseTheme(preset.baseTheme);
      update("Applied " + preset.label + " theme preset", session => {
        session.faction = preset.faction;
        session.uiDecorators = normalizeUiDecorators({ headerAccent: preset.headerAccent, panelFlair: preset.panelFlair, portraitFrame: preset.portraitFrame });
        if (!session.appearanceOverrides || typeof session.appearanceOverrides !== "object") session.appearanceOverrides = {};
        session.appearanceOverrides.faction = true;
        session.appearanceOverrides.uiDecorators = true;
      });
      return true;
    }
    const prevTheme = activeTheme;
    const prevLight = Boolean(app.light);
    app.theme = preset.baseTheme;
    app.light = preset.baseTheme === "light";
    update("Applied " + preset.label + " theme preset", session => {
      session.faction = preset.faction;
      session.uiDecorators = normalizeUiDecorators({ headerAccent: preset.headerAccent, panelFlair: preset.panelFlair, portraitFrame: preset.portraitFrame });
      if (!session.appearanceOverrides || typeof session.appearanceOverrides !== "object") session.appearanceOverrides = {};
      session.appearanceOverrides.faction = true;
      session.appearanceOverrides.uiDecorators = true;
    });
    if (Array.isArray(app.history) && app.history.length) {
      const top = app.history[app.history.length - 1];
      top.previousTheme = prevTheme;
      top.previousLight = prevLight;
      save();
    }
    return true;
  }
  updateGlobalAppearance("Applied " + preset.label + " theme preset", ga => {
    ga.faction = preset.faction;
    ga.uiDecorators = presetDec;
  }, { theme: preset.baseTheme });
  return true;
}

function _ensurePreferencesModal() {
  let dlg = document.getElementById("preferencesModal");
  if (dlg) return dlg;
  dlg = document.createElement("dialog");
  dlg.id = "preferencesModal";
  dlg.className = "sheetDialog modalCatalog prefModal";
  dlg.setAttribute("aria-labelledby", "preferencesModalTitle");
  dlg.innerHTML = [
    '<div class="dialogHeader prefDrawerHeader">',
    '  <div class="prefHeaderTitleGroup"><h2 id="preferencesModalTitle" tabindex="-1">Preferences</h2><div id="preferencesModalSub" class="muted">Live sheet preview · Themes, display &amp; rules</div></div>',
    '  <div class="prefHeaderActions">',
    '    <button type="button" id="prefPeekBtn" class="prefPeekBtn" aria-pressed="false">Peek sheet</button>',
    '    <button type="button" id="closePreferencesModal" class="dialogClose" aria-label="Close"><svg class="dialogCloseIcon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M4 4L12 12M12 4L4 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>',
    '  </div>',
    '</div>',
    '<div id="prefPeekBar" class="prefPeekBar" hidden>',
    '  <span class="prefPeekLabel">Previewing sheet</span>',
    '  <button type="button" id="prefRestoreBtn" class="prefRestoreBtn">Restore preferences</button>',
    '</div>',
    '<div id="preferencesTablist" class="prefTablist" role="tablist" aria-label="Preferences sections">',
    '  <div class="prefTabGroup" role="presentation" data-pref-group="appearance">',
    '    <span class="prefTabGroupLabel" aria-hidden="true">Appearance</span>',
    '    <div class="prefTabGroupRow" role="presentation">',
    '      <button type="button" id="prefTabThemes" class="prefTabBtn is-active" role="tab" aria-selected="true" aria-controls="prefPanelThemes" data-pref-tab="themes" tabindex="0">Base Themes</button>',
    '      <button type="button" id="prefTabPalette" class="prefTabBtn" role="tab" aria-selected="false" aria-controls="prefPanelPalette" data-pref-tab="palette" tabindex="-1">Color Palette</button>',
    '      <button type="button" id="prefTabSymbol" class="prefTabBtn" role="tab" aria-selected="false" aria-controls="prefPanelSymbol" data-pref-tab="symbol" tabindex="-1">Symbol / Crest</button>',
    '      <button type="button" id="prefTabDecorators" class="prefTabBtn" role="tab" aria-selected="false" aria-controls="prefPanelDecorators" data-pref-tab="decorators" tabindex="-1">Decorators</button>',
    '    </div>',
    '  </div>',
    '  <div class="prefTabGroup" role="presentation" data-pref-group="sheet-rules">',
    '    <span class="prefTabGroupLabel" aria-hidden="true">Sheet &amp; Rules</span>',
    '    <div class="prefTabGroupRow" role="presentation">',
    '      <button type="button" id="prefTabDisplay" class="prefTabBtn" role="tab" aria-selected="false" aria-controls="prefPanelDisplay" data-pref-tab="display" tabindex="-1">Display</button>',
    '      <button type="button" id="prefTabInventory" class="prefTabBtn" role="tab" aria-selected="false" aria-controls="prefPanelInventory" data-pref-tab="inventory" tabindex="-1">Inventory &amp; Rules</button>',
    '    </div>',
    '  </div>',
    '</div>',
    '<div id="appearanceLivePreview" class="appearanceLivePreview prefPinnedPreview" aria-live="polite">',
    '  <div class="appearancePreviewVisual">',
    '    <span id="appearancePreviewCrest" class="appearancePreviewCrest" aria-hidden="true"></span>',
    '    <div class="appearancePreviewCopy">',
    '      <div id="appearancePreviewTitle" class="appearancePreviewTitle"></div>',
    '      <div id="appearancePreviewDetail" class="appearancePreviewDetail muted"></div>',
    '    </div>',
    '  </div>',
    '  <button type="button" id="appearanceUndoBtn" class="appearanceUndoBtn">Undo</button>',
    '</div>',
    '<div class="dialogBody appearanceBody prefBody">',
    '  <div id="prefPanelThemes" class="prefPanel" role="tabpanel" aria-labelledby="prefTabThemes" data-pref-panel="themes">',
    '    <section class="appearanceSection" aria-labelledby="appearanceBaseThemeHeading">',
    '      <div class="appearanceSectionHead">',
    '        <h3 id="appearanceBaseThemeHeading">Base Theme</h3>',
    '        <span id="appearanceBaseThemeActive" class="muted"></span>',
    '      </div>',
    '      <div id="appearanceThemeGrid" class="appearanceGrid appearanceThemeGrid" role="group" aria-labelledby="appearanceBaseThemeHeading"></div>',
    '    </section>',
    '    <section class="appearanceSection" aria-labelledby="appearanceClassPresetHeading">',
    '      <div class="appearanceSectionHead">',
    '        <h3 id="appearanceClassPresetHeading">Class Theme Presets</h3>',
    '        <span id="appearanceClassPresetActive" class="muted"></span>',
    '      </div>',
    '      <p id="appearanceClassPresetNote" class="muted appearanceNote" hidden></p>',
    '      <div id="appearanceClassPresetGrid" class="appearanceGrid" role="group" aria-labelledby="appearanceClassPresetHeading"></div>',
    '    </section>',
    '  </div>',
    '  <div id="prefPanelPalette" class="prefPanel" role="tabpanel" aria-labelledby="prefTabPalette" data-pref-panel="palette" hidden>',
    '    <section class="appearanceSection" aria-labelledby="appearanceFactionHeading">',
    '      <div class="appearanceSectionHead">',
    '        <h3 id="appearanceFactionHeading">Color Palette</h3>',
    '        <span id="appearanceFactionActive" class="muted"></span>',
    '      </div>',
    '      <p id="appearanceFactionNote" class="muted appearanceNote"></p>',
    '      <div class="appearanceFilterRow">',
    '        <input type="search" id="appearanceFactionSearch" class="appearanceSearch" placeholder="Filter color palettes..." aria-label="Filter color palettes" autocomplete="off">',
    '      </div>',
    '      <div id="appearanceFactionGrid" class="appearanceGrid appearancePaletteGrid" role="group" aria-labelledby="appearanceFactionHeading"></div>',
    '    </section>',
    '    <section id="prefCustomPaletteSection" class="appearanceSection prefCustomPaletteSection" aria-labelledby="prefCustomPaletteHeading">',
    '      <div class="appearanceSectionHead">',
    '        <h3 id="prefCustomPaletteHeading">Custom Accent Slots</h3>',
    '        <button type="button" id="prefResetCustomPaletteBtn" class="prefCustomResetBtn">Reset all slots</button>',
    '      </div>',
    '      <p id="prefCustomPaletteNote" class="muted appearanceNote"></p>',
    '      <div id="prefCustomPaletteSlots" class="prefCustomPaletteSlots"></div>',
    '    </section>',
    '  </div>',
    '  <div id="prefPanelSymbol" class="prefPanel" role="tabpanel" aria-labelledby="prefTabSymbol" data-pref-panel="symbol" hidden>',
    '    <section class="appearanceSection" aria-labelledby="appearanceSymbolHeading">',
    '      <div class="appearanceSectionHead">',
    '        <h3 id="appearanceSymbolHeading">Symbol / Crest</h3>',
    '        <span id="appearanceSymbolActive" class="muted"></span>',
    '      </div>',
    '      <p id="appearanceSymbolNote" class="muted appearanceNote" hidden></p>',
    '      <div id="appearanceSymbolModeGrid" class="appearanceGrid prefTwoColGrid" role="group" aria-label="Symbol mode"></div>',
    '      <div id="prefSymbolLayoutSection" class="prefSymbolLayoutSection" aria-labelledby="prefSymbolLayoutHeading">',
    '        <div class="appearanceSectionHead">',
    '          <h4 id="prefSymbolLayoutHeading" class="prefSymbolLayoutHeading">Crest Placement &amp; Size</h4>',
    '          <button type="button" id="prefSymbolLayoutResetBtn" class="appearanceDecResetBtn">Reset</button>',
    '        </div>',
    '        <div id="prefSymbolLayoutActive" class="prefSymbolLayoutSummary muted"></div>',
    '        <p id="prefSymbolLayoutNote" class="muted appearanceNote" hidden></p>',
    '        <div class="prefSymbolLayoutGroup">',
    '          <span id="prefSymbolPosLabel" class="appearanceSubLabel muted">Position</span>',
    '          <div id="prefSymbolPosGroup" class="prefSymbolLayoutBtnRow prefSymbolPosGrid" role="group" aria-labelledby="prefSymbolPosLabel"></div>',
    '        </div>',
    '        <div class="prefSymbolLayoutGroup">',
    '          <span id="prefSymbolSizeLabel" class="appearanceSubLabel muted">Size</span>',
    '          <div id="prefSymbolSizeGroup" class="prefSymbolLayoutBtnRow" role="group" aria-labelledby="prefSymbolSizeLabel"></div>',
    '        </div>',
    '        <div id="prefSymbolGranularControls" class="prefSymbolSliderList"></div>',
    '      </div>',
    '      <div class="appearanceSymbolFilterBar">',
    '        <div id="appearanceSymbolCategoryBar" class="appearanceSymbolCats" role="group" aria-label="Symbol category"></div>',
    '        <input type="search" id="appearanceSymbolSearch" class="appearanceSearch" placeholder="Filter symbols &amp; crests..." aria-label="Filter symbols and crests" autocomplete="off">',
    '      </div>',
    '      <div id="appearanceSymbolGrid" class="appearanceGrid appearanceSymbolGrid" role="group" aria-labelledby="appearanceSymbolHeading"></div>',
    '    </section>',
    '  </div>',
    '  <div id="prefPanelDecorators" class="prefPanel" role="tabpanel" aria-labelledby="prefTabDecorators" data-pref-panel="decorators" hidden>',
    '    <section class="appearanceSection" aria-labelledby="appearanceDecoratorHeading">',
    '      <div class="appearanceSectionHead">',
    '        <h3 id="appearanceDecoratorHeading">Sheet Decorators &amp; Flair</h3>',
    '        <div class="appearanceDecHeadRight">',
    '          <span id="appearanceDecoratorActive" class="muted"></span>',
    '          <button type="button" id="appearanceDecoratorResetAllBtn" class="appearanceDecResetBtn">Reset all</button>',
    '        </div>',
    '      </div>',
    '      <p id="appearanceDecoratorNote" class="muted appearanceNote" hidden></p>',
    '      <div class="appearanceSubGroup">',
    '        <div class="appearanceSubHead">',
    '          <span id="appearanceHeaderDecoratorLabel" class="appearanceSubLabel muted">Header &amp; Banner</span>',
    '          <button type="button" id="appearanceHeaderDecoratorClearBtn" class="appearanceDecClearBtn" data-decorator-clear="header">Clear</button>',
    '        </div>',
    '        <div id="appearanceHeaderDecoratorGrid" class="appearanceGrid" role="group" aria-labelledby="appearanceHeaderDecoratorLabel"></div>',
    '      </div>',
    '      <div class="appearanceSubGroup">',
    '        <div class="appearanceSubHead">',
    '          <span id="appearancePanelDecoratorLabel" class="appearanceSubLabel muted">Panels &amp; Dividers</span>',
    '          <button type="button" id="appearancePanelDecoratorClearBtn" class="appearanceDecClearBtn" data-decorator-clear="panel">Clear</button>',
    '        </div>',
    '        <div id="appearancePanelDecoratorGrid" class="appearanceGrid" role="group" aria-labelledby="appearancePanelDecoratorLabel"></div>',
    '      </div>',
    '      <div class="appearanceSubGroup">',
    '        <div class="appearanceSubHead">',
    '          <span id="appearancePortraitDecoratorLabel" class="appearanceSubLabel muted">Portrait Frame</span>',
    '          <button type="button" id="appearancePortraitDecoratorClearBtn" class="appearanceDecClearBtn" data-decorator-clear="portrait">Clear</button>',
    '        </div>',
    '        <div id="appearancePortraitDecoratorGrid" class="appearanceGrid" role="group" aria-labelledby="appearancePortraitDecoratorLabel"></div>',
    '        <p id="appearancePortraitDecoratorNote" class="muted appearanceSubNote">Reticle Brackets combines freely with either ring style.</p>',
    '      </div>',
    '    </section>',
    '  </div>',
    '  <div id="prefPanelDisplay" class="prefPanel" role="tabpanel" aria-labelledby="prefTabDisplay" data-pref-panel="display" hidden>',
    '    <section class="appearanceSection" aria-labelledby="prefConditionalActionsHeading">',
    '      <div class="appearanceSectionHead">',
    '        <h3 id="prefConditionalActionsHeading">Combat Actions</h3>',
    '        <span id="prefHideConditionalActionsActive" class="muted"></span>',
    '      </div>',
    '      <button type="button" id="prefHideConditionalActionsToggle" class="appearanceOptionBtn appearanceToggleRow" role="switch" aria-checked="false">',
    '        <span class="appearanceToggleCopy">',
    '          <span class="appearanceOptionTitle">Show unavailable conditional actions</span>',
    '          <span class="appearanceOptionSummary muted">Show combat actions whose runtime or turn condition is unmet (such as Rage-only actions or turn-gated Bonus Action attacks) disabled with requirement cues. Turn off to hide them until unlocked.</span>',
    '        </span>',
    '        <span id="prefHideConditionalActionsState" class="appearanceToggleState" aria-hidden="true">Off</span>',
    '      </button>',
    '      <button type="button" id="prefHideExhaustedActionsToggle" class="appearanceOptionBtn appearanceToggleRow" role="switch" aria-checked="true">',
    '        <span class="appearanceToggleCopy">',
    '          <span class="appearanceOptionTitle">Show actions with no remaining resources</span>',
    '          <span class="appearanceOptionSummary muted">Show combat actions whose required resource pool has 0 remaining uses. Turn off to hide them while keeping active toggles, unlimited actions, and bypassed actions visible.</span>',
    '        </span>',
    '        <span id="prefHideExhaustedActionsState" class="appearanceToggleState" aria-hidden="true">On</span>',
    '      </button>',
    '      <button type="button" id="prefShowRoutedRidersToggle" class="appearanceOptionBtn appearanceToggleRow" role="switch" aria-checked="false">',
    '        <span class="appearanceToggleCopy">',
    '          <span class="appearanceOptionTitle">Show routed riders in Free Action</span>',
    '          <span class="appearanceOptionSummary muted">Also list weapon-attack and power-cast riders in Free Action instead of showing them only inside the Weapon Attack and Cast Power modals.</span>',
    '        </span>',
    '        <span id="prefShowRoutedRidersState" class="appearanceToggleState" aria-hidden="true">Off</span>',
    '      </button>',
    '      <button type="button" id="prefShowRoutedModalReactionsToggle" class="appearanceOptionBtn appearanceToggleRow" role="switch" aria-checked="false">',
    '        <span class="appearanceToggleCopy">',
    '          <span class="appearanceOptionTitle">Show modal-routed reactions in Reaction</span>',
    '          <span class="appearanceOptionSummary muted">Also list pure self-save reactions in the Reaction column instead of showing them only inside the Saving Throw modal. Ally, multi-domain, and offensive reactions stay visible.</span>',
    '        </span>',
    '        <span id="prefShowRoutedModalReactionsState" class="appearanceToggleState" aria-hidden="true">Off</span>',
    '      </button>',
    '      <button type="button" id="prefShowRoutedModalBonusActionsToggle" class="appearanceOptionBtn appearanceToggleRow" role="switch" aria-checked="false">',
    '        <span class="appearanceToggleCopy">',
    '          <span class="appearanceOptionTitle">Show modal-routed bonus actions in Bonus Action</span>',
    '          <span class="appearanceOptionSummary muted">Always list modal-routed follow-up bonus actions in Bonus Action before they trigger. When off, skipped in-modal follow-ups still appear automatically once unlocked this turn.</span>',
    '        </span>',
    '        <span id="prefShowRoutedModalBonusActionsState" class="appearanceToggleState" aria-hidden="true">Off</span>',
    '      </button>',
    '      <button type="button" id="prefShowMovementOnlyGrantsToggle" class="appearanceOptionBtn appearanceToggleRow" role="switch" aria-checked="false">',
    '        <span class="appearanceToggleCopy">',
    '          <span class="appearanceOptionTitle">Show movement-only grants</span>',
    '          <span class="appearanceOptionSummary muted">Also list movement- and jump-only grants in Free Action and Bonus Action instead of showing them only in the Speed popover.</span>',
    '        </span>',
    '        <span id="prefShowMovementOnlyGrantsState" class="appearanceToggleState" aria-hidden="true">Off</span>',
    '      </button>',
    '      <button type="button" id="prefHideConsumableActionsToggle" class="appearanceOptionBtn appearanceToggleRow" role="switch" aria-checked="true">',
    '        <span class="appearanceToggleCopy">',
    '          <span class="appearanceOptionTitle">Show consumable actions</span>',
    '          <span class="appearanceOptionSummary muted">Show carried consumables, explosives, and poisons in Combat Actions. Turn off when managing them only in Resources → Items.</span>',
    '        </span>',
    '        <span id="prefHideConsumableActionsState" class="appearanceToggleState" aria-hidden="true">On</span>',
    '      </button>',
    '      <button type="button" id="prefHideSituationalPillsToggle" class="appearanceOptionBtn appearanceToggleRow" role="switch" aria-checked="true">',
    '        <span class="appearanceToggleCopy">',
    '          <span class="appearanceOptionTitle">Show situational save &amp; skill pills</span>',
    '          <span class="appearanceOptionSummary muted">Show broad situational modifier pill strips under Saving Throws and Skills. Defense pills, per-row badges, and conditional modifiers inside roll modals always stay visible.</span>',
    '        </span>',
    '        <span id="prefHideSituationalPillsState" class="appearanceToggleState" aria-hidden="true">On</span>',
    '      </button>',
    '    </section>',
    '    <section class="appearanceSection" aria-labelledby="prefAbilityModeHeading">',
    '      <div class="appearanceSectionHead">',
    '        <h3 id="prefAbilityModeHeading">Ability Display Mode</h3>',
    '        <span id="prefAbilityModeActive" class="muted"></span>',
    '      </div>',
    '      <div id="prefAbilityModeGrid" class="appearanceGrid prefTwoColGrid" role="group" aria-labelledby="prefAbilityModeHeading">',
    '        <button type="button" id="prefAbilityModeModBtn" class="appearanceOptionBtn" data-pref-ability-mode="mod-first" aria-pressed="true">',
    '          <span class="appearanceOptionTitle">Modifier-first</span>',
    '          <span class="appearanceOptionSummary muted">Large modifier (+4) with compact ability score (18) on the Abilities tab</span>',
    '        </button>',
    '        <button type="button" id="prefAbilityModeScoreBtn" class="appearanceOptionBtn" data-pref-ability-mode="score-first" aria-pressed="false">',
    '          <span class="appearanceOptionTitle">Score-first</span>',
    '          <span class="appearanceOptionSummary muted">Large ability score (18) with compact modifier (+4) on the Abilities tab</span>',
    '        </button>',
    '      </div>',
    '    </section>',
    '    <section class="appearanceSection" aria-labelledby="appearanceForceColorHeading">',
    '      <div class="appearanceSectionHead">',
    '        <h3 id="appearanceForceColorHeading">Force Point Meter</h3>',
    '        <span id="appearanceForceColorActive" class="muted"></span>',
    '      </div>',
    '      <div id="appearanceAlignmentForceColorToggle" class="appearanceGrid prefTwoColGrid" role="group" aria-labelledby="appearanceForceColorHeading">',
    '        <button type="button" id="appearanceAlignmentForceColorOffBtn" class="appearanceOptionBtn" data-pref-alignment-force-color="false" aria-pressed="false">',
    '          <span class="appearanceOptionTitle">Off</span>',
    '          <span class="appearanceOptionSummary muted">Classic Force Blue regardless of alignment</span>',
    '        </button>',
    '        <button type="button" id="appearanceAlignmentForceColorOnBtn" class="appearanceOptionBtn" data-pref-alignment-force-color="true" aria-pressed="true">',
    '          <span class="appearanceOptionTitle">On</span>',
    '          <span class="appearanceOptionSummary muted">Alignment-reactive (unset defaults to Blue)</span>',
    '        </button>',
    '      </div>',
    '      <div class="appearanceToggleSwatches" aria-hidden="true">',
    '        <span class="appearanceForceSwatch is-light">Light</span>',
    '        <span class="appearanceForceSwatch is-dark">Dark</span>',
    '        <span class="appearanceForceSwatch is-neutral">Balanced</span>',
    '      </div>',
    '    </section>',
    '    <section id="prefSheetWidthSection" class="appearanceSection" aria-labelledby="prefSheetWidthHeading">',
    '      <div class="appearanceSectionHead">',
    '        <h3 id="prefSheetWidthHeading">Desktop Layout Width</h3>',
    '        <span id="prefSheetWidthActive" class="muted"></span>',
    '      </div>',
    '      <div id="prefSheetWidthGrid" class="appearanceGrid prefTwoColGrid" role="group" aria-labelledby="prefSheetWidthHeading">',
    '        <button type="button" id="prefSheetWidthCompactBtn" class="appearanceOptionBtn" data-pref-sheet-width="compact" aria-pressed="false">',
    '          <span class="appearanceOptionTitle">Compact</span>',
    '          <span class="appearanceOptionSummary muted">Narrower 980px reading column for focused play</span>',
    '        </button>',
    '        <button type="button" id="prefSheetWidthStandardBtn" class="appearanceOptionBtn" data-pref-sheet-width="standard" aria-pressed="true">',
    '          <span class="appearanceOptionTitle">Standard</span>',
    '          <span class="appearanceOptionSummary muted">Balanced 1190px layout (default)</span>',
    '        </button>',
    '        <button type="button" id="prefSheetWidthWideBtn" class="appearanceOptionBtn" data-pref-sheet-width="wide" aria-pressed="false">',
    '          <span class="appearanceOptionTitle">Wide</span>',
    '          <span class="appearanceOptionSummary muted">Roomier 1440px canvas for wide desktop monitors</span>',
    '        </button>',
    '        <button type="button" id="prefSheetWidthFullBtn" class="appearanceOptionBtn" data-pref-sheet-width="full" aria-pressed="false">',
    '          <span class="appearanceOptionTitle">Full</span>',
    '          <span class="appearanceOptionSummary muted">Edge-to-edge desktop width with minimal side margins</span>',
    '        </button>',
    '      </div>',
    '      <p id="prefSheetWidthNote" class="muted appearanceNote">Applies on desktop and wide screens; phones always use full viewport width.</p>',
    '    </section>',
    '    <section id="prefReduceMotionSection" class="appearanceSection" aria-labelledby="prefReduceMotionHeading">',
    '      <div class="appearanceSectionHead">',
    '        <h3 id="prefReduceMotionHeading">Animations &amp; Motion</h3>',
    '        <span id="prefReduceAnimationsActive" class="muted"></span>',
    '      </div>',
    '      <div id="prefReduceAnimationsToggle" class="appearanceGrid prefTwoColGrid" role="group" aria-labelledby="prefReduceMotionHeading">',
    '        <button type="button" id="prefReduceAnimationsOffBtn" class="appearanceOptionBtn" data-pref-reduce-animations="false" aria-pressed="true">',
    '          <span class="appearanceOptionTitle">Off</span>',
    '          <span class="appearanceOptionSummary muted">Normal animations and UI transitions</span>',
    '        </button>',
    '        <button type="button" id="prefReduceAnimationsOnBtn" class="appearanceOptionBtn" data-pref-reduce-animations="true" aria-pressed="false">',
    '          <span class="appearanceOptionTitle">On</span>',
    '          <span class="appearanceOptionSummary muted">Disable starfield motion, holopad/HUD flicker, Aurebesh decode-flash &amp; UI transitions</span>',
    '        </button>',
    '      </div>',
    '    </section>',
    '    <section id="prefStarfieldModeSection" class="appearanceSection" aria-labelledby="prefStarfieldModeHeading">',
    '      <div class="appearanceSectionHead">',
    '        <h3 id="prefStarfieldModeHeading">Starfield Backdrop</h3>',
    '        <span id="prefStarfieldModeActive" class="muted"></span>',
    '      </div>',
    '      <div id="prefStarfieldModeGrid" class="appearanceGrid prefThreeColGrid" role="group" aria-labelledby="prefStarfieldModeHeading">',
    '        <button type="button" id="prefStarfieldModeAutoBtn" class="appearanceOptionBtn" data-pref-starfield-mode="auto" aria-pressed="true">',
    '          <span class="appearanceOptionTitle">Auto</span>',
    '          <span class="appearanceOptionSummary muted">Hardware-aware gating with low-FPS static fallback</span>',
    '        </button>',
    '        <button type="button" id="prefStarfieldModeStaticBtn" class="appearanceOptionBtn" data-pref-starfield-mode="static" aria-pressed="false">',
    '          <span class="appearanceOptionTitle">Static</span>',
    '          <span class="appearanceOptionSummary muted">Zero-CPU cached star backdrop on Star Wars themes</span>',
    '        </button>',
    '        <button type="button" id="prefStarfieldModeAnimatedBtn" class="appearanceOptionBtn" data-pref-starfield-mode="animated" aria-pressed="false">',
    '          <span class="appearanceOptionTitle">Animated</span>',
    '          <span class="appearanceOptionSummary muted">Force animated drift, cursor glow &amp; hyperspace jumps</span>',
    '        </button>',
    '      </div>',
    '      <p id="prefStarfieldModeNote" class="muted appearanceNote"></p>',
    '    </section>',
    '  </div>',
    '  <div id="prefPanelInventory" class="prefPanel" role="tabpanel" aria-labelledby="prefTabInventory" data-pref-panel="inventory" hidden>',
    '    <p id="prefInventoryNote" class="muted appearanceNote" hidden></p>',
    '    <section class="appearanceSection" aria-labelledby="prefPrereqHeading">',
    '      <div class="appearanceSectionHead">',
    '        <h3 id="prefPrereqHeading">House Rules · Prerequisites</h3>',
    '        <span id="prefPrereqActive" class="muted"></span>',
    '      </div>',
    '      <div id="prefGlobalIgnorePrereqsToggle" class="appearanceGrid prefTwoColGrid" role="group" aria-labelledby="prefPrereqHeading">',
    '        <button type="button" id="prefGlobalIgnorePrereqsEnforceBtn" class="appearanceOptionBtn" data-pref-global-ignore-prereqs="false" aria-pressed="true">',
    '          <span class="appearanceOptionTitle">Enforce</span>',
    '          <span class="appearanceOptionSummary muted">Enforce RAW prerequisites by default</span>',
    '        </button>',
    '        <button type="button" id="prefGlobalIgnorePrereqsIgnoreBtn" class="appearanceOptionBtn" data-pref-global-ignore-prereqs="true" aria-pressed="false">',
    '          <span class="appearanceOptionTitle">Ignore</span>',
    '          <span class="appearanceOptionSummary muted">Bypass prerequisites by default</span>',
    '        </button>',
    '      </div>',
    '      <div class="appearanceSubHead">',
    '        <span id="prefCharPrereqsLabel" class="muted">This character override</span>',
    '        <span id="prefCharPrereqsActive" class="muted"></span>',
    '      </div>',
    '      <div id="prefCharPrereqsGrid" class="appearanceGrid prefThreeColGrid" role="group" aria-labelledby="prefCharPrereqsLabel">',
    '        <button type="button" id="prefCharPrereqsInheritBtn" class="appearanceOptionBtn" data-pref-char-prereqs="inherit" aria-pressed="true">',
    '          <span class="appearanceOptionTitle">Use global</span>',
    '          <span id="prefCharPrereqsInheritHint" class="appearanceOptionSummary muted">Follows global default</span>',
    '        </button>',
    '        <button type="button" id="prefCharPrereqsBypassBtn" class="appearanceOptionBtn" data-pref-char-prereqs="true" aria-pressed="false">',
    '          <span class="appearanceOptionTitle">Bypass</span>',
    '          <span class="appearanceOptionSummary muted">Ignore prerequisites on this character</span>',
    '        </button>',
    '        <button type="button" id="prefCharPrereqsEnforceBtn" class="appearanceOptionBtn" data-pref-char-prereqs="false" aria-pressed="false">',
    '          <span class="appearanceOptionTitle">Enforce RAW</span>',
    '          <span class="appearanceOptionSummary muted">Always require prerequisites on this character</span>',
    '        </button>',
    '      </div>',
    '    </section>',
    '    <section class="appearanceSection" aria-labelledby="prefHandLimitsHeading">',
    '      <div class="appearanceSectionHead">',
    '        <h3 id="prefHandLimitsHeading">House Rules · Hand Limits</h3>',
    '        <span id="prefHandLimitsActive" class="muted"></span>',
    '      </div>',
    '      <div id="prefGlobalIgnoreHandLimitsToggle" class="appearanceGrid prefTwoColGrid" role="group" aria-labelledby="prefHandLimitsHeading">',
    '        <button type="button" id="prefGlobalIgnoreHandLimitsEnforceBtn" class="appearanceOptionBtn" data-pref-global-ignore-hand-limits="false" aria-pressed="true">',
    '          <span class="appearanceOptionTitle">Enforce</span>',
    '          <span class="appearanceOptionSummary muted">Enforce RAW hand capacity by default</span>',
    '        </button>',
    '        <button type="button" id="prefGlobalIgnoreHandLimitsIgnoreBtn" class="appearanceOptionBtn" data-pref-global-ignore-hand-limits="true" aria-pressed="false">',
    '          <span class="appearanceOptionTitle">Ignore</span>',
    '          <span class="appearanceOptionSummary muted">Bypass hand limits by default</span>',
    '        </button>',
    '      </div>',
    '      <div class="appearanceSubHead">',
    '        <span id="prefCharHandLimitsLabel" class="muted">This character override</span>',
    '        <span id="prefCharHandLimitsActive" class="muted"></span>',
    '      </div>',
    '      <div id="prefCharHandLimitsGrid" class="appearanceGrid prefThreeColGrid" role="group" aria-labelledby="prefCharHandLimitsLabel">',
    '        <button type="button" id="prefCharHandLimitsInheritBtn" class="appearanceOptionBtn" data-pref-char-hand-limits="inherit" aria-pressed="true">',
    '          <span class="appearanceOptionTitle">Use global</span>',
    '          <span id="prefCharHandLimitsInheritHint" class="appearanceOptionSummary muted">Follows global default</span>',
    '        </button>',
    '        <button type="button" id="prefCharHandLimitsBypassBtn" class="appearanceOptionBtn" data-pref-char-hand-limits="true" aria-pressed="false">',
    '          <span class="appearanceOptionTitle">Bypass</span>',
    '          <span class="appearanceOptionSummary muted">Ignore hand limits on this character</span>',
    '        </button>',
    '        <button type="button" id="prefCharHandLimitsEnforceBtn" class="appearanceOptionBtn" data-pref-char-hand-limits="false" aria-pressed="false">',
    '          <span class="appearanceOptionTitle">Enforce RAW</span>',
    '          <span class="appearanceOptionSummary muted">Always enforce hand capacity on this character</span>',
    '        </button>',
    '      </div>',
    '      <div class="appearanceSubHead">',
    '        <span id="prefHandCapOverrideLabel" class="muted">Hand capacity override</span>',
    '        <span id="prefHandCapOverrideActive" class="muted"></span>',
    '      </div>',
    '      <div class="row wrap" role="group" aria-labelledby="prefHandCapOverrideLabel">',
    '        <div class="invQtyStepper">',
    '          <button type="button" id="prefHandCapDecBtn" class="invQtyBtn" aria-label="Decrease hand capacity override">−</button>',
    '          <span id="prefHandCapOverrideValue" class="invQtyVal">2</span>',
    '          <button type="button" id="prefHandCapIncBtn" class="invQtyBtn" aria-label="Increase hand capacity override">+</button>',
    '        </div>',
    '        <button type="button" id="prefHandCapResetBtn" class="swActionUseBtn" hidden>Reset</button>',
    '      </div>',
    '    </section>',
    '    <section class="appearanceSection" aria-labelledby="prefEncumbranceHeading">',
    '      <div class="appearanceSectionHead">',
    '        <h3 id="prefEncumbranceHeading">Encumbrance Mode</h3>',
    '        <span id="prefEncumbranceActive" class="muted"></span>',
    '      </div>',
    '      <div id="prefEncumbranceGrid" class="appearanceGrid prefTwoColGrid" role="group" aria-labelledby="prefEncumbranceHeading">',
    '        <button type="button" id="prefEncumbranceStandardBtn" class="appearanceOptionBtn" data-pref-encumbrance="standard" aria-pressed="true">',
    '          <span class="appearanceOptionTitle">Standard</span>',
    '          <span class="appearanceOptionSummary muted">Carry up to 15 × Strength lb without speed penalties (default)</span>',
    '        </button>',
    '        <button type="button" id="prefEncumbranceVariantBtn" class="appearanceOptionBtn" data-pref-encumbrance="variant" aria-pressed="false">',
    '          <span class="appearanceOptionTitle">Variant</span>',
    '          <span class="appearanceOptionSummary muted">Encumbered at 5 × Strength (−10 ft); heavily encumbered at 10 × Strength (−20 ft)</span>',
    '        </button>',
    '      </div>',
    '    </section>',
    '    <section class="appearanceSection" aria-labelledby="prefConsumeGearHeading">',
    '      <div class="appearanceSectionHead">',
    '        <h3 id="prefConsumeGearHeading">Equipment &amp; Ammo Consumption</h3>',
    '        <span id="prefConsumeGearActive" class="muted"></span>',
    '      </div>',
    '      <div id="prefConsumeGearToggle" class="appearanceGrid prefTwoColGrid" role="group" aria-labelledby="prefConsumeGearHeading">',
    '        <button type="button" id="prefConsumeGearManualBtn" class="appearanceOptionBtn" data-pref-consume-gear="false" aria-pressed="false">',
    '          <span class="appearanceOptionTitle">Manual</span>',
    '          <span class="appearanceOptionSummary muted">Track equipment &amp; ammo manually</span>',
    '        </button>',
    '        <button type="button" id="prefConsumeGearAutoBtn" class="appearanceOptionBtn" data-pref-consume-gear="true" aria-pressed="true">',
    '          <span class="appearanceOptionTitle">Auto</span>',
    '          <span class="appearanceOptionSummary muted">Deduct ammo, power cells, and consumables automatically in combat</span>',
    '        </button>',
    '      </div>',
    '    </section>',
    '    <p class="muted appearanceNote">Changes stay live-synced with the controls in Inventory.</p>',
    '  </div>',
    '</div>',
    '<footer class="row wrap dialogFooter">',
    '  <button type="button" id="closePreferencesDone" class="restPrimary">Done</button>',
    '</footer>'
  ].join("\n");
  document.body.appendChild(dlg);

  const closeDlg = () => {
    if (dlg.open) dlg.close();
  };
  dlg.querySelector("#closePreferencesModal").addEventListener("click", closeDlg);
  dlg.querySelector("#closePreferencesDone").addEventListener("click", closeDlg);
  dlg.querySelector("#prefPeekBtn").addEventListener("click", () => {
    setPreferencesPeek(dlg.dataset.prefPeek !== "true");
  });
  dlg.querySelector("#prefRestoreBtn").addEventListener("click", () => {
    setPreferencesPeek(false);
  });
  dlg.addEventListener("click", ev => {
    if (ev.target === dlg) closeDlg();
  });
  dlg.addEventListener("close", () => {
    if (typeof document !== "undefined" && document.body) {
      document.body.classList.remove("has-pref-drawer-open");
    }
    setPreferencesPeek(false, { focus: false });
    const trig = dlg._trigger || null;
    dlg._trigger = null;
    restoreDialogFocus(trig, document.getElementById("appearanceBtn") || document.getElementById("sheetMenuBtn"));
  });

  const tablist = dlg.querySelector("#preferencesTablist");
  tablist.addEventListener("click", ev => {
    const tabBtn = ev.target?.closest?.('[role="tab"][data-pref-tab]');
    if (!tabBtn) return;
    setPreferencesTab(tabBtn.dataset.prefTab);
  });
  wireRovingKeyNav(tablist, {
    itemSelector: '[role="tab"][data-pref-tab]',
    orientation: "horizontal",
    wrap: true,
    onSelect: tabEl => {
      setPreferencesTab(tabEl.dataset.prefTab, { focus: true });
    }
  });

  dlg.querySelector("#prefResetCustomPaletteBtn").addEventListener("click", () => {
    resetCustomPalette();
    renderPreferencesModal();
  });
    dlg.querySelector("#appearanceUndoBtn").addEventListener("click", () => {
    if (Array.isArray(app.history) && app.history.length) {
      undo();
      renderPreferencesModal();
    }
  });
  dlg.querySelector("#appearanceFactionSearch").addEventListener("input", () => {
    renderPreferencesModal();
  });
  dlg.querySelector("#appearanceSymbolSearch").addEventListener("input", () => {
    renderPreferencesModal();
  });

  dlg.querySelector("#prefHideConditionalActionsToggle").addEventListener("click", () => {
    const cur = getHideUnavailableConditionalActions();
    setHideUnavailableConditionalActions(!cur);
    renderPreferencesModal();
  });

  dlg.querySelector("#prefHideExhaustedActionsToggle").addEventListener("click", () => {
    const cur = getHideExhaustedResourceActions();
    setHideExhaustedResourceActions(!cur);
    renderPreferencesModal();
  });

  dlg.querySelector("#prefShowRoutedRidersToggle").addEventListener("click", () => {
    const cur = getShowRoutedRidersInFreeAction();
    setShowRoutedRidersInFreeAction(!cur);
    renderPreferencesModal();
  });

  dlg.querySelector("#prefShowRoutedModalReactionsToggle").addEventListener("click", () => {
    const cur = getShowRoutedModalReactions();
    setShowRoutedModalReactions(!cur);
    renderPreferencesModal();
  });

  dlg.querySelector("#prefShowRoutedModalBonusActionsToggle").addEventListener("click", () => {
    const cur = getShowRoutedModalBonusActions();
    setShowRoutedModalBonusActions(!cur);
    renderPreferencesModal();
  });

  dlg.querySelector("#prefShowMovementOnlyGrantsToggle").addEventListener("click", () => {
    const cur = getShowMovementOnlyGrants();
    setShowMovementOnlyGrants(!cur);
    renderPreferencesModal();
  });

  dlg.querySelector("#prefHideConsumableActionsToggle").addEventListener("click", () => {
    const cur = getHideConsumableActions();
    setHideConsumableActions(!cur);
    renderPreferencesModal();
  });

  dlg.querySelector("#prefHideSituationalPillsToggle").addEventListener("click", () => {
    const cur = getHideSituationalPills();
    setHideSituationalPills(!cur);
    renderPreferencesModal();
  });

  for (const btn of dlg.querySelectorAll("[data-pref-ability-mode]")) {
    btn.addEventListener("click", () => {
      const targetMode = btn.dataset.prefAbilityMode;
      const curMode = getAbilityDisplayMode();
      if (targetMode === curMode) return;
      setAbilityDisplayMode(targetMode);
      renderPreferencesModal();
    });
  }

  for (const btn of dlg.querySelectorAll("[data-pref-alignment-force-color]")) {
    btn.addEventListener("click", () => {
      const targetVal = btn.dataset.prefAlignmentForceColor === "true";
      const curVal = Boolean(getAlignmentForceColor());
      if (targetVal === curVal) return;
      setAlignmentForceColor(targetVal);
      renderPreferencesModal();
    });
  }

  for (const btn of dlg.querySelectorAll("[data-pref-sheet-width]")) {
    btn.addEventListener("click", () => {
      const targetWidth = btn.dataset.prefSheetWidth;
      const curWidth = getSheetWidth();
      if (targetWidth === curWidth) return;
      setSheetWidth(targetWidth);
      renderPreferencesModal();
    });
  }

  for (const btn of dlg.querySelectorAll("[data-pref-reduce-animations]")) {
    btn.addEventListener("click", () => {
      const targetVal = btn.dataset.prefReduceAnimations === "true";
      const curVal = Boolean(getReduceAnimations());
      if (targetVal === curVal) return;
      setReduceAnimations(targetVal);
      renderPreferencesModal();
    });
  }

  for (const btn of dlg.querySelectorAll("[data-pref-starfield-mode]")) {
    btn.addEventListener("click", () => {
      const targetMode = STARFIELD_MOTION_MODES.includes(btn.dataset.prefStarfieldMode)
        ? btn.dataset.prefStarfieldMode
        : "auto";
      if (typeof setStarfieldMotionOverride === "function") {
        setStarfieldMotionOverride(targetMode);
      } else {
        try {
          if (typeof localStorage !== "undefined" && localStorage) {
            localStorage.setItem(STARFIELD_PERF_LOCAL_KEY, JSON.stringify({
              mode: targetMode,
              autoDowngraded: false,
              downgradedAt: 0,
              avgFrameMs: 0
            }));
          }
        } catch (_) {
        }
      }
      renderPreferencesModal();
    });
  }

  window.addEventListener("sw5e:starfield-perf-change", () => {
    if (dlg.open) _renderDisplayTab(dlg);
  });

  for (const btn of dlg.querySelectorAll("[data-pref-global-ignore-prereqs]")) {
    btn.addEventListener("click", () => {
      const nextVal = btn.dataset.prefGlobalIgnorePrereqs === "true";
      const cur = Boolean(getGlobalRules()?.ignorePrerequisites);
      if (nextVal === cur) return;
      const lbl = nextVal ? "Enabled global prerequisite bypass" : "Disabled global prerequisite bypass";
      setGlobalRules({ ignorePrerequisites: nextVal }, { label: lbl });
      renderPreferencesModal();
    });
  }

  for (const btn of dlg.querySelectorAll("[data-pref-char-prereqs]")) {
    btn.addEventListener("click", () => {
      if (!app.character || !app.character.session) return;
      const rawMode = btn.dataset.prefCharPrereqs;
      const nextVal = rawMode === "true" ? true : (rawMode === "false" ? false : null);
      const curVal = normalizeIgnorePrerequisitesOverride(app.character.session.ignorePrerequisites);
      if (nextVal === curVal) return;
      const lbl = nextVal === true
        ? "Bypassed prerequisites for this character"
        : (nextVal === false ? "Enforced RAW prerequisites for this character" : "Set character prerequisites to follow global default");
      update(lbl, next => {
        next.ignorePrerequisites = nextVal;
      });
      renderPreferencesModal();
    });
  }

  for (const btn of dlg.querySelectorAll("[data-pref-global-ignore-hand-limits]")) {
    btn.addEventListener("click", () => {
      const nextVal = btn.dataset.prefGlobalIgnoreHandLimits === "true";
      const cur = Boolean(getGlobalRules()?.ignoreHandLimits);
      if (nextVal === cur) return;
      const lbl = nextVal ? "Enabled global hand-limit bypass" : "Disabled global hand-limit bypass";
      setGlobalRules({ ignoreHandLimits: nextVal }, { label: lbl });
      renderPreferencesModal();
    });
  }

  for (const btn of dlg.querySelectorAll("[data-pref-char-hand-limits]")) {
    btn.addEventListener("click", () => {
      if (!app.character || !app.character.session) return;
      const rawMode = btn.dataset.prefCharHandLimits;
      const nextVal = rawMode === "true" ? true : (rawMode === "false" ? false : null);
      const curVal = normalizeIgnoreHandLimitsOverride(app.character.session.ignoreHandLimits);
      if (nextVal === curVal) return;
      const lbl = nextVal === true
        ? "Bypassed hand limits for this character"
        : (nextVal === false ? "Enforced RAW hand limits for this character" : "Set character hand limits to follow global default");
      update(lbl, next => {
        next.ignoreHandLimits = nextVal;
      });
      renderPreferencesModal();
    });
  }

  const _stepHandCapOverride = delta => {
    if (!app.character || !app.character.session) return;
    const hInfo = resolveHandCapacity(app.character.profile, app.character.session);
    const rawCap = Number.isFinite(hInfo?.rawCapacity) ? hInfo.rawCapacity : 2;
    const curOverride = normalizeHandCapacityOverride(app.character.session.handCapacityOverride);
    const base = curOverride !== null ? curOverride : rawCap;
    const nextVal = Math.max(1, base + delta);
    if (nextVal === curOverride) return;
    const lbl = "Set hand capacity override to " + nextVal;
    update(lbl, next => {
      next.handCapacityOverride = nextVal;
    });
    renderPreferencesModal();
  };
  dlg.querySelector("#prefHandCapDecBtn")?.addEventListener("click", () => _stepHandCapOverride(-1));
  dlg.querySelector("#prefHandCapIncBtn")?.addEventListener("click", () => _stepHandCapOverride(1));
  dlg.querySelector("#prefHandCapResetBtn")?.addEventListener("click", () => {
    if (!app.character || !app.character.session) return;
    const curOverride = normalizeHandCapacityOverride(app.character.session.handCapacityOverride);
    if (curOverride === null) return;
    update("Reset hand capacity override", next => {
      next.handCapacityOverride = null;
    });
    renderPreferencesModal();
  });

  for (const btn of dlg.querySelectorAll("[data-pref-encumbrance]")) {
    btn.addEventListener("click", () => {
      if (!app.character || !app.character.session) return;
      const targetMode = btn.dataset.prefEncumbrance === "variant" ? "variant" : "standard";
      const curMode = normalizeEncumbranceMode(app.character.session.encumbranceMode);
      if (targetMode === curMode) return;
      update("Switched encumbrance mode", next => {
        next.encumbranceMode = targetMode;
      });
      renderPreferencesModal();
    });
  }

  for (const btn of dlg.querySelectorAll("[data-pref-consume-gear]")) {
    btn.addEventListener("click", () => {
      if (!app.character || !app.character.session) return;
      const nextTrack = btn.dataset.prefConsumeGear === "true";
      const curTrack = isEquipmentConsumptionTracked(app.character.session);
      if (nextTrack === curTrack) return;
      update(nextTrack ? "Enabled equipment resource consumption" : "Disabled equipment resource consumption", next => {
        next.trackEquipmentConsumption = nextTrack;
      });
      renderPreferencesModal();
    });
  }

  dlg.querySelector("#appearanceDecoratorResetAllBtn")?.addEventListener("click", () => {
    const cur = _getActiveAppearance().uiDecorators || { headerAccents: [], panelFlairs: [], portraitFrames: [] };
    if (!cur.headerAccents.length && !cur.panelFlairs.length && !cur.portraitFrames.length) return;
    const emptyDec = normalizeUiDecorators(null);
    if (_isCharAppearanceTarget()) {
      update("Reset all sheet decorators", session => {
        session.uiDecorators = emptyDec;
        if (!session.appearanceOverrides || typeof session.appearanceOverrides !== "object") session.appearanceOverrides = {};
        session.appearanceOverrides.uiDecorators = true;
      });
    } else {
      updateGlobalAppearance("Reset all sheet decorators", ga => {
        ga.uiDecorators = emptyDec;
      });
    }
    renderPreferencesModal();
  });

  for (const clearBtn of dlg.querySelectorAll("[data-decorator-clear]")) {
    clearBtn.addEventListener("click", () => {
      const axis = clearBtn.dataset.decoratorClear;
      const cur = _getActiveAppearance().uiDecorators || { headerAccents: [], panelFlairs: [], portraitFrames: [] };
      const arr = axis === "header" ? cur.headerAccents : (axis === "panel" ? cur.panelFlairs : cur.portraitFrames);
      if (!arr || !arr.length) return;
      const label = axis === "header" ? "Cleared header decorators" : (axis === "panel" ? "Cleared panel decorators" : "Cleared portrait decorators");
      if (_isCharAppearanceTarget()) {
        update(label, session => {
          const base = normalizeUiDecorators(cur);
          session.uiDecorators = toggleUiDecorator(base, axis, "none");
          if (!session.appearanceOverrides || typeof session.appearanceOverrides !== "object") session.appearanceOverrides = {};
          session.appearanceOverrides.uiDecorators = true;
        });
      } else {
        updateGlobalAppearance(label, ga => {
          ga.uiDecorators = toggleUiDecorator(ga.uiDecorators, axis, "none");
        });
      }
      renderPreferencesModal();
    });
  }

  return dlg;
}

function _ensureAppearanceModal() {
  return _ensurePreferencesModal();
}

function _renderDecoratorSubGroup(gridEl, items, opts) {
  if (!gridEl) return;
  gridEl.textContent = "";
  const activeSet = new Set(Array.isArray(opts.activeIds) ? opts.activeIds : []);
  const selectable = items.filter(d => d && d.id !== "none");
  for (const d of selectable) {
    const btn = document.createElement("button");
    btn.type = "button";
    const selected = activeSet.has(d.id);
    btn.className = "appearanceOptionBtn appearanceDecBtn" + (selected ? " is-selected" : "");
    btn.setAttribute(opts.dataAttr, d.id);
    btn.setAttribute("aria-pressed", String(selected));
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
      const actionVerb = selected ? "Removed " : "Added ";
      const undoText = actionVerb + d.label + " decorator";
      const curDec = _getActiveAppearance().uiDecorators;
      if (_isCharAppearanceTarget()) {
        update(undoText, session => {
          session.uiDecorators = toggleUiDecorator(curDec, opts.kind, d.id);
          if (!session.appearanceOverrides || typeof session.appearanceOverrides !== "object") session.appearanceOverrides = {};
          session.appearanceOverrides.uiDecorators = true;
        });
      } else {
        updateGlobalAppearance(undoText, ga => {
          ga.uiDecorators = toggleUiDecorator(ga.uiDecorators, opts.kind, d.id);
        });
      }
      renderPreferencesModal();
    });
    gridEl.appendChild(btn);
  }
}

function _renderLiveThemePreview(dlg, ctx) {
  const { activeThemeMeta, activeFactionMeta, activeSymbol, resolvedSymbol, customPalette, activeDecoratorLabels } = ctx;
  const crestBox = dlg.querySelector("#appearancePreviewCrest");
  if (crestBox) {
    crestBox.textContent = "";
    if (resolvedSymbol && resolvedSymbol.url) {
      const iconSpan = document.createElement("span");
      iconSpan.className = "swUiIcon appearancePreviewCrestIcon";
      iconSpan.setAttribute("aria-hidden", "true");
      applySvgMaskIcon(iconSpan, "./" + resolvedSymbol.url);
      crestBox.classList.remove("is-empty");
      crestBox.appendChild(iconSpan);
    } else {
      crestBox.classList.add("is-empty");
      crestBox.textContent = "—";
    }
  }
  const titleEl = dlg.querySelector("#appearancePreviewTitle");
  if (titleEl) {
    const baseLabel = activeThemeMeta?.label || "Default";
    const palLabel = activeFactionMeta?.label || "None (Default)";
    titleEl.textContent = baseLabel + " · " + palLabel;
  }
  const detailEl = dlg.querySelector("#appearancePreviewDetail");
  if (detailEl) {
    let symText = "None";
    if (activeSymbol === "match") {
      symText = resolvedSymbol && resolvedSymbol.url
        ? ("Match palette (" + resolvedSymbol.label + ")")
        : "Match palette (None)";
    } else if (activeSymbol !== "none" && resolvedSymbol && resolvedSymbol.label) {
      symText = resolvedSymbol.label;
    }
    const decNames = Array.isArray(activeDecoratorLabels) ? activeDecoratorLabels.filter(Boolean) : [];
    const decText = decNames.length ? decNames.join(" · ") : "Clean";
    const customNote = (hasCustomPalette(customPalette))
      ? " · Custom accents"
      : "";
    detailEl.textContent = "Symbol: " + symText + " · Decorators: " + decText + customNote;
  }
  const undoBtn = dlg.querySelector("#appearanceUndoBtn");
  if (undoBtn) {
    const canUndo = Boolean(Array.isArray(app.history) && app.history.length > 0);
    if (canUndo) {
      _enableAppearanceButton(undoBtn);
    } else {
      _disableAppearanceButton(undoBtn);
    }
  }
  syncAppearanceBtnCue({
    faction: activeFactionMeta?.id || "",
    factionSymbol: activeSymbol,
    resolvedSymbol,
    customPalette
  });
}

function _renderPaletteSwatch(factionMetaOrId, isLight) {
  const factionMeta = factionMetaOrId && typeof factionMetaOrId === "object"
    ? factionMetaOrId
    : (getFactionSkinById(factionMetaOrId));
  const tuple = factionMeta && factionMeta.swatches
    ? (isLight ? factionMeta.swatches.light : factionMeta.swatches.dark)
    : (getFactionSwatchTuple(typeof factionMetaOrId === "string" ? factionMetaOrId : "", isLight));
  const swatch = document.createElement("span");
  swatch.className = "appearancePaletteSwatch";
  swatch.setAttribute("aria-hidden", "true");
  swatch.style.setProperty("--swatch-bg", tuple[0]);
  swatch.style.setProperty("--swatch-primary", tuple[1]);
  swatch.style.setProperty("--swatch-trim", tuple[2]);
  for (const role of ["is-bg", "is-primary", "is-trim"]) {
    const dot = document.createElement("span");
    dot.className = "appearanceSwatchDot " + role;
    swatch.appendChild(dot);
  }
  return swatch;
}

function _getCuratedPaletteChips(slotKey, isLight) {
  const skins = typeof FACTION_SKINS !== "undefined" ? FACTION_SKINS : [];
  const indices = slotKey === "primary" ? [1, 2] : [2, 1];
  const minDist = isLight ? 28 : 42;
  const seen = new Set();
  const chips = [];
  for (const idx of indices) {
    for (const f of skins) {
      const tuple = f && f.swatches ? (isLight ? f.swatches.light : f.swatches.dark) : null;
      if (!tuple || !tuple[idx]) continue;
      const hex = normalizeHexColor(tuple[idx]);
      if (!hex || seen.has(hex)) continue;
      const rgb = hexToRgb(hex);
      if (rgb && chips.some(c => {
        const o = hexToRgb(c.hex);
        if (!o) return false;
        const dist = Math.abs(rgb.r - o.r) + Math.abs(rgb.g - o.g) + Math.abs(rgb.b - o.b);
        return dist < minDist;
      })) continue;
      seen.add(hex);
      chips.push({ hex, label: f.label });
      if (chips.length >= 10) return chips;
    }
    if (chips.length >= 8) break;
  }
  return chips;
}

function _commitCustomPaletteSlot(slotKey, hex) {
  setCustomPaletteSlot(slotKey, hex);
  renderPreferencesModal();
}

function _renderCustomPaletteSection(dlg, ctx) {
  const { isCharTarget, activeFaction, customPalette: ctxCP, isLight } = ctx;
  const slotsWrap = dlg.querySelector("#prefCustomPaletteSlots");
  const noteEl = dlg.querySelector("#prefCustomPaletteNote");
  const resetBtn = dlg.querySelector("#prefResetCustomPaletteBtn");
  if (!slotsWrap) return;
  const customPalette = normalizeCustomPalette(ctxCP);
  const anyActive = Boolean(customPalette.primary || customPalette.trim || customPalette.secondary);
  if (noteEl) {
    noteEl.textContent = isCharTarget
      ? "Optional per-character overrides guarded automatically for WCAG AA readability."
      : "Optional app-wide overrides guarded automatically for WCAG AA readability.";
  }
  if (resetBtn) {
    if (anyActive) {
      _enableAppearanceButton(resetBtn);
    } else {
      _disableAppearanceButton(resetBtn);
    }
  }
  const surfaces = resolvePaletteSurfaceHexes(activeFaction, isLight);
  const baseTuple = getFactionSwatchTuple(activeFaction, isLight);
  const slotDefs = typeof CUSTOM_PALETTE_SLOTS !== "undefined" ? CUSTOM_PALETTE_SLOTS : [
    { key: "primary", label: "Interactive Accent", summary: "Links, active tabs, focus rings & primary buttons", minRatio: 4.5, ratioLabel: "4.5:1 AA text" },
    { key: "trim", label: "Trim & Crest", summary: "Header borders, faction watermark & decorative accents", minRatio: 3.0, ratioLabel: "3.0:1 AA UI" },
    { key: "secondary", label: "Secondary Highlight", summary: "Theme chrome highlights, reticles & secondary accents", minRatio: 3.0, ratioLabel: "3.0:1 AA UI" }
  ];

  slotsWrap.textContent = "";
  for (const slot of slotDefs) {
    const rawHex = customPalette[slot.key] || "";
    const defaultHex = slot.key === "primary" ? baseTuple[1] : baseTuple[2];
    const guarded = rawHex
      ? enforceWcagContrast(rawHex, surfaces, slot.minRatio)
      : { hex: rawHex || defaultHex, adjusted: false, ratio: Number(Math.min(...surfaces.map(bg => wcagContrastRatio(defaultHex, bg))).toFixed(2)) };

    const card = document.createElement("div");
    card.className = "prefCustomSlotCard" + (rawHex ? " is-customized" : "");
    card.dataset.customSlotCard = slot.key;

    const head = document.createElement("div");
    head.className = "prefCustomSlotHead";
    const titleWrap = document.createElement("div");
    titleWrap.className = "prefCustomSlotTitleWrap";
    const title = document.createElement("span");
    title.className = "prefCustomSlotTitle";
    title.textContent = slot.label;
    const badge = document.createElement("span");
    badge.className = "prefCustomContrastBadge" + (rawHex ? " is-active" : "");
    badge.dataset.customContrastBadge = slot.key;
    badge.textContent = "AA " + guarded.ratio.toFixed(1) + ":1";
    titleWrap.append(title, badge);
    if (rawHex && guarded.adjusted) {
      const adjBadge = document.createElement("span");
      adjBadge.className = "prefCustomAdjustedBadge";
      adjBadge.dataset.customAdjusted = slot.key;
      adjBadge.textContent = "Auto-adjusted";
      titleWrap.appendChild(adjBadge);
    }

    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "prefCustomSlotClearBtn";
    clearBtn.dataset.customClearSlot = slot.key;
    clearBtn.textContent = "Clear";
    if (!rawHex) {
      _disableAppearanceButton(clearBtn);
    }
    clearBtn.addEventListener("click", () => _commitCustomPaletteSlot(slot.key, ""));
    head.append(titleWrap, clearBtn);

    const summary = document.createElement("p");
    summary.className = "prefCustomSlotSummary muted";
    summary.textContent = slot.summary + " (" + slot.ratioLabel + ")";

    const chipRow = document.createElement("div");
    chipRow.className = "prefCustomChipRow";
    chipRow.setAttribute("role", "group");
    chipRow.setAttribute("aria-label", slot.label + " Star Wars color chips");
    const chips = _getCuratedPaletteChips(slot.key, isLight);
    for (const chip of chips) {
      const chipBtn = document.createElement("button");
      chipBtn.type = "button";
      const isSelected = Boolean(rawHex && rawHex === chip.hex);
      chipBtn.className = "prefCustomChip" + (isSelected ? " is-selected" : "");
      chipBtn.dataset.customSlot = slot.key;
      chipBtn.dataset.customHex = chip.hex;
      chipBtn.setAttribute("aria-pressed", String(isSelected));
      chipBtn.setAttribute("aria-label", slot.label + ": " + chip.label + " (" + chip.hex.toUpperCase() + ")");
      chipBtn.style.setProperty("--chip-color", chip.hex);
      const dot = document.createElement("span");
      dot.className = "prefCustomChipDot";
      dot.setAttribute("aria-hidden", "true");
      chipBtn.appendChild(dot);
      chipBtn.addEventListener("click", () => _commitCustomPaletteSlot(slot.key, chip.hex));
      chipRow.appendChild(chipBtn);
    }

    const pickerRow = document.createElement("div");
    pickerRow.className = "prefCustomPickerRow";
    const pickerLabel = document.createElement("label");
    pickerLabel.className = "prefCustomPickerLabel";
    const inputId = "prefCustomColor_" + slot.key;
    pickerLabel.setAttribute("for", inputId);
    pickerLabel.textContent = "Custom color";
    const colorInput = document.createElement("input");
    colorInput.type = "color";
    colorInput.id = inputId;
    colorInput.className = "prefCustomColorInput";
    colorInput.dataset.customColorInput = slot.key;
    colorInput.value = guarded.hex || defaultHex;
    colorInput.setAttribute("aria-label", "Pick custom " + slot.label + " color");
    colorInput.addEventListener("change", e => {
      _commitCustomPaletteSlot(slot.key, e.target.value);
    });
    const hexReadout = document.createElement("span");
    hexReadout.className = "prefCustomHexReadout";
    hexReadout.dataset.customHexReadout = slot.key;
    hexReadout.textContent = rawHex
      ? (guarded.adjusted ? (guarded.hex.toUpperCase() + " (from " + rawHex.toUpperCase() + ")") : guarded.hex.toUpperCase())
      : ("Default (" + defaultHex.toUpperCase() + ")");
    pickerRow.append(pickerLabel, colorInput, hexReadout);

    card.append(head, summary, chipRow, pickerRow);
    slotsWrap.appendChild(card);
  }
}

function _selectSymbol(symbolId) {
  setFactionSymbol(symbolId);
  renderPreferencesModal();
}

function _formatSignedOffsetPx(val) {
  const n = Number(val) || 0;
  if (n === 0) return "0px";
  return (n > 0 ? "+" : "\u2212") + Math.abs(n) + "px";
}

function _isDefaultSymbolLayout(layout) {
  return layout.position === DEFAULT_FACTION_SYMBOL_LAYOUT.position &&
    layout.size === DEFAULT_FACTION_SYMBOL_LAYOUT.size &&
    layout.offsetX === DEFAULT_FACTION_SYMBOL_LAYOUT.offsetX &&
    layout.offsetY === DEFAULT_FACTION_SYMBOL_LAYOUT.offsetY &&
    layout.scale === DEFAULT_FACTION_SYMBOL_LAYOUT.scale &&
    layout.opacity === DEFAULT_FACTION_SYMBOL_LAYOUT.opacity;
}

function _renderSymbolLayoutControls(dlg, ctx) {
  const { activeLayout: ctxLayout, resolvedSymbol } = ctx;
  const positions = SW5E_SYMBOL_POSITIONS;
  const sizes = SW5E_SYMBOL_SIZES;
  const bounds = SW5E_SYMBOL_LAYOUT_BOUNDS;
  const activeLayout = normalizeFactionSymbolLayout(ctxLayout);
  const hasActiveCrest = Boolean(resolvedSymbol && resolvedSymbol.id && resolvedSymbol.url);
  const isDefault = _isDefaultSymbolLayout(activeLayout);
  const isLightTheme = getActiveBaseTheme() === "light";
  const isCompactViewport = typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(max-width: 720px)").matches;
  const autoOpacityDisplay = isLightTheme ? "6.5%" : (isCompactViewport ? "7.5%" : "9%");
  const autoOpacityPct = isLightTheme ? 7 : (isCompactViewport ? 8 : 9);

  const posMeta = positions.find(p => p.id === activeLayout.position) || positions[2];
  const sizeMeta = sizes.find(s => s.id === activeLayout.size) || sizes[1];
  const activeLabel = dlg.querySelector("#prefSymbolLayoutActive");
  if (activeLabel) {
    if (!hasActiveCrest) {
      activeLabel.textContent = "No active crest";
    } else {
      const parts = [posMeta.label, sizeMeta.label];
      if (activeLayout.offsetX !== 0 || activeLayout.offsetY !== 0) {
        parts.push("X " + _formatSignedOffsetPx(activeLayout.offsetX) + " Y " + _formatSignedOffsetPx(activeLayout.offsetY));
      }
      if (activeLayout.scale !== 100) parts.push(activeLayout.scale + "%");
      if (activeLayout.opacity !== null) parts.push(activeLayout.opacity + "% op");
      activeLabel.textContent = parts.join(" · ");
    }
  }
  const resetBtn = dlg.querySelector("#prefSymbolLayoutResetBtn");
  if (resetBtn) {
    resetBtn.disabled = !hasActiveCrest || isDefault;
    resetBtn.onclick = () => {
      if (!hasActiveCrest || isDefault) return;
      setFactionSymbolLayout({ ...DEFAULT_FACTION_SYMBOL_LAYOUT });
      renderPreferencesModal();
    };
  }
  const noteEl = dlg.querySelector("#prefSymbolLayoutNote");
  if (noteEl) {
    noteEl.hidden = hasActiveCrest;
    if (!hasActiveCrest) {
      noteEl.textContent = "Select a crest or active faction palette to position and size the watermark.";
    }
  }

  const posGroup = dlg.querySelector("#prefSymbolPosGroup");
  if (posGroup) {
    posGroup.textContent = "";
    for (const pos of positions) {
      const btn = document.createElement("button");
      btn.type = "button";
      const selected = activeLayout.position === pos.id;
      btn.className = "prefSymbolLayoutBtn prefSymbolAnchorBtn" + (selected ? " is-selected" : "");
      btn.dataset.symbolPos = pos.id;
      btn.setAttribute("aria-pressed", String(selected));
      btn.textContent = pos.label;
      if (!hasActiveCrest) {
        _disableAppearanceButton(btn, "prefSymbolLayoutNote");
      }
      btn.addEventListener("click", () => {
        if (!hasActiveCrest || activeLayout.position === pos.id) return;
        setFactionSymbolLayout({ position: pos.id });
        renderPreferencesModal();
      });
      posGroup.appendChild(btn);
    }
  }

  const sizeGroup = dlg.querySelector("#prefSymbolSizeGroup");
  if (sizeGroup) {
    sizeGroup.textContent = "";
    for (const sz of sizes) {
      const btn = document.createElement("button");
      btn.type = "button";
      const selected = activeLayout.size === sz.id;
      btn.className = "prefSymbolLayoutBtn" + (selected ? " is-selected" : "");
      btn.dataset.symbolSize = sz.id;
      btn.setAttribute("aria-pressed", String(selected));
      btn.textContent = sz.label;
      if (!hasActiveCrest) {
        _disableAppearanceButton(btn, "prefSymbolLayoutNote");
      }
      btn.addEventListener("click", () => {
        if (!hasActiveCrest || activeLayout.size === sz.id) return;
        setFactionSymbolLayout({ size: sz.id });
        renderPreferencesModal();
      });
      sizeGroup.appendChild(btn);
    }
  }

  const granularHost = dlg.querySelector("#prefSymbolGranularControls");
  if (granularHost) {
    granularHost.textContent = "";
    const sliderDefs = [
      {
        key: "offsetX",
        id: "prefSymbolOffsetX",
        label: "Horizontal offset (X)",
        min: bounds.offsetMin,
        max: bounds.offsetMax,
        step: bounds.offsetStep,
        value: activeLayout.offsetX,
        format: v => _formatSignedOffsetPx(v),
        decLabel: "Decrease horizontal offset",
        incLabel: "Increase horizontal offset"
      },
      {
        key: "offsetY",
        id: "prefSymbolOffsetY",
        label: "Vertical offset (Y)",
        min: bounds.offsetMin,
        max: bounds.offsetMax,
        step: bounds.offsetStep,
        value: activeLayout.offsetY,
        format: v => _formatSignedOffsetPx(v),
        decLabel: "Decrease vertical offset",
        incLabel: "Increase vertical offset"
      },
      {
        key: "scale",
        id: "prefSymbolScale",
        label: "Scale",
        min: bounds.scaleMin,
        max: bounds.scaleMax,
        step: bounds.scaleStep,
        value: activeLayout.scale,
        format: v => String(v) + "%",
        decLabel: "Decrease crest scale",
        incLabel: "Increase crest scale"
      },
      {
        key: "opacity",
        id: "prefSymbolOpacity",
        label: "Opacity",
        min: bounds.opacityMin,
        max: bounds.opacityMax,
        step: bounds.opacityStep,
        value: activeLayout.opacity === null ? autoOpacityPct : activeLayout.opacity,
        isAuto: activeLayout.opacity === null,
        format: v => String(v) + "%",
        decLabel: "Decrease crest opacity",
        incLabel: "Increase crest opacity"
      }
    ];

    for (const def of sliderDefs) {
      const row = document.createElement("div");
      row.className = "prefSymbolSliderRow";

      const head = document.createElement("div");
      head.className = "prefSymbolSliderHead";

      const lbl = document.createElement("label");
      lbl.className = "appearanceSubLabel muted";
      lbl.setAttribute("for", def.id);
      lbl.textContent = def.label;

      const valueWrap = document.createElement("div");
      valueWrap.className = "prefSymbolSliderMeta";

      const readout = document.createElement("span");
      readout.className = "prefSymbolSliderValue";
      readout.dataset.symbolReadout = def.key;
      readout.textContent = def.isAuto ? ("Auto (" + autoOpacityDisplay + ")") : def.format(def.value);
      valueWrap.appendChild(readout);

      let autoBtn = null;
      if (def.key === "opacity") {
        autoBtn = document.createElement("button");
        autoBtn.type = "button";
        autoBtn.id = "prefSymbolOpacityAutoBtn";
        autoBtn.className = "prefSymbolAutoBtn" + (activeLayout.opacity === null ? " is-selected" : "");
        autoBtn.textContent = "Auto";
        autoBtn.setAttribute("aria-pressed", String(activeLayout.opacity === null));
        if (!hasActiveCrest) {
          _disableAppearanceButton(autoBtn, "prefSymbolLayoutNote");
        }
        autoBtn.addEventListener("click", () => {
          if (!hasActiveCrest || activeLayout.opacity === null) return;
          setFactionSymbolLayout({ opacity: null });
          renderPreferencesModal();
        });
        valueWrap.appendChild(autoBtn);
      }

      head.append(lbl, valueWrap);

      const track = document.createElement("div");
      track.className = "prefSymbolSliderTrack";

      const decBtn = document.createElement("button");
      decBtn.type = "button";
      decBtn.className = "prefSymbolStepperBtn";
      decBtn.dataset.symbolStep = def.key;
      decBtn.dataset.stepDir = "-1";
      decBtn.setAttribute("aria-label", def.decLabel);
      decBtn.textContent = "\u2212";

      const input = document.createElement("input");
      input.type = "range";
      input.id = def.id;
      input.className = "prefSymbolRange";
      input.dataset.symbolSlider = def.key;
      input.min = String(def.min);
      input.max = String(def.max);
      input.step = String(def.step);
      input.value = String(def.value);
      input.setAttribute("aria-label", def.label);

      const incBtn = document.createElement("button");
      incBtn.type = "button";
      incBtn.className = "prefSymbolStepperBtn";
      incBtn.dataset.symbolStep = def.key;
      incBtn.dataset.stepDir = "1";
      incBtn.setAttribute("aria-label", def.incLabel);
      incBtn.textContent = "+";

      if (!hasActiveCrest) {
        input.disabled = true;
        input.setAttribute("aria-describedby", "prefSymbolLayoutNote");
        _disableAppearanceButton(decBtn, "prefSymbolLayoutNote");
        _disableAppearanceButton(incBtn, "prefSymbolLayoutNote");
      } else {
        decBtn.disabled = def.value <= def.min && !def.isAuto;
        incBtn.disabled = def.value >= def.max && !def.isAuto;
      }

      const previewValue = nextNum => {
        const previewPatch = { [def.key]: nextNum };
        const previewLayout = normalizeFactionSymbolLayout({ ...activeLayout, ...previewPatch });
        readout.textContent = def.format(previewLayout[def.key]);
        if (autoBtn) {
          autoBtn.classList.remove("is-selected");
          autoBtn.setAttribute("aria-pressed", "false");
        }
        syncFactionWatermark(undefined, undefined, previewLayout);
      };

      const commitValue = nextNum => {
        if (!hasActiveCrest) return;
        const patch = { [def.key]: nextNum };
        setFactionSymbolLayout(patch);
        renderPreferencesModal();
      };

      input.addEventListener("input", () => {
        if (!hasActiveCrest) return;
        previewValue(Number(input.value));
      });
      input.addEventListener("change", () => {
        if (!hasActiveCrest) return;
        commitValue(Number(input.value));
      });
      decBtn.addEventListener("click", () => {
        if (!hasActiveCrest) return;
        const base = def.isAuto ? autoOpacityPct : activeLayout[def.key];
        const nextVal = Math.max(def.min, base - def.step);
        commitValue(nextVal);
      });
      incBtn.addEventListener("click", () => {
        if (!hasActiveCrest) return;
        const base = def.isAuto ? autoOpacityPct : activeLayout[def.key];
        const nextVal = Math.min(def.max, base + def.step);
        commitValue(nextVal);
      });

      track.append(decBtn, input, incBtn);
      row.append(head, track);
      granularHost.appendChild(row);
    }
  }
}

function _renderSymbolPickerSection(dlg, ctx) {
  const { scopeLabel, activeFaction, activeSymbol, activeLayout, resolvedSymbol, symbols } = ctx;
  const activeSymbolLabel = dlg.querySelector("#appearanceSymbolActive");
  if (activeSymbolLabel) {
    if (activeSymbol === "match") {
      activeSymbolLabel.textContent = scopeLabel + " · Match palette" + (resolvedSymbol?.url ? (" (" + resolvedSymbol.label + ")") : "");
    } else if (activeSymbol === "none") {
      activeSymbolLabel.textContent = scopeLabel + " · None";
    } else {
      activeSymbolLabel.textContent = scopeLabel + " · " + (resolvedSymbol?.label || activeSymbol);
    }
  }
  const symNote = dlg.querySelector("#appearanceSymbolNote");
  if (symNote) {
    symNote.hidden = true;
  }

  const modeGrid = dlg.querySelector("#appearanceSymbolModeGrid");
  if (modeGrid) {
    modeGrid.textContent = "";
    const paletteCrestMeta = activeFaction
      ? getFactionSkinById(activeFaction)
      : null;
    const modeOptions = [
      {
        id: "match",
        label: "Match palette",
        summary: paletteCrestMeta && paletteCrestMeta.crestUrl
          ? ("Uses " + paletteCrestMeta.label + " crest automatically")
          : "Follows the active color palette's crest",
        iconUrl: paletteCrestMeta && paletteCrestMeta.crestUrl ? paletteCrestMeta.crestUrl : ""
      },
      {
        id: "none",
        label: "None",
        summary: "Hide the background crest watermark completely",
        iconUrl: ""
      }
    ];
    for (const opt of modeOptions) {
      const btn = document.createElement("button");
      btn.type = "button";
      const selected = activeSymbol === opt.id;
      btn.className = "appearanceOptionBtn appearanceSymbolModeBtn" + (selected ? " is-selected" : "");
      btn.dataset.appearanceSymbol = opt.id;
      btn.setAttribute("aria-pressed", String(selected));
      const head = document.createElement("span");
      head.className = "appearanceSymbolHead";
      const iconBadge = document.createElement("span");
      iconBadge.className = "appearanceSymbolBadge" + (opt.iconUrl ? "" : " is-empty");
      iconBadge.setAttribute("aria-hidden", "true");
      if (opt.iconUrl) {
        const iconSpan = document.createElement("span");
        iconSpan.className = "swUiIcon appearanceSymbolIcon";
        applySvgMaskIcon(iconSpan, "./" + opt.iconUrl);
        iconBadge.appendChild(iconSpan);
      } else {
        iconBadge.textContent = opt.id === "none" ? "∅" : "◎";
      }
      const titleSpan = document.createElement("span");
      titleSpan.className = "appearanceOptionTitle";
      titleSpan.textContent = opt.label;
      head.append(iconBadge, titleSpan);
      const sumSpan = document.createElement("span");
      sumSpan.className = "appearanceOptionSummary muted";
      sumSpan.textContent = opt.summary;
      btn.append(head, sumSpan);
      btn.addEventListener("click", () => {
        if (activeSymbol === opt.id) return;
        _selectSymbol(opt.id);
      });
      modeGrid.appendChild(btn);
    }
  }

  // Crest Placement & Size controls (Pass M7u.26c)
  _renderSymbolLayoutControls(dlg, { activeLayout, resolvedSymbol });

  const catBar = dlg.querySelector("#appearanceSymbolCategoryBar");
  if (catBar) {
    catBar.textContent = "";
    for (const cat of SYMBOL_CATEGORIES) {
      const cbtn = document.createElement("button");
      cbtn.type = "button";
      const active = _activeSymbolCategory === cat.id;
      cbtn.className = "appearanceSymbolCatBtn" + (active ? " is-active" : "");
      cbtn.dataset.symbolCategory = cat.id;
      cbtn.setAttribute("aria-pressed", String(active));
      cbtn.textContent = cat.label;
      cbtn.addEventListener("click", () => {
        if (_activeSymbolCategory === cat.id) return;
        _activeSymbolCategory = cat.id;
        renderPreferencesModal();
      });
      catBar.appendChild(cbtn);
    }
  }

  const symSearch = dlg.querySelector("#appearanceSymbolSearch");
  const symQuery = String(symSearch?.value || "").trim().toLowerCase();
  const symGrid = dlg.querySelector("#appearanceSymbolGrid");
  if (!symGrid) return;
  symGrid.textContent = "";
  const emblemList = symbols.filter(s => s.id !== "match" && s.id !== "none");
  const filteredSymbols = emblemList.filter(s => {
    if (_activeSymbolCategory !== "all" && s.category !== _activeSymbolCategory) return false;
    if (!symQuery) return true;
    const catLabel = (SYMBOL_CATEGORY_LABELS[s.category] || s.category || "").toLowerCase();
    return s.label.toLowerCase().includes(symQuery) || s.id.toLowerCase().includes(symQuery) || catLabel.includes(symQuery);
  });
  if (!filteredSymbols.length) {
    const emptyMsg = document.createElement("p");
    emptyMsg.className = "muted appearanceEmpty";
    emptyMsg.textContent = "No symbols match \"" + (symSearch?.value || "").trim() + "\".";
    symGrid.appendChild(emptyMsg);
    return;
  }
  for (const sym of filteredSymbols) {
    const btn = document.createElement("button");
    btn.type = "button";
    const selected = activeSymbol === sym.id;
    btn.className = "appearanceOptionBtn appearanceSymbolBtn" + (selected ? " is-selected" : "");
    btn.dataset.appearanceSymbol = sym.id;
    btn.setAttribute("aria-pressed", String(selected));
    const iconBadge = document.createElement("span");
    iconBadge.className = "appearanceSymbolBadge";
    iconBadge.setAttribute("aria-hidden", "true");
    if (sym.url) {
      const iconSpan = document.createElement("span");
      iconSpan.className = "swUiIcon appearanceSymbolIcon";
      applySvgMaskIcon(iconSpan, "./" + sym.url);
      iconBadge.appendChild(iconSpan);
    }
    const meta = document.createElement("span");
    meta.className = "appearanceSymbolMeta";
    const titleSpan = document.createElement("span");
    titleSpan.className = "appearanceOptionTitle";
    titleSpan.textContent = sym.label;
    const catSpan = document.createElement("span");
    catSpan.className = "appearanceSymbolCat muted";
    catSpan.textContent = SYMBOL_CATEGORY_LABELS[sym.category] || "";
    meta.append(titleSpan, catSpan);
    btn.append(iconBadge, meta);
    btn.addEventListener("click", () => {
      if (activeSymbol === sym.id) return;
      _selectSymbol(sym.id);
    });
    symGrid.appendChild(btn);
  }
}

function _renderDisplayTab(dlg) {
  const hideCond = getHideUnavailableConditionalActions();
  const hideExh = getHideExhaustedResourceActions();
  const showCond = !hideCond;
  const showExh = !hideExh;
  const hideActiveLabel = dlg.querySelector("#prefHideConditionalActionsActive");
  if (hideActiveLabel) {
    hideActiveLabel.textContent = (hideCond && hideExh)
      ? "Global · Hide unmet & depleted"
      : (hideCond ? "Global · Hidden when unmet" : (hideExh ? "Global · Hide depleted" : "Global · All shown"));
  }
  const hideToggle = dlg.querySelector("#prefHideConditionalActionsToggle");
  if (hideToggle) {
    hideToggle.setAttribute("aria-checked", String(showCond));
    hideToggle.classList.toggle("is-selected", showCond);
  }
  const hideState = dlg.querySelector("#prefHideConditionalActionsState");
  if (hideState) {
    hideState.textContent = showCond ? "On" : "Off";
  }
  const hideExhToggle = dlg.querySelector("#prefHideExhaustedActionsToggle");
  if (hideExhToggle) {
    hideExhToggle.setAttribute("aria-checked", String(showExh));
    hideExhToggle.classList.toggle("is-selected", showExh);
  }
  const hideExhState = dlg.querySelector("#prefHideExhaustedActionsState");
  if (hideExhState) {
    hideExhState.textContent = showExh ? "On" : "Off";
  }
  const showRouted = getShowRoutedRidersInFreeAction();
  const showRoutedToggle = dlg.querySelector("#prefShowRoutedRidersToggle");
  if (showRoutedToggle) {
    showRoutedToggle.setAttribute("aria-checked", String(showRouted));
    showRoutedToggle.classList.toggle("is-selected", showRouted);
  }
  const showRoutedState = dlg.querySelector("#prefShowRoutedRidersState");
  if (showRoutedState) {
    showRoutedState.textContent = showRouted ? "On" : "Off";
  }
  const showRoutedModalReactions = getShowRoutedModalReactions();
  const showRoutedModalReactionsToggle = dlg.querySelector("#prefShowRoutedModalReactionsToggle");
  if (showRoutedModalReactionsToggle) {
    showRoutedModalReactionsToggle.setAttribute("aria-checked", String(showRoutedModalReactions));
    showRoutedModalReactionsToggle.classList.toggle("is-selected", showRoutedModalReactions);
  }
  const showRoutedModalReactionsState = dlg.querySelector("#prefShowRoutedModalReactionsState");
  if (showRoutedModalReactionsState) {
    showRoutedModalReactionsState.textContent = showRoutedModalReactions ? "On" : "Off";
  }
  const showRoutedModalBonusActions = getShowRoutedModalBonusActions();
  const showRoutedModalBonusActionsToggle = dlg.querySelector("#prefShowRoutedModalBonusActionsToggle");
  if (showRoutedModalBonusActionsToggle) {
    showRoutedModalBonusActionsToggle.setAttribute("aria-checked", String(showRoutedModalBonusActions));
    showRoutedModalBonusActionsToggle.classList.toggle("is-selected", showRoutedModalBonusActions);
  }
  const showRoutedModalBonusActionsState = dlg.querySelector("#prefShowRoutedModalBonusActionsState");
  if (showRoutedModalBonusActionsState) {
    showRoutedModalBonusActionsState.textContent = showRoutedModalBonusActions ? "On" : "Off";
  }
  const showMovementOnlyGrants = getShowMovementOnlyGrants();
  const showMovementOnlyGrantsToggle = dlg.querySelector("#prefShowMovementOnlyGrantsToggle");
  if (showMovementOnlyGrantsToggle) {
    showMovementOnlyGrantsToggle.setAttribute("aria-checked", String(showMovementOnlyGrants));
    showMovementOnlyGrantsToggle.classList.toggle("is-selected", showMovementOnlyGrants);
  }
  const showMovementOnlyGrantsState = dlg.querySelector("#prefShowMovementOnlyGrantsState");
  if (showMovementOnlyGrantsState) {
    showMovementOnlyGrantsState.textContent = showMovementOnlyGrants ? "On" : "Off";
  }
  const hideConsumable = getHideConsumableActions();
  const showConsumable = !hideConsumable;
  const hideConsumableToggle = dlg.querySelector("#prefHideConsumableActionsToggle");
  if (hideConsumableToggle) {
    hideConsumableToggle.setAttribute("aria-checked", String(showConsumable));
    hideConsumableToggle.classList.toggle("is-selected", showConsumable);
  }
  const hideConsumableState = dlg.querySelector("#prefHideConsumableActionsState");
  if (hideConsumableState) {
    hideConsumableState.textContent = showConsumable ? "On" : "Off";
  }
  const hideSituationalPills = getHideSituationalPills();
  const showSituationalPills = !hideSituationalPills;
  const hideSituationalPillsToggle = dlg.querySelector("#prefHideSituationalPillsToggle");
  if (hideSituationalPillsToggle) {
    hideSituationalPillsToggle.setAttribute("aria-checked", String(showSituationalPills));
    hideSituationalPillsToggle.classList.toggle("is-selected", showSituationalPills);
  }
  const hideSituationalPillsState = dlg.querySelector("#prefHideSituationalPillsState");
  if (hideSituationalPillsState) {
    hideSituationalPillsState.textContent = showSituationalPills ? "On" : "Off";
  }

  const abMode = getAbilityDisplayMode();
  const abActiveLabel = dlg.querySelector("#prefAbilityModeActive");
  if (abActiveLabel) {
    abActiveLabel.textContent = abMode === "score-first" ? "Global · Score-first" : "Global · Modifier-first";
  }
  for (const btn of dlg.querySelectorAll("[data-pref-ability-mode]")) {
    const selected = btn.dataset.prefAbilityMode === abMode;
    btn.setAttribute("aria-pressed", String(selected));
    btn.classList.toggle("is-selected", selected);
  }

  const forceColorOn = Boolean(getAlignmentForceColor());
  const forceColorActiveLabel = dlg.querySelector("#appearanceForceColorActive");
  if (forceColorActiveLabel) {
    forceColorActiveLabel.textContent = forceColorOn ? "Global · Alignment-reactive" : "Global · Classic Force Blue";
  }
  for (const btn of dlg.querySelectorAll("[data-pref-alignment-force-color]")) {
    const selected = (btn.dataset.prefAlignmentForceColor === "true") === forceColorOn;
    btn.setAttribute("aria-pressed", String(selected));
    btn.classList.toggle("is-selected", selected);
  }

  const sheetWidth = getSheetWidth();
  const preset = getSheetWidthPreset(sheetWidth);
  const widthActiveLabel = dlg.querySelector("#prefSheetWidthActive");
  if (widthActiveLabel) {
    const lbl = preset ? (preset.label + " (" + preset.maxWidth + ")") : "Standard (1190px)";
    widthActiveLabel.textContent = "Desktop · " + lbl;
  }
  for (const btn of dlg.querySelectorAll("[data-pref-sheet-width]")) {
    const selected = btn.dataset.prefSheetWidth === sheetWidth;
    btn.setAttribute("aria-pressed", String(selected));
    btn.classList.toggle("is-selected", selected);
  }

  const reduceAnimationsOn = Boolean(getReduceAnimations());
  const sysReducedMotion = Boolean(
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const rmActiveLabel = dlg.querySelector("#prefReduceAnimationsActive");
  if (rmActiveLabel) {
    rmActiveLabel.textContent = reduceAnimationsOn
      ? "Global · Reduced"
      : (sysReducedMotion ? "System · Reduced" : "Global · Normal");
  }
  for (const btn of dlg.querySelectorAll("[data-pref-reduce-animations]")) {
    const selected = (btn.dataset.prefReduceAnimations === "true") === reduceAnimationsOn;
    btn.setAttribute("aria-pressed", String(selected));
    btn.classList.toggle("is-selected", selected);
  }

  let sfPerf = typeof getStarfieldPerfState === "function" ? getStarfieldPerfState() : null;
  if (!sfPerf) {
    let storedMode = "auto";
    let storedAutoDown = false;
    try {
      const raw = typeof localStorage !== "undefined" && localStorage
        ? localStorage.getItem(STARFIELD_PERF_LOCAL_KEY)
        : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          if (STARFIELD_MOTION_MODES.includes(parsed.mode)) storedMode = parsed.mode;
          storedAutoDown = Boolean(parsed.autoDowngraded);
        }
      }
    } catch (_) {}
    const rm = sysReducedMotion || reduceAnimationsOn;
    const reason = rm ? "reduced-motion" : (storedMode === "static" ? "user-static" : (storedMode === "auto" && storedAutoDown ? "fps-downgrade" : "none"));
    sfPerf = {
      mode: storedMode,
      autoDowngraded: storedAutoDown,
      hardwareAccelerated: true,
      reducedMotion: rm,
      systemReducedMotion: sysReducedMotion,
      userReduceAnimations: reduceAnimationsOn,
      effectiveMode: reason === "none" ? "animated" : "static",
      staticReason: reason
    };
  }
  const sfActiveLabel = dlg.querySelector("#prefStarfieldModeActive");
  if (sfActiveLabel) {
    const modeTitle = sfPerf.mode === "static" ? "Static" : (sfPerf.mode === "animated" ? "Animated" : ("Auto (" + (sfPerf.effectiveMode === "static" ? "Static" : "Animated") + ")"));
    sfActiveLabel.textContent = "This device · " + modeTitle;
  }
  for (const btn of dlg.querySelectorAll("[data-pref-starfield-mode]")) {
    const selected = btn.dataset.prefStarfieldMode === sfPerf.mode;
    btn.setAttribute("aria-pressed", String(selected));
    btn.classList.toggle("is-selected", selected);
  }
  const sfNote = dlg.querySelector("#prefStarfieldModeNote");
  if (sfNote) {
    if (reduceAnimationsOn || sfPerf.userReduceAnimations) {
      sfNote.textContent = "Reduce animations is enabled above; starfield stays static. Starfield setting is saved on this device only (not included in library backups).";
    } else if (sfPerf.reducedMotion) {
      sfNote.textContent = "System reduced motion is active; starfield stays static. Saved on this device only (not included in library backups).";
    } else if (sfPerf.mode === "auto" && sfPerf.staticReason === "software-renderer") {
      sfNote.textContent = "Static mode active on this device (software/non-accelerated renderer detected). Choose Animated to override; saved on this device only.";
    } else if (sfPerf.mode === "auto" && sfPerf.staticReason === "fps-downgrade") {
      sfNote.textContent = "Auto-switched to static mode on this device after sustained low frame rates. Choose Auto or Animated to retry; saved on this device only.";
    } else {
      sfNote.textContent = "Saved on this device only (not included in library backups). Applies to Default, Holopad, and Ship HUD themes.";
    }
  }
}

function _renderInventoryRulesTab(dlg, hasChar) {
  const note = dlg.querySelector("#prefInventoryNote");
  if (note) {
    note.hidden = hasChar;
    if (!hasChar) note.textContent = "Global house rules apply immediately. Open or create a character to adjust per-character inventory and rules settings.";
  }

  const globalIgnore = Boolean(getGlobalRules()?.ignorePrerequisites);
  const charOverride = hasChar
    ? (normalizeIgnorePrerequisitesOverride(app.character.session.ignorePrerequisites))
    : null;
  const effectiveBypass = hasChar
    ? isPrerequisitesDisabled(app.character.profile, app.character.session)
    : (charOverride !== null ? charOverride : globalIgnore);

  const prereqActiveLabel = dlg.querySelector("#prefPrereqActive");
  if (prereqActiveLabel) {
    prereqActiveLabel.textContent = effectiveBypass ? "Active · Bypassed" : "Active · Enforce RAW";
  }
  for (const btn of dlg.querySelectorAll("[data-pref-global-ignore-prereqs]")) {
    const selected = (btn.dataset.prefGlobalIgnorePrereqs === "true") === globalIgnore;
    btn.setAttribute("aria-pressed", String(selected));
    btn.classList.toggle("is-selected", selected);
    _enableAppearanceButton(btn);
  }

  const charActiveLabel = dlg.querySelector("#prefCharPrereqsActive");
  if (charActiveLabel) {
    charActiveLabel.textContent = hasChar
      ? (charOverride === true ? "Bypass" : (charOverride === false ? "Enforce RAW" : ("Using global (" + (globalIgnore ? "Bypass" : "RAW") + ")")))
      : "Per-character";
  }
  const inheritHint = dlg.querySelector("#prefCharPrereqsInheritHint");
  if (inheritHint) {
    inheritHint.textContent = "Follows global (" + (globalIgnore ? "Bypass" : "Enforce RAW") + ")";
  }
  const selectedKey = charOverride === true ? "true" : (charOverride === false ? "false" : "inherit");
  for (const btn of dlg.querySelectorAll("[data-pref-char-prereqs]")) {
    const selected = btn.dataset.prefCharPrereqs === selectedKey;
    btn.setAttribute("aria-pressed", String(selected));
    btn.classList.toggle("is-selected", selected);
    if (!hasChar) {
      _disableAppearanceButton(btn, "prefInventoryNote");
    } else {
      _enableAppearanceButton(btn);
    }
  }

  const globalIgnoreHand = Boolean(getGlobalRules()?.ignoreHandLimits);
  const charHandOverride = hasChar
    ? (normalizeIgnoreHandLimitsOverride(app.character.session.ignoreHandLimits))
    : null;
  const handCapOverride = hasChar
    ? (normalizeHandCapacityOverride(app.character.session.handCapacityOverride))
    : null;
  const handInfo = hasChar
    ? resolveHandCapacity(app.character.profile, app.character.session)
    : null;
  const rawHandCap = Number.isFinite(handInfo?.rawCapacity) ? handInfo.rawCapacity : 2;
  const effectiveHandBypass = hasChar
    ? isHandLimitsBypassed(app.character.profile, app.character.session)
    : (charHandOverride !== null ? charHandOverride : globalIgnoreHand);

  const handLimitsActiveLabel = dlg.querySelector("#prefHandLimitsActive");
  if (handLimitsActiveLabel) {
    if (effectiveHandBypass) {
      handLimitsActiveLabel.textContent = "Active · Bypassed";
    } else if (handCapOverride !== null) {
      handLimitsActiveLabel.textContent = "Active · Override (" + handCapOverride + " " + (handCapOverride === 1 ? "hand" : "hands") + ")";
    } else if (hasChar) {
      handLimitsActiveLabel.textContent = "Active · RAW (" + rawHandCap + " " + (rawHandCap === 1 ? "hand" : "hands") + ")";
    } else {
      handLimitsActiveLabel.textContent = "Active · Enforce RAW";
    }
  }
  for (const btn of dlg.querySelectorAll("[data-pref-global-ignore-hand-limits]")) {
    const selected = (btn.dataset.prefGlobalIgnoreHandLimits === "true") === globalIgnoreHand;
    btn.setAttribute("aria-pressed", String(selected));
    btn.classList.toggle("is-selected", selected);
    _enableAppearanceButton(btn);
  }

  const charHandActiveLabel = dlg.querySelector("#prefCharHandLimitsActive");
  if (charHandActiveLabel) {
    charHandActiveLabel.textContent = hasChar
      ? (charHandOverride === true ? "Bypass" : (charHandOverride === false ? "Enforce RAW" : ("Using global (" + (globalIgnoreHand ? "Bypass" : "RAW") + ")")))
      : "Per-character";
  }
  const handInheritHint = dlg.querySelector("#prefCharHandLimitsInheritHint");
  if (handInheritHint) {
    handInheritHint.textContent = "Follows global (" + (globalIgnoreHand ? "Bypass" : "Enforce RAW") + ")";
  }
  const selectedHandKey = charHandOverride === true ? "true" : (charHandOverride === false ? "false" : "inherit");
  for (const btn of dlg.querySelectorAll("[data-pref-char-hand-limits]")) {
    const selected = btn.dataset.prefCharHandLimits === selectedHandKey;
    btn.setAttribute("aria-pressed", String(selected));
    btn.classList.toggle("is-selected", selected);
    if (!hasChar) {
      _disableAppearanceButton(btn, "prefInventoryNote");
    } else {
      _enableAppearanceButton(btn);
    }
  }

  const handCapActiveLabel = dlg.querySelector("#prefHandCapOverrideActive");
  if (handCapActiveLabel) {
    handCapActiveLabel.textContent = !hasChar
      ? "Per-character"
      : (handCapOverride !== null ? ("Override · " + handCapOverride + "*") : ("Default (" + rawHandCap + ")"));
  }
  const handCapValueEl = dlg.querySelector("#prefHandCapOverrideValue");
  if (handCapValueEl) {
    handCapValueEl.textContent = !hasChar
      ? "2"
      : (handCapOverride !== null ? (handCapOverride + "*") : ("Default (" + rawHandCap + ")"));
    handCapValueEl.classList.toggle("is-adjusted", Boolean(hasChar && handCapOverride !== null));
  }
  const decCapBtn = dlg.querySelector("#prefHandCapDecBtn");
  const incCapBtn = dlg.querySelector("#prefHandCapIncBtn");
  const resetCapBtn = dlg.querySelector("#prefHandCapResetBtn");
  const effectiveNumForDec = handCapOverride !== null ? handCapOverride : rawHandCap;
  if (decCapBtn) {
    if (!hasChar || effectiveNumForDec <= 1) _disableAppearanceButton(decCapBtn, "prefInventoryNote");
    else _enableAppearanceButton(decCapBtn);
  }
  if (incCapBtn) {
    if (!hasChar) _disableAppearanceButton(incCapBtn, "prefInventoryNote");
    else _enableAppearanceButton(incCapBtn);
  }
  if (resetCapBtn) {
    const showReset = Boolean(hasChar && handCapOverride !== null);
    resetCapBtn.hidden = !showReset;
    resetCapBtn.disabled = !showReset;
  }

  const encMode = hasChar
    ? (normalizeEncumbranceMode(app.character.session.encumbranceMode))
    : "standard";
  const encActiveLabel = dlg.querySelector("#prefEncumbranceActive");
  if (encActiveLabel) {
    encActiveLabel.textContent = hasChar
      ? ("This character · " + (encMode === "variant" ? "Variant" : "Standard"))
      : "Per-character";
  }
  for (const btn of dlg.querySelectorAll("[data-pref-encumbrance]")) {
    const selected = btn.dataset.prefEncumbrance === encMode;
    btn.setAttribute("aria-pressed", String(selected));
    btn.classList.toggle("is-selected", selected);
    if (!hasChar) {
      _disableAppearanceButton(btn, "prefInventoryNote");
    } else {
      _enableAppearanceButton(btn);
    }
  }

  const trackEq = hasChar
    ? Boolean(isEquipmentConsumptionTracked(app.character.session))
    : true;
  const trackActiveLabel = dlg.querySelector("#prefConsumeGearActive");
  if (trackActiveLabel) {
    trackActiveLabel.textContent = hasChar
      ? ("This character · " + (trackEq ? "Auto" : "Manual"))
      : "Per-character";
  }
  for (const btn of dlg.querySelectorAll("[data-pref-consume-gear]")) {
    const selected = (btn.dataset.prefConsumeGear === "true") === trackEq;
    btn.setAttribute("aria-pressed", String(selected));
    btn.classList.toggle("is-selected", selected);
    if (!hasChar) {
      _disableAppearanceButton(btn, "prefInventoryNote");
    } else {
      _enableAppearanceButton(btn);
    }
  }
}

function renderPreferencesModal() {
  const dlg = _ensurePreferencesModal();
  const baseThemesRaw = typeof BASE_THEMES !== "undefined" ? BASE_THEMES : [
    { id: "starfield", label: "Default", summary: "Deep-space starfield & translucent panels", ready: true },
    { id: "dark", label: "Dark", summary: "Clean high-contrast dark slate", ready: true },
    { id: "light", label: "Light", summary: "Clean high-contrast daylight paper", ready: true }
  ];
  const baseThemes = [...baseThemesRaw].sort((a, b) => {
    const ia = BASE_THEME_DISPLAY_ORDER.indexOf(a.id);
    const ib = BASE_THEME_DISPLAY_ORDER.indexOf(b.id);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
  const factionSkins = typeof FACTION_SKINS !== "undefined" ? FACTION_SKINS : [
    { id: "", label: "None (Default)", summary: "No faction skin overlay", ready: true }
  ];
  const symbols = typeof SW5E_FACTION_SYMBOLS !== "undefined" ? SW5E_FACTION_SYMBOLS : [
    { id: "match", label: "Match palette", category: "special", url: "" },
    { id: "none", label: "None", category: "special", url: "" }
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
  const activeTheme = getActiveBaseTheme();
  const isLight = activeTheme === "light";
  const hasChar = Boolean(app.character && app.character.session);
  const isCharTarget = _isCharAppearanceTarget();
  const scopeLabel = isCharTarget ? "This character" : "App default";
  const eff = _getActiveAppearance();
  const activeFaction = eff.faction || "";
  const activeSymbol = eff.factionSymbol || "match";
  const activeLayout = normalizeFactionSymbolLayout(eff.factionSymbolLayout);
  const activeCustomPalette = eff.customPalette || { primary: "", trim: "", secondary: "" };
  const resolvedSymbol = resolveFactionSymbol(activeFaction, activeSymbol);
  const activeDecorators = eff.uiDecorators || { headerAccents: [], panelFlairs: [], portraitFrames: [], headerAccent: "none", panelFlair: "none", portraitFrame: "none" };
  const suggestedPreset = isCharTarget
    ? resolveClassThemePreset(app.character.profile, app.character.session)
    : null;

  const activeThemeMeta = baseThemes.find(t => t.id === activeTheme) || baseThemes[0];
  const activeFactionMeta = factionSkins.find(f => f.id === activeFaction) || factionSkins[0];
  const headerLabelMap = new Map(headerDecorators.map(d => [d.id, d.label]));
  const panelLabelMap = new Map(panelDecorators.map(d => [d.id, d.label]));
  const portraitLabelMap = new Map(portraitDecorators.map(d => [d.id, d.label]));
  const activeHeaderLabels = activeDecorators.headerAccents.map(id => headerLabelMap.get(id)).filter(Boolean);
  const activePanelLabels = activeDecorators.panelFlairs.map(id => panelLabelMap.get(id)).filter(Boolean);
  const activePortraitLabels = activeDecorators.portraitFrames.map(id => portraitLabelMap.get(id)).filter(Boolean);
  const activeDecoratorLabels = [...activeHeaderLabels, ...activePanelLabels, ...activePortraitLabels];

  _renderDisplayTab(dlg);
  _renderInventoryRulesTab(dlg, hasChar);

  _renderLiveThemePreview(dlg, {
    activeThemeMeta,
    activeFactionMeta,
    activeSymbol,
    resolvedSymbol,
    customPalette: activeCustomPalette,
    activeDecoratorLabels
  });

  const activeThemeLabel = dlg.querySelector("#appearanceBaseThemeActive");
  if (activeThemeLabel) activeThemeLabel.textContent = "Global · " + (activeThemeMeta?.label || activeTheme);

  const themeGrid = dlg.querySelector("#appearanceThemeGrid");
  themeGrid.textContent = "";
  for (const t of baseThemes) {
    const btn = document.createElement("button");
    btn.type = "button";
    const selected = t.id === activeTheme;
    btn.className = "appearanceOptionBtn appearanceThemeBtn" + (selected ? " is-selected" : "");
    btn.dataset.appearanceTheme = t.id;
    btn.setAttribute("aria-pressed", String(selected));
    const headRow = document.createElement("span");
    headRow.className = "appearanceThemeHead";
    const swatch = document.createElement("span");
    swatch.className = "appearanceThemeSwatch";
    swatch.setAttribute("aria-hidden", "true");
    swatch.dataset.themeSwatch = t.id;
    const titleSpan = document.createElement("span");
    titleSpan.className = "appearanceOptionTitle";
    titleSpan.textContent = t.label;
    headRow.append(swatch, titleSpan);
    const sumSpan = document.createElement("span");
    sumSpan.className = "appearanceOptionSummary muted";
    sumSpan.textContent = t.summary;
    btn.append(headRow, sumSpan);
    btn.addEventListener("click", () => {
      if (t.id === activeTheme) return;
      setBaseTheme(t.id);
      renderPreferencesModal();
    });
    themeGrid.appendChild(btn);
  }

  const activeFactionLabel = dlg.querySelector("#appearanceFactionActive");
  if (activeFactionLabel) {
    activeFactionLabel.textContent = scopeLabel + " · " + (activeFactionMeta?.label || "None");
  }
  const factionNote = dlg.querySelector("#appearanceFactionNote");
  if (factionNote) {
    factionNote.hidden = false;
    factionNote.textContent = "Colors, borders & trim only — pair freely with any Symbol / Crest.";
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
    emptyMsg.textContent = "No color palettes match \"" + searchInput.value.trim() + "\".";
    factionGrid.appendChild(emptyMsg);
  } else {
    for (const f of filteredFactions) {
      const btn = document.createElement("button");
      btn.type = "button";
      const selected = f.id === activeFaction;
      btn.className = "appearanceOptionBtn appearancePaletteBtn" + (selected ? " is-selected" : "");
      btn.dataset.appearanceFaction = f.id;
      btn.setAttribute("aria-pressed", String(selected));
      const headRow = document.createElement("span");
      headRow.className = "appearancePaletteHead";
      const swatch = _renderPaletteSwatch(f, isLight);
      const titleSpan = document.createElement("span");
      titleSpan.className = "appearanceOptionTitle";
      titleSpan.textContent = f.label;
      headRow.append(swatch, titleSpan);
      const sumSpan = document.createElement("span");
      sumSpan.className = "appearanceOptionSummary muted";
      sumSpan.textContent = f.summary;
      btn.append(headRow, sumSpan);
      btn.addEventListener("click", () => {
        if (f.id === activeFaction) return;
        if (_isCharAppearanceTarget()) {
          update("Color palette: " + f.label, session => {
            session.faction = f.id;
            if (!session.appearanceOverrides || typeof session.appearanceOverrides !== "object") session.appearanceOverrides = {};
            session.appearanceOverrides.faction = true;
          });
        } else {
          updateGlobalAppearance("Color palette: " + f.label, ga => {
            ga.faction = f.id;
          });
        }
        renderPreferencesModal();
      });
      factionGrid.appendChild(btn);
    }
  }

  _renderCustomPaletteSection(dlg, { isCharTarget, activeFaction, customPalette: activeCustomPalette, isLight });

  _renderSymbolPickerSection(dlg, {
    scopeLabel,
    activeFaction,
    activeSymbol,
    activeLayout,
    resolvedSymbol,
    symbols
  });

  const decActiveLabel = dlg.querySelector("#appearanceDecoratorActive");
  if (decActiveLabel) {
    const hdrSum = activeHeaderLabels.length ? activeHeaderLabels.join(" + ") : "Clean";
    const pnlSum = activePanelLabels.length ? activePanelLabels.join(" + ") : "Clean";
    const prtSum = activePortraitLabels.length ? activePortraitLabels.join(" + ") : "Clean";
    decActiveLabel.textContent = scopeLabel + " · " + hdrSum + " / " + pnlSum + " / " + prtSum;
  }
  const resetAllBtn = dlg.querySelector("#appearanceDecoratorResetAllBtn");
  if (resetAllBtn) {
    if (activeDecoratorLabels.length > 0) {
      _enableAppearanceButton(resetAllBtn);
    } else {
      _disableAppearanceButton(resetAllBtn);
    }
  }
  const clearStates = [
    ["#appearanceHeaderDecoratorClearBtn", activeDecorators.headerAccents.length],
    ["#appearancePanelDecoratorClearBtn", activeDecorators.panelFlairs.length],
    ["#appearancePortraitDecoratorClearBtn", activeDecorators.portraitFrames.length]
  ];
  for (const [sel, count] of clearStates) {
    const cBtn = dlg.querySelector(sel);
    if (!cBtn) continue;
    if (count > 0) _enableAppearanceButton(cBtn);
    else _disableAppearanceButton(cBtn);
  }
  const decNote = dlg.querySelector("#appearanceDecoratorNote");
  if (decNote) {
    decNote.hidden = true;
  }

  _renderDecoratorSubGroup(dlg.querySelector("#appearanceHeaderDecoratorGrid"), headerDecorators, {
    kind: "header",
    activeIds: activeDecorators.headerAccents,
    dataAttr: "data-appearance-header-decorator"
  });

  _renderDecoratorSubGroup(dlg.querySelector("#appearancePanelDecoratorGrid"), panelDecorators, {
    kind: "panel",
    activeIds: activeDecorators.panelFlairs,
    dataAttr: "data-appearance-panel-decorator"
  });

  _renderDecoratorSubGroup(dlg.querySelector("#appearancePortraitDecoratorGrid"), portraitDecorators, {
    kind: "portrait",
    activeIds: activeDecorators.portraitFrames,
    dataAttr: "data-appearance-portrait-decorator"
  });

  const orderedPresets = suggestedPreset
    ? [suggestedPreset, ...classPresets.filter(p => p.id !== suggestedPreset.id)]
    : [...classPresets];
  const matchedPreset = classPresets.find(p => {
    const pd = normalizeUiDecorators({ headerAccent: p.headerAccent, panelFlair: p.panelFlair, portraitFrame: p.portraitFrame });
    return (
      p.baseTheme === activeTheme &&
      p.faction === activeFaction &&
      pd.headerAccents.join(" ") === activeDecorators.headerAccents.join(" ") &&
      pd.panelFlairs.join(" ") === activeDecorators.panelFlairs.join(" ") &&
      pd.portraitFrames.join(" ") === activeDecorators.portraitFrames.join(" ")
    );
  }) || null;
  const presetActiveLabel = dlg.querySelector("#appearanceClassPresetActive");
  if (presetActiveLabel) {
    presetActiveLabel.textContent = matchedPreset
      ? ("Active · " + matchedPreset.label)
      : (suggestedPreset ? ("Suggested · " + suggestedPreset.label) : "Optional 1-click pairings");
  }
  const presetNote = dlg.querySelector("#appearanceClassPresetNote");
  if (presetNote) {
    presetNote.hidden = true;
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
    const headRow = document.createElement("span");
    headRow.className = "appearancePresetHead";
    const iconSpan = document.createElement("span");
    iconSpan.className = "swUiIcon appearancePresetIcon";
    iconSpan.setAttribute("aria-hidden", "true");
    if (p.iconUrl) {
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
      if (applyClassThemePreset(p.id)) renderPreferencesModal();
    });
    presetGrid.appendChild(btn);
  }
}

function renderAppearanceModal() {
  return renderPreferencesModal();
}

function openPreferencesModal(trigger, opts = {}) {
  const dlg = _ensurePreferencesModal();
  if (!dlg.open) dlg._trigger = trigger || document.activeElement || null;
  setPreferencesPeek(false, { focus: false });
  const searchInput = dlg.querySelector("#appearanceFactionSearch");
  if (searchInput) searchInput.value = "";
  const symSearch = dlg.querySelector("#appearanceSymbolSearch");
  if (symSearch) symSearch.value = "";
  _activeSymbolCategory = "all";
  setPreferencesTab(opts?.tab || "themes");
  renderPreferencesModal();
  if (!dlg.open) dlg.showModal();
  if (typeof document !== "undefined" && document.body) {
    document.body.classList.add("has-pref-drawer-open");
  }
  const activeTabBtn = dlg.querySelector('#preferencesTablist [role="tab"][aria-selected="true"]');
  if (activeTabBtn && typeof activeTabBtn.scrollIntoView === "function") {
    activeTabBtn.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  dlg.querySelector("#preferencesModalTitle")?.focus();
}

function openAppearanceModal(trigger, opts = {}) {
  return openPreferencesModal(trigger, { tab: "theme", ...(opts || {}) });
}
