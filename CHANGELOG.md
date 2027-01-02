# SW5e Character Viewer — Patch Notes

## Audit Hotfix (Pass 9.2a2c4) — v2932 (2027-01-02)

- application/viewer.js: added _fbClearancePending single-flight guard, baseline data-feedback-nonmodal/84px clearance, and ensurePlaySurfaceLoaded().then() re-sync when play-surface.js is not yet loaded.
- tests/invariants/ui-pattern-parity.cjs: locked ensurePlaySurfaceLoaded() and dataset.feedbackNonmodal in _syncFeedbackNonModalClearance().
- Bumped SW5E_APP_VERSION and sw.js cacheName to v2932; synced docs/pass-history.md and docs/pass-schedule.md.

## Audit Hotfix (v2833 -> v2834) — v2834 (2026-12-31)

- GM parity: threaded live target HP targetHpBelowMax gating in buildGmGuidedResolutionModel() / _gmGuidedResolvePcWeaponSpec() (gm-engine.js) and opt.defaultIncluded auto-seeding in _gmDetBuildGuidedModel() (gm-detail.js).
- Cast & repeat-attack parity: added opt.defaultIncluded seeding in #castDialog renderWeaponAttackCastFlowImpl() and cleared seededDefaultOptionKeys on #weaponAttackAgainBtn (play-surface.js, 0 B syncJsBytes impact).
- Verification: extended phase8-wiring.cjs (GM full vs injured target HP gating) and m8p_65d_weapon_modal_options in phase8-pass8-f19b.cjs (Step 2 commit + Critical Hit + Undo click-through); run-all, qa-invariants (576 modules, headroom 850.15 KiB), and Chromium E2E passed.

## Audit Hotfix (v2731 -> v2732) — v2732 (2026-12-30)

- Removed conditional E2E skip guard on Surface 2 (#castWeaponPoolRerolls) in tests/chromium/phase8-pass8-f19b.cjs (test-hygiene-protocol Rule 3)
- Added unconditional Surface 2 Undo, status cue, .ruleLink -> #infoModal, non-Lucky omission, and 1280px/360px dark/.light/starfield screenshot proof
- Added async dialog close settle and stale toast dismissal before visual captures in m8p_56h_cross_modal_lucky_attack_cast
- Bumped SW5E_APP_VERSION & sw.js cacheName to v2732 and synced docs/pass-history.md & docs/pass-schedule.md

## Audit Hotfix (v2727 -> v2728) — v2728 (2026-12-30)

- Fixed stale session snapshot in openEnterInitiativeDialogImpl() (application/play-surface.js) via live getLiveActor() lookup so clicking Spend 1 Luck Point — Extra d20 from #playerEnterInitBtn immediately updates remaining uses (3/3 -> 2/3) and persists on submit.
- Added structured blocksPoolIds: ['luck'] to Bountiful Luck activeEffect (catalogs/feats.js) and replaced prose-scraping _teHasNoLuckActiveEffect() with structured _tePoolBlockedByActiveEffect() in application/turn-economy.js.
- Added resourceId 'sb_baron_administrator_lucky' to Baron Administrator statblock rerollRule (catalogs/statblocks.js) and normalized displayPoolName/shortActionLabel in application/turn-economy.js for clean 'Spend 1 Luck Point — Extra d20' button copy.
- Removed mixed swActionUseBtn class from #enterInitPoolRerolls action button in application/play-surface.js (pure .weaponRiderActionBtn).
- Hardened tests/invariants/turn-economy.cjs and tests/chromium/phase8-pass8-f19b.cjs (real #playerEnterInitBtn click, .ruleLink -> #infoModal check, non-Lucky negative control, 1280px/430px/360px dark/light/starfield overflow assertions) and synced sw.js, application/state.js, docs/pass-history.md, and docs/pass-schedule.md to v2728.

## Audit Hotfix (v2562 → v2563) — v2563 (2026-12-27)

- Extracted shared validateDelegatedActionFields() in tests/invariants/phase8-wiring.cjs (used by both whole-catalog scanner and 4 synthetic negative controls + 1 positive control) and removed tautological 9-entry catalog-mirror loop per docs/research/test-hygiene-protocol.md Rules 1/3/6.
- Clarified docs/effect-primitives.md line 21 that delegateActor? is also permitted on targeted actionGrants with an ally/companion follow-up attack (59,151 B < 65 KiB).
- Fixed missing 4th Corpus / Notes column on the M8p.38b1 row in docs/pass-history.md, appended 4-column Audit Hotfix (v2562 → v2563) row, and synced docs/pass-schedule.md, sw.js, and application/state.js to v2563.

## Audit Hotfix (v2548 -> v2549) — v2549 (2026-12-27)

- Removed stale effects[0].triggerScope: 'melee' on SW5E_MANEUVERS :: Unrelenting Grasp in catalogs/combat-options.js to match weaponRider.weaponScope: 'any' and SW5e RAW.
- Updated Unrelenting Grasp mechanics.summary to drop the stale 'melee ' qualifier.
- Added live resolved-grant regression lock in tests/invariants/phase8-wiring.cjs and verified full run-all.cjs, qa-invariants.cjs (576 modules), and check-js.cjs gates.

## Audit Hotfix (v2544 -> v2545) — v2545 (2026-12-27)

- application/turn-economy.js: Clear lastReactionTurnStamp when refundActorTurnSlotPure() resets reactionsUsedOnLastTurnStamp to 0 so cross-turn refunds do not leave Turn B blocked.
- application/turn-economy.js: Keep maxReactionsPerTurn at dodgeExtraTurnReactionTraitMax on the Dodge turn that spent the 2nd reaction so block reasons cite 2 reactions/turn (1 per trigger) while still capping later turns at 1.
- application/turn-economy.js: Remove dead maxReactionsPerTurn option passed from spendPlayerCombatTurnSlotPure() to spendActorTurnSlotPure().
- tests/invariants/turn-economy.cjs: Added regression assertions for cross-turn reaction/specialReaction refunds and same-turn Dodge 2-reaction block reasons.

## Audit Hotfix (v2532 -> v2533) — v2533 (2026-12-27)

- Corrected object-identity deduplicated actionGrant counts in docs/research/legacy-grant-retrofit-census.md (1,308 non-statblock, 963 statblocks, 2,271 total, 38 contestedCheck, 40 strict-empty targeted, 98 strict-inert utility).
- Removed stale ephemeral /working_dir/ path on line 4 of docs/research/legacy-grant-retrofit-census.md.
- Synced docs/pass-history.md (trimmed v2530 row <= 650 chars, added v2533 hotfix row), docs/pass-schedule.md, sw.js, and application/state.js to v2533.

## Audit Hotfix (v2526 -> v2527) — v2527 (2026-12-27)

- Restored flowState.stagedConsumableBonusIds on Back breadcrumb rollback in openWeaponAttackImpl() (rollbackToStep('prepare')) to match Undo parity and preserved staged CRBs across save-only Burst preview.
- Replaced parenthesized to-hit fallback in _populateCombatStrip() with space-separated formatting per zero-parentheses dice grammar.
- Switched m8p_31e Chromium fixture to Bowcaster, eliminated all 3 conditional E2E skip guards (Burst, Companion Play View, sibling #saveRollDialog), and added Back breadcrumb CRB refund/restoration assertions.

## Audit Hotfix (v2522 -> v2523) — v2523 (2026-12-27)

- Added shared _isCrbSource() and _filterOutCrbMods() in application/turn-economy.js to filter CRB-backed entries out of saveMods/checkMods in projectSaveRollMath()/projectCheckRollMath(), eliminating duplicate Resistance/Guidance modifier rows and double-stacking.
- Removed redundant typeof resolveConsumableRollBonusSpec guards in application/turn-economy.js in favor of direct calls.
- Added '· Concentration ended' cue parity in #saveRollDialog Step 2 summaryBar and Step 3 commitBanner (application/play-surface.js).
- Synced docs/ui/modals-and-pickers.md §2.6 from planned to shipped M8p.31c behavior and updated docs/pass-history.md, docs/pass-schedule.md, sw.js, and application/state.js to v2523.
- Locked duplicate-modifier and Concentration-ended regression assertions in tests/chromium/turn-economy.cjs and verified run-all.cjs, qa-invariants.cjs, and smoke_canary + turn_economy Chromium runs with 1280px/360px 3-theme screenshots.

## Audit Hotfix (v2504 -> v2505) — v2505 (2026-12-26)

- Split Sharpshooter Practice :: Placed Shots in catalogs/archetypes.js into L3-L16 (cadence: oncePerTurn) and L17+ (cadence: unlimited) to match RAW L17 Double Tap and sibling Blitz Attack/Upper Hand splits.
- Locked auditedNonDrCount >= 40 and 2-grant Placed Shots level/cadence invariant in tests/invariants/phase8-wiring.cjs.
- Bumped version to v2505 in application/state.js, sw.js, docs/pass-history.md, and docs/pass-schedule.md; verified full check-js, run-all, and qa-invariants (576 modules, 0 failures).

## Audit Hotfix (v2502 -> v2503) — v2503 (2026-12-26)

- catalogs/archetypes.js: switched Master of Dance nextAttackMod durationSpec.anchor from endOfOwnNextTurn to endOfSourceNextTurn on L17+ Performance Practice :: Dazzling Steps (Sneak Attack) Mobile Step and Offensive Step riders
- catalogs/archetypes.js: removed single-use uses: 1 on both Master of Dance nextAttackMod blocks to match RAW 'first attack roll against you each turn until the end of your next turn'
- Bumped application/state.js and sw.js to v2503, synced docs/pass-history.md and docs/pass-schedule.md, verified check-js + run-all + 576 qa-invariants

## Audit Hotfix (v2483 -> v2484) — v2484 (2026-12-26)

- application/combat.js:6087: replaced missed user-facing "Spend HD" label with "Spend Hit Die" per S07/M8p.28b
- tests/chromium/matrix-and-legacy.cjs:1858,1865: updated Rapid Reconstruction assertion to /Spend Hit Die/i
- Bumped SW5E_APP_VERSION and sw.js cacheName to v2484; synced docs/pass-history.md, docs/pass-schedule.md, and prompt_v2484.txt

## Audit Hotfix (v2476 -> v2477) — v2477 (2026-12-26)

- Added weaponRider (phase: onTradeoff, weaponScope: melee, consumesBonusAction: true, requiresTradeoffKind: forgoProficiency, hideInBonusAction: true, followUpAttack) to Split Mastery (Double-Weapon Extra Attack) in catalogs/combat-options.js so routedBonusToWeaponModal matches Dual Wield Mastery (Extra Attack) and Snapshot Rapid Fire.
- Added routedBonusToWeaponModal and weaponRider parity assertions for Split Mastery and Dual Wield Mastery (Extra Attack) in tests/invariants/phase8-wiring.cjs.
- Bumped sw.js, application/state.js, docs/pass-history.md, and docs/pass-schedule.md to v2477 (next: M8p.27d v2477 -> v2478).

## Audit Hotfix (v2473 -> v2474) — v2474 (2026-12-26)

- catalogs/classes.js: changed Monk Martial Arts Unarmed Strike and Flurry of Blows turnCondition.weaponScope from 'unarmed' to 'melee' so monk-weapon Attack actions satisfy turnCondition while delegateWeaponScope: 'unarmed' constrains the bonus attack.
- tests/invariants/phase8-wiring.cjs: added weaponInfo positive/negative assertions for Monk Martial Arts Unarmed Strike and Flurry of Blows.
- docs/pass-schedule.md, docs/pass-history.md, application/state.js, sw.js: synced M8P remaining pass range/count (M8p.27c2-M8p.39e, 45 Small Passes) and bumped checkpoint to v2474.

## Audit Hotfix (v2470 -> v2471) — v2471 (2026-12-26)

- Deduplicated VALID_TURN_CONDITION_TOKENS/SCOPES and normalizeTurnCondition between effect-engine.js and turn-economy.js (with standalone VM fallback) and removed redundant ternary.
- Guarded spendActorTurnSlotPure() action branch against JS null/empty-string/false >= 0 coercion with strict finite-number check.
- Cleared stale turnEvents on refundActorTurnSlotPure() attackForgo and action refunds returning to zero.
- Restricted state.js compact _nTEv() normalizer to canonical 16 VALID_TURN_CONDITION_TOKENS keys.
- Updated rules.js matchesTurnConditionWeaponScope() so empty object {} no longer matches melee scope.
- Upgraded tests/invariants/phase8-wiring.cjs turnCondition validator to recursively scan all 12 catalogs including nested features, traits, and statblock zones.

## Audit Hotfix (v2468 -> v2469) — v2469 (2026-12-26)

- Added missedVersatileTwoHanded and missedHeavyOrTwoHanded to turnEconomy.turnEvents in docs/research/conditional-bonus-attacks.md §3.2, docs/pass-schedule.md (M8p.27b), and prompt_v2469.txt for 16/16 parity with §3.1.
- Corrected alias-double-counted M8p.27a census figures in docs/research/conditional-bonus-attacks.md (2,266 actionGrants, 499 bonus, 201 attack-like, 42 bonus delegateTo:weaponAttack, 125 all-zone, 37 non-statblock triggerEvents).
- Documented SW5e RAW trigger caveats (Versatile Style, Great Weapon Mastery, Vonil Form ally reaction, Aqinos/Combat Tech actionTechPowerCast, Battle Readiness, TWC/DWC weaponAttackPowerCast, Frenzy/Reckless Power Rage, and Monk combat.js:3278/:3310 preservation) in docs/research/conditional-bonus-attacks.md and docs/pass-schedule.md.
- Bumped sw.js and application/state.js to v2469 and synced docs/pass-history.md; verified run-all.cjs (14/14), check-js, check-doc-refs, lint-ui-norms, and qa-invariants.cjs (576/576) all PASS.

## Audit Hotfix v2424 — v2424 (2026-12-25)

- Wired unwired findMathPopoverEscapeAndInitFlushViolations() into runUiPatternParityInvariants() with 5 synthetic negative-control self-tests (tests/invariants/ui-pattern-parity.cjs).
- Added frame.form submit + dlg close flush guards in _ensureGmInitiativeModal() so native <form method="dialog"> submit and direct dlg.close() commit unblurred inputs (application/gm-ui.js).
- Extended m8p_22a_popover_escape_and_init_flush Chromium E2E to prove form-submit flush and .gmWaveInitInput unblurred commit on #gmWaveDeployDismissBtn click (tests/chromium/phase7-gm-reset-gate.cjs).
- Compacted docs/pass-history.md v2423 row <= 650 chars, logged Audit Hotfix v2424, and advanced docs/pass-schedule.md Next Scheduled Pass to M8p.22b (v2424 -> v2425).

## Audit Hotfix v2399 — v2399 (2026-12-25)

- Gated Step 2 form.submit in openSaveRollModalImpl() so pressing Enter cannot bypass disabled Done
- Reverted Step 3 Undo to Step 1 prepare with cleared outcome when popping a commit entry
- Initialized triggerChoiceSelections Map in flowState and reset all transient flags on Roll again
- Preserved dropped Concentration power name in Step 3 CONCENTRATION summary cell
- Added justify-items: start and align-content: start to .weaponResultCell in styles/sheet.css so .weaponRollModeTag no longer stretches full width at 360px
- Removed unnecessary typeof normalizeName guard in openSaveRollModalImpl()
- Extended tests/invariants/turn-economy.cjs and tests/chromium/turn-economy.cjs S06b coverage (Step 3 Undo, Roll again, Step 2 submit gate, Escape dismiss, and 360px badge fit)

## Audit Hotfix v2382 — v2382 (2026-12-25)

- Extracted resolveTechFocusExemptReason() in application/rules.js shared by castingFocusStatus() and equipmentLimitsSummary(), exposing focus.techFocusExemptReason and preventing false missingTechFocus warnings for Droid, Total Reconstruction, and castingMod.noFocusRequired PCs.
- Updated #inventoryLoadoutStrip in application/collections.js to render 'Focus: None (Exempt)' in neutral tone with explanatory popover text for exempt techcasters while preserving 'Focus: None (Tech needed)' (attention) for non-exempt techcasters.
- Synced docs/effect-primitives.md, docs/ui/play-surface-and-resources.md, docs/pass-history.md, docs/pass-schedule.md, application/state.js, and sw.js to v2382, and locked headless invariants + m8p_18d0_focus_exempt_strip Chromium E2E (1280px/360px dark/light/starfield).

## Audit Hotfix v2380 — v2380 (2026-12-25)

- Replaced vacuous Bad Feeling spend assertion in tests/invariants/turn-economy.cjs with explicit poolId/spent/value checks.
- Replaced 5 conditional if (btn) btn.click() guards in m8p_18c_gm_init_triggers (tests/chromium/phase7-gm-reset-gate.cjs) with unconditional enabled-button assertions.

## Audit Hotfix v2369 — v2369 (2026-12-25)

- Gated isStdActionOnlyGrant() on activeSurface.hostAdapter.showInitiativeBar so GM Mode and Landing Showcase retain standalone bonus/reaction standard-action grants
- Routed reaction-zone standard actions in #actionsInCombatDialog through playerExec.executeAction() with atomic reactionUsed spend, companion parity, and Undo
- Deduplicated #actionsInCombatDialog act.modifiers[] per source label to eliminate redundant container-level blurbs on Dash and Disengage
- Triaged GAP-19 (OPEN -> SCHEDULED) in docs/discovered-gaps.md into bounded pass M8p.17f2a in docs/pass-schedule.md
- Fixed setBaseTheme() in tests/chromium/turn-economy.cjs so 360px .light screenshots render true light mode, added Bonus/Reaction modal screenshots and v2369 Chromium assertions

## Audit Hotfix v2363 — v2363 (2026-12-25)

- Preserved minute/hour/downtime zones and multi-zone gating in renderOiUseAnObjectSection() (application/consumables.js) so non-combat tools like Astrotech's implements are never mislabeled Action or falsely disabled.
- Routed Reset turn and runOiTx in openObjectInteractionDialog() (application/combat.js) through boundSurfaceCtx-aware mutateOi().
- Forwarded GM parity fields (actor, getActor, hostUndo, combatantId, encounterTargets) to openItemUsageModal() in renderOiUseAnObjectSection().
- Deepened M8p.17e Chromium E2E (Slicer's kit click-through + Astrotech's implements Action-spent check) and turn-economy invariants; passed run-all, 576/576 qa-invariants, and Chromium 1280px/360px 3-theme verification.

## Audit Hotfix v2349 — v2349 (2026-12-24)

- Delegated canonicalStandardActionId() onto _STD_ACT_ALIASES / normalizeStandardActionId() in application/effect-engine.js.
- Expanded 'grapple & shove' / 'grapple/shove' onto both grapple and shove in resolveConsolidatedStandardActions() so forcedMoveAdvantage modifiers are preserved on both.
- Added tempHelpAdvantage to AUDIT_EXEMPT_SESSION_KEYS and _nHA() normalization in application/state.js (_normalizeCompactTurnEconomy + applySharedSessionDefaults).
- Cleared nextSession.tempHelpAdvantage = null on combat entry in resolvePlayerInitiativeTransitions() (application/turn-economy.js).
- Locked regressions in tests/invariants/turn-economy.cjs; all check-js, run-all, 576 qa-invariants, and Chromium smoke_canary+turn_economy gates pass.

## Audit Hotfix v2346 — v2346 (2026-12-24)

- application/qr-transfer.js: replaced name-only companion selectedTraitSnapshots strip with strict _qrDeepEqual against catalog snapshot so customized trait fields survive QR roundtrip
- application/qr-transfer.js: forwarded profile.selectedFeats via reqSession to requiredCatalogsForCharacter() in decodeCharacterFromQrBytes() so lazy feats/classOptions catalogs hydrate on QR decode
- docs/pass-history.md: restored corrupted v2343->v2344 Steering DIGEST row version tag back to v2344 and appended Audit Hotfix v2346
- tests/invariants/qr-transfer.cjs: removed conditional createShowcaseCharacter skip guard and locked regressions for custom companion trait snapshots, reqSession selectedFeats forwarding, and absent profile.approach parity

## Batch Audit v2337->v2340 + Audit Hotfix v2341 — v2341 (2026-12-24)

- play-surface.js: clear death saves, knockedOut, and _lastInstantDeath when accepting prompted zero-HP stopper drop-to-1-HP
- viewer.js: gate instant-death toast strictly to Damage clicks and suppress toast while zero-HP stopper prompt is pending
- combat.js: clear stale _lastInstantDeath when manually lowering death-save failures pip below 3
- active-effects.js: show 'Instant death (massive damage)' in #activeStatus Dead row when _lastInstantDeath is set
- styles/sheet.css: add flex: 0 0 auto; white-space: nowrap on #feedback button to prevent 360px mobile button clipping
- tests/{invariants,chromium}/turn-economy.cjs: add regression invariants and GM Solo Play Surface massive-damage + Undo E2E

## Audit Hotfix (Pass M8p.0g2) — v2143 (2026-12-22)

- Added .pip.is-turn-pip { width: 34px; height: 44px; min-height: 40px } in @media (pointer: coarse) in styles/sheet.css so (0,2,0) specificity meets the >= 40px touch target floor.
- Completed .is-filled alias and :not(.on):not(.is-filled) negation across base Force pip (styles/sheet.css:867) and all 4 Star Wars theme tone rules (.is-force-pip, .is-tech-pip, .success, .failure).
- Added explicit 360px 0px horizontal overflow assertions across starfield/light/dark themes in tests/chromium/turn-economy.cjs.

## Phase 8S — v2132 (2026-12-21)

- Replaced the always-open #emptySheetPreview with the lazy-loaded Hero & Villain #emptyShowcaseGallery (Heroes | Villains | Encounters tabs mirroring .combatTabs), featuring build-locked full-capability ephemeral sheets with paired themes/factions and zero persistence.
- Added Showcase Demos (#openShowcaseDemosBtn) re-entry inside #sheetMenuPanel with #showcaseReentryBar and #showcaseDemoExitBtn, preserving active PC/Statblock/GM state and appearance with zero storage writes.
- Added the ephemeral Petranaki Arena GM Demo Encounter (Padme, Anakin, Obi-Wan vs. Nexu, Reek, Acklay + 4 staged CIS reinforcement waves) launchable from Showcase Encounters, GM Empty State, and GM Encounter Menu with #gmDemoBanner, build-locked Full Sheet roundtrips, and origin mode restore.
- Concluded the 3-pass Living-Doc Hygiene Pilot (8S.7-8S.9) as Reverted ([Q-11] ADVISORY), restoring full §§3 & 5 test enforcement, and promoted Maintenance M8P (M8p.0-M8p.11b) to the active schedule.

## Audit Hotfix (8S.6b4) — v2086 (2026-12-21)

- tests/chromium/phase4-pass4-8.cjs (pass4_8): extracted engReason strictly from the Blocked: clause in .creatorPickText small.muted, dropping dead engBtn?.title, nonexistent .disabledReasonPill, and vacuous engRow?.textContent fallback.
- tests/chromium/phase7-pass7-8.cjs (7_8): read aria-label directly on [data-gm-reaction-btn], dropping dead §4.7 title fallback.
- tests/chromium/phase7-gm-reset-gate.cjs (7_20j): fixed silent null-click skip where #playSheet [data-surface-slot="openStandardActions"] resolved to null; switched to visible #openStandardActions, threw if missing/hidden, and asserted .mathPopover opened before verifying gmPopExec === 0.
- tests/chromium/ui-pattern-parity.cjs (m7p_50f): removed dead typeof loadShowcaseHero guard and replaced typeof render guard with direct render().
- tests/chromium/phase-m7p-pass-m7p-26.cjs (m7p_39k, m7p_45c, m7p_33): replaced typeof render guards with direct render() calls and updated stale m7p_33 shield comment to Medium physical shield.

## Audit Hotfix (8S.5b2) — v2073 (2026-12-20)

- application/character-audit.js: Added direct isActorBuildLocked() guards to promptCombatOptionGrant(), promptClassOptionGrant(), and openImpermeableSuitPicker().
- application/collections.js: Updated #invMobileSettingsToggle lead label to 'Gear settings' when build-locked so it matches the omitted Credits controls.
- styles/sheet.css: Extended .binderHeaderMetaRow grid-column: 1 / -1 rule to class-emblem header layouts (New parallel CSS: 0), fixing 360px starfield vertical letter-wrapping on 'Manage character'.
- tests/chromium/phase7-pass7-17j.cjs & tests/invariants/phase7-pass7-17j.cjs: Removed conditional E2E skips in 8s_5b2 finnCheck, asserted manInfo and mobile toggle label parity, added 1280px starfield and 360px light screenshots, and added static/VM no-op invariants for the 3 character-audit.js pickers.
- application/state.js, sw.js, docs/pass-history.md, docs/pass-schedule.md: Bumped version to v2073 and advanced Next Scheduled Pass to Pass 8S.5c (v2073 -> v2074).

## Audit Hotfix (8S.5b) — v2068 (2026-12-20)

- Added structural registerShowcaseDemoClearedListener() hook across all 6 non-exitShowcaseDemo transition sites in application/state.js plus leftBtn guard in application/viewer.js so switching/creating/closing characters clears stale showcase appearance closures.
- Added shared getActiveBaseTheme() in application/viewer.js and updated application/appearance.js (applyClassThemePreset, _renderAppearancePanel) and setBaseTheme() so #preferencesModal highlights and switches ephemeral showcase themes/presets live without mutating app.theme/app.light.
- Hardened tests/chromium/phase7-pass7-17j.cjs (8s_4/8s_5b) by removing conditional if (backBtn) and unnecessary typeof getGlobalAppearance guards, converting Damage/Undo/Light-theme checks to real UI clicks, adding #setupAuditBtn read-only modal and #closeSheetBtn exit checks, and adding behavioral VM invariants in tests/invariants/phase7-pass7-17j.cjs.

## Audit Hotfix v1827 — v1827 (2026-12-18)

- Restored application/casting.js leading indentation and guarded endConcentration() when releasing a readied concentration power
- Lazy-delegated 4 combat dialogs (openSecondWindDialog, openSpendHitDieDialog, openArchetypeRollDialog, openZeroHpStopperDialog) from combat.js to play-surface.js (syncJsBytes 3.230 MiB, headroom 583.9 KiB >= 580 KiB)
- Added SW5e PHB Ch. 9 Guard and Move (up to effective speed) to #readyActionDialog Standard Actions
- Honored readiedRelease in openWeaponAttack() with inline status notice confirming Reaction spent and single weapon attack only
- Upgraded #readyActionDialog option titles to clickable .ruleLink.actionGroupOptionTitle buttons opening #infoModal with 40px mobile touch floor
- Expanded tests/chromium/turn-economy.cjs §8 to verify .ruleLink inspection, weapon readied notice, Guard & Move, concentration power release, and Companion Play View synced Ready/Trigger + Undo

## Audit Hotfix (v1824 -> v1825) — v1825 (2026-12-18)

- Reaction Popover Leakage (application/combat.js): gated createPlayerStandardActionExecuteContext() fallback to action/bonus zones and passed zone: 'reaction' from showReactionInfoDialog().
- Statblock Multiattack Continuation Visibility (application/play-surface.js): extended _playerInitIsWeaponOrAttackRow() for [data-sb-attack-btn] and remaining multiattack quota steps.
- Companion Play View Standard Actions & Reset Parity (application/play-surface.js): wired synced Companion initiative execution and Dodging reset cleanup.
- Clean Sync JS Formatting & Shared Delegation (application/combat.js, application/turn-economy.js): restored ~150+ stripped blank lines/comments in combat.js and delegated consumePlayerCombatSlotIfActive() to spendPlayerCombatTurnSlotPure() (headroom=580.2 KiB).
- Living-Doc & Version Sync: synced docs/ui/play-surface-and-resources.md, docs/pass-history.md, docs/pass-schedule.md, sw.js, and application/state.js to v1825.
- Test Hygiene & Real E2E Click-Throughs (tests/invariants/turn-economy.cjs, tests/chromium/turn-economy.cjs): locked §12d guards, real Hide/Lightsaber click-throughs, #openReactionInfo negative control, and unconditional #gmTurnControlBar sibling capture.

## Maintenance M7P — v1809 (2026-12-17)

- Completed Maintenance M7P (v1518 -> v1809): GM Combat Tracker systemic repair, encounter lazy-catalog hydration & Library Interconnect; Companion Play View, Manager/Editor & trait parity; unified library-shell.js; equipment limits, two-handed 1H hold, casting focus & Object Interaction modal; phased weapon & saving-throw resolution modals with live rider math & Inspiration; UI Census Round 2 convergence; Player Sheet In-Initiative turn-economy mode; test-hygiene ratchets & Step 3 cross-surface smoke_canary; and Drive docs_archive rotation of Phase 7 Reset & M7P history.

## Phase 7 — GM Combat Tracker — v1518 (2026-12-13)

- Integrated offline-first GM Mode & multi-actor Combat Tracker supporting solo actors, linked PCs, companions, and grouped enemy squads on a single live backing object with bidirectional Undo, encounter chaining, and zero Player View cold-load overhead.
- Compressed GM chrome into a single Encounter Header and Turn Status line, with Standard & Bonus Actions executed directly from the reused character sheet Action/Bonus Action headers.
- Capability-driven whitelist dispatch & Attack-Roll-First resolution modal (+X to hit vs AC Y, 1-click Miss auto-commit, applicable-only Cover/Tactical toggles, Sharpshooter cover-range toggle, and proactive pre-resolution/damage-phase reaction prompts).
- Persistent Play Surface DOM caching (0 rebuilds across turn clicks), single-owner microtask-coalescing render scheduler, lazy collapsed Roster/Log drawers, and read-only withEffectCache() batching verified up to 50-combatant encounters.

## Phase 8 — Systemic Rule-Element Wiring & Higher-Order Interactions — v1503 (2026-12-13)

- Complete Rule-Element Wiring Across Classes, Powers & Statblocks: All 3,943 executable action grants, Force/Tech powers, and NPC/companion statblock actions are wired into structured effect primitives with zero untagged rules, powering live roll bonuses, DCs, resource spends, and active-effect summaries.
- Cleaner Combat Actions & Weapon Focus/Supremacy Upgrades: Weapon Focus and Weapon Supremacy grants interpolate live attack DCs and reload values cleanly, deduplicate superseded notes/upgrades without hiding sibling options, and disambiguate multi-grant bonus weapon actions.
- Accurate Defenses, Active Effects & Companion Math: Conditional damage resistances surface directly in the Defense pill and source popover, duplicate active-effect choice tags are consolidated, and companion natural weapon attack bonuses no longer double-count active effect modifiers.
- Statblock Resource Tracking & Play View Polish: Limited-use statblock abilities persist spend counts cleanly, and initial Play View loading avoids flashing empty-sheet previews or lagging top-bar audit state when switching characters.

## Pre-Phase 7 UX Polish Checkpoint (M7u.27–M7u.28) — v649 (2026-12-05)

- Landing page now displays a single SW5e brand logo in the top header (#topBrandLogo) instead of repeating it in the hero banner.
- Preferences drawer tabs are now organized into two always-visible groups (Appearance: Base Themes, Color Palette, Symbol / Crest, Decorators; Sheet & Rules: Display, Inventory & Rules) so Desktop Layout Width and Hide Unavailable Conditional Actions are immediately discoverable with zero hidden horizontal scrolling.

## Maintenance M7 — Final App-Wide Refactor, Performance & Polish Audit (Player Sheet v1.0 Release Gate) — v646 (2026-12-05)

- Completed Pass M7c Player Sheet v1.0 Release Gate across all 26 unit/smoke scripts, 368 invariant modules, 219/219 Chromium E2E modules, 752/752 offline sw.js precache entries, and 1280px/430px/360px dark, .light, and Star Wars theme visual sign-off.
- Fixed Leveler & Setup Audit scalar-string archetypeFeatureChoices crash and centralized choice-map array normalization at character load (normalizeLoadedCharacter) for full pre-v645 save compatibility.
- Fixed partial-render action-economy invalidation when toggling fightingStyle/fightingMastery effects whose toggleEffect name differs from source.name (e.g., Sentinel Mastery -> Defensive Stance).
- Player Sheet v1.0 signed off and ready to start Phase 7 (Pass 7.0 — Integrated GM Mode & Multi-Actor Combat Tracker).

## Phase 6T — Star Wars Themes, Faction Skins & Visual Customization — v527 (2026-12-03)

- Completed Phase 6T two-layer visual customization system (Star Wars base themes + faction skins) while keeping clean Dark and Light themes untouched.
- Added offline Send Feedback modal (`application/feedback.js`, lazy-loaded) with category chips, null-safe diagnostic snapshot, privacy-scrubbed build export, and 1-step mailto or 2-step download/copy workflow.
- Added contextual 'Report issue' hooks inside Rule Inspect (`#infoModal`) and Setup Audit (`#setupAuditModal`) with automatic item/sourcebook/view pre-fill and origin banner.
- Triaged 6 new user steering items (`steering.txt`) into Maintenance M7 (`M7u.7`–`M7u.12`) covering companion live-stat sync, companion portraits, resource label hygiene, rest-only resource routing, searchable tagged artwork browser, and alignment-reactive Force Point bar colors.
