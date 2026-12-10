/* Извилина — синхронизация прогресса между устройствами.
   1) Облако Cloudflare: прогресс хранится под секретным кодом (без регистрации и личных данных).
   2) Внутри Telegram: копия прогресса в облаке Telegram (CloudStorage) — общая на всех устройствах пользователя.
   Прогресс с разных устройств сливается без потерь: опыт и число игр считаются по устройствам, рекорды — лучшие. */
(function () {
  'use strict';
  const B = window.Brain;
  const U = B.U;

  // ---------- настройки (заполняются после развёртывания облака и бота) ----------
  const CONFIG = {
    api: 'https://izvilina-sync.izvilina-cloud.workers.dev',   // облако на Cloudflare (папка izvilina-cloud)
    bot: 'izvilina_games_bot',   // Telegram-бот (без @), настроен скриптом izvilina-cloud/setup-bot.ps1
    site: 'https://disordergamestudio.ru/izvilina/play/',
  };
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const API = LOCAL ? 'http://127.0.0.1:8787' : CONFIG.api;
  const GAME_URL = LOCAL ? location.origin + location.pathname : CONFIG.site;

  const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // без похожих I/1 и O/0
  const CODE_RE = /^[A-HJ-NP-Z2-9]{16}$/;
  const META_KEY = 'izvilina.sync';

  // ---------- Telegram ----------
  const TG = window.Telegram && window.Telegram.WebApp;
  const inTG = !!(TG && TG.initData);
  const tgStore = inTG && TG.CloudStorage && (!TG.isVersionAtLeast || TG.isVersionAtLeast('6.9')) ? TG.CloudStorage : null;
  if (inTG) {
    try {
      TG.ready();
      TG.expand();
      if (TG.setHeaderColor) TG.setHeaderColor('#f7f4ff');
      if (TG.setBackgroundColor) TG.setBackgroundColor('#f7f4ff');
      if (TG.disableVerticalSwipes) TG.disableVerticalSwipes();   // чтобы свайп в игре не закрывал окно
    } catch (e) { /* старый клиент Telegram */ }
    document.documentElement.classList.add('in-telegram');
  }

  // ---------- состояние синхронизации этого устройства ----------
  let meta = {};
  try { meta = JSON.parse(localStorage.getItem(META_KEY) || '{}') || {}; } catch (e) { meta = {}; }
  const saveMeta = () => { try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (e) { /* ignore */ } };

  const listeners = new Set();
  const emit = info => listeners.forEach(fn => { try { fn(info); } catch (e) { /* ignore */ } });
  let busy = false;
  let queued = false;

  // ---------- коды ----------
  function genCode() {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, b => ALPHABET[b % 32]).join('');
  }
  const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const prettyCode = c => (c || '').replace(/(.{4})(?=.)/g, '$1-');
  const linkFor = code => `${GAME_URL}#sync=${code}`;

  // ---------- слияние прогресса ----------
  const clone = o => JSON.parse(JSON.stringify(o || {}));

  function deepUnion(a, b) {
    if (Array.isArray(a) && Array.isArray(b)) return Array.from(new Set(a.concat(b)));
    if (a && b && typeof a === 'object' && typeof b === 'object') {
      const out = Object.assign({}, b, a);
      Object.keys(b).forEach(k => { if (k in a) out[k] = deepUnion(a[k], b[k]); });
      return out;
    }
    return a !== undefined ? a : b;
  }

  const dayKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  function streakFromDays(days, prevBest) {
    const played = Object.keys(days || {}).filter(k => days[k] > 0).sort();
    if (!played.length) return { count: 0, best: prevBest || 0, last: null };
    const last = played[played.length - 1];
    const set = new Set(played);
    const [y, m, d] = last.split('-').map(Number);
    const cur = new Date(y, m - 1, d);
    let count = 0;
    while (set.has(dayKey(cur))) { count++; cur.setDate(cur.getDate() - 1); }
    return { count, best: Math.max(prevBest || 0, count), last };
  }

  function merge(aIn, bIn) {
    const a = clone(aIn);
    if (!bIn || typeof bIn !== 'object') return a;
    const b = clone(bIn);
    const out = Object.assign({}, a);   // отдельный объект: поля a читаем ниже, их нельзя затирать

    // опыт и игры — счётчики по устройствам: берём максимум для каждого устройства и складываем
    out.devices = Object.assign({}, a.devices);
    Object.entries(b.devices || {}).forEach(([id, d]) => {
      const m = out.devices[id] || { xp: 0, plays: 0 };
      out.devices[id] = { xp: Math.max(m.xp || 0, d.xp || 0), plays: Math.max(m.plays || 0, d.plays || 0) };
    });
    out.xp = Object.values(out.devices).reduce((s, d) => s + (d.xp || 0), 0);
    out.totalPlays = Object.values(out.devices).reduce((s, d) => s + (d.plays || 0), 0);

    // рекорды и история игр
    out.games = {};
    new Set(Object.keys(a.games || {}).concat(Object.keys(b.games || {}))).forEach(id => {
      const ga = (a.games || {})[id], gb = (b.games || {})[id];
      if (!ga || !gb) { out.games[id] = clone(ga || gb); return; }
      const game = B.getGame(id);
      const better = (x, y) => (game ? B.isBetter(game, x, y) : x > y);
      let best = ga.best;
      if (best === null || best === undefined) best = gb.best;
      else if (gb.best !== null && gb.best !== undefined && better(gb.best, ga.best)) best = gb.best;
      const main = (gb.plays || 0) > (ga.plays || 0) ? gb : ga;
      out.games[id] = { plays: Math.max(ga.plays || 0, gb.plays || 0), best, history: clone(main.history || []) };
    });

    // награды — объединение (дата — самая ранняя)
    out.achievements = Object.assign({}, b.achievements, a.achievements);
    Object.keys(b.achievements || {}).forEach(k => {
      if (a.achievements && a.achievements[k] && b.achievements[k] < a.achievements[k]) out.achievements[k] = b.achievements[k];
    });

    // активность по дням — максимум за каждый день; задания дня и обучения — объединение
    out.days = Object.assign({}, a.days);
    Object.entries(b.days || {}).forEach(([d, n]) => { out.days[d] = Math.max(out.days[d] || 0, n || 0); });
    out.daily = Object.assign({}, b.daily, a.daily);
    out.tutorials = Object.assign({}, b.tutorials, a.tutorials);
    out.gameData = deepUnion(a.gameData || {}, b.gameData || {});

    // серия дней — заново по общему календарю: вчера играли на телефоне, сегодня на компьютере — серия не рвётся
    const sa = a.streak || { count: 0, best: 0, last: null };
    const sb = b.streak || { count: 0, best: 0, last: null };
    out.streak = streakFromDays(out.days, Math.max(sa.best || 0, sb.best || 0));

    // звук, вибрация и вид — у каждого устройства свои
    out.sound = a.sound;
    out.haptics = a.haptics;
    out.festive = a.festive;
    return out;
  }

  const comparable = s => {
    const c = clone(s);
    delete c.sound; delete c.haptics; delete c.festive;
    return JSON.stringify(c);
  };

  // ---------- облако Cloudflare ----------
  async function api(method, code, body) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 9000);
    try {
      const res = await fetch(`${API}/v1/progress/${code}`, {
        method,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
        signal: ctrl.signal,
        cache: 'no-store',
      });
      let data = null;
      try { data = await res.json(); } catch (e) { /* пустой ответ */ }
      return { status: res.status, data };
    } finally {
      clearTimeout(timer);
    }
  }

  // ---------- облако Telegram ----------
  const tgCall = (method, ...args) => new Promise((resolve, reject) => {
    tgStore[method](...args, (err, value) => (err ? reject(new Error(String(err))) : resolve(value)));
  });
  async function tgLoad() {
    const head = await tgCall('getItems', ['izv_n', 'izv_code']);
    if (head && CODE_RE.test(head.izv_code || '') && !meta.code) {
      meta.code = head.izv_code;   // код облака, включённый на другом устройстве этого пользователя
      meta.rev = 0;
      saveMeta();
    }
    const n = Number(head && head.izv_n) || 0;
    if (!n) return null;
    const keys = Array.from({ length: n }, (_, i) => 'izv_' + i);
    const parts = await tgCall('getItems', keys);
    try { return JSON.parse(keys.map(k => parts[k] || '').join('')); } catch (e) { return null; }
  }
  async function tgSave(state) {
    const text = JSON.stringify(state);
    const size = 4000;
    const n = Math.ceil(text.length / size);
    for (let i = 0; i < n; i++) await tgCall('setItem', 'izv_' + i, text.slice(i * size, (i + 1) * size));
    await tgCall('setItem', 'izv_n', String(n));
    if (meta.code) await tgCall('setItem', 'izv_code', meta.code);
  }

  // ---------- синхронизация ----------
  const available = () => !!((API && meta.code) || tgStore);

  async function syncNow() {
    if (!available()) return { ok: false };
    if (busy) { queued = true; return { ok: false, queued: true }; }
    busy = true;
    emit({ busy: true });
    let ok = true;
    let changed = false;
    try {
      let merged = clone(B.state);
      if (tgStore) {
        const t = await tgLoad().catch(() => null);
        if (t) merged = merge(merged, t);
      }
      if (API && meta.code) {
        const got = await api('GET', meta.code);
        if (got.status === 200) { merged = merge(merged, got.data.state); meta.rev = got.data.rev; }
        else if (got.status === 404) meta.rev = 0;
        else throw new Error('get ' + got.status);
        let saved = false;
        for (let attempt = 0; attempt < 3 && !saved; attempt++) {
          const put = await api('PUT', meta.code, { state: merged, rev: meta.rev || 0 });
          if (put.status === 200) { meta.rev = put.data.rev; saved = true; }
          else if (put.status === 409) { merged = merge(merged, put.data.state); meta.rev = put.data.rev; }
          else throw new Error('put ' + put.status);
        }
        if (!saved) throw new Error('conflict');
      }
      if (tgStore) await tgSave(merged).catch(() => { /* Telegram недоступен — не страшно */ });
      // пока шёл обмен, на этом устройстве могли доиграть — сливаем ещё раз со свежим состоянием
      const finalState = merge(B.state, merged);
      if (comparable(finalState) !== comparable(B.state)) { B.setState(finalState); changed = true; }
      meta.at = Date.now();
      meta.err = null;
    } catch (e) {
      ok = false;
      meta.err = String(e && e.message || e);
    }
    saveMeta();
    busy = false;
    emit({ busy: false, ok, changed });
    if (queued) { queued = false; setTimeout(syncNow, 400); }
    return { ok, changed };
  }

  // включить на этом устройстве (новый код)
  async function enable() {
    meta = { code: genCode(), rev: 0 };
    saveMeta();
    return syncNow();
  }

  // подключиться к прогрессу с другого устройства
  async function link(raw) {
    const code = cleanCode(raw);
    if (!CODE_RE.test(code)) return { ok: false, error: 'bad_code' };
    if (!API) return { ok: false, error: 'no_cloud' };
    let got;
    try { got = await api('GET', code); } catch (e) { return { ok: false, error: 'offline' }; }
    if (got.status === 404) return { ok: false, error: 'not_found' };
    if (got.status !== 200) return { ok: false, error: 'offline' };
    meta = { code, rev: got.data.rev };
    saveMeta();
    const r = await syncNow();
    return { ok: r.ok, error: r.ok ? null : 'offline' };
  }

  // отключить синхронизацию на этом устройстве (прогресс в облаке остаётся для других устройств)
  async function disable() {
    meta = {};
    saveMeta();
    if (tgStore) await tgCall('removeItem', 'izv_code').catch(() => {});
    emit({ busy: false, ok: true, changed: false });
  }

  // автоматическая синхронизация: после каждой игры, при возвращении в приложение и при запуске
  let debounce = null;
  B.onSave(() => {
    if (!available()) return;
    clearTimeout(debounce);
    debounce = setTimeout(syncNow, 1500);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && available() && !document.body.classList.contains('playing')) syncNow();
  });

  // код из ссылки или QR (#sync=КОД) и из запуска бота в Telegram (startapp=КОД)
  let pending = null;
  const fromHash = /sync=([A-Za-z0-9]{16})/.exec(location.hash || '');
  if (fromHash) {
    pending = cleanCode(fromHash[1]);
    try { history.replaceState(null, '', location.pathname + location.search + '#/'); } catch (e) { /* ignore */ }
  } else if (inTG && TG.initDataUnsafe && CODE_RE.test(cleanCode(TG.initDataUnsafe.start_param))) {
    pending = cleanCode(TG.initDataUnsafe.start_param);
  }
  if (pending && pending === meta.code) pending = null;

  function status() {
    return {
      api: !!API, inTG, tg: !!tgStore, code: meta.code || null, at: meta.at || null, err: meta.err || null, busy,
      link: meta.code ? linkFor(meta.code) : null,
      botLink: meta.code && CONFIG.bot ? `https://t.me/${CONFIG.bot}?start=${meta.code}` : null,
    };
  }

  function qrSvg(text) {
    if (typeof window.qrcode !== 'function') return '';
    const qr = window.qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    return qr.createSvgTag({ cellSize: 4, margin: 8, scalable: true }).replace('fill="black"', 'fill="#2e1065"');
  }

  B.sync = {
    merge, syncNow, enable, link, disable, status, qrSvg, prettyCode, cleanCode,
    takePending() { const p = pending; pending = null; return p; },
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    get available() { return available(); },
  };

  // первая синхронизация после запуска
  if (available()) setTimeout(syncNow, 1200);
})();
