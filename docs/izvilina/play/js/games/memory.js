/* Категория «Память»: Фотопамять, Кто пропал?, Маршрут, Пары */
(function () {
  'use strict';
  const B = window.Brain;

  // ================= Фотопамять =================
  B.registerGame({
    id: 'grid',
    title: 'Фотопамять',
    category: 'memory',
    short: 'Запомни, какие клетки вспыхнули',
    rules: [
      'На поле на мгновение загорятся несколько клеток — запомни их.',
      'Когда они погаснут, нажми на все загоревшиеся клетки в любом порядке.',
      'С каждым уровнем клеток больше, а поле растёт. Ошибка стоит одной жизни — их 3.',
    ],
    unit: B.units('уровень', 'уровня', 'уровней'),
    xp: s => 10 + s * 8,
    dailyGoal: { value: 6, text: 'пройди 6 уровней' },
    achievements: [
      { id: 'grid9', icon: 'camera', title: 'Фотографическая память', desc: 'Пройди 9 уровней в «Фотопамяти»', when: b => b >= 9 },
      { id: 'grid13', icon: 'layers', title: 'Жёсткий диск', desc: 'Пройди 13 уровней в «Фотопамяти»', when: b => b >= 13 },
    ],
    tutorial: [
      { at: '#grid', say: 'Смотри: сейчас несколько клеток вспыхнут. Запомни, где они.', until: s => (s.querySelector('#msg') || {}).textContent === 'Повтори!' },
      { at: '#grid', say: 'Клетки погасли. Нажми на все, что горели, — в любом порядке.', wait: 'good', hint: 'Мимо! Клетки покажут ещё раз — смотри внимательно' },
      { say: 'Отлично! С каждым уровнем клеток больше, а поле растёт. Ошибиться можно 3 раза.' },
    ],
    start(stage, ctx) {
      const { U } = ctx;
      let level = 1, lives = 3, passed = 0, phase = 'wait', targets = new Set(), found = new Set();

      const hud = ctx.hud({
        level: { icon: 'layers', label: 'Уровень', value: '1' },
        lives: { label: 'Жизни', value: U.hearts(3, 3) },
      });

      stage.innerHTML = `
        <div class="mem">
          <div class="pill" id="msg">Приготовься…</div>
          <div class="mem-grid" id="grid"></div>
          <div class="muted small" id="left"></div>
        </div>`;
      const elGrid = stage.querySelector('#grid');
      const elMsg = stage.querySelector('#msg');
      const elLeft = stage.querySelector('#left');

      const sizeFor = l => (l <= 2 ? 3 : l <= 5 ? 4 : l <= 9 ? 5 : 6);

      function round() {
        const n = sizeFor(level);
        const count = Math.min(level + 2, n * n - 3);
        elGrid.style.setProperty('--n', n);
        elGrid.innerHTML = Array.from({ length: n * n }, (_, i) => `<button class="cell" data-i="${i}"></button>`).join('');
        targets = new Set(U.shuffle([...Array(n * n).keys()]).slice(0, count));
        found = new Set();
        phase = 'show';
        elMsg.textContent = `Запомни ${count} ${U.plural(count, 'клетку', 'клетки', 'клеток')}`;
        elMsg.className = 'pill';
        elLeft.textContent = '';
        const cells = elGrid.querySelectorAll('.cell');
        ctx.setTimeout(() => {
          targets.forEach(i => cells[i].classList.add('lit'));
          ctx.sfx.tick();
        }, 450);
        ctx.setTimeout(() => {
          targets.forEach(i => cells[i].classList.remove('lit'));
          phase = 'input';
          elMsg.textContent = 'Повтори!';
          elLeft.textContent = `Осталось найти: ${count}`;
        }, 450 + 800 + count * 160);
      }

      elGrid.addEventListener('click', e => {
        const c = e.target.closest('.cell');
        if (!c || phase !== 'input') return;
        const i = Number(c.dataset.i);
        if (found.has(i)) return;
        if (targets.has(i)) {
          found.add(i);
          c.classList.add('hit');
          ctx.sfx.tick();
          elLeft.textContent = `Осталось найти: ${targets.size - found.size}`;
          if (found.size === targets.size) {
            phase = 'done';
            passed = level;
            level++;
            ctx.sfx.good();
            elMsg.textContent = U.pick(['Отлично!', 'Точно!', 'Супер!', 'Великолепно!']);
            elMsg.className = 'pill good';
            ctx.float('+1 уровень', 'good', elGrid);
            hud.set('level', level);
            hud.flash('level', 'good');
            ctx.setTimeout(round, 900);
          }
        } else {
          phase = 'done';
          c.classList.add('miss');
          ctx.shake(c);
          ctx.sfx.bad();
          lives--;
          hud.set('lives', U.hearts(lives, 3));
          hud.flash('lives', 'bad');
          const cells = elGrid.querySelectorAll('.cell');
          targets.forEach(t => { if (!found.has(t)) cells[t].classList.add('reveal'); });
          if (lives <= 0) {
            elMsg.textContent = 'Жизни закончились';
            elMsg.className = 'pill bad';
            ctx.setTimeout(() => ctx.finish(passed, {
              summary: passed ? `Самое большое поле: ${sizeFor(passed)}×${sizeFor(passed)}, клеток на уровне: ${Math.min(passed + 2, sizeFor(passed) ** 2 - 3)}` : 'Попробуй ещё раз — память отлично тренируется!',
            }), 1400);
          } else {
            elMsg.textContent = 'Мимо! Попробуй этот уровень ещё раз';
            elMsg.className = 'pill bad';
            ctx.setTimeout(round, 1500);
          }
        }
      });

      round();
    },
  });

  // ================= Кто пропал? =================
  // фигуры задаются ключом «форма:цвет»
  function makeSet(U, count) {
    const kinds = U.shuffle(B.shapeKinds);
    const res = [];
    for (let i = 0; i < count; i++) {
      let key;
      do { key = kinds[i % kinds.length] + ':' + U.rand(0, B.shapeColors - 1); } while (res.includes(key));
      res.push(key);
    }
    return res;
  }
  function makeDecoys(U, set, missing, n) {
    const kind = missing.split(':')[0];
    const out = [];
    // одна-две ловушки той же формы, но другого цвета
    U.shuffle([...Array(B.shapeColors).keys()]).forEach(ci => {
      const k = kind + ':' + ci;
      if (out.length < 2 && !set.includes(k) && Math.random() < 0.7) out.push(k);
    });
    while (out.length < n) {
      const k = U.pick(B.shapeKinds) + ':' + U.rand(0, B.shapeColors - 1);
      if (!set.includes(k) && !out.includes(k)) out.push(k);
    }
    return out;
  }

  B.registerGame({
    id: 'missing',
    title: 'Кто пропал?',
    category: 'memory',
    short: 'Запомни фигуры и найди исчезнувшую',
    rules: [
      'На экране появятся цветные фигуры — запомни их все. Цвет тоже важен!',
      'Потом они перемешаются, а одна исчезнет. Найди её среди вариантов внизу.',
      'Каждые 2 верных ответа фигур становится больше. Ошибок можно сделать 3.',
    ],
    unit: B.units('раунд', 'раунда', 'раундов'),
    xp: s => 10 + s * 6,
    dailyGoal: { value: 7, text: 'пройди 7 раундов' },
    achievements: [
      { id: 'missing12', icon: 'eye', title: 'Ничего не упустит', desc: 'Пройди 12 раундов в «Кто пропал?»', when: b => b >= 12 },
    ],
    tutorial: [
      { at: '#board', say: 'Запомни все фигуры — и форму, и цвет.', until: s => (s.querySelector('#msg') || {}).textContent === 'Кого не стало?' },
      { at: '#opts', say: 'Одна фигура исчезла. Найди её среди вариантов.', wait: 'good', hint: 'Не она — правильная подсвечена. Смотри следующий раунд' },
      { say: 'Так держать! Каждые 2 верных ответа фигур становится больше. Ошибиться можно 3 раза.' },
    ],
    start(stage, ctx) {
      const { U } = ctx;
      let score = 0, lives = 3, count = 4, set = [], missing = null, phase = 'wait';

      const hud = ctx.hud({
        score: { icon: 'flag', label: 'Раунд', value: '1' },
        items: { icon: 'grid', label: 'Фигур', value: '4' },
        lives: { label: 'Жизни', value: U.hearts(3, 3) },
      });

      stage.innerHTML = `
        <div class="missing">
          <div class="pill" id="msg"></div>
          <div class="timebar"><i id="bar"></i></div>
          <div class="ms-board" id="board"></div>
          <div class="ms-question" id="q"></div>
          <div class="ms-options" id="opts"></div>
        </div>`;
      const elMsg = stage.querySelector('#msg');
      const elBar = stage.querySelector('#bar');
      const elBoard = stage.querySelector('#board');
      const elQ = stage.querySelector('#q');
      const elOpts = stage.querySelector('#opts');

      function tiles(items) {
        return items.map((x, i) => `<div class="ms-tile" style="--i:${i}">${B.shape(x)}</div>`).join('');
      }

      function round() {
        set = makeSet(U, count);
        missing = U.pick(set);
        phase = 'show';
        const showMs = 1800 + count * 450;
        elMsg.textContent = 'Запомни все фигуры';
        elMsg.className = 'pill';
        elBoard.innerHTML = tiles(set);
        elBoard.classList.remove('hidden');
        elQ.textContent = '';
        elOpts.innerHTML = '';
        ctx.bar(elBar, showMs);

        ctx.setTimeout(() => {
          elBoard.classList.add('hidden');
          elMsg.textContent = 'Перемешиваю…';
        }, showMs);
        ctx.setTimeout(() => {
          const rest = U.shuffle(set.filter(x => x !== missing));
          elBoard.innerHTML = tiles(rest);
          elBoard.classList.remove('hidden');
          elMsg.textContent = 'Кого не стало?';
          elQ.textContent = 'Выбери пропавшую фигуру';
          const decoys = makeDecoys(U, set, missing, 5);
          elOpts.innerHTML = U.shuffle([missing, ...decoys]).map(x => `<button type="button" class="ms-opt ripple" data-v="${x}">${B.shape(x)}</button>`).join('');
          phase = 'answer';
        }, showMs + 550);
      }

      elOpts.addEventListener('click', e => {
        const b = e.target.closest('.ms-opt');
        if (!b || phase !== 'answer') return;
        phase = 'done';
        const ok = b.dataset.v === missing;
        elOpts.querySelectorAll('.ms-opt').forEach(o => {
          if (o.dataset.v === missing) o.classList.add('right');
          else if (o === b) o.classList.add('wrong');
          else o.classList.add('dim');
        });
        if (ok) {
          score++;
          ctx.sfx.good();
          ctx.float('+1', 'good', b);
          elMsg.textContent = U.pick(['Верно!', 'Точно!', 'Отличная память!']);
          elMsg.className = 'pill good';
          if (score % 2 === 0 && count < 12) count++;
          hud.set('score', score + 1);
          hud.set('items', count);
          ctx.setTimeout(round, 1000);
        } else {
          lives--;
          ctx.sfx.bad();
          ctx.shake(b);
          hud.set('lives', U.hearts(lives, 3));
          hud.flash('lives', 'bad');
          elMsg.textContent = 'Пропала подсвеченная фигура';
          elMsg.className = 'pill bad';
          if (lives <= 0) {
            ctx.setTimeout(() => ctx.finish(score, { summary: `Максимум фигур за раз: ${count}` }), 1500);
          } else {
            ctx.setTimeout(round, 1700);
          }
        }
      });

      round();
    },
  });

  // ================= Маршрут =================
  // случайный путь соседними клетками (в том числе по диагонали), без повторов
  function walk(U, n, len) {
    for (let attempt = 0; attempt < 200; attempt++) {
      const path = [U.rand(0, n * n - 1)];
      while (path.length < len) {
        const cur = path[path.length - 1], r = Math.floor(cur / n), c = cur % n;
        const nb = [];
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          const rr = r + dr, cc = c + dc;
          if (rr >= 0 && rr < n && cc >= 0 && cc < n && !path.includes(rr * n + cc)) nb.push(rr * n + cc);
        }
        if (!nb.length) break;
        path.push(U.pick(nb));
      }
      if (path.length === len) return path;
    }
    return U.shuffle([...Array(n * n).keys()]).slice(0, len);
  }
  const PIXEL_SVG = '<svg viewBox="-12 -12 24 24" aria-hidden="true"><rect x="-9" y="-9" width="18" height="18" rx="4.5" fill="#f0abfc"/><circle cx="-3" cy="-1" r="1.8" fill="#1c1236"/><circle cx="3.5" cy="-1" r="1.8" fill="#1c1236"/></svg>';

  B.registerGame({
    id: 'route',
    title: 'Маршрут',
    category: 'memory',
    short: 'Повтори путь Пикселя по клеткам',
    rules: [
      'Пиксель пробежит по клеткам поля. Следи за ним и запоминай порядок.',
      'Потом нажми те же клетки в том же порядке.',
      'С каждым уровнем маршрут длиннее, а Пиксель быстрее. Ошибиться можно 3 раза.',
    ],
    unit: B.units('уровень', 'уровня', 'уровней'),
    xp: s => 10 + s * 8,
    dailyGoal: { value: 5, text: 'пройди 5 уровней' },
    achievements: [
      { id: 'route8', icon: 'shuffle', title: 'Штурман', desc: 'Пройди 8 уровней в «Маршруте»', when: b => b >= 8 },
    ],
    tutorial: [
      { at: '#grid', say: 'Следи за Пикселем — он пробежит по клеткам. Запоминай порядок!', until: s => (s.querySelector('#msg') || {}).textContent === 'Повтори маршрут' },
      { at: '#grid', say: 'Теперь нажми клетки в том же порядке — с первой до последней.', wait: 'good', hint: 'Не та клетка — Пиксель покажет путь ещё раз' },
      { say: 'Отлично! С каждым уровнем путь длиннее. Ошибиться можно 3 раза.' },
    ],
    start(stage, ctx) {
      const { U } = ctx;
      let level = 1, lives = 3, passed = 0, path = [], pos = 0, phase = 'wait';

      const hud = ctx.hud({
        level: { icon: 'flag', label: 'Уровень', value: '1' },
        lives: { label: 'Жизни', value: U.hearts(3, 3) },
      });

      stage.innerHTML = `
        <div class="route">
          <div class="pill" id="msg">Приготовься…</div>
          <div class="route-grid" id="grid"></div>
          <div class="muted small" id="left"></div>
        </div>`;
      const elGrid = stage.querySelector('#grid');
      const elMsg = stage.querySelector('#msg');
      const elLeft = stage.querySelector('#left');
      const sizeFor = l => (l <= 3 ? 4 : l <= 7 ? 5 : 6);

      function round() {
        const n = sizeFor(level);
        const len = Math.min(level + 2, 12);
        elGrid.style.setProperty('--n', n);
        elGrid.innerHTML = Array.from({ length: n * n }, (_, i) => `<button type="button" class="rcell" data-i="${i}" aria-label="клетка ${i + 1}"></button>`).join('') +
          `<div class="route-px" id="px">${PIXEL_SVG}</div>`;
        path = walk(U, n, len);
        pos = 0;
        phase = 'show';
        elMsg.textContent = 'Следи за Пикселем';
        elMsg.className = 'pill';
        elLeft.textContent = `Шагов в маршруте: ${len}`;
        const px = elGrid.querySelector('#px');
        const cells = elGrid.querySelectorAll('.rcell');
        const hop = Math.max(380, 680 - level * 30);
        const moveTo = i => {
          const c = cells[i];
          const s = c.offsetWidth * 0.62;
          px.style.width = px.style.height = s + 'px';
          px.style.transform = `translate(${c.offsetLeft + (c.offsetWidth - s) / 2}px, ${c.offsetTop + (c.offsetHeight - s) / 2}px)`;
        };
        px.style.transition = 'none';
        moveTo(path[0]);
        void px.offsetWidth;
        px.style.transition = '';
        px.classList.add('on');
        path.forEach((ci, k) => ctx.setTimeout(() => {
          moveTo(ci);
          cells[ci].classList.add('trail');
          ctx.sfx.tick();
          ctx.setTimeout(() => cells[ci].classList.remove('trail'), hop * 0.85);
        }, 500 + k * hop));
        ctx.setTimeout(() => {
          px.classList.remove('on');
          phase = 'input';
          elMsg.textContent = 'Повтори маршрут';
          elLeft.textContent = `Осталось шагов: ${len}`;
        }, 500 + len * hop + 200);
      }

      elGrid.addEventListener('click', e => {
        const c = e.target.closest('.rcell');
        if (!c || phase !== 'input' || c.classList.contains('hit')) return;
        const i = Number(c.dataset.i);
        if (i === path[pos]) {
          pos++;
          c.classList.add('hit');
          c.textContent = pos;
          ctx.sfx.tick();
          elLeft.textContent = `Осталось шагов: ${path.length - pos}`;
          if (pos === path.length) {
            phase = 'done';
            passed = level;
            level++;
            ctx.sfx.good();
            ctx.float('+1 уровень', 'good', elGrid);
            elMsg.textContent = U.pick(['Точно по маршруту!', 'Отличная память!', 'Ни шагу мимо!']);
            elMsg.className = 'pill good';
            hud.set('level', level);
            hud.flash('level', 'good');
            ctx.setTimeout(round, 950);
          }
        } else {
          phase = 'done';
          c.classList.add('miss');
          ctx.shake(c);
          ctx.sfx.bad();
          lives--;
          hud.set('lives', U.hearts(lives, 3));
          hud.flash('lives', 'bad');
          const cells = elGrid.querySelectorAll('.rcell');
          path.forEach((ci, k) => { if (k >= pos) { cells[ci].classList.add('reveal'); cells[ci].textContent = k + 1; } });
          if (lives <= 0) {
            elMsg.textContent = 'Жизни закончились';
            elMsg.className = 'pill bad';
            ctx.setTimeout(() => ctx.finish(passed, {
              summary: passed ? `Самый длинный маршрут: ${Math.min(passed + 2, 12)} шагов` : 'Маршрут — штука хитрая. Попробуй ещё!',
            }), 1700);
          } else {
            elMsg.textContent = 'Не туда! Вот правильный путь';
            elMsg.className = 'pill bad';
            ctx.setTimeout(round, 1900);
          }
        }
      });

      round();
    },
  });

  // ================= Пары =================
  const PAIRS = 8;
  B.registerGame({
    id: 'pairs',
    title: 'Пары',
    category: 'memory',
    short: 'Запомни карточки и найди все пары',
    better: 'lower',
    rules: [
      'Сначала все карточки открыты на пару секунд — запомни, где какие фигуры.',
      'Потом они перевернутся. Открывай по две: одинаковые фигуры остаются открытыми.',
      'Найди все 8 пар. Чем меньше ходов, тем лучше: идеальный результат — 8.',
    ],
    unit: B.units('ход', 'хода', 'ходов'),
    xp: s => Math.max(15, 100 - (s - PAIRS) * 6),
    dailyGoal: { value: 14, text: 'найди все пары за 14 ходов' },
    achievements: [
      { id: 'pairs10', icon: 'crown', title: 'Цепкий взгляд', desc: 'Найди все пары в «Парах» за 10 ходов', when: b => b <= 10 },
    ],
    tutorial: [
      { at: '#board', say: 'Запомни, где какие фигуры, — скоро карточки перевернутся!', until: s => s.querySelector('#board').classList.contains('hidden-faces') },
      { at: '#board', say: 'Открой две карточки с одинаковыми фигурами.', wait: 'good', hint: 'Не пара — карточки закроются. Вспоминай, где что было!' },
      { say: 'Есть пара! Найди все — чем меньше ходов, тем лучше.' },
    ],
    start(stage, ctx) {
      const { U } = ctx;
      let moves = 0, found = 0, first = null, phase = 'wait', lock = false;

      const hud = ctx.hud({
        moves: { icon: 'refresh', label: 'Ходы', value: '0' },
        pairs: { icon: 'layers', label: 'Пары', value: `0/${PAIRS}` },
      });

      const kinds = U.shuffle(B.shapeKinds.slice()).slice(0, PAIRS).map((k, i) => `${k}:${i % B.shapeColors}`);
      const deck = U.shuffle(kinds.concat(kinds));

      stage.innerHTML = `
        <div class="pairs">
          <div class="pill" id="msg">Запомни фигуры</div>
          <div class="pairs-board" id="board">
            ${deck.map((key, i) => `<button type="button" class="pcard open" data-i="${i}" data-k="${key}" aria-label="Карточка ${i + 1}">
              <span class="pc-in"><span class="pc-face pc-back">${B.glyph('pairs')}</span><span class="pc-face pc-front">${B.shape(key)}</span></span></button>`).join('')}
          </div>
          <div class="bar pairs-bar"><i id="peek"></i></div>
        </div>`;
      const elBoard = stage.querySelector('#board');
      const elMsg = stage.querySelector('#msg');
      const cards = [...elBoard.querySelectorAll('.pcard')];

      // показываем всё на 2,5 секунды (в обучении — подольше)
      const peek = ctx.practice ? 4000 : 2500;
      const peekBar = stage.querySelector('#peek');
      peekBar.style.width = '100%';
      peekBar.style.transition = `width ${peek}ms linear`;
      ctx.setTimeout(() => { peekBar.style.width = '0%'; }, 30);
      ctx.setTimeout(() => {
        cards.forEach(c => c.classList.remove('open'));
        elBoard.classList.add('hidden-faces');
        stage.querySelector('.pairs-bar').classList.add('gone');
        elMsg.textContent = 'Найди пары';
        phase = 'play';
      }, peek);

      function flip(c) {
        if (phase !== 'play' || lock || c.classList.contains('open') || c.classList.contains('done')) return;
        c.classList.add('open');
        ctx.sfx.click();
        if (!first) { first = c; return; }
        moves++;
        hud.set('moves', moves);
        const a = first;
        first = null;
        if (a.dataset.k === c.dataset.k) {
          found++;
          a.classList.add('done'); c.classList.add('done');
          hud.set('pairs', `${found}/${PAIRS}`);
          hud.flash('pairs', 'good');
          ctx.sfx.good();
          ctx.float('Пара!', 'good', c);
          if (found === PAIRS) {
            phase = 'done';
            elMsg.textContent = moves <= PAIRS + 2 ? 'Феноменальная память!' : 'Все пары найдены!';
            elMsg.className = 'pill good';
            ctx.setTimeout(() => ctx.finish(moves, {
              summary: moves === PAIRS ? 'Ни одного лишнего хода — идеально!' : `Лишних ходов: ${moves - PAIRS}`,
            }), 1100);
          }
        } else {
          lock = true;
          ctx.sfx.bad();
          a.classList.add('miss'); c.classList.add('miss');
          ctx.setTimeout(() => {
            a.classList.remove('open', 'miss'); c.classList.remove('open', 'miss');
            lock = false;
          }, 800);
        }
      }

      ctx.tap(elBoard, '.pcard', flip);
    },
  });
})();
