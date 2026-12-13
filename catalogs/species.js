// Generated from sw5e_source/species.json (100% verbatim-verified mechanics)
const SW5E_SPECIES = [
  {
    "name": "Abyssin",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Strength"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Rapidly Regenerative",
        "description": "You heal quickly, both at will and in response to danger. As a bonus action, you can choose to spend one of your Hit Dice to recover hit points. Additionally, when you take damage, you can use your reaction and expend a Hit Die to regain hit points as long as the damage would not reduce your hit points to 0."
      },
      {
        "name": "Rugged Survivalist",
        "description": "You are proficient in the Survival skill. Additionally, you are naturally adapted to hot climates, as described in chapter 5 of the Dungeon Master's Guide."
      },
      {
        "name": "Tech-Impaired",
        "description": "While abyssin can figure out basic technology, they experience difficulty using more complex equipment like wristpads. You can not use tech powers or take levels in techcasting classes."
      },
      {
        "name": "Savage Attacks",
        "description": "When you score a critical hit with a melee weapon attack, you can roll one of the weapon's damage dice one additional time and add it to the extra damage of the critical hit."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Abyssin. Abyssin uses mainly growls and grunts that many species consider primitive. The written form of language uses only a small number of simple hieroglyphs."
      }
    ],
    "languagesText": "Galactic Basic and Abyssin",
    "effects": [
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Survival",
        "rank": 1
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Rapidly Regenerative",
        "summary": "Bonus action: spend 1 Hit Die ({conModSigned}) to regain HP.",
        "effect": "spendHitDie",
        "cadence": "unlimited",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "utility",
        "targetScope": "self",
        "cost": {
          "pool": "hitDice",
          "amount": 1
        }
      },
      {
        "type": "actionGrant",
        "zone": "reaction",
        "reactionKind": "standard",
        "name": "Rapidly Regenerative (Reaction)",
        "summary": "Reaction on taking damage (not reduced to 0 HP): spend 1 Hit Die ({conModSigned}) to regain HP.",
        "effect": "spendHitDie",
        "cadence": "unlimited",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "utility",
        "targetScope": "self",
        "cost": {
          "pool": "hitDice",
          "amount": 1
        },
        "triggerEvent": "onTakeDamage",
        "reactionPhase": "damagePhase",
        "reactionModifierKind": "damageMitigation"
      },
      {
        "type": "castingRestriction",
        "kind": "techInsensitive",
        "note": "Cannot use tech powers or take levels in techcasting classes (Tech-Impaired)."
      },
      {
        "type": "critMod",
        "scope": "melee",
        "brutalDice": 1
      },
      {
        "type": "biologyRule",
        "kind": "hotAdapted",
        "note": "Naturally adapted to hot climates (Rugged Survivalist)."
      }
    ],
    "skills": [
      "Survival"
    ],
    "source": "Expanded Content",
    "language": "Abyssin",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Advozse",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Darkvision",
        "description": "Your vision can easily cut through darkness. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Hide",
        "description": "You have a thick hide. While you are unarmored or wearing light armor, your AC is 12 + your Dexterity modifier."
      },
      {
        "name": "Horn",
        "description": "Your sharp horn is a natural weapon, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d4 kinetic damage."
      },
      {
        "name": "Lava Dweller",
        "description": "Your body is well accustomed to extreme heat, giving you resistance to fire damage."
      },
      {
        "name": "Vigilant",
        "description": "When you would roll initiative, you can choose to have advantage on the roll. Once you've done so, you must complete a short or long rest before you can do so again."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Advb. Advb sounds quick and aggressive. It's incredibly rare to find a non-advozsec speaking Advb, some linguists even considering it all but a dead language."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "naturalArmor": {
      "base": 12,
      "addDex": true,
      "allowLightArmor": true
    },
    "unarmed": {
      "die": 4
    },
    "resistances": [
      "fire"
    ],
    "languagesText": "Galactic Basic and Advb",
    "effects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "acFormula",
        "label": "Hide (12 + DEX)",
        "base": 12,
        "abilities": [
          "Dexterity"
        ],
        "requiresUnarmored": true,
        "allowLightArmor": true
      },
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Horn",
          "die": "1d4",
          "damageType": "kinetic"
        }
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "fire"
      },
      {
        "type": "initiativeMod",
        "note": "Vigilant (1/SR): advantage on an initiative roll"
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Vigilant",
        "summary": "When rolling initiative, gain advantage on the roll.",
        "resourceId": "advozse_vigilant",
        "cadence": "oncePerShortRest",
        "resolutionKind": "utility",
        "targetScope": "self",
        "triggerEvent": "onRollInitiative",
        "durationSpec": {
          "anchor": "instant"
        }
      },
      {
        "type": "resourcePool",
        "id": "advozse_vigilant",
        "name": "Vigilant",
        "max": 1,
        "recharge": "short"
      }
    ],
    "source": "Expanded Content",
    "language": "Advb",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Aing-Tii",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Armored Plates",
        "description": "You have thick armored plates. While you are unarmored or wearing light armor, your AC is 13 + your Dexterity modifier."
      },
      {
        "name": "Closed Mind",
        "description": "Aing-tii have a natural attunement for the Force, which makes them resistant to its powers. You have advantage on Wisdom and Charisma saving throws against force powers."
      },
      {
        "name": "Force-Sensitive",
        "description": "You know the *force push/pull* at-will force power. Wisdom or Charisma (your choice) is your forcecasting ability for this power."
      },
      {
        "name": "Prehensile Tail",
        "description": "You have supreme control over your tail and can use it to manipulate objects as well as your hands."
      },
      {
        "name": "Wisdom of the Elders",
        "description": "You are proficient in the Lore skill."
      },
      {
        "name": "Languages",
        "description": "You can understand, read, and write Galactic Basic, and the non-verbal communication of the aing-tii. However, you cannot speak or make noise verbally."
      }
    ],
    "naturalArmor": {
      "base": 13,
      "addDex": true,
      "allowLightArmor": true
    },
    "languagesText": "Galactic Basic (understand/read/write only) and Aing-Tii non-verbal communication (cannot speak verbally)",
    "effects": [
      {
        "type": "acFormula",
        "label": "Armored Plates (13 + DEX)",
        "base": 13,
        "abilities": [
          "Dexterity"
        ],
        "requiresUnarmored": true,
        "allowLightArmor": true
      },
      {
        "type": "saveMod",
        "abilities": [
          "Wisdom",
          "Charisma"
        ],
        "mode": "advantage",
        "condition": "against force powers (Closed Mind)"
      },
      {
        "type": "grantPower",
        "power": "Force Push/Pull",
        "powerType": "force",
        "countsAgainstKnown": false,
        "atWill": true,
        "castingAbility": "Wisdom or Charisma"
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Force-Sensitive",
        "text": "Wisdom or Charisma (your choice) is your forcecasting ability for Force Push/Pull (at-will)."
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Lore",
        "rank": 1
      },
      {
        "type": "biologyRule",
        "kind": "prehensileTail",
        "note": "Prehensile tail can manipulate objects like hands; cannot speak or make noise verbally"
      }
    ],
    "skills": [
      "Lore"
    ],
    "source": "Expanded Content",
    "language": "Non-verbal communication via taste, smell, and touch",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Aleena",
    "size": "Small",
    "speed": 25,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Bite",
        "description": "Your sharp teeth are a natural weapon, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d4 kinetic damage. Lastly, as a bonus action, you can perform a special bite attack. On a hit, the target suffers the attack's normal effects, you gain temporary hit points equal to your Constitution modifier (minimum of 1), and you can't use this trait again until you finish a short or long rest."
      },
      {
        "name": "Cosmopolitan",
        "description": "You have proficiency in Lore."
      },
      {
        "name": "Nimble Escape",
        "description": "You can take the Disengage or Hide action as a bonus action on each of its turns."
      },
      {
        "name": "Nimbleness",
        "description": "You can move through the space of any creature that is of a size larger than yours."
      },
      {
        "name": "Racer's Reflexes",
        "description": "Whenever you make a Dexterity ability check, attack roll, or saving throw, you can choose to add 1d4 to the result. You can choose to do this after the check is rolled, but before the DM determines if you've passed or failed the check. You cannot do so again until you complete a short or long rest."
      },
      {
        "name": "Undersized",
        "description": "Your small stature makes it hard for you to wield bigger weapons. You can't use heavy shields. Additionally, you can't use martial weapons with the two-handed property unless it also has the light property, and if a martial weapon has the versatile property, you can only wield it in two hands."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Aleena. Aleena is characterized by its use of short syllables and energetic movements to convey urgency and emotion."
      }
    ],
    "unarmed": {
      "die": 4
    },
    "skills": [
      "Lore"
    ],
    "languagesText": "Galactic Basic and Aleena",
    "effects": [
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Bite",
          "die": "1d4",
          "damageType": "kinetic"
        }
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Bite (Temporary HP)",
        "summary": "Bonus action special bite: on hit, gain {conModMin1} temporary HP (use expended only on hit).",
        "resourceId": "aleena_bite",
        "effect": "applyTempHPCon",
        "cadence": "oncePerShortRest",
        "resolutionKind": "delegated",
        "targetScope": "hostile",
        "delegateTo": "weaponAttack",
        "delegateWeaponScope": "unarmed",
        "durationSpec": {
          "anchor": "instant"
        },
        "damage": {
          "formula": "{conModMin1}",
          "kind": "tempHP"
        },
        "riders": [
          {
            "timing": "onHit",
            "note": "Gain {conModMin1} temporary HP on hit."
          }
        ]
      },
      {
        "type": "resourcePool",
        "id": "aleena_bite",
        "name": "Bite",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Lore",
        "rank": 1
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Nimble Escape",
        "summary": "Bonus action: take the Disengage or Hide action.",
        "effect": "Hidden",
        "cadence": "unlimited",
        "resolutionKind": "standardAction",
        "targetScope": "self",
        "standardActionId": "hide",
        "modifiesActions": [
          "Disengage",
          "Hide"
        ],
        "durationSpec": {
          "anchor": "instant"
        }
      },
      {
        "type": "actionUpgrade",
        "targetAction": "disengage",
        "newZone": "bonus"
      },
      {
        "type": "actionUpgrade",
        "targetAction": "hide",
        "newZone": "bonus"
      },
      {
        "type": "speed",
        "mode": "walk",
        "note": "Nimbleness: move through spaces of creatures larger than you"
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Racer's Reflexes",
        "summary": "Add 1d4 to a Dexterity ability check, attack roll, or saving throw after rolling.",
        "resourceId": "aleena_racers_reflexes",
        "cadence": "oncePerShortRest",
        "resolutionKind": "utility",
        "targetScope": "self",
        "triggerEvent": [
          "onAttack",
          "onSave"
        ],
        "durationSpec": {
          "anchor": "instant"
        }
      },
      {
        "type": "resourcePool",
        "id": "aleena_racers_reflexes",
        "name": "Racer's Reflexes",
        "max": 1,
        "die": "d4",
        "recharge": "short"
      },
      {
        "type": "combatTrait",
        "kind": "undersized",
        "note": "Cannot use heavy shields or non-light two-handed martial weapons; versatile martial weapons require two hands (Undersized)."
      }
    ],
    "source": "Expanded Content",
    "language": "Aleena",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Anomid",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Agricultural Exports",
        "description": "Whenever you make an Intelligence (Nature) or Intelligence (Technology) check related to food, agriculture, or agricultural technology, you are considered to have expertise in the skill."
      },
      {
        "name": "Tech Dabbler",
        "description": "You know the *minor hologram* at-will tech power. When you reach 3rd level, you learn and can cast the *repair droid* tech power once per long rest. When you reach 5th level, you learn and can cast the *hold droid* tech power once per long rest. Your techcasting ability is Intelligence. You require use of a wristpad for these powers."
      },
      {
        "name": "Tech Resistance",
        "description": "Growing up around technology leaves an impact on anomid. You have advantage on Dexterity and Intelligence saving throws against tech powers."
      },
      {
        "name": "Tech Savant",
        "description": "You have proficiency in the Technology skill."
      },
      {
        "name": "Vocalizer",
        "description": "Anomid have no vocal cords, and rely on a vocalizer to communicate with other species. If your vocalizer is removed or destroyed, you cannot speak."
      },
      {
        "name": "Wealthy",
        "description": "During character creation, you start with additional credits equal to your level x your proficiency bonus x 1,000 cr."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic through the use of your vocalizer. You can also use Anomid Sign Language, which is an elaborate language requiring six-fingered hands."
      }
    ],
    "skills": [
      "Technology"
    ],
    "languagesText": "Galactic Basic (via vocalizer) and Anomid Sign Language",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Nature",
          "Technology"
        ],
        "mode": "expertise",
        "condition": "related to food, agriculture, or agricultural technology (Agricultural Exports)"
      },
      {
        "type": "grantPower",
        "power": "Minor Hologram",
        "powerType": "tech",
        "countsAgainstKnown": false,
        "atWill": true,
        "castingAbility": "Intelligence"
      },
      {
        "type": "grantPower",
        "power": "Repair Droid",
        "powerType": "tech",
        "countsAgainstKnown": false,
        "freeCasts": 1,
        "recharge": "long",
        "castingAbility": "Intelligence",
        "when": {
          "minLevel": 3
        }
      },
      {
        "type": "grantPower",
        "power": "Hold Droid",
        "powerType": "tech",
        "countsAgainstKnown": false,
        "freeCasts": 1,
        "recharge": "long",
        "castingAbility": "Intelligence",
        "when": {
          "minLevel": 5
        }
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Tech Dabbler",
        "text": "Intelligence is your techcasting ability for Minor Hologram (at-will), Repair Droid (3rd level, 1/long rest), and Hold Droid (5th level, 1/long rest); requires a wristpad."
      },
      {
        "type": "saveMod",
        "abilities": [
          "Dexterity",
          "Intelligence"
        ],
        "mode": "advantage",
        "condition": "against tech powers (Tech Resistance)"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Technology",
        "rank": 1
      },
      {
        "type": "biologyRule",
        "kind": "vocalizer",
        "note": "No vocal cords; relies on a vocalizer to speak (cannot speak if removed or destroyed) (Vocalizer)."
      },
      {
        "type": "biologyRule",
        "kind": "other",
        "note": "Wealthy: start with {level} × {prof},000 additional credits."
      }
    ],
    "source": "Expanded Content",
    "language": "Anomid Sign Language",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Anx",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Acute Smell",
        "description": "Whenever you make a Wisdom (Perception) check involving smell, you are considered to have expertise in the Perception skill."
      },
      {
        "name": "Anatomical Knowledge",
        "description": "You have proficiency in the Medicine skill."
      },
      {
        "name": "Subsonic Bellow",
        "description": "As an action, you can violently expel air in a 15-foot cone. When you do so, each creature in the area of the exhalation must make a Wisdom saving throw (DC = 8 + your proficiency bonus + your Constitution modifier). A creature takes 2d6 sonic damage on a failed save, and half as much damage on a successful one. The damage increases to 4d6 at 5th level, 6d6 at 11th level, and 8d6 at 17th level. This ability has no effect on constructs. You can use this feature a number of times equal to your proficiency bonus. You regain all expended uses when you complete a long rest."
      },
      {
        "name": "Surgical Strikes",
        "description": "Your unarmed strikes deal 1d4 kinetic damage. Additionally, as a bonus action, you can perform a special pressure point attack. On a hit, the target suffers the attack's normal effects, and it must make a Constitution saving throw (DC = 8 + your proficiency bonus + your Constitution modifier). On a failed save, the target is stunned until the end of its next turn, and you can't use this feature again until you complete a short or long rest."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Anx. Anx is mostly characterized by low, rumbling noises made by the throat, amplified by an anx's crest. Anx are able to communicate over long distances with each other by using loud low-frequency sounds."
      }
    ],
    "unarmed": {
      "die": 4
    },
    "skills": [
      "Medicine"
    ],
    "languagesText": "Galactic Basic and Anx",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "expertise",
        "condition": "involving smell (Acute Smell)"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Medicine",
        "rank": 1
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Subsonic Bellow",
        "summary": "15-ft cone: Wisdom save (DC {dcCON}) or 2d6 sonic damage (4d6 at 5th, 6d6 at 11th, 8d6 at 17th; half on success; no effect on constructs).",
        "resourceId": "anx_subsonic_bellow",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "targeted",
        "targetScope": "hostile",
        "cadence": "unlimited",
        "aoe": {
          "shape": "cone",
          "size": 15,
          "origin": "self",
          "excludesSelf": true
        },
        "save": {
          "ability": "Wisdom",
          "dcFormula": "{dcCON}",
          "saveEffect": "half"
        },
        "damage": {
          "diceCount": 2,
          "dieSize": 6,
          "damageType": "sonic",
          "kind": "damage"
        },
        "scaling": {
          "mode": "characterLevel",
          "tiers": [
            {
              "level": 1,
              "formula": "2d6"
            },
            {
              "level": 5,
              "formula": "4d6"
            },
            {
              "level": 11,
              "formula": "6d6"
            },
            {
              "level": 17,
              "formula": "8d6"
            }
          ]
        }
      },
      {
        "type": "resourcePool",
        "id": "anx_subsonic_bellow",
        "name": "Subsonic Bellow",
        "max": "proficiency",
        "recharge": "long"
      },
      {
        "type": "weaponRule",
        "kind": "unarmedDie",
        "params": {
          "die": "1d4",
          "damageType": "kinetic"
        }
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Surgical Strikes (Stun)",
        "summary": "Bonus action pressure-point strike: on hit, Constitution save (DC {dcCON}) or stunned until the end of its next turn (use expended only on failed save).",
        "resourceId": "anx_surgical_strikes",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "endOfTargetNextTurn"
        },
        "resolutionKind": "targeted",
        "targetScope": "hostile",
        "save": {
          "ability": "Constitution",
          "dcFormula": "{dcCON}",
          "saveEffect": "none"
        },
        "riders": [
          {
            "timing": "onHit",
            "save": {
              "ability": "Constitution",
              "dcFormula": "{dcCON}",
              "saveEffect": "none"
            },
            "condition": "Stunned",
            "durationSpec": {
              "anchor": "endOfTargetNextTurn"
            },
            "note": "Constitution save (DC {dcCON}) or stunned until the end of its next turn."
          }
        ]
      },
      {
        "type": "resourcePool",
        "id": "anx_surgical_strikes",
        "name": "Surgical Strikes",
        "max": 1,
        "recharge": "short"
      }
    ],
    "source": "Expanded Content",
    "language": "Anx",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Anzellan",
    "size": "Tiny",
    "speed": 20,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Any two"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Crafters",
        "description": "You have proficiency in one tool of your choice."
      },
      {
        "name": "Detail Oriented",
        "description": "You are practiced at scouring for details. You have advantage on Intelligence (Investigation) checks that rely on sight within 5 feet."
      },
      {
        "name": "Pintsized",
        "description": "Your tiny stature makes it hard for you to wield bigger weapons. You can't use medium or heavy shields. Additionally, you can't wield weapons with the two-handed or versatile property, and you can only wield one-handed weapons in two hands unless they have the light property."
      },
      {
        "name": "Puny",
        "description": "Anzellans are too small to pack much of a punch. You have disadvantage on Strength saving throws, and when determining your bonus to attack and damage rolls for weapon attacks using Strength, you can't add more than +3."
      },
      {
        "name": "Small and Nimble",
        "description": "You are too small and fast to effectively target. You have a +1 bonus to AC, and you have advantage on Dexterity saving throws."
      },
      {
        "name": "Tanned",
        "description": "You are naturally adapted to hot climates, as described in chapter 5 of the Dungeon Master's Guide."
      },
      {
        "name": "Technician",
        "description": "You are proficient in the Technology skill."
      },
      {
        "name": "Tinker",
        "description": "You have proficiency with tinker's implements. You can use these and spend 1 hour and 100 cr worth of materials to construct a Tiny Device (AC 5, 1 hp). You can take the Use an Object action to have your device cause one of the following effects: create a small explosion, create a repeating loud noise for 1 minute, create smoke for 1 minute, create a soothing melody for 1 minute. You can maintain a number of these devices up to your proficiency bonus at once, and a device stops functioning after 24 hours away from you. You can dismantle the device to reclaim the materials used to create it."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Anzellan. Anzellan is characterized by its bouncy sound and emphasis on alternating syllables."
      }
    ],
    "skills": [
      "Technology"
    ],
    "languagesText": "Galactic Basic and Anzellan",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Investigation"
        ],
        "mode": "advantage",
        "condition": "relying on sight within 5 feet"
      },
      {
        "type": "combatTrait",
        "kind": "pintsized",
        "note": "Cannot use medium or heavy shields, or two-handed/versatile weapons; non-light one-handed weapons require two hands (Pintsized)."
      },
      {
        "type": "saveMod",
        "abilities": [
          "Strength"
        ],
        "mode": "disadvantage"
      },
      {
        "type": "combatTrait",
        "kind": "puny",
        "note": "Maximum +3 Strength bonus to weapon attack and damage rolls (Puny)."
      },
      {
        "type": "acBonus",
        "value": 1
      },
      {
        "type": "saveMod",
        "abilities": [
          "Dexterity"
        ],
        "mode": "advantage"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Technology",
        "rank": 1
      },
      {
        "type": "biologyRule",
        "kind": "hotAdapted",
        "note": "Naturally adapted to hot climates (Tanned)."
      },
      {
        "type": "proficiency",
        "kind": "tool",
        "target": "Tinker's implements",
        "rank": 1
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "cadence": "unlimited",
        "name": "Tinker (Tiny Device)",
        "summary": "Use an Object: activate a Tiny Device (AC 5, 1 HP; maintain up to {prof}; 1 hr + 100 cr to build) for a small explosion, repeating loud noise (1 minute), smoke (1 minute), or a soothing melody (1 minute).",
        "durationSpec": {
          "anchor": "timed",
          "value": 1,
          "unit": "minute"
        },
        "resolutionKind": "standardAction",
        "targetScope": "none",
        "standardActionId": "useObject",
        "modifiesActions": [
          "Use an Object"
        ]
      }
    ],
    "source": "Expanded Content",
    "language": "Anzellan",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Crafters",
        "kind": "allTools",
        "count": 1,
        "label": "Crafters — 1 tool"
      }
    ]
  },
  {
    "name": "Aqualish",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Arms Dealers",
        "description": "Whenever you make a Charisma (Persuasion) check related to buying or selling weapons, you are considered to have expertise in the Persuasion skill."
      },
      {
        "name": "Aggressive",
        "description": "As a bonus action, you can move up to your speed toward an enemy of your choice that you can see or hear. You must end this move closer to the enemy than you started."
      },
      {
        "name": "Darkvision",
        "description": "You have a keen eyesight, especially in the dark. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Menacing",
        "description": "You have proficiency in the Intimidation skill."
      },
      {
        "name": "Swim",
        "description": "You have a swimming speed of 30 feet."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Aqualish. Aqualish is a harsh, guttural language. It's rare that other species bother to learn it unless they regularly interact with Aqualish."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "skills": [
      "Intimidation"
    ],
    "languagesText": "Galactic Basic and Aqualish",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Persuasion"
        ],
        "mode": "expertise",
        "condition": "buying or selling weapons (Arms Dealers)"
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "cadence": "unlimited",
        "name": "Aggressive",
        "summary": "Bonus action: move up to your speed toward an enemy you can see or hear (must end closer than you started).",
        "resolutionKind": "delegated",
        "targetScope": "self",
        "delegateTo": "move",
        "durationSpec": {
          "anchor": "instant"
        }
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Intimidation",
        "rank": 1
      },
      {
        "type": "speed",
        "mode": "swim",
        "base": 30
      }
    ],
    "source": "Expanded Content",
    "language": "Aqualish",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Arcona",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Claws",
        "description": "Your sharp talons are natural weapons, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d4 kinetic damage."
      },
      {
        "name": "Clever",
        "description": "You have proficiency in one Intelligence skill of your choice."
      },
      {
        "name": "Easily Addicted",
        "description": "Arcona are susceptible to spice addiction, and as a result you are taught to identify it from an early age. Additionally, consuming salt can cause them to hallucinate, potentially replicating the effects of spice. Whenever you make an ability check related to identifying salt or spice or seeing whether something contains salt or spice, you have advantage."
      },
      {
        "name": "Hide",
        "description": "You have a thick hide. When you aren't wearing armor, your AC is 13 + your Dexterity modifier. Additionally, your thick hide is naturally adapted to hot climates, as described in chapter 5 of the Dungeon Master's Guide."
      },
      {
        "name": "Keen Smell",
        "description": "You have advantage on Wisdom (Perception) checks that involve smell."
      },
      {
        "name": "Reptilian Senses",
        "description": "Whenever you make a Wisdom (Perception) check related to sensing heat, you are considered to have expertise in the Perception skill."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Arconese. Arconese is spoken through complex, guttural squeaks from the back of the throat. However, arcona born and raised in colonies outside of Cona often did not learn Arconese, but the local language instead."
      }
    ],
    "naturalArmor": {
      "base": 13,
      "addDex": true,
      "allowLightArmor": false
    },
    "unarmed": {
      "die": 4
    },
    "languagesText": "Galactic Basic and Arconese",
    "effects": [
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Claws",
          "die": "1d4",
          "damageType": "kinetic"
        }
      },
      {
        "type": "conditionalCheckMod",
        "skills": "all",
        "mode": "advantage",
        "condition": "identifying salt or spice or seeing whether something contains salt or spice (Easily Addicted)"
      },
      {
        "type": "acFormula",
        "label": "Hide (13 + DEX)",
        "base": 13,
        "abilities": [
          "Dexterity"
        ],
        "requiresUnarmored": true
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "involving smell (Keen Smell)"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "expertise",
        "condition": "sensing heat (Reptilian Senses)"
      },
      {
        "type": "biologyRule",
        "kind": "hotAdapted",
        "note": "Naturally adapted to hot climates (Hide)."
      }
    ],
    "source": "Expanded Content",
    "language": "Arconese",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Clever",
        "kind": "intSkills",
        "count": 1,
        "label": "Clever — 1 Intelligence skill"
      }
    ]
  },
  {
    "name": "Ardennian",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Darkvision",
        "description": "You have a keen eyesight, especially in the dark. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Four-Armed",
        "description": "Ardennians have four arms which they can use independently of one another. You can only gain the benefit of items held by two of your arms at any given time, and once per round you can switch which arms you are benefiting from (no action required)."
      },
      {
        "name": "Jungle Dweller",
        "description": "Growing up in the tree-villages of Ardennia has left an impact. You don't treat jungle terrain as difficult terrain."
      },
      {
        "name": "Mask of the Wild",
        "description": "You can attempt to hide even when you are only lightly obscured by foliage, heavy rain, falling snow, mist, and other natural phenomena."
      },
      {
        "name": "Prehensile Feet",
        "description": "You have supreme control over your feet and can use them to manipulate objects as well as your hands."
      },
      {
        "name": "Strong-Legged",
        "description": "When you make a long jump, you can cover a number of feet up to twice your Strength score. When you make a high jump, you can leap a number of feet up into the air equal to 3 + twice your Strength modifier."
      },
      {
        "name": "Treeclimber",
        "description": "You have a climbing speed of 25 feet. You have advantage on Strength saving throws and Strength (Athletics) checks that involve climbing."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Ardennian. Ardennian has a bubbly, energizing tone to it."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "languagesText": "Galactic Basic and Ardennian",
    "effects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "combatTrait",
        "kind": "fourArmed",
        "cadence": "oncePerRound",
        "note": "Four arms (benefit from 2 at a time; once per round free switch); prehensile feet can manipulate objects."
      },
      {
        "type": "speed",
        "mode": "walk",
        "jumpMultiplier": 2,
        "ignoreDifficultTerrain": "jungle",
        "note": "Ignore jungle difficult terrain; long jump up to {strScore2x} ft, high jump {highJump2x} ft."
      },
      {
        "type": "speed",
        "mode": "climb",
        "base": 25
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Athletics"
        ],
        "mode": "advantage",
        "condition": "involving climbing (Treeclimber)"
      },
      {
        "type": "saveMod",
        "abilities": [
          "Strength"
        ],
        "mode": "advantage",
        "condition": "involving climbing (Treeclimber)"
      },
      {
        "type": "contextualNote",
        "surface": "skills",
        "skills": [
          "Stealth"
        ],
        "title": "Mask of the Wild",
        "text": "Attempt to hide when lightly obscured by foliage, heavy rain, falling snow, mist, and other natural phenomena.",
        "modifiesActions": [
          "Hide"
        ]
      }
    ],
    "source": "Expanded Content",
    "language": "Ardennian",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Arkanian",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Arkanian Brilliance",
        "description": "Whenever you make an ability check, attack roll, or saving throw using Intelligence, you can choose to add 1d4 to the result. You can choose to do this after the check is rolled, but before the DM determines if you've passed or failed the check. You cannot do so again until you complete a short or long rest."
      },
      {
        "name": "Crafters",
        "description": "You have proficiency in one tool of your choice."
      },
      {
        "name": "Darkvision",
        "description": "You have a keen eyesight, especially in the dark. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Honed Mind",
        "description": "You have advantage on Intelligence, Wisdom, and Charisma saving throws against force and tech powers."
      },
      {
        "name": "Infrared Sight",
        "description": "Whenever you make a Wisdom (Perception) check related to sight, you are considered to have expertise in the Perception skill."
      },
      {
        "name": "Sunlight Sensitivity",
        "description": "You have disadvantage on attack rolls and on Wisdom (Perception) checks that rely on sight when you, the target of your attack, or whatever you are trying to perceive is in direct sunlight."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Arkanian. Arkanian, when spoken, has an airy tone, and is regarded as one of the most difficult written languages to learn."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "languagesText": "Galactic Basic and Arkanian",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Arkanian Brilliance",
        "summary": "Add 1d4 to an Intelligence ability check, attack roll, or saving throw after rolling.",
        "resourceId": "arkanian_brilliance",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "utility",
        "targetScope": "self",
        "triggerEvent": [
          "onAttack",
          "onSave"
        ]
      },
      {
        "type": "resourcePool",
        "id": "arkanian_brilliance",
        "name": "Arkanian Brilliance",
        "max": 1,
        "die": "d4",
        "recharge": "short"
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "saveMod",
        "abilities": [
          "Intelligence",
          "Wisdom",
          "Charisma"
        ],
        "mode": "advantage",
        "condition": "against force and tech powers (Honed Mind)"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "expertise",
        "condition": "related to sight (Infrared Sight)"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "disadvantage",
        "condition": "relying on sight in direct sunlight (Sunlight Sensitivity)"
      },
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Sunlight Sensitivity",
        "text": "Disadvantage on attack rolls when you or your target is in direct sunlight."
      },
      {
        "type": "biologyRule",
        "kind": "sunlightSensitivity",
        "note": "Disadvantage on attack rolls and sight-based Perception checks in direct sunlight."
      }
    ],
    "source": "Expanded Content",
    "language": "Arkanian",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Crafters",
        "kind": "allTools",
        "count": 1,
        "label": "Crafters — 1 tool"
      }
    ]
  },
  {
    "name": "Balosar",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Keen Hearing",
        "description": "Your antennapalps give you advantage on Wisdom (Perception) checks based on hearing."
      },
      {
        "name": "Snap Senses",
        "description": "Through your antennapalps, you can sense incoming danger and react accordingly. When you roll for initiative, you can choose to gain advantage on the roll. Alternatively, if you are surprised, you may act normally on your first turn. Once you've used this trait, you can't use it again until you finish a short or long rest."
      },
      {
        "name": "Spicer",
        "description": "You are proficient in spicer's kit."
      },
      {
        "name": "Toxin Resistance",
        "description": "You have advantage on saving throws against poison, and you have resistance against poison damage (explained in chapter 9)."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Balosur. Balosur is known by its throaty rasps and deep vocalizations, and is considered crude as a written language."
      }
    ],
    "languagesText": "Galactic Basic and Balosur",
    "resistances": [
      "poison"
    ],
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "based on hearing (Keen Hearing)"
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Snap Senses",
        "summary": "Gain advantage on an Initiative roll, or act normally on your first turn if surprised.",
        "resourceId": "balosar_snap_senses",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "utility",
        "targetScope": "self",
        "triggerEvent": "onRollInitiative"
      },
      {
        "type": "resourcePool",
        "id": "balosar_snap_senses",
        "name": "Snap Senses",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "proficiency",
        "kind": "tool",
        "target": "Spicer's kit",
        "rank": 1
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage",
        "condition": "against poison (Toxin Resistance)"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "poison"
      },
      {
        "type": "initiativeMod",
        "note": "Snap Senses (1/SR): gain advantage on an Initiative roll, or act normally on your first turn if surprised."
      }
    ],
    "source": "Expanded Content",
    "language": "Balosur",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Barabel",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Darkvision",
        "description": "You have a keen eyesight, especially in the dark. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Hide",
        "description": "You have a thick hide. While you are unarmored or wearing light armor, your AC is 13 + your Dexterity modifier. Additionally, your thick hide is naturally adapted to cold climates, as described in chapter 5 of the Dungeon Master's Guide."
      },
      {
        "name": "Hunter",
        "description": "You are proficient in Survival."
      },
      {
        "name": "Prehensile Tail",
        "description": "You have supreme control over your tail and can use it to manipulate objects as well as your hands."
      },
      {
        "name": "Tooth and Nail",
        "description": "Your sharp teeth and claws are natural weapons, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d6 kinetic damage. Lastly, as a bonus action, you can perform a special claw attack. On a hit, the target suffers the attack's normal effects, you gain temporary hit points equal to your Constitution modifier (minimum of 1), and you can't use this trait again until you finish a short or long rest."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Barabel. The Barabel language is characterized by its barks and hisses."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "skills": [
      "Survival"
    ],
    "naturalArmor": {
      "base": 13,
      "addDex": true,
      "allowLightArmor": true
    },
    "unarmed": {
      "die": 6
    },
    "languagesText": "Galactic Basic and Barabel",
    "effects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "acFormula",
        "label": "Hide (13 + DEX)",
        "base": 13,
        "abilities": [
          "Dexterity"
        ],
        "requiresUnarmored": true,
        "allowLightArmor": true
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Survival",
        "rank": 1
      },
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Tooth and Nail",
          "die": "1d6",
          "damageType": "kinetic"
        }
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Tooth and Nail (Temporary HP)",
        "summary": "Bonus action special claw attack: on hit, gain {conModMin1} temporary HP (use expended only on hit).",
        "resourceId": "barabel_claw",
        "effect": "applyTempHPCon",
        "cadence": "oncePerShortRest",
        "resolutionKind": "delegated",
        "targetScope": "hostile",
        "delegateTo": "weaponAttack",
        "delegateWeaponScope": "unarmed",
        "durationSpec": {
          "anchor": "instant"
        },
        "damage": {
          "formula": "{conModMin1}",
          "kind": "tempHP"
        },
        "riders": [
          {
            "timing": "onHit",
            "note": "Gain {conModMin1} temporary HP on hit."
          }
        ]
      },
      {
        "type": "resourcePool",
        "id": "barabel_claw",
        "name": "Tooth and Nail",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "biologyRule",
        "kind": "coldAdapted",
        "note": "Naturally adapted to cold climates (Hide)."
      },
      {
        "type": "biologyRule",
        "kind": "other",
        "note": "Prehensile Tail: can manipulate objects with your tail as well as your hands."
      }
    ],
    "source": "Expanded Content",
    "language": "Barabel",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Baragwin",
    "size": "Medium",
    "speed": 25,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Arms Dealers",
        "description": "Whenever you make a Charisma (Persuasion) check related to buying or selling weapons, you are considered to have expertise in the Persuasion skill."
      },
      {
        "name": "Hide",
        "description": "You have a thick hide. When you aren't wearing armor, your AC is 13 + your Dexterity modifier."
      },
      {
        "name": "Keen Smell",
        "description": "You have advantage on Wisdom (Perception) checks that involve smell."
      },
      {
        "name": "Natural Empathy",
        "description": "Baragwin's powerful sense of smell allows them to sense the emotions in those around them. You have advantage on Wisdom (Insight) checks to determine emotions against humanoids and beasts within 10 feet of you."
      },
      {
        "name": "Travelers",
        "description": "You have proficiency in the Survival skill."
      },
      {
        "name": "Weapon Developers",
        "description": "Baragwin are famous throughout the galaxy for their quality arms manufacturing. You have proficiency with armstech's implements, munitions kits, or two weapons of your choice."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Baragwinian. Baragwinian is a deep language with low rumbling vocalizations. The baragwin themselves, however, are not especially fond of this language. Most of them learn the languages used on whatever planet they were born, so Baragwinian is not very common. Baragwinian is still considered useful as a trade language, however."
      }
    ],
    "naturalArmor": {
      "base": 13,
      "addDex": true,
      "allowLightArmor": false
    },
    "skills": [
      "Survival"
    ],
    "languagesText": "Galactic Basic and Baragwinian",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Persuasion"
        ],
        "mode": "expertise",
        "condition": "buying or selling weapons (Arms Dealers)"
      },
      {
        "type": "acFormula",
        "label": "Hide (13 + DEX)",
        "base": 13,
        "abilities": [
          "Dexterity"
        ],
        "requiresUnarmored": true
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "involving smell (Keen Smell)"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Insight"
        ],
        "mode": "advantage",
        "condition": "determining emotions against humanoids and beasts within 10 ft (Natural Empathy)"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Survival",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "tool",
        "target": "Armstech's implements",
        "rank": 1,
        "when": {
          "choice": "Armstech's implements"
        }
      },
      {
        "type": "proficiency",
        "kind": "tool",
        "target": "Munitions kit",
        "rank": 1,
        "when": {
          "choice": "Munitions kit"
        }
      }
    ],
    "choiceSpec": {
      "label": "Weapon Developers",
      "options": [
        "Armstech's implements",
        "Munitions kit",
        "Two weapons of your choice"
      ]
    },
    "source": "Expanded Content",
    "language": "Baragwinian",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Weapon Developers (Weapons)",
        "kind": "allWeapons",
        "count": 2,
        "label": "Weapon Developers — 2 weapons of your choice",
        "whenSpeciesChoice": "Two weapons of your choice"
      }
    ]
  },
  {
    "name": "Besalisk",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Four-Armed",
        "description": "Besalisks have four arms which they can use independently of one another. You can only gain the benefit of items held by two of your arms at any given time, and once per round you can switch which arms you are benefiting from (no action required)."
      },
      {
        "name": "Long-Limbed",
        "description": "When you make a melee attack on your turn, your reach for it is 5 feet greater than normal."
      },
      {
        "name": "Powerful Build",
        "description": "Your carrying capacity and the weight you can push, drag, or lift doubles. If it would already double, it instead triples."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Besalisk."
      }
    ],
    "languagesText": "Galactic Basic and Besalisk",
    "effects": [
      {
        "type": "combatTrait",
        "kind": "fourArmed",
        "cadence": "oncePerRound",
        "note": "Four arms (benefit from 2 at a time; once per round free switch)."
      },
      {
        "type": "weaponRule",
        "kind": "reach",
        "params": {
          "bonusFeet": 5,
          "onYourTurnOnly": true
        }
      },
      {
        "type": "sizeMod",
        "carryMultiplier": 2,
        "note": "Powerful Build: carrying capacity and push/drag/lift doubles (or triples if already doubled)."
      }
    ],
    "source": "Expanded Content",
    "language": "Besalisk",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Bith",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Detail Oriented",
        "description": "You are practiced at scouring for details. You have advantage on Intelligence (Investigation) checks within 5 feet."
      },
      {
        "name": "Keen Hearing and Smell",
        "description": "You have advantage on Wisdom (Perception) checks that involve hearing or smell."
      },
      {
        "name": "Musician",
        "description": "You are proficient in one musical instrument of your choice."
      },
      {
        "name": "Programmer",
        "description": "Whenever you make an Intelligence (Technology) check related to computers, you are considered to have expertise in the Technology skill."
      },
      {
        "name": "Sonic Sensitivity",
        "description": "Your powerful sense of hearing makes you especially vulnerable to deafening sounds. You have disadvantage on saving throws against effects that would deal sonic damage (explained in chapter 9)."
      },
      {
        "name": "Trance",
        "description": "You only need 3 hours of sleep during a long rest to gain its benefits, instead of 6. Additionally, if your long rest would be interrupted, you only need to complete the long rest instead of restarting it to gain its benefits."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic, Bith, and one more language of your choice."
      }
    ],
    "languagesText": "Galactic Basic, Bith, and one more language of your choice",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Investigation"
        ],
        "mode": "advantage",
        "condition": "within 5 feet (Detail Oriented)"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "involving hearing or smell (Keen Hearing and Smell)"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Technology"
        ],
        "mode": "expertise",
        "condition": "related to computers (Programmer)"
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "disadvantage",
        "condition": "against effects dealing sonic damage (Sonic Sensitivity)"
      },
      {
        "type": "biologyRule",
        "kind": "trance",
        "note": "3-hour sleep long rest; interrupted long rest resumes without restarting."
      },
      {
        "type": "contextualNote",
        "surface": "rests",
        "restKind": "long",
        "title": "Trance",
        "text": "Only need 3 hours of sleep during a long rest (instead of 6); an interrupted long rest can be resumed rather than restarted."
      }
    ],
    "extraLanguages": 1,
    "source": "Player's Handbook",
    "language": "Bith",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Musician",
        "kind": "musicalInstrument",
        "count": 1,
        "label": "Musician — 1 musical instrument"
      },
      {
        "traitName": "Languages",
        "kind": "languages",
        "count": 1,
        "label": "Languages — 1 extra language"
      }
    ]
  },
  {
    "name": "Bothan",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Naturally Stealthy",
        "description": "You can attempt to hide even when you are obscured only by a creature that is your size or larger than you."
      },
      {
        "name": "Nimble Escape",
        "description": "You can take the Disengage or Hide action as a bonus action on each of your turns."
      },
      {
        "name": "Shrewd",
        "description": "You are proficient in the Insight and Deception skills."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Bothese. Bothese had a great influence on the forming of Galactic Basic; the two languages share many cognates."
      }
    ],
    "languagesText": "Galactic Basic and Bothese",
    "effects": [
      {
        "type": "contextualNote",
        "surface": "skills",
        "skills": [
          "Stealth"
        ],
        "title": "Naturally Stealthy",
        "text": "Attempt to hide even when obscured only by a creature your size or larger.",
        "modifiesActions": [
          "Hide"
        ]
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Nimble Escape",
        "summary": "Take the Disengage or Hide action.",
        "effect": "Hidden",
        "cadence": "unlimited",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "standardAction",
        "targetScope": "self",
        "standardActionId": "hide",
        "modifiesActions": [
          "Disengage",
          "Hide"
        ]
      },
      {
        "type": "actionUpgrade",
        "targetAction": "disengage",
        "newZone": "bonus"
      },
      {
        "type": "actionUpgrade",
        "targetAction": "hide",
        "newZone": "bonus"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Insight",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Deception",
        "rank": 1
      }
    ],
    "source": "Player's Handbook",
    "language": "Bothese",
    "halfHumanTableEntries": {},
    "choiceSpecs": [],
    "skills": [
      "Insight",
      "Deception"
    ]
  },
  {
    "name": "Caamasi",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Call for Peace",
        "description": "As an action on your turn, you can emphatically demand that your foes embrace peace, thereby distracting them. Until the end of your next turn, enemies within 10 feet of you that can see you gain disadvantage on attack rolls against your allies. Once you use this trait, you can't use it again until you finish a short or long rest."
      },
      {
        "name": "Diplomatic",
        "description": "You have proficiency in the Persuasion skill."
      },
      {
        "name": "Keen Smell",
        "description": "You have advantage on Wisdom (Perception) checks that rely on smell."
      },
      {
        "name": "Memnii Transfer",
        "description": "As an action, while touching a creature, you can initiate a memnii transfer. The creature must make an Intelligence saving throw (DC = 8 + your proficiency bonus + your Intelligence modifier), a creature can choose to fail this saving throw if it wishes. On a failed save the target is stunned, and you can share vivid memories with the target as if they were their own for 1 minute or until your concentration ends (as if you were concentrating on a power). The transfer ends if you stop touching the target. At the end of each of its turns, the creature can repeat the saving throw to resist the transfer. On a success, the transfer ends. Otherwise, you may end the transfer on your turn (no action required). Once you've used this trait, you can't use it again until you finish a long rest. This feature has no effect on droids, constructs, or Force-Insensitive creatures."
      },
      {
        "name": "Scholarly",
        "description": "You have proficiency in the Insight skill."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Caamasi. Caamasi uses smooth tones and low volumes, making it soothing to listen to. Many popular nursery rhymes have been written in Caamasi to help children to sleep."
      }
    ],
    "skills": [
      "Persuasion",
      "Insight"
    ],
    "languagesText": "Galactic Basic and Caamasi",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Call for Peace",
        "summary": "Until the end of your next turn, enemies within 10 feet of you that can see you gain disadvantage on attack rolls against your allies.",
        "resourceId": "caamasi_peace",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "endOfOwnNextTurn"
        },
        "toggleEffect": {
          "name": "Call for Peace",
          "note": "Enemies within 10 ft that see you have disadvantage attacking allies"
        },
        "resolutionKind": "targeted",
        "targetScope": "hostile",
        "auraRadius": "10 ft.",
        "aoe": {
          "shape": "radius",
          "size": 10,
          "origin": "self",
          "excludesSelf": true
        },
        "traitName": "Call for Peace"
      },
      {
        "type": "resourcePool",
        "id": "caamasi_peace",
        "name": "Call for Peace",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Persuasion",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Insight",
        "rank": 1
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "relying on smell (Keen Smell)"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Memnii Transfer",
        "summary": "Touch a creature: Intelligence save (DC {dcINT}; may choose to fail) or stunned and share vivid memories for 1 minute (concentration; ends if touch breaks; no effect on droids, constructs, or Force-Insensitive creatures).",
        "resourceId": "caamasi_memnii",
        "cadence": "oncePerLongRest",
        "durationSpec": {
          "anchor": "timed",
          "value": 1,
          "unit": "minute"
        },
        "turnTriggers": [
          {
            "timing": "endOfTurn",
            "actor": "target",
            "kind": "repeatSave",
            "save": {
              "ability": "Intelligence",
              "dcFormula": "{dcINT}"
            },
            "endOnSuccess": true,
            "note": "Target repeats Intelligence save (DC {dcINT}) to end Memnii Transfer."
          }
        ],
        "toggleEffect": {
          "name": "Memnii Transfer",
          "note": "Touch: target Stunned & shares memories (DC {dcINT} Intelligence repeat save; ends if touch breaks)",
          "concentration": true
        },
        "resolutionKind": "targeted",
        "targetScope": "any",
        "save": {
          "ability": "Intelligence",
          "dcFormula": "{dcINT}",
          "saveEffect": "none"
        },
        "riders": [
          {
            "timing": "onFailedSave",
            "condition": "Stunned",
            "durationSpec": {
              "anchor": "timed",
              "value": 1,
              "unit": "minute"
            },
            "note": "Target is stunned and shares vivid memories (concentration, touch; no effect on droids, constructs, or Force-Insensitive creatures)."
          }
        ],
        "traitName": "Memnii Transfer"
      },
      {
        "type": "resourcePool",
        "id": "caamasi_memnii",
        "name": "Memnii Transfer",
        "max": 1,
        "recharge": "long"
      },
      {
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Call for Peace",
        "pillLabel": "Foes in 10 ft disadv vs allies",
        "text": "Enemies within 10 feet of you that can see you have disadvantage on attack rolls against your allies until the end of your next turn.",
        "when": {
          "activeEffect": "Call for Peace"
        }
      },
      {
        "type": "conditionRule",
        "condition": "Stunned",
        "mode": "inflict",
        "save": {
          "ability": "Intelligence",
          "dcFormula": "{dcINT}"
        },
        "durationSpec": {
          "anchor": "timed",
          "value": 1,
          "unit": "minute"
        },
        "targetScope": "any",
        "note": "Target is stunned while Memnii Transfer is active (concentration, touch; repeat Intelligence save DC {dcINT} at end of each turn).",
        "when": {
          "activeEffect": "Memnii Transfer"
        }
      }
    ],
    "source": "Expanded Content",
    "language": "Caamasi",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Cathar",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Cat's Claws",
        "description": "Your unarmed strikes deal 1d6 kinetic damage and have the finesse property."
      },
      {
        "name": "Darkvision",
        "description": "Your vision can easily cut through darkness. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can’t discern color in darkness, only shades of gray."
      },
      {
        "name": "Leonine Agility",
        "description": "Your reflexes and agility allow you to move with a burst of speed. When you move on your turn in combat, you can double your speed until the end of the turn. Once you use this trait, you can’t use it again until you move 0 feet on one of your turns."
      },
      {
        "name": "Silent Step",
        "description": "You have proficiency in the Stealth skill."
      },
      {
        "name": "Treeclimber",
        "description": "You have a climbing speed of 30 feet. You have advantage on Strength saving throws and Strength (Athletics) checks that involve climbing."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Catharese."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "unarmed": {
      "die": 6,
      "finesse": true
    },
    "skills": [
      "Stealth"
    ],
    "languagesText": "Galactic Basic and Catharese",
    "effects": [
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Cat's Claws",
          "die": "1d6",
          "damageType": "kinetic",
          "finesse": true
        }
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Leonine Agility",
        "summary": "When you move on your turn in combat, double your speed until the end of the turn (recharges when you move 0 ft on one of your turns).",
        "resourceId": "cathar_leonine_agility",
        "durationSpec": {
          "anchor": "endOfOwnTurn"
        },
        "toggleEffect": {
          "name": "Leonine Agility",
          "note": "2× speed (recharges on 0 ft move)"
        },
        "resolutionKind": "selfToggle",
        "targetScope": "self",
        "cadence": "unlimited",
        "traitName": "Leonine Agility"
      },
      {
        "type": "speed",
        "mode": "walk",
        "multiplier": 2,
        "when": {
          "activeEffect": "Leonine Agility"
        }
      },
      {
        "type": "resourcePool",
        "id": "cathar_leonine_agility",
        "name": "Leonine Agility",
        "max": 1,
        "recharge": "zeroMove",
        "rechargeNote": "Recharges when you move 0 feet on one of your turns"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Stealth",
        "rank": 1
      },
      {
        "type": "speed",
        "mode": "climb",
        "base": 30
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Athletics"
        ],
        "mode": "advantage",
        "condition": "involving climbing (Treeclimber)"
      },
      {
        "type": "saveMod",
        "abilities": [
          "Strength"
        ],
        "mode": "advantage",
        "condition": "involving climbing (Treeclimber)"
      }
    ],
    "source": "Player's Handbook",
    "language": "Catharese",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Cerean",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Intuitive Initiative",
        "description": "You can choose to reroll Initiative checks, but you must use the new roll."
      },
      {
        "name": "Natural Instinct",
        "description": "You have proficiency with Nature or Perception (your choice)."
      },
      {
        "name": "Prediction",
        "description": "You can embrace the Force and use your advanced insight to predict likely outcomes, allowing you to turn failures into successes. When you roll a 1 on an attack roll, ability check, or saving throw, you can reroll the die and must use the new roll."
      },
      {
        "name": "Second Heart",
        "description": "When you are reduced to 0 hit points but not killed outright, you can drop to 1 hit point instead. You can’t use this feature again until you finish a long rest."
      },
      {
        "name": "Trance",
        "description": "You only need 3 hours of sleep during a long rest to gain its benefits, instead of 6. Additionally, if your long rest would be interrupted, you only need to complete the long rest instead of restarting it to gain its benefits."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Cerean. Cerean is characterized by its gravelly sounds."
      }
    ],
    "languagesText": "Galactic Basic and Cerean",
    "effects": [
      {
        "type": "initiativeMod",
        "note": "Intuitive Initiative: may reroll Initiative checks (must use new roll)"
      },
      {
        "type": "rerollRule",
        "scope": "d20",
        "trigger": "nat1",
        "condition": "attack roll, ability check, or saving throw",
        "pillLabel": "Reroll nat 1",
        "rerollKind": "dieThreshold",
        "rerollThreshold": 1,
        "rerollLimit": 1,
        "mustUseNew": true,
        "cadence": "unlimited",
        "traitName": "Prediction"
      },
      {
        "type": "zeroHpStopper",
        "name": "Second Heart",
        "mode": "auto",
        "resourceId": "cerean_second_heart",
        "note": "When reduced to 0 HP (not killed outright), drop to 1 HP instead (1/long rest)."
      },
      {
        "type": "resourcePool",
        "id": "cerean_second_heart",
        "name": "Second Heart",
        "max": 1,
        "recharge": "long"
      },
      {
        "type": "biologyRule",
        "kind": "trance",
        "note": "3-hour sleep long rest; interrupted long rest resumes without restarting (Trance)."
      },
      {
        "type": "contextualNote",
        "surface": "rests",
        "restKind": "long",
        "title": "Trance",
        "text": "Only 3 hours of sleep needed during a long rest (instead of 6); if interrupted, resume without restarting."
      },
      {
        "type": "rerollRule",
        "scope": "initiative",
        "trigger": "initiative",
        "triggerEvent": "onRollInitiative",
        "rerollKind": "checkReroll",
        "rerollLimit": 1,
        "mustUseNew": true,
        "cadence": "unlimited",
        "condition": "reroll the initiative die",
        "pillLabel": "Reroll Initiative",
        "traitName": "Intuitive Initiative"
      }
    ],
    "source": "Player's Handbook",
    "language": "Cerean",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Natural Instinct",
        "kind": "explicitSkills",
        "options": [
          "Nature",
          "Perception"
        ],
        "count": 1,
        "label": "Natural Instinct — Nature or Perception"
      }
    ]
  },
  {
    "name": "Chadra-Fan",
    "size": "Small",
    "speed": 25,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Climb",
        "description": "You have a climbing speed of 25 feet."
      },
      {
        "name": "Keen Hearing and Smell",
        "description": "You have advantage on Wisdom (Perception) checks that involve hearing or smell."
      },
      {
        "name": "Second Heart",
        "description": "When you are reduced to 0 hit points but not killed outright, you can drop to 1 hit point instead. You can't use this feature again until you finish a long rest."
      },
      {
        "name": "Tinker",
        "description": "You have proficiency with tinker's implements. You can use these and spend 1 hour and 100 cr worth of materials to construct a Tiny Device (AC 5, 1 hp). You can take the Use an Object action to have your device cause one of the following effects: create a small explosion, create a repeating loud noise for 1 minute, create smoke for 1 minute, emit an onerous smell for 1 minute. You can maintain a number of these devices up to your proficiency bonus at once, and a device stops functioning after 24 hours away from you. You can dismantle the device to reclaim the materials used to create it."
      },
      {
        "name": "Trance",
        "description": "You only need 3 hours of sleep during a long rest to gain its benefits, instead of 6. Additionally, if your long rest would be interrupted, you only need to complete the long rest instead of restarting it to gain its benefits."
      },
      {
        "name": "Undersized",
        "description": "Your small stature makes it hard for you to wield bigger weapons. You can't use heavy shields. Additionally, you can't use martial weapons with the two-handed property unless it also has the light property, and if a martial weapon has the versatile property, you can only wield it in two hands."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Chadra-Fan. The Chadra-Fan language is characterized as being nasally and squeaky."
      }
    ],
    "languagesText": "Galactic Basic and Chadra-Fan",
    "effects": [
      {
        "type": "speed",
        "mode": "climb",
        "base": 25
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "involving hearing or smell"
      },
      {
        "type": "zeroHpStopper",
        "name": "Second Heart",
        "mode": "auto",
        "resourceId": "chadrafan_second_heart",
        "note": "When reduced to 0 HP (not killed outright), drop to 1 HP instead (1/long rest)."
      },
      {
        "type": "resourcePool",
        "id": "chadrafan_second_heart",
        "name": "Second Heart",
        "max": 1,
        "recharge": "long"
      },
      {
        "type": "proficiency",
        "kind": "tool",
        "target": "Tinker's implements",
        "rank": 1
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "cadence": "unlimited",
        "name": "Tinker (Tiny Device)",
        "summary": "Use an Object: activate a Tiny Device (AC 5, 1 HP; maintain up to {prof}; 1 hr + 100 cr to build) for a small explosion, repeating loud noise (1 minute), smoke (1 minute), or an onerous smell (1 minute).",
        "durationSpec": {
          "anchor": "timed",
          "value": 1,
          "unit": "minute"
        },
        "resolutionKind": "standardAction",
        "targetScope": "none",
        "standardActionId": "useObject",
        "modifiesActions": [
          "Use an Object"
        ]
      },
      {
        "type": "biologyRule",
        "kind": "trance",
        "note": "3-hour sleep long rest; interrupted long rest resumes without restarting (Trance)."
      },
      {
        "type": "contextualNote",
        "surface": "rests",
        "restKind": "long",
        "title": "Trance",
        "text": "Only 3 hours of sleep needed during a long rest (instead of 6); if interrupted, resume without restarting."
      },
      {
        "type": "combatTrait",
        "kind": "undersized",
        "note": "Cannot use heavy shields or non-light two-handed martial weapons; versatile martial weapons require two hands (Undersized)."
      }
    ],
    "source": "Expanded Content",
    "language": "Chadra-Fan",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Chagrian",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Amphibious",
        "description": "You can breathe air and water."
      },
      {
        "name": "Darkvision",
        "description": "You have a keen eyesight, especially in the dark. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Natural Resistance",
        "description": "You have advantage on saving throws against poison, and you have resistance against poison damage (explained in chapter 9)."
      },
      {
        "name": "Swim",
        "description": "You have a swimming speed of 30 feet."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Chagri."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "languagesText": "Galactic Basic and Chagri",
    "resistances": [
      "poison"
    ],
    "effects": [
      {
        "type": "biologyRule",
        "kind": "amphibious",
        "note": "Breathe air and water."
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage",
        "condition": "against poison (Natural Resistance)"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "poison"
      },
      {
        "type": "speed",
        "mode": "swim",
        "base": 30
      }
    ],
    "source": "Expanded Content",
    "language": "Chagri",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Chevin",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Hide",
        "description": "You have a thick hide. While you are unarmored or wearing light armor, your AC is 13 + your Dexterity modifier. Additionally, your thick hide is naturally adapted to both hot and cold climates, as described in chapter 5 of the Dungeon Master's Guide."
      },
      {
        "name": "Keen Hearing",
        "description": "You have advantage on Wisdom (Perception) checks that rely on hearing."
      },
      {
        "name": "Nomadic",
        "description": "You are proficient in Survival."
      },
      {
        "name": "Thick Skull",
        "description": "Your skull is a natural weapon, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d6 kinetic damage."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Chevin. The Chevin language is characterized by grunts and low-pitched rumblings. Chevin typically have deep voices, even when speaking Basic."
      }
    ],
    "naturalArmor": {
      "base": 13,
      "addDex": true,
      "allowLightArmor": true
    },
    "unarmed": {
      "die": 6
    },
    "skills": [
      "Survival"
    ],
    "languagesText": "Galactic Basic and Chevin",
    "effects": [
      {
        "type": "acFormula",
        "label": "Hide (13 + DEX)",
        "base": 13,
        "abilities": [
          "Dexterity"
        ],
        "requiresUnarmored": true,
        "allowLightArmor": true
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "relying on hearing (Keen Hearing)"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Survival",
        "rank": 1
      },
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Thick Skull",
          "die": "1d6",
          "damageType": "kinetic"
        }
      },
      {
        "type": "biologyRule",
        "kind": "climateAdapted",
        "note": "Naturally adapted to both hot and cold climates (Hide)."
      }
    ],
    "source": "Expanded Content",
    "language": "Chevin",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Chironian",
    "size": "Medium",
    "speed": 40,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Cultured",
        "description": "You have proficiency in the Lore skill."
      },
      {
        "name": "Equine Build",
        "description": "Your carrying capacity and the weight you can push, drag, or lift doubles. If it would already double, it instead triples. Additionally, any climb that requires hands and feet is especially difficult for you because of your hooves. When you make such a climb, each foot of movement costs you 4 extra feet, instead of the normal 1 extra foot. Finally, a Medium or smaller creature can ride on your equine back if you allow it. In such a situation, you continue to act independently, not as a controlled mount."
      },
      {
        "name": "Hooves and Horns",
        "description": "Your hooves (and depending on your age, horns) are natural weapons, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d6 kinetic damage."
      },
      {
        "name": "Powerful Charge",
        "description": "If you move at least 10 feet in a straight line before hitting with a melee weapon attack, you can attempt to trip the target prone as part of the same attack. Once you use this trait, you can't use it again until you finish a short or long rest."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Chironan. Chironan is characterized by its soft, melodic sounds."
      }
    ],
    "unarmed": {
      "die": 6
    },
    "skills": [
      "Lore"
    ],
    "languagesText": "Galactic Basic and Chironan",
    "effects": [
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Lore",
        "rank": 1
      },
      {
        "type": "sizeMod",
        "carryMultiplier": 2,
        "note": "Equine Build: 2×/3× carry capacity; hand-and-foot climbs cost +4 ft per ft; Medium-or-smaller rider allowed"
      },
      {
        "type": "speed",
        "mode": "climb",
        "note": "Equine Build: hand-and-foot climbs cost 4 extra feet per foot instead of 1"
      },
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Hooves and Horns",
          "die": "1d6",
          "damageType": "kinetic"
        }
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Powerful Charge",
        "summary": "Move at least 10 ft in a straight line before hitting with a melee weapon attack to attempt to trip the target prone as part of the same attack.",
        "resourceId": "chironian_charge",
        "cadence": "oncePerShortRest",
        "resolutionKind": "targeted",
        "targetScope": "hostile",
        "triggerEvent": "onHit",
        "triggerScope": "meleeWeapon",
        "durationSpec": {
          "anchor": "instant"
        },
        "modifiesActions": [
          "Attack",
          "Grapple & Shove"
        ],
        "riders": [
          {
            "timing": "onHit",
            "condition": "Prone",
            "note": "Attempt to trip the target prone as part of the same melee weapon attack."
          }
        ]
      },
      {
        "type": "resourcePool",
        "id": "chironian_charge",
        "name": "Powerful Charge",
        "max": 1,
        "recharge": "short"
      }
    ],
    "source": "Expanded Content",
    "language": "Chironan",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Chiss",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Martial Proficiency",
        "description": "You have proficiency with light and medium armor as well as the heavy pistol and sniper rifle."
      },
      {
        "name": "Politically Minded",
        "description": "You have proficiency in the Insight skill."
      },
      {
        "name": "Tech Resistance",
        "description": "Growing up around technology leaves an impact on chiss. You have advantage on Dexterity and Intelligence saving throws against tech powers."
      },
      {
        "name": "Superior Darkvision",
        "description": "Your vision can easily cut through darkness. You can see in dim light within 120 feet of you as if it were bright light, and in darkness as if it were dim light. You can’t discern color in darkness, only shades of gray."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic, Cheunh, and your choice of Minnisiat or Sy Bisti. Cheunh is a complex language that is difficult for non-chiss to learn. Chiss take pride in this difficulty. Communications with outsiders are conducted through local trade-languages like Minnisiat or Sy Bisti."
      }
    ],
    "senses": [
      "Darkvision 120 ft"
    ],
    "skills": [
      "Insight"
    ],
    "armorProficiencies": [
      "Light",
      "Medium"
    ],
    "weaponProficiencies": [
      "heavy pistol",
      "sniper rifle"
    ],
    "languagesText": "Galactic Basic, Cheunh, and your choice of Minnisiat or Sy Bisti",
    "effects": [
      {
        "type": "proficiency",
        "kind": "armor",
        "target": "Light Armor",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "armor",
        "target": "Medium Armor",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "Heavy Pistol",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "Sniper Rifle",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Insight",
        "rank": 1
      },
      {
        "type": "saveMod",
        "abilities": [
          "Dexterity",
          "Intelligence"
        ],
        "mode": "advantage",
        "condition": "against tech powers (Tech Resistance)"
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 120
      }
    ],
    "source": "Player's Handbook",
    "language": "Cheunh",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Languages",
        "kind": "languages",
        "options": [
          "Minnisiat",
          "Sy Bisti"
        ],
        "count": 1,
        "label": "Languages — 1 of Minnisiat or Sy Bisti"
      }
    ]
  },
  {
    "name": "Clawdite",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Any one"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Changeling Instincts",
        "description": "You gain proficiency with two of the following skills of your choice: Deception, Intimidation, Insight, and Persuasion"
      },
      {
        "name": "Shapechanger",
        "description": "As an action, you can change your appearance and your voice. You determine the specifics of the changes, including your coloration, hair length, and sex. You can also adjust your height and weight, but not so much that your size changes. You can make yourself appear as a member of another species, though none of your game statistics change. You can't duplicate the appearance of a creature you've never seen, and you must adopt a form that has the same basic arrangement of limbs that you have. Your clothing and equipment aren't changed by this trait. You stay in the new form until you use an action to revert to your true form or until you die."
      },
      {
        "name": "Unsettling Visage",
        "description": "When a creature you can see makes an attack roll against you, you can use your reaction to impose disadvantage on the roll. You must use this feature before knowing whether the attack hits or misses. Using this trait reveals your shapeshifting nature to any creature within 30 feet that can see you. Once you use this trait, you can't use it again until you finish a short or long rest."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic, Clawdite, and one more language of your choice. Clawdite is characterized by its rolling sounds paired with hissing sibilants."
      }
    ],
    "languagesText": "Galactic Basic, Clawdite, and one more language of your choice",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Shapechanger",
        "summary": "Change your appearance and voice (same size and limb arrangement; clothing and equipment unchanged; lasts until you use an action to revert or die).",
        "cadence": "unlimited",
        "durationSpec": {
          "anchor": "permanent"
        },
        "toggleEffect": {
          "name": "Shapechanger",
          "note": "Altered appearance & voice (revert as action or on death)"
        },
        "resolutionKind": "selfToggle",
        "targetScope": "self",
        "traitName": "Shapechanger"
      },
      {
        "type": "actionGrant",
        "zone": "reaction",
        "reactionKind": "standard",
        "name": "Unsettling Visage",
        "summary": "When a creature you can see makes an attack roll against you, impose disadvantage on the roll (before knowing hit or miss; reveals shapeshifting within 30 feet).",
        "resourceId": "clawdite_visage",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "utility",
        "targetScope": "hostile",
        "triggerEvent": "onAttack",
        "reactionPhase": "preDamage",
        "reactionModifierKind": "imposeDisadvantage",
        "singleAttack": true
      },
      {
        "type": "resourcePool",
        "id": "clawdite_visage",
        "name": "Unsettling Visage",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "contextualNote",
        "surface": "skills",
        "skills": [
          "Deception"
        ],
        "title": "Shapechanger",
        "pillLabel": "Altered appearance & voice",
        "text": "Altered appearance and voice (same size and limb arrangement; clothing and equipment unchanged; revert as an action or on death).",
        "when": {
          "activeEffect": "Shapechanger"
        }
      }
    ],
    "source": "Expanded Content",
    "language": "Clawdite",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Changeling Instincts",
        "kind": "explicitSkills",
        "options": [
          "Deception",
          "Intimidation",
          "Insight",
          "Persuasion"
        ],
        "count": 2,
        "label": "Changeling Instincts — 2 skills (Deception, Intimidation, Insight, or Persuasion)"
      },
      {
        "traitName": "Languages",
        "kind": "languages",
        "count": 1,
        "label": "Languages — 1 extra language"
      }
    ],
    "extraLanguages": 1
  },
  {
    "name": "Codru-Ji",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Four-Armed",
        "description": "Codru-Ji have four arms which they can use independently of one another. You can only gain the benefit of items held by two of your arms at any given time, and once per round you can switch which arms you are benefiting from (no action required)."
      },
      {
        "name": "Hide",
        "description": "You have a thick hide. While you are unarmored or wearing light armor, your AC is 12 + your Dexterity modifier."
      },
      {
        "name": "Keen Hearing",
        "description": "You have advantage on Wisdom (Perception) checks that rely on hearing."
      },
      {
        "name": "Natural Grappler",
        "description": "Whenever you make a Strength (Athletics) check to grapple you are considered to have expertise in the Athletics skill."
      },
      {
        "name": "Trance",
        "description": "You only need 3 hours of sleep during a long rest to gain its benefits, instead of 6. Additionally, if your long rest would be interrupted, you only need to complete the long rest instead of restarting it to gain its benefits."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Codruese, which has a solemn and stately cadence to it."
      }
    ],
    "naturalArmor": {
      "base": 12,
      "addDex": true,
      "allowLightArmor": true
    },
    "languagesText": "Galactic Basic and Codruese",
    "effects": [
      {
        "type": "combatTrait",
        "kind": "fourArmed",
        "cadence": "oncePerRound",
        "note": "Four arms (benefit from 2 at a time; once per round free switch)"
      },
      {
        "type": "acFormula",
        "label": "Hide (12 + DEX)",
        "base": 12,
        "abilities": [
          "Dexterity"
        ],
        "requiresUnarmored": true,
        "allowLightArmor": true
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "relying on hearing (Keen Hearing)"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Athletics"
        ],
        "mode": "expertise",
        "condition": "grappling (Natural Grappler)",
        "modifiesActions": [
          "Grapple & Shove"
        ]
      },
      {
        "type": "biologyRule",
        "kind": "trance",
        "note": "3-hour sleep long rest; interrupted long rest resumes without restarting (Trance)."
      },
      {
        "type": "contextualNote",
        "surface": "rests",
        "restKind": "long",
        "title": "Trance",
        "text": "Only 3 hours of sleep needed during a long rest (instead of 6); if interrupted, resume without restarting."
      }
    ],
    "source": "Expanded Content",
    "language": "Codruese",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Colicoid",
    "size": "Medium",
    "speed": 25,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Strength",
            "Constitution"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Acute Senses",
        "description": "You have proficiency in the Perception skill."
      },
      {
        "name": "Cannibalize",
        "description": "If you spend at least 1 minute devouring the corpse of a beast or humanoid, you gain temporary hit points equal to your Constitution modifier (minimum of one). Once you've used this feature, you must complete a short or long rest before you can use it again."
      },
      {
        "name": "Closed Mind",
        "description": "Colicoid brains have an unusual composition which gives them a natural defense against the Force. You have advantage on Wisdom and Charisma saving throws against force powers."
      },
      {
        "name": "Defensive Ball",
        "description": "You are able to curl into a rolling ball for extra protection. When you take the Dash action while you aren't wielding a shield, you gain a bonus to AC equal to half your proficiency bonus until the start of your next turn."
      },
      {
        "name": "Natural Armor",
        "description": "Due to your carapace and the shape of your body, you are ill-suited to wearing armor. Your carapace provides ample protection, however; it gives you a base AC of 17 (your Dexterity modifier doesn't affect this number). You gain no benefit from wearing armor, but if you are using a shield, you can apply the shield's bonus as normal."
      },
      {
        "name": "Stinger",
        "description": "Your stinger is a natural weapon, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d4 kinetic damage."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Colicoid. The Colicoid language uses sounds produced by the antennae and jointed legs of the colicoids, including humming sounds and clicks, which makes it difficult for other species to speak."
      }
    ],
    "naturalArmor": {
      "base": 17,
      "addDex": false,
      "allowLightArmor": false,
      "noArmorBenefit": true
    },
    "unarmed": {
      "die": 4
    },
    "skills": [
      "Perception"
    ],
    "languagesText": "Galactic Basic and Colicoid",
    "effects": [
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Perception",
        "rank": 1
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Cannibalize",
        "summary": "Spend 1 minute devouring a beast or humanoid corpse to gain {conModMin1} temporary HP.",
        "resourceId": "colicoid_cannibalize",
        "effect": "applyTempHPCon",
        "cadence": "oncePerShortRest",
        "resolutionKind": "utility",
        "targetScope": "self",
        "durationSpec": {
          "anchor": "instant"
        },
        "damage": {
          "formula": "{conModMin1}",
          "kind": "tempHP"
        }
      },
      {
        "type": "resourcePool",
        "id": "colicoid_cannibalize",
        "name": "Cannibalize",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "saveMod",
        "abilities": [
          "Wisdom",
          "Charisma"
        ],
        "mode": "advantage",
        "condition": "against force powers (Closed Mind)"
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Defensive Ball",
        "summary": "On Dash without wielding a shield, gain +{halfProf} AC until the start of your next turn.",
        "blockedByShield": true,
        "toggleEffect": {
          "name": "Defensive Ball",
          "note": "+{halfProf} AC (no shield)"
        },
        "durationSpec": {
          "anchor": "startOfOwnNextTurn"
        },
        "cadence": "unlimited",
        "resolutionKind": "selfToggle",
        "targetScope": "self",
        "modifiesActions": [
          "Dash"
        ],
        "traitName": "Defensive Ball"
      },
      {
        "type": "acBonus",
        "label": "Defensive Ball",
        "formula": "halfProf",
        "when": {
          "activeEffect": "Defensive Ball",
          "noShield": true
        }
      },
      {
        "type": "acFormula",
        "label": "Natural Armor (17)",
        "base": 17,
        "abilities": [],
        "requiresUnarmored": true,
        "allowShield": true,
        "noArmorBenefit": true
      },
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Stinger",
          "die": "1d4",
          "damageType": "kinetic"
        }
      },
      {
        "type": "crossFeatureTrigger",
        "triggerOn": [
          "Dash"
        ],
        "triggerWhen": "onUse",
        "kind": "prompt",
        "label": "Defensive Ball",
        "prompt": "Curl into Defensive Ball (+{halfProf} AC until start of next turn; requires no shield)?",
        "note": "On Dash without a shield, gain +{halfProf} AC until the start of your next turn.",
        "when": {
          "noShield": true
        }
      }
    ],
    "source": "Expanded Content",
    "language": "Colicoid",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Culisetto",
    "size": "Small",
    "speed": 25,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Cannibalize",
        "description": "If you spend at least 1 minute devouring the corpse of a beast or humanoid, you gain temporary hit points equal to your Constitution modifier. Once you've used this feature, you must complete a short or long rest before you can use it again."
      },
      {
        "name": "Climb",
        "description": "You have a climbing speed of 25 feet."
      },
      {
        "name": "Compound Eyes",
        "description": "Whenever you make a Wisdom (Perception) check related to sight, you are considered to have expertise in the Perception skill."
      },
      {
        "name": "Powerful Leap",
        "description": "If you jump at least 10 feet in a straight line before hitting with a melee weapon attack, you can attempt to trip the target as part of the same attack. Once you use this trait, you can't use it again until you finish a short or long rest."
      },
      {
        "name": "Prehensile Feet",
        "description": "You have supreme control over your feet and can use them to manipulate objects as well as your hands."
      },
      {
        "name": "Strong-Legged",
        "description": "When you make a long jump, you can cover a number of feet up to twice your Strength score. When you make a high jump, you can leap a number of feet up into the air equal to 3 + twice your Strength modifier."
      },
      {
        "name": "Surprise Attack",
        "description": "If you surprise a creature and hit it with an attack on your first turn in combat, the attack deals an extra 2d6 damage to it. You can use this trait only once per combat."
      },
      {
        "name": "Torpor",
        "description": "You only need 3 hours of sleep during a long rest to gain its benefits, instead of 6. Additionally, if your long rest would be interrupted, you only need to complete the long rest instead of restarting it to gain its benefits."
      },
      {
        "name": "Undersized",
        "description": "Your small stature makes it hard for you to wield bigger weapons. You can't use heavy shields or martial weapons with the two-handed property unless it has the light property, and if a martial weapon has the versatile property, you can only wield it in two hands."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Culisetto. Culisetto is composed of high pitched whines made from the snout."
      }
    ],
    "languagesText": "Galactic Basic and Culisetto",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Cannibalize",
        "summary": "Spend 1 minute devouring a beast or humanoid corpse to gain {conModMin1} temporary HP.",
        "resourceId": "culisetto_cannibalize",
        "effect": "applyTempHPCon",
        "cadence": "oncePerShortRest",
        "resolutionKind": "utility",
        "targetScope": "self",
        "durationSpec": {
          "anchor": "instant"
        },
        "damage": {
          "formula": "{conModMin1}",
          "kind": "tempHP"
        }
      },
      {
        "type": "resourcePool",
        "id": "culisetto_cannibalize",
        "name": "Cannibalize",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "speed",
        "mode": "climb",
        "base": 25,
        "jumpMultiplier": 2
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "expertise",
        "condition": "related to sight (Compound Eyes)"
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Powerful Leap",
        "summary": "Jump at least 10 ft in a straight line before hitting with a melee weapon attack to attempt to trip the target as part of the same attack.",
        "resourceId": "culisetto_leap",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "targeted",
        "targetScope": "hostile",
        "triggerEvent": "onHit",
        "triggerScope": "meleeWeapon",
        "modifiesActions": [
          "Attack",
          "Grapple & Shove"
        ],
        "riders": [
          {
            "timing": "onHit",
            "condition": "Prone",
            "note": "Attempt to trip the target prone as part of the same melee weapon attack."
          }
        ]
      },
      {
        "type": "resourcePool",
        "id": "culisetto_leap",
        "name": "Powerful Leap",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Surprise Attack",
        "summary": "Once per combat, deal an extra 2d6 damage on your first-turn hit against a surprised creature.",
        "resolutionKind": "targeted",
        "targetScope": "hostile",
        "triggerEvent": "onHit",
        "cadence": "unlimited",
        "durationSpec": {
          "anchor": "instant"
        },
        "damage": {
          "diceCount": 2,
          "dieSize": 6,
          "damageType": "weapon",
          "kind": "damage",
          "doublesOnCrit": true
        }
      },
      {
        "type": "combatTrait",
        "kind": "surpriseAttack",
        "note": "Surprise Attack: +2d6 damage on first-turn hit against a surprised creature (1/combat)."
      },
      {
        "type": "biologyRule",
        "kind": "trance",
        "note": "Torpor (3-hour sleep long rest; interrupted long rest resumes without restarting); prehensile feet."
      },
      {
        "type": "contextualNote",
        "surface": "rests",
        "restKind": "long",
        "title": "Torpor",
        "text": "Only 3 hours of sleep needed during a long rest (instead of 6); if interrupted, resume without restarting."
      },
      {
        "type": "combatTrait",
        "kind": "undersized",
        "note": "Cannot use heavy shields or non-light two-handed martial weapons; versatile martial weapons require two hands (Undersized)."
      },
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Strong-Legged",
        "text": "Long jump up to {strScore2x} ft; high jump up to {highJump2x} ft."
      }
    ],
    "source": "Expanded Content",
    "language": "Culisetto",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Dashade",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Claws",
        "description": "Your claws are natural weapons, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d6 kinetic damage."
      },
      {
        "name": "Force Contention",
        "description": "Due to their unique physiology, dashade hardiness allows them to overcome use of the Force. You have advantage on Strength and Constitution saving throws against force powers."
      },
      {
        "name": "Heat Dissipation",
        "description": "Whenever you make a Dexterity (Stealth) check to avoid detection by electronic sensors and cameras, you are considered to have expertise in the Stealth skill."
      },
      {
        "name": "Menacing",
        "description": "You gain proficiency in the Intimidation skill."
      },
      {
        "name": "Radiation Resistant",
        "description": "Dashade are naturally able to resist radiation. You have resistance to necrotic damage."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Dashadi. Dashadi is characterized by its low pitch and elongated growls."
      }
    ],
    "unarmed": {
      "die": 6
    },
    "resistances": [
      "necrotic"
    ],
    "skills": [
      "Intimidation"
    ],
    "languagesText": "Galactic Basic and Dashadi",
    "effects": [
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Claws",
          "die": "1d6",
          "damageType": "kinetic"
        }
      },
      {
        "type": "saveMod",
        "abilities": [
          "Strength",
          "Constitution"
        ],
        "mode": "advantage",
        "condition": "against force powers (Force Contention)"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Stealth"
        ],
        "mode": "expertise",
        "condition": "avoiding detection by electronic sensors and cameras (Heat Dissipation)"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Intimidation",
        "rank": 1
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "necrotic"
      }
    ],
    "source": "Expanded Content",
    "language": "Dashadi",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Defel",
    "size": "Small",
    "speed": 25,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Claws",
        "description": "Your claws are a natural weapon, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d4 kinetic damage and have the finesse property."
      },
      {
        "name": "Darkvision",
        "description": "You have a keen eyesight, especially in the dark. You can see in dim light within 120 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Hidden Step",
        "description": "As a bonus action, you can turn invisible until the start of your next turn or until you attack, make a damage roll, or force someone to make a saving throw. Once you've used this trait, you can't use it again until you finish a short or long rest."
      },
      {
        "name": "Miners",
        "description": "You have proficiency in scavenging kits."
      },
      {
        "name": "Sunlight Sensitivity",
        "description": "You have disadvantage on attack rolls and on Wisdom (Perception) checks that rely on sight when you, the target of your attack, or whatever you are trying to perceive is in direct sunlight."
      },
      {
        "name": "Sneaky",
        "description": "You are proficient in the Stealth skill."
      },
      {
        "name": "Surprise Attack",
        "description": "If you surprise a creature and hit it with an attack on your first turn in combat, the attack deals an extra 2d6 damage to it. You can use this trait only once per combat."
      },
      {
        "name": "Undersized",
        "description": "Your small stature makes it hard for you to wield bigger weapons. You can't use heavy shields. Additionally, you can't use martial weapons with the two-handed property unless it also has the light property, and if a martial weapon has the versatile property, you can only wield it in two hands."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Defel. Most defel refuse to speak Galactic Basic while on their home planet of Af'El unless they have a specific need for it."
      }
    ],
    "senses": [
      "Darkvision 120 ft"
    ],
    "unarmed": {
      "die": 4,
      "finesse": true
    },
    "languagesText": "Galactic Basic and Defel",
    "effects": [
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Claws",
          "die": "1d4",
          "damageType": "kinetic",
          "finesse": true
        }
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 120
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Hidden Step",
        "summary": "Bonus action: turn invisible until start of next turn or until you attack, make a damage roll, or force a saving throw.",
        "resourceId": "defel_hidden_step",
        "effect": "Invisible",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "startOfOwnNextTurn"
        },
        "resolutionKind": "selfToggle",
        "targetScope": "self"
      },
      {
        "type": "resourcePool",
        "id": "defel_hidden_step",
        "name": "Hidden Step",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "proficiency",
        "kind": "tool",
        "target": "Scavenging kit",
        "rank": 1
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "disadvantage",
        "condition": "relying on sight in direct sunlight (Sunlight Sensitivity)"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Stealth",
        "rank": 1
      },
      {
        "type": "combatTrait",
        "kind": "surpriseAttack",
        "note": "Surprise Attack: +2d6 damage on first-turn hit against a surprised creature (1/combat)"
      },
      {
        "type": "combatTrait",
        "kind": "undersized",
        "note": "Cannot use heavy shields or non-light two-handed martial weapons; versatile martial weapons require two hands (Undersized)."
      },
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Sunlight Sensitivity",
        "text": "Disadvantage on attack rolls when you or your target is in direct sunlight."
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Surprise Attack",
        "summary": "First turn vs surprised creature: deal +2d6 extra damage on hit (1/combat).",
        "resolutionKind": "targeted",
        "targetScope": "hostile",
        "triggerEvent": "onHit",
        "cadence": "unlimited",
        "durationSpec": {
          "anchor": "instant"
        },
        "damage": {
          "diceCount": 2,
          "dieSize": 6,
          "damageType": "weapon",
          "kind": "damage",
          "doublesOnCrit": true
        }
      },
      {
        "type": "biologyRule",
        "kind": "sunlightSensitivity",
        "note": "Disadvantage on attack rolls and sight-based Perception checks in direct sunlight (Sunlight Sensitivity)."
      }
    ],
    "skills": [
      "Stealth"
    ],
    "source": "Expanded Content",
    "language": "Defel",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Devaronian",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Curiosity",
        "description": "You have proficiency with Survival or Investigation (your choice)."
      },
      {
        "name": "Heat Adaptation",
        "description": "You have advantage on Constitution saving throws made to avoid exhaustion due to extreme heat."
      },
      {
        "name": "Jungle Dweller",
        "description": "Growing up in the jungles of Devaron has left an impact. You don’t treat jungle terrain as difficult terrain."
      },
      {
        "name": "Silver Tongue",
        "description": "You have proficiency with Deception or Persuasion (your choice)."
      },
      {
        "name": "Tech Resistance",
        "description": "Growing up around technology leaves an impact on devaronians. You have advantage on Dexterity and Intelligence saving throws against tech powers."
      },
      {
        "name": "Two Livered",
        "description": "Devaronians have two livers, which makes them adept at filtering toxins. You have advantage on saving throws against poison, and you have resistance against poison damage (explained in chapter 9)."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Devaronese. Devaronese is characterized by grunts and grumbles. It is rare to hear a Devaronian speak it anywhere other than their homeworld of Devaron."
      }
    ],
    "languagesText": "Galactic Basic and Devaronese",
    "resistances": [
      "poison"
    ],
    "effects": [
      {
        "type": "saveMod",
        "abilities": [
          "Constitution"
        ],
        "mode": "advantage",
        "condition": "avoiding exhaustion due to extreme heat (Heat Adaptation)"
      },
      {
        "type": "speed",
        "mode": "walk",
        "ignoreDifficultTerrain": "jungle",
        "note": "Ignore jungle difficult terrain (Jungle Dweller)"
      },
      {
        "type": "saveMod",
        "abilities": [
          "Dexterity",
          "Intelligence"
        ],
        "mode": "advantage",
        "condition": "against tech powers (Tech Resistance)"
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage",
        "condition": "against poison (Two Livered)"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "poison"
      }
    ],
    "source": "Player's Handbook",
    "language": "Devaronese",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Curiosity",
        "kind": "explicitSkills",
        "options": [
          "Survival",
          "Investigation"
        ],
        "count": 1,
        "label": "Curiosity — Survival or Investigation"
      },
      {
        "traitName": "Silver Tongue",
        "kind": "explicitSkills",
        "options": [
          "Deception",
          "Persuasion"
        ],
        "count": 1,
        "label": "Silver Tongue — Deception or Persuasion"
      }
    ]
  },
  {
    "name": "Diathim",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Type",
        "description": "Your creature type is both aberration and humanoid."
      },
      {
        "name": "Celestial Physiology",
        "description": "You can survive for one day within the vacuum of space."
      },
      {
        "name": "Enthralling Hypnosis",
        "description": "You can use your psychic aura to influence individuals of both sexes. Whenever you roll a 1 on a Charisma (Persuasion) check, you can reroll the die and must use the new roll. Additionally, once per short or long rest, you can treat a d20 roll of 9 or lower on a Charisma check as a 10. This feature has no effect on droids or constructs."
      },
      {
        "name": "Flight",
        "description": "You have a flying speed equal to your walking speed. While wearing medium or heavy armor, your flying speed is reduced by half."
      },
      {
        "name": "Fragile",
        "description": "Diathim are too weak to pack much of a punch. You have disadvantage on Strength saving throws, and when determining your bonus to attack and damage rolls for weapon attacks using Strength, you can't add more than +3."
      },
      {
        "name": "Luminescent Aura",
        "description": "Starting at 3rd level, you can use your action to amplify your radiant aura, causing a searing light to radiate from you. Your transformation lasts for 1 minute or until you end it as a bonus action. During it, you shed bright light in a 10-foot radius and dim light for an additional 10 feet, and at the end of each of your turns, you and each creature within 10 feet of you take psychic damage equal to half your level (rounded up). In addition, once on each of your turns, you can deal extra psychic damage to one target when you deal damage to it with an attack or a power. The extra psychic damage equals your level."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and one extra language of your choice."
      }
    ],
    "languagesText": "Galactic Basic and one extra language of your choice",
    "effects": [
      {
        "type": "biologyRule",
        "kind": "spaceSurvival",
        "note": "Creature type is both aberration and humanoid; survive for 1 day in the vacuum of space (Celestial Physiology)."
      },
      {
        "type": "rerollRule",
        "scope": "skill",
        "trigger": "nat1",
        "condition": "Persuasion checks (no effect on droids or constructs)",
        "skills": [
          "Persuasion"
        ],
        "rerollKind": "checkReroll",
        "rerollThreshold": 1,
        "rerollLimit": 1,
        "mustUseNew": true,
        "cadence": "unlimited",
        "traitName": "Enthralling Hypnosis"
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Enthralling Hypnosis",
        "summary": "Treat a d20 roll of 9 or lower on a Charisma check as a 10 (no effect on droids or constructs).",
        "resourceId": "diathim_hypnosis_floor",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "utility",
        "targetScope": "self"
      },
      {
        "type": "resourcePool",
        "id": "diathim_hypnosis_floor",
        "name": "Enthralling Hypnosis",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "speed",
        "mode": "fly",
        "base": "walk",
        "armorHalved": true,
        "note": "Flying speed halved in medium or heavy armor"
      },
      {
        "type": "saveMod",
        "abilities": [
          "Strength"
        ],
        "mode": "disadvantage"
      },
      {
        "type": "combatTrait",
        "kind": "fragile",
        "note": "Maximum +3 Strength bonus to weapon attack and damage rolls (Fragile)."
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Luminescent Aura",
        "summary": "Level 3+ Action (1 minute, end as bonus action): shed 10-ft bright light + 10-ft dim light; at the end of each of your turns, you and each creature within 10 feet take {ceilHalfLevel} psychic damage; once per turn deal +{level} extra psychic damage on an attack or power hit.",
        "when": {
          "minLevel": 3
        },
        "resourceId": "diathim_luminescent_aura",
        "cadence": "oncePerLongRest",
        "durationSpec": {
          "anchor": "timed",
          "value": 1,
          "unit": "minute"
        },
        "toggleEffect": {
          "name": "Luminescent Aura",
          "note": "10-ft bright / +10-ft dim light · 1/turn +{level} psychic on hit"
        },
        "turnTriggers": [
          {
            "timing": "endOfTurn",
            "actor": "self",
            "kind": "damage",
            "formula": "{ceilHalfLevel}",
            "note": "You and each creature within 10 feet take {ceilHalfLevel} psychic damage."
          }
        ],
        "resolutionKind": "selfToggle",
        "targetScope": "self",
        "auraRadius": "10 ft.",
        "aoe": {
          "shape": "radius",
          "size": 10,
          "origin": "self"
        },
        "damage": {
          "formula": "{ceilHalfLevel}",
          "damageType": "psychic",
          "kind": "damage"
        },
        "traitName": "Luminescent Aura"
      },
      {
        "type": "resourcePool",
        "id": "diathim_luminescent_aura",
        "name": "Luminescent Aura",
        "max": 1,
        "recharge": "long",
        "when": {
          "minLevel": 3
        }
      },
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Luminescent Aura",
        "pillLabel": "+{level} psychic (1/turn)",
        "text": "Once per turn deal +{level} extra psychic damage to one target on an attack or power hit; shed 10-ft bright light + 10-ft dim light.",
        "when": {
          "activeEffect": "Luminescent Aura",
          "minLevel": 3
        }
      },
      {
        "type": "attackDamageMod",
        "scope": "all",
        "alsoAppliesToPowers": true,
        "extraDamageFormula": "{level}",
        "damageType": "psychic",
        "cadence": "oncePerTurn",
        "label": "Luminescent Aura",
        "note": "Once per turn deal +{level} extra psychic damage to one target on an attack or power hit.",
        "when": {
          "activeEffect": "Luminescent Aura",
          "minLevel": 3
        }
      }
    ],
    "source": "Expanded Content",
    "language": "Galactic Basic",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Languages",
        "kind": "languages",
        "count": 1,
        "label": "Languages — 1 extra language"
      }
    ],
    "extraLanguages": 1
  },
  {
    "name": "Dowutin, Young",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Claws",
        "description": "Your claws are natural weapons, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d4 kinetic damage."
      },
      {
        "name": "Hide",
        "description": "You have a thick hide. While you are unarmored or wearing light armor, your AC is 13 + your Dexterity modifier. Additionally, you have advantage on Constitution saving throws made to avoid exhaustion due to extreme cold."
      },
      {
        "name": "Hunter",
        "description": "You have proficiency in the Survival skill."
      },
      {
        "name": "Keen Hearing and Smell",
        "description": "You have advantage on Wisdom (Perception) checks that involve hearing or smell."
      },
      {
        "name": "Powerful Build",
        "description": "Your carrying capacity and the weight you can push, drag, or lift doubles. If it would already double, it instead triples."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Dowuta. Dowuta consists of deep, booming vocalizations and is considered difficult for members of other species to emulate."
      }
    ],
    "naturalArmor": {
      "base": 13,
      "addDex": true,
      "allowLightArmor": true
    },
    "unarmed": {
      "die": 4
    },
    "skills": [
      "Survival"
    ],
    "languagesText": "Galactic Basic and Dowuta",
    "effects": [
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Claws",
          "die": "1d4",
          "damageType": "kinetic"
        }
      },
      {
        "type": "acFormula",
        "label": "Hide (13 + DEX)",
        "base": 13,
        "abilities": [
          "Dexterity"
        ],
        "requiresUnarmored": true,
        "allowLightArmor": true
      },
      {
        "type": "saveMod",
        "abilities": [
          "Constitution"
        ],
        "mode": "advantage",
        "condition": "avoiding exhaustion due to extreme cold (Hide)"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Survival",
        "rank": 1
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "involving hearing or smell (Keen Hearing and Smell)"
      },
      {
        "type": "sizeMod",
        "carryMultiplier": 2,
        "note": "Powerful Build: doubles carrying capacity (triples if already doubled)"
      }
    ],
    "source": "Expanded Content",
    "language": "Dowuta",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Draethos",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Strength"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Darkvision",
        "description": "You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Telepathy",
        "description": "You can communicate telepathically with creatures within 30 feet of you. You must share a language with the target in order to communicate in this way."
      },
      {
        "name": "Way of the Warrior",
        "description": "You have proficiency with light and medium armor as well as vibroblades and vibroswords."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Draethos. Draethos is characterized by its flurry of cacophonous sighs and clicks."
      }
    ],
    "senses": [
      "Darkvision 60 ft",
      "Telepathy 30 ft"
    ],
    "armorProficiencies": [
      "Light",
      "Medium"
    ],
    "weaponProficiencies": [
      "vibroblade",
      "vibrosword"
    ],
    "languagesText": "Galactic Basic and Draethos",
    "effects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "sense",
        "kind": "telepathy",
        "range": 30,
        "note": "Must share a language with the target"
      },
      {
        "type": "proficiency",
        "kind": "armor",
        "target": "Light Armor",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "armor",
        "target": "Medium Armor",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "Vibroblade",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "Vibrosword",
        "rank": 1
      }
    ],
    "source": "Expanded Content",
    "language": "Draethos",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Droid, Class I",
    "size": "Medium",
    "speed": 25,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom",
            "Charisma"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Type",
        "description": "Your creature type is droid."
      },
      {
        "name": "Armor Integration",
        "description": "You can not wear armor, but you can have the armor professionally integrated into your chassis over the course of a long rest. This work must be done by someone proficient with astrotech's implements. You must be proficient in armor in order to have it integrated."
      },
      {
        "name": "Droid Resistances",
        "description": "You are resistant to necrotic, poison, and psychic damage, and are immune to poison and disease."
      },
      {
        "name": "Droid Systems",
        "description": "You do not need to eat, drink, or breathe. Additionally, you no longer require a tech focus to cast tech powers."
      },
      {
        "name": "Droid Vulnerabilities",
        "description": "You are vulnerable to ion damage. Additionally, you have disadvantage on saving throws against effects that would deal ion or lightning damage."
      },
      {
        "name": "Force-Insensitive",
        "description": "While droids can be manipulated by many force powers, they can not sense the Force. You can not use force powers or take levels in forcecasting classes."
      },
      {
        "name": "Knowledge Protocol",
        "description": "You have proficiency in two Intelligence, Wisdom, or Charisma skills of your choice."
      },
      {
        "name": "Maintenance Mode",
        "description": "Rather than sleep, you must spend 3 hours performing routine maintenance during a long rest to gain its benefits, during which you have disadvantage on Wisdom (Perception) checks. Additionally, if your long rest would be interrupted, you only need to complete the long rest instead of restarting it."
      },
      {
        "name": "Rapid Reconstruction",
        "description": "You are built with internal repair mechanisms. As a bonus action, you can choose to spend one of your Hit Dice to recover hit points."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and one language of your choice. You can understand spoken and written Binary, but you can not speak it."
      }
    ],
    "resistances": [
      "necrotic",
      "poison",
      "psychic"
    ],
    "immunities": [
      "Poisoned",
      "Diseased"
    ],
    "languagesText": "Galactic Basic and one language of your choice; understands Binary",
    "vulnerabilities": [
      "ion"
    ],
    "effects": [
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "necrotic"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "poison"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "psychic"
      },
      {
        "type": "conditionImmunity",
        "condition": "Poisoned",
        "mode": "immune"
      },
      {
        "type": "conditionImmunity",
        "condition": "Diseased",
        "mode": "immune"
      },
      {
        "type": "defense",
        "kind": "vulnerability",
        "damageType": "ion"
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "disadvantage",
        "condition": "against effects dealing ion or lightning damage (Droid Vulnerabilities)"
      },
      {
        "type": "castingRestriction",
        "kind": "forceInsensitive",
        "note": "Cannot use force powers or take levels in forcecasting classes (Force-Insensitive)."
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Rapid Reconstruction",
        "cadence": "unlimited",
        "summary": "Bonus action: spend 1 Hit Die to recover hit points.",
        "effect": "spendHitDie",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "utility",
        "targetScope": "self",
        "cost": {
          "pool": "hitDice",
          "amount": 1
        }
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "disadvantage",
        "condition": "during 3-hour Maintenance Mode"
      },
      {
        "type": "contextualNote",
        "surface": "rests",
        "restKind": "long",
        "title": "Maintenance Mode",
        "text": "Spend 3 hours performing routine maintenance during a long rest (disadvantage on Wisdom (Perception) checks); if interrupted, resume without restarting."
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Droid Systems",
        "text": "You do not require a tech focus to cast tech powers."
      },
      {
        "type": "biologyRule",
        "kind": "droid",
        "note": "Creature type is droid; no eat, drink, or breathe; no tech focus required; armor must be integrated over a long rest with astrotech's implements."
      }
    ],
    "extraLanguages": 1,
    "source": "Player's Handbook",
    "language": "Galactic Basic",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Languages",
        "kind": "languages",
        "count": 1,
        "label": "Languages — 1 extra language"
      },
      {
        "traitName": "Knowledge Protocol",
        "kind": "mentalSkills",
        "count": 2,
        "label": "Knowledge Protocol — 2 Intelligence, Wisdom, or Charisma skills"
      }
    ]
  },
  {
    "name": "Droid, Class II",
    "size": "Small",
    "speed": 25,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Dexterity",
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Type",
        "description": "Your creature type is droid."
      },
      {
        "name": "Armor Integration",
        "description": "You can not wear armor, but you can have the armor professionally integrated into your chassis over the course of a long rest. This work must be done by someone proficient with astrotech's implements. You must be proficient in armor in order to have it integrated."
      },
      {
        "name": "Droid Resistances",
        "description": "You are resistant to necrotic, poison, and psychic damage, and are immune to poison and disease."
      },
      {
        "name": "Droid Systems",
        "description": "You do not need to eat, drink, or breathe. Additionally, you no longer require a tech focus to cast tech powers."
      },
      {
        "name": "Droid Vulnerabilities",
        "description": "You are vulnerable to ion damage. Additionally, you have disadvantage on saving throws against effects that would deal ion or lightning damage."
      },
      {
        "name": "Force-Insensitive",
        "description": "While droids can be manipulated by many force powers, they can not sense the Force. You can not use force powers or take levels in forcecasting classes."
      },
      {
        "name": "Integrated Engineering",
        "description": "You have proficiency in one specialist's kit of your choice. The chosen kit is integrated into your chassis, and can not be removed while you are conscious."
      },
      {
        "name": "Maintenance Mode",
        "description": "Rather than sleep, you must spend 3 hours performing routine maintenance during a long rest to gain its benefits, during which you have disadvantage on Wisdom (Perception) checks. Additionally, if your long rest would be interrupted, you only need to complete the long rest instead of restarting it."
      },
      {
        "name": "Rapid Reconstruction",
        "description": "You are built with internal repair mechanisms. As a bonus action, you can choose to spend one of your Hit Dice to recover hit points."
      },
      {
        "name": "Skill Protocol",
        "description": "You have proficiency in two skills of your choice."
      },
      {
        "name": "Undersized",
        "description": "Your small stature makes it hard for you to wield bigger weapons. You can't use heavy shields. Additionally, you can't use martial weapons with the two-handed property unless it also has the light property, and if a martial weapon has the versatile property, you can only wield it in two hands."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Binary. You can understand spoken and written Galactic Basic and one language of your choice, but you can not speak them."
      }
    ],
    "resistances": [
      "necrotic",
      "poison",
      "psychic"
    ],
    "immunities": [
      "Poisoned",
      "Diseased"
    ],
    "languagesText": "Binary; understands Galactic Basic and one language of your choice",
    "vulnerabilities": [
      "ion"
    ],
    "effects": [
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "necrotic"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "poison"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "psychic"
      },
      {
        "type": "conditionImmunity",
        "condition": "Poisoned",
        "mode": "immune"
      },
      {
        "type": "conditionImmunity",
        "condition": "Diseased",
        "mode": "immune"
      },
      {
        "type": "defense",
        "kind": "vulnerability",
        "damageType": "ion"
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "disadvantage",
        "condition": "against effects dealing ion or lightning damage (Droid Vulnerabilities)"
      },
      {
        "type": "castingRestriction",
        "kind": "forceInsensitive",
        "note": "Cannot use force powers or take levels in forcecasting classes (Force-Insensitive)."
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Rapid Reconstruction",
        "cadence": "unlimited",
        "summary": "Bonus action: spend 1 Hit Die to recover hit points.",
        "effect": "spendHitDie",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "utility",
        "targetScope": "self",
        "cost": {
          "pool": "hitDice",
          "amount": 1
        }
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "disadvantage",
        "condition": "during 3-hour Maintenance Mode"
      },
      {
        "type": "contextualNote",
        "surface": "rests",
        "restKind": "long",
        "title": "Maintenance Mode",
        "text": "Spend 3 hours performing routine maintenance during a long rest (disadvantage on Wisdom (Perception) checks); if interrupted, resume without restarting."
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Droid Systems",
        "text": "You do not require a tech focus to cast tech powers."
      },
      {
        "type": "biologyRule",
        "kind": "droid",
        "note": "Creature type is droid; no eat, drink, or breathe; no tech focus required; armor must be integrated over a long rest with astrotech's implements."
      },
      {
        "type": "combatTrait",
        "kind": "undersized",
        "note": "Cannot use heavy shields or non-light two-handed martial weapons; versatile martial weapons require two hands (Undersized)."
      }
    ],
    "extraLanguages": 1,
    "source": "Player's Handbook",
    "language": "Binary",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Languages",
        "kind": "languages",
        "count": 1,
        "label": "Languages — 1 extra language"
      },
      {
        "traitName": "Integrated Engineering",
        "kind": "specialistKit",
        "count": 1,
        "label": "Integrated Engineering — 1 specialist's kit"
      },
      {
        "traitName": "Skill Protocol",
        "kind": "skills",
        "count": 2,
        "label": "Skill Protocol — 2 skills"
      }
    ]
  },
  {
    "name": "Droid, Class III",
    "size": "Medium",
    "speed": 25,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Intelligence",
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Type",
        "description": "Your creature type is droid."
      },
      {
        "name": "Armor Integration",
        "description": "You can not wear armor, but you can have the armor professionally integrated into your chassis over the course of a long rest. This work must be done by someone proficient with astrotech's implements. You must be proficient in armor in order to have it integrated."
      },
      {
        "name": "Droid Resistances",
        "description": "You are resistant to necrotic, poison, and psychic damage, and are immune to poison and disease."
      },
      {
        "name": "Droid Systems",
        "description": "You do not need to eat, drink, or breathe. Additionally, you no longer require a tech focus to cast tech powers."
      },
      {
        "name": "Droid Vulnerabilities",
        "description": "You are vulnerable to ion damage. Additionally, you have disadvantage on saving throws against effects that would deal ion or lightning damage."
      },
      {
        "name": "Force-Insensitive",
        "description": "While droids can be manipulated by many force powers, they can not sense the Force. You can not use force powers or take levels in forcecasting classes."
      },
      {
        "name": "Knowledge Protocol",
        "description": "You have proficiency in the Lore skill."
      },
      {
        "name": "Maintenance Mode",
        "description": "Rather than sleep, you must spend 3 hours performing routine maintenance during a long rest to gain its benefits, during which you have disadvantage on Wisdom (Perception) checks. Additionally, if your long rest would be interrupted, you only need to complete the long rest instead of restarting it."
      },
      {
        "name": "Rapid Reconstruction",
        "description": "You are built with internal repair mechanisms. As a bonus action, you can choose to spend one of your Hit Dice to recover hit points."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write all registered languages."
      }
    ],
    "resistances": [
      "necrotic",
      "poison",
      "psychic"
    ],
    "immunities": [
      "Poisoned",
      "Diseased"
    ],
    "skills": [
      "Lore"
    ],
    "languagesText": "all registered languages",
    "vulnerabilities": [
      "ion"
    ],
    "effects": [
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "necrotic"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "poison"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "psychic"
      },
      {
        "type": "conditionImmunity",
        "condition": "Poisoned",
        "mode": "immune"
      },
      {
        "type": "conditionImmunity",
        "condition": "Diseased",
        "mode": "immune"
      },
      {
        "type": "defense",
        "kind": "vulnerability",
        "damageType": "ion"
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "disadvantage",
        "condition": "against effects dealing ion or lightning damage (Droid Vulnerabilities)"
      },
      {
        "type": "castingRestriction",
        "kind": "forceInsensitive",
        "note": "Cannot use force powers or take levels in forcecasting classes (Force-Insensitive)."
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Rapid Reconstruction",
        "cadence": "unlimited",
        "summary": "Bonus action: spend 1 Hit Die to recover hit points.",
        "effect": "spendHitDie",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "utility",
        "targetScope": "self",
        "cost": {
          "pool": "hitDice",
          "amount": 1
        }
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "disadvantage",
        "condition": "during 3-hour Maintenance Mode"
      },
      {
        "type": "contextualNote",
        "surface": "rests",
        "restKind": "long",
        "title": "Maintenance Mode",
        "text": "Spend 3 hours performing routine maintenance during a long rest (disadvantage on Wisdom (Perception) checks); if interrupted, resume without restarting."
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Droid Systems",
        "text": "You do not require a tech focus to cast tech powers."
      },
      {
        "type": "biologyRule",
        "kind": "droid",
        "note": "Creature type is droid; no eat, drink, or breathe; no tech focus required; armor must be integrated over a long rest with astrotech's implements."
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Lore",
        "rank": 1
      }
    ],
    "source": "Player's Handbook",
    "language": "All registered languages",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Droid, Class IV",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Strength",
            "Dexterity"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Type",
        "description": "Your creature type is droid."
      },
      {
        "name": "Armor Integration",
        "description": "You can not wear armor, but you can have the armor professionally integrated into your chassis over the course of a long rest. This work must be done by someone proficient with astrotech's implements. You must be proficient in armor in order to have it integrated."
      },
      {
        "name": "Droid Resistances",
        "description": "You are resistant to necrotic, poison, and psychic damage, and are immune to poison and disease."
      },
      {
        "name": "Droid Systems",
        "description": "You do not need to eat, drink, or breathe. Additionally, you no longer require a tech focus to cast tech powers."
      },
      {
        "name": "Droid Vulnerabilities",
        "description": "You are vulnerable to ion damage. Additionally, you have disadvantage on saving throws against effects that would deal ion or lightning damage."
      },
      {
        "name": "Force-Insensitive",
        "description": "While droids can be manipulated by many force powers, they can not sense the Force. You can not use force powers or take levels in forcecasting classes."
      },
      {
        "name": "Maintenance Mode",
        "description": "Rather than sleep, you must spend 3 hours performing routine maintenance during a long rest to gain its benefits, during which you have disadvantage on Wisdom (Perception) checks. Additionally, if your long rest would be interrupted, you only need to complete the long rest instead of restarting it."
      },
      {
        "name": "Martial Protocol",
        "description": "You have proficiency with light and medium armor as well as two simple or martial blasters or vibroweapons of your choice."
      },
      {
        "name": "Rapid Reconstruction",
        "description": "You are built with internal repair mechanisms. As a bonus action, you can choose to spend one of your Hit Dice to recover hit points."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and one language of your choice. You can understand spoken and written Binary, but you can not speak it."
      }
    ],
    "resistances": [
      "necrotic",
      "poison",
      "psychic"
    ],
    "immunities": [
      "Poisoned",
      "Diseased"
    ],
    "armorProficiencies": [
      "Light",
      "Medium"
    ],
    "languagesText": "Galactic Basic and one language of your choice; understands Binary",
    "vulnerabilities": [
      "ion"
    ],
    "effects": [
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "necrotic"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "poison"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "psychic"
      },
      {
        "type": "conditionImmunity",
        "condition": "Poisoned",
        "mode": "immune"
      },
      {
        "type": "conditionImmunity",
        "condition": "Diseased",
        "mode": "immune"
      },
      {
        "type": "defense",
        "kind": "vulnerability",
        "damageType": "ion"
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "disadvantage",
        "condition": "against effects dealing ion or lightning damage (Droid Vulnerabilities)"
      },
      {
        "type": "castingRestriction",
        "kind": "forceInsensitive",
        "note": "Cannot use force powers or take levels in forcecasting classes (Force-Insensitive)."
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Rapid Reconstruction",
        "cadence": "unlimited",
        "summary": "Bonus action: spend 1 Hit Die to recover hit points.",
        "effect": "spendHitDie",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "utility",
        "targetScope": "self",
        "cost": {
          "pool": "hitDice",
          "amount": 1
        }
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "disadvantage",
        "condition": "during 3-hour Maintenance Mode"
      },
      {
        "type": "contextualNote",
        "surface": "rests",
        "restKind": "long",
        "title": "Maintenance Mode",
        "text": "Spend 3 hours performing routine maintenance during a long rest (disadvantage on Wisdom (Perception) checks); if interrupted, resume without restarting."
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Droid Systems",
        "text": "You do not require a tech focus to cast tech powers."
      },
      {
        "type": "biologyRule",
        "kind": "droid",
        "note": "Creature type is droid; no eat, drink, or breathe; no tech focus required; armor must be integrated over a long rest with astrotech's implements."
      },
      {
        "type": "proficiency",
        "kind": "armor",
        "target": "Light Armor",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "armor",
        "target": "Medium Armor",
        "rank": 1
      }
    ],
    "extraLanguages": 1,
    "source": "Player's Handbook",
    "language": "Galactic Basic",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Languages",
        "kind": "languages",
        "count": 1,
        "label": "Languages — 1 extra language"
      },
      {
        "traitName": "Martial Protocol",
        "kind": "blastersOrVibro",
        "count": 2,
        "label": "Martial Protocol — 2 simple or martial blasters or vibroweapons"
      }
    ]
  },
  {
    "name": "Droid, Class V",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Dexterity",
            "Constitution"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Type",
        "description": "Your creature type is droid."
      },
      {
        "name": "Armor Integration",
        "description": "You can not wear armor, but you can have the armor professionally integrated into your chassis over the course of a long rest. This work must be done by someone proficient with astrotech's implements. You must be proficient in armor in order to have it integrated."
      },
      {
        "name": "Droid Resistances",
        "description": "You are resistant to necrotic, poison, and psychic damage, and are immune to poison and disease."
      },
      {
        "name": "Droid Systems",
        "description": "You do not need to eat, drink, or breathe. Additionally, you no longer require a tech focus to cast tech powers."
      },
      {
        "name": "Droid Vulnerabilities",
        "description": "You are vulnerable to ion damage. Additionally, you have disadvantage on saving throws against effects that would deal ion or lightning damage."
      },
      {
        "name": "Force-Insensitive",
        "description": "While droids can be manipulated by many force powers, they can not sense the Force. You can not use force powers or take levels in forcecasting classes."
      },
      {
        "name": "Maintenance Mode",
        "description": "Rather than sleep, you must spend 3 hours performing routine maintenance during a long rest to gain its benefits, during which you have disadvantage on Wisdom (Perception) checks. Additionally, if your long rest would be interrupted, you only need to complete the long rest instead of restarting it."
      },
      {
        "name": "Manual Laborer",
        "description": "You have proficiency in Athletics and one set of artisan's implements of your choice."
      },
      {
        "name": "Powerful Build",
        "description": "Your carrying capacity and the weight you can push, drag, or lift doubles. If it would already double, it instead triples."
      },
      {
        "name": "Rapid Reconstruction",
        "description": "You are built with internal repair mechanisms. As a bonus action, you can choose to spend one of your Hit Dice to recover hit points."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Binary. You can understand spoken and written Galactic Basic and one language of your choice, but you can not speak it."
      }
    ],
    "resistances": [
      "necrotic",
      "poison",
      "psychic"
    ],
    "immunities": [
      "Poisoned",
      "Diseased"
    ],
    "skills": [
      "Athletics"
    ],
    "languagesText": "Binary; understands Galactic Basic and one language of your choice",
    "vulnerabilities": [
      "ion"
    ],
    "effects": [
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "necrotic"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "poison"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "psychic"
      },
      {
        "type": "conditionImmunity",
        "condition": "Poisoned",
        "mode": "immune"
      },
      {
        "type": "conditionImmunity",
        "condition": "Diseased",
        "mode": "immune"
      },
      {
        "type": "defense",
        "kind": "vulnerability",
        "damageType": "ion"
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "disadvantage",
        "condition": "against effects dealing ion or lightning damage (Droid Vulnerabilities)"
      },
      {
        "type": "castingRestriction",
        "kind": "forceInsensitive",
        "note": "Cannot use force powers or take levels in forcecasting classes (Force-Insensitive)."
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Rapid Reconstruction",
        "cadence": "unlimited",
        "summary": "Bonus action: spend 1 Hit Die to recover hit points.",
        "effect": "spendHitDie",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "utility",
        "targetScope": "self",
        "cost": {
          "pool": "hitDice",
          "amount": 1
        }
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "disadvantage",
        "condition": "during 3-hour Maintenance Mode"
      },
      {
        "type": "contextualNote",
        "surface": "rests",
        "restKind": "long",
        "title": "Maintenance Mode",
        "text": "Spend 3 hours performing routine maintenance during a long rest (disadvantage on Wisdom (Perception) checks); if interrupted, resume without restarting."
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Droid Systems",
        "text": "You do not require a tech focus to cast tech powers."
      },
      {
        "type": "biologyRule",
        "kind": "droid",
        "note": "Creature type is droid; no eat, drink, or breathe; no tech focus required; armor must be integrated over a long rest with astrotech's implements."
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Athletics",
        "rank": 1
      },
      {
        "type": "sizeMod",
        "carryMultiplier": 2,
        "note": "Powerful Build: carrying capacity and push/drag/lift doubles (or triples if already doubled)."
      }
    ],
    "extraLanguages": 1,
    "source": "Player's Handbook",
    "language": "Binary",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Languages",
        "kind": "languages",
        "count": 1,
        "label": "Languages — 1 extra language"
      },
      {
        "traitName": "Manual Laborer",
        "kind": "artisanImplements",
        "count": 1,
        "label": "Manual Laborer — 1 artisan's implements"
      }
    ]
  },
  {
    "name": "Dug",
    "size": "Small",
    "speed": 25,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Courageous",
        "description": "You have advantage on saving throws against being frightened."
      },
      {
        "name": "Fisticuffs",
        "description": "Your unarmed strikes deal 1d4 kinetic damage and have the finesse property."
      },
      {
        "name": "Fury of the Small",
        "description": "When you damage a creature with an attack or a power and the creature's size is larger than yours, you can cause the attack or power to deal extra damage to the creature. The extra damage equals your level. Once you use this trait, you can't use it again until you finish a short or long rest."
      },
      {
        "name": "Menacing",
        "description": "You have proficiency in the Intimidation skill."
      },
      {
        "name": "Strong and Small",
        "description": "You have a climbing speed of 25 feet."
      },
      {
        "name": "Powerful Build",
        "description": "Your carrying capacity and the weight you can push, drag, or lift doubles. If it would already double, it instead triples."
      },
      {
        "name": "Undersized",
        "description": "Your small stature makes it hard for you to wield bigger weapons. You can't use heavy shields. Additionally, you can't use martial weapons with the two-handed property unless it also has the light property, and if a martial weapon has the versatile property, you can only wield it in two hands."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Dug."
      }
    ],
    "unarmed": {
      "die": 4,
      "finesse": true
    },
    "skills": [
      "Intimidation"
    ],
    "languagesText": "Galactic Basic and Dug",
    "effects": [
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage",
        "condition": "against being frightened (Courageous)"
      },
      {
        "type": "weaponRule",
        "kind": "unarmedDie",
        "params": {
          "die": "1d4",
          "damageType": "kinetic",
          "finesse": true
        }
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Fury of the Small",
        "summary": "When you damage a larger creature with an attack or power: deal +{level} extra damage.",
        "resourceId": "dug_fury",
        "cadence": "oncePerShortRest",
        "resolutionKind": "targeted",
        "targetScope": "hostile",
        "triggerEvent": "onDamage",
        "durationSpec": {
          "anchor": "instant"
        },
        "damage": {
          "formula": "{level}",
          "damageType": "weapon",
          "kind": "damage",
          "doublesOnCrit": false
        }
      },
      {
        "type": "resourcePool",
        "id": "dug_fury",
        "name": "Fury of the Small",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Intimidation",
        "rank": 1
      },
      {
        "type": "speed",
        "mode": "climb",
        "base": 25
      },
      {
        "type": "sizeMod",
        "carryMultiplier": 2,
        "note": "Powerful Build: 2×/3× carry capacity"
      },
      {
        "type": "combatTrait",
        "kind": "undersized",
        "note": "Cannot use heavy shields or non-light two-handed martial weapons; versatile martial weapons require two hands (Undersized)."
      }
    ],
    "source": "Expanded Content",
    "language": "Dug",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Duros",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Darkvision",
        "description": "You have a keen eyesight, especially in the dark. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can’t discern color in darkness, only shades of gray."
      },
      {
        "name": "Galactic Traveler",
        "description": "You have proficiency in the Piloting and Lore skills."
      },
      {
        "name": "Navigators",
        "description": "You have proficiency in surveyor's implements."
      },
      {
        "name": "Superior Memory",
        "description": "You can double your proficiency bonus for it when you make an Intelligence (Lore) check to recall information you have learned, or to recall the details of your experiences."
      },
      {
        "name": "Tech Resistance",
        "description": "Growing up around technology leaves an impact on duros. You have advantage on Dexterity and Intelligence saving throws against tech powers."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Durese. Durese is a common interstellar tongue used by prominent spacers and traders."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "skills": [
      "Piloting",
      "Lore"
    ],
    "languagesText": "Galactic Basic and Durese",
    "effects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Piloting",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Lore",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "tool",
        "target": "Surveyor's implements",
        "rank": 1
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Lore"
        ],
        "mode": "expertise",
        "condition": "recalling learned information or details of your experiences (Superior Memory)"
      },
      {
        "type": "saveMod",
        "abilities": [
          "Dexterity",
          "Intelligence"
        ],
        "mode": "advantage",
        "condition": "against tech powers (Tech Resistance)"
      }
    ],
    "source": "Player's Handbook",
    "language": "Durese",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Echani",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Allies of the Force",
        "description": "Whenever you make a Wisdom (Insight) check against someone you know to wield the Force, you are considered to have expertise in the Insight skill."
      },
      {
        "name": "Unarmed Combatant",
        "description": "Your unarmed strikes deal 1d6 kinetic damage and have the finesse property."
      },
      {
        "name": "Echani Art",
        "description": "If a humanoid you can see makes a melee weapon attack, you can use your reaction to make a Wisdom (Insight) check against the target's Charisma (Deception). On a success you learn one of the following traits about that creature: it's Strength, Dexterity or Constitution score; bonus to Strength, Dexterity or Constitution saving throws; armor class; or current hit points. On a failure, the target becomes immune to this feature for one day. You can use this ability a number of times equal to your Wisdom modifier (a minimum of once). You regain all expended uses on a long rest."
      },
      {
        "name": "Combative Culture",
        "description": "You have proficiency in Lore and Acrobatics."
      },
      {
        "name": "Martial Upbringing",
        "description": "You have proficiency in light armor, and gain proficiency with two martial vibroweapons of your choice."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and one extra language of your choice."
      }
    ],
    "unarmed": {
      "die": 6,
      "finesse": true
    },
    "skills": [
      "Lore",
      "Acrobatics"
    ],
    "armorProficiencies": [
      "Light"
    ],
    "languagesText": "Galactic Basic and one extra language of your choice",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Insight"
        ],
        "mode": "expertise",
        "condition": "against someone you know to wield the Force (Allies of the Force)"
      },
      {
        "type": "weaponRule",
        "kind": "unarmedDie",
        "params": {
          "die": "1d6",
          "damageType": "kinetic",
          "finesse": true
        }
      },
      {
        "type": "actionGrant",
        "zone": "reaction",
        "reactionKind": "standard",
        "cadence": "unlimited",
        "name": "Echani Art",
        "summary": "Reaction on visible humanoid's melee weapon attack: Insight vs Deception to learn physical score, physical save bonus, AC, or current HP (target immune for 1 day on failure).",
        "resourceId": "echani_art",
        "resolutionKind": "targeted",
        "targetScope": "hostile",
        "triggerEvent": "onAttack",
        "triggerScope": "meleeWeapon",
        "reactionPhase": "preDamage",
        "reactionModifierKind": "utility",
        "durationSpec": {
          "anchor": "instant"
        }
      },
      {
        "type": "resourcePool",
        "id": "echani_art",
        "name": "Echani Art",
        "max": "max(1, WIS_mod)",
        "recharge": "long"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Lore",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Acrobatics",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "armor",
        "target": "Light Armor",
        "rank": 1
      }
    ],
    "extraLanguages": 1,
    "source": "Expanded Content",
    "language": "Galactic Basic",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Languages",
        "kind": "languages",
        "count": 1,
        "label": "Languages — 1 extra language"
      },
      {
        "traitName": "Martial Upbringing",
        "kind": "martialVibro",
        "count": 2,
        "label": "Martial Upbringing — 2 martial vibroweapons"
      }
    ]
  },
  {
    "name": "Esh-Kha",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength",
            "Wisdom"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Darkvision",
        "description": "You have a keen eyesight, especially in the dark. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Force-Sensitive",
        "description": "You know your choice of the *turbulence*, *force disarm*, or *slow* at-will force powers. Your forcecasting ability is Wisdom or Charisma (depending on power alignment)."
      },
      {
        "name": "Inquisitive",
        "description": "You have proficiency in the Investigation skill."
      },
      {
        "name": "Savage Attacks",
        "description": "When you score a critical hit with a melee weapon attack, you can roll one of the weapon's damage dice one additional time and add it to the extra damage of the critical hit."
      },
      {
        "name": "Skill Versatility",
        "description": "You gain proficiency in one skill of your choice."
      },
      {
        "name": "Weapon Training",
        "description": "You have proficiency in two vibroweapons or blasters of your choice."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Kharan. Kharan contains many metaphorical expressions when translated to Galactic Basic. The language has many comparisons to music and singing, such as a galactic government being compared to a chorus."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "skills": [
      "Investigation"
    ],
    "languagesText": "Galactic Basic and Kharan",
    "effects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Investigation",
        "rank": 1
      },
      {
        "type": "critMod",
        "scope": "melee",
        "brutalDice": 1
      },
      {
        "type": "grantPower",
        "power": "$choice",
        "powerType": "force",
        "countsAgainstKnown": false,
        "atWill": true,
        "when": {
          "hasChoice": true
        }
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Force-Sensitive",
        "text": "Your forcecasting ability for your chosen at-will force power is Wisdom or Charisma (depending on power alignment)."
      }
    ],
    "choiceSpec": {
      "label": "Force-Sensitive power",
      "options": [
        "Turbulence",
        "Force Disarm",
        "Slow"
      ]
    },
    "source": "Expanded Content",
    "language": "Kharan",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Skill Versatility",
        "kind": "skills",
        "count": 1,
        "label": "Skill Versatility — 1 skill"
      },
      {
        "traitName": "Weapon Training",
        "kind": "blastersOrVibro",
        "count": 2,
        "label": "Weapon Training — 2 vibroweapons or blasters"
      }
    ]
  },
  {
    "name": "Ewok",
    "size": "Small",
    "speed": 25,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Crude Weapon Specialists",
        "description": "Ewoks are used to making do with less. You can spend 1 hour, which you can do over the course of a short rest, crafting a weapon out of loose materials. You can craft any simple kinetic weapon, but the weapon's damage suffers a -1 penalty."
      },
      {
        "name": "Keen Smell",
        "description": "You have advantage on Wisdom (Perception) checks that rely on smell."
      },
      {
        "name": "Mask of the Wild",
        "description": "You can attempt to hide even when you are only lightly obscured by foliage, heavy rain, falling snow, mist, and other natural phenomena."
      },
      {
        "name": "Musical Culture",
        "description": "Ewoks incorporate music in their celebrations and rituals. You have proficiency in an instrument of your choice."
      },
      {
        "name": "Natural Survivalist",
        "description": "You have proficiency in Nature and Survival."
      },
      {
        "name": "Treeclimber",
        "description": "You have a climbing speed of 25 feet. You have advantage on Strength saving throws and Strength (Athletics) checks that involve climbing."
      },
      {
        "name": "Undersized",
        "description": "Your small stature makes it hard for you to wield bigger weapons. You can't use heavy shields. Additionally, you can't use martial weapons with the two-handed property unless it also has the light property, and if a martial weapon has the versatile property, you can only wield it in two hands."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Ewokese. You can understand spoken and written Galactic Basic, but your vocal cords do not allow you to speak it."
      }
    ],
    "skills": [
      "Nature",
      "Survival"
    ],
    "languagesText": "Ewokese; understands Galactic Basic",
    "effects": [
      {
        "type": "contextualNote",
        "surface": "rests",
        "restKind": "short",
        "title": "Crude Weapon Specialists",
        "text": "Spend 1 hour (or over a short rest) crafting any simple kinetic weapon out of loose materials (−1 damage penalty)."
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "relying on smell"
      },
      {
        "type": "contextualNote",
        "surface": "skills",
        "skills": [
          "Stealth"
        ],
        "title": "Mask of the Wild",
        "text": "Attempt to hide when lightly obscured by foliage, heavy rain, falling snow, mist, and other natural phenomena.",
        "modifiesActions": [
          "Hide"
        ]
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Nature",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Survival",
        "rank": 1
      },
      {
        "type": "speed",
        "mode": "climb",
        "base": 25
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Athletics"
        ],
        "mode": "advantage",
        "condition": "involving climbing"
      },
      {
        "type": "saveMod",
        "abilities": [
          "Strength"
        ],
        "mode": "advantage",
        "condition": "involving climbing"
      },
      {
        "type": "combatTrait",
        "kind": "undersized",
        "note": "Cannot use heavy shields or non-light two-handed martial weapons; versatile martial weapons require two hands (Undersized)."
      }
    ],
    "source": "Player's Handbook",
    "language": "Ewokese",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Musical Culture",
        "kind": "musicalInstrument",
        "count": 1,
        "label": "Musical Culture — 1 musical instrument"
      }
    ]
  },
  {
    "name": "Falleen",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Closed Mind",
        "description": "Falleen brains have an unusual composition which make them resistant to influence from the Force. You have advantage on Wisdom and Charisma saving throws against force powers."
      },
      {
        "name": "Enthralling Pheromones",
        "description": "You can use your pheromones to influence individuals of both sexes. Whenever you roll a 1 on a Charisma (Persuasion) check, you can reroll the die and must use the new roll. Additionally, once per short or long rest, you can treat a d20 roll of 9 or lower on a Charisma check as a 10. This feature has no effect on droids or constructs."
      },
      {
        "name": "Hold Breath",
        "description": "You can hold your breath for up to 1 hour at a time."
      },
      {
        "name": "Mask of the Wild",
        "description": "You can attempt to hide even when you are only lightly obscured by foliage, heavy rain, falling snow, mist, and other natural phenomena."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Falleen. Falleen is characterized by its common use of the Z and X sounds, of which the Falleen are fond."
      }
    ],
    "languagesText": "Galactic Basic and Falleen",
    "effects": [
      {
        "type": "saveMod",
        "abilities": [
          "Wisdom",
          "Charisma"
        ],
        "mode": "advantage",
        "condition": "against force powers (Closed Mind)"
      },
      {
        "type": "rerollRule",
        "scope": "skill",
        "trigger": "nat1",
        "condition": "Persuasion checks (no effect on droids or constructs)",
        "skills": [
          "Persuasion"
        ],
        "rerollKind": "checkReroll",
        "rerollThreshold": 1,
        "rerollLimit": 1,
        "mustUseNew": true,
        "cadence": "unlimited",
        "traitName": "Enthralling Pheromones"
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Enthralling Pheromones",
        "summary": "Treat a d20 roll of 9 or lower on a Charisma check as a 10 (no effect on droids or constructs).",
        "resourceId": "falleen_pheromones",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "utility",
        "targetScope": "self"
      },
      {
        "type": "resourcePool",
        "id": "falleen_pheromones",
        "name": "Enthralling Pheromones",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "biologyRule",
        "kind": "holdBreath",
        "note": "Hold breath up to 1 hour (Hold Breath)."
      },
      {
        "type": "contextualNote",
        "surface": "skills",
        "skills": [
          "Stealth"
        ],
        "title": "Mask of the Wild",
        "text": "Attempt to hide when lightly obscured by foliage, heavy rain, falling snow, mist, and other natural phenomena.",
        "modifiesActions": [
          "Hide"
        ]
      }
    ],
    "source": "Expanded Content",
    "language": "Falleen",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Felucian",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Force-Sensitive",
        "description": "You know the *burst* at-will force power. When you reach 3rd level, you learn and can cast the *beast trick* force power once per day. When you reach 5th level, you learn and can cast the *plant surge* force power once per day. Wisdom is your forcecasting ability for these powers."
      },
      {
        "name": "Amphibious",
        "description": "You can breathe air and water."
      },
      {
        "name": "Stealthy",
        "description": "You are proficient in the Stealth skill."
      },
      {
        "name": "Mask of the Wild",
        "description": "You can attempt to hide even when you are only lightly obscured by foliage, heavy rain, falling snow, mist, and other natural phenomena."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic, Felucianese, and one more language of your choice. Felucianese is characterized by guttural, whisper-like vowels, interspersed with hard clicks."
      }
    ],
    "languagesText": "Galactic Basic, Felucianese, and one more language of your choice",
    "effects": [
      {
        "type": "grantPower",
        "power": "Burst",
        "powerType": "force",
        "countsAgainstKnown": false,
        "atWill": true,
        "castingAbility": "Wisdom"
      },
      {
        "type": "grantPower",
        "power": "Beast Trick",
        "powerType": "force",
        "countsAgainstKnown": false,
        "freeCasts": 1,
        "recharge": "long",
        "castingAbility": "Wisdom",
        "when": {
          "minLevel": 3
        }
      },
      {
        "type": "grantPower",
        "power": "Plant Surge",
        "powerType": "force",
        "countsAgainstKnown": false,
        "freeCasts": 1,
        "recharge": "long",
        "castingAbility": "Wisdom",
        "when": {
          "minLevel": 5
        }
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Force-Sensitive",
        "text": "Wisdom is your forcecasting ability for Burst (at-will), Beast Trick (3rd level, 1/day), and Plant Surge (5th level, 1/day)."
      },
      {
        "type": "biologyRule",
        "kind": "amphibious",
        "note": "Breathe air and water (Amphibious)."
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Stealth",
        "rank": 1
      },
      {
        "type": "contextualNote",
        "surface": "skills",
        "skills": [
          "Stealth"
        ],
        "title": "Mask of the Wild",
        "text": "Attempt to hide when lightly obscured by foliage, heavy rain, falling snow, mist, and other natural phenomena.",
        "modifiesActions": [
          "Hide"
        ]
      }
    ],
    "skills": [
      "Stealth"
    ],
    "source": "Expanded Content",
    "language": "Felucianese",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Languages",
        "kind": "languages",
        "count": 1,
        "label": "Languages — 1 extra language"
      }
    ],
    "extraLanguages": 1
  },
  {
    "name": "Flesh Raider",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom",
            "Charisma"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Aggressive",
        "description": "As a bonus action, you can move up to your speed toward an enemy of your choice that you can see or hear. You must end this move closer to the enemy than you started."
      },
      {
        "name": "Cannibalize",
        "description": "If you spend at least 1 minute devouring the corpse of a beast or humanoid, you gain temporary hit points equal to your Constitution modifier (minimum of one). Once you've used this feature, you must complete a short or long rest before you can use it again."
      },
      {
        "name": "Darkvision",
        "description": "You have a keen eyesight, especially in the dark. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Force Contention",
        "description": "Due to their unique physiology, flesh raider hardiness allows them to overcome use of the Force. You have advantage on Strength and Constitution saving throws against force powers."
      },
      {
        "name": "Menacing",
        "description": "You gain proficiency in the Intimidation skill."
      },
      {
        "name": "Hunters",
        "description": "Whenever you make a Wisdom (Survival) check to hunt for food, you are considered to have expertise in the Survival skill."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Rakata. Rakata is characterized by its deep tones and simplistic nature, using mainly consonants and long vowels. It's script seems to be a very ancient form of Galactic Basic."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "skills": [
      "Intimidation"
    ],
    "languagesText": "Galactic Basic and Rakata",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Aggressive",
        "summary": "Bonus action: move up to your speed toward an enemy you can see or hear (must end closer).",
        "cadence": "unlimited",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "delegated",
        "targetScope": "self",
        "delegateTo": "move"
      },
      {
        "type": "resourcePool",
        "id": "fleshraider_cannibalize",
        "name": "Cannibalize",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "saveMod",
        "abilities": [
          "Strength",
          "Constitution"
        ],
        "mode": "advantage",
        "condition": "against force powers (Force Contention)"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Intimidation",
        "rank": 1
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Survival"
        ],
        "mode": "expertise",
        "condition": "hunting for food (Hunters)"
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Cannibalize",
        "summary": "Spend 1 minute devouring a beast or humanoid corpse to gain {conModMin1} temporary HP.",
        "resourceId": "fleshraider_cannibalize",
        "effect": "applyTempHPCon",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "utility",
        "targetScope": "self",
        "damage": {
          "formula": "{conModMin1}",
          "kind": "tempHP"
        }
      }
    ],
    "source": "Expanded Content",
    "language": "Rakata",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Gamorrean",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Gamorrean Toughness",
        "description": "Your hit point maximum increases by 1, and it increases by 1 every time you gain a level. Additionally, you have advantage on Constitution saving throws."
      },
      {
        "name": "Gamorrean Weaponry",
        "description": "You have proficiency with the vibroaxe, vibromace, and vibrosword."
      },
      {
        "name": "Savage Attacks",
        "description": "When you score a critical hit with a melee weapon attack, you can roll one of the weapon's damage dice one additional time and add it to the extra damage of the critical hit."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Gamorrese. You can understand spoken and written Galactic Basic, but your vocal cords do not allow you to speak it. Gamorrese is characterized by its grunts and squeals, and its writing is a crude, pictographic style."
      }
    ],
    "hpPerLevel": 1,
    "weaponProficiencies": [
      "vibroaxe",
      "vibromace",
      "vibrosword"
    ],
    "languagesText": "Gamorrese; understands Galactic Basic",
    "effects": [
      {
        "type": "hpMod",
        "perLevel": 1
      },
      {
        "type": "saveMod",
        "abilities": [
          "Constitution"
        ],
        "mode": "advantage"
      },
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "Vibroaxe",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "Vibromace",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "Vibrosword",
        "rank": 1
      },
      {
        "type": "critMod",
        "scope": "melee",
        "brutalDice": 1,
        "note": "Savage Attacks: roll 1 additional weapon damage die on a melee critical hit"
      }
    ],
    "source": "Player's Handbook",
    "language": "Gamorrese",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Gand",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Exoskeleton",
        "description": "You have a thick exoskeleton. While you are unarmored or wearing light armor, your AC is 12 + your Dexterity modifier."
      },
      {
        "name": "Gand Resilience",
        "description": "You have advantage on saving throws against poison, and you have resistance against poison damage (explained in chapter 9)."
      },
      {
        "name": "Lungless",
        "description": "Gand do not have lungs, and therefore do not need to breathe."
      },
      {
        "name": "Regenerative",
        "description": "When you take damage, you can use your reaction and expend a Hit Die to regain hit points as long as the damage would not reduce your hit points to 0."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Gand. The Gand language does not use pronouns as Gand refer to themselves in the third person, so often Gand who speak Galactic Basic are difficult to understand."
      }
    ],
    "naturalArmor": {
      "base": 12,
      "addDex": true,
      "allowLightArmor": true
    },
    "languagesText": "Galactic Basic and Gand",
    "resistances": [
      "poison"
    ],
    "effects": [
      {
        "type": "acFormula",
        "label": "Exoskeleton (12 + DEX)",
        "base": 12,
        "abilities": [
          "Dexterity"
        ],
        "requiresUnarmored": true,
        "allowLightArmor": true
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage",
        "condition": "against poison (Gand Resilience)"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "poison"
      },
      {
        "type": "biologyRule",
        "kind": "noBreathe",
        "note": "Lungless: do not need to breathe."
      },
      {
        "type": "actionGrant",
        "zone": "reaction",
        "reactionKind": "standard",
        "cadence": "unlimited",
        "name": "Regenerative",
        "summary": "Reaction on taking damage (not reduced to 0 HP): spend 1 Hit Die ({conModSigned}) to regain HP.",
        "effect": "spendHitDie",
        "resolutionKind": "utility",
        "targetScope": "self",
        "cost": {
          "pool": "hitDice",
          "amount": 1
        },
        "durationSpec": {
          "anchor": "instant"
        },
        "triggerEvent": "onTakeDamage",
        "reactionPhase": "damagePhase",
        "reactionModifierKind": "damageMitigation"
      }
    ],
    "source": "Expanded Content",
    "language": "Gand",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Gank",
    "size": "Medium",
    "speed": 35,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Dexterity",
            "Charisma"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Aggressive",
        "description": "As a bonus action, you can move up to your speed toward an enemy of your choice that you can see or hear. You must end this move closer to the enemy than you started."
      },
      {
        "name": "Athletic",
        "description": "You have proficiency in the Athletics skill."
      },
      {
        "name": "Gank Training",
        "description": "You have proficiency in light and medium armor as well as two vibroweapons or blasters of your choice."
      },
      {
        "name": "Mercenary Specialization",
        "description": "You have proficiency in one of the following skills: Intimidation, Persuasion, Stealth, or Perception."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Gank. You can communicate with other ganks within 30 feet without speaking through use of cybernetic implants. Tech casters can detect the communication but can't understand it."
      }
    ],
    "armorProficiencies": [
      "Light",
      "Medium"
    ],
    "senses": [
      "Telepathy 30 ft"
    ],
    "skills": [
      "Athletics"
    ],
    "languagesText": "Galactic Basic and Gank",
    "effects": [
      {
        "type": "combatTrait",
        "kind": "ignoreHeavyArmorStr",
        "note": "Ignore the Strength property of heavy armor."
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "cadence": "unlimited",
        "name": "Aggressive",
        "summary": "Move up to your speed toward an enemy you can see or hear (must end closer than you started).",
        "resolutionKind": "delegated",
        "targetScope": "self",
        "delegateTo": "move",
        "durationSpec": {
          "anchor": "instant"
        }
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Athletics",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "armor",
        "target": "Light Armor",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "armor",
        "target": "Medium Armor",
        "rank": 1
      },
      {
        "type": "sense",
        "kind": "telepathy",
        "range": 30,
        "note": "Cybernetic communication with other ganks within 30 ft (tech casters can detect but cannot understand)."
      }
    ],
    "source": "Expanded Content",
    "language": "Gank",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Gank Training",
        "kind": "blastersOrVibro",
        "count": 2,
        "label": "Gank Training — 2 vibroweapons or blasters"
      },
      {
        "traitName": "Mercenary Specialization",
        "kind": "explicitSkills",
        "options": [
          "Intimidation",
          "Persuasion",
          "Stealth",
          "Perception"
        ],
        "count": 1,
        "label": "Mercenary Specialization — 1 skill (Intimidation, Persuasion, Stealth, or Perception)"
      }
    ]
  },
  {
    "name": "Geonosian",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Constitution",
            "Intelligence"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Crafter",
        "description": "Geonosian culture promotes artisanry. You have proficiency in one set of artisan's implements of your choice."
      },
      {
        "name": "Exoskeleton",
        "description": "You have a thick exoskeleton. While you are unarmored or wearing light armor, your AC is 12 + your Dexterity modifier."
      },
      {
        "name": "Flight",
        "description": "You have a flying speed equal to your walking speed. While wearing medium or heavy armor, your flying speed is reduced by half."
      },
      {
        "name": "Geonosian Weaponry",
        "description": "You have proficiency in blasters that deal sonic damage."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Geonosian. The Geonosian language consists of click consonants through use of a Geonosians' dual mandibles. This makes it difficult for other species to learn to speak it."
      }
    ],
    "naturalArmor": {
      "base": 12,
      "addDex": true,
      "allowLightArmor": true
    },
    "languagesText": "Galactic Basic and Geonosian",
    "effects": [
      {
        "type": "acFormula",
        "label": "Exoskeleton (12 + DEX)",
        "base": 12,
        "abilities": [
          "Dexterity"
        ],
        "requiresUnarmored": true,
        "allowLightArmor": true
      },
      {
        "type": "speed",
        "mode": "fly",
        "base": "walk",
        "note": "Flying speed halved in medium or heavy armor",
        "armorHalved": true
      },
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "Sonic Blasters",
        "rank": 1
      }
    ],
    "source": "Expanded Content",
    "language": "Geonosian",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Crafter",
        "kind": "artisanImplements",
        "count": 1,
        "label": "Crafter — Artisan's implements"
      }
    ]
  },
  {
    "name": "Givin",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Hardened Exterior",
        "description": "You have a tough, bony exterior. While you are unarmored or wearing light armor, your AC is 13 + your Dexterity modifier."
      },
      {
        "name": "Mathematical Savants",
        "description": "Whenever you make an Intelligence (Technology) check involving mathematics, you are considered to have expertise in the Technology skill."
      },
      {
        "name": "Stargazer",
        "description": "You have proficiency in Piloting and Technology."
      },
      {
        "name": "Vacuum Sealed",
        "description": "You can survive for one day within the vacuum of space. You still require oxygen to breathe. You have resistance to cold damage."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Givin. Givin is characterized by its use of mathematical jargon and symbols, making it nigh incomprehensible to the less mathematically inclined."
      }
    ],
    "naturalArmor": {
      "base": 13,
      "addDex": true,
      "allowLightArmor": true
    },
    "resistances": [
      "cold"
    ],
    "skills": [
      "Piloting",
      "Technology"
    ],
    "languagesText": "Galactic Basic and Givin",
    "effects": [
      {
        "type": "acFormula",
        "label": "Hardened Exterior (13 + DEX)",
        "base": 13,
        "abilities": [
          "Dexterity"
        ],
        "requiresUnarmored": true,
        "allowLightArmor": true
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Technology"
        ],
        "mode": "expertise",
        "condition": "involving mathematics (Mathematical Savants)"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Piloting",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Technology",
        "rank": 1
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "cold"
      },
      {
        "type": "biologyRule",
        "kind": "spaceSurvival",
        "note": "Survive 1 day in vacuum of space (still requires oxygen) (Vacuum Sealed)."
      }
    ],
    "source": "Expanded Content",
    "language": "Givin",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Gormak",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Adaptive Resilience",
        "description": "Their innate understanding of technology allow gormak to readily adapt to its effects. You have advantage on Strength and Constitution saving throws against tech powers."
      },
      {
        "name": "Aggressive",
        "description": "As a bonus action, you can move up to your speed toward an enemy of your choice that you can see or hear. You must end this move closer to the enemy than you started."
      },
      {
        "name": "Claws",
        "description": "Your claws are natural weapons, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d4 kinetic damage."
      },
      {
        "name": "Technological Affinity",
        "description": "You have proficiency in the Technology skill, one vibroweapon and one blaster of your choice, and your choice of armstech's implements, biotech's implements, constructor's implements, mechanic's kits, or tinker's implements. Additionally, you have advantage on Intelligence (Technology) checks made to understand, utilize, or modify technology that you are unaware of or have never seen before."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Gormak. Gormak is primitive and gruff, often lacking definitions for things found outside of their homeworld."
      }
    ],
    "unarmed": {
      "die": 4
    },
    "skills": [
      "Technology"
    ],
    "languagesText": "Galactic Basic and Gormak",
    "effects": [
      {
        "type": "saveMod",
        "abilities": [
          "Strength",
          "Constitution"
        ],
        "mode": "advantage",
        "condition": "against tech powers (Adaptive Resilience)"
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Aggressive",
        "summary": "Bonus action: move up to your speed toward an enemy you can see or hear (must end closer).",
        "cadence": "unlimited",
        "resolutionKind": "delegated",
        "targetScope": "self",
        "delegateTo": "move",
        "durationSpec": {
          "anchor": "instant"
        }
      },
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Claws",
          "die": "1d4",
          "damageType": "kinetic"
        }
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Technology",
        "rank": 1
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Technology"
        ],
        "mode": "advantage",
        "condition": "understanding, utilizing, or modifying unfamiliar technology (Technological Affinity)"
      }
    ],
    "source": "Expanded Content",
    "language": "Gormak",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Technological Affinity (Vibroweapon)",
        "kind": "vibro",
        "count": 1,
        "label": "Technological Affinity — 1 Vibroweapon"
      },
      {
        "traitName": "Technological Affinity (Blaster)",
        "kind": "blasters",
        "count": 1,
        "label": "Technological Affinity — 1 Blaster"
      },
      {
        "traitName": "Technological Affinity (Tool)",
        "kind": "explicitTools",
        "options": [
          "Armstech's implements",
          "Biotech's implements",
          "Constructor's implements",
          "Mechanic's kit",
          "Tinker's implements"
        ],
        "count": 1,
        "label": "Technological Affinity — Tool"
      }
    ]
  },
  {
    "name": "Gotal",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Any one"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Energy Sensors",
        "description": "Gotals perceive the environment around them through use of electromagnetic sensors held in their cranial horns. You have blindsight out to 30 feet. If another trait would grant you blindsight, the range is increased by half as many feet."
      },
      {
        "name": "Hunter",
        "description": "You are proficient in Survival."
      },
      {
        "name": "Natural Empathy",
        "description": "Gotal's electromagnetic sensors allow them to sense the emotions in those around them. You have advantage on Wisdom (Insight) checks to determine emotions against humanoids and beasts within 10 feet of you."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Antarian. The Antarian language is characterized by growls and clicking noises at various volumes."
      }
    ],
    "senses": [
      "Blindsight 30 ft"
    ],
    "languagesText": "Galactic Basic and Antarian",
    "effects": [
      {
        "type": "sense",
        "kind": "blindsight",
        "range": 30,
        "halfStack": true,
        "note": "Energy Sensors: 30 ft blindsight (another blindsight trait increases range by half as many feet)"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Survival",
        "rank": 1
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Insight"
        ],
        "mode": "advantage",
        "condition": "determining emotions of humanoids and beasts within 10 feet (Natural Empathy)"
      }
    ],
    "source": "Expanded Content",
    "language": "Antarian",
    "halfHumanTableEntries": {},
    "choiceSpecs": [],
    "skills": [
      "Survival"
    ]
  },
  {
    "name": "Gran",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Slow Metabolism",
        "description": "You are able to go a number of days without food equal to 3 + twice your Constitution modifier before suffering exhaustion."
      },
      {
        "name": "Keen Sight",
        "description": "Through use of infrared vision, you have advantage on Wisdom (Perception) checks that rely on sight."
      },
      {
        "name": "Reader of Hearts",
        "description": "Through identifying subtle variations in a target's body heat, the Gran are able to better understand their emotions and intentions. You are proficient in the Insight skill."
      },
      {
        "name": "Toughness",
        "description": "Your hit point maximum increases by 1, and it increases by 1 every time you gain a level."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Gran. It is rare to hear Gran spoken on any world other than Kinyen."
      }
    ],
    "hpPerLevel": 1,
    "languagesText": "Galactic Basic and Gran",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "relying on sight (Keen Sight)"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Insight",
        "rank": 1
      },
      {
        "type": "hpMod",
        "perLevel": 1
      },
      {
        "type": "biologyRule",
        "kind": "slowMetabolism",
        "note": "Go 3 + 2× Constitution ({conModSigned}) days without food before suffering exhaustion (Slow Metabolism)."
      }
    ],
    "source": "Expanded Content",
    "language": "Gran",
    "halfHumanTableEntries": {},
    "choiceSpecs": [],
    "skills": [
      "Insight"
    ]
  },
  {
    "name": "Gungan",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Strength"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Amphibious",
        "description": "You can breathe air and water."
      },
      {
        "name": "Darkvision",
        "description": "Accustomed to life underwater, you have superior vision in low light conditions. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can’t discern color in darkness, only shades of gray."
      },
      {
        "name": "Flexible",
        "description": "You have advantage on Dexterity (Acrobatics) checks that involve flexibility."
      },
      {
        "name": "Heat Sensitivity",
        "description": "You have disadvantage on Constitution saving throws made to avoid exhaustion due to extreme heat."
      },
      {
        "name": "Martial Proficiency",
        "description": "You have proficiency with light and medium armor as well as the techstaff and vibropike."
      },
      {
        "name": "Strong-Legged",
        "description": "When you make a long jump, you can cover a number of feet up to twice your Strength score. When you make a high jump, you can leap a number of feet up into the air equal to 3 + twice your Strength modifier."
      },
      {
        "name": "Swim",
        "description": "You have a swimming speed of 30 feet."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Gungan. When speaking Galactic Basic, you often have trouble with word tenses and infinitives; this usually has a comical effect."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "armorProficiencies": [
      "Light",
      "Medium"
    ],
    "weaponProficiencies": [
      "techstaff",
      "vibropike"
    ],
    "languagesText": "Galactic Basic and Gungan",
    "effects": [
      {
        "type": "biologyRule",
        "kind": "amphibious",
        "note": "Breathe air and water."
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Acrobatics"
        ],
        "mode": "advantage",
        "condition": "involving flexibility (Flexible)"
      },
      {
        "type": "saveMod",
        "abilities": [
          "Constitution"
        ],
        "mode": "disadvantage",
        "condition": "avoiding exhaustion due to extreme heat (Heat Sensitivity)"
      },
      {
        "type": "proficiency",
        "kind": "armor",
        "target": "Light Armor",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "armor",
        "target": "Medium Armor",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "Techstaff",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "Vibropike",
        "rank": 1
      },
      {
        "type": "speed",
        "mode": "walk",
        "jumpMultiplier": 2,
        "note": "Strong-Legged: long jump up to {strScore2x} ft; high jump {highJump2x} ft."
      },
      {
        "type": "speed",
        "mode": "swim",
        "base": 30
      }
    ],
    "source": "Player's Handbook",
    "language": "Gungan",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Half-human",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [],
      []
    ],
    "traits": [
      {
        "name": "Defiant",
        "description": "Half-humans are known to be stubborn and often refuse to give up, even against the worst odds. When you or a creature you can see that can see and understand you makes an ability check, attack roll, or saving throw, you can roll a d4 and add it to their roll (no action required). You can use this before or after the roll, but before the GM determines the roll's outcome. Once you've used this feature, you must complete a short or long rest before you can use it again."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic, regardless of whether or not the non-human half can speak it, and the language(s) associated with your non-human half."
      }
    ],
    "languagesText": "Galactic Basic, regardless of whether or not the non-human half can speak it, and the language(s) associated with your non-human half",
    "effects": [
      {
        "type": "resourcePool",
        "id": "halfhuman_defiant",
        "name": "Defiant",
        "max": 1,
        "die": "d4",
        "recharge": "short"
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Defiant",
        "summary": "No action required: roll 1d4 and add it to an ability check, attack roll, or saving throw (before the outcome is determined) made by you or a creature you can see that can see and understand you.",
        "resourceId": "halfhuman_defiant",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "targetScope": "selfOrAllies",
        "auraRadius": "Sight",
        "resolutionKind": "utility",
        "triggerEvent": [
          "onAttack",
          "onSave"
        ]
      }
    ],
    "source": "Expanded Content",
    "language": "Galactic Basic",
    "halfHumanTableEntries": {
      "Abyssin": "Savage Attacks",
      "Advosze": "Darkvision",
      "Aing-Tii": "Armored Plates",
      "Aleena": "Racer's Reflexes",
      "Anomid": "Tech Resistance",
      "Anx": "Acute Smell",
      "Aqualish": "Darkvision",
      "Arcona": "Keen Smell",
      "Ardennian": "Darkvision",
      "Arkanian": "Darkvision Infrared Sight Sunlight Sensitivity",
      "Barabel": "Darkvision",
      "Baragwin": "Keen Smell",
      "Besalisk": "Powerful Build",
      "Bith": "Detail Oriented",
      "Bothan": "Naturally Stealth",
      "Caamasi": "Keen Smell",
      "Cathar": "Leonine Agility",
      "Cerean": "Closed Mind",
      "Chadra-Fan": "Second Heart",
      "Chagrian": "Darkvision",
      "Chevin": "Keen Hearing",
      "Chiss": "Darkvision",
      "Clawdite": "Unsettling Visage",
      "Codru-Ji": "Keen Hearing",
      "Dashade": "Force Contention",
      "Defel": "Hidden Step",
      "Devaronian": "Two Livered",
      "Diathim": "Luminescent Aura",
      "Dowutin": "Hide",
      "Draethos": "Darkvision",
      "Dug": "Fury of the Small",
      "Duros": "Darkvision",
      "Echani": "Combative Culture",
      "Esh-Kha": "Darkvision",
      "Ewok": "Mask of the Wild",
      "Falleen": "Closed Mind",
      "Flesh Raider": "Darkvision",
      "Gamorrean": "Savage Attacks",
      "Gand": "Lungless",
      "Gank": "Aggressive",
      "Geonosian": "Geonosian Weaponry",
      "Givin": "Vacuum Sealed",
      "Gormak": "Adaptive Resilience",
      "Gotal": "Natural Empathy",
      "Gran": "Keen Sight",
      "Gungan": "Martial Proficiency",
      "Harch": "Venomous Fangs",
      "Herglic": "Toughness",
      "Ho'Din": "Second Heart",
      "Houk": "Toughness",
      "Iktotchi": "Precognition",
      "Ithorian": "Hold Breath",
      "Jawa": "Grovel, Cower, and Beg",
      "Kage": "Superior Darkvision",
      "Kaleesh": "Darkvision",
      "Kalloran": "Keen Hearing",
      "Kaminoan": "Geneticist Ultraviolet Sight",
      "Karkarodon": "Aggressive",
      "Kel Dor": "Darkvision",
      "Kiffar": "Nimble Reflexes",
      "Killik": "Carapace",
      "Klatooinian": "Wisdom of the Elders",
      "Kubaz": "Darkvision",
      "Kushiban": "Grovel, Cower, and Beg",
      "Kyuzo": "Darkvision",
      "Lannik": "Closed Mind",
      "Lasat": "Powerful Build",
      "Lurmen": "Rolling Agility",
      "Massassi": "Darkvision",
      "Mikkian": "Keen Hearing",
      "Miraluka": "Force Sight",
      "Mirialan": "Spiritual",
      "Mon Calamari": "Darkvision",
      "Mustafarian": "Darkvision",
      "Muun": "Second Heart",
      "Nautolan": "Darkvision",
      "Neimoidian": "Darkvision",
      "Nikto": "Adaptation",
      "Noghri": "Keen Smell",
      "Nothoiin": "Heightened Reflexes",
      "Ortolan": "Grovel, Cower, and Beg",
      "Quarren": "Keen Hearing",
      "Pa'lowick": "Hold Breath Snout",
      "Pantoran": "Cold Adaptation",
      "Patrolian": "Darkvision",
      "Pau'an": "Darkvision",
      "Pyke": "Mercantile Notorious Slavers",
      "Quermian": "Two Brains",
      "Rakata": "Darkvision",
      "Rattataki": "Surprise Attack",
      "Rishii": "Keen Hearing and Sight",
      "Rodian": "Darkvision",
      "Ryn": "Darkvision",
      "Selkath": "Venomous Claws",
      "Selonian": "Darkvision",
      "Shistavanen": "Darkvision Forced March",
      "Ssi Ruu": "Keen Smell Sunlight Sensitivity Tooth and Nail",
      "Sith": "Darkvision",
      "Squib": "Keen Smell",
      "Sullustan": "Darkvision",
      "Talz": "Darkvision",
      "Tarasin": "Sa'tosin Sense",
      "Taung": "Toughness Force-Insensitive",
      "Theelin": "Mutation",
      "Thisspiasian": "Prehensile Tail",
      "Tiss'shar": "Darkvision",
      "Tognath": "Hide",
      "Togorian": "Toughness",
      "Togruta": "Darkvision",
      "Toydarian": "Closed Mind",
      "Trandoshan": "Saving Face",
      "Tusken": "Aggressive",
      "Twi'lek": "Darkvision",
      "Ugnaught": "Darkvision",
      "Umbaran": "Darkvision",
      "Verpine": "Hardened Carapace",
      "Voss": "Darkvision",
      "Vurk": "Darkvision",
      "Weequay": "Darkvision",
      "Wookiee": "Darkvision",
      "Xexto": "Split Mind",
      "Yevetha": "Aggressive",
      "Zabrak": "Darkvision",
      "Zeltron": "Two Livered",
      "Zygerrian": "Darkvision"
    },
    "choiceSpecs": []
  },
  {
    "name": "Harch",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 1
        },
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 1
        },
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Darkvision",
        "description": "You have a keen eyesight, especially in the dark. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Bite",
        "description": "Your fangs are a natural weapon, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d4 kinetic damage. Lastly, as a bonus action, you can perform a special bite attack. On a hit, the target suffers the attack's normal effects, and it must make a Constitution saving throw (DC = 8 + your proficiency bonus + your Constitution modifier). On a failed save, the target is poisoned until the end of its next turn, and you can't use this feature again until you complete a short or long rest."
      },
      {
        "name": "Six-Armed",
        "description": "Harch have six arms which they can use independently of one another. You can only gain the benefit of items held by two of your arms at any given time, and once per round you can switch which arms you are benefiting from (no action required)."
      },
      {
        "name": "Spider Climb",
        "description": "You have a climbing speed of 30 feet. You have advantage on Strength saving throws and Strength (Athletics) checks that involve climbing, and while climbing you always have two hands free."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Harchese. Harchese is discernible from other insectoid languages by a noticeable emphasis on consonants, especially the \"ch\" sound."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "unarmed": {
      "die": 4
    },
    "languagesText": "Galactic Basic and Harchese",
    "effects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Bite",
          "die": "1d4",
          "damageType": "kinetic"
        }
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Bite (Poison)",
        "summary": "Bonus action special bite: on hit, Constitution save (DC {dcCON}) or poisoned until the end of its next turn (use expended only on failed save).",
        "resourceId": "harch_bite",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "endOfTargetNextTurn"
        },
        "resolutionKind": "targeted",
        "targetScope": "hostile",
        "save": {
          "ability": "Constitution",
          "dcFormula": "{dcCON}",
          "saveEffect": "none"
        },
        "riders": [
          {
            "timing": "onHit",
            "save": {
              "ability": "Constitution",
              "dcFormula": "{dcCON}",
              "saveEffect": "none"
            },
            "condition": "Poisoned",
            "durationSpec": {
              "anchor": "endOfTargetNextTurn"
            },
            "note": "Constitution save (DC {dcCON}) or poisoned until the end of its next turn."
          }
        ]
      },
      {
        "type": "resourcePool",
        "id": "harch_bite",
        "name": "Bite",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "combatTrait",
        "kind": "sixArmed",
        "cadence": "oncePerRound",
        "note": "Six arms (benefit from 2 at a time; once per round free switch); 2 hands always free while climbing"
      },
      {
        "type": "speed",
        "mode": "climb",
        "base": 30
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Athletics"
        ],
        "mode": "advantage",
        "condition": "involving climbing (Spider Climb)"
      },
      {
        "type": "saveMod",
        "abilities": [
          "Strength"
        ],
        "mode": "advantage",
        "condition": "involving climbing (Spider Climb)"
      }
    ],
    "source": "Expanded Content",
    "language": "Harchese",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Herglic",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Hold Breath",
        "description": "You can hold your breath for up to 1 hour at a time."
      },
      {
        "name": "Powerful Build",
        "description": "Your carrying capacity and the weight you can push, drag, or lift doubles. If it would already double, it instead triples."
      },
      {
        "name": "Swim",
        "description": "You have a swimming speed of 30 feet."
      },
      {
        "name": "Technician",
        "description": "You are proficient in the Technology skill."
      },
      {
        "name": "Toughness",
        "description": "Your hit point maximum increases by 1, and it increases by 1 every time you gain a level."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Herglese. Herglese has a clear and commanding cadence, drawing the attention of those who hear it."
      }
    ],
    "hpPerLevel": 1,
    "languagesText": "Galactic Basic and Herglese",
    "effects": [
      {
        "type": "biologyRule",
        "kind": "holdBreath",
        "note": "Hold breath up to 1 hour (Hold Breath)."
      },
      {
        "type": "sizeMod",
        "carryMultiplier": 2,
        "note": "Powerful Build: carrying capacity and push/drag/lift doubles (or triples if already doubled)."
      },
      {
        "type": "speed",
        "mode": "swim",
        "base": 30
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Technology",
        "rank": 1
      },
      {
        "type": "hpMod",
        "perLevel": 1
      }
    ],
    "source": "Expanded Content",
    "language": "Herglese",
    "halfHumanTableEntries": {},
    "choiceSpecs": [],
    "skills": [
      "Technology"
    ]
  },
  {
    "name": "Ho'din",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Biological Specialists",
        "description": "You have proficiency with Medicine or Survival (your choice)."
      },
      {
        "name": "Cold Sensitivity",
        "description": "You have disadvantage on Constitution saving throws made to avoid exhaustion due to extreme cold."
      },
      {
        "name": "Crafters",
        "description": "You have proficiency with one artisan's implements of your choice."
      },
      {
        "name": "Naturalist",
        "description": "You have proficiency in the Nature skill."
      },
      {
        "name": "Rain Forest Dweller",
        "description": "Growing up in the rain forests of Moltok has left an impact. You don't treat forest terrain as difficult terrain."
      },
      {
        "name": "Reptilian Senses",
        "description": "Whenever you make a Wisdom (Perception) check related to sensing heat, you are considered to have expertise in the Perception skill."
      },
      {
        "name": "Second Heart",
        "description": "When you are reduced to 0 hit points but not killed outright, you can drop to 1 hit point instead. You can't use this feature again until you finish a long rest."
      },
      {
        "name": "Treeclimber",
        "description": "You have a climbing speed of 30 feet. You have advantage on Strength saving throws and Strength (Athletics) checks that involve climbing."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic, and Ho'Din. Ho'Din consists of croaks and hisses. Its written form includes characters derived from the shapes of Moltok flora. The Ho'Din lexicon includes a great amount of plant-based idioms and metaphors."
      }
    ],
    "skills": [
      "Nature"
    ],
    "languagesText": "Galactic Basic, and Ho'Din",
    "effects": [
      {
        "type": "saveMod",
        "abilities": [
          "Constitution"
        ],
        "mode": "disadvantage",
        "condition": "avoiding exhaustion due to extreme cold (Cold Sensitivity)"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Nature",
        "rank": 1
      },
      {
        "type": "speed",
        "mode": "walk",
        "ignoreDifficultTerrain": "forest",
        "note": "Do not treat forest terrain as difficult terrain (Rain Forest Dweller)."
      },
      {
        "type": "speed",
        "mode": "climb",
        "base": 30
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "expertise",
        "condition": "sensing heat (Reptilian Senses)"
      },
      {
        "type": "resourcePool",
        "id": "hodin_second_heart",
        "name": "Second Heart",
        "max": 1,
        "recharge": "long"
      },
      {
        "type": "zeroHpStopper",
        "name": "Second Heart",
        "mode": "auto",
        "resourceId": "hodin_second_heart",
        "note": "When reduced to 0 hit points (not killed outright), drop to 1 hit point instead (1/long rest)."
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Athletics"
        ],
        "mode": "advantage",
        "condition": "involving climbing (Treeclimber)"
      },
      {
        "type": "saveMod",
        "abilities": [
          "Strength"
        ],
        "mode": "advantage",
        "condition": "involving climbing (Treeclimber)"
      }
    ],
    "source": "Expanded Content",
    "language": "Ho'Din",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Biological Specialists",
        "kind": "explicitSkills",
        "options": [
          "Medicine",
          "Survival"
        ],
        "count": 1,
        "label": "Biological Specialists — Medicine or Survival"
      },
      {
        "traitName": "Crafters",
        "kind": "artisanImplements",
        "count": 1,
        "label": "Crafters — 1 artisan's implements"
      }
    ]
  },
  {
    "name": "Houk",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Ambusher",
        "description": "You have proficiency in the Stealth skill."
      },
      {
        "name": "Powerful Build",
        "description": "Your carrying capacity and the weight you can push, drag, or lift doubles. If it would already double, it instead triples."
      },
      {
        "name": "Surprise Attack",
        "description": "If you surprise a creature and hit it with an attack on your first turn in combat, the attack deals an extra 2d6 damage to it. You can use this trait only once per combat."
      },
      {
        "name": "Toughness",
        "description": "Your hit point maximum increases by 1, and it increases by 1 every time you gain a level."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Houkese. Houkese is mainly formed by grunts, with subtle tonal inflections to differentiate words that would otherwise sound the same. Written Houkese uses primitive ideograms with one letter to represent each simple verb, and complex pictograms to represent nouns."
      }
    ],
    "hpPerLevel": 1,
    "skills": [
      "Stealth"
    ],
    "languagesText": "Galactic Basic and Houkese",
    "effects": [
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Stealth",
        "rank": 1
      },
      {
        "type": "sizeMod",
        "carryMultiplier": 2,
        "note": "Powerful Build: carrying capacity and push/drag/lift doubles (or triples if already doubled)."
      },
      {
        "type": "combatTrait",
        "kind": "surpriseAttack",
        "note": "Surprise Attack: +2d6 damage on first-turn hit against a surprised creature (1/combat)"
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Surprise Attack",
        "summary": "First turn against a surprised creature: deal +2d6 extra damage on hit (1/combat).",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "targeted",
        "targetScope": "hostile",
        "triggerEvent": "onHit",
        "cadence": "unlimited",
        "damage": {
          "diceCount": 2,
          "dieSize": 6,
          "damageType": "weapon",
          "kind": "damage",
          "doublesOnCrit": true
        }
      },
      {
        "type": "hpMod",
        "perLevel": 1
      }
    ],
    "source": "Expanded Content",
    "language": "Houkese",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Human",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Any one"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Any two"
          ],
          "amount": 1
        }
      ],
      [
        {
          "abilities": [
            "Any four"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Defiant",
        "description": "Humans are known to be stubborn and often refuse to give up, even against the worst odds. When you or a creature you can see that can see and understand you makes an ability check, attack roll, or saving throw, you can roll a d4 and add it to their roll (no action required). Once you've used this feature, you must complete a short or long rest before you can use it again."
      },
      {
        "name": "Human Versatility",
        "description": "You gain proficiency in one skill, one tool, and one weapon of your choice."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and one extra language of your choice. Humans typically learn the languages of other peoples they deal with, including obscure dialects. They are fond of sprinkling their speech with words borrowed from other tongues: trandoshan curses, twi'lek musical expressions, chiss military phrases, and so on."
      }
    ],
    "languagesText": "Galactic Basic and one extra language of your choice",
    "effects": [
      {
        "type": "resourcePool",
        "id": "human_defiant",
        "name": "Defiant",
        "max": 1,
        "die": "d4",
        "recharge": "short"
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Defiant",
        "summary": "No action required: roll 1d4 and add it to an ability check, attack roll, or saving throw made by you or a creature you can see that can see and understand you.",
        "resourceId": "human_defiant",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "targetScope": "selfOrAllies",
        "auraRadius": "Sight",
        "resolutionKind": "utility",
        "triggerEvent": [
          "onAttack",
          "onSave"
        ]
      }
    ],
    "source": "Player's Handbook",
    "language": "Galactic Basic",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Human Versatility (Skill)",
        "kind": "skills",
        "count": 1,
        "label": "Human Versatility — 1 skill"
      },
      {
        "traitName": "Human Versatility (Tool)",
        "kind": "allTools",
        "count": 1,
        "label": "Human Versatility — 1 tool"
      },
      {
        "traitName": "Human Versatility (Weapon)",
        "kind": "allWeapons",
        "count": 1,
        "label": "Human Versatility — 1 weapon"
      },
      {
        "traitName": "Languages",
        "kind": "languages",
        "count": 1,
        "label": "Languages — 1 extra language"
      }
    ]
  },
  {
    "name": "Hutt, Adolescent",
    "size": "Medium",
    "speed": 20,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Any two"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Closed Mind",
        "description": "Hutt brains have an unusual composition which made them resistant to influence from the Force. You have advantage on Wisdom and Charisma saving throws against force powers."
      },
      {
        "name": "Natural Resistance",
        "description": "You have advantage on saving throws against poison, and you have resistance against poison damage (explained in chapter 9)."
      },
      {
        "name": "Powerful Build",
        "description": "Your carrying capacity and the weight you can push, drag, or lift doubles. If it would already double, it instead triples."
      },
      {
        "name": "Prehensile Tail",
        "description": "You have supreme control over your tail and can use it to manipulate objects as well as your hands."
      },
      {
        "name": "Shrewd Demeanor",
        "description": "You have proficiency in two Intelligence, Wisdom, or Charisma skills of your choice."
      },
      {
        "name": "Slow and Lethargic",
        "description": "Hutts are slow and generally incapable of moving quickly. You have disadvantage on Dexterity saving throws, and when determining your bonus to AC from your Dexterity, you can't add more than +3."
      },
      {
        "name": "Wealthy",
        "description": "During character creation, you start with additional credits equal to your level x your proficiency bonus x 1,000 cr."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Huttese. Hutts rarely speak Galactic Basic, even though they are perfectly able; if the person with whom they are speaking doesn't understand Huttese, they are more likely to use an interpretor than deign to speak the language of lesser species."
      }
    ],
    "languagesText": "Galactic Basic and Huttese",
    "resistances": [
      "poison"
    ],
    "effects": [
      {
        "type": "saveMod",
        "abilities": [
          "Wisdom",
          "Charisma"
        ],
        "mode": "advantage",
        "condition": "against force powers (Closed Mind)"
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage",
        "condition": "against poison (Natural Resistance)"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "poison"
      },
      {
        "type": "sizeMod",
        "carryMultiplier": 2,
        "note": "Powerful Build: carrying capacity and push/drag/lift doubles (or triples if already doubled)."
      },
      {
        "type": "biologyRule",
        "kind": "other",
        "note": "Prehensile tail can manipulate objects as well as your hands (Prehensile Tail)."
      },
      {
        "type": "saveMod",
        "abilities": [
          "Dexterity"
        ],
        "mode": "disadvantage",
        "note": "Slow and Lethargic"
      },
      {
        "type": "combatTrait",
        "kind": "maxDexAC",
        "value": 3,
        "note": "Slow and Lethargic: max +3 Dexterity bonus to AC"
      },
      {
        "type": "biologyRule",
        "kind": "other",
        "note": "Wealthy: start with {level} × {prof},000 additional credits."
      }
    ],
    "source": "Expanded Content",
    "language": "Huttese",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Shrewd Demeanor",
        "kind": "mentalSkills",
        "count": 2,
        "label": "Shrewd Demeanor — 2 Intelligence, Wisdom, or Charisma skills"
      }
    ]
  },
  {
    "name": "Iktotchi",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Strength"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Precognition",
        "description": "You can see brief fragments of the future, that allow you to turn failures into successes. When you roll a 1 on an attack roll, ability check, or saving throw, you can reroll the die and must use the new roll."
      },
      {
        "name": "Telepathy",
        "description": "You can communicate telepathically with creatures within 30 feet of you. You must share a language with the target in order to communicate in this way."
      },
      {
        "name": "Horns",
        "description": "Your horns are a natural weapon, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d6 kinetic damage."
      },
      {
        "name": "Pilot",
        "description": "You have proficiency in the Piloting skill."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Iktotchese."
      }
    ],
    "unarmed": {
      "die": 6
    },
    "skills": [
      "Piloting"
    ],
    "languagesText": "Galactic Basic and Iktotchese",
    "senses": [
      "Telepathy 30 ft"
    ],
    "effects": [
      {
        "type": "rerollRule",
        "scope": "d20",
        "trigger": "nat1",
        "condition": "attack roll, ability check, or saving throw",
        "pillLabel": "Reroll nat 1",
        "rerollKind": "dieThreshold",
        "rerollThreshold": 1,
        "rerollLimit": 1,
        "mustUseNew": true,
        "cadence": "unlimited",
        "traitName": "Precognition"
      },
      {
        "type": "sense",
        "kind": "telepathy",
        "range": 30,
        "note": "Must share a language"
      },
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Horns",
          "die": "1d6",
          "damageType": "kinetic"
        }
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Piloting",
        "rank": 1
      }
    ],
    "source": "Expanded Content",
    "language": "Iktotchese",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Ithorian",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Call for Peace",
        "description": "As an action on your turn, you can emphatically demand that your foes embrace peace, thereby distracting them. Until the end of your next turn, enemies within 10 feet of you that can see you gain disadvantage on attack rolls against your allies. Once you use this trait, you can't use it again until you finish a short or long rest."
      },
      {
        "name": "Hold Breath",
        "description": "Ithorians have a great lung capacity and can hold their breath for up to 15 minutes at a time."
      },
      {
        "name": "Law of Life",
        "description": "Ithorians have a sacred respect for the natural world, taking great care to preserve and study it. You have proficiency in the Nature skill and the bioanalysis kit."
      },
      {
        "name": "Sonic Scream",
        "description": "As an action, you can violently expel air in a 15-foot cone. When you do so, each creature in the area of the exhalation must make a Wisdom saving throw (DC = 8 + your proficiency bonus + your Constitution modifier). A creature takes 2d6 sonic damage on a failed save, and half as much damage on a successful one. The damage increases to 4d6 at 5th level, 6d6 at 11th level, and 8d6 at 17th level. This ability has no effect on constructs. You can use this feature a number of times equal to your proficiency bonus. You regain all expended uses when you complete a long rest."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Ithorese. You can understand spoken and written Galactic Basic, but your vocal cords do not allow you to speak it."
      }
    ],
    "skills": [
      "Nature"
    ],
    "languagesText": "Ithorese; understands Galactic Basic (cannot speak it)",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Call for Peace",
        "summary": "Action: until the end of your next turn, enemies within 10 feet of you that can see you gain disadvantage on attack rolls against your allies.",
        "resourceId": "ithorian_peace",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "endOfOwnNextTurn"
        },
        "toggleEffect": {
          "name": "Call for Peace",
          "note": "Enemies within 10 ft that see you have disadvantage attacking allies"
        },
        "resolutionKind": "targeted",
        "targetScope": "hostile",
        "auraRadius": "10 ft.",
        "aoe": {
          "shape": "radius",
          "size": 10,
          "origin": "self",
          "excludesSelf": true
        },
        "traitName": "Call for Peace"
      },
      {
        "type": "resourcePool",
        "id": "ithorian_peace",
        "name": "Call for Peace",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "biologyRule",
        "kind": "holdBreath",
        "note": "Hold breath up to 15 minutes (Hold Breath)."
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Nature",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "tool",
        "target": "Bioanalysis kit",
        "rank": 1
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Sonic Scream",
        "summary": "15-ft cone: Wisdom save (DC {dcCON}) or 2d6 sonic damage (4d6 at 5th, 6d6 at 11th, 8d6 at 17th; half on success; no effect on constructs).",
        "resourceId": "ithorian_scream",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "targeted",
        "targetScope": "hostile",
        "cadence": "unlimited",
        "aoe": {
          "shape": "cone",
          "size": 15,
          "origin": "self",
          "excludesSelf": true
        },
        "save": {
          "ability": "Wisdom",
          "dcFormula": "{dcCON}",
          "saveEffect": "half"
        },
        "damage": {
          "diceCount": 2,
          "dieSize": 6,
          "damageType": "sonic",
          "kind": "damage"
        },
        "scaling": {
          "mode": "characterLevel",
          "tiers": [
            {
              "level": 1,
              "formula": "2d6"
            },
            {
              "level": 5,
              "formula": "4d6"
            },
            {
              "level": 11,
              "formula": "6d6"
            },
            {
              "level": 17,
              "formula": "8d6"
            }
          ]
        }
      },
      {
        "type": "resourcePool",
        "id": "ithorian_scream",
        "name": "Sonic Scream",
        "max": "proficiency",
        "recharge": "long"
      },
      {
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Call for Peace",
        "pillLabel": "Foes in 10 ft disadv vs allies",
        "text": "Enemies within 10 feet of you that can see you have disadvantage on attack rolls against your allies until the end of your next turn.",
        "when": {
          "activeEffect": "Call for Peace"
        }
      }
    ],
    "source": "Player's Handbook",
    "language": "Ithorese",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Jawa",
    "size": "Small",
    "speed": 25,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Darkvision",
        "description": "You have a keen eyesight, especially in the dark. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can’t discern color in darkness, only shades of gray."
      },
      {
        "name": "Grovel, Cower, and Beg",
        "description": "As an action on your turn, you can cower pathetically to distract nearby foes. Until the end of your next turn, your allies gain advantage on attack rolls against enemies within 10 feet of you that can see you. Once you use this trait, you can’t use it again until you finish a short or long rest."
      },
      {
        "name": "Heat Adaptation",
        "description": "You have advantage on Constitution saving throws made to avoid exhaustion due to extreme heat."
      },
      {
        "name": "Tech Dabbler",
        "description": "You know the *ion blast* at-will tech power. When you reach 3rd level, you learn and can cast the *repair droid* tech power once per long rest. When you reach 5th level, you learn and can cast the *hold droid* tech power once per long rest. Your techcasting ability is Intelligence. You do not require use of a wristpad for these powers."
      },
      {
        "name": "Thieving",
        "description": "You have proficiency in the Sleight of Hand skill."
      },
      {
        "name": "Tinker",
        "description": "You have proficiency with tinker’s implements. You can use these and spend 1 hour and 100 cr worth of materials to construct a Tiny Device (AC 5, 1 hp). You can take the Use an Object action to have your device cause one of the following effects: create a small explosion, create a repeating loud noise for 1 minute, create smoke for 1 minute, cause a small electrical fire. You can maintain a number of these devices up to your proficiency bonus at once, and a device stops functioning after 24 hours away from you. You can dismantle the device to reclaim the materials used to create it."
      },
      {
        "name": "Undersized",
        "description": "Your small stature makes it hard for you to wield bigger weapons. You can’t use heavy shields. Additionally, you can’t use martial weapons with the two-handed property unless it also has the light property, and if a martial weapon has the versatile property, you can only wield it in two hands."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Jawaese (and the Jawa Trade Language). You can understand spoken and written Galactic Basic, but your vocal cords do not allow you to speak it. Jawaese blends quickly spoken, semi-meaningless syllables with scents to be understood. To more easily bargain and trade with other species, they rely on a simplified variant called the Jawa Trade language which removes the use of scent."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "skills": [
      "Sleight of Hand"
    ],
    "languagesText": "Jawaese (and the Jawa Trade Language); understands Galactic Basic (cannot speak it)",
    "effects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Grovel, Cower, and Beg",
        "summary": "Action: until end of next turn, allies have advantage on attacks vs enemies within 10 ft seeing you.",
        "resourceId": "jawa_cower",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "endOfOwnNextTurn"
        },
        "toggleEffect": {
          "name": "Grovel, Cower, and Beg",
          "note": "Allies have advantage attacking enemies within 10 ft that see you"
        },
        "resolutionKind": "targeted",
        "targetScope": "hostile",
        "auraRadius": "10 ft.",
        "aoe": {
          "shape": "radius",
          "size": 10,
          "origin": "self",
          "excludesSelf": true
        },
        "traitName": "Grovel, Cower, and Beg"
      },
      {
        "type": "resourcePool",
        "id": "jawa_cower",
        "name": "Grovel, Cower, and Beg",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Grovel, Cower, and Beg",
        "pillLabel": "Allies adv vs foes in 10 ft",
        "text": "Allies gain advantage on attack rolls against enemies within 10 feet of you that can see you until the end of your next turn.",
        "when": {
          "activeEffect": "Grovel, Cower, and Beg"
        }
      },
      {
        "type": "saveMod",
        "abilities": [
          "Constitution"
        ],
        "mode": "advantage",
        "condition": "avoiding exhaustion due to extreme heat (Heat Adaptation)"
      },
      {
        "type": "grantPower",
        "power": "Ion Blast",
        "powerType": "tech",
        "countsAgainstKnown": false,
        "atWill": true,
        "castingAbility": "Intelligence"
      },
      {
        "type": "grantPower",
        "power": "Repair Droid",
        "powerType": "tech",
        "countsAgainstKnown": false,
        "freeCasts": 1,
        "recharge": "long",
        "castingAbility": "Intelligence",
        "when": {
          "minLevel": 3
        }
      },
      {
        "type": "grantPower",
        "power": "Hold Droid",
        "powerType": "tech",
        "countsAgainstKnown": false,
        "freeCasts": 1,
        "recharge": "long",
        "castingAbility": "Intelligence",
        "when": {
          "minLevel": 5
        }
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Tech Dabbler",
        "text": "Intelligence is your techcasting ability for Ion Blast (at-will), Repair Droid (3rd level, 1/long rest), and Hold Droid (5th level, 1/long rest); no wristpad required."
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Sleight of Hand",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "tool",
        "target": "Tinker's implements",
        "rank": 1
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "cadence": "unlimited",
        "name": "Tinker (Tiny Device)",
        "summary": "Use an Object: activate a Tiny Device (AC 5, 1 HP; maintain up to {prof}; 1 hr + 100 cr to build) for a small explosion, repeating loud noise (1 minute), smoke (1 minute), or a small electrical fire.",
        "durationSpec": {
          "anchor": "timed",
          "value": 1,
          "unit": "minute"
        },
        "resolutionKind": "standardAction",
        "targetScope": "none",
        "standardActionId": "useObject",
        "modifiesActions": [
          "Use an Object"
        ]
      },
      {
        "type": "combatTrait",
        "kind": "undersized",
        "note": "Cannot use heavy shields or non-light two-handed martial weapons; versatile martial weapons require two hands (Undersized)."
      }
    ],
    "source": "Player's Handbook",
    "language": "Jawaese",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Kage",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Animal Handler",
        "description": "You are proficient in Animal Handling."
      },
      {
        "name": "Athletic",
        "description": "You have proficiency in the Athletics skill."
      },
      {
        "name": "Strong-Legged",
        "description": "When you make a long jump, you can cover a number of feet up to twice your Strength score. When you make a high jump, you can leap a number of feet up into the air equal to 3 + twice your Strength modifier."
      },
      {
        "name": "Sunlight Sensitivity",
        "description": "You have disadvantage on attack rolls and on Wisdom (Perception) checks that rely on sight when you, the target of your attack, or whatever you are trying to perceive is in direct sunlight."
      },
      {
        "name": "Superior Darkvision",
        "description": "You've lived most of your life without direct sunlight. You can see in dim light within 120 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Unarmed Combatant",
        "description": "Your unarmed strikes deal 1d4 kinetic damage and have the finesse property."
      },
      {
        "name": "Weapon Training",
        "description": "Kage are adept warriors. You are proficient with the electroprod and electrostaff."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and one language of your choice."
      }
    ],
    "unarmed": {
      "die": 4,
      "finesse": true
    },
    "senses": [
      "Darkvision 120 ft"
    ],
    "skills": [
      "Animal Handling",
      "Athletics"
    ],
    "languagesText": "Galactic Basic and one language of your choice",
    "effects": [
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Animal Handling",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Athletics",
        "rank": 1
      },
      {
        "type": "speed",
        "mode": "walk",
        "jumpMultiplier": 2,
        "note": "Strong-Legged: long jump up to {strScore2x} ft; high jump {highJump2x} ft."
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "disadvantage",
        "condition": "relying on sight in direct sunlight (Sunlight Sensitivity)"
      },
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Sunlight Sensitivity",
        "text": "Disadvantage on attack rolls when you or your target is in direct sunlight."
      },
      {
        "type": "biologyRule",
        "kind": "sunlightSensitivity",
        "note": "Disadvantage on attack rolls and sight-based Perception checks in direct sunlight (Sunlight Sensitivity)."
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 120
      },
      {
        "type": "weaponRule",
        "kind": "unarmedDie",
        "params": {
          "die": "1d4",
          "damageType": "kinetic",
          "finesse": true
        }
      },
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "Electroprod",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "Electrostaff",
        "rank": 1
      }
    ],
    "source": "Expanded Content",
    "language": "Galactic Basic",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Languages",
        "kind": "languages",
        "count": 1,
        "label": "Languages — 1 extra language"
      }
    ]
  },
  {
    "name": "Kaleesh",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Darkvision",
        "description": "The thermal pits under a Kaleesh's eyes grant darkvision. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Weapon Training",
        "description": "Kaleesh are adept hunters. You are proficient with the blaster carbine, vibroblade, vibropike, and, vibrospear."
      },
      {
        "name": "Keen Smell",
        "description": "You have advantage on Wisdom (Perception) checks that rely on smell."
      },
      {
        "name": "Tracker",
        "description": "You have proficiency in the Survival skill. Additionally, you are considered to have expertise in Wisdom (Survival) checks made to track a creature if that creature has a scent."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Kaleesh."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "skills": [
      "Survival"
    ],
    "languagesText": "Galactic Basic and Kaleesh",
    "effects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "Blaster Carbine",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "Vibroblade",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "Vibropike",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "Vibrospear",
        "rank": 1
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "relying on smell (Keen Smell)"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Survival",
        "rank": 1
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Survival"
        ],
        "mode": "expertise",
        "condition": "tracking a creature that has a scent (Tracker)"
      }
    ],
    "source": "Expanded Content",
    "language": "Kaleesh",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Kalleran",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Amphibious",
        "description": "You can breathe air and water."
      },
      {
        "name": "Flexible",
        "description": "You have advantage on Dexterity (Acrobatics) checks that involve flexibility."
      },
      {
        "name": "Keen Hearing",
        "description": "You have advantage on Wisdom (Perception) checks that involve hearing."
      },
      {
        "name": "Prehensile Feet",
        "description": "You have supreme control over your feet and can use them to manipulate objects as well as your hands."
      },
      {
        "name": "Snap Senses",
        "description": "Through your antenna, you can sense incoming danger and react accordingly. When you roll for initiative, you can choose to gain advantage on the roll. Alternatively, if you are surprised, you may act normally on your first turn. Once you've used this trait, you can't use it again until you finish a short or long rest."
      },
      {
        "name": "Swim",
        "description": "You have a swimming speed of 30 feet."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Kall. Kall depends upon distinct antenna movements communicate correctly. This leads to this characteristic antenna movement when kallerans speak Galactic Basic. Because antenna movement is an integral part of Kall, it is difficult for most other species to master."
      }
    ],
    "languagesText": "Galactic Basic and Kall",
    "effects": [
      {
        "type": "biologyRule",
        "kind": "amphibious",
        "note": "Breathe air and water."
      },
      {
        "type": "biologyRule",
        "kind": "other",
        "note": "Prehensile feet can manipulate objects as well as your hands (Prehensile Feet)."
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Acrobatics"
        ],
        "mode": "advantage",
        "condition": "involving flexibility (Flexible)"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "involving hearing (Keen Hearing)"
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Snap Senses",
        "summary": "Gain advantage on an Initiative roll, or act normally on your first turn if surprised.",
        "resourceId": "kalleran_snap_senses",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "utility",
        "targetScope": "self",
        "triggerEvent": "onRollInitiative"
      },
      {
        "type": "resourcePool",
        "id": "kalleran_snap_senses",
        "name": "Snap Senses",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "initiativeMod",
        "note": "Snap Senses (1/short or long rest): gain advantage on an Initiative roll, or act normally on your first turn if surprised."
      },
      {
        "type": "speed",
        "mode": "swim",
        "base": 30
      }
    ],
    "source": "Expanded Content",
    "language": "Kall",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Kaminoan",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Geneticist",
        "description": "You have proficiency in the Medicine skill."
      },
      {
        "name": "Long-Limbed",
        "description": "When you make a melee attack on your turn, your reach for it is 5 feet greater than normal."
      },
      {
        "name": "Tech Dabbler",
        "description": "You know the *temporary boost* at-will tech power. Your techcasting ability is Intelligence. You do not require use of a wristpad for this power."
      },
      {
        "name": "Ultraviolet Sight",
        "description": "Whenever you make a Wisdom (Perception) check related to sight, you are considered to have expertise in the Perception skill."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Kaminoan. Kaminoan is characterized by its flowing water-like sound."
      }
    ],
    "skills": [
      "Medicine"
    ],
    "languagesText": "Galactic Basic and Kaminoan",
    "effects": [
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Medicine",
        "rank": 1
      },
      {
        "type": "weaponRule",
        "kind": "reach",
        "params": {
          "bonusFeet": 5,
          "onYourTurnOnly": true
        }
      },
      {
        "type": "grantPower",
        "power": "Temporary Boost",
        "powerType": "tech",
        "countsAgainstKnown": false,
        "atWill": true,
        "castingAbility": "Intelligence"
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Tech Dabbler",
        "text": "Intelligence is your techcasting ability for Temporary Boost (at-will); no wristpad required."
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "expertise",
        "condition": "related to sight (Ultraviolet Sight)"
      }
    ],
    "source": "Expanded Content",
    "language": "Kaminoan, Galactic Basic",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Karkarodon",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Strength"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Aggressive",
        "description": "As a bonus action, you can move up to your speed toward an enemy of your choice that you can see or hear. You must end this move closer to the enemy than you started."
      },
      {
        "name": "Amphibious",
        "description": "You can breathe air and water."
      },
      {
        "name": "Bite",
        "description": "Your sharp teeth are a natural weapon, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d6 kinetic damage. Lastly, as a bonus action, you can perform a special bite attack. On a hit, the target suffers the attack's normal effects, you gain temporary hit points equal to your Constitution modifier (minimum of 1), and you can't use this trait again until you finish a short or long rest."
      },
      {
        "name": "Swim",
        "description": "You have a swimming speed of 30 feet."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Karkaran. Karkaran is characterized by its fierce sounds."
      }
    ],
    "unarmed": {
      "die": 6
    },
    "languagesText": "Galactic Basic and Karkaran",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Aggressive",
        "summary": "Bonus action: move up to your speed toward an enemy you can see or hear (must end closer).",
        "cadence": "unlimited",
        "resolutionKind": "delegated",
        "targetScope": "self",
        "delegateTo": "move",
        "durationSpec": {
          "anchor": "instant"
        }
      },
      {
        "type": "biologyRule",
        "kind": "amphibious",
        "note": "Breathe air and water"
      },
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Bite",
          "die": "1d6",
          "damageType": "kinetic"
        }
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Bite (Temporary HP)",
        "summary": "Bonus action special bite: on hit, gain {conModMin1} temporary HP (use expended only on hit).",
        "resourceId": "karkarodon_bite",
        "effect": "applyTempHPCon",
        "cadence": "oncePerShortRest",
        "resolutionKind": "delegated",
        "targetScope": "hostile",
        "delegateTo": "weaponAttack",
        "delegateWeaponScope": "unarmed",
        "durationSpec": {
          "anchor": "instant"
        },
        "damage": {
          "formula": "{conModMin1}",
          "kind": "tempHP"
        },
        "riders": [
          {
            "timing": "onHit",
            "note": "Gain {conModMin1} temporary HP on hit."
          }
        ]
      },
      {
        "type": "resourcePool",
        "id": "karkarodon_bite",
        "name": "Bite",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "speed",
        "mode": "swim",
        "base": 30
      }
    ],
    "source": "Expanded Content",
    "language": "Karkaran",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Kel Dor",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Darkvision",
        "description": "Your natural evolution allows you to see what others do not in dim and dark conditions. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Foreign Biology",
        "description": "You cannot breathe oxygen. The kel dors have created a breathing apparatus to negate the negative effects of living in an oxygen rich environment, but if your mask is removed while you are in such an environment, you lose consciousness."
      },
      {
        "name": "Life in the Void",
        "description": "You have resistance to necrotic damage, and while exposed to the vacuum of space, you can survive for a number of hours equal to your Constitution modifier (minimum 1 hour), instead of a number of rounds."
      },
      {
        "name": "Telepathy",
        "description": "You can communicate telepathically with creatures within 30 feet of you. You must share a language with the target in order to communicate in this way."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Kel Dor."
      }
    ],
    "senses": [
      "Darkvision 60 ft",
      "Telepathy 30 ft"
    ],
    "resistances": [
      "necrotic"
    ],
    "languagesText": "Galactic Basic and Kel Dor",
    "effects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "necrotic"
      },
      {
        "type": "sense",
        "kind": "telepathy",
        "range": 30,
        "note": "Must share a language."
      },
      {
        "type": "biologyRule",
        "kind": "foreignBiology",
        "note": "Cannot breathe oxygen (requires breathing mask; lose consciousness if removed in an oxygen-rich environment)."
      },
      {
        "type": "biologyRule",
        "kind": "spaceSurvival",
        "note": "Survive up to {conModMin1} hour(s) in the vacuum of space instead of rounds (Life in the Void)."
      }
    ],
    "source": "Player's Handbook",
    "language": "Kel Dor",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Kiffar",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength",
            "Dexterity"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom",
            "Charisma"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Iron Will",
        "description": "You have advantage on saving throws against being charmed."
      },
      {
        "name": "Nimble Reflexes",
        "description": "Kiffar are naturally adapted to avoiding the Force. You have advantage on Dexterity and Intelligence saving throws against force powers."
      },
      {
        "name": "Tribal Warrior",
        "description": "You have proficiency with two vibroweapons of your choice."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and one extra language of your choice. Kiffar never had a tongue to call their own, using Galactic Basic as far back as their history goes."
      },
      {
        "name": "Kiffar Heritage",
        "description": "A small percentage of the kiffar population are naturally Force-sensitive, able to read the memories contained within inanimate objects, while others train to become proud guardians of their home sector. You choose one of the following heritages:"
      }
    ],
    "languagesText": "Galactic Basic and one extra language of your choice",
    "effects": [
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage",
        "condition": "against being charmed (Iron Will)"
      },
      {
        "type": "saveMod",
        "abilities": [
          "Dexterity",
          "Intelligence"
        ],
        "mode": "advantage",
        "condition": "against force powers (Nimble Reflexes)"
      }
    ],
    "source": "Expanded Content",
    "language": "Galactic Basic",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Tribal Warrior",
        "kind": "vibro",
        "count": 2,
        "label": "Tribal Warrior — 2 vibroweapons"
      },
      {
        "traitName": "Languages",
        "kind": "languages",
        "count": 1,
        "label": "Languages — 1 extra language"
      }
    ]
  },
  {
    "name": "Killik",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Four-Armed",
        "description": "Killiks have four arms which they can use independently of one another. You can only gain the benefit of items held by two of your arms at any given time, and once per round you can switch which arms you are benefiting from (no action required)."
      },
      {
        "name": "Hardened Carapace",
        "description": "While you are unarmored or wearing light armor, your AC is 13 + your Dexterity modifier."
      },
      {
        "name": "Strong-Legged",
        "description": "When you make a long jump, you can cover a number of feet up to twice your Strength score. When you make a high jump, you can leap a number of feet up into the air equal to 3 + twice your Strength modifier."
      },
      {
        "name": "Telepathy",
        "description": "You can communicate telepathically with creatures within 30 feet of you. You must share a language with the target in order to communicate in this way."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Killik. You can understand spoken and written Galactic Basic, but your vocal cords do not allow you to speak it."
      }
    ],
    "naturalArmor": {
      "base": 13,
      "addDex": true,
      "allowLightArmor": true
    },
    "languagesText": "Killik; understands Galactic Basic",
    "senses": [
      "Telepathy 30 ft"
    ],
    "effects": [
      {
        "type": "combatTrait",
        "kind": "fourArmed",
        "cadence": "oncePerRound",
        "note": "Four arms (benefit from 2 at a time; once per round free switch)"
      },
      {
        "type": "acFormula",
        "label": "Hardened Carapace (13 + DEX)",
        "base": 13,
        "abilities": [
          "Dexterity"
        ],
        "requiresUnarmored": true,
        "allowLightArmor": true
      },
      {
        "type": "speed",
        "mode": "walk",
        "jumpMultiplier": 2,
        "note": "Long jump up to {strScore2x} ft; high jump {highJump2x} ft (Strong-Legged)"
      },
      {
        "type": "sense",
        "kind": "telepathy",
        "range": 30,
        "note": "Must share a language"
      }
    ],
    "source": "Expanded Content",
    "language": "Killik",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Klatooinian",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 1
        },
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 1
        },
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Enforcer",
        "description": "You are proficient in the Intimidation skill. When you take the Help action to give an ally advantage on an Intimidation check, they gain a bonus to the roll equal to your proficiency bonus."
      },
      {
        "name": "Toughness",
        "description": "Your hit point maximum increases by 1, and it increases by 1 every time you gain a level."
      },
      {
        "name": "Weapon Training",
        "description": "Klatooinians are trained to fight from a young age. You have proficiency in two martial vibroweapons of your choice."
      },
      {
        "name": "Wisdom of the Elders",
        "description": "You are proficient in the Lore skill."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic, Klatooinian, and Huttese. Klatooinian is a gutteral, barking language, with many loanwords adopted from Huttese over the centuries."
      }
    ],
    "hpPerLevel": 1,
    "languagesText": "Galactic Basic, Klatooinian, and Huttese",
    "effects": [
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Intimidation",
        "rank": 1
      },
      {
        "type": "contextualNote",
        "surface": "skills",
        "skills": [
          "Intimidation"
        ],
        "title": "Enforcer",
        "text": "When you take the Help action to give an ally advantage on an Intimidation check, they gain a +{prof} bonus.",
        "modifiesActions": [
          "Help"
        ]
      },
      {
        "type": "hpMod",
        "perLevel": 1
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Lore",
        "rank": 1
      }
    ],
    "source": "Expanded Content",
    "language": "Huttese, Klatooinian",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Weapon Training",
        "kind": "martialVibro",
        "count": 2,
        "label": "Weapon Training — 2 martial vibroweapons"
      }
    ],
    "skills": [
      "Intimidation",
      "Lore"
    ]
  },
  {
    "name": "Kubaz",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Art Obsession",
        "description": "Whenever you make an ability check related to the acquisition or location of art or valuables, you are considered proficient in the check. If you would already be proficient, you instead have expertise."
      },
      {
        "name": "Darkvision",
        "description": "You have a keen eyesight, especially in the dark. You can see in dim light within 120 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Deft Hand",
        "description": "You have proficiency in one of the following skills: Deception, Sleight of Hand, or Stealth."
      },
      {
        "name": "Keen Smell",
        "description": "You have advantage on Wisdom (Perception) checks that rely on smell."
      },
      {
        "name": "Slicer",
        "description": "You have proficiency with the Technology skill and the slicer's kit."
      },
      {
        "name": "Sunlight Sensitivity",
        "description": "You have disadvantage on attack rolls and on Wisdom (Perception) checks that rely on sight when you, the target of your attack, or whatever you are trying to perceive is in direct sunlight."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Kubazian. Kubazian is comprised of a unique series of whirring, nasally syllables, causing Kubaz to have a high-pitched accent when speaking other languages."
      }
    ],
    "senses": [
      "Darkvision 120 ft"
    ],
    "skills": [
      "Technology"
    ],
    "languagesText": "Galactic Basic and Kubazian",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": "all",
        "mode": "expertise",
        "condition": "acquiring or locating art or valuables — proficient, or expertise if already proficient (Art Obsession)"
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 120
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "relying on smell (Keen Smell)"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Technology",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "tool",
        "target": "Slicer's kit",
        "rank": 1
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "disadvantage",
        "condition": "relying on sight in direct sunlight (Sunlight Sensitivity)"
      },
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Sunlight Sensitivity",
        "text": "Disadvantage on attack rolls when you or your target is in direct sunlight."
      },
      {
        "type": "biologyRule",
        "kind": "sunlightSensitivity",
        "note": "Disadvantage on attack rolls and sight-based Perception checks in direct sunlight."
      }
    ],
    "source": "Expanded Content",
    "language": "Kubazian",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Deft Hand",
        "kind": "explicitSkills",
        "options": [
          "Deception",
          "Sleight of Hand",
          "Stealth"
        ],
        "count": 1,
        "label": "Deft Hand — 1 skill"
      }
    ]
  },
  {
    "name": "Kushiban",
    "size": "Small",
    "speed": 25,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Grovel, Cower, and Beg",
        "description": "As an action on your turn, you can cower pathetically to distract nearby foes. Until the end of your next turn, your allies gain advantage on attack rolls against enemies within 10 feet of you that can see you. Once you use this trait, you can't use it again until you finish a short or long rest."
      },
      {
        "name": "Hide",
        "description": "You have a thick hide. While you are unarmored or wearing light armor, your AC is 12 + your Dexterity modifier. Additionally, your thick hide is naturally adapted to cold climates, as described in chapter 5 of the Dungeon Master's Guide."
      },
      {
        "name": "Mask of the Wild",
        "description": "You can attempt to hide even when you are only lightly obscured by foliage, heavy rain, falling snow, mist, and other natural phenomena."
      },
      {
        "name": "Nimble Agility",
        "description": "Your reflexes and agility allow you to move with a burst of speed. When you move on your turn in combat, you can double your speed until the end of the turn. Once you use this trait, you can't use it again until you move 0 feet on one of your turns."
      },
      {
        "name": "Stealthy",
        "description": "You are proficient in the Stealth skill."
      },
      {
        "name": "Undersized",
        "description": "Your small stature makes it hard for you to wield bigger weapons. You can't use heavy shields. Additionally, you can't use martial weapons with the two-handed property unless it also has the light property, and if a martial weapon has the versatile property, you can only wield it in two hands."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Kushiban. Kushiban has a bubbly, joyful tone to it."
      }
    ],
    "naturalArmor": {
      "base": 12,
      "addDex": true,
      "allowLightArmor": true
    },
    "languagesText": "Galactic Basic and Kushiban",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Grovel, Cower, and Beg",
        "summary": "Action: until end of next turn, allies have advantage on attacks vs enemies within 10 ft seeing you.",
        "resourceId": "kushiban_cower",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "endOfOwnNextTurn"
        },
        "resolutionKind": "targeted",
        "targetScope": "hostile",
        "auraRadius": "10 ft.",
        "aoe": {
          "shape": "radius",
          "size": 10,
          "origin": "self",
          "excludesSelf": true
        },
        "toggleEffect": {
          "name": "Grovel, Cower, and Beg",
          "note": "Allies have advantage attacking enemies within 10 ft that see you"
        },
        "traitName": "Grovel, Cower, and Beg"
      },
      {
        "type": "resourcePool",
        "id": "kushiban_cower",
        "name": "Grovel, Cower, and Beg",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "acFormula",
        "label": "Hide (12 + DEX)",
        "base": 12,
        "abilities": [
          "Dexterity"
        ],
        "requiresUnarmored": true,
        "allowLightArmor": true
      },
      {
        "type": "biologyRule",
        "kind": "coldAdapted",
        "note": "Thick hide naturally adapted to cold climates (Hide)."
      },
      {
        "type": "contextualNote",
        "surface": "skills",
        "skills": [
          "Stealth"
        ],
        "title": "Mask of the Wild",
        "text": "Attempt to hide when lightly obscured by foliage, heavy rain, falling snow, mist, and other natural phenomena.",
        "modifiesActions": [
          "Hide"
        ]
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Nimble Agility",
        "summary": "When you move on your turn in combat, double your speed until the end of the turn (recharges when you move 0 ft on one of your turns).",
        "resourceId": "kushiban_agility",
        "durationSpec": {
          "anchor": "endOfOwnTurn"
        },
        "toggleEffect": {
          "name": "Nimble Agility",
          "note": "2× speed (recharges on 0 ft move)"
        },
        "resolutionKind": "selfToggle",
        "targetScope": "self",
        "cadence": "unlimited",
        "traitName": "Nimble Agility"
      },
      {
        "type": "speed",
        "mode": "walk",
        "multiplier": 2,
        "when": {
          "activeEffect": "Nimble Agility"
        }
      },
      {
        "type": "resourcePool",
        "id": "kushiban_agility",
        "name": "Nimble Agility",
        "max": 1,
        "recharge": "zeroMove",
        "rechargeNote": "Recharges when you move 0 feet on one of your turns"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Stealth",
        "rank": 1
      },
      {
        "type": "combatTrait",
        "kind": "undersized",
        "note": "Cannot use heavy shields or non-light two-handed martial weapons; versatile martial weapons require two hands (Undersized)."
      },
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Grovel, Cower, and Beg",
        "pillLabel": "Allies adv vs foes in 10 ft",
        "text": "Allies gain advantage on attack rolls against enemies within 10 feet of you that can see you until the end of your next turn.",
        "when": {
          "activeEffect": "Grovel, Cower, and Beg"
        }
      }
    ],
    "source": "Expanded Content",
    "language": "Kushiban",
    "halfHumanTableEntries": {},
    "choiceSpecs": [],
    "skills": [
      "Stealth"
    ]
  },
  {
    "name": "Kyuzo",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Darkvision",
        "description": "Your natural evolution allows you to see what others do not in dim and dark conditions. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Foreign Biology",
        "description": "Kyuzo struggle in atmospheres other than those of Phatrong. You wear a filter mask, and if your mask is removed while you are in such an environment, you lose consciousness."
      },
      {
        "name": "Long-Limbed",
        "description": "When you make a melee attack on your turn, your reach for it is 5 feet greater than normal."
      },
      {
        "name": "Strong-Legged",
        "description": "When you make a long jump, you can cover a number of feet up to twice your Strength score. When you make a high jump, you can leap a number of feet up into the air equal to 3 + twice your Strength modifier."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Kyuzo. Kyuzo is characterized by short words and quick phrases. Kyuzo struggle with Galactic Basic as it is grammatically dissimilar to Kyuzo."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "languagesText": "Galactic Basic and Kyuzo",
    "effects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "biologyRule",
        "kind": "foreignBiology",
        "note": "Requires filter mask outside Phatrong atmosphere; lose consciousness if removed."
      },
      {
        "type": "weaponRule",
        "kind": "reach",
        "params": {
          "bonusFeet": 5,
          "onYourTurnOnly": true
        }
      },
      {
        "type": "speed",
        "mode": "walk",
        "jumpMultiplier": 2,
        "note": "Strong-Legged: long jump up to {strScore2x} ft; high jump {highJump2x} ft."
      }
    ],
    "source": "Expanded Content",
    "language": "Kyuzo",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Lannik",
    "size": "Small",
    "speed": 25,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Closed Mind",
        "description": "Lanniks have a natural attunement for the Force, which makes them resistant to its powers. You have advantage on Wisdom and Charisma saving throws against force powers."
      },
      {
        "name": "Force-Sensitive",
        "description": "You know the *guidance* at-will force power. When you reach 3rd level, you learn and can cast the *valor* force power once per day. When you reach 5th level, you learn and can cast the *force enlightenment* force power once per day. Wisdom is your forcecasting ability for these powers."
      },
      {
        "name": "Keen Hearing",
        "description": "You have advantage on Wisdom (Perception) checks that rely on hearing."
      },
      {
        "name": "Undersized",
        "description": "Your small stature makes it hard for you to wield bigger weapons. You can't use heavy shields. Additionally, you can't use martial weapons with the two-handed property unless it also has the light property, and if a martial weapon has the versatile property, you can only wield it in two hands."
      },
      {
        "name": "Wisdom of the Elders",
        "description": "You are proficient in the Lore skill."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Lannik. Due to their large ears, the Lannik language is spoken softly, and it is considered insulting to shout."
      }
    ],
    "languagesText": "Galactic Basic and Lannik",
    "effects": [
      {
        "type": "saveMod",
        "abilities": [
          "Wisdom",
          "Charisma"
        ],
        "mode": "advantage",
        "condition": "against force powers (Closed Mind)"
      },
      {
        "type": "grantPower",
        "power": "Guidance",
        "powerType": "force",
        "countsAgainstKnown": false,
        "atWill": true,
        "castingAbility": "Wisdom"
      },
      {
        "type": "grantPower",
        "power": "Valor",
        "powerType": "force",
        "countsAgainstKnown": false,
        "freeCasts": 1,
        "recharge": "long",
        "castingAbility": "Wisdom",
        "when": {
          "minLevel": 3
        }
      },
      {
        "type": "grantPower",
        "power": "Force Enlightenment",
        "powerType": "force",
        "countsAgainstKnown": false,
        "freeCasts": 1,
        "recharge": "long",
        "castingAbility": "Wisdom",
        "when": {
          "minLevel": 5
        }
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Force-Sensitive",
        "text": "Wisdom is your forcecasting ability for Guidance (at-will), Valor (3rd level, 1/day), and Force Enlightenment (5th level, 1/day)."
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "relying on hearing (Keen Hearing)"
      },
      {
        "type": "combatTrait",
        "kind": "undersized",
        "note": "Cannot use heavy shields or non-light two-handed martial weapons; versatile martial weapons require two hands (Undersized)."
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Lore",
        "rank": 1
      }
    ],
    "source": "Expanded Content",
    "language": "Lannik",
    "halfHumanTableEntries": {},
    "choiceSpecs": [],
    "skills": [
      "Lore"
    ]
  },
  {
    "name": "Lasat",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Bo-rifle Training",
        "description": "You have proficiency with blaster rifles, bo-rifles, and vibrostaffs."
      },
      {
        "name": "Climbing",
        "description": "You have a climbing speed of 30 feet."
      },
      {
        "name": "Darkvision",
        "description": "Your vision can easily cut through darkness. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Keen Hearing and Sight",
        "description": "You have advantage on Wisdom (Perception) checks that rely on hearing or sight."
      },
      {
        "name": "Powerful Build",
        "description": "Your carrying capacity and the weight you can push, drag, or lift doubles. If it would already double, it instead triples."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Lasat, a language whose *r*'s are difficult to replicate by most other species."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "weaponProficiencies": [
      "blaster rifle",
      "bo-rifle",
      "vibrostaff"
    ],
    "languagesText": "Galactic Basic and Lasat",
    "effects": [
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "Blaster Rifle",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "Bo-Rifle",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "Vibrostaff",
        "rank": 1
      },
      {
        "type": "speed",
        "mode": "climb",
        "base": 30
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "relying on hearing or sight"
      },
      {
        "type": "sizeMod",
        "carryMultiplier": 2,
        "note": "Powerful Build: carrying capacity and push/drag/lift doubles (or triples if already doubled)."
      }
    ],
    "source": "Expanded Content",
    "language": "Lasat",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Lurmen",
    "size": "Small",
    "speed": 25,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Darkvision",
        "description": "You have a keen eyesight, especially in the dark. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Natural Healer",
        "description": "You have proficiency in the Medicine and Nature skills, and the bioanalysis kit."
      },
      {
        "name": "Prehensile Tail and Feet",
        "description": "You have supreme control over your tail and feet and can use them to manipulate objects as well as your hands."
      },
      {
        "name": "Rolling Agility",
        "description": "As a lurmen, you can run on all fours, or curl into a ball, to move quickly along the ground. When you move on your turn in combat, you can double your speed until the end of the turn. Once you use this trait, you can't use it again until you move 0 feet on one of your turns."
      },
      {
        "name": "Treeclimber",
        "description": "You have a climbing speed of 25 feet. You have advantage on Strength saving throws and Strength (Athletics) checks that involve climbing."
      },
      {
        "name": "Undersized",
        "description": "Your small stature makes it hard for you to wield bigger weapons. You can't use heavy shields. Additionally, you can't use martial weapons with the two-handed property unless it also has the light property, and if a martial weapon has the versatile property, you can only wield it in two hands."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Lurmese. Lurmese is a name collectively given to the various tribal languages spoken by the lurmen people. While each language is distinct, shared phrases allow translation between dialects."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "skills": [
      "Medicine",
      "Nature"
    ],
    "languagesText": "Galactic Basic and Lurmese",
    "effects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Medicine",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Nature",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "tool",
        "target": "Bioanalysis kit",
        "rank": 1
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Rolling Agility",
        "summary": "When you move on your turn in combat, double your speed until the end of the turn (recharges when you move 0 ft on one of your turns).",
        "resourceId": "lurmen_rolling",
        "durationSpec": {
          "anchor": "endOfOwnTurn"
        },
        "toggleEffect": {
          "name": "Rolling Agility",
          "note": "2× speed (recharges on 0 ft move)"
        },
        "resolutionKind": "selfToggle",
        "targetScope": "self",
        "cadence": "unlimited",
        "traitName": "Rolling Agility"
      },
      {
        "type": "speed",
        "mode": "walk",
        "multiplier": 2,
        "when": {
          "activeEffect": "Rolling Agility"
        }
      },
      {
        "type": "resourcePool",
        "id": "lurmen_rolling",
        "name": "Rolling Agility",
        "max": 1,
        "recharge": "zeroMove",
        "rechargeNote": "Recharges when you move 0 feet on one of your turns"
      },
      {
        "type": "speed",
        "mode": "climb",
        "base": 25
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Athletics"
        ],
        "mode": "advantage",
        "condition": "involving climbing"
      },
      {
        "type": "saveMod",
        "abilities": [
          "Strength"
        ],
        "mode": "advantage",
        "condition": "involving climbing"
      },
      {
        "type": "combatTrait",
        "kind": "undersized",
        "note": "Cannot use heavy shields or non-light two-handed martial weapons; versatile martial weapons require two hands (Undersized); prehensile tail and feet."
      }
    ],
    "source": "Expanded Content",
    "language": "Lurmese",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Massassi",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Strength"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Type",
        "description": "Your creature type is both aberration and humanoid."
      },
      {
        "name": "Darkvision",
        "description": "Your vision can easily cut through darkness. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Force Symbiosis",
        "description": "When you reach 3rd level, you can cast your choice of the *curse*, *dun moch*, or *hex* force power once per day. Your forcecasting ability is Charisma."
      },
      {
        "name": "Hide",
        "description": "You have a thick hide. While you are unarmored or wearing light armor, your AC is 13 + your Dexterity modifier."
      },
      {
        "name": "Oversized",
        "description": "Lightweapons and vibroweapons that lack the dexterity or light property are considered to have the heavy property for you. The strength number for blasters is reduced by one step (from 19 to 17, 17 to 15, 15 to 13, or 13 to 11). If the strength number is 11, you ignore it entirely."
      },
      {
        "name": "Powerful Build",
        "description": "Your carrying capacity and the weight you can push, drag, or lift doubles. If it would already double, it instead triples."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Sith. Sith is an agglutinative language, in which words or even phrases were made up of linear sequences of distinct meaningful units."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "naturalArmor": {
      "base": 13,
      "addDex": true,
      "allowLightArmor": true
    },
    "languagesText": "Galactic Basic and Sith",
    "effects": [
      {
        "type": "biologyRule",
        "kind": "other",
        "note": "Creature type is both aberration and humanoid (Type)."
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "acFormula",
        "label": "Hide (13 + DEX)",
        "base": 13,
        "abilities": [
          "Dexterity"
        ],
        "requiresUnarmored": true,
        "allowLightArmor": true
      },
      {
        "type": "combatTrait",
        "kind": "oversized",
        "note": "Oversized: non-Dexterity/non-light melee weapons count as Heavy; blaster Strength requirement reduced by 1 step (ignore 11)"
      },
      {
        "type": "sizeMod",
        "carryMultiplier": 2,
        "note": "Powerful Build: carrying capacity and push/drag/lift doubles (or triples if already doubled)."
      },
      {
        "type": "grantPower",
        "power": "$choice",
        "powerType": "force",
        "countsAgainstKnown": false,
        "freeCasts": 1,
        "recharge": "long",
        "castingAbility": "Charisma",
        "when": {
          "minLevel": 3,
          "hasChoice": true
        }
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Force Symbiosis",
        "text": "At 3rd level, cast your chosen power (Curse, Dun Moch, or Hex) once per day using Charisma.",
        "when": {
          "minLevel": 3
        }
      }
    ],
    "choiceSpec": {
      "label": "Force Symbiosis power (L3+)",
      "minLevel": 3,
      "options": [
        "Curse",
        "Dun Moch",
        "Hex"
      ]
    },
    "source": "Expanded Content",
    "language": "Sith",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Mikkian",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Any one"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Blindsight",
        "description": "Mikkian can perceive the world around them through heat and radiation. You have blindsight out to 30 feet. If another trait would grant you blindsight, the range is increased by half as many feet."
      },
      {
        "name": "Keen Hearing",
        "description": "Your head-tendrils provide a keen awareness of your surroundings. You have advantage on Wisdom (Perception) checks that involve hearing."
      },
      {
        "name": "Bureaucratic",
        "description": "You have proficiency with Persuasion or Intimidation (your choice)."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Mikkian. Mikkian is a melodic, flowing tongue made up of several ancient dialects."
      }
    ],
    "senses": [
      "Blindsight 30 ft"
    ],
    "languagesText": "Galactic Basic and Mikkian",
    "effects": [
      {
        "type": "sense",
        "kind": "blindsight",
        "range": 30,
        "halfStack": true,
        "note": "30 ft blindsight (another blindsight trait increases range by half as many feet)"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "involving hearing (Keen Hearing)"
      }
    ],
    "source": "Expanded Content",
    "language": "Mikkian",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Bureaucratic",
        "kind": "explicitSkills",
        "options": [
          "Persuasion",
          "Intimidation"
        ],
        "count": 1,
        "label": "Bureaucratic — Persuasion or Intimidation"
      }
    ]
  },
  {
    "name": "Miraluka",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Force-Sensitive",
        "description": "You know the *mind trick* at-will force power. When you reach 3rd level, you learn and can cast the *sanctuary* force power once per day. When you reach 5th level, you learn and can cast the *force confusion* power once per day. Wisdom or Charisma (your choice) is your forcecasting ability for these powers."
      },
      {
        "name": "Force Sight",
        "description": "Miraluka perceive the environment around them through use of the Force. You are constantly under the effects of the force power *force sight*, though the power does not require concentration for you."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Miralukese."
      }
    ],
    "languagesText": "Galactic Basic and Miralukese",
    "effects": [
      {
        "type": "grantPower",
        "power": "Mind Trick",
        "powerType": "force",
        "countsAgainstKnown": false,
        "atWill": true,
        "castingAbility": "Wisdom or Charisma"
      },
      {
        "type": "grantPower",
        "power": "Sanctuary",
        "powerType": "force",
        "countsAgainstKnown": false,
        "freeCasts": 1,
        "recharge": "long",
        "castingAbility": "Wisdom or Charisma",
        "when": {
          "minLevel": 3
        }
      },
      {
        "type": "grantPower",
        "power": "Force Confusion",
        "powerType": "force",
        "countsAgainstKnown": false,
        "freeCasts": 1,
        "recharge": "long",
        "castingAbility": "Wisdom or Charisma",
        "when": {
          "minLevel": 5
        }
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Force-Sensitive",
        "text": "Wisdom or Charisma (your choice) is your forcecasting ability for Mind Trick (at-will), Sanctuary (3rd level, 1/day), and Force Confusion (5th level, 1/day)."
      },
      {
        "type": "innateActiveEffect",
        "power": "Force Sight",
        "permanent": true,
        "noConcentration": true
      }
    ],
    "source": "Expanded Content",
    "language": "Miralukese",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Mirialan",
    "size": "Medium",
    "speed": 35,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Spiritual",
        "description": "You have proficiency in Lore. Additionally, you are considered to have expertise in Intelligence (Lore) checks made to learn or recall something about a culture's religion."
      },
      {
        "name": "Surprise Attack",
        "description": "If you surprise a creature and hit it with an attack on your first turn in combat, the attack deals an extra 2d6 damage to it. You can use this trait only once per combat."
      },
      {
        "name": "Unarmed Combatant",
        "description": "Your unarmed strikes deal 1d4 kinetic damage and have the finesse property."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Mirialan."
      }
    ],
    "unarmed": {
      "die": 4,
      "finesse": true
    },
    "skills": [
      "Lore"
    ],
    "languagesText": "Galactic Basic and Mirialan",
    "effects": [
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Lore",
        "rank": 1
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Lore"
        ],
        "mode": "expertise",
        "condition": "learning or recalling about a culture's religion (Spiritual)"
      },
      {
        "type": "combatTrait",
        "kind": "surpriseAttack",
        "note": "Surprise Attack: +2d6 damage on first-turn hit against a surprised creature (1/combat)"
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Surprise Attack",
        "summary": "First turn against a surprised creature: deal +2d6 extra damage on hit (1/combat).",
        "resolutionKind": "targeted",
        "targetScope": "hostile",
        "triggerEvent": "onHit",
        "cadence": "unlimited",
        "durationSpec": {
          "anchor": "instant"
        },
        "damage": {
          "diceCount": 2,
          "dieSize": 6,
          "damageType": "weapon",
          "kind": "damage",
          "doublesOnCrit": true
        }
      },
      {
        "type": "weaponRule",
        "kind": "unarmedDie",
        "params": {
          "die": "1d4",
          "damageType": "kinetic",
          "finesse": true
        }
      }
    ],
    "source": "Expanded Content",
    "language": "Mirialan",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Mon Calamari",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Intelligence",
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Amphibious",
        "description": "You can breathe air and water."
      },
      {
        "name": "Darkvision",
        "description": "Accustomed to life underwater, you have superior vision in low light conditions. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Mon Calamari Resistance",
        "description": "You have advantage on saving throws against effects that grant the slowed condition and you have resistance against cold damage (explained in chapter 9)."
      },
      {
        "name": "Musical",
        "description": "You have proficiency in one musical instrument of your choice."
      },
      {
        "name": "Swim",
        "description": "You have a swimming speed of 30 feet."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic, Mon Cal, and one language of your choice."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "resistances": [
      "cold"
    ],
    "languagesText": "Galactic Basic, Mon Cal, and one language of your choice",
    "effects": [
      {
        "type": "biologyRule",
        "kind": "amphibious",
        "note": "Breathe air and water."
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage",
        "condition": "against being slowed (Mon Calamari Resistance)"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "cold"
      },
      {
        "type": "speed",
        "mode": "swim",
        "base": 30
      }
    ],
    "source": "Player's Handbook",
    "language": "Mon Cal",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Musical",
        "kind": "musicalInstrument",
        "count": 1,
        "label": "Musical — 1 musical instrument"
      },
      {
        "traitName": "Languages",
        "kind": "languages",
        "count": 1,
        "label": "Languages — 1 extra language"
      }
    ]
  },
  {
    "name": "Mustafarian",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Strength",
            "Dexterity"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Darkvision",
        "description": "As an originally cave-dwelling species, your eyes are adapted to the dark. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Hide",
        "description": "You have a thick hide. While you are unarmored or wearing light armor, your AC is 12 + your Dexterity modifier."
      },
      {
        "name": "Lava Dweller",
        "description": "Your body is well accustomed to extreme heat, giving you resistance to fire damage. Additionally, your thick hide is naturally adapted to hot climates, as described in chapter 5 of the Dungeon Master's Guide."
      },
      {
        "name": "Refinery Specialist",
        "description": "You have proficiency in your choice of constructor's implements, scavenging kit, or surveyor's implements. Additionally, whenever you make an Intelligence (Nature) check to identify a metal or mineral, you are considered to have expertise in the Nature skill."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Mustafarian. Mustafarian consists of choppy clicks and emphatic groans."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "naturalArmor": {
      "base": 12,
      "addDex": true,
      "allowLightArmor": true
    },
    "resistances": [
      "fire"
    ],
    "languagesText": "Galactic Basic and Mustafarian",
    "effects": [
      {
        "type": "combatTrait",
        "kind": "ignoreHeavyArmorStr",
        "note": "Ignore the Strength property of heavy armor."
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "acFormula",
        "label": "Hide (12 + DEX)",
        "base": 12,
        "abilities": [
          "Dexterity"
        ],
        "requiresUnarmored": true,
        "allowLightArmor": true
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "fire"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Nature"
        ],
        "mode": "expertise",
        "condition": "identifying a metal or mineral (Refinery Specialist)"
      },
      {
        "type": "biologyRule",
        "kind": "hotAdapted",
        "note": "Naturally adapted to hot climates (Lava Dweller)."
      }
    ],
    "source": "Expanded Content",
    "language": "Mustafarian",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Refinery Specialist",
        "kind": "explicitTools",
        "options": [
          "Constructor's implements",
          "Scavenging kit",
          "Surveyor's implements"
        ],
        "count": 1,
        "label": "Refinery Specialist — Tool"
      }
    ]
  },
  {
    "name": "Muun",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Finance Savvy",
        "description": "Muun share a keen business sense and an ability to find value where others don't. Whenever you make a Charisma (Persuasion) check involving finances you are considered to have expertise in the Persuasion skill."
      },
      {
        "name": "Long-Limbed",
        "description": "When you make a melee attack on your turn, your reach for it is 5 feet greater than normal."
      },
      {
        "name": "Three Hearts",
        "description": "When you are reduced to 0 hit points but not killed outright, you can drop to 1 hit point instead. You can't use this feature again until you finish a long rest."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Muun. The Muuns' admiration of mathematics carries over into their language, which bares a striking resemblance to Binary."
      }
    ],
    "languagesText": "Galactic Basic and Muun",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Persuasion"
        ],
        "mode": "expertise",
        "condition": "involving finances (Finance Savvy)"
      },
      {
        "type": "weaponRule",
        "kind": "reach",
        "params": {
          "bonusFeet": 5,
          "onYourTurnOnly": true
        }
      },
      {
        "type": "resourcePool",
        "id": "muun_three_hearts",
        "name": "Three Hearts",
        "max": 1,
        "recharge": "long"
      },
      {
        "type": "zeroHpStopper",
        "name": "Three Hearts",
        "mode": "auto",
        "resourceId": "muun_three_hearts",
        "note": "When reduced to 0 HP (not killed outright), drop to 1 HP instead (1/long rest)."
      }
    ],
    "source": "Expanded Content",
    "language": "Muun",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Nautolan",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Acute Smell",
        "description": "Whenever you make a Wisdom (Perception) check involving smell, you are considered to have expertise in the Perception skill."
      },
      {
        "name": "Amphibious",
        "description": "You can breathe air and water."
      },
      {
        "name": "Darkvision",
        "description": "Accustomed to life underwater, you have superior vision in low light conditions. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can’t discern color in darkness, only shades of gray."
      },
      {
        "name": "Hide",
        "description": "You have a thick hide. While you are unarmored or wearing light armor, your AC is 12 + your Dexterity modifier."
      },
      {
        "name": "Natural Empathy",
        "description": "Nautolan head tentacles are adept at determining moods. You have advantage on Wisdom (Insight) checks to determine emotions against humanoids and beasts within 10 feet of you."
      },
      {
        "name": "Swim",
        "description": "You have a swimming speed of 30 feet."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Nautila. Nautila is unique in that it can only be properly pronounced underwater due to its use of pheromones in addition to spoken sounds. In any other environment, the language loses a great amount of detail; that nautolans find this annoying."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "naturalArmor": {
      "base": 12,
      "addDex": true,
      "allowLightArmor": true
    },
    "languagesText": "Galactic Basic and Nautila",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "expertise",
        "condition": "involving smell (Acute Smell)"
      },
      {
        "type": "biologyRule",
        "kind": "amphibious",
        "note": "Breathe air and water (Amphibious)."
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "acFormula",
        "label": "Hide (12 + DEX)",
        "base": 12,
        "abilities": [
          "Dexterity"
        ],
        "requiresUnarmored": true,
        "allowLightArmor": true
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Insight"
        ],
        "mode": "advantage",
        "condition": "determining emotions against humanoids and beasts within 10 ft (Natural Empathy)"
      },
      {
        "type": "speed",
        "mode": "swim",
        "base": 30
      }
    ],
    "source": "Player's Handbook",
    "language": "Nautila",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Neimoidian",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Darkvision",
        "description": "You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Grovel, Cower, and Beg",
        "description": "As an action on your turn, you can cower pathetically to distract nearby foes. Until the end of your next turn, your allies gain advantage on attack rolls against enemies within 10 feet of you that can see you. Once you use this trait, you can't use it again until you finish a short or long rest."
      },
      {
        "name": "Smooth Talker",
        "description": "You have proficiency in Deception and Persuasion."
      },
      {
        "name": "Wealthy",
        "description": "During character creation, you start with additional credits equal to your level x your proficiency bonus x 1,000 cr."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Pak Pak. Pak Pak is often considered an elegant-sounding language by those who hear it. It consists of husky sighs and guttural ululations."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "skills": [
      "Deception",
      "Persuasion"
    ],
    "languagesText": "Galactic Basic and Pak Pak",
    "effects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Grovel, Cower, and Beg",
        "summary": "Action: until the end of your next turn, allies have advantage on attack rolls against enemies within 10 feet that can see you.",
        "resourceId": "neimoidian_cower",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "endOfOwnNextTurn"
        },
        "toggleEffect": {
          "name": "Grovel, Cower, and Beg",
          "note": "Allies have advantage attacking enemies within 10 ft that see you"
        },
        "resolutionKind": "targeted",
        "targetScope": "hostile",
        "auraRadius": "10 ft.",
        "aoe": {
          "shape": "radius",
          "size": 10,
          "origin": "self",
          "excludesSelf": true
        },
        "traitName": "Grovel, Cower, and Beg"
      },
      {
        "type": "resourcePool",
        "id": "neimoidian_cower",
        "name": "Grovel, Cower, and Beg",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Deception",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Persuasion",
        "rank": 1
      },
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Grovel, Cower, and Beg",
        "pillLabel": "Allies adv vs foes in 10 ft",
        "text": "Allies gain advantage on attack rolls against enemies within 10 feet of you that can see you until the end of your next turn.",
        "when": {
          "activeEffect": "Grovel, Cower, and Beg"
        }
      },
      {
        "type": "biologyRule",
        "kind": "other",
        "note": "Wealthy: start with {level} × {prof},000 additional credits."
      }
    ],
    "source": "Expanded Content",
    "language": "Pak Pak",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Nikto",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Any one"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Hide",
        "description": "You have a thick hide. While you are unarmored or wearing light armor, your AC is 13 + your Dexterity modifier."
      },
      {
        "name": "Protective Membrane",
        "description": "You have advantage on saving throws against being blinded."
      },
      {
        "name": "Radiation Resistant",
        "description": "The dying star nearby their homeworld makes nikto naturally used to radiation. You have resistance to necrotic damage."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic, Nikto, and Huttese. Nikto is spoken with sharp syllables with a deep and rumbling cadence."
      },
      {
        "name": "Adaptation",
        "description": "The frequent radiation bursts from the nearby dying star caused the nikto to mutate and adapt into different subspecies over time, specialized for different environments. Choose one of the following adaptations:"
      }
    ],
    "naturalArmor": {
      "base": 13,
      "addDex": true,
      "allowLightArmor": true
    },
    "resistances": [
      "necrotic"
    ],
    "languagesText": "Galactic Basic, Nikto, and Huttese",
    "effects": [
      {
        "type": "acFormula",
        "label": "Hide (13 + DEX)",
        "base": 13,
        "abilities": [
          "Dexterity"
        ],
        "requiresUnarmored": true,
        "allowLightArmor": true
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage",
        "condition": "against being blinded (Protective Membrane)"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "necrotic"
      }
    ],
    "source": "Expanded Content",
    "language": "Nikto, Huttese",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Noghri",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Strength"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Hunter",
        "description": "You are proficient in Survival and Stealth."
      },
      {
        "name": "Keen Smell",
        "description": "You have advantage on Wisdom (Perception) checks that rely on smell."
      },
      {
        "name": "Powerful Leap",
        "description": "If you jump at least 10 feet in a straight line before hitting with a melee weapon attack, you can attempt to trip the target prone as part of the same attack. Once you use this trait, you can't use it again until you finish a short or long rest."
      },
      {
        "name": "Strong-Legged",
        "description": "When you make a long jump, you can cover a number of feet up to twice your Strength score. When you make a high jump, you can leap a number of feet up into the air equal to 3 + twice your Strength modifier."
      },
      {
        "name": "Unarmed Combatant",
        "description": "Your unarmed strikes deal 1d4 kinetic damage and have the finesse property."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Honorghran. Honorghran is characterized by its scratchy, gutteral sounds."
      }
    ],
    "unarmed": {
      "die": 4,
      "finesse": true
    },
    "languagesText": "Galactic Basic and Honorghran",
    "effects": [
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Survival",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Stealth",
        "rank": 1
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "relying on smell (Keen Smell)"
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Powerful Leap",
        "summary": "Jump at least 10 ft in a straight line before hitting with a melee weapon attack to attempt to trip the target prone as part of the same attack.",
        "resourceId": "noghri_leap",
        "cadence": "oncePerShortRest",
        "resolutionKind": "targeted",
        "targetScope": "hostile",
        "triggerEvent": "onHit",
        "triggerScope": "meleeWeapon",
        "durationSpec": {
          "anchor": "instant"
        },
        "modifiesActions": [
          "Attack",
          "Grapple & Shove"
        ],
        "riders": [
          {
            "timing": "onHit",
            "condition": "Prone",
            "note": "Attempt to trip the target prone as part of the same melee weapon attack."
          }
        ]
      },
      {
        "type": "resourcePool",
        "id": "noghri_leap",
        "name": "Powerful Leap",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "speed",
        "mode": "walk",
        "jumpMultiplier": 2
      },
      {
        "type": "weaponRule",
        "kind": "unarmedDie",
        "params": {
          "die": "1d4",
          "damageType": "kinetic",
          "finesse": true
        }
      }
    ],
    "source": "Expanded Content",
    "language": "Honoghran",
    "halfHumanTableEntries": {},
    "skills": [
      "Survival",
      "Stealth"
    ],
    "choiceSpecs": []
  },
  {
    "name": "Nothoiin",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Born Pilots",
        "description": "Nothoiins demonstrate seemingly innate piloting abilities from a very young age.  You have proficiency in the Piloting skill."
      },
      {
        "name": "Expert Navigators",
        "description": "You are considered to have expertise in Wisdom (Survival) checks made to navigate."
      },
      {
        "name": "Galactic Traveler",
        "description": "You have proficiency in the Lore skill."
      },
      {
        "name": "Heightened Reflexes",
        "description": "Whenever you make a Dexterity ability check, attack roll, or saving throw, you can choose to add 1d4 to the result. You can use this before or after the roll, but before the GM determines the roll's outcome. Once you've used this feature, you must complete a short or long rest before you can use it again."
      },
      {
        "name": "Major Miners",
        "description": "Nothoiins have intimate knowledge of ur-diamond mining and refinement practices.  You gain proficiency in your choice of jeweler's implements, scavenging kit, or archaeologist kit."
      },
      {
        "name": "Starship Specialists",
        "description": "Whenever you make an Intelligence (Technology) check related to starships, you are considered to have expertise in the Technology skill."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and one language of your choice. You can also communicate via Notho, a native hand language developed by hunters living in the Nothoiin plains.  Usage of Notho is exceedingly rare outside Nothoiin culture."
      }
    ],
    "skills": [
      "Piloting",
      "Lore"
    ],
    "languagesText": "Galactic Basic, Notho (hand language), and one language of your choice",
    "effects": [
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Piloting",
        "rank": 1
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Survival"
        ],
        "mode": "expertise",
        "condition": "navigating (Expert Navigators)"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Lore",
        "rank": 1
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Heightened Reflexes",
        "summary": "Add 1d4 to a Dexterity ability check, attack roll, or saving throw (before or after rolling, before GM determines outcome).",
        "resourceId": "nothoiin_reflexes",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "utility",
        "targetScope": "self",
        "triggerEvent": [
          "onAttack",
          "onSave"
        ]
      },
      {
        "type": "resourcePool",
        "id": "nothoiin_reflexes",
        "name": "Heightened Reflexes",
        "max": 1,
        "die": "d4",
        "recharge": "short"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Technology"
        ],
        "mode": "expertise",
        "condition": "related to starships (Starship Specialists)"
      }
    ],
    "source": "Expanded Content",
    "language": "Notho",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Major Miners",
        "kind": "explicitTools",
        "options": [
          "Jeweler's implements",
          "Scavenging kit",
          "Archaeologist kit"
        ],
        "count": 1,
        "label": "Major Miners — Jeweler's implements, Scavenging kit, or Archaeologist kit"
      },
      {
        "traitName": "Languages",
        "kind": "languages",
        "count": 1,
        "label": "Languages — 1 extra language"
      }
    ]
  },
  {
    "name": "Ortolan",
    "size": "Small",
    "speed": 25,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Foragers",
        "description": "Whenever you make a Wisdom (Survival) check to forage for food you are considered to have expertise in the Survival skill."
      },
      {
        "name": "Grovel, Cower, and Beg",
        "description": "As an action on your turn, you can cower pathetically to distract nearby foes. Until the end of your next turn, your allies gain advantage on attack rolls against enemies within 10 feet of you that can see you. Once you use this trait, you can't use it again until you finish a short or long rest."
      },
      {
        "name": "Hide",
        "description": "Your thick hide is naturally adapted to cold climates, as described in chapter 5 of the Dungeon Master's Guide."
      },
      {
        "name": "Keen Hearing and Smell",
        "description": "You have advantage on Wisdom (Perception) checks that involve hearing or smell."
      },
      {
        "name": "Musical",
        "description": "You have proficiency in Performance and one musical instrument of your choice."
      },
      {
        "name": "Undersized",
        "description": "Your small stature makes it hard for you to wield bigger weapons. You can't use heavy shields. Additionally, you can't use martial weapons with the two-handed property unless it also has the light property, and if a martial weapon has the versatile property, you can only wield it in two hands."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Ortolan. Ortolan is characterized by its grunts and hoots."
      }
    ],
    "skills": [
      "Performance"
    ],
    "languagesText": "Galactic Basic and Ortolan",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Survival"
        ],
        "mode": "expertise",
        "condition": "foraging for food (Foragers)"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Grovel, Cower, and Beg",
        "summary": "Action: until the end of your next turn, allies have advantage on attack rolls against enemies within 10 feet that can see you.",
        "resourceId": "ortolan_cower",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "endOfOwnNextTurn"
        },
        "toggleEffect": {
          "name": "Grovel, Cower, and Beg",
          "note": "Allies have advantage attacking enemies within 10 ft that see you"
        },
        "resolutionKind": "targeted",
        "targetScope": "hostile",
        "auraRadius": "10 ft.",
        "aoe": {
          "shape": "radius",
          "size": 10,
          "origin": "self",
          "excludesSelf": true
        },
        "traitName": "Grovel, Cower, and Beg"
      },
      {
        "type": "resourcePool",
        "id": "ortolan_cower",
        "name": "Grovel, Cower, and Beg",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "biologyRule",
        "kind": "coldAdapted",
        "note": "Naturally adapted to cold climates (Hide)."
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "involving hearing or smell"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Performance",
        "rank": 1
      },
      {
        "type": "combatTrait",
        "kind": "undersized",
        "note": "Cannot use heavy shields or non-light two-handed martial weapons; versatile martial weapons require two hands (Undersized)."
      },
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Grovel, Cower, and Beg",
        "pillLabel": "Allies adv vs foes in 10 ft",
        "text": "Allies gain advantage on attack rolls against enemies within 10 feet of you that can see you until the end of your next turn.",
        "when": {
          "activeEffect": "Grovel, Cower, and Beg"
        }
      }
    ],
    "source": "Expanded Content",
    "language": "Ortolan",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Musical",
        "kind": "musicalInstrument",
        "count": 1,
        "label": "Musical — 1 musical instrument"
      }
    ]
  },
  {
    "name": "Pa'lowick",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Hold Breath",
        "description": "Pa'lowick have a great lung capacity and can hold their breath for up to 15 minutes at a time."
      },
      {
        "name": "Proud Performer",
        "description": "Pa'lowick are best known for the energy they can bring to a singing performance. Whenever you make a Charisma (Performance) check involving singing, you are considered to have expertise in the Performance skill."
      },
      {
        "name": "Snout",
        "description": "You have supreme control over your snout and can use it to manipulate objects as well as your hands. Additionally, your snout is a natural weapon, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d4 kinetic damage."
      },
      {
        "name": "Sonic Scream",
        "description": "As an action, you can violently expel air in a 15-foot cone. When you do so, each creature in the area of the exhalation must make a Wisdom saving throw (DC = 8 + your proficiency bonus + your Constitution modifier). A creature takes 2d6 sonic damage on a failed save, and half as much damage on a successful one. The damage increases to 4d6 at 5th level, 6d6 at 11th level, and 8d6 at 17th level. This ability has no effect on constructs. You can use this feature a number of times equal to your proficiency bonus. You regain all expended uses when you complete a long rest."
      },
      {
        "name": "Swim",
        "description": "You have a swimming speed of 30 feet."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Lowickese. Lowickese requires the user to purse their lips and blow air, and is considered amusing by other species."
      }
    ],
    "unarmed": {
      "die": 4
    },
    "languagesText": "Galactic Basic and Lowickese",
    "effects": [
      {
        "type": "biologyRule",
        "kind": "holdBreath",
        "note": "Hold breath up to 15 minutes (Hold Breath)."
      },
      {
        "type": "biologyRule",
        "kind": "other",
        "note": "Prehensile snout can manipulate objects as well as hands (Snout)."
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Performance"
        ],
        "mode": "expertise",
        "condition": "involving singing (Proud Performer)"
      },
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Snout",
          "die": "1d4",
          "damageType": "kinetic"
        }
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Sonic Scream",
        "summary": "15-ft cone: Wisdom save (DC {dcCON}) or 2d6 sonic damage (4d6 at 5th, 6d6 at 11th, 8d6 at 17th; half on success; no effect on constructs).",
        "resourceId": "palowick_scream",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "targeted",
        "targetScope": "hostile",
        "cadence": "unlimited",
        "aoe": {
          "shape": "cone",
          "size": 15,
          "origin": "self",
          "excludesSelf": true
        },
        "save": {
          "ability": "Wisdom",
          "dcFormula": "{dcCON}",
          "saveEffect": "half"
        },
        "damage": {
          "diceCount": 2,
          "dieSize": 6,
          "damageType": "sonic",
          "kind": "damage"
        },
        "scaling": {
          "mode": "characterLevel",
          "tiers": [
            {
              "level": 1,
              "formula": "2d6"
            },
            {
              "level": 5,
              "formula": "4d6"
            },
            {
              "level": 11,
              "formula": "6d6"
            },
            {
              "level": 17,
              "formula": "8d6"
            }
          ]
        }
      },
      {
        "type": "resourcePool",
        "id": "palowick_scream",
        "name": "Sonic Scream",
        "max": "proficiency",
        "recharge": "long"
      },
      {
        "type": "speed",
        "mode": "swim",
        "base": 30
      }
    ],
    "source": "Expanded Content",
    "language": "Lowickese",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Pantoran",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Intelligence",
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Cold Adaptation",
        "description": "You have advantage on Constitution saving throws made to avoid exhaustion due to extreme cold."
      },
      {
        "name": "Cultured",
        "description": "You have proficiency in the Lore skill."
      },
      {
        "name": "Impose Order",
        "description": "As a bonus action, you can command each ally within 15 feet of you to move up to half that ally's speed as a reaction. This movement does not provoke attacks of opportunity. Once you use this trait, you can't use it again until you finish a short or long rest."
      },
      {
        "name": "Negotiators",
        "description": "You have advantage on Charisma (Persuasion) checks meant to negotiate terms or agreements between parties."
      },
      {
        "name": "Organized",
        "description": "Your society values organization, and as such you are good at making good use of the space provided. When you are in charge of packing a space, such as a vehicle or cargo hold, that space's carrying capacity is increased by one-fourth its base capacity."
      },
      {
        "name": "Political Guile",
        "description": "You are proficient in Persuasion or Deception (your choice)."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Pantoran. Pantoran comprises many dialects that prevent clear communication, a vestige of the feudal culture of the planet's past. Because of the difficulties of operating a planetary government with so many different languages, the Assembly established Galactic Basic as the official language of their people as a means of unifying the planet."
      }
    ],
    "skills": [
      "Lore"
    ],
    "languagesText": "Galactic Basic and Pantoran",
    "effects": [
      {
        "type": "saveMod",
        "abilities": [
          "Constitution"
        ],
        "mode": "advantage",
        "condition": "avoiding exhaustion due to extreme cold (Cold Adaptation)"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Lore",
        "rank": 1
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Impose Order",
        "summary": "Bonus action: each ally within 15 feet may use its reaction to move up to half its speed without provoking attacks of opportunity.",
        "resourceId": "pantoran_order",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "targeted",
        "targetScope": "allies",
        "auraRadius": "15 ft.",
        "aoe": {
          "shape": "radius",
          "size": 15,
          "origin": "self",
          "excludesSelf": true
        }
      },
      {
        "type": "resourcePool",
        "id": "pantoran_order",
        "name": "Impose Order",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Persuasion"
        ],
        "mode": "advantage",
        "condition": "negotiating terms or agreements between parties (Negotiators)"
      }
    ],
    "source": "Expanded Content",
    "language": "Pantoran",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Political Guile",
        "kind": "explicitSkills",
        "options": [
          "Persuasion",
          "Deception"
        ],
        "count": 1,
        "label": "Political Guile — Persuasion or Deception"
      }
    ]
  },
  {
    "name": "Patrolian",
    "size": "Small",
    "speed": 25,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Dexterity",
            "Charisma"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Amphibious",
        "description": "You can breathe air and water."
      },
      {
        "name": "Conniving",
        "description": "You have proficiency in Deception or Stealth (your choice)."
      },
      {
        "name": "Darkvision",
        "description": "Accustomed to life underwater, you have superior vision in low light conditions. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Electrical Resistance",
        "description": "Patrolians are notably capable of shrugging off electricity. You have resistance to lightning damage."
      },
      {
        "name": "Specialist",
        "description": "You have proficiency in one specialist's kit of your choice."
      },
      {
        "name": "Swim",
        "description": "You have a swimming speed of 25 feet."
      },
      {
        "name": "Technician",
        "description": "You are proficient in the Technology skill."
      },
      {
        "name": "Undersized",
        "description": "Your small stature makes it hard for you to wield bigger weapons. You can't use heavy shields. Additionally, you can't use martial weapons with the two-handed property unless it also has the light property, and if a martial weapon has the versatile property, you can only wield it in two hands."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Patrolian. Patrolian is a high-energy language, consisting mostly of gurgles and skittish vocalizations. Patrolian, even when spoken on land, sounds like it's being spoken underwater."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "resistances": [
      "lightning"
    ],
    "skills": [
      "Technology"
    ],
    "languagesText": "Galactic Basic and Patrolian",
    "effects": [
      {
        "type": "biologyRule",
        "kind": "amphibious",
        "note": "Breathe air and water."
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "lightning"
      },
      {
        "type": "speed",
        "mode": "swim",
        "base": 25
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Technology",
        "rank": 1
      },
      {
        "type": "combatTrait",
        "kind": "undersized",
        "note": "Cannot use heavy shields or non-light two-handed martial weapons; versatile martial weapons require two hands (Undersized)."
      }
    ],
    "source": "Expanded Content",
    "language": "Patrolian",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Conniving",
        "kind": "explicitSkills",
        "options": [
          "Deception",
          "Stealth"
        ],
        "count": 1,
        "label": "Conniving — Deception or Stealth"
      },
      {
        "traitName": "Specialist",
        "kind": "specialistKit",
        "count": 1,
        "label": "Specialist — 1 specialist's kit"
      }
    ]
  },
  {
    "name": "Pau'an",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Authoritative",
        "description": "You have proficiency in Persuasion or Intimidation (your choice)."
      },
      {
        "name": "Cultured",
        "description": "You have proficiency in the Lore skill."
      },
      {
        "name": "Darkvision",
        "description": "You have a keen eyesight, especially in the dark. You can see in dim light within 120 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Hypersensitive Hearing",
        "description": "Pau'ans possess incredibly receptive hearing, often to their detriment, so you wear special covers on your ears. Whenever you make a Wisdom (Perception) check involving hearing, you are considered to have expertise in the Perception skill, but if your hearing aids are removed, you have disadvantage on saving throws against effects that would deal sonic damage."
      },
      {
        "name": "Vigilant",
        "description": "You can choose to have advantage on your next Initiative check. Once you use this trait, you can't use it again until you finish a short or long rest."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Utapese. Utapese is characterized by its rigid, yet melodic sound."
      }
    ],
    "senses": [
      "Darkvision 120 ft"
    ],
    "skills": [
      "Lore"
    ],
    "languagesText": "Galactic Basic and Utapese",
    "effects": [
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Lore",
        "rank": 1
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 120
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "expertise",
        "condition": "involving hearing (Hypersensitive Hearing)"
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "disadvantage",
        "condition": "against sonic damage if hearing covers are removed (Hypersensitive Hearing)"
      },
      {
        "type": "resourcePool",
        "id": "pauan_vigilant",
        "name": "Vigilant",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Vigilant",
        "summary": "Gain advantage on your next Initiative check.",
        "resourceId": "pauan_vigilant",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "utility",
        "targetScope": "self",
        "triggerEvent": "onRollInitiative"
      },
      {
        "type": "initiativeMod",
        "note": "Vigilant: gain advantage on your next Initiative check (1/short or long rest)."
      }
    ],
    "source": "Expanded Content",
    "language": "Utapese",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Authoritative",
        "kind": "explicitSkills",
        "options": [
          "Persuasion",
          "Intimidation"
        ],
        "count": 1,
        "label": "Authoritative — Persuasion or Intimidation"
      }
    ]
  },
  {
    "name": "Pyke",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Long-Limbed",
        "description": "When you make a melee attack on your turn, your reach for it is 5 feet greater than normal."
      },
      {
        "name": "Mercantile",
        "description": "You have proficiency in one of the following skills of your choice: Deception, Persuasion, or Intimidation."
      },
      {
        "name": "Notorious Slavers",
        "description": "Whenever you make an ability check related to the buying, selling, or controlling of slaves, you are considered proficient in the check. If you would already be proficient, you instead have expertise."
      },
      {
        "name": "Spicer",
        "description": "You are proficient in spicer's kit."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Pyke. The Pyke language is characterized by its multisyllable grunts."
      }
    ],
    "languagesText": "Galactic Basic and Pyke",
    "effects": [
      {
        "type": "weaponRule",
        "kind": "reach",
        "params": {
          "bonusFeet": 5,
          "onYourTurnOnly": true
        }
      },
      {
        "type": "conditionalCheckMod",
        "skills": "all",
        "mode": "expertise",
        "condition": "buying, selling, or controlling slaves (proficient, or expertise if already proficient) (Notorious Slavers)"
      },
      {
        "type": "proficiency",
        "kind": "tool",
        "target": "Spicer's kit",
        "rank": 1
      }
    ],
    "source": "Expanded Content",
    "language": "Pyke",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Mercantile",
        "kind": "explicitSkills",
        "options": [
          "Deception",
          "Persuasion",
          "Intimidation"
        ],
        "count": 1,
        "label": "Mercantile — Deception, Persuasion, or Intimidation"
      }
    ]
  },
  {
    "name": "Quarren",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Amphibious",
        "description": "You can breathe air and water."
      },
      {
        "name": "Climb",
        "description": "You have a climbing speed of 30 feet."
      },
      {
        "name": "Darkvision",
        "description": "You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Ink Cloud",
        "description": "As an action, you can expel ink in a 10-foot cone. When you do so, each creature in the area of the exhalation must make a Constitution saving throw (DC = 8 + your proficiency bonus + your Constitution modifier). On a failed save, a creature is blinded until the end of its next turn. This ability has no effect on constructs. You can use this feature a number of times equal to your proficiency bonus. You regain all expended uses when you complete a long rest."
      },
      {
        "name": "Keen Hearing",
        "description": "You have advantage on Wisdom (Perception) checks that rely on hearing."
      },
      {
        "name": "Swim",
        "description": "You have a swimming speed of 30 feet."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Quarrenese. The Quarrenese language is characterized by its garbled nature that evokes an image of speaking underwater."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "languagesText": "Galactic Basic and Quarrenese",
    "effects": [
      {
        "type": "biologyRule",
        "kind": "amphibious",
        "note": "Breathe air and water."
      },
      {
        "type": "speed",
        "mode": "climb",
        "base": 30
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Ink Cloud",
        "summary": "10-ft cone: Constitution save (DC {dcCON}) or blinded until the end of its next turn (no effect on constructs).",
        "resourceId": "quarren_ink",
        "durationSpec": {
          "anchor": "endOfTargetNextTurn"
        },
        "resolutionKind": "targeted",
        "targetScope": "hostile",
        "cadence": "unlimited",
        "aoe": {
          "shape": "cone",
          "size": 10,
          "origin": "self",
          "excludesSelf": true
        },
        "save": {
          "ability": "Constitution",
          "dcFormula": "{dcCON}",
          "saveEffect": "none"
        },
        "riders": [
          {
            "timing": "onFailedSave",
            "condition": "Blinded",
            "durationSpec": {
              "anchor": "endOfTargetNextTurn"
            },
            "note": "Blinded until the end of its next turn (no effect on constructs)."
          }
        ]
      },
      {
        "type": "resourcePool",
        "id": "quarren_ink",
        "name": "Ink Cloud",
        "max": "proficiency",
        "recharge": "long"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "relying on hearing (Keen Hearing)"
      },
      {
        "type": "speed",
        "mode": "swim",
        "base": 30
      }
    ],
    "source": "Expanded Content",
    "language": "Quarrenese",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Quermian",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Diplomatic",
        "description": "You have proficiency with Insight or Persuasion (your choice)."
      },
      {
        "name": "Four-Armed",
        "description": "Quermians have four arms which they can use independently of one another. You can only gain the benefit of items held by two of your arms at any given time, and once per round you can switch which arms you are benefiting from (no action required)."
      },
      {
        "name": "Natural Empathy",
        "description": "Quermians' talent at reading the body language of others allow them to sense the emotions in those around them. You have advantage on Wisdom (Insight) checks to determine emotions against humanoids and beasts within 10 feet of you."
      },
      {
        "name": "Two Brains",
        "description": "When you make a Wisdom saving throw, you can use your reaction to gain advantage on the roll. Once you've done so, you must complete a short or long rest before you can do so again."
      },
      {
        "name": "Watchful",
        "description": "You have proficiency in the Perception skill."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Quermian. You can also communicate with other quermians more effectively through a thorough understanding of body language that xenobiologists widely attribute to latent telepathy."
      }
    ],
    "skills": [
      "Perception"
    ],
    "languagesText": "Galactic Basic and Quermian",
    "effects": [
      {
        "type": "combatTrait",
        "kind": "fourArmed",
        "cadence": "oncePerRound",
        "note": "Four arms (benefit from 2 at a time; once per round free switch)."
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Insight"
        ],
        "mode": "advantage",
        "condition": "determining emotions of humanoids and beasts within 10 feet (Natural Empathy)"
      },
      {
        "type": "actionGrant",
        "zone": "reaction",
        "reactionKind": "standard",
        "name": "Two Brains",
        "summary": "Gain advantage on a Wisdom saving throw.",
        "resourceId": "quermian_two_brains",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "utility",
        "targetScope": "self",
        "triggerEvent": "onSave",
        "reactionPhase": "preDamage",
        "reactionModifierKind": "saveModifier"
      },
      {
        "type": "resourcePool",
        "id": "quermian_two_brains",
        "name": "Two Brains",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Perception",
        "rank": 1
      }
    ],
    "source": "Expanded Content",
    "language": "Quermian",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Diplomatic",
        "kind": "explicitSkills",
        "options": [
          "Insight",
          "Persuasion"
        ],
        "count": 1,
        "label": "Diplomatic — Insight or Persuasion"
      }
    ]
  },
  {
    "name": "Rakata",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Adaptive Resilience",
        "description": "Prolongued use of technology allows rakata to readily adapt to its effects. You have advantage on Strength and Constitution saving throws against tech powers."
      },
      {
        "name": "Amphibious",
        "description": "You can breathe air and water."
      },
      {
        "name": "Cannibalize",
        "description": "If you spend at least 1 minute devouring the corpse of a beast or humanoid, you gain temporary hit points equal to your Constitution modifier. Once you've used this feature, you must complete a short or long rest before you can use it again."
      },
      {
        "name": "Claws",
        "description": "Your claws are a natural weapon, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d6 kinetic damage."
      },
      {
        "name": "Darkvision",
        "description": "You have a keen eyesight, especially in the dark. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Force-Insensitive",
        "description": "While rakata can be manipulated by many force powers, they can not sense the Force. You can not use force powers or take levels in forcecasting classes."
      },
      {
        "name": "Swim",
        "description": "You have a swimming speed of 30 feet."
      },
      {
        "name": "Technician",
        "description": "You are proficient in the Technology skill."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Rakata. Rakata is characterized by its deep tones and simplistic nature, using mainly consonants and long vowels. It's script seems to be a very ancient form of Galactic Basic."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "unarmed": {
      "die": 6
    },
    "languagesText": "Galactic Basic and Rakata",
    "effects": [
      {
        "type": "saveMod",
        "abilities": [
          "Strength",
          "Constitution"
        ],
        "mode": "advantage",
        "condition": "against tech powers (Adaptive Resilience)"
      },
      {
        "type": "biologyRule",
        "kind": "amphibious",
        "note": "Breathe air and water (Amphibious)."
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Cannibalize",
        "summary": "Spend 1 minute devouring a beast or humanoid corpse to gain {conModMin1} temporary HP.",
        "resourceId": "rakata_cannibalize",
        "effect": "applyTempHPCon",
        "cadence": "oncePerShortRest",
        "resolutionKind": "utility",
        "targetScope": "self",
        "durationSpec": {
          "anchor": "instant"
        },
        "damage": {
          "formula": "{conModMin1}",
          "kind": "tempHP"
        }
      },
      {
        "type": "resourcePool",
        "id": "rakata_cannibalize",
        "name": "Cannibalize",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Claws",
          "die": "1d6",
          "damageType": "kinetic"
        }
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "castingRestriction",
        "kind": "forceInsensitive",
        "note": "Cannot use force powers or take levels in forcecasting classes (Force-Insensitive)."
      },
      {
        "type": "speed",
        "mode": "swim",
        "base": 30
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Technology",
        "rank": 1
      }
    ],
    "skills": [
      "Technology"
    ],
    "source": "Expanded Content",
    "language": "Rakata",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Rattataki",
    "size": "Medium",
    "speed": 35,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Dexterity",
            "Intelligence"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Acrobatic",
        "description": "You have proficiency in Acrobatics."
      },
      {
        "name": "Intimidating",
        "description": "You have proficiency in Intimidation."
      },
      {
        "name": "Surprise Attack",
        "description": "If you surprise a creature and hit it with an attack on your first turn in combat, the attack deals an extra 2d6 damage to it. You can use this trait only once per combat."
      },
      {
        "name": "Unarmed Combatant",
        "description": "Your unarmed strikes deal 1d4 kinetic damage and have the finesse property."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Rattataki. Rattataki is known for have an inordinate amount of curses."
      }
    ],
    "unarmed": {
      "die": 4,
      "finesse": true
    },
    "skills": [
      "Acrobatics",
      "Intimidation"
    ],
    "languagesText": "Galactic Basic and Rattataki",
    "effects": [
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Acrobatics",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Intimidation",
        "rank": 1
      },
      {
        "type": "combatTrait",
        "kind": "surpriseAttack",
        "note": "Surprise Attack: +2d6 damage on first-turn hit against a surprised creature (1/combat)"
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Surprise Attack",
        "summary": "First turn against a surprised creature: deal +2d6 extra damage on hit (1/combat).",
        "resolutionKind": "targeted",
        "targetScope": "hostile",
        "triggerEvent": "onHit",
        "cadence": "unlimited",
        "durationSpec": {
          "anchor": "instant"
        },
        "damage": {
          "diceCount": 2,
          "dieSize": 6,
          "damageType": "weapon",
          "kind": "damage",
          "doublesOnCrit": true
        }
      },
      {
        "type": "weaponRule",
        "kind": "unarmedDie",
        "params": {
          "die": "1d4",
          "damageType": "kinetic",
          "finesse": true
        }
      }
    ],
    "source": "Expanded Content",
    "language": "Rattataki",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Rishii",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Flight",
        "description": "You have a flying speed equal to your walking speed. While wearing medium or heavy armor, your flying speed is reduced by half."
      },
      {
        "name": "Keen Hearing and Sight",
        "description": "You have advantage on Wisdom (Perception) checks that rely on hearing or sight."
      },
      {
        "name": "Mimicry",
        "description": "You can mimic sounds you have heard, including voices. A creature that hears the sounds you make can tell they are imitations with a successful Wisdom (Insight) check opposed by your Charisma (Deception) check."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Rishii. Rishii's clicks, trills, and whistles are difficult for outsiders to learn without the aid of a protocol droid, and so Rishii often feel comfortable speaking to eachother in the language in front of others."
      }
    ],
    "languagesText": "Galactic Basic and Rishii",
    "effects": [
      {
        "type": "speed",
        "mode": "fly",
        "base": "walk",
        "armorHalved": true,
        "note": "Flying speed halved in medium or heavy armor"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "relying on hearing or sight"
      },
      {
        "type": "contextualNote",
        "surface": "skills",
        "skills": [
          "Deception"
        ],
        "title": "Mimicry",
        "text": "Mimic sounds and voices you have heard (Wisdom (Insight) opposed by your Charisma (Deception) to detect)."
      }
    ],
    "source": "Expanded Content",
    "language": "Rishii",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Rodian",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Adept Climbers",
        "description": "You have a climbing speed of 30 feet."
      },
      {
        "name": "Darkvision",
        "description": "Your vision can easily cut through darkness. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can’t discern color in darkness, only shades of gray."
      },
      {
        "name": "Keen Hearing and Smell",
        "description": "You have advantage on Wisdom (Perception) checks that involve hearing or smell."
      },
      {
        "name": "Stalking Hunter",
        "description": "You have proficiency in the Survival and Stealth skills."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Rodese. Rodians can communicate with each other using pheromones. Force-sensitives can detect this communication, though they can’t understand it."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "skills": [
      "Survival",
      "Stealth"
    ],
    "languagesText": "Galactic Basic and Rodese",
    "effects": [
      {
        "type": "speed",
        "mode": "climb",
        "base": 30
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "involving hearing or smell (Keen Hearing and Smell)"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Survival",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Stealth",
        "rank": 1
      }
    ],
    "source": "Player's Handbook",
    "language": "Rodese",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Ryn",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence",
            "Charisma"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Con Artist",
        "description": "You have proficiency in one gaming set of your choice."
      },
      {
        "name": "Darkvision",
        "description": "You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Divination",
        "description": "Whether through mystical divination or sheer luck, you can turn failures into successes. When you roll a 1 on the d20 for an attack roll, ability check, or saving throw, you can reroll the die and must use the new roll."
      },
      {
        "name": "Eternal Nomads",
        "description": "You have proficiency in Lore or Survival (your choice)."
      },
      {
        "name": "Musical",
        "description": "You have proficiency in Performance and one musical instrument of your choice."
      },
      {
        "name": "Prehensile Tail",
        "description": "You have supreme control over your tail and can use it to manipulate objects as well as your hands."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Ryn. Ryn uses tones and inflections and is easily described as melodious by anyone who hears it. You can communicate with droids and other ryn without using words through the use of your beak."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "skills": [
      "Performance"
    ],
    "languagesText": "Galactic Basic and Ryn",
    "effects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "rerollRule",
        "scope": "d20",
        "trigger": "nat1",
        "condition": "attack roll, ability check, or saving throw",
        "pillLabel": "Reroll nat 1",
        "rerollKind": "dieThreshold",
        "rerollThreshold": 1,
        "rerollLimit": 1,
        "mustUseNew": true,
        "cadence": "unlimited",
        "traitName": "Divination"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Performance",
        "rank": 1
      },
      {
        "type": "biologyRule",
        "kind": "other",
        "note": "Manipulate objects with your tail as well as your hands (Prehensile Tail)."
      }
    ],
    "source": "Expanded Content",
    "language": "Ryn",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Con Artist",
        "kind": "gamingSet",
        "count": 1,
        "label": "Con Artist — 1 gaming set"
      },
      {
        "traitName": "Eternal Nomads",
        "kind": "explicitSkills",
        "options": [
          "Lore",
          "Survival"
        ],
        "count": 1,
        "label": "Eternal Nomads — Lore or Survival"
      },
      {
        "traitName": "Musical",
        "kind": "musicalInstrument",
        "count": 1,
        "label": "Musical — 1 musical instrument"
      }
    ]
  },
  {
    "name": "Selkath",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Amphibious",
        "description": "You can breathe air and water."
      },
      {
        "name": "Claws",
        "description": "Your claws are a natural weapon, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d4 kinetic damage and have the finesse property. Lastly, as a bonus action, you can perform a special claw attack. On a hit, the target suffers the attack's normal effects, and it must make a Constitution saving throw (DC = 8 + your proficiency bonus + your Constitution modifier). On a failed save, the target is poisoned until the end of its next turn, and you can't use this feature again until you complete a short or long rest."
      },
      {
        "name": "Gift of the Progenitor",
        "description": "You know the *temporary boost* at-will tech power. When you reach 3rd level, you learn and can cast the *kolto pack* tech power once per day. When you reach 5th level, you learn and can cast the *kolto cloud* tech power once per day. Your techcasting ability is Intelligence. You do not require use of a wristpad for these powers."
      },
      {
        "name": "Swim",
        "description": "You have a swimming speed of 30 feet."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Selkatha. Selkatha has a very moist and gurgling tone to it."
      }
    ],
    "unarmed": {
      "die": 4,
      "finesse": true
    },
    "languagesText": "Galactic Basic and Selkatha",
    "effects": [
      {
        "type": "biologyRule",
        "kind": "amphibious",
        "note": "Breathe air and water (Amphibious)."
      },
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Claws",
          "die": "1d4",
          "damageType": "kinetic",
          "finesse": true
        }
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Claws (Poison)",
        "summary": "Bonus action special claw attack: on hit, Constitution save (DC {dcCON}) or poisoned until the end of its next turn.",
        "resourceId": "selkath_venom",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "endOfTargetNextTurn"
        },
        "resolutionKind": "targeted",
        "targetScope": "hostile",
        "save": {
          "ability": "Constitution",
          "dcFormula": "{dcCON}",
          "saveEffect": "none"
        },
        "riders": [
          {
            "timing": "onHit",
            "save": {
              "ability": "Constitution",
              "dcFormula": "{dcCON}",
              "saveEffect": "none"
            },
            "condition": "Poisoned",
            "durationSpec": {
              "anchor": "endOfTargetNextTurn"
            },
            "note": "Constitution save (DC {dcCON}) or poisoned until the end of its next turn."
          }
        ]
      },
      {
        "type": "resourcePool",
        "id": "selkath_venom",
        "name": "Claws",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "grantPower",
        "power": "Temporary Boost",
        "powerType": "tech",
        "countsAgainstKnown": false,
        "atWill": true,
        "castingAbility": "Intelligence"
      },
      {
        "type": "grantPower",
        "power": "Kolto Pack",
        "powerType": "tech",
        "countsAgainstKnown": false,
        "freeCasts": 1,
        "recharge": "long",
        "castingAbility": "Intelligence",
        "when": {
          "minLevel": 3
        }
      },
      {
        "type": "grantPower",
        "power": "Kolto Cloud",
        "powerType": "tech",
        "countsAgainstKnown": false,
        "freeCasts": 1,
        "recharge": "long",
        "castingAbility": "Intelligence",
        "when": {
          "minLevel": 5
        }
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Gift of the Progenitor",
        "text": "Innate tech powers (Temporary Boost, Kolto Pack at 3rd, Kolto Cloud at 5th) use Intelligence and do not require a wristpad."
      },
      {
        "type": "speed",
        "mode": "swim",
        "base": 30
      }
    ],
    "source": "Expanded Content",
    "language": "Selkatha",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Selonian",
    "size": "Medium",
    "speed": 35,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Strength"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Climb",
        "description": "You have a climbing speed of 35 feet."
      },
      {
        "name": "Darkvision",
        "description": "You have a keen eyesight, especially in the dark. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Nimble Agility",
        "description": "Your reflexes and agility allow you to move with a burst of speed. When you move on your turn in combat, you can double your speed until the end of the tum. Once you use this trait, you can't use it again until you move 0 feet on one of your turns."
      },
      {
        "name": "Tail and Claw",
        "description": "Your strong tail and razor-sharp claws are natural weapons, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d6 kinetic damage."
      },
      {
        "name": "Swim",
        "description": "You have a swimming speed of 35 feet."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Mandaba. Selonians use the name \"Home Talk\" to refer to their own language."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "unarmed": {
      "die": 6
    },
    "languagesText": "Galactic Basic and Mandaba",
    "effects": [
      {
        "type": "speed",
        "mode": "climb",
        "base": 35
      },
      {
        "type": "speed",
        "mode": "swim",
        "base": 35
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Nimble Agility",
        "summary": "When you move on your turn in combat, double your speed until the end of the turn (recharges when you move 0 ft on one of your turns).",
        "resourceId": "selonian_agility",
        "durationSpec": {
          "anchor": "endOfOwnTurn"
        },
        "toggleEffect": {
          "name": "Nimble Agility",
          "note": "2× speed (recharges on 0 ft move)"
        },
        "resolutionKind": "selfToggle",
        "targetScope": "self",
        "cadence": "unlimited",
        "traitName": "Nimble Agility"
      },
      {
        "type": "speed",
        "mode": "walk",
        "multiplier": 2,
        "when": {
          "activeEffect": "Nimble Agility"
        }
      },
      {
        "type": "resourcePool",
        "id": "selonian_agility",
        "name": "Nimble Agility",
        "max": 1,
        "recharge": "zeroMove",
        "rechargeNote": "Recharges when you move 0 feet on one of your turns"
      },
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Tail and Claw",
          "die": "1d6",
          "damageType": "kinetic"
        }
      }
    ],
    "source": "Expanded Content",
    "language": "Mandaba",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Shistavanen",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Darkvision",
        "description": "You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Forced March",
        "description": "Shistavanen are able to maintain a fast pace longer than other species. Shistavanen have advantage on Constitution saving throws made to avoid Exhaustion due to prolongued travel, as described in Chapter 8."
      },
      {
        "name": "Keen Hearing and Smell",
        "description": "You have advantage on Wisdom (Perception) checks that involve hearing or smell."
      },
      {
        "name": "Regenerative",
        "description": "When you take damage, you can use your reaction and expend a Hit Die to regain hit points as long as the damage would not reduce your hit points to 0."
      },
      {
        "name": "Tooth and Nail",
        "description": "Your fangs and claws are natural weapons, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d6 kinetic damage."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Shistavanen. The Shistavanen language is characterized by its barks and growls."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "unarmed": {
      "die": 6
    },
    "languagesText": "Galactic Basic and Shistavanen",
    "effects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "saveMod",
        "abilities": [
          "Constitution"
        ],
        "mode": "advantage",
        "condition": "to avoid exhaustion from prolonged travel (Forced March)"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "involving hearing or smell (Keen Hearing and Smell)"
      },
      {
        "type": "actionGrant",
        "zone": "reaction",
        "reactionKind": "standard",
        "cadence": "unlimited",
        "name": "Regenerative",
        "summary": "Reaction on taking damage (not reduced to 0 HP): spend 1 Hit Die ({conModSigned}) to regain HP.",
        "effect": "spendHitDie",
        "resolutionKind": "utility",
        "targetScope": "self",
        "cost": {
          "pool": "hitDice",
          "amount": 1
        },
        "durationSpec": {
          "anchor": "instant"
        },
        "triggerEvent": "onTakeDamage",
        "reactionPhase": "damagePhase",
        "reactionModifierKind": "damageMitigation"
      },
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Tooth and Nail",
          "die": "1d6",
          "damageType": "kinetic"
        }
      }
    ],
    "source": "Expanded Content",
    "language": "Shistavanen",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Sith Pureblood",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Strength",
            "Dexterity"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Darkvision",
        "description": "Your vision can easily cut through darkness. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can’t discern color in darkness, only shades of gray."
      },
      {
        "name": "Force-Sensitive",
        "description": "You know the *denounce* at-will force power. When you reach 3rd level, you learn and can cast the *curse* force power once per long rest. When you reach 5th level, you learn and can cast the *bestow curse* force power once per long rest. Your forcecasting ability is Charisma for these powers."
      },
      {
        "name": "Keen Senses",
        "description": "You have proficiency in the Perception skill."
      },
      {
        "name": "Menacing",
        "description": "You have proficiency in the Intimidation skill."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Sith. Sith is an agglutinative language, in which words or even phrases were made up of linears sequences of distinct meaningful units."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "skills": [
      "Perception",
      "Intimidation"
    ],
    "languagesText": "Galactic Basic and Sith",
    "effects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "grantPower",
        "power": "Denounce",
        "powerType": "force",
        "countsAgainstKnown": false,
        "atWill": true,
        "castingAbility": "Charisma"
      },
      {
        "type": "grantPower",
        "power": "Curse",
        "powerType": "force",
        "countsAgainstKnown": false,
        "freeCasts": 1,
        "recharge": "long",
        "castingAbility": "Charisma",
        "when": {
          "minLevel": 3
        }
      },
      {
        "type": "grantPower",
        "power": "Bestow Curse",
        "powerType": "force",
        "countsAgainstKnown": false,
        "freeCasts": 1,
        "recharge": "long",
        "castingAbility": "Charisma",
        "when": {
          "minLevel": 5
        }
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Force-Sensitive",
        "text": "Charisma is your forcecasting ability for Denounce (at-will), Curse (3rd level, 1/long rest), and Bestow Curse (5th level, 1/long rest)."
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Perception",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Intimidation",
        "rank": 1
      }
    ],
    "source": "Player's Handbook",
    "language": "Sith",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Squib",
    "size": "Small",
    "speed": 25,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Bite",
        "description": "Your sharp teeth are a natural weapon, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d4 kinetic damage."
      },
      {
        "name": "Business Savvy",
        "description": "A common trait of all Squibs is their desire and love of haggling. Squibs believe a deal is done when both sides believe they got the better of the other. Whenever you make a Charisma (Persuasion) check involving haggling you are considered to have expertise in the Persuasion skill."
      },
      {
        "name": "Flexible Cheeks",
        "description": "Squibs have flexible cheeks in which they can store small goods. You can store up to two items that weigh a combined total of no more than 2 lb. in your cheeks, and you have advantage on Dexterity (Sleight of Hand) checks made to conceal them."
      },
      {
        "name": "Hide",
        "description": "Your thick hide is naturally adapted to cold climates, as described in chapter 5 of the Dungeon Master's Guide."
      },
      {
        "name": "Keen Smell",
        "description": "You have advantage on Wisdom (Perception) checks that rely on smell."
      },
      {
        "name": "Sensitive Fur",
        "description": "Squibs' fur is exceptionally sensitive to physical details. You have advantage on Intelligence (Investigation) checks that rely on touch."
      },
      {
        "name": "Undersized",
        "description": "Your small stature makes it hard for you to wield bigger weapons. You can't use heavy shields. Additionally, you can't use martial weapons with the two-handed property unless it also has the light property, and if a martial weapon has the versatile property, you can only wield it in two hands."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Squibbian. The Squibbian language originated as a secret form of communication for Squibs to convey information without being understood."
      }
    ],
    "unarmed": {
      "die": 4
    },
    "languagesText": "Galactic Basic and Squibbian",
    "effects": [
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Bite",
          "die": "1d4",
          "damageType": "kinetic"
        }
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Persuasion"
        ],
        "mode": "expertise",
        "condition": "involving haggling (Business Savvy)"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Sleight of Hand"
        ],
        "mode": "advantage",
        "condition": "concealing up to 2 items (≤ 2 lb total) stored in cheeks (Flexible Cheeks)"
      },
      {
        "type": "biologyRule",
        "kind": "coldAdapted",
        "note": "Thick hide naturally adapted to cold climates (Hide)."
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "relying on smell (Keen Smell)"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Investigation"
        ],
        "mode": "advantage",
        "condition": "relying on touch (Sensitive Fur)"
      },
      {
        "type": "combatTrait",
        "kind": "undersized",
        "note": "Cannot use heavy shields or non-light two-handed martial weapons; versatile martial weapons require two hands (Undersized)."
      }
    ],
    "source": "Expanded Content",
    "language": "Squibbian",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Ssi-Ruu",
    "size": "Medium",
    "speed": 35,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Type",
        "description": "Your creature type is both beast and humanoid."
      },
      {
        "name": "Force-Insensitive",
        "description": "While Ssi-ruuk can be manipulated by many force powers, they can not sense the Force. You can not use force powers or take levels in forcecasting classes."
      },
      {
        "name": "Hunter",
        "description": "You are proficient in Survival."
      },
      {
        "name": "Keen Smell",
        "description": "You have advantage on Wisdom (Perception) checks that rely on smell."
      },
      {
        "name": "Natural Empathy",
        "description": "Ssi-ruuk have scent-tongues that let them read the emotions of individuals. You have advantage on Wisdom (Insight) checks to determine emotions against humanoids and beasts within 10 feet of you."
      },
      {
        "name": "Sunlight Sensitivity",
        "description": "You have disadvantage on attack rolls and on Wisdom (Perception) checks that rely on sight when you, the target of your attack, or whatever you are trying to perceive is in direct sunlight."
      },
      {
        "name": "Thick Skin",
        "description": "You have tough, scaly skin and prefer not to wear clothes. While you are unarmored or wearing light armor, your AC is 13 + your Dexterity modifier."
      },
      {
        "name": "Tooth and Nail",
        "description": "Your fangs and claws are natural weapons, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d6 kinetic damage."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Ssi-ruuvi. Ssi-ruuvi is a language of musical whistles, honks and clicks, and is nigh impossible for humans and similar species to speak."
      }
    ],
    "naturalArmor": {
      "base": 13,
      "addDex": true,
      "allowLightArmor": true
    },
    "unarmed": {
      "die": 6
    },
    "languagesText": "Galactic Basic and Ssi-ruuvi",
    "effects": [
      {
        "type": "biologyRule",
        "kind": "other",
        "note": "Creature type is both beast and humanoid (Type)."
      },
      {
        "type": "castingRestriction",
        "kind": "forceInsensitive",
        "note": "Cannot use force powers or take levels in forcecasting classes (Force-Insensitive)."
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Survival",
        "rank": 1
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "relying on smell (Keen Smell)"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Insight"
        ],
        "mode": "advantage",
        "condition": "to determine emotions against humanoids and beasts within 10 ft (Natural Empathy)"
      },
      {
        "type": "biologyRule",
        "kind": "sunlightSensitivity",
        "note": "Disadvantage on attack rolls and sight-based Perception checks in direct sunlight (Sunlight Sensitivity)."
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "disadvantage",
        "condition": "relying on sight in direct sunlight (Sunlight Sensitivity)"
      },
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Sunlight Sensitivity",
        "text": "Disadvantage on attack rolls when you or your target is in direct sunlight."
      },
      {
        "type": "acFormula",
        "label": "Thick Skin (13 + DEX)",
        "base": 13,
        "abilities": [
          "Dexterity"
        ],
        "requiresUnarmored": true,
        "allowLightArmor": true
      },
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Tooth and Nail",
          "die": "1d6",
          "damageType": "kinetic"
        }
      }
    ],
    "skills": [
      "Survival"
    ],
    "source": "Expanded Content",
    "language": "Ssi-ruuvi",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Sullustan",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Darkvision",
        "description": "You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Keen Hearing",
        "description": "You have advantage on Wisdom (Perception) checks that rely on hearing."
      },
      {
        "name": "Mercantile",
        "description": "Whenever you make a Charisma (Persuasion) check related to conducting business, you are considered to have expertise in the Persuasion skill."
      },
      {
        "name": "Pilot",
        "description": "You have proficiency in Piloting."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic, Sullestese, and one more language of your choice. Sullestese is characterized as a robust language in business, and as such is commonly learned by professional merchants."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "skills": [
      "Piloting"
    ],
    "languagesText": "Galactic Basic, Sullestese, and one more language of your choice",
    "effects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "relying on hearing (Keen Hearing)"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Persuasion"
        ],
        "mode": "expertise",
        "condition": "conducting business (Mercantile)"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Piloting",
        "rank": 1
      }
    ],
    "source": "Expanded Content",
    "language": "Sullestese",
    "halfHumanTableEntries": {},
    "extraLanguages": 1,
    "choiceSpecs": [
      {
        "traitName": "Languages",
        "kind": "languages",
        "count": 1,
        "label": "Languages — 1 extra language"
      }
    ]
  },
  {
    "name": "Talz",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Darkvision",
        "description": "Your vision can easily cut through darkness. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Hide",
        "description": "You have a thick hide. While you are unarmored or wearing light armor, your AC is 12 + your Dexterity modifier. Additionally, your thick hide is naturally adapted to cold climates, as described in chapter 5 of the Dungeon Master's Guide."
      },
      {
        "name": "Long-Limbed",
        "description": "When you make a melee attack on your turn, your reach for it is 5 feet greater than normal."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Talzzi. You can understand spoken and written Galactic Basic, but your vocal cords do not allow you to speak it. Talzzi is characterized by its high-pitched chirps and buzzes."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "naturalArmor": {
      "base": 12,
      "addDex": true,
      "allowLightArmor": true
    },
    "languagesText": "Talzzi; understands Galactic Basic",
    "effects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "acFormula",
        "label": "Hide (12 + DEX)",
        "base": 12,
        "abilities": [
          "Dexterity"
        ],
        "requiresUnarmored": true,
        "allowLightArmor": true
      },
      {
        "type": "biologyRule",
        "kind": "coldAdapted",
        "note": "Naturally adapted to cold climates (Hide)."
      },
      {
        "type": "weaponRule",
        "kind": "reach",
        "params": {
          "bonusFeet": 5,
          "onYourTurnOnly": true
        }
      }
    ],
    "source": "Expanded Content",
    "language": "Talzzi",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Tarasin",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Chameleon Skin",
        "description": "Your scales are translucent, allowing your color-shifting skin to help you blend into your surroundings. You have proficiency in the Stealth skill. Additionally, you can attempt to hide even when you are only lightly obscured by foliage, heavy rain, falling snow, mist, and other natural phenomena."
      },
      {
        "name": "Jungle Dweller",
        "description": "Growing up in the jungles of Cularin has left an impact. You don't treat jungle terrain as difficult terrain."
      },
      {
        "name": "Naturalist",
        "description": "You have proficiency in the Nature skill."
      },
      {
        "name": "Sa'tosin Sense",
        "description": "Tarasins have short spines called sa'tosin that allow them to sense the use of the Force. You are constantly under the effects of the force power *sense force*, though the power does not require concentration for you."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Tarasinese. You can communicate non-verbally with other tarasins through use of a complex system of skin color changes."
      }
    ],
    "skills": [
      "Stealth",
      "Nature"
    ],
    "languagesText": "Galactic Basic and Tarasinese",
    "effects": [
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Stealth",
        "rank": 1
      },
      {
        "type": "contextualNote",
        "surface": "skills",
        "skills": [
          "Stealth"
        ],
        "title": "Chameleon Skin",
        "text": "Attempt to hide even when only lightly obscured by foliage, heavy rain, falling snow, mist, or other natural phenomena.",
        "modifiesActions": [
          "Hide"
        ]
      },
      {
        "type": "speed",
        "mode": "walk",
        "ignoreDifficultTerrain": "jungle",
        "note": "Do not treat jungle terrain as difficult terrain (Jungle Dweller)."
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Nature",
        "rank": 1
      },
      {
        "type": "innateActiveEffect",
        "power": "Sense Force",
        "permanent": true,
        "noConcentration": true
      }
    ],
    "source": "Expanded Content",
    "language": "Tarasinese",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Taung",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Strength"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Claws",
        "description": "Your claws are natural weapons, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d4 kinetic damage."
      },
      {
        "name": "Toughness",
        "description": "Your hit point maximum increases by 1, and it increases by 1 every time you gain a level."
      },
      {
        "name": "Relentless Endurance",
        "description": "When you are reduced to 0 hit points but not killed outright, you can drop to 1 hit point instead. You can't use this feature again until you finish a long rest."
      },
      {
        "name": "Taung Weapon Training",
        "description": "You gain proficiency in one vibroweapon and one blaster of your choice."
      },
      {
        "name": "Menacing",
        "description": "You gain proficiency in the Intimidation skill."
      },
      {
        "name": "Force Insensitive",
        "description": "While taung can be manipulated by the force, they cannot sense the Force. You can not use force powers or take levels in forcecasting classes."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Mando'a. Mando'a is primarily a spoken language and is very expressive with simple grammar."
      }
    ],
    "unarmed": {
      "die": 4
    },
    "hpPerLevel": 1,
    "skills": [
      "Intimidation"
    ],
    "languagesText": "Galactic Basic and Mando'a",
    "effects": [
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Claws",
          "die": "1d4",
          "damageType": "kinetic"
        }
      },
      {
        "type": "hpMod",
        "perLevel": 1
      },
      {
        "type": "resourcePool",
        "id": "taung_relentless",
        "name": "Relentless Endurance",
        "max": 1,
        "recharge": "long"
      },
      {
        "type": "zeroHpStopper",
        "name": "Relentless Endurance",
        "mode": "auto",
        "resourceId": "taung_relentless",
        "note": "When reduced to 0 HP (not killed outright), drop to 1 HP instead (1/long rest)."
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Intimidation",
        "rank": 1
      },
      {
        "type": "castingRestriction",
        "kind": "forceInsensitive",
        "note": "Cannot use force powers or take levels in forcecasting classes (Force Insensitive)."
      }
    ],
    "source": "Expanded Content",
    "language": "Mando'a",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Taung Weapon Training (Vibroweapon)",
        "kind": "vibro",
        "count": 1,
        "label": "Taung Weapon Training — 1 Vibroweapon"
      },
      {
        "traitName": "Taung Weapon Training (Blaster)",
        "kind": "blasters",
        "count": 1,
        "label": "Taung Weapon Training — 1 Blaster"
      }
    ]
  },
  {
    "name": "Theelin",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Any two"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Expressive",
        "description": "You have proficiency in your choice of artist's implements, disguise kits, synthweaver's implements, or one musical instrument of your choice."
      },
      {
        "name": "Performer",
        "description": "You have proficiency in the Performance skill."
      },
      {
        "name": "Skill Versatility",
        "description": "You gain proficiency in one skill of your choice."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and one extra language of your choice."
      },
      {
        "name": "Mutation",
        "description": "Theelin gain unique mutations, a result of cross-breeding with other humanoids. Choose one of the following mutations."
      }
    ],
    "skills": [
      "Performance"
    ],
    "languagesText": "Galactic Basic and one extra language of your choice",
    "effects": [
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Performance",
        "rank": 1
      }
    ],
    "source": "Expanded Content",
    "language": "Galactic Basic",
    "halfHumanTableEntries": {},
    "extraLanguages": 1,
    "choiceSpecs": [
      {
        "traitName": "Expressive",
        "kind": "explicitTools",
        "options": [
          "Artist's implements",
          "Disguise kit",
          "Synthweaver's implements",
          "Bandfill",
          "Chindinkalu horn",
          "Drum",
          "Fanfar",
          "Fizzz",
          "Flute",
          "Kloo horn",
          "Lute",
          "Mandoviol",
          "Ommni box",
          "Shawm",
          "Slitherhorn",
          "Traz",
          "Valahorn",
          "Xantha"
        ],
        "count": 1,
        "label": "Expressive — 1 tool or musical instrument"
      },
      {
        "traitName": "Skill Versatility",
        "kind": "skills",
        "count": 1,
        "label": "Skill Versatility — 1 skill"
      },
      {
        "traitName": "Languages",
        "kind": "languages",
        "count": 1,
        "label": "Languages — 1 extra language"
      }
    ]
  },
  {
    "name": "Thisspiasian",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Strength"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Claws",
        "description": "Your claws are a natural weapon, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d4 kinetic damage."
      },
      {
        "name": "Cultured",
        "description": "You have proficiency in the Lore skill."
      },
      {
        "name": "Four-Armed",
        "description": "Thisspiasians have four arms which they can use independently of one another. You can only gain the benefit of items held by two of your arms at any given time, and once per round you can switch which arms you are benefiting from (no action required)."
      },
      {
        "name": "Inscrutable",
        "description": "Your calm demeanor and control make you hard to read. Wisdom (Insight) checks made against you have disadvantage, and you have advantage on any saving throw against an effect that would read your thoughts."
      },
      {
        "name": "Prehensile Tail",
        "description": "You have supreme control over your tail and can use it to manipulate objects as well as your hands."
      },
      {
        "name": "Trance",
        "description": "You only need 3 hours of sleep during a long rest to gain its benefits, instead of 6. Additionally, if your long rest would be interrupted, you only need to complete the long rest instead of restarting it to gain its benefits."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Thisspiasian. Thisspiasian is a complex language characterized by its interlocking sentences and heavy use of sibilants."
      }
    ],
    "unarmed": {
      "die": 4
    },
    "skills": [
      "Lore"
    ],
    "languagesText": "Galactic Basic and Thisspiasian",
    "effects": [
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Claws",
          "die": "1d4",
          "damageType": "kinetic"
        }
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Lore",
        "rank": 1
      },
      {
        "type": "combatTrait",
        "kind": "fourArmed",
        "cadence": "oncePerRound",
        "note": "Four arms (benefit from 2 at a time; once per round free switch)"
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage",
        "condition": "against effects that would read your thoughts (Inscrutable)",
        "pillLabel": "Adv vs thought-reading"
      },
      {
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Inscrutable",
        "text": "Wisdom (Insight) checks made against you have disadvantage.",
        "pillLabel": "Disadv on Insight vs you"
      },
      {
        "type": "biologyRule",
        "kind": "other",
        "note": "Prehensile tail can manipulate objects as well as hands (Prehensile Tail)."
      },
      {
        "type": "biologyRule",
        "kind": "trance",
        "note": "3-hour sleep long rest; interrupted long rest resumes without restarting (Trance)."
      },
      {
        "type": "contextualNote",
        "surface": "rests",
        "restKind": "long",
        "title": "Trance",
        "text": "Only 3 hours of sleep needed during a long rest (instead of 6); if interrupted, resume without restarting."
      }
    ],
    "source": "Expanded Content",
    "language": "Thisspiasian",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Tiss'shar",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Strength",
            "Intelligence",
            "Charisma"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Darkvision",
        "description": "Your vision can easily cut through darkness. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Predatory Talents",
        "description": "You have proficiency in one of the following skills: Acrobatics, Sleight of Hand, Stealth, or Technology."
      },
      {
        "name": "Surprise Attack",
        "description": "If you surprise a creature and hit it with an attack on your first turn in combat, the attack deals an extra 2d6 damage to it. You can use this trait only once per combat."
      },
      {
        "name": "Tooth and Nail",
        "description": "Your sharp teeth and claws are natural weapons, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d6 kinetic damage. Lastly, as a bonus action, you can perform a special bite attack. On a hit, the target suffers the attack's normal effects, you gain temporary hit points equal to your Constitution modifier (minimum of 1), and you can't use this trait again until you finish a short or long rest."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Tiss'shar. Tiss'shar is mainly formed of hisses, shrieks, and lisping vocalizations. As a written language, it has a violent-looking calligraphy of curves and sharp lines."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "unarmed": {
      "die": 6
    },
    "languagesText": "Galactic Basic and Tiss'shar",
    "effects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "combatTrait",
        "kind": "surpriseAttack",
        "note": "Surprise Attack: +2d6 damage on first-turn hit against a surprised creature (1/combat)"
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Surprise Attack",
        "summary": "First turn against a surprised creature: deal +2d6 extra damage on hit (1/combat).",
        "resolutionKind": "targeted",
        "targetScope": "hostile",
        "triggerEvent": "onHit",
        "cadence": "unlimited",
        "durationSpec": {
          "anchor": "instant"
        },
        "damage": {
          "diceCount": 2,
          "dieSize": 6,
          "damageType": "weapon",
          "kind": "damage",
          "doublesOnCrit": true
        }
      },
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Tooth and Nail",
          "die": "1d6",
          "damageType": "kinetic"
        }
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Bite (Temporary HP)",
        "summary": "Bonus action special bite: on hit, gain {conModMin1} temporary HP (use expended only on hit).",
        "resourceId": "tissshar_bite",
        "effect": "applyTempHPCon",
        "cadence": "oncePerShortRest",
        "resolutionKind": "delegated",
        "targetScope": "hostile",
        "delegateTo": "weaponAttack",
        "delegateWeaponScope": "unarmed",
        "durationSpec": {
          "anchor": "instant"
        },
        "damage": {
          "formula": "{conModMin1}",
          "kind": "tempHP"
        },
        "riders": [
          {
            "timing": "onHit",
            "note": "Gain {conModMin1} temporary HP on hit."
          }
        ]
      },
      {
        "type": "resourcePool",
        "id": "tissshar_bite",
        "name": "Bite",
        "max": 1,
        "recharge": "short"
      }
    ],
    "source": "Expanded Content",
    "language": "Tiss'shar",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Predatory Talents",
        "kind": "explicitSkills",
        "options": [
          "Acrobatics",
          "Sleight of Hand",
          "Stealth",
          "Technology"
        ],
        "count": 1,
        "label": "Predatory Talents — 1 skill"
      }
    ]
  },
  {
    "name": "Tognath",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 1
        },
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 1
        },
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Crafters",
        "description": "You have proficiency with one set of artisan's implements of your choice."
      },
      {
        "name": "Exoskeleton",
        "description": "You have a thick exoskeleton. While you are unarmored or wearing light armor, your AC is 13 + your Dexterity modifier."
      },
      {
        "name": "Foreign Biology",
        "description": "You cannot breathe oxygen. The tognath have created a breathing apparatus to negate the negative effects of living in an oxygen rich environment, but if your mask is removed while you are in such an environment, you lose consciousness."
      },
      {
        "name": "Life in the Void",
        "description": "You have resistance to necrotic damage, and while exposed to the vacuum of space, you can survive for a number of hours equal to your Constitution modifier (minimum 1 hour), instead of a number of rounds."
      },
      {
        "name": "Primitive Nerves",
        "description": "Because of their primitive nervous systems, tognath are immune to most pain, letting them shrug off major injuries. When you take damage, you can use your reaction to roll a d12. Add your Constitution modifier to the number rolled, and reduce the damage by that total. Once you've used this trait, you can't use it again until you finish a short or long rest."
      },
      {
        "name": "Vocalizer",
        "description": "Tognath vocal cords are not made for oxygen rich environments, and rely on a vocalizer to communicate effectively with other species. If your vocalizer is removed or destroyed, your voice becomes quiet and difficult to understand."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Tognath. You can understand spoken and written Galactic Basic, but your vocal cords do not allow you to speak it."
      }
    ],
    "naturalArmor": {
      "base": 13,
      "addDex": true,
      "allowLightArmor": true
    },
    "resistances": [
      "necrotic"
    ],
    "languagesText": "Tognath; understands Galactic Basic",
    "effects": [
      {
        "type": "acFormula",
        "label": "Exoskeleton (13 + DEX)",
        "base": 13,
        "abilities": [
          "Dexterity"
        ],
        "requiresUnarmored": true,
        "allowLightArmor": true
      },
      {
        "type": "biologyRule",
        "kind": "foreignBiology",
        "note": "Cannot breathe oxygen; requires breathing mask (unconscious if removed in oxygen-rich environment) and vocalizer; survive {conModMin1} hour(s) in vacuum."
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "necrotic"
      },
      {
        "type": "actionGrant",
        "zone": "reaction",
        "reactionKind": "standard",
        "cadence": "oncePerShortRest",
        "name": "Primitive Nerves",
        "summary": "Reaction on taking damage: reduce damage by 1d12 {conModSigned}.",
        "resourceId": "tognath_nerves",
        "resolutionKind": "utility",
        "targetScope": "self",
        "triggerEvent": "onTakeDamage",
        "reactionPhase": "damagePhase",
        "reactionModifierKind": "damageMitigation",
        "durationSpec": {
          "anchor": "instant"
        },
        "damage": {
          "diceCount": 1,
          "dieSize": 12,
          "formula": "1d12 {conModSigned}",
          "kind": "damage"
        }
      },
      {
        "type": "resourcePool",
        "id": "tognath_nerves",
        "name": "Primitive Nerves",
        "max": 1,
        "recharge": "short"
      }
    ],
    "source": "Expanded Content",
    "language": "Tognath",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Crafters",
        "kind": "artisanImplements",
        "count": 1,
        "label": "Crafters — Artisan's implements"
      }
    ]
  },
  {
    "name": "Togorian",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Dexterity",
            "Constitution"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Claws",
        "description": "Your claws are a natural weapon, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d6 kinetic damage."
      },
      {
        "name": "Savage Attacks",
        "description": "When you score a critical hit with a melee weapon attack, you can roll one of the weapon's damage dice one additional time and add it to the extra damage of the critical hit."
      },
      {
        "name": "Stealthy Hunter",
        "description": "You have proficiency in the Survival and Stealth skills."
      },
      {
        "name": "Toughness",
        "description": "Your hit point maximum increases by 1, and it increases by 1 every time you gain a level."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Togorese. Togorese is characterized by its deep, resonating growls."
      }
    ],
    "unarmed": {
      "die": 6
    },
    "hpPerLevel": 1,
    "skills": [
      "Survival",
      "Stealth"
    ],
    "languagesText": "Galactic Basic and Togorese",
    "effects": [
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Claws",
          "die": "1d6",
          "damageType": "kinetic"
        }
      },
      {
        "type": "critMod",
        "scope": "melee",
        "brutalDice": 1
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Survival",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Stealth",
        "rank": 1
      },
      {
        "type": "hpMod",
        "perLevel": 1
      }
    ],
    "source": "Expanded Content",
    "language": "Togorese",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Togruta",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Strength",
            "Dexterity"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Mask of the Wild",
        "description": "You can attempt to hide even when you are only lightly obscured by foliage, heavy rain, falling snow, mist, and other natural phenomena."
      },
      {
        "name": "Montral Reception",
        "description": "You have tremorsense out to 30 feet. You can detect and pinpoint the origin of vibrations within a specific radius, provided that you and the source of the vibrations are in contact with the same ground or substance. Tremorsense can’t be used to detect flying or incorporeal creatures."
      },
      {
        "name": "Wild Hunters",
        "description": "You have proficiency in the Survival skill."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Togruti. Togruti is an ornate language characterized by trills and long vowel sounds which are modified by subtle tremors in the togruta’s head-tails. This language is heavily influenced by Basic, but also incorporates some native idioms, which cause Basic-speaking togruta to use seemingly strange expressions."
      }
    ],
    "senses": [
      "Tremorsense 30 ft"
    ],
    "skills": [
      "Survival"
    ],
    "languagesText": "Galactic Basic and Togruti",
    "effects": [
      {
        "type": "contextualNote",
        "surface": "skills",
        "skills": [
          "Stealth"
        ],
        "title": "Mask of the Wild",
        "text": "Attempt to hide even when only lightly obscured by foliage, heavy rain, falling snow, mist, or other natural phenomena.",
        "modifiesActions": [
          "Hide"
        ]
      },
      {
        "type": "sense",
        "kind": "tremorsense",
        "range": 30,
        "note": "Detect and pinpoint vibrations through shared ground or substance; cannot detect flying or incorporeal creatures."
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Survival",
        "rank": 1
      }
    ],
    "source": "Player's Handbook",
    "language": "Togruti",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Toydarian",
    "size": "Small",
    "speed": 25,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Business Savvy",
        "description": "A common trait of all Toydarians is their shrewd business sense and their ability to haggle any deal. A loyal and proud people, these traits could be off-putting to outsiders, as many Toydarians in the galaxy were seen as crooks or slimy businessmen, but this was not always the case. Whenever you make a Charisma (Persuasion) check involving haggling you are considered to have expertise in the Persuasion skill."
      },
      {
        "name": "Closed Mind",
        "description": "Toydarian brains have an unusual composition which made them resistant to influence from the Force. You have advantage on Wisdom and Charisma saving throws against force powers."
      },
      {
        "name": "Flight",
        "description": "You have a flying speed equal to your walking speed. While wearing medium or heavy armor, your flying speed is reduced by half."
      },
      {
        "name": "Shrewd Demeanor",
        "description": "You have proficiency in two Intelligence, Wisdom, or Charisma skills of your choice."
      },
      {
        "name": "Undersized",
        "description": "Your small stature makes it hard for you to wield bigger weapons. You can't use heavy shields. Additionally, you can't use martial weapons with the two-handed property unless it also has the light property, and if a martial weapon has the versatile property, you can only wield it in two hands."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic, Huttese, and Toydarian."
      }
    ],
    "languagesText": "Galactic Basic, Huttese, and Toydarian",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Persuasion"
        ],
        "mode": "expertise",
        "condition": "involving haggling (Business Savvy)"
      },
      {
        "type": "saveMod",
        "abilities": [
          "Wisdom",
          "Charisma"
        ],
        "mode": "advantage",
        "condition": "against force powers (Closed Mind)"
      },
      {
        "type": "speed",
        "mode": "fly",
        "base": "walk",
        "armorHalved": true,
        "note": "Flying speed halved in medium or heavy armor"
      },
      {
        "type": "combatTrait",
        "kind": "undersized",
        "note": "Cannot use heavy shields or non-light two-handed martial weapons; versatile martial weapons require two hands (Undersized)."
      }
    ],
    "source": "Expanded Content",
    "language": "Huttese, Toydarian",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Shrewd Demeanor",
        "kind": "mentalSkills",
        "count": 2,
        "label": "Shrewd Demeanor — 2 Intelligence, Wisdom, or Charisma skills"
      }
    ]
  },
  {
    "name": "Trandoshan",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Claws",
        "description": "Your claws are natural weapons, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d4 kinetic damage."
      },
      {
        "name": "Darkvision",
        "description": "Your vision can easily cut through darkness. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can’t discern color in darkness, only shades of gray."
      },
      {
        "name": "Hide",
        "description": "You have a thick hide. While you are unarmored or wearing light armor, your AC is 12 + your Dexterity modifier."
      },
      {
        "name": "Regenerative",
        "description": "When you take damage, you can use your reaction and expend a Hit Die to regain hit points as long as the damage would not reduce your hit points to 0."
      },
      {
        "name": "Saving Face",
        "description": "Trandoshans are careful not to show weakness in front of their allies, for fear of losing status. If you miss with an attack roll or fail an ability check or a saving throw, you can gain a bonus to the roll equal to the number of allies you can see within 30 feet of you (maximum bonus of +5). Once you use this trait, you can’t use it again until you finish a short or long rest."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Dosh. Dosh is characterized by its harsh grunts, hisses and growls, and its written form that used alphabetic glyphs."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "naturalArmor": {
      "base": 12,
      "addDex": true,
      "allowLightArmor": true
    },
    "unarmed": {
      "die": 4
    },
    "languagesText": "Galactic Basic and Dosh",
    "effects": [
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Claws",
          "die": "1d4",
          "damageType": "kinetic"
        }
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "acFormula",
        "label": "Hide (12 + DEX)",
        "base": 12,
        "abilities": [
          "Dexterity"
        ],
        "requiresUnarmored": true,
        "allowLightArmor": true
      },
      {
        "type": "actionGrant",
        "zone": "reaction",
        "reactionKind": "standard",
        "cadence": "unlimited",
        "name": "Regenerative",
        "summary": "Reaction on taking damage (not reduced to 0 HP): spend 1 Hit Die ({conModSigned}) to regain HP.",
        "effect": "spendHitDie",
        "resolutionKind": "utility",
        "targetScope": "self",
        "cost": {
          "pool": "hitDice",
          "amount": 1
        },
        "durationSpec": {
          "anchor": "instant"
        },
        "triggerEvent": "onTakeDamage",
        "reactionPhase": "damagePhase",
        "reactionModifierKind": "damageMitigation"
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Saving Face",
        "summary": "On missed attack or failed check/save, add +1 per ally you can see within 30 ft (maximum +5).",
        "resourceId": "trandoshan_saving_face",
        "cadence": "oncePerShortRest",
        "resolutionKind": "utility",
        "targetScope": "self",
        "triggerEvent": [
          "onMiss",
          "onFailedSave"
        ],
        "durationSpec": {
          "anchor": "instant"
        }
      },
      {
        "type": "resourcePool",
        "id": "trandoshan_saving_face",
        "name": "Saving Face",
        "max": 1,
        "recharge": "short"
      }
    ],
    "source": "Player's Handbook",
    "language": "Dosh",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Tusken",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Strength",
            "Charisma"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Aggressive",
        "description": "As a bonus action, you can move up to your speed toward an enemy of your choice that you can see or hear. You must end this move closer to the enemy than you started."
      },
      {
        "name": "Animal Handler",
        "description": "You have proficiency in the Animal Handling skill."
      },
      {
        "name": "Desert Protection",
        "description": "You have advantage on saving throws against being blinded."
      },
      {
        "name": "Fearsome Roar",
        "description": "Once per day, you can cast the *fear* force power. Charisma is your forcecasting ability for this power."
      },
      {
        "name": "Survivors of the Sands",
        "description": "You have proficiency in the Survival skill. Additionally, you don’t treat desert terrain as difficult terrain. Lastly, you have advantage on Constitution saving throws made to avoid exhaustion due to extreme heat."
      },
      {
        "name": "Tech-Impaired",
        "description": "While tuskens can figure out basic technology, they experience difficulty using more complex equipment like wristpads. You can not use tech powers or take levels in techcasting classes."
      },
      {
        "name": "Tusken Weaponry",
        "description": "You have proficiency with the cycler rifle and vibroaxe."
      },
      {
        "name": "Languages",
        "description": "You can speak Tusken, and speak, read, and write Galactic Basic. Tusken is a guttural language characterized by its barks, growls, and roars. While Tuskens typically understand Galactic Basic, it is rare to hear them speak anything but Tusken. Tusken has no written form. Tuskens also know a complex sign language used to communicate with other tuskens silently."
      }
    ],
    "skills": [
      "Animal Handling",
      "Survival"
    ],
    "weaponProficiencies": [
      "cycler rifle",
      "vibroaxe"
    ],
    "languagesText": "Galactic Basic, Tusken (spoken only; no written form), and Tusken sign language",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "cadence": "unlimited",
        "name": "Aggressive",
        "summary": "Bonus action: move up to your speed toward an enemy you can see or hear (must end closer than you started).",
        "resolutionKind": "delegated",
        "targetScope": "self",
        "delegateTo": "move",
        "durationSpec": {
          "anchor": "instant"
        }
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Animal Handling",
        "rank": 1
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage",
        "condition": "against being blinded (Desert Protection)"
      },
      {
        "type": "grantPower",
        "power": "Fear",
        "powerType": "force",
        "countsAgainstKnown": false,
        "freeCasts": 1,
        "recharge": "long",
        "castingAbility": "Charisma"
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Fearsome Roar",
        "text": "Charisma is your forcecasting ability for Fear (1/day)."
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Survival",
        "rank": 1
      },
      {
        "type": "speed",
        "mode": "walk",
        "ignoreDifficultTerrain": "desert",
        "note": "Ignore desert difficult terrain (Survivors of the Sands)"
      },
      {
        "type": "saveMod",
        "abilities": [
          "Constitution"
        ],
        "mode": "advantage",
        "condition": "avoiding exhaustion due to extreme heat (Survivors of the Sands)"
      },
      {
        "type": "castingRestriction",
        "kind": "techInsensitive",
        "note": "Cannot use tech powers or take levels in techcasting classes (Tech-Impaired)."
      },
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "Cycler Rifle",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "Vibroaxe",
        "rank": 1
      }
    ],
    "source": "Player's Handbook",
    "language": "Tusken",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Twi'lek",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Charismatic",
        "description": "You have proficiency with Deception or Persuasion (your choice)."
      },
      {
        "name": "Darkvision",
        "description": "Your vision can easily cut through darkness. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can’t discern color in darkness, only shades of gray."
      },
      {
        "name": "Elegant Dancers",
        "description": "You have proficiency in the Performance skill."
      },
      {
        "name": "Natural Antitoxins",
        "description": "You have advantage on saving throws against poison and disease, and you have resistance against poison damage (explained in Chapter 9)."
      },
      {
        "name": "Unarmed Combatant",
        "description": "Your unarmed strikes deal 1d4 kinetic damage and have the finesse property."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Twi’leki. You can communicate non-verbally with other twi’leks through a complex language of subtle head-tail motions."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "unarmed": {
      "die": 4,
      "finesse": true
    },
    "skills": [
      "Performance"
    ],
    "languagesText": "Galactic Basic and Twi’leki",
    "resistances": [
      "poison"
    ],
    "effects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Performance",
        "rank": 1
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "poison"
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage",
        "condition": "against poison and disease (Natural Antitoxins)"
      },
      {
        "type": "weaponRule",
        "kind": "unarmedDie",
        "params": {
          "die": "1d4",
          "damageType": "kinetic",
          "finesse": true
        }
      }
    ],
    "source": "Player's Handbook",
    "language": "Twi'leki",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Charismatic",
        "kind": "explicitSkills",
        "options": [
          "Deception",
          "Persuasion"
        ],
        "count": 1,
        "label": "Charismatic — Deception or Persuasion"
      }
    ]
  },
  {
    "name": "Ugnaught",
    "size": "Small",
    "speed": 25,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Strength"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Bite",
        "description": "Your tusks are a natural weapon, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d6 kinetic damage."
      },
      {
        "name": "Crafters",
        "description": "You have proficiency in one tool of your choice."
      },
      {
        "name": "Darkvision",
        "description": "You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Industrial Hazards",
        "description": "You have resistance to acid damage."
      },
      {
        "name": "Tech Dabbler",
        "description": "You know the *mending* at-will tech power. When you reach 3rd level, you learn and can cast the *analyze* tech power once per day. When you reach 5th level, you learn and can cast the *overheat* tech power once per day. Your techcasting ability is Intelligence. You do not require use of a wristpad for these powers."
      },
      {
        "name": "Tinker",
        "description": "You have proficiency with tinker's implements. You can use these and spend 1 hour and 100 cr worth of materials to construct a Tiny Device (AC 5, 1 hp). You can take the Use an Object action to have your device cause one of the following effects: create a small explosion, create a repeating loud noise for 1 minute, create smoke for 1 minute, cause harmless tremors for 1 minute. You can maintain a number of these devices up to your proficiency bonus at once, and a device stops functioning after 24 hours away from you. You can dismantle the device to reclaim the materials used to create it."
      },
      {
        "name": "Undersized",
        "description": "Your small stature makes it hard for you to wield bigger weapons. You can't use heavy shields. Additionally, you can't use martial weapons with the two-handed property unless it also has the light property, and if a martial weapon has the versatile property, you can only wield it in two hands."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Ugnaught. The Ugnaught language is composed of grunts, squeals, and chatters, and is difficult for other species to learn."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "unarmed": {
      "die": 6
    },
    "resistances": [
      "acid"
    ],
    "languagesText": "Galactic Basic and Ugnaught",
    "effects": [
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Bite",
          "die": "1d6",
          "damageType": "kinetic"
        }
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "acid"
      },
      {
        "type": "grantPower",
        "power": "Mending",
        "powerType": "tech",
        "countsAgainstKnown": false,
        "atWill": true,
        "castingAbility": "Intelligence"
      },
      {
        "type": "grantPower",
        "power": "Analyze",
        "powerType": "tech",
        "countsAgainstKnown": false,
        "freeCasts": 1,
        "recharge": "long",
        "castingAbility": "Intelligence",
        "when": {
          "minLevel": 3
        }
      },
      {
        "type": "grantPower",
        "power": "Overheat",
        "powerType": "tech",
        "countsAgainstKnown": false,
        "freeCasts": 1,
        "recharge": "long",
        "castingAbility": "Intelligence",
        "when": {
          "minLevel": 5
        }
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Tech Dabbler",
        "text": "Intelligence is your techcasting ability for Mending (at-will), Analyze (3rd level, 1/day), and Overheat (5th level, 1/day); no wristpad required."
      },
      {
        "type": "proficiency",
        "kind": "tool",
        "target": "Tinker's implements",
        "rank": 1
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "cadence": "unlimited",
        "name": "Tinker (Tiny Device)",
        "summary": "Use an Object: activate a Tiny Device (AC 5, 1 HP; maintain up to {prof}; 1 hr + 100 cr to build) for a small explosion, repeating loud noise (1 minute), smoke (1 minute), or harmless tremors (1 minute).",
        "durationSpec": {
          "anchor": "timed",
          "value": 1,
          "unit": "minute"
        },
        "resolutionKind": "standardAction",
        "targetScope": "none",
        "standardActionId": "useObject",
        "modifiesActions": [
          "Use an Object"
        ]
      },
      {
        "type": "combatTrait",
        "kind": "undersized",
        "note": "Cannot use heavy shields or non-light two-handed martial weapons; versatile martial weapons require two hands (Undersized)."
      }
    ],
    "source": "Expanded Content",
    "language": "Ugnaught",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Crafters",
        "kind": "allTools",
        "count": 1,
        "label": "Crafters — 1 tool"
      }
    ]
  },
  {
    "name": "Ugor",
    "size": "Medium",
    "speed": 25,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Amorphous Form",
        "description": "You can squeeze through a space as narrow as 1 inch wide, provided you are wearing and carrying nothing. You also have advantage on ability checks you make to initiate or escape a grapple."
      },
      {
        "name": "Darkvision",
        "description": "You have a keen eyesight, especially in the dark. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Galactic Scavengers",
        "description": "You have proficiency in mechanic's kits or scavenging kits (your choice)."
      },
      {
        "name": "Natural Resilience",
        "description": "You have resistance to poison damage, and you have advantage on saving throws against poison."
      },
      {
        "name": "Shape Self",
        "description": "If you are not incapacitated, you can reshape your body to give yourself a head, one or two arms, one or two legs, and makeshift hands and feet, or you can revert to a limbless blob (no action required). As a bonus action, you can extrude a pseudopod that is up to 6 inches wide and 10 feet long or reabsorb it into your body. You can use this pseudopod to manipulate an object, open an unlocked door or container, stow or retrieve an item from an open container, or pour out the contents of a container. The pseudopod can't attack, activate enhanced items, or carry more than 10 pounds."
      },
      {
        "name": "Languages",
        "description": "You can speak, read and write in Galactic Basic and Ugor. Additionally, Your vocal range allows you to speak languages other species might have difficulty with."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "resistances": [
      "poison"
    ],
    "languagesText": "Galactic Basic and Ugor",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Athletics",
          "Acrobatics"
        ],
        "mode": "advantage",
        "condition": "initiating or escaping a grapple (Amorphous Form)",
        "modifiesActions": [
          "Grapple & Shove"
        ]
      },
      {
        "type": "biologyRule",
        "kind": "other",
        "note": "Squeeze through spaces as narrow as 1 inch wide while wearing and carrying nothing (Amorphous Form)."
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "poison"
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage",
        "condition": "against poison (Natural Resilience)"
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "cadence": "unlimited",
        "name": "Shape Self (Pseudopod)",
        "summary": "Extrude or reabsorb a 10-ft pseudopod to manipulate objects (max 10 lb; cannot attack or activate enhanced items); no-action body reshape while not incapacitated.",
        "when": {
          "notConditions": [
            "Incapacitated"
          ]
        },
        "resolutionKind": "utility",
        "targetScope": "none",
        "durationSpec": {
          "anchor": "instant"
        }
      }
    ],
    "source": "Expanded Content",
    "language": "Ugor",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Galactic Scavengers",
        "kind": "explicitTools",
        "options": [
          "Mechanic's kit",
          "Scavenging kit"
        ],
        "count": 1,
        "label": "Galactic Scavengers — Mechanic's kit or Scavenging kit"
      }
    ]
  },
  {
    "name": "Umbaran",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom",
            "Charisma"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Superior Darkvision",
        "description": "You've lived most of your life without direct sunlight. You can see in dim light within 120 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Umbaran Specilization",
        "description": "You have proficiency in one of the following skills: Insight, Technology, Deception, or Perception."
      },
      {
        "name": "Tech Dabbler",
        "description": "You know the *ward* at-will tech power. When you reach 3rd level, you learn and can cast the *analyze* tech power once per day. When you reach 5th level, you can also cast the *infiltrate* tech power once per day. Intelligence is your techcasting ability for these powers. You do not require use of a wristpad for these powers."
      },
      {
        "name": "Shadow People",
        "description": "You can attempt to hide even when you are only lightly obscured by dim light."
      },
      {
        "name": "Sunlight Sensitivity",
        "description": "You have disadvantage on attack rolls and on Wisdom (Perception) checks that rely on sight when you, the target of your attack, or whatever you are trying to perceive is in direct sunlight."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Umbaran. Umbaran is characterized by its blending of technical jargon with informal language. It is rarely spoken off Umbara."
      }
    ],
    "senses": [
      "Darkvision 120 ft"
    ],
    "languagesText": "Galactic Basic and Umbaran",
    "effects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 120
      },
      {
        "type": "grantPower",
        "power": "Ward",
        "powerType": "tech",
        "countsAgainstKnown": false,
        "atWill": true,
        "castingAbility": "Intelligence"
      },
      {
        "type": "grantPower",
        "power": "Analyze",
        "powerType": "tech",
        "countsAgainstKnown": false,
        "freeCasts": 1,
        "recharge": "long",
        "castingAbility": "Intelligence",
        "when": {
          "minLevel": 3
        }
      },
      {
        "type": "grantPower",
        "power": "Infiltrate",
        "powerType": "tech",
        "countsAgainstKnown": false,
        "freeCasts": 1,
        "recharge": "long",
        "castingAbility": "Intelligence",
        "when": {
          "minLevel": 5
        }
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Tech Dabbler",
        "text": "Intelligence is your techcasting ability for Ward (at-will), Analyze (3rd level, 1/day), and Infiltrate (5th level, 1/day); no wristpad required."
      },
      {
        "type": "contextualNote",
        "surface": "skills",
        "skills": [
          "Stealth"
        ],
        "title": "Shadow People",
        "text": "Attempt to hide even when only lightly obscured by dim light.",
        "modifiesActions": [
          "Hide"
        ]
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "disadvantage",
        "condition": "relying on sight in direct sunlight (Sunlight Sensitivity)"
      },
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Sunlight Sensitivity",
        "text": "Disadvantage on attack rolls when you or your target is in direct sunlight."
      },
      {
        "type": "biologyRule",
        "kind": "sunlightSensitivity",
        "note": "Disadvantage on attack rolls and sight-based Perception checks in direct sunlight (Sunlight Sensitivity)."
      }
    ],
    "source": "Expanded Content",
    "language": "Umbaran",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Umbaran Specilization",
        "kind": "explicitSkills",
        "options": [
          "Insight",
          "Technology",
          "Deception",
          "Perception"
        ],
        "count": 1,
        "label": "Umbaran Specilization — 1 of Insight, Technology, Deception, or Perception"
      }
    ]
  },
  {
    "name": "Verpine",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Crafters",
        "description": "You have proficiency in one tool of your choice."
      },
      {
        "name": "Hardened Carapace",
        "description": "While you are unarmored or wearing light armor, your AC is 13 + your Dexterity modifier."
      },
      {
        "name": "Tympanic Antennae",
        "description": "You have tremorsense out to 30 feet. You can detect and pinpoint the origin of vibrations within that radius, provided that monster and the source of the vibrations are in contact with the same ground or substance. Tremorsense can't be used to detect flying or incorporeal creatures"
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Verpine. You can understand spoken and written Galactic Basic, but your vocal cords do not allow you to speak it. You can communicate with other Verpine at distances of up to a mile using your antennae."
      }
    ],
    "naturalArmor": {
      "base": 13,
      "addDex": true,
      "allowLightArmor": true
    },
    "senses": [
      "Tremorsense 30 ft"
    ],
    "languagesText": "Verpine; understands Galactic Basic",
    "effects": [
      {
        "type": "acFormula",
        "label": "Hardened Carapace (13 + DEX)",
        "base": 13,
        "abilities": [
          "Dexterity"
        ],
        "requiresUnarmored": true,
        "allowLightArmor": true
      },
      {
        "type": "sense",
        "kind": "tremorsense",
        "range": 30
      }
    ],
    "source": "Expanded Content",
    "language": "Verpine",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Crafters",
        "kind": "allTools",
        "count": 1,
        "label": "Crafters — Tool proficiency"
      }
    ]
  },
  {
    "name": "Voss",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Darkvision",
        "description": "You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of grey."
      },
      {
        "name": "Precognition",
        "description": "You see brief visions of the future, that allow you to turn failures into successes. When you roll a 1 on an attack roll, ability check, or saving throw, you can reroll the die and must use the new roll."
      },
      {
        "name": "Mystic Healing",
        "description": "You have proficiency in Medicine."
      },
      {
        "name": "Voss Weapon Training",
        "description": "You have proficiency with the blaster rifle and techblade."
      },
      {
        "name": "Inscrutable",
        "description": "Your calm demeanor and control make you hard to read. Wisdom (Insight) checks made against you have disadvantage, and you have advantage on any saving throw against an effect that would read your thoughts."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Voss. The Voss language is characterized by it's mystic-sounding word pairings."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "skills": [
      "Medicine"
    ],
    "weaponProficiencies": [
      "blaster rifle",
      "techblade"
    ],
    "languagesText": "Galactic Basic and Voss",
    "effects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "rerollRule",
        "scope": "d20",
        "trigger": "nat1",
        "condition": "attack roll, ability check, or saving throw",
        "pillLabel": "Reroll nat 1",
        "rerollKind": "dieThreshold",
        "rerollThreshold": 1,
        "rerollLimit": 1,
        "mustUseNew": true,
        "cadence": "unlimited",
        "traitName": "Precognition"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Medicine",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "Blaster Rifle",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "Techblade",
        "rank": 1
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage",
        "condition": "against effects that would read your thoughts (Inscrutable)",
        "pillLabel": "Adv vs thought-reading"
      },
      {
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Inscrutable",
        "text": "Wisdom (Insight) checks made against you have disadvantage.",
        "pillLabel": "Disadv on Insight vs you"
      }
    ],
    "source": "Expanded Content",
    "language": "Voss",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Vurk",
    "size": "Medium",
    "speed": 35,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Amphibious",
        "description": "You can breathe air and water."
      },
      {
        "name": "Athletic",
        "description": "You have proficiency in the Athletics skill."
      },
      {
        "name": "Darkvision",
        "description": "Accustomed to life underwater, you have superior vision in low light conditions. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Head Crest",
        "description": "Your head crest is a natural weapon, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d6 kinetic damage."
      },
      {
        "name": "Swim",
        "description": "You have a swimming speed of 30 feet."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Semblan. Semblan has a very melodic feel and often evokes images of waterfalls to those who don't understand its meanings."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "unarmed": {
      "die": 6
    },
    "skills": [
      "Athletics"
    ],
    "languagesText": "Galactic Basic and Semblan",
    "effects": [
      {
        "type": "biologyRule",
        "kind": "amphibious",
        "note": "Breathe air and water"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Athletics",
        "rank": 1
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Head Crest",
          "die": "1d6",
          "damageType": "kinetic"
        }
      },
      {
        "type": "speed",
        "mode": "swim",
        "base": 30
      }
    ],
    "source": "Expanded Content",
    "language": "Semblan",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Weequay",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom",
            "Charisma"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Keen Smell",
        "description": "You have advantage on Wisdom (Perception) checks that rely on smell."
      },
      {
        "name": "Savage Attacks",
        "description": "When you score a critical hit with a melee weapon attack, you can roll one of the weapon’s damage dice one additional time and add it to the extra damage of the critical hit."
      },
      {
        "name": "Tanned",
        "description": "You have tough, leathery skin. While you are unarmored or wearing light armor, your AC is 13 + your Dexterity modifier. Additionally, You have advantage on Constitution saving throws made to avoid exhaustion due to extreme heat."
      },
      {
        "name": "Weapon Training",
        "description": "You have proficiency in two vibroweapons or blasters of your choice."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Sriluurian. You can communicate with other Weequay within 30 feet without speaking through use of pheromones. Force attuned individuals can detect the communication but can’t understand it."
      }
    ],
    "naturalArmor": {
      "base": 13,
      "addDex": true,
      "allowLightArmor": true
    },
    "languagesText": "Galactic Basic and Sriluurian",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "relying on smell (Keen Smell)"
      },
      {
        "type": "critMod",
        "scope": "melee",
        "brutalDice": 1,
        "note": "Savage Attacks: roll 1 additional weapon damage die on a melee critical hit"
      },
      {
        "type": "acFormula",
        "label": "Tanned (13 + DEX)",
        "base": 13,
        "abilities": [
          "Dexterity"
        ],
        "requiresUnarmored": true,
        "allowLightArmor": true
      },
      {
        "type": "saveMod",
        "abilities": [
          "Constitution"
        ],
        "mode": "advantage",
        "condition": "to avoid exhaustion due to extreme heat (Tanned)"
      }
    ],
    "source": "Player's Handbook",
    "language": "Sriluurian",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Weapon Training",
        "kind": "blastersOrVibro",
        "count": 2,
        "label": "Weapon Training — 2 blasters or vibroweapons"
      }
    ]
  },
  {
    "name": "Wookiee",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Claws",
        "description": "Your claws are natural weapons, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d4 kinetic damage."
      },
      {
        "name": "Darkvision",
        "description": "Your vision can easily cut through darkness. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can’t discern color in darkness, only shades of gray."
      },
      {
        "name": "Hide",
        "description": "You have a thick hide. While you are unarmored or wearing light armor, your AC is 13 + your Dexterity modifier. Additionally, you have advantage on Constitution saving throws made to avoid exhaustion due to extreme cold."
      },
      {
        "name": "Menacing",
        "description": "You have proficiency in the Intimidation skill."
      },
      {
        "name": "Powerful Build",
        "description": "Your carrying capacity and the weight you can push, drag, or lift doubles. If it would already double, it instead triples."
      },
      {
        "name": "Treeclimber",
        "description": "You have a climbing speed of 30 feet. You have advantage on Strength saving throws and Strength (Athletics) checks that involve climbing."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Shyriiwook. You can understand spoken and written Galactic Basic, but your vocal cords do not allow you to speak it."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "naturalArmor": {
      "base": 13,
      "addDex": true,
      "allowLightArmor": true
    },
    "unarmed": {
      "die": 4
    },
    "skills": [
      "Intimidation"
    ],
    "languagesText": "Shyriiwook; understands Galactic Basic",
    "effects": [
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Claws",
          "die": "1d4",
          "damageType": "kinetic"
        }
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "acFormula",
        "label": "Hide (13 + DEX)",
        "base": 13,
        "abilities": [
          "Dexterity"
        ],
        "requiresUnarmored": true,
        "allowLightArmor": true
      },
      {
        "type": "saveMod",
        "abilities": [
          "Constitution"
        ],
        "mode": "advantage",
        "condition": "avoiding exhaustion due to extreme cold (Hide)"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Intimidation",
        "rank": 1
      },
      {
        "type": "sizeMod",
        "carryMultiplier": 2,
        "note": "Powerful Build: doubles carrying capacity (triples if already doubled)"
      },
      {
        "type": "speed",
        "mode": "climb",
        "base": 30
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Athletics"
        ],
        "mode": "advantage",
        "condition": "involving climbing (Treeclimber)"
      },
      {
        "type": "saveMod",
        "abilities": [
          "Strength"
        ],
        "mode": "advantage",
        "condition": "involving climbing (Treeclimber)"
      }
    ],
    "source": "Player's Handbook",
    "language": "Shyriiwook",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Xexto",
    "size": "Small",
    "speed": 25,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Wisdom"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Dexterous",
        "description": "You have proficiency in one of the following skills: Acrobatics, Piloting, or Sleight of Hand."
      },
      {
        "name": "Fearless",
        "description": "You have advantage on saving throws against being frightened."
      },
      {
        "name": "Four-Armed",
        "description": "Xexto have four arms which they can use independently of one another. You can only gain the benefit of items held by two of your arms at any given time, and once per round you can switch which arms you are benefiting from (no action required)."
      },
      {
        "name": "Jungle Dweller",
        "description": "Growing up in the rainforests of Troiken has left an impact. You don't treat jungle terrain as difficult terrain."
      },
      {
        "name": "Racer's Reflexes",
        "description": "Whenever you make a Dexterity ability check, attack roll, or saving throw, you can choose to add 1d4 to the result. You cannot do so again until you complete a short or long rest."
      },
      {
        "name": "Split Mind",
        "description": "When you make a Wisdom saving throw, you can use your reaction to gain advantage on the roll. Once you've done so, you must complete a short or long rest before you can do so again."
      },
      {
        "name": "Treeclimber",
        "description": "You have a climbing speed equal to your walking speed. You have advantage on Strength ability checks and saving throws that involve climbing."
      },
      {
        "name": "Undersized",
        "description": "Your small stature makes it hard for you to wield bigger weapons. You can't use heavy shields. Additionally, you can't use martial weapons with the two-handed property unless it also has the light property, and if a martial weapon has the versatile property, you can only wield it in two hands."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Xextese. Xextese is a blubbering sort of language, with many metaphors for natural phenomenon found in its vocabulary."
      }
    ],
    "languagesText": "Galactic Basic and Xextese",
    "effects": [
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage",
        "condition": "against being frightened (Fearless)"
      },
      {
        "type": "combatTrait",
        "kind": "fourArmed",
        "cadence": "oncePerRound",
        "note": "Four arms (benefit from 2 at a time; once per round free switch)."
      },
      {
        "type": "speed",
        "mode": "walk",
        "ignoreDifficultTerrain": "jungle",
        "note": "Do not treat jungle terrain as difficult terrain (Jungle Dweller)."
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Racer's Reflexes",
        "summary": "Add 1d4 to a Dexterity ability check, attack roll, or saving throw.",
        "resourceId": "xexto_racers_reflexes",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "utility",
        "targetScope": "self",
        "triggerEvent": [
          "onAttack",
          "onSave"
        ]
      },
      {
        "type": "resourcePool",
        "id": "xexto_racers_reflexes",
        "name": "Racer's Reflexes",
        "max": 1,
        "die": "d4",
        "recharge": "short"
      },
      {
        "type": "actionGrant",
        "zone": "reaction",
        "reactionKind": "standard",
        "name": "Split Mind",
        "summary": "Reaction: gain advantage on a Wisdom saving throw.",
        "resourceId": "xexto_split_mind",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "utility",
        "targetScope": "self",
        "triggerEvent": "onSave",
        "reactionPhase": "preDamage",
        "reactionModifierKind": "saveModifier"
      },
      {
        "type": "resourcePool",
        "id": "xexto_split_mind",
        "name": "Split Mind",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "speed",
        "mode": "climb",
        "base": "walk"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Athletics"
        ],
        "mode": "advantage",
        "condition": "involving climbing (Treeclimber)"
      },
      {
        "type": "saveMod",
        "abilities": [
          "Strength"
        ],
        "mode": "advantage",
        "condition": "involving climbing (Treeclimber)"
      },
      {
        "type": "combatTrait",
        "kind": "undersized",
        "note": "Cannot use heavy shields or non-light two-handed martial weapons; versatile martial weapons require two hands (Undersized)."
      }
    ],
    "source": "Expanded Content",
    "language": "Xextese",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Dexterous",
        "kind": "explicitSkills",
        "options": [
          "Acrobatics",
          "Piloting",
          "Sleight of Hand"
        ],
        "count": 1,
        "label": "Dexterous — Acrobatics, Piloting, or Sleight of Hand"
      }
    ]
  },
  {
    "name": "Yevetha",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Strength"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Aggressive",
        "description": "As a bonus action, you can move up to your speed toward an enemy of your choice that you can see or hear. You must end this move closer to the enemy than you started."
      },
      {
        "name": "Arm Blades",
        "description": "Your retractable dewclaws are natural weapons, which you can use to make unarmed strikes. Additionally, your unarmed strikes deal 1d6 kinetic damage."
      },
      {
        "name": "Toughness",
        "description": "Your hit point maximum increases by 1, and it increases by 1 every time you gain a level."
      },
      {
        "name": "Mechanical Memory",
        "description": "Whenever you make an Intelligence (Technology) check related to memorizing or duplicating mechanical readouts, you are considered to have expertise in the Technology skill."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Yevethan. Yevetha are able to speak other languages, but their isolationist nature makes them tend to reject the languages of other species. Only rarely would a Yevethan speak Galactic Basic, as this would often decrease their social standing."
      }
    ],
    "unarmed": {
      "die": 6
    },
    "hpPerLevel": 1,
    "languagesText": "Galactic Basic and Yevethan",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "cadence": "unlimited",
        "name": "Aggressive",
        "summary": "Bonus action: move up to your speed toward an enemy you can see or hear (must end closer than you started).",
        "resolutionKind": "delegated",
        "targetScope": "self",
        "delegateTo": "move",
        "durationSpec": {
          "anchor": "instant"
        }
      },
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Arm Blades",
          "die": "1d6",
          "damageType": "kinetic"
        }
      },
      {
        "type": "hpMod",
        "perLevel": 1
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Technology"
        ],
        "mode": "expertise",
        "condition": "memorizing or duplicating mechanical readouts (Mechanical Memory)"
      }
    ],
    "source": "Expanded Content",
    "language": "Yevethan",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Zabrak",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Strength",
            "Dexterity"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Coercive",
        "description": "You have proficiency with Persuasion or Intimidation (your choice)."
      },
      {
        "name": "Crafters",
        "description": "You have proficiency with one set of artisan’s implements of your choice."
      },
      {
        "name": "Second Heart",
        "description": "When you are reduced to 0 hit points but not killed outright, you can drop to 1 hit point instead. You can’t use this feature again until you finish a long rest."
      },
      {
        "name": "Toughness",
        "description": "Your hit point maximum increases by 1, and it increases by 1 every time you gain a level."
      },
      {
        "name": "Unarmed Combatant",
        "description": "Your unarmed strikes deal 1d4 kinetic damage and have the finesse property."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Zabraki."
      }
    ],
    "unarmed": {
      "die": 4,
      "finesse": true
    },
    "hpPerLevel": 1,
    "languagesText": "Galactic Basic and Zabraki",
    "effects": [
      {
        "type": "resourcePool",
        "id": "zabrak_second_heart",
        "name": "Second Heart",
        "max": 1,
        "recharge": "long"
      },
      {
        "type": "zeroHpStopper",
        "name": "Second Heart",
        "mode": "auto",
        "resourceId": "zabrak_second_heart",
        "note": "When reduced to 0 HP (not killed outright), drop to 1 HP instead (1/long rest)."
      },
      {
        "type": "hpMod",
        "perLevel": 1
      },
      {
        "type": "weaponRule",
        "kind": "unarmedDie",
        "params": {
          "die": "1d4",
          "damageType": "kinetic",
          "finesse": true
        }
      }
    ],
    "source": "Player's Handbook",
    "language": "Zabraki",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Coercive",
        "kind": "explicitSkills",
        "options": [
          "Persuasion",
          "Intimidation"
        ],
        "count": 1,
        "label": "Coercive — Persuasion or Intimidation"
      },
      {
        "traitName": "Crafters",
        "kind": "artisanImplements",
        "count": 1,
        "label": "Crafters — 1 artisan's implements"
      }
    ]
  },
  {
    "name": "Zeltron",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Constitution"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Charismatic",
        "description": "You have proficiency with Deception or Persuasion (your choice)."
      },
      {
        "name": "Enthralling Pheromones",
        "description": "You can use your pheromones to influence individuals of both sexes. Whenever you roll a 1 on a Charisma (Persuasion) check, you can reroll the die and must use the new roll. Additionally, once per short or long rest, you can treat a d20 roll of 9 or lower on a Charisma check as a 10. This feature has no effect on droids or constructs."
      },
      {
        "name": "Natural Empathy",
        "description": "Zeltron's limited telepathy allow them to sense mood shifts in those around them. You have advantage on Wisdom (Insight) checks to determine emotions against humanoids and beasts within 10 feet of you."
      },
      {
        "name": "Two Livered",
        "description": "Zeltron have two livers, which makes them adept at filtering toxins. You have advantage on saving throws against poison, and you have resistance against poison damage (explained in chapter 9)."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and one language of your choice."
      }
    ],
    "languagesText": "Galactic Basic and one language of your choice",
    "resistances": [
      "poison"
    ],
    "effects": [
      {
        "type": "rerollRule",
        "scope": "skill",
        "trigger": "nat1",
        "condition": "Persuasion checks (no effect on droids or constructs)",
        "skills": [
          "Persuasion"
        ],
        "rerollKind": "checkReroll",
        "rerollThreshold": 1,
        "rerollLimit": 1,
        "mustUseNew": true,
        "cadence": "unlimited",
        "traitName": "Enthralling Pheromones"
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Enthralling Pheromones",
        "summary": "Treat a d20 roll of 9 or lower on a Charisma check as a 10 (no effect on droids or constructs).",
        "resourceId": "zeltron_pheromones",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "resolutionKind": "utility",
        "targetScope": "self"
      },
      {
        "type": "resourcePool",
        "id": "zeltron_pheromones",
        "name": "Enthralling Pheromones",
        "max": 1,
        "recharge": "short"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Insight"
        ],
        "mode": "advantage",
        "condition": "determining emotions of humanoids and beasts within 10 ft (Natural Empathy)"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "poison"
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage",
        "condition": "against poison (Two Livered)"
      }
    ],
    "source": "Expanded Content",
    "language": "Galactic Basic",
    "halfHumanTableEntries": {},
    "choiceSpecs": [
      {
        "traitName": "Charismatic",
        "kind": "explicitSkills",
        "options": [
          "Deception",
          "Persuasion"
        ],
        "count": 1,
        "label": "Charismatic — Deception or Persuasion"
      },
      {
        "traitName": "Languages",
        "kind": "languages",
        "count": 1,
        "label": "Languages — 1 extra language"
      }
    ]
  },
  {
    "name": "Zilkin",
    "size": "Tiny",
    "speed": 20,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Dexterity"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Any two"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Amphibious",
        "description": "You can breathe air and water."
      },
      {
        "name": "Darkvision",
        "description": "Accustomed to life underwater, you have superior vision in low light conditions. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Pintsized",
        "description": "Your tiny stature makes it hard for you to wield bigger weapons. You can't use medium or heavy shields. Additionally, you can't wield weapons with the two-handed or versatile property, and you can only wield one-handed weapons in two hands unless they have the light property."
      },
      {
        "name": "Puny",
        "description": "Zilkin are too small to pack much of a punch. You have disadvantage on Strength saving throws, and when determining your bonus to attack and damage rolls for weapon attacks using Strength, you can't add more than +3."
      },
      {
        "name": "Quick Learner",
        "description": "When using downtime for learning a new language or training with a set of tools, it takes half the amount of time and credits necessary to complete."
      },
      {
        "name": "Small and Nimble",
        "description": "You are too small and fast to effectively target. You have a +1 bonus to AC, and you have advantage on Dexterity saving throws."
      },
      {
        "name": "Strong-Legged",
        "description": "When you make a long jump, you can cover a number of feet up to twice your Strength score. When you make a high jump, you can leap a number of feet up into the air equal to 3 + twice your Strength modifier."
      },
      {
        "name": "Swim",
        "description": "You have a swimming speed of 20 feet."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Zilkin. Zilkin is characterized by loud, croaking noises from the throat, supported by air stored in the chin."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "languagesText": "Galactic Basic and Zilkin",
    "effects": [
      {
        "type": "biologyRule",
        "kind": "amphibious",
        "note": "Breathe air and water."
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "combatTrait",
        "kind": "pintsized",
        "note": "Cannot use medium or heavy shields, or two-handed/versatile weapons; non-light one-handed weapons require two hands (Pintsized)."
      },
      {
        "type": "saveMod",
        "abilities": [
          "Strength"
        ],
        "mode": "disadvantage"
      },
      {
        "type": "combatTrait",
        "kind": "puny",
        "note": "Maximum +3 Strength bonus to weapon attack and damage rolls (Puny)."
      },
      {
        "type": "contextualNote",
        "surface": "rests",
        "title": "Quick Learner",
        "text": "Downtime training for a new language or set of tools takes half the normal time and credits."
      },
      {
        "type": "acBonus",
        "value": 1,
        "label": "Small and Nimble"
      },
      {
        "type": "saveMod",
        "abilities": [
          "Dexterity"
        ],
        "mode": "advantage"
      },
      {
        "type": "speed",
        "mode": "walk",
        "jumpMultiplier": 2,
        "note": "Long jump up to {strScore2x} ft; high jump {highJump2x} ft (Strong-Legged)."
      },
      {
        "type": "speed",
        "mode": "swim",
        "base": 20
      }
    ],
    "source": "Expanded Content",
    "language": "Zilkin",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  },
  {
    "name": "Zygerrian",
    "size": "Medium",
    "speed": 30,
    "abilitiesIncreased": [
      [
        {
          "abilities": [
            "Charisma"
          ],
          "amount": 2
        },
        {
          "abilities": [
            "Intelligence"
          ],
          "amount": 1
        }
      ]
    ],
    "traits": [
      {
        "name": "Acrobatic",
        "description": "You have proficiency in Acrobatics."
      },
      {
        "name": "Claws",
        "description": "Your unarmed strikes deal 1d4 kinetic damage and have the finesse property."
      },
      {
        "name": "Darkvision",
        "description": "You have a cat's keen senses, especially in the dark. You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can't discern color in darkness, only shades of gray."
      },
      {
        "name": "Notorious Slavers",
        "description": "Whenever you make an ability check related to the buying, selling, or controlling of slaves, you are considered proficient in the check. If you would already be proficient, you instead have expertise."
      },
      {
        "name": "Reputation for Cruelty",
        "description": "You are proficient in Intimidation, as well as the saberwhip and vibrowhip."
      },
      {
        "name": "Languages",
        "description": "You can speak, read, and write Galactic Basic and Zygerrian. Zygerrian is characterized by its subtle growls and purrs."
      }
    ],
    "senses": [
      "Darkvision 60 ft"
    ],
    "unarmed": {
      "die": 4,
      "finesse": true
    },
    "skills": [
      "Acrobatics",
      "Intimidation"
    ],
    "languagesText": "Galactic Basic and Zygerrian",
    "effects": [
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Acrobatics",
        "rank": 1
      },
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Claws",
          "die": "1d4",
          "damageType": "kinetic",
          "finesse": true
        }
      },
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      },
      {
        "type": "conditionalCheckMod",
        "skills": "all",
        "mode": "expertise",
        "condition": "buying, selling, or controlling slaves — proficient, or expertise if already proficient (Notorious Slavers)"
      },
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "Intimidation",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "Saberwhip",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "Vibrowhip",
        "rank": 1
      }
    ],
    "source": "Expanded Content",
    "language": "Zygerrian",
    "halfHumanTableEntries": {},
    "choiceSpecs": []
  }
];
