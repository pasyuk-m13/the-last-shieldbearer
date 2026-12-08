const TOTAL_WAVES = 111;

const BOSS_ARCHETYPES = [
  {
    id: 'forge_warden',
    name: 'Страж Кованого Зала',
    bossMove: 'charge_slam',
    bossAttack: 'iron_nova',
    cursedName: 'Проклятый Страж Зала',
    color: '#b45309',
    accent: '#fbbf24',
    baseBalls: ['normal', 'big'],
    cursedBalls: ['big', 'big_gold', 'normal_gold'],
    fireInterval: 1.95,
    burstCount: 3,
    moveSpeed: 21,
  },
  {
    id: 'plague_alchemist',
    name: 'Чумной Алхимик',
    bossMove: 'perimeter',
    bossAttack: 'alchemist_cross',
    canSummonMinions: true,
    cursedName: 'Проклятый Алхимик',
    color: '#15803d',
    accent: '#4ade80',
    baseBalls: ['poison', 'red_bomb', 'normal'],
    cursedBalls: ['poison', 'red_bomb', 'red_bomb_big'],
    fireInterval: 1.55,
    burstCount: 3,
    moveSpeed: 25,
  },
  {
    id: 'shadow_marksman',
    name: 'Теневой Стрелок',
    bossMove: 'corner_blink',
    bossAttack: 'sniper_line',
    cursedName: 'Проклятый Стрелок',
    color: '#6d28d9',
    accent: '#c4b5fd',
    baseBalls: ['fast', 'invisible_normal', 'fast_gold'],
    cursedBalls: ['fast_gold', 'invisible_big', 'invisible_fast'],
    fireInterval: 1.7,
    burstCount: 2,
    moveSpeed: 35,
  },
  {
    id: 'ricochet_archmage',
    name: 'Архимаг Рикошета',
    bossMove: 'center_spiral',
    bossAttack: 'arcane_spiral',
    cursedName: 'Проклятый Архимаг',
    color: '#0369a1',
    accent: '#7dd3fc',
    baseBalls: ['unbreakable_blue', 'unbreakable_blue_big', 'normal_gold'],
    cursedBalls: ['unbreakable_gold', 'unbreakable_gold_big', 'unbreakable_blue_big'],
    fireInterval: 1.75,
    burstCount: 3,
    moveSpeed: 26,
  },
  {
    id: 'traitor_knight',
    name: 'Рыцарь-Предатель',
    bossMove: 'duelist_dash',
    bossAttack: 'duelist_combo',
    canSummonMinions: true,
    cursedName: 'Проклятый Предатель',
    color: '#9f1239',
    accent: '#fda4af',
    baseBalls: ['big_gold', 'fast_gold', 'red_bomb', 'secret'],
    cursedBalls: ['big_gold', 'red_bomb_big', 'invisible_fast', 'unbreakable_gold_big', 'secret'],
    fireInterval: 1.65,
    burstCount: 4,
    moveSpeed: 31,
  },
];

const CRAFT_DROPS_BY_WAVE = {
  10: 'fang_cerberus',
  30: 'shadow_silk',
  50: 'porcelain_relic',
  70: 'chronos_sand',
  90: 'divine_core',
  100: 'divine_core',
};

const WAVE_DIALOGUES = {
  1: {
    speaker: 'Глашатай Крепости',
    theme: 'herald',
    badge: '⚜',
    portraitColor: '#f5a623',
    lines: [
      'Последний Щитоносец! Нечисть захватила Цитадель и пленила нашу Королеву.',
      'У тебя нет меча — только щит. Отражай их шары обратно в монстров и береги прочность: сломается щит или попадёт шар — путь оборвётся.',
    ],
  },
  10: {
    speaker: 'Страж Кованого Зала',
    theme: 'forge',
    badge: '⚒',
    portraitColor: '#fbbf24',
    lines: [
      'Стой, смертный! Дальше врат кузницы тебе не пройти.',
      'Посмотрим, выдержит ли твоя жестянка тяжёлые шары!',
    ],
  },
  20: {
    speaker: 'Чумной Алхимик',
    theme: 'plague',
    badge: '☣',
    portraitColor: '#4ade80',
    lines: [
      'Хе-хе... Думаешь, сможешь пробраться в темницу и освободить Королеву?',
      'Мой яд разъест твой щит за три секунды, а бомбы доделают остальное!',
    ],
  },
  30: {
    speaker: 'Теневой Стрелок',
    theme: 'shadow',
    badge: '✦',
    portraitColor: '#c4b5fd',
    lines: [
      'Твои глаза слишком медленны для теней Цитадели.',
      'Лови невидимые выстрелы по следу частиц — если успеешь!',
    ],
  },
  40: {
    speaker: 'Архимаг Рикошета',
    theme: 'arcane',
    badge: '❖',
    portraitColor: '#7dd3fc',
    lines: [
      'Стены этого зала — моя ловушка. Синие сферы не разобьются от удара о камень.',
      'Пять секунд хаоса в замкнутом квадрате — выживи, если сможешь!',
    ],
  },
  50: {
    speaker: 'Рыцарь-Предатель',
    theme: 'traitor',
    badge: '⚔',
    portraitColor: '#fda4af',
    lines: [
      'Полпути пройдено, Щитоносец, но дальше начинается сердце Цитадели.',
      'Тронный зал запечатан. Победи меня — если хватит сил удержать щит!',
    ],
  },
  60: {
    speaker: 'Проклятый Страж Зала',
    theme: 'forge',
    badge: '⚒',
    portraitColor: '#f59e0b',
    lines: [
      'Скверна Цитадели пробудила меня вновь — сильнее и злее прежнего.',
      'Теперь мои золотые шары крошат щиты вдвое быстрее!',
    ],
  },
  70: {
    speaker: 'Проклятый Алхимик',
    theme: 'plague',
    badge: '☣',
    portraitColor: '#34d399',
    lines: [
      'Скверна всё гуще с каждым этажом, но ты всё ещё лезешь наверх!',
      'Попробуй удержать щит под градом больших бомб и яда!',
    ],
  },
  80: {
    speaker: 'Проклятый Стрелок',
    theme: 'shadow',
    badge: '✦',
    portraitColor: '#a855f7',
    lines: [
      'Ни один щитоносец не доберётся до вершины башни живым!',
      'Невидимые и быстрые снаряды сотрут тебя в пыль!',
    ],
  },
  90: {
    speaker: 'Проклятый Архимаг',
    theme: 'arcane',
    badge: '❖',
    portraitColor: '#38bdf8',
    lines: [
      'Золотые неломаемые сферы — высшая магия Цитадели.',
      'Только реликвия Богов позволит пережить то, что ждёт на вершине.',
    ],
  },
  100: {
    speaker: 'Проклятый Предатель',
    theme: 'traitor',
    badge: '⚔',
    portraitColor: '#e84855',
    lines: [
      'Сотня волн позади... Ты почти у дверей тронного зала.',
      'Впереди последний рубеж стражи — за ним тебя ждёт сама Королева!',
    ],
  },
  110: {
    speaker: 'Королевский Гвардеец',
    theme: 'traitor',
    badge: '🛡',
    portraitColor: '#ff8a93',
    lines: [
      'Последний рубеж перед темницей Королевы. Ни шагу дальше!',
      'Покажи всё, чему научился за сотню битв!',
    ],
  },
  111: {
    speaker: 'Королева Скверны',
    theme: 'queen',
    badge: '♛',
    portraitColor: '#e84855',
    lines: [
      'Ты действительно прошёл 110 волн, чтобы «спасти» меня, Последний Щитоносец?',
      'Это я призвала нечисть в этот мир! Подними щит в последний раз — если одолеешь меня, тьма исчезнет навсегда!',
    ],
  },
};

const BALL_UNLOCK_ORDER = [
  ['normal', 1],
  ['big', 1],
  ['normal_gold', 2],
  ['fast', 2],
  ['red_bomb', 3],
  ['poison', 4],
  ['zigzag', 5],
  ['frost', 6],
  ['big_gold', 7],
  ['fast_gold', 8],
  ['boomerang', 10],
  ['pierce', 11],
  ['unbreakable_blue', 12],
  ['splitter_mini', 15],
  ['invisible_normal', 14],
  ['homing', 16],
  ['cluster', 18],
  ['vampire', 20],
  ['unbreakable_blue_big', 22],
  ['gravity', 23],
  ['red_bomb_big', 24],
  ['invisible_big', 26],
  ['unbreakable_gold', 28],
  ['invisible_fast', 32],
  ['unbreakable_gold_big', 35],
  ['secret', 38],
];

function getBallPoolForWave(wave) {
  const w = Math.max(1, Math.floor(wave || 1));
  return BALL_UNLOCK_ORDER.filter(([, unlock]) => unlock <= w).map(([id]) => id);
}

const HANDCRAFTED_EARLY_WAVES = {
  1: ['imp'],
  2: ['coward_goblin'],
  3: ['bomber_slime'],
  4: ['chaser_hound'],
  5: ['golem'],
  6: ['zombie_brute'],
  7: ['cyclops'],
  8: ['bat_fiend'],
  9: ['skeleton_archer'],
};

const CURATED_MONSTER_PROGRESSION = [
  'imp', 'coward_goblin', 'bomber_slime', 'chaser_hound', 'golem',
  'zombie_brute', 'cyclops', 'bat_fiend', 'skeleton_archer', 'panic_rat',
  'storm_elemental', 'shield_knight', 'clockwork_sniper', 'healer_acolyte', 'phantom', 'berserk_boar', 'plague_mage',
  'frost_wraith', 'mirror_wisp', 'blood_bat_lord', 'rune_scholar', 'lava_beetle',
  'gravity_mage', 'nova_turret', 'splitter_slime', 'shadow_assassin', 'homing_witch', 'gold_mimic', 'crystal_duelist',
  'necromancer', 'void_eye', 'royal_sentinel',
];

function getCuratedMonstersForWave(wave, count) {
  if (count <= 0) return [];
  if (HANDCRAFTED_EARLY_WAVES[wave]) {
    return HANDCRAFTED_EARLY_WAVES[wave].slice(0, count);
  }
  // Progressive available roster based on wave number (deterministic, never rerolls on restart)
  const unlockedCount = Math.min(CURATED_MONSTER_PROGRESSION.length, 9 + Math.floor((wave - 9) * 0.35) + 1);
  const pool = CURATED_MONSTER_PROGRESSION.slice(0, Math.max(count, unlockedCount));
  const picked = [];
  // Introduce newest unlocked monster first on each wave, then distinct companions deterministically
  let idx = (wave * 3 + Math.floor(wave / 5)) % pool.length;
  for (let i = 0; i < count; i++) {
    let safety = 0;
    while (picked.includes(pool[idx]) && safety < pool.length) {
      idx = (idx + 1) % pool.length;
      safety++;
    }
    picked.push(pool[idx]);
    idx = (idx + 5) % pool.length;
  }
  return picked;
}

function getKillCoinReward(waveNumber, isElite, isBoss) {
  const wave = Math.max(1, Math.min(TOTAL_WAVES, Math.floor(waveNumber || 1)));
  if (isBoss) {
    if (wave === TOTAL_WAVES) return 80;
    return Math.max(10, 10 + Math.floor(wave * 0.45));
  }
  if (isElite) {
    return Math.max(4, 4 + Math.floor(wave / 4));
  }
  return Math.max(1, 1 + Math.floor(wave / 12));
}

function getWaveConfig(waveNumber) {
  const wave = Math.max(1, Math.min(TOTAL_WAVES, Math.floor(waveNumber)));
  const hasElite = wave % 5 === 0 && wave % 10 !== 0;
  const coinReward = 4 + Math.floor(wave * 0.95) + (wave % 10 === 0 ? 10 : 0) + (hasElite ? 6 : 0);

  if (wave === TOTAL_WAVES) {
    return {
      wave,
      isBossWave: true,
      isFinalQueen: true,
      hasElite: false,
      enemyCount: 0,
      monsters: [],
      enemyHp: 0,
      ballPool: getBallPoolForWave(wave),
      coinReward: 160,
      boss: {
        id: 'queen',
        name: 'Королева Скверны',
        hp: 130,
        maxHp: 130,
        cursed: true,
        color: '#881337',
        accent: '#f5a623',
        fireInterval: 1.85,
        burstCount: 4,
        moveSpeed: 33,
        canSummonMinions: true,
        bossMove: 'queen_dance',
        bossAttack: 'queen_phases',
        craftDrop: null,
      },
    };
  }

  if (wave % 10 === 0) {
    const bossIndex = ((wave / 10) - 1) % BOSS_ARCHETYPES.length;
    const arch = BOSS_ARCHETYPES[bossIndex];
    const cursed = wave >= 60;
    const isRoyalGuard = wave === 110;
    const hp = Math.round(12 + wave * 0.72);
    return {
      wave,
      isBossWave: true,
      isFinalQueen: false,
      hasElite: false,
      enemyCount: Math.min(2, Math.floor(wave / 50)),
      monsters: getCuratedMonstersForWave(wave, Math.min(2, Math.floor(wave / 50))),
      enemyHp: Number((1 + (wave - 1) * 0.33).toFixed(2)),
      ballPool: cursed ? arch.cursedBalls : arch.baseBalls,
      coinReward,
      boss: {
        id: isRoyalGuard ? 'royal_guard' : arch.id,
        name: isRoyalGuard ? 'Королевский Гвардеец' : (cursed ? arch.cursedName : arch.name),
        hp,
        maxHp: hp,
        cursed,
        color: arch.color,
        accent: arch.accent,
        fireInterval: Math.max(1.2, arch.fireInterval - (cursed ? 0.22 : 0)),
        burstCount: arch.burstCount + (cursed ? 1 : 0),
        moveSpeed: arch.moveSpeed + (cursed ? 8 : 0),
        canSummonMinions: Boolean(arch.canSummonMinions || isRoyalGuard),
        bossMove: arch.bossMove,
        bossAttack: arch.bossAttack,
        craftDrop: CRAFT_DROPS_BY_WAVE[wave] || null,
      },
    };
  }

  const enemyCount = hasElite ? 1 : (wave < 10 ? 1 : (wave < 40 ? 2 : (wave < 70 ? 3 : (wave < 95 ? 4 : 5))));
  const enemyHp = Number((1 + (wave - 1) * 0.33).toFixed(2));
  return {
    wave,
    isBossWave: false,
    isFinalQueen: false,
    hasElite,
    eliteStyle: hasElite ? ['nova_ring', 'spiral_storm', 'dash_barrage'][Math.floor(wave / 10) % 3] : null,
    enemyCount,
    monsters: getCuratedMonstersForWave(wave, enemyCount),
    enemyHp,
    ballPool: getBallPoolForWave(wave),
    coinReward,
    boss: null,
  };
}

function getWaveDialogue(waveNumber) {
  return WAVE_DIALOGUES[waveNumber] || null;
}

function getQueenPhase(hp, maxHp) {
  const ratio = maxHp > 0 ? hp / maxHp : 0;
  if (ratio > 0.66) return 1;
  if (ratio > 0.33) return 2;
  return 3;
}

function getQueenPhaseBalls(phase) {
  if (phase === 1) return ['normal_gold', 'big_gold', 'fast_gold'];
  if (phase === 2) return ['unbreakable_gold', 'unbreakable_gold_big', 'invisible_fast', 'invisible_big'];
  return ['red_bomb', 'red_bomb_big', 'poison', 'secret', 'big_gold'];
}

const BIOMES = [
  {
    id: 'citadel_gates',
    name: 'Врата Цитадели',
    bg: '#13161d',
    floor1: '#272c38',
    floor2: '#222733',
    wall: '#5a657a',
    wallTrim: '#94a3b8',
    torch: '#f5a623',
    torchGlow: 'rgba(245, 166, 35, 0.24)',
    accent: '#4ade80',
    motif: 'courtyard',
  },
  {
    id: 'plague_crypt',
    name: 'Чумные катакомбы',
    bg: '#0c1714',
    floor1: '#172b24',
    floor2: '#13241e',
    wall: '#2f5e4e',
    wallTrim: '#4ade80',
    torch: '#4ade80',
    torchGlow: 'rgba(74, 222, 128, 0.24)',
    accent: '#86efac',
    motif: 'rune_circle',
  },
  {
    id: 'twilight_garden',
    name: 'Сумеречный сад',
    bg: '#141024',
    floor1: '#251e3d',
    floor2: '#1f1935',
    wall: '#5b468c',
    wallTrim: '#c4b5fd',
    torch: '#c084fc',
    torchGlow: 'rgba(192, 132, 252, 0.25)',
    accent: '#f0abfc',
    motif: 'garden',
  },
  {
    id: 'frost_library',
    name: 'Ледяная библиотека',
    bg: '#0c1926',
    floor1: '#1a3247',
    floor2: '#152a3d',
    wall: '#3b82a6',
    wallTrim: '#bae6fd',
    torch: '#38bdf8',
    torchGlow: 'rgba(56, 189, 248, 0.26)',
    accent: '#e0f2fe',
    motif: 'crystals',
  },
  {
    id: 'crimson_forge',
    name: 'Багровая кузница',
    bg: '#1c0f0d',
    floor1: '#301a17',
    floor2: '#271412',
    wall: '#7c2d12',
    wallTrim: '#fb923c',
    torch: '#f97316',
    torchGlow: 'rgba(249, 115, 22, 0.28)',
    accent: '#fde047',
    motif: 'forge',
  },
  {
    id: 'golden_ruins',
    name: 'Золотые руины',
    bg: '#1c170d',
    floor1: '#382d1a',
    floor2: '#302615',
    wall: '#a16207',
    wallTrim: '#fde047',
    torch: '#facc15',
    torchGlow: 'rgba(250, 204, 21, 0.26)',
    accent: '#fef08a',
    motif: 'sun_mosaic',
  },
  {
    id: 'cursed_marsh',
    name: 'Проклятое болото',
    bg: '#0c181a',
    floor1: '#182f33',
    floor2: '#13272b',
    wall: '#115e59',
    wallTrim: '#5eead4',
    torch: '#2dd4bf',
    torchGlow: 'rgba(45, 212, 191, 0.24)',
    accent: '#99f6e4',
    motif: 'rune_circle',
  },
  {
    id: 'obsidian_spire',
    name: 'Обсидиановый шпиль',
    bg: '#12101f',
    floor1: '#231f3a',
    floor2: '#1c1830',
    wall: '#4c1d95',
    wallTrim: '#a78bfa',
    torch: '#e879f9',
    torchGlow: 'rgba(232, 121, 249, 0.25)',
    accent: '#f5d0fe',
    motif: 'sun_mosaic',
  },
  {
    id: 'crystal_caverns',
    name: 'Кристальные пещеры',
    bg: '#0a1924',
    floor1: '#153448',
    floor2: '#112b3c',
    wall: '#0284c7',
    wallTrim: '#7dd3fc',
    torch: '#22d3ee',
    torchGlow: 'rgba(34, 211, 238, 0.28)',
    accent: '#a5f3fc',
    motif: 'crystals',
  },
  {
    id: 'void_tower',
    name: 'Башня Бездны',
    bg: '#0b0a18',
    floor1: '#191633',
    floor2: '#141129',
    wall: '#6d28d9',
    wallTrim: '#f5a623',
    torch: '#f43f5e',
    torchGlow: 'rgba(244, 63, 94, 0.26)',
    accent: '#ffc966',
    motif: 'void_stars',
  },
  {
    id: 'royal_hallway',
    name: 'Зал Королевской Стражи',
    bg: '#1a0e14',
    floor1: '#2e1a24',
    floor2: '#26151e',
    wall: '#881337',
    wallTrim: '#f5a623',
    torch: '#fbbf24',
    torchGlow: 'rgba(251, 191, 36, 0.28)',
    accent: '#f5a623',
    motif: 'royal_carpet',
  },
  {
    id: 'throne_room',
    name: 'Тронный зал',
    bg: '#170a10',
    floor1: '#2a1822',
    floor2: '#1f1119',
    wall: '#9f1239',
    wallTrim: '#f5a623',
    torch: '#fde047',
    torchGlow: 'rgba(245, 166, 35, 0.34)',
    accent: '#fef08a',
    motif: 'throne_room',
  },
];

function getBiomeForWave(waveNumber) {
  const w = Math.max(1, Math.min(TOTAL_WAVES, Math.floor(waveNumber || 1)));
  if (w === TOTAL_WAVES) return BIOMES[11];
  const idx = Math.min(10, Math.floor((w - 1) / 10));
  return BIOMES[idx];
}
