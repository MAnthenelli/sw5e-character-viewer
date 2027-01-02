/* ============================================================================
   SW5e Lazy-Loaded Selectable Companion Traits Catalog (Pass R6S.6b)
   Structured Expanded Content — Companions selectable traits across all 5
   Companion Natures: Beast (35), Droid (35), Humanoid (52), Tracker Droid (28),
   and Turret (20) — 170 total traits with structured effects[].
   Excluded from static index.html; loaded on demand via loadLazyScript() and
   precached in sw.js for offline PWA play.
   ============================================================================ */

const SW5E_COMPANION_TRAITS = Object.freeze([
  {
    "id": "beast:aerial",
    "name": "Aerial",
    "nature": "beast",
    "category": "Mobility",
    "source": "Expanded Content",
    "summary": "Flying speed equal to walking speed; opportunity attacks against it have disadvantage.",
    "text": "Gains a flying speed equal to its walking speed, and opportunity attacks made against it have disadvantage.",
    "effects": [
      {
        "type": "speed",
        "mode": "fly",
        "base": "walk"
      },
      {
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Aerial",
        "pillLabel": "Opp. attacks disadv.",
        "text": "Opportunity attacks made against your companion have disadvantage.",
        "pillTone": "bonus",
        "modifiesActions": [
          "Opportunity Attack"
        ]
      }
    ]
  },
  {
    "id": "beast:amphibious",
    "name": "Amphibious",
    "nature": "beast",
    "category": "Mobility",
    "source": "Expanded Content",
    "summary": "Swimming speed equal to walking speed; breathes air and water.",
    "text": "Gains a swimming speed equal to its walking speed and can breathe both air and water.",
    "effects": [
      {
        "type": "speed",
        "mode": "swim",
        "base": "walk"
      },
      {
        "type": "biologyRule",
        "kind": "noBreathe",
        "note": "Can breathe both air and water."
      }
    ]
  },
  {
    "id": "beast:burrower",
    "name": "Burrower",
    "nature": "beast",
    "category": "Mobility",
    "source": "Expanded Content",
    "summary": "Burrowing speed equal to walking speed; blindsight 10 ft.",
    "text": "Gains a burrowing speed equal to its walking speed and blindsight out to 10 feet.",
    "effects": [
      {
        "type": "speed",
        "mode": "burrow",
        "base": "walk"
      },
      {
        "type": "sense",
        "kind": "blindsight",
        "range": 10
      }
    ]
  },
  {
    "id": "beast:charger",
    "name": "Charger",
    "nature": "beast",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "Move at least half speed straight toward target before melee hit for +1d8 damage.",
    "text": "After moving at least half its speed straight toward a target before making a melee attack, deals an extra 1d8 damage on a hit.",
    "effects": [
      {
        "type": "combatTrait",
        "kind": "chargePounce",
        "note": "Move at least half speed straight toward a target before a melee attack: +1d8 damage on a hit."
      },
      {
        "type": "attackDamageMod",
        "scope": "melee",
        "extraDice": "1d8",
        "doublesOnCrit": true,
        "conditionKind": "charge",
        "note": "After moving at least half speed straight toward a target before a melee attack."
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Charger",
        "resolutionKind": "utility",
        "targetScope": "hostile",
        "triggerEvent": "onHit",
        "triggerScope": "meleeWeapon",
        "attackerOnly": true,
        "cadence": "unlimited",
        "damage": {
          "diceCount": 1,
          "dieSize": 8,
          "damageType": "same",
          "doublesOnCrit": true
        },
        "weaponRider": {
          "phase": "onHit",
          "weaponScope": "melee",
          "hideInFreeAction": true
        },
        "summary": "After moving at least half speed straight toward target before melee hit: +1d8 extra damage."
      }
    ]
  },
  {
    "id": "beast:climber",
    "name": "Climber",
    "nature": "beast",
    "category": "Mobility",
    "source": "Expanded Content",
    "summary": "Climbing speed equal to walking speed; advantage on Strength saves and Athletics checks to climb.",
    "text": "Gains a climbing speed equal to its walking speed and has advantage on Strength saving throws and Strength (Athletics) checks involving climbing.",
    "effects": [
      {
        "type": "speed",
        "mode": "climb",
        "base": "walk"
      },
      {
        "type": "saveMod",
        "abilities": [
          "Strength"
        ],
        "mode": "advantage",
        "condition": "climbing",
        "pillLabel": "Adv Strength saves (climbing)"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Athletics"
        ],
        "mode": "advantage",
        "condition": "climbing",
        "pillLabel": "Adv Athletics (climbing)"
      }
    ]
  },
  {
    "id": "beast:closed-mind",
    "name": "Closed Mind",
    "nature": "beast",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "Advantage on Wisdom and Charisma saving throws against force powers.",
    "text": "Has advantage on Wisdom and Charisma saving throws against force powers.",
    "effects": [
      {
        "type": "saveMod",
        "abilities": [
          "Wisdom",
          "Charisma"
        ],
        "mode": "advantage",
        "condition": "against force powers",
        "pillLabel": "Adv Wisdom/Charisma saves vs force"
      }
    ]
  },
  {
    "id": "beast:darkvision",
    "name": "Darkvision",
    "nature": "beast",
    "category": "Senses",
    "source": "Expanded Content",
    "summary": "Darkvision out to 60 feet.",
    "text": "Can see in dim light within 60 feet as bright light and in darkness as dim light (shades of gray).",
    "effects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      }
    ]
  },
  {
    "id": "beast:evasive",
    "name": "Evasive",
    "nature": "beast",
    "category": "Mobility",
    "source": "Expanded Content",
    "summary": "Can take the Disengage action as a bonus action.",
    "text": "Can take the Disengage action as a bonus action on its turn.",
    "effects": [
      {
        "type": "actionUpgrade",
        "targetAction": "Disengage",
        "newZone": "bonus",
        "featureName": "Evasive",
        "standardActionId": "disengage",
        "summary": "Take the Disengage action as a bonus action."
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Evasive (Disengage)",
        "cadence": "unlimited",
        "summary": "Take the Disengage action as a bonus action.",
        "resolutionKind": "standardAction",
        "targetScope": "self",
        "standardActionId": "disengage",
        "durationSpec": {
          "anchor": "instant"
        },
        "modifiesActions": [
          "Disengage"
        ]
      }
    ]
  },
  {
    "id": "beast:force-adept",
    "name": "Force Adept",
    "nature": "beast",
    "category": "Casting",
    "source": "Expanded Content",
    "summary": "Learns one 2nd-level force power (cast once per Long Rest without force points; Wisdom or Charisma).",
    "text": "Learns one 2nd-level force power and can cast it at 2nd level once per Long Rest without expending force points (Wisdom or Charisma based on alignment).",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:force-adept",
        "name": "Force Adept",
        "max": "1",
        "recharge": "long"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Force Adept (2nd-Level Power)",
        "resolutionKind": "delegated",
        "delegateTo": "castPower",
        "delegatePowerFilter": {
          "powerType": "Force",
          "maxLevel": 2
        },
        "targetScope": "any",
        "resourceId": "comp:force-adept",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:force-adept",
          "amount": 1
        },
        "cadence": "oncePerLongRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "modifiesActions": [
          "Cast a Power"
        ],
        "summary": "Cast chosen 2nd-level force power at 2nd level without force points (once per Long Rest; Wisdom or Charisma)."
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Force Adept",
        "castingScope": {
          "powerType": "Force"
        },
        "text": "Cast chosen 2nd-level force power once per Long Rest without force points (Wisdom or Charisma)."
      }
    ],
    "prerequisite": {
      "requiresTrait": "beast:force-sensitive"
    },
    "prerequisiteText": "Force-Sensitive",
    "choiceSpec": {
      "kind": "forcePowers",
      "count": 1,
      "atWillCount": 0,
      "leveledSlots": [
        {
          "level": 2,
          "minLevel": 1,
          "poolId": "comp:force-adept"
        }
      ],
      "distinctChoice": true,
      "label": "2nd-level force power"
    }
  },
  {
    "id": "beast:force-contention",
    "name": "Force Contention",
    "nature": "beast",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "Advantage on Strength and Constitution saving throws against force powers.",
    "text": "Has advantage on Strength and Constitution saving throws against force powers.",
    "effects": [
      {
        "type": "saveMod",
        "abilities": [
          "Strength",
          "Constitution"
        ],
        "mode": "advantage",
        "condition": "against force powers",
        "pillLabel": "Adv Strength/Constitution saves vs force"
      }
    ]
  },
  {
    "id": "beast:force-sensitive",
    "name": "Force-Sensitive",
    "nature": "beast",
    "category": "Casting",
    "source": "Expanded Content",
    "summary": "Learns one at-will (delayed scaling) and one 1st-level force power (once per Long Rest; Wisdom or Charisma).",
    "text": "Learns one at-will force power (scales at 11th and 17th level) and one 1st-level force power castable once per Long Rest without force points (Wisdom or Charisma by alignment).",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:force-sensitive",
        "name": "Force-Sensitive",
        "max": "1",
        "recharge": "long"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Force-Sensitive (1st-Level Power)",
        "resolutionKind": "delegated",
        "delegateTo": "castPower",
        "delegatePowerFilter": {
          "powerType": "Force",
          "maxLevel": 1
        },
        "targetScope": "any",
        "resourceId": "comp:force-sensitive",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:force-sensitive",
          "amount": 1
        },
        "cadence": "oncePerLongRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "modifiesActions": [
          "Cast a Power"
        ],
        "summary": "Cast chosen 1st-level force power without force points (once per Long Rest; Wisdom or Charisma by alignment)."
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Force-Sensitive",
        "castingScope": {
          "powerType": "Force"
        },
        "text": "1 at-will force power (scales at 11th/17th) and 1st-level force power once per Long Rest (Wisdom or Charisma)."
      }
    ],
    "choiceSpec": {
      "kind": "forcePowers",
      "count": 2,
      "atWillCount": 1,
      "leveledSlots": [
        {
          "level": 1,
          "minLevel": 1,
          "poolId": "comp:force-sensitive"
        }
      ],
      "distinctChoice": true,
      "label": "Force power (1 at-will, 1 1st-level)"
    }
  },
  {
    "id": "beast:grappler",
    "name": "Grappler",
    "nature": "beast",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "Bonus action grapple on melee weapon hit; grappled target is also restrained while held.",
    "text": "On a melee weapon hit, can use a bonus action to grapple the target. On a success, the target is grappled and restrained, and the companion cannot attack again while holding it.",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Grappler",
        "resolutionKind": "standardAction",
        "standardActionId": "grapple",
        "targetScope": "hostile",
        "triggerEvent": "onHit",
        "cadence": "unlimited",
        "modifiesActions": [
          "Grapple & Shove"
        ],
        "riders": [
          {
            "timing": "onHit",
            "condition": "Restrained",
            "note": "Target is also restrained while grappled; companion cannot attack again while holding it."
          }
        ],
        "summary": "After a melee weapon hit, attempt to grapple; target is also restrained while held.",
        "attackerOnly": true,
        "triggerScope": "meleeWeapon"
      }
    ]
  },
  {
    "id": "beast:heavy-hide",
    "name": "Heavy Hide",
    "nature": "beast",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "Natural Armor Class becomes 14.",
    "text": "Natural hide sets Armor Class to 14.",
    "effects": [
      {
        "type": "acFormula",
        "label": "Heavy Hide",
        "base": 14,
        "abilities": []
      }
    ]
  },
  {
    "id": "beast:keen-hearing",
    "name": "Keen Hearing",
    "nature": "beast",
    "category": "Senses",
    "source": "Expanded Content",
    "summary": "Advantage on Wisdom (Perception) checks relying on hearing.",
    "text": "Has advantage on Wisdom (Perception) checks that rely on hearing.",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "hearing",
        "pillLabel": "Adv Perception (hearing)"
      }
    ]
  },
  {
    "id": "beast:keen-sight",
    "name": "Keen Sight",
    "nature": "beast",
    "category": "Senses",
    "source": "Expanded Content",
    "summary": "Advantage on Wisdom (Perception) checks relying on sight.",
    "text": "Has advantage on Wisdom (Perception) checks that rely on sight.",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "sight",
        "pillLabel": "Adv Perception (sight)"
      }
    ]
  },
  {
    "id": "beast:keen-smell",
    "name": "Keen Smell",
    "nature": "beast",
    "category": "Senses",
    "source": "Expanded Content",
    "summary": "Advantage on Wisdom (Perception) checks relying on smell.",
    "text": "Has advantage on Wisdom (Perception) checks that rely on smell.",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "smell",
        "pillLabel": "Adv Perception (smell)"
      }
    ]
  },
  {
    "id": "beast:light-hide",
    "name": "Light Hide",
    "nature": "beast",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "Natural Armor Class becomes 11 + Dexterity modifier.",
    "text": "Natural hide sets Armor Class to 11 + Dexterity modifier.",
    "effects": [
      {
        "type": "acFormula",
        "label": "Light Hide",
        "base": 11,
        "abilities": [
          "Dexterity"
        ]
      }
    ]
  },
  {
    "id": "beast:medium-hide",
    "name": "Medium Hide",
    "nature": "beast",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "Natural Armor Class becomes 13 + Dexterity modifier (max +2).",
    "text": "Natural hide sets Armor Class to 13 + Dexterity modifier (maximum +2).",
    "effects": [
      {
        "type": "acFormula",
        "label": "Medium Hide",
        "base": 13,
        "abilities": [
          "Dexterity"
        ],
        "maxDex": 2
      }
    ]
  },
  {
    "id": "beast:natural-camouflage",
    "name": "Natural Camouflage",
    "nature": "beast",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "When hiding without moving on its turn, counts as lightly obscured until it moves.",
    "text": "When attempting to hide, can choose not to move on its turn to count as lightly obscured until it moves.",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Stealth"
        ],
        "mode": "note",
        "condition": "when motionless while hiding",
        "pillLabel": "Lightly obscured if motionless",
        "modifiesActions": [
          "Hide"
        ]
      },
      {
        "type": "hideRule",
        "kind": "obscurementEligibility",
        "requiresZeroMove": true,
        "condition": "motionless on its turn (counts as lightly obscured until it moves)",
        "note": "When attempting to hide, can choose not to move on its turn to count as lightly obscured until it moves."
      }
    ]
  },
  {
    "id": "beast:nimble-reflexes",
    "name": "Nimble Reflexes",
    "nature": "beast",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "Advantage on Dexterity and Intelligence saving throws against force powers.",
    "text": "Has advantage on Dexterity and Intelligence saving throws against force powers.",
    "effects": [
      {
        "type": "saveMod",
        "abilities": [
          "Dexterity",
          "Intelligence"
        ],
        "mode": "advantage",
        "condition": "against force powers",
        "pillLabel": "Adv Dexterity/Intelligence saves vs force"
      }
    ]
  },
  {
    "id": "beast:nimble-weapon",
    "name": "Nimble Weapon",
    "nature": "beast",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "Natural weapon gains the finesse property.",
    "text": "Natural weapon gains the finesse property, allowing Dexterity or Strength for attack and damage rolls.",
    "effects": [
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "finesse": true,
          "modifiesBaseAttack": "naturalWeapon"
        }
      }
    ]
  },
  {
    "id": "beast:pack-tactics",
    "name": "Pack Tactics",
    "nature": "beast",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "Advantage on attacks against a creature with an unincapacitated ally within 5 feet.",
    "text": "Has advantage on attack rolls against a creature if at least one non-incapacitated ally is within 5 feet of the target.",
    "effects": [
      {
        "type": "combatTrait",
        "kind": "packTactics",
        "allyRadiusFeet": 5,
        "note": "Advantage on attack rolls against a creature if at least one non-incapacitated ally is within 5 feet of the target."
      },
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Pack Tactics",
        "text": "Advantage on attack rolls when a non-incapacitated ally is within 5 feet of the target."
      }
    ]
  },
  {
    "id": "beast:pouncer",
    "name": "Pouncer",
    "nature": "beast",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "Move half speed straight + melee hit: Strength save or knocked prone and bonus-action attack.",
    "text": "After moving at least half its speed straight toward a creature and hitting with a melee attack, the target makes a Strength save (DC 8 + Proficiency Bonus + Strength modifier; advantage if larger) or falls prone, allowing a bonus-action attack.",
    "effects": [
      {
        "type": "combatTrait",
        "kind": "chargePounce",
        "saveAbility": "Strength",
        "note": "Move at least half speed straight toward target and hit in melee: DC {dcSTR} Strength save (advantage if larger) or prone, enabling a bonus-action attack."
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Pouncer Follow-Up",
        "resolutionKind": "delegated",
        "delegateTo": "weaponAttack",
        "targetScope": "hostile",
        "triggerEvent": "onHit",
        "cadence": "unlimited",
        "save": {
          "ability": "Strength",
          "dcFormula": "8 + PB + strMod",
          "saveEffect": "none"
        },
        "riders": [
          {
            "timing": "onFailedSave",
            "condition": "Prone",
            "note": "Target has advantage on the save if larger than the companion."
          }
        ],
        "summary": "When a charging melee hit knocks the target prone (Strength save), make one bonus-action attack.",
        "attackerOnly": true,
        "triggerScope": "meleeWeapon",
        "delegateWeaponScope": "melee"
      }
    ]
  },
  {
    "id": "beast:powerful-build",
    "name": "Powerful Build",
    "nature": "beast",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "Carrying capacity and push/drag/lift weight doubles (triples if already doubled).",
    "text": "Carrying capacity and push, drag, or lift weight doubles (or triples if already doubled).",
    "effects": [
      {
        "type": "sizeMod",
        "carryMultiplier": 2
      }
    ]
  },
  {
    "id": "beast:rampager",
    "name": "Rampager",
    "nature": "beast",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "On reducing a creature to 0 HP with a melee attack, bonus action to move half speed and attack.",
    "text": "When it reduces a creature to 0 hit points with a melee attack on its turn, can use a bonus action to move up to half its speed and make a melee attack.",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Rampager",
        "resolutionKind": "delegated",
        "delegateTo": "weaponAttack",
        "targetScope": "hostile",
        "triggerEvent": "onKill",
        "cadence": "unlimited",
        "summary": "After dropping a foe to 0 HP in melee, move up to half speed and make a melee attack.",
        "attackerOnly": true,
        "triggerScope": "meleeWeapon",
        "delegateWeaponScope": "melee",
        "ownTurnOnly": true
      }
    ]
  },
  {
    "id": "beast:ranged-weapon",
    "name": "Ranged Weapon",
    "nature": "beast",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "Gains a natural ranged weapon (30/90 ft., kinetic, natural weapon damage die).",
    "text": "Gains a natural ranged weapon (range 30/90 feet) dealing kinetic damage equal to its natural weapon damage die.",
    "effects": [
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Natural Ranged Weapon",
          "ranged": true,
          "attackKind": "rangedWeapon",
          "ability": "Dexterity",
          "rangeNormal": 30,
          "rangeLong": 90,
          "damageDieRef": "naturalWeapon",
          "damageType": "kinetic",
          "synthesizesAction": true
        }
      }
    ]
  },
  {
    "id": "beast:reach-weapon",
    "name": "Reach Weapon",
    "nature": "beast",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "Gains a natural melee weapon with the reach property (10 ft., natural weapon die).",
    "text": "Gains a natural weapon with the reach property dealing kinetic damage equal to its natural weapon damage die.",
    "effects": [
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "reach": true,
          "reachFeet": 10,
          "damageDieRef": "naturalWeapon",
          "damageType": "kinetic",
          "modifiesBaseAttack": "naturalWeapon"
        }
      }
    ]
  },
  {
    "id": "beast:size-small",
    "name": "Size: Small",
    "nature": "beast",
    "category": "Size",
    "source": "Expanded Content",
    "summary": "Size becomes Small; +level+1 HP, 1d6 Hit Die, 1d6 natural weapon, 25 ft. walk speed.",
    "text": "Size becomes Small; gains level + 1 hit points, Hit Die becomes d6, natural weapon die becomes d6, and walking speed increases to 25 feet.",
    "effects": [
      {
        "type": "sizeMod",
        "sizeOverride": "Small"
      }
    ],
    "sizeStep": {
      "size": "Small",
      "hitDieSize": 6,
      "walkSpeed": 25,
      "naturalWeaponDie": 6
    }
  },
  {
    "id": "beast:size-medium",
    "name": "Size: Medium",
    "nature": "beast",
    "category": "Size",
    "source": "Expanded Content",
    "summary": "Size becomes Medium; +level+1 HP, 1d8 Hit Die, 1d8 natural weapon, 30 ft. walk speed.",
    "text": "Size becomes Medium; gains level + 1 hit points, Hit Die becomes d8, natural weapon die becomes d8, and walking speed increases to 30 feet.",
    "effects": [
      {
        "type": "sizeMod",
        "sizeOverride": "Medium"
      }
    ],
    "prerequisite": {
      "requiresTrait": "beast:size-small"
    },
    "prerequisiteText": "Size: Small",
    "sizeStep": {
      "size": "Medium",
      "hitDieSize": 8,
      "walkSpeed": 30,
      "naturalWeaponDie": 8
    }
  },
  {
    "id": "beast:size-large",
    "name": "Size: Large",
    "nature": "beast",
    "category": "Size",
    "source": "Expanded Content",
    "summary": "Size becomes Large; +level+1 HP, 1d10 Hit Die, 1d10 natural weapon, 35 ft. walk speed.",
    "text": "Size becomes Large; gains level + 1 hit points, Hit Die becomes d10, natural weapon die becomes d10, and walking speed increases to 35 feet.",
    "effects": [
      {
        "type": "sizeMod",
        "sizeOverride": "Large"
      }
    ],
    "prerequisite": {
      "requiresTrait": "beast:size-medium"
    },
    "prerequisiteText": "Size: Medium",
    "sizeStep": {
      "size": "Large",
      "hitDieSize": 10,
      "walkSpeed": 35,
      "naturalWeaponDie": 10
    }
  },
  {
    "id": "beast:size-huge",
    "name": "Size: Huge",
    "nature": "beast",
    "category": "Size",
    "source": "Expanded Content",
    "summary": "Size becomes Huge (9th level); +level+1 HP, 1d12 Hit Die, 1d12 natural weapon, 40 ft. walk speed.",
    "text": "Size becomes Huge; gains level + 1 hit points, Hit Die becomes d12, natural weapon die becomes d12, and walking speed increases to 40 feet.",
    "effects": [
      {
        "type": "sizeMod",
        "sizeOverride": "Huge"
      }
    ],
    "prerequisite": {
      "minLevel": 9,
      "requiresTrait": "beast:size-large"
    },
    "prerequisiteText": "9th level, Size: Large",
    "sizeStep": {
      "size": "Huge",
      "hitDieSize": 12,
      "walkSpeed": 40,
      "naturalWeaponDie": 12
    }
  },
  {
    "id": "beast:sturdy-legged",
    "name": "Sturdy-Legged",
    "nature": "beast",
    "category": "Mobility",
    "source": "Expanded Content",
    "summary": "20 ft. long jump / 10 ft. high jump without running start; advantage on saves vs prone.",
    "text": "Long jump is up to 20 feet and high jump up to 10 feet with or without a running start; advantage on Strength and Dexterity saves against being knocked prone.",
    "effects": [
      {
        "type": "speed",
        "mode": "walk",
        "note": "Long jump up to 20 ft. and high jump up to 10 ft., with or without a running start."
      },
      {
        "type": "saveMod",
        "abilities": [
          "Strength",
          "Dexterity"
        ],
        "mode": "advantage",
        "condition": "against being knocked prone",
        "pillLabel": "Adv Strength/Dexterity saves vs prone"
      }
    ]
  },
  {
    "id": "beast:swift",
    "name": "Swift",
    "nature": "beast",
    "category": "Mobility",
    "source": "Expanded Content",
    "summary": "Can take the Dash action as a bonus action.",
    "text": "Can take the Dash action as a bonus action on its turn.",
    "effects": [
      {
        "type": "actionUpgrade",
        "targetAction": "Dash",
        "newZone": "bonus",
        "featureName": "Swift",
        "standardActionId": "dash",
        "summary": "Take the Dash action as a bonus action."
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Swift (Dash)",
        "cadence": "unlimited",
        "summary": "Take the Dash action as a bonus action.",
        "resolutionKind": "standardAction",
        "targetScope": "self",
        "standardActionId": "dash",
        "durationSpec": {
          "anchor": "instant"
        },
        "modifiesActions": [
          "Dash"
        ]
      }
    ]
  },
  {
    "id": "beast:tremorsense",
    "name": "Tremorsense",
    "nature": "beast",
    "category": "Senses",
    "source": "Expanded Content",
    "summary": "Gains tremorsense out to 30 feet.",
    "text": "Gains tremorsense out to 30 feet.",
    "effects": [
      {
        "type": "sense",
        "kind": "tremorsense",
        "range": 30
      }
    ]
  },
  {
    "id": "beast:venomous-weapon",
    "name": "Venomous Weapon",
    "nature": "beast",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "Natural weapon hits force a Constitution save or poison target until end of its next turn.",
    "text": "On dealing damage with its natural weapon, the target must succeed on a Constitution save (DC 8 + Proficiency Bonus + Constitution modifier) or become poisoned until the end of its next turn.",
    "effects": [
      {
        "type": "conditionRule",
        "condition": "Poisoned",
        "mode": "inflict",
        "save": {
          "ability": "Constitution",
          "dcFormula": "8 + PB + conMod"
        },
        "durationSpec": {
          "anchor": "endOfTargetNextTurn"
        },
        "targetScope": "hostile",
        "note": "On dealing damage with its natural weapon, the target must succeed on a DC {dcCON} Constitution save or become poisoned until the end of its next turn."
      },
      {
        "type": "attackDamageMod",
        "scope": "melee",
        "onHitDebuff": {
          "condition": "Poisoned",
          "save": {
            "ability": "Constitution",
            "dcFormula": "8 + PB + conMod",
            "saveEffect": "none"
          },
          "durationSpec": {
            "anchor": "endOfTargetNextTurn"
          },
          "note": "Natural weapon hits: Constitution save or poisoned until end of target's next turn."
        },
        "note": "Natural weapon hits: DC {dcCON} Constitution save or poisoned until the end of its next turn."
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Venomous Weapon",
        "resolutionKind": "targeted",
        "targetScope": "hostile",
        "triggerEvent": "onHit",
        "triggerScope": "meleeWeapon",
        "attackerOnly": true,
        "cadence": "unlimited",
        "save": {
          "ability": "Constitution",
          "dcFormula": "8 + PB + conMod",
          "saveEffect": "none"
        },
        "riders": [
          {
            "timing": "onFailedSave",
            "condition": "Poisoned",
            "durationSpec": {
              "anchor": "endOfTargetNextTurn"
            },
            "note": "Target is poisoned until the end of its next turn."
          }
        ],
        "weaponRider": {
          "phase": "onHit",
          "weaponScope": "melee",
          "hideInFreeAction": true
        },
        "summary": "Natural weapon hit: DC {dcCON} Constitution save or poisoned until end of target's next turn."
      }
    ]
  },
  {
    "id": "droid:alarm-protocol",
    "name": "Alarm Protocol",
    "nature": "droid",
    "category": "Senses",
    "source": "Expanded Content",
    "summary": "+5 bonus to initiative; neither you nor your companion can be surprised while conscious.",
    "text": "Grants a +5 bonus to initiative, and neither you nor your companion can be surprised while your companion is conscious.",
    "effects": [
      {
        "type": "initiativeMod",
        "bonus": 5
      },
      {
        "type": "combatTrait",
        "kind": "noSurprise",
        "note": "You and your companion cannot be surprised while conscious."
      }
    ]
  },
  {
    "id": "droid:analysis-protocol",
    "name": "Analysis Protocol",
    "nature": "droid",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "Class I (9th level): bonus action analyze target within 60 ft. (Intelligence attacks or ally +½ Intelligence mod).",
    "text": "As a bonus action, analyze a visible target within 60 feet for 1 minute: use Intelligence for finesse/blaster attacks against hostile targets, or grant a friendly target +½ Intelligence modifier (min +1) on one roll (once per Short Rest per ally).",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Analysis Protocol",
        "resolutionKind": "targeted",
        "targetScope": "any",
        "cadence": "unlimited",
        "durationSpec": {
          "anchor": "timed",
          "value": 1,
          "unit": "minute"
        },
        "modifiesActions": [
          "Attack"
        ],
        "summary": "Analyze target within 60 ft. (1 min): Intelligence attacks vs foe or +½ Intelligence mod to 1 ally roll."
      }
    ],
    "prerequisite": {
      "minLevel": 9,
      "droidClass": "Class I"
    },
    "prerequisiteText": "9th level, Class I Droid"
  },
  {
    "id": "droid:arm-cannons",
    "name": "Arm Cannons",
    "nature": "droid",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "Dual arm cannons (2 charges per Long Rest, +1 per repeat up to 4): cast Overload at 1 charge/level.",
    "text": "Installs dual arm cannons with 2 charges (regains all after a Long Rest). As an action, spend 1 charge per level to cast the Overload tech power using the companion's tech save DC. Repeatable up to 4 charges.",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:arm-cannons",
        "name": "Arm Cannons",
        "max": "2",
        "recharge": "long"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Arm Cannons (Overload)",
        "resolutionKind": "delegated",
        "delegateTo": "castPower",
        "delegateActionName": "Overload",
        "delegatePowerFilter": {
          "powerType": "Tech",
          "costPerPowerLevel": 1
        },
        "targetScope": "hostile",
        "resourceId": "comp:arm-cannons",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:arm-cannons",
          "amount": 1,
          "maxAmount": 4,
          "perPowerLevel": true
        },
        "cadence": "unlimited",
        "modifiesActions": [
          "Cast a Power"
        ],
        "summary": "Spend 1+ charges to cast Overload using companion tech save DC."
      },
      {
        "type": "grantPower",
        "power": "Overload",
        "powerType": "tech",
        "countsAgainstKnown": false,
        "castingAbility": "Intelligence"
      }
    ],
    "repeatable": true,
    "maxCount": 3
  },
  {
    "id": "droid:back-up-protocol",
    "name": "Back-Up Protocol",
    "nature": "droid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "Once per Long Rest, dropping to 0 HP reduces HP to 1 instead.",
    "text": "Emergency reboot prevents shutdown: once per Long Rest, when reduced to 0 hit points, drops to 1 hit point instead.",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:backup-protocol",
        "name": "Back-Up Protocol",
        "max": "1",
        "recharge": "long"
      },
      {
        "type": "zeroHpStopper",
        "name": "Back-Up Protocol",
        "mode": "auto",
        "resourceId": "comp:backup-protocol",
        "note": "Drop to 1 HP instead of 0 HP (once per Long Rest)."
      }
    ]
  },
  {
    "id": "droid:celerity-augment",
    "name": "Celerity Augment",
    "nature": "droid",
    "category": "Mobility",
    "source": "Expanded Content",
    "summary": "Walking speed increases by 10 feet.",
    "text": "Increases the companion's walking speed by 10 feet.",
    "effects": [
      {
        "type": "speed",
        "mode": "walk",
        "bonus": 10
      }
    ]
  },
  {
    "id": "droid:charisma-chip",
    "name": "Charisma Chip",
    "nature": "droid",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "Class III: reaction (once per Short Rest) to grant a visible ally advantage on one check, attack, or save.",
    "text": "As a reaction when a visible ally makes an ability check, attack roll, or saving throw, grant them advantage on the roll (once per Short Rest).",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:charisma-chip",
        "name": "Charisma Chip",
        "max": "1",
        "recharge": "short"
      },
      {
        "type": "actionGrant",
        "zone": "reaction",
        "reactionKind": "standard",
        "name": "Charisma Chip",
        "resolutionKind": "targeted",
        "targetScope": "allies",
        "resourceId": "comp:charisma-chip",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:charisma-chip",
          "amount": 1
        },
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "triggerEvent": [
          "onAttack",
          "onSave"
        ],
        "reactionPhase": "preDamage",
        "reactionModifierKind": "grantAdvantage",
        "singleAttack": true,
        "summary": "Grant a visible ally advantage on one check, attack, or save."
      }
    ],
    "prerequisite": {
      "droidClass": "Class III"
    },
    "prerequisiteText": "Class III Droid"
  },
  {
    "id": "droid:darkvision-optics",
    "name": "Darkvision Optics",
    "nature": "droid",
    "category": "Senses",
    "source": "Expanded Content",
    "summary": "Darkvision 60 feet (or +30 feet if already has darkvision).",
    "text": "Grants darkvision to 60 feet, or extends existing darkvision by 30 feet.",
    "effects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60,
        "extend": true,
        "extendRange": 30
      }
    ]
  },
  {
    "id": "droid:durability-module",
    "name": "Durability Module",
    "nature": "droid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "+2 Max HP per level; minimum Hit Die healing equals 2 × Constitution modifier (min 2).",
    "text": "Increases maximum hit points by twice the companion's level (+2/level), and rolling a Hit Die restores at least twice its Constitution modifier (minimum 2).",
    "effects": [
      {
        "type": "hpMod",
        "perLevel": 2,
        "hitDieMin": "max(2, 2*CON_mod)"
      }
    ]
  },
  {
    "id": "droid:emergency-mode",
    "name": "Emergency Mode",
    "nature": "droid",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "When Back-Up Protocol triggers, reaction to make one attack (advantage vs triggering attacker).",
    "text": "When Back-Up Protocol activates, can use its reaction to make one attack roll against a target in range (with advantage if targeting the source of the 0-HP damage).",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "reaction",
        "reactionKind": "standard",
        "name": "Emergency Mode",
        "resolutionKind": "delegated",
        "delegateTo": "weaponAttack",
        "delegateWeaponScope": "any",
        "targetScope": "hostile",
        "triggerEvent": "onTakeDamage",
        "reactionPhase": "damagePhase",
        "cadence": "unlimited",
        "summary": "On Back-Up Protocol trigger, make 1 attack (advantage vs damage source).",
        "reactionModifierKind": "retaliate"
      }
    ],
    "prerequisite": {
      "requiresTrait": "droid:back-up-protocol"
    },
    "prerequisiteText": "Back-Up Protocol"
  },
  {
    "id": "droid:energy-shield",
    "name": "Energy Shield",
    "nature": "droid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "1 charge per Long Rest (+1 per repeat up to 3): action to cast Energy Shield tech power.",
    "text": "Installs an energy shield with 1 charge (regains all after a Long Rest; repeatable up to 3 charges). As an action, spend 1 charge to cast the Energy Shield tech power.",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:energy-shield",
        "name": "Energy Shield",
        "max": "1",
        "recharge": "long"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Energy Shield",
        "resolutionKind": "delegated",
        "delegateTo": "castPower",
        "delegateActionName": "Energy Shield",
        "delegatePowerFilter": {
          "powerType": "Tech"
        },
        "targetScope": "self",
        "resourceId": "comp:energy-shield",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:energy-shield",
          "amount": 1
        },
        "cadence": "unlimited",
        "modifiesActions": [
          "Cast a Power"
        ],
        "summary": "Spend 1 charge to cast Energy Shield."
      },
      {
        "type": "grantPower",
        "power": "Energy Shield",
        "powerType": "tech",
        "countsAgainstKnown": false,
        "castingAbility": "Intelligence"
      }
    ],
    "repeatable": true,
    "maxCount": 3
  },
  {
    "id": "droid:false-combustion",
    "name": "False Combustion",
    "nature": "droid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "Class II: reaction on taking damage to feign destruction for 1 minute (Investigation DC = tech DC).",
    "text": "As a reaction when taking damage, feign an explosion and appear destroyed for 1 minute (creatures inspecting must pass an Intelligence (Investigation) check vs tech save DC).",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "reaction",
        "reactionKind": "standard",
        "name": "False Combustion",
        "resolutionKind": "utility",
        "targetScope": "self",
        "triggerEvent": "onTakeDamage",
        "reactionPhase": "damagePhase",
        "reactionModifierKind": "utility",
        "cadence": "unlimited",
        "durationSpec": {
          "anchor": "timed",
          "value": 1,
          "unit": "minute"
        },
        "summary": "On taking damage, feign destruction for 1 minute (Investigation vs tech DC)."
      }
    ],
    "prerequisite": {
      "droidClass": "Class II"
    },
    "prerequisiteText": "Class II Droid"
  },
  {
    "id": "droid:fighting-style-protocol",
    "name": "Fighting Style Protocol",
    "nature": "droid",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "Adopts one Fighting Style option from Player's Handbook Chapter 6.",
    "text": "Learns one Fighting Style option from Chapter 6 of the Player's Handbook (each style may be taken only once).",
    "effects": [
      {
        "type": "combatOptionGrant",
        "kind": "fightingStyle",
        "count": 1
      }
    ]
  },
  {
    "id": "droid:flamethrower",
    "name": "Flamethrower",
    "nature": "droid",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "At-will Jet of Flame (unscaled) + 1 charge per Long Rest (+1 per repeat up to 3) for Flame Sweep.",
    "text": "As an action, cast Jet of Flame (no higher-level scaling) or spend 1+ charges (once per Long Rest, repeatable up to 3) to cast Flame Sweep using companion tech save DC.",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:flamethrower",
        "name": "Flamethrower",
        "max": "1",
        "recharge": "long"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Flamethrower",
        "resolutionKind": "delegated",
        "delegateTo": "castPower",
        "delegateActionNames": [
          "Jet of Flame",
          "Flame Sweep"
        ],
        "delegatePowerFilter": {
          "powerType": "Tech",
          "costPerPowerLevel": 1
        },
        "targetScope": "hostile",
        "resourceId": "comp:flamethrower",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:flamethrower",
          "amount": 1,
          "maxAmount": 3,
          "perPowerLevel": true
        },
        "cadence": "unlimited",
        "modifiesActions": [
          "Cast a Power"
        ],
        "summary": "Cast Jet of Flame (at-will) or spend 1+ charges for Flame Sweep."
      },
      {
        "type": "grantPower",
        "power": "Jet of Flame",
        "powerType": "tech",
        "countsAgainstKnown": false,
        "atWill": true,
        "castingAbility": "Intelligence"
      },
      {
        "type": "grantPower",
        "power": "Flame Sweep",
        "powerType": "tech",
        "countsAgainstKnown": false,
        "castingAbility": "Intelligence"
      }
    ],
    "repeatable": true,
    "maxCount": 3
  },
  {
    "id": "droid:four-armed-combatant",
    "name": "Four-Armed Combatant",
    "nature": "droid",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "Class IV: four independent arms (benefit from 2 at a time); climbing speed when 3+ arms free.",
    "text": "Adds two independent arms (benefit from items in two arms at a time; switch 1/round no action). Gains a climbing speed equal to walking speed while at least 3 arms are free.",
    "effects": [
      {
        "type": "speed",
        "mode": "climb",
        "base": "walk",
        "note": "Requires at least 3 arms free."
      },
      {
        "type": "combatTrait",
        "kind": "fourArmed",
        "cadence": "oncePerRound",
        "note": "Four independent arms (benefit from items in 2 arms at a time; switch active pair once per round, no action)."
      }
    ],
    "prerequisite": {
      "droidClass": "Class IV"
    },
    "prerequisiteText": "Class IV Droid"
  },
  {
    "id": "droid:heavy-plating",
    "name": "Heavy Plating",
    "nature": "droid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "Proficiency in heavy armor (or critical hits become normal hits in integrated heavy armor).",
    "text": "Gains proficiency in heavy armor; if already proficient, critical hits against it become normal hits while heavy armor is integrated.",
    "effects": [
      {
        "type": "proficiency",
        "kind": "armor",
        "target": "Heavy"
      },
      {
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Heavy Plating",
        "pillLabel": "Crits become normal hits in heavy armor (if already prof.)",
        "pillTone": "bonus",
        "text": "If already proficient in heavy armor, critical hits against it become normal hits while heavy armor is integrated."
      }
    ],
    "prerequisite": {
      "requiresArmorProf": "Medium"
    },
    "prerequisiteText": "Proficiency with medium armor"
  },
  {
    "id": "droid:interface-protocol",
    "name": "Interface Protocol",
    "nature": "droid",
    "category": "Interface",
    "source": "Expanded Content",
    "summary": "Becomes a valid target of the Tracker Droid Interface tech power.",
    "text": "Configures the droid as a valid target for the Tracker Droid Interface tech power.",
    "effects": [
      {
        "type": "contextualNote",
        "surface": "casting",
        "castingScope": {
          "powerType": "Tech"
        },
        "title": "Interface Protocol",
        "text": "Valid target for the Tracker Droid Interface tech power."
      }
    ]
  },
  {
    "id": "droid:light-plating",
    "name": "Light Plating",
    "nature": "droid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "Proficiency in light armor (or +5 ft. speed while light armor is integrated).",
    "text": "Gains proficiency in light armor; if already proficient, walking speed increases by 5 feet while light armor is integrated.",
    "effects": [
      {
        "type": "proficiency",
        "kind": "armor",
        "target": "Light"
      },
      {
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Light Plating",
        "pillLabel": "+5 ft speed in light armor (if already prof.)",
        "pillTone": "bonus",
        "text": "If already proficient in light armor, walking speed increases by 5 feet while light armor is integrated."
      }
    ]
  },
  {
    "id": "droid:martial-protocol",
    "name": "Martial Protocol",
    "nature": "droid",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "Class IV (9th level): learns 2 Fighter maneuvers and gains 2d4 superiority dice (Short or Long Rest).",
    "text": "Learns two maneuvers available to Fighters (DC 8 + Proficiency Bonus + Strength or Dexterity modifier) and gains 2d4 superiority dice recharging on a Short or Long Rest.",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:martial-protocol",
        "name": "Superiority Dice",
        "max": "2",
        "die": "d4",
        "recharge": "short"
      },
      {
        "type": "combatOptionGrant",
        "kind": "maneuver",
        "count": 2,
        "superiorityDice": 2
      }
    ],
    "prerequisite": {
      "minLevel": 9,
      "droidClass": "Class IV"
    },
    "prerequisiteText": "9th level, Class IV Droid"
  },
  {
    "id": "droid:medium-plating",
    "name": "Medium Plating",
    "nature": "droid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "Proficiency in medium armor (or max Dexterity bonus to AC becomes +3 in integrated medium armor).",
    "text": "Gains proficiency in medium armor; if already proficient, maximum Dexterity bonus to AC increases to +3 while medium armor is integrated.",
    "effects": [
      {
        "type": "proficiency",
        "kind": "armor",
        "target": "Medium"
      },
      {
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Medium Plating",
        "pillLabel": "Max +3 Dexterity to AC in medium armor (if already prof.)",
        "pillTone": "bonus",
        "text": "If already proficient in medium armor, maximum Dexterity bonus to AC increases to +3 while medium armor is integrated."
      }
    ],
    "prerequisite": {
      "requiresArmorProf": "Light"
    },
    "prerequisiteText": "Proficiency with light armor"
  },
  {
    "id": "droid:memory-protocol",
    "name": "Memory Protocol",
    "nature": "droid",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "Class I: recalls anything read and understood within the past month.",
    "text": "Can accurately recall anything it has read and understood over the past month (books, maps, signs, lists).",
    "effects": [
      {
        "type": "contextualNote",
        "surface": "skills",
        "title": "Memory Protocol",
        "pillLabel": "1-month eidetic recall",
        "text": "Recalls anything read and understood in the past month."
      }
    ],
    "prerequisite": {
      "droidClass": "Class I"
    },
    "prerequisiteText": "Class I Droid"
  },
  {
    "id": "droid:observant-protocol",
    "name": "Observant Protocol",
    "nature": "droid",
    "category": "Senses",
    "source": "Expanded Content",
    "summary": "Reads lips in known languages; +5 (advantage) to passive Perception and Investigation.",
    "text": "Can read lips for understood languages and counts as having advantage (+5) on passive Wisdom (Perception) and passive Intelligence (Investigation) scores.",
    "effects": [
      {
        "type": "passiveMod",
        "skill": "Perception",
        "bonus": 5
      },
      {
        "type": "passiveMod",
        "skill": "Investigation",
        "bonus": 5
      },
      {
        "type": "contextualNote",
        "surface": "skills",
        "skills": [
          "Perception"
        ],
        "title": "Observant Protocol (Lip Reading)",
        "pillLabel": "Read lips (known languages)",
        "text": "Can read lips of any creature speaking a language it understands if it can see the creature's mouth."
      }
    ],
    "prerequisite": {
      "requiresTrait": "droid:alarm-protocol"
    },
    "prerequisiteText": "Alarm Protocol"
  },
  {
    "id": "droid:performance-protocol",
    "name": "Performance Protocol",
    "nature": "droid",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "Class III (9th level): advantage on Performance; bonus action ally +Charisma mod (Charisma mod per Long Rest).",
    "text": "Grants advantage on Charisma (Performance) checks and a bonus action (Charisma modifier uses per Long Rest) to grant an ally within 30 feet +Charisma modifier (min +1) to their next attack, check, or save.",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Performance"
        ],
        "mode": "advantage",
        "pillLabel": "Adv Performance"
      },
      {
        "type": "resourcePool",
        "id": "comp:performance-protocol",
        "name": "Performance Protocol",
        "max": "max(1, chaMod)",
        "recharge": "long"
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Performance Protocol",
        "resolutionKind": "targeted",
        "targetScope": "allies",
        "auraRadius": "30 ft.",
        "resourceId": "comp:performance-protocol",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:performance-protocol",
          "amount": 1
        },
        "cadence": "unlimited",
        "durationSpec": {
          "anchor": "startOfOwnNextTurn"
        },
        "summary": "Motivate ally within 30 ft.: +{chaModMin1} to first roll before next turn.",
        "nextAttackMod": {
          "trigger": "onUse",
          "target": "allyWithin30ft",
          "mode": "bonus",
          "bonusFormula": "max(1, chaMod)",
          "appliesTo": [
            "attack",
            "check",
            "save"
          ],
          "uses": 1,
          "durationSpec": {
            "anchor": "startOfOwnNextTurn"
          },
          "note": "Ally within 30 feet adds +{chaModMin1} to their first attack roll, ability check, or saving throw before the start of your next turn."
        }
      }
    ],
    "prerequisite": {
      "minLevel": 9,
      "droidClass": "Class III"
    },
    "prerequisiteText": "9th level, Class III Droid"
  },
  {
    "id": "droid:powerful-droid",
    "name": "Powerful Droid",
    "nature": "droid",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "Class V: carrying capacity and push/drag/lift weight doubles (triples if already doubled).",
    "text": "Carrying capacity and push, drag, or lift weight doubles (or triples if already doubled).",
    "effects": [
      {
        "type": "sizeMod",
        "carryMultiplier": 2
      }
    ],
    "prerequisite": {
      "droidClass": "Class V"
    },
    "prerequisiteText": "Class V Droid"
  },
  {
    "id": "droid:power-core",
    "name": "Power Core",
    "nature": "droid",
    "category": "Chassis",
    "source": "Expanded Content",
    "summary": "Repeatable: +level+1 Max HP and Hit Die increases by one step (d6→d8→d10→d12).",
    "text": "Increases hit point maximum by level + 1 and steps Hit Die up one size (d6 to d8, d8 to d10, or d10 to d12). Can be chosen multiple times.",
    "effects": [
      {
        "type": "contextualNote",
        "surface": "defenses",
        "text": "Hit Die steps up one size (d6 to d8, d8 to d10, or d10 to d12); repeatable up to 3 times."
      }
    ],
    "repeatable": true,
    "maxCount": 3,
    "hitDieStepUp": true
  },
  {
    "id": "droid:powerful-grip",
    "name": "Powerful Grip",
    "nature": "droid",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "Class V (9th level): bonus action grapple on melee hit with free hand; free extra attack if grapple succeeds.",
    "text": "After hitting with a melee weapon attack while having a free hand, can bonus action grapple; on success, immediately makes one additional attack against the target.",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Powerful Grip",
        "resolutionKind": "standardAction",
        "standardActionId": "grapple",
        "targetScope": "hostile",
        "triggerEvent": "onHit",
        "cadence": "unlimited",
        "modifiesActions": [
          "Grapple & Shove"
        ],
        "summary": "After melee hit with free hand, grapple target; free extra attack on success.",
        "attackerOnly": true,
        "triggerScope": "meleeWeapon",
        "riders": [
          {
            "timing": "onHit",
            "note": "Requires a free hand; on a successful grapple, immediately make one additional attack against the target."
          }
        ]
      }
    ],
    "prerequisite": {
      "minLevel": 9,
      "droidClass": "Class V"
    },
    "prerequisiteText": "9th level, Class V Droid"
  },
  {
    "id": "droid:proficiency-protocol",
    "name": "Proficiency Protocol",
    "nature": "droid",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "Repeatable: gains proficiency in one skill or tool of your choice.",
    "text": "Installs a skill or tool proficiency of your choice. Can be selected multiple times.",
    "effects": [
      {
        "type": "proficiency",
        "kind": "skillOrTool",
        "target": "Chosen Skill or Tool",
        "rank": 1
      }
    ],
    "repeatable": true,
    "maxCount": 6,
    "choiceSpec": {
      "kind": "skillOrTool",
      "count": 1,
      "distinctChoice": true,
      "label": "Skill or Tool"
    }
  },
  {
    "id": "droid:rapid-reconstructor",
    "name": "Rapid Reconstructor",
    "nature": "droid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "5th level: bonus action to spend one Hit Die to recover hit points.",
    "text": "As a bonus action, can spend one of its Hit Dice to recover hit points.",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Rapid Reconstructor",
        "resolutionKind": "utility",
        "targetScope": "self",
        "effect": "spendHitDie",
        "cost": {
          "pool": "hitDice",
          "amount": 1
        },
        "cadence": "unlimited",
        "durationSpec": {
          "anchor": "instant"
        },
        "summary": "Spend 1 companion Hit Die to recover hit points."
      }
    ],
    "prerequisite": {
      "minLevel": 5
    },
    "prerequisiteText": "5th level"
  },
  {
    "id": "droid:repulsor-coil",
    "name": "Repulsor Coil",
    "nature": "droid",
    "category": "Mobility",
    "source": "Expanded Content",
    "summary": "Class II (9th level): flying speed equal to walking speed (halved in integrated medium/heavy armor).",
    "text": "Gains a flying speed equal to its walking speed (halved while medium or heavy armor is integrated).",
    "effects": [
      {
        "type": "speed",
        "mode": "fly",
        "base": "walk",
        "armorHalved": true,
        "note": "Flying speed halved while medium or heavy armor is integrated."
      }
    ],
    "prerequisite": {
      "minLevel": 9,
      "droidClass": "Class II"
    },
    "prerequisiteText": "9th level, Class II Droid"
  },
  {
    "id": "droid:sensor-augmentation",
    "name": "Sensor Augmentation",
    "nature": "droid",
    "category": "Senses",
    "source": "Expanded Content",
    "summary": "Advantage detecting secret doors and on saves vs traps; resistance to trap damage; normal-pace trap search.",
    "text": "Grants advantage on Perception/Investigation checks for secret doors, advantage on saves against traps, resistance to trap damage, and normal-pace trap searching.",
    "effects": [
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage",
        "condition": "against traps",
        "pillLabel": "Adv saves vs traps"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception",
          "Investigation"
        ],
        "mode": "advantage",
        "condition": "detecting secret doors",
        "pillLabel": "Adv secret doors"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "all",
        "condition": "damage dealt by traps",
        "sourceFilter": "traps"
      },
      {
        "type": "contextualNote",
        "surface": "skills",
        "skills": [
          "Perception"
        ],
        "title": "Sensor Augmentation",
        "pillLabel": "Trap search at normal pace",
        "text": "Can search for traps while traveling at a normal pace."
      }
    ]
  },
  {
    "id": "droid:shard-modification",
    "name": "Shard Modification",
    "nature": "droid",
    "category": "Casting",
    "source": "Expanded Content",
    "summary": "Loses Force Insensitive; casts Sense Force 1/day (Wisdom or Charisma).",
    "text": "Houses a sentient Shard crystal: loses the Force Insensitive trait and can cast Sense Force once per day (Wisdom or Charisma).",
    "effects": [
      {
        "type": "combatTrait",
        "kind": "removeForceInsensitive",
        "note": "Loses the Force Insensitive trait."
      },
      {
        "type": "resourcePool",
        "id": "comp:shard-sense-force",
        "name": "Sense Force",
        "max": "1",
        "recharge": "long"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Shard Modification (Sense Force)",
        "resolutionKind": "delegated",
        "delegateTo": "castPower",
        "delegateActionName": "Sense Force",
        "delegatePowerFilter": {
          "powerType": "Force",
          "maxLevel": 1
        },
        "targetScope": "self",
        "resourceId": "comp:shard-sense-force",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:shard-sense-force",
          "amount": 1
        },
        "cadence": "perDay",
        "durationSpec": {
          "anchor": "concentration"
        },
        "modifiesActions": [
          "Cast a Power"
        ],
        "summary": "Cast Sense Force once per day (Wisdom or Charisma)."
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Shard Modification",
        "castingScope": {
          "powerType": "Force"
        },
        "text": "Loses Force Insensitive; can cast Sense Force 1/day (Wisdom or Charisma)."
      },
      {
        "type": "grantPower",
        "power": "Sense Force",
        "powerType": "force",
        "countsAgainstKnown": false,
        "castingAbility": "Wisdom or Charisma"
      }
    ]
  },
  {
    "id": "droid:stun-ray",
    "name": "Stun Ray",
    "nature": "droid",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "1 charge per Long Rest (+1 per repeat up to 3): action to cast Hold Droid or Paralyze Humanoid.",
    "text": "Installs a stun ray with 1 charge (regains all after a Long Rest; repeatable up to 3 charges). As an action, spend 1 charge to cast Hold Droid or Paralyze Humanoid using companion tech save DC.",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:stun-ray",
        "name": "Stun Ray",
        "max": "1",
        "recharge": "long"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Stun Ray",
        "resolutionKind": "delegated",
        "delegateTo": "castPower",
        "delegateActionNames": [
          "Hold Droid",
          "Paralyze Humanoid"
        ],
        "delegatePowerFilter": {
          "powerType": "Tech"
        },
        "targetScope": "hostile",
        "resourceId": "comp:stun-ray",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:stun-ray",
          "amount": 1
        },
        "cadence": "unlimited",
        "modifiesActions": [
          "Cast a Power"
        ],
        "summary": "Spend 1 charge to cast Hold Droid or Paralyze Humanoid (tech save DC)."
      },
      {
        "type": "grantPower",
        "power": "Hold Droid",
        "powerType": "tech",
        "countsAgainstKnown": false,
        "castingAbility": "Intelligence"
      },
      {
        "type": "grantPower",
        "power": "Paralyze Humanoid",
        "powerType": "tech",
        "countsAgainstKnown": false,
        "castingAbility": "Intelligence"
      }
    ],
    "repeatable": true,
    "maxCount": 3
  },
  {
    "id": "droid:techcasting-protocol",
    "name": "Techcasting Protocol",
    "nature": "droid",
    "category": "Casting",
    "source": "Expanded Content",
    "summary": "Learns one at-will (delayed scaling) and one 1st-level tech power (once per Long Rest; Intelligence).",
    "text": "Learns one at-will tech power (scales at 11th and 17th level) and one 1st-level tech power castable once per Long Rest without tech points (Intelligence).",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:techcasting-protocol",
        "name": "Techcasting Protocol",
        "max": "1",
        "recharge": "long"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Techcasting Protocol (1st-Level Power)",
        "resolutionKind": "delegated",
        "delegateTo": "castPower",
        "delegatePowerFilter": {
          "powerType": "Tech",
          "maxLevel": 1
        },
        "targetScope": "any",
        "resourceId": "comp:techcasting-protocol",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:techcasting-protocol",
          "amount": 1
        },
        "cadence": "oncePerLongRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "modifiesActions": [
          "Cast a Power"
        ],
        "summary": "Cast chosen 1st-level tech power without tech points (once per Long Rest; Intelligence)."
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Techcasting Protocol",
        "castingScope": {
          "powerType": "Tech"
        },
        "text": "1 at-will tech power (scales 11th/17th) and 1st-level tech power once per Long Rest (Intelligence)."
      }
    ],
    "choiceSpec": {
      "kind": "techPowers",
      "count": 2,
      "atWillCount": 1,
      "leveledSlots": [
        {
          "level": 1,
          "minLevel": 1,
          "poolId": "comp:techcasting-protocol"
        }
      ],
      "distinctChoice": true,
      "label": "Tech power (1 at-will, 1 1st-level)"
    }
  },
  {
    "id": "droid:techcasting-protocol-mark-ii",
    "name": "Techcasting Protocol Mark II",
    "nature": "droid",
    "category": "Casting",
    "source": "Expanded Content",
    "summary": "Learns one 2nd-level tech power (cast once per Long Rest without tech points; Intelligence).",
    "text": "Learns one 2nd-level tech power castable at 2nd level once per Long Rest without tech points (Intelligence).",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:techcasting-mk2",
        "name": "Techcasting Mk II",
        "max": "1",
        "recharge": "long"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Techcasting Protocol Mk II (2nd-Level Power)",
        "resolutionKind": "delegated",
        "delegateTo": "castPower",
        "delegatePowerFilter": {
          "powerType": "Tech",
          "maxLevel": 2
        },
        "targetScope": "any",
        "resourceId": "comp:techcasting-mk2",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:techcasting-mk2",
          "amount": 1
        },
        "cadence": "oncePerLongRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "modifiesActions": [
          "Cast a Power"
        ],
        "summary": "Cast chosen 2nd-level tech power at 2nd level without tech points (once per Long Rest; Intelligence)."
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Techcasting Protocol Mark II",
        "castingScope": {
          "powerType": "Tech"
        },
        "text": "Cast chosen 2nd-level tech power once per Long Rest without tech points (Intelligence)."
      }
    ],
    "prerequisite": {
      "requiresTrait": "droid:techcasting-protocol"
    },
    "prerequisiteText": "Techcasting Protocol",
    "choiceSpec": {
      "kind": "techPowers",
      "count": 1,
      "atWillCount": 0,
      "leveledSlots": [
        {
          "level": 2,
          "minLevel": 1,
          "poolId": "comp:techcasting-mk2"
        }
      ],
      "distinctChoice": true,
      "label": "2nd-level tech power"
    }
  },
  {
    "id": "droid:toughness-module",
    "name": "Toughness Module",
    "nature": "droid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "When taking the Dodge action, may spend 1 Hit Die to heal (die + Constitution modifier, min 1).",
    "text": "Whenever the companion takes the Dodge action in combat, it can spend one Hit Die to heal (roll + Constitution modifier, minimum 1).",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Toughness Module",
        "resolutionKind": "utility",
        "targetScope": "self",
        "effect": "spendHitDie",
        "cost": {
          "pool": "hitDice",
          "amount": 1
        },
        "triggerEvent": "onActionUse",
        "cadence": "unlimited",
        "durationSpec": {
          "anchor": "instant"
        },
        "modifiesActions": [
          "Dodge"
        ],
        "summary": "When taking the Dodge action, spend 1 Hit Die to heal (roll{conModTerm}, minimum 1)."
      },
      {
        "type": "crossFeatureTrigger",
        "triggerOn": [
          "Dodge"
        ],
        "triggerWhen": "onUse",
        "kind": "prompt",
        "label": "Toughness Module",
        "prompt": "Spend 1 companion Hit Die to heal (roll{conModTerm}, minimum 1)?",
        "note": "When taking Dodge, may spend 1 Hit Die to heal (roll{conModTerm}, minimum 1)."
      },
      {
        "type": "contextualNote",
        "surface": "combat.action",
        "title": "Toughness Module",
        "modifiesActions": [
          "Dodge"
        ],
        "text": "When taking Dodge, may spend 1 Hit Die to heal (die{conModTerm}, min 1)."
      }
    ],
    "prerequisite": {
      "requiresTrait": "droid:durability-module"
    },
    "prerequisiteText": "Durability Module"
  },
  {
    "id": "droid:truesight-optics",
    "name": "Truesight Optics",
    "nature": "droid",
    "category": "Senses",
    "source": "Expanded Content",
    "summary": "13th level: truesight out to 30 feet (sees through illusions and detects invisibility).",
    "text": "Grants truesight out to 30 feet, seeing through illusions and detecting invisibility.",
    "effects": [
      {
        "type": "sense",
        "kind": "truesight",
        "range": 30
      }
    ],
    "prerequisite": {
      "minLevel": 13,
      "requiresTrait": "droid:darkvision-optics"
    },
    "prerequisiteText": "13th level, Darkvision Optics"
  },
  {
    "id": "humanoid:adaptive-resilience",
    "name": "Adaptive Resilience",
    "nature": "humanoid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "Advantage on Strength and Constitution saving throws against tech powers.",
    "text": "Has advantage on Strength and Constitution saving throws against tech powers.",
    "effects": [
      {
        "type": "saveMod",
        "abilities": [
          "Strength",
          "Constitution"
        ],
        "mode": "advantage",
        "condition": "against tech powers",
        "pillLabel": "Adv Strength/Constitution saves vs tech"
      }
    ]
  },
  {
    "id": "humanoid:aggressive",
    "name": "Aggressive",
    "nature": "humanoid",
    "category": "Mobility",
    "source": "Expanded Content",
    "summary": "Bonus action to move up to its speed toward a visible or audible enemy.",
    "text": "As a bonus action, can move up to its speed toward an enemy it can see or hear, ending closer than it started.",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Aggressive",
        "cadence": "unlimited",
        "summary": "Move up to walking speed closer to a visible or audible enemy.",
        "resolutionKind": "delegated",
        "targetScope": "self",
        "delegateTo": "move",
        "durationSpec": {
          "anchor": "instant"
        }
      }
    ]
  },
  {
    "id": "humanoid:alert",
    "name": "Alert",
    "nature": "humanoid",
    "category": "Senses",
    "source": "Expanded Content",
    "summary": "+5 bonus to initiative; neither you nor your companion can be surprised while conscious.",
    "text": "Grants a +5 bonus to initiative, and neither you nor your companion can be surprised while your companion is conscious.",
    "effects": [
      {
        "type": "initiativeMod",
        "bonus": 5
      },
      {
        "type": "combatTrait",
        "kind": "noSurprise",
        "note": "You and your companion cannot be surprised while conscious."
      }
    ]
  },
  {
    "id": "humanoid:amphibious",
    "name": "Amphibious",
    "nature": "humanoid",
    "category": "Mobility",
    "source": "Expanded Content",
    "summary": "Can breathe both air and water.",
    "text": "Can breathe both air and water.",
    "effects": [
      {
        "type": "biologyRule",
        "kind": "noBreathe",
        "note": "Can breathe both air and water."
      }
    ]
  },
  {
    "id": "humanoid:athlete",
    "name": "Athlete",
    "nature": "humanoid",
    "category": "Mobility",
    "source": "Expanded Content",
    "summary": "Standing from prone costs 5 ft.; climbing costs no extra movement; 5-ft. running jump start.",
    "text": "Standing from prone uses only 5 feet of movement, climbing does not halve speed, and running jumps require only 5 feet of movement.",
    "effects": [
      {
        "type": "speed",
        "mode": "climb",
        "base": "walk"
      },
      {
        "type": "speed",
        "mode": "walk",
        "standFromProneFeet": 5,
        "climbNoExtraCost": true,
        "runningJumpFeet": 5,
        "note": "Standing from prone costs 5 ft.; climbing costs no extra movement; running long/high jump requires only 5 ft."
      }
    ]
  },
  {
    "id": "humanoid:cannibalize",
    "name": "Cannibalize",
    "nature": "humanoid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "Once per Short Rest: spend 1 minute devouring a beast or humanoid corpse to gain Constitution mod temp HP.",
    "text": "Once per Short or Long Rest, spending 1 minute devouring a beast or humanoid corpse grants temporary hit points equal to its Constitution modifier.",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:cannibalize",
        "name": "Cannibalize",
        "max": "1",
        "recharge": "short"
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Cannibalize",
        "resolutionKind": "utility",
        "targetScope": "self",
        "resourceId": "comp:cannibalize",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:cannibalize",
          "amount": 1
        },
        "effect": "applyTempHPCon",
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "damage": {
          "formula": "{conModMin1}",
          "kind": "tempHP"
        },
        "summary": "Spend 1 minute devouring a beast or humanoid corpse to gain {conModMin1} temporary HP."
      }
    ]
  },
  {
    "id": "humanoid:closed-mind",
    "name": "Closed Mind",
    "nature": "humanoid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "Advantage on Wisdom and Charisma saving throws against force powers.",
    "text": "Has advantage on Wisdom and Charisma saving throws against force powers.",
    "effects": [
      {
        "type": "saveMod",
        "abilities": [
          "Wisdom",
          "Charisma"
        ],
        "mode": "advantage",
        "condition": "against force powers",
        "pillLabel": "Adv Wisdom/Charisma saves vs force"
      }
    ]
  },
  {
    "id": "humanoid:darkvision",
    "name": "Darkvision",
    "nature": "humanoid",
    "category": "Senses",
    "source": "Expanded Content",
    "summary": "Darkvision out to 60 feet.",
    "text": "Can see in dim light within 60 feet as bright light and in darkness as dim light (shades of gray).",
    "effects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60
      }
    ]
  },
  {
    "id": "humanoid:defensive-ball",
    "name": "Defensive Ball",
    "nature": "humanoid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "When Dashing without a shield, gains +½ Proficiency Bonus (rounded up) to AC until next turn.",
    "text": "When taking the Dash action while not wielding a shield, gains a bonus to Armor Class equal to half its Proficiency Bonus (rounded up) until the start of its next turn.",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Defensive Ball",
        "resolutionKind": "selfToggle",
        "targetScope": "self",
        "blockedByShield": true,
        "triggerEvent": "onActionUse",
        "cadence": "unlimited",
        "durationSpec": {
          "anchor": "startOfOwnNextTurn"
        },
        "modifiesActions": [
          "Dash"
        ],
        "toggleEffect": {
          "name": "Defensive Ball",
          "note": "Requires Dash, no shield"
        },
        "summary": "When Dashing without a shield, gain +{halfProfUp} AC until the start of its next turn."
      },
      {
        "type": "acBonus",
        "label": "Defensive Ball",
        "formula": "halfProfUp",
        "when": {
          "activeEffect": "Defensive Ball",
          "noShield": true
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
        "prompt": "Activate Defensive Ball (+{halfProfUp} AC until start of next turn; requires no shield)?",
        "note": "When Dashing without a shield, gain +{halfProfUp} AC until the start of its next turn.",
        "when": {
          "noShield": true
        }
      }
    ]
  },
  {
    "id": "humanoid:defiant",
    "name": "Defiant",
    "nature": "humanoid",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "Once per Short Rest (no action): add 1d4 to its own or a visible ally's check, attack, or save.",
    "text": "Once per Short or Long Rest (no action required), roll 1d4 and add it to an ability check, attack roll, or saving throw made by the companion or a creature that can see and understand it.",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:defiant",
        "name": "Defiant",
        "max": "1",
        "die": "d4",
        "recharge": "short"
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Defiant",
        "resolutionKind": "utility",
        "targetScope": "selfOrAllies",
        "resourceId": "comp:defiant",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:defiant",
          "amount": 1
        },
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "summary": "Add 1d4 to self or visible ally check, attack, or save."
      }
    ]
  },
  {
    "id": "humanoid:dungeon-delver",
    "name": "Dungeon Delver",
    "nature": "humanoid",
    "category": "Senses",
    "source": "Expanded Content",
    "summary": "Advantage on secret door checks and trap saves; resistance to trap damage; normal-pace trap search.",
    "text": "Advantage on Perception/Investigation checks for secret doors, advantage on saves against traps, resistance to trap damage, and normal-pace trap searching.",
    "effects": [
      {
        "type": "saveMod",
        "abilities": "all",
        "mode": "advantage",
        "condition": "against traps",
        "pillLabel": "Adv saves vs traps"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception",
          "Investigation"
        ],
        "mode": "advantage",
        "condition": "detecting secret doors",
        "pillLabel": "Adv secret doors"
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "all",
        "condition": "damage dealt by traps",
        "sourceFilter": "traps"
      },
      {
        "type": "contextualNote",
        "surface": "skills",
        "skills": [
          "Perception"
        ],
        "title": "Dungeon Delver",
        "pillLabel": "Trap search at normal pace",
        "text": "Can search for traps while traveling at a normal pace."
      }
    ]
  },
  {
    "id": "humanoid:durable",
    "name": "Durable",
    "nature": "humanoid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "+2 Max HP per level; minimum Hit Die healing equals 2 × Constitution modifier (min 2).",
    "text": "Increases maximum hit points by twice the companion's level (+2/level), and Hit Die recovery restores at least twice its Constitution modifier (minimum 2).",
    "effects": [
      {
        "type": "hpMod",
        "perLevel": 2,
        "hitDieMin": "max(2, 2*CON_mod)"
      }
    ]
  },
  {
    "id": "humanoid:enthralling-pheromones",
    "name": "Enthralling Pheromones",
    "nature": "humanoid",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "Reroll 1s on Persuasion; once per Short Rest treat d20 ≤ 9 on Charisma check as 10 (no effect on droids/constructs).",
    "text": "Rerolls natural 1s on Charisma (Persuasion) checks and once per Short or Long Rest can treat a d20 roll of 9 or lower on a Charisma check as 10 (no effect on droids or constructs).",
    "effects": [
      {
        "type": "rerollRule",
        "scope": "skill",
        "skills": [
          "Persuasion"
        ],
        "trigger": "nat1",
        "rerollKind": "checkReroll",
        "rerollThreshold": 1,
        "rerollLimit": 1,
        "mustUseNew": true,
        "cadence": "unlimited",
        "condition": "Persuasion checks (no effect on droids or constructs)",
        "pillLabel": "Reroll 1s on Persuasion"
      },
      {
        "type": "resourcePool",
        "id": "comp:pheromones",
        "name": "Enthralling Pheromones",
        "max": "1",
        "recharge": "short"
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Enthralling Pheromones",
        "resolutionKind": "utility",
        "targetScope": "self",
        "triggerEvent": "onCheck",
        "triggerScope": "Charisma",
        "resourceId": "comp:pheromones",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:pheromones",
          "amount": 1
        },
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "summary": "Treat a d20 roll of 9 or lower on a Charisma check as 10 (no effect on droids or constructs)."
      }
    ]
  },
  {
    "id": "humanoid:fighting-style",
    "name": "Fighting Style",
    "nature": "humanoid",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "Adopts one Fighting Style option from Player's Handbook Chapter 6.",
    "text": "Learns one Fighting Style option from Chapter 6 of the Player's Handbook (each style may be taken only once).",
    "effects": [
      {
        "type": "combatOptionGrant",
        "kind": "fightingStyle",
        "count": 1
      }
    ]
  },
  {
    "id": "humanoid:flight",
    "name": "Flight",
    "nature": "humanoid",
    "category": "Mobility",
    "source": "Expanded Content",
    "summary": "9th level: flying speed equal to walking speed (halved in medium or heavy armor).",
    "text": "Gains a flying speed equal to its walking speed, halved while wearing medium or heavy armor.",
    "effects": [
      {
        "type": "speed",
        "mode": "fly",
        "base": "walk",
        "armorHalved": true,
        "note": "Flying speed halved while wearing medium or heavy armor."
      }
    ],
    "prerequisite": {
      "minLevel": 9
    },
    "prerequisiteText": "9th level"
  },
  {
    "id": "humanoid:force-adept",
    "name": "Force Adept",
    "nature": "humanoid",
    "category": "Casting",
    "source": "Expanded Content",
    "summary": "Learns one 2nd-level force power (cast once per Long Rest without force points; Wisdom or Charisma).",
    "text": "Learns one 2nd-level force power castable at 2nd level once per Long Rest without force points (Wisdom or Charisma by alignment).",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:force-adept",
        "name": "Force Adept",
        "max": "1",
        "recharge": "long"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Force Adept (2nd-Level Power)",
        "resolutionKind": "delegated",
        "delegateTo": "castPower",
        "delegatePowerFilter": {
          "powerType": "Force",
          "maxLevel": 2
        },
        "targetScope": "any",
        "resourceId": "comp:force-adept",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:force-adept",
          "amount": 1
        },
        "cadence": "oncePerLongRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "modifiesActions": [
          "Cast a Power"
        ],
        "summary": "Cast chosen 2nd-level force power at 2nd level without force points (once per Long Rest; Wisdom or Charisma)."
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Force Adept",
        "castingScope": {
          "powerType": "Force"
        },
        "text": "Cast chosen 2nd-level force power once per Long Rest without force points (Wisdom or Charisma)."
      }
    ],
    "prerequisite": {
      "requiresTrait": "humanoid:force-sensitive"
    },
    "prerequisiteText": "Force-Sensitive",
    "choiceSpec": {
      "kind": "forcePowers",
      "count": 1,
      "atWillCount": 0,
      "leveledSlots": [
        {
          "level": 2,
          "minLevel": 1,
          "poolId": "comp:force-adept"
        }
      ],
      "distinctChoice": true,
      "label": "2nd-level force power"
    }
  },
  {
    "id": "humanoid:force-contention",
    "name": "Force Contention",
    "nature": "humanoid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "Advantage on Strength and Constitution saving throws against force powers.",
    "text": "Has advantage on Strength and Constitution saving throws against force powers.",
    "effects": [
      {
        "type": "saveMod",
        "abilities": [
          "Strength",
          "Constitution"
        ],
        "mode": "advantage",
        "condition": "against force powers",
        "pillLabel": "Adv Strength/Constitution saves vs force"
      }
    ]
  },
  {
    "id": "humanoid:force-sensitive",
    "name": "Force-Sensitive",
    "nature": "humanoid",
    "category": "Casting",
    "source": "Expanded Content",
    "summary": "Learns one at-will (delayed scaling) and one 1st-level force power (once per Long Rest; Wisdom or Charisma).",
    "text": "Learns one at-will force power (scales at 11th and 17th level) and one 1st-level force power castable once per Long Rest without force points (Wisdom or Charisma by alignment).",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:force-sensitive",
        "name": "Force-Sensitive",
        "max": "1",
        "recharge": "long"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Force-Sensitive (1st-Level Power)",
        "resolutionKind": "delegated",
        "delegateTo": "castPower",
        "delegatePowerFilter": {
          "powerType": "Force",
          "maxLevel": 1
        },
        "targetScope": "any",
        "resourceId": "comp:force-sensitive",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:force-sensitive",
          "amount": 1
        },
        "cadence": "oncePerLongRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "modifiesActions": [
          "Cast a Power"
        ],
        "summary": "Cast chosen 1st-level force power without force points (once per Long Rest; Wisdom or Charisma by alignment)."
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Force-Sensitive",
        "castingScope": {
          "powerType": "Force"
        },
        "text": "1 at-will force power (scales at 11th/17th) and 1st-level force power once per Long Rest (Wisdom or Charisma)."
      }
    ],
    "choiceSpec": {
      "kind": "forcePowers",
      "count": 2,
      "atWillCount": 1,
      "leveledSlots": [
        {
          "level": 1,
          "minLevel": 1,
          "poolId": "comp:force-sensitive"
        }
      ],
      "distinctChoice": true,
      "label": "Force power (1 at-will, 1 1st-level)"
    }
  },
  {
    "id": "humanoid:four-armed",
    "name": "Four-Armed",
    "nature": "humanoid",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "Four independent arms (benefit from 2 at a time; switch 1/round no action).",
    "text": "Has four arms usable independently; gains the benefit of items held in two arms at a time and may switch active arms once per round without an action.",
    "effects": [
      {
        "type": "combatTrait",
        "kind": "fourArmed",
        "cadence": "oncePerRound",
        "note": "Four independent arms (benefit from items in 2 arms at a time; switch active pair once per round, no action)."
      },
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Four-Armed",
        "text": "Four independent arms; switch active 2-arm pair once per round (no action)."
      }
    ]
  },
  {
    "id": "humanoid:grovel-cower-and-beg",
    "name": "Grovel, Cower, and Beg",
    "nature": "humanoid",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "5th level (once per Short Rest): action to grant allies advantage on attacks vs enemies within 10 ft. until next turn.",
    "text": "Once per Short or Long Rest, as an action distract nearby foes so allies have advantage on attack rolls against enemies within 10 feet that can see the companion until the end of its next turn.",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:grovel",
        "name": "Grovel, Cower, and Beg",
        "max": "1",
        "recharge": "short"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Grovel, Cower, and Beg",
        "resolutionKind": "targeted",
        "targetScope": "hostile",
        "auraRadius": "10 ft.",
        "aoe": {
          "shape": "radius",
          "size": 10,
          "origin": "self",
          "excludesSelf": true
        },
        "resourceId": "comp:grovel",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:grovel",
          "amount": 1
        },
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "endOfOwnNextTurn"
        },
        "summary": "Allies gain advantage vs enemies within 10 ft. until end of next turn."
      }
    ],
    "prerequisite": {
      "minLevel": 5
    },
    "prerequisiteText": "5th level"
  },
  {
    "id": "humanoid:hardy-cleverness",
    "name": "Hardy Cleverness",
    "nature": "humanoid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "Advantage on Wisdom and Charisma saving throws against tech powers.",
    "text": "Has advantage on Wisdom and Charisma saving throws against tech powers.",
    "effects": [
      {
        "type": "saveMod",
        "abilities": [
          "Wisdom",
          "Charisma"
        ],
        "mode": "advantage",
        "condition": "against tech powers",
        "pillLabel": "Adv Wisdom/Charisma saves vs tech"
      }
    ]
  },
  {
    "id": "humanoid:heavily-armored",
    "name": "Heavily Armored",
    "nature": "humanoid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "Proficiency in heavy armor (or critical hits become normal hits if already proficient).",
    "text": "Gains proficiency in heavy armor; if already proficient, critical hits against it are treated as normal hits.",
    "effects": [
      {
        "type": "proficiency",
        "kind": "armor",
        "target": "Heavy"
      },
      {
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Heavily Armored",
        "pillLabel": "Crits become normal hits in heavy armor (if already prof.)",
        "pillTone": "bonus",
        "text": "If already proficient in heavy armor, critical hits against it are treated as normal hits."
      }
    ],
    "prerequisite": {
      "requiresArmorProf": "Medium"
    },
    "prerequisiteText": "Proficiency with medium armor"
  },
  {
    "id": "humanoid:hidden-step",
    "name": "Hidden Step",
    "nature": "humanoid",
    "category": "Mobility",
    "source": "Expanded Content",
    "summary": "Once per Short Rest: bonus action to turn invisible until start of next turn (ends on attack/damage/save).",
    "text": "Once per Short or Long Rest, as a bonus action turn invisible until the start of its next turn or until it attacks, rolls damage, or forces a saving throw.",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:hidden-step",
        "name": "Hidden Step",
        "max": "1",
        "recharge": "short"
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Hidden Step",
        "resourceId": "comp:hidden-step",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:hidden-step",
          "amount": 1
        },
        "cadence": "oncePerShortRest",
        "summary": "Turn invisible until start of next turn (or until attacking/forcing a save).",
        "resolutionKind": "selfToggle",
        "targetScope": "self",
        "durationSpec": {
          "anchor": "startOfOwnNextTurn"
        },
        "toggleEffect": {
          "name": "Invisible",
          "condition": "Invisible",
          "note": "Invisible until start of next turn (ends on attack, damage roll, or forcing a save)."
        }
      }
    ]
  },
  {
    "id": "humanoid:hide",
    "name": "Hide",
    "nature": "humanoid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "Unarmored Armor Class becomes 13 + Dexterity modifier.",
    "text": "Thick hide sets unarmored Armor Class to 13 + Dexterity modifier.",
    "effects": [
      {
        "type": "acFormula",
        "label": "Hide",
        "base": 13,
        "abilities": [
          "Dexterity"
        ],
        "requiresUnarmored": true
      }
    ]
  },
  {
    "id": "humanoid:keen-hearing",
    "name": "Keen Hearing",
    "nature": "humanoid",
    "category": "Senses",
    "source": "Expanded Content",
    "summary": "Advantage on Wisdom (Perception) checks relying on hearing.",
    "text": "Has advantage on Wisdom (Perception) checks that rely on hearing.",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "hearing",
        "pillLabel": "Adv Perception (hearing)"
      }
    ]
  },
  {
    "id": "humanoid:keen-sight",
    "name": "Keen Sight",
    "nature": "humanoid",
    "category": "Senses",
    "source": "Expanded Content",
    "summary": "Advantage on Wisdom (Perception) checks relying on sight.",
    "text": "Has advantage on Wisdom (Perception) checks that rely on sight.",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "sight",
        "pillLabel": "Adv Perception (sight)"
      }
    ]
  },
  {
    "id": "humanoid:keen-smell",
    "name": "Keen Smell",
    "nature": "humanoid",
    "category": "Senses",
    "source": "Expanded Content",
    "summary": "Advantage on Wisdom (Perception) checks relying on smell.",
    "text": "Has advantage on Wisdom (Perception) checks that rely on smell.",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "smell",
        "pillLabel": "Adv Perception (smell)"
      }
    ]
  },
  {
    "id": "humanoid:lightly-armored",
    "name": "Lightly Armored",
    "nature": "humanoid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "Proficiency in light armor (or +5 ft. speed in light armor if already proficient).",
    "text": "Gains proficiency in light armor; if already proficient, walking speed increases by 5 feet while wearing light armor.",
    "effects": [
      {
        "type": "proficiency",
        "kind": "armor",
        "target": "Light"
      },
      {
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Lightly Armored",
        "pillLabel": "+5 ft speed in light armor (if already prof.)",
        "pillTone": "bonus",
        "text": "If already proficient in light armor, walking speed increases by 5 feet while wearing light armor."
      }
    ]
  },
  {
    "id": "humanoid:linguist",
    "name": "Linguist",
    "nature": "humanoid",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "Learns three languages and can create written ciphers (DC = Intelligence score + Proficiency Bonus).",
    "text": "Learns three languages of your choice and can craft written ciphers decipherable only via an Intelligence check (DC = Intelligence score + Proficiency Bonus) or a power.",
    "effects": [
      {
        "type": "proficiency",
        "kind": "language",
        "target": "Three Languages",
        "rank": 1,
        "count": 3
      },
      {
        "type": "contextualNote",
        "surface": "skills",
        "title": "Linguist (Written Ciphers)",
        "pillLabel": "Written ciphers (DC {intScorePlusProf})",
        "text": "Can craft written ciphers decipherable only via a DC {intScorePlusProf} Intelligence check or a power."
      }
    ],
    "choiceSpec": {
      "kind": "language",
      "count": 3,
      "distinctChoice": true,
      "label": "Language"
    }
  },
  {
    "id": "humanoid:mobile",
    "name": "Mobile",
    "nature": "humanoid",
    "category": "Mobility",
    "source": "Expanded Content",
    "summary": "Walking speed increases by 10 feet.",
    "text": "Increases the companion's walking speed by 10 feet.",
    "effects": [
      {
        "type": "speed",
        "mode": "walk",
        "bonus": 10
      }
    ]
  },
  {
    "id": "humanoid:moderately-armored",
    "name": "Moderately Armored",
    "nature": "humanoid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "Proficiency in medium armor (or max Dexterity bonus to AC becomes +3 in medium armor).",
    "text": "Gains proficiency in medium armor; if already proficient, maximum Dexterity bonus to AC increases to +3 while wearing medium armor.",
    "effects": [
      {
        "type": "proficiency",
        "kind": "armor",
        "target": "Medium"
      },
      {
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Moderately Armored",
        "pillLabel": "Max +3 Dexterity to AC in medium armor (if already prof.)",
        "pillTone": "bonus",
        "text": "If already proficient in medium armor, maximum Dexterity bonus to AC increases to +3 while wearing medium armor."
      }
    ],
    "prerequisite": {
      "requiresArmorProf": "Light"
    },
    "prerequisiteText": "Proficiency with light armor"
  },
  {
    "id": "humanoid:naturally-stealthy",
    "name": "Naturally Stealthy",
    "nature": "humanoid",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "Can attempt to hide when obscured only by a creature at least one size larger.",
    "text": "Can attempt to hide even when obscured only by a creature of its size or larger.",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Stealth"
        ],
        "mode": "note",
        "condition": "obscured by larger creature",
        "pillLabel": "Hide behind larger creatures",
        "modifiesActions": [
          "Hide"
        ]
      },
      {
        "type": "hideRule",
        "kind": "obscurementEligibility",
        "condition": "obscured only by a creature of its size or larger",
        "note": "Can attempt to hide even when obscured only by a creature of its size or larger."
      }
    ]
  },
  {
    "id": "humanoid:nimble-agility",
    "name": "Nimble Agility",
    "nature": "humanoid",
    "category": "Mobility",
    "source": "Expanded Content",
    "summary": "Double walking speed until end of turn (recharges after moving 0 ft. on a turn).",
    "text": "Can double its speed until the end of its turn in combat; recharges once it moves 0 feet on one of its turns.",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:nimble-agility",
        "name": "Nimble Agility",
        "max": "1",
        "recharge": "zeroMove",
        "rechargeNote": "Recharges when it moves 0 feet on one of its turns."
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Nimble Agility",
        "cadence": "unlimited",
        "summary": "Double speed until end of turn (recharges after moving 0 ft. on a turn).",
        "toggleEffect": {
          "name": "Nimble Agility",
          "note": "2× speed (recharges on 0 ft move)"
        },
        "resourceId": "comp:nimble-agility",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:nimble-agility",
          "amount": 1
        },
        "resolutionKind": "selfToggle",
        "targetScope": "self",
        "durationSpec": {
          "anchor": "endOfOwnTurn"
        }
      },
      {
        "type": "speed",
        "mode": "walk",
        "multiplier": 2,
        "when": {
          "activeEffect": "Nimble Agility"
        }
      }
    ]
  },
  {
    "id": "humanoid:nimble-reflexes",
    "name": "Nimble Reflexes",
    "nature": "humanoid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "Advantage on Dexterity and Intelligence saving throws against force powers.",
    "text": "Has advantage on Dexterity and Intelligence saving throws against force powers.",
    "effects": [
      {
        "type": "saveMod",
        "abilities": [
          "Dexterity",
          "Intelligence"
        ],
        "mode": "advantage",
        "condition": "against force powers",
        "pillLabel": "Adv Dexterity/Intelligence saves vs force"
      }
    ]
  },
  {
    "id": "humanoid:nimbleness",
    "name": "Nimbleness",
    "nature": "humanoid",
    "category": "Mobility",
    "source": "Expanded Content",
    "summary": "Can move through the space of any creature larger than itself.",
    "text": "Can move through the space of any creature that is of a size larger than it.",
    "effects": [
      {
        "type": "speed",
        "mode": "walk",
        "note": "Can move through the space of any creature larger than itself."
      },
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Nimbleness",
        "text": "Can move through the space of any creature larger than itself."
      }
    ]
  },
  {
    "id": "humanoid:observant",
    "name": "Observant",
    "nature": "humanoid",
    "category": "Senses",
    "source": "Expanded Content",
    "summary": "Reads lips in known languages; +5 (advantage) to passive Perception and Investigation.",
    "text": "Can read lips for understood languages and counts as having advantage (+5) on passive Wisdom (Perception) and passive Intelligence (Investigation) scores.",
    "effects": [
      {
        "type": "passiveMod",
        "skill": "Perception",
        "bonus": 5
      },
      {
        "type": "passiveMod",
        "skill": "Investigation",
        "bonus": 5
      },
      {
        "type": "contextualNote",
        "surface": "skills",
        "skills": [
          "Perception"
        ],
        "title": "Observant (Lip Reading)",
        "pillLabel": "Read lips (known languages)",
        "text": "Can read lips of any creature speaking a language it understands if it can see the creature's mouth."
      }
    ],
    "prerequisite": {
      "requiresTrait": "humanoid:alert"
    },
    "prerequisiteText": "Alert"
  },
  {
    "id": "humanoid:powerful-build",
    "name": "Powerful Build",
    "nature": "humanoid",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "Carrying capacity and push/drag/lift weight doubles (triples if already doubled).",
    "text": "Carrying capacity and push, drag, or lift weight doubles (or triples if already doubled).",
    "effects": [
      {
        "type": "sizeMod",
        "carryMultiplier": 2
      }
    ]
  },
  {
    "id": "humanoid:proficient",
    "name": "Proficient",
    "nature": "humanoid",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "Gains proficiency in one skill or tool of its choice.",
    "text": "Gains proficiency in one skill or tool of your choice.",
    "effects": [
      {
        "type": "proficiency",
        "kind": "skillOrTool",
        "target": "Chosen Skill or Tool",
        "rank": 1
      }
    ],
    "choiceSpec": {
      "kind": "skillOrTool",
      "count": 1,
      "distinctChoice": true,
      "label": "Skill or Tool"
    }
  },
  {
    "id": "humanoid:rapid-regeneration",
    "name": "Rapid Regeneration",
    "nature": "humanoid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "5th level: bonus action to spend one Hit Die to recover hit points.",
    "text": "As a bonus action, can spend one of its Hit Dice to recover hit points.",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Rapid Regeneration",
        "resolutionKind": "utility",
        "targetScope": "self",
        "effect": "spendHitDie",
        "cost": {
          "pool": "hitDice",
          "amount": 1
        },
        "cadence": "unlimited",
        "durationSpec": {
          "anchor": "instant"
        },
        "summary": "Spend 1 companion Hit Die to recover hit points."
      }
    ],
    "prerequisite": {
      "minLevel": 5
    },
    "prerequisiteText": "5th level"
  },
  {
    "id": "humanoid:regenerative",
    "name": "Regenerative",
    "nature": "humanoid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "5th level: reaction on taking non-lethal damage to spend 1 Hit Die to regain hit points.",
    "text": "When taking damage that does not reduce it to 0 hit points, can use its reaction and spend one Hit Die to regain hit points.",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "reaction",
        "reactionKind": "standard",
        "name": "Regenerative",
        "resolutionKind": "utility",
        "targetScope": "self",
        "effect": "spendHitDie",
        "cost": {
          "pool": "hitDice",
          "amount": 1
        },
        "triggerEvent": "onTakeDamage",
        "reactionPhase": "damagePhase",
        "reactionModifierKind": "damageMitigation",
        "cadence": "unlimited",
        "durationSpec": {
          "anchor": "instant"
        },
        "summary": "On taking non-lethal damage, spend 1 Hit Die to heal."
      }
    ],
    "prerequisite": {
      "minLevel": 5
    },
    "prerequisiteText": "5th level"
  },
  {
    "id": "humanoid:savage-attacks",
    "name": "Savage Attacks",
    "nature": "humanoid",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "Roll one extra weapon damage die on a melee weapon critical hit.",
    "text": "When scoring a critical hit with a melee weapon attack, roll one additional weapon damage die and add it to the extra critical damage.",
    "effects": [
      {
        "type": "critMod",
        "scope": "melee",
        "brutalDice": 1
      }
    ]
  },
  {
    "id": "humanoid:savage-shorty",
    "name": "Savage Shorty",
    "nature": "humanoid",
    "category": "Mobility",
    "source": "Expanded Content",
    "summary": "Strength 13, Small: +5 ft. speed and loses Undersized weapon restrictions.",
    "text": "Walking speed increases by 5 feet and the companion loses the Undersized trait.",
    "effects": [
      {
        "type": "speed",
        "mode": "walk",
        "bonus": 5
      },
      {
        "type": "combatTrait",
        "kind": "removeUndersized",
        "note": "Loses the Undersized trait."
      }
    ],
    "prerequisite": {
      "minAbility": {
        "Strength": 13
      },
      "requiresSize": "Small"
    },
    "prerequisiteText": "Strength 13, Size: Small"
  },
  {
    "id": "humanoid:second-heart",
    "name": "Second Heart",
    "nature": "humanoid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "5th level (once per Long Rest): dropping to 0 HP (not killed outright) drops to 1 HP instead.",
    "text": "Once per Long Rest, when reduced to 0 hit points without being killed outright, drops to 1 hit point instead.",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:second-heart",
        "name": "Second Heart",
        "max": "1",
        "recharge": "long"
      },
      {
        "type": "zeroHpStopper",
        "name": "Second Heart",
        "mode": "auto",
        "resourceId": "comp:second-heart",
        "note": "Drop to 1 HP instead of 0 HP (once per Long Rest)."
      }
    ],
    "prerequisite": {
      "minLevel": 5
    },
    "prerequisiteText": "5th level"
  },
  {
    "id": "humanoid:strong-legged",
    "name": "Strong-Legged",
    "nature": "humanoid",
    "category": "Mobility",
    "source": "Expanded Content",
    "summary": "Long jump up to 2 × Strength score; high jump up to 3 + 2 × Strength modifier.",
    "text": "Long jump covers up to twice its Strength score in feet, and high jump leaps up to 3 + twice its Strength modifier in feet.",
    "effects": [
      {
        "type": "speed",
        "mode": "walk",
        "longJumpMultiplier": 2,
        "highJumpModMultiplier": 2,
        "note": "Long jump up to {strScore2x} ft; high jump {highJump2x} ft."
      }
    ]
  },
  {
    "id": "humanoid:tech-adept",
    "name": "Tech Adept",
    "nature": "humanoid",
    "category": "Casting",
    "source": "Expanded Content",
    "summary": "Learns one 2nd-level tech power (cast once per Long Rest without tech points; Intelligence; wristpad).",
    "text": "Learns one 2nd-level tech power castable at 2nd level once per Long Rest without tech points (Intelligence; requires wristpad).",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:tech-adept",
        "name": "Tech Adept",
        "max": "1",
        "recharge": "long"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Tech Adept (2nd-Level Power)",
        "resolutionKind": "delegated",
        "delegateTo": "castPower",
        "delegatePowerFilter": {
          "powerType": "Tech",
          "maxLevel": 2
        },
        "targetScope": "any",
        "resourceId": "comp:tech-adept",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:tech-adept",
          "amount": 1
        },
        "cadence": "oncePerLongRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "modifiesActions": [
          "Cast a Power"
        ],
        "summary": "Cast chosen 2nd-level tech power at 2nd level without tech points (once per Long Rest; Intelligence; requires wristpad)."
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Tech Adept",
        "castingScope": {
          "powerType": "Tech"
        },
        "text": "Cast chosen 2nd-level tech power once per Long Rest without tech points (Intelligence)."
      }
    ],
    "prerequisite": {
      "requiresTrait": "humanoid:tech-dabbler"
    },
    "prerequisiteText": "Tech Dabbler",
    "choiceSpec": {
      "kind": "techPowers",
      "count": 1,
      "atWillCount": 0,
      "leveledSlots": [
        {
          "level": 2,
          "minLevel": 1,
          "poolId": "comp:tech-adept"
        }
      ],
      "distinctChoice": true,
      "label": "2nd-level tech power"
    }
  },
  {
    "id": "humanoid:tech-dabbler",
    "name": "Tech Dabbler",
    "nature": "humanoid",
    "category": "Casting",
    "source": "Expanded Content",
    "summary": "Learns one at-will (delayed scaling) and one 1st-level tech power (once per Long Rest; Intelligence; wristpad).",
    "text": "Learns one at-will tech power (scales at 11th and 17th level) and one 1st-level tech power castable once per Long Rest without tech points (Intelligence; requires wristpad).",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:tech-dabbler",
        "name": "Tech Dabbler",
        "max": "1",
        "recharge": "long"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Tech Dabbler (1st-Level Power)",
        "resolutionKind": "delegated",
        "delegateTo": "castPower",
        "delegatePowerFilter": {
          "powerType": "Tech",
          "maxLevel": 1
        },
        "targetScope": "any",
        "resourceId": "comp:tech-dabbler",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:tech-dabbler",
          "amount": 1
        },
        "cadence": "oncePerLongRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "modifiesActions": [
          "Cast a Power"
        ],
        "summary": "Cast chosen 1st-level tech power without tech points (once per Long Rest; Intelligence; requires wristpad)."
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Tech Dabbler",
        "castingScope": {
          "powerType": "Tech"
        },
        "text": "1 at-will tech power (scales at 11th/17th) and 1st-level tech power once per Long Rest (Intelligence)."
      }
    ],
    "choiceSpec": {
      "kind": "techPowers",
      "count": 2,
      "atWillCount": 1,
      "leveledSlots": [
        {
          "level": 1,
          "minLevel": 1,
          "poolId": "comp:tech-dabbler"
        }
      ],
      "distinctChoice": true,
      "label": "Tech power (1 at-will, 1 1st-level)"
    }
  },
  {
    "id": "humanoid:tech-resistance",
    "name": "Tech Resistance",
    "nature": "humanoid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "Advantage on Dexterity and Intelligence saving throws against tech powers.",
    "text": "Has advantage on Dexterity and Intelligence saving throws against tech powers.",
    "effects": [
      {
        "type": "saveMod",
        "abilities": [
          "Dexterity",
          "Intelligence"
        ],
        "mode": "advantage",
        "condition": "against tech powers",
        "pillLabel": "Adv Dexterity/Intelligence saves vs tech"
      }
    ]
  },
  {
    "id": "humanoid:tiny-terror",
    "name": "Tiny Terror",
    "nature": "humanoid",
    "category": "Mobility",
    "source": "Expanded Content",
    "summary": "Strength 13, Tiny: +5 ft. speed, removes Pintsized & Puny +3 cap, gains Undersized.",
    "text": "Walking speed increases by 5 feet; loses Pintsized and the +3 Strength attack/damage cap from Puny, gaining Undersized instead.",
    "effects": [
      {
        "type": "speed",
        "mode": "walk",
        "bonus": 5
      },
      {
        "type": "combatTrait",
        "kind": "tinyTerror",
        "note": "Loses Pintsized and the +3 Strength weapon cap from Puny; gains Undersized instead."
      }
    ],
    "prerequisite": {
      "minAbility": {
        "Strength": 13
      },
      "requiresSize": "Tiny"
    },
    "prerequisiteText": "Strength 13, Size: Tiny"
  },
  {
    "id": "humanoid:tough",
    "name": "Tough",
    "nature": "humanoid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "When taking the Dodge action, may spend 1 Hit Die to heal (die + Constitution modifier, min 1).",
    "text": "Whenever the companion takes the Dodge action in combat, it can spend one Hit Die to heal (roll + Constitution modifier, minimum 1).",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Tough",
        "resolutionKind": "utility",
        "targetScope": "self",
        "effect": "spendHitDie",
        "cost": {
          "pool": "hitDice",
          "amount": 1
        },
        "triggerEvent": "onActionUse",
        "cadence": "unlimited",
        "durationSpec": {
          "anchor": "instant"
        },
        "modifiesActions": [
          "Dodge"
        ],
        "summary": "When taking the Dodge action, spend 1 Hit Die to heal (roll{conModTerm}, minimum 1)."
      },
      {
        "type": "crossFeatureTrigger",
        "triggerOn": [
          "Dodge"
        ],
        "triggerWhen": "onUse",
        "kind": "prompt",
        "label": "Tough",
        "prompt": "Spend 1 companion Hit Die to heal (roll{conModTerm}, minimum 1)?",
        "note": "When taking Dodge, may spend 1 Hit Die to heal (roll{conModTerm}, minimum 1)."
      },
      {
        "type": "contextualNote",
        "surface": "combat.action",
        "title": "Tough",
        "modifiesActions": [
          "Dodge"
        ],
        "text": "When taking Dodge, may spend 1 Hit Die to heal (die{conModTerm}, min 1)."
      }
    ],
    "prerequisite": {
      "requiresTrait": "humanoid:durable"
    },
    "prerequisiteText": "Durable"
  },
  {
    "id": "humanoid:trance",
    "name": "Trance",
    "nature": "humanoid",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "Long Rest requires 3 hours of sleep instead of 6; interrupted rests resume instead of restarting.",
    "text": "Requires only 3 hours of sleep during a Long Rest (instead of 6), and interrupted Long Rests only need to be completed rather than restarted.",
    "effects": [
      {
        "type": "biologyRule",
        "kind": "restMod",
        "note": "3-hour sleep for Long Rest; interrupted Long Rests do not restart."
      },
      {
        "type": "contextualNote",
        "surface": "rests",
        "restKind": "long",
        "title": "Trance",
        "text": "Requires only 3 hours of sleep during a Long Rest (instead of 6); interrupted Long Rests resume rather than restarting."
      }
    ]
  },
  {
    "id": "humanoid:unarmed-combatant",
    "name": "Unarmed Combatant",
    "nature": "humanoid",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "Unarmed strikes deal 1d4 kinetic damage using Strength or Dexterity.",
    "text": "Unarmed strikes deal 1d4 kinetic damage and may use Strength or Dexterity for both attack and damage rolls.",
    "effects": [
      {
        "type": "weaponRule",
        "kind": "unarmedDie",
        "params": {
          "name": "Unarmed Strike",
          "die": 4,
          "dieCount": 1,
          "dieSize": 4,
          "attackKind": "meleeWeapon",
          "reachFeet": 5,
          "finesse": true,
          "damageType": "kinetic",
          "synthesizesAction": true
        }
      }
    ]
  },
  {
    "id": "humanoid:weapon-expert",
    "name": "Weapon Expert",
    "nature": "humanoid",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "Proficiency with all blasters, lightweapons, and vibroweapons (or 1/turn weapon damage reroll).",
    "text": "Gains proficiency with all blasters, lightweapons, and vibroweapons; for any weapon category already fully proficient in, once per turn may reroll weapon damage dice and use either total.",
    "effects": [
      {
        "type": "proficiency",
        "kind": "weapon",
        "target": "All Blasters, Lightweapons & Vibroweapons"
      },
      {
        "type": "rerollRule",
        "scope": "damage",
        "trigger": "oncePerTurn",
        "rerollKind": "savageAttacker",
        "mustUseNew": false,
        "cadence": "oncePerTurn",
        "condition": "reroll weapon damage dice for an already fully proficient weapon category and use either total",
        "pillLabel": "1/turn damage reroll"
      }
    ]
  },
  {
    "id": "tracker_droid:aerial-travel-package",
    "name": "Aerial Travel Package",
    "nature": "tracker_droid",
    "category": "Mobility",
    "source": "Expanded Content",
    "summary": "30-foot flying speed; opportunity attacks against it have disadvantage.",
    "text": "Gains a 30-foot flying speed, and opportunity attacks made against it have disadvantage.",
    "effects": [
      {
        "type": "speed",
        "mode": "fly",
        "base": 30
      },
      {
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Aerial Travel Package",
        "pillLabel": "Opp. attacks disadv.",
        "text": "Opportunity attacks made against your companion have disadvantage.",
        "pillTone": "bonus",
        "modifiesActions": [
          "Opportunity Attack"
        ]
      }
    ]
  },
  {
    "id": "tracker_droid:camouflage-module",
    "name": "Camouflage Module",
    "nature": "tracker_droid",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "Action to toggle invisibility (2-hour bank in 1-min increments; regains 1 hr per 12 hrs unused).",
    "text": "Action to activate/deactivate invisibility for itself and worn/carried gear (ends on attack, casting, or hostile action). Up to 2 hours total in 1-minute increments; recovers 1 hour per 12 hours unused.",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp_camouflage_module",
        "name": "Camouflage Module",
        "max": 120,
        "unit": "min",
        "recharge": "timed",
        "rechargeRate": {
          "recoverAmount": 60,
          "perUnusedHours": 12
        },
        "rechargeNote": "1 hr per 12 hrs unused (+5 min Short Rest / +40 min Long Rest)"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Camouflage Module",
        "resolutionKind": "selfToggle",
        "targetScope": "self",
        "cadence": "unlimited",
        "resourceId": "comp_camouflage_module",
        "cost": {
          "pool": "resource",
          "resourceId": "comp_camouflage_module",
          "amount": 1
        },
        "durationSpec": {
          "anchor": "timed",
          "value": 2,
          "unit": "hour"
        },
        "summary": "Toggle invisibility (2 hr bank, 1-min increments; ends on attack/hostile action).",
        "toggleEffect": {
          "name": "Camouflage Module",
          "note": "Invisible (with gear); ends on attack, cast, or hostile action"
        }
      },
      {
        "type": "conditionRule",
        "condition": "Invisible",
        "mode": "inflict",
        "targetScope": "self",
        "when": {
          "activeEffect": "Camouflage Module"
        },
        "note": "Invisible along with worn and carried gear; ends early on attack, casting, or hostile action."
      },
      {
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Camouflage Module (Invisible)",
        "pillLabel": "Invisible (ends on attack/cast)",
        "pillTone": "bonus",
        "when": {
          "activeEffect": "Camouflage Module"
        },
        "text": "Invisible along with worn and carried gear; attacks against the tracker droid have disadvantage and its attacks have advantage (ends on attack, casting, or hostile action)."
      }
    ]
  },
  {
    "id": "tracker_droid:darkvision-optics",
    "name": "Darkvision Optics",
    "nature": "tracker_droid",
    "category": "Senses",
    "source": "Expanded Content",
    "summary": "Darkvision 60 feet (or +30 feet if already has darkvision).",
    "text": "Grants darkvision to 60 feet, or extends existing darkvision by 30 feet.",
    "effects": [
      {
        "type": "sense",
        "kind": "darkvision",
        "range": 60,
        "extend": true,
        "extendRange": 30
      }
    ]
  },
  {
    "id": "tracker_droid:four-armed-tracker",
    "name": "Four-Armed Tracker",
    "nature": "tracker_droid",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "Adds two additional independent arms (benefit from 2 at a time; switch 1/round no action).",
    "text": "Gains two additional independent arms; benefits from items held in two arms at a time and may switch once per round without an action.",
    "effects": [
      {
        "type": "combatTrait",
        "kind": "fourArmed",
        "cadence": "oncePerRound",
        "note": "Four independent arms (benefit from items in 2 arms at a time; switch active pair once per round, no action)."
      },
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Four-Armed Tracker",
        "text": "Four independent arms; switch active 2-arm pair once per round (no action)."
      }
    ],
    "prerequisite": {
      "requiresAnyTrait": [
        "tracker_droid:pintsized-arms",
        "tracker_droid:undersized-arms"
      ]
    },
    "prerequisiteText": "Pintsized Arms or Undersized Arms"
  },
  {
    "id": "tracker_droid:heavy-plating",
    "name": "Heavy Plating",
    "nature": "tracker_droid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "Armor Class becomes 14.",
    "text": "Heavy chassis plating sets Armor Class to 14.",
    "effects": [
      {
        "type": "acFormula",
        "label": "Heavy Plating",
        "base": 14,
        "abilities": []
      }
    ]
  },
  {
    "id": "tracker_droid:interfaced-assistance-protocol",
    "name": "Interfaced Assistance Protocol",
    "nature": "tracker_droid",
    "category": "Interface",
    "source": "Expanded Content",
    "summary": "5th level: while interfaced, handler can reroll one die when given Help advantage.",
    "text": "While interfaced via Tracker Droid Interface, whenever your companion's Help action grants you advantage on a check or attack roll, you may reroll one of the dice once.",
    "effects": [
      {
        "type": "rerollRule",
        "scope": "attack",
        "trigger": "onAdvantage",
        "rerollKind": "elvenAccuracy",
        "rerollLimit": 1,
        "mustUseNew": false,
        "cadence": "unlimited",
        "condition": "attack roll granted advantage by companion's Help while interfaced",
        "pillLabel": "Reroll 1 die on Help adv.",
        "modifiesActions": [
          "Help"
        ]
      },
      {
        "type": "rerollRule",
        "scope": "skill",
        "trigger": "onAdvantage",
        "rerollKind": "elvenAccuracy",
        "rerollLimit": 1,
        "mustUseNew": false,
        "cadence": "unlimited",
        "condition": "ability check granted advantage by companion's Help while interfaced",
        "pillLabel": "Reroll 1 die on Help adv."
      }
    ],
    "prerequisite": {
      "minLevel": 5
    },
    "prerequisiteText": "5th level"
  },
  {
    "id": "tracker_droid:interfaced-crafting-protocol",
    "name": "Interfaced Crafting Protocol",
    "nature": "tracker_droid",
    "category": "Interface",
    "source": "Expanded Content",
    "summary": "5th level: while interfaced, handler gains advantage (or reroll 1 die) on proficient artisan checks.",
    "text": "While interfaced via Tracker Droid Interface, grants advantage on proficient artisan's implements checks (or reroll one die once if already at advantage).",
    "effects": [
      {
        "type": "contextualNote",
        "surface": "skills",
        "title": "Interfaced Crafting Protocol",
        "pillLabel": "Adv artisan checks (interfaced)",
        "text": "While interfaced, handler has advantage (or reroll one die once if already at advantage) on proficient artisan's implements checks."
      },
      {
        "type": "rerollRule",
        "scope": "tool",
        "trigger": "onAdvantage",
        "rerollKind": "elvenAccuracy",
        "rerollLimit": 1,
        "mustUseNew": false,
        "cadence": "unlimited",
        "condition": "proficient artisan's implements check while interfaced",
        "pillLabel": "Reroll 1 die (artisan adv.)"
      }
    ],
    "prerequisite": {
      "minLevel": 5
    },
    "prerequisiteText": "5th level"
  },
  {
    "id": "tracker_droid:interfaced-distraction-protocol",
    "name": "Interfaced Distraction Protocol",
    "nature": "tracker_droid",
    "category": "Interface",
    "source": "Expanded Content",
    "summary": "5th level: while interfaced, enemies within 5 ft. of companion cannot make opportunity attacks vs you.",
    "text": "While interfaced via Tracker Droid Interface, when your companion is within 5 feet of a creature, you do not provoke opportunity attacks moving out of that creature's reach.",
    "effects": [
      {
        "type": "combatTrait",
        "kind": "other",
        "allyRadiusFeet": 5,
        "modifiesActions": [
          "Opportunity Attack"
        ],
        "note": "While interfaced, creatures within 5 feet of your companion cannot make opportunity attacks when you leave their reach."
      },
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Interfaced Distraction Protocol",
        "modifiesActions": [
          "Opportunity Attack"
        ],
        "text": "While interfaced, creatures within 5 feet of your companion cannot make opportunity attacks when you leave their reach."
      }
    ],
    "prerequisite": {
      "minLevel": 5
    },
    "prerequisiteText": "5th level"
  },
  {
    "id": "tracker_droid:interfaced-healing-protocol",
    "name": "Interfaced Healing Protocol",
    "nature": "tracker_droid",
    "category": "Interface",
    "source": "Expanded Content",
    "summary": "5th level: while interfaced, healing a creature within 5 ft. of companion rolls dice twice (take either).",
    "text": "While interfaced via Tracker Droid Interface, when you restore hit points to a creature within 5 feet of your companion, roll the healing dice twice and take either total.",
    "effects": [
      {
        "type": "castingModifier",
        "kind": "note",
        "castingScope": {
          "hasHealing": true
        },
        "label": "Interfaced Healing Protocol",
        "text": "While interfaced, when you restore hit points to a creature within 5 feet of your companion, roll the healing dice twice and take either total."
      },
      {
        "type": "rerollRule",
        "scope": "power",
        "trigger": "onHeal",
        "rerollKind": "savageAttacker",
        "rerollLimit": 1,
        "mustUseNew": false,
        "cadence": "unlimited",
        "condition": "roll the healing dice twice and use either total when restoring hit points to a creature within 5 feet of your interfaced companion",
        "pillLabel": "Roll healing dice twice (5 ft.)"
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "castingScope": {
          "hasHealing": true
        },
        "title": "Interfaced Healing Protocol",
        "text": "While interfaced, roll healing dice twice (take either) for targets within 5 feet of your companion."
      },
      {
        "type": "attackDamageMod",
        "scope": "power",
        "damageRollMode": "pmax",
        "alsoAppliesToPowers": true,
        "castingScope": {
          "hasHealing": true
        },
        "condition": "while interfaced via Tracker Droid Interface, restoring hit points to a creature within 5 feet of your companion",
        "note": "Roll healing dice twice and take either total."
      }
    ],
    "prerequisite": {
      "minLevel": 5
    },
    "prerequisiteText": "5th level"
  },
  {
    "id": "tracker_droid:interfaced-tracking-protocol",
    "name": "Interfaced Tracking Protocol",
    "nature": "tracker_droid",
    "category": "Interface",
    "source": "Expanded Content",
    "summary": "5th level: while interfaced and both tracking, advantage (or 1 reroll) on Survival tracking checks.",
    "text": "While interfaced via Tracker Droid Interface and both tracking the same target, you gain advantage on Wisdom (Survival) checks to track it (or reroll one die once if already at advantage).",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Survival"
        ],
        "mode": "advantage",
        "condition": "tracking while interfaced",
        "pillLabel": "Adv Survival tracking (interfaced)"
      },
      {
        "type": "rerollRule",
        "scope": "skill",
        "skills": [
          "Survival"
        ],
        "trigger": "onAdvantage",
        "rerollKind": "elvenAccuracy",
        "rerollLimit": 1,
        "mustUseNew": false,
        "cadence": "unlimited",
        "condition": "tracking the same target while interfaced",
        "pillLabel": "Reroll 1 die (Survival adv.)"
      }
    ],
    "prerequisite": {
      "minLevel": 5
    },
    "prerequisiteText": "5th level"
  },
  {
    "id": "tracker_droid:keen-hearing",
    "name": "Keen Hearing",
    "nature": "tracker_droid",
    "category": "Senses",
    "source": "Expanded Content",
    "summary": "Advantage on Wisdom (Perception) checks relying on hearing.",
    "text": "Has advantage on Wisdom (Perception) checks that rely on hearing.",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "hearing",
        "pillLabel": "Adv Perception (hearing)"
      }
    ]
  },
  {
    "id": "tracker_droid:keen-sight",
    "name": "Keen Sight",
    "nature": "tracker_droid",
    "category": "Senses",
    "source": "Expanded Content",
    "summary": "Advantage on Wisdom (Perception) checks relying on sight.",
    "text": "Has advantage on Wisdom (Perception) checks that rely on sight.",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "sight",
        "pillLabel": "Adv Perception (sight)"
      }
    ]
  },
  {
    "id": "tracker_droid:keen-smell",
    "name": "Keen Smell",
    "nature": "tracker_droid",
    "category": "Senses",
    "source": "Expanded Content",
    "summary": "Advantage on Wisdom (Perception) checks relying on smell.",
    "text": "Has advantage on Wisdom (Perception) checks that rely on smell.",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Perception"
        ],
        "mode": "advantage",
        "condition": "smell",
        "pillLabel": "Adv Perception (smell)"
      }
    ]
  },
  {
    "id": "tracker_droid:laser-cutter",
    "name": "Laser Cutter",
    "nature": "tracker_droid",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "Cuts through 1-inch-thick glass at 3 inches per round.",
    "text": "Equipped with a precision laser cutter able to cut 1-inch-thick glass at 3 inches per round.",
    "effects": [
      {
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Laser Cutter",
        "modifiesActions": [
          "Use an Object"
        ],
        "text": "Cuts 1-inch-thick glass at 3 inches per round."
      }
    ]
  },
  {
    "id": "tracker_droid:light-plating",
    "name": "Light Plating",
    "nature": "tracker_droid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "Armor Class becomes 11 + Dexterity modifier.",
    "text": "Light chassis plating sets Armor Class to 11 + Dexterity modifier.",
    "effects": [
      {
        "type": "acFormula",
        "label": "Light Plating",
        "base": 11,
        "abilities": [
          "Dexterity"
        ]
      }
    ]
  },
  {
    "id": "tracker_droid:medium-plating",
    "name": "Medium Plating",
    "nature": "tracker_droid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "Armor Class becomes 13 + Dexterity modifier (max +2).",
    "text": "Medium chassis plating sets Armor Class to 13 + Dexterity modifier (maximum +2).",
    "effects": [
      {
        "type": "acFormula",
        "label": "Medium Plating",
        "base": 13,
        "abilities": [
          "Dexterity"
        ],
        "maxDex": 2
      }
    ]
  },
  {
    "id": "tracker_droid:pintsized-arms",
    "name": "Pintsized Arms",
    "nature": "tracker_droid",
    "category": "Chassis",
    "source": "Expanded Content",
    "summary": "Size Tiny: gains two arms (cannot use medium/heavy shields, two-handed, or versatile weapons).",
    "text": "Adds two Tiny manipulator arms; cannot use medium or heavy shields or two-handed/versatile weapons, and non-light one-handed weapons require two hands.",
    "effects": [
      {
        "type": "combatTrait",
        "kind": "pintsized",
        "note": "Adds two Tiny manipulator arms; cannot use medium or heavy shields or two-handed/versatile weapons, and non-light one-handed weapons require two hands."
      },
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Pintsized Arms",
        "text": "Two Tiny arms; no medium/heavy shields or two-handed/versatile weapons."
      }
    ],
    "prerequisite": {
      "requiresSize": "Tiny"
    },
    "prerequisiteText": "Size: Tiny"
  },
  {
    "id": "tracker_droid:proficiency-protocol",
    "name": "Proficiency Protocol",
    "nature": "tracker_droid",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "Gains proficiency in one skill or tool of your choice.",
    "text": "Installs a skill or tool proficiency of your choice.",
    "effects": [
      {
        "type": "proficiency",
        "kind": "skillOrTool",
        "target": "Chosen Skill or Tool",
        "rank": 1
      }
    ],
    "choiceSpec": {
      "kind": "skillOrTool",
      "count": 1,
      "distinctChoice": true,
      "label": "Skill or Tool"
    }
  },
  {
    "id": "tracker_droid:ranged-interface-protocol",
    "name": "Ranged Interface Protocol",
    "nature": "tracker_droid",
    "category": "Interface",
    "source": "Expanded Content",
    "summary": "Interface interaction range increases by +50 ft. (+100 at 5th, +150 at 9th, +200 at 13th, +250 at 17th, +300 at 20th).",
    "text": "Extends interaction range with your tracker droid by +50 feet (scaling to +100 at 5th, +150 at 9th, +200 at 13th, +250 at 17th, and +300 at 20th level).",
    "effects": [
      {
        "type": "contextualNote",
        "surface": "casting",
        "castingScope": {
          "powerType": "Tech"
        },
        "title": "Ranged Interface Protocol",
        "rangeTiers": [[1, 50], [5, 100], [9, 150], [13, 200], [17, 250], [20, 300]],
        "rangePrefix": "+",
        "rangeUnit": "ft.",
        "rangeLabel": "interface range",
        "resolvedSummary": "{rangeTier} interface range.",
        "text": "+50 ft. interface range (+100 at 5th, +150 at 9th, +200 at 13th, +250 at 17th, +300 at 20th level)."
      }
    ]
  },
  {
    "id": "tracker_droid:ranged-shockshot",
    "name": "Ranged Shockshot",
    "nature": "tracker_droid",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "Gains ranged shockshot attack (30/90 ft., lightning damage equal to shockprod).",
    "text": "Gains a ranged shockshot attack (30/90 feet) dealing lightning damage equal to its shockprod damage.",
    "effects": [
      {
        "type": "weaponRule",
        "kind": "naturalWeapon",
        "params": {
          "name": "Ranged Shockshot",
          "ranged": true,
          "attackKind": "rangedWeapon",
          "ability": "Dexterity",
          "rangeNormal": 30,
          "rangeLong": 90,
          "damageDieRef": "shockprod",
          "damageType": "lightning",
          "synthesizesAction": true
        }
      }
    ]
  },
  {
    "id": "tracker_droid:scomp-link",
    "name": "Scomp Link",
    "nature": "tracker_droid",
    "category": "Interface",
    "source": "Expanded Content",
    "summary": "9th level: while interfaced, you or companion may reroll an Intelligence (slicer's kit) check.",
    "text": "Integrated scomp link: while interfaced, you or your companion can reroll an Intelligence (slicer's kit) check (must use the new roll).",
    "effects": [
      {
        "type": "rerollRule",
        "scope": "tool",
        "abilities": [
          "Intelligence"
        ],
        "trigger": "any",
        "rerollKind": "checkReroll",
        "rerollLimit": 1,
        "mustUseNew": true,
        "cadence": "unlimited",
        "condition": "Intelligence (slicer's kit) check while interfaced",
        "pillLabel": "Reroll slicer's kit"
      }
    ],
    "prerequisite": {
      "minLevel": 9
    },
    "prerequisiteText": "9th level"
  },
  {
    "id": "tracker_droid:sentry-dish",
    "name": "Sentry Dish",
    "nature": "tracker_droid",
    "category": "Casting",
    "source": "Expanded Content",
    "summary": "Learns the Alarm tech power (cast once per Long Rest without tech points; Intelligence).",
    "text": "Learns the Alarm tech power and can cast it once per Long Rest without spending tech points (Intelligence).",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:sentry-dish",
        "name": "Alarm",
        "max": "1",
        "recharge": "long"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Sentry Dish (Alarm)",
        "resolutionKind": "delegated",
        "delegateTo": "castPower",
        "delegateActionName": "Alarm",
        "delegatePowerFilter": {
          "powerType": "Tech",
          "maxLevel": 1
        },
        "targetScope": "none",
        "resourceId": "comp:sentry-dish",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:sentry-dish",
          "amount": 1
        },
        "cadence": "oncePerLongRest",
        "durationSpec": {
          "anchor": "instant"
        },
        "modifiesActions": [
          "Cast a Power"
        ],
        "summary": "Cast Alarm tech power without tech points (once per Long Rest)."
      },
      {
        "type": "grantPower",
        "power": "Alarm",
        "powerType": "tech",
        "countsAgainstKnown": false,
        "castingAbility": "Intelligence"
      }
    ]
  },
  {
    "id": "tracker_droid:size-small",
    "name": "Size: Small",
    "nature": "tracker_droid",
    "category": "Size",
    "source": "Expanded Content",
    "summary": "Size becomes Small; +level+1 HP, 1d6 Hit Die, 1d4 shockprod, 25 ft. walk speed.",
    "text": "Size becomes Small; gains level + 1 hit points, Hit Die becomes d6, shockprod damage becomes 1d4 lightning, and walking speed increases to 25 feet.",
    "effects": [
      {
        "type": "sizeMod",
        "sizeOverride": "Small"
      }
    ],
    "sizeStep": {
      "size": "Small",
      "hitDieSize": 6,
      "walkSpeed": 25,
      "shockprodDie": 4
    }
  },
  {
    "id": "tracker_droid:spider-legs",
    "name": "Spider Legs",
    "nature": "tracker_droid",
    "category": "Mobility",
    "source": "Expanded Content",
    "summary": "Climbing speed equal to walking speed; advantage on Strength saves and Athletics checks to climb.",
    "text": "Gains a climbing speed equal to its walking speed and advantage on Strength saving throws and Strength (Athletics) checks involving climbing.",
    "effects": [
      {
        "type": "speed",
        "mode": "climb",
        "base": "walk"
      },
      {
        "type": "saveMod",
        "abilities": [
          "Strength"
        ],
        "mode": "advantage",
        "condition": "climbing",
        "pillLabel": "Adv Strength saves (climbing)"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Athletics"
        ],
        "mode": "advantage",
        "condition": "climbing",
        "pillLabel": "Adv Athletics (climbing)"
      }
    ]
  },
  {
    "id": "tracker_droid:storage",
    "name": "Storage",
    "nature": "tracker_droid",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "Hidden compartment storing up to 1 lb. (DC 15 Investigation to locate).",
    "text": "Adds a concealed compartment holding up to 1 pound; discovering it requires a DC 15 Intelligence (Investigation) check.",
    "effects": [
      {
        "type": "contextualNote",
        "surface": "skills",
        "title": "Storage",
        "pillLabel": "Hidden 1-lb. slot (DC 15)",
        "text": "Concealed 1-lb. storage compartment (DC 15 Investigation to find)."
      }
    ]
  },
  {
    "id": "tracker_droid:techcasting-range-protocol",
    "name": "Techcasting Range Protocol",
    "nature": "tracker_droid",
    "category": "Interface",
    "source": "Expanded Content",
    "summary": "Cast ranged (≥5 ft.) tech powers through interfaced companion within 5 ft. of target (scales to 120 ft. at 20th).",
    "text": "Allows casting tech powers (range 5+ feet) through your interfaced companion while it is within 5 feet of the target (10 ft. at 5th, 20 ft. at 9th, 30 ft. at 13th, 60 ft. at 17th, 120 ft. at 20th).",
    "effects": [
      {
        "type": "castingModifier",
        "kind": "note",
        "castingScope": {
          "powerType": "Tech"
        },
        "label": "Techcasting Range Protocol",
        "rangeTiers": [[1, 5], [5, 10], [9, 20], [13, 30], [17, 60], [20, 120]],
        "rangeUnit": "ft.",
        "rangeLabel": "of target",
        "resolvedSummary": "Cast ranged (5+ ft.) tech powers through your interfaced companion within {rangeTier} of target.",
        "text": "Cast ranged (5+ ft.) tech powers through your interfaced companion when it is within 5 feet of the target (10 ft. at 5th, 20 ft. at 9th, 30 ft. at 13th, 60 ft. at 17th, 120 ft. at 20th level)."
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "castingScope": {
          "powerType": "Tech"
        },
        "title": "Techcasting Range Protocol",
        "rangeTiers": [[1, 5], [5, 10], [9, 20], [13, 30], [17, 60], [20, 120]],
        "rangeUnit": "ft.",
        "rangeLabel": "of target",
        "resolvedSummary": "Cast ranged (5+ ft.) tech powers through your interfaced companion within {rangeTier} of target.",
        "text": "Cast ranged (5+ ft.) tech powers through your interfaced companion near the target (5 ft., scaling to 120 ft. at 20th level)."
      }
    ]
  },
  {
    "id": "tracker_droid:truesight-optics",
    "name": "Truesight Optics",
    "nature": "tracker_droid",
    "category": "Senses",
    "source": "Expanded Content",
    "summary": "13th level: truesight out to 60 feet (sees through illusions and detects invisibility).",
    "text": "Grants truesight out to 60 feet, seeing through illusions and detecting invisibility.",
    "effects": [
      {
        "type": "sense",
        "kind": "truesight",
        "range": 60
      }
    ],
    "prerequisite": {
      "minLevel": 13,
      "requiresTrait": "tracker_droid:darkvision-optics"
    },
    "prerequisiteText": "13th level, Darkvision Optics"
  },
  {
    "id": "tracker_droid:undersized-arms",
    "name": "Undersized Arms",
    "nature": "tracker_droid",
    "category": "Chassis",
    "source": "Expanded Content",
    "summary": "Size Small: gains two arms (no heavy shields or non-light two-handed martial weapons).",
    "text": "Adds two Small manipulator arms; cannot use heavy shields or non-light two-handed martial weapons, and versatile martial weapons require two hands.",
    "effects": [
      {
        "type": "combatTrait",
        "kind": "undersized",
        "note": "Adds two Small manipulator arms; cannot use heavy shields or non-light two-handed martial weapons, and versatile martial weapons require two hands."
      },
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Undersized Arms",
        "text": "Two Small arms; no heavy shields or non-light two-handed martial weapons."
      }
    ],
    "prerequisite": {
      "requiresSize": "Small"
    },
    "prerequisiteText": "Size: Small"
  },
  {
    "id": "turret:augmenting-barrier",
    "name": "Augmenting Barrier",
    "nature": "turret",
    "category": "Barrier",
    "source": "Expanded Content",
    "summary": "5th level (once per Short Rest): action 1-min barrier (5/10/15 ft. radius); tech powers fired out gain +½ Intelligence mod damage.",
    "text": "Once per Short or Long Rest, as an action reduce turret speed (10/5/0 ft. by size) to project a 5/10/15-foot radius barrier for 1 minute (bonus action to end). Tech powers cast from inside against targets outside gain +½ creator Intelligence modifier (rounded up) to damage.",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:augmenting-barrier",
        "name": "Augmenting Barrier",
        "max": "1",
        "recharge": "short"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Augmenting Barrier",
        "resolutionKind": "selfToggle",
        "targetScope": "selfAndAllies",
        "auraRadius": "5/10/15 ft.",
        "resourceId": "comp:augmenting-barrier",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:augmenting-barrier",
          "amount": 1
        },
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "timed",
          "value": 1,
          "unit": "minute"
        },
        "summary": "1-min barrier (5/10/15 ft.): tech powers fired out deal +½ Intelligence mod (rounded up) damage.",
        "toggleEffect": {
          "name": "Augmenting Barrier",
          "note": "Speed 10/5/0 ft.; outgoing tech +½ Intelligence mod"
        }
      },
      {
        "type": "castingModifier",
        "kind": "damageModBonus",
        "label": "Augmenting Barrier",
        "castingScope": {
          "powerType": "Tech"
        },
        "bonusFormula": "halfIntUp",
        "when": {
          "activeEffect": "Augmenting Barrier"
        },
        "text": "Tech powers cast from inside against targets outside gain +½ creator Intelligence modifier (rounded up) to damage."
      },
      {
        "type": "speed",
        "mode": "walk",
        "note": "Speed reduced while Augmenting Barrier is active (10 ft. Small, 5 ft. Medium, 0 ft. Large; bonus action to end).",
        "when": {
          "activeEffect": "Augmenting Barrier"
        }
      },
      {
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Augmenting Barrier (Active)",
        "pillLabel": "Barrier: +½ Intelligence tech dmg",
        "pillTone": "bonus",
        "when": {
          "activeEffect": "Augmenting Barrier"
        },
        "text": "Barrier active (5/10/15 ft. radius; speed reduced to 10/5/0 ft. by size; bonus action to end). Tech powers cast from inside against targets outside gain +½ creator Intelligence modifier (rounded up) to damage."
      }
    ],
    "prerequisite": {
      "minLevel": 5
    },
    "prerequisiteText": "5th level"
  },
  {
    "id": "turret:autoreload",
    "name": "Autoreload",
    "nature": "turret",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "Preload 2 extra power cells (or 20 slug cartridges each); reload 1/turn without an action.",
    "text": "Preloads 2 additional power cells (or 20 slug cartridges each), allowing you to reload the turret's blaster once per turn without using an action until preloaded ammo is spent.",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:autoreload",
        "name": "Preloaded Cells",
        "max": "2",
        "recharge": "trigger",
        "rechargeNote": "Reloaded manually"
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Autoreload",
        "resolutionKind": "utility",
        "targetScope": "self",
        "resourceId": "comp:autoreload",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:autoreload",
          "amount": 1
        },
        "cadence": "oncePerTurn",
        "modifiesActions": [
          "Use an Object"
        ],
        "summary": "Reload the turret's blaster once per turn without using an action (2 preloaded cells or 40 slugs)."
      },
      {
        "type": "weaponRule",
        "kind": "reloadMod",
        "scope": "blaster",
        "cadence": "oncePerTurn",
        "params": {
          "freeReload": true,
          "actionCost": "none",
          "preloadedCells": 2,
          "slugCartridgesPerCell": 20,
          "note": "Reload the turret's blaster once per turn without using an action until the 2 preloaded power cells (or 40 slug cartridges) are spent."
        }
      }
    ]
  },
  {
    "id": "turret:climbing-turret",
    "name": "Climbing Turret",
    "nature": "turret",
    "category": "Mobility",
    "source": "Expanded Content",
    "summary": "Climbing speed equal to walking speed; advantage on Strength saves and Athletics checks to climb.",
    "text": "Gains a climbing speed equal to its walking speed and advantage on Strength saving throws and Strength (Athletics) checks involving climbing.",
    "effects": [
      {
        "type": "speed",
        "mode": "climb",
        "base": "walk"
      },
      {
        "type": "saveMod",
        "abilities": [
          "Strength"
        ],
        "mode": "advantage",
        "condition": "climbing",
        "pillLabel": "Adv Strength saves (climbing)"
      },
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Athletics"
        ],
        "mode": "advantage",
        "condition": "climbing",
        "pillLabel": "Adv Athletics (climbing)"
      }
    ]
  },
  {
    "id": "turret:cloaking-barrier",
    "name": "Cloaking Barrier",
    "nature": "turret",
    "category": "Barrier",
    "source": "Expanded Content",
    "summary": "5th level (once per Short Rest): action 1-min lightly obscured barrier (5/10/15 ft.); −10 Perception from outside.",
    "text": "Once per Short or Long Rest, as an action reduce turret speed (10/5/0 ft. by size) to project a 5/10/15-foot lightly obscured barrier for 1 minute (bonus action to end). Outside Wisdom (Perception) checks to detect anything inside take a −10 penalty.",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:cloaking-barrier",
        "name": "Cloaking Barrier",
        "max": "1",
        "recharge": "short"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Cloaking Barrier",
        "resolutionKind": "selfToggle",
        "targetScope": "selfAndAllies",
        "auraRadius": "5/10/15 ft.",
        "resourceId": "comp:cloaking-barrier",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:cloaking-barrier",
          "amount": 1
        },
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "timed",
          "value": 1,
          "unit": "minute"
        },
        "summary": "1-min lightly obscured barrier (5/10/15 ft.); −10 Perception from outside.",
        "toggleEffect": {
          "name": "Cloaking Barrier",
          "note": "Speed 10/5/0 ft.; lightly obscured, −10 outside Perception"
        }
      },
      {
        "type": "speed",
        "mode": "walk",
        "note": "Speed reduced while Cloaking Barrier is active (10 ft. Small, 5 ft. Medium, 0 ft. Large; bonus action to end).",
        "when": {
          "activeEffect": "Cloaking Barrier"
        }
      },
      {
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Cloaking Barrier (Active)",
        "pillLabel": "Lightly obscured (−10 Perception)",
        "pillTone": "bonus",
        "when": {
          "activeEffect": "Cloaking Barrier"
        },
        "text": "Barrier active (5/10/15 ft. radius; speed reduced to 10/5/0 ft. by size; bonus action to end). Interior is lightly obscured; outside Wisdom (Perception) checks to detect anything inside take a −10 penalty."
      },
      {
        "type": "hideRule",
        "kind": "obscurementEligibility",
        "condition": "inside active Cloaking Barrier (5/10/15 ft. lightly obscured)",
        "when": {
          "activeEffect": "Cloaking Barrier"
        },
        "note": "Interior of the active Cloaking Barrier (5/10/15 ft.) is lightly obscured for hiding."
      },
      {
        "type": "hideRule",
        "kind": "observerPenalty",
        "perceptionPenalty": -10,
        "condition": "outside Wisdom (Perception) checks to detect anything inside the barrier",
        "when": {
          "activeEffect": "Cloaking Barrier"
        },
        "note": "Outside Wisdom (Perception) checks to detect anything inside the active Cloaking Barrier take a −10 penalty."
      }
    ],
    "prerequisite": {
      "minLevel": 5
    },
    "prerequisiteText": "5th level"
  },
  {
    "id": "turret:deployment-accelerator",
    "name": "Deployment Accelerator",
    "nature": "turret",
    "category": "Mobility",
    "source": "Expanded Content",
    "summary": "Deploys and undeploys instantly (once per turn).",
    "text": "Deploys and undeploys immediately instead of waiting until the start of your next turn (limit once per turn).",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Deployment Accelerator",
        "resolutionKind": "utility",
        "targetScope": "self",
        "cadence": "oncePerTurn",
        "durationSpec": {
          "anchor": "instant"
        },
        "summary": "Deploy or undeploy immediately instead of waiting until the start of your next turn (1/turn)."
      }
    ]
  },
  {
    "id": "turret:disguised-turret",
    "name": "Disguised Turret",
    "nature": "turret",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "Collapses into an innocuous container while undeployed; advantage on Deception to hide its nature.",
    "text": "Collapses into an innocuous container while undeployed, granting you advantage on Charisma (Deception) checks to conceal its true nature.",
    "effects": [
      {
        "type": "conditionalCheckMod",
        "skills": [
          "Deception"
        ],
        "mode": "advantage",
        "condition": "hiding undeployed turret",
        "pillLabel": "Adv Deception (undeployed)"
      }
    ]
  },
  {
    "id": "turret:fighting-style",
    "name": "Fighting Style",
    "nature": "turret",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "Adopts one Fighting Style option from Player's Handbook Chapter 6.",
    "text": "Learns one Fighting Style option from Chapter 6 of the Player's Handbook (each style may be taken only once).",
    "effects": [
      {
        "type": "combatOptionGrant",
        "kind": "fightingStyle",
        "count": 1
      }
    ]
  },
  {
    "id": "turret:hovering-turret",
    "name": "Hovering Turret",
    "nature": "turret",
    "category": "Mobility",
    "source": "Expanded Content",
    "summary": "Hovers 5 feet above ground while deployed and ignores difficult terrain.",
    "text": "Hovers 5 feet above the ground while deployed and ignores difficult terrain while hovering.",
    "effects": [
      {
        "type": "speed",
        "mode": "walk",
        "ignoreDifficultTerrain": true,
        "note": "Hovers 5 feet above the ground while deployed and ignores difficult terrain while hovering."
      }
    ]
  },
  {
    "id": "turret:integrated-grenade-launcher",
    "name": "Integrated Grenade Launcher",
    "nature": "turret",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "Repeatable: integrates a grenade launcher (+1 reload number per additional pick).",
    "text": "Integrates a grenade launcher into the turret chassis. Selecting this trait again increases the launcher's reload number by 1.",
    "effects": [
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Integrated Grenade Launcher",
        "modifiesActions": [
          "Throw Grenades and Set Mines"
        ],
        "text": "Integrated grenade launcher (+1 reload per repeat pick)."
      },
      {
        "type": "weaponRule",
        "kind": "reloadMod",
        "scope": "integratedGrenadeLauncher",
        "params": {
          "deltaPerAdditionalPick": 1,
          "repeatable": true,
          "maxCount": 4,
          "note": "Each additional selection of Integrated Grenade Launcher increases the integrated grenade launcher's reload number by 1."
        }
      },
      {
        "type": "weaponRule",
        "kind": "integratedWeapon",
        "params": {
          "weaponName": "Grenade Launcher",
          "scope": "integratedGrenadeLauncher",
          "attackKind": "rangedWeapon",
          "modifiesActions": [
            "Throw Grenades and Set Mines"
          ],
          "synthesizesAction": true,
          "reloadDeltaPerAdditionalPick": 1
        }
      }
    ],
    "repeatable": true,
    "maxCount": 4
  },
  {
    "id": "turret:integrated-projector",
    "name": "Integrated Projector",
    "nature": "turret",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "Repeatable: integrates a vapor projector (+1 reload number per additional pick).",
    "text": "Integrates a vapor projector into the turret chassis. Selecting this trait again increases the projector's reload number by 1.",
    "effects": [
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Integrated Projector",
        "modifiesActions": [
          "Attack"
        ],
        "text": "Integrated vapor projector (+1 reload per repeat pick)."
      },
      {
        "type": "weaponRule",
        "kind": "reloadMod",
        "scope": "integratedProjector",
        "params": {
          "deltaPerAdditionalPick": 1,
          "repeatable": true,
          "maxCount": 4,
          "note": "Each additional selection of Integrated Projector increases the integrated vapor projector's reload number by 1."
        }
      },
      {
        "type": "weaponRule",
        "kind": "integratedWeapon",
        "params": {
          "weaponName": "Vapor Projector",
          "scope": "integratedProjector",
          "attackKind": "rangedWeapon",
          "modifiesActions": [
            "Attack"
          ],
          "synthesizesAction": true,
          "reloadDeltaPerAdditionalPick": 1
        }
      }
    ],
    "repeatable": true,
    "maxCount": 4
  },
  {
    "id": "turret:integrated-rocket-launcher",
    "name": "Integrated Rocket Launcher",
    "nature": "turret",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "Repeatable: integrates a rocket launcher (+1 reload number per additional pick).",
    "text": "Integrates a rocket launcher into the turret chassis. Selecting this trait again increases the launcher's reload number by 1.",
    "effects": [
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Integrated Rocket Launcher",
        "modifiesActions": [
          "Attack"
        ],
        "text": "Integrated rocket launcher (+1 reload per repeat pick)."
      },
      {
        "type": "weaponRule",
        "kind": "reloadMod",
        "scope": "integratedRocketLauncher",
        "params": {
          "deltaPerAdditionalPick": 1,
          "repeatable": true,
          "maxCount": 4,
          "note": "Each additional selection of Integrated Rocket Launcher increases the integrated rocket launcher's reload number by 1."
        }
      },
      {
        "type": "weaponRule",
        "kind": "integratedWeapon",
        "params": {
          "weaponName": "Rocket Launcher",
          "scope": "integratedRocketLauncher",
          "attackKind": "rangedWeapon",
          "modifiesActions": [
            "Attack"
          ],
          "synthesizesAction": true,
          "reloadDeltaPerAdditionalPick": 1
        }
      }
    ],
    "repeatable": true,
    "maxCount": 4
  },
  {
    "id": "turret:modifiable-weaponry",
    "name": "Modifiable Weaponry",
    "nature": "turret",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "Repeatable (max 2): swap integrated vibroweapon or blaster with another weapon of the same type.",
    "text": "Replaces the turret's integrated vibroweapon or blaster with a different weapon of the same type (cannot be removed while not disabled). May be chosen up to twice.",
    "effects": [
      {
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Modifiable Weaponry",
        "text": "Replace integrated vibroweapon or blaster with another of the same type."
      },
      {
        "type": "weaponRule",
        "kind": "modifiableWeaponry",
        "params": {
          "allowedCategories": [
            "vibroweapon",
            "blaster"
          ],
          "sameTypeSwapOnly": true,
          "requiresDisabledToRemove": true,
          "repeatable": true,
          "maxCount": 2
        }
      }
    ],
    "repeatable": true,
    "maxCount": 2
  },
  {
    "id": "turret:phalanx-barrier",
    "name": "Phalanx Barrier",
    "nature": "turret",
    "category": "Barrier",
    "source": "Expanded Content",
    "summary": "5th level (once per Short Rest): action 1-min barrier (5/10/15 ft.); incoming ranged weapon attacks have disadvantage.",
    "text": "Once per Short or Long Rest, as an action reduce turret speed (10/5/0 ft. by size) to project a 5/10/15-foot barrier for 1 minute (bonus action to end). Ranged weapon attacks passing from outside through the barrier have disadvantage.",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:phalanx-barrier",
        "name": "Phalanx Barrier",
        "max": "1",
        "recharge": "short"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Phalanx Barrier",
        "resolutionKind": "selfToggle",
        "targetScope": "selfAndAllies",
        "auraRadius": "5/10/15 ft.",
        "resourceId": "comp:phalanx-barrier",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:phalanx-barrier",
          "amount": 1
        },
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "timed",
          "value": 1,
          "unit": "minute"
        },
        "summary": "1-min barrier (5/10/15 ft.): incoming ranged weapon attacks have disadvantage.",
        "toggleEffect": {
          "name": "Phalanx Barrier",
          "note": "Speed 10/5/0 ft.; incoming ranged weapon attacks disadv"
        }
      },
      {
        "type": "speed",
        "mode": "walk",
        "note": "Speed reduced while Phalanx Barrier is active (10 ft. Small, 5 ft. Medium, 0 ft. Large; bonus action to end).",
        "when": {
          "activeEffect": "Phalanx Barrier"
        }
      },
      {
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Phalanx Barrier (Active)",
        "pillLabel": "Incoming ranged attacks disadv.",
        "pillTone": "bonus",
        "when": {
          "activeEffect": "Phalanx Barrier"
        },
        "text": "Barrier active (5/10/15 ft. radius; speed reduced to 10/5/0 ft. by size; bonus action to end). Ranged weapon attacks passing from outside through the barrier have disadvantage."
      }
    ],
    "prerequisite": {
      "minLevel": 5
    },
    "prerequisiteText": "5th level"
  },
  {
    "id": "turret:ram-attachment",
    "name": "Ram Attachment",
    "nature": "turret",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "Battering ram grants +2 (Small), +3 (Medium), or +5 (Large) on Strength checks to break doors.",
    "text": "Integrated battering ram grants a bonus on Strength checks to break down physical doors: +2 (Small), +3 (Medium), or +5 (Large).",
    "effects": [
      {
        "type": "contextualNote",
        "surface": "skills",
        "title": "Ram Attachment",
        "pillLabel": "+2/+3/+5 Strength vs doors",
        "text": "+2 (Small) / +3 (Medium) / +5 (Large) on Strength checks to break down physical doors.",
        "handledBy": "checkModal"
      },
      {
        "type": "conditionalCheckMod",
        "ability": "Strength",
        "mode": "bonus",
        "bonusBySize": {
          "Small": 2,
          "Medium": 3,
          "Large": 5
        },
        "condition": "breaking down physical doors (+2 Small, +3 Medium, +5 Large)"
      }
    ]
  },
  {
    "id": "turret:rejuvenating-barrier",
    "name": "Rejuvenating Barrier",
    "nature": "turret",
    "category": "Barrier",
    "source": "Expanded Content",
    "summary": "5th level (once per Short Rest): action 1-min barrier (5/10/15 ft.); allies heal + gain temp HP equal to Intelligence mod (up to half max HP).",
    "text": "Once per Short or Long Rest, as an action reduce turret speed (10/5/0 ft. by size) to project a 5/10/15-foot barrier for 1 minute (bonus action to end). Friendly creatures entering or starting their turn inside regain HP (up to half max HP) and gain temp HP equal to your Intelligence modifier.",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:rejuvenating-barrier",
        "name": "Rejuvenating Barrier",
        "max": "1",
        "recharge": "short"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Rejuvenating Barrier",
        "resolutionKind": "selfToggle",
        "targetScope": "selfAndAllies",
        "auraRadius": "5/10/15 ft.",
        "resourceId": "comp:rejuvenating-barrier",
        "cost": {
          "pool": "resource",
          "resourceId": "comp:rejuvenating-barrier",
          "amount": 1
        },
        "cadence": "oncePerShortRest",
        "durationSpec": {
          "anchor": "timed",
          "value": 1,
          "unit": "minute"
        },
        "turnTriggers": [
          {
            "timing": "startOfTurn",
            "actor": "target",
            "inArea": true,
            "kind": "heal",
            "formula": "intMod",
            "note": "Friendly creature starting its turn inside regains HP equal to creator's Intelligence modifier (up to half max HP) and gains equal temporary HP."
          },
          {
            "timing": "enterArea",
            "actor": "target",
            "inArea": true,
            "kind": "heal",
            "formula": "intMod",
            "note": "Friendly creature entering the barrier regains HP equal to creator's Intelligence modifier (up to half max HP) and gains equal temporary HP."
          }
        ],
        "summary": "1-min barrier (5/10/15 ft.): allies heal (to ½ max) and gain temp HP = Intelligence mod.",
        "toggleEffect": {
          "name": "Rejuvenating Barrier",
          "note": "Speed 10/5/0 ft.; bonus action to end"
        }
      },
      {
        "type": "speed",
        "mode": "walk",
        "note": "Speed reduced while Rejuvenating Barrier is active (10 ft. Small, 5 ft. Medium, 0 ft. Large; bonus action to end).",
        "when": {
          "activeEffect": "Rejuvenating Barrier"
        }
      },
      {
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Rejuvenating Barrier (Active)",
        "pillLabel": "Allies inside: heal + temp HP",
        "pillTone": "bonus",
        "when": {
          "activeEffect": "Rejuvenating Barrier"
        },
        "text": "Barrier active (5/10/15 ft. radius; speed reduced to 10/5/0 ft. by size; bonus action to end). Friendly creatures entering or starting their turn inside regain HP (up to half max HP) and gain temporary HP equal to creator's Intelligence modifier."
      }
    ],
    "prerequisite": {
      "minLevel": 5
    },
    "prerequisiteText": "5th level"
  },
  {
    "id": "turret:sentry",
    "name": "Sentry",
    "nature": "turret",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "When your Alarm tech power triggers, turret immediately makes up to PB weapon attacks.",
    "text": "Overwatch suite links to your Alarm tech power: when triggered, the turret immediately makes up to its Proficiency Bonus in weapon attacks against triggering creature(s).",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Sentry Overwatch",
        "resolutionKind": "delegated",
        "delegateTo": "weaponAttack",
        "delegateWeaponScope": "any",
        "targetScope": "hostile",
        "cadence": "unlimited",
        "summary": "When linked Alarm triggers, immediately make up to {prof} weapon attacks against triggering creature(s)."
      }
    ]
  },
  {
    "id": "turret:size-medium",
    "name": "Size: Medium",
    "nature": "turret",
    "category": "Size",
    "source": "Expanded Content",
    "summary": "Size becomes Medium; +level+1 HP, 1d8 Hit Die, 1d10 vibro / 1d8 blaster, 20 ft. deployed speed.",
    "text": "Size becomes Medium; gains level + 1 hit points, Hit Die becomes d8, integrated vibroweapon becomes 1d10 and blaster becomes 1d8, and deployed walking speed becomes 20 feet.",
    "effects": [
      {
        "type": "sizeMod",
        "sizeOverride": "Medium"
      }
    ],
    "sizeStep": {
      "size": "Medium",
      "hitDieSize": 8,
      "walkSpeed": 20,
      "turretVibroDie": 10,
      "turretBlasterDie": 8
    }
  },
  {
    "id": "turret:size-large",
    "name": "Size: Large",
    "nature": "turret",
    "category": "Size",
    "source": "Expanded Content",
    "summary": "Size becomes Large; +level+1 HP, 1d10 Hit Die, 1d12 vibro / 1d10 blaster, 15 ft. deployed speed.",
    "text": "Size becomes Large; gains level + 1 hit points, Hit Die becomes d10, integrated vibroweapon becomes 1d12 and blaster becomes 1d10, and deployed walking speed becomes 15 feet.",
    "effects": [
      {
        "type": "sizeMod",
        "sizeOverride": "Large"
      }
    ],
    "prerequisite": {
      "requiresTrait": "turret:size-medium"
    },
    "prerequisiteText": "Size: Medium",
    "sizeStep": {
      "size": "Large",
      "hitDieSize": 10,
      "walkSpeed": 15,
      "turretVibroDie": 12,
      "turretBlasterDie": 10
    }
  },
  {
    "id": "turret:suppressing-fire",
    "name": "Suppressing Fire",
    "nature": "turret",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "13th level: reaction when a creature within 30 ft. moves 5+ ft. to shoot blaster and halve speed on hit.",
    "text": "When a creature within 30 feet of you moves at least 5 feet, use your reaction for the turret to make a blaster attack; on a hit, the target's speed is halved until the start of your next turn.",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "reaction",
        "reactionKind": "standard",
        "name": "Suppressing Fire",
        "resolutionKind": "delegated",
        "delegateTo": "weaponAttack",
        "delegateWeaponScope": "ranged",
        "targetScope": "hostile",
        "cadence": "unlimited",
        "durationSpec": {
          "anchor": "startOfSourceNextTurn"
        },
        "riders": [
          {
            "timing": "onHit",
            "durationSpec": {
              "anchor": "startOfSourceNextTurn"
            },
            "note": "Target's speed is halved until the start of your next turn."
          }
        ],
        "modifiesActions": [
          "Opportunity Attack"
        ],
        "summary": "When a creature within 30 ft. moves 5+ ft., fire blaster; on hit, halve its speed."
      }
    ],
    "prerequisite": {
      "minLevel": 13
    },
    "prerequisiteText": "13th level"
  },
  {
    "id": "turret:turret-coverage",
    "name": "Turret Coverage",
    "nature": "turret",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "Action to anchor (0 ft. speed, resistance to energy/kinetic, grants ¼/½/¾ cover within 5 ft.).",
    "text": "As an action, anchor or unanchor. While anchored, speed is 0, has resistance to energy and kinetic damage, and grants cover to creatures within 5 feet (¼ Small, ½ Medium, ¾ Large; turret absorbs attacks that miss only due to cover).",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Turret Coverage",
        "resolutionKind": "selfToggle",
        "targetScope": "self",
        "auraRadius": "5 ft.",
        "cadence": "unlimited",
        "durationSpec": {
          "anchor": "permanent"
        },
        "summary": "Toggle anchored mode (0 ft. speed, resist energy/kinetic, ¼–¾ cover within 5 ft.).",
        "toggleEffect": {
          "name": "Turret Coverage",
          "note": "Anchored: ¼–¾ cover within 5 ft. (absorbs misses)"
        }
      },
      {
        "type": "speed",
        "mode": "walk",
        "multiplier": 0,
        "when": {
          "activeEffect": "Turret Coverage"
        }
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "energy",
        "when": {
          "activeEffect": "Turret Coverage"
        }
      },
      {
        "type": "defense",
        "kind": "resistance",
        "damageType": "kinetic",
        "when": {
          "activeEffect": "Turret Coverage"
        }
      },
      {
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Turret Coverage (Anchored)",
        "pillLabel": "5 ft: ¼–¾ cover (absorbs misses)",
        "pillTone": "bonus",
        "text": "While anchored, grants cover to creatures within 5 feet (¼ Small, ½ Medium, ¾ Large); turret absorbs attacks that miss only due to cover.",
        "when": {
          "activeEffect": "Turret Coverage"
        }
      }
    ]
  }
]);

const SW5E_COMPANION_TRAITS_BY_ID = Object.freeze(
  Object.fromEntries(SW5E_COMPANION_TRAITS.map(tr => [tr.id, tr]))
);

const SW5E_COMPANION_BASE_FEATURES = Object.freeze({
  helpful: Object.freeze({
    name: "Helpful",
    cadence: "unlimited",
    text: "Follower (2nd level): Your companion can take the Help action as a bonus action, but it can only help you in this way.",
    effects: Object.freeze([
      Object.freeze({
        type: "actionUpgrade",
        targetAction: "Help",
        newZone: "bonus",
        featureName: "Helpful",
        standardActionId: "help",
        summary: "Take the Help action as a bonus action (can only help your bonded owner in this way)."
      }),
      Object.freeze({
        type: "actionGrant",
        zone: "bonus",
        name: "Helpful",
        cadence: "unlimited",
        summary: "Take the Help action as a bonus action (can only help your bonded owner in this way).",
        resolutionKind: "standardAction",
        targetScope: "allies",
        standardActionId: "help",
        durationSpec: Object.freeze({ anchor: "instant" }),
        modifiesActions: Object.freeze(["Help"])
      })
    ])
  })
});

function companionTraitsForKind(rawKind) {
  const k = typeof normalizeCompanionKind === "function"
    ? normalizeCompanionKind(rawKind)
    : String(rawKind || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (!k || k === "custom") return [];
  return SW5E_COMPANION_TRAITS.filter(tr => tr.nature === k);
}

function findCompanionTrait(idOrName, rawKind = "") {
  const q = String(idOrName || "").trim();
  if (!q) return null;
  if (SW5E_COMPANION_TRAITS_BY_ID[q]) return SW5E_COMPANION_TRAITS_BY_ID[q];
  const k = rawKind
    ? (typeof normalizeCompanionKind === "function" ? normalizeCompanionKind(rawKind) : String(rawKind).trim().toLowerCase().replace(/[\s-]+/g, "_"))
    : "";
  const ql = q.toLowerCase();
  if (k) {
    const exactKind = SW5E_COMPANION_TRAITS.find(tr => tr.nature === k && (tr.id.toLowerCase() === ql || tr.name.toLowerCase() === ql));
    if (exactKind) return exactKind;
  }
  return SW5E_COMPANION_TRAITS.find(tr => tr.id.toLowerCase() === ql || tr.name.toLowerCase() === ql) || null;
}
