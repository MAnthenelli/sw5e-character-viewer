/* Pass 8S.1–8S.3: Canonical Level 5 SW5e Landing Showcase Characters — Heroes Batches 1–3
 * (Han Solo, Chewbacca, Luke Skywalker, Leia Organa, Yoda, R2-D2, Rey, Finn,
 *  Chirrut Imwe, Poe Dameron w/ BB-8) + 6 Iconic Movie Villain Statblock Descriptors
 * Genuine, rules-valid Level 5 SW5e builds validated by auditCharacterCompleteness()
 * with bundled offline portraits, SVG fallbacks, and curated theme/faction pairings.
 * Lazy-loaded on demand (never in index.html, precached in sw.js) and kept strictly
 * ephemeral in memory with zero localStorage side effects.
 */

const SW5E_SHOWCASE_CHARACTER_SPECS = Object.freeze({
  han: Object.freeze({
    id: "han",
    tabId: "emptyPreviewTabHan",
    name: "Han Solo",
    portraitUrl: "assets/artwork/monsters/legendary-corellian-smuggler.webp",
    portraitAlt: "Han Solo portrait",
    portraitFocalX: 45,
    portraitFocalY: 6,
    portraitZoom: 1,
    portraitCardFit: "contain-cutout",
    fallbackSvg: "assets/classes/operative.svg",
    themePairing: Object.freeze({
      theme: "holopad",
      faction: "rebel-alliance",
      classPreset: "operative",
      uiDecorators: Object.freeze({
        headerAccents: Object.freeze(["holo-rule"]),
        panelFlairs: Object.freeze(["datapad-bezel"]),
        portraitFrames: Object.freeze(["holo-ring"])
      })
    }),
    profile: Object.freeze({
      id: "showcase-han-solo",
      name: "Han Solo",
      species: "Human",
      className: "Operative",
      approach: "Maverick Practice",
      level: 5,
      proficiency: 3,
      classes: Object.freeze([
        Object.freeze({
          name: "Operative",
          level: 5,
          proficiency: 3,
          archetype: "Maverick Practice",
          isStarting: true,
          hitPoints: Object.freeze([5, 5, 5, 5])
        })
      ]),
      background: "Smuggler",
      alignment: "Balanced",
      size: "Medium",
      experiencePoints: 6500,
      hitDie: 8,
      hpDice: 28,
      asiPicksCount: 0,
      // L4 Quick-Fingered (+1 DEX -> 18 eff), Smuggler Silver-Tongued (+1 CHA -> 16 eff)
      scores: Object.freeze({
        Strength: 8,
        Dexterity: 17,
        Constitution: 13,
        Intelligence: 13,
        Wisdom: 10,
        Charisma: 15
      }),
      savingThrows: Object.freeze(["Dexterity", "Intelligence"]),
      training: Object.freeze({
        "Deception": 2,
        "Piloting": 2,
        "Sleight of Hand": 1,
        "Stealth": 1,
        "Persuasion": 1,
        "Perception": 1,
        "Insight": 1
      }),
      languages: Object.freeze(["Galactic Basic", "Shyriiwook"]),
      toolProficiencies: Object.freeze([
        "Security kit",
        "Sabacc deck",
        "Mechanic's kit",
        "Astrotech's implements"
      ]),
      feats: Object.freeze([
        Object.freeze({
          instanceId: "showcase-han-feat-bg",
          name: "Silver-Tongued",
          source: "Smuggler",
          abilityChoice: "Charisma"
        }),
        Object.freeze({
          instanceId: "showcase-han-feat-l4",
          name: "Quick-Fingered",
          source: "Operative (Level 4)",
          abilityChoice: "Dexterity"
        })
      ]),
      classOptions: Object.freeze(["Freedom's Exploit", "Guerrilla's Exploit"]),
      maneuvers: Object.freeze([
        "Feinting Attack",
        "Precision Attack",
        "Evasive Footwork",
        "Trip Attack"
      ]),
      equipment: Object.freeze([
        Object.freeze({
          id: "showcase-han-dl44",
          name: "Heavy pistol",
          customName: "DL-44 Heavy Blaster Pistol",
          category: "Weapon",
          equipped: true,
          quantity: 1
        }),
        Object.freeze({
          id: "showcase-han-dagger",
          name: "Vibrodagger",
          category: "Weapon",
          equipped: true,
          quantity: 1
        }),
        Object.freeze({
          id: "showcase-han-armor",
          name: "Combat suit",
          category: "Armor",
          equipped: true,
          quantity: 1
        }),
        Object.freeze({
          id: "showcase-han-fusion-cutter",
          name: "Fusion cutter",
          category: "Utility",
          equipped: false,
          quantity: 1
        }),
        Object.freeze({
          id: "showcase-han-comlink",
          name: "Comlink",
          category: "Adventuring Gear",
          equipped: false,
          quantity: 1
        }),
        Object.freeze({
          id: "showcase-han-kit",
          name: "Security kit",
          category: "Tool",
          equipped: false,
          quantity: 1
        })
      ]),
      credits: 150
    }),
    sessionSeed: Object.freeze({
      hp: 33,
      credits: 150,
      approach: "Maverick Practice",
      approaches: Object.freeze({ Operative: "Maverick Practice" }),
      speciesTraitChoices: Object.freeze({
        "Human Versatility (Tool)": Object.freeze(["Astrotech's implements"]),
        "Human Versatility (Weapon)": Object.freeze(["Heavy pistol"]),
        "Human Versatility (Skill)": Object.freeze(["Insight"]),
        "Languages": Object.freeze(["Shyriiwook"])
      }),
      startingClassToolChoice: "Mechanic's kit",
      backgroundChoices: Object.freeze({
        "tool:gaming": Object.freeze(["Sabacc deck"]),
        "tool:kit": Object.freeze(["Security kit"])
      }),
      skillSourceChoices: Object.freeze({
        background: Object.freeze(["Deception", "Piloting"]),
        class: Object.freeze(["Sleight of Hand", "Stealth", "Persuasion", "Perception"])
      })
    })
  }),

  chewie: Object.freeze({
    id: "chewie",
    tabId: "emptyPreviewTabChewie",
    name: "Chewbacca",
    portraitUrl: "assets/artwork/monsters/legendary-wookiee-smuggler.webp",
    portraitAlt: "Chewbacca portrait",
    portraitFocalX: 50,
    portraitFocalY: 4,
    portraitZoom: 1,
    portraitCardFit: "contain-cutout",
    fallbackSvg: "assets/classes/berserker.svg",
    themePairing: Object.freeze({
      theme: "ship-hud",
      faction: "rebel-alliance",
      classPreset: "berserker",
      uiDecorators: Object.freeze({
        headerAccents: Object.freeze(["telemetry-bar"]),
        panelFlairs: Object.freeze(["corner-notches"]),
        portraitFrames: Object.freeze(["targeting-brackets"])
      })
    }),
    profile: Object.freeze({
      id: "showcase-chewbacca",
      name: "Chewbacca",
      species: "Wookiee",
      className: "Berserker",
      approach: "Ballistic Approach",
      level: 5,
      proficiency: 3,
      classes: Object.freeze([
        Object.freeze({
          name: "Berserker",
          level: 5,
          proficiency: 3,
          archetype: "Ballistic Approach",
          isStarting: true,
          hitPoints: Object.freeze([7, 7, 7, 7])
        })
      ]),
      background: "Spacer",
      alignment: "Light",
      size: "Medium",
      experiencePoints: 6500,
      hitDie: 12,
      hpDice: 40,
      asiPicksCount: 0,
      // L4 Durable (+1 CON -> 16, +2 HP/lvl). Effective: 17/14/16/11/10/8
      scores: Object.freeze({
        Strength: 17,
        Dexterity: 14,
        Constitution: 15,
        Intelligence: 10,
        Wisdom: 10,
        Charisma: 8
      }),
      savingThrows: Object.freeze(["Strength", "Constitution"]),
      training: Object.freeze({
        "Athletics": 1,
        "Perception": 1,
        "Intimidation": 1,
        "Piloting": 1,
        "Technology": 2
      }),
      languages: Object.freeze([
        "Shyriiwook",
        "Galactic Basic",
        "Binary"
      ]),
      toolProficiencies: Object.freeze(["Mechanic's kit"]),
      feats: Object.freeze([
        Object.freeze({
          instanceId: "showcase-chewie-feat-1",
          name: "Techie",
          source: "Spacer",
          abilityChoice: "Intelligence"
        }),
        Object.freeze({
          instanceId: "showcase-chewie-feat-l4",
          name: "Durable",
          source: "Berserker (Level 4)"
        })
      ]),
      classOptions: Object.freeze([
        "Predator's Instinct",
        "Katarn's Instinct"
      ]),
      forcePowers: Object.freeze([]),
      equipment: Object.freeze([
        Object.freeze({
          id: "showcase-chewie-bowcaster",
          name: "Bowcaster",
          category: "Weapon",
          quantity: 1,
          equipped: true
        }),
        Object.freeze({
          id: "showcase-chewie-blade",
          name: "Vibroblade",
          category: "Weapon",
          quantity: 1,
          equipped: false
        }),
        Object.freeze({
          id: "showcase-chewie-bandolier",
          name: "Bandolier",
          category: "Adventuring Gear",
          quantity: 1,
          equipped: true
        }),
        Object.freeze({
          id: "showcase-chewie-tinker",
          name: "Tinker's implements",
          category: "Tool",
          quantity: 1,
          equipped: false
        }),
        Object.freeze({
          id: "showcase-chewie-comlink",
          name: "Comlink",
          category: "Adventuring Gear",
          quantity: 1,
          equipped: false
        })
      ]),
      credits: 100
    }),
    sessionSeed: Object.freeze({
      hp: 65,
      credits: 100,
      approach: "Ballistic Approach",
      approaches: Object.freeze({ Berserker: "Ballistic Approach" }),
      backgroundChoices: Object.freeze({
        "tool:0": Object.freeze(["Mechanic's kit"]),
        "lang:0": Object.freeze(["Binary"])
      }),
      skillSourceChoices: Object.freeze({
        background: Object.freeze(["Piloting", "Technology"]),
        class: Object.freeze(["Athletics", "Perception"])
      })
    })
  }),

  luke: Object.freeze({
    id: "luke",
    tabId: "emptyPreviewTabLuke",
    name: "Luke Skywalker",
    portraitUrl: "assets/artwork/monsters/jedi-redeemer.webp",
    portraitAlt: "Luke Skywalker portrait",
    portraitFocalX: 56,
    portraitFocalY: 4,
    portraitZoom: 1,
    portraitCardFit: "contain-cutout",
    fallbackSvg: "assets/classes/guardian.svg",
    themePairing: Object.freeze({
      theme: "starfield",
      faction: "jedi-order",
      classPreset: "guardian",
      uiDecorators: Object.freeze({
        headerAccents: Object.freeze(["class-emblem"]),
        panelFlairs: Object.freeze(["holo-trim"]),
        portraitFrames: Object.freeze(["gilded-crest"])
      })
    }),
    profile: Object.freeze({
      id: "showcase-luke-skywalker",
      name: "Luke Skywalker",
      species: "Human",
      className: "Guardian",
      approach: "Shien/Djem So Form",
      level: 5,
      proficiency: 3,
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
          instanceId: "showcase-luke-feat-1",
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
        "Soresu Form",
        "Ataru Form"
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
          id: "showcase-luke-saber",
          name: "Lightsaber",
          category: "Weapon",
          equipped: true,
          quantity: 1
        }),
        Object.freeze({
          id: "showcase-luke-blaster",
          name: "Blaster pistol",
          category: "Weapon",
          equipped: true,
          quantity: 1
        }),
        Object.freeze({
          id: "showcase-luke-armor",
          name: "Combat suit",
          category: "Armor",
          equipped: true,
          quantity: 1
        })
      ])
    }),
    sessionSeed: Object.freeze({
      hp: 44,
      approach: "Shien/Djem So Form",
      approaches: Object.freeze({ Guardian: "Shien/Djem So Form" }),
      channelForceChoice: "Lend Aid",
      archetypeFeatureChoices: Object.freeze({
        "Form Basics": Object.freeze(["Shien"]),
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

  leia: Object.freeze({
    id: "leia",
    tabId: "emptyPreviewTabLeia",
    name: "Leia Organa",
    portraitUrl: "assets/artwork/monsters/galactic-senator.webp",
    portraitAlt: "Leia Organa portrait",
    portraitFocalX: 18,
    portraitFocalY: 12,
    portraitZoom: 2.1,
    portraitCardFit: "cover-crop",
    fallbackSvg: "assets/classes/scholar.svg",
    themePairing: Object.freeze({
      theme: "holopad",
      faction: "galactic-senate",
      classPreset: "scholar",
      uiDecorators: Object.freeze({
        headerAccents: Object.freeze(["class-emblem"]),
        panelFlairs: Object.freeze(["holo-trim"]),
        portraitFrames: Object.freeze(["gilded-crest"])
      })
    }),
    profile: Object.freeze({
      id: "showcase-leia-organa",
      name: "Leia Organa",
      species: "Human",
      className: "Scholar",
      approach: "Politician Pursuit",
      level: 5,
      proficiency: 3,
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
        "Mon Cal",
        "Shyriiwook"
      ]),
      toolProficiencies: Object.freeze([
        "Sabacc deck",
        "Slicer's kit",
        "Disguise kit"
      ]),
      feats: Object.freeze([
        Object.freeze({
          instanceId: "showcase-leia-feat-1",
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
          id: "showcase-leia-blaster",
          name: "Blaster pistol",
          customName: "Defender Sporting Blaster",
          category: "Weapon",
          equipped: true,
          quantity: 1
        }),
        Object.freeze({
          id: "showcase-leia-armor",
          name: "Combat suit",
          category: "Armor",
          equipped: true,
          quantity: 1
        })
      ])
    }),
    sessionSeed: Object.freeze({
      hp: 33,
      approach: "Politician Pursuit",
      approaches: Object.freeze({ Scholar: "Politician Pursuit" }),
      archetypeFeatureChoices: Object.freeze({
        "Silver Tongue (Languages)": Object.freeze(["Mon Cal", "Shyriiwook"]),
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
  yoda: Object.freeze({
    id: "yoda",
    tabId: "emptyPreviewTabYoda",
    name: "Yoda",
    portraitUrl: "assets/artwork/monsters/jedi-grand-master.webp",
    portraitAlt: "Yoda portrait",
    portraitFocalX: 46,
    portraitFocalY: 6,
    portraitZoom: 1,
    portraitCardFit: "contain-cutout",
    fallbackSvg: "assets/classes/consular.svg",
    themePairing: Object.freeze({
      theme: "starfield",
      faction: "jedi-order",
      classPreset: "consular",
      uiDecorators: Object.freeze({
        headerAccents: Object.freeze(["class-emblem"]),
        panelFlairs: Object.freeze(["holo-trim"]),
        portraitFrames: Object.freeze(["gilded-crest"])
      })
    }),
    profile: Object.freeze({
      id: "showcase-yoda",
      name: "Yoda",
      species: "Lannik",
      className: "Consular",
      approach: "Way of the Sage",
      level: 5,
      proficiency: 3,
      classes: Object.freeze([
        Object.freeze({
          name: "Consular",
          level: 5,
          proficiency: 3,
          archetype: "Way of the Sage",
          isStarting: true,
          hitPoints: Object.freeze([4, 4, 4, 4])
        })
      ]),
      background: "Jedi",
      alignment: "Light",
      size: "Small",
      experiencePoints: 6500,
      hitDie: 6,
      hpDice: 22,
      asiPicksCount: 1,
      // 27-point buy: STR 8 (0), DEX 14 (7), CON 12 (4), INT 12 (+1 Lannik = 13, 4),
      // WIS 13 (+2 Lannik +2 L4 = 17, +1 Empathic = 18 effective, 5), CHA 14 (7)
      scores: Object.freeze({
        Strength: 8,
        Dexterity: 14,
        Constitution: 12,
        Intelligence: 13,
        Wisdom: 17,
        Charisma: 14
      }),
      savingThrows: Object.freeze(["Wisdom", "Charisma"]),
      training: Object.freeze({
        "Lore": 1,
        "Insight": 1,
        "Persuasion": 1,
        "Medicine": 1,
        "Investigation": 1
      }),
      languages: Object.freeze(["Galactic Basic", "Lannik", "Shyriiwook"]),
      toolProficiencies: Object.freeze(["Artificer's implements"]),
      feats: Object.freeze([
        Object.freeze({
          instanceId: "showcase-yoda-feat-1",
          name: "Empathic",
          source: "Jedi",
          abilityChoice: "Wisdom"
        })
      ]),
      classOptions: Object.freeze(["Quickened Power", "Twinned Power"]),
      forcePowers: Object.freeze([
        "Force Leap",
        "Force Push/Pull",
        "Guidance",
        "Force Whisper",
        "Force Disarm",
        "Battle Precognition",
        "Force Focus",
        "Heal",
        "Valor",
        "Saber Reflect",
        "Force Barrier",
        "Force Sight",
        "Calm Emotions",
        "Battle Meditation",
        "Beacon of Hope",
        "Force Repulse",
        "Force Suppression",
        "Force Jump",
        "Mind Trick"
      ]),
      equipment: Object.freeze([
        Object.freeze({
          id: "showcase-yoda-shoto",
          name: "Lightdagger",
          customName: "Shotosaber",
          category: "Weapon",
          equipped: true,
          quantity: 1
        })
      ])
    }),
    sessionSeed: Object.freeze({
      hp: 27,
      approach: "Way of the Sage",
      approaches: Object.freeze({ Consular: "Way of the Sage" }),
      forceAffinity: "Ashla",
      backgroundChoices: Object.freeze({
        "lang:0": Object.freeze(["Shyriiwook"])
      }),
      skillSourceChoices: Object.freeze({
        background: Object.freeze(["Insight", "Persuasion"]),
        class: Object.freeze(["Medicine", "Investigation"])
      })
    })
  }),

  r2d2: Object.freeze({
    id: "r2d2",
    tabId: "emptyPreviewTabR2d2",
    name: "R2-D2",
    portraitUrl: "assets/artwork/monsters/r2-series-astromech-droid.webp",
    portraitAlt: "R2-D2 portrait",
    portraitFocalX: 50,
    portraitFocalY: 12,
    portraitZoom: 1,
    portraitCardFit: "contain-mat",
    fallbackSvg: "assets/classes/engineer.svg",
    themePairing: Object.freeze({
      theme: "holopad",
      faction: "galactic-republic",
      classPreset: "engineer",
      uiDecorators: Object.freeze({
        headerAccents: Object.freeze(["holo-rule"]),
        panelFlairs: Object.freeze(["datapad-bezel"]),
        portraitFrames: Object.freeze(["targeting-brackets"])
      })
    }),
    profile: Object.freeze({
      id: "showcase-r2-d2",
      name: "R2-D2",
      species: "Droid, Class II",
      className: "Engineer",
      approach: "Astrotech Engineering",
      level: 5,
      proficiency: 3,
      classes: Object.freeze([
        Object.freeze({
          name: "Engineer",
          level: 5,
          proficiency: 3,
          archetype: "Astrotech Engineering",
          isStarting: true,
          hitPoints: Object.freeze([5, 5, 5, 5])
        })
      ]),
      background: "Independent Droid",
      alignment: "Light",
      size: "Small",
      experiencePoints: 6500,
      hitDie: 8,
      hpDice: 28,
      asiPicksCount: 1,
      // 27-point buy: STR 8 (0), DEX 13 (+1 Droid = 14, 5), CON 14 (7),
      // INT 14 (+2 Droid +1 L4 = 17, +1 Techie = 18 effective, 7), WIS 12 (+1 L4 = 13, 4), CHA 12 (4)
      scores: Object.freeze({
        Strength: 8,
        Dexterity: 14,
        Constitution: 14,
        Intelligence: 17,
        Wisdom: 13,
        Charisma: 12
      }),
      savingThrows: Object.freeze(["Constitution", "Intelligence"]),
      training: Object.freeze({
        "Technology": 2,
        "Piloting": 2,
        "Investigation": 1,
        "Lore": 1,
        "Persuasion": 1,
        "Perception": 1,
        "Stealth": 1
      }),
      languages: Object.freeze(["Binary", "Galactic Basic", "Huttese"]),
      toolProficiencies: Object.freeze([
        "Astrotech's implements",
        "Tinker's implements",
        "Mechanic's kit",
        "Slicer's kit"
      ]),
      feats: Object.freeze([
        Object.freeze({
          instanceId: "showcase-r2d2-feat-1",
          name: "Techie",
          source: "Independent Droid",
          abilityChoice: "Intelligence"
        })
      ]),
      classOptions: Object.freeze([]),
      techPowers: Object.freeze([
        "Electroshock",
        "Ion Blast",
        "Mending",
        "Short Circuit",
        "Alarm",
        "Analyze",
        "Hologram",
        "Repair Droid",
        "Enhance Droid",
        "Frequency Scan",
        "Greater Hologram",
        "Tech Override",
        "Smoke Cloud"
      ]),
      equipment: Object.freeze([
        Object.freeze({
          id: "showcase-r2d2-wristpad",
          name: "Wristpad",
          category: "Adventuring Gear",
          equipped: true,
          quantity: 1
        }),
        Object.freeze({
          id: "showcase-r2d2-astrotech",
          name: "Astrotech's implements",
          category: "Tool",
          equipped: false,
          quantity: 1
        })
      ])
    }),
    sessionSeed: Object.freeze({
      hp: 38,
      approach: "Astrotech Engineering",
      approaches: Object.freeze({ Engineer: "Astrotech Engineering" }),
      startingClassToolChoice: "Slicer's kit",
      speciesTraitChoices: Object.freeze({
        "Integrated Engineering": Object.freeze(["Mechanic's kit"]),
        "Skill Protocol": Object.freeze(["Perception", "Stealth"]),
        "Languages": Object.freeze(["Binary"])
      }),
      backgroundChoices: Object.freeze({
        "lang:0": Object.freeze(["Huttese"])
      }),
      skillSourceChoices: Object.freeze({
        background: Object.freeze(["Technology", "Persuasion"]),
        class: Object.freeze(["Piloting", "Investigation", "Lore"])
      })
    })
  }),

  rey: Object.freeze({
    id: "rey",
    tabId: "emptyPreviewTabRey",
    name: "Rey",
    portraitUrl: "assets/artwork/showcase/rey.webp",
    portraitAlt: "Rey portrait",
    portraitFocalX: 36,
    portraitFocalY: 22,
    portraitZoom: 1,
    portraitCardFit: "cover-hd",
    fallbackSvg: "assets/classes/sentinel.svg",
    themePairing: Object.freeze({
      theme: "starfield",
      faction: "resistance",
      classPreset: "sentinel",
      uiDecorators: Object.freeze({
        headerAccents: Object.freeze(["holo-rule"]),
        panelFlairs: Object.freeze(["datapad-bezel"]),
        portraitFrames: Object.freeze(["holo-ring"])
      })
    }),
    profile: Object.freeze({
      id: "showcase-rey",
      name: "Rey",
      species: "Human",
      className: "Sentinel",
      approach: "Path of Focus",
      level: 5,
      proficiency: 3,
      classes: Object.freeze([
        Object.freeze({
          name: "Sentinel",
          level: 5,
          proficiency: 3,
          archetype: "Path of Focus",
          isStarting: true,
          hitPoints: Object.freeze([5, 5, 5, 5])
        })
      ]),
      background: "Scavenger",
      alignment: "Light",
      size: "Medium",
      experiencePoints: 6500,
      hitDie: 8,
      hpDice: 28,
      asiPicksCount: 1,
      // 27-point buy: STR 10 (2), DEX 14 (+2 Human +2 L4 = 18, 7), CON 13 (+1 Human = 14, 5),
      // INT 12 (+1 Techie = 13 effective, 4), WIS 13 (+1 Human = 14, 5), CHA 12 (4)
      scores: Object.freeze({
        Strength: 10,
        Dexterity: 18,
        Constitution: 14,
        Intelligence: 12,
        Wisdom: 14,
        Charisma: 12
      }),
      savingThrows: Object.freeze(["Dexterity", "Charisma"]),
      training: Object.freeze({
        "Acrobatics": 1,
        "Insight": 1,
        "Perception": 1,
        "Piloting": 1,
        "Survival": 1,
        "Technology": 1,
        "Stealth": 1
      }),
      languages: Object.freeze(["Galactic Basic", "Binary", "Huttese"]),
      toolProficiencies: Object.freeze([
        "Scavenging kit",
        "Astrotech's implements",
        "Security kit"
      ]),
      feats: Object.freeze([
        Object.freeze({
          instanceId: "showcase-rey-feat-1",
          name: "Techie",
          source: "Scavenger",
          abilityChoice: "Intelligence"
        })
      ]),
      classOptions: Object.freeze(["Ideal of the Agile", "Ideal of the Tranquil"]),
      forcePowers: Object.freeze([
        "Force Leap",
        "Force Push/Pull",
        "Guidance",
        "Force Disarm",
        "Mind Trick",
        "Agile Defense",
        "Battle Precognition",
        "Burst of Speed",
        "Force Focus",
        "Force Jump",
        "Saber Reflect",
        "Force Barrier",
        "Force Enlightenment",
        "Force Sight",
        "Force Camouflage"
      ]),
      equipment: Object.freeze([
        Object.freeze({
          id: "showcase-rey-saber",
          name: "Lightsaber",
          category: "Weapon",
          equipped: true,
          quantity: 1
        }),
        Object.freeze({
          id: "showcase-rey-staff",
          name: "Techstaff",
          customName: "Scavenger Quarterstaff",
          category: "Weapon",
          equipped: false,
          quantity: 1
        }),
        Object.freeze({
          id: "showcase-rey-armor",
          name: "Combat suit",
          category: "Armor",
          equipped: true,
          quantity: 1
        })
      ])
    }),
    sessionSeed: Object.freeze({
      hp: 38,
      approach: "Path of Focus",
      approaches: Object.freeze({ Sentinel: "Path of Focus" }),
      startingClassToolChoice: "Security kit",
      speciesTraitChoices: Object.freeze({
        "Human Versatility (Tool)": Object.freeze(["Astrotech's implements"]),
        "Human Versatility (Weapon)": Object.freeze(["Techstaff"]),
        "Human Versatility (Skill)": Object.freeze(["Stealth"]),
        "Languages": Object.freeze(["Binary"])
      }),
      backgroundChoices: Object.freeze({
        "tool:0": Object.freeze(["Scavenging kit"]),
        "lang:0": Object.freeze(["Huttese"])
      }),
      skillSourceChoices: Object.freeze({
        background: Object.freeze(["Survival", "Technology"]),
        class: Object.freeze(["Acrobatics", "Perception", "Piloting"])
      })
    })
  }),

  finn: Object.freeze({
    id: "finn",
    tabId: "emptyPreviewTabFinn",
    name: "Finn",
    portraitUrl: "assets/artwork/showcase/finn.webp",
    portraitAlt: "Finn portrait",
    portraitFocalX: 66,
    portraitFocalY: 24,
    portraitZoom: 1,
    portraitCardFit: "cover-hd",
    fallbackSvg: "assets/classes/fighter.svg",
    themePairing: Object.freeze({
      theme: "ship-hud",
      faction: "resistance",
      classPreset: "fighter",
      uiDecorators: Object.freeze({
        headerAccents: Object.freeze(["telemetry-bar"]),
        panelFlairs: Object.freeze(["corner-notches"]),
        portraitFrames: Object.freeze(["targeting-brackets"])
      })
    }),
    profile: Object.freeze({
      id: "showcase-finn",
      name: "Finn",
      species: "Human",
      className: "Fighter",
      approach: "Tactical Specialist",
      level: 5,
      proficiency: 3,
      classes: Object.freeze([
        Object.freeze({
          name: "Fighter",
          level: 5,
          proficiency: 3,
          archetype: "Tactical Specialist",
          isStarting: true,
          hitPoints: Object.freeze([6, 6, 6, 6])
        })
      ]),
      background: "Soldier",
      alignment: "Light",
      size: "Medium",
      experiencePoints: 6500,
      hitDie: 10,
      hpDice: 34,
      asiPicksCount: 1,
      // 27-point buy: STR 14 (7), DEX 14 (+2 Human +2 L4 = 18, 7), CON 14 (+1 Human = 15, +1 Weapon Expert = 16 effective, 7),
      // INT 10 (2), WIS 12 (4), CHA 8 (+1 Human = 9, 0)
      scores: Object.freeze({
        Strength: 14,
        Dexterity: 18,
        Constitution: 15,
        Intelligence: 10,
        Wisdom: 12,
        Charisma: 9
      }),
      savingThrows: Object.freeze(["Strength", "Constitution"]),
      training: Object.freeze({
        "Athletics": 1,
        "Intimidation": 1,
        "Acrobatics": 1,
        "Perception": 1,
        "Insight": 1
      }),
      languages: Object.freeze(["Galactic Basic", "Huttese", "Shyriiwook"]),
      toolProficiencies: Object.freeze([
        "Sabacc deck",
        "Mechanic's kit",
        "Armstech's implements"
      ]),
      feats: Object.freeze([
        Object.freeze({
          instanceId: "showcase-finn-feat-1",
          name: "Weapon Expert",
          source: "Soldier",
          abilityChoice: "Constitution"
        })
      ]),
      classOptions: Object.freeze(["Cunning Strategist"]),
      fightingStyles: Object.freeze(["Onslaught Style"]),
      maneuvers: Object.freeze([
        "Precision Attack",
        "Trip Attack",
        "Rally",
        "Commander's Strike",
        "Riposte",
        "Assess the Situation"
      ]),
      equipment: Object.freeze([
        Object.freeze({
          id: "showcase-finn-rifle",
          name: "Blaster rifle",
          category: "Weapon",
          equipped: true,
          quantity: 1
        }),
        Object.freeze({
          id: "showcase-finn-blade",
          name: "Vibrosword",
          category: "Weapon",
          equipped: false,
          quantity: 1
        }),
        Object.freeze({
          id: "showcase-finn-armor",
          name: "Combat suit",
          category: "Armor",
          equipped: true,
          quantity: 1
        })
      ])
    }),
    sessionSeed: Object.freeze({
      hp: 49,
      approach: "Tactical Specialist",
      approaches: Object.freeze({ Fighter: "Tactical Specialist" }),
      archetypeFeatureChoices: Object.freeze({
        "Bonus Proficiencies": Object.freeze(["Armstech's implements"]),
        "Maneuver Versatility": Object.freeze(["Precision Attack", "Trip Attack", "Rally"])
      }),
      classOptionChoices: Object.freeze({
        "Cunning Strategist": Object.freeze(["Dash", "Disengage"])
      }),
      speciesTraitChoices: Object.freeze({
        "Human Versatility (Tool)": Object.freeze(["Mechanic's kit"]),
        "Human Versatility (Weapon)": Object.freeze(["Blaster rifle"]),
        "Human Versatility (Skill)": Object.freeze(["Insight"]),
        "Languages": Object.freeze(["Shyriiwook"])
      }),
      backgroundChoices: Object.freeze({
        "tool:0": Object.freeze(["Sabacc deck"]),
        "lang:0": Object.freeze(["Huttese"])
      }),
      skillSourceChoices: Object.freeze({
        background: Object.freeze(["Athletics", "Intimidation"]),
        class: Object.freeze(["Acrobatics", "Perception"])
      })
    })
  }),

  chirrut: Object.freeze({
    id: "chirrut",
    tabId: "emptyPreviewTabChirrut",
    name: "Chirrut Imwe",
    portraitUrl: "assets/artwork/showcase/chirrut-imwe.webp",
    portraitAlt: "Chirrut Imwe portrait",
    portraitFocalX: 38,
    portraitFocalY: 22,
    portraitZoom: 1,
    portraitCardFit: "cover-hd",
    fallbackSvg: "assets/classes/monk.svg",
    themePairing: Object.freeze({
      theme: "holopad",
      faction: "rebel-alliance",
      classPreset: "monk",
      uiDecorators: Object.freeze({
        headerAccents: Object.freeze(["class-emblem"]),
        panelFlairs: Object.freeze(["holo-trim"]),
        portraitFrames: Object.freeze(["holo-ring"])
      })
    }),
    profile: Object.freeze({
      id: "showcase-chirrut-imwe",
      name: "Chirrut Imwe",
      species: "Human",
      className: "Monk",
      approach: "Whills Order",
      level: 5,
      proficiency: 3,
      classes: Object.freeze([
        Object.freeze({
          name: "Monk",
          level: 5,
          proficiency: 3,
          archetype: "Whills Order",
          isStarting: true,
          hitPoints: Object.freeze([5, 5, 5, 5])
        })
      ]),
      background: "Nomad",
      alignment: "Light",
      size: "Medium",
      experiencePoints: 6500,
      hitDie: 8,
      hpDice: 28,
      asiPicksCount: 1,
      // 27-point buy: STR 10 (2), DEX 14 (+2 Human +2 L4 = 18, 7), CON 13 (+1 Human = 14, 5),
      // INT 10 (2), WIS 14 (+1 Human = 15, +1 Observant = 16 effective, 7), CHA 12 (4)
      scores: Object.freeze({
        Strength: 10,
        Dexterity: 18,
        Constitution: 14,
        Intelligence: 10,
        Wisdom: 15,
        Charisma: 12
      }),
      savingThrows: Object.freeze(["Strength", "Dexterity"]),
      training: Object.freeze({
        "Medicine": 1,
        "Survival": 1,
        "Acrobatics": 1,
        "Insight": 1,
        "Perception": 1
      }),
      languages: Object.freeze(["Galactic Basic", "Huttese", "Shyriiwook"]),
      toolProficiencies: Object.freeze(["Kloo horn", "Mechanic's kit"]),
      feats: Object.freeze([
        Object.freeze({
          instanceId: "showcase-chirrut-feat-1",
          name: "Observant",
          source: "Nomad",
          abilityChoice: "Wisdom"
        })
      ]),
      classOptions: Object.freeze(["Vow of Deflection", "Vow of Intuition"]),
      equipment: Object.freeze([
        Object.freeze({
          id: "showcase-chirrut-staff",
          name: "Vibrostaff",
          customName: "Quarterstaff",
          category: "Weapon",
          equipped: true,
          quantity: 1
        }),
        Object.freeze({
          id: "showcase-chirrut-lightbow",
          name: "Lightbow",
          category: "Weapon",
          equipped: false,
          quantity: 1
        })
      ])
    }),
    sessionSeed: Object.freeze({
      hp: 38,
      approach: "Whills Order",
      approaches: Object.freeze({ Monk: "Whills Order" }),
      speciesTraitChoices: Object.freeze({
        "Human Versatility (Tool)": Object.freeze(["Mechanic's kit"]),
        "Human Versatility (Weapon)": Object.freeze(["Vibrostaff"]),
        "Human Versatility (Skill)": Object.freeze(["Perception"]),
        "Languages": Object.freeze(["Huttese"])
      }),
      backgroundChoices: Object.freeze({
        "tool:0": Object.freeze(["Kloo horn"]),
        "lang:0": Object.freeze(["Shyriiwook"])
      }),
      skillSourceChoices: Object.freeze({
        background: Object.freeze(["Medicine", "Survival"]),
        class: Object.freeze(["Acrobatics", "Insight"])
      })
    })
  }),

  poe: Object.freeze({
    id: "poe",
    tabId: "emptyPreviewTabPoe",
    name: "Poe Dameron w/ BB-8",
    portraitUrl: "assets/artwork/showcase/poe-dameron.webp",
    portraitAlt: "Poe Dameron portrait",
    portraitFocalX: 44,
    portraitFocalY: 38,
    portraitZoom: 1,
    portraitCardFit: "cover-hd",
    fallbackSvg: "assets/classes/scout.svg",
    themePairing: Object.freeze({
      theme: "ship-hud",
      faction: "resistance",
      classPreset: "scout",
      uiDecorators: Object.freeze({
        headerAccents: Object.freeze(["telemetry-bar"]),
        panelFlairs: Object.freeze(["corner-notches"]),
        portraitFrames: Object.freeze(["targeting-brackets"])
      })
    }),
    companionSeed: Object.freeze({
      id: "showcase-bb8",
      name: "BB-8",
      statblockId: "bb-series-astromech-droid",
      kind: "tracker_droid",
      sourceType: "archetype",
      grantSource: "Mechanist Technique (Companion)",
      grantScalingNote: "+2 additional droid traits (swap up to {halfIntMod} over a long rest; −1 max Tech Points per trait over {prof}); while bonded within 10 ft, use an action to sense droids, constructs, tech focuses, tech powers, and enhanced items within 60 ft.",
      scaleWithPc: true,
      hpScalingMode: "hitDie",
      hitDieSize: 4,
      acMode: "unarmored",
      extraTraits: 2,
      bondRadius: 10,
      overPbPenalty: Object.freeze({ pool: "techPoints", amountPerTrait: 1 }),
      selectedTraits: Object.freeze([
        "Darkvision Optics",
        "Keen Sight",
        "Keen Hearing",
        "Camouflage Module",
        "Interfaced Assistance Protocol"
      ]),
      portraitUrl: "assets/artwork/monsters/bb-series-astromech-droid.webp",
      portraitFocalX: 48,
      portraitFocalY: 30,
      portraitZoom: 1,
    portraitCardFit: "contain-mat",
      fallbackSvg: "assets/icons/fallbacks/droid.svg"
    }),
    profile: Object.freeze({
      id: "showcase-poe-dameron",
      name: "Poe Dameron w/ BB-8",
      species: "Human",
      className: "Scout",
      approach: "Mechanist Technique (Companion)",
      level: 5,
      proficiency: 3,
      classes: Object.freeze([
        Object.freeze({
          name: "Scout",
          level: 5,
          proficiency: 3,
          archetype: "Mechanist Technique (Companion)",
          isStarting: true,
          hitPoints: Object.freeze([6, 6, 6, 6])
        })
      ]),
      background: "Soldier",
      alignment: "Light",
      size: "Medium",
      experiencePoints: 6500,
      hitDie: 10,
      hpDice: 34,
      asiPicksCount: 1,
      // 27-point buy: STR 10 (2), DEX 14 (+2 Human +2 L4 = 18, 7), CON 14 (7),
      // INT 12 (+1 Human = 13, +1 Ace Pilot = 14 effective, 4), WIS 12 (4), CHA 11 (+1 Human = 12, 3)
      scores: Object.freeze({
        Strength: 10,
        Dexterity: 18,
        Constitution: 14,
        Intelligence: 13,
        Wisdom: 12,
        Charisma: 12
      }),
      savingThrows: Object.freeze(["Strength", "Dexterity"]),
      training: Object.freeze({
        "Athletics": 1,
        "Piloting": 2,
        "Perception": 1,
        "Technology": 1,
        "Survival": 1,
        "Investigation": 1
      }),
      languages: Object.freeze(["Galactic Basic", "Binary", "Huttese"]),
      toolProficiencies: Object.freeze([
        "Sabacc deck",
        "Mechanic's kit",
        "Astrotech's implements"
      ]),
      feats: Object.freeze([
        Object.freeze({
          instanceId: "showcase-poe-feat-1",
          name: "Ace Pilot",
          source: "Soldier",
          abilityChoice: "Intelligence"
        })
      ]),
      classOptions: Object.freeze(["Sharpshooter's Routine"]),
      fightingStyles: Object.freeze(["Sharpshooter Style"]),
      techPowers: Object.freeze([
        "Assess the Situation",
        "Electroshock",
        "Ion Blast",
        "Mending",
        "Adrenaline",
        "Aid Droid",
        "Analyze",
        "Buffer",
        "Repair Droid"
      ]),
      equipment: Object.freeze([
        Object.freeze({
          id: "showcase-poe-blaster",
          name: "Blaster pistol",
          customName: "Glie-44 Blaster Pistol",
          category: "Weapon",
          equipped: true,
          quantity: 1
        }),
        Object.freeze({
          id: "showcase-poe-armor",
          name: "Combat suit",
          category: "Armor",
          equipped: true,
          quantity: 1
        }),
        Object.freeze({
          id: "showcase-poe-wristpad",
          name: "Wristpad",
          category: "Adventuring Gear",
          equipped: true,
          quantity: 1
        })
      ])
    }),
    sessionSeed: Object.freeze({
      hp: 44,
      approach: "Mechanist Technique (Companion)",
      approaches: Object.freeze({ Scout: "Mechanist Technique (Companion)" }),
      speciesTraitChoices: Object.freeze({
        "Human Versatility (Tool)": Object.freeze(["Mechanic's kit"]),
        "Human Versatility (Weapon)": Object.freeze(["Blaster pistol"]),
        "Human Versatility (Skill)": Object.freeze(["Investigation"]),
        "Languages": Object.freeze(["Binary"])
      }),
      backgroundChoices: Object.freeze({
        "tool:0": Object.freeze(["Sabacc deck"]),
        "lang:0": Object.freeze(["Huttese"])
      }),
      skillSourceChoices: Object.freeze({
        background: Object.freeze(["Athletics", "Piloting"]),
        class: Object.freeze(["Perception", "Technology", "Survival"])
      })
    })
  })
});

const SW5E_SHOWCASE_VILLAIN_SPECS = Object.freeze({
  stormtrooper: Object.freeze({
    id: "stormtrooper",
    name: "Stormtrooper",
    statblockId: "trooper",
    statblockName: "Trooper",
    cr: "1/2",
    source: "Scum and Villainy",
    portraitUrl: "assets/artwork/monsters/trooper.webp",
    portraitAlt: "Stormtrooper portrait",
    portraitFocalX: 50,
    portraitFocalY: 14,
    portraitZoom: 1,
    portraitCardFit: "contain-mat",
    fallbackSvg: "assets/icons/fallbacks/humanoid.svg",
    themePairing: Object.freeze({
      theme: "ship-hud",
      faction: "galactic-empire",
      uiDecorators: Object.freeze({
        headerAccents: Object.freeze(["telemetry-bar"]),
        panelFlairs: Object.freeze(["corner-notches"]),
        portraitFrames: Object.freeze(["targeting-brackets"])
      })
    })
  }),
  vader: Object.freeze({
    id: "vader",
    name: "Darth Vader",
    statblockId: "sith-cyborg",
    statblockName: "Sith Cyborg",
    cr: "23",
    source: "Fisto's Codex",
    portraitUrl: "assets/artwork/monsters/sith-cyborg.webp",
    portraitAlt: "Darth Vader portrait",
    portraitFocalX: 49,
    portraitFocalY: 6,
    portraitZoom: 1,
    portraitCardFit: "contain-cutout",
    fallbackSvg: "assets/icons/fallbacks/humanoid.svg",
    themePairing: Object.freeze({
      theme: "starfield",
      faction: "galactic-empire",
      uiDecorators: Object.freeze({
        headerAccents: Object.freeze(["class-emblem"]),
        panelFlairs: Object.freeze(["holo-trim"]),
        portraitFrames: Object.freeze(["gilded-crest"])
      })
    })
  }),
  boba: Object.freeze({
    id: "boba",
    name: "Boba Fett",
    statblockId: "legendary-mandalorian-bounty-hunter",
    statblockName: "Legendary Mandalorian Bounty Hunter",
    cr: "20",
    source: "Fisto's Codex",
    portraitUrl: "assets/artwork/monsters/legendary-mandalorian-bounty-hunter.webp",
    portraitAlt: "Boba Fett portrait",
    portraitFocalX: 48,
    portraitFocalY: 4,
    portraitZoom: 1,
    portraitCardFit: "contain-cutout",
    fallbackSvg: "assets/icons/fallbacks/humanoid.svg",
    themePairing: Object.freeze({
      theme: "ship-hud",
      faction: "mandalorian",
      uiDecorators: Object.freeze({
        headerAccents: Object.freeze(["telemetry-bar"]),
        panelFlairs: Object.freeze(["corner-notches"]),
        portraitFrames: Object.freeze(["targeting-brackets"])
      })
    })
  }),
  grievous: Object.freeze({
    id: "grievous",
    name: "General Grievous",
    statblockId: "cyborg-khagan",
    statblockName: "Cyborg Khagan",
    cr: "10",
    source: "Scum and Villainy",
    portraitUrl: "assets/artwork/monsters/cyborg-khagan.webp",
    portraitAlt: "General Grievous portrait",
    portraitFocalX: 52,
    portraitFocalY: 12,
    portraitZoom: 1,
    portraitCardFit: "contain-mat",
    fallbackSvg: "assets/icons/fallbacks/humanoid.svg",
    themePairing: Object.freeze({
      theme: "ship-hud",
      faction: "cis",
      uiDecorators: Object.freeze({
        headerAccents: Object.freeze(["telemetry-bar"]),
        panelFlairs: Object.freeze(["corner-notches"]),
        portraitFrames: Object.freeze(["targeting-brackets"])
      })
    })
  }),
  maul: Object.freeze({
    id: "maul",
    name: "Darth Maul",
    statblockId: "sith-blade-dancer",
    statblockName: "Sith Blade Dancer",
    cr: "19",
    source: "Fisto's Codex",
    portraitUrl: "assets/artwork/monsters/sith-blade-dancer.webp",
    portraitAlt: "Darth Maul portrait",
    portraitFocalX: 49,
    portraitFocalY: 4,
    portraitZoom: 1,
    portraitCardFit: "contain-cutout",
    fallbackSvg: "assets/icons/fallbacks/humanoid.svg",
    themePairing: Object.freeze({
      theme: "starfield",
      faction: "sith",
      uiDecorators: Object.freeze({
        headerAccents: Object.freeze(["holo-rule"]),
        panelFlairs: Object.freeze(["datapad-bezel"]),
        portraitFrames: Object.freeze(["holo-ring"])
      })
    })
  }),
  palpatine: Object.freeze({
    id: "palpatine",
    name: "Emperor Palpatine",
    statblockId: "sith-mastermind",
    statblockName: "Sith Mastermind",
    cr: "24",
    source: "Fisto's Codex",
    portraitUrl: "assets/artwork/monsters/sith-mastermind.webp",
    portraitAlt: "Emperor Palpatine portrait",
    portraitFocalX: 50,
    portraitFocalY: 8,
    portraitZoom: 1,
    portraitCardFit: "contain-cutout",
    fallbackSvg: "assets/icons/fallbacks/humanoid.svg",
    themePairing: Object.freeze({
      theme: "starfield",
      faction: "sith",
      uiDecorators: Object.freeze({
        headerAccents: Object.freeze(["class-emblem"]),
        panelFlairs: Object.freeze(["holo-trim"]),
        portraitFrames: Object.freeze(["gilded-crest"])
      })
    })
  })
});

function resolveShowcasePortraitUrl(actorOrId) {
  const key = typeof actorOrId === "string"
    ? actorOrId
    : (actorOrId && typeof actorOrId.id === "string" ? actorOrId.id : "");
  const spec = SW5E_SHOWCASE_CHARACTER_SPECS[key] || SW5E_SHOWCASE_VILLAIN_SPECS[key] || null;
  if (spec && typeof spec.portraitUrl === "string") return spec.portraitUrl;
  if (actorOrId && typeof actorOrId.portraitUrl === "string") return actorOrId.portraitUrl;
  return "";
}

const SW5E_SHOWCASE_ENCOUNTER_SPECS = Object.freeze({
  "petranaki-arena": Object.freeze({
    id: "petranaki-arena",
    name: "Petranaki Arena",
    subtitle: "Geonosis Execution Arena · Lv 5 Party PC + 3 Unarmed Restrained Allies vs. 3 Beasts + 4 CIS Waves",
    portraitUrl: "assets/artwork/monsters/acklay-adult.webp",
    portraitAlt: "Petranaki Arena acklay portrait",
    portraitFocalX: 50,
    portraitFocalY: 44,
    portraitZoom: 1,
    portraitCardFit: "contain-mat",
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
});

function resolveShowcaseEncounterSpec(encounterId) {
  const key = String(encounterId || "").trim().toLowerCase();
  return SW5E_SHOWCASE_ENCOUNTER_SPECS[key] || null;
}

function resolveShowcaseVillainSpec(villainId) {
  if (typeof villainId !== "string" || !villainId) return null;
  return SW5E_SHOWCASE_VILLAIN_SPECS[villainId] || null;
}

function resolveShowcaseSpec(kind, id) {
  if (typeof id !== "string" || !id) return null;
  if (kind === "villain") return SW5E_SHOWCASE_VILLAIN_SPECS[id] || null;
  if (kind === "encounter") return resolveShowcaseEncounterSpec(id);
  return SW5E_SHOWCASE_CHARACTER_SPECS[id] || null;
}

function createShowcaseVillain(villainId) {
  const spec = resolveShowcaseVillainSpec(villainId);
  if (!spec) return null;
  if (typeof SW5E_STATBLOCKS === "undefined" || !Array.isArray(SW5E_STATBLOCKS)) return null;
  const source = SW5E_STATBLOCKS.find(sb => sb && sb.id === spec.statblockId);
  if (!source) return null;
  const statblock = structuredClone(source);
  const vPortraitUrl = typeof resolveEmptyPreviewPortraitUrl === "function"
    ? resolveEmptyPreviewPortraitUrl(spec)
    : resolveShowcasePortraitUrl(spec);
  const vIsData = typeof vPortraitUrl === "string" && /^data:image\//i.test(vPortraitUrl);
  return {
    id: spec.id,
    spec,
    statblock,
    portrait: Object.assign({
      source: vIsData ? "custom" : "artwork",
      artworkUrl: vIsData ? "" : spec.portraitUrl,
      artworkLabel: spec.name,
      shape: "circle",
      zoom: Number.isFinite(Number(spec.portraitZoom)) ? Number(spec.portraitZoom) : 1,
      focalX: spec.portraitFocalX,
      focalY: spec.portraitFocalY
    }, vIsData ? { customDataUrl: vPortraitUrl } : {})
  };
}

function _buildShowcaseCompanionFromSeed(compSeed, ownerProfile, ownerSession) {
  if (!compSeed || typeof compSeed !== "object") return null;
  if (typeof SW5E_STATBLOCKS === "undefined" || !Array.isArray(SW5E_STATBLOCKS)) return null;
  const source = SW5E_STATBLOCKS.find(sb => sb && sb.id === compSeed.statblockId);
  if (!source) return null;
  const portrait = {
    source: "artwork",
    artworkUrl: compSeed.portraitUrl,
    artworkLabel: compSeed.name,
    shape: "circle",
    zoom: Number.isFinite(Number(compSeed.portraitZoom)) ? Number(compSeed.portraitZoom) : 1,
    focalX: Number.isFinite(Number(compSeed.portraitFocalX)) ? Number(compSeed.portraitFocalX) : 50,
    focalY: Number.isFinite(Number(compSeed.portraitFocalY)) ? Number(compSeed.portraitFocalY) : 50
  };
  if (typeof createCompanionRecord !== "function") return null;
  return createCompanionRecord(source, {
    id: compSeed.id,
    name: compSeed.name,
    kind: compSeed.kind,
    sourceType: compSeed.sourceType,
    grantSource: compSeed.grantSource,
    grantScalingNote: compSeed.grantScalingNote,
    scaleWithPc: compSeed.scaleWithPc,
    hpScalingMode: compSeed.hpScalingMode,
    hitDieSize: compSeed.hitDieSize,
    acMode: compSeed.acMode,
    extraTraits: compSeed.extraTraits,
    bondRadius: compSeed.bondRadius,
    overPbPenalty: compSeed.overPbPenalty ? Object.assign({}, compSeed.overPbPenalty) : null,
    selectedTraits: Array.isArray(compSeed.selectedTraits) ? compSeed.selectedTraits.slice() : [],
    pcLevel: ownerProfile ? ownerProfile.level : 5,
    ownerProfile,
    ownerSession,
    portrait
  });
}

function createShowcaseCharacter(actorId = "han", level = 5) {
  const spec = SW5E_SHOWCASE_CHARACTER_SPECS[actorId] || SW5E_SHOWCASE_CHARACTER_SPECS.han;
  const reqLevel = Number(level);
  const tierEntry = (spec.levels && Number.isFinite(reqLevel) && spec.levels[reqLevel])
    ? spec.levels[reqLevel]
    : (spec.levels && spec.levels[5] ? spec.levels[5] : null);
  const profileSrc = tierEntry ? tierEntry.profile : spec.profile;
  const seedSrc = tierEntry ? tierEntry.sessionSeed : spec.sessionSeed;
  const profile = JSON.parse(JSON.stringify(profileSrc));
  const seed = JSON.parse(JSON.stringify(seedSrc));
  const resolvedLevel = Number(profile.level) || 5;
  const portraitUrl = typeof resolveEmptyPreviewPortraitUrl === "function"
    ? resolveEmptyPreviewPortraitUrl(spec)
    : resolveShowcasePortraitUrl(spec);
  const rawSession = Object.assign({}, seed, {
    feats: (profile.feats || []).map(f => Object.assign({}, f)),
    classOptions: (profile.classOptions || []).slice(),
    fightingStyles: (profile.fightingStyles || []).slice(),
    lightsaberForms: (profile.lightsaberForms || []).slice(),
    maneuvers: (profile.maneuvers || []).slice(),
    forcePowers: (profile.forcePowers || []).slice(),
    techPowers: (profile.techPowers || []).slice(),
    equipped: (profile.equipment || []).map(e => Object.assign({}, e)),
    portrait: Object.assign({
      source: (typeof portraitUrl === "string" && /^data:image\//i.test(portraitUrl)) ? "custom" : "artwork",
      artworkUrl: (typeof portraitUrl === "string" && /^data:image\//i.test(portraitUrl)) ? "" : (portraitUrl || spec.portraitUrl),
      artworkLabel: spec.name,
      shape: "circle",
      zoom: Number.isFinite(Number(spec.portraitZoom)) ? Number(spec.portraitZoom) : 1,
      focalX: spec.portraitFocalX,
      focalY: spec.portraitFocalY
    }, (typeof portraitUrl === "string" && /^data:image\//i.test(portraitUrl)) ? { customDataUrl: portraitUrl } : {})
  });
  if (spec.companionSeed) {
    const comp = _buildShowcaseCompanionFromSeed(spec.companionSeed, profile, rawSession);
    if (comp) rawSession.companions = [comp];
  }
  const normalized = normalizeLoadedCharacter({ profile, session: rawSession });
  return {
    id: spec.id,
    level: resolvedLevel,
    spec,
    profile: normalized.profile,
    session: normalized.session
  };
}

const SHOWCASE_THEME_LABELS = Object.freeze({
  starfield: "Starfield",
  holopad: "Holopad",
  "ship-hud": "Ship HUD",
  dark: "Dark",
  light: "Light"
});

const SHOWCASE_FACTION_FALLBACK_LABELS = Object.freeze({
  "rebel-alliance": "Rebel Alliance",
  "galactic-empire": "Galactic Empire",
  "jedi-order": "Jedi Order",
  "galactic-senate": "Galactic Senate",
  "galactic-republic": "Galactic Republic",
  resistance: "Resistance",
  mandalorian: "Mandalorian",
  cis: "Separatists",
  sith: "Sith"
});

function resolveShowcaseFactionMeta(factionId) {
  const id = String(factionId || "").trim();
  if (!id) return { id: "", label: "", crestUrl: "" };
  const skin = _FACTION_SKIN_MAP.get(id) || null;
  const shortLabel = SHOWCASE_FACTION_FALLBACK_LABELS[id] || (skin && skin.label) || id;
  return {
    id,
    label: shortLabel,
    crestUrl: skin && skin.crestUrl ? skin.crestUrl : ""
  };
}

function formatShowcaseThemeCue(pairing) {
  if (!pairing || typeof pairing !== "object") return "";
  const themeLabel = SHOWCASE_THEME_LABELS[pairing.theme] || "";
  const factionMeta = resolveShowcaseFactionMeta(pairing.faction);
  if (themeLabel && factionMeta.label) return themeLabel + " · " + factionMeta.label;
  return themeLabel || factionMeta.label || "";
}

function _buildShowcaseGalleryCard(kind, spec, onSelect) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "showcaseCard";
  btn.dataset.showcaseKind = kind;
  btn.dataset.showcaseId = spec.id;

  const SHOWCASE_CARD_FIT_CLASS = {
    "cover-hd": "is-cover-hd",
    "cover-crop": "is-cover-crop",
    "contain-cutout": "is-contain-cutout",
    "contain-mat": "is-contain-mat"
  };
  const cardFit = typeof spec.portraitCardFit === "string" && SHOWCASE_CARD_FIT_CLASS[spec.portraitCardFit]
    ? spec.portraitCardFit
    : "cover-hd";
  const artWrap = document.createElement("span");
  artWrap.className = cardFit === "contain-cutout"
    ? ("swArtFrame showcaseCardArt " + SHOWCASE_CARD_FIT_CLASS[cardFit])
    : ("swArtFrame swArtFrame--framed showcaseCardArt " + SHOWCASE_CARD_FIT_CLASS[cardFit]);

  const img = document.createElement("img");
  img.className = "showcaseCardImg";
  img.loading = "lazy";
  img.alt = spec.portraitAlt || (spec.name + " portrait");
  const portraitCfg = {
    cardFit,
    focalX: Number.isFinite(Number(spec.portraitFocalX)) ? Number(spec.portraitFocalX) : 50,
    focalY: Number.isFinite(Number(spec.portraitFocalY)) ? Number(spec.portraitFocalY) : 14,
    zoom: Number.isFinite(Number(spec.portraitZoom)) ? Number(spec.portraitZoom) : 1
  };
  applyPortraitCropStyles(img, portraitCfg, false);

  const fallbackSvg = spec.fallbackSvg || "assets/icons/fallbacks/humanoid.svg";
  const applyFallback = () => {
    if (artWrap.dataset.showcaseFallbackApplied === "1") return;
    artWrap.dataset.showcaseFallbackApplied = "1";
    artWrap.classList.add("is-fallback");
    applyPortraitCropStyles(img, portraitCfg, true);
    img.hidden = true;
    let svgEl = artWrap.querySelector(".showcaseCardFallback");
    if (!svgEl) {
      svgEl = document.createElement("span");
      svgEl.className = "showcaseCardFallback";
      svgEl.setAttribute("aria-hidden", "true");
      artWrap.append(svgEl);
    }
    svgEl.hidden = false;
    applySvgMaskIcon(svgEl, fallbackSvg);
  };
  img.addEventListener("error", applyFallback);
  const resolvedUrl = resolveEmptyPreviewPortraitUrl(spec);
  if (resolvedUrl) {
    img.src = resolvedUrl;
  } else {
    applyFallback();
  }
  artWrap.append(img);

  const body = document.createElement("span");
  body.className = "showcaseCardBody";

  const nameEl = document.createElement("span");
  nameEl.className = "showcaseCardName";
  nameEl.textContent = spec.name;

  const subEl = document.createElement("span");
  subEl.className = "showcaseCardSub";
  if (kind === "hero") {
    const cls = spec.profile && spec.profile.className ? spec.profile.className : "";
    const arch = spec.sessionSeed && spec.sessionSeed.approach ? spec.sessionSeed.approach : "";
    subEl.textContent = cls && arch ? (cls + " · " + arch) : (cls || arch);
  } else if (kind === "encounter") {
    subEl.textContent = spec.subtitle || "GM Encounter Demo";
  } else {
    const crPart = spec.cr ? ("CR " + spec.cr) : "";
    const sbPart = spec.statblockName || "";
    subEl.textContent = crPart && sbPart ? (crPart + " · " + sbPart) : (crPart || sbPart);
  }

  body.append(nameEl, subEl);

  const cueLabel = formatShowcaseThemeCue(spec.themePairing);
  if (cueLabel) {
    const cueEl = document.createElement("span");
    cueEl.className = "showcaseCardCue";
    const factionMeta = resolveShowcaseFactionMeta(spec.themePairing && spec.themePairing.faction);
    if (factionMeta.crestUrl) {
      const crestEl = document.createElement("span");
      crestEl.className = "showcaseCardCueCrest";
      crestEl.setAttribute("aria-hidden", "true");
      applySvgMaskIcon(crestEl, factionMeta.crestUrl);
      cueEl.append(crestEl);
    } else {
      const dotEl = document.createElement("span");
      dotEl.className = "showcaseCardCueDot";
      dotEl.setAttribute("aria-hidden", "true");
      cueEl.append(dotEl);
    }
    const cueText = document.createElement("span");
    cueText.className = "showcaseCardCueText";
    cueText.textContent = cueLabel;
    cueEl.append(cueText);
    body.append(cueEl);
  }

  btn.append(artWrap, body);
  if (typeof onSelect === "function") {
    btn.addEventListener("click", () => onSelect(kind, spec.id, btn));
  }
  return btn;
}

function renderEmptyShowcaseGallery(containers, opts = {}) {
  if (!containers || typeof containers !== "object") return { heroes: 0, villains: 0, encounters: 0 };
  const onSelect = typeof opts.onSelect === "function" ? opts.onSelect : null;
  let heroCount = 0;
  let villainCount = 0;
  let encounterCount = 0;
  if (containers.heroGrid) {
    const heroFrag = document.createDocumentFragment();
    for (const spec of Object.values(SW5E_SHOWCASE_CHARACTER_SPECS)) {
      heroFrag.append(_buildShowcaseGalleryCard("hero", spec, onSelect));
      heroCount += 1;
    }
    containers.heroGrid.replaceChildren(heroFrag);
  }
  if (containers.villainGrid) {
    const villainFrag = document.createDocumentFragment();
    for (const spec of Object.values(SW5E_SHOWCASE_VILLAIN_SPECS)) {
      villainFrag.append(_buildShowcaseGalleryCard("villain", spec, onSelect));
      villainCount += 1;
    }
    containers.villainGrid.replaceChildren(villainFrag);
  }
  if (containers.encounterGrid) {
    const encFrag = document.createDocumentFragment();
    for (const spec of Object.values(SW5E_SHOWCASE_ENCOUNTER_SPECS)) {
      encFrag.append(_buildShowcaseGalleryCard("encounter", spec, onSelect));
      encounterCount += 1;
    }
    containers.encounterGrid.replaceChildren(encFrag);
  }
  return { heroes: heroCount, villains: villainCount, encounters: encounterCount };
}

function formatShowcaseReentryLabel(ctx = {}) {
  const mode = ctx && ctx.returnMode === "gm" ? "gm" : "player";
  const charName = ctx && typeof ctx.characterName === "string" ? ctx.characterName.trim() : "";
  if (mode === "gm") {
    return {
      statusLabel: "Showcase Roster — your GM session is untouched",
      returnLabel: "← Return to GM Mode"
    };
  }
  if (charName) {
    return {
      statusLabel: "Showcase Roster — your active sheet is untouched",
      returnLabel: "← Return to " + charName
    };
  }
  return {
    statusLabel: "Showcase Roster — your session is untouched",
    returnLabel: "← Return to Sheet"
  };
}
