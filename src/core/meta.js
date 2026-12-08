const ACHIEVEMENTS = [
  {
    id: 'deflect_100',
    name: 'Стена из стали',
    desc: 'Отбей 100 шаров щитом',
    reward: 50,
    check: (s) => (s.stats.deflects || 0) >= 100,
  },
  {
    id: 'boss_first',
    name: 'Сокрушитель Стража',
    desc: 'Победи первого босса на 10-й волне',
    reward: 65,
    check: (s) => (s.highestWaveReached || 1) >= 11,
  },
  {
    id: 'boss_flawless',
    name: 'Непробиваемый',
    desc: 'Победи любого босса без урона по щиту',
    reward: 100,
    check: (s) => (s.stats.flawlessBossKills || 0) >= 1,
  },
  {
    id: 'craft_3',
    name: 'Мастер Наковальни',
    desc: 'Скрафти 3 новых щита',
    reward: 120,
    check: (s) => (s.ownedShields || []).length >= 4,
  },
  {
    id: 'minigame_hard',
    name: 'Чемпион Арены',
    desc: 'Выиграй сложного бота в Горячей картошке или Теннисе',
    reward: 90,
    check: (s) => (s.stats.hardMinigameWins || 0) >= 1,
  },
  {
    id: 'wave_50',
    name: 'Тайна Цитадели',
    desc: 'Доберись до 50-й волны',
    reward: 150,
    check: (s) => (s.highestWaveReached || 1) >= 50,
  },
  {
    id: 'queen_slayer',
    name: 'Спаситель Королевства',
    desc: 'Пройди 111-ю волну и спаси Королеву',
    reward: 400,
    check: (s) => Boolean(s.stats.queenDefeated),
  },
];

function createInitialSave() {
  return {
    version: 1,
    playerName: '',
    coins: 0,
    currentWave: 1,
    highestWaveReached: 1,
    equippedShield: 'basic',
    ownedShields: ['basic'],
    shieldWidthLevels: { basic: 1 },
    shieldDurabilityLevels: { basic: 1 },
    shieldAbilityLevels: { basic: 1 },
    materials: {},
    claimedAchievements: [],
    seenDialogues: [],
    discoveredMonsters: [],
    discoveredBalls: [],
    pvpRating: 1000,
    pvpStats: {
      streak: 0,
      bestStreak: 0,
      duel: { w: 0, l: 0 },
      hot_potato: { w: 0, l: 0 },
      tennis: { w: 0, l: 0 },
    },
    stats: {
      deflects: 0,
      kills: 0,
      bossKills: 0,
      flawlessBossKills: 0,
      hardMinigameWins: 0,
      queenDefeated: false,
    },
  };
}

const PVP_RANKS = [
  { name: 'Бронза', min: 0, max: 1100, color: '#cd7f32', icon: '🥉' },
  { name: 'Серебро', min: 1100, max: 1250, color: '#cbd5e1', icon: '🥈' },
  { name: 'Золото', min: 1250, max: 1450, color: '#facc15', icon: '🥇' },
  { name: 'Платина', min: 1450, max: 1700, color: '#38bdf8', icon: '💠' },
  { name: 'Алмаз', min: 1700, max: 2000, color: '#a855f7', icon: '💎' },
  { name: 'Легенда', min: 2000, max: Infinity, color: '#f43f5e', icon: '👑' },
];

function getRankInfo(rating) {
  const r = Math.max(0, Math.round(typeof rating === 'number' ? rating : 1000));
  for (let i = PVP_RANKS.length - 1; i >= 0; i--) {
    if (r >= PVP_RANKS[i].min) {
      const cur = PVP_RANKS[i];
      const next = PVP_RANKS[i + 1] || null;
      return { ...cur, rating: r, next };
    }
  }
  return { ...PVP_RANKS[0], rating: r, next: PVP_RANKS[1] };
}

function calcEloDelta(myRating, oppRating, outcome) {
  const my = typeof myRating === 'number' ? myRating : 1000;
  const opp = typeof oppRating === 'number' ? oppRating : 1000;
  if (outcome === 'leave') return -35;
  const diff = opp - my;
  const expected = 1 / (1 + Math.pow(10, diff / 400));
  if (outcome === 'win') {
    const raw = Math.round(25 + (0.5 - expected) * 30);
    return Math.max(10, Math.min(40, raw));
  }
  const rawLoss = Math.round(20 + (expected - 0.5) * 24);
  return -Math.max(10, Math.min(32, rawLoss));
}

function getDisplayPlayerName(save) {
  const n = save && typeof save.playerName === 'string' ? save.playerName.trim() : '';
  return n || 'Shieldbearer';
}

function areAchievementsUnlocked(save) {
  return (save.highestWaveReached || 1) >= 10;
}

function getEquippedWidthLevel(save) {
  return save.shieldWidthLevels[save.equippedShield] || 1;
}

function getEquippedDurabilityLevel(save) {
  return (save.shieldDurabilityLevels && save.shieldDurabilityLevels[save.equippedShield]) || 1;
}

function getEquippedAbilityLevel(save) {
  return (save.shieldAbilityLevels && save.shieldAbilityLevels[save.equippedShield]) || 1;
}

function upgradeShieldWidth(save) {
  const id = save.equippedShield;
  const currentLvl = save.shieldWidthLevels[id] || 1;
  if (currentLvl >= MAX_WIDTH_LEVEL) {
    return { ok: false, reason: 'max_level' };
  }
  const cost = getWidthUpgradeCost(currentLvl);
  if (save.coins < cost) {
    return { ok: false, reason: 'not_enough_coins', cost };
  }
  save.coins -= cost;
  save.shieldWidthLevels[id] = currentLvl + 1;
  return { ok: true, newLevel: currentLvl + 1, cost };
}

function upgradeShieldDurability(save) {
  const id = save.equippedShield;
  if (!save.shieldDurabilityLevels) save.shieldDurabilityLevels = { basic: 1 };
  const currentLvl = save.shieldDurabilityLevels[id] || 1;
  if (currentLvl >= MAX_DURABILITY_LEVEL) {
    return { ok: false, reason: 'max_level' };
  }
  const cost = getDurabilityUpgradeCost(currentLvl);
  if (save.coins < cost) {
    return { ok: false, reason: 'not_enough_coins', cost };
  }
  save.coins -= cost;
  save.shieldDurabilityLevels[id] = currentLvl + 1;
  return { ok: true, newLevel: currentLvl + 1, cost };
}

function upgradeShieldAbility(save) {
  const id = save.equippedShield;
  if (!save.shieldAbilityLevels) save.shieldAbilityLevels = { basic: 1 };
  const currentLvl = save.shieldAbilityLevels[id] || 1;
  if (currentLvl >= MAX_ABILITY_LEVEL) {
    return { ok: false, reason: 'max_level' };
  }
  const cost = getAbilityUpgradeCost(currentLvl);
  if (save.coins < cost) {
    return { ok: false, reason: 'not_enough_coins', cost };
  }
  save.coins -= cost;
  save.shieldAbilityLevels[id] = currentLvl + 1;
  return { ok: true, newLevel: currentLvl + 1, cost };
}

function craftShield(save, shieldId) {
  const spec = getShieldSpec(shieldId);
  if (!spec) return { ok: false, reason: 'unknown_shield' };
  if (save.ownedShields.includes(shieldId)) return { ok: false, reason: 'already_owned' };
  if (save.coins < spec.craftCostCoins) return { ok: false, reason: 'not_enough_coins' };
  if (spec.craftMaterial) {
    const have = save.materials[spec.craftMaterial] || 0;
    if (have < 1) return { ok: false, reason: 'missing_material' };
    save.materials[spec.craftMaterial] = have - 1;
  }
  save.coins -= spec.craftCostCoins;
  save.ownedShields.push(shieldId);
  // Levels ALWAYS start at 1 for a newly crafted shield
  save.shieldWidthLevels[shieldId] = 1;
  if (!save.shieldDurabilityLevels) save.shieldDurabilityLevels = { basic: 1 };
  if (!save.shieldAbilityLevels) save.shieldAbilityLevels = { basic: 1 };
  save.shieldDurabilityLevels[shieldId] = 1;
  save.shieldAbilityLevels[shieldId] = 1;
  save.equippedShield = shieldId;
  return { ok: true, shieldId };
}

function equipShield(save, shieldId) {
  if (!save.ownedShields.includes(shieldId)) {
    return { ok: false, reason: 'not_owned' };
  }
  save.equippedShield = shieldId;
  if (!save.shieldWidthLevels[shieldId]) {
    save.shieldWidthLevels[shieldId] = 1;
  }
  return { ok: true, shieldId };
}

function claimAchievement(save, achievementId) {
  if (!areAchievementsUnlocked(save)) return { ok: false, reason: 'locked' };
  if (save.claimedAchievements.includes(achievementId)) return { ok: false, reason: 'already_claimed' };
  const ach = ACHIEVEMENTS.find((a) => a.id === achievementId);
  if (!ach) return { ok: false, reason: 'unknown' };
  if (!ach.check(save)) return { ok: false, reason: 'not_completed' };
  save.claimedAchievements.push(achievementId);
  save.coins += ach.reward;
  return { ok: true, reward: ach.reward };
}

function serializeSave(save) {
  return JSON.stringify(save);
}

function deserializeSave(raw) {
  const base = createInitialSave();
  if (!raw || typeof raw !== 'string') return base;
  try {
    const parsed = JSON.parse(raw);
    return {
      ...base,
      ...parsed,
      shieldWidthLevels: { ...base.shieldWidthLevels, ...(parsed.shieldWidthLevels || {}) },
      shieldDurabilityLevels: { ...base.shieldDurabilityLevels, ...(parsed.shieldDurabilityLevels || {}) },
      shieldAbilityLevels: { ...base.shieldAbilityLevels, ...(parsed.shieldAbilityLevels || {}) },
      materials: { ...(parsed.materials || {}) },
      ownedShields: Array.isArray(parsed.ownedShields) && parsed.ownedShields.length > 0 ? parsed.ownedShields : ['basic'],
      claimedAchievements: Array.isArray(parsed.claimedAchievements) ? parsed.claimedAchievements : [],
      seenDialogues: Array.isArray(parsed.seenDialogues) ? parsed.seenDialogues : [],
      discoveredMonsters: Array.isArray(parsed.discoveredMonsters) ? parsed.discoveredMonsters : [],
      discoveredBalls: Array.isArray(parsed.discoveredBalls) ? parsed.discoveredBalls : [],
      playerName: typeof parsed.playerName === 'string' ? parsed.playerName.trim().slice(0, 18) : '',
      pvpRating: typeof parsed.pvpRating === 'number' ? Math.max(0, Math.round(parsed.pvpRating)) : 1000,
      pvpStats: {
        streak: (parsed.pvpStats && parsed.pvpStats.streak) || 0,
        bestStreak: (parsed.pvpStats && parsed.pvpStats.bestStreak) || 0,
        duel: { w: (parsed.pvpStats && parsed.pvpStats.duel && parsed.pvpStats.duel.w) || 0, l: (parsed.pvpStats && parsed.pvpStats.duel && parsed.pvpStats.duel.l) || 0 },
        hot_potato: { w: (parsed.pvpStats && parsed.pvpStats.hot_potato && parsed.pvpStats.hot_potato.w) || 0, l: (parsed.pvpStats && parsed.pvpStats.hot_potato && parsed.pvpStats.hot_potato.l) || 0 },
        tennis: { w: (parsed.pvpStats && parsed.pvpStats.tennis && parsed.pvpStats.tennis.w) || 0, l: (parsed.pvpStats && parsed.pvpStats.tennis && parsed.pvpStats.tennis.l) || 0 },
      },
      stats: { ...base.stats, ...(parsed.stats || {}) },
    };
  } catch (_) {
    return base;
  }
}

function hasSeenDialogue(save, waveNumber) {
  return Array.isArray(save.seenDialogues) && save.seenDialogues.includes(waveNumber);
}

function markDialogueSeen(save, waveNumber) {
  if (!Array.isArray(save.seenDialogues)) save.seenDialogues = [];
  if (!save.seenDialogues.includes(waveNumber)) {
    save.seenDialogues.push(waveNumber);
  }
}

function isMonsterDiscovered(save, monsterId) {
  return Boolean(save && Array.isArray(save.discoveredMonsters) && save.discoveredMonsters.includes(monsterId));
}

function isBallDiscovered(save, ballId) {
  return Boolean(save && Array.isArray(save.discoveredBalls) && save.discoveredBalls.includes(ballId));
}

function markMonsterDiscovered(save, monsterId) {
  if (!save || !monsterId) return false;
  if (!Array.isArray(save.discoveredMonsters)) save.discoveredMonsters = [];
  if (save.discoveredMonsters.includes(monsterId)) return false;
  save.discoveredMonsters.push(monsterId);
  return true;
}

function markBallDiscovered(save, ballId) {
  if (!save || !ballId) return false;
  if (!Array.isArray(save.discoveredBalls)) save.discoveredBalls = [];
  if (save.discoveredBalls.includes(ballId)) return false;
  save.discoveredBalls.push(ballId);
  return true;
}

function encodeBase64Utf8(str) {
  if (typeof Buffer !== 'undefined') return Buffer.from(str, 'utf8').toString('base64');
  return btoa(unescape(encodeURIComponent(str)));
}

function decodeBase64Utf8(b64) {
  if (typeof Buffer !== 'undefined') return Buffer.from(b64, 'base64').toString('utf8');
  return decodeURIComponent(escape(atob(b64)));
}

function encodeSaveCode(save) {
  return 'TLS1:' + encodeBase64Utf8(serializeSave(save));
}

function decodeSaveCode(code) {
  if (!code || typeof code !== 'string') return { ok: false, reason: 'empty' };
  const trimmed = code.trim();
  try {
    let jsonStr = trimmed;
    if (trimmed.startsWith('TLS1:')) {
      const clean = trimmed.slice(5).replace(/\s+/g, '');
      const pad = clean + '='.repeat((4 - (clean.length % 4)) % 4);
      jsonStr = decodeBase64Utf8(pad);
    } else if (!trimmed.startsWith('{')) {
      const clean = trimmed.replace(/\s+/g, '');
      const pad = clean + '='.repeat((4 - (clean.length % 4)) % 4);
      jsonStr = decodeBase64Utf8(pad);
    }
    const parsed = JSON.parse(jsonStr);
    if (!parsed || typeof parsed !== 'object' || typeof parsed.currentWave !== 'number') {
      return { ok: false, reason: 'invalid_format' };
    }
    return { ok: true, save: deserializeSave(jsonStr) };
  } catch (_) {
    return { ok: false, reason: 'parse_error' };
  }
}
