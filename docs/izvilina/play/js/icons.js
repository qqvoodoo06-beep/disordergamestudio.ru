/* Извилина — векторные иконки (вместо эмодзи), логотип, значки игр и фигуры */
(function () {
  'use strict';
  const B = window.Brain;

  // ---------- интерфейсные иконки 24×24, линейные ----------
  const P = {
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.6-3.8 3.7-6.3 7.5-6.3s6.9 2.5 7.5 6.3"/>',
    award: '<circle cx="12" cy="9" r="6"/><path d="m8.5 14 -1.5 7 5-2.5 5 2.5-1.5-7"/>',
    trophy: '<path d="M8 21h8M12 17v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M17 6h2.5a.5.5 0 0 1 .5.5V7a4 4 0 0 1-4 4M7 6H4.5a.5.5 0 0 0-.5.5V7a4 4 0 0 0 4 4"/>',
    sound: '<path d="M11 5 6.5 9H3.5v6h3L11 19V5z"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18.5 6a8.5 8.5 0 0 1 0 12"/>',
    mute: '<path d="M11 5 6.5 9H3.5v6h3L11 19V5z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>',
    vibrate: '<rect x="7.5" y="3.5" width="9" height="17" rx="2.5"/><path d="M3.5 9v6M20.5 9v6"/>',
    flame: '<path d="M12 21.5c3.9 0 7-2.8 7-6.8 0-3.3-2-5.6-3.6-7.6-.4 1.6-1.3 2.9-2.6 3.4.3-3.2-1-6.1-3.6-8 .2 3.6-2.1 5.6-3.6 7.6A8.3 8.3 0 0 0 5 14.7c0 4 3.1 6.8 7 6.8z"/>',
    star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9L12 3.5z"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    heart: '<path d="M12 20s-7.5-4.6-9-9.6C2 6.9 4.3 4.5 7.3 4.5c2 0 3.5 1 4.7 2.7 1.2-1.7 2.7-2.7 4.7-2.7 3 0 5.3 2.4 4.3 5.9-1.5 5-9 9.6-9 9.6z"/>',
    'chevron-left': '<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>',
    'chevron-right': '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
    'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H12"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/>',
    skip: '<path d="M5 5.5v13l9-6.5-9-6.5z"/><path d="M18.5 5.5v13"/>',
    backspace: '<path d="M20.5 5.5H9l-5.5 6.5L9 18.5h11.5v-13z"/><path d="m12 9.5 5 5M17 9.5l-5 5"/>',
    play: '<path d="M8 5.5v13l10.5-6.5L8 5.5z"/>',
    pause: '<rect x="6.5" y="5" width="3.8" height="14" rx="1.4"/><rect x="13.7" y="5" width="3.8" height="14" rx="1.4"/>',
    shuffle: '<path d="M16 4h4v4M4 20 20 4M20 16v4h-4M14.5 14.5 20 20M4 4l5 5"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    lock: '<rect x="5" y="11" width="14" height="9.5" rx="2.5"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>',
    sparkles: '<path d="M11 3.5 12.7 8.3 17.5 10l-4.8 1.7L11 16.5l-1.7-4.8L4.5 10l4.8-1.7L11 3.5z"/><path d="m18 15 .9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9L18 15z"/>',
    medal: '<circle cx="12" cy="15" r="5.5"/><path d="M8.7 10.6 6 3.5h4l2 4.5M15.3 10.6 18 3.5h-4l-2 4.5"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
    bolt: '<path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12l1-8z"/>',
    rocket: '<path d="M12 15.5 8.5 12C10 7 13.5 3.5 20.5 3.5c0 7-3.5 10.5-8.5 12z"/><path d="M8.5 12 5 11.5 7.5 8h4M12 15.5l.5 3.5 3.5-2.5v-4"/><circle cx="15.5" cy="8.5" r="1.3"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.3-4.3"/>',
    book: '<path d="M4.5 5.5A2 2 0 0 1 6.5 3.5H19.5v14H6.5a2 2 0 0 0-2 2v-14z"/><path d="M4.5 19.5a2 2 0 0 0 2 2h13v-4"/>',
    palette: '<path d="M12 3.5a8.5 8.5 0 0 0 0 17c1 0 1.7-.7 1.7-1.6 0-.5-.2-.9-.5-1.2-.3-.3-.4-.7-.4-1.1 0-.9.8-1.7 1.7-1.7h2a4 4 0 0 0 4-4c0-4.1-3.8-7.4-8.5-7.4z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7.3" r="1"/><circle cx="14.5" cy="7.3" r="1"/>',
    bulb: '<path d="M9.5 18h5M10.5 21h3"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.1v.1h5v-.1c0-.8.4-1.6 1.1-2.1A6 6 0 0 0 12 3z"/>',
    hash: '<path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16"/>',
    layers: '<path d="m12 3.5 8.5 4.5-8.5 4.5L3.5 8 12 3.5z"/><path d="m3.5 12 8.5 4.5 8.5-4.5M3.5 16l8.5 4.5 8.5-4.5"/>',
    camera: '<path d="M4.5 8h2.8l1.9-2.8h5.6L16.7 8h2.8c.6 0 1 .4 1 1v9.5c0 .6-.4 1-1 1h-15c-.6 0-1-.4-1-1V9c0-.6.4-1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
    focus: '<path d="M4 8.5V5a1 1 0 0 1 1-1h3.5M15.5 4H19a1 1 0 0 1 1 1v3.5M20 15.5V19a1 1 0 0 1-1 1h-3.5M8.5 20H5a1 1 0 0 1-1-1v-3.5"/><circle cx="12" cy="12" r="3"/>',
    trend: '<path d="m3.5 17 6-6 4 4 7-7.5"/><path d="M15 7.5h5.5V13"/>',
    flag: '<path d="M5.5 21V4M5.5 4h11l-2.2 4.2 2.2 4.3h-11"/>',
    dumbbell: '<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
    mountain: '<path d="m3 19.5 6.5-11 4 6.5 2.5-4 5 8.5H3z"/>',
    gem: '<path d="M6.5 4h11l3.5 5.5L12 20.5 3 9.5 6.5 4z"/><path d="M3 9.5h18M9.5 4 8 9.5l4 11 4-11L14.5 4"/>',
    compass: '<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2z"/>',
    crown: '<path d="m3.5 8 4.5 4 4-6.5 4 6.5 4.5-4-1.8 10.5H5.3L3.5 8z"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.2"/>',
    chart: '<path d="M4 20V11M10 20V5M16 20v-7M21 20H3"/>',
    cloud: '<path d="M7 18.5h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.6 9.1 4.75 4.75 0 0 0 7 18.5z"/>',
    copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2.5"/><path d="M15.5 8.5V6A2.5 2.5 0 0 0 13 3.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5"/>',
    send: '<path d="M20.5 3.5 3.5 10.6l6.8 2.6 2.6 6.8 7.6-16.5z"/><path d="m10.3 13.2 4.4-4.4"/>',
    snowflake: '<path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5"/><path d="m9.3 4.2 2.7 2.3 2.7-2.3M9.3 19.8l2.7-2.3 2.7 2.3M4 10.7l3.4-.9-1-3.3M20 13.3l-3.4.9 1 3.3M5.4 17.5l1-3.3-3.4-.9M18.6 6.5l-1 3.3 3.4.9"/>',
    gift: '<rect x="3.5" y="8" width="17" height="4.5" rx="1"/><path d="M5 12.5v8h14v-8M12 8v12.5"/><path d="M12 8C10.5 4.5 6.5 4.3 6.8 6.8 7 8 9.5 8 12 8zm0 0c1.5-3.5 5.5-3.7 5.2-1.2C17 8 14.5 8 12 8z"/>',
    brain: '<path d="M9 4.5a2.5 2.5 0 0 0-2.4 3.2A3 3 0 0 0 5 12.3a3 3 0 0 0 1.5 5.3A2.7 2.7 0 0 0 12 18V6a2.5 2.5 0 0 0-3-1.5zM15 4.5a2.5 2.5 0 0 1 2.4 3.2 3 3 0 0 1 1.6 4.6 3 3 0 0 1-1.5 5.3A2.7 2.7 0 0 1 12 18"/>',
  };
  const FILLED = new Set(['play', 'heart', 'star']);

  function icon(name, cls = '') {
    const fill = FILLED.has(name) && /\bfill\b/.test(cls);
    return `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"${fill ? ' fill="currentColor"' : ''}>${P[name] || ''}</svg>`;
  }

  // ---------- значки игр 48×48, белые на градиенте ----------
  const G = {
    math: '<path d="M15 9v12M9 15h12M27 15h12M10.5 28.5l9 9M19.5 28.5l-9 9M27 33h12"/><circle class="f" cx="33" cy="27.5" r="2.2"/><circle class="f" cx="33" cy="38.5" r="2.2"/>',
    target: '<circle cx="22" cy="26" r="13.5"/><circle cx="22" cy="26" r="6.5"/><circle class="f" cx="22" cy="26" r="2.4"/><path d="M22 26 37 11M31.5 10.5H37.5V16.5"/>',
    grid: '<rect class="f" x="8" y="8" width="9" height="9" rx="2.6"/><rect class="o" x="19.5" y="8" width="9" height="9" rx="2.6"/><rect class="f" x="31" y="8" width="9" height="9" rx="2.6"/><rect class="o" x="8" y="19.5" width="9" height="9" rx="2.6"/><rect class="f" x="19.5" y="19.5" width="9" height="9" rx="2.6"/><rect class="o" x="31" y="19.5" width="9" height="9" rx="2.6"/><rect class="o" x="8" y="31" width="9" height="9" rx="2.6"/><rect class="o" x="19.5" y="31" width="9" height="9" rx="2.6"/><rect class="f" x="31" y="31" width="9" height="9" rx="2.6"/>',
    missing: '<circle class="f" cx="15" cy="15.5" r="7"/><rect class="f" x="26" y="8.5" width="14" height="14" rx="3.5"/><path class="f" d="M15 26.5 22.5 39.5H7.5z"/><circle cx="33" cy="33" r="7" stroke-dasharray="3.6 3.4"/>',
    stroop: '<path d="M7 39 16.5 11h3L29 39M11 30h14"/><path class="f" d="M37.5 15c3.6 4.7 5.2 7.6 5.2 10.2a5.2 5.2 0 0 1-10.4 0c0-2.6 1.6-5.5 5.2-10.2z"/>',
    schulte: '<rect x="7" y="7" width="34" height="34" rx="8"/><path d="M24 7v34M7 24h34" stroke-width="2.4"/><text x="15.5" y="20.5">3</text><text x="32.5" y="20.5">1</text><text x="15.5" y="37.5">4</text><text x="32.5" y="37.5">2</text>',
    odd: '<circle class="f" cx="15" cy="15" r="7"/><circle class="f" cx="33" cy="15" r="7"/><circle class="f" cx="15" cy="33" r="7"/><path d="M33 25.5 40.5 33 33 40.5 25.5 33z"/>',
    series: '<rect class="f" x="6" y="30" width="7" height="10" rx="2.2"/><rect class="f" x="16" y="23" width="7" height="17" rx="2.2"/><rect class="f" x="26" y="15" width="7" height="25" rx="2.2"/><rect x="36" y="8" width="7" height="32" rx="2.2" stroke-dasharray="3.2 3"/>',
    compare: '<rect class="f" x="5" y="19" width="12" height="12" rx="3.5"/><path d="M29 16l-6 8 6 8"/><rect x="33" y="11" width="10" height="26" rx="3.5"/>',
    route: '<rect class="f" x="6" y="30" width="11" height="11" rx="3.2"/><path d="M17 35.5h6a6 6 0 0 0 6-6v-5a6 6 0 0 1 6-6h4" stroke-dasharray="3.4 4"/><path d="M36 12.5l5 5.5-5 5.5"/>',
    scales: '<path d="M24 10v28M15 40h18M9 15h30"/><circle class="f" cx="24" cy="9.5" r="2.8"/><path d="M9 15 4.5 27M9 15l4.5 12M39 15l-4.5 12M39 15l4.5 12" stroke-width="2.4"/><path class="f" d="M3.5 27h11a5.5 4.5 0 0 1-11 0zM33.5 27h11a5.5 4.5 0 0 1-11 0z"/>',
    riddles: '<path d="M12 8h24a5 5 0 0 1 5 5v14a5 5 0 0 1-5 5H22.5L15 38.5V32h-3a5 5 0 0 1-5-5V13a5 5 0 0 1 5-5z"/><path d="M19.8 16.6a4.4 4.4 0 1 1 5.9 4.1c-1 .4-1.7 1.2-1.7 2.3v.4"/><circle class="f" cx="24" cy="27.5" r="2"/>',
    chain: '<rect x="4.5" y="16.5" width="22" height="15" rx="7.5"/><rect x="21.5" y="16.5" width="22" height="15" rx="7.5"/><circle class="f" cx="11.5" cy="24" r="2.2"/><circle class="f" cx="36.5" cy="24" r="2.2"/>',
    pairs: '<rect x="5" y="11" width="17" height="25" rx="4.5" transform="rotate(-9 13.5 23.5)"/><path class="f" d="m13.5 18.6 1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z"/><rect x="26" y="11" width="17" height="25" rx="4.5" transform="rotate(9 34.5 23.5)"/><path class="f" d="m34.5 18.6 1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z"/>',
    flanker: '<path class="o" d="M11 13.5 3.5 22l7.5 8.5"/><path d="M14 22h16m-7.5-7.5L30 22l-7.5 7.5"/><path class="o" d="M44.5 13.5 37 22l7.5 8.5"/><circle class="f" cx="22" cy="37.5" r="2.8"/>',
    sudoku: '<rect x="7" y="7" width="34" height="34" rx="6"/><path d="M24 7v34M7 24h34"/><path class="o" d="M15.5 7v34M32.5 7v34M7 15.5h34M7 32.5h34" stroke-width="1.8"/><rect class="f" x="9" y="9" width="4.5" height="4.5" rx="1.2"/><rect class="f" x="26" y="17.5" width="4.5" height="4.5" rx="1.2"/><rect class="f" x="17.5" y="26" width="4.5" height="4.5" rx="1.2"/><rect class="f" x="34.5" y="34.5" width="4.5" height="4.5" rx="1.2"/>',
  };

  function glyph(id, cls = '') {
    return `<svg class="glyph ${cls}" viewBox="0 0 48 48" aria-hidden="true">${G[id] || G.riddles}</svg>`;
  }

  // ---------- логотип «Извилина» ----------
  const LOGO_PATH = '<path d="M24 11.5c-1.6-2-4-3-6.6-2.4-2.7.6-4.5 2.9-4.7 5.5-3 .6-5.2 3.2-5.2 6.4 0 1.8.7 3.4 1.9 4.6-.9 1.1-1.4 2.5-1.4 4 0 3.4 2.6 6.1 5.9 6.4.9 2.5 3.3 4.3 6.1 4.3 1.6 0 3-.6 4-1.5"/><path d="M24 11.5c1.6-2 4-3 6.6-2.4 2.7.6 4.5 2.9 4.7 5.5 3 .6 5.2 3.2 5.2 6.4 0 1.8-.7 3.4-1.9 4.6.9 1.1 1.4 2.5 1.4 4 0 3.4-2.6 6.1-5.9 6.4-.9 2.5-3.3 4.3-6.1 4.3-1.6 0-3-.6-4-1.5V11.5z"/><path d="M19.5 14.5c-.2 2.4 1.2 4.2 4.5 4.6M12.6 21.2c2.6-.3 4.6 1 5.3 3.4M14 30.5c1.6-1.9 4.1-2.3 6.2-1.2M28.5 14.5c.2 2.4-1.2 4.2-4.5 4.6M35.4 21.2c-2.6-.3-4.6 1-5.3 3.4M34 30.5c-1.6-1.9-4.1-2.3-6.2-1.2"/>';

  function logo(cls = '') {
    return `<svg class="logo-mark ${cls}" viewBox="0 0 48 48" aria-hidden="true">
      <rect width="48" height="48" rx="13" fill="url(#gLogo)"/>
      <g fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${LOGO_PATH}</g></svg>`;
  }

  // ---------- фигуры для «Кто пропал?» ----------
  const SHAPES = {
    circle: c => `<circle cx="20" cy="20" r="14" fill="${c}"/>`,
    square: c => `<rect x="7" y="7" width="26" height="26" rx="6" fill="${c}"/>`,
    triangle: c => `<path d="M20 7.5 33.5 31.5H6.5z" fill="${c}" stroke="${c}" stroke-width="4" stroke-linejoin="round"/>`,
    diamond: c => `<path d="M20 5 35 20 20 35 5 20z" fill="${c}" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>`,
    star: c => `<path d="m20 4.5 4.6 9.4 10.4 1.5-7.5 7.3 1.8 10.3L20 28.1l-9.3 4.9 1.8-10.3L5 15.4l10.4-1.5z" fill="${c}" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`,
    heart: c => `<path d="M20 34S5.5 25.5 5.5 15c0-4.6 3.5-8 7.6-8 3 0 5.4 1.6 6.9 4 1.5-2.4 3.9-4 6.9-4 4.1 0 7.6 3.4 7.6 8C34.5 25.5 20 34 20 34z" fill="${c}"/>`,
    hexagon: c => `<path d="M20 5l13 7.5v15L20 35 7 27.5v-15z" fill="${c}" stroke="${c}" stroke-width="2.5" stroke-linejoin="round"/>`,
    cross: c => `<path d="M15.5 6h9v9.5H34v9h-9.5V34h-9v-9.5H6v-9h9.5z" fill="${c}" stroke="${c}" stroke-width="2.5" stroke-linejoin="round"/>`,
    ring: c => `<circle cx="20" cy="20" r="11" fill="none" stroke="${c}" stroke-width="7"/>`,
    moon: c => `<path d="M25 5.5a14.5 14.5 0 1 0 9.5 25.5A12.5 12.5 0 0 1 25 5.5z" fill="${c}"/>`,
    bolt: c => `<path d="M23 4 9 23h10l-2 13 14-19H21z" fill="${c}" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`,
    drop: c => `<path d="M20 4.5c7 8.5 11 14.5 11 19.5a11 11 0 0 1-22 0c0-5 4-11 11-19.5z" fill="${c}"/>`,
  };
  const SHAPE_COLORS = ['#7c3aed', '#d946ef', '#f43f5e', '#f59e0b', '#10b981', '#3b82f6'];

  function shape(key) {
    const [s, ci] = key.split(':');
    return `<svg class="shape" viewBox="0 0 40 40" aria-hidden="true">${SHAPES[s](SHAPE_COLORS[ci])}</svg>`;
  }

  Object.assign(B, {
    icon, glyph, logo, shape,
    shapeKinds: Object.keys(SHAPES),
    shapeColors: SHAPE_COLORS.length,
  });
})();
