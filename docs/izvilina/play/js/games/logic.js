/* Категория «Логика»: Продолжи ряд, Загадки, Весы, Мини-судоку */
(function () {
  'use strict';
  const B = window.Brain;
  const U = B.U;

  // ================= Продолжи ряд =================
  function mk(fn, n, explain) {
    const seq = Array.from({ length: n + 1 }, (_, i) => fn(i));
    return { shown: seq.slice(0, n), ans: seq[n], explain };
  }
  function iter(start, step, n, explain) {
    const seq = [start];
    for (let i = 0; i < n; i++) seq.push(step(seq[i], i));
    return { shown: seq.slice(0, n), ans: seq[n], explain };
  }
  const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43];

  const TIERS = [
    [
      () => { const a = U.rand(1, 20), d = U.rand(2, 9); return mk(i => a + d * i, 5, `каждое следующее число больше на ${d}`); },
      () => { const a = U.rand(60, 99), d = U.rand(3, 9); return mk(i => a - d * i, 5, `каждое следующее число меньше на ${d}`); },
      () => { const a = U.rand(1, 4), r = U.pick([2, 3]); return mk(i => a * r ** i, 5, `каждое число в ${r} раза больше предыдущего`); },
      () => { const a = U.rand(1, 9), d = U.pick([10, 11, 12, 15, 20, 25]); return mk(i => a + d * i, 5, `каждый раз прибавляем ${d}`); },
    ],
    [
      () => { const s = U.rand(1, 5); return mk(i => (s + i) ** 2, 5, `квадраты чисел: ${s}², ${s + 1}², ${s + 2}²…`); },
      () => { const a = U.rand(5, 20), p = U.rand(3, 9), q = U.rand(1, p - 1); return iter(a, (x, i) => (i % 2 === 0 ? x + p : x - q), 6, `по очереди: +${p}, −${q}`); },
      () => { const a = U.rand(1, 10), d = U.rand(1, 3); return iter(a, (x, i) => x + d + i, 5, `разница каждый раз растёт на 1: +${d}, +${d + 1}, +${d + 2}…`); },
      () => { const a = U.rand(1, 5), k = U.rand(1, 5); return iter(a, (x, i) => (i % 2 === 0 ? x * 2 : x + k), 6, `по очереди: ×2, +${k}`); },
      () => { const a = U.rand(80, 120), d = U.rand(2, 4); return iter(a, (x, i) => x - d * (i + 1), 5, `вычитаем всё больше: −${d}, −${2 * d}, −${3 * d}…`); },
    ],
    [
      () => { const a = U.rand(1, 4), b = U.rand(a + 1, a + 5); const seq = [a, b]; while (seq.length < 7) seq.push(seq[seq.length - 1] + seq[seq.length - 2]); return { shown: seq.slice(0, 6), ans: seq[6], explain: 'каждое число — сумма двух предыдущих' }; },
      () => { const a = U.rand(2, 5), k = U.pick([2, 3]), c = U.pick([1, 2, -1]); return iter(a, x => x * k + c, 5, `умножаем на ${k} и ${c > 0 ? 'прибавляем' : 'отнимаем'} ${Math.abs(c)}`); },
      () => {
        const a = U.rand(1, 10), d1 = U.rand(2, 5), b = U.rand(30, 50), d2 = U.rand(2, 5);
        const seq = [];
        for (let i = 0; i < 4; i++) seq.push(a + d1 * i, b - d2 * i);
        return { shown: seq.slice(0, 6), ans: seq[6], explain: `два ряда через один: ${a}, ${a + d1}, ${a + 2 * d1}… (+${d1}) и ${b}, ${b - d2}, ${b - 2 * d2}… (−${d2})` };
      },
      () => { const s = U.rand(1, 3); return mk(i => (s + i) ** 3, 5, `кубы чисел: ${s}³, ${s + 1}³, ${s + 2}³…`); },
      () => { const s = U.rand(0, 5); return { shown: PRIMES.slice(s, s + 5), ans: PRIMES[s + 5], explain: 'простые числа — делятся только на 1 и на себя' }; },
      () => { const s = U.rand(1, 4); return mk(i => (s + i) * (s + i + 1), 5, `произведения соседних чисел: ${s}×${s + 1}, ${s + 1}×${s + 2}…`); },
      () => { const s = U.rand(1, 4); return mk(i => (s + i) ** 2 + 1, 5, `квадрат числа плюс 1: ${s}²+1, ${s + 1}²+1…`); },
    ],
  ];

  function makeQuestion(score) {
    const maxTier = score < 3 ? 0 : score < 7 ? 1 : 2;
    const tier = Math.random() < 0.7 ? maxTier : U.rand(0, maxTier);
    const q = U.pick(TIERS[tier])();
    const shown = q.shown, ans = q.ans;
    const last = shown[shown.length - 1], prev = shown[shown.length - 2];
    const d = ans - last;
    const naive = last + (last - prev);
    const near = [naive, ans + 1, ans - 1, ans + 2, ans - 2, last + d + 1, ans + d, ans * 2, Math.round(ans * 1.5), ans + 10, ans - 10];
    const pool = [];
    near.forEach(x => { if (Number.isInteger(x) && x >= 0 && x !== ans && !pool.includes(x)) pool.push(x); });
    const decoys = [pool[0]].concat(U.shuffle(pool.slice(1)).slice(0, 2));
    return { ...q, options: U.shuffle([ans, ...decoys]) };
  }

  B.registerGame({
    id: 'series',
    title: 'Продолжи ряд',
    category: 'logic',
    short: 'Найди закономерность в числах',
    rules: [
      'Посмотри на ряд чисел и найди закономерность. Какое число будет следующим?',
      'На каждый вопрос 25 секунд. После ответа покажем, в чём была хитрость.',
      'Чем дальше, тем хитрее ряды. Ошибок можно сделать 3.',
      'Подсказка: варианты можно выбирать цифрами 1–4.',
    ],
    unit: B.units('ряд', 'ряда', 'рядов'),
    xp: s => 10 + s * 6,
    dailyGoal: { value: 8, text: 'реши 8 рядов' },
    achievements: [
      { id: 'series15', icon: 'trend', title: 'Видящий закономерности', desc: 'Реши 15 рядов в «Продолжи ряд»', when: b => b >= 15 },
    ],
    tutorial: [
      { at: '#seq', say: 'Это ряд чисел с закономерностью. Какое число встанет вместо «?»' },
      { at: '#opts', say: 'Выбери ответ. Подсказка: посмотри, на сколько меняется каждое число.', wait: 'any', praise: 'Верно! Внизу — в чём была хитрость.', hint: 'Мимо — не страшно: внизу объяснение хитрости' },
      { say: 'Вот так! На каждый ряд 25 секунд, ошибиться можно 3 раза. Чем дальше — тем хитрее.' },
    ],
    start(stage, ctx) {
      let score = 0, lives = 3, q = null, phase = 'wait', qTimer = null, qBar = null;
      const Q_TIME = 25000;

      const hud = ctx.hud({
        score: { icon: 'check', label: 'Решено', value: '0' },
        lives: { label: 'Жизни', value: U.hearts(3, 3) },
      });

      stage.innerHTML = `
        <div class="series">
          <div class="timebar"><i id="bar"></i></div>
          <div class="seq" id="seq"></div>
          <div class="options" id="opts"></div>
          <div class="explain" id="exp"></div>
        </div>`;
      const elBar = stage.querySelector('#bar');
      const elSeq = stage.querySelector('#seq');
      const elOpts = stage.querySelector('#opts');
      const elExp = stage.querySelector('#exp');

      function next() {
        q = makeQuestion(score);
        phase = 'answer';
        elSeq.innerHTML = q.shown.map(v => `<span class="seq-n">${v}</span>`).join('') + '<span class="seq-n ask">?</span>';
        elSeq.classList.remove('pop'); void elSeq.offsetWidth; elSeq.classList.add('pop');
        elOpts.innerHTML = q.options.map((v, i) => `<button type="button" class="opt" data-v="${v}"><small>${i + 1}</small>${v}</button>`).join('');
        elExp.className = 'explain';
        elExp.innerHTML = '';
        qBar = ctx.bar(elBar, Q_TIME);
        if (!ctx.practice) qTimer = ctx.setTimeout(() => resolve(null), Q_TIME);
      }

      function resolve(value, btn) {
        if (phase !== 'answer') return;
        phase = 'done';
        ctx.clearTimeout(qTimer);
        if (qBar) qBar.stop();
        const ok = value === q.ans;
        elOpts.querySelectorAll('.opt').forEach(o => {
          const v = Number(o.dataset.v);
          if (v === q.ans) o.classList.add('right');
          else if (o === btn) o.classList.add('wrong');
          else o.classList.add('dim');
        });
        elSeq.querySelector('.ask').textContent = q.ans;
        elSeq.querySelector('.ask').classList.add(ok ? 'good' : 'bad');
        if (ok) {
          score++;
          hud.set('score', score);
          hud.flash('score', 'good');
          ctx.sfx.good();
          ctx.float('+1', 'good', btn);
          elExp.className = 'explain good show';
          elExp.innerHTML = `${ctx.icon('check')}<span><b>Верно.</b> ${U.cap(q.explain)}</span>`;
          ctx.setTimeout(next, 1700);
        } else {
          lives--;
          hud.set('lives', U.hearts(lives, 3));
          hud.flash('lives', 'bad');
          ctx.sfx.bad();
          if (btn) ctx.shake(btn);
          elExp.className = 'explain bad show';
          elExp.innerHTML = `${ctx.icon(value === null ? 'clock' : 'x')}<span><b>${value === null ? 'Время вышло.' : 'Не то.'}</b> Ответ ${q.ans}: ${q.explain}</span>`;
          if (lives <= 0) ctx.setTimeout(() => ctx.finish(score), 2600);
          else ctx.setTimeout(next, 2900);
        }
      }

      elOpts.addEventListener('click', e => {
        const b = e.target.closest('.opt');
        if (b) resolve(Number(b.dataset.v), b);
      });
      ctx.onKey(e => {
        const i = Number(e.key) - 1;
        const btns = elOpts.querySelectorAll('.opt');
        if (i >= 0 && i < btns.length) btns[i].click();
      });

      next();
    },
  });

  // ================= Загадки =================
  // Первый вариант ответа — правильный (варианты перемешиваются при показе)
  const RIDDLES = [
    { q: 'У Маши три брата. У каждого брата есть одна сестра. Сколько всего детей в семье?', a: ['4', '6', '7', '5'], e: 'Сестра у всех братьев одна и та же — сама Маша. 3 брата + Маша = 4.' },
    { q: 'Сколько месяцев в году имеют 28 дней?', a: ['Все 12', 'Один', 'Два', 'Ни одного'], e: 'В каждом месяце есть 28-е число — просто в некоторых дней ещё больше.' },
    { q: 'Улитка ползёт вверх по столбу высотой 10 м. Днём она поднимается на 3 м, а ночью сползает на 2 м. На какой день она доберётся до верха?', a: ['На 8-й', 'На 10-й', 'На 7-й', 'На 9-й'], e: 'За 7 суток улитка поднимется на 7 м, а на 8-й день проползёт последние 3 м и окажется наверху — сползать уже не придётся.' },
    { q: 'Мяч и бита вместе стоят 1100 рублей. Бита дороже мяча на 1000 рублей. Сколько стоит мяч?', a: ['50 ₽', '100 ₽', '150 ₽', '10 ₽'], e: 'Мяч — 50 ₽, бита — 1050 ₽, вместе 1100. Ответ «100» — ловушка: тогда бита стоила бы 1100, а всё вместе 1200.' },
    { q: 'Пять станков за 5 минут делают 5 деталей. За сколько минут 100 станков сделают 100 деталей?', a: ['5', '100', '20', '1'], e: 'Каждый станок делает одну деталь за 5 минут. Значит, 100 станков сделают 100 деталей за те же 5 минут.' },
    { q: 'Кувшинки на пруду каждый день разрастаются вдвое. Весь пруд они покрыли за 30 дней. За сколько дней они покрыли половину пруда?', a: ['29', '15', '28', '20'], e: 'Площадь удваивается каждый день, поэтому за день до полного покрытия была покрыта ровно половина.' },
    { q: 'Во время забега ты обогнал бегуна, который бежал вторым. Какое место ты теперь занимаешь?', a: ['Второе', 'Первое', 'Третье', 'Нельзя сказать'], e: 'Ты занял место того, кого обогнал, — второе.' },
    { q: 'Аня выше Бори. Вика ниже Бори. Гена выше Ани. Кто второй по росту?', a: ['Аня', 'Боря', 'Гена', 'Вика'], e: 'Порядок по росту: Гена, Аня, Боря, Вика.' },
    { q: 'Отцу и сыну вместе 36 лет. Отец старше сына на 30 лет. Сколько лет сыну?', a: ['3', '6', '4', '2'], e: 'Сыну 3 года, отцу 33. Вместе 36, разница 30.' },
    { q: 'Что тяжелее: килограмм пуха или килограмм гвоздей?', a: ['Одинаково', 'Гвозди', 'Пух', 'Зависит от погоды'], e: 'Килограмм есть килограмм — весят они одинаково.' },
    { q: 'Какое число здесь лишнее: 2, 3, 5, 9, 11, 13?', a: ['9', '2', '11', '13'], e: 'Все числа, кроме 9, — простые. А 9 делится на 3.' },
    { q: 'Три коробки подписаны: «Яблоки», «Груши» и «Яблоки и груши». Все надписи неверные. Из какой коробки достаточно достать один фрукт, чтобы узнать, что лежит в каждой?', a: ['«Яблоки и груши»', '«Яблоки»', '«Груши»', 'Это невозможно'], e: 'В коробке «Яблоки и груши» лежит что-то одно. Достал яблоко — там яблоки. Тогда в «Груши» не груши и не только яблоки — значит, смесь, а в «Яблоки» — груши.' },
    { q: 'Поезд длиной 1 км едет со скоростью 1 км в минуту и въезжает в туннель длиной 1 км. Сколько минут хотя бы часть поезда будет в туннеле?', a: ['2', '1', '3', '1,5'], e: 'Голове поезда нужна минута, чтобы проехать туннель, и ещё минута, чтобы из него вышел хвост.' },
    { q: 'Сколько будет 2 + 2 × 2?', a: ['6', '8', '4', '10'], e: 'Сначала умножение: 2 × 2 = 4, потом сложение: 2 + 4 = 6.' },
    { q: 'Шесть землекопов за 6 часов выкапывают 6 ям. Сколько ям выкопают 3 землекопа за 12 часов?', a: ['6', '3', '12', '4'], e: 'Один землекоп копает одну яму за 6 часов, за 12 часов — две. Трое — шесть ям.' },
    { q: 'Часы показывают 3:15. Какой угол между часовой и минутной стрелками?', a: ['7,5°', '0°', '15°', '90°'], e: 'Минутная стрелка стоит на 3, а часовая за 15 минут ушла от 3 на четверть «часового» деления: 30° ÷ 4 = 7,5°.' },
    { q: 'В забеге участвовали Лиса, Волк и Заяц. Волк финишировал не первым, а Заяц — не первым и не последним. Кто победил?', a: ['Лиса', 'Волк', 'Заяц', 'Ничья'], e: 'Заяц — второй. Волк не первый, значит, третий. Первой пришла Лиса.' },
    { q: 'Продолжи ряд: 1, 11, 21, 1211, 111221, …', a: ['312211', '1112221', '122211', '211211'], e: 'Каждое число «читает вслух» предыдущее: 111221 — это «три единицы, две двойки, одна единица» → 312211.' },
    { q: 'Мужчина смотрит на портрет и говорит: «Братьев и сестёр у меня нет, но отец этого человека — сын моего отца». Чей это портрет?', a: ['Его сына', 'Его собственный', 'Его отца', 'Его племянника'], e: 'Раз братьев нет, «сын моего отца» — это он сам. Значит, он отец человека на портрете.' },
    { q: 'Кирпич весит 1 кг и ещё полкирпича. Сколько весит весь кирпич?', a: ['2 кг', '1,5 кг', '1 кг', '3 кг'], e: 'Если полкирпича весит 1 кг, то целый кирпич — 2 кг.' },
    { q: 'У пастуха было 17 овец. Все, кроме 9, убежали. Сколько овец осталось?', a: ['9', '8', '17', '0'], e: '«Все, кроме 9» — значит, 9 и остались.' },
    { q: 'В каком слове сорок гласных «а»?', a: ['Сорока', 'Абракадабра', 'Барабан', 'Анаграмма'], e: 'Сорок + «а» = сорока.' },
    { q: 'Какое наименьшее натуральное число делится без остатка на 1, 2, 3, 4, 5 и 6?', a: ['60', '120', '30', '720'], e: '30 не делится на 4, а 60 делится на все шесть чисел.' },
    { q: 'Сколько концов у трёх с половиной палок?', a: ['8', '7', '6', '9'], e: 'У половинки палки тоже два конца: 3 × 2 + 2 = 8.' },
    { q: 'В полночь идёт дождь. Можно ли ожидать, что через 72 часа будет солнечно?', a: ['Нет', 'Да', 'Только летом', 'Пятьдесят на пятьдесят'], e: 'Через 72 часа (ровно 3 суток) снова будет полночь — солнца не будет.' },
    { q: 'Сколько распилов нужно сделать, чтобы разрезать бревно на 5 частей?', a: ['4', '5', '6', '10'], e: 'Каждый распил добавляет одну часть: 4 распила — 5 частей.' },
    { q: 'У Пети сестёр столько же, сколько братьев, а у его сестры братьев вдвое больше, чем сестёр. Сколько детей в семье?', a: ['7', '5', '6', '4'], e: '4 мальчика и 3 девочки: у Пети 3 брата и 3 сестры, а у его сестры 4 брата и 2 сестры.' },
    { q: 'Гусь весит 2 кг, когда стоит на одной ноге. Сколько он будет весить, стоя на двух?', a: ['2 кг', '4 кг', '1 кг', '3 кг'], e: 'Вес не зависит от того, на скольких ногах стоит гусь.' },
    { q: 'Если 3 кошки за 3 минуты ловят 3 мышей, сколько кошек поймают 100 мышей за 100 минут?', a: ['3', '100', '33', '300'], e: 'Каждая кошка ловит мышь за 3 минуты — за 100 минут это около 33 мышей. Трое кошек как раз справятся с сотней.' },
    { q: 'Что можно увидеть с закрытыми глазами?', a: ['Сон', 'Ничего', 'Темноту и звёзды', 'Своё отражение'], e: 'Сны мы «видим» с закрытыми глазами.' },
  ];
  const ROUND = 7;

  B.registerGame({
    id: 'riddles',
    title: 'Загадки',
    category: 'logic',
    short: 'Хитрые вопросы с подвохом',
    rules: [
      `Тебя ждут ${ROUND} загадок на логику и смекалку. Времени не ограничено — подумай как следует.`,
      'Многие вопросы с подвохом: первый пришедший в голову ответ часто неверный.',
      'После каждого ответа покажем объяснение. Новые загадки выпадают раньше уже знакомых.',
    ],
    unit: n => `из ${ROUND}`,
    xp: s => 10 + s * 8,
    dailyGoal: { value: 5, text: 'разгадай 5 из 7' },
    achievements: [
      { id: 'riddles7', icon: 'bulb', title: 'Мудрая сова', desc: 'Разгадай все 7 загадок без ошибок', when: b => b >= 7 },
    ],
    tutorial: [
      { at: '#q', say: 'Это загадка с подвохом. Читай внимательно: первый пришедший в голову ответ часто неверный.' },
      { at: '#opts', say: 'Выбери ответ. Времени не ограничено.', wait: 'any', praise: 'Верно! Ниже — объяснение.', hint: 'Мимо, но ниже есть объяснение' },
      { at: '#nextBtn', say: 'Прочитай объяснение и жми «Дальше» — так до конца раунда из 7 загадок.' },
    ],
    start(stage, ctx) {
      const data = ctx.data;
      if (!Array.isArray(data.seen)) data.seen = [];
      let unseen = RIDDLES.map((_, i) => i).filter(i => !data.seen.includes(i));
      if (unseen.length < ROUND) { data.seen = []; unseen = RIDDLES.map((_, i) => i); }
      const picks = U.shuffle(unseen).slice(0, ROUND);
      let idx = 0, score = 0, phase = 'answer';
      const results = [];

      const hud = ctx.hud({
        n: { icon: 'book', label: 'Загадка', value: `1/${ROUND}` },
        score: { icon: 'check', label: 'Верно', value: '0' },
      });

      stage.innerHTML = `
        <div class="riddles">
          <div class="dots" id="dots">${picks.map(() => '<i></i>').join('')}</div>
          <div class="riddle-q" id="q"></div>
          <div class="options col" id="opts"></div>
          <div class="explain" id="exp"></div>
          <button class="btn primary big" id="nextBtn" type="button" hidden>Дальше</button>
        </div>`;
      const elQ = stage.querySelector('#q');
      const elOpts = stage.querySelector('#opts');
      const elExp = stage.querySelector('#exp');
      const elNext = stage.querySelector('#nextBtn');
      const dots = stage.querySelectorAll('#dots i');

      function show() {
        const r = RIDDLES[picks[idx]];
        phase = 'answer';
        dots.forEach((d, i) => d.classList.toggle('cur', i === idx));
        hud.set('n', `${idx + 1}/${ROUND}`);
        elQ.textContent = r.q;
        elQ.classList.remove('pop'); void elQ.offsetWidth; elQ.classList.add('pop');
        elOpts.innerHTML = U.shuffle(r.a).map((v, i) => `<button type="button" class="opt" data-v="${U.esc(v)}"><small>${i + 1}</small>${U.esc(v)}</button>`).join('');
        elExp.className = 'explain';
        elExp.innerHTML = '';
        elNext.hidden = true;
      }

      function choose(btn) {
        if (phase !== 'answer') return;
        phase = 'done';
        const r = RIDDLES[picks[idx]];
        const ok = btn.dataset.v === r.a[0];
        if (!data.seen.includes(picks[idx])) data.seen.push(picks[idx]);
        results.push(ok);
        elOpts.querySelectorAll('.opt').forEach(o => {
          if (o.dataset.v === r.a[0]) o.classList.add('right');
          else if (o === btn) o.classList.add('wrong');
          else o.classList.add('dim');
        });
        dots[idx].classList.add(ok ? 'good' : 'bad');
        if (ok) {
          score++;
          hud.set('score', score);
          hud.flash('score', 'good');
          ctx.sfx.good();
        } else {
          ctx.sfx.bad();
          ctx.shake(btn);
        }
        elExp.className = 'explain show ' + (ok ? 'good' : 'bad');
        elExp.innerHTML = ctx.icon(ok ? 'check' : 'x') + '<span>' + (ok ? '<b>Верно!</b> ' : `<b>Правильный ответ: ${U.esc(r.a[0])}.</b> `) + U.esc(r.e) + '</span>';
        elNext.hidden = false;
        elNext.innerHTML = (idx === ROUND - 1 ? 'Узнать результат' : 'Дальше') + ctx.icon('arrow-right');
        elNext.focus({ preventScroll: true });
      }

      function advance() {
        if (phase !== 'done') return;
        idx++;
        if (idx >= ROUND) {
          ctx.finish(score, { summary: score === ROUND ? 'Ни одной ошибки — настоящая мудрая сова!' : `Ошибок: ${ROUND - score}. Загляни ещё — загадок в запасе ${RIDDLES.length}.` });
          return;
        }
        show();
      }

      elOpts.addEventListener('click', e => { const b = e.target.closest('.opt'); if (b) choose(b); });
      elNext.onclick = advance;
      ctx.onKey(e => {
        if (phase === 'answer') {
          const i = Number(e.key) - 1;
          const btns = elOpts.querySelectorAll('.opt');
          if (i >= 0 && i < btns.length) choose(btns[i]);
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          advance();
        }
      });

      show();
    },
  });

  // ================= Весы =================
  const SW = { c: 'circle:0', t: 'triangle:1', s: 'square:5' };
  const tok = k => `<span class="tok">${B.shape(SW[k])}</span>`;
  const many = (k, n) => Array(n).fill(k);

  function scalesPuzzle(score) {
    const tier = score < 2 ? 0 : score < 5 ? 1 : 2;
    const T = [
      [
        () => { const n = U.rand(2, 4); return { scales: [[['t'], many('c', n)]], ask: ['t', 't'], ans: 2 * n, ex: `{t} = ${n}{c}, значит {t}{t} = ${2 * n}{c}` }; },
        () => { const n = U.rand(2, 5); return { scales: [[['t'], many('c', n)]], ask: ['t', 'c'], ans: n + 1, ex: `{t} = ${n}{c}, значит {t}{c} = ${n + 1}{c}` }; },
      ],
      [
        () => { const n = U.rand(2, 3), m = U.rand(1, 3); return { scales: [[['t'], many('c', n)], [['s'], ['t', ...many('c', m)]]], ask: ['s'], ans: n + m, ex: `{t} = ${n}{c}, а {s} = {t} и ещё ${m}{c} — всего ${n + m}{c}` }; },
        () => { const n = U.rand(2, 3); return { scales: [[['s'], ['t', 't']], [['t'], many('c', n)]], ask: ['s', 'c'], ans: 2 * n + 1, ex: `{s} = {t}{t} = ${2 * n}{c}, и ещё {c} — всего ${2 * n + 1}{c}` }; },
      ],
      [
        () => { const k = U.rand(3, 6); return { scales: [[['t', 'c'], ['s']], [['s'], many('c', k)]], ask: ['t'], ans: k - 1, ex: `{s} = ${k}{c}, а {t}{c} = {s}, значит {t} = ${k - 1}{c}` }; },
        () => { const a = U.rand(2, 4), sv = 2 * a - 1; return { scales: [[['t', 't'], ['s', 'c']], [['s'], many('c', sv)]], ask: ['t'], ans: a, ex: `{s}{c} = ${sv + 1}{c} — это два {t}, значит {t} = ${a}{c}` }; },
        () => { const n = U.rand(2, 3), m = U.rand(2, 3); return { scales: [[['t'], many('c', n)], [['s'], many('t', m)]], ask: ['s'], ans: n * m, ex: `{s} = ${m}{t}, а каждый {t} = ${n}{c} — итого ${n * m}{c}` }; },
      ],
    ];
    const pool = T[tier].concat(tier > 0 && Math.random() < 0.3 ? T[tier - 1] : []);
    const p = U.pick(pool)();
    const opts = [p.ans];
    [p.ans + 1, p.ans - 1, p.ans + 2, p.ans * 2, p.ans - 2, p.ans + 3].forEach(x => { if (opts.length < 4 && x > 0 && !opts.includes(x)) opts.push(x); });
    p.options = U.shuffle(opts);
    p.exHtml = p.ex.replace(/\{(c|t|s)\}/g, (_, k) => tok(k));
    return p;
  }
  const pan = items => `<div class="pan">${items.map(tok).join('')}</div>`;
  const scaleHtml = (L, R, ask) => `<div class="scale${ask ? ' ask' : ''}"><div class="pans">${pan(L)}${ask ? `<div class="pan q"><b>?</b>${tok('c')}</div>` : pan(R)}</div><div class="beam"></div><div class="stand"></div></div>`;

  B.registerGame({
    id: 'scales',
    title: 'Весы',
    category: 'logic',
    short: 'Узнай вес фигур по равновесию',
    rules: [
      'Весы в равновесии: слева и справа одинаковый вес. По ним можно понять, сколько весит каждая фигура.',
      'Ответь, сколько кружков уравновесят фигуры на последних весах.',
      'Времени не ограничено, ошибиться можно 3 раза. Подсказка: варианты выбираются цифрами 1–4.',
    ],
    unit: B.units('задача', 'задачи', 'задач'),
    xp: s => 10 + s * 7,
    dailyGoal: { value: 6, text: 'реши 6 задач' },
    achievements: [
      { id: 'scales10', icon: 'brain', title: 'Взвешенное решение', desc: 'Реши 10 задач в «Весах»', when: b => b >= 10 },
    ],
    tutorial: [
      { at: '#scales', say: 'Эти весы в равновесии: слева и справа одинаковый вес.' },
      { at: '#ask', say: 'Вопрос: сколько кружков уравновесят то, что лежит на последних весах?' },
      { at: '#opts', say: 'Посчитай по весам выше и выбери ответ.', wait: 'any', praise: 'Верно! Внизу — разбор решения.', hint: 'Мимо — внизу разбор решения' },
      { say: 'Вот и всё! Ошибиться можно 3 раза, а задачки будут всё хитрее.' },
    ],
    start(stage, ctx) {
      let score = 0, lives = 3, q = null, phase = 'wait';

      const hud = ctx.hud({
        score: { icon: 'check', label: 'Решено', value: '0' },
        lives: { label: 'Жизни', value: U.hearts(3, 3) },
      });

      stage.innerHTML = `
        <div class="scales-game">
          <div class="scales" id="scales"></div>
          <div class="ask-row" id="ask"></div>
          <div class="options" id="opts"></div>
          <div class="explain" id="exp"></div>
        </div>`;
      const elScales = stage.querySelector('#scales');
      const elAsk = stage.querySelector('#ask');
      const elOpts = stage.querySelector('#opts');
      const elExp = stage.querySelector('#exp');

      function next() {
        q = scalesPuzzle(score);
        phase = 'answer';
        elScales.innerHTML = q.scales.map(([L, R]) => scaleHtml(L, R)).join('');
        elAsk.innerHTML = `<span class="ask-label">Сколько ${tok('c')} уравновесят?</span>${scaleHtml(q.ask, null, true)}`;
        elOpts.innerHTML = q.options.map((v, i) => `<button type="button" class="opt" data-v="${v}"><small>${i + 1}</small>${v}</button>`).join('');
        elExp.className = 'explain';
        elExp.innerHTML = '';
        elScales.classList.remove('pop'); void elScales.offsetWidth; elScales.classList.add('pop');
      }

      function resolve(value, btn) {
        if (phase !== 'answer') return;
        phase = 'done';
        const ok = value === q.ans;
        elOpts.querySelectorAll('.opt').forEach(o => {
          const v = Number(o.dataset.v);
          if (v === q.ans) o.classList.add('right');
          else if (o === btn) o.classList.add('wrong');
          else o.classList.add('dim');
        });
        const qMark = elAsk.querySelector('.pan.q b');
        if (qMark) { qMark.textContent = q.ans; qMark.classList.add(ok ? 'good' : 'bad'); }
        if (ok) {
          score++;
          hud.set('score', score);
          hud.flash('score', 'good');
          ctx.sfx.good();
          ctx.float('+1', 'good', btn);
          elExp.className = 'explain good show';
          elExp.innerHTML = `${ctx.icon('check')}<span><b>Верно.</b> ${q.exHtml}</span>`;
          ctx.setTimeout(next, 2200);
        } else {
          lives--;
          hud.set('lives', U.hearts(lives, 3));
          hud.flash('lives', 'bad');
          ctx.sfx.bad();
          if (btn) ctx.shake(btn);
          elExp.className = 'explain bad show';
          elExp.innerHTML = `${ctx.icon('x')}<span><b>Ответ ${q.ans}.</b> ${q.exHtml}</span>`;
          if (lives <= 0) ctx.setTimeout(() => ctx.finish(score), 2800);
          else ctx.setTimeout(next, 3200);
        }
      }

      elOpts.addEventListener('click', e => {
        const b = e.target.closest('.opt');
        if (b) resolve(Number(b.dataset.v), b);
      });
      ctx.onKey(e => {
        const i = Number(e.key) - 1;
        const btns = elOpts.querySelectorAll('.opt');
        if (i >= 0 && i < btns.length) btns[i].click();
      });

      next();
    },
  });

  // ================= Мини-судоку =================
  // 4×4: в каждой строке, столбце и квадрате 2×2 цифры 1–4 по одному разу
  const SD = 4;
  const sdBox = i => Math.floor(Math.floor(i / SD) / 2) * 2 + Math.floor((i % SD) / 2);
  function sdCanPut(g, i, v) {
    const r = Math.floor(i / SD), c = i % SD, b = sdBox(i);
    for (let j = 0; j < SD * SD; j++) {
      if (j === i || g[j] !== v) continue;
      if (Math.floor(j / SD) === r || j % SD === c || sdBox(j) === b) return false;
    }
    return true;
  }
  // сколько решений (до 2 — больше не нужно)
  function sdCount(g, limit = 2) {
    const i = g.indexOf(0);
    if (i < 0) return 1;
    let n = 0;
    for (let v = 1; v <= SD && n < limit; v++) {
      if (sdCanPut(g, i, v)) { g[i] = v; n += sdCount(g, limit - n); g[i] = 0; }
    }
    return n;
  }
  function sdPuzzle(score) {
    // готовое поле: базовый узор + перестановки цифр, строк, столбцов и поворот
    const map = [0].concat(U.shuffle([1, 2, 3, 4]));
    // переставлять можно полосы 2×4 целиком и строки внутри полосы (так же — столбцы)
    const perm = () => U.shuffle([[0, 1], [2, 3]]).flatMap(p => (Math.random() < 0.5 ? p : [p[1], p[0]]));
    const fixRows = perm(), cols = perm();
    const base = [[1, 2, 3, 4], [3, 4, 1, 2], [2, 1, 4, 3], [4, 3, 2, 1]];
    const t = Math.random() < 0.5;
    const sol = [];
    for (let r = 0; r < SD; r++) for (let c = 0; c < SD; c++) {
      const rr = fixRows[r], cc = cols[c];
      sol.push(map[t ? base[cc][rr] : base[rr][cc]]);
    }
    // убираем цифры, пока решение остаётся единственным
    const blanks = Math.min(6 + score, 11);
    const g = sol.slice();
    let removed = 0;
    for (const i of U.shuffle([...Array(SD * SD).keys()])) {
      if (removed >= blanks) break;
      const keep = g[i];
      g[i] = 0;
      if (sdCount(g.slice()) === 1) removed++; else g[i] = keep;
    }
    return { sol, given: g };
  }

  B.registerGame({
    id: 'sudoku',
    title: 'Мини-судоку',
    category: 'logic',
    short: 'Судоку 4×4 на скорость',
    rules: [
      'Заполни поле 4×4 цифрами от 1 до 4. В каждой строке, каждом столбце и каждом квадрате 2×2 — все цифры по одному разу.',
      'Выбери пустую клетку и нажми цифру внизу. Следующая пустая клетка выберется сама.',
      'На игру 2 минуты: реши как можно больше судоку. Неверная цифра отнимает 5 секунд. На клавиатуре: цифры 1–4 и стрелки.',
    ],
    unit: B.units('судоку', 'судоку', 'судоку'),
    xp: s => 10 + s * 12,
    dailyGoal: { value: 4, text: 'реши 4 судоку' },
    achievements: [
      { id: 'sudoku8', icon: 'crown', title: 'Судоку-мастер', desc: 'Реши 8 судоку в «Мини-судоку»', when: b => b >= 8 },
    ],
    tutorial: [
      { at: '#sgrid', say: 'Это судоку 4×4. В каждой строке, каждом столбце и каждом квадрате 2×2 цифры 1–4 стоят по одному разу.' },
      { at: '#spad', say: 'Подсвеченная клетка уже выбрана. Какой цифры в ней не хватает? Нажми её.', wait: 'good', hint: 'Такая цифра уже есть в строке, столбце или квадрате. Попробуй другую!' },
      { say: 'Отлично! Заполни так всё поле. На игру 2 минуты, неверная цифра отнимает 5 секунд.' },
    ],
    start(stage, ctx) {
      let score = 0, wrong = 0, q = null, grid = [], sel = -1, busy = false;

      const hud = ctx.hud({
        time: { icon: 'clock', label: 'Время', value: '120' },
        score: { icon: 'check', label: 'Решено', value: '0' },
      });

      stage.innerHTML = `
        <div class="sudoku">
          <div class="pill" id="msg">Судоку №1</div>
          <div class="sd-grid" id="sgrid"></div>
          <div class="sd-pad" id="spad">${[1, 2, 3, 4].map(v => `<button type="button" class="sd-key ripple" data-v="${v}">${v}</button>`).join('')}</div>
        </div>`;
      const elGrid = stage.querySelector('#sgrid');
      const elMsg = stage.querySelector('#msg');
      const elPad = stage.querySelector('#spad');

      function draw() {
        elGrid.innerHTML = grid.map((v, i) => {
          const cls = ['sd-cell', q.given[i] ? 'given' : v ? 'user' : 'empty', i === sel ? 'sel' : ''];
          if (sel >= 0 && i !== sel && (Math.floor(i / SD) === Math.floor(sel / SD) || i % SD === sel % SD || sdBox(i) === sdBox(sel))) cls.push('near');
          return `<button type="button" class="${cls.join(' ')}" data-i="${i}" aria-label="Строка ${Math.floor(i / SD) + 1}, столбец ${i % SD + 1}${v ? ': ' + v : ''}">${v || ''}</button>`;
        }).join('');
      }

      const nextEmpty = from => {
        for (let k = 1; k <= SD * SD; k++) { const i = (from + k) % (SD * SD); if (!grid[i]) return i; }
        return -1;
      };

      function round() {
        q = sdPuzzle(score);
        grid = q.given.slice();
        sel = nextEmpty(-1);
        busy = false;
        elMsg.textContent = `Судоку №${score + 1}`;
        elMsg.className = 'pill';
        draw();
        elGrid.classList.remove('pop'); void elGrid.offsetWidth; elGrid.classList.add('pop');
      }

      function put(v) {
        if (busy || sel < 0 || grid[sel]) return;
        const cell = elGrid.querySelector(`[data-i="${sel}"]`);
        if (q.sol[sel] === v) {
          grid[sel] = v;
          ctx.sfx.good();
          if (grid.every(Boolean)) {
            busy = true;
            score++;
            sel = -1;
            draw();
            elGrid.classList.add('solved');
            hud.set('score', score);
            hud.flash('score', 'good');
            ctx.float('+1', 'good', elGrid);
            elMsg.textContent = U.pick(['Решено!', 'Чисто!', 'Логика на высоте!']);
            elMsg.className = 'pill good';
            ctx.setTimeout(() => { elGrid.classList.remove('solved'); round(); }, 900);
            return;
          }
          sel = nextEmpty(sel);
          draw();
        } else {
          wrong++;
          timer.add(-5);
          hud.flash('time', 'bad');
          ctx.sfx.bad();
          if (cell) { cell.textContent = v; cell.classList.add('bad'); ctx.shake(cell); }
          ctx.float('−5 с', 'bad', cell || elGrid);
          busy = true;
          ctx.setTimeout(() => { busy = false; draw(); }, 450);
        }
      }

      ctx.tap(elGrid, '.sd-cell', c => {
        const i = Number(c.dataset.i);
        if (busy || q.given[i] || grid[i]) return;
        sel = i;
        ctx.sfx.click();
        draw();
      });
      ctx.tap(elPad, '.sd-key', b => put(Number(b.dataset.v)));
      ctx.onKey(e => {
        if (/^[1-4]$/.test(e.key)) { e.preventDefault(); put(Number(e.key)); return; }
        const mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -SD, ArrowDown: SD }[e.key];
        if (mv && sel >= 0) {
          e.preventDefault();
          let i = sel;
          for (let k = 0; k < SD * SD; k++) {
            i = (i + mv + SD * SD) % (SD * SD);
            if (!grid[i]) { sel = i; draw(); break; }
          }
        }
      });

      const timer = ctx.countdown(120, t => {
        hud.set('time', Math.ceil(t));
        hud.warn('time', t <= 15);
      }, () => ctx.finish(score, { summary: `Неверных цифр: ${wrong}` }));

      round();
    },
  });
})();
