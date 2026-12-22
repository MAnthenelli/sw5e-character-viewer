/* Pass 8S.8a: Ephemeral GM Demo Encounter Data — Petranaki Arena (Geonosis)
 * Lazy-loaded on demand (strictly excluded from index.html, precached in sw.js deferredShell).
 * Contains 3 rules-valid Level 5 inline heroes (Padmé Amidala, Anakin Skywalker, Obi-Wan Kenobi)
 * validated by auditCharacterCompleteness(), 3 active Geonosian arena beasts, and 4 staged CIS
 * reinforcement waves/squads using verified SW5E_STATBLOCKS IDs.
 * Kept strictly ephemeral in memory via application/gm-state.js with zero persistence.
 */

const SW5E_GM_DEMO_ENCOUNTERS = Object.freeze([
  Object.freeze({
    id: "petranaki-arena",
    name: "Petranaki Arena",
    subtitle: "Geonosis Execution Arena · Level 5 Party vs. 3 Beasts + 4 CIS Waves",
    description: "Padmé Amidala, Anakin Skywalker, and Obi-Wan Kenobi face the nexu, reek, and acklay across four tactical Geonosian arena zones with four staged reinforcement waves.",
    heroSummary: "3 Level 5 Heroes (Padmé, Anakin, Obi-Wan)",
    enemySummary: "3 Arena Beasts (CR 5–8) + 4 Staged Waves",
    portraitUrl: "assets/artwork/monsters/acklay-adult.webp",
    portraitAlt: "Petranaki Arena acklay portrait",
    portraitFocalX: 50,
    portraitFocalY: 32,
    portraitZoom: 1.15,
    fallbackSvg: "assets/icons/fallbacks/beast.svg",
    themePairing: Object.freeze({
      theme: "starfield",
      faction: "cis",
      uiDecorators: Object.freeze({
        headerAccents: Object.freeze(["holo-rule"]),
        panelFlairs: Object.freeze(["corner-notches"]),
        portraitFrames: Object.freeze(["targeting-brackets"])
      })
    })
  })
]);

const _SW5E_GM_DEMO_HERO_SPECS = Object.freeze({
  padme: Object.freeze({
    id: "demo-petranaki-padme",
    name: "Padmé Amidala",
    profile: Object.freeze({
      id: "demo-profile-padme-amidala",
      name: "Padmé Amidala",
      species: "Human",
      className: "Scholar",
      approach: "Politician Pursuit",
      level: 5,
      proficiency: 3,
      isBuildLocked: true,
      isDemoEphemeral: true,
      portrait: Object.freeze({
        artworkUrl: "assets/artwork/monsters/galactic-senator.webp",
        alt: "Padmé Amidala portrait",
        focalX: 52,
        focalY: 16,
        zoom: 1.45
      }),
      classes: Object.freeze([
        Object.freeze({
          name: "Scholar",
          level: 5,
          proficiency: 3,
          archetype: "Politician Pursuit",
          isStarting: true,
          hitPoints: Object.freeze([5, 5, 5, 5])
        })
      ]),
      background: "Noble",
      alignment: "Light",
      size: "Medium",
      experiencePoints: 6500,
      hitDie: 8,
      hpDice: 28,
      asiPicksCount: 1,
      // 27-point buy: STR 8 (0), DEX 14 (7), CON 11 (+1 Human = 12, 3),
      // INT 14 (7), WIS 11 (+1 Human = 12, 3), CHA 14 (+2 Human +2 L4 = 18, 7)
      scores: Object.freeze({
        Strength: 8,
        Dexterity: 14,
        Constitution: 12,
        Intelligence: 14,
        Wisdom: 12,
        Charisma: 18
      }),
      savingThrows: Object.freeze(["Intelligence", "Wisdom"]),
      training: Object.freeze({
        "Persuasion": 2,
        "Insight": 2,
        "Deception": 1,
        "Lore": 1,
        "Investigation": 1,
        "Intimidation": 1,
        "Performance": 1
      }),
      languages: Object.freeze([
        "Galactic Basic",
        "Bothese",
        "Durese",
        "Mon Calamarian",
        "Shyriiwook"
      ]),
      toolProficiencies: Object.freeze([
        "Sabacc deck",
        "Slicer's kit",
        "Disguise kit"
      ]),
      feats: Object.freeze([
        Object.freeze({
          instanceId: "demo-padme-feat-1",
          name: "Inspiring Leader",
          source: "Noble"
        })
      ]),
      classOptions: Object.freeze([
        "Academic Memory",
        "Expert's Advice",
        "Charming Feint",
        "Social Opportunist",
        "Influencer"
      ]),
      maneuvers: Object.freeze([
        "Assess the Situation",
        "Deceive",
        "Call to Arms",
        "Charming Presence",
        "Encouraging Pace",
        "Rally"
      ]),
      equipment: Object.freeze([
        Object.freeze({
          id: "demo-padme-blaster",
          name: "Blaster pistol",
          customName: "ELG-3A Royal Blaster Pistol",
          category: "Weapon",
          equipped: true,
          quantity: 1
        }),
        Object.freeze({
          id: "demo-padme-armor",
          name: "Combat suit",
          category: "Armor",
          equipped: true,
          quantity: 1
        }),
        Object.freeze({
          id: "demo-padme-comlink",
          name: "Comlink",
          category: "Adventuring Gear",
          equipped: false,
          quantity: 1
        })
      ])
    }),
    session: Object.freeze({
      hp: 33,
      approach: "Politician Pursuit",
      approaches: Object.freeze({ Scholar: "Politician Pursuit" }),
      isBuildLocked: true,
      isDemoEphemeral: true,
      archetypeFeatureChoices: Object.freeze({
        "Silver Tongue (Languages)": Object.freeze(["Mon Calamarian", "Shyriiwook"]),
        "Silver Tongue (Skill)": Object.freeze(["Performance"])
      }),
      speciesTraitChoices: Object.freeze({
        "Human Versatility (Tool)": Object.freeze(["Disguise kit"]),
        "Human Versatility (Weapon)": Object.freeze(["Blaster pistol"]),
        "Human Versatility (Skill)": Object.freeze(["Intimidation"]),
        "Languages": Object.freeze(["Bothese"])
      }),
      startingClassToolChoice: "Slicer's kit",
      backgroundChoices: Object.freeze({
        "tool:0": Object.freeze(["Sabacc deck"]),
        "lang:0": Object.freeze(["Durese"])
      }),
      skillSourceChoices: Object.freeze({
        background: Object.freeze(["Persuasion", "Insight"]),
        class: Object.freeze(["Deception", "Lore", "Investigation"])
      })
    })
  }),

  anakin: Object.freeze({
    id: "demo-petranaki-anakin",
    name: "Anakin Skywalker",
    profile: Object.freeze({
      id: "demo-profile-anakin-skywalker",
      name: "Anakin Skywalker",
      species: "Human",
      className: "Guardian",
      approach: "Shien/Djem So Form",
      level: 5,
      proficiency: 3,
      isBuildLocked: true,
      isDemoEphemeral: true,
      portrait: Object.freeze({
        artworkUrl: "assets/artwork/monsters/jedi-chosen-one.webp",
        alt: "Anakin Skywalker portrait",
        focalX: 50,
        focalY: 12,
        zoom: 1.2
      }),
      classes: Object.freeze([
        Object.freeze({
          name: "Guardian",
          level: 5,
          proficiency: 3,
          archetype: "Shien/Djem So Form",
          isStarting: true,
          hitPoints: Object.freeze([6, 6, 6, 6])
        })
      ]),
      background: "Spacer",
      alignment: "Balanced",
      size: "Medium",
      experiencePoints: 6500,
      hitDie: 10,
      hpDice: 34,
      asiPicksCount: 1,
      // 27-point buy: STR 14 (+2 Human +2 L4 = 18, 7), DEX 12 (4), CON 14 (7),
      // INT 9 (+1 Ace Pilot = 10 effective, 1), WIS 13 (+1 Human = 14, 5), CHA 11 (+1 Human = 12, 3)
      scores: Object.freeze({
        Strength: 18,
        Dexterity: 12,
        Constitution: 14,
        Intelligence: 9,
        Wisdom: 14,
        Charisma: 12
      }),
      savingThrows: Object.freeze(["Constitution", "Charisma"]),
      training: Object.freeze({
        "Acrobatics": 1,
        "Athletics": 1,
        "Insight": 1,
        "Piloting": 2,
        "Perception": 1
      }),
      languages: Object.freeze(["Galactic Basic", "Binary", "Huttese"]),
      toolProficiencies: Object.freeze([
        "Mechanic's kit",
        "Astrotech's implements"
      ]),
      feats: Object.freeze([
        Object.freeze({
          instanceId: "demo-anakin-feat-1",
          name: "Ace Pilot",
          source: "Spacer",
          abilityChoice: "Intelligence"
        })
      ]),
      classOptions: Object.freeze(["Aura of Presence"]),
      fightingStyles: Object.freeze(["Formfighting Style"]),
      lightsaberForms: Object.freeze([
        "Shien Form",
        "Djem So Form",
        "Ataru Form",
        "Shii-Cho Form"
      ]),
      forcePowers: Object.freeze([
        "Force Leap",
        "Force Push/Pull",
        "Guidance",
        "Mind Trick",
        "Saber Reflect",
        "Saber Ward",
        "Battle Precognition",
        "Burst of Speed",
        "Force Focus",
        "Force Jump",
        "Force Barrier",
        "Force Sight"
      ]),
      equipment: Object.freeze([
        Object.freeze({
          id: "demo-anakin-saber",
          name: "Lightsaber",
          customName: "Anakin's Blue Lightsaber",
          category: "Weapon",
          equipped: true,
          quantity: 1
        }),
        Object.freeze({
          id: "demo-anakin-armor",
          name: "Combat suit",
          category: "Armor",
          equipped: true,
          quantity: 1
        })
      ])
    }),
    session: Object.freeze({
      hp: 44,
      approach: "Shien/Djem So Form",
      approaches: Object.freeze({ Guardian: "Shien/Djem So Form" }),
      isBuildLocked: true,
      isDemoEphemeral: true,
      channelForceChoice: "Lend Aid",
      archetypeFeatureChoices: Object.freeze({
        "Form Basics": Object.freeze(["Djem So"]),
        "Channel the Force": Object.freeze(["Blade Barrier"])
      }),
      speciesTraitChoices: Object.freeze({
        "Human Versatility (Tool)": Object.freeze(["Astrotech's implements"]),
        "Human Versatility (Weapon)": Object.freeze(["Blaster pistol"]),
        "Human Versatility (Skill)": Object.freeze(["Perception"]),
        "Languages": Object.freeze(["Binary"])
      }),
      backgroundChoices: Object.freeze({
        "tool:0": Object.freeze(["Mechanic's kit"]),
        "lang:0": Object.freeze(["Huttese"])
      }),
      skillSourceChoices: Object.freeze({
        background: Object.freeze(["Insight", "Piloting"]),
        class: Object.freeze(["Acrobatics", "Athletics"])
      })
    })
  }),

  obiwan: Object.freeze({
    id: "demo-petranaki-obiwan",
    name: "Obi-Wan Kenobi",
    profile: Object.freeze({
      id: "demo-profile-obiwan-kenobi",
      name: "Obi-Wan Kenobi",
      species: "Human",
      className: "Guardian",
      approach: "Soresu Form",
      level: 5,
      proficiency: 3,
      isBuildLocked: true,
      isDemoEphemeral: true,
      portrait: Object.freeze({
        artworkUrl: "assets/artwork/monsters/jedi-knight-peacekeeper.webp",
        alt: "Obi-Wan Kenobi portrait",
        focalX: 50,
        focalY: 12,
        zoom: 1.2
      }),
      classes: Object.freeze([
        Object.freeze({
          name: "Guardian",
          level: 5,
          proficiency: 3,
          archetype: "Soresu Form",
          isStarting: true,
          hitPoints: Object.freeze([6, 6, 6, 6])
        })
      ]),
      background: "Spacer",
      alignment: "Light",
      size: "Medium",
      experiencePoints: 6500,
      hitDie: 10,
      hpDice: 34,
      asiPicksCount: 1,
      // 27-point buy: STR 12 (4), DEX 14 (+2 Human +2 L4 = 18, 7), CON 14 (7),
      // INT 9 (+1 Ace Pilot = 10 effective, 1), WIS 13 (+1 Human = 14, 5), CHA 11 (+1 Human = 12, 3)
      scores: Object.freeze({
        Strength: 12,
        Dexterity: 18,
        Constitution: 14,
        Intelligence: 9,
        Wisdom: 14,
        Charisma: 12
      }),
      savingThrows: Object.freeze(["Constitution", "Charisma"]),
      training: Object.freeze({
        "Acrobatics": 1,
        "Athletics": 1,
        "Insight": 1,
        "Piloting": 2,
        "Perception": 1
      }),
      languages: Object.freeze(["Galactic Basic", "Binary", "Huttese"]),
      toolProficiencies: Object.freeze([
        "Mechanic's kit",
        "Astrotech's implements"
      ]),
      feats: Object.freeze([
        Object.freeze({
          instanceId: "demo-obiwan-feat-1",
          name: "Ace Pilot",
          source: "Spacer",
          abilityChoice: "Intelligence"
        })
      ]),
      classOptions: Object.freeze(["Aura of Presence"]),
      fightingStyles: Object.freeze(["Formfighting Style"]),
      lightsaberForms: Object.freeze([
        "Soresu Form",
        "Shii-Cho Form",
        "Ataru Form",
        "Niman Form"
      ]),
      forcePowers: Object.freeze([
        "Force Leap",
        "Force Push/Pull",
        "Guidance",
        "Mind Trick",
        "Saber Reflect",
        "Saber Ward",
        "Battle Precognition",
        "Burst of Speed",
        "Force Focus",
        "Force Jump",
        "Force Barrier",
        "Force Sight"
      ]),
      equipment: Object.freeze([
        Object.freeze({
          id: "demo-obiwan-saber",
          name: "Lightsaber",
          customName: "Obi-Wan's Lightsaber",
          category: "Weapon",
          equipped: true,
          quantity: 1
        }),
        Object.freeze({
          id: "demo-obiwan-armor",
          name: "Combat suit",
          category: "Armor",
          equipped: true,
          quantity: 1
        })
      ])
    }),
    session: Object.freeze({
      hp: 44,
      approach: "Soresu Form",
      approaches: Object.freeze({ Guardian: "Soresu Form" }),
      isBuildLocked: true,
      isDemoEphemeral: true,
      channelForceChoice: "Lend Aid",
      archetypeFeatureChoices: Object.freeze({
        "Form Basics": Object.freeze(["Soresu"]),
        "Channel the Force": Object.freeze(["Circle of Shelter"])
      }),
      speciesTraitChoices: Object.freeze({
        "Human Versatility (Tool)": Object.freeze(["Astrotech's implements"]),
        "Human Versatility (Weapon)": Object.freeze(["Blaster pistol"]),
        "Human Versatility (Skill)": Object.freeze(["Perception"]),
        "Languages": Object.freeze(["Binary"])
      }),
      backgroundChoices: Object.freeze({
        "tool:0": Object.freeze(["Mechanic's kit"]),
        "lang:0": Object.freeze(["Huttese"])
      }),
      skillSourceChoices: Object.freeze({
        background: Object.freeze(["Insight", "Piloting"]),
        class: Object.freeze(["Acrobatics", "Athletics"])
      })
    })
  })
});

function _demoClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function listGmDemoEncounters() {
  return SW5E_GM_DEMO_ENCOUNTERS.map(d => _demoClone(d));
}

function getGmDemoEncounterDescriptor(demoId = "petranaki-arena") {
  const key = String(demoId || "petranaki-arena").trim().toLowerCase();
  const found = SW5E_GM_DEMO_ENCOUNTERS.find(d => d.id === key) || SW5E_GM_DEMO_ENCOUNTERS[0] || null;
  return found ? _demoClone(found) : null;
}

function _buildDemoInlineHeroCombatant(heroKey, zone, initiative) {
  const spec = _SW5E_GM_DEMO_HERO_SPECS[heroKey];
  if (!spec) return null;
  const rawProfile = _demoClone(spec.profile);
  const seed = _demoClone(spec.session);
  const rawSession = Object.assign({}, seed, {
    feats: (rawProfile.feats || []).map(f => Object.assign({}, f)),
    classOptions: (rawProfile.classOptions || []).slice(),
    fightingStyles: (rawProfile.fightingStyles || []).slice(),
    lightsaberForms: (rawProfile.lightsaberForms || []).slice(),
    maneuvers: (rawProfile.maneuvers || []).slice(),
    forcePowers: (rawProfile.forcePowers || []).slice(),
    techPowers: (rawProfile.techPowers || []).slice(),
    equipped: (rawProfile.equipment || []).map(e => Object.assign({}, e)),
    portrait: Object.assign({
      source: "artwork",
      shape: "circle"
    }, rawProfile.portrait || {})
  });
  const normalized = typeof normalizeLoadedCharacter === "function"
    ? normalizeLoadedCharacter({ profile: rawProfile, session: rawSession })
    : { profile: rawProfile, session: rawSession };
  const profile = normalized.profile || rawProfile;
  const session = normalized.session || rawSession;
  profile.isBuildLocked = true;
  profile.isDemoEphemeral = true;
  session.isBuildLocked = true;
  session.isDemoEphemeral = true;
  return {
    id: spec.id,
    kind: "linked-pc",
    slotId: null,
    detached: true,
    isDemoEphemeral: true,
    name: spec.name,
    side: "party",
    level: profile.level,
    initiative,
    zone,
    staged: false,
    defeated: false,
    detachedActor: { profile, session }
  };
}

function _buildDemoStatblockCombatant(spec) {
  return {
    id: spec.id,
    kind: "statblock",
    statblockId: spec.statblockId,
    isDemoEphemeral: true,
    name: spec.name,
    side: spec.side || "enemy",
    cr: spec.cr,
    xp: spec.xp,
    hp: spec.hp,
    maxHp: spec.hp,
    ac: spec.ac,
    initiative: spec.initiative !== undefined ? spec.initiative : null,
    zone: spec.zone || "",
    waveId: spec.waveId || null,
    squadId: spec.squadId || null,
    squadMemberIndex: spec.squadMemberIndex !== undefined ? spec.squadMemberIndex : null,
    staged: Boolean(spec.staged),
    defeated: false,
    notes: spec.notes || ""
  };
}

function buildGmDemoEncounter(demoId = "petranaki-arena") {
  const key = String(demoId || "petranaki-arena").trim().toLowerCase();
  if (key !== "petranaki-arena" && key !== "") {
    return null;
  }

  const zones = [
    "Execution Pillars",
    "Arena Sand",
    "Chariot Track",
    "VIP Balcony"
  ];

  const waves = [
    {
      id: "demo-wave-geonosians",
      name: "Wave 1: Geonosian Arena Guards",
      zone: "Execution Pillars",
      triggerNote: "Reinforcements descend from the arena archways",
      deployed: false
    },
    {
      id: "demo-wave-b1",
      name: "Wave 2: B1 Battle Droid Advance",
      zone: "Arena Sand",
      triggerNote: "Separatist gate opens releasing B1 infantry",
      deployed: false
    },
    {
      id: "demo-wave-b2",
      name: "Wave 3: Super Battle Droids",
      zone: "Chariot Track",
      triggerNote: "Heavy B2 units march onto the chariot track",
      deployed: false
    },
    {
      id: "demo-wave-droidekas",
      name: "Wave 4: Droideka Roll-In",
      zone: "VIP Balcony",
      triggerNote: "Shielded destroyer droids roll out to flank",
      deployed: false
    }
  ];

  const squads = [
    {
      id: "demo-sq-geonosians",
      name: "Geonosian Picadors",
      side: "enemy",
      zone: "Execution Pillars",
      waveId: "demo-wave-geonosians",
      initiative: null
    },
    {
      id: "demo-sq-b1",
      name: "B1 Security Detachment",
      side: "enemy",
      zone: "Arena Sand",
      waveId: "demo-wave-b1",
      initiative: null
    },
    {
      id: "demo-sq-b2",
      name: "B2 Heavy Phalanx",
      side: "enemy",
      zone: "Chariot Track",
      waveId: "demo-wave-b2",
      initiative: null
    },
    {
      id: "demo-sq-droidekas",
      name: "Droideka Pair",
      side: "enemy",
      zone: "VIP Balcony",
      waveId: "demo-wave-droidekas",
      initiative: null
    }
  ];

  const combatants = [
    // Active Party (3 Level 5 Heroes)
    _buildDemoInlineHeroCombatant("padme", "Execution Pillars", null),
    _buildDemoInlineHeroCombatant("anakin", "Arena Sand", null),
    _buildDemoInlineHeroCombatant("obiwan", "Chariot Track", null),

    // Active Arena Beasts (3 iconic monsters)
    _buildDemoStatblockCombatant({
      id: "demo-beast-nexu",
      statblockId: "forest-nexu-adult",
      name: "Nexu (Execution Beast)",
      side: "enemy",
      cr: "5",
      xp: 1800,
      hp: 58,
      ac: 14,
      zone: "Execution Pillars",
      staged: false,
      notes: "Stalks the top of Padmé's execution pillar."
    }),
    _buildDemoStatblockCombatant({
      id: "demo-beast-reek",
      statblockId: "reek-adult",
      name: "Reek (Charging Beast)",
      side: "enemy",
      cr: "7",
      xp: 2900,
      hp: 114,
      ac: 13,
      zone: "Arena Sand",
      staged: false,
      notes: "Charges across the open arena sand."
    }),
    _buildDemoStatblockCombatant({
      id: "demo-beast-acklay",
      statblockId: "acklay-adult",
      name: "Acklay (Apex Beast)",
      side: "enemy",
      cr: "8",
      xp: 3900,
      hp: 149,
      ac: 14,
      zone: "Chariot Track",
      staged: false,
      notes: "Claws toward Obi-Wan along the chariot track."
    }),

    // Wave 1: Geonosian Arena Guards
    _buildDemoStatblockCombatant({
      id: "demo-w1-geo-1",
      statblockId: "geonosian-warrior",
      name: "Geonosian Warrior 1",
      side: "enemy",
      cr: "1",
      xp: 200,
      hp: 30,
      ac: 15,
      zone: "Execution Pillars",
      waveId: "demo-wave-geonosians",
      squadId: "demo-sq-geonosians",
      squadMemberIndex: 0,
      staged: true
    }),
    _buildDemoStatblockCombatant({
      id: "demo-w1-geo-2",
      statblockId: "geonosian-warrior",
      name: "Geonosian Warrior 2",
      side: "enemy",
      cr: "1",
      xp: 200,
      hp: 30,
      ac: 15,
      zone: "Execution Pillars",
      waveId: "demo-wave-geonosians",
      squadId: "demo-sq-geonosians",
      squadMemberIndex: 1,
      staged: true
    }),
    _buildDemoStatblockCombatant({
      id: "demo-w1-geo-elite",
      statblockId: "geonosian-elite-warrior",
      name: "Geonosian Picador Captain",
      side: "enemy",
      cr: "4",
      xp: 1100,
      hp: 90,
      ac: 16,
      zone: "Execution Pillars",
      waveId: "demo-wave-geonosians",
      squadId: "demo-sq-geonosians",
      squadMemberIndex: 2,
      staged: true
    }),

    // Wave 2: B1 Battle Droid Advance
    _buildDemoStatblockCombatant({
      id: "demo-w2-b1-squad",
      statblockId: "b1-series-squad",
      name: "B1 Battle Droid Squad",
      side: "enemy",
      cr: "4",
      xp: 1100,
      hp: 110,
      ac: 14,
      zone: "Arena Sand",
      waveId: "demo-wave-b1",
      squadId: "demo-sq-b1",
      squadMemberIndex: 0,
      staged: true
    }),
    _buildDemoStatblockCombatant({
      id: "demo-w2-b1-x",
      statblockId: "b1-series-b1-x",
      name: "B1-X Officer",
      side: "enemy",
      cr: "1/2",
      xp: 100,
      hp: 16,
      ac: 15,
      zone: "Arena Sand",
      waveId: "demo-wave-b1",
      squadId: "demo-sq-b1",
      squadMemberIndex: 1,
      staged: true
    }),
    _buildDemoStatblockCombatant({
      id: "demo-w2-b1-a1",
      statblockId: "b1-series-b1-a",
      name: "B1-A Trooper 1",
      side: "enemy",
      cr: "1/8",
      xp: 25,
      hp: 7,
      ac: 14,
      zone: "Arena Sand",
      waveId: "demo-wave-b1",
      squadId: "demo-sq-b1",
      squadMemberIndex: 2,
      staged: true
    }),

    // Wave 3: Super Battle Droids
    _buildDemoStatblockCombatant({
      id: "demo-w3-b2-a1",
      statblockId: "b2-series-b2-a",
      name: "B2-A Super Battle Droid 1",
      side: "enemy",
      cr: "1",
      xp: 200,
      hp: 26,
      ac: 16,
      zone: "Chariot Track",
      waveId: "demo-wave-b2",
      squadId: "demo-sq-b2",
      squadMemberIndex: 0,
      staged: true
    }),
    _buildDemoStatblockCombatant({
      id: "demo-w3-b2-a2",
      statblockId: "b2-series-b2-a",
      name: "B2-A Super Battle Droid 2",
      side: "enemy",
      cr: "1",
      xp: 200,
      hp: 26,
      ac: 16,
      zone: "Chariot Track",
      waveId: "demo-wave-b2",
      squadId: "demo-sq-b2",
      squadMemberIndex: 1,
      staged: true
    }),
    _buildDemoStatblockCombatant({
      id: "demo-w3-b2-ha",
      statblockId: "b2-series-b2-ha",
      name: "B2-HA Heavy Assault Droid",
      side: "enemy",
      cr: "4",
      xp: 1100,
      hp: 84,
      ac: 17,
      zone: "Chariot Track",
      waveId: "demo-wave-b2",
      squadId: "demo-sq-b2",
      squadMemberIndex: 2,
      staged: true
    }),

    // Wave 4: Droideka Roll-In
    _buildDemoStatblockCombatant({
      id: "demo-w4-droideka-1",
      statblockId: "destroyer-droid",
      name: "Destroyer Droid 1",
      side: "enemy",
      cr: "7",
      xp: 2900,
      hp: 142,
      ac: 17,
      zone: "VIP Balcony",
      waveId: "demo-wave-droidekas",
      squadId: "demo-sq-droidekas",
      squadMemberIndex: 0,
      staged: true
    }),
    _buildDemoStatblockCombatant({
      id: "demo-w4-droideka-2",
      statblockId: "destroyer-droid",
      name: "Destroyer Droid 2",
      side: "enemy",
      cr: "7",
      xp: 2900,
      hp: 142,
      ac: 17,
      zone: "VIP Balcony",
      waveId: "demo-wave-droidekas",
      squadId: "demo-sq-droidekas",
      squadMemberIndex: 1,
      staged: true
    })
  ];

  const nowIso = new Date().toISOString();
  return {
    id: "demo-enc-petranaki-arena",
    demoId: "petranaki-arena",
    isDemoEphemeral: true,
    name: "Petranaki Arena",
    createdAt: nowIso,
    updatedAt: nowIso,
    round: 0,
    started: false,
    activeTurnKey: null,
    inspectingCombatantId: null,
    zones,
    squads,
    waves,
    combatants,
    combatLog: [],
    notes: "Ephemeral Geonosis Execution Arena demo. Changes are kept in memory only and never saved."
  };
}
