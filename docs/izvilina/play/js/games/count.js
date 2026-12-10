/* Категория «Счёт»: Быстрый счёт, Собери число, Что больше?, Цепочка */
(function () {
  'use strict';
  const B = window.Brain;

  // ================= Быстрый счёт =================
  B.registerGame({
    id: 'math',
    title: 'Быстрый счёт',
    category: 'count',
    short: 'Решай примеры, пока тикают секунды',
    rules: [
      'За 60 секунд реши как можно больше примеров.',
      'Вводи ответ с клавиатуры или кнопками — верный ответ засчитается сам, Enter не нужен.',
      'Ошибка отнимает 3 секунды. Каждые 5 верных ответов примеры становятся сложнее.',
    ],
    unit: B.units('пример', 'примера', 'примеров'),
    xp: s => 10 + s * 3,
    dailyGoal: { value: 15, text: 'реши 15 примеров' },
    achievements: [
      { id: 'math25', icon: 'bolt', title: 'Живой калькулятор', desc: 'Реши 25 примеров в «Быстром счёте»', when: b => b >= 25 },
      { id: 'math35', icon: 'rocket', title: 'Сверхскорость', desc: 'Реши 35 примеров в «Быстром счёте»', when: b => b >= 35 },
    ],
    tutorial: [
      { at: '#task', say: 'Это пример. Посчитай его в уме — время пока стоит.' },
      { at: '#pad', say: 'Набери ответ кнопками. Он засчитается сам, Enter не нужен. С клавиатуры тоже можно.', wait: 'good', hint: 'Не то число. Попробуй ещё раз!' },
      { say: 'Точно! В игре 60 секунд, ошибка отнимает 3. Каждые 5 верных ответов примеры становятся сложнее.' },
    ],
    start(stage, ctx) {
      const { U } = ctx;
      let score = 0, wrong = 0, combo = 0, bestCombo = 0, input = '', task = null, locked = false;

      const hud = ctx.hud({
        time: { icon: 'clock', label: 'Время', value: '60' },
        score: { icon: 'check', label: 'Верно', value: '0' },
        combo: { icon: 'flame', label: 'Серия', value: '0' },
      });

      stage.innerHTML = `
        <div class="math">
          <div class="pill" id="lvl">Уровень 1</div>
          <div class="math-task" id="task"></div>
          <div class="math-input" id="inp"><span class="caret"></span></div>
          <div class="numpad" id="pad">
            ${[7, 8, 9, 4, 5, 6, 1, 2, 3].map(n => `<button type="button" class="ripple" data-k="${n}">${n}</button>`).join('')}
            <button type="button" data-k="C" class="alt ripple" aria-label="Очистить">C</button><button type="button" class="ripple" data-k="0">0</button><button type="button" data-k="B" class="alt ripple" aria-label="Стереть">${ctx.icon('backspace')}</button>
          </div>
        </div>`;
      const elTask = stage.querySelector('#task');
      const elInp = stage.querySelector('#inp');
      const elLvl = stage.querySelector('#lvl');

      const level = () => Math.floor(score / 5) + 1;

      function gen() {
        const L = level();
        const m = Math.min(L, 7);
        const ops = L === 1 ? ['+', '−'] : L === 2 ? ['+', '−', '×'] : ['+', '−', '×', '÷'];
        let text, ans;
        if (L >= 4 && Math.random() < 0.3) {
          // три числа
          const a = U.rand(10, 20 + m * 6), b = U.rand(5, 15 + m * 4);
          const c = U.rand(2, a + b - 1);
          text = `${a} + ${b} − ${c}`;
          ans = a + b - c;
        } else {
          const op = U.pick(ops);
          if (op === '+') {
            const a = U.rand(2, 8 + m * 9), b = U.rand(2, 8 + m * 9);
            text = `${a} + ${b}`; ans = a + b;
          } else if (op === '−') {
            const a = U.rand(6, 12 + m * 11), b = U.rand(1, a - 1);
            text = `${a} − ${b}`; ans = a - b;
          } else if (op === '×') {
            const a = U.rand(2, 5 + m), b = U.rand(2, 9 + Math.max(0, m - 3));
            text = `${a} × ${b}`; ans = a * b;
          } else {
            const b = U.rand(2, 5 + m), q = U.rand(2, 8 + m);
            text = `${b * q} ÷ ${b}`; ans = q;
          }
        }
        if (task && task.text === text) return gen();
        return { text, ans: String(ans) };
      }

      function next() {
        task = gen();
        input = '';
        elTask.textContent = task.text + ' = ?';
        elTask.classList.remove('pop');
        void elTask.offsetWidth;
        elTask.classList.add('pop');
        renderInput();
      }

      function renderInput(kind) {
        elInp.className = 'math-input' + (kind ? ' ' + kind : '');
        elInp.innerHTML = input ? U.esc(input) : '<span class="caret"></span>';
      }

      function press(k) {
        if (locked) return;
        if (k === 'C') input = '';
        else if (k === 'B') input = input.slice(0, -1);
        else if (input.length < 6) input += k;
        renderInput();
        check();
      }

      function check() {
        if (!input) return;
        if (input === task.ans) {
          score++; combo++; bestCombo = Math.max(bestCombo, combo);
          hud.set('score', score); hud.set('combo', combo); hud.flash('score', 'good');
          ctx.sfx.good();
          ctx.float('+1', 'good', elTask);
          renderInput('good');
          const prevL = level() - (score % 5 === 0 ? 1 : 0);
          locked = true;
          ctx.setTimeout(() => {
            locked = false;
            if (level() !== prevL) {
              elLvl.textContent = 'Уровень ' + level();
              elLvl.classList.add('up');
              ctx.setTimeout(() => elLvl.classList.remove('up'), 700);
            }
            next();
          }, 160);
        } else if (input.length >= task.ans.length) {
          wrong++; combo = 0;
          hud.set('combo', 0); hud.flash('time', 'bad');
          timer.add(-3);
          ctx.sfx.bad();
          ctx.float('−3 с', 'bad', elInp);
          renderInput('bad');
          ctx.shake(elInp);
          locked = true;
          ctx.setTimeout(() => { locked = false; input = ''; renderInput(); }, 350);
        }
      }

      ctx.tap(stage.querySelector('#pad'), 'button', b => press(b.dataset.k));
      ctx.onKey(e => {
        if (/^[0-9]$/.test(e.key)) { press(e.key); e.preventDefault(); }
        else if (e.key === 'Backspace') { press('B'); e.preventDefault(); }
        else if (e.key === 'Delete' || e.key === 'c' || e.key === 'с') press('C');
      });

      const timer = ctx.countdown(60, t => {
        hud.set('time', Math.ceil(t));
        hud.warn('time', t <= 10);
      }, () => ctx.finish(score, {
        summary: `Ошибок: ${wrong} · лучшая серия: ${bestCombo} · дошёл(а) до уровня ${level()}`,
      }));

      next();
    },
  });

  // ================= Собери число =================
  B.registerGame({
    id: 'target',
    title: 'Собери число',
    category: 'count',
    short: 'Комбинируй числа, чтобы получить цель',
    rules: [
      'Получи число-цель из данных чисел с помощью + − × ÷. Использовать все числа не обязательно.',
      'Нажми число, затем действие, затем второе число — они превратятся в результат.',
      'Делить можно только нацело, отрицательных чисел не бывает. «Отменить» возвращает шаг назад.',
      'У тебя 2 минуты. Пропуск задачи стоит 10 секунд, зато покажет решение.',
    ],
    unit: B.units('число', 'числа', 'чисел'),
    xp: s => 10 + s * 10,
    dailyGoal: { value: 5, text: 'собери 5 чисел' },
    achievements: [
      { id: 'target10', icon: 'sparkles', title: 'Числовой маг', desc: 'Собери 10 чисел в «Собери число»', when: b => b >= 10 },
    ],
    tutorial: [
      { at: '#goal', say: 'Это цель — число, которое нужно собрать из чисел ниже.' },
      { at: '#tplay', say: 'Нажми число, потом действие, потом второе число — они сольются в результат. Собери цель любым способом.', wait: 'good' },
      { at: '.target-ctrl', say: 'Неудачный шаг — жми «Отменить». А «Пропустить» покажет решение, но заберёт 10 секунд.' },
      { say: 'Вот и всё! На игру 2 минуты — собери как можно больше чисел.' },
    ],
    start(stage, ctx) {
      const { U } = ctx;
      let score = 0, skips = 0, puzzle = null, nums = [], history = [], sel = null, op = null, busy = false, uid = 0;

      const hud = ctx.hud({
        time: { icon: 'clock', label: 'Время', value: '120' },
        score: { icon: 'target', label: 'Собрано', value: '0' },
      });

      stage.innerHTML = `
        <div class="target">
          <div class="target-goal" id="goal"></div>
          <div id="tplay">
          <div class="target-nums" id="nums"></div>
          <div class="target-ops" id="ops">
            ${['+', '−', '×', '÷'].map(o => `<button data-op="${o}">${o}</button>`).join('')}
          </div>
          </div>
          <div class="hint" id="hint">Выбери число, затем действие и второе число</div>
          <div class="target-ctrl">
            <button type="button" class="btn small soft" data-act="undo">${ctx.icon('undo')}Отменить</button>
            <button type="button" class="btn small soft" data-act="reset">${ctx.icon('refresh')}Заново</button>
            <button type="button" class="btn small ghost" data-act="skip">${ctx.icon('skip')}Пропустить −10 с</button>
          </div>
        </div>`;
      const elGoal = stage.querySelector('#goal');
      const elNums = stage.querySelector('#nums');
      const elOps = stage.querySelector('#ops');
      const elHint = stage.querySelector('#hint');

      function hint(text, kind) {
        elHint.className = 'hint' + (kind ? ' ' + kind : '');
        elHint.innerHTML = text;
      }

      function apply(a, b, o) {
        if (o === '+') return a + b;
        if (o === '−') return a - b >= 0 ? a - b : null;
        if (o === '×') return a * b;
        if (o === '÷') return b !== 0 && a % b === 0 ? a / b : null;
        return null;
      }

      function generate() {
        const lvl = Math.floor(score / 2);
        const count = lvl < 1 ? 3 : lvl < 3 ? 4 : 5;
        for (let attempt = 0; attempt < 300; attempt++) {
          const base = Array.from({ length: count }, () => U.rand(1, 10));
          if (count >= 4 && Math.random() < 0.5) base[0] = U.pick([12, 15, 20, 25]);
          const use = lvl < 1 ? U.rand(2, 3) : U.rand(3, count);
          let vals = U.shuffle(base).slice(0, use);
          const steps = [];
          while (vals.length > 1) {
            const i = U.rand(0, vals.length - 1);
            let j;
            do { j = U.rand(0, vals.length - 1); } while (j === i);
            const a = vals[i], b = vals[j];
            const opts = [['+', a + b]];
            if (a - b > 0) opts.push(['−', a - b]);
            if (a > 1 && b > 1 && a * b <= 180) opts.push(['×', a * b], ['×', a * b]);
            if (b > 1 && a % b === 0 && a / b > 1) opts.push(['÷', a / b]);
            const [o, r] = U.pick(opts);
            steps.push(`${a} ${o} ${b} = ${r}`);
            vals = vals.filter((_, k) => k !== i && k !== j);
            vals.push(r);
          }
          const target = vals[0];
          if (target < 10 || target > 150 || base.includes(target)) continue;
          return { base: U.shuffle(base), target, steps };
        }
        return { base: [3, 4, 6], target: 18, steps: ['3 × 6 = 18'] };
      }

      function newPuzzle() {
        puzzle = generate();
        nums = puzzle.base.map(v => ({ v, id: ++uid }));
        history = [];
        sel = null; op = null; busy = false;
        elGoal.innerHTML = `<span>Цель</span><b>${puzzle.target}</b>`;
        elGoal.classList.remove('pop'); void elGoal.offsetWidth; elGoal.classList.add('pop');
        hint('Выбери число, затем действие и второе число');
        render();
      }

      function render(freshId) {
        elNums.innerHTML = nums.map(n =>
          `<button class="num ${sel === n.id ? 'sel' : ''} ${freshId === n.id ? 'fresh' : ''} ${n.v === puzzle.target ? 'win' : ''}" data-id="${n.id}">${n.v}</button>`).join('');
        elOps.querySelectorAll('button').forEach(b => {
          b.classList.toggle('sel', b.dataset.op === op);
          b.disabled = sel === null;
        });
      }

      function clickNum(id) {
        if (busy) return;
        if (sel === null) { sel = id; ctx.sfx.click(); return render(); }
        if (op === null || sel === id) { sel = sel === id ? null : id; op = null; ctx.sfx.click(); return render(); }
        const a = nums.find(n => n.id === sel), b = nums.find(n => n.id === id);
        const r = apply(a.v, b.v, op);
        if (r === null) {
          ctx.sfx.bad();
          hint(op === '÷' ? `${a.v} не делится на ${b.v} нацело` : 'Результат не может быть отрицательным', 'bad');
          ctx.shake(elNums.querySelector(`[data-id="${id}"]`));
          return;
        }
        history.push(nums.map(n => ({ ...n })));
        const fresh = { v: r, id: ++uid };
        const idx = nums.findIndex(n => n.id === id);
        nums = nums.map((n, k) => (k === idx ? fresh : n)).filter(n => n.id !== sel);
        hint(`${a.v} ${op} ${b.v} = <b>${r}</b>`);
        sel = fresh.id; op = null;
        ctx.sfx.tick();
        render(fresh.id);
        if (r === puzzle.target) solved();
        else if (nums.length === 1) hint(`Получилось ${r}, а числа закончились — нажми «Отменить» или «Заново»`, 'bad');
      }

      function solved() {
        busy = true;
        score++;
        hud.set('score', score);
        hud.flash('score', 'good');
        ctx.sfx.good();
        ctx.float('+1', 'good', elGoal);
        hint(ctx.icon('check') + 'В точку!', 'good');
        ctx.setTimeout(newPuzzle, 800);
      }

      elNums.addEventListener('click', e => {
        const b = e.target.closest('.num');
        if (b) clickNum(Number(b.dataset.id));
      });
      elOps.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b || busy || sel === null) return;
        op = op === b.dataset.op ? null : b.dataset.op;
        ctx.sfx.click();
        render();
      });
      stage.querySelector('[data-act=undo]').onclick = () => {
        if (busy || !history.length) return;
        nums = history.pop();
        sel = null; op = null;
        hint('Шаг отменён');
        render();
      };
      stage.querySelector('[data-act=reset]').onclick = () => {
        if (busy || !history.length) return;
        nums = history[0];
        history = [];
        sel = null; op = null;
        hint('Начни сначала');
        render();
      };
      stage.querySelector('[data-act=skip]').onclick = () => {
        if (busy) return;
        busy = true;
        skips++;
        timer.add(-10);
        hud.flash('time', 'bad');
        ctx.sfx.bad();
        hint('Можно было так: ' + puzzle.steps.join(', '), 'info');
        ctx.setTimeout(newPuzzle, 2600);
      };
      ctx.onKey(e => {
        const map = { '+': '+', '-': '−', '*': '×', 'x': '×', '/': '÷' };
        if (map[e.key] && sel !== null && !busy) { op = map[e.key]; render(); }
        else if (e.key === 'Backspace' || (e.key === 'z' && !busy)) stage.querySelector('[data-act=undo]').click();
      });

      const timer = ctx.countdown(120, t => {
        hud.set('time', Math.ceil(t));
        hud.warn('time', t <= 15);
      }, () => ctx.finish(score, {
        summary: skips ? `Пропущено задач: ${skips}` : 'Ни одного пропуска — так держать!',
      }));

      newPuzzle();
    },
  });

  // ================= Что больше? =================
  B.registerGame({
    id: 'compare',
    title: 'Что больше?',
    category: 'count',
    short: 'Сравни два выражения быстрее, чем посчитаешь',
    rules: [
      'Слева и справа — два выражения. Нажми на то, значение которого больше.',
      'Если значения равны — жми «Поровну».',
      'На всё 45 секунд, ошибка отнимает 2 секунды. На клавиатуре: ← и → выбирают сторону, ↓ — «Поровну».',
    ],
    unit: B.units('ответ', 'ответа', 'ответов'),
    xp: s => 10 + s * 3,
    dailyGoal: { value: 15, text: 'дай 15 верных ответов' },
    achievements: [
      { id: 'compare30', icon: 'chart', title: 'Мгновенная оценка', desc: 'Дай 30 верных ответов в «Что больше?»', when: b => b >= 30 },
    ],
    tutorial: [
      { at: '#cmpRow', say: 'Слева и справа — выражения. Нажми на то, что больше. Можно прикинуть, не считая точно!', wait: 'good', hint: 'Не та сторона. Сравни ещё раз!' },
      { at: '[data-s="E"]', say: 'А если значения равны — жми «Поровну».' },
      { say: 'Отлично! 45 секунд, ошибка отнимает 2. Чем дальше — тем ближе числа друг к другу.' },
    ],
    start(stage, ctx) {
      const { U } = ctx;
      let score = 0, wrong = 0, cur = null, locked = false;

      const hud = ctx.hud({
        time: { icon: 'clock', label: 'Время', value: '45' },
        score: { icon: 'check', label: 'Верно', value: '0' },
      });

      stage.innerHTML = `
        <div class="cmp">
          <div class="pill" id="msg">Что больше?</div>
          <div class="cmp-row" id="cmpRow">
            <button type="button" class="cmp-card ripple" data-s="L"><span class="cmp-expr" id="L"></span><span class="cmp-val" id="Lv"></span></button>
            <button type="button" class="cmp-eq ripple" data-s="E"><b>=</b><span>Поровну</span></button>
            <button type="button" class="cmp-card ripple" data-s="R"><span class="cmp-expr" id="R"></span><span class="cmp-val" id="Rv"></span></button>
          </div>
          <div class="cmp-keys">← левое · ↓ поровну · правое →</div>
        </div>`;
      const row = stage.querySelector('#cmpRow');
      const elMsg = stage.querySelector('#msg');

      const level = () => Math.min(3, Math.floor(score / 5));

      // выражение с заданным значением v
      function build(L, v) {
        const ops = L === 0 ? ['n', '+', '+'] : L === 1 ? ['+', '−', 'n'] : L === 2 ? ['+', '−', '×', '×'] : ['+', '−', '×', '3', '3'];
        let op = U.pick(ops);
        if (op === 'n') return { t: String(v), v };
        if (op === '×') {
          const ds = [2, 3, 4, 5, 6, 7, 8, 9].filter(d => v % d === 0 && v / d > 1 && v / d <= 12);
          if (ds.length) { const d = U.pick(ds); return { t: `${d} × ${v / d}`, v }; }
          op = '+';
        }
        if (op === '3' && v > 3) {
          const c = U.rand(2, 9), sum = v + c, a = U.rand(1, sum - 1);
          return { t: `${a} + ${sum - a} − ${c}`, v };
        }
        if (op === '−') { const b = U.rand(2, 9 + L * 6); return { t: `${v + b} − ${b}`, v }; }
        const a = U.rand(1, v - 1);
        return { t: `${a} + ${v - a}`, v };
      }

      function next() {
        const L = level();
        const base = L === 0 ? U.rand(5, 20) : L === 1 ? U.rand(10, 45) : U.rand(12, 90);
        const left = build(L, base);
        let right;
        if (Math.random() < 0.18) {
          let tries = 0;
          do { right = build(L, base); } while (right.t === left.t && ++tries < 12);
          if (right.t === left.t) right = { t: `${base - 1} + 1`, v: base };
        } else {
          const spread = L < 2 ? U.rand(1, 6) : U.rand(1, 4);
          const t = Math.max(2, base + (Math.random() < 0.5 ? spread : -spread));
          right = build(L, t === base ? base + 1 : t);
        }
        cur = Math.random() < 0.5 ? { L: right, R: left } : { L: left, R: right };
        stage.querySelector('#L').textContent = cur.L.t;
        stage.querySelector('#R').textContent = cur.R.t;
        row.classList.remove('reveal');
        row.querySelectorAll('button').forEach(b => b.classList.remove('right', 'wrong'));
        row.classList.remove('pop'); void row.offsetWidth; row.classList.add('pop');
        elMsg.textContent = 'Что больше?';
        elMsg.className = 'pill';
      }

      const correctSide = () => (cur.L.v > cur.R.v ? 'L' : cur.L.v < cur.R.v ? 'R' : 'E');

      function answer(side, btn) {
        if (locked || !cur) return;
        locked = true;
        const right = correctSide();
        const ok = side === right;
        stage.querySelector('#Lv').textContent = '= ' + cur.L.v;
        stage.querySelector('#Rv').textContent = '= ' + cur.R.v;
        row.classList.add('reveal');
        row.querySelector(`[data-s="${right}"]`).classList.add('right');
        if (ok) {
          score++;
          hud.set('score', score);
          hud.flash('score', 'good');
          ctx.sfx.good();
          ctx.float('+1', 'good', btn);
          ctx.setTimeout(() => { locked = false; next(); }, 450);
        } else {
          wrong++;
          btn.classList.add('wrong');
          timer.add(-2);
          hud.flash('time', 'bad');
          ctx.sfx.bad();
          ctx.float('−2 с', 'bad', btn);
          ctx.shake(btn);
          elMsg.textContent = right === 'E' ? 'Они были равны' : 'Больше было другое';
          elMsg.className = 'pill bad';
          ctx.setTimeout(() => { locked = false; next(); }, 1000);
        }
      }

      ctx.tap(row, '[data-s]', b => answer(b.dataset.s, b));
      ctx.onKey(e => {
        const map = { ArrowLeft: 'L', ArrowRight: 'R', ArrowDown: 'E', '=': 'E' };
        if (map[e.key]) { e.preventDefault(); answer(map[e.key], row.querySelector(`[data-s="${map[e.key]}"]`)); }
      });

      const timer = ctx.countdown(45, t => {
        hud.set('time', Math.ceil(t));
        hud.warn('time', t <= 10);
      }, () => ctx.finish(score, { summary: `Ошибок: ${wrong}` }));

      next();
    },
  });

  // ================= Цепочка =================
  // число, потом по одному действию; результат держим в уме
  function chainTask(U, score) {
    const len = Math.min(3 + Math.floor(score / 2), 8);
    let v = score < 4 ? U.rand(2, 9) : U.rand(4, 20);
    const steps = [{ t: String(v), v }];
    for (let i = 0; i < len; i++) {
      const ops = ['+', '+', '−', '−'];
      if (score >= 2 && v <= 15) ops.push('×');
      if (score >= 5 && v >= 4 && (v % 2 === 0 || v % 3 === 0)) ops.push('÷');
      let op = U.pick(ops);
      if (op === '−' && v < 3) op = '+';
      const big = score >= 6 ? 15 : 9;
      let a;
      if (op === '+') { a = U.rand(1, v > 60 ? 9 : big); v += a; }
      else if (op === '−') { a = U.rand(1, Math.min(big, v - 1)); v -= a; }
      else if (op === '×') { a = v <= 9 ? U.pick([2, 3]) : 2; v *= a; }
      else { a = v % 3 === 0 && Math.random() < 0.5 ? 3 : v % 2 === 0 ? 2 : 3; v /= a; }
      steps.push({ t: `${op} ${a}`, v });
    }
    const ans = v;
    const opts = new Set([ans]);
    const near = [1, 2, 3, 4, 5, 10];
    while (opts.size < 4) {
      const d = U.pick(near) * (Math.random() < 0.5 ? -1 : 1);
      if (ans + d >= 0) opts.add(ans + d);
    }
    return { steps, ans, options: U.shuffle([...opts]) };
  }

  B.registerGame({
    id: 'chain',
    title: 'Цепочка',
    category: 'count',
    short: 'Держи в уме результат длинного примера',
    rules: [
      'Сначала появится число, а за ним по одному — действия: «+ 4», «× 2», «− 3»…',
      'Каждое действие видно лишь мгновение. Считай в уме, к чему приводит цепочка.',
      'В конце выбери ответ из четырёх. С каждым уровнем действий больше, а показываются они быстрее. Ошибиться можно 3 раза.',
    ],
    unit: B.units('цепочка', 'цепочки', 'цепочек'),
    xp: s => 10 + s * 7,
    dailyGoal: { value: 6, text: 'посчитай 6 цепочек' },
    achievements: [
      { id: 'chain12', icon: 'gem', title: 'Счётная машина', desc: 'Посчитай 12 цепочек в «Цепочке»', when: b => b >= 12 },
    ],
    tutorial: [
      { at: '#chainCard', say: 'Сначала число, потом действия по одному. Держи результат в уме!', until: s => !!s.querySelector('#opts .opt') },
      { at: '#opts', say: 'Чем закончилась цепочка? Выбери ответ.', wait: 'any', praise: 'Верно! Внизу вся цепочка целиком.', hint: 'Мимо — внизу вся цепочка целиком' },
      { say: 'Вот и всё! Дальше действий больше, а показываются они быстрее. Ошибиться можно 3 раза.' },
    ],
    start(stage, ctx) {
      const { U } = ctx;
      let score = 0, lives = 3, q = null, phase = 'wait';

      const hud = ctx.hud({
        score: { icon: 'check', label: 'Посчитано', value: '0' },
        lives: { label: 'Жизни', value: U.hearts(3, 3) },
      });

      stage.innerHTML = `
        <div class="chain">
          <div class="pill" id="msg">Приготовься…</div>
          <div class="chain-card" id="chainCard"><span class="chain-step" id="step"></span></div>
          <div class="dots" id="dots"></div>
          <div class="options" id="opts"></div>
          <div class="explain" id="exp"></div>
        </div>`;
      const elMsg = stage.querySelector('#msg');
      const elCard = stage.querySelector('#chainCard');
      const elStep = stage.querySelector('#step');
      const elDots = stage.querySelector('#dots');
      const elOpts = stage.querySelector('#opts');
      const elExp = stage.querySelector('#exp');

      function round() {
        q = chainTask(U, score);
        phase = 'show';
        elOpts.innerHTML = '';
        elExp.className = 'explain';
        elExp.innerHTML = '';
        elMsg.textContent = 'Считай в уме';
        elMsg.className = 'pill';
        elDots.innerHTML = q.steps.map(() => '<i></i>').join('');
        elCard.className = 'chain-card';
        const show = Math.max(650, 1300 - score * 55);
        q.steps.forEach((s, k) => ctx.setTimeout(() => {
          elStep.textContent = s.t;
          elStep.classList.remove('pop'); void elStep.offsetWidth; elStep.classList.add('pop');
          elCard.classList.toggle('first', k === 0);
          elDots.querySelectorAll('i').forEach((d, j) => d.classList.toggle('cur', j === k));
          ctx.sfx.tick();
        }, 350 + k * (show + 180)));
        ctx.setTimeout(() => {
          phase = 'answer';
          elStep.textContent = '= ?';
          elCard.className = 'chain-card ask';
          elDots.querySelectorAll('i').forEach(d => d.classList.remove('cur'));
          elMsg.textContent = 'Чему равен результат?';
          elOpts.innerHTML = q.options.map((v, i) => `<button type="button" class="opt" data-v="${v}"><small>${i + 1}</small>${v}</button>`).join('');
        }, 350 + q.steps.length * (show + 180));
      }

      function resolve(value, btn) {
        if (phase !== 'answer') return;
        phase = 'done';
        const ok = value === q.ans;
        elOpts.querySelectorAll('.opt').forEach(o => {
          const v = Number(o.dataset.v);
          o.classList.add(v === q.ans ? 'right' : o === btn ? 'wrong' : 'dim');
        });
        elStep.textContent = '= ' + q.ans;
        const path = q.steps.map((s, k) => (k === 0 ? `<b>${s.t}</b>` : `${s.t} = <b>${s.v}</b>`)).join(' → ');
        if (ok) {
          score++;
          hud.set('score', score);
          hud.flash('score', 'good');
          ctx.sfx.good();
          ctx.float('+1', 'good', btn);
          elMsg.textContent = U.pick(['Точно!', 'В уме и без ошибок!', 'Отличный счёт!']);
          elMsg.className = 'pill good';
          elExp.className = 'explain good show';
          elExp.innerHTML = `${ctx.icon('check')}<span>${path}</span>`;
          ctx.setTimeout(round, 2000);
        } else {
          lives--;
          hud.set('lives', U.hearts(lives, 3));
          hud.flash('lives', 'bad');
          ctx.sfx.bad();
          if (btn) ctx.shake(btn);
          elMsg.textContent = 'Ответ ' + q.ans;
          elMsg.className = 'pill bad';
          elExp.className = 'explain bad show';
          elExp.innerHTML = `${ctx.icon('x')}<span>${path}</span>`;
          if (lives <= 0) ctx.setTimeout(() => ctx.finish(score, { summary: score ? `Самая длинная цепочка: ${Math.min(3 + Math.floor((score - 1) / 2), 8)} действий` : 'Цепочки — дело тренировки. Попробуй ещё!' }), 2600);
          else ctx.setTimeout(round, 3000);
        }
      }

      ctx.tap(elOpts, '.opt', b => resolve(Number(b.dataset.v), b));
      ctx.onKey(e => {
        const i = Number(e.key) - 1;
        const btns = elOpts.querySelectorAll('.opt');
        if (i >= 0 && i < btns.length) resolve(Number(btns[i].dataset.v), btns[i]);
      });

      round();
    },
  });
})();
