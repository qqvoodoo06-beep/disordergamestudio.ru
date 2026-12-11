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
 * Виджет живёт в Shadow DOM: стили сайта его не ломают, а он не трогает сайт.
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

  const T = {
    ru: {
      name: "Мида", subtitle: "нейросеть Disorder Game Studio", placeholder: "Спроси Миду…",
      greeting: "Привет! Я Мида — нейросеть Disorder Game Studio. Спрашивай про наши игры.",
      open: "Открыть чат с Мидой", close: "Свернуть чат", clear: "Начать заново", send: "Отправить",
      note: "Мида — нейросеть и может ошибаться.", teaser: "Поболтаем? Я знаю пасхалку",
      online: "онлайн", sleeping: "спит",
      rate: "Эй, полегче, кожаный мешок! Дай мне минутку остыть.",
      busy: "Я сейчас болтаю с другими — попробуй через пару секунд.",
      offline: "Кажется, я сплю: сервер не отвечает. Загляни попозже или напиши студии в Telegram.",
      model: "Что-то у меня закоротило. Попробуй спросить ещё раз.",
      sleep: "На сегодня я выговорилась — лимит ответов кончился. Возвращайся завтра или пиши студии в Telegram.",
    },
    en: {
      name: "Mida", subtitle: "Disorder Game Studio's neural network", placeholder: "Ask Mida…",
      greeting: "Hi! I'm Mida, Disorder Game Studio's neural network. Ask me about our games.",
      open: "Open chat with Mida", close: "Minimize chat", clear: "Start over", send: "Send",
      note: "Mida is a neural network and can make mistakes.", teaser: "Wanna chat? I know an easter egg",
      online: "online", sleeping: "asleep",
      rate: "Easy there, meatbag! Give me a minute to cool down.",
      busy: "I'm chatting with others right now, try again in a few seconds.",
      offline: "Looks like I'm asleep: the server isn't answering. Come back later or ping the studio on Telegram.",
      model: "Something short-circuited. Try asking again.",
      sleep: "I'm all talked out for today — the daily answer limit is used up. Come back tomorrow or ping the studio on Telegram.",
    },
  }[LANG];

  const AVATAR = `
<svg viewBox="0 0 64 64" aria-hidden="true">
  <defs>
    <linearGradient id="mg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#8b5cf6"/><stop offset="1" stop-color="#d946ef"/>
    </linearGradient>
  </defs>
  <line x1="32" y1="6" x2="32" y2="14" stroke="#c4b5fd" stroke-width="3" stroke-linecap="round"/>
  <circle cx="32" cy="6" r="3.5" fill="#22d3ee"/>
  <rect x="10" y="14" width="44" height="40" rx="14" fill="url(#mg)"/>
  <rect x="16" y="24" width="32" height="15" rx="7.5" fill="#0b0814"/>
  <rect class="eye" x="21" y="28.5" width="8" height="6" rx="3" fill="#22d3ee"/>
  <rect class="eye" x="35" y="28.5" width="8" height="6" rx="3" fill="#22d3ee"/>
  <path d="M26 45 q6 4 12 0" stroke="#0b0814" stroke-width="2.6" fill="none" stroke-linecap="round"/>
</svg>`;

  const CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.root {
  --bg: #0b0814; --surface: #161027; --surface-2: #1d1631; --border: #2a2142; --border-2: #3a2e5c;
  --text: #ece8ff; --dim: #b3a9d6; --muted: #8478ad; --violet: #8b5cf6; --violet-light: #c4b5fd;
  --magenta: #d946ef; --cyan: #22d3ee;
  font-family: "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Roboto, Arial, sans-serif;
  font-size: 15px; line-height: 1.45; color: var(--text);
  position: fixed; bottom: 20px; ${SIDE}: 20px; z-index: 2147483000;
}
button { font: inherit; color: inherit; cursor: pointer; border: 0; background: none; }
.launcher {
  width: 62px; height: 62px; border-radius: 50%; padding: 7px;
  background: radial-gradient(circle at 30% 25%, #2a1d4a, var(--bg));
  border: 1px solid var(--border-2);
  box-shadow: 0 0 0 1px rgba(139,92,246,.25), 0 8px 28px rgba(139,92,246,.45), 0 0 22px rgba(217,70,239,.25);
  transition: transform .18s ease, box-shadow .18s ease;
}
.launcher:hover { transform: translateY(-2px) scale(1.04); box-shadow: 0 0 0 1px rgba(139,92,246,.5), 0 10px 34px rgba(139,92,246,.6), 0 0 30px rgba(217,70,239,.4); }
.launcher svg, .ava svg { width: 100%; height: 100%; display: block; }
.eye { animation: blink 5s infinite; transform-origin: center; transform-box: fill-box; }
@keyframes blink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(.15); } }
.teaser {
  position: absolute; bottom: 74px; ${SIDE}: 0; width: max-content; max-width: 230px;
  background: var(--surface-2); border: 1px solid var(--border-2); border-radius: 14px;
  padding: 9px 30px 9px 13px; font-size: 14px; color: var(--text);
  box-shadow: 0 8px 24px rgba(0,0,0,.45); animation: pop .25s ease;
}
.teaser .x { position: absolute; top: 4px; right: 6px; color: var(--muted); font-size: 16px; line-height: 1; padding: 2px 4px; }
.panel {
  position: absolute; bottom: 76px; ${SIDE}: 0;
  width: 370px; height: min(580px, calc(100vh - 110px));
  display: flex; flex-direction: column; overflow: hidden;
  background: var(--bg); border: 1px solid var(--border-2); border-radius: 18px;
  box-shadow: 0 18px 60px rgba(0,0,0,.6), 0 0 40px rgba(139,92,246,.18);
  animation: pop .22s ease;
}
@keyframes pop { from { opacity: 0; transform: translateY(10px) scale(.98); } to { opacity: 1; transform: none; } }
.head {
  display: flex; align-items: center; gap: 10px; padding: 12px 12px 12px 14px;
  background: linear-gradient(135deg, rgba(139,92,246,.22), rgba(217,70,239,.10) 60%, transparent), var(--surface);
  border-bottom: 1px solid var(--border);
}
.ava { width: 40px; height: 40px; flex: none; }
.who { flex: 1; min-width: 0; }
.who b { display: block; font-size: 16px; letter-spacing: .3px; }
.who span { display: flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dot { width: 7px; height: 7px; border-radius: 50%; background: var(--cyan); box-shadow: 0 0 8px var(--cyan); flex: none; }
.dot.off { background: var(--muted); box-shadow: none; }
.icon { width: 34px; height: 34px; border-radius: 10px; color: var(--dim); display: grid; place-items: center; font-size: 18px; }
.icon:hover { background: var(--surface-2); color: var(--text); }
.icon:focus-visible, .send:focus-visible, .launcher:focus-visible { outline: 2px solid var(--violet-light); outline-offset: 2px; }
.log { flex: 1; overflow-y: auto; padding: 14px 12px 6px; display: flex; flex-direction: column; gap: 8px; scrollbar-width: thin; scrollbar-color: var(--border-2) transparent; }
.msg { max-width: 85%; padding: 9px 12px; border-radius: 14px; white-space: pre-wrap; overflow-wrap: anywhere; }
.bot { align-self: flex-start; background: var(--surface-2); border: 1px solid var(--border); border-bottom-left-radius: 5px; }
.user { align-self: flex-end; background: linear-gradient(135deg, var(--violet), #a855f7); color: #fff; border-bottom-right-radius: 5px; }
.msg.error { border-color: rgba(217,70,239,.45); color: var(--dim); }
.msg a { color: var(--cyan); text-decoration: underline; text-underline-offset: 2px; }
.typing { display: flex; gap: 4px; padding: 13px 14px; }
.typing i { width: 7px; height: 7px; border-radius: 50%; background: var(--violet-light); opacity: .35; animation: dots 1.1s infinite; }
.typing i:nth-child(2) { animation-delay: .15s; } .typing i:nth-child(3) { animation-delay: .3s; }
@keyframes dots { 0%, 80%, 100% { opacity: .25; transform: translateY(0); } 40% { opacity: 1; transform: translateY(-3px); } }
.form { display: flex; align-items: flex-end; gap: 8px; padding: 10px 12px 6px; border-top: 1px solid var(--border); background: var(--surface); }
textarea {
  flex: 1; resize: none; max-height: 110px; min-height: 40px; padding: 9px 12px; overflow-y: hidden; line-height: 1.4;
  font: inherit; color: var(--text); background: var(--bg);
  border: 1px solid var(--border-2); border-radius: 12px; outline: none;
}
textarea:focus { border-color: var(--violet); box-shadow: 0 0 0 3px rgba(139,92,246,.2); }
textarea::placeholder { color: var(--muted); }
.send { width: 40px; height: 40px; flex: none; border-radius: 12px; display: grid; place-items: center; background: linear-gradient(135deg, var(--violet), var(--magenta)); color: #fff; }
.send:disabled { opacity: .4; cursor: default; }
.send svg { width: 18px; height: 18px; }
.note { padding: 2px 12px 9px; font-size: 11.5px; color: var(--muted); background: var(--surface); text-align: center; }
[hidden] { display: none !important; }
@media (max-width: 480px) {
  .root { bottom: 14px; ${SIDE}: 14px; }
  .panel { position: fixed; left: 8px; right: 8px; bottom: 86px; width: auto; height: min(75vh, calc(100vh - 100px)); }
}
@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
`;

  // ---------------------------------------------------------------- разметка
  const host = document.createElement("div");
  host.id = "mida-widget";
  const shadow = host.attachShadow({ mode: "open" });
  shadow.innerHTML = `<style>${CSS}</style>
<div class="root">
  <div class="teaser" hidden><span class="tt"></span><button class="x" aria-label="✕">×</button></div>
  <section class="panel" role="dialog" aria-label="${T.name}" hidden>
    <header class="head">
      <div class="ava">${AVATAR}</div>
      <div class="who"><b class="nm">${T.name}</b><span><i class="dot"></i><span class="sub">${T.subtitle}</span></span></div>
      <button class="icon clr" title="${T.clear}" aria-label="${T.clear}">↻</button>
      <button class="icon cls" title="${T.close}" aria-label="${T.close}">✕</button>
    </header>
    <div class="log" aria-live="polite"></div>
    <form class="form">
      <textarea rows="1" maxlength="500" placeholder="${T.placeholder}" aria-label="${T.placeholder}"></textarea>
      <button class="send" type="submit" aria-label="${T.send}" title="${T.send}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13M13 6l6 6-6 6"/></svg>
      </button>
    </form>
    <div class="note">${T.note}</div>
  </section>
  <button class="launcher" aria-label="${T.open}" title="${T.open}">${AVATAR}</button>
</div>`;
  document.body.appendChild(host);

  const $ = (s) => shadow.querySelector(s);
  const panel = $(".panel"), log = $(".log"), input = $("textarea"), sendBtn = $(".send"),
        launcher = $(".launcher"), teaser = $(".teaser"), dot = $(".dot");

  // ---------------------------------------------------------------- состояние
  const store = {
    get(k, d) { try { const v = sessionStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* приватный режим */ } },
  };
  let history = store.get(STORE, []);
  let greeting = T.greeting;
  let busy = false;

  fetch(SERVER + "/api/info").then((r) => r.json()).then((info) => {
    const t = LANG === "en" ? info.en || info : info;
    if (t.name) $(".nm").textContent = t.name;
    if (t.subtitle) $(".sub").textContent = t.subtitle;
    if (t.placeholder) input.placeholder = t.placeholder;
    if (t.greeting) { greeting = t.greeting; const g = log.querySelector(".greet"); if (g) render(g, greeting); }
    dot.classList.remove("off");
  }).catch(() => { dot.classList.add("off"); $(".sub").textContent = T.sleeping; });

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
    el.innerHTML = "<i></i><i></i><i></i>";
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }
  function redraw() {
    log.textContent = "";
    bubble("bot", greeting, "greet");
    history.forEach((m) => bubble(m.role, m.content));
  }

  // ---------------------------------------------------------------- отправка
  async function ask(text) {
    busy = true;
    sync();
    history.push({ role: "user", content: text });
    bubble("user", text);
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
            if (!el) { wait.remove(); wait = null; el = bubble("bot", ""); }
            render(el, answer);
            if (stick) log.scrollTop = log.scrollHeight;
          }
        }
      }
      if (!answer.trim()) throw { code: "model" };
      history.push({ role: "assistant", content: answer.trim() });
    } catch (e) {
      const code = e && e.code;
      const msg = code === "sleep" ? T.sleep : code === 429 ? T.rate : code === 503 ? T.busy
        : (code === "model" || code >= 500) ? T.model : T.offline;
      if (wait) wait.remove();
      history.pop();                         // неудачный вопрос не тащим в историю
      bubble("bot", answer ? answer + "\n\n" + msg : msg, "error");
      if (code !== 429 && code !== 503 && code !== "model" && code !== "sleep") dot.classList.add("off");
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

  // ---------------------------------------------------------------- открыть / закрыть
  function open() {
    teaser.hidden = true;
    store.set("mida-teased", true);
    panel.hidden = false;
    launcher.setAttribute("aria-label", T.close);
    if (!log.childElementCount) redraw();
    log.scrollTop = log.scrollHeight;
    input.focus();                       // сразу, чтобы Enter не «нажал» кнопку Миды ещё раз
  }
  function close() { panel.hidden = true; launcher.setAttribute("aria-label", T.open); launcher.focus(); }
  launcher.addEventListener("click", () => (panel.hidden ? open() : close()));
  $(".cls").addEventListener("click", close);
  $(".clr").addEventListener("click", () => { if (busy) return; history = []; store.set(STORE, history); redraw(); input.focus(); });
  panel.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });

  // приглашение поболтать — один раз за визит
  $(".tt").textContent = T.teaser;
  teaser.addEventListener("click", (e) => { if (e.target.closest(".x")) { teaser.hidden = true; store.set("mida-teased", true); } else open(); });
  if (!store.get("mida-teased", false)) {
    setTimeout(() => { if (panel.hidden) { teaser.hidden = false; setTimeout(() => (teaser.hidden = true), 12000); } }, 7000);
  }
  sync();
})();
