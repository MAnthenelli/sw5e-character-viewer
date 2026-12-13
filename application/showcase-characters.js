/* Pass 7.17j: Canonical Level 5 SW5e Landing Showcase Characters (Han Solo & Chewbacca)
 * Genuine, rules-valid Level 5 SW5e builds validated by auditCharacterCompleteness()
 * with bundled offline portraits and SVG fallbacks. Lazy-loaded on demand (never in index.html,
 * precached in sw.js) and kept strictly ephemeral in memory with zero localStorage side effects.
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
      // INT 12 (+1 Human = 13, +1 Ace Pilot = 14 effective), WIS 12, CHA 13 (+2? No: 13 base -> 27 pts)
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
    profile: Object.freeze({
      id: "showcase-chewbacca",
      name: "Chewbacca",
      species: "Wookiee",
      className: "Berserker",
      approach: "Marauder Approach",
      level: 5,
      proficiency: 3,
      classes: Object.freeze([
        Object.freeze({
          name: "Berserker",
          level: 5,
      proficiency: 3,
          archetype: "Marauder Approach",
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
      forcePowers: Object.freeze([
        "Saber Ward",
        "Force Leap",
        "Valor",
        "Resistance",
        "Guidance",
        "Burst of Speed",
        "Force Push/Pull"
      ]),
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
      approach: "Marauder Approach",
      approaches: Object.freeze({ Berserker: "Marauder Approach" }),
      backgroundChoices: Object.freeze({
        "tool:gaming": Object.freeze(["Dejarik set"]),
        "tool:kit": Object.freeze(["Security kit"])
      }),
      skillSourceChoices: Object.freeze({
        background: Object.freeze(["Piloting", "Deception"]),
        class: Object.freeze(["Athletics", "Perception"])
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
