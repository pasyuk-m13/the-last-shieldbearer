const MONSTER_TYPES = {
  imp: {
    id: 'imp',
    name: 'Рогатый бес',
    unlockWave: 1,
    behavior: 'roam',
    speed: 24,
    hpMult: 1.0,
    radius: 8,
    fireIntervalMult: 1.0,
    burstCount: 1,
    preferredBall: null,
    color: '#991b1b',
    accent: '#fca5a5',
    eyeColor: '#facc15',
  },
  chaser_hound: {
    id: 'chaser_hound',
    name: 'Адский пёс',
    unlockWave: 1,
    behavior: 'chase',
    speed: 22,
    hpMult: 0.75,
    radius: 8,
    fireIntervalMult: 1.3,
    burstCount: 1,
    preferredBall: 'fast',
    color: '#b91c1c',
    accent: '#fb923c',
    eyeColor: '#fef08a',
  },
  coward_goblin: {
    id: 'coward_goblin',
    name: 'Гоблин-трус',
    unlockWave: 2,
    behavior: 'flee',
    speed: 27,
    hpMult: 0.9,
    radius: 7,
    fireIntervalMult: 0.92,
    burstCount: 1,
    preferredBall: 'normal_gold',
    color: '#3f6212',
    accent: '#bef264',
    eyeColor: '#fde047',
  },
  cyclops: {
    id: 'cyclops',
    name: 'Щупальцевый циклоп',
    unlockWave: 3,
    behavior: 'orbit',
    speed: 36,
    hpMult: 1.1,
    radius: 8,
    fireIntervalMult: 1.0,
    burstCount: 1,
    preferredBall: null,
    color: '#166534',
    accent: '#86efac',
    eyeColor: '#fb923c',
  },
  bat_fiend: {
    id: 'bat_fiend',
    name: 'Крылатый нетопырь',
    unlockWave: 5,
    behavior: 'swoop',
    speed: 46,
    hpMult: 0.9,
    radius: 7,
    fireIntervalMult: 0.95,
    burstCount: 1,
    preferredBall: 'fast',
    color: '#581c87',
    accent: '#d8b4fe',
    eyeColor: '#f43f5e',
  },
  golem: {
    id: 'golem',
    name: 'Каменный голем',
    unlockWave: 8,
    behavior: 'chase',
    speed: 8,
    hpMult: 1.15,
    radius: 10,
    fireIntervalMult: 1.4,
    burstCount: 1,
    preferredBall: 'big',
    color: '#475569',
    accent: '#f59e0b',
    eyeColor: '#fbbf24',
  },
  phantom: {
    id: 'phantom',
    name: 'Призрак-телепорт',
    unlockWave: 14,
    behavior: 'teleport',
    speed: 20,
    hpMult: 1.0,
    radius: 8,
    fireIntervalMult: 1.0,
    burstCount: 1,
    preferredBall: 'invisible_normal',
    color: '#4c1d95',
    accent: '#c4b5fd',
    eyeColor: '#38bdf8',
  },
  bomber_slime: {
    id: 'bomber_slime',
    name: 'Взрывной слизень',
    unlockWave: 18,
    behavior: 'roam',
    speed: 28,
    hpMult: 1.15,
    radius: 8,
    fireIntervalMult: 1.2,
    burstCount: 1,
    preferredBall: 'red_bomb',
    color: '#c2410c',
    accent: '#fdba74',
    eyeColor: '#fef08a',
  },
  plague_mage: {
    id: 'plague_mage',
    name: 'Чумной жрец',
    unlockWave: 24,
    behavior: 'flee',
    speed: 30,
    hpMult: 1.0,
    radius: 8,
    fireIntervalMult: 1.1,
    burstCount: 1,
    preferredBall: 'poison',
    color: '#065f46',
    accent: '#34d399',
    eyeColor: '#a7f3d0',
  },
  mirror_wisp: {
    id: 'mirror_wisp',
    name: 'Сфера-призма',
    unlockWave: 32,
    behavior: 'orbit',
    speed: 38,
    hpMult: 1.05,
    radius: 7,
    fireIntervalMult: 1.15,
    burstCount: 2,
    preferredBall: 'unbreakable_blue',
    color: '#0284c7',
    accent: '#7dd3fc',
    eyeColor: '#ffffff',
  },
  skeleton_archer: {
    id: 'skeleton_archer',
    name: 'Скелет-лучник',
    unlockWave: 12,
    behavior: 'flee',
    speed: 26,
    hpMult: 0.9,
    radius: 7,
    fireIntervalMult: 0.9,
    burstCount: 1,
    preferredBall: 'fast',
    color: '#cbd5e1',
    accent: '#f8fafc',
    eyeColor: '#ef4444',
  },
  frost_wraith: {
    id: 'frost_wraith',
    name: 'Ледяной дух',
    unlockWave: 28,
    behavior: 'orbit',
    speed: 28,
    hpMult: 1.05,
    radius: 8,
    fireIntervalMult: 1.05,
    burstCount: 1,
    preferredBall: 'unbreakable_blue',
    color: '#0ea5e9',
    accent: '#e0f2fe',
    eyeColor: '#ffffff',
  },
  lava_beetle: {
    id: 'lava_beetle',
    name: 'Лавовый жук',
    unlockWave: 40,
    behavior: 'swoop',
    speed: 36,
    hpMult: 1.25,
    radius: 9,
    fireIntervalMult: 1.15,
    burstCount: 1,
    preferredBall: 'red_bomb',
    color: '#7c2d12',
    accent: '#f97316',
    eyeColor: '#fef08a',
  },
  shadow_assassin: {
    id: 'shadow_assassin',
    name: 'Теневой убийца',
    unlockWave: 50,
    behavior: 'teleport',
    speed: 30,
    hpMult: 1.0,
    radius: 7,
    fireIntervalMult: 0.92,
    burstCount: 1,
    preferredBall: 'invisible_fast',
    color: '#1e1b4b',
    accent: '#a855f7',
    eyeColor: '#f43f5e',
  },
  gold_mimic: {
    id: 'gold_mimic',
    name: 'Золотой мимик',
    unlockWave: 60,
    behavior: 'chase',
    speed: 18,
    hpMult: 0.95,
    radius: 9,
    fireIntervalMult: 1.3,
    burstCount: 1,
    preferredBall: 'big_gold',
    color: '#b45309',
    accent: '#facc15',
    eyeColor: '#ffffff',
  },
  necromancer: {
    id: 'necromancer',
    name: 'Некромант',
    unlockWave: 70,
    behavior: 'flee',
    speed: 24,
    hpMult: 1.15,
    radius: 8,
    fireIntervalMult: 1.2,
    burstCount: 2,
    preferredBall: 'poison',
    color: '#3f0f2e',
    accent: '#f472b6',
    eyeColor: '#4ade80',
  },
  void_eye: {
    id: 'void_eye',
    name: 'Око Бездны',
    unlockWave: 80,
    behavior: 'orbit',
    speed: 32,
    hpMult: 1.25,
    radius: 9,
    fireIntervalMult: 1.18,
    burstCount: 2,
    preferredBall: 'unbreakable_gold',
    color: '#312e81',
    accent: '#f5a623',
    eyeColor: '#ff2a55',
  },
  royal_sentinel: {
    id: 'royal_sentinel',
    name: 'Тёмный страж Цитадели',
    unlockWave: 90,
    behavior: 'chase',
    speed: 18,
    hpMult: 1.05,
    radius: 10,
    fireIntervalMult: 1.35,
    burstCount: 2,
    preferredBall: 'secret',
    color: '#18181b',
    accent: '#f5a623',
    eyeColor: '#e84855',
  },
  zombie_brute: {
    id: 'zombie_brute',
    name: 'Тупой зомби-громила',
    unlockWave: 4,
    behavior: 'chase',
    speed: 16,
    hpMult: 0.9,
    radius: 9,
    fireIntervalMult: 1.4,
    burstCount: 1,
    preferredBall: 'big',
    color: '#3f6212',
    accent: '#84cc16',
    eyeColor: '#fef08a',
  },
  panic_rat: {
    id: 'panic_rat',
    name: 'Паникующая крыса',
    unlockWave: 6,
    behavior: 'flee',
    speed: 38,
    hpMult: 0.75,
    radius: 6,
    fireIntervalMult: 1.05,
    burstCount: 1,
    preferredBall: 'normal',
    color: '#52525b',
    accent: '#d4d4d8',
    eyeColor: '#ef4444',
  },
  clockwork_sniper: {
    id: 'clockwork_sniper',
    name: 'Заводной снайпер',
    unlockWave: 16,
    behavior: 'flee',
    speed: 24,
    hpMult: 1.0,
    radius: 8,
    fireIntervalMult: 1.0,
    burstCount: 1,
    preferredBall: 'fast_gold',
    color: '#92400e',
    accent: '#fbbf24',
    eyeColor: '#38bdf8',
  },
  berserk_boar: {
    id: 'berserk_boar',
    name: 'Бешеный кабан',
    unlockWave: 22,
    behavior: 'chase',
    speed: 22,
    hpMult: 0.85,
    radius: 9,
    fireIntervalMult: 1.45,
    burstCount: 1,
    preferredBall: 'big',
    color: '#78350f',
    accent: '#fcd34d',
    eyeColor: '#ff2a55',
  },
  rune_scholar: {
    id: 'rune_scholar',
    name: 'Маг-рикошетчик',
    unlockWave: 36,
    behavior: 'orbit',
    speed: 26,
    hpMult: 1.05,
    radius: 8,
    fireIntervalMult: 1.05,
    burstCount: 1,
    preferredBall: 'unbreakable_blue',
    color: '#3730a3',
    accent: '#818cf8',
    eyeColor: '#7dd3fc',
  },
  crystal_duelist: {
    id: 'crystal_duelist',
    name: 'Кристальный дуэлянт',
    unlockWave: 64,
    behavior: 'swoop',
    speed: 36,
    hpMult: 1.15,
    radius: 8,
    fireIntervalMult: 1.05,
    burstCount: 2,
    preferredBall: 'fast_gold',
    color: '#0e7490',
    accent: '#f472b6',
    eyeColor: '#ffffff',
  },
  storm_elemental: {
    id: 'storm_elemental',
    name: 'Элементаль бури',
    unlockWave: 15,
    behavior: 'orbit',
    attackPattern: 'zigzag_burst',
    speed: 30,
    hpMult: 1.05,
    radius: 8,
    fireIntervalMult: 1.0,
    burstCount: 2,
    preferredBall: 'zigzag',
    color: '#ca8a04',
    accent: '#fef08a',
    eyeColor: '#38bdf8',
  },
  blood_bat_lord: {
    id: 'blood_bat_lord',
    name: 'Кровавый вампир',
    unlockWave: 34,
    behavior: 'swoop',
    attackPattern: 'vampire_twin',
    speed: 36,
    hpMult: 1.15,
    radius: 8,
    fireIntervalMult: 1.05,
    burstCount: 2,
    preferredBall: 'vampire',
    color: '#881337',
    accent: '#fda4af',
    eyeColor: '#fef08a',
  },
  nova_turret: {
    id: 'nova_turret',
    name: 'Рунический обелиск',
    unlockWave: 44,
    behavior: 'roam',
    attackPattern: 'ring_nova',
    speed: 19,
    hpMult: 1.35,
    radius: 9,
    fireIntervalMult: 1.35,
    burstCount: 6,
    preferredBall: 'cluster',
    color: '#0f766e',
    accent: '#5eead4',
    eyeColor: '#fef08a',
  },
  homing_witch: {
    id: 'homing_witch',
    name: 'Ведьма-искательница',
    unlockWave: 54,
    behavior: 'flee',
    attackPattern: 'homing_orb',
    speed: 26,
    hpMult: 1.05,
    radius: 8,
    fireIntervalMult: 1.12,
    burstCount: 1,
    preferredBall: 'homing',
    color: '#701a75',
    accent: '#f0abfc',
    eyeColor: '#fde047',
  },
  shield_knight: {
    id: 'shield_knight',
    name: 'Бронированный рыцарь',
    unlockWave: 13,
    behavior: 'chase',
    hasFrontArmor: true,
    speed: 18,
    hpMult: 1.1,
    radius: 9,
    fireIntervalMult: 1.25,
    burstCount: 1,
    preferredBall: 'pierce',
    color: '#334155',
    accent: '#e2e8f0',
    eyeColor: '#38bdf8',
  },
  healer_acolyte: {
    id: 'healer_acolyte',
    name: 'Тёмный лекарь',
    unlockWave: 19,
    behavior: 'flee',
    healsAllies: true,
    speed: 24,
    hpMult: 0.95,
    radius: 8,
    fireIntervalMult: 1.2,
    burstCount: 1,
    preferredBall: 'splitter_mini',
    color: '#14532d',
    accent: '#4ade80',
    eyeColor: '#fef08a',
  },
  gravity_mage: {
    id: 'gravity_mage',
    name: 'Маг Гравитации',
    unlockWave: 38,
    behavior: 'orbit',
    attackPattern: 'gravity_well',
    speed: 25,
    hpMult: 1.1,
    radius: 8,
    fireIntervalMult: 1.15,
    burstCount: 1,
    preferredBall: 'gravity',
    color: '#312e81',
    accent: '#818cf8',
    eyeColor: '#e0e7ff',
  },
  splitter_slime: {
    id: 'splitter_slime',
    name: 'Делящийся слизень',
    unlockWave: 46,
    behavior: 'roam',
    splitsOnDeath: true,
    speed: 22,
    hpMult: 1.15,
    radius: 9,
    fireIntervalMult: 1.2,
    burstCount: 1,
    preferredBall: 'splitter_mini',
    color: '#0e7490',
    accent: '#67e8f9',
    eyeColor: '#ffffff',
  },
};

function getMonsterSpec(id) {
  return MONSTER_TYPES[id] || null;
}

function getMonsterPoolForWave(wave) {
  const w = Math.max(1, Math.floor(wave || 1));
  return Object.values(MONSTER_TYPES).filter((m) => m.unlockWave <= w);
}

function stepMonsterAI(e, player, arena, dt) {
  const spd = e.speed || 34;
  const dx = player.x - e.x;
  const dy = player.y - e.y;
  const dist = Math.hypot(dx, dy) || 1;
  e.aiTimer = (e.aiTimer || 0) - dt;
  let teleported = false;

  if (e.behavior === 'chase') {
    e.vx = (dx / dist) * spd;
    e.vy = (dy / dist) * spd;
  } else if (e.behavior === 'flee') {
    if (dist < 105) {
      e.vx = -(dx / dist) * spd;
      e.vy = -(dy / dist) * spd;
    } else if (e.aiTimer <= 0) {
      e.aiTimer = 1.1 + Math.random() * 1.0;
      const ang = Math.atan2(dy, dx) + (Math.random() > 0.5 ? Math.PI / 2 : -Math.PI / 2);
      e.vx = Math.cos(ang) * spd * 0.7;
      e.vy = Math.sin(ang) * spd * 0.7;
    }
  } else if (e.behavior === 'orbit') {
    const dir = e.orbitDir || 1;
    const tx = (-dy / dist) * dir;
    const ty = (dx / dist) * dir;
    const radial = dist > 92 ? 0.45 : (dist < 56 ? -0.45 : 0);
    const vx = tx + (dx / dist) * radial;
    const vy = ty + (dy / dist) * radial;
    const l = Math.hypot(vx, vy) || 1;
    e.vx = (vx / l) * spd;
    e.vy = (vy / l) * spd;
  } else if (e.behavior === 'swoop') {
    if (e.aiTimer <= 0) {
      e.aiTimer = 1.4 + Math.random() * 0.9;
      const ang = Math.atan2(dy, dx) + (Math.random() - 0.5) * 1.1;
      e.vx = Math.cos(ang) * spd;
      e.vy = Math.sin(ang) * spd;
    } else {
      e.vx *= Math.pow(0.45, dt);
      e.vy *= Math.pow(0.45, dt);
    }
  } else if (e.behavior === 'teleport') {
    if (e.aiTimer <= 0) {
      e.aiTimer = 3.0 + Math.random() * 1.5;
      const pad = e.r + 14;
      let nx = arena.left + pad + Math.random() * (arena.right - arena.left - pad * 2);
      let ny = arena.top + pad + Math.random() * (arena.bottom - arena.top - pad * 2);
      // Avoid teleporting directly on top of player
      if (Math.hypot(nx - player.x, ny - player.y) < 48) {
        nx = player.x < (arena.left + arena.right) / 2 ? arena.right - pad : arena.left + pad;
      }
      e.x = nx;
      e.y = ny;
      teleported = true;
    } else if (Math.hypot(e.vx, e.vy) < 4) {
      const a = Math.random() * Math.PI * 2;
      e.vx = Math.cos(a) * spd * 0.6;
      e.vy = Math.sin(a) * spd * 0.6;
    }
  } else {
    // 'roam' — wanders around the entire map changing directions periodically
    if (e.aiTimer <= 0 || Math.hypot(e.vx, e.vy) < 4) {
      e.aiTimer = 1.2 + Math.random() * 1.4;
      const ang = Math.random() * Math.PI * 2;
      e.vx = Math.cos(ang) * spd;
      e.vy = Math.sin(ang) * spd;
    }
  }

  e.x += e.vx * dt;
  e.y += e.vy * dt;

  const minX = arena.left + e.r + 6;
  const maxX = arena.right - e.r - 6;
  const minY = arena.top + e.r + 6;
  const maxY = arena.bottom - e.r - 6;

  if (e.x < minX) { e.x = minX; e.vx = Math.abs(e.vx); }
  else if (e.x > maxX) { e.x = maxX; e.vx = -Math.abs(e.vx); }
  if (e.y < minY) { e.y = minY; e.vy = Math.abs(e.vy); }
  else if (e.y > maxY) { e.y = maxY; e.vy = -Math.abs(e.vy); }

  return { teleported };
}
