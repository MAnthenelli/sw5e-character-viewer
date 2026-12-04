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
        "text": "Opportunity attacks made against your companion have disadvantage."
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
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Charger",
        "text": "Move at least half speed straight toward target before melee attack: +1d8 damage on a hit."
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
        "summary": "Take the Disengage action as a bonus action."
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Evasive (Disengage)",
        "cadence": "unlimited",
        "summary": "Take the Disengage action as a bonus action."
      }
    ]
  },
  {
    "id": "beast:force-adept",
    "name": "Force Adept",
    "nature": "beast",
    "category": "Casting",
    "source": "Expanded Content",
    "summary": "Learns one 2nd-level force power (cast 1/LR without force points; Wisdom or Charisma).",
    "text": "Learns one 2nd-level force power and can cast it at 2nd level once per long rest without expending force points (Wisdom or Charisma based on alignment).",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:force-adept",
        "name": "Force Adept (2nd-level)",
        "max": "1",
        "recharge": "long"
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Force Adept",
        "text": "Cast chosen 2nd-level force power 1/LR without force points (Wisdom or Charisma)."
      }
    ],
    "prerequisite": {
      "requiresTrait": "beast:force-sensitive"
    },
    "prerequisiteText": "Force-Sensitive"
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
    "summary": "Learns one at-will (delayed scaling) and one 1st-level force power (1/LR; Wisdom or Charisma).",
    "text": "Learns one at-will force power (scales at 11th and 17th level) and one 1st-level force power castable once per long rest without force points (Wisdom or Charisma by alignment).",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:force-sensitive",
        "name": "Force-Sensitive (1st-level)",
        "max": "1",
        "recharge": "long"
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Force-Sensitive",
        "text": "1 at-will force power (scales at 11th/17th) and 1st-level force power 1/LR (Wisdom or Charisma)."
      }
    ]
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
        "cadence": "unlimited",
        "summary": "After a melee weapon hit, attempt to grapple; target is also restrained while held."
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
        "pillLabel": "Lightly obscured if motionless"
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
          "finesse": true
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
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Pouncer Follow-Up",
        "cadence": "unlimited",
        "summary": "When a charging melee hit knocks the target prone (Strength save), make one bonus-action attack."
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
        "cadence": "unlimited",
        "summary": "After dropping a foe to 0 HP in melee, move up to half speed and make a melee attack."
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
          "ranged": true,
          "rangeNormal": 30,
          "rangeLong": 90,
          "damageType": "kinetic"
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
          "damageType": "kinetic"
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
      },
      {
        "type": "hpMod",
        "perLevel": 1,
        "flat": 1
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
      },
      {
        "type": "hpMod",
        "perLevel": 1,
        "flat": 1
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
      },
      {
        "type": "hpMod",
        "perLevel": 1,
        "flat": 1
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
      },
      {
        "type": "hpMod",
        "perLevel": 1,
        "flat": 1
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
        "summary": "Take the Dash action as a bonus action."
      },
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Swift (Dash)",
        "cadence": "unlimited",
        "summary": "Take the Dash action as a bonus action."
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
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Venomous Weapon",
        "text": "Natural weapon hits: Constitution save (DC 8 + PB + Constitution modifier) or poisoned until end of next turn."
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
    "text": "As a bonus action, analyze a visible target within 60 feet for 1 minute: use Intelligence for finesse/blaster attacks against hostile targets, or grant a friendly target +½ Intelligence modifier (min +1) on one roll (1/SR per ally).",
    "effects": [
      {
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Analysis Protocol",
        "cadence": "unlimited",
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
    "summary": "Dual arm cannons (2 charges/LR, +1 per repeat up to 4): cast Overload at 1 charge/level.",
    "text": "Installs dual arm cannons with 2 charges (regains all after a long rest). As an action, spend 1 charge per level to cast the Overload tech power using the companion's tech save DC. Repeatable up to 4 charges.",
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
        "resourceId": "comp:arm-cannons",
        "cadence": "oncePerLongRest",
        "summary": "Spend 1+ charges to cast Overload using companion tech save DC."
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
    "summary": "Once per long rest, dropping to 0 HP reduces HP to 1 instead.",
    "text": "Emergency reboot prevents shutdown: once per long rest, when reduced to 0 hit points, drops to 1 hit point instead.",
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
        "note": "Drop to 1 HP instead of 0 HP (1/LR)."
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
    "summary": "Class III: reaction (1/SR) to grant a visible ally advantage on one check, attack, or save.",
    "text": "As a reaction when a visible ally makes an ability check, attack roll, or saving throw, grant them advantage on the roll (1/SR).",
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
        "resourceId": "comp:charisma-chip",
        "cadence": "oncePerShortRest",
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
        "extend": true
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
        "perLevel": 2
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
        "cadence": "unlimited",
        "summary": "On Back-Up Protocol trigger, make 1 attack (advantage vs damage source)."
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
    "summary": "1 charge/LR (+1 per repeat up to 3): action to cast Energy Shield tech power.",
    "text": "Installs an energy shield with 1 charge (regains all after a long rest; repeatable up to 3 charges). As an action, spend 1 charge to cast the Energy Shield tech power.",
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
        "resourceId": "comp:energy-shield",
        "cadence": "oncePerLongRest",
        "summary": "Spend 1 charge to cast Energy Shield."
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
        "cadence": "unlimited",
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
    "summary": "At-will Jet of Flame (unscaled) + 1 charge/LR (+1 per repeat up to 3) for Flame Sweep.",
    "text": "As an action, cast Jet of Flame (no higher-level scaling) or spend 1+ charges (1/LR, repeatable up to 3) to cast Flame Sweep using companion tech save DC.",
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
        "resourceId": "comp:flamethrower",
        "cadence": "unlimited",
        "summary": "Cast Jet of Flame (at-will) or spend 1+ charges for Flame Sweep."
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
        "base": "walk"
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
      }
    ]
  },
  {
    "id": "droid:martial-protocol",
    "name": "Martial Protocol",
    "nature": "droid",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "Class IV (9th level): learns 2 Fighter maneuvers and gains 2d4 superiority dice (SR/LR).",
    "text": "Learns two maneuvers available to Fighters (DC 8 + Proficiency Bonus + Strength or Dexterity modifier) and gains 2d4 superiority dice recharging on a short or long rest.",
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
    "summary": "Class III (9th level): advantage on Performance; bonus action ally +Charisma mod (Charisma mod/LR).",
    "text": "Grants advantage on Charisma (Performance) checks and a bonus action (Charisma modifier uses per long rest) to grant an ally within 30 feet +Charisma modifier (min +1) to their next attack, check, or save.",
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
        "type": "actionGrant",
        "zone": "bonus",
        "name": "Performance Protocol",
        "cadence": "oncePerLongRest",
        "summary": "Motivate ally within 30 ft.: +Charisma modifier (min +1) to first roll before next turn."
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
        "type": "hpMod",
        "perLevel": 1,
        "flat": 1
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
        "cadence": "unlimited",
        "summary": "After melee hit with free hand, grapple target; free extra attack on success."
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
    "maxCount": 6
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
        "cadence": "unlimited",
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
        "armorHalved": true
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
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Sensor Augmentation",
        "pillLabel": "Resist trap damage",
        "text": "Resistance to damage dealt by traps."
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
        "type": "resourcePool",
        "id": "comp:shard-sense-force",
        "name": "Sense Force (Shard)",
        "max": "1",
        "recharge": "long"
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Shard Modification",
        "text": "Loses Force Insensitive; can cast Sense Force 1/day (Wisdom or Charisma)."
      }
    ]
  },
  {
    "id": "droid:stun-ray",
    "name": "Stun Ray",
    "nature": "droid",
    "category": "Offense",
    "source": "Expanded Content",
    "summary": "1 charge/LR (+1 per repeat up to 3): action to cast Hold Droid or Paralyze Humanoid.",
    "text": "Installs a stun ray with 1 charge (regains all after a long rest; repeatable up to 3 charges). As an action, spend 1 charge to cast Hold Droid or Paralyze Humanoid using companion tech save DC.",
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
        "resourceId": "comp:stun-ray",
        "cadence": "oncePerLongRest",
        "summary": "Spend 1 charge to cast Hold Droid or Paralyze Humanoid (tech save DC)."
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
    "summary": "Learns one at-will (delayed scaling) and one 1st-level tech power (1/LR; Intelligence).",
    "text": "Learns one at-will tech power (scales at 11th and 17th level) and one 1st-level tech power castable once per long rest without tech points (Intelligence).",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:techcasting-protocol",
        "name": "Techcasting Protocol (1st)",
        "max": "1",
        "recharge": "long"
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Techcasting Protocol",
        "text": "1 at-will tech power (scales 11th/17th) and 1st-level tech power 1/LR (Intelligence)."
      }
    ]
  },
  {
    "id": "droid:techcasting-protocol-mark-ii",
    "name": "Techcasting Protocol Mark II",
    "nature": "droid",
    "category": "Casting",
    "source": "Expanded Content",
    "summary": "Learns one 2nd-level tech power (cast 1/LR without tech points; Intelligence).",
    "text": "Learns one 2nd-level tech power castable at 2nd level once per long rest without tech points (Intelligence).",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:techcasting-mk2",
        "name": "Techcasting Mk II (2nd)",
        "max": "1",
        "recharge": "long"
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Techcasting Protocol Mark II",
        "text": "Cast chosen 2nd-level tech power 1/LR without tech points (Intelligence)."
      }
    ],
    "prerequisite": {
      "requiresTrait": "droid:techcasting-protocol"
    },
    "prerequisiteText": "Techcasting Protocol"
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
        "type": "contextualNote",
        "surface": "combat.action",
        "title": "Toughness Module",
        "text": "When taking Dodge, may spend 1 Hit Die to heal (die + Constitution modifier, min 1)."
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
        "summary": "Move up to walking speed closer to a visible or audible enemy."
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
      }
    ]
  },
  {
    "id": "humanoid:cannibalize",
    "name": "Cannibalize",
    "nature": "humanoid",
    "category": "Defense",
    "source": "Expanded Content",
    "summary": "1/SR: spend 1 minute devouring a beast or humanoid corpse to gain Constitution mod temp HP.",
    "text": "Once per short or long rest, spending 1 minute devouring a beast or humanoid corpse grants temporary hit points equal to its Constitution modifier.",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:cannibalize",
        "name": "Cannibalize",
        "max": "1",
        "recharge": "short"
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
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Defensive Ball",
        "pillLabel": "+½ PB AC on Dash",
        "text": "When Dashing without a shield, +½ Proficiency Bonus (rounded up) to AC until start of next turn."
      }
    ]
  },
  {
    "id": "humanoid:defiant",
    "name": "Defiant",
    "nature": "humanoid",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "1/SR (no action): add 1d4 to its own or a visible ally's check, attack, or save.",
    "text": "Once per short or long rest (no action required), roll 1d4 and add it to an ability check, attack roll, or saving throw made by the companion or a creature that can see and understand it.",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:defiant",
        "name": "Defiant (1d4)",
        "max": "1",
        "die": "d4",
        "recharge": "short"
      },
      {
        "type": "actionGrant",
        "zone": "special",
        "name": "Defiant",
        "resourceId": "comp:defiant",
        "cadence": "oncePerShortRest",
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
        "type": "contextualNote",
        "surface": "defenses",
        "title": "Dungeon Delver",
        "pillLabel": "Resist trap damage",
        "text": "Resistance to damage dealt by traps."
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
        "perLevel": 2
      }
    ]
  },
  {
    "id": "humanoid:enthralling-pheromones",
    "name": "Enthralling Pheromones",
    "nature": "humanoid",
    "category": "Utility",
    "source": "Expanded Content",
    "summary": "Reroll 1s on Persuasion; 1/SR treat d20 ≤ 9 on Charisma check as 10 (no effect on droids/constructs).",
    "text": "Rerolls natural 1s on Charisma (Persuasion) checks and once per short or long rest can treat a d20 roll of 9 or lower on a Charisma check as 10 (no effect on droids or constructs).",
    "effects": [
      {
        "type": "rerollRule",
        "scope": "skill",
        "trigger": "nat1",
        "condition": "Persuasion",
        "pillLabel": "Reroll 1s on Persuasion"
      },
      {
        "type": "resourcePool",
        "id": "comp:pheromones",
        "name": "Enthralling Pheromones (min 10)",
        "max": "1",
        "recharge": "short"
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
        "armorHalved": true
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
    "summary": "Learns one 2nd-level force power (cast 1/LR without force points; Wisdom or Charisma).",
    "text": "Learns one 2nd-level force power castable at 2nd level once per long rest without force points (Wisdom or Charisma by alignment).",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:force-adept",
        "name": "Force Adept (2nd-level)",
        "max": "1",
        "recharge": "long"
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Force Adept",
        "text": "Cast chosen 2nd-level force power 1/LR without force points (Wisdom or Charisma)."
      }
    ],
    "prerequisite": {
      "requiresTrait": "humanoid:force-sensitive"
    },
    "prerequisiteText": "Force-Sensitive"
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
    "summary": "Learns one at-will (delayed scaling) and one 1st-level force power (1/LR; Wisdom or Charisma).",
    "text": "Learns one at-will force power (scales at 11th and 17th level) and one 1st-level force power castable once per long rest without force points (Wisdom or Charisma by alignment).",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:force-sensitive",
        "name": "Force-Sensitive (1st-level)",
        "max": "1",
        "recharge": "long"
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Force-Sensitive",
        "text": "1 at-will force power (scales 11th/17th) and 1st-level force power 1/LR (Wisdom or Charisma)."
      }
    ]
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
    "summary": "5th level (1/SR): action to grant allies advantage on attacks vs enemies within 10 ft. until next turn.",
    "text": "Once per short or long rest, as an action distract nearby foes so allies have advantage on attack rolls against enemies within 10 feet that can see the companion until the end of its next turn.",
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
        "resourceId": "comp:grovel",
        "cadence": "oncePerShortRest",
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
    "summary": "1/SR: bonus action to turn invisible until start of next turn (ends on attack/damage/save).",
    "text": "Once per short or long rest, as a bonus action turn invisible until the start of its next turn or until it attacks, rolls damage, or forces a saving throw.",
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
        "cadence": "oncePerShortRest",
        "summary": "Turn invisible until start of next turn (or until attacking/forcing a save)."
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
      }
    ]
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
        "pillLabel": "Hide behind larger creatures"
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
        "type": "actionGrant",
        "zone": "special",
        "name": "Nimble Agility",
        "cadence": "unlimited",
        "summary": "Double speed until end of turn (recharges after moving 0 ft. on a turn).",
        "toggleEffect": {
          "name": "Nimble Agility",
          "note": "2× walking speed until end of turn."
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
    ]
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
        "cadence": "unlimited",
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
        "cadence": "unlimited",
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
    "summary": "5th level (1/LR): dropping to 0 HP (not killed outright) drops to 1 HP instead.",
    "text": "Once per long rest, when reduced to 0 hit points without being killed outright, drops to 1 hit point instead.",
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
        "note": "Drop to 1 HP instead of 0 HP (1/LR)."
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
        "jumpMultiplier": 2
      }
    ]
  },
  {
    "id": "humanoid:tech-adept",
    "name": "Tech Adept",
    "nature": "humanoid",
    "category": "Casting",
    "source": "Expanded Content",
    "summary": "Learns one 2nd-level tech power (cast 1/LR without tech points; Intelligence; wristpad).",
    "text": "Learns one 2nd-level tech power castable at 2nd level once per long rest without tech points (Intelligence; requires wristpad).",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:tech-adept",
        "name": "Tech Adept (2nd-level)",
        "max": "1",
        "recharge": "long"
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Tech Adept",
        "text": "Cast chosen 2nd-level tech power 1/LR without tech points (Intelligence)."
      }
    ],
    "prerequisite": {
      "requiresTrait": "humanoid:tech-dabbler"
    },
    "prerequisiteText": "Tech Dabbler"
  },
  {
    "id": "humanoid:tech-dabbler",
    "name": "Tech Dabbler",
    "nature": "humanoid",
    "category": "Casting",
    "source": "Expanded Content",
    "summary": "Learns one at-will (delayed scaling) and one 1st-level tech power (1/LR; Intelligence; wristpad).",
    "text": "Learns one at-will tech power (scales at 11th and 17th level) and one 1st-level tech power castable once per long rest without tech points (Intelligence; requires wristpad).",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:tech-dabbler",
        "name": "Tech Dabbler (1st-level)",
        "max": "1",
        "recharge": "long"
      },
      {
        "type": "contextualNote",
        "surface": "casting",
        "title": "Tech Dabbler",
        "text": "1 at-will tech power (scales 11th/17th) and 1st-level tech power 1/LR (Intelligence)."
      }
    ]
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
        "type": "contextualNote",
        "surface": "combat.action",
        "title": "Tough",
        "text": "When taking Dodge, may spend 1 Hit Die to heal (die + Constitution modifier, min 1)."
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
    "summary": "Long rest requires 3 hours of sleep instead of 6; interrupted rests resume instead of restarting.",
    "text": "Requires only 3 hours of sleep during a long rest (instead of 6), and interrupted long rests only need to be completed rather than restarted.",
    "effects": [
      {
        "type": "biologyRule",
        "kind": "restMod",
        "note": "3-hour sleep for long rest; interrupted long rests do not restart."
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
          "die": 4,
          "finesse": true,
          "damageType": "kinetic"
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
        "condition": "already fully proficient weapon category",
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
        "text": "Opportunity attacks made against your companion have disadvantage."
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
        "type": "actionGrant",
        "zone": "action",
        "name": "Camouflage Module",
        "cadence": "unlimited",
        "summary": "Toggle invisibility (2 hr bank, 1-min increments; ends on attack/hostile action).",
        "toggleEffect": {
          "name": "Camouflage Module",
          "note": "Invisible (gear included); ends on attack, cast, or hostile action."
        }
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
        "extend": true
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
        "condition": "while interfaced + Help",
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
        "text": "While interfaced, handler has advantage (or 1 reroll) on proficient artisan's implements checks."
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
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Interfaced Distraction Protocol",
        "text": "While interfaced, targets within 5 ft. of companion cannot make opportunity attacks against you."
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
        "type": "contextualNote",
        "surface": "casting",
        "title": "Interfaced Healing Protocol",
        "text": "While interfaced, roll healing dice twice (take either) for targets within 5 ft. of companion."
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
    ]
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
        "title": "Ranged Interface Protocol",
        "text": "+50 ft. interface range (+100 L5, +150 L9, +200 L13, +250 L17, +300 L20)."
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
          "ranged": true,
          "rangeNormal": 30,
          "rangeLong": 90,
          "damageType": "lightning",
          "name": "Ranged Shockshot"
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
        "trigger": "any",
        "condition": "Intelligence (slicer's kit) while interfaced",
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
    "summary": "Learns the Alarm tech power (cast 1/LR without tech points; Intelligence).",
    "text": "Learns the Alarm tech power and can cast it once per long rest without spending tech points (Intelligence).",
    "effects": [
      {
        "type": "resourcePool",
        "id": "comp:sentry-dish",
        "name": "Alarm (Sentry Dish)",
        "max": "1",
        "recharge": "long"
      },
      {
        "type": "actionGrant",
        "zone": "action",
        "name": "Sentry Dish (Alarm)",
        "resourceId": "comp:sentry-dish",
        "cadence": "oncePerLongRest",
        "summary": "Cast Alarm tech power without tech points (1/LR)."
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
      },
      {
        "type": "hpMod",
        "perLevel": 1,
        "flat": 1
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
        "type": "contextualNote",
        "surface": "casting",
        "title": "Techcasting Range Protocol",
        "text": "Cast ranged tech powers through interfaced companion near target (5→120 ft. by level)."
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
    "summary": "5th level (1/SR): action 1-min barrier (5/10/15 ft. radius); tech powers fired out gain +½ Intelligence mod damage.",
    "text": "Once per short or long rest, as an action reduce turret speed (10/5/0 ft. by size) to project a 5/10/15-foot radius barrier for 1 minute (bonus action to end). Tech powers cast from inside against targets outside gain +½ creator Intelligence modifier (rounded up) to damage.",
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
        "resourceId": "comp:augmenting-barrier",
        "cadence": "oncePerShortRest",
        "summary": "1-min barrier (5/10/15 ft.): tech powers fired out deal +½ Intelligence mod (rounded up) damage.",
        "toggleEffect": {
          "name": "Augmenting Barrier",
          "note": "Reduced speed; outgoing tech powers deal +½ Intelligence mod (rounded up) damage."
        }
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
        "type": "contextualNote",
        "surface": "attacks",
        "title": "Autoreload",
        "text": "2 preloaded cells (or 40 slugs); reload once per turn (no action)."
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
    "summary": "5th level (1/SR): action 1-min lightly obscured barrier (5/10/15 ft.); −10 Perception from outside.",
    "text": "Once per short or long rest, as an action reduce turret speed (10/5/0 ft. by size) to project a 5/10/15-foot lightly obscured barrier for 1 minute (bonus action to end). Outside Wisdom (Perception) checks to detect anything inside take a −10 penalty.",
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
        "resourceId": "comp:cloaking-barrier",
        "cadence": "oncePerShortRest",
        "summary": "1-min lightly obscured barrier (5/10/15 ft.); −10 Perception from outside.",
        "toggleEffect": {
          "name": "Cloaking Barrier",
          "note": "Reduced speed; lightly obscured interior with −10 external Perception."
        }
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
        "type": "contextualNote",
        "surface": "combat.special",
        "title": "Deployment Accelerator",
        "text": "Deploy or undeploy instantly (1/turn)."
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
        "ignoreDifficultTerrain": true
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
        "text": "Integrated grenade launcher (+1 reload per repeat pick)."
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
        "text": "Integrated vapor projector (+1 reload per repeat pick)."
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
        "text": "Integrated rocket launcher (+1 reload per repeat pick)."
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
    "summary": "5th level (1/SR): action 1-min barrier (5/10/15 ft.); incoming ranged weapon attacks have disadvantage.",
    "text": "Once per short or long rest, as an action reduce turret speed (10/5/0 ft. by size) to project a 5/10/15-foot barrier for 1 minute (bonus action to end). Ranged weapon attacks passing from outside through the barrier have disadvantage.",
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
        "resourceId": "comp:phalanx-barrier",
        "cadence": "oncePerShortRest",
        "summary": "1-min barrier (5/10/15 ft.): incoming ranged weapon attacks have disadvantage.",
        "toggleEffect": {
          "name": "Phalanx Barrier",
          "note": "Reduced speed; incoming ranged weapon attacks have disadvantage."
        }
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
        "text": "+2 (Small) / +3 (Medium) / +5 (Large) on Strength checks to break down physical doors."
      }
    ]
  },
  {
    "id": "turret:rejuvenating-barrier",
    "name": "Rejuvenating Barrier",
    "nature": "turret",
    "category": "Barrier",
    "source": "Expanded Content",
    "summary": "5th level (1/SR): action 1-min barrier (5/10/15 ft.); allies heal + gain temp HP equal to Intelligence mod (up to half max HP).",
    "text": "Once per short or long rest, as an action reduce turret speed (10/5/0 ft. by size) to project a 5/10/15-foot barrier for 1 minute (bonus action to end). Friendly creatures entering or starting their turn inside regain HP (up to half max HP) and gain temp HP equal to your Intelligence modifier.",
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
        "resourceId": "comp:rejuvenating-barrier",
        "cadence": "oncePerShortRest",
        "summary": "1-min barrier (5/10/15 ft.): allies heal (to ½ max) and gain temp HP = Intelligence mod.",
        "toggleEffect": {
          "name": "Rejuvenating Barrier",
          "note": "Reduced speed; allies inside heal (to ½ max) & gain temp HP = Intelligence mod."
        }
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
        "type": "contextualNote",
        "surface": "combat.reaction",
        "title": "Sentry",
        "text": "When linked Alarm triggers, turret makes up to Proficiency Bonus weapon attacks."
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
      },
      {
        "type": "hpMod",
        "perLevel": 1,
        "flat": 1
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
      },
      {
        "type": "hpMod",
        "perLevel": 1,
        "flat": 1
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
        "cadence": "unlimited",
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
        "cadence": "unlimited",
        "summary": "Toggle anchored mode (0 ft. speed, resist energy/kinetic, ¼–¾ cover within 5 ft.).",
        "toggleEffect": {
          "name": "Turret Coverage",
          "note": "Anchored: 0 ft. speed, resist energy & kinetic, grants cover within 5 ft."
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
      }
    ]
  }
]);

const SW5E_COMPANION_TRAITS_BY_ID = Object.freeze(
  Object.fromEntries(SW5E_COMPANION_TRAITS.map(tr => [tr.id, tr]))
);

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
