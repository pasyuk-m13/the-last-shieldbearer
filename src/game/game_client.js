(function initTheLastShieldbearer() {
  const SAVE_KEY = 'the_last_shieldbearer_save_v1';
  const ARENA = { left: 123, right: 357, top: 18, bottom: 252 };
  const CANVAS_W = 480;
  const CANVAS_H = 270;

  // --- Warm & Pleasant Web Audio Synthesizer (Filtered + Soft ADSR) ---
  const SFX = {
    ctx: null,
    master: null,
    outGain: null,
    volume: 0.75,
    muted: false,
    unlock() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        try {
          this.ctx = new AC();
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.value = 2600;
          filter.Q.value = 0.7;
          const out = this.ctx.createGain();
          out.gain.value = this.volume;
          filter.connect(out);
          out.connect(this.ctx.destination);
          this.master = filter;
          this.outGain = out;
        } catch (_) {}
      }
    },
    tone(freq, dur, type, vol, slideTo, delaySec) {
      if (this.muted || !this.ctx || !this.master) return;
      try {
        const t0 = this.ctx.currentTime + (delaySec || 0);
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + dur);
        const peak = vol || 0.08;
        const atk = Math.min(0.008, dur * 0.2);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(peak, t0 + atk);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(t0);
        osc.stop(t0 + dur + 0.01);
      } catch (_) {}
    },
    noiseBurst(dur, vol, startHz, endHz) {
      if (this.muted || !this.ctx || !this.master) return;
      try {
        const len = Math.floor(this.ctx.sampleRate * dur);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'lowpass';
        const t0 = this.ctx.currentTime;
        filt.frequency.setValueAtTime(startHz || 800, t0);
        filt.frequency.exponentialRampToValueAtTime(Math.max(60, endHz || 110), t0 + dur);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(vol || 0.14, t0);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        src.connect(filt);
        filt.connect(g);
        g.connect(this.master);
        src.start(t0);
      } catch (_) {}
    },
    deflect() {
      const jitter = 0.96 + Math.random() * 0.08;
      this.tone(540 * jitter, 0.085, 'triangle', 0.08, 760 * jitter);
      this.tone(810 * jitter, 0.095, 'sine', 0.045, 1080 * jitter);
    },
    heavyDeflect() {
      this.tone(185, 0.13, 'sine', 0.13, 78);
      this.tone(390, 0.09, 'triangle', 0.06, 260);
    },
    enemyHit() {
      const jitter = 0.95 + Math.random() * 0.1;
      this.tone(330 * jitter, 0.075, 'triangle', 0.075, 195 * jitter);
    },
    enemyKill() {
      this.tone(440, 0.09, 'triangle', 0.07, 523);
      this.tone(659, 0.14, 'sine', 0.065, 784, 0.05);
    },
    bomb() {
      this.noiseBurst(0.28, 0.18, 680, 95);
      this.tone(115, 0.26, 'sine', 0.14, 42);
    },
    poison() {
      this.tone(360, 0.09, 'sine', 0.055, 250);
      this.tone(290, 0.07, 'sine', 0.04, 210, 0.04);
    },
    shieldBreak() {
      this.noiseBurst(0.18, 0.1, 1800, 320);
      this.tone(420, 0.18, 'triangle', 0.08, 220);
      this.tone(280, 0.24, 'sine', 0.08, 120, 0.07);
    },
    death() {
      this.tone(330, 0.18, 'triangle', 0.08, 277);
      this.tone(262, 0.24, 'sine', 0.08, 196, 0.11);
      this.tone(196, 0.3, 'sine', 0.07, 130, 0.22);
    },
    coin() {
      this.tone(880, 0.08, 'sine', 0.065);
      this.tone(1318, 0.14, 'sine', 0.065, null, 0.055);
    },
    win() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        this.tone(f, idx === 3 ? 0.28 : 0.14, 'triangle', 0.065, null, idx * 0.075);
        this.tone(f * 2, idx === 3 ? 0.24 : 0.1, 'sine', 0.025, null, idx * 0.075);
      });
    },
    countdownTick() {
      this.tone(440, 0.07, 'sine', 0.055, 392);
    },
    countdownGo() {
      this.tone(587, 0.09, 'triangle', 0.065);
      this.tone(880, 0.15, 'sine', 0.065, null, 0.05);
    },
    lastHoverTs: 0,
    hover() {
      if (this.muted || !this.ctx || !this.master) return;
      const now = performance.now();
      if (now - this.lastHoverTs < 55) return;
      this.lastHoverTs = now;
      const j = 0.97 + Math.random() * 0.06;
      this.tone(680 * j, 0.028, 'sine', 0.022, 820 * j);
    },
    click() {
      const j = 0.97 + Math.random() * 0.06;
      this.tone(520 * j, 0.042, 'triangle', 0.052, 410 * j);
      this.tone(780 * j, 0.032, 'sine', 0.028, 660 * j, 0.01);
    },
    playStart() {
      this.tone(392, 0.11, 'triangle', 0.065, 440);
      this.tone(523.25, 0.13, 'triangle', 0.065, 587.33, 0.055);
      this.tone(783.99, 0.22, 'sine', 0.06, null, 0.11);
    },
    back() {
      this.tone(480, 0.065, 'sine', 0.048, 360);
      this.tone(360, 0.08, 'triangle', 0.042, 270, 0.04);
    },
    tab() {
      const j = 0.96 + Math.random() * 0.08;
      this.tone(620 * j, 0.04, 'sine', 0.04, 860 * j);
      this.tone(930 * j, 0.045, 'triangle', 0.026, 1080 * j, 0.018);
    },
    upgrade() {
      this.tone(523.25, 0.075, 'triangle', 0.06, 659.25);
      this.tone(659.25, 0.085, 'sine', 0.055, 783.99, 0.045);
      this.tone(1046.5, 0.15, 'sine', 0.05, null, 0.09);
    },
    equip() {
      this.noiseBurst(0.05, 0.045, 2200, 700);
      this.tone(240, 0.075, 'triangle', 0.07, 175);
      this.tone(660, 0.09, 'sine', 0.045, 520, 0.03);
    },
    craft() {
      this.noiseBurst(0.08, 0.07, 2600, 600);
      this.tone(310, 0.11, 'triangle', 0.08, 190);
      this.tone(659.25, 0.14, 'triangle', 0.065, null, 0.07);
      this.tone(987.77, 0.22, 'sine', 0.06, null, 0.14);
      this.tone(1318.5, 0.26, 'sine', 0.045, null, 0.2);
    },
    ready() {
      this.tone(587.33, 0.07, 'sine', 0.055);
      this.tone(880, 0.13, 'triangle', 0.058, null, 0.055);
    },
    modalOpen() {
      this.tone(380, 0.06, 'sine', 0.04, 560);
      this.tone(560, 0.075, 'sine', 0.032, 720, 0.035);
    },
    danger() {
      this.tone(290, 0.09, 'triangle', 0.06, 210);
      this.tone(205, 0.12, 'sine', 0.055, 150, 0.055);
    },
  };

  // --- Automatic Multi-Layer Save (localStorage + sessionStorage + hash + window.name + IndexedDB) ---
  function openSaveDB(cb) {
    try {
      if (!window.indexedDB) return;
      const req = window.indexedDB.open('the_last_shieldbearer_db', 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('saves')) db.createObjectStore('saves');
      };
      req.onsuccess = () => cb(req.result);
    } catch (_) {}
  }

  function saveScore(s) {
    if (!s) return 0;
    return (s.highestWaveReached || 1) * 10000 + (s.ownedShields ? s.ownedShields.length : 1) * 500 + (s.coins || 0);
  }

  function loadSave() {
    const candidates = [];
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (raw) candidates.push(deserializeSave(raw));
    } catch (_) {}
    try {
      const raw = window.sessionStorage.getItem(SAVE_KEY);
      if (raw) candidates.push(deserializeSave(raw));
    } catch (_) {}
    try {
      if (window.location && typeof window.location.hash === 'string' && window.location.hash.includes('save=TLS1:')) {
        const idx = window.location.hash.indexOf('save=');
        const code = decodeURIComponent(window.location.hash.slice(idx + 5));
        const res = decodeSaveCode(code);
        if (res.ok) candidates.push(res.save);
      }
    } catch (_) {}
    try {
      if (typeof window.name === 'string' && window.name.startsWith('TLS1:')) {
        const res = decodeSaveCode(window.name);
        if (res.ok) candidates.push(res.save);
      }
    } catch (_) {}
    if (candidates.length === 0) return createInitialSave();
    candidates.sort((a, b) => saveScore(b) - saveScore(a));
    return candidates[0];
  }

  function hydrateFromIndexedDB() {
    openSaveDB((db) => {
      try {
        const tx = db.transaction('saves', 'readonly');
        const req = tx.objectStore('saves').get(SAVE_KEY);
        req.onsuccess = () => {
          if (typeof req.result === 'string') {
            const restored = deserializeSave(req.result);
            if (saveScore(restored) > saveScore(save)) {
              save = restored;
              renderMenuStatus();
              if (screen === 'upgrade') renderUpgradeMenu();
              if (screen === 'bestiary') renderBestiary();
            }
          }
        };
      } catch (_) {}
    });
  }

  function persistSave(s) {
    const raw = serializeSave(s);
    const code = encodeSaveCode(s);
    try { window.localStorage.setItem(SAVE_KEY, raw); } catch (_) {}
    try { window.sessionStorage.setItem(SAVE_KEY, raw); } catch (_) {}
    try { window.name = code; } catch (_) {}
    try {
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', '#save=' + encodeURIComponent(code));
      }
    } catch (_) {}
    openSaveDB((db) => {
      try {
        const tx = db.transaction('saves', 'readwrite');
        tx.objectStore('saves').put(raw, SAVE_KEY);
      } catch (_) {}
    });
  }

  // --- Global App State ---
  let save = loadSave();
  let screen = 'menu'; // 'menu' | 'upgrade' | 'combat' | 'minigame_menu' | 'minigame'
  let combat = null;
  let minigame = null;
  let pvpDuel = null;
  let activeDialogue = null;
  let dialogueLineIdx = 0;
  let dialogueFullText = '';
  let dialogueRevealChars = 0;
  let paused = false;
  let rafId = null;
  let lastTime = 0;
  let menuAnimTime = 0;
  let toastMsg = '';
  let toastTimer = 0;
  let bestiaryTab = 'monsters';
  let bestiaryReturnScreen = 'menu';
  let bestiarySelectedId = null;
  let upgradeTab = 'shield'; // 'shield' | 'anvil' | 'achievements'

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[ch]));
  }

  const keys = {};
  let mouseSens = 0.62;
  const mouse = { x: CANVAS_W / 2, y: CANVAS_H / 2, lastClientX: null, lastClientY: null, aimDx: 0, aimDy: -40, down: false };

  // --- DOM References ---
  const canvas = document.getElementById('game-canvas');
  const mainCtx = canvas.getContext('2d');
  let ctx = mainCtx;
  ctx.imageSmoothingEnabled = false;

  const uiMenu = document.getElementById('ui-menu');
  const uiUpgrade = document.getElementById('ui-upgrade');
  const uiMinigameMenu = document.getElementById('ui-minigame-menu');
  const uiMpLobby = document.getElementById('ui-mp-lobby');
  const uiRating = document.getElementById('ui-rating');
  const uiBestiary = document.getElementById('ui-bestiary');
  const uiDialogue = document.getElementById('ui-dialogue');
  const uiOverlay = document.getElementById('ui-overlay');
  const uiPause = document.getElementById('ui-pause');
  const uiMpEsc = document.getElementById('ui-mp-esc');
  const uiMpReconnect = document.getElementById('ui-mp-reconnect');
  const uiMpTopBar = document.getElementById('ui-mp-top-bar');
  let ratingReturnScreen = 'menu';
  const uiResetModal = document.getElementById('ui-reset-modal');
  const uiSaveModal = document.getElementById('ui-save-modal');
  const uiSettingsModal = document.getElementById('ui-settings-modal');
  const uiNickModal = document.getElementById('ui-nick-modal');
  const frameEl = document.querySelector('.frame');
  const uiHud = document.getElementById('ui-hud');
  const uiCountdown = document.getElementById('ui-countdown');
  const uiFloatLayer = document.getElementById('ui-float-layer');
  const uiPlayerPlates = document.getElementById('ui-player-plates');
  const btnMute = document.getElementById('btn-mute');
  const toastEl = document.getElementById('toast-box');

  function showToast(text) {
    toastMsg = text;
    toastTimer = 2.4;
    toastEl.textContent = text;
    toastEl.classList.remove('hidden');
  }

  function lockMouseInGame() {
    try {
      if (document.pointerLockElement === canvas) return;
      if (canvas.requestPointerLock) {
        const p = canvas.requestPointerLock();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
    } catch (_) {}
  }

  function unlockMouseInGame() {
    try {
      if (document.pointerLockElement && document.exitPointerLock) {
        document.exitPointerLock();
      }
    } catch (_) {}
  }

  function setScreen(next) {
    screen = next;
    paused = false;
    if (next !== 'combat' && next !== 'minigame' && next !== 'pvp_duel') unlockMouseInGame();
    uiMenu.classList.toggle('hidden', next !== 'menu');
    uiUpgrade.classList.toggle('hidden', next !== 'upgrade');
    uiMinigameMenu.classList.toggle('hidden', next !== 'minigame_menu');
    uiMpLobby.classList.toggle('hidden', next !== 'mp_lobby');
    uiRating.classList.toggle('hidden', next !== 'rating');
    uiBestiary.classList.toggle('hidden', next !== 'bestiary');
    uiOverlay.classList.add('hidden');
    uiPause.classList.add('hidden');
    uiMpEsc.classList.add('hidden');
    uiMpReconnect.classList.add('hidden');
    if (next !== 'combat') uiDialogue.classList.add('hidden');
    const inGame = next === 'combat' || next === 'minigame' || next === 'pvp_duel';
    uiHud.classList.toggle('hidden', !inGame);
    if (!inGame) uiMpTopBar.classList.add('hidden');
    uiFloatLayer.classList.toggle('hidden', next !== 'combat' && next !== 'pvp_duel');
    uiPlayerPlates.classList.toggle('hidden', next !== 'combat' && next !== 'pvp_duel');
    if (next !== 'combat' && next !== 'pvp_duel') {
      uiCountdown.classList.add('hidden');
      uiFloatLayer.innerHTML = '';
      uiPlayerPlates.innerHTML = '';
    }
    if (next === 'upgrade') renderUpgradeMenu();
    if (next === 'menu') renderMenuStatus();
    if (next === 'minigame_menu') renderMinigameMenu();
    if (next === 'bestiary') renderBestiary();
    if (next === 'mp_lobby') renderMpLobby();
    if (next === 'rating') renderRatingScreen();
  }

  const BEHAVIOR_LABELS = {
    roam: 'Бродит по арене',
    chase: 'Преследует игрока',
    flee: 'Держит дистанцию',
    orbit: 'Кружит вокруг игрока',
    swoop: 'Резкие пике и рывки',
    teleport: 'Телепортируется по арене',
  };

  const BEHAVIOR_TACTICS = {
    roam: 'Свободно перемещается по комнате и меняет углы обстрела. Удобно ловить его шары по центру арены и возвращать по прямой.',
    chase: 'Постоянно сокращает дистанцию, пытаясь зажать тебя в углу. Не подпускай его вплотную и отходи по кругу, чтобы не попасть на свечи.',
    flee: 'Отступает, когда ты приближаешься, и ведёт прицельный огонь издалека. Загоняй его к стене и перенаправляй шары точно в него.',
    orbit: 'Двигается по дуге вокруг тебя, заставляя постоянно вращать щит. Прицеливайся с небольшим упреждением по ходу его орбиты.',
    swoop: 'Совершает быстрые налёты и резко меняет траекторию. Лови его снаряды щитом сразу после рывка, когда он на секунду замедляется.',
    teleport: 'Периодически исчезает и появляется в другой точке комнаты. Следи за вспышкой телепорта, чтобы не получить выстрел со спины.',
  };

  function describeMonsterAbilities(m) {
    const parts = [];
    if (m.hasFrontArmor) parts.push('Фронтальная броня — блокирует снаряды, летящие прямо в лицо');
    if (m.healsAllies) parts.push('Лекарь — восстанавливает +1 ХП раненому союзнику каждые 4.5 сек');
    if (m.splitsOnDeath) parts.push('Деление — после гибели распадается на 2 юрких мини-слизней');
    if (m.attackPattern === 'ring_nova') parts.push('Кольцевой залп — выпускает веер из 6 шаров во все стороны');
    else if (m.attackPattern === 'zigzag_burst') parts.push('Грозовой залп — двойной выстрел зигзагообразными шарами');
    else if (m.attackPattern === 'vampire_twin') parts.push('Вампирский дуплет — парный выстрел с подлечивающими шарами');
    else if (m.attackPattern === 'homing_orb') parts.push('Наведение — выпускает самонаводящуюся сферу');
    else if (m.attackPattern === 'gravity_well') parts.push('Гравитация — стреляет гравитационным шаром, искривляющим траектории');
    else if (m.burstCount > 1) parts.push(`Залп из ${m.burstCount} шаров за раз`);
    if (m.preferredBall && BALL_TYPES[m.preferredBall]) {
      parts.push(`Предпочитает шар «${BALL_TYPES[m.preferredBall].name}»`);
    } else {
      parts.push('Комбинирует любые доступные шары текущей волны');
    }
    return parts.join(' • ');
  }

  function describeMonsterLore(m) {
    const extra = [];
    if (m.hasFrontArmor) extra.push('Бей его в бок или в спину, либо используй пробивающие шары — лобовые удары отскакивают от его брони.');
    if (m.healsAllies) extra.push('Приоритетная цель: устраняй его первым, пока он не вылечил более опасных врагов в комнате.');
    if (m.splitsOnDeath) extra.push('После убийства будь готов сразу развернуться — два мини-слизня появляются по бокам и быстро начинают стрелять.');
    if (m.attackPattern === 'ring_nova') extra.push('Не стой к нему вплотную: на средней дистанции между шарами его кольца легко проскользнуть или отбить сразу пару.');
    if (m.hpMult >= 1.25) extra.push('Повышенный запас здоровья — старайся отражать в него золотые или тяжёлые шары.');
    if (m.speed >= 40) extra.push('Очень подвижный противник — щит Хроноса или широкая дуга сильно упрощают бой с ним.');
    return (BEHAVIOR_TACTICS[m.behavior] || 'Опасный обитатель Цитадели.') + (extra.length ? ' ' + extra.join(' ') : '');
  }

  function describeBallAbilities(b) {
    const parts = [];
    if (b.isPoison) parts.push('Яд — наносит 3 тика по 1 урона раз в секунду щиту или врагу');
    if (b.isBomb) parts.push(`Бомба — взрывается через ${b.bombFuseSec} сек или на 3-й отскок (радиус ${b.bombRadius}px)`);
    if (b.invisible) parts.push('Невидимость — скрыт в полёте, виден только по следу мерцающих искр');
    if (b.unbreakable) parts.push('Неразрушимый корпус');
    if (b.splitsOnDeflect > 0) parts.push(`Раскол — при первом отбитии делится на ${b.splitsOnDeflect} шара`);
    if (b.isHoming) parts.push('Самонаведение — плавно доворачивает к цели в полёте');
    if (b.isZigzag) parts.push('Зигзаг — рыскает из стороны в сторону, сбивая прицел');
    if (b.isBoomerang) parts.push('Бумеранг — меняет дугу и норовит вернуться обратно');
    if (b.isFrost) parts.push('Заморозка — замедляет игрока на 2 сек после контакта со щитом');
    if (b.clusterCount > 0) parts.push(`Кассетный — при разрушении разлетается на ${b.clusterCount} осколка`);
    if (b.healsShieldOnHit) parts.push(`Вампиризм — чинит щит на +${b.healsShieldOnHit} при попадании во врага`);
    if (b.isPiercing) parts.push('Пробитие — проходит сквозь врагов и игнорирует фронтальную броню');
    if (b.isGravity) parts.push('Гравитация — притягивает и искривляет траектории соседних шаров');
    if (parts.length === 0) parts.push('Классический снаряд без дополнительных эффектов');
    return parts.join(' • ');
  }

  function describeBallLore(b) {
    const tips = [];
    if (b.isBomb) tips.push('Не лови бомбу щитом на её 3-м отскоке — она сдетонирует прямо перед тобой! Лучше перенаправляй её в группу монстров.');
    else if (b.isPoison) tips.push('Яд травит щит постепенно, поэтому следи за запасом прочности. Зато, попав во врага, он тоже наносит периодический урон.');
    else if (b.invisible) tips.push('Смотри на фиолетовые искры-следы, чтобы вовремя подставить щит. Широкая дуга щита отлично помогает против невидимок.');
    else if (b.splitsOnDeflect > 0) tips.push('Один удачный блок превращает его в веер снарядов — идеально для зачистки сразу нескольких монстров, но береги прочность щита!');
    else if (b.healsShieldOnHit) tips.push('Ценный шар для выживания: обязательно отбивай его точно в монстра, чтобы бесплатно подлечить щит.');
    else if (b.isPiercing) tips.push('Лучшее оружие против Рыцарей со щитом и плотных групп врагов — пробивает строй насквозь.');
    else if (b.isFrost) tips.push('После блока тебя ненадолго замедлит — заранее выбирай безопасную позицию подальше от огненных свечей в углах.');
    else if (b.shieldDamage >= 2) tips.push('Сильно бьёт по прочности щита, но и врагам наносит огромный урон при возврате.');
    else if (b.speedMult >= 1.8) tips.push('Летит стремительно — держи щит развёрнутым в сторону стрелка заранее.');
    else tips.push('Надёжный снаряд для контратаки: отбивай его точно в цель, пока не кончились 3 общих отскока.');
    return tips.join(' ');
  }

  function renderStatBar(label, valueText, pct, color) {
    const clamped = Math.max(4, Math.min(100, Math.round(pct)));
    return `<div class="bestiary-bar-row">
      <div class="bestiary-bar-label"><span>${label}</span><span>${valueText}</span></div>
      <div class="bestiary-bar-bg"><div class="bestiary-bar-fill" style="width:${clamped}%;background:${color};"></div></div>
    </div>`;
  }

  let bestiarySilCanvas = null;
  let bestiaryOutCanvas = null;

  function formatHpNum(val) {
    const rounded = Math.round(val * 10) / 10;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace('.', ',');
  }

  function renderBestiaryPreview(now) {
    if (screen !== 'bestiary') return;
    const pCanvas = document.getElementById('bestiary-preview-canvas');
    if (!pCanvas) return;
    const pCtx = pCanvas.getContext('2d');
    pCtx.imageSmoothingEnabled = false;
    const W = pCanvas.width;
    const H = pCanvas.height;
    pCtx.clearRect(0, 0, W, H);

    // Subtle stone pedestal ellipse
    pCtx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    pCtx.beginPath();
    pCtx.ellipse(W / 2, H - 16, 36, 10, 0, 0, Math.PI * 2);
    pCtx.fill();

    if (bestiaryTab === 'monsters') {
      const m = MONSTER_TYPES[bestiarySelectedId];
      if (!m) return;
      const known = isMonsterDiscovered(save, m.id);
      const fakeEnemy = {
        x: W / 6,
        y: H / 6 - 1,
        r: m.radius || 8,
        monsterKind: m.id,
        color: m.color,
        accent: m.accent,
        eyeColor: m.eyeColor || '#facc15',
        hitFlash: 0,
        isBoss: false,
        isQueen: false,
        isElite: false,
        hasFrontArmor: Boolean(m.hasFrontArmor),
        healsAllies: Boolean(m.healsAllies),
        splitsOnDeath: Boolean(m.splitsOnDeath),
      };
      const fakePlayer = { x: W / 6, y: H / 6 + 30 };

      if (!known) {
        // Render exact monster pixel silhouette in solid black with crisp outline + centered "?"
        if (!bestiarySilCanvas) {
          bestiarySilCanvas = document.createElement('canvas');
          bestiarySilCanvas.width = W;
          bestiarySilCanvas.height = H;
          bestiaryOutCanvas = document.createElement('canvas');
          bestiaryOutCanvas.width = W;
          bestiaryOutCanvas.height = H;
        }
        const sCtx = bestiarySilCanvas.getContext('2d');
        const oCtx = bestiaryOutCanvas.getContext('2d');
        sCtx.imageSmoothingEnabled = false;
        oCtx.imageSmoothingEnabled = false;
        sCtx.clearRect(0, 0, W, H);
        oCtx.clearRect(0, 0, W, H);

        // Draw actual pixel monster into offscreen canvas
        sCtx.save();
        sCtx.scale(3, 3);
        ctx = sCtx;
        try {
          drawPixelMonster(fakeEnemy, fakePlayer, now);
        } finally {
          ctx = mainCtx;
        }
        sCtx.restore();

        // Remove translucent ground shadow pixels (alpha < 180) so only solid monster silhouette remains
        const img = sCtx.getImageData(0, 0, W, H);
        const d = img.data;
        for (let idx = 0; idx < d.length; idx += 4) {
          if (d[idx + 3] < 180) {
            d[idx + 3] = 0;
          } else {
            d[idx] = 6;
            d[idx + 1] = 8;
            d[idx + 2] = 13;
            d[idx + 3] = 255;
          }
        }
        sCtx.putImageData(img, 0, 0);

        // Build outline mask in cool steel-gray
        oCtx.drawImage(bestiarySilCanvas, 0, 0);
        oCtx.globalCompositeOperation = 'source-in';
        oCtx.fillStyle = '#64748b';
        oCtx.fillRect(0, 0, W, H);
        oCtx.globalCompositeOperation = 'source-over';

        // Stamp outline around 8 directions, then solid black monster silhouette on top
        const offs = [[-2, 0], [2, 0], [0, -2], [0, 2], [-2, -2], [2, -2], [-2, 2], [2, 2]];
        for (const [ox, oy] of offs) {
          pCtx.drawImage(bestiaryOutCanvas, ox, oy);
        }
        pCtx.drawImage(bestiarySilCanvas, 0, 0);

        // Crisp "?" centered on silhouette
        const bob = Math.round(Math.sin(now * 0.008 + fakeEnemy.x * 0.2) * 4);
        pCtx.font = '900 22px Inter, system-ui, sans-serif';
        pCtx.textAlign = 'center';
        pCtx.textBaseline = 'middle';
        pCtx.fillStyle = 'rgba(0, 0, 0, 0.75)';
        pCtx.fillText('?', W / 2 + 1, H / 2 - 2 + bob + 1);
        pCtx.fillStyle = '#cbd5e1';
        pCtx.fillText('?', W / 2, H / 2 - 2 + bob);
        return;
      }

      // Render authentic in-game pixel monster at 3x crisp scale!
      pCtx.save();
      pCtx.scale(3, 3);
      ctx = pCtx;
      try {
        drawPixelMonster(fakeEnemy, fakePlayer, now);
      } finally {
        ctx = mainCtx;
      }
      pCtx.restore();
    } else {
      const b = BALL_TYPES[bestiarySelectedId];
      if (!b) return;
      const known = isBallDiscovered(save, b.id);
      const bob = Math.sin(now * 0.005) * 4;
      const cx = W / 2;
      const cy = H / 2 - 4 + bob;
      if (!known) {
        pCtx.fillStyle = '#1e293b';
        pCtx.beginPath();
        pCtx.arc(cx, cy, 20, 0, Math.PI * 2);
        pCtx.fill();
        pCtx.strokeStyle = '#475569';
        pCtx.lineWidth = 2;
        pCtx.stroke();
        pCtx.fillStyle = '#94a3b8';
        pCtx.font = 'bold 24px sans-serif';
        pCtx.textAlign = 'center';
        pCtx.textBaseline = 'middle';
        pCtx.fillText('?', cx, cy + 1);
        return;
      }

      const r = Math.max(13, Math.min(24, b.radius * 3.0));
      drawStyledBall(pCtx, b, cx, cy, r, now, {
        inBestiary: true,
        vx: 1,
        vy: 0,
        isDeflected: false,
      });
    }
  }

  function renderBestiaryDetail() {
    const detailEl = document.getElementById('bestiary-detail');
    if (!detailEl) return;

    if (bestiaryTab === 'monsters') {
      const m = MONSTER_TYPES[bestiarySelectedId];
      if (!m) {
        detailEl.innerHTML = '<div class="bestiary-lore">Выбери монстра слева, чтобы посмотреть его облик и характеристики.</div>';
        return;
      }
      const known = isMonsterDiscovered(save, m.id);
      if (!known) {
        detailEl.innerHTML = `
          <div class="bestiary-stage"><canvas id="bestiary-preview-canvas" width="150" height="112"></canvas></div>
          <div>
            <h3 class="bestiary-detail-title">Неизвестный монстр</h3>
            <div class="bestiary-detail-sub">Появляется с ${m.unlockWave}-й волны</div>
          </div>
          <div class="bestiary-lore">
            <div class="bestiary-lore-title">Как изучить</div>
            Победи этого монстра на арене, чтобы открыть его полный облик, характеристики ХП, скорость, абилки и советы по тактике.
          </div>`;
        renderBestiaryPreview(performance.now());
        return;
      }
      const baseHpAtUnlock = (1 + (m.unlockWave - 1) * 0.33) * m.hpMult;
      const curWave = Math.max(1, save.currentWave || 1);
      const currentHp = (1 + (curWave - 1) * 0.33) * m.hpMult;
      const hpLabelText = curWave > m.unlockWave
        ? `${formatHpNum(baseHpAtUnlock)} (сейчас: ${formatHpNum(currentHp)})`
        : `${formatHpNum(baseHpAtUnlock)}`;
      const fireRate = Number((1 / m.fireIntervalMult).toFixed(2));
      detailEl.innerHTML = `
        <div class="bestiary-stage" style="background:radial-gradient(circle at 50% 54%, ${m.color}44, #0a0d13 74%);">
          <canvas id="bestiary-preview-canvas" width="150" height="112"></canvas>
        </div>
        <div>
          <h3 class="bestiary-detail-title">${m.name}</h3>
          <div class="bestiary-detail-sub">С ${m.unlockWave}-й волны • ${BEHAVIOR_LABELS[m.behavior] || m.behavior}</div>
        </div>
        <div class="bestiary-bars">
          ${renderStatBar('Здоровье (ХП)', hpLabelText, (m.hpMult / 1.5) * 100, '#e84855')}
          ${renderStatBar('Скорость', `${m.speed}`, (m.speed / 55) * 100, '#38bdf8')}
          ${renderStatBar('Темп стрельбы', `x${fireRate}`, (fireRate / 1.4) * 100, '#f5a623')}
        </div>
        <div class="bestiary-box">
          <div class="bestiary-box-title">Способности и атаки</div>
          ${describeMonsterAbilities(m)}
        </div>
        <div class="bestiary-lore">
          <div class="bestiary-lore-title">Описание и тактика</div>
          ${describeMonsterLore(m)}
        </div>`;
      renderBestiaryPreview(performance.now());
    } else {
      const b = BALL_TYPES[bestiarySelectedId];
      if (!b) {
        detailEl.innerHTML = '<div class="bestiary-lore">Выбери шар слева, чтобы посмотреть его облик и свойства.</div>';
        return;
      }
      const known = isBallDiscovered(save, b.id);
      if (!known) {
        detailEl.innerHTML = `
          <div class="bestiary-stage"><canvas id="bestiary-preview-canvas" width="150" height="112"></canvas></div>
          <div>
            <h3 class="bestiary-detail-title">Неизвестный шар</h3>
            <div class="bestiary-detail-sub">Не изучен</div>
          </div>
          <div class="bestiary-lore">
            <div class="bestiary-lore-title">Как изучить</div>
            Отбей этот шар щитом в бою, чтобы открыть его внешний вид, урон, скорость и особые эффекты.
          </div>`;
        renderBestiaryPreview(performance.now());
        return;
      }
      detailEl.innerHTML = `
        <div class="bestiary-stage" style="background:radial-gradient(circle at 50% 54%, ${b.color}44, #0a0d13 74%);">
          <canvas id="bestiary-preview-canvas" width="150" height="112"></canvas>
        </div>
        <div>
          <h3 class="bestiary-detail-title">${b.name}</h3>
          <div class="bestiary-detail-sub">Радиус: ${b.radius}px • Отскоков: 3 (щит + стены)</div>
        </div>
        <div class="bestiary-bars">
          ${renderStatBar('Урон врагу', `${b.enemyDamage}`, (b.enemyDamage / 5) * 100, '#34d399')}
          ${renderStatBar('Урон щиту', `${b.shieldDamage}`, (b.shieldDamage / 4) * 100, '#e84855')}
          ${renderStatBar('Скорость полёта', `x${b.speedMult}`, (b.speedMult / 2.2) * 100, '#38bdf8')}
        </div>
        <div class="bestiary-box">
          <div class="bestiary-box-title">Особые свойства</div>
          ${describeBallAbilities(b)}
        </div>
        <div class="bestiary-lore">
          <div class="bestiary-lore-title">Описание и советы</div>
          ${describeBallLore(b)}
        </div>`;
      renderBestiaryPreview(performance.now());
    }
  }

  function renderBestiary() {
    const allMonsters = Object.values(MONSTER_TYPES).sort((a, b) => a.unlockWave - b.unlockWave);
    const allBalls = Object.values(BALL_TYPES);
    const mDisc = allMonsters.filter((m) => isMonsterDiscovered(save, m.id)).length;
    const bDisc = allBalls.filter((b) => isBallDiscovered(save, b.id)).length;

    const tabM = document.getElementById('btn-bestiary-tab-monsters');
    const tabB = document.getElementById('btn-bestiary-tab-balls');
    const grid = document.getElementById('bestiary-grid');

    tabM.textContent = `Монстры (${mDisc} / ${allMonsters.length})`;
    tabB.textContent = `Шары (${bDisc} / ${allBalls.length})`;
    tabM.classList.toggle('active', bestiaryTab === 'monsters');
    tabB.classList.toggle('active', bestiaryTab === 'balls');

    if (bestiaryTab === 'monsters') {
      if (!bestiarySelectedId || !MONSTER_TYPES[bestiarySelectedId]) {
        const firstKnown = allMonsters.find((m) => isMonsterDiscovered(save, m.id));
        bestiarySelectedId = (firstKnown || allMonsters[0]).id;
      }
      grid.innerHTML = allMonsters.map((m) => {
        const known = isMonsterDiscovered(save, m.id);
        const sel = m.id === bestiarySelectedId ? ' selected' : '';
        if (!known) {
          return `<button class="bestiary-card locked${sel}" data-bestiary-id="${m.id}">
            <div class="bestiary-head">
              <div class="bestiary-swatch" style="background:#1b212e;border-color:#334155;">?</div>
              <div>
                <div class="bestiary-name">???</div>
                <div class="bestiary-wave">С ${m.unlockWave}-й волны</div>
              </div>
            </div>
          </button>`;
        }
        return `<button class="bestiary-card${sel}" data-bestiary-id="${m.id}">
          <div class="bestiary-head">
            <div class="bestiary-swatch" style="background:${m.color};border-color:${m.accent};"></div>
            <div>
              <div class="bestiary-name">${m.name}</div>
              <div class="bestiary-wave">С ${m.unlockWave}-й в. • ХП ${formatHpNum((1 + (m.unlockWave - 1) * 0.33) * m.hpMult)}</div>
            </div>
          </div>
        </button>`;
      }).join('');
    } else {
      if (!bestiarySelectedId || !BALL_TYPES[bestiarySelectedId]) {
        const firstKnown = allBalls.find((b) => isBallDiscovered(save, b.id));
        bestiarySelectedId = (firstKnown || allBalls[0]).id;
      }
      grid.innerHTML = allBalls.map((b) => {
        const known = isBallDiscovered(save, b.id);
        const sel = b.id === bestiarySelectedId ? ' selected' : '';
        if (!known) {
          return `<button class="bestiary-card locked${sel}" data-bestiary-id="${b.id}">
            <div class="bestiary-head">
              <div class="bestiary-swatch orb" style="background:#1b212e;border-color:#334155;">?</div>
              <div>
                <div class="bestiary-name">???</div>
                <div class="bestiary-wave">Не изучен</div>
              </div>
            </div>
          </button>`;
        }
        return `<button class="bestiary-card${sel}" data-bestiary-id="${b.id}">
          <div class="bestiary-head">
            <div class="bestiary-swatch orb" style="background:${b.color};border-color:${b.accent};"></div>
            <div>
              <div class="bestiary-name">${b.name}</div>
              <div class="bestiary-wave">Урон ${b.enemyDamage} • Щит -${b.shieldDamage}</div>
            </div>
          </div>
        </button>`;
      }).join('');
    }

    grid.querySelectorAll('[data-bestiary-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SFX.tab();
        bestiarySelectedId = btn.getAttribute('data-bestiary-id');
        grid.querySelectorAll('.bestiary-card').forEach((el) => {
          el.classList.toggle('selected', el.getAttribute('data-bestiary-id') === bestiarySelectedId);
        });
        renderBestiaryDetail();
      });
    });

    renderBestiaryDetail();
  }

  function renderMenuStatus() {
    const info = document.getElementById('menu-progress-pill');
    if (info) {
      const sh = getShieldSpec(save.equippedShield) || getShieldSpec('basic');
      const name = escapeHtml(getDisplayPlayerName(save));
      info.innerHTML = `
        <div class="mpf-name"><span>${name}</span><span style="color:${sh.trim};font-size:0.9em;">🛡 ${sh.name}</span></div>
        <span class="mpf-chip">⚔ Волна ${save.currentWave} / ${TOTAL_WAVES}</span>
        <span class="mpf-chip gold">🪙 ${save.coins}</span>
      `;
    }
  }

  function renderUpgradeShieldPreview(now) {
    if (screen !== 'upgrade' || upgradeTab !== 'shield') return;
    const pCanvas = document.getElementById('upg-shield-preview');
    if (!pCanvas) return;
    const c = pCanvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    const W = pCanvas.width;
    const H = pCanvas.height;
    c.clearRect(0, 0, W, H);

    const wLvl = getEquippedWidthLevel(save);
    const dLvl = getEquippedDurabilityLevel(save);
    const aLvl = getEquippedAbilityLevel(save);
    const sh = getEffectiveShieldStats(save.equippedShield, dLvl, aLvl);
    const arcRad = getShieldArcRadians(wLvl);
    const cx = W / 2;
    const cy = H / 2 + 2;
    const bob = Math.round(Math.sin(now * 0.004) * 2.5);

    // Outer arc gauge visualizing upgraded shield width angle!
    c.save();
    c.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(cx, cy, 54, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = sh.trim || '#fde047';
    c.lineWidth = 4;
    c.beginPath();
    c.arc(cx, cy, 54, -Math.PI / 2 - arcRad / 2, -Math.PI / 2 + arcRad / 2);
    c.stroke();
    c.restore();

    // Unique animated aura per shield
    if (sh.id === 'chronos') {
      c.save();
      c.strokeStyle = 'rgba(34, 211, 238, 0.72)';
      c.lineWidth = 2;
      c.setLineDash([6, 4]);
      c.lineDashOffset = -(now * 0.025);
      c.beginPath(); c.arc(cx, cy, 42, 0, Math.PI * 2); c.stroke();
      c.setLineDash([]);
      c.restore();
    } else if (sh.id === 'god') {
      const pulse = 0.25 + Math.sin(now * 0.006) * 0.12;
      c.fillStyle = `rgba(254, 240, 138, ${pulse.toFixed(2)})`;
      c.beginPath(); c.arc(cx, cy + bob, 40, 0, Math.PI * 2); c.fill();
    } else if (sh.id === 'cerberus') {
      for (let k = 0; k < 4; k++) {
        const a = now * 0.003 + (k * Math.PI) / 2;
        c.fillStyle = k % 2 === 0 ? '#fb923c' : '#fde047';
        c.fillRect(Math.round(cx + Math.cos(a) * 38 - 2), Math.round(cy + Math.sin(a) * 38 - 2), 4, 4);
      }
    } else if (sh.id === 'assassin') {
      for (let k = 0; k < 5; k++) {
        const a = -now * 0.004 + k * 1.25;
        c.fillStyle = 'rgba(196, 181, 253, 0.75)';
        c.fillRect(Math.round(cx + Math.cos(a) * 36 - 1), Math.round(cy + Math.sin(a) * 36 - 1), 3, 3);
      }
    }

    // Crisp heraldic pixel-art shield matching the knight's aesthetic
    const sx = cx;
    const sy = cy + bob;
    const sw = 24;
    const shTop = 28;
    const shBot = 33;
    const poly = (pts, col) => {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(Math.round(pts[0][0]), Math.round(pts[0][1]));
      for (let i = 1; i < pts.length; i++) c.lineTo(Math.round(pts[i][0]), Math.round(pts[i][1]));
      c.closePath();
      c.fill();
    };

    // Outline
    poly([
      [sx - sw, sy - shTop], [sx + sw, sy - shTop],
      [sx + sw - 2, sy + 8], [sx + 12, sy + 24], [sx, sy + shBot],
      [sx - 12, sy + 24], [sx - sw + 2, sy + 8],
    ], '#0b0e14');
    // Rim (sh.trim)
    poly([
      [sx - sw + 2, sy - shTop + 2], [sx + sw - 2, sy - shTop + 2],
      [sx + sw - 4, sy + 7], [sx + 10, sy + 22], [sx, sy + shBot - 3],
      [sx - 10, sy + 22], [sx - sw + 4, sy + 7],
    ], sh.trim);
    // Face (sh.color)
    poly([
      [sx - sw + 6, sy - shTop + 6], [sx + sw - 6, sy - shTop + 6],
      [sx + sw - 7, sy + 6], [sx + 8, sy + 18], [sx, sy + shBot - 8],
      [sx - 8, sy + 18], [sx - sw + 7, sy + 6],
    ], sh.color);
    // Half shadow
    poly([
      [sx, sy - shTop + 6], [sx + sw - 6, sy - shTop + 6],
      [sx + sw - 7, sy + 6], [sx + 8, sy + 18], [sx, sy + shBot - 8],
    ], 'rgba(0,0,0,0.22)');
    // Central crest
    c.fillStyle = sh.trim;
    c.fillRect(Math.round(sx - 3), Math.round(sy - 18), 6, 34);
    c.fillRect(Math.round(sx - 13), Math.round(sy - 5), 26, 6);
    c.fillStyle = '#0f172a';
    c.fillRect(Math.round(sx - 5), Math.round(sy - 7), 10, 10);
    c.fillStyle = '#ffffff';
    c.fillRect(Math.round(sx - 2), Math.round(sy - 4), 4, 4);
  }

  // --- Upgrade Menu (Tabbed RPG Hub: Shield Upgrades | Anvil | Achievements) ---
  function renderUpgradeMenu() {
    const coinsEl = document.getElementById('upg-coins');
    const waveEl = document.getElementById('upg-wave-label');
    const waveBiomeEl = document.getElementById('upg-wave-biome');
    const waveTagEl = document.getElementById('upg-wave-tag');
    const shieldNameEl = document.getElementById('upg-shield-name');
    const shieldDescEl = document.getElementById('upg-shield-desc');
    const shieldStatsEl = document.getElementById('upg-shield-stats');
    const btnWidth = document.getElementById('btn-upgrade-width');
    const widthInfo = document.getElementById('upg-width-info');
    const btnStartWave = document.getElementById('btn-start-wave');

    // Sync active tab visuals & panes
    document.querySelectorAll('[data-upg-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-upg-tab') === upgradeTab);
    });
    document.getElementById('upg-pane-shield').classList.toggle('hidden', upgradeTab !== 'shield');
    document.getElementById('upg-pane-anvil').classList.toggle('hidden', upgradeTab !== 'anvil');
    document.getElementById('upg-pane-achievements').classList.toggle('hidden', upgradeTab !== 'achievements');

    const wLvl = getEquippedWidthLevel(save);
    const dLvl = getEquippedDurabilityLevel(save);
    const aLvl = getEquippedAbilityLevel(save);
    const sh = getEffectiveShieldStats(save.equippedShield, dLvl, aLvl);
    const deg = getShieldArcDegrees(wLvl);
    const cost = getWidthUpgradeCost(wLvl);
    const dCost = getDurabilityUpgradeCost(dLvl);
    const aCost = getAbilityUpgradeCost(aLvl);
    const waveCfg = getWaveConfig(save.currentWave);
    const biome = getBiomeForWave(save.currentWave);

    coinsEl.textContent = `🪙 ${save.coins}`;
    waveEl.textContent = `Волна ${save.currentWave} / ${TOTAL_WAVES}`;
    if (waveBiomeEl) waveBiomeEl.textContent = biome.name;
    if (waveTagEl) {
      if (waveCfg.isFinalQueen) {
        waveTagEl.textContent = '♛ ФИНАЛ';
        waveTagEl.className = 'upg-wave-tag';
      } else if (waveCfg.isBossWave) {
        waveTagEl.textContent = '💀 БОСС';
        waveTagEl.className = 'upg-wave-tag';
      } else if (waveCfg.hasElite) {
        waveTagEl.textContent = '★ ЭЛИТКА';
        waveTagEl.className = 'upg-wave-tag elite';
      } else {
        waveTagEl.className = 'upg-wave-tag hidden';
      }
    }

    shieldNameEl.textContent = sh.name;
    shieldNameEl.style.color = sh.trim || '#ffc966';
    if (shieldDescEl) shieldDescEl.textContent = sh.desc;
    shieldStatsEl.innerHTML = `
      <span class="upg-sh-pill">🛡 Пр. ${sh.maxDurability}</span>
      <span class="upg-sh-pill">📐 ${deg}°</span>
      <span class="upg-sh-pill">⚡ Ск. x${sh.speedMult}</span>
      ${sh.extraLives > 0 ? `<span class="upg-sh-pill" style="color:#fef08a;">❤ +${sh.extraLives}</span>` : ''}
    `;

    // Width upgrade card
    document.getElementById('upg-width-lvl').textContent = `Ур. ${wLvl} / ${MAX_WIDTH_LEVEL}`;
    document.getElementById('upg-width-bar').style.width = `${Math.max(4, Math.round((wLvl / MAX_WIDTH_LEVEL) * 100))}%`;
    widthInfo.textContent = wLvl >= MAX_WIDTH_LEVEL
      ? `Текущая дуга: ${deg}° (Максимум)`
      : `Сейчас: ${deg}°  →  След.: ${Math.min(MAX_SHIELD_ARC_DEG, Number((deg + getWidthStep(wLvl)).toFixed(1)))}°`;
    if (wLvl >= MAX_WIDTH_LEVEL) {
      btnWidth.textContent = 'МАКС. ШИРИНА (180°)';
      btnWidth.disabled = true;
    } else {
      btnWidth.textContent = `+${getWidthStep(wLvl)}°  •  🪙 ${cost}`;
      btnWidth.disabled = save.coins < cost;
    }

    // Durability upgrade card
    const durInfo = document.getElementById('upg-dur-info');
    const btnDur = document.getElementById('btn-upgrade-durability');
    document.getElementById('upg-dur-lvl').textContent = `Ур. ${dLvl} / ${MAX_DURABILITY_LEVEL}`;
    document.getElementById('upg-dur-bar').style.width = `${Math.max(3, Math.round((dLvl / MAX_DURABILITY_LEVEL) * 100))}%`;
    durInfo.textContent = dLvl >= MAX_DURABILITY_LEVEL
      ? `Прочность: ${sh.maxDurability} (Максимум)`
      : `Сейчас: ${sh.maxDurability}  →  +${getDurabilityStep(dLvl)} прочности`;
    if (dLvl >= MAX_DURABILITY_LEVEL) {
      btnDur.textContent = 'МАКС. ПРОЧНОСТЬ';
      btnDur.disabled = true;
    } else {
      btnDur.textContent = `+${getDurabilityStep(dLvl)} пр.  •  🪙 ${dCost}`;
      btnDur.disabled = save.coins < dCost;
    }

    // Ability upgrade card
    const abilInfo = document.getElementById('upg-abil-info');
    const btnAbil = document.getElementById('btn-upgrade-ability');
    document.getElementById('upg-abil-lvl').textContent = `Ур. ${aLvl} / ${MAX_ABILITY_LEVEL}`;
    document.getElementById('upg-abil-bar').style.width = `${Math.max(3, Math.round((aLvl / MAX_ABILITY_LEVEL) * 100))}%`;
    abilInfo.textContent = sh.abilitySummary;
    if (aLvl >= MAX_ABILITY_LEVEL) {
      btnAbil.textContent = 'МАКС. АБИЛКА';
      btnAbil.disabled = true;
    } else {
      btnAbil.textContent = `Усилить  •  🪙 ${aCost}`;
      btnAbil.disabled = save.coins < aCost;
    }

    btnStartWave.textContent = save.currentWave === TOTAL_WAVES
      ? '♛ ТРОННЫЙ ЗАЛ (ВОЛНА 111)'
      : `⚔ В БОЙ: ВОЛНА ${save.currentWave}`;

    // Tab notification badges (craftable shields & claimable achievements)
    let craftableCount = 0;
    for (const id of SHIELD_ORDER) {
      const sp = getShieldSpec(id);
      const owned = save.ownedShields.includes(id);
      const matHave = sp.craftMaterial ? (save.materials[sp.craftMaterial] || 0) : 1;
      if (!owned && save.coins >= sp.craftCostCoins && matHave >= 1) craftableCount++;
    }
    const anvilBadge = document.getElementById('upg-badge-anvil');
    if (anvilBadge) {
      anvilBadge.textContent = String(craftableCount);
      anvilBadge.classList.toggle('hidden', craftableCount === 0);
    }

    let claimableAch = 0;
    if (areAchievementsUnlocked(save)) {
      for (const ach of ACHIEVEMENTS) {
        if (ach.check(save) && !save.claimedAchievements.includes(ach.id)) claimableAch++;
      }
    }
    const achBadge = document.getElementById('upg-badge-ach');
    if (achBadge) {
      achBadge.textContent = String(claimableAch);
      achBadge.classList.toggle('hidden', claimableAch === 0);
    }

    // Tab 3: Achievements
    const achBox = document.getElementById('achievements-list');
    achBox.innerHTML = '';
    if (!areAchievementsUnlocked(save)) {
      const pct = Math.min(100, Math.round(((save.highestWaveReached || 1) / 10) * 100));
      const lockDiv = document.createElement('div');
      lockDiv.className = 'ach-locked-banner';
      lockDiv.innerHTML = `
        <div style="font-size:clamp(26px, 4.2cqw, 76px);line-height:1.1;">🔒</div>
        <h4>Доска достижений закрыта до 10-й волны</h4>
        <p>Дойди до 10-й волны и одолей первого босса, чтобы открыть награды за достижения.</p>
        <div class="upg-prog-bg" style="max-width:70%;margin:0 auto 1.4cqh;"><div class="upg-prog-fill" style="width:${pct}%;"></div></div>
        <div style="font-size:clamp(11px, 1.35cqw, 26px);color:#ffc966;font-weight:800;">Прогресс: Волна ${save.highestWaveReached} / 10</div>
      `;
      achBox.appendChild(lockDiv);
    } else {
      for (const ach of ACHIEVEMENTS) {
        const done = ach.check(save);
        const claimed = save.claimedAchievements.includes(ach.id);
        const row = document.createElement('div');
        row.className = 'ach-card' + (claimed ? ' claimed' : (done ? ' ready' : ''));
        const btnHtml = claimed
          ? `<span class="badge badge-done">✓ Получено</span>`
          : done
            ? `<button class="btn-sm btn-gold" data-claim-ach="${ach.id}">Забрать +${ach.reward} 🪙</button>`
            : `<span class="badge">🪙 +${ach.reward}</span>`;
        row.innerHTML = `<div><div class="item-title">${claimed ? '✅' : (done ? '🌟' : '🏆')} ${ach.name}</div><div class="item-sub">${ach.desc}</div></div><div class="item-act">${btnHtml}</div>`;
        achBox.appendChild(row);
      }
      achBox.querySelectorAll('[data-claim-ach]').forEach((btn) => {
        btn.addEventListener('click', () => {
          SFX.unlock();
          const res = claimAchievement(save, btn.getAttribute('data-claim-ach'));
          if (res.ok) {
            SFX.coin();
            persistSave(save);
            showToast(`Награда получена: +${res.reward} монет!`);
            renderUpgradeMenu();
          }
        });
      });
    }

    // Tab 2: Anvil (6-Card Shield Grid)
    const anvilBox = document.getElementById('anvil-list');
    anvilBox.innerHTML = '';
    for (const id of SHIELD_ORDER) {
      const sp = getShieldSpec(id);
      const owned = save.ownedShields.includes(id);
      const equipped = save.equippedShield === id;
      const matHave = sp.craftMaterial ? (save.materials[sp.craftMaterial] || 0) : 1;
      const canCraft = !owned && save.coins >= sp.craftCostCoins && matHave >= 1;
      const card = document.createElement('div');
      card.className = 'anvil-card' + (equipped ? ' equipped' : (canCraft ? ' craftable' : ''));

      let actionHtml = '';
      if (equipped) {
        actionHtml = `<span class="badge badge-active" style="text-align:center;">✓ Надето (шир. ур. ${save.shieldWidthLevels[id] || 1})</span>`;
      } else if (owned) {
        actionHtml = `<button class="btn-sm" data-equip-shield="${id}">Надеть (ур. ${save.shieldWidthLevels[id] || 1})</button>`;
      } else {
        const matLabel = sp.craftMaterial ? `${sp.materialName}: ${matHave}/1 • В.${sp.unlockWave}` : '';
        actionHtml = `<button class="btn-sm btn-gold" data-craft-shield="${id}" ${canCraft ? '' : 'disabled'}>⚒ Крафт • 🪙 ${sp.craftCostCoins}</button><div class="mat-hint" style="text-align:center;">${matLabel}</div>`;
      }

      card.innerHTML = `
        <div>
          <div class="anvil-head">
            <div class="anvil-emblem" style="background:${sp.color};border-color:${sp.trim};color:${sp.trim};">🛡</div>
            <div>
              <div class="item-title" style="color:${sp.trim};">${sp.name}</div>
              <div class="dur-tag">Прочность ${sp.maxDurability} • Ск. x${sp.speedMult}</div>
            </div>
          </div>
          <div class="item-sub" style="margin-top:6px;">${sp.desc}</div>
        </div>
        <div class="anvil-foot">${actionHtml}</div>
      `;
      anvilBox.appendChild(card);
    }

    anvilBox.querySelectorAll('[data-equip-shield]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SFX.unlock();
        SFX.equip();
        equipShield(save, btn.getAttribute('data-equip-shield'));
        persistSave(save);
        renderUpgradeMenu();
      });
    });

    anvilBox.querySelectorAll('[data-craft-shield]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SFX.unlock();
        const id = btn.getAttribute('data-craft-shield');
        const res = craftShield(save, id);
        if (res.ok) {
          SFX.craft();
          persistSave(save);
          showToast(`Скрафчен ${getShieldSpec(id).name}! Ширина сброшена до 1 ур.`);
          renderUpgradeMenu();
        }
      });
    });

    renderUpgradeShieldPreview(performance.now());
  }

  // --- Combat Simulation ---
  // === RATING SCREEN & ELO APPLICATION ===
  function applyPvpRatingResult(modeKey, oppRating, outcome, isRanked) {
    if (!isRanked) {
      return { ranked: false, delta: 0, newRating: save.pvpRating || 1000, rank: getRankInfo(save.pvpRating || 1000) };
    }
    const cur = typeof save.pvpRating === 'number' ? save.pvpRating : 1000;
    const delta = calcEloDelta(cur, oppRating, outcome);
    save.pvpRating = Math.max(0, cur + delta);
    if (!save.pvpStats) {
      save.pvpStats = { streak: 0, bestStreak: 0, duel: { w: 0, l: 0 }, hot_potato: { w: 0, l: 0 }, tennis: { w: 0, l: 0 } };
    }
    const bucket = save.pvpStats[modeKey] || (save.pvpStats[modeKey] = { w: 0, l: 0 });
    if (outcome === 'win') {
      bucket.w += 1;
      save.pvpStats.streak = (save.pvpStats.streak || 0) + 1;
      if (save.pvpStats.streak > (save.pvpStats.bestStreak || 0)) save.pvpStats.bestStreak = save.pvpStats.streak;
    } else {
      bucket.l += 1;
      save.pvpStats.streak = 0;
    }
    persistSave(save);
    return { ranked: true, delta, newRating: save.pvpRating, rank: getRankInfo(save.pvpRating) };
  }

  function renderRatingScreen() {
    const rating = typeof save.pvpRating === 'number' ? save.pvpRating : 1000;
    const info = getRankInfo(rating);
    const emb = document.getElementById('rating-emblem');
    const rName = document.getElementById('rating-rank-name');
    const rPts = document.getElementById('rating-points');
    const rNext = document.getElementById('rating-next-label');
    const rBar = document.getElementById('rating-next-bar');
    const rStreaks = document.getElementById('rating-streaks');
    const list = document.getElementById('rating-mode-list');

    emb.textContent = info.icon;
    emb.style.borderColor = info.color;
    rName.textContent = info.name.toUpperCase();
    rName.style.color = info.color;
    rPts.textContent = `${rating} ELO`;
    if (info.next) {
      const span = Math.max(1, info.next.min - info.min);
      const pct = Math.max(0, Math.min(100, ((rating - info.min) / span) * 100));
      rNext.textContent = `До ранга «${info.next.name}»: ${info.next.min - rating} очков`;
      rBar.style.width = `${pct.toFixed(1)}%`;
      rBar.style.background = info.color;
    } else {
      rNext.textContent = 'Максимальный ранг достигнут!';
      rBar.style.width = '100%';
      rBar.style.background = info.color;
    }

    const st = save.pvpStats || { streak: 0, bestStreak: 0, duel: { w: 0, l: 0 }, hot_potato: { w: 0, l: 0 }, tennis: { w: 0, l: 0 } };
    rStreaks.innerHTML = `Текущая серия побед: <strong style="color:#ffc966;">${st.streak || 0}</strong><br>Лучшая серия: <strong style="color:#34d399;">${st.bestStreak || 0}</strong>`;

    const modes = [
      { key: 'duel', icon: '🛡', name: 'Дуэль Щитоносцев', sub: 'PvP 1 на 1 (Честный бой)' },
      { key: 'hot_potato', icon: '🥔', name: 'Горячая картошка', sub: 'Онлайн-дуэль' },
      { key: 'tennis', icon: '🎾', name: 'Теннис', sub: 'Онлайн-дуэль' },
    ];
    list.innerHTML = modes.map((m) => {
      const b = st[m.key] || { w: 0, l: 0 };
      const tot = b.w + b.l;
      const wr = tot > 0 ? Math.round((b.w / tot) * 100) : 0;
      return `<div class="rating-mode-card">
        <div>
          <div style="font-weight:800;font-size:clamp(13px, 1.5cqw, 30px);color:#f3f4f6;">${m.icon} ${m.name}</div>
          <div style="font-size:clamp(10.5px, 1.18cqw, 23px);color:#9aa4b2;margin-top:0.4cqh;">${m.sub}</div>
        </div>
        <div style="text-align:right;font-size:clamp(12px, 1.4cqw, 28px);">
          <div><span style="color:#34d399;font-weight:800;">${b.w} В</span> / <span style="color:#ff8a93;font-weight:800;">${b.l} П</span></div>
          <div style="font-size:clamp(10.5px, 1.18cqw, 23px);color:#ffc966;margin-top:0.35cqh;">Винрейт: ${wr}%</div>
        </div>
      </div>`;
    }).join('');
  }

  // === MULTIPLAYER ENGINE (WebRTC P2P Room Code + Manual SDP + Local BroadcastChannel) ===
  const MP = {
    role: null, // 'host' | 'guest'
    mode: 'coop', // 'coop' | 'pvp_duel' | 'hot_potato' | 'tennis'
    wave: 1,
    pvpFair: true, // true = Честный бой (Рейтинг), false = Свои прокачки (Фан)
    roomCode: '',
    connected: false,
    guestReady: false,
    hostPostReady: false,
    guestPostReady: false,
    postAction: null, // 'next_wave' | 'retry_wave' | 'rematch'
    guestProfile: null,
    hostProfile: null,
    pingMs: 0,
    lastRxTime: 0,
    remoteInput: { mx: 0, my: 0, aimAngle: -Math.PI / 2 },
    sendAccum: 0,
    snapAccum: 0,
    pingAccum: 0,
    snapSeq: 0,
    lastSnapSeq: -1,
    peer: null,
    conn: null,
    bc: null,
    rtcPc: null,
    rtcDc: null,
    transportKind: null, // 'peerjs' | 'bc' | 'manual'
    joinTimeoutId: null,
    reconnectAttempts: 0,
    isOnline() { return Boolean(this.connected && this.role); },
    isRankedMatch() {
      if (this.transportKind === 'bc') return false;
      if (this.mode === 'pvp_duel' && !this.pvpFair) return false;
      return this.mode === 'pvp_duel' || this.mode === 'hot_potato' || this.mode === 'tennis';
    },
    getOpponentRating() {
      const prof = this.role === 'host' ? this.guestProfile : this.hostProfile;
      return (prof && typeof prof.pvpRating === 'number') ? prof.pvpRating : 1000;
    },
    getHostName() {
      if (this.role === 'host') return getDisplayPlayerName(save);
      return (this.hostProfile && this.hostProfile.name) ? this.hostProfile.name : 'Shieldbearer';
    },
    getGuestName() {
      if (this.role === 'guest') return getDisplayPlayerName(save);
      return (this.guestProfile && this.guestProfile.name) ? this.guestProfile.name : 'Игрок 2';
    },
    getLocalProfile() {
      const wLvl = getEquippedWidthLevel(save);
      const dLvl = getEquippedDurabilityLevel(save);
      const aLvl = getEquippedAbilityLevel(save);
      const sh = getEffectiveShieldStats(save.equippedShield, dLvl, aLvl);
      return {
        name: getDisplayPlayerName(save),
        shieldId: save.equippedShield,
        shieldName: sh.name,
        widthLvl: wLvl,
        durLvl: dLvl,
        abilLvl: aLvl,
        maxDur: sh.maxDurability,
        pvpRating: typeof save.pvpRating === 'number' ? save.pvpRating : 1000,
        seenDialogues: Array.isArray(save.seenDialogues) ? save.seenDialogues.slice() : [],
      };
    },
    clearJoinTimeout() {
      if (this.joinTimeoutId) {
        clearTimeout(this.joinTimeoutId);
        this.joinTimeoutId = null;
      }
    },
    send(msg) {
      if (!msg) return;
      try {
        if (this.transportKind === 'bc' && this.bc) {
          this.bc.postMessage({ from: this.role, payload: msg });
        } else if (this.transportKind === 'peerjs' && this.conn && this.conn.open) {
          this.conn.send(msg);
        } else if (this.transportKind === 'manual' && this.rtcDc && this.rtcDc.readyState === 'open') {
          this.rtcDc.send(JSON.stringify(msg));
        }
      } catch (_) {}
    },
    syncLobbyNow() {
      if (!this.connected) return;
      if (this.role === 'host') {
        this.send({ t: 'lobby_sync', mode: this.mode, wave: this.wave, pvpFair: this.pvpFair, hostProfile: this.getLocalProfile() });
      } else if (this.role === 'guest') {
        this.send({ t: 'hello', profile: this.getLocalProfile() });
      }
    },
    disconnect(silent) {
      this.clearJoinTimeout();
      if (this.connected && !silent) {
        this.send({ t: 'bye' });
      }
      try { if (this.conn) this.conn.close(); } catch (_) {}
      try { if (this.peer) this.peer.destroy(); } catch (_) {}
      try { if (this.bc) this.bc.close(); } catch (_) {}
      try { if (this.rtcDc) this.rtcDc.close(); } catch (_) {}
      try { if (this.rtcPc) this.rtcPc.close(); } catch (_) {}
      this.peer = null;
      this.conn = null;
      this.bc = null;
      this.rtcPc = null;
      this.rtcDc = null;
      this.transportKind = null;
      this.role = null;
      this.connected = false;
      this.guestReady = false;
      this.hostPostReady = false;
      this.guestPostReady = false;
      this.guestProfile = null;
      this.hostProfile = null;
      this.roomCode = '';
      this.pingMs = 0;
      this.lastSnapSeq = -1;
      this.reconnectAttempts = 0;
      if (!silent) renderMpLobby();
    },
    createRoom() {
      this.disconnect(true);
      this.role = 'host';
      this.wave = Math.max(1, save.currentWave || 1);
      this.roomCode = String(100000 + Math.floor(Math.random() * 899999));
      this.guestReady = false;
      this.guestProfile = null;

      // 1. Local same-browser 2-tab instant channel
      if (typeof BroadcastChannel !== 'undefined') {
        this.bc = new BroadcastChannel('tls_mp_room_' + this.roomCode);
        this.bc.onmessage = (ev) => {
          const d = ev.data;
          if (!d || d.from === 'host') return;
          if (d.payload && d.payload.t === 'bc_join') {
            this.transportKind = 'bc';
            this.connected = true;
            this.lastRxTime = performance.now();
            this.send({ t: 'bc_ack', mode: this.mode, wave: this.wave, pvpFair: this.pvpFair, hostProfile: this.getLocalProfile() });
            if (screen === 'combat' && combat && combat.reconnectPaused) {
              this.resumeCoopAfterReconnect();
            } else {
              showToast('Друг подключился (локальная вкладка)!');
              renderMpLobby();
            }
            return;
          }
          if (this.transportKind === 'bc') this.onMessage(d.payload);
        };
      }

      // 2. Online WebRTC via PeerJS signaling (clean STUN)
      if (typeof window.Peer === 'function') {
        try {
          const peerId = 'tls-shieldbearer-' + this.roomCode;
          this.peer = new window.Peer(peerId);
          this.peer.on('connection', (conn) => {
            if (this.connected && this.transportKind !== 'peerjs') return;
            this.conn = conn;
            this.transportKind = 'peerjs';
            conn.on('open', () => {
              this.connected = true;
              this.lastRxTime = performance.now();
              this.send({ t: 'lobby_sync', mode: this.mode, wave: this.wave, pvpFair: this.pvpFair, hostProfile: this.getLocalProfile() });
              if (screen === 'combat' && combat && combat.reconnectPaused) {
                this.resumeCoopAfterReconnect();
              } else {
                showToast('Друг подключился по сети!');
                renderMpLobby();
              }
            });
            conn.on('data', (data) => this.onMessage(data));
            conn.on('close', () => this.handlePeerDrop());
          });
          this.peer.on('error', () => {
            // PeerJS unavailable -> BroadcastChannel & Manual SDP still work
          });
        } catch (_) {}
      }

      renderMpLobby();
    },
    resumeCoopAfterReconnect() {
      if (!combat || !combat.isCoop) return;
      combat.reconnectPaused = false;
      combat.reconnectTimer = 0;
      uiMpReconnect.classList.add('hidden');
      this.send({ t: 'start_match', mode: 'coop', wave: combat.cfg.wave, pvpFair: this.pvpFair, hostProfile: this.getLocalProfile(), reconnect: true });
      showToast('Напарник переподключился! Бой продолжается.');
      lockMouseInGame();
    },
    joinRoom(rawCode, isReconnect) {
      const code = String(rawCode || '').replace(/[^0-9A-Za-z]/g, '').trim();
      if (!code) {
        showToast('Введи код комнаты!');
        return;
      }
      if (!isReconnect) this.disconnect(true);
      this.role = 'guest';
      this.roomCode = code;
      if (!isReconnect) this.guestReady = false;

      let localConnected = false;
      if (typeof BroadcastChannel !== 'undefined') {
        try { if (this.bc) this.bc.close(); } catch (_) {}
        this.bc = new BroadcastChannel('tls_mp_room_' + code);
        this.bc.onmessage = (ev) => {
          const d = ev.data;
          if (!d || d.from === 'guest') return;
          if (d.payload && d.payload.t === 'bc_ack') {
            localConnected = true;
            this.clearJoinTimeout();
            this.transportKind = 'bc';
            this.connected = true;
            this.reconnectAttempts = 0;
            this.lastRxTime = performance.now();
            this.mode = d.payload.mode || 'coop';
            this.wave = d.payload.wave || 1;
            this.pvpFair = d.payload.pvpFair !== false;
            this.hostProfile = d.payload.hostProfile || null;
            this.send({ t: 'hello', profile: this.getLocalProfile() });
            showToast('Подключено к комнате (локальная вкладка)!');
            renderMpLobby();
            return;
          }
          if (this.transportKind === 'bc') this.onMessage(d.payload);
        };
        this.bc.postMessage({ from: 'guest', payload: { t: 'bc_join' } });
      }

      // After 250ms, if no local tab responded, connect online via PeerJS WebRTC with 8s STUN timeout
      setTimeout(() => {
        if (localConnected || this.role !== 'guest' || this.roomCode !== code) return;
        if (typeof window.Peer !== 'function') {
          showToast('Нет сети для PeerJS — используй резервный ручной код ниже.');
          document.getElementById('mp-manual-panel').classList.remove('hidden');
          renderMpLobby();
          return;
        }
        this.clearJoinTimeout();
        this.joinTimeoutId = setTimeout(() => {
          if (!this.connected && this.role === 'guest' && this.roomCode === code) {
            showToast('Таймаут 8 сек: NAT/сеть блокирует P2P. Попробуй другой Wi-Fi или ручной код ниже.');
            document.getElementById('mp-manual-panel').classList.remove('hidden');
            renderMpLobby();
          }
        }, 8000);
        try {
          try { if (this.peer) this.peer.destroy(); } catch (_) {}
          this.peer = new window.Peer();
          this.peer.on('open', () => {
            const conn = this.peer.connect('tls-shieldbearer-' + code, { reliable: false });
            this.conn = conn;
            this.transportKind = 'peerjs';
            conn.on('open', () => {
              this.clearJoinTimeout();
              this.connected = true;
              this.reconnectAttempts = 0;
              this.lastRxTime = performance.now();
              this.send({ t: 'hello', profile: this.getLocalProfile() });
              showToast('Подключено к комнате по сети!');
              renderMpLobby();
            });
            conn.on('data', (data) => this.onMessage(data));
            conn.on('close', () => this.handlePeerDrop());
            conn.on('error', () => showToast('Не удалось подключиться. Проверь код комнаты.'));
          });
          this.peer.on('error', () => {
            if (!this.connected) {
              showToast('Комната не найдена или сеть блокирует P2P.');
              renderMpLobby();
            }
          });
        } catch (_) {}
      }, 250);

      renderMpLobby();
    },
    async createManualOffer() {
      this.disconnect(true);
      this.role = 'host';
      this.transportKind = 'manual';
      this.wave = Math.max(1, save.currentWave || 1);
      const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
      this.rtcPc = pc;
      const dc = pc.createDataChannel('tls', { ordered: false, maxRetransmits: 0 });
      this.rtcDc = dc;
      dc.onopen = () => {
        this.connected = true;
        this.lastRxTime = performance.now();
        this.send({ t: 'lobby_sync', mode: this.mode, wave: this.wave, pvpFair: this.pvpFair, hostProfile: this.getLocalProfile() });
        showToast('Ручное P2P-соединение установлено!');
        renderMpLobby();
      };
      dc.onmessage = (ev) => { try { this.onMessage(JSON.parse(ev.data)); } catch (_) {} };
      dc.onclose = () => this.handlePeerDrop();
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await new Promise((resolve) => {
        if (pc.iceGatheringState === 'complete') return resolve();
        pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === 'complete') resolve(); };
        setTimeout(resolve, 2500);
      });
      return 'TLS-OFFER:' + encodeBase64Utf8(JSON.stringify(pc.localDescription));
    },
    async acceptManualOffer(code) {
      const trimmed = String(code || '').trim();
      if (!trimmed.startsWith('TLS-OFFER:')) throw new Error('bad_offer');
      this.disconnect(true);
      this.role = 'guest';
      this.transportKind = 'manual';
      const desc = JSON.parse(decodeBase64Utf8(trimmed.slice(10)));
      const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
      this.rtcPc = pc;
      pc.ondatachannel = (ev) => {
        this.rtcDc = ev.channel;
        this.rtcDc.onopen = () => {
          this.connected = true;
          this.lastRxTime = performance.now();
          this.send({ t: 'hello', profile: this.getLocalProfile() });
          showToast('Подключено к Хосту!');
          renderMpLobby();
        };
        this.rtcDc.onmessage = (e) => { try { this.onMessage(JSON.parse(e.data)); } catch (_) {} };
        this.rtcDc.onclose = () => this.handlePeerDrop();
      };
      await pc.setRemoteDescription(desc);
      const ans = await pc.createAnswer();
      await pc.setLocalDescription(ans);
      await new Promise((resolve) => {
        if (pc.iceGatheringState === 'complete') return resolve();
        pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === 'complete') resolve(); };
        setTimeout(resolve, 2500);
      });
      return 'TLS-ANS:' + encodeBase64Utf8(JSON.stringify(pc.localDescription));
    },
    async applyManualAnswer(code) {
      const trimmed = String(code || '').trim();
      if (!trimmed.startsWith('TLS-ANS:') || !this.rtcPc) throw new Error('bad_answer');
      const desc = JSON.parse(decodeBase64Utf8(trimmed.slice(8)));
      await this.rtcPc.setRemoteDescription(desc);
    },
    handlePeerDrop(fromBye) {
      if (!this.connected) return;
      this.connected = false;
      uiMpEsc.classList.add('hidden');

      // Case 1: Co-op mid-wave -> Host pauses 15s for Guest auto-reconnect + Play Solo option
      if (screen === 'combat' && combat && combat.isCoop && combat.status === 'playing') {
        if (this.role === 'host') {
          combat.reconnectPaused = true;
          combat.reconnectTimer = 15.0;
          unlockMouseInGame();
          uiMpReconnect.classList.remove('hidden');
          document.getElementById('mp-reconnect-desc').textContent = 'Соединение с гостем прервалось. Ждём авто-переподключение: 15 с...';
          showToast('Гость отключился — пауза 15 сек или «Доиграть одному».');
          return;
        } else {
          // Guest dropped: if accidental (not bye) and PeerJS, try auto-reconnect up to 3 times
          persistSave(save);
          if (!fromBye && this.transportKind === 'peerjs' && this.roomCode && this.reconnectAttempts < 3) {
            this.reconnectAttempts += 1;
            showToast(`Связь прервалась! Переподключение (${this.reconnectAttempts}/3)...`);
            setTimeout(() => {
              if (!this.connected && this.role === 'guest' && this.roomCode) {
                this.joinRoom(this.roomCode, true);
              }
            }, 2200);
            return;
          }
          showToast('Хост отключился. Собранные монеты и Бестиарий сохранены.');
          setScreen('mp_lobby');
          return;
        }
      }

      // Case 2: Ranked PvP or Online Minigame mid-match -> opponent left = technical win!
      if ((screen === 'pvp_duel' && pvpDuel && !pvpDuel.winner) || (screen === 'minigame' && minigame && minigame.opponentType === 'net' && !minigame.winner)) {
        const modeKey = screen === 'pvp_duel' ? 'duel' : minigame.gameId;
        const ranked = this.isRankedMatch();
        const rRes = applyPvpRatingResult(modeKey, this.getOpponentRating(), 'win', ranked);
        if (pvpDuel) pvpDuel.winner = this.role;
        if (minigame) minigame.winner = this.role === 'host' ? 'player' : 'opponent';
        SFX.win();
        const note = rRes.ranked
          ? `Соперник покинул матч! Техническая победа: +${rRes.delta} ELO (теперь ${rRes.newRating}).`
          : 'Соперник покинул матч! Техническая победа (без рейтинга).';
        showResultOverlay('СОПЕРНИК ВЫШЕЛ', note, '#ffc966', [
          { label: 'В лобби', primary: true, onClick: () => setScreen('mp_lobby') },
        ]);
        return;
      }

      showToast('Соединение с другом потеряно.');
      if (screen === 'combat' || screen === 'minigame' || screen === 'pvp_duel') {
        setScreen('mp_lobby');
      } else {
        renderMpLobby();
      }
    },
    convertCoopToSolo() {
      if (!combat || !combat.isCoop) return;
      // Scale remaining HP of living enemies & boss back down to solo balance (/ 1.65)
      for (const e of combat.enemies) {
        e.hp = Math.max(0.5, Number((e.hp / 1.65).toFixed(2)));
        e.maxHp = Math.max(1, Math.round(e.maxHp / 1.65));
      }
      combat.isCoop = false;
      combat.guest = null;
      combat.guestShieldState = null;
      combat.reconnectPaused = false;
      combat.reconnectTimer = 0;
      uiMpReconnect.classList.add('hidden');
      uiMpTopBar.classList.add('hidden');
      showToast('Продолжаем волну в соло! HP врагов возвращено к соло-балансу.');
      lockMouseInGame();
    },
    leaveOnlineMatch() {
      const inPvp = screen === 'pvp_duel' && pvpDuel && !pvpDuel.winner;
      const inMg = screen === 'minigame' && minigame && minigame.opponentType === 'net' && !minigame.winner;
      if ((inPvp || inMg) && this.isRankedMatch()) {
        const modeKey = inPvp ? 'duel' : minigame.gameId;
        const rRes = applyPvpRatingResult(modeKey, this.getOpponentRating(), 'leave', true);
        showToast(`Выход из рейтингового матча: ${rRes.delta} ELO (теперь ${rRes.newRating})`);
      }
      uiMpEsc.classList.add('hidden');
      this.disconnect(false);
      setScreen('mp_lobby');
    },
    tryAutoStartPostMatch() {
      if (this.role !== 'host' || !this.connected) return;
      if (this.hostPostReady && this.guestPostReady) {
        this.hostPostReady = false;
        this.guestPostReady = false;
        uiOverlay.classList.add('hidden');
        launchMpMatchFromHost();
      }
    },
    onMessage(msg) {
      if (!msg || typeof msg !== 'object') return;
      this.lastRxTime = performance.now();
      if (msg.t === 'bye') {
        this.handlePeerDrop(true);
        return;
      }
      if (msg.t === 'ping') {
        this.send({ t: 'pong', ts: msg.ts });
        return;
      }
      if (msg.t === 'pong') {
        this.pingMs = Math.max(1, Math.round(performance.now() - msg.ts));
        if (screen === 'mp_lobby') renderMpLobby();
        return;
      }
      if (msg.t === 'hello' && this.role === 'host') {
        this.guestProfile = msg.profile || null;
        this.send({ t: 'lobby_sync', mode: this.mode, wave: this.wave, pvpFair: this.pvpFair, hostProfile: this.getLocalProfile() });
        renderMpLobby();
        return;
      }
      if (msg.t === 'lobby_sync' && this.role === 'guest') {
        this.mode = msg.mode || 'coop';
        this.wave = msg.wave || 1;
        this.pvpFair = msg.pvpFair !== false;
        this.hostProfile = msg.hostProfile || null;
        renderMpLobby();
        return;
      }
      if (msg.t === 'ready' && this.role === 'host') {
        this.guestReady = Boolean(msg.v);
        renderMpLobby();
        return;
      }
      if (msg.t === 'post_ready') {
        if (this.role === 'host') {
          this.guestPostReady = Boolean(msg.v);
          this.updatePostReadyButtonUI();
          this.tryAutoStartPostMatch();
        } else {
          this.hostPostReady = Boolean(msg.v);
          this.updatePostReadyButtonUI();
        }
        return;
      }
      if (msg.t === 'input' && this.role === 'host') {
        this.remoteInput.mx = msg.mx || 0;
        this.remoteInput.my = msg.my || 0;
        if (typeof msg.a === 'number') this.remoteInput.aimAngle = msg.a;
        return;
      }
      if (msg.t === 'start_match' && this.role === 'guest') {
        this.mode = msg.mode;
        this.wave = msg.wave || 1;
        this.pvpFair = msg.pvpFair !== false;
        this.hostProfile = msg.hostProfile || this.hostProfile;
        this.hostPostReady = false;
        this.guestPostReady = false;
        this.lastSnapSeq = -1;
        if (msg.mode === 'coop') {
          startCoopWaveGuest(msg.wave, msg.hostProfile);
        } else if (msg.mode === 'pvp_duel') {
          startPvpDuelGuest(msg.hostProfile, this.pvpFair);
        } else {
          startMinigameGuest(msg.mode);
        }
        return;
      }
      if (msg.t === 'dlg_open' && this.role === 'guest') {
        const dlg = getWaveDialogue(msg.wave);
        if (dlg) {
          markDialogueSeen(save, msg.wave);
          persistSave(save);
          activeDialogue = dlg;
          dialogueLineIdx = 0;
          if (combat) combat.status = 'dialogue';
          unlockMouseInGame();
          showDialogueBox();
        }
        return;
      }
      if (msg.t === 'dlg_sync' && this.role === 'guest') {
        if (msg.closed) {
          activeDialogue = null;
          dialogueFullText = '';
          dialogueRevealChars = 0;
          uiDialogue.classList.add('hidden');
          uiDialogue.classList.remove('dlg-enter');
          if (combat && combat.status === 'dialogue') {
            combat.status = 'playing';
            lockMouseInGame();
          }
        } else if (activeDialogue && typeof msg.lineIdx === 'number') {
          dialogueLineIdx = msg.lineIdx;
          showDialogueBox();
        }
        return;
      }
      if (msg.t === 'snap_combat' && this.role === 'guest') {
        if (typeof msg.seq === 'number' && msg.seq <= this.lastSnapSeq) return;
        this.lastSnapSeq = msg.seq;
        applyCoopSnapshot(msg);
        return;
      }
      if (msg.t === 'snap_minigame' && this.role === 'guest') {
        if (typeof msg.seq === 'number' && msg.seq <= this.lastSnapSeq) return;
        this.lastSnapSeq = msg.seq;
        applyMinigameSnapshot(msg);
        return;
      }
      if (msg.t === 'snap_pvp' && this.role === 'guest') {
        if (typeof msg.seq === 'number' && msg.seq <= this.lastSnapSeq) return;
        this.lastSnapSeq = msg.seq;
        applyPvpSnapshot(msg);
        return;
      }
      if (msg.t === 'event' && this.role === 'guest') {
        handleMpClientEvent(msg);
        return;
      }
      if (msg.t === 'return_lobby') {
        uiOverlay.classList.add('hidden');
        uiMpEsc.classList.add('hidden');
        setScreen('mp_lobby');
      }
    },
    updatePostReadyButtonUI() {
      const btn = document.getElementById('btn-mp-post-ready');
      if (!btn) return;
      const myReady = this.role === 'host' ? this.hostPostReady : this.guestPostReady;
      const oppReady = this.role === 'host' ? this.guestPostReady : this.hostPostReady;
      const baseLabel = btn.getAttribute('data-base-label') || 'Готов к следующему';
      const cnt = (myReady ? 1 : 0) + (oppReady ? 1 : 0);
      btn.textContent = `${myReady ? 'Готов ✓' : baseLabel} (${cnt}/2)`;
    },
    tickNetwork(dt) {
      if (screen === 'combat' && combat && combat.isCoop && combat.reconnectPaused && this.role === 'host') {
        combat.reconnectTimer = Math.max(0, combat.reconnectTimer - dt);
        const sec = Math.ceil(combat.reconnectTimer);
        const desc = document.getElementById('mp-reconnect-desc');
        if (desc) desc.textContent = `Соединение с гостем прервалось. Ждём авто-переподключение: ${sec} с...`;
        if (combat.reconnectTimer <= 0) {
          this.convertCoopToSolo();
        }
        return;
      }
      if (!this.connected) return;
      this.pingAccum += dt;
      if (this.pingAccum >= 1.5) {
        this.pingAccum = 0;
        this.send({ t: 'ping', ts: performance.now() });
      }
      if (this.role === 'guest' && (screen === 'combat' || screen === 'minigame' || screen === 'pvp_duel')) {
        this.sendAccum += dt;
        if (this.sendAccum >= 1 / 60) {
          this.sendAccum = 0;
          let mx = 0, my = 0;
          if (keys['KeyW'] || keys['ArrowUp']) my -= 1;
          if (keys['KeyS'] || keys['ArrowDown']) my += 1;
          if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
          if (keys['KeyD'] || keys['ArrowRight']) mx += 1;
          const aimA = Math.atan2(mouse.aimDy, mouse.aimDx);
          this.send({ t: 'input', mx, my, a: Number(aimA.toFixed(3)) });
        }
      }
      if (this.role === 'host') {
        this.snapAccum += dt;
        if (this.snapAccum >= 1 / 30) {
          this.snapAccum = 0;
          if (screen === 'combat' && combat && combat.isCoop && !combat.reconnectPaused) {
            this.send(packCoopSnapshot());
          } else if (screen === 'minigame' && minigame && minigame.opponentType === 'net') {
            this.send(packMinigameSnapshot());
          } else if (screen === 'pvp_duel' && pvpDuel) {
            this.send(packPvpSnapshot());
          }
        }
      }
    },
  };

  function populateLobbyShieldSelect(selEl) {
    if (!selEl) return;
    selEl.innerHTML = '';
    for (const id of save.ownedShields) {
      const sp = getShieldSpec(id);
      if (!sp) continue;
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = sp.name;
      if (id === save.equippedShield) opt.selected = true;
      selEl.appendChild(opt);
    }
  }

  function renderRankBadgeHtml(rating) {
    const rk = getRankInfo(rating);
    return `<span class="mp-rank-badge" style="color:${rk.color};">${rk.icon} ${rk.name} • ${rk.rating}</span>`;
  }

  function renderMpLobby() {
    const pill = document.getElementById('mp-status-pill');
    const roomDisp = document.getElementById('mp-room-display');
    const codeText = document.getElementById('mp-room-code-text');
    const btnDisc = document.getElementById('btn-mp-disconnect');
    const btnStart = document.getElementById('btn-mp-start');
    const btnReady = document.getElementById('btn-mp-ready');
    const hostInfo = document.getElementById('mp-host-info');
    const guestInfo = document.getElementById('mp-guest-info');
    const hostRank = document.getElementById('mp-host-rank');
    const guestRank = document.getElementById('mp-guest-rank');
    const hostSel = document.getElementById('mp-host-shield-sel');
    const guestSel = document.getElementById('mp-guest-shield-sel');
    const waveRow = document.getElementById('mp-wave-row');
    const waveLbl = document.getElementById('mp-wave-label');
    const fairRow = document.getElementById('mp-pvp-fair-row');
    const fairBtn = document.getElementById('btn-mp-fair-toggle');
    const fairSub = document.getElementById('mp-fair-sub');
    const modeDesc = document.getElementById('mp-mode-desc');

    if (MP.connected) {
      const localTag = MP.transportKind === 'bc' ? ' • Локальный тест' : '';
      pill.textContent = `Подключено (${MP.role === 'host' ? 'Хост' : 'Гость'}) • Пинг: ${MP.pingMs || '<1'} мс${localTag}`;
      pill.classList.add('ok');
      btnDisc.classList.remove('hidden');
    } else if (MP.role === 'host' && MP.roomCode) {
      pill.textContent = `Ожидание друга в комнате ${MP.roomCode}...`;
      pill.classList.remove('ok');
      btnDisc.classList.remove('hidden');
    } else if (MP.role === 'guest' && MP.roomCode) {
      pill.textContent = `Подключение к ${MP.roomCode}...`;
      pill.classList.remove('ok');
      btnDisc.classList.remove('hidden');
    } else {
      pill.textContent = 'Не подключено';
      pill.classList.remove('ok');
      btnDisc.classList.add('hidden');
    }

    if (MP.role === 'host' && MP.roomCode) {
      roomDisp.classList.remove('hidden');
      codeText.textContent = MP.roomCode;
    } else {
      roomDisp.classList.add('hidden');
    }

    document.querySelectorAll('[data-mp-mode]').forEach((b) => {
      const m = b.getAttribute('data-mp-mode');
      b.classList.toggle('active', m === MP.mode);
      b.disabled = MP.role === 'guest';
    });

    waveRow.classList.toggle('hidden', MP.mode !== 'coop');
    waveLbl.textContent = `Волна ${MP.wave} / ${TOTAL_WAVES} — ${getBiomeForWave(MP.wave).name}`;
    document.getElementById('btn-mp-wave-prev').disabled = MP.role === 'guest';
    document.getElementById('btn-mp-wave-next').disabled = MP.role === 'guest';

    fairRow.classList.toggle('hidden', MP.mode !== 'pvp_duel');
    fairBtn.textContent = MP.pvpFair ? 'Честный бой' : 'Свои прокачки';
    fairBtn.classList.toggle('btn-gold', MP.pvpFair);
    fairBtn.disabled = MP.role === 'guest';
    fairSub.textContent = MP.pvpFair
      ? 'Равные прочность и ширина, 1 ур. абилок • Рейтинговый'
      : 'Реальные прокачки из сейва • Фановый (без рейтинга)';

    const localNote = MP.transportKind === 'bc' ? ' (Локальный тест — без рейтинга)' : '';
    const descs = {
      coop: 'Кооператив: своя прочность щита у каждого, общая командная жизнь. Пас напарнику не тратит отскок и даёт ×1.35 урона! Монеты и Бестиарий обоим.',
      pvp_duel: (MP.pvpFair
        ? 'Дуэль Щитоносцев (Честный бой): разделённая арена, равные статы, до 3 побед. Начисляется PvP-рейтинг (монеты не даются).'
        : 'Дуэль Щитоносцев (Свои прокачки): фановый 1v1 со своими прокачками, без изменения рейтинга.') + localNote,
      hot_potato: 'Горячая картошка онлайн: перекидывай картошку другу, пока не истёк скрытый таймер. Только PvP-рейтинг, без монет.' + localNote,
      tennis: 'Теннис онлайн: ракетка и ускоряющийся мяч. Пробей мимо ракетки друга. Только PvP-рейтинг, без монет.' + localNote,
    };
    modeDesc.textContent = descs[MP.mode] || descs.coop;

    const hostTitleEl = document.getElementById('mp-host-title');
    const guestTitleEl = document.getElementById('mp-guest-title');
    const myProf = MP.getLocalProfile();
    if (MP.role === 'guest') {
      const hp = MP.hostProfile;
      hostTitleEl.textContent = MP.getHostName();
      guestTitleEl.textContent = `${myProf.name} (вы)`;
      hostInfo.textContent = hp ? `${hp.shieldName} (пр. ${hp.maxDur})` : 'Подключён';
      hostRank.innerHTML = hp ? renderRankBadgeHtml(hp.pvpRating) : '';
      guestInfo.textContent = `${myProf.shieldName} (пр. ${myProf.maxDur}) • ${MP.guestReady ? 'ГОТОВ ✓' : 'не готов'}`;
      guestRank.innerHTML = renderRankBadgeHtml(myProf.pvpRating);
      hostSel.classList.add('hidden');
      guestSel.classList.remove('hidden');
      populateLobbyShieldSelect(guestSel);
      btnStart.classList.add('hidden');
      btnReady.classList.remove('hidden');
      btnReady.disabled = !MP.connected;
      btnReady.textContent = MP.guestReady ? 'Готов ✓ (Отменить)' : 'Готов!';
    } else {
      hostTitleEl.textContent = `${myProf.name} (вы)`;
      hostInfo.textContent = `${myProf.shieldName} (пр. ${myProf.maxDur})`;
      hostRank.innerHTML = renderRankBadgeHtml(myProf.pvpRating);
      hostSel.classList.remove('hidden');
      populateLobbyShieldSelect(hostSel);
      guestSel.classList.add('hidden');
      if (MP.connected) {
        const gp = MP.guestProfile;
        guestTitleEl.textContent = MP.getGuestName();
        guestInfo.textContent = gp
          ? `${gp.shieldName} (пр. ${gp.maxDur}) • ${MP.guestReady ? 'ГОТОВ ✓' : 'ждём готовности'}`
          : 'Подключён!';
        guestRank.innerHTML = gp ? renderRankBadgeHtml(gp.pvpRating) : '';
      } else {
        guestTitleEl.textContent = 'Ожидание игрока...';
        guestInfo.textContent = '—';
        guestRank.innerHTML = '';
      }
      btnStart.classList.remove('hidden');
      btnReady.classList.add('hidden');
      btnStart.disabled = !MP.connected;
    }

    // Update in-lobby shield upgrade buttons
    const upgCoinsEl = document.getElementById('mp-upg-coins');
    const bW = document.getElementById('btn-mp-upg-width');
    const bD = document.getElementById('btn-mp-upg-dur');
    const bA = document.getElementById('btn-mp-upg-abil');
    if (upgCoinsEl && bW && bD && bA) {
      const wLvl = getEquippedWidthLevel(save);
      const dLvl = getEquippedDurabilityLevel(save);
      const aLvl = getEquippedAbilityLevel(save);
      const wCost = getWidthUpgradeCost(wLvl);
      const dCost = getDurabilityUpgradeCost(dLvl);
      const aCost = getAbilityUpgradeCost(aLvl);
      upgCoinsEl.textContent = `🪙 ${save.coins} м.`;
      if (wLvl >= MAX_WIDTH_LEVEL) { bW.textContent = 'Ширина MAX'; bW.disabled = true; }
      else { bW.textContent = `Шир. +${getWidthStep(wLvl)}° (${wCost}м)`; bW.disabled = save.coins < wCost; }
      if (dLvl >= MAX_DURABILITY_LEVEL) { bD.textContent = 'Прочн. MAX'; bD.disabled = true; }
      else { bD.textContent = `Прочн. +${getDurabilityStep(dLvl)} (${dCost}м)`; bD.disabled = save.coins < dCost; }
      if (aLvl >= MAX_ABILITY_LEVEL) { bA.textContent = 'Абилка MAX'; bA.disabled = true; }
      else { bA.textContent = `Абил. ур.${aLvl + 1} (${aCost}м)`; bA.disabled = save.coins < aCost; }
    }
  }

  function updateOnlineTopBar(partnerName, curDur, maxDur, showDur, extraTag) {
    uiMpTopBar.classList.remove('hidden');
    document.getElementById('mp-top-name').textContent = partnerName;
    const barWrap = uiMpTopBar.querySelector('.mp-top-bar-bg');
    const durEl = document.getElementById('mp-top-dur');
    if (showDur) {
      barWrap.classList.remove('hidden');
      durEl.classList.remove('hidden');
      const pct = maxDur > 0 ? Math.max(0, Math.min(100, (curDur / maxDur) * 100)) : 0;
      const fill = document.getElementById('mp-top-fill');
      fill.style.width = `${pct}%`;
      fill.style.background = pct <= 25 ? '#e84855' : '#38bdf8';
      durEl.textContent = `${Number(curDur.toFixed(1))} / ${Number(maxDur.toFixed(1))}`;
    } else {
      barWrap.classList.add('hidden');
      durEl.classList.add('hidden');
    }
    const pVal = MP.pingMs || 1;
    const pCol = pVal < 60 ? '#34d399' : (pVal < 120 ? '#facc15' : '#ff8a93');
    const pingEl = document.getElementById('mp-top-ping');
    pingEl.style.color = pCol;
    pingEl.textContent = `● ${MP.pingMs || '<1'} мс`;
    const tagEl = document.getElementById('mp-top-tag');
    if (extraTag) {
      tagEl.textContent = extraTag;
      tagEl.classList.remove('hidden');
    } else {
      tagEl.classList.add('hidden');
    }
  }

  function buildPostMatchButtons(nextLabel, onLobbyClick) {
    MP.hostPostReady = false;
    MP.guestPostReady = false;
    return [
      {
        id: 'btn-mp-post-ready',
        baseLabel: nextLabel,
        label: `${nextLabel} (0/2)`,
        primary: true,
        keepOpen: true,
        onClick: () => {
          if (MP.role === 'host') {
            MP.hostPostReady = !MP.hostPostReady;
            MP.send({ t: 'post_ready', v: MP.hostPostReady });
            MP.updatePostReadyButtonUI();
            MP.tryAutoStartPostMatch();
          } else {
            MP.guestPostReady = !MP.guestPostReady;
            MP.send({ t: 'post_ready', v: MP.guestPostReady });
            MP.updatePostReadyButtonUI();
          }
        },
      },
      {
        label: 'В лобби',
        primary: false,
        onClick: () => {
          if (onLobbyClick) onLobbyClick();
          else setScreen('mp_lobby');
        },
      },
    ];
  }

  function packCoopSnapshot() {
    MP.snapSeq += 1;
    const p = combat.player;
    const g = combat.guest;
    return {
      t: 'snap_combat',
      seq: MP.snapSeq,
      w: combat.cfg.wave,
      st: combat.status,
      cd: Number(combat.waveCountdown.toFixed(2)),
      go: Number(combat.goBannerTimer.toFixed(2)),
      tl: combat.teamLives,
      p: [Math.round(p.x), Math.round(p.y), Number(p.aimAngle.toFixed(3)), Number(combat.shieldState.durability.toFixed(1)), combat.shieldState.maxDurability, combat.shieldState.poisonTicks, p.isMoving ? 1 : 0, Number(p.walkPhase.toFixed(2)), p.invulnTimer > 0 ? 1 : 0, p.frostTimer > 0 ? 1 : 0],
      g: g ? [Math.round(g.x), Math.round(g.y), Number(g.aimAngle.toFixed(3)), Number(combat.guestShieldState.durability.toFixed(1)), combat.guestShieldState.maxDurability, combat.guestShieldState.poisonTicks, g.isMoving ? 1 : 0, Number(g.walkPhase.toFixed(2)), g.invulnTimer > 0 ? 1 : 0, g.frostTimer > 0 ? 1 : 0] : null,
      e: combat.enemies.map((e) => [Math.round(e.x), Math.round(e.y), e.r, Number(e.hp.toFixed(1)), e.maxHp, e.isBoss ? 1 : 0, e.isQueen ? 1 : 0, e.isElite ? 1 : 0, e.monsterKind || e.id || 'imp', e.color, e.accent, e.eyeColor || '#fef08a', e.hitFlash > 0 ? 1 : 0, e.name, e.cursed ? 1 : 0]),
      b: combat.balls.map((b) => [b.typeId, Math.round(b.x), Math.round(b.y), Math.round(b.vx), Math.round(b.vy), b.isDeflected ? 1 : 0, Number((b.fuseLeft || 0).toFixed(1)), b.boostTimer > 0 ? 1 : 0, b.passBoosted ? 1 : 0]),
      pu: combat.powerups.map((u) => [u.id, Math.round(u.x), Math.round(u.y), Number(u.life.toFixed(1))]),
      sm: combat.summons.map((u) => [Math.round(u.x), Math.round(u.y)]),
      bf: [Number(combat.buffs.damageTimer.toFixed(1)), Number(combat.buffs.speedTimer.toFixed(1)), Number(combat.buffs.shieldTimer.toFixed(1))],
    };
  }

  function startCoopWaveGuest(waveNum, hostProf) {
    SFX.unlock();
    const cfg = getWaveConfig(waveNum);
    const myProf = MP.getLocalProfile();
    const gSh = getEffectiveShieldStats(myProf.shieldId, myProf.durLvl, myProf.abilLvl);
    const hSh = hostProf ? getEffectiveShieldStats(hostProf.shieldId, hostProf.durLvl, hostProf.abilLvl) : getShieldSpec('basic');
    combat = {
      isCoop: true,
      reconnectPaused: false,
      reconnectTimer: 0,
      cfg,
      shieldSpec: hSh,
      guestShieldSpec: gSh,
      shieldState: { durability: hSh.maxDurability, maxDurability: hSh.maxDurability, poisonTicks: 0, poisonTimer: 0, tookDamage: false },
      guestShieldState: { durability: gSh.maxDurability, maxDurability: gSh.maxDurability, poisonTicks: 0, poisonTimer: 0, tookDamage: false },
      teamLives: 1,
      player: { x: ARENA.left + 72, y: ARENA.bottom - 38, r: 7, aimAngle: -Math.PI / 2, arcRad: getShieldArcRadians(hostProf ? hostProf.widthLvl : 1), shieldRadius: 15, extraLives: 0, invulnTimer: 0, walkPhase: 0, isMoving: false },
      guest: { x: ARENA.right - 72, y: ARENA.bottom - 38, r: 7, aimAngle: -Math.PI / 2, arcRad: getShieldArcRadians(myProf.widthLvl), shieldRadius: 15, extraLives: 0, invulnTimer: 0, walkPhase: 0, isMoving: false },
      enemies: [],
      balls: [],
      summons: [],
      powerups: [],
      buffs: createBuffState(),
      particles: [],
      floatingTexts: [],
      summonTimer: 0,
      shake: 0,
      hitstop: 0,
      killCoinsEarned: 0,
      status: 'playing',
      waveCountdown: 2.5,
      goBannerTimer: 0,
    };
    setScreen('combat');
    lockMouseInGame();
  }

  function applyCoopSnapshot(snap) {
    if (!combat || !combat.isCoop) return;
    combat.status = snap.st;
    combat.waveCountdown = snap.cd;
    combat.goBannerTimer = snap.go;
    combat.teamLives = snap.tl;
    if (snap.p) {
      combat.player.x = snap.p[0];
      combat.player.y = snap.p[1];
      combat.player.aimAngle = snap.p[2];
      combat.shieldState.durability = snap.p[3];
      combat.shieldState.maxDurability = snap.p[4];
      combat.shieldState.poisonTicks = snap.p[5];
      combat.player.isMoving = Boolean(snap.p[6]);
      combat.player.walkPhase = snap.p[7];
      combat.player.invulnTimer = snap.p[8] ? 0.2 : 0;
      combat.player.frostTimer = snap.p[9] ? 0.5 : 0;
    }
    if (snap.g) {
      if (!combat.guest) {
        const myProf = MP.getLocalProfile();
        combat.guest = { x: snap.g[0], y: snap.g[1], r: 7, aimAngle: snap.g[2], arcRad: getShieldArcRadians(myProf.widthLvl), shieldRadius: 15, extraLives: 0, invulnTimer: 0, walkPhase: 0, isMoving: false };
      }
      combat.guest.x = snap.g[0];
      combat.guest.y = snap.g[1];
      combat.guest.aimAngle = Math.atan2(mouse.aimDy, mouse.aimDx);
      combat.guestShieldState.durability = snap.g[3];
      combat.guestShieldState.maxDurability = snap.g[4];
      combat.guestShieldState.poisonTicks = snap.g[5];
      combat.guest.isMoving = Boolean(snap.g[6]);
      combat.guest.walkPhase = snap.g[7];
      combat.guest.invulnTimer = snap.g[8] ? 0.2 : 0;
      combat.guest.frostTimer = snap.g[9] ? 0.5 : 0;
    }
    combat.enemies = (snap.e || []).map((a) => ({
      x: a[0], y: a[1], r: a[2], hp: a[3], maxHp: a[4],
      isBoss: Boolean(a[5]), isQueen: Boolean(a[6]), isElite: Boolean(a[7]),
      monsterKind: a[8], id: a[8], color: a[9], accent: a[10], eyeColor: a[11],
      hitFlash: a[12] ? 0.1 : 0, name: a[13], cursed: Boolean(a[14]),
    }));
    combat.balls = (snap.b || []).map((a) => {
      const sp = getBallSpec(a[0]) || getBallSpec('normal');
      return {
        typeId: a[0], spec: sp, x: a[1], y: a[2], vx: a[3], vy: a[4],
        radius: sp.radius, isDeflected: Boolean(a[5]), fuseLeft: a[6], boostTimer: a[7] ? 0.1 : 0, passBoosted: Boolean(a[8]), alive: true,
      };
    });
    combat.powerups = (snap.pu || []).map((a) => ({ id: a[0], spec: POWERUP_TYPES[a[0]] || POWERUP_TYPES.damage_x2, x: a[1], y: a[2], life: a[3], r: 7 }));
    combat.summons = (snap.sm || []).map((a) => ({ x: a[0], y: a[1], r: 6, hp: 1 }));
    if (snap.bf) {
      combat.buffs.damageTimer = snap.bf[0];
      combat.buffs.speedTimer = snap.bf[1];
      combat.buffs.shieldTimer = snap.bf[2];
      combat.buffs.shieldArcBonusRad = snap.bf[2] > 0 ? (30 * Math.PI) / 180 : 0;
    }
  }

  function handleMpClientEvent(ev) {
    if (ev.kind === 'kill_coins') {
      save.coins += ev.coins;
      save.stats.kills = (save.stats.kills || 0) + 1;
      if (ev.monsterId && markMonsterDiscovered(save, ev.monsterId)) {
        const mSpec = getMonsterSpec(ev.monsterId);
        showToast(`Изучен монстр: ${mSpec ? mSpec.name : ev.monsterId}!`);
      }
      persistSave(save);
      SFX.enemyKill();
    } else if (ev.kind === 'ball_discover') {
      save.stats.deflects = (save.stats.deflects || 0) + 1;
      if (ev.ballId && markBallDiscovered(save, ev.ballId)) {
        const bSpec = getBallSpec(ev.ballId);
        showToast(`Изучен шар: ${bSpec ? bSpec.name : ev.ballId}!`);
      }
      persistSave(save);
    } else if (ev.kind === 'sfx') {
      if (SFX[ev.name]) SFX[ev.name]();
    } else if (ev.kind === 'float' && (combat || pvpDuel)) {
      const list = screen === 'pvp_duel' && pvpDuel ? pvpDuel.floatingTexts : (combat ? combat.floatingTexts : null);
      if (list) addFloatingText(list, ev.x, ev.y, ev.text, ev.color);
    } else if (ev.kind === 'shatter' && (combat || pvpDuel)) {
      const list = screen === 'pvp_duel' && pvpDuel ? pvpDuel.particles : (combat ? combat.particles : null);
      const bSpec = getBallSpec(ev.ballId) || getBallSpec('normal');
      if (list) spawnBallShatter(list, ev.x, ev.y, bSpec, false);
    } else if (ev.kind === 'coop_win') {
      save.coins += ev.waveCoins || 0;
      if (ev.craftDrop) save.materials[ev.craftDrop] = (save.materials[ev.craftDrop] || 0) + 1;
      // Guest personal highestWaveReached grows by at most +1 per match!
      let progNote = '';
      if (ev.wave >= (save.highestWaveReached || 1)) {
        save.highestWaveReached = Math.min(TOTAL_WAVES, (save.highestWaveReached || 1) + 1);
        progNote = ` Личный рекорд: волна ${save.highestWaveReached}.`;
      }
      persistSave(save);
      SFX.win();
      const nextWave = Math.min(TOTAL_WAVES, ev.wave + 1);
      showResultOverlay(
        `ВОЛНА ${ev.wave} ПРОЙДЕНА!`,
        `Кооп-победа! +${ev.waveCoins} м. за волну.${progNote}`,
        '#ffc966',
        buildPostMatchButtons(`Готов: Волна ${nextWave}`)
      );
    } else if (ev.kind === 'coop_loss') {
      SFX.death();
      showResultOverlay(
        ev.title || 'ВОЛНА ПРОВАЛЕНА',
        ev.sub || 'Нажмите оба «Готов», чтобы повторить волну.',
        '#ff8a93',
        buildPostMatchButtons('Реванш волны')
      );
    } else if (ev.kind === 'mg_end') {
      const won = ev.winner === 'opponent';
      const ranked = MP.isRankedMatch();
      const rRes = applyPvpRatingResult(ev.gameId || MP.mode, MP.getOpponentRating(), won ? 'win' : 'loss', ranked);
      if (won) SFX.win(); else SFX.death();
      const rTxt = rRes.ranked
        ? `Рейтинг: ${rRes.delta >= 0 ? '+' : ''}${rRes.delta} ELO (теперь ${rRes.newRating}, ${rRes.rank.name}).`
        : 'Локальный тест — без изменения рейтинга.';
      showResultOverlay(
        won ? 'ПОБЕДА!' : 'ПОРАЖЕНИЕ!',
        `${won ? `Ты победил ${MP.getHostName()}!` : `${MP.getHostName()} оказался быстрее.`} ${rTxt}`,
        won ? '#ffc966' : '#ff8a93',
        buildPostMatchButtons('Реванш')
      );
    } else if (ev.kind === 'pvp_end') {
      const won = ev.winner === 'guest';
      const ranked = MP.isRankedMatch();
      const rRes = applyPvpRatingResult('duel', MP.getOpponentRating(), won ? 'win' : 'loss', ranked);
      if (won) SFX.win(); else SFX.death();
      const rTxt = rRes.ranked
        ? `Рейтинг: ${rRes.delta >= 0 ? '+' : ''}${rRes.delta} ELO (теперь ${rRes.newRating}, ${rRes.rank.name}).`
        : (MP.transportKind === 'bc' ? 'Локальный тест — без изменения рейтинга.' : 'Фановый режим — без изменения рейтинга.');
      showResultOverlay(
        won ? `ПОБЕДИЛ ${MP.getGuestName().toUpperCase()}!` : `ПОБЕДИЛ ${MP.getHostName().toUpperCase()}!`,
        `Счёт ${ev.hostScore} : ${ev.guestScore}. ${rTxt}`,
        won ? '#ffc966' : '#ff8a93',
        buildPostMatchButtons('Реванш')
      );
    }
  }

  function packMinigameSnapshot() {
    MP.snapSeq += 1;
    const p1 = minigame.player;
    const p2 = minigame.opponent;
    const b = minigame.ball;
    return {
      t: 'snap_minigame',
      seq: MP.snapSeq,
      id: minigame.gameId,
      p1: [Math.round(p1.x), Math.round(p1.y), Number(p1.angle.toFixed(3)), p1.isMoving ? 1 : 0, Number((p1.walkPhase || 0).toFixed(2))],
      p2: [Math.round(p2.x), Math.round(p2.y), Number(p2.angle.toFixed(3)), p2.isMoving ? 1 : 0, Number((p2.walkPhase || 0).toFixed(2))],
      b: [Math.round(b.x), Math.round(b.y), Math.round(b.vx), Math.round(b.vy)],
      rc: minigame.rallyCount || 0,
      ps: minigame.playerScore || 0,
      os: minigame.opponentScore || 0,
      pr: Number((minigame.progress || 0).toFixed(2)),
    };
  }

  function startMinigameGuest(gameId) {
    SFX.unlock();
    minigame = gameId === 'hot_potato'
      ? createHotPotatoState('medium', 'net')
      : createTennisState('medium', 'net');
    minigame.particles = [];
    minigame.hitCooldown = 0;
    setScreen('minigame');
    lockMouseInGame();
  }

  function applyMinigameSnapshot(snap) {
    if (!minigame) return;
    minigame.player.x = snap.p1[0];
    minigame.player.y = snap.p1[1];
    minigame.player.angle = snap.p1[2];
    minigame.player.isMoving = Boolean(snap.p1[3]);
    minigame.player.walkPhase = snap.p1[4];
    minigame.opponent.x = snap.p2[0];
    minigame.opponent.y = snap.p2[1];
    minigame.opponent.angle = Math.atan2(mouse.aimDy, mouse.aimDx);
    minigame.opponent.isMoving = Boolean(snap.p2[3]);
    minigame.opponent.walkPhase = snap.p2[4];
    minigame.ball.x = snap.b[0];
    minigame.ball.y = snap.b[1];
    minigame.ball.vx = snap.b[2];
    minigame.ball.vy = snap.b[3];
    minigame.rallyCount = snap.rc || 0;
    if (typeof snap.ps === 'number') minigame.playerScore = snap.ps;
    if (typeof snap.os === 'number') minigame.opponentScore = snap.os;
    if (typeof snap.pr === 'number') minigame.progress = snap.pr;
  }

  // === PVP MODE: DUEL OF SHIELDBEARERS (1v1 split arena, fair mode / custom, ELO rating) ===
  function buildPvpShieldSpec(prof, fairMode) {
    if (fairMode) {
      // Equalized base durability (10), speed (1.0), arc (72 deg), level 1 ability!
      const base = getEffectiveShieldStats(prof.shieldId, 1, 1);
      return {
        spec: { ...base, maxDurability: 10, speedMult: 1.0, extraLives: 0 },
        arcRad: (72 * Math.PI) / 180,
      };
    }
    return {
      spec: getEffectiveShieldStats(prof.shieldId, prof.durLvl, prof.abilLvl),
      arcRad: getShieldArcRadians(prof.widthLvl),
    };
  }

  function createPvpRoundEntities(hostProf, guestProf, fairMode) {
    const hBuilt = buildPvpShieldSpec(hostProf, fairMode);
    const gBuilt = buildPvpShieldSpec(guestProf, fairMode);
    const hSh = hBuilt.spec;
    const gSh = gBuilt.spec;
    const midY = (ARENA.top + ARENA.bottom) / 2;
    return {
      fairMode: Boolean(fairMode),
      midX: (ARENA.left + ARENA.right) / 2,
      hostSpec: hSh,
      guestSpec: gSh,
      hostShield: { durability: hSh.maxDurability, maxDurability: hSh.maxDurability, poisonTicks: 0, poisonTimer: 0 },
      guestShield: { durability: gSh.maxDurability, maxDurability: gSh.maxDurability, poisonTicks: 0, poisonTimer: 0 },
      host: { x: ARENA.left + 38, y: midY, r: 7, aimAngle: 0, speed: 92 * hSh.speedMult, arcRad: hBuilt.arcRad, shieldRadius: 15, invulnTimer: 0.4, walkPhase: 0, isMoving: false },
      guest: { x: ARENA.right - 38, y: midY, r: 7, aimAngle: Math.PI, speed: 92 * gSh.speedMult, arcRad: gBuilt.arcRad, shieldRadius: 15, invulnTimer: 0.4, walkPhase: 0, isMoving: false },
    };
  }

  function startPvpDuelHost() {
    SFX.unlock();
    const hp = MP.getLocalProfile();
    const gp = MP.guestProfile || hp;
    const ent = createPvpRoundEntities(hp, gp, MP.pvpFair);
    pvpDuel = {
      ...ent,
      hostProf: hp,
      guestProf: gp,
      hostScore: 0,
      guestScore: 0,
      round: 1,
      countdown: 2.2,
      spawnTimer: 1.4,
      balls: [],
      particles: [],
      floatingTexts: [],
      winner: null,
    };
    setScreen('pvp_duel');
    lockMouseInGame();
  }

  function startPvpDuelGuest(hostProf, fairMode) {
    SFX.unlock();
    const gp = MP.getLocalProfile();
    const hp = hostProf || gp;
    const ent = createPvpRoundEntities(hp, gp, fairMode);
    pvpDuel = {
      ...ent,
      hostProf: hp,
      guestProf: gp,
      hostScore: 0,
      guestScore: 0,
      round: 1,
      countdown: 2.2,
      spawnTimer: 1.4,
      balls: [],
      particles: [],
      floatingTexts: [],
      winner: null,
    };
    setScreen('pvp_duel');
    lockMouseInGame();
  }

  function resetPvpRound(roundWinner) {
    if (roundWinner === 'host') pvpDuel.hostScore += 1;
    else pvpDuel.guestScore += 1;

    if (pvpDuel.hostScore >= 3 || pvpDuel.guestScore >= 3) {
      pvpDuel.winner = pvpDuel.hostScore >= 3 ? 'host' : 'guest';
      const won = pvpDuel.winner === 'host';
      const ranked = MP.isRankedMatch();
      const rRes = applyPvpRatingResult('duel', MP.getOpponentRating(), won ? 'win' : 'loss', ranked);
      MP.send({ t: 'event', kind: 'pvp_end', winner: pvpDuel.winner, hostScore: pvpDuel.hostScore, guestScore: pvpDuel.guestScore });
      if (won) SFX.win(); else SFX.death();
      const rTxt = rRes.ranked
        ? `Рейтинг: ${rRes.delta >= 0 ? '+' : ''}${rRes.delta} ELO (теперь ${rRes.newRating}, ${rRes.rank.name}).`
        : (MP.transportKind === 'bc' ? 'Локальный тест — без изменения рейтинга.' : 'Фановый режим — без изменения рейтинга.');
      showResultOverlay(
        won ? `ПОБЕДИЛ ${MP.getHostName().toUpperCase()}!` : `ПОБЕДИЛ ${MP.getGuestName().toUpperCase()}!`,
        `Счёт ${pvpDuel.hostScore} : ${pvpDuel.guestScore}. ${rTxt}`,
        won ? '#ffc966' : '#ff8a93',
        buildPostMatchButtons('Реванш', () => { MP.send({ t: 'return_lobby' }); setScreen('mp_lobby'); })
      );
      return;
    }

    pvpDuel.round += 1;
    const ent = createPvpRoundEntities(pvpDuel.hostProf, pvpDuel.guestProf, pvpDuel.fairMode);
    Object.assign(pvpDuel, ent);
    pvpDuel.balls = [];
    pvpDuel.countdown = 2.0;
    pvpDuel.spawnTimer = 1.2;
    addFloatingText(pvpDuel.floatingTexts, pvpDuel.midX, ARENA.top + 40, `РАУНД: ${roundWinner === 'host' ? MP.getHostName() : MP.getGuestName()}!`, '#ffc966');
    MP.send({ t: 'event', kind: 'sfx', name: 'win' });
    SFX.win();
  }

  function updatePvpDuel(dt) {
    if (!pvpDuel || pvpDuel.winner) return;
    if (MP.role === 'guest') {
      pvpDuel.guest.aimAngle = Math.atan2(mouse.aimDy, mouse.aimDx);
      for (const b of pvpDuel.balls) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      }
      for (let i = pvpDuel.floatingTexts.length - 1; i >= 0; i--) {
        pvpDuel.floatingTexts[i].y -= 18 * dt;
        pvpDuel.floatingTexts[i].life -= dt;
        if (pvpDuel.floatingTexts[i].life <= 0) pvpDuel.floatingTexts.splice(i, 1);
      }
      return;
    }

    const h = pvpDuel.host;
    const g = pvpDuel.guest;
    const midX = pvpDuel.midX;
    h.aimAngle = Math.atan2(mouse.aimDy, mouse.aimDx);
    g.aimAngle = MP.remoteInput.aimAngle;

    if (pvpDuel.countdown > 0) {
      pvpDuel.countdown = Math.max(0, pvpDuel.countdown - dt);
      return;
    }

    // Move Host (strictly left half of arena)
    let hmx = 0, hmy = 0;
    if (keys['KeyW'] || keys['ArrowUp']) hmy -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) hmy += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) hmx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) hmx += 1;
    if (hmx || hmy) {
      const l = Math.hypot(hmx, hmy);
      h.x = Math.max(ARENA.left + 9, Math.min(midX - 10, h.x + (hmx / l) * h.speed * dt));
      h.y = Math.max(ARENA.top + 9, Math.min(ARENA.bottom - 9, h.y + (hmy / l) * h.speed * dt));
      h.isMoving = true;
      h.walkPhase += dt * 14;
    } else h.isMoving = false;

    // Move Guest (strictly right half of arena)
    const gmx = MP.remoteInput.mx, gmy = MP.remoteInput.my;
    if (gmx || gmy) {
      const l = Math.hypot(gmx, gmy);
      g.x = Math.max(midX + 10, Math.min(ARENA.right - 9, g.x + (gmx / l) * g.speed * dt));
      g.y = Math.max(ARENA.top + 9, Math.min(ARENA.bottom - 9, g.y + (gmy / l) * g.speed * dt));
      g.isMoving = true;
      g.walkPhase += dt * 14;
    } else g.isMoving = false;

    // Corner candle check
    if (isTouchingCornerTorch(h, ARENA)) { resetPvpRound('guest'); return; }
    if (isTouchingCornerTorch(g, ARENA)) { resetPvpRound('host'); return; }

    // Poison ticks on shields
    if (tickPoisonTimers(pvpDuel.hostShield, dt)) { resetPvpRound('guest'); return; }
    if (tickPoisonTimers(pvpDuel.guestShield, dt)) { resetPvpRound('host'); return; }

    // Central Orb Spawner
    pvpDuel.spawnTimer -= dt;
    if (pvpDuel.spawnTimer <= 0 && pvpDuel.balls.length < 5) {
      pvpDuel.spawnTimer = 1.95;
      const pool = ['normal', 'normal_gold', 'big', 'fast', 'red_bomb', 'poison', 'zigzag', 'boomerang', 'secret'];
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const cx = midX;
      const cy = (ARENA.top + ARENA.bottom) / 2;
      const target = Math.random() > 0.5 ? h : g;
      const a = Math.atan2(target.y - cy, target.x - cx) + (Math.random() - 0.5) * 0.3;
      const sp = (getBallSpec(pick).speedMult || 1) * 78;
      const nb = createBall(pick, cx, cy, Math.cos(a) * sp, Math.sin(a) * sp, false);
      nb.owner = 'neutral';
      pvpDuel.balls.push(nb);
    }

    // Step balls (with fair Chronos slow only on owner's half of the arena!)
    for (let i = pvpDuel.balls.length - 1; i >= 0; i--) {
      const b = pvpDuel.balls[i];
      let bScale = 1.0;
      if (pvpDuel.hostSpec.slowAuraRadius > 0 && b.owner !== 'host' && b.x < midX) {
        bScale = Math.min(bScale, pvpDuel.hostSpec.slowAuraFactor || 0.8);
      }
      if (pvpDuel.guestSpec.slowAuraRadius > 0 && b.owner !== 'guest' && b.x > midX) {
        bScale = Math.min(bScale, pvpDuel.guestSpec.slowAuraFactor || 0.8);
      }
      const st = stepBallWallBounce(b, ARENA, dt, bScale);
      if (st.exploded) {
        SFX.bomb();
        MP.send({ t: 'event', kind: 'sfx', name: 'bomb' });
        const rad = b.spec.bombRadius || 34;
        const hitH = Math.hypot(h.x - b.x, h.y - b.y) <= rad + h.r;
        const hitG = Math.hypot(g.x - b.x, g.y - b.y) <= rad + g.r;
        pvpDuel.balls.splice(i, 1);
        if (hitH && !hitG) { resetPvpRound('guest'); return; }
        if (hitG && !hitH) { resetPvpRound('host'); return; }
        continue;
      }
      if (!b.alive) {
        spawnBallShatter(pvpDuel.particles, b.x, b.y, b.spec, true);
        pvpDuel.balls.splice(i, 1);
        continue;
      }

      // Strict equal hitboxes in PvP (no lag-compensation widening)
      const checkShield = (pl, shState, who) => {
        if (b.deflectCooldown <= 0 && isPointInShieldArc(pl.x, pl.y, pl.aimAngle, pl.arcRad, pl.shieldRadius, b.x, b.y, b.radius)) {
          const prevOwner = b.owner;
          const isOwnBall = prevOwner === who;
          b.isDeflected = isOwnBall;
          const dRes = deflectBall(b, pl.x, pl.y, pl.x + Math.cos(pl.aimAngle) * 100, pl.y + Math.sin(pl.aimAngle) * 100, shState);
          b.owner = who;
          const outDist = pl.shieldRadius + b.radius + 5;
          b.x = pl.x + Math.cos(pl.aimAngle) * outDist;
          b.y = pl.y + Math.sin(pl.aimAngle) * outDist;
          for (const ch of dRes.spawnedBalls) { ch.owner = who; pvpDuel.balls.push(ch); }
          SFX.deflect();
          MP.send({ t: 'event', kind: 'sfx', name: 'deflect' });
          if (dRes.shieldBroken) {
            resetPvpRound(who === 'host' ? 'guest' : 'host');
            return 'ended';
          }
          if (dRes.brokenOnShield || dRes.exploded) {
            spawnBallShatter(pvpDuel.particles, b.x, b.y, b.spec, true);
            pvpDuel.balls.splice(i, 1);
            if (dRes.exploded) {
              SFX.bomb();
              resetPvpRound(who === 'host' ? 'guest' : 'host');
              return 'ended';
            }
          }
          return 'deflected';
        }
        return null;
      };

      const rH = checkShield(h, pvpDuel.hostShield, 'host');
      if (rH === 'ended') return;
      if (rH === 'deflected') continue;
      const rG = checkShield(g, pvpDuel.guestShield, 'guest');
      if (rG === 'ended') return;
      if (rG === 'deflected') continue;

      // Body hits (1 direct hit wins round!)
      if (b.owner !== 'host' && Math.hypot(b.x - h.x, b.y - h.y) < h.r + b.radius - 1) {
        resetPvpRound('guest');
        return;
      }
      if (b.owner !== 'guest' && Math.hypot(b.x - g.x, b.y - g.y) < g.r + b.radius - 1) {
        resetPvpRound('host');
        return;
      }
    }

    for (let i = pvpDuel.particles.length - 1; i >= 0; i--) {
      const pt = pvpDuel.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.drag) { pt.vx *= Math.pow(0.18, dt); pt.vy *= Math.pow(0.18, dt); }
      pt.life -= dt;
      if (pt.life <= 0) pvpDuel.particles.splice(i, 1);
    }
    for (let i = pvpDuel.floatingTexts.length - 1; i >= 0; i--) {
      pvpDuel.floatingTexts[i].y -= 18 * dt;
      pvpDuel.floatingTexts[i].life -= dt;
      if (pvpDuel.floatingTexts[i].life <= 0) pvpDuel.floatingTexts.splice(i, 1);
    }
  }

  function packPvpSnapshot() {
    MP.snapSeq += 1;
    const h = pvpDuel.host;
    const g = pvpDuel.guest;
    return {
      t: 'snap_pvp',
      seq: MP.snapSeq,
      hs: pvpDuel.hostScore,
      gs: pvpDuel.guestScore,
      rd: pvpDuel.round,
      cd: Number(pvpDuel.countdown.toFixed(2)),
      h: [Math.round(h.x), Math.round(h.y), Number(h.aimAngle.toFixed(3)), Number(pvpDuel.hostShield.durability.toFixed(1)), pvpDuel.hostShield.maxDurability, h.isMoving ? 1 : 0, Number(h.walkPhase.toFixed(2))],
      g: [Math.round(g.x), Math.round(g.y), Number(g.aimAngle.toFixed(3)), Number(pvpDuel.guestShield.durability.toFixed(1)), pvpDuel.guestShield.maxDurability, g.isMoving ? 1 : 0, Number(g.walkPhase.toFixed(2))],
      b: pvpDuel.balls.map((b) => [b.typeId, Math.round(b.x), Math.round(b.y), Math.round(b.vx), Math.round(b.vy), b.owner || 'neutral', Number((b.fuseLeft || 0).toFixed(1))]),
    };
  }

  function applyPvpSnapshot(snap) {
    if (!pvpDuel) return;
    pvpDuel.hostScore = snap.hs;
    pvpDuel.guestScore = snap.gs;
    pvpDuel.round = snap.rd;
    pvpDuel.countdown = snap.cd;
    pvpDuel.host.x = snap.h[0]; pvpDuel.host.y = snap.h[1]; pvpDuel.host.aimAngle = snap.h[2];
    pvpDuel.hostShield.durability = snap.h[3]; pvpDuel.hostShield.maxDurability = snap.h[4];
    pvpDuel.host.isMoving = Boolean(snap.h[5]); pvpDuel.host.walkPhase = snap.h[6];
    pvpDuel.guest.x = snap.g[0]; pvpDuel.guest.y = snap.g[1];
    pvpDuel.guest.aimAngle = Math.atan2(mouse.aimDy, mouse.aimDx);
    pvpDuel.guestShield.durability = snap.g[3]; pvpDuel.guestShield.maxDurability = snap.g[4];
    pvpDuel.guest.isMoving = Boolean(snap.g[5]); pvpDuel.guest.walkPhase = snap.g[6];
    pvpDuel.balls = (snap.b || []).map((a) => {
      const sp = getBallSpec(a[0]) || getBallSpec('normal');
      return { typeId: a[0], spec: sp, x: a[1], y: a[2], vx: a[3], vy: a[4], radius: sp.radius, owner: a[5], fuseLeft: a[6], isDeflected: a[5] !== 'neutral', alive: true };
    });
  }

  function drawPvpDuel() {
    drawStoneArena(ARENA, BIOMES[4]);
    const now = performance.now();
    const cx = pvpDuel.midX;
    const cy = (ARENA.top + ARENA.bottom) / 2;

    // Central dashed barrier splitting the arena (Host left, Guest right)
    ctx.save();
    ctx.strokeStyle = 'rgba(245, 166, 35, 0.55)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, ARENA.top + 2);
    ctx.lineTo(cx, ARENA.bottom - 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Central orb spawner pedestal
    ctx.strokeStyle = 'rgba(245, 166, 35, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 10 + Math.sin(now * 0.008) * 1.5, 0, Math.PI * 2);
    ctx.stroke();

    for (const b of pvpDuel.balls) {
      drawStyledBall(ctx, b.spec, b.x, b.y, b.radius, now, { vx: b.vx, vy: b.vy, isDeflected: b.owner !== 'neutral', fuseLeft: b.fuseLeft });
    }
    const h = pvpDuel.host;
    const g = pvpDuel.guest;
    drawPixelKnight(h.x, h.y, h.aimAngle, h.arcRad, h.shieldRadius, pvpDuel.hostSpec, null, h.walkPhase, h.isMoving);
    drawPixelKnight(g.x, g.y, g.aimAngle, g.arcRad, g.shieldRadius, pvpDuel.guestSpec, '#1d4ed8', g.walkPhase, g.isMoving);
    for (const pt of pvpDuel.particles) {
      if (pt.kind === 'ring') {
        const prog = 1 - Math.max(0, pt.life / Math.max(0.01, pt.maxLife));
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - prog);
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r + (pt.maxR - pt.r) * prog, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, pt.life / Math.max(0.01, pt.maxLife)));
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
        ctx.restore();
      }
    }

    // Sync HUD & top partner/opponent strip for PvP Duel
    const mySh = MP.role === 'guest' ? pvpDuel.guestShield : pvpDuel.hostShield;
    const oppSh = MP.role === 'guest' ? pvpDuel.hostShield : pvpDuel.guestShield;


    const tag = MP.transportKind === 'bc' ? 'Локальный тест — без рейтинга' : (pvpDuel.fairMode ? 'Честный бой • Рейтинг' : 'Свои прокачки (Фан)');
    updateOnlineTopBar('Дуэль Щитов', 0, 0, false, tag);

    uiPlayerPlates.innerHTML =
      renderPlayerPlateHtml({
        x: h.x, y: h.y,
        name: MP.getHostName(), nameColor: '#fca5a5', isSecond: false,
        dur: pvpDuel.hostShield.durability, maxDur: pvpDuel.hostShield.maxDurability,
        poisonTicks: pvpDuel.hostShield.poisonTicks,
        lives: 0,
      }) +
      renderPlayerPlateHtml({
        x: g.x, y: g.y,
        name: MP.getGuestName(), nameColor: '#7dd3fc', isSecond: true,
        dur: pvpDuel.guestShield.durability, maxDur: pvpDuel.guestShield.maxDurability,
        poisonTicks: pvpDuel.guestShield.poisonTicks,
        lives: 0,
      });

    document.getElementById('hud-left-title').textContent = `⚔ Раунд ${pvpDuel.round}`;
    document.getElementById('hud-left-sub').textContent = `${MP.getHostName()} ${pvpDuel.hostScore} — ${pvpDuel.guestScore} ${MP.getGuestName()}`;
    document.getElementById('hud-shield-wrap').classList.add('hidden');
    document.getElementById('hud-status-pills').innerHTML = '';
    document.getElementById('hud-boss-wrap').classList.add('hidden');
    document.getElementById('hud-coins').textContent = `🏆 ${save.pvpRating || 1000} ELO`;
    document.getElementById('hud-right-stats').innerHTML = `<span class="hud-chip">Цель: 3</span><span class="hud-chip" style="color:#7dd3fc;">● ${pvpDuel.balls.length}</span>`;
    document.getElementById('hud-controls').innerHTML = `
      <span class="hud-kbd">WASD</span><span>ходьба</span>
      <span class="hud-sep">•</span>
      <span class="hud-kbd">Мышь</span><span>щит</span>
      <span class="hud-sep">•</span>
      <span class="hud-kbd">ESC</span><span>меню</span>
    `;
    if (pvpDuel.countdown > 0) {
      uiCountdown.classList.remove('hidden');
      document.getElementById('cd-wave').textContent = `РАУНД ${pvpDuel.round}`;
      document.getElementById('cd-num').textContent = String(Math.ceil(pvpDuel.countdown));
      document.getElementById('cd-hint').textContent = 'К бою!';
    } else {
      uiCountdown.classList.add('hidden');
    }
    if (pvpDuel.floatingTexts.length === 0) {
      if (uiFloatLayer.childElementCount > 0) uiFloatLayer.innerHTML = '';
    } else {
      uiFloatLayer.innerHTML = pvpDuel.floatingTexts.map((ft) => {
        const leftPct = (ft.x / CANVAS_W) * 100;
        const topPct = (ft.y / CANVAS_H) * 100;
        return `<div class="float-pop" style="left:${leftPct.toFixed(2)}%;top:${topPct.toFixed(2)}%;color:${ft.color};">${ft.text}</div>`;
      }).join('');
    }
  }

  function launchMpMatchFromHost() {
    if (MP.role !== 'host' || !MP.connected) return;
    MP.lastSnapSeq = -1;
    MP.hostPostReady = false;
    MP.guestPostReady = false;
    const hp = MP.getLocalProfile();
    MP.send({ t: 'start_match', mode: MP.mode, wave: MP.wave, pvpFair: MP.pvpFair, hostProfile: hp });
    if (MP.mode === 'coop') {
      startWave(MP.wave, { coop: true });
    } else if (MP.mode === 'pvp_duel') {
      startPvpDuelHost();
    } else {
      startMinigame(MP.mode, 'medium', 'net');
    }
  }

  function startWave(waveNum, mpOpts) {
    SFX.unlock();
    const isCoop = Boolean(mpOpts && mpOpts.coop);
    if (!isCoop) {
      save.currentWave = Math.max(1, Math.min(TOTAL_WAVES, waveNum));
      if (save.currentWave > save.highestWaveReached) {
        save.highestWaveReached = save.currentWave;
      }
      persistSave(save);
    }

    const cfg = getWaveConfig(Math.max(1, Math.min(TOTAL_WAVES, waveNum)));
    const widthLvl = getEquippedWidthLevel(save);
    const sh = getEffectiveShieldStats(save.equippedShield, getEquippedDurabilityLevel(save), getEquippedAbilityLevel(save));

    combat = {
      isCoop,
      reconnectPaused: false,
      reconnectTimer: 0,
      teamLives: 1,
      cfg,
      shieldSpec: sh,
      shieldState: {
        durability: sh.maxDurability,
        maxDurability: sh.maxDurability,
        poisonTicks: 0,
        poisonTimer: 0,
        tookDamage: false,
      },
      player: {
        x: (ARENA.left + ARENA.right) / 2,
        y: ARENA.bottom - 38,
        r: 7,
        aimAngle: -Math.PI / 2,
        speed: 92 * sh.speedMult,
        arcRad: getShieldArcRadians(widthLvl),
        shieldRadius: 15,
        extraLives: sh.extraLives,
        dodgeChance: sh.dodgeChance,
        invulnTimer: 0.4,
        frostTimer: 0,
        walkPhase: 0,
        isMoving: false,
      },
      enemies: [],
      balls: [],
      summons: [],
      powerups: [],
      buffs: createBuffState(),
      powerupSpawnTimer: 6.5,
      particles: [],
      floatingTexts: [],
      summonTimer: sh.summonIntervalSec > 0 ? 5.0 : 0,
      shake: 0,
      hitstop: 0,
      killCoinsEarned: 0,
      status: 'playing', // 'dialogue' | 'playing' | 'won' | 'lost'
      waveCountdown: 2.5,
      lastCountdownTick: 3,
      goBannerTimer: 0,
      failReason: '',
      droppedMaterial: null,
    };

    // If Co-op mode, spawn Guest player with their own shield & shared teamLives pool
    if (combat.isCoop) {
      const gp = MP.guestProfile || MP.getLocalProfile();
      const gSh = getEffectiveShieldStats(gp.shieldId, gp.durLvl, gp.abilLvl);
      combat.guestShieldSpec = gSh;
      combat.guestShieldState = {
        durability: gSh.maxDurability,
        maxDurability: gSh.maxDurability,
        poisonTicks: 0,
        poisonTimer: 0,
        tookDamage: false,
      };
      combat.player.x = ARENA.left + 72;
      combat.guest = {
        x: ARENA.right - 72,
        y: ARENA.bottom - 38,
        r: 7,
        aimAngle: -Math.PI / 2,
        speed: 92 * gSh.speedMult,
        arcRad: getShieldArcRadians(gp.widthLvl),
        shieldRadius: 15,
        extraLives: gSh.extraLives,
        dodgeChance: gSh.dodgeChance,
        invulnTimer: 0.4,
        frostTimer: 0,
        walkPhase: 0,
        isMoving: false,
      };
      combat.teamLives = 1 + (combat.player.extraLives || 0) + (combat.guest.extraLives || 0);
      combat.player.extraLives = 0;
      combat.guest.extraLives = 0;
    }

    // Spawn deterministic, curated distinct monsters for this wave
    const waveMonsterIds = Array.isArray(cfg.monsters) ? cfg.monsters : [];
    for (let i = 0; i < cfg.enemyCount; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const ex = ARENA.left + 36 + col * 52 + (row % 2) * 16;
      const ey = ARENA.top + 32 + row * 34;
      const mk = getMonsterSpec(waveMonsterIds[i]) || getMonsterSpec('imp');
      const isElite = Boolean(cfg.hasElite && i === 0);
      const hpVal = Number((cfg.enemyHp * mk.hpMult * (isElite ? 2.5 : 1) * (combat.isCoop ? 1.65 : 1)).toFixed(2));
      combat.enemies.push({
        isBoss: false,
        isElite,
        monsterKind: mk.id,
        behavior: mk.behavior,
        speed: mk.speed + (mk.id === 'golem' ? Math.min(3, cfg.wave * 0.03) : Math.min(12, cfg.wave * 0.1)),
        orbitDir: i % 2 === 0 ? 1 : -1,
        aiTimer: 0.4 + Math.random() * 1.1,
        preferredBall: mk.preferredBall,
        attackPattern: mk.attackPattern || 'direct',
        hasFrontArmor: Boolean(mk.hasFrontArmor),
        healsAllies: Boolean(mk.healsAllies),
        splitsOnDeath: Boolean(mk.splitsOnDeath),
        healTimer: 3.5,
        armorHits: 0,
        eliteStyle: isElite ? (cfg.eliteStyle || 'nova_ring') : null,
        burstCount: (mk.burstCount || 1) + (isElite ? 1 : 0),
        specialTimer: 2.2,
        spiralAngle: 0,
        eyeColor: isElite ? '#fef08a' : mk.eyeColor,
        name: isElite ? `Элитный ${mk.name}` : mk.name,
        x: Math.min(ARENA.right - 22, ex),
        y: ey,
        vx: (i % 2 === 0 ? 1 : -1) * mk.speed * 0.6,
        vy: 14,
        r: mk.radius + (isElite ? 3 : 0),
        hp: hpVal,
        maxHp: hpVal,
        color: mk.color,
        accent: isElite ? '#f5a623' : mk.accent,
        fireTimer: 0.7 + i * 0.4,
        fireInterval: Math.max(1.05, (2.6 - cfg.wave * 0.011) * mk.fireIntervalMult * (isElite ? 0.9 : 1)),
        poisonTicks: 0,
        poisonTimer: 0,
        hitFlash: 0,
      });
    }

    // Spawn boss if boss wave
    if (cfg.isBossWave && cfg.boss) {
      combat.enemies.push({
        isBoss: true,
        isQueen: cfg.isFinalQueen,
        id: cfg.boss.id,
        name: cfg.boss.name,
        x: (ARENA.left + ARENA.right) / 2,
        y: ARENA.top + 46,
        vx: cfg.boss.moveSpeed,
        vy: 16,
        r: cfg.isFinalQueen ? 16 : 14,
        hp: Math.round(cfg.boss.hp * (combat.isCoop ? 1.65 : 1)),
        maxHp: Math.round(cfg.boss.maxHp * (combat.isCoop ? 1.65 : 1)),
        color: cfg.boss.color,
        accent: cfg.boss.accent,
        fireTimer: 1.0,
        fireInterval: cfg.boss.fireInterval,
        burstCount: cfg.boss.burstCount,
        bossMove: cfg.boss.bossMove || 'charge_slam',
        bossAttack: cfg.boss.bossAttack || 'iron_nova',
        moveTimer: 2.0,
        movePhase: 0,
        spiralAngle: 0,
        canSummonMinions: Boolean(cfg.boss.canSummonMinions),
        minionTimer: 8.5,
        poisonTicks: 0,
        poisonTimer: 0,
        hitFlash: 0,
        craftDrop: cfg.boss.craftDrop,
      });
    }

    setScreen('combat');

    // Dialogue trigger: in Co-op, show if EITHER player hasn't seen it yet (Host can skip)
    const dlg = getWaveDialogue(cfg.wave);
    const hostUnseen = dlg && !hasSeenDialogue(save, cfg.wave);
    const guestSeenList = combat.isCoop && MP.guestProfile && Array.isArray(MP.guestProfile.seenDialogues) ? MP.guestProfile.seenDialogues : null;
    const guestUnseen = Boolean(dlg && combat.isCoop && guestSeenList && !guestSeenList.includes(cfg.wave));
    if (dlg && (hostUnseen || guestUnseen)) {
      markDialogueSeen(save, cfg.wave);
      persistSave(save);
      combat.status = 'dialogue';
      activeDialogue = dlg;
      dialogueLineIdx = 0;
      unlockMouseInGame();
      showDialogueBox();
      if (combat.isCoop && MP.role === 'host') {
        MP.send({ t: 'dlg_open', wave: cfg.wave });
      }
    } else {
      lockMouseInGame();
    }
  }

  function drawDialogueFrame(theme) {
    const fc = document.getElementById('dlg-frame-canvas');
    if (!fc) return;
    const c = fc.getContext('2d');
    c.imageSmoothingEnabled = false;
    const W = fc.width;
    const H = fc.height;
    c.clearRect(0, 0, W, H);
    const r = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

    if (theme === 'herald') {
      // Royal Wood & Baroque Gold Scroll Frame (top-left reference style)
      r(4, 4, W - 8, H - 8, '#263c66');
      r(6, 6, W - 12, H - 12, '#1f3357');
      // Carved wood frame
      r(2, 2, W - 4, 6, '#7c3f14');
      r(2, H - 8, W - 4, 6, '#7c3f14');
      r(2, 2, 6, H - 4, '#7c3f14');
      r(W - 8, 2, 6, H - 4, '#7c3f14');
      // Gold inner & outer bevel trims
      r(2, 2, W - 4, 2, '#fbbf24');
      r(2, H - 4, W - 4, 2, '#d97706');
      r(8, 8, W - 16, 1, '#f59e0b');
      r(8, H - 9, W - 16, 1, '#b45309');
      r(8, 8, 1, H - 16, '#f59e0b');
      r(W - 9, 8, 1, H - 16, '#b45309');
      // Ornate golden baroque corner flourishes
      const corners = [[0, 0, 1, 1], [W - 1, 0, -1, 1], [0, H - 1, 1, -1], [W - 1, H - 1, -1, -1]];
      for (const [cx, cy, sx, sy] of corners) {
        const px = (dx, dy, w, h, col) => r(sx > 0 ? cx + dx : cx - dx - w + 1, sy > 0 ? cy + dy : cy - dy - h + 1, w, h, col);
        px(0, 0, 14, 5, '#f59e0b');
        px(0, 0, 5, 14, '#f59e0b');
        px(1, 1, 11, 3, '#fef08a');
        px(1, 1, 3, 11, '#fef08a');
        px(5, 5, 6, 6, '#d97706');
        px(6, 6, 4, 4, '#fde047');
        px(12, 2, 5, 4, '#fbbf24');
        px(2, 12, 4, 5, '#fbbf24');
      }
    } else if (theme === 'forge') {
      // Industrial Riveted Steel + Amber/Black Hazard Stripes (middle-left reference style)
      r(3, 3, W - 6, H - 6, '#1b1d22');
      // Thick gunmetal steel chassis
      r(1, 3, W - 2, 10, '#475569');
      r(1, H - 13, W - 2, 10, '#334155');
      r(1, 3, 10, H - 6, '#3f4a5a');
      r(W - 11, 3, 10, H - 6, '#334155');
      // Inner recessed dark steel plate
      r(11, 13, W - 22, H - 26, '#161920');
      r(11, 13, W - 22, 1, '#0b0d11');
      // Black & amber diagonal hazard stripes along top & bottom rails
      for (let hx = 44; hx < W - 44; hx += 10) {
        r(hx, 6, 5, 4, '#f59e0b');
        r(hx + 5, 6, 5, 4, '#0f172a');
        r(hx, H - 10, 5, 4, '#f59e0b');
        r(hx + 5, H - 10, 5, 4, '#0f172a');
      }
      // Corner steel bolts
      for (const [bx, by] of [[5, 5], [W - 9, 5], [5, H - 9], [W - 9, H - 9]]) {
        r(bx, by, 4, 4, '#0f172a');
        r(bx + 1, by + 1, 2, 2, '#cbd5e1');
      }
      // Glowing molten amber edge vents
      r(16, 2, 18, 2, '#f59e0b');
      r(W - 34, 2, 18, 2, '#f59e0b');
      r(16, H - 4, 18, 2, '#ea580c');
      r(W - 34, H - 4, 18, 2, '#ea580c');
    } else if (theme === 'plague') {
      // Twisted Wooden & Toxic Emerald Vines Frame (middle-right reference style)
      r(5, 5, W - 10, H - 10, '#263421');
      r(8, 8, W - 16, H - 16, '#1d291a');
      // Gnarled brown bark border
      r(3, 3, W - 6, 6, '#5c3a1e');
      r(3, H - 9, W - 6, 6, '#4a2e16');
      r(3, 3, 6, H - 6, '#5c3a1e');
      r(W - 9, 3, 6, H - 6, '#4a2e16');
      r(4, 4, W - 8, 2, '#7c4e29');
      // Crawling toxic green vines & leaves around all 4 edges
      for (let vx = 10; vx < W - 12; vx += 18) {
        const wave = (vx % 36 === 10) ? -1 : 2;
        r(vx, 2 + wave, 12, 3, '#22c55e');
        r(vx + 3, 1 + wave, 5, 2, '#4ade80');
        r(vx + 5, H - 7 - wave, 11, 3, '#16a34a');
        r(vx + 8, H - 6 - wave, 4, 2, '#86efac');
      }
      for (let vy = 14; vy < H - 14; vy += 14) {
        r(2, vy, 4, 8, '#22c55e');
        r(4, vy + 2, 3, 3, '#86efac');
        r(W - 6, vy + 2, 4, 8, '#16a34a');
        r(W - 7, vy + 4, 3, 3, '#4ade80');
      }
      // Corner vine knots
      for (const [kx, ky] of [[1, 1], [W - 11, 1], [1, H - 11], [W - 11, H - 11]]) {
        r(kx, ky, 10, 10, '#3f2612');
        r(kx + 2, ky + 2, 6, 6, '#15803d');
        r(kx + 3, ky + 3, 3, 3, '#4ade80');
      }
    } else if (theme === 'shadow') {
      // Spiked Dungeon Stone & Violet Obsidian Frame (top-center reference style)
      r(5, 5, W - 10, H - 10, '#1e162e');
      r(8, 8, W - 16, H - 16, '#161024');
      // Segmented stone blocks around perimeter
      for (let bx = 8; bx < W - 12; bx += 26) {
        r(bx, 3, 24, 7, '#475569');
        r(bx + 1, 4, 22, 2, '#64748b');
        r(bx, H - 10, 24, 7, '#334155');
        r(bx + 1, H - 9, 22, 2, '#475569');
      }
      for (let by = 10; by < H - 12; by += 20) {
        r(3, by, 7, 18, '#475569');
        r(W - 10, by, 7, 18, '#334155');
      }
      // Violet rune cracks in stone
      r(64, 5, 10, 2, '#a78bfa');
      r(W - 92, H - 7, 12, 2, '#c4b5fd');
      // Corner iron brackets with outward diagonal spikes
      const corners = [[0, 0, 1, 1], [W - 1, 0, -1, 1], [0, H - 1, 1, -1], [W - 1, H - 1, -1, -1]];
      for (const [cx, cy, sx, sy] of corners) {
        const px = (dx, dy, w, h, col) => r(sx > 0 ? cx + dx : cx - dx - w + 1, sy > 0 ? cy + dy : cy - dy - h + 1, w, h, col);
        px(3, 3, 10, 10, '#334155');
        px(4, 4, 8, 8, '#64748b');
        px(6, 6, 4, 4, '#a78bfa');
        // Outward spike tip
        px(0, 0, 4, 4, '#cbd5e1');
        px(1, 1, 2, 2, '#ffffff');
      }
    } else if (theme === 'arcane') {
      // Frosted Ice Crystal & Hanging Icicles Frame (bottom-center reference style)
      r(4, 4, W - 8, H - 8, '#1d6fa3');
      r(6, 6, W - 12, H - 12, '#165380');
      // Diagonal crystal light reflection bands inside
      c.save();
      c.fillStyle = 'rgba(186, 230, 253, 0.14)';
      c.beginPath();
      c.moveTo(90, 6); c.lineTo(140, 6); c.lineTo(95, H - 6); c.lineTo(45, H - 6); c.closePath();
      c.fill();
      c.beginPath();
      c.moveTo(260, 6); c.lineTo(295, 6); c.lineTo(250, H - 6); c.lineTo(215, H - 6); c.closePath();
      c.fill();
      c.restore();
      // Glowing icy crystal frame
      r(3, 3, W - 6, 5, '#7dd3fc');
      r(3, H - 8, W - 6, 5, '#38bdf8');
      r(3, 3, 5, H - 6, '#7dd3fc');
      r(W - 8, 3, 5, H - 6, '#38bdf8');
      r(4, 4, W - 8, 2, '#e0f2fe');
      // Hanging pixel icicles along top rim
      for (let ix = 28; ix < W - 28; ix += 24) {
        const len = (ix % 48 === 28) ? 9 : 6;
        r(ix, 7, 5, 3, '#bae6fd');
        r(ix + 1, 10, 3, len - 4, '#e0f2fe');
        r(ix + 2, 7 + len - 1, 1, 2, '#ffffff');
      }
      // Sharp faceted ice crystal clusters in all 4 corners
      const corners = [[0, 0, 1, 1], [W - 1, 0, -1, 1], [0, H - 1, 1, -1], [W - 1, H - 1, -1, -1]];
      for (const [cx, cy, sx, sy] of corners) {
        const px = (dx, dy, w, h, col) => r(sx > 0 ? cx + dx : cx - dx - w + 1, sy > 0 ? cy + dy : cy - dy - h + 1, w, h, col);
        px(1, 1, 14, 7, '#38bdf8');
        px(1, 1, 7, 14, '#38bdf8');
        px(2, 2, 10, 5, '#bae6fd');
        px(2, 2, 5, 10, '#bae6fd');
        px(3, 3, 5, 5, '#ffffff');
      }
    } else if (theme === 'traitor') {
      // Crimson-Core Armored Steel Frame (dead-center reference style)
      r(2, 3, W - 4, H - 6, '#3b4252');
      r(4, 5, W - 8, H - 10, '#2a303c');
      // Deep crimson inner plate
      r(12, 13, W - 28, H - 26, '#5a1428');
      r(13, 14, W - 30, H - 28, '#480f20');
      r(12, 13, W - 28, 1, '#f43f5e');
      // Top & bottom amber-crimson hazard chevrons
      for (let hx = 46; hx < W - 52; hx += 10) {
        r(hx, 6, 5, 4, '#f59e0b');
        r(hx + 5, 6, 5, 4, '#111318');
        r(hx, H - 10, 5, 4, '#f59e0b');
        r(hx + 5, H - 10, 5, 4, '#111318');
      }
      // Right-side armor grille vents
      for (let vy = 18; vy < H - 18; vy += 5) {
        r(W - 13, vy, 8, 2, '#111318');
      }
      // Steel corner rivets
      for (const [bx, by] of [[5, 5], [W - 9, 5], [5, H - 9], [W - 9, H - 9]]) {
        r(bx, by, 4, 4, '#111318');
        r(bx + 1, by + 1, 2, 2, '#fda4af');
      }
    } else {
      // Sovereign Abyssal Crimson & Royal Gold Filigree Frame (Queen)
      r(4, 4, W - 8, H - 8, '#380a1c');
      r(7, 7, W - 14, H - 14, '#260718');
      r(2, 2, W - 4, 6, '#881337');
      r(2, H - 8, W - 4, 6, '#881337');
      r(2, 2, 6, H - 4, '#881337');
      r(W - 8, 2, 6, H - 4, '#881337');
      r(2, 2, W - 4, 2, '#fcd34d');
      r(2, H - 4, W - 4, 2, '#e84855');
      r(8, 8, W - 16, 1, '#fbbf24');
      r(8, H - 9, W - 16, 1, '#e84855');
      // Royal ruby & gold corner crowns
      const corners = [[0, 0, 1, 1], [W - 1, 0, -1, 1], [0, H - 1, 1, -1], [W - 1, H - 1, -1, -1]];
      for (const [cx, cy, sx, sy] of corners) {
        const px = (dx, dy, w, h, col) => r(sx > 0 ? cx + dx : cx - dx - w + 1, sy > 0 ? cy + dy : cy - dy - h + 1, w, h, col);
        px(0, 0, 15, 6, '#f59e0b');
        px(0, 0, 6, 15, '#f59e0b');
        px(1, 1, 12, 3, '#fef08a');
        px(1, 1, 3, 12, '#fef08a');
        px(4, 4, 6, 6, '#e84855');
        px(5, 5, 3, 3, '#fda4af');
      }
    }
  }

  function drawDialoguePortrait(theme, now) {
    const pc = document.getElementById('dlg-portrait-canvas');
    if (!pc) return;
    const pCtx = pc.getContext('2d');
    pCtx.imageSmoothingEnabled = false;
    pCtx.clearRect(0, 0, pc.width, pc.height);

    const bossMap = {
      forge: { bossId: 'forge_warden', color: '#b45309', accent: '#fbbf24' },
      plague: { bossId: 'plague_alchemist', color: '#15803d', accent: '#4ade80' },
      shadow: { bossId: 'shadow_marksman', color: '#6d28d9', accent: '#c4b5fd' },
      arcane: { bossId: 'ricochet_archmage', color: '#0369a1', accent: '#7dd3fc' },
      traitor: { bossId: 'traitor_knight', color: '#9f1239', accent: '#fda4af' },
      queen: { bossId: 'queen', color: '#9f1239', accent: '#fbbf24', isQueen: true },
    };

    // Always show the actual boss or monster from the current wave (never the player knight)
    let source = null;
    if (combat && Array.isArray(combat.enemies) && combat.enemies.length > 0) {
      source = combat.enemies.find((e) => e.isBoss) || combat.enemies[0];
    }

    let portraitEntity;
    let scale = 2;
    let cx = 12;
    let cy = 13;

    if (source && source.isBoss) {
      scale = source.isQueen ? 1.05 : 1.18;
      cx = Math.round(pc.width / (2 * scale));
      cy = Math.round((pc.height / (2 * scale)) + (source.isQueen ? 2 : 3));
      portraitEntity = {
        x: cx,
        y: cy,
        r: source.r || 14,
        isBoss: true,
        isQueen: Boolean(source.isQueen),
        cursed: Boolean(source.cursed),
        bossId: source.id || source.bossId,
        color: source.color,
        accent: source.accent,
        eyeColor: source.eyeColor || '#fef08a',
        hitFlash: 0,
      };
    } else if (source) {
      scale = 2;
      cx = 12;
      cy = 13;
      portraitEntity = {
        x: cx,
        y: cy,
        r: source.r || 8,
        isBoss: false,
        isQueen: false,
        isElite: Boolean(source.isElite),
        monsterKind: source.monsterKind || 'imp',
        color: source.color,
        accent: source.accent,
        eyeColor: source.eyeColor || '#facc15',
        hitFlash: 0,
      };
    } else if (bossMap[theme]) {
      const bm = bossMap[theme];
      scale = bm.isQueen ? 1.05 : 1.18;
      cx = Math.round(pc.width / (2 * scale));
      cy = Math.round((pc.height / (2 * scale)) + (bm.isQueen ? 2 : 3));
      portraitEntity = {
        x: cx,
        y: cy,
        r: bm.isQueen ? 16 : 14,
        isBoss: true,
        isQueen: Boolean(bm.isQueen),
        bossId: bm.bossId,
        color: bm.color,
        accent: bm.accent,
        eyeColor: '#fef08a',
        hitFlash: 0,
      };
    } else {
      const impSpec = getMonsterSpec('imp') || { color: '#991b1b', accent: '#fca5a5', eyeColor: '#facc15', radius: 8 };
      portraitEntity = {
        x: 12,
        y: 13,
        r: impSpec.radius || 8,
        isBoss: false,
        isQueen: false,
        monsterKind: 'imp',
        color: impSpec.color,
        accent: impSpec.accent,
        eyeColor: impSpec.eyeColor || '#facc15',
        hitFlash: 0,
      };
    }

    pCtx.save();
    pCtx.scale(scale, scale);
    ctx = pCtx;
    try {
      drawPixelMonster(portraitEntity, { x: cx, y: cy + 20 }, now || performance.now());
    } finally {
      ctx = mainCtx;
    }
    pCtx.restore();
  }

  function showDialogueBox() {
    if (!activeDialogue) return;
    const wasHidden = uiDialogue.classList.contains('hidden');
    uiDialogue.classList.remove('hidden');
    if (wasHidden) {
      uiDialogue.classList.remove('dlg-enter');
      void uiDialogue.offsetWidth;
      uiDialogue.classList.add('dlg-enter');
    }
    const themeNames = ['dlg-theme-herald', 'dlg-theme-forge', 'dlg-theme-plague', 'dlg-theme-shadow', 'dlg-theme-arcane', 'dlg-theme-traitor', 'dlg-theme-queen'];
    uiDialogue.classList.remove(...themeNames);
    const dlgTheme = activeDialogue.theme || 'herald';
    uiDialogue.classList.add('dlg-theme-' + dlgTheme);
    drawDialogueFrame(dlgTheme);
    drawDialoguePortrait(dlgTheme, performance.now());
    const badgePrefix = activeDialogue.badge ? activeDialogue.badge + ' ' : '';
    document.getElementById('dlg-speaker').textContent = badgePrefix + activeDialogue.speaker;
    document.getElementById('dlg-speaker').style.color = activeDialogue.portraitColor || '#ffc966';
    dialogueFullText = activeDialogue.lines[dialogueLineIdx] || '';
    dialogueRevealChars = 0;
    const dlgTextEl = document.getElementById('dlg-text');
    dlgTextEl.textContent = '';
    dlgTextEl.classList.add('dlg-typing');
    const isLast = dialogueLineIdx >= activeDialogue.lines.length - 1;
    document.getElementById('dlg-next-btn').textContent = isLast ? 'В бой! (Пробел)' : 'Далее (Пробел)';
  }

  function updateDialogueReveal(dt) {
    if (!activeDialogue || !dialogueFullText) return;
    if (dialogueRevealChars >= dialogueFullText.length) return;
    const prevCount = Math.floor(dialogueRevealChars);
    dialogueRevealChars = Math.min(dialogueFullText.length, dialogueRevealChars + dt * 42);
    const nextCount = Math.floor(dialogueRevealChars);
    if (nextCount !== prevCount) {
      const dlgTextEl = document.getElementById('dlg-text');
      dlgTextEl.textContent = dialogueFullText.slice(0, nextCount);
      if (nextCount >= dialogueFullText.length) {
        dlgTextEl.classList.remove('dlg-typing');
      }
    }
  }

  function advanceDialogue() {
    if (!activeDialogue) return;
    SFX.unlock();
    SFX.click();
    // If line is still revealing left-to-right, finish it instantly on first click/Space
    if (dialogueFullText && dialogueRevealChars < dialogueFullText.length) {
      dialogueRevealChars = dialogueFullText.length;
      const dlgTextEl = document.getElementById('dlg-text');
      dlgTextEl.textContent = dialogueFullText;
      dlgTextEl.classList.remove('dlg-typing');
      return;
    }
    dialogueLineIdx += 1;
    if (combat && combat.isCoop && MP.role === 'guest') return;
    if (dialogueLineIdx >= activeDialogue.lines.length) {
      activeDialogue = null;
      dialogueFullText = '';
      dialogueRevealChars = 0;
      uiDialogue.classList.add('hidden');
      uiDialogue.classList.remove('dlg-enter');
      if (combat && combat.status === 'dialogue') {
        combat.status = 'playing';
        lockMouseInGame();
      }
      if (combat && combat.isCoop && MP.role === 'host') {
        MP.send({ t: 'dlg_sync', closed: true });
      }
    } else {
      showDialogueBox();
      if (combat && combat.isCoop && MP.role === 'host') {
        MP.send({ t: 'dlg_sync', closed: false, lineIdx: dialogueLineIdx });
      }
    }
  }

  function spawnParticles(list, x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (speed || 60) * (0.4 + Math.random() * 0.8);
      list.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.25 + Math.random() * 0.25,
        maxLife: 0.5,
        color,
        size: 2 + Math.floor(Math.random() * 2),
      });
    }
  }

  function spawnBallShatter(list, x, y, spec, syncToGuest) {
    if (!list) return;
    const sp = spec || { id: 'normal', color: '#9aa4b2', accent: '#ffffff', radius: 4 };
    const count = sp.radius >= 6 ? 18 : 13;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const spd = 48 + Math.random() * 92;
      const col = i % 3 === 0 ? '#ffffff' : (i % 2 === 0 ? sp.accent : sp.color);
      list.push({
        x: x + (Math.random() - 0.5) * 3,
        y: y + (Math.random() - 0.5) * 3,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        drag: 0.9,
        life: 0.24 + Math.random() * 0.24,
        maxLife: 0.48,
        color: col,
        size: i % 4 === 0 ? 3 : 2,
      });
    }
    list.push({
      kind: 'ring',
      x, y,
      vx: 0, vy: 0,
      r: Math.max(3, sp.radius || 4),
      maxR: (sp.radius || 4) * 3.4 + 6,
      life: 0.22,
      maxLife: 0.22,
      color: sp.accent || '#ffffff',
      size: 2,
    });
    if (syncToGuest && MP.role === 'host' && MP.connected) {
      MP.send({ t: 'event', kind: 'shatter', x: Math.round(x), y: Math.round(y), ballId: sp.id || 'normal' });
    }
  }

  function addFloatingText(list, x, y, text, color) {
    list.push({ x, y, text, color: color || '#ffc966', life: 0.85 });
  }

  function handleCoopTeamHit(victimPl, victimShield, reason) {
    if (!combat || !combat.isCoop) return false;
    if (combat.teamLives > 0) {
      combat.teamLives -= 1;
      combat.player.invulnTimer = 1.4;
      if (combat.guest) combat.guest.invulnTimer = 1.4;
      if (victimShield && victimShield.durability <= 0) {
        victimShield.durability = victimShield.maxDurability;
        victimShield.poisonTicks = 0;
      }
      combat.shake = 5;
      addFloatingText(combat.floatingTexts, victimPl.x, victimPl.y - 18, 'ОБЩАЯ ЖИЗНЬ!', '#fef08a');
      MP.send({ t: 'event', kind: 'float', x: victimPl.x, y: victimPl.y - 18, text: 'ОБЩАЯ ЖИЗНЬ!', color: '#fef08a' });
      MP.send({ t: 'event', kind: 'sfx', name: 'shieldBreak' });
      SFX.shieldBreak();
      return true;
    }
    return false;
  }

  function triggerWaveLoss(reason) {
    if (!combat || combat.status !== 'playing') return;
    if (combat.isCoop && MP.role === 'host') {
      if (handleCoopTeamHit(combat.player, combat.shieldState, reason)) return;
    }
    combat.status = 'lost';
    combat.failReason = reason;
    if (reason === 'shield') SFX.shieldBreak();
    else SFX.death();

    const title = reason === 'shield'
      ? 'ЩИТ СЛОМАН!'
      : (reason === 'fire' ? 'ОЖОГ ОТ СВЕЧИ!' : 'ВЫ ПОГИБЛИ!');
    const sub = reason === 'shield'
      ? 'Прочность щита упала до 0 — волна провалена. При повторе щит полностью починится.'
      : (reason === 'fire'
        ? 'Горящие свечи в углах арены обжигают — не прячься вплотную к огню!'
        : 'Один смертельный удар оборвал волну. Монеты и щиты сохранены.');
    if (combat.isCoop && MP.role === 'host') {
      MP.wave = combat.cfg.wave;
      MP.send({ t: 'event', kind: 'coop_loss', title, sub });
      showResultOverlay(
        title,
        sub,
        '#ff8a93',
        buildPostMatchButtons(`Реванш: Волна ${combat.cfg.wave}`, () => { MP.send({ t: 'return_lobby' }); setScreen('mp_lobby'); })
      );
      return;
    }
    showResultOverlay(title, sub, '#ff8a93', [
      { label: `Повторить волну ${combat.cfg.wave}`, primary: true, onClick: () => startWave(combat.cfg.wave) },
      { label: 'В меню прокачки', primary: false, onClick: () => setScreen('upgrade') },
    ]);
  }

  function triggerWaveWin() {
    if (!combat || combat.status !== 'playing') return;
    combat.status = 'won';
    SFX.win();

    const cfg = combat.cfg;
    save.coins += cfg.coinReward;
    let extraNote = '';
    if (cfg.isBossWave) {
      save.stats.bossKills = (save.stats.bossKills || 0) + 1;
      if (!combat.shieldState.tookDamage) {
        save.stats.flawlessBossKills = (save.stats.flawlessBossKills || 0) + 1;
      }
      if (cfg.boss && cfg.boss.craftDrop) {
        const mat = cfg.boss.craftDrop;
        save.materials[mat] = (save.materials[mat] || 0) + 1;
        const shMatch = Object.values(SHIELDS).find((s) => s.craftMaterial === mat);
        extraNote = ` Выбит ресурс для Наковальни: ${shMatch ? shMatch.materialName : mat}!`;
      }
    }

    if (cfg.isFinalQueen) {
      save.stats.queenDefeated = true;
      persistSave(save);
      showResultOverlay(
        'КОРОЛЕВА ПОВЕРЖЕНА!',
        `Ты прошёл все 111 волн и очистил мир от нечисти! Награда за финал: +${cfg.coinReward} м. (+${combat.killCoinsEarned || 0} м. за убийства).`,
        '#ffc966',
        [
          { label: 'В меню прокачки', primary: true, onClick: () => setScreen('upgrade') },
          { label: 'Главное меню', primary: false, onClick: () => setScreen('menu') },
        ]
      );
      return;
    }

    const nextWave = Math.min(TOTAL_WAVES, cfg.wave + 1);
    save.currentWave = nextWave;
    if (nextWave > save.highestWaveReached) {
      save.highestWaveReached = nextWave;
    }
    if (cfg.wave === 10) {
      extraNote += ' Доска Достижений открыта в меню прокачки!';
    }
    persistSave(save);

    if (combat.isCoop && MP.role === 'host') {
      MP.wave = nextWave;
      MP.send({ t: 'event', kind: 'coop_win', wave: cfg.wave, waveCoins: cfg.coinReward, craftDrop: cfg.boss ? cfg.boss.craftDrop : null });
      showResultOverlay(
        `ВОЛНА ${cfg.wave} ПРОЙДЕНА!`,
        `Кооп-победа! За волну: +${cfg.coinReward} м., за убийства: +${combat.killCoinsEarned || 0} м.${extraNote}`,
        '#ffc966',
        buildPostMatchButtons(`Готов: Волна ${nextWave}`, () => { MP.send({ t: 'return_lobby' }); setScreen('mp_lobby'); })
      );
      return;
    }
    showResultOverlay(
      `ВОЛНА ${cfg.wave} ПРОЙДЕНА!`,
      `За волну: +${cfg.coinReward} м., за убийства: +${combat.killCoinsEarned || 0} м.${extraNote}`,
      '#ffc966',
      [
        { label: `Волна ${nextWave}`, primary: true, onClick: () => startWave(nextWave) },
        { label: 'Прокачка / Наковальня', primary: false, onClick: () => setScreen('upgrade') },
      ]
    );
  }

  function showResultOverlay(title, desc, titleColor, buttons) {
    unlockMouseInGame();
    uiOverlay.classList.remove('hidden');
    const tEl = document.getElementById('ov-title');
    const dEl = document.getElementById('ov-desc');
    const actionsEl = document.getElementById('ov-actions');
    tEl.textContent = title;
    tEl.style.color = titleColor || '#f3f4f6';
    dEl.textContent = desc;
    actionsEl.innerHTML = '';
    for (const b of buttons) {
      const btn = document.createElement('button');
      btn.className = b.primary ? 'btn-main' : 'btn-sec';
      if (b.id) btn.id = b.id;
      if (b.baseLabel) btn.setAttribute('data-base-label', b.baseLabel);
      btn.textContent = b.label;
      btn.addEventListener('click', () => {
        SFX.unlock();
        SFX.click();
        if (!b.keepOpen) uiOverlay.classList.add('hidden');
        b.onClick();
      });
      actionsEl.appendChild(btn);
    }
  }

  function getNearestPlayer(x, y) {
    if (!combat) return null;
    const p = combat.player;
    if (!combat.isCoop || !combat.guest) return p;
    const g = combat.guest;
    const dp = Math.hypot(p.x - x, p.y - y);
    const dg = Math.hypot(g.x - x, g.y - y);
    return dg < dp ? g : p;
  }

  function getCoopChronosFactor() {
    if (!combat || !combat.isCoop) return null;
    let factor = 1.0;
    if (combat.shieldSpec && combat.shieldSpec.slowAuraRadius > 0) {
      factor = Math.min(factor, combat.shieldSpec.slowAuraFactor || 0.8);
    }
    if (combat.guestShieldSpec && combat.guestShieldSpec.slowAuraRadius > 0) {
      factor = Math.min(factor, combat.guestShieldSpec.slowAuraFactor || 0.8);
    }
    return factor < 0.99 ? factor : null;
  }

  function updateCombat(dt) {
    if (!combat || combat.status !== 'playing' || combat.reconnectPaused) return;
    if (combat.isCoop && MP.role === 'guest') {
      if (combat.guest) combat.guest.aimAngle = Math.atan2(mouse.aimDy, mouse.aimDx);
      for (const b of combat.balls) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      }
      for (let i = combat.particles.length - 1; i >= 0; i--) {
        const pt = combat.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.drag) { pt.vx *= Math.pow(0.18, dt); pt.vy *= Math.pow(0.18, dt); }
        pt.life -= dt;
        if (pt.life <= 0) combat.particles.splice(i, 1);
      }
      for (let i = combat.floatingTexts.length - 1; i >= 0; i--) {
        combat.floatingTexts[i].y -= 18 * dt;
        combat.floatingTexts[i].life -= dt;
        if (combat.floatingTexts[i].life <= 0) combat.floatingTexts.splice(i, 1);
      }
      return;
    }
    if (combat.hitstop > 0) {
      combat.hitstop -= dt;
      return;
    }
    if (combat.shake > 0) combat.shake = Math.max(0, combat.shake - dt * 16);

    const p = combat.player;
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);

    p.aimAngle = Math.atan2(mouse.aimDy, mouse.aimDx);

    // Pre-wave countdown: player cannot move and enemies cannot move/shoot/hurt yet
    if (combat.waveCountdown > 0) {
      p.isMoving = false;
      const cd = stepWaveCountdown(combat, dt);
      if (!cd.ready) {
        if (cd.displayNumber < combat.lastCountdownTick) {
          combat.lastCountdownTick = cd.displayNumber;
          SFX.countdownTick();
        }
        return;
      } else {
        combat.goBannerTimer = 0.55;
        SFX.countdownGo();
      }
    }

    // WASD + Arrow movement
    let mx = 0;
    let my = 0;
    if (keys['KeyW'] || keys['ArrowUp']) my -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) my += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) mx += 1;
    tickBuffs(combat.buffs, dt);
    if (p.frostTimer > 0) p.frostTimer = Math.max(0, p.frostTimer - dt);
    const activeSpeed = p.speed * combat.buffs.speedMult * (p.frostTimer > 0 ? 0.7 : 1.0);
    const activeArcRad = Math.min(Math.PI, p.arcRad + combat.buffs.shieldArcBonusRad);

    // Periodic power-up orb spawn on arena
    combat.powerupSpawnTimer -= dt;
    if (combat.powerupSpawnTimer <= 0) {
      combat.powerupSpawnTimer = 8.5 + Math.random() * 4.0;
      if (combat.powerups.length < 2) {
        const ids = Object.keys(POWERUP_TYPES);
        const pick = ids[Math.floor(Math.random() * ids.length)];
        combat.powerups.push({
          id: pick,
          spec: POWERUP_TYPES[pick],
          x: ARENA.left + 26 + Math.random() * (ARENA.right - ARENA.left - 52),
          y: ARENA.top + 26 + Math.random() * (ARENA.bottom - ARENA.top - 52),
          life: 12,
          r: 7,
        });
      }
    }

    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      p.x += (mx / len) * activeSpeed * dt;
      p.y += (my / len) * activeSpeed * dt;
      p.x = Math.max(ARENA.left + p.r + 2, Math.min(ARENA.right - p.r - 2, p.x));
      p.y = Math.max(ARENA.top + p.r + 2, Math.min(ARENA.bottom - p.r - 2, p.y));
      p.isMoving = true;
      p.walkPhase += dt * 14 * (combat.shieldSpec.speedMult || 1);
    } else {
      p.isMoving = false;
    }
    if (combat.goBannerTimer > 0) {
      combat.goBannerTimer = Math.max(0, combat.goBannerTimer - dt);
    }

    // Co-op Guest movement, torch & shield poison DoT (Host authoritative)
    if (combat.isCoop && combat.guest) {
      const g = combat.guest;
      if (g.invulnTimer > 0) g.invulnTimer = Math.max(0, g.invulnTimer - dt);
      if (g.frostTimer > 0) g.frostTimer = Math.max(0, g.frostTimer - dt);
      g.aimAngle = MP.remoteInput.aimAngle;
      const gSpd = g.speed * combat.buffs.speedMult * (g.frostTimer > 0 ? 0.7 : 1.0);
      const gmx = MP.remoteInput.mx, gmy = MP.remoteInput.my;
      if (gmx || gmy) {
        const gl = Math.hypot(gmx, gmy);
        g.x = Math.max(ARENA.left + g.r + 2, Math.min(ARENA.right - g.r - 2, g.x + (gmx / gl) * gSpd * dt));
        g.y = Math.max(ARENA.top + g.r + 2, Math.min(ARENA.bottom - g.r - 2, g.y + (gmy / gl) * gSpd * dt));
        g.isMoving = true;
        g.walkPhase += dt * 14 * (combat.guestShieldSpec.speedMult || 1);
      } else {
        g.isMoving = false;
      }
      if (g.invulnTimer <= 0 && isTouchingCornerTorch(g, ARENA)) {
        if (!handleCoopTeamHit(g, combat.guestShieldState, 'fire')) {
          triggerWaveLoss('fire');
          return;
        }
      }
      if (tickPoisonTimers(combat.guestShieldState, dt)) {
        if (!handleCoopTeamHit(g, combat.guestShieldState, 'shield')) {
          triggerWaveLoss('shield');
          return;
        }
      }
    }

    // Corner candle anti-camping flame check (tight hitbox)
    if (p.invulnTimer <= 0 && isTouchingCornerTorch(p, ARENA)) {
      const hit = applyPlayerHit(p);
      if (hit.outcome === 'dodged') {
        p.invulnTimer = 0.6;
        addFloatingText(combat.floatingTexts, p.x, p.y - 16, 'УКЛОНЕНИЕ!', '#c4b5fd');
      } else if (hit.outcome === 'extra_life') {
        p.invulnTimer = 1.2;
        combat.shake = 5;
        addFloatingText(combat.floatingTexts, p.x, p.y - 16, 'ДОП. ЖИЗНЬ!', '#fef08a');
      } else {
        spawnParticles(combat.particles, p.x, p.y, '#f97316', 16, 85);
        triggerWaveLoss('fire');
        return;
      }
    }

    // Shield Poison DoT
    const prevDur = combat.shieldState.durability;
    const shieldPoisonBroken = tickPoisonTimers(combat.shieldState, dt);
    if (combat.shieldState.durability < prevDur) {
      combat.shieldState.tookDamage = true;
      SFX.poison();
      addFloatingText(combat.floatingTexts, p.x, p.y - 14, '-1 ЯД', '#4ade80');
    }
    if (shieldPoisonBroken) {
      triggerWaveLoss('shield');
      return;
    }

    // Skibidi Shield Summons (3 toilets every 20s)
    if (combat.shieldSpec.summonIntervalSec > 0) {
      combat.summonTimer -= dt;
      if (combat.summonTimer <= 0) {
        combat.summonTimer = combat.shieldSpec.summonIntervalSec;
        for (let i = 0; i < combat.shieldSpec.summonCount; i++) {
          const ang = (i / combat.shieldSpec.summonCount) * Math.PI * 2;
          combat.summons.push({
            x: Math.max(ARENA.left + 12, Math.min(ARENA.right - 12, p.x + Math.cos(ang) * 20)),
            y: Math.max(ARENA.top + 12, Math.min(ARENA.bottom - 12, p.y + Math.sin(ang) * 20)),
            r: 6,
            hp: 1,
            fireTimer: 0.7 + i * 0.25,
          });
        }
        addFloatingText(combat.floatingTexts, p.x, p.y - 18, 'СКИБИДИ x3!', '#f8fafc');
        SFX.coin();
      }
    }

    // Update Skibidi summons
    for (let i = combat.summons.length - 1; i >= 0; i--) {
      const s = combat.summons[i];
      if (s.hp <= 0) {
        combat.summons.splice(i, 1);
        continue;
      }
      // Target boss first, else nearest enemy
      const target = combat.enemies.find((e) => e.isBoss && e.hp > 0) || combat.enemies.find((e) => e.hp > 0);
      if (target) {
        const dx = target.x - s.x;
        const dy = target.y - s.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist > 45) {
          s.x += (dx / dist) * 44 * dt;
          s.y += (dy / dist) * 44 * dt;
        }
        s.fireTimer -= dt;
        if (s.fireTimer <= 0) {
          s.fireTimer = 2.8;
          const b = createBall('normal_gold', s.x, s.y, (dx / dist) * 130, (dy / dist) * 130, true);
          b.damageOverride = 3;
          b.deflectCooldown = 0.2;
          combat.balls.push(b);
          SFX.deflect();
        }
      }
    }

    // Update Enemies & Bosses
    for (let i = combat.enemies.length - 1; i >= 0; i--) {
      const e = combat.enemies[i];
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);

      // Enemy poison DoT
      const ePrev = e.hp;
      tickPoisonTimers(e, dt);
      if (e.hp < ePrev) {
        e.hitFlash = 0.1;
        addFloatingText(combat.floatingTexts, e.x, e.y - 12, '-1', '#4ade80');
      }

      if (e.hp <= 0.001) {
        spawnParticles(combat.particles, e.x, e.y, e.accent, e.isBoss || e.isElite ? 24 : 12, e.isBoss || e.isElite ? 100 : 70);
        SFX.enemyKill();
        save.stats.kills = (save.stats.kills || 0) + 1;
        if (!e.isMiniSplit) {
          const killCoins = getKillCoinReward(combat.cfg.wave, e.isElite, e.isBoss);
          save.coins += killCoins;
          combat.killCoinsEarned = (combat.killCoinsEarned || 0) + killCoins;
          addFloatingText(combat.floatingTexts, e.x, e.y - 16, `+${killCoins} м.`, '#ffc966');
          if (combat.isCoop && MP.role === 'host') MP.send({ t: 'event', kind: 'kill_coins', coins: killCoins, monsterId: e.isBoss ? null : e.monsterKind });
        }
        if (!e.isBoss && e.monsterKind && markMonsterDiscovered(save, e.monsterKind)) {
          const mSpec = getMonsterSpec(e.monsterKind);
          persistSave(save);
          showToast(`Изучен монстр: ${mSpec ? mSpec.name : e.name}!`);
        }
        // Splitter slime divides into 2 tiny 1-HP mini-slimes if room allows
        if (e.splitsOnDeath && !e.isMiniSplit && combat.enemies.length < 4) {
          for (const offset of [-14, 14]) {
            combat.enemies.push({
              isBoss: false, isElite: false, isMiniSplit: true,
              monsterKind: 'splitter_slime', behavior: 'roam',
              speed: 32, orbitDir: 1, aiTimer: 0.4,
              preferredBall: 'normal', attackPattern: 'direct',
              burstCount: 1, eyeColor: '#ffffff', name: 'Мини-слизень',
              x: Math.max(ARENA.left + 14, Math.min(ARENA.right - 14, e.x + offset)),
              y: e.y, vx: offset * 2, vy: 12, r: 5, hp: 1, maxHp: 1,
              color: '#06b6d4', accent: '#cffafe',
              fireTimer: 1.4, fireInterval: 2.3,
              poisonTicks: 0, poisonTimer: 0, hitFlash: 0,
            });
          }
          addFloatingText(combat.floatingTexts, e.x, e.y - 14, 'ДЕЛЕНИЕ x2!', '#67e8f9');
        }
        // Elite guaranteed drops a powerup; normal mob has 30% chance
        if ((e.isElite || Math.random() < 0.3) && combat.powerups.length < 3) {
          const ids = Object.keys(POWERUP_TYPES);
          const pick = ids[Math.floor(Math.random() * ids.length)];
          combat.powerups.push({ id: pick, spec: POWERUP_TYPES[pick], x: e.x, y: e.y, life: 12, r: 7 });
        }
        combat.enemies.splice(i, 1);
        continue;
      }

      // Healer Acolyte heals a wounded ally every 4.5s
      if (e.healsAllies) {
        e.healTimer = (e.healTimer || 4.5) - dt;
        if (e.healTimer <= 0) {
          e.healTimer = 4.5;
          const wounded = combat.enemies.find((ally) => ally !== e && ally.hp > 0 && ally.hp < ally.maxHp);
          if (wounded) {
            wounded.hp = Math.min(wounded.maxHp, Number((wounded.hp + 1).toFixed(2)));
            spawnParticles(combat.particles, wounded.x, wounded.y, '#4ade80', 10, 55);
            addFloatingText(combat.floatingTexts, wounded.x, wounded.y - 14, '+1 ХП', '#4ade80');
          }
        }
      }

      if (e.isBoss) {
        // Unique Boss Movement Patterns
        e.moveTimer = (e.moveTimer || 0) - dt;
        const cxA = (ARENA.left + ARENA.right) / 2;
        const cyA = (ARENA.top + ARENA.bottom) / 2;
        const targetPl = getNearestPlayer(e.x, e.y) || p;
        if (e.bossMove === 'charge_slam') {
          if (e.moveTimer <= 0) {
            e.moveTimer = 3.6;
            const ang = Math.atan2(targetPl.y - e.y, targetPl.x - e.x);
            e.vx = Math.cos(ang) * 46;
            e.vy = Math.sin(ang) * 46;
            spawnParticles(combat.particles, e.x, e.y, '#fbbf24', 8, 55);
          } else {
            e.vx *= Math.pow(0.28, dt);
            e.vy *= Math.pow(0.28, dt);
          }
        } else if (e.bossMove === 'perimeter') {
          e.movePhase = (e.movePhase || 0) + dt * 0.55;
          const tx = cxA + Math.cos(e.movePhase) * 82;
          const ty = cyA + Math.sin(e.movePhase) * 82;
          e.vx = (tx - e.x) * 1.8;
          e.vy = (ty - e.y) * 1.8;
        } else if (e.bossMove === 'corner_blink') {
          if (e.moveTimer <= 0) {
            e.moveTimer = 4.0;
            const corners = [
              [ARENA.left + 26, ARENA.top + 26],
              [ARENA.right - 26, ARENA.top + 26],
              [ARENA.left + 26, ARENA.bottom - 26],
              [ARENA.right - 26, ARENA.bottom - 26],
            ].filter(([cx, cy]) => Math.hypot(cx - targetPl.x, cy - targetPl.y) > 55);
            const pick = corners[Math.floor(Math.random() * corners.length)] || [ARENA.left + 26, ARENA.top + 26];
            spawnParticles(combat.particles, e.x, e.y, '#c4b5fd', 10, 60);
            e.x = pick[0];
            e.y = pick[1];
            spawnParticles(combat.particles, e.x, e.y, '#c4b5fd', 10, 60);
            e.vx = 0;
            e.vy = 0;
          }
        } else if (e.bossMove === 'center_spiral') {
          e.movePhase = (e.movePhase || 0) + dt * 0.75;
          const tx = cxA + Math.cos(e.movePhase) * 32;
          const ty = cyA - 24 + Math.sin(e.movePhase * 1.4) * 20;
          e.vx = (tx - e.x) * 2.0;
          e.vy = (ty - e.y) * 2.0;
        } else if (e.bossMove === 'duelist_dash') {
          if (e.moveTimer <= 0) {
            e.moveTimer = 2.8;
            const ang = Math.atan2(targetPl.y - e.y, targetPl.x - e.x) + (Math.random() > 0.5 ? 1.1 : -1.1);
            e.vx = Math.cos(ang) * 46;
            e.vy = Math.sin(ang) * 46;
          } else {
            e.vx *= Math.pow(0.45, dt);
            e.vy *= Math.pow(0.45, dt);
          }
        } else if (e.bossMove === 'queen_dance') {
          e.movePhase = (e.movePhase || 0) + dt * 1.0;
          const tx = cxA + Math.sin(e.movePhase) * 78;
          const ty = ARENA.top + 52 + Math.sin(e.movePhase * 2) * 26;
          e.vx = (tx - e.x) * 2.8;
          e.vy = (ty - e.y) * 2.8;
        }
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        const padB = e.r + 6;
        if (e.x < ARENA.left + padB) { e.x = ARENA.left + padB; e.vx = Math.abs(e.vx); }
        if (e.x > ARENA.right - padB) { e.x = ARENA.right - padB; e.vx = -Math.abs(e.vx); }
        if (e.y < ARENA.top + padB) { e.y = ARENA.top + padB; e.vy = Math.abs(e.vy); }
        if (e.y > ARENA.bottom - padB) { e.y = ARENA.bottom - padB; e.vy = -Math.abs(e.vy); }

        // Boss minion summoning (respects max 5 enemies in room)
        if (e.canSummonMinions) {
          e.minionTimer -= dt;
          if (e.minionTimer <= 0) {
            e.minionTimer = e.isQueen ? 14.0 : 16.5;
            if (combat.enemies.length < 3) {
              const mPool = getMonsterPoolForWave(combat.cfg.wave);
              const mk = mPool[Math.floor(Math.random() * mPool.length)];
              const sx = Math.max(ARENA.left + 18, Math.min(ARENA.right - 18, e.x + (Math.random() > 0.5 ? 24 : -24)));
              const sy = Math.max(ARENA.top + 18, Math.min(ARENA.bottom - 40, e.y + 18));
              const mHp = Math.max(1, Number((combat.cfg.enemyHp * 0.8 * mk.hpMult).toFixed(2)));
              combat.enemies.push({
                isBoss: false,
                isElite: false,
                monsterKind: mk.id,
                behavior: mk.behavior,
                speed: mk.speed + (mk.id === 'golem' ? 2 : 6),
                orbitDir: Math.random() > 0.5 ? 1 : -1,
                aiTimer: 0.5,
                preferredBall: mk.preferredBall,
                burstCount: 1,
                attackPattern: mk.attackPattern || 'direct',
                eyeColor: mk.eyeColor,
                name: mk.name,
                x: sx,
                y: sy,
                vx: 16,
                vy: 12,
                r: mk.radius,
                hp: mHp,
                maxHp: mHp,
                color: mk.color,
                accent: mk.accent,
                fireTimer: 1.1,
                fireInterval: Math.max(1.25, (2.6 - combat.cfg.wave * 0.01) * mk.fireIntervalMult),
                poisonTicks: 0,
                poisonTimer: 0,
                hitFlash: 0,
              });
              spawnParticles(combat.particles, sx, sy, '#c4b5fd', 14, 70);
              addFloatingText(combat.floatingTexts, e.x, e.y - 18, 'ПРИЗЫВ!', '#d8b4fe');
              SFX.poison();
            }
          }
        }
      } else {
        const mobTarget = getNearestPlayer(e.x, e.y) || p;
        if (e.isElite && e.eliteStyle === 'dash_barrage') {
          e.specialTimer = (e.specialTimer || 2.0) - dt;
          if (e.specialTimer <= 0) {
            e.specialTimer = 2.4;
            const ang = Math.atan2(mobTarget.y - e.y, mobTarget.x - e.x) + (Math.random() > 0.5 ? 0.7 : -0.7);
            e.vx = Math.cos(ang) * 76;
            e.vy = Math.sin(ang) * 76;
            spawnParticles(combat.particles, e.x, e.y, '#f5a623', 8, 55);
          }
        }
        const coopChronos = getCoopChronosFactor();
        const mobScale = coopChronos !== null ? coopChronos : getChronosSpeedScale(e, mobTarget, combat.shieldSpec);
        const aiRes = stepMonsterAI(e, mobTarget, ARENA, dt * mobScale);
        if (aiRes.teleported) {
          spawnParticles(combat.particles, e.x, e.y, '#c4b5fd', 10, 60);
        }
      }

      // Co-op Guest enemy contact check
      if (combat.isCoop && combat.guest && combat.guest.invulnTimer <= 0 && Math.hypot(e.x - combat.guest.x, e.y - combat.guest.y) < e.r + combat.guest.r - 1) {
        if (!handleCoopTeamHit(combat.guest, combat.guestShieldState, 'hit')) {
          triggerWaveLoss('hit');
          return;
        }
      }

      // Contact with player is lethal
      if (p.invulnTimer <= 0 && Math.hypot(e.x - p.x, e.y - p.y) < e.r + p.r - 1) {
        const hit = applyPlayerHit(p);
        if (hit.outcome === 'dodged') {
          p.invulnTimer = 0.6;
          addFloatingText(combat.floatingTexts, p.x, p.y - 16, 'УКЛОНЕНИЕ!', '#c4b5fd');
        } else if (hit.outcome === 'extra_life') {
          p.invulnTimer = 1.2;
          combat.shake = 5;
          addFloatingText(combat.floatingTexts, p.x, p.y - 16, 'ДОП. ЖИЗНЬ!', '#fef08a');
        } else {
          triggerWaveLoss('hit');
          return;
        }
      }

      // Enemy / Boss shooting
      e.fireTimer -= dt;
      if (e.fireTimer <= 0) {
        e.fireTimer = e.fireInterval * (0.85 + Math.random() * 0.3);
        let pool = combat.cfg.ballPool;
        let burst = e.isBoss ? (e.burstCount || 3) : (e.burstCount || 1);
        if (e.isQueen) {
          const ph = getQueenPhase(e.hp, e.maxHp);
          pool = getQueenPhaseBalls(ph);
          burst = 2 + ph;
          e.fireTimer = Math.max(1.15, 1.75 - ph * 0.18);
        }
        const shootTarget = getNearestPlayer(e.x, e.y) || p;
        const aimToPlayer = Math.atan2(shootTarget.y - e.y, shootTarget.x - e.x);
        const pickType = () => {
          const usePref = !e.isBoss && e.preferredBall && Math.random() < 0.6;
          return usePref ? e.preferredBall : pool[Math.floor(Math.random() * pool.length)];
        };
        const fireOne = (typeId, angle, offsetLead) => {
          const spec = getBallSpec(typeId) || getBallSpec('normal');
          const bossSlow = e.isBoss ? 0.78 : 1.0;
          const baseSpd = (68 + Math.min(40, combat.cfg.wave * 0.32)) * spec.speedMult * bossSlow;
          const ox = offsetLead ? Math.cos(angle) * offsetLead : 0;
          const oy = offsetLead ? Math.sin(angle) * offsetLead : 0;
          combat.balls.push(createBall(typeId, e.x + ox, e.y + oy, Math.cos(angle) * baseSpd, Math.sin(angle) * baseSpd, false));
        };

        if (e.isBoss) {
          // Rhythmic Mini-Bullet-Hell Boss Patterns (geometric, readable, fair)
          e.volleyCount = (e.volleyCount || 0) + 1;
          e.spiralAngle = (e.spiralAngle || 0) + 0.48;
          if (e.bossAttack === 'iron_nova') {
            if (e.volleyCount % 2 === 1) {
              const count = 6;
              for (let k = 0; k < count; k++) {
                const t = (e.cursed && k === 0) ? 'cluster' : pickType();
                fireOne(t, e.spiralAngle + (k / count) * Math.PI * 2, 0);
              }
            } else {
              for (let k = -1; k <= 1; k++) fireOne(pickType(), aimToPlayer + k * 0.26, 0);
            }
          } else if (e.bossAttack === 'alchemist_cross') {
            const count = 5;
            for (let k = 0; k < count; k++) {
              const t = k === 0 ? 'poison' : (k === 2 ? 'red_bomb' : pickType());
              fireOne(t, e.spiralAngle + (k / count) * Math.PI * 2, 0);
            }
          } else if (e.bossAttack === 'sniper_line') {
            fireOne(pickType(), aimToPlayer, 8);
            fireOne(pickType(), aimToPlayer, 0);
            fireOne(pickType(), aimToPlayer, -8);
            fireOne('zigzag', aimToPlayer - 0.38, 0);
            fireOne('zigzag', aimToPlayer + 0.38, 0);
          } else if (e.bossAttack === 'arcane_spiral') {
            const count = 5;
            for (let k = 0; k < count; k++) {
              fireOne(k === 0 ? 'boomerang' : pickType(), e.spiralAngle + (k / count) * Math.PI * 2, 0);
            }
          } else if (e.bossAttack === 'duelist_combo') {
            fireOne('homing', aimToPlayer, 6);
            fireOne('vampire', aimToPlayer, -6);
            fireOne(pickType(), aimToPlayer - 0.35, 0);
            fireOne(pickType(), aimToPlayer + 0.35, 0);
          } else {
            // Queen 3-phase rhythmic mini-bullet-hell
            const ph = getQueenPhase(e.hp, e.maxHp);
            if (ph === 1) {
              for (let k = -1; k <= 1; k++) fireOne(k === 0 ? 'homing' : pickType(), aimToPlayer + k * 0.28, 0);
              fireOne(pickType(), aimToPlayer + Math.PI, 0);
            } else if (ph === 2) {
              for (let k = 0; k < 6; k++) fireOne(k % 3 === 0 ? 'boomerang' : pickType(), e.spiralAngle + (k / 6) * Math.PI * 2, 0);
            } else {
              for (let k = 0; k < 8; k++) fireOne(k % 4 === 0 ? 'vampire' : (k % 4 === 2 ? 'homing' : pickType()), e.spiralAngle + (k / 8) * Math.PI * 2, 0);
            }
          }
        } else if (e.isElite) {
          // Unique Elite Attacks
          if (e.eliteStyle === 'nova_ring') {
            for (let k = 0; k < 6; k++) fireOne(pickType(), aimToPlayer + (k / 6) * Math.PI * 2, 0);
          } else if (e.eliteStyle === 'spiral_storm') {
            e.spiralAngle = (e.spiralAngle || 0) + 0.6;
            for (let k = 0; k < 3; k++) fireOne(k === 0 ? 'homing' : pickType(), e.spiralAngle + (k / 3) * Math.PI * 2, 0);
          } else {
            // dash_barrage: tight 3-ball straight barrage
            for (let k = 0; k < 3; k++) fireOne(pickType(), aimToPlayer, (k - 1) * 9);
          }
        } else if (e.attackPattern === 'ring_nova') {
          for (let k = 0; k < 6; k++) fireOne(pickType(), aimToPlayer + (k / 6) * Math.PI * 2, 0);
        } else if (burst === 2) {
          fireOne(pickType(), aimToPlayer, 6);
          fireOne(pickType(), aimToPlayer, -6);
        } else {
          for (let bIdx = 0; bIdx < burst; bIdx++) {
            const spread = burst === 1 ? 0 : ((bIdx / (burst - 1)) - 0.5) * 0.36;
            fireOne(pickType(), aimToPlayer + spread, 0);
          }
        }
      }
    }

    // Check power-up pickups
    for (let i = combat.powerups.length - 1; i >= 0; i--) {
      const pu = combat.powerups[i];
      pu.life -= dt;
      if (pu.life <= 0) {
        combat.powerups.splice(i, 1);
        continue;
      }
      const picker = (Math.hypot(p.x - pu.x, p.y - pu.y) < p.r + pu.r + 3)
        ? { pl: p, sh: combat.shieldState }
        : (combat.isCoop && combat.guest && Math.hypot(combat.guest.x - pu.x, combat.guest.y - pu.y) < combat.guest.r + pu.r + 3
          ? { pl: combat.guest, sh: combat.guestShieldState }
          : null);
      if (picker) {
        applyPowerup(combat.buffs, picker.sh, pu.id);
        SFX.coin();
        spawnParticles(combat.particles, pu.x, pu.y, pu.spec.accent, 14, 85);
        addFloatingText(combat.floatingTexts, picker.pl.x, picker.pl.y - 16, pu.spec.name.toUpperCase() + '!', pu.spec.accent);
        combat.powerups.splice(i, 1);
      }
    }

    // Check wave clear
    if (combat.enemies.length === 0) {
      triggerWaveWin();
      return;
    }

    // Update Balls
    for (let i = combat.balls.length - 1; i >= 0; i--) {
      const b = combat.balls[i];
      const coopChronosBall = (!b.isDeflected) ? getCoopChronosFactor() : null;
      const speedScale = coopChronosBall !== null ? coopChronosBall : getChronosSpeedScale(b, p, combat.shieldSpec);
      b.isChronosSlowed = speedScale < 0.99;

      stepSpecialBallFlight(b, getNearestPlayer(b.x, b.y) || p, combat.enemies, dt, speedScale);

      const stepRes = stepBallWallBounce(b, ARENA, dt, speedScale);

      // Trail particles for invisible / fast / poison / secret
      if (b.alive && (b.boostTimer > 0 || b.spec.invisible || b.spec.speedMult >= 2 || b.spec.isPoison || b.spec.splitsOnDeflect > 0)) {
        if (Math.random() < (b.spec.invisible ? 0.65 : 0.3)) {
          combat.particles.push({
            x: b.x + (Math.random() - 0.5) * 3,
            y: b.y + (Math.random() - 0.5) * 3,
            vx: 0, vy: 0, life: 0.22, maxLife: 0.22,
            color: b.spec.accent, size: b.spec.invisible ? 2 : 1.5,
          });
        }
      }

      // Red Bomb explosion
      if (stepRes.exploded) {
        SFX.bomb();
        combat.shake = 6;
        spawnParticles(combat.particles, b.x, b.y, '#ff6b6b', 22, 110);
        const rad = b.spec.bombRadius || 36;
        // Hurt enemies in blast radius
        for (const e of combat.enemies) {
          if (Math.hypot(e.x - b.x, e.y - b.y) <= rad + e.r) {
            e.hp -= b.spec.enemyDamage;
            e.hitFlash = 0.14;
            addFloatingText(combat.floatingTexts, e.x, e.y - 12, `-${b.spec.enemyDamage}`, '#ff8a93');
          }
        }
        // Check player in blast radius
        if (p.invulnTimer <= 0 && Math.hypot(p.x - b.x, p.y - b.y) <= rad + p.r) {
          const hit = applyPlayerHit(p);
          if (hit.outcome === 'dead') {
            triggerWaveLoss('hit');
            return;
          } else {
            p.invulnTimer = 1.0;
            addFloatingText(combat.floatingTexts, p.x, p.y - 16, hit.outcome === 'dodged' ? 'УКЛОНЕНИЕ!' : 'ДОП. ЖИЗНЬ!', '#fef08a');
          }
        }
        combat.balls.splice(i, 1);
        continue;
      }

      if (!b.alive) {
        if (b.spec.clusterCount && b.spec.clusterCount > 0) {
          for (let k = 0; k < b.spec.clusterCount; k++) {
            const ca = (k / b.spec.clusterCount) * Math.PI * 2 + 0.4;
            const frag = createBall('normal', b.x, b.y, Math.cos(ca) * 95, Math.sin(ca) * 95, b.isDeflected);
            frag.bouncesLeft = 3;
            combat.balls.push(frag);
          }
          SFX.bomb();
        }
        spawnBallShatter(combat.particles, b.x, b.y, b.spec, true);
        combat.balls.splice(i, 1);
        continue;
      }

      // Check Skibidi summons hit by enemy balls
      if (!b.isDeflected) {
        for (let sIdx = combat.summons.length - 1; sIdx >= 0; sIdx--) {
          const s = combat.summons[sIdx];
          if (Math.hypot(b.x - s.x, b.y - s.y) < b.radius + s.r) {
            s.hp = 0;
            b.alive = false;
            spawnParticles(combat.particles, s.x, s.y, '#f8fafc', 8, 55);
            break;
          }
        }
        if (!b.alive) {
          combat.balls.splice(i, 1);
          continue;
        }
      }

      // 1b. Co-op Guest Shield Deflection (with ping lag-comp up to +15% & Pass mechanic)
      if (combat.isCoop && combat.guest) {
        const g = combat.guest;
        const pingComp = 1 + Math.min(0.15, (Math.max(0, MP.pingMs || 0) / 150) * 0.15);
        const gArc = Math.min(Math.PI, (g.arcRad + combat.buffs.shieldArcBonusRad) * pingComp);
        const gPad = (MP.pingMs || 0) > 45 ? 1.8 : 0;
        if (b.deflectCooldown <= 0 && isPointInShieldArc(g.x, g.y, g.aimAngle, gArc, g.shieldRadius, b.x, b.y, b.radius + gPad)) {
          const isPartnerPass = Boolean(b.isDeflected && b.lastDeflector === 'host');
          const savedBounces = b.bouncesLeft;
          const dRes = deflectBall(b, g.x, g.y, g.x + Math.cos(g.aimAngle) * 100, g.y + Math.sin(g.aimAngle) * 100, combat.guestShieldState);
          if (isPartnerPass) {
            // Pass does NOT spend bounce counter and does NOT detonate red bombs!
            b.bouncesLeft = savedBounces;
            b.alive = true;
            b.exploded = false;
            dRes.brokenOnShield = false;
            dRes.exploded = false;
            if (!b.passBoosted) {
              b.passBoosted = true;
              spawnParticles(combat.particles, b.x, b.y, '#facc15', 12, 90);
              addFloatingText(combat.floatingTexts, b.x, b.y - 12, 'ПАС! ×1.35', '#fef08a');
              MP.send({ t: 'event', kind: 'float', x: b.x, y: b.y - 12, text: 'ПАС! ×1.35', color: '#fef08a' });
            }
          }
          b.lastDeflector = 'guest';
          const outDist = g.shieldRadius + b.radius + 5;
          b.x = g.x + Math.cos(g.aimAngle) * outDist;
          b.y = g.y + Math.sin(g.aimAngle) * outDist;
          for (const child of dRes.spawnedBalls) { child.lastDeflector = 'guest'; combat.balls.push(child); }
          SFX.deflect();
          MP.send({ t: 'event', kind: 'sfx', name: 'deflect' });
          if (!dRes.redeflected) MP.send({ t: 'event', kind: 'ball_discover', ballId: b.typeId });
          if (dRes.shieldBroken && !handleCoopTeamHit(g, combat.guestShieldState, 'shield')) {
            triggerWaveLoss('shield');
            return;
          }
          if (dRes.brokenOnShield || dRes.exploded) {
            spawnBallShatter(combat.particles, b.x, b.y, b.spec, true);
            combat.balls.splice(i, 1);
          }
          continue;
        }
        if (!b.isDeflected && g.invulnTimer <= 0 && Math.hypot(b.x - g.x, b.y - g.y) < g.r + b.radius - 1) {
          b.alive = false;
          combat.balls.splice(i, 1);
          if (!handleCoopTeamHit(g, combat.guestShieldState, 'hit')) {
            triggerWaveLoss('hit');
            return;
          }
          continue;
        }
      }

      // 1. Shield Arc Deflection Check (allows re-deflecting own balls without extra shield drain)
      if (b.deflectCooldown <= 0 && isPointInShieldArc(p.x, p.y, p.aimAngle, activeArcRad, p.shieldRadius, b.x, b.y, b.radius)) {
        const beforeDur = combat.shieldState.durability;
        const isPartnerPass = Boolean(combat.isCoop && b.isDeflected && b.lastDeflector === 'guest');
        const savedBounces = b.bouncesLeft;
        const aimTargetX = p.x + Math.cos(p.aimAngle) * 100;
        const aimTargetY = p.y + Math.sin(p.aimAngle) * 100;
        const dRes = deflectBall(b, p.x, p.y, aimTargetX, aimTargetY, combat.shieldState);
        if (isPartnerPass) {
          b.bouncesLeft = savedBounces;
          b.alive = true;
          b.exploded = false;
          dRes.brokenOnShield = false;
          dRes.exploded = false;
          if (!b.passBoosted) {
            b.passBoosted = true;
            spawnParticles(combat.particles, b.x, b.y, '#facc15', 12, 90);
            addFloatingText(combat.floatingTexts, b.x, b.y - 12, 'ПАС! ×1.35', '#fef08a');
            MP.send({ t: 'event', kind: 'float', x: b.x, y: b.y - 12, text: 'ПАС! ×1.35', color: '#fef08a' });
          }
        }
        b.lastDeflector = 'host';
        // Push ball cleanly outside the shield arc so it never clips through
        const outDist = p.shieldRadius + b.radius + 5;
        b.x = p.x + Math.cos(p.aimAngle) * outDist;
        b.y = p.y + Math.sin(p.aimAngle) * outDist;
        if (!dRes.redeflected) {
          save.stats.deflects = (save.stats.deflects || 0) + 1;
          if (b.typeId && markBallDiscovered(save, b.typeId)) {
            persistSave(save);
            showToast(`Изучен шар: ${b.spec.name}!`);
          }
        }
        if (!dRes.redeflected && (combat.shieldState.durability < beforeDur || b.spec.isPoison)) {
          combat.shieldState.tookDamage = true;
          SFX.heavyDeflect();
          combat.shake = 3.5;
        } else {
          SFX.deflect();
        }
        combat.hitstop = 0.025;
        spawnParticles(combat.particles, b.x, b.y, '#ffc966', 8, 80);
        for (const child of dRes.spawnedBalls) {
          combat.balls.push(child);
        }
        if (dRes.spawnedBalls.length > 0) {
          addFloatingText(combat.floatingTexts, b.x, b.y - 10, 'SECRET x3!', '#f472b6');
        }
        if (!dRes.redeflected && b.spec.isFrost) {
          p.frostTimer = 2.0;
          addFloatingText(combat.floatingTexts, p.x, p.y - 16, 'ЗАМОРОЗКА!', '#7dd3fc');
        }
        if (dRes.shieldBroken) {
          triggerWaveLoss('shield');
          return;
        }
        if (dRes.exploded) {
          SFX.bomb();
          combat.shake = 6;
          spawnParticles(combat.particles, b.x, b.y, '#ff6b6b', 22, 110);
          const rad = b.spec.bombRadius || 36;
          for (const e of combat.enemies) {
            if (Math.hypot(e.x - b.x, e.y - b.y) <= rad + e.r) {
              e.hp -= b.spec.enemyDamage;
              e.hitFlash = 0.14;
              addFloatingText(combat.floatingTexts, e.x, e.y - 12, `-${b.spec.enemyDamage}`, '#ff8a93');
            }
          }
          if (p.invulnTimer <= 0 && Math.hypot(p.x - b.x, p.y - b.y) <= rad + p.r) {
            const hit = applyPlayerHit(p);
            if (hit.outcome === 'dead') {
              triggerWaveLoss('hit');
              return;
            } else {
              p.invulnTimer = 1.0;
              addFloatingText(combat.floatingTexts, p.x, p.y - 16, hit.outcome === 'dodged' ? 'УКЛОНЕНИЕ!' : 'ДОП. ЖИЗНЬ!', '#fef08a');
            }
          }
          combat.balls.splice(i, 1);
          continue;
        }
        if (dRes.brokenOnShield) {
          spawnBallShatter(combat.particles, b.x, b.y, b.spec, true);
          combat.balls.splice(i, 1);
          continue;
        }
        continue;
      }

      // 2. Player Body Hit Check (only non-deflected or bounced balls after cooldown)
      if (!b.isDeflected && p.invulnTimer <= 0 && Math.hypot(b.x - p.x, b.y - p.y) < p.r + b.radius - 1) {
        const hit = applyPlayerHit(p);
        b.alive = false;
        if (hit.outcome === 'dodged') {
          p.invulnTimer = 0.5;
          addFloatingText(combat.floatingTexts, p.x, p.y - 16, 'УКЛОНЕНИЕ!', '#c4b5fd');
        } else if (hit.outcome === 'extra_life') {
          p.invulnTimer = 1.2;
          combat.shake = 5;
          addFloatingText(combat.floatingTexts, p.x, p.y - 16, 'ДОП. ЖИЗНЬ!', '#fef08a');
        } else {
          triggerWaveLoss('hit');
          return;
        }
        combat.balls.splice(i, 1);
        continue;
      }

      // 3. Deflected Ball hitting Enemies/Bosses (only player-deflected balls hurt enemies!)
      if (b.isDeflected) {
        for (const e of combat.enemies) {
          if (Math.hypot(b.x - e.x, b.y - e.y) < e.r + b.radius) {
            if (b.spec.isPiercing) {
              if (!b.hitSet) b.hitSet = new Set();
              if (b.hitSet.has(e)) continue;
              b.hitSet.add(e);
            }
            const isCrit = combat.shieldSpec.critChance > 0 && Math.random() < combat.shieldSpec.critChance;
            const baseDmg = typeof b.damageOverride === 'number' ? b.damageOverride : b.spec.enemyDamage;
            let dmg = Number((baseDmg * combat.buffs.damageMult * (isCrit ? 2 : 1) * (b.passBoosted ? 1.35 : 1)).toFixed(2));
            if (e.hasFrontArmor) {
              e.armorHits = (e.armorHits || 0) + 1;
              if (e.armorHits % 2 === 0) {
                dmg = Number((dmg * 0.5).toFixed(2));
                addFloatingText(combat.floatingTexts, e.x, e.y - 22, 'БРОНЯ!', '#e2e8f0');
              }
            }
            if (b.spec.isPoison) {
              e.poisonTicks = (e.poisonTicks || 0) + dmg;
              addFloatingText(combat.floatingTexts, e.x, e.y - 14, isCrit ? 'КРИТ ЯД!' : (combat.buffs.damageMult > 1 ? 'ЯД x2!' : 'ЯД!'), '#4ade80');
            } else {
              e.hp -= dmg;
              addFloatingText(combat.floatingTexts, e.x, e.y - 14, isCrit ? `КРИТ -${dmg}!` : `-${dmg}`, isCrit ? '#ff8a93' : (combat.buffs.damageMult > 1 ? '#fef08a' : '#ffc966'));
            }
            if (b.spec.isGravity) {
              for (const other of combat.enemies) {
                if (other === e) continue;
                const gdx = e.x - other.x;
                const gdy = e.y - other.y;
                const gd = Math.hypot(gdx, gdy) || 1;
                if (gd < 90) {
                  other.x += (gdx / gd) * 16;
                  other.y += (gdy / gd) * 16;
                }
              }
              spawnParticles(combat.particles, e.x, e.y, '#818cf8', 14, 65);
            }
            if (b.spec.healsShieldOnHit && combat.shieldState.durability < combat.shieldState.maxDurability) {
              combat.shieldState.durability = Math.min(combat.shieldState.maxDurability, combat.shieldState.durability + b.spec.healsShieldOnHit);
              addFloatingText(combat.floatingTexts, p.x, p.y - 16, '+1 ЩИТ', '#fda4af');
            }
            e.hitFlash = 0.12;
            SFX.enemyHit();
            if (!b.spec.isPiercing) {
              spawnBallShatter(combat.particles, b.x, b.y, b.spec, true);
              b.alive = false;
              break;
            } else {
              spawnParticles(combat.particles, b.x, b.y, b.spec.accent, 8, 70);
            }
          }
        }
        if (!b.alive) {
          combat.balls.splice(i, 1);
        }
      }
    }

    // Update particles & floating text
    for (let i = combat.particles.length - 1; i >= 0; i--) {
      const pt = combat.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.drag) { pt.vx *= Math.pow(0.18, dt); pt.vy *= Math.pow(0.18, dt); }
      pt.life -= dt;
      if (pt.life <= 0) combat.particles.splice(i, 1);
    }
    for (let i = combat.floatingTexts.length - 1; i >= 0; i--) {
      const ft = combat.floatingTexts[i];
      ft.y -= 18 * dt;
      ft.life -= dt;
      if (ft.life <= 0) combat.floatingTexts.splice(i, 1);
    }
  }

  // --- Minigames Runtime (Hot Potato & Tennis) ---
  function renderMinigameMenu() {
    const el = document.getElementById('mg-wallet');
    if (el) el.textContent = `Общий кошелёк: ${save.coins} монет`;
  }

  function startMinigame(gameId, difficulty, opponentType) {
    SFX.unlock();
    SFX.click();
    minigame = gameId === 'hot_potato'
      ? createHotPotatoState(difficulty, opponentType)
      : createTennisState(difficulty, opponentType);
    minigame.particles = [];
    minigame.hitCooldown = 0;
    setScreen('minigame');
    lockMouseInGame();
  }

  function finishMinigame(winner) {
    minigame.winner = winner;
    if (minigame.opponentType === 'net' && MP.role === 'host') {
      const won = winner === 'player';
      const ranked = MP.isRankedMatch();
      const rRes = applyPvpRatingResult(minigame.gameId, MP.getOpponentRating(), won ? 'win' : 'loss', ranked);
      if (won) SFX.win(); else SFX.death();
      MP.send({ t: 'event', kind: 'mg_end', winner, gameId: minigame.gameId });
      const rTxt = rRes.ranked
        ? `Рейтинг: ${rRes.delta >= 0 ? '+' : ''}${rRes.delta} ELO (теперь ${rRes.newRating}, ${rRes.rank.name}).`
        : 'Локальный тест — без изменения рейтинга.';
      showResultOverlay(
        won ? 'ПОБЕДА!' : 'ПОРАЖЕНИЕ!',
        `${won ? `Ты победил ${MP.getGuestName()}!` : `${MP.getGuestName()} оказался сильнее.`} ${rTxt}`,
        won ? '#ffc966' : '#ff8a93',
        buildPostMatchButtons('Реванш', () => { MP.send({ t: 'return_lobby' }); setScreen('mp_lobby'); })
      );
      return;
    }
    const isBot = minigame.opponentType === 'bot';
    let reward = 0;
    if (winner === 'player' && isBot) {
      reward = getMinigameCoinReward(minigame.gameId, minigame.difficulty);
      save.coins += reward;
      if (minigame.difficulty === 'hard') {
        save.stats.hardMinigameWins = (save.stats.hardMinigameWins || 0) + 1;
      }
      persistSave(save);
      SFX.win();
    } else if (winner === 'player') {
      SFX.win();
    } else {
      SFX.death();
    }

    const title = winner === 'player'
      ? (isBot ? 'ПОБЕДА!' : 'ПОБЕДИЛ ИГРОК 1!')
      : (isBot ? 'ПОРАЖЕНИЕ!' : 'ПОБЕДИЛ ИГРОК 2!');
    const desc = reward > 0
      ? `Вы выиграли +${reward} монет в общий кошелёк!`
      : (isBot ? 'Бот оказался быстрее. Попробуй ещё раз!' : 'Отличная дуэль на одном ПК!');

    showResultOverlay(title, desc, winner === 'player' ? '#ffc966' : '#ff8a93', [
      { label: 'Сыграть снова', primary: true, onClick: () => startMinigame(minigame.gameId, minigame.difficulty, minigame.opponentType) },
      { label: 'К мини-играм', primary: false, onClick: () => setScreen('minigame_menu') },
      { label: 'В меню прокачки', primary: false, onClick: () => setScreen('upgrade') },
    ]);
  }

  function updateMinigame(dt) {
    if (!minigame || minigame.winner) return;
    if (minigame.gameId === 'hot_potato') {
      const pr = Math.max(0, Math.min(1, minigame.progress || 0));
      minigame.blinkPhase = (minigame.blinkPhase || 0) + dt * (5 + Math.pow(pr, 2.3) * 44);
    }
    if (minigame.opponentType === 'net' && MP.role === 'guest') {
      minigame.opponent.angle = Math.atan2(mouse.aimDy, mouse.aimDx);
      minigame.ball.x += minigame.ball.vx * dt;
      minigame.ball.y += minigame.ball.vy * dt;
      return;
    }
    if (minigame.hitCooldown > 0) minigame.hitCooldown -= dt;

    const a = minigame.arena;
    const midX = minigame.midX;
    const p1 = minigame.player;
    const p2 = minigame.opponent;
    const b = minigame.ball;

    // Player 1 movement (WASD)
    let m1x = 0, m1y = 0;
    if (keys['KeyW']) m1y -= 1;
    if (keys['KeyS']) m1y += 1;
    if (keys['KeyA']) m1x -= 1;
    if (keys['KeyD']) m1x += 1;
    if (m1x || m1y) {
      const l = Math.hypot(m1x, m1y);
      p1.x += (m1x / l) * 105 * dt;
      p1.y += (m1y / l) * 105 * dt;
      p1.isMoving = true;
      p1.walkPhase = (p1.walkPhase || 0) + dt * 14;
    } else {
      p1.isMoving = false;
    }
    p1.x = Math.max(a.left + 12, Math.min(midX - 12, p1.x));
    p1.y = Math.max(a.top + 12, Math.min(a.bottom - 12, p1.y));
    p1.angle = Math.atan2(mouse.aimDy, mouse.aimDx);

    // Opponent (Online Guest, Local 2P Arrows, or Bot)
    if (minigame.opponentType === 'net') {
      const gmx = MP.remoteInput.mx, gmy = MP.remoteInput.my;
      if (gmx || gmy) {
        const l = Math.hypot(gmx, gmy);
        p2.x += (gmx / l) * 105 * dt;
        p2.y += (gmy / l) * 105 * dt;
        p2.isMoving = true;
        p2.walkPhase = (p2.walkPhase || 0) + dt * 14;
      } else {
        p2.isMoving = false;
      }
      p2.angle = MP.remoteInput.aimAngle;
    } else if (minigame.opponentType === 'local2p') {
      let m2x = 0, m2y = 0;
      if (keys['ArrowUp']) m2y -= 1;
      if (keys['ArrowDown']) m2y += 1;
      if (keys['ArrowLeft']) m2x -= 1;
      if (keys['ArrowRight']) m2x += 1;
      if (m2x || m2y) {
        const l = Math.hypot(m2x, m2y);
        p2.x += (m2x / l) * 105 * dt;
        p2.y += (m2y / l) * 105 * dt;
        p2.isMoving = true;
        p2.walkPhase = (p2.walkPhase || 0) + dt * 14;
      } else {
        p2.isMoving = false;
      }
      p2.angle = Math.atan2(b.y - p2.y, b.x - p2.x);
    } else {
      const bp = minigame.botProfile;
      const targetY = b.y;
      const targetX = b.x > midX ? Math.max(midX + 16, b.x - 10) : a.right - 32;
      const dx = targetX - p2.x;
      const dy = targetY - p2.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 3) {
        p2.x += (dx / dist) * bp.speed * dt;
        p2.y += (dy / dist) * bp.speed * dt;
        p2.isMoving = true;
        p2.walkPhase = (p2.walkPhase || 0) + dt * 12;
      } else {
        p2.isMoving = false;
      }
      p2.angle = Math.atan2(b.y - p2.y, b.x - p2.x);
    }
    p2.x = Math.max(midX + 12, Math.min(a.right - 12, p2.x));
    p2.y = Math.max(a.top + 12, Math.min(a.bottom - 12, p2.y));

    if (minigame.gameId === 'hot_potato') {
      stepHotPotato(minigame, dt);
      minigame.progress = Math.max(0, Math.min(1, minigame.elapsed / Math.max(0.1, minigame.fuseSec)));
      if (minigame.exploded) {
        SFX.bomb();
        spawnParticles(minigame.particles, b.x, b.y, '#ff6b6b', 28, 120);
        finishMinigame(minigame.winner);
        return;
      }
      // Shield deflects in Hot Potato
      if (minigame.hitCooldown <= 0) {
        if (Math.hypot(b.x - p1.x, b.y - p1.y) < 20) {
          const spd = Math.min(185, Math.hypot(b.vx, b.vy) * 1.05 + 6);
          const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x) + (Math.random() - 0.5) * 0.25;
          b.vx = Math.cos(ang) * spd;
          b.vy = Math.sin(ang) * spd;
          minigame.lastOwner = 'player';
          minigame.hitCooldown = 0.22;
          SFX.deflect();
        } else if (Math.hypot(b.x - p2.x, b.y - p2.y) < 20) {
          const spd = Math.min(185, Math.hypot(b.vx, b.vy) * 1.05 + 6);
          const err = minigame.opponentType === 'bot' ? (Math.random() - 0.5) * minigame.botProfile.aimError : 0;
          const ang = Math.atan2(p1.y - p2.y, p1.x - p2.x) + err;
          b.vx = Math.cos(ang) * spd;
          b.vy = Math.sin(ang) * spd;
          minigame.lastOwner = 'opponent';
          minigame.hitCooldown = 0.22;
          SFX.deflect();
        }
      }
    } else {
      // Tennis physics: missing the ball past your side wall OR body hit awards 1 point (first to 3 wins!)
      const scoreTennisPoint = (scorer) => {
        if (scorer === 'player') minigame.playerScore = (minigame.playerScore || 0) + 1;
        else minigame.opponentScore = (minigame.opponentScore || 0) + 1;
        minigame.lastScorer = scorer;
        spawnParticles(minigame.particles, b.x, b.y, scorer === 'player' ? '#38bdf8' : '#ff8a93', 18, 95);
        SFX.coin();
        if (minigame.opponentType === 'net' && MP.role === 'host') MP.send({ t: 'event', kind: 'sfx', name: 'coin' });
        const target = minigame.maxScore || 3;
        if (minigame.playerScore >= target) { finishMinigame('player'); return true; }
        if (minigame.opponentScore >= target) { finishMinigame('opponent'); return true; }
        // Reset ball to center for next serve
        b.x = midX;
        b.y = (a.top + a.bottom) / 2;
        const dir = scorer === 'player' ? 1 : -1;
        b.vx = dir * 108;
        b.vy = (Math.random() - 0.5) * 62;
        minigame.servePause = 0.85;
        minigame.hitCooldown = 0.25;
        return false;
      };

      if (minigame.servePause > 0) {
        minigame.servePause = Math.max(0, minigame.servePause - dt);
      } else {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.y - b.r < a.top) { b.y = a.top + b.r; b.vy = Math.abs(b.vy); }
        if (b.y + b.r > a.bottom) { b.y = a.bottom - b.r; b.vy = -Math.abs(b.vy); }

        // Ball missed past left wall -> point for opponent; past right wall -> point for player!
        if (b.x - b.r <= a.left) {
          b.x = a.left + b.r;
          if (scoreTennisPoint('opponent')) return;
        } else if (b.x + b.r >= a.right) {
          b.x = a.right - b.r;
          if (scoreTennisPoint('player')) return;
        } else if (minigame.hitCooldown <= 0) {
          if (isPointInShieldArc(p1.x, p1.y, p1.angle, Math.PI * 0.62, 14, b.x, b.y, b.r)) {
            stepTennisHit(minigame, 'player', p1.angle);
            minigame.hitCooldown = 0.16;
            SFX.deflect();
            spawnParticles(minigame.particles, b.x, b.y, '#ffffff', 6, 65);
          } else if (isPointInShieldArc(p2.x, p2.y, p2.angle, Math.PI * 0.58, 14, b.x, b.y, b.r)) {
            const err = minigame.opponentType === 'bot' ? (Math.random() - 0.5) * minigame.botProfile.aimError : 0;
            stepTennisHit(minigame, 'opponent', Math.atan2(p1.y - p2.y, p1.x - p2.x) + err);
            minigame.hitCooldown = 0.16;
            SFX.deflect();
            spawnParticles(minigame.particles, b.x, b.y, '#ffffff', 6, 65);
          } else if (Math.hypot(b.x - p1.x, b.y - p1.y) < p1.r + b.r - 1) {
            if (scoreTennisPoint('opponent')) return;
          } else if (Math.hypot(b.x - p2.x, b.y - p2.y) < p2.r + b.r - 1) {
            if (scoreTennisPoint('player')) return;
          }
        }
      }
    }

    for (let i = minigame.particles.length - 1; i >= 0; i--) {
      const pt = minigame.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) minigame.particles.splice(i, 1);
    }
  }

  // --- Pixel-Art Soul Knight Biome Exteriors (Offscreen Cached) & Arena Rendering ---
  const biomeExteriorCache = {};

  function buildBiomeExteriorCanvas(area, b) {
    const off = document.createElement('canvas');
    off.width = CANVAS_W;
    off.height = CANVAS_H;
    const g = off.getContext('2d');
    g.imageSmoothingEnabled = false;

    const w = area.right - area.left;
    const h = area.bottom - area.top;
    const cx = Math.round(area.left + w / 2);
    const cy = Math.round(area.top + h / 2);
    const rect = (x, y, rw, rh, col) => {
      g.fillStyle = col;
      g.fillRect(Math.round(x), Math.round(y), Math.round(rw), Math.round(rh));
    };

    // 1. Deep Soul-Knight style atmospheric dungeon void backdrop with radial depth
    rect(0, 0, CANVAS_W, CANVAS_H, b.bg);
    const amb = g.createRadialGradient(cx, cy, 88, cx, cy, 265);
    amb.addColorStop(0, 'rgba(255, 255, 255, 0.05)');
    amb.addColorStop(0.55, 'rgba(0, 0, 0, 0.12)');
    amb.addColorStop(1, 'rgba(0, 0, 0, 0.52)');
    g.fillStyle = amb;
    g.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle recessed outer-dungeon stone masonry grid (dimmed so arena pops clearly)
    for (let y = 0; y < CANVAS_H; y += 16) {
      for (let x = 0; x < CANVAS_W; x += 16) {
        if (x + 16 > area.left - 8 && x < area.right + 8 && y + 16 > area.top - 8 && y < area.bottom + 8) continue;
        const hash = ((x * 37 + y * 91) ^ (x >> 2)) & 15;
        if (hash < 4) {
          rect(x + 1, y + 1, 14, 14, 'rgba(255,255,255,0.018)');
        } else if (hash === 7) {
          rect(x + 2, y + 2, 12, 1, 'rgba(0,0,0,0.22)');
        }
      }
    }

    // Helper: draw stone pillar with 3D cap & base shadow
    const drawPillar = (px, py, ph, bodyCol, topCol, trimCol) => {
      rect(px - 2, py + ph - 2, 18, 6, 'rgba(0,0,0,0.48)');
      rect(px, py, 14, ph, bodyCol || b.wall);
      rect(px + 2, py + 2, 4, ph - 4, 'rgba(255,255,255,0.08)');
      rect(px + 10, py + 2, 4, ph - 4, 'rgba(0,0,0,0.24)');
      rect(px - 2, py - 4, 18, 6, topCol || b.wallTrim);
      rect(px - 1, py - 3, 16, 2, 'rgba(255,255,255,0.22)');
      rect(px - 2, py + ph - 4, 18, 4, trimCol || b.wall);
    };

    // Helper: draw cracked stone ledge / floating islet in the outer space
    const drawLedge = (lx, ly, lw, lh, topCol, sideCol) => {
      rect(lx + 2, ly + lh + 3, lw - 2, 5, 'rgba(0,0,0,0.45)');
      rect(lx, ly + lh - 4, lw, 6, sideCol || '#090c12');
      rect(lx, ly, lw, lh - 3, topCol || b.floor2);
      rect(lx + 1, ly + 1, lw - 2, 2, 'rgba(255,255,255,0.07)');
      rect(lx + 4, ly + 5, Math.max(4, Math.floor(lw * 0.3)), 1, 'rgba(0,0,0,0.28)');
    };

    // 2. Biome-Specific Outer Scenery & Hidden Easter Eggs (Left: 0..115, Right: 365..480)
    const id = b.id || 'citadel_gates';
    if (id === 'citadel_gates') {
      // Stone courtyard ruins, moss ledges, broken battlements, wall shields
      drawLedge(12, 46, 86, 48, '#232936', '#10141c');
      drawLedge(18, 166, 78, 56, '#202633', '#0e121a');
      drawLedge(382, 52, 82, 52, '#232936', '#10141c');
      drawLedge(386, 162, 78, 58, '#202633', '#0e121a');
      drawPillar(24, 52, 34);
      drawPillar(434, 58, 34);
      // Moss patches
      rect(14, 46, 18, 5, '#166534'); rect(16, 48, 10, 3, '#22c55e');
      rect(442, 162, 16, 6, '#166534'); rect(446, 164, 8, 3, '#22c55e');
      // Easter Egg 1 (Left-bottom): Pixel Sword-in-the-Stone monument!
      rect(46, 198, 22, 10, '#475569'); rect(49, 195, 16, 4, '#64748b');
      rect(56, 179, 2, 17, '#cbd5e1'); rect(57, 179, 1, 17, '#ffffff');
      rect(52, 183, 10, 2, '#f5a623'); rect(56, 176, 2, 4, '#7c2d12');
      // Easter Egg 2 (Right-top): Sleeping pixel black cat curled on mossy stone ledge!
      rect(398, 80, 14, 8, '#0f172a'); rect(395, 76, 8, 7, '#0f172a');
      rect(395, 74, 2, 2, '#1e293b'); rect(401, 74, 2, 2, '#1e293b'); // cat ears
      rect(411, 84, 5, 2, '#0f172a'); rect(415, 82, 2, 3, '#1e293b'); // curled tail
    } else if (id === 'plague_crypt') {
      // Catacomb stone alcoves, bubbling emerald pools, skull piles & iron grate
      drawLedge(14, 54, 82, 56, '#14261f', '#07120e');
      drawLedge(384, 54, 82, 56, '#14261f', '#07120e');
      // Toxic green pools
      rect(22, 164, 72, 44, '#064e3b'); rect(26, 168, 64, 36, '#047857'); rect(30, 172, 56, 28, '#10b981');
      rect(386, 168, 70, 42, '#064e3b'); rect(390, 172, 62, 34, '#047857'); rect(394, 176, 54, 26, '#10b981');
      // Iron crypt grate (left top) — Easter Egg: glowing eyes inside (animated live)
      rect(34, 66, 34, 28, '#050a08');
      for (let gx = 38; gx <= 64; gx += 6) rect(gx, 66, 2, 28, '#334155');
      rect(34, 66, 34, 2, '#475569'); rect(34, 92, 34, 2, '#475569');
      // Easter Egg (Right top): Glowing Alchemist Bottle + tiny skull
      rect(412, 76, 10, 12, '#15803d'); rect(414, 78, 6, 8, '#4ade80');
      rect(415, 72, 4, 4, '#94a3b8'); rect(414, 71, 6, 2, '#78350f');
      rect(430, 82, 7, 6, '#e2e8f0'); rect(431, 84, 2, 2, '#0f172a'); rect(434, 84, 2, 2, '#0f172a');
    } else if (id === 'twilight_garden') {
      // Stone garden islands, twilight trees, glowing mushroom circle & stone well
      drawLedge(14, 52, 84, 60, '#221a3a', '#0e0a1a');
      drawLedge(16, 160, 80, 58, '#221a3a', '#0e0a1a');
      drawLedge(382, 50, 84, 62, '#221a3a', '#0e0a1a');
      drawLedge(384, 160, 80, 58, '#221a3a', '#0e0a1a');
      // Twilight trees (gnarled trunks + violet canopy)
      rect(38, 66, 6, 24, '#3b2447'); rect(26, 52, 30, 18, '#4c1d95'); rect(30, 48, 22, 10, '#6d28d9');
      rect(424, 174, 6, 24, '#3b2447'); rect(412, 160, 30, 18, '#4c1d95'); rect(416, 156, 22, 10, '#7c3aed');
      // Easter Egg 1 (Left bottom): Glowing pixel mushroom ring
      const mush = [[34, 182], [52, 174], [68, 184], [46, 198], [62, 196]];
      for (const [mx, my] of mush) {
        rect(mx + 1, my + 3, 2, 4, '#e2e8f0');
        rect(mx - 1, my, 6, 3, '#c084fc');
        rect(mx + 1, my, 2, 1, '#fef08a');
      }
      // Easter Egg 2 (Right top): Ancient Wishing Well (fairy hovers live above it)
      rect(406, 78, 26, 16, '#475569'); rect(408, 80, 22, 10, '#1e1b4b');
      rect(406, 76, 26, 3, '#94a3b8'); rect(408, 62, 2, 15, '#78350f'); rect(428, 62, 2, 15, '#78350f');
      rect(404, 58, 30, 5, '#581c87');
    } else if (id === 'frost_library') {
      // Mahogany bookshelves, frozen carpets, crystal desks
      drawLedge(12, 46, 88, 64, '#162d42', '#091521');
      drawLedge(14, 158, 84, 62, '#162d42', '#091521');
      drawLedge(380, 46, 88, 64, '#162d42', '#091521');
      drawLedge(382, 158, 84, 62, '#162d42', '#091521');
      // Bookshelves with colorful pixel book spines
      const drawShelf = (sx, sy) => {
        rect(sx, sy, 48, 28, '#451a03'); rect(sx + 2, sy + 2, 44, 24, '#291003');
        const cols = ['#e84855', '#38bdf8', '#f5a623', '#4ade80', '#c084fc', '#f8fafc'];
        for (let row = 0; row < 2; row++) {
          rect(sx + 2, sy + 12 + row * 12, 44, 2, '#78350f');
          for (let bx = 0; bx < 10; bx++) {
            rect(sx + 4 + bx * 4, sy + 4 + row * 12, 3, 8, cols[(bx + row * 3) % cols.length]);
          }
        }
      };
      drawShelf(26, 56);
      drawShelf(396, 56);
      // Easter Egg 1 (Right bottom): Tiny pixel snowman holding a mini steel shield!
      rect(418, 192, 14, 12, '#e0f2fe'); rect(420, 182, 10, 10, '#f0f9ff');
      rect(422, 185, 2, 2, '#0f172a'); rect(426, 185, 2, 2, '#0f172a');
      rect(424, 187, 4, 2, '#f97316'); // carrot nose
      rect(412, 189, 6, 10, '#94a3b8'); rect(413, 190, 4, 8, '#38bdf8'); // mini shield!
      // Easter Egg 2 (Left bottom): Lectern pedestal (levitating golden book animated live)
      rect(48, 192, 16, 14, '#3b82a6'); rect(44, 190, 24, 4, '#bae6fd');
    } else if (id === 'crimson_forge') {
      // Molten lava channels flanking both sides of the arena + iron catwalks
      rect(10, 26, 94, 218, '#450a0a'); rect(16, 32, 82, 206, '#9a3412'); rect(22, 38, 70, 194, '#ea580c');
      rect(376, 26, 94, 218, '#450a0a'); rect(382, 32, 82, 206, '#9a3412'); rect(388, 38, 70, 194, '#ea580c');
      // Stone islands over the magma
      drawLedge(24, 56, 66, 52, '#2b1917', '#140a09');
      drawLedge(28, 166, 58, 48, '#2b1917', '#140a09');
      drawLedge(390, 56, 66, 52, '#2b1917', '#140a09');
      drawLedge(394, 166, 58, 48, '#2b1917', '#140a09');
      // Hanging chains connecting arena walls to outer islands
      for (let cx2 = 90; cx2 < 120; cx2 += 6) { rect(cx2, 78, 4, 2, '#64748b'); rect(cx2 + 2, 80, 4, 2, '#475569'); }
      for (let cx2 = 360; cx2 < 390; cx2 += 6) { rect(cx2, 78, 4, 2, '#64748b'); rect(cx2 + 2, 80, 4, 2, '#475569'); }
      // Easter Egg 1 (Left top): Mini Anvil & Golden Forge Hammer
      rect(44, 80, 24, 6, '#64748b'); rect(48, 86, 16, 5, '#475569'); rect(42, 91, 28, 4, '#334155');
      rect(55, 70, 2, 10, '#78350f'); rect(51, 68, 10, 4, '#f5a623');
      // Easter Egg 2 (Right bottom): Tiny Golden Rubber Ducky chilling on a lava rock!
      rect(418, 186, 10, 7, '#facc15'); rect(423, 181, 6, 6, '#fde047');
      rect(429, 183, 3, 2, '#f97316'); rect(426, 182, 1, 1, '#0f172a');
    } else if (id === 'golden_ruins') {
      // Sunken temple columns, sandstone ruins, gold coin piles
      drawLedge(12, 48, 88, 60, '#332815', '#171108');
      drawLedge(16, 160, 82, 58, '#332815', '#171108');
      drawLedge(380, 48, 88, 60, '#332815', '#171108');
      drawLedge(382, 160, 82, 58, '#332815', '#171108');
      drawPillar(24, 54, 38, '#78350f', '#facc15', '#92400e');
      drawPillar(440, 54, 38, '#78350f', '#facc15', '#92400e');
      // Gold coin mounds
      rect(52, 88, 20, 6, '#d97706'); rect(56, 84, 12, 5, '#facc15'); rect(59, 82, 6, 3, '#fef08a');
      // Easter Egg (Right bottom): Treasure Chest (Mimic peeking with a tiny eye!)
      rect(408, 178, 24, 16, '#92400e'); rect(408, 178, 24, 4, '#facc15'); rect(408, 190, 24, 4, '#facc15');
      rect(410, 184, 20, 4, '#0c0a09'); // ajar mouth
      rect(413, 184, 2, 2, '#ffffff'); rect(421, 184, 2, 2, '#ffffff'); // teeth
      rect(418, 185, 3, 2, '#ef4444'); // mimic eye
    } else if (id === 'cursed_marsh') {
      // Murky teal bog water + wooden piers + lily pads + dead trees
      rect(10, 24, 96, 222, '#071b1e'); rect(16, 30, 84, 210, '#0d2d33');
      rect(374, 24, 96, 222, '#071b1e'); rect(380, 30, 84, 210, '#0d2d33');
      // Wooden boardwalk piers
      for (let py = 54; py <= 98; py += 7) rect(24, py, 54, 5, '#5c3a1e');
      for (let py = 166; py <= 204; py += 7) rect(400, py, 54, 5, '#5c3a1e');
      // Lily pads
      rect(42, 178, 18, 12, '#15803d'); rect(44, 180, 14, 8, '#22c55e');
      rect(412, 76, 22, 14, '#15803d'); rect(415, 78, 16, 10, '#22c55e');
      // Easter Egg (Right top): Tiny green pixel frog wearing a golden crown on the lily pad!
      rect(419, 77, 8, 6, '#4ade80'); rect(420, 75, 2, 2, '#fef08a'); rect(424, 75, 2, 2, '#fef08a');
      rect(421, 72, 4, 3, '#facc15'); rect(421, 71, 1, 2, '#fef08a'); rect(424, 71, 1, 2, '#fef08a'); // tiny crown
    } else if (id === 'obsidian_spire') {
      // Floating obsidian islands over purple abyss + glowing amethyst obelisks
      drawLedge(16, 52, 78, 52, '#211938', '#0c0918');
      drawLedge(24, 164, 68, 48, '#211938', '#0c0918');
      drawLedge(386, 54, 78, 52, '#211938', '#0c0918');
      drawLedge(388, 162, 70, 50, '#211938', '#0c0918');
      // Glowing obelisks
      rect(46, 58, 12, 30, '#3b0764'); rect(49, 62, 6, 22, '#a855f7'); rect(51, 66, 2, 14, '#f0abfc');
      // Easter Egg (Right top): Swirling Mini Portal with a pixel wizard hat beside it
      rect(412, 64, 20, 28, '#581c87'); rect(415, 67, 14, 22, '#a855f7'); rect(418, 70, 8, 16, '#f5d0fe');
      rect(438, 88, 12, 3, '#1e1b4b'); rect(441, 82, 6, 6, '#312e81'); rect(443, 79, 2, 3, '#f5a623');
    } else if (id === 'crystal_caverns') {
      // Giant cyan & sapphire crystal clusters + subterranean blue water
      drawLedge(14, 48, 84, 58, '#132d40', '#07141f');
      drawLedge(16, 160, 80, 56, '#132d40', '#07141f');
      drawLedge(382, 48, 84, 58, '#132d40', '#07141f');
      drawLedge(384, 160, 80, 56, '#132d40', '#07141f');
      const drawCrystal = (x, y, h2, col, hi) => {
        rect(x, y, 8, h2, col); rect(x + 2, y - 4, 4, 4, hi); rect(x + 2, y, 2, h2 - 2, hi);
      };
      drawCrystal(28, 66, 24, '#0284c7', '#7dd3fc');
      drawCrystal(40, 74, 16, '#0ea5e9', '#e0f2fe');
      drawCrystal(430, 64, 26, '#0284c7', '#7dd3fc');
      drawCrystal(442, 74, 16, '#38bdf8', '#ffffff');
      // Easter Egg (Left bottom): Rainbow Prism Gem on a stone plinth
      rect(44, 192, 20, 8, '#334155');
      rect(50, 180, 8, 12, '#f472b6'); rect(52, 182, 4, 8, '#38bdf8'); rect(53, 184, 2, 4, '#fef08a');
    } else if (id === 'void_tower') {
      // Deep cosmos starfield & nebula clouds outside the floating arena!
      for (let i = 0; i < 65; i++) {
        const sx = (i * 73 + 11) % CANVAS_W;
        const sy = (i * 47 + 7) % CANVAS_H;
        if (sx > area.left - 8 && sx < area.right + 8 && sy > area.top - 8 && sy < area.bottom + 8) continue;
        rect(sx, sy, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1, i % 3 === 0 ? '#fef08a' : (i % 2 === 0 ? '#c4b5fd' : '#7dd3fc'));
      }
      // Easter Egg 1 (Left top): Tiny Pixel Ringed Planet (Saturn) floating in space!
      rect(46, 72, 16, 16, '#f59e0b'); rect(48, 70, 12, 20, '#d97706'); rect(48, 74, 10, 4, '#fde68a');
      rect(36, 79, 36, 3, '#7dd3fc'); rect(40, 78, 28, 1, '#e0f2fe');
      // Easter Egg 2 (Right bottom): Drifting Porcelain Skibidi Relic floating in the Void!
      rect(418, 182, 14, 12, '#f8fafc'); rect(420, 174, 10, 8, '#e2e8f0');
      rect(422, 170, 6, 5, '#f5a623'); rect(423, 172, 1, 1, '#0f172a'); rect(426, 172, 1, 1, '#0f172a');
    } else if (id === 'royal_hallway') {
      // Marble colonnade + crimson banners + armored shieldbearer statues!
      drawLedge(14, 34, 86, 202, '#24131c', '#12080d');
      drawLedge(380, 34, 86, 202, '#24131c', '#12080d');
      drawPillar(22, 52, 34, '#6b122b', '#f5a623', '#4c0519');
      drawPillar(22, 174, 34, '#6b122b', '#f5a623', '#4c0519');
      drawPillar(440, 52, 34, '#6b122b', '#f5a623', '#4c0519');
      drawPillar(440, 174, 34, '#6b122b', '#f5a623', '#4c0519');
      // Crimson royal banners
      for (const bx of [58, 404]) {
        rect(bx, 48, 18, 34, '#9f1239'); rect(bx + 2, 50, 14, 28, '#be123c');
        rect(bx + 7, 56, 4, 14, '#f5a623'); rect(bx + 4, 61, 10, 4, '#f5a623');
      }
      // Easter Egg (Right bottom): Golden Crown resting on a crimson velvet pillow
      rect(406, 186, 22, 10, '#9f1239'); rect(408, 188, 18, 6, '#e11d48');
      rect(411, 181, 12, 5, '#f5a623'); rect(411, 178, 2, 3, '#fde047'); rect(416, 177, 2, 4, '#fde047'); rect(421, 178, 2, 3, '#fde047');
    } else {
      // Throne Room — Grand cathedral stained glass rays, ornate pillars & ancient shield relic
      drawLedge(12, 32, 90, 206, '#23101a', '#0f050a');
      drawLedge(378, 32, 90, 206, '#23101a', '#0f050a');
      // Stained glass light shafts on outer walls
      g.fillStyle = 'rgba(245, 166, 35, 0.09)';
      g.fillRect(24, 38, 26, 194);
      g.fillRect(430, 38, 26, 194);
      g.fillStyle = 'rgba(232, 72, 85, 0.1)';
      g.fillRect(60, 38, 22, 194);
      g.fillRect(398, 38, 22, 194);
      drawPillar(22, 54, 36, '#7f1d1d', '#fde047', '#450a0a');
      drawPillar(22, 176, 36, '#7f1d1d', '#fde047', '#450a0a');
      drawPillar(440, 54, 36, '#7f1d1d', '#fde047', '#450a0a');
      drawPillar(440, 176, 36, '#7f1d1d', '#fde047', '#450a0a');
      // Easter Egg (Left center): Ancient Cracked Hero Shield Monument with golden aura
      rect(52, 122, 24, 28, '#475569'); rect(54, 124, 20, 22, '#94a3b8');
      rect(62, 127, 4, 16, '#f5a623'); rect(57, 132, 14, 4, '#f5a623');
      rect(58, 128, 12, 1, '#0f172a'); // battle crack
    }

    // 3. Soul-Knight Style Thick 3D-Perspective Room Walls Framing the Square Arena
    // Outer drop shadow around the square room
    rect(area.left - 11, area.top - 9, w + 22, h + 22, 'rgba(0, 0, 0, 0.55)');

    // Top wall (thick 3D masonry face + top cornice)
    rect(area.left - 8, area.top - 12, w + 16, 13, b.wall);
    rect(area.left - 8, area.top - 13, w + 16, 3, b.wallTrim);
    // Stone brick joints along top wall
    for (let bx = area.left; bx < area.right - 8; bx += 18) {
      rect(bx, area.top - 10, 1, 9, 'rgba(0,0,0,0.34)');
      rect(bx + 1, area.top - 10, 16, 1, 'rgba(255,255,255,0.12)');
    }
    // Bottom wall parapet
    rect(area.left - 8, area.bottom - 1, w + 16, 11, b.wall);
    rect(area.left - 8, area.bottom + 8, w + 16, 3, '#090c12');
    rect(area.left - 8, area.bottom, w + 16, 2, b.wallTrim);

    // Left & right thick side walls with pilasters
    rect(area.left - 8, area.top - 10, 9, h + 19, b.wall);
    rect(area.right - 1, area.top - 10, 9, h + 19, b.wall);
    rect(area.left - 8, area.top - 10, 2, h + 19, b.wallTrim);
    rect(area.right + 6, area.top - 10, 2, h + 19, 'rgba(0,0,0,0.45)');
    for (let by = area.top + 12; by < area.bottom - 12; by += 28) {
      rect(area.left - 7, by, 7, 2, 'rgba(0,0,0,0.35)');
      rect(area.right, by, 7, 2, 'rgba(0,0,0,0.35)');
    }

    // Ornate North & South Dungeon Archways (Soul Knight room doors!)
    rect(cx - 18, area.top - 12, 36, 12, '#0b0e14');
    rect(cx - 20, area.top - 13, 40, 3, b.wallTrim);
    rect(cx - 20, area.top - 12, 4, 12, b.wallTrim);
    rect(cx + 16, area.top - 12, 4, 12, b.wallTrim);
    // Iron portcullis bars across north gate
    for (let gx = cx - 14; gx <= cx + 14; gx += 7) {
      rect(gx, area.top - 10, 2, 10, '#475569');
    }
    // South entrance threshold mat
    rect(cx - 16, area.bottom, 32, 9, '#11151f');
    rect(cx - 18, area.bottom, 3, 10, b.wallTrim);
    rect(cx + 15, area.bottom, 3, 10, b.wallTrim);

    // 4. Checkered Pixel-Stone Floor Tiles inside the Square Arena
    const tile = 18;
    for (let y = area.top, row = 0; y < area.bottom; y += tile, row++) {
      for (let x = area.left, col = 0; x < area.right; x += tile, col++) {
        const tw = Math.min(tile, area.right - x);
        const th = Math.min(tile, area.bottom - y);
        g.fillStyle = (row + col) % 2 === 0 ? b.floor1 : b.floor2;
        g.fillRect(x, y, tw, th);
        g.fillStyle = 'rgba(255, 255, 255, 0.035)';
        g.fillRect(x + 1, y + 1, Math.max(1, tw - 2), 1);
      }
    }
    // Cast top-wall drop shadow onto the arena floor for crisp 3D depth
    g.fillStyle = 'rgba(0, 0, 0, 0.28)';
    g.fillRect(area.left, area.top, w, 5);

    // 5. Biome-specific architectural floor motifs
    if (b.motif === 'courtyard') {
      g.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      g.lineWidth = 2;
      g.strokeRect(area.left + 22, area.top + 22, w - 44, h - 44);
      g.beginPath(); g.arc(cx, cy, 34, 0, Math.PI * 2); g.stroke();
      g.fillStyle = 'rgba(74, 222, 128, 0.28)';
      g.fillRect(area.left + 4, area.top + 4, 14, 5);
      g.fillRect(area.left + 4, area.top + 4, 5, 14);
      g.fillRect(area.right - 18, area.bottom - 9, 14, 5);
      g.fillRect(area.right - 9, area.bottom - 18, 5, 14);
    } else if (b.motif === 'rune_circle') {
      g.strokeStyle = b.torchGlow;
      g.lineWidth = 2;
      g.beginPath(); g.arc(cx, cy, 52, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(cx, cy, 32, 0, Math.PI * 2); g.stroke();
      g.fillStyle = b.torchGlow;
      g.fillRect(cx - 2, cy - 52, 4, 104);
      g.fillRect(cx - 52, cy - 2, 104, 4);
    } else if (b.motif === 'garden') {
      g.fillStyle = 'rgba(192, 132, 252, 0.12)';
      g.fillRect(cx - 18, area.top + 6, 36, h - 12);
      g.fillRect(area.left + 6, cy - 18, w - 12, 36);
      g.fillStyle = b.accent;
      const pts = [[28, 28], [w - 30, 28], [28, h - 30], [w - 30, h - 30]];
      for (const [ox, oy] of pts) {
        g.fillRect(area.left + ox, area.top + oy, 3, 3);
        g.fillRect(area.left + ox + 5, area.top + oy + 3, 2, 2);
      }
    } else if (b.motif === 'crystals') {
      g.strokeStyle = 'rgba(186, 230, 253, 0.22)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(cx, cy - 42); g.lineTo(cx + 42, cy); g.lineTo(cx, cy + 42); g.lineTo(cx - 42, cy);
      g.closePath(); g.stroke();
      g.fillStyle = b.wallTrim;
      g.fillRect(area.left + 5, area.top + 14, 4, 10);
      g.fillRect(area.right - 9, area.top + 14, 4, 10);
      g.fillRect(area.left + 5, area.bottom - 24, 4, 10);
      g.fillRect(area.right - 9, area.bottom - 24, 4, 10);
    } else if (b.motif === 'forge') {
      g.fillStyle = 'rgba(249, 115, 22, 0.22)';
      g.fillRect(area.left + 12, area.top + 12, w - 24, 4);
      g.fillRect(area.left + 12, area.bottom - 16, w - 24, 4);
      g.fillStyle = 'rgba(253, 224, 71, 0.25)';
      g.fillRect(cx - 18, cy - 6, 36, 12);
      g.fillRect(cx - 10, cy + 6, 20, 8);
    } else if (b.motif === 'sun_mosaic') {
      g.strokeStyle = 'rgba(250, 204, 21, 0.25)';
      g.lineWidth = 2;
      g.beginPath(); g.arc(cx, cy, 46, 0, Math.PI * 2); g.stroke();
      g.strokeRect(cx - 32, cy - 32, 64, 64);
    } else if (b.motif === 'void_stars') {
      g.strokeStyle = 'rgba(245, 166, 35, 0.25)';
      g.lineWidth = 1.5;
      g.beginPath(); g.arc(cx, cy, 40, 0, Math.PI * 2); g.stroke();
    } else if (b.motif === 'royal_carpet' || b.motif === 'throne_room') {
      const cw = b.motif === 'throne_room' ? 68 : 48;
      g.fillStyle = '#6b0f26';
      g.fillRect(cx - cw / 2, area.top + 4, cw, h - 8);
      g.fillStyle = '#881337';
      g.fillRect(cx - cw / 2 + 4, area.top + 4, cw - 8, h - 8);
      g.fillStyle = '#f5a623';
      g.fillRect(cx - cw / 2 + 2, area.top + 4, 2, h - 8);
      g.fillRect(cx + cw / 2 - 4, area.top + 4, 2, h - 8);

      if (b.motif === 'throne_room') {
        g.fillStyle = 'rgba(245, 166, 35, 0.08)';
        g.fillRect(area.left + 14, area.top + 6, 26, h - 12);
        g.fillRect(area.right - 40, area.top + 6, 26, h - 12);
        g.fillStyle = '#4c0519';
        g.fillRect(cx - 28, area.top + 3, 56, 24);
        g.strokeStyle = '#f5a623';
        g.lineWidth = 1.5;
        g.strokeRect(cx - 28, area.top + 3, 56, 24);
        g.fillStyle = '#d97706';
        g.fillRect(cx - 14, area.top + 5, 28, 16);
        g.fillStyle = '#facc15';
        g.fillRect(cx - 11, area.top + 7, 22, 10);
        g.fillStyle = '#9f1239';
        g.fillRect(cx - 8, area.top + 10, 16, 8);
        g.fillStyle = '#fef08a';
        g.fillRect(cx - 5, area.top + 6, 10, 3);
      }
    }

    // Crisp inner rim highlight around arena play area
    g.strokeStyle = b.wallTrim;
    g.lineWidth = 1;
    g.strokeRect(area.left + 0.5, area.top + 0.5, w - 1, h - 1);

    return off;
  }

  function drawBiomeExteriorLive(area, b, now) {
    const id = b.id || 'citadel_gates';
    const pulse = (Math.sin(now * 0.005) + 1) * 0.5;
    const blink = Math.sin(now * 0.0022) > -0.82;

    // Animated Easter Egg details per biome
    if (id === 'citadel_gates') {
      // Sleeping cat's glowing yellow eyes blink slowly + tiny Zzz sparkle
      if (blink) {
        ctx.fillStyle = '#fde047';
        ctx.fillRect(397, 79, 1, 1);
        ctx.fillRect(400, 79, 1, 1);
      }
      const glint = Math.sin(now * 0.007) > 0.65;
      if (glint) { ctx.fillStyle = '#ffffff'; ctx.fillRect(56, 180, 2, 2); }
    } else if (id === 'plague_crypt') {
      // Blinking crimson eyes peering from the dark crypt grate!
      if (blink) {
        ctx.fillStyle = '#ff2a55';
        ctx.fillRect(45, 79, 2, 2);
        ctx.fillRect(53, 79, 2, 2);
      }
      // Rising green bubbles in toxic pools
      for (let k = 0; k < 3; k++) {
        const bp = ((now * 0.001 + k * 0.37) % 1);
        ctx.fillStyle = '#86efac';
        ctx.fillRect(34 + k * 18, Math.round(196 - bp * 18), 2, 2);
        ctx.fillRect(398 + k * 16, Math.round(198 - ((bp + 0.4) % 1) * 18), 2, 2);
      }
    } else if (id === 'twilight_garden') {
      // Tiny glowing pixel fairy orbiting above the wishing well!
      const fx = 419 + Math.cos(now * 0.0035) * 9;
      const fy = 68 + Math.sin(now * 0.007) * 4;
      ctx.fillStyle = 'rgba(240, 171, 252, 0.32)';
      ctx.beginPath(); ctx.arc(fx, fy, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(fx - 1), Math.round(fy - 1), 2, 2);
    } else if (id === 'frost_library') {
      // Levitating golden spellbook bobbing gently above the lectern!
      const by = Math.round(179 + Math.sin(now * 0.004) * 2.5);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
      ctx.beginPath(); ctx.arc(56, by + 3, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f5a623'; ctx.fillRect(50, by, 12, 6);
      ctx.fillStyle = '#fef9c3'; ctx.fillRect(51, by + 1, 4, 4); ctx.fillRect(57, by + 1, 4, 4);
    } else if (id === 'crimson_forge') {
      // Glowing molten lava bubbles & anvil ember spark
      for (let k = 0; k < 4; k++) {
        const phase = (now * 0.002 + k * 0.25) % 1;
        ctx.fillStyle = phase > 0.5 ? '#fef08a' : '#fb923c';
        ctx.fillRect(26 + (k * 17) % 58, 122 + (k * 23) % 34, 3, 2);
        ctx.fillRect(392 + (k * 19) % 56, 124 + (k * 21) % 32, 3, 2);
      }
    } else if (id === 'golden_ruins') {
      // Glinting treasure & blinking mimic eye
      if (Math.sin(now * 0.006) > 0.5) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(60, 82, 2, 2);
        ctx.fillRect(421, 179, 2, 2);
      }
    } else if (id === 'cursed_marsh') {
      // Ripples around the crowned frog's lily pad
      ctx.strokeStyle = `rgba(94, 234, 212, ${(0.12 + pulse * 0.16).toFixed(2)})`;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(423, 83, 13 + pulse * 4, 0, Math.PI * 2); ctx.stroke();
    } else if (id === 'obsidian_spire') {
      // Pulsing arcane portal shimmer
      ctx.fillStyle = `rgba(245, 208, 254, ${(0.2 + pulse * 0.35).toFixed(2)})`;
      ctx.fillRect(417, 69, 10, 18);
    } else if (id === 'crystal_caverns') {
      // Rainbow prism shimmer
      const prismCols = ['#f472b6', '#38bdf8', '#4ade80', '#facc15'];
      ctx.fillStyle = prismCols[Math.floor(now / 260) % prismCols.length];
      ctx.fillRect(52, 182, 4, 8);
    } else if (id === 'void_tower') {
      // Twinkling outer cosmos & gentle Skibidi relic glow
      for (let s = 0; s < 12; s++) {
        const sx = area.left + 14 + ((s * 53) % (area.right - area.left - 28));
        const sy = area.top + 14 + ((s * 37) % (area.bottom - area.top - 28));
        const tw = Math.sin(now * 0.006 + s) > 0 ? 0.55 : 0.2;
        ctx.fillStyle = `rgba(255, 201, 102, ${tw})`;
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.fillStyle = `rgba(254, 240, 138, ${(0.14 + pulse * 0.18).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(425, 182, 11, 0, Math.PI * 2); ctx.fill();
    } else if (id === 'throne_room') {
      // Golden aura around the ancient Hero Shield monument
      ctx.fillStyle = `rgba(250, 204, 21, ${(0.12 + pulse * 0.14).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(64, 136, 18, 0, Math.PI * 2); ctx.fill();
    }

    // Exterior wall-mounted flickering sconces on left & right walls of the room
    const sconcePts = [
      [area.left - 11, area.top + 48],
      [area.left - 11, area.bottom - 48],
      [area.right + 11, area.top + 48],
      [area.right + 11, area.bottom - 48],
    ];
    const sf = Math.sin(now * 0.015) * 1.8;
    for (const [sx, sy] of sconcePts) {
      ctx.fillStyle = b.torchGlow;
      ctx.beginPath(); ctx.arc(sx, sy, 12 + sf, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = b.torch;
      ctx.fillRect(Math.round(sx - 2), Math.round(sy - 2), 4, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(sx - 1), Math.round(sy - 1), 2, 2);
    }

    // Full-screen floating ambient biome motes (across entire 480x270 view!)
    for (let m = 0; m < 18; m++) {
      const mx = ((m * 59 + now * (0.007 + (m % 3) * 0.004)) % CANVAS_W);
      const my = CANVAS_H - ((m * 37 + now * (0.01 + (m % 4) * 0.003)) % CANVAS_H);
      const alpha = 0.14 + 0.12 * Math.sin(now * 0.005 + m * 1.7);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = m % 2 === 0 ? b.torch : b.accent;
      ctx.fillRect(Math.round(mx), Math.round(my), m % 3 === 0 ? 2 : 1, m % 3 === 0 ? 2 : 1);
      ctx.restore();
    }
  }

  function drawStoneArena(area, biome) {
    const b = biome || getBiomeForWave(1);
    const now = performance.now();
    const w = area.right - area.left;
    const h = area.bottom - area.top;
    const cx = Math.round(area.left + w / 2);
    const cy = Math.round(area.top + h / 2);

    // Draw cached 480x270 Soul Knight biome exterior + square room walls + floor
    const cacheKey = `${b.id}_${area.left}_${area.right}_${area.top}_${area.bottom}`;
    if (!biomeExteriorCache[cacheKey]) {
      biomeExteriorCache[cacheKey] = buildBiomeExteriorCanvas(area, b);
    }
    ctx.drawImage(biomeExteriorCache[cacheKey], 0, 0);

    // Live animated exterior details, Easter eggs, outer sconces & full-screen motes
    drawBiomeExteriorLive(area, b, now);

    // Flickering interactive danger braziers in the 4 inner corners of the arena
    const flicker = Math.sin(now * 0.014) * 2;
    const corners = [
      [area.left + 8, area.top + 8],
      [area.right - 8, area.top + 8],
      [area.left + 8, area.bottom - 8],
      [area.right - 8, area.bottom - 8],
    ];
    for (const [tx, ty] of corners) {
      ctx.fillStyle = b.torchGlow;
      ctx.beginPath(); ctx.arc(tx, ty, 15 + flicker, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = b.wall;
      ctx.fillRect(tx - 3, ty - 3, 6, 6);
      ctx.fillStyle = b.torch;
      ctx.fillRect(tx - 2, ty - 2, 4, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(tx - 1, ty - 1, 2, 2);
    }

    // Soft atmospheric vignette around the arena edges for depth
    const vig = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.38, cx, cy, Math.max(w, h) * 0.74);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(0, 0, 0, 0.28)');
    ctx.fillStyle = vig;
    ctx.fillRect(area.left, area.top, w, h);
  }

  function drawPixelKnight(x, y, aimAngle, arcRad, shieldRadius, shSpec, extraColor, walkPhase, isMoving) {
    const now = performance.now();
    const wp = walkPhase || 0;
    const step = isMoving ? Math.sin(wp) : 0;
    const idleBob = isMoving ? Math.abs(Math.cos(wp)) * -1.4 : Math.sin(now * 0.006) * 0.6;
    const rx = Math.round(x);
    const ry = Math.round(y + idleBob);

    // Chronos slow aura (rotating cyan time-field ring)
    if (shSpec && shSpec.slowAuraRadius > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(6, 182, 212, 0.13)';
      ctx.beginPath();
      ctx.arc(x, y, shSpec.slowAuraRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.lineDashOffset = -(now * 0.02);
      ctx.beginPath();
      ctx.arc(x, y, shSpec.slowAuraRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.fillRect(Math.round(x - 6), Math.round(y + 6), 12, 4);

    // Flowing pixel cape behind knight (opposite to aim)
    const capeDx = -Math.cos(aimAngle) * 4;
    const capeDy = -Math.sin(aimAngle) * 3;
    const flutter = Math.sin(now * 0.012 + wp) * 1.2;
    ctx.fillStyle = extraColor ? '#1e3a8a' : '#7f1d1d';
    ctx.fillRect(Math.round(rx - 4 + capeDx + flutter * 0.4), Math.round(ry - 1 + capeDy), 8, 7);

    // Animated stepping legs & boots
    const leftLegY = Math.round(ry + 4 + step * 2.4);
    const rightLegY = Math.round(ry + 4 - step * 2.4);
    ctx.fillStyle = '#334155';
    ctx.fillRect(rx - 4, ry + 3, 3, 3);
    ctx.fillRect(rx + 1, ry + 3, 3, 3);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(rx - 4, leftLegY, 3, 4);
    ctx.fillRect(rx + 1, rightLegY, 3, 4);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(rx - 4, leftLegY + 2, 3, 1);
    ctx.fillRect(rx + 1, rightLegY + 2, 3, 1);

    // Torso armor & belt
    ctx.fillStyle = extraColor || '#475569';
    ctx.fillRect(rx - 5, ry - 4, 10, 8);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(rx - 4, ry - 3, 8, 4);
    ctx.fillStyle = '#f5a623';
    ctx.fillRect(rx - 5, ry + 2, 10, 1);

    // Animated arms: shield arm reaches toward aimAngle, off-hand swings with walk
    const armX = Math.round(rx + Math.cos(aimAngle) * 7);
    const armY = Math.round(ry - 1 + Math.sin(aimAngle) * 7);
    const offAngle = aimAngle + Math.PI * 0.72;
    const offSwing = step * 2;
    const offX = Math.round(rx + Math.cos(offAngle) * 6);
    const offY = Math.round(ry - 1 + Math.sin(offAngle) * 5 + offSwing);

    // Off-hand arm & gauntlet
    ctx.fillStyle = '#64748b';
    ctx.fillRect(offX - 2, offY - 1, 4, 4);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(offX - 1, offY, 2, 2);

    // Shield-holding arm reaching to shield arc
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(rx + Math.cos(aimAngle) * 3, ry - 1 + Math.sin(aimAngle) * 3);
    ctx.lineTo(rx + Math.cos(aimAngle) * (shieldRadius - 2), ry - 1 + Math.sin(aimAngle) * (shieldRadius - 2));
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(armX - 1, armY - 1, 3, 3);

    // Knight helmet + plume
    ctx.fillStyle = '#e84855';
    ctx.fillRect(rx - 1, ry - 11, 3, 3);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(rx - 4, ry - 9, 8, 6);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(rx - 3, ry - 9, 6, 2);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(rx - 3, ry - 6, 6, 2);
    // Glowing visor eye looking toward cursor
    ctx.fillStyle = '#ffc966';
    ctx.fillRect(Math.round(rx + Math.cos(aimAngle) * 2 - 1), ry - 6, 2, 2);

    // Shield Arc
    ctx.strokeStyle = shSpec ? shSpec.color : '#94a3b8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, shieldRadius, aimAngle - arcRad / 2, aimAngle + arcRad / 2);
    ctx.stroke();

    ctx.strokeStyle = shSpec ? shSpec.trim : '#f8fafc';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, shieldRadius + 1, aimAngle - arcRad / 2, aimAngle + arcRad / 2);
    ctx.stroke();
  }

  function drawPixelMonster(e, player, now) {
    const bob = Math.round(Math.sin(now * 0.008 + e.x * 0.2) * 1.4);
    const rx = Math.round(e.x);
    const ry = Math.round(e.y) + bob;
    const flash = e.hitFlash > 0;
    const bodyCol = flash ? '#ffffff' : e.color;
    const accCol = flash ? '#ffffff' : e.accent;
    const flap = Math.sin(now * 0.018 + e.y) > 0 ? -2 : 2;

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(rx - e.r + 1, Math.round(e.y) + e.r - 1, (e.r - 1) * 2, 4);

    if (e.isQueen) {
      // Dark Queen — shadowed royal monster with billowing cloak, tentacles, crown & orbiting void orbs
      ctx.fillStyle = flash ? '#ffffff' : '#3b0764';
      ctx.fillRect(rx - 14, ry - 4, 28, 18);
      // Billowing dark tentacles at bottom
      for (let t = -12; t <= 10; t += 5) {
        const tw = Math.round(Math.sin(now * 0.012 + t) * 2);
        ctx.fillRect(rx + t, ry + 12, 3, 5 + tw);
      }
      // Shoulders & robes
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 12, ry - 10, 24, 18);
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(rx - 8, ry - 12, 16, 12);
      // Glowing crimson eyes & sinister smile
      ctx.fillStyle = '#ff2a55';
      ctx.fillRect(rx - 5, ry - 7, 3, 2);
      ctx.fillRect(rx + 2, ry - 7, 3, 2);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(rx - 4, ry - 7, 1, 1);
      ctx.fillRect(rx + 3, ry - 7, 1, 1);
      ctx.fillStyle = '#0e1013';
      ctx.fillRect(rx - 4, ry - 2, 8, 2);
      // Spiked golden crown
      ctx.fillStyle = '#f5a623';
      ctx.fillRect(rx - 9, ry - 17, 18, 4);
      ctx.fillRect(rx - 9, ry - 21, 3, 4);
      ctx.fillRect(rx - 1, ry - 23, 3, 6);
      ctx.fillRect(rx + 6, ry - 21, 3, 4);
      ctx.fillStyle = '#ff2a55';
      ctx.fillRect(rx - 1, ry - 16, 2, 2);
      return;
    }

    if (e.isBoss) {
      // Giant Horned Boss Monster
      // Pulsing dark aura on cursed bosses
      if (e.cursed) {
        ctx.fillStyle = 'rgba(232, 72, 85, 0.22)';
        ctx.beginPath();
        ctx.arc(rx, ry, e.r + 5 + Math.sin(now * 0.01) * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      // Curved demonic horns
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 14, ry - 18, 4, 8);
      ctx.fillRect(rx - 17, ry - 21, 4, 5);
      ctx.fillRect(rx + 10, ry - 18, 4, 8);
      ctx.fillRect(rx + 13, ry - 21, 4, 5);
      // Shoulder spikes & claws
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 15, ry - 8, 30, 18);
      ctx.fillRect(rx - 11, ry - 13, 22, 24);
      // Clawed arms
      ctx.fillRect(rx - 18, ry - 2 + flap, 4, 9);
      ctx.fillRect(rx + 14, ry - 2 - flap, 4, 9);
      // Armored brow
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 10, ry - 10, 20, 3);
      // Glowing slit eyes
      ctx.fillStyle = '#0e1013';
      ctx.fillRect(rx - 8, ry - 5, 6, 4);
      ctx.fillRect(rx + 2, ry - 5, 6, 4);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(rx - 6, ry - 4, 3, 2);
      ctx.fillRect(rx + 3, ry - 4, 3, 2);
      // Snarling jaw with white fangs
      ctx.fillStyle = '#0e1013';
      ctx.fillRect(rx - 7, ry + 3, 14, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rx - 6, ry + 3, 2, 3);
      ctx.fillRect(rx - 1, ry + 3, 2, 2);
      ctx.fillRect(rx + 4, ry + 3, 2, 3);
      return;
    }

    // Elite golden-crimson aura & mini-crown
    if (e.isElite) {
      ctx.strokeStyle = 'rgba(245, 166, 35, 0.85)';
      ctx.fillStyle = 'rgba(245, 166, 35, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(rx, ry, e.r + 3 + Math.sin(now * 0.012) * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f5a623';
      ctx.fillRect(rx - 5, ry - e.r - 4, 10, 3);
      ctx.fillRect(rx - 5, ry - e.r - 6, 2, 2);
      ctx.fillRect(rx - 1, ry - e.r - 7, 2, 3);
      ctx.fillRect(rx + 3, ry - e.r - 6, 2, 2);
    }

    // Regular Enemies — 18 distinct pixel monster types
    const kind = e.monsterKind || 'imp';
    if (kind === 'imp') {
      // Horned Imp with fangs and clawed arms
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 6, ry - 10, 2, 4);
      ctx.fillRect(rx + 4, ry - 10, 2, 4);
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 6, ry - 6, 12, 11);
      ctx.fillRect(rx - 8, ry - 1 + flap * 0.5, 2, 5);
      ctx.fillRect(rx + 6, ry - 1 - flap * 0.5, 2, 5);
      ctx.fillRect(rx - 5, ry + 5, 3, 3);
      ctx.fillRect(rx + 2, ry + 5, 3, 3);
      // Glowing eyes
      ctx.fillStyle = '#0e1013';
      ctx.fillRect(rx - 4, ry - 3, 3, 3);
      ctx.fillRect(rx + 1, ry - 3, 3, 3);
      ctx.fillStyle = e.eyeColor || '#facc15';
      ctx.fillRect(rx - 3, ry - 2, 2, 2);
      ctx.fillRect(rx + 1, ry - 2, 2, 2);
      // Fanged mouth
      ctx.fillStyle = '#0e1013';
      ctx.fillRect(rx - 4, ry + 2, 8, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rx - 3, ry + 2, 1, 2);
      ctx.fillRect(rx + 2, ry + 2, 1, 2);
    } else if (kind === 'cyclops') {
      // Spiked Tentacle Cyclops with player-tracking eye
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 7, ry - 5, 14, 10);
      ctx.fillRect(rx - 5, ry - 8, 10, 3);
      // Spikes on top
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 4, ry - 10, 2, 2);
      ctx.fillRect(rx + 2, ry - 10, 2, 2);
      // Writhing tentacles below
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 6, ry + 5, 2, 3 + (flap > 0 ? 1 : 0));
      ctx.fillRect(rx - 1, ry + 5, 2, 4 - (flap > 0 ? 1 : 0));
      ctx.fillRect(rx + 4, ry + 5, 2, 3 + (flap > 0 ? 1 : 0));
      // Big single eye tracking player
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(rx - 4, ry - 4, 8, 6);
      const ang = Math.atan2(player.y - e.y, player.x - e.x);
      const px = Math.round(Math.cos(ang) * 2);
      const py = Math.round(Math.sin(ang) * 1);
      ctx.fillStyle = e.eyeColor || '#fb923c';
      ctx.fillRect(rx - 1 + px, ry - 2 + py, 3, 3);
      ctx.fillStyle = '#0e1013';
      ctx.fillRect(rx + px, ry - 1 + py, 1, 2);
    } else if (kind === 'chaser_hound') {
      // Fierce Hellhound Chaser (low lunging body, spiked back, snapping jaws)
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 8, ry - 4, 16, 8);
      ctx.fillRect(rx - 6, ry + 4, 3, 4 + (flap > 0 ? 1 : -1));
      ctx.fillRect(rx + 3, ry + 4, 3, 4 + (flap > 0 ? -1 : 1));
      // Spiked ridge & ears
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 6, ry - 7, 3, 3);
      ctx.fillRect(rx + 3, ry - 7, 3, 3);
      ctx.fillRect(rx - 1, ry - 6, 2, 2);
      // Glowing fierce eyes & fanged snout
      ctx.fillStyle = e.eyeColor || '#fef08a';
      ctx.fillRect(rx - 4, ry - 2, 2, 2);
      ctx.fillRect(rx + 2, ry - 2, 2, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rx - 3, ry + 2, 1, 2);
      ctx.fillRect(rx + 2, ry + 2, 1, 2);
    } else if (kind === 'coward_goblin') {
      // Cowardly Goblin (wide pointy ears, hunched hood, scurrying feet)
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 5, ry - 5, 10, 10);
      ctx.fillRect(rx - 9, ry - 4, 4, 2);
      ctx.fillRect(rx + 5, ry - 4, 4, 2);
      ctx.fillRect(rx - 4, ry + 5, 3, 3 + (flap > 0 ? 1 : 0));
      ctx.fillRect(rx + 1, ry + 5, 3, 3 - (flap > 0 ? 1 : 0));
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 4, ry - 7, 8, 3);
      ctx.fillStyle = e.eyeColor || '#fde047';
      ctx.fillRect(rx - 3, ry - 2, 2, 2);
      ctx.fillRect(rx + 1, ry - 2, 2, 2);
    } else if (kind === 'golem') {
      // Bulky Stone Golem with glowing molten cracks
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 10, ry - 9, 20, 18);
      ctx.fillRect(rx - 12, ry - 4, 3, 10);
      ctx.fillRect(rx + 9, ry - 4, 3, 10);
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 6, ry - 8, 12, 2);
      ctx.fillRect(rx - 1, ry - 2, 2, 7);
      ctx.fillStyle = '#0e1013';
      ctx.fillRect(rx - 6, ry - 5, 12, 3);
      ctx.fillStyle = e.eyeColor || '#fbbf24';
      ctx.fillRect(rx - 4, ry - 4, 2, 2);
      ctx.fillRect(rx + 2, ry - 4, 2, 2);
    } else if (kind === 'phantom') {
      // Floating Teleporting Phantom with wispy tail
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 6, ry - 7, 12, 11);
      ctx.fillRect(rx - 4, ry - 9, 8, 2);
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 5, ry + 4, 2, 4 + (flap > 0 ? 1 : 0));
      ctx.fillRect(rx - 1, ry + 4, 2, 5 - (flap > 0 ? 1 : 0));
      ctx.fillRect(rx + 3, ry + 4, 2, 4 + (flap > 0 ? 1 : 0));
      ctx.fillStyle = e.eyeColor || '#38bdf8';
      ctx.fillRect(rx - 4, ry - 3, 3, 2);
      ctx.fillRect(rx + 1, ry - 3, 3, 2);
    } else if (kind === 'bomber_slime') {
      // Bouncy Fiery Bomber Slime with lit fuse
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 8, ry - 4, 16, 10);
      ctx.fillRect(rx - 6, ry - 7, 12, 3);
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 1, ry - 11, 2, 4);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(rx - 1, ry - 12 + (flap > 0 ? 1 : 0), 2, 2);
      ctx.fillStyle = '#0e1013';
      ctx.fillRect(rx - 4, ry - 2, 2, 3);
      ctx.fillRect(rx + 2, ry - 2, 2, 3);
    } else if (kind === 'plague_mage') {
      // Hooded Plague Mage with glowing staff
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 6, ry - 6, 12, 14);
      ctx.fillRect(rx - 4, ry - 9, 8, 3);
      ctx.fillStyle = '#0e1013';
      ctx.fillRect(rx - 4, ry - 5, 8, 5);
      ctx.fillStyle = e.eyeColor || '#a7f3d0';
      ctx.fillRect(rx - 3, ry - 3, 2, 2);
      ctx.fillRect(rx + 1, ry - 3, 2, 2);
      ctx.fillStyle = accCol;
      ctx.fillRect(rx + 7, ry - 8, 2, 14);
      ctx.fillRect(rx + 6, ry - 10, 4, 3);
    } else if (kind === 'mirror_wisp') {
      // Floating Arcane Crystal Prism Wisp
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 3, ry - 8, 6, 16);
      ctx.fillRect(rx - 7, ry - 4, 14, 8);
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 2, ry - 5, 4, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rx - 1, ry - 1, 2, 2);
    } else if (kind === 'skeleton_archer') {
      // Skeleton Archer with skull, ribcage & wooden bow
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 4, ry - 8, 8, 6);
      ctx.fillStyle = '#0e1013';
      ctx.fillRect(rx - 3, ry - 6, 2, 2);
      ctx.fillRect(rx + 1, ry - 6, 2, 2);
      ctx.fillStyle = e.eyeColor || '#ef4444';
      ctx.fillRect(rx - 2, ry - 6, 1, 1);
      ctx.fillRect(rx + 1, ry - 6, 1, 1);
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 3, ry - 1, 6, 7);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(rx + 5, ry - 6, 2, 11);
      ctx.fillRect(rx + 3, ry - 5, 2, 2);
      ctx.fillRect(rx + 3, ry + 3, 2, 2);
    } else if (kind === 'frost_wraith') {
      // Icy Floating Wraith with crystal crown
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 6, ry - 7, 12, 11);
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 5, ry - 10, 2, 3);
      ctx.fillRect(rx - 1, ry - 11, 2, 4);
      ctx.fillRect(rx + 3, ry - 10, 2, 3);
      ctx.fillRect(rx - 5, ry + 4, 3, 4 + (flap > 0 ? 1 : 0));
      ctx.fillRect(rx + 2, ry + 4, 3, 4 - (flap > 0 ? 1 : 0));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rx - 4, ry - 3, 3, 2);
      ctx.fillRect(rx + 1, ry - 3, 3, 2);
    } else if (kind === 'lava_beetle') {
      // Armored Lava Beetle with glowing magma carapace & mandibles
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 8, ry - 6, 16, 12);
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 6, ry - 4, 12, 3);
      ctx.fillRect(rx - 1, ry - 6, 2, 11);
      // Mandibles
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(rx - 5, ry + 6, 2, 3);
      ctx.fillRect(rx + 3, ry + 6, 2, 3);
      ctx.fillRect(rx - 4, ry - 2, 2, 2);
      ctx.fillRect(rx + 2, ry - 2, 2, 2);
    } else if (kind === 'shadow_assassin') {
      // Dark Hooded Shadow Assassin with twin violet daggers
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 5, ry - 7, 10, 14);
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 9, ry - 2, 4, 2);
      ctx.fillRect(rx + 5, ry - 2, 4, 2);
      ctx.fillStyle = e.eyeColor || '#f43f5e';
      ctx.fillRect(rx - 3, ry - 4, 2, 2);
      ctx.fillRect(rx + 1, ry - 4, 2, 2);
    } else if (kind === 'gold_mimic') {
      // Chomping Golden Treasure Chest Mimic with teeth
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 9, ry - 7, 18, 14);
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 9, ry - 7, 18, 3);
      ctx.fillRect(rx - 9, ry + 4, 18, 3);
      // Open chomping mouth with white teeth
      ctx.fillStyle = '#0e1013';
      ctx.fillRect(rx - 7, ry - 2, 14, 5 + (flap > 0 ? 1 : 0));
      ctx.fillStyle = '#ffffff';
      for (let tx = -6; tx <= 4; tx += 3) {
        ctx.fillRect(rx + tx, ry - 2, 2, 2);
        ctx.fillRect(rx + tx + 1, ry + 1, 2, 2);
      }
    } else if (kind === 'necromancer') {
      // Crimson-Cloaked Necromancer with glowing bone staff
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 6, ry - 7, 12, 15);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(rx - 3, ry - 6, 6, 5);
      ctx.fillStyle = e.eyeColor || '#4ade80';
      ctx.fillRect(rx - 2, ry - 4, 2, 2);
      ctx.fillRect(rx + 1, ry - 4, 2, 2);
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 9, ry - 8, 2, 15);
      ctx.fillRect(rx - 10, ry - 10, 4, 3);
    } else if (kind === 'void_eye') {
      // Giant Floating Cosmic Void Eye tracking player
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 9, ry - 6, 18, 12);
      ctx.fillRect(rx - 6, ry - 9, 12, 18);
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 6, ry - 5, 12, 10);
      const ang = Math.atan2(player.y - e.y, player.x - e.x);
      const px = Math.round(Math.cos(ang) * 2);
      const py = Math.round(Math.sin(ang) * 2);
      ctx.fillStyle = e.eyeColor || '#ff2a55';
      ctx.fillRect(rx - 2 + px, ry - 2 + py, 4, 4);
      ctx.fillStyle = '#0e1013';
      ctx.fillRect(rx - 1 + px, ry - 1 + py, 2, 2);
    } else if (kind === 'royal_sentinel') {
      // Heavy Crowned Obsidian Sentinel of the Queen
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 9, ry - 9, 18, 18);
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 7, ry - 13, 14, 4);
      ctx.fillRect(rx - 7, ry - 16, 3, 3);
      ctx.fillRect(rx + 4, ry - 16, 3, 3);
      ctx.fillRect(rx - 9, ry - 2, 18, 2);
      ctx.fillStyle = e.eyeColor || '#e84855';
      ctx.fillRect(rx - 5, ry - 6, 4, 2);
      ctx.fillRect(rx + 1, ry - 6, 4, 2);
    } else if (kind === 'zombie_brute') {
      // Hulking Dumb Zombie Brute with outstretched arms
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 8, ry - 8, 16, 16);
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 12, ry - 2, 4, 6);
      ctx.fillRect(rx + 8, ry - 2, 4, 6);
      ctx.fillRect(rx - 6, ry - 9, 12, 3);
      ctx.fillStyle = '#0e1013';
      ctx.fillRect(rx - 5, ry - 4, 3, 3);
      ctx.fillRect(rx + 2, ry - 4, 3, 3);
      ctx.fillStyle = e.eyeColor || '#fef08a';
      ctx.fillRect(rx - 4, ry - 3, 2, 1);
      ctx.fillRect(rx + 2, ry - 3, 2, 1);
      ctx.fillStyle = '#0e1013';
      ctx.fillRect(rx - 4, ry + 3, 8, 3);
    } else if (kind === 'panic_rat') {
      // Panicky Grey Rat with big round ears and twitching tail
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 6, ry - 4, 12, 8);
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 7, ry - 7, 4, 4);
      ctx.fillRect(rx + 3, ry - 7, 4, 4);
      ctx.fillRect(rx - 1, ry + 4, 2, 4 + (flap > 0 ? 1 : 0));
      ctx.fillStyle = e.eyeColor || '#ef4444';
      ctx.fillRect(rx - 3, ry - 2, 2, 2);
      ctx.fillRect(rx + 1, ry - 2, 2, 2);
    } else if (kind === 'clockwork_sniper') {
      // Brass Clockwork Sniper with glowing cyan monocle lens
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 7, ry - 7, 14, 14);
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 6, ry - 9, 12, 3);
      ctx.fillRect(rx - 9, ry - 2, 2, 4);
      ctx.fillRect(rx + 7, ry - 2, 2, 4);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(rx - 4, ry - 4, 8, 6);
      ctx.fillStyle = e.eyeColor || '#38bdf8';
      ctx.fillRect(rx - 2, ry - 3, 4, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rx - 1, ry - 2, 2, 2);
    } else if (kind === 'berserk_boar') {
      // Charging Berserk Boar with white tusks
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 9, ry - 6, 18, 12);
      ctx.fillStyle = '#451a03';
      ctx.fillRect(rx - 4, ry - 8, 8, 3);
      // White curved tusks
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rx - 8, ry + 4, 2, 4);
      ctx.fillRect(rx + 6, ry + 4, 2, 4);
      ctx.fillStyle = e.eyeColor || '#ff2a55';
      ctx.fillRect(rx - 5, ry - 2, 2, 2);
      ctx.fillRect(rx + 3, ry - 2, 2, 2);
    } else if (kind === 'rune_scholar') {
      // Indigo Hooded Ricochet Rune Scholar with floating rune orb
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 6, ry - 7, 12, 15);
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 4, ry - 10, 8, 3);
      ctx.fillStyle = e.eyeColor || '#7dd3fc';
      ctx.fillRect(rx - 3, ry - 4, 2, 2);
      ctx.fillRect(rx + 1, ry - 4, 2, 2);
      ctx.fillRect(rx + 8, ry - 4 + flap, 3, 3);
    } else if (kind === 'crystal_duelist') {
      // Sharp Cyan/Magenta Crystal Duelist with twin blades
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 5, ry - 8, 10, 16);
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 10, ry - 3, 5, 3);
      ctx.fillRect(rx + 5, ry - 3, 5, 3);
      ctx.fillRect(rx - 2, ry - 11, 4, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rx - 3, ry - 4, 2, 2);
      ctx.fillRect(rx + 1, ry - 4, 2, 2);
    } else if (kind === 'storm_elemental') {
      // Crackling Storm Elemental with lightning core
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 7, ry - 7, 14, 14);
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 10, ry - 2 + flap, 3, 4);
      ctx.fillRect(rx + 7, ry - 2 - flap, 3, 4);
      ctx.fillStyle = e.eyeColor || '#38bdf8';
      ctx.fillRect(rx - 4, ry - 3, 3, 3);
      ctx.fillRect(rx + 1, ry - 3, 3, 3);
    } else if (kind === 'blood_bat_lord') {
      // Crimson Vampire Lord with high collar & glowing fangs
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 8, ry - 8, 16, 16);
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 11, ry - 9, 4, 7);
      ctx.fillRect(rx + 7, ry - 9, 4, 7);
      ctx.fillStyle = e.eyeColor || '#fef08a';
      ctx.fillRect(rx - 4, ry - 3, 2, 2);
      ctx.fillRect(rx + 2, ry - 3, 2, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rx - 3, ry + 2, 1, 3);
      ctx.fillRect(rx + 2, ry + 2, 1, 3);
    } else if (kind === 'nova_turret') {
      // Floating Runic Obelisk emitting 6-ball rings
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 6, ry - 10, 12, 20);
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 4, ry - 7, 8, 3);
      ctx.fillRect(rx - 4, ry + 4, 8, 3);
      ctx.fillStyle = e.eyeColor || '#fef08a';
      ctx.fillRect(rx - 2, ry - 2, 4, 4);
    } else if (kind === 'homing_witch') {
      // Pointed-Hat Homing Witch casting pink tracking orbs
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 6, ry - 4, 12, 12);
      ctx.fillRect(rx - 8, ry - 6, 16, 3);
      ctx.fillRect(rx - 4, ry - 12, 8, 6);
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 6, ry - 6, 12, 2);
      ctx.fillStyle = e.eyeColor || '#fde047';
      ctx.fillRect(rx - 3, ry - 1, 2, 2);
      ctx.fillRect(rx + 1, ry - 1, 2, 2);
    } else if (kind === 'shield_knight') {
      // Armored Front-Plate Knight
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 8, ry - 8, 16, 16);
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 10, ry - 5, 4, 11);
      ctx.fillRect(rx - 6, ry - 9, 12, 3);
      ctx.fillStyle = e.eyeColor || '#38bdf8';
      ctx.fillRect(rx - 4, ry - 4, 3, 2);
      ctx.fillRect(rx + 1, ry - 4, 3, 2);
    } else if (kind === 'healer_acolyte') {
      // Dark Green Healer Acolyte with glowing emerald cross
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 6, ry - 7, 12, 15);
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 1, ry - 4, 2, 8);
      ctx.fillRect(rx - 4, ry - 1, 8, 2);
      ctx.fillStyle = e.eyeColor || '#fef08a';
      ctx.fillRect(rx - 3, ry - 6, 2, 2);
      ctx.fillRect(rx + 1, ry - 6, 2, 2);
    } else if (kind === 'gravity_mage') {
      // Indigo Gravity Mage with orbiting purple halo
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 6, ry - 7, 12, 14);
      ctx.strokeStyle = accCol;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(rx, ry, 10, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = e.eyeColor || '#e0e7ff';
      ctx.fillRect(rx - 3, ry - 3, 2, 2);
      ctx.fillRect(rx + 1, ry - 3, 2, 2);
    } else if (kind === 'splitter_slime') {
      // Translucent Cyan Splitting Slime
      const sR = e.isMiniSplit ? 5 : 8;
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - sR, ry - sR + 2, sR * 2, sR * 2 - 2);
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - sR + 2, ry - sR + 3, sR * 2 - 4, 3);
      ctx.fillStyle = '#0e1013';
      ctx.fillRect(rx - 3, ry - 1, 2, 2);
      ctx.fillRect(rx + 1, ry - 1, 2, 2);
    } else {
      // Bat Fiend / Gargoyle with flapping wings
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx - 12, ry - 4 + flap, 7, 5);
      ctx.fillRect(rx + 5, ry - 4 + flap, 7, 5);
      ctx.fillRect(rx - 10, ry + 1 + flap, 4, 2);
      ctx.fillRect(rx + 6, ry + 1 + flap, 4, 2);
      ctx.fillRect(rx - 5, ry - 5, 10, 10);
      ctx.fillStyle = accCol;
      ctx.fillRect(rx - 5, ry - 9, 2, 4);
      ctx.fillRect(rx + 3, ry - 9, 2, 4);
      ctx.fillStyle = e.eyeColor || '#f43f5e';
      ctx.fillRect(rx - 3, ry - 2, 2, 2);
      ctx.fillRect(rx + 1, ry - 2, 2, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rx - 2, ry + 2, 1, 2);
      ctx.fillRect(rx + 1, ry + 2, 1, 2);
    }

    // Small HP bar above non-boss damaged enemies
    if (e.hp < e.maxHp) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(rx - 8, ry - e.r - 6, 16, 3);
      ctx.fillStyle = '#e84855';
      ctx.fillRect(rx - 8, ry - e.r - 6, Math.max(1, Math.round(16 * (e.hp / e.maxHp))), 3);
    }
  }

  function drawStyledBall(c, spec, x, y, r, now, opts) {
    const o = opts || {};
    const inBestiary = Boolean(o.inBestiary);
    const vx = typeof o.vx === 'number' ? o.vx : 1;
    const vy = typeof o.vy === 'number' ? o.vy : 0;
    const ang = Math.atan2(vy, vx);
    const id = spec.id || 'normal';
    const isGold = id.includes('gold');
    const scale = Math.max(1, r / 5);

    // 1. Invisible balls
    if (spec.invisible) {
      if (!inBestiary) {
        const shimmer = 0.22 + Math.sin(now * 0.015 + x) * 0.1;
        c.fillStyle = `rgba(216, 180, 254, ${shimmer.toFixed(2)})`;
        c.fillRect(Math.round(x - 1.5), Math.round(y - 1.5), 3, 3);
        c.strokeStyle = `rgba(196, 181, 253, ${(shimmer * 0.65).toFixed(2)})`;
        c.lineWidth = 1;
        c.beginPath();
        c.arc(x, y, r * 0.9, 0, Math.PI * 2);
        c.stroke();
        if (o.isDeflected) {
          c.strokeStyle = 'rgba(255,255,255,0.85)';
          c.beginPath();
          c.arc(x, y, r + 1.2, 0, Math.PI * 2);
          c.stroke();
        }
        return;
      }
      // Bestiary showcase: translucent spectral orb + dashed ring + phantom wisps
      c.save();
      c.globalAlpha = 0.32 + Math.sin(now * 0.007) * 0.12;
      c.fillStyle = spec.color;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
      c.globalAlpha = 0.9;
      c.setLineDash([4, 4]);
      c.strokeStyle = spec.accent;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x, y, r + 2, now * 0.002, now * 0.002 + Math.PI * 2);
      c.stroke();
      c.setLineDash([]);
      for (let k = 0; k < 3; k++) {
        const wa = now * 0.003 + k * 2.1;
        c.fillStyle = 'rgba(216,180,254,0.7)';
        c.fillRect(Math.round(x + Math.cos(wa) * (r + 9)), Math.round(y + Math.sin(wa) * (r + 9)), 3, 3);
      }
      c.restore();
      return;
    }

    c.save();

    // 2. Speed streaks behind fast balls (and boosted balls)
    if (spec.speedMult >= 1.8 || o.boosted) {
      const bx = -Math.cos(ang);
      const by = -Math.sin(ang);
      const px = -by;
      const py = bx;
      c.strokeStyle = isGold ? 'rgba(254, 240, 138, 0.7)' : 'rgba(226, 232, 240, 0.6)';
      c.lineWidth = Math.max(1, scale * 0.65);
      for (const off of [-0.55, 0, 0.55]) {
        const len = r * (off === 0 ? 2.2 : 1.5);
        c.beginPath();
        c.moveTo(x + px * r * off + bx * r * 0.5, y + py * r * off + by * r * 0.5);
        c.lineTo(x + px * r * off + bx * (r * 0.5 + len), y + py * r * off + by * (r * 0.5 + len));
        c.stroke();
      }
    }

    // 3. Soft glow aura for special / gold balls (skip plain basic gray normal/big)
    const isPlainGray = id === 'normal' || id === 'big';
    if (!isPlainGray) {
      const glowR = r * (inBestiary ? 2.0 : 1.85);
      const g = c.createRadialGradient(x, y, r * 0.3, x, y, glowR);
      g.addColorStop(0, spec.accent);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = inBestiary ? 0.32 : 0.24;
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, y, glowR, 0, Math.PI * 2);
      c.fill();
      c.globalAlpha = 1;
    }

    // 4. Gravity well black-hole accretion disk (behind orb)
    if (spec.isGravity) {
      c.strokeStyle = 'rgba(192, 132, 252, 0.85)';
      c.lineWidth = Math.max(1.2, scale * 0.8);
      c.beginPath();
      c.ellipse(x, y, r * 1.65, r * 0.65, now * 0.004, 0, Math.PI * 2);
      c.stroke();
      for (let k = 0; k < 4; k++) {
        const ga = now * 0.006 + (k * Math.PI) / 2;
        const dist = r * (1.55 - ((now * 0.001 + k * 0.25) % 0.6));
        c.fillStyle = '#e9d5ff';
        c.fillRect(Math.round(x + Math.cos(ga) * dist - 1), Math.round(y + Math.sin(ga) * dist - 1), Math.max(1.5, scale * 0.8), Math.max(1.5, scale * 0.8));
      }
    }

    // 5. Boomerang spinning twin energy blades
    if (spec.isBoomerang) {
      const ba = now * 0.014;
      c.strokeStyle = spec.accent;
      c.lineWidth = Math.max(1.4, scale * 0.9);
      c.beginPath();
      c.arc(x, y, r * 1.38, ba, ba + 1.45);
      c.stroke();
      c.beginPath();
      c.arc(x, y, r * 1.38, ba + Math.PI, ba + Math.PI + 1.45);
      c.stroke();
    }

    // 6. Core sphere fill
    if (spec.isBomb) {
      const pulse = Math.sin(now * 0.022) > 0;
      if (inBestiary || (typeof o.fuseLeft === 'number' && o.fuseLeft < 2.0)) {
        c.strokeStyle = 'rgba(232, 72, 85, 0.45)';
        c.lineWidth = Math.max(1, scale * 0.6);
        c.beginPath();
        c.arc(x, y, inBestiary ? r + 10 + Math.sin(now * 0.01) * 3 : (spec.bombRadius || 36), 0, Math.PI * 2);
        c.stroke();
      }
      c.fillStyle = pulse ? '#ff5252' : spec.color;
    } else if (spec.splitsOnDeflect > 0) {
      const hues = ['#f472b6', '#38bdf8', '#facc15', '#4ade80'];
      c.fillStyle = hues[Math.floor(now / 90) % hues.length];
    } else if (spec.isGravity) {
      c.fillStyle = '#090414';
    } else {
      c.fillStyle = spec.color;
    }

    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();

    // 7. Crisp rim & specular highlight
    if (!isPlainGray) {
      c.strokeStyle = spec.accent;
      c.lineWidth = Math.max(1, scale * 0.55);
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.stroke();
    }
    if (!spec.isGravity) {
      c.fillStyle = spec.accent;
      const hs = Math.max(1.5, r * 0.42);
      c.fillRect(Math.round(x - r * 0.42), Math.round(y - r * 0.42), Math.round(hs), Math.round(hs));
    }

    // 8. Unique per-type signature overlays!
    // Red Bomb: metallic fuse cap + burning wick + snapping sparks
    if (spec.isBomb) {
      const capW = Math.max(3, r * 0.55);
      const capH = Math.max(2, r * 0.3);
      c.fillStyle = '#475569';
      c.fillRect(Math.round(x - capW / 2), Math.round(y - r - capH * 0.6), Math.round(capW), Math.round(capH));
      c.strokeStyle = '#d97706';
      c.lineWidth = Math.max(1, scale * 0.65);
      c.beginPath();
      c.moveTo(x, y - r - capH * 0.5);
      c.quadraticCurveTo(x + r * 0.4, y - r * 1.65, x + r * 0.72, y - r * 1.45);
      c.stroke();
      const spX = x + r * 0.72;
      const spY = y - r * 1.45;
      const spSize = Math.max(2, scale * (Math.sin(now * 0.04) > 0 ? 1.5 : 1.0));
      c.fillStyle = '#fef08a';
      c.fillRect(Math.round(spX - spSize / 2), Math.round(spY - spSize / 2), Math.round(spSize), Math.round(spSize));
      c.fillStyle = '#fb923c';
      c.fillRect(Math.round(spX + Math.cos(now * 0.05) * spSize), Math.round(spY - spSize), Math.max(1, Math.round(spSize * 0.6)), Math.max(1, Math.round(spSize * 0.6)));
    }

    // Gold sparkle star glint
    if (isGold) {
      const gl = (Math.sin(now * 0.008 + x) + 1) * 0.5;
      const gx = x + r * 0.52;
      const gy = y - r * 0.52;
      const sl = Math.max(2, r * (0.35 + gl * 0.35));
      c.fillStyle = '#ffffff';
      c.fillRect(Math.round(gx - sl), Math.round(gy - 0.5), Math.round(sl * 2), Math.max(1, Math.round(scale * 0.5)));
      c.fillRect(Math.round(gx - 0.5), Math.round(gy - sl), Math.max(1, Math.round(scale * 0.5)), Math.round(sl * 2));
    }

    // Poison rising neon bubbles
    if (spec.isPoison) {
      for (let k = 0; k < 3; k++) {
        const phase = ((now * 0.0022 + k * 0.33) % 1);
        const bx = x + Math.sin(now * 0.005 + k * 2.2) * r * 0.85;
        const by = y + r * 0.4 - phase * r * 2.0;
        const br = Math.max(1.2, scale * (1 - phase * 0.55));
        c.fillStyle = k % 2 === 0 ? '#86efac' : '#22c55e';
        c.beginPath();
        c.arc(bx, by, br, 0, Math.PI * 2);
        c.fill();
      }
    }

    // Unbreakable crystalline rune facets & rotating shield ring
    if (spec.unbreakable) {
      const ua = now * 0.003;
      c.strokeStyle = isGold ? 'rgba(254,240,138,0.85)' : 'rgba(186,230,253,0.85)';
      c.lineWidth = Math.max(1, scale * 0.55);
      c.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = ua + (k * Math.PI) / 3;
        const vx2 = x + Math.cos(a) * r * 1.25;
        const vy2 = y + Math.sin(a) * r * 1.25;
        if (k === 0) c.moveTo(vx2, vy2);
        else c.lineTo(vx2, vy2);
      }
      c.closePath();
      c.stroke();
    }

    // SECRET / Split rainbow glitch shards
    if (spec.splitsOnDeflect > 0) {
      const glitchCols = ['#f472b6', '#38bdf8', '#facc15', '#4ade80'];
      for (let k = 0; k < 3; k++) {
        const sa = now * 0.006 + k * 2.09;
        c.fillStyle = glitchCols[(k + Math.floor(now / 120)) % glitchCols.length];
        const sz = Math.max(2, Math.round(scale * 1.1));
        c.fillRect(Math.round(x + Math.cos(sa) * r * 1.35 - sz / 2), Math.round(y + Math.sin(sa) * r * 1.35 - sz / 2), sz, sz);
      }
    }

    // Homing psychic target reticle
    if (spec.isHoming) {
      const ha = now * 0.004;
      c.strokeStyle = '#f5d0fe';
      c.lineWidth = Math.max(1, scale * 0.55);
      for (let k = 0; k < 4; k++) {
        const a = ha + (k * Math.PI) / 2;
        c.beginPath();
        c.arc(x, y, r * 1.35, a - 0.35, a + 0.35);
        c.stroke();
      }
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(x, y, Math.max(1.5, r * 0.28), 0, Math.PI * 2);
      c.fill();
    }

    // Zigzag crackling electric arcs
    if (spec.isZigzag) {
      c.strokeStyle = '#fef08a';
      c.lineWidth = Math.max(1, scale * 0.6);
      for (let k = 0; k < 3; k++) {
        const baseA = now * 0.01 + k * 2.1;
        const x1 = x + Math.cos(baseA) * r * 0.85;
        const y1 = y + Math.sin(baseA) * r * 0.85;
        const xm = x + Math.cos(baseA + 0.35) * r * 1.35;
        const ym = y + Math.sin(baseA + 0.35) * r * 1.35;
        const x2 = x + Math.cos(baseA + 0.7) * r * 1.15;
        const y2 = y + Math.sin(baseA + 0.7) * r * 1.15;
        c.beginPath();
        c.moveTo(x1, y1);
        c.lineTo(xm, ym);
        c.lineTo(x2, y2);
        c.stroke();
      }
    }

    // Frost crystalline snowflake & orbiting ice shards
    if (spec.isFrost) {
      c.strokeStyle = '#e0f2fe';
      c.lineWidth = Math.max(1, scale * 0.55);
      for (let k = 0; k < 3; k++) {
        const fa = now * 0.002 + (k * Math.PI) / 3;
        c.beginPath();
        c.moveTo(x - Math.cos(fa) * r * 0.85, y - Math.sin(fa) * r * 0.85);
        c.lineTo(x + Math.cos(fa) * r * 0.85, y + Math.sin(fa) * r * 0.85);
        c.stroke();
      }
      for (let k = 0; k < 4; k++) {
        const ia = -now * 0.004 + (k * Math.PI) / 2;
        const sz = Math.max(1.5, scale * 0.9);
        c.fillStyle = '#bae6fd';
        c.fillRect(Math.round(x + Math.cos(ia) * r * 1.4 - sz / 2), Math.round(y + Math.sin(ia) * r * 1.4 - sz / 2), Math.round(sz), Math.round(sz));
      }
    }

    // Cluster glowing fracture nodules
    if (spec.clusterCount > 0) {
      for (let k = 0; k < 4; k++) {
        const ca = now * 0.003 + (k * Math.PI) / 2;
        c.fillStyle = '#fef08a';
        c.beginPath();
        c.arc(x + Math.cos(ca) * r * 0.55, y + Math.sin(ca) * r * 0.55, Math.max(1.2, r * 0.22), 0, Math.PI * 2);
        c.fill();
      }
    }

    // Vampire / Shield-healing life cross & orbiting motes
    if (spec.healsShieldOnHit) {
      const cw = Math.max(1.5, r * 0.25);
      const cl = Math.max(3, r * 0.65);
      c.fillStyle = '#86efac';
      c.fillRect(Math.round(x - cl / 2), Math.round(y - cw / 2), Math.round(cl), Math.round(cw));
      c.fillRect(Math.round(x - cw / 2), Math.round(y - cl / 2), Math.round(cw), Math.round(cl));
      for (let k = 0; k < 3; k++) {
        const va = now * 0.004 + k * 2.1;
        c.fillStyle = '#fda4af';
        c.fillRect(Math.round(x + Math.cos(va) * r * 1.35 - 1), Math.round(y + Math.sin(va) * r * 1.35 - 1), Math.max(1.5, scale * 0.8), Math.max(1.5, scale * 0.8));
      }
    }

    // Piercing plasma spearhead tip
    if (spec.isPiercing) {
      const fx = Math.cos(ang);
      const fy = Math.sin(ang);
      const px = -fy;
      const py = fx;
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.moveTo(x + fx * r * 1.7, y + fy * r * 1.7);
      c.lineTo(x + px * r * 0.75, y + py * r * 0.75);
      c.lineTo(x - px * r * 0.75, y - py * r * 0.75);
      c.closePath();
      c.fill();
    }

    // Deflected indicator ring (golden glow for Co-op PASS ×1.35 balls!)
    if (o.passBoosted) {
      c.strokeStyle = '#fef08a';
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(x, y, r + 2.2 + Math.sin(now * 0.025) * 0.7, 0, Math.PI * 2);
      c.stroke();
    } else if (o.isDeflected) {
      c.strokeStyle = '#ffffff';
      c.lineWidth = 1;
      c.beginPath();
      c.arc(x, y, r + 1.2, 0, Math.PI * 2);
      c.stroke();
    }

    c.restore();
  }

  function drawCombat() {
    ctx.save();
    if (combat.shake > 0) {
      ctx.translate((Math.random() - 0.5) * combat.shake, (Math.random() - 0.5) * combat.shake);
    }

    drawStoneArena(ARENA, getBiomeForWave(combat.cfg.wave));

    // Draw Pickable Power-Up Orbs
    const puNow = performance.now();
    for (const pu of combat.powerups) {
      const pb = Math.round(Math.sin(puNow * 0.01 + pu.x) * 2);
      const px = Math.round(pu.x);
      const py = Math.round(pu.y + pb);
      ctx.fillStyle = pu.spec.color;
      ctx.globalAlpha = pu.life < 2.5 ? (Math.sin(puNow * 0.03) > 0 ? 0.9 : 0.25) : 0.28;
      ctx.beginPath(); ctx.arc(px, py, 9, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1.0;
      ctx.fillStyle = pu.spec.color;
      ctx.fillRect(px - 5, py - 5, 10, 10);
      ctx.fillStyle = pu.spec.accent;
      if (pu.id === 'damage_x2') {
        // Mini sword/flame emblem
        ctx.fillRect(px - 1, py - 4, 2, 7);
        ctx.fillRect(px - 3, py + 1, 6, 2);
      } else if (pu.id === 'speed_boost') {
        // Mini lightning bolt emblem
        ctx.fillRect(px - 1, py - 4, 3, 3);
        ctx.fillRect(px - 2, py - 1, 4, 2);
        ctx.fillRect(px - 1, py + 1, 2, 3);
      } else {
        // Mini shield cross emblem
        ctx.fillRect(px - 1, py - 3, 2, 6);
        ctx.fillRect(px - 3, py - 1, 6, 2);
      }
    }

    // Draw Skibidi Summons
    for (const s of combat.summons) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(Math.round(s.x - 4), Math.round(s.y - 3), 8, 7);
      ctx.fillStyle = '#f5a623';
      ctx.fillRect(Math.round(s.x - 2), Math.round(s.y - 6), 4, 4);
    }

    // Draw Enemies & Bosses as detailed pixel-art monsters (translucent during countdown)
    const animNow = performance.now();
    if (combat.waveCountdown > 0) ctx.globalAlpha = 0.55;
    for (const e of combat.enemies) {
      drawPixelMonster(e, getNearestPlayer(e.x, e.y) || combat.player, animNow);
    }
    ctx.globalAlpha = 1.0;

    // Draw Balls
    const now = performance.now();
    for (const b of combat.balls) {
      drawStyledBall(ctx, b.spec, b.x, b.y, b.radius, now, {
        vx: b.vx,
        vy: b.vy,
        isDeflected: b.isDeflected,
        fuseLeft: b.fuseLeft,
        boosted: b.boostTimer > 0,
        passBoosted: Boolean(b.passBoosted),
      });
    }

    // Draw Player(s) + Shield + Co-op Role Ring & Tag
    const p = combat.player;
    if (combat.isCoop) {
      ctx.save();
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 7, 9, 4, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    drawPixelKnight(p.x, p.y, p.aimAngle, Math.min(Math.PI, p.arcRad + combat.buffs.shieldArcBonusRad), p.shieldRadius, combat.shieldSpec, null, p.walkPhase, p.isMoving);
    if (combat.isCoop && combat.guest) {
      const g = combat.guest;
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(g.x, g.y + 7, 9, 4, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      drawPixelKnight(g.x, g.y, g.aimAngle, Math.min(Math.PI, g.arcRad + combat.buffs.shieldArcBonusRad), g.shieldRadius, combat.guestShieldSpec, '#1d4ed8', g.walkPhase, g.isMoving);

    }

    // Particles & Ball Shatter Rings
    for (const pt of combat.particles) {
      if (pt.kind === 'ring') {
        const prog = 1 - Math.max(0, pt.life / Math.max(0.01, pt.maxLife));
        const curR = pt.r + (pt.maxR - pt.r) * prog;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - prog);
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, curR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, pt.life / Math.max(0.01, pt.maxLife)));
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
        ctx.restore();
      }
    }

    ctx.restore();

    // Update crisp DOM HUD, countdown & floating text
    syncCombatDOM();
  }

  function renderPlayerPlateHtml(opts) {
    const leftPct = (opts.x / CANVAS_W) * 100;
    const topPct = ((opts.y - 22) / CANVAS_H) * 100;
    const underPct = ((opts.y + 20.5) / CANVAS_H) * 100;
    const dur = Math.max(0, Number((opts.dur || 0).toFixed(1)));
    const maxDur = Math.max(1, Number((opts.maxDur || 1).toFixed(1)));
    const pct = Math.max(0, Math.min(100, (dur / maxDur) * 100));
    const fillCls = (dur <= maxDur * 0.25 ? 'danger' : (opts.poisonTicks > 0 ? 'poison' : (opts.isSecond ? 'p2' : '')));

    const topBlock = opts.name
      ? `<div class="p-plate-top" style="left:${leftPct.toFixed(2)}%;top:${topPct.toFixed(2)}%;">
           <div class="p-plate-name" style="color:${opts.nameColor || '#fca5a5'};">${opts.name}</div>
         </div>`
      : '';

    const livesHtml = (typeof opts.lives === 'number' && opts.lives > 0)
      ? `<div class="p-plate-lives">❤ ${opts.lives}</div>`
      : '';

    // Slim micro-bar positioned cleanly BELOW the r=15 shield arc (never obscures shield at any angle!)
    const underBlock = `<div class="p-plate-under" style="left:${leftPct.toFixed(2)}%;top:${underPct.toFixed(2)}%;">
      <div class="p-plate-bar-wrap">
        <div class="p-plate-bar-fill ${fillCls}" style="width:${pct.toFixed(1)}%;"></div>
      </div>
      ${livesHtml}
    </div>`;

    return topBlock + underBlock;
  }

  function syncCombatDOM() {
    const mySt = (combat.isCoop && MP.role === 'guest' && combat.guestShieldState) ? combat.guestShieldState : combat.shieldState;
    const mySpec = (combat.isCoop && MP.role === 'guest' && combat.guestShieldSpec) ? combat.guestShieldSpec : combat.shieldSpec;
    const myPl = (combat.isCoop && MP.role === 'guest' && combat.guest) ? combat.guest : combat.player;
    const dur = Math.max(0, Number((mySt.durability || 0).toFixed(1)));
    const maxDur = Math.max(1, Number((mySt.maxDurability || 1).toFixed(1)));
    const pct = Math.max(0, Math.min(100, (dur / maxDur) * 100));

    document.getElementById('hud-left-title').textContent = `⚔ Волна ${combat.cfg.wave} / ${TOTAL_WAVES}`;
    document.getElementById('hud-left-sub').textContent = `${getBiomeForWave(combat.cfg.wave).name} • 🛡 ${mySpec.name}`;

    // Show crisp, readable Shield Durability bar + active status effects in the Top-Left HUD corner!
    const shWrap = document.getElementById('hud-shield-wrap');
    shWrap.classList.remove('hidden');
    document.getElementById('hud-dur-val').textContent = `${dur} / ${maxDur}`;
    const durBar = document.getElementById('hud-dur-bar');
    durBar.style.width = `${pct.toFixed(1)}%`;
    durBar.classList.toggle('danger', dur <= maxDur * 0.25);
    durBar.classList.toggle('poison', Boolean(mySt.poisonTicks > 0));

    const pills = [];
    const livesCount = combat.isCoop ? combat.teamLives : (myPl.extraLives || 0);
    if (livesCount > 0) pills.push(`<span class="hud-pill" style="color:#fef08a;">❤ ${livesCount}</span>`);
    if (mySt.poisonTicks > 0) pills.push(`<span class="hud-pill" style="color:#4ade80;">☠ Яд -${mySt.poisonTicks}</span>`);
    if (myPl.frostTimer > 0) pills.push(`<span class="hud-pill" style="color:#7dd3fc;">❄ Лёд</span>`);
    if (combat.buffs.damageTimer > 0) pills.push(`<span class="hud-pill" style="color:#fef08a;">🔥 ×2 ${Math.ceil(combat.buffs.damageTimer)}с</span>`);
    if (combat.buffs.speedTimer > 0) pills.push(`<span class="hud-pill" style="color:#7dd3fc;">⚡ ${Math.ceil(combat.buffs.speedTimer)}с</span>`);
    if (combat.buffs.shieldTimer > 0) pills.push(`<span class="hud-pill" style="color:#6ee7b7;">🛡 +30° ${Math.ceil(combat.buffs.shieldTimer)}с</span>`);
    if (mySpec.summonIntervalSec > 0 && combat.summonTimer > 0) pills.push(`<span class="hud-pill" style="color:#f8fafc;">🚽 ${Math.ceil(combat.summonTimer)}с</span>`);
    document.getElementById('hud-status-pills').innerHTML = pills.join('');

    const plates = [];
    const p1 = combat.player;
    plates.push(renderPlayerPlateHtml({
      x: p1.x,
      y: p1.y,
      name: combat.isCoop ? MP.getHostName() : '',
      nameColor: '#fca5a5',
      isSecond: false,
      dur: combat.shieldState.durability,
      maxDur: combat.shieldState.maxDurability,
      poisonTicks: combat.shieldState.poisonTicks,
      frostActive: p1.frostTimer > 0,
      dmgTimer: combat.buffs.damageTimer,
      spdTimer: combat.buffs.speedTimer,
      shTimer: combat.buffs.shieldTimer,
      summonSec: combat.shieldSpec.summonIntervalSec > 0 ? Math.ceil(combat.summonTimer) : 0,
      lives: combat.isCoop ? combat.teamLives : (p1.extraLives || 0),
    }));

    if (combat.isCoop && combat.guest && combat.guestShieldState) {
      const g1 = combat.guest;
      plates.push(renderPlayerPlateHtml({
        x: g1.x,
        y: g1.y,
        name: MP.getGuestName(),
        nameColor: '#7dd3fc',
        isSecond: true,
        dur: combat.guestShieldState.durability,
        maxDur: combat.guestShieldState.maxDurability,
        poisonTicks: combat.guestShieldState.poisonTicks,
        frostActive: g1.frostTimer > 0,
        dmgTimer: combat.buffs.damageTimer,
        spdTimer: combat.buffs.speedTimer,
        shTimer: combat.buffs.shieldTimer,
        summonSec: 0,
        lives: combat.teamLives,
      }));
      updateOnlineTopBar('Кооператив', 0, 0, false, null);
    } else {
      uiMpTopBar.classList.add('hidden');
    }
    uiPlayerPlates.innerHTML = plates.join('');

    const boss = combat.enemies.find((e) => e.isBoss) || combat.enemies.find((e) => e.isElite);
    const bossWrap = document.getElementById('hud-boss-wrap');
    bossWrap.classList.toggle('with-mp-bar', Boolean(combat.isCoop));
    if (boss) {
      bossWrap.classList.remove('hidden');
      document.getElementById('hud-boss-name').textContent = (boss.isBoss ? '💀 ' : '★ ') + boss.name;
      document.getElementById('hud-boss-hp').textContent = `${Math.max(0, Number(boss.hp.toFixed(1)))} / ${boss.maxHp}`;
      const bar = document.getElementById('hud-boss-bar');
      bar.style.width = `${Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100))}%`;
      bar.classList.toggle('boss', Boolean(boss.isBoss));
      bar.style.background = '';
      document.getElementById('hud-boss-phase').textContent = boss.isQueen
        ? `Фаза ${getQueenPhase(boss.hp, boss.maxHp)} из 3`
        : (boss.isElite ? 'Элитный враг (дроп усиления)' : '');
    } else {
      bossWrap.classList.add('hidden');
    }

    document.getElementById('hud-coins').textContent = `🪙 ${save.coins}`;
    document.getElementById('hud-right-stats').innerHTML = `
      <span class="hud-chip" style="color:#ff8a93;">👾 ${combat.enemies.length}</span>
      <span class="hud-chip" style="color:#7dd3fc;">🛡 ${save.stats.deflects}</span>
    `;
    const locked = document.pointerLockElement === canvas;
    document.getElementById('hud-controls').innerHTML = `
      <span class="hud-kbd">WASD</span><span>ходьба</span>
      <span class="hud-sep">•</span>
      <span class="hud-kbd">Мышь</span><span>щит</span>
      <span class="hud-sep">•</span>
      <span class="hud-kbd">ESC</span><span>${combat.isCoop ? 'меню' : 'пауза'}</span>
      <span class="hud-sep">•</span>
      <span style="font-weight:800;color:${locked ? '#34d399' : '#ffc966'};">${locked ? '● мышь' : '○ клик'}</span>
    `;

    // Crisp Countdown Banner
    if (combat.status === 'playing' && combat.waveCountdown > 0) {
      uiCountdown.classList.remove('hidden');
      document.getElementById('cd-wave').textContent = `ВОЛНА ${combat.cfg.wave}`;
      document.getElementById('cd-num').textContent = String(Math.ceil(combat.waveCountdown));
      document.getElementById('cd-hint').textContent = 'Приготовься!';
    } else if (combat.status === 'playing' && combat.goBannerTimer > 0) {
      uiCountdown.classList.remove('hidden');
      document.getElementById('cd-wave').textContent = `ВОЛНА ${combat.cfg.wave}`;
      document.getElementById('cd-num').textContent = 'В БОЙ!';
      document.getElementById('cd-hint').textContent = '';
    } else {
      uiCountdown.classList.add('hidden');
    }

    // Crisp Floating Popups
    if (combat.floatingTexts.length === 0) {
      if (uiFloatLayer.childElementCount > 0) uiFloatLayer.innerHTML = '';
    } else {
      uiFloatLayer.innerHTML = combat.floatingTexts.map((ft) => {
        const leftPct = (ft.x / CANVAS_W) * 100;
        const topPct = (ft.y / CANVAS_H) * 100;
        return `<div class="float-pop" style="left:${leftPct.toFixed(2)}%;top:${topPct.toFixed(2)}%;color:${ft.color};">${ft.text}</div>`;
      }).join('');
    }
  }

  function drawMinigame() {
    drawStoneArena(minigame.arena, minigame.gameId === 'tennis' ? BIOMES[3] : BIOMES[4]);
    const a = minigame.arena;
    const midX = minigame.midX;

    // Center net / divider
    ctx.strokeStyle = minigame.gameId === 'tennis' ? '#e2e8f0' : 'rgba(245, 166, 35, 0.45)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(midX, a.top);
    ctx.lineTo(midX, a.bottom);
    ctx.stroke();
    ctx.setLineDash([]);

    const p1 = minigame.player;
    const p2 = minigame.opponent;
    const b = minigame.ball;

    const arcSpec1 = { color: minigame.gameId === 'tennis' ? '#38bdf8' : '#f5a623', trim: '#ffffff', slowAuraRadius: 0 };
    const arcSpec2 = { color: '#e84855', trim: '#ffb3b9', slowAuraRadius: 0 };
    drawPixelKnight(p1.x, p1.y, p1.angle, Math.PI * 0.62, 14, arcSpec1, '#3b82f6', p1.walkPhase, p1.isMoving);
    drawPixelKnight(p2.x, p2.y, p2.angle, Math.PI * 0.58, 14, arcSpec2, '#ef4444', p2.walkPhase, p2.isMoving);

    // Ball (Hot Potato with accelerating danger blink OR Tennis Ball + Scoreboard)
    if (minigame.gameId === 'hot_potato') {
      const pr = Math.max(0, Math.min(1, minigame.progress || 0));
      const blinkOn = Math.sin(minigame.blinkPhase || 0) > 0;
      const jitter = pr > 0.7 ? (Math.random() - 0.5) * 2.2 * pr : 0;
      const bx = b.x + jitter;
      const by = b.y + jitter;
      // Expanding red danger aura as detonation approaches
      if (pr > 0.3) {
        ctx.save();
        ctx.fillStyle = blinkOn ? `rgba(239, 68, 68, ${(0.18 + pr * 0.38).toFixed(2)})` : `rgba(249, 115, 22, ${(0.08 + pr * 0.14).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(bx, by, b.r + 3 + pr * 7 + (blinkOn ? 2 : 0), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = blinkOn ? (pr > 0.75 ? '#ffffff' : '#ff3b30') : (pr > 0.5 ? '#dc2626' : '#b45309');
      ctx.beginPath(); ctx.arc(bx, by, b.r + (blinkOn && pr > 0.65 ? 1 : 0), 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = blinkOn ? '#fef08a' : '#7c2d12';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = blinkOn ? '#ffffff' : '#fef08a';
      ctx.fillRect(Math.round(bx - 1), Math.round(by - b.r - 3), 2, 3);
    } else {
      // Tennis scoreboard at top center of the court
      ctx.save();
      ctx.font = 'bold 12px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(String(minigame.playerScore || 0), midX - 18, a.top + 16);
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(':', midX, a.top + 15);
      ctx.fillStyle = '#ff8a93';
      ctx.fillText(String(minigame.opponentScore || 0), midX + 18, a.top + 16);
      ctx.restore();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
    }

    for (const pt of minigame.particles) {
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }

    // Crisp DOM HUD for minigames
    document.getElementById('hud-left-title').textContent = minigame.gameId === 'hot_potato' ? 'Горячая картошка' : 'Теннис';
    const diffNames = { easy: 'Лёгкий бот', medium: 'Средний бот', hard: 'Сложный бот', local2p: '2 игрока (1 ПК)' };
    if (minigame.opponentType === 'net') {
      document.getElementById('hud-left-sub').textContent = 'Онлайн-дуэль • Рейтинг';
      ctx.save();
      ctx.font = 'bold 6px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#93c5fd';
      ctx.fillText(MP.getHostName(), Math.round(p1.x), Math.round(p1.y - 16));
      ctx.fillStyle = '#fca5a5';
      ctx.fillText(MP.getGuestName(), Math.round(p2.x), Math.round(p2.y - 16));
      ctx.restore();
      const oppName = MP.role === 'guest' ? MP.getHostName() : MP.getGuestName();
      const tag = MP.transportKind === 'bc' ? 'Локальный тест — без рейтинга' : 'Рейтинговый';
      updateOnlineTopBar(oppName, 0, 0, false, tag);
    } else {
      document.getElementById('hud-left-sub').textContent = diffNames[minigame.difficulty] || 'Матч';
      uiMpTopBar.classList.add('hidden');
    }
    document.getElementById('hud-shield-wrap').classList.add('hidden');
    document.getElementById('hud-status-pills').innerHTML = '';
    document.getElementById('hud-boss-wrap').classList.add('hidden');
    document.getElementById('hud-coins').textContent = `🪙 ${save.coins}`;
    document.getElementById('hud-right-stats').innerHTML = minigame.gameId === 'tennis'
      ? `<span class="hud-chip" style="color:#ffc966;">${minigame.playerScore || 0} : ${minigame.opponentScore || 0}</span><span class="hud-chip" style="color:#7dd3fc;">🎾 ${minigame.rallyCount}</span>`
      : `<span class="hud-chip" style="color:#fca5a5;">🥔 Горячо!</span>`;
    document.getElementById('hud-controls').innerHTML = `
      <span class="hud-kbd">WASD</span><span>+ Мышь</span>
      ${minigame.opponentType === 'local2p' ? '<span class="hud-sep">•</span><span class="hud-kbd">↑↓←→</span><span>Игрок 2</span>' : ''}
      <span class="hud-sep">•</span>
      <span class="hud-kbd">ESC</span><span>выход</span>
    `;
  }

  function drawMenuBackground(dt) {
    menuAnimTime += dt;
    const sh = getShieldSpec(save.equippedShield) || getShieldSpec('basic');

    // Helper for crisp integer pixel rects & polygons
    const pxRect = (x, y, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };
    const pxPoly = (pts, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(Math.round(pts[0][0]), Math.round(pts[0][1]));
      for (let i = 1; i < pts.length; i++) ctx.lineTo(Math.round(pts[i][0]), Math.round(pts[i][1]));
      ctx.closePath();
      ctx.fill();
    };

    // 1. Minimalist dark atmospheric void
    pxRect(0, 0, CANVAS_W, CANVAS_H, '#080a0f');

    // Warm rim-light halo behind the hero (center-right)
    const hx = 316;
    const floorY = 250;
    const breathe = Math.round(Math.sin(menuAnimTime * 1.9) * 1.5);
    const capeSway = Math.sin(menuAnimTime * 2.3) * 4;
    const plumeSway = Math.round(Math.sin(menuAnimTime * 3.1) * 2.5);
    const flicker = 0.92 + Math.sin(menuAnimTime * 7.3) * 0.05 + Math.sin(menuAnimTime * 13.1) * 0.03;

    const halo = ctx.createRadialGradient(hx + 6, 128, 16, hx + 6, 128, 168);
    halo.addColorStop(0, `rgba(245, 166, 35, ${(0.24 * flicker).toFixed(3)})`);
    halo.addColorStop(0.45, `rgba(180, 83, 9, ${(0.11 * flicker).toFixed(3)})`);
    halo.addColorStop(0.8, 'rgba(15, 23, 42, 0.06)');
    halo.addColorStop(1, 'rgba(8, 10, 15, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle stone floor plane
    pxRect(0, floorY, CANVAS_W, CANVAS_H - floorY, '#11151e');
    pxRect(0, floorY, CANVAS_W, 2, '#1f2737');
    pxRect(180, floorY + 2, 260, 1, '#2e394f');
    // Faint stone cracks
    pxRect(245, floorY + 6, 38, 1, '#0a0d14');
    pxRect(355, floorY + 10, 52, 1, '#0a0d14');

    // Back-layer embers
    for (let i = 0; i < 16; i++) {
      const ex = (150 + ((i * 53 + menuAnimTime * (7 + (i % 4) * 3)) % (CANVAS_W - 140)));
      const ey = (floorY - ((menuAnimTime * (12 + (i % 5) * 4) + i * 31) % (floorY - 12)));
      const sz = i % 3 === 0 ? 2 : 1;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(245, 166, 35, 0.42)' : 'rgba(254, 240, 138, 0.28)';
      ctx.fillRect(Math.round(ex), Math.round(ey), sz, sz);
    }

    // Ground contact shadow under boots
    pxPoly([
      [hx - 54, floorY + 4], [hx + 52, floorY + 4],
      [hx + 42, floorY + 9], [hx - 44, floorY + 9],
    ], 'rgba(0, 0, 0, 0.65)');
    pxRect(hx - 38, floorY + 1, 76, 4, 'rgba(0, 0, 0, 0.5)');

    // 2. BILLOWING CRIMSON CAPE (realistic draped folds behind knight)
    const capeTopY = 74 + breathe;
    pxPoly([
      [hx - 34, capeTopY],
      [hx + 28, capeTopY],
      [hx + 46 + capeSway * 0.7, floorY - 12],
      [hx + 22 + capeSway, floorY - 4],
      [hx - 14 + capeSway * 0.8, floorY - 8],
      [hx - 52 + capeSway * 1.15, floorY - 5],
      [hx - 62 + capeSway * 0.9, floorY - 18],
    ], '#450a0a');
    // Mid-tone crimson folds
    pxPoly([
      [hx - 30, capeTopY + 4],
      [hx + 22, capeTopY + 4],
      [hx + 34 + capeSway * 0.65, floorY - 14],
      [hx + 10 + capeSway * 0.85, floorY - 8],
      [hx - 24 + capeSway * 0.95, floorY - 11],
      [hx - 48 + capeSway * 1.05, floorY - 14],
    ], '#7f1d1d');
    // Lit fold ridges
    pxPoly([
      [hx - 24, capeTopY + 8],
      [hx - 14, capeTopY + 8],
      [hx - 28 + capeSway * 0.9, floorY - 16],
      [hx - 38 + capeSway * 0.95, floorY - 18],
    ], '#991b1b');
    pxPoly([
      [hx + 8, capeTopY + 12],
      [hx + 18, capeTopY + 12],
      [hx + 28 + capeSway * 0.6, floorY - 18],
      [hx + 16 + capeSway * 0.65, floorY - 16],
    ], '#b91c1c');
    // Gold-trimmed cape hem
    pxPoly([
      [hx - 54 + capeSway * 1.05, floorY - 11],
      [hx - 14 + capeSway * 0.85, floorY - 11],
      [hx + 22 + capeSway * 0.9, floorY - 7],
      [hx + 22 + capeSway * 0.9, floorY - 4],
      [hx - 14 + capeSway * 0.85, floorY - 8],
      [hx - 52 + capeSway * 1.1, floorY - 8],
    ], '#92400e');

    // 3. LEGS, ARMORED GREAVES & SABATONS (planted firmly on floorY)
    // Left leg (slightly forward, heroic stance)
    // Thigh cuisse
    pxPoly([[hx - 26, 152 + breathe], [hx - 7, 152 + breathe], [hx - 11, 192], [hx - 29, 192]], '#1e293b');
    pxPoly([[hx - 24, 154 + breathe], [hx - 11, 154 + breathe], [hx - 14, 190], [hx - 26, 190]], '#334155');
    pxRect(hx - 22, 158 + breathe, 4, 28, '#64748b');
    // Knee poleyn
    pxPoly([[hx - 31, 188], [hx - 9, 188], [hx - 11, 200], [hx - 29, 200]], '#475569');
    pxRect(hx - 27, 190, 14, 4, '#94a3b8');
    pxRect(hx - 24, 191, 6, 2, '#e2e8f0');
    // Shin greave
    pxPoly([[hx - 29, 200], [hx - 12, 200], [hx - 15, 238], [hx - 31, 238]], '#334155');
    pxPoly([[hx - 26, 201], [hx - 16, 201], [hx - 18, 236], [hx - 28, 236]], '#64748b');
    pxRect(hx - 24, 203, 3, 32, '#cbd5e1');
    // Left sabaton (armored boot)
    pxPoly([[hx - 34, 237], [hx - 13, 237], [hx - 12, floorY + 2], [hx - 40, floorY + 2], [hx - 38, 243]], '#1e293b');
    pxRect(hx - 35, 240, 18, 4, '#475569');
    pxRect(hx - 34, 240, 10, 2, '#94a3b8');
    pxRect(hx - 40, floorY, 28, 2, '#0f172a');

    // Right leg (braced back behind shield)
    pxPoly([[hx + 5, 152 + breathe], [hx + 24, 152 + breathe], [hx + 28, 192], [hx + 9, 192]], '#1e293b');
    pxPoly([[hx + 8, 154 + breathe], [hx + 21, 154 + breathe], [hx + 24, 190], [hx + 11, 190]], '#334155');
    // Knee poleyn
    pxPoly([[hx + 8, 188], [hx + 30, 188], [hx + 28, 200], [hx + 10, 200]], '#475569');
    pxRect(hx + 12, 190, 14, 4, '#94a3b8');
    // Shin greave
    pxPoly([[hx + 10, 200], [hx + 28, 200], [hx + 31, 238], [hx + 13, 238]], '#1e293b');
    pxPoly([[hx + 14, 201], [hx + 25, 201], [hx + 27, 236], [hx + 16, 236]], '#475569');
    pxRect(hx + 22, 203, 3, 32, '#f59e0b'); // Warm rim light on right greave
    // Right sabaton
    pxPoly([[hx + 12, 237], [hx + 33, 237], [hx + 39, 243], [hx + 41, floorY + 2], [hx + 11, floorY + 2]], '#1e293b');
    pxRect(hx + 15, 240, 19, 4, '#475569');
    pxRect(hx + 27, 240, 8, 2, '#fbbf24');
    pxRect(hx + 11, floorY, 30, 2, '#0f172a');

    // 4. TORSO, BREASTPLATE, TASSETS & BELT
    const ty = 74 + breathe;
    // Chainmail under-skirt + armored tassets
    pxPoly([[hx - 27, ty + 62], [hx + 25, ty + 62], [hx + 29, ty + 84], [hx - 30, ty + 84]], '#1e293b');
    for (let tx = -24; tx <= 20; tx += 4) {
      pxRect(hx + tx, ty + 66, 2, 14, '#334155');
    }
    // Center royal tabard strip
    pxPoly([[hx - 8, ty + 62], [hx + 6, ty + 62], [hx + 8, ty + 96], [hx - 1, ty + 104], [hx - 10, ty + 96]], '#7f1d1d');
    pxRect(hx - 6, ty + 64, 10, 32, '#991b1b');
    pxRect(hx - 2, ty + 66, 2, 34, '#f5a623');

    // Layered cuirass (sculpted dark steel chestplate)
    pxPoly([
      [hx - 31, ty], [hx + 29, ty],
      [hx + 24, ty + 54], [hx - 25, ty + 54],
    ], '#1e293b');
    // Chest plate midtone
    pxPoly([
      [hx - 27, ty + 3], [hx + 25, ty + 3],
      [hx + 20, ty + 48], [hx - 21, ty + 48],
    ], '#475569');
    // Upper pectoral armor ridge + specular
    pxPoly([
      [hx - 24, ty + 6], [hx + 22, ty + 6],
      [hx + 18, ty + 28], [hx - 1, ty + 34], [hx - 20, ty + 28],
    ], '#64748b');
    pxPoly([
      [hx - 20, ty + 8], [hx - 2, ty + 8],
      [hx - 2, ty + 24], [hx - 16, ty + 20],
    ], '#94a3b8');
    pxRect(hx - 18, ty + 10, 12, 4, '#cbd5e1');
    // Warm rim light on right chest
    pxPoly([
      [hx + 14, ty + 6], [hx + 24, ty + 6],
      [hx + 21, ty + 36], [hx + 15, ty + 34],
    ], '#b45309');
    pxRect(hx + 22, ty + 8, 2, 26, '#fbbf24');
    // Center breastplate keel line
    pxRect(hx - 1, ty + 6, 2, 44, '#1e293b');
    // Gold filigree chest trim
    pxRect(hx - 22, ty + 3, 42, 2, '#d97706');
    pxRect(hx - 18, ty + 4, 34, 1, '#fde68a');

    // Gorget (neck armor)
    pxPoly([[hx - 16, ty - 6], [hx + 14, ty - 6], [hx + 18, ty + 5], [hx - 20, ty + 5]], '#334155');
    pxRect(hx - 14, ty - 4, 26, 4, '#94a3b8');
    pxRect(hx - 10, ty - 3, 14, 2, '#e2e8f0');

    // Leather & steel war belt + ornate gold buckle
    pxRect(hx - 26, ty + 52, 50, 11, '#18120e');
    pxRect(hx - 25, ty + 53, 48, 2, '#451a03');
    pxRect(hx - 8, ty + 50, 15, 14, '#b45309');
    pxRect(hx - 6, ty + 52, 11, 10, '#f5a623');
    pxRect(hx - 3, ty + 54, 5, 6, '#1e293b');
    pxRect(hx - 5, ty + 52, 4, 2, '#fef08a');

    // 5. LEFT ARM (GAUNTLETED, RESTING READY AT SIDE) & PAULDRONS
    // Left layered pauldron
    pxPoly([
      [hx - 46, ty + 4], [hx - 25, ty - 4],
      [hx - 20, ty + 22], [hx - 48, ty + 24],
    ], '#1e293b');
    pxPoly([
      [hx - 44, ty + 6], [hx - 26, ty - 1],
      [hx - 23, ty + 18], [hx - 45, ty + 20],
    ], '#64748b');
    pxPoly([[hx - 41, ty + 6], [hx - 27, ty + 1], [hx - 26, ty + 9], [hx - 42, ty + 12]], '#cbd5e1');
    pxRect(hx - 45, ty + 17, 22, 2, '#d97706');
    // Left rerebrace, vambrace & gauntlet
    pxPoly([[hx - 44, ty + 23], [hx - 28, ty + 23], [hx - 30, ty + 54], [hx - 45, ty + 54]], '#334155');
    pxRect(hx - 42, ty + 25, 6, 26, '#64748b');
    pxRect(hx - 41, ty + 26, 2, 22, '#cbd5e1');
    // Left gauntlet fist
    pxRect(hx - 45, ty + 52, 16, 15, '#475569');
    pxRect(hx - 44, ty + 53, 12, 5, '#94a3b8');
    pxRect(hx - 43, ty + 61, 12, 4, '#1e293b');

    // Right layered pauldron (catching warm torchlight)
    pxPoly([
      [hx + 23, ty - 4], [hx + 45, ty + 4],
      [hx + 47, ty + 24], [hx + 19, ty + 22],
    ], '#1e293b');
    pxPoly([
      [hx + 24, ty - 1], [hx + 43, ty + 6],
      [hx + 44, ty + 20], [hx + 22, ty + 18],
    ], '#64748b');
    pxPoly([[hx + 32, ty + 3], [hx + 43, ty + 6], [hx + 44, ty + 16], [hx + 35, ty + 14]], '#f59e0b');
    pxRect(hx + 41, ty + 7, 2, 10, '#fef08a');
    pxRect(hx + 22, ty + 17, 22, 2, '#d97706');

    // 6. DETAILED VISORED KNIGHT HELMET & FLOWING PLUME
    const hy = 30 + breathe;
    // Flowing crimson horsehair plume behind helmet
    pxPoly([
      [hx - 6, hy - 14], [hx + 6, hy - 14],
      [hx + 16 + plumeSway, hy + 8], [hx + 24 + plumeSway * 1.4, hy + 26],
      [hx + 12 + plumeSway, hy + 28], [hx + 2 + plumeSway * 0.5, hy + 4],
    ], '#7f1d1d');
    pxPoly([
      [hx - 4, hy - 12], [hx + 4, hy - 12],
      [hx + 12 + plumeSway, hy + 8], [hx + 18 + plumeSway * 1.3, hy + 22],
      [hx + 10 + plumeSway * 0.8, hy + 20], [hx + 1, hy + 2],
    ], '#dc2626');
    pxPoly([
      [hx - 2, hy - 10], [hx + 3, hy - 10],
      [hx + 9 + plumeSway * 0.8, hy + 6], [hx + 5 + plumeSway * 0.6, hy + 8],
    ], '#f87171');

    // Helmet dome & silhouette
    pxPoly([
      [hx - 14, hy + 2], [hx - 7, hy - 7], [hx + 6, hy - 7], [hx + 13, hy + 2],
      [hx + 15, hy + 24], [hx + 10, hy + 38], [hx - 1, hy + 42], [hx - 12, hy + 38], [hx - 16, hy + 24],
    ], '#1e293b');
    // Steel shading left-to-right
    pxPoly([
      [hx - 12, hy + 3], [hx - 6, hy - 5], [hx + 5, hy - 5], [hx + 11, hy + 3],
      [hx + 13, hy + 23], [hx + 8, hy + 35], [hx - 1, hy + 39], [hx - 10, hy + 35], [hx - 14, hy + 23],
    ], '#475569');
    // Bright specular crown & cheek highlight
    pxPoly([
      [hx - 10, hy + 4], [hx - 5, hy - 4], [hx, hy - 4], [hx - 1, hy + 12], [hx - 12, hy + 12],
    ], '#94a3b8');
    pxRect(hx - 8, hy - 2, 5, 11, '#e2e8f0');
    // Warm amber rim highlight on right helmet edge
    pxPoly([
      [hx + 7, hy - 3], [hx + 12, hy + 3], [hx + 13, hy + 24], [hx + 9, hy + 34], [hx + 7, hy + 24],
    ], '#d97706');
    pxRect(hx + 11, hy + 4, 2, 18, '#fde68a');

    // Sculpted center helmet ridge
    pxRect(hx - 1, hy - 6, 2, 44, '#cbd5e1');
    pxRect(hx + 1, hy - 6, 1, 44, '#1e293b');

    // Visor slit + glowing amber eyes
    pxPoly([
      [hx - 12, hy + 13], [hx - 1, hy + 16], [hx + 11, hy + 13],
      [hx + 11, hy + 20], [hx - 1, hy + 22], [hx - 12, hy + 20],
    ], '#05070c');
    // Soft eye glow
    pxRect(hx - 10, hy + 15, 7, 4, 'rgba(245, 166, 35, 0.35)');
    pxRect(hx + 2, hy + 15, 7, 4, 'rgba(245, 166, 35, 0.35)');
    // Sharp amber eyes
    pxRect(hx - 8, hy + 16, 4, 2, '#ffc966');
    pxRect(hx - 7, hy + 16, 2, 2, '#ffffff');
    pxRect(hx + 4, hy + 16, 4, 2, '#ffc966');
    pxRect(hx + 5, hy + 16, 2, 2, '#ffffff');

    // Bevor breathing slits on faceplate
    for (let row = 0; row < 3; row++) {
      pxRect(hx - 9, hy + 25 + row * 4, 5, 2, '#0f172a');
      pxRect(hx + 3, hy + 25 + row * 4, 5, 2, '#0f172a');
    }

    // 7. MASSIVE DETAILED EQUIPPED SHIELD (held heroically on right/front)
    const sx = hx + 36;
    const sy = 148 + breathe;
    const sw = 36; // half-width -> 72px wide
    const shTop = 52; // top half
    const shBot = 58; // pointed bottom

    // Drop shadow cast by shield onto knight
    pxPoly([
      [sx - sw - 4, sy - shTop + 4], [sx + 8, sy - shTop + 4],
      [sx + 8, sy + shBot - 6], [sx - sw + 4, sy + 24],
    ], 'rgba(0, 0, 0, 0.42)');

    // Outer dark steel outline
    pxPoly([
      [sx - sw, sy - shTop], [sx + sw, sy - shTop],
      [sx + sw - 2, sy + 16], [sx + 18, sy + 42], [sx, sy + shBot],
      [sx - 18, sy + 42], [sx - sw + 2, sy + 16],
    ], '#0b0e14');

    // Beveled metallic rim (sh.trim)
    pxPoly([
      [sx - sw + 2, sy - shTop + 2], [sx + sw - 2, sy - shTop + 2],
      [sx + sw - 4, sy + 15], [sx + 16, sy + 40], [sx, sy + shBot - 3],
      [sx - 16, sy + 40], [sx - sw + 4, sy + 15],
    ], sh.trim);

    // Inner recessed shield face (sh.color)
    pxPoly([
      [sx - sw + 7, sy - shTop + 7], [sx + sw - 7, sy - shTop + 7],
      [sx + sw - 9, sy + 13], [sx + 13, sy + 35], [sx, sy + shBot - 9],
      [sx - 13, sy + 35], [sx - sw + 9, sy + 13],
    ], sh.color);

    // Vertical split shading on shield face (left lighter, right deeper shadow)
    pxPoly([
      [sx, sy - shTop + 7], [sx + sw - 7, sy - shTop + 7],
      [sx + sw - 9, sy + 13], [sx + 13, sy + 35], [sx, sy + shBot - 9],
    ], 'rgba(0, 0, 0, 0.24)');

    // Diagonal metallic sheen across upper-left of shield
    pxPoly([
      [sx - sw + 9, sy - shTop + 9], [sx - 4, sy - shTop + 9],
      [sx - sw + 9, sy - 6],
    ], 'rgba(255, 255, 255, 0.16)');

    // Battle scratches / combat nicks on the shield face
    pxRect(sx - 18, sy - 22, 10, 1, 'rgba(255,255,255,0.45)');
    pxRect(sx - 17, sy - 21, 9, 1, 'rgba(0,0,0,0.5)');
    pxRect(sx + 8, sy + 6, 11, 1, 'rgba(255,255,255,0.35)');
    pxRect(sx + 9, sy + 7, 10, 1, 'rgba(0,0,0,0.45)');

    // Ornate central shield crest / cross boss
    pxRect(sx - 4, sy - 30, 8, 56, sh.trim);
    pxRect(sx - 20, sy - 8, 40, 8, sh.trim);
    pxRect(sx - 7, sy - 11, 14, 14, '#0f172a');
    pxRect(sx - 5, sy - 9, 10, 10, sh.trim);
    pxRect(sx - 3, sy - 7, 6, 6, '#ffffff');
    pxRect(sx - 2, sy - 6, 3, 3, '#fef08a');

    // Steel rivets along the top and sides of the shield rim
    const rivets = [
      [-sw + 5, -shTop + 5], [-16, -shTop + 5], [0, -shTop + 5], [16, -shTop + 5], [sw - 5, -shTop + 5],
      [-sw + 6, -18], [sw - 6, -18], [-sw + 7, 10], [sw - 7, 10], [-14, 36], [14, 36], [0, shBot - 6],
    ];
    for (const [rx, ry] of rivets) {
      pxRect(sx + rx - 1, sy + ry - 1, 2, 2, '#0f172a');
      pxRect(sx + rx - 1, sy + ry - 1, 1, 1, '#ffffff');
    }

    // Warm golden edge highlight on right rim of shield
    pxRect(sx + sw - 4, sy - shTop + 4, 2, 60, 'rgba(254, 240, 138, 0.55)');

    // Foreground drifting embers passing in front of the knight
    for (let i = 0; i < 6; i++) {
      const fx = (210 + ((i * 71 + menuAnimTime * (15 + i * 3)) % 250));
      const fy = (CANVAS_H - ((menuAnimTime * (20 + i * 4) + i * 43) % CANVAS_H));
      ctx.fillStyle = 'rgba(255, 201, 102, 0.55)';
      ctx.fillRect(Math.round(fx), Math.round(fy), 2, 2);
    }
  }

  // --- Main Animation Loop ---
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTime) / 1000 || 0.016);
    lastTime = ts;

    updateDialogueReveal(dt);
    if (activeDialogue) drawDialoguePortrait(activeDialogue.theme || 'herald', ts);

    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) toastEl.classList.add('hidden');
    }

    MP.tickNetwork(dt);

    const shouldHideCursor =
      (screen === 'combat' && combat && combat.status === 'playing' && !paused) ||
      (screen === 'minigame' && minigame && !minigame.winner && !paused) ||
      (screen === 'pvp_duel' && pvpDuel && !pvpDuel.winner && !paused);
    canvas.classList.toggle('hide-cursor', Boolean(shouldHideCursor));

    if (screen === 'combat' && combat) {
      if (!paused) updateCombat(dt);
      drawCombat();
    } else if (screen === 'minigame' && minigame) {
      if (!paused) updateMinigame(dt);
      drawMinigame();
    } else if (screen === 'pvp_duel' && pvpDuel) {
      if (!paused) updatePvpDuel(dt);
      drawPvpDuel();
    } else {
      drawMenuBackground(dt);
      if (screen === 'bestiary') renderBestiaryPreview(ts);
      if (screen === 'upgrade' && upgradeTab === 'shield') renderUpgradeShieldPreview(ts);
    }

    rafId = requestAnimationFrame(loop);
  }

  // --- Input Listeners (Pure mouse-delta shield control with lowered sensitivity) ---
  function updateMouseFromEvent(ev) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_W / Math.max(1, rect.width);
    const scaleY = CANVAS_H / Math.max(1, rect.height);
    mouse.x = (ev.clientX - rect.left) * scaleX;
    mouse.y = (ev.clientY - rect.top) * scaleY;

    let dx = 0;
    let dy = 0;
    if (typeof ev.movementX === 'number' && typeof ev.movementY === 'number' && (ev.movementX !== 0 || ev.movementY !== 0)) {
      dx = ev.movementX * scaleX;
      dy = ev.movementY * scaleY;
    } else if (mouse.lastClientX !== null && mouse.lastClientY !== null) {
      dx = (ev.clientX - mouse.lastClientX) * scaleX;
      dy = (ev.clientY - mouse.lastClientY) * scaleY;
    }
    mouse.lastClientX = ev.clientX;
    mouse.lastClientY = ev.clientY;

    if (dx !== 0 || dy !== 0) {
      mouse.aimDx += dx * mouseSens;
      mouse.aimDy += dy * mouseSens;
      const dist = Math.hypot(mouse.aimDx, mouse.aimDy);
      const maxR = 18;
      if (dist > maxR) {
        mouse.aimDx = (mouse.aimDx / dist) * maxR;
        mouse.aimDy = (mouse.aimDy / dist) * maxR;
      }
    }
  }

  window.addEventListener('mousemove', updateMouseFromEvent);
  canvas.addEventListener('mousedown', () => {
    SFX.unlock();
    mouse.down = true;
    const mpEscOpen = !uiMpEsc.classList.contains('hidden');
    const activePlay = !mpEscOpen && (
      (screen === 'combat' && combat && combat.status === 'playing' && !paused && !combat.reconnectPaused) ||
      (screen === 'minigame' && minigame && !minigame.winner && !paused) ||
      (screen === 'pvp_duel' && pvpDuel && !pvpDuel.winner && !paused)
    );
    if (activePlay) lockMouseInGame();
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });

  window.addEventListener('keydown', (ev) => {
    keys[ev.code] = true;
    if (ev.code === 'Space' && activeDialogue) {
      ev.preventDefault();
      advanceDialogue();
      return;
    }
    if (ev.code === 'Escape') {
      const isOnlinePlay =
        (screen === 'combat' && combat && combat.isCoop && combat.status === 'playing') ||
        (screen === 'minigame' && minigame && minigame.opponentType === 'net' && !minigame.winner) ||
        (screen === 'pvp_duel' && pvpDuel && !pvpDuel.winner);
      if (isOnlinePlay) {
        const opening = uiMpEsc.classList.contains('hidden');
        uiMpEsc.classList.toggle('hidden', !opening);
        const leaveWarn = MP.isRankedMatch() && (screen === 'pvp_duel' || screen === 'minigame')
          ? 'Бой идёт в реальном времени! Выход из рейтингового матча снимет -35 ELO.'
          : 'Бой продолжается в реальном времени! Курсор освобождён.';
        document.getElementById('mp-esc-desc').textContent = leaveWarn;
        if (opening) unlockMouseInGame();
        else lockMouseInGame();
        return;
      }
      if (screen === 'combat' && combat && combat.status === 'playing') {
        paused = !paused;
        uiPause.classList.toggle('hidden', !paused);
        if (paused) unlockMouseInGame();
        else lockMouseInGame();
      } else if (screen === 'minigame' && minigame && !minigame.winner) {
        unlockMouseInGame();
        setScreen('minigame_menu');
      }
    }
  });

  window.addEventListener('keyup', (ev) => {
    keys[ev.code] = false;
  });

  // --- Wire All UI Buttons ---
  document.getElementById('btn-play').addEventListener('click', () => {
    SFX.unlock();
    SFX.playStart();
    if (save.highestWaveReached === 1 && save.coins === 0) {
      startWave(1);
    } else {
      setScreen('upgrade');
    }
  });

  document.getElementById('btn-minigames').addEventListener('click', () => {
    SFX.unlock();
    SFX.modalOpen();
    setScreen('minigame_menu');
  });


  document.getElementById('btn-mp-menu').addEventListener('click', () => {
    SFX.unlock();
    SFX.modalOpen();
    MP.wave = Math.max(1, save.currentWave || 1);
    setScreen('mp_lobby');
  });

  document.getElementById('btn-mp-back').addEventListener('click', () => {
    SFX.back();
    setScreen('menu');
  });

  document.getElementById('btn-rating-menu').addEventListener('click', () => {
    SFX.unlock();
    SFX.modalOpen();
    ratingReturnScreen = 'menu';
    setScreen('rating');
  });

  document.getElementById('btn-mp-rating').addEventListener('click', () => {
    SFX.unlock();
    SFX.modalOpen();
    ratingReturnScreen = 'mp_lobby';
    setScreen('rating');
  });

  document.getElementById('btn-rating-back').addEventListener('click', () => {
    SFX.back();
    setScreen(ratingReturnScreen);
  });

  document.getElementById('btn-mp-fair-toggle').addEventListener('click', () => {
    if (MP.role === 'guest') return;
    SFX.tab();
    MP.pvpFair = !MP.pvpFair;
    MP.syncLobbyNow();
    renderMpLobby();
  });

  function onLobbyShieldChange(ev) {
    const id = ev.target.value;
    if (!id || !save.ownedShields.includes(id)) return;
    SFX.equip();
    equipShield(save, id);
    persistSave(save);
    MP.syncLobbyNow();
    renderMpLobby();
  }
  document.getElementById('mp-host-shield-sel').addEventListener('change', onLobbyShieldChange);
  document.getElementById('mp-guest-shield-sel').addEventListener('change', onLobbyShieldChange);

  document.getElementById('btn-mp-upg-width').addEventListener('click', () => {
    SFX.unlock();
    const res = upgradeShieldWidth(save);
    if (res.ok) { SFX.upgrade(); persistSave(save); MP.syncLobbyNow(); renderMpLobby(); }
  });
  document.getElementById('btn-mp-upg-dur').addEventListener('click', () => {
    SFX.unlock();
    const res = upgradeShieldDurability(save);
    if (res.ok) { SFX.upgrade(); persistSave(save); MP.syncLobbyNow(); renderMpLobby(); }
  });
  document.getElementById('btn-mp-upg-abil').addEventListener('click', () => {
    SFX.unlock();
    const res = upgradeShieldAbility(save);
    if (res.ok) { SFX.upgrade(); persistSave(save); MP.syncLobbyNow(); renderMpLobby(); }
  });

  document.getElementById('btn-mp-esc-resume').addEventListener('click', () => {
    SFX.click();
    uiMpEsc.classList.add('hidden');
    lockMouseInGame();
  });
  document.getElementById('btn-mp-esc-leave').addEventListener('click', () => {
    SFX.danger();
    MP.leaveOnlineMatch();
  });

  document.getElementById('btn-mp-play-solo').addEventListener('click', () => {
    SFX.click();
    MP.convertCoopToSolo();
  });
  document.getElementById('btn-mp-reconnect-lobby').addEventListener('click', () => {
    SFX.click();
    uiMpReconnect.classList.add('hidden');
    MP.disconnect(false);
    setScreen('mp_lobby');
  });

  document.getElementById('btn-mp-create').addEventListener('click', () => {
    SFX.unlock();
    SFX.ready();
    MP.createRoom();
  });

  document.getElementById('btn-mp-disconnect').addEventListener('click', () => {
    SFX.danger();
    MP.disconnect(false);
  });

  document.getElementById('btn-mp-copy-code').addEventListener('click', () => {
    SFX.ready();
    if (!MP.roomCode) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(MP.roomCode).then(() => showToast('Код комнаты скопирован!')).catch(() => showToast('Код: ' + MP.roomCode));
    } else {
      showToast('Код: ' + MP.roomCode);
    }
  });

  document.getElementById('btn-mp-join').addEventListener('click', () => {
    SFX.unlock();
    SFX.click();
    MP.joinRoom(document.getElementById('mp-join-input').value);
  });

  document.querySelectorAll('[data-mp-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (MP.role === 'guest') return;
      SFX.tab();
      MP.mode = btn.getAttribute('data-mp-mode');
      MP.syncLobbyNow();
      renderMpLobby();
    });
  });

  document.getElementById('btn-mp-wave-prev').addEventListener('click', () => {
    if (MP.role === 'guest') return;
    SFX.tab();
    MP.wave = Math.max(1, MP.wave - 1);
    MP.syncLobbyNow();
    renderMpLobby();
  });

  document.getElementById('btn-mp-wave-next').addEventListener('click', () => {
    if (MP.role === 'guest') return;
    SFX.tab();
    MP.wave = Math.min(save.highestWaveReached || 1, MP.wave + 1);
    MP.syncLobbyNow();
    renderMpLobby();
  });

  document.getElementById('btn-mp-ready').addEventListener('click', () => {
    SFX.ready();
    MP.guestReady = !MP.guestReady;
    MP.send({ t: 'ready', v: MP.guestReady });
    renderMpLobby();
  });

  document.getElementById('btn-mp-start').addEventListener('click', () => {
    SFX.unlock();
    SFX.playStart();
    launchMpMatchFromHost();
  });

  document.getElementById('btn-mp-manual-toggle').addEventListener('click', () => {
    SFX.click();
    document.getElementById('mp-manual-panel').classList.toggle('hidden');
  });

  document.getElementById('btn-mp-manual-offer').addEventListener('click', async () => {
    SFX.click();
    try {
      const code = await MP.createManualOffer();
      document.getElementById('mp-manual-out').value = code;
      showToast('Offer создан — отправь другу!');
      renderMpLobby();
    } catch (_) { showToast('Ошибка создания Offer'); }
  });

  document.getElementById('btn-mp-manual-answer').addEventListener('click', async () => {
    SFX.click();
    try {
      const code = await MP.acceptManualOffer(document.getElementById('mp-manual-in').value);
      document.getElementById('mp-manual-out').value = code;
      showToast('Answer создан — отправь обратно Хосту!');
      renderMpLobby();
    } catch (_) { showToast('Вставь сначала код TLS-OFFER от Хоста'); }
  });

  document.getElementById('btn-mp-manual-apply').addEventListener('click', async () => {
    SFX.click();
    try {
      await MP.applyManualAnswer(document.getElementById('mp-manual-in').value);
      showToast('Код применён, подключаемся...');
    } catch (_) { showToast('Вставь код TLS-ANS от Гостя'); }
  });

  document.getElementById('btn-bestiary-menu').addEventListener('click', () => {
    SFX.unlock();
    SFX.modalOpen();
    bestiaryReturnScreen = 'menu';
    setScreen('bestiary');
  });

  document.getElementById('btn-bestiary-upg').addEventListener('click', () => {
    SFX.unlock();
    SFX.modalOpen();
    bestiaryReturnScreen = 'upgrade';
    setScreen('bestiary');
  });

  document.getElementById('btn-bestiary-back').addEventListener('click', () => {
    SFX.back();
    setScreen(bestiaryReturnScreen);
  });

  document.getElementById('btn-bestiary-tab-monsters').addEventListener('click', () => {
    SFX.tab();
    bestiaryTab = 'monsters';
    bestiarySelectedId = null;
    renderBestiary();
  });

  document.getElementById('btn-bestiary-tab-balls').addEventListener('click', () => {
    SFX.tab();
    bestiaryTab = 'balls';
    bestiarySelectedId = null;
    renderBestiary();
  });

  document.getElementById('btn-upg-back').addEventListener('click', () => {
    SFX.back();
    setScreen('menu');
  });

  document.querySelectorAll('[data-upg-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      SFX.unlock();
      SFX.tab();
      upgradeTab = btn.getAttribute('data-upg-tab') || 'shield';
      renderUpgradeMenu();
    });
  });

  document.getElementById('btn-start-wave').addEventListener('click', () => {
    SFX.unlock();
    SFX.playStart();
    startWave(save.currentWave);
  });

  document.getElementById('btn-wave-prev').addEventListener('click', () => {
    SFX.tab();
    save.currentWave = Math.max(1, save.currentWave - 1);
    persistSave(save);
    renderUpgradeMenu();
  });

  document.getElementById('btn-wave-next').addEventListener('click', () => {
    SFX.tab();
    save.currentWave = Math.min(save.highestWaveReached, save.currentWave + 1);
    persistSave(save);
    renderUpgradeMenu();
  });

  document.getElementById('btn-upgrade-width').addEventListener('click', () => {
    SFX.unlock();
    const res = upgradeShieldWidth(save);
    if (res.ok) {
      SFX.upgrade();
      persistSave(save);
      renderUpgradeMenu();
    }
  });

  document.getElementById('btn-upgrade-durability').addEventListener('click', () => {
    SFX.unlock();
    const res = upgradeShieldDurability(save);
    if (res.ok) {
      SFX.upgrade();
      persistSave(save);
      renderUpgradeMenu();
    }
  });

  document.getElementById('btn-upgrade-ability').addEventListener('click', () => {
    SFX.unlock();
    const res = upgradeShieldAbility(save);
    if (res.ok) {
      SFX.upgrade();
      persistSave(save);
      renderUpgradeMenu();
    }
  });

  document.getElementById('dlg-next-btn').addEventListener('click', advanceDialogue);

  document.getElementById('btn-pause-resume').addEventListener('click', () => {
    paused = false;
    uiPause.classList.add('hidden');
    lockMouseInGame();
  });
  document.getElementById('btn-pause-restart').addEventListener('click', () => {
    paused = false;
    uiPause.classList.add('hidden');
    startWave(combat.cfg.wave);
  });
  document.getElementById('btn-pause-upgrade').addEventListener('click', () => {
    setScreen('upgrade');
  });

  document.getElementById('btn-mg-back').addEventListener('click', () => {
    SFX.back();
    setScreen('menu');
  });

  document.querySelectorAll('[data-mg-start]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [gameId, diff, opp] = btn.getAttribute('data-mg-start').split('|');
      startMinigame(gameId, diff, opp);
    });
  });

  const btnFullscreen = document.getElementById('btn-fullscreen');
  function updateFsLabel() {
    if (!btnFullscreen) return;
    btnFullscreen.textContent = document.fullscreenElement ? 'Выйти из полного' : 'Полный экран';
  }
  if (btnFullscreen) {
    btnFullscreen.addEventListener('click', () => {
      SFX.unlock();
      SFX.click();
      try {
        if (!document.fullscreenElement) {
          const req = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
          if (req) {
            Promise.resolve(req.call(document.documentElement)).catch(() => {
              showToast('Разверни панель предпросмотра на весь экран!');
            });
          } else {
            showToast('Разверни панель предпросмотра на весь экран!');
          }
        } else {
          const ex = document.exitFullscreen || document.webkitExitFullscreen;
          if (ex) Promise.resolve(ex.call(document)).catch(() => {});
        }
      } catch (_) {
        showToast('Разверни панель предпросмотра на весь экран!');
      }
    });
    document.addEventListener('fullscreenchange', updateFsLabel);
  }

  btnMute.addEventListener('click', () => {
    SFX.unlock();
    SFX.muted = !SFX.muted;
    btnMute.textContent = SFX.muted ? 'Звук: ВЫКЛ' : 'Звук: ВКЛ';
  });

  const saveExportEl = document.getElementById('save-code-export');
  const saveImportEl = document.getElementById('save-code-import');
  function openNicknameModal() {
    const inp = document.getElementById('nick-input');
    inp.value = save.playerName || '';
    uiNickModal.classList.remove('hidden');
    setTimeout(() => { try { inp.focus(); inp.select(); } catch (_) {} }, 40);
  }

  function confirmNickname() {
    SFX.unlock();
    SFX.ready();
    const inp = document.getElementById('nick-input');
    const clean = String(inp ? inp.value : '').trim().slice(0, 18);
    save.playerName = clean || 'Shieldbearer';
    persistSave(save);
    uiNickModal.classList.add('hidden');
    const setNickEl = document.getElementById('set-nick-val');
    if (setNickEl) setNickEl.textContent = getDisplayPlayerName(save);
    renderMenuStatus();
    if (MP.connected) MP.syncLobbyNow();
    if (screen === 'mp_lobby') renderMpLobby();
    if (screen === 'combat' && combat && combat.status === 'playing') {
      paused = false;
      lockMouseInGame();
    }
    showToast('Никнейм: ' + save.playerName);
  }

  document.getElementById('btn-nick-confirm').addEventListener('click', confirmNickname);
  document.getElementById('nick-input').addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') { ev.preventDefault(); confirmNickname(); }
  });
  document.getElementById('btn-nick-edit').addEventListener('click', () => {
    SFX.unlock();
    SFX.modalOpen();
    uiSettingsModal.classList.add('hidden');
    openNicknameModal();
  });

  document.getElementById('btn-settings-open').addEventListener('click', () => {
    SFX.unlock();
    SFX.modalOpen();
    if (screen === 'combat' && combat && combat.status === 'playing') {
      paused = true;
    }
    unlockMouseInGame();
    const setNickEl = document.getElementById('set-nick-val');
    if (setNickEl) setNickEl.textContent = getDisplayPlayerName(save);
    uiSettingsModal.classList.remove('hidden');
  });

  document.getElementById('btn-settings-close').addEventListener('click', () => {
    SFX.back();
    uiSettingsModal.classList.add('hidden');
    if (screen === 'combat' && combat && combat.status === 'playing') {
      paused = false;
      lockMouseInGame();
    }
  });

  const volSlider = document.getElementById('set-volume');
  const volVal = document.getElementById('set-volume-val');
  volSlider.addEventListener('input', () => {
    SFX.unlock();
    const v = Number(volSlider.value) || 0;
    volVal.textContent = `${v}%`;
    SFX.volume = v / 100;
    if (SFX.outGain) SFX.outGain.gain.value = SFX.volume;
    SFX.muted = v === 0;
    btnMute.textContent = SFX.muted ? 'Звук: ВЫКЛ' : 'Звук: ВКЛ';
  });

  const sensSlider = document.getElementById('set-sens');
  const sensVal = document.getElementById('set-sens-val');
  sensSlider.addEventListener('input', () => {
    const sv = Number(sensSlider.value) || 62;
    sensVal.textContent = `${sv}%`;
    mouseSens = sv / 100;
  });

  const resSelect = document.getElementById('set-res');
  resSelect.addEventListener('change', () => {
    SFX.click();
    const mode = resSelect.value;
    if (!frameEl) return;
    if (mode === 'fit') {
      frameEl.style.width = '100vw';
      frameEl.style.height = '100vh';
      frameEl.style.maxWidth = 'calc(100vh * 16 / 9)';
      frameEl.style.maxHeight = 'calc(100vw * 9 / 16)';
    } else if (mode === '1280') {
      frameEl.style.width = 'min(1280px, 100vw)';
      frameEl.style.height = 'min(720px, 100vh)';
      frameEl.style.maxWidth = 'calc(100vh * 16 / 9)';
      frameEl.style.maxHeight = 'calc(100vw * 9 / 16)';
    } else if (mode === '960') {
      frameEl.style.width = 'min(960px, 100vw)';
      frameEl.style.height = 'min(540px, 100vh)';
      frameEl.style.maxWidth = 'calc(100vh * 16 / 9)';
      frameEl.style.maxHeight = 'calc(100vw * 9 / 16)';
    }
  });

  document.getElementById('btn-save-open').addEventListener('click', () => {
    SFX.unlock();
    SFX.modalOpen();
    uiSettingsModal.classList.add('hidden');
    if (screen === 'combat' && combat && combat.status === 'playing') {
      paused = true;
    }
    saveExportEl.value = encodeSaveCode(save);
    saveImportEl.value = '';
    uiSaveModal.classList.remove('hidden');
  });
  document.getElementById('btn-save-close').addEventListener('click', () => {
    SFX.back();
    uiSaveModal.classList.add('hidden');
    if (screen === 'combat' && combat && combat.status === 'playing') {
      paused = false;
    }
  });
  document.getElementById('btn-save-copy').addEventListener('click', () => {
    SFX.ready();
    const code = encodeSaveCode(save);
    saveExportEl.value = code;
    saveExportEl.focus();
    saveExportEl.select();
    let copied = false;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(() => showToast('Код сохранения скопирован!')).catch(() => {
        try { document.execCommand('copy'); showToast('Код сохранения скопирован!'); } catch (_) { showToast('Выдели и скопируй код вручную (Ctrl+C)'); }
      });
      copied = true;
    }
    if (!copied) {
      try { document.execCommand('copy'); showToast('Код сохранения скопирован!'); } catch (_) { showToast('Выдели и скопируй код вручную (Ctrl+C)'); }
    }
  });
  document.getElementById('btn-save-import').addEventListener('click', () => {
    SFX.unlock();
    const res = decodeSaveCode(saveImportEl.value);
    if (!res.ok) {
      showToast('Неверный код сохранения!');
      return;
    }
    save = res.save;
    persistSave(save);
    SFX.win();
    uiSaveModal.classList.add('hidden');
    showToast(`Прогресс загружен: Волна ${save.currentWave}, ${save.coins} монет!`);
    setScreen('upgrade');
  });

  document.getElementById('btn-reset-open').addEventListener('click', () => {
    SFX.danger();
    uiSettingsModal.classList.add('hidden');
    uiResetModal.classList.remove('hidden');
  });
  document.getElementById('btn-reset-cancel').addEventListener('click', () => {
    SFX.back();
    uiResetModal.classList.add('hidden');
  });
  document.getElementById('btn-reset-confirm').addEventListener('click', () => {
    save = createInitialSave();
    persistSave(save);
    uiResetModal.classList.add('hidden');
    showToast('Прогресс сброшен!');
    setScreen('menu');
  });

  // Delegated gentle hover sound across all interactive UI buttons & cards
  let lastHoveredBtn = null;
  document.addEventListener('pointerover', (ev) => {
    const target = ev.target && ev.target.closest
      ? ev.target.closest('button:not(:disabled), .bestiary-card')
      : null;
    if (target && target !== lastHoveredBtn) {
      lastHoveredBtn = target;
      SFX.hover();
    } else if (!target) {
      lastHoveredBtn = null;
    }
  });

  // Boot
  window.addEventListener('load', () => {
    hydrateFromIndexedDB();
    setScreen('menu');
    if (!save.playerName) {
      openNicknameModal();
    }
    lastTime = performance.now();
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  });
})();
