/* Извилина — маскот Бунтик (и его друг Пиксель). Векторный, эмоции и позы меняются кодом. */
(function () {
  'use strict';
  const B = window.Brain;
  const U = B.U;

  // утверждённый облик: квадрат, крупные глаза, круглые тёмные очки, значок студии, Пиксель рядом
  const M = '#a855f7', D = '#7c3aed', SHD = '#9a4cf0', INK = '#1c1236', FR = '#2e1065';
  const PINK = '#f0abfc', LIL = '#c4b5fd', HAT = '#c026d3';
  const H = 52, T = -52, BT = 52, R = 28, FY = -2;

  const ln = d => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  const arm = d => `<path d="${d}" fill="none" stroke="${D}" stroke-width="10" stroke-linecap="round"/>`;

  function eye(x, px, py, wide) {
    const pr = (wide ? 3.6 : 5) * 1.25;
    return `<g class="m-eye"><ellipse cx="${x}" cy="${FY}" rx="${(wide ? 10 : 9) * 1.2}" ry="${(wide ? 12 : 10.5) * 1.2}" fill="#fff"/>` +
      `<circle cx="${x + px}" cy="${FY + py}" r="${pr}" fill="${INK}"/><circle cx="${x + px + 1.8}" cy="${FY + py - 2}" r="2.3" fill="#fff"/>` +
      `<circle cx="${x + px - 2}" cy="${FY + py + 2.4}" r="1" fill="#fff"/></g>`;
  }
  function arcs(up) {
    return [-17, 17].map(x => `<g class="m-eye"><path d="M${x - 7} ${FY + (up ? 3 : -1)}q7 ${up ? -9 : 7} 14 0" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/></g>`).join('');
  }
  function star(x, y, s, c) {
    const a = 2.4 * s, b = 4.6 * s;
    return `<path d="M${x} ${y - 7 * s}l${a} ${b} ${b} ${a} ${-b} ${a} ${-a} ${b} ${-a} ${-b} ${-b} ${-a} ${b} ${-a}z" fill="${c || PINK}"/>`;
  }

  function face(e, look) {
    const E = (px, py, wide) => eye(-17, px, py, wide) + eye(17, px, py, wide);
    const ck = `<ellipse cx="-35" cy="${FY + 21}" rx="6" ry="3.5" fill="${PINK}"/><ellipse cx="35" cy="${FY + 21}" rx="6" ry="3.5" fill="${PINK}"/>`;
    const lp = look || [1, 1];
    switch (e) {
      case 'joy': return E(lp[0], lp[1]) + ln(`M-25 ${FY - 24}q8-5 16 0`) + ln(`M9 ${FY - 24}q8-5 16 0`) + ln(`M-9 ${FY + 23}q9 9 18 0`) + ck;
      case 'wow': return arcs(true) + ln(`M-25 ${FY - 28}q8-6 16 0`) + ln(`M9 ${FY - 28}q8-6 16 0`) +
        `<path d="M-12 ${FY + 19}q12 17 24 0z" fill="${INK}"/><ellipse cx="0" cy="${FY + 25}" rx="5" ry="2.6" fill="#f472b6"/>` + ck;
      case 'calm': return arcs(true) + ln(`M-24 ${FY - 23}q7-4 14 0`) + ln(`M10 ${FY - 23}q7-4 14 0`) + ln(`M-7 ${FY + 24}q7 6 14 0`) + ck;
      case 'think': return E(3, -4) + ln(`M-25 ${FY - 22}h16`) + ln(`M9 ${FY - 28}q8-6 16 0`) + ln(`M-7 ${FY + 26}l13-3`);
      case 'shock': return E(0, 0, true) + ln(`M-25 ${FY - 29}q8-6 16 0`) + ln(`M9 ${FY - 29}q8-6 16 0`) + `<ellipse cx="0" cy="${FY + 26}" rx="5" ry="7" fill="${INK}"/>`;
      case 'sad': return E(0, 3) + ln(`M-25 ${FY - 20}l14-5`) + ln(`M11 ${FY - 25}l14 5`) + ln(`M-7 ${FY + 28}q7-6 14 0`);
      default: return arcs(false) + ln(`M-24 ${FY - 21}h14`) + ln(`M10 ${FY - 21}h14`) + `<circle cx="0" cy="${FY + 25}" r="3.2" fill="${INK}"/>` + ck; // sleep
    }
  }

  function glasses(low) {
    const y = FY + (low ? 6 : 0);
    return `<g fill="none" stroke="${FR}" stroke-width="3.6" stroke-linecap="round"><circle cx="-17" cy="${y}" r="15.5"/><circle cx="17" cy="${y}" r="15.5"/>` +
      `<path d="M-2 ${y - 3}q2-3 4 0M-32.5 ${y - 3}L${-(H - 2)} ${y - 7}M32.5 ${y - 3}L${H - 2} ${y - 7}"/></g>` +
      `<path d="M-11 ${y - 9}l4 4M23 ${y - 9}l4 4" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".85"/>`;
  }

  // значок студии Disorder на груди
  const badge = `<rect x="18" y="${FY + 31}" width="17" height="17" rx="4.5" fill="#fff"/>` +
    `<path d="M23 ${FY + 35.5}h4a4 4 0 0 1 0 8h-4z" fill="none" stroke="${D}" stroke-width="2.4" stroke-linejoin="round"/>` +
    `<rect x="30.5" y="${FY + 33}" width="3.4" height="3.4" rx="1" fill="#f472b6"/>`;

  // новогодняя шапка
  const hat = `<path d="M-44 ${T - 2}C-40 ${T - 40} -6 ${T - 62} 22 ${T - 58}C42 ${T - 55} 58 ${T - 44} 64 ${T - 26}L54 ${T - 22}C48 ${T - 34} 40 ${T - 40} 30 ${T - 40}C34 ${T - 28} 40 ${T - 14} 44 ${T - 2}Z" fill="${HAT}"/>` +
    `<path d="M-14 ${T - 36}C0 ${T - 48} 14 ${T - 52} 24 ${T - 50}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".25"/>` +
    `<rect x="-50" y="${T - 12}" width="100" height="18" rx="9" fill="#fff"/>` +
    `<circle cx="-34" cy="${T - 4}" r="2" fill="#ede9fe"/><circle cx="-8" cy="${T - 2}" r="2" fill="#ede9fe"/><circle cx="20" cy="${T - 5}" r="2" fill="#ede9fe"/><circle cx="40" cy="${T - 2}" r="2" fill="#ede9fe"/>` +
    `<circle cx="60" cy="${T - 22}" r="9.5" fill="#fff"/>`;

  function pixel(v, live, holiday) {
    const sl = v === 'sleep';
    let P = { sleep: [22, T - 12, 0], record: [74, T - 36, 40], wave: [-72, T - 2, -14], point: [-70, T, -12], rest: [-68, T + 2, -10] }[v] || [70, T - 6, 16];
    if (holiday) P = { sleep: [-76, BT + 4, 0], record: [-80, T - 28, -30], wave: [-72, T - 2, -14], point: [-70, T, -12], rest: [-68, T + 2, -10] }[v] || [78, T + 4, 16];
    const eyes = sl
      ? `<path d="M-5 -1h3M2.5 -1h3" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`
      : `<circle cx="-3" cy="-1" r="1.6" fill="${INK}"/><circle cx="3.5" cy="-1" r="1.6" fill="${INK}"/>`;
    const cap = holiday ? `<path d="M-8 -8L1 -21L9 -8Z" fill="${HAT}"/><rect x="-10" y="-11" width="20" height="5" rx="2.5" fill="#fff"/><circle cx="1" cy="-22" r="2.8" fill="#fff"/>` : '';
    return `<g transform="translate(${P[0]} ${P[1]}) rotate(${P[2]})"><g class="${live && !sl ? 'm-px' : ''}"><rect x="-9" y="-9" width="18" height="18" rx="4.5" fill="${PINK}"/>${eyes}${cap}</g></g>`;
  }

  const EMOTIONS = ['joy', 'wow', 'think', 'shock', 'sad', 'sleep'];
  const POSE_FACE = { wave: 'joy', point: 'joy', record: 'wow', rest: 'calm' };

  function body(v, live, holiday) {
    const e = EMOTIONS.includes(v) || v === 'calm' ? v : POSE_FACE[v] || 'joy';
    const dy = v === 'record' ? -16 : 0;
    const look = v === 'point' ? [4, 0] : null;
    const rl = `M${-H} 16q-12 8-14 22`, rr = `M${H} 16q12 8 14 22`;
    let back = '', front = '', extra = '';
    if (v === 'wow' || v === 'record') back = arm(`M${-H} 4q-16-8-18-30`) + arm(`M${H} 4q16-8 18-30`);
    else if (v === 'shock') back = arm(`M${-H} 10q-18-2-26-14`) + arm(`M${H} 10q18-2 26-14`);
    else if (v === 'think') { back = arm(rl); front = arm(`M${H - 2} 26Q${H - 4} ${FY + 42} 26 ${FY + 34}`) + `<circle cx="24" cy="${FY + 34}" r="8" fill="${D}"/>`; }
    else if (v === 'wave') {
      back = arm(rl) + `<g class="m-wave">${arm(`M${H} 8q22-6 24-30`)}</g>`;
      extra = `<path d="M${H + 28} -50q6 6 4 14M${H + 37} -57q8 9 5 21" fill="none" stroke="${LIL}" stroke-width="3" stroke-linecap="round"/>`;
    }
    else if (v === 'point') { back = arm(rl) + arm(`M${H} 8q20 0 32-8`); front = `<circle cx="${H + 33}" cy="0" r="7.5" fill="${D}"/>`; extra = star(H + 42, -22, 0.8, LIL); }
    else if (v === 'rest') {
      front = `<path d="M-4 20q-3-5 0-9M5 20q-3-5 0-9" fill="none" stroke="${LIL}" stroke-width="2.5" stroke-linecap="round"/>` +
        `<rect x="-13" y="26" width="26" height="22" rx="5" fill="#fff" stroke="${FR}" stroke-width="3"/><path d="M13 31q9 0 9 7t-9 7" fill="none" stroke="${FR}" stroke-width="3"/>` +
        arm(`M${-H} 22q4 16 32 18`) + arm(`M${H} 22q-4 16-32 18`);
    }
    else back = arm(rl) + arm(rr);
    if (v === 'record') {
      extra = `<rect x="-76" y="${T - 22}" width="9" height="9" rx="2" fill="${PINK}"/><circle cx="64" cy="${T - 6}" r="4.5" fill="${LIL}"/>` +
        `<rect x="-86" y="-24" width="8" height="8" rx="2" fill="${D}"/><circle cx="84" cy="-14" r="4" fill="${PINK}"/><circle cx="-40" cy="${T - 46}" r="4" fill="${LIL}"/>` +
        star(30, T - 48, 0.8) + star(-66, -44, 0.6, LIL);
    }
    const zx = holiday ? -76 : 48;
    const zz = v === 'sleep' ? `<path d="M${zx} ${T - 22}h10l-10 12h10M${zx + 14} ${T - 46}h13l-13 15.6h13" fill="none" stroke="#8b5cf6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` : '';
    const shape = `<rect x="${-H}" y="${T}" width="${2 * H}" height="${BT - T}" rx="${R}" fill="${M}"/>` +
      `<path d="M${-H} ${BT - R}A${R} ${R} 0 0 0 ${-H + R} ${BT}H${H - R}A${R} ${R} 0 0 0 ${H} ${BT - R}Q0 ${BT - R + 16} ${-H} ${BT - R}Z" fill="${SHD}"/>` +
      `<rect x="${-H + 12}" y="${T + 10}" width="26" height="9" rx="4.5" fill="#fff" opacity=".35"/><circle cx="${-H + 46}" cy="${T + 14.5}" r="4.5" fill="#fff" opacity=".35"/>`;
    const feet = `<rect x="-30" y="${BT - 2}" width="22" height="12" rx="6" fill="${D}"/><rect x="8" y="${BT - 2}" width="22" height="12" rx="6" fill="${D}"/>`;
    return `<ellipse cx="0" cy="${BT + 18}" rx="${v === 'record' ? 34 : 50}" ry="7" fill="rgba(124,58,237,.14)"/>` +
      `<g transform="translate(0 ${dy})"><g class="${live ? 'm-breathe' : ''}">${back}${feet}${shape}${holiday ? hat : ''}${face(e, look)}${glasses(e === 'sleep')}${badge}${front}</g></g>` +
      `${extra}${zz}${pixel(v, live, holiday)}`;
  }

  // svg-строка с маскотом
  function svg(view, opts = {}) {
    const holiday = opts.holiday !== undefined ? opts.holiday : B.isFestive();
    return `<svg class="mascot ${opts.live ? 'live' : ''}" viewBox="-110 -135 220 220" aria-hidden="true" focusable="false"><g class="m-act">${body(view, opts.live, holiday)}</g></svg>`;
  }

  // движения: jump | flip | dance
  function act(root, name) {
    const g = root && root.querySelector('.m-act');
    if (!g || B.ui && B.ui.reduceMotion) return;
    g.classList.remove('m-jump', 'm-flip', 'm-dance');
    void g.getBoundingClientRect();
    g.classList.add('m-' + name);
    g.addEventListener('animationend', () => g.classList.remove('m-' + name), { once: true });
  }

  // моргание всех «живых» маскотов
  setInterval(() => {
    document.querySelectorAll('.mascot.live').forEach(m => {
      if (Math.random() < 0.25) return;
      m.classList.add('m-blink');
      setTimeout(() => m.classList.remove('m-blink'), 150);
    });
  }, 3200);

  // ---------- фразы ----------
  const PHRASES = {
    hello: ['Привет! Сыграем?', 'Я Бунтик. Разомнём мозги?', 'Выбирай любую игру — я рядом', 'Пара минут — и голова как новая'],
    helloFestive: ['С наступающим! Разомнём мозги перед праздником?', 'Пока все режут салаты — мы тренируем голову', 'Пиксель уже нарядился. Сыграем?'],
    helloNewYear: ['С Новым годом! Новый год — новые рекорды', 'Салаты съедены, пора размяться!'],
    night: ['Уже поздно… может, одну игру и спать?', 'Ш-ш-ш, Пиксель уже спит'],
    pet: ['Хи-хи, щекотно!', 'Эй, осторожно, очки!', 'Пиксель, не крутись!', 'Ещё разок?', 'Я, между прочим, думаю', 'Оп-па!'],
    wake: ['Ой! Я не сплю, я думаю!', 'А? Что? Я тут!'],
    record: ['Новый рекорд! Это надо отметить', 'Вот это да! Я аж подпрыгнул', 'Рекорд! Пиксель, неси конфетти!'],
    great: ['Отлично получилось!', 'Мозг явно в форме', 'Вот это скорость мысли!'],
    good: ['Хорошо! Ещё попытка — и будет рекорд', 'Неплохо, продолжаем в том же духе'],
    low: ['Ничего, мозг так и учится', 'Первый блин комом — второй будет лучше', 'Главное — тренировка, а не очки'],
    first: ['Первая игра — уже успех!', 'Отличное начало. Запомним этот результат'],
    noAwards: ['Сыграй в любую игру — первая награда уже ждёт'],
    pause: ['Передохнём? Я подожду', 'Чай остывает, а мозг отдыхает', 'Пиксель тоже взял перерыв', 'Таймер на паузе — я присмотрю'],
  };
  const phrase = key => U.pick(PHRASES[key] || PHRASES.hello);

  // интерактивный «друг»: маскот + облачко с фразой, реагирует на касание
  function buddy(container, opts) {
    let view = opts.view || 'joy';
    container.classList.add('buddy');
    container.innerHTML = `<div class="say" role="status"><span>${opts.text || ''}</span></div>` +
      `<button class="buddy-btn" type="button" aria-label="Бунтик — нажми, чтобы поиграть с ним">${svg(view, { live: true })}</button>`;
    const btn = container.querySelector('.buddy-btn');
    const say = container.querySelector('.say');
    let hideTimer = null;

    function tell(text, ms) {
      say.querySelector('span').textContent = text;
      say.classList.remove('show', 'pop');
      void say.offsetWidth;
      say.classList.add('show', 'pop');
      clearTimeout(hideTimer);
      if (ms) hideTimer = setTimeout(() => say.classList.remove('show'), ms);
    }
    function setView(v) {
      view = v;
      btn.innerHTML = svg(v, { live: true });
    }

    btn.addEventListener('click', () => {
      B.sfx.unlock();
      if (view === 'sleep') {
        B.sfx.go();
        setView('shock');
        act(btn, 'jump');
        tell(phrase('wake'), opts.autoHide ? 3500 : 0);
        setTimeout(() => { if (view === 'shock') setView('joy'); }, 1600);
        return;
      }
      B.sfx.click();
      B.haptic('light');
      act(btn, U.pick(['jump', 'flip', 'dance']));
      tell(phrase('pet'), opts.autoHide ? 3000 : 0);
    });

    if (opts.text) tell(opts.text, opts.autoHide ? 4500 : 0);
    if (opts.intro) setTimeout(() => act(btn, opts.intro), 450);
    return { tell, setView, act: name => act(btn, name) };
  }

  B.mascot = { svg, act, buddy, phrase };
})();
