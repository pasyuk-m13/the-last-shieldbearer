const MINIGAME_REWARDS = {
  hot_potato: { easy: 10, medium: 22, hard: 45, local2p: 0 },
  tennis: { easy: 12, medium: 26, hard: 50, local2p: 0 },
};

const BOT_PROFILES = {
  easy: { speed: 64, reactionLag: 0.24, aimError: 0.34 },
  medium: { speed: 94, reactionLag: 0.12, aimError: 0.16 },
  hard: { speed: 126, reactionLag: 0.04, aimError: 0.05 },
};

function getMinigameCoinReward(gameId, difficulty) {
  const table = MINIGAME_REWARDS[gameId];
  if (!table) return 0;
  return table[difficulty] || 0;
}

function createHotPotatoState(difficulty, opponentType, rng) {
  const rand = typeof rng === 'function' ? rng : Math.random;
  const arena = { left: 110, right: 370, top: 18, bottom: 252 };
  const midX = (arena.left + arena.right) / 2;
  const midY = (arena.top + arena.bottom) / 2;
  return {
    gameId: 'hot_potato',
    difficulty: difficulty || 'medium',
    opponentType: opponentType || 'bot',
    arena,
    midX,
    fuseSec: 5 + rand() * 10,
    elapsed: 0,
    progress: 0,
    blinkPhase: 0,
    exploded: false,
    winner: null,
    lastOwner: 'opponent',
    player: { x: arena.left + 44, y: midY, angle: 0, r: 8 },
    opponent: { x: arena.right - 44, y: midY, angle: Math.PI, r: 8 },
    ball: { x: midX, y: midY, vx: -92, vy: (rand() - 0.5) * 45, r: 6 },
    botProfile: BOT_PROFILES[difficulty] || BOT_PROFILES.medium,
  };
}

function stepHotPotato(state, dt) {
  if (state.exploded || state.winner) return state;
  state.elapsed += dt;
  const b = state.ball;
  const a = state.arena;

  b.x += b.vx * dt;
  b.y += b.vy * dt;

  if (b.x - b.r < a.left) {
    b.x = a.left + b.r;
    b.vx = Math.abs(b.vx);
  } else if (b.x + b.r > a.right) {
    b.x = a.right - b.r;
    b.vx = -Math.abs(b.vx);
  }
  if (b.y - b.r < a.top) {
    b.y = a.top + b.r;
    b.vy = Math.abs(b.vy);
  } else if (b.y + b.r > a.bottom) {
    b.y = a.bottom - b.r;
    b.vy = -Math.abs(b.vy);
  }

  if (state.elapsed >= state.fuseSec) {
    state.exploded = true;
    // Whoever's side the potato is on (or if dead-center, who was receiving it) loses
    if (b.x < state.midX) {
      state.winner = 'opponent';
    } else if (b.x > state.midX) {
      state.winner = 'player';
    } else {
      state.winner = state.lastOwner === 'player' ? 'player' : 'opponent';
    }
  }
  return state;
}

function createTennisState(difficulty, opponentType) {
  const arena = { left: 110, right: 370, top: 18, bottom: 252 };
  const midX = (arena.left + arena.right) / 2;
  const midY = (arena.top + arena.bottom) / 2;
  return {
    gameId: 'tennis',
    difficulty: difficulty || 'medium',
    opponentType: opponentType || 'bot',
    arena,
    midX,
    winner: null,
    rallyCount: 0,
    playerScore: 0,
    opponentScore: 0,
    maxScore: 3,
    servePause: 0.6,
    lastScorer: null,
    player: { x: arena.left + 32, y: midY, angle: 0, r: 8 },
    opponent: { x: arena.right - 32, y: midY, angle: Math.PI, r: 8 },
    ball: { x: midX, y: midY, vx: -105, vy: 28, r: 4.5, maxSpeed: 290 },
    botProfile: BOT_PROFILES[difficulty] || BOT_PROFILES.medium,
  };
}

function stepTennisHit(state, hitter, aimAngle) {
  const b = state.ball;
  const curSpeed = Math.hypot(b.vx, b.vy) || 105;
  const nextSpeed = Math.min(b.maxSpeed, curSpeed * 1.12 + 4);
  const angle = typeof aimAngle === 'number'
    ? aimAngle
    : (hitter === 'player' ? 0 : Math.PI);
  b.vx = Math.cos(angle) * nextSpeed;
  b.vy = Math.sin(angle) * nextSpeed;
  state.rallyCount += 1;
  return state;
}
