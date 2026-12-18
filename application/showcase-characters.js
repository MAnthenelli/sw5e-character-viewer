/* Pass 8S.1: Canonical Level 5 SW5e Landing Showcase Characters — Heroes Batch 1
 * (Han Solo, Chewbacca, Luke Skywalker, Leia Organa)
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
    portraitFocalX: 44,
    portraitFocalY: 12,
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
      asiPicksCount: 1,
      // 27-point buy: STR 10, DEX 14 (+2 Human +2 L4 = 18), CON 13 (+1 Human = 14),
      // INT 12 (+1 Human = 13, +1 Ace Pilot = 14 effective), WIS 12, CHA 13
      scores: Object.freeze({
        Strength: 10,
        Dexterity: 18,
        Constitution: 14,
        Intelligence: 13,
        Wisdom: 12,
        Charisma: 13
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
          instanceId: "showcase-han-feat-1",
          name: "Ace Pilot",
          source: "Smuggler",
          abilityChoice: "Intelligence"
        })
      ]),
      classOptions: Object.freeze(["Freedom's Exploit", "Guerrilla's Exploit"]),
      maneuvers: Object.freeze([
        "Quick Draw",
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
      ])
    }),
    sessionSeed: Object.freeze({
      hp: 38,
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
    portraitFocalY: 10,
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
      background: "Smuggler",
      alignment: "Light",
      size: "Medium",
      experiencePoints: 6500,
      hitDie: 12,
      hpDice: 40,
      asiPicksCount: 1,
      // 27-point buy: STR 14 (+2 Wookiee +2 L4 = 18), DEX 14, CON 15 (+1 Wookiee = 16),
      // INT 9 (+1 Ace Pilot = 10 effective), WIS 11, CHA 8
      scores: Object.freeze({
        Strength: 18,
        Dexterity: 14,
        Constitution: 16,
        Intelligence: 9,
        Wisdom: 11,
        Charisma: 8
      }),
      savingThrows: Object.freeze(["Strength", "Constitution"]),
      training: Object.freeze({
        "Athletics": 1,
        "Perception": 1,
        "Intimidation": 1,
        "Piloting": 1,
        "Deception": 1
      }),
      languages: Object.freeze(["Shyriiwook", "Galactic Basic"]),
      toolProficiencies: Object.freeze(["Security kit", "Dejarik set"]),
      feats: Object.freeze([
        Object.freeze({
          instanceId: "showcase-chewie-feat-1",
          name: "Ace Pilot",
          source: "Smuggler",
          abilityChoice: "Intelligence"
        })
      ]),
      classOptions: Object.freeze(["Predator's Instinct", "Katarn's Instinct"]),
      forcePowers: Object.freeze([]),
      equipment: Object.freeze([
        Object.freeze({
          id: "showcase-chewie-bowcaster",
          name: "Bowcaster",
          category: "Weapon",
          equipped: true,
          quantity: 1
        }),
        Object.freeze({
          id: "showcase-chewie-blade",
          name: "Vibroblade",
          category: "Weapon",
          equipped: true,
          quantity: 1
        }),
        Object.freeze({
          id: "showcase-chewie-bandolier",
          name: "Bandolier",
          category: "Adventuring Gear",
          equipped: true,
          quantity: 1
        })
      ])
    }),
    sessionSeed: Object.freeze({
      hp: 55,
      approach: "Ballistic Approach",
      approaches: Object.freeze({ Berserker: "Ballistic Approach" }),
      backgroundChoices: Object.freeze({
        "tool:gaming": Object.freeze(["Dejarik set"]),
        "tool:kit": Object.freeze(["Security kit"])
      }),
      skillSourceChoices: Object.freeze({
        background: Object.freeze(["Piloting", "Deception"]),
        class: Object.freeze(["Athletics", "Perception"])
      })
    })
  }),

  luke: Object.freeze({
    id: "luke",
    tabId: "emptyPreviewTabLuke",
    name: "Luke Skywalker",
    portraitUrl: "assets/artwork/monsters/jedi-knight-rebel.webp",
    portraitAlt: "Luke Skywalker portrait",
    portraitFocalX: 50,
    portraitFocalY: 14,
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
    portraitFocalX: 50,
    portraitFocalY: 12,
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
        "Commanding Presence",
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
  })
});

function resolveShowcasePortraitUrl(actorOrId) {
  const key = typeof actorOrId === "string"
    ? actorOrId
    : (actorOrId && typeof actorOrId.id === "string" ? actorOrId.id : "");
  const spec = SW5E_SHOWCASE_CHARACTER_SPECS[key] || null;
  if (spec && typeof spec.portraitUrl === "string") return spec.portraitUrl;
  if (actorOrId && typeof actorOrId.portraitUrl === "string") return actorOrId.portraitUrl;
  return "";
}

function createShowcaseCharacter(actorId = "han") {
  const spec = SW5E_SHOWCASE_CHARACTER_SPECS[actorId] || SW5E_SHOWCASE_CHARACTER_SPECS.han;
  const profile = JSON.parse(JSON.stringify(spec.profile));
  const seed = JSON.parse(JSON.stringify(spec.sessionSeed));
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
    portrait: {
      source: "artwork",
      artworkUrl: portraitUrl || spec.portraitUrl,
      artworkLabel: spec.name,
      shape: "circle",
      zoom: 1,
      focalX: spec.portraitFocalX,
      focalY: spec.portraitFocalY
    }
  });
  const normalized = typeof normalizeLoadedCharacter === "function"
    ? normalizeLoadedCharacter({ profile, session: rawSession })
    : { profile, session: rawSession };
  return {
    id: spec.id,
    spec,
    profile: normalized.profile,
    session: normalized.session
  };
}
