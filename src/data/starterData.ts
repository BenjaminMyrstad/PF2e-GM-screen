import type {
  Combatant,
  Creature,
  Encounter,
  Equipment,
  Feat,
  Hazard,
  PinnedItem,
  RuleEntry,
  Spell,
  TableEntry,
} from '../types/pf2e';

export const INITIAL_CREATURES: Creature[] = [
  {
    id: 'goblin-warrior',
    name: 'Goblin Warrior',
    level: -1,
    size: 'sm',
    traits: ['goblin', 'humanoid'],
    rarity: 'common',
    source: 'Monster Core',
    perception: { mod: 2, senses: ['darkvision'] },
    languages: ['Goblin'],
    skills: { acrobatics: 5, athletics: 2, nature: 1, stealth: 5 },
    attributes: { str: 0, dex: 3, con: 1, int: 0, wis: -1, cha: 1 },
    defenses: {
      ac: 16,
      hp: 6,
      fort: 5,
      ref: 7,
      will: 3,
      immunities: [],
      resistances: [],
      weaknesses: [],
    },
    speeds: { land: 25, other: [] },
    strikes: [
      {
        name: 'Dogslicer',
        type: 'melee',
        bonus: 8,
        traits: ['agile', 'backstabber', 'finesse'],
        damage: '1d6 slashing',
      },
      {
        name: 'Shortbow',
        type: 'ranged',
        bonus: 8,
        traits: ['deadly d10', 'range increment 60 feet', 'reload 0'],
        damage: '1d6 piercing',
      },
    ],
    abilities: [
      {
        name: 'Goblin Scuttle',
        actionType: 'reaction',
        traits: [],
        description:
          'Trigger: A goblin ally ends a move action adjacent to the warrior. Effect: The goblin warrior [[Step|Steps]].',
      },
    ],
  },
  {
    id: 'goblin-pyro',
    name: 'Goblin Pyro',
    level: 1,
    size: 'sm',
    traits: ['goblin', 'humanoid'],
    rarity: 'common',
    source: 'Monster Core',
    perception: { mod: 4, senses: ['darkvision'] },
    languages: ['Goblin'],
    skills: { acrobatics: 6, arcana: 5, stealth: 6 },
    attributes: { str: -1, dex: 3, con: 1, int: 0, wis: -1, cha: 4 },
    defenses: {
      ac: 16,
      hp: 15,
      fort: 6,
      ref: 8,
      will: 4,
      immunities: [],
      resistances: [{ type: 'fire', value: 3 }],
      weaknesses: [],
    },
    speeds: { land: 25, other: [] },
    strikes: [
      {
        name: 'Torch',
        type: 'melee',
        bonus: 5,
        traits: [],
        damage: '1d4-1 bludgeoning plus 1 fire',
      },
    ],
    abilities: [
      {
        name: 'Goblin Scuttle',
        actionType: 'reaction',
        traits: [],
        description:
          'Trigger: A goblin ally ends a move action adjacent to the pyro. Effect: The goblin pyro [[Step|Steps]].',
      },
    ],
    spellcasting: [
      {
        name: 'Arcane Spontaneous Spells',
        tradition: 'arcane',
        dc: 17,
        attack: 9,
        spells: [
          { label: '1st (3 slots)', list: ['Breathe Fire', 'Fear'] },
          { label: 'Cantrips (1st)', list: ['Ignition', 'Shield'] },
        ],
      },
    ],
  },
  {
    id: 'orc-brute',
    name: 'Orc Brute',
    level: 0,
    size: 'med',
    traits: ['humanoid', 'orc'],
    rarity: 'common',
    source: 'Monster Core',
    perception: { mod: 5, senses: ['darkvision'] },
    languages: ['Common', 'Orcish'],
    skills: { athletics: 5, intimidation: 4 },
    attributes: { str: 3, dex: 2, con: 3, int: -1, wis: 1, cha: 0 },
    defenses: {
      ac: 15,
      hp: 15,
      fort: 7,
      ref: 4,
      will: 3,
      immunities: [],
      resistances: [],
      weaknesses: [],
    },
    speeds: { land: 25, other: [] },
    strikes: [
      {
        name: 'Orc Knuckle Dagger',
        type: 'melee',
        bonus: 7,
        traits: ['agile', 'disarm'],
        damage: '1d6+3 piercing',
      },
      {
        name: 'Javelin',
        type: 'ranged',
        bonus: 6,
        traits: ['thrown 30 feet'],
        damage: '1d6+3 piercing',
      },
    ],
    abilities: [
      {
        name: 'Ferocity',
        actionType: 'reaction',
        traits: [],
        description:
          'Trigger: The orc brute would be reduced to 0 HP. Effect: The orc avoids being knocked out and remains at 1 HP, but its [[Wounded]] value increases by 1. If it is already Wounded 3, it cannot use this reaction.',
      },
      {
        name: 'Intimidating Glare',
        actionType: 'action',
        actions: 1,
        traits: ['auditory', 'concentrate', 'emotion', 'mental'],
        description:
          'The orc attempts to [[Demoralize]] a foe within 30 feet (as the [[Intimidating Glare]] feat). On a success, the target becomes [[Frightened 1]] (or [[Frightened 2]] on a critical success).',
      },
    ],
  },
  {
    id: 'skeleton-guard',
    name: 'Skeleton Guard',
    level: -1,
    size: 'med',
    traits: ['mindless', 'skeleton', 'undead', 'unholy'],
    rarity: 'common',
    source: 'Monster Core',
    perception: { mod: 2, senses: ['darkvision'] },
    languages: [],
    skills: { acrobatics: 6, athletics: 4 },
    attributes: { str: 2, dex: 4, con: 0, int: -5, wis: 0, cha: 0 },
    defenses: {
      ac: 16,
      hp: 4,
      hpDetails: 'void healing',
      fort: 2,
      ref: 8,
      will: 2,
      immunities: ['bleed', 'death effects', 'disease', 'mental', 'paralyzed', 'poison', 'unconscious'],
      resistances: [
        { type: 'cold', value: 5 },
        { type: 'electricity', value: 5 },
        { type: 'fire', value: 5 },
        { type: 'piercing', value: 5 },
        { type: 'slashing', value: 5 },
      ],
      weaknesses: [],
    },
    speeds: { land: 25, other: [] },
    strikes: [
      {
        name: 'Scimitar',
        type: 'melee',
        bonus: 6,
        traits: ['forceful', 'sweep'],
        damage: '1d6+2 slashing',
      },
      {
        name: 'Claw',
        type: 'melee',
        bonus: 6,
        traits: ['agile', 'finesse'],
        damage: '1d4+2 slashing',
      },
      {
        name: 'Shortbow',
        type: 'ranged',
        bonus: 6,
        traits: ['deadly d10', 'range increment 60 feet', 'reload 0'],
        damage: '1d6 piercing',
      },
    ],
    abilities: [
      {
        name: 'Collapse',
        actionType: 'reaction',
        traits: [],
        description:
          'Trigger: The skeleton is critically hit. Effect: The skeleton collapses into a pile of bones, reducing the damage by 4, and falls [[Prone]]. It must spend an action to reform before standing.',
      },
    ],
  },
  {
    id: 'ogre-warrior',
    name: 'Ogre Warrior',
    level: 3,
    size: 'lg',
    traits: ['giant', 'humanoid'],
    rarity: 'common',
    source: 'Monster Core',
    perception: { mod: 5, senses: ['darkvision'] },
    languages: ['Jotun'],
    skills: { athletics: 11, intimidation: 8 },
    attributes: { str: 5, dex: -1, con: 4, int: -2, wis: 0, cha: -2 },
    defenses: {
      ac: 17,
      hp: 50,
      fort: 11,
      ref: 6,
      will: 5,
      immunities: [],
      resistances: [],
      weaknesses: [],
    },
    speeds: { land: 25, other: [] },
    strikes: [
      {
        name: 'Ogre Hook',
        type: 'melee',
        bonus: 12,
        traits: ['deadly d10', 'reach 10 feet', 'trip'],
        damage: '1d10+7 piercing',
      },
      {
        name: 'Javelin',
        type: 'ranged',
        bonus: 6,
        traits: ['thrown 30 feet'],
        damage: '1d6+7 piercing',
      },
    ],
    abilities: [
      {
        name: 'Brutal Shove',
        actionType: 'action',
        actions: 2,
        traits: ['attack'],
        description:
          'The ogre makes an ogre hook Strike. On a hit, the target is pushed 5 feet (10 feet on a critical hit) and must succeed at a DC 20 Reflex save or fall [[Prone]].',
      },
    ],
  },
];

export const INITIAL_SPELLS: Spell[] = [
  {
    id: 'spell-fireball',
    name: 'Fireball',
    category: 'spell',
    rank: 3,
    traditions: ['arcane', 'primal'],
    cast: 2,
    traits: ['concentrate', 'fire', 'manipulate'],
    range: '500 feet',
    area: '20-foot burst',
    defense: 'basic Reflex',
    summary: 'A roaring blast of fire deals 6d6 fire damage in a 20-foot burst (basic Reflex).',
    description:
      'A roaring blast of fire detonates at a spot you designate, dealing 6d6 fire damage to each creature in the area, with a basic Reflex save.',
    heightened: [{ interval: '+1', text: 'The damage increases by 2d6.' }],
    source: 'Player Core',
  },
  {
    id: 'spell-heal',
    name: 'Heal',
    category: 'spell',
    rank: 1,
    traditions: ['divine', 'primal'],
    cast: '1 to 3 actions',
    traits: ['healing', 'manipulate', 'vitality'],
    range: 'varies',
    targets: '1 willing living creature or 1 undead creature',
    summary: 'Channel vitality energy to restore 1d8 HP (touch), 1d8+8 HP (30 ft), or 1d8 HP in a 30-ft emanation.',
    description:
      'You channel vitality energy to heal the living or damage the undead. If the target is a willing living creature, you restore 1d8 Hit Points. If the target is undead, you deal that amount of vitality damage to it, and it gets a basic Fortitude save.\n\n1 Action: Range touch.\n2 Actions: Range 30 feet; restores an additional 8 Hit Points to a living target.\n3 Actions: Targets all living and undead creatures in a 30-foot emanation.',
    heightened: [
      {
        interval: '+1',
        text: 'The amount of healing or damage increases by 1d8, and the extra healing for the 2-action version increases by 8.',
      },
    ],
    source: 'Player Core',
  },
  {
    id: 'spell-fear',
    name: 'Fear',
    category: 'spell',
    rank: 1,
    traditions: ['arcane', 'divine', 'occult', 'primal'],
    cast: 2,
    traits: ['concentrate', 'emotion', 'fear', 'manipulate', 'mental'],
    range: '30 feet',
    targets: '1 creature',
    defense: 'Will',
    duration: 'varies',
    summary: 'Plant fear in a creature within 30 feet, inflicting Frightened 1–3 on a failed Will save.',
    description:
      'You plant fear in the target; it must attempt a Will save.\n\nCritical Success: The target is unaffected.\nSuccess: The target is [[Frightened 1]].\nFailure: The target is [[Frightened 2]].\nCritical Failure: The target is [[Frightened 3]] and fleeing for 1 round.',
    heightened: [{ interval: '3rd', text: 'You can target up to five creatures.' }],
    source: 'Player Core',
  },
  {
    id: 'spell-breathe-fire',
    name: 'Breathe Fire',
    category: 'spell',
    rank: 1,
    traditions: ['arcane', 'primal'],
    cast: 2,
    traits: ['concentrate', 'fire', 'manipulate'],
    area: '15-foot cone',
    defense: 'basic Reflex',
    summary: 'A gout of flame sprays in a 15-foot cone, dealing 2d6 fire damage (basic Reflex).',
    description:
      'A gout of flame sprays out from your mouth. You deal 2d6 fire damage to creatures in the area, with a basic Reflex save.',
    heightened: [{ interval: '+1', text: 'The damage increases by 2d6.' }],
    source: 'Player Core',
  },
  {
    id: 'spell-ignition',
    name: 'Ignition',
    category: 'spell',
    rank: 0,
    traditions: ['arcane', 'primal'],
    cast: 2,
    traits: ['attack', 'cantrip', 'concentrate', 'fire', 'manipulate'],
    range: '30 feet',
    targets: '1 creature',
    defense: 'AC',
    summary: 'Fire cantrip dealing 2d4 fire damage at 30 ft (or 2d6 in melee) on a spell attack roll.',
    description:
      'You snap your fingers and point at a target, which begins to smolder. Make a spell attack roll against the target’s AC, dealing 2d4 fire damage on a hit. If the target is within your melee reach, you can choose to make a melee spell attack with the flame instead of a ranged spell attack, which increases all the spell’s damage dice to d6s.\n\nCritical Success: The target takes double damage and 1d4 persistent fire damage.',
    heightened: [
      {
        interval: '+1',
        text: 'The initial damage increases by 1d4 and the persistent fire damage on a critical hit increases by 1d4.',
      },
    ],
    source: 'Player Core',
  },
  {
    id: 'spell-shield',
    name: 'Shield',
    category: 'spell',
    rank: 0,
    traditions: ['arcane', 'divine', 'occult'],
    cast: 1,
    traits: ['cantrip', 'concentrate', 'force'],
    duration: 'until the start of your next turn',
    summary: 'Gain a +1 circumstance bonus to AC and the ability to use the Shield Block reaction (Hardness 5).',
    description:
      'You raise a magical shield of force. This counts as using the Raise a Shield action, giving you a +1 circumstance bonus to AC until the start of your next turn, but it doesn’t require a hand to use.\n\nWhile the spell is in effect, you can use the Shield Block reaction with your magic shield (Hardness 5). After you use Shield Block, the spell ends and you can’t cast it again for 10 minutes.',
    heightened: [
      { interval: '3rd', text: 'The shield has Hardness 10.' },
      { interval: '5th', text: 'The shield has Hardness 15.' },
      { interval: '7th', text: 'The shield has Hardness 20.' },
    ],
    source: 'Player Core',
  },
];

export const INITIAL_FEATS: Feat[] = [
  {
    id: 'feat-reactive-strike',
    name: 'Reactive Strike',
    category: 'feat',
    level: 1,
    featType: 'class',
    actions: 'reaction',
    traits: ['fighter'],
    trigger:
      'A creature within your reach uses a manipulate action or a move action, makes a ranged attack, or leaves a square during a move action it’s using.',
    summary: 'Make a melee Strike against a triggering creature; a critical hit disrupts manipulate actions.',
    description:
      'You lash out at a foe that leaves an opening. Make a melee Strike against the triggering creature. If your attack is a critical hit and the trigger was a manipulate action, you disrupt that action. This Strike doesn’t count toward your multiple attack penalty, and your multiple attack penalty doesn’t apply to this Strike.',
    source: 'Player Core',
  },
  {
    id: 'feat-intimidating-glare',
    name: 'Intimidating Glare',
    category: 'feat',
    level: 1,
    featType: 'skill',
    actions: 'passive',
    traits: ['general', 'skill'],
    prerequisites: 'Trained in Intimidation',
    summary: 'Demoralize with a glare (visual instead of auditory), ignoring shared language penalties.',
    description:
      'You can [[Demoralize]] with a mere glare. When you do, Demoralize loses the auditory trait and gains the visual trait, and you don’t take a penalty if the creature doesn’t understand your language.',
    source: 'Player Core',
  },
  {
    id: 'feat-battle-medicine',
    name: 'Battle Medicine',
    category: 'feat',
    level: 1,
    featType: 'skill',
    actions: 1,
    traits: ['general', 'healing', 'manipulate', 'skill'],
    prerequisites: 'Trained in Medicine',
    requirements: 'You are holding or wearing a healer’s toolkit.',
    summary: 'Attempt a Medicine check (DC 15+) in combat to restore 2d8 HP; target is immune for 1 day.',
    description:
      'You can patch up wounds, even in combat. Attempt a Medicine check with the same DC as for Treat Wounds and restore the corresponding amount of HP; this doesn’t remove the [[Wounded]] condition. As with Treat Wounds, you can attempt checks against higher DCs if you have the minimum proficiency rank. The target is then temporarily immune to your Battle Medicine for 1 day.',
    source: 'Player Core',
  },
  {
    id: 'feat-sudden-charge',
    name: 'Sudden Charge',
    category: 'feat',
    level: 1,
    featType: 'class',
    actions: 2,
    traits: ['barbarian', 'fighter', 'flourish'],
    summary: 'Stride twice, then make a melee Strike if within reach.',
    description:
      'With a quick sprint, you dash up to your foe and swing. Stride twice. If you end your movement within melee reach of at least one enemy, you can make a melee Strike against that enemy. You can use Sudden Charge while Burrowing, Climbing, Flying, or Swimming instead of Striding if you have the corresponding movement type.',
    source: 'Player Core',
  },
  {
    id: 'feat-toughness',
    name: 'Toughness',
    category: 'feat',
    level: 1,
    featType: 'general',
    actions: 'passive',
    traits: ['general'],
    summary: 'Gain +1 max HP per level and reduce recovery check DC while Dying to 9 + Dying value.',
    description:
      'Your body can withstand more punishment than most before succumbing. Increase your maximum Hit Points by your level. The DC of recovery checks while [[Dying]] is equal to 9 + your dying condition value instead of 10 + your dying condition value.',
    source: 'Player Core',
  },
  {
    id: 'feat-fleet',
    name: 'Fleet',
    category: 'feat',
    level: 1,
    featType: 'general',
    actions: 'passive',
    traits: ['general'],
    summary: 'Your Speed increases by 5 feet.',
    description: 'You move more swiftly on foot. Your Speed increases by 5 feet.',
    source: 'Player Core',
  },
];

export const INITIAL_EQUIPMENT: Equipment[] = [
  {
    id: 'item-healing-potion-minor',
    name: 'Healing Potion (Minor)',
    category: 'equipment',
    itemType: 'consumable',
    level: 1,
    price: '4 gp',
    bulk: 'L',
    usage: 'held in 1 hand',
    activate: { actions: 1, traits: ['manipulate'] },
    traits: ['consumable', 'healing', 'magical', 'potion', 'vitality'],
    rarity: 'common',
    summary: 'Drink to regain 1d8 Hit Points.',
    description:
      'A healing potion is a vial of a ruby-red liquid that imparts a tingling sensation as the warmth of life courses through you. When you drink a healing potion, you regain 1d8 Hit Points.',
    source: 'GM Core',
  },
  {
    id: 'item-elixer-of-life-minor',
    name: 'Elixir of Life (Minor)',
    category: 'equipment',
    itemType: 'consumable',
    level: 1,
    price: '3 gp',
    bulk: 'L',
    usage: 'held in 1 hand',
    activate: { actions: 1, traits: ['manipulate'] },
    traits: ['alchemical', 'consumable', 'elixir', 'healing'],
    rarity: 'common',
    summary: 'Drink to regain 1d6 HP and gain +1 item bonus to saves vs. diseases and poisons for 10 minutes.',
    description:
      'Elixirs of life accelerate a living creature’s natural healing processes and immune system. Upon drinking this elixir, you regain 1d6 Hit Points and gain a +1 item bonus to saving throws against diseases and poisons for 10 minutes.',
    source: 'GM Core',
  },
  {
    id: 'item-alchemists-fire-lesser',
    name: "Alchemist's Fire (Lesser)",
    category: 'equipment',
    itemType: 'consumable',
    level: 1,
    price: '3 gp',
    bulk: 'L',
    usage: 'held in 1 hand',
    traits: ['alchemical', 'bomb', 'consumable', 'fire', 'splash'],
    rarity: 'common',
    summary: 'Thrown bomb (20 ft) dealing 1d8 fire damage, 1 persistent fire damage, and 1 fire splash.',
    description:
      "Alchemist's fire is a combination of volatile liquids that ignite when exposed to the air. You deal 1d8 fire damage, 1 persistent fire damage, and 1 fire splash damage.",
    source: 'Player Core 2',
  },
  {
    id: 'item-scroll-of-heal-1',
    name: 'Scroll of Heal (1st)',
    category: 'equipment',
    itemType: 'consumable',
    level: 1,
    price: '4 gp',
    bulk: 'L',
    usage: 'held in 1 hand',
    activate: { actions: 'Cast a Spell', traits: [] },
    traits: ['consumable', 'magical', 'scroll'],
    rarity: 'common',
    summary: 'A single-use scroll containing the 1st-rank [[Heal]] spell.',
    description:
      'Casting a spell from a scroll requires holding the scroll in one hand and using the Cast a Spell activity. This scroll contains the 1st-rank [[Heal]] spell.',
    source: 'GM Core',
  },
  {
    id: 'item-steel-shield',
    name: 'Steel Shield',
    category: 'equipment',
    itemType: 'shield',
    level: 0,
    price: '2 gp',
    bulk: '1',
    usage: 'held in 1 hand',
    traits: [],
    rarity: 'common',
    stats: { acBonus: 2, hardness: 5, hp: 20, bt: 10 },
    summary: 'Grants +2 circumstance bonus to AC when raised (Hardness 5, HP 20, BT 10).',
    description:
      'Like wooden shields, steel shields come in a variety of shapes and sizes. Though more expensive than wooden shields, they are much more durable.',
    source: 'Player Core',
  },
  {
    id: 'item-healers-toolkit',
    name: "Healer's Toolkit",
    category: 'equipment',
    itemType: 'gear',
    level: 0,
    price: '5 gp',
    bulk: '1',
    usage: 'worn',
    traits: [],
    rarity: 'common',
    summary: 'Required for [[Battle Medicine]], Treat Wounds, Administer First Aid, and Treat Disease.',
    description:
      "This kit of bandages, herbs, and suturing tools is necessary for Medicine checks to Administer First Aid, Treat Disease, Treat Poison, Treat Wounds, or use [[Battle Medicine]]. If you wear your healer's toolkit, you can draw and replace it as part of the action that uses it.",
    source: 'Player Core',
  },
  {
    id: 'item-backpack',
    name: 'Backpack',
    category: 'equipment',
    itemType: 'gear',
    level: 0,
    price: '1 sp',
    bulk: '—',
    usage: 'worn',
    traits: [],
    rarity: 'common',
    summary: 'Holds up to 4 Bulk of items; the first 2 Bulk stored inside do not count against your Bulk limits.',
    description:
      'A backpack holds up to 4 Bulk of items. If you’re carrying or stowing the pack rather than wearing it on your back, its Bulk is light instead of negligible. The first 2 Bulk of items stowed in your backpack don’t count against your Bulk limits.',
    source: 'Player Core',
  },
  {
    id: 'item-dogslicer',
    name: 'Dogslicer',
    category: 'equipment',
    itemType: 'weapon',
    level: 0,
    price: '1 sp',
    bulk: 'L',
    usage: 'held in 1 hand',
    traits: ['agile', 'backstabber', 'finesse', 'goblin', 'uncommon'],
    rarity: 'uncommon',
    stats: { damage: '1d6 S', category: 'Martial Melee' },
    summary: 'Martial melee weapon (1d6 S; agile, backstabber, finesse, goblin).',
    description:
      'This short, curved, and often crude blade is a favorite weapon of goblins. Most dogslicers have holes drilled into them to reduce the weight of the blade.',
    source: 'Player Core',
  },
];

export const INITIAL_RULES: RuleEntry[] = [
  {
    id: 'condition-off-guard',
    name: 'Off-Guard',
    category: 'condition',
    traits: [],
    summary: 'You take a -2 circumstance penalty to AC.',
    description:
      'You are distracted or otherwise unable to focus your full attention on defense. You take a -2 circumstance penalty to AC. Some effects give you the Off-Guard condition only to certain creatures or against certain attacks (such as flanking or being [[Prone]]).',
    source: 'Player Core',
  },
  {
    id: 'condition-frightened',
    name: 'Frightened',
    category: 'condition',
    traits: [],
    summary:
      'Take a status penalty equal to the value to all checks and DCs. Decreases by 1 at the end of your turn.',
    description:
      'You are gripped by fear and struggle to control your nerves. The Frightened condition always includes a value. You take a status penalty equal to this value to all your checks and DCs. Unless specified otherwise, at the end of each of your turns, the value of your Frightened condition decreases by 1.',
    source: 'Player Core',
  },
  {
    id: 'condition-prone',
    name: 'Prone',
    category: 'condition',
    traits: [],
    summary:
      'You are [[Off-Guard]] and take a -2 circumstance penalty to attack rolls. The only move actions you can use are Crawl and Stand.',
    description:
      'You are lying on the ground. You are [[Off-Guard]] and take a -2 circumstance penalty to attack rolls. The only move actions you can use while Prone are Crawl and Stand. Standing up ends the Prone condition. You can Take Cover while Prone to hunker down and gain greater cover against ranged attacks.',
    source: 'Player Core',
  },
  {
    id: 'condition-wounded',
    name: 'Wounded',
    category: 'condition',
    traits: [],
    summary:
      'If you gain the [[Dying]] condition while Wounded, increase your [[Dying]] condition value by your Wounded value.',
    description:
      'You have been seriously injured. If you lose the [[Dying]] condition and do not already have the Wounded condition, you become Wounded 1. If you already have the Wounded condition when you lose the [[Dying]] condition, your Wounded condition value increases by 1.\n\nIf you gain the [[Dying]] condition while Wounded, increase your [[Dying]] condition value by your Wounded value.\n\nThe Wounded condition ends if someone successfully restores Hit Points to you using Treat Wounds, or if you are restored to full Hit Points and rest for 10 minutes.',
    source: 'Player Core',
  },
  {
    id: 'condition-dying',
    name: 'Dying',
    category: 'condition',
    traits: [],
    summary:
      'You are Unconscious and must attempt a recovery check at the start of your turn. At Dying 4, you die.',
    description:
      'You are bleeding out or otherwise at death’s door. While you have this condition, you are Unconscious. Dying always includes a value, and if it ever reaches Dying 4, you die. If you’re Dying, you must attempt a recovery check at the start of your turn to determine whether you get better or worse. Your Dying condition increases by 1 if you take damage while Dying, or by 2 if you take damage from an enemy’s critical hit or a critical failure on your save.\n\nYou lose the Dying condition automatically and wake up if you ever have 1 Hit Point or more. Any time you lose the Dying condition, you gain the [[Wounded|Wounded 1]] condition, or increase your [[Wounded]] condition value by 1 if you already have that condition.',
    source: 'Player Core',
  },
  {
    id: 'condition-clumsy',
    name: 'Clumsy',
    category: 'condition',
    traits: [],
    summary:
      'Take a status penalty equal to the value to Dexterity-based checks and DCs (including AC and Reflex saves).',
    description:
      'Your movements become clumsy and inexact. Clumsy always includes a value. You take a status penalty equal to the condition value to Dexterity-based checks and DCs, including AC, Reflex saves, ranged attack rolls, and skill checks using Acrobatics, Stealth, and Thievery.',
    source: 'Player Core',
  },
  {
    id: 'condition-enfeebled',
    name: 'Enfeebled',
    category: 'condition',
    traits: [],
    summary:
      'Take a status penalty equal to the value to Strength-based rolls and DCs (including melee attack and damage rolls).',
    description:
      'You are physically weakened. Enfeebled always includes a value. When you are Enfeebled, you take a status penalty equal to the condition value to Strength-based rolls and DCs, including Strength-based melee attack rolls, Strength-based damage rolls, and Athletics checks.',
    source: 'Player Core',
  },
  {
    id: 'condition-sickened',
    name: 'Sickened',
    category: 'condition',
    traits: [],
    summary:
      'Take a status penalty equal to the value to all checks and DCs. Cannot ingest anything; spend 1 action to retch (Fortitude save).',
    description:
      'You feel ill. Sickened always includes a value. You take a status penalty equal to this value on all your checks and DCs. You cannot willingly ingest anything—including elixirs and potions—while Sickened. You can spend a single action retching in an attempt to recover, attempting a Fortitude save against the DC of the effect that made you Sickened.',
    source: 'Player Core',
  },
  {
    id: 'condition-stunned',
    name: 'Stunned',
    category: 'condition',
    traits: [],
    summary:
      'You cannot act. If Stunned has a value, lose that many actions when you regain actions at the start of your turn.',
    description:
      'You have become senseless. You cannot act while Stunned. Stunned usually includes a value, which indicates how many total actions you lose, possibly over multiple turns, from being Stunned. Each time you regain actions, reduce the number you regain by your Stunned value, then reduce your Stunned value by the number of actions you lost.',
    source: 'Player Core',
  },
  {
    id: 'action-demoralize',
    name: 'Demoralize',
    category: 'action',
    actions: 1,
    traits: ['auditory', 'concentrate', 'emotion', 'fear', 'mental'],
    summary:
      'Attempt an Intimidation check against a target’s Will DC within 30 ft to inflict [[Frightened 1]] (or [[Frightened 2]] on a crit).',
    description:
      'With a sudden shout, a well-timed taunt, or a cutting put-down, you can shake an enemy’s resolve. Choose a creature within 30 feet of you who you are aware of. Attempt an Intimidation check against that target’s Will DC. Critical Success: Target becomes [[Frightened 2]]. Success: Target becomes [[Frightened 1]]. Regardless of result, the target is temporarily immune to your Demoralize for 10 minutes.',
    source: 'Player Core',
  },
  {
    id: 'action-step',
    name: 'Step',
    category: 'action',
    actions: 1,
    traits: ['move'],
    summary: 'Carefully move 5 feet without triggering reactions based on movement.',
    description:
      'You carefully move 5 feet. Unlike most types of movement, Stepping does not trigger reactions, such as [[Reactive Strike]], that can be triggered by move actions or upon leaving or entering a square. You cannot Step into difficult terrain, and you cannot Step using a Speed other than your land Speed.',
    source: 'Player Core',
  },
  {
    id: 'trait-agile',
    name: 'Agile',
    category: 'trait',
    traits: [],
    summary:
      'Multiple attack penalty is -4 on the second attack and -8 on the third and subsequent attacks (instead of -5 / -10).',
    description:
      'The multiple attack penalty you take with this weapon on the second attack on your turn is -4 instead of -5, and -8 instead of -10 on the third and subsequent attacks in the turn.',
    source: 'Player Core',
  },
  {
    id: 'trait-backstabber',
    name: 'Backstabber',
    category: 'trait',
    traits: [],
    summary:
      'When you hit an [[Off-Guard]] creature, this weapon deals 1 extra precision damage (2 if it has a +3 weapon potency rune).',
    description:
      'When you hit an [[Off-Guard]] creature, this weapon deals 1 precision damage in addition to its normal damage. The precision damage increases to 2 if the weapon is a +3 weapon.',
    source: 'Player Core',
  },
  {
    id: 'trait-finesse',
    name: 'Finesse',
    category: 'trait',
    traits: [],
    summary: 'You can use your Dexterity modifier instead of Strength on attack rolls with this melee weapon.',
    description:
      'You can use your Dexterity modifier instead of your Strength modifier on attack rolls using this melee weapon. You still calculate damage using Strength.',
    source: 'Player Core',
  },
  {
    id: 'trait-reach',
    name: 'Reach',
    category: 'trait',
    traits: [],
    summary: 'This weapon or attack can strike creatures further away than your normal reach (typically 10 feet).',
    description:
      'This weapon is long and can be used to attack creatures up to 10 feet away instead of only adjacent creatures. For creatures that already have reach with the limb or limbs that wield the weapon, the weapon increases their reach by 5 feet.',
    source: 'Player Core',
  },
  {
    id: 'trait-sweep',
    name: 'Sweep',
    category: 'trait',
    traits: [],
    summary: '+1 circumstance bonus to attack roll if you already attempted to attack a different target this turn.',
    description:
      'This weapon makes wide sweeping or spinning attacks, making it easier to attack multiple enemies. When you attack with this weapon, you gain a +1 circumstance bonus to your attack roll if you already attempted to attack a different target this turn using this weapon.',
    source: 'Player Core',
  },
  {
    id: 'trait-forceful',
    name: 'Forceful',
    category: 'trait',
    traits: [],
    summary:
      'Deals extra circumstance damage equal to weapon damage dice on the 2nd attack, and twice the dice on 3rd+ attacks.',
    description:
      'This weapon becomes more dangerous as you build momentum. When you attack with it more than once on your turn, the second attack gains a circumstance bonus to damage equal to the number of weapon damage dice, and each subsequent attack gains a circumstance bonus to damage equal to double the number of weapon damage dice.',
    source: 'Player Core',
  },
  {
    id: 'trait-deadly',
    name: 'Deadly',
    category: 'trait',
    traits: [],
    summary: 'On a critical hit, add one weapon damage die of the listed size after doubling damage.',
    description:
      'On a critical hit, the weapon adds a weapon damage die of the listed size. Roll this after doubling the weapon’s damage. This increases to two dice if the weapon has a greater striking rune and three dice if the weapon has a major striking rune.',
    source: 'Player Core',
  },
  {
    id: 'trait-trip',
    name: 'Trip',
    category: 'trait',
    traits: [],
    summary:
      'You can use this weapon to Trip with Athletics even without a free hand, adding its item bonus to the check.',
    description:
      'You can use this weapon to Trip with the Athletics skill even if you don’t have a free hand. This uses the weapon’s reach (if different from your own) and adds the weapon’s item bonus to attack rolls as an item bonus to the Athletics check. On a critical failure, you can drop the weapon instead of falling [[Prone]].',
    source: 'Player Core',
  },
  {
    id: 'trait-concentrate',
    name: 'Concentrate',
    category: 'trait',
    traits: [],
    summary: 'An action with this trait requires a degree of mental concentration and discipline.',
    description:
      'An action with this trait requires a degree of mental concentration and discipline. Certain effects, such as a barbarian’s Rage, prevent you from using actions with the concentrate trait.',
    source: 'Player Core',
  },
  {
    id: 'trait-manipulate',
    name: 'Manipulate',
    category: 'trait',
    traits: [],
    summary: 'You must physically manipulate an item or make gestures; triggers reactions like Reactive Strike.',
    description:
      'You must physically manipulate an item or make gestures to use an action with this trait. Creatures without a suitable appendage can’t perform actions with this trait. Manipulate actions often trigger reactions such as [[Reactive Strike]].',
    source: 'Player Core',
  },
  {
    id: 'trait-flourish',
    name: 'Flourish',
    category: 'trait',
    traits: [],
    summary: 'You can use only one action with the flourish trait per turn.',
    description:
      'Flourish actions are techniques that require too much exertion to perform a large number in a row. You can use only 1 action with the flourish trait per turn.',
    source: 'Player Core',
  },
  {
    id: 'trait-consumable',
    name: 'Consumable',
    category: 'trait',
    traits: [],
    summary: 'An item with this trait can be used only once. Unless stated otherwise, it’s destroyed after activation.',
    description:
      'An item with this trait can be used only once. Unless stated otherwise, it’s destroyed after you activate it. Consumable items include alchemical items and magical consumables such as scrolls and talismans.',
    source: 'Player Core',
  },
  {
    id: 'trait-splash',
    name: 'Splash',
    category: 'trait',
    traits: [],
    summary: 'Deals listed splash damage to the target and all creatures within 5 feet on a hit (or target only on a fail).',
    description:
      'When you use a thrown weapon with the splash trait, you don’t add your Strength modifier to the damage roll. If an attack with a splash weapon fails, succeeds, or critically succeeds, all creatures within 5 feet of the target (including the target) take the listed splash damage. On a critical failure, the weapon misses entirely, dealing no splash damage.',
    source: 'Player Core',
  },
];

export const INITIAL_TABLES: TableEntry[] = [
  {
    id: 'table-dc-by-level',
    name: 'DCs by Level & Simple DCs',
    category: 'table',
    tags: ['dc', 'level', 'simple', 'difficulty', 'adjustments', 'gm-screen'],
    summary: 'Level-Based DCs (0–11), Simple Proficiency DCs, and Difficulty Adjustments.',
    sections: [
      {
        title: 'Simple DCs',
        headers: ['Proficiency', 'Untrained', 'Trained', 'Expert', 'Master', 'Legendary'],
        rows: [['DC', '10', '15', '20', '30', '40']],
      },
      {
        title: 'Level-Based DCs',
        headers: ['Level', 'DC', 'Level', 'DC', 'Level', 'DC'],
        rows: [
          ['0', '14', '4', '19', '8', '24'],
          ['1', '15', '5', '20', '9', '26'],
          ['2', '16', '6', '22', '10', '27'],
          ['3', '18', '7', '23', '11', '28'],
        ],
      },
      {
        title: 'Difficulty Adjustments',
        headers: ['Incredibly Easy', 'Very Easy', 'Easy', 'Hard', 'Very Hard', 'Incredibly Hard'],
        rows: [['−10', '−5', '−2', '+2', '+5', '+10']],
      },
    ],
    source: 'GM Core',
  },
  {
    id: 'table-cover',
    name: 'Cover & Take Cover',
    category: 'table',
    tags: ['cover', 'ac', 'reflex', 'stealth', 'hiding', 'gm-screen'],
    summary: 'Circumstance bonuses to AC, Reflex saves, and Stealth for Lesser, Standard, and Greater Cover.',
    sections: [
      {
        headers: ['Cover Type', 'AC / Ref / Stealth', 'Typical Source'],
        rows: [
          ['Lesser', '+1 (AC only)', 'Creature in the way of a ranged attack'],
          ['Standard', '+2 (all)', 'Low wall, pillar, tree trunk, corner (allows Hide)'],
          ['Greater', '+4 (all)', 'Arrow slit, or using Take Cover while in Standard Cover or [[Prone]]'],
        ],
        footnotes: [
          'Take Cover (1 action) increases Standard Cover to Greater Cover, or grants Standard Cover if you would otherwise have none while Prone against ranged attacks.',
        ],
      },
    ],
    source: 'Player Core',
  },
  {
    id: 'table-falling',
    name: 'Falling Damage & Grab an Edge',
    category: 'table',
    tags: ['fall', 'falling', 'bludgeoning', 'prone', 'edge', 'gm-screen'],
    summary: 'Bludgeoning damage taken from falling 5+ feet and landing Prone.',
    sections: [
      {
        headers: ['Fall Distance', 'Damage', 'Effect'],
        rows: [
          ['5 feet or less', 'None', 'Land on your feet'],
          ['More than 5 feet', 'Half distance (bludgeoning)', 'Land [[Prone]] if you take any damage'],
          ['Into water / snow', 'Reduce distance by 20–30 ft', 'Soft landing reduces effective fall height'],
          ['Max Damage', '750 bludgeoning', 'At 1,500+ feet (terminal velocity)'],
        ],
        footnotes: [
          'Grab an Edge (Reaction): Attempt a Reflex save against the Climb DC to catch yourself and stop falling.',
        ],
      },
    ],
    source: 'Player Core',
  },
  {
    id: 'table-recall-knowledge',
    name: 'Recall Knowledge',
    category: 'table',
    tags: ['recall', 'knowledge', 'lore', 'rarity', 'identify', 'creature', 'gm-screen'],
    summary: 'Rarity DC adjustments and Lore skill adjustments for identifying creatures and topics.',
    sections: [
      {
        title: 'Rarity DC Adjustments',
        headers: ['Rarity', 'DC Adjustment', 'Example'],
        rows: [
          ['Common', 'Standard', 'Goblin Warrior, Orc Brute'],
          ['Uncommon', '+2 (Hard)', 'Regional monster or uncommon spell'],
          ['Rare', '+5 (Very Hard)', 'Ancient relic or rare aberration'],
          ['Unique', '+10 (Incredibly Hard)', 'Named boss or singular artifact'],
        ],
      },
      {
        title: 'Lore & Repeated Checks',
        headers: ['Situation', 'DC Adjustment'],
        rows: [
          ['Unspecific Lore (e.g., Undead Lore)', '−2 (Easy)'],
          ['Specific Lore (e.g., Skeleton Lore)', '−5 (Very Easy)'],
          ['Additional questions (same subject)', 'Increase difficulty by 1 step per success'],
        ],
      },
    ],
    source: 'Player Core / GM Core',
  },
  {
    id: 'table-encounter-xp',
    name: 'Encounter Budgets & XP (Remaster)',
    category: 'table',
    tags: ['xp', 'encounter', 'budget', 'threat', 'hazard', 'party', 'gm-screen'],
    summary: 'PF2e Remaster GM Core encounter XP budgets, party size adjustments, and creature/hazard XP.',
    sections: [
      {
        title: 'Encounter Budgets (4 PCs)',
        headers: ['Threat', 'XP Budget', 'Per PC (±)', 'XP Award / PC'],
        rows: [
          ['Trivial', '40 or less', '±10', '40 or less'],
          ['Low', '60', '±15', '60'],
          ['Moderate', '80', '±20', '80'],
          ['Severe', '120', '±30', '120'],
          ['Extreme', '160', '±40', '160'],
        ],
        footnotes: [
          'Adjust only the XP budget for parties larger or smaller than 4 PCs; XP awarded per PC always stays at the 4-PC baseline.',
        ],
      },
      {
        title: 'Creature & Hazard XP by Level',
        headers: ['Relative Level', 'Creature / Complex', 'Simple Hazard'],
        rows: [
          ['Party − 5 or lower', '0 XP', '0 XP'],
          ['Party − 4', '10 XP', '2 XP'],
          ['Party − 3', '15 XP', '3 XP'],
          ['Party − 2', '20 XP', '4 XP'],
          ['Party − 1', '30 XP', '6 XP'],
          ['Party Level (±0)', '40 XP', '8 XP'],
          ['Party + 1', '60 XP', '12 XP'],
          ['Party + 2', '80 XP', '16 XP'],
          ['Party + 3', '120 XP', '24 XP'],
          ['Party + 4', '160 XP', '32 XP'],
        ],
      },
    ],
    source: 'GM Core',
  },
];

export const INITIAL_HAZARDS: Hazard[] = [
  {
    id: 'hidden-pit',
    name: 'Hidden Pit',
    level: 0,
    complexity: 'simple',
    traits: ['mechanical', 'trap'],
    rarity: 'common',
    source: 'GM Core',
    stealth: { dc: 18, details: '(or 0 if the trapdoor is disabled or broken)' },
    description:
      'A wooden trapdoor covered in leaves, dirt, or a thin rug conceals a 20-foot-deep pit.',
    disable: ['Thievery DC 12 to remove the trapdoor'],
    defenses: {
      ac: 10,
      hardness: 3,
      hp: 12,
      bt: 6,
      fort: 1,
      ref: 1,
      immunities: ['critical hits', 'object immunities', 'precision damage'],
    },
    strikes: [],
    abilities: [
      {
        name: 'Pitfall',
        actionType: 'reaction',
        traits: [],
        description:
          'Trigger: A creature walks onto the trapdoor. Effect: The triggering creature falls in and takes 10 bludgeoning damage (landing [[Prone]]). The creature can use Grab an Edge (DC 14 Reflex) to avoid falling.',
      },
    ],
    reset: 'Creatures can still fall into the pit, but the trapdoor must be reset manually for the pit to become hidden again.',
  },
  {
    id: 'spear-launcher',
    name: 'Spear Launcher',
    level: 2,
    complexity: 'simple',
    traits: ['mechanical', 'trap'],
    rarity: 'common',
    source: 'GM Core',
    stealth: { dc: 20, minProficiency: 'trained' },
    description:
      'A wall socket disguised as a decorative relief fires a spring-loaded spear when a floor tile is depressed.',
    disable: ['Thievery DC 18 (trained) on the floor tile or wall socket'],
    defenses: {
      ac: 18,
      hardness: 8,
      hp: 32,
      bt: 16,
      fort: 11,
      ref: 5,
      immunities: ['critical hits', 'object immunities', 'precision damage'],
    },
    strikes: [
      {
        name: 'Spear',
        type: 'ranged',
        bonus: 14,
        traits: ['deadly d8'],
        damage: '2d6+6 piercing',
      },
    ],
    abilities: [
      {
        name: 'Spear Launch',
        actionType: 'reaction',
        traits: [],
        description:
          'Trigger: Pressure is applied to the floor tile. Effect: The trap makes a ranged Spear Strike against the triggering creature.',
      },
    ],
    reset: 'Manual; requires reloading a spear and resetting the spring (1 minute).',
  },
  {
    id: 'spinning-blade-pillar',
    name: 'Spinning Blade Pillar',
    level: 4,
    complexity: 'complex',
    traits: ['mechanical', 'trap'],
    rarity: 'common',
    source: 'GM Core',
    stealth: { mod: 12, minProficiency: 'trained', details: '(DC 22 to spot before triggering)' },
    description:
      'A 5-foot-wide stone column set with recessed horizontal slots erupts with whirling steel blades across the corridor.',
    disable: [
      'Thievery DC 21 (trained) on the base plate to jam the gears (requires 2 successes)',
    ],
    defenses: {
      ac: 21,
      hardness: 11,
      hp: 44,
      bt: 22,
      fort: 14,
      ref: 8,
      immunities: ['critical hits', 'object immunities', 'precision damage'],
    },
    strikes: [
      {
        name: 'Whirling Blade',
        type: 'melee',
        bonus: 15,
        traits: ['reach 10 feet', 'sweep'],
        damage: '2d8+5 slashing',
      },
    ],
    abilities: [
      {
        name: 'Spring Blades',
        actionType: 'reaction',
        traits: [],
        description:
          'Trigger: A creature moves within 10 feet of the pillar. Effect: The pillar spins to life, making a Whirling Blade Strike against the triggering creature, and then rolls initiative.',
      },
    ],
    routine:
      '(3 actions) The pillar spins rapidly, making up to three Whirling Blade Strikes against creatures within 10 feet (normal multiple attack penalty applies, modified by [[Sweep]]). Creatures hit are pushed 5 feet away; on a critical hit they also fall [[Prone]].',
    reset: 'The pillar deactivates and resets automatically after 1 minute if no creatures remain within 10 feet.',
  },
];

export const INITIAL_ENCOUNTERS: Encounter[] = [
  {
    id: 'enc-goblin-ambush',
    name: 'A1. Roadside Goblin Ambush',
    partyLevel: 1,
    notes:
      'Goblin Pyro starts behind the overturned cart (Standard Cover). Warriors use Goblin Scuttle to flank.',
    creatures: [
      { id: 'goblin-pyro', count: 1 },
      { id: 'goblin-warrior', count: 2 },
    ],
    hazards: [{ id: 'hidden-pit', count: 1 }],
  },
  {
    id: 'enc-crypt-gauntlet',
    name: 'B3. Crypt Hallway Gauntlet',
    partyLevel: 2,
    notes:
      'Spear Launcher triggers on the center flagstone. Skeletons emerge from alcoves once combat starts.',
    creatures: [
      { id: 'skeleton-guard', count: 3 },
      { id: 'orc-brute', count: 1 },
    ],
    hazards: [{ id: 'spear-launcher', count: 1 }],
  },
  {
    id: 'enc-ogre-sanctum',
    name: 'C2. Ogre & Blade Pillar',
    partyLevel: 3,
    notes:
      'Ogre tries to Brutal Shove PCs within 10 feet of the Spinning Blade Pillar to trigger Spring Blades.',
    creatures: [{ id: 'ogre-warrior', count: 1 }],
    hazards: [{ id: 'spinning-blade-pillar', count: 1 }],
  },
];

export const INITIAL_COMBATANTS: Combatant[] = [
  {
    instanceId: 'pc-1',
    name: 'Valeros',
    isPC: true,
    initiative: 19,
    hp: 22,
    maxHp: 22,
    tempHp: 0,
    ac: 19,
    conditions: [],
  },
  {
    instanceId: 'npc-1',
    creatureId: 'goblin-pyro',
    name: 'Goblin Pyro',
    isPC: false,
    initiative: 16,
    hp: 15,
    maxHp: 15,
    tempHp: 0,
    ac: 16,
    conditions: [{ id: 'c1', name: 'Frightened', value: 1, rounds: null }],
  },
  {
    instanceId: 'pc-2',
    name: 'Kyra',
    isPC: true,
    initiative: 14,
    hp: 18,
    maxHp: 18,
    tempHp: 0,
    ac: 17,
    conditions: [],
  },
  {
    instanceId: 'npc-2',
    creatureId: 'orc-brute',
    name: 'Orc Brute',
    isPC: false,
    initiative: 11,
    hp: 15,
    maxHp: 15,
    tempHp: 0,
    ac: 15,
    conditions: [{ id: 'c2', name: 'Off-Guard', value: null, rounds: 1 }],
  },
];

export const INITIAL_PINNED: PinnedItem[] = [
  { pinId: 'creature:goblin-pyro', type: 'creature', id: 'goblin-pyro' },
  { pinId: 'equipment:item-healing-potion-minor', type: 'equipment', id: 'item-healing-potion-minor' },
  { pinId: 'spell:spell-fireball', type: 'spell', id: 'spell-fireball' },
  { pinId: 'table:table-dc-by-level', type: 'table', id: 'table-dc-by-level' },
];

export const COMMON_CONDITIONS = [
  { name: 'Off-Guard', valued: false },
  { name: 'Frightened', valued: true },
  { name: 'Prone', valued: false },
  { name: 'Clumsy', valued: true },
  { name: 'Sickened', valued: true },
  { name: 'Grabbed', valued: false },
  { name: 'Restrained', valued: false },
  { name: 'Paralyzed', valued: false },
  { name: 'Unconscious', valued: false },
  { name: 'Enfeebled', valued: true },
  { name: 'Stunned', valued: true },
  { name: 'Slowed', valued: true },
  { name: 'Drained', valued: true },
  { name: 'Stupefied', valued: true },
  { name: 'Dazzled', valued: false },
  { name: 'Blinded', valued: false },
  { name: 'Immobilized', valued: false },
  { name: 'Wounded', valued: true },
  { name: 'Dying', valued: true },
] as const;
