/* Извилина — ядро: утилиты, платформа, сохранение прогресса, опыт, достижения, звук и вибрация */
(function () {
  'use strict';

  const KEY = 'izvilina.v1';

  // ---------- платформа ----------
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const platform = isIOS ? 'ios' : isAndroid ? 'android' : 'desktop';

  // ---------- утилиты ----------
  const U = {
    rand: (a, b) => Math.floor(Math.random() * (b - a + 1)) + a,
    pick: arr => arr[Math.floor(Math.random() * arr.length)],
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    esc: s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    plural(n, one, few, many) {
      n = Math.abs(Math.floor(n));
      const m10 = n % 10, m100 = n % 100;
      if (m10 === 1 && m100 !== 11) return one;
      if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
      return many;
    },
    cap: s => s.charAt(0).toUpperCase() + s.slice(1),
    dateKey(d = new Date()) {
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    },
    // жизни — векторные сердечки
    hearts(n, max) {
      const h = on => `<svg class="ic heart ${on ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-9-9.6C2 6.9 4.3 4.5 7.3 4.5c2 0 3.5 1 4.7 2.7 1.2-1.7 2.7-2.7 4.7-2.7 3 0 5.3 2.4 4.3 5.9-1.5 5-9 9.6-9 9.6z"/></svg>`;
      let s = '';
      for (let i = 0; i < max; i++) s += h(i < n);
      return `<span class="lives" aria-label="Жизни: ${n} из ${max}">${s}</span>`;
    },
  };

  // ---------- сохранение ----------
  function defaults() {
    return {
      xp: 0,
      totalPlays: 0,
      games: {},        // id -> { plays, best, history: [] }
      gameData: {},     // id -> произвольные данные игры
      achievements: {}, // id -> дата получения
      streak: { count: 0, best: 0, last: null },
      days: {},         // дата -> сколько игр
      daily: {},        // дата -> true, если задание дня выполнено
      sound: true,
      haptics: true,
      festive: null,    // новогоднее оформление: null — по дате, true/false — вручную
      tutorials: {},    // id игры -> обучение пройдено
      devices: {},      // id устройства -> { xp, plays }: счётчики по устройствам, чтобы при синхронизации ничего не задвоилось
    };
  }

  // ---------- устройство ----------
  // У каждого устройства свой случайный id; опыт и число игр считаются по устройствам и складываются
  const DEVICE = (() => {
    try {
      let id = localStorage.getItem('izvilina.device');
      if (!id) {
        id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
        localStorage.setItem('izvilina.device', id);
      }
      return id;
    } catch (e) { return 'local'; }
  })();

  function normalize(s) {
    if (!s.devices || typeof s.devices !== 'object') s.devices = {};
    const own = s.devices[DEVICE] || (s.devices[DEVICE] = { xp: 0, plays: 0 });
    const sum = key => Object.values(s.devices).reduce((a, d) => a + (Number(d[key]) || 0), 0);
    // прогресс из версии без синхронизации целиком принадлежит этому устройству
    if ((s.xp || 0) > sum('xp')) own.xp += s.xp - sum('xp');
    if ((s.totalPlays || 0) > sum('plays')) own.plays += s.totalPlays - sum('plays');
    s.xp = sum('xp');
    s.totalPlays = sum('plays');
    return s;
  }

  // ---------- новогодний сезон ----------
  function inHolidaySeason(d = new Date()) {
    return (d.getMonth() === 11) || (d.getMonth() === 0 && d.getDate() <= 14);
  }
  function isFestive() {
    if (state.festive === true || state.festive === false) return state.festive;
    return inHolidaySeason();
  }
  function newYear(d = new Date()) {
    const next = new Date(d.getFullYear() + 1, 0, 1);
    const today = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const daysLeft = Math.round((next - today) / 86400000);
    return { daysLeft, after: d.getMonth() === 0 && d.getDate() <= 14, eve: d.getMonth() === 11 && d.getDate() === 31 };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return normalize(Object.assign(defaults(), JSON.parse(raw)));
    } catch (e) { /* хранилище недоступно — играем без сохранения */ }
    return normalize(defaults());
  }

  let state = load();
  const saveHooks = [];

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
    saveHooks.forEach(fn => { try { fn(); } catch (e) { /* ignore */ } });
  }

  function reset() {
    const keep = { sound: state.sound, haptics: state.haptics, festive: state.festive };
    state = normalize(Object.assign(defaults(), keep));
    save();
  }

  // заменить прогресс целиком (после синхронизации); настройки звука и вида остаются свои
  function setState(next) {
    const keep = { sound: state.sound, haptics: state.haptics, festive: state.festive };
    state = normalize(Object.assign(defaults(), next, keep));
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  function addXp(n) {
    state.devices[DEVICE].xp += n;
    state.xp += n;
  }

  // ---------- уровни ----------
  const LEVEL_TITLES = [
    'Новичок', 'Любопытный', 'Сообразительный', 'Смекалистый', 'Мыслитель',
    'Внимательный', 'Стратег', 'Эрудит', 'Аналитик', 'Мастер разума',
    'Гений', 'Профессор', 'Легенда',
  ];

  function levelInfo(xp) {
    let level = 1, need = 100, rest = xp;
    while (rest >= need) {
      rest -= need;
      level++;
      need = 100 + (level - 1) * 50;
    }
    return { level, cur: rest, need, title: LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)] };
  }

  // ---------- игры ----------
  const games = [];
  const CATEGORIES = {
    count: { name: 'Счёт', icon: 'hash', grad: 'linear-gradient(140deg,#8b5cf6 0%,#c026d3 100%)', color: '#9333ea' },
    memory: { name: 'Память', icon: 'layers', grad: 'linear-gradient(140deg,#6366f1 0%,#a855f7 100%)', color: '#6d5cf6' },
    attention: { name: 'Внимание', icon: 'eye', grad: 'linear-gradient(140deg,#a855f7 0%,#ec4899 100%)', color: '#c026d3' },
    logic: { name: 'Логика', icon: 'bulb', grad: 'linear-gradient(140deg,#7c3aed 0%,#4f7cff 100%)', color: '#6d28d9' },
  };

  function registerGame(def) {
    const g = Object.assign({
      better: 'higher',
      format: s => String(s),
      unit: () => 'очков',
      xp: s => 10 + s * 3,
      achievements: [],
    }, def);
    games.push(g);
  }

  const getGame = id => games.find(g => g.id === id);

  function isBetter(game, a, b) {
    if (b === null || b === undefined) return true;
    return game.better === 'lower' ? a < b : a > b;
  }

  function meetsGoal(game, score) {
    const v = game.dailyGoal.value;
    return game.better === 'lower' ? score <= v : score >= v;
  }

  // 0..1+ — насколько результат близок к «хорошему» (цели дня)
  function rating(game, score) {
    const v = game.dailyGoal.value;
    if (game.better === 'lower') return score > 0 ? v / score : 0;
    return v > 0 ? score / v : 0;
  }

  function gameStats(id) {
    return state.games[id] || { plays: 0, best: null, history: [] };
  }

  function gameData(id) {
    if (!state.gameData[id]) state.gameData[id] = {};
    return state.gameData[id];
  }

  // ---------- задание дня ----------
  function getDaily(date = new Date()) {
    const key = U.dateKey(date);
    let h = 7;
    for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const game = games[h % games.length];
    return { key, game, goal: game.dailyGoal, done: !!state.daily[key] };
  }

  // ---------- достижения ----------
  const BASE_ACHIEVEMENTS = [
    { id: 'first', icon: 'flag', title: 'Первый шаг', desc: 'Сыграй в любую игру', test: s => s.totalPlays >= 1 },
    { id: 'plays10', icon: 'dumbbell', title: 'Разминка', desc: 'Сыграй 10 раз', test: s => s.totalPlays >= 10 },
    { id: 'plays50', icon: 'mountain', title: 'Тренированный ум', desc: 'Сыграй 50 раз', test: s => s.totalPlays >= 50 },
    { id: 'plays150', icon: 'gem', title: 'Несгибаемый', desc: 'Сыграй 150 раз', test: s => s.totalPlays >= 150 },
    { id: 'allgames', icon: 'compass', title: 'Исследователь', desc: 'Попробуй все игры', test: s => games.every(g => s.games[g.id] && s.games[g.id].plays > 0) },
    { id: 'streak3', icon: 'flame', title: 'Привычка', desc: 'Тренируйся 3 дня подряд', test: s => s.streak.best >= 3 },
    { id: 'streak7', icon: 'star', title: 'Неделя силы', desc: 'Тренируйся 7 дней подряд', test: s => s.streak.best >= 7 },
    { id: 'daily1', icon: 'calendar', title: 'Задание принято', desc: 'Выполни задание дня', test: s => Object.keys(s.daily).length >= 1 },
    { id: 'daily5', icon: 'target', title: 'Пунктуальный', desc: 'Выполни 5 заданий дня', test: s => Object.keys(s.daily).length >= 5 },
    { id: 'level5', icon: 'medal', title: 'Мыслитель', desc: 'Достигни 5 уровня', test: s => levelInfo(s.xp).level >= 5 },
    { id: 'level10', icon: 'crown', title: 'Мастер разума', desc: 'Достигни 10 уровня', test: s => levelInfo(s.xp).level >= 10 },
    { id: 'goals', icon: 'trophy', title: 'Отличник', desc: 'Достигни хорошего результата в каждой игре', test: s => games.every(g => { const st = s.games[g.id]; return st && st.best !== null && meetsGoal(g, st.best); }) },
  ];

  function allAchievements() {
    const list = BASE_ACHIEVEMENTS.map(a => Object.assign({ group: 'base' }, a));
    games.forEach(g => g.achievements.forEach(a => list.push({
      id: a.id, icon: a.icon, title: a.title, desc: a.desc, game: g.id, group: 'game',
      test: s => { const st = s.games[g.id]; return !!(st && st.best !== null && a.when(st.best)); },
    })));
    return list;
  }

  function checkAchievements() {
    const fresh = [];
    allAchievements().forEach(a => {
      if (!state.achievements[a.id] && a.test(state)) {
        state.achievements[a.id] = U.dateKey();
        fresh.push(a);
      }
    });
    return fresh;
  }

  // ---------- запись результата ----------
  function recordResult(game, score) {
    const today = U.dateKey();
    const before = levelInfo(state.xp);
    const g = state.games[game.id] || (state.games[game.id] = { plays: 0, best: null, history: [] });
    const firstTime = g.plays === 0;
    const isRecord = isBetter(game, score, g.best);
    const prevBest = g.best;

    g.plays++;
    if (isRecord) g.best = score;
    g.history.push(score);
    if (g.history.length > 30) g.history.shift();
    state.devices[DEVICE].plays++;
    state.totalPlays++;

    // серия дней
    if (state.streak.last !== today) {
      const y = new Date();
      y.setDate(y.getDate() - 1);
      state.streak.count = state.streak.last === U.dateKey(y) ? state.streak.count + 1 : 1;
      state.streak.last = today;
      state.streak.best = Math.max(state.streak.best, state.streak.count);
    }
    state.days[today] = (state.days[today] || 0) + 1;

    // опыт
    const parts = [];
    const base = Math.max(5, Math.round(game.xp(score)));
    parts.push({ label: 'За игру', xp: base });
    if (isRecord && !firstTime) parts.push({ label: 'Рекорд', xp: Math.round(base * 0.5) + 10 });

    const daily = getDaily();
    let dailyDone = false;
    if (daily.game.id === game.id && !daily.done && meetsGoal(game, score)) {
      state.daily[today] = true;
      dailyDone = true;
      parts.push({ label: 'Задание дня', xp: 75 });
    }
    addXp(parts.reduce((s, p) => s + p.xp, 0));

    // достижения (повторяем, т.к. опыт за достижения может открыть «уровневые»)
    const unlocked = [];
    for (let guard = 0; guard < 5; guard++) {
      const fresh = checkAchievements();
      if (!fresh.length) break;
      unlocked.push(...fresh);
      addXp(fresh.length * 25);
    }
    if (unlocked.length) parts.push({ label: 'Награды', xp: unlocked.length * 25 });

    const after = levelInfo(state.xp);
    save();
    return {
      score, isRecord, firstTime, prevBest, best: g.best, parts,
      gained: parts.reduce((s, p) => s + p.xp, 0),
      before, after, levelUp: after.level > before.level, unlocked, dailyDone,
    };
  }

  // ---------- вибрация ----------
  // Android — Vibration API; iPhone (iOS 18+) — системный «щелчок» переключателя
  let iosSwitch = null;
  function haptic(type = 'light') {
    if (!state.haptics) return;
    try {
      // внутри Telegram — его собственная вибрация (работает и на iPhone, и на Android)
      const tg = window.Telegram && window.Telegram.WebApp;
      if (tg && tg.initData && tg.HapticFeedback) {
        const hf = tg.HapticFeedback;
        if (type === 'success' || type === 'error') hf.notificationOccurred(type);
        else if (type === 'select') hf.selectionChanged();
        else hf.impactOccurred(type === 'medium' ? 'medium' : 'light');
        return;
      }
      if (isIOS) {
        if (!iosSwitch) {
          iosSwitch = document.createElement('label');
          iosSwitch.setAttribute('aria-hidden', 'true');
          iosSwitch.style.cssText = 'position:fixed;left:-100px;top:0;width:1px;height:1px;opacity:0;pointer-events:none;';
          const inp = document.createElement('input');
          inp.type = 'checkbox';
          inp.setAttribute('switch', '');
          inp.tabIndex = -1;
          iosSwitch.appendChild(inp);
          document.body.appendChild(iosSwitch);
        }
        iosSwitch.click();
        if (type === 'error' || type === 'success') setTimeout(() => iosSwitch && iosSwitch.click(), 110);
      } else if (navigator.vibrate) {
        const pattern = { light: 8, select: 6, medium: 16, success: [10, 50, 18], error: [22, 60, 22] }[type] || 8;
        navigator.vibrate(pattern);
      }
    } catch (e) { /* вибрация недоступна */ }
  }

  // ---------- звук (WebAudio, без файлов) ----------
  let ac = null;
  function audio() {
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(freq, dur = 0.12, type = 'sine', vol = 0.1, when = 0) {
    if (!state.sound) return;
    try {
      const a = audio();
      const t = a.currentTime + when;
      const o = a.createOscillator();
      const gain = a.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(vol, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(gain).connect(a.destination);
      o.start(t);
      o.stop(t + dur + 0.03);
    } catch (e) { /* звук недоступен */ }
  }
  const sfx = {
    unlock() { try { if (state.sound) audio(); } catch (e) { /* ignore */ } },
    good() { tone(740, 0.09, 'triangle', 0.09); tone(1110, 0.14, 'triangle', 0.07, 0.06); haptic('light'); },
    bad() { tone(210, 0.18, 'triangle', 0.1); tone(160, 0.22, 'triangle', 0.08, 0.07); haptic('error'); },
    tick() { tone(980, 0.05, 'sine', 0.06); haptic('select'); },
    click() { tone(620, 0.04, 'sine', 0.05); haptic('select'); },
    count() { tone(520, 0.09, 'sine', 0.06); haptic('light'); },
    go() { tone(1040, 0.16, 'triangle', 0.07); haptic('medium'); },
    win() { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.22, 'triangle', 0.07, i * 0.085)); haptic('success'); },
    level() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.24, 'triangle', 0.07, i * 0.075)); haptic('success'); },
  };

  window.Brain = {
    U, CATEGORIES, games, registerGame, getGame, isBetter, meetsGoal, rating,
    gameStats, gameData, getDaily, allAchievements, recordResult, levelInfo, sfx, haptic,
    save, reset, setState, platform, isFestive, inHolidaySeason, newYear,
    device: DEVICE,
    onSave(fn) { saveHooks.push(fn); },
    get state() { return state; },
    units: (one, few, many) => n => U.plural(n, one, few, many),
  };
})();
