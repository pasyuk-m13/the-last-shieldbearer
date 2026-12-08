const BASE_DURABILITY = 5;
const BASE_SHIELD_ARC_DEG = 56;
const MAX_SHIELD_ARC_DEG = 180;
const MAX_WIDTH_LEVEL = 28;
const MAX_DURABILITY_LEVEL = 100;
const MAX_ABILITY_LEVEL = 100;

const SHIELDS = {
  basic: {
    id: 'basic',
    name: 'Обычный щит',
    color: '#94a3b8',
    trim: '#e2e8f0',
    maxDurability: BASE_DURABILITY,
    speedMult: 1.0,
    dodgeChance: 0,
    summonIntervalSec: 0,
    summonCount: 0,
    slowAuraRadius: 0,
    slowAuraFactor: 1.0,
    extraLives: 0,
    craftCostCoins: 0,
    craftMaterial: null,
    unlockWave: 1,
    desc: 'Надёжный стальной щит без способностей. Прочность 5.',
  },
  cerberus: {
    id: 'cerberus',
    name: 'Щит Цербера',
    color: '#dc2626',
    trim: '#fb923c',
    maxDurability: BASE_DURABILITY * 2,
    speedMult: 1.0,
    dodgeChance: 0,
    summonIntervalSec: 0,
    summonCount: 0,
    slowAuraRadius: 0,
    slowAuraFactor: 1.0,
    extraLives: 0,
    craftCostCoins: 120,
    craftMaterial: 'fang_cerberus',
    materialName: 'Клык Цербера',
    unlockWave: 10,
    desc: 'В 2 раза прочнее обычного (10). Держит удары больших и золотых шаров.',
  },
  assassin: {
    id: 'assassin',
    name: 'Щит Ассасина',
    color: '#7c3aed',
    trim: '#c4b5fd',
    maxDurability: 6,
    speedMult: 1.5,
    dodgeChance: 0.05,
    summonIntervalSec: 0,
    summonCount: 0,
    slowAuraRadius: 0,
    slowAuraFactor: 1.0,
    extraLives: 0,
    craftCostCoins: 280,
    craftMaterial: 'shadow_silk',
    materialName: 'Теневой шёлк',
    unlockWave: 30,
    desc: 'Скорость игрока x1.5 и 5% шанс уклониться от попадания в тело.',
  },
  skibidi: {
    id: 'skibidi',
    name: 'Щит Скибиди',
    color: '#f8fafc',
    trim: '#f5a623',
    maxDurability: 8,
    speedMult: 1.0,
    dodgeChance: 0,
    summonIntervalSec: 20,
    summonCount: 3,
    slowAuraRadius: 0,
    slowAuraFactor: 1.0,
    extraLives: 0,
    craftCostCoins: 450,
    craftMaterial: 'porcelain_relic',
    materialName: 'Фарфоровая реликвия',
    unlockWave: 50,
    desc: 'Пасхалка: каждые 20 сек призывает 3 скибиди-туалетов, атакующих босса.',
  },
  chronos: {
    id: 'chronos',
    name: 'Щит Хроноса',
    color: '#06b6d4',
    trim: '#a5f3fc',
    maxDurability: BASE_DURABILITY * 3,
    speedMult: 1.0,
    dodgeChance: 0,
    summonIntervalSec: 0,
    summonCount: 0,
    slowAuraRadius: 52,
    slowAuraFactor: 0.8,
    extraLives: 0,
    craftCostCoins: 700,
    craftMaterial: 'chronos_sand',
    materialName: 'Песок Хроноса',
    unlockWave: 70,
    desc: 'Прочность x3 (15) и аура, замедляющая вражеские шары и мобов рядом на 20%.',
  },
  god: {
    id: 'god',
    name: 'Щит Бога',
    color: '#f5a623',
    trim: '#fef08a',
    maxDurability: BASE_DURABILITY * 5,
    speedMult: 2.0,
    dodgeChance: 0,
    summonIntervalSec: 0,
    summonCount: 0,
    slowAuraRadius: 0,
    slowAuraFactor: 1.0,
    extraLives: 1,
    craftCostCoins: 1200,
    craftMaterial: 'divine_core',
    materialName: 'Божественное ядро',
    unlockWave: 90,
    desc: 'Прочность x5 (25), скорость x2 и +1 дополнительная жизнь на волну.',
  },
};

const SHIELD_ORDER = ['basic', 'cerberus', 'assassin', 'skibidi', 'chronos', 'god'];

function getShieldSpec(id) {
  return SHIELDS[id] || null;
}

function getWidthStep(currentLevel) {
  const k = Math.max(1, Math.floor(currentLevel || 1));
  return Number((1.5 + Math.floor((k - 1) / 3) * 0.5).toFixed(1));
}

function getShieldArcDegrees(widthLevel) {
  const lvl = Math.max(1, Math.floor(widthLevel || 1));
  if (lvl >= MAX_WIDTH_LEVEL) return MAX_SHIELD_ARC_DEG;
  let deg = BASE_SHIELD_ARC_DEG;
  for (let k = 1; k < lvl; k++) {
    deg += getWidthStep(k);
  }
  return Number(Math.min(MAX_SHIELD_ARC_DEG, deg).toFixed(1));
}

function getShieldArcRadians(widthLevel) {
  return (getShieldArcDegrees(widthLevel) * Math.PI) / 180;
}

function getDurabilityStep(currentLevel) {
  const k = Math.max(1, Math.min(MAX_DURABILITY_LEVEL - 1, Math.floor(currentLevel || 1)));
  return Number((0.5 + Math.floor((k - 1) / 3) * 0.5).toFixed(1));
}

function getTotalDurabilityBonus(durLevel) {
  const lvl = Math.max(1, Math.min(MAX_DURABILITY_LEVEL, Math.floor(durLevel || 1)));
  let total = 0;
  for (let k = 1; k < lvl; k++) {
    total += getDurabilityStep(k);
  }
  return Number(total.toFixed(1));
}

const _ABILITY_TOTAL_WEIGHT = (() => {
  let sum = 0;
  for (let k = 1; k < MAX_ABILITY_LEVEL; k++) {
    sum += 1 + Math.floor((k - 1) / 3) * 0.5;
  }
  return sum;
})();

function getAbilityProgress(abilLevel) {
  const lvl = Math.max(1, Math.min(MAX_ABILITY_LEVEL, Math.floor(abilLevel || 1)));
  if (lvl <= 1) return 0;
  if (lvl >= MAX_ABILITY_LEVEL) return 1;
  let sum = 0;
  for (let k = 1; k < lvl; k++) {
    sum += 1 + Math.floor((k - 1) / 3) * 0.5;
  }
  return sum / _ABILITY_TOTAL_WEIGHT;
}

function getWidthUpgradeCost(currentLevel) {
  const lvl = Math.max(1, Math.floor(currentLevel || 1));
  return Math.round(4 + (lvl - 1) * 1.6 + Math.pow(lvl - 1, 1.55) * 0.3);
}

function getDurabilityUpgradeCost(currentLevel) {
  const lvl = Math.max(1, Math.floor(currentLevel || 1));
  return Math.round(3 + (lvl - 1) * 1.4 + Math.pow(lvl - 1, 1.55) * 0.25);
}

function getAbilityUpgradeCost(currentLevel) {
  const lvl = Math.max(1, Math.floor(currentLevel || 1));
  return Math.round(6 + (lvl - 1) * 2.0 + Math.pow(lvl - 1, 1.6) * 0.35);
}

function getEffectiveShieldStats(shieldId, durLevel, abilLevel) {
  const base = getShieldSpec(shieldId) || SHIELDS.basic;
  const dLvl = Math.max(1, Math.min(MAX_DURABILITY_LEVEL, Math.floor(durLevel || 1)));
  const aLvl = Math.max(1, Math.min(MAX_ABILITY_LEVEL, Math.floor(abilLevel || 1)));
  const aProg = getAbilityProgress(aLvl);

  let maxDurability = Number((base.maxDurability + getTotalDurabilityBonus(dLvl)).toFixed(1));
  let speedMult = base.speedMult;
  let dodgeChance = base.dodgeChance;
  let summonIntervalSec = base.summonIntervalSec;
  let slowAuraRadius = base.slowAuraRadius;
  let slowAuraFactor = base.slowAuraFactor;
  let extraLives = base.extraLives;
  let critChance = 0;
  let abilitySummary = '';

  if (base.id === 'basic') {
    critChance = Number((aProg * 0.5).toFixed(4));
    abilitySummary = `Крит-отбивание x2: ${(critChance * 100).toFixed(1)}%`;
  } else if (base.id === 'cerberus') {
    const bonusDur = Number((aProg * 40).toFixed(1));
    maxDurability = Number((maxDurability + bonusDur).toFixed(1));
    critChance = Number((aProg * 0.4).toFixed(4));
    abilitySummary = `Огненный отпор: +${bonusDur} пр., крит ${(critChance * 100).toFixed(1)}%`;
  } else if (base.id === 'assassin') {
    dodgeChance = Number(Math.min(0.35, base.dodgeChance + aProg * 0.3).toFixed(4));
    speedMult = Number((base.speedMult + aProg * 0.6).toFixed(3));
    abilitySummary = `Уворот: ${(dodgeChance * 100).toFixed(1)}%, скорость x${speedMult.toFixed(2)}`;
  } else if (base.id === 'skibidi') {
    summonIntervalSec = Number(Math.max(8, base.summonIntervalSec - aProg * 12).toFixed(1));
    abilitySummary = `Призыв x3 каждые ${summonIntervalSec} с`;
  } else if (base.id === 'chronos') {
    slowAuraFactor = Number(Math.max(0.4, base.slowAuraFactor - aProg * 0.4).toFixed(4));
    slowAuraRadius = base.slowAuraRadius;
    abilitySummary = `Замедление врагов и шаров: ${((1 - slowAuraFactor) * 100).toFixed(1)}%`;
  } else if (base.id === 'god') {
    extraLives = base.extraLives + (aLvl >= 50 ? 1 : 0) + (aLvl >= 100 ? 1 : 0);
    speedMult = Number((base.speedMult + aProg * 0.8).toFixed(3));
    critChance = Number((aProg * 0.5).toFixed(4));
    abilitySummary = `+${extraLives} жизн., крит ${(critChance * 100).toFixed(1)}%, ск. x${speedMult.toFixed(2)}`;
  }

  return {
    ...base,
    maxDurability,
    speedMult,
    dodgeChance,
    summonIntervalSec,
    slowAuraRadius,
    slowAuraFactor,
    extraLives,
    critChance,
    abilitySummary,
  };
}
