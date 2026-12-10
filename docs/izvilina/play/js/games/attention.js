/* Категория «Внимание»: Цвет и слово, Таблица чисел, Найди лишнее, Стрелки */
(function () {
  'use strict';
  const B = window.Brain;

  // ================= Цвет и слово =================
  const COLORS = [
    { name: 'красный', hex: '#ef4444' },
    { name: 'синий', hex: '#3b82f6' },
    { name: 'зелёный', hex: '#22c55e' },
    { name: 'жёлтый', hex: '#facc15' },
    { name: 'фиолетовый', hex: '#a855f7' },
    { name: 'оранжевый', hex: '#fb923c' },
  ];

  const hexRgb = h => `rgb(${parseInt(h.slice(1, 3), 16)}, ${parseInt(h.slice(3, 5), 16)}, ${parseInt(h.slice(5, 7), 16)})`;
  function inkName(stage) {
    const w = stage.querySelector('#word');
    const c = w ? w.style.color : '';
    const hit = COLORS.find(x => hexRgb(x.hex) === c);
    return hit ? hit.name : '';
  }
  const hudFind = () => Number((document.querySelector('[data-k=find] .hud-val') || {}).textContent) || 0;

  B.registerGame({
    id: 'stroop',
    title: 'Цвет и слово',
    category: 'attention',
    short: 'Мозг читает слово, а ты смотри на цвет',
    rules: [
      'Появится название цвета, написанное другим цветом. Нажми кнопку с ЦВЕТОМ БУКВ, а не с тем, что написано.',
      'Иногда табличка сверху меняется на «СМЫСЛ СЛОВА» — тогда выбирай то, что написано.',
      'Чем больше очков, тем больше цветов. С 12 очков кнопки время от времени перемешиваются — об этом будет надпись. Ошибка отнимает 2 секунды.',
      'Подсказка: можно нажимать цифры 1–6 на клавиатуре.',
    ],
    unit: B.units('очко', 'очка', 'очков'),
    xp: s => 10 + s * 2.5,
    dailyGoal: { value: 20, text: 'набери 20 очков' },
    achievements: [
      { id: 'stroop30', icon: 'palette', title: 'Железный фокус', desc: 'Набери 30 очков в «Цвет и слово»', when: b => b >= 30 },
    ],
    tutorial: [
      { at: '#word', say: s => `Слово «${(s.querySelector('#word') || {}).textContent.toLowerCase()}» написано цветом «${inkName(s)}». Важен цвет букв, а не смысл.` },
      { at: '#btns', say: s => `Нажми кнопку «${inkName(s)}» — это цвет букв.`, wait: 'good', hint: 'Это смысл слова, а не цвет. Смотри на краску букв нового слова!' },
      { at: '#rule', say: 'Иногда здесь появится «Смысл слова» — тогда выбирай то, что написано.' },
      { say: 'Готово! 45 секунд, ошибка отнимает 2 секунды. На клавиатуре работают цифры 1–6.' },
    ],
    start(stage, ctx) {
      const { U } = ctx;
      let score = 0, wrong = 0, cur = null, order = [], locked = false, shuffledAt = 0;

      const hud = ctx.hud({
        time: { icon: 'clock', label: 'Время', value: '45' },
        score: { icon: 'check', label: 'Очки', value: '0' },
      });

      stage.innerHTML = `
        <div class="stroop">
          <div class="rule" id="rule"></div>
          <div class="stroop-word" id="word"></div>
          <div class="stroop-btns" id="btns"></div>
        </div>`;
      const elRule = stage.querySelector('#rule');
      const elWord = stage.querySelector('#word');
      const elBtns = stage.querySelector('#btns');

      // кнопки перерисовываем, только когда меняется их набор или порядок — иначе они стоят на месте
      function drawButtons() {
        elBtns.innerHTML = order.map((c, i) => `<button type="button" class="ripple" data-n="${c.name}"><small>${i + 1}</small>${c.name}</button>`).join('');
      }

      function next() {
        const k = score < 8 ? 4 : score < 16 ? 5 : 6;
        const active = COLORS.slice(0, k);
        const word = U.pick(active);
        const ink = Math.random() < 0.2 ? word : U.pick(active.filter(c => c !== word));
        const rule = score >= 8 && Math.random() < 0.3 ? 'word' : 'ink';
        const ruleChanged = cur && cur.rule !== rule;
        cur = { word, ink, rule, answer: rule === 'ink' ? ink.name : word.name };

        elRule.className = 'rule ' + rule;
        elRule.innerHTML = rule === 'ink' ? ctx.icon('palette') + 'Цвет букв' : ctx.icon('book') + 'Смысл слова';
        if (ruleChanged) { elRule.classList.remove('pop'); void elRule.offsetWidth; elRule.classList.add('pop'); }
        elWord.textContent = word.name.toUpperCase();
        elWord.style.setProperty('--len', word.name.length);
        elWord.style.color = ink.hex;
        elWord.classList.remove('pop'); void elWord.offsetWidth; elWord.classList.add('pop');

        if (order.length !== k) {
          // добавился новый цвет: кнопки по порядку, новая — в конце
          const grew = order.length && k > order.length;
          order = order.length ? order.concat(active.slice(order.length)) : active.slice();
          drawButtons();
          if (grew) ctx.float('Новый цвет!', 'good', elBtns.lastElementChild);
        } else if (score >= 12 && score - shuffledAt >= 6 && !ctx.practice) {
          // с 12 очков — перемешиваем раз в 6 ответов и честно предупреждаем
          shuffledAt = score;
          let s;
          do { s = U.shuffle(active); } while (s.every((c, i) => c === order[i]));
          order = s;
          drawButtons();
          elBtns.classList.remove('shuffled'); void elBtns.offsetWidth; elBtns.classList.add('shuffled');
          ctx.float('Кнопки перемешались!', '', elBtns);
        }
      }

      function answer(name, btn) {
        if (locked || !cur) return;
        if (name === cur.answer) {
          score++;
          hud.set('score', score);
          hud.flash('score', 'good');
          ctx.sfx.good();
          next();
        } else {
          wrong++;
          timer.add(-2);
          hud.flash('time', 'bad');
          ctx.sfx.bad();
          ctx.float('−2 с', 'bad', btn || elWord);
          ctx.shake(elWord);
          locked = true;
          elBtns.classList.add('locked');
          ctx.setTimeout(() => { locked = false; elBtns.classList.remove('locked'); next(); }, 300);
        }
      }

      ctx.tap(elBtns, 'button', b => answer(b.dataset.n, b));
      ctx.onKey(e => {
        const i = Number(e.key) - 1;
        if (i >= 0 && i < order.length) answer(order[i].name, elBtns.children[i]);
      });

      const timer = ctx.countdown(45, t => {
        hud.set('time', Math.ceil(t));
        hud.warn('time', t <= 10);
      }, () => ctx.finish(score, { summary: `Ошибок: ${wrong}` }));

      next();
    },
  });

  // ================= Таблица чисел =================
  B.registerGame({
    id: 'schulte',
    title: 'Таблица чисел',
    category: 'attention',
    better: 'lower',
    short: 'Найди числа от 1 до 25 по порядку',
    rules: [
      'В таблице 5×5 перемешаны числа от 1 до 25.',
      'Нажимай на них строго по порядку: 1, 2, 3… как можно быстрее.',
      'Старайся не водить глазами, а держать взгляд в центре таблицы — так тренируется периферийное зрение.',
      'Каждая ошибка добавляет 1 секунду. Чем меньше время — тем лучше.',
    ],
    format: s => s.toFixed(1).replace('.', ','),
    unit: () => 'сек',
    xp: s => Math.max(15, Math.round(110 - s * 1.5)),
    dailyGoal: { value: 40, text: 'пройди быстрее 40 секунд' },
    achievements: [
      { id: 'schulte25', icon: 'focus', title: 'Орлиный глаз', desc: 'Пройди «Таблицу чисел» быстрее 25 секунд', when: b => b <= 25 },
      { id: 'schulte18', icon: 'clock', title: 'Молния', desc: 'Пройди «Таблицу чисел» быстрее 18 секунд', when: b => b <= 18 },
    ],
    tutorial: [
      { at: '#grid', say: 'Тут спрятаны числа от 1 до 25. Нажимай их строго по порядку.' },
      { at: s => s.querySelector('.sc-cell[data-v="1"]'), say: 'Начнём с единицы — вот она! Нажми.', until: () => hudFind() >= 2 },
      { at: '#grid', say: 'Теперь найди 2 и 3 сам. Держи взгляд в центре, у розовой точки.', until: () => hudFind() >= 4 },
      { say: 'Чем быстрее пройдёшь всю таблицу — тем лучше. Ошибка добавляет секунду.' },
    ],
    start(stage, ctx) {
      const { U } = ctx;
      const N = 25;
      let next = 1, mistakes = 0;
      const startAt = ctx.now();
      const palette = ['#7c3aed', '#a21caf', '#db2777', '#4f46e5', '#9333ea', '#2563eb', '#c026d3', '#6d28d9'];

      const hud = ctx.hud({
        find: { icon: 'search', label: 'Найди', value: '1' },
        time: { icon: 'clock', label: 'Время', value: '0,0' },
        miss: { icon: 'x', label: 'Ошибки', value: '0' },
      });

      stage.innerHTML = `
        <div class="schulte">
          <div class="schulte-grid" id="grid">
            ${U.shuffle([...Array(N).keys()].map(i => i + 1)).map(v =>
              `<button type="button" class="sc-cell" data-v="${v}" style="color:${U.pick(palette)};font-size:${(1.15 + Math.random() * 0.6).toFixed(2)}em">${v}</button>`).join('')}
            <div class="sc-dot"></div>
          </div>
          <div class="timebar progress"><i id="prog" style="width:0%"></i></div>
        </div>`;
      const elGrid = stage.querySelector('#grid');
      const elProg = stage.querySelector('#prog');

      const elapsed = () => (ctx.now() - startAt) / 1000 + mistakes;
      ctx.setInterval(() => hud.set('time', elapsed().toFixed(1).replace('.', ',')), 100);

      ctx.tap(elGrid, '.sc-cell', c => {
        const v = Number(c.dataset.v);
        if (v === next) {
          c.classList.remove('ok'); void c.offsetWidth; c.classList.add('ok');
          ctx.sfx.tick();
          next++;
          elProg.style.width = ((next - 1) / N * 100) + '%';
          if (next > N) {
            const t = Math.round(elapsed() * 10) / 10;
            ctx.sfx.good();
            ctx.finish(t, { summary: `Ошибок: ${mistakes}${mistakes ? ` (+${mistakes} сек штрафа)` : ' — идеально!'}` });
            return;
          }
          hud.set('find', next);
        } else if (v > next) { // уже найденные числа не штрафуем
          mistakes++;
          hud.set('miss', mistakes);
          hud.flash('miss', 'bad');
          c.classList.remove('no'); void c.offsetWidth; c.classList.add('no');
          ctx.sfx.bad();
        }
      });
    },
  });

  // ================= Найди лишнее =================
  const PAIRS = [
    ['Ш', 'Щ'], ['Е', 'Ё'], ['И', 'Й'], ['ь', 'ъ'], ['б', '6'], ['З', '3'], ['О', '0'], ['п', 'н'],
    ['8', 'В'], ['E', 'F'], ['C', 'G'], ['P', 'R'], ['b', 'd'], ['p', 'q'], ['6', '9'], ['Ц', 'Щ'],
    ['O', 'Q'], ['m', 'n'], ['M', 'N'], ['V', 'W'], ['5', 'S'], ['2', 'Z'], ['Ж', 'Х'], ['Л', 'Д'],
    ['Ы', 'Ь'], ['К', 'Ж'], ['Q', '0'], ['U', 'V'], ['h', 'n'], ['Б', 'Ъ'],
  ];

  B.registerGame({
    id: 'odd',
    title: 'Найди лишнее',
    category: 'attention',
    short: 'Одна плитка не такая, как все',
    rules: [
      'Среди одинаковых плиток спряталась одна отличающаяся: другим символом или чуть другим оттенком.',
      'Найди её и нажми как можно быстрее. С каждой находкой поле растёт, а отличия становятся тоньше.',
      'На всё 60 секунд. Ошибка отнимает 3 секунды.',
    ],
    unit: B.units('находка', 'находки', 'находок'),
    xp: s => 10 + s * 3,
    dailyGoal: { value: 15, text: 'найди 15 отличий' },
    achievements: [
      { id: 'odd25', icon: 'search', title: 'Детектив', desc: 'Найди 25 отличий в «Найди лишнее»', when: b => b >= 25 },
    ],
    tutorial: [
      { at: '#grid', say: 'Среди одинаковых плиток спряталась одна другая. Найди её и нажми!', wait: 'good', hint: 'Не она — присмотрись к символам' },
      { at: '#grid', say: 'Поле обновилось. Ещё разок — найди отличие!', wait: 'good', hint: 'Мимо! Сравни соседние плитки' },
      { say: 'Отлично! Поле будет расти, а отличия — тоньше: иногда другим будет оттенок. 60 секунд, ошибка отнимает 3.' },
    ],
    start(stage, ctx) {
      const { U } = ctx;
      let score = 0, wrong = 0, oddIndex = -1;

      const hud = ctx.hud({
        time: { icon: 'clock', label: 'Время', value: '60' },
        score: { icon: 'eye', label: 'Найдено', value: '0' },
      });

      stage.innerHTML = `
        <div class="odd">
          <div class="pill" id="msg">Найди лишнюю плитку</div>
          <div class="odd-grid" id="grid"></div>
        </div>`;
      const elGrid = stage.querySelector('#grid');
      const elMsg = stage.querySelector('#msg');

      function next() {
        const n = Math.min(8, 3 + Math.floor(score / 3));
        const total = n * n;
        oddIndex = U.rand(0, total - 1);
        elGrid.style.setProperty('--n', n);
        const mode = score < 2 ? 'char' : Math.random() < 0.5 ? 'char' : 'shade';
        let html = '';
        if (mode === 'char') {
          let [a, b] = U.pick(PAIRS);
          if (Math.random() < 0.5) [a, b] = [b, a];
          const hue = U.rand(250, 325);
          for (let i = 0; i < total; i++) {
            html += `<button type="button" class="odd-cell char" data-i="${i}" style="--h:${hue}">${i === oddIndex ? b : a}</button>`;
          }
          elMsg.textContent = 'Найди другой символ';
        } else {
          const hue = U.pick([U.rand(250, 330), U.rand(215, 250), U.rand(300, 340)]);
          const sat = U.rand(60, 85);
          const light = U.rand(42, 58);
          const delta = Math.max(4, 20 - score * 0.8) * (Math.random() < 0.5 ? 1 : -1);
          for (let i = 0; i < total; i++) {
            const l = i === oddIndex ? light + delta : light;
            html += `<button type="button" class="odd-cell shade" data-i="${i}" style="background:hsl(${hue} ${sat}% ${l}%)" aria-label="плитка"></button>`;
          }
          elMsg.textContent = 'Найди другой оттенок';
        }
        elGrid.innerHTML = html;
        elGrid.style.fontSize = Math.max(14, 44 - n * 4) + 'px';
      }

      ctx.tap(elGrid, '.odd-cell', c => {
        if (Number(c.dataset.i) === oddIndex) {
          score++;
          hud.set('score', score);
          hud.flash('score', 'good');
          ctx.sfx.good();
          ctx.float('+1', 'good', c);
          next();
        } else {
          wrong++;
          timer.add(-3);
          hud.flash('time', 'bad');
          ctx.sfx.bad();
          ctx.float('−3 с', 'bad', c);
          ctx.shake(c);
        }
      });

      const timer = ctx.countdown(60, t => {
        hud.set('time', Math.ceil(t));
        hud.warn('time', t <= 10);
      }, () => ctx.finish(score, { summary: `Ошибок: ${wrong}` }));

      next();
    },
  });

  // ================= Стрелки =================
  // смотри только на среднюю стрелку — соседние сбивают
  const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 5l-7 7 7 7"/></svg>';
  const dirWord = d => (d === 'L' ? 'влево' : 'вправо');

  B.registerGame({
    id: 'flanker',
    title: 'Стрелки',
    category: 'attention',
    short: 'Куда смотрит средняя стрелка?',
    rules: [
      'В ряду несколько стрелок. Нажми ← или → — туда, куда смотрит СРЕДНЯЯ стрелка.',
      'Соседние стрелки часто смотрят в другую сторону и сбивают. Не поддавайся!',
      'На всё 45 секунд, ошибка отнимает 2 секунды. Дальше стрелок больше, и ряд прыгает по экрану. На клавиатуре — стрелки ← и →.',
    ],
    unit: B.units('ответ', 'ответа', 'ответов'),
    xp: s => 10 + s * 2,
    dailyGoal: { value: 25, text: 'дай 25 верных ответов' },
    achievements: [
      { id: 'flanker40', icon: 'compass', title: 'Не сбить с толку', desc: 'Дай 40 верных ответов в «Стрелках»', when: b => b >= 40 },
    ],
    tutorial: [
      { at: '#row', say: 'Смотри только на среднюю стрелку — она отмечена точкой. Остальные пытаются сбить.' },
      { at: '#lr', say: s => `Средняя стрелка смотрит ${dirWord((s.querySelector('#row') || {}).dataset.dir)}. Нажми эту кнопку.`, wait: 'good', hint: 'Это направление соседних стрелок. Смотри на среднюю!' },
      { say: 'Готово! 45 секунд, ошибка отнимает 2 секунды. На клавиатуре работают стрелки ← и →.' },
    ],
    start(stage, ctx) {
      const { U } = ctx;
      let score = 0, wrong = 0, dir = 'L', locked = false;

      const hud = ctx.hud({
        time: { icon: 'clock', label: 'Время', value: '45' },
        score: { icon: 'check', label: 'Верно', value: '0' },
      });

      stage.innerHTML = `
        <div class="flanker">
          <div class="fl-field"><div class="fl-row" id="row"></div></div>
          <div class="fl-btns" id="lr">
            <button type="button" class="fl-btn ripple" data-d="L" aria-label="Влево">${ARROW}</button>
            <button type="button" class="fl-btn ripple" data-d="R" aria-label="Вправо"><span class="flip">${ARROW}</span></button>
          </div>
        </div>`;
      const elRow = stage.querySelector('#row');
      const elBtns = stage.querySelector('#lr');

      function next() {
        const n = score < 15 ? 5 : 7;
        dir = Math.random() < 0.5 ? 'L' : 'R';
        // соседи: чаще против (сложно), иногда так же, в начале — иногда нейтральные чёрточки
        const r = Math.random();
        const side = score < 6 && r < 0.2 ? 'N' : r < 0.62 ? (dir === 'L' ? 'R' : 'L') : dir;
        const mid = Math.floor(n / 2);
        elRow.className = 'fl-row' + (n === 7 ? ' n7' : '');
        elRow.dataset.dir = dir;
        elRow.innerHTML = Array.from({ length: n }, (_, i) => {
          const d = i === mid ? dir : side;
          if (d === 'N') return '<span class="fl-a n"><i></i></span>';
          return `<span class="fl-a ${d === 'R' ? 'r' : ''} ${i === mid ? 'mid' : ''}">${ARROW}</span>`;
        }).join('');
        // с 10 очков ряд прыгает по полю
        const jump = score >= 10 && !ctx.practice;
        const maxX = n === 5 ? 10 : 5;   // чтобы ряд не уходил за край поля (единицы — % ширины поля)
        elRow.style.translate = jump ? `${U.rand(-maxX, maxX)}cqw ${U.rand(-34, 34)}px` : '';
        elRow.classList.remove('pop'); void elRow.offsetWidth; elRow.classList.add('pop');
      }

      function answer(d, btn) {
        if (locked) return;
        if (d === dir) {
          score++;
          hud.set('score', score);
          hud.flash('score', 'good');
          ctx.sfx.good();
          next();
        } else {
          wrong++;
          timer.add(-2);
          hud.flash('time', 'bad');
          ctx.sfx.bad();
          ctx.float('−2 с', 'bad', btn);
          ctx.shake(elRow);
          locked = true;
          elBtns.classList.add('locked');
          ctx.setTimeout(() => { locked = false; elBtns.classList.remove('locked'); next(); }, 300);
        }
      }

      ctx.tap(elBtns, '.fl-btn', b => answer(b.dataset.d, b));
      ctx.onKey(e => {
        if (e.key === 'ArrowLeft') { e.preventDefault(); answer('L', elBtns.children[0]); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); answer('R', elBtns.children[1]); }
      });

      const timer = ctx.countdown(45, t => {
        hud.set('time', Math.ceil(t));
        hud.warn('time', t <= 10);
      }, () => ctx.finish(score, { summary: `Ошибок: ${wrong}` }));

      next();
    },
  });
})();
