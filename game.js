/* =========================================================
 * 芒兽限时行 —— 横屏 2D 限时闯关
 * 手机端优先：左手 上跳/下蹲/左移/右移，右手 跳跃/攻击
 * ========================================================= */
(() => {
  'use strict';

  /* ---------------- 常量 ---------------- */
  const W = 1280, H = 720;
  const GROUND_Y = 600;              // 地面顶面（脚底）
  const GRAVITY = 2300;
  const PW = 58, PH = 142, PH_SHRINK = 88;
  const SHOT_RANGE = 200;            // 攻击射程 2m（1m = 100px）
  const SHOT_SPEED = 900;
  const BASE_SPEED = 336;
  const JUMP_V = 800, JUMP2_V = 720;
  const ATTACK_CD = 5;               // 攻击冷却 5 秒
  const PICKUP_RADIUS = 160;         // 拾取按钮的生效半径（1.6 米）
  const SAVE_KEY = 'mangshou_limittime_save_v1';

  /* ---------------- 角色 ---------------- */
  const CHARS = {
    lumi: {
      key: 'lumi', name: 'Lumi（鲁米）', short: '鲁米', unlockLevel: 0,
      intro: 'Lumi｜鲁米 是一个温柔软萌的小机器人。它的眼眸盛着浅浅星光，平时安静腼腆，遇到危险时却会鼓起勇气去攻击、去战斗。它不强势，带着细腻的情绪，欢喜时开怀，受挫时委屈，在冒险里慢慢收集属于自己的光亮。',
      speed: 1, atk: '蓝色电波',
      frames: {
        idle: ['idle_0.png'], walk: ['walk_0.png'], jump: ['jump_0.png'],
        attack: ['attack_0.png'], hit: ['hit_0.png'], victory: ['victory_0.png'],
      },
      tint: '#7fc6ff',
    },
    mian: {
      key: 'mian', name: '茸小眠', short: '茸小眠', unlockLevel: 1,
      intro: '一只浑身裹着蓬松白毛、爱犯困又爱吃零食的小羊。平时懒懒慢悠悠，最爱抱着零食发呆打盹；遇到危险时，会甩出零食袋来击退对手。软乎乎的外表下藏着小小的勇气，是可爱又靠谱的冒险主角。',
      speed: 0.5, atk: '零食',
      frames: {
        idle: ['idle_0.png'], walk: ['walk_0.png'], jump: ['jump_0.png'],
        attack: ['attack_0.png'], hit: ['hit_0.png'], victory: ['victory_0.png'],
      },
      tint: '#ffd08a',
    },
    shan: {
      key: 'shan', name: '栗闪闪', short: '栗闪闪', unlockLevel: 2,
      intro: '圆滚滚的黄色电系小萌兽，头顶闪电呆毛，脸颊红色电气囊，围橙色围巾、戴蓝色护腕，闪电尾巴灵动俏皮。性格活泼勇敢，热爱冒险，平时软萌温顺，战斗时能释放电光；被击中会委屈懵懂，元气又惹人喜爱。',
      speed: 1.5, atk: '黄色闪电',
      frames: {
        idle: ['idle_0.png', 'idle_1.png', 'idle_2.png'],
        walk: ['walk_0.png', 'walk_1.png', 'walk_2.png', 'walk_3.png'],
        jump: ['jump_0.png'], attack: ['attack_0.png'],
        hit: ['hit_0.png'], victory: ['victory_0.png'],
      },
      tint: '#ffd84d',
    },
  };
  const CHAR_ORDER = ['lumi', 'mian', 'shan'];

  /* ---------------- 关卡（长度、难度递增） ----------------
   * vstay：终点每次停留秒数（前三关 20 秒，后三关 10 秒）
   * vgap：每隔多少秒出现一次终点（固定 30 秒）
   * 终点只会出现在玩家前方，且出现距离逐关 +1 米
   * 第四关起增加飞行小兽
   */
  const LEVELS = [
    { id: 1, name: '翠铃草坡', len: 2600, theme: 0, mspeed: 74, vstay: 20, vgap: 30, spawns: { bun: 5, cat: 4, hedge: 0 }, fly: {}, platforms: 5 },
    { id: 2, name: '绵云小丘', len: 3200, theme: 1, mspeed: 84, vstay: 20, vgap: 30, spawns: { bun: 7, cat: 6, hedge: 0 }, fly: {}, platforms: 6 },
    { id: 3, name: '电光石径', len: 3800, theme: 2, mspeed: 94, vstay: 20, vgap: 30, spawns: { bun: 8, cat: 7, hedge: 2 }, fly: {}, platforms: 7 },
    { id: 4, name: '星屑深林', len: 4500, theme: 3, mspeed: 104, vstay: 10, vgap: 30, spawns: { bun: 9, cat: 9, hedge: 3 }, fly: { bird: 2, owl: 1, swallow: 2 }, platforms: 8 },
    { id: 5, name: '晚风峡谷', len: 5200, theme: 4, mspeed: 114, vstay: 10, vgap: 30, spawns: { bun: 10, cat: 10, hedge: 4 }, fly: { bird: 3, owl: 2, swallow: 2 }, platforms: 9 },
    { id: 6, name: '漩涡尽头', len: 6000, theme: 5, mspeed: 126, vstay: 10, vgap: 30, spawns: { bun: 11, cat: 12, hedge: 5 }, fly: { bird: 3, owl: 3, swallow: 3 }, platforms: 10 },
  ];

  const FLYERS = { bird: true, owl: true, swallow: true };

  const THEMES = [
    { sky: ['#c9e9ff', '#f0fbff'], hillA: '#a9dcae', hillB: '#cbeecb', ground: '#63b46f', groundTop: '#a6e39f', plat: '#e8c07a', platTop: '#ffe4ae', cloud: '#ffffff', fog: 'rgba(255,255,255,0)' },
    { sky: ['#cfe6ff', '#fdf4ff'], hillA: '#b6d7f2', hillB: '#dcecff', ground: '#7fc3d6', groundTop: '#b8ede9', plat: '#f0cf9a', platTop: '#ffe9c2', cloud: '#ffffff', fog: 'rgba(255,255,255,0)' },
    { sky: ['#b9c9f5', '#e6e2ff'], hillA: '#8f9fd8', hillB: '#b9c4ee', ground: '#5b6fb5', groundTop: '#8ea4e8', plat: '#8f7fd0', platTop: '#b8a8f0', cloud: '#e9edff', fog: 'rgba(160,180,255,.08)' },
    { sky: ['#2b3b63', '#5b6f96'], hillA: '#28395c', hillB: '#3c5075', ground: '#3a4d6e', groundTop: '#6f88b8', plat: '#4d5f86', platTop: '#7f9bd0', cloud: '#c9d8ff', fog: 'rgba(20,30,60,.18)' },
    { sky: ['#ffb98a', '#ffe6b8'], hillA: '#c9825f', hillB: '#e8a878', ground: '#8a5a45', groundTop: '#c98b62', plat: '#a86a4a', platTop: '#d79a6d', cloud: '#ffe2c2', fog: 'rgba(255,190,140,.10)' },
    { sky: ['#3a2a5e', '#7a5bb0'], hillA: '#33265a', hillB: '#4b3778', ground: '#40306e', groundTop: '#7d63bb', plat: '#54409a', platTop: '#8f76d6', cloud: '#e0d4ff', fog: 'rgba(90,60,160,.16)' },
  ];

  /* ---------------- 存档 ---------------- */
  const defaultSave = () => ({
    nick: '', char: 'lumi', theme: 'warm',
    unlockedLevel: 1, unlockedChars: ['lumi'],
    records: {}, tipSeen: false,
  });
  let SAVE = defaultSave();
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) SAVE = Object.assign(defaultSave(), JSON.parse(raw));
    } catch (e) { /* 忽略损坏存档 */ }
    if (!SAVE.unlockedChars || !SAVE.unlockedChars.length) SAVE.unlockedChars = ['lumi'];
    if (!CHARS[SAVE.char] || !SAVE.unlockedChars.includes(SAVE.char)) SAVE.char = 'lumi';
  }
  function saveNow() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) { /* 隐私模式忽略 */ }
  }

  /* ---------------- 工具 ---------------- */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function fmtTime(sec) {
    if (!isFinite(sec)) return '00:00.00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    const cs = Math.floor((sec * 100) % 100);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  }
  const $ = (id) => document.getElementById(id);

  /* ---------------- 音效（WebAudio 极简） ---------------- */
  let AC = null;
  function sfx(kind) {
    try {
      if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
      const t0 = AC.currentTime;
      const o = AC.createOscillator(), g = AC.createGain();
      o.connect(g); g.connect(AC.destination);
      const conf = {
        jump: { f0: 420, f1: 720, d: 0.14, type: 'square', v: 0.06 },
        jump2: { f0: 620, f1: 980, d: 0.14, type: 'square', v: 0.06 },
        shrink: { f0: 720, f1: 300, d: 0.16, type: 'sine', v: 0.07 },
        atk: { f0: 240, f1: 120, d: 0.18, type: 'sawtooth', v: 0.05 },
        kill: { f0: 180, f1: 60, d: 0.2, type: 'square', v: 0.07 },
        hurt: { f0: 300, f1: 90, d: 0.28, type: 'triangle', v: 0.1 },
        pick: { f0: 780, f1: 1180, d: 0.16, type: 'sine', v: 0.08 },
        win: { f0: 520, f1: 1040, d: 0.5, type: 'sine', v: 0.1 },
        lose: { f0: 340, f1: 70, d: 0.7, type: 'triangle', v: 0.1 },
      }[kind];
      if (!conf) return;
      o.type = conf.type;
      o.frequency.setValueAtTime(conf.f0, t0);
      o.frequency.exponentialRampToValueAtTime(conf.f1, t0 + conf.d);
      g.gain.setValueAtTime(conf.v, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + conf.d);
      o.start(t0); o.stop(t0 + conf.d + 0.02);
    } catch (e) { /* 音频不可用则静默 */ }
  }

  /* ---------------- 精灵 ---------------- */
  const SPR = {};   // SPR[char][action] = [Image]
  function loadSprites() {
    Object.keys(CHARS).forEach((ck) => {
      SPR[ck] = {};
      Object.keys(CHARS[ck].frames).forEach((act) => {
        SPR[ck][act] = CHARS[ck].frames[act].map((fn) => {
          const img = new Image();
          img.src = `assets/sprites/${ck}/${fn}`;
          return img;
        });
      });
    });
  }
  const sprPath = (ck, act, i = 0) => `assets/sprites/${ck}/${CHARS[ck].frames[act][i % CHARS[ck].frames[act].length]}`;

  /* ---------------- 画布与舞台 ---------------- */
  const canvas = $('game');
  const ctx = canvas.getContext('2d');
  const stage = $('stage');
  let DPR = 1;
  function fitStage() {
    const vw = window.innerWidth, vh = window.innerHeight;
    if (!vw || !vh) return;                     // 某些内置浏览器首帧取不到尺寸
    const k = Math.min(vw / W, vh / H);
    stage.style.transform = `translate(-50%, -50%) scale(${k > 0 ? k : 1})`;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    $('rotateHint').classList.toggle('hidden', !(vh > vw * 1.02));
  }
  window.addEventListener('resize', fitStage);
  window.addEventListener('load', fitStage);
  window.addEventListener('orientationchange', () => setTimeout(fitStage, 120));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) fitStage(); });

  /* =========================================================
   * 游戏状态
   * ========================================================= */
  const G = {
    running: false, paused: true, ended: false,
    level: null, theme: THEMES[0], t: 0, camX: 0,
    player: null, monsters: [], items: [], particles: [], platforms: [], decos: [], shots: [],
    vortex: { on: false, x: 0, y: 0, alpha: 0, stay: 0, rot: 0, wait: 0 },
    shake: 0, hintAlpha: 0, char: 'lumi', nearItem: null,
  };

  function makePlayer() {
    return {
      x: 160, y: GROUND_Y, vx: 0, vy: 0,
      onGround: true, jumps: 2, face: 1,
      hp: 5, maxHp: 5, invuln: 0,
      shrink: false, atkCd: 0, atkAnim: 0, hurtAnim: 0, win: false,
      speedMul: 1, jumpMul: 1, speedStacks: 0, jumpStacks: 0,
      anim: 0, walkAnim: 0,
    };
  }

  /* ---------------- 关卡构建 ---------------- */
  function buildLevel(level) {
    G.level = level;
    G.theme = THEMES[level.theme];
    G.player = makePlayer();
    G.monsters = []; G.items = []; G.particles = []; G.shots = [];
    G.t = 0; G.camX = 0; G.ended = false; G.shake = 0; G.nearItem = null;
    G.vortex = { on: false, x: 0, y: 0, alpha: 0, stay: 0, rot: 0, wait: 0, nextAt: level.vgap, gap: level.vgap, stayMax: level.vstay };
    const rnd = mulberry32(level.id * 9176 + 13);

    // 平台
    G.platforms = [];
    const span = (level.len - 900) / (level.platforms + 1);
    for (let i = 0; i < level.platforms; i++) {
      const pw = 150 + rnd() * 130;
      const px = 620 + span * (i + 0.55) + rnd() * 120;
      const py = GROUND_Y - (110 + rnd() * 100);
      G.platforms.push({ x: px, y: py, w: pw, h: 26, top: py });
    }

    // 装饰
    G.decos = [];
    for (let i = 0; i < Math.floor(level.len / 150); i++) {
      G.decos.push({
        x: rnd() * level.len,
        y: GROUND_Y + 4 + rnd() * 90,
        kind: rnd() < 0.45 ? 'bush' : (rnd() < 0.6 ? 'flower' : 'grass'),
        s: 0.7 + rnd() * 0.8,
        c: rnd(),
      });
    }

    // 小怪兽（均匀铺开）
    const total = level.spawns.bun + level.spawns.cat + level.spawns.hedge;
    const list = [];
    for (let i = 0; i < level.spawns.bun; i++) list.push('bun');
    for (let i = 0; i < level.spawns.cat; i++) list.push('cat');
    for (let i = 0; i < level.spawns.hedge; i++) list.push('hedge');
    // 洗牌
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    const gap = (level.len - 1100) / Math.max(1, total);
    list.forEach((kind, i) => {
      const x = 780 + gap * i + rnd() * gap * 0.5;
      G.monsters.push(makeMonster(kind, x, level, rnd));
    });

    // 飞行小兽（第四关起）：随机散布在空中
    const flyList = [];
    const fly = level.fly || {};
    Object.keys(fly).forEach((k) => { for (let i = 0; i < fly[k]; i++) flyList.push(k); });
    for (let i = flyList.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [flyList[i], flyList[j]] = [flyList[j], flyList[i]];
    }
    flyList.forEach((kind, i) => {
      const fx = 900 + rnd() * (level.len - 1100);
      G.monsters.push(makeMonster(kind, fx, level, rnd));
    });
    updateHUD();
  }

  function makeMonster(kind, x, level, rnd) {
    const base = {
      kind, x, y: GROUND_Y, vx: 0, vy: 0, onGround: true,
      dir: rnd() < 0.5 ? -1 : 1, alive: true,
      phase: rnd() * 6.28, jumpT: 0.6 + rnd() * 0.8,
      squash: 1, patrolMin: x - 150 - rnd() * 90, patrolMax: x + 150 + rnd() * 90,
      dieAnim: 0,
    };
    if (FLYERS[kind]) {
      // 飞行小兽：悬停在空中，左右巡飞 + 上下浮动
      base.flying = true;
      base.onGround = false;
      base.baseY = GROUND_Y - (150 + rnd() * 160);
      base.y = base.baseY;
      base.bob = 10 + rnd() * 16;
      base.patrolMin = Math.max(120, x - 220 - rnd() * 140);
      base.patrolMax = Math.min(level.len - 80, x + 220 + rnd() * 140);
      if (kind === 'bird') { base.w = 62; base.h = 46; base.speed = level.mspeed * 1.25; }
      else if (kind === 'owl') { base.w = 58; base.h = 56; base.speed = level.mspeed * 0.8; base.chase = true; }
      else { base.w = 54; base.h = 40; base.speed = level.mspeed * 1.6; }
      base.jumpT = 0;
      return base;
    }
    if (kind === 'bun') { base.w = 54; base.h = 62; base.speed = level.mspeed * 0.95; base.hop = 0.9; }
    else if (kind === 'cat') { base.w = 62; base.h = 54; base.speed = level.mspeed * 1.1; base.hop = 0; }
    else { base.w = 66; base.h = 50; base.speed = level.mspeed * 0.7; base.hop = 0; base.chase = true; }
    base.patrolMin = Math.max(120, base.patrolMin);
    base.patrolMax = Math.min(level.len - 60, base.patrolMax);
    return base;
  }

  /* =========================================================
   * 更新
   * ========================================================= */
  function update(dt) {
    if (!G.running || G.paused || G.ended) return;
    G.t += dt;
    const P = G.player;
    const L = G.level;

    // ---- 输入 → 水平速度 ----
    if (P.atkCd > 0) P.atkCd = Math.max(0, P.atkCd - dt);
    if (P.invuln > 0) P.invuln = Math.max(0, P.invuln - dt);
    if (P.atkAnim > 0) P.atkAnim = Math.max(0, P.atkAnim - dt);
    if (P.hurtAnim > 0) P.hurtAnim = Math.max(0, P.hurtAnim - dt);

    const spd = BASE_SPEED * CHARS[G.char].speed * P.speedMul;
    let dir = 0;
    if (keys.left && !keys.right) dir = -1;
    else if (keys.right && !keys.left) dir = 1;
    P.vx = lerp(P.vx, dir * spd, 1 - Math.pow(0.0008, dt));

    // ---- 跳跃 / 重力 ----
    P.vy += GRAVITY * dt;
    P.x = clamp(P.x + P.vx * dt, 40, L.len - 40);
    const prevY = P.y;
    P.prevY = P.y;
    P.y += P.vy * dt;

    P.onGround = false;
    if (P.y >= GROUND_Y) { P.y = GROUND_Y; P.vy = 0; P.onGround = true; }
    // 单向平台
    for (const pl of G.platforms) {
      if (P.vy > 0 && prevY <= pl.y + 2 && P.y >= pl.y && P.x > pl.x - 26 && P.x < pl.x + pl.w + 26) {
        P.y = pl.y; P.vy = 0; P.onGround = true;
      }
    }
    if (P.onGround) { P.jumps = 2; }

    // 角色始终朝向右，不再翻转朝向
    P.face = 1;

    // ---- 动画计时 ----
    P.anim += dt;
    if (Math.abs(P.vx) > 20) P.walkAnim += dt * (1.2 + Math.abs(P.vx) / BASE_SPEED);
    else P.walkAnim = 0;

    // ---- 小怪兽 ----
    for (const m of G.monsters) {
      if (!m.alive) { m.dieAnim += dt; continue; }
      // 仇恨（刺猬追踪）
      if (m.chase && Math.abs(P.x - m.x) < 470 && Math.abs(P.y - m.y) < 190) {
        m.dir = P.x > m.x ? 1 : -1;
      } else if (m.x <= m.patrolMin) m.dir = 1;
      else if (m.x >= m.patrolMax) m.dir = -1;

      m.vx = m.dir * m.speed * (m.chase && Math.abs(P.x - m.x) < 470 ? 1.5 : 1);
      m.x += m.vx * dt;
      if (m.x < 60) { m.x = 60; m.dir = 1; }
      if (m.x > L.len - 60) { m.x = L.len - 60; m.dir = -1; }

      if (m.flying) {
        // 飞行：上下浮动，不受重力
        m.phase += dt * 6;
        m.y = m.baseY + Math.sin(m.phase * 0.55) * m.bob;
      } else {
        // 跳跃型
        if (m.hop) {
          m.jumpT -= dt;
          if (m.jumpT <= 0) {
            m.vy = -560 * m.hop;
            m.jumpT = 1.0 + Math.random() * 0.7;
            m.squash = 0.82;
          }
        }
        m.vy += GRAVITY * dt;
        m.y += m.vy * dt;
        if (m.y >= GROUND_Y) { m.y = GROUND_Y; m.vy = 0; }
        m.phase += dt * 6;
      }
      m.squash = lerp(m.squash, 1, 1 - Math.pow(0.002, dt));

      // 踩头：下落中被踩到头顶即消灭怪兽
      if (canStomp(m)) {
        stompMonster(m);
        continue;
      }
      // 碰撞 → 掉一颗心
      if (P.invuln <= 0 && overlapPlayer(m)) {
        hurtPlayer(m);
      }
    }

    // ---- 攻击弹道（只向右，射程 1m） ----
    for (const s of G.shots) {
      s.x += s.vx * dt;
      s.travelled += s.vx * dt;
      s.anim += dt;
      if (s.travelled >= SHOT_RANGE) { s.dead = true; continue; }
      for (const m of G.monsters) {
        if (!m.alive) continue;
        if (Math.abs(s.x - m.x) < m.w / 2 + 16 && s.y > m.y - m.h - 16 && s.y < m.y + 12) {
          killMonster(m);
          s.dead = true;
          break;
        }
      }
    }
    G.shots = G.shots.filter((s) => !s.dead);

    // ---- 道具（不会自动吸取，需点「拾取」按钮） ----
    for (const it of G.items) {
      if (it.taken) continue;
      it.vy += GRAVITY * dt;
      it.y += it.vy * dt;
      if (it.y >= GROUND_Y) { it.y = GROUND_Y; it.vy = 0; }
      it.bob += dt * 3;
      it.life -= dt;
      if (it.life <= 0) it.taken = true;
    }
    G.items = G.items.filter((it) => !it.taken);

    // 记录最近的一件可拾取道具（拾取键高亮 / 道具光圈）
    G.nearItem = null;
    let nearD = PICKUP_RADIUS;
    for (const it of G.items) {
      const d = itemDist(it);
      if (d < nearD) { nearD = d; G.nearItem = it; }
    }

    // ---- 粒子 ----
    for (const p of G.particles) {
      p.vy += (p.g || 0) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.life -= dt;
    }
    G.particles = G.particles.filter((p) => p.life > 0);

    // ---- 终点漩涡（按关卡节奏：停留 vstay 秒，每隔 vgap 秒出现一次） ----
    const V = G.vortex;
    if (!V.on && G.t >= V.nextAt) spawnVortex();
    if (V.on) {
      V.stay -= dt;
      V.rot += dt * 2.6;
      V.alpha = Math.min(1, V.alpha + dt * 3);
      if (V.stay <= 0) V.on = false;     // 停留结束即消失，等下一次出现
    }
    if (V.on) {
      const dx = P.x - V.x, dy = (P.y - PH / 2) - V.y;
      if (Math.hypot(dx, dy) < 82) winLevel();
    }

    // ---- 相机 ----
    const targetCam = clamp(P.x - 420, 0, Math.max(0, L.len - W));
    G.camX = lerp(G.camX, targetCam, 1 - Math.pow(0.0001, dt));
    G.shake = Math.max(0, G.shake - dt * 3);

    updateHUD();
  }

  function overlapPlayer(m) {
    const P = G.player;
    const ph = P.shrink ? PH_SHRINK : PH;
    const px0 = P.x - PW / 2, px1 = P.x + PW / 2, py1 = P.y, py0 = P.y - ph;
    const mx0 = m.x - m.w / 2, mx1 = m.x + m.w / 2, my1 = m.y, my0 = m.y - m.h;
    return px1 > mx0 + 6 && px0 < mx1 - 6 && py1 > my0 + 6 && py0 < my1 - 6;
  }

  /* 踩头判定：下落中，脚底从怪兽头顶上方压下来 */
  function canStomp(m) {
    const P = G.player;
    if (!m.alive) return false;
    if (P.vy <= 60) return false;                       // 必须是下落状态
    if (Math.abs(P.x - m.x) > PW / 2 + m.w / 2 - 8) return false;   // 水平要重叠
    const top = m.y - m.h;                              // 怪兽头顶
    return P.prevY <= top + 14 && P.y >= top - 2;       // 上一帧在上方，本帧已踩到
  }

  function stompMonster(m) {
    const P = G.player;
    killMonster(m);
    P.vy = -600;                                        // 踩踏反弹
    P.jumps = Math.max(P.jumps, 1);                     // 反弹后还能再跳一次
    G.shake = 0.45;
    for (let i = 0; i < 8; i++) {
      G.particles.push({
        x: m.x + (Math.random() - 0.5) * m.w, y: m.y - m.h,
        vx: (Math.random() - 0.5) * 220, vy: -Math.random() * 160,
        life: 0.35, g: 700, c: 'rgba(255,255,255,.95)', s: 3 + Math.random() * 3,
      });
    }
  }

  function hurtPlayer(m) {
    const P = G.player;
    P.hp -= 1;
    P.invuln = 1.3;
    P.hurtAnim = 0.42;
    P.vy = -420;
    P.vx = (P.x < m.x ? -1 : 1) * 280;
    G.shake = 1;
    sfx('hurt');
    for (let i = 0; i < 10; i++) {
      G.particles.push({
        x: P.x, y: P.y - PH * 0.6, vx: (Math.random() - 0.5) * 260,
        vy: -Math.random() * 220, life: 0.4 + Math.random() * 0.3, g: 700,
        c: '#ff7b8a', s: 4 + Math.random() * 4,
      });
    }
    updateHearts(true);
    if (P.hp <= 0) loseLevel();
  }

  function killMonster(m) {
    m.alive = false;
    m.dieAnim = 0;
    sfx('kill');
    for (let i = 0; i < 12; i++) {
      G.particles.push({
        x: m.x, y: m.y - m.h * 0.5, vx: (Math.random() - 0.5) * 320,
        vy: -Math.random() * 300, life: 0.45 + Math.random() * 0.3, g: 900,
        c: ['#fff3c4', '#ffd36e', '#ffe9a8'][i % 3], s: 4 + Math.random() * 5,
      });
    }
    // 50% 掉落道具
    if (Math.random() < 0.5) {
      const r = Math.random();
      const type = r < 0.4 ? 'heart' : (r < 0.7 ? 'speed' : 'jump');
      G.items.push({
        type, x: m.x, y: m.y - 40, vy: -260, taken: false,
        bob: 0, life: 26,
      });
    }
  }

  function takeItem(it) {
    const P = G.player;
    it.taken = true;
    if (it.type === 'heart') {
      P.hp = Math.min(P.maxHp, P.hp + 1);
      updateHearts(false, true);
    } else if (it.type === 'speed') {
      P.speedStacks = Math.min(3, P.speedStacks + 1);
      P.speedMul = 1 + P.speedStacks * 0.12;
    } else if (it.type === 'jump') {
      P.jumpStacks = Math.min(3, P.jumpStacks + 1);
      P.jumpMul = 1 + P.jumpStacks * 0.10;
    }
    sfx('pick');
    for (let i = 0; i < 10; i++) {
      G.particles.push({
        x: it.x, y: it.y - 20, vx: (Math.random() - 0.5) * 200,
        vy: -Math.random() * 220, life: 0.4, g: 600,
        c: it.type === 'heart' ? '#ff8fa3' : (it.type === 'speed' ? '#7ee0ff' : '#a9f07e'), s: 3 + Math.random() * 4,
      });
    }
    updateBuffs();
  }

  /* 道具与角色身体中心的距离 */
  function itemDist(it) {
    const P = G.player;
    if (!P) return Infinity;
    const ph = P.shrink ? PH_SHRINK : PH;
    return Math.hypot(it.x - P.x, (it.y - 30) - (P.y - ph / 2));
  }

  /* 拾取键：捡起身边最近的一件道具 */
  function pickupNearby() {
    const P = G.player;
    if (!G.running || G.paused || G.ended || !P) return;
    let best = null, bestD = PICKUP_RADIUS;
    for (const it of G.items) {
      const d = itemDist(it);
      if (d < bestD) { bestD = d; best = it; }
    }
    if (!best) return;
    takeItem(best);
    G.items = G.items.filter((it) => !it.taken);
    G.nearItem = null;
    updateHUD();
  }

  /* ---------------- 漩涡终点 ---------------- */
  function spawnVortex() {
    const V = G.vortex;
    const L = G.level, P = G.player;
    // 出现距离：第 1 关 2 米，之后每关 +1 米
    const minDist = 200 + (L.id - 1) * 100;
    // 只能出现在玩家前方的道路上（画面内 + 关卡范围内）
    const aheadMax = Math.min(G.camX + W - 120, L.len - 80);
    let px;
    if (aheadMax > P.x + 100) {
      const lo = Math.min(Math.max(P.x + minDist, P.x + 100), aheadMax);
      px = lo + Math.random() * Math.max(0, aheadMax - lo);
    } else {
      // 已经走到关卡尽头，前方没有路了，就直接落在身前
      px = Math.min(L.len - 78, P.x + 130);
    }
    // 选一个落点：地面或附近平台
    let py = GROUND_Y - 86;
    let platHit = null;
    for (const pl of G.platforms) {
      if (px > pl.x + 30 && px < pl.x + pl.w - 30 && pl.y < GROUND_Y - 60) {
        if (!platHit || pl.y > platHit.y) platHit = pl;
      }
    }
    if (platHit && Math.random() < 0.5) py = platHit.y - 86;
    V.on = true; V.x = px; V.y = py; V.alpha = 0; V.rot = Math.random() * 6.28;
    V.stay = V.stayMax;
    V.nextAt = G.t + V.gap;   // 下一次出现的时间点
  }

  /* ---------------- 结果 ---------------- */
  function winLevel() {
    if (G.ended) return;
    G.ended = true;
    G.running = false;
    const P = G.player;
    P.win = true;
    sfx('win');
    const lv = G.level.id;
    const time = G.t;

    // 记录
    if (!SAVE.records[lv]) SAVE.records[lv] = [];
    const rec = { name: SAVE.nick || '游客', time, char: SAVE.char, at: Date.now(), id: Math.random().toString(36).slice(2) };
    SAVE.records[lv].push(rec);
    SAVE.records[lv].sort((a, b) => a.time - b.time);
    if (SAVE.records[lv].length > 50) SAVE.records[lv].length = 50;
    const rank = SAVE.records[lv].findIndex((r) => r.id === rec.id) + 1;

    // 解锁
    const unlocked = [];
    if (lv + 1 > SAVE.unlockedLevel && lv < LEVELS.length) {
      SAVE.unlockedLevel = lv + 1;
      unlocked.push(`解锁新关卡：第 ${lv + 1} 关`);
    }
    CHAR_ORDER.forEach((ck) => {
      const c = CHARS[ck];
      if (c.unlockLevel === lv && !SAVE.unlockedChars.includes(ck)) {
        SAVE.unlockedChars.push(ck);
        unlocked.push(`解锁新角色：${c.name}`);
      }
    });
    saveNow();

    $('winTime').textContent = fmtTime(time);
    $('winRank').textContent = `第 ${rank} 名`;
    const un = $('winUnlock');
    if (unlocked.length) { un.textContent = '🎉 ' + unlocked.join('　'); un.style.display = 'flex'; }
    else un.style.display = 'none';
    // 最后一关隐藏下一关
    $('btnWinNext').style.display = (lv < LEVELS.length) ? '' : 'none';
    $('btnWinNext').dataset.next = String(Math.min(LEVELS.length, lv + 1));

    for (let i = 0; i < 40; i++) {
      G.particles.push({
        x: P.x + (Math.random() - 0.5) * 200, y: P.y - 100 - Math.random() * 160,
        vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 220,
        life: 1 + Math.random(), g: 420,
        c: ['#ffe680', '#fff', '#ffd1e6', '#c9f'][i % 4], s: 4 + Math.random() * 6,
      });
    }
    G.particlesActive = true;
    setTimeout(() => showModal('modalWin'), 620);
  }

  function loseLevel() {
    if (G.ended) return;
    G.ended = true;
    G.running = false;
    sfx('lose');
    setTimeout(() => showModal('modalLose'), 480);
  }

  /* =========================================================
   * 渲染
   * ========================================================= */
  function render() {
    const T = G.theme;
    ctx.save();
    // 天空
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, T.sky[0]); g.addColorStop(1, T.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    if (!G.level) { ctx.restore(); return; }

    const cam = G.camX;
    ctx.save();
    if (G.shake > 0) {
      ctx.translate((Math.random() - 0.5) * 8 * G.shake, (Math.random() - 0.5) * 8 * G.shake);
    }

    drawClouds(cam, T);
    drawHills(cam, T);
    drawGround(cam, T);
    drawPlatforms(cam, T);
    drawDecos(cam, T);

    // 漩涡在角色之后还是之前？先画在角色后（远景感）
    if (G.vortex.on) drawVortex(cam);

    drawItems(cam);
    drawMonsters(cam);
    drawPlayer(cam);
    drawShots(cam);
    drawParticles(cam);

    // 雾气
    if (T.fog !== 'rgba(255,255,255,0)') {
      ctx.fillStyle = T.fog; ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();

    // 终点状态提示
    if (G.running && !G.ended) {
      const V = G.vortex;
      let txt = '';
      if (V.on) txt = `终点已出现！剩余 ${Math.ceil(Math.max(0, V.stay))} 秒，快去找黄白色漩涡`;
      else txt = `终点将在 ${Math.ceil(Math.max(0, V.nextAt - G.t))} 秒后随机出现…`;
      ctx.globalAlpha = 0.85;
      ctx.font = '600 17px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = V.on ? 'rgba(196,124,10,.72)' : 'rgba(20,32,56,.55)';
      const tw = ctx.measureText(txt).width;
      roundRect(W / 2 - tw / 2 - 18, 104, tw + 36, 38, 19);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillText(txt, W / 2, 129);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawClouds(cam, T) {
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = T.cloud;
    for (let i = 0; i < 9; i++) {
      const bx = ((i * 480) - cam * 0.18) % (G.level.len + 1200);
      const x = bx < -200 ? bx + G.level.len + 1200 : bx;
      const y = 70 + (i % 3) * 62;
      const s = 0.75 + (i % 4) * 0.18;
      ctx.beginPath();
      ctx.ellipse(x, y, 66 * s, 26 * s, 0, 0, 6.2832);
      ctx.ellipse(x + 52 * s, y + 8 * s, 46 * s, 20 * s, 0, 0, 6.2832);
      ctx.ellipse(x - 48 * s, y + 10 * s, 40 * s, 17 * s, 0, 0, 6.2832);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHills(cam, T) {
    const L = G.level;
    // 远山
    ctx.fillStyle = T.hillA;
    ctx.beginPath();
    ctx.moveTo(-100, GROUND_Y + 40);
    for (let i = 0; i <= 14; i++) {
      const x = i * 140 - (cam * 0.28) % 140 - 120;
      const hgt = 150 + Math.sin(i * 1.7) * 60 + Math.cos(i * 0.6) * 40;
      ctx.quadraticCurveTo(x + 70, GROUND_Y - hgt, x + 140, GROUND_Y - 40);
    }
    ctx.lineTo(W + 200, GROUND_Y + 40);
    ctx.closePath(); ctx.fill();
    // 近山
    ctx.fillStyle = T.hillB;
    ctx.beginPath();
    ctx.moveTo(-100, GROUND_Y + 40);
    for (let i = 0; i <= 18; i++) {
      const x = i * 110 - (cam * 0.5) % 110 - 90;
      const hgt = 80 + Math.sin(i * 2.1) * 34 + Math.cos(i * 1.1) * 22;
      ctx.quadraticCurveTo(x + 55, GROUND_Y - hgt, x + 110, GROUND_Y - 16);
    }
    ctx.lineTo(W + 200, GROUND_Y + 40);
    ctx.closePath(); ctx.fill();
  }

  function drawGround(cam, T) {
    const L = G.level;
    ctx.fillStyle = T.ground;
    ctx.fillRect(-40, GROUND_Y, W + 80, H - GROUND_Y + 40);
    // 草皮
    ctx.fillStyle = T.groundTop;
    ctx.fillRect(-40, GROUND_Y, W + 80, 16);
    // 地纹
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    for (let x = -((cam * 1) % 90); x < W + 90; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y + 30);
      ctx.lineTo(x + 18, GROUND_Y + 58);
      ctx.stroke();
    }
    ctx.restore();
    // 终点区域的远端围栏光
    if (L.len - cam < W + 200) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      const gx = L.len - cam;
      const grd = ctx.createLinearGradient(gx, GROUND_Y - 300, gx, GROUND_Y);
      grd.addColorStop(0, 'rgba(255,255,255,0)');
      grd.addColorStop(1, 'rgba(255,240,180,.55)');
      ctx.fillStyle = grd;
      ctx.fillRect(gx - 160, GROUND_Y - 300, 320, 300);
      ctx.restore();
    }
  }

  function drawPlatforms(cam, T) {
    for (const pl of G.platforms) {
      const x = pl.x - cam, y = pl.y;
      if (x > W + 100 || x + pl.w < -100) continue;
      ctx.fillStyle = 'rgba(30,45,75,.16)';
      roundRect(x + 6, y + 12, pl.w, pl.h, 10); ctx.fill();
      ctx.fillStyle = T.plat;
      roundRect(x, y, pl.w, pl.h, 10); ctx.fill();
      ctx.fillStyle = T.platTop;
      roundRect(x, y, pl.w, 10, 8); ctx.fill();
    }
  }

  function drawDecos(cam, T) {
    for (const d of G.decos) {
      const x = d.x - cam;
      if (x < -60 || x > W + 60) continue;
      const y = d.y;
      if (d.kind === 'bush') {
        ctx.fillStyle = 'rgba(255,255,255,.22)';
        ctx.beginPath();
        ctx.ellipse(x, y, 26 * d.s, 17 * d.s, 0, 0, 6.2832);
        ctx.fill();
      } else if (d.kind === 'flower') {
        ctx.fillStyle = ['#ffd0e0', '#fff0b8', '#d6c4ff'][Math.floor(d.c * 3)];
        for (let i = 0; i < 5; i++) {
          const a = i / 5 * 6.2832;
          ctx.beginPath();
          ctx.ellipse(x + Math.cos(a) * 6 * d.s, y + Math.sin(a) * 6 * d.s, 5 * d.s, 5 * d.s, 0, 0, 6.2832);
          ctx.fill();
        }
        ctx.fillStyle = '#fff6c8';
        ctx.beginPath(); ctx.arc(x, y, 3.5 * d.s, 0, 6.2832); ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,.35)';
        ctx.lineWidth = 3 * d.s;
        ctx.beginPath();
        ctx.moveTo(x, y + 16 * d.s);
        ctx.quadraticCurveTo(x + 6 * d.s, y, x + 2 * d.s, y - 14 * d.s);
        ctx.stroke();
      }
    }
  }

  /* ---------------- 玩家 ---------------- */
  function drawPlayer(cam) {
    const P = G.player;
    const ck = G.char;
    const x = P.x - cam, y = P.y;

    // 影子
    ctx.save();
    ctx.fillStyle = 'rgba(20,30,50,.18)';
    ctx.beginPath();
    ctx.ellipse(x, GROUND_Y + 6, 34, 9, 0, 0, 6.2832);
    ctx.fill();
    ctx.restore();

    let act = 'idle';
    if (P.win) act = 'victory';
    else if (P.hurtAnim > 0) act = 'hit';
    else if (P.atkAnim > 0) act = 'attack';
    else if (!P.onGround) act = 'jump';
    else if (Math.abs(P.vx) > 30) act = 'walk';

    let idx = 0;
    const frames = SPR[ck] && SPR[ck][act];
    if (frames && frames.length > 1) {
      const fps = act === 'walk' ? 8 : 4;
      idx = Math.floor(P.anim * fps) % frames.length;
    }
    const img = frames ? frames[idx] : null;

    const drawH = P.shrink ? 106 : 168;
    ctx.save();
    ctx.translate(x, y + 4);
    if (P.invuln > 0 && Math.floor(P.invuln * 14) % 2 === 0) ctx.globalAlpha = 0.4;
    if (img && img.complete && img.naturalWidth) {
      const hh = drawH, ww = hh * (img.naturalWidth / img.naturalHeight);
      ctx.drawImage(img, -ww / 2, -hh, ww, hh);
    } else {
      // 占位
      ctx.fillStyle = CHARS[ck].tint;
      roundRect(-30, -130, 60, 130, 24); ctx.fill();
    }
    ctx.restore();

    // 变小时脚下的小气流
    if (P.shrink) {
      ctx.save();
      ctx.globalAlpha = 0.6;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(x + 18 + i * 4, y - 14 - i * 9, 7, -0.6, 1.6);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 出招瞬间的枪口微光（弹道单独绘制）
    if (P.atkAnim > 0) {
      const p = 1 - P.atkAnim / 0.26;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.fillStyle = ATTACK_COLORS[ck].glow;
      ctx.beginPath();
      ctx.arc(x + 34, y - (P.shrink ? 62 : 92), 16 - p * 8, 0, 6.2832);
      ctx.fill();
      ctx.restore();
    }
  }

  /* ---------------- 攻击弹道 ---------------- */
  const ATTACK_COLORS = {
    lumi: { main: '#4fb6ff', glow: 'rgba(110,200,255,.85)' },
    mian: { main: '#ffc35c', glow: 'rgba(255,205,120,.85)' },
    shan: { main: '#ffe14d', glow: 'rgba(255,235,110,.9)' },
  };

  function drawShots(cam) {
    for (const s of G.shots) {
      const x = s.x - cam, y = s.y;
      if (x < -60 || x > W + 60) continue;
      const p = clamp(s.travelled / SHOT_RANGE, 0, 1);
      ctx.save();
      ctx.globalAlpha = 1 - p * 0.35;
      if (s.kind === 'lumi') {
        // 蓝色电波
        const c = ATTACK_COLORS.lumi;
        ctx.strokeStyle = c.main;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(x, y, 13, -1.1, 1.1);
        ctx.stroke();
        ctx.globalAlpha *= 0.55;
        ctx.strokeStyle = '#dff3ff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x - 7, y, 19, -0.9, 0.9);
        ctx.stroke();
        ctx.globalAlpha = 1 - p;
        ctx.fillStyle = c.glow;
        ctx.beginPath();
        ctx.arc(x, y, 7 + Math.sin(s.anim * 26) * 1.5, 0, 6.2832);
        ctx.fill();
      } else if (s.kind === 'mian') {
        // 甩出的零食袋
        ctx.translate(x, y + Math.sin(s.anim * 18) * 4);
        ctx.rotate(s.anim * 9);
        ctx.fillStyle = '#ffcb63';
        roundRect(-11, -13, 22, 26, 5); ctx.fill();
        ctx.fillStyle = '#fff3d6';
        roundRect(-11, -4, 22, 8, 3); ctx.fill();
        ctx.fillStyle = '#e0912f';
        ctx.beginPath();
        ctx.moveTo(-4, -13); ctx.lineTo(4, -13); ctx.lineTo(0, -19); ctx.closePath();
        ctx.fill();
      } else {
        // 黄色闪电
        ctx.strokeStyle = ATTACK_COLORS.shan.main;
        ctx.lineWidth = 5;
        ctx.lineJoin = 'round';
        ctx.shadowColor = 'rgba(255,235,110,.9)';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(x - 14, y - 16);
        ctx.lineTo(x - 2, y - 4);
        ctx.lineTo(x - 9, y - 2);
        ctx.lineTo(x + 6, y + 14);
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#fffbe0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 11, y - 13);
        ctx.lineTo(x + 3, y + 9);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /* ---------------- 小怪兽 ---------------- */
  function drawMonsters(cam) {
    for (const m of G.monsters) {
      const x = m.x - cam;
      if (x < -140 || x > W + 140) continue;
      ctx.save();
      if (!m.alive) {
        const a = clamp(1 - m.dieAnim / 0.4, 0, 1);
        ctx.globalAlpha = a;
        ctx.translate(x, m.y - m.h * 0.5);
        ctx.scale(0.4 + a * 0.6, 0.4 + a * 0.6);
        ctx.translate(-x, -(m.y - m.h * 0.5));
      }
      // 影子（地面的小怪兽才画）
      if (!m.flying) {
        ctx.fillStyle = 'rgba(20,30,50,.16)';
        ctx.beginPath();
        ctx.ellipse(x, GROUND_Y + 5, m.w * 0.55, 7, 0, 0, 6.2832);
        ctx.fill();
      }

      const bounce = m.alive ? Math.sin(m.phase) * 0.05 : 0;
      ctx.translate(x, m.y);
      ctx.scale(m.dir, 1);
      ctx.scale(1, 1 + bounce * (m.onGround ? 1 : 0));
      if (m.kind === 'bun') drawBun(m);
      else if (m.kind === 'cat') drawCat(m);
      else if (m.kind === 'hedge') drawHedge(m);
      else if (m.kind === 'bird') drawBird(m);
      else if (m.kind === 'owl') drawOwl(m);
      else drawSwallow(m);
      ctx.restore();
    }
  }

  /* ---------------- 飞行小兽 ---------------- */
  function drawBird(m) {
    const s = m.w / 62;
    const flap = Math.sin(m.phase * 2.2);
    // 翅膀
    ctx.fillStyle = '#8ec9f0';
    ctx.beginPath();
    ctx.moveTo(-4 * s, -20 * s);
    ctx.quadraticCurveTo(-40 * s, (-38 - flap * 16) * s, -46 * s, (-14 - flap * 8) * s);
    ctx.quadraticCurveTo(-24 * s, -12 * s, -4 * s, -16 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6fb3e0';
    ctx.beginPath();
    ctx.moveTo(4 * s, -20 * s);
    ctx.quadraticCurveTo(34 * s, (-40 - flap * 16) * s, 42 * s, (-16 - flap * 8) * s);
    ctx.quadraticCurveTo(22 * s, -12 * s, 4 * s, -16 * s);
    ctx.closePath(); ctx.fill();
    // 身体
    ctx.fillStyle = '#bfe6ff';
    ctx.beginPath(); ctx.ellipse(0, -18 * s, 20 * s, 16 * s, 0, 0, 6.2832); ctx.fill();
    // 头
    ctx.fillStyle = '#d7f0ff';
    ctx.beginPath(); ctx.arc(13 * s, -30 * s, 11 * s, 0, 6.2832); ctx.fill();
    // 喙
    ctx.fillStyle = '#ffb648';
    ctx.beginPath();
    ctx.moveTo(22 * s, -30 * s); ctx.lineTo(32 * s, -26 * s); ctx.lineTo(22 * s, -22 * s);
    ctx.closePath(); ctx.fill();
    // 眼
    ctx.fillStyle = '#2f4258';
    ctx.beginPath(); ctx.arc(16 * s, -33 * s, 2.8 * s, 0, 6.2832); ctx.fill();
    // 尾
    ctx.fillStyle = '#8ec9f0';
    ctx.beginPath();
    ctx.moveTo(-18 * s, -18 * s); ctx.lineTo(-36 * s, -26 * s); ctx.lineTo(-32 * s, -12 * s);
    ctx.closePath(); ctx.fill();
  }

  function drawOwl(m) {
    const s = m.w / 58;
    const flap = Math.sin(m.phase * 1.6);
    // 翅膀
    ctx.fillStyle = '#8a6bb0';
    ctx.beginPath();
    ctx.ellipse(-20 * s, (-22 - flap * 3) * s, 12 * s, 20 * s, 0.5, 0, 6.2832); ctx.fill();
    ctx.beginPath();
    ctx.ellipse(20 * s, (-22 - flap * 3) * s, 12 * s, 20 * s, -0.5, 0, 6.2832); ctx.fill();
    // 身体
    ctx.fillStyle = '#a98bcf';
    ctx.beginPath(); ctx.ellipse(0, -22 * s, 20 * s, 24 * s, 0, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#e8dcff';
    ctx.beginPath(); ctx.ellipse(2 * s, -16 * s, 13 * s, 16 * s, 0, 0, 6.2832); ctx.fill();
    // 眼罩
    ctx.fillStyle = '#f0e6ff';
    ctx.beginPath(); ctx.arc(-6 * s, -32 * s, 8 * s, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.arc(8 * s, -32 * s, 8 * s, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#33304a';
    ctx.beginPath(); ctx.arc(-6 * s, -32 * s, 4 * s, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.arc(8 * s, -32 * s, 4 * s, 0, 6.2832); ctx.fill();
    // 喙
    ctx.fillStyle = '#ffbe4d';
    ctx.beginPath();
    ctx.moveTo(0, -26 * s); ctx.lineTo(6 * s, -19 * s); ctx.lineTo(-6 * s, -19 * s);
    ctx.closePath(); ctx.fill();
    // 耳羽
    ctx.fillStyle = '#8a6bb0';
    ctx.beginPath(); ctx.moveTo(-16 * s, -44 * s); ctx.lineTo(-8 * s, -52 * s); ctx.lineTo(-4 * s, -42 * s); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(16 * s, -44 * s); ctx.lineTo(10 * s, -52 * s); ctx.lineTo(4 * s, -42 * s); ctx.closePath(); ctx.fill();
  }

  function drawSwallow(m) {
    const s = m.w / 54;
    const flap = Math.sin(m.phase * 3);
    // 翅膀（尖长）
    ctx.fillStyle = '#4f6d99';
    ctx.beginPath();
    ctx.moveTo(0, -16 * s);
    ctx.quadraticCurveTo(-34 * s, (-40 - flap * 18) * s, -52 * s, (-20 - flap * 10) * s);
    ctx.quadraticCurveTo(-28 * s, -10 * s, 0, -12 * s);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -16 * s);
    ctx.quadraticCurveTo(30 * s, (-42 - flap * 18) * s, 48 * s, (-22 - flap * 10) * s);
    ctx.quadraticCurveTo(26 * s, -10 * s, 0, -12 * s);
    ctx.closePath(); ctx.fill();
    // 身体
    ctx.fillStyle = '#eaf3ff';
    ctx.beginPath(); ctx.ellipse(0, -18 * s, 17 * s, 12 * s, 0, 0, 6.2832); ctx.fill();
    // 头
    ctx.fillStyle = '#2f4a70';
    ctx.beginPath(); ctx.arc(12 * s, -26 * s, 8 * s, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#ffb648';
    ctx.beginPath();
    ctx.moveTo(19 * s, -26 * s); ctx.lineTo(27 * s, -23 * s); ctx.lineTo(19 * s, -20 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(14 * s, -28 * s, 2.2 * s, 0, 6.2832); ctx.fill();
    // 剪刀尾
    ctx.fillStyle = '#4f6d99';
    ctx.beginPath();
    ctx.moveTo(-14 * s, -18 * s); ctx.lineTo(-34 * s, -30 * s); ctx.lineTo(-26 * s, -14 * s);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-14 * s, -16 * s); ctx.lineTo(-34 * s, -8 * s); ctx.lineTo(-24 * s, -18 * s);
    ctx.closePath(); ctx.fill();
  }

  function drawBun(m) {
    const s = m.w / 54;
    // 耳朵
    ctx.fillStyle = '#fdfdff';
    ctx.beginPath(); ctx.ellipse(-12 * s, -62 * s, 7 * s, 24 * s, 0.16, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.ellipse(10 * s, -64 * s, 7 * s, 24 * s, -0.12, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#ffd6e2';
    ctx.beginPath(); ctx.ellipse(-12 * s, -62 * s, 3 * s, 15 * s, 0.16, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.ellipse(10 * s, -64 * s, 3 * s, 15 * s, -0.12, 0, 6.2832); ctx.fill();
    // 身体
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, -24 * s, 26 * s, 26 * s, 0, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#f4f6fb';
    ctx.beginPath(); ctx.ellipse(0, -16 * s, 20 * s, 17 * s, 0, 0, 6.2832); ctx.fill();
    // 眼睛 + 腮红
    ctx.fillStyle = '#37405c';
    ctx.beginPath(); ctx.arc(-8 * s, -30 * s, 3.6 * s, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.arc(8 * s, -30 * s, 3.6 * s, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#ff9fb5';
    ctx.beginPath(); ctx.arc(-15 * s, -22 * s, 4.6 * s, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.arc(15 * s, -22 * s, 4.6 * s, 0, 6.2832); ctx.fill();
    // 嘴
    ctx.strokeStyle = '#37405c'; ctx.lineWidth = 1.8 * s;
    ctx.beginPath(); ctx.arc(0, -25 * s, 4 * s, 0.2, 2.94); ctx.stroke();
  }

  function drawCat(m) {
    const s = m.w / 62;
    ctx.fillStyle = '#9aa6c4';
    ctx.beginPath(); ctx.moveTo(-22 * s, -44 * s); ctx.lineTo(-26 * s, -64 * s); ctx.lineTo(-8 * s, -50 * s); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(22 * s, -44 * s); ctx.lineTo(26 * s, -64 * s); ctx.lineTo(8 * s, -50 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd0dc';
    ctx.beginPath(); ctx.moveTo(-20 * s, -47 * s); ctx.lineTo(-22 * s, -58 * s); ctx.lineTo(-13 * s, -50 * s); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(20 * s, -47 * s); ctx.lineTo(22 * s, -58 * s); ctx.lineTo(13 * s, -50 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c3cbe4';
    ctx.beginPath(); ctx.ellipse(0, -22 * s, 25 * s, 23 * s, 0, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#e7ecfa';
    ctx.beginPath(); ctx.ellipse(8 * s, -16 * s, 13 * s, 12 * s, 0, 0, 6.2832); ctx.fill();
    // 尾巴
    ctx.strokeStyle = '#9aa6c4'; ctx.lineWidth = 6 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-22 * s, -18 * s);
    ctx.quadraticCurveTo(-42 * s, -26 * s, -34 * s, -48 * s); ctx.stroke();
    // 脸
    ctx.fillStyle = '#37405c';
    ctx.beginPath(); ctx.arc(-7 * s, -28 * s, 3.4 * s, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.arc(9 * s, -28 * s, 3.4 * s, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#ffe3a3';
    ctx.beginPath(); ctx.arc(1 * s, -20 * s, 3 * s, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.4 * s;
    ctx.beginPath();
    ctx.moveTo(-14 * s, -18 * s); ctx.lineTo(-30 * s, -22 * s);
    ctx.moveTo(-14 * s, -14 * s); ctx.lineTo(-30 * s, -12 * s);
    ctx.stroke();
  }

  function drawHedge(m) {
    const s = m.w / 66;
    // 刺
    ctx.fillStyle = '#8a5a3c';
    for (let i = 0; i < 9; i++) {
      const a = -2.6 + i * 0.42;
      const bx = Math.cos(a) * 24 * s, by = -22 * s + Math.sin(a) * 20 * s;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(a) * 12 * s, by + Math.sin(a) * 12 * s);
      ctx.lineTo(bx + Math.cos(a + 0.5) * 5 * s, by + Math.sin(a + 0.5) * 5 * s);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#a4714c';
    ctx.beginPath(); ctx.ellipse(0, -22 * s, 24 * s, 21 * s, 0, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#f2dcc6';
    ctx.beginPath(); ctx.ellipse(7 * s, -18 * s, 15 * s, 13 * s, 0, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#3a2b22';
    ctx.beginPath(); ctx.arc(4 * s, -24 * s, 3.2 * s, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.arc(16 * s, -25 * s, 3.2 * s, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#3a2b22';
    ctx.beginPath(); ctx.arc(22 * s, -18 * s, 3.4 * s, 0, 6.2832); ctx.fill();
    // 小脚
    ctx.fillStyle = '#7a4b30';
    ctx.beginPath(); ctx.ellipse(-10 * s, -2 * s, 7 * s, 5 * s, 0, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.ellipse(10 * s, -2 * s, 7 * s, 5 * s, 0, 0, 6.2832); ctx.fill();
  }

  /* ---------------- 道具 ---------------- */
  function drawItems(cam) {
    for (const it of G.items) {
      const x = it.x - cam;
      if (x < -80 || x > W + 80) continue;
      const bob = Math.sin(it.bob) * 5;
      const y = it.y - 30 + bob;
      ctx.save();
      // 可拾取范围内：画一圈提示光圈
      if (it === G.nearItem) {
        const pulse = 1 + Math.sin(it.bob * 2) * 0.08;
        ctx.strokeStyle = 'rgba(120, 245, 205, .95)';
        ctx.lineWidth = 3;
        ctx.setLineDash([7, 6]);
        ctx.beginPath(); ctx.arc(x, y, 34 * pulse, 0, 6.2832); ctx.stroke();
        ctx.setLineDash([]);
      }
      // 光晕
      const cols = { heart: 'rgba(255,120,150,.32)', speed: 'rgba(110,220,255,.32)', jump: 'rgba(150,240,120,.32)' };
      ctx.fillStyle = cols[it.type];
      ctx.beginPath(); ctx.arc(x, y, 26, 0, 6.2832); ctx.fill();
      if (it.type === 'heart') {
        ctx.fillStyle = '#ff6b8a';
        heartPath(ctx, x, y, 13);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.65)';
        ctx.beginPath(); ctx.arc(x - 4, y - 4, 3, 0, 6.2832); ctx.fill();
      } else if (it.type === 'speed') {
        ctx.fillStyle = '#57d4ff';
        ctx.beginPath();
        ctx.moveTo(x + 2, y - 15); ctx.lineTo(x - 9, y + 2); ctx.lineTo(x - 1, y + 2);
        ctx.lineTo(x - 3, y + 15); ctx.lineTo(x + 10, y - 3); ctx.lineTo(x + 2, y - 3);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.7)';
        ctx.beginPath(); ctx.arc(x, y - 2, 2.4, 0, 6.2832); ctx.fill();
      } else {
        ctx.strokeStyle = '#79d94f'; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x - 8, y + 10);
        ctx.lineTo(x - 8, y - 6);
        ctx.moveTo(x + 8, y + 10);
        ctx.lineTo(x + 8, y - 6);
        ctx.stroke();
        // 弹簧圈
        ctx.beginPath();
        for (let i = 0; i < 3; i++) {
          ctx.moveTo(x - 8, y + 8 - i * 6);
          ctx.lineTo(x + 8, y + 5 - i * 6);
        }
        ctx.stroke();
        ctx.fillStyle = '#bdf58e';
        ctx.beginPath(); ctx.ellipse(x, y - 12, 13, 7, 0, 0, 6.2832); ctx.fill();
      }
      ctx.restore();
    }
  }

  function heartPath(c, x, y, s) {
    c.beginPath();
    c.moveTo(x, y + s * 0.85);
    c.bezierCurveTo(x - s * 1.5, y - s * 0.25, x - s * 0.55, y - s * 1.25, x, y - s * 0.42);
    c.bezierCurveTo(x + s * 0.55, y - s * 1.25, x + s * 1.5, y - s * 0.25, x, y + s * 0.85);
    c.closePath();
  }

  /* ---------------- 漩涡终点 ---------------- */
  function drawVortex(cam) {
    const V = G.vortex;
    const x = V.x - cam, y = V.y;
    const a = V.alpha;
    ctx.save();
    ctx.globalAlpha = a;
    // 光晕
    const grd = ctx.createRadialGradient(x, y, 4, x, y, 120);
    grd.addColorStop(0, 'rgba(255,255,255,.95)');
    grd.addColorStop(0.35, 'rgba(255,240,150,.75)');
    grd.addColorStop(0.75, 'rgba(255,215,90,.28)');
    grd.addColorStop(1, 'rgba(255,200,60,0)');
    ctx.fillStyle = grd;
    ctx.beginPath(); ctx.arc(x, y, 120, 0, 6.2832); ctx.fill();

    // 旋涡弧
    for (let i = 0; i < 4; i++) {
      const r = 26 + i * 15;
      const rot = V.rot * (i % 2 === 0 ? 1 : -1.25) + i * 1.1;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,.95)' : 'rgba(255,226,120,.95)';
      ctx.lineWidth = 8 - i * 1.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(x, y, r, rot, rot + 3.6);
      ctx.stroke();
    }
    // 中心
    ctx.fillStyle = '#fffdf0';
    ctx.beginPath(); ctx.arc(x, y, 12 + Math.sin(V.rot * 3) * 2, 0, 6.2832); ctx.fill();

    // 环绕粒子
    for (let i = 0; i < 7; i++) {
      const ang = V.rot * 1.7 + i * 0.9;
      const rr = 34 + ((V.rot * 40 + i * 26) % 70);
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.9)' : 'rgba(255,230,140,.9)';
      ctx.beginPath();
      ctx.arc(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr * 0.92, 3.4, 0, 6.2832);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawParticles(cam) {
    for (const p of G.particles) {
      const x = p.x - cam;
      if (x < -40 || x > W + 40) continue;
      ctx.globalAlpha = clamp(p.life * 2.2, 0, 1);
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(x, p.y, p.s, 0, 6.2832);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* =========================================================
   * HUD
   * ========================================================= */
  const heartsEl = $('hearts');
  function buildHearts() {
    heartsEl.innerHTML = '';
    for (let i = 0; i < 5; i++) {
      const d = document.createElement('div');
      d.className = 'heart';
      d.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.1-8-10.4A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 3.6C20 15.9 12 21 12 21z" fill="#ff6b8a" stroke="#fff" stroke-width="1.4"/></svg>';
      heartsEl.appendChild(d);
    }
  }
  function updateHearts(hurt, heal) {
    const P = G.player;
    if (!P) return;
    [...heartsEl.children].forEach((el, i) => {
      el.classList.toggle('off', i >= P.hp);
      if (hurt && i === P.hp) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
      if (heal && i === P.hp - 1) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
    });
  }
  function updateBuffs() {
    const P = G.player;
    const el = $('buffs');
    if (!P) { el.innerHTML = ''; return; }
    let html = '';
    if (P.speedStacks) html += `<div class="buff-chip">⚡ 加速 ×${P.speedStacks}</div>`;
    if (P.jumpStacks) html += `<div class="buff-chip">🪄 跳跃 ×${P.jumpStacks}</div>`;
    el.innerHTML = html;
  }
  function updateHUD() {
    $('timerText').textContent = fmtTime(G.t);
    const P = G.player;
    if (!P) return;
    // 攻击按钮只显示「攻击」文字，冷却用灰化 + 外圈进度表示
    const btn = document.querySelector('.pad-right .attack');
    if (P.atkCd > 0) {
      btn.classList.add('cooling');
      btn.style.setProperty('--cd', String(Math.round((1 - P.atkCd / ATTACK_CD) * 100)));
    } else {
      btn.classList.remove('cooling');
      btn.style.setProperty('--cd', '100');
    }
    // 身边有可拾取的道具时，拾取键高亮
    const pk = document.querySelector('.pad-right .pickup');
    if (pk) pk.classList.toggle('ready', !!G.nearItem);
  }

  /* =========================================================
   * 输入
   * ========================================================= */
  const keys = { left: false, right: false, down: false, up: false };
  let lastJumpAt = 0;

  function tryJump() {
    const P = G.player;
    if (!G.running || G.paused || G.ended || !P) return;
    if (P.jumps <= 0) return;
    const second = !P.onGround;
    P.vy = -(second ? JUMP2_V : JUMP_V) * P.jumpMul;
    P.jumps -= 1;
    P.onGround = false;
    lastJumpAt = performance.now();
    sfx(second ? 'jump2' : 'jump');
    for (let i = 0; i < 6; i++) {
      G.particles.push({
        x: P.x + (Math.random() - 0.5) * 34, y: P.y - 4,
        vx: (Math.random() - 0.5) * 120, vy: Math.random() * 60,
        life: 0.3, g: 200, c: 'rgba(255,255,255,.9)', s: 3 + Math.random() * 3,
      });
    }
  }

  function tryAttack() {
    const P = G.player;
    if (!G.running || G.paused || G.ended || !P) return;
    if (P.atkCd > 0) return;
    P.atkCd = ATTACK_CD;
    P.atkAnim = 0.26;
    // 每个角色的弹道不同，统一只向右、射程 1m
    G.shots.push({
      kind: G.char,
      x: P.x + 30,
      y: P.y - (P.shrink ? 62 : 92),
      vx: SHOT_SPEED,
      travelled: 0,
      anim: 0,
      dead: false,
    });
    sfx('atk');
  }

  /* 下键：切换变小 / 恢复（一直保持） */
  function toggleShrink() {
    const P = G.player;
    if (!G.running || G.paused || G.ended || !P) return;
    P.shrink = !P.shrink;
    for (let i = 0; i < 8; i++) {
      G.particles.push({
        x: P.x + (Math.random() - 0.5) * 40, y: P.y - Math.random() * 60,
        vx: (Math.random() - 0.5) * 90, vy: -40 - Math.random() * 60,
        life: 0.35, g: 120, c: 'rgba(255,255,255,.85)', s: 3 + Math.random() * 3,
      });
    }
    sfx(P.shrink ? 'shrink' : 'jump');
  }

  // 触屏按钮
  document.querySelectorAll('.pad-btn').forEach((btn) => {
    const key = btn.dataset.key;
    const down = (e) => {
      e.preventDefault();
      btn.classList.add('on');
      if (key === 'jump') tryJump();
      else if (key === 'attack') tryAttack();
      else if (key === 'pickup') pickupNearby();
      else if (key === 'left') keys.left = true;
      else if (key === 'right') keys.right = true;
      else if (key === 'down') toggleShrink();
      if (btn.setPointerCapture && e.pointerId !== undefined) {
        try { btn.setPointerCapture(e.pointerId); } catch (_) { /* 忽略 */ }
      }
    };
    const up = (e) => {
      if (e) e.preventDefault();
      btn.classList.remove('on');
      if (key === 'left') keys.left = false;
      else if (key === 'right') keys.right = false;
      else if (key === 'down') keys.down = false;
    };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('pointerleave', (e) => { if (e.buttons === 0) up(e); });
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  /* ---------------- 摇杆（蛋仔式：上跳 / 下变小 / 左右走） ---------------- */
  const stickEl = $('stick');
  const stickKnob = $('stickKnob');
  const STICK_DEAD = 0.26;          // 左右死区
  let stickPointer = null;
  let jumpArmed = true, shrinkArmed = true;

  function stickReset() {
    stickPointer = null;
    keys.left = false; keys.right = false;
    jumpArmed = true; shrinkArmed = true;
    if (stickEl) stickEl.classList.remove('active');
    if (stickKnob) stickKnob.style.transform = 'translate(-50%, -50%)';
  }

  function stickApply(e) {
    if (!stickEl) return;
    const r = stickEl.getBoundingClientRect();
    if (!r.width) return;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const max = r.width * 0.34;
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    if (stickKnob) stickKnob.style.transform = `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px))`;
    const nx = dx / max, ny = dy / max;
    keys.left = nx < -STICK_DEAD;
    keys.right = nx > STICK_DEAD;
    // 往上推 → 跳跃（回中后可再次触发，可打二段跳）
    if (ny < -0.55) {
      if (jumpArmed) { jumpArmed = false; tryJump(); }
    } else if (ny > -0.2) jumpArmed = true;
    // 往下推 → 变小 / 恢复
    if (ny > 0.55) {
      if (shrinkArmed) { shrinkArmed = false; toggleShrink(); }
    } else if (ny < 0.2) shrinkArmed = true;
  }

  if (stickEl) {
    stickEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      stickPointer = e.pointerId;
      stickEl.classList.add('active');
      if (stickEl.setPointerCapture) { try { stickEl.setPointerCapture(e.pointerId); } catch (_) { /* 忽略 */ } }
      stickApply(e);
    });
    stickEl.addEventListener('pointermove', (e) => {
      if (stickPointer === null || e.pointerId !== stickPointer) return;
      e.preventDefault();
      stickApply(e);
    });
    const end = (e) => {
      if (stickPointer === null) return;
      if (e && e.pointerId !== undefined && e.pointerId !== stickPointer) return;
      stickReset();
    };
    stickEl.addEventListener('pointerup', end);
    stickEl.addEventListener('pointercancel', end);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    stickEl.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // 键盘
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') { keys.left = true; e.preventDefault(); }
    else if (k === 'arrowright' || k === 'd') { keys.right = true; e.preventDefault(); }
    else if (k === 'arrowdown' || k === 's') { toggleShrink(); e.preventDefault(); }
    else if (k === 'arrowup' || k === 'w' || k === ' ') { tryJump(); e.preventDefault(); }
    else if (k === 'j' || k === 'k' || k === 'enter') { tryAttack(); e.preventDefault(); }
    else if (k === 'p') { pickupNearby(); e.preventDefault(); }
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') keys.left = false;
    else if (k === 'arrowright' || k === 'd') keys.right = false;
  });

  /* =========================================================
   * 界面
   * ========================================================= */
  /* ---------------- 页面切换 ---------------- */
  let selectedLevel = 1;
  let rankTabLevel = 1;

  const SCREENS = { home: 'home', nick: 'screenNick', char: 'screenChar', level: 'screenLevel', rank: 'screenRank' };

  function hideAllScreens() {
    Object.keys(SCREENS).forEach((k) => $(SCREENS[k]).classList.add('hidden'));
  }

  function showScreen(name) {
    hideAllScreens();
    if (name === 'nick') { renderNick(); }
    else if (name === 'char') { renderCharPage(); }
    else if (name === 'level') { renderLevelPage(); }
    else if (name === 'rank') { renderRankPage(rankTabLevel); }
    else { renderMenu(); }
    $(SCREENS[name]).classList.remove('hidden');
  }

  function renderMenu() {
    $('menuNick').textContent = SAVE.nick || '未登录';
    $('menuChar').textContent = CHARS[SAVE.char].name;
    const lv = LEVELS[Math.min(selectedLevel, LEVELS.length) - 1];
    $('menuLevel').textContent = `第 ${lv.id} 关 · ${lv.name}`;
    document.querySelectorAll('.theme-chip').forEach((c) => {
      c.classList.toggle('active', c.dataset.theme === SAVE.theme);
    });
  }

  /* ---------------- 主菜单主题 ---------------- */
  function applyTheme(name) {
    if (!['warm', 'cool', 'rainbow'].includes(name)) name = 'warm';
    SAVE.theme = name;
    saveNow();
    stage.classList.remove('theme-warm', 'theme-cool', 'theme-rainbow');
    if (name !== 'warm') stage.classList.add('theme-' + name);
    document.querySelectorAll('.theme-chip').forEach((c) => {
      c.classList.toggle('active', c.dataset.theme === name);
    });
  }
  document.querySelectorAll('.theme-chip').forEach((c) => {
    c.addEventListener('click', () => {
      applyTheme(c.dataset.theme);
      toastTip('已切换到' + c.textContent);
    });
  });

  function renderNick() {
    $('nickInput').value = SAVE.nick || '';
    $('loginTip').textContent = SAVE.nick ? `当前昵称：${SAVE.nick}` : '当前状态：未登录';
  }

  /* ---------------- 角色选择页 ---------------- */
  function renderCharPage() {
    const cl = $('charList');
    cl.innerHTML = '';
    const speedText = (c) => (c.speed === 1 ? '正常' : (c.speed > 1 ? '比鲁米快 0.5 倍' : '比鲁米慢 0.5 倍'));
    CHAR_ORDER.forEach((ck) => {
      const c = CHARS[ck];
      const unlocked = SAVE.unlockedChars.includes(ck);
      const div = document.createElement('div');
      div.className = 'char-item' + (SAVE.char === ck ? ' active' : '') + (unlocked ? '' : ' locked');
      div.innerHTML = `
        <div class="char-img"><img src="${sprPath(ck, 'idle')}" alt="${c.short}"></div>
        <div class="char-nick">${c.name}</div>
        <div class="char-state">${unlocked ? (SAVE.char === ck ? '已选择' : '点击选择') : `闯过第 ${c.unlockLevel} 关解锁`}</div>
        <div class="char-intro">速度：${speedText(c)}<br>攻击：${c.atk}<br>${c.intro}</div>
        <button class="btn ghost small" style="padding:5px 12px;font-size:12px;box-shadow:none;background:#eaf2ff;">介绍</button>
        ${unlocked ? '' : '<div class="char-lock">🔒 未解锁</div>'}`;
      div.addEventListener('click', (e) => {
        if (e.target.tagName === 'BUTTON') { openCharIntro(ck); return; }
        if (!unlocked) { toastTip(`闯过第 ${c.unlockLevel} 关即可解锁 ${c.name}`); return; }
        SAVE.char = ck; saveNow(); renderCharPage();
        toastTip(`已选择 ${c.name}`);
      });
      cl.appendChild(div);
    });
  }

  /* ---------------- 关卡选择页 ---------------- */
  function renderLevelPage() {
    const ll = $('levelList');
    ll.innerHTML = '';
    LEVELS.forEach((lv) => {
      const unlocked = lv.id <= SAVE.unlockedLevel;
      const recs = SAVE.records[lv.id] || [];
      const best = recs.length ? fmtTime(recs[0].time) : '';
      const div = document.createElement('div');
      div.className = 'level-item' + (unlocked ? '' : ' locked') + (lv.id === selectedLevel ? ' active' : '');
      div.innerHTML = `
        <div class="level-no">${unlocked ? lv.id : '🔒'}</div>
        <div class="level-name">${lv.name}</div>
        <div class="level-best">${best ? '最佳 ' + best : ''}</div>`;
      div.addEventListener('click', () => {
        if (!unlocked) { toastTip('先通过前面的关卡才能进入哦'); return; }
        selectedLevel = lv.id; renderLevelPage();
      });
      ll.appendChild(div);
    });
    $('btnStart').disabled = !SAVE.nick;
    $('btnStart').textContent = SAVE.nick ? `开始第 ${selectedLevel} 关` : '请先登录昵称';
  }

  /* ---------------- 排行榜页 ---------------- */
  function renderRankPage(levelId) {
    rankTabLevel = levelId;
    const tabs = $('rankTabs');
    tabs.innerHTML = '';
    LEVELS.forEach((lv) => {
      const b = document.createElement('button');
      b.className = 'rank-tab' + (lv.id === levelId ? ' active' : '');
      b.textContent = `第${lv.id}关 ${lv.name}`;
      b.addEventListener('click', () => renderRankPage(lv.id));
      tabs.appendChild(b);
    });
    const list = $('rankList');
    const recs = (SAVE.records[levelId] || []).slice().sort((a, b) => a.time - b.time);
    if (!recs.length) {
      list.innerHTML = '<div class="rank-empty">这一关还没有成绩，快去创造纪录吧！</div>';
      return;
    }
    list.innerHTML = recs.slice(0, 30).map((r, i) => {
      const cls = i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : '';
      const me = SAVE.nick && r.name === SAVE.nick ? ' me' : '';
      return `<div class="rank-row${me}">
        <div class="rk ${cls}">${i + 1}</div>
        <div>${escapeHtml(r.name)}</div>
        <div class="rt">${fmtTime(r.time)}</div>
        <div style="text-align:right;color:#8a9ab8;">${CHARS[r.char] ? CHARS[r.char].short : '—'}</div>
      </div>`;
    }).join('');
  }

  function toastTip(text) {
    const d = document.createElement('div');
    d.textContent = text;
    d.style.cssText = 'position:absolute;left:50%;top:76px;transform:translateX(-50%);background:rgba(30,45,75,.86);color:#fff;padding:10px 18px;border-radius:20px;font-size:14px;z-index:80;pointer-events:none;';
    stage.appendChild(d);
    setTimeout(() => { d.style.transition = 'opacity .4s'; d.style.opacity = '0'; }, 1300);
    setTimeout(() => d.remove(), 1800);
  }

  function login() {
    const v = $('nickInput').value.trim();
    if (!v) { toastTip('请输入昵称'); return; }
    if (v.length > 8) { toastTip('昵称最多 8 个字'); return; }
    SAVE.nick = v; saveNow(); renderNick(); toastTip('登录成功，' + v);
    setTimeout(() => showScreen('home'), 520);
  }
  $('btnLogin').addEventListener('click', login);
  $('nickInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') login(); });

  function openCharIntro(ck) {
    const c = CHARS[ck];
    $('charName').textContent = c.name;
    $('charIntro').textContent = c.intro;
    $('charPic').src = sprPath(ck, 'idle');
    showModal('modalChar');
  }

  /* ---------------- 弹窗控制 ---------------- */
  const MODALS = ['modalTip', 'modalWin', 'modalLose', 'modalChar'];
  function showModal(id) {
    $('overlay').classList.remove('hidden');
    MODALS.forEach((m) => { $(m).classList.toggle('show', m === id); });
    G.paused = true;
  }
  function closeModal() {
    $('overlay').classList.add('hidden');
    MODALS.forEach((m) => $(m).classList.remove('show'));
    if (G.running) G.paused = false;
  }
  document.querySelectorAll('#overlay [data-close]').forEach((b) => b.addEventListener('click', () => {
    if ($('modalTip').classList.contains('show')) {
      SAVE.tipSeen = true; saveNow();
    }
    closeModal();
  }));

  /* ---------------- 开始 / 结束关卡 ---------------- */
  function startLevel(id) {
    const lv = LEVELS.find((l) => l.id === id);
    if (!lv) return;
    selectedLevel = id;
    SAVE.level = id;
    buildLevel(lv);
    G.char = SAVE.char;
    G.running = true; G.paused = false; G.ended = false;
    stickReset();
    buildHearts(); updateHearts(); updateBuffs(); updateHUD();
    hideAllScreens();
    $('overlay').classList.add('hidden');
    $('hud').classList.remove('hidden');
    $('rotateHint').classList.add('hidden');
    if (id === 1 && !SAVE.tipSeen) {
      setTimeout(() => showModal('modalTip'), 260);
    }
    if (!AC) { try { sfx('pick'); } catch (e) { /* 首次手势前忽略 */ } }
  }

  function goHome() {
    G.running = false; G.paused = true; G.ended = false;
    G.nearItem = null;
    stickReset();
    $('hud').classList.add('hidden');
    $('overlay').classList.add('hidden');
    MODALS.forEach((m) => $(m).classList.remove('show'));
    showScreen('home');
  }

  // 菜单四个入口
  document.querySelectorAll('[data-nav]').forEach((b) => {
    b.addEventListener('click', () => showScreen(b.dataset.nav));
  });
  document.querySelectorAll('[data-back]').forEach((b) => {
    b.addEventListener('click', () => showScreen('home'));
  });

  $('btnStart').addEventListener('click', () => {
    if (!SAVE.nick) { toastTip('请先输入昵称并登录'); showScreen('nick'); return; }
    startLevel(selectedLevel);
  });
  $('btnExitLevel').addEventListener('click', () => { goHome(); });

  // 结算按钮
  $('btnWinNext').addEventListener('click', () => {
    const next = parseInt($('btnWinNext').dataset.next || '1', 10);
    $('overlay').classList.add('hidden');
    MODALS.forEach((m) => $(m).classList.remove('show'));
    startLevel(next);
  });
  $('btnWinRank').addEventListener('click', () => {
    const lv = G.level ? G.level.id : 1;
    closeModal();
    goHome();
    showScreen('rank');
    renderRankPage(lv);
  });
  $('btnWinChar').addEventListener('click', () => {
    closeModal();
    goHome();
    showScreen('char');
    toastTip('选好角色后去关卡页开始闯关～');
  });
  $('btnWinHome').addEventListener('click', goHome);
  $('btnRetry').addEventListener('click', () => {
    const id = G.level.id;
    $('overlay').classList.add('hidden');
    MODALS.forEach((m) => $(m).classList.remove('show'));
    startLevel(id);
  });
  $('btnLoseHome').addEventListener('click', goHome);

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // 关闭遮罩（点击空白关闭提示与介绍）
  $('overlay').addEventListener('click', (e) => {
    if (e.target.id === 'overlay') {
      const open = MODALS.find((m) => $(m).classList.contains('show'));
      if (open === 'modalTip') { SAVE.tipSeen = true; saveNow(); closeModal(); }
      else if (open === 'modalChar') closeModal();
    }
  });

  /* =========================================================
   * 主循环
   * ========================================================= */
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (G.running && !G.paused && !G.ended) update(dt);
    else {
      // 结算后仍让粒子落定
      if (G.ended) {
        for (const p of G.particles) { p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
        G.particles = G.particles.filter((p) => p.life > 0);
      }
    }
    render();
    requestAnimationFrame(loop);
  }

  /* ---------------- 启动 ---------------- */
  loadSave();
  loadSprites();
  fitStage();
  applyTheme(SAVE.theme || 'warm');
  buildHearts();
  showScreen('home');
  requestAnimationFrame(loop);

  // 测试/调试钩子
  window.__MSHXX__ = { G, SAVE, startLevel, goHome, showScreen, LEVELS, CHARS, saveNow };
})();
