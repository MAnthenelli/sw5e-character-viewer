const cacheName = "sw5e-character-viewer-v2382";
const shell = [
  "./index.html", "./styles/sheet.css", "./styles/gm.css", "./manifest.webmanifest",
  "./icons/sw5e-logo-icon.svg", "./icons/sw5e-logo.ico", "./icons/sw5e-logo-16.png", "./icons/sw5e-logo-32.png",
  "./icons/sw5e-logo-180.png", "./icons/sw5e-logo-192.png",
  "./icons/sw5e-logo-512.png", "./icons/sw5e-logo-512-maskable.png",
  "./pwa.js",
  "./catalogs/classes.js",
  "./catalogs/class-options.js", "./catalogs/archetypes.js", "./catalogs/species.js", "./catalogs/species-flavor.js", "./catalogs/backgrounds.js",
  "./catalogs/powers.js", "./catalogs/combat-options.js",
  "./catalogs/equipment.js", "./catalogs/properties.js", "./catalogs/feats.js", "./catalogs/conditions.js", "./catalogs/sourcebooks.js", "./catalogs/companion-traits.js", "./catalogs/statblocks.js", "./catalogs/artwork-index.js",
  "./assets/svg-bundle.js", "./application/document.js", "./application/symbols.js", "./application/rules.js", "./application/effect-engine.js",
  "./application/conditions.js", "./application/consumables.js", "./application/casting.js", "./application/combat-options.js",
  "./application/importers/sw5e-website.js", "./application/importers/statblock-importer.js", "./application/statblock-sheet.js", "./application/library-shell.js", "./application/statblock-browser.js", "./application/statblock-creator.js", "./application/companions.js", "./application/state.js",
  "./application/active-effects.js", "./application/dashboard.js",
  "./application/skills.js", "./application/combat.js", "./application/collections.js",
  "./application/rests.js", "./application/deployables.js", "./application/item-usage.js", "./application/character-audit.js", "./application/animated-weapon-picker.js",
  "./application/import-dialog.js", "./application/qr-transfer.js", "./application/vendor/qrcodegen.js", "./application/vendor/jsqr.js", "./application/global-search.js", "./application/creator.js", "./application/quick-build.js", "./application/leveler.js", "./application/appearance.js", "./application/about.js", "./application/feedback.js", "./application/starfield.js", "./application/turn-economy.js", "./application/gm-state.js", "./application/gm-engine.js", "./application/gm-ui.js", "./application/gm-roster.js", "./application/gm-overview.js", "./application/gm-detail.js", "./application/gm-demo-encounter.js", "./application/play-surface.js", "./application/showcase-characters.js", "./application/viewer.js",
  "./assets/fonts/share-tech-mono/share-tech-mono-latin-400-normal.woff2", "./assets/fonts/oxanium/oxanium-latin-wght-normal.woff2", "./assets/fonts/oxanium/oxanium-latin-ext-wght-normal.woff2",
  "./assets/fonts/aurebesh-af/AurebeshAF-Canon.woff2", "./assets/fonts/aurebesh-af/AurebeshAF-CanonTech.woff2", "./assets/fonts/sf-distant-galaxy/distant-galaxy-regular.woff2",
  "./assets/icons/fallbacks/aberration.svg", "./assets/icons/fallbacks/beast.svg", "./assets/icons/fallbacks/droid.svg", "./assets/icons/fallbacks/force-manifestation.svg", "./assets/icons/fallbacks/humanoid.svg", "./assets/icons/fallbacks/plant.svg", "./assets/icons/fallbacks/starfighter.svg", "./assets/icons/fallbacks/swarm.svg", "./assets/icons/fallbacks/turret.svg", "./assets/icons/fallbacks/undead.svg", "./assets/icons/fallbacks/vehicle-walker.svg",
  "./assets/icons/micro/blaster.svg", "./assets/icons/micro/concentration.svg", "./assets/icons/micro/credit.svg", "./assets/icons/micro/holocron-jedi.svg", "./assets/icons/micro/holocron-sith.svg", "./assets/icons/micro/lightsaber.svg", "./assets/icons/micro/long-rest.svg", "./assets/icons/micro/shield-ac.svg", "./assets/icons/micro/short-rest.svg", "./assets/icons/micro/superiority-die.svg", "./assets/icons/micro/tech-cog.svg",
  "./assets/icons/sw5e-ui/sw5e-logo.svg", "./assets/icons/sw5e-ui/sw5e-datapad-logo.svg", "./assets/icons/sw5e-ui/sw5e-logo-alt.svg", "./assets/icons/sw5e-ui/credit-sw5e.svg",
  "./assets/icons/sw5e-ui/schools/lightside.svg", "./assets/icons/sw5e-ui/schools/darkside.svg", "./assets/icons/sw5e-ui/schools/universal.svg", "./assets/icons/sw5e-ui/schools/tech.svg", "./assets/icons/sw5e-ui/schools/general.svg", "./assets/icons/sw5e-ui/schools/mental.svg", "./assets/icons/sw5e-ui/schools/physical.svg",
  "./assets/icons/sw5e-ui/conditions/corroded.svg", "./assets/icons/sw5e-ui/conditions/shocked.svg", "./assets/icons/sw5e-ui/conditions/slowed.svg", "./assets/icons/sw5e-ui/conditions/weakened.svg",
  "./assets/icons/sw5e-ui/damage/ion.svg",
  "./assets/factions/black-sun.svg", "./assets/factions/bounty-hunter-batuu.svg", "./assets/factions/bounty-hunter-house-benelex.svg", "./assets/factions/chiss-ascendancy.svg", "./assets/factions/cis.svg", "./assets/factions/crimson-dawn.svg", "./assets/factions/eternal-empire.svg", "./assets/factions/first-order.svg", "./assets/factions/fulcrum.svg", "./assets/factions/galactic-empire.svg", "./assets/factions/galactic-republic.svg", "./assets/factions/galactic-senate.svg", "./assets/factions/hutt-cartel.svg", "./assets/factions/jedi-order.svg", "./assets/factions/mandalorian.svg", "./assets/factions/new-republic.svg", "./assets/factions/old-republic.svg", "./assets/factions/pyke-syndicate.svg", "./assets/factions/rebel-alliance.svg", "./assets/factions/resistance.svg", "./assets/factions/sith-empire.svg", "./assets/factions/sith.svg", "./assets/factions/trade-federation.svg", "./assets/factions/bonus/clan-mudhorn.svg", "./assets/factions/bonus/clan-vizsla.svg", "./assets/factions/bonus/clan-wren.svg", "./assets/factions/bonus/corporate-sector-authority.svg", "./assets/factions/bonus/czerka-corporation.svg", "./assets/factions/bonus/inferno-squad.svg", "./assets/factions/bonus/jedi-order-sw5e.svg", "./assets/factions/bonus/nihil.svg", "./assets/factions/bonus/nite-owls.svg", "./assets/factions/bonus/rogue-squadron.svg", "./assets/factions/bonus/shadow-collective.svg", "./assets/factions/bonus/the-exchange.svg", "./assets/factions/bonus/wolfpack.svg", "./assets/factions/bonus/zann-consortium.svg", "./assets/classes/berserker.svg", "./assets/classes/consular.svg", "./assets/classes/engineer.svg", "./assets/classes/fighter.svg", "./assets/classes/guardian.svg", "./assets/classes/monk.svg", "./assets/classes/operative.svg", "./assets/classes/scholar.svg", "./assets/classes/scout.svg", "./assets/classes/sentinel.svg",
  "./assets/artwork/companions/beast.webp", "./assets/artwork/companions/droid.webp", "./assets/artwork/companions/humanoid.webp", "./assets/artwork/companions/tracker_droid.webp", "./assets/artwork/companions/turret.webp",
  "./assets/artwork/classes/berserker.webp", "./assets/artwork/classes/consular.webp", "./assets/artwork/classes/engineer.webp", "./assets/artwork/classes/fighter.webp", "./assets/artwork/classes/guardian.webp", "./assets/artwork/classes/monk.webp", "./assets/artwork/classes/operative.webp", "./assets/artwork/classes/scholar.webp", "./assets/artwork/classes/scout.webp", "./assets/artwork/classes/sentinel.webp",
  "./assets/artwork/archetypes/acquisitions-practice.webp",
  "./assets/artwork/archetypes/addicted-approach.webp",
  "./assets/artwork/archetypes/adept-specialist.webp",
  "./assets/artwork/archetypes/aing-tii-order.webp",
  "./assets/artwork/archetypes/aqinos-form.webp",
  "./assets/artwork/archetypes/archaeologist-pursuit.webp",
  "./assets/artwork/archetypes/armored-approach.webp",
  "./assets/artwork/archetypes/armormech-engineering.webp",
  "./assets/artwork/archetypes/armstech-engineering.webp",
  "./assets/artwork/archetypes/artificer-engineering.webp",
  "./assets/artwork/archetypes/artillerist-technique-companion.webp",
  "./assets/artwork/archetypes/artillerist-technique.webp",
  "./assets/artwork/archetypes/assault-specialist.webp",
  "./assets/artwork/archetypes/astrotech-engineering-companion.webp",
  "./assets/artwork/archetypes/astrotech-engineering.webp",
  "./assets/artwork/archetypes/ataru-form.webp",
  "./assets/artwork/archetypes/audiotech-engineering.webp",
  "./assets/artwork/archetypes/ballistic-approach.webp",
  "./assets/artwork/archetypes/beastmaster-approach-companion.webp",
  "./assets/artwork/archetypes/beastmaster-approach.webp",
  "./assets/artwork/archetypes/beguiler-practice.webp",
  "./assets/artwork/archetypes/biochem-engineering.webp",
  "./assets/artwork/archetypes/biotech-engineering.webp",
  "./assets/artwork/archetypes/blademaster-specialist.webp",
  "./assets/artwork/archetypes/bloodstorm-approach.webp",
  "./assets/artwork/archetypes/bolstering-practice.webp",
  "./assets/artwork/archetypes/brawling-approach.webp",
  "./assets/artwork/archetypes/bulwark-technique.webp",
  "./assets/artwork/archetypes/champion-approach.webp",
  "./assets/artwork/archetypes/chef-pursuit.webp",
  "./assets/artwork/archetypes/construction-engineering.webp",
  "./assets/artwork/archetypes/crimson-order.webp",
  "./assets/artwork/archetypes/cybertech-engineering.webp",
  "./assets/artwork/archetypes/cyclone-approach.webp",
  "./assets/artwork/archetypes/deadeye-technique.webp",
  "./assets/artwork/archetypes/demolitions-specialist.webp",
  "./assets/artwork/archetypes/detective-pursuit.webp",
  "./assets/artwork/archetypes/disabling-practice.webp",
  "./assets/artwork/archetypes/echani-order.webp",
  "./assets/artwork/archetypes/enhancement-specialist.webp",
  "./assets/artwork/archetypes/exhibition-specialist.webp",
  "./assets/artwork/archetypes/explorer-pursuit.webp",
  "./assets/artwork/archetypes/fireteam-specialist-companion.webp",
  "./assets/artwork/archetypes/fireteam-specialist.webp",
  "./assets/artwork/archetypes/frenzied-approach.webp",
  "./assets/artwork/archetypes/gadgeteer-engineering.webp",
  "./assets/artwork/archetypes/gambler-pursuit.webp",
  "./assets/artwork/archetypes/geneticist-pursuit.webp",
  "./assets/artwork/archetypes/gunslinger-practice.webp",
  "./assets/artwork/archetypes/heavy-weapons-specialist.webp",
  "./assets/artwork/archetypes/hunter-technique.webp",
  "./assets/artwork/archetypes/illusionist-technique.webp",
  "./assets/artwork/archetypes/industrial-approach.webp",
  "./assets/artwork/archetypes/inquisitor-technique.webp",
  "./assets/artwork/archetypes/jal-shey-order.webp",
  "./assets/artwork/archetypes/jarkai-form.webp",
  "./assets/artwork/archetypes/juggernaut-approach.webp",
  "./assets/artwork/archetypes/juyo-vaapad-form.webp",
  "./assets/artwork/archetypes/kage-order.webp",
  "./assets/artwork/archetypes/kro-var-order.webp",
  "./assets/artwork/archetypes/kyuzo-order.webp",
  "./assets/artwork/archetypes/lethality-practice.webp",
  "./assets/artwork/archetypes/makashi-form.webp",
  "./assets/artwork/archetypes/marauder-approach.webp",
  "./assets/artwork/archetypes/mastermind-technique.webp",
  "./assets/artwork/archetypes/matukai-order.webp",
  "./assets/artwork/archetypes/maverick-practice.webp",
  "./assets/artwork/archetypes/mechanist-technique-companion.webp",
  "./assets/artwork/archetypes/mechanist-technique.webp",
  "./assets/artwork/archetypes/mounted-specialist.webp",
  "./assets/artwork/archetypes/nightsister-order.webp",
  "./assets/artwork/archetypes/niman-form.webp",
  "./assets/artwork/archetypes/occultist-pursuit.webp",
  "./assets/artwork/archetypes/path-of-aggression.webp",
  "./assets/artwork/archetypes/path-of-communion.webp",
  "./assets/artwork/archetypes/path-of-ethereality.webp",
  "./assets/artwork/archetypes/path-of-focus.webp",
  "./assets/artwork/archetypes/path-of-iron.webp",
  "./assets/artwork/archetypes/path-of-meditation.webp",
  "./assets/artwork/archetypes/path-of-shadows.webp",
  "./assets/artwork/archetypes/path-of-synthesis.webp",
  "./assets/artwork/archetypes/path-of-tenacity.webp",
  "./assets/artwork/archetypes/path-of-the-corsair.webp",
  "./assets/artwork/archetypes/path-of-the-forceblade.webp",
  "./assets/artwork/archetypes/path-of-witchcraft-companion.webp",
  "./assets/artwork/archetypes/path-of-witchcraft.webp",
  "./assets/artwork/archetypes/performance-practice.webp",
  "./assets/artwork/archetypes/physician-pursuit.webp",
  "./assets/artwork/archetypes/politician-pursuit.webp",
  "./assets/artwork/archetypes/praetorian-specialist.webp",
  "./assets/artwork/archetypes/precision-approach.webp",
  "./assets/artwork/archetypes/predator-technique.webp",
  "./assets/artwork/archetypes/pugnacity-practice.webp",
  "./assets/artwork/archetypes/rakatan-order.webp",
  "./assets/artwork/archetypes/ruffian-practice.webp",
  "./assets/artwork/archetypes/saboteur-practice.webp",
  "./assets/artwork/archetypes/sawbones-practice.webp",
  "./assets/artwork/archetypes/scrapper-practice.webp",
  "./assets/artwork/archetypes/shadow-killer-practice.webp",
  "./assets/artwork/archetypes/sharpshooter-practice.webp",
  "./assets/artwork/archetypes/shield-specialist.webp",
  "./assets/artwork/archetypes/shien-djem-so-form.webp",
  "./assets/artwork/archetypes/shii-cho-form.webp",
  "./assets/artwork/archetypes/slayer-technique.webp",
  "./assets/artwork/archetypes/slicer-pursuit.webp",
  "./assets/artwork/archetypes/sokan-form.webp",
  "./assets/artwork/archetypes/soresu-form.webp",
  "./assets/artwork/archetypes/stalker-technique.webp",
  "./assets/artwork/archetypes/tactical-specialist.webp",
  "./assets/artwork/archetypes/tactician-pursuit.webp",
  "./assets/artwork/archetypes/teleportation-technique.webp",
  "./assets/artwork/archetypes/teras-kasi-order.webp",
  "./assets/artwork/archetypes/totem-specialist.webp",
  "./assets/artwork/archetypes/trakata-form.webp",
  "./assets/artwork/archetypes/triage-technique.webp",
  "./assets/artwork/archetypes/trickster-order.webp",
  "./assets/artwork/archetypes/unstable-engineering.webp",
  "./assets/artwork/archetypes/vonil-ishu-form-companion.webp",
  "./assets/artwork/archetypes/vonil-ishu-form.webp",
  "./assets/artwork/archetypes/warchief-approach.webp",
  "./assets/artwork/archetypes/way-of-balance.webp",
  "./assets/artwork/archetypes/way-of-confluence.webp",
  "./assets/artwork/archetypes/way-of-endurance.webp",
  "./assets/artwork/archetypes/way-of-lightning.webp",
  "./assets/artwork/archetypes/way-of-manipulation.webp",
  "./assets/artwork/archetypes/way-of-negation.webp",
  "./assets/artwork/archetypes/way-of-suggestion.webp",
  "./assets/artwork/archetypes/way-of-technology.webp",
  "./assets/artwork/archetypes/way-of-telekinetics.webp",
  "./assets/artwork/archetypes/way-of-the-sage.webp",
  "./assets/artwork/archetypes/way-of-the-seer.webp",
  "./assets/artwork/archetypes/way-of-tutelage.webp",
  "./assets/artwork/archetypes/whills-order.webp",
  "./assets/artwork/archetypes/ysannanite-form.webp",
  "./assets/artwork/archetypes/zoologist-pursuit.webp",
  "./assets/artwork/monsters/000-series-protocol-droid.webp", "./assets/artwork/monsters/1-4-fd-p-tower-turret.webp", "./assets/artwork/monsters/3p0-series.webp", "./assets/artwork/monsters/74-z-speeder-bike.webp", "./assets/artwork/monsters/aat.webp", "./assets/artwork/monsters/acklay-adolescent.webp", "./assets/artwork/monsters/acklay-adult.webp", "./assets/artwork/monsters/aiwha.webp", "./assets/artwork/monsters/all-terrain-defense-pod.webp", "./assets/artwork/monsters/alpha-class-arc-trooper.webp", "./assets/artwork/monsters/ambush-master.webp", "./assets/artwork/monsters/amphistaff.webp", "./assets/artwork/monsters/anooba.webp", "./assets/artwork/monsters/anzellan-droidsmith.webp", "./assets/artwork/monsters/aqualish-enforcer.webp", "./assets/artwork/monsters/aquatic-jedi-master.webp", "./assets/artwork/monsters/arc-trooper.webp", "./assets/artwork/monsters/armstech-specialist.webp", "./assets/artwork/monsters/aryx.webp", "./assets/artwork/monsters/assassin.webp", "./assets/artwork/monsters/at-at.webp", "./assets/artwork/monsters/at-pt.webp", "./assets/artwork/monsters/at-rt.webp", "./assets/artwork/monsters/at-st.webp", "./assets/artwork/monsters/at-te.webp", "./assets/artwork/monsters/auto-turret.webp", "./assets/artwork/monsters/ax-108-sentry-gun.webp", "./assets/artwork/monsters/b-omarr-brain-walker.webp", "./assets/artwork/monsters/b-omarr-monk-initiate.webp", "./assets/artwork/monsters/b1-series-b1-a.webp", "./assets/artwork/monsters/b1-series-b1-x.webp", "./assets/artwork/monsters/b1-series-squad.webp", "./assets/artwork/monsters/b2-series-b2-a.webp", "./assets/artwork/monsters/b2-series-b2-ha.webp", "./assets/artwork/monsters/bantha-adolescent.webp", "./assets/artwork/monsters/bantha-adult.webp", "./assets/artwork/monsters/baron-administrator.webp", "./assets/artwork/monsters/basilisk-war-droid.webp", "./assets/artwork/monsters/battle-hydra.webp", "./assets/artwork/monsters/bb-series-astromech-droid.webp", "./assets/artwork/monsters/beggar-s-canyon-womp-rat.webp", "./assets/artwork/monsters/berserker.webp", "./assets/artwork/monsters/black-market-lab-tech.webp", "./assets/artwork/monsters/black-sun-human-replica-droid-hrd.webp", "./assets/artwork/monsters/black-sun-vigo.webp", "./assets/artwork/monsters/blastromech-series-bt-1.webp", "./assets/artwork/monsters/blurrg.webp", "./assets/artwork/monsters/boar-wolf.webp", "./assets/artwork/monsters/bogwing-greater.webp", "./assets/artwork/monsters/bogwing-lesser.webp", "./assets/artwork/monsters/bor-gullet.webp", "./assets/artwork/monsters/bounty-hunter.webp", "./assets/artwork/monsters/brain-worm.webp", "./assets/artwork/monsters/bx-series-bx-5c.webp", "./assets/artwork/monsters/bx-series-bx-a.webp", "./assets/artwork/monsters/c1-series-astromech-droid.webp", "./assets/artwork/monsters/cantina-brawl.webp", "./assets/artwork/monsters/carnivorous-plant.webp", "./assets/artwork/monsters/chemist.webp", "./assets/artwork/monsters/cliff-wampa.webp", "./assets/artwork/monsters/clodhopper.webp", "./assets/artwork/monsters/combat-engineer-junior.webp", "./assets/artwork/monsters/combat-engineer.webp", "./assets/artwork/monsters/commando.webp", "./assets/artwork/monsters/condor-dragon.webp", "./assets/artwork/monsters/corporate-chief-officer.webp", "./assets/artwork/monsters/corporate-employee.webp", "./assets/artwork/monsters/corporate-intern.webp", "./assets/artwork/monsters/corporate-manager.webp", "./assets/artwork/monsters/cyborg-khagan.webp", "./assets/artwork/monsters/dark-acolyte.webp", "./assets/artwork/monsters/dark-aspirant.webp", "./assets/artwork/monsters/dark-disciple.webp", "./assets/artwork/monsters/dark-lord-spirit.webp", "./assets/artwork/monsters/dark-lord.webp", "./assets/artwork/monsters/dark-novice.webp", "./assets/artwork/monsters/dark-side-spirit.webp", "./assets/artwork/monsters/dark-trooper-phase-i.webp", "./assets/artwork/monsters/dark-trooper-phase-ii.webp", "./assets/artwork/monsters/dark-trooper-phase-iii.webp", "./assets/artwork/monsters/dark-trooper-phase-zero.webp", "./assets/artwork/monsters/death-trooper.webp", "./assets/artwork/monsters/demolitions-commando.webp", "./assets/artwork/monsters/destroyer-droid.webp", "./assets/artwork/monsters/dewback-adolescent.webp", "./assets/artwork/monsters/dewback-adult.webp", "./assets/artwork/monsters/df-9-anti-infantry-turret.webp", "./assets/artwork/monsters/dianoga-adolescent.webp", "./assets/artwork/monsters/dianoga-adult.webp", "./assets/artwork/monsters/dragonsnake.webp", "./assets/artwork/monsters/drk-1-tracker-droid.webp", "./assets/artwork/monsters/dsd1-dwarf-spider-droid.webp", "./assets/artwork/monsters/dum-series-pit-droid.webp", "./assets/artwork/monsters/e-web-heavy-repeating-blaster.webp", "./assets/artwork/monsters/emperor-s-hand.webp", "./assets/artwork/monsters/energy-spider.webp", "./assets/artwork/monsters/eopie.webp", "./assets/artwork/monsters/ewok-assault-gunner.webp", "./assets/artwork/monsters/ewok-hunter.webp", "./assets/artwork/monsters/ewok-pony.webp", "./assets/artwork/monsters/ewok-villager.webp", "./assets/artwork/monsters/ewok-warchief.webp", "./assets/artwork/monsters/ewok-warrior.webp", "./assets/artwork/monsters/exchange-gunslinger.webp", "./assets/artwork/monsters/exogorth-adolescent.webp", "./assets/artwork/monsters/exogorth-adult.webp", "./assets/artwork/monsters/explosives-specialist.webp", "./assets/artwork/monsters/fambaa-howdah.webp", "./assets/artwork/monsters/fambaa.webp", "./assets/artwork/monsters/fathier.webp", "./assets/artwork/monsters/fexian-skullborer.webp", "./assets/artwork/monsters/fire-breather.webp", "./assets/artwork/monsters/first-order-warlord.webp", "./assets/artwork/monsters/flesh-raider-apprentice.webp", "./assets/artwork/monsters/flesh-raider-berserker.webp", "./assets/artwork/monsters/flesh-raider.webp", "./assets/artwork/monsters/flutterplume.webp", "./assets/artwork/monsters/force-ghost.webp", "./assets/artwork/monsters/force-storm-eye.webp", "./assets/artwork/monsters/forest-nexu-adult.webp", "./assets/artwork/monsters/front-line-soldier.webp", "./assets/artwork/monsters/fyrnock.webp", "./assets/artwork/monsters/galactic-senator.webp", "./assets/artwork/monsters/gamorrean-guard.webp", "./assets/artwork/monsters/gamorrean-minion.webp", "./assets/artwork/monsters/gamorrean-warrior.webp", "./assets/artwork/monsters/geejaw.webp", "./assets/artwork/monsters/geonosian-elite-warrior.webp", "./assets/artwork/monsters/geonosian-warrior.webp", "./assets/artwork/monsters/gh-7-medical-analysis-unit.webp", "./assets/artwork/monsters/ghest.webp", "./assets/artwork/monsters/giant-worrt.webp", "./assets/artwork/monsters/gizka-swarm.webp", "./assets/artwork/monsters/gizka.webp", "./assets/artwork/monsters/gladiator.webp", "./assets/artwork/monsters/gonk-droid.webp", "./assets/artwork/monsters/gorax.webp", "./assets/artwork/monsters/grand-admiral.webp", "./assets/artwork/monsters/greysor.webp", "./assets/artwork/monsters/gundark-adolescent.webp", "./assets/artwork/monsters/gundark-adult.webp", "./assets/artwork/monsters/gundark-alpha.webp", "./assets/artwork/monsters/gundark-matriarch.webp", "./assets/artwork/monsters/gutkurr.webp", "./assets/artwork/monsters/hawk-bat-swarm.webp", "./assets/artwork/monsters/hawk-bat.webp", "./assets/artwork/monsters/hidden-turret.webp", "./assets/artwork/monsters/hive-rat.webp", "./assets/artwork/monsters/hk-series-hk-47.webp", "./assets/artwork/monsters/horned-kath-hound.webp", "./assets/artwork/monsters/hrumph.webp", "./assets/artwork/monsters/hssiss.webp", "./assets/artwork/monsters/hutt-crime-lord.webp", "./assets/artwork/monsters/hutt-wrestler.webp", "./assets/artwork/monsters/hyena-class-bomber.webp", "./assets/artwork/monsters/id9-seeker-droid.webp", "./assets/artwork/monsters/ig-100-series.webp", "./assets/artwork/monsters/ig-227-hailfire-class-droid.webp", "./assets/artwork/monsters/ig-series-model-86.webp", "./assets/artwork/monsters/ig-series-model-88.webp", "./assets/artwork/monsters/imperial-admiral.webp", "./assets/artwork/monsters/imperial-guard-champion.webp", "./assets/artwork/monsters/imperial-guard-sentinel.webp", "./assets/artwork/monsters/imperial-knight-master.webp", "./assets/artwork/monsters/imperial-knight-squire.webp", "./assets/artwork/monsters/imperial-knight.webp", "./assets/artwork/monsters/imperial-royal-guard.webp", "./assets/artwork/monsters/imperial-senate-guard.webp", "./assets/artwork/monsters/imperial-shadow-guard.webp", "./assets/artwork/monsters/inquisitor-grand.webp", "./assets/artwork/monsters/inquisitor-knight.webp", "./assets/artwork/monsters/inquisitor-master.webp", "./assets/artwork/monsters/isb-infiltrator.webp", "./assets/artwork/monsters/isb-officer.webp", "./assets/artwork/monsters/it-o-interrog-unit.webp", "./assets/artwork/monsters/jakrab.webp", "./assets/artwork/monsters/jawa-scrapper.webp", "./assets/artwork/monsters/jawa-shaman.webp", "./assets/artwork/monsters/jawa-tinkerer.webp", "./assets/artwork/monsters/jedi-chosen-one.webp", "./assets/artwork/monsters/jedi-commander.webp", "./assets/artwork/monsters/jedi-grand-master.webp", "./assets/artwork/monsters/jedi-infiltrator.webp", "./assets/artwork/monsters/jedi-knight-combat-healer.webp", "./assets/artwork/monsters/jedi-knight-focused-adept.webp", "./assets/artwork/monsters/jedi-knight-peacekeeper.webp", "./assets/artwork/monsters/jedi-knight-rebel.webp", "./assets/artwork/monsters/jedi-knight-sage-scholar.webp", "./assets/artwork/monsters/jedi-knight-sage.webp", "./assets/artwork/monsters/jedi-knight-seer.webp", "./assets/artwork/monsters/jedi-knight-survivor.webp", "./assets/artwork/monsters/jedi-knight-temple-guard.webp", "./assets/artwork/monsters/jedi-knight-weapon-expert.webp", "./assets/artwork/monsters/jedi-padawan-healer.webp", "./assets/artwork/monsters/jedi-padawan-urchin.webp", "./assets/artwork/monsters/jedi-padawan.webp", "./assets/artwork/monsters/jedi-redeemer.webp", "./assets/artwork/monsters/jedi-ronin.webp", "./assets/artwork/monsters/jedi-vaapad-master.webp", "./assets/artwork/monsters/jedi-youngling.webp", "./assets/artwork/monsters/jensaarai-apprentice.webp", "./assets/artwork/monsters/jensaarai-defender.webp", "./assets/artwork/monsters/jensaarai-saarai-kaar.webp", "./assets/artwork/monsters/jk-13-security-droid.webp", "./assets/artwork/monsters/joben-t-85-speeder-bike.webp", "./assets/artwork/monsters/jubba-bird.webp", "./assets/artwork/monsters/jundland-wastes-womp-rat.webp", "./assets/artwork/monsters/junk-behemoth.webp", "./assets/artwork/monsters/junk-droid.webp", "./assets/artwork/monsters/k-lor-slug.webp", "./assets/artwork/monsters/kaadu.webp", "./assets/artwork/monsters/katarn.webp", "./assets/artwork/monsters/kath-hound.webp", "./assets/artwork/monsters/kel-dor-jedi-master.webp", "./assets/artwork/monsters/kell-dragon-adult.webp", "./assets/artwork/monsters/killik-aebea-flyer.webp", "./assets/artwork/monsters/killik-gorog-assassin.webp", "./assets/artwork/monsters/killik-rekker.webp", "./assets/artwork/monsters/killik-soldier.webp", "./assets/artwork/monsters/knobby-white-spider.webp", "./assets/artwork/monsters/knobby-white-spiderling.webp", "./assets/artwork/monsters/kolkpravis-baatar.webp", "./assets/artwork/monsters/kolkpravis-blackarm.webp", "./assets/artwork/monsters/kolkpravis-khagan.webp", "./assets/artwork/monsters/kolkpravis-khan.webp", "./assets/artwork/monsters/kolkpravis-tarkhan.webp", "./assets/artwork/monsters/kolkpravis-warrior.webp", "./assets/artwork/monsters/krayt-dragon-adult.webp", "./assets/artwork/monsters/krayt-dragon-greater.webp", "./assets/artwork/monsters/krayt-dragon-juvenile.webp", "./assets/artwork/monsters/kx-series-security-droid.webp", "./assets/artwork/monsters/l0m-series.webp", "./assets/artwork/monsters/landspeeder-cargo-skiff.webp", "./assets/artwork/monsters/landspeeder-x-34.webp", "./assets/artwork/monsters/legendary-corellian-smuggler.webp", "./assets/artwork/monsters/legendary-duros-hunter.webp", "./assets/artwork/monsters/legendary-enhanced-hunter.webp", "./assets/artwork/monsters/legendary-gand-findsman.webp", "./assets/artwork/monsters/legendary-mandalorian-bounty-hunter.webp", "./assets/artwork/monsters/legendary-wookiee-smuggler.webp", "./assets/artwork/monsters/leviathan.webp", "./assets/artwork/monsters/lr1k-sonic-cannon.webp", "./assets/artwork/monsters/lylek.webp", "./assets/artwork/monsters/maalraas.webp", "./assets/artwork/monsters/mad-scientist.webp", "./assets/artwork/monsters/mand-alor.webp", "./assets/artwork/monsters/mandalorian-captain.webp", "./assets/artwork/monsters/mandalorian-commando.webp", "./assets/artwork/monsters/mandalorian-enforcer.webp", "./assets/artwork/monsters/mandalorian-explosives-artiste.webp", "./assets/artwork/monsters/mandalorian-heavy-gunner.webp", "./assets/artwork/monsters/mandalorian-hunter.webp", "./assets/artwork/monsters/mandalorian-infiltrator.webp", "./assets/artwork/monsters/mandalorian-initiate.webp", "./assets/artwork/monsters/mandalorian-pyrotech.webp", "./assets/artwork/monsters/mandalorian-scout.webp", "./assets/artwork/monsters/mandalorian-soldier.webp", "./assets/artwork/monsters/manifestation-of-abeloth.webp", "./assets/artwork/monsters/marksman-h-remote.webp", "./assets/artwork/monsters/massiff.webp", "./assets/artwork/monsters/master-tactician.webp", "./assets/artwork/monsters/medic.webp", "./assets/artwork/monsters/medical-droid.webp", "./assets/artwork/monsters/melee-destroyer-droid.webp", "./assets/artwork/monsters/mercenary-captain.webp", "./assets/artwork/monsters/mirialan-fallen-jedi.webp", "./assets/artwork/monsters/mirialan-jedi-padawan.webp", "./assets/artwork/monsters/mistryl-apprentice.webp", "./assets/artwork/monsters/mistryl-master.webp", "./assets/artwork/monsters/mistryl-prime.webp", "./assets/artwork/monsters/mnggal-mnggal-gray-pudding.webp", "./assets/artwork/monsters/mnggal-mnggal-lake-of.webp", "./assets/artwork/monsters/mnggal-mnggal-pool-of.webp", "./assets/artwork/monsters/mnggal-mnggal-zombie-trooper.webp", "./assets/artwork/monsters/mob.webp", "./assets/artwork/monsters/mole-serpent-adult.webp", "./assets/artwork/monsters/monkey-lizard-swarm.webp", "./assets/artwork/monsters/monkey-lizard.webp", "./assets/artwork/monsters/moof.webp", "./assets/artwork/monsters/mott.webp", "./assets/artwork/monsters/mucous-salamander.webp", "./assets/artwork/monsters/mynock-swarm.webp", "./assets/artwork/monsters/mynock.webp", "./assets/artwork/monsters/narglatch.webp", "./assets/artwork/monsters/navy-pilot.webp", "./assets/artwork/monsters/navy-trooper.webp", "./assets/artwork/monsters/nerf.webp", "./assets/artwork/monsters/nightsister-clan-mother.webp", "./assets/artwork/monsters/nightsister-hunter.webp", "./assets/artwork/monsters/nightsister-shaman.webp", "./assets/artwork/monsters/nightsister-zombie.webp", "./assets/artwork/monsters/nightsister.webp", "./assets/artwork/monsters/noghri-lethal-assassin.webp", "./assets/artwork/monsters/nr-n99-persuader-class-enforcer.webp", "./assets/artwork/monsters/nuna.webp", "./assets/artwork/monsters/officer-junior.webp", "./assets/artwork/monsters/officer-senior.webp", "./assets/artwork/monsters/opee-sea-killer.webp", "./assets/artwork/monsters/orbalisk-swarm.webp", "./assets/artwork/monsters/orbalisk.webp", "./assets/artwork/monsters/outlaw-archaeologist.webp", "./assets/artwork/monsters/pelko-bug-swarm.webp", "./assets/artwork/monsters/pelko-bug.webp", "./assets/artwork/monsters/pistoeka-sabotage-droid.webp", "./assets/artwork/monsters/porg-swarm.webp", "./assets/artwork/monsters/porg.webp", "./assets/artwork/monsters/probe-killer-swarm.webp", "./assets/artwork/monsters/purge-trooper.webp", "./assets/artwork/monsters/r2-series-astromech-droid.webp", "./assets/artwork/monsters/rakghoul-hulking.webp", "./assets/artwork/monsters/rakghoul.webp", "./assets/artwork/monsters/rancor-adolescent.webp", "./assets/artwork/monsters/rancor-adult.webp", "./assets/artwork/monsters/rancor-ancient.webp", "./assets/artwork/monsters/rancor-juvenile.webp", "./assets/artwork/monsters/rathtar-dwarf.webp", "./assets/artwork/monsters/rathtar.webp", "./assets/artwork/monsters/rebel-jedi-master.webp", "./assets/artwork/monsters/reek-adolescent.webp", "./assets/artwork/monsters/reek-adult.webp", "./assets/artwork/monsters/riot.webp", "./assets/artwork/monsters/rishi-eel.webp", "./assets/artwork/monsters/rock-wart.webp", "./assets/artwork/monsters/ronto.webp", "./assets/artwork/monsters/ruffian.webp", "./assets/artwork/monsters/salvager.webp", "./assets/artwork/monsters/sando-aqua-monster.webp", "./assets/artwork/monsters/sarlacc-adult.webp", "./assets/artwork/monsters/scrange.webp", "./assets/artwork/monsters/scurrier.webp", "./assets/artwork/monsters/sd-k4-assassin-droid.webp", "./assets/artwork/monsters/sea-leviathan.webp", "./assets/artwork/monsters/senior-scientist.webp", "./assets/artwork/monsters/sergeant.webp", "./assets/artwork/monsters/shaak.webp", "./assets/artwork/monsters/shistavanen-assault-specialist.webp", "./assets/artwork/monsters/shrub.webp", "./assets/artwork/monsters/shyrack-swarm.webp", "./assets/artwork/monsters/shyrack.webp", "./assets/artwork/monsters/sibian-hound.webp", "./assets/artwork/monsters/sith-anathema.webp", "./assets/artwork/monsters/sith-assassin.webp", "./assets/artwork/monsters/sith-betrayer.webp", "./assets/artwork/monsters/sith-blade-dancer.webp", "./assets/artwork/monsters/sith-cyborg.webp", "./assets/artwork/monsters/sith-devourer.webp", "./assets/artwork/monsters/sith-dreadlord.webp", "./assets/artwork/monsters/sith-duelist.webp", "./assets/artwork/monsters/sith-juggernaut.webp", "./assets/artwork/monsters/sith-mastermind.webp", "./assets/artwork/monsters/sith-necromancer.webp", "./assets/artwork/monsters/sith-probe-droid.webp", "./assets/artwork/monsters/sith-reaver.webp", "./assets/artwork/monsters/sith-sorcerer.webp", "./assets/artwork/monsters/sith-usurper.webp", "./assets/artwork/monsters/sith-warrior.webp", "./assets/artwork/monsters/sith-zombie.webp", "./assets/artwork/monsters/sketto.webp", "./assets/artwork/monsters/slicer-commando.webp", "./assets/artwork/monsters/smuggler.webp", "./assets/artwork/monsters/sniper-commando.webp", "./assets/artwork/monsters/snow-wampa.webp", "./assets/artwork/monsters/software-developer.webp", "./assets/artwork/monsters/spotlight-sloth.webp", "./assets/artwork/monsters/spy.webp", "./assets/artwork/monsters/starweird.webp", "./assets/artwork/monsters/steelpecker.webp", "./assets/artwork/monsters/steep.webp", "./assets/artwork/monsters/stintaril-swarm.webp", "./assets/artwork/monsters/stintaril.webp", "./assets/artwork/monsters/super-tactical-droid.webp", "./assets/artwork/monsters/swamp-slug.webp", "./assets/artwork/monsters/swamp-wampa.webp", "./assets/artwork/monsters/swoop.webp", "./assets/artwork/monsters/t-landa-til.webp", "./assets/artwork/monsters/t-series-tactical-droid.webp", "./assets/artwork/monsters/t3-series-utility-droid.webp", "./assets/artwork/monsters/tauntaun.webp", "./assets/artwork/monsters/terentatek.webp", "./assets/artwork/monsters/the-ashla.webp", "./assets/artwork/monsters/the-bendu.webp", "./assets/artwork/monsters/the-bogan.webp", "./assets/artwork/monsters/the-daughter-avatar-of-knowledge.webp", "./assets/artwork/monsters/the-father-avatar-of-balance.webp", "./assets/artwork/monsters/the-sith-ari.webp", "./assets/artwork/monsters/the-son-avatar-of-power.webp", "./assets/artwork/monsters/thug.webp", "./assets/artwork/monsters/trandoshan-elite-warrior.webp", "./assets/artwork/monsters/trandoshan-hunter.webp", "./assets/artwork/monsters/trandoshan-huntmaster.webp", "./assets/artwork/monsters/trandoshan-t-doshok.webp", "./assets/artwork/monsters/trandoshan-warrior.webp", "./assets/artwork/monsters/tree.webp", "./assets/artwork/monsters/trooper-captain.webp", "./assets/artwork/monsters/trooper-demolitions.webp", "./assets/artwork/monsters/trooper-field-medic.webp", "./assets/artwork/monsters/trooper-flame.webp", "./assets/artwork/monsters/trooper-headhunter.webp", "./assets/artwork/monsters/trooper-heavy.webp", "./assets/artwork/monsters/trooper-jump.webp", "./assets/artwork/monsters/trooper-mounted.webp", "./assets/artwork/monsters/trooper-sapper.webp", "./assets/artwork/monsters/trooper-scout.webp", "./assets/artwork/monsters/trooper-shore.webp", "./assets/artwork/monsters/trooper-sniper.webp", "./assets/artwork/monsters/trooper-squad.webp", "./assets/artwork/monsters/trooper.webp", "./assets/artwork/monsters/tuk-ata.webp", "./assets/artwork/monsters/tusk-cat.webp", "./assets/artwork/monsters/tusken-brute.webp", "./assets/artwork/monsters/tusken-chieftain.webp", "./assets/artwork/monsters/tusken-raider.webp", "./assets/artwork/monsters/twirrl.webp", "./assets/artwork/monsters/tx-225-occupier-tank.webp", "./assets/artwork/monsters/ugnaught-boss.webp", "./assets/artwork/monsters/ugnaught-rigger.webp", "./assets/artwork/monsters/uprising.webp", "./assets/artwork/monsters/varactyl-adolescent.webp", "./assets/artwork/monsters/varactyl-adult.webp", "./assets/artwork/monsters/veermok.webp", "./assets/artwork/monsters/vessel-of-abeloth.webp", "./assets/artwork/monsters/vesuvague-tree.webp", "./assets/artwork/monsters/veteran-salvager.webp", "./assets/artwork/monsters/vines.webp", "./assets/artwork/monsters/viper-probe-droid.webp", "./assets/artwork/monsters/vornskr.webp", "./assets/artwork/monsters/voxyn.webp", "./assets/artwork/monsters/vulptex.webp", "./assets/artwork/monsters/vulture-class-droid.webp", "./assets/artwork/monsters/war-wyrm.webp", "./assets/artwork/monsters/weaponized-gonk-droid.webp", "./assets/artwork/monsters/whisper-bird.webp", "./assets/artwork/monsters/woodoo.webp", "./assets/artwork/monsters/wookiee-berserker-augmented.webp", "./assets/artwork/monsters/wookiee-berserker.webp", "./assets/artwork/monsters/wookiee-engineer.webp", "./assets/artwork/monsters/wookiee-hunter.webp", "./assets/artwork/monsters/world-devastator-juvenile.webp", "./assets/artwork/monsters/worrt.webp", "./assets/artwork/monsters/wraid.webp", "./assets/artwork/monsters/wyyyschokk.webp", "./assets/artwork/monsters/xk-v8-excavation-droid.webp", "./assets/artwork/monsters/yammosk.webp", "./assets/artwork/monsters/yorik-kul-slave-soldier.webp", "./assets/artwork/monsters/ysalamir.webp", "./assets/artwork/monsters/ysalamiri-swarm.webp", "./assets/artwork/monsters/yuuzahn-vong-warlord.webp", "./assets/artwork/monsters/yuuzahn-vong-warrior.webp", "./assets/artwork/monsters/z-58-series-security-droid.webp", "./assets/artwork/monsters/zakkeg.webp", "./assets/artwork/monsters/zalaaca.webp"
];
const DEFERRED_SHELL_PATHS = new Set([
  "./catalogs/classes.js",
  "./catalogs/class-options.js",
  "./catalogs/archetypes.js",
  "./catalogs/species.js",
  "./catalogs/species-flavor.js",
  "./catalogs/backgrounds.js",
  "./catalogs/powers.js",
  "./catalogs/combat-options.js",
  "./catalogs/equipment.js",
  "./catalogs/feats.js",
  "./catalogs/sourcebooks.js",
  "./catalogs/companion-traits.js",
  "./catalogs/statblocks.js",
  "./catalogs/artwork-index.js",
  "./application/importers/sw5e-website.js",
  "./application/importers/statblock-importer.js",
  "./application/character-audit.js",
  "./application/collections.js",
  "./application/combat-options.js",
  "./application/rests.js",
  "./application/deployables.js",
  "./application/item-usage.js",
  "./application/consumables.js",
  "./application/active-effects.js",
  "./application/turn-economy.js",
  "./application/animated-weapon-picker.js",
  "./application/import-dialog.js",
  "./application/statblock-sheet.js",
  "./application/library-shell.js",
  "./application/statblock-browser.js",
  "./application/statblock-creator.js",
  "./application/companions.js",
  "./application/global-search.js",
  "./application/creator.js",
  "./application/quick-build.js",
  "./application/leveler.js",
  "./application/appearance.js",
  "./application/about.js",
  "./application/feedback.js",
  "./application/starfield.js",
  "./application/play-surface.js",
  "./application/showcase-characters.js",
  "./application/qr-transfer.js",
  "./application/vendor/qrcodegen.js",
  "./application/vendor/jsqr.js"
]);

const DEFERRED_SHELL_PATTERNS = [
  /\/application\/(gm|damage|starship|deployment|enhanced)-/,
  /\/styles\/(gm|damage-lab|damage|starships?|enhanced)\.css$/,
  /\/catalogs\/(starship|enhanced)-/
];

function isDeferredShellAsset(assetPath) {
  if (DEFERRED_SHELL_PATHS.has(assetPath)) return true;
  if (assetPath.includes("/assets/artwork/") ||
      assetPath.includes("/assets/factions/") ||
      assetPath.includes("/assets/classes/")) return true;
  return DEFERRED_SHELL_PATTERNS.some(re => re.test(assetPath));
}

const coreShell = shell.filter(p => !isDeferredShellAsset(p));
const deferredShell = shell.filter(p => isDeferredShellAsset(p));

async function precacheDeferredInBackground(name, assets) {
  try {
    const cache = await caches.open(name);
    const batchSize = 8;
    for (let i = 0; i < assets.length; i += batchSize) {
      const batch = assets.slice(i, i + batchSize);
      await Promise.allSettled(batch.map(async url => {
        const hit = await cache.match(url);
        if (hit) return;
        const res = await fetch(url);
        if (res && res.ok) await cache.put(url, res);
      }));
    }
  } catch {
    // Non-fatal: assets also cache on demand during fetch.
  }
}

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(cacheName)
      .then(cache => cache.addAll(coreShell))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith("sw5e-character-viewer-") && key !== cacheName)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
      .then(() => {
        precacheDeferredInBackground(cacheName, deferredShell);
      })
  );
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request).then(res => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(cacheName).then(cache => cache.put("./index.html", clone)).catch(() => {});
        }
        return res;
      }).catch(async () => {
        const cache = await caches.open(cacheName);
        return (await cache.match(event.request)) || (await cache.match("./index.html")) || Response.error();
      })
    );
    return;
  }
  event.respondWith(
    caches.open(cacheName).then(async cache => {
      const cached = await cache.match(event.request);
      if (cached) return cached;
      try {
        const res = await fetch(event.request);
        if (res && res.ok) cache.put(event.request, res.clone()).catch(() => {});
        return res;
      } catch {
        return Response.error();
      }
    })
  );
});
