/* Извилина — интерфейсные эффекты: заставка, «рябь» при нажатии, уведомления, конфетти, анимация чисел */
(function () {
  'use strict';
  const B = window.Brain;
  const U = B.U;
  const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.documentElement.classList.add('pf-' + B.platform);

  // в iOS Safari состояние :active работает только при наличии обработчика touchstart
  document.addEventListener('touchstart', () => {}, { passive: true });

  function setThemeColor(c) {
    const m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', c);
  }

  // ---------- «рябь» от точки касания ----------
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest('.btn, .tap, .ripple, .opt, .num, .target-ops button, .cell, .seg-btn');
    if (!el || el.disabled || reduceMotion) return;
    const r = el.getBoundingClientRect();
    const size = Math.max(r.width, r.height) * 2.2;
    const s = document.createElement('span');
    s.className = 'rp';
    s.style.width = s.style.height = size + 'px';
    s.style.left = (e.clientX - r.left - size / 2) + 'px';
    s.style.top = (e.clientY - r.top - size / 2) + 'px';
    el.appendChild(s);
    setTimeout(() => s.remove(), 650);
  }, { passive: true });

  // ---------- уведомления ----------
  function toast(html, opts = {}) {
    const box = document.getElementById('toasts');
    const t = document.createElement('div');
    t.className = 'toast ' + (opts.kind || '');
    t.setAttribute('role', 'status');
    t.innerHTML = html;
    box.appendChild(t);
    const hide = () => { t.classList.add('out'); setTimeout(() => t.remove(), 450); };
    t.addEventListener('click', hide);
    setTimeout(hide, opts.ms || 3400);
  }

  // ---------- окно-вопрос (вместо системного confirm) ----------
  function dialog({ title, text, ok = 'Да', cancel = 'Отмена', icon = '', danger = false }) {
    return new Promise(resolve => {
      const wrap = document.createElement('div');
      wrap.className = 'dlg-wrap';
      wrap.innerHTML = `<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dlgTitle">
        ${icon ? `<div class="dlg-ic">${icon}</div>` : ''}
        <h2 id="dlgTitle">${title}</h2>
        ${text ? `<p>${text}</p>` : ''}
        <div class="dlg-actions">
          <button class="btn ${danger ? 'danger' : 'primary'}" type="button" data-r="1">${ok}</button>
          ${cancel ? `<button class="btn ghost" type="button" data-r="0">${cancel}</button>` : ''}
        </div></div>`;
      document.body.appendChild(wrap);
      const close = r => {
        wrap.classList.add('out');
        document.removeEventListener('keydown', onKey);
        setTimeout(() => wrap.remove(), 220);
        resolve(r);
      };
      const onKey = e => { if (e.key === 'Escape') close(false); };
      document.addEventListener('keydown', onKey);
      wrap.addEventListener('click', e => {
        const b = e.target.closest('[data-r]');
        if (b) close(b.dataset.r === '1');
        else if (e.target === wrap) close(false);
      });
      setTimeout(() => { const b = wrap.querySelector('[data-r="1"]'); if (b) b.focus({ preventScroll: true }); }, 60);
    });
  }

  // ---------- конфетти ----------
  function confetti(n = 80) {
    if (reduceMotion) return;
    const colors = ['#7c3aed', '#a855f7', '#d946ef', '#c4b5fd', '#ffffff', '#f0abfc', '#818cf8'];
    const layer = document.createElement('div');
    layer.className = 'confetti';
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i');
      p.style.left = Math.random() * 100 + '%';
      p.style.background = U.pick(colors);
      p.style.animationDelay = Math.random() * 0.45 + 's';
      p.style.animationDuration = 1.7 + Math.random() * 1.4 + 's';
      p.style.setProperty('--sx', U.rand(-80, 80) + 'px');
      p.style.setProperty('--rot', U.rand(360, 1080) + 'deg');
      if (Math.random() < 0.35) p.style.borderRadius = '50%';
      layer.appendChild(p);
    }
    document.body.appendChild(layer);
    setTimeout(() => layer.remove(), 3800);
  }

  // ---------- плавный счёт чисел ----------
  function countUp(el, to, fmt, ms = 900) {
    if (reduceMotion || !to) { el.textContent = fmt(to, true); return; }
    const start = performance.now();
    let done = false;
    const step = now => {
      const p = Math.min(1, (now - start) / ms);
      const e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(to * e, p === 1);
      if (p < 1) requestAnimationFrame(step); else done = true;
    };
    requestAnimationFrame(step);
    setTimeout(() => { if (!done) el.textContent = fmt(to, true); }, ms + 400);
  }

  // ---------- заставка Disorder Game Studio + экран встречи ----------
  function runSplash(onEnter) {
    const splash = document.getElementById('splash');
    if (!splash) return onEnter && onEnter();
    if (document.documentElement.classList.contains('no-splash')) {
      splash.remove();
      return onEnter && onEnter();
    }
    setThemeColor('#3b0f7a');
    document.body.classList.add('splash-open');

    // Бунтик на экране встречи (+ новогодние слова и снег)
    const wm = splash.querySelector('#welcomeMascot');
    if (wm && B.mascot) wm.innerHTML = B.mascot.svg('wave', { live: true });
    if (B.isFestive()) {
      const ny = B.newYear();
      const say = splash.querySelector('#welcomeSay');
      const txt = splash.querySelector('#welcomeText');
      if (ny.after) {
        say.textContent = 'С Новым годом! Я Бунтик';
        txt.textContent = `${B.games.length} коротких игр для памяти, внимания, счёта и логики. Новый год — новые рекорды!`;
      } else {
        say.textContent = 'С наступающим! Я Бунтик';
        txt.textContent = `До Нового года ${ny.daysLeft} ${U.plural(ny.daysLeft, 'день', 'дня', 'дней')}. ${B.games.length} коротких игр для памяти, внимания, счёта и логики — разомнём голову перед праздником.`;
      }
      if (!reduceMotion) splash.querySelector('.splash-bg').insertAdjacentHTML('beforeend', `<div class="snow light">${snowFlakes(24, true)}</div>`);
    }

    // «D» из квадратов, которые собираются из хаоса
    const mark = splash.querySelector('#studioMark');
    const D = ['11100', '10010', '10001', '10001', '10010', '11100'];
    let k = 0;
    D.forEach((row, y) => [...row].forEach((c, x) => {
      if (c !== '1') return;
      const s = document.createElement('i');
      s.style.setProperty('--x', x);
      s.style.setProperty('--y', y);
      s.style.setProperty('--dx', U.rand(-170, 170) + 'px');
      s.style.setProperty('--dy', U.rand(-170, 170) + 'px');
      s.style.setProperty('--r', U.rand(-240, 240) + 'deg');
      s.style.setProperty('--d', (k++ * 42) + 'ms');
      mark.appendChild(s);
    }));
    // один «непослушный» квадрат — фирменный беспорядок
    const rebel = document.createElement('i');
    rebel.className = 'rebel';
    rebel.style.setProperty('--x', 3.6);
    rebel.style.setProperty('--y', -0.7);
    rebel.style.setProperty('--dx', '160px');
    rebel.style.setProperty('--dy', '-120px');
    rebel.style.setProperty('--r', '200deg');
    rebel.style.setProperty('--d', (k * 42 + 120) + 'ms');
    mark.appendChild(rebel);

    // буквы названия тоже прилетают вразнобой
    splash.querySelectorAll('.studio-name span').forEach((s, i) => {
      s.style.setProperty('--dx', U.rand(-60, 60) + 'px');
      s.style.setProperty('--dy', U.rand(-50, 50) + 'px');
      s.style.setProperty('--r', U.rand(-70, 70) + 'deg');
      s.style.setProperty('--d', (i * 55) + 'ms');
    });

    let stage = 'studio';
    const toWelcome = () => {
      if (stage !== 'studio') return;
      stage = 'welcome';
      splash.classList.add('welcome-on');
      setTimeout(() => { if (B.mascot && wm) B.mascot.act(wm, 'jump'); }, 750);
      setTimeout(() => { const b = splash.querySelector('#enterBtn'); if (b) b.focus({ preventScroll: true }); }, 900);
    };
    requestAnimationFrame(() => requestAnimationFrame(() => splash.classList.add('go')));
    const timer = setTimeout(toWelcome, reduceMotion ? 900 : 3300);
    splash.addEventListener('click', e => {
      if (stage === 'studio') { clearTimeout(timer); toWelcome(); return; }
      if (e.target.closest('#enterBtn') && stage === 'welcome') {
        stage = 'out';
        B.sfx.unlock();
        B.sfx.go();
        try { sessionStorage.setItem('izv.splash', '1'); } catch (err) { /* ignore */ }
        splash.classList.add('out');
        setThemeColor('#f7f4ff');
        document.body.classList.remove('splash-open');
        setTimeout(() => splash.remove(), 750);
        if (onEnter) onEnter();
      }
    });
  }

  // ---------- новогоднее оформление ----------
  function snowFlakes(n, light) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const flake = Math.random() < 0.3;
      const size = flake ? U.rand(12, 20) : U.rand(4, 9);
      const op = light ? 0.45 + Math.random() * 0.45 : 0.3 + Math.random() * 0.35;
      const style = `--x:${(Math.random() * 100).toFixed(1)}%;--s:${size}px;--d:${U.rand(10, 22)}s;--delay:-${U.rand(0, 22)}s;--sway:${U.rand(-50, 50)}px;--o:${op.toFixed(2)}`;
      s += flake ? `<i class="sf flake" style="${style}">${B.icon('snowflake')}</i>` : `<i class="sf" style="${style}"></i>`;
    }
    return s;
  }

  const GARLAND_COLORS = ['#d946ef', '#a855f7', '#fbbf24', '#f0abfc', '#818cf8'];
  function buildGarland() {
    const g = document.getElementById('garland');
    if (!g) return;
    const w = Math.max(320, Math.ceil(g.getBoundingClientRect().width || window.innerWidth));
    const step = 46;
    const n = Math.ceil(w / step) + 1;
    let wire = 'M0 2';
    let bulbs = '';
    for (let i = 0; i < n; i++) {
      const x0 = i * step, mid = x0 + step / 2;
      wire += ` Q${mid} 14 ${x0 + step} 2`;
      bulbs += `<g class="bulb b${i % 4}" transform="translate(${mid} 8)"><rect x="-2.5" y="-1" width="5" height="4" rx="1" fill="#6d28d9"/><ellipse cx="0" cy="8.5" rx="4.2" ry="6" fill="${GARLAND_COLORS[i % GARLAND_COLORS.length]}"/></g>`;
    }
    g.innerHTML = `<svg width="${w}" height="26" viewBox="0 0 ${w} 26"><path d="${wire}" fill="none" stroke="#7c3aed" stroke-opacity=".4" stroke-width="1.5"/>${bulbs}</svg>`;
  }
  let garlandTimer = null;
  window.addEventListener('resize', () => {
    if (!document.documentElement.classList.contains('festive')) return;
    clearTimeout(garlandTimer);
    garlandTimer = setTimeout(buildGarland, 200);
  });

  const BRAND_HAT = '<svg viewBox="0 0 40 32" aria-hidden="true"><path d="M3 24C5 11 15 3 25 4c7 .7 10 6 11 12l-4.5 1.2c-.8-3.8-2.6-6.4-5.5-6.7 1.8 4 3 8.8 3 13.5z" fill="#c026d3"/><rect x="0.5" y="21" width="33" height="9" rx="4.5" fill="#fff" stroke="#e9d5ff"/><circle cx="35" cy="17.5" r="4.2" fill="#fff" stroke="#e9d5ff"/></svg>';

  function setFestive(on) {
    const root = document.documentElement;
    root.classList.toggle('festive', on);
    let layer = document.getElementById('snowLayer');
    if (on && !layer && !reduceMotion) {
      document.body.insertAdjacentHTML('afterbegin', `<div class="snow" id="snowLayer" aria-hidden="true">${snowFlakes(26, false)}</div>`);
    } else if (!on && layer) layer.remove();
    const brand = document.getElementById('brand');
    if (brand) {
      const hat = brand.querySelector('.brand-hat');
      if (on && !hat) brand.insertAdjacentHTML('afterbegin', `<span class="brand-hat">${BRAND_HAT}</span>`);
      else if (!on && hat) hat.remove();
    }
    if (on) buildGarland();
    else { const g = document.getElementById('garland'); if (g) g.innerHTML = ''; }
  }

  function replaySplash() {
    try { sessionStorage.removeItem('izv.splash'); } catch (e) { /* ignore */ }
    location.hash = '#/';
    location.reload();
  }

  B.ui = { toast, dialog, confetti, countUp, runSplash, replaySplash, setThemeColor, setFestive, reduceMotion };
})();
