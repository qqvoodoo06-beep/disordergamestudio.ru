/*
 * Мида · чат-виджет для сайта Disorder Game Studio
 * ------------------------------------------------
 * Вставка на сайт — одна строка перед </body>:
 *   <script src="https://АДРЕС-СЕРВЕРА-МИДЫ/widget/mida-widget.js" defer></script>
 *
 * Необязательные настройки (атрибуты тега):
 *   data-server="https://..."   адрес сервера Миды (по умолчанию — откуда загружен этот файл)
 *   data-lang="ru" | "en"       язык (по умолчанию — из <html lang>)
 *   data-side="right" | "left"  в каком углу кнопка
 *
 * Рядом с виджетом может лежать mida-projects.json (его делает сборка сайта) — тогда под ответами,
 * где Мида называет игру, появляются карточки проектов с кнопкой «Играть» / «Скачать».
 *
 * Виджет живёт в Shadow DOM: стили сайта его не ломают, а он не трогает сайт.
 * Образ: «_MIDA» — лиловый неон #BD6FE3 на почти чёрном #08050C, полосы ЭЛТ-экрана,
 * мигающий курсор «_». Лицо-экран показывает настроение: думает, говорит, радуется, ошибка, спит, ♥.
 */
(function () {
  "use strict";
  if (window.__midaWidget) return;
  window.__midaWidget = true;

  const script = document.currentScript;
  const ds = (script && script.dataset) || {};
  const SERVER = (ds.server || (script && script.src ? new URL(script.src, location.href).origin : location.origin)).replace(/\/$/, "");
  const LANG = ds.lang || ((document.documentElement.lang || "ru").toLowerCase().startsWith("en") ? "en" : "ru");
  const SIDE = ds.side === "left" ? "left" : "right";
  const STORE = "mida-chat-v1";
  const REDUCED = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  const T = {
    ru: {
      name: "Мида", subtitle: "нейросеть Disorder Game Studio", placeholder: "Спроси Миду…",
      greeting: "Привет! Я Мида — нейросеть Disorder Game Studio. Спрашивай про наши игры.",
      open: "Открыть чат с Мидой", close: "Свернуть чат", clear: "Начать заново", send: "Отправить",
      note: "Мида — нейросеть и может ошибаться.", teaser: "Поболтаем? Я знаю пасхалку",
      online: "онлайн", sleeping: "спит",
      rate: "Эй, полегче! Дай мне минутку остыть.",
      busy: "Я сейчас болтаю с другими — попробуй через пару секунд.",
      offline: "Кажется, я сплю: сервер не отвечает. Загляни попозже или напиши студии в Telegram.",
      model: "Что-то у меня закоротило. Попробуй спросить ещё раз.",
      sleep: "На сегодня я выговорилась — лимит ответов кончился. Возвращайся завтра или пиши студии в Telegram.",
      konami: "↑↑↓↓←→←→BA? Я всё видела 👀 Уважаю классику.",
      chaos: "Эй, полегче с хаосом! Я тут держусь изо всех пикселей.",
    },
    en: {
      name: "Mida", subtitle: "Disorder Game Studio's neural network", placeholder: "Ask Mida…",
      greeting: "Hi! I'm Mida, Disorder Game Studio's neural network. Ask me about our games.",
      open: "Open chat with Mida", close: "Minimize chat", clear: "Start over", send: "Send",
      note: "Mida is a neural network and can make mistakes.", teaser: "Wanna chat? I know an easter egg",
      online: "online", sleeping: "asleep",
      rate: "Easy there! Give me a minute to cool down.",
      busy: "I'm chatting with others right now, try again in a few seconds.",
      offline: "Looks like I'm asleep: the server isn't answering. Come back later or ping the studio on Telegram.",
      model: "Something short-circuited. Try asking again.",
      sleep: "I'm all talked out for today — the daily answer limit is used up. Come back tomorrow or ping the studio on Telegram.",
      konami: "↑↑↓↓←→←→BA? I saw that 👀 Respect for the classics.",
      chaos: "Whoa, easy with the chaos! I'm holding on with every pixel.",
    },
  }[LANG];

  // Аватар: экранчик-лицо. Наборы глаз и рта переключаются настроением (data-mood на .root).
  const AVATAR = `
<svg viewBox="0 0 64 64" aria-hidden="true">
  <defs>
    <linearGradient id="mida-scr" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1c1029"/><stop offset="1" stop-color="#08050c"/>
    </linearGradient>
    <radialGradient id="mida-hz" cx="0.5" cy="1.05" r="0.7">
      <stop offset="0" stop-color="#BD6FE3" stop-opacity=".45"/><stop offset="1" stop-color="#BD6FE3" stop-opacity="0"/>
    </radialGradient>
    <pattern id="mida-ln" width="4" height="3" patternUnits="userSpaceOnUse">
      <rect width="4" height="1.1" fill="#000" fill-opacity=".45"/>
    </pattern>
  </defs>
  <rect x="5" y="5" width="54" height="54" rx="16" fill="url(#mida-scr)"/>
  <rect x="5" y="5" width="54" height="54" rx="16" fill="url(#mida-hz)"/>
  <g class="face">
    <g class="eyes e-normal" fill="#BD6FE3">
      <rect x="19" y="20" width="8" height="14" rx="3"/><rect x="37" y="20" width="8" height="14" rx="3"/>
    </g>
    <g class="eyes e-happy" fill="none" stroke="#BD6FE3" stroke-width="3.4" stroke-linecap="round">
      <path d="M18.5 30q4.5-8 9 0"/><path d="M36.5 30q4.5-8 9 0"/>
    </g>
    <g class="eyes e-x" fill="none" stroke="#BD6FE3" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M19 21.5l7 5.5-7 5.5"/><path d="M45 21.5l-7 5.5 7 5.5"/>
    </g>
    <g class="eyes e-sleep" fill="none" stroke="#BD6FE3" stroke-width="3.2" stroke-linecap="round">
      <path d="M18.5 28.5h9"/><path d="M36.5 28.5h9"/>
    </g>
    <g class="eyes e-love" fill="#ff6fb5">
      <path d="M23 33l-5.2-5.4a3.2 3.2 0 0 1 5.2-3.6a3.2 3.2 0 0 1 5.2 3.6z"/>
      <path d="M41 33l-5.2-5.4a3.2 3.2 0 0 1 5.2-3.6a3.2 3.2 0 0 1 5.2 3.6z"/>
    </g>
    <rect class="m-cursor" x="27" y="41" width="10" height="4" rx="1" fill="#BD6FE3"/>
    <path class="m-smile" d="M25.5 40.5q6.5 6 13 0" fill="none" stroke="#BD6FE3" stroke-width="3.2" stroke-linecap="round"/>
    <text class="zz" x="46" y="18" fill="#BD6FE3" font-size="11" font-weight="700" font-family="monospace">z</text>
  </g>
  <rect x="5" y="5" width="54" height="54" rx="16" fill="url(#mida-ln)"/>
  <rect x="5" y="5" width="54" height="54" rx="16" fill="none" stroke="#BD6FE3" stroke-width="2.5"/>
</svg>`;

  // Имя «_MIDA» — по образцу: жирный геометрический шрифт, полосы ЭЛТ, мигающий курсор слева.
  const LOGO = `
<svg class="logo" viewBox="0 0 470 106" preserveAspectRatio="xMinYMid meet" role="img" aria-label="_MIDA">
  <defs>
    <pattern id="mida-scan" width="9" height="9" patternUnits="userSpaceOnUse">
      <rect width="9" height="9" fill="#BD6FE3"/>
      <rect y="5.6" width="9" height="3.4" fill="#7d3fa3"/>
    </pattern>
  </defs>
  <g fill="url(#mida-scan)">
    <rect class="cur" x="0" y="93" width="54" height="13"/>
    <path d="M76 86V0h38l24.5 64L163 0h38v86h-22V16l-27 70h-27L98 16v70z"/>
    <rect x="222" y="0" width="23" height="86"/>
    <path fill-rule="evenodd" d="M266 0h50a42 43 0 0 1 0 86h-50zM289 22v42h25a21 21 0 0 0 0-42z"/>
    <path fill-rule="evenodd" d="M364 86 399 0h35l35 86h-24l-8.2-20h-40.6L388 86zM402.7 50h27.6L416.5 19z"/>
  </g>
</svg>`;

  const CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.root {
  --bg: #08050c; --bg-2: #0e0814; --line: rgba(189,111,227,.22); --line-2: rgba(189,111,227,.4);
  --mida: #BD6FE3; --mida-2: #c98cec; --mida-deep: #7d3fa3; --glow: rgba(189,111,227,.55);
  --text: #efe6f7; --dim: #b8a6c9; --muted: #8a7a9c; --ink: #170a20;
  --cyan: rgba(34,211,238,.95); --pink: rgba(255,63,164,.95);
  --mono: ui-monospace, "Cascadia Mono", Consolas, "SF Mono", Menlo, monospace;
  font-family: "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Roboto, Arial, sans-serif;
  font-size: 15px; line-height: 1.45; color: var(--text);
  position: fixed; bottom: 20px; ${SIDE}: 20px; z-index: 2147483000;
}
button { font: inherit; color: inherit; cursor: pointer; border: 0; background: none; padding: 0; }

/* --- кнопка-аватар --- */
.launcher {
  width: 66px; height: 66px; display: block;
  filter: drop-shadow(0 0 6px var(--glow)) drop-shadow(0 6px 18px rgba(0,0,0,.6));
  transition: transform .18s ease, filter .18s ease;
}
.launcher:hover { transform: translateY(-2px) scale(1.05); filter: drop-shadow(0 0 10px var(--glow)) drop-shadow(0 8px 22px rgba(0,0,0,.6)); }
.launcher svg, .ava svg { width: 100%; height: 100%; display: block; }
.face { filter: drop-shadow(0 0 2.5px var(--mida)); }

/* --- настроение лица --- */
.eyes, .m-smile, .zz { display: none; }
.e-normal { display: inline; }
.e-normal rect { animation: blink 5.5s infinite; transform-origin: center; transform-box: fill-box; }
@keyframes blink { 0%, 93%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.12); } }
.root[data-mood="happy"] .e-normal, .root[data-mood="love"] .e-normal,
.root[data-mood="error"] .e-normal, .root[data-mood="sleep"] .e-normal { display: none; }
.root[data-mood="happy"] .e-happy, .root[data-mood="love"] .e-love,
.root[data-mood="error"] .e-x, .root[data-mood="sleep"] .e-sleep { display: inline; }
.root[data-mood="happy"] .m-cursor, .root[data-mood="love"] .m-cursor { display: none; }
.root[data-mood="happy"] .m-smile, .root[data-mood="love"] .m-smile { display: inline; }
.root[data-mood="think"] .e-normal { animation: look 1.1s ease-in-out infinite; }
.root[data-mood="talk"] .m-cursor { animation: caret .42s steps(1) infinite; }
.root[data-mood="sleep"] .m-cursor { opacity: .4; }
.root[data-mood="sleep"] .zz { display: inline; animation: zz 2.4s ease-in-out infinite; }
.root[data-mood="love"] .e-love path { animation: beat .7s ease-in-out infinite; transform-origin: center; transform-box: fill-box; }
@keyframes look { 0%, 100% { transform: translateX(-3px); } 50% { transform: translateX(3px); } }
@keyframes zz { 0% { transform: translate(0, 4px); opacity: 0; } 40% { opacity: 1; } 100% { transform: translate(3px, -5px); opacity: 0; } }
@keyframes beat { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.18); } }
.cur { animation: caret 1.06s steps(1) infinite; }               /* курсор в логотипе мигает всегда */
@keyframes caret { 50% { opacity: 0; } }

/* --- глитч, как у логотипа DISORDER на сайте --- */
.glitch { animation: glitch .3s steps(3) 1; }
.logo.glitch { filter: drop-shadow(-2px 0 0 var(--cyan)) drop-shadow(2px 0 0 var(--pink)) drop-shadow(0 0 3px rgba(189,111,227,.85)); }
.launcher.glitch { filter: drop-shadow(-2px 0 0 var(--cyan)) drop-shadow(2px 0 0 var(--pink)) drop-shadow(0 0 6px var(--glow)); }
@keyframes glitch {
  0% { transform: translate(0); clip-path: inset(0 0 0 0); }
  25% { transform: translate(-3px, 1px); clip-path: inset(8% 0 52% 0); }
  50% { transform: translate(3px, -1px); clip-path: inset(48% 0 6% 0); }
  75% { transform: translate(-1px, 0); clip-path: inset(24% 0 30% 0); }
  100% { transform: none; clip-path: inset(0 0 0 0); }
}

/* --- приглашение / реплики у кнопки --- */
.teaser {
  position: absolute; bottom: 80px; ${SIDE}: 0; width: max-content; max-width: 250px;
  background: var(--bg-2); border: 1px solid var(--line-2); border-radius: 14px;
  padding: 9px 30px 9px 13px; font-size: 14px; color: var(--text);
  box-shadow: 0 8px 24px rgba(0,0,0,.5), 0 0 18px rgba(189,111,227,.15); animation: pop .25s ease;
}
.teaser::before { content: "_ "; color: var(--mida); font-family: var(--mono); font-weight: 700; }
.teaser .x { position: absolute; top: 4px; right: 6px; color: var(--muted); font-size: 16px; line-height: 1; padding: 2px 4px; }
@keyframes pop { from { opacity: 0; transform: translateY(10px) scale(.98); } to { opacity: 1; transform: none; } }

/* --- окно чата --- */
.panel {
  position: absolute; bottom: 82px; ${SIDE}: 0;
  width: 372px; height: min(590px, calc(100vh - 116px));
  display: flex; flex-direction: column; overflow: hidden; transform-origin: 50% 60%;
  background: linear-gradient(180deg, var(--bg-2), var(--bg) 40%);
  border: 1px solid var(--line-2); border-radius: 18px;
  box-shadow: 0 18px 60px rgba(0,0,0,.7), 0 0 34px rgba(189,111,227,.16);
}
.panel::after {               /* полосы ЭЛТ-экрана поверх всего окна */
  content: ""; position: absolute; inset: 0; pointer-events: none; border-radius: inherit;
  background: repeating-linear-gradient(180deg, rgba(255,255,255,.022) 0 1px, transparent 1px 3px);
}
/* включение и выключение, как у старого монитора */
.panel.crt-on { animation: crt-on .42s cubic-bezier(.2,.8,.2,1) both; }
.panel.crt-off { animation: crt-off .32s ease-in both; pointer-events: none; }
.panel.crt-on::before {
  content: ""; position: absolute; left: 0; right: 0; top: 50%; height: 2px; z-index: 3; pointer-events: none;
  background: #f6e9ff; box-shadow: 0 0 16px 6px var(--mida); animation: flash .42s ease-out both;
}
@keyframes crt-on {
  0% { transform: scale(.5, .006); filter: brightness(4); }
  40% { transform: scale(1, .006); filter: brightness(3); }
  70% { transform: scale(1, 1.02); filter: brightness(1.5); }
  100% { transform: none; filter: none; }
}
@keyframes crt-off {
  0% { transform: none; filter: none; }
  45% { transform: scale(1, .006); filter: brightness(3); }
  75% { transform: scale(.2, .006); filter: brightness(4); opacity: 1; }
  100% { transform: scale(0, 0); opacity: 0; }
}
@keyframes flash { 0% { opacity: 1; } 55% { opacity: .7; } 100% { opacity: 0; } }
.head {
  position: relative; display: flex; align-items: center; gap: 11px; padding: 13px 10px 14px 13px;
  background:
    radial-gradient(120% 90% at 50% 135%, rgba(189,111,227,.30), transparent 62%),
    linear-gradient(180deg, #0b0710, #120a1b);
  border-bottom: 1px solid var(--line-2);
}
.ava { width: 42px; height: 42px; flex: none; filter: drop-shadow(0 0 5px var(--glow)); }
.who { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 5px; }
.logo { height: 26px; width: 116px; align-self: flex-start; display: block; overflow: visible;
        filter: drop-shadow(0 0 3px rgba(189,111,227,.85)) drop-shadow(0 0 12px rgba(189,111,227,.4)); }
.status { display: flex; align-items: center; gap: 6px; font-size: 12px; letter-spacing: .15px;
          color: var(--dim); white-space: nowrap; overflow: hidden; }
.sub { overflow: hidden; text-overflow: ellipsis; }
.dot { width: 7px; height: 7px; border-radius: 50%; background: var(--mida); box-shadow: 0 0 8px var(--mida); flex: none; }
.dot.off { background: var(--muted); box-shadow: none; }
.icon { width: 34px; height: 34px; border-radius: 10px; color: var(--dim); display: grid; place-items: center; font-size: 17px; }
.icon:hover { background: rgba(189,111,227,.12); color: var(--text); }
.icon:focus-visible, .send:focus-visible, .launcher:focus-visible, .pcard a:focus-visible { outline: 2px solid var(--mida-2); outline-offset: 2px; }

/* --- сообщения --- */
.log { flex: 1; overflow-y: auto; padding: 14px 12px 6px; display: flex; flex-direction: column; gap: 9px;
       scrollbar-width: thin; scrollbar-color: var(--mida-deep) transparent; }
.msg { max-width: 86%; padding: 9px 12px; border-radius: 14px; white-space: pre-wrap; overflow-wrap: anywhere; }
.bot { align-self: flex-start; background: rgba(189,111,227,.07); border: 1px solid var(--line); border-bottom-left-radius: 4px; }
.user { align-self: flex-end; background: var(--mida); color: var(--ink); font-weight: 500; border-bottom-right-radius: 4px;
        box-shadow: 0 0 14px rgba(189,111,227,.25); }
.msg.error { border-color: rgba(255,120,170,.4); color: var(--dim); }
.msg.local { border-style: dashed; }
.bot a { color: var(--mida-2); text-decoration: underline; text-underline-offset: 2px; }
.user a { color: var(--ink); text-decoration: underline; }
.msg.streaming::after, .typing::after {          /* мигающий курсор, пока Мида пишет */
  content: "_"; color: var(--mida); font-family: var(--mono); font-weight: 700; margin-left: 2px;
  text-shadow: 0 0 6px var(--mida); animation: caret 1.06s steps(1) infinite;
}
.typing { padding: 9px 14px; min-width: 42px; }

/* --- карточки проектов под ответом --- */
.cards { align-self: flex-start; width: 92%; display: flex; flex-direction: column; gap: 6px; margin-top: -3px; }
.pcard {
  display: grid; grid-template-columns: 60px 1fr auto; align-items: center; gap: 10px;
  padding: 7px 8px 7px 7px; background: #0c0713; border: 1px solid var(--line); border-radius: 12px;
  animation: pop .3s ease both; transition: border-color .15s ease, box-shadow .15s ease;
}
.pcard:hover { border-color: var(--line-2); box-shadow: 0 0 16px rgba(189,111,227,.16); }
.pthumb { display: block; border-radius: 8px; overflow: hidden; box-shadow: 0 0 0 1px rgba(255,255,255,.07), 0 0 12px -2px var(--acc); }
.pthumb img { width: 60px; height: 40px; object-fit: cover; display: block; }
.pinfo { min-width: 0; color: var(--text); text-decoration: none; display: flex; flex-direction: column; line-height: 1.3; }
.pinfo b { font-size: 13.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pinfo span { font-size: 12px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pgo { font-size: 12.5px; font-weight: 700; color: var(--ink); background: var(--mida); padding: 6px 10px;
       border-radius: 9px; text-decoration: none; white-space: nowrap; box-shadow: 0 0 10px rgba(189,111,227,.3); }
.pgo:hover { background: var(--mida-2); }

/* --- поле ввода --- */
.form { display: flex; align-items: flex-end; gap: 8px; padding: 10px 12px 6px; border-top: 1px solid var(--line); background: var(--bg); }
textarea {
  flex: 1; resize: none; max-height: 110px; min-height: 40px; padding: 9px 12px; overflow-y: hidden; line-height: 1.4;
  font: inherit; color: var(--text); background: #0b0711;
  border: 1px solid var(--line-2); border-radius: 12px; outline: none; caret-color: var(--mida);
}
textarea:focus { border-color: var(--mida); box-shadow: 0 0 0 3px rgba(189,111,227,.18), 0 0 14px rgba(189,111,227,.18); }
textarea::placeholder { color: var(--muted); }
.send { width: 40px; height: 40px; flex: none; border-radius: 12px; display: grid; place-items: center;
        background: var(--mida); color: var(--ink); box-shadow: 0 0 12px rgba(189,111,227,.35); }
.send:disabled { opacity: .35; cursor: default; box-shadow: none; }
.send svg { width: 18px; height: 18px; }
.note { padding: 2px 12px 9px; font-size: 11px; font-family: var(--mono); color: var(--muted); background: var(--bg); text-align: center; }
[hidden] { display: none !important; }
@media (max-width: 480px) {
  .root { bottom: 14px; ${SIDE}: 14px; }
  .panel { position: fixed; left: 8px; right: 8px; bottom: 90px; width: auto; height: min(75vh, calc(100vh - 104px)); }
}
@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
`;

  // ---------------------------------------------------------------- разметка
  const host = document.createElement("div");
  host.id = "mida-widget";
  const shadow = host.attachShadow({ mode: "open" });
  shadow.innerHTML = `<style>${CSS}</style>
<div class="root" data-mood="idle">
  <div class="teaser" hidden><span class="tt"></span><button class="x" aria-label="✕">×</button></div>
  <section class="panel" role="dialog" aria-label="${T.name}" hidden>
    <header class="head">
      <div class="ava">${AVATAR}</div>
      <div class="who">${LOGO}<span class="status"><i class="dot"></i><span class="sub">${T.subtitle}</span></span></div>
      <button class="icon clr" title="${T.clear}" aria-label="${T.clear}">↻</button>
      <button class="icon cls" title="${T.close}" aria-label="${T.close}">✕</button>
    </header>
    <div class="log" aria-live="polite"></div>
    <form class="form">
      <textarea rows="1" maxlength="500" placeholder="${T.placeholder}" aria-label="${T.placeholder}"></textarea>
      <button class="send" type="submit" aria-label="${T.send}" title="${T.send}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13M13 6l6 6-6 6"/></svg>
      </button>
    </form>
    <div class="note">${T.note}</div>
  </section>
  <button class="launcher" aria-label="${T.open}" title="${T.open}">${AVATAR.replace(/mida-(scr|hz|ln)/g, "mida-l-$1")}</button>
</div>`;
  document.body.appendChild(host);

  const $ = (s) => shadow.querySelector(s);
  const root = $(".root"), panel = $(".panel"), log = $(".log"), input = $("textarea"), sendBtn = $(".send"),
        launcher = $(".launcher"), teaser = $(".teaser"), dot = $(".dot"), logo = $(".logo");

  // ---------------------------------------------------------------- состояние
  const store = {
    get(k, d) { try { const v = sessionStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* приватный режим */ } },
  };
  let history = store.get(STORE, []);
  let greeting = T.greeting;
  let busy = false;

  // ---------------------------------------------------------------- настроение
  let baseMood = "idle", moodTimer = 0;
  function mood(m, ms) {
    clearTimeout(moodTimer);
    root.dataset.mood = m;
    if (ms) moodTimer = setTimeout(() => { root.dataset.mood = baseMood; }, ms);
  }
  const HAPPY = /спасиб|благодар|круто|класс|супер|кайф|люблю|обожаю|молодец|умниц|thank|cool|awesome|love you|great/i;

  function glitch(el, ms = 300) {
    if (REDUCED) return;
    el.classList.remove("glitch");
    void el.getBoundingClientRect();     // перезапуск анимации
    el.classList.add("glitch");
    setTimeout(() => el.classList.remove("glitch"), ms);
  }
  (function glitchLoop() {             // изредка «сбоит», как настоящий старый экран
    setTimeout(() => {
      if (!document.hidden) { if (!panel.hidden) glitch(logo); else if (Math.random() < 0.5) glitch(launcher); }
      glitchLoop();
    }, 5000 + Math.random() * 7000);
  })();

  let teaserTimer = 0;
  function say(text) {                 // реплика Миды без участия модели (в чат или пузырём у кнопки)
    if (!panel.hidden) { bubble("bot", text, "local"); return; }
    $(".tt").textContent = text;
    teaser.hidden = false;
    clearTimeout(teaserTimer);
    teaserTimer = setTimeout(() => { teaser.hidden = true; }, 5000);
  }

  fetch(SERVER + "/api/info").then((r) => r.json()).then((info) => {
    const t = LANG === "en" ? info.en || info : info;
    if (t.name) panel.setAttribute("aria-label", t.name);
    if (t.subtitle) $(".sub").textContent = t.subtitle;
    if (t.placeholder) input.placeholder = t.placeholder;
    if (t.greeting) { greeting = t.greeting; const g = log.querySelector(".greet"); if (g) render(g, greeting); }
    dot.classList.remove("off");
  }).catch(() => { dot.classList.add("off"); $(".sub").textContent = T.sleeping; baseMood = "sleep"; mood("sleep"); });

  // ---------------------------------------------------------------- проекты студии (для карточек)
  let projects = [];
  const PROJECTS_URL = script && script.src ? new URL("mida-projects.json" + new URL(script.src).search, script.src).href : null;
  function stem(word) {                 // «Извилина» → «Извилин» + до 4 букв: ловим «Извилину», «Извилине»
    const cyr = /[а-яё]/i.test(word);
    const base = cyr && word.length >= 5 ? word.slice(0, -2) : word;
    const esc = base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return esc + (cyr ? (word.length >= 5 ? "\\p{L}{0,4}" : word.length >= 3 ? "\\p{L}{0,2}" : "") : "");
  }
  function matcher(names) {
    const alts = new Set();
    for (const n of names) {
      for (const part of [n, n.split(":")[0], n.replace(/^the\s+/i, "")]) {
        const words = part.trim().split(/\s+/).filter(Boolean);
        if (words.length) alts.add(words.map(stem).join("[\\s\\-]+"));
      }
    }
    return new RegExp(`(?<![\\p{L}\\p{N}])(?:${[...alts].join("|")})(?![\\p{L}\\p{N}])`, "iu");
  }
  if (PROJECTS_URL) {
    fetch(PROJECTS_URL).then((r) => (r.ok ? r.json() : [])).then((list) => {
      projects = (Array.isArray(list) ? list : []).map((p) => ({ ...p, re: matcher(p.names || []) }));
      if (!panel.hidden && projects.length) redraw();
    }).catch(() => { /* нет файла — живём без карточек */ });
  }
  function addCards(after, text) {
    const found = [];
    for (const p of projects) { const m = p.re.exec(text); if (m) found.push([m.index, p]); }
    found.sort((a, b) => a[0] - b[0]);
    if (!found.length) return;
    const box = document.createElement("div");
    box.className = "cards";
    const link = (href, cls) => { const a = document.createElement("a"); a.href = href; a.className = cls; return a; };
    found.slice(0, 3).forEach(([, p], i) => {
      const t = p[LANG] || p.ru;
      const card = document.createElement("div");
      card.className = "pcard";
      card.style.setProperty("--acc", p.accent || "#BD6FE3");
      card.style.animationDelay = `${i * 70}ms`;
      const thumb = link(t.page, "pthumb");
      thumb.setAttribute("aria-hidden", "true");
      thumb.tabIndex = -1;
      const img = document.createElement("img");
      img.src = t.cover; img.alt = ""; img.loading = "lazy";
      thumb.appendChild(img);
      const info = link(t.page, "pinfo");
      const b = document.createElement("b"); b.textContent = t.title;
      const s = document.createElement("span"); s.textContent = t.tagline;
      info.append(b, s);
      const go = link(p.url, "pgo");
      go.textContent = t.action + (p.external ? " ↗" : " →");
      if (p.external) { go.target = "_blank"; go.rel = "noopener"; }
      card.append(thumb, info, go);
      box.appendChild(card);
    });
    after.after(box);
  }

  // ---------------------------------------------------------------- вывод текста
  const LINK = /\[([^\]\n]{1,80})\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>"'()]*[^\s<>"'().,!?;:»])/g;
  function render(el, text) {
    text = text.replace(/\*\*(.+?)\*\*/g, "$1").replace(/^#{1,4}\s+/gm, "");
    el.textContent = "";
    let last = 0, m;
    LINK.lastIndex = 0;
    while ((m = LINK.exec(text))) {
      if (m.index > last) el.appendChild(document.createTextNode(text.slice(last, m.index)));
      const a = document.createElement("a");
      a.href = m[2] || m[3];
      a.textContent = m[1] || m[3].replace(/^https?:\/\//, "").replace(/\/$/, "");
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      el.appendChild(a);
      last = m.index + m[0].length;
    }
    if (last < text.length) el.appendChild(document.createTextNode(text.slice(last)));
  }
  function nearBottom() { return log.scrollHeight - log.scrollTop - log.clientHeight < 80; }
  function bubble(role, text, cls) {
    const el = document.createElement("div");
    el.className = "msg " + (role === "user" ? "user" : "bot") + (cls ? " " + cls : "");
    render(el, text);
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }
  function typing() {
    const el = document.createElement("div");
    el.className = "msg bot typing";
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }
  function redraw() {
    log.textContent = "";
    bubble("bot", greeting, "greet");
    history.forEach((m) => {
      const el = bubble(m.role, m.content);
      if (m.role === "assistant") addCards(el, m.content);
    });
    log.scrollTop = log.scrollHeight;
  }

  // ---------------------------------------------------------------- отправка
  async function ask(text) {
    busy = true;
    sync();
    history.push({ role: "user", content: text });
    bubble("user", text);
    mood("think");
    let wait = typing(), el = null, answer = "";
    try {
      const res = await fetch(SERVER + "/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.slice(-12) }),
      });
      if (!res.ok || !res.body) {
        let err = null;
        try { err = (await res.json()).error; } catch (e) { /* не JSON */ }
        throw { code: err === "sleep" ? "sleep" : res.status };
      }
      const reader = res.body.getReader(), dec = new TextDecoder();
      let buf = "", finished = false;
      while (!finished) {
        const r = await reader.read();
        if (r.done) break;
        buf += dec.decode(r.value, { stream: true });
        const events = buf.split("\n\n");
        buf = events.pop();
        for (const ev of events) {
          const line = ev.trim();
          if (!line.startsWith("data:")) continue;
          const data = JSON.parse(line.slice(5));
          if (data.error) throw { code: "model" };
          if (data.done) { finished = true; break; }
          if (data.t) {
            const stick = nearBottom();
            answer += data.t;
            if (!el) { wait.remove(); wait = null; el = bubble("bot", "", "streaming"); mood("talk"); }
            render(el, answer);
            if (stick) log.scrollTop = log.scrollHeight;
          }
        }
      }
      if (!answer.trim()) throw { code: "model" };
      el.classList.remove("streaming");
      const stick = nearBottom();
      addCards(el, answer);
      if (stick) log.scrollTop = log.scrollHeight;
      history.push({ role: "assistant", content: answer.trim() });
      if (HAPPY.test(text)) mood("happy", 2600); else mood(baseMood);
    } catch (e) {
      const code = e && e.code;
      const msg = code === "sleep" ? T.sleep : code === 429 ? T.rate : code === 503 ? T.busy
        : (code === "model" || code >= 500) ? T.model : T.offline;
      if (wait) wait.remove();
      if (el) el.classList.remove("streaming");
      history.pop();                         // неудачный вопрос не тащим в историю
      bubble("bot", answer ? answer + "\n\n" + msg : msg, "error");
      const offline = code === undefined;    // сеть не ответила вовсе
      if (code === "sleep" || offline) {     // кончился дневной лимит или сервер недоступен — Мида «спит»
        if (offline) dot.classList.add("off");
        baseMood = "sleep";
        mood("sleep");
      } else {
        mood("error", 2600);
      }
    }
    store.set(STORE, history.slice(-20));
    busy = false;
    sync();
    input.focus();
  }

  function sync() { sendBtn.disabled = busy || !input.value.trim(); input.disabled = busy; }
  function grow() {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight + 2, 110) + "px";
    input.style.overflowY = input.scrollHeight > 110 ? "auto" : "hidden";
  }

  $(".form").addEventListener("submit", (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text || busy) return;
    input.value = "";
    grow();
    ask(text.slice(0, 500));
  });
  input.addEventListener("input", () => { grow(); sync(); });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); $(".form").requestSubmit(); }
  });

  // ---------------------------------------------------------------- открыть / закрыть (как старый монитор)
  // Таймеры — страховка: в фоновой вкладке анимации не доигрывают и animationend может не прийти.
  let crtTimer = 0;
  function finishClose() {
    if (panel.classList.contains("crt-off")) { panel.hidden = true; panel.classList.remove("crt-off"); }
  }
  function open() {
    teaser.hidden = true;
    store.set("mida-teased", true);
    clearTimeout(crtTimer);
    panel.classList.remove("crt-off");
    panel.hidden = false;
    if (!REDUCED) {
      panel.classList.add("crt-on");
      crtTimer = setTimeout(() => panel.classList.remove("crt-on"), 520);
    }
    launcher.setAttribute("aria-label", T.close);
    if (!log.childElementCount) redraw();
    log.scrollTop = log.scrollHeight;
    input.focus();                       // сразу, чтобы Enter не «нажал» кнопку Миды ещё раз
    if (!store.get("mida-hello", false) && baseMood !== "sleep") { store.set("mida-hello", true); mood("happy", 1600); }
  }
  function close() {
    launcher.setAttribute("aria-label", T.open);
    launcher.focus();
    if (REDUCED) { panel.hidden = true; return; }
    clearTimeout(crtTimer);
    panel.classList.remove("crt-on");
    panel.classList.add("crt-off");
    crtTimer = setTimeout(finishClose, 400);
  }
  panel.addEventListener("animationend", (e) => {
    if (e.target !== panel) return;
    if (e.animationName === "crt-off") finishClose();
    if (e.animationName === "crt-on") panel.classList.remove("crt-on");
  });
  const isOpen = () => !panel.hidden && !panel.classList.contains("crt-off");
  launcher.addEventListener("click", () => (isOpen() ? close() : open()));
  $(".cls").addEventListener("click", close);
  $(".clr").addEventListener("click", () => { if (busy) return; history = []; store.set(STORE, history); redraw(); input.focus(); });
  panel.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });

  // ---------------------------------------------------------------- пасхалки сайта: код Konami и «DISORDER»
  const KONAMI = "ArrowUp,ArrowUp,ArrowDown,ArrowDown,ArrowLeft,ArrowRight,ArrowLeft,ArrowRight,KeyB,KeyA";
  let keys = [], letters = "";
  document.addEventListener("keydown", (e) => {
    if (e.composedPath().includes(host)) return;            // печатают в самом чате — не считается
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    keys = [...keys, e.key.startsWith("Arrow") ? e.key : e.code].slice(-10);
    if (keys.join() === KONAMI) { keys = []; mood("love", 4500); say(T.konami); }
    if (/^Key[A-Z]$/.test(e.code)) {
      letters = (letters + e.code.slice(3)).slice(-8);
      if (letters === "DISORDER") { letters = ""; mood("error", 2600); glitch(logo); glitch(launcher); say(T.chaos); }
    }
  }, true);

  // приглашение поболтать — один раз за визит
  teaser.addEventListener("click", (e) => { if (e.target.closest(".x")) { teaser.hidden = true; store.set("mida-teased", true); } else open(); });
  if (!store.get("mida-teased", false)) {
    setTimeout(() => {
      if (panel.hidden && !store.get("mida-teased", false)) {
        $(".tt").textContent = T.teaser;
        teaser.hidden = false;
        teaserTimer = setTimeout(() => { teaser.hidden = true; }, 12000);
      }
    }, 7000);
  }
  sync();
})();
