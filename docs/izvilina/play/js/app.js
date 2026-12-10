/* Извилина — экраны, навигация, запуск игр */
(function () {
  'use strict';
  const B = window.Brain;
  const U = B.U;
  const I = B.icon;
  const UI = B.ui;
  const app = document.getElementById('app');
  const finePointer = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  let cleanup = null;
  let homeFilter = 'all';

  // ---------- мелкие помощники ----------
  function greeting() {
    const h = new Date().getHours();
    if (h >= 5 && h < 12) return 'Доброе утро';
    if (h >= 12 && h < 18) return 'Добрый день';
    if (h >= 18 && h < 23) return 'Добрый вечер';
    return 'Доброй ночи';
  }

  function isStreakAlive() {
    const last = B.state.streak.last;
    if (!last) return false;
    const y = new Date();
    y.setDate(y.getDate() - 1);
    return last === U.dateKey() || last === U.dateKey(y);
  }
  const streakNow = () => (isStreakAlive() ? B.state.streak.count : 0);

  function fmtBest(game) {
    const st = B.gameStats(game.id);
    if (st.best === null) return '—';
    return `${game.format(st.best)} ${game.unit(st.best)}`;
  }

  function levelRing(L, size, stroke) {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r, p = L.cur / L.need, h = size / 2;
    return `<svg class="ring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">
      <circle cx="${h}" cy="${h}" r="${r}" class="ring-bg" stroke-width="${stroke}"/>
      <circle cx="${h}" cy="${h}" r="${r}" class="ring-fg" stroke-width="${stroke}" stroke-dasharray="${c.toFixed(2)}"
        stroke-dashoffset="${(c * (1 - p)).toFixed(2)}" transform="rotate(-90 ${h} ${h})"/></svg>
      <span class="ring-num">${L.level}</span>`;
  }

  function sparkline(values, lower) {
    if (!values || values.length < 2) return '';
    const w = 140, h = 36, pad = 4;
    const min = Math.min(...values), max = Math.max(...values);
    const span = max - min || 1;
    const pts = values.map((v, i) => {
      const x = pad + i * (w - pad * 2) / (values.length - 1);
      let y = (v - min) / span;
      if (lower) y = 1 - y;
      return [x, h - pad - y * (h - pad * 2)];
    });
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const last = pts[pts.length - 1];
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">
      <path d="${d}" fill="none" stroke="url(#gRing)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="${last[0]}" cy="${last[1]}" r="3.5" fill="#a855f7"/></svg>`;
  }

  function mount(html) {
    app.innerHTML = html;
    const v = app.firstElementChild;
    if (v) v.classList.add('enter');
    return v;
  }

  function bindTilt(root) {
    if (!finePointer || UI.reduceMotion) return;
    root.querySelectorAll('[data-tilt]').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty('--rx', (-y * 7).toFixed(2) + 'deg');
        el.style.setProperty('--ry', (x * 9).toFixed(2) + 'deg');
        el.style.setProperty('--mx', ((x + 0.5) * 100).toFixed(1) + '%');
        el.style.setProperty('--my', ((y + 0.5) * 100).toFixed(1) + '%');
      });
      el.addEventListener('pointerleave', () => {
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      });
    });
  }

  // ---------- общие элементы ----------
  function renderChrome(nav) {
    const s = B.state;
    const L = B.levelInfo(s.xp);
    document.getElementById('hdrRing').innerHTML = levelRing(L, 38, 3.5);
    const snd = document.getElementById('soundBtn');
    snd.innerHTML = I(s.sound ? 'sound' : 'mute');
    snd.setAttribute('aria-label', s.sound ? 'Выключить звук' : 'Включить звук');
    snd.title = snd.getAttribute('aria-label');
    document.querySelectorAll('[data-nav]').forEach(a => {
      const on = a.dataset.nav === nav;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.body.classList.toggle('playing', nav === 'play');
    UI.setFestive(B.isFestive());
  }

  // ---------- навигация ----------
  function stopGame() {
    if (cleanup) { cleanup(); cleanup = null; }
  }

  function route() {
    stopGame();
    const parts = (location.hash.slice(1) || '/').split('/').filter(Boolean);
    window.scrollTo(0, 0);
    if (parts[0] === 'game' && B.getGame(parts[1])) { renderChrome('home'); return renderIntro(B.getGame(parts[1])); }
    if (parts[0] === 'profile') { renderChrome('profile'); return renderProfile(); }
    if (parts[0] === 'awards') { renderChrome('awards'); return renderAwards(); }
    renderChrome('home');
    return renderHome();
  }

  // ---------- главная ----------
  function gameCard(g, i) {
    const st = B.gameStats(g.id);
    const c = B.CATEGORIES[g.category];
    return `
      <a class="game tap" data-tilt href="#/game/${g.id}" style="--g:${c.grad};--i:${i}">
        <div class="game-icon">${B.glyph(g.id)}</div>
        <div class="game-title">${g.title}</div>
        <div class="game-desc">${g.short}</div>
        <div class="game-foot">
          <span class="game-cat">${I(c.icon)}${c.name}</span>
          ${st.best !== null ? `<span class="game-best" title="Рекорд">${I('trophy')}${g.format(st.best)}</span>` : ''}
        </div>
      </a>`;
  }

  function renderHome() {
    const daily = B.getDaily();
    const dg = daily.game;
    const dc = B.CATEGORIES[dg.category];
    const filters = [['all', 'Все']].concat(Object.entries(B.CATEGORIES).map(([k, c]) => [k, c.name]));
    const list = () => B.games.filter(g => homeFilter === 'all' || g.category === homeFilter);
    const fest = B.isFestive();
    const ny = B.newYear();
    const hour = new Date().getHours();
    const night = hour >= 23 || hour < 5;
    const nyText = ny.after ? 'С Новым годом!' : ny.eve ? 'Сегодня Новый год!' : `До Нового года ${ny.daysLeft} ${U.plural(ny.daysLeft, 'день', 'дня', 'дней')}`;

    const view = mount(`
      <section class="view home">
        <header class="page-head home-head">
          <div class="home-head-text">
            <div class="eyebrow">${greeting()}</div>
            <h1 class="large-title">Во что сыграем?</h1>
            ${fest ? `<div class="ny-chip">${I('snowflake')}${nyText}</div>` : ''}
          </div>
          <div id="homeBuddy"></div>
        </header>

        <a class="today tap ${daily.done ? 'done' : ''}" data-tilt href="#/game/${dg.id}" style="--g:${dc.grad}">
          <span class="today-deco" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
          ${fest ? `<span class="today-flakes" aria-hidden="true">${I('snowflake')}${I('snowflake')}${I('snowflake')}</span>` : ''}
          <span class="today-body">
            <span class="today-label">${I('calendar')}Задание дня</span>
            <span class="today-title">${dg.title}</span>
            <span class="today-goal">${daily.done ? `${I('check')}Выполнено — приходи завтра за новым` : U.cap(daily.goal.text)}</span>
            <span class="today-btn">${daily.done ? 'Сыграть ещё' : 'Начать'}${I('arrow-right')}</span>
          </span>
          <span class="today-glyph">${B.glyph(dg.id)}</span>
        </a>

        <div class="seg-wrap">
          <div class="seg" role="tablist" aria-label="Категории">
            <span class="seg-ind" aria-hidden="true"></span>
            ${filters.map(([k, label]) => `<button type="button" role="tab" class="seg-btn ${homeFilter === k ? 'on' : ''}" data-filter="${k}" aria-selected="${homeFilter === k}">${label}</button>`).join('')}
          </div>
        </div>

        <div class="games" id="gamesGrid">${list().map(gameCard).join('')}</div>

        <section class="about-block" aria-labelledby="aboutTitle">
          <h2 id="aboutTitle">Что такое «Извилина»</h2>
          <p>«Извилина» — бесплатный тренажёр для мозга: ${B.games.length} коротких игр на счёт, память, внимание и логику. Играть можно прямо в браузере на телефоне или компьютере, без регистрации. Каждый день — новое задание, а Бунтик объясняет правила в интерактивном обучении.</p>
          <p class="about-credit">Разработчик — <a href="https://disordergamestudio.ru/">Disorder Game Studio</a></p>
        </section>
      </section>`);

    const seg = view.querySelector('.seg');
    const ind = seg.querySelector('.seg-ind');
    const placeInd = animate => {
      const on = seg.querySelector('.seg-btn.on');
      if (!on) return;
      ind.style.transition = animate ? '' : 'none';
      ind.style.width = on.offsetWidth + 'px';
      ind.style.transform = `translateX(${on.offsetLeft}px)`;
      if (!animate) { void ind.offsetWidth; ind.style.transition = ''; }
    };
    placeInd(false);
    requestAnimationFrame(() => placeInd(false));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => placeInd(false));
    window.addEventListener('resize', () => placeInd(false), { once: true });

    seg.addEventListener('click', e => {
      const b = e.target.closest('.seg-btn');
      if (!b || b.dataset.filter === homeFilter) return;
      homeFilter = b.dataset.filter;
      seg.querySelectorAll('.seg-btn').forEach(x => {
        x.classList.toggle('on', x === b);
        x.setAttribute('aria-selected', x === b);
      });
      placeInd(true);
      B.sfx.click();
      const grid = view.querySelector('#gamesGrid');
      grid.innerHTML = list().map(gameCard).join('');
      grid.classList.remove('reflow'); void grid.offsetWidth; grid.classList.add('reflow');
      bindTilt(grid);
    });
    bindTilt(view);

    // Бунтик в шапке главной: здоровается, ночью спит, на касание реагирует
    const helloKey = fest ? (ny.after ? 'helloNewYear' : 'helloFestive') : 'hello';
    B.mascot.buddy(view.querySelector('#homeBuddy'), {
      view: night ? 'sleep' : 'joy',
      text: B.mascot.phrase(night ? 'night' : helloKey),
      intro: night ? null : 'jump',
    });
  }

  // ---------- карточка игры ----------
  function renderIntro(game) {
    stopGame();
    const st = B.gameStats(game.id);
    const c = B.CATEGORIES[game.category];
    const daily = B.getDaily();
    const isDaily = daily.game.id === game.id;
    const trend = sparkline(st.history.slice(-12), game.better === 'lower');
    const hasTut = !!(game.tutorial && game.tutorial.length);
    const learned = !!(B.state.tutorials && B.state.tutorials[game.id]);

    const view = mount(`
      <section class="view intro" style="--g:${c.grad}">
        <div class="navbar">
          <a class="back tap-soft" href="#/">${I('chevron-left')}<span>Игры</span></a>
        </div>
        <div class="intro-hero">
          <div class="intro-glyph">${B.glyph(game.id)}</div>
          <div class="intro-head">
            <div class="eyebrow">${I(c.icon)}${c.name}</div>
            <h1>${game.title}</h1>
            <p>${game.short}</p>
          </div>
        </div>
        <div class="intro-body">
          <div class="panel">
            <h3>Как играть</h3>
            <ol class="steps">${game.rules.map(r => `<li>${r}</li>`).join('')}</ol>
          </div>
          <div class="intro-side">
            <div class="stat-pair">
              <div class="stat"><span>Рекорд</span><b>${fmtBest(game)}</b></div>
              <div class="stat"><span>Сыграно</span><b>${st.plays}</b></div>
            </div>
            <div class="note ${isDaily && daily.done ? 'done' : ''}">
              ${I(isDaily ? 'calendar' : 'target')}
              <div><b>${isDaily ? 'Задание дня' : 'Хороший результат'}</b><span>${U.cap(game.dailyGoal.text)}${isDaily && daily.done ? ' — выполнено' : ''}</span></div>
            </div>
            ${trend ? `<div class="trend"><span>Последние игры</span>${trend}</div>` : ''}
            <div class="cta">
              ${!hasTut ? `<button class="btn primary big block" data-act="play" type="button">${I('play', 'fill')}Играть</button>`
                : learned ? `<button class="btn primary big block" data-act="play" type="button">${I('play', 'fill')}Играть</button>
                    <button class="btn ghost block" data-act="learn" type="button">${I('sparkles')}Повторить обучение</button>`
                  : `<button class="btn primary big block" data-act="learn" type="button">${I('sparkles')}Учиться с Бунтиком</button>
                    <button class="btn ghost block" data-act="play" type="button">${I('play', 'fill')}Сразу играть</button>`}
            </div>
          </div>
        </div>
      </section>`);
    const btn = view.querySelector('[data-act=play]');
    btn.onclick = () => { B.sfx.unlock(); play(game); };
    const learnBtn = view.querySelector('[data-act=learn]');
    if (learnBtn) learnBtn.onclick = () => { B.sfx.unlock(); play(game, { tutorial: true }); };
    if (finePointer) (learnBtn && !learned ? learnBtn : btn).focus({ preventScroll: true });
  }

  // ---------- игра ----------
  function play(game, opts = {}) {
    const practice = !!(opts.tutorial && game.tutorial && game.tutorial.length);
    stopGame();
    renderChrome('play');
    window.scrollTo(0, 0);
    const c = B.CATEGORIES[game.category];
    const view = mount(`
      <section class="view play" style="--g:${c.grad}">
        <div class="play-top">
          <button class="icon-btn tap" data-act="exit" type="button" aria-label="Выйти из игры" title="Выйти">${I('x')}</button>
          <button class="icon-btn tap" data-act="pause" type="button" aria-label="Пауза" title="Пауза (Esc)" ${practice ? 'hidden' : ''}>${I('pause')}</button>
          <div class="play-title">${game.title}${practice ? '<span class="practice-chip">обучение</span>' : ''}</div>
          <div class="hud" id="hud"></div>
        </div>
        <div class="play-progress" aria-hidden="true"><i id="playProg"></i></div>
        <div class="stage-wrap">
          <div class="stage" id="stage"></div>
          <div class="pause-layer" id="pauseLayer" hidden>
            <div class="pause-card" role="dialog" aria-modal="true" aria-labelledby="pauseTitle">
              <div class="buddy pause-buddy" id="pauseBuddy"></div>
              <h2 id="pauseTitle">Пауза</h2>
              <p class="pause-note" id="pauseNote">Время остановлено — продолжай, когда захочешь.</p>
              <div class="pause-actions">
                <button class="btn primary big" data-p="resume" type="button">${I('play', 'fill')}Продолжить</button>
                <div class="pause-row">
                  <button class="btn soft" data-p="restart" type="button">${I('refresh')}Заново</button>
                  <button class="btn ghost" data-p="exit" type="button">${I('x')}Выйти</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>`);
    const stage = view.querySelector('#stage');
    const hudEl = view.querySelector('#hud');
    const prog = view.querySelector('#playProg');
    const pauseLayer = view.querySelector('#pauseLayer');
    const pauseBtn = view.querySelector('[data-act=pause]');

    // ---- время игры, которое умеет останавливаться ----
    let finished = false;
    let paused = false;
    let pausedAt = 0;
    let pausedTotal = 0;
    const now = () => performance.now() - pausedTotal - (paused ? performance.now() - pausedAt : 0);

    let seq = 0;
    const timers = new Map();     // id -> { fn, due, h }
    const intervals = new Map();  // id -> { fn, ms, h }
    const bars = new Set();       // полоски-таймеры на CSS
    const keyHandlers = [];

    function armTimer(id, t) {
      t.h = window.setTimeout(() => { timers.delete(id); if (!finished) t.fn(); }, Math.max(0, t.due - now()));
    }
    function armInterval(i) {
      i.h = window.setInterval(() => { if (!finished && !paused) i.fn(); }, i.ms);
    }
    function onVisibility() { if (document.hidden && !practice) pause('auto'); }

    // события для обучения: 'good' — верный ответ, 'bad' — ошибка
    const listeners = new Set();
    const emit = ev => listeners.forEach(fn => { try { fn(ev); } catch (e) { /* ignore */ } });
    let coach = null;

    function stop() {
      finished = true;
      timers.forEach(t => window.clearTimeout(t.h));
      intervals.forEach(i => window.clearInterval(i.h));
      timers.clear(); intervals.clear(); bars.clear();
      keyHandlers.forEach(h => document.removeEventListener('keydown', h));
      keyHandlers.length = 0;
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onVisibility);
      document.body.classList.remove('playing');
      listeners.clear();
      if (coach) { coach.destroy(); coach = null; }
    }
    cleanup = stop;

    function pause(reason) {
      if (paused || finished) return;
      paused = true;
      pausedAt = performance.now();
      timers.forEach(t => window.clearTimeout(t.h));
      intervals.forEach(i => window.clearInterval(i.h));
      bars.forEach(b => b.freeze());
      view.classList.add('is-paused');
      pauseLayer.hidden = false;
      pauseBtn.innerHTML = I('play', 'fill');
      pauseBtn.setAttribute('aria-label', 'Продолжить');
      view.querySelector('#pauseNote').textContent = reason === 'auto'
        ? 'Игра была свёрнута, и Бунтик остановил время. Ничего не потеряно.'
        : 'Время остановлено — продолжай, когда захочешь.';
      B.mascot.buddy(view.querySelector('#pauseBuddy'), { view: 'rest', text: B.mascot.phrase('pause') });
      if (reason !== 'auto') { B.sfx.click(); }
      setTimeout(() => { const b = pauseLayer.querySelector('[data-p=resume]'); if (b && !pauseLayer.hidden) b.focus({ preventScroll: true }); }, 50);
    }

    function resume() {
      if (!paused || finished) return;
      pausedTotal += performance.now() - pausedAt;
      paused = false;
      view.classList.remove('is-paused');
      pauseLayer.hidden = true;
      pauseBtn.innerHTML = I('pause');
      pauseBtn.setAttribute('aria-label', 'Пауза');
      timers.forEach((t, id) => armTimer(id, t));
      intervals.forEach(armInterval);
      bars.forEach(b => b.run());
      B.sfx.go();
    }

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onVisibility);

    const ctx = {
      U, icon: I,
      sfx: Object.assign({}, B.sfx, {
        good() { B.sfx.good(); emit('good'); },
        bad() { B.sfx.bad(); emit('bad'); },
      }),
      practice,
      on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
      data: B.gameData(game.id),
      get finished() { return finished; },
      get paused() { return paused; },
      now,
      setTimeout(fn, ms) {
        const id = ++seq;
        const t = { fn, due: now() + ms, h: null };
        timers.set(id, t);
        if (!paused) armTimer(id, t);
        return id;
      },
      clearTimeout(id) { const t = timers.get(id); if (t) { window.clearTimeout(t.h); timers.delete(id); } },
      setInterval(fn, ms) {
        const id = ++seq;
        const i = { fn, ms, h: null };
        intervals.set(id, i);
        if (!paused) armInterval(i);
        return id;
      },
      clearInterval(id) { const i = intervals.get(id); if (i) { window.clearInterval(i.h); intervals.delete(id); } },
      onKey(fn) {
        const h = e => { if (!finished && !paused && !e.ctrlKey && !e.metaKey && !e.altKey) fn(e); };
        document.addEventListener('keydown', h);
        keyHandlers.push(h);
      },
      // быстрые кнопки: срабатывают в момент касания (pointerdown), а не когда палец отпустили.
      // Так нажатие не теряется, если кнопка успела смениться или палец чуть съехал.
      // Клавиатура (Enter/пробел на кнопке) приходит обычным click без координат — его тоже ловим.
      tap(root, selector, fn) {
        root.addEventListener('pointerdown', e => {
          if (finished || paused || e.button !== 0 || !e.isPrimary) return;
          const t = e.target.closest(selector);
          if (t && root.contains(t) && !t.disabled) fn(t, e);
        });
        root.addEventListener('click', e => {
          if (finished || paused || e.detail !== 0) return;
          const t = e.target.closest(selector);
          if (t && root.contains(t) && !t.disabled) fn(t, e);
        });
      },
      // полоска, которая за ms сжимается от 100% до 0 и замирает на паузе
      bar(el, ms) {
        if (practice) { el.style.transition = 'none'; el.style.width = '100%'; return { stop() {} }; }
        const b = { left: ms, startedAt: now() };
        b.run = () => {
          b.startedAt = now();
          el.style.transition = 'none';
          el.style.width = (b.left / ms * 100) + '%';
          void el.offsetWidth;
          el.style.transition = `width ${Math.max(0, b.left)}ms linear`;
          el.style.width = '0%';
        };
        b.freeze = () => {
          b.left = Math.max(0, b.left - (now() - b.startedAt));
          b.startedAt = now();
          el.style.transition = 'none';
          el.style.width = (b.left / ms * 100) + '%';
          if (b.left <= 0) bars.delete(b); // полоска уже отработала
        };
        bars.add(b);
        if (paused) { el.style.transition = 'none'; el.style.width = '100%'; } else b.run();
        return { stop() { if (bars.has(b)) { if (!paused) b.freeze(); bars.delete(b); } } };
      },
      // панель показателей: { key: { icon, label, value } }
      hud(items) {
        hudEl.innerHTML = Object.entries(items).map(([k, v]) =>
          `<div class="hud-item" data-k="${k}" title="${v.label}" aria-label="${v.label}">${v.icon ? I(v.icon) : ''}<span class="hud-val">${v.value}</span></div>`).join('');
        return {
          set(k, val) { const e = hudEl.querySelector(`[data-k="${k}"] .hud-val`); if (e) e.innerHTML = val; },
          flash(k, kind) {
            const e = hudEl.querySelector(`[data-k="${k}"]`);
            if (!e) return;
            e.classList.remove('flash-good', 'flash-bad');
            void e.offsetWidth;
            e.classList.add('flash-' + kind);
          },
          warn(k, on) {
            const e = hudEl.querySelector(`[data-k="${k}"]`);
            if (e) e.classList.toggle('warn', !!on);
            prog.classList.toggle('warn', !!on);
          },
        };
      },
      // полоса прогресса сверху (0..1)
      progress(p) { prog.style.width = Math.max(0, Math.min(1, p)) * 100 + '%'; },
      // обратный отсчёт времени игры; add(-3) — штраф; на паузе стоит
      countdown(seconds, onTick, onEnd) {
        if (practice) { // в обучении время стоит
          onTick(seconds);
          ctx.progress(1);
          return { add() {}, get left() { return seconds; }, stop() {} };
        }
        let left = seconds * 1000;
        let last = now();
        const total = left;
        const id = ctx.setInterval(() => {
          const t = now();
          left -= t - last;
          last = t;
          ctx.progress(left / total);
          if (left <= 0) {
            left = 0;
            ctx.clearInterval(id);
            onTick(0);
            onEnd();
          } else onTick(left / 1000);
        }, 100);
        onTick(seconds);
        ctx.progress(1);
        return {
          add(sec) { left = Math.max(0, left + sec * 1000); ctx.progress(left / total); },
          get left() { return left / 1000; },
          stop() { ctx.clearInterval(id); },
        };
      },
      // всплывающая надпись «+1» над элементом
      float(text, kind, anchor) {
        const r = (anchor || stage).getBoundingClientRect();
        const f = document.createElement('div');
        f.className = 'floater ' + (kind || '');
        f.textContent = text;
        f.style.left = r.left + r.width / 2 + 'px';
        f.style.top = r.top + window.scrollY + Math.min(r.height / 2, 40) + 'px';
        document.body.appendChild(f);
        setTimeout(() => f.remove(), 950);
      },
      shake(elm) {
        if (!elm) return;
        elm.classList.remove('shake');
        void elm.offsetWidth;
        elm.classList.add('shake');
      },
      finish(score, extra) {
        if (finished) return;
        if (practice) { endPractice(); return; }
        stop();
        cleanup = null;
        showResult(game, score, extra || {});
      },
    };

    const exitGame = () => { stopGame(); renderChrome('home'); renderIntro(game); };
    view.querySelector('[data-act=exit]').onclick = exitGame;
    pauseBtn.onclick = () => (paused ? resume() : pause('user'));
    pauseLayer.addEventListener('click', e => {
      const b = e.target.closest('[data-p]');
      if (!b) return;
      if (b.dataset.p === 'resume') resume();
      else if (b.dataset.p === 'restart') play(game);
      else exitGame();
    });
    // Esc — пауза / продолжить (в обучении — пропустить его)
    const escHandler = e => {
      if (finished || e.key !== 'Escape') return;
      e.preventDefault();
      if (practice) endPractice();
      else if (paused) resume(); else pause('user');
    };
    document.addEventListener('keydown', escHandler);
    keyHandlers.push(escHandler);

    // обучение: тренировочный раунд без таймера, потом — настоящая игра
    function endPractice() {
      if (!B.state.tutorials) B.state.tutorials = {};
      B.state.tutorials[game.id] = true;
      B.save();
      play(game);
    }
    if (practice) {
      stage.innerHTML = '';
      game.start(stage, ctx);
      coach = B.coach.run({ steps: game.tutorial, stage, ctx, onDone: endPractice, onSkip: endPractice });
      return;
    }

    // отсчёт 3-2-1
    stage.innerHTML = '<div class="countdown"><span>3</span><small>Приготовься</small></div>';
    const cd = stage.querySelector('.countdown span');
    let n = 3;
    B.sfx.count();
    const tick = () => {
      n--;
      if (n > 0) {
        cd.textContent = n;
        cd.style.animation = 'none'; void cd.offsetWidth; cd.style.animation = '';
        B.sfx.count();
        ctx.setTimeout(tick, 650);
      } else {
        B.sfx.go();
        stage.innerHTML = '';
        game.start(stage, ctx);
      }
    };
    ctx.setTimeout(tick, 650);
  }

  // ---------- результат ----------
  function showResult(game, score, extra) {
    renderChrome('home');
    window.scrollTo(0, 0);
    const r = B.recordResult(game, score);
    const c = B.CATEGORIES[game.category];
    const rate = B.rating(game, score);
    // настроение Бунтика по итогам игры
    const newRecord = r.isRecord && !r.firstTime;
    const mood = newRecord ? 'record' : (r.firstTime && rate < 1) ? 'first' : rate >= 1 ? 'great' : rate >= 0.55 ? 'good' : 'low';
    const mView = { record: 'record', first: 'joy', great: 'wow', good: 'joy', low: 'sad' }[mood];
    const recordLine = r.firstTime
      ? `<div class="pill soft">${I('sparkles')}Первый результат</div>`
      : r.isRecord
        ? `<div class="pill record">${I('trophy')}Новый рекорд</div>`
        : `<div class="pill soft">${I('trophy')}Рекорд: ${game.format(r.best)}</div>`;
    const fmtCount = v => game.format(game.better === 'lower' ? Math.round(v * 10) / 10 : Math.round(v));

    const view = mount(`
      <section class="view result" style="--g:${c.grad}">
        <div class="result-card">
          <div class="result-burst" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
          <div class="result-game"><span class="result-game-ic">${B.glyph(game.id)}</span>${game.title}</div>
          <div class="result-buddy" id="rBuddy"></div>
          <div class="result-score" id="rScore">${fmtCount(0)}</div>
          <div class="result-unit">${game.unit(score)}</div>
          ${recordLine}
          ${extra.summary ? `<p class="result-summary">${extra.summary}</p>` : ''}
          ${r.dailyDone ? `<div class="result-note">${I('calendar')}Задание дня выполнено</div>` : ''}
          ${r.unlocked.length ? `<div class="result-awards">${r.unlocked.map(a => `<span class="award-chip">${I(a.icon)}${a.title}</span>`).join('')}</div>` : ''}
          <div class="result-xp">
            <div class="result-xp-row"><span>${I('sparkles')}+${r.gained} опыта</span><span id="rLvl">Уровень ${r.before.level}</span></div>
            <div class="bar thin"><i id="rBar" style="width:${Math.round(r.before.cur / r.before.need * 100)}%"></i></div>
          </div>
          <div class="result-actions">
            <button class="btn primary big" data-act="again" type="button">${I('refresh')}Ещё раз</button>
            <a class="btn big ghost" href="#/">К играм</a>
          </div>
        </div>
      </section>`);

    const again = view.querySelector('[data-act=again]');
    again.onclick = () => play(game);
    if (finePointer) again.focus({ preventScroll: true });
    UI.countUp(view.querySelector('#rScore'), score, fmtCount, 900);
    B.mascot.buddy(view.querySelector('#rBuddy'), {
      view: mView,
      text: B.mascot.phrase(mood),
      intro: mood === 'record' ? 'flip' : mood === 'great' ? 'jump' : null,
    });

    const bar = view.querySelector('#rBar');
    const lvl = view.querySelector('#rLvl');
    setTimeout(() => {
      if (r.levelUp) {
        bar.style.width = '100%';
        setTimeout(() => {
          bar.style.transition = 'none';
          bar.style.width = '0%';
          void bar.offsetWidth;
          bar.style.transition = '';
          bar.style.width = Math.round(r.after.cur / r.after.need * 100) + '%';
          lvl.textContent = 'Уровень ' + r.after.level;
          lvl.classList.add('up');
          B.sfx.level();
          UI.toast(`<span class="t-ic">${I('medal')}</span><div><b>Уровень ${r.after.level}</b><span>Теперь ты «${r.after.title}»</span></div>`, { kind: 'accent' });
        }, 750);
      } else {
        bar.style.width = Math.round(r.after.cur / r.after.need * 100) + '%';
      }
    }, 450);

    const celebrate = (r.isRecord && !r.firstTime) || r.dailyDone || r.levelUp;
    if (celebrate) {
      view.querySelector('.result-card').classList.add('celebrate');
      if (!r.levelUp) B.sfx.win();
      setTimeout(() => UI.confetti(), 250);
    } else {
      B.sfx.good();
    }
    renderChrome('home');
  }

  // ---------- награды ----------
  function renderAwards() {
    const s = B.state;
    const all = B.allAchievements();
    const got = all.filter(a => s.achievements[a.id]).length;
    const ring = (() => {
      const size = 92, st = 9, r = (size - st) / 2, cc = 2 * Math.PI * r, h = size / 2;
      return `<svg class="ring big" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">
        <circle cx="${h}" cy="${h}" r="${r}" class="ring-bg" stroke-width="${st}"/>
        <circle cx="${h}" cy="${h}" r="${r}" class="ring-fg" stroke-width="${st}" stroke-dasharray="${cc.toFixed(2)}" stroke-dashoffset="${(cc * (1 - got / all.length)).toFixed(2)}" transform="rotate(-90 ${h} ${h})"/></svg>`;
    })();
    const tile = a => {
      const has = !!s.achievements[a.id];
      const g = a.game ? B.getGame(a.game) : null;
      return `<div class="ach ${has ? 'got' : ''}">
        <div class="ach-icon">${I(has ? a.icon : 'lock')}</div>
        <div class="ach-text"><b>${a.title}</b><span>${a.desc}</span>${has ? `<small>Получено ${s.achievements[a.id].split('-').reverse().join('.')}</small>` : g ? `<small>${g.title}</small>` : ''}</div>
      </div>`;
    };
    mount(`
      <section class="view awards">
        <header class="page-head">
          <div class="eyebrow">Коллекция</div>
          <h1 class="large-title">Награды</h1>
        </header>
        <div class="panel awards-top">
          ${got === 0 ? `<div class="awards-mascot">${B.mascot.svg('point', { live: true })}</div>` : `<div class="ring-wrap">${ring}<span class="ring-num big">${got}</span></div>`}
          <div>
            <div class="awards-count">${got} из ${all.length}</div>
            <div class="muted">${got === 0 ? 'Сыграй в любую игру — первая награда уже ждёт.' : got === all.length ? 'Собрано всё. Невероятно!' : 'Награды приходят сами, пока ты играешь. Без спешки.'}</div>
          </div>
        </div>
        <h3 class="group-title">Путь</h3>
        <div class="ach-grid">${all.filter(a => a.group === 'base').map(tile).join('')}</div>
        <h3 class="group-title">Мастерство в играх</h3>
        <div class="ach-grid">${all.filter(a => a.group === 'game').map(tile).join('')}</div>
      </section>`);
  }

  // ---------- профиль ----------
  function radar(cats) {
    const S = 260, C = S / 2, R = 78;
    const ang = i => -Math.PI / 2 + i * Math.PI / 2;
    const pt = (i, r) => [C + Math.cos(ang(i)) * r, C + Math.sin(ang(i)) * r];
    const poly = f => cats.map((_, i) => pt(i, R * f).map(v => v.toFixed(1)).join(',')).join(' ');
    const rings = [0.25, 0.5, 0.75, 1].map(f => `<polygon points="${poly(f)}" class="rd-ring"/>`).join('');
    const axes = cats.map((_, i) => { const [x, y] = pt(i, R); return `<line x1="${C}" y1="${C}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" class="rd-axis"/>`; }).join('');
    const data = cats.map((c, i) => pt(i, Math.max(6, R * c.v / 100)));
    const labels = cats.map((c, i) => {
      const [x, y] = pt(i, R + 30);
      return `<text x="${x.toFixed(1)}" y="${(y - 4).toFixed(1)}" class="rd-name" text-anchor="middle">${c.c.name}</text>
              <text x="${x.toFixed(1)}" y="${(y + 13).toFixed(1)}" class="rd-val" text-anchor="middle">${c.v}%</text>`;
    }).join('');
    return `<svg class="radar" viewBox="0 0 ${S} ${S}" role="img" aria-label="Сильные стороны: ${cats.map(c => `${c.c.name} ${c.v}%`).join(', ')}">
      ${rings}${axes}
      <polygon points="${data.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}" class="rd-data"/>
      ${data.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4" class="rd-dot"/>`).join('')}
      ${labels}</svg>`;
  }

  function renderProfile() {
    const s = B.state;
    const L = B.levelInfo(s.xp);
    const dailyCount = Object.keys(s.daily).length;

    const cats = Object.entries(B.CATEGORIES).map(([k, c]) => {
      const gs = B.games.filter(g => g.category === k);
      const vals = gs.map(g => {
        const st = B.gameStats(g.id);
        return st.best === null ? 0 : Math.min(100, Math.round(B.rating(g, st.best) * 70));
      });
      return { k, c, v: Math.round(vals.reduce((a, b) => a + b, 0) / (vals.length || 1)) };
    });

    // активность за 4 недели
    const cal = [];
    for (let i = 27; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = U.dateKey(d);
      cal.push({ key, n: s.days[key] || 0, daily: !!s.daily[key], day: d.getDate() });
    }
    const daysPlayed = cal.filter(d => d.n).length;

    const view = mount(`
      <section class="view profile">
        <header class="page-head">
          <div class="eyebrow">Твой прогресс</div>
          <h1 class="large-title">Профиль</h1>
        </header>
        <div class="profile-grid">
          <div class="panel me">
            <div class="me-ring">${levelRing(L, 96, 8)}</div>
            <div class="me-text">
              <div class="me-title">${L.title}</div>
              <div class="muted">Уровень ${L.level} · до следующего ${L.need - L.cur} опыта</div>
              <div class="bar thin"><i style="width:${Math.round(L.cur / L.need * 100)}%"></i></div>
            </div>
          </div>
          <div class="stats4">
            <div class="stat-tile"><span class="st-ic">${I('flame')}</span><b>${streakNow()}</b><span>${U.plural(streakNow(), 'день', 'дня', 'дней')} подряд</span></div>
            <div class="stat-tile"><span class="st-ic">${I('star')}</span><b>${s.streak.best}</b><span>лучшая серия</span></div>
            <div class="stat-tile"><span class="st-ic">${I('grid')}</span><b>${s.totalPlays}</b><span>${U.plural(s.totalPlays, 'игра', 'игры', 'игр')}</span></div>
            <div class="stat-tile"><span class="st-ic">${I('calendar')}</span><b>${dailyCount}</b><span>заданий дня</span></div>
          </div>
          <div class="panel radar-panel">
            <h3>Сильные стороны</h3>
            ${radar(cats)}
            <p class="muted small center">Считается по рекордам. 70% — хороший результат.</p>
          </div>
          <div class="panel">
            <h3>Активность <span class="muted small">· ${daysPlayed} ${U.plural(daysPlayed, 'день', 'дня', 'дней')} за 4 недели</span></h3>
            <div class="calendar">${cal.map(d => `<div class="cal-day l${Math.min(4, d.n)} ${d.daily ? 'daily' : ''} ${d.key === U.dateKey() ? 'is-today' : ''}" title="${d.key.split('-').reverse().join('.')}: ${d.n} ${U.plural(d.n, 'игра', 'игры', 'игр')}">${d.day}</div>`).join('')}</div>
          </div>
          <div class="panel records-panel">
            <h3>Рекорды</h3>
            <div class="records">
              ${B.games.map(g => {
                const st = B.gameStats(g.id);
                const c = B.CATEGORIES[g.category];
                return `<a class="rec tap" href="#/game/${g.id}" style="--g:${c.grad}">
                  <span class="rec-icon">${B.glyph(g.id)}</span>
                  <span class="rec-name">${g.title}<small>${st.plays ? `${st.plays} ${U.plural(st.plays, 'игра', 'игры', 'игр')}` : 'ещё без игр'}</small></span>
                  <span class="rec-spark">${sparkline(st.history.slice(-10), g.better === 'lower')}</span>
                  <span class="rec-best">${st.best === null ? '—' : g.format(st.best)}</span>
                  ${I('chevron-right', 'rec-chev')}
                </a>`;
              }).join('')}
            </div>
          </div>
          <div class="panel sync-panel" id="syncPanel"></div>
          <div class="panel settings">
            <h3>Настройки</h3>
            <label class="row">${I('sound')}<span>Звуки</span><input type="checkbox" class="switch" data-set="sound" ${s.sound ? 'checked' : ''}></label>
            <label class="row">${I('vibrate')}<span>Вибрация</span><input type="checkbox" class="switch" data-set="haptics" ${s.haptics ? 'checked' : ''}></label>
            <label class="row">${I('snowflake')}<span>Новогоднее оформление</span><input type="checkbox" class="switch" data-set="festive" ${B.isFestive() ? 'checked' : ''}></label>
            <button class="row tap-soft" type="button" data-act="splash">${I('sparkles')}<span>Показать заставку студии</span>${I('chevron-right', 'row-chev')}</button>
            <button class="row tap-soft danger" type="button" data-act="reset">${I('refresh')}<span>Сбросить прогресс</span></button>
          </div>
          <div class="panel settings">
            <h3>О приложении</h3>
            <div class="row">${I('info')}<span>Версия</span><span class="row-val">1.1</span></div>
            <div class="row">${I('user')}<span>Разработчик</span><span class="row-val">Disorder Game Studio</span></div>
          </div>
        </div>
        <div class="credit"><small>Разработчик</small>Disorder Game Studio</div>
      </section>`);

    view.querySelectorAll('[data-set]').forEach(inp => {
      inp.addEventListener('change', () => {
        B.state[inp.dataset.set] = inp.checked;
        B.save();
        renderChrome('profile');
        if (inp.checked) { B.sfx.unlock(); B.sfx.click(); }
        if (inp.dataset.set === 'festive') {
          UI.toast(inp.checked
            ? `<span class="t-ic">${I('snowflake')}</span><div><b>Праздник включён</b><span>Бунтик уже надел шапку</span></div>`
            : `<span class="t-ic">${I('snowflake')}</span><div><b>Праздник выключен</b><span>Снег убран до следующего раза</span></div>`);
        }
      });
    });
    view.querySelector('[data-act=splash]').onclick = () => UI.replaySplash();
    view.querySelector('[data-act=reset]').onclick = async () => {
      const synced = !!B.sync.status().code;
      const yes = await UI.dialog({
        icon: I('refresh'), title: 'Сбросить прогресс?', danger: true, ok: 'Сбросить',
        text: 'Уровень, рекорды и награды на этом устройстве будут удалены.' +
          (synced ? ' Синхронизация на этом устройстве отключится, чтобы прогресс не вернулся из облака. На других устройствах он останется.' : ''),
      });
      if (!yes) return;
      if (synced) await B.sync.disable();
      B.reset();
      renderChrome('profile');
      renderProfile();
      UI.toast(`<span class="t-ic">${I('refresh')}</span><div><b>Прогресс сброшен</b><span>Начинаем с чистого листа</span></div>`);
    };
    mountSyncPanel(view.querySelector('#syncPanel'));
  }

  // ---------- синхронизация между устройствами ----------
  function ago(ts) {
    const s = Math.round((Date.now() - ts) / 1000);
    if (s < 60) return 'только что';
    if (s < 3600) return `${Math.floor(s / 60)} мин назад`;
    if (s < 86400) return `${Math.floor(s / 3600)} ч назад`;
    return new Date(ts).toLocaleDateString('ru-RU');
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      ta.remove();
      return ok;
    }
  }

  const SYNC_ERRORS = {
    bad_code: 'Код должен состоять из 16 букв и цифр.',
    not_found: 'Такой код не найден. Проверь его на другом устройстве.',
    offline: 'Нет связи с облаком. Попробуй чуть позже.',
    no_cloud: 'Облако пока не подключено.',
  };

  function mountSyncPanel(el) {
    if (!el) return;
    let lastCode = null;

    function statusLine() {
      const s = el.querySelector('[data-status]');
      if (!s) return;
      const st = B.sync.status();
      s.className = 'sync-status ' + (st.busy ? 'busy' : st.err ? 'err' : 'ok');
      s.innerHTML = (st.busy ? I('refresh') + 'Синхронизация…'
        : st.err ? I('x') + 'Нет связи с облаком — прогресс сохранён на устройстве, попробуем позже'
          : st.at ? I('check') + 'Синхронизировано ' + ago(st.at) : 'Ещё не синхронизировано');
    }

    function draw() {
      const st = B.sync.status();
      lastCode = st.code;
      const head = `<h3>${I('cloud')}Синхронизация</h3>`;
      const tgNote = st.inTG ? `<div class="note">${I('send')}<div><b>Ты играешь в Telegram</b><span>Прогресс сохраняется в твоём аккаунте Telegram и общий на всех твоих устройствах.</span></div></div>` : '';
      if (!st.api) {
        el.innerHTML = head + (tgNote || '<p class="sync-lead">Скоро здесь появится общий прогресс на телефоне, компьютере и в Telegram.</p>');
        return;
      }
      if (!st.code) {
        el.innerHTML = `${head}${tgNote}
          <p class="sync-lead">Играй на телефоне, компьютере${st.inTG ? '' : ' и в Telegram'} с общим прогрессом. Без регистрации и почты — по секретному коду.</p>
          <div class="sync-actions">
            <button class="btn primary" type="button" data-s="enable">${I('cloud')}Включить синхронизацию</button>
            <button class="btn ghost" type="button" data-s="have">У меня уже есть код</button>
          </div>
          <form class="sync-form" hidden>
            <input class="sync-input" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false"
              placeholder="ABCD-EFGH-JKLM-NPQR" maxlength="24" aria-label="Код синхронизации">
            <button class="btn primary" type="submit">Подключить</button>
            <p class="sync-error" role="alert" hidden></p>
          </form>`;
        return;
      }
      el.innerHTML = `${head}${tgNote}
        <div class="sync-on">
          <div class="sync-qr" aria-label="QR-код для подключения другого устройства">${B.sync.qrSvg(st.link)}</div>
          <div class="sync-info">
            <div class="sync-label">Твой код синхронизации</div>
            <button class="sync-code tap-soft" type="button" data-s="copycode" title="Скопировать код">${B.sync.prettyCode(st.code)}${I('copy')}</button>
            <p class="sync-hint">Наведи камеру телефона на QR-код или открой ссылку на другом устройстве — прогресс станет общим. Не показывай код посторонним: по нему открывается твой прогресс.</p>
            <div class="sync-actions">
              <button class="btn soft small" type="button" data-s="copylink">${I('copy')}Скопировать ссылку</button>
              <button class="btn ghost small" type="button" data-s="now">${I('refresh')}Синхронизировать</button>
              ${st.botLink ? `<a class="btn ghost small" href="${st.botLink}" target="_blank" rel="noopener">${I('send')}Открыть в Telegram</a>` : ''}
            </div>
            <div class="sync-status" data-status aria-live="polite"></div>
            <button class="sync-off" type="button" data-s="off">Отключить на этом устройстве</button>
          </div>
        </div>`;
      statusLine();
    }

    el.addEventListener('click', async e => {
      const b = e.target.closest('[data-s]');
      if (!b) return;
      const st = B.sync.status();
      if (b.dataset.s === 'enable') {
        b.disabled = true;
        const r = await B.sync.enable();
        draw();
        UI.toast(r.ok
          ? `<span class="t-ic">${I('cloud')}</span><div><b>Синхронизация включена</b><span>Теперь подключи второе устройство по QR-коду</span></div>`
          : `<span class="t-ic">${I('cloud')}</span><div><b>Код создан</b><span>Облако пока недоступно — синхронизируем, как появится связь</span></div>`);
      } else if (b.dataset.s === 'have') {
        const form = el.querySelector('.sync-form');
        form.hidden = !form.hidden;
        if (!form.hidden) form.querySelector('input').focus();
      } else if (b.dataset.s === 'copycode' || b.dataset.s === 'copylink') {
        const ok = await copyText(b.dataset.s === 'copycode' ? B.sync.prettyCode(st.code) : st.link);
        UI.toast(`<span class="t-ic">${I('copy')}</span><div><b>${ok ? 'Скопировано' : 'Не удалось скопировать'}</b><span>${ok ? (b.dataset.s === 'copycode' ? 'Код в буфере обмена' : 'Отправь ссылку себе на другое устройство') : 'Выдели и скопируй вручную'}</span></div>`);
      } else if (b.dataset.s === 'now') {
        await B.sync.syncNow();
      } else if (b.dataset.s === 'off') {
        const yes = await UI.dialog({
          icon: I('cloud'), title: 'Отключить синхронизацию?', ok: 'Отключить',
          text: 'Это устройство перестанет обмениваться прогрессом с облаком. Твой прогресс останется здесь и на других устройствах.',
        });
        if (yes) { await B.sync.disable(); draw(); }
      }
    });

    el.addEventListener('submit', async e => {
      e.preventDefault();
      const form = e.target;
      const input = form.querySelector('input');
      const err = form.querySelector('.sync-error');
      const btn = form.querySelector('button');
      err.hidden = true;
      btn.disabled = true;
      const r = await B.sync.link(input.value);
      btn.disabled = false;
      if (r.ok) {
        UI.toast(`<span class="t-ic">${I('cloud')}</span><div><b>Устройство подключено</b><span>Прогресс объединён с облаком</span></div>`);
        renderProfile();
      } else {
        err.textContent = SYNC_ERRORS[r.error] || SYNC_ERRORS.offline;
        err.hidden = false;
        if (r.error === 'offline' && B.sync.status().code) draw();
      }
    });
    el.addEventListener('input', e => {
      if (!e.target.matches('.sync-input')) return;
      const raw = B.sync.cleanCode(e.target.value).slice(0, 16);
      e.target.value = B.sync.prettyCode(raw);
      const err = el.querySelector('.sync-error');
      if (err) err.hidden = true;
    });

    const off = B.sync.onChange(() => {
      if (!el.isConnected) { off(); return; }
      if (B.sync.status().code !== lastCode) draw(); else statusLine();
    });
    draw();
  }

  async function offerLink(code) {
    const st = B.sync.status();
    const yes = await UI.dialog({
      icon: I('cloud'), title: 'Подключить общий прогресс?', ok: 'Подключить', cancel: 'Не сейчас',
      text: `Это устройство подключится к прогрессу по коду <b>${B.sync.prettyCode(code)}</b>. ` +
        (st.code ? 'Сейчас оно синхронизируется по другому коду — переключимся на новый. ' : '') +
        'Твой текущий прогресс не пропадёт — он объединится с облачным.',
    });
    if (!yes) return;
    const r = await B.sync.link(code);
    UI.toast(r.ok
      ? `<span class="t-ic">${I('cloud')}</span><div><b>Готово!</b><span>Прогресс объединён — играй на любом устройстве</span></div>`
      : `<span class="t-ic">${I('x')}</span><div><b>Не получилось</b><span>${SYNC_ERRORS[r.error] || SYNC_ERRORS.offline}</span></div>`);
  }

  // ---------- запуск ----------
  document.getElementById('brand').innerHTML = B.logo() + '<span>Извилина</span>';
  document.querySelectorAll('[data-ic]').forEach(el => { el.innerHTML = I(el.dataset.ic); });
  document.getElementById('soundBtn').onclick = () => {
    B.state.sound = !B.state.sound;
    B.save();
    renderChrome(document.body.classList.contains('playing') ? 'play' : (document.querySelector('.topnav a.active') || {}).dataset?.nav || 'home');
    if (B.state.sound) { B.sfx.unlock(); B.sfx.click(); }
  };
  document.querySelectorAll('.tabbar a').forEach(a => a.addEventListener('click', () => B.haptic('select')));
  window.addEventListener('hashchange', route);
  route();
  UI.runSplash();

  // прогресс пришёл с другого устройства — обновляем экран (но не посреди игры и не на экране результата)
  B.sync.onChange(info => {
    if (!info || !info.changed || document.body.classList.contains('playing')) return;
    const v = document.querySelector('#app > .view');
    if (v && (v.classList.contains('home') || v.classList.contains('awards') || v.classList.contains('profile'))) {
      const y = window.scrollY;
      route();
      window.scrollTo(0, y);
    } else {
      renderChrome('home');
    }
  });

  // открыли ссылку или QR-код синхронизации — предлагаем подключиться (после заставки)
  const pendingCode = B.sync.takePending();
  if (pendingCode) {
    const ask = () => (document.getElementById('splash') ? setTimeout(ask, 400) : offerLink(pendingCode));
    setTimeout(ask, 700);
  }
})();
