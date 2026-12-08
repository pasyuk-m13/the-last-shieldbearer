const _getBallSpec = getBallSpec;
function normalizeAngle(a) {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

function isPointInShieldArc(px, py, aimAngle, arcRadians, shieldRadius, bx, by, ballRadius) {
  const dx = bx - px;
  const dy = by - py;
  const dist = Math.hypot(dx, dy);
  const inner = Math.max(4, shieldRadius - 5 - ballRadius);
  const outer = shieldRadius + 5 + ballRadius;
  if (dist < inner || dist > outer) return false;
  const angleToBall = Math.atan2(dy, dx);
  const diff = Math.abs(normalizeAngle(angleToBall - aimAngle));
  const angularSlack = Math.atan2(ballRadius + 1, Math.max(6, dist));
  return diff <= arcRadians * 0.5 + angularSlack;
}

function createBall(typeId, x, y, vx, vy, isDeflected) {
  const spec = _getBallSpec(typeId) || _getBallSpec('normal');
  return {
    typeId: spec.id,
    spec,
    x,
    y,
    vx,
    vy,
    baseSpeed: Math.hypot(vx, vy) || 80,
    boostTimer: 0,
    boostDuration: 0.42,
    boostStartSpeed: Math.hypot(vx, vy) || 80,
    boostMult: 1.0,
    radius: spec.radius,
    bouncesLeft: 3,
    wallBounceCooldown: 0,
    age: 0,
    fuseLeft: spec.isBomb ? spec.bombFuseSec : 0,
    isDeflected: Boolean(isDeflected),
    deflectCooldown: 0,
    alive: true,
    exploded: false,
  };
}

function deflectBall(ball, px, py, cursorX, cursorY, shieldState) {
  const wasDeflected = Boolean(ball.isDeflected);
  const normalSpeed = ball.baseSpeed || Math.hypot(ball.vx, ball.vy) || 80;
  ball.baseSpeed = normalSpeed;
  let dx = cursorX - px;
  let dy = cursorY - py;
  let len = Math.hypot(dx, dy);
  if (len < 1e-4) {
    dx = Math.cos(0);
    dy = Math.sin(0);
    len = 1;
  }
  const baseAngle = Math.atan2(dy, dx);
  const boostMult = 2.4;
  const boostDuration = 0.42;
  const boostedSpeed = Math.min(360, Math.max(220, normalSpeed * boostMult));

  ball.vx = Math.cos(baseAngle) * boostedSpeed;
  ball.vy = Math.sin(baseAngle) * boostedSpeed;
  ball.boostMult = boostMult;
  ball.boostStartSpeed = boostedSpeed;
  ball.boostDuration = boostDuration;
  ball.boostTimer = boostDuration;
  ball.isDeflected = true;
  ball.bouncesLeft = (typeof ball.bouncesLeft === 'number' ? ball.bouncesLeft : 3) - 1;
  ball.deflectCooldown = 0.24;

  const spawnedBalls = [];
  if (!wasDeflected && ball.spec.splitsOnDeflect && ball.spec.splitsOnDeflect > 1) {
    const spread = ball.spec.splitsOnDeflect === 2 ? 0.14 : 0.28;
    const angles = ball.spec.splitsOnDeflect === 2
      ? [baseAngle + spread]
      : [baseAngle - spread, baseAngle + spread];
    for (const a of angles) {
      const child = createBall(
        'normal',
        ball.x,
        ball.y,
        Math.cos(a) * boostedSpeed,
        Math.sin(a) * boostedSpeed,
        true
      );
      child.baseSpeed = normalSpeed;
      child.boostMult = boostMult;
      child.boostStartSpeed = boostedSpeed;
      child.boostDuration = boostDuration;
      child.boostTimer = boostDuration;
      child.bouncesLeft = Math.max(1, ball.bouncesLeft);
      child.deflectCooldown = 0.24;
      spawnedBalls.push(child);
    }
  }

  let shieldBroken = false;
  if (!wasDeflected && shieldState) {
    if (ball.spec.isPoison) {
      shieldState.poisonTicks = (shieldState.poisonTicks || 0) + ball.spec.shieldDamage;
      if (!shieldState.poisonTimer) shieldState.poisonTimer = 0;
    } else if (ball.spec.shieldDamage > 0) {
      shieldState.durability = Math.max(0, shieldState.durability - ball.spec.shieldDamage);
      if (shieldState.durability <= 0) shieldBroken = true;
    }
  }

  let brokenOnShield = false;
  let exploded = false;
  if (ball.bouncesLeft <= 0) {
    ball.bouncesLeft = 0;
    ball.alive = false;
    brokenOnShield = true;
    if (ball.spec.isBomb) {
      ball.exploded = true;
      exploded = true;
    }
  }

  return { shieldBroken, spawnedBalls, redeflected: wasDeflected, brokenOnShield, exploded };
}

function tickPoisonTimers(targetState, dt) {
  if (!targetState || !targetState.poisonTicks || targetState.poisonTicks <= 0) return false;
  targetState.poisonTimer = (targetState.poisonTimer || 0) + dt;
  let brokenOrDead = false;
  while (targetState.poisonTimer >= 1.0 && targetState.poisonTicks > 0) {
    targetState.poisonTimer -= 1.0;
    targetState.poisonTicks -= 1;
    if (typeof targetState.durability === 'number') {
      targetState.durability = Math.max(0, targetState.durability - 1);
      if (targetState.durability <= 0) brokenOrDead = true;
    } else if (typeof targetState.hp === 'number') {
      targetState.hp = Math.max(0, targetState.hp - 1);
      if (targetState.hp <= 0) brokenOrDead = true;
    }
  }
  return brokenOrDead;
}

function stepBallWallBounce(ball, arena, dt, speedScale) {
  if (!ball.alive) return { bounced: false, exploded: false };
  const scale = typeof speedScale === 'number' ? speedScale : 1.0;
  ball.age += dt;
  if (ball.deflectCooldown > 0) ball.deflectCooldown = Math.max(0, ball.deflectCooldown - dt);
  if (ball.wallBounceCooldown > 0) ball.wallBounceCooldown = Math.max(0, ball.wallBounceCooldown - dt);
  if (ball.boostTimer > 0 && ball.baseSpeed > 0) {
    ball.boostTimer = Math.max(0, ball.boostTimer - dt);
    const frac = ball.boostDuration > 0 ? ball.boostTimer / ball.boostDuration : 0;
    const peak = ball.boostStartSpeed || ball.baseSpeed * 2.4;
    const targetSpeed = ball.baseSpeed + (peak - ball.baseSpeed) * frac;
    const curSpeed = Math.hypot(ball.vx, ball.vy);
    if (curSpeed > 1e-4) {
      ball.vx = (ball.vx / curSpeed) * targetSpeed;
      ball.vy = (ball.vy / curSpeed) * targetSpeed;
    }
  }

  if (ball.spec.isBomb) {
    ball.fuseLeft -= dt;
    if (ball.fuseLeft <= 0) {
      ball.alive = false;
      ball.exploded = true;
      return { bounced: false, exploded: true };
    }
  }

  ball.x += ball.vx * dt * scale;
  ball.y += ball.vy * dt * scale;

  let bounced = false;
  const minX = arena.left + ball.radius;
  const maxX = arena.right - ball.radius;
  const minY = arena.top + ball.radius;
  const maxY = arena.bottom - ball.radius;

  if (ball.x < minX) {
    ball.x = minX;
    ball.vx = Math.abs(ball.vx);
    bounced = true;
  } else if (ball.x > maxX) {
    ball.x = maxX;
    ball.vx = -Math.abs(ball.vx);
    bounced = true;
  }

  if (ball.y < minY) {
    ball.y = minY;
    ball.vy = Math.abs(ball.vy);
    bounced = true;
  } else if (ball.y > maxY) {
    ball.y = maxY;
    ball.vy = -Math.abs(ball.vy);
    bounced = true;
  }

  if (bounced && ball.wallBounceCooldown <= 0) {
    ball.wallBounceCooldown = 0.06;
    ball.bouncesLeft -= 1;
    if (ball.bouncesLeft <= 0) {
      ball.bouncesLeft = 0;
      ball.alive = false;
      if (ball.spec.isBomb) {
        ball.exploded = true;
        return { bounced: true, exploded: true };
      }
    }
  }

  return { bounced, exploded: false };
}

function applyPlayerHit(playerState, rngValue) {
  const roll = typeof rngValue === 'number' ? rngValue : Math.random();
  if (playerState.dodgeChance > 0 && roll < playerState.dodgeChance) {
    return { outcome: 'dodged' };
  }
  if (playerState.extraLives > 0) {
    playerState.extraLives -= 1;
    return { outcome: 'extra_life' };
  }
  return { outcome: 'dead' };
}

function stepWaveCountdown(state, dt) {
  if (!state || !state.waveCountdown || state.waveCountdown <= 0) {
    if (state) state.waveCountdown = 0;
    return { ready: true, displayNumber: 0 };
  }
  state.waveCountdown = Math.max(0, state.waveCountdown - dt);
  if (state.waveCountdown <= 0) {
    return { ready: true, displayNumber: 0 };
  }
  return { ready: false, displayNumber: Math.ceil(state.waveCountdown) };
}

const POWERUP_TYPES = {
  damage_x2: {
    id: 'damage_x2',
    name: 'Урон x2',
    color: '#f5a623',
    accent: '#fef08a',
    durationSec: 10,
  },
  speed_boost: {
    id: 'speed_boost',
    name: 'Скорость',
    color: '#38bdf8',
    accent: '#e0f2fe',
    durationSec: 10,
  },
  shield_buff: {
    id: 'shield_buff',
    name: 'Щит +5',
    color: '#34d399',
    accent: '#d1fae5',
    durationSec: 10,
  },
};

function createBuffState() {
  return {
    damageTimer: 0,
    speedTimer: 0,
    shieldTimer: 0,
    damageMult: 1,
    speedMult: 1,
    shieldArcBonusRad: 0,
  };
}

function applyPowerup(buffs, shieldState, powerupId) {
  const spec = POWERUP_TYPES[powerupId];
  if (!spec || !buffs) return { ok: false };
  if (powerupId === 'damage_x2') {
    buffs.damageTimer = spec.durationSec;
    buffs.damageMult = 2;
  } else if (powerupId === 'speed_boost') {
    buffs.speedTimer = spec.durationSec;
    buffs.speedMult = 1.45;
  } else if (powerupId === 'shield_buff') {
    buffs.shieldTimer = spec.durationSec;
    buffs.shieldArcBonusRad = (30 * Math.PI) / 180;
    if (shieldState) {
      shieldState.durability = Math.min(shieldState.maxDurability, shieldState.durability + 5);
    }
  }
  return { ok: true, spec };
}

function tickBuffs(buffs, dt) {
  if (!buffs) return;
  if (buffs.damageTimer > 0) {
    buffs.damageTimer = Math.max(0, buffs.damageTimer - dt);
    if (buffs.damageTimer <= 0) buffs.damageMult = 1;
  }
  if (buffs.speedTimer > 0) {
    buffs.speedTimer = Math.max(0, buffs.speedTimer - dt);
    if (buffs.speedTimer <= 0) buffs.speedMult = 1;
  }
  if (buffs.shieldTimer > 0) {
    buffs.shieldTimer = Math.max(0, buffs.shieldTimer - dt);
    if (buffs.shieldTimer <= 0) buffs.shieldArcBonusRad = 0;
  }
}

function stepSpecialBallFlight(ball, player, enemies, dt, speedScale) {
  if (!ball || !ball.alive) return;
  const sc = typeof speedScale === 'number' ? speedScale : 1.0;
  const spd = Math.hypot(ball.vx, ball.vy) || 70;
  let curA = Math.atan2(ball.vy, ball.vx);

  if (ball.isDeflected) {
    // Deflected balls fly along player's aim with a gentle magnetic pull toward the nearest enemy
    if (Array.isArray(enemies) && enemies.length > 0) {
      let nearest = null;
      let bestD = Infinity;
      for (const en of enemies) {
        const d = Math.hypot(en.x - ball.x, en.y - ball.y);
        if (d < bestD) { bestD = d; nearest = en; }
      }
      if (nearest) {
        const wantA = Math.atan2(nearest.y - ball.y, nearest.x - ball.x);
        const diff = normalizeAngle(wantA - curA);
        const rate = ball.spec.isHoming ? 1.85 : 0.85;
        const turn = Math.max(-rate * dt * sc, Math.min(rate * dt * sc, diff));
        curA += turn;
        ball.vx = Math.cos(curA) * spd;
        ball.vy = Math.sin(curA) * spd;
      }
    }
    return;
  }

  // Incoming enemy balls gently pull slightly toward the player (homing pulls stronger)
  if (player) {
    const distToP = Math.hypot(player.x - ball.x, player.y - ball.y);
    const wantA = Math.atan2(player.y - ball.y, player.x - ball.x);
    const diff = normalizeAngle(wantA - curA);
    if (ball.spec.isHoming) {
      const turn = Math.max(-1.7 * dt * sc, Math.min(1.7 * dt * sc, diff));
      curA += turn;
      ball.vx = Math.cos(curA) * spd;
      ball.vy = Math.sin(curA) * spd;
    } else if (distToP < 170 && Math.abs(diff) < Math.PI * 0.65) {
      const turn = Math.max(-0.36 * dt * sc, Math.min(0.36 * dt * sc, diff));
      curA += turn;
      ball.vx = Math.cos(curA) * spd;
      ball.vy = Math.sin(curA) * spd;
    }
  }

  if (ball.spec.isZigzag) {
    const steer = Math.cos(ball.age * 10) * 1.8 * dt * sc;
    curA += steer;
    ball.vx = Math.cos(curA) * spd;
    ball.vy = Math.sin(curA) * spd;
  } else if (ball.spec.isBoomerang) {
    const curve = 0.9 * dt * sc;
    curA += curve;
    ball.vx = Math.cos(curA) * spd;
    ball.vy = Math.sin(curA) * spd;
  }
}

function getCornerTorches(arena) {
  return [
    { x: arena.left + 8, y: arena.top + 8 },
    { x: arena.right - 8, y: arena.top + 8 },
    { x: arena.left + 8, y: arena.bottom - 8 },
    { x: arena.right - 8, y: arena.bottom - 8 },
  ];
}

function isTouchingCornerTorch(player, arena) {
  if (!player || !arena) return false;
  const torches = getCornerTorches(arena);
  const tightHitRadius = 9.0; // Small hitbox: only triggers if camping directly on the corner flame
  for (const t of torches) {
    if (Math.hypot(player.x - t.x, player.y - t.y) < tightHitRadius) {
      return true;
    }
  }
  return false;
}

function getChronosSpeedScale(entity, player, shieldSpec) {
  if (!entity || !player || !shieldSpec || !shieldSpec.slowAuraRadius || shieldSpec.slowAuraRadius <= 0) {
    return 1.0;
  }
  // Never slow the player's own deflected balls
  if (entity.isDeflected) return 1.0;
  const dist = Math.hypot(entity.x - player.x, entity.y - player.y);
  if (dist <= shieldSpec.slowAuraRadius + (entity.radius || entity.r || 0)) {
    return shieldSpec.slowAuraFactor || 0.45;
  }
  return 1.0;
}
