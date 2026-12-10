/* Извилина — интерактивное обучение: Бунтик ведёт по шагам, Пиксель показывает, куда нажимать.
   Шаг: { at, say, wait, until, hint, praise, view, btn }
   at    — селектор внутри поля игры или функция (stage) => элемент: что подсветить;
   say   — фраза Бунтика (строка или функция (stage) => строка);
   wait  — 'good' | 'any': ждать верного (или любого) ответа в самой игре;
   until — функция (stage) => true, когда можно идти дальше (проверяется сама);
   без wait/until появится кнопка «Дальше». */
(function () {
  'use strict';
  const B = window.Brain;
  const U = B.U;
  const I = B.icon;

  const PIXEL = '<svg viewBox="-12 -12 24 24" aria-hidden="true"><rect x="-9" y="-9" width="18" height="18" rx="4.5" fill="#f0abfc"/>' +
    '<circle cx="-3" cy="-1" r="1.7" fill="#1c1236"/><circle cx="3.5" cy="-1" r="1.7" fill="#1c1236"/></svg>';

  function run({ steps, stage, ctx, onDone, onSkip }) {
    const root = document.createElement('div');
    root.className = 'coach';
    root.innerHTML = `
      <div class="coach-spot" hidden></div>
      <div class="coach-px" hidden>${PIXEL}</div>
      <div class="coach-card" role="dialog" aria-label="Обучение с Бунтиком">
        <div class="coach-mascot"></div>
        <div class="coach-body">
          <div class="coach-step"></div>
          <div class="coach-say" aria-live="polite"></div>
          <div class="coach-actions">
            <button class="btn primary small" type="button" data-c="next"></button>
            <button class="coach-skip" type="button" data-c="skip">Пропустить обучение</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(root);

    const spot = root.querySelector('.coach-spot');
    const px = root.querySelector('.coach-px');
    const card = root.querySelector('.coach-card');
    const sayEl = root.querySelector('.coach-say');
    const stepEl = root.querySelector('.coach-step');
    const nextBtn = root.querySelector('[data-c=next]');
    const mascotEl = root.querySelector('.coach-mascot');

    let i = -1;
    let cur = null;
    let pollId = null;
    let alive = true;
    let lastView = null;
    let advancing = false;

    function target() {
      if (!cur || !cur.at) return null;
      try { return typeof cur.at === 'function' ? cur.at(stage) : stage.querySelector(cur.at); } catch (e) { return null; }
    }

    // подсветка и Пиксель следуют за элементом (он может перерисовываться)
    function place() {
      if (!alive) return;
      const t = target();
      if (t && t.isConnected && t.getBoundingClientRect().width > 0) {
        const r = t.getBoundingClientRect();
        const pad = 8;
        spot.hidden = false;
        px.hidden = false;
        spot.style.left = (r.left - pad) + 'px';
        spot.style.top = (r.top - pad) + 'px';
        spot.style.width = (r.width + pad * 2) + 'px';
        spot.style.height = (r.height + pad * 2) + 'px';
        px.style.left = (r.left + r.width / 2 - 15) + 'px';
        px.style.top = Math.max(4, r.top - pad - 36) + 'px';
        card.classList.toggle('at-top', r.top + r.height / 2 > window.innerHeight * 0.55);
      } else {
        spot.hidden = true;
        px.hidden = true;
        card.classList.remove('at-top');
      }
    }
    const loop = setInterval(place, 120);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, { passive: true });

    function setMascot(view) {
      if (view === lastView) return;
      lastView = view;
      mascotEl.innerHTML = B.mascot.svg(view, { live: true });
    }
    function tell(text, view) {
      sayEl.textContent = text;
      sayEl.classList.remove('pop');
      void sayEl.offsetWidth;
      sayEl.classList.add('pop');
      if (view) setMascot(view);
    }

    function show(k) {
      i = k;
      cur = steps[k];
      advancing = false;
      clearInterval(pollId);
      pollId = null;
      const last = k === steps.length - 1;
      stepEl.textContent = `Обучение · шаг ${k + 1} из ${steps.length}`;
      const text = typeof cur.say === 'function' ? cur.say(stage) : cur.say;
      tell(text, cur.view || (cur.at ? 'point' : last ? 'wow' : 'joy'));
      const interactive = !!(cur.wait || cur.until);
      nextBtn.hidden = interactive;
      nextBtn.innerHTML = (cur.btn || (last ? 'Начать игру' : 'Дальше')) + I('arrow-right');
      if (cur.until) {
        pollId = setInterval(() => {
          if (alive && !advancing && cur.until(stage)) { advancing = true; B.haptic('light'); setTimeout(next, 250); }
        }, 150);
      }
      place();
      B.mascot.act(mascotEl, last ? 'jump' : 'dance');
    }

    function next() {
      if (!alive) return;
      if (i + 1 >= steps.length) { destroy(); if (onDone) onDone(); return; }
      show(i + 1);
    }

    function destroy() {
      if (!alive) return;
      alive = false;
      clearInterval(loop);
      clearInterval(pollId);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place);
      if (offEvents) offEvents();
      root.remove();
    }

    // реакции на ответы в самой игре
    const offEvents = ctx.on(ev => {
      if (!alive || !cur || advancing) return;
      const step = cur;
      if (step.wait && (ev === step.wait || (step.wait === 'any' && (ev === 'good' || ev === 'bad')))) {
        advancing = true;
        if (ev === 'good') tell(step.praise || U.pick(['Отлично!', 'Точно! Вот так и играем', 'Есть! Принцип ясен']), 'wow');
        else tell(step.hint || 'Не страшно — главное, что принцип понятен', 'sad');
        setTimeout(next, ev === 'good' ? 1100 : 1700);
      } else if (step.wait === 'good' && ev === 'bad') {
        tell(step.hint || 'Почти! Попробуй ещё раз', 'sad');
        setTimeout(() => { if (alive && cur === step && !advancing) setMascot(step.at ? 'point' : 'joy'); }, 1500);
      }
    });

    root.addEventListener('click', e => {
      const b = e.target.closest('[data-c]');
      if (!b) return;
      B.sfx.click();
      if (b.dataset.c === 'next') next();
      else { destroy(); if (onSkip) onSkip(); }
    });

    show(0);
    return { destroy, next, get active() { return alive; } };
  }

  B.coach = { run };
})();
