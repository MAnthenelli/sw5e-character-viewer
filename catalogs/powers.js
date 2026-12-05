// Generated from sw5e_source/power.json (hand-verified mechanics only)
const SW5E_POWERS = [
  {
    "name": "Affect Mind",
    "type": "Force",
    "level": 0,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control",
      "Utility"
    ],
    "description": "Choose a target within range that isn't hostile toward you. The target must make a Wisdom saving throw. On a failed save, you have advantage on all Charisma checks directed at that target. \n\nOn a successful save, the creature does not realize that you tried to use the Force to influence its mood, but it becomes immune to this power for one day. This power has no effect on droids or constructs.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "conditionalCheckMod",
        "ability": "Charisma",
        "skills": [
          "Deception",
          "Intimidation",
          "Performance",
          "Persuasion"
        ],
        "mode": "advantage",
        "condition": "directed at the non-hostile target of Affect Mind (excludes droids/constructs)"
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Wisdom"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Battle Insight",
    "type": "Force",
    "level": 0,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "up to 1 round",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You center your focus on a target within range. Through the Force, you gain a brief insight into the target's defenses. On your next turn, you gain advantage on your first attack roll against the target, provided that this power hasn't ended.\n\nThis power benefits additional attacks at higher levels: two attacks at 5th level, three attacks at 11th level, and four attacks at 17th level.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Battle Insight",
        "text": "Advantage on your first attack roll against the target on your next turn (2 attacks at 5th level, 3 at 11th, 4 at 17th)."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Break",
    "type": "Force",
    "level": 0,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Utility"
    ],
    "description": "You inflict 10 force damage to an object you can see within range that is not being worn or carried, generating an explosion of sound that can be heard up to 100 feet away. Even if the object is not destroyed, small shards of shrapnel fly at creatures within 5 feet of it. Each creature must make a Dexterity saving throw. On a failed save, a creature takes 1d4 kinetic damage. \n\nThis power’s kinetic damage increases by 1d4 when you reach 5th level (2d4), 11th level (3d4), and 17th level (4d4), and the power’s force damage also increases by 10 at each of these levels.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 0,
          "damageType": "kinetic",
          "label": "shrapnel within 5 ft of object",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        },
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 0,
          "flat": 10,
          "damageType": "force",
          "label": "to unworn/uncarried object (no save)",
          "scaling": {
            "mode": "cantrip_flat",
            "tiers": [
              [
                5,
                20
              ],
              [
                11,
                30
              ],
              [
                17,
                40
              ]
            ]
          }
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "none"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Burst",
    "type": "Force",
    "level": 0,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (5-foot sphere)",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You cause the earth to burst from beneath your feet. Each creature within range, other than you, must succeed on a Dexterity saving throw or take 1d8 kinetic damage.\n\nThis power's damage increases by 1d8 when you reach 5th level (2d8), 11th level (3d8), and 17th level (4d8).",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "kinetic",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          },
          "label": "5-ft sphere around you (excludes you)"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Defensive Technique",
    "type": "Force",
    "level": 0,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Varies",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Utility"
    ],
    "description": "As part of the action used to cast this power, you must make a melee weapon attack against one creature within your reach, otherwise the power fails. On a hit, the target suffers the attack's normal effects, and you ward yourself from it through the Force.\n\nIf the target forces you to make a saving throw before the start of your next turn, the target takes an additional 1d6 psychic damage, and you can roll 1d4 and add the number rolled to your saving throw. The power then ends.\n\nThe power's damage increases when you reach higher levels. At 5th level, the melee attack deals an extra 1d6 psychic damage to the target, and the psychic damage the target takes for forcing you to make a saving throw increases to 2d6. Both damage rolls increase by 1d6 at 11th level and 17th level.",
    "higherLevel": "",
    "effects": {
      "saveBonus": "+1d4",
      "notes": [
        "If hit target forces a saving throw before start of your next turn: add 1d4 to save and target takes 1d6/2d6/3d6/4d6 psychic (power ends)"
      ]
    },
    "activeEffects": [
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "die",
        "value": "1d4",
        "condition": "when the hit target forces you to make a saving throw before the start of your next turn (Defensive Technique; ends power & deals 1d6–4d6 psychic)"
      },
      {
        "type": "contextualNote",
        "surface": "saves",
        "title": "Defensive Technique",
        "text": "If the hit target forces you to make a saving throw before the start of your next turn, add 1d4 to your save and the target takes 1d6 psychic damage (2d6/3d6/4d6 at L5/11/17); power then ends."
      }
    ],
    "combat": {
      "delivery": "weapon_attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 6,
          "flat": 0,
          "damageType": "psychic",
          "label": "extra on melee hit (L5+)",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                1
              ],
              [
                11,
                2
              ],
              [
                17,
                3
              ]
            ]
          }
        },
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "psychic",
          "label": "if target forces a save (+1d4 to save)",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "attackMode": "melee",
      "attackKind": "weapon"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "startOfOwnNextTurn"
    }
  },
  {
    "name": "Denounce",
    "type": "Force",
    "level": 0,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "A target of your choice within range must make a Charisma saving throw. On a failed save, when the target makes their next attack roll or saving throw they must roll a d4 and subtract the number from it. The power then ends.\n\nThis power's die increases at higher levels: to a d6 at 5th level, a d8 at 11th level, and a d10 at 17th level.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "attackBonus": "-1d4",
      "saveBonus": "-1d4",
      "notes": [
        "Debuff: subtract 1d4 (d6 at 5th, d8 at 11th, d10 at 17th) from next attack roll or saving throw (power then ends)"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "penalty",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 0,
          "label": "subtract from next attack roll or saving throw (power then ends)",
          "scaling": {
            "mode": "cantrip_die",
            "tiers": [
              [
                5,
                6
              ],
              [
                11,
                8
              ],
              [
                17,
                10
              ]
            ]
          }
        }
      ],
      "saveAbility": "Charisma"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Enfeeble",
    "type": "Force",
    "level": 0,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "Dark energy courses from your hand at a creature within range. The target must succeed on a Wisdom saving throw. If it is missing any hit points, it takes 1d12 necrotic damage. Otherwise, it takes 1d8.\n\nThe power's damage increases by one die when you reach 5th, 11th, and 17th level.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "necrotic",
          "label": "if target is at full HP",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        },
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 12,
          "flat": 0,
          "damageType": "necrotic",
          "label": "if target is missing any HP",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "saveAbility": "Wisdom",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Feedback",
    "type": "Force",
    "level": 0,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You unleash a burst of psychic energy at a target within range. If the target can hear you (though it need not understand you), it must succeed on an Intelligence saving throw or take 1d4 psychic damage and have disadvantage on the next attack roll it makes before the end of its next turn.\n\nThis power's damage increases by 1d4 when you reach 5th level (2d4), 11th level (3d4), and 17th level (4d4).",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 0,
          "damageType": "psychic",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          },
          "label": "disadvantage on next attack before end of its next turn"
        }
      ],
      "saveAbility": "Intelligence",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Force Disarm",
    "type": "Force",
    "level": 0,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "You select a weapon or object being worn or carried by a Large or smaller creature within range. The creature must make a Strength or Dexterity saving throw (the creature chooses the ability to use). If the item is being carried, this save is made with advantage. On a failed save, the item is pulled directly to you. If you have a free hand, you catch the weapon. Otherwise, it lands at your feet.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [],
      "saveAbility": "Strength or Dexterity"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Force Imbuement",
    "type": "Force",
    "level": 0,
    "alignment": "Universal",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "Touch",
    "duration": "1 minute",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Utility"
    ],
    "description": "The crystal inside of a simple lightweapon or the material of a simple vibroweapon or an improvised weapon you are holding is imbued with the power of the Force. For the duration, you can use your forcecasting ability instead of Strength for the attack and damage rolls of melee attacks using that weapon, and the weapon's damage die becomes 1d8. The weapon also becomes enhanced, if it isn't already, and you become proficient with it, if you aren't already. The power ends if you cast it again or if you let go of the weapon.",
    "higherLevel": "",
    "effects": {
      "meleeUsesForceMod": true,
      "notes": [
        "Simple lightweapon/vibroweapon/improvised weapon uses forcecasting mod, 1d8 damage, proficient"
      ]
    },
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Force Imbuement",
        "text": "Imbued simple lightweapon, simple vibroweapon, or improvised weapon: use forcecasting ability for melee attack and damage rolls, 1d8 damage die, enhanced, and proficient while held."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "minute"
    }
  },
  {
    "name": "Force Leap",
    "type": "Force",
    "level": 0,
    "alignment": "Universal",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "Self",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Mobility"
    ],
    "description": "Until the end of your next turn, you can use your forcecasting ability score instead of your Strength score when you jump, and always count as having made a running start before jumping.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "Use forcecasting ability instead of Strength for jumping; always count as running start"
      ]
    },
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Force Leap",
        "text": "Use forcecasting ability score instead of Strength for jumping; always count as having a running start."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "endOfOwnNextTurn"
    }
  },
  {
    "name": "Force Push/Pull",
    "type": "Force",
    "level": 0,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Control",
      "Utility"
    ],
    "description": "You gain the minor ability to move or manipulate creatures and objects with the Force. You can exert fine control on objects with your telekinetic grip, such as manipulating a simple tool, opening a door or a container, stowing or retrieving an item from an open container, or pouring the contents from a vial. Alternatively, you can push or pull a creature or object you can see. \n\nYou use the Force to move a Medium or smaller creature or object not being worn or carried within range. The target must make a Strength saving throw. An object automatically fails this saving throw. On a failed save, the creature or object moves a number of feet in a direction of your choice based on its size. A Tiny creature or object can be moved up to 20 feet, a Small creature or object can be moved up to 10 feet, and a Medium creature or object can be moved up to 5 feet. If at the end of this movement the creature or object strikes another creature or object, it must make a Dexterity saving throw. An object automatically fails this saving throw. On a failed save, they both take 1d4 kinetic damage.\n\nThis power improves when you reach higher levels. At 5th level, you can move a Tiny creature or object up to 30 feet, a Small creature or object up to 20 feet, a Medium creature or object up to 10 feet, and the power's damage increases to 2d4 kinetic damage. At 11th level, you can move a Small creature or object up to 30 feet, a Medium creature up to 20 feet, and the power's damage increases to 3d4 kinetic damage. At 17th level, you can move a Medium creature to up 30 feet, and the power's damage increases to 4d4 kinetic damage.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 0,
          "damageType": "kinetic",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          },
          "label": "on collision (Dexterity save; both targets)"
        }
      ],
      "saveAbility": "Strength",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Force Shunt",
    "type": "Force",
    "level": 0,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "You use the Force to thrust a creature you can see to the ground. The target must make a Strength saving throw. On a failed save, a creature takes 1d4 kinetic damage and falls prone. \n\nThis power's damage increases by 1d4 when you reach 5th level (2d4), 11th level (3d4), and 17th level (4d4).",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 0,
          "damageType": "kinetic",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          },
          "label": "and target falls prone"
        }
      ],
      "saveAbility": "Strength",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Force Technique",
    "type": "Force",
    "level": 0,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Varies",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You imbue your weapon with the purifying light of the Force. As part of the action used to cast this power, you must make a melee weapon attack against one creature within your reach, otherwise the power fails. On a hit, the target suffers the attack's normal effects, and it becomes wreathed in a glowing barrier of force energy until the start of your next turn. If the target willingly moves before then, it immediately takes 1d8 force damage, and the power ends.\n\nThis power's damage increases when you reach higher levels. At 5th level, the melee attack deals an extra 1d8 force damage to the target, and the damage the target takes for moving increases to 2d8. Both damage rolls increase by 1d8 at 11th level and 17th level.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "weapon_attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 8,
          "flat": 0,
          "damageType": "force",
          "label": "extra on melee hit (L5+)",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                1
              ],
              [
                11,
                2
              ],
              [
                17,
                3
              ]
            ]
          }
        },
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "force",
          "label": "if target willingly moves",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "attackMode": "melee",
      "attackKind": "weapon"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "startOfOwnNextTurn"
    }
  },
  {
    "name": "Force Whisper",
    "type": "Force",
    "level": 0,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You use the Force to carry a message in your voice to another creature within range. The target (and only the target) hears the message and can reply in a whisper that only you can hear.\n\nYou can cast this power through solid objects if you are familiar with the target and know it is beyond the barrier. An enhanced silence effect, 1 foot of stone, 1 inch of common metal, a thin sheet of lead, or 3 feet of wood blocks the power. The power doesn't have to follow a straight line and can travel freely around corners or through openings.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "round"
    }
  },
  {
    "name": "Give Life",
    "type": "Force",
    "level": 0,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Healing"
    ],
    "description": "Placing your hand on another creature you can transfer your own life force to them. You spend and roll one of your Hit Dice and the creature regains that many hit points. This power has no effect on droids or constructs.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": true,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "healing",
          "diceCount": 0,
          "dieSize": 0,
          "flat": 0,
          "damageType": "healing",
          "label": "Spend & roll 1 Hit Die (excludes droids/constructs)"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Guidance",
    "type": "Force",
    "level": 0,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You touch one willing creature. Once before the power ends, the target can roll a d4 and add the number rolled to one ability check of its choice. The power then ends.\n\nThis power's die increases at higher levels: to a d6 at 5th level, a d8 at 11th level, and a d10 at 17th level.",
    "higherLevel": "",
    "effects": {
      "checkBonus": "+1d4",
      "notes": [
        "Add 1d4 (scales to 1d6/1d8/1d10 at 5th/11th/17th level) to one ability check; power then ends"
      ]
    },
    "activeEffects": [
      {
        "type": "conditionalCheckMod",
        "skills": "all",
        "mode": "die",
        "value": "1d4",
        "condition": "once before Guidance ends (d6/d8/d10 at L5/11/17)"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "bonus",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 0,
          "damageType": "to one ability check",
          "scaling": {
            "mode": "cantrip_die",
            "tiers": [
              [
                1,
                4
              ],
              [
                5,
                6
              ],
              [
                11,
                8
              ],
              [
                17,
                10
              ]
            ]
          }
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Lightning Charge",
    "type": "Force",
    "level": 0,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Varies",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You imbue your weapon with debilitating force lightning. As part of the action used to cast this power, you must make a melee weapon attack against one creature within your reach, otherwise the power fails. On a hit, the target suffers the attack's normal effects, and the lightning leaps from the target to a different creature of your choice that you can see within 5 feet of it. The second creature takes lightning damage equal to your forcecasting ability modifier.\n\nThis power's damage increases when you reach higher levels. At 5th level, the melee attack deals an extra 1d8 lightning damage to the target, and the lightning damage to the second creature increases to 1d8 + your forcecasting ability modifier. Both damage rolls increase by 1d8 at 11th level and 17th level.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "weapon_attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 8,
          "flat": 0,
          "damageType": "lightning",
          "label": "extra on melee hit (L5+)",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                1
              ],
              [
                11,
                2
              ],
              [
                17,
                3
              ]
            ]
          }
        },
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 8,
          "flat": 0,
          "damageType": "lightning",
          "addCastingMod": true,
          "label": "leap to 2nd creature within 5 ft",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                1
              ],
              [
                11,
                2
              ],
              [
                17,
                3
              ]
            ]
          }
        }
      ],
      "attackMode": "melee",
      "attackKind": "weapon"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Mind Trick",
    "type": "Force",
    "level": 0,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control",
      "Utility"
    ],
    "description": "Choose a target within range that isn't hostile toward you. The target must make a Wisdom saving throw. On a failed save, the target has disadvantage on Wisdom (Perception) and Intelligence (Investigation) checks. \n\nOn a successful save, the creature realizes that you tried to use the Force to influence its awareness and becomes hostile toward you. A creature prone to violence might attack you. Another creature might seek retribution in other ways (at the GM's discretion), depending on the nature of your interaction with it. This power has no effect on droids or constructs.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "notes": [
        "Debuff (excludes droids/constructs): disadvantage on Wisdom (Perception) and Intelligence (Investigation) checks (target becomes hostile on success)"
      ]
    },
    "activeEffects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception",
          "Investigation"
        ],
        "mode": "disadvantage",
        "condition": "affected by Mind Trick (excludes droids/constructs)"
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Wisdom"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Necrotic Charge",
    "type": "Force",
    "level": 0,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Varies",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "As part of the action used to cast this power, you must make a melee weapon attack against one creature within your reach, otherwise the power fails. On a hit, the target suffers the attack's normal effects, and you can choose to deal up to 1d8 of necrotic damage, which you suffer as well. This damage can't be reduced or negated in any way. \n\nThis power's damage increases when you reach higher levels. At 5th level, the melee attack deals an extra 1d8 necrotic damage to the target, and you can increase the secondary damage to 2d8. Both damage rolls increase by 1d8 at 11th level and 17th level.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "weapon_attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 8,
          "flat": 0,
          "damageType": "necrotic",
          "label": "extra on melee hit (L5+)",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                1
              ],
              [
                11,
                2
              ],
              [
                17,
                3
              ]
            ]
          }
        },
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "necrotic",
          "label": "optional self + target (unreducible)",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "attackMode": "melee",
      "attackKind": "weapon"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "round"
    }
  },
  {
    "name": "Necrotic Touch",
    "type": "Force",
    "level": 0,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Healing"
    ],
    "description": "You attempt to drain the essence from a creature. Make a melee force attack against the target. If the attack hits, the creature takes 1d6 necrotic damage, and you gain temporary hit points equal to the damage dealt until the end of your next turn.\n\nThis power's damage increases by 1d6 when you reach 5th level (2d6), 11th level (3d6), and 17th level (4d6).",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "hpMod",
        "tempHPFormula": "Equal to necrotic damage dealt (until end of your next turn)"
      }
    ],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "necrotic",
          "label": "gain temp HP equal to damage dealt until end of next turn",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "attackMode": "melee",
      "attackKind": "force"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "endOfOwnNextTurn"
    }
  },
  {
    "name": "Phaseshift",
    "type": "Force",
    "level": 0,
    "alignment": "Universal",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "Self",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Mobility"
    ],
    "description": "Too quickly for untrained eyes to perceive, you shift in position. You can move up to 5 feet, and this movement does not provoke opportunity attacks.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": []
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Psychic Charge",
    "type": "Force",
    "level": 0,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Varies",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "As part of the action used to cast this power, you must make a melee weapon attack against one creature within your reach, otherwise the power fails. On a hit, the target suffers the attack's normal effects, and its mouth is covered by a violet veil until the start of your next turn. If the target willingly speaks before then, it immediately takes 1d8 psychic damage, and the power ends.\n\nThis power's damage increases when you reach higher levels. At 5th level, the melee attack deals an extra 1d8 psychic damage to the target, and the damage the target takes for speaking increases to 2d8. Both damage rolls increase by 1d8 at 11th level and 17th level.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "weapon_attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 8,
          "flat": 0,
          "damageType": "psychic",
          "label": "extra on melee hit (L5+)",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                1
              ],
              [
                11,
                2
              ],
              [
                17,
                3
              ]
            ]
          }
        },
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "psychic",
          "label": "if target willingly speaks",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "attackMode": "melee",
      "attackKind": "weapon"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "startOfOwnNextTurn"
    }
  },
  {
    "name": "Pyrokinesis",
    "type": "Force",
    "level": 0,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "By stimulating air molecules, you create a zone of Force-enhanced fire on ground that you can see within range. Until the power ends, the enhanced fire fills a 5-foot cube. Any creature in the fire's space when you cast the power must succeed on a Dexterity saving throw or take 1d8 energy damage. A creature must also make the saving throw when it moves into the fire's space for the first time on a turn or ends its turn there.\n\nThe fire ignites flammable objects in its area that aren't being worn or carried.\n\nThe power's damage increases by 1d8 when you reach 5th level (2d8), 11th level (3d8), and 17th level (4d8).",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "energy",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          },
          "label": "5-ft cube (on cast / enter / end of turn)"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "none"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "enterArea",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "save": {
          "ability": "Dexterity"
        },
        "formula": "1d8",
        "note": "Creature moving into the 5-ft fire cube for the first time on a turn must succeed on a Dexterity saving throw or take 1d8 energy damage (2d8/3d8/4d8 at 5th/11th/17th level)."
      },
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "save": {
          "ability": "Dexterity"
        },
        "formula": "1d8",
        "note": "Creature ending its turn in the 5-ft fire cube must succeed on a Dexterity saving throw or take 1d8 energy damage (2d8/3d8/4d8 at 5th/11th/17th level)."
      }
    ]
  },
  {
    "name": "Rebuke",
    "type": "Force",
    "level": 0,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You strike a creature with the righteous fury of the Force. Make a melee force attack against the target, if the attack hits, the target takes force damage depending on its alignment: a dark-aligned creature takes 1d12 force damage, a balanced or unaligned creature takes 1d10 force damage, and a light-aligned creature takes 1d8 force damage.\n\nThe power's damage increases by one die when you reach 5th, 11th, and 17th level.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 12,
          "flat": 0,
          "damageType": "force",
          "label": "vs dark-aligned (1d10 balanced/unaligned, 1d8 light; +1 die at L5/11/17)",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "attackMode": "melee",
      "attackKind": "force"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Resistance",
    "type": "Force",
    "level": 0,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You touch one willing creature. Once before the power ends, the target can roll a d4 and add the number rolled to one saving throw of its choice. The power then ends.\n\nThis power's die increases at higher levels: to a d6 at 5th level, a d8 at 11th level, and a d10 at 17th level.",
    "higherLevel": "",
    "effects": {
      "saveBonus": "+1d4",
      "notes": [
        "Add d4 (d6 at 5th, d8 at 11th, d10 at 17th) to one saving throw; power then ends"
      ]
    },
    "activeEffects": [
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "die",
        "value": "1d4",
        "condition": "once to one saving throw before Resistance ends (d6 at 5th, d8 at 11th, d10 at 17th)"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "bonus",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 0,
          "damageType": "to one saving throw",
          "label": "Once before power ends (d6/d8/d10 at L5/11/17)",
          "scaling": {
            "mode": "cantrip_die",
            "tiers": [
              [
                1,
                4
              ],
              [
                5,
                6
              ],
              [
                11,
                8
              ],
              [
                17,
                10
              ]
            ]
          }
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Saber Reflect",
    "type": "Force",
    "level": 0,
    "alignment": "Universal",
    "castingPeriod": "Reaction",
    "castingPeriodText": "1 reaction, which you take in response to being dealt damage by a ranged attack",
    "range": "Self",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Utility"
    ],
    "description": "In response to being attacked, you raise your weapon to attempt to deflect. When you use this power, the damage you take from the attack is reduced by 1d6. If you reduce the damage to 0, you're wielding a lightweapon or vibroweapon, and the damage is energy or ion, you can reflect the attack at a target within range as part of the same reaction. Make a ranged force attack at a target you can see. The attack has a normal range of 20 feet and a long range of 60 feet. On a hit, the target takes the triggering attack's normal damage. \n\nThe power's damage reduction increases by 1d6 when you reach 5th level (2d6), 11th level (3d6), and 17th level (4d6).",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "reduction",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "damage reduction",
          "label": "reflect on 0 dmg (energy or ion, light-/vibroweapon; 20/60 ft)",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "attackMode": "ranged",
      "attackKind": "force"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    },
    "reactionKind": "standard"
  },
  {
    "name": "Saber Throw",
    "type": "Force",
    "level": 0,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "As a part of the action used to cast this power, you must make a ranged force attack with a lightweapon or vibroweapon against one target within the power's range, otherwise the power fails. On a hit, the target takes 1d8 damage of the same type as the weapon's damage. The weapon then immediately returns to your hand.\n\nThis power can hit multiple targets when you reach higher levels: two targets at 5th level, three targets at 11th level, and four targets at 17th level. Each target must be within 30 feet of the previous target, you must make a separate attack roll for each target, and the last target must be no further than 30 feet away from you. You can not hit the same target twice in succession.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "weapon",
          "label": "per target (1/2/3/4 targets at L1/5/11/17, light-/vibroweapon returns)"
        }
      ],
      "attackMode": "ranged",
      "attackKind": "force"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Saber Ward",
    "type": "Force",
    "level": 0,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You take a defensive stance. Until the end of your next turn, you have resistance against kinetic, energy, and ion damage dealt by weapons.",
    "higherLevel": "",
    "effects": {
      "resistances": [
        "kinetic",
        "energy",
        "ion"
      ],
      "notes": [
        "Resistance to kinetic, energy, and ion damage dealt by weapons until end of next turn"
      ]
    },
    "activeEffects": [
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "kinetic",
        "condition": "dealt by weapons"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "energy",
        "condition": "dealt by weapons"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "ion",
        "condition": "dealt by weapons"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "endOfOwnNextTurn"
    }
  },
  {
    "name": "Seethe",
    "type": "Force",
    "level": 0,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Healing",
      "Utility"
    ],
    "description": "You seethe with anger, letting the dark side of the Force flow through and empower you. As part of the action to cast this power, you spend one of your Hit Dice to recover hit points.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": true,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "healing",
          "diceCount": 0,
          "dieSize": 0,
          "flat": 0,
          "damageType": "healing",
          "label": "Spend 1 Hit Die (+ Constitution modifier)"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Shock",
    "type": "Force",
    "level": 0,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You hurl a bolt of lightning at a target within range, making a ranged force attack. On a hit, the target takes 1d10 lightning damage. The lightning ignites flammable objects in the area that aren't being worn or carried.\n\nThis power's damage increases by 1d10 when you reach 5th level (2d10), 11th level (3d10), and 17th level (4d10).",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 10,
          "flat": 0,
          "damageType": "lightning",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "attackMode": "ranged",
      "attackKind": "force"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Slow",
    "type": "Force",
    "level": 0,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "15 feet",
    "duration": "1 hour",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "A hostile creature of your choice must make a Constitution saving throw. On a failed save, the target gains 1 slowed level until the power ends. At the end of each of the creature's turns, it repeats this saving throw, ending the effect on a success.\n\nThis power can affect multiple targets when you reach higher levels: two targets at 5th level, three targets at 11th level, and four targets at 17th level.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "slowedLevels": 1,
      "notes": [
        "Debuff: 1 slowed level for up to 1 hour (Constitution saving throw at end of each turn; 2/3/4 targets at 5th/11th/17th level)"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Constitution"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "hour"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Constitution"
        },
        "endOnSuccess": true,
        "note": "Target repeats Constitution saving throw at the end of each of its turns, ending the slowed level on a success."
      }
    ]
  },
  {
    "name": "Sonic Charge",
    "type": "Force",
    "level": 0,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Varies",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "As part of the action used to cast this power, you must make a melee weapon attack against one creature within your reach, otherwise the power fails. On a hit, the target suffers the attack's normal effects, and you begin to emanate a disturbing hum until the start of your next turn. If a hostile creature ends its turn within 5 feet of you, it takes 1d4 sonic damage.\n\nThis power's damage increases when you reach higher levels. At 5th level, the melee attack deals an extra 1d8 sonic damage to the target, and the secondary damage increases by 1d4. Both damage rolls increase by 1d8 and 1d4, respectively, at 11th level and 17th level.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "weapon_attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 8,
          "flat": 0,
          "damageType": "sonic",
          "label": "extra on melee hit (L5+)",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                1
              ],
              [
                11,
                2
              ],
              [
                17,
                3
              ]
            ]
          }
        },
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 0,
          "damageType": "sonic",
          "label": "hostile ends turn within 5 ft",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "attackMode": "melee",
      "attackKind": "weapon"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "startOfOwnNextTurn"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "formula": "1d4",
        "note": "Hostile creature ending its turn within 5 ft of you takes 1d4 sonic damage (2d4/3d4/4d4 at L5/11/17)."
      }
    ]
  },
  {
    "name": "Sound Trick",
    "type": "Force",
    "level": 0,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "1 minute",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You use the Force to produce an effect within range. You create one of the following special effects within range:\n- Your voice booms up to three times as loud as normal, and you can alter its tone, for 1 minute.\n- You cause harmless tremors in the ground for 1 minute.\n- You create an instantaneous sound that originates from a point of your choice within range, such as a rumble of thunder, the cry of a bird, or ominous whispers.\n- You gain the ability to speak like another species for 1 minute, allowing you to speak in a language you know but otherwise lack the physical ability to speak, such as a Wookiee speaking Basic.\n- You create an instantaneous, harmless sensory effect, such as falling leaves, a puff of wind, a billowing of someone's clothes, or a flickering of unenhanced light fixtures within range.\n\nA wary creature can use its action to make an Intelligence (Investigation) check against your force save DC, discerning that the effects are illusory on a success.\n\nIf you cast this power multiple times, you can have up to three of its 1-minute effects active at a time, and you can dismiss such an effect as an action.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "minute"
    }
  },
  {
    "name": "Spare the Dying",
    "type": "Force",
    "level": 0,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Healing"
    ],
    "description": "You touch a living creature that has 0 hit points. The creature becomes stable. This power has no effect on droids or constructs.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Spirit Blade",
    "type": "Force",
    "level": 0,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You conjure a blade of spirit energy and attempt to strike one creature. Make a melee force attack against the target. If the attack hits, the creature takes 1d10 necrotic damage.\n\nThis power can make multiple attacks at higher levels: two attacks at 5th level, three attacks at 11th level, and four attacks at 17th level. Each attack can target the same creature or different ones. Make a separate attack roll for each target.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 10,
          "flat": 0,
          "damageType": "necrotic",
          "label": "per attack (1/2/3/4 attacks at L1/5/11/17)"
        }
      ],
      "attackMode": "melee",
      "attackKind": "force"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Turbulence",
    "type": "Force",
    "level": 0,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "Choose one creature, or choose two creatures that are within 5 feet of each other, within range. A target must succeed on a Dexterity saving throw or take 1d6 force damage.\n\nThis power's damage increases by 1d6 when you reach 5th, 11th, and 17th level.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "force",
          "label": "1 creature, or 2 creatures within 5 ft",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Wall Run",
    "type": "Force",
    "level": 0,
    "alignment": "Universal",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "Self",
    "duration": "1 turn",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Mobility"
    ],
    "description": "Until the end of the turn, you have a climbing speed equal to your walking speed and you have advantage on Dexterity (Acrobatics) and Strength (Athletics) checks that involve movement. For the same duration, you can move up, down, and across vertical surfaces while leaving your hands free. This does not allow you to move upside down along ceilings. If you are on a vertical surface when you no longer have a climbing speed, you immediately fall unless you have some other means of remaining there.",
    "higherLevel": "",
    "effects": {
      "climbSpeed": "walk",
      "notes": [
        "Advantage on movement Acrobatics/Athletics; move on vertical surfaces hands-free (not ceilings) until end of turn"
      ]
    },
    "activeEffects": [
      {
        "type": "speed",
        "mode": "climb",
        "equalsWalk": true
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Acrobatics",
          "Athletics"
        ],
        "mode": "advantage",
        "condition": "checks that involve movement"
      },
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Wall Run",
        "text": "Move up, down, and across vertical surfaces hands-free (not ceilings) until end of turn; fall if still on a vertical surface when climbing speed ends."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": []
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "endOfOwnTurn"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "self",
        "kind": "prompt",
        "note": "If you are on a vertical surface when you no longer have a climbing speed, you immediately fall unless you have some other means of remaining there."
      }
    ]
  },
  {
    "name": "Agile Defense",
    "type": "Force",
    "level": 1,
    "alignment": "Universal",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "Self",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "As part of the action of casting this power, you take the Dodge action.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": []
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Armor of Abeloth",
    "type": "Force",
    "level": 1,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "1 hour",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Healing",
      "Damage",
      "Utility"
    ],
    "description": "A protective force surrounds you, manifesting as shimmering light that covers you and your gear. You gain 5 temporary hit points for the duration. If a creature hits you with a melee attack while you have these hit points, the creature takes 5 psychic damage.\n\n***Force Potency.*** When you cast this power using a force slot of 2nd level or higher, both the temporary hit points and the psychic damage increase by 5 for each slot.",
    "higherLevel": "",
    "effects": {
      "tempHPPerLevel": 5,
      "notes": [
        "5 temporary HP (+5/slot above 1st); melee attackers take matching psychic damage while temporary HP lasts"
      ]
    },
    "activeEffects": [
      {
        "type": "hpMod",
        "tempHPFormula": "5 × slot level"
      },
      {
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Armor of Abeloth",
        "text": "While these temporary HP remain, creatures hitting you with a melee attack take 5 × slot level psychic damage."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [
        {
          "kind": "tempHP",
          "diceCount": 0,
          "dieSize": 0,
          "flat": 5,
          "damageType": "tempHP",
          "scaling": {
            "mode": "upcast_flat",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepFlat": 5
          }
        },
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 0,
          "flat": 5,
          "damageType": "psychic",
          "label": "melee retaliation",
          "scaling": {
            "mode": "upcast_flat",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepFlat": 5
          }
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "hour"
    }
  },
  {
    "name": "Battle Precognition",
    "type": "Force",
    "level": 1,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "8 hours",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "Your attunement to the Force warns you when you are about to enter danger. Until the power ends, your base AC becomes 13 + your Dexterity modifier. This power has no effect if you are wearing armor.",
    "higherLevel": "",
    "effects": {
      "acBase": 13,
      "notes": [
        "Unarmored base AC becomes 13 + Dexterity modifier"
      ]
    },
    "activeEffects": [
      {
        "type": "acFormula",
        "label": "Battle Precognition (13 + Dexterity)",
        "base": 13,
        "abilities": [
          "Dexterity"
        ],
        "requiresUnarmored": true
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 8,
      "unit": "hour"
    }
  },
  {
    "name": "Beast Trick",
    "type": "Force",
    "level": 1,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "24 hours",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control",
      "Utility"
    ],
    "description": "This power lets you distract a beast. Choose a beast that you can see within range. If the beast's Intelligence is 4 or higher, the power fails. Otherwise, the beast must succeed on a Wisdom saving throw or be charmed by you for the power's duration. If you or one of your companions harms the target, the power ends.\n\n***Force Potency.*** When you cast this power using a force slot of 2nd level or higher, you can affect one additional beast for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Wisdom"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 24,
      "unit": "hour"
    },
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Charmed"
      ],
      "notes": [
        "Debuff (beast, Intelligence 3 or lower): Charmed for 24 hours (ends if harmed by you or companions; +1 beast per slot above 1st)"
      ]
    }
  },
  {
    "name": "Breath Control",
    "type": "Force",
    "level": 1,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "10 minutes",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Healing",
      "Utility"
    ],
    "description": "You are able to slow your metabolism in such a way that you can stop breathing and resist the effect of toxins in your body. If you are poisoned, you neutralize the poison. If more than one poison afflicts you, you neutralize one poison that you know is present, or you neutralize one at random.\n\nFor the duration, you have advantage on saving throws against being poisoned, resistance to poison damage, and you no longer need to breathe.",
    "higherLevel": "",
    "effects": {
      "resistances": [
        "poison"
      ],
      "notes": [
        "Resistance to poison damage; advantage on saves vs poisoned; cures 1 poison"
      ]
    },
    "activeEffects": [
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "poison"
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage",
        "condition": "against being poisoned (Breath Control)"
      },
      {
        "type": "biologyRule",
        "kind": "noBreathe",
        "note": "No longer need to breathe (also neutralizes 1 poison on cast)"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 10,
      "unit": "minute"
    }
  },
  {
    "name": "Burst of Speed",
    "type": "Force",
    "level": 1,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "1 hour",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Mobility"
    ],
    "description": "You touch a creature. The target's speed increases by 10 feet until the power ends.\n\n***Force Potency.*** When you cast this power using a force slot of 2nd level or higher, you can target one additional creature for each slot level above 1st.",
    "higherLevel": "",
    "effects": {
      "speedBonus": 10
    },
    "activeEffects": [
      {
        "type": "speed",
        "mode": "walk",
        "bonus": 10
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "hour"
    }
  },
  {
    "name": "Cloud Mind",
    "type": "Force",
    "level": 1,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "90 feet",
    "duration": "1 minute",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control",
      "Utility"
    ],
    "description": "Roll 5d8; the total is how many hit points of creatures this power can affect. Creatures within 20 feet of a point you choose are affected in order of their current hit points.\n\nStarting with the creature that has the lowest current hit points, each creature affected by this power falls unconscious. If the power ends, the sleeper takes damage, or someone uses an action wake the sleeper, they will be awoken.\n\nSubtract each creature's hit points from the total before moving on to the creature with the next lowest hit points. A creature's hit points must be equal to or less than the remaining total for that creature to be affected.\n\nThis power has no effect on droids or constructs.\n\n***Force Potency.*** When you cast this power using a force slot of 2nd level or higher, you can roll an additional 2d8 for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "hpPool",
          "diceCount": 5,
          "dieSize": 8,
          "flat": 0,
          "label": "20-ft radius, lowest current HP first (excludes droids/constructs)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 2
          }
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "minute"
    },
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Unconscious"
      ],
      "notes": [
        "Debuff (excludes droids/constructs): Unconscious for 1 minute (ends on damage or action to wake)"
      ]
    }
  },
  {
    "name": "Comprehend Speech",
    "type": "Force",
    "level": 1,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "1 hour",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "For the duration, you understand the literal meaning of any spoken language that you hear.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "skills",
        "title": "Comprehend Speech",
        "text": "Understand the literal meaning of any spoken language you hear."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "hour"
    }
  },
  {
    "name": "Curse",
    "type": "Force",
    "level": 1,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Denounce",
    "roles": [
      "Control"
    ],
    "description": "Up to three creatures of your choice that you can see within range must make Charisma saving throws. The first time each turn a target that fails this saving throw makes an attack roll or a saving throw before the power ends, the target must roll a d4 and subtract the number rolled from the attack roll or saving throw.\n\n***Force Potency.*** When you cast this power with a force slot of 3rd level or higher, you can target one additional creature for every two slot levels above 1st. When you cast this power at 3rd, 6th, or 9th level, the die increases to d6, d8, and d10, respectively.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "attackBonus": "-1d4",
      "saveBonus": "-1d4",
      "notes": [
        "Debuff: subtract 1d4 (d6 at 3rd, d8 at 6th, d10 at 9th) from first attack roll or saving throw each turn (up to 3 creatures; +1 per 2 slots above 1st)"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "penalty",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 0,
          "label": "first attack roll or saving throw each turn (up to 3 creatures; +1 per 2 slots above 1st)",
          "scaling": {
            "mode": "upcast_die",
            "tiers": [
              [
                3,
                6
              ],
              [
                6,
                8
              ],
              [
                9,
                10
              ]
            ]
          }
        }
      ],
      "saveAbility": "Charisma"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Dark Side Tendrils",
    "type": "Force",
    "level": 1,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (10-foot radius)",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "Tendrils of dark energy erupt from you and batter all creatures within 10 feet of you. Each creature in that area must make a Strength saving throw. On a failed save, a target takes 2d6 necrotic damage and can't take reactions until its next turn. On a successful save, the creature takes half damage, but suffers no other effect.\n\n***Force Potency.*** When you cast this power using a power slot of 2nd level or higher, the damage increases by 1d6 for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 6,
          "flat": 0,
          "damageType": "necrotic",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          },
          "label": "10-ft radius; no reactions until next turn"
        }
      ],
      "saveAbility": "Strength",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Disperse Force",
    "type": "Force",
    "level": 1,
    "alignment": "Universal",
    "castingPeriod": "Reaction",
    "castingPeriodText": "1 reaction, which you take when you take cold, energy, fire, ion, lightning, or sonic damage",
    "range": "Self",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "Saber Ward",
    "roles": [
      "Healing",
      "Utility"
    ],
    "description": "This power absorbs damage from certain incoming attacks, lessening its effect on you and distributing it throughout your body. You have resistance to the triggering damage type until the start of your next turn. Also, you gain 5 temporary hit points to potentially absorb the attack. These temporary hit points last until the start of your next turn.\n\n***Force Potency.*** When you cast this power using a force slot of 2nd level or higher, the temporary hit points increases by 5 for each slot level above 1st.",
    "higherLevel": "",
    "effects": {
      "choiceKind": "disperseDamageType",
      "tempHPPerLevel": 5,
      "notes": [
        "Reaction: resistance to chosen damage type until start of next turn + 5 temporary HP (+5/slot above 1st)"
      ]
    },
    "activeEffects": [
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "$choice",
        "when": {
          "hasChoice": true
        }
      },
      {
        "type": "hpMod",
        "tempHPFormula": "5 × slot level (until start of next turn)"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "tempHP",
          "diceCount": 0,
          "dieSize": 0,
          "flat": 5,
          "damageType": "tempHP",
          "scaling": {
            "mode": "upcast_flat",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepFlat": 5
          }
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "startOfOwnNextTurn"
    },
    "reactionKind": "standard"
  },
  {
    "name": "Dun Moch",
    "type": "Force",
    "level": 1,
    "alignment": "Dark",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "30 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "You attempt to manipulate a creature into fighting you. One creature that you can see within range must make a Wisdom saving throw. On a failed save, the creature is drawn to you, compelled by your demands. For the duration, it has disadvantage on attack rolls against creatures other than you, and must make a Wisdom saving throw each time it attempts to move to a space that is more than 30 feet away from you; if it succeeds on this saving throw, this power doesn't restrict the target's movement for that turn.\n\nThe power ends if you attack any other creature, if you cast a power that targets a hostile creature other than the target, if a creature friendly to you damages the target or casts a harmful power on it, or if you end your turn more than 30 feet away from the target. This power has no effect on droids or constructs.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "notes": [
        "Debuff (excludes droids/constructs): disadvantage on attack rolls against creatures other than the caster; Wisdom saving throw to move more than 30 feet away"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Wisdom"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Fear",
    "type": "Force",
    "level": 1,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "You awaken the sense of mortality in one creature you can see within range. The target must succeed on a Wisdom saving throw or become frightened for the duration. A target with 25 hit points or fewer makes the saving throw with disadvantage. A frightened creature can repeat this save at the end of each of its turns, ending this effect on a success. This power has no effect on constructs or droids.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Wisdom"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Wisdom"
        },
        "endOnSuccess": true,
        "note": "Frightened target repeats Wisdom saving throw at the end of each of its turns, ending the effect on a success."
      }
    ],
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Frightened"
      ],
      "notes": [
        "Debuff (excludes droids/constructs): Frightened (disadvantage on initial save if 25 HP or fewer; Wisdom saving throw at end of each turn)"
      ]
    }
  },
  {
    "name": "Force Blinding",
    "type": "Force",
    "level": 1,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (15-foot cone)",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "You use the Force to emit a blinding flash of light from your hand. Roll 6d10, the total is how many hit points of creatures this power can effect. Creatures in a 15-foot cone originating from you are affected in ascending order of their current hit points (ignoring unconscious creatures and creatures that can't see).\n\nStarting with the creature that has the lowest current hit points, each creature affected by this power is blinded until the power ends. Subtract each creature's hit points from the total before moving on to the creature with the next lowest hit points. A creature's hit points must be equal to or less than the remaining total for the creature to be affected.\n\n***Force Potency.*** When you cast this power using a force slot of 2nd level or higher, roll an additional 2d10 for each slot level above 1st.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Blinded"
      ],
      "notes": [
        "Debuff: Blinded for 1 round (15-ft cone, ascending current HP)"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "hpPool",
          "diceCount": 6,
          "dieSize": 10,
          "flat": 0,
          "label": "15-ft cone, lowest current HP first (ignores unconscious/blind)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 2
          }
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "round"
    }
  },
  {
    "name": "Force Body",
    "type": "Force",
    "level": 1,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "1 hour",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "This power enables you to use your health to fuel your force powers. For the duration, when you cast a force power, you can choose to pay up to half the cost of the force power using your hit points instead of your force points. When you do so, your maximum hit points are reduced by the same amount until you complete a long rest.\n\nYou may end this effect at any time. If you cast a force power that would reduce your hit points to 0, the power automatically fails and this effect ends.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "May pay up to half a force power's point cost using HP (also reduces maximum HP until long rest)"
      ]
    },
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Force Body",
        "text": "Pay up to half a force power's point cost in HP instead of force points (reduces maximum HP by same amount until long rest).",
        "castingScope": {
          "powerType": "Force",
          "minLevel": 1
        }
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "hour"
    }
  },
  {
    "name": "Force Current",
    "type": "Force",
    "level": 1,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (15-foot cone)",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Force Push/Pull",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "When you cast this power, you raise your hand and unleash a burst of Force energy. Each creature in a 15-foot cone must make a Strength saving throw. On a failed save, a creature takes 3d6 force damage and, if it is Large or smaller, is also pushed back 5 feet. On a successful save, a creature takes half as much damage and isn't pushed. All Medium or smaller objects that are not worn or carried within the area of effect are also pushed 5 feet.\n\n***Force Potency.*** When you cast this power using a force slot of 2nd level or higher, the damage increases by 1d6 for each slot level above 1st. For each slot 2 levels higher than 1st, you can add an additional 5 feet to the push.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 3,
          "dieSize": 6,
          "flat": 0,
          "damageType": "force",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          },
          "label": "15-ft cone; pushes Large or smaller 5 ft (+5 ft/2 slots)"
        }
      ],
      "saveAbility": "Strength",
      "saveEffect": "half"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Force Focus",
    "type": "Force",
    "level": 1,
    "alignment": "Light",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "Self",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Force Technique",
    "roles": [
      "Damage"
    ],
    "description": "You let the Force guide you, empowering your strikes. Until the power ends, your weapon attacks deal an extra 1d4 force damage on a hit.",
    "higherLevel": "",
    "effects": {
      "weaponDamageDice": "+1d4 force",
      "notes": [
        "+1d4 force damage on weapon attacks"
      ]
    },
    "activeEffects": [
      {
        "type": "attackDamageMod",
        "scope": "weapon",
        "extraDice": "1d4 force"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 0,
          "damageType": "force",
          "label": "extra per weapon hit"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Force Intuition",
    "type": "Force",
    "level": 1,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "8 hours",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "Your senses attune to your environment for the duration, allowing you to see things before they happen, and react even faster than normal. For the duration, you can use your forcecasting ability modifier in place of your Dexterity modifier when you make initiative checks, if the check doesn't already include that modifier. \n\nIn addition, once during the duration of this power, if you are surprised at the start of combat, rather than being completely unable to act, you can still use a reaction, and take an action on your first turn in combat. This action can be used only to take one of the following actions: Dash, Disengage, Dodge, Hide, or Use an Object.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "Use forcecasting ability modifier instead of Dexterity for Initiative"
      ]
    },
    "activeEffects": [
      {
        "type": "initiativeMod",
        "abilityOverride": "forcecasting",
        "mode": "highest"
      },
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Force Intuition",
        "text": "Use forcecasting ability modifier instead of Dexterity for initiative (if not already included)."
      },
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Force Intuition: once during 8 hrs, while surprised you may still take a reaction and Dash/Disengage/Dodge/Hide/Use an Object"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "timed",
      "value": 8,
      "unit": "hour"
    }
  },
  {
    "name": "Force Jump",
    "type": "Force",
    "level": 1,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Force Leap",
    "roles": [
      "Mobility"
    ],
    "description": "Using the Force to augment the strength in your legs, you leap up to 30 feet to an unoccupied space you can see, provided you have a direct path to the space.\n\n***Force Potency.*** When you cast this power using a force slot of 2nd level or higher, your jump distance increases by 5 feet for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Force Mask",
    "type": "Force",
    "level": 1,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "1 hour",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "Mind Trick",
    "roles": [
      "Utility"
    ],
    "description": "Until the power ends or you use an action to dismiss it, you can disguise yourself through use of the Force in many ways. You can appear to be shorter or taller by about a foot and change the appearance of your body and weight, but you cannot change the basic structure of your body. This effect can include your clothes, weapons, and other belongings on your person.\n\nThis effect is only visual, so any sort of physical contact will only interact with the real size and shape of you. A creature that uses its action to examine you can identify this effect with a successful Intelligence (Investigation) check against your force save DC.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "skills",
        "title": "Force Mask",
        "text": "Visual disguise (±1 ft height, body/gear appearance; Investigation vs force save DC to detect)."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "hour"
    }
  },
  {
    "name": "Force Propel",
    "type": "Force",
    "level": 1,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Force Push/Pull",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "Choose one or more creatures or objects not being worn or carried within 60 feet that weigh up to a combined total of 15 pounds. The creatures or objects immediately move 60 feet in a direction of your choice. If the creatures or objects end this movement in the air, they immediately fall to the ground. If the creatures or objects collide with any one target during its travel, both the creatures or objects and the target take 3d8 kinetic damage. If the target is a creature, it must make a Dexterity saving throw. On a failed save, it takes the kinetic damage, or half as much on a successful one.\n\n***Force Potency.*** When you cast this power using a force slot of 2nd level or higher, the maximum weight increases by 15 pounds and the damage increases by 1d8 for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 3,
          "dieSize": 8,
          "flat": 0,
          "damageType": "kinetic",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Force Reflect",
    "type": "Force",
    "level": 1,
    "alignment": "Universal",
    "castingPeriod": "Reaction",
    "castingPeriodText": "1 reaction, which you take in response to being hit by a ranged attack",
    "range": "Self",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Saber Reflect",
    "roles": [
      "Damage",
      "Utility"
    ],
    "description": "In response to being attacked, you attempt to deflect the attack with the Force. When you use this power, the damage you take from the attack is reduced by 1d10. If you reduce the damage to 0 and the damage is energy, force, ion, kinetic, lightning, necrotic, or sonic, you can reflect the attack at a target within range as part of the same reaction. Make a ranged force attack at a target you can see. The attack has a normal range of 30 feet and a long range of 90 feet. On a hit, the target takes the triggering attack's normal damage.\n\n***Force Potency.*** When you cast this power using a force slot of 2nd level or higher, the damage reduction increases by 1d10 for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "reduction",
          "diceCount": 1,
          "dieSize": 10,
          "flat": 0,
          "damageType": "damage reduction",
          "label": "reflect on 0 dmg (energy, force, ion, kinetic, lightning, necrotic, or sonic; 30/90 ft)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "attackMode": "ranged",
      "attackKind": "force"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    },
    "reactionKind": "standard"
  },
  {
    "name": "Heal",
    "type": "Force",
    "level": 1,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Healing"
    ],
    "description": "A creature you touch regains a number of hit points equal to 1d8 + your forcecasting ability modifier. This power has no effect on droids or constructs.\n\n***Force Potency.*** When you cast this power using a force slot of 2nd level or higher, the healing increases by 1d8 for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": true,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "healing",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "healing",
          "addCastingMod": true,
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Heighten Senses",
    "type": "Force",
    "level": 1,
    "alignment": "Universal",
    "castingPeriod": "Reaction",
    "castingPeriodText": "1 reaction, which you take when you would roll initiative",
    "range": "Self",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Mobility",
      "Utility"
    ],
    "description": "Through the Force, you sense a sudden shift in your environment, and can seize on it with great speed. You gain advantage on your initiative check, and until the end of your first turn in combat, your walking speed increases by 30 feet.",
    "higherLevel": "",
    "effects": {
      "speedBonus": 30,
      "notes": [
        "Reaction on Initiative: advantage on Initiative and +30 ft walking speed on first turn"
      ]
    },
    "activeEffects": [
      {
        "type": "initiativeMod",
        "advantage": true
      },
      {
        "type": "speed",
        "mode": "walk",
        "bonus": 30
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": []
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "endOfOwnTurn"
    },
    "reactionKind": "standard"
  },
  {
    "name": "Heroism",
    "type": "Force",
    "level": 1,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Healing",
      "Utility"
    ],
    "description": "A willing creature you touch is imbued with bravery. Until the power ends, the creature is immune to being frightened and gains temporary hit points equal to your forcecasting ability modifier at the start of each of its turns. When the power ends, the target loses any remaining temporary hit points from this power. This power has no effect on droids or constructs.\n\n***Force Potency.*** When you cast this power using a force slot of 2nd level or higher, you can target one additional creature for each slot level above 1st.",
    "higherLevel": "",
    "effects": {
      "immunities": [
        "Frightened"
      ],
      "notes": [
        "Gain temporary HP equal to forcecasting modifier at start of each turn"
      ]
    },
    "activeEffects": [
      {
        "type": "conditionImmunity",
        "condition": "Frightened",
        "mode": "immune"
      },
      {
        "type": "hpMod",
        "tempHPFormula": "forcecasting mod at start of each turn (lost when power ends)",
        "tempHPGrantKind": "forceModMin1"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "tempHP",
          "diceCount": 0,
          "dieSize": 0,
          "flat": 0,
          "damageType": "tempHP",
          "addCastingMod": true,
          "label": "At start of each turn (+1 target/slot above 1st)"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "tempHP",
        "formula": "{wisChaMod}",
        "note": "Gain temporary HP equal to caster's forcecasting ability modifier (lost when power ends)"
      }
    ]
  },
  {
    "name": "Hex",
    "type": "Force",
    "level": 1,
    "alignment": "Dark",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "90 feet",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You curse an opponent within range. Until the power ends, you deal an extra 1d6 necrotic damage to the target whenever you hit it with an attack. Also, choose one ability when you cast the power. The target has disadvantage on ability checks made with the chosen ability.\n\nIf the target drops to 0 hit points before this power ends, you can use a bonus action on a subsequent turn of yours to curse a new creature.\n\n***Force Potency.*** When you cast this power using a force slot of 3rd or 4th level, you can maintain your concentration on the power for up to 8 hours. When you use a force slot of 5th level or higher, you can maintain your concentration on the power for up to 24 hours.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "choiceKind": "abilityCheckDisadv",
      "notes": [
        "+1d6 necrotic damage on hits vs target; target has disadvantage on chosen ability checks"
      ]
    },
    "activeEffects": [
      {
        "type": "attackDamageMod",
        "scope": "all",
        "extraDice": "1d6 necrotic",
        "condition": "against cursed target (Hex; target has disadvantage on $choice ability checks)"
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Transfer Hex",
        "cadence": "unlimited",
        "summary": "Bonus action on a subsequent turn after the cursed target drops to 0 HP: curse a new creature within 90 ft."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "necrotic"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Improved Feedback",
    "type": "Force",
    "level": 1,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Feedback",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You unleash a blast of psychic energy at a target within range. If the target can hear you (though it need not understand you), it must succeed on an Intelligence saving throw. On a failed save, it takes 3d6 psychic damage and must immediately use its reaction, if available, to move as far as its speed allows away from you. The creature doesn't move into obviously dangerous ground, such as a fire or a pit. On a successful save, the target takes half as much damage and doesn't have to move away. A deafened creature automatically succeeds on the save.\n\n***Force Potency.*** When you cast this power using a force slot of 2nd level or higher, the damage increases by 1d6 for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 3,
          "dieSize": 6,
          "flat": 0,
          "damageType": "psychic",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          },
          "label": "target uses reaction to flee (deafened auto-succeeds)"
        }
      ],
      "saveAbility": "Intelligence",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Instinctive Movement",
    "type": "Force",
    "level": 1,
    "alignment": "Universal",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "Self",
    "duration": "1 minute",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "Wall Run",
    "roles": [
      "Mobility",
      "Damage",
      "Utility"
    ],
    "description": "You enhance your movement with the Force, allowing you to traverse your environment with speed and acrobatic grace. When you cast this power, you gain two speed points. When you cast the power and as a bonus action on subsequent turns, you can expend a speed point, granting yourself all of the following benefits until the end of that turn:\n- Your speed increases by 5 feet. \n- You have resistance to falling damage. \n- You ignore difficult terrain. \n- You have a climb speed equal to your walking speed. \n- You add 10 feet to your long jump distance and 3 feet to your high jump distance. \n- You can move up, down, and across vertical surfaces and upside down along ceilings, while leaving your hands free. \n- You do not sink when moving over soft or brittle terrain, such as dust, silt, mud, snow, or thin ice. This effect does not allow you to move across liquid surfaces.\n- If you move at least 20 feet straight toward a creature and then hit it with a melee weapon attack for the first time on the same turn, you deal an extra 1d4 damage with that attack.\n\nAt the end of the turn, the benefits fade entirely until you spend another speed point. If these benefits end while you are still on a vertical surface, or anywhere else where you would normally fall or sink, you immediately fall or begin to sink unless you have some other means to remain there. \n\nThis power ends when its duration expires, when you cast this power again, or when you have spent all your speed points. When the power ends, any unspent speed points are lost.\n\n***Force Potency.*** When you cast this power using a force slot of 2nd level or higher, the extra damage increases by 1d4 for each slot level above 1st. In addition, if you cast this power with a force slot of 3rd level or higher, you gain one additional speed point for every two slot levels above 1st.",
    "higherLevel": "",
    "effects": {
      "speedBonus": 5,
      "climbSpeed": "walk",
      "resistances": [
        "falling"
      ],
      "notes": [
        "Ignore difficult terrain",
        "+10 ft long jump / +3 ft high jump",
        "Move on vertical surfaces & ceilings hands-free",
        "Do not sink on soft/brittle terrain",
        "+1d4 melee damage after moving 20 ft straight (+1d4/slot above 1st)"
      ],
      "charges": {
        "label": "Speed points",
        "base": 2,
        "upcastEvery": 2,
        "upcastStart": 3,
        "trigger": "Bonus action",
        "perTurn": true
      }
    },
    "activeEffects": [
      {
        "type": "speed",
        "mode": "walk",
        "bonus": 5
      },
      {
        "type": "speed",
        "mode": "climb",
        "equalsWalk": true
      },
      {
        "type": "speed",
        "mode": "walk",
        "ignoreDifficultTerrain": true
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "falling"
      },
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Instinctive Movement (surge): +10 ft long jump, +3 ft high jump; move on vertical surfaces/ceilings hands-free; do not sink on soft/brittle terrain"
      },
      {
        "type": "attackDamageMod",
        "scope": "melee",
        "extraDice": "1d4 weapon",
        "condition": "first melee weapon hit on turn after moving >=20 ft straight (+1d4/slot above 1st)"
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Spend Speed Point (Instinctive Movement)",
        "cadence": "oncePerTurn",
        "durationSpec": {
          "anchor": "endOfOwnTurn"
        },
        "summary": "Bonus action (2 pts +1/2 slots above 1st): until end of turn +5 ft speed, climb=walk, fall resistance, ignore difficult terrain, +10/+3 ft jump, +1d4 melee charge damage (+1d4/slot)."
      },
      {
        "type": "resourcePool",
        "id": "pw_instinctive_movement",
        "name": "Instinctive Movement · Speed Points",
        "max": 2,
        "recharge": "trigger"
      }
    ],
    "combat": {
      "delivery": "weapon_attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 0,
          "damageType": "weapon",
          "label": "melee charge after moving 20 ft straight (1/turn)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "attackMode": "melee",
      "attackKind": "weapon"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "minute"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "self",
        "kind": "prompt",
        "note": "Instinctive Movement surge benefits fade at the end of your turn until you spend another speed point (you fall/sink if still on a vertical or soft surface)."
      }
    ]
  },
  {
    "name": "Land Stride",
    "type": "Force",
    "level": 1,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (40-foot radius)",
    "duration": "8 hours",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Mobility"
    ],
    "description": "You align yourself with nature, making traversing natural environments far easier. For the duration, your movement and that of creatures of your choice within 40 feet of you can't be slowed by natural terrain, such as mud, rocky ground, vines, or tall grass. Climbing still costs double normal movement. A creature that receives this bonus leaves behind no traces of its passage.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "Movement cannot be slowed by natural difficult terrain within 40 ft"
      ]
    },
    "activeEffects": [
      {
        "type": "speed",
        "mode": "walk",
        "ignoreDifficultTerrain": true
      },
      {
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Land Stride",
        "text": "8 hrs, 40-ft radius: natural difficult terrain does not slow chosen creatures, and they leave no traces."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "timed",
      "value": 8,
      "unit": "hour"
    }
  },
  {
    "name": "Malacia",
    "type": "Force",
    "level": 1,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Mind Trick",
    "roles": [
      "Control"
    ],
    "description": "A creature of your choice that you can see within range is overcome with a sense of dizziness and nausea, as you disturb its equilibrium with the Force. The creature must succeed on a Wisdom saving throw or fall prone, becoming incapacitated and unable to stand up for the duration.\n\nAt the end of each of its turns, and each time it takes damage, the target can make another Wisdom saving throw. The target has advantage on the saving throw if it's triggered by damage. On a success, the power ends. This power has no effect on droids or constructs.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Prone",
        "Incapacitated"
      ],
      "notes": [
        "Debuff (excludes droids/constructs): Prone, Incapacitated, unable to stand up (Wisdom saving throw at end of each turn or with advantage on damage)"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Wisdom"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Wisdom"
        },
        "endOnSuccess": true,
        "note": "Target repeats Wisdom saving throw at the end of each of its turns (and with advantage whenever it takes damage), ending the power on a success."
      }
    ]
  },
  {
    "name": "Phasestrike",
    "type": "Force",
    "level": 1,
    "alignment": "Universal",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "Self",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Mobility"
    ],
    "description": "Until the power ends, your movement doesn't provoke opportunity attacks.\n\nOnce before the power ends, you can give yourself advantage on one weapon attack roll on your turn. That attack deals an extra 1d8 force damage on a hit. Whether you hit or miss, your walking speed increases by 30 feet until the end of that turn.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "No opportunity attacks; one weapon attack gains advantage + 1d8 force damage + +30 ft speed"
      ]
    },
    "activeEffects": [
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Phasestrike: movement doesn't provoke opportunity attacks"
      },
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Phasestrike",
        "text": "Once before power ends: gain advantage + 1d8 force damage on 1 weapon attack, and +30 ft walking speed until end of that turn."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "force",
          "label": "once before power ends (+advantage, +30 ft walk until end of turn)"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Project",
    "type": "Force",
    "level": 1,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You lift three piles of debris or small objects from the ground and hurl them. Each pile hits a creature of your choice that you can see within range. The pile deals 1d4+1 force damage to its target. The piles all strike simultaneously and you can direct them to hit one creature or several.\n\n***Force Potency.*** When you cast this power using a force slot of 2nd level or higher, you lift and throw an additional pile of debris for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 1,
          "damageType": "force",
          "label": "per pile (3 piles, +1/slot)"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Saber Assault",
    "type": "Force",
    "level": 1,
    "alignment": "Universal",
    "castingPeriod": "None",
    "castingPeriodText": "Special",
    "range": "Self",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "Saber Ward",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "The first time you take the Attack action during your turn, you can simultaneously cast this power to blend your melee weapon attacks with the use of the Force. For each successful hit you make with a melee weapon before the power ends, the target must make a Dexterity saving throw or have a new effect apply until the end of its next turn. Once you've made three weapon attacks, the power ends.\n\n- **1st Hit:** If the target fails its saving throw, it gains 1 slowed level until the end of its next turn.\n- **2nd Hit:** If the target fails its saving throw, it takes 1d6 kinetic damage and cannot take reactions until after the end of its next turn.\n- **3rd Hit:** If the target fails its saving throw, it takes 2d6 kinetic damage and cannot take bonus actions during its next turn.\n\n***Force Potency.*** When you cast this power using a force slot of 3rd level or higher, the damage of the second and third hit each increase by 1d6 for every two slot levels above 1st.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "Cast with Attack action: 1st hit 1 slowed, 2nd hit no reactions, 3rd hit no bonus actions (DEX save)"
      ]
    },
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Saber Assault",
        "text": "Ends after 3 melee weapon attacks (Dexterity save on each hit): 1st hit 1 slowed level; 2nd hit 1d6 kinetic (+1d6/2 slots) & no reactions; 3rd hit 2d6 kinetic (+1d6/2 slots) & no bonus actions."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "kinetic",
          "label": "2nd hit (Dexterity save, no reactions)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 2,
            "perStepDice": 1
          }
        },
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 6,
          "flat": 0,
          "damageType": "kinetic",
          "label": "3rd hit (Dexterity save, no bonus actions)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 2,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Dexterity"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "round"
    }
  },
  {
    "name": "Sanctuary",
    "type": "Force",
    "level": 1,
    "alignment": "Light",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "30 feet",
    "duration": "1 minute",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "Until the power ends, any creature who targets the warded creature with an attack, a harmful power, or a hostile action must first make a Wisdom saving throw. On a failed save, the creature must choose a new target or lose the attack or power. This power doesn't protect the warded creature from area effects.\n\nIf the warded creature makes an attack, casts a power that affects an enemy creature, or takes a hostile action this power ends.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "Creatures targeting you with attacks or harmful powers must pass a Wisdom save or choose a new target"
      ]
    },
    "activeEffects": [
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Sanctuary (1 min): attackers/hostile powers must pass Wisdom saving throw or pick new target / lose action; ends if you attack or cast hostile power"
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Wisdom"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "minute"
    }
  },
  {
    "name": "Sap Vitality",
    "type": "Force",
    "level": 1,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "Make a melee force attack against a creature you can reach. On a hit, the target takes 3d10 necrotic damage.\n\n***Force Potency.*** When you cast this power using a force slot of 2nd level or higher, the damage increases by 1d10 for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 3,
          "dieSize": 10,
          "flat": 0,
          "damageType": "necrotic",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "attackMode": "melee",
      "attackKind": "force"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Sense Emotion",
    "type": "Force",
    "level": 1,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You attune your senses to pick up the emotions of others for the duration. When you cast the power, and as your action on each turn until the power ends, you can focus your senses on one humanoid you can see within 30 feet of you. You instantly learn the target's prevailing emotion, whether it's love, anger, pain, fear, calm, or something else, and you have advantage on Wisdom (Insight) checks against the target. If the target isn't actually humanoid or it is immune to being charmed, you sense that it is calm.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Insight"
        ],
        "mode": "advantage",
        "condition": "against the focused humanoid within 30 ft (Sense Emotion)"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Sense Emotion: Focus",
        "cadence": "oncePerTurn",
        "summary": "Focus on a humanoid within 30 ft to learn its prevailing emotion and gain advantage on Wisdom (Insight) checks against it."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Sense Force",
    "type": "Force",
    "level": 1,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "For the duration, you sense the use of the Force, or its presence in an inanimate object within 30 feet of you. If you sense the Force in this way, you can use your action to determine the direction from which it originates and, if it's in line of sight, you see a faint aura around the person or object from which the Force emanates.\n\n***Force Potency.*** When you cast this power using a 3rd-level force slot, the range increases to 60 feet. When you use a 5th-level force slot, the range increases to 500 feet. When you use a 7th-level force slot, the range increases to 1 mile. When you use a 9th-level force slot, the range increases to 10 miles.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "skills",
        "skills": [
          "Perception"
        ],
        "title": "Sense Force",
        "text": "Sense Force use or Force presence in inanimate objects within 30 ft (60 ft/500 ft/1 mi/10 mi at L3/5/7/9); action to pinpoint direction and faint aura."
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Sense Force: Pinpoint",
        "cadence": "oncePerTurn",
        "summary": "Determine the direction of sensed Force use or presence and see a faint aura if in line of sight."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Shadow Sight",
    "type": "Force",
    "level": 1,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "1 hour",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You enhance your eyesight with the Force, allowing you to better see in the dark. For the duration, you have darkvision out to 60 feet.",
    "higherLevel": "",
    "effects": {
      "senses": [
        "Darkvision 60 ft"
      ]
    },
    "activeEffects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "hour"
    }
  },
  {
    "name": "Slow Descent",
    "type": "Force",
    "level": 1,
    "alignment": "Universal",
    "castingPeriod": "Reaction",
    "castingPeriodText": "1 reaction, which you take when you or a creature within 60 feet of you falls",
    "range": "60 feet",
    "duration": "1 minute",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Mobility",
      "Utility"
    ],
    "description": "Choose up to five falling creatures within range. A falling creature's rate of descent slows to 60 feet per round until the power ends. If the creature lands before the power ends, it takes no falling damage and can land on its feet, and the power ends for that creature.",
    "higherLevel": "",
    "effects": {
      "immunities": [
        "falling"
      ],
      "notes": [
        "Descend 60 ft/round safely; take no falling damage on landing"
      ]
    },
    "activeEffects": [
      {
        "type": "defense",
        "kind": "immunity",
        "damageType": "falling",
        "condition": "if landing before Slow Descent ends"
      },
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Slow Descent (1 min): fall 60 ft/rd and land on feet without falling damage"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "minute"
    },
    "reactionKind": "standard"
  },
  {
    "name": "Sustained Lightning",
    "type": "Force",
    "level": 1,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Shock",
    "roles": [
      "Damage"
    ],
    "description": "You lash out against a creature within range with continual jolts of Force lightning. Make a ranged force attack against that creature. On a hit, the target takes 1d12 lightning damage, and on each of your turns for the duration, you can use your action to deal 1d12 lightning damage to the target automatically. The power ends if you use your action to do anything else. The power also ends if the target is ever outside the power's range or if it has total cover from you.\n\n***Force Potency.*** When you cast this power using a force slot of 2nd level or higher, the initial damage increases by 1d12 for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Sustained Lightning Sustain",
        "cadence": "oncePerTurn",
        "summary": "Action (must use exclusively): automatically deal 1d12 lightning damage to the tethered target within 30 ft (ends if target has total cover or leaves range)."
      },
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Sustained Lightning",
        "text": "Action on each turn: automatically deal 1d12 lightning damage to the tethered target (ends if you use your action for anything else, target leaves 30 ft, or gains total cover)."
      }
    ],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 12,
          "flat": 0,
          "damageType": "lightning",
          "label": "initial hit (1d12 auto sustain/turn)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "attackMode": "ranged",
      "attackKind": "force"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Tapas",
    "type": "Force",
    "level": 1,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "24 hours",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You use the Force to inure yourself to the elements. For the duration, you are considered adapted to hot and cold climates.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "Adapted to extreme hot and cold climates for 24 hours"
      ]
    },
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Tapas",
        "text": "Adapted to hot and cold climates for 24 hours."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "timed",
      "value": 24,
      "unit": "hour"
    }
  },
  {
    "name": "Telemetry",
    "type": "Force",
    "level": 1,
    "alignment": "Universal",
    "castingPeriod": "Minute",
    "castingPeriodText": "1 minute",
    "range": "Touch",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You choose one object that you must touch throughout the casting of the power. If it is an enhanced or modified item, you learn its properties and how to use them, whether it requires attunement to use, and how many charges it has, if any. You learn whether any powers are affecting the item and what they are.\n\nIf the item was created by a power, you learn which power created it. If you instead touch a creature throughout the casting, you learn what force powers, if any, are currently affecting it.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Telepathic Link",
    "type": "Force",
    "level": 1,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Force Whisper",
    "roles": [
      "Utility"
    ],
    "description": "You establish a telepathic link with one willing creature you touch. Until the power ends, whenever you and the target can see each other, each of you can communicate with the other via telepathy.\n\nYou don't need to share a language with a creature for it to understand your telepathic utterances, and the creature understands you even if it lacks a language. The creature can respond to you telepathically as well, but it must understand at least one language in order to communicate this way. This power has no effect on droids or constructs.\n\n***Force Potency.*** When you cast this power using a force slot of 3rd level or higher, the duration increases to concentration, up to 1 hour, and if either you or the creature you are linked to are surprised while the other isn't, and both of you can see each other, the surprised creature can still act normally on its first turn in combat, as if it were not surprised.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "skills",
        "title": "Telepathic Link",
        "text": "Telepathic communication with one touched willing creature while you can see each other (at 3rd+ level: 1 hour, neither surprised if the other isn't)."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Tremor",
    "type": "Force",
    "level": 1,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "10 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Burst",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You cause a tremor in the ground within range. Each creature other than you in a 5-foot-radius sphere centered on that point must make a Dexterity saving throw. On a failed save, a creature takes 1d8 kinetic damage and is knocked prone. On a successful save, the creature takes half as much damage and isn't knocked prone. If the ground in that area is loose earth or stone, it becomes difficult terrain until cleared, with each 5-foot-diameter portion requiring at least 1 minute to clear by hand.\n\n***Force Potency.*** When you cast this power using a force slot of 2nd level or higher, the damage increases by 1d8 for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "kinetic",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          },
          "label": "5-ft-radius sphere; knocked prone + difficult terrain"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Valor",
    "type": "Force",
    "level": 1,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Resistance",
    "roles": [
      "Utility"
    ],
    "description": "You bless up to three creatures of your choice within range. Whenever a target makes an attack roll or a saving throw before the power ends, the target can roll a d4 and add the number rolled to the attack roll or saving throw.\n\n***Force Potency.*** When you cast this power with a force slot of 3rd level or higher, you can target one additional creature for every two slot levels above 1st. When you cast this power at 3rd, 6th, or 9th level, the die increases to d6, d8, and d10, respectively.",
    "higherLevel": "",
    "effects": {
      "attackBonus": "+1d4",
      "saveBonus": "+1d4"
    },
    "activeEffects": [
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "die",
        "value": "1d4",
        "condition": "on saving throws while Valor is active (d6 at 3rd, d8 at 6th, d10 at 9th)"
      },
      {
        "type": "contextualNote",
        "surface": "attacks",
        "text": "Add +1d4 to attack rolls while Valor is active (d6 at 3rd, d8 at 6th, d10 at 9th)."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "bonus",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 0,
          "damageType": "to attacks & saves",
          "label": "Up to 3 targets (+1 per 2 slots; d6/d8/d10 at L3/6/9)",
          "scaling": {
            "mode": "upcast_die",
            "tiers": [
              [
                1,
                4
              ],
              [
                3,
                6
              ],
              [
                6,
                8
              ],
              [
                9,
                10
              ]
            ]
          }
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Wound",
    "type": "Force",
    "level": 1,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You make a piercing gesture at a creature within range. Make a ranged force attack against the target. On a hit, the target takes 2d8 necrotic damage and must make a Constitution saving throw. On a failed save, it is also poisoned until the end of your next turn.\n\n***Force Potency.*** When you cast this power using a force slot of 2nd level or higher, the damage increases by 1d8 for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": true,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 8,
          "flat": 0,
          "damageType": "necrotic",
          "label": "Constitution save or Poisoned until end of your next turn",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Constitution",
      "attackMode": "ranged",
      "attackKind": "force"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Affliction",
    "type": "Force",
    "level": 2,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Slow",
    "roles": [
      "Control"
    ],
    "description": "Choose a creature that you can see within range. That creature must make a Constitution saving throw. On a failed save, the target gains 1 slowed level, it takes a -2 penalty to AC and Dexterity saving throws, and it can't use reactions. On its turn, it can use either an action or a bonus action, not both. Regardless of the creature's abilities or items, it can't make more than one melee or ranged attack during its turn.\n\nIf the creature attempts to cast a power with a casting time of 1 action, roll a d20. On an 11 or higher, the power doesn't take effect until the creature's next turn, and the creature must use its action on that turn to complete the power. If it can't, the power is wasted.\t\n\nThe creatures makes another Constitution saving throw at the end of its turn. On a successful save, the effect ends.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "slowedLevels": 1,
      "acBonus": -2,
      "dexSaveBonus": -2,
      "noReactions": true,
      "notes": [
        "Debuff: 1 slowed level, −2 AC, −2 Dexterity saving throws, no reactions, action or bonus action only (max 1 attack; 1-action powers delayed on d20 ≥ 11)"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Constitution"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Constitution"
        },
        "endOnSuccess": true,
        "note": "Target repeats Constitution saving throw at the end of each of its turns, ending the effect on a success."
      }
    ]
  },
  {
    "name": "Animate Weapon",
    "type": "Force",
    "level": 2,
    "alignment": "Universal",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "60 feet",
    "duration": "1 minute",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "Force Disarm",
    "roles": [
      "Damage"
    ],
    "description": "You select a light- or vibro-weapon within this power's range that is not worn or carried by a conscious creature other than you, and use the Force to cause it to levitate, acting as an extension of your will for the duration or until you cast this power again. When you use this power, you can cause the weapon to move up to 20 feet and make a melee force attack against a creature within 5 feet of it. On a hit, the target takes 1d8 + your forcecasting ability modifier damage. The type is of the normal damage dealt by the weapon.\n\nWhile the weapon is animated, on each of your turns you can use a bonus action to move the weapon up to 20 feet and repeat the attack against a creature within 5 feet of it. At any time, you can end this force power to return the animated weapon to your hand.\n\nAn enemy can attempt to gain control of the weapon by using its action to make a Strength (Athletics) check against your force save DC. On a success, the creature gains control of the weapon and the power ends.\n\n***Force Potency.*** When you cast this power using a force slot of 3rd level or higher, the weapon's damage increases by 1d8 for every two slot levels above 2nd.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Animate Weapon",
        "cadence": "oncePerTurn",
        "summary": "Bonus action: move animated light-/vibroweapon up to 20 ft and make melee force attack (1d8 + casting mod; +1d8 per 2 slots above 2nd)."
      }
    ],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "weapon",
          "addCastingMod": true,
          "label": "animated light-/vibroweapon (bonus action repeat)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 2,
            "stepLevels": 2,
            "perStepDice": 1
          }
        }
      ],
      "attackMode": "melee",
      "attackKind": "force"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "minute"
    }
  },
  {
    "name": "Battle Meditation",
    "type": "Force",
    "level": 2,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (5-foot radius)",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility",
      "Control"
    ],
    "description": "You exude an aura out to 5 feet that boosts the morale and overall battle prowess of you and your allies while simultaneously reducing the opposition's combat-effectiveness by eroding their will to fight. \n\nWhenever you or a friendly creature within your meditation makes an attack roll or a saving throw, they can roll a d4 and add the number rolled to the attack roll or saving throw. \n\nWhenever a hostile creature enters your meditation or starts its turn there, it must make a Charisma saving throw. On a failed save, it must roll a d4 and subtract the number rolled from each attack roll or saving throw it makes before the end of your next turn. On a successful save, it is immune to this power for 1 day.",
    "higherLevel": "",
    "effects": {
      "attackBonus": "+1d4",
      "saveBonus": "+1d4",
      "notes": [
        "5-ft aura boosting allies and hampering hostiles"
      ]
    },
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Battle Meditation",
        "text": "+1d4 to attack rolls for you and friendly creatures within 5 feet (hostiles make a Charisma saving throw or subtract 1d4 from attacks and saving throws until the end of your next turn)."
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "die",
        "value": "1d4",
        "condition": "Battle Meditation (5-ft aura)"
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Charisma"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "enterArea",
        "actor": "target",
        "kind": "prompt",
        "inArea": true,
        "save": {
          "ability": "Charisma"
        },
        "formula": "-1d4",
        "note": "Hostile creature entering your 5-foot aura makes a Charisma saving throw or subtracts 1d4 from attack rolls and saving throws until the end of your next turn (immune 1 day on success)."
      },
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "prompt",
        "inArea": true,
        "save": {
          "ability": "Charisma"
        },
        "formula": "-1d4",
        "note": "Hostile creature starting its turn in your 5-foot aura makes a Charisma saving throw or subtracts 1d4 from attack rolls and saving throws until the end of your next turn (immune 1 day on success)."
      }
    ]
  },
  {
    "name": "Battlemind",
    "type": "Force",
    "level": 2,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Battle Precognition",
    "roles": [
      "Utility"
    ],
    "description": "Through the Force, you gain a limited form of telepathy that enables you to anticipate the moves of your opponents in combat. While you aren't wearing armor or wielding a shield, you gain a +2 AC bonus against melee attacks and a +3 AC bonus against ranged attacks.\n\nThis AC bonus is not applied against attacks from droids, constructs, or creatures with resistance or immunity to psychic damage.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "While unarmored and without a shield: +2 AC against melee attacks (+3 AC against ranged attacks); excludes droids, constructs, or creatures resistant/immune to psychic damage"
      ]
    },
    "activeEffects": [
      {
        "type": "acBonus",
        "value": 2,
        "when": {
          "noShield": true
        },
        "condition": "against melee attacks (+3 against ranged) while unarmored and without a shield; excludes droids, constructs, or psychic-resistant/immune creatures"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Calm Emotions",
    "type": "Force",
    "level": 2,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Sense Emotion",
    "roles": [
      "Control"
    ],
    "description": "You attempt to suppress strong emotions in a group of people. Each humanoid in a 20-foot-radius sphere centered on a point you choose within range must make a Charisma saving throw a creature can choose to fail this saving throw if it wishes. If a creature fails its saving throw, choose one of the following two effects.\n\n- You can suppress any effect causing a target to be charmed or frightened. When this power ends, any suppressed effect resumes, provided that its duration has not expired in the meantime. \n- You can make a target indifferent about creatures of your choice that it is hostile toward. This indifference ends if the target is attacked or harmed by a power or if it witnesses any of its friends being harmed. \n\nWhen the power ends, the creature becomes hostile again, unless the GM rules otherwise.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Charisma"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Coerce Mind",
    "type": "Force",
    "level": 2,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "up to 8 hours",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Affect Mind",
    "roles": [
      "Control"
    ],
    "description": "You suggest a course of activity (limited to a sentence or two) and influence with the Force a creature you can see within range that can hear and understand you.  Creatures that can't be charmed are immune to this effect. The suggestion must be worded in such a manner as to make the course of action sound reasonable. Asking the creature to harm itself automatically negates the effect of the power.\n\nThe target must make a Wisdom saving throw. On a failed save, it pursues the course of action you described to the best of its ability. The suggested course of action can continue for the entire duration. If the suggested activity can be completed in a shorter time, the power ends when the subject finishes what it was asked to do.\n\nYou can also specify conditions that will trigger a special activity during the duration. For example, you might suggest that a soldier give her speeder to the first vagrant she meets. If the condition isn't met before the power expires, the activity isn't performed.\n\nIf you or any of your companions damage the target, the power ends. This power has no effect on droids or constructs.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Wisdom"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "effects": {
      "targetDebuff": true,
      "notes": [
        "Debuff (excludes droids/constructs and creatures immune to charmed): pursues reasonable suggested course of activity (ends if damaged by you or companions)"
      ]
    }
  },
  {
    "name": "Danger Sense",
    "type": "Force",
    "level": 2,
    "alignment": "Universal",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "Self",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You put your faith in the Force, feeling out the future and seeing whether your actions will lead to fortune or ruin. The GM chooses from the following possible omens:\n- **Peace**, for results which are not dangerous\n- **Danger**, for results which are dangerous but perhaps still worth the danger\n- **Ruin**, for results which are certain to end in death or tragedy\n\nThe power doesn't take into account any possible circumstances that might change the outcome, such as the use of additional powers or the loss or gain of a companion.\n\nIf you use this power two or more times before completing your next long rest, there is a cumulative 25 percent chance for each casting after the first that you get a neutral result regardless of the actual outcome.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Dark Shear",
    "type": "Force",
    "level": 2,
    "alignment": "Dark",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "Self",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You create a weapon of imperceptible Force energy that lasts until the power ends. It counts as a simple lightweapon with which you are proficient. It deals 2d6 psychic damage, and has the finesse, light, and thrown properties (range 20/60). When you attack while within dim light or darkness, you have advantage.\n\nIf you drop the weapon or throw it, it disappears at the end of the turn. While the power lasts, you can use a bonus action to make the weapon reappear in your hand.\n\n***Force Potency.*** When you cast this power using a 3rd or 4th level force slot, the damage increases by 1d6 (3d6). At 5th or 6th level, the damage increases by 2d6 (4d6). At 7th level or higher, the damage increases by 3d6 (5d6).",
    "higherLevel": "",
    "effects": {
      "notes": [
        "Conjured finesse light thrown (20/60) weapon dealing 2d6 psychic damage (advantage in dim light/darkness)"
      ]
    },
    "activeEffects": [
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Dark Shear (2d6 psychic, finesse/light/thrown 20/60)",
          "die": "2d6",
          "damageType": "psychic",
          "finesse": true
        }
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Resummon Dark Shear",
        "cadence": "unlimited",
        "summary": "Make the dropped or thrown Dark Shear weapon reappear in your hand."
      },
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Dark Shear",
        "text": "Simple lightweapon (proficient); advantage on attacks in dim light or darkness; 3d6/4d6/5d6 at 3rd/5th/7th-level slots."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 6,
          "flat": 0,
          "damageType": "psychic",
          "scaling": {
            "mode": "upcast_tiers",
            "tiers": [
              [
                3,
                3
              ],
              [
                5,
                4
              ],
              [
                7,
                5
              ]
            ]
          }
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Darkness",
    "type": "Force",
    "level": 2,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control",
      "Utility"
    ],
    "description": "Darkness spreads from a point you choose within range to fill a 15-foot-radius sphere until the power ends. The darkness spreads around corners. A creature with darkvision can't see through this darkness, and unenhanced light can't illuminate it.\n\nIf the point you choose is on an object you are holding or one that isn't being worn or carried, the darkness comes from the object and moves with it. Completely covering the source of the darkness with an opaque object blocks the darkness.\n\nIf this power's area overlaps with light created by a 2nd-level power or lower, the light is dispelled.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Drain Vitality",
    "type": "Force",
    "level": 2,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Sap Vitality",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You draw the willpower from a creature you can see within range. Make a ranged force attack against the target. On a hit, the target takes 2d6 necrotic damage and it deals only half damage with weapon attacks that use Strength until the power ends.\n\nAt the end of each of the target's turns, it can make a Constitution saving throw against the power. On a success, the power ends.\n\n***Force Potency.*** When you cast this power using a force slot of 3rd level or higher, the damage increases by 1d6 for each slot level above 2nd.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "notes": [
        "Debuff: deal only half damage with weapon attacks that use Strength"
      ]
    },
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Drain Vitality",
        "text": "Target deals half damage with Strength-based weapon attacks until it succeeds on an end-of-turn Constitution saving throw."
      }
    ],
    "combat": {
      "delivery": "attack",
      "hasSave": true,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 6,
          "flat": 0,
          "damageType": "necrotic",
          "label": "target deals half damage with Strength weapons (end-of-turn Constitution save)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 2,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Constitution",
      "attackMode": "ranged",
      "attackKind": "force"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Constitution"
        },
        "endOnSuccess": true,
        "note": "Target repeats Constitution saving throw at the end of each of its turns, ending Drain Vitality on a success."
      }
    ]
  },
  {
    "name": "Force Barrier",
    "type": "Force",
    "level": 2,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "8 hours",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Healing",
      "Utility"
    ],
    "description": "This power bolsters your allies with toughness and resolve. Choose up to three creatures within range. Each target's hit point maximum and current hit points increase by 5 for the duration.\n\n***Force Potency.*** When you cast this power using a force slot of 3rd level or higher, a target's hit points increase by an additional 5 for each slot level above 2nd.",
    "higherLevel": "",
    "effects": {
      "maxHPBase": 5,
      "maxHPPerUpcast": 5,
      "baseLevel": 2,
      "notes": [
        "Increases maximum HP and current HP by 5 (+5/slot above 2nd) for 8 hours"
      ]
    },
    "activeEffects": [
      {
        "type": "hpMod",
        "flat": 5,
        "baseLevel": 2,
        "flatPerUpcast": 5
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "maxHP",
          "diceCount": 0,
          "dieSize": 0,
          "flat": 5,
          "damageType": "max & current HP",
          "label": "Up to 3 creatures (8 hours)",
          "scaling": {
            "mode": "upcast_flat",
            "baseLevel": 2,
            "stepLevels": 1,
            "perStepFlat": 5
          }
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 8,
      "unit": "hour"
    }
  },
  {
    "name": "Force Blind/Deafen",
    "type": "Force",
    "level": 2,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "1 minute",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "You can blind or deafen a foe. Choose one creature that you can see within range to make a Constitution saving throw. If it fails, the target is either blinded or deafened (your choice) for the duration. At the end of each of its turns, the target can make a Constitution saving throw. On a success, the power ends.\n\n***Force Potency.*** When you cast this power using a force slot of 3rd level or higher, you can target one additional creature for each slot level above 2nd.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "choiceKind": "blindOrDeafen",
      "notes": [
        "Debuff: Blinded or Deafened (Constitution saving throw at end of each turn; +1 target per slot above 2nd)"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Constitution"
    },
    "source": "Player's Handbook",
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
          "ability": "Constitution"
        },
        "endOnSuccess": true,
        "note": "Target repeats Constitution saving throw at the end of each of its turns, ending the blinded or deafened condition on a success."
      }
    ]
  },
  {
    "name": "Force Blur",
    "type": "Force",
    "level": 2,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Force Mask",
    "roles": [
      "Utility"
    ],
    "description": "You use the Force to weave an illusion that blurs your form, shifting and wavering to all who can see you. For the duration, any creature has disadvantage on attack rolls against you. An attacker is immune to this effect if it doesn't rely on sight, as with blindsight, or can see through illusions, as with truesight.",
    "higherLevel": "",
    "effects": {
      "incomingDisadvantage": true,
      "notes": [
        "Attackers relying on sight have disadvantage against you"
      ]
    },
    "activeEffects": [
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Force Blur: attackers relying on sight have disadvantage on attack rolls against you (blindsight/truesight immune)"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Force Camouflage",
    "type": "Force",
    "level": 2,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You become invisible until the power ends. Anything you are wearing or carrying is invisible as long as it is on your person. The power ends if you attack, cast a power, or otherwise take a hostile action.",
    "higherLevel": "",
    "effects": {
      "appliesConditions": [
        "Invisible"
      ],
      "notes": [
        "Invisible until you attack or cast a power"
      ]
    },
    "activeEffects": [
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Force Camouflage: invisible (you and carried gear); ends on attack, casting, or hostile action"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Force Concealment",
    "type": "Force",
    "level": 2,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "24 hours",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You shroud or alter the aura of a creature or object you touch so that Force powers reveal false information about it. The target can be a willing creature or an object that isn't being carried or worn by another creature.\n\nWhen you cast the power, choose one or both of the following effects. The effect lasts for the duration. If you cast this power on the same creature or object every day for 30 days, placing the same effect on it each time, the effect lasts until it is dispelled.\n\n***False Aura.*** You change the way the target appears to powers and Force-based enhanced effects, such as *sense force*, that detects the presence of the Force. You can make a Force-based unenhanced object or creature appear enhanced and to radiate a Force aura, or a Force-based enhanced object or creature appear unenhanced and to radiate no Force aura. When you use this effect on an object, you can make the false aura apparent to any creature that handles the item.\n\n***Cloak.*** You can change the way the target's affinity in the Force appears to the *force sight* power. For example, a Sith Lord with great power in the dark side of the Force can appear instead to have very little strength in the Force, with an affinity towards the light side.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Force Concealment",
        "text": "False Aura fools Sense Force; Cloak alters Force alignment/strength seen by Force Sight (24 hrs; permanent after 30 daily casts)."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 24,
      "unit": "hour"
    }
  },
  {
    "name": "Force Confusion",
    "type": "Force",
    "level": 2,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "One humanoid of your choice that you can see within range must succeed on a Wisdom saving throw or become charmed by you for the duration. The \n\ncharmed target must use its action before moving on each of its turns to make a melee attack against a creature other than itself that you mentally choose.\n\nThe target can act normally on its turn if you choose no creature or if none are within its reach.\n\nOn your subsequent turns, you must use your action to maintain control over the target, or the power ends. Also, the target can make a Wisdom saving throw at the end of each of its turns. On a success, the power ends.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Wisdom"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Wisdom"
        },
        "endOnSuccess": true,
        "note": "Target repeats Wisdom saving throw at the end of each of its turns, ending the power on a success."
      }
    ],
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Charmed"
      ],
      "notes": [
        "Debuff (humanoid): Charmed; uses action before moving to make a melee attack against your chosen creature (your action to maintain; Wisdom saving throw at end of each turn)"
      ]
    }
  },
  {
    "name": "Force Enlightenment",
    "type": "Force",
    "level": 2,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Guidance",
    "roles": [
      "Utility"
    ],
    "description": "You touch a creature and enhance it with the Force. Choose one of the following effects; the target gains that effect until the power ends.\n- ***Strength.*** The target has advantage on Strength checks, and his or her carrying capacity doubles.\n- ***Dexterity.*** The target has advantage on Dexterity checks. It also doesn't take damage from falling 20 feet or less if it isn't incapacitated.\n- ***Endurance.*** The target has advantage on Constitution checks. It also gains 2d6 temporary hit points, which are lost when the power ends.\n- ***Cunning.*** The target has advantage on Intelligence checks.\n- ***Wisdom.*** The target has advantage on Wisdom checks.\n- ***Splendor.*** The target has advantage on Charisma checks.\n\nThis power has no effect on droids or constructs.\n\n***Force Potency.*** When you cast this power using a force slot of 3rd level or higher, you can target one additional creature for each slot level above 2nd.",
    "higherLevel": "",
    "effects": {
      "choiceKind": "forceEnlightenment",
      "notes": [
        "Advantage on chosen ability checks + secondary bonus (carry ×2, no 20ft fall damage, or 2d6 temporary HP)"
      ]
    },
    "activeEffects": [
      {
        "type": "conditionalCheckMod",
        "ability": "Strength",
        "mode": "advantage",
        "when": {
          "choicePrefix": "Strength"
        }
      },
      {
        "type": "sizeMod",
        "carryMultiplier": 2,
        "when": {
          "choicePrefix": "Strength"
        }
      },
      {
        "type": "conditionalCheckMod",
        "ability": "Dexterity",
        "mode": "advantage",
        "when": {
          "choicePrefix": "Dexterity"
        }
      },
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "No damage from falling 20 ft or less while not incapacitated (Force Enlightenment: Dexterity)",
        "when": {
          "choicePrefix": "Dexterity",
          "notConditions": [
            "Incapacitated"
          ]
        }
      },
      {
        "type": "conditionalCheckMod",
        "ability": "Constitution",
        "mode": "advantage",
        "when": {
          "choicePrefix": "Constitution"
        }
      },
      {
        "type": "hpMod",
        "tempHPFormula": "2d6 (ends when power ends)",
        "when": {
          "choicePrefix": "Constitution"
        },
        "tempHPDiceCount": 2,
        "tempHPDieSize": 6
      },
      {
        "type": "conditionalCheckMod",
        "ability": "Intelligence",
        "mode": "advantage",
        "when": {
          "choicePrefix": "Intelligence"
        }
      },
      {
        "type": "conditionalCheckMod",
        "ability": "Wisdom",
        "mode": "advantage",
        "when": {
          "choicePrefix": "Wisdom"
        }
      },
      {
        "type": "conditionalCheckMod",
        "ability": "Charisma",
        "mode": "advantage",
        "when": {
          "choicePrefix": "Charisma"
        }
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "tempHP",
          "diceCount": 2,
          "dieSize": 6,
          "flat": 0,
          "label": "2d6 temporary HP (Endurance)"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Force Sight",
    "type": "Force",
    "level": 2,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Sense Force",
    "roles": [
      "Utility"
    ],
    "description": "You shift your vision to see through use of the Force; colors fade and inanimate objects appear as shades of gray. For the duration, you gain the following benefits.\n- Living things glow with the power of the Force. Those with an affinity for the light side glow blue, those with an affinity for the dark side glow red, and those with no attunement to either side of the Force glow yellow. How bright they glow is determined by how strong their connection to the Force is.\n- You gain blindsight to 30 feet.\n- You have advantage on Wisdom (Perception) checks that rely on sight against living targets within 30 feet.",
    "higherLevel": "",
    "effects": {
      "senses": [
        "Blindsight 30 ft"
      ],
      "notes": [
        "Living things glow by Force alignment; advantage on sight Perception against living targets within 30 ft"
      ]
    },
    "activeEffects": [
      {
        "type": "sense",
        "kind": "blindsight",
        "range": 30
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "relying on sight against living targets within 30 ft (Force Sight)"
      },
      {
        "type": "contextualNote",
        "surface": "skills",
        "skills": [
          "Perception"
        ],
        "title": "Force Sight",
        "text": "Living things glow by Force alignment (blue light, red dark, yellow unattuned); brightness reflects Force connection."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Force Throw",
    "type": "Force",
    "level": 2,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "90 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Force Push/Pull",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You use the Force to move a Large or smaller creature or object not being worn or carried within \n\nrange. The target must make a Strength saving throw. An object automatically fails this saving throw. On a failed save, the creature or object moves a number of feet in a direction of your choice based on its size. A Tiny creature or object can be moved up to 90 feet, a Small creature or object can be moved up to 60 feet, a Medium creature or object can be moved up to 30 feet, and a Large creature or object can be moved up to 10 feet. If at the end of this movement the creature or object strikes another creature or object, they both take 2d8 force damage.\n\n***Force Potency.*** When you cast this power using a force slot of 3rd level or higher, the range you can throw a creature or object increases by 10 feet, to a maximum of 90 feet, and the power's damage increases by 1d8.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 8,
          "flat": 0,
          "damageType": "force",
          "label": "on collision (both targets; +10 ft throw/slot, max 90 ft)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 2,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Strength",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Force Vision",
    "type": "Force",
    "level": 2,
    "alignment": "Universal",
    "castingPeriod": "Minute",
    "castingPeriodText": "1 minute",
    "range": "60 feet",
    "duration": "1 hour",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You receive a vision of the future through the Force, giving you or one willing creature you can see within range a chance to change fate. When the chosen creature makes an ability check, an attack roll, or a saving throw before the power ends, it can dismiss this power on itself to roll an additional d20 and choose which of the d20s to use. Alternatively, when an attack roll is made against the chosen creature, it can dismiss this power on itself to roll a d20 and choose which of the d20s to use, the one it rolled or the one the attacker rolled. \n\nIf the original d20 roll has advantage or disadvantage, the creature rolls the additional d20 after advantage or disadvantage has been applied to the original roll.\n\n***Force Potency.*** When you cast this power using a force slot of 3rd level or higher, you can target one additional creature for each slot level above 2nd.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "rerollRule",
        "scope": "d20",
        "trigger": "dismiss",
        "condition": "Dismiss Force Vision to roll an additional d20 on an ability check, attack, save, or incoming attack and choose which to use"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "hour"
    }
  },
  {
    "name": "Hallucination",
    "type": "Force",
    "level": 2,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control",
      "Utility"
    ],
    "description": "You craft a dangerous illusion in the mind of a creature that you can see within range. The target must make a Wisdom saving throw. On a failed save, you create a phantasmal object, creature, or other visible phenomenon of your choice that is no larger than a 10-foot cube and that is perceivable only to the target for the duration. This power has no effect on droids or constructs.\n\nThe hallucination includes sound, temperature, and other stimuli, also evident only to the creature.\n\nThe target can use its action to examine the hallucination with an Intelligence (Investigation) check against your force power save DC. If the check succeeds, the target realizes that the hallucination is an illusion, and the power ends.\n\nWhile a target is affected by the power, the target treats the hallucination as if it were real. The target rationalizes any illogical outcomes from interacting with the hallucination. For example, a target attempting to walk across a phantasmal bridge that spans a chasm falls once it steps onto the bridge. If the target survives the fall, it still believes that the bridge exists and comes up with some other explanation for its fall - it was pushed, it slipped, or a strong wind might have knocked it off.\n\nAn affected target is so convinced of the hallucination's reality that it can even take damage from the illusion. A hallucination created to appear as a creature can attack the target. Similarly, a hallucination created to appear as fire, a pool of acid, or lava can burn the target. Each round on your turn, the hallucination can deal 1d6 psychic damage to the target if it is in the hallucination's area or within 5 feet of the hallucination, provided that the illusion is of a creature or hazard that could logically deal damage, such as by attacking. The target perceives the damage as a type appropriate to the illusion.\n\n***Force Potency.*** When you cast this power using a force power slot of 3rd level or higher, the range increases by 20 feet, the image dimensions increase by 5 feet, and you can target one additional creature for every two slot levels above 2nd.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "psychic",
          "label": "once per round on your turn if in/within 5 ft of damaging illusion (10-ft cube; +20 ft range, +5 ft cube, +1 target per 2 slots above 2nd)"
        }
      ],
      "saveAbility": "Wisdom",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "startOfTurn",
        "actor": "source",
        "kind": "damage",
        "formula": "1d6",
        "note": "Once per round on your turn, a damaging hallucination can deal 1d6 psychic damage to a target in its area or within 5 feet (target can use its action for an Intelligence (Investigation) check vs your Force save DC to end)."
      }
    ]
  },
  {
    "name": "Improved Force Intuition",
    "type": "Force",
    "level": 2,
    "alignment": "Universal",
    "castingPeriod": "Reaction",
    "castingPeriodText": "1 reaction, which you take when you would roll initiative",
    "range": "Self",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Force Intuition",
    "roles": [
      "Utility",
      "Mobility"
    ],
    "description": "You make your initiative check at advantage, and gain a +2 bonus to AC until the power ends. In addition, until the end of your first turn in the combat, your speed increases by 10 feet and you add 1d4 to your attack rolls. This power ends early if you fail a saving throw or are hit by an attack.",
    "higherLevel": "",
    "effects": {
      "acBonus": 2,
      "notes": [
        "Advantage on initiative; +10 ft speed and +1d4 attacks on first turn"
      ]
    },
    "activeEffects": [
      {
        "type": "initiativeMod",
        "advantage": true
      },
      {
        "type": "acBonus",
        "value": 2
      },
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Improved Force Intuition",
        "text": "Until end of first turn: +10 ft speed and +1d4 to attack rolls (power ends early if you fail a save or are hit)."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "concentration"
    },
    "reactionKind": "standard",
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "self",
        "kind": "prompt",
        "note": "First-turn +10 ft speed and +1d4 to attack rolls expire at the end of your first turn; +2 AC continues until concentration ends, you fail a saving throw, or you are hit by an attack."
      }
    ]
  },
  {
    "name": "Improved Pyrokinesis",
    "type": "Force",
    "level": 2,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Pyrokinesis",
    "roles": [
      "Damage"
    ],
    "description": "A line of roaring Force-enhanced flame 30 feet long and 5 feet wide emanates from you in a direction you choose. Each creature in the line must make a Dexterity saving throw. A creature takes 3d8 energy damage on a failed save, or half as much damage on a successful one.\n\n***Force Potency.*** When you cast this power using a force slot of 3rd level or higher, the damage increases by 1d8 for each slot level above 2nd.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 3,
          "dieSize": 8,
          "flat": 0,
          "damageType": "energy",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 2,
            "stepLevels": 1,
            "perStepDice": 1
          },
          "label": "30-ft × 5-ft line"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Improved Saber Throw",
    "type": "Force",
    "level": 2,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Saber Throw",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "As a part of the action used to cast this power, you must make a ranged force attack with a lightweapon or vibroweapon against one target within the power's range, otherwise the power fails. On a hit, the target takes 2d8 damage of the same type as the weapon's damage and must make a Constitution saving throw. On a failed save, the target gains 1 slowed level until the end of its next turn and the weapon then immediately returns to your hand. The next attack made against the target that hits it before the end of the target's next turn deals an additional 1d10 force damage. On a successful save, the target takes half as much additional force damage on the next attack that hits it, and suffers no additional effect. The weapon then immediately returns to your hand.\n\n***Force Potency.*** When you cast this power using a force slot of 3rd level or higher, the force damage increases by 1d10 for each slot level above 2nd.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": true,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 8,
          "flat": 0,
          "damageType": "weapon",
          "label": "on hit (light-/vibroweapon returns)"
        },
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 10,
          "flat": 0,
          "damageType": "force",
          "label": "next hit before end of target's next turn (Constitution save half & no slowed)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 2,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "half",
      "attackMode": "ranged",
      "attackKind": "force"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Kinetite",
    "type": "Force",
    "level": 2,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Sustained Lightning",
    "roles": [
      "Damage"
    ],
    "description": "A 5-foot-diameter sphere of compressed lightning appears in an unoccupied space of your choice within range and lasts for the duration. Any creature that ends its turn within 5 feet of the sphere must make a Dexterity saving throw. The creature takes 2d6 lightning damage on a failed save, or half as much damage on a successful one.\n\nAs a bonus action, you can move the sphere up to 30 feet. If you ram the sphere into a creature, that creature must make a Dexterity saving throw, taking 2d6 kinetic damage on a failed save or half as much damage on a successful one, and the sphere stops moving this turn.\n\nWhen you move the sphere, you can direct it over barriers up to 5 feet tall and jump it across pits up to 10 feet wide. The sphere ignites flammable objects not being worn or carried, and it sheds bright light in a 20-foot radius and dim light for an additional 20 feet.\n\n***Force Potency.*** When you cast this power with a force slot of 3rd level or higher, both the lightning and kinetic damage increase by 1d6 for each slot level above 2nd.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Move Kinetite",
        "cadence": "unlimited",
        "summary": "Move the sphere up to 30 ft (20/20 ft light); ram a creature for 2d6 kinetic (+1d6/slot above 2nd, Dexterity save half)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 6,
          "flat": 0,
          "damageType": "lightning",
          "label": "end of turn within 5 ft",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 2,
            "stepLevels": 1,
            "perStepDice": 1
          }
        },
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 6,
          "flat": 0,
          "damageType": "kinetic",
          "label": "bonus action ram",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 2,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "save": {
          "ability": "Dexterity"
        },
        "formula": "2d6",
        "note": "Creature ending its turn within 5 ft of the sphere makes a Dexterity saving throw or takes 2d6 lightning damage (+1d6/slot above 2nd; half on success)."
      }
    ]
  },
  {
    "name": "Locate Object",
    "type": "Force",
    "level": 2,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "Describe or name an object. You sense the direction to the object's location, as long as its within 1000 feet of you. If the object is in motion, you know the direction of its movement. The power can locate a specific object known to you, as long as you have seen it while within 30 feet of it. Alternatively, the power can locate the nearest object of a particular kind. This power can't locate an object if any thickness of lead blocks a direct path between you and the object.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "skills",
        "title": "Locate Object",
        "text": "Sense direction (and movement) of named object or nearest of kind within 1,000 ft (blocked by lead)."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Mind Spike",
    "type": "Force",
    "level": 2,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Utility"
    ],
    "description": "Choose one creature you can see. The target must make a Wisdom saving throw. A creature takes 3d8 psychic damage on a failed save, or half as much damage on a successful one. Additionally, on a failed save, you always know the target's location, but only while the two of you are on the same planet. The target can't become hidden from you, and if it's invisible, it gains no benefits from this condition against you. This power has no effect on droids or constructs.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Mind Spike",
        "text": "Failed save: you always know the target's location while on the same planet; target cannot become hidden from you and gains no benefit from invisibility against you (no effect on droids or constructs)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 3,
          "dieSize": 8,
          "flat": 0,
          "damageType": "psychic",
          "label": "no effect on droids/constructs; tracks target on fail"
        }
      ],
      "saveAbility": "Wisdom",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Phasewalk",
    "type": "Force",
    "level": 2,
    "alignment": "Universal",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "Self",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Mobility"
    ],
    "description": "You teleport up to 30 feet to an unoccupied space that you can see.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Probe Mind",
    "type": "Force",
    "level": 2,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Sense Emotion",
    "roles": [
      "Utility"
    ],
    "description": "For the duration, you can read the thoughts of certain creatures. When you cast the power and as your action on each turn until the power ends, you can focus your mind on any one creature that you can see within 30 feet of you. If the creature you choose has an Intelligence of 3 or lower or doesn’t speak any language, the creature is unaffected. \n\nYou initially learn the surface thoughts of the creature—what is most on its mind in that moment. As an action, you can either shift your attention to another creature’s thoughts or attempt to probe deeper into the same creature’s mind. If you probe deeper, the target must make a Wisdom saving throw. If it fails, it takes 1d6 psychic damage as you gain insight into its reasoning (if any), its emotional state, and something that looms large in its mind (such as something it worries over, loves, or hates). If it succeeds, the power ends. Either way, the target knows that you are probing into its mind, and unless you shift your attention to another creature’s thoughts, the creature can use its action on its turn to make an Intelligence check contested by your forcecasting ability check; if it succeeds, the power ends.\n\nOn subsequent turns after probing deeper, you can use your action to deal 1d6 psychic damage to the target automatically.\n\nQuestions verbally directed at the target creature naturally shape the course of its thoughts, so this power is particularly effective as part of an interrogation.\n\nYou can also use this power to detect the presence of thinking creatures you can’t see. When you cast the power or as your action during the duration, you can search for thoughts within 30 feet of you. The power can penetrate barriers. You can’t detect a creature with an Intelligence of 3 or lower or one that doesn’t speak any language. \n\nOnce you detect the presence of a creature in this way, you can read its thoughts for the rest of the duration as described above, even if you can’t see it, but it must still be within range.\n\nThis power has no effect on droids or constructs.\n\n***Force Potency.*** When you cast this power using a force slot of 3rd level or higher, the initial psychic damage a target takes the first time you probe deeper into its mind increases by 1d6 for each slot level above 2nd.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Probe Mind",
        "cadence": "oncePerTurn",
        "summary": "Read surface thoughts of a creature within 30 feet (Intelligence 4+, speaks a language), search for unseen thoughts within 30 feet, probe deeper (Wisdom saving throw or 1d6 psychic damage, +1d6 per slot above 2nd), or automatically deal 1d6 psychic damage on subsequent turns after probing deeper."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "psychic",
          "label": "initial deep probe",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 2,
            "stepLevels": 1,
            "perStepDice": 1
          }
        },
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "psychic",
          "label": "subsequent turns (auto)"
        }
      ],
      "saveAbility": "Wisdom",
      "saveEffect": "none"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Pull Earthward",
    "type": "Force",
    "level": 2,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "300 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Force Propel",
    "roles": [
      "Control"
    ],
    "description": "Choose one creature you can see within range. The target must succeed on a Strength saving throw or its flying speed (if any) is reduced to 0 feet for the power’s duration. An airborne creature affected by this power descends at 60 feet per round until it reaches the ground or the power ends.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "flySpeedZero": true,
      "notes": [
        "Debuff: flying speed reduced to 0 feet; airborne target descends 60 feet per round"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Strength"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Rescue",
    "type": "Force",
    "level": 2,
    "alignment": "Universal",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "30 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Mobility",
      "Utility"
    ],
    "description": "You pull one willing ally you can see within 30 feet of you to an unoccupied space within 5 feet of you. The target must use their reaction to accept the pull.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Restoration",
    "type": "Force",
    "level": 2,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Healing"
    ],
    "description": "You touch a creature and end either one disease or one condition afflicting it. The condition can be blinded, deafened, paralyzed, or poisoned. This power has no effect on droids or constructs.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Saber Strike",
    "type": "Force",
    "level": 2,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Saber Assault",
    "roles": [
      "Damage",
      "Mobility"
    ],
    "description": "As part of the action used to cast the power, you can move up to your speed and make one melee weapon attack. On a hit, the attack deals an extra 1d10 damage of the weapon's type. In addition, if you hit with the attack, the target must succeed on a Strength saving throw or be knocked prone.\n\n***Force Potency.*** When you cast this power using a force slot of 4th level or higher, the bonus weapon damage increases by 1d10 for every two slot levels above 2nd.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "weapon_attack",
      "hasSave": true,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 10,
          "flat": 0,
          "damageType": "weapon",
          "label": "extra weapon damage (Strength save or Prone)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 2,
            "stepLevels": 2,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Strength",
      "attackMode": "melee",
      "attackKind": "weapon"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Sense Shatterpoint",
    "type": "Force",
    "level": 2,
    "alignment": "Universal",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "30 feet",
    "duration": "up to 1 round",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Battle Insight",
    "roles": [
      "Utility"
    ],
    "description": "You seek deeper insight into the defenses of a creature you can see within range. Until the end of your next turn, you have advantage on your next two attack rolls against the target.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Sense Shatterpoint",
        "text": "Advantage on your next two attack rolls against the target before the end of your next turn."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "endOfOwnNextTurn"
    }
  },
  {
    "name": "Stun",
    "type": "Force",
    "level": 2,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "Choose a humanoid that you can see within range. The target must succeed on a Wisdom saving throw or be paralyzed for the duration. At the end of each of its turns, the target can make another Wisdom saving throw. On a success, the power ends on the target.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Paralyzed"
      ],
      "notes": [
        "Debuff (humanoid): Paralyzed (Wisdom saving throw at end of each turn)"
      ]
    },
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Stun",
        "text": "Target humanoid debuff (Wisdom saving throw): Paralyzed for duration (repeat Wisdom saving throw at end of each turn)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Wisdom"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Wisdom"
        },
        "endOnSuccess": true,
        "note": "Paralyzed target repeats Wisdom saving throw at the end of each of its turns, ending the power on a success."
      }
    ]
  },
  {
    "name": "Stun Droid",
    "type": "Force",
    "level": 2,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "Choose a droid or construct that you can see within range. The target must succeed on a Constitution saving throw or be paralyzed for the duration. At the beginning of each of its turns, the target takes energy damage equal to your forcecasting ability modifier. At the end of each of its turns, the target can make another Constitution saving throw. On a success, the power ends on the target.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Paralyzed"
      ],
      "notes": [
        "Debuff (droid/construct): Paralyzed; takes energy damage equal to forcecasting modifier at start of each turn (Constitution saving throw at end of each turn)"
      ]
    },
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Stun Droid",
        "text": "Target droid or construct debuff (Constitution saving throw): Paralyzed and takes energy damage equal to your forcecasting ability modifier at the start of each turn (repeat Constitution saving throw at end of each turn)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 0,
          "flat": 0,
          "addCastingMod": true,
          "damageType": "energy",
          "label": "start of target's turn (droids/constructs only)"
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "damage",
        "formula": "{forceMod}",
        "note": "Paralyzed droid or construct takes energy damage equal to your forcecasting ability modifier at the start of each of its turns."
      },
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Constitution"
        },
        "endOnSuccess": true,
        "note": "Paralyzed target repeats Constitution saving throw at the end of each of its turns, ending the power on a success."
      }
    ]
  },
  {
    "name": "Vitality Shield",
    "type": "Force",
    "level": 2,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "1 hour",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "Force Body",
    "roles": [
      "Healing",
      "Utility"
    ],
    "description": "You siphon some of your own vitality to create a barrier in the Force around yourself. You take 2d8 true damage, and gain a number of temporary hit points equal to twice the amount of damage you took. If this damage would reduce your hit points to 0, the power fails. While you have these temporary hit points, you have advantage on Strength, Dexterity and Constitution saving throws. Any remaining temporary hit points are lost when this power ends.\n\n***Force Potency.*** When you cast this power using a force slot of 3rd level or higher, the true damage increases by 1d8 for each slot level above 2nd.",
    "higherLevel": "",
    "effects": {
      "strDexConSaveAdvWhileTemp": true,
      "notes": [
        "Take 2d8 true damage (+1d8/slot above 2nd) to gain 2× temporary HP; advantage on Strength, Dexterity, and Constitution saves while temporary HP lasts"
      ]
    },
    "activeEffects": [
      {
        "type": "saveMod",
        "abilities": [
          "Strength",
          "Dexterity",
          "Constitution"
        ],
        "mode": "advantage",
        "condition": "while you have Vitality Shield temporary HP"
      },
      {
        "type": "hpMod",
        "tempHPGrantKind": "selfDamageMultiplier",
        "selfDamageDiceCount": 2,
        "selfDamageDieSize": 8,
        "selfDamageDicePerUpcast": 1,
        "baseLevel": 2,
        "tempHPMultiplier": 2,
        "failAtZeroHP": true
      },
      {
        "type": "contextualNote",
        "surface": "defenses",
        "text": "Take 2d8 true damage (+1d8/slot above 2nd) to gain twice that amount as temporary HP for 1 hour."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 8,
          "flat": 0,
          "damageType": "true",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 2,
            "stepLevels": 1,
            "perStepDice": 1
          },
          "label": "Self true damage (gain 2× as temporary HP)"
        }
      ]
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "hour"
    }
  },
  {
    "name": "Wakefulness",
    "type": "Force",
    "level": 2,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 8 hours",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Breath Control",
    "roles": [
      "Utility"
    ],
    "description": "You use the Force to control your body's functions. For the duration, you gain the following benefits:\n\n- You ignore the effects of any levels of exhaustion you have. \n- You do not need to eat, drink, or sleep. You can't be forced to sleep by any means. To gain the benefits of a long rest, you can spend all 8 hours doing light activity, such as reading and keeping watch. \n\nIf you still have any levels of exhaustion when this power ends, you must make a DC 15 Constitution saving throw. On a failed save, you gain one additional level of exhaustion.",
    "higherLevel": "",
    "effects": {
      "ignoreExhaustion": true,
      "notes": [
        "Ignore all effects of exhaustion levels while active; no need to eat, drink, or sleep (cannot be forced to sleep); 8 hours of light activity suffices for a long rest; DC 15 Constitution saving throw when power ends if exhausted (+1 level on failure)"
      ]
    },
    "activeEffects": [
      {
        "type": "conditionImmunity",
        "condition": "Exhaustion",
        "mode": "immune"
      },
      {
        "type": "biologyRule",
        "kind": "noSleep",
        "note": "Wakefulness: no need to eat, drink, or sleep; cannot be forced to sleep; 8 hours of light activity suffices for a long rest."
      },
      {
        "type": "contextualNote",
        "surface": "rests",
        "title": "Wakefulness",
        "text": "Ignore exhaustion effects; no need to eat, drink, or sleep (cannot be forced to sleep); 8 hours of light activity suffices for a long rest. If you still have any levels of exhaustion when this power ends, make a DC 15 Constitution saving throw or gain 1 additional level of exhaustion."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Art of Movement",
    "type": "Force",
    "level": 3,
    "alignment": "Universal",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "Self",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Instinctive Movement",
    "roles": [
      "Mobility",
      "Utility"
    ],
    "description": "By letting the Force flow through you, you move with preternatural grace, leaping onto or over tall obstacles that impede others. Until the power ends, you gain the following benefits:\n- Your speed increases by 10 feet.\n- You have resistance to damage from falling.\n- Your jumping distance is tripled.\n- You gain a climbing speed equal to your walking speed, and you can move up, down, and across vertical surfaces and upside down along ceilings, while leaving your hands free. If you are on a vertical surface when you end your turn and are not using your hands to climb, you immediately fall unless you have some other means of remaining there.\n- Your movement is unaffected by difficult terrain or squeezing.\n- You ignore the effects of slowed levels under 3.\n\nOnce before the power ends, you can give yourself advantage on one weapon attack roll on your turn. That attack deals an extra 1d10 force damage on a hit. Whether you hit or miss, you gain a flying speed equal to your walking speed until the end of that turn.",
    "higherLevel": "",
    "effects": {
      "speedBonus": 10,
      "resistances": [
        "falling"
      ],
      "notes": [
        "Acrobatic wall/obstacle traversal for up to 10 minutes"
      ]
    },
    "activeEffects": [
      {
        "type": "speed",
        "mode": "walk",
        "bonus": 10,
        "jumpMultiplier": 3,
        "ignoreDifficultTerrain": true
      },
      {
        "type": "speed",
        "mode": "climb",
        "equalsWalk": true
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "falling"
      },
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Art of Movement: climb vertical surfaces and ceilings hands-free; ignore difficult terrain, squeezing, and slowed levels under 3"
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Art of Movement Strike",
        "cadence": "oncePerTurn",
        "summary": "Once before the power ends: gain advantage on one weapon attack (+1d10 force on hit) and flying speed equal to walking speed until the end of that turn."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 10,
          "flat": 0,
          "damageType": "force"
        }
      ]
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "self",
        "kind": "prompt",
        "note": "If on a vertical surface without using your hands to climb, you fall unless you have another means of remaining there."
      }
    ]
  },
  {
    "name": "Aura of Vigor",
    "type": "Force",
    "level": 3,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (30-foot radius)",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Valor",
    "roles": [
      "Damage",
      "Utility"
    ],
    "description": "Envigorating energy radiates from you in a 30-foot radius. Until the power ends, the aura moves with you, centered on you. Each nonhostile creature in the aura (including you) deals an extra 1d4 damage with weapon attacks.",
    "higherLevel": "",
    "effects": {
      "weaponDamageDice": "+1d4",
      "notes": [
        "30-ft aura: +1d4 damage on weapon attacks"
      ]
    },
    "activeEffects": [
      {
        "type": "attackDamageMod",
        "scope": "weapon",
        "extraDice": "1d4"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 0,
          "damageType": "weapon",
          "label": "extra per weapon hit (30-ft aura)"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Beacon of Hope",
    "type": "Force",
    "level": 3,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Heroism",
    "roles": [
      "Healing",
      "Utility"
    ],
    "description": "This power bestows hope and vitality. Choose any number of creatures within range. For the duration, each target has advantage on Wisdom saving throws and death saving throws, and regains the maximum number of hit points possible from any healing.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "Advantage on Wisdom saves and death saves; regain maximum hit points from any healing"
      ]
    },
    "activeEffects": [
      {
        "type": "saveMod",
        "abilities": [
          "Wisdom"
        ],
        "mode": "advantage"
      },
      {
        "type": "contextualNote",
        "surface": "saves",
        "title": "Beacon of Hope",
        "text": "Advantage on death saving throws."
      },
      {
        "type": "hpMod",
        "healingMod": "Regain maximum HP possible from any healing"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Bestow Curse",
    "type": "Force",
    "level": 3,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Curse",
    "roles": [
      "Control",
      "Damage"
    ],
    "description": "You touch a creature, and that creature must succeed on a Wisdom saving throw or become cursed for the duration of the power. When you cast this power, choose the nature of the curse from the following options:\n- Choose one ability score. While cursed, the target has disadvantage on ability checks and saving throws made with that ability score.\n- While cursed, the target has disadvantage on attack rolls against you.\n- While cursed, the target must make a Wisdom saving throw at the start of each of its turns. lf it fails, it wastes its action that turn doing nothing.\n- While the target is cursed, your attacks and powers deal an extra 1d8 necrotic damage to the target.\n\nA remove curse power ends this effect. At the GM's discretion, you may choose an alternative curse effect, but it should be no more powerful than those described above. The GM has final say on such a curse's effect. This power has no effect on droids or constructs.\n\n***Force Potency.*** If you cast this power using a force slot of 4th level or higher, the duration is concentration, up to 10 minutes. If you use a force slot of 5th Level or higher, the duration is 8 hours. If you use a force slot of 7th level or higher, the duration is 24 hours. If you use a 9th level force slot, the power lasts until it is dispelled. Using a force slot of 5th Level or higher grants a duration that doesn't require concentration.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "choiceKind": "bestowCurse",
      "notes": [
        "Debuff (no droids/constructs): chosen curse effect (disadvantage on chosen ability checks and saving throws, attack disadvantage against caster, Wisdom saving throw at start of turn or lose action, or +1d8 necrotic from caster's attacks and powers; 5th-level+ slot removes concentration)"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "necrotic",
          "label": "extra damage if +1d8 necrotic curse chosen"
        }
      ],
      "saveAbility": "Wisdom",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "prompt",
        "save": {
          "ability": "Wisdom"
        },
        "note": "If the lose-action curse was chosen, the cursed target makes a Wisdom saving throw at the start of each of its turns or wastes its action doing nothing."
      }
    ]
  },
  {
    "name": "Call Lightning",
    "type": "Force",
    "level": 3,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "As you align yourself with nature through the Force, a 10-foot tall, 60-foot radius storm cloud cylinder appears, centered on a point you can see within range above you, with you as the center point. The power fails if your location can't accommodate the cloud's size or height. When you cast the power, choose a point under the cloud for lightning to strike. Each creature within 5 feet must make a Dexterity save, taking 3d10 lightning damage on a fail and half on a success. While the power persists, you can use your action to call lightning to a point in range again.\n\nIf you're outdoors and in a storm, the power gives you control of the storm rather than creating a new one. The lightning damage also increases by 1d10.\n\n***Force Potency.*** When you cast this power using a force slot of 4th level or higher, the damage increases by 1d10 for each slot level above 3rd.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Call Lightning",
        "cadence": "oncePerTurn",
        "summary": "Strike a point under the storm cloud within 120 ft (5-ft radius, Dexterity save for half): 3d10 lightning (+1d10 outdoors in a storm, +1d10/slot above 3rd)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 3,
          "dieSize": 10,
          "flat": 0,
          "damageType": "lightning",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 3,
            "stepLevels": 1,
            "perStepDice": 1
          },
          "label": "5-ft radius (+1d10 outdoors in a storm)"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Choke",
    "type": "Force",
    "level": 3,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You make a constricting gesture at a creature within range. The target must make a Constitution saving throw. On a failed save target takes 5d8 force damage and is restrained until the end of your next turn. On a successful save, the target takes half as much damage and is not restrained.\n\nYou can use a bonus action while the target is restrained to move the target up to 5 feet in any direction.\n\n***Force Potency.*** When you cast this power using a force slot of 4th level or higher, the damage increases by 1d8 for each slot level above 3rd.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Choke: Move Target",
        "cadence": "unlimited",
        "summary": "Bonus action while the target is restrained by Choke (until end of your next turn): move the target up to 5 feet in any direction."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 5,
          "dieSize": 8,
          "flat": 0,
          "damageType": "force",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 3,
            "stepLevels": 1,
            "perStepDice": 1
          },
          "label": "restrained until end of your next turn (bonus action: move 5 ft)"
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "endOfOwnNextTurn"
    }
  },
  {
    "name": "Convulsion",
    "type": "Force",
    "level": 3,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Tremor",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "Choose a point you can see on the ground within range. A fountain of churned earth and stone erupts in a 20-foot cube centered on that point. Each creature in that area must make a Dexterity saving throw. A creature takes 3d12 kinetic damage on a failed save, or half as much damage on a successful one. Additionally, the ground in that area becomes difficult terrain until cleared. Each 5-foot-square portion of the area requires at least 1 minute to clear by hand.\n\n***Force Potency.*** When you cast this power using a force slot of 4th level or higher, the damage increases by 1d12 for each slot level above 3rd.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 3,
          "dieSize": 12,
          "flat": 0,
          "damageType": "kinetic",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 3,
            "stepLevels": 1,
            "perStepDice": 1
          },
          "label": "20-ft cube; creates difficult terrain"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Dark Aura",
    "type": "Force",
    "level": 3,
    "alignment": "Dark",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "Self",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Hex",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You manifest a mantle of malevolent dark side energy for the duration.\n\nUntil the power ends, any attack you make deals an extra 1d8 necrotic damage when you hit a creature within 10 feet of you. Any creature that takes this damage can't regain hit points until the start of your next turn.\n\nAdditionally, any creature of your choice that you can see that starts its turn within 10 feet of you gains 1 slowed level until the start of your next turn.\n\n***Force Potency.*** When you cast this power using a force slot of 5th level or higher, the extra damage increases by 1d8 for for every two slot levels above 3rd.",
    "higherLevel": "",
    "effects": {
      "weaponDamageDice": "+1d8 necrotic",
      "notes": [
        "+1d8 necrotic damage (+1d8 per 2 slots above 3rd) on attacks hitting within 10 feet; damaged creatures cannot regain hit points until the start of your next turn; chosen visible creatures starting their turn within 10 feet gain 1 slowed level"
      ]
    },
    "activeEffects": [
      {
        "type": "attackDamageMod",
        "scope": "all",
        "extraDice": "1d8 necrotic (+1d8/2 slots above 3rd)",
        "condition": "against creatures within 10 feet; damaged target cannot regain hit points until the start of your next turn"
      },
      {
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Dark Aura",
        "text": "Chosen visible creatures starting their turn within 10 feet gain 1 slowed level until the start of your next turn."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "necrotic",
          "label": "extra within 10 ft",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 3,
            "stepLevels": 2,
            "perStepDice": 1
          }
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "condition",
        "inArea": true,
        "note": "Chosen visible creature starting its turn within 10 feet gains 1 slowed level until the start of your next turn."
      }
    ]
  },
  {
    "name": "Force Lightning",
    "type": "Force",
    "level": 3,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (100-foot line)",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Shock",
    "roles": [
      "Damage"
    ],
    "description": "A stroke of lightning forming a line 100 feet long and 5 feet wide blasts out from you in a direction you choose. Each creature in the line must make a Dexterity saving throw. A creature takes 8d6 lightning damage on a failed save, or half as much damage on a successful one. \n\nThe lightning ignites flammable objects in the area that aren't being worn or carried.\n\n***Force Potency.*** When you cast this power using a force slot of 4th level or higher, the damage increases by 1d6 for each slot level above 3rd.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 8,
          "dieSize": 6,
          "flat": 0,
          "damageType": "lightning",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 3,
            "stepLevels": 1,
            "perStepDice": 1
          },
          "label": "100-ft × 5-ft line; ignites flammable objects"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Force Repulse",
    "type": "Force",
    "level": 3,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (20-foot radius)",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You release an omnidirectional telekinetic burst. Each creature within 20 feet must make a Dexterity saving throw. On a failed save, a creature takes 8d6 force damage and is pushed back 5 feet. On a successful save, a creature takes half damage and isn't pushed.\n\nAll small objects that are not worn or carried are also pushed 5 feet back.\n\n***Force Potency.*** When you cast this power using a force slot of 4th level or higher, the damage increases by 1d6 for each slot level above 3rd.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 8,
          "dieSize": 6,
          "flat": 0,
          "damageType": "force",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 3,
            "stepLevels": 1,
            "perStepDice": 1
          },
          "label": "20-ft radius; pushes creatures & small objects 5 ft"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Force Scream",
    "type": "Force",
    "level": 3,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (15-foot radius)",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You emit a scream imbued with the power of the Force. Each creature you choose within 15 feet of you must succeed on a Constitution saving throw. On a failed save, a creature take 4d6 psychic damage, 4d6 sonic damage, and is deafened until the end of its next turn. On a successful save, it takes half as much damage and isn't deafened.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 4,
          "dieSize": 6,
          "flat": 0,
          "damageType": "psychic",
          "label": "chosen creatures in 15-ft radius"
        },
        {
          "kind": "damage",
          "diceCount": 4,
          "dieSize": 6,
          "flat": 0,
          "damageType": "sonic",
          "label": "deafened until end of its next turn"
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Force Suppression",
    "type": "Force",
    "level": 3,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Utility",
      "Control"
    ],
    "description": "Choose one creature, object, or force effect within range. Any force power of 3rd level or lower on the target ends. For each force power of 4th level or higher on the target, make an ability check using your forcecasting ability. The DC equals 10 + the power's level. On a success, the power ends.\n\n***Force Potency.*** When you cast this power using a force slot of 4th level or higher, you automatically end the effects of a force power on the target if the power's level is equal to or less than the level of the force slot you used.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Force Trance",
    "type": "Force",
    "level": 3,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "10 minutes",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control",
      "Utility"
    ],
    "description": "You make a calming gesture, and up to three willing creatures of your choice that you can see within range fall unconscious for the power's duration. The power ends on a target early if it takes damage or someone uses an action to shake or slap it awake. If a target remains unconscious for the full duration, that target gains the benefit of a short rest, and it can't be affected by this power again until it finishes a long rest. This power has no effect on droids or constructs.\n\n***Force Potency.*** When you cast this power using a force slot of 4th level or higher, you can target one additional willing creature for each slot level above 3rd.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Unconscious"
      ],
      "notes": [
        "Up to 3 willing creatures (+1 per slot above 3rd) fall Unconscious for 10 minutes; full duration grants short rest benefits (1/long rest each; no droids/constructs)"
      ]
    },
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "rests",
        "title": "Force Trance",
        "text": "Up to 3 willing creatures (+1/slot above 3rd) fall unconscious 10 min to gain short rest benefits (1/long rest each; no droids/constructs)."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 10,
      "unit": "minute"
    }
  },
  {
    "name": "Force Weapon",
    "type": "Force",
    "level": 3,
    "alignment": "Universal",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "Touch",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Force Imbuement",
    "roles": [
      "Damage",
      "Utility"
    ],
    "description": "You touch an unenhanced weapon with which you are proficient. While you wield it for the duration, that weapon becomes an enhanced weapon with a +1 bonus to attack rolls and damage rolls. Additionally, you can use your forcecasting ability modifier instead of your Strength or Dexterity modifier for attacks and damage rolls when attacking with that weapon.\n\n***Force Potency.*** When you cast this power using a force slot of 5th level or higher, the bonus increases to +2. When you use a force slot of 7th level or higher, the bonus increases to +3.",
    "higherLevel": "",
    "effects": {
      "weaponAttackBonus": 1,
      "weaponDamageBonus": 1,
      "meleeUsesForceMod": true,
      "upcastWeaponBonus": {
        "baseLevel": 3,
        "steps": [
          [
            3,
            1
          ],
          [
            5,
            2
          ],
          [
            7,
            3
          ]
        ]
      },
      "notes": [
        "+1/+2/+3 attack & damage (3rd/5th/7th level) and use forcecasting ability modifier on touched unenhanced proficient weapon"
      ]
    },
    "activeEffects": [
      {
        "type": "attackDamageMod",
        "scope": "weapon",
        "attackBonus": 1,
        "damageBonus": 1,
        "upcastSteps": [
          [
            3,
            1
          ],
          [
            5,
            2
          ],
          [
            7,
            3
          ]
        ]
      },
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Force Weapon",
        "text": "Touched unenhanced proficient weapon becomes enhanced (+1/+2/+3 at 3rd/5th/7th level) and can use your forcecasting ability modifier for attack and damage rolls."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Horror",
    "type": "Force",
    "level": 3,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (30-foot cone)",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Fear",
    "roles": [
      "Control"
    ],
    "description": "You project a phantasmal image of a creature's worst fears. Each creature in a 30-foot cone must succeed on a Wisdom saving throw or drop whatever it is holding and become frightened for the duration. This power has no effect on constructs or droids.\n\nWhile frightened by this power, a creature must take the Dash action and move away from you by the safest \n\navailable route on each of its turns, unless there is nowhere to move. If the creature ends its turn in a location where it doesn't have line of sight to you, the creature can make a Wisdom saving throw. On a successful save, the power ends for that creature.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Frightened"
      ],
      "notes": [
        "Debuff (no droids/constructs): drops held items, Frightened, and must take the Dash action to move away; repeats Wisdom saving throw at end of turn if out of line of sight"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Wisdom"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Wisdom"
        },
        "endOnSuccess": true,
        "note": "If the frightened target ends its turn without line of sight to you, it can make a Wisdom saving throw, ending the power on a success."
      }
    ]
  },
  {
    "name": "Improved Dark Side Tendrils",
    "type": "Force",
    "level": 3,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "150 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Dark Side Tendrils",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You summon a 20-foot-radius sphere of inky blackness at a point within range. No light, enhanced or otherwise, can illuminate the area, creatures fully within the area are blinded, and the area is difficult terrain. Any creature that starts its turn in the area takes 2d6 necrotic damage. Any creature that ends its turn in the area must succeed on a Strength saving throw or take 2d6 poison damage as tendrils of dark energy caress it.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Improved Dark Side Tendrils",
        "text": "20-ft-radius sphere of magical darkness (difficult terrain; creatures fully inside are blinded; start of turn 2d6 necrotic, end of turn Strength save or 2d6 poison)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 6,
          "flat": 0,
          "damageType": "necrotic",
          "label": "start of turn in 20-ft sphere (automatic)"
        },
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 6,
          "flat": 0,
          "damageType": "poison",
          "label": "end of turn in 20-ft sphere (Strength save)"
        }
      ],
      "saveAbility": "Strength",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "formula": "2d6",
        "note": "Creature starting its turn in the 20-ft-radius sphere takes 2d6 necrotic damage."
      },
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "save": {
          "ability": "Strength"
        },
        "formula": "2d6",
        "note": "Creature ending its turn in the 20-ft-radius sphere must succeed on a Strength saving throw or take 2d6 poison damage."
      }
    ]
  },
  {
    "name": "Knight Speed",
    "type": "Force",
    "level": 3,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Burst of Speed",
    "roles": [
      "Mobility",
      "Utility"
    ],
    "description": "Choose a willing creature that you can see within range. Until the power ends, the target's speed is doubled, it gains a +2 bonus to AC, it has advantage on Dexterity saving throws, and it gains an additional action on each of its turns. That action can be used only to take the Attack (one weapon attack only), Dash, Disengage, Hide, or Use an Object action.\n\nWhen the power ends, the target can't move or take actions until after its next turn, as a wave of lethargy sweeps over it.",
    "higherLevel": "",
    "effects": {
      "acBonus": 2,
      "speedMultiplier": 2,
      "dexSaveAdv": true,
      "notes": [
        "Additional action (Attack 1, Dash, Disengage, Hide, Use an Object)"
      ]
    },
    "activeEffects": [
      {
        "type": "speed",
        "mode": "walk",
        "multiplier": 2
      },
      {
        "type": "acBonus",
        "value": 2
      },
      {
        "type": "saveMod",
        "abilities": [
          "Dexterity"
        ],
        "mode": "advantage"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Knight Speed Extra Action",
        "cadence": "oncePerTurn",
        "summary": "Additional action each turn: Attack (1 weapon attack only), Dash, Disengage, Hide, or Use an Object (lethargy 1 turn when power ends)."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Mass Malacia",
    "type": "Force",
    "level": 3,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet (30-foot cube)",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Malacia",
    "roles": [
      "Control"
    ],
    "description": "Each creature in a 30-foot cube within range must make a Wisdom saving throw. On a failed save, the creature becomes charmed for the duration. While charmed by this power, the creature is incapacitated and has a speed of 0.\n\nThe power ends for an affected creature if it takes any damage or if someone else uses an action to shake the creature out of its stupor. This power has no effect on droids or constructs.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Charmed",
        "Incapacitated"
      ],
      "speedZero": true,
      "notes": [
        "Debuff (30-ft cube, no droids/constructs): Charmed, Incapacitated, and speed 0; ends on taking damage or an action to shake awake"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Wisdom"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Morichro",
    "type": "Force",
    "level": 3,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "1 hour",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "Cloud Mind",
    "roles": [
      "Control",
      "Utility"
    ],
    "description": "You touch a willing creature and put it into a cataleptic state that is indistinguishable from death. \n\nFor the power's duration, or until you use an action to touch the target and dismiss the power, the target appears dead to all outward inspection and to powers used to determine the target's status. The target is blinded and incapacitated, and its speed drops to 0. The target has resistance to all damage except psychic damage. If the target is diseased or poisoned when you cast the power, or becomes diseased or poisoned while under the power's effect, the disease and poison have no effect until the power ends. This power has no effect on droids or constructs.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Blinded",
        "Incapacitated"
      ],
      "speedZero": true,
      "resistances": [
        "all (except psychic)"
      ],
      "notes": [
        "Suspended animation: Blinded, Incapacitated, speed 0, resistance to all damage except psychic"
      ]
    },
    "activeEffects": [
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "all (except psychic)"
      },
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Morichro (1 hr): cataleptic state (appears dead, blinded, incapacitated, speed 0, poison/disease suspended)"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "hour"
    }
  },
  {
    "name": "Plague",
    "type": "Force",
    "level": 3,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Affliction",
    "roles": [
      "Control"
    ],
    "description": "Choose up to six creatures of your choice in a 40-foot cube within range. Each target must succeed on a Constitution saving throw or be affected by this power for the duration.\n\nAn affected target gains 1 slowed level, it takes a -2 penalty to AC and Dexterity saving throws, and it can't use reactions. On its turn, it can use either an action or a bonus action, not both. Regardless of the creature's abilities or items, it can't make more than one melee or ranged attack during its turn.\n\nIf the creature attempts to cast a power with a casting time of 1 action, roll a d20. On an 11 or higher, the power doesn't take effect until the creature's next turn, and the creature must use its action on that turn to complete the power. If it can't, the power is wasted.\t\n\nA creature affected by this power makes another Constitution saving throw at the end of its turn. On a successful save, the effect ends for it.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "slowedLevels": 1,
      "acBonus": -2,
      "dexSaveBonus": -2,
      "noReactions": true,
      "notes": [
        "Debuff (up to 6 creatures in 40-ft cube): 1 slowed level, −2 AC, −2 Dexterity saving throws, no reactions, action or bonus action only (max 1 attack; 1-action powers delayed on d20 ≥ 11)"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Constitution"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Constitution"
        },
        "endOnSuccess": true,
        "note": "Target repeats Constitution saving throw at the end of each of its turns, ending the effect on a success."
      }
    ]
  },
  {
    "name": "Plant Surge",
    "type": "Force",
    "level": 3,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action or 8 hours",
    "range": "150 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Control",
      "Utility"
    ],
    "description": "If you cast this power using 1 action, all normal plants in a 100-foot radius centered on a point become overgrown. Moving through the area spends 4 feet of movement for every 1 foot moved. You can exclude areas of any size within the power's area from being affected.\n\nIf you cast this power over 8 hours, all plants in a half-mile radius centered on a point yield twice the normal amount of food when harvested for 1 year.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Psychometry",
    "type": "Force",
    "level": 3,
    "alignment": "Universal",
    "castingPeriod": "Minute",
    "castingPeriodText": "1 minute",
    "range": "Self",
    "duration": "10 minutes",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "Telemetry",
    "roles": [
      "Utility"
    ],
    "description": "For the duration, you gain the ability to \"communicate\" telepathically with inanimate objects you touch. You can ask up to five questions and receive answers from objects, usually in the form of an auditory or visual hallucination. For example, touching the rusted, broken remains of a lightsaber and asking how it got there may result in a brief vision of a disgruntled Jedi Knight casting it to the ground on that spot. An object \"questioned\" in this way can only provide information relating to its past. The DM has the final say on what objects can be questioned, and to what extent.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "skills",
        "title": "Psychometry",
        "text": "Ask up to 5 questions of inanimate objects you touch about their past."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 10,
      "unit": "minute"
    }
  },
  {
    "name": "Remove Curse",
    "type": "Force",
    "level": 3,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Healing",
      "Utility"
    ],
    "description": "At your touch, all curses affecting one creature or object end. If the object is a cursed enhanced item, its curse remains, but the power breaks its owner's attunement to the object so it can be removed or discarded.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Saber Slash",
    "type": "Force",
    "level": 3,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Saber Strike",
    "roles": [
      "Damage",
      "Mobility"
    ],
    "description": "You move in a burst of speed to deliver a deadly blow. When you cast this power, you must be wielding a melee weapon with which you are proficient, otherwise, the power fails. As part of the action used to cast this power, you move in a straight line to an unoccupied space within the power's range and strike a creature within your weapon's range. Opportunity attacks provoked by this movement have disadvantage. The creature must make a Dexterity saving throw. On a failed save, it takes damage equal to three rolls of the weapon's damage dice + 4d4 force damage, or half as much damage on a successful one.\n\n***Force Potency.*** When you cast this power using a force slot of 4th level or higher, the force damage increases by 1d4 for each slot level above 3rd.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 4,
          "dieSize": 4,
          "flat": 0,
          "damageType": "force",
          "label": "+ 3× weapon damage dice (proficient melee weapon; OA disadvantage)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 3,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Sever Force",
    "type": "Force",
    "level": 3,
    "alignment": "Universal",
    "castingPeriod": "Reaction",
    "castingPeriodText": "1 reaction, which you take when you see a creature within 60 feet of you casting a force power",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Control",
      "Utility"
    ],
    "description": "You attempt to interrupt a creature in the process of casting a force power. If the creature is casting a power of 3rd level or lower, its power fails and has no effect. If it is casting a power of 4th level or higher, make an ability check using your forcecasting ability. The DC equals 10 + the power's level. On a success, the creature's power fails and has no effect.\n\n***Force Potency.*** When you cast this power using a force slot of 4th level or higher, the interrupted power has no effect if its level is less than or equal to the level of the force slot you used.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    },
    "reactionKind": "standard"
  },
  {
    "name": "Share Life",
    "type": "Force",
    "level": 3,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Give Life",
    "roles": [
      "Healing"
    ],
    "description": "You sacrifice some of your health to mend another creature's injuries. You take 4d8 necrotic damage, and one creature of your choice that you can see within range regains a number of hit points equal to twice the necrotic damage you take. This power has no effect on droids or constructs.\n\n***Force Potency.*** When you cast this power using a force slot of 4th level or higher, the damage increases by 1d8 for each slot level above 3rd.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": true,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 4,
          "dieSize": 8,
          "flat": 0,
          "damageType": "necrotic",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 3,
            "stepLevels": 1,
            "perStepDice": 1
          },
          "label": "Self necrotic damage (target heals 2× damage taken)"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Telekinetic Shield",
    "type": "Force",
    "level": 3,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Animate Weapon",
    "roles": [
      "Utility",
      "Damage"
    ],
    "description": "You lift three piles of debris or small objects from the ground and interpose them between you and your opponents for the duration. \n\nWhile at least three piles remain, you have three-quarters cover. While two piles remain, you have half cover. While only one pile remains, you have one-quarter cover. The piles don't hinder your attacks. When you cast the power, or as an action on a subsequent turn, you can direct up to two piles to attack up to two creatures you can see within 30 feet. Make a ranged force attack roll for each pile. On a hit, a creature takes 2d6 kinetic plus 1d10 force damage. The pile is destroyed whether it hits or misses.\n\n***Force Potency.*** If you cast this power with a force slot of 4th level or higher, the power creates one additional pile for each level above 3rd.",
    "higherLevel": "",
    "effects": {
      "charges": {
        "label": "Debris piles",
        "base": 3,
        "upcastEvery": 1,
        "upcastStart": 4,
        "perTurn": false,
        "dynamicCover": true
      },
      "notes": [
        "3+ piles = three-quarters cover (+5 AC/Dexterity saves), 2 piles = half cover (+3), 1 pile = one-quarter cover (+2); action to throw up to 2 piles"
      ]
    },
    "activeEffects": [
      {
        "type": "resourcePool",
        "id": "pw_telekinetic_shield",
        "name": "Telekinetic Shield Piles",
        "max": 3,
        "recharge": "trigger"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Throw Debris Piles",
        "cadence": "unlimited",
        "summary": "Direct up to 2 piles to attack targets within 30 ft (ranged force attack, 2d6 kinetic + 1d10 force each; pile is destroyed hit or miss)."
      },
      {
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Telekinetic Shield",
        "text": "3+ piles: three-quarters cover (+5 AC/Dexterity saves); 2 piles: half cover (+3); 1 pile: one-quarter cover (+2). Action: throw up to 2 piles (30 ft ranged force attack, 2d6 kinetic + 1d10 force each; +1 pile/slot above 3rd)."
      }
    ],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 6,
          "flat": 0,
          "damageType": "kinetic",
          "label": "per debris pile"
        },
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 10,
          "flat": 0,
          "damageType": "force",
          "label": "per debris pile"
        }
      ],
      "attackMode": "ranged",
      "attackKind": "force"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Telekinetic Storm",
    "type": "Force",
    "level": 3,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (15-foot radius)",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Turbulence",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You stir the Force around you, creating a turbulent field of telekinetic energy that buffets enemies around you. The field extends out to a distance of 15 feet around you for the duration.\n\nWhen you cast this power, you can designate any number of creatures you can see to be unaffected by it. An affected creature gains 1 slowed level while in the area, and when the creature enters the area for the first time on a turn or starts its turn there, it must make a Constitution saving throw. On a failed save, the creature takes 3d8 force damage. On a successful save, the creature takes half as much damage.\n\n***Force Potency.*** When you cast this power using a force power slot of 4th level or higher, the damage increases by 1d8 for each slot level above 3rd.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Telekinetic Storm",
        "text": "15-ft aura: affected creatures gain 1 slowed level in the area and make a Constitution save when entering or starting their turn there for 3d8 force (+1d8/slot above 3rd, half on success)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 3,
          "dieSize": 8,
          "flat": 0,
          "damageType": "force",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 3,
            "stepLevels": 1,
            "perStepDice": 1
          },
          "label": "15-ft radius (enter / start of turn; 1 slowed level in area)"
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "enterArea",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "save": {
          "ability": "Constitution"
        },
        "formula": "3d8",
        "note": "Affected creature entering the 15-ft aura for the first time on a turn makes a Constitution saving throw for 3d8 force damage (+1d8/slot above 3rd, half on success)."
      },
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "save": {
          "ability": "Constitution"
        },
        "formula": "3d8",
        "note": "Affected creature starting its turn in the 15-ft aura makes a Constitution saving throw for 3d8 force damage (+1d8/slot above 3rd, half on success)."
      }
    ]
  },
  {
    "name": "Aura of Purity",
    "type": "Force",
    "level": 4,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (30-foot radius)",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Restoration",
    "roles": [
      "Utility"
    ],
    "description": "Purifying energy radiates from you in a 30-foot radius. Until the power ends, the aura moves with you, centered on you. Each nonhostile creature in the aura (including you) can't become diseased, has resistance to poison damage, and has advantage on saving throws against effects that cause any of the following conditions: blinded, charmed, deafened, frightened, paralyzed, poisoned, and stunned.",
    "higherLevel": "",
    "effects": {
      "resistances": [
        "poison"
      ],
      "immunities": [
        "Diseased"
      ],
      "notes": [
        "30-ft aura: advantage on saves vs blinded, charmed, deafened, frightened, paralyzed, poisoned, stunned"
      ]
    },
    "activeEffects": [
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "poison"
      },
      {
        "type": "conditionImmunity",
        "condition": "Diseased",
        "mode": "immune"
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage",
        "condition": "against blinded, charmed, deafened, frightened, paralyzed, poisoned, and stunned (Aura of Purity 30-ft aura)"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Disable Droid",
    "type": "Force",
    "level": 4,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "90 feet (15-foot cube)",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Stun Droid",
    "roles": [
      "Control"
    ],
    "description": "Choose a point that you can see within range. Each droid or construct must succeed on a Constitution saving throw or be paralyzed for the duration. At the beginning of each of its turns, an affected creature takes energy damage equal to your forcecasting ability modifier and then repeats this saving throw. On a success, the power ends on the target.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Paralyzed"
      ],
      "notes": [
        "Debuff (15-ft cube, droids/constructs only): Paralyzed; at start of each turn takes energy damage equal to forcecasting ability modifier and repeats Constitution saving throw"
      ]
    },
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Disable Droid",
        "text": "Target droids and constructs in 15-foot cube (Constitution saving throw): Paralyzed; at the start of each turn takes energy damage equal to your forcecasting ability modifier and repeats the Constitution saving throw."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 0,
          "flat": 0,
          "addCastingMod": true,
          "damageType": "energy",
          "label": "start of target's turn (droids/constructs only)"
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "damage",
        "formula": "{forceMod}",
        "note": "Paralyzed droid or construct takes energy damage equal to your forcecasting ability modifier at the start of each of its turns."
      },
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Constitution"
        },
        "endOnSuccess": true,
        "note": "After taking start-of-turn energy damage, paralyzed droid or construct repeats its Constitution saving throw, ending the power on a success."
      }
    ]
  },
  {
    "name": "Dominate Beast",
    "type": "Force",
    "level": 4,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "A beast you can see must succeed on a Wisdom save or be charmed. If you or your companions are fighting it, it has advantage on this saving throw.\n\nWhile it's charmed, you have a telepathic link to it if you're on the same planet. You can use this link to issue commands while you are conscious, no action required, which it does its best to obey. You can specify a simple and general course of action. If it completes the order and doesn't receive further orders, it focuses on defending itself.\n\nYou can use your action to take total control of the target. Until the end of your next turn, the beast takes only the actions you decide and nothing you don't allow it to. You can also have the beast use a reaction, but this takes your reaction as well.\n\nIf the beast takes damage, it makes another Wisdom save. On a success, the power ends.\n\n***Force Potency.*** When you cast this power using a 5th-level force slot, the duration is up to 10 minutes. At a 6th-level slot, the duration is up to 1 hour. At a slot of 7th or higher, the duration is up to 8 hours.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Dominate Beast: Total Control",
        "summary": "Take total control of the charmed beast until the end of your next turn.",
        "durationSpec": {
          "anchor": "endOfOwnNextTurn"
        },
        "cadence": "oncePerTurn"
      },
      {
        "type": "actionGrant",
        "zone": "reaction",
        "reactionKind": "standard",
        "name": "Dominate Beast: Command Reaction",
        "summary": "While maintaining total control of the charmed beast, spend your reaction to have it use its reaction."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Wisdom"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Charmed"
      ],
      "notes": [
        "Debuff (beast): Charmed (advantage on Wisdom saving throw if fighting you); telepathic commands on same planet; repeats Wisdom saving throw when taking damage"
      ]
    }
  },
  {
    "name": "Drain Life",
    "type": "Force",
    "level": 4,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Drain Vitality",
    "roles": [
      "Damage",
      "Healing"
    ],
    "description": "You draw the life force from a creature you can see within range. The target must make a Constitution saving throw. The target takes 8d8 necrotic damage on a failed save, or half as much damage on a successful one. If you reduce a hostile creature to 0, you gain temporary hit points equal to half the damage dealt. This power has no effect on droids or constructs.\n\n***Force Potency.*** When you cast this power using a force slot of 5th level or higher, the damage increases by 1d8 for each slot level above 4th.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 8,
          "dieSize": 8,
          "flat": 0,
          "damageType": "necrotic",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 4,
            "stepLevels": 1,
            "perStepDice": 1
          },
          "label": "temp HP = half damage on 0 HP kill (no droids/constructs)"
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Force Immunity",
    "type": "Force",
    "level": 4,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "An immobile, faintly shimmering barrier springs into existence around you and remains for the duration. The barrier moves with you. Any force power of 3rd level or lower cast from outside the barrier can't affect you, even if the power is cast using a higher level force slot. Such a power can target you, but the power has no effect on you. Similarly, the area within the barrier is excluded from the areas affected by such powers.\n\n***Force Potency.*** When you cast this power using a force slot of 5th level or higher, the barrier blocks powers of one level higher for each slot level above 4th.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "Force powers of 3rd level or lower (+1 level/slot above 4th) cast from outside barrier cannot affect you"
      ]
    },
    "activeEffects": [
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Force Immunity: force powers of 3rd level or lower (+1 level/slot above 4th) cast from outside barrier cannot affect you"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Freedom of Movement",
    "type": "Force",
    "level": 4,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "1 hour",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Mobility",
      "Utility"
    ],
    "description": "You touch a willing creature. Its movement is unaffected by difficult terrain, and powers and enhanced effects can't reduce its speed or cause it to be paralyzed or restrained.\n\nThe target can spend 5 feet of movement to automatically escape from unenhanced restraints. Additionally, being underwater imposes no penalties on its movement or attacks.",
    "higherLevel": "",
    "effects": {
      "immunities": [
        "Paralyzed",
        "Restrained"
      ],
      "notes": [
        "Ignore difficult terrain and magical/force speed reduction; spend 5 ft to escape grapple/restraints"
      ]
    },
    "activeEffects": [
      {
        "type": "speed",
        "mode": "walk",
        "ignoreDifficultTerrain": true
      },
      {
        "type": "conditionImmunity",
        "condition": "Paralyzed",
        "mode": "immune"
      },
      {
        "type": "conditionImmunity",
        "condition": "Restrained",
        "mode": "immune"
      },
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Freedom of Movement: ignore difficult terrain, speed reduction, paralyzed, and restrained; spend 5 ft to escape unenhanced restraints; no underwater penalties"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "hour"
    }
  },
  {
    "name": "Grasping Vine",
    "type": "Force",
    "level": 4,
    "alignment": "Light",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "30 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Plant Surge",
    "roles": [
      "Control"
    ],
    "description": "You make a vine sprout from the ground in an unoccupied space you can see. When you cast this power, you can make the vine whip a creature up to 30 feet from it, if you can see the target. The creature must pass a Dexterity save or be pulled 20 feet directly toward the vine.\n\nUntil the power ends, you can use your bonus action to have the vine lash out again.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Grasping Vine Lash",
        "summary": "Whip a creature within 30 feet of the vine (Dexterity saving throw or pulled 20 feet toward the vine).",
        "cadence": "oncePerTurn"
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Dexterity"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Greater Pyrokinesis",
    "type": "Force",
    "level": 4,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Improved Pyrokinesis",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You create a wall of Force-enhanced fire on a solid surface within range. You can make the wall up to 60 feet long, 20 feet high, and 1 foot thick, or a ringed wall up to 20 feet in diameter, 20 feet high, and 1 foot thick. The wall is opaque and lasts for the duration. \n\nWhen the wall appears, each creature within its area must make a Dexterity saving throw. On a failed save, a creature takes 5d8 energy damage, or half as much damage on a successful save. \n\nOne side of the wall, selected by you when you cast this power, deals 5d8 energy damage to each creature that ends its turn within 10 feet of that side or inside the wall. A creature takes the same damage when it enters the wall for the first time on a turn or ends its turn there. The other side of the wall deals no damage.\n\n***Force Potency.*** When you cast this power using a force slot of 5th level or higher, the damage increases by 1d8 for each slot level above 4th.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Greater Pyrokinesis",
        "text": "Opaque fire wall (60×20×1 ft or 20-ft-diameter ring): chosen hot side deals 5d8 energy (+1d8/slot above 4th) to creatures ending their turn within 10 ft or inside/entering the wall."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 5,
          "dieSize": 8,
          "flat": 0,
          "damageType": "energy",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 4,
            "stepLevels": 1,
            "perStepDice": 1
          },
          "label": "on cast (Dexterity save half) / enter or end turn within 10 ft of hot side"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "enterArea",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "formula": "5d8",
        "note": "Creature entering the fire wall for the first time on a turn takes 5d8 energy damage (+1d8/slot above 4th)."
      },
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "formula": "5d8",
        "note": "Creature ending its turn inside the wall or within 10 ft of the chosen hot side takes 5d8 energy damage (+1d8/slot above 4th)."
      }
    ]
  },
  {
    "name": "Hysteria",
    "type": "Force",
    "level": 4,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Hallucination",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You tap into the nightmares of a creature you can see within range and create an illusory manifestation of its deepest fears, visible only to that creature. The target must succeed on a Wisdom saving throw or become frightened for the duration. At the end of each of the target's turns before the power ends, the target must succeed on a Wisdom saving throw or take 4d10 psychic damage. On a successful save, the power ends. This power has no effect on droids or constructs.\n\n***Force Potency.*** When you cast this power using a force power slot of 5th level or higher, the damage increases by 1d10 for each slot level above 4th.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Frightened"
      ],
      "notes": [
        "Debuff (no droids/constructs): Frightened; at end of each turn makes a Wisdom saving throw or takes 4d10 psychic damage (+1d10 per slot above 4th), ending on a success"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 4,
          "dieSize": 10,
          "flat": 0,
          "damageType": "psychic",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 4,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Wisdom",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Wisdom"
        },
        "formula": "4d10",
        "endOnSuccess": true,
        "note": "Target makes a Wisdom saving throw at the end of each of its turns, taking 4d10 psychic damage (+1d10 per slot above 4th) on a failure or ending the power on a success."
      }
    ]
  },
  {
    "name": "Improved Force Camouflage",
    "type": "Force",
    "level": 4,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Force Camouflage",
    "roles": [
      "Utility"
    ],
    "description": "A willing creature you touch becomes invisible until the power ends. Anything the target is wearing or carrying is invisible as long as it is on the target's person.",
    "higherLevel": "",
    "effects": {
      "appliesConditions": [
        "Invisible"
      ],
      "notes": [
        "Invisible for up to 1 minute even when attacking or casting"
      ]
    },
    "activeEffects": [
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Improved Force Camouflage: invisible (you and carried gear) for duration even while attacking or casting"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Improved Kinetite",
    "type": "Force",
    "level": 4,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "150 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Kinetite",
    "roles": [
      "Damage"
    ],
    "description": "A 20-foot-radius sphere of compressed lightning springs into existence centered on a point you choose within range. The sphere remains for the power’s duration. Each creature in the sphere when it appears or that ends its turn there must succeed on a Strength saving throw or take 2d6 kinetic damage. The sphere’s space is difficult terrain.\n\nUntil the power ends, you can use a bonus action on each of your turns to cause a bolt of lightning to leap from the center of the sphere toward one creature you choose within 60 feet of the center. Make a ranged force attack. You have advantage on the attack roll if the target is in the sphere. On a hit, the target takes 4d6 lightning damage.\n\nCreatures within 30 feet of the sphere have disadvantage on Wisdom (Perception) checks made to listen.\n\n***Force Potency.*** When you cast this power with a force slot of 5th level or higher, the damage increases for each of its effects by 1d6 for each slot level above 4th.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Kinetite Lightning Bolt",
        "cadence": "oncePerTurn",
        "summary": "Ranged force attack within 60 ft of the sphere's center (advantage if target is inside) for 4d6 lightning (+1d6/slot above 4th)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": true,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 6,
          "flat": 0,
          "damageType": "kinetic",
          "label": "sphere (on cast / end of turn)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 4,
            "stepLevels": 1,
            "perStepDice": 1
          }
        },
        {
          "kind": "damage",
          "diceCount": 4,
          "dieSize": 6,
          "flat": 0,
          "damageType": "lightning",
          "label": "bonus action bolt",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 4,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Strength",
      "attackMode": "ranged",
      "attackKind": "force",
      "saveEffect": "none"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "save": {
          "ability": "Strength"
        },
        "formula": "2d6",
        "note": "Creature in the 20-ft-radius sphere when it appears or ending its turn there makes a Strength saving throw or takes 2d6 kinetic damage (+1d6/slot above 4th)."
      }
    ]
  },
  {
    "name": "Locate Creature",
    "type": "Force",
    "level": 4,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Locate Object",
    "roles": [
      "Utility"
    ],
    "description": "Describe or name a creature familiar to you. You sense the direction to the creature's location, as long as its within 1000 feet of you. If the creature is in motion, you know the direction of its movement. The power can locate a specific creature known to you or the nearest of a specific kind, as long as you have seen it while within 30 feet of it. If the creature is in a different form, the power doesn't work. This power can't locate a creature if running water at least 10 feet wide blocks a direct path between you and the creature.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "skills",
        "title": "Locate Creature",
        "text": "Sense direction (and movement) of named familiar creature or nearest of kind within 1,000 ft (blocked by 10-ft running water)."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Mind Trap",
    "type": "Force",
    "level": 4,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Force Confusion",
    "roles": [
      "Control"
    ],
    "description": "You attempt to trap the mind of your target in a psychic cage. The target must make a Charisma saving throw. On a failed save, the creature is incapacitated for the duration as its mind is trapped. It can think, but it can't have any contact with or perceive the outside world. If the creature takes damage, it makes another Charisma save. On a success, the power ends. This power has no effect on droids or constructs.\n\n***Force Potency.*** When you cast this power using a force slot of 6th level or higher, after 1 minute of concentration the power's duration becomes 24 hours and it no longer requires your concentration.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Incapacitated"
      ],
      "notes": [
        "Debuff (no droids/constructs): Incapacitated and trapped in a psychic cage; repeats Charisma saving throw when taking damage (6th-level+ slot becomes 24 hours with no concentration after 1 minute)"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Charisma"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Saber Dance",
    "type": "Force",
    "level": 4,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (10-foot radius)",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Animate Weapon",
    "roles": [
      "Damage"
    ],
    "description": "A light- or vibro-weapon of your choice that you are wearing or carrying begins to animate, spinning around your body at high speeds in a 10-foot radius centered on you. For the duration, your movement speed is halved, and the weapon moves with you.\n\nWhen a creature enters the affected area for the first time on a turn or starts its turn there, the creature must make a Dexterity saving throw or take 4d10 damage of the weapon's type, or half as much damage on a successful saving throw.\n\nWhen this power ends, you can immediately recall the weapon to your hand.\n\n***Force Potency.*** When you cast this power using a force slot of 5th level or higher, the radius of the power increases to 15 feet, and the power's damage increases by 1d10 for each slot level above 4th.",
    "higherLevel": "",
    "effects": {
      "speedMultiplier": 0.5,
      "notes": [
        "Speed halved while controlling floating light- or vibro-weapon"
      ]
    },
    "activeEffects": [
      {
        "type": "speed",
        "mode": "walk",
        "multiplier": 0.5
      },
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Saber Dance (10-ft radius, 15 ft at 5th+ level): creatures entering or starting their turn in area make a Dexterity save for 4d10 weapon damage (+1d10/slot above 4th, half on success); recall weapon when power ends"
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 4,
          "dieSize": 10,
          "flat": 0,
          "damageType": "weapon",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 4,
            "stepLevels": 1,
            "perStepDice": 1
          },
          "label": "10-ft radius (15 ft at 5th+ level); weapon's damage type"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "enterArea",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "save": {
          "ability": "Dexterity"
        },
        "formula": "4d10",
        "note": "Creature entering the Saber Dance radius for the first time on a turn makes a Dexterity saving throw for 4d10 weapon damage (+1d10/slot above 4th, half on success)."
      },
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "save": {
          "ability": "Dexterity"
        },
        "formula": "4d10",
        "note": "Creature starting its turn in the Saber Dance radius makes a Dexterity saving throw for 4d10 weapon damage (+1d10/slot above 4th, half on success)."
      }
    ]
  },
  {
    "name": "Saber Onslaught",
    "type": "Force",
    "level": 4,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "1 turn",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "Saber Strike",
    "roles": [
      "Damage",
      "Mobility"
    ],
    "description": "You assume a battle stance. Until the end of your turn, your movement does not provoke opportunity attacks. Additionally, whenever you move, you can make one melee weapon attack against each creature you move within 5 feet of for the first time this turn. On a hit, the attack deals an extra 1d6 damage of the weapon's type, and the target must make a Strength saving throw. On a failed save, you can choose to either knock the target prone, or push it 5 feet away from you.\n\n***Force Potency.*** When you cast this power using a force slot of 5th level or higher, the bonus weapon damage increases by 1d6 for each slot level above 4th.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Saber Onslaught",
        "text": "Until the end of your turn: movement provokes no opportunity attacks; make one melee weapon attack (+1d6 weapon damage, +1d6/slot above 4th; Strength save or knock prone/push 5 ft) against each creature you move within 5 ft of for the first time this turn."
      }
    ],
    "combat": {
      "delivery": "weapon_attack",
      "hasSave": true,
      "hasAttack": true,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "weapon",
          "label": "extra per hit",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 4,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Strength",
      "attackMode": "melee",
      "attackKind": "weapon"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "endOfOwnTurn"
    }
  },
  {
    "name": "Shocking Shield",
    "type": "Force",
    "level": 4,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "10 minutes",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "Shock",
    "roles": [
      "Damage",
      "Utility"
    ],
    "description": "Lightning courses in a sphere surrounding your body, shedding bright light in a 10-foot radius and dim light for an additional 10 feet. You can use your action to end the power early.\n\nWhenever a creature within 5 feet of you hits you with a melee attack, it takes 2d8 lightning damage.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "Sheds 10-ft bright / 10-ft dim light; melee attackers within 5 ft take 2d8 lightning damage"
      ]
    },
    "activeEffects": [
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Shocking Shield (10 min): sheds 10/10 ft light; creatures within 5 ft hitting you with melee attack take 2d8 lightning"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 8,
          "flat": 0,
          "damageType": "lightning",
          "label": "Retaliation when hit in melee within 5 ft"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 10,
      "unit": "minute"
    }
  },
  {
    "name": "Shroud of Darkness",
    "type": "Force",
    "level": 4,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Darkness",
    "roles": [
      "Utility"
    ],
    "description": "You become heavily obscured to others. Dim light within 10 feet of you becomes darkness, and bright light becomes dim light.\n\nUntil the power ends, you have resistance to force damage. Additionally, whenever a creature within 10 feet of you hits you with an attack, it takes 2d8 necrotic damage.",
    "higherLevel": "",
    "effects": {
      "resistances": [
        "force"
      ],
      "notes": [
        "Heavily obscured; resistance to force damage"
      ]
    },
    "activeEffects": [
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "force"
      },
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Shroud of Darkness (concentration 1 min): heavily obscured; dim→dark & bright→dim within 10 ft; attackers within 10 ft take 2d8 necrotic"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 8,
          "flat": 0,
          "damageType": "necrotic",
          "label": "Retaliation when hit within 10 ft"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Control Pain",
    "type": "Force",
    "level": 5,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Force Body",
    "roles": [
      "Utility"
    ],
    "description": "You use the Force to push your body beyond its normal limits. You can't die from damage or from failed death saving throws while this power is in effect, but the effort taxes you. If you have 0 hit points while you are under the effect of this power, you do not fall unconscious, and continue acting and fighting normally. While you remain at 0 hit points, you must make a death saving throw at the start of each of your turns. Each time you fail a death saving throw, you suffer a cumulative -1 penalty to attack rolls, ability checks, and saving throws (including death saving throws). This penalty lasts until you regain hit points. Successful death saving throws have no effect, but a natural 20 restores 1 hit point as usual. \n\nIf you have 0 hit points when this power ends, you die instantly.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "Cannot die from damage or failed death saves; act normally at 0 HP while active"
      ]
    },
    "activeEffects": [
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Control Pain: cannot die from damage/failed death saves; stay conscious at 0 HP (death save start of turn; each fail adds −1 to attacks/checks/saves until healed; die instantly if at 0 HP when power ends)"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "startOfTurn",
        "actor": "self",
        "kind": "prompt",
        "note": "While at 0 HP: make a death saving throw (each failure imposes cumulative −1 to attacks, checks, and saves until healed; natural 20 restores 1 HP; die instantly if at 0 HP when power ends)"
      }
    ]
  },
  {
    "name": "Dominate Mind",
    "type": "Force",
    "level": 5,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Dominate Beast",
    "roles": [
      "Control"
    ],
    "description": "You attempt to beguile a humanoid that you can see within range. It must succeed on a Wisdom saving throw or be charmed by you for the duration. If you or creatures that are friendly to you are fighting it, it has advantage on the saving throw.\n\nWhile the target is charmed, you have a telepathic link with it as long as you are within 1 mile of it. You can use this telepathic link to issue commands to the creature while you are conscious (no action required), which it does its best to obey. You can specify a simple and general course of action, such as \"Attack that creature,\" \"Run over there,\" or \"Fetch that object.\" If the creature completes the order and doesn't receive further direction from you, it defends and preserves itself to the best of its ability.\n\nYou can use your action to take total and precise control of the target. Until the end of your next turn, the creature takes only the actions you choose, and doesn't do anything that you don't allow it to do. During this time you can also cause the creature to use a reaction, but this requires you to use your own reaction as well.\n\nEach time the target takes damage, it makes a new Wisdom saving throw against the power. If the saving throw succeeds, the power ends. \n\n***Force Potency.*** When you cast this power using a 6th-level force slot, the duration is 10 minutes. When you use a 7th-level force slot, the duration is 1 hour. When you use a force slot of 8th level or higher, the duration is 8 hours.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Dominate Mind: Total Control",
        "summary": "Take total and precise control of the charmed humanoid until the end of your next turn.",
        "durationSpec": {
          "anchor": "endOfOwnNextTurn"
        },
        "cadence": "oncePerTurn"
      },
      {
        "type": "actionGrant",
        "zone": "reaction",
        "reactionKind": "standard",
        "name": "Dominate Mind: Command Reaction",
        "summary": "While maintaining total control of the charmed humanoid, spend your reaction to have it use its reaction."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Wisdom"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Charmed"
      ],
      "notes": [
        "Debuff (humanoid): Charmed (advantage on Wisdom saving throw if fighting you); telepathic commands within 1 mile; repeats Wisdom saving throw when taking damage"
      ]
    }
  },
  {
    "name": "Force Breach",
    "type": "Force",
    "level": 5,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet (20-foot cube)",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Control",
      "Utility"
    ],
    "description": "Choose a spot within range. All force powers of 5th level or lower in the area end. For each force power of 6th level or higher in the area, make an ability check using your forcecasting ability. The DC equals 10 + the power's level. On a successful check, the force power ends.\n\n***Force Potency.*** When you cast this power using a force slot of 6th level or higher, you automatically end the effects of a force power on the target if the power's level is equal to or less than the level of the force slot you used.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Force Meld",
    "type": "Force",
    "level": 5,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "1 hour",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "Force Whisper",
    "roles": [
      "Utility"
    ],
    "description": "You forge a telepathic link among up to eight willing creatures of your choice within range, psychically linking each creature to all the others for the duration. Droids, constructs, and creatures with Intelligence scores of 2 or less aren't affected by this power.\n\nUntil the power ends, the targets can communicate telepathically through the bond whether or not they have a common language. The communication is possible over any distance, though it can't extend beyond a single planet.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "sense",
        "kind": "telepathy",
        "range": 0,
        "note": "Planet-wide telepathic link among up to 8 willing creatures (Force Meld, 1 hour; excludes droids, constructs, and Intelligence 2 or less)"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "hour"
    }
  },
  {
    "name": "Greater Feedback",
    "type": "Force",
    "level": 5,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "Improved Feedback",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You choose a point within range and cause psychic energy to explode there. Each creature in a 20-foot-radius sphere centered on that point must make an Intelligence saving throw. A creature with an Intelligence score of 2 or lower can't be affected by this power. A target takes 8d6 psychic damage on a failed save, or half as much damage on a successful one.\n\nAfter a failed save, a target has muddled thoughts for 1 minute. During that time, it rolls a d6 and subtracts the number rolled from all its attack rolls and ability checks, as well as its Constitution saving throws to maintain concentration. The target can make an Intelligence saving throw at the end of each of its turns, ending the effect on itself on a success.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Greater Feedback",
        "text": "Affected targets (Intelligence 3+) subtract 1d6 from attack rolls, ability checks, and Constitution concentration saves for 1 minute (end-of-turn Intelligence save ends)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 8,
          "dieSize": 6,
          "flat": 0,
          "damageType": "psychic",
          "label": "20-ft-radius sphere (Intelligence ≤ 2 immune); −1d6 attacks/checks/conc for 1 min"
        }
      ],
      "saveAbility": "Intelligence",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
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
          "ability": "Intelligence"
        },
        "endOnSuccess": true,
        "note": "Target repeats Intelligence saving throw at the end of each of its turns, ending muddled thoughts (−1d6 to attacks, ability checks, and concentration saves) on a success."
      }
    ]
  },
  {
    "name": "Greater Kinetite",
    "type": "Force",
    "level": 5,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Kinetite",
    "roles": [
      "Damage"
    ],
    "description": "A 5-foot diameter sphere of compressed lightning appears in an unoccupied space of your choice and lasts for the duration. Each creature within 5 feet of the sphere when the power is cast must make a Dexterity saving throw. A creature takes 5d8 lightning damage on a failed save, or half as much damage on a successful one. \n\nAs a bonus action on each of your turns, you can move the ball of lightning up to 30 feet vertically or horizontally. If you ram the sphere into a creature, that creature must make a Dexterity saving throw or take 5d8 kinetic damage (or half as much damage on a success), and the sphere stops moving this turn. A creature takes half as damage on a successful Dexterity saving throw.\n\n***Force Potency.*** When you cast this power with a force slot of 6th level or higher, both the lightning and kinetic damage increase by 1d8 for each slot level above 5th.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Move Greater Kinetite",
        "cadence": "oncePerTurn",
        "summary": "Move the lightning sphere up to 30 ft vertically or horizontally; ram a creature for 5d8 kinetic (+1d8/slot above 5th, Dexterity save half; sphere stops moving this turn)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 5,
          "dieSize": 8,
          "flat": 0,
          "damageType": "lightning",
          "label": "within 5 ft on cast",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 5,
            "stepLevels": 1,
            "perStepDice": 1
          }
        },
        {
          "kind": "damage",
          "diceCount": 5,
          "dieSize": 8,
          "flat": 0,
          "damageType": "kinetic",
          "label": "bonus action ram",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 5,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Greater Saber Throw",
    "type": "Force",
    "level": 5,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Improved Saber Throw",
    "roles": [
      "Damage"
    ],
    "description": "As a part of the action used to cast this power, you must make a ranged force attack with a lightweapon or vibroweapon against one target within the power's range, otherwise the power fails. On a hit, the target takes 6d8 damage of the same type as the weapon's damage and must make a Constitution saving throw against an additional effect depending on your choice of casting ability:\n\n***Wisdom.*** The target takes an additional 4d6 force damage and it gains four levels of slowed until the end of its next turn. On a success, the target takes half as much damage and its speed isn't reduced.\n\n***Charisma.*** The target takes an additional 4d6 necrotic damage and cannot regain hit points until the end of its next turn. On a success, the target takes half as much damage and its healing capability is unaffected.\n\nThe weapon then immediately returns to your hand.\n\n***Force Potency.*** When you cast this power using a force slot of 6th level or higher, the force or necrotic damage increases by 1d6 for each slot above 5th.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": true,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 6,
          "dieSize": 8,
          "flat": 0,
          "damageType": "weapon"
        },
        {
          "kind": "damage",
          "diceCount": 4,
          "dieSize": 6,
          "flat": 0,
          "damageType": "force",
          "label": "Wisdom: force / Charisma: necrotic",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 5,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Constitution",
      "attackMode": "ranged",
      "attackKind": "force",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Improved Battle Meditation",
    "type": "Force",
    "level": 5,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (15-foot radius)",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Battle Meditation",
    "roles": [
      "Utility",
      "Control"
    ],
    "description": "You exude an aura out to 15 feet that boosts the morale and overall battle prowess you and your allies while simultaneously reducing the opposition's combat-effectiveness by eroding their will to fight. \n\nWhenever you or a friendly creature within your meditation makes an attack roll or a saving throw, they can roll a d6 and add the number rolled to the attack roll or saving throw. \n\nWhenever a hostile creature enters your meditation or starts its turn there, it must make a Charisma saving throw. On a failed save, it must roll a d6 and subtract the number rolled from each attack roll or saving throw it makes before the end of your next turn. On a successful save, it is immune to this power for 1 day.",
    "higherLevel": "",
    "effects": {
      "attackBonus": "+1d6",
      "saveBonus": "+1d6",
      "notes": [
        "15-foot aura boosting allies (+1d6) and hampering hostiles (−1d6) on attack rolls and saving throws"
      ]
    },
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Improved Battle Meditation",
        "text": "+1d6 to attack rolls for you and friendly creatures within 15 feet (hostiles make a Charisma saving throw or subtract 1d6 from attacks and saving throws until the end of your next turn)."
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "die",
        "value": "1d6",
        "condition": "Improved Battle Meditation (15-ft aura)"
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Charisma"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "enterArea",
        "actor": "target",
        "kind": "prompt",
        "inArea": true,
        "save": {
          "ability": "Charisma"
        },
        "formula": "-1d6",
        "note": "Hostile creature entering your 15-foot aura makes a Charisma saving throw or subtracts 1d6 from attack rolls and saving throws until the end of your next turn (immune 1 day on success)."
      },
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "prompt",
        "inArea": true,
        "save": {
          "ability": "Charisma"
        },
        "formula": "-1d6",
        "note": "Hostile creature starting its turn in your 15-foot aura makes a Charisma saving throw or subtracts 1d6 from attack rolls and saving throws until the end of your next turn (immune 1 day on success)."
      }
    ]
  },
  {
    "name": "Improved Force Barrier",
    "type": "Force",
    "level": 5,
    "alignment": "Light",
    "castingPeriod": "Minute",
    "castingPeriodText": "10 minutes",
    "range": "30 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "Force Barrier",
    "roles": [
      "Healing",
      "Utility"
    ],
    "description": "This power further bolsters your allies with toughness and resolve. Choose up to twelve creatures within range. Each target gains the following benefits:\n- The becomes immune to poison and disease. Any currently existing poison or diseases still exist.\n- The creature becomes immune to being frightened by powers.\n- The creature's hit point maximum and current hit points increase by 2d10 for the duration.\n\nThese benefits last for 24 hours or until the end of your next long rest, whichever happens first.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "defense",
        "kind": "immunity",
        "damageType": "poison"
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
        "type": "conditionImmunity",
        "condition": "Frightened",
        "mode": "immune"
      },
      {
        "type": "hpMod",
        "tempHPFormula": "+2d10 max & current HP for 24 hrs or until long rest"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "maxHP",
          "diceCount": 2,
          "dieSize": 10,
          "flat": 0,
          "damageType": "max & current HP",
          "label": "Up to 12 creatures (24 hrs or until long rest)"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 24,
      "unit": "hour"
    }
  },
  {
    "name": "Improved Force Scream",
    "type": "Force",
    "level": 5,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (30-foot radius)",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Force Scream",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You emit a violent scream imbued with the power of the Force. Each creature you choose within 30 feet of you must succeed on a Constitution saving throw. On a \n\nfailed save, a creature take 5d6 psychic damage, 5d6 sonic damage, is deafened until the end of its next turn, and is knocked prone. On a successful save, it takes half as much damage and isn't deafened or knocked prone.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 5,
          "dieSize": 6,
          "flat": 0,
          "damageType": "psychic",
          "label": "chosen creatures in 30-ft radius"
        },
        {
          "kind": "damage",
          "diceCount": 5,
          "dieSize": 6,
          "flat": 0,
          "damageType": "sonic",
          "label": "deafened until end of its next turn + knocked prone"
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Improved Heal",
    "type": "Force",
    "level": 5,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Heal",
    "roles": [
      "Healing"
    ],
    "description": "A wave of healing energy washes out from a point of your choice within range. Choose up to six creatures in a 30-foot-radius sphere centered on that point. Each target regains hit points equal to 3d8 + your forcecasting ability modifier. This power has no effect on droids or constructs.\n\n***Force Potency.*** When you cast this power using a force slot of 6th level or higher, the healing increases by 1d8 for each slot level above 5th.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": true,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "healing",
          "diceCount": 3,
          "dieSize": 8,
          "flat": 0,
          "damageType": "healing",
          "addCastingMod": true,
          "scaling": {
            "mode": "upcast",
            "baseLevel": 5,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Improved Phasestrike",
    "type": "Force",
    "level": 5,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Phasestrike",
    "roles": [
      "Damage",
      "Mobility"
    ],
    "description": "Choose up to five creatures you can see within range. Make a melee force attack against each one. On hit, a target takes 6d10 force damage. You can then teleport to an unoccupied space you can see within 5 feet of one of the creatures you chose.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 6,
          "dieSize": 10,
          "flat": 0,
          "damageType": "force",
          "label": "up to 5 targets"
        }
      ],
      "attackMode": "melee",
      "attackKind": "force"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Improved Phasewalk",
    "type": "Force",
    "level": 5,
    "alignment": "Universal",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "Self",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Phasewalk",
    "roles": [
      "Mobility"
    ],
    "description": "You teleport up to 60 feet to an unoccupied space you can see. On each of your turns before the power ends, you can use a bonus action to teleport in this way again.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Improved Phasewalk",
        "cadence": "oncePerTurn",
        "summary": "Teleport up to 60 ft to an unoccupied space you can see."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Improved Restoration",
    "type": "Force",
    "level": 5,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Restoration",
    "roles": [
      "Healing"
    ],
    "description": "You imbue a creature you touch with positive energy to undo a debilitating effect. You can reduce the target's exhaustion level by one, or end one of the following effects on the target:\n- One effect that charmed the target.\n- One curse, including the target's attunement to a cursed item.\n- Any reduction to one of the target's ability scores.\n- One effect reducing the target's hit point maximum.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Insanity",
    "type": "Force",
    "level": 5,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (30-foot sphere)",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Horror",
    "roles": [
      "Control"
    ],
    "description": "This power assaults and twists creatures' minds, spawning delusions and provoking uncontrolled action. Each creature in a 30-foot-radius sphere centered on you must succeed on a Wisdom saving throw when you cast this power or be affected by it.\n\nAn affected target can't take reactions and must roll a d8 at the start of each of its turns to determine its behavior for that turn. This power has no effect on constructs or droids.\n\n|d8|Behavior|\n|:--:|:--|\n|1| The creature uses all its movement to move in a random direction. To determine the direction, roll a d8 and assign a direction to each die face. The creature doesn't take an action this turn.|\n|2-6| The creature doesn't move or take actions this turn.|\n|7-8|The creature uses its action to make a melee attack against a randomly determined creature within its reach. If there is no creature within its reach, the creature does nothing this turn.|\n\nAt the end of each of its turns, an affected target can make a Wisdom saving throw. If it succeeds, this effect ends for that target.\n\n***Force Potency.*** When you cast this power using a power slot of 6th level or higher, the radius of the sphere increases by 5 feet for each force slot level above 5th.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Wisdom"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "effects": {
      "targetDebuff": true,
      "noReactions": true,
      "notes": [
        "Debuff (30-ft sphere, no droids/constructs): cannot take reactions; rolls 1d8 at start of each turn for random behavior; repeats Wisdom saving throw at end of each turn"
      ]
    },
    "turnTriggers": [
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "prompt",
        "formula": "1d8",
        "note": "Affected creature rolls 1d8 for random behavior (1: move random direction, no action; 2–6: no movement or action; 7–8: melee attack random creature within reach or do nothing)."
      },
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Wisdom"
        },
        "endOnSuccess": true,
        "note": "Affected creature repeats Wisdom saving throw at the end of each of its turns, ending the effect on a success."
      }
    ]
  },
  {
    "name": "Mass Animation",
    "type": "Force",
    "level": 5,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Animate Weapon",
    "roles": [
      "Damage",
      "Utility"
    ],
    "description": "You snag several objects using the Force and whip them into the air around you, controlling them to attack at your command. Choose up to ten unenhanced objects within range that are not being worn or carried. Medium targets count as two objects, Large targets count as four objects, Huge targets count as eight objects. You can't control any object larger than Huge. Each object animates and hovers near you, remaining within 100 feet of you for the duration. An animated object behaves as though it is a construct, with AC, hit points, and attacks determined by its size, and a flying speed of 30 feet.\n\nAs a bonus action, you can mentally direct any object controlled by this power. If you control multiple objects, you can command any or all of them at the same time. You decide what action the object will take and where it will move. The objects act at the end of your turn. If you command an object to attack, it can make a single melee attack against a creature within 5 feet of it. It makes a slam attack with an attack bonus and kinetic damage determined by its size.\n\n|Size|\t\tHP|\tAC|\tAttack|\n|:--|:--:|:--:|:--:|\n|Tiny\t|20|16|+6 to hit, 1d4 + 3 damage|\n|Small\t|25|15|+6 to hit, 1d8 + 2 damage|\n|Medium\t|40|13|+5 to hit, 2d6 + 1 damage|\n|Large\t|50|10|+6 to hit, 2d10 + 2 damage|\n|Huge\t|80|10|+8 to hit, 2d12 + 4 damage|\n\n***Force Potency.*** If you cast this power using a force slot of 6th level or higher, you can animate two additional objects for each slot level above 5th.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Command Animated Objects",
        "cadence": "oncePerTurn",
        "durationSpec": {
          "anchor": "instant"
        },
        "summary": "Direct up to 10 animated objects (+2 per slot above 5th; fly 30 ft, Tiny–Huge construct stats) within 100 ft."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "self",
        "kind": "prompt",
        "note": "Animated objects act at the end of your turn (Tiny +6/1d4+3, Small +6/1d8+2, Medium +5/2d6+1, Large +6/2d10+2, Huge +8/2d12+4 kinetic)"
      }
    ]
  },
  {
    "name": "Reveal Shatterpoint",
    "type": "Force",
    "level": 5,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Sense Shatterpoint",
    "roles": [
      "Control",
      "Utility"
    ],
    "description": "You focus on a creature you can see within range, and gain uncanny insight on its defenses and capabilities through the Force. The target must make a Charisma saving throw. On a failed save, you have advantage on attack rolls against that creature, and it has disadvantage on attack rolls against you for the duration. On a successful save, you have advantage on the next attack roll you make against that creature, and it has disadvantage on its next attack roll against you. Once both attacks have been made, the power ends.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "Caster has advantage on attacks vs target; target has disadvantage on attacks vs caster"
      ]
    },
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Reveal Shatterpoint",
        "text": "Advantage on attack rolls against target, and target has disadvantage on attacks against you (1 attack each if target saved)."
      },
      {
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Reveal Shatterpoint",
        "text": "Target has disadvantage on attack rolls against you (1 attack only if target succeeded on its Charisma saving throw)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Charisma"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Revitalize",
    "type": "Force",
    "level": 5,
    "alignment": "Light",
    "castingPeriod": "Minute",
    "castingPeriodText": "1 minute",
    "range": "Touch",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Spare the Dying",
    "roles": [
      "Healing"
    ],
    "description": "You return a dead creature you touch to life, provided that it has been dead no longer than 10 minutes. If the creature's soul is both willing and at liberty to rejoin the body, the creature returns to life with 1 hit point. This power has no effect on droids or constructs.\n\nThis power also neutralizes any poisons and cures diseases that affected the creature at the time it died. \n\nThis power closes all mortal wounds, but it doesn't restore missing body parts. If the creature is lacking body parts or organs integral for its survival—its head, for instance—the power automatically fails.\n\nComing back from the dead is an ordeal. The target takes a -4 penalty to all attack rolls, saving throws, and ability checks. Every time the target finishes a long rest, the penalty is reduced by 1 until it disappears.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Siphon Life",
    "type": "Force",
    "level": 5,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Drain Life",
    "roles": [
      "Damage",
      "Healing"
    ],
    "description": "A tendril of inky darkness reaches out from you, touching a creature you can see within range to drain life from it. The target must make a Dexterity saving throw. On a successful save, the target takes 2d8 necrotic damage, and the power ends. On a failed save, the target takes 4d8 necrotic damage, and until the power ends, you can use your action on each of your turns to automatically deal 4d8 necrotic damage to the target. The power ends if you use your action to do anything else, if the target is ever outside the power's range, or if the target has total cover from you.\n\nWhenever the power deals damage to a target, you regain hit points equal to half the amount of necrotic damage the target takes.\n\n***Force Potency.*** When you cast this power using a force slot of 6th level or higher, the damage increases by 1d8 for each slot level above 5th.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Siphon Life Sustain",
        "cadence": "oncePerTurn",
        "summary": "Action (must use exclusively): automatically deal 4d8 necrotic (+1d8/slot above 5th) within 60 ft (without total cover) and regain HP equal to half necrotic damage taken."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 4,
          "dieSize": 8,
          "flat": 0,
          "damageType": "necrotic",
          "label": "failed save & sustain (heal half damage taken)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 5,
            "stepLevels": 1,
            "perStepDice": 1
          }
        },
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 8,
          "flat": 0,
          "damageType": "necrotic",
          "label": "on success (power ends; heal half damage taken)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 5,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Dexterity"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Skill Empowerment",
    "type": "Force",
    "level": 5,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "Your power with the Force deepens a creature's understanding of its own talent. You touch one willing creature and give it expertise in one skill of your choice; until the power ends, the creature doubles its proficiency bonus for ability checks it makes that use the chosen skill.\n\nYou must choose a skill in which the target is proficient and that isn't already benefiting from an effect, such as Expertise, that doubles its proficiency bonus.",
    "higherLevel": "",
    "effects": {
      "choiceKind": "skillExpertise",
      "notes": [
        "Double proficiency bonus (Expertise) on one chosen proficient skill"
      ]
    },
    "activeEffects": [
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "$choice",
        "rank": 2,
        "when": {
          "hasChoice": true
        }
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Stasis",
    "type": "Force",
    "level": 5,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "90 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Stun",
    "roles": [
      "Control"
    ],
    "description": "Choose a creature that you can see within range. The target must succeed on a Wisdom saving throw or be paralyzed for the duration. At the end of each of its turns, the target can make another Wisdom saving throw. On a success, the power ends on the target. This power has no effect on droids or constructs. \n\n***Force Potency.*** When you cast this power using a force slot of 6th level or higher, you can target an additional creature for each slot level above 5th. The creatures must be within 30 feet of each other when you target them.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Paralyzed"
      ],
      "notes": [
        "Debuff: Paralyzed"
      ]
    },
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Stasis",
        "text": "Target debuff (Wisdom saving throw): Paralyzed for the duration (repeat Wisdom saving throw at end of each turn; no effect on droids/constructs)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Wisdom"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Wisdom"
        },
        "endOnSuccess": true,
        "note": "Paralyzed target repeats Wisdom saving throw at the end of each of its turns, ending the power on a success."
      }
    ]
  },
  {
    "name": "Telekinesis",
    "type": "Force",
    "level": 5,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "90 feet",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Force Throw",
    "roles": [
      "Control",
      "Utility"
    ],
    "description": "You gain the ability to move or manipulate creatures and objects with the Force. When you cast this power, and as your action each round for the duration, you can exert your will on one creature or object that you can see within range, causing the appropriate effect below. You can affect the same target round after round, or choose a new one at any time. If you switch targets, the prior target is no longer affected by the power.\n\n***Creature.*** You can try to move a Huge or smaller creature. The target must make a Strength saving throw. On a failed save, you move the creature up to 30 feet in any direction, including upward but not beyond the range of this power. Until the end of your next turn, the creature is restrained in your telekinetic grip. A creature lifted upward is suspended in mid-air.\n\nOn subsequent rounds, you can use your action to attempt to maintain your telekinetic grip on the creature by repeating the contest.\n\n***Object.*** You move an object that isn't being worn or carried and weighs up to 2,500 lbs up to 30 feet in any direction, but not beyond the range of this power.\n\nYou can exert fine control on objects with your telekinetic grip, such as manipulating a simple tool, opening a door or a container, stowing or retrieving an item from an open container, or pouring the contents from a vial.\n\n***Force Potency.*** When you cast this power using a force slot of 6th level or higher, the maximum object weight increases by 2,500 lbs for every slot level above 5th.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Telekinesis: Exert Will",
        "cadence": "oncePerTurn",
        "durationSpec": {
          "anchor": "endOfOwnNextTurn"
        },
        "summary": "Move a Huge or smaller creature up to 30 feet and restrain it until the end of your next turn (Strength saving throw), or move an unattended object up to 2,500 lbs (+2,500 lbs per slot above 5th)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Strength"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Restrained"
      ],
      "notes": [
        "Debuff (Huge or smaller creature): Restrained in telekinetic grip until the end of caster's next turn (Strength saving throw; moved up to 30 feet in any direction)"
      ]
    }
  },
  {
    "name": "Crush",
    "type": "Force",
    "level": 6,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "Choke",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You make a crushing gesture at a creature within range. The target must make a Constitution saving throw. On a failed save target takes 10d8 force damage and is paralyzed until the end of your next turn. On a successful save, the target takes half as much damage and is not paralyzed.\n\nYou can use a bonus action while the target is paralyzed to move the target up to 10 feet in any direction.\n\n***Force Potency.*** When you cast this power using a force slot of 7th level or higher, the damage increases by 1d8 for each slot level above 6th.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Crush: Move Target",
        "cadence": "unlimited",
        "summary": "Bonus action while the target is paralyzed by Crush (until end of your next turn): move the target up to 10 feet in any direction."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 10,
          "dieSize": 8,
          "flat": 0,
          "damageType": "force",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 6,
            "stepLevels": 1,
            "perStepDice": 1
          },
          "label": "paralyzed until end of your next turn (bonus action: move 10 ft)"
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "endOfOwnNextTurn"
    }
  },
  {
    "name": "Eruption",
    "type": "Force",
    "level": 6,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Convulsion",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You cause up to six pillars of stone to burst from places on the ground that you can see within range. Each pillar is a cylinder that has a diameter of 5 feet and a height of up to 30 feet. The ground where a pillar appears must be wide enough for its diameter, and you can target the ground under a creature if that creature is Medium or smaller. Each pillar has AC 5 and 30 hit points. When reduced to 0 hit points, a pillar crumbles into rubble, which creates an area of difficult terrain with a 10 - foot radius that lasts until the rubble is cleared. Each 5-foot-diameter portion of the area requires at least 1 minute to clear by hand.\n\nIf a pillar is created under a creature, that creature must succeed on a Dexterity saving throw or be lifted by the pillar. A creature can choose to fail the save. \n\nIf a pillar is prevented from reaching its full height because of a ceiling or other obstacle, a creature on the pillar takes 6d6 kinetic damage and is restrained, pinched between the pillar and the obstacle. The restrained creature can use an action to make a Strength or Dexterity check (the creature's choice) against the power's save DC. On a success, the creature is no longer restrained and must either move off the pillar or fall off it.\n\n***Force Potency.*** When you cast this power using a force slot of 7th level or higher, you can create two additional pillars for each slot level above 6th.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 6,
          "dieSize": 6,
          "flat": 0,
          "damageType": "kinetic",
          "label": "if crushed against ceiling/obstacle (restrained; up to 6 pillars, +2/slot)"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Force Chain Lightning",
    "type": "Force",
    "level": 6,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "150 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Force Lightning",
    "roles": [
      "Damage"
    ],
    "description": "You create a bolt of lightning that arcs toward a target of your choice that you can see within range. Three bolts then leap from that target to as many as three other targets, each of which must be within 30 feet of the first target. A target can be a creature or an object and can be targeted by only one of the bolts.\n\nA target must make a Dexterity saving throw. The target takes 10d8 lightning damage on a failed save, or half as much damage on a successful one.\n\n***Force Potency.*** When you cast this power using a force slot of 7th level or higher, one additional bolt leaps from the first target to another target for each slot level above 6th.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 10,
          "dieSize": 8,
          "flat": 0,
          "damageType": "lightning",
          "label": "primary + 3 leaping bolts within 30 ft (+1 bolt/slot)"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Greater Heal",
    "type": "Force",
    "level": 6,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Improved Heal",
    "roles": [
      "Healing"
    ],
    "description": "Choose a creature that you can see within range. A surge of positive energy washes through the creature, causing it to regain 70 hit points. This power also ends blindness, deafness, and any diseases affecting the target. This power has no effect on droids or constructs.\n\n***Force Potency.*** When you cast this power using a force slot of 7th level or higher, the healing increases by 10 for each slot level above 6th.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": true,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "healing",
          "diceCount": 0,
          "dieSize": 0,
          "flat": 70,
          "damageType": "healing",
          "scaling": {
            "mode": "upcast_flat",
            "baseLevel": 6,
            "stepLevels": 1,
            "perStepFlat": 10
          }
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Improved Force Immunity",
    "type": "Force",
    "level": 6,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (15-foot radius)",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Force Immunity",
    "roles": [
      "Utility"
    ],
    "description": "An immobile, faintly shimmering barrier springs into existence in a 15-foot radius around you and remains for the duration. The barrier moves with you.\n\nAny force power of 5th level or lower cast from outside the barrier can't affect creatures or objects within it, even if the power is cast using a higher level force slot. Such a power can target creatures and objects within the barrier, but the power has no effect on them. Similarly, the area within the barrier is excluded from the areas affected by such powers.\n\n***Force Potency.*** When you cast this power using a force slot of 7th level or higher, the barrier blocks powers of one level higher for each slot level above 6th.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "Immune to Force powers of 5th level or lower"
      ]
    },
    "activeEffects": [
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Improved Force Immunity (15-ft radius): force powers of 5th level or lower (+1 level/slot above 6th) cast from outside barrier cannot affect creatures/objects inside"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Mass Coerce Mind",
    "type": "Force",
    "level": 6,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "24 hours",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "Coerce Mind",
    "roles": [
      "Control"
    ],
    "description": "You suggest a course of activity (limited to a sentence or two) and influence with the Force up to twelve creatures of your choice that you can see within range and that can hear and understand you. Creatures that can't be charmed are immune to this effect. The suggestion must be worded in such a manner as to make the course of action sound reasonable. Asking the creature to harm itself automatically negates the effect of the power.\n\nEach target must make a Wisdom saving throw. On a failed save, it pursues the course of action you described to the best of its ability. The suggested course of action can continue for the entire duration. If the suggested activity can be completed in a shorter time, the power ends when the subject finishes what it was asked to do.\n\nYou can also specify conditions that will trigger a special activity during the duration. For example, you might suggest that a group of soldiers give all their money to the first beggar they meet. If the condition isn't met before the power ends, the activity isn't performed. If you or any of your companions damage a creature affected by this power, the power ends for that creature. This power has no effect on droids or constructs.\n\n***Force Potency.*** When you cast this power using a 7th-level force slot, the duration is 10 days. When you use an 8th-level force slot, the duration is 30 days. When you use a 9th-level force slot, the duration is a year and a day.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Wisdom"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 24,
      "unit": "hour"
    },
    "effects": {
      "targetDebuff": true,
      "notes": [
        "Debuff (up to 12 creatures; excludes droids/constructs and creatures immune to charmed): pursues reasonable suggested course of activity (ends for a creature if damaged by you or companions)"
      ]
    }
  },
  {
    "name": "Master Malacia",
    "type": "Force",
    "level": 6,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Mass Malacia",
    "roles": [
      "Control"
    ],
    "description": "Choose one creature that you can see within range. The creature reels with extreme dizziness and nausea for the duration. Creatures that can't be charmed are immune to this power.\n\nThe affected creature must use all of its movement to writhe in discomfort without leaving its space and has disadvantage on Dexterity saving throws and attack rolls. While the target is affected by this power, other creatures have advantage on attack rolls against it. As an action, an affected creature makes a Wisdom saving throw to regain control of itself. On a successful save, the power ends. This power has no effect on droids or constructs.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "dexSaveDisadv": true,
      "allAttackDisadv": true,
      "incomingAdvantage": true,
      "notes": [
        "Debuff (excludes droids/constructs and creatures immune to charmed): must spend all movement writhing in place; disadvantage on Dexterity saving throws and attack rolls; attacks against target have advantage; action to make a Wisdom saving throw to end"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Wisdom"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Wisdom"
        },
        "endOnSuccess": true,
        "note": "Affected creature can use its action to make a Wisdom saving throw to regain control, ending the power on a success."
      }
    ]
  },
  {
    "name": "Mind Prison",
    "type": "Force",
    "level": 6,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Mind Trap",
    "roles": [
      "Control",
      "Damage"
    ],
    "description": "You attempt to bind a creature within an illusory cell that only it perceives. One creature you can see within range must make an Intelligence saving throw. The target succeeds automatically if it is immune to being charmed. On a successful save, the target takes 5d10 psychic damage, and the power ends. On a failed save, the target takes 5d10 psychic damage, and you make the area immediately around the target's space appear dangerous to it in some way. You might cause the target to perceive itself as being surrounded by fire, a storm of blaster-fire, or deadly toxic gas, for example. Whatever form the illusion takes, the target can't see or hear anything beyond it and is restrained for the power's duration. If the target is moved out of the illusion, makes a melee attack through it, or reaches any part of its body through it, the target takes 10d10 psychic damage, and the power ends. This power has no effect on droids or constructs.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Restrained"
      ],
      "notes": [
        "Debuff (excludes droids/constructs and creatures immune to charmed): Restrained in illusory cell and cannot see or hear beyond it; takes 10d10 psychic damage and power ends if moved out or reaching/attacking through it"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 5,
          "dieSize": 10,
          "flat": 0,
          "damageType": "psychic",
          "label": "initial (even on save)"
        },
        {
          "kind": "damage",
          "diceCount": 10,
          "dieSize": 10,
          "flat": 0,
          "damageType": "psychic",
          "label": "leaving or reaching through illusion"
        }
      ],
      "saveAbility": "Intelligence",
      "saveEffect": "full"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Rage",
    "type": "Force",
    "level": 6,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Healing",
      "Utility"
    ],
    "description": "You endow yourself with endurance and martial prowess fueled by the Force. Until the power ends, you can't cast powers, and you gain the following benefits:\n\n- You gain 50 temporary hit points. If any of these remain when the power ends, they are lost.\n- You have advantage on attack rolls that you make with lightweapons and vibroweapons.\n- When you hit a target with a weapon attack, that target takes an extra 2d12 force damage.\n- You have proficiency with all armor, lightweapons, and vibroweapons.\n- You have proficiency in Strength and Constitution saving throws.\n- You can attack twice, instead of once, when you take the Attack action on your turn. You ignore this benefit if you already have a feature, like Extra Attack, that gives you extra attacks.\n\nImmediately after the power ends, you must succeed on a DC 15 Constitution saving throw or suffer one level of exhaustion.",
    "higherLevel": "",
    "effects": {
      "tempHPBase": 50,
      "meleeWeaponAdv": true,
      "weaponDamageDice": "+2d12 force",
      "strConSaveProf": true,
      "notes": [
        "+50 temporary HP, advantage on lightweapon/vibroweapon attacks, +2d12 force damage, Strength/Constitution save proficiency, Extra Attack; cannot cast powers"
      ]
    },
    "activeEffects": [
      {
        "type": "castingRestriction",
        "kind": "noCasting",
        "note": "Force Rage: cannot cast powers while active"
      },
      {
        "type": "hpMod",
        "tempHPFormula": "50 (lost when power ends)"
      },
      {
        "type": "attackDamageMod",
        "scope": "weapon",
        "extraDice": "2d12 force",
        "condition": "advantage on lightweapon and vibroweapon attacks"
      },
      {
        "type": "proficiency",
        "kind": "save",
        "target": "Strength",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "save",
        "target": "Constitution",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "armor",
        "target": "All armor",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "All lightweapons",
        "rank": 1
      },
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "All vibroweapons",
        "rank": 1
      },
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Force Rage: Extra Attack (2 attacks per Attack action); DC 15 Constitution save or 1 level of exhaustion when power ends"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [
        {
          "kind": "tempHP",
          "diceCount": 0,
          "dieSize": 0,
          "flat": 50,
          "damageType": "tempHP"
        },
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 12,
          "flat": 0,
          "damageType": "force",
          "label": "extra per weapon hit"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Scourge",
    "type": "Force",
    "level": 6,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Plague",
    "roles": [
      "Control"
    ],
    "description": "For the power's duration, your eyes become an inky void imbued with dread power. One creature of your choice within 60 feet of you that you can see must succeed on a Constitution saving throw or be affected by one of the following effects of your choice for the duration. On each of your turns until the power ends, you can use your action to target another creature but can't target a creature again if it has succeeded on a saving throw against this casting of *scourge.*\n\n***Asleep.*** The target falls unconscious. It wakes up if it takes any damage or if another creature uses its action to shake the sleeper awake.\n\n***Panicked.*** The target is frightened of you. On each of its turns, the frightened creature must take the Dash action and move away from you by the safest and shortest available route, unless there is nowhere to move. If the target moves to a place at least 60 feet away from you where it can no longer see you, this effect ends.\n\n***Sickened.*** The target has disadvantage on attack rolls and ability checks. At the end of each of its turns, it can make another Constitution saving throw. If it succeeds, the effect ends.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Scourge Gaze",
        "cadence": "oncePerTurn",
        "summary": "Target a creature within 60 ft (Constitution save): Asleep (unconscious), Panicked (frightened, must Dash away), or Sickened (disadvantage on attacks & ability checks; end-of-turn Constitution save ends)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Constitution"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Constitution"
        },
        "endOnSuccess": true,
        "note": "Sickened target repeats Constitution saving throw at the end of each of its turns, ending the effect on a success."
      }
    ]
  },
  {
    "name": "Telekinetic Burst",
    "type": "Force",
    "level": 6,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (60-foot line)",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Telekinetic Storm",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "A beam of Force energy flashes out from your hand in a 5-foot-wide, 60-foot-long line. Each creature in the line must make a Constitution saving throw. On a failed save, a creature takes 8d6 force damage and is knocked prone. On a successful save, it takes half as much damage and isn't knocked prone. \n\nYou can create a new telekinetic gust as your action on your turn until the power ends.\n\n***Force Potency.*** When you cast this power using a force slot of 7th level or higher, the damage increases by 2d6 for each slot level above 6th.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Telekinetic Burst Gust",
        "cadence": "oncePerTurn",
        "summary": "Create a new 5-by-60-ft line: Constitution save for 8d6 force (+2d6/slot above 6th) and knocked prone (half damage and not prone on success)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 8,
          "dieSize": 6,
          "flat": 0,
          "damageType": "force",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 6,
            "stepLevels": 1,
            "perStepDice": 2
          },
          "label": "5×60-ft line (knocked prone on fail)"
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "True Sight",
    "type": "Force",
    "level": 6,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "1 hour",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "Force Sight",
    "roles": [
      "Utility"
    ],
    "description": "You shift your vision to see through use of the Force, \n\ngiving you the ability to see things as they actually are. For the duration, you have truesight and notice secret doors hidden by powers, all out to a range of 120 feet.",
    "higherLevel": "",
    "effects": {
      "senses": [
        "Truesight 120 ft"
      ]
    },
    "activeEffects": [
      {
        "type": "sense",
        "kind": "truesight",
        "range": 120
      },
      {
        "type": "contextualNote",
        "surface": "skills",
        "title": "True Sight",
        "text": "Notice secret doors hidden by powers within 120 ft."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "hour"
    }
  },
  {
    "name": "Wall of Light",
    "type": "Force",
    "level": 6,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "90 feet",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You conjure an immense manifestation of destructive light side Force energy. The wall appears within range and lasts for the duration. You can make a straight wall up to 100 feet long, 20 feet high, and 5 feet thick, or a ringed wall up to 60 feet in diameter, 20 feet high, and 5 feet thick. The wall provides three-quarters cover and its space is difficult terrain.\n\nWhen a creature enters the wall's area for the first time on a turn or starts its turn there, it must make a Dexterity saving throw. On a failed save, the creature takes 6d10 force damage, or half as much on a success.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Wall of Light",
        "text": "Conjured wall (100×20×5 ft or 60-ft-diameter ring): three-quarters cover, difficult terrain, and 6d10 force on enter/start of turn (Dexterity save half)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 6,
          "dieSize": 10,
          "flat": 0,
          "damageType": "force",
          "label": "enter or start turn in wall"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "enterArea",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "save": {
          "ability": "Dexterity"
        },
        "formula": "6d10",
        "note": "Creature entering the Wall of Light for the first time on a turn makes a Dexterity saving throw for 6d10 force damage (half on success)."
      },
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "save": {
          "ability": "Dexterity"
        },
        "formula": "6d10",
        "note": "Creature starting its turn in the Wall of Light makes a Dexterity saving throw for 6d10 force damage (half on success)."
      }
    ]
  },
  {
    "name": "Wrack",
    "type": "Force",
    "level": 6,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Plague",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You wrack the body of a creature that you can see with a virulent, disease-like condition. The target must make a Constitution saving throw. On a failed save, it takes 14d6 necrotic damage, or half as much damage on a successful save. The damage can't reduce the target's hit points below 1. If the target fails the saving throw, its hit point maximum is reduced for 1 hour by an amount equal to the necrotic damage it took. Any effect that removes a disease allows a creature's hit point maximum to return to normal immediately.\n\n***Force Potency.*** If you cast this power using a force slot of 7th level or higher, the power deals an extra 2d6 damage for each slot level above 6th.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 14,
          "dieSize": 6,
          "flat": 0,
          "damageType": "necrotic",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 6,
            "stepLevels": 1,
            "perStepDice": 2
          },
          "label": "cannot reduce HP below 1; failed save reduces max HP for 1 hour"
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Destroy Droid",
    "type": "Force",
    "level": 7,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet (30-foot cube)",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Disable Droid",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "Choose a point that you can see within range. Each droid or construct  must succeed on a Constitution saving throw or be paralyzed for the duration. At the beginning of each of its turns, an affected target takes energy damage equal to twice your forcecasting ability modifier and then repeats this saving throw. On a success, the power ends on the target.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Paralyzed"
      ],
      "notes": [
        "Debuff (30-ft cube, droids/constructs only): Paralyzed; at start of each turn takes energy damage equal to twice your forcecasting ability modifier and repeats Constitution saving throw"
      ]
    },
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Destroy Droid",
        "text": "Target droids and constructs in 30-foot cube (Constitution saving throw): Paralyzed; at the start of each turn takes energy damage equal to twice your forcecasting ability modifier and repeats the Constitution saving throw."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 0,
          "flat": 0,
          "addCastingMod": true,
          "castingModMultiplier": 2,
          "damageType": "energy",
          "label": "start of target's turn (droids/constructs only)"
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "damage",
        "formula": "2×{forceMod}",
        "note": "Paralyzed droid or construct takes energy damage equal to twice your forcecasting ability modifier at the start of each of its turns."
      },
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Constitution"
        },
        "endOnSuccess": true,
        "note": "After taking start-of-turn energy damage, paralyzed droid or construct repeats its Constitution saving throw, ending the power on a success."
      }
    ]
  },
  {
    "name": "Force Lightning Cone",
    "type": "Force",
    "level": 7,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (60-foot cone)",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Force Chain Lightning",
    "roles": [
      "Damage"
    ],
    "description": "Lightning arcs from your hands. Each creature in a 60-foot cone must make a Dexterity saving throw. A creature takes 12d6 lightning damage on a failed save, or half as much on a successful one.\n\n***Force Potency.*** When you cast this power using a force slot of 8th level or higher, the damage increases by 2d6 for each slot level above 7th.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 12,
          "dieSize": 6,
          "flat": 0,
          "damageType": "lightning",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 7,
            "stepLevels": 1,
            "perStepDice": 2
          },
          "label": "60-ft cone"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Force Mend",
    "type": "Force",
    "level": 7,
    "alignment": "Light",
    "castingPeriod": "Minute",
    "castingPeriodText": "1 minute",
    "range": "Touch",
    "duration": "1 hour",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Healing"
    ],
    "description": "You touch a creature and stimulate its natural healing ability. The target regains 4d8+15 hit points. For the duration of the power, the target regains 1 hit point at the start of each of its turns (10 hit points each minute).\n\nIf the creature has a severed part you hold it to the stump, the power instantaneously causes the limb to knit to the stump.\n\nThis power has no effect on droids or constructs.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "hpMod",
        "healingMod": "Regain 1 HP at start of each turn (10 HP/min) for 1 hr after initial 4d8+15 heal; knits severed limbs"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": true,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "healing",
          "diceCount": 4,
          "dieSize": 8,
          "flat": 15,
          "damageType": "healing"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "hour"
    },
    "turnTriggers": [
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "heal",
        "formula": "1",
        "note": "Regain 1 HP at start of each turn (10 HP/min for 1 hour)"
      }
    ]
  },
  {
    "name": "Force Project",
    "type": "Force",
    "level": 7,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 1 day",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You create an illusory copy of yourself that lasts for the duration. The copy can appear at any location that you have seen before, regardless of intervening obstacles. The illusion looks and sounds like you but is intangible. If the illusion takes any damage, it disappears, and the power ends. \n\nYou can use your action to move this illusion up to twice your speed, and make it gesture, speak, and behave in whatever way you choose. It mimics your mannerisms perfectly.\n\nYou can see through its eyes and hear through its ears as if you were in its space. On your turn as a bonus action, you can switch from using its senses to using your own, or back again. While you are using its senses, you are blinded and deafened in regard to your own surroundings.\n\nPhysical interaction with the image reveals it to be an illusion, because things can pass through it. A creature that uses its action to examine the image can determine that it is an illusion with a successful Intelligence (Investigation) check against your force save DC. If a creature discerns the illusion for what it is, the creature can see through the image, and any noise it makes sounds hollow to the creature.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Move Force Project",
        "cadence": "oncePerTurn",
        "durationSpec": {
          "anchor": "instant"
        },
        "summary": "Move your intangible illusory copy up to twice your speed and make it speak, gesture, and behave as you choose."
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Force Project: Switch Senses",
        "cadence": "oncePerTurn",
        "durationSpec": {
          "anchor": "instant"
        },
        "summary": "Switch between your illusory copy's senses and your own (blinded and deafened to your own surroundings while using its senses)."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Improved Revitalize",
    "type": "Force",
    "level": 7,
    "alignment": "Light",
    "castingPeriod": "Minute",
    "castingPeriodText": "10 minutes",
    "range": "Touch",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Revitalize",
    "roles": [
      "Healing"
    ],
    "description": "You return a dead creature you touch to life, provided that it has been dead no longer than 1 hour. If the creature's soul is both willing and at liberty to rejoin the body, the creature returns to life with all its hit points. This power has no effect on droids or constructs.\t\n\nThis power also neutralizes any poisons and cures diseases that affected the creature at the time it died. \n\nThis power closes all mortal wounds and restores any missing body parts.\t\n\nComing back from the dead is an ordeal. The target takes a -4 penalty to all attack rolls, saving throws, and ability checks. Every time the target finishes a long rest, the penalty is reduced by 1 until it disappears.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Master Pyrokinesis",
    "type": "Force",
    "level": 7,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "150 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Greater Pyrokinesis",
    "roles": [
      "Damage"
    ],
    "description": "A storm made up of sheets of roaring, Force-enhanced flame appears in a location you choose within range. The area of the storm consists of up to ten 10-foot cubes, which you can arrange as you wish. Each cube must have at least one face adjacent to the face of another cube. Each creature in the area must make a Dexterity saving throw. It takes 7d10 energy damage on a failed save, or half as much damage on a successful one. A creature in the area of more than one cube is affected only once.\n\nThe flame damages objects in the area and ignites flammable objects that aren't being worn or carried.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 7,
          "dieSize": 10,
          "flat": 0,
          "damageType": "energy",
          "label": "up to ten adjacent 10-ft cubes (affected once)"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Master Saber Throw",
    "type": "Force",
    "level": 7,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (90-foot line)",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Greater Saber Throw",
    "roles": [
      "Damage"
    ],
    "description": "When you cast this power, you must be wielding at least one lightweapon or vibroweapon, otherwise the power fails. When you cast this power, you can throw two weapons, striking creatures in two lines originating from yourself, both 90 feet long and 5 feet wide, or you can throw one weapon in a 90-foot long, 5-foot wide line of your choice originating from yourself and change its direction to move in a second identical line of your choice within range. Each creature in a line must make a Dexterity saving throw. A creature takes 5d8 damage of the same type as the weapon's damage and 5d8 force damage on a failed save, or half as much damage on a successful one. A creature in the area of more than one line is affected only once. The weapons then immediately return to your hand.\n\n***Force Potency.*** When you cast this power using a force slot of 8th level or higher, the weapon damage and force damage each increase by 1d8 for each slot level above 7th.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 5,
          "dieSize": 8,
          "flat": 0,
          "damageType": "weapon",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 7,
            "stepLevels": 1,
            "perStepDice": 1
          }
        },
        {
          "kind": "damage",
          "diceCount": 5,
          "dieSize": 8,
          "flat": 0,
          "damageType": "force",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 7,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Master Speed",
    "type": "Force",
    "level": 7,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Knight Speed",
    "roles": [
      "Mobility",
      "Utility"
    ],
    "description": "Choose up to two willing creatures that you can see within range. Until the power ends, each targets' speed is doubled, they gain a +2 bonus to AC, they have advantage on Dexterity saving throws, and they gain an additional action on each of their turns. That action can be used only to take the Attack (one weapon attack only), Dash, Disengage, Hide, or the Use an Object Action. \n\nWhen the power ends, each target can't move or take actions until after its next turn, as a wave of lethargy sweeps over it.\n\n***Force Potency.*** When you cast this power using a force slot of 8th-level or higher, you can target one additional creature for each slot level above 7th.",
    "higherLevel": "",
    "effects": {
      "acBonus": 2,
      "speedMultiplier": 2,
      "dexSaveAdv": true,
      "notes": [
        "Additional action (Attack 1, Dash, Disengage, Hide, Use an Object)"
      ]
    },
    "activeEffects": [
      {
        "type": "speed",
        "mode": "walk",
        "multiplier": 2
      },
      {
        "type": "acBonus",
        "value": 2
      },
      {
        "type": "saveMod",
        "abilities": [
          "Dexterity"
        ],
        "mode": "advantage"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Master Speed Extra Action",
        "cadence": "oncePerTurn",
        "summary": "Additional action each turn: Attack (1 weapon attack only), Dash, Disengage, Hide, or Use an Object (1-turn lethargy when ended)."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Ruin",
    "type": "Force",
    "level": 7,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "Wound",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You channel the dark side of the Force to desecrate a creature you can see within range, causing waves of intense pain to assail it. If the target has 100 hit points or fewer, it is subject to crippling pain. Otherwise, the power has no effect on it. \n\nWhile the target is affected by crippling pain, any speed it has can be no higher than 10 feet. The target also has disadvantage on attack rolls, ability checks, and saving throws, other than Constitution saving throws. Finally, if the target tries to cast a power, it must first succeed on a Constitution saving throw, or the casting fails and the power is wasted.\n\nA target suffering this pain can make a Constitution saving throw at the end of each of its turns. On a successful save, the pain ends.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [],
      "saveAbility": "Constitution",
      "hpThreshold": 100
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    },
    "effects": {
      "targetDebuff": true,
      "speedMax": 10,
      "allAttackDisadv": true,
      "allCheckDisadv": true,
      "saveDisadvAbilities": [
        "Strength",
        "Dexterity",
        "Intelligence",
        "Wisdom",
        "Charisma"
      ],
      "notes": [
        "Debuff (≤100 HP): speed capped at 10 feet; disadvantage on attack rolls, ability checks, and non-Constitution saving throws; Constitution saving throw required to cast a power; repeats Constitution saving throw at end of each turn"
      ]
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Constitution"
        },
        "endOnSuccess": true,
        "note": "Target suffering crippling pain makes a Constitution saving throw at the end of each of its turns, ending the pain on a success."
      }
    ]
  },
  {
    "name": "Whirlwind",
    "type": "Force",
    "level": 7,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "300 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "A whirlwind howls down to a point that you can see on the ground within range. The whirlwind is a 10-foot-radius, 30-foot-high cylinder centered on that point. Until the power ends, you can use your action to move \n\nthe whirlwind up to 30 feet in any direction along the ground. The whirlwind sucks up any Medium or smaller objects that aren't secured to anything and that aren't worn or carried by anyone.\n\nA creature must make a Dexterity saving throw the first time on a turn that it enters the whirlwind or that the whirlwind enters its space, including when the whirlwind first appears. A creature takes 10d6 kinetic damage on a failed save, or half as much damage on a successful one. Additionally, a Large or smaller creature that fails the save must succeed on a Strength saving throw or become restrained in the whirlwind until the power ends. When a creature starts its turn restrained by the whirlwind, the creature is pulled 5 feet higher inside it, unless the creature is at the top. A restrained creature moves with the whirlwind and falls when the power ends, unless the creature has some means to stay aloft.\n\nA restrained creature can use an action to make a Strength or Dexterity check against your force save DC. If successful, the creature is no longer restrained by the whirlwind and is hurled 3d6x10 feet away from it in a random direction.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Move Whirlwind",
        "cadence": "oncePerTurn",
        "summary": "Move the 10-ft-radius, 30-ft-high whirlwind up to 30 ft along the ground; creatures entering or entered make a Dexterity save for 10d6 kinetic (half on success) and Large or smaller targets failing must make a Strength save or be restrained."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 10,
          "dieSize": 6,
          "flat": 0,
          "damageType": "kinetic",
          "label": "10-ft-radius cylinder; failed save triggers Strength save vs restrained"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "enterArea",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "save": {
          "ability": "Dexterity"
        },
        "formula": "10d6",
        "note": "First time on a turn a creature enters the whirlwind or it enters its space: Dexterity save for 10d6 kinetic (half on success); Large or smaller target that fails makes a Strength save or is restrained."
      },
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "prompt",
        "inArea": true,
        "note": "Restrained creature is pulled 5 ft higher inside the whirlwind (Action: Strength or Dexterity check vs Force save DC to escape and be hurled 3d6×10 ft)."
      }
    ]
  },
  {
    "name": "Death Field",
    "type": "Force",
    "level": 8,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "90 feet (30-foot cube)",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Siphon Life",
    "roles": [
      "Damage",
      "Healing"
    ],
    "description": "You draw the life force from every creature in a 30-foot cube centered on a point you choose within range. Each creature in that area must make a Constitution saving throw. A creature takes 10d8 necrotic damage on a failed save, or half as much damage on a successful one. If you reduce a hostile creature to 0 hit points, you gain temporary hit points equal to half the damage dealt. This power has no effect on droids or constructs.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 10,
          "dieSize": 8,
          "flat": 0,
          "damageType": "necrotic",
          "label": "30-ft cube (no effect on droids/constructs; 0 HP kill grants half damage as temp HP)"
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Dominate Monster",
    "type": "Force",
    "level": 8,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Dominate Mind",
    "roles": [
      "Control"
    ],
    "description": "You attempt to beguile a creature that you can see within range. It must succeed on a Wisdom saving throw or be charmed by you for the duration. If you or creatures that are friendly to you are fighting it, it has advantage on the saving throw.\n\nWhile the creature is charmed, you have a telepathic link with it as long as you are within 1 mile of it. You can use this telepathic link to issue commands to the creature while you are conscious (no action required), which it does its best to obey. You can specify a simple and general course of action, such as \"Attack that creature,\" \"Run over there,\" or \"Fetch that object.\" If the creature completes the order and doesn't receive further direction from you, it defends and preserves itself to the best of its ability.\n\nYou can use your action to take total and precise control of the target. Until the end of your next turn, the creature takes only the actions you choose, and doesn't do anything that you don't allow it to do. During this time, you can also cause the creature to use a reaction, but this requires you to use your own reaction as well.\n\nEach time the target takes damage, it makes a new Wisdom saving throw against the power. If the saving throw succeeds, the power ends. This power has no effect on droids or constructs.\n\n***Force Potency.*** When you cast this power with a 9th-level force slot, the duration is concentration, up to 8 hours.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Dominate Monster: Total Control",
        "summary": "Take total and precise control of the charmed creature until the end of your next turn.",
        "durationSpec": {
          "anchor": "endOfOwnNextTurn"
        },
        "cadence": "oncePerTurn"
      },
      {
        "type": "actionGrant",
        "zone": "reaction",
        "reactionKind": "standard",
        "name": "Dominate Monster: Command Reaction",
        "summary": "While maintaining total control of the charmed creature, spend your reaction to have it use its reaction."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Wisdom"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Charmed"
      ],
      "notes": [
        "Debuff (no droids/constructs): Charmed (advantage on Wisdom saving throw if fighting you); telepathic commands within 1 mile; repeats Wisdom saving throw when taking damage"
      ]
    }
  },
  {
    "name": "Earthquake",
    "type": "Force",
    "level": 8,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "500 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Eruption",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You create a seismic disturbance at a point on the ground that you can see within range. For the duration, an intense tremor rips through the ground in a 100-foot-radius circle centered on that point and shakes creatures and structures in contact with the ground in that area.\n\nThe ground in the area becomes difficult terrain. Each creature on the ground that is concentrating must make a Constitution saving throw. On a failed save, the creature's concentration is broken.\n\nWhen you cast this power and at the end of each turn you spend concentrating on it, each creature on the ground in the area must make a Dexterity saving throw. On a failed save, the creature is knocked prone. \n\nThis power can have additional effects depending on the terrain in the area, as determined by the GM.\n\n***Fissures.*** Fissures open throughout the power's area at the start of your next turn after you cast the power. A total of 1d6 such fissures open in locations chosen by the GM. Each is 1d10 x 10 feet deep, 10 feet wide, and extends from one edge of the power's area to the opposite side. A creature standing on a spot where a fissure opens must succeed on a Dexterity saving throw or fall in. A creature that successfully saves moves with the fissure's edge as it opens.\n\nA fissure that opens beneath a structure causes it to automatically collapse (see below).\n\n***Structures.*** The tremor deals 50 kinetic damage to any structure in contact with the ground in the area when you cast the power and at the start of each of your turns until the power ends. If a structure drops to 0 hit points, it collapses and potentially damages nearby creatures. A creature within half the distance of a structure's height must make a Dexterity saving throw. On a failed save, the creature takes 5d6 kinetic damage, is knocked prone, and is buried in the rubble, requiring a DC 20 Strength (Athletics) check as an action to escape. The GM can adjust the DC higher or lower, depending on the nature of the rubble. On a successful save, the creature takes half as much damage and doesn't fall prone or become buried.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Earthquake",
        "text": "100-foot-radius difficult terrain: concentrating creatures on the ground make a Constitution saving throw or lose concentration; creatures on the ground make a Dexterity saving throw on cast and at end of each turn concentrating or fall prone; 1d6 fissures open at start of next turn; structures take 50 kinetic damage on cast and at start of each of your turns (collapse: Dexterity saving throw for 5d6 kinetic damage, half on success, plus prone and buried)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 5,
          "dieSize": 6,
          "flat": 0,
          "damageType": "kinetic",
          "label": "collapsing structure"
        },
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 0,
          "flat": 50,
          "damageType": "kinetic",
          "label": "structures (cast & start of your turn)"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "source",
        "kind": "condition",
        "inArea": true,
        "save": {
          "ability": "Dexterity"
        },
        "note": "At the end of each turn you spend concentrating, each creature on the ground in the 100-foot-radius area makes a Dexterity saving throw or is knocked prone."
      },
      {
        "timing": "startOfTurn",
        "actor": "source",
        "kind": "damage",
        "inArea": true,
        "formula": "50",
        "note": "At the start of each of your turns, tremor deals 50 kinetic damage to structures in contact with the ground in the area (collapsing structures force a Dexterity saving throw for 5d6 kinetic damage, half on success, plus prone and buried)."
      }
    ]
  },
  {
    "name": "Force Link",
    "type": "Force",
    "level": 8,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Unlimited",
    "duration": "24 hours",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "Force Meld",
    "roles": [
      "Utility"
    ],
    "description": "You create a telepathic link between yourself and a willing creature with which you are familiar. Until the power ends, you and the target can instantaneously share words, images, sounds, and other sensory messages with one another through the link, and the target recognizes you as the creature it is communicating with. The power enables a creature with an Intelligence score of at least 1 to understand the meaning of your words and take in the scope of any sensory messages you send to it. This power has no effect on droids or constructs.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "sense",
        "kind": "telepathy",
        "range": 0,
        "note": "Unlimited telepathic link with one familiar willing creature (Force Link, 24 hours; excludes droids and constructs)"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 24,
      "unit": "hour"
    }
  },
  {
    "name": "Maddening Darkness",
    "type": "Force",
    "level": 8,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "150 feet",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Shroud of Darkness",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "Terrifying darkness spreads from a point you choose within range to fill a 60-foot-radius sphere until the power ends. The darkness spreads around corners. A creature with darkvision can't see through this darkness. Unenhanced light, as well as light created by powers of 8th level or lower, can't illuminate the area.\n\nShrieks, gibbering, and mad laughter can be heard within the sphere. Whenever a creature starts its turn in the sphere, it must make a Wisdom saving throw, taking 8d8 psychic damage on a failed save, or half as much damage on a successful one.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Maddening Darkness",
        "text": "60-ft-radius sphere of darkness (blocks darkvision and light from powers of 8th level or lower): creatures starting their turn inside make a Wisdom save for 8d8 psychic (half on success)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 8,
          "dieSize": 8,
          "flat": 0,
          "damageType": "psychic",
          "label": "60-ft-radius sphere (start of turn)"
        }
      ],
      "saveAbility": "Wisdom",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "save": {
          "ability": "Wisdom"
        },
        "formula": "8d8",
        "note": "Creature starting its turn in the 60-ft-radius sphere makes a Wisdom saving throw for 8d8 psychic damage (half on success)."
      }
    ]
  },
  {
    "name": "Master Force Barrier",
    "type": "Force",
    "level": 8,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Improved Force Barrier",
    "roles": [
      "Utility"
    ],
    "description": "This power massively bolsters your allies with toughness and resolve. Creatures of your choice in a 30-foot radius around you when you cast this power gain the following benefits:\n- The creature sheds dim light in a 5-foot radius.\n- The creature has advantage on all saving throws\n- Other creatures have disadvantage on attack rolls against them.\n- When a dark side creature hits them with a melee attack, that creature must make a Constitution saving throw or be blinded until the power ends.",
    "higherLevel": "",
    "effects": {
      "allSaveAdv": true,
      "incomingDisadvantage": true,
      "notes": [
        "30-foot aura: shed 5-foot dim light, advantage on all saving throws, incoming attacks have disadvantage, and dark side melee attackers make a Constitution saving throw or are blinded until the power ends"
      ]
    },
    "activeEffects": [
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage"
      },
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Master Force Barrier (30-foot aura): shed 5-foot dim light, attacks against you have disadvantage, and dark side melee attackers must make a Constitution saving throw or be blinded until the power ends."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Constitution"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Master Force Immunity",
    "type": "Force",
    "level": 8,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (10-foot-radius sphere)",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Improved Force Immunity",
    "roles": [
      "Utility"
    ],
    "description": "A 10-foot-radius faintly shimmering barrier surrounds you. Within the sphere, powers can't be cast and enhanced items become mundane. Until the power ends, the sphere moves with you, centered on you.\n\nPowers and other enhanced effects are suppressed in the sphere and can't protrude into it. A slot expended to cast a suppressed power is consumed. While an effect is suppressed, it doesn't function, but the time it spends suppressed counts against its duration.\n\n***Targeted Effects.*** Powers and other enhanced effects that target a creature or an object in the sphere have no effect on that target.\n\n***Enhanced Areas.*** The area of another power or enhanced effect, such as _force storm_, can't extend into the sphere. If the sphere overlaps an enhanced area, the part of the area that is covered by the sphere is suppressed.\n\n***Powers.*** Any active power or other enhanced effect on a creature or an object in the sphere is suppressed while the creature or object is in it.\n\n***Enhanced Items.*** The properties and powers of enhanced items are suppressed in the sphere. For example, a +1 vibrosword in the sphere functions as an unenhanced vibrosword.\n\nAn enhanced weapon's properties and powers are suppressed if it is used against a target in the sphere or wielded by an attacker in the sphere. If an enhanced weapon or a piece of enhanced ammunition fully leaves the sphere (for example, if you fire an enhanced shot or throw an enhanced saberspear at a target outside the sphere), the enhancement of the item ceases to be suppressed as soon as it exits.\n\n***Enhanced Travel.*** Teleportation fails to work in the sphere, whether the sphere is the destination or the departure point for such enhanced travel. A portal to another location temporarily closes while in the sphere.\n\n***Creatures and Objects.*** A creature or object summoned or created by powers temporarily winks out of existence in the sphere. Such a creature instantly reappears once the space the creature occupied is no longer within the sphere.\n\n***Tech Override/Sever Force.*** Powers and enhanced effects such as *sever force* have no effect on the sphere. Likewise, the spheres created by different scrambling field powers don't nullify each other.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "10-ft sphere: powers cannot be cast; active powers, enhanced items, and teleportation are suppressed inside"
      ]
    },
    "activeEffects": [
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Master Force Immunity (10-ft sphere): antimagic/power-suppression field; powers can't be cast, enhanced items & active powers suppressed inside"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Master Force Scream",
    "type": "Force",
    "level": 8,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (60-foot radius)",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "Improved Force Scream",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You emit a cacophonous scream imbued with the power of the Force. Each creature you choose within 60 feet of you must succeed on a Constitution saving throw. On a failed save, a creature takes 6d6 psychic damage, 6d6 sonic damage, is deafened and blinded for 1 minute, and knocked prone. On a successful save, it takes half as much damage and isn't deafened, blinded, or knocked prone.\n\nA creature blinded by this power makes another Constitution saving throw at the end of each of its turns. On a successful save, it is no longer blinded.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Master Force Scream",
        "text": "Failed-save targets within 60 ft are deafened and blinded for 1 minute and knocked prone (end-of-turn Constitution save ends blinded)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 6,
          "dieSize": 6,
          "flat": 0,
          "damageType": "psychic",
          "label": "60-ft radius (deafened & blinded 1 min, prone on fail)"
        },
        {
          "kind": "damage",
          "diceCount": 6,
          "dieSize": 6,
          "flat": 0,
          "damageType": "sonic"
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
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
          "ability": "Constitution"
        },
        "endOnSuccess": true,
        "note": "Blinded target repeats Constitution saving throw at the end of each of its turns, ending the blinded condition on a success (deafened lasts 1 minute)."
      }
    ]
  },
  {
    "name": "Mind Blank",
    "type": "Force",
    "level": 8,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "24 hours",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "Mind Trap",
    "roles": [
      "Utility"
    ],
    "description": "Until the power ends, one willing creature you touch is immune to psychic and sonic damage, any effect that would sense its emotions or read its thoughts, and the charmed condition. The power foils powers or effects of similar power used to affect the target's mind or to gain information about the target.",
    "higherLevel": "",
    "effects": {
      "immunities": [
        "psychic",
        "sonic",
        "Charmed"
      ]
    },
    "activeEffects": [
      {
        "type": "defense",
        "kind": "immunity",
        "damageType": "psychic"
      },
      {
        "type": "defense",
        "kind": "immunity",
        "damageType": "sonic"
      },
      {
        "type": "conditionImmunity",
        "condition": "Charmed",
        "mode": "immune"
      },
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Mind Blank (24 hrs): immune to mind-reading, emotion-sensing, and mind-affecting/divination powers"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 24,
      "unit": "hour"
    }
  },
  {
    "name": "Stasis Field",
    "type": "Force",
    "level": 8,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet (30-foot cube)",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Stasis",
    "roles": [
      "Control"
    ],
    "description": "Choose a point that you can see within range. Each creature within range of that point must succeed on a Wisdom saving throw or be paralyzed for the duration. At the end of each of a target's turns, it can make another Wisdom saving throw. On a success, the power ends on the target. This power has no effect on droids or constructs. \n\n***Force Potency.*** When you cast this power using a force slot of 9th level, the size of the cube increases to 40 feet.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Paralyzed"
      ],
      "notes": [
        "Debuff (30-foot cube, 40-foot cube at 9th level; no droids/constructs): Paralyzed; repeats Wisdom saving throw at end of each turn"
      ]
    },
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Stasis Field",
        "text": "Area debuff in 30-foot cube (Wisdom saving throw; 40-foot cube at 9th level): Paralyzed for the duration (repeat Wisdom saving throw at end of each turn; no effect on droids/constructs)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Wisdom"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Wisdom"
        },
        "endOnSuccess": true,
        "note": "Paralyzed target repeats Wisdom saving throw at the end of each of its turns, ending the power on a success."
      }
    ]
  },
  {
    "name": "Telekinetic Wave",
    "type": "Force",
    "level": 8,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "150 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Telekinetic Burst",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You manipulate the Force in a 60-foot radius centered on a point you choose within range. Each creature in that area must make a Constitution saving throw. On a failed save, a creature takes 12d6 force damage, is knocked prone, and moved 5 feet in a direction of your choice. On a successful save, it takes half as much damage and isn't knocked prone or moved.\n\n***Force Potency.*** When you cast this power using a force slot of 9th level, the damage increases by 2d6.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 12,
          "dieSize": 6,
          "flat": 0,
          "damageType": "force",
          "label": "60-ft radius (prone & moved 5 ft on fail)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 8,
            "stepLevels": 1,
            "perStepDice": 2
          }
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Force Storm",
    "type": "Force",
    "level": 9,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "150 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Force Lightning Cone",
    "roles": [
      "Damage"
    ],
    "description": "A crackling storm of lightning with a diameter of 60 feet and a height of 120 feet appears in a location you choose within range. Whenever a creature enters the storm or starts its turn there, it must make a Dexterity saving throw. On a failed save, it takes 30d6 lightning damage or half as much as a successful one.\n\nThe power damages objects in the area and ignites flammable objects that aren't being worn or carried.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Force Storm",
        "text": "60-ft-diameter, 120-ft-high lightning storm: creatures entering or starting their turn inside make a Dexterity save for 30d6 lightning (half on success); damages objects and ignites flammables."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 30,
          "dieSize": 6,
          "flat": 0,
          "damageType": "lightning",
          "label": "60-ft diameter × 120-ft high (enter / start of turn)"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "enterArea",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "save": {
          "ability": "Dexterity"
        },
        "formula": "30d6",
        "note": "Creature entering the Force Storm makes a Dexterity saving throw for 30d6 lightning damage (half on success)."
      },
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "save": {
          "ability": "Dexterity"
        },
        "formula": "30d6",
        "note": "Creature starting its turn in the Force Storm makes a Dexterity saving throw for 30d6 lightning damage (half on success)."
      }
    ]
  },
  {
    "name": "Kill",
    "type": "Force",
    "level": 9,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Ruin",
    "roles": [
      "Damage"
    ],
    "description": "You compel one creature you can see within range to die instantly. If the creature you choose has 100 hit points or fewer, it dies. Otherwise, the power has no effect.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "hpThreshold": 100,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Mass Hysteria",
    "type": "Force",
    "level": 9,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Hysteria",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "Drawing on the deepest fears of a group of creatures, you create illusory creatures in their minds, manifesting their worst nightmares as an implacable threat visible only to them. Each creature in a 30-foot-radius sphere is frightened for the duration of the power. At the end of each of the frightened creature's turns, it must succeed on a Wisdom saving throw or take 5d10 psychic damage. On a successful save, the power ends for that creature. This power has no effect on droids or constructs.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Frightened"
      ],
      "notes": [
        "Debuff (30-foot-radius sphere, no droids/constructs): Frightened; at end of each turn makes a Wisdom saving throw or takes 5d10 psychic damage, ending on a success"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 5,
          "dieSize": 10,
          "flat": 0,
          "damageType": "psychic"
        }
      ],
      "saveAbility": "Wisdom",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Wisdom"
        },
        "formula": "5d10",
        "endOnSuccess": true,
        "note": "Frightened creature makes a Wisdom saving throw at the end of each of its turns, taking 5d10 psychic damage on a failure or ending the power on a success."
      }
    ]
  },
  {
    "name": "Master Battle Meditation",
    "type": "Force",
    "level": 9,
    "alignment": "Universal",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (30-foot radius)",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "Improved Battle Meditation",
    "roles": [
      "Utility",
      "Control"
    ],
    "description": "You exude an aura out to 30 feet that boosts the morale and overall battle prowess you and your allies while simultaneously reducing the opposition's combat-effectiveness by eroding their will to fight. \n\nWhenever you or a friendly creature within your meditation makes an attack roll or a saving throw, they can roll a d8 and add the number rolled to the attack roll or saving throw. \n\nWhenever a hostile creature enters your meditation or starts its turn there, it must make a Charisma saving throw. On a failed save, it must roll a d8 and subtract the number rolled from each attack roll or saving throw it makes before the end of your next turn. On a successful save, it is immune to this power for 1 day.",
    "higherLevel": "",
    "effects": {
      "attackBonus": "+1d8",
      "saveBonus": "+1d8",
      "notes": [
        "30-foot aura boosting allies (+1d8) and hampering hostiles (−1d8) on attack rolls and saving throws"
      ]
    },
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Master Battle Meditation",
        "text": "+1d8 to attack rolls for you and friendly creatures within 30 feet (hostiles make a Charisma saving throw or subtract 1d8 from attacks and saving throws until the end of your next turn)."
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "die",
        "value": "1d8",
        "condition": "Master Battle Meditation (30-ft aura)"
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Charisma"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "enterArea",
        "actor": "target",
        "kind": "prompt",
        "inArea": true,
        "save": {
          "ability": "Charisma"
        },
        "formula": "-1d8",
        "note": "Hostile creature entering your 30-foot aura makes a Charisma saving throw or subtracts 1d8 from attack rolls and saving throws until the end of your next turn (immune 1 day on success)."
      },
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "prompt",
        "inArea": true,
        "save": {
          "ability": "Charisma"
        },
        "formula": "-1d8",
        "note": "Hostile creature starting its turn in your 30-foot aura makes a Charisma saving throw or subtracts 1d8 from attack rolls and saving throws until the end of your next turn (immune 1 day on success)."
      }
    ]
  },
  {
    "name": "Master Feedback",
    "type": "Force",
    "level": 9,
    "alignment": "Dark",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "90 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "Greater Feedback",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You unleash the power of your mind to blast the intellect of up to ten creatures of your choice that you can see within range. Creatures that have an Intelligence score of 2 or lower are unaffected.\n\nEach target must make an Intelligence saving throw. On a failed save, a target takes 14d6 psychic damage and is stunned. On a successful save, a target takes half as much damage and isn't stunned. \n\nA stunned target can make a Wisdom saving throw at the end of each of its turns. On a successful save, the stunning effect ends.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Master Feedback",
        "text": "Failed-save targets (up to 10 creatures with Intelligence 3+) are stunned until they succeed on an end-of-turn Wisdom saving throw."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 14,
          "dieSize": 6,
          "flat": 0,
          "damageType": "psychic",
          "label": "up to 10 creatures (Intelligence ≤ 2 immune; stunned on fail, end-of-turn Wisdom save ends)"
        }
      ],
      "saveAbility": "Intelligence",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Wisdom"
        },
        "endOnSuccess": true,
        "note": "Stunned target repeats Wisdom saving throw at the end of each of its turns, ending the stunned condition on a success."
      }
    ]
  },
  {
    "name": "Master Heal",
    "type": "Force",
    "level": 9,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Greater Heal",
    "roles": [
      "Healing"
    ],
    "description": "A wave of healing energy washes over the creature you touch. The target regains all its hit points. If the creature is charmed, frightened, paralyzed, or stunned, the condition ends. If the creature is prone, it can use its reaction to stand up. This power has no effect on droids or constructs.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": true,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "healing",
          "diceCount": 0,
          "dieSize": 0,
          "flat": 0,
          "damageType": "healing",
          "label": "Full HP"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Master Revitalize",
    "type": "Force",
    "level": 9,
    "alignment": "Light",
    "castingPeriod": "Hour",
    "castingPeriodText": "1 hour",
    "range": "Touch",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "Improved Revitalize",
    "roles": [
      "Healing"
    ],
    "description": "You return a dead creature you touch to life, provided that it has been dead no longer than 1 day. If the creature's soul is both willing and at liberty to rejoin the body, the creature returns to life with all its hit points. This power has no effect on droids or constructs.\n\nThis power closes all wounds, neutralizes any poison, cures all diseases, and lifts any curses affecting the creature when it died. The power replaces damaged or missing organs and limbs.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Precognition",
    "type": "Force",
    "level": 9,
    "alignment": "Universal",
    "castingPeriod": "Minute",
    "castingPeriodText": "1 minute",
    "range": "Self",
    "duration": "8 hours",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "Danger Sense",
    "roles": [
      "Utility"
    ],
    "description": "Your mastery of the Force gives you a limited ability to see into the immediate future. For the duration, you can't be surprised and you have advantage on attack rolls, ability checks, and saving throws. Additionally, other creatures have disadvantage on attack rolls against you for the duration.",
    "higherLevel": "",
    "effects": {
      "allAttackAdv": true,
      "incomingDisadvantage": true,
      "notes": [
        "Cannot be surprised; advantage on all attacks, checks, and saves; incoming attacks have disadvantage"
      ]
    },
    "activeEffects": [
      {
        "type": "combatTrait",
        "kind": "noSurprise",
        "note": "Precognition (8 hrs): cannot be surprised; other creatures have disadvantage on attack rolls against you"
      },
      {
        "type": "conditionalCheckMod",
        "skills": "all",
        "mode": "advantage"
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage"
      },
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Precognition",
        "text": "Advantage on all attack rolls for 8 hours."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 8,
      "unit": "hour"
    }
  },
  {
    "name": "Will of the Force",
    "type": "Force",
    "level": 9,
    "alignment": "Light",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You sublimate yourself before the will of the Force, attempting to use it to affect change in the galaxy around you. \n\nThe basic use of this power is to duplicate any other light side or universal force power of 8th level or lower. You don't need to meet any requirements in that power; it simply takes effect. Alternatively, you can create one of the following effects of your choice:\n- You summon one object to you of up to 250,000 cr in value that isn't an enhanced item. The object can be no more than 300 feet in any dimension, and it appears in an unoccupied space you can see on the ground.\n- You allow up to twenty creatures that you can see to regain all hit points, and you end all effects on them described in the *improved restoration* power.\n- You grant up to ten creatures that you can see resistance to a damage type you choose.\n- You grant up to ten creatures you can see immunity to a single power or other specific enhanced effect for 8 hours. For instance, you could make yourself and all your companions immune to the Manifestation of Abeloth's Will ability.\n- You undo a single recent event by forcing a reroll of any roll made within the last round (including your last turn). Reality reshapes itself to accommodate the new result. For example, *will of the force* could undo an opponent's successful save, a foe's critical hit, or a friend's failed save. You can force the reroll to be made with advantage or disadvantage, and you can choose whether to use the reroll or the original roll.\n\nYou might be able to achieve something beyond the scope of the above examples. State your wish to the DM as precisely as possible. The DM has great latitude \n\nin ruling what occurs in such an instance; the greater the wish, the greater the likelihood that something goes wrong. This power might simply fail, the effect you desire might only be partly achieved, or you might suffer some unforeseen consequence as a result of how you worded the wish. For example, wishing that a villain were dead might propel you forward in time to a period when that villain is no longer alive, effectively removing you from the game. Similarly, wishing for a legendary enhanced item or artifact might instantly transport you to the presence of the item's current owner.\n\nThe stress of casting this power to produce any effect other than duplicating another power weakens you. After enduring that stress, each time you cast a power until you finish a long rest, you take 1d10 necrotic damage per level of that power, which can't be reduced or prevented in any way. Additionally, your Strength drops to 3, if it isn't 3 or lower already, for 2d4 days. For each of those days that you spend resting and doing nothing more than light activity, your remaining recovery time decreases by 2 days. Additionally, there is a 33 percent chance that you are unable to cast *will of the force* ever again if you suffer this stress. Finally, if you are reduced to 0 hit points as a result of this necrotic damage, or at any point before you have fully recovered from the Strength reduction, you immediately die and cannot be resurrected as your body fades away, absorbed into the living Force.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Acid Splash",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You emit a burst of acid. Choose one creature within range that you can see, or choose two creatures within range that are within 5 feet of each other that you can see. A target must succeed on a Dexterity saving throw or take 1d6 acid damage.\n\nThis power's damage increases by 1d6 when you reach 5th level (2d6), 11th level (3d6), and 17th level (4d6).",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "acid",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Acidic Strike",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Varies",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "As part of the action used to cast this power, you must make a melee weapon attack against one creature within your reach, otherwise the power fails. On a hit, the target suffers the attack's normal effects, and it becomes sheathed in a thick acidic slime until the start of your next turn. Until the start of your next turn, if the target becomes grappled, or succeeds in grappling or maintaining a grapple, the slime is pressed into its body, causing it to immediately take 1d8 acid damage. \n\nThis power's damage increases when you reach higher levels. At 5th level, the melee attack deals an extra 1d8 acid damage to the target, and the damage the target takes for taking grappling or maintaining a grapple increases to 2d8. Both damage rolls increase by 1d8 at 11th level and 17th level.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "weapon_attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 8,
          "flat": 0,
          "damageType": "acid",
          "label": "extra on melee hit (L5+)",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                1
              ],
              [
                11,
                2
              ],
              [
                17,
                3
              ]
            ]
          }
        },
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "acid",
          "label": "if target grappled or grapples",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "attackMode": "melee",
      "attackKind": "weapon"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "startOfOwnNextTurn"
    }
  },
  {
    "name": "Assess the Situation",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "up to 1 round",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You take a sensory snapshot of a target within range. Your tech grants you a brief insight into the target's defenses. You have advantage on the next attack roll you make against the target before the end of your next turn.\n\nThis power benefits additional attacks at higher levels: two attacks at 5th level, three attacks at 11th level, and four attacks at 17th level.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Assess the Situation",
        "text": "Advantage on next 1 attack roll against target before end of next turn (2/3/4 attacks at 5th/11th/17th level)."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "effects": {
      "notes": [
        "Advantage on next 1 attack roll against target before end of next turn (2/3/4 attacks at 5th/11th/17th level)"
      ]
    }
  },
  {
    "name": "Combustive Shot",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Varies",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "As part of the action used to cast this power, you must make a ranged weapon attack against one creature within your weapon's range, otherwise the power fails. On a hit, the target suffers the attack's normal effects, and it becomes ignited (your techcasting ability modifier). \n\nThis power's damage increases when you reach higher levels. At 5th level, the ranged attack deals an extra 1d6 fire damage to the target, and the ignited damage increases to 1d4 + your tech casting ability modifier. Both damage rolls increase by 1d6 and 1d4, respectively, at 11th level and 17th level.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Ignited"
      ],
      "notes": [
        "Debuff: Ignited (techcasting ability modifier fire damage at start of turn; +1d4/2d4/3d4 at L5/11/17)"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "weapon_attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 6,
          "flat": 0,
          "damageType": "fire",
          "label": "extra on ranged hit (L5+)",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                1
              ],
              [
                11,
                2
              ],
              [
                17,
                3
              ]
            ]
          }
        },
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 4,
          "flat": 0,
          "damageType": "fire",
          "addCastingMod": true,
          "label": "ignited damage (start of target's turn)",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                1
              ],
              [
                11,
                2
              ],
              [
                17,
                3
              ]
            ]
          }
        }
      ],
      "attackMode": "ranged",
      "attackKind": "weapon"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "round"
    },
    "turnTriggers": [
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "damage",
        "formula": "{intMod}",
        "note": "Ignited target takes fire damage equal to your techcasting ability modifier (+1d4/2d4/3d4 at L5/11/17) at the start of its turn until extinguished."
      }
    ]
  },
  {
    "name": "Cryogenic Burst",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You emit a burst of cold energy at a creature within range. Make a ranged tech attack against the target. On a hit, it takes 1d8 cold damage, and gains 1 slowed level until the start of your next turn.\n\nThe power's damage increases by 1d8 when you reach 5th level (2d8), 11th level (3d8), and 17th level (4d8).",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "cold",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "attackMode": "ranged",
      "attackKind": "tech"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Detonator",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You launch a detonator at a creature. Make a ranged tech attack against a creature you can see within range. On a hit, the target takes 1d6 fire damage, and each creature within 5 feet of the target must make a Dexterity saving throw or take 1d4 fire damage.\n\nThis power's damage increases by one die when you reach 5th level (2d6/2d4), 11th level (3d6/3d4), and 17th level (4d6/4d4).",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": true,
      "hasAttack": true,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "fire",
          "label": "on ranged hit",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        },
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 0,
          "damageType": "fire",
          "label": "5-ft splash (Dexterity save, none on success)",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "saveAbility": "Dexterity",
      "attackMode": "ranged",
      "attackKind": "tech",
      "saveEffect": "none"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Dismantle",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "None",
    "castingPeriodText": "Special",
    "range": "Touch",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Utility"
    ],
    "description": "You break or tear an unenhanced structure or object you touch that is not being worn or carried by a creature other than you. The break or tear can be up to 1 foot in any dimension. When cast this in this way, this power has a casting time of 1 minute.\n\nAlternatively, you can touch a droid or construct when you cast this power. Make a melee tech attack against the target. On a hit, the target takes 1d6 energy damage. When cast in this way, this power has a casting time of 1 action.\n\nThis power’s damage increases by 1d6 when you reach 5th level (2d6), 11th level (3d6), and 17th level (4d6).",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "energy",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          },
          "label": "vs. droid or construct (1 action)"
        }
      ],
      "attackMode": "melee",
      "attackKind": "tech"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Echo Blast",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You emit a reverberating pulse of sound at a target within range. The target must succeed on a Wisdom saving throw or take 1d8 sonic damage.\n\nThis power can hit multiple targets in succession when you reach higher levels: two targets at 5th level, three targets at 11th level, and four targets at 17th level. Each target must be within 30 feet of the previous target, and the last target must be no further than 30 feet away from you. You can not target the same creature twice in succession.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "sonic",
          "label": "per target (1/2/3/4 targets at L1/5/11/17)"
        }
      ],
      "saveAbility": "Wisdom",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Electrical Burst",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (5-foot sphere)",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You emit a burst of electricity. Each creature within range, other than you, must succeed on a Dexterity saving throw or take 1d6 lightning damage.\n\nThis power's damage increases by 1d6 when you reach 5th level (2d6), 11th level (3d6), and 17th level (4d6).",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "lightning",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Electroshock",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "Lightning springs from you to deliver a shock to a creature you try to touch. Make a melee tech attack against the target. You have advantage on the attack roll if the target is made of metal or wearing armor made of metal. On a hit, the target takes 1d8 lightning damage and becomes shocked until the start of its next turn.\n\nThis power's damage increases by 1d8 when you reach 5th level (2d8), 11th level (3d8), and 17th level (4d8).",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "lightning",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "attackMode": "melee",
      "attackKind": "tech"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Encrypted Message",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You point your finger toward a creature within range that possesses a commlink and whisper a message. The target (and only the target) hears the message and can send an encrypted reply that only you can hear. These messages cannot be intercepted or decrypted by unenhanced means.\n\nYou can cast this power through solid objects if you are familiar with the target and know it is beyond the barrier. 1 foot of stone, 1 inch of common metal, a thin sheet of lead, or 3 feet of wood blocks the power. The power doesn't have to follow a straight line and can travel freely around corners or through openings.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "round"
    }
  },
  {
    "name": "Extinguish",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet (5-foot cube)",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You spray carbon foam in a 5-foot cube originating from a point within range. Flames within the affected area are instantly quenched, and objects within the affected area cannot be ignited for at least one minute. Any creature in the affected area must make a Constitution saving throw or take 1d4 cold damage.\n\nWhen you reach 5th level, this power can instead target a 10-foot cube within range. You gain additional options of increasing size when you reach 11th level (15-foot cube), and 17th level (20-foot cube).",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 0,
          "damageType": "cold",
          "label": "5/10/15/20-ft cube at L1/5/11/17"
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Haywire",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You momentarily surround a creature you can see within range with electronic interference and holographic illusions. The target must succeed on an Intelligence saving throw, or it takes 1d6 lightning damage and moves 5 feet in a random direction if it can move and its speed is at least 5 feet. Roll a d4 for the direction: 1, north; 2, south; 3, east; or 4, west. This movement doesn't provoke opportunity attacks, and if the direction rolled is blocked, the target doesn't move.\n\nThe power's damage increases by 1d6 when you reach 5th level (2d6), 11th level (3d6), and 17th level (4d6).",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "lightning",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "saveAbility": "Intelligence",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Illusory Strike",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Varies",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "As part of the action used to cast this power, you must make a melee weapon attack against one creature within your reach, otherwise the power fails. On a hit, the target suffers the attack's normal effects, and you create an illusory duplicate of yourself in your space that only the target can see. The target has disadvantage on the next attack roll it makes against you before the start of your next turn.\n\nThis power creates multiple duplicates when you reach higher levels. At 5th level, you create a second illusory duplicate, and the target has disadvantage on the next two attacks it makes against you before the start of your next turn. The number of duplicates and attacks with disadvantage increases to three at 11th level and four at 17th level.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "weapon_attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [],
      "attackMode": "melee",
      "attackKind": "weapon"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "startOfOwnNextTurn"
    }
  },
  {
    "name": "Ion Blast",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You create a blast of ion energy. Choose one creature within range that you can see, or choose two creatures within range that are within 5 feet of each other that you can see. A target must succeed on a Dexterity saving throw or take 1d4 ion damage. \n\nThis power's damage increases by 1d4 when you reach 5th level (2d4), 11th level (3d4), and 17th level (4d4).",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 0,
          "damageType": "ion",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Ionic Strike",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Varies",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "As part of the action used to cast this power, you must make a melee weapon attack against one creature within your reach, otherwise the power fails. On a hit, the target suffers the attack's normal effects, and it becomes wreathed in an ionic discharge. If the target willingly takes a reaction before the start of your next turn, it immediately takes 1d6 ion damage, and the power ends. \n\nThis power's damage increases when you reach higher levels. At 5th level, the melee attack deals an extra 1d6 ion damage to the target, and the damage the target takes for taking reactions increases to 2d6. Both damage rolls increase by 1d6 at 11th level and 17th level.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "weapon_attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 6,
          "flat": 0,
          "damageType": "ion",
          "label": "extra on melee hit (L5+)",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                1
              ],
              [
                11,
                2
              ],
              [
                17,
                3
              ]
            ]
          }
        },
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "ion",
          "label": "if target willingly takes a reaction",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "attackMode": "melee",
      "attackKind": "weapon"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "startOfOwnNextTurn"
    }
  },
  {
    "name": "Itemize",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You instantly learn the exact quantity of one type of item within 30 feet of you. It must be a type of item that you've handled in the past; you can't, for example, use *itemize* to find out how many *BKGs* are nearby if you've never handled such a weapon. The object being itemized must also be reasonably specific. You can learn how many meilooruns are nearby, for example, but not how much fruit.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Jet of Flame",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (30-foot sphere)",
    "duration": "10 minutes",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "A flickering flame appears in your hand. The flame remains there for the duration and harms neither you nor your equipment. The flame sheds bright light in a 10-foot radius and dim light for an additional 10 feet. The power ends if you dismiss it as an action or if you cast it again.\n\nYou can also attack with the flame, although doing so ends the power. When you cast this power, or as an action on a later turn, you can hurl the flame at a creature within 30 feet of you. Make a ranged tech attack. On a hit, the target takes 1d8 fire damage. The fire ignites any flammable objects in the area that aren't being worn or carried.\n\nThis power's damage increases by 1d8 when you reach 5th level (2d8), 11th level (3d8), and 17th level (4d8).",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Hurl Jet of Flame",
        "summary": "Action (ends power): ranged tech attack 30 ft for 1d8 fire (2d8/3d8/4d8 at L5/11/17); sheds 10/10 ft light while held.",
        "cadence": "unlimited",
        "durationSpec": {
          "anchor": "instant"
        }
      }
    ],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "fire",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "attackMode": "ranged",
      "attackKind": "tech"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 10,
      "unit": "minute"
    }
  },
  {
    "name": "Light",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "1 hour",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You touch one object that is no larger than 10 feet in any dimension. Until the power ends, the object sheds bright light in a 20-foot radius and dim light for an additional 20 feet. The light can be colored as you like. Completely covering the object with something opaque blocks the light. The power ends if you cast it again or dismiss it as an action.\n\nIf you target an object held or worn by a hostile creature, that creature must succeed on a Dexterity saving throw to avoid the power.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Dexterity"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "hour"
    },
    "effects": {
      "notes": [
        "Object sheds bright light in a 20-foot radius and dim light for an additional 20 feet (action to dismiss)"
      ]
    }
  },
  {
    "name": "Mending",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Minute",
    "castingPeriodText": "1 minute",
    "range": "Touch",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "This ability repairs a single break or tear in an object you touch, such as broken chain link, two halves of a broken key, a torn strap, or a leaking cup. As long as the break or tear is no larger than 1 foot in any dimension, you mend it, leaving no trace of the former damage. If you target a droid or construction with this feature, it can spend and roll one of its Hit Dice and regain that many hit points.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Minor Defibrillation",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Healing"
    ],
    "description": "You generate a static charge that can aid or harm a creature you touch. Make a melee tech attack against the target. On a hit, the target takes 1d10 lightning damage. If the target is a living creature that has 0 hit points, it immediately gains one death saving throw success instead of taking damage.\n\nThis power's damage increases by 1d10 when you reach 5th level (2d10), 11th level (3d10), and 17th level (4d10).",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 10,
          "flat": 0,
          "damageType": "lightning",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          },
          "label": "or +1 death save success on 0-HP living creature"
        }
      ],
      "attackMode": "melee",
      "attackKind": "tech"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Minor Hologram",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "10 feet",
    "duration": "Up to 1 hour",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "This ability is a minor tech trick that creates one of the following effects within range.\n- You create an instantaneous, harmless sensory effect, such as a shower of sparks, a puff of wind, faint musical notes, or an odd odor. \n- You instantaneously light or snuff out a source of light. \n- You instantaneously clean or soil an object no larger than 1 cubic foot. \n- You chill, warm, or flavor up to 1 cubic foot of nonliving material for 1 hour. \n- You make a color, a small mark, or a symbol appear on an object or a surface for 1 hour. \n- You create a trinket or an illusory image that can fit in your hand and that lasts until the end of your next turn. \n\nIf you use this power multiple times, you can have up to three of its non-instantaneous effects active at a time, and you can dismiss such an effect as an action.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "hour"
    }
  },
  {
    "name": "Mobile Lights",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You create up to four orbs of light within range that hover in the air for the duration. You can also combine the four lights into one glowing vaguely humanoid form of Medium size. Whichever form you choose, each light sheds dim light in a 10-foot radius.\n\nAs a bonus action on your turn, you can move the lights up to 60 feet to a new spot within range. A light must be within 20 feet of another light created by this power, and a light winks out if it exceeds the power's range.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Move Mobile Lights",
        "cadence": "oncePerTurn",
        "durationSpec": {
          "anchor": "instant"
        },
        "summary": "Move up to 4 dim-light orbs (10-foot radius each) up to 60 feet to a new spot within 120 feet."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "On/Off",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "This power allows you to activate or deactivate any electronic device within range, as long as the device is not being wielded by a creature, and has a clearly defined on or off function that can be easily accessed from the outside of the device. Any device that requires a software-based shutdown sequence to activate or deactivate cannot be affected by *on/off*.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Pheromone Burst",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (5-foot sphere)",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "You expel a burst of mood-altering pheromones around you. Each creature within range other than you must succeed on a Charisma saving throw or take 1d4 poison damage and become frightened of you until the start of its next turn. A creature that is immune to the poisoned condition is not frightened.\n\nThis power's damage increases by 1d4 when you reach 5th level (2d4), 11th level (3d4), and 17th level (4d4).",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 0,
          "damageType": "poison",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "saveAbility": "Charisma",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "startOfTargetNextTurn"
    },
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Frightened"
      ],
      "notes": [
        "Debuff: Frightened until start of target's next turn (creatures immune to Poisoned are not frightened)"
      ]
    }
  },
  {
    "name": "Poison Spray",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "10 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You extend your hand toward a creature you can see within range and project a puff of noxious gas. The creature must succeed on a Constitution saving throw or take 1d12 poison damage. \n\nThis power's damage increases by 1d12 when you reach 5th level (2d12), 11th level (3d12), and 17th level (4d12).",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 12,
          "flat": 0,
          "damageType": "poison",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Pressure Crush",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You attempt to crush the body of a creature you touch. The target must make a Strength saving throw. If the creature is grappled or restrained by you or an effect you control, it makes the saving throw with disadvantage. On a failed save, the creature takes 1d12 kinetic damage.\n\nThis power's damage increases by 1d12 when you reach 5th level (2d12), 11th level (3d12), and 17th level (4d12).",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 12,
          "flat": 0,
          "damageType": "kinetic",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "saveAbility": "Strength",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Production Values",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "1 minute",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You cause a minor effect within range. Choose one of the following:\n- Your natural voice booms up to three times louder than normal for 1 minute. You can also alter the sound of your voice to achieve a certain effect--to sound more intimidating, for example.\n- You cause unenhanced electronic lights to flicker, brighten, dim, or change color for 1 minute.\n- You cause harmless tremors in the ground for 1 minute.\n- You create a sound within range for up to 1 minute. The sound can range in volume from a whisper to a scream.\n- You instantaneously cause an unlocked door or window to fly open or slam shut.\n- You alter the appearance of your eyes for 1 minute.\n- You create an illusory image of an object no larger than a 5 foot cube. The illusion is purely visual.\n\nIf you cast this power multiple times, you can have up to three of its 1-minute effects active at a time, and you can dismiss such an effect as an action.\n\nA creature that witnesses the effects of this power can use its action to make an Intelligence (Investigation) check against your tech save DC. On a successful check, the creature discerns that the effects are illusory, and they become faint to the creature.\n\nThe maximum number of active effects increases by 3 when you reach 5th level (6), 11th level (9), and 17th level (12).",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "minute"
    }
  },
  {
    "name": "Reboot",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "Choose a Medium or smaller droid or construct you can see. The target must make a Charisma saving throw. On a failed save, it is incapacitated until the start of your next turn. Each time the creature takes damage or is the target of a hostile power while incapacitated in this way, it can repeat this saving throw, ending the effect on a success.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Incapacitated"
      ],
      "notes": [
        "Debuff (droid/construct, Medium or smaller): Incapacitated until start of caster's next turn (repeats Charisma saving throw on damage or hostile power)"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [],
      "saveAbility": "Charisma"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "startOfOwnNextTurn"
    }
  },
  {
    "name": "Rime Shot",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Varies",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "As part of the action used to cast this power, you must make a ranged weapon attack against one creature within your weapon's range, otherwise the power fails. On a hit, the target suffers the attack's normal effects, and the creature gains 1 slowed level until the end of its turn as the air around it turns frigid. \n\nThis power deals additional damage when you reach higher levels. At 5th level the ranged attack deals an extra 1d6 cold damage. This damage increases by 1d6 again at 11th level and 17th level.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "slowedLevels": 1,
      "notes": [
        "Debuff: 1 slowed level until end of target's turn"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "weapon_attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 6,
          "flat": 0,
          "damageType": "cold",
          "label": "extra on ranged hit (L5+)",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                1
              ],
              [
                11,
                2
              ],
              [
                17,
                3
              ]
            ]
          }
        }
      ],
      "attackMode": "ranged",
      "attackKind": "weapon"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "endOfTargetTurn"
    }
  },
  {
    "name": "Rime Strike",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Varies",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "As part of the action used to cast this power, you must make a melee weapon attack against one creature within your reach, otherwise the power fails. On a hit, the target suffers the attack's normal effects, and gains 1 slowed level until the start of your next turn, as the cold energy seeps into its being. Additionally, if the target doesn't move at least 5 feet before the start of your next turn, it immediately takes 1d8 cold damage, and the power ends. \n\nThis power's damage increases when you reach higher levels. At 5th level, the melee attack deals an extra 1d8 cold damage to the target, and the damage the target takes for not moving increases to 2d8. Both damage rolls increase by 1d8 at 11th level and 17th level.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "slowedLevels": 1,
      "notes": [
        "Debuff: 1 slowed level until start of caster's next turn; takes 1d8 cold (2d8/3d8/4d8 at L5/11/17) if it does not move at least 5 ft before then"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "weapon_attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 8,
          "flat": 0,
          "damageType": "cold",
          "label": "extra on melee hit (L5+)",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                1
              ],
              [
                11,
                2
              ],
              [
                17,
                3
              ]
            ]
          }
        },
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "cold",
          "label": "if target doesn't move 5+ ft",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "attackMode": "melee",
      "attackKind": "weapon"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "startOfOwnNextTurn"
    }
  },
  {
    "name": "Short Circuit",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You electrocute a creature within range. Make a ranged tech attack against the creature. On a hit, the target takes 1d8 lightning damage. If the target is a droid, construct, or has a tech focus, it has disadvantage on the first attack roll it makes against you until the end of your next turn. \n\nThis power's damage increases by 1d8 when you reach 5th level (2d8), 11th level (3d8), and 17th level (4d8).",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "lightning",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "attackMode": "ranged",
      "attackKind": "tech"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "endOfOwnNextTurn"
    }
  },
  {
    "name": "Sonic Shot",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Varies",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "As part of the action used to cast this power, you must make a ranged weapon attack against one creature within your weapon's range, otherwise the power fails. On a hit, the target suffers the attack's normal effects, and it becomes wreathed in a sonic barrier until the start of your next turn. If the target willingly moves before then, it immediately takes sonic damage equal to your techcasting ability modifier, becomes deafened until the start of your next turn, and the power ends.\n\nThis power's damage increases when you reach higher levels. At 5th level, the ranged attack deals an extra 1d6 sonic damage to the target, and the damage the target takes for moving increases to 1d6 + your techcasting ability modifier.  Both damage rolls increase by an additional 1d6 at 11th and 17th level.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "weapon_attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 6,
          "flat": 0,
          "damageType": "sonic",
          "label": "extra on ranged hit (L5+)",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                1
              ],
              [
                11,
                2
              ],
              [
                17,
                3
              ]
            ]
          }
        },
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 6,
          "flat": 0,
          "damageType": "sonic",
          "addCastingMod": true,
          "label": "if target willingly moves (+Deafened)",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                1
              ],
              [
                11,
                2
              ],
              [
                17,
                3
              ]
            ]
          }
        }
      ],
      "attackMode": "ranged",
      "attackKind": "weapon"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "startOfOwnNextTurn"
    }
  },
  {
    "name": "Sonic Strike",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Varies",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "As part of the action used to cast this power, you must make a melee weapon attack against one creature within your reach, otherwise the power fails. On a hit, the target suffers the attack's normal effects, and you begin to emanate a disturbing hum. If a hostile creature ends its turn within 5 feet of you before the start of your next turn, it takes 1d4 sonic damage. \n\nThis power's damage increases when you reach higher levels. At 5th level, the melee attack deals an extra 1d8 sonic damage to the target, and the secondary damage increases by 1d4. Both damage rolls increase by 1d8 and 1d4, respectively, at 11th level and 17th level.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "weapon_attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 8,
          "flat": 0,
          "damageType": "sonic",
          "label": "extra on melee hit (L5+)",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                1
              ],
              [
                11,
                2
              ],
              [
                17,
                3
              ]
            ]
          }
        },
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 0,
          "damageType": "sonic",
          "label": "hostile ends turn within 5 ft",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "attackMode": "melee",
      "attackKind": "weapon"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "startOfOwnNextTurn"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "formula": "1d4",
        "note": "Hostile creature ending its turn within 5 ft of you takes 1d4 sonic damage (2d4/3d4/4d4 at L5/11/17)."
      }
    ]
  },
  {
    "name": "Spectrum Ray",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You shoot a beam of energy at a creature that you can see within range. You choose acid, cold, fire, lightning, poison, or sonic for the type of beam you create, and then make a ranged tech attack against the target. If the attack hits, the creature takes 1d8 damage of the type you chose.\n\nThis power's damage increases by 1d8 when you reach 5th level (2d8), 11th level (3d8) and 17th level (4d8).",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "chosen",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          },
          "label": "acid, cold, fire, lightning, poison, or sonic"
        }
      ],
      "attackMode": "ranged",
      "attackKind": "tech"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Stinger",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You fire a stinging dart at a creature within range. Make a ranged tech attack against the target. On a hit, the target takes 1d8 poison damage, and if the target is a humanoid or beast, it can't regain hit points until the start of your next turn.\n\nThis power's damage increases by 1d8 when you reach 5th level (2d8), 11th level (3d8), and 17th level (4d8).",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "noHealing": true,
      "notes": [
        "Debuff: humanoid or beast cannot regain hit points until start of caster's next turn"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "poison",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "attackMode": "ranged",
      "attackKind": "tech"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "startOfOwnNextTurn"
    }
  },
  {
    "name": "Storming Shot",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Varies",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "As a part of the action used to cast this power, you must make a ranged weapon attack against one creature within your weapon's range, otherwise the power fails. On a hit, the target suffers the attack's normal effects and becomes shocked until the end of your next turn. When this power hits a target, if there is a creature within 30 feet who is shocked, an arc of lightning courses between the two creatures, dealing 1d6 lightning damage to both of them. If there are multiple other creatures who are shocked, the lightning leaps to the closest creature.\n\nThe power's damage increases when you reach higher levels. At 5th level, the effects of both the ranged weapon attack and discharge deal an extra 1d6 lightning damage. Both damage rolls increase by an additional 1d6 at 11th and 17th level.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Shocked"
      ],
      "notes": [
        "Debuff: Shocked until end of caster's next turn"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "weapon_attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 6,
          "flat": 0,
          "damageType": "lightning",
          "label": "extra on ranged hit (L5+)",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                1
              ],
              [
                11,
                2
              ],
              [
                17,
                3
              ]
            ]
          }
        },
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "lightning",
          "label": "arc discharge to both if shocked creature within 30 ft",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "attackMode": "ranged",
      "attackKind": "weapon"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "endOfOwnNextTurn"
    }
  },
  {
    "name": "Targeting Shot",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Varies",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Utility"
    ],
    "description": "As part of the action used to cast this power, you must make a ranged weapon attack against one creature within your weapon's range, otherwise the power fails. On a hit, the target suffers the attack's normal effects, and a small target only visible to you marks it. The next attack roll you make against the creature before the end of your next turn can't suffer from disadvantage.\n\nThis power deals additional damage when you reach higher levels. At 5th level, the ranged attack deals an extra 1d6 damage. This damage increases by 1d6 again at 11th level and 17th level. The damage is the same type as the weapon's damage.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "weapon_attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 6,
          "flat": 0,
          "damageType": "weapon",
          "label": "extra on ranged hit (L5+)",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                1
              ],
              [
                11,
                2
              ],
              [
                17,
                3
              ]
            ]
          }
        }
      ],
      "attackMode": "ranged",
      "attackKind": "weapon"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "endOfOwnNextTurn"
    }
  },
  {
    "name": "Temporary Boost",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You touch one willing creature. Once before the power ends, the target can roll a d4 and add the number rolled to one ability check of its choice. The power then ends.\n\nThis power's die increases at higher levels: to a d6 at 5th level, a d8 at 11th level, and a d10 at 17th level.",
    "higherLevel": "",
    "effects": {
      "checkBonus": "+1d4",
      "notes": [
        "Add 1d4 (scales to 1d6/1d8/1d10 at 5th/11th/17th level) to one ability check; power then ends"
      ]
    },
    "activeEffects": [
      {
        "type": "conditionalCheckMod",
        "skills": "all",
        "mode": "die",
        "value": "1d4",
        "condition": "once before Temporary Boost ends (d6/d8/d10 at 5th/11th/17th level)"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "bonus",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 0,
          "damageType": "to one ability check",
          "label": "Once before power ends (d6/d8/d10 at 5th/11th/17th level)",
          "scaling": {
            "mode": "cantrip_die",
            "tiers": [
              [
                1,
                4
              ],
              [
                5,
                6
              ],
              [
                11,
                8
              ],
              [
                17,
                10
              ]
            ]
          }
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Tri-Shot",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "Choose up to three creatures within range, none of whom can be more than 10 feet apart. If you choose three creatures, each target must succeed on a Dexterity saving throw or take 1d4 energy damage. If you choose two creatures, each target takes 1d6 energy damage on a failed save instead. If you choose only one creature, the target takes 1d8 energy damage on a failed save.\n\nThis power's damage increases by one die when you reach 5th level (two dice), 11th level (three dice), and 17th level (four dice).",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "energy",
          "label": "1 target (d6×2 / d4×3)",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "none"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Venomous Strike",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Varies",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "As part of the action used to cast this power, you must make a melee weapon attack against one creature within your reach, otherwise the power fails. On a hit, the target suffers the attack's normal effects, and if you were hidden from it, it takes an additional 1d4 poison damage. \n\nThis power's damage increases when you reach higher levels. At 5th level, the melee attack deals an extra 1d8 poison damage to the target, and the damage the target takes when you are hidden from it increases to 2d4. Both damage rolls increase by 1d8 and 1d4, respectively, at 11th level and 17th level.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "weapon_attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 8,
          "flat": 0,
          "damageType": "poison",
          "label": "extra on melee hit (L5+)",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                1
              ],
              [
                11,
                2
              ],
              [
                17,
                3
              ]
            ]
          }
        },
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 0,
          "damageType": "poison",
          "label": "additional if hidden from target",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "attackMode": "melee",
      "attackKind": "weapon"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Vortex Shot",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Varies",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "As part of the action used to cast this power, you must make a ranged weapon attack against one creature within your weapon's range, otherwise the power fails. On a hit, the target suffers the attack's normal effects, and each Large or smaller creature within 10 feet of the target must succeed on a Strength saving throw or be pulled to the nearest unoccupied space adjacent to the target. \n\nThis power deals additional damage when you reach higher levels. At 5th level, the ranged attack deals an extra 1d6 damage. This damage increases by 1d6 again at 11th level and 17th level. The damage is the same type as the weapon's damage.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "weapon_attack",
      "hasSave": true,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 6,
          "flat": 0,
          "damageType": "weapon",
          "label": "extra on ranged hit (L5+; 10-ft Strength save pull)",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                1
              ],
              [
                11,
                2
              ],
              [
                17,
                3
              ]
            ]
          }
        }
      ],
      "saveAbility": "Strength",
      "attackMode": "ranged",
      "attackKind": "weapon"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Ward",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You emit a powerful force field that deflects incoming attacks. Until the end of your next turn, you have resistance against kinetic, energy, and ion damage dealt by weapon attacks.",
    "higherLevel": "",
    "effects": {
      "resistances": [
        "kinetic",
        "energy",
        "ion"
      ],
      "notes": [
        "Resistance to kinetic, energy, and ion damage dealt by weapons until end of next turn"
      ]
    },
    "activeEffects": [
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "kinetic",
        "condition": "from weapon attacks"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "energy",
        "condition": "from weapon attacks"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "ion",
        "condition": "from weapon attacks"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "endOfOwnNextTurn"
    }
  },
  {
    "name": "Warding Shot",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Varies",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "As part of the action used to cast this power, you must make a ranged weapon attack against one creature within your weapon's range, otherwise the power fails. On a hit, the target suffers the attack's normal effects, and a dim barrier surrounds it. The first time it would deal damage before the start of your next turn, that damage is reduced by 1d6. \n\nThis power's damage reduction increases by 1d6 when you reach 5th level (2d6), 11th level (3d6), and 17th level (4d6).",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "notes": [
        "Debuff: first damage dealt before start of caster's next turn reduced by 1d6 (scales 2d6/3d6/4d6)"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "weapon_attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "reduction",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "label": "first damage target deals before start of your next turn",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "attackMode": "ranged",
      "attackKind": "weapon"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "startOfOwnNextTurn"
    }
  },
  {
    "name": "Warp Strike",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Varies",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "As part of the action used to cast this power, you must make a melee weapon attack against one creature within your reach, otherwise the power fails. On a hit, the target suffers the attack’s normal effects, and you can teleport to an unoccupied space of your choice within 10 feet of you. If you teleport to a space within 5 feet of the target, the target cannot take reactions until the end of its next turn.\n\nThis power’s damage increases when you reach higher levels. At 5th level, the melee attack deals an extra 1d6 energy damage to the target. This extra energy damage increases to 2d6 at 11th level and 3d6 at 17th level.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "noReactions": true,
      "notes": [
        "Debuff: cannot take reactions until end of target's next turn (if caster teleports within 5 ft)"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "weapon_attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 6,
          "flat": 0,
          "damageType": "energy",
          "label": "extra on melee hit (L5+)",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                1
              ],
              [
                11,
                2
              ],
              [
                17,
                3
              ]
            ]
          }
        }
      ],
      "attackMode": "melee",
      "attackKind": "weapon"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "endOfTargetNextTurn"
    }
  },
  {
    "name": "Wire Line",
    "type": "Tech",
    "level": 0,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You launch a grappling wire toward a creature you can see within range. Make a melee tech attack against the target. If the attack hits, the creature takes 1d6 kinetic damage, and if the creature is Large or smaller, you pull the creature up to 10 feet closer to you.\n\nThis power's damage increases by 1d6 when you reach 5th level (2d6), 11th level (3d6), and 17th level (4d6).",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "kinetic",
          "scaling": {
            "mode": "cantrip",
            "tiers": [
              [
                5,
                2
              ],
              [
                11,
                3
              ],
              [
                17,
                4
              ]
            ]
          }
        }
      ],
      "attackMode": "melee",
      "attackKind": "tech"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Absorb Energy",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Reaction",
    "castingPeriodText": "1 reaction, which you take when you take acid, cold, energy, fire, ion, kinetic, lightning, or sonic damage",
    "range": "Self",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility",
      "Damage"
    ],
    "description": "The power captures some of the incoming energy, lessening its effect on you and storing it for your next melee attack. You have resistance to the triggering damage type until the start of your next turn. Also, the first time you hit with a melee attack on your next turn, the target takes an extra 1d6 damage of the triggering type, and the power ends.\n\n***Overcharge Tech.*** When you cast this power using a power slot of 2nd level or higher, the extra damage increases by 1d6 for each slot level above 1st.",
    "higherLevel": "",
    "effects": {
      "choiceKind": "absorbEnergyDamageType",
      "notes": [
        "Reaction: resistance to chosen damage type until start of next turn; next melee hit deals +1d6 (+1d6/upcast) of that type"
      ]
    },
    "activeEffects": [
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "$choice",
        "when": {
          "hasChoice": true
        }
      },
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Absorb Energy",
        "text": "First melee hit on next turn deals +1d6 $choice damage (+1d6/slot above 1st)."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "chosen",
          "label": "First melee hit on next turn",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "startOfOwnNextTurn"
    },
    "reactionKind": "standard"
  },
  {
    "name": "Acid Wind",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (15-foot cube)",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You produce a breeze full of stinging acid droplets. Each creature in a 15-foot cube originating from you must make a Constitution saving throw. On a failed save, a creature takes 2d4 acid damage and is blinded until the end of your next turn. On a successful save, the creature takes half as much damage and isn't blinded.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, the damage increases by 1d4 for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 4,
          "flat": 0,
          "damageType": "acid",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    },
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Blinded"
      ],
      "notes": [
        "Blinded until the end of the caster's next turn on a failed Constitution save."
      ]
    }
  },
  {
    "name": "Adrenaline",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Reaction",
    "castingPeriodText": "1 reaction, which you take when a creature within range that you can see would roll initiative",
    "range": "30 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You infuse one creature within range with a jittery burst of power, speeding its senses and reactions to the point of near precognition. The creature makes its initiative check with advantage.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "initiativeMod",
        "advantage": true
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "instant"
    },
    "reactionKind": "standard"
  },
  {
    "name": "Aid Droid",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Healing"
    ],
    "description": "Choose one droid or construct that you can see within range. The target can immediately use its reaction to regain hit points equal to 1d6 + your techcasting ability modifier.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, the healing increases by 1d6 for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": true,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "healing",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "healing",
          "addCastingMod": true,
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          },
          "label": "Droid or construct (target reaction)"
        }
      ]
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Alarm",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Minute",
    "castingPeriodText": "1 minute",
    "range": "30 feet",
    "duration": "or until the end of your next short or long rest; whichever happens first",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You set an alarm against unwanted intrusion. Choose a door, a window, or an area within range that is no larger than a 20-foot cube. Until the power ends, an alarm alerts you whenever a Tiny or larger creature touches or enters the warded area. When you cast the power, you can designate creatures that won't set off the alarm. You also choose whether the alarm is mental or audible. \n\nA silent alarm alerts you with a ping in your mind if you are within 1 mile of the warded area. This ping awakens you if you are sleeping.\n\nAn audible alarm produces the sound of a hand bell for 10 seconds within 60 feet.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "rests",
        "title": "Alarm",
        "text": "20-ft cube warded until next short/long rest: mental ping within 1 mile wakes you, or audible bell within 60 ft."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "untilShortOrLongRest"
    }
  },
  {
    "name": "Analyze",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Minute",
    "castingPeriodText": "1 minute",
    "range": "Touch",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You choose one object that you must touch throughout the casting of the power. If it is an enhanced or modified item, you learn its properties and how to use them, whether it requires attunement to use, and how many charges it has, if any. You learn whether any powers are affecting the item and what they are. If the item was created by a power, you learn which power created it.\n\nIf you instead touch a creature throughout the casting, you learn what tech powers, if any, are currently affecting it.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Bacta Pack",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "1 minute",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Healing"
    ],
    "description": "You create a luminescent pack of bacta in any space, occupied or unoccupied, within range. The pack remains in its space until it is activated by any creature you choose. If the space you choose is occupied by a creature you have designated, it can use its reaction to immediately activate the pack; otherwise, a creature within 5 feet of the pack can use a bonus action to touch it and activate it.\n\nWhen the pack is activated by a designated creature, that creature regains hit points equal to 1d6 + your techcasting ability modifier, and the pack is consumed. If the power ends before the pack has been activated, it becomes useless and disintegrates. This power has no effect on droids or constructs.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, you may either increase the healing of a single pack by 1d6 for each slot level above 1st, or create another pack in a separate space, with one additional pack for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": true,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "healing",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "healing",
          "addCastingMod": true,
          "label": "Single pack (or +1 extra 1d6+mod pack per slot above 1st; no droids/constructs)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "minute"
    },
    "effects": {
      "notes": [
        "Designated creature activates pack (reaction if in space, bonus action within 5 ft) for 1d6 + techcasting modifier HP (no effect on droids or constructs)"
      ]
    }
  },
  {
    "name": "Barrage",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You launch 4d6 tiny projectiles at up to four creatures you can see within range. The projectiles can be divided between the targets as desired. Each target must make a Dexterity saving throw. A target takes 1 kinetic damage per projectile, or half as much damage on a successful save.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, you launch an additional 1d6 projectiles and can target one additional creature for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 4,
          "dieSize": 6,
          "flat": 0,
          "damageType": "kinetic",
          "label": "projectiles (1 dmg each)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Buffer",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "1 hour",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Healing",
      "Utility"
    ],
    "description": "You gain 1d4 + 4 temporary hit points for the duration. \n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, you gain 5 additional temporary hit points for each slot level above 1st.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "Grants 1d4 + 4 temporary HP (+5/slot above 1st)"
      ]
    },
    "activeEffects": [
      {
        "type": "hpMod",
        "tempHPFormula": "1d4 + 4 (+5/slot above 1st)",
        "tempHPDiceCount": 1,
        "tempHPDieSize": 4,
        "tempHPFlat": 4,
        "baseLevel": 1,
        "tempHPFlatPerUpcast": 5
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [
        {
          "kind": "tempHP",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 4,
          "damageType": "tempHP",
          "scaling": {
            "mode": "upcast_flat",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepFlat": 5
          }
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "hour"
    }
  },
  {
    "name": "Condense/Vaporize",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "In an open container, you can create up to 10 gallons of drinkable water. You may also produce a rain that falls within a 30-foot cube and extinguishes open-air flames. You can destroy the same amount of water in an open container, or destroy a 30-foot cube of fog. \n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, the amount of water you can create increases by 10 gallons, or the size of the cube increases by 5 feet, for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Copy",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "This power creates a perfect duplicate of any written, drawn, or digital visual, audio or text-based data that you touch onto a datapad or datacard you supply. You can copy up to 10 pages of text or 10 minutes of visual or audio data with one casting of this power. Enhanced documents, such as datacrons, blueprints, or encrypted documents, can't be copied with this power.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Countermeasures",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "10 minutes",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "For the duration, you gain the following benefits:\n- You are immune to the *homing rockets* tech power. \n- You and objects you are wearing or carrying cannot be detected by tech powers that reveal your location, such as *scan area* or *frequency scan*, unless the caster makes a successful Intelligence saving throw. \n- Creatures have disadvantage on Wisdom (Survival) checks to track you.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "Immune to Homing Rockets; undetectable by location-revealing tech powers (Intelligence saving throw); creatures have disadvantage on Wisdom (Survival) checks to track you"
      ]
    },
    "activeEffects": [
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Countermeasures: immune to Homing Rockets; hidden from location-revealing tech powers unless caster passes Intelligence saving throw; creatures have disadvantage on Wisdom (Survival) checks to track you"
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Intelligence"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 10,
      "unit": "minute"
    }
  },
  {
    "name": "Cryogenic Blast",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You release a shard of cryogenic energy at one creature within range. Make a ranged tech attack against the target. On a hit, the target takes 1d10 kinetic damage. Hit or miss, the shard then explodes. The target and each creature within 5 feet of it must succeed on a Dexterity saving throw or take 2d6 cold damage.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, the cold damage increases by 1d6 for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": true,
      "hasAttack": true,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 10,
          "flat": 0,
          "damageType": "kinetic",
          "label": "initial hit"
        },
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 6,
          "flat": 0,
          "damageType": "cold",
          "label": "5-ft burst (Dexterity save, hit or miss)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "none",
      "attackMode": "ranged",
      "attackKind": "tech"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Cryogenic Blow",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "Self",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "The next time you hit a creature with a weapon attack during this power's duration, the attack deals an extra 1d6 cold damage to the target. The target must make a Strength saving throw. On a failed save, it gains a level of slowed for the duration. At the start of each of its turns, the target can repeat the saving throw, ending the effect on itself on a success.\n\n***Overcharge Tech.*** If you cast this power using a tech slot of 2nd level or higher, the damage increases by 1d6 for each slot level above 1st.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "slowedLevels": 1,
      "notes": [
        "Debuff: 1 slowed level (Strength saving throw at start of each turn)"
      ]
    },
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Cryogenic Blow",
        "text": "Next weapon hit deals +1d6 cold (+1d6/slot above 1st) and target makes a Strength saving throw or gains 1 level of slowed."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "cold",
          "label": "next weapon hit (+Strength save or slowed 1)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Strength"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Strength"
        },
        "endOnSuccess": true,
        "note": "Target repeats Strength saving throw at the start of each of its turns, ending the slowed condition on a success."
      }
    ]
  },
  {
    "name": "Cryogenic Wave",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (15-foot cone)",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "A wave of cold energy spreads out from you. Each creature in a 15-foot cone must make a Constitution saving throw. On a failed save, a creature takes 2d6 cold damage and gains 1 slowed level until the end of its next turn. On a success, it takes half as much damage, and suffers no additional effect.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, the damage increases by 1d6 for each slot level above 1st. At 3rd level or above, a creature gains 2 slowed levels on a failed save. At 5th level or above, a creature gains 3 slowed levels on a failed save. At 7th level or above, a creature gains 4 slowed levels on a failed save.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 6,
          "flat": 0,
          "damageType": "cold",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    },
    "effects": {
      "targetDebuff": true,
      "notes": [
        "Failed Constitution save: 1 slowed level until the end of the target's next turn (2 at 3rd+, 3 at 5th+, 4 at 7th+ level)."
      ]
    }
  },
  {
    "name": "Decryption Program",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You gain insight into an encrypted message you are holding when you cast this power, granting you advantage on ability checks you make to decipher the document.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "conditionalCheckMod",
        "skills": "all",
        "mode": "advantage",
        "condition": "deciphering the held encrypted message (Decryption Program)"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Delayed Detonator",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "Choose a point you can see within range. You launch a detonator at that point, which remains there until the start of your next turn, when it explodes, ending the power. You can also use your reaction at any point during the power's duration to cause the detonator to explode early. When the detonator explodes, each creature within 5 feet of the point must make a Dexterity saving throw. A creature takes 1d8 fire damage and 1d8 kinetic damage on a failed save, or half as much damage on a successful one.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, you can launch an additional detonator at another point you can see within range for each slot level above 1st. The detonators all explode simultaneously. A creature in the area of more than one detonator when they explode is only affected once.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "reaction",
        "reactionKind": "standard",
        "cadence": "oncePerRound",
        "durationSpec": {
          "anchor": "instant"
        },
        "name": "Detonate Delayed Detonator",
        "summary": "Reaction: Detonate early (5-ft radius per detonator; Dexterity save for half of 1d8 fire + 1d8 kinetic damage), ending the power."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "fire"
        },
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "kinetic"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "startOfOwnNextTurn"
    },
    "turnTriggers": [
      {
        "timing": "startOfTurn",
        "actor": "self",
        "kind": "damage",
        "save": {
          "ability": "Dexterity"
        },
        "formula": "1d8 fire + 1d8 kinetic",
        "note": "Detonator(s) explode (5-ft radius; Dexterity save for half of 1d8 fire + 1d8 kinetic damage), ending the power."
      }
    ]
  },
  {
    "name": "Detect Enhancement",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "For the duration, you sense the presence of any enhancements within 30 feet of you. If you sense an enhancement in this way, you can use your action to see a faint aura around any visible creature or object in the area that bears an enhancement.\n\nThe power is blocked by 1 foot of stone, 1 inch of common metal, a thin sheet of lead, or 3 feet of wood or dirt.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "skills",
        "title": "Detect Enhancement",
        "text": "Sense enhancements within 30 feet (blocked by 1 foot of stone, 1 inch of common metal, a thin sheet of lead, or 3 feet of wood or dirt); use an action to see a faint aura."
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Detect Enhancement: See Aura",
        "cadence": "oncePerTurn",
        "durationSpec": {
          "anchor": "instant"
        },
        "summary": "See a faint aura around any visible creature or object within 30 feet that bears an enhancement."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Element of Surprise",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Reaction",
    "castingPeriodText": "1 reaction, which you take in response to being damaged by a creature within 60 feet of you that you can see",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You expel a sabotage charge at the creature that attacked you. The creature must make a Dexterity saving throw. It takes 2d10 fire damage on a failed save, or half as much damage on a successful one.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, the damage increases by 1d10 for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 10,
          "flat": 0,
          "damageType": "fire",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    },
    "reactionKind": "standard"
  },
  {
    "name": "Energy Shield",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Reaction",
    "castingPeriodText": "1 reaction, which you take when you are hit by an attack",
    "range": "Self",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You quickly create an energy shield. Until the start of your next turn, you have a +5 bonus to AC. This includes the triggering attack.",
    "higherLevel": "",
    "effects": {
      "acBonus": 5,
      "notes": [
        "+5 AC until start of your next turn"
      ]
    },
    "activeEffects": [
      {
        "type": "acBonus",
        "value": 5
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "startOfOwnNextTurn"
    },
    "reactionKind": "standard"
  },
  {
    "name": "Execute Command",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "You dictate a one-word command to a droid or construct you can see within range. The target must succeed on an Intelligence saving throw or follow the command on its next turn. If the construct has the 'Piloted' trait, and has a pilot controlling it that is not incapacitated, it gains a bonus to the saving throw equal to the pilot's Intelligence modifier. Some typical commands and their effects follow. You might issue a command other than one described here. If you do so, the GM determines how the target behaves. If the target can't follow your command, the power ends.\n\n***Approach.*** The target moves toward you by the shortest and most direct route, ending its turn if it moves within 5 feet of you.\n\n***Deactivate.*** The target falls prone and then ends its turn.\n\n***Drop.*** The target drops whatever it is holding and then ends its turn.\n\n***Flee.*** The target spends its turn moving away from you by the fastest available means.\n\n***Halt.*** The target doesn't move and takes no actions. A flying target stays aloft, provided that it is able to do so. If it must move to stay aloft, it flies the minimum distance needed to remain in the air.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, you can affect one additional droid or construct for each slot level above 1st. The creatures must be within 30 feet of each other when you target them.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [],
      "saveAbility": "Intelligence"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "round"
    },
    "effects": {
      "targetDebuff": true,
      "notes": [
        "Debuff (droid/construct): must follow one-word command on its next turn (Approach, Deactivate, Drop, Flee, or Halt); piloted constructs add non-incapacitated pilot's Intelligence modifier to Intelligence saving throw"
      ]
    }
  },
  {
    "name": "Expeditious Retreat",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "Self",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Mobility"
    ],
    "description": "This power gives you a burst of adrenaline that allows you to move at an incredible pace. When you cast this power, and then as a bonus action on each of your turns until the power ends, you can take the Dash action.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "Can take the Dash action as a bonus action on each turn"
      ]
    },
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Expeditious Retreat (Dash)",
        "cadence": "oncePerTurn",
        "durationSpec": {
          "anchor": "instant"
        },
        "summary": "Take the Dash action."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Fabricate Minor Trap",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Minute",
    "castingPeriodText": "1 minute",
    "range": "Self (30-foot radius sphere)",
    "duration": "or until triggered",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You ward a 30-foot radius sphere centered on you with a manually-operated trap. The trap is well disguised. Any creature that can’t see the area at the time the power is cast must make a Wisdom (Perception) check against your tech save DC to notice the trap before entering the area. Once after this power is cast, when a creature you can see enters or moves within the warded area, you can use your reaction to trigger the trap. The effect on the creature depends on the kind of trap you employ, which you choose when you cast this power. You can maintain a maximum number of instances of this power at once equal to your techcasting ability modifier.\n\n***Blaster.*** This power creates a blaster turret which fires at the target when triggered. The creature must make a Dexterity saving throw. It takes 2d10 energy damage on a failed save, or half as much on a successful one.\n\n***Pitfall.*** This power creates a 5-foot diameter, 15-foot deep pitfall in the ground beneath the creature when triggered, which must make a Dexterity saving throw. On a failed saving throw, the creature falls into the pitfall. On a success, the creature falls prone in a space within 5 feet of the pitfall. This pitfall cannot be created through manufactured terrain. Otherwise, the hole is well constructed and lasts even after the power's duration. Flying creatures avoid this trap.\n\n***Snare.*** This power creates a snare of rope, wire, vine, or webs that entangle the creature. The creature must make a Strength saving throw. A Large or larger creature has advantage on this saving throw. On a failed save, the creature takes 1d6 kinetic damage and is restrained until the start of its next turn. On a success, the creature takes half as much damage and ends its movement.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, the effects increase, based on the trap.\n*Blaster.* The damage increases by 1d10 for each slot level above 1st. If cast using a slot of 3rd level or higher, this power targets creatures in a sphere centered on the triggering creature within the warded area, the radius of which is 5 feet for every two slot levels above 1st.\n*Pitfall.* The depth of the pitfall increases by 5 feet for each slot level above 1st. If cast using a slot of 3rd level or higher, the diameter of the pit is 5 feet wider for every two slot levels above 1st.\n*Snare.* The damage increases by 1d6 for each slot level above 1st. If cast using a slot of 3rd level or higher, Large creatures no longer have advantage on their saving throw. This size category increases for every two slot levels above 1st.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "reaction",
        "reactionKind": "standard",
        "cadence": "unlimited",
        "name": "Trigger Minor Trap ($choice)",
        "summary": "When a creature you can see enters or moves within your warded 30-foot sphere, trigger your $choice trap (Blaster: Dexterity saving throw 2d10 energy [+1d10/slot] half; Pitfall: Dexterity saving throw 15-ft pit; Snare: Strength saving throw 1d6 kinetic [+1d6/slot] half and Restrained until start of its next turn)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 10,
          "flat": 0,
          "damageType": "energy",
          "label": "Blaster (Dexterity saving throw, half)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          }
        },
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "kinetic",
          "label": "Snare (Strength saving throw, half + restrained)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "onUse"
    },
    "effects": {
      "choiceKind": "fabricateMinorTrap",
      "notes": [
        "Warded 30-ft radius sphere (max active traps equal to your techcasting ability modifier; Wisdom (Perception) check vs. tech save DC to notice); use reaction when a creature you can see enters or moves within to trigger"
      ]
    }
  },
  {
    "name": "Flame Sweep",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (15-foot cone)",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "A thin sheet of flames shoots forth from you. Each creature in a 15-foot cone must make a Dexterity saving throw. A creature takes 3d6 fire damage on a failed save, or half as much damage on a successful one.\n\nThe fire ignites any flammable objects in the area that aren't being worn or carried.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, the damage increases by 1d6 for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 3,
          "dieSize": 6,
          "flat": 0,
          "damageType": "fire",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Flash",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "90 feet",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "You create a massive flash of light and explosion of sound at a point within range. Roll 6d10; the total is how many hit points of creatures this power can affect. Creatures within 20 feet of the point are affected in ascending order of their current hit points (ignoring unconscious creatures).\n\nStarting with the creature that has the lowest current hit points, each creature affected by this power is blinded until the end of your next turn. Subtract each creature's hit points from the total before moving on to the creature with the next lowest hit points. A creature's hit points must be equal to or less than the remaining total for that creature to be affected.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, roll an additional 2d10 for each slot level above 1st.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Blinded"
      ],
      "notes": [
        "Debuff: Blinded until end of caster's next turn (20-ft radius, ascending current HP, ignores unconscious)"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "hpPool",
          "diceCount": 6,
          "dieSize": 10,
          "flat": 0,
          "label": "20-ft radius, lowest current HP first (ignores unconscious)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 2
          }
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "endOfOwnNextTurn"
    }
  },
  {
    "name": "Gleaming Outline",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control",
      "Utility"
    ],
    "description": "Each object in a 20-foot cube within range is outlined in blue, green, or violet light (your choice). Any creature in the area when the power is cast is also outlined in light if it fails a Dexterity saving throw. For the duration, objects and affected creatures shed dim light in a 10-foot radius.\n\nAny attack roll against an affected creature or object has advantage if the attacker can see it, and the affected creature or object can't benefit from being invisible.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "incomingAdvantage": true,
      "suppressInvisible": true,
      "notes": [
        "Debuff: sheds 10-ft dim light; attack rolls against affected creature have advantage if attacker can see it; cannot benefit from being Invisible"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Dexterity"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Hologram",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You create an image that is no larger than a 15-foot cube. The image appears at a spot within range and lasts for the duration. The image is purely visual. If anything passes through it, it is revealed to be an illusion.\n\nYou can use your action to cause the image to move to any spot within range. As the image changes location, you can alter its appearance so that its movements appear natural for the image.\n\nA creature that uses its action to examine the image can determine that it is an illusion with a successful Intelligence (Investigation) check against your tech save DC. If a creature discerns the illusion for what it is, the creature can see through the image.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Move Hologram",
        "cadence": "oncePerTurn",
        "durationSpec": {
          "anchor": "instant"
        },
        "summary": "Move the 15-foot cube visual illusion to any spot within 60 feet and alter its appearance so its movements appear natural."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "effects": {
      "notes": [
        "15-foot cube visual illusion (physical interaction or Intelligence (Investigation) check vs tech save DC reveals it)"
      ]
    }
  },
  {
    "name": "Holographic Disguise",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "1 hour",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "Until the power ends or you use an action to dismiss it, you can disguise yourself through the use of a hologram emitter. You can appear to be shorter or taller by about a foot and change the appearance of your body weight, but you cannot change the basic structure of your body. The hologram can include your clothes, armor, weapons, and other belongings on your person. \n\nThe illusion is only visual, so any sort of physical contact will only interact with the real size and shape of you. A creature can use its action to make an Intelligence (Investigation) check against your tech save DC, seeing through the hologram on a success.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "skills",
        "title": "Holographic Disguise",
        "text": "Visual disguise (±1 ft height, body/gear appearance; Investigation vs tech save DC to detect)."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "hour"
    }
  },
  {
    "name": "Homing Rockets",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You lock on to one or more targets within range and expel a series of three small explosives. Each explosive hits a creature of your choice that you can see within range. An explosive deals 1d4 + 1 fire damage to its target. The explosives all strike simultaneously, and you can direct them to hit one creature or several.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, the power creates one more explosive for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "auto",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 1,
          "damageType": "fire",
          "label": "per rocket (3 rockets, +1 rocket/slot above 1st)"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Ionic Bond",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "30 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "A beam of ion energy lances out toward a creature within range, forming a sustained line between you and the target. Make a ranged tech attack against that creature. On a hit, the target takes 1d8 ion damage, and on each of your turns for the duration, you can use a bonus action to deal 1d8 ion damage to the target automatically. The power ends if you use your bonus action to do anything else. The power also ends if the target is ever outside the power's range or if it has total cover from you.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, the initial damage increases by 1d8 for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Ionic Bond Sustain",
        "cadence": "oncePerTurn",
        "summary": "Bonus action (must use exclusively): automatically deal 1d8 ion damage to the tethered target within 30 ft (ends if target leaves range or has total cover)."
      }
    ],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "ion",
          "label": "initial hit (1d8 ion auto sustain/turn)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "attackMode": "ranged",
      "attackKind": "tech"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Jump",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "1 minute",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Mobility"
    ],
    "description": "You touch a creature. The creature's jump distance is tripled until the power ends.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "Jump distance is tripled for 1 minute"
      ]
    },
    "activeEffects": [
      {
        "type": "speed",
        "mode": "walk",
        "jumpMultiplier": 3
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "minute"
    }
  },
  {
    "name": "Jump Jet",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "Self",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Mobility"
    ],
    "description": "You boost yourself through the air with a brief surge of repulsor energy. You can rise a number of feet equal to 20 x your techcasting ability modifier. You can also move a number of feet horizontally during any part of the movement equal to 5 x your techcasting ability modifier. At the end of the turn on which you cast this power, you float gently to the ground if you are still aloft.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, you can rise an additional 20 feet, and move horizontally by another 5 feet for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": []
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Kolto Pack",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Healing"
    ],
    "description": "A creature of your choice that you can see within range regains hit points equal to 1d4 + your techcasting ability modifier. This power has no effect on droids or constructs.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, the healing increases by 1d4 for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": true,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "healing",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 0,
          "damageType": "healing",
          "addCastingMod": true,
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          },
          "label": "No effect on droids or constructs"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Oil Slick",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "1 minute",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "You cover the ground in a 10-foot square within range in oil. For the duration, it is difficult terrain.\n\nWhen the oil appears, each creature standing in its area must succeed on a Dexterity saving throw or fall prone. A creature that enters the area or ends its turn there must also succeed on a Dexterity saving throw.\n\nThe oil is flammable. Any 5 foot square of the oil exposed to fire burns away in one round. Each creature who enters the fire or starts it turn there must make a Dexterity saving throw, taking 3d6 fire damage on a failed save, or half as much on a successful one. The fire ignites any flammable objects in the area that aren't being worn or carried.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 3,
          "dieSize": 6,
          "flat": 0,
          "damageType": "fire",
          "label": "if ignited (5-ft square burns 1 round)"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "minute"
    },
    "effects": {
      "notes": [
        "10-ft square difficult terrain; Dexterity saving throw on appearance, entry, or end of turn or fall Prone; ignited 5-ft square deals 3d6 fire damage (Dexterity saving throw, half)"
      ]
    },
    "turnTriggers": [
      {
        "timing": "enterArea",
        "actor": "target",
        "kind": "condition",
        "inArea": true,
        "save": {
          "ability": "Dexterity"
        },
        "note": "Creature entering the oil slick must succeed on a Dexterity saving throw or fall Prone."
      },
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "condition",
        "inArea": true,
        "save": {
          "ability": "Dexterity"
        },
        "note": "Creature ending its turn in the oil slick must succeed on a Dexterity saving throw or fall Prone."
      },
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "save": {
          "ability": "Dexterity"
        },
        "formula": "3d6",
        "note": "If ignited, a creature starting its turn in or entering the burning oil makes a Dexterity saving throw, taking 3d6 fire damage on a failed save, or half on a success."
      }
    ]
  },
  {
    "name": "Overload",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (15-foot cube)",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You expel a burst of power. Each creature in a 15-foot cube originating from you must make a Dexterity saving throw. On a failed save, a creature takes 2d6 ion damage and is pushed 10 feet away from you. On a successful save, the creature takes half as much damage and isn't pushed.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, the damage increases by 1d6 for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 6,
          "flat": 0,
          "damageType": "ion",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Poison Dart",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "Make a ranged tech attack against a creature within range. On hit, the target takes 2d8 poison damage and must make a Constitution save. On a failed save, it is also poisoned until the end of your next turn.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, the damage increases by 1d8 for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": true,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 8,
          "flat": 0,
          "damageType": "poison",
          "label": "Constitution save or Poisoned until end of caster's next turn",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Constitution",
      "attackMode": "ranged",
      "attackKind": "tech"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "endOfOwnNextTurn"
    },
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Poisoned"
      ],
      "notes": [
        "Debuff: Poisoned until the end of caster's next turn (Constitution saving throw)"
      ]
    }
  },
  {
    "name": "Preparedness",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Minute",
    "castingPeriodText": "1 minute",
    "range": "Touch",
    "duration": "or until the end of your next short or long rest; whichever happens first",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You touch a willing creature. For the duration, the target can add 1d8 to its Initiative checks.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "Add 1d8 to your Initiative checks"
      ]
    },
    "activeEffects": [
      {
        "type": "initiativeMod",
        "die": "+1d8"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "bonus",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "to Initiative",
          "label": "Until next short or long rest"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "untilShortOrLongRest"
    }
  },
  {
    "name": "Repair Droid",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Healing"
    ],
    "description": "A droid or construct you touch regains a number of hit points equal to 1d8 + your techcasting ability modifier.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, the healing increases by 1d8 for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": true,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "healing",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "healing",
          "addCastingMod": true,
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          },
          "label": "Droid or construct"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Ring of Fire",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "A wall of flames erupts out of the ground in a ring around you with a radius of 15 feet and a height of 10 feet. Creatures who start their turn in the ring of fire or pass through it on their turn take 1d6 fire damage. Creatures within the ring of fire who willingly try to move through the fire to escape must succeed on a Wisdom saving throw to do so. Creatures who are immune to fear or fire automatically succeed on this saving throw. \n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, the damage of the ring of fire increases by 1d6 for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "fire",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          },
          "label": "start of turn / passing through (no save)"
        }
      ],
      "saveAbility": "Wisdom"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration",
      "value": 1,
      "unit": "minute"
    },
    "turnTriggers": [
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "formula": "1d6",
        "note": "Starts turn in the 15-ft-radius ring of fire: takes 1d6 fire damage (+1d6/slot above 1st)."
      },
      {
        "timing": "enterArea",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "save": {
          "ability": "Wisdom"
        },
        "formula": "1d6",
        "note": "Passes through the ring: takes 1d6 fire damage (+1d6/slot above 1st). Creatures inside trying to willingly cross to escape must succeed on a Wisdom save (auto-succeed if immune to Frightened or fire)."
      }
    ]
  },
  {
    "name": "Smoke Cloud",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control",
      "Utility"
    ],
    "description": "You cause thick smoke to erupt from a point within range, filling a 20-foot-radius sphere. The sphere spreads around corners, and its area is heavily obscured. It lasts for the duration or until a wind of moderate or greater speed (at least 10 miles per hour) disperses it.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, the radius of the smoke cloud increases by 20 feet for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "effects": {
      "notes": [
        "20-ft-radius heavily obscured sphere (+20 ft radius/slot above 1st); spreads around corners; dispersed by moderate wind (≥10 mph)"
      ]
    }
  },
  {
    "name": "Sonic Fists",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "Self",
    "duration": "1 minute",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You enhance your fists—or analogous appendages—with sonic energy. For the duration, you have a natural weapon which deals 1d10 sonic damage on a hit. Every time you hit a creature that is no more than one size larger than you with a melee attack with this weapon, you can push it 5 feet away from you.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "Natural weapon deals 1d10 sonic damage; on hit, can push target (up to one size larger) 5 feet away"
      ]
    },
    "activeEffects": [
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Sonic Fists (1d10 sonic, push 5 ft <=1 size larger)",
          "die": "1d10",
          "damageType": "sonic"
        }
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 10,
          "flat": 0,
          "damageType": "sonic",
          "label": "natural weapon hit (push 5 ft if ≤1 size larger)"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "minute"
    }
  },
  {
    "name": "Spectrum Bolt",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You fire an undulating, warbling bolt of energy at a creature within range. Make a ranged tech attack against the target. On a hit, the target takes 2d8 + 1d6 damage. Choose one of the d8s. The number rolled on that die determines the attacks damage type, as shown below.\n\n| d8  | Damage Type |\n|:---:|:-----------:|\n|  1  | Acid |\n|  2  | Cold |\n|  3  | Fire |\n|  4  | Energy |\n|  5  | Ion |\n|  6  | Lightning |\n|  7  | Poison |\n|  8  | Sonic |\n\nIf you roll the same number on both d8s, the bolt leaps from the target to a different creature of your choice within 30 feet of it. Make a new attack roll against the new target, and make a new damage roll, which could cause the bolt to leap again. A creature can be targeted only once by each casting of this power.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, each target takes 1d6 extra damage of the type rolled for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 8,
          "flat": 0,
          "damageType": "chosen",
          "label": "choose 1 d8 for type; doubles leap 30 ft"
        },
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "chosen",
          "label": "bonus damage (+1d6/slot above 1st)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "attackMode": "ranged",
      "attackKind": "tech"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Spot the Weakness",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "Up to three creatures of your choice that you can see within range must make Dexterity saving throws. The first time each turn a target that fails this saving throw makes an attack roll or a saving throw before the power ends, the target must roll a d4 and subtract the number rolled from the attack roll or saving throw.\n\n***Overcharge Tech.*** When you cast this power with a tech slot of 3rd level or higher, you can target one additional creature for every two slot levels above 1st. When you cast this power at 3rd, 6th, or 9th level, the die increases to d6, d8, and d10, respectively.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "attackBonus": "−1d4",
      "saveBonus": "−1d4",
      "notes": [
        "Debuff: subtract 1d4 (d6 at 3rd, d8 at 6th, d10 at 9th) from first attack roll or saving throw each turn (up to 3 creatures; +1 per 2 slots above 1st)"
      ]
    },
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "text": "Target debuff (Dexterity saving throw): first time each turn an affected target makes an attack roll or saving throw, subtract 1d4 (d6 at 3rd, d8 at 6th, d10 at 9th)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "penalty",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 0,
          "label": "first attack roll or saving throw each turn (up to 3 creatures; +1 per 2 slots above 1st)",
          "scaling": {
            "mode": "upcast_die",
            "tiers": [
              [
                3,
                6
              ],
              [
                6,
                8
              ],
              [
                9,
                10
              ]
            ]
          }
        }
      ],
      "saveAbility": "Dexterity"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Stack the Deck",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You boost up to three creatures of your choice within range. Whenever a target makes an attack roll or a saving throw before the power ends, the target can roll a d4 and add the number rolled to the attack roll or saving throw.\n\n***Overcharge Tech.*** When you cast this power with a tech slot of 3rd level or higher, you can target one additional creature for every two slot levels above 1st. When you cast this power at 3rd, 6th, or 9th level, the die increases to d6, d8, and d10, respectively.",
    "higherLevel": "",
    "effects": {
      "attackBonus": "+1d4",
      "saveBonus": "+1d4"
    },
    "activeEffects": [
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "die",
        "value": "1d4",
        "condition": "on saving throws while Stack the Deck is active (d6 at 3rd, d8 at 6th, d10 at 9th)"
      },
      {
        "type": "contextualNote",
        "surface": "attacks",
        "text": "Add +1d4 to attack rolls while Stack the Deck is active (d6 at 3rd, d8 at 6th, d10 at 9th)."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "bonus",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 0,
          "damageType": "to attacks & saves",
          "label": "Up to 3 targets (+1 per 2 slots; d6/d8/d10 at L3/6/9)",
          "scaling": {
            "mode": "upcast_die",
            "tiers": [
              [
                1,
                4
              ],
              [
                3,
                6
              ],
              [
                6,
                8
              ],
              [
                9,
                10
              ]
            ]
          }
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Tactical Barrier",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "60 feet",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "A shimmering field appears and surrounds a creature of your choice within range, granting it a +2 bonus to AC for the duration.",
    "higherLevel": "",
    "effects": {
      "acBonus": 2
    },
    "activeEffects": [
      {
        "type": "acBonus",
        "value": 2
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Target Lock",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "90 feet",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Utility"
    ],
    "description": "You choose a creature you can see within range and mark it as your quarry. Until the power ends, you deal an extra 1d6 damage to the target whenever you hit it with a weapon attack, the target gains no benefit from one-quarter, half, and three-quarters cover against you, and if the target is invisible, you can see it as if it were visible. If the target drops to 0 hit points before this power ends, you can use a bonus action on a subsequent turn of yours to mark a new creature.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 3rd or 4th level, you can maintain your concentration on the power for up to 8 hours. When you use a tech slot of 5th level or higher, you can maintain your concentration on the power for up to 24 hours.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "+1d6 weapon damage vs. locked quarry; ignore 1/4, 1/2, and 3/4 cover; see quarry if invisible"
      ]
    },
    "activeEffects": [
      {
        "type": "attackDamageMod",
        "scope": "weapon",
        "extraDice": "1d6 weapon",
        "condition": "against locked quarry (Target Lock; ignore 1/4, 1/2, and 3/4 cover; see if invisible)"
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Transfer Target Lock",
        "cadence": "unlimited",
        "summary": "Bonus action on a subsequent turn after the locked quarry drops to 0 HP: mark a new creature within 90 ft."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "weapon",
          "label": "extra weapon damage vs. locked quarry"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Time Bomb",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "Make a melee tech attack against a target you touch. On a miss, this power ends. On a hit, you deal 2d6 kinetic damage as you plant an explosive charge on the target's body. You can then detonate the charge as a bonus action, which ends this power. It deals 1d8 fire damage if detonated on the same turn. It deals 2d8 fire damage on your next turn, increasing by 1d8 for each round you do not detonate it, to a maximum of 6d8. If this power ends before you detonate the charge, the target takes no fire damage.\n\nA creature affected by this power can use an action to attempt to remove the detonator from its person, making a Strength or Dexterity check (the creature chooses the ability to use) against your tech save DC. On a success, this power ends, as the detonator deactivates harmlessly.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, the kinetic damage increases by 1d6 for each slot level above 1st.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Detonate Time Bomb",
        "cadence": "unlimited",
        "summary": "Bonus action (ends power): detonate planted charge for 1d8 fire damage same turn (+1d8/round up to 6d8). Target can use an action for a Strength or Dexterity check vs. your tech save DC to disarm."
      }
    ],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 6,
          "flat": 0,
          "damageType": "kinetic",
          "label": "initial hit (plants charge)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          }
        },
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "fire",
          "label": "bonus action detonation (+1d8/round up to 6d8)"
        }
      ],
      "attackMode": "melee",
      "attackKind": "tech"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Toxin Scan",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "For the duration, you can see the presence and location of poisons and diseases within 30 feet of you. You also identify the kind of poison or disease in each case.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "skills",
        "text": "Sense presence, location, and kind of poisons and diseases within 30 ft."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Tracer Bolt",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "A flash of light streaks toward a creature of your choice within range. Make a ranged tech attack against the target. On a hit, the target takes 4d6 energy damage, and the next attack roll made against this target before the end of your next turn has advantage. \n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, the damage increases by 1d6 for each slot level above 1st.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "incomingAdvantage": true,
      "notes": [
        "Debuff: next attack roll against you has advantage until the end of caster's next turn"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 4,
          "dieSize": 6,
          "flat": 0,
          "damageType": "energy",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "attackMode": "ranged",
      "attackKind": "tech"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "endOfOwnNextTurn"
    }
  },
  {
    "name": "Tracker Droid Interface",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Hour",
    "castingPeriodText": "1 hour",
    "range": "10 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You interface a tracker droid with your tech focus, creating a permanent link. \n\nYour tracker droid acts independently of you, but it always obeys your commands. In combat, it acts on your turn.\n\nWhile your tracker droid is within 100 feet of you, you can communicate with it via your tech focus. Additionally, as an action, you can see through your droid's vision and hear what it hears until the start of your next turn, gaining the benefits of any special senses that the droid has. During this time, you are deaf and blind with regard to your own senses.\n\nYou can't maintain an interface between more than one tracker droid and your tech focus at a time. \n\nFinally, when you cast a tech power with a range of touch, your tracker can deliver the power as if it had cast it. Your tracker droid must be within 100 feet of you, and it must use its reaction to deliver the power when you cast it. If the power requires an attack roll, you use your attack modifier for the roll.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 3rd level or higher, you can maintain a link with one more tracker droid for every two slot levels above 1st. Multiple tracker droids act on the same initiative. You can only see through one droid's vision at a time, but you can toggle between droids as a bonus action. Each droid must still be within 100 feet of you.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "skills",
        "title": "Tracker Droid Interface",
        "text": "Linked tracker droid (within 100 ft): communicate via tech focus, Action to see/hear through droid until start of next turn, deliver touch tech powers via droid reaction (+1 droid per 2 slot levels above 1st; bonus action to toggle)."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Tranquilizer",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "90 feet",
    "duration": "1 minute",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "You emit a tranquilizing dart that knocks a creature unconscious. Roll 5d8; if the creature's remaining hit points are less than the total, the creature falls unconscious until the power ends, the sleeper takes damage, or someone uses an action to shake or slap the sleeper awake. This power has no effect on droids or constructs.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, you can target an additional creature for each slot level above 1st. For each target, roll 5d8 separately.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Unconscious"
      ],
      "notes": [
        "Debuff (excludes droids/constructs): Unconscious for 1 minute (ends on damage or action to wake)"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "hpPool",
          "diceCount": 5,
          "dieSize": 8,
          "flat": 0,
          "label": "target remaining HP < total (roll 5d8 separately per target; +1 target/slot above 1st; excludes droids/constructs)"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "minute"
    }
  },
  {
    "name": "Translation Program",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "1 hour",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "For the duration, you understand the literal meaning of any spoken registered language that you hear, as long as you have your tech focus. You also understand any written language that you see, but you must be within reach of the surface on which the words are written. It takes about 1 minute to read one page of text. \n\nThis power doesn't decode secret messages in a text, nor does it interpret a glyph, such as an ancient Sith rune, that isn't part of a written language.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "skills",
        "title": "Translation Program",
        "text": "Understand literal meaning of any spoken registered language you hear (with tech focus) and written language within reach (~1 min/page)."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "hour"
    }
  },
  {
    "name": "Voltaic Shielding",
    "type": "Tech",
    "level": 1,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "1 hour",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Healing",
      "Damage",
      "Utility"
    ],
    "description": "A protective barrier surrounds you, manifesting as crackling lightning that covers you and your gear. You gain 5 temporary hit points for the duration. If a creature hits you with a melee attack while you have these hit points, the creature takes 5 lightning damage.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 2nd level or higher, both the temporary hit points and the lightning damage increase by 5 for each slot.",
    "higherLevel": "",
    "effects": {
      "tempHPPerLevel": 5,
      "notes": [
        "5 temporary HP (+5/slot above 1st); melee attackers take matching lightning damage while temporary HP lasts"
      ]
    },
    "activeEffects": [
      {
        "type": "hpMod",
        "tempHPFormula": "5 (+5/slot above 1st)"
      },
      {
        "type": "contextualNote",
        "surface": "defenses",
        "text": "Gain 5 temporary HP (+5/slot above 1st). Melee attackers take 5 lightning damage (+5/slot) while these temporary HP remain."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [
        {
          "kind": "tempHP",
          "diceCount": 0,
          "dieSize": 0,
          "flat": 5,
          "damageType": "tempHP",
          "scaling": {
            "mode": "upcast_flat",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepFlat": 5
          }
        },
        {
          "kind": "damage",
          "diceCount": 0,
          "dieSize": 0,
          "flat": 5,
          "damageType": "lightning",
          "label": "melee retaliation",
          "scaling": {
            "mode": "upcast_flat",
            "baseLevel": 1,
            "stepLevels": 1,
            "perStepFlat": 5
          }
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "hour"
    }
  },
  {
    "name": "Acid Dart",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "90 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "A shimmering green dart streaks toward a target within range and bursts in a spray of acid. Make a ranged tech attack against the target. On a hit, the target takes 4d4 acid damage immediately and 2d4 acid damage at the end of its next turn. On a miss, the dart splashes the target with acid for half as much of the initial damage and no damage at the end of its next turn.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 3rd level or higher, the damage (both initial and later) increases by 1d4 for each slot level above 2nd.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 4,
          "dieSize": 4,
          "flat": 0,
          "damageType": "acid",
          "label": "initial hit (half on miss)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 2,
            "stepLevels": 1,
            "perStepDice": 1
          }
        },
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 4,
          "flat": 0,
          "damageType": "acid",
          "label": "end of target's next turn (hit only)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 2,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "attackMode": "ranged",
      "attackKind": "tech"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "endOfTargetNextTurn"
    }
  },
  {
    "name": "Alter Self",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility",
      "Mobility"
    ],
    "description": "You alter your form with tech. When you cast the power, choose one of the following options, the effects of which last for the duration of the power. While the power lasts, you can end one option as an action to gain the benefits of a different one.\n\n***Aquatic Adaptation.*** You adapt your body to an aquatic environment. You can breathe underwater and gain a swimming speed equal to your walking speed.\n\n***Change Appearance.*** You transform your appearance. You decide what you look like, including your height, weight, facial features, sound of your voice, hair length, coloration, and distinguishing characteristics, if any. You can make yourself appear as a member of another species (an organic species cannot appear as a droid, or vice versa), though none of your statistics change. You can also alter your vocal cords, enabling you to speak a language you know, but otherwise would be incapable of speaking. You also can’t appear as a creature of a different size than you, and your basic shape stays the same; if you’re bipedal, you can’t use this power to become quadrupedal, for instance. At any time for the duration of the power, you can use your action to change your appearance in this way again.\n\n***Natural Weapons.*** You grow claws, fangs, spines, horns, or a different natural weapon of your choice. Your damage die for your unarmed strikes increases by one step (from 1 to d4, d4 to d6, or d6 to d8). Your unarmed strikes are considered enhanced and you have a +1 bonus to attack and damage rolls with them.",
    "higherLevel": "",
    "effects": {
      "choiceKind": "alterSelf",
      "notes": [
        "Aquatic Adaptation (swim speed), Change Appearance, or Natural Weapons (+1 die step & +1 hit/damage)"
      ]
    },
    "activeEffects": [
      {
        "type": "speed",
        "mode": "swim",
        "equalsWalk": true,
        "when": {
          "choicePrefix": "Aquatic Adaptation"
        }
      },
      {
        "type": "biologyRule",
        "kind": "amphibious",
        "note": "Breathe underwater (Alter Self: Aquatic Adaptation)",
        "when": {
          "choicePrefix": "Aquatic Adaptation"
        }
      },
      {
        "type": "weaponRule",
        "kind": "unarmedDie",
        "params": {
          "name": "Natural Weapons (+1 die step, +1 hit/damage, enhanced)"
        },
        "when": {
          "choicePrefix": "Natural Weapons"
        }
      },
      {
        "type": "attackDamageMod",
        "scope": "melee",
        "condition": "unarmed strikes: +1 attack/damage, die +1 step, enhanced (Alter Self)",
        "when": {
          "choicePrefix": "Natural Weapons"
        }
      },
      {
        "type": "contextualNote",
        "surface": "skills",
        "title": "Alter Self (Change Appearance)",
        "text": "Transformed appearance; can alter vocal cords to speak known languages.",
        "when": {
          "choicePrefix": "Change Appearance"
        }
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Alter Self: Switch Form",
        "cadence": "oncePerTurn",
        "durationSpec": {
          "anchor": "instant"
        },
        "summary": "End your current Alter Self option to gain another, or change your appearance again (Change Appearance)."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Burst of Flame",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (30-foot line)",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You expel a burst of flame in a line 30 feet long and 5 feet wide, originating from you. Each creature in the line must make a Dexterity saving throw. A creature takes 3d8 fire damage on a failed save, or half as much damage on a successful one.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 3rd level or higher, the damage increases by 1d8 for each slot level above 2nd.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 3,
          "dieSize": 8,
          "flat": 0,
          "damageType": "fire",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 2,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Capacity Boost",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "Touch",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Utility"
    ],
    "description": "You empower a blaster weapon you are holding. For the duration, you can reload the weapon once on each of your turns without using an action, and as a bonus action on each of your turns you can make one attack with the weapon.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 5th level or higher, you can make two attacks with your bonus action, instead of one.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "Free reload and bonus-action blaster attack"
      ]
    },
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Capacity Boost Attack",
        "cadence": "oncePerTurn",
        "summary": "Bonus action: make 1 attack with the empowered blaster (2 attacks if cast at 5th level or higher); free reload once per turn without using an action."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Concealed Caltrops",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "150 feet",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You scatter a large number of caltrops across ground in a 20-foot radius centered on a point within range. These caltrops pierce deep into the feet and boots of anyone who walks upon them. The area becomes difficult terrain for the duration. When a creature moves into or within the area, it takes 2d4 kinetic damage for every 5 feet it travels.\n\nThe caltrops are nearly invisible to the naked eye. Any creature that can't see the area at the time the power is cast must make a Wisdom (Perception) check against your tech save DC to notice the caltrops before entering the area.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 4,
          "flat": 0,
          "damageType": "kinetic",
          "label": "per 5 feet traveled in area"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "effects": {
      "notes": [
        "20-ft-radius difficult terrain; 2d4 kinetic damage per 5 ft traveled; Wisdom (Perception) check vs. tech save DC to notice"
      ]
    },
    "turnTriggers": [
      {
        "timing": "enterArea",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "formula": "2d4",
        "note": "Creature moving into or within the 20-foot-radius caltrops takes 2d4 kinetic damage for every 5 feet it travels (Wisdom (Perception) check vs. tech save DC to notice)."
      }
    ]
  },
  {
    "name": "Construct Droid",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Minute",
    "castingPeriodText": "1 minute",
    "range": "10 feet",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You construct a droid, which is deployed in an unoccupied space that you can see within range. This droid uses the Constructed Droid stat block. When you cast the power, choose a design: Probe, Pyro, or Battle. The droid resembles a Class IV droid, and the design determines certain traits in its stat block. The droid falls to pieces and disintegrates when it drops to 0 hit points or when the power ends.\n\nThe droid is an ally to you and your companions. In combat, the droid shares your initiative count, but it takes its turn immediately after yours. It obeys your commands you issue through your tech focus (no action required). If you don’t issue any, it takes the Dodge action and uses its movement to avoid danger.\n\nThe droid is a valid target for the _tracker droid interface_ power. If that power is cast targeting the constructed droid, it only takes 1 minute to synchronize with the droid.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 3rd level or higher, use the higher level wherever the power’s level appears in the stat block.\n\n___\n> ## Constructed Droid\n>_Medium droid, unaligned_\n> ___\n> - **Armor Class** 11 + the level of the power (natural armor)\n> - **Hit Points** 20 (Probe only) or 30 (Pyro and Battle only) + 10 for each slot level above 2nd\n> - **Speed** 30 ft. (Pyro and Battle only); 0 ft. and fly 60 ft. (Probe only)\n>___\n>|STR|DEX|CON|INT|WIS|CHA|\n>|:---:|:---:|:---:|:---:|:---:|:---:|\n>|18 (+4)| 14 (+2)| 16 (+3)| 18 (+4)| 14 (+2)| 8 (-1)|\n>___\n> - **Damage Vulnerabilities** ion\n> - **Damage Resistances** necrotic, poison, psychic\n> - **Condition Immunities** disease, poisoned\n> - **Senses** darkvision 60 ft, passive Perception 12\n> - **Languages** Galactic Basic, Binary, understands the languages you speak\n> - **Proficiency Bonus** equals your bonus\n> ___\n> ***Circuitry.*** The construct has disadvantage on saving throws against effects that would deal ion or lightning damage.\n> ***Surveillance (Probe Only).*** The probe is proficient in Perception and one other skill or tool of your choice.\n> ___\n> ### Actions\n> ***Multiattack.*** The droid makes a number of attacks equal to half this power’s level (rounded down).\n> ***Blaster.*** *Ranged Weapon Attack:* your tech attack modifier to hit, range 60/240 ft., one target. Hit: 1d6 + 3 + the power's level energy damage.\n> ***Vibroweapon. (Battle Only)*** *Melee Weapon Attack:* your tech attack modifier to hit, reach 5 ft., one target. Hit: 1d12 + 3 + the power's level kinetic damage.\n> ***Flamethrower. (Pyro Only)*** The droid shoots a stream of flame from itself in a 15-foot cone. Creatures in the cone must make a Dexterity saving throw (DC = your tech save DC). On a failure, the creature takes 1d8 fire damage + 1d8 fire damage for each power level above 2nd. On a success, the creature takes half as much damage. This cannot be used with Multiattack.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "companionGrant",
        "kind": "droid",
        "name": "Constructed Droid (Probe)",
        "scalingNote": "AC 11+slot, HP 20+10/slot>2nd, Fly 60 ft, Darkvision 60 ft, Perception + 1 skill/tool.",
        "when": {
          "choicePrefix": "Probe"
        }
      },
      {
        "type": "companionGrant",
        "kind": "droid",
        "name": "Constructed Droid (Pyro)",
        "scalingNote": "AC 11+slot, HP 30+10/slot>2nd, Speed 30 ft, 15-ft cone Flamethrower (1d8+1d8/slot>2nd fire).",
        "when": {
          "choicePrefix": "Pyro"
        }
      },
      {
        "type": "companionGrant",
        "kind": "droid",
        "name": "Constructed Droid (Battle)",
        "scalingNote": "AC 11+slot, HP 30+10/slot>2nd, Speed 30 ft, 1d12+3+slot Vibroweapon, Multiattack floor(slot/2).",
        "when": {
          "choicePrefix": "Battle"
        }
      }
    ],
    "combat": {
      "delivery": "weapon_attack",
      "hasSave": true,
      "hasAttack": true,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "fire",
          "label": "Pyro Flamethrower (15-ft cone)",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 2,
            "stepLevels": 1,
            "perStepDice": 1
          }
        },
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 5,
          "damageType": "energy",
          "label": "Blaster (60/240 ft)",
          "scaling": {
            "mode": "upcast_flat",
            "baseLevel": 2,
            "stepLevels": 1,
            "perStepFlat": 1
          }
        },
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 12,
          "flat": 5,
          "damageType": "kinetic",
          "label": "Battle Vibroweapon (5 ft)",
          "scaling": {
            "mode": "upcast_flat",
            "baseLevel": 2,
            "stepLevels": 1,
            "perStepFlat": 1
          }
        }
      ],
      "saveAbility": "Dexterity",
      "attackMode": "ranged",
      "attackKind": "weapon",
      "saveEffect": "half"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "concentration"
    },
    "effects": {
      "choiceKind": "constructDroid",
      "notes": [
        "Constructed Droid (Probe, Pyro, or Battle): AC 11 + slot, HP 20 (Probe) or 30 (Pyro/Battle) + 10/slot above 2nd; obeys no-action commands"
      ]
    }
  },
  {
    "name": "Cryogenic Volley",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "90 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "An explosion of cold energy erupts from a point you choose within range. Each creature in a 5-foot-radius sphere centered on that point must make a Dexterity saving throw. On a failed save, a creature takes 3d6 cold damage, and gains 1 slowed level until the start of your next turn. On a successful save, a creature takes half as much damage and isn't slowed.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 3rd level or higher, the damage increases by 1d6 for each slot level above 2nd.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 3,
          "dieSize": 6,
          "flat": 0,
          "damageType": "cold",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 2,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Darkvision",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "or until the end of your next short or long rest; whichever happens first",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You touch a willing creature to grant it the ability to see in the dark. For the duration, that creature has darkvision out to a range of 60 feet.",
    "higherLevel": "",
    "effects": {
      "senses": [
        "Darkvision 60 ft"
      ]
    },
    "activeEffects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "untilShortOrLongRest"
    }
  },
  {
    "name": "Detect Invisibility",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "1 hour",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "For the duration, you see invisible creatures and objects as if they were visible.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "See invisible creatures and objects as if they were visible"
      ]
    },
    "activeEffects": [
      {
        "type": "sense",
        "kind": "senseInvisible",
        "note": "See invisible creatures and objects as if they were visible"
      },
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Detect Invisibility: see invisible creatures and objects as if visible"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "hour"
    }
  },
  {
    "name": "Detect Traps",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You sense the presence, general location, and nature of any trap within 120 feet of you that is within line of sight. A trap, for this power, includes anything that would inflict a sudden or unexpected effect you consider harmful or undesirable, which was specifically intended by its creator. \n\nWhile the power is active, you have advantage on Wisdom (Perception) and Intelligence (Investigation) checks to find any traps that are within line of sight.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception",
          "Investigation"
        ],
        "mode": "advantage",
        "condition": "finding traps within line of sight (Detect Traps 120 ft)"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "effects": {
      "notes": [
        "Sense traps within 120 ft (line of sight); advantage on Perception and Investigation checks to find traps"
      ]
    }
  },
  {
    "name": "Electromesh",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "You expel a mass of thick, adhesive mesh at a point of your choice within range. The mesh fill a 20-foot cube from that point for the duration. The mesh is difficult terrain and lightly obscures their area.\n\nIf the mesh isn't anchored between two solid masses (such as walls) or layered across a floor, wall, or ceiling, the electromesh collapses on itself, and the power ends at the start of your next turn. Mesh layered over a flat surface has a depth of 5 feet.\n\nEach creature that starts its turn in the mesh or that enters it during its turn must make a Dexterity saving throw. On a failed save, the creature is restrained as long as it remains in the mesh or until it breaks free.\n\nA creature restrained by the mesh can use its action to make a Strength check against your tech save DC. If it succeeds, it is no longer restrained.\n\nThe mesh is flammable. Any 5-foot cube of electromesh exposed to fire burns away in 1 round, dealing 2d4 fire damage to any creature that starts its turn in the fire.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 4,
          "flat": 0,
          "damageType": "fire",
          "label": "if ignited (5-ft cube burns 1 round, start of turn)"
        }
      ],
      "saveAbility": "Dexterity"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Restrained"
      ],
      "notes": [
        "20-ft cube difficult terrain & lightly obscured; Dexterity saving throw on start of turn or entry or Restrained (action: Strength check vs. tech save DC to break free); ignited 5-ft cube deals 2d4 fire damage at start of turn"
      ]
    },
    "turnTriggers": [
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "condition",
        "inArea": true,
        "save": {
          "ability": "Dexterity"
        },
        "note": "Creature starting its turn in the electromesh makes a Dexterity saving throw or becomes Restrained (action: Strength check vs. tech save DC to break free)."
      },
      {
        "timing": "enterArea",
        "actor": "target",
        "kind": "condition",
        "inArea": true,
        "save": {
          "ability": "Dexterity"
        },
        "note": "Creature entering the electromesh makes a Dexterity saving throw or becomes Restrained (action: Strength check vs. tech save DC to break free)."
      },
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "formula": "2d4",
        "note": "If ignited, any 5-foot cube burns away in 1 round, dealing 2d4 fire damage to any creature that starts its turn in the fire."
      }
    ]
  },
  {
    "name": "Energetic Burst",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "10 minutes",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Healing",
      "Utility"
    ],
    "description": "A creature you touch gains 10 temporary hit points. While it has these hit points, the creature can add 1d4 to its saving throws. Any remaining temporary hit points are lost when the power ends.\n\n***Overcharge Tech.*** When you cast this power with a tech slot of 3rd level or higher, the target gains 5 additional temporary hit points for each slot level above 2nd. When you cast this power at 4th level or higher, the die size increases for every two slot levels above 2nd (d6 at 4th level, d8 at 6th level, d10 at 8th level).",
    "higherLevel": "",
    "effects": {
      "tempHPBase": 10,
      "tempHPPerUpcast": 5,
      "baseLevel": 2,
      "saveBonusWhileTemp": "+1d4",
      "notes": [
        "10 temporary HP (+5/slot above 2nd); add +1d4 (scales d6/d8/d10) to saving throws while temporary HP lasts"
      ]
    },
    "activeEffects": [
      {
        "type": "hpMod",
        "tempHPFormula": "10 (+5/slot above 2nd)"
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "die",
        "value": "1d4",
        "condition": "while Energetic Burst temporary HP lasts (d6 at 4th, d8 at 6th, d10 at 8th level)"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "tempHP",
          "diceCount": 0,
          "dieSize": 0,
          "flat": 10,
          "damageType": "tempHP",
          "scaling": {
            "mode": "upcast_flat",
            "baseLevel": 2,
            "stepLevels": 1,
            "perStepFlat": 5
          }
        },
        {
          "kind": "bonus",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 0,
          "damageType": "to saving throws",
          "label": "While temporary HP lasts (d6/d8/d10 at 4th/6th/8th level)",
          "scaling": {
            "mode": "upcast_die",
            "tiers": [
              [
                2,
                4
              ],
              [
                4,
                6
              ],
              [
                6,
                8
              ],
              [
                8,
                10
              ]
            ]
          }
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 10,
      "unit": "minute"
    }
  },
  {
    "name": "Enhance Droid",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You touch a droid or construct and upgrade one of its aspects. Choose one of the following effects; the target gains that effect until the power ends. \n- ***Servomotor.*** The target has advantage on Strength checks, and its carrying capacity doubles. \n- ***Motivator.*** The target has advantage on Dexterity checks. It also doesn't take damage from falling 20 feet or less if it isn't incapacitated. \n- ***Power Core.*** The target has advantage on Constitution checks. It also gains 2d6 temporary hit points, which are lost when the power ends. \n- ***Databanks.*** The target has advantage on Intelligence checks. \n- ***Sensors.*** The target has advantage on Wisdom checks. \n- ***Relations Protocols.*** The target has advantage on Charisma checks. \n\n***Overcharge Tech.*** When you cast this power using a tech slot of 3rd level or higher, you can target one additional droid or construct for each slot level above 2nd.",
    "higherLevel": "",
    "effects": {
      "choiceKind": "enhanceDroid",
      "notes": [
        "Advantage on chosen ability checks + secondary bonus (carry ×2, no 20ft fall damage, or 2d6 temporary HP)"
      ]
    },
    "activeEffects": [
      {
        "type": "conditionalCheckMod",
        "ability": "Strength",
        "mode": "advantage",
        "when": {
          "choicePrefix": "Servomotor"
        }
      },
      {
        "type": "sizeMod",
        "carryMultiplier": 2,
        "when": {
          "choicePrefix": "Servomotor"
        }
      },
      {
        "type": "conditionalCheckMod",
        "ability": "Dexterity",
        "mode": "advantage",
        "when": {
          "choicePrefix": "Motivator"
        }
      },
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "No damage from falling 20 ft or less while not incapacitated (Enhance Droid: Motivator)",
        "when": {
          "choicePrefix": "Motivator",
          "notConditions": [
            "Incapacitated"
          ]
        }
      },
      {
        "type": "conditionalCheckMod",
        "ability": "Constitution",
        "mode": "advantage",
        "when": {
          "choicePrefix": "Power Core"
        }
      },
      {
        "type": "hpMod",
        "tempHPFormula": "2d6 (ends when power ends)",
        "when": {
          "choicePrefix": "Power Core"
        },
        "tempHPDiceCount": 2,
        "tempHPDieSize": 6
      },
      {
        "type": "conditionalCheckMod",
        "ability": "Intelligence",
        "mode": "advantage",
        "when": {
          "choicePrefix": "Databanks"
        }
      },
      {
        "type": "conditionalCheckMod",
        "ability": "Wisdom",
        "mode": "advantage",
        "when": {
          "choicePrefix": "Sensors"
        }
      },
      {
        "type": "conditionalCheckMod",
        "ability": "Charisma",
        "mode": "advantage",
        "when": {
          "choicePrefix": "Relations"
        }
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "tempHP",
          "diceCount": 2,
          "dieSize": 6,
          "flat": 0,
          "label": "2d6 temporary HP (Power Core)"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Flaming Shots",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You channel tech power through a blaster weapon you are wielding. When a target takes damage from the chosen weapon, the target takes an extra 1d6 fire damage. The power ends when twelve shots have been fired.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 4th level or higher, the number of shots you can take with this power increases by two for each slot level above 3rd.",
    "higherLevel": "",
    "effects": {
      "charges": {
        "label": "Flaming shots",
        "base": 12,
        "upcastEvery": 1,
        "upcastStart": 4,
        "upcastAmount": 2,
        "perTurn": false
      },
      "notes": [
        "+1d6 fire damage on blaster shots (12 shots; +2 shots per slot level above 3rd)"
      ]
    },
    "activeEffects": [
      {
        "type": "attackDamageMod",
        "scope": "ranged",
        "extraDice": "1d6 fire (12 shots; +2 shots/slot above 3rd)"
      },
      {
        "type": "resourcePool",
        "id": "pw_flaming_shots",
        "name": "Flaming Shots",
        "max": 12,
        "recharge": "trigger"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "fire"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Frequency Scan",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "For the duration, you can detect electronic transmissions. When you cast the power and as your action on each turn until the power ends, you can focus on any one creature that you can see within 30 feet of you. If the creature you choose does not possess a commlink, or is not a droid or construct, the creature is unaffected.\n\nIf the creature possesses a commlink or other communications device, you receive any transmissions it broadcasts or receives for the duration.\n\nAdditionally, if the target is a droid or construct, you can read its \"thoughts.\" You initially learn the surface thoughts of the creature—what is most on its mind in that moment. As an action, you can either shift your attention to another creature's thoughts or attempt to probe deeper into the same creature's mind. If you probe deeper, the target must make a Wisdom saving throw. If it fails, you gain insight into its reasoning (if any), and something that looms large in its mind (such as its current objectives). If it succeeds, the power ends. Either way, the target (or its pilot, if it has one) knows that you are probing into its mind, and unless you shift your attention to another creature's thoughts, the creature can use its action on its turn to make an Intelligence check contested by your Intelligence check; if it succeeds, the power ends.\n\nQuestions verbally directed at the target creature naturally shape the course of its thoughts, so this power is particularly effective as part of an interrogation.\n\nYou can also use this power to detect the presence of droids, constructs, or creatures bearing communications devices you can't see. When you cast the power or as your action during the duration, you can search for transmissions within 30 feet of you. The power can penetrate barriers, but 2 feet of rock, 2 inches of any metal other than lead, or a thin sheet of lead blocks you.\n\nOnce you detect the presence of a creature in this way, you can read its thoughts or transmissions for the rest of the duration as described above, even if you can't see it, but it must still be within range.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "skills",
        "title": "Frequency Scan",
        "text": "Detect commlinks/droids and read electronic transmissions within 30 ft; action to read droid surface thoughts or probe deeper (Wisdom saving throw)."
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Frequency Scan: Shift / Probe",
        "cadence": "oncePerTurn",
        "durationSpec": {
          "anchor": "instant"
        },
        "summary": "Focus on a creature within 30 ft, search for hidden transmissions, or probe deeper into a droid/construct's mind (Wisdom saving throw)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Wisdom",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Glide",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Reaction",
    "castingPeriodText": "1 reaction, which you take when you or a creature within 30 feet of you falls",
    "range": "30 feet",
    "duration": "1 minute",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Mobility",
      "Utility"
    ],
    "description": "One willing creature gains the ability to glide when falling. For the duration of the power, it falls at a rate of 30 feet per round and can move up to 30 feet horizontally as well on each of its turns. If the creature lands before the power ends, it takes no falling damage and can land on its feet, and the power ends for that creature.",
    "higherLevel": "",
    "effects": {
      "immunities": [
        "falling"
      ],
      "notes": [
        "Fall at 30 ft/round, move 30 ft horizontally, take no falling damage on landing"
      ]
    },
    "activeEffects": [
      {
        "type": "defense",
        "kind": "immunity",
        "damageType": "falling",
        "condition": "if landing before Glide ends"
      },
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Glide (1 min): fall 30 ft/rd, move 30 ft horizontally per turn, land on feet without falling damage"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "minute"
    },
    "reactionKind": "standard"
  },
  {
    "name": "Greater Energy Shield",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Reaction",
    "castingPeriodText": "1 reaction, which you take when a creature you can see within range is hit by an attack or targeted by the *homing rockets* power",
    "range": "15 feet",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "An energy shield appears and protects the target. Until the start of the target's next turn, the target has a +5 bonus to AC, including against the triggering attack, and the target takes no damage from *homing rockets*.",
    "higherLevel": "",
    "effects": {
      "acBonus": 5,
      "notes": [
        "+5 AC until start of target's next turn; blocks Homing Rockets"
      ]
    },
    "activeEffects": [
      {
        "type": "acBonus",
        "value": 5
      },
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Greater Energy Shield: takes no damage from Homing Rockets until start of target's next turn"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "startOfTargetNextTurn"
    },
    "reactionKind": "standard"
  },
  {
    "name": "Hold Droid",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "You emit a paralyzing dart at a droid or construct that you can see within range. The target must succeed on a Constitution saving throw or be paralyzed for the duration. At the end of each of its turns, the target can make another Constitution saving throw. On a success, the power ends on the target.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 3rd level or higher, you can target one additional droid or construct for each slot level above 2nd. The targets must be within 30 feet of each other when you target them.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Paralyzed"
      ],
      "notes": [
        "Debuff (droid/construct): Paralyzed (Constitution saving throw at end of each turn)"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Constitution"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Constitution"
        },
        "endOnSuccess": true,
        "note": "Paralyzed droid or construct repeats Constitution saving throw at the end of each of its turns, ending the power on a success."
      }
    ]
  },
  {
    "name": "Implant Message",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Minute",
    "castingPeriodText": "1 minute",
    "range": "30 feet",
    "duration": "Until dispelled",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You implant a message within an object in range, a message that is uttered when a trigger condition is met. Choose an object that you can see and that isn't being worn or carried by another creature. Then speak the message, which must be 25 words or less, though it can be delivered over as long as 10 minutes. Finally, determine the circumstance that will trigger the power to deliver your message.\n\nWhen that circumstance occurs, the message is recited in your voice and at the same volume you spoke. When you cast this power, you can have the power end after it delivers its message, or it can remain and repeat its message whenever the trigger occurs.\n\nThe triggering circumstance can be as general or as detailed as you like, though it must be based on visual or audible conditions that occur within 30 feet of the object. For example, you could instruct the message to play when any creature moves within 30 feet of the object or when a bell rings within 30 feet of it.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "skills",
        "title": "Implant Message",
        "text": "Implanted message (≤25 words) in an object within 30 ft plays in your voice when a visual or audible trigger occurs within 30 ft."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "permanent"
    },
    "effects": {
      "notes": [
        "Implanted ≤25-word triggered audio message in object (30-ft visual/audible trigger)"
      ]
    }
  },
  {
    "name": "Infiltrate",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "A creature you touch becomes invisible. Anything the target is carrying is invisible as long as it is on the target. The power ends if the target attacks, casts a power, or otherwise take a hostile action.\n\n***Overcharge Tech.*** You can target one additional creature for each slot level above 2nd.",
    "higherLevel": "",
    "effects": {
      "appliesConditions": [
        "Invisible"
      ],
      "notes": [
        "Invisible until target attacks, casts a power, or takes a hostile action (+1 target/slot above 2nd)"
      ]
    },
    "activeEffects": [
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Infiltrate: invisible (you and carried gear); ends on attack, casting, or hostile action"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Irradiate",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "A surge of radiation washes over a creature within range. The creature must make a Constitution saving throw. On a failed save, the target takes 3d10 necrotic damage and suffers one level of exhaustion, which lasts for the duration. On a successful save, the target takes half as much damage and does not suffer a level of exhaustion. A creature exhausted by this power can make a Constitution saving throw at the end of each of its turns. On a successful save, the power ends.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 3rd level or higher, the damage increases by 1d10 for each slot level above 2nd.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "exhaustionLevels": 1,
      "notes": [
        "Debuff: 1 level of exhaustion while active (Constitution saving throw at end of each turn)"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 3,
          "dieSize": 10,
          "flat": 0,
          "damageType": "necrotic",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 2,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "half"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Constitution"
        },
        "endOnSuccess": true,
        "note": "Exhausted target repeats Constitution saving throw at the end of each of its turns, ending the power on a success."
      }
    ]
  },
  {
    "name": "Jump Pad",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Mobility",
      "Control"
    ],
    "description": "You create a bouncy surface in a 5-foot square on a surface within range. When you cast the power, you can designate creatures that can safely use the jump pad. For the duration, whenever a creature you haven't chosen enters the affected area, it must make a Dexterity saving throw or be launched 10 feet upwards, and 5 feet horizontally in a random direction. To determine the direction, roll a d8 and assign a direction to each die face.\n\nWhile a creature you have chosen (or a creature that has succeeded its Dexterity saving throw) is in the area, it can use its reaction to jump with the aid of the bouncy surface. The creature's jump distance for this jump is multiplied by 5.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.reaction",
        "title": "Jump Pad",
        "text": "While in the 5-foot jump pad area, a designated creature (or one that succeeded its Dexterity saving throw) can use its reaction to jump with 5× jump distance."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Dexterity"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "enterArea",
        "actor": "target",
        "kind": "prompt",
        "inArea": true,
        "save": {
          "ability": "Dexterity"
        },
        "note": "Non-chosen creature entering the 5-foot square makes a Dexterity saving throw or is launched 10 feet upward and 5 feet horizontally in a random direction (d8)."
      }
    ]
  },
  {
    "name": "Kolto Dispenser",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet (5-foot cube)",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Healing"
    ],
    "description": "You establish a mobile first aid station that radiates kolto in a 5-foot cube you can see within range.\n\nUntil the power ends, whenever you or a creature you can see moves into the station's space for the first time on a turn or starts its turn there, you can cause the station to restore 1d6 hit points to that creature (no action required). The station can heal a number of times equal to 1 + your techcasting ability modifier (minimum of twice). After healing that number of times, the station disintegrates. This power has no effect on droids or constructs.\n\nAs a bonus action on your turn, you can move the station up to 30 feet to a space you can see.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 3rd level or higher, the healing increases by 1d6 for each slot level above 2nd.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Move Kolto Dispenser",
        "summary": "Bonus action: move 5-ft healing station 30 ft (heals 1d6, +1d6/slot above 2nd, up to max(2, 1+tech mod) charges).",
        "cadence": "oncePerTurn"
      },
      {
        "type": "resourcePool",
        "id": "pw_kolto_dispenser",
        "name": "Kolto Dispenser Heals",
        "max": "1 + tech mod",
        "min": 2,
        "recharge": "trigger"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": true,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "healing",
          "diceCount": 1,
          "dieSize": 6,
          "flat": 0,
          "damageType": "healing",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 2,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "enterArea",
        "actor": "target",
        "kind": "heal",
        "inArea": true,
        "formula": "1d6",
        "note": "First time entering 5-foot cube on a turn: station may restore 1d6 HP (+1d6/slot above 2nd; consumes 1 heal charge; no effect on droids or constructs)"
      },
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "heal",
        "inArea": true,
        "formula": "1d6",
        "note": "Starts turn in 5-foot cube: station may restore 1d6 HP (+1d6/slot above 2nd; consumes 1 heal charge; no effect on droids or constructs)"
      }
    ]
  },
  {
    "name": "Lesser Mislead",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You become invisible at the same time that an illusory double of you appears where you are standing. The double lasts until the end of your next turn, but the invisibility ends if you attack or cast a power.\n\nYou can use your action to move your illusory double up to your speed and make it gesture, speak, and behave in whatever way you choose.\n\nAs soon as it is attacked or would take damage, the double dissipates.",
    "higherLevel": "",
    "effects": {
      "appliesConditions": [
        "Invisible"
      ],
      "notes": [
        "Invisible until end of next turn (or until you attack/cast) with illusory double"
      ]
    },
    "activeEffects": [
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Lesser Mislead (1 rd): invisible until attack/cast; illusory double lasts until end of next turn (dissipates if attacked/damaged)"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Move Lesser Mislead Double",
        "cadence": "oncePerTurn",
        "durationSpec": {
          "anchor": "instant"
        },
        "summary": "Move your illusory double up to your speed and make it gesture, speak, and behave as you choose."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": []
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "endOfOwnNextTurn"
    }
  },
  {
    "name": "Lock",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "Until dispelled",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You touch a closed door, window, gate, chest, or other entryway, and it becomes locked for the duration. You and the creatures you designate when you cast this power can open the object normally. You can also set a password that, when spoken within 5 feet of the object, suppresses this power for 1 minute. Otherwise, it is impassable until it is broken or the power is dispelled or suppressed. Casting *release* on the object suppresses *lock* for 10 minutes.\n\nWhile affected by this power, the object is more difficult to break or force open; the DC to break it or pick any locks on it increases by 10.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "skills",
        "title": "Lock",
        "text": "Touched entryway is locked (+10 DC to break or pick; optional password suppresses 1 min; Release suppresses 10 min)."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "permanent"
    },
    "effects": {
      "notes": [
        "Locked entryway (+10 DC to break or pick; password within 5 ft suppresses 1 min; Release suppresses 10 min)"
      ]
    }
  },
  {
    "name": "Magnetic Field",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control",
      "Utility"
    ],
    "description": "You create a strong magnetic field around you in a 10-foot radius which moves with you, remaining centered on you. The field lasts for the power's duration.\n\nThe field has the following effects:\n- The area is difficult terrain for creatures other than you.\n- The attack rolls of ranged weapon attacks which deal kinetic, energy, or ion damage have disadvantage if the attacks pass in or out of the field.\n- Communications equipment cannot communicate into or out of the field.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "10-ft aura: difficult terrain for others; ranged kinetic/energy/ion attacks passing in/out have disadvantage; blocks comms"
      ]
    },
    "activeEffects": [
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Magnetic Field (10-ft aura): difficult terrain for others; ranged kinetic/energy/ion weapon attacks passing in/out have disadvantage; blocks comms"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Magnetic Hold",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Mobility"
    ],
    "description": "Until the power ends, one willing creature you touch gains the ability affix itself to and move along any metallic surface. It can move up, down, and across vertical surfaces and upside down along ceilings, all while leaving its hands free, at its normal walking speed.",
    "higherLevel": "",
    "effects": {
      "climbSpeed": "walk",
      "notes": [
        "Climb vertical/ceiling metallic surfaces hands-free at walking speed"
      ]
    },
    "activeEffects": [
      {
        "type": "speed",
        "mode": "climb",
        "equalsWalk": true
      },
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Magnetic Hold: walk along vertical metallic surfaces and ceilings hands-free at walking speed"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Mirror Image",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "1 minute",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "Three illusory duplicates of yourself appear in your space. Until the power ends, the duplicates move with you and mimic your actions, shifting position so it's impossible to track which image is real. You can use your action to dismiss the illusory duplicates.\n\nEach time a creature targets you with an attack during the power's duration, roll a d20 to determine whether the attack instead targets one of your duplicates.\n\nIf you have three duplicates, you must roll a 6 or higher to change the attack's target to a duplicate. With two duplicates, you must roll an 8 or higher. With one duplicate, you must roll an 11 or higher.\n\nA duplicate's AC equals 10 + your Dexterity modifier. If an attack hits a duplicate, the duplicate is destroyed. A duplicate can be destroyed only by an attack that hits it. It ignores all other damage and effects. The power ends when all three duplicates are destroyed.\n\nA creature is unaffected by this power if it can't see, if it relies on senses other than sight, such as blindsight, or if it can perceive illusions as false, as with truesight.",
    "higherLevel": "",
    "effects": {
      "charges": {
        "label": "Duplicates",
        "base": 3,
        "perTurn": false
      },
      "notes": [
        "3 illusory duplicates redirect incoming attacks (roll d20: 6+ / 8+ / 11+)"
      ]
    },
    "activeEffects": [
      {
        "type": "resourcePool",
        "id": "pw_mirror_image",
        "name": "Mirror Image Duplicates",
        "max": 3,
        "recharge": "trigger"
      },
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Mirror Image (1 minute): redirect attacks on d20 6+ (3 duplicates), 8+ (2), 11+ (1); duplicate AC = 10 + Dexterity modifier (blindsight/truesight unaffected)"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "minute"
    }
  },
  {
    "name": "Motivator Boost",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Mobility",
      "Utility"
    ],
    "description": "You imbue a willing droid with heightened speed and maneuverability. Until the power ends, the target's speed is doubled, it gains a +2 bonus to AC, and it has advantage on Dexterity saving throws. \n\n***Overcharge Tech.*** When you cast this power using a tech slot of 3rd level or higher, you can target one additional droid for each slot level above 2nd.",
    "higherLevel": "",
    "effects": {
      "acBonus": 2,
      "speedMultiplier": 2,
      "notes": [
        "Droid target: speed doubled, +2 AC, advantage on Dexterity saving throws (+1 droid/slot above 2nd)"
      ]
    },
    "activeEffects": [
      {
        "type": "speed",
        "mode": "walk",
        "multiplier": 2
      },
      {
        "type": "acBonus",
        "value": 2
      },
      {
        "type": "saveMod",
        "abilities": [
          "Dexterity"
        ],
        "mode": "advantage"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Overheat",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "Choose a manufactured metal object, such as a blaster or a suit of heavy or medium metal armor, that you can see within range. You cause the object to glow red-hot. Any creature in physical contact with the object takes 2d8 fire damage when you cast the power. Until the power ends, you can use a bonus action on each of your subsequent turns to cause this damage again.\n\nIf an object is held, worn, or integrated, and a creature takes the damage from it, the creature must succeed on a Constitution saving throw or drop the object if it can. If it doesn't—or can't—drop the object, it has disadvantage on attack rolls and ability checks until the start of your next turn.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 3rd level or higher, the damage increases by 1d8 for each slot level above 2nd.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "cadence": "oncePerTurn",
        "name": "Overheat Pulse",
        "summary": "Bonus action: deal 2d8 fire damage (+1d8/slot above 2nd) to creature in physical contact with heated metal; Constitution saving throw or drop object (disadvantage on attack rolls and ability checks until start of your next turn if held/worn/integrated)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 8,
          "flat": 0,
          "damageType": "fire",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 2,
            "stepLevels": 1,
            "perStepDice": 1
          },
          "label": "no save for damage; Constitution saving throw to avoid dropping/disadvantage"
        }
      ],
      "saveAbility": "Constitution"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Paralyze Humanoid",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "You emit a paralyzing dart at a humanoid that you can see within range. The target must succeed on a Constitution saving throw or be poisoned for the duration. While poisoned in this way, the target is paralyzed. At the end of each of its turns, the target can make another Constitution saving throw. On a success, the power ends on the target.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 3rd level or higher, you can target one additional humanoid for each slot level above 2nd. The humanoids must be within 30 feet of each other when you target them.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Poisoned",
        "Paralyzed"
      ],
      "notes": [
        "Debuff (humanoid): Poisoned and Paralyzed (Constitution saving throw at end of each turn)"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Constitution"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Constitution"
        },
        "endOnSuccess": true,
        "note": "Paralyzed humanoid repeats Constitution saving throw at the end of each of its turns, ending the power on a success."
      }
    ]
  },
  {
    "name": "Pyrotechnics",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Control",
      "Utility"
    ],
    "description": "Choose an area of unenhanced flame that you can see and that fits within a 5-foot cube within range. You can extinguish the fire in that area, and you create either fireworks or smoke when you do so.\n\n***Fireworks.*** The target explodes with a dazzling display of colors. Each creature within 10 feet of the target must succeed on a Constitution saving throw or become blinded until the end of your next turn.\n\n***Smoke.*** Thick black smoke spreads out from the target in a 20-foot radius, moving around corners. The area of the smoke is heavily obscured. The smoke persists for 1 minute or until a strong wind disperses it.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [],
      "saveAbility": "Constitution"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    },
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Blinded"
      ],
      "notes": [
        "Fireworks: creatures within 10 feet fail Constitution saving throw or are Blinded until the end of caster's next turn; Smoke: 20-foot radius heavily obscured for 1 minute (dispersed by strong wind)"
      ]
    }
  },
  {
    "name": "Release",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "Choose an object that you can see within range. The object can be a door, a box, a chest, a set of binders, a lock, or another object that contains a mundane or enhanced means that prevents access.\n\nA target that is held shut by a mundane lock or that is stuck or barred becomes unlocked, unstuck, or unbarred. If the object has multiple locks, only one of them is unlocked.\n\nIf you choose a target that is held shut with *lock*, that power is suppressed for 10 minutes, during which time the target can be opened and shut normally.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Shared Shielding",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "1 hour",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "This power wards a willing ally you touch and creates an energy link between you and the target until the power ends. While the target is within 60 feet of you, it gains a +1 bonus to AC and saving throws, and it has resistance to all damage. Also, each time it takes damage, you take the same amount of damage.\n\nThe power ends if you drop to 0 hit points or if you and the target become separated by more than 60 feet. It also ends if the power is cast again on either of the connected creatures. You can also dismiss the power as an action.",
    "higherLevel": "",
    "effects": {
      "acBonus": 1,
      "allSaveBonus": 1,
      "resistances": [
        "all"
      ],
      "notes": [
        "While within 60 ft of caster: +1 AC, +1 saving throws, resistance to all damage (caster takes matching damage)"
      ]
    },
    "activeEffects": [
      {
        "type": "acBonus",
        "value": 1
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "bonus",
        "value": 1
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "all"
      },
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Shared Shielding (1 hr, within 60 ft): caster takes equal damage whenever warded target takes damage"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "hour"
    }
  },
  {
    "name": "Shatter",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "A sudden loud ringing noise, painfully intense, erupts from a point of your choice within range. Each creature in a 10-foot-radius sphere centered on that point must make a Constitution saving throw. A creature takes 3d8 sonic damage on a failed save, or half as much damage on a successful one. A creature made of inorganic material such as stone, crystal, or metal has disadvantage on this saving throw.\n\nAn unenhanced object that isn't being worn or carried also takes the damage if it's in the power's area.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 3rd level or higher, the damage increases by 1d8 for each slot level above 2nd.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 3,
          "dieSize": 8,
          "flat": 0,
          "damageType": "sonic",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 2,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Shocking Ray",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You create three ionic rays and hurl them at targets within range. You can hurl them at one target or several. Make a ranged tech attack for each ray. On a hit, the target takes 2d4 ion damage.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 3rd level or higher, you create one additional ray for each slot level above 2nd.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 4,
          "flat": 0,
          "damageType": "ion",
          "label": "per ray (3 rays, +1 ray/slot above 2nd)"
        }
      ],
      "attackMode": "ranged",
      "attackKind": "tech"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Smuggle",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You dampen sound and light and dull the scent from creatures in your vicinity. For the duration, each creature you choose within 30 feet of you has a +10 bonus to Dexterity (Stealth) checks and can't be tracked except by enhanced means while within this radius. You can choose yourself as well. A creature that receives this bonus leaves behind no traces of its passage.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "+10 bonus to Dexterity (Stealth) checks; leaves no tracks"
      ]
    },
    "activeEffects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Stealth"
        ],
        "mode": "bonus",
        "value": 10
      },
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Smuggle (30-ft aura): cannot be tracked except by enhanced means; leave no traces"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Spectrum Discharge",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "Touch",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Utility"
    ],
    "description": "You touch a willing creature, granting it an elemental charge. Choose acid, cold, fire, lightning, poison or sonic. For the duration, a creature can use an action to expel energy of the chosen type in a 15-foot cone. Each creature in that area must make a Dexterity saving throw, taking 3d6 damage of the chosen type on a failed save, or half as much damage on a successful one.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 3rd level or higher, the damage increases by 1d6 for each slot level above 2nd.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "action",
        "cadence": "unlimited",
        "durationSpec": {
          "anchor": "instant"
        },
        "name": "Spectrum Discharge ($choice)",
        "summary": "Action: 15-ft cone Dexterity save for 3d6 $choice damage (+1d6/slot above 2nd, half on success)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 3,
          "dieSize": 6,
          "flat": 0,
          "damageType": "chosen",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 2,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "concentration",
      "value": 1,
      "unit": "minute"
    },
    "effects": {
      "choiceKind": "spectrumDischargeDamageType"
    }
  },
  {
    "name": "Toxin Purge",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "1 hour",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Healing",
      "Utility"
    ],
    "description": "You touch a creature. If it is poisoned or diseased, you neutralize the poison or disease. If more than one poison or disease afflicts the target, you neutralize one poison or disease that you know is present, or you neutralize one at random.\n\nFor the duration, the target has advantage on saving throws against being poisoned or diseased, and it has resistance to poison damage.",
    "higherLevel": "",
    "effects": {
      "resistances": [
        "poison"
      ],
      "notes": [
        "Cures 1 poison/disease; resistance to poison damage; advantage on saves vs poison and disease"
      ]
    },
    "activeEffects": [
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "poison"
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage",
        "condition": "against being poisoned or diseased"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "hour"
    }
  },
  {
    "name": "Translocate",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "Self",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Mobility"
    ],
    "description": "Your form shimmers in a holographic configuration, and then collapses. You teleport up to 30 feet to an unoccupied space that you can see.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Transposition",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "90 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Mobility",
      "Control"
    ],
    "description": "Another creature you can see within range has its form shimmer in a holographic configuration before collapsing. The target must succeed on a Constitution saving throw (the target can choose to fail), or the target is teleported to an unoccupied space of your choice that you can see within range. The chosen space must be on a surface or in a liquid that can support the target without the target having to squeeze.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 3rd level or higher, the range of the power increases by 30 feet for each slot level above 2nd.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [],
      "saveAbility": "Constitution"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Truth Serum",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "10 minutes",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control",
      "Utility"
    ],
    "description": "You administer a poison to a creature you touched that prevents it from telling lies. The creature touched must make a Constitution saving throw. On a success, nothing happens. On a failure, the creature can't speak a deliberate lie until the power ends.\n\nAn affected creature is aware of the power and can thus avoid answering questions to which it would normally respond with a lie. Such a creature can be evasive in its answers as long as it remains within the boundaries of the truth.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Constitution"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 10,
      "unit": "minute"
    },
    "effects": {
      "targetDebuff": true,
      "notes": [
        "Debuff (poison): target cannot speak a deliberate lie for 10 minutes (aware of effect and may be evasive)"
      ]
    }
  },
  {
    "name": "Tune-up",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Minute",
    "castingPeriodText": "10 minutes",
    "range": "30 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Healing"
    ],
    "description": "Up to six droids or constructs of your choice that you can see within range each regain hit points equal to 2d8 + your techcasting ability modifier.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 3rd level or higher, the healing increases by 1d8 for each slot level above 2nd.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": true,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "healing",
          "diceCount": 2,
          "dieSize": 8,
          "flat": 0,
          "damageType": "healing",
          "addCastingMod": true,
          "scaling": {
            "mode": "upcast",
            "baseLevel": 2,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ]
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Wire Tow",
    "type": "Tech",
    "level": 2,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You project a length of wire towards a foe to bring them within your grasp. Make a ranged tech attack against the target. On a hit, the target takes 2d10 kinetic damage, and you can pull it up to 25 feet closer to you. If you score a critical hit, the target is also knocked prone. If the target ends this movement within 5 feet of you and is no more than one size larger than you, the target is grappled by you for the duration.\n\nIf a creature you grapple with this power uses its action to escape, it must succeed on a Strength (Athletics) or Dexterity (Acrobatics) check against your tech save DC to do so.\n\nThis power ends if the attack misses or the grapple ends.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 3rd level or higher, the damage increases by 1d10 for each slot level above 2nd.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Wire Tow",
        "text": "Target pulled up to 25 ft (prone on crit); Grappled if ending within 5 ft and ≤1 size larger (Action Strength (Athletics) or Dexterity (Acrobatics) vs. tech save DC to escape)."
      }
    ],
    "combat": {
      "delivery": "attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 10,
          "flat": 0,
          "damageType": "kinetic",
          "label": "pull up to 25 ft; prone on crit; grappled within 5 ft",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 2,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "attackMode": "ranged",
      "attackKind": "tech"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "concentration"
    },
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Grappled"
      ],
      "notes": [
        "Debuff: Grappled if pulled within 5 ft (Action Strength (Athletics) or Dexterity (Acrobatics) vs. tech save DC)"
      ]
    }
  },
  {
    "name": "Autonomous Servant",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "Minute",
    "castingPeriodText": "1 minute",
    "range": "Touch",
    "duration": "or until the end of your next short or long rest; whichever happens first",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You touch one Tiny, unenhanced object that isn't attached to another object or a surface and isn't being carried by another creature. The target animates and gains little arms and legs, becoming a creature under your control until the power ends or the creature drops to 0 hit points. See the stat block for its statistics. \n\n___\n> ## Servant\n>*Tiny construct, unaligned*\n> ___\n> - **Armor Class** 15 (natural armor)\n> - **Hit Points** 10 (4d4)\n> - **Speed** 30 feet, climb 30 feet\n>___\n>|STR|DEX|CON|INT|WIS|CHA|\n>|:---:|:---:|:---:|:---:|:---:|:---:|\n>|4 (-3)|16 (+3)|10 (+0)|2 (-4)|10 (+0)|1 (-5)|\n>___\n> - **Damage Vulnerabilities** ion\n> - **Damage Resistances** necrotic, poison, psychic\n> - **Condition Immunities** charmed, deafened, exhaustion, poisoned\n> - **Senses** blindsight 60 feet (blind beyond this radius), passive Perception 10\n> - **Languages** —\n> ___\n> **Circuitry.** The construct has disadvantage on saving throws against effects that would deal ion or lightning damage.\n> ### Actions\n> ***Slam.*** *Melee Weapon Attack:* +4 to hit, reach 5 feet, one target. *Hit* 5 (1d4 + 3) kinetic damage.\n\nAs a bonus action, you can nonverbally command the creature if it is within 120 feet of you. (If you control multiple creatures with this power, you can command any or all of them at the same time, issuing the same command to each one.) You decide what action the creature will take and where it will move during its next turn, or you can issue a simple, general command, such as to fetch a code cylinder, stand watch, or stack some small objects. If you issue no commands, the servant does nothing other than defend itself against hostile creatures. Once given an order, the servant continues to follow that order until its task is complete.\n\nWhen the creature drops to 0 hit points, it reverts to its original form, and any remaining damage carries over to that form.\n\nThe creature is considered a valid target for the *tracker droid interface* power.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 4th level or higher, you can animate two additional objects for each slot level above 3rd.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "companionGrant",
        "kind": "droid",
        "name": "Autonomous Servant",
        "scalingNote": "AC 15, HP 10 (4d4), Speed 30 ft / Climb 30 ft, Blindsight 60 ft; bonus action command within 120 ft (+2 objects/slot above 3rd)."
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Command Autonomous Servant",
        "cadence": "oncePerTurn",
        "durationSpec": {
          "anchor": "instant"
        },
        "summary": "Nonverbally command your Autonomous Servant(s) within 120 ft (action and movement for next turn, or a general task)."
      }
    ],
    "combat": {
      "delivery": "weapon_attack",
      "hasSave": false,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 3,
          "damageType": "kinetic",
          "label": "Servant Slam (+4 to hit)"
        }
      ],
      "attackMode": "melee",
      "attackKind": "weapon"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "untilShortOrLongRest"
    }
  },
  {
    "name": "Bestow Virus",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control",
      "Damage"
    ],
    "description": "You touch a droid, construct, or a creature with a tech focus, and it must succeed on an Intelligence saving throw or receive a tech-based curse for the duration of the power. When you cast this power, choose the nature of the curse from the following options:\n- Choose one ability score. While cursed, the target has disadvantage on ability checks and saving throws made with that ability score.\n- While cursed, the target has disadvantage on attack rolls against you.\n- While cursed, the target must make an Intelligence saving throw at the start of each of its turns. If it fails, it wastes its action that turn doing nothing.\n- While the target is cursed, your attacks and powers deal an extra 1d8 lightning damage to the target.\n\nA *remove virus* power ends this effect. At the GM's discretion, you may choose an alternative curse effect, but it should be no more powerful than those described above. The GM has final say on such a curse's effect.\n\n**Overcharge Tech.** If you cast this power using a tech slot of 4th level or higher, the duration is concentration, up to 10 minutes. If you use a tech slot of 5th level or higher, the duration is 8 hours. If you use a tech slot of 7th level or higher, the duration is 24 hours. If you use a 9th-level tech slot, the power lasts until it is dispelled. Using a tech slot of 5th level or higher grants a duration that doesn't require concentration.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "choiceKind": "bestowVirus",
      "notes": [
        "Debuff (droid, construct, or creature with a tech focus): chosen virus effect (disadvantage on chosen ability checks and saving throws, attack disadvantage against caster, Intelligence saving throw at start of turn or lose action, or +1d8 lightning from caster's attacks and powers; 5th-level+ slot removes concentration)"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 8,
          "flat": 0,
          "damageType": "lightning",
          "label": "extra damage if +1d8 lightning virus chosen"
        }
      ],
      "saveAbility": "Intelligence",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "prompt",
        "save": {
          "ability": "Intelligence"
        },
        "note": "If the lose-action virus was chosen, the afflicted target makes an Intelligence saving throw at the start of each of its turns or wastes its action doing nothing."
      }
    ]
  },
  {
    "name": "Cryogenic Suspension",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "Choose up to six creatures of your choice in a 40-foot cube within range. Each target must succeed on a Constitution saving throw or be affected by this power for the duration.\n\nAn affected target gains 1 slowed level, it takes a -2 penalty to AC and Dexterity saving throws, and it can't use reactions. On its turn, it can use either an action or a bonus action, not both. Regardless of the creature's abilities or items, it can't make more than one melee or ranged attack during its turn.\n\nIf the creature attempts to cast a power with a casting time of 1 action, roll a d20. On an 11 or higher, the power doesn't take effect until the creature's next turn, and the creature must use its action on that turn to complete the power. If it can't, the power is wasted.\t\n\nA creature affected by this power makes another Constitution saving throw at the end of its turn. On a successful save, the effect ends for it.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "slowedLevels": 1,
      "acBonus": -2,
      "dexSaveBonus": -2,
      "noReactions": true,
      "notes": [
        "Debuff: 1 slowed level, −2 AC, −2 Dexterity saving throws, no reactions, action or bonus action (not both), max 1 weapon attack per turn, 1-action powers delayed on d20 11+ (Constitution saving throw at end of turn)"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Constitution"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Constitution"
        },
        "endOnSuccess": true,
        "note": "Affected creature repeats Constitution saving throw at the end of its turn, ending the effect on itself on a success."
      }
    ]
  },
  {
    "name": "Debilitating Gas",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "90 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "You create a 20-foot-radius sphere of gas centered on a point. The cloud spreads around corners and its area is heavily obscured. It lingers in the air for the duration.\n\nEach creature completely in the cloud at the start of its turn must make a Constitution save against poison. On a failure, the creature does nothing that turn. Creatures that don't need to breathe or are immune to poison automatically succeed.\n\nA wind of 10mph disperses the cloud after 4 rounds. A wind of 20mph disperses it after 1 round.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Constitution"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "prompt",
        "inArea": true,
        "save": {
          "ability": "Constitution"
        },
        "note": "Creature completely in the 20-foot-radius gas cloud at the start of its turn makes a Constitution saving throw against poison or does nothing that turn (creatures that do not breathe or are immune to poison automatically succeed)."
      }
    ]
  },
  {
    "name": "Destroy Tech",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "Make a ranged tech attack against a creature within range. On a hit, the target takes 4d8 ion damage. Additionally, if the target has tech points, it must make an Intelligence saving throw. On a failed save, it loses 5 tech points, as though it expended a tech slot.\n\n***Overcharge Tech.*** When you cast this power with a tech slot of 4th level or higher, the ion damage increases by 1d8, and the amount of tech points lost increases by 1 for each slot level above 3rd.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "attack",
      "hasSave": true,
      "hasAttack": true,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 4,
          "dieSize": 8,
          "flat": 0,
          "damageType": "ion",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 3,
            "stepLevels": 1,
            "perStepDice": 1
          }
        },
        {
          "kind": "penalty",
          "diceCount": 0,
          "dieSize": 0,
          "flat": 5,
          "damageType": "tech points lost",
          "label": "if target has tech points (Intelligence save)",
          "scaling": {
            "mode": "upcast_flat",
            "baseLevel": 3,
            "stepLevels": 1,
            "perStepFlat": 1
          }
        }
      ],
      "saveAbility": "Intelligence",
      "saveEffect": "none",
      "attackMode": "ranged",
      "attackKind": "tech"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Diminish Tech",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Control",
      "Utility"
    ],
    "description": "Choose one creature, object, or tech effect within range. Any tech power of 3rd level or lower on the target ends. For each tech power of 4th level or higher on the target, make an ability check using your techcasting ability. The DC equals 10 + the power's level. On a success, the power ends.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 4th level or higher, you automatically end the effects of a tech power on the target if the power's level is equal to or less than the level of the tech slot you used.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Enhance Weapon",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Utility"
    ],
    "description": "An unenhanced weapon you touch becomes an enhanced weapon. Choose one of these damage types: acid, cold, energy, fire, ion, kinetic, or lightning. For the duration, an unenhanced weapon you touch has a +1 to attack rolls and deals an extra 1d4 damage of the chosen type.\n\n***Overcharge Tech.*** When you cast this power using a 5th or 6th level tech slot, the bonus to attack rolls increases to +2 and the extra damage increases to 2d4. When you use a slot of 7th level or higher, the bonus increases to +3 and the extra damage increases to 3d4.",
    "higherLevel": "",
    "effects": {
      "choiceKind": "enhanceWeaponDamageType",
      "weaponAttackBonus": 1,
      "upcastWeaponBonus": {
        "baseLevel": 3,
        "steps": [
          [
            3,
            1
          ],
          [
            5,
            2
          ],
          [
            7,
            3
          ]
        ]
      },
      "notes": [
        "+1/+2/+3 attack and +1d4/+2d4/+3d4 chosen damage type on unenhanced weapon (3rd/5th/7th level)"
      ]
    },
    "activeEffects": [
      {
        "type": "attackDamageMod",
        "scope": "weapon",
        "attackBonus": 1,
        "extraDice": "1d4 $choice",
        "upcastSteps": [
          [
            3,
            1
          ],
          [
            5,
            2
          ],
          [
            7,
            3
          ]
        ],
        "upcastExtraDiceSize": 4
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 0,
          "damageType": "chosen",
          "label": "extra weapon damage (+1/+2/+3 attack at L3/L5/L7)",
          "scaling": {
            "mode": "upcast_tiers",
            "tiers": [
              [
                3,
                1
              ],
              [
                5,
                2
              ],
              [
                7,
                3
              ]
            ]
          }
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Explosion",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "150 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You create an explosion at a point within range. Each creature in a 20-foot-radius sphere centered on that point must make a Dexterity saving throw. A target takes 8d6 fire damage on a failed save, or half as much damage on a successful one.\n\nThe fire spreads around corners. It ignites flammable objects in the area that aren't being worn or carried.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 4th level or higher, the damage increases by 1d6 for each slot level above 3rd.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 8,
          "dieSize": 6,
          "flat": 0,
          "damageType": "fire",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 3,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Fabricate Trap",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "Hour",
    "castingPeriodText": "1 hour",
    "range": "Touch",
    "duration": "Until dispelled or triggered",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "When you cast this power, you create a trap that will later trigger in response to a certain condition. You must attach it either to a surface (such as a table or a section of floor or wall) or within an object that can be closed or turned on (such as a book, door, or computer terminal) to conceal the trap. The trap can cover an area no larger than 10 feet in diameter. At the GM's discretion, certain actions may cause the trap to break or be rendered inoperative.\n\nThe trap is well disguised, and generally and requires a successful Intelligence (Investigation) check against your tech save DC to be found.\n\nYou decide what triggers the trap when you cast the power, such as entering a certain area or powering on the object. You can further refine the trigger so the trap activates only under certain circumstances or according to physical characteristics (such as height or weight) or creature kind (for example, the trap could be set to go off only droids or gungans). You can also set conditions for creatures that don't trigger the trap, such as those who say a certain password.\n\nYou may only have one instance of this trap active at a time. If you cast another trap before the previous one is triggered, the other trap becomes inert.\n\nWhen you create the trap, choose an explosive trap or a power trap:\n\n***Explosive Trap.*** When triggered, the trap erupts in a 20-foot-radius sphere centered on the trap. The explosion spreads around corners. Each creature in the area must make a Dexterity saving throw. A creature takes 5d8 acid, cold, fire, lightning, or sonic damage on a failed saving throw (your choice when you create the trap), or half as much damage on a successful one.\n\n***Power Trap.*** You can store a prepared tech power of 3rd level or lower in the trap by casting it as part of creating the trap. The trap must target a single creature or an area. The power being stored has no immediate effect when cast in this way. When the trap is triggered, the stored power is cast. If the trap has a target, it targets the creature that triggered the trap. If the power affects an area, the area is centered on that creature. If the power requires concentration, it lasts until the end of its full duration.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 4th level or higher, the damage of an explosive trap increases by 1d8 for each slot level above 3rd. If you create a power trap, you can store any power of up to the same level as the slot you use for this power.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 5,
          "dieSize": 8,
          "flat": 0,
          "damageType": "chosen",
          "label": "explosive trap",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 3,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "onUse"
    }
  },
  {
    "name": "Greater Hologram",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You create an image no larger than a 20 foot cube. It appears at a spot you can see and lasts for the duration. It seems completely real, sounds and other sensory effects included. You can't create a sensory effect strong enough to cause damage or a condition.\n\nAs long as you are within range of the illusion, you can use your action to make the image to move to any other spot within range. As the image changes location, you can alter it so that its movements appear natural for the image.\n\nPhysical interaction with the image reveals it as an illusion. A creature can use its action to determine that it's an illusion with a successful Investigation check. If a creature learns it's an illusion, it can see through the image, and the other sensory qualities become faint to it.\n\n***Overcharge Tech.*** The power lasts until dispelled without requiring concentration if cast at 6th-level or higher.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Move Greater Hologram",
        "cadence": "oncePerTurn",
        "durationSpec": {
          "anchor": "instant"
        },
        "summary": "Move the 20-foot cube illusion to another spot within 120 feet and alter its movements to appear natural."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "effects": {
      "notes": [
        "20-foot cube sensory illusion (physical interaction or Intelligence (Investigation) check reveals it); cast at 6th level or higher lasts until dispelled without concentration"
      ]
    }
  },
  {
    "name": "Greater Light",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "1 hour",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "A 60-foot-radius sphere of light spreads from a point you choose. The sphere is bright light and sheds dim light for an additional 60 feet.\n\nIf you chose an object you are holding or one that isn't being worn or carried, the light shines from and moves with the object. Completely covering the object with something opaque blocks the light.\n\nIf any of this power's area overlaps with enhanced darkness made by a power of 3rd level or lower, the darkness is dispelled.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Greater Light",
        "text": "60-ft-radius bright light (+60 ft dim light); dispels overlapping enhanced darkness made by a power of 3rd level or lower."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "hour"
    },
    "effects": {
      "notes": [
        "60-ft bright light + 60-ft dim light; dispels enhanced darkness of 3rd level or lower"
      ]
    }
  },
  {
    "name": "Greater Translation Program",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "1 hour",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "This power grants the creature you touch the ability to understand any spoken registered language it hears. Moreover, when the target speaks, any creature that knows at least one registered language and can hear the target understands what it says.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "skills",
        "title": "Greater Translation Program",
        "text": "Understand any spoken registered language and be understood by any listener who knows a registered language."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "hour"
    }
  },
  {
    "name": "Instant Translocation",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "Reaction",
    "castingPeriodText": "1 reaction, which you take when you are hit by an attack",
    "range": "Self",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Mobility",
      "Utility"
    ],
    "description": "Your form shimmers in a holographic configuration and collapses as an attack begins to hit you. You have a +5 bonus to AC against the triggering attack. As part of the same reaction, you can then teleport to an unoccupied space within 30 feet of you, and can make one weapon attack with advantage against the attacker.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 4th level or higher, the maximum teleport distance increases by 10 for each slot level above 3rd.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": []
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "instant"
    },
    "reactionKind": "standard"
  },
  {
    "name": "Invisibility to Cameras",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "10 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "Up to four creatures of your choice become undetectable to electronic sensors and cameras. Anything the target is wearing or carrying is also undetectable, so long as it's on the target's person. The target is still visible to regular vision.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Invisibility to Cameras: undetectable to electronic sensors and cameras (still visible to regular vision)"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration",
      "value": 1,
      "unit": "minute"
    }
  },
  {
    "name": "Kolto Cloud",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Healing"
    ],
    "description": "As you expel kolto, up to six creatures of your choice that you can see within range regain hit points equal to 1d4 + your techcasting ability modifier. This power has no effect on droids or constructs.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 4th level or higher, the healing increases by 1d4 for each slot level above 3rd.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": true,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "healing",
          "diceCount": 1,
          "dieSize": 4,
          "flat": 0,
          "damageType": "healing",
          "addCastingMod": true,
          "scaling": {
            "mode": "upcast",
            "baseLevel": 3,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Mutate/Augment",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility",
      "Mobility"
    ],
    "description": "You alter your body with tech, temporarily gaining new properties which last for the duration. You can select three of the following properties. You cannot select a property more than once, unless that property says otherwise.\n- Your body becomes more flexible. You have advantage on ability checks and saving throws against effects that would grapple or restrain you, and your movement is unaffected by difficult terrain or squeezing.\n- You grow one additional appendage. This appendage serves as an arm and a hand, though it can take the shape of a limb, tentacle, or similar appendage. You can select this property twice to grow a maximum number of two appendages. You can only gain the benefit of items held by two of your arms at any given time, and once per round you can switch which arms you are benefiting from (no action required).\n- You sprout antennae that give you tremorsense out to a range of 30 feet.\n- You extend the length of your limbs. When you make a melee attack or attempt to grapple, shove, or trip a creature on your turn, your reach for it is 5 feet greater than normal.\n- You gain a burrowing speed equal to your walking speed.\n- Your flesh hardens. Your AC can't be less than 16, regardless of what kind of armor you're wearing.\n- You can gain the benefits of any one option of the _alter self_ power. You can select this property multiple times to gain the benefits of multiple options of the _alter self_ power, choosing a different option each time.\n- You gain the effect of the _magnetic hold_ power, but you can affix to and move along any surface, instead of only metallic surfaces. You have a climbing speed equal to your walking speed.\n- You can gain any one effect of the _force enlightenment_ power.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 4th level or higher, you can select an additional property for each slot level above 3rd.",
    "higherLevel": "",
    "effects": {
      "choiceKind": "mutateAugment",
      "notes": [
        "Select 3 properties (+1/slot above 3rd): Hardened Flesh (AC ≥16), Additional Appendage (extra arm, switch 1/round), Tremorsense 30 ft, Burrow, Climb (any surface), +5 ft Reach, Flexible, Alter Self, or Force Enlightenment."
      ]
    },
    "activeEffects": [
      {
        "type": "acFormula",
        "label": "Hardened Flesh (AC 16)",
        "base": 16,
        "abilities": [],
        "requiresUnarmored": false,
        "when": {
          "choicePrefix": "Hardened Flesh"
        }
      },
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Mutate/Augment (Additional Appendage): extra arm/hand; benefit from items held by two arms at a time and switch once per round (no action)",
        "when": {
          "choicePrefix": "Additional Appendage"
        }
      },
      {
        "type": "sense",
        "kind": "tremorsense",
        "range": 30,
        "when": {
          "choicePrefix": "Tremorsense"
        }
      },
      {
        "type": "speed",
        "mode": "burrow",
        "equalsWalk": true,
        "when": {
          "choicePrefix": "Burrow Speed"
        }
      },
      {
        "type": "speed",
        "mode": "climb",
        "equalsWalk": true,
        "when": {
          "choicePrefix": "Climb Speed"
        }
      },
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Mutate/Augment (Magnetic Hold): affix to and move along any surface",
        "when": {
          "choicePrefix": "Climb Speed"
        }
      },
      {
        "type": "weaponRule",
        "kind": "reach",
        "params": {
          "name": "+5 ft melee reach on turn (Mutate/Augment)"
        },
        "when": {
          "choicePrefix": "Reach"
        }
      },
      {
        "type": "conditionalCheckMod",
        "skills": "all",
        "mode": "advantage",
        "condition": "against effects that would grapple or restrain you",
        "when": {
          "choicePrefix": "Flexible"
        }
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage",
        "condition": "against effects that would grapple or restrain you",
        "when": {
          "choicePrefix": "Flexible"
        }
      },
      {
        "type": "speed",
        "mode": "walk",
        "ignoreDifficultTerrain": true,
        "when": {
          "choicePrefix": "Flexible"
        }
      },
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Mutate/Augment (Flexible): movement is unaffected by squeezing",
        "when": {
          "choicePrefix": "Flexible"
        }
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "concentration",
      "value": 10,
      "unit": "minute"
    }
  },
  {
    "name": "Protection from Energy",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "For the duration, the willing creature you touch has resistance to one damage type of your choice: acid, cold, fire, lightning, or sonic.",
    "higherLevel": "",
    "effects": {
      "choiceKind": "energyDamageType",
      "notes": [
        "Resistance to one chosen damage type (acid, cold, fire, lightning, or sonic)"
      ]
    },
    "activeEffects": [
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "$choice",
        "when": {
          "hasChoice": true
        }
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Read Memory",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "10 feet",
    "duration": "10 minutes",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You read the memory of an incapacitated droid or construct within range. The target must have its memory core (and/or other appropriate components) intact.\n\nUntil the power ends, you can ask up to five questions. Depending on what it would know or has witnessed, the target provides visual, audio, or text-based data in response. The target can't provide new information, and can't speculate about future events.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 10,
      "unit": "minute"
    },
    "effects": {
      "notes": [
        "Ask an incapacitated droid or construct with an intact memory core up to 5 questions over 10 minutes; cannot provide new information or speculate about future events"
      ]
    }
  },
  {
    "name": "Remove Virus",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Healing",
      "Utility"
    ],
    "description": "At your touch, all tech-based curses affecting one creature or object end. If the object is a cursed enhanced item, its curse remains, but the power breaks its owner's attunement to the object so it can be removed or discarded.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Sabotage Charges",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You create six tiny sabotage charges that last for the power's duration. When you cast the power, and as a bonus action on subsequent turns, you can hurl up to two of the charges to points you choose within 120 feet. Each charge explodes if it reaches the point or hits a solid surface. Each creature within 5 feet of the explosion must make a Dexterity save. The explosion deals 2d6 fire damage on a failure, or half damage on a success.\n\n***Overcharge Tech.*** The number of charges created increases by two for each slot level above 3rd.",
    "higherLevel": "",
    "effects": {
      "charges": {
        "label": "Sabotage charges",
        "base": 6,
        "upcastEvery": 1,
        "upcastStart": 4,
        "upcastAmount": 2,
        "perTurn": false
      },
      "notes": [
        "Hurl up to 2 charges on cast and as a bonus action within 120 feet (5-foot radius, Dexterity saving throw for 2d6 fire damage, half on success; 6 charges, +2 per slot above 3rd)"
      ]
    },
    "activeEffects": [
      {
        "type": "resourcePool",
        "id": "pw_sabotage_charges",
        "name": "Sabotage Charges",
        "max": 6,
        "recharge": "trigger"
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Hurl Sabotage Charges",
        "cadence": "oncePerTurn",
        "durationSpec": {
          "anchor": "instant"
        },
        "summary": "Hurl up to 2 tiny charges within 120 feet (5-foot radius, Dexterity saving throw or 2d6 fire damage, half on success; 6 charges, +2 per slot above 3rd)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 6,
          "flat": 0,
          "damageType": "fire",
          "label": "per charge (5-ft radius; 6 charges, +2/slot)"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Scramble Interface",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "You choose one droid or construct you can see within range and scramble its ability to differentiate targets. The target must make an Intelligence saving throw. If the construct has the 'Piloted' trait, and has a pilot controlling it that is not incapacitated, it gains a bonus to the saving throw equal to the pilot's Intelligence modifier. On a failed save, the target loses the ability to distinguish friend from foe, regarding all creatures it can see as enemies until the power ends. Each time the target takes damage, it can repeat the saving throw, ending the effect on itself on a success.\n\nWhenever the affected creature chooses another creature as a target, it must choose the target at random from among the creatures it can see within range of the attack, power, or other ability it's using. If an enemy provokes an opportunity attack from the affected creature, the creature must make that attack if it is able to.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Intelligence"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "effects": {
      "targetDebuff": true,
      "notes": [
        "Debuff (droid/construct): regards all seen creatures as enemies, targets at random, and must make opportunity attacks when able (repeats Intelligence saving throw each time it takes damage; Piloted constructs add pilot's Intelligence modifier)"
      ]
    }
  },
  {
    "name": "Sending",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Unlimited",
    "duration": "1 round",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You send a short message of twenty-five words or less to a creature with which you are familiar that possesses a commlink. The creature hears the message, recognizes you as the sender if it knows you, and can answer in a like manner immediately. \n\nYou can send the message across any distance and even to other planets, but if the target is on a different planet than you, there is a 5 percent chance that the message doesn't arrive.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "round"
    }
  },
  {
    "name": "Slow-Release Medpac",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (30-foot radius)",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Healing"
    ],
    "description": "Kolto energy radiates from you in an aura with a 30-foot radius. Until the power ends, the aura moves with you, centered on you. You can use a bonus action to cause one creature in the aura (including you) to regain 2d6 hit points. This power has no effect on droids or constructs.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "30-ft aura: bonus action to restore 2d6 HP to one creature in aura"
      ]
    },
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Slow-Release Medpac Heal",
        "summary": "Restore 2d6 HP to one living creature within your 30-foot aura (no effect on droids or constructs).",
        "cadence": "oncePerTurn",
        "durationSpec": {
          "anchor": "instant"
        }
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": true,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [
        {
          "kind": "healing",
          "diceCount": 2,
          "dieSize": 6,
          "flat": 0,
          "damageType": "healing",
          "label": "bonus action/turn"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Tactical Advantage",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Mobility",
      "Utility"
    ],
    "description": "Choose a willing creature that you can see within range. Until the power ends, the target's speed is doubled, it gains a +2 bonus to AC, it has advantage on Dexterity saving throws, and it gains an additional action on each of its turns. That action can be used only to take the Attack (one weapon attack only), Dash, Disengage, Hide, or Use an Object action.\n\nWhen the power ends, the target can't move or take actions until after its next turn, as a wave of lethargy sweeps over it.",
    "higherLevel": "",
    "effects": {
      "acBonus": 2,
      "speedMultiplier": 2,
      "notes": [
        "Additional action (Attack 1, Dash, Disengage, Hide, Use an Object)"
      ]
    },
    "activeEffects": [
      {
        "type": "speed",
        "mode": "walk",
        "multiplier": 2
      },
      {
        "type": "acBonus",
        "value": 2
      },
      {
        "type": "saveMod",
        "abilities": [
          "Dexterity"
        ],
        "mode": "advantage"
      },
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "text": "Gain an additional action each turn (Attack [1 weapon attack], Dash, Disengage, Hide, or Use an Object). Wave of lethargy when power ends."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration",
      "value": 1,
      "unit": "minute"
    }
  },
  {
    "name": "Tech Override",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "Reaction",
    "castingPeriodText": "1 reaction, which you take when you see a creature within 60 feet of you casting a tech power",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Control",
      "Utility"
    ],
    "description": "You attempt to interrupt a creature in the process of casting a tech power. If the creature is casting a power of 3rd level or lower, its power fails and has no effect. If it is casting a power of 4th level or higher, make an ability check using your techcasting ability. The DC equals 10 + the power's level. On a success, the creature's power fails and has no effect.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 4th level or higher, the interrupted power has no effect if its level is less than or equal to the level of the tech slot you used.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    },
    "reactionKind": "standard"
  },
  {
    "name": "Tonal Translocate",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "90 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Mobility",
      "Damage"
    ],
    "description": "You teleport yourself to an unoccupied space you can see within range. Immediately after you disappear, a thunderous boom sounds, and each creature within 10 feet of the space you left must make a Constitution saving throw, taking 3d10 sonic damage on a failed save, or half as much damage on a successful one. The blast can be heard from up to 300 feet away.\n\nYou can bring along objects as long as their weight doesn't exceed what you can carry. You can also teleport one willing creature of your size or smaller who is carrying gear up to its carrying capacity. The creature must be within 5 feet of you when you cast this power, and there must be an unoccupied space within 5 feet of your destination space for the creature to appear in; otherwise, the creature is left behind.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 4th level or higher, the damage increases by 1d10 for each slot level above 3rd.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 3,
          "dieSize": 10,
          "flat": 0,
          "damageType": "sonic",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 3,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Vertical Maneuvering",
    "type": "Tech",
    "level": 3,
    "alignment": "",
    "castingPeriod": "Reaction",
    "castingPeriodText": "1 action; or 1 reaction, which you take when you are falling and within 30 feet of a solid surface",
    "range": "Self",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Mobility",
      "Utility"
    ],
    "description": "If you cast this power as a reaction, your fall is stopped, and you remain aloft. For the duration, as long as you are within 30 feet of a solid surface, you have a flying speed of 40 feet. In addition, you can't be knocked prone, and you have advantage on saving throws made against effects that would push you or pull you. When the power ends, you are gently lowered to the ground, if you are within 30 feet of it.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "Flying speed 40 ft while within 30 ft of a solid surface; cannot be knocked prone; advantage on saves vs. push/pull; gently lowered when power ends"
      ]
    },
    "activeEffects": [
      {
        "type": "speed",
        "mode": "fly",
        "base": 40,
        "condition": "within 30 ft of a solid surface"
      },
      {
        "type": "conditionImmunity",
        "condition": "Prone"
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage",
        "condition": "against effects that would push or pull you"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration",
      "value": 1,
      "unit": "hour"
    },
    "reactionKind": "standard"
  },
  {
    "name": "Ballistic Shield",
    "type": "Tech",
    "level": 4,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "A flickering blue shield surrounds your body. Until the power ends, you have resistance to kinetic, energy, and ion damage.",
    "higherLevel": "",
    "effects": {
      "resistances": [
        "kinetic",
        "energy",
        "ion"
      ]
    },
    "activeEffects": [
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "kinetic"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "energy"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "ion"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Cloaking Screen",
    "type": "Tech",
    "level": 4,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You or a creature you touch becomes invisible until the power ends. Anything the target is wearing or carrying is invisible as long as it is on the target's person.",
    "higherLevel": "",
    "effects": {
      "appliesConditions": [
        "Invisible"
      ],
      "notes": [
        "Invisible for up to 1 minute even when attacking or casting"
      ]
    },
    "activeEffects": [
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Invisible (you and carried gear) until power ends"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration",
      "value": 1,
      "unit": "minute"
    }
  },
  {
    "name": "Corrosive Sphere",
    "type": "Tech",
    "level": 4,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "150 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You create a globule of acid and hurl it at a point within range, where it explodes in a 20-foot-radius sphere. Each creature in that area must make a Dexterity saving throw. On a failed save, a creature takes 10d4 acid damage and another 5d4 acid damage at the end of its next turn. On a successful save, a creature takes half the initial damage and no damage at the end of its next turn.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 5th level or higher, the initial damage increases by 2d4 for each slot level above 4th.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 10,
          "dieSize": 4,
          "flat": 0,
          "damageType": "acid",
          "label": "initial",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 4,
            "stepLevels": 1,
            "perStepDice": 2
          }
        },
        {
          "kind": "damage",
          "diceCount": 5,
          "dieSize": 4,
          "flat": 0,
          "damageType": "acid",
          "label": "end of target's next turn (failed save)"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "damage",
        "formula": "5d4",
        "note": "Failed Dexterity save: takes 5d4 acid damage at the end of its next turn."
      }
    ]
  },
  {
    "name": "Cryogenic Storm",
    "type": "Tech",
    "level": 4,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "A storm of cryogenic energy encompasses the ground in a 20-foot-radius, 40-foot-high cylinder centered on a point within range. Each creature in the cylinder must make a Dexterity saving throw. A creature takes 2d8 kinetic damage and 4d6 cold damage on a failed save, or half as much damage on a successful one.\n\nThe storm's area of effect becomes difficult terrain until the end of your next turn.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 5th level or higher, the kinetic damage increases by 1d8 for each slot level above 4th.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 8,
          "flat": 0,
          "damageType": "kinetic",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 4,
            "stepLevels": 1,
            "perStepDice": 1
          }
        },
        {
          "kind": "damage",
          "diceCount": 4,
          "dieSize": 6,
          "flat": 0,
          "damageType": "cold"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Defibrillate",
    "type": "Tech",
    "level": 4,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Healing"
    ],
    "description": "You touch a creature that has died within the last minute and administer a shock to restore it to life. That creature returns to life with 1 hit point. This power can't return to life a creature that has died of old age, nor can it restore any missing body parts. If the creature is lacking body parts or organs integral for its survival—its head, for instance—the power automatically fails. Once this power has restored a creature to life, it cannot benefit from this power again until it finishes a short or long rest.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Elemental Accelerant",
    "type": "Tech",
    "level": 4,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "90 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "Choose one creature you can see and one damage type: acid, cold, fire, lightning, or sonic. The target must make a Constitution saving throw. If it fails, the first time on each turn when it takes damage of the chosen type, it takes an extra 2d6 damage of it. The target also loses resistance to the type until the power ends.\n\n***Overcharge Tech.*** You can target one additional creature for each slot level above 4th. The creatures must be within 30 feet of each other when you target them.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "choiceKind": "energyDamageType",
      "removesChosenResistance": true,
      "notes": [
        "Debuff: loses resistance to chosen damage type and takes +2d6 damage of that type the first time it takes that damage each turn"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 2,
          "dieSize": 6,
          "flat": 0,
          "damageType": "chosen",
          "label": "extra damage (first time each turn)"
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Fabricate",
    "type": "Tech",
    "level": 4,
    "alignment": "",
    "castingPeriod": "Minute",
    "castingPeriodText": "10 minutes",
    "range": "10 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You convert raw materials into products of the same material.\nFor example, you can fabricate a wooden bridge from a clump of trees, a rope from a patch of hemp, and clothes from bantha hide.\n\nChoose raw materials that you can see within range. You can fabricate a Large or smaller object (contained within a 10-foot cube, or eight connected 5-foot cubes), given a sufficient quantity of raw material. If you are working with metal, stone, or another mineral substance, however, the fabricated object can be no larger than Medium (contained within a single 5-foot cube). The quality of objects made by the power is commensurate with the quality of the raw materials.\n\nCreatures or enhanced items can't be created by this power. You also can't use it to create items that ordinarily require a high degree of craftsmanship, such as jewelry, weapons, glass, or armor, unless you have proficiency with the type of tool used to craft such objects.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Holding Cell",
    "type": "Tech",
    "level": 4,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "A sphere of shimmering energy springs into being and encloses a creature or object of Large size or smaller within range. An unwilling creature must make a Dexterity saving throw. On a failed save, the creature is enclosed for the duration.\n\nNothing—not physical objects, energy, or other power effects—can pass through the barrier, in or out, though a creature in the sphere can breathe. The sphere is immune to all damage, and a creature or object inside can't be damaged by attacks or effects originating from outside, nor can a creature inside the sphere damage anything outside it.\n\nThe sphere is weightless and just large enough to contain the creature or object inside. An enclosed creature can use its action to push against the sphere's walls and thus roll the sphere at up to half the creature's speed. Similarly, the globe can be picked up and moved by other creatures.\n\nA disintegrate power targeting the globe destroys it without harming anything inside it.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Dexterity"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "effects": {
      "targetDebuff": true,
      "notes": [
        "Enclosed in weightless shimmering sphere (nothing passes in or out; sphere immune to damage; action to roll at up to half speed; destroyed by Disintegrate)"
      ]
    }
  },
  {
    "name": "Illusory Terrain",
    "type": "Tech",
    "level": 4,
    "alignment": "",
    "castingPeriod": "Minute",
    "castingPeriodText": "10 minutes",
    "range": "300 feet",
    "duration": "24 hours",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You make terrain in a 150-foot cube in range look, sound, and smell like some other sort of terrain. \n\nThe tactile characteristics of the terrain are unchanged, so creatures entering the area are likely to see through the illusion. If the difference isn't obvious by touch, a creature carefully examining the illusion can attempt an Intelligence (Investigation) check against your tech save DC to disbelieve it. A creature who discerns the illusion for what it is, sees it as a vague image superimposed on the terrain.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 24,
      "unit": "hour"
    }
  },
  {
    "name": "Kolto Reserve",
    "type": "Tech",
    "level": 4,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "or until the end of your next short or long rest; whichever happens first",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Healing",
      "Utility"
    ],
    "description": "You touch a creature and grant it a small reserve of kolto. The first time the target would drop to 0 hit points as a result of taking damage, the target instead drops to 1 hit point, and the power ends. If the power is still in effect when the target is subjected to an effect that would kill it instantaneously without dealing damage, that effect is instead negated against the target, and the powers ends. This power has no effect on droids or constructs.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "Prevents dropping to 0 HP once (drops to 1 HP instead)"
      ]
    },
    "activeEffects": [
      {
        "type": "resourcePool",
        "id": "pw_kolto_reserve",
        "name": "Kolto Reserve",
        "max": 1,
        "recharge": "trigger"
      },
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Kolto Reserve (until short/long rest): first time reduced to 0 HP drop to 1 HP instead, or negate 1 instant-death effect"
      },
      {
        "type": "zeroHpStopper",
        "name": "Kolto Reserve",
        "mode": "auto",
        "priority": 10,
        "consumeEffect": "Kolto Reserve",
        "note": "First time you would drop to 0 HP from damage, drop to 1 HP instead and Kolto Reserve ends."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "untilShortOrLongRest"
    }
  },
  {
    "name": "Radiation",
    "type": "Tech",
    "level": 4,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "Dim, greenish light spreads within a 30-foot-radius sphere centered on a point you choose within range. The light spreads around corners, and it lasts until the power ends.\n\nWhen a creature moves into the power's area for the first time on a turn or starts its turn there, that creature must succeed on a Constitution saving throw or take 4d10 necrotic damage, and it suffers one level of exhaustion and emits a dim, greenish light in a 5-foot radius. This light makes it impossible for the creature to benefit from being invisible. The light and any levels of exhaustion caused by this power go away when the power ends.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 4,
          "dieSize": 10,
          "flat": 0,
          "damageType": "necrotic"
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "effects": {
      "targetDebuff": true,
      "exhaustionLevels": 1,
      "suppressInvisible": true,
      "notes": [
        "Debuff (30-foot-radius sphere): 1 level of exhaustion and 5-foot dim greenish light (cannot benefit from being Invisible) until power ends"
      ]
    },
    "turnTriggers": [
      {
        "timing": "enterArea",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "save": {
          "ability": "Constitution"
        },
        "formula": "4d10",
        "note": "Creature moving into the 30-foot-radius sphere for the first time on a turn makes a Constitution saving throw or takes 4d10 necrotic damage, suffers 1 level of exhaustion, and emits 5-foot dim light (cannot benefit from being Invisible)."
      },
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "save": {
          "ability": "Constitution"
        },
        "formula": "4d10",
        "note": "Creature starting its turn in the 30-foot-radius sphere makes a Constitution saving throw or takes 4d10 necrotic damage, suffers 1 level of exhaustion, and emits 5-foot dim light (cannot benefit from being Invisible)."
      }
    ]
  },
  {
    "name": "Salvo",
    "type": "Tech",
    "level": 4,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You launch three projectiles at points you can see within range. Each creature within a 10-foot radius sphere of each point must make a Dexterity saving throw. A creature takes 3d6 fire and 3d6 kinetic damage on a failed save, or half as much damage on a successful one. A creature in the area of more than one sphere is affected only once.\n\nThe power damages objects in the area and ignites flammable objects that aren't being worn or carried.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 6th level or higher, you create four projectiles. When you cast this power using a tech slot of 8th level or higher, you create five projectiles.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 3,
          "dieSize": 6,
          "flat": 0,
          "damageType": "fire",
          "label": "per sphere (3 projectiles; 4 at 6th+, 5 at 8th+)"
        },
        {
          "kind": "damage",
          "diceCount": 3,
          "dieSize": 6,
          "flat": 0,
          "damageType": "kinetic"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Scan Area",
    "type": "Tech",
    "level": 4,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "Program a creature or object that you are familiar with into your tech focus. Using a sonar scan, the tech focus attempts to find a path to the creature's or objects location, as long as that creature or object is within 1,000 feet of you. If the creature or object is moving, you know the direction of its movement.\n\nThe power can locate a specific creature or object known to you, or the nearest creature/object of a specific kind (such as a droid or a bothan), so long as you have seen such a creature up close—within 30 feet—at least once.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "skills",
        "title": "Scan Area",
        "text": "Sonar scan locates named familiar creature/object or nearest of kind within 1,000 ft (and its movement direction)."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration",
      "value": 10,
      "unit": "minute"
    }
  },
  {
    "name": "Sensor Probe",
    "type": "Tech",
    "level": 4,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You create a small, temporary, invisible probe that hovers in the air for the duration. You mentally receive visual information from the probe. It has darkvision out to 30 feet. The eye can look in every direction.\n\nAs an action, you can move the probe up to 30 feet in any direction. There's no limit on how far away from you it can be. A solid barrier blocks the probe's movement, but it can pass through an opening at least 1 inch in diameter.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Move Sensor Probe",
        "cadence": "oncePerTurn",
        "durationSpec": {
          "anchor": "instant"
        },
        "summary": "Action: move invisible 30-ft darkvision sensor probe up to 30 ft in any direction (passes 1-inch openings)."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration",
      "value": 1,
      "unit": "hour"
    }
  },
  {
    "name": "Synchronicity",
    "type": "Tech",
    "level": 4,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "A creature you touch isn't inconvenienced by mundane delays. Traffic lights are always green, there's always a waiting elevator, and a taxi is always around the corner. The target can run at full speed through dense crowds and attacks of opportunity provoked by the target's movement are made with disadvantage.\n\nThe power also grants advantage to stealth checks, since cover is always available. Additionally, the target has advantage on all ability checks made to drive a vehicle.\n\nIf two or more creatures under the effect of the power are attempting to avoid being inconvenienced by each other, the creatures make Charisma checks each time the effects would oppose each other. The higher check of the two's power takes effect.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "Advantage on Stealth and vehicle driving checks; attacks of opportunity provoked by movement have disadvantage; opposing Synchronicity creatures contest Charisma checks"
      ]
    },
    "activeEffects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Stealth"
        ],
        "mode": "advantage"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Piloting"
        ],
        "mode": "advantage",
        "condition": "ability checks made to drive a vehicle"
      },
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "text": "Run at full speed through dense crowds; attacks of opportunity provoked by your movement have disadvantage; contest Charisma checks against other Synchronicity creatures."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration",
      "value": 1,
      "unit": "hour"
    }
  },
  {
    "name": "Wire Bind",
    "type": "Tech",
    "level": 4,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "1 minute",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "You produce up to 4 wires, which bind creatures of your choice that you can see within range. A creature can be targeted by more than one wire. \n\nEach target must make a Dexterity saving throw for each wire that targets it. On a failed save, the creature is restrained and falls prone as it is wrapped securely by the wire.\n\nA creature restrained by a wire can use its action to make a Strength or Dexterity check (its choice) against your tech save DC. On a success, it is no longer restrained by that wire. A wire can also be destroyed; each one has AC 15 and 10 hit points, and has immunity to all damage not dealt by melee weapons.\n\nA wire that misses its target or is escaped falls slack and disintegrates, as do all remaining wires when the power ends.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Restrained",
        "Prone"
      ],
      "notes": [
        "Debuff: Restrained and knocked Prone"
      ]
    },
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "text": "Target debuff (up to 4 wires, Dexterity saving throw per wire): Restrained and knocked Prone (Action Strength or Dexterity check against tech save DC, or destroy wire: AC 15, 10 HP, immune to non-melee-weapon damage)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Dexterity"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "minute"
    }
  },
  {
    "name": "Cryogenic Spray",
    "type": "Tech",
    "level": 5,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "A blast of cold air erupts from you. Each creature in a 60-foot cone must make a Constitution saving throw. On a failed save, a creature takes 8d8 cold damage, and gains 1 slowed level until the start of your next turn. On a successful save, a creature takes half as much damage and isn't slowed.\n\nA creature killed by this power becomes frozen in carbonite.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 6th level or higher, the damage increases by 1d8 for each slot level above 5th.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 8,
          "dieSize": 8,
          "flat": 0,
          "damageType": "cold",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 5,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    },
    "effects": {
      "targetDebuff": true,
      "notes": [
        "Failed Constitution saving throw: 1 slowed level until the start of your next turn; creature killed becomes frozen in carbonite"
      ]
    }
  },
  {
    "name": "Friendly Fire",
    "type": "Tech",
    "level": 5,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "You scramble the targeting protocols of nearby machines. Each droid or construct in a 30-foot-radius sphere centered on a point you choose within range must make an Intelligence saving throw. If a construct has the 'Piloted' trait, and has a pilot controlling it that is not incapacitated, it gains a bonus to the saving throw equal to the pilot's Intelligence modifier. On a failed save, the target loses the ability to distinguish friend from foe, regarding all creatures it can see as enemies until the power ends. Each time the target takes damage, it can repeat the saving throw, ending the effect on itself on a success.\n\nWhenever the affected creature chooses another creature as a target, it must choose the target at random from among the creatures it can see within range of the attack, power, or other ability it's using. If an enemy provokes an opportunity attack from the affected creature, the creature must make that attack if it is able to.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Intelligence"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "effects": {
      "targetDebuff": true,
      "notes": [
        "Debuff (droids and constructs in 30-foot-radius sphere; Piloted adds pilot's Intelligence modifier to save): regards all visible creatures as enemies, chooses targets at random, must take provoked opportunity attacks; repeats Intelligence saving throw when taking damage"
      ]
    }
  },
  {
    "name": "Greater Analyze",
    "type": "Tech",
    "level": 5,
    "alignment": "",
    "castingPeriod": "Minute",
    "castingPeriodText": "10 minutes",
    "range": "Self",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "Name or describe a person, place, or object. This power gives you a summary of significant lore about it. If the thing you named isn't known outside of one planetary system, you gain no information. The more information you already have, the more detailed the information you receive is.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Greater Translocate",
    "type": "Tech",
    "level": 5,
    "alignment": "",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "Self",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Mobility"
    ],
    "description": "Your form shimmers in a holographic configuration, and then collapses. You teleport up to 60 feet to an unoccupied space that you can see. On each of your turns before the power ends, you can use a bonus action to teleport in this way again.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Greater Translocate",
        "cadence": "oncePerTurn",
        "durationSpec": {
          "anchor": "instant"
        },
        "summary": "Bonus action: teleport up to 60 ft to an unoccupied space you can see."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration",
      "value": 1,
      "unit": "minute"
    }
  },
  {
    "name": "Group Hologram",
    "type": "Tech",
    "level": 5,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "or until the end of your next short or long rest; whichever happens first",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "This power allows you to change the appearance of any number of creatures that you can see within range. You give each target you choose a new, illusory appearance. An unwilling target can make a Charisma saving throw, and if it succeeds, it is unaffected by this power.\n\nThe power disguises physical appearance as well as clothing, armor, weapons, and equipment. You can make each creature seem 1 foot shorter or taller and appear thin, fat, or in between. You can't change a target's body type, so you must choose a form that has the same basic arrangement of limbs. Otherwise, the extent of the illusion is up to you. The power lasts for the duration, unless you use your action to dismiss it sooner.\n\nThe changes wrought by this power fail to hold up to physical inspection. For example, if you use this power to add a hat to a creature's outfit, objects pass through the hat, and anyone who touches it would feel nothing or would feel the creature's head and hair. If you use this power to appear thinner than you are, the hand of someone who reaches out to touch you would bump into you while it was seemingly still in midair.\n\nA creature can use its action to inspect a target and make an Intelligence (Investigation) check against your tech save DC. If it succeeds, it becomes aware that the target is disguised.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [],
      "saveAbility": "Charisma"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "untilShortOrLongRest"
    },
    "effects": {
      "notes": [
        "Disguises any number of visible creatures within 30 feet (unwilling target makes Charisma saving throw); fails physical inspection or Intelligence (Investigation) check vs tech save DC; action to dismiss"
      ]
    }
  },
  {
    "name": "Immolate",
    "type": "Tech",
    "level": 5,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "90 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "Flames wreathe one creature you can see within range. The target must make a Dexterity saving throw. It takes 8d6 fire damage on a failed save, or half as much damage on a successful one. On a failed save, the target also burns for the power's duration. The burning target sheds bright light in a 30-foot radius and dim light for an additional 30 feet. At the end of each of its turns, the target repeats the saving throw. It takes 4d6 fire damage on a failed save, and the power ends on a successful one. These enhanced flames can't be extinguished by unenhanced means.\n\nIf damage from this power kills a target, the target is turned to ash.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 8,
          "dieSize": 6,
          "flat": 0,
          "damageType": "fire",
          "label": "initial"
        },
        {
          "kind": "damage",
          "diceCount": 4,
          "dieSize": 6,
          "flat": 0,
          "damageType": "fire",
          "label": "end-of-turn burn (failed save)"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration",
      "value": 1,
      "unit": "minute"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Dexterity"
        },
        "formula": "4d6",
        "endOnSuccess": true,
        "note": "Burning target repeats Dexterity save: takes 4d6 fire damage on a failure, or ends the power on a success."
      }
    ],
    "effects": {
      "targetDebuff": true,
      "notes": [
        "Burning target sheds bright light (30 ft) and dim light (+30 ft); end-of-turn Dexterity save or 4d6 fire damage (ends on success). Turns to ash if killed."
      ]
    }
  },
  {
    "name": "Mass Repair Droid",
    "type": "Tech",
    "level": 5,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Healing"
    ],
    "description": "Choose up to six droids or constructs in a 30-foot-radius sphere centered on a point. Each target regains hit points equal to 3d8 + your techcasting ability modifier. This power only affects droids and constructs.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 6th level or higher, the healing increases by 1d8 for each slot level above 5th.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": true,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "healing",
          "diceCount": 3,
          "dieSize": 8,
          "flat": 0,
          "damageType": "healing",
          "addCastingMod": true,
          "scaling": {
            "mode": "upcast",
            "baseLevel": 5,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Mislead",
    "type": "Tech",
    "level": 5,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You become invisible at the same time that an illusory double of you appears where you are standing. The double lasts for the duration, but the invisibility ends if you attack or cast a power.\n\nYou can use your action to move your illusory double up to twice your speed and make it gesture, speak, and behave in whatever way you choose.\n\nYou can see through its eyes and hear through its ears as if you were located where it is. On each of your turns as a bonus action, you can switch from using its senses to using your own, or back again. While you are using its senses, you are blinded and deafened in regard to your own surroundings.",
    "higherLevel": "",
    "effects": {
      "appliesConditions": [
        "Invisible"
      ],
      "notes": [
        "Invisible (ends if you attack or cast a power) with an illusory double for up to 1 hour"
      ]
    },
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Move Mislead Double",
        "cadence": "oncePerTurn",
        "durationSpec": {
          "anchor": "instant"
        },
        "summary": "Move your illusory double up to twice your speed and make it gesture, speak, and behave as you choose."
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Mislead: Switch Senses",
        "cadence": "oncePerTurn",
        "durationSpec": {
          "anchor": "instant"
        },
        "summary": "Switch between your illusory double's senses and your own (blinded and deafened to your own surroundings while using its senses)."
      },
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Mislead (concentration, up to 1 hour): Invisible until you attack or cast a power; illusory double remains for the duration."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Override Interface",
    "type": "Tech",
    "level": 5,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control",
      "Utility"
    ],
    "description": "You choose one droid or construct you can see within range and attempt to remotely override its controls. The target must make an Intelligence saving throw. If the construct has the 'Piloted' trait, and has a pilot controlling it that is not incapacitated, it gains a bonus to the saving throw equal to the pilot's Intelligence modifier. If you or creatures that are friendly to you are fighting it, it has advantage on the saving throw. On a failed save, the creature is charmed by you for the duration.\n\nWhile the droid is charmed, you have a wireless link with it as long as the two of you are on the same planet. Via your tech focus, you can use this link to issue commands to the creature while you are conscious (no action required), which it does its best to obey. You can specify a simple and general course of action, such as \"Attack that creature,\" \"Move over there,\" or \"Fetch that object.\" If the droid completes the order and doesn't receive further direction from you, it defends and preserves itself to the best of its ability. \n\nYou can use your action to take total and precise control of the target. Until the end of your next turn, the droid takes only the actions you choose, and doesn't do anything that you don't allow it to do. During this time, you can also cause the creature to use a reaction, but this requires you to use your own reaction as well. \n\nEach time the target takes damage, it makes a new Intelligence saving throw against the power. If the saving throw succeeds, the power ends.\n\n***Overcharge Tech.*** When you cast this power using a 6th-level tech slot, the duration is 10 minutes. When you use a 7th-level tech slot, the duration is 1 hour. When you use a tech slot of 8th level or higher, the duration is 8 hours.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Override Interface: Total Control",
        "cadence": "oncePerTurn",
        "durationSpec": {
          "anchor": "endOfOwnNextTurn"
        },
        "summary": "Take total and precise control of the charmed droid or construct until the end of your next turn."
      },
      {
        "type": "actionGrant",
        "zone": "reaction",
        "reactionKind": "standard",
        "name": "Override Interface: Command Reaction",
        "summary": "While maintaining total control of the charmed droid or construct, spend your reaction to have it use its reaction."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Intelligence"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Charmed"
      ],
      "notes": [
        "Debuff (droid or construct; Piloted adds pilot's Intelligence modifier; advantage if fighting you): Charmed with planet-wide wireless commands; repeats Intelligence saving throw when taking damage"
      ]
    }
  },
  {
    "name": "Paralyze Creature",
    "type": "Tech",
    "level": 5,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "90 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "You emit a paralyzing dart at a creature that you can see within range. The target must succeed on a Constitution saving throw or be poisoned for the duration. While poisoned in this way, the target is paralyzed. At the end of each of its turns, the target can make another Constitution saving throw. On a success, the power ends on the target.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 6th level or higher, you can target one additional creature for each slot level above 5th. The creatures must be within 30 feet of each other when you target them.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Poisoned",
        "Paralyzed"
      ],
      "notes": [
        "Debuff: Poisoned and Paralyzed (Constitution saving throw at the end of each of its turns)"
      ]
    },
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Constitution"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Constitution"
        },
        "endOnSuccess": true,
        "note": "Paralyzed creature repeats Constitution saving throw at the end of each of its turns, ending the power on a success."
      }
    ]
  },
  {
    "name": "Reprogram Droid",
    "type": "Tech",
    "level": 5,
    "alignment": "",
    "castingPeriod": "Minute",
    "castingPeriodText": "1 minute",
    "range": "60 feet",
    "duration": "30 days",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "You alter the protocols of a droid that you can see within range, forcing it to carry out some service or refrain from some action or course of activity as you decide. The droid must succeed on a Wisdom saving throw or become charmed by you for the duration. While the droid is charmed by you, it takes 5d10 lightning damage each time it acts in a manner directly counter to your instructions, but it can only do so once each day.\n\nYou can issue any command you choose, short of an activity that would result in certain death. Should you issue a suicidal command, the power ends. You can end the power early by using an action to dismiss it. The *remove virus* power also ends it.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 7th or 8th level, the duration is 1 year. When you cast this power using a tech slot of 9th level, the power lasts until it is ended by *remove virus*.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 5,
          "dieSize": 10,
          "flat": 0,
          "damageType": "lightning",
          "label": "on disobedience (max 1/day)"
        }
      ],
      "saveAbility": "Wisdom",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 30,
      "unit": "day"
    },
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Charmed"
      ],
      "notes": [
        "Debuff (droid): Charmed for 30 days (1 year at 7th–8th, until remove virus at 9th); takes 5d10 lightning damage once per day if it acts directly counter to instructions"
      ]
    }
  },
  {
    "name": "Rewrite Memory",
    "type": "Tech",
    "level": 5,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control",
      "Utility"
    ],
    "description": "You attempt to alter a droid or construct's memories. One droid or construct that you can see must make a Wisdom saving throw. If you are fighting the creature, it has advantage on the saving throw. On a failed save, the target becomes charmed by you for the duration. The charmed target is incapacitated and unaware of its surroundings, though it can still hear you. If it takes any damage or is targeted by another power, this power ends, and none of the target's memories are modified.\n\nWhile this charm lasts, you can affect the target's memory of an event that it experienced within the last 24 hours and that lasted no more than 10 minutes. You can permanently eliminate all memory of the event, allow the target to recall the event with perfect clarity and exacting detail, change its memory of the details of the event, or create a memory of some other event.\n\nThe target's mind fills in any gaps in the altered memory. If the power ends before you have finished prescribing the modified memories, the creature's memory isn't altered. Otherwise, the modified memories take hold when the power ends.\n\nA modified memory doesn't necessarily affect how the target behaves, particularly if the memory contradicts the target's core programming, alignment, or beliefs. An illogical modified memory, such as implanting a memory of how much the target enjoyed dousing itself in acid, is dismissed, perhaps as a glitch. The DM might deem a modified memory too nonsensical to affect a target in a significant manner.\n\nA *remove virus* or similar power cast on the target restores its true memory.\n\n***Overcharge Tech.*** If you cast this power using a tech slot of 6th level or higher, you can alter the target's memories of an event that took place up to 7 days ago (6th level), 30 days ago (7th level), 1 year ago (8th level), or any time in the creature's past (9th level).",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Wisdom"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Charmed",
        "Incapacitated"
      ],
      "notes": [
        "Debuff (droid or construct): Charmed, Incapacitated, and unaware of surroundings (advantage on Wisdom saving throw if fighting you); ends with no memory change if damaged or targeted by another power"
      ]
    }
  },
  {
    "name": "Shutdown",
    "type": "Tech",
    "level": 5,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control",
      "Utility"
    ],
    "description": "You emit an electromagnetic pulse, shutting down all electronic devices, with the exception of your tech focus, that are not held by or under the direct control of a creature. If it is, the creature must succeed on an Intelligence saving throw to stop the device from being shut down. While the power is active, no electronic device in range can be started or restarted.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Intelligence"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "effects": {
      "notes": [
        "120-foot EMP: shuts down unattended electronic devices (Intelligence saving throw for held or controlled devices); no electronic device in range can be started or restarted while active"
      ]
    }
  },
  {
    "name": "Skill Protocol",
    "type": "Tech",
    "level": 5,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You enhance a droid or construct's protocols. You touch one willing droid or construct and give it expertise in one tool or skill of your choice.\n\nYou must choose a tool or skill in which the target is proficient and that isn't already benefiting from an effect, such as expertise, that doubles its proficiency bonus.",
    "higherLevel": "",
    "effects": {
      "choiceKind": "skillExpertise",
      "notes": [
        "Grant a willing droid or construct Expertise (double proficiency bonus) in one proficient skill or tool"
      ]
    },
    "activeEffects": [
      {
        "type": "proficiency",
        "kind": "skill",
        "target": "$choice",
        "rank": 2,
        "when": {
          "hasChoice": true
        }
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "concentration",
      "value": 1,
      "unit": "hour"
    }
  },
  {
    "name": "Toxic Cloud",
    "type": "Tech",
    "level": 5,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You create a 20-foot-radius sphere of poisonous, yellow-green fog centered on a point you choose within range. The fog spreads around corners. It lasts for the duration or until strong wind disperses the fog, ending the power. Its area is heavily obscured.\n\nWhen a creature enters the power's area for the first time on a turn or starts its turn there, that creature must make a Constitution saving throw. The creature takes 5d8 poison damage on a failed save, or half as much damage on a successful one. Creatures are affected even if they hold their breath or don't need to breathe.\n\nThe fog moves 10 feet away from you at the start of each of your turns, rolling along the surface of the ground. The vapors, being heavier than air, sink to the lowest level of the land, even pouring down openings.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 6th level or higher, the damage increases by 1d8 for each slot level above 5th.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "text": "20-foot-radius heavily obscured fog rolling 10 feet away at the start of each of your turns; Constitution saving throw for 5d8 poison damage (+1d8/slot above 5th), half on success."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 5,
          "dieSize": 8,
          "flat": 0,
          "damageType": "poison",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 5,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "enterArea",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "save": {
          "ability": "Constitution"
        },
        "formula": "5d8",
        "note": "Creature enters the 20-foot-radius toxic cloud for the first time on a turn: Constitution saving throw or 5d8 poison damage (+1d8/slot above 5th), half on success (affects creatures holding breath or not needing to breathe)."
      },
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "save": {
          "ability": "Constitution"
        },
        "formula": "5d8",
        "note": "Creature starts its turn in the 20-foot-radius toxic cloud: Constitution saving throw or 5d8 poison damage (+1d8/slot above 5th), half on success (affects creatures holding breath or not needing to breathe)."
      },
      {
        "timing": "startOfTurn",
        "actor": "source",
        "kind": "prompt",
        "note": "Toxic Cloud rolls 10 feet away from you along the ground, sinking to the lowest level."
      }
    ]
  },
  {
    "name": "Carbon Fog",
    "type": "Tech",
    "level": 6,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You create a cloud of icy fog in a 20-foot-radius sphere centered on a point you can see. The sphere extends around corners, and its area is heavily obscured. The fog is semi-solid, and its area is considered difficult terrain. Each creature that enters the power's area for the first time on a turn or starts its turn there takes 4d6 cold damage and gains 1 slowed level until the end of its turn. The fog lasts for the duration of the power or until it's dispersed by a wind of moderate or greater speed (at least 10 mph).",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Carbon Fog",
        "text": "20-foot-radius heavily obscured difficult terrain sphere (dispersed by wind ≥10 mph): each creature entering for the first time on a turn or starting its turn there takes 4d6 cold damage and gains 1 slowed level until the end of its turn."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 4,
          "dieSize": 6,
          "flat": 0,
          "damageType": "cold",
          "label": "enter / start of turn (no save)"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "effects": {
      "notes": [
        "20-foot-radius heavily obscured difficult terrain sphere (dispersed by moderate wind ≥10 mph); creatures entering or starting their turn inside take 4d6 cold damage and gain 1 slowed level until the end of their turn"
      ]
    },
    "turnTriggers": [
      {
        "timing": "enterArea",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "formula": "4d6",
        "note": "Creature enters the 20-foot-radius carbon fog for the first time on a turn: takes 4d6 cold damage and gains 1 slowed level until the end of its turn."
      },
      {
        "timing": "startOfTurn",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "formula": "4d6",
        "note": "Creature starts its turn in the 20-foot-radius carbon fog: takes 4d6 cold damage and gains 1 slowed level until the end of its turn."
      }
    ]
  },
  {
    "name": "Carbonite",
    "type": "Tech",
    "level": 6,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "You attempt to freeze one creature that you can see within range into carbonite. The creature must make a Constitution saving throw. On a failed save, it is restrained as its flesh begins to harden. On a successful save, the creature isn't affected. \n\nA creature restrained by this power must make another Constitution saving throw at the end of each of its turns. If it successfully saves against this power three times, the power ends. If it fails its saves three times, it is turned to stone and subjected to the petrified condition for the duration. The successes and failures don't need to be consecutive; keep track of both until the target collects three of a kind.\n\nIf the creature is physically broken while frozen in carbonite, it suffers from similar deformities if it reverts to its original state.\n\nIf you maintain your concentration on this power for the entire possible duration, the creature is frozen in carbonite until the effect is removed.",
    "higherLevel": "",
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Restrained"
      ],
      "notes": [
        "Debuff: Restrained (Constitution saving throw at end of each turn; 3 successes end the power, 3 failures inflict Petrified; maintaining concentration for the full 1 minute freezes the target until removed)"
      ]
    },
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Carbonite",
        "text": "Target debuff (Constitution saving throw): Restrained; repeats Constitution saving throw at the end of each of its turns (3 successes end the power; 3 failures inflict Petrified; full 1-minute concentration freezes target until removed)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Constitution"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Constitution"
        },
        "note": "Restrained target makes a Constitution saving throw at the end of each of its turns (3 total successes end the power; 3 total failures inflict Petrified for the duration)."
      }
    ]
  },
  {
    "name": "Contingency",
    "type": "Tech",
    "level": 6,
    "alignment": "",
    "castingPeriod": "Minute",
    "castingPeriodText": "10 minutes",
    "range": "Self",
    "duration": "10 days",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "Choose a tech power of 5th-level or lower that you can cast, that has a casting time of 1 action, and that can target you. You cast that power, called the contingent power, as part of casting contingency, expending tech points for both, but the contingent power doesn't come into effect. Instead, it takes effect when a certain circumstance occurs. You describe that circumstance when you cast the two powers. \n\nThe contingent power takes effect immediately after the circumstance is met for the first time, whether or not you want it to, and then contingency ends.\n\nThe contingent power takes effect only on you, even if it can normally target others. You can use only one contingency power at a time. If you cast this power again, the effect of another contingency power on you ends. Also, contingency ends on you if your tech focus is ever not on your person.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Contingency",
        "text": "Stores one L5-or-lower 1-action self tech power that triggers automatically on declared circumstance; ends if tech focus leaves person.",
        "castingScope": {
          "powerType": "Tech",
          "hideInCastDialog": true
        }
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 10,
      "unit": "day"
    },
    "effects": {
      "notes": [
        "Stores one 5th-level or lower 1-action self tech power; triggers automatically on declared circumstance"
      ]
    }
  },
  {
    "name": "Disintegrate",
    "type": "Tech",
    "level": 6,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "A blast of corrosive energy emits from you. Choose a target within range. \n\nA creature targeted by this power must make a Dexterity saving throw. On a failed save, the target takes 10d6 + 40 acid damage. If this damage reduces the target to 0 hit points, it is disintegrated.\n\nA disintegrated creature and everything unenhanced it is wearing or carrying are reduced to a pile of fine gray dust. A creature destroyed in this way can not be revitalized.\n\nThis power automatically disintegrates an unenhanced Large or smaller object. If the target is a Huge or larger object, this power disintegrates a 10-foot-cube portion of it. \n\n***Overcharge Tech.*** When you cast this power using a tech slot of 7th level or higher, the damage increases by 3d6 for each slot level above 6th.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 10,
          "dieSize": 6,
          "flat": 40,
          "damageType": "acid",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 6,
            "stepLevels": 1,
            "perStepDice": 3
          }
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "none"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Disperse Energy",
    "type": "Tech",
    "level": 6,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You have resistance to acid, cold, fire, lightning, and sonic damage for the power's duration.\n\nWhen you take damage of one of those types, you can use your reaction to gain immunity to that type of damage, including against the triggering damage. If you do so, the resistances end, and you have the immunity until the end of your next turn, at which time the power ends.",
    "higherLevel": "",
    "effects": {
      "resistances": [
        "acid",
        "cold",
        "fire",
        "lightning",
        "sonic"
      ]
    },
    "activeEffects": [
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "acid"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "cold"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "fire"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "lightning"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "sonic"
      },
      {
        "type": "actionGrant",
        "zone": "reaction",
        "name": "Disperse Energy Immunity",
        "summary": "When you take acid, cold, fire, lightning, or sonic damage, end resistances to gain immunity to that type (including the triggering damage) until the end of your next turn.",
        "reactionKind": "standard",
        "cadence": "unlimited",
        "durationSpec": {
          "anchor": "endOfOwnNextTurn"
        }
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Find the Path",
    "type": "Tech",
    "level": 6,
    "alignment": "",
    "castingPeriod": "Minute",
    "castingPeriodText": "1 minute",
    "range": "Self",
    "duration": "up to 1 day",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "This power calculates out the shortest, most direct physical route to a specific fixed location that you are familiar with on the same planet. If you name a destination that moves (such as a mobile fortress), or a destination that isn't specific (such as \"a Black Sun lair\"), the power fails.\n\nFor the duration, as long as you are on the same planet as the destination, you know how far it is and in what direction it lies. While you are traveling there, whenever you are presented with a choice of paths along the way, you automatically determine which path is the shortest and most direct route (but not necessarily the safest route) to the destination.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "skills",
        "title": "Find the Path",
        "text": "Know distance, direction, and shortest physical route to named familiar fixed location on the same planet."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration",
      "value": 1,
      "unit": "day"
    }
  },
  {
    "name": "Firestorm",
    "type": "Tech",
    "level": 6,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "Choose a point on the ground within range, incinerating everything in a 15-foot radius. All creatures must make a Dexterity saving throw, taking 8d8 fire damage on a failure or half as much on a success. All large or smaller creatures are pushed to the edge of the power's radius. You may choose one creature to be at the very center of the firestorm, if you do so that creature has disadvantage on its saving throw and is knocked prone on a failure.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 7th level or higher, the damage increases by 1d8 and the radius increases by 5 feet for each slot level above 6th.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 8,
          "dieSize": 8,
          "flat": 0,
          "damageType": "fire",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 6,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Kolto Infusion",
    "type": "Tech",
    "level": 6,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Healing"
    ],
    "description": "Choose a creature that you can see within range. A surge of kolto energy washes over the creature, causing it to regain 70 hit points. This power also ends blindness, deafness, and any diseases affecting the target. This power has no effect on droids or constructs.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 7th level or higher, the amount of healing increases by 10 for each slot level above 6th.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": true,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "healing",
          "diceCount": 0,
          "dieSize": 0,
          "flat": 70,
          "damageType": "healing",
          "scaling": {
            "mode": "upcast_flat",
            "baseLevel": 6,
            "stepLevels": 1,
            "perStepFlat": 10
          }
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Programmed Illusion",
    "type": "Tech",
    "level": 6,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "Until dispelled",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You create an illusion of an object, a creature, or some other visible phenomenon within range that activates when a specific condition occurs. The illusion is imperceptible until then. It must be no larger than a 30-foot cube, and you decide when you cast the power how the illusion behaves and what sounds it makes. This scripted performance can last up to 5 minutes.\n\nWhen the condition you specify occurs, the illusion springs into existence and performs in the manner you described. Once the illusion finishes performing, it disappears and remains dormant for 10 minutes. After this time, the illusion can be activated again.\n\nThe triggering condition can be as general or as detailed as you like, though it must be based on visual or audible conditions that occur within 30 feet of the area. For example, you could create an illusion of yourself to appear and warn off others who attempt to open a trapped door, or you could set the illusion to trigger only when a creature says the correct word or phrase.\n\nPhysical interaction with the image reveals it to be an illusion, because things can pass through it. A creature that uses its action to examine the image can determine that it is an illusion with a successful Intelligence (Investigation) check against your tech save DC. If a creature discerns the illusion for what it is, the creature can see through the image, and any noise it makes sounds hollow to the creature.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "permanent"
    },
    "effects": {
      "notes": [
        "Scripted ≤30-ft cube illusion triggers within 30 ft (up to 5 min, 10 min dormant cooldown); Intelligence (Investigation) vs. tech save DC discerns it"
      ]
    }
  },
  {
    "name": "Scrambling Barrier",
    "type": "Tech",
    "level": 6,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (10-foot radius)",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "An immobile, faintly shimmering barrier springs into existence in a 10-foot radius around you and remains for the duration.\n\nAny tech power of 5th level or lower cast from outside the barrier can't affect creatures or objects within it, even if the power is cast using a higher level tech slot. Such a power can target creatures and objects within the barrier, but the power has no effect on them. Similarly, the area within the barrier is excluded from the areas affected by such powers.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 7th level or higher, the barrier blocks powers of one level higher for each slot level above 6th.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "Immobile 10-foot-radius barrier: blocks tech powers of 5th level or lower (+1 level per slot above 6th) cast from outside, even if upcast"
      ]
    },
    "activeEffects": [
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Scrambling Barrier (10-foot radius): tech powers of 5th level or lower (+1 level per slot above 6th) cast from outside cannot affect inside"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Security Protocols",
    "type": "Tech",
    "level": 6,
    "alignment": "",
    "castingPeriod": "Minute",
    "castingPeriodText": "10 minutes",
    "range": "Touch",
    "duration": "24 hours",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You create a ward that protects up to 2,500 square feet of floor space (an area 50 feet square, or one hundred 5-foot squares or twenty-five 10-foot squares). The secured area can be up to 20 feet tall, and shaped as you desire. You can ward several stories of a stronghold by dividing the area among them, as long as you can walk into each contiguous area while you are casting the power.\n\nWhen you cast this power, you can specify individuals that are unaffected by any or all of the effects that you choose. You can also specify a password that, when spoken aloud, makes the speaker immune to these effects.\n\nWhen commanded (no action required), *security protocols* creates the following effects within the secured area.\n\n***Corridors.*** Fog fills all the secured corridors, making them heavily obscured. In addition, at each intersection or branching passage offering a choice of direction, there is a 50 percent chance that a creature other than you will believe it is going in the opposite direction from the one it chooses.\n\n***Doors.*** All doors in the secured area are locked, as if sealed by the *lock* power. In addition, you can cover up to ten doors with an image (equivalent to the illusory object function of the *minor hologram* power) to make them appear as plain sections of wall.\n\n***Stairs.*** Electromesh fills all stairs in the secured area from top to bottom, as the *electromesh* power. This mesh regrows in 10 minutes if it is burned or torn away while *security protocols* lasts.\n\n***Other power effect.*** You can place your choice of one of the following enhanced effects within the secured area of the stronghold.\n- Place *mobile lights* in four corridors. You can designate a simple program that the lights repeat as long as *security protocols* lasts.\n- Place *implant message* in two locations.\n- Place *debilitating gas* in two locations. The vapors appear in the places you designate; they return within 10 minutes if dispersed by wind while *security protocols* lasts.\n\nThe whole secured area radiates power. A *diminish tech* cast on a specific effect, if successful, removes only that effect.\n\nYou can create a permanently guarded and secured structure by casting this power there every day for one year.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 24,
      "unit": "hour"
    },
    "effects": {
      "notes": [
        "Ward up to 2,500 sq ft (20 ft tall) with password & exclusions: fog corridors, locked/illusory doors, electromesh stairs, plus 1 enhanced power effect"
      ]
    }
  },
  {
    "name": "Superior Translation Program",
    "type": "Tech",
    "level": 6,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "7 days",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You grant up to four willing creatures the ability to understand any registered language they read or hear. Additionally, they gain the ability to speak that language, if they are physically capable of speaking it normally. \n\n***Overcharge Tech.*** When you cast this power using a tech slot of 7th level or higher, you can affect one additional creature for each slot level above 6th.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "skills",
        "text": "Understand and speak any registered language you read or hear for 7 days."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 7,
      "unit": "day"
    }
  },
  {
    "name": "Cage",
    "type": "Tech",
    "level": 7,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "100 feet",
    "duration": "1 hour",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "An immobile, invisible, cube-shaped prison composed of energy springs into existence around an area you choose within range. The prison can be a cage or a solid box as you choose.\n\nA prison in the shape of a cage can be up to 20 feet on a side and is made from 1/2-inch diameter bars spaced 1/2 inch apart.\n\nA prison in the shape of a box can be up to 10 feet on a side, creating a solid barrier that prevents any matter from passing through it and blocking any powers cast into or out of the area.\n\nWhen you cast the power, any creature that is completely inside the cage's area is trapped. Creatures only partially within the area, or those too large to fit inside the area, are pushed away from the center of the area until they are completely outside the area.\n\nA creature inside the cage can't leave it by unenhanced means. If the creature tries to teleport to leave the cage, it must first make a Charisma saving throw. On a success, the creature can use that power to exit the cage. On a failure, the creature can't exit the cage and wastes the use of the power or effect. \n\nThis power can't be dispelled.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Cage",
        "text": "Immobile invisible energy prison (20-foot-cube barred cage or 10-foot-cube solid box blocking matter and powers): trapped creatures must succeed on a Charisma saving throw to teleport out; cannot be dispelled."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Charisma"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 1,
      "unit": "hour"
    },
    "effects": {
      "notes": [
        "Immobile invisible energy prison (20-foot-cube barred cage or 10-foot-cube solid box blocking matter and powers); trapped creatures must succeed on a Charisma saving throw to teleport out; cannot be dispelled"
      ]
    }
  },
  {
    "name": "Delayed Explosion",
    "type": "Tech",
    "level": 7,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "150 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You create a delayed explosion at a point within range. When the power ends, either because your concentration is broken or because you decide to end it, the explosion occurs. Each creature in a 20-foot-radius sphere centered on that point must make a Dexterity saving throw. A creature takes fire damage equal to the total accumulated damage on a failed save, or half as much damage on a successful one.\n\nThe power's base damage is 12d6. If at the end of your turn the explosion has not yet occurred, the damage increases by 1d6.\n\nIf the explosion is touched before the interval has expired, the creature touching it must make a Dexterity saving throw. On a failed save, the power ends immediately, causing the explosion. \n\nThe fire spreads around corners. It ignites flammable objects in the area that aren't being worn or carried.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 8th level or higher, the base damage increases by 1d6 for each slot level above 7th.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 12,
          "dieSize": 6,
          "flat": 0,
          "damageType": "fire",
          "scaling": {
            "mode": "upcast",
            "baseLevel": 7,
            "stepLevels": 1,
            "perStepDice": 1
          }
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration",
      "value": 1,
      "unit": "minute"
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "self",
        "kind": "prompt",
        "formula": "+1d6",
        "note": "If the explosion has not yet occurred, accumulated fire damage increases by 1d6 (base 12d6, +1d6/slot above 7th)."
      }
    ]
  },
  {
    "name": "Disassemble",
    "type": "Tech",
    "level": 7,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Touch",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "One constructed object up to 100 lbs. in weight that you touch falls to pieces, separating into its component parts. For instance, a vibrosword separates into a blade, handle, oscillator, and guard, while a hovercart collapses into a repulsor engine, bolts, and metal panels. If the object is being worn, carried, or operated by a creature, the creature can make an Intelligence saving throw. On a successful save, the item is unaffected.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [],
      "saveAbility": "Intelligence",
      "saveEffect": "none"
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Greater Sabotage Charges",
    "type": "Tech",
    "level": 7,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You create six medium sabotage charges that last for the power's duration. When you cast the power, and as a bonus action on subsequent turns, you can hurl up to two of the charges to points you choose within 120 feet. Each charge explodes if it reaches the point or hits a solid surface. Each creature within 10 feet of the explosion must make a Dexterity save. The explosion deals 4d6 fire damage on a failure, or half damage on a success.\n\n***Overcharge Tech.*** The number of charges created increases by two for each slot level above 7th.",
    "higherLevel": "",
    "effects": {
      "charges": {
        "label": "Sabotage charges",
        "base": 6,
        "upcastEvery": 1,
        "upcastStart": 8,
        "upcastAmount": 2,
        "perTurn": false
      },
      "notes": [
        "Hurl up to 2 medium charges on cast and as a bonus action within 120 feet (10-foot radius, Dexterity saving throw for 4d6 fire damage, half on success; 6 charges, +2 per slot above 7th)"
      ]
    },
    "activeEffects": [
      {
        "type": "resourcePool",
        "id": "pw_greater_sabotage",
        "name": "Greater Sabotage Charges",
        "max": 6,
        "recharge": "trigger"
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Hurl Sabotage Charges",
        "cadence": "oncePerTurn",
        "durationSpec": {
          "anchor": "instant"
        },
        "summary": "Hurl up to 2 medium charges within 120 feet (10-foot radius, Dexterity saving throw or 4d6 fire damage, half on success; 6 charges, +2 per slot above 7th)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 4,
          "dieSize": 6,
          "flat": 0,
          "damageType": "fire",
          "label": "per charge (10-ft radius; 6 charges, +2/slot)"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Neurotoxin",
    "type": "Tech",
    "level": 7,
    "alignment": "",
    "castingPeriod": "BonusAction",
    "castingPeriodText": "1 bonus action",
    "range": "30 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You release a series of darts filled with neurotoxin. Choose any number of creatures you can see within range. Each creature  must make a Constitution saving throw. On a failed save, a creature suffers an effect based on its current hit points:\n\n- 60 hit points or fewer: poisoned for 1 minute\n- 50 hit points or fewer: poisoned and deafened for 1 minute\n- 40 hit points or fewer: poisoned, deafened, and blinded for 10 minutes\n- 30 hit points or fewer: poisoned, blinded, deafened, and stunned for 1 hour\n- 20 hit points or fewer: killed instantly\n\nThis power has no effect on droids or constructs.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [],
      "saveAbility": "Constitution",
      "hpThreshold": 60
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    },
    "effects": {
      "targetDebuff": true,
      "notes": [
        "Debuff (any number of non-droid, non-construct creatures within 30 feet; Constitution saving throw): ≤60 HP Poisoned (1 minute), ≤50 HP +Deafened (1 minute), ≤40 HP +Blinded (10 minutes), ≤30 HP +Stunned (1 hour), ≤20 HP killed instantly"
      ]
    }
  },
  {
    "name": "Project Hologram",
    "type": "Tech",
    "level": 7,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "500 miles",
    "duration": "up to 24 hours",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You create an illusory copy of yourself that lasts for the duration. The copy can appear at any location within range that you have seen before, regardless of intervening obstacles. The illusion looks and sounds like you but is intangible. If the illusion takes any damage, it disappears, and the power ends.\n\nYou can use your action to move this illusion up to twice your speed, and make it gesture, speak, and behave in whatever way you choose. It mimics your mannerisms perfectly.\n\nYou can see through its eyes and hear through its ears as if you were in its space. On your turn as a bonus action, you can switch from using its senses to using your own, or back again. While you are using its senses, you are blinded and deafened in regard to your own surroundings.\n\nPhysical interaction with the image reveals it to be an illusion, because things can pass through it. A creature that uses its action to examine the image can determine that it is an illusion with a successful Intelligence (Investigation) check against your tech save DC. If a creature discerns the illusion for what it is, the creature can see through the image, and any noise it makes sounds hollow to the creature.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Move Project Hologram",
        "cadence": "oncePerTurn",
        "durationSpec": {
          "anchor": "instant"
        },
        "summary": "Action: move your holographic copy up to twice your speed and direct its gestures, speech, and behavior."
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Project Hologram: Switch Senses",
        "cadence": "oncePerTurn",
        "durationSpec": {
          "anchor": "instant"
        },
        "summary": "Bonus action: switch between the hologram’s senses and your own (blinded and deafened to your own surroundings while using its senses)."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration",
      "value": 24,
      "unit": "hour"
    }
  },
  {
    "name": "Squad Shield",
    "type": "Tech",
    "level": 7,
    "alignment": "",
    "castingPeriod": "Reaction",
    "castingPeriodText": "1 reaction, which you take in response to an incoming threat",
    "range": "Self (10-foot radius)",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "In the face of danger, you create a barrier that protects you and those around you. A faintly glowing sphere of protection with a radius of 10 feet appears. The sphere lasts for the duration.\n\nAny tech power (or force power that deals energy or lightning damage) of 7th level or lower cast from outside the barrier can't affect creatures or objects within it, even if the power is cast using a higher level tech slot. Such a power can target creatures and objects within the barrier, but the power has no effect on them. Similarly, the area within the barrier is excluded from the areas affected by such powers.\n\nFurthermore, hazards of the following types cannot physically pass through the barrier or affect anything within it.\n\n- Physical or energy projectiles.\n- A specific effect, such as a thermal detonator's explosion.\n- An environmental danger, such as falling rocks or a lava flow.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 8th level or higher, the maximum radius increases by 10 feet for each slot level above 7th. In addition, the barrier blocks powers of one level higher for each slot level above 7th.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "10-ft sphere blocking tech/energy/lightning powers ≤7th level and physical/energy projectiles"
      ]
    },
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "defenses",
        "text": "10-ft-radius sphere (+10 ft/slot above 7th) blocking tech powers and energy/lightning force powers ≤7th level (+1/slot), projectiles, explosions, and environmental hazards."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Expanded Content",
    "durationSpec": {
      "anchor": "concentration"
    },
    "reactionKind": "standard"
  },
  {
    "name": "Tactical Superiority",
    "type": "Tech",
    "level": 7,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "30 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Mobility",
      "Utility"
    ],
    "description": "Choose up to two willing creatures that you can see within range. Until the power ends, each targets' speed is doubled, they gain a +2 bonus to AC, they have advantage on Dexterity saving throws, and they gain an additional action on each of their turns. That action can be used only to take the Attack (one weapon attack only), Dash, Disengage, Hide, or the Use an Object Action. \n\nWhen the power ends, each target can't move or take actions until after its next turn, as a wave of lethargy sweeps over it.\n\n***Overcharge Tech.*** When you cast this power using a tech slot of 8th-level or higher, you can target one additional creature for each slot level above 7th.",
    "higherLevel": "",
    "effects": {
      "acBonus": 2,
      "speedMultiplier": 2,
      "notes": [
        "Additional action (Attack 1, Dash, Disengage, Hide, Use an Object)"
      ]
    },
    "activeEffects": [
      {
        "type": "speed",
        "mode": "walk",
        "multiplier": 2
      },
      {
        "type": "acBonus",
        "value": 2
      },
      {
        "type": "saveMod",
        "abilities": [
          "Dexterity"
        ],
        "mode": "advantage"
      },
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "text": "Gain an additional action each turn (Attack [1 weapon attack], Dash, Disengage, Hide, or Use an Object). Wave of lethargy when power ends."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration",
      "value": 1,
      "unit": "minute"
    }
  },
  {
    "name": "Antipathy/Sympathy",
    "type": "Tech",
    "level": 8,
    "alignment": "",
    "castingPeriod": "Hour",
    "castingPeriodText": "1 hour",
    "range": "60 feet",
    "duration": "10 days",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "This power attracts or repels creatures of your choice. You target something within range, either a Huge or smaller object or creature or an area that is no larger than a 200-foot cube. Then specify a kind of intelligent creature, such as rancors, kath hounds, or twi'leks. You invest the target with an aura that either attracts or repels the specified creatures for the duration. Choose antipathy or sympathy as the aura's effect.\n\n***Antipathy.*** The power causes creatures of the kind you designated to feel an intense urge to leave the area and avoid the target. When such a creature can see the target or comes within 60 feet of it, the creature must succeed on a Wisdom saving throw or become frightened. The creature remains frightened while it can see the target or is within 60 feet of it. While frightened by the target, the creature must use its movement to move to the nearest safe spot from which it can't see the target. If the creature moves more than 60 feet from the target and can't see it, the creature is no longer frightened, but the creature becomes frightened again if it regains sight of the target or moves within 60 feet of it.\n\n***Sympathy.*** The power causes the specified creatures to feel an intense urge to approach the target while within 60 feet of it or able to see it. When such a creature can see the target or comes within 60 feet of it, the creature must succeed on a Wisdom saving throw or use its movement on each of its turns to enter the area or move within reach of the target. When the creature has done so, it can't willingly move away from the target. \n\nIf the target damages or otherwise harms an affected creature, the affected creature can make a Wisdom saving throw to end the effect, as described below.\n\n***Ending the Effect.*** If an affected creature ends its turn while not within 60 feet of the target or able to see it, the creature makes a Wisdom saving throw. On a successful save, the creature is no longer affected by the target and recognizes the feeling of repugnance or attraction as unnatural. In addition, a creature affected by the power is allowed another Wisdom saving throw every 24 hours while the power persists.\n\nA creature that successfully saves against this effect is immune to it for 1 minute, after which time it can be affected again.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Antipathy/Sympathy",
        "text": "10-day aura on Huge-or-smaller target or up to 200-foot cube (Wisdom saving throw for chosen intelligent creature kind within 60 feet or sight): Antipathy inflicts Frightened and compels fleeing; Sympathy compels approaching; repeats Wisdom saving throw at end of turn out of range/sight, every 24 hours, or if harmed (immune 1 minute on success)."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [],
      "saveAbility": "Wisdom"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "timed",
      "value": 10,
      "unit": "day"
    },
    "effects": {
      "targetDebuff": true,
      "notes": [
        "10-day aura (Huge or smaller target or up to 200-foot cube; chosen intelligent creature kind within 60 feet or sight; Wisdom saving throw): Antipathy inflicts Frightened and compels fleeing; Sympathy compels moving within reach; repeats Wisdom saving throw at end of turn out of range/sight, every 24 hours, or if harmed (immune 1 minute on success)"
      ]
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Wisdom"
        },
        "endOnSuccess": true,
        "note": "Affected creature ending its turn more than 60 feet from and unable to see the target makes a Wisdom saving throw to end the effect (also repeats every 24 hours or if harmed by the target; immune for 1 minute on success)."
      }
    ]
  },
  {
    "name": "Energizing Aura",
    "type": "Tech",
    "level": 8,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "Energizing light radiates out from you in a 30-foot radius. Creatures of your choice in that radius when you cast this power have advantage on all saving throws, and other creatures have disadvantage on attack rolls against them until the power ends.",
    "higherLevel": "",
    "effects": {
      "incomingDisadvantage": true,
      "notes": [
        "30-ft aura: advantage on all saving throws and incoming attacks have disadvantage"
      ]
    },
    "activeEffects": [
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage"
      },
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Energizing Aura: other creatures have disadvantage on attack rolls against you"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Incendiary Cloud",
    "type": "Tech",
    "level": 8,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "150 feet",
    "duration": "up to 1 minute",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You create a swirling cloud of smoke shot through with white-hot embers in a 20-foot-radius sphere centered on a point within range. The cloud spreads around corners and is heavily obscured. It lasts for the duration or until a wind of moderate or greater speed (at least 10 miles per hour) disperses it.\n\nWhen the cloud appears, each creature in it must make a Dexterity saving throw. A creature takes 10d8 fire damage on a failed save, or half as much damage on a successful one. A creature must also make this saving throw when it enters the power's area for the first time on a turn or ends its turn there.\n\nThe cloud moves 10 feet directly away from you in a direction that you choose at the start of each of your turns.",
    "higherLevel": "",
    "activeEffects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Incendiary Cloud",
        "text": "20-foot-radius heavily obscured cloud moving 10 feet directly away at the start of each of your turns (dispersed by wind ≥10 mph); Dexterity saving throw on cast, entry, or end of turn for 10d8 fire damage, half on success."
      }
    ],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": true,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 10,
          "dieSize": 8,
          "flat": 0,
          "damageType": "fire"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    },
    "effects": {
      "notes": [
        "20-foot-radius heavily obscured cloud moving 10 feet away at start of each of your turns (dispersed by wind ≥10 mph); Dexterity saving throw on cast, entry, or end of turn for 10d8 fire damage, half on success"
      ]
    },
    "turnTriggers": [
      {
        "timing": "enterArea",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "save": {
          "ability": "Dexterity"
        },
        "formula": "10d8",
        "note": "Creature enters the 20-foot-radius incendiary cloud for the first time on a turn: Dexterity saving throw or 10d8 fire damage, half on success."
      },
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "damage",
        "inArea": true,
        "save": {
          "ability": "Dexterity"
        },
        "formula": "10d8",
        "note": "Creature ends its turn in the 20-foot-radius incendiary cloud: Dexterity saving throw or 10d8 fire damage, half on success."
      },
      {
        "timing": "startOfTurn",
        "actor": "source",
        "kind": "prompt",
        "note": "Incendiary Cloud moves 10 feet directly away from you in a direction you choose."
      }
    ]
  },
  {
    "name": "Scrambling Field",
    "type": "Tech",
    "level": 8,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self (10-foot-radius sphere)",
    "duration": "up to 1 hour",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control",
      "Utility"
    ],
    "description": "A 10-foot-radius shimmering sphere of power suppression surrounds you. Within the sphere, powers can't be cast and enhanced items become mundane. Until the power ends, the sphere moves with you, centered on you.\n\nPowers and other enhanced effects are suppressed in the sphere and can't protrude into it. A slot expended to cast a suppressed power is consumed. While an effect is suppressed, it doesn't function, but the time it spends suppressed counts against its duration.\n\n***Targeted Effects.*** Powers and other enhanced effects that target a creature or an object in the sphere have no effect on that target.\n\n***Enhanced Areas.*** The area of another power or enhanced effect, such as _explosion_, can't extend into the sphere. If the sphere overlaps an enhanced area, the part of the area that is covered by the sphere is suppressed.\n\n***Powers.*** Any active power or other enhanced effect on a creature or an object in the sphere is suppressed while the creature or object is in it.\n\n***Enhanced Items.*** The properties and powers of enhanced items are suppressed in the sphere. For example, a +1 lightsaber in the sphere functions as an unenhanced lightsaber.\n\nAn enhanced weapon's properties and powers are suppressed if it is used against a target in the sphere or wielded by an attacker in the sphere. If an enhanced weapon or a piece of enhanced ammunition fully leaves the sphere (for example, if you fire an enhanced shot or throw an enhanced vibrospear at a target outside the sphere), the enhancement of the item ceases to be suppressed as soon as it exits.\n\n***Enhanced Travel.*** Teleportation fails to work in the sphere, whether the sphere is the destination or the departure point for such enhanced travel. A portal to another location temporarily closes while in the sphere.\n\n***Creatures and Objects.*** A creature or object summoned or created by powers temporarily winks out of existence in the sphere. Such a creature instantly reappears once the space the creature occupied is no longer within the sphere.\n\n***Tech Override/Diminish Tech.*** Powers and enhanced effects such as *tech override* have no effect on the sphere. Likewise, the spheres created by different scrambling field powers don't nullify each other.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "10-foot-radius sphere moving with you: suppresses powers, enhanced items, enhanced travel/teleportation, and summoned creatures/objects inside; unaffected by tech override or diminish tech"
      ]
    },
    "activeEffects": [
      {
        "type": "combatTrait",
        "kind": "other",
        "note": "Scrambling Field (10-foot sphere moving with you): suppresses powers, enhanced items, teleportation, and summoned creatures/objects inside"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Stun Dart",
    "type": "Tech",
    "level": 8,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Control"
    ],
    "description": "You emit a tiny crippling dart at a target within range. If the target has 150 hit points or fewer, it is stunned. Otherwise, the power has no effect.\n\nThe stunned target must make a Constitution saving throw at the end of each of its turns. On a successful save, this stunning effect ends.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [],
      "saveAbility": "Constitution",
      "hpThreshold": 150
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    },
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Stunned"
      ],
      "notes": [
        "Debuff (≤150 HP, no initial save): Stunned; repeats Constitution saving throw at the end of each of its turns to end"
      ]
    },
    "turnTriggers": [
      {
        "timing": "endOfTurn",
        "actor": "target",
        "kind": "repeatSave",
        "save": {
          "ability": "Constitution"
        },
        "endOnSuccess": true,
        "note": "Stunned target makes a Constitution saving throw at the end of each of its turns, ending the stunned effect on a success."
      }
    ]
  },
  {
    "name": "Carbonite Explosion",
    "type": "Tech",
    "level": 9,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "250 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Damage",
      "Control"
    ],
    "description": "You generate an explosion of cryogenic energy in a 60-foot-radius sphere centered on a point you can see \n\nwithin range. Each creature in the affected area must make a Constitution saving throw. On a failed save, the creature takes 8d6 + 20 cold damage and is restrained for 1 minute as it is encased in carbonite. On a successful save, the creature takes half damage and is restrained until the end of its next turn. \n\nAs an action, a restrained creature can make a Strength check against your tech save DC, ending this effect on itself on a success.\n\nA creature reduced to 0 hit points by this power dies instantly, as its body shatters into frozen chunks.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 8,
          "dieSize": 6,
          "flat": 20,
          "damageType": "cold"
        }
      ],
      "saveAbility": "Constitution",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    },
    "effects": {
      "targetDebuff": true,
      "appliesConditions": [
        "Restrained"
      ],
      "notes": [
        "Debuff (60-foot-radius sphere; Constitution saving throw): 8d6 + 20 cold damage and Restrained for 1 minute on failure (half damage and Restrained until end of its next turn on success); action Strength check against tech save DC to escape; 0 HP kills instantly"
      ]
    }
  },
  {
    "name": "Greater Explosion",
    "type": "Tech",
    "level": 9,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "150 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You expell a massive explosion at a point within range. Each creature in a 40-foot-radius sphere centered on that point must make a Dexterity saving throw. A target takes 40d6 fire damage and is knocked prone on a failed save, or half as much damage on a successful one but remain standing.\n\nThe fire spreads around corners. It ignites flammable objects in the area that aren't being worn or carried.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 40,
          "dieSize": 6,
          "flat": 0,
          "damageType": "fire"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Greater Salvo",
    "type": "Tech",
    "level": 9,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "120 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Damage"
    ],
    "description": "You launch four projectiles at points you can see within range. Each creature within a 20-foot-radius sphere of each point must make a Dexterity saving throw. A creature takes 15d6 fire damage and 15d6 kinetic damage on a failed save, or half as much damage on a successful one. A creature in the area of more than one fiery burst is affected only once. \n\nThe power damages objects in the area and ignites flammable objects that aren't being worn or carried.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "save",
      "hasSave": true,
      "hasAttack": false,
      "hasArea": true,
      "hasDamage": true,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "damage",
          "diceCount": 15,
          "dieSize": 6,
          "flat": 0,
          "damageType": "fire"
        },
        {
          "kind": "damage",
          "diceCount": 15,
          "dieSize": 6,
          "flat": 0,
          "damageType": "kinetic"
        }
      ],
      "saveAbility": "Dexterity",
      "saveEffect": "half"
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Invulnerability",
    "type": "Tech",
    "level": 9,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "Self",
    "duration": "up to 10 minutes",
    "concentration": true,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "A flickering blue aura shimmers into being around you. Until the power ends, you are immune to all damage.",
    "higherLevel": "",
    "effects": {
      "notes": [
        "Immune to all damage for up to 10 minutes"
      ]
    },
    "activeEffects": [
      {
        "type": "defense",
        "kind": "immunity",
        "damageType": "all"
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": false,
      "isSelfRange": true,
      "canExtend": true,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "concentration"
    }
  },
  {
    "name": "Kolto Waves",
    "type": "Tech",
    "level": 9,
    "alignment": "",
    "castingPeriod": "Action",
    "castingPeriodText": "1 action",
    "range": "60 feet",
    "duration": "Instantaneous",
    "concentration": false,
    "ongoing": false,
    "prerequisite": "",
    "roles": [
      "Healing"
    ],
    "description": "A flood of kolto energy flows from you into injured creatures around you. You restore up to 700 hit points, divided as you choose among any number of creatures that you can see within range. Creatures healed by this power are also cured of all diseases and any effect making them blinded or deafened. This power has no effect on droids or constructs.",
    "higherLevel": "",
    "activeEffects": [],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": true,
      "isSingleTarget": false,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": [
        {
          "kind": "healing",
          "diceCount": 0,
          "dieSize": 0,
          "flat": 700,
          "damageType": "healing"
        }
      ]
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "instant"
    }
  },
  {
    "name": "Predictive AI",
    "type": "Tech",
    "level": 9,
    "alignment": "",
    "castingPeriod": "Minute",
    "castingPeriodText": "1 minute",
    "range": "Touch",
    "duration": "or until the end of your next short or long rest; whichever happens first",
    "concentration": false,
    "ongoing": true,
    "prerequisite": "",
    "roles": [
      "Utility"
    ],
    "description": "You touch a willing creature, granting them a limited AI companion that can predict the world around them. For the duration, the target can't be surprised and has advantage on attack rolls, ability checks, and saving throws. Additionally, other creatures have disadvantage on attack rolls against the target for the duration.\n\nThis power immediately ends if you cast it again before its duration ends.",
    "higherLevel": "",
    "effects": {
      "allAttackAdv": true,
      "incomingDisadvantage": true,
      "notes": [
        "Cannot be surprised; advantage on all attacks, checks, and saves; incoming attacks have disadvantage"
      ]
    },
    "activeEffects": [
      {
        "type": "combatTrait",
        "kind": "noSurprise",
        "note": "Predictive AI (until short/long rest): cannot be surprised; other creatures have disadvantage on attack rolls against you"
      },
      {
        "type": "conditionalCheckMod",
        "skills": "all",
        "mode": "advantage"
      },
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage"
      },
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Predictive AI",
        "text": "Advantage on all attack rolls until next short or long rest."
      }
    ],
    "combat": {
      "delivery": "none",
      "hasSave": false,
      "hasAttack": false,
      "hasArea": false,
      "hasDamage": false,
      "hasHealing": false,
      "isSingleTarget": true,
      "isSelfRange": false,
      "canExtend": false,
      "rolls": []
    },
    "source": "Player's Handbook",
    "durationSpec": {
      "anchor": "untilShortOrLongRest"
    }
  }
];
