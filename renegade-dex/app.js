/* RunDex: offline Pokédex for Pokémon Renegade Platinum v1.3.0, Pokémon Platinum,
   Pokémon Black / White, Blaze Black / Volt White, Pokémon Black 2 / White 2, Emerald and FireRed / LeafGreen.
   Plain JavaScript, no dependencies. Data comes from data.js (window.RPDEX, Renegade Platinum),
   data_pt.js (window.PTDEX, Pokémon Platinum), data_bw.js (window.BWDEX, Black / White) and so on:
   games.js lists them and index.html loads the one for the chosen game.
   The battle calculator engine is calc.js (window.RPCalc).

   window.RPAPP(BOOT) starts the app for the game in window.RPDEX_GAME. Another game, run or version does not load the
   page again: switchTo() loads the files of the game, stops the running app (unmount) and starts it anew, on the
   same tab and page. BOOT: { first: true } or { carry: where the last one was, run, hash, flash, newRun }. */
window.RPAPP = function (BOOT) {
  'use strict';

  // The games are listed in games.js (window.RPGAMES); index.html loads the data file of the active one
  const GAMES = window.RPGAMES || { order: ['rp'], rp: { name: 'Renegade Platinum', short: 'Renegade', file: 'data.js', global: 'RPDEX' } };
  const GAME = GAMES[window.RPDEX_GAME] && window[GAMES[window.RPDEX_GAME].global] ? window.RPDEX_GAME : 'rp';
  const GI = GAMES[GAME];
  // Heartfelt Gold is built on HeartGold, so what holds for that game holds for it as well (HG)
  const HFG = GAME === 'hfg';
  // The other hacks follow the game they change (games.js: like). KIN: that game, or this one
  const KIN = GI.like || GAME, kinOf = g => (GAMES[g] || {}).like || g;
  const PT = GAME === 'pt', DP = GAME === 'dp', HG = KIN === 'hgss' || HFG;
  const RP = GAME === 'rp';
  const D = window[GI.global];
  const CALC = window.RPCalc;
  if (!D || !CALC) { document.body.textContent = 'The Pokédex data could not be loaded.'; return; }
  // Heartfelt Gold plays a Gen 4 game with the battle rules of Gen 9 (D.rules)
  const RULES = D.rules || D.gen || 4, MODERN = RULES > 5;
  // Its 1,025 Pokémon name their machines by number (D.machines). Unpacked once, into what the other games have
  if (D.machines && !D.unpacked) {
    const tm = l => l.map(i => D.machines[i]);
    const open = { tms: (e, i, star) => ['tm', e[1], e[2], D.machines[i][0], [D.machines[i][1], star]], tutors: (e, i, star) => ['tutor', e[1], e[2], null, [i, star]] };
    D.pokemon.forEach(p => {
      [p].concat(p.forms || []).forEach(o => { if (o.tm) o.tm = tm(o.tm); });
      if (p.rp) p.rp = [].concat.apply([], p.rp.map(e => (open[e[0]] ? e[4][0].map(i => open[e[0]](e, i, 0)).concat(e[4][1].map(i => open[e[0]](e, i, 1))) : [e])));
    });
    D.unpacked = true;
  }
  const GAME_NAME = GI.name;
  const APP_TITLE = 'RunDex';
  const ANDROID = !!window.RPAndroid;
  // Generation 5 (Black / White, Blaze Black / Volt White, Black 2 / White 2): versions, seasons, their own sprites
  const GEN5 = D.gen === 5;
  // Generation 3 (Emerald and FireRed / LeafGreen): no time of day in the wild tables, their own sprites and items
  const GEN3 = D.gen === 3;
  // Generation 1 and 2 (the Game Boy games): DVs instead of IVs, no natures or abilities. Gen 1 has one Special stat.
  const GEN1 = D.gen === 1, GEN2 = D.gen === 2, GB = GEN1 || GEN2;
  // Wild tables with a method, version, seasons or times of day and their own levels: every game but Platinum and its hack
  const TABLES = GEN5 || GEN3 || GB || DP || HG;
  // Tables that hold for a time of day
  const TIMED = GEN2 || DP || HG;
  const EM = GAME === 'em', FR = KIN === 'fr', B2 = KIN === 'b2w2', RS = GAME === 'rs', YE = KIN === 'ye', GS = GAME === 'gs';
  // Yellow Legacy and Crystal Legacy: built from their public source, so the app has their own maps and battle rules
  const YEL = GAME === 'yel', CRL = GAME === 'crl', LEG = YEL || CRL;
  // A ROM hack and the game it changes (Renegade Platinum: Platinum). The original games have no base.
  const BASE = GI.base && GAMES[GI.base] ? GAMES[GI.base] : null;
  const BASE_NAME = BASE ? BASE.name : '';
  const BASE_SHORT = BASE ? BASE.short : '';
  const HACK_TAG = GI.tag || '';
  const HACK = !!BASE, BY = GI.by || '';
  // Hacks whose data comes from the datasets of rom-wiki (tools/romwiki.py). Their map pictures are those of the base game
  const WIKI = ['bb2', 'bb2r', 'sgss', 'fro'].indexOf(GAME) >= 0;
  const ORIG = (GI.origin && window[GI.originVar]) || null; // where its changes come from
  const SPLIT = !!ORIG && !ORIG.all;                         // some of them come from newer official games
  const OFFIC = ORIG && ORIG.all ? 'In ' + BASE_SHORT : 'Officially';
  // The two versions of a game: [['b', 'Black'], ['w', 'White']], [['f', 'FireRed'], ['l', 'LeafGreen']]
  const VERSIONS = D.versions || [];
  const VER_LABEL = {};
  VERSIONS.forEach(v => { VER_LABEL[v[0]] = v[1]; });
  const DATA_LINE = RP ? `Renegade Platinum v${D.version} data` : `${GAME_NAME} data`;
  const APP_VERSION = '4.6';

  // ---------------------------------------------------------------- helpers
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ESC[c]);
  const pad3 = n => (n > 999 ? String(n) : ('00' + n).slice(-3));
  const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/♀/g, 'f').replace(/♂/g, 'm').toLowerCase().replace(/[^a-z0-9]/g, '');
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const uniq = a => a.filter((x, i) => a.indexOf(x) === i);
  const lvText = r => !r ? '' : (r[0] === r[1] ? `Lv. ${r[0]}` : `Lv. ${r[0]}–${r[1]}`);
  const sum = a => a.reduce((x, y) => x + y, 0);

  // Listeners on what stays in the page (the views, document, window): unmount() takes them off again
  const STOP = [];
  const on = (el, t, fn, o) => { el.addEventListener(t, fn, o); STOP.push(() => el.removeEventListener(t, fn, o)); };
  let gone = false; // this start of the app was replaced by another one

  const store = {
    get(k, d) {
      try { const v = localStorage.getItem('rpdex.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
    },
    set(k, v) {
      try {
        if (v == null) localStorage.removeItem('rpdex.' + k);
        else localStorage.setItem('rpdex.' + k, JSON.stringify(v));
      } catch (e) { /* storage not available */ }
    }
  };

  // Per-game storage keys: the Renegade Platinum ones keep their old names
  const gk = k => (GAME === 'rp' ? k : GAME + '.' + k);
  const gkOf = (g, k) => (g === 'rp' ? k : g + '.' + k);
  const savedSettings = store.get('settings', {}) || {};
  const settings = Object.assign({ ver: 'complete', theme: 'auto', starter: '', hero: '', game: 'rp', chg: 'btn' }, savedSettings);
  settings.game = GAME;
  // Starter, player character and version (Black or White, FireRed or LeafGreen) are remembered per game
  // (rp: starter/hero, pt: ptStarter/ptHero, bw: bwStarter/bwHero/bwSide, ...)
  if (GAME !== 'rp') { settings.starter = savedSettings[GAME + 'Starter'] || ''; settings.hero = savedSettings[GAME + 'Hero'] || ''; }
  settings.side = VER_LABEL[savedSettings[GAME + 'Side']] ? savedSettings[GAME + 'Side'] : '';
  const saveSettings = () => {
    const o = Object.assign({}, store.get('settings', {}) || {}, settings);
    if (GAME !== 'rp') {
      o[GAME + 'Starter'] = settings.starter; o[GAME + 'Hero'] = settings.hero;
      o.starter = savedSettings.starter || ''; o.hero = savedSettings.hero || '';
    }
    o[GAME + 'Side'] = settings.side;
    delete o.side;
    store.set('settings', o);
  };
  // The version the player has ('' while not picked: both versions are shown)
  const sideOk = v => !v || !settings.side || v === settings.side;
  const verTag = v => (v && VER_LABEL[v] ? `<span class="tag tag-v v-${VERSIONS.length && !GEN5 && !FR ? norm(VER_LABEL[v]) : v}">${esc(VER_LABEL[v])}</span>` : '');
  const caught = new Set(store.get(gk('caught'), []).filter(n => typeof n === 'number'));
  const saveCaught = () => store.set(gk('caught'), Array.from(caught));

  // ---------------------------------------------------------------- icons
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const svgLine = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path style="fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round" d="${d}"/></svg>`;
  const ICON = {
    back: svg('M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z'),
    moon: svg('M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.39 5.39 0 0 1-4.4 2.26 5.4 5.4 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z'),
    sun: svg('M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM2 13h2a1 1 0 0 0 0-2H2a1 1 0 0 0 0 2zm18 0h2a1 1 0 0 0 0-2h-2a1 1 0 0 0 0 2zM11 2v2a1 1 0 0 0 2 0V2a1 1 0 0 0-2 0zm0 18v2a1 1 0 0 0 2 0v-2a1 1 0 0 0-2 0zM5.99 4.58a1 1 0 0 0-1.41 1.41l1.06 1.06a1 1 0 0 0 1.41-1.41L5.99 4.58zm12.37 12.37a1 1 0 0 0-1.41 1.41l1.06 1.06a1 1 0 0 0 1.41-1.41l-1.06-1.06zm1.06-10.96a1 1 0 0 0-1.41-1.41l-1.06 1.06a1 1 0 0 0 1.41 1.41l1.06-1.06zM7.05 18.36a1 1 0 0 0-1.41-1.41l-1.06 1.06a1 1 0 0 0 1.41 1.41l1.06-1.06z'),
    search: svg('M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z'),
    close: svg('M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z'),
    tune: svg('M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z'),
    chev: svg('M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z'),
    prev: svg('M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z'),
    check: svg('M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z'),
    circle: svg('M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8z'),
    // a closed Pokédex: lens, two lights and the edge of its cover
    dex: svg('M6 1.5h12a2 2 0 0 1 2 2v17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-17a2 2 0 0 1 2-2zM5.8 6.4a3.1 3.1 0 1 0 6.2 0a3.1 3.1 0 1 0-6.2 0zM7.2 6.4a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0-3.4 0zM13.45 4.4a0.95 0.95 0 1 0 1.9 0a0.95 0.95 0 1 0-1.9 0zM16.45 4.4a0.95 0.95 0 1 0 1.9 0a0.95 0.95 0 1 0-1.9 0zM4 11.6h8.2l2.9-3.3H20v1.5h-4.2l-2.9 3.3H4zM7 17h1.6v3.4H7z').replace('<path', '<path fill-rule="evenodd"'),
    map: svg('M20.5 3l-.16.03L15 5.1 9 3 3.36 4.9c-.21.07-.36.25-.36.48V20.5c0 .28.22.5.5.5l.16-.03L9 18.9l6 2.1 5.64-1.9c.21-.07.36-.25.36-.48V3.5c0-.28-.22-.5-.5-.5zM15 19l-6-2.11V5l6 2.11V19z'),
    pin: svg('M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z'),
    gift: svg('M20 6h-2.18c.11-.31.18-.65.18-1 0-1.66-1.34-3-3-3-1.05 0-1.96.54-2.5 1.35l-.5.67-.5-.68C10.96 2.54 10.05 2 9 2 7.34 2 6 3.34 6 5c0 .35.07.69.18 1H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-5-2c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zM9 4c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm11 15H4v-2h16v2zm0-5H4V8h5.08L7 10.83 8.62 12 11 8.76l1-1.36 1 1.36L15.38 12 17 10.83 14.92 8H20v6z'),
    more: svg('M6 10c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm12 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm-6 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z'),
    trophy: svg('M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94.63 1.5 1.98 2.63 3.61 2.96V19H7v2h10v-2h-4v-3.1c1.63-.33 2.98-1.46 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z'),
    star: svg('M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z'),
    swap: svg('M6.99 11 3 15l3.99 4v-3H14v-2H6.99v-3zM21 9l-3.99-4v3H10v2h7.01v3L21 9z'),
    egg: svg('M12 2C8.5 2 5 8.5 5 13.5 5 18 8.13 22 12 22s7-4 7-8.5C19 8.5 15.5 2 12 2z'),
    alert: svg('M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z'),
    home: svg('M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z'),
    cave: svg('M14 6l-3.75 5 2.85 3.8-1.6 1.2C9.81 13.75 7 10 7 10l-6 8h22L14 6z'),
    park: svg('M17 12h2L12 2 5.05 12H7l-3.9 6h6.92v4h3.95v-4H21z'),
    share: svg('M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11A2.99 2.99 0 1 0 15 5c0 .24.04.47.09.7L8.04 9.81a3 3 0 1 0 0 4.38l7.12 4.16c-.05.21-.08.43-.08.65a2.92 2.92 0 1 0 2.92-2.92z'),
    route: svg('M21.71 11.29l-9-9a.996.996 0 0 0-1.41 0l-9 9a.996.996 0 0 0 0 1.41l9 9c.39.39 1.02.39 1.41 0l9-9a.996.996 0 0 0 0-1.41zM14 14.5V12h-4v3H8v-4c0-.55.45-1 1-1h5V7.5l3.5 3.5-3.5 3.5z'),
    info: svg('M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z'),
    bag: svg('M20 6h-4V4c0-1.11-.89-2-2-2h-4c-1.11 0-2 .89-2 2v2H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-6 0h-4V4h4v2z'),
    disc: svg('M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 14.5c-2.49 0-4.5-2.01-4.5-4.5S9.51 7.5 12 7.5s4.5 2.01 4.5 4.5-2.01 4.5-4.5 4.5zm0-5.5c-.55 0-1 .45-1 1s.45 1 1 1 1-.45 1-1-.45-1-1-1z'),
    ball: svg('M14.5 12c0 1.38-1.12 2.5-2.5 2.5S9.5 13.38 9.5 12s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5zm7.5 0c0 5.52-4.48 10-10 10S2 17.52 2 12 6.48 2 12 2s10 4.48 10 10zm-2 0h-4c0-2.21-1.79-4-4-4s-4 1.79-4 4H4c0 4.41 3.59 8 8 8s8-3.59 8-8z'),
    calc: svg('M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5.97 4.06L14.09 6l1.41 1.41L16.91 6l1.06 1.06-1.41 1.41 1.41 1.41-1.06 1.06-1.41-1.4-1.41 1.41-1.06-1.06 1.41-1.41-1.41-1.42zm-6.78.66h5v1.5h-5v-1.5zM11.5 16h-2v2H8v-2H6v-1.5h2v-2h1.5v2h2V16zm6.5 1.25h-5v-1.5h5v1.5zm0-2.5h-5v-1.5h5v1.5z'),
    edit: svg('M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a.996.996 0 0 0 0-1.41l-2.34-2.34a.996.996 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z'),
    add: svg('M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z'),
    trash: svg('M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z'),
    up: svg('M7.41 15.41 12 10.83l4.59 4.58L18 14l-6-6-6 6z'),
    evolve: svg('M16 18v2H8v-2h8zM11 7.99V16h2V7.99h3L12 4 8 7.99h3z'),
    down: svg('M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z'),
    person: svg('M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z'),
    skull: svg('M12 2C6.5 2 3 5.8 3 10.5c0 2.6 1.2 4.6 3 5.9V20c0 1.1.9 2 2 2h1v-2h2v2h2v-2h2v2h1c1.1 0 2-.9 2-2v-3.6c1.8-1.3 3-3.3 3-5.9C21 5.8 17.5 2 12 2zM8.5 14C7.1 14 6 12.9 6 11.5S7.1 9 8.5 9 11 10.1 11 11.5 9.9 14 8.5 14zm7 0c-1.4 0-2.5-1.1-2.5-2.5S14.1 9 15.5 9 18 10.1 18 11.5 16.9 14 15.5 14z'),
    upload: svg('M9 16h6v-6h4l-7-7-7 7h4zm-4 2h14v2H5z'),
    download: svg('M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z'),
    bolt: svg('M7 2v11h3v9l7-12h-4l4-8z'),
    grass: svgLine('M4 21c.6-3.6 1.8-6.3 3.6-8.4M9.5 21c-.2-4.8.9-9.6 3.6-13.6M14.5 21c.6-4 2.2-7.4 5-9.8M19 21c.3-1.8 1-3.3 2-4.4'),
    surf: svgLine('M2 10c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2M2 16c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2')
  };

  // ---------------------------------------------------------------- game data
  const TYPES = D.types;
  const MON = D.pokemon;
  const mon = id => MON[id - 1];
  const MOVES = D.moves;           // [name, type, category, power, accuracy, pp, description]
  const MOVE_BY_NAME = {};
  MOVES.forEach((m, i) => { MOVE_BY_NAME[m[0]] = i; });
  const LOCS = D.locations;
  const LOC = {};
  LOCS.forEach((l, i) => { l.idx = i; LOC[l.id] = l; });

  const TC = {
    normal: '#9a9b8f', fighting: '#d26a0f', flying: '#6f9fe0', poison: '#9141cb', ground: '#a0672e', rock: '#a49b6c',
    bug: '#8a9a17', ghost: '#6c4a87', steel: '#5a96ab', fire: '#e2492f', water: '#2f7fe0', grass: '#3e9a2a',
    electric: '#e0a800', psychic: '#e8457a', ice: '#2fb2d6', dragon: '#5464d9', dark: '#5d4b4c', fairy: '#db5fd2'
  };
  const shade = (hex, f) => {
    const n = parseInt(hex.slice(1), 16);
    const c = x => Math.max(0, Math.min(255, Math.round(x * f)));
    return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`;
  };

  // Type chart, CHART[attacker][defender]. Platinum: the Gen 4 chart. Renegade Platinum adds Fairy
  // and, as from Gen 6 on, Steel no longer resists Ghost and Dark.
  const TCHART = CALC.makeChart(GAME);
  const CHART = (() => {
    const m = {};
    TYPES.forEach(a => { m[a] = {}; TYPES.forEach(d => { m[a][d] = TCHART.mult(a, [d]); }); });
    return m;
  })();
  const AB_FX = {
    'Levitate': { m: { ground: 0 }, text: 'immune to Ground moves' },
    'Flash Fire': { m: { fire: 0 }, text: 'immune to Fire moves' },
    'Water Absorb': { m: { water: 0 }, text: 'immune to Water moves' },
    'Dry Skin': { m: { water: 0, fire: 1.25 }, text: 'immune to Water moves, takes more damage from Fire' },
    'Volt Absorb': { m: { electric: 0 }, text: 'immune to Electric moves' },
    'Motor Drive': { m: { electric: 0 }, text: 'immune to Electric moves' },
    'Thick Fat': { m: { fire: 0.5, ice: 0.5 }, text: 'takes half damage from Fire and Ice moves' },
    'Heatproof': { m: { fire: 0.5 }, text: 'takes half damage from Fire moves' },
    'Wonder Guard': { wg: true, text: 'only super-effective moves can hit it' }
  };
  // From Gen 5 on, these also make the Pokémon immune
  if (GEN5 || MODERN) {
    Object.assign(AB_FX, {
      'Lightning Rod': { m: { electric: 0 }, text: 'immune to Electric moves' },
      'Storm Drain': { m: { water: 0 }, text: 'immune to Water moves' },
      'Sap Sipper': { m: { grass: 0 }, text: 'immune to Grass moves' }
    });
  }
  if (MODERN) {
    Object.assign(AB_FX, {
      'Earth Eater': { m: { ground: 0 }, text: 'immune to Ground moves' },
      'Well-Baked Body': { m: { fire: 0 }, text: 'immune to Fire moves' },
      'Water Bubble': { m: { fire: 0.5 }, text: 'takes half damage from Fire moves' },
      'Purifying Salt': { m: { ghost: 0.5 }, text: 'takes half damage from Ghost moves' },
      'Fluffy': { m: { fire: 2 }, text: 'takes double damage from Fire moves and half from moves that make contact' },
      'Desolate Land': { m: { water: 0 }, text: 'Water moves fail in its harsh sunlight' },
      'Primordial Sea': { m: { fire: 0 }, text: 'Fire moves fail in its heavy rain' },
      'Delta Stream': { m: { electric: 0.5, ice: 0.5, rock: 0.5 }, text: 'its strong winds take away the weaknesses of the Flying type' }
    });
  }

  // Wild encounters: the method [name, icon, what it is], in the order the pages list them.
  // The icon is a file in img/enc5 (Gen 5) or [class, the icon itself] (Gen 3)
  const rodPic = k => ['', `<img class="px" src="img/items/${k}-rod.png" alt="">`];
  const TV = ['kind', '📺'], SAFARI = ['grass', ICON.park], BLOCKS = 'needs blocks: the numbers say how many of them count';
  const METHOD = GB ? {
    grass: ['Grass', ['grass', ICON.grass], ''], cave: ['Cave', ['cave', ICON.cave], ''], walk: ['Walking', ['cave', ICON.route], ''],
    surf: ['Surfing', ['surf', ICON.surf], ''], rock: ['Rock Smash', ['cave', ICON.alert], 'in the rocks you break'],
    old: ['Old Rod', rodPic('old'), ''], good: ['Good Rod', rodPic('good'), ''], super: ['Super Rod', rodPic('super'), ''],
    headbutt: ['Headbutt', ['grass', ICON.park], 'most trees'], headbutt2: ['Headbutt, rare trees', ['grass', ICON.park], 'your Trainer ID decides which trees'],
    contest: ['Bug-Catching Contest', ['kind', '🏆'], 'Tuesday, Thursday and Saturday'],
    swarm: ['Swarm', ['kind', '📞'], 'after a phone call tells you about it'], 'swarm-good': ['Good Rod, swarm', rodPic('good'), 'after a phone call tells you about it'],
    'swarm-super': ['Super Rod, swarm', rodPic('super'), 'after a phone call tells you about it']
  } : HG ? {
    walk: ['Walking', ['grass', ICON.grass], ''], surf: ['Surfing', ['surf', ICON.surf], ''], rock: ['Rock Smash', ['cave', ICON.alert], 'in the rocks you break'],
    old: ['Old Rod', rodPic('old'), ''], good: ['Good Rod', rodPic('good'), ''], super: ['Super Rod', rodPic('super'), ''],
    headbutt: ['Headbutt', ['grass', ICON.park], 'common trees'], headbutt2: ['Headbutt, rare trees', ['grass', ICON.park], 'your Trainer ID decides which trees'],
    headbutt3: ['Headbutt, special trees', ['grass', ICON.park], 'trees you can only reach later'],
    contest: ['Bug-Catching Contest', ['kind', '🏆'], 'Tuesday, Thursday and Saturday'],
    swarm: ['Swarm', TV, 'on some days, when the radio or a phone call reports it'], 'swarm-surf': ['Surfing, swarm', TV, 'on some days'], 'swarm-old': ['Old Rod, swarm', TV, 'on some days'],
    'swarm-good': ['Good Rod, swarm', TV, 'on some days'], 'swarm-super': ['Super Rod, swarm', TV, 'on some days'],
    hoenn: ['Hoenn Sound', ['kind', '📻'], 'Pokégear radio, Wednesday'], sinnoh: ['Sinnoh Sound', ['kind', '📻'], 'Pokégear radio, Thursday'],
    blocks: ['Walking, with blocks', SAFARI, BLOCKS], 'blocks-surf': ['Surfing, with blocks', SAFARI, BLOCKS], 'blocks-old': ['Old Rod, with blocks', SAFARI, BLOCKS],
    'blocks-good': ['Good Rod, with blocks', SAFARI, BLOCKS], 'blocks-super': ['Super Rod, with blocks', SAFARI, BLOCKS]
  } : DP ? {
    walk: ['Walking', ['grass', ICON.grass], ''], surf: ['Surfing', ['surf', ICON.surf], ''],
    old: ['Old Rod', rodPic('old'), ''], good: ['Good Rod', rodPic('good'), ''], super: ['Super Rod', rodPic('super'), ''],
    honey: ['Honey Tree', ['', '<img class="px" src="img/items/honey.png" alt="">'], ''],
    swarm: ['Swarm', TV, 'when the TV news reports one here'], radar: ['Poké Radar', ['', '<img class="px" src="img/items/poke-radar.png" alt="">'], 'after the National Pokédex'],
    backlot: ['Trophy Garden', ['kind', '📅'], 'one of these each day, after the National Pokédex'], marsh: ['Great Marsh daily', ['kind', '📅'], 'some of these each day'],
    marsh2: ['Great Marsh daily', ['kind', '📅'], 'after the National Pokédex'],
    ruby: ['Dual-slot: Ruby', ['gba', 'GBA'], 'with Pokémon Ruby in the DS'], sapphire: ['Dual-slot: Sapphire', ['gba', 'GBA'], 'with Pokémon Sapphire in the DS'],
    emerald: ['Dual-slot: Emerald', ['gba', 'GBA'], 'with Pokémon Emerald in the DS'], firered: ['Dual-slot: FireRed', ['gba', 'GBA'], 'with Pokémon FireRed in the DS'],
    leafgreen: ['Dual-slot: LeafGreen', ['gba', 'GBA'], 'with Pokémon LeafGreen in the DS']
  } : GEN3 ? {
    grass: ['Grass', ['grass', ICON.grass], ''], cave: ['Cave', ['cave', ICON.cave], ''], sand: ['Desert', ['cave', ICON.park], 'in the sand'],
    walk: ['Walking', ['cave', ICON.route], ''], surf: ['Surfing', ['surf', ICON.surf], ''], dive: ['Diving', ['surf', ICON.down], 'in the seaweed underwater'],
    rock: ['Rock Smash', ['cave', ICON.alert], 'in the rocks you break'], old: ['Old Rod', rodPic('old'), ''], good: ['Good Rod', rodPic('good'), ''],
    super: ['Super Rod', rodPic('super'), ''], feebas: ['Feebas spots', rodPic('old'), 'any rod, on six tiles of the river'],
    swarm: ['Mass outbreak', ['kind', '📺'], 'on some days, when the TV reports it']
  } : {
    grass: ['Grass', 'grass', ''], dark: ['Dark grass', 'dark_grass', 'tall grass, double battles'],
    shake: ['Rustling grass', 'rustling_grass', 'grass that shakes'], cave: ['Cave', 'cave', ''],
    dust: ['Dust clouds', 'dust_cloud', 'clouds of dust in the cave'], sand: ['Sand', 'deep_sand', ''],
    walk: ['Walking', 'tower', ''], shadow: ['Flying shadows', 'bridge_shadow', 'the shadows on the bridge'],
    surf: ['Surfing', 'surfing', ''], surf2: ['Rippling water', 'rippling_surfing', 'surf into the ripples'],
    fish: ['Fishing', 'fishing', 'Super Rod'], fish2: ['Fishing in ripples', 'rippling_fishing', 'Super Rod, where the water ripples'],
    swarm: ['Mass outbreak', 'grass', 'some days, after you get the National Pokédex']
  };
  const METHOD_ORDER = Object.keys(METHOD);
  const encIcon = m => {
    const ic = (METHOD[m] || METHOD.grass || METHOD.walk)[1];
    return Array.isArray(ic) ? `<span class="mi ${ic[0]}">${ic[1]}</span>` : `<img class="px enc5" src="img/enc5/${ic}.png" alt="">`;
  };
  // Seasons change every month: January is spring, February summer, March autumn, April winter, May spring again
  const SEASONS = ['sp', 'su', 'au', 'wi'];
  const SEASON = { sp: 'Spring', su: 'Summer', au: 'Autumn', wi: 'Winter' };
  const SEASON_EMOJI = { sp: '🌸', su: '☀️', au: '🍂', wi: '❄️' };
  const SEASON_MONTHS = { sp: 'January, May, September', su: 'February, June, October', au: 'March, July, November', wi: 'April, August, December' };
  const nowSeason = () => SEASONS[new Date().getMonth() % 4];

  const WALK = ['morning', 'day', 'night'];
  const RODS = ['old', 'good', 'super'];
  // Dual-slot (a GBA game in the DS) and daily encounters. Renegade Platinum has the same list for every GBA game ('gba').
  const DUAL = ['gba', 'ruby', 'sapphire', 'emerald', 'firered', 'leafgreen'];
  const DUAL_NAME = { gba: 'any GBA game', ruby: 'Ruby', sapphire: 'Sapphire', emerald: 'Emerald', firered: 'FireRed', leafgreen: 'LeafGreen' };
  const DAILY = {
    backlot: ['Trophy Garden', 'One of these each day, after you get the National Pokédex'],
    marsh: ['Great Marsh daily', 'Six of these each day (see the binoculars)'],
    marsh2: ['Great Marsh daily', 'After you get the National Pokédex']
  };
  const ROD_NAME = { old: 'Old Rod', good: 'Good Rod', super: 'Super Rod' };
  const ROD_LV = { old: [10, 10], good: [25, 25], super: [50, 50] };
  const PERIOD = { morning: 'Morning', day: 'Day', night: 'Night' };
  const PERIOD_TIME = { morning: '4:00–9:59', day: '10:00–19:59', night: '20:00–3:59' };
  const EMOJI = { morning: '🌅', day: '🌞', night: '🌙' };
  // Night starts at 20:00 in the DS games and at 18:00 in Gold, Silver and Crystal
  const NIGHT = GEN2 ? 18 : 20;
  const nowPeriod = () => { const h = new Date().getHours(); return h >= 4 && h < 10 ? 'morning' : (h >= 10 && h < NIGHT ? 'day' : 'night'); };
  // The parts a wild table can be limited to (z): seasons in Gen 5, times of day in Gen 2, Diamond / Pearl and HeartGold / SoulSilver
  const TIMES = ['mo', 'da', 'ni'], TIME = { mo: 'morning', da: 'day', ni: 'night' };
  const TIME_HOURS = { mo: '4:00\u2060–\u20609:59', da: `10:00\u2060–\u2060${NIGHT - 1}:59`, ni: `${NIGHT}:00\u2060–\u20603:59` };
  const ZS = TIMED ? TIMES : SEASONS;
  const zName = z => (TIMED ? PERIOD[TIME[z]] : SEASON[z]);
  const zText = z => (z && z.length < ZS.length ? z.map(zName).join(', ') : '');
  const zNow = () => (TIMED ? TIMES.filter(z => TIME[z] === nowPeriod())[0] : nowSeason());
  if (TIMED) {
    // Morning, day and night tables become one "walk" table each; equal ones are put together. A table for all day has no z.
    LOCS.forEach(l => l.areas.forEach(a => {
      const out = [];
      a.t.forEach(t => {
        const w = WALK.indexOf(t.m), n = Object.assign({}, t, w >= 0 ? { m: 'walk', z: [TIMES[w]] } : {}), key = JSON.stringify([n.m, n.v || '', n.s]);
        const same = out.filter(o => o.key === key && o.t.z && n.z)[0];
        if (same) same.t.z = TIMES.filter(z => same.t.z.indexOf(z) >= 0 || n.z.indexOf(z) >= 0);
        else out.push({ key: key, t: n });
      });
      a.t = out.map(o => { if (o.t.z && o.t.z.length > 2) delete o.t.z; return o.t; });
    }));
  }

  const KIND = {
    gift: { label: 'Gift', cls: 'b-gift', icon: 'gift' },
    egg: { label: 'Egg', cls: 'b-egg', icon: 'egg' },
    legendary: { label: 'Legendary', cls: 'b-legendary', icon: 'star' },
    static: { label: 'Static encounter', cls: 'b-static', icon: 'alert' },
    wild: { label: 'Wild Pokémon', cls: 'b-static', icon: 'grass' },
    trade: { label: 'In-game trade', cls: 'b-trade', icon: 'swap' },
    grotto: { label: 'Hidden Grotto', cls: 'b-gift', icon: 'grass' },
    breed: { label: 'Breeding', cls: 'b-breed', icon: 'egg' }
  };
  const LOC_KIND = {
    route: { label: 'Routes', one: 'Route', icon: 'route' },
    town: { label: 'Cities & towns', one: 'City / town', icon: 'home' },
    dungeon: { label: 'Caves & dungeons', one: 'Cave / dungeon', icon: 'cave' },
    area: { label: 'Lakes & other areas', one: 'Area', icon: 'park' }
  };
  const CAT = { physical: 'Phys', special: 'Spec', status: 'Status' }, CAT_NAME = { physical: 'Physical', special: 'Special', status: 'Status' };
  const CAT_LONG = { physical: 'Physical', special: 'Special', status: 'Status' };
  const STAT_NAMES = ['HP', 'Attack', 'Defense', GEN1 ? 'Special' : 'Sp. Atk', 'Sp. Def', 'Speed'];
  const STAT_ABBR = ['HP', 'Atk', 'Def', GEN1 ? 'Spc' : 'SpA', 'SpD', 'Spe'];
  // Stats are kept as six numbers in every game. In Gen 1 both special ones are the same Special stat and one is shown.
  const STAT_IDX = GEN1 ? [0, 1, 2, 3, 5] : [0, 1, 2, 3, 4, 5];
  const perStat = fn => STAT_IDX.map(fn).join('');
  const six = v => [v, v, v, v, v, v];
  // Gen 1 and 2: DVs (0 to 15) and Stat Exp. (0 to 65535 for each stat), no natures
  const IV_MAX = GB ? 15 : 31, EV_MAX = GB ? 65535 : 255, IVN = GB ? 'DV' : 'IV', EVN = GB ? 'Stat Exp.' : 'EV';
  const statsAt = (base, lv, iv, ev, nat, id) => (GB ? CALC.calcStatsGB(base, lv, iv, ev) : CALC.calcStats(base, lv, iv, ev, nat, id));
  // The HP DV is made of the last bits of the other four
  const hpDv = iv => (iv[1] & 1) << 3 | (iv[2] & 1) << 2 | (iv[5] & 1) << 1 | iv[3] & 1;
  const dvText = iv => (GEN1 ? [1, 2, 5, 3] : [1, 2, 5, 3]).map(k => `${k === 3 ? 'Spc' : STAT_ABBR[k]} ${iv[k]}`).join(' · ');
  // Forms and looks. Heartfelt Gold lists the looks of its Pokémon itself (D.looks) and names the form of a wild slot,
  // a trainer's Pokémon or an evolution by its key
  const COSMETIC = D.looks ? Object.assign({}, D.looks) : {
    201: 'abcdefghijklmnopqrstuvwxyz'.split('').concat(['exclamation', 'question']),
    351: ['sunny', 'rainy', 'snowy'],
    412: ['plant', 'sandy', 'trash'],
    421: ['overcast', 'sunshine'],
    422: ['west', 'east'],
    423: ['west', 'east'],
    493: TYPES.filter(t => t !== 'fairy')
  };
  const PLAIN = {};   // the first form and the first look have the plain picture
  if (D.looks) {
    MON.forEach(p => { if (p.forms) PLAIN[p.id + '-' + p.forms[0].key] = 1; });
    Object.keys(D.looks).forEach(id => { PLAIN[id + '-' + D.looks[id][0]] = 1; });
  }
  if (GB) delete COSMETIC[201];      // the pictures show one letter
  if (GEN5) {
    COSMETIC[585] = COSMETIC[586] = ['spring', 'summer', 'autumn', 'winter'];
    COSMETIC[649] = ['douse', 'shock', 'burn', 'chill'];
  }
  const cosmeticName = (id, k) => id === 201 ? (k === 'exclamation' ? '!' : k === 'question' ? '?' : k.toUpperCase()) : k === 'm' ? 'Male' : k === 'f' ? 'Female' : cap(k);
  // A form by its key: its place in p.forms (0: the first one, also for looks and unknown keys), and its full name
  const formIdx = (p, key) => (key && p.forms ? Math.max(0, p.forms.map(f => f.key).indexOf(key)) : 0);
  const formTitle = (p, i) => { const f = i && p.forms ? p.forms[i] : null; return !f ? p.name : f.name.indexOf(p.name) >= 0 ? f.name : p.name + ' ' + f.name; };
  // '' for the first form and for looks: what places, evolutions and held items go by
  const formKey = (p, key) => { const i = formIdx(p, key); return i ? p.forms[i].key : ''; };

  // Evolutions
  const EVO_FROM = {}, EVO_TO = {};
  D.evolutions.forEach(e => {
    (EVO_FROM[e.from] = EVO_FROM[e.from] || []).push(e);
    (EVO_TO[e.to] = EVO_TO[e.to] || []).push(e);
  });
  // The evolutions from and to one form. Without a form of its own (ff, tf) an evolution is that of the first form
  const evoFrom = (id, key) => (EVO_FROM[id] || []).filter(e => (e.ff || '') === (key || ''));
  const evoTo = (id, key) => (EVO_TO[id] || []).filter(e => (e.tf || '') === (key || ''));

  // Where each Pokémon can be found: FIND[id] = [{loc, areas: [{a, ai, r: {method: rate}}], sp: [special]}]
  // Heartfelt Gold: FIND['26:'] has the places of the first form alone and FIND['26:alola'] those of Alolan Raichu
  const FIND = {};
  const findOf = (p, i) => FIND[p.forms && HFG ? p.id + ':' + formKey(p, p.forms[i || 0].key) : p.id] || [];
  LOCS.forEach(l => {
    const per = {};
    const get = pid => {
      if (!per[pid]) { per[pid] = { loc: l, areas: [], sp: [] }; (FIND[pid] = FIND[pid] || []).push(per[pid]); }
      return per[pid];
    };
    // the entries a slot or event counts for: the Pokémon, and its form
    const both = (pid, key) => { const p = mon(pid); return HFG && p.forms ? [get(pid), get(pid + ':' + formKey(p, key))] : [get(pid)]; };
    const mons = [];
    l.areas.forEach((a, ai) => {
      a.t.forEach(t => {
        // Gen 3 and 5: a table of the other version is left out once the player picked theirs.
        // Rates are kept apart by method, version and seasons ("grass|b|sp,su").
        if (TABLES && !sideOk(t.v)) return;
        const key = TABLES ? [t.m, t.v || '', (t.z || []).join(',')].join('|') : t.m;
        t.s.forEach(sl => {
          both(sl[0], sl[4]).forEach(e => {
            let ar = null;
            e.areas.forEach(x => { if (x.ai === ai) ar = x; });
            if (!ar) { ar = { a: a, ai: ai, r: {}, lv: {}, c: {} }; e.areas.push(ar); }
            ar.r[key] = (ar.r[key] || 0) + sl[1];
            if (sl[5]) ar.c[key] = (ar.c[key] ? ar.c[key] + ' or ' : '') + sl[5];   // Safari Zone: the blocks it needs
            if (sl.length > 3) {   // Platinum, Gen 3 and Gen 5 slots carry their own levels
              const k = TABLES ? key : WALK.indexOf(t.m) >= 0 ? 'walk' : t.m, o = ar.lv[k];
              ar.lv[k] = o ? [Math.min(o[0], sl[2]), Math.max(o[1], sl[3])] : [sl[2], sl[3]];
            }
          });
          if (mons.indexOf(sl[0]) < 0) mons.push(sl[0]);
        });
      });
    });
    (l.specials || []).forEach(s => (TABLES && !sideOk(s.v) ? [] : s.mons).forEach(pid => {
      both(pid, s.form).forEach(e => e.sp.push(s));
      if (mons.indexOf(pid) < 0) mons.push(pid);
    }));
    l.mons = mons;
  });

  // Unique special events (one event can be listed under two places)
  const SPECIALS = [];
  (() => {
    const byKey = {};
    LOCS.forEach(l => (l.specials || []).forEach(s => {
      if (TABLES && !sideOk(s.v)) return;
      const k = s.kind + '|' + s.mons.join(',') + '|' + (s.notes || []).join('|');
      if (!byKey[k]) { byKey[k] = { s: s, locs: [] }; SPECIALS.push(byKey[k]); }
      byKey[k].locs.push(l);
    }));
  })();

  const SRC = {};
  MON.forEach(p => {
    const f = FIND[p.id] || [];
    const kinds = {};
    let wild = false;
    f.forEach(e => { if (e.areas.length) wild = true; e.sp.forEach(s => { kinds[s.kind] = true; }); });
    SRC[p.id] = { wild: wild, event: Object.keys(kinds).length > 0 };
  });
  // Story order of the first place a Pokémon (or its pre-evolution) can be obtained
  const ORDER = {};
  const srcOrder = (id, depth) => {
    if (ORDER[id] != null) return ORDER[id];
    const f = FIND[id];
    let o = 9999;
    if (f && f.length) o = f[0].loc.idx;
    else if (EVO_TO[id] && (depth || 0) < 5) o = srcOrder(EVO_TO[id][0].from, (depth || 0) + 1) + 0.01;
    ORDER[id] = o;
    return o;
  };
  MON.forEach(p => srcOrder(p.id));

  const ITEM_NAMES = Object.keys(D.items).sort((a, b) => b.length - a.length);
  const tmKey = k => (k.charAt(0) === 'H' ? 100 : 0) + parseInt(k.slice(2), 10);

  // Version (Complete / Classic) aware view of a Pokémon
  const isClassic = () => settings.ver === 'classic';
  function look(p, fi, ver) {
    const f = p.forms ? p.forms[fi || 0] : null;
    const c = (ver || settings.ver) === 'classic';
    const o = { types: p.types, abilities: p.abilities, stats: p.stats, levelup: p.levelup, form: f, ha: p.ha || '', tm: p.tm, tutor: p.tutor, kg: p.kg, gender: p.gender, catchRate: p.catchRate };
    if (f) {
      ['tm', 'tutor', 'kg', 'gender', 'catchRate'].forEach(k => { if (f[k] != null) o[k] = f[k]; });
      o.types = f.types || o.types; o.abilities = f.abilities || o.abilities;
      if (f.abilities) o.ha = f.ha || '';
      o.stats = f.stats || o.stats; o.levelup = f.levelup || o.levelup;
      if (c) {
        if (f.classicTypes) o.types = f.classicTypes;
        if (f.classicAbilities) o.abilities = f.classicAbilities;
        if (f.classicStats) o.stats = f.classicStats;
      }
    } else if (c && p.classic) {
      if (p.classic.types) o.types = p.classic.types;
      if (p.classic.abilities) o.abilities = p.classic.abilities;
      if (p.classic.stats) o.stats = p.classic.stats;
    }
    o.abilities = uniq(o.abilities);
    return o;
  }
  const hasClassic = p => !!(p.classic || (p.forms && p.forms.some(f => f.classicStats || f.classicAbilities || f.classicTypes)));

  // Sprites: Platinum's for the Gen 4 games, Black and White's for the Gen 5 games, Emerald's for the Gen 3 games.
  // FireRed and LeafGreen drew some Pokémon in another way (items3.js: SPR3F): those are in pokemon3/f
  // Ruby / Sapphire (SPR3R) have theirs in pokemon3/r, Diamond / Pearl and HeartGold / SoulSilver (items4.js: SPR4) in pokemon4
  const SPR_OF = { 1: 'img/pokemon1/rb/', 2: 'img/pokemon2/cr/', 3: 'img/pokemon3/', 4: 'img/pokemon/', 5: 'img/pokemon5/', ye: 'img/pokemon1/ye/', gs: 'img/pokemon2/g/' };
  const sprDirOf = g => SPR_OF[kinOf(g)] || SPR_OF[(GAMES[g] || {}).gen] || SPR_OF[4];
  const SPR_DIR = GS && settings.side === 's' ? 'img/pokemon2/s/' : sprDirOf(GAME);
  const TRAINER_DIR = B2 ? 'img/trainer5/b2w2/' : GEN5 ? 'img/trainer5/' : PT || RP ? 'img/trainer/' : `img/trainer${D.gen}/${LEG ? GAME : KIN}/`;
  const SPR_OWN = {}, SPR_OWN_DIR = FR ? 'img/pokemon3/f/' : RS ? 'img/pokemon3/r/' : YEL ? 'img/pokemon1/yel/' : `img/pokemon4/${KIN}/`;
  (FR ? window.SPR3F : RS ? window.SPR3R : LEG ? (window.SPRGB || {})[GAME] || [] : HFG ? [] : DP || HG ? (window.SPR4 || {})[KIN] : []).forEach(n => { SPR_OWN[n] = 1; });
  // Heartfelt Gold (items_hfg.js: SPR_HFG) is the other way round: most are its own, in pokemon4/hfg, and the listed ones are Platinum's
  const SPR_SAME = {};
  if (HFG) (window.SPR_HFG || []).forEach(n => { SPR_SAME[n] = 1; });
  const spr = (id, key) => {
    const n = pad3(id) + (key && !PLAIN[id + '-' + key] ? '-' + key : '');
    return `${HFG ? (SPR_SAME[n] ? SPR_DIR : SPR_OWN_DIR) : SPR_OWN[n] ? SPR_OWN_DIR : SPR_DIR}${n}.png`;
  };
  const formSprite = (p, f) => (!f || ((p.id === 479 || p.id === 172) && f.key === 'normal')) ? spr(p.id) : spr(p.id, f.key);
  // A wild slot's form ([species, %, lo, hi, form]): its own form, or a look such as Shellos's East Sea
  const slotKey = sl => {
    const p = mon(sl[0]), fi = sl[4] || 0;
    if (!fi || typeof fi === 'string') return fi || '';
    if (p.forms && p.forms[fi]) return p.forms[fi].key;
    return COSMETIC[p.id] && COSMETIC[p.id][fi] ? COSMETIC[p.id][fi] : '';
  };
  const slotImg = sl => { const k = slotKey(sl); return k ? spr(sl[0], k) : spr(sl[0]); };
  const slotName = sl => {
    const p = mon(sl[0]), k = HFG ? slotKey(sl) || (p.forms ? p.forms[0].key : '') : '';
    return k === 'm' ? p.name + ' ♂' : k === 'f' ? p.name + ' ♀' : formTitle(p, formIdx(p, k));
  };
  const typePill = (t, sm) => `<span class="type t-${t}${sm ? ' sm' : ''}">${t}</span>`;
  // The page of a Pokémon, of one of its forms or looks ('#/dex/26-alola')
  const dexHref = (id, key) => '#/dex/' + id + (key && !PLAIN[id + '-' + key] ? '-' + key : '');
  const monLink = (id, i) => `<a href="${dexHref(id, i ? mon(id).forms[i].key : '')}">${esc(formTitle(mon(id), i))}</a>`;
  const evoLink = (e, to) => { const id = to ? e.to : e.from; return monLink(id, formIdx(mon(id), to ? e.tf : e.ff)); };
  const locLink = l => `<a href="#/loc/${l.id}">${esc(l.name)}</a>`;
  const itemIcon = n => `<span class="mi"><img class="px" src="img/items/${n}.png" alt=""></span>`;

  function genderText(g) {
    if (g == null) return '';
    if (g < 0) return 'Genderless';
    if (g === 0) return '♂ 100%';
    if (g === 8) return '♀ 100%';
    const f = g / 8 * 100;
    return `♂ ${+(100 - f).toFixed(1)}% · ♀ ${+f.toFixed(1)}%`;
  }
  function statColor(s) {
    if (s < 50) return '#ef5350';
    if (s < 70) return '#ff9800';
    if (s < 90) return '#fdd835';
    if (s < 110) return '#9ccc65';
    if (s < 130) return '#43a047';
    return '#00acc1';
  }
  function locLevel(l) {
    if (l.walk) return lvText(l.walk);
    let lo = 999, hi = 0;
    l.areas.forEach(a => Object.keys(a.lv || {}).forEach(k => {
      const r = a.lv[k];
      if (r[0] < lo) lo = r[0];
      if (r[1] > hi) hi = r[1];
    }));
    return hi ? lvText([lo, hi]) : '';
  }

  // ---------------------------------------------------------------- shell & navigation
  const views = { dex: $('#v-dex'), loc: $('#v-loc'), boss: $('#v-boss'), team: $('#v-team'), calc: $('#v-calc'), more: $('#v-more'), detail: $('#v-detail') };
  const ROOTS = { dex: '#/dex', loc: '#/loc', map: '#/map', boss: '#/boss', team: '#/team', calc: '#/calc', more: '#/more' };
  const TABS = [['dex', 'Pokédex', 'dex'], ['loc', 'Places', 'pin'], ['map', 'Map', 'map'], ['boss', 'Trainers', 'trophy'], ['team', 'Runs', 'ball'], ['calc', 'Planner', 'calc'], ['more', 'More', 'more']];
  const freshStacks = () => {
    const s = {};
    Object.keys(ROOTS).forEach(k => { s[k] = [{ h: ROOTS[k], y: 0 }]; });
    return s;
  };
  let state = { tab: 'dex', stacks: freshStacks() };
  let shownView = null;
  let switching = false; // the files of the next game, run or version are loading
  const rendered = {};
  // Website on a big screen: its own layout (top bar, the list on the left, the page on the right).
  // Phones and the Android app keep the app layout.
  const wideNow = () => !ANDROID && window.innerWidth >= 1000;
  let WIDE = wideNow();
  const lscroll = {};
  let listClick = false; // the click being handled started in the list on the left
  let keyPane = 'l';     // where arrow keys go: 'l' moves through the list, 'r' scrolls the page

  const tabOf = h => /^#\/loc/.test(h) ? 'loc' : /^#\/map/.test(h) ? 'map' : /^#\/(boss|trainer)/.test(h) ? 'boss' : /^#\/team/.test(h) ? 'team'
    : /^#\/calc/.test(h) ? 'calc' : /^#\/more/.test(h) ? 'more' : 'dex';
  const stack = () => state.stacks[state.tab];
  const cur = () => { const s = stack(); return s[s.length - 1]; };

  function parse(h) {
    let m;
    if ((m = /^#\/(dex|loc|boss|team|calc|more)$/.exec(h))) return { root: m[1] };
    if ((m = /^#\/dex\/(\d+)(?:-([\w-]+))?$/.exec(h)) && +m[1] >= 1 && +m[1] <= MON.length) return { page: 'mon', id: +m[1], fk: m[2] || '' };
    if ((m = /^#\/loc\/([\w-]+)$/.exec(h)) && LOC[m[1]]) return { page: 'loc', id: m[1] };
    if ((m = /^#\/boss\/([\w-]+)$/.exec(h)) && BOSS[m[1]]) return { page: 'boss', id: m[1] };
    if ((m = /^#\/trainer\/([^/]+)$/.exec(h)) && TR[decodeURIComponent(m[1])]) return { page: 'trainer', id: decodeURIComponent(m[1]) };
    if ((m = /^#\/team\/([0-5])$/.exec(h)) && team[+m[1]]) return { page: 'edit', target: 'team', slot: +m[1] };
    if ((m = /^#\/team\/(box|dead)\/(\d+)$/.exec(h)) && RUN[m[1]][+m[2]]) return { page: 'edit', target: m[1], slot: +m[2] };
    if (h === '#/team/run') return { page: hasRun() ? 'run' : '', root: hasRun() ? '' : 'team' };
    if (h === '#/team/runs') return { root: 'team' };
    if ((m = /^#\/calc\/(me|opp)$/.exec(h)) && calcTarget(m[1])) return { page: 'edit', target: m[1] };
    if ((m = /^#\/more\/(items|tms|notes|events|backup|hack)$/.exec(h))) return { page: m[1] };
    if ((m = /^#\/map(?:\/([\w-]+))?(?:\/([\w@,-]+))?$/.exec(h)) && OW && (!m[1] || MAP_BY_ID[m[1]])) return mapRoute(m[1] || OW.id, m[2] || '');
    if (/^#\/map/.test(h)) return OW ? { page: 'map', id: OW.id, f: '' } : { page: 'nomap' };
    return { root: 'dex' };
  }

  // The last part of a map address: an item (12), a trainer (t12), a tile (@10,20) or a place, and for a place
  // which marks to show (route-201,tr)
  function mapRoute(id, f) {
    const k = /,(item|tr)$/.exec(f), t = /^t\d+$/.test(f);
    return { page: 'map', id: id, f: k ? f.slice(0, k.index) : f, mode: k ? k[1] : t ? 'tr' : /^\d+$/.test(f) ? 'item' : '' };
  }

  function saveScroll() { if (shownView) cur().y = shownView.scrollTop; }

  function go(h) {
    // Big screen: a link in the list replaces the page on the right instead of stacking up
    if (WIDE && listClick && state.tab !== 'calc' && !(h === ROOTS[tabOf(h)] && tabOf(h) !== state.tab)) {
      const s = stack();
      if (s.length === 2 && s[1].h === h) { shownView.scrollTop = 0; return; }
      state.stacks[state.tab] = h === s[0].h ? [s[0]] : [s[0], { h: h, y: 0 }];
      show();
      return;
    }
    if (h === cur().h) { shownView.scrollTop = 0; return; }
    // The map is a tab of its own: links to it and from it go to the other tab. from: where Back leads
    const t = tabOf(h);
    if (t !== state.tab && h === ROOTS[t]) { switchTab(t); return; }
    if (t !== state.tab && (t === 'map' || state.tab === 'map')) {
      saveScroll();
      state.stacks[t] = [{ h: ROOTS[t], y: 0 }, { h: h, y: 0, from: state.tab }];
      state.tab = t; state.ret = null;
      show();
      return;
    }
    saveScroll();
    stack().push({ h: h, y: 0 });
    show();
  }
  function replaceTop(h) {
    const s = stack(), old = cur();
    if (state.tab === 'map' && tabOf(h) === 'map') {
      // Another map from the list: on top of the overworld, which keeps its view
      if (s[0].h !== ROOTS.map) s[0] = { h: ROOTS.map, y: 0 };
      state.stacks.map = OW && h === '#/map/' + OW.id ? [s[0]] : [s[0], { h: h, y: 0 }];
      show();
      return;
    }
    s[s.length - 1] = { h: h, y: 0 };
    if (old.from) s[s.length - 1].from = old.from;
    show();
  }
  function back() {
    if (closeSheet()) return true;
    const s = stack();
    if (s.length > 1) {
      const e = s.pop();
      if (ROOTS[e.from]) state.tab = e.from;
      show();
      return true;
    }
    if (state.tab !== 'dex') {
      saveScroll();
      const ret = state.tab === 'calc' && ROOTS[state.ret] ? state.ret : null;
      state.ret = null;
      state.tab = ret || 'dex';
      show();
      return true;
    }
    return false;
  }
  function switchTab(t) {
    state.ret = null;
    if (t === state.tab) {
      const s = stack();
      if (s.length > 1) { state.stacks[t] = [s[0]]; show(); }
      else if (shownView) { shownView.scrollTop = 0; }
      return;
    }
    saveScroll();
    state.tab = t;
    show();
  }

  function show() {
    const e = cur();
    const r = parse(e.h);
    // The page is gone (the last Pokémon of a run, for example): one step back
    if (r.root && stack().length > 1 && e.h !== ROOTS[r.root]) { stack().pop(); show(); return; }
    if (WIDE) { showWide(e, r); return; }
    let v;
    if (r.root) {
      v = views[r.root];
      if (!rendered[r.root] || r.root === 'team' || r.root === 'calc') { RENDER_ROOT[r.root](); rendered[r.root] = true; }
    } else {
      v = views.detail;
      renderDetail(r, e);
    }
    Object.keys(views).forEach(k => { if (views[k] !== v) views[k].classList.remove('on', 'pane-l', 'pane-r', 'pane-f'); });
    v.classList.add('on');
    shownView = v;
    v.scrollTop = e.y || 0;
    updateBar(r);
    $$('#tabs a').forEach(a => a.classList.toggle('on', a.getAttribute('data-tab') === state.tab));
    try { history.replaceState(history.state, '', e.h); } catch (x) { /* ignore */ }
    store.set(gk('nav'), state);
  }

  // Big screen: the list of the tab stays on the left, the page (or a start page) is on the right
  function showWide(e, r) {
    const t = state.tab, lv = views[t];
    const old = $('.view.pane-l');
    if (old) lscroll[old.id] = old.scrollTop;
    Object.keys(views).forEach(k => views[k].classList.remove('on', 'pane-l', 'pane-r', 'pane-f'));
    let v = views.detail;
    if (t === 'calc') {
      if (r.root) { v = lv; RENDER_ROOT.calc(); rendered.calc = true; } else renderDetail(r, e);
      v.classList.add('on', 'pane-f');
    } else if (t === 'map') {
      v.classList.add('on', 'pane-f');
      renderDetail(r, e);
    } else {
      if (!rendered[t] || t === 'team') { RENDER_ROOT[t](); rendered[t] = true; }
      lv.classList.add('on', 'pane-l');
      if (lscroll[lv.id] != null) { lv.scrollTop = lscroll[lv.id]; lscroll[lv.id] = null; }
      renderDetail(r, e);
      v.classList.add('on', 'pane-r');
      markSel(lv);
    }
    shownView = v;
    v.scrollTop = e.y || 0;
    updateBar(r);
    $$('#tabs a').forEach(a => a.classList.toggle('on', a.getAttribute('data-tab') === state.tab));
    try { history.replaceState(history.state, '', e.h); } catch (x) { /* ignore */ }
    store.set(gk('nav'), state);
  }
  // Highlight the row of the open page in the list
  function markSel(lv) {
    $$('a.sel', lv).forEach(x => x.classList.remove('sel'));
    const s = stack();
    for (let i = s.length - 1; i > 0; i--) {
      const a = $$('a[href]', lv).filter(x => x.getAttribute('href') === s[i].h)[0];
      if (a) {
        a.classList.add('sel');
        const pr = lv.getBoundingClientRect(), ar = a.getBoundingClientRect();
        if (ar.height && (ar.top < pr.top + 70 || ar.bottom > pr.bottom)) a.scrollIntoView({ block: 'center' });
        return;
      }
    }
  }
  // The list on the left is drawn again after a change on the page (caught, encounter, team)
  function refreshList() {
    if (!WIDE || !RENDER_ROOT[state.tab] || state.tab === 'calc' || rendered[state.tab]) return;
    const lv = views[state.tab], y = lv.scrollTop;
    RENDER_ROOT[state.tab](); rendered[state.tab] = true;
    lv.scrollTop = y;
    markSel(lv);
  }
  function setWide(w) {
    WIDE = w;
    document.body.classList.toggle('web', w);
    const tabs = $('#tabs');
    if (w) $('#top-nav').appendChild(tabs); else document.body.insertBefore(tabs, $('#scrim'));
    if (w) document.body.classList.remove('kb');
    Object.keys(rendered).forEach(k => { rendered[k] = false; });
    topKey = '';
    show();
  }
  // Start pages on the right while no page is open
  function startPage(t) {
    if (t === 'team') return renderRun();
    if (t === 'more') return `<div class="wnarrow"><div class="card"><div class="prose">${ABOUT}</div></div>` +
      `<div class="version">${esc(DATA_LINE)} · app version ${APP_VERSION}</div></div>`;
    const tip = (k, txt) => `<span class="kt"><kbd>${k}</kbd>${txt}</span>`;
    let h = '<div class="ph">';
    if (t === 'dex') {
      h += `<div class="ph-ic">${ICON.dex}</div><h2>Pick a Pokémon</h2><p>Choose one in the list to see where to find it, how it evolves, its stats and its moves.</p>` +
        `<div class="ph-prog"><div><b>${caught.size}</b> of ${MON.length} caught</div><div class="progress"><i style="width:${(caught.size / MON.length * 100).toFixed(1)}%"></i></div></div>`;
      if (team.length) {
        h += `<div class="ph-sub">${esc(RUN.name)}</div><div class="ph-team">` + team.map(m =>
          `<a href="${monHref(m)}"><img class="px" src="${monImg(m)}" alt=""><span>${esc(monName(m))}</span><small>Lv. ${m.lv}</small></a>`).join('') + '</div>';
      }
    } else if (t === 'loc') {
      h += `<div class="ph-ic">${ICON.pin}</div><h2>Pick a place</h2><p>The places are listed in story order. Each one shows its wild Pokémon by method and time of day, gifts and its trainers.</p>`;
      if (NUZ) {
        const n = nextOpenPlace(), k = Object.keys(RUN.enc).length;
        h += `<p><b>${esc(RUN.name)}</b>: ${k} encounter${k === 1 ? '' : 's'} logged. Tap a Pokémon on a place page to log the encounter there.</p>` +
          (n ? `<a class="btn primary" href="#/loc/${n.id}">${ICON.pin}<span>Next open place: ${esc(n.name)}</span></a>` : '');
      }
    } else if (t === 'boss') {
      h += `<div class="ph-ic">${ICON.trophy}</div><h2>Pick a trainer</h2><p>Boss pages show every team the boss can use. Tap a Pokémon on a trainer’s page to plan against it.</p>`;
    }
    h += `<div class="kb-tips">${tip('/', 'search the list')}${tip('↑ ↓', 'next or previous in the list')}${tip('← →', 'next or previous Pokémon')}${tip('Esc', 'back')}</div></div>`;
    return h;
  }
  const START_BAR = { dex: ['Pokédex', 'Pick a Pokémon in the list'], loc: ['Places', 'Pick a place in the list'], boss: ['Trainers', 'Pick a trainer in the list'] };
  // Top bar: brand, tabs, game, active run, theme
  let topKey = '';
  function updateTop() {
    const dark = document.documentElement.classList.contains('dark');
    const key = [GAME, hasRun() ? RUN.name : '', RUN.kind, dark].join('|');
    if (key === topKey) return;
    topKey = key;
    $('#brand').innerHTML = `<img src="img/icon-192.png" alt=""><span>${esc(APP_TITLE)}</span>`;
    $('#brand').setAttribute('aria-label', APP_TITLE);
    $('#ctl').innerHTML =
      `<button type="button" class="gsel" data-games="1" title="Change the game" aria-label="Game: ${esc(GAME_NAME)}. Change">${gameIcon(GAME)}<span>${esc(gameName(GAME))}</span>${ICON.down}</button>` +
      (hasRun() ? `<button type="button" class="runchip${NUZ ? ' nuz' : ''}" data-runs="1" title="The run you play">${NUZ ? ICON.skull : ICON.ball}<span><small>${RUN_KIND[RUN.kind]}</small>${esc(RUN.name)}</span></button>` : '') +
      `<button type="button" class="icon-btn" data-theme="1" title="${dark ? 'Light theme' : 'Dark theme'}" aria-label="${dark ? 'Light theme' : 'Dark theme'}">${dark ? ICON.sun : ICON.moon}</button>`;
    fitTop();
  }
  // The top bar has to fit in one line. When it does not, it makes room step by step: first the brand shows only
  // its icon, then the game button shows only its badge, then the tabs show only their icons.
  const TOP_FIT = ['t1', 't2', 't3'];
  function fitTop() {
    if (!WIDE) return;
    const top = $('#top'), tabs = $('#tabs'), ctl = $('#ctl');
    const over = () => tabs.lastElementChild && tabs.lastElementChild.getBoundingClientRect().right > ctl.getBoundingClientRect().left - 8;
    TOP_FIT.forEach(c => top.classList.remove(c));
    for (let i = 0; i < TOP_FIT.length && over(); i++) top.classList.add(TOP_FIT[i]);
    const icons = top.classList.contains('t3');
    tabs.querySelectorAll('a').forEach(a => {
      const w = a.querySelector('.tw');
      if (icons && w) a.title = w.textContent; else a.removeAttribute('title');
    });
  }
  function barText(t, sub) { return esc(t) + (sub ? `<span class="sub">${esc(sub)}</span>` : ''); }

  function updateBar(r) {
    $('#back').hidden = stack().length <= 1;
    if (WIDE) {
      updateTop();
      document.body.classList.toggle('full', state.tab === 'calc' || state.tab === 'map');
      if (RENDER_ROOT[state.tab] && state.tab !== 'calc') {
        const lt = barInfo({ root: state.tab });
        $('#lhead').innerHTML = barText(state.tab === 'dex' ? 'Pokédex' : lt[0], lt[1]);
      }
      if (r.root && START_BAR[r.root]) { $('#title').innerHTML = barText(START_BAR[r.root][0], START_BAR[r.root][1]); $('#bar-actions').innerHTML = ''; return; }
      if (r.root === 'team') { $('#title').innerHTML = barText(hasRun() ? RUN.name : 'Runs', GAME_NAME); $('#bar-actions').innerHTML = ''; return; }
      else if (r.root === 'more') { $('#title').innerHTML = barText('About', GAME_NAME); $('#bar-actions').innerHTML = ''; return; }
    }
    const b = barInfo(r);
    $('#title').innerHTML = barText(b[0], b[1]);
    $('#bar-actions').innerHTML = b[2];
  }
  function barInfo(r) {
    let t = APP_TITLE, sub = '', actions = '';
    const ver = RP ? ` · ${isClassic() ? 'Classic' : 'Complete'} version` : settings.side ? ` · ${VER_LABEL[settings.side]}` : '';
    if (r.root === 'dex') sub = (WIDE ? `${MON.length} Pokémon` : gameName(GAME)) + ` · ${caught.size} caught` + ver;
    else if (r.root === 'loc') { t = 'Places'; sub = NUZ ? `${RUN.name} · ${Object.keys(RUN.enc).length} encounters` : GAME_NAME + ' · in story order'; }
    else if (r.root === 'boss') { t = 'Trainers'; sub = trF.seg === 'all' ? `${TRAINERS.length} battles · ${GAME_NAME}` : `${BOSSES.length} boss battles` + ver; }
    else if (r.root === 'team') { t = 'Runs'; sub = runs.length ? `${runs.length} run${runs.length === 1 ? '' : 's'}, last played first` : 'Your playthroughs and their teams'; }
    else if (r.page === 'run') { t = RUN.name; sub = GAME_NAME; }
    else if (r.page === 'backup') { t = 'Backup'; sub = 'Move your runs to another device'; }
    else if (r.root === 'calc') { t = 'Battle planner'; sub = GAME_NAME + ` · Gen ${RULES} damage rules`; }
    else if (r.root === 'more') { t = 'More'; sub = GAME_NAME; }
    else if (r.page === 'mon') {
      const p = mon(r.id);
      t = p.name; sub = '#' + pad3(p.id) + (BASE ? '' : ' · ' + GI.short);
      actions = (r.id > 1 ? `<button type="button" class="icon-btn" data-go="#/dex/${r.id - 1}" aria-label="Previous Pokémon">${ICON.prev}</button>` : '') +
        (r.id < MON.length ? `<button type="button" class="icon-btn" data-go="#/dex/${r.id + 1}" aria-label="Next Pokémon">${ICON.chev}</button>` : '');
    } else if (r.page === 'loc') { const l = LOC[r.id]; t = l.name; sub = LOC_KIND[l.kind].one; }
    else if (r.page === 'boss') { const b = BOSS[r.id], bm = BOSS_MATE[r.id]; t = bm ? (bm.first ? `${bossName(b)} & ${bossName(bm.b)}` : `${bossName(bm.b)} & ${bossName(b)}`) : bossName(b); sub = (b.cat === 'master' ? b.full : b.tag) + ' · ' + b.place; }
    else if (r.page === 'trainer') { const tr = TR[r.id]; t = pairName(pairOf(tr)); sub = trPlace(tr) + (tr.r ? ' · ' + tr.r : ''); }
    else if (r.page === 'edit') {
      const g = editTarget(r);
      t = g ? g.title : 'Edit'; sub = g ? g.sub : '';
    }
    else if (r.page === 'map') {
      const m = MAP_BY_ID[r.id], tr = trMode(mapModeOf(m, r));
      t = m === OW ? REGION : m.name; sub = `${viewCount(markCount(m, tr), tr)} · ${GAME_NAME}`;
    }
    else if (r.page === 'nomap') { t = 'Map'; sub = GAME_NAME; }
    else if (r.page === 'items') t = 'Item locations';
    else if (r.page === 'tms') t = 'TMs & HMs';
    else if (r.page === 'notes') t = 'Game notes';
    else if (r.page === 'hack') { t = ORIG ? 'Hack changes' : 'Game notes'; sub = ORIG ? 'Only what the hack itself changed' : ''; }
    else if (r.page === 'events') { t = 'Gifts & events'; sub = 'Gifts, legendaries, trades'; }
    // On the phone every page has the game button at the top right
    if (!WIDE) actions += `<button type="button" class="gbtn" data-games="1" aria-label="Game: ${esc(GAME_NAME)}. Change">${gameIcon(GAME)}${stack().length > 1 ? '' : ICON.down}</button>`;
    return [t, sub, actions];
  }

  // ---------------------------------------------------------------- another game, run or version, without loading the page again
  // Where the app is now, for the start of the next one
  function carryState() {
    const names = {};
    saveScroll();
    Object.keys(ROOTS).forEach(k => state.stacks[k].forEach(e => {
      const r = parse(e.h);
      if (['loc', 'boss', 'trainer'].indexOf(r.page) >= 0) names[e.h] = barInfo(r)[0];
    }));
    return { game: GAME, run: hasRun() ? RUN.id : '', state: state, names: names, dexQ: dexQ, mapQ: MV.q, mapv: MAPD ? MAPD.v : '', night: sysNight };
  }
  // The same places in the app for this game: a Pokémon by its number, the map of the same region, a town or trainer
  // of the same name. What this game does not have is left out, so its tab shows the list.
  function carriedNav(c, hash) {
    const near = GAMES[c.game].region === GI.region, st = freshStacks();
    const keep = e => {
      const r = parse(e.h), o = { h: e.h, y: e.y };
      if (e.from) o.from = e.from;
      if (r.root) return null;
      if (r.page === 'run') return o;
      if (r.page === 'edit') return c.game === GAME && c.run && c.run === RUN.id ? o : null;
      if (r.page === 'map') {
        if (!near) return null;
        if (c.mapv === MAPD.v) { o.mv = e.mv; if (/\/t?\d+$/.test(o.h)) o.h = o.h.replace(/\/t?\d+$/, ''); }
        return o;
      }
      if (c.names[e.h] != null && !(near && barInfo(r)[0] === c.names[e.h])) return null;
      if (c.game === GAME) return Object.assign({}, e);
      if (e.mtab) o.mtab = e.mtab;
      return o;
    };
    Object.keys(ROOTS).forEach(k => {
      const old = c.state.stacks[k] || [];
      if (old[0] && old[0].h === ROOTS[k]) {
        if (c.game === GAME) st[k][0].y = old[0].y;
        if (k === 'map' && near && MAPD && c.mapv === MAPD.v) st.map[0].mv = old[0].mv;
      }
      for (let i = old[0] && old[0].h === ROOTS[k] ? 1 : 0; i < old.length; i++) {
        const e = keep(old[i]);
        if (!e) break;
        st[k].push(e);
      }
    });
    state = { tab: ROOTS[c.state.tab] ? c.state.tab : 'dex', stacks: st, ret: c.state.ret };
    if (hash) {
      state.tab = tabOf(hash);
      state.stacks[state.tab] = hash === ROOTS[state.tab] ? [{ h: hash, y: 0 }] : [{ h: ROOTS[state.tab], y: 0 }, { h: hash, y: 0 }];
    }
  }
  function switchTo(g, o) {
    if (switching || !GAMES[g]) return;
    switching = true;
    closeSheet();
    const slow = setTimeout(() => document.body.classList.add('busy'), 150);
    const end = () => { clearTimeout(slow); document.body.classList.remove('busy'); };
    window.RPLOAD(g, () => {
      end();
      const all = store.get('settings', {}) || {};
      all.game = g;
      store.set('settings', all);
      store.set('recent', [g, GAME].concat(store.get('recent', []) || []).filter((x, i, l) => l.indexOf(x) === i).slice(0, 8));
      const boot = Object.assign({ carry: carryState() }, o || {});
      unmount();
      if (g !== GAME) window[GI.global] = null; // its memory; the files run again when it comes back
      window.RPDEX_GAME = g;
      window.RPAPP(boot);
    }, () => {
      end();
      switching = false;
      toast(`${GAMES[g].name} could not be loaded. Are you offline?`);
    });
  }
  // Take this start of the app off the page
  function unmount() {
    gone = true;
    STOP.splice(0).forEach(f => f());
    if (MV.cv) mapUnmount();
    clearTimeout(toastTimer);
    $('#toast').hidden = true; $('#toast').classList.remove('on');
    sheet.onclick = null; sheet.oninput = null;
    sheet.hidden = scrim.hidden = true;
    sheet.classList.remove('on'); scrim.classList.remove('on');
    sheet.innerHTML = '';
    Object.keys(views).forEach(k => { views[k].innerHTML = ''; views[k].className = 'view'; });
    const f = $('#save-file');
    if (f) f.remove();
  }

  // ---------------------------------------------------------------- bottom sheet & toast
  const sheet = $('#sheet'), scrim = $('#scrim');
  let sheetOpen = false, sheetRender = null;
  function openSheet(render, onClick) {
    sheetRender = render;
    sheet.innerHTML = '<div class="grab"></div>' + render();
    sheet.onclick = onClick;
    sheet.oninput = null;
    sheet.hidden = false; scrim.hidden = false;
    void sheet.offsetHeight;
    sheet.classList.add('on'); scrim.classList.add('on');
    sheetOpen = true;
  }
  function refreshSheet() { if (sheetOpen && sheetRender) sheet.innerHTML = '<div class="grab"></div>' + sheetRender(); }
  function closeSheet() {
    if (!sheetOpen) return false;
    sheetOpen = false;
    sheet.classList.remove('on'); scrim.classList.remove('on');
    setTimeout(() => { if (!sheetOpen && !gone) { sheet.hidden = true; scrim.hidden = true; sheet.innerHTML = ''; } }, 220);
    return true;
  }
  let toastTimer = 0;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.hidden = false;
    void t.offsetHeight;
    t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.classList.remove('on'); toastTimer = setTimeout(() => { t.hidden = true; }, 250); }, 2200);
  }

  // ---------------------------------------------------------------- Pokédex list
  const dexF = Object.assign({ types: [], gens: [], src: 'all', caught: 'all', sort: 'num', chg: 'all', org: 'all' }, store.get(gk('dexf'), {}));
  if (!BASE) dexF.chg = 'all';
  dexF.types = (dexF.types || []).filter(t => TYPES.indexOf(t) >= 0);
  if (!Array.isArray(dexF.types)) dexF.types = [];
  // The generation a Pokémon first appeared in
  const GENS = [[1, 151, 'Kanto'], [2, 251, 'Johto'], [3, 386, 'Hoenn'], [4, 493, 'Sinnoh'], [5, 649, 'Unova'], [6, 721, 'Kalos'], [7, 809, 'Alola'], [8, 905, 'Galar'], [9, 1025, 'Paldea']];
  const genOf = id => (GENS.filter(g => id <= g[1])[0] || GENS[GENS.length - 1])[0];
  const DEX_GENS = GENS.filter(g => MON.some(p => genOf(p.id) === g[0]));
  dexF.gens = (Array.isArray(dexF.gens) ? dexF.gens : []).filter(n => DEX_GENS.length > 1 && DEX_GENS.some(g => g[0] === n));
  let dexQ = '', dexRows = null, dexCount = MON.length;
  const SRC_LABEL = { wild: 'Found in the wild', event: 'Gifts & events', evo: 'Evolution only' };
  const SORT_LABEL = { name: 'Sorted by name', loc: 'Sorted by where found first' };
  const ORG_LABEL = { H: 'Only in this hack', N: 'From newer generations' };
  const CHG_LABEL = { any: 'Changed in ' + HACK_TAG, type: 'Type changed', stats: 'Stats changed', ab: 'Abilities changed', evo: 'Evolution changed', moves: 'Learns new moves' };

  // Rate keys of FIND in Gen 3 and 5: "method|version|seasons"
  const rateKey = k => { const x = k.split('|'); return { m: x[0], v: x[1] || '', z: x[2] ? x[2].split(',') : null }; };
  const methodRank = m => { const i = METHOD_ORDER.indexOf(m); return i < 0 ? 99 : i; };
  function methodLabel(areas) {
    if (TABLES) {
      const ms = {};
      areas.forEach(x => Object.keys(x.r).forEach(k => { ms[rateKey(k).m] = 1; }));
      const m = METHOD_ORDER.filter(k => ms[k])[0];
      if (!m) return 'Wild';
      if (!TIMED) return METHOD[m][0];
      const zs = {};
      areas.forEach(x => Object.keys(x.r).forEach(k => { const o = rateKey(k); if (o.m === m) (o.z || TIMES).forEach(z => { zs[z] = 1; }); }));
      const z = TIMES.filter(k => zs[k]);
      return METHOD[m][0] + (z.length < 3 ? ` (${z.map(k => zName(k).toLowerCase()).join(', ')})` : '');
    }
    const r = {};
    areas.forEach(x => Object.keys(x.r).forEach(m => { r[m] = (r[m] || 0) + x.r[m]; }));
    const per = WALK.filter(m => r[m]);
    if (per.length === 3) return 'Walking';
    if (per.length) return 'Walking (' + per.map(m => PERIOD[m].toLowerCase()).join(', ') + ')';
    if (r.surf) return 'Surfing';
    if (r.honey) return 'Honey Tree';
    if (r.radar) return 'Poké Radar';
    for (const m of RODS) if (r[m]) return ROD_NAME[m];
    if (r.swarm != null) return 'Swarm';
    const g = DUAL.filter(m => r[m] != null);
    if (g.length) return 'Dual-slot (' + g.map(m => DUAL_NAME[m]).join(', ') + ')';
    for (const m of Object.keys(DAILY)) if (r[m] != null) return DAILY[m][0];
    return 'Wild';
  }
  function hintFor(p) {
    const fi = HFG && p.forms ? [0].concat(p.forms.map((x, i) => i)).filter(i => findOf(p, i).length)[0] || 0 : 0;
    const pre = evoTo(p.id)[0] || (EVO_TO[p.id] || [])[0], f = fi && pre ? [] : findOf(p, fi);
    if (f && f.length) {
      const e = f[0];
      const how = e.areas.length ? methodLabel(e.areas) : KIND[e.sp[0].kind].label;
      return `<b>${esc(e.loc.name)}</b> · ${esc(how)}${fi ? ' · ' + esc(formTitle(p, fi)) : ''}${f.length > 1 ? ` <span class="plus">+${f.length - 1} more</span>` : ''}`;
    }
    return pre ? `Evolve ${esc(formTitle(mon(pre.from), formIdx(mon(pre.from), pre.ff)))}` : 'Not obtainable';
  }
  function dexRow(p) {
    const lk = look(p);
    return `<a class="row" href="#/dex/${p.id}" data-id="${p.id}">` +
      `<img class="spr px" loading="lazy" src="${spr(p.id)}" alt="">` +
      (caught.has(p.id) ? `<span class="caught-mark" title="Caught">${ICON.check}</span>` : '') +
      `<div class="mid"><div class="nm"><span class="no">#${pad3(p.id)}</span>${esc(p.name)}</div><div class="hint">${hintFor(p)}</div></div>` +
      `<div class="right types">${lk.types.map(t => typePill(t, true)).join('')}</div></a>`;
  }
  function searchBox(id, placeholder, value) {
    return `<label class="search">${ICON.search}<input id="${id}" type="search" enterkeyhint="search" placeholder="${esc(placeholder)}" value="${esc(value || '')}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">` +
      `<button type="button" class="icon-btn clear" data-clear="${id}" aria-label="Clear search"${value ? '' : ' hidden'}>${ICON.close}</button></label>`;
  }
  function renderDexRoot() {
    const v = views.dex;
    v.innerHTML =
      `<div class="search-wrap">${searchBox('dex-q', 'Search name, number or type', dexQ)}` +
      `<button type="button" class="filter-btn" id="dex-filter" aria-label="Filter and sort">${ICON.tune}<span class="dot" hidden></span></button></div>` +
      '<div class="chips active" id="dex-active"></div>' +
      '<div class="count" id="dex-count"></div>' +
      `<div class="list" id="dex-list">${MON.map(dexRow).join('')}</div>` +
      '<div class="empty" id="dex-empty" hidden>No Pokémon match.<br><button type="button" class="linkbtn" id="dex-reset">Clear search and filters</button></div>';
    dexRows = {};
    $$('#dex-list .row', v).forEach(el => { dexRows[el.getAttribute('data-id')] = el; });
    const q = $('#dex-q', v);
    q.addEventListener('input', () => { dexQ = q.value; applyDex(); });
    q.addEventListener('keydown', ev => { if (ev.key === 'Enter') q.blur(); });
    $('#dex-filter', v).addEventListener('click', openDexFilter);
    $('#dex-reset', v).addEventListener('click', () => { dexQ = ''; q.value = ''; resetDexFilters(); });
    $('#dex-active', v).addEventListener('click', ev => {
      const b = ev.target.closest('[data-rm]');
      if (b) removeDexFilter(b.getAttribute('data-rm'));
    });
    applyDex();
  }
  function passFilters(p) {
    const lk = look(p);
    if (dexF.types.length && !dexF.types.every(t => lk.types.indexOf(t) >= 0)) return false;
    if (dexF.gens.length && dexF.gens.indexOf(genOf(p.id)) < 0) return false;
    const s = SRC[p.id];
    if (dexF.src === 'wild' && !s.wild) return false;
    if (dexF.src === 'event' && !s.event) return false;
    if (dexF.src === 'evo' && (s.wild || s.event)) return false;
    if (dexF.caught === 'yes' && !caught.has(p.id)) return false;
    if (dexF.caught === 'no' && caught.has(p.id)) return false;
    if (SPLIT) return (dexF.chg === 'all' && dexF.org === 'all') || chgFits(p, dexF.chg, dexF.org);
    if (dexF.chg !== 'all' && CHG_LABEL[dexF.chg] && !rpChanged(p, dexF.chg)) return false;
    return true;
  }
  function applyDex() {
    if (!dexRows) return;
    const raw = dexQ.trim().toLowerCase().replace(/^#/, '');
    const q = norm(raw);
    const isNum = /^\d+$/.test(raw);
    const typeQ = TYPES.indexOf(q) >= 0 ? q : null;
    const res = MON.filter(p => {
      if (!passFilters(p)) return false;
      if (!q) return true;
      if (isNum) return raw.charAt(0) === '0' ? pad3(p.id).indexOf(raw) === 0 : String(p.id).indexOf(raw) === 0;
      return norm(p.name).indexOf(q) >= 0 || (typeQ && look(p).types.indexOf(typeQ) >= 0);
    });
    if (dexF.sort === 'name') res.sort((a, b) => a.name.localeCompare(b.name));
    else if (dexF.sort === 'loc') res.sort((a, b) => (ORDER[a.id] - ORDER[b.id]) || (a.id - b.id));
    if (q && !isNum) {
      // names that start with the search text come first
      const rank = p => norm(p.name).indexOf(q) === 0 ? 0 : 1;
      res.sort((a, b) => rank(a) - rank(b));
    }
    const list = $('#dex-list');
    const frag = document.createDocumentFragment();
    const shown = {};
    res.forEach(p => { const el = dexRows[p.id]; el.hidden = false; shown[p.id] = 1; frag.appendChild(el); });
    MON.forEach(p => { if (!shown[p.id]) { const el = dexRows[p.id]; el.hidden = true; frag.appendChild(el); } });
    list.appendChild(frag);
    dexCount = res.length;

    const chips = [];
    dexF.types.forEach(t => chips.push(['type:' + t, 'Type: ' + cap(t)]));
    dexF.gens.forEach(n => chips.push(['gen:' + n, 'Generation ' + n]));
    if (dexF.src !== 'all') chips.push(['src', SRC_LABEL[dexF.src]]);
    if (dexF.caught !== 'all') chips.push(['caught', dexF.caught === 'yes' ? 'Caught' : 'Not caught yet']);
    if (dexF.chg !== 'all' && CHG_LABEL[dexF.chg]) chips.push(['chg', CHG_LABEL[dexF.chg]]);
    if (SPLIT && dexF.org !== 'all') chips.push(['org', ORG_LABEL[dexF.org]]);
    if (dexF.sort !== 'num') chips.push(['sort', SORT_LABEL[dexF.sort]]);
    $('#dex-active').innerHTML = chips.map(c => `<button type="button" class="chip on" data-rm="${c[0]}">${esc(c[1])}<span class="x">✕</span></button>`).join('');
    $('#dex-filter .dot').hidden = chips.length === 0;
    $('#dex-count').textContent = (res.length === MON.length && !q) ? `${MON.length} Pokémon` : `${res.length} of ${MON.length} Pokémon`;
    $('#dex-empty').hidden = res.length > 0;
    $('[data-clear="dex-q"]').hidden = !dexQ;
    store.set(gk('dexf'), dexF);
    refreshSheet();
  }
  function removeDexFilter(k) {
    if (k.indexOf('type:') === 0) dexF.types = dexF.types.filter(t => 'type:' + t !== k);
    else if (k.indexOf('gen:') === 0) dexF.gens = dexF.gens.filter(n => 'gen:' + n !== k);
    else if (k === 'src') dexF.src = 'all';
    else if (k === 'caught') dexF.caught = 'all';
    else if (k === 'sort') dexF.sort = 'num';
    else if (k === 'chg') dexF.chg = 'all';
    else if (k === 'org') dexF.org = 'all';
    applyDex();
  }
  function resetDexFilters() {
    dexF.types = []; dexF.gens = []; dexF.src = 'all'; dexF.caught = 'all'; dexF.sort = 'num'; dexF.chg = 'all'; dexF.org = 'all';
    applyDex();
  }
  function openDexFilter() {
    const opt = (k, v, label) => `<button type="button" class="chip${dexF[k] === v ? ' on' : ''}" data-k="${k}" data-v="${v}">${label}</button>`;
    openSheet(() =>
      '<h3>Type <small>pick up to two</small></h3>' +
      `<div class="typegrid">${TYPES.map(t => `<button type="button" class="t-${t}${dexF.types.indexOf(t) >= 0 ? ' on' : ''}" data-type="${t}">${t}</button>`).join('')}</div>` +
      (DEX_GENS.length < 2 ? '' : `<h3>Generation <small>pick any</small></h3><div class="opts">` +
        `<button type="button" class="chip${dexF.gens.length ? '' : ' on'}" data-gen="0">All</button>` +
        DEX_GENS.map(g => `<button type="button" class="chip${dexF.gens.indexOf(g[0]) >= 0 ? ' on' : ''}" data-gen="${g[0]}">${g[0]} · ${g[2]}</button>`).join('') + '</div>') +
      `<h3>How to get it</h3><div class="opts">${opt('src', 'all', 'All')}${opt('src', 'wild', 'In the wild')}${opt('src', 'event', 'Gifts & events')}${opt('src', 'evo', 'Evolution only')}</div>` +
      `<h3>Caught</h3><div class="opts">${opt('caught', 'all', 'All')}${opt('caught', 'yes', 'Caught')}${opt('caught', 'no', 'Not caught yet')}</div>` +
      (!BASE ? '' : `<h3>Changed in ${esc(GAME_NAME)}</h3><div class="opts">${opt('chg', 'all', 'All')}${opt('chg', 'any', 'Any change')}${opt('chg', 'type', 'Type')}${opt('chg', 'stats', 'Base stats')}${opt('chg', 'ab', 'Abilities')}${opt('chg', 'evo', 'Evolution')}${opt('chg', 'moves', SPLIT ? 'Moves' : 'New moves')}</div>`) +
      (!SPLIT ? '' : `<h3>Where the change comes from</h3><div class="opts">${opt('org', 'all', 'Anywhere')}${opt('org', 'H', 'Only this hack')}${opt('org', 'N', 'Newer generations')}</div>`) +
      `<h3>Sort by</h3><div class="opts">${opt('sort', 'num', 'Number')}${opt('sort', 'name', 'Name')}${opt('sort', 'loc', 'Where found first')}</div>` +
      `<div class="actions"><button type="button" class="btn" data-act="reset">Reset</button><button type="button" class="btn primary" data-act="done">Show ${dexCount} Pokémon</button></div>`,
      ev => {
        const t = ev.target.closest('[data-type]'), o = ev.target.closest('[data-k]'), a = ev.target.closest('[data-act]'), g = ev.target.closest('[data-gen]');
        if (g) {
          const n = +g.getAttribute('data-gen');
          dexF.gens = !n ? [] : dexF.gens.indexOf(n) >= 0 ? dexF.gens.filter(x => x !== n) : dexF.gens.concat(n).sort();
          applyDex();
        } else if (t) {
          const ty = t.getAttribute('data-type');
          const i = dexF.types.indexOf(ty);
          if (i >= 0) dexF.types.splice(i, 1);
          else { dexF.types.push(ty); if (dexF.types.length > 2) dexF.types.shift(); }
          applyDex();
        } else if (o) {
          dexF[o.getAttribute('data-k')] = o.getAttribute('data-v');
          applyDex();
        } else if (a) {
          if (a.getAttribute('data-act') === 'reset') resetDexFilters();
          else closeSheet();
        }
      });
  }

  // ---------------------------------------------------------------- Locations list
  const locF = { q: '', kind: 'all', open: false };
  function locRow(l, hits) {
    const mons = hits.length ? hits.concat(l.mons.filter(id => hits.indexOf(id) < 0)) : l.mons;
    const shownM = mons.slice(0, 7), more = mons.length - shownM.length;
    const got = l.mons.filter(id => caught.has(id)).length;
    const nt = (TR_BY_LOC[l.id] || []).length;
    const sub = [LOC_KIND[l.kind].one, locLevel(l), nt ? `${nt} trainer${nt === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · ');
    return `<a class="row loc-row" href="#/loc/${l.id}"><span class="ic">${ICON[LOC_KIND[l.kind].icon]}</span>` +
      `<div class="mid"><div class="nm">${esc(l.name)}</div><div class="sub">${esc(sub)}</div>` +
      (mons.length ? `<div class="minis">${shownM.map(id => `<img class="px${hits.indexOf(id) >= 0 ? ' match' : ''}" loading="lazy" src="${spr(id)}" alt="">`).join('')}${more > 0 ? `<span class="more">+${more}</span>` : ''}</div>` : '') +
      '</div>' +
      (NUZ ? (hasWild(l) || encKeys(l.id).length ? `<div class="right">${encBadge(l.id) || '<span class="enc-open">Open</span>'}</div>` : '')
        : caught.size && l.mons.length ? `<div class="right"><span class="got${got === l.mons.length ? ' all' : ''}">${ICON.check}${got}/${l.mons.length}</span></div>` : '') +
      '</a>';
  }
  function renderLocRoot() {
    const v = views.loc;
    const kinds = [['all', 'All']].concat(Object.keys(LOC_KIND).map(k => [k, LOC_KIND[k].label]));
    v.innerHTML = `<div class="search-wrap">${searchBox('loc-q', 'Search a place or a Pokémon', locF.q)}</div>` +
      `<div class="chips" id="loc-kinds">${NUZ ? `<button type="button" class="chip nz${locF.open ? ' on' : ''}" data-open="1">${ICON.skull}No encounter yet</button>` : ''}` +
      `${kinds.map(k => `<button type="button" class="chip${locF.kind === k[0] ? ' on' : ''}" data-kind="${k[0]}">${esc(k[1])}</button>`).join('')}</div>` +
      '<div class="count" id="loc-count"></div><div class="list" id="loc-list"></div>' +
      '<div class="empty" id="loc-empty" hidden>No place or Pokémon matches.</div>';
    const q = $('#loc-q', v);
    q.addEventListener('input', () => { locF.q = q.value; applyLoc(); });
    q.addEventListener('keydown', ev => { if (ev.key === 'Enter') q.blur(); });
    $('#loc-kinds', v).addEventListener('click', ev => {
      const o = ev.target.closest('[data-open]');
      if (o) { locF.open = !locF.open; o.classList.toggle('on', locF.open); applyLoc(); return; }
      const b = ev.target.closest('[data-kind]');
      if (!b) return;
      locF.kind = b.getAttribute('data-kind');
      $$('#loc-kinds .chip[data-kind]', v).forEach(c => c.classList.toggle('on', c === b));
      applyLoc();
    });
    applyLoc();
  }
  function applyLoc() {
    const q = norm(locF.q);
    let hitMons = null;
    if (q.length >= 2) {
      hitMons = {};
      MON.forEach(p => { if (norm(p.name).indexOf(q) >= 0) hitMons[p.id] = 1; });
    }
    let n = 0;
    const html = LOCS.map(l => {
      if (locF.kind !== 'all' && l.kind !== locF.kind) return '';
      if (NUZ && locF.open && (!hasWild(l) || encKeys(l.id).length)) return '';
      const nameHit = !q || norm(l.name).indexOf(q) >= 0;
      const hits = hitMons ? l.mons.filter(id => hitMons[id]) : [];
      if (!nameHit && !hits.length) return '';
      n++;
      return locRow(l, hits);
    }).join('');
    $('#loc-list').innerHTML = html;
    const ids = hitMons ? Object.keys(hitMons) : [];
    let label = `${n} place${n === 1 ? '' : 's'}`;
    if (NUZ) label += ` · ${encPlaces()} of ${LOCS.filter(hasWild).length} with an encounter`;
    if (ids.length === 1 && n) label = `${n} place${n === 1 ? '' : 's'} with ${mon(+ids[0]).name}`;
    $('#loc-count').innerHTML = esc(label) + (ids.length === 1 ? ` · <a href="#/dex/${ids[0]}">Open ${esc(mon(+ids[0]).name)}</a>` : '');
    $('#loc-empty').hidden = n > 0;
    $('[data-clear="loc-q"]').hidden = !locF.q;
  }

  // ---------------------------------------------------------------- special events
  function specialTitle(s) {
    if (s.title) return s.title;
    const n = s.mons.map(id => mon(id).name);
    if (s.kind === 'trade') return `${n[0]} trade`;
    if (s.mons.indexOf(138) >= 0 && s.mons.length > 3) return 'Fossil Pokémon';
    if (n.length === 1) return n[0];
    if (n.length <= 3) return n.slice(0, -1).join(', ') + ' & ' + n[n.length - 1];
    return `${n.length} Pokémon`;
  }
  function specialBlock(s, locs) {
    const k = KIND[s.kind] || KIND.gift;
    const sub = [];
    if (s.level) sub.push('Lv. ' + esc(s.level));
    if (locs) sub.push(locs.map(locLink).join(' / ') + (s.spot ? ` (${esc(s.spot)})` : ''));
    else if (s.spot) sub.push(esc(s.spot));
    const trade = s.kind === 'trade'
      ? `<div class="sp-trade">${s.give ? 'Give ' + monLink(s.give) + ', get ' : 'Get '}${monLink(s.mons[0])}${s.nick ? ` nicknamed “${esc(s.nick)}”` : ''}${s.german ? ' (a German Pokémon)' : ''}</div>` : '';
    const notes = s.notes || [];
    return `<div class="special"><div class="sp-mons${s.mons.length > 6 ? ' many' : ''}">` +
      s.mons.map(id => (tileCtx && s.kind !== 'trade' && s.kind !== 'breed')
        ? `<button type="button" data-enc="${id}" data-lv="${spLv(s)}" class="sp-mon enc-sp${encHas(tileCtx.l.id, id) ? ' mine' : ''}" title="${esc(mon(id).name)}"><img class="px" loading="lazy" src="${spr(id)}" alt="${esc(mon(id).name)}"></button>`
        : `<a href="#/dex/${id}" class="sp-mon${caught.has(id) ? ' got' : ''}" title="${esc(mon(id).name)}"><img class="px" loading="lazy" src="${spr(id)}" alt="${esc(mon(id).name)}"></a>`).join('') +
      `</div><div class="sp-title">${esc(specialTitle(s))} <span class="badge ${k.cls}">${k.label}</span>${s.v && !settings.side ? verTag(s.v) : ''}</div>` +
      (sub.length ? `<div class="sp-sub">${sub.join(' · ')}</div>` : '') + trade +
      (notes.length ? `<details><summary>${s.kind === 'trade' ? 'Trade details' : 'How to get it'}</summary><ul>${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul></details>` : '') +
      '</div>';
  }
  const evF = { kind: 'all' };
  const EV_KINDS = [['all', 'All'], ['gift', 'Gifts & eggs'], ['legendary', 'Legendaries'], ['static', 'Static']].concat(B2 ? [['grotto', 'Hidden Grottoes']] : [], [['trade', 'Trades']]);
  const evMatch = s => evF.kind === 'all' || (evF.kind === 'gift' ? (s.kind === 'gift' || s.kind === 'egg')
    : evF.kind === 'static' ? (s.kind === 'static' || s.kind === 'breed') : s.kind === evF.kind);
  function renderEvents() {
    const list = SPECIALS.filter(u => evMatch(u.s));
    return `<div class="chips sticky" id="ev-kinds">${EV_KINDS.map(k => `<button type="button" class="chip${evF.kind === k[0] ? ' on' : ''}" data-evkind="${k[0]}">${k[1]}</button>`).join('')}</div>` +
      `<div class="count">${list.length} event${list.length === 1 ? '' : 's'}, in story order. Tap “How to get it” for the steps.</div>` +
      list.map(u => `<div class="card">${specialBlock(u.s, u.locs)}</div>`).join('');
  }

  // ---------------------------------------------------------------- Boss trainers
  // Platinum: partners (who fight at your side, never against you) are not listed
  const isPartnerBoss = b => !!b && b.cat === 'partner';
  const PARTNER_IDS = {};
  (D.bosses || []).forEach(b => { if (isPartnerBoss(b)) PARTNER_IDS[b.id] = 1; });
  // only: a boss of one version (Team Magma and Team Aqua in Ruby and Sapphire)
  const BOSSES = (D.bosses || []).filter(b => !((PT || DP) && PARTNER_IDS[b.id]) && sideOk(b.only));
  const BSETS = D.bossSets || [];     // [pokémon, level, item, nature, ability, flags, moves, note, form, IVs, EVs]
  const BOSS = {};
  BOSSES.forEach(b => { BOSS[b.id] = b; });
  // The starters of each generation, grass, fire, water (games.js: gen)
  const STARTERS_GEN = { 4: [['turtwig', 387, 'Turtwig'], ['chimchar', 390, 'Chimchar'], ['piplup', 393, 'Piplup']],
    5: [['snivy', 495, 'Snivy'], ['tepig', 498, 'Tepig'], ['oshawott', 501, 'Oshawott']],
    em: [['treecko', 252, 'Treecko'], ['torchic', 255, 'Torchic'], ['mudkip', 258, 'Mudkip']],
    fr: [['bulbasaur', 1, 'Bulbasaur'], ['charmander', 4, 'Charmander'], ['squirtle', 7, 'Squirtle']],
    ye: [['pikachu', 25, 'Pikachu']], gs: [['chikorita', 152, 'Chikorita'], ['cyndaquil', 155, 'Cyndaquil'], ['totodile', 158, 'Totodile']] };
  STARTERS_GEN.rs = STARTERS_GEN.em; STARTERS_GEN.rb = STARTERS_GEN.fr; STARTERS_GEN.cr = STARTERS_GEN.hgss = STARTERS_GEN.gs;
  const startersOf = g => STARTERS_GEN[g] || STARTERS_GEN[kinOf(g)] || STARTERS_GEN[(GAMES[g] || {}).gen === 5 ? 5 : 4];
  const STARTERS = TABLES && D.starters ? D.starters.map(x => [x[0], x[1], cap(x[0])]) : startersOf(GAME);
  // Gen 4: Dawn's or Lucas's team depends on who you play as. Emerald: the same with Brendan and May.
  // Gen 5 and FireRed / LeafGreen: no such battle, but the version matters.
  const HEROES = EM || RS ? [['brendan', 'Brendan'], ['may', 'May']] : TABLES ? [] : [['lucas', 'Lucas'], ['dawn', 'Dawn']];
  // The legendary on the box of each version
  const VER_MASCOT = { rs: { r: 383, s: 382 }, rb: { r: 6, b: 9 }, gs: { g: 250, s: 249 }, dp: { d: 483, p: 484 }, hgss: { h: 250, s: 249 } }[KIN] || { b: 643, w: 644, f: 6, l: 3 };
  // Yellow has one starter, so its rival's teams do not depend on it
  const PICK_STARTER = STARTERS.length > 1;
  const BOSS_CATS = [['all', 'All'], ['gym', 'Gym Leaders'], ['rival', 'Rivals'], ['galactic', 'Team Galactic'], ['plasma', 'Team Plasma'],
    ['aqua', 'Team Aqua'], ['magma', 'Team Magma'], ['rocket', 'Team Rocket'], ['league', 'League'], ['partner', 'Partners'], ['frontier', 'Battle Frontier'], ['master', 'Type Masters'], ['other', 'Others']];
  const STAT_SHORT = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'];
  // nature -> [raised stat, lowered stat], indexes into STAT_SHORT
  const NATURE = {
    Lonely: [1, 2], Brave: [1, 5], Adamant: [1, 3], Naughty: [1, 4], Bold: [2, 1], Relaxed: [2, 5], Impish: [2, 3], Lax: [2, 4],
    Timid: [5, 1], Hasty: [5, 2], Jolly: [5, 3], Naive: [5, 4], Modest: [3, 1], Mild: [3, 2], Quiet: [3, 5], Rash: [3, 4],
    Calm: [4, 1], Gentle: [4, 2], Sassy: [4, 5], Careful: [4, 3]
  };
  const opponentOf = hero => (HEROES.filter(x => x[0] !== hero)[0] || [''])[0];
  const starterOf = k => STARTERS.filter(x => x[0] === k)[0] || ['', STARTERS[0][1], cap(k)];

  // Moves a Pokémon knows when it is created at a level: the last four level-up moves (as the game does it)
  function defaultMoves(p, fi, lv) {
    const out = [];
    look(p, fi).levelup.forEach(x => {
      const l = x[0] || 1, mv = x[1];
      if (l > lv || out.indexOf(mv) >= 0) return;
      if (out.length >= 4) out.shift();
      out.push(mv);
    });
    return out;
  }
  // A trainer's Pokémon. Renegade Platinum rows may only have [species, level]: moves are then guessed.
  function bset(i) {
    const r = BSETS[i], p = mon(r[0]);
    const s = { i: i, p: r[0], lv: r[1], full: r.length > 2, item: r[2] || '', nat: r[3] || '', ab: r[4] || '', fl: r[5] || 0,
      mv: (r[6] || []).slice(), extra: r[7] || '', form: r[8] || '', fi: 0, iv: r[9], evs: r[10] || null };
    if (s.form && p.forms) p.forms.forEach((f, k) => { if (f.key === s.form) s.fi = k; });
    s.ivs = Array.isArray(s.iv) ? s.iv : null;     // Gen 1 and 2: its DVs
    s.img = s.fi ? formSprite(p, p.forms[s.fi]) : spr(p.id, HFG ? s.form : '');
    if (s.iv == null) { const m = /(\d+) IV/.exec(s.extra); s.iv = m ? +m[1] : 31; s.ivGuess = !m; }
    if (/^\d+ IV$/.test(s.extra)) s.extra = '';
    if (!s.mv.length) { s.mv = defaultMoves(p, s.fi, s.lv); s.guess = true; }
    return s;
  }
  // The teams that match the player's starter, character and version (all of them while those are not set)
  function bossVariants(b) {
    const hasS = b.v.some(v => v.s), hasW = b.v.some(v => v.w), hasV = b.v.some(v => v.ver);
    const list = b.v.filter(v => (!hasS || !settings.starter || v.s === settings.starter) &&
      (!hasW || !settings.hero || v.w === opponentOf(settings.hero)) && (!hasV || !settings.side || v.ver === settings.side));
    return { list: list, hasS: hasS, hasW: hasW, hasV: hasV, needS: hasS && !settings.starter, needW: hasW && !settings.hero, needV: hasV && !settings.side };
  }
  // A boss whose trainer depends on the team (Striaton Gym: Chili, Cress or Cilan): the one of the player's game
  const bossOne = b => { const l = / \/ /.test(b.name) ? bossVariants(b).list : []; return l.length === 1 && l[0].spr ? l[0].spr : ''; };
  function bossMons(b) {
    const seen = {}, out = [];
    bossVariants(b).list.forEach(v => v.m.forEach(i => {
      const s = bset(i), k = s.p + s.form;
      if (!seen[k]) { seen[k] = 1; out.push(s); }
    }));
    return out;
  }
  function bossLv(b) {
    let lo = 999, hi = 0;
    bossVariants(b).list.forEach(v => v.m.forEach(i => { const l = BSETS[i][1]; if (l < lo) lo = l; if (l > hi) hi = l; }));
    return hi ? lvText([lo, hi]) : '';
  }
  const facesAssistant = b => b.v.some(v => v.w);
  const bossName = b => (facesAssistant(b) && settings.hero ? cap(opponentOf(settings.hero)) : bossOne(b) ? cap(bossOne(b)) : b.name);
  const bossFull = b => (facesAssistant(b) && settings.hero ? 'PKMN Trainer ' + cap(opponentOf(settings.hero))
    : bossOne(b) ? b.full.split(' ')[0] + ' ' + cap(bossOne(b)) : b.full);
  const bossImg = b => `${TRAINER_DIR}${facesAssistant(b) && settings.hero ? opponentOf(settings.hero) : bossOne(b) || b.spr}.png`;
  const bossTag = b => (b.cat === 'master' ? typePill(b.type, true) : `<span class="tag tag-${b.cat}">${esc(b.tag)}</span>`);
  // Double, triple and rotation battles against one trainer (from the trainer data)
  const TR_OF_SET = {};
  (D.trainers || []).forEach(t => { if (t.b) TR_OF_SET[t.b + '|' + t.s.join(',')] = t; });
  const battleKind = t => (t ? (t.d ? 'Double battle' : t.bt || '') : '');
  const variantKind = (b, v) => battleKind(TR_OF_SET[b.id + '|' + v.m.join(',')]);
  const bossKind = b => { const k = uniq(bossVariants(b).list.map(v => variantKind(b, v))); return k.length === 1 && !BOSS_MATE[b.id] ? k[0] : ''; };
  const bossSub = b => [b.cat === 'master' ? b.full : '', b.place + (b.round ? ' · ' + b.round : ''), bossLv(b), bossKind(b)].filter(Boolean).join(' · ');
  const miniImgs = (list, cls) => list.map(s => `<img class="px${cls && cls(s) ? ' match' : ''}" loading="lazy" src="${s.img}" alt="">`).join('');

  // Gym Leaders and the League stand out in the lists: their type's color and badge
  const GYM_TYPE = { roark: 'rock', gardenia: 'grass', fantina: 'ghost', maylene: 'fighting', wake: 'water', byron: 'steel', candice: 'ice', volkner: 'electric',
    clair: 'dragon', aaron: 'bug', bertha: 'ground', flint: 'fire', lucian: 'psychic',
    chili: 'fire', cress: 'water', cilan: 'grass', lenora: 'normal', burgh: 'bug', elesa: 'electric', clay: 'ground', skyla: 'flying',
    brycen: 'ice', drayden: 'dragon', iris: 'dragon', 'drayden / iris': 'dragon', shauntal: 'ghost', marshal: 'fighting', grimsley: 'dark', caitlin: 'psychic' };
  const bossType = b => b.type || GYM_TYPE[bossOne(b) || String(b.name).toLowerCase().replace(/^crasher /, '')] || '';
  const isMajor = b => (b.cat === 'gym' || b.cat === 'league') && !BOSS_MATE[b.id];
  function bossRow(b, hits) {
    const mate = BOSS_MATE[b.id] && BOSS_MATE[b.id].b;
    if (mate && !BOSS_MATE[b.id].first) return bossRow(mate, hits);
    const mons = bossMons(b).concat(mate ? bossMons(mate) : []);
    const isHit = s => !!(hits && hits[s.p]);
    const order = mons.filter(isHit).concat(mons.filter(s => !isHit(s)));
    const shown = order.slice(0, 6), more = order.length - shown.length;
    const ty = isMajor(b) ? bossType(b) : '';
    const major = isMajor(b) ? ` major m-${b.cat}${b.tag === 'Champion' ? ' champ' : ''}` : '';
    const name = mate ? `${bossName(b)} & ${bossName(mate)}` : bossName(b);
    const tag = mate ? '<span class="tag tag-dbl">Double battle</span>'
      : isMajor(b) ? `<span class="gym-tag"${ty ? ` style="--tc:${TC[ty]}"` : ''}>${b.cat === 'gym' && /^Gym \d/.test(b.tag) ? ICON.trophy : ''}${esc(b.tag)}${ty ? ' · ' + cap(ty) : ''}</span>` : bossTag(b);
    return `<a class="row boss-row${major}${mate ? ' dbl' : ''}" href="#/boss/${b.id}"${ty ? ` style="--tc:${TC[ty]}"` : ''}>` +
      (mate ? `<span class="tr-pair"><img class="tr px" loading="lazy" src="${bossImg(b)}" alt=""><img class="tr px" loading="lazy" src="${bossImg(mate)}" alt=""></span>`
        : `<img class="tr px" loading="lazy" src="${bossImg(b)}" alt="">`) +
      `<div class="mid"><div class="nm"><span class="bn">${esc(name)}</span>${tag}</div><div class="sub">${esc(bossSub(b))}</div>` +
      (mate ? `<div class="minis pair">${pairMinis([bossMons(b), bossMons(mate)], isHit)}</div>`
        : `<div class="minis">${miniImgs(shown, isHit)}${more > 0 ? `<span class="more">+${more}</span>` : ''}</div>`) + '</div></a>';
  }

  // Starter and player character pickers (Bosses list, boss pages)
  let setupOpen = false;
  function gamePickers(showS, showW, showV) {
    let h = '';
    if (showV && VERSIONS.length) {
      h += '<div class="setup-row"><div class="lbl">Your version</div><div class="picks">' +
        VERSIONS.map(x => `<button type="button" class="pick${settings.side === x[0] ? ' on' : ''}" data-side="${x[0]}"><img class="px" src="${B2 ? spr(646, x[0] === 'b' ? 'black' : 'white') : spr(VER_MASCOT[x[0]])}" alt=""><span>${esc(x[1])}</span></button>`).join('') +
        '</div></div>';
    }
    if (showS) {
      h += '<div class="setup-row"><div class="lbl">Your starter</div><div class="picks">' +
        STARTERS.map(x => `<button type="button" class="pick${settings.starter === x[0] ? ' on' : ''}" data-starter="${x[0]}"><img class="px" src="${spr(x[1])}" alt=""><span>${x[2]}</span></button>`).join('') +
        '</div></div>';
    }
    if (showW) {
      h += '<div class="setup-row"><div class="lbl">You play as</div><div class="picks">' +
        HEROES.map(x => `<button type="button" class="pick${settings.hero === x[0] ? ' on' : ''}" data-hero="${x[0]}"><img class="px" src="${TRAINER_DIR}${x[0]}.png" alt=""><span>${x[1]}</span></button>`).join('') +
        '</div></div>';
    }
    return h;
  }
  function setupCard() {
    const needW = HEROES.length > 0, needV = VERSIONS.length > 0;
    if (!PICK_STARTER && !needW && !needV) return '';
    if (settings.starter && (settings.hero || !needW) && (settings.side || !needV) && !setupOpen) {
      const st = starterOf(settings.starter);
      return `<div class="card setup mini"><img class="px" src="${spr(st[1])}" alt="">` +
        `<div class="t">${esc(st[2])}${needW ? ' · playing as ' + esc(cap(settings.hero)) : ''}${needV ? ' · ' + esc(VER_LABEL[settings.side]) : ''}` +
        `<small>${VERSIONS.length ? 'Teams match your game' : 'Rival teams match your game'}</small></div>` +
        '<button type="button" class="btn small" data-setup="open">Change</button></div>';
    }
    return `<div class="card setup">${gamePickers(PICK_STARTER, needW, needV)}` +
      (B2 ? '<div class="help">Hugh’s team depends on your starter. Some wild Pokémon, legendaries, gifts and trades are only in one version. Picking yours hides what the other version has.</div>'
        : GEN5 ? '<div class="help">Cheren’s and Bianca’s teams and the first Gym Leader depend on your starter. The last Gym Leader and N’s last team depend on your version, and so do some wild Pokémon. Picking your version hides what the other version has.</div>'
        : HG || GEN2 ? `<div class="help">Your rival’s team depends on your starter.${needV ? ' Some wild Pokémon, gifts and items are only in one version. Picking yours hides what the other version has.' : ''}</div>`
        : RS ? '<div class="help">Your rival’s team depends on your starter. You battle May if you play as Brendan, and Brendan if you play as May. You face Team Magma in Ruby and Team Aqua in Sapphire. Picking your version hides what the other version has.</div>'
        : DP ? '<div class="help">Barry’s team depends on your starter. Some wild Pokémon and items are only in one version. Picking yours hides what the other version has.</div>'
        : EM ? '<div class="help">Your rival’s team depends on your starter. You battle May if you play as Brendan, and Brendan if you play as May.</div>'
        : FR || GEN1 ? '<div class="help">Your rival’s team depends on your starter. Some wild Pokémon, gifts and trades are only in one version. Picking yours hides what the other version has.</div>'
        : '<div class="help">Barry’s team depends on your starter. Dawn’s or Lucas’s team depends on your starter and on who you play as.</div>') +
      (setupOpen ? '<div class="setup-done"><button type="button" class="btn small" data-setup="close">Done</button></div>' : '') + '</div>';
  }
  // The version decides which wild Pokémon, events and battles are shown, so the app starts again with it
  function setSide(v) {
    v = VER_LABEL[v] ? v : '';
    if (v === settings.side) { if (setupOpen) { setupOpen = false; if ($('#boss-setup')) $('#boss-setup').innerHTML = setupCard(); } return; }
    settings.side = v;
    saveSettings();
    switchTo(GAME, { run: RUN, flash: v ? `Showing ${VER_LABEL[v]}: what only the other version has is hidden` : 'Showing both versions' });
  }
  function pickGame(ev) {
    const s = ev.target.closest('[data-starter]'), w = ev.target.closest('[data-hero]'), v = ev.target.closest('[data-side]');
    if (!s && !w && !v) return false;
    if (v) { setSide(v.getAttribute('data-side')); return true; }
    if (s) settings.starter = s.getAttribute('data-starter');
    if (w) settings.hero = w.getAttribute('data-hero');
    saveSettings();
    rendered.more = false;
    if (rendered.boss && $('#boss-setup')) { $('#boss-setup').innerHTML = setupCard(); applyBoss(); }
    if (parse(cur().h).page === 'boss') rerenderDetail();
    return true;
  }

  // ---- Trainers tab: Bosses | All trainers
  const bossF = { q: '', cat: 'all' };
  const trF = Object.assign({ seg: 'boss', q: '' }, store.get(gk('trf'), {}));
  const cats = BOSS_CATS.filter(c => c[0] === 'all' || BOSSES.some(b => b.cat === c[0]));
  function renderBossRoot() {
    const v = views.boss;
    const seg = `<div class="seg top-seg" id="tr-seg"><button type="button" data-seg="boss" class="${trF.seg === 'boss' ? 'on' : ''}">Bosses <small>${BOSSES.length}</small></button>` +
      `<button type="button" data-seg="all" class="${trF.seg === 'all' ? 'on' : ''}">All trainers <small>${TRAINERS.length}</small></button></div>`;
    if (trF.seg === 'all') {
      v.innerHTML = seg + `<div class="search-wrap">${searchBox('tr-q', 'Search a trainer, place or Pokémon', trF.q)}</div>` +
        '<div class="count" id="tr-count"></div><div id="tr-list"></div><div class="empty" id="tr-empty" hidden>No trainer matches.</div>';
      const q = $('#tr-q', v);
      q.addEventListener('input', () => { trF.q = q.value; applyTrainers(); });
      q.addEventListener('keydown', ev => { if (ev.key === 'Enter') q.blur(); });
      applyTrainers();
      return;
    }
    v.innerHTML = seg + `<div class="search-wrap">${searchBox('boss-q', 'Search a trainer, place or Pokémon', bossF.q)}</div>` +
      `<div class="chips" id="boss-cats">${cats.map(c => `<button type="button" class="chip${bossF.cat === c[0] ? ' on' : ''}" data-cat="${c[0]}">${esc(c[1])}</button>`).join('')}</div>` +
      `<div id="boss-setup">${setupCard()}</div><div class="count" id="boss-count"></div><div id="boss-list"></div>` +
      '<div class="empty" id="boss-empty" hidden>No trainer or Pokémon matches.</div>';
    const q = $('#boss-q', v);
    q.addEventListener('input', () => { bossF.q = q.value; applyBoss(); });
    q.addEventListener('keydown', ev => { if (ev.key === 'Enter') q.blur(); });
    applyBoss();
  }
  function monHits(q) {
    if (q.length < 2) return null;
    const hits = {};
    MON.forEach(p => { if (norm(p.name).indexOf(q) >= 0) hits[p.id] = 1; });
    return hits;
  }
  function applyBoss() {
    if (!$('#boss-list')) return;
    const q = norm(bossF.q);
    const hits = monHits(q);
    let n = 0, html = '';
    [['story', 'Story'], ['post', 'Postgame']].forEach(g => {
      let rows = '';
      BOSSES.forEach(b => {
        if (b.sec !== g[0] || (bossF.cat !== 'all' && b.cat !== bossF.cat)) return;
        if (BOSS_MATE[b.id] && !BOSS_MATE[b.id].first && (bossF.cat === 'all' || BOSS_MATE[b.id].b.cat === bossF.cat)) return; // listed with its partner
        const textHit = !q || norm([bossName(b), b.full, b.place, b.area, b.tag, b.round, b.type || ''].join(' ')).indexOf(q) >= 0;
        const monHit = !!hits && bossMons(b).some(s => hits[s.p]);
        if (!textHit && !monHit) return;
        n++;
        rows += bossRow(b, monHit ? hits : null);
      });
      if (rows) html += `<div class="group-h">${g[1]}</div><div class="list">${rows}</div>`;
    });
    $('#boss-list').innerHTML = html;
    $('#boss-count').textContent = `${n} battle${n === 1 ? '' : 's'}` + (q ? '' : ', in story order');
    $('#boss-empty').hidden = n > 0;
    $('#boss-setup').hidden = (B2 ? ['all', 'rival', 'other'] : GEN5 ? ['all', 'rival', 'gym', 'plasma'] : FR || GEN1 ? ['all', 'rival', 'league'] : RS ? ['all', 'rival', 'magma', 'aqua'] : ['all', 'rival', 'partner']).indexOf(bossF.cat) < 0;
    $('[data-clear="boss-q"]').hidden = !bossF.q;
  }
  function onBossRootClick(ev) {
    const sg = ev.target.closest('[data-seg]');
    if (sg) {
      const k = sg.getAttribute('data-seg');
      if (k !== trF.seg) { trF.seg = k; store.set(gk('trf'), { seg: k }); renderBossRoot(); views.boss.scrollTop = 0; updateBar(parse(cur().h)); }
      return;
    }
    const c = ev.target.closest('[data-cat]');
    if (c) {
      bossF.cat = c.getAttribute('data-cat');
      $$('#boss-cats .chip').forEach(x => x.classList.toggle('on', x === c));
      applyBoss();
      return;
    }
    const su = ev.target.closest('[data-setup]');
    if (su) {
      setupOpen = su.getAttribute('data-setup') === 'open';
      $('#boss-setup').innerHTML = setupCard();
      return;
    }
    pickGame(ev);
  }

  // ---- every trainer
  // Gen 5: a trainer of the other version is left out once the player picked theirs (Black City, Opelucid Gym)
  const TRAINERS = (D.trainers || []).filter(t => !((PT || DP) && t.b && PARTNER_IDS[t.b]) && (!TABLES || sideOk(t.v)));
  const TR = {};
  TRAINERS.forEach((t, i) => { t.idx = i; TR[t.id] = t; });
  // Double battles against two trainers at once (from the game's battle scripts). They are shown as one battle.
  const DOUBLE_PAIRS = {
    pt: [['galactic_grunt_jubilife_city_1', 'galactic_grunt_jubilife_city_2'], ['galactic_grunt_veilstone_city_1', 'galactic_grunt_veilstone_city_2'],
      ['galactic_grunt_iron_island_1', 'galactic_grunt_iron_island_2'], ['galactic_grunt_spear_pillar_1', 'galactic_grunt_spear_pillar_2'],
      ['commander_mars_spear_pillar', 'commander_jupiter_spear_pillar'], ['leader_volkner_fight_area', 'elite_four_flint_fight_area'],
      ['artist_ismael', 'beauty_harley'], ['cameraman_darryl', 'reporter_valerie'], ['collector_eugene', 'aroma_lady_alison'],
      ['gentleman_leonardo', 'socialite_rebecca'], ['pi_kendrick', 'beauty_gabriella'], ['rich_boy_roman', 'lady_kylie'],
      ['school_kid_esteban', 'pokefan_meredith'], ['scientist_emilio', 'breeder_kaylee'], ['veteran_emanuel', 'lass_blythe']],
    rp: [['galactic_grunt@jubilife-city', 'galactic_grunt@jubilife-city-2'], ['galactic_grunt@floaroma-meadow', 'galactic_grunt@floaroma-meadow-2'],
      ['galactic_grunt@route-212-4', 'galactic_grunt@route-212-5'], ['ace_trainer_aran@snowpoint-city', 'ace_trainer_nephenee@snowpoint-city'], ['team_galactic_grunt@veilstone-city', 'team_galactic_grunt@veilstone-city-2'],
      ['galactic_grunt@iron-island', 'galactic_grunt@iron-island-2'], ['galactic_grunt@spear-pillar', 'galactic_grunt@spear-pillar-2'],
      ['commander_mars@spear-pillar', 'commander_jupiter@spear-pillar'], ['leader_volkner@fight-area', 'elite_four_flint@fight-area'],
      ['commander_mars@stark-mountain', 'commander_jupiter@stark-mountain'],
      ['artist_ismael@valor-lakefront', 'beauty_harley@valor-lakefront'], ['cameraman_darryl@valor-lakefront', 'reporter_valerie@valor-lakefront'],
      ['collector_eugene@valor-lakefront', 'aroma_lady_alison@valor-lakefront'], ['gentleman_leonardo@valor-lakefront', 'socialite_rebecca@valor-lakefront'],
      ['pi_kendrick@valor-lakefront', 'beauty_gabriella@valor-lakefront'], ['rich_boy_roman@valor-lakefront', 'lady_kylie@valor-lakefront'],
      ['school_kid_esteban@valor-lakefront', 'pokefan_meredith@valor-lakefront'], ['scientist_emilio@valor-lakefront', 'pokemon_breeder_kaylee@valor-lakefront'],
      ['veteran_emanuel@valor-lakefront', 'lass_blythe@valor-lakefront'],
      // Added by Renegade Platinum: the Galactic raid on the Pokémon Mansion ends in a double battle against both
      ['commander_saturn@route-212', 'gentleman_backlot@route-212']],
    // Trainers who stand facing each other spot you at the same time (from the map data)
    ptSight: [['bug_catcher_jack', 'lass_briana', 's'], ['bug_catcher_phillip', 'bug_catcher_donald', 's'], ['psychic_kody', 'psychic_rachael', 's'],
      ['psychic_lindsey', 'psychic_elijah', 's'], ['galactic_grunt_galactic_hq_3f_3', 'galactic_grunt_galactic_hq_3f_4', 's'],
      ['black_belt_kendal', 'battle_girl_tyler', 's'], ['ace_trainer_jonah', 'ace_trainer_brenda', 's'],
      ['galactic_grunt_lake_verity_1', 'galactic_grunt_lake_verity_2', 's'], ['galactic_grunt_lake_verity_3', 'galactic_grunt_lake_verity_4', 's'],
      ['camper_anthony', 'picnicker_lauren', 's'], ['rich_boy_jason', 'lady_melissa', 's'], ['gentleman_jeremy', 'socialite_reina', 's'],
      ['ranger_allison', 'ranger_jeffrey', 's'], ['swimmer_evan', 'swimmer_mary', 's'], ['ace_trainer_dennis', 'ace_trainer_maya', 's'],
      ['tuber_conner', 'sailor_marc', 's'], ['swimmer_colton', 'swimmer_paige', 's'], ['ranger_ashlee', 'bird_keeper_audrey', 's'],
      ['ranger_kyler', 'ranger_krista', 's'], ['ace_trainer_felix', 'ace_trainer_dana', 's'], ['swimmer_sophia', 'swimmer_sam', 's'],
      ['ace_trainer_skylar', 'ace_trainer_natasha', 's'], ['psychic_chelsey', 'psychic_sterling', 's'], ['bird_keeper_krystal', 'black_belt_ray', 's'],
      ['ace_trainer_stefan', 'ace_trainer_jasmin', 's'], ['dragon_tamer_drake', 'black_belt_jarrett', 's'],
      ['ace_trainer_abel', 'ace_trainer_monique', 's'],
      ['galactic_grunt_team_galactic_eterna_building_1f_1', 'galactic_grunt_team_galactic_eterna_building_1f_2', 's'],
      ['ace_trainer_micah', 'ace_trainer_brandi', 's'], ['black_belt_eddie', 'veteran_terrell', 's'], ['ace_trainer_arthur', 'ace_trainer_clarice', 's'],
      ['psychic_deandre', 'psychic_kendra', 's'], ['bird_keeper_autumn', 'dragon_tamer_joe', 's'], ['black_belt_willie', 'veteran_brenden', 's'],
      ['camper_diego', 'picnicker_tori', 's'], ['lass_cassidy', 'youngster_wayne', 's'], ['hiker_reginald', 'hiker_lorenzo', 's'],
      ['collector_terry', 'ruin_maniac_gerald', 's'], ['picnicker_ana', 'camper_parker', 's'], ['hiker_damon', 'hiker_maurice', 's'],
      ['worker_brendon', 'worker_quentin', 's'], ['ace_trainer_keenan', 'ace_trainer_kassandra', 's'], ['veteran_harlan', 'dragon_tamer_kenny', 's'],
      ['psychic_desiree', 'psychic_landon', 's']],
    rpSight: [['bug_catcher_jack@eterna-forest', 'lass_briana@eterna-forest', 's'], ['bug_catcher_philip@eterna-forest', 'bug_catcher_donald@eterna-forest', 's'],
      ['psychic_kody@eterna-forest', 'psychic_rachael@eterna-forest', 's'], ['psychic_lindsey@eterna-forest', 'psychic_elijah@eterna-forest', 's'],
      ['black_belt_kendal@iron-island', 'battle_girl_tyler@iron-island', 's'], ['ace_trainer_jonah@iron-island', 'ace_trainer_brenda@iron-island', 's'],
      ['camper_anthony@route-207', 'picnicker_lauren@route-207', 's'], ['rich_boy_jason@route-212', 'lady_melissa@route-212', 's'],
      ['gentleman_jeremy@route-212', 'socialite_reina@route-212', 's'], ['pokemon_ranger_allison@route-212', 'pokemon_ranger_jeffrey@route-212', 's'],
      ['swimmer_evan@route-213', 'swimmer_mary@route-213', 's'], ['ace_trainer_dennis@route-215', 'ace_trainer_maya@route-215', 's'],
      ['tuber_conner@route-222', 'sailor_marc@route-222', 's'], ['swimmer_colton@route-223', 'swimmer_paige@route-223', 's'],
      ['pkmn_ranger_ashlee@route-225', 'bird_keeper_audrey@route-225', 's'], ['pkmn_ranger_kyler@route-228', 'pkmn_ranger_krista@route-228', 's'],
      ['ace_trainer_felix@route-229', 'ace_trainer_dana@route-229', 's'], ['swimmer_sophia@route-230', 'swimmer_sam@route-230', 's'],
      ['ace_trainer_skylar@stark-mountain', 'ace_trainer_natasha@stark-mountain', 's'],
      ['psychic_chelsey@stark-mountain', 'psychic_sterling@stark-mountain', 's'],
      ['bird_keeper_krystal@stark-mountain', 'black_belt_ray@stark-mountain', 's'],
      ['ace_trainer_stefan@stark-mountain', 'ace_trainer_jasmin@stark-mountain', 's'],
      ['dragon_tamer_drake@stark-mountain', 'black_belt_jarrett@stark-mountain', 's'],
      ['ace_trainer_abel@stark-mountain', 'ace_trainer_monique@stark-mountain', 's'],
      ['ace_trainer_micah@victory-road', 'ace_trainer_brandi@victory-road', 's'], ['black_belt_eddie@victory-road', 'veteran_terrell@victory-road', 's'],
      ['ace_trainer_arthur@victory-road', 'ace_trainer_clarice@victory-road', 's'], ['psychic_deandre@victory-road', 'psychic_kendra@victory-road', 's'],
      ['bird_keeper_autumn@victory-road', 'dragon_tamer_joe@victory-road', 's'], ['black_belt_willie@victory-road', 'veteran_brenden@victory-road', 's'],
      ['camper_diego@wayward-cave', 'picnicker_tori@wayward-cave', 's'], ['lass_cassidy@wayward-cave', 'youngster_wayne@wayward-cave', 's'],
      ['hiker_reginald@wayward-cave', 'hiker_lorenzo@wayward-cave', 's'], ['collector_terry@wayward-cave', 'ruin_maniac_gerald@wayward-cave', 's'],
      ['picnicker_ana@wayward-cave', 'camper_parker@wayward-cave', 's'], ['hiker_damon@iron-island', 'hiker_maurice@iron-island', 's'],
      ['worker_brendon@iron-island', 'worker_quentin@iron-island', 's'],
      ['ace_trainer_keenan@stark-mountain', 'ace_trainer_kassandra@stark-mountain', 's'],
      ['veteran_harlan@stark-mountain', 'dragon_tamer_kenny@stark-mountain', 's'], ['psychic_desiree@victory-road', 'psychic_landon@victory-road', 's'],
      ['galactic_grunt@lake-verity', 'galactic_grunt@lake-verity-2', 's'], ['galactic_grunt@lake-verity-3', 'galactic_grunt@lake-verity-4', 's']]
  };
  const TR_MATE = {}, BOSS_MATE = {};
  (D.doubles || (DOUBLE_PAIRS[GAME] || []).concat(DOUBLE_PAIRS[GAME + 'Sight'] || [])).forEach(p => {
    const a = TR[p[0]], b = TR[p[1]];
    if (!a || !b || TR_MATE[a.id] || TR_MATE[b.id]) return;
    TR_MATE[a.id] = { t: b, first: true, sight: !!p[2] }; TR_MATE[b.id] = { t: a, first: false, sight: !!p[2] };
    if (a.b && b.b && BOSS[a.b] && BOSS[b.b]) { BOSS_MATE[a.b] = { b: BOSS[b.b], first: true }; BOSS_MATE[b.b] = { b: BOSS[a.b], first: false }; }
  });
  const pairOf = t => { const m = TR_MATE[t.id]; return m ? (m.first ? [t, m.t] : [m.t, t]) : [t]; };
  const shortName = n => n.replace(/^(PKMN Trainer|Leader|Elite Four|Commander|Champion|Galactic Boss|Team Plasma) /, '');
  const pairName = ts => (ts.length > 1 && ts[0].n === ts[1].n ? ts[0].n + ' × 2' : ts.map((x, i) => (i ? shortName(x.n) : x.n)).join(' & '));
  const trPlace = t => { const l = LOC[t.loc]; return (l ? l.name : t.loc) + (t.a ? ' · ' + t.a : ''); };
  // A boss's battle in the trainer list matches the player's starter and character
  function trVariant(t) {
    const b = t.b && BOSS[t.b];
    if (!b) return null;
    const key = t.s.join(',');
    return b.v.filter(v => v.m.join(',') === key)[0] || null;
  }
  // Groups: a trainer's first battle and its rematches. Boss battles become one row per boss.
  const TR_GROUPS = (() => {
    const out = [], last = {}, alias = {};
    // The second trainer of a double battle is listed with the first one, and so are its rematches
    Object.keys(TR_MATE).forEach(id => { const m = TR_MATE[id], t = TR[id]; if (!m.first && !t.b) alias[t.loc + '|' + t.n] = m.t.loc + '|' + m.t.n; });
    TRAINERS.forEach(t => {
      if (TR_MATE[t.id] && !TR_MATE[t.id].first) return; // listed with the first trainer of the double battle
      if (t.b) {
        const k = 'b|' + t.loc + '|' + t.b;
        if (last[k]) { last[k].list.push(t); return; }
        last[k] = { boss: BOSS[t.b], loc: t.loc, list: [t] };
        out.push(last[k]);
        return;
      }
      const k = t.loc + '|' + t.n;
      if (t.r && last[k]) { last[k].list.push(t); return; }
      if (t.r && alias[k] && last[alias[k]]) { last[alias[k]].list.push(t); return; }
      last[k] = { loc: t.loc, list: [t] };
      out.push(last[k]);
    });
    return out;
  })();
  const TR_BY_LOC = {};
  TR_GROUPS.forEach(g => { (TR_BY_LOC[g.loc] = TR_BY_LOC[g.loc] || []).push(g); });
  const trMons = t => t.s.map(bset);
  const trLv = t => { const l = [].concat.apply([], pairOf(t).map(x => x.s.map(i => BSETS[i][1]))); return lvText([Math.min.apply(null, l), Math.max.apply(null, l)]); };
  const TR_SPRITE = { 'Lass': 'lass', 'Hiker': 'hiker', 'Bug Catcher': 'bug_catcher', 'Beauty': 'beauty', 'Bird Keeper': 'bird_keeper',
    'Black Belt': 'blackbelt', 'Gentleman': 'gentleman', 'Guitarist': 'guitarist', 'Scientist': 'scientist' };
  // Regular trainers: their class sprite from the game (trainer_sprites.js); bosses have their own
  const TRS = window.TRSPR || null;
  // Gen 5 trainer classes -> img/trainer5/c/<file>.png (classes without a sprite get the person icon)
  const TR5_CLASS = { 'Ace Trainer': 'ace_trainer', 'Artist': 'artist', 'Backpacker': 'backpacker', 'Baker': 'baker', 'Battle Girl': 'battle_girl',
    'Biker': 'biker', 'Black Belt': 'black_belt', 'Clerk': 'clerk', 'Cyclist': 'cycling', 'Dancer': 'dancer', 'Doctor': 'doctor', 'Fisherman': 'fisherman',
    'Gentleman': 'gentleman', 'Harlequin': 'harlequin', 'Hiker': 'hiker', 'Hooligans': 'hooligans', 'Janitor': 'janitor', 'Lady': 'lady', 'Lass': 'lass',
    'Maid': 'maid', 'Motorcyclist': 'motorcyclist', 'Musician': 'musician', 'Nurse': 'nurse', 'Nursery Aide': 'nursery_aide', 'Parasol Lady': 'parasol_lady',
    'Pilot': 'pilot', 'PKMN Breeder': 'pkmn_breeder', 'PKMN Ranger': 'pkmn_ranger', 'Team Plasma': 'plasma_grunt', 'Plasma Grunt': 'plasma_grunt',
    'Pokéfan': 'pokefan', 'Policeman': 'policeman', 'Preschooler': 'preschooler', 'Psychic': 'psychic', 'Rich Boy': 'rich_boy', 'Roughneck': 'roughneck',
    'School Kid': 'school_kid', 'Scientist': 'scientist', 'Socialite': 'socialite', 'Swimmer': 'swimmer', 'Twins': 'twins', 'Veteran': 'veteran',
    'Waiter': 'waiter', 'Waitress': 'waitress', 'Worker': 'worker', 'Youngster': 'youngster' };
  const TR5_KEYS = Object.keys(TR5_CLASS).sort((a, b) => b.length - a.length);
  const trSprite = t => {
    if (GEN3 || B2 || GB || DP || HG) return t.p ? `${TRAINER_DIR}${t.p}.png` : null;   // the picture the game itself gives this trainer
    if (GEN5) {
      const k = TR5_KEYS.filter(c => t.n.indexOf(c + ' ') === 0)[0];
      return k ? `img/trainer5/c/${TR5_CLASS[k]}.png` : null;
    }
    const i = TRS && TRS[GAME] ? TRS[GAME][t.id] : null;
    if (i != null && TRS.cls[i]) return `img/trainer/c/${TRS.cls[i]}.png`;
    const k = Object.keys(TR_SPRITE).filter(c => t.n.indexOf(c + ' ') === 0)[0];
    return k ? `img/trainer/${TR_SPRITE[k]}.png` : null;
  };
  const trImg = (x, lazy) => { const i = trSprite(x); return i ? `<img class="tr px"${lazy ? ' loading="lazy"' : ''} src="${i}" alt="">` : `<span class="tr tr-ic">${ICON.person}</span>`; };
  // Short names for the two sides of a double battle ("Jack", "Briana"; "Grunt 1", "Grunt 2")
  function ownerNames(names) {
    const n = names.map(x => String(x).split(' ').pop());
    return n.length > 1 && n[0] === n[1] ? n.map((x, i) => `${x} ${i + 1}`) : n;
  }
  // The Pokémon of a double battle in a list row, trainer by trainer
  const pairMinis = (groups, isHit) => groups.map(g => `<span class="mgrp">${miniImgs(g, isHit)}</span>`).join('<span class="msep">&amp;</span>');
  // Top of a double battle page: both trainers, each with its own Pokémon
  function pairHead(sides) {
    return '<div class="pair-head">' + sides.map((x, i) => (i ? '<span class="ph-amp">&amp;</span>' : '') +
      `<${x.href ? 'a' : 'div'} class="ph-side"${x.href ? ` href="${x.href}"` : ''}>${x.img}<div class="ph-name">${esc(x.name)}</div>` +
      `<div class="ph-sub">${esc(x.sub)}</div><div class="minis ph-minis">${miniImgs(x.sets)}</div></${x.href ? 'a' : 'div'}>`).join('') + '</div>';
  }
  function trTags(t) {
    let h = '';
    if (t.d) h += '<span class="tag tag-dbl">Double</span>';
    else if (t.bt) h += `<span class="tag tag-dbl">${esc(t.bt.replace(/ battle$/, ''))}</span>`;
    if (t.v && !settings.side) h += verTag(t.v);
    return h;
  }
  function trRow(g, hits, withPlace) {
    if (g.boss) return bossRow(g.boss, hits);
    const t = g.list[0];
    const ts = pairOf(t);
    const mons = [].concat.apply([], ts.map(trMons));
    const isHit = x => !!(hits && hits[x.p]);
    const order = mons.filter(isHit).concat(mons.filter(x => !isHit(x)));
    const more = g.list.length - 1;
    const sub = [withPlace ? trPlace(t) : t.a, trLv(t), more ? `${more} rematch${more === 1 ? '' : 'es'}` : ''].filter(Boolean).join(' · ');
    const pair = ts.length > 1;
    return `<a class="row tr-row${pair ? ' dbl' : ''}" href="#/trainer/${encodeURIComponent(t.id)}">` +
      (pair ? `<span class="tr-pair">${ts.map(x => trImg(x, true)).join('')}</span>` : trImg(t, true)) + '<div class="mid">' +
      `<div class="nm"><span class="bn">${esc(pairName(ts))}</span>${pair ? '<span class="tag tag-dbl">Double battle</span>' : trTags(t)}</div><div class="sub">${esc(sub)}</div>` +
      (pair ? `<div class="minis pair">${pairMinis(ts.map(trMons), isHit)}</div>`
        : `<div class="minis">${miniImgs(order.slice(0, 6), isHit)}${order.length > 6 ? `<span class="more">+${order.length - 6}</span>` : ''}</div>`) + '</div></a>';
  }
  // Does a group show for this player (bosses: only the variant for their starter / character)?
  function groupText(g) {
    if (g.boss) { const b = g.boss, m = BOSS_MATE[b.id]; return [bossName(b), b.full, b.place, b.tag, m ? m.b.full : ''].join(' '); }
    return g.list.map(t => [pairOf(t).map(x => x.n).join(' '), trPlace(t), t.r || ''].join(' ')).join(' ');
  }
  function groupMons(g) {
    if (g.boss) return bossMons(g.boss).concat(BOSS_MATE[g.boss.id] ? bossMons(BOSS_MATE[g.boss.id].b) : []);
    const out = [];
    g.list.forEach(t => pairOf(t).forEach(x => x.s.forEach(i => out.push({ p: BSETS[i][0] }))));
    return out;
  }
  function applyTrainers() {
    const list = $('#tr-list');
    if (!list) return;
    const q = norm(trF.q);
    const hits = monHits(q);
    let n = 0, html = '';
    LOCS.forEach(l => {
      const gs = TR_BY_LOC[l.id];
      if (!gs) return;
      const placeHit = !q || norm(l.name).indexOf(q) >= 0;
      let rows = '', c = 0;
      gs.forEach(g => {
        const textHit = placeHit || norm(groupText(g)).indexOf(q) >= 0;
        const monHit = !!hits && groupMons(g).some(x => hits[x.p]);
        if (!textHit && !monHit) return;
        c++;
        rows += trRow(g, monHit ? hits : null, false);
      });
      if (!c) return;
      n += c;
      html += `<div class="tr-group"><a class="group-h link" href="#/loc/${l.id}">${esc(l.name)}<small>${c}</small>${ICON.chev}</a><div class="list">${rows}</div></div>`;
    });
    list.innerHTML = html;
    $('#tr-count').textContent = q ? `${n} trainer${n === 1 ? '' : 's'}` : `${n} trainers, by place in story order. Rematches are on each trainer's page.`;
    $('#tr-empty').hidden = n > 0;
    $('[data-clear="tr-q"]').hidden = !trF.q;
  }

  const PLAN_BTN = `<div class="pl-go"><button type="button" class="btn primary" data-calc="0">${ICON.calc}<span>Plan this battle</span></button></div>`;
  // ---- trainer page
  function renderTrainer(t) {
    const ts = pairOf(t);
    if (ts.length > 1) t = ts[0];
    const g = TR_GROUPS.filter(x => x.list.indexOf(t) >= 0)[0] || { list: [t] };
    const l = LOC[t.loc];
    const img = trSprite(t);
    const sets = trMons(t);
    const all = [].concat.apply([], ts.map(x => x.s));
    const owners = ownerNames(ts.map(x => x.n));
    let h = '<div class="card boss-head' + (ts.length > 1 ? ' pair' : '') + '">';
    if (ts.length > 1) {
      h += pairHead(ts.map(x => ({ img: trImg(x), name: x.n, sub: `${trMons(x).length} Pokémon · ${lvText((l => [Math.min.apply(null, l), Math.max.apply(null, l)])(x.s.map(i => BSETS[i][1])))}`, sets: trMons(x) }))) +
        `<div class="bh-tags">${t.r ? `<span class="tag tag-ver">${esc(t.r)}</span>` : ''}<span class="tag tag-dbl">Double battle</span></div>`;
    } else {
      h += '<div class="bh-top">' + (img ? `<img class="tr px" src="${img}" alt="">` : `<span class="tr-ic">${ICON.person}</span>`) +
        `<div class="bh-mid"><div class="bh-name">${esc(pairName(ts))}</div><div class="bh-full">${esc(trLv(t))} · ${all.length} Pokémon</div>` +
        `<div class="bh-tags">${t.r ? `<span class="tag tag-ver">${esc(t.r)}</span>` : ''}${battleKind(t) ? `<span class="tag tag-dbl">${esc(battleKind(t))}</span>` : ''}${t.v ? verTag(t.v) : ''}</div></div></div>`;
    }
    h += `<div class="bh-where">${ICON.pin}<span>${l ? `<a href="#/loc/${l.id}">${esc(l.name)}</a>` : esc(t.loc)}${t.a ? ' · ' + esc(t.a) : ''}</span>${spotLink(trSpot(t.id))}</div>`;
    const notes = [];
    if (t.note) notes.push(esc(t.note));
    if (t.bag && t.bag.length) notes.push(bagText(t.bag));
    if (ts.length > 1) {
      notes.push(esc(`${ts[0].n} and ${ts[1].n} fight you together in a double battle.`) +
        (TR_MATE[ts[0].id].sight ? ' ' + esc('They stand facing each other, so both spot you at once when you walk between them. If only one of them sees you, you fight that one alone, and the battle planner can do both.') : ''));
    }
    if (MODERN && megaNote(sets)) notes.push(megaNote(sets));
    if (t.b && BOSS[t.b]) notes.push(esc('This is a boss battle. The boss page has every version of it.'));
    if (notes.length) h += `<ul class="bh-notes">${notes.map(x => `<li>${x}</li>`).join('')}</ul>`;
    if (t.b && BOSS[t.b]) h += `<a class="btn small block" href="#/boss/${t.b}">Open the boss page</a>`;
    h += '</div>';
    if (g.list.length > 1) {
      const who = x => (x.n !== g.list[0].n ? shortName(x.n) + ' · ' : '');
      h += '<div class="chips battles">' + g.list.map(x => `<button type="button" class="chip${x === t ? ' on' : ''}" data-tr="${esc(x.id)}">${esc(x.r ? who(x) + x.r : 'First battle')}</button>`).join('') + '</div>';
    }
    h += teamOverview(all);
    pageCalc = { label: pairName(ts) + ' · ' + trPlace(t) + (t.r ? ' · ' + t.r : ''), link: '#/trainer/' + encodeURIComponent(t.id), sets: all.slice(),
      split: ts.length > 1 ? ts[0].s.length : 0, who: ts.length > 1 ? owners : null };
    h += PLAN_BTN;
    let k0 = 0;
    ts.forEach((x, n) => {
      const xs = trMons(x);
      h += `<div class="group-h${ts.length > 1 ? ' owner-h o' + n : ''}">${ts.length > 1 ? esc(x.n) : 'Team'} <small>${xs.length} Pokémon</small></div><div class="sets">` +
        xs.map((s, j) => setCard(s, ts.length === 1 && j === 0 && xs.length > 1, k0 + j, ts.length > 1 ? { name: owners[n], n: n } : null)).join('') + '</div>';
      k0 += xs.length;
    });
    return h;
  }
  // Trainers on a place page
  function locTrainers(l) {
    const gs = TR_BY_LOC[l.id];
    if (!gs || !gs.length) return '';
    const pm = TRV && (gs.reduce((a, g) => a || trSpot(g.boss ? '' : g.list[0].id, g.boss && g.boss.id), null) || {}).m;
    return `<div class="area" id="area-tr"><div class="area-h">Trainers <span class="lv">${gs.length}</span></div><div class="list">` +
      gs.map(g => trRow(g, null, false)).join('') + '</div>' + (pm ? `<a class="btn small it-map" href="#/map/${pm.id}/${l.id},tr">${ICON.map}Show on the map</a>` : '') + '</div>';
  }

  // ---- boss page
  function moveChip(mi, o) {
    o = o || {};
    if (typeof mi !== 'number' || !MOVES[mi]) return `<span class="mvc unknown"><span class="mvn">${esc(mi)}</span></span>`;
    const m = MOVES[mi];
    if (o.two) {
      return `<button type="button" class="mvc two" data-move="${mi}" style="--tc:${TC[m[1]] || '#888'}"><span class="mvn">${esc(m[0])}</span>` +
        `<span class="mvs">${cap(m[1])} · ${CAT_LONG[m[2]] || ''}</span></button>`;
    }
    return `<button type="button" class="mvc" data-move="${mi}" style="--tc:${TC[m[1]] || '#888'}">` +
      (o.pre ? `<span class="mvp">${esc(o.pre)}</span>` : '') + `<span class="mvn">${esc(m[0])}</span>` +
      (o.star ? '<span class="star" title="New for this Pokémon">★</span>' : '') + '</button>';
  }
  function setCard(s, lead, k, owner) {
    const p = mon(s.p), lk = look(p, s.fi);
    const name = formTitle(p, s.fi), href = dexHref(p.id, s.form);
    let h = `<div class="card mset${owner ? ' owned o' + owner.n : ''}"><div class="ms-top"><a class="ms-img" href="${href}"><img class="px" loading="lazy" src="${s.img}" alt=""></a>` +
      `<div class="ms-mid"><div class="ms-name"><a href="${href}">${esc(name)}</a>${lead ? '<span class="lead">Lead</span>' : ''}${owner ? `<span class="owner o${owner.n}">${esc(owner.name)}</span>` : ''}</div>` +
      `<div class="types">${lk.types.map(t => typePill(t, true)).join('')}</div></div><div class="ms-lv"><small>Lv.</small>${s.lv}</div>` +
      (k != null ? `<button type="button" class="ms-calc" data-calc="${k}" aria-label="Open in the planner">${ICON.calc}<span>Calc</span></button>` : '') + '</div>';
    if (!s.full) {
      return h + `<div class="ms-guess"><div class="k">Probable moves</div><div class="ms-moves">${s.mv.map(mi => moveChip(mi, { two: true })).join('')}</div></div>` +
        setStats(s, lk) + '<div class="ms-note">The documentation lists only the species and level here. The moves shown are the last four it learns by level-up, which is what the game gives a Pokémon without a custom moveset.</div></div>';
    }
    const nat = NATURE[s.nat];
    if (GB) {
      h += '<div class="ms-kv">' + (GEN1 ? '' : `<div><span class="k">Item</span><span class="v">${s.item ? itemLink(s.item) : '<span class="muted">None</span>'}</span></div>`) +
        `<div><span class="k">DVs</span><span class="v">${dvText(s.ivs || six(s.iv))}</span></div>` + (s.evs ? `<div><span class="k">Stat Exp.</span><span class="v">${evText(GEN1 ? s.evs.slice(0, 4).concat(0, s.evs[5]) : s.evs)}</span></div>` : '') + '</div>';
    } else h += '<div class="ms-kv">' +
      `<div><span class="k">Item</span><span class="v">${s.item ? itemLink(s.item) : '<span class="muted">None</span>'}</span></div>` +
      `<div><span class="k">Ability</span><span class="v">${s.ab ? `<button type="button" class="ab-link" data-ability="${esc(s.ab)}">${esc(s.ab)}</button>` : '<span class="muted">Not listed</span>'}` +
      `${s.fl & 1 ? ' <span class="tag tag-ver">Complete only</span>' : ''}</span></div>` +
      `<div><span class="k">Nature</span><span class="v">${s.nat ? esc(s.nat) + (nat ? ` <small class="muted">+${STAT_SHORT[nat[0]]} −${STAT_SHORT[nat[1]]}</small>` : '') : '<span class="muted">Not set</span>'}</span></div>` +
      `<div><span class="k">IVs</span><span class="v">${s.iv} <small class="muted">in every stat</small></span></div>` +
      (s.evs ? `<div><span class="k">EVs</span><span class="v">${evText(s.evs)}</span></div>` : '') +
      '</div>';
    h += `<div class="ms-moves">${s.mv.map(mi => moveChip(mi, { two: true })).join('')}</div>`;
    const bf = itemForm(s);
    if (bf != null) {
      const f = p.forms[bf], ab = f.abilities[0];
      h += `<div class="ms-mega"><img class="px" loading="lazy" src="${formSprite(p, f)}" alt=""><div><small>${/^mega/.test(f.key) ? 'Mega Evolves when it first moves' : 'In battle'}</small>` +
        `<b><a href="${dexHref(p.id, f.key)}">${esc(formTitle(p, bf))}</a></b><span class="types">${f.types.map(t => typePill(t, true)).join('')}</span>` +
        `<button type="button" class="ab-link" data-ability="${esc(ab)}">${esc(ab)}</button></div></div>`;
    }
    h += setStats(s, lk, bf == null ? null : p.forms[bf]);
    const notes = [];
    if ((s.fl & 1) && isClassic()) notes.push('This ability is only in the Complete version. In Classic it has one of its usual abilities.');
    if (s.guess) notes.push('No moves are listed; these are its last four level-up moves.');
    if (s.extra) notes.push(s.extra);
    if (notes.length) h += `<div class="ms-note">${notes.map(esc).join('<br>')}</div>`;
    return h + '</div>';
  }
  // The form its item gives a trainer's Pokémon in battle (Mega Evolution), or null
  const itemForm = s => { const l = battleForms({ id: s.p, fi: s.fi, item: s.item, mv: s.mv, lk: s.form }).filter(i => BY_ITEM.test(mon(s.p).forms[i].key)); return l.length ? l[0] : null; };
  const megaNote = sets => (sets.filter(s => { const i = itemForm(s); return i != null && /^mega/.test(mon(s.p).forms[i].key); }).length > 1 ? 'Only one of these Pokémon can Mega Evolve in a battle, the first one that moves.' : '');
  // Stats of a trainer's Pokémon at its level. Without a known nature: the range from a lowering to a raising nature.
  const evText = ev => STAT_ABBR.map((x, k) => [ev[k], x]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).map(x => x.join(' ')).join(' · ');
  function setStats(s, lk, bf) {
    const iv = s.ivs || six(s.iv), ev = s.evs || six(0);
    const st = n => statsAt(lk.stats, s.lv, iv, ev, n, s.p), fst = bf ? statsAt(bf.stats, s.lv, iv, ev, s.nat, s.p) : null;
    let vals;
    if (GB || NATURES.indexOf(s.nat) >= 0) vals = st(s.nat).map(String);
    else {
      const all = NATURES.map(st), lo = all[0].slice(), hi = all[0].slice();
      all.forEach(a => a.forEach((v, k) => { lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); }));
      vals = lo.map((v, k) => (v === hi[k] ? String(v) : `${v}–${hi[k]}`));
    }
    const nat = !GB && NATURES.indexOf(s.nat) < 0 ? 'Nature unknown: lowest to highest' : '';
    return `<div class="ms-stats"><div class="mst-row mst-h"><span></span>${perStat(k => `<span>${STAT_ABBR[k]}</span>`)}</div>` +
      `<div class="mst-row mst-base"><span>Base</span>${perStat(k => `<span>${lk.stats[k]}</span>`)}</div>` +
      `<div class="mst-row mst-val${GB || NATURES.indexOf(s.nat) >= 0 ? '' : ' range'}"><span>Lv. ${s.lv}</span>${perStat(k => `<span>${vals[k]}</span>`)}</div>` +
      (fst ? `<div class="mst-row mst-val mst-form"><span>${bf.key === 'crowned' ? 'Form' : cap(bf.key.split('-')[0])}</span>${perStat(k => `<span>${fst[k]}</span>`)}</div>` : '') +
      `<div class="mst-note">${GB ? `With these DVs and ${s.evs ? 'this' : 'no'} Stat Exp.` : [nat, `IVs ${s.iv}${s.ivGuess ? ' (assumed)' : ''}`, s.evs ? 'with its EVs' : 'no EVs'].filter(Boolean).join(' · ')}</div></div>`;
  }
  // The items a trainer uses in battle
  function bagText(bag) {
    const cnt = {};
    bag.forEach(x => { cnt[x] = (cnt[x] || 0) + 1; });
    return 'Uses items in battle: ' + Object.keys(cnt).map(x => (cnt[x] > 1 ? cnt[x] + ' × ' : '') + itemLink(x)).join(', ') + '.';
  }
  function teamOverview(ids) {
    const sets = ids.map(bset);
    const weak = [], atk = {};
    TYPES.forEach(a => {
      let n = 0;
      sets.forEach(s => {
        const lk = look(mon(s.p), s.fi);
        let m = 1;
        lk.types.forEach(d => { m *= CHART[a][d]; });
        const ab = s.ab || (lk.abilities.length === 1 ? lk.abilities[0] : null);
        const fx = ab ? AB_FX[ab] : null;
        if (fx && fx.wg) { if (m < 2) m = 0; } else if (fx && fx.m[a] != null) m *= fx.m[a];
        if (m > 1) n++;
      });
      if (n) weak.push([a, n]);
    });
    weak.sort((x, y) => y[1] - x[1]);
    sets.forEach(s => {
      const seen = {};
      s.mv.forEach(mi => {
        const m = typeof mi === 'number' ? MOVES[mi] : null;
        if (m && m[2] !== 'status' && !seen[m[1]]) { seen[m[1]] = 1; atk[m[1]] = (atk[m[1]] || 0) + 1; }
      });
    });
    const atkList = Object.keys(atk).sort((x, y) => atk[y] - atk[x]);
    const many = sets.length > 1;
    const pill = (t, n) => `<span class="tcount">${typePill(t, true)}${many ? `<b>${n}</b>` : ''}</span>`;
    const top = many ? weak.filter(w => w[1] >= 2).slice(0, 8) : weak;
    let h = '<div class="card"><h2>Team overview</h2><div class="ov">' +
      `<div class="ol">Weak to</div><div class="types">${(top.length ? top : weak.slice(0, 6)).map(w => pill(w[0], w[1])).join('') || '<span class="muted">No weakness</span>'}</div>`;
    if (atkList.length) h += `<div class="ol">Their attacks</div><div class="types">${atkList.map(t => pill(t, atk[t])).join('')}</div>`;
    if (many) h += `<div class="ov-note">Numbers show how many of their ${sets.length} Pokémon.</div>`;
    return h + '</div></div>';
  }
  function variantRow(v, sel, b) {
    const label = [];
    if (v.s && sel.needS) label.push(`you picked ${starterOf(v.s)[2]}`);
    if (v.w && sel.needW) label.push(`you play as ${cap(opponentOf(v.w))}`);
    if (v.ver && sel.needV) label.push(`you play ${VER_LABEL[v.ver]}`);
    const extra = [v.spr && / \/ /.test(b.name) ? cap(v.spr) : '', variantKind(b, v)].filter(Boolean).join(' · ');
    return `<button type="button" class="variant"${v.s ? ` data-starter="${v.s}"` : ''}${v.w ? ` data-hero="${opponentOf(v.w)}"` : ''}${v.ver && sel.needV ? ` data-side="${v.ver}"` : ''}>` +
      `<span class="vl">${esc(cap('If ' + label.join(' and ')))}${extra ? `<small> · ${esc(extra)}</small>` : ''}</span><span class="minis">${miniImgs(v.m.map(bset))}</span></button>`;
  }
  function renderBoss(b, e) {
    const sel = bossVariants(b);
    const lvl = bossLv(b);
    const where = (b.loc && LOC[b.loc] ? `<a href="#/loc/${b.loc}">${esc(b.place)}</a>` : esc(b.place)) + (b.round ? ' · ' + esc(b.round) : '') + (lvl ? ' · ' + lvl : '');
    const mate0 = BOSS_MATE[b.id] && BOSS_MATE[b.id].b;
    const tv0 = sel.list[0], mv0 = mate0 ? bossVariants(mate0).list[0] : null;
    let h = '<div class="card boss-head' + (mate0 && tv0 && mv0 ? ' pair' : '') + '">' +
      (mate0 && tv0 && mv0 ? pairHead([
        { img: `<img class="tr px" src="${bossImg(b)}" alt="">`, name: bossFull(b), sub: `${tv0.m.length} Pokémon`, sets: tv0.m.map(bset) },
        { img: `<img class="tr px" src="${bossImg(mate0)}" alt="">`, name: bossFull(mate0), sub: `${mv0.m.length} Pokémon`, sets: mv0.m.map(bset) }]) +
        `<div class="bh-tags">${bossTag(b)}<span class="tag tag-dbl">Double battle</span>${b.sec === 'post' ? '<span class="tag tag-post">Postgame</span>' : ''}</div>`
      : '<div class="bh-top">' + `<img class="tr px" src="${bossImg(b)}" alt="">` +
      `<div class="bh-mid"><div class="bh-name">${esc(bossName(b))}</div><div class="bh-full">${esc(bossFull(b))}</div>` +
      `<div class="bh-tags">${bossTag(b)}${BOSS_MATE[b.id] ? '<span class="tag tag-dbl">Double battle</span>' : bossKind(b) ? `<span class="tag tag-dbl">${esc(bossKind(b))}</span>` : ''}${b.sec === 'post' ? '<span class="tag tag-post">Postgame</span>' : ''}</div></div></div>`) +
      `<div class="bh-where">${ICON.pin}<span>${where}</span>${spotLink(trSpot('', b.id))}</div>` +
      (b.note.length ? `<ul class="bh-notes">${b.note.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : '') + '</div>';
    if (sel.hasS || sel.hasW || sel.hasV) {
      const need = sel.needS || sel.needW || sel.needV;
      const what = [sel.needS ? 'your starter' : '', sel.needW ? 'who you play as' : '', sel.needV ? 'your version' : ''].filter(Boolean);
      const ask = `Pick ${what.join(' and ')} to see the right team.`;
      h += `<div class="card setup${need ? ' need' : ''}">${need ? `<div class="setup-ask">${ask}</div>` : ''}${gamePickers(sel.hasS, sel.hasW, sel.hasV)}</div>`;
    }
    if (sel.needS || sel.needW || sel.needV) {
      const rank = v => (v.s ? STARTERS.map(x => x[0]).indexOf(v.s) * 4 : 0) + (v.w && HEROES.length && opponentOf(v.w) === HEROES[1][0] ? 1 : 0) +
        (v.ver ? VERSIONS.map(x => x[0]).indexOf(v.ver) * 2 : 0);
      const list = sel.list.slice().sort((a, b) => rank(a) - rank(b));
      return h + `<div class="group-h">${list.length} possible teams</div><div class="card">${list.map(v => variantRow(v, sel, b)).join('')}</div>`;
    }
    let tv = sel.list[0];
    const lab = b.v.some(v => v.lab);
    if (b.rand || lab) {
      const k = Math.max(0, Math.min(e.team || 0, b.v.length - 1));
      tv = b.v[k];
      h += `<div class="group-h">${lab ? 'His Eevee evolved into' : 'Which team?'} <small>Tap the one you see</small></div>` + '<div class="card teams">' + b.v.map((v, j) =>
        `<button type="button" class="team-pick${j === k ? ' on' : ''}" data-team="${j}"><span class="tl">${v.lab ? esc(v.lab) : `Team ${j + 1}`}</span><span class="minis">${miniImgs(v.m.map(bset))}</span></button>`).join('') + '</div>';
    }
    if (!tv) return h + '<div class="empty">No team found.</div>';
    // Double battle against two bosses: both teams on the page
    const mate = BOSS_MATE[b.id] && BOSS_MATE[b.id].b;
    const mv = mate ? bossVariants(mate).list[0] : null;
    const allSets = tv.m.concat(mv ? mv.m : []);
    h += teamOverview(allSets);
    const owners = mv ? ownerNames([bossName(b), bossName(mate)]) : null;
    pageCalc = { label: (mate ? `${bossName(b)} & ${bossName(mate)}` : bossName(b)) + ' · ' + b.place + (b.round ? ' · ' + b.round : ''), link: '#/boss/' + b.id, sets: allSets.slice(),
      split: mv ? tv.m.length : 0, who: owners };
    if (b.cat !== 'partner') h += PLAN_BTN;
    const mega = MODERN ? megaNote(tv.m.map(bset)) : '';
    h += `<div class="group-h${mv ? ' owner-h o0' : ''}">${mate ? esc(bossFull(b)) : b.cat === 'partner' ? 'Their team' : 'Team'} <small>${tv.m.length} Pokémon</small></div>${tv.bag ? `<div class="mini-note">${bagText(tv.bag)}</div>` : ''}${mega ? `<div class="mini-note">${mega}</div>` : ''}<div class="sets">` +
      tv.m.map((i, j) => setCard(bset(i), !mate && j === 0 && b.cat !== 'partner' && tv.m.length > 1, j, mv ? { name: owners[0], n: 0 } : null)).join('') + '</div>';
    if (mv) {
      h += `<div class="group-h owner-h o1"><a href="#/boss/${mate.id}">${esc(bossFull(mate))}</a> <small>${mv.m.length} Pokémon · fights together with ${esc(bossName(b))}</small></div>${mv.bag ? `<div class="mini-note">${bagText(mv.bag)}</div>` : ''}<div class="sets">` +
        mv.m.map((i, j) => setCard(bset(i), false, tv.m.length + j, { name: owners[1], n: 1 })).join('') + '</div>';
    }
    return h;
  }
  function moveSheet(mi) {
    const m = MOVES[mi];
    if (!m) return;
    openSheet(() => `<h3>Move</h3><div class="sheet-info"><div class="si-name">${esc(m[0])}</div>` +
      `<div class="si-tags">${typePill(m[1])}<span class="cat cat-${m[2]}">${CAT[m[2]] || esc(m[2])}</span></div>` +
      `<div class="si-stats"><span>Power<b>${m[3] == null ? '—' : m[3]}</b></span><span>Accuracy<b>${m[4] == null ? '—' : m[4]}</b></span><span>PP<b>${m[5] == null ? '—' : m[5]}</b></span></div>` +
      `<p>${esc(m[6] || '')}</p>${moveHist(mi)}</div><div class="actions"><button type="button" class="btn primary" data-act="close">Close</button></div>`,
    ev => { if (ev.target.closest('[data-act]')) closeSheet(); });
  }
  // ---- items: what they do
  const itemKey = n => String(n).replace(/[éÉ]/g, 'e').toLowerCase().replace(/[^a-z0-9]/g, '');
  const ITEM_BY_KEY = {};
  Object.keys(D.items || {}).forEach(n => { ITEM_BY_KEY[itemKey(n)] = n; });
  const itemLink = n => `<button type="button" class="ab-link" data-item="${esc(n)}">${esc(n)}</button>`;
  // Item icons (img/item_icons.png, 32x32 cells) and the items wild Pokémon hold in this game
  // Gen 5 items have their own atlas (img/item_icons5.png); their Black / White names map to the Platinum icon
  const ICONS = window.ITEMICON || { n: 32, i: {} };
  const ICONS5 = window.ITEMICON5 || { n: 8, i: {}, alias: {} };
  // Items only the Gen 3 games have (img/item_icons3.png, items3.js), and what items do in those games
  const ICONS3 = window.ITEMICON3 || { n: 8, i: {} };
  // Items of the Game Boy games (items2.js) and those only the other Gen 4 games have (items4.js)
  // Heartfelt Gold has its own icons and texts for everything in it (items_hfg.js)
  const ICON_SETS = HFG && window.ITEMICON_HFG ? [[window.ITEMICON_HFG, 'img/item_icons_hfg.png'], [ICONS, 'img/item_icons.png'], [window.ITEMICON4 || { n: 8, i: {} }, 'img/item_icons4.png']] : (GB ? [[window.ITEMICON2 || { n: 8, i: {} }, 'img/item_icons2.png']] : []).concat([[ICONS, 'img/item_icons.png']], DP || HG ? [[window.ITEMICON4 || { n: 8, i: {} }, 'img/item_icons4.png']] : GEN5 ? [[ICONS5, 'img/item_icons5.png']] : GEN3 ? [[ICONS3, 'img/item_icons3.png']] : []);
  const ITEMFX = GB ? Object.assign({}, GEN1 ? window.ITEMFX1 : window.ITEMFX2, (window.ITEMFX_GB || {})[GAME]) : Object.assign({}, window.ITEMFX, GEN3 ? window.ITEMFX3 : HG ? window.ITEMFX4 : null, HFG ? window.ITEMFX_HFG : null);
  // Gen 3 and 5 TMs teach other moves than in Platinum: the disc with the color of the move's type
  const DISC = { dragon: 'tm02', psychic: 'tm04', poison: 'tm06', fighting: 'tm08', ice: 'tm14', normal: 'tm15', water: 'tm03', grass: 'tm22',
    electric: 'tm24', ground: 'tm26', ghost: 'tm30', fire: 'tm35', rock: 'tm39', flying: 'tm40', dark: 'tm41', steel: 'tm47', bug: 'tm62' };
  function iconKey(n) {
    const k = itemKey(n), t = TABLES && /^[th]m\d\d\d?$/.test(k) && D.tms ? D.tms[k.toUpperCase()] : null;
    if (t) {
      const mv = MOVES[MOVE_BY_NAME[t.move]], d = mv && DISC[mv[1]];
      return k[0] === 'h' && mv && mv[1] === 'water' ? 'hm03' : k[0] === 't' && d ? d : k;
    }
    return ICONS.i[k] == null && ICONS5.alias && ICONS5.alias[k] ? ICONS5.alias[k] : k;
  }
  function itIcon(n, s) {
    const k = iconKey(n), set = ICON_SETS.filter(a => a[0].i[k] != null)[0];
    if (!set) return '';
    const A = set[0], c = A.i[k], img = A === ICONS ? '' : `background-image:url(${set[1]});`;
    s = s || 24;
    return `<span class="iic" aria-hidden="true" style="${img}width:${s}px;height:${s}px;background-size:${A.n * s}px auto;` +
      `background-position:-${(c % A.n) * s}px -${Math.floor(c / A.n) * s}px"></span>`;
  }
  const HELD = D.held || ((window.HELD || {})[PT ? 'pt' : 'rp']) || {};
  // Held items with another rate in each version (Diamond / Pearl)
  Object.keys(D.heldV || {}).forEach(id => {
    const o = D.heldV[id], own = settings.side ? o[settings.side] : null, all = [].concat.apply([], VERSIONS.map(v => o[v[0]] || []));
    HELD[id] = own || uniq(all.map(x => x[0])).map(n => { const r = all.filter(x => x[0] === n).map(x => x[1]).sort((a, b) => a - b); return [n, uniq([r[0], r[r.length - 1]]).join('–')]; });
  });
  // What one form holds (Heartfelt Gold: HELD['27:alola']; an empty list means it holds nothing)
  const heldOf = (id, key) => HELD[key ? id + ':' + key : id] || HELD[id] || [];
  const heldChips = (id, key) => heldOf(id, key).map(x => `<button type="button" class="hl-item" data-item="${esc(x[0])}">${itIcon(x[0], 24)}<span>${esc(x[0])}</span><b>${x[1]}%</b></button>`).join('');
  // The Pokémon of a place that may hold an item: wild slots, then legendaries and static encounters
  function locHeld(l) {
    const ids = [], seen = {};
    const add = (id, key) => {
      const fk = HFG ? formKey(mon(id), key) : '', k = id + ':' + fk;
      if (heldOf(id, fk).length && !seen[k]) { seen[k] = 1; ids.push([id, fk]); }
    };
    l.areas.forEach(a => a.t.forEach(t => { if (!TABLES || sideOk(t.v)) t.s.forEach(s => add(s[0], s[4])); }));
    (l.specials || []).forEach(s => { if (s.kind === 'legendary' || s.kind === 'static') s.mons.forEach(id => add(id, s.form)); });
    return ids;
  }
  function heldCard(ids) {
    return `<div class="area" id="area-held"><div class="area-h">Held items <small class="muted">&nbsp;${ids.length} Pokémon here may hold one</small></div><div class="card held-list">` +
      ids.map(x => `<div class="hl-row"><a class="hl-mon" href="${dexHref(x[0], x[1])}"><img class="px" loading="lazy" src="${spr(x[0], x[1])}" alt=""><span>${esc(formTitle(mon(x[0]), formIdx(mon(x[0]), x[1])))}</span></a>` +
        `<div class="hl-items">${heldChips(x[0], x[1])}</div></div>`).join('') +
      `</div><div class="mini-note">Wild Pokémon sometimes hold an item: catch them, or take it with Thief${GEN2 ? '' : ' or Covet'}. Tap an item to see what it does.` +
      (HACK && !RP && !HFG ? ` ${esc(GAME_NAME.replace(' / ', ' and '))} change${VERSIONS.length ? '' : 's'} some of the items wild Pokémon hold.` : '') + '</div></div>';
  }
  // "Ability · Item · Nature" with the ability and the item tappable
  // Nature shown in lists; Gen 1 and 2 have none
  const natOf = m => (GB ? '' : m.nat);
  const subLinks = (ab, item, rest) => [ab ? `<button type="button" class="ab-link" data-ability="${esc(ab)}">${esc(ab)}</button>` : '',
    item ? itemLink(item) : '', esc(rest || '')].filter(Boolean).join(' · ');
  // What an item does, where to find it and who holds it (the body of its sheet)
  function itemInfo(n, onMap) {
    const k = itemKey(n), fx = ITEMFX[k] || null;
    const tm = /^[TH]M\d\d\d?$/.test(n) && D.tms ? D.tms[n] : null;
    const evos = tm ? [] : (D.evolutions || []).filter(e => e.methods.some(m => itemKey(m).indexOf(k) >= 0));
    // A TM or HM: the move of this game (Renegade Platinum changed some), not the item's own texts
    const mi = tm ? MOVE_BY_NAME[tm.move] : null, mv = mi != null ? MOVES[mi] : null;
    let effect = tm ? `Teaches ${tm.move} to a compatible Pokémon.` : fx ? fx[1] : '';
    const game = tm ? '' : fx ? fx[2] : '';
    if (evos.length && /^(Evolves|Traded on)/.test(effect)) effect = '';
    const where = tm ? `${tm.where} (${tm.how})` : D.items && (D.items[n] || D.items[ITEM_BY_KEY[k]]);
    let h = '';
    if (effect) h += `<p>${esc(effect)}</p>`;
    if (mv) {
      h += `<div class="si-move"><span class="si-tags">${typePill(mv[1])}<span class="cat cat-${mv[2]}">${CAT[mv[2]] || esc(mv[2])}</span></span>` +
        `<span class="si-stats"><span>Power<b>${mv[3] == null ? '—' : mv[3]}</b></span><span>Accuracy<b>${mv[4] == null ? '—' : mv[4]}</b></span><span>PP<b>${mv[5] == null ? '—' : mv[5]}</b></span></span>` +
        (mv[6] ? `<span class="si-mdesc">${esc(mv[6])}</span>` : '') + '</div>';
    }
    if (game) h += `<p class="si-game">${effect ? '<span>In the game</span>' : ''}${esc(game)}</p>`;
    if (!effect && !game) h += '<p>No description available.</p>';
    if (evos.length) {
      h += '<div class="si-h">Evolution</div><ul class="si-list">' + evos.map(e => `<li>${evoLink(e, 0)} → ${evoLink(e, 1)} <small class="muted">${esc(e.methods.join(' or '))}</small></li>`).join('') + '</ul>';
    }
    if (where) h += `<div class="si-h">Where to find it</div><p class="si-where">${esc(where)}</p>`;
    // those found in the most places first when there are many forms and holders (Heartfelt Gold)
    const holders = Object.keys(HELD).filter(id => HELD[id].some(x => itemKey(x[0]) === k)).map(id => {
      const a = id.split(':'), p = mon(+a[0]), i = formIdx(p, a[1]);
      return { p: p, i: i, x: HELD[id].find(y => itemKey(y[0]) === k), f: findOf(p, i) };
    });
    const wildHolders = HFG ? holders.filter(o => o.f.some(e => e.areas.length || e.sp.some(s => s.kind === 'legendary' || s.kind === 'static'))) : holders;
    if (wildHolders.length) {
      h += '<div class="si-h">Held by wild Pokémon</div><ul class="si-list">' + wildHolders.map(o =>
        `<li>${monLink(o.p.id, o.i)} <small class="muted">${o.x[1]}%${o.f.length ? ` · found in ${o.f.length} place${o.f.length === 1 ? '' : 's'}` : ''}</small></li>`).join('') + '</ul>';
    }
    if (!onMap) h += itemSpots(n);
    return h;
  }
  function itemSheet(n) {
    const fx = ITEMFX[itemKey(n)] || null, name = fx && !TABLES ? fx[0] : n;
    const h = `<h3>Item</h3><div class="sheet-info"><div class="si-name si-item">${itIcon(name, 32)}<span>${esc(tmName(name))}</span></div>` + itemInfo(n, false);
    openSheet(() => h + '</div><div class="actions"><button type="button" class="btn primary" data-act="close">Close</button></div>',
      ev => { if (ev.target.closest('[data-act], a')) closeSheet(); });
  }
  function itemClick(ev) {
    const b = ev.target.closest('[data-item]');
    if (!b) return false;
    ev.preventDefault();
    itemSheet(b.getAttribute('data-item'));
    return true;
  }
  function abilitySheet(a) {
    openSheet(() => `<h3>Ability</h3><div class="sheet-info"><div class="si-name">${esc(a)}</div><p>${esc(D.abilities[a] || 'No description available.')}</p></div>` +
      '<div class="actions"><button type="button" class="btn primary" data-act="close">Close</button></div>',
    ev => { if (ev.target.closest('[data-act]')) closeSheet(); });
  }

  // Trainer sets on the open boss or trainer page, for their Calc buttons
  let pageCalc = null;

  // ---------------------------------------------------------------- team
  const NATURES = CALC.NATURES;
  const clampInt = (v, lo, hi, d) => { v = parseInt(v, 10); return isNaN(v) ? d : Math.max(lo, Math.min(hi, v)); };
  const natLabel = n => { const x = CALC.NATURE[n]; return x ? ` (+${STAT_ABBR[x[0]]} −${STAT_ABBR[x[1]]})` : ' (neutral)'; };
  // IVs that are not known (flag ivu): the average is used until the stats are typed in
  const IV_AVG = GB ? 8 : 15;
  function newMon(id, lv, form) {
    const p = mon(id), level = lv || 5, fi = form || 0;
    return { id: id, fi: fi, nick: '', lv: level, nat: 'Hardy', ab: look(p, fi).abilities[0] || '', item: '',
      mv: defaultMoves(p, fi, level), iv: six(IV_AVG), ivu: true, ev: six(0), st: null, uid: newUid() };
  }
  // m.lk: its look, one without values of its own, like Shellos's East Sea or a female Unfezant
  const hasLook = (id, k) => typeof k === 'string' && !!k && (COSMETIC[id] || []).indexOf(k) >= 0;
  const monImg = m => { const p = mon(m.id); return m.fi && p.forms ? formSprite(p, p.forms[m.fi]) : spr(p.id, m.lk); };
  function cleanMon(m) {
    if (!m || typeof m !== 'object' || !(m.id >= 1 && m.id <= MON.length)) return null;
    const p = mon(m.id);
    const o = {
      id: m.id,
      fi: p.forms ? clampInt(m.fi, 0, p.forms.length - 1, 0) : 0,
      nick: typeof m.nick === 'string' ? m.nick.slice(0, 12) : '',
      lv: clampInt(m.lv, 1, 100, 5),
      nat: NATURES.indexOf(m.nat) >= 0 ? m.nat : 'Hardy',
      ab: typeof m.ab === 'string' ? m.ab : '',
      item: typeof m.item === 'string' ? m.item : '',
      mv: (Array.isArray(m.mv) ? m.mv : []).filter(x => typeof x === 'number' && MOVES[x]).slice(0, 4),
      iv: Array.isArray(m.iv) && m.iv.length === 6 ? m.iv.map(x => clampInt(x, 0, IV_MAX, IV_AVG)) : six(IV_AVG),
      ev: Array.isArray(m.ev) && m.ev.length === 6 ? m.ev.map(x => clampInt(x, 0, EV_MAX, 0)) : six(0),
      st: Array.isArray(m.st) && m.st.length === 6 && m.st.every(x => x > 0) ? m.st.map(x => clampInt(x, 1, 999, 1)) : null
    };
    ['guess', 'natUnknown', 'abUnknown', 'ivGuess', 'ivu', 'evGuess'].forEach(k => { if (m[k]) o[k] = true; });
    // Runs: an id (links a Nuzlocke encounter to its Pokémon), where it was met, IV ranges, how it fainted
    o.uid = typeof m.uid === 'string' && m.uid ? m.uid.slice(0, 24) : newUid();
    if (hasLook(m.id, m.lk)) o.lk = m.lk;
    if (typeof m.sv === 'string' && m.sv) o.sv = m.sv.slice(0, 20);      // read from a save file: which Pokémon there it is
    if (typeof m.met === 'string' && m.met) o.met = m.met.slice(0, 80);
    if (m.metLv) o.metLv = clampInt(m.metLv, 1, 100, 5);
    if (Array.isArray(m.ivr) && m.ivr.length === 6 && m.ivr.every(x => Array.isArray(x) && x.length === 2)) o.ivr = m.ivr.map(x => [clampInt(x[0], 0, 31, 0), clampInt(x[1], 0, 31, 31)]);
    if (typeof m.cause === 'string' && m.cause) o.cause = m.cause.slice(0, 80);
    if (m.died) o.died = +m.died || 0;
    return o;
  }
  // ---------------------------------------------------------------- runs: teams and Nuzlockes of every game, one active at a time
  const ENC_OUT = { caught: 'Caught', ko: 'Knocked out', fled: 'Ran away' };
  const RUN_KIND = { team: 'Run', nuz: 'Nuzlocke' };
  const newUid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  function newRun(g, kind, name, mons) {
    const now = Date.now();
    return { id: newUid(), name: name || (kind === 'nuz' ? 'Nuzlocke' : 'My run'), game: g, kind: kind === 'nuz' ? 'nuz' : 'team',
      created: now, used: now, team: mons || [], box: [], dead: [], enc: {}, opts: { ask: true, dupes: true }, bag: null, badges: null, plans: [] };
  }
  function cleanBag(b) {
    if (!b || typeof b !== 'object' || Array.isArray(b)) return null;
    const o = {};
    Object.keys(b).slice(0, 1200).forEach(k => { const n = b[k] | 0; if (n > 0) o[k.slice(0, 40)] = Math.min(n, 9999); });
    return o;
  }
  // A run of any game, checked only for its shape (the Pokémon of the active run are checked against this game's data)
  function looseRun(r) {
    if (!r || typeof r !== 'object' || typeof r.id !== 'string' || !r.id || !GAMES[r.game]) return null;
    const arr = a => (Array.isArray(a) ? a.filter(m => m && typeof m === 'object' && typeof m.id === 'number') : []);
    return {
      id: r.id.slice(0, 40), name: String(r.name || 'My run').slice(0, 40), game: r.game, kind: r.kind === 'nuz' ? 'nuz' : 'team',
      created: +r.created || Date.now(), used: +r.used || +r.created || Date.now(),
      team: arr(r.team).slice(0, 6), box: arr(r.box).slice(0, 1000), dead: arr(r.dead).slice(0, 1000),
      enc: r.enc && typeof r.enc === 'object' && !Array.isArray(r.enc) ? r.enc : {},
      opts: Object.assign({ ask: true, dupes: true }, r.opts && typeof r.opts === 'object' ? r.opts : {}),
      // a Nuzlocke started from another game: its starter joins the team when its game opens
      pend: typeof r.pend === 'string' ? r.pend.slice(0, 20) : '',
      // from its save file: the bag { item or TM: how many } and the number of Badges. And the plans of the battle planner
      bag: cleanBag(r.bag), badges: typeof r.badges === 'number' ? Math.max(0, Math.min(16, r.badges | 0)) : null, plans: Array.isArray(r.plans) ? r.plans.slice(0, 40) : []
    };
  }
  // A run starts with its first Pokémon: one without Pokémon and encounters is never kept or shown
  const emptyRun = r => !r.team.length && !r.box.length && !r.dead.length && !Object.keys(r.enc).length && !r.pend;
  const runs = (() => { const a = store.get('runs', null); return Array.isArray(a) ? a : []; })().map(looseRun).filter(r => r && !emptyRun(r));
  if (!store.get('runsV', 0)) {
    // First start with runs: the team of each game (app version 2.0) becomes a run
    GAMES.order.forEach(g => {
      const t = store.get(gkOf(g, 'team'), null);
      if (Array.isArray(t) && t.length && !runs.some(r => r.game === g)) runs.push(looseRun(newRun(g, 'team', 'My run', t)));
    });
    store.set('runsV', 1);
  }
  if (store.get('runsV', 0) < 2) {
    // Up to version 3.4 a Pokémon added by hand started with 31 in every IV: those were never known
    runs.forEach(r => ['team', 'box', 'dead'].forEach(k => r[k].forEach(m => {
      if (!m.sv && !m.ivr && !m.st && Array.isArray(m.iv) && m.iv.length === 6 && m.iv.every(x => x === 31)) { m.iv = six(IV_AVG); m.ivu = true; }
    })));
    store.set('runs', runs);
    store.set('runsV', 2);
  }
  const byUsed = (a, b) => b.used - a.used;
  // The run being played: the one asked for, the last active one, else the last one of this game. Without any, an empty
  // one that saveRuns() keeps as soon as it has a Pokémon.
  const askRun = BOOT.run ? BOOT.run.id : store.get('activeRun', '');
  const runName = (g, kind, name) => {
    const base = name || (kind === 'nuz' ? 'Nuzlocke' : 'My run'), has = runs.filter(r => r.game === g).map(r => r.name);
    let n = 1;
    while (has.indexOf(n > 1 ? `${base} ${n}` : base) >= 0) n++;
    return n > 1 ? `${base} ${n}` : base;
  };
  const RUN = runs.filter(r => r.id === askRun && r.game === GAME)[0] || (BOOT.run && BOOT.run.game === GAME && looseRun(BOOT.run)) ||
    runs.filter(r => r.game === GAME).sort(byUsed)[0] || newRun(GAME, 'team', runName(GAME, 'team'));
  {
    const cl = a => a.map(cleanMon).filter(Boolean);
    RUN.team = cl(RUN.team).slice(0, 6); RUN.box = cl(RUN.box); RUN.dead = cl(RUN.dead);
    const e = {};
    Object.keys(RUN.enc).forEach(k => {
      const x = RUN.enc[k];
      if (x && x.p >= 1 && x.p <= MON.length && ENC_OUT[x.s]) e[k] = Object.assign({ p: x.p, s: x.s, uid: typeof x.uid === 'string' ? x.uid : '', lv: x.lv | 0 }, typeof x.f === 'string' ? { f: x.f } : {});
    });
    RUN.enc = e;
    if (RUN.pend) {
      const st = STARTERS.filter(x => x[0] === RUN.pend)[0];
      if (st && RUN.team.length < 6 && MON[st[1] - 1]) { const m = newMon(st[1], 5); m.met = 'starter'; m.metLv = 5; RUN.team.push(m); }
      RUN.pend = '';
    }
  }
  const NUZ = RUN.kind === 'nuz';
  const team = RUN.team;
  const hasRun = () => runs.indexOf(RUN) >= 0;
  const saveRuns = () => {
    if (switching) return; // the next start of the app has them already
    const i = runs.indexOf(RUN), none = emptyRun(RUN);
    if (none && i >= 0) runs.splice(i, 1);
    if (!none && i < 0) runs.push(RUN);
    RUN.team.forEach(m => { m.pic = monImg(m); });      // the list of runs also shows it while another game is open
    store.set('runs', runs);
    store.set('activeRun', none ? null : RUN.id);
  };
  saveRuns();
  const saveTeam = () => { RUN.used = Date.now(); saveRuns(); rendered.team = false; rendered.loc = false; topKey = ''; };
  function findMon(uid) {
    if (!uid) return null;
    let f = null;
    ['team', 'box', 'dead'].forEach(k => RUN[k].forEach((m, i) => { if (!f && m.uid === uid) f = { list: k, i: i, m: m }; }));
    return f;
  }
  const formName = m => formTitle(mon(m.id), m.fi);
  const monHref = m => { const p = mon(m.id); return dexHref(m.id, m.fi && p.forms ? p.forms[m.fi].key : ''); };
  const monName = m => m.nick || formName(m);
  const monTypes = m => look(mon(m.id), m.fi).types;
  function monStats(m) {
    if (m.st) return m.st.slice();
    return statsAt(look(mon(m.id), m.fi).stats, m.lv, m.iv, m.ev, m.nat, m.id);
  }
  const defaultLv = () => (team.length ? Math.max.apply(null, team.map(m => m.lv)) : 5);
  // Puts a Pokémon into the team, or into the box when the team is full. Returns its page
  function putInRun(m, dest) {
    const list = dest === 'team' && team.length < 6 ? 'team' : 'box';
    RUN[list].push(m);
    return list;
  }

  // A Pokémon of the run in a list: a tap opens its sheet (monSheet)
  function monCard(m, list, i) {
    const lk = look(mon(m.id), m.fi);
    const sub = list === 'dead' ? [m.cause, metText(m)].filter(Boolean).join(' · ') || 'Fainted' : [m.ab, m.item, m.ivu ? IVN + 's not known' : ''].filter(Boolean).join(' · ');
    return `<button type="button" class="mc${list === 'dead' ? ' dead' : ''}" data-mon="${list}:${i}"><img class="px" loading="lazy" src="${monImg(m)}" alt="">` +
      `<span class="mc-mid"><span class="mc-n">${esc(monName(m))}<small>Lv. ${m.lv}</small></span>` +
      `<span class="mc-s">${esc(sub)}</span>` +
      (list === 'team' ? `<span class="mc-m">${m.mv.length ? m.mv.map(mi => `<i style="--tc:${TC[MOVES[mi][1]] || '#888'}">${esc(MOVES[mi][0])}</i>`).join('') : '<em>No moves yet</em>'}</span>` : '') + '</span>' +
      `<span class="types">${lk.types.map(t => typePill(t, true)).join('')}</span></button>`;
  }
  // Everything about one Pokémon of the run, and everything to do with it
  function monSheet(list, i) {
    const m = RUN[list][i];
    if (!m) return;
    const p = mon(m.id), lk = look(p, m.fi), st = monStats(m);
    const b = (k, ic, label, cls) => `<button type="button" class="btn${cls ? ' ' + cls : ''}" data-do="${k}">${ICON[ic]}<span>${label}</span></button>`;
    const met = metText(m);
    openSheet(() => `<div class="ms-head"><img class="px" src="${monImg(m)}" alt=""><div><div class="ms-n">${esc(monName(m))}${m.nick ? ` <small>${esc(formName(m))}</small>` : ''}</div>` +
      `<div class="types">${lk.types.map(t => typePill(t, true)).join('')}</div><div class="tm-sub">${subLinks(m.ab, m.item, natOf(m))}</div>` +
      (met || m.cause ? `<div class="tm-sub">${esc([met, list === 'dead' ? m.cause : ''].filter(Boolean).join(' · '))}</div>` : '') + `</div><div class="ms-lv"><small>Lv.</small>${m.lv}</div></div>` +
      `<div class="tm-stats">${perStat(k => `<span><small>${STAT_ABBR[k]}</small>${st[k]}</span>`)}</div>` +
      (m.mv.length ? `<div class="ms-moves">${m.mv.map(mi => moveChip(mi, { two: true })).join('')}</div>` : '') +
      (m.ivu && list !== 'dead' ? '<div class="mini-note">Its ' + IVN + 's are not known, so these stats are an average. Type in the real ones to work them out.</div>' : '') +
      '<div class="ms-acts">' +
      (list !== 'dead' && evoOptions(m).length ? b('evolve', 'evolve', 'Evolve', 'primary') : '') +
      (list === 'dead' ? '' : b('stats', 'edit', 'Enter its stats')) + b('edit', 'edit', 'Edit') + b('dex', 'dex', 'Pokédex') +
      (list === 'dead' ? '' : b('calc', 'calc', 'Plan a battle')) +
      (list === 'team' ? b('box', 'down', 'To the box') : list === 'box' ? b('team', team.length >= 6 ? 'swap' : 'up', team.length >= 6 ? 'Swap into team' : 'To the team') : b('box', 'up', 'Revive')) +
      b('share', 'share', 'Share') + (NUZ && list !== 'dead' ? b('dead', 'skull', 'Dead', 'danger') : '') + '</div>',
    ev => {
      if (itemClick(ev)) return;
      const ab = ev.target.closest('[data-ability]'), mv = ev.target.closest('[data-move]'), d = ev.target.closest('[data-do]');
      if (ab) { abilitySheet(ab.getAttribute('data-ability')); return; }
      if (mv) { moveSheet(+mv.getAttribute('data-move')); return; }
      if (!d) return;
      const k = d.getAttribute('data-do');
      closeSheet();
      if (k === 'evolve') evolveSheet(list, i, runChanged);
      else if (k === 'edit') go(list === 'team' ? '#/team/' + i : `#/team/${list}/${i}`);
      else if (k === 'stats') openStats(m, () => { saveTeam(); runChanged(); });
      else if (k === 'dex') go(monHref(m));
      else if (k === 'calc') useInCalc(i, list);
      else if (k === 'share') shareSheet(m);
      else if (k === 'team') boxToTeam(i, runChanged);
      else if (k === 'dead') deadSheet(list, i, runChanged);
      else if (k === 'box' && moveMon(list, i, 'box')) { toast(`${monName(m)} ${list === 'dead' ? 'is back, in the box' : 'went to the box'}`); runChanged(); }
    });
  }
  // The run page after a change; without a Pokémon left the run is gone and the list shows
  function runChanged() {
    if (hasRun() || WIDE) { rerenderDetail(); return; }
    state.stacks.team = [{ h: ROOTS.team, y: 0 }];
    show();
  }
  // Team and box: swap, move, mark as dead
  function swapTeamBox(j, i) {
    const a = team[j], b = RUN.box[i];
    if (!a || !b) return false;
    team[j] = b; RUN.box[i] = a;
    saveTeam();
    return true;
  }
  // Box → team; with a full team, ask who goes to the box. done(slot) after the move.
  function boxToTeam(i, done) {
    const m = RUN.box[i];
    if (!m) return;
    if (team.length < 6) {
      if (moveMon('box', i, 'team')) { toast(`${monName(m)} joined your team`); done(team.length - 1); }
      return;
    }
    openSheet(() => `<h3>Your team is full<small>Who goes to the box for ${esc(monName(m))}?</small></h3><div class="pick-list">` +
      team.map((x, j) => `<button type="button" class="row box-row" data-pk="${j}"><img class="px" src="${monImg(x)}" alt="">` +
        `<div class="mid"><div class="nm">${esc(monName(x))}</div><div class="sub">Lv. ${x.lv}</div></div>${ICON.swap}</button>`).join('') + '</div>' +
      '<div class="actions"><button type="button" class="btn block" data-act="no">Cancel</button></div>',
    ev => {
      const p = ev.target.closest('[data-pk]');
      if (!p && !ev.target.closest('[data-act]')) return;
      closeSheet();
      if (!p) return;
      const j = +p.getAttribute('data-pk'), out = team[j];
      if (swapTeamBox(j, i)) { toast(`${monName(m)} in, ${monName(out)} to the box`); done(j); }
    });
  }
  // Team → swap with a box Pokémon
  function swapFromBox(j, done) {
    const m = team[j];
    if (!m || !RUN.box.length) return;
    openSheet(() => `<h3>Swap ${esc(monName(m))}<small>Who comes in from the box?</small></h3><div class="pick-list">` +
      RUN.box.map((x, i) => `<button type="button" class="row box-row" data-pk="${i}"><img class="px" src="${monImg(x)}" alt="">` +
        `<div class="mid"><div class="nm">${esc(monName(x))}</div><div class="sub">Lv. ${x.lv}</div></div>${ICON.swap}</button>`).join('') + '</div>' +
      '<div class="actions"><button type="button" class="btn block" data-act="no">Cancel</button></div>',
    ev => {
      const p = ev.target.closest('[data-pk]');
      if (!p && !ev.target.closest('[data-act]')) return;
      closeSheet();
      if (!p) return;
      const i = +p.getAttribute('data-pk'), inn = RUN.box[i];
      if (swapTeamBox(j, i)) { toast(`${monName(inn)} in, ${monName(m)} to the box`); done(j); }
    });
  }
  function deadSheet(list, i, done) {
    const m = RUN[list][i];
    if (!m) return;
    openSheet(() => `<h3>${esc(monName(m))} died</h3><div class="ns">` +
      fld('What happened? <small>(optional)</small>', '<input type="text" id="ft-cause" maxlength="80" placeholder="e.g. Roark’s Onix, Rock Slide crit" autocomplete="off">') + '</div>' +
      `<div class="actions"><button type="button" class="btn" data-act="no">Cancel</button><button type="button" class="btn primary" data-act="yes">${ICON.skull}<span>Mark as dead</span></button></div>`,
    e2 => {
      const a = e2.target.closest('[data-act]');
      if (!a) return;
      const cause = $('#ft-cause') ? $('#ft-cause').value.trim() : '';
      closeSheet();
      if (a.getAttribute('data-act') !== 'yes') return;
      if (moveMon(list, i, 'dead', cause)) { toast(`Rest in peace, ${monName(m)}`); if (done) done(); }
    });
  }
  // ---- evolving a Pokémon of the run: only what it can evolve into in this game
  function evoOptions(m) {
    const seen = {}, k = e => e.to + ':' + (e.tf || '');
    return (HFG ? evoFrom(m.id, pageKey(mon(m.id), m.fi)) : EVO_FROM[m.id] || []).filter(e => (seen[k(e)] ? false : (seen[k(e)] = 1)));
  }
  function evolveMon(m, to, tf) {
    const op = mon(m.id), np = mon(to);
    const old = look(op, m.fi), oldAbs = old.abilities;
    const fi = HFG ? formIdx(np, tf) : formIdx(np, m.lk) || (np.forms && np.forms[m.fi] ? m.fi : 0); // Burmy's cloak carries over to Wormadam
    const now = look(np, fi), newAbs = now.abilities.concat(now.ha && m.ab === old.ha ? [now.ha] : []);
    const slot = m.ab && m.ab === old.ha && now.ha ? newAbs.length - 1 : oldAbs.indexOf(m.ab);
    const from = m.id;
    if (m.st) { const f = ivFitAuto(m, m.st, false); if (f) useFit(m, f); }
    m.id = to; m.fi = fi; m.st = null;
    if (!hasLook(to, m.lk)) delete m.lk;
    m.ab = slot >= 0 && newAbs[slot] ? newAbs[slot] : newAbs.indexOf(m.ab) >= 0 ? m.ab : newAbs[0] || '';
    if (!m.mv.length) m.mv = defaultMoves(np, fi, m.lv);
    m.evoFrom = from;
    return op;
  }
  // list: 'team' or 'box' of the run, or a Pokémon object (the edit page)
  function evolveSheet(list, i, done) {
    const m = typeof list === 'string' ? RUN[list][i] : list;
    if (!m) return;
    const opts = evoOptions(m);
    if (!opts.length) { toast(`${mon(m.id).name} does not evolve`); return; }
    const lvNeed = e => { const x = /^Lv\. (\d+)/.exec(e.methods[0] || ''); return x ? +x[1] : 0; };
    openSheet(() => `<h3>Evolve ${esc(monName(m))}</h3><div class="evo-pick">` + opts.map(e => {
      const p = mon(e.to), need = lvNeed(e), i = formIdx(p, e.tf);
      return `<button type="button" class="evo-opt" data-evto="${e.to}" data-evtf="${esc(e.tf || '')}"><img class="px" src="${spr(p.id, e.tf)}" alt="">` +
        `<span class="eo-mid"><span class="eo-name">${esc(formTitle(p, i))}</span><span class="types">${look(p, i).types.map(t => typePill(t, true)).join('')}</span>` +
        `<span class="eo-how">${esc(e.methods.join(' or '))}${need && m.lv < need ? ` · yours is Lv. ${m.lv}` : ''}</span></span>${ICON.evolve}</button>`;
    }).join('') + '</div><div class="mini-note">' + (GB ? 'It keeps its level, moves, DVs, Stat Exp. and nickname.' : 'It keeps its level, nature, moves, IVs, EVs and nickname. The ability stays in the same slot.') + '</div>' +
      '<div class="actions"><button type="button" class="btn" data-act="no">Cancel</button></div>',
    e2 => {
      const b = e2.target.closest('[data-evto]');
      if (!b) { if (e2.target.closest('[data-act]')) closeSheet(); return; }
      const to = +b.getAttribute('data-evto');
      const name = monName(m), op = evolveMon(m, to, b.getAttribute('data-evtf'));
      closeSheet();
      saveTeam(); saveCalc();
      toast(`${name} evolved into ${formName(m)}!`);
      if (done) done();
    });
  }
  // Damage multiplier of an attacking type against a Pokémon, with its ability
  function defMult(types, ab, a) {
    let m = 1;
    types.forEach(d => { m *= CHART[a][d]; });
    const fx = ab ? AB_FX[ab] : null;
    if (fx && fx.wg) { if (m < 2) m = 0; } else if (fx && fx.m[a] != null) m *= fx.m[a];
    return m;
  }
  function moveTypeOf(m, mi) {
    const mv = MOVES[mi];
    if (!mv) return null;
    if (/(^| )hp( |$)/.test(mv[8] || '')) return CALC.hiddenPower(m.iv).type;
    return mv[1];
  }
  function teamDefense() {
    const rows = TYPES.map(a => {
      let weak = 0, res = 0, imm = 0;
      team.forEach(m => { const x = defMult(monTypes(m), m.ab, a); if (x > 1) weak++; else if (x === 0) imm++; else if (x < 1) res++; });
      return { t: a, weak: weak, res: res, imm: imm };
    });
    const cell = (n, cls) => `<span class="${n ? cls : 'zero'}">${n || '·'}</span>`;
    let h = '<div class="card"><h2>Team defence</h2><div class="tdef"><div class="td-h"><span></span><span>Weak</span><span>Resist</span><span>Immune</span></div>' +
      rows.map(r => `<div class="td${r.weak >= 2 && !r.res && !r.imm ? ' warn' : ''}">${typePill(r.t, true)}${cell(r.weak, 'w')}${cell(r.res, 'r')}${cell(r.imm, 'i')}</div>`).join('') + '</div>';
    const holes = rows.filter(r => r.weak >= 2 && !r.res && !r.imm).map(r => r.t);
    h += `<div class="mini-note">Numbers count your Pokémon. ${holes.length ? `<b>Watch out:</b> ${holes.map(cap).join(', ')} hit${holes.length === 1 ? 's' : ''} two or more of them hard and none of them resists.` : 'Abilities such as Levitate are counted.'}</div></div>`;
    // Coverage of the moves
    const cover = {};
    let anyMove = false;
    team.forEach(m => m.mv.forEach(mi => {
      const mv = MOVES[mi];
      if (!mv || mv[2] === 'status' || !mv[3]) return;
      anyMove = true;
      const t = moveTypeOf(m, mi);
      TYPES.forEach(d => { if (CHART[t][d] > 1) cover[d] = (cover[d] || 0) + 1; });
    }));
    if (anyMove) {
      const yes = TYPES.filter(t => cover[t]), no = TYPES.filter(t => !cover[t]);
      h += '<div class="card"><h2>Attack coverage</h2><div class="ov">' +
        `<div class="ol">Super effective against</div><div class="types">${yes.map(t => typePill(t, true)).join('') || '<span class="muted">Nothing yet</span>'}</div>` +
        (no.length ? `<div class="ol">No super-effective move against</div><div class="types">${no.map(t => typePill(t, true)).join('')}</div>` : '') +
        '<div class="ov-note">Counts the damaging moves of your team, by single type.</div></div></div>';
    }
    return h;
  }
  // ---------------------------------------------------------------- save files (save.js reads them)
  const SH = window.RPSHARE;
  const PASTE_BTN = `<button type="button" class="btn" data-paste="1">${ICON.edit}<span>Paste text or code</span></button>`;
  const SAVE_BTN = window.RPSAVE ? `<button type="button" class="btn block" data-savefile="1">${ICON.upload}<span>Load from a save file</span></button>` : '';
  function pickSaveFile() {
    let f = $('#save-file');
    if (!f) {
      f = document.createElement('input');
      f.type = 'file'; f.id = 'save-file'; f.hidden = true;
      document.body.appendChild(f);
      f.onchange = () => {
        const file = f.files && f.files[0];
        if (!file) return;
        if (file.size > 4 << 20) { saveError('This file is too big for a save file. Pick the save, not the ROM.'); f.value = ''; return; }
        const rd = new FileReader();
        rd.onload = () => {
          f.value = '';
          SH.bytes(new Uint8Array(rd.result), '', x => {
            if (x.text != null) { takeText(x.text); return; }
            if (x.err) { saveError(x.err); return; }
            let r;
            try { r = window.RPSAVE.read(x.bytes); } catch (e) { r = { err: 'This file could not be read.' }; }
            takeResult(r);
          });
        };
        rd.onerror = () => { f.value = ''; saveError('This file could not be opened.'); };
        rd.readAsArrayBuffer(file);
      };
    }
    f.click();
  }
  // ---- Pokémon and items as text or as a code (share.js): from other calculators, emulators and this app
  const SITE = ANDROID || !/^https?:$/.test(location.protocol) ? 'https://rwall.de/renegade-dex/' : location.origin + location.pathname.replace(/index\.html$/, '');
  // "Renegade Platinum", "Pokémon Volt White 2", "sgss": the game and, where it has two, which version
  function gameOf(s) {
    const k = SH.key(s).replace(/^pokemon/, '').replace(/version$/, '');
    for (let i = 0; k && i < GAMES.order.length; i++) {
      const g = GAMES.order[i], G = GAMES[g], n = G.name.replace(/^Pokémon /, ''), half = n.split(' / ');
      if (half[1] && / Redux$/.test(half[1])) half[0] += ' Redux';
      if ([g, n, G.short].some(x => SH.key(x) === k)) return { game: g, ver: '' };
      const h = half.length > 1 ? half.map(SH.key).indexOf(k) : -1;
      if (h >= 0) return { game: g, ver: (G.sides || [])[h] || '' };
    }
    return null;
  }
  // The Pokémon a name in the text means: [number, rest of the name, which is its form]
  function speciesOf(name, g, sex) {
    if (SH.key(name) === 'nidoran') return [sex === 'F' ? 29 : 32, ''];
    const sp = (g === 'hfg' ? window.SAVEIDS_HFG : window.SAVEIDS).sp, max = g === 'hfg' ? sp.length - 1 : [0, 151, 251, 386, 493, 649][GAMES[g].gen], num = /^#(\d+)$/.exec(name);
    if (num) return +num[1] >= 1 && +num[1] <= max ? [+num[1], ''] : null;
    const at = {};
    for (let i = 1; i <= max; i++) if (sp[i]) at[SH.key(sp[i])] = i;
    const p = name.split('-');
    for (let n = p.length; n > 0; n--) { const i = at[SH.key(p.slice(0, n).join('-'))]; if (i) return [i, p.slice(n).join('-')]; }
    const w = name.split(' ');                          // "Wash Rotom"
    for (let n = 1; n < w.length; n++) { const i = at[SH.key(w.slice(n).join(' '))]; if (i) return [i, w.slice(0, n).join(' ')]; }
    return null;
  }
  // Text → the same kind of result as a save file, with names in place of numbers
  function readText(text, hint) {
    const d = SH.parse(text), named = (hint && gameOf(hint)) || (d.game && gameOf(d.game)), to = named || { game: GAME, ver: '' };
    const r = { text: true, known: !!named, game: to.game, ver: to.ver, trainer: d.trainer, badges: d.badges, plain: !d.sections, eggs: 0, bad: 0, lost: [], mons: d.mons, box: d.box,
      bag: d.bag && Object.keys(d.bag).map(n => { const k = /^([TH][MR])0*(\d+)\b/i.exec(n), i = /^#(\d+)$/.exec(n); return [k ? k[1].toUpperCase() + String(k[2]).padStart(to.game === 'hfg' ? 3 : 2, '0') : i ? +i[1] : n, d.bag[n]]; }) };
    const go = () => {
      const fix = a => a.map(m => { const s = speciesOf(m.name, r.game, m.sex); if (!s) { r.lost.push(m.name.slice(0, 24)); return null; } return Object.assign(m, { t: 1, id: s[0], form: s[1], key: m.id || '', nick: m.nick.slice(0, 12) }); }).filter(Boolean);
      r.mons = fix(r.mons); r.box = fix(r.box);
      if (!r.mons.length && !r.box.length && !(r.bag && r.bag.length)) { saveError(r.lost.length ? `No Pokémon of ${gameName(r.game)} found in this text.` : 'No Pokémon found in this text.', true); return; }
      if (!r.mons.length && !r.box.length) r.plain = false;
      saveSheet(r);
    };
    withSaveIds(r, go);
  }
  function takeResult(r, hint) {
    if (r.err) { saveError(r.err); return; }
    const g = hint && gameOf(hint);
    if (g) r.hint = g.game;
    withSaveIds(r, () => saveSheet(r));
  }
  // What was pasted, opened or came with a link
  function takeText(text) {
    SH.open(text, x => {
      if (x.err) saveError(x.err, true);
      else if (x.bytes) { let r; try { r = window.RPSAVE.read(x.bytes); } catch (e) { r = { err: 'This save file could not be read.' }; } takeResult(r, x.game); }
      else if (/^\s*\{/.test(x.text) && /"app"\s*:\s*"rpdex"/.test(x.text)) importBackup(x.text);
      else readText(x.text, x.game);
    });
  }
  function pasteSheet() {
    const clip = !ANDROID && navigator.clipboard && navigator.clipboard.readText;
    openSheet(() => '<h3>Paste Pokémon</h3><div class="ns"><div class="sheet-info"><p>Text from Pokémon Showdown and other calculators, or a link or code from RunDex or your emulator.</p></div>' +
      '<div class="bk"><textarea id="sh-in" rows="8" spellcheck="false" placeholder="Breloom @ Expert Belt&#10;Ability: Poison Heal&#10;Level: 38&#10;Lax Nature&#10;- Seed Bomb"></textarea></div></div>' +
      `<div class="actions">${clip ? `<button type="button" class="btn" data-act="clip">${ICON.down}<span>From the clipboard</span></button>` : `<button type="button" class="btn" data-act="file">${ICON.upload}<span>Open a file</span></button>`}<button type="button" class="btn primary" data-act="yes">Continue</button></div>`,
    ev => {
      const a = ev.target.closest('[data-act]'), k = a && a.getAttribute('data-act'), ta = $('#sh-in');
      if (k === 'file') { closeSheet(); pickSaveFile(); }
      else if (k === 'clip') navigator.clipboard.readText().then(t => { if (!t.trim()) { toast('The clipboard is empty'); return; } takeText(t); }, () => { toast('Paste it into the field with Ctrl+V'); ta.focus(); });
      else if (k === 'yes') { if (ta.value.trim()) takeText(ta.value); else ta.focus(); }
    });
  }
  // ---- writing
  function shareMon(m, plain) {
    const p = mon(m.id), F = p.forms, c = s => s.split('-').map(cap).join('-');
    const form = F && (m.fi || F.length === 1) ? F[m.fi].key : m.lk && !/^[mf]$/.test(m.lk) && !(plain === true && (COSMETIC[m.id] || [])[0] === m.lk) ? m.lk : '';
    return { name: p.name.replace('♀', '-F').replace('♂', '-M') + (form && form !== 'normal' ? '-' + c(form) : ''), nick: m.nick || '', item: m.item || '', ab: GB ? '' : m.ab, lv: m.lv, nat: GB ? '' : m.nat, iv: m.iv, ev: m.ev, mv: m.mv.map(i => MOVES[i][0]), id: m.sv || '', gb: GB };
  }
  function shareText(who, plain) {
    const side = settings.side && (GI.sides || []).indexOf(settings.side);
    const nm = gameName(GAME), half = nm.split(' / ');
    return SH.write({ game: side >= 0 && side !== '' && half[1] ? half[side] + (side === 0 && / Redux$/.test(nm) ? ' Redux' : '') : nm, badges: RUN.badges != null ? RUN.badges : null,
      mons: (who.id ? [who] : team).map(m => shareMon(m, plain)), box: who === 'all' ? RUN.box.map(m => shareMon(m, plain)) : [], bag: who === 'all' ? RUN.bag : null }, plain);
  }
  // one: a single Pokémon, otherwise the run
  function shareSheet(one) {
    const st = { as: 'calc', who: 'all' };
    let n = 0;
    const note = { calc: 'Showdown text. Most calculators, team builders and save editors can read it. The bag is not part of it.', full: 'The same text with your bag, Badges and box. RunDex can load it again.', link: 'Opens RunDex on another device or for a friend, with a question before anything is loaded.' };
    const fill = () => {
      const t = shareText(one || (st.as === 'calc' ? st.who : 'all'), st.as === 'calc'), at = ++n, put = x => { const o = $('#sh-out'); if (o && at === n) o.value = x; };
      if (st.as === 'link') SH.pack(t, c => put(SITE + '#/import/' + c)); else put(t);
    };
    openSheet(() => `<h3>Share ${esc(one ? monName(one) : RUN.name)}</h3><div class="ns">` +
      (one ? '' : '<div class="fld"><span class="fl">Format</span>' + seg2('as', st.as, [['calc', 'For calculators'], ['full', 'With the bag'], ['link', 'Link']]) + `<span class="fn">${note[st.as]}</span></div>` +
        (st.as === 'calc' ? '<div class="fld"><span class="fl">Pokémon</span>' + seg2('who', st.who, [['team', 'Team'], ['all', 'Team and box']]) + '</div>' : '')) +
      '<div class="bk"><textarea id="sh-out" readonly rows="8" spellcheck="false"></textarea></div></div>' +
      `<div class="actions"><button type="button" class="btn" data-act="no">Close</button><button type="button" class="btn primary" data-act="copy">Copy</button></div>`,
    ev => {
      const s = ev.target.closest('[data-rs] button'), a = ev.target.closest('[data-act]');
      if (s) { st[s.parentNode.getAttribute('data-rs')] = s.getAttribute('data-v'); refreshSheet(); fill(); return; }
      if (!a) return;
      if (a.getAttribute('data-act') === 'copy') { const o = $('#sh-out'); if (o.value) copyText(o.value, o, 'Copied'); } else closeSheet();
    });
    fill();
  }
  // Heartfelt Gold's numbers stand in a file of its own, which is not loaded yet while another game is open
  function withSaveIds(r, done) {
    const go = () => { if (!r.text) window.RPSAVE.finish(r); done(); };
    if (r.game !== 'hfg' || window.SAVEIDS_HFG) { go(); return; }
    const s = document.createElement('script');
    s.src = GAMES.hfg.items;
    s.onload = go;
    s.onerror = () => saveError('The data of Heartfelt Gold could not be loaded.');
    document.body.appendChild(s);
  }
  // Name and picture of a Pokémon in a save, also of a game that is not open
  const saveName = (g, m) => ((g === 'hfg' ? window.SAVEIDS_HFG : window.SAVEIDS).sp[m.id] || '#' + m.id);
  function saveImg(g, m) {
    const n = pad3(m.id) + (m.fk ? '-' + m.fk : '');
    return `${g !== 'hfg' || (window.SPR_HFG || []).indexOf(n) >= 0 ? sprDirOf(g) : 'img/pokemon4/hfg/'}${n}.png`;
  }
  function saveError(text, pasted) {
    openSheet(() => `<h3>${pasted ? 'Pasted text' : 'Save file'}</h3><div class="sheet-info"><p>${esc(text)}</p></div><div class="actions"><button type="button" class="btn" ${pasted ? 'data-paste="1">Try again' : 'data-savefile="1">Pick another file'}</button><button type="button" class="btn primary" data-act="close">Close</button></div>`,
      ev => { if (ev.target.closest('[data-act]')) closeSheet(); else if (ev.target.closest('[data-savefile]')) { closeSheet(); pickSaveFile(); } });
  }
  function saveSheet(r) {
    const of = g => runs.filter(x => x.game === g).sort(byUsed);
    // A hack writes the same file as its base game: take the game that is played here, or was last
    const kin = r.text ? [r.game] : [r.game].concat(GAMES.order.filter(g => GAMES[g].base === r.game && g !== 'hfg')), last = [].concat.apply([], kin.map(of)).sort(byUsed)[0];
    const st = { game: kin.indexOf(r.hint) >= 0 ? r.hint : kin.indexOf(GAME) >= 0 ? GAME : last ? last.game : !r.text && r.game === 'pt' ? 'rp' : r.game, run: '', all: r.box && r.box.length || r.bag ? 'all' : 'team', to: r.mons.length > 6 ? 'box' : 'team' };
    const pick = r.text && r.plain, boxOnly = () => (pick ? st.to === 'box' : r.text && !r.mons.length);
    const first = () => { const l = of(st.game); st.run = st.game === GAME && hasRun() ? RUN.id : l.length ? l[0].id : 'new'; };
    first();
    const who = r.trainer ? ` · Trainer ${r.trainer}` : '';
    const name = m => { const n = saveName(r.game, m); return n + (m.nick && m.nick.toLowerCase() !== n.toLowerCase() ? ` “${m.nick}”` : ''); };
    const found = x => { const tm = (x.bag || []).filter(y => /^T[MR]\d/.test(saveItem(x.game, y[0]))).length, o = [x.box && x.box.length ? `${x.box.length} Pokémon in the boxes` : '', x.bag ? `${x.bag.length} kinds of items` + (tm ? ` with ${tm} TM${tm === 1 ? '' : 's'}` : '') : '', x.badges != null ? `${x.badges} Badge${x.badges === 1 ? '' : 's'}` : ''].filter(Boolean);
      return o.length ? `Found: ${o.join(', ')}.` : ''; };
    const render = () => {
      const l = of(st.game).slice(0, 5);
      const shown = r.mons.length ? r.mons : r.box || [];
      return `<h3>${r.text ? 'Pokémon from text' : 'Your save file'}<small>${esc((r.text ? gameName(r.game) + (r.known ? '' : ', the open game') : r.game === 'pt' ? 'Platinum save' : r.ver ? 'Pokémon ' + SAVE_VER[r.game][r.ver] : GAMES[r.game].name) + who)}</small></h3><div class="ns">` +
        `<div class="sv-list">${shown.slice(0, 12).map(m => { const o = m.t && st.game === GAME && monOfText(m, []); return `<div class="sv-mon"><img class="px" src="${o ? monImg(o) : saveImg(st.game, m)}" alt=""><span>${esc(o && !m.nick ? formName(o) : name(m))}</span><small>Lv. ${m.lv}</small></div>`; }).join('')}</div>` +
        (shown.length > 12 ? `<div class="mini-note">And ${shown.length - 12} more.</div>` : '') +
        (r.lost && r.lost.length ? `<div class="mini-note">Not known in ${esc(gameName(r.game))}: ${esc(uniq(r.lost).slice(0, 6).join(', '))}${uniq(r.lost).length > 6 ? ' …' : ''}</div>` : '') +
        (r.eggs || r.bad ? `<div class="mini-note">${r.eggs ? `${r.eggs === 1 ? 'An Egg was' : r.eggs + ' Eggs were'} left out. ` : ''}${r.bad ? `${r.bad} Pokémon could not be read.` : ''}</div>` : '') +
        (kin.length > 1 ? '<div class="fld"><span class="fl">Which game is it?</span>' + seg2('game', st.game, kin.slice(1).concat(kin[0]).map(g => [g, kin.length > 2 ? GAMES[g].short : gameName(g)])).replace('class="seg"', `class="seg${kin.length > 2 ? ' wrap' : ''}"`) + '<span class="fn">A ROM hack writes the same kind of file as its original.</span></div>' : '') +
        (pick && r.mons.length <= 6 ? '<div class="fld"><span class="fl">Put them</span>' + seg2('to', st.to, [['team', 'In the team'], ['box', 'In the box']]) + '</div>' : '') +
        ((r.box && r.box.length || r.bag) && r.mons.length ? '<div class="fld"><span class="fl">What to load</span>' + seg2('all', st.all, [['all', 'Team, boxes and bag'], ['team', 'Only the team']]) +
          `<span class="fn">${esc(found(r))} The battle planner uses them to show what you can really do.</span></div>` : '') +
        '<div class="fld"><span class="fl">Add to</span>' + seg2('run', st.run, l.map(x => [x.id, x.name]).concat([['new', 'New run']])).replace('class="seg"', `class="seg${l.length > 1 ? ' wrap' : ''}"`) +
        `<span class="fn">${st.run === 'new' ? 'A new run starts with them.' : boxOnly() ? 'They go to the box. Pokémon that are already in the run get their new level, moves and stats.' : 'These become your team. Pokémon that are already in the run get their new level, moves and stats. Team members that are not in the save go to the box.'}</span></div>` +
        '</div><div class="actions"><button type="button" class="btn" data-act="no">Cancel</button><button type="button" class="btn primary" data-act="yes">Load</button></div>';
    };
    openSheet(render, ev => {
      const s = ev.target.closest('[data-rs] button');
      if (s) {
        const k = s.parentNode.getAttribute('data-rs');
        st[k] = s.getAttribute('data-v');
        if (k === 'game') first();
        refreshSheet(); return;
      }
      const a = ev.target.closest('[data-act]');
      if (!a) return;
      closeSheet();
      if (a.getAttribute('data-act') !== 'yes') return;
      let run = runs.filter(x => x.id === st.run)[0];
      if (!run) run = newRun(st.game, 'team', runName(st.game, 'team', r.trainer ? `${r.trainer}’s run` : ''));
      // The save says which version it is
      if (r.ver) { const o = store.get('settings', {}) || {}; o[st.game + 'Side'] = r.ver; store.set('settings', o); }
      // The app starts with the run and its game and takes the team from here (applySave)
      if (pick && st.to === 'box') { r.box = r.mons; r.mons = []; st.all = 'all'; }
      store.set('saveTeam', Object.assign({ run: run.id, ver: r.ver, mons: r.mons, keep: boxOnly() }, st.all === 'all' ? { box: r.box || [], bag: r.bag, badges: r.badges } : { badges: r.badges }));
      activateRun(run, r.text ? 'Loaded' : 'Save file loaded', '#/team/run');
    });
  }
  const SAVE_VER = { fr: { f: 'FireRed', l: 'LeafGreen' }, bw: { b: 'Black', w: 'White' }, b2w2: { b: 'Black 2', w: 'White 2' }, rs: { r: 'Ruby', s: 'Sapphire' },
    dp: { d: 'Diamond', p: 'Pearl' }, hgss: { h: 'HeartGold', s: 'SoulSilver' } };
  // Name of an item number in a save, TMs as "TM01"
  const saveItem = (g, n) => (typeof n === 'string' ? n : g === 'hfg' ? window.SAVEIDS_HFG.it[n] || '' : window.RPSAVE.itemName(g, n) || '');
  // The bag as the app names things: { item: how many }
  function bagOfSave(l) {
    const o = {};
    l.forEach(x => {
      const n = saveItem(GAME, x[0]), k = itemKey(n), t = /^[TH]M\d+$/.test(n) ? n : '', name = t || ITEM_BY_KEY[k] || (!TABLES && ITEMFX[k] ? ITEMFX[k][0] : n);
      if (name) o[name] = (o[name] || 0) + x[1];
    });
    return o;
  }
  // The same from text, where everything has a name or "#" and the number the game uses
  const OLD_MOVE = { visegrip: 'vicegrip', faintattack: 'feintattack', hijumpkick: 'highjumpkick', smellingsalt: 'smellingsalts' };
  // An item that exists in the game but of which the app knows no more than the name
  function gameItem(k) {
    for (let i = 1, n = HFG ? window.SAVEIDS_HFG.it.length : 1100; i < n; i++) if (itemKey(saveItem(GAME, i)) === k) return saveItem(GAME, i);
    return /^t[mr]\d+$|^hm\d+$/.test(k) ? k.toUpperCase() : '';
  }
  function monOfText(x, miss) {
    const p = mon(x.id), m = newMon(x.id, clampInt(x.lv, 1, 100, 100)), K = itemKey, num = s => { const n = /^#(\d+)$/.exec(s); return n ? +n[1] : 0; }, f = K(x.form || '');
    const i = f && p.forms ? p.forms.findIndex(q => K(q.key) === f || K(q.name).indexOf(f) >= 0) : -1, looks = COSMETIC[x.id] || [];
    m.fi = Math.max(0, i);
    const lk = f ? looks.filter(l => K(l) === f)[0] || looks.filter(l => l.length > 1 && f.indexOf(K(l)) === 0)[0] : x.sex && looks.indexOf(x.sex.toLowerCase()) >= 0 ? x.sex.toLowerCase() : '';
    if (lk && i < 0) m.lk = lk;
    const ab = num(x.ab) ? (HFG ? window.SAVEIDS_HFG.ab[num(x.ab)] : window.RPSAVE.abilityName(num(x.ab))) || '' : x.ab, abs = look(p, m.fi).abilities;
    m.ab = Object.keys(D.abilities).filter(a => ab && K(a) === K(ab))[0] || abs[0] || '';
    const it = num(x.item) ? saveItem(GAME, num(x.item)) : x.item, ik = K(it);
    m.item = GEN1 || !it ? '' : ITEM_BY_KEY[ik] || (ITEMFX[ik] ? ITEMFX[ik][0] : '') || gameItem(ik);
    if (it && !m.item && !GEN1) miss.push(it);
    const names = MOVES.map(v => K(v[0]));
    if (x.mv.length) m.mv = x.mv.map(n => {
      const k = num(n) ? (HFG ? '' : K(window.RPSAVE.moveName(GAME, num(n)))) : K(n), j = num(n) && HFG ? window.SAVEIDS_HFG.mv[num(n)] : names.indexOf(names.indexOf(k) < 0 && OLD_MOVE[k] || k);
      if (!(j >= 0)) miss.push(n);
      return j;
    }).filter(j => j >= 0);
    m.nat = NATURES.filter(n => K(n) === K(x.nat))[0] || 'Hardy';
    m.iv = GB ? x.dv || (x.iv ? x.iv.map(v => v >> 1) : six(15)) : x.iv || six(31);
    m.ev = GB ? x.exp || (x.ev ? x.ev.map(v => (v >= 252 ? 65535 : v * v)) : six(0)) : x.ev || six(0);
    // The DV for HP follows from the others
    if (GB) m.iv = [(m.iv[1] & 1) << 3 | (m.iv[2] & 1) << 2 | (m.iv[5] & 1) << 1 | m.iv[3] & 1].concat(m.iv.slice(1));
    delete m.ivu;
    m.nick = x.nick && K(x.nick) !== K(p.name) ? x.nick : '';
    if (x.key) m.sv = x.key;
    return cleanMon(m);
  }
  function monOfSave(x, ver, miss) {
    const p = mon(x.id);
    if (!p) return null;
    if (x.t) return monOfText(x, miss);
    const S = window.RPSAVE, H = HFG ? window.SAVEIDS_HFG : null, m = newMon(x.id, clampInt(x.lv, 1, 100, 5));
    // Gen 3: Deoxys has the one form of its game
    m.fi = H ? formIdx(p, x.fk) : !p.forms || GB ? 0 : GEN3 ? (ver === 'l' ? Math.min(1, p.forms.length - 1) : 0) : clampInt(x.form, 0, p.forms.length - 1, 0);
    const abs = look(p, m.fi).abilities, ab = x.slot != null ? abs[x.slot] : x.ab != null ? (H ? H.ab[x.ab] || '' : S.abilityName(x.ab)) : '';
    // A look without values of its own: Gastrodon's color, or male and female where they look different
    if (H && !m.fi) { const k = COSMETIC[x.id] || []; m.lk = x.fk || (x.id !== 201 && k.indexOf('f') >= 0 ? (x.sex === 1 ? 'f' : 'm') : ''); }
    else if (x.form > 0 && [201, 412, 422, 423, 585, 586].indexOf(x.id) >= 0) m.lk = (COSMETIC[x.id] || [])[x.form] || '';
    m.ab = Object.keys(D.abilities).filter(a => ab && itemKey(a) === itemKey(ab))[0] || abs[0] || '';
    const it = x.item ? (H ? H.it[x.item] || '' : S.itemName(GAME, x.item)) : '', ik = itemKey(it);
    m.item = !it ? '' : ITEM_BY_KEY[ik] || (!TABLES && ITEMFX[ik] ? ITEMFX[ik][0] : it);
    const mk = H ? [] : x.mv.map(i => itemKey(S.moveName(GAME, i)));
    m.mv = (H ? x.mv.map(i => H.mv[i]) : mk.map(k => MOVES.map(v => itemKey(v[0])).indexOf(k))).filter(i => i >= 0);
    m.nat = NATURES[x.nat] || 'Hardy'; m.iv = x.iv; m.ev = x.ev; delete m.ivu;
    const plain = s => s.toUpperCase().replace(/[’'. ]/g, '');
    m.nick = x.nick && plain(x.nick) !== plain(p.name) ? x.nick : '';
    m.sv = x.key;
    return cleanMon(m);
  }
  // A team read from a save file: it becomes the team of the active run
  function applySave() {
    const s = store.get('saveTeam', null);
    if (!s) return;
    store.set('saveTeam', null);
    if (s.run !== RUN.id || !Array.isArray(s.mons)) return;
    let fresh = 0, upd = 0, dead = 0;
    const miss = [], done = [];
    // Text from another program does not say which Pokémon it was: the same family, nickname and nature
    const like = (o, m) => done.indexOf(o) < 0 && famRoot(o.id) === famRoot(m.id) && (o.nick || '') === (m.nick || '') && (GB || o.nat === m.nat);
    const now = [], boxed = [], from = s.mons.concat(Array.isArray(s.box) ? s.box : []);
    from.map(x => { const m = monOfSave(x, s.ver, miss); return m && { m: m, x: x, boxed: from.indexOf(x) >= s.mons.length }; }).filter(Boolean).forEach(y => {
      const m = y.m;
      if (RUN.dead.some(d => (m.sv ? d.sv === m.sv : like(d, m)))) { dead++; return; }
      const all = RUN.team.map(o => [RUN.team, o]).concat(RUN.box.map(o => [RUN.box, o]));
      // The same Pokémon, or one that was typed in by hand and is of the same evolution family
      const hit = (m.sv ? all.filter(x => x[1].sv === m.sv)[0] : all.filter(x => like(x[1], m)).sort((a, b) => (b[1].id === m.id) - (a[1].id === m.id))[0]) || m.sv &&
        all.filter(x => !x[1].sv && famRoot(x[1].id) === famRoot(m.id) && !from.some(y => y.key !== m.sv && y.id === x[1].id && y.id !== m.id))[0];
      done.push(m);
      if (hit) {
        const o = hit[1];
        m.uid = o.uid;
        if (!m.sv && o.sv) m.sv = o.sv;
        // What the text leaves out stays as it was
        if (y.x.t && !y.x.ab && look(mon(m.id), m.fi).abilities.concat(look(mon(m.id), m.fi).ha || []).indexOf(o.ab) >= 0) m.ab = o.ab;
        if (y.x.t && !y.x.mv.length && o.mv.length) m.mv = o.mv.slice();
        if (!m.nick && o.nick) m.nick = o.nick;
        ['met', 'metLv'].forEach(k => { if (o[k]) m[k] = o[k]; });
        upd++;
        // Only for the box: it stays where it is in the run
        if (s.keep) { hit[0].splice(hit[0].indexOf(o), 1, m); return; }
        hit[0].splice(hit[0].indexOf(o), 1);
      } else fresh++;
      (y.boxed ? boxed : now).push(m);
    });
    if (!s.keep) RUN.box = RUN.team.splice(0).concat(boxed, RUN.box); else RUN.box = RUN.box.concat(boxed);
    now.slice(0, 6).forEach(m => RUN.team.push(m));
    now.slice(6).forEach(m => RUN.box.push(m));
    if (Array.isArray(s.bag)) RUN.bag = bagOfSave(s.bag);
    if (typeof s.badges === 'number') {
      RUN.badges = s.badges;
      RUN.plans.forEach(p => { p.field.badges = badgeStep(s.badges); });
      saveCalc();
    }
    saveTeam();
    BOOT.flash = 'Loaded: ' + [[fresh, 'new'], [upd, 'updated'], [dead, 'stayed in the graveyard']].filter(x => x[0]).map(x => x.join(' ')).join(', ') + (miss.length ? `. Not in this game: ${uniq(miss).slice(0, 3).join(', ')}${uniq(miss).length > 3 ? ' …' : ''}` : '');
    if (!fresh && !upd && !dead) BOOT.flash = 'Loaded';
  }
  // The Runs tab: every run of every game with its current team, the last played one first
  function renderTeamRoot() {
    const list = runs.slice().sort(byUsed);
    const btns = `<div class="run-btns"><button type="button" class="btn primary" data-newrun="1">${ICON.add}<span>New run</span></button>` +
      (SAVE_BTN ? `<button type="button" class="btn" data-savefile="1">${ICON.upload}<span>Load a save file</span></button>` : '') + PASTE_BTN + '</div>';
    views.team.innerHTML = list.length ? btns + list.map(runCard).join('')
      : `<div class="empty-state">${ICON.ball}<p class="es-t">No runs yet</p><p>A run is one playthrough of a game with the team you use in it. Start one with your first Pokémon${SAVE_BTN ? ', or load your save file to take over your team' : ''}.</p>${btns}</div>`;
  }
  // One run: its current team, box, graveyard and what the team is good and bad against
  function renderRun() {
    if (!hasRun()) {
      return `<div class="run-page"><div class="empty-state"><span class="es-cover">${gameCover(GAME)}</span><p class="es-t">No run in ${esc(gameName(GAME))} yet</p>` +
        '<p>A run starts with its first Pokémon. “Add to team” on a Pokémon’s page starts one too.</p>' +
        `<div class="run-btns"><button type="button" class="btn primary" data-newrun="1">${ICON.add}<span>New run</span></button>` +
        (SAVE_BTN ? `<button type="button" class="btn" data-savefile="1">${ICON.upload}<span>Load a save file</span></button>` : '') + PASTE_BTN + '</div></div></div>';
    }
    let h = `<div class="run-page"><div class="card run-hero"><span class="rh-cover">${gameCover(GAME)}</span><div class="rh-mid"><div class="rh-name">${esc(RUN.name)}</div>` +
      `<div class="rh-sub">${esc(GAME_NAME)}${settings.side ? ' · ' + esc(VER_LABEL[settings.side]) : ''}</div>${NUZ ? '<span class="badge b-nuz">Nuzlocke</span>' : ''}</div>` +
      `<button type="button" class="icon-btn rr-menu" data-runmenu="${esc(RUN.id)}" title="Rename or delete" aria-label="Options for ${esc(RUN.name)}">${ICON.more}</button></div>`;
    if (NUZ) {
      const s = nuzStats(RUN), nx = nextOpenPlace();
      h += `<div class="card run-nuz"><div class="rh-stats"><span><b>${s.enc}</b>Encounters</span><span><b>${s.caught}</b>Caught</span><span><b>${s.alive}</b>Alive</span><span><b>${s.dead}</b>Dead</span></div>` +
        (nx ? `<a class="rh-next" href="#/loc/${nx.id}">${ICON.pin}<span>Next place without an encounter: <b>${esc(nx.name)}</b></span>${ICON.chev}</a>` : '') + '</div>';
    }
    const add = `<button type="button" class="mc add" data-addmon="1">${ICON.add}<span>${team.length >= 6 ? 'Add a Pokémon to the box' : 'Add a Pokémon'}</span></button>`;
    h += `<div class="group-h">Current team <small>${team.length} of 6</small></div><div class="mc-grid">${team.map((m, i) => monCard(m, 'team', i)).join('')}${team.length < 6 ? add : ''}</div>`;
    if (RUN.box.length || team.length >= 6) h += `<div class="group-h">Box <small>${RUN.box.length}</small></div><div class="mc-grid small">${RUN.box.map((m, i) => monCard(m, 'box', i)).join('')}${team.length >= 6 ? add : ''}</div>`;
    if (RUN.dead.length) h += `<div class="group-h">Graveyard <small>${RUN.dead.length}</small></div><div class="mc-grid small">${RUN.dead.map((m, i) => monCard(m, 'dead', i)).join('')}</div>`;
    const tms = Object.keys(RUN.bag || {}).filter(k => /^T[MR]\d/.test(k)).length;
    h += `<div class="run-btns"><a class="btn primary" href="#/calc">${ICON.calc}<span>Plan a battle</span></a>` + (SAVE_BTN ? `<button type="button" class="btn" data-savefile="1">${ICON.upload}<span>Update from a save file</span></button>` : '') + PASTE_BTN + `<button type="button" class="btn" data-share="1">${ICON.share}<span>Share</span></button></div>`;
    if (RUN.bag) h += `<div class="mini-note">Your bag: ${Object.keys(RUN.bag).length} kinds of items with ${tms} TM${tms === 1 ? '' : 's'}${RUN.badges != null ? ` and ${RUN.badges} Badge${RUN.badges === 1 ? '' : 's'}` : ''}. The battle planner uses them.</div>`;
    if (team.length) h += `<div class="run-an">${teamDefense()}</div>`;
    return h + '</div>';
  }
  // Clicks on the run page. True if it was one of its buttons
  function onRunClick(ev) {
    const mc = ev.target.closest('[data-mon]');
    if (mc) { const x = mc.getAttribute('data-mon').split(':'); monSheet(x[0], +x[1]); return true; }
    if (ev.target.closest('[data-savefile]')) { pickSaveFile(); return true; }
    if (ev.target.closest('[data-addmon]')) {
      speciesPicker(team.length >= 6 ? 'Add a Pokémon to the box' : 'Add a Pokémon', id => openAdd(id));
      return true;
    }
    return onRunsClick(ev);
  }
  function onTeamClick(ev) {
    if (ev.target.closest('[data-savefile]')) { pickSaveFile(); return; }
    onRunsClick(ev);
  }
  function useInCalc(i, list) {
    const m = RUN[list || 'team'][i];
    syncPlan();
    const l = curLine();
    let k = l.mons.findIndex(e => e.src === m.uid);
    if (k < 0) {
      if (l.mons.length < 6) k = l.mons.push(freshEntry(m.uid)) - 1;
      else { k = l.k; toast(`${monName(m)} takes the place of ${monName(entMon(l.mons[k]))} in this line`); l.mons[k] = freshEntry(m.uid); }
    }
    l.k = k;
    calc.ui.view = 'battle';
    syncPlan();
    autoWeather(false);
    saveCalc();
    openCalc();
  }
  function openCalc() {
    const from = state.tab;
    state.stacks.calc = [{ h: ROOTS.calc, y: 0 }];
    if (from === 'calc') show(); else { switchTab('calc'); state.ret = from; }
  }

  // ---------------------------------------------------------------- runs page
  const ago = t => {
    const d = (Date.now() - t) / 1000;
    if (d < 90) return 'just now';
    if (d < 5400) return Math.round(d / 60) + ' min ago';
    if (d < 129600) return Math.round(d / 3600) + ' h ago';
    const n = Math.round(d / 86400);
    return n === 1 ? 'yesterday' : n + ' days ago';
  };
  // A run of another game shows that game's pictures
  const runMonImg = (r, m) => (/^img\/pokemon[\w/-]*\.png$/.test(m.pic) ? m.pic : r.game === GAME ? spr(m.id) : `${sprDirOf(r.game)}${pad3(m.id)}.png`);
  function nuzStats(r) {
    const e = Object.keys(r.enc).map(k => r.enc[k]);
    return { enc: e.length, caught: e.filter(x => x.s === 'caught').length, alive: r.team.length + r.box.length, dead: r.dead.length };
  }
  function runMeta(r) {
    const n = r.team.length + r.box.length + r.dead.length;
    return `${n} Pokémon` + (r.kind === 'nuz' ? ` and ${Object.keys(r.enc).length} encounters` : '');
  }
  // Pictures of a game (img/games/, made from the box covers by tools/build_game_art.py). A game with two versions
  // shows the one the player has, or both. gameIcon: a small square, gameCover: the cover
  const sideOf = g => { const v = g === GAME ? settings.side : (store.get('settings', {}) || {})[g + 'Side']; return (GAMES[g].sides || []).indexOf(v) >= 0 ? v : ''; };
  const gameIcon = g => { const v = sideOf(g); return `<img class="gicon" src="img/games/${g}${v ? '_' + v : ''}.webp" alt="" title="${esc(GAMES[g].name)}">`; };
  const gameCover = g => {
    const v = sideOf(g), S = GAMES[g].sides, im = x => `<img src="img/games/c_${g}${x ? '_' + x : ''}.webp" alt="">`;
    return `<span class="gcover${S && !v ? ' two' : ''}">${!S ? im('') : v ? im(v) : S.map(im).join('')}</span>`;
  };
  const gameName = g => GAMES[g].name.replace(/^Pokémon /, '');
  // Where a game is picked: the last used ones, then every region with its games by generation, each followed by its ROM hacks
  const REGIONS = [['kanto', 'Kanto'], ['johto', 'Johto'], ['hoenn', 'Hoenn'], ['sinnoh', 'Sinnoh'], ['unova', 'Unova']];
  function lastGames() {
    const l = (store.get('recent', []) || []).concat(runs.slice().sort((a, b) => (b.used || 0) - (a.used || 0)).map(r => r.game));
    return uniq([GAME].concat(l)).filter(g => GAMES[g] && GAMES[g].file).slice(0, 6);
  }
  function gameSheet(pick) {
    let q = '', only = '';
    const cur = g => (g === GAME ? ' aria-current="true"' : ''), on = g => (g === GAME ? ' on' : '');
    const row = (g, sub) => {
      const G = GAMES[g];
      return `<button type="button" class="gr${on(g)}${sub ? ' sub' : ''}" data-pick="${g}"${cur(g)}>${gameIcon(g)}<span class="gr-t"><b>${esc(gameName(g))}</b>` +
        `<small>${sub ? 'ROM hack by ' + esc(G.by) : G.base ? `Hack of ${esc(gameName(G.base))} · ${esc(G.by)}` : 'Generation ' + G.gen}</small></span>${g === GAME ? ICON.check : ''}</button>`;
    };
    const hit = g => {
      const G = GAMES[g], t = norm([G.name, G.short, G.sub, G.by, G.tag, 'gen ' + G.gen, G.base ? 'rom hack' : 'original'].join(' '));
      return (!only || !!G.base === (only === 'hack')) && q.split(/\s+/).every(w => t.indexOf(norm(w)) >= 0);
    };
    const list = () => {
      const last = lastGames(), all = GAMES.order.slice().sort((a, b) => GAMES[a].gen - GAMES[b].gen);
      const h = REGIONS.map(r => {
        const mine = all.filter(g => GAMES[g].region === r[0]);
        const rows = [].concat.apply([], mine.filter(g => !GAMES[g].base).map(g => [g].concat(mine.filter(x => GAMES[x].base === g)))).filter(hit);
        return rows.length ? `<section class="greg"><h4>${r[1]}</h4>${rows.map(g => row(g, rows.indexOf(GAMES[g].base) >= 0)).join('')}</section>` : '';
      }).join('');
      const top = !q && !only && last.length > 1 ? '<div class="glast"><h4>Last used</h4><div class="gpick">' + last.map(g => `<button type="button" data-pick="${g}" class="${on(g)}"${cur(g)}>` +
        `${gameCover(g)}<span class="gp-n">${esc(GAMES[g].short)}</span></button>`).join('') + '</div></div>' : '';
      return top + (h ? `<div class="gregs">${h}</div>` : '<div class="pk-note">No game matches.</div>');
    };
    const chips = () => [['', 'All'], ['orig', 'Original games'], ['hack', 'ROM hacks']].map(c => `<button type="button" class="chip${only === c[0] ? ' on' : ''}" data-gonly="${c[0]}" aria-pressed="${only === c[0]}">${c[1]}</button>`).join('');
    openSheet(() => `<h3>Choose your game</h3><div class="pk-search">${searchBox('g-q', 'Game, region or maker', q)}<div class="gonly">${chips()}</div></div><div class="glist">${list()}</div>`, ev => {
      const b = ev.target.closest('[data-pick]'), f = ev.target.closest('[data-gonly]');
      if (f) {
        only = f.getAttribute('data-gonly');
        $('.gonly', sheet).innerHTML = chips();
        $('.glist', sheet).innerHTML = list();
        return;
      }
      if (!b) return;
      const g = b.getAttribute('data-pick');
      closeSheet();
      if (pick) pick(g); else if (g !== GAME) switchTo(g);
    });
    const inp = $('#g-q', sheet);
    inp.addEventListener('input', () => {
      q = inp.value.trim();
      $('.glist', sheet).innerHTML = list();
      $('[data-clear="g-q"]', sheet).hidden = !q;
    });
    // Enter takes the only game that is left
    inp.addEventListener('keydown', ev => {
      if (ev.key !== 'Enter') return;
      const l = $$('.glist [data-pick]', sheet);
      if (q && l.length === 1) l[0].click(); else inp.blur();
    });
  }
  // The six places of a run's team
  function runTeam(r) {
    let h = '';
    for (let i = 0; i < 6; i++) {
      const m = r.team[i];
      h += m ? `<span><img class="px" loading="lazy" src="${r.id === RUN.id ? monImg(m) : runMonImg(r, m)}" alt=""><small>${m.lv || ''}</small></span>` : '<span class="none"><i></i></span>';
    }
    return h;
  }
  function runCard(r) {
    const now = r.id === RUN.id, s = nuzStats(r);
    const sub = [gameName(r.game), s.dead ? `${s.dead} dead` : '', now ? 'playing now' : ago(r.used)].filter(Boolean).join(' · ');
    return `<div class="card run${now ? ' on' : ''}"><button type="button" class="run-go" data-run="${esc(r.id)}"${now ? ' aria-current="true"' : ''}>` +
      `<span class="run-top"><span class="run-t"><span class="run-n">${esc(r.name)}${r.kind === 'nuz' ? ' <span class="badge b-nuz">Nuzlocke</span>' : ''}</span><small>${esc(sub)}</small></span>${gameIcon(r.game)}</span>` +
      `<span class="run-team">${runTeam(r)}</span></button></div>`;
  }
  // Play a run: its game is shown from now on
  function activateRun(r, msg, hash) {
    r.used = Date.now();
    saveRuns();
    if (runs.indexOf(r) >= 0) store.set('activeRun', r.id);
    switchTo(r.game, { run: r, hash: WIDE ? ROOTS.team : hash || '#/team/run', flash: msg });
  }
  const seg2 = (k, cur, opts) => `<div class="seg" data-rs="${k}">${opts.map(o => `<button type="button" data-v="${o[0]}" class="${cur === o[0] ? 'on' : ''}">${esc(o[1])}</button>`).join('')}</div>`;
  const toggleRow = (k, on, label, help) => `<button type="button" class="tgl${on ? ' on' : ''}" data-tgl="${k}"><span class="tg-t">${esc(label)}${help ? `<small>${esc(help)}</small>` : ''}</span><span class="sw"><i></i></span></button>`;
  // A new run: game, kind and its first Pokémon (there is no run without one)
  function newRunSheet(o) {
    const st0 = settings.starter && starterOf(settings.starter)[0] ? starterOf(settings.starter)[1] : 0;
    const rs = Object.assign({ name: '', kind: 'nuz', first: st0, ask: true, dupes: true }, o || {});
    const keep = () => { const i = $('#rs-name'); if (i) rs.name = i.value; };
    const other = () => rs.first && !STARTERS.some(x => x[1] === rs.first);
    const opt = (id, label) => `<button type="button" class="pick${rs.first === id ? ' on' : ''}" data-first="${id}"><img class="px" src="${spr(id)}" alt=""><span>${esc(label)}</span></button>`;
    const render = () => '<h3>New run</h3><div class="ns">' +
      `<div class="fld"><span class="fl">Game</span><button type="button" class="gnow box" data-rgame="1">${gameIcon(GAME)}<span class="gl-t">${esc(gameName(GAME))}<small>${esc(GI.sub)}</small></span><b>Change</b></button></div>` +
      '<div class="fld"><span class="fl">Kind of run</span>' + seg2('kind', rs.kind, [['nuz', 'Nuzlocke'], ['team', 'Normal']]) +
      `<span class="fn">${rs.kind === 'nuz' ? 'Log the first Pokémon you meet in each place from the Places tab. Fainted Pokémon go to the graveyard.' : 'Your team and box, without Nuzlocke rules.'}</span></div>` +
      '<div class="fld col"><span class="fl">First Pokémon</span><div class="picks">' + STARTERS.map(x => opt(x[1], x[2])).join('') +
      (other() ? opt(rs.first, mon(rs.first).name) : '') + `<button type="button" class="pick" data-other="1">${ICON.search}<span>Other</span></button></div></div>` +
      fld('Name', `<input type="text" id="rs-name" maxlength="40" value="${esc(rs.name)}" placeholder="${esc(runName(GAME, rs.kind))}" autocomplete="off">`) +
      (rs.kind === 'nuz' ? toggleRow('ask', rs.ask, 'Ask for details when logging an encounter', (GB ? 'Level and stats.' : 'Level, ability, nature and stats.') + ' Off: one tap logs it as caught.') +
        toggleRow('dupes', rs.dupes, 'Mark dupes', 'Shows which Pokémon on a route are in an evolution family you already have.') : '') +
      `</div><div class="actions"><button type="button" class="btn" data-act="no">Cancel</button><button type="button" class="btn primary" data-act="yes"${rs.first ? '' : ' disabled'}>Start</button></div>`;
    openSheet(render, ev => {
      const t = ev.target, s = t.closest('[data-rs] button'), f = t.closest('[data-first]'), tg = t.closest('[data-tgl]'), a = t.closest('[data-act]');
      if (s) { keep(); rs.kind = s.getAttribute('data-v'); refreshSheet(); return; }
      if (f) { keep(); rs.first = +f.getAttribute('data-first'); refreshSheet(); return; }
      if (t.closest('[data-other]')) { keep(); speciesPicker('First Pokémon', id => { rs.first = id; newRunSheet(rs); }); return; }
      if (t.closest('[data-rgame]')) {
        keep();
        gameSheet(g => {
          if (g === GAME) { newRunSheet(rs); return; }
          switchTo(g, { newRun: { name: rs.name, kind: rs.kind, ask: rs.ask, dupes: rs.dupes } });
        });
        return;
      }
      if (tg) { const k = tg.getAttribute('data-tgl'); rs[k] = !rs[k]; tg.classList.toggle('on', rs[k]); return; }
      if (!a) return;
      if (a.getAttribute('data-act') !== 'yes') { closeSheet(); return; }
      if (!rs.first) return;
      keep();
      const r = newRun(GAME, rs.kind, (rs.name.trim() || runName(GAME, rs.kind)).slice(0, 40));
      r.opts = { ask: rs.ask, dupes: rs.dupes };
      const m = newMon(rs.first, 5), st = STARTERS.filter(x => x[1] === rs.first)[0];
      m.met = 'starter'; m.metLv = 5;
      r.team.push(m);
      // The run's starter is also the game's starter on the Trainers page (rival teams)
      if (st) { settings.starter = st[0]; saveSettings(); }
      runs.push(r);
      closeSheet();
      activateRun(r, `“${r.name}” started`);
    });
  }
  function runSheet(r) {
    const on = r.id === RUN.id;
    const render = () => `<h3>${esc(r.name)}<small>${esc(GAMES[r.game].name)} · ${RUN_KIND[r.kind]}</small></h3><div class="sheet-btns">` +
      `<button type="button" class="btn block" data-ra="rename">${ICON.edit}<span>Rename</span></button>` +
      (r.kind === 'nuz' ? toggleRow('ask', r.opts.ask !== false, 'Ask for details when logging an encounter', '') + toggleRow('dupes', r.opts.dupes !== false, 'Mark dupes on routes', '') : '') +
      `<button type="button" class="btn block danger" data-ra="delete">${ICON.trash}<span>Delete run</span></button></div>`;
    openSheet(render, ev => {
      const tg = ev.target.closest('[data-tgl]');
      if (tg) {
        const k = tg.getAttribute('data-tgl');
        r.opts[k] = r.opts[k] === false;
        tg.classList.toggle('on', r.opts[k]);
        saveRuns(); rendered.loc = false;
        return;
      }
      const b = ev.target.closest('[data-ra]');
      if (!b) return;
      const a = b.getAttribute('data-ra');
      if (a === 'rename') {
        openSheet(() => '<h3>Rename run</h3><div class="ns">' + fld('Name', `<input type="text" id="rn-name" maxlength="40" value="${esc(r.name)}" autocomplete="off">`) + '</div>' +
          '<div class="actions"><button type="button" class="btn" data-act="no">Cancel</button><button type="button" class="btn primary" data-act="yes">Save</button></div>',
        e2 => {
          const x = e2.target.closest('[data-act]');
          if (!x) return;
          if (x.getAttribute('data-act') === 'yes') {
            r.name = ($('#rn-name').value.trim() || r.name).slice(0, 40);
            saveRuns(); rendered.team = false; topKey = '';
            show();
          }
          closeSheet();
        });
        setTimeout(() => { const i = $('#rn-name'); if (i) { i.focus(); i.select(); } }, 250);
        return;
      }
      if (a === 'delete') {
        openSheet(() => `<h3>Delete “${esc(r.name)}”?</h3><div class="prose"><p>${esc(runMeta(r))}. This can’t be undone` +
          '.' + '</p></div>' +
          '<div class="actions"><button type="button" class="btn" data-act="no">Cancel</button><button type="button" class="btn primary" data-act="yes">Delete</button></div>',
        e2 => {
          const x = e2.target.closest('[data-act]');
          if (!x) return;
          closeSheet();
          if (x.getAttribute('data-act') !== 'yes') return;
          runs.splice(runs.indexOf(r), 1);
          if (!on) { saveRuns(); toast(`“${r.name}” deleted`); rendered.team = false; show(); return; }
          store.set('runs', runs);
          store.set('activeRun', null);
          switchTo(GAME, { hash: ROOTS.team, flash: `“${r.name}” deleted` });
        });
      }
    });
  }
  function onRunsClick(ev) {
    if (ev.target.closest('[data-newrun]')) { newRunSheet(); return true; }
    const mm = ev.target.closest('[data-runmenu]');
    if (mm) { const r = runs.filter(x => x.id === mm.getAttribute('data-runmenu'))[0]; if (r) runSheet(r); return true; }
    const c = ev.target.closest('[data-run]');
    if (c) {
      const r = runs.filter(x => x.id === c.getAttribute('data-run'))[0];
      if (!r) return true;
      if (r.id !== RUN.id) activateRun(r);
      else if (WIDE) { state.stacks.team = [{ h: ROOTS.team, y: 0 }]; show(); }
      else go('#/team/run');
      return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- Nuzlocke: encounters
  const famRoot = id => { let x = id, n = 0; while (EVO_TO[x] && n++ < 6) x = EVO_TO[x][0].from; return x; };
  // Evolution families you already have (for the dupes clause)
  function ownedFams() {
    const f = {};
    ['team', 'box', 'dead'].forEach(k => RUN[k].forEach(m => { f[famRoot(m.id)] = 1; }));
    Object.keys(RUN.enc).forEach(k => { if (RUN.enc[k].s === 'caught') f[famRoot(RUN.enc[k].p)] = 1; });
    return f;
  }
  const hasWild = l => l.areas.length > 0 || (l.specials || []).some(s => s.kind !== 'trade' && s.kind !== 'breed');
  // Encounters are kept by place. A place can have several: 'route-203', 'route-203#2', …
  const encPlace = k => k.split('#')[0];
  const encKeys = lid => Object.keys(RUN.enc).filter(k => encPlace(k) === lid).sort((a, b) => (+a.split('#')[1] || 1) - (+b.split('#')[1] || 1));
  const encNewKey = lid => { const ks = encKeys(lid); return ks.length ? `${lid}#${(+ks[ks.length - 1].split('#')[1] || 1) + 1}` : lid; };
  // f: the form or look that was met, missing in older logs
  const encImg = e => spr(e.p, e.f || '');
  const encName = e => formTitle(mon(e.p), formIdx(mon(e.p), e.f));
  const encHas = (lid, pid, key) => encKeys(lid).some(k => RUN.enc[k].p === pid && (key === undefined || RUN.enc[k].f === undefined || RUN.enc[k].f === key));
  const encPlaces = () => LOCS.filter(l => hasWild(l) && encKeys(l.id).length).length;
  // State of an encounter: {e, m, st: 'alive' | 'dead' | 'gone' | 'ko' | 'fled'}
  function encState(key) {
    const e = RUN.enc[key];
    if (!e) return null;
    if (e.s !== 'caught') return { e: e, st: e.s };
    const f = findMon(e.uid);
    return { e: e, f: f, st: !f ? 'gone' : f.list === 'dead' ? 'dead' : 'alive' };
  }
  const EST = { alive: 'Caught', dead: 'Fainted', gone: 'Caught (released)', ko: 'Knocked out', fled: 'Ran away' };
  function encBadge(lid) {
    const ks = encKeys(lid);
    return ks.slice(0, 2).map(k => {
      const s = encState(k), ic = s.st === 'alive' || s.st === 'gone' ? ICON.check : s.st === 'dead' ? ICON.skull : ICON.close;
      return `<span class="encb s-${s.st}" title="${esc(EST[s.st])}"><img class="px" src="${encImg(s.e)}" alt="">${ic}</span>`;
    }).join('') + (ks.length > 2 ? `<span class="encb-n">+${ks.length - 2}</span>` : '');
  }
  function nextOpenPlace() {
    // The first open place after the furthest one with an encounter (story order), else the first open one
    const last = Math.max.apply(null, [-1].concat(Object.keys(RUN.enc).map(k => (LOC[encPlace(k)] ? LOC[encPlace(k)].idx : -1))));
    const open = LOCS.filter(l => hasWild(l) && !encKeys(l.id).length);
    return open.filter(l => l.idx > last)[0] || open[0] || null;
  }
  function encCard(l) {
    const ks = encKeys(l.id);
    const other = `<div class="enc-more">${ks.length ? 'Met another one here? Tap it below, or ' : hasWild(l) ? 'Gifts and eggs count too: tap one below, or ' : ''}<button type="button" class="linkbtn" data-encother="1">${ks.length || hasWild(l) ? 'pick any Pokémon' : 'Log a Pokémon you got here'}</button></div>`;
    if (!ks.length && !hasWild(l)) return other;
    if (!ks.length) {
      return `<div class="card enc-card open">${ICON.skull}<div><b>Nuzlocke · ${esc(RUN.name)}</b><br>` +
        `<span class="muted">No encounter here yet. Tap the first Pokémon you meet below${RUN.opts.ask === false ? ' (one tap logs it as caught)' : ''}.</span></div></div>` + other;
    }
    return ks.map((k, i) => encOne(k, ks.length > 1 ? `Encounter ${i + 1} here` : 'Your encounter here')).join('') +
      other;
  }
  function encOne(key, title) {
    const s = encState(key);
    const m = s.f ? s.f.m : null;
    const where = s.f ? (s.f.list === 'team' ? 'In your team' : s.f.list === 'box' ? 'In your box' : 'Fainted' + (m.cause ? ': ' + m.cause : '')) : '';
    const h = s.f ? (s.f.list === 'team' ? `#/team/${s.f.i}` : `#/team/${s.f.list}/${s.f.i}`) : '';
    return `<div class="card enc-card s-${s.st}"><img class="px" src="${m ? monImg(m) : encImg(s.e)}" alt="">` +
      `<div class="ec-mid"><div class="ec-k">${title}</div><div class="ec-name">${esc(m ? monName(m) : encName(s.e))}${m && m.nick ? ` <small>${esc(formName(m))}</small>` : ''}</div>` +
      `<div class="ec-sub"><span class="encs s-${s.st}">${esc(EST[s.st])}</span>${(m ? m.metLv : s.e.lv) ? ` · met at Lv. ${m ? m.metLv : s.e.lv}` : ''}${where ? ' · ' + esc(where) : ''}</div></div>` +
      `<div class="ec-btns">${h ? `<a class="tbtn" href="${h}">${ICON.edit}<span>Edit</span></a>` : ''}` +
      `<button type="button" class="tbtn" data-encclear="${esc(key)}">${ICON.close}<span>Clear</span></button></div></div>`;
  }
  // Level of a wild Pokémon: the levels of the encounter table it was tapped in
  function lvOpts(r) { if (!r) return []; const a = []; for (let i = r[0]; i <= r[1] && a.length < 40; i++) a.push(i); return a; }
  // IVs from the stats seen in the game (0 or blank: not typed in), the level and the nature. ev: its EVs, or null when
  // they are not known: then every IV counts that some amount of EVs brings to that stat, at most 510 in total.
  // prev: ranges known from before, [[lo, hi], …]. Returns {ok: six sorted lists, need: the fewest EVs for each IV}
  // or null when the stats do not fit.
  // Gen 1 and 2: DVs and Stat Exp. The Special stats share both, and the HP DV follows from the other four.
  const seOf = e => (e ? (4 * e - 1) * (4 * e - 1) + 1 : 0);        // the least Stat Exp. that counts as e
  function dvFit(m, st, ev, prev) {
    const base = look(mon(m.id), m.fi).stats, need = six(0).map(() => ({}));
    const fits = (k, s) => !(st[k] > 0) || s[k] === st[k];
    for (let dv = 0; dv < 16; dv++) {
      for (let e = 0; e < (ev ? 1 : 64); e++) {
        const x = ev || six(seOf(e)), s = statsAt(base, m.lv, six(dv), x);
        [0, 1, 2, 5].forEach(k => { if (need[k][dv] == null && fits(k, s)) need[k][dv] = x[k]; });
        if (need[3][dv] == null && fits(3, s) && (GEN1 || fits(4, s))) need[3][dv] = x[3];
      }
    }
    const cuts = [need];
    if (prev) cuts.unshift(need.map((n, k) => { const o = {}; Object.keys(n).forEach(v => { if (v >= prev[k][0] && v <= prev[k][1]) o[v] = n[v]; }); return o; }));
    for (const c of cuts) {
      const on = six(0).map(() => ({})), bits = [[1, 8], [2, 4], [5, 2], [3, 1]];
      Object.keys(c[0]).forEach(h => {
        const l = bits.map(b => Object.keys(c[b[0]]).filter(v => (v & 1) === (h & b[1] ? 1 : 0)));
        if (!l.every(x => x.length)) return;
        on[0][h] = 1;
        l.forEach((x, i) => x.forEach(v => { on[bits[i][0]][v] = 1; }));
      });
      if (!Object.keys(on[0]).length) continue;
      on[4] = on[3]; c[4] = c[3];
      return { ok: on.map(o => Object.keys(o).map(Number).sort((a, b) => a - b)), need: c, open: !ev };
    }
    return null;
  }
  function ivFit(m, st, ev, prev) {
    if (GB) return dvFit(m, st, ev, prev);
    const base = look(mon(m.id), m.fi).stats;
    let need = six(0).map(() => ({}));
    for (let iv = 0; iv < 32; iv++) {
      for (let e = 0; e < (ev ? 1 : 64); e++) {
        const s = CALC.calcStats(base, m.lv, six(iv), ev || six(e * 4), m.nat, m.id);
        for (let k = 0; k < 6; k++) if (need[k][iv] == null && (!(st[k] > 0) || s[k] === st[k])) need[k][iv] = ev ? ev[k] : e * 4;
      }
    }
    if (prev) {
      const cut = need.map((n, k) => { const o = {}; Object.keys(n).forEach(v => { if (v >= prev[k][0] && v <= prev[k][1]) o[v] = n[v]; }); return o; });
      if (cut.every(n => Object.keys(n).length)) need = cut;
    }
    if (need.some(n => !Object.keys(n).length)) return null;
    if (!ev) {
      const low = need.map(n => Math.min.apply(null, Object.keys(n).map(v => n[v]))), all = sum(low);
      if (all > 510) return null;
      need.forEach((n, k) => Object.keys(n).forEach(v => { if (all - low[k] + n[v] > 510) delete n[v]; }));
    }
    return { ok: need.map(n => Object.keys(n).map(Number).sort((a, b) => a - b)), need: need, open: !ev };
  }
  // trained: it has EVs nobody counted. Stats that only fit with EVs count as trained too.
  function ivFitAuto(m, st, trained, prev) {
    const ev = m.evGuess ? six(0) : m.ev;
    return (trained ? null : ivFit(m, st, ev, prev)) || ivFit(m, st, null, prev);
  }
  // Takes the middle of each range, and EVs that give exactly the stats that were typed in
  function useFit(m, f) {
    const iv = f.ok.map(ivMid), evOf = () => iv.map((v, k) => f.need[k][v]);
    if (GB) {
      // The DVs nearest to the middle that go with one of the possible HP DVs
      let best = null;
      f.ok[0].forEach(h => {
        const o = [h, 0, 0, 0, 0, 0], d = sum([[1, 8], [2, 4], [5, 2], [3, 1]].map(b => {
          const c = f.ok[b[0]].filter(v => (v & 1) === (h & b[1] ? 1 : 0)).map(v => [Math.abs(v - iv[b[0]]), v]).sort((x, y) => x[0] - y[0])[0];
          o[b[0]] = c ? c[1] : 0;
          return c ? c[0] : 99;
        }));
        if (!best || d < best[0]) best = [d, o];
      });
      best[1].forEach((v, k) => { iv[k] = v; });
      iv[4] = iv[3];
    }
    while (f.open && !GB && sum(evOf()) > 510) {
      let k = -1;
      for (let j = 0; j < 6; j++) if (f.ok[j].indexOf(iv[j]) < f.ok[j].length - 1 && (k < 0 || f.need[j][iv[j]] > f.need[k][iv[k]])) k = j;
      if (k < 0) break;
      iv[k] = f.ok[k][f.ok[k].indexOf(iv[k]) + 1];
    }
    m.iv = iv; m.ev = evOf().map(x => x || 0); m.st = null;
    m.ivr = f.ok.map(a => [a[0], a[a.length - 1]]);
    delete m.ivu; delete m.ivGuess;
    if (f.open) m.evGuess = true;
  }
  function ivText(a) {
    if (!a.length) return '<b class="bad">?</b>';
    if (a.length > IV_MAX) return `<span class="muted">0–${IV_MAX}</span>`;
    if (a.length === 1) return `<b>${a[0]}</b>`;
    return `${a[0]}–${a[a.length - 1]}`;
  }
  const ivMid = a => a[Math.floor((a.length - 1) / 2)];
  function natGrid(cur, attr) {
    const lab = ['Atk', 'Def', 'Spe', 'SpA', 'SpD'];
    let h = `<div class="natg"><span class="ng-c"></span>${lab.map(x => `<span class="ng-h">−${x}</span>`).join('')}`;
    for (let r = 0; r < 5; r++) {
      h += `<span class="ng-h ng-r">+${lab[r]}</span>`;
      for (let c = 0; c < 5; c++) {
        const n = NATURES[r * 5 + c];
        h += `<button type="button" class="ng${r === c ? ' neu' : ''}${n === cur ? ' on' : ''}" ${attr}="${n}">${n}</button>`;
      }
    }
    return h + '</div>';
  }
  // The sheet for a Pokémon's details. ES.l: the place of an encounter; without one a Pokémon is added by hand,
  // and with ES.m the stats of one that is already there are typed in
  let ES = null;
  function encSheetHtml() {
    const s = ES, p = s.p, lk = look(p, s.fi), name = formTitle(p, s.fi);
    const lvs = lvOpts(s.lvr);
    const abil = lk.abilities;
    let h = `<div class="es-head"><img class="px" src="${monImg({ id: p.id, fi: s.fi })}" alt=""><div class="es-mid"><div class="es-name">${esc(name)}</div>` +
      `<div class="types">${lk.types.map(t => typePill(t, true)).join('')}</div><div class="es-sub">${s.l ? esc(s.l.name) + (s.lvr ? ' · ' + lvText(s.lvr) : '') : s.m ? 'Its stats now' : 'Add a Pokémon'}</div></div>` +
      `<a class="tbtn es-dex" href="${monHref({ id: p.id, fi: s.fi })}" data-esdex="1">${ICON.dex}<span>Pokédex</span></a></div>`;
    if (s.l && encKeys(s.l.id).length) {
      h += '<div class="es-sec"><div class="es-l">This place already has an encounter</div><div class="es-chips">' +
        [['', 'Log another one']].concat(encKeys(s.l.id).map(k => {
          const x = encState(k), n = x.f ? monName(x.f.m) : mon(x.e.p).name;
          return [k, x.e.p === p.id ? `Edit ${n}` : `Replace ${n}`];
        })).map(x => `<button type="button" class="chip${s.key === x[0] ? ' on' : ''}" data-eskey="${esc(x[0])}">${esc(x[1])}</button>`).join('') + '</div></div>';
    }
    if (s.old && !s.same && s.oldM && s.oldM.list !== 'dead') {
      h += `<div class="es-warn">${ICON.info}<span>${esc(monName(s.oldM.m))} will be removed from your ${s.oldM.list}.</span></div>`;
    }
    if (s.dupe) h += `<div class="es-warn dupe">${ICON.info}<span>Dupe: you already have a Pokémon of this evolution family.</span></div>`;
    if (s.l) h += `<div class="es-sec">${seg2('out', s.out, [['caught', 'Caught'], ['ko', 'Knocked out'], ['fled', 'Ran away']])}</div>`;
    if (s.out === 'caught') {
      h += '<div class="es-sec"><div class="es-l">Level' + (lvs.length === 1 ? ' <small>only one possible</small>' : '') + '</div>';
      if (lvs.length && lvs.length <= 16) h += `<div class="es-chips">${lvs.map(v => `<button type="button" class="chip${v === s.lv ? ' on' : ''}" data-eslv="${v}">${v}</button>`).join('')}</div>`;
      else h += `<input type="number" inputmode="numeric" class="es-in" id="es-lv" min="1" max="100" value="${s.lv || ''}" placeholder="Level">`;
      h += '</div>';
      if (!GB) h += `<div class="es-sec"><div class="es-l">Nature${s.nat ? ` <small>${esc(s.nat)}${esc(natLabel(s.nat))}</small>` : ''}</div>${natGrid(s.nat, 'data-esnat')}</div>`;
      h += '<div class="es-sec es-iv"><div class="es-l">Stats <small>from its summary screen; its ' + IVN + 's come from these</small></div><div class="es-stats">' +
        perStat(k => `<label><span>${STAT_ABBR[k]}</span><input type="number" inputmode="numeric" min="1" max="999" data-esst="${k}" value="${s.st[k] || ''}"><i data-esiv="${k}"></i></label>`) + '</div>' +
        (s.l ? '' : `<div class="es-ev">${seg2('tr', s.tr, [['0', GB ? 'Not battled yet' : 'No EVs yet'], ['1', 'Has battled']])}</div>`) +
        '<div class="es-note" id="es-ivnote"></div></div>';
      if (!s.m) {
      if (!GB) h += `<div class="es-sec"><div class="es-l">Ability${abil.length === 1 ? ' <small>only one possible</small>' : ''}</div><div class="es-chips">` +
        abil.map(a => `<button type="button" class="chip${a === s.ab ? ' on' : ''}" data-esab="${esc(a)}">${esc(a)}</button>`).join('') + '</div>' +
        (s.ab && D.abilities[s.ab] ? `<div class="es-note">${esc(D.abilities[s.ab])}</div>` : '') + '</div>';
      const lv = s.lv || (s.lvr ? s.lvr[0] : 0);
      const mv = lv ? defaultMoves(p, s.fi, lv) : [];
      const same = s.lvr && s.lvr[0] !== s.lvr[1] && JSON.stringify(defaultMoves(p, s.fi, s.lvr[0])) === JSON.stringify(defaultMoves(p, s.fi, s.lvr[1]));
      h += `<div class="es-sec"><div class="es-l">Moves <small>${!lv ? 'pick the level' : s.lv || same ? 'filled in from its level-up moves' : `at Lv. ${lv}; pick the level to be sure`}</small></div>` +
        (mv.length ? `<div class="ms-moves">${mv.map(mi => moveChip(mi, { two: true })).join('')}</div>` : '<div class="es-note">Pick its level to fill in the moves it knows.</div>') + '</div>';
      h += `<div class="es-sec"><div class="es-l">Nickname</div><input type="text" class="es-in" id="es-nick" maxlength="12" value="${esc(s.nick)}" placeholder="${esc(name)}" autocomplete="off"></div>`;
      h += `<div class="es-sec"><div class="es-l">Put it in</div>${seg2('dest', s.dest, [['team', `Team (${team.length - (s.oldM && s.oldM.list === 'team' ? 1 : 0)}/6)`], ['box', 'Box']])}</div>`;
      }
    }
    if (s.l) h += `<div class="es-sec">${toggleRow('ask', RUN.opts.ask !== false, 'Ask for these details next time', 'Off: one tap logs the Pokémon as caught')}</div>`;
    h += '<div class="actions es-act"><button type="button" class="btn" data-act="no">Cancel</button><button type="button" class="btn primary" data-act="yes">' + (s.l || s.m ? 'Save' : 'Add') + '</button></div>';
    return h;
  }
  // What the typed stats say about the IVs, or null
  function esFit(s) {
    const m = { id: s.p.id, fi: s.fi, lv: s.lv || (s.lvr ? s.lvr[0] : 5), nat: s.nat || 'Hardy', ev: s.m ? s.m.ev : six(0), evGuess: s.m && s.m.evGuess };
    return s.l ? ivFit(m, s.st, six(0)) : ivFitAuto(m, s.st, s.tr === '1', s.m && s.m.ivr);
  }
  // Live IV ranges in the encounter sheet
  function encIvRefresh() {
    const s = ES;
    if (!s || s.out !== 'caught') return;
    const note = $('#es-ivnote');
    if (!note) return;
    const put = f => $$('[data-esiv]').forEach(el => { el.innerHTML = f ? IVN + ' ' + ivText(f.ok[+el.getAttribute('data-esiv')]) : ''; });
    if (!s.st.some(x => x > 0)) { put(null); note.textContent = `Left empty, its ${IVN}s count as not known and ${IV_AVG} is used for each.`; return; }
    if (!s.lv) { put(null); note.textContent = 'Pick its level first.'; return; }
    const f = esFit(s);
    put(f);
    if (!f) { note.innerHTML = '<b class="bad">These stats don’t fit.</b> Check the level' + (GB ? '' : ', the nature') + ' and the numbers.'; return; }
    const wide = f.ok.some(a => a.length > 6);
    if (GB) {
      note.innerHTML = (f.open ? (s.tr === '1' ? '' : 'These stats only fit with Stat Exp. from battles. ') + 'Its Stat Exp. is not known, so each DV is a range. ' : '') +
        (wide ? 'Type its stats in again at a higher level to narrow the ranges down.' : '');
      return;
    }
    note.innerHTML = (s.nat ? '' : '<b>Pick the nature</b> to get the right IVs, a neutral one is assumed. ') +
      (f.open ? (s.tr === '1' ? '' : 'These stats only fit with EVs. ') + 'Its EVs are not known, so each IV is a range. ' : '') +
      (wide && s.nat ? 'Type its stats in again at a higher level to narrow the ranges down.' : '');
  }
  const freshES = (p, o) => Object.assign({ l: null, m: null, p: p, fi: 0, lvr: null, out: 'caught', old: null, oldM: null, same: null, dupe: false, lv: 0,
    ab: look(p, o.fi).abilities[0] || '', nat: '', nick: '', st: ['', '', '', '', '', ''], tr: '0', dest: team.length < 6 ? 'team' : 'box' }, o);
  function openES() {
    openSheet(encSheetHtml, onEncClick);
    sheet.oninput = onEncInput;
    encIvRefresh();
  }
  // Add a Pokémon by hand: its level, nature and stats
  function openAdd(id, fi) { ES = freshES(mon(id), { fi: fi || 0, lv: defaultLv() }); openES(); }
  // The stats of a Pokémon you have, for its IVs. done() after a change
  function openStats(m, done) {
    ES = freshES(mon(m.id), { m: m, fi: m.fi, done: done, lv: m.lv, nat: m.ivu && m.nat === 'Hardy' ? '' : m.nat, st: m.st ? m.st.slice() : ['', '', '', '', '', ''], tr: m.evGuess ? '1' : '0' });
    openES();
  }
  function openEncounter(l, pid, lvr, fi, key) {
    const abs = look(mon(pid), fi).abilities;
    ES = freshES(mon(pid), { l: l, fi: fi || 0, fk: key, lvr: lvr, lv: lvr && lvr[0] === lvr[1] ? lvr[0] : 0, ab: abs.length === 1 ? abs[0] : '' });
    encTarget('');
    openES();
  }
  // What the sheet saves to: a new encounter of the place ('') or one that is logged there
  function encTarget(key) {
    const s = ES, pid = s.p.id, was = s.same, old = key ? RUN.enc[key] : null, oldM = old && old.uid ? findMon(old.uid) : null;
    const same = oldM && oldM.m.id === pid && old.s === 'caught' && (s.fk === undefined || (oldM.m.fi || 0) === s.fi) ? oldM.m : null;
    const fams = ownedFams();
    if (same || (old && famRoot(old.p) === famRoot(pid))) delete fams[famRoot(pid)];
    s.key = key; s.old = old; s.oldM = oldM; s.same = same;
    s.dupe = RUN.opts.dupes !== false && !!fams[famRoot(pid)];
    if (same) {
      s.lv = same.metLv || same.lv; s.ab = same.ab; s.nat = same.ivu && same.nat === 'Hardy' ? '' : same.nat; s.nick = same.nick;
      s.dest = oldM.list === 'box' ? 'box' : 'team';
    } else {
      if (was) { s.nick = ''; s.nat = ''; }
      s.dest = team.length < 6 || (oldM && oldM.list === 'team') ? 'team' : 'box';
    }
    s.out = old && old.p === pid ? old.s : s.out;
  }
  function onEncInput(ev) {
    if (!ES) return;
    const el = ev.target;
    if (el.id === 'es-nick') ES.nick = el.value.trim().slice(0, 12);
    else if (el.id === 'es-lv') { ES.lv = clampInt(el.value, 1, 100, 0); encIvRefresh(); }
    else if (el.hasAttribute('data-esst')) {
      const k = +el.getAttribute('data-esst');
      ES.st[k] = clampInt(el.value, 0, 999, 0) || '';
      if (GEN1 && k === 3) ES.st[4] = ES.st[3];
      encIvRefresh();
    }
  }
  function refreshEnc() {
    const y = sheet.scrollTop;
    refreshSheet();
    sheet.scrollTop = y;
    encIvRefresh();
  }
  function onEncClick(ev) {
    const s = ES, t = ev.target;
    if (!s) return;
    if (t.closest('[data-esdex]')) { closeSheet(); return; } // the link opens the Pokédex page
    const sg = t.closest('[data-rs] button');
    if (sg) { s[sg.parentNode.getAttribute('data-rs')] = sg.getAttribute('data-v'); refreshEnc(); return; }
    const lv = t.closest('[data-eslv]');
    if (lv) { s.lv = +lv.getAttribute('data-eslv'); refreshEnc(); return; }
    const ab = t.closest('[data-esab]');
    if (ab) { s.ab = ab.getAttribute('data-esab'); refreshEnc(); return; }
    const ek = t.closest('[data-eskey]');
    if (ek) { encTarget(ek.getAttribute('data-eskey')); refreshEnc(); return; }
    const nt = t.closest('[data-esnat]');
    if (nt) { s.nat = nt.getAttribute('data-esnat') === s.nat ? '' : nt.getAttribute('data-esnat'); refreshEnc(); return; }
    const mvb = t.closest('[data-move]');
    if (mvb) return;
    const tg = t.closest('[data-tgl]');
    if (tg) { RUN.opts.ask = RUN.opts.ask === false; tg.classList.toggle('on', RUN.opts.ask); saveRuns(); return; }
    const a = t.closest('[data-act]');
    if (!a) return;
    if (a.getAttribute('data-act') !== 'yes') { closeSheet(); ES = null; return; }
    if (s.l) saveEncounter(); else saveByHand();
  }
  // A Pokémon added by hand, or new stats of one you have
  function saveByHand() {
    const s = ES, p = s.p, typed = s.st.some(x => x > 0), f = typed ? esFit(s) : null;
    if (!s.lv) { toast('Type in its level'); return; }
    if (typed && !f) { toast(`These stats don’t fit: check the level${GB ? '' : ', nature'} and numbers`); return; }
    ES = null;
    closeSheet();
    if (s.m) {
      s.m.lv = s.lv;
      if (s.nat) s.m.nat = s.nat;
      if (f) { useFit(s.m, f); toast(`${IVN}s of ${monName(s.m)} worked out`); }
      s.done();
      return;
    }
    const m = newMon(p.id, s.lv, s.fi);
    m.nat = s.nat || 'Hardy'; m.ab = s.ab || m.ab; m.nick = s.nick;
    if (f) useFit(m, f);
    const list = putInRun(m, s.dest);
    saveTeam(); saveCalc();
    toast(`${monName(m)} added to your ${list}`);
    go(list === 'team' ? '#/team/' + (team.length - 1) : '#/team/box/' + (RUN.box.length - 1));
  }
  function saveEncounter() {
    const s = ES, p = s.p, l = s.l, key = s.key || encNewKey(l.id);
    ES = null;
    closeSheet();
    // A wrong log of this place: take the old Pokémon out (if it is not the one being edited)
    if (s.oldM && !(s.same && s.out === 'caught') && s.oldM.list !== 'dead') {
      const f = findMon(s.oldM.m.uid);
      if (f) { RUN[f.list].splice(f.i, 1); }
    }
    if (s.out !== 'caught') {
      RUN.enc[key] = { p: p.id, s: s.out, uid: '', lv: s.lv || 0, f: s.fk || '' };
      saveTeam(); saveCalc();
      toast(`${encName(RUN.enc[key])}: ${ENC_OUT[s.out].toLowerCase()} on ${l.name}`);
      rerenderDetail();
      return;
    }
    const lv = s.lv || (s.lvr ? s.lvr[0] : 5);
    let m = s.same;
    const fresh = !m;
    if (fresh) m = newMon(p.id, lv, s.fi);
    else if (m.lv === (m.metLv || m.lv)) { m.lv = lv; m.mv = defaultMoves(p, m.fi, lv); }
    m.metLv = lv; m.met = l.id;
    if (!m.fi && hasLook(p.id, s.fk)) m.lk = s.fk;
    m.ab = s.ab || look(p, m.fi).abilities[0] || '';
    m.nat = s.nat || 'Hardy';
    m.nick = s.nick;
    const fit = s.st.some(x => x > 0) ? ivFit({ id: p.id, fi: m.fi, lv: lv, nat: m.nat }, s.st, six(0)) : null;
    // A Pokémon that was trained since keeps its EVs
    if (fit) { const ev = m.ev, eg = m.evGuess; useFit(m, fit); if (!fresh) { m.ev = ev; if (eg) m.evGuess = true; } }
    let dest = s.dest;
    if (dest === 'team' && team.length >= 6 && !(s.same && s.oldM.list === 'team')) dest = 'box';
    if (fresh) {
      RUN[dest].push(m);
    } else {
      const f = findMon(m.uid);
      if (f && f.list !== dest && f.list !== 'dead') {
        RUN[f.list].splice(f.i, 1);
        RUN[dest].push(m);
      }
    }
    RUN.enc[key] = { p: p.id, s: 'caught', uid: m.uid, lv: lv, f: s.fk || '' };
    saveTeam(); saveCalc();
    toast(`${monName(m)} ${fresh ? 'caught' : 'updated'} · ${dest === 'team' ? 'in your team' : 'in your box'}`);
    rerenderDetail();
  }
  // One tap, no dialog: caught, at the lowest level, first ability
  function quickEncounter(l, pid, lvr, fi, key) {
    const p = mon(pid), lv = lvr ? lvr[0] : 5, m = newMon(pid, lv, fi);
    m.met = l.id; m.metLv = lv;
    if (!m.fi && hasLook(pid, key)) m.lk = key;
    const dest = team.length < 6 ? 'team' : 'box';
    RUN[dest].push(m);
    RUN.enc[l.id] = { p: pid, s: 'caught', uid: m.uid, lv: lv, f: key || '' };
    saveTeam(); saveCalc();
    toast(`${monName(m)} caught · ${dest === 'team' ? 'in your team' : 'in your box'}. Tap Edit to add details.`);
    rerenderDetail();
  }
  function onEncTap(el) {
    const l = LOC[parse(cur().h).id];
    if (!l) return;
    const pid = +el.getAttribute('data-enc');
    const m = /^(\d+)-(\d+)$/.exec(el.getAttribute('data-lv') || '');
    const lvr = m ? [+m[1], +m[2]] : null, key = el.getAttribute('data-fk') || '', fi = formIdx(mon(pid), key);
    if (RUN.opts.ask === false && !encKeys(l.id).length && !el.classList.contains('dupe')) quickEncounter(l, pid, lvr, fi, key);
    else openEncounter(l, pid, lvr, fi, key);
  }
  function clearEncounter(key) {
    const s = encState(key), lid = encPlace(key), left = encKeys(lid).length - 1;
    if (!s) return;
    const m = s.f ? s.f.m : null;
    openSheet(() => `<h3>Clear this encounter?</h3><div class="prose"><p>${esc(encName(s.e))} no longer counts as an encounter of ${esc(LOC[lid] ? LOC[lid].name : '')}${left ? '' : ', which is open again'}.` +
      (m && s.f.list !== 'dead' ? ` What about ${esc(monName(m))}?` : '') + '</p></div>' +
      (m && s.f.list !== 'dead' ? '<div class="sheet-btns"><button type="button" class="btn block" data-act="keep">Keep the Pokémon, clear the encounter</button>' +
        `<button type="button" class="btn primary block" data-act="all">Remove it from your ${s.f.list} too</button><button type="button" class="btn block" data-act="no">Cancel</button></div>`
        : '<div class="actions"><button type="button" class="btn" data-act="no">Cancel</button><button type="button" class="btn primary" data-act="keep">Clear</button></div>'),
    ev => {
      const a = ev.target.closest('[data-act]');
      if (!a) return;
      closeSheet();
      const k = a.getAttribute('data-act');
      if (k === 'no') return;
      if (k === 'all' && s.f) { RUN[s.f.list].splice(s.f.i, 1); }
      delete RUN.enc[key];
      saveTeam(); saveCalc();
      toast('Encounter cleared');
      rerenderDetail();
    });
  }

  // ---------------------------------------------------------------- team lists: team, box, graveyard
  function moveMon(from, i, to, cause) {
    const L = RUN[from], m = L[i];
    if (!m) return false;
    if (to === 'team' && team.length >= 6) { toast('Your team is full (6 Pokémon)'); return false; }
    L.splice(i, 1);
    if (to === 'dead') { m.cause = (cause || '').slice(0, 80); m.died = Date.now(); } else { delete m.cause; delete m.died; }
    RUN[to].push(m);
    saveTeam(); saveCalc();
    return true;
  }
  const metText = m => (m.met === 'starter' ? 'Starter' : m.met && LOC[m.met] ? 'Met on ' + LOC[m.met].name : '') + (m.metLv && m.met ? `, Lv. ${m.metLv}` : '');
  // ---------------------------------------------------------------- pickers (bottom sheets with search)
  function pickerSheet(o) {
    let q = '';
    openSheet(() => `<h3>${esc(o.title)}</h3><div class="pk-search">${searchBox('pk-q', o.placeholder, q)}</div><div class="pk-list" id="pk-list">${o.rows(q)}</div>`,
      ev => {
        if (infoClick(ev)) return;
        const b = ev.target.closest('[data-pick]');
        if (!b) return;
        closeSheet();
        o.onPick(b.getAttribute('data-pick'));
      });
    const inp = $('#pk-q', sheet);
    inp.addEventListener('input', () => {
      q = inp.value;
      $('#pk-list', sheet).innerHTML = o.rows(q);
      $('[data-clear="pk-q"]', sheet).hidden = !q;
    });
    inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') inp.blur(); });
  }
  function speciesPicker(title, done) {
    pickerSheet({
      title: title, placeholder: 'Search name or number',
      rows: q => {
        const raw = q.trim().toLowerCase().replace(/^#/, ''), nq = norm(raw), isNum = /^\d+$/.test(raw);
        const list = MON.filter(p => !raw || (isNum ? String(p.id).indexOf(raw.replace(/^0+/, '')) === 0 : norm(p.name).indexOf(nq) >= 0));
        if (raw && !isNum) list.sort((a, b) => (norm(a.name).indexOf(nq) === 0 ? 0 : 1) - (norm(b.name).indexOf(nq) === 0 ? 0 : 1));
        const n = 80;
        return list.slice(0, n).map(p => `<button type="button" class="pk-row mon" data-pick="${p.id}"><img class="px" loading="lazy" src="${spr(p.id)}" alt="">` +
          `<span class="pk-name"><small>#${pad3(p.id)}</small>${esc(p.name)}</span><span class="types">${look(p).types.map(t => typePill(t, true)).join('')}</span></button>`).join('') +
          (list.length > n ? `<div class="pk-note">${list.length - n} more. Type a name to narrow it down.</div>` : '') +
          (list.length ? '' : '<div class="pk-note">No Pokémon matches.</div>');
      },
      onPick: v => done(+v)
    });
  }
  const pkMove = mi => {
    const m = MOVES[mi];
    return withInfo(mi, `<button type="button" class="pk-row" data-pick="${mi}"><span class="pk-name">${esc(m[0])}</span>${typePill(m[1], true)}` +
      `<span class="cat cat-${m[2]}">${CAT[m[2]] || ''}</span><span class="pk-num">${m[3] == null ? '—' : m[3]}</span></button>`);
  };
  function movePicker(m, done) {
    const p = mon(m.id), lk = look(p, m.fi);
    const learn = uniq(lk.levelup.map(x => x[1]).concat(lk.tm.map(x => x[1]), lk.tutor)).filter(i => MOVES[i]);
    const byName = (a, b) => MOVES[a][0].localeCompare(MOVES[b][0]);
    pickerSheet({
      title: 'Pick a move', placeholder: 'Search a move or a type',
      rows: q => {
        const nq = norm(q);
        const match = i => !nq || norm(MOVES[i][0]).indexOf(nq) >= 0 || MOVES[i][1] === nq;
        const a = learn.filter(match).sort(byName);
        const others = nq ? MOVES.map((x, i) => i).filter(i => learn.indexOf(i) < 0 && match(i)).sort(byName) : [];
        let h = '<button type="button" class="pk-row" data-pick="-1"><span class="pk-name muted">No move</span></button>';
        if (a.length) h += `<div class="pk-h">${esc(p.name)} can learn</div>` + a.map(pkMove).join('');
        if (others.length) h += '<div class="pk-h">Other moves</div>' + others.slice(0, 80).map(pkMove).join('');
        if (!nq) h += '<div class="pk-note">Search to find moves it cannot learn.</div>';
        return h;
      },
      onPick: v => done(+v)
    });
  }

  // ---------------------------------------------------------------- editor (team member, calculator Pokémon)
  function editTarget(r) {
    if (r.target === 'team' || r.target === 'box' || r.target === 'dead') {
      const m = RUN[r.target][r.slot];
      const sub = r.target === 'team' ? `Your team · slot ${r.slot + 1}` : r.target === 'box' ? 'In your box' : 'Fainted';
      return m ? { mon: m, save: saveTeam, title: monName(m), sub: sub, kind: 'team', list: r.target, slot: r.slot } : null;
    }
    return planEdit(r.target);
  }
  // Heartfelt Gold: the items that give this Pokémon another form in battle, [item, number of the form]
  const formItems = m => (MODERN ? (mon(m.id).forms || []).map((f, i) => [f.item, i]).filter(x => x[0] && BY_ITEM.test(mon(m.id).forms[x[1]].key) &&
    battleForms(Object.assign({}, m, { item: x[0] })).indexOf(x[1]) >= 0) : []);
  function itemSelect(m) {
    const known = [], cur = m.item, own = formItems(m);
    let h = `<select data-f="item"><option value=""${cur ? '' : ' selected'}>None</option>`;
    if (own.length) h += `<optgroup label="${esc(monName(m))}">` + own.map(x => { known.push(x[0]); return `<option value="${esc(x[0])}"${x[0] === cur ? ' selected' : ''}>${esc(x[0] + ' → ' + mon(m.id).forms[x[1]].name)}</option>`; }).join('') + '</optgroup>';
    (MODERN ? CALC.BATTLE_ITEMS9 : GEN2 ? CALC.BATTLE_ITEMS2 : GEN5 ? CALC.BATTLE_ITEMS5 : GEN3 ? CALC.BATTLE_ITEMS3 : CALC.BATTLE_ITEMS).forEach(g => {
      h += `<optgroup label="${esc(g[0])}">` + g[1].filter(n => !own.length || known.indexOf(n) < 0).map(n => { known.push(n); return `<option${n === cur ? ' selected' : ''}>${esc(n)}</option>`; }).join('') + '</optgroup>';
    });
    if (cur && known.indexOf(cur) < 0) h += `<option selected>${esc(cur)}</option>`;
    return h + '</select>';
  }
  const fld = (label, input, note) => `<label class="fld"><span class="fl">${label}</span>${input}${note ? `<span class="fn">${note}</span>` : ''}</label>`;
  function statRows(m, lk) {
    const calcd = statsAt(lk.stats, m.lv, m.iv, m.ev, m.nat, m.id);
    const nat = GB ? null : CALC.NATURE[m.nat];
    const mark = k => (nat && nat[0] === k ? '<i class="up">+</i>' : nat && nat[1] === k ? '<i class="dn">−</i>' : '');
    if (m.st) {
      const f = ivFitAuto(m, m.st, false);
      return '<div class="st-grid exact"><span class="sh">Stat</span><span class="sh">Base</span><span class="sh">In game</span><span class="sh">From ' + IVN + 's</span><span class="sh">' + IVN + 's</span>' +
        perStat(k => `<span class="sn">${STAT_ABBR[k]}${mark(k)}</span><span class="sb">${lk.stats[k]}</span>` +
          `<input type="number" inputmode="numeric" min="1" max="999" data-st="${k}" value="${m.st[k]}"><span class="sv muted" data-stv="${k}">${calcd[k]}</span>` +
          `<span class="sv ivr" data-ivr="${k}">${ivText(f ? f.ok[k] : [])}</span>`) + '</div>' +
        '<div class="ed-acts2"><button type="button" class="linkbtn" data-useivs="1">Use these ' + IVN + 's</button></div>';
    }
    return `<div class="st-grid${GB ? ' gb' : ''}"><span class="sh">Stat</span><span class="sh">Base</span><span class="sh">${IVN}</span><span class="sh">${EVN}</span><span class="sh">Value</span>` +
      perStat(k => `<span class="sn">${STAT_ABBR[k]}${mark(k)}</span><span class="sb">${lk.stats[k]}</span>` +
        `<input type="number" inputmode="numeric" min="0" max="${IV_MAX}" data-iv="${k}" value="${m.iv[k]}"${GB && k === 0 ? ' readonly title="Follows from the other DVs"' : ''}>` +
        `<input type="number" inputmode="numeric" min="0" max="${EV_MAX}"${GB ? '' : ' step="4"'} data-ev="${k}" value="${m.ev[k]}">` +
        `<span class="sv" data-stv="${k}">${calcd[k]}</span>`) + '</div>' +
      (m.ivr ? `<div class="mini-note ivr-note">${IVN}s worked out from its stats: ${STAT_IDX.map(k => { const x = m.ivr[k]; return `${STAT_ABBR[k]} <b>${x[0] === x[1] ? x[0] : x[0] + '–' + x[1]}</b>`; }).join(' · ')}. The middle of each range is used${m.evGuess ? `, with ${GB ? 'Stat Exp. that gives' : 'EVs that give'} the stats you typed in` : ''}.</div>`
        : m.ivu ? `<div class="mini-note ivr-note">Its ${IVN}s are not known, ${IV_AVG} is used for each. Its level${GB ? '' : ', nature'} and stats are enough to work them out.</div>` : '');
  }
  // What the held item or a move does to the form in battle
  const formNote = m => battleForms(m).filter(i => BY_ITEM.test(mon(m.id).forms[i].key)).map(i => esc((/^mega/.test(mon(m.id).forms[i].key) ? 'Mega Evolves in battle into ' : 'In battle: ') + formTitle(mon(m.id), i) + '.'))[0] || '';
  function renderEdit(r) {
    const g = editTarget(r);
    if (!g) return '<div class="empty">This Pokémon is no longer there.</div>';
    const m = g.mon, p = mon(m.id), lk = look(p, m.fi);
    const abil = uniq(lk.abilities.concat((GEN5 || MODERN) && lk.ha ? [lk.ha] : [], m.ab ? [m.ab] : []));
    let h = `<div class="card ed-head"><a href="${monHref(m)}"><img class="px" src="${monImg(m)}" alt=""></a><div class="ed-mid">` +
      `<div class="ed-name">${esc(formName(m))}</div><div class="types">${lk.types.map(t => typePill(t, true)).join('')}</div>` +
      `<div class="ed-links"><a href="${monHref(m)}">${ICON.dex}<span>Pokédex</span></a>` +
      (g.kind === 'team' && g.list !== 'dead' && evoOptions(m).length ? `<button type="button" class="ed-evo" data-edevolve="1">${ICON.evolve}<span>Evolve</span></button>` : '') +
      `<button type="button" data-species="1">${ICON.swap}<span>Change Pokémon</span></button></div>` +
      (g.kind === 'team' && metText(m) ? `<div class="ed-met">${m.met && LOC[m.met] ? `<a href="#/loc/${m.met}">${esc(metText(m))}</a>` : esc(metText(m))}</div>` : '') + '</div></div>';
    // Mega Evolutions and other forms it only has in battle come from its item or from the calculator
    const fs = (p.forms || []).map((f, i) => i).filter(i => i === m.fi || !MODERN || !BATTLE_FORM.test(p.forms[i].key));
    if (fs.length > (MODERN ? 1 : 0)) h += `<div class="chips">${fs.map(i => `<button type="button" class="chip${i === m.fi ? ' on' : ''}" data-efi="${i}">${esc(p.forms[i].name)}</button>`).join('')}</div>`;
    const flags = [];
    if (g.kind === 'opp') {
      if (m.guess) flags.push('Moves are a guess (its last four level-up moves).');
      if (m.abUnknown) flags.push('Ability not listed; the first one is assumed.');
      if (m.natUnknown) flags.push('Nature not set by the game data; neutral is assumed.');
      if (m.ivGuess) flags.push('IVs are not listed in the documentation; 31 is assumed.');
    }
    if (flags.length) h += `<div class="card note-card">${flags.map(esc).join('<br>')}</div>`;
    h += '<div class="card ed">' +
      (g.kind === 'team' ? fld('Nickname', `<input type="text" data-f="nick" maxlength="12" value="${esc(m.nick)}" placeholder="${esc(formName(m))}" autocomplete="off">`) : '') +
      (g.list === 'dead' ? fld('How it fainted', `<input type="text" data-f="cause" maxlength="80" value="${esc(m.cause || '')}" placeholder="e.g. Roark’s Onix, Rock Slide crit" autocomplete="off">`) : '') +
      fld('Level', `<input type="number" inputmode="numeric" data-f="lv" min="1" max="100" value="${m.lv}">`) +
      (GB ? '' : fld('Nature', `<select data-f="nat">${NATURES.map(n => `<option value="${n}"${n === m.nat ? ' selected' : ''}>${n}${natLabel(n)}</option>`).join('')}</select>`) +
      fld('Ability', `<select data-f="ab">${abil.map(a => `<option${a === m.ab ? ' selected' : ''}>${esc(a)}</option>`).join('')}</select>`,
        m.ab && D.abilities[m.ab] ? esc(D.abilities[m.ab]) : '')) +
      (GEN1 ? '' : fld('Held item', itemSelect(m), formNote(m))) + '</div>';
    const hl = h; h = '';
    h += '<div class="card"><h2>Moves</h2><div class="ed-moves">' + [0, 1, 2, 3].map(k => {
      const mi = m.mv[k], mv = mi != null ? MOVES[mi] : null;
      return mv ? `<button type="button" class="mvc two slot" data-mslot="${k}" style="--tc:${TC[mv[1]] || '#888'}"><span class="mvn">${esc(mv[0])}</span>` +
        `<span class="mvs">${cap(mv[1])} · ${CAT_LONG[mv[2]] || ''}${mv[3] ? ' · ' + mv[3] : ''}</span></button>`
        : `<button type="button" class="mvc two slot empty" data-mslot="${k}"><span class="mvn">${ICON.add} Add a move</span></button>`;
    }).join('') + '</div>' +
      (g.kind === 'team' ? '<div class="ed-acts2"><button type="button" class="linkbtn" data-defmoves="1">Use its level-up moves for this level</button></div>' : '') + '</div>';
    const evSum = sum(m.ev);
    h += `<div class="card"><h2>Stats<span class="meta" data-evsum>${m.st || GB ? '' : `EVs ${evSum} / 510`}</span></h2>` +
      (m.st || g.kind === 'opp' ? `<div class="seg ed-mode"><button type="button" data-stmode="calc" class="${m.st ? '' : 'on'}">From ${IVN}s${GB ? '' : ' &amp; EVs'}</button><button type="button" data-stmode="exact" class="${m.st ? 'on' : ''}">Type in stats</button></div>` : '') +
      `<div id="st-wrap">${statRows(m, lk)}</div>` +
      (m.st ? '<div class="mini-note">Copy the stats from the summary screen in your game. The calculator uses these exactly.</div>'
        : g.kind === 'opp' || g.list === 'dead' ? '' : `<div class="ed-acts2"><button type="button" class="btn${m.ivu ? ' primary' : ''}" data-fromstats="1">${ICON.edit}<span>Work out ${IVN}s from its stats</span></button></div>`) + '</div>';
    const hr = h; h = '';
    h += '<div class="card ed-acts">';
    const faintBtn = NUZ ? `<button type="button" class="btn danger" data-faint="1">${ICON.skull}<span>Dead</span></button>` : '';
    const rmBtn = `<button type="button" class="btn danger" data-remove="1">${ICON.trash}<span>${g.list === 'team' ? 'Remove' : 'Delete'}</span></button>`;
    if (g.list === 'team') {
      h += `<button type="button" class="btn primary" data-calcme="${g.slot}">${ICON.calc}<span>Use in the planner</span></button>` +
        ((g.slot > 0 || g.slot < team.length - 1) ? '<div class="ed-row">' +
        (g.slot > 0 ? `<button type="button" class="btn" data-move-slot="-1">${ICON.up}<span>Move up</span></button>` : '') +
        (g.slot < team.length - 1 ? `<button type="button" class="btn" data-move-slot="1">${ICON.down}<span>Move down</span></button>` : '') + '</div>' : '') +
        `<div class="ed-row"><button type="button" class="btn" data-tolist="box">${ICON.down}<span>To box</span></button>${faintBtn}${rmBtn}</div>`;
    } else if (g.list === 'box') {
      h += `<button type="button" class="btn primary" data-tolist="team">${ICON.up}<span>Move to team${team.length >= 6 ? ' (full)' : ''}</span></button>` +
        `<div class="ed-row">${faintBtn}${rmBtn}</div>`;
    } else if (g.list === 'dead') {
      h += `<div class="ed-row"><button type="button" class="btn" data-tolist="box">${ICON.up}<span>Revive (to box)</span></button>${rmBtn}</div>`;
    } else {
      h += `<a class="btn primary" href="#/calc" data-tocalc="1">${ICON.calc}<span>Back to the plan</span></a>`;
      if (g.kind === 'me' && !curEnt().src && team.length < 6) h += `<button type="button" class="btn" data-keep="1">${ICON.add}<span>Add to my team</span></button>`;
    }
    h += '</div>';
    return WIDE ? `<div class="wgrid"><div class="wc">${hl}${h}</div><div class="wc">${hr}</div></div>` : hl + hr + h;
  }
  function editChanged(g, full) {
    g.save();
    rendered.team = false;
    if (full) rerenderDetail();
  }
  // Live update of the stat values while typing
  function refreshEditStats(g) {
    const m = g.mon, lk = look(mon(m.id), m.fi);
    const calcd = statsAt(lk.stats, m.lv, m.iv, m.ev, m.nat, m.id);
    $$('[data-stv]', views.detail).forEach(el => { el.textContent = calcd[+el.getAttribute('data-stv')]; });
    if (m.st) {
      const f = ivFitAuto(m, m.st, false);
      $$('[data-ivr]', views.detail).forEach(el => { el.innerHTML = ivText(f ? f.ok[+el.getAttribute('data-ivr')] : []); });
    }
    const evs = $('[data-evsum]', views.detail);
    if (evs && !m.st && !GB) { const n = sum(m.ev); evs.textContent = `EVs ${n} / 510`; evs.classList.toggle('bad', n > 510); }
  }
  // Gen 1 and 2: both Special stats share one DV and one Stat Exp. value, and the HP DV follows from the others
  function setPair(m, key, k, v) {
    m[key][k] = v;
    if (!GB || (k !== 3 && k !== 4)) return;
    m[key][7 - k] = v;
    $$(`[data-${key}="${7 - k}"]`, views.detail).forEach(el => { el.value = v; });
  }
  function setIv(m, k, v) {
    if (GB && k === 0) return;
    setPair(m, 'iv', k, v);
    if (GB) { m.iv[0] = hpDv(m.iv); const el = $('[data-iv="0"]', views.detail); if (el) el.value = m.iv[0]; }
  }
  function onEditInput(ev) {
    const r = parse(cur().h);
    if (r.page !== 'edit') return;
    const g = editTarget(r);
    if (!g) return;
    const m = g.mon, el = ev.target, f = el.getAttribute('data-f');
    const live = ev.type === 'input';
    if (f === 'nick') { m.nick = el.value.trim().slice(0, 12); if (!live) { editChanged(g, false); updateBar(r); } return; }
    if (f === 'cause') { m.cause = el.value.trim().slice(0, 80); if (!live) editChanged(g, false); return; }
    if (f === 'lv') { if (el.value === '') return; m.lv = clampInt(el.value, 1, 100, m.lv); }
    else if (f === 'nat') m.nat = el.value;
    else if (f === 'ab') m.ab = el.value;
    else if (f === 'item') m.item = el.value;
    else if (el.hasAttribute('data-iv')) { if (el.value === '') return; setIv(m, +el.getAttribute('data-iv'), clampInt(el.value, 0, IV_MAX, IV_AVG)); delete m.ivGuess; delete m.ivu; delete m.ivr; const n = $('.ivr-note', views.detail); if (n) n.remove(); }
    else if (el.hasAttribute('data-ev')) { if (el.value === '') return; setPair(m, 'ev', +el.getAttribute('data-ev'), clampInt(el.value, 0, EV_MAX, 0)); delete m.evGuess; }
    else if (el.hasAttribute('data-st')) { if (el.value === '') return; const k = +el.getAttribute('data-st'); m.st[k] = clampInt(el.value, 1, 999, 1); if (GEN1 && k === 3) m.st[4] = m.st[3]; }
    else return;
    refreshEditStats(g);
    if (!live) editChanged(g, f === 'nat' || f === 'ab' || (MODERN && f === 'item'));
  }
  function onEditClick(ev, r) {
    const g = editTarget(r);
    if (!g) return false;
    const m = g.mon, t = ev.target;
    if (t.closest('[data-edevolve]')) {
      evolveSheet(m, 0, () => { editChanged(g, true); updateBar(r); });
      return true;
    }
    if (t.closest('[data-species]')) {
      speciesPicker('Change Pokémon', id => {
        const p = mon(id), old = m.id;
        m.id = id; m.fi = 0; m.st = null; delete m.ivr; delete m.lk;
        if (look(p, 0).abilities.indexOf(m.ab) < 0) m.ab = look(p, 0).abilities[0] || '';
        if (!m.mv.length || g.kind !== 'team') m.mv = defaultMoves(p, 0, m.lv);
        delete m.guess; delete m.abUnknown; delete m.natUnknown;
        editChanged(g, true);
        updateBar(r);
        if (old !== id) toast(`Changed to ${p.name}`);
      });
      return true;
    }
    const fb = t.closest('[data-efi]');
    if (fb) { m.fi = +fb.getAttribute('data-efi'); m.st = null; const lk = look(mon(m.id), m.fi); if (lk.abilities.indexOf(m.ab) < 0 && m.ab !== lk.ha) m.ab = lk.abilities[0] || ''; editChanged(g, true); return true; }
    const ms = t.closest('[data-mslot]');
    if (ms) {
      const k = +ms.getAttribute('data-mslot');
      movePicker(m, mi => {
        const mv = m.mv.slice();
        if (mi < 0) mv.splice(k, 1);
        else { const at = mv.indexOf(mi); if (at >= 0 && at !== k) mv.splice(at, 1); mv[Math.min(k, mv.length)] = mi; }
        m.mv = mv.filter(x => x != null).slice(0, 4);
        delete m.guess;
        editChanged(g, true);
      });
      return true;
    }
    if (t.closest('[data-defmoves]')) { m.mv = defaultMoves(mon(m.id), m.fi, m.lv); editChanged(g, true); toast('Moves set to its level-up moves'); return true; }
    if (t.closest('[data-fromstats]')) { openStats(m, () => { editChanged(g, true); updateBar(r); }); return true; }
    const sm = t.closest('[data-stmode]');
    if (sm) {
      const exact = sm.getAttribute('data-stmode') === 'exact';
      if (exact && !m.st) m.st = monStats(m);
      if (!exact) m.st = null;
      editChanged(g, true);
      return true;
    }
    const mvs = t.closest('[data-move-slot]');
    if (mvs && g.list === 'team') {
      const i = g.slot, j = i + (+mvs.getAttribute('data-move-slot'));
      if (j < 0 || j >= team.length) return true;
      const tmp = team[i]; team[i] = team[j]; team[j] = tmp;
      saveTeam();
      replaceTop('#/team/' + j);
      return true;
    }
    const tl = t.closest('[data-tolist]');
    if (tl && g.kind === 'team') {
      const to = tl.getAttribute('data-tolist');
      if (moveMon(g.list, g.slot, to)) { toast(`${monName(m)} ${to === 'team' ? 'joined your team' : 'went to the box'}`); back(); }
      return true;
    }
    if (t.closest('[data-faint]') && g.kind === 'team') {
      deadSheet(g.list, g.slot, () => back());
      return true;
    }
    if (t.closest('[data-useivs]') && m.st) {
      const f = ivFitAuto(m, m.st, false);
      if (!f) { toast(`These stats don’t fit: check the level${GB ? '' : ', nature'} and ${EVN}${GB ? '' : 's'}`); return true; }
      useFit(m, f);
      editChanged(g, true);
      toast(IVN + 's set from the stats');
      return true;
    }
    if (t.closest('[data-remove]') && g.kind === 'team') {
      const where = g.list === 'team' ? 'your team' : g.list === 'box' ? 'your box' : 'the graveyard';
      openSheet(() => `<h3>${g.list === 'team' ? 'Remove from team?' : 'Delete this Pokémon?'}</h3><div class="prose"><p>${esc(monName(m))} will be removed from ${where}` +
        (NUZ && g.list === 'team' ? '. To keep it, move it to the box instead.' : '.') + '</p></div>' +
        `<div class="actions"><button type="button" class="btn" data-act="no">Cancel</button><button type="button" class="btn primary" data-act="yes">${g.list === 'team' ? 'Remove' : 'Delete'}</button></div>`,
      e2 => {
        const a = e2.target.closest('[data-act]');
        if (!a) return;
        closeSheet();
        if (a.getAttribute('data-act') !== 'yes') return;
        const i = g.slot;
        RUN[g.list].splice(i, 1);
        saveTeam();
        toast(`${monName(m)} removed`);
        back();
      });
      return true;
    }
    if (t.closest('[data-keep]') && g.kind === 'me') {
      if (team.length >= 6) { toast('Your team is full (6 Pokémon)'); return true; }
      const own = copyMon(m), e = curEnt();
      own.uid = newUid();
      team.push(own);
      e.src = own.uid; e.m = null; e.from = null;
      saveTeam();
      toast(`${monName(m)} added to your team`);
      openCalc();
      return true;
    }
    if (t.closest('[data-tocalc]')) { ev.preventDefault(); openCalc(); return true; }
    return false;
  }

  // ---------------------------------------------------------------- battle calculator
  const STATUSES = [['', 'None'], ['brn', 'Burn'], ['par', 'Paralysis'], ['psn', 'Poison'], ['tox', 'Bad poison'], ['slp', 'Sleep'], ['frz', 'Freeze']];
  const BOOSTS = ['Atk', 'Def', GEN1 ? 'Special' : 'SpA', 'SpD', 'Spe', 'Accuracy', 'Evasion'];
  const WEATHERS = GEN1 ? [] : [['', 'None'], ['sun', 'Sun'], ['rain', 'Rain'], ['sand', 'Sand']].concat(GEN2 ? [] : MODERN ? [['snow', 'Snow']] : [], GEN2 ? [] : [['hail', 'Hail']],
    MODERN ? [['harshsun', 'Extreme sun'], ['heavyrain', 'Heavy rain'], ['winds', 'Strong winds']] : []);
  const TERRAINS = [['', 'None'], ['electric', 'Electric'], ['grassy', 'Grassy'], ['misty', 'Misty'], ['psychic', 'Psychic']];
  // Gen 3: the Badges that raise the stats of your Pokémon (each step holds until the next one)
  const BADGE_STEPS = GEN2 ? [[0, 'None'], [1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6'], [7, '7'], [8, '8'], [16, 'All 16']] : [[0, 'None'], [1, '1 or 2'], [3, '3 or 4'], [5, '5 or 6'], [7, '7 or 8']];
  const BADGE_TEXT = GEN1 ? 'Badges raise the stats of your own Pokémon by an eighth: Attack with the Boulder Badge, Defense with the Thunder Badge, Speed with the Soul Badge, Special with the Volcano Badge.'
    : GEN2 ? 'Johto Badges raise the stats of your own Pokémon by an eighth: Attack with the 1st, Speed with the 3rd, Defense with the 6th, Sp. Atk and sometimes Sp. Def with the 7th. Each Badge also makes moves of its Gym’s type an eighth stronger.'
      : 'Badges raise the stats of your own Pokémon by 10%: Attack with the 1st Badge, Speed with the 3rd, Defense with the 5th, Sp. Atk and Sp. Def with the 7th.' + (FR ? ' They do not count in the Trainer Tower.' : ' They do not count in the Battle ' + (EM ? 'Frontier.' : 'Tower.'));
  const freshSt = () => ({ hp: 100, status: '', boosts: [0, 0, 0, 0, 0, 0, 0], form: '' });
  const freshField = () => ({ weather: '', terrain: '', double: false, refl: [false, false], ls: [false, false], av: [false, false], trickRoom: false, gravity: false, badges: 0 });
  const badgeStep = n => (GEN3 || GB ? BADGE_STEPS.reduce((a, x) => (x[0] <= n ? x[0] : a), 0) : 0);
  function cleanField(x) {
    const o = freshField(), two = a => [!!(a && a[0]), !!(a && a[1])];
    if (!isObj(x)) return o;
    if (typeof x.weather === 'string') o.weather = x.weather.slice(0, 20);
    if (typeof x.terrain === 'string') o.terrain = x.terrain.slice(0, 20);
    ['double', 'trickRoom', 'gravity'].forEach(k => { o[k] = !!x[k]; });
    ['refl', 'ls', 'av'].forEach(k => { o[k] = two(x[k]); });
    o.badges = badgeStep(clampInt(x.badges, 0, GEN2 ? 16 : 8, 0));
    return o;
  }
  function cleanSt(st) {
    const o = freshSt();
    if (!st || typeof st !== 'object') return o;
    o.hp = clampInt(st.hp, 1, 100, 100);
    o.status = STATUSES.some(x => x[0] === st.status) ? st.status : '';
    if (Array.isArray(st.boosts)) o.boosts = o.boosts.map((x, i) => clampInt(st.boosts[i], -6, 6, 0));
    if (MODERN && typeof st.form === 'string') o.form = st.form.slice(0, 20);
    return o;
  }
  // ---- plans: one per opponent, each with "lines", teams of planned copies. The Pokémon of the run stay as they are.
  // RUN.plans, the last used first: { opp: { label, link, sets, split, who }, nSets, k: the opposing Pokémon picked,
  //   om: { k: changed opposing Pokémon }, ost: { k: its HP, status and stages }, field: weather, screens, Badges …, lines: [line], cur }
  // line: { name, mons: [entry], k: the one picked, done: { step: 1 } }. A new line is empty
  // entry: { src: uid in the run or '', m: the planned copy or null while nothing is changed, from: where it starts without src, st, free }
  const freshEntry = (src, m, from) => ({ src: src || '', m: m || null, from: from || null, st: freshSt(), free: false });
  const freshLine = name => ({ name: name || '', mons: [], k: 0, done: {} });
  const freshPlan = opp => ({ opp: opp || null, nSets: BSETS.length, k: 0, om: {}, ost: {}, field: planField(opp), lines: [freshLine()], cur: 0 });
  // A new battle: the Badges of the run, or else the ones picked last. Two trainers side by side are a double battle
  function planField(opp) {
    const o = freshField(), last = RUN.plans && RUN.plans[0];
    o.badges = RUN.badges != null ? badgeStep(RUN.badges) : last && last.field ? last.field.badges : 0;
    o.double = !GB && !!(opp && opp.split);
    return o;
  }
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
  function cleanPlan(p) {
    if (!isObj(p)) return null;
    const o = freshPlan(), x = p.opp, each = (src, f) => { const r = {}; if (isObj(src)) Object.keys(src).forEach(k => { const v = f(src[k]); if (v) r[+k || 0] = v; }); return r; };
    if (isObj(x)) {
      let sets = Array.isArray(x.sets) ? x.sets : [], k = clampInt(p.k, 0, 99, 0);
      // The list of trainer teams changes with the data: then the sets come from the trainer once more
      if (sets.length && p.nSets !== BSETS.length) { const c = soloCtx(ctxOfLink(String(x.link || '')), x.solo); if (c) p.opp = Object.assign(x, { off: c.off, solo: c.solo, split: c.split, who: c.who }); sets = c ? c.sets : []; p = Object.assign({}, p, { om: {}, ost: {} }); k = 0; }
      sets = sets.filter(i => typeof i === 'number' && BSETS[i]);
      o.om = each(p.om, cleanMon); o.ost = each(p.ost, cleanSt);
      if (!sets.length && !o.om[0]) return null;
      o.k = sets.length ? Math.min(k, sets.length - 1) : 0;
      o.opp = { label: String(x.label || '').slice(0, 120), link: String(x.link || '').slice(0, 120), sets: sets, split: x.split | 0, who: Array.isArray(x.who) && x.who.length === 2 ? x.who.map(String) : null,
        solo: clampInt(x.solo, 0, 2, 0), off: clampInt(x.off, 0, 12, 0) };
    }
    const lines = (Array.isArray(p.lines) ? p.lines : []).filter(isObj).slice(0, 12).map(l => ({
      name: String(l.name || '').slice(0, 24), k: clampInt(l.k, 0, 5, 0), done: isObj(l.done) ? l.done : {},
      // auto: up to version 4.2 a line was the party until something was changed
      mons: (Array.isArray(l.mons) && !l.auto ? l.mons : []).filter(isObj).slice(0, 6).map(e => ({ src: typeof e.src === 'string' ? e.src.slice(0, 24) : '', m: cleanMon(e.m), from: cleanMon(e.from), st: cleanSt(e.st), free: !!e.free }))
    }));
    if (lines.length) o.lines = lines;
    if (isObj(p.field)) o.field = cleanField(p.field);
    o.cur = clampInt(p.cur, 0, o.lines.length - 1, 0);
    return o;
  }
  // Opponent of a boss or trainer page: { label, link, sets, split, who }
  function bossCtx(b) {
    if (BOSS_MATE[b.id] && !BOSS_MATE[b.id].first) b = BOSS_MATE[b.id].b;
    const mate = BOSS_MATE[b.id] && BOSS_MATE[b.id].b, v = bossVariants(b).list[0] || b.v[0], mv = mate ? bossVariants(mate).list[0] : null;
    return { label: (mate ? `${bossName(b)} & ${bossName(mate)}` : bossName(b)) + ' · ' + b.place + (b.round ? ' · ' + b.round : ''), link: '#/boss/' + b.id,
      sets: v.m.concat(mv ? mv.m : []), split: mv ? v.m.length : 0, who: mv ? ownerNames([bossName(b), bossName(mate)]) : null };
  }
  function trainerCtx(t) {
    const ts = pairOf(t);
    if (ts.length > 1) t = ts[0];
    return { label: pairName(ts) + ' · ' + trPlace(t) + (t.r ? ' · ' + t.r : ''), link: '#/trainer/' + encodeURIComponent(t.id), sets: [].concat.apply([], ts.map(x => x.s)),
      split: ts.length > 1 ? ts[0].s.length : 0, who: ts.length > 1 ? ownerNames(ts.map(x => x.n)) : null };
  }
  // Two trainers who only fight together if both spot you: which = 0 both, 1 or 2 only one of them. off: how many of the pair's Pokémon come before
  const soloPair = link => { const m = /^#\/trainer\/(.+)$/.exec(link || ''), t = m && TR[decodeURIComponent(m[1])]; return t && TR_MATE[t.id] && TR_MATE[t.id].sight ? pairOf(t) : null; };
  function soloCtx(ctx, which) {
    const ts = ctx && soloPair(ctx.link), t = ts && ts[which - 1];
    if (!t) return ctx;
    return { label: t.n + ' · ' + trPlace(t) + (t.r ? ' · ' + t.r : ''), link: ctx.link, sets: t.s.slice(), split: 0, who: null, solo: which, off: which === 2 ? ts[0].s.length : 0 };
  }
  function ctxOfLink(link) {
    const b = /^#\/boss\/(.+)$/.exec(link), t = /^#\/trainer\/(.+)$/.exec(link);
    if (b) return BOSS[b[1]] ? bossCtx(BOSS[b[1]]) : null;
    return t && TR[decodeURIComponent(t[1])] ? trainerCtx(TR[decodeURIComponent(t[1])]) : null;
  }
  function loadCalc() {
    const c = store.get(gk('calc'), null) || {};
    // The plans of a run are stored with it, without a run on their own
    const own = hasRun() ? RUN.plans : store.get(gk('plans'), null);
    RUN.plans = (Array.isArray(own) ? own : []).slice(0, 40).map(cleanPlan).filter(Boolean);
    // Up to version 4.1 there was one opponent and no plan
    if (!RUN.plans.length && c.opp && c.opp.mon) {
      const p = cleanPlan({ opp: c.opp, nSets: c.nSets, k: c.opp.k, om: c.opp.sets && c.opp.sets.length ? {} : { 0: c.opp.mon }, field: c.field });
      if (p) RUN.plans.push(p);
    }
    return { opp: null, oppSt: freshSt(), meSt: freshSt(), field: freshField(), ui: isObj(c.ui) ? c.ui : {} };
  }
  // calc.opp, calc.oppSt and calc.meSt always stand for the two Pokémon picked in the open plan, calc.field for its battle (syncPlan)
  const calc = loadCalc();
  const savePlans = () => { if (hasRun()) saveRuns(); else store.set(gk('plans'), RUN.plans); };
  const saveCalc = () => { store.set(gk('calc'), { ui: calc.ui }); savePlans(); };
  const entReal = e => { const f = e.src ? findMon(e.src) : null; return f && f.list !== 'dead' ? f.m : null; };
  const entFrom = e => entReal(e) || e.from;
  const copyMon = m => cleanMon(JSON.parse(JSON.stringify(m)));
  // The Pokémon as it is planned. What cannot be planned (nature, IVs, EVs, nickname) always comes from the real one
  function entMon(e) {
    const r = entReal(e);
    if (!e.m) return r;
    if (r && !e.free && !r.st) ['nat', 'iv', 'ev', 'ivu', 'nick'].forEach(k => { if (r[k] === undefined) delete e.m[k]; else e.m[k] = Array.isArray(r[k]) ? r[k].slice() : r[k]; });
    return e.m;
  }
  const curPlan = () => RUN.plans[0];
  const curLine = () => { const p = curPlan(); return p.lines[p.cur]; };
  const curEnt = () => { const l = curLine(); return l.mons[l.k] || null; };
  function lineMons(l) {
    if (l.mons.some(e => !entMon(e))) l.mons = l.mons.filter(entMon);
    return l.mons;
  }
  const SETMON = {};
  const planAt = (p, k) => k + (p.opp && p.opp.off || 0); // what was changed about them is kept when the plan goes from both trainers to one
  const planMon = (p, k) => p.om[planAt(p, k)] || SETMON[p.opp.sets[k]] || (SETMON[p.opp.sets[k]] = setToMon(bset(p.opp.sets[k])));
  const planSize = p => (p.opp ? p.opp.sets.length || 1 : 0);
  const planSt = (p, k) => p.ost[planAt(p, k)] || (p.ost[planAt(p, k)] = freshSt());
  function syncPlan() {
    if (!RUN.plans.length) RUN.plans.push(freshPlan());
    const p = curPlan(), l = p.lines[p.cur] || p.lines[p.cur = 0], n = lineMons(l).length;
    if (l.k >= n) l.k = Math.max(0, n - 1);
    calc.opp = p.opp ? Object.assign({ k: p.k, mon: planMon(p, p.k) }, p.opp) : null;
    calc.oppSt = p.opp ? planSt(p, p.k) : freshSt();
    calc.field = p.field;
    calc.meSt = l.mons[l.k] ? l.mons[l.k].st : freshSt();
  }
  const myMon = () => { const e = curEnt(); return e ? entMon(e) : null; };
  // The entry gets its own copy, which may be changed
  function touchEnt(e) {
    if (!e.m) e.m = copyMon(entReal(e));
    return e.m;
  }
  function calcTarget(k) { syncPlan(); return k === 'me' ? !!myMon() : !!calc.opp; }
  // The two Pokémon of the plan on the edit page
  function planEdit(k) {
    syncPlan();
    const p = curPlan(), e = curEnt();
    if (k === 'me') {
      if (!e) return null;
      const real = entReal(e), m = e.m || copyMon(real);
      return { mon: m, title: monName(m), sub: 'Your Pokémon in this plan', kind: 'me', save: () => {
        e.m = m; e.free = true;
        const f = entFrom(e);
        // Another species was picked: that is no longer the Pokémon of the run
        if (!f || (f.id !== m.id && !chainOf(f, m))) { e.src = ''; e.from = copyMon(m); }
        savePlans();
      } };
    }
    if (!p.opp) return null;
    const m = p.om[planAt(p, p.k)] || copyMon(planMon(p, p.k));
    return { mon: m, title: monName(m), sub: 'Opponent in this plan', kind: 'opp', save: () => { p.om[planAt(p, p.k)] = m; savePlans(); } };
  }
  // ---- what it can become and learn (plan.js). envLk: the look of the Pokémon at hand, for Burmy's cloak
  let envLk = '';
  // The bag from the save file. Without one everything counts as there
  const bagHas = n => (RUN.bag ? RUN.bag[n] || 0 : 1);
  const PL = window.RPPLAN({
    look: (id, fi) => look(mon(id), fi),
    evos: (id, fi) => (HFG ? evoFrom(id, pageKey(mon(id), fi)) : EVO_FROM[id] || []).map(e => {
      const np = mon(e.to);
      return { to: e.to, tfi: HFG ? formIdx(np, e.tf) : formIdx(np, envLk) || (np.forms && np.forms[fi] ? fi : 0), methods: e.methods, e: e };
    }),
    moveId: n => (MOVE_BY_NAME[n] == null ? -1 : MOVE_BY_NAME[n]),
    relearn: !GB || LEG, has: bagHas, hm: GEN1 && !YEL ? 'never' : HFG ? 'free' : 'deleter'
  });
  const REUSE_TM = GEN5 || HFG;
  const RELEARN_AT = { rp: 'Pastoria City, free in this game', pt: 'Pastoria City, for a Heart Scale', dp: 'Pastoria City, for a Heart Scale', hgss: 'Blackthorn City, for a Heart Scale', em: 'Fallarbor Town, for a Heart Scale',
    rs: 'Fallarbor Town, for a Heart Scale', fr: 'Two Island, for 2 TinyMushrooms or a Big Mushroom', bw: 'Mistralton City, for a Heart Scale', b2w2: 'Pokémon World Tournament, for a Heart Scale',
    crl: 'The Move Deleter’s house in Blackthorn City, free', yel: 'The fossil room of the Pokémon Lab on Cinnabar Island, for $1000' }[GAME === 'bb2r' ? '' : LEG ? GAME : KIN] || '';
  const four = m => ({ id: m.id, fi: m.fi || 0, lv: m.lv, mv: m.mv });
  // from and to for plan.js. Another form of the same species is not an evolution
  const ends = (from, m) => { envLk = from.lk || ''; const a = four(from), b = four(m); if (a.id === b.id) a.fi = b.fi; return [a, b]; };
  const chainOf = (from, m) => { const x = ends(from, m); return PL.chain(x[0], x[1]); };
  const pathOf = e => { const x = ends(entFrom(e), entMon(e)); return PL.path(x[0], x[1]); };
  const possibleOf = e => { const x = ends(entFrom(e), entMon(e)); return PL.possible(x[0], x[1]); };
  // The lowest level it can have as what it is planned to be
  const lowLv = e => { const x = ends(entFrom(e), entMon(e)); return PL.minLevel(x[0], x[1]); };
  function setLv(e, lv) {
    const low = lowLv(e), m = touchEnt(e);
    lv = Math.max(low, Math.min(100, lv));
    if (lv === m.lv) return low;
    if (m.st) { const f = ivFitAuto(m, m.st, false); if (f) useFit(m, f); m.st = null; }
    m.lv = lv;
    return low;
  }
  function setToMon(s) {
    const p = mon(s.p), lk = look(p, s.fi);
    const m = cleanMon({ id: s.p, fi: s.fi, lv: s.lv, nat: s.nat, ab: s.ab || lk.abilities[0] || '', item: s.item,
      mv: s.mv.filter(x => typeof x === 'number'), iv: s.ivs || six(s.iv == null ? 31 : s.iv), ev: s.evs || six(0), lk: s.form && !s.fi ? s.form : '' });
    if (!s.nat && !GB) m.natUnknown = true;
    if (!s.ab && !GB) m.abUnknown = true;
    if (s.guess) m.guess = true;
    if (s.ivGuess) m.ivGuess = true;
    return m;
  }
  // ---- Heartfelt Gold: the forms a Pokémon takes in battle
  // Mega Evolution and the like take the right item (item) and start from one form (of), Rayquaza takes Dragon Ascent.
  // The others hang on its HP, on a move or on what happened before.
  const BY_ITEM = /^(mega|primal|crowned)/, BATTLE_FORM = /^(mega|primal|crowned|zen|galar-zen|blade|school|noice|hero|pirouette|ash)/;
  function battleForms(m) {
    const p = mon(m.id);
    if (!MODERN || !p.forms) return [];
    const fi = m.fi || 0, now = p.forms[fi].key, looks = COSMETIC[m.id] || [];
    return p.forms.map((f, i) => i).filter(i => {
      const f = p.forms[i];
      if (i === fi || !BATTLE_FORM.test(f.key) || /cannot get this form/.test(f.how || '')) return false;
      if (!BY_ITEM.test(f.key)) return f.key === 'galar-zen' ? now === 'galar' : f.key === 'ash' ? now === 'bond' : !fi;
      const from = !f.of ? !fi : f.of.indexOf(now) >= 0 || (!fi && f.of.some(k => looks.indexOf(k) >= 0) && (!m.lk || f.of.indexOf(m.lk) >= 0));
      return from && (f.item ? f.item === m.item : m.mv.some(x => MOVES[x] && MOVES[x][0] === 'Dragon Ascent'));
    });
  }
  // The form it has now: the one picked by hand (st.form, '-' for its usual one) or the one the game gives it.
  // att: while it attacks, when Aegislash draws its blade
  function formNow(m, st, att) {
    const list = battleForms(m);
    if (!list.length) return m.fi;
    const p = mon(m.id), by = re => list.filter(i => re.test(p.forms[i].key))[0];
    let i = list.filter(x => p.forms[x].key === st.form)[0];
    if (i == null && st.form !== '-') {
      i = by(BY_ITEM);
      if (i == null && m.ab === 'Zen Mode' && st.hp <= 50) i = by(/zen$/);
      if (i == null && st.hp > 25) i = by(/^school$/);
    }
    if (i == null && att && m.ab === 'Stance Change') i = by(/^blade$/);
    return i == null ? m.fi : i;
  }
  // The Pokémon in that form, with its ability. Stats that were typed in become IVs and EVs, for the stats of the other form
  function inBattle(m, st, att) {
    const fi = formNow(m, st, att);
    if (fi === m.fi) return m;
    const c = Object.assign({}, m), abs = look(mon(m.id), fi).abilities;
    if (c.st) { const f = ivFitAuto(c, c.st, false); if (f) useFit(c, f); c.st = null; }
    c.fi = fi;
    if (abs.indexOf(c.ab) < 0) c.ab = abs[0] || c.ab;
    return c;
  }
  // Weather from Drizzle, Drought, Sand Stream or Snow Warning. A new battle starts without weather.
  // With modern rules also the terrain, and the weather of a Primal Reversion or of Mega Rayquaza beats the others
  function autoWeather(newBattle) {
    const me = myMon(), opp = calc.opp && calc.opp.mon;
    const ab = [opp && inBattle(opp, calc.oppSt).ab, me && inBattle(me, calc.meSt).ab];
    const from = T => ab.map(a => a && T[a]).filter(Boolean), ws = from(MODERN ? CALC.WEATHER_ABILITY9 : CALC.WEATHER_ABILITY);
    const w = ws.filter(x => /^(harshsun|heavyrain|winds)$/.test(x))[0] || ws[0] || '';
    if (w) calc.field.weather = w; else if (newBattle || /^(harshsun|heavyrain|winds)$/.test(calc.field.weather)) calc.field.weather = '';
    const t = MODERN ? from(CALC.TERRAIN_ABILITY9)[0] || '' : '';
    if (t) calc.field.terrain = t; else if (newBattle) calc.field.terrain = '';
  }
  function battler(own, st, att) {
    const m = inBattle(own, st, att), p = mon(m.id), lk = look(p, m.fi), form = (p.forms || [])[m.fi || 0];
    const stats = monStats(m);
    if (MODERN) {
      const sex = m.lk === 'm' || m.lk === 'f' ? m.lk : lk.gender === 0 ? 'm' : lk.gender === 8 ? 'f' : '';
      return { id: m.id, name: monName(m), types: lk.types, lv: m.lv, stats: stats, hp: Math.max(1, Math.round(stats[0] * st.hp / 100)),
        ability: m.ab, item: m.item, status: st.status, boosts: st.boosts, kg: lk.kg || 0, iv: m.iv, base: lk.stats, gen: RULES, gender: sex,
        form: form ? form.key : '', nfe: evoFrom(m.id, pageKey(p, m.fi)).length > 0, ownStone: (p.forms || []).some(f => /^mega/.test(f.key) && f.item && f.item === m.item) };
    }
    return { id: m.id, name: monName(m), types: lk.types, lv: m.lv, stats: stats, hp: Math.max(1, Math.round(stats[0] * st.hp / 100)),
      ability: m.ab, item: m.item, status: st.status, boosts: st.boosts, kg: (form && CALC.FORM_KG[p.id + '-' + form.key]) || p.kg || 0, iv: m.iv,
      base: lk.stats, nfe: !!(EVO_FROM[m.id] && EVO_FROM[m.id].length), gen: D.gen || 4 };
  }
  const fmt1 = x => (Math.round(x * 10) / 10).toFixed(1).replace(/\.0$/, '');
  function fmtChance(p) {
    if (p >= 0.9995) return '100%';
    if (p < 0.001) return '<0.1%';
    return fmt1(p * 100) + '%';
  }
  function koText(r) {
    if (!r.ko) return '';
    if (r.ko.far) return r.ko.n ? `About ${r.ko.n} hits to KO` : 'Does almost no damage';
    return (r.ko.n === 1 ? (r.ko.p >= 0.9995 ? 'One-hit KO' : `One-hit KO in ${fmtChance(r.ko.p)} of the cases`) : r.ko.p >= 0.9995 ? `KO in ${r.ko.n} hits for sure` : `KO in ${r.ko.n} hits: ${fmtChance(r.ko.p)}`) + (r.ko.sash ? ` (${r.ko.why || 'Focus Sash'})` : '');
  }
  // The chance that one hit is enough, if it hits: 0 to 1
  const oneHit = r => (r.ko && !r.ko.far && r.ko.n === 1 ? (r.ko.p >= 0.9995 ? 1 : r.ko.p) : 0);
  function accText(r) {
    if (!r.acc) return '';
    if (r.acc.sure) return r.acc.why ? `Always hits (${r.acc.why})` : 'Never misses';
    return `${r.acc.pct}% to hit`;
  }
  function hpBar(r) {
    const max = r.maxHP, hp = r.hp;
    const sure = Math.min(hp, r.min), maybe = Math.min(hp, r.max) - sure, left = hp - sure - maybe;
    const w = x => (x / max * 100).toFixed(2) + '%';
    const col = left / max > 0.5 ? 'g' : left / max > 0.2 ? 'y' : 'r';
    return `<div class="hpbar"><i class="left ${col}" style="width:${w(left)}"></i><i class="maybe" style="width:${w(maybe)}"></i><i class="sure" style="width:${w(sure)}"></i></div>`;
  }
  // extra: a line under the numbers
  // What a move does, for the part that opens: everything the result above does not say
  const moveDesc = m => `<div class="cr-desc">${esc(m[6] || 'No description.')}</div><div>Power ${m[3] == null ? '—' : m[3]} · Accuracy ${m[4] == null ? '—' : m[4]} · ${m[5] == null ? '—' : m[5]} PP · ${CAT_NAME[m[2]] || ''}</div>`;
  function moveResult(mi, r, sash, extra) {
    extra = extra || '';
    const m = MOVES[mi], open = body => `<details class="cr${body[0]}"><summary>${body[1]}</summary><div class="cr-more">${moveDesc(m)}${body[2] || ''}</div></details>`;
    const type = r.type || m[1];
    const head = `<span class="cr-name">${esc(m[0])}</span>${typePill(type, true)}`;
    const pr = r.prio != null ? r.prio : m[7];
    const prio = pr ? `<span class="tag tag-prio">${pr > 0 ? '+' : ''}${pr} priority</span>` : '';
    if (r.status) {
      return open([' st', `<div class="cr-top">${head}<span class="cr-pct muted">Status</span></div><div class="cr-sub muted">${esc([accText(r)].concat(MODERN ? r.notes : []).join(' · '))}${prio ? ' · ' : ''}${prio}</div>${extra}`]);
    }
    if (r.unknown) return open(['', `<div class="cr-top">${head}<span class="cr-pct muted">?</span></div><div class="cr-sub muted">${esc(r.notes.join(' ') || 'Damage not calculated.')}</div>${extra}`]);
    if (r.immune) return open(['', `<div class="cr-top">${head}<span class="cr-pct muted">0%</span></div><div class="cr-sub muted">${esc(r.immune)}</div>${extra}`]);
    const pMin = r.min / r.maxHP * 100, pMax = r.max / r.maxHP * 100;
    const range = (a, b, unit) => (fmt1(a) === fmt1(b) ? fmt1(a) : fmt1(a) + '–' + fmt1(b)) + unit;
    const eff = r.eff > 1 ? `<span class="eff se">×${r.eff}</span>` : r.eff < 1 ? `<span class="eff nve">×${r.eff === 0.25 ? '¼' : r.eff === 0.125 ? '⅛' : '½'}</span>` : '';
    let koAcc = '';
    if (r.ko && !r.ko.far && r.acc && !r.acc.sure && r.acc.pct < 100) koAcc = ` <span class="muted">(${fmtChance(r.ko.p * Math.pow(r.acc.pct / 100, r.ko.n))} counting misses)</span>`;
    let critKo = '';
    if (r.ko && r.ko.n > 1 && !sash && r.crit > 0 && r.critMax >= r.hp && !(r.hits && r.hits.some(h => h[0] > 1))) {
      const pc = r.critDist.reduce((s, e) => s + (e[0] >= r.hp ? e[1] : 0), 0);
      critKo = `<div class="cr-sub">A critical hit can KO in one hit (${fmtChance(r.crit * pc)})</div>`;
    }
    const rolls = r.dist.length <= 16 && (!r.hits || r.hits.length === 1) ? r.dist.map(e => e[0]).join(', ') : '';
    const ko1 = oneHit(r);
    return open([ko1 === 1 ? ' ko' : ko1 ? ' kom' : '', `<div class="cr-top">${head}${eff}<span class="cr-pct">${range(pMin, pMax, '%')}</span></div>` +
      hpBar(r) +
      `<div class="cr-sub"><b${ko1 ? ' class="ko1"' : ''}>${esc(koText(r))}</b>${koAcc}</div>` +
      `<div class="cr-sub muted">${range(r.min, r.max, ' HP')}${r.hitText ? ' · ' + esc(r.hitText) : ''} · ${esc(accText(r))}${prio ? ' · ' : ''}${prio}</div>` + critKo + extra,
      (r.crit > 0 ? `<div>Critical hit (${fmtChance(r.crit)}): ${range(r.critMin, r.critMax, ' HP')} (${range(r.critMin / r.maxHP * 100, r.critMax / r.maxHP * 100, '%')})</div>` : '<div>Cannot be a critical hit.</div>') +
      (r.bp ? `<div>Power used: ${r.bp}${r.bp !== m[3] && m[3] ? ` (base ${m[3]})` : ''}</div>` : '') +
      (rolls ? `<div>Damage rolls: ${rolls}</div>` : '') +
      (r.notes.length ? `<div>${r.notes.map(esc).join('<br>')}</div>` : '')]);
  }
  function fieldHtml() {
    const f = calc.field;
    const tg = (k, label, on) => `<button type="button" class="chip${on ? ' on' : ''}" data-ct="${k}">${label}</button>`;
    if (MODERN) {
      const grp = (title, body) => `<div><div class="cs-lbl">${title}</div><div class="cf-tg">${body}</div></div>`;
      const pick = (title, list, attr, cur) => grp(title, list.map(w => `<button type="button" class="chip${cur === w[0] ? ' on' : ''}" ${attr}="${w[0]}">${w[1]}</button>`).join(''));
      // the three strong kinds only come from a Pokémon that is there
      const strong = [myMon() && inBattle(myMon(), calc.meSt), calc.opp && inBattle(calc.opp.mon, calc.oppSt)].map(m => m && CALC.WEATHER_ABILITY9[m.ab]);
      return '<div class="card cfield cf-grid">' +
        pick('Weather', WEATHERS.filter((w, i) => i < 6 || f.weather === w[0] || strong.indexOf(w[0]) >= 0), 'data-cw', f.weather) + pick('Terrain', TERRAINS, 'data-cter', f.terrain) +
        grp('Your side', tg('refl0', 'Reflect', f.refl[0]) + tg('ls0', 'Light Screen', f.ls[0]) + tg('av0', 'Aurora Veil', f.av[0])) +
        grp('Their side', tg('refl1', 'Reflect', f.refl[1]) + tg('ls1', 'Light Screen', f.ls[1]) + tg('av1', 'Aurora Veil', f.av[1])) +
        grp('Battle', tg('double', 'Double battle', f.double) + tg('trickRoom', 'Trick Room', f.trickRoom) + tg('gravity', 'Gravity', f.gravity)) + '</div>';
    }
    return '<div class="card cfield">' +
      (WEATHERS.length ? `<div class="seg" data-cwseg="1">${WEATHERS.map(w => `<button type="button" data-cw="${w[0]}" class="${f.weather === w[0] ? 'on' : ''}">${w[1]}</button>`).join('')}</div>` : '') +
      '<div class="cf-tg">' + tg('refl0', 'Your Reflect', f.refl[0]) + tg('ls0', 'Your Light Screen', f.ls[0]) +
      tg('refl1', 'Their Reflect', f.refl[1]) + tg('ls1', 'Their Light Screen', f.ls[1]) +
      (GB ? '' : tg('double', 'Double battle', f.double)) + (GEN3 || GB ? '' : tg('trickRoom', 'Trick Room', f.trickRoom) + tg('gravity', 'Gravity', f.gravity)) + '</div>' +
      (GEN3 || GB ? `<div class="cs-lbl">Your Badges</div><div class="cf-tg">${BADGE_STEPS.map(x => `<button type="button" class="chip${f.badges === x[0] ? ' on' : ''}" data-cbadge="${x[0]}">${x[1]}</button>`).join('')}</div>` +
        `<div class="mini-note cf-note">${BADGE_TEXT}</div>` : '') + '</div>';
  }
  // Who moves first, next to a name: o above 0 first, below 0 second, 0 a tie
  const turnPill = o => (o > 0 ? `<span class="turn first">${ICON.bolt}Moves first</span>` : o < 0 ? '<span class="turn">Moves second</span>' : '<span class="turn">Speed tie, 50:50</span>');
  function speedHtml(A, B, me, opp, res) {
    const f = calc.field;
    const sA = CALC.speedOf(A, f, B), sB = CALC.speedOf(B, f, A);
    const ord = CALC.order(A, B, null, null, f);
    const notes = [];
    if (!ord) notes.push('Both are equally fast. The game picks at random who moves first, every turn.');
    if (f.trickRoom) notes.push('Trick Room is on: the slower one moves first.');
    const prioOf = (m, mi) => (MODERN ? res[m === me ? 0 : 1][m.mv.indexOf(mi)].prio : 0) || (MODERN ? 0 : MOVES[mi][7] || 0) + (GEN5 && m.ab === 'Prankster' && MOVES[mi][2] === 'status' ? 1 : 0);
    const prio = (m, who) => m.mv.filter(mi => MOVES[mi] && prioOf(m, mi)).map(mi => `${who}: ${MOVES[mi][0]} (${prioOf(m, mi) > 0 ? '+' : ''}${prioOf(m, mi)})`);
    const pl = prio(me, monName(me)).concat(prio(opp, monName(opp)));
    if (pl.length) notes.push('Priority moves go first whatever the Speed: ' + pl.join(', ') + '.');
    [[A, me], [B, opp]].forEach(x => { if (x[0].item === 'Lagging Tail' || x[0].item === 'Full Incense') notes.push(`${monName(x[1])}’s ${x[0].item} makes it move last.`); });
    [me, opp].forEach(m => { if (m.ab === 'Stall') notes.push(`${monName(m)} moves last because of Stall.`); });
    [[A, me], [B, opp]].forEach(x => { if (x[0].item === 'Quick Claw') notes.push(`${monName(x[1])}’s Quick Claw lets it move first ${GEN2 ? 23 : 20}% of the time.`); });
    if (opp.ab === 'Intimidate') notes.push(`${monName(opp)}’s Intimidate lowers your Attack by one stage when it comes in. Set it under “Stat stages” above.`);
    if (me.ab === 'Intimidate') notes.push(`${monName(me)}’s Intimidate lowers their Attack by one stage when it comes in.`);
    if (opp.ab === 'Unburden' && opp.item) notes.push(`${monName(opp)}’s Speed doubles once its item is used up (Unburden).`);
    if (GEN5 || MODERN) [me, opp].forEach(m => { if (m.ab === 'Prankster') notes.push(`${monName(m)}’s status moves get +1 priority from Prankster.`); });
    const side = (m, sp, o) => `<div class="sp-s${o > 0 ? ' first' : o < 0 ? ' second' : ''}"><img class="px" src="${monImg(m)}" alt=""><div><b>${esc(monName(m))}</b>${turnPill(o)}</div><span class="sp-n">${sp}<small>Speed</small></span></div>`;
    return `<div class="card cspeed"><div class="sp-vs">${side(me, sA, ord)}${side(opp, sB, -ord)}</div>` +
      (notes.length ? `<div class="mini-note">${notes.map(esc).join('<br>')}</div>` : '') + '</div>';
  }
  // What both Pokémon can do to each other
  function fight(me, meSt, opp, oppSt) {
    const f = calc.field;
    const A = battler(me, meSt), B = battler(opp, oppSt), Aa = MODERN ? battler(me, meSt, true) : A, Ba = MODERN ? battler(opp, oppSt, true) : B;
    me = inBattle(me, meSt); opp = inBattle(opp, oppSt);
    if (GEN3 || GB) A.badges = f.badges;
    if (CRL) B.foe = true;
    const ord = CALC.order(A, B, null, null, f), meFirst = ord ? ord > 0 : null;
    const base = { weather: f.weather, double: f.double, gravity: f.gravity, trickRoom: f.trickRoom };
    if (MODERN) base.terrain = f.terrain;
    const fMe = Object.assign({}, base, { reflect: f.refl[1], lightScreen: f.ls[1], attackerFirst: meFirst });
    const fOpp = Object.assign({}, base, { reflect: f.refl[0], lightScreen: f.ls[0], attackerFirst: meFirst == null ? null : !meFirst });
    if (MODERN) { fMe.auroraVeil = f.av[1]; fOpp.auroraVeil = f.av[0]; }
    const hits = (att, def, m, fl) => m.mv.map(mi => CALC.calcMove(att, def, MOVES[mi], fl, TCHART));
    return { A: A, B: B, me: me, opp: opp, ord: ord, res: [hits(Aa, B, me, fMe), hits(Ba, A, opp, fOpp)], one: mi => CALC.calcMove(Aa, B, MOVES[mi], fMe, TCHART) };
  }
  // The attack that does the most, for the overview: moves that take two turns count half, those that knock out their user or
  // only work with luck do not count
  const TWO_TURNS = /^(Hyper Beam|Giga Impact|Frenzy Plant|Blast Burn|Hydro Cannon|Rock Wrecker|Roar of Time|Solar ?Beam|Solar Blade|Fly|Dig|Dive|Bounce|Sky Attack|Razor Wind|Skull Bash|Shadow Force|Phantom Force|Freeze Shock|Ice Burn|Focus Punch|Future Sight|Doom Desire|Meteor Beam|Electro Shot|Prismatic Laser|Eternabeam|Meteor Assault)$/;
  function bestHit(rs, mv) {
    let b = null;
    rs.forEach((r, i) => {
      if (r.status || r.unknown || r.immune || !(r.max > 0) || r.notes.some(n => /^The user faints|^One-hit KO/.test(n))) return;
      const w = TWO_TURNS.test(MOVES[mv[i]][0]) && r.min < r.hp ? 0.5 : 1, avg = (r.min + r.max) / 2 * w * (r.acc && !r.acc.sure ? r.acc.pct / 100 : 1);
      if (!b || avg > b.avg) b = { mi: mv[i], avg: avg, lo: Math.max(0.01, r.min * w), hi: Math.max(0.01, r.max * w), a: r.min / r.maxHP * 100, b: r.max / r.maxHP * 100, hp: r.hp };
    });
    return b;
  }
  const CELLS = new Map();
  // { me, opp: the best hit of each side, first: 1 you, -1 they, 0 a tie, ko: one of your moves is a sure one-hit KO if it hits, v: 2 you win the exchange whatever the rolls are,
  //   1 it depends on them, 0 you lose it }
  function duel(me, meSt, opp, oppSt) {
    const part = (m, st) => [m.id, m.fi, m.lk, m.lv, m.nat, m.ab, m.item, m.mv, m.iv, m.ev, m.st, st];
    const key = JSON.stringify([part(me, meSt), part(opp, oppSt), calc.field]);
    if (CELLS.has(key)) return CELLS.get(key);
    const x = fight(me, meSt, opp, oppSt), a = bestHit(x.res[0], x.me.mv), b = bestHit(x.res[1], x.opp.mv);
    const turns = (h, dmg) => (h ? Math.min(99, Math.ceil(h.hp / dmg)) : 99), wins = (mine, theirs, first) => mine < 99 && (first ? mine <= theirs : mine < theirs);
    const sure = wins(turns(a, a && a.lo), turns(b, b && b.hi), x.ord > 0), may = wins(turns(a, a && a.hi), turns(b, b && b.lo), !(x.ord < 0));
    const r = { me: a, opp: b, first: x.ord > 0 ? 1 : x.ord < 0 ? -1 : 0, ko: x.res[0].some(y => oneHit(y) === 1 && !y.notes.some(n => /^The user faints|^One-hit KO/.test(n))), v: sure ? 2 : may ? 1 : !a && !b ? 1 : 0 };
    if (CELLS.size > 4000) CELLS.clear();
    CELLS.set(key, r);
    return r;
  }
  const VERDICT = ['bad', 'even', 'good'];
  // rows: the opposing Pokémon, columns: the ones of a line
  const grid = (p, l) => { const es = lineMons(l), out = []; for (let k = 0; k < planSize(p); k++) out.push(es.map(e => duel(entMon(e), e.st, planMon(p, k), planSt(p, k)))); return out; };
  const covered = g => g.filter(r => r.some(c => c.v === 2)).length;
  const pctText = h => (!h ? '–' : fmt1(h.a) === fmt1(h.b) ? Math.round(h.a) + '%' : Math.round(h.a) + '–' + Math.round(h.b) + '%');

  // ---- the page
  const topLv = p => { let hi = 0; for (let k = 0; k < planSize(p); k++) hi = Math.max(hi, planMon(p, k).lv); return hi; };
  // The level to train to: the level cap before the battle where the game has one, else the strongest opponent
  const capOf = p => {
    const id = HFG && p.opp && (/^#\/boss\/([^?]+)/.exec(p.opp.link) || [])[1], b = id && BOSSES.find(x => x.id === id);
    const t = b && [].concat(b.note || []).map(n => /Level cap before this battle: (\d+)/.exec(n)).find(Boolean);
    return t ? +t[1] : 0;
  };
  const goalLv = p => capOf(p) || topLv(p);
  const lineName = (p, i) => p.lines[i].name || 'Line ' + (i + 1);
  function oppFace(o) {
    const b = /^#\/boss\/(.+)$/.exec(o.link), t = /^#\/trainer\/(.+)$/.exec(o.link);
    if (o.solo) { const ts = soloPair(o.link); if (ts) return trSprite(ts[o.solo - 1]); }
    return b && BOSS[b[1]] ? bossImg(BOSS[b[1]]) : t && TR[decodeURIComponent(t[1])] ? trSprite(TR[decodeURIComponent(t[1])]) : '';
  }
  // The fights that come next: after the Gym of the last Badge, or those at the level of the team
  function nextFights() {
    const list = BOSSES.filter(b => b.cat !== 'partner' && !(BOSS_MATE[b.id] && !BOSS_MATE[b.id].first) && !/^(Rematch|Challenge|Bonus)/i.test(b.round || b.tag));
    const hi = b => Math.max.apply(null, bossMons(b).map(s => s.lv)), best = team.length ? Math.max.apply(null, team.map(m => m.lv)) : 0;
    let i = 0;
    if (RUN.badges) { list.forEach((b, j) => { if (b.tag === 'Gym ' + RUN.badges) i = j + 1; }); } else if (best) { i = list.findIndex(b => hi(b) >= best); if (i < 0) i = list.length - 1; }
    return list.slice(i, i + 4);
  }
  const trainerRow = (attr, img, name, sub, mons) => `<button type="button" class="pk-row tr" ${attr}>` +
    (img ? `<img class="px trimg" loading="lazy" src="${img}" alt="">` : `<span class="trimg ic2">${ICON.person}</span>`) +
    `<span class="pk-name">${esc(name)}<small>${esc(sub)}</small><span class="minis">${mons}</span></span></button>`;
  function choiceHtml() {
    const next = nextFights(), old = RUN.plans.map((p, i) => [p, i]).filter(x => x[0].opp && !(x[1] === 0 && calc.opp)).slice(0, 12);
    let h = `<div class="pl-pick"><button type="button" class="btn primary" data-pl="trainer">${ICON.trophy}<span>Pick a trainer</span></button><button type="button" class="btn" data-pl="species">${ICON.dex}<span>Any Pokémon</span></button></div>`;
    if (next.length) {
      h += `<div class="pk-h">${RUN.badges || team.length ? 'Up next in your run' : 'The first big fights'}</div>` +
        next.map(b => trainerRow(`data-plboss="${b.id}"`, bossImg(b), bossName(b), [b.tag, b.place, bossLv(b)].filter(Boolean).join(' · '), miniImgs(bossMons(b).slice(0, 6)))).join('');
    }
    if (old.length) {
      h += '<div class="pk-h">Your other plans</div>' + old.map(x => { const p = x[0], ms = []; for (let k = 0; k < Math.min(6, planSize(p)); k++) ms.push(`<img class="px" src="${monImg(planMon(p, k))}" alt="">`);
        const s = p.opp.label.split(' · '); return trainerRow(`data-plopen="${x[1]}"`, oppFace(p.opp), s[0], s.slice(1).concat(p.lines.length > 1 ? p.lines.length + ' lines' : []).join(' · '), ms.join('')); }).join('');
    }
    return h;
  }
  const saveHint = () => (!RUN.bag && SAVE_BTN ? `<div class="card pl-hint">${ICON.bag}<span>Load your save file to plan with your real boxes, TMs and items. Until then every TM and item counts as yours.</span><button type="button" class="btn small" data-savefile="1">Load save</button></div>` : '');
  const stChanged = st => st.hp !== 100 || !!st.status || st.boosts.some(x => x);

  function stageHtml(side, st, stats) {
    const changed = stChanged(st), curHp = Math.max(1, Math.round(stats[0] * st.hp / 100));
    return `<details class="cs-more" data-ui="${side}"${calc.ui[side] ? ' open' : ''}><summary>HP, status and stat stages${changed ? ' <span class="dot-on"></span>' : ''}</summary>` +
      `<div class="cs-hp"><span>Current HP</span><input type="number" inputmode="numeric" min="1" max="100" data-chp="${side}" value="${st.hp}"><span>% = ${curHp} / ${stats[0]} HP</span></div>` +
      `<div class="cs-lbl">Status</div><div class="cs-status">${STATUSES.map(x => `<button type="button" class="chip${st.status === x[0] ? ' on' : ''}" data-cst="${side}:${x[0]}">${x[1]}</button>`).join('')}</div>` +
      `<div class="cs-lbl">Stat stages</div><div class="boosts">${BOOSTS.map((b, k) => GEN1 && k === 3 ? '' : `<div class="bst"><span class="bn">${b}</span>` +
        `<button type="button" class="bb" data-cb="${side}:${k}:-1" aria-label="Lower ${b}">−</button><span class="bv${st.boosts[k] > 0 ? ' up' : st.boosts[k] < 0 ? ' dn' : ''}">${st.boosts[k] > 0 ? '+' : ''}${st.boosts[k]}</span>` +
        `<button type="button" class="bb" data-cb="${side}:${k}:1" aria-label="Raise ${b}">+</button></div>`).join('')}</div>` +
      (changed ? `<button type="button" class="linkbtn" data-creset="${side}">Reset HP, status and stages</button>` : '') + '</details>';
  }
  const statLine = (stats, st) => `<div class="cs-stats">${perStat(k => `<span${k === 0 && st.hp !== 100 ? ' class="hl"' : ''}><small>${STAT_ABBR[k]}</small>${k === 0 && st.hp !== 100 ? Math.max(1, Math.round(stats[0] * st.hp / 100)) + '/' : ''}${stats[k]}</span>`)}</div>`;
  const formChips = (side, own, now) => {
    const forms = battleForms(own), p = mon(own.id);
    return forms.length ? `<div class="cf-tg cs-forms">${[own.fi].concat(forms).map(i => `<button type="button" class="chip${i === now ? ' on' : ''}" data-cform="${side}:${i === own.fi ? '-' : p.forms[i].key}">${esc(i ? p.forms[i].name : p.name)}</button>`).join('')}</div>` : '';
  };
  const wayText = w => (!w || w.k === 'now' ? '' : w.k === 'level' ? (w.evo ? 'Learns it when it evolves' : `Learns it at Lv. ${w.lv}`) : w.k === 'tm' ? w.key + (RUN.bag ? (bagHas(w.key) ? ' from your bag' : ', not in your bag') : '')
    : w.k === 'relearn' ? 'Move Relearner' : w.k === 'tutor' ? 'Move tutor' : 'Cannot learn this');
  // What is different from the real one, in a few words
  function changeText(e) {
    const f = entFrom(e), m = entMon(e), o = [], news = m.mv.filter(x => f.mv.indexOf(x) < 0).length;
    if (!e.m) return '';
    if (m.id !== f.id) o.push('evolved');
    if (m.lv !== f.lv) o.push(`Lv. ${f.lv} → ${m.lv}`);
    if (news) o.push(`${news} new move${news === 1 ? '' : 's'}`); else if (m.mv.length < f.mv.length) o.push('fewer moves');
    if (m.item !== f.item) o.push(m.item ? 'another item' : 'no item');
    if (m.nat !== f.nat || m.ab !== f.ab && m.id === f.id) o.push('other values');
    return o.join(', ');
  }
  function mineHtml(p, l, e, x) {
    const own = entMon(e), m = x ? x.me : inBattle(own, e.st), lk = look(mon(m.id), m.fi), stats = monStats(m), from = entFrom(e), path = from ? pathOf(e) : { ways: {}, bad: [] };
    const cap = p.opp ? goalLv(p) : 0, evos = evoOptions(own).filter(o => PL.kindOf({ e: o, methods: o.methods }).k !== 'never'), chg = changeText(e), real = entReal(e);
    const af = battleForms(own).length ? formNow(own, e.st, true) : m.fi;
    let h = `<div class="cs-top"><a href="${monHref(m)}"><img class="px" src="${monImg(m)}" alt=""></a><div class="cs-mid"><div class="cs-name">${esc(monName(m))}</div>` +
      `<div class="types">${lk.types.map(t => typePill(t, true)).join('')}${x ? turnPill(x.ord) : ''}</div>` + (GEN1 ? '' : `<div class="cs-sub">${subLinks(m.ab, '', natOf(m))}</div>`) +
      (af !== m.fi ? `<div class="cs-flags">attacks in ${esc(mon(m.id).forms[af].name)}</div>` : '') + '</div>' +
      `<button type="button" class="icon-btn edit" data-pl="menu" aria-label="Options for ${esc(monName(m))}">${ICON.more}</button></div>`;
    h += `<div class="pl-row"><span class="pl-k">Level</span><span class="pl-step"><button type="button" data-pllv="-1" aria-label="One level less">−</button><input type="number" inputmode="numeric" min="1" max="100" value="${own.lv}" data-pllvin="1" aria-label="Level"><button type="button" data-pllv="1" aria-label="One level more">+</button></span>` +
      (cap && cap !== own.lv && (cap > own.lv || cap >= lowLv(e)) ? `<button type="button" class="chip" data-pllvto="${cap}">${capOf(p) ? 'Level cap' : 'Match Lv.'} ${cap}</button>` : '') + '</div>';
    const back = e.m && from && from.id !== own.id && chainOf(from, own);
    if (evos.length || back) {
      h += '<div class="pl-row wrap"><span class="pl-k">Evolve</span>' + evos.slice(0, 12).map(o => { const k = PL.kindOf({ e: o, methods: o.methods }), i = formIdx(mon(o.to), o.tf);
        return `<button type="button" class="chip pl-evo${k.lv <= own.lv && /^Lv/.test(k.t) ? ' ready' : ''}" data-plevo="${o.to}:${esc(o.tf || '')}"><img class="px" src="${spr(o.to, o.tf)}" alt="">${esc(formTitle(mon(o.to), i))}<small>${esc(shortWay(k))}</small></button>`; }).join('') +
        (back ? `<button type="button" class="chip pl-evo" data-plevo="back"><img class="px" src="${monImg(from)}" alt="">Back to ${esc(formName(from))}</button>` : '') + '</div>';
    }
    if (!GEN1) h += `<div class="pl-row"><span class="pl-k">Item</span><button type="button" class="pl-item" data-pl="item">${own.item ? itIcon(own.item, 24) : ''}<span>${own.item ? esc(own.item) : 'No item'}</span>${ICON.chev}</button></div>`;
    h += formChips('me', own, m.fi) + statLine(stats, e.st);
    if (chg) h += `<div class="pl-chg"><span>Planned: ${esc(chg)}</span><button type="button" class="linkbtn" data-pl="undo">Undo</button></div>`;
    if (e.src && !real) h += '<div class="pl-warn">It is no longer in your team or box.</div>';
    if (path.bad.some(b => b.k === 'evo')) h += `<div class="pl-warn">${esc(formName(from))} cannot become this Pokémon.</div>`;
    h += `<div class="pl-mvh">Moves${p.opp ? ` <small>against ${esc(monName(x.opp))}</small>` : ''}</div><div class="cres">` +
      [0, 1, 2, 3].map(k => {
        const mi = own.mv[k];
        if (mi == null) return k === own.mv.length ? `<button type="button" class="pl-addmv" data-plmove="${k}">${ICON.add}<span>Add a move</span></button>` : '';
        const w = path.ways[mi], t = wayText(w), none = w && w.k === 'none';
        const tag = t ? `<div class="pl-src${none || /not in/.test(t) ? ' no' : ''}">${esc(t)}</div>` : '';
        return `<div class="pl-mv${oneHit(x.res[0][k]) === 1 ? ' ko' : ''}">${moveResult(mi, x.res[0][k], sashOf(x.B, x.res[0][k]), tag)}<button type="button" class="icon-btn" data-plmove="${k}" aria-label="Change ${esc(MOVES[mi][0])}">${ICON.swap}</button></div>`;
      }).join('') + '</div>' + stageHtml('me', e.st, stats);
    return h;
  }
  const sashOf = (def, r) => def.hp >= def.stats[0] && (def.item === 'Focus Sash' || !!r.sturdy);
  const shortWay = k => (/^Lv\. \d+$/.test(k.t) ? k.t : /^Use /.test(k.t) ? k.t.slice(4) : k.t);
  function theirsHtml(p, x) {
    const own = calc.opp.mon, st = calc.oppSt, m = x ? x.opp : inBattle(own, st), lk = look(mon(m.id), m.fi), stats = monStats(m), flags = [];
    if (m.guess) flags.push('moves guessed');
    if (m.abUnknown) flags.push('ability assumed');
    if (m.natUnknown) flags.push('nature not set');
    const af = battleForms(own).length ? formNow(own, st, true) : m.fi, ivAll = m.iv.every(v => v === m.iv[0]) ? m.iv[0] : null;
    if (af !== m.fi) flags.push('attacks in ' + mon(m.id).forms[af].name);
    return `<div class="cs-top"><a href="${monHref(m)}"><img class="px" src="${monImg(m)}" alt=""></a><div class="cs-mid">` +
      `<div class="cs-name">${esc(monName(m))} <span class="lvl">Lv. ${m.lv}</span>${calc.opp.who && calc.opp.split > 0 ? (n => `<span class="owner o${n}">${esc(calc.opp.who[n])}</span>`)(p.k >= calc.opp.split ? 1 : 0) : ''}</div>` +
      `<div class="types">${lk.types.map(t => typePill(t, true)).join('')}${x ? turnPill(-x.ord) : ''}</div>` +
      `<div class="cs-sub">${GEN1 ? '' : subLinks(m.ab, m.item, GB ? (m.item ? '' : 'No item') : (m.item ? '' : 'No item · ') + m.nat + (m.natUnknown ? '?' : ''))}</div>` +
      (flags.length ? `<div class="cs-flags">${esc(flags.join(' · '))}</div>` : '') + '</div>' +
      `<a class="icon-btn edit" href="#/calc/opp" aria-label="Edit">${ICON.edit}</a></div>` + formChips('opp', own, m.fi) + statLine(stats, st) +
      (GB && !sum(m.ev) ? `<div class="cs-iv">DVs ${dvText(m.iv)}</div>` : '') +
      (MODERN && sum(m.ev) ? `<div class="cs-iv">IVs ${ivAll != null ? ivAll : m.iv.join('/')} · EVs ${evText(m.ev)}</div>` : '') +
      (!GB && ivAll != null && !sum(m.ev) ? `<div class="cs-iv">IVs ${ivAll}${m.ivGuess ? ' (assumed)' : ''} · EVs 0</div>` : '') +
      `<div class="pl-mvh">Moves${x ? ` <small>against ${esc(monName(x.me))}</small>` : ''}</div><div class="cres">` +
      (!m.mv.length ? '<div class="cr-none">No moves set.</div>' : x ? m.mv.map((mi, k) => moveResult(mi, x.res[1][k], sashOf(x.A, x.res[1][k]))).join('') : `<div class="ms-moves">${m.mv.map(mi => moveChip(mi, { two: true })).join('')}</div>`) + '</div>' +
      (m.guess ? '<div class="mini-note">Its moves are a guess (last four level-up moves).</div>' : '') +
      (MODERN && x && x.res[1].some(r => r.acc && !r.acc.sure) ? '<div class="mini-note">If your Pokémon has full friendship, these moves have 10 points less accuracy against it, unless they never miss.</div>' : '') + stageHtml('opp', st, stats);
  }
  // Pictures in a row: yours and theirs, with the color of the exchange against the one picked on the other side
  function stripHtml(p, l, g) {
    const ko = (c, t) => (c && c.ko ? `<b class="kob" title="${esc(t)}">KO</b>` : '');
    const fast = (on, t) => (on ? `<i class="fst" title="${esc(t)}">${ICON.bolt}</i>` : '');
    const mine = l.mons.map((e, i) => { const m = entMon(e), c = p.opp ? g[p.k][i] : null;
      return `<button type="button" class="cmini${i === l.k ? ' on' : ''}" data-plme="${i}"><img class="px" src="${monImg(m)}" alt="">${c ? `<i class="vd ${VERDICT[c.v]}"></i>` : ''}${ko(c, 'Can knock out the Pokémon you picked on the other side in one hit')}${fast(c && c.first > 0, 'Moves before the Pokémon you picked on the other side')}<span>${esc(monName(m))}</span><small>Lv. ${m.lv}</small></button>`; }).join('') ||
      '<div class="tray-none">Nobody yet. Tap your Pokémon below to add them.</div>';
    let theirs = '';
    const two = p.opp.who && p.opp.split > 0 && p.opp.split < p.opp.sets.length;
    for (let k = 0; k < planSize(p); k++) {
      const m = planMon(p, k), c = l.mons.length ? g[k][l.k] : null;
      theirs += (two && (k === 0 || k === p.opp.split) ? `<span class="cp-sep cp-own o${k ? 1 : 0}"><span>${esc(p.opp.who[k ? 1 : 0])}</span></span>` : '') +
        `<button type="button" class="cmini${p.k === k ? ' on' : ''}" data-copp="${k}"><img class="px" src="${monImg(m)}" alt="">${c ? `<i class="vd ${VERDICT[c.v]}"></i>` : ''}${ko(c, 'The Pokémon you picked can knock this one out in one hit')}${fast(c && c.first < 0, 'Moves before the Pokémon you picked')}<span>${esc(monName(m))}</span><small>Lv. ${m.lv}</small></button>`;
    }
    const me = l.mons.length ? esc(monName(entMon(l.mons[l.k]))) : '';
    return [`<div class="cpick">${mine}</div>`, `<div class="cpick">${theirs}</div>` +
      (me ? `<div class="pick-key"><span><b class="kob">KO</b>${me} knocks it out in one hit</span><span><i class="fst">${ICON.bolt}</i>Moves before ${me}</span></div>` : '')];
  }
  // ---- all your Pokémon, party and boxes alike, to build the line from. Tapping puts one in or takes it out again
  const TRAY = { q: '', out: {} };                       // out: what was planned for the ones taken out, until the app is closed
  const TSORT = [['best', 'Best first'], ['lv', 'Level'], ['name', 'A to Z']];
  const mine = () => team.concat(RUN.box);
  function takeOut(l, i) {
    const e = l.mons.splice(i, 1)[0];
    if (e.src) TRAY.out[e.src] = e;
    if (l.k > i || l.k >= l.mons.length) l.k = Math.max(0, l.k - 1);
  }
  function takeIn(l, e) { l.mons.push(e.src && TRAY.out[e.src] || e); if (e.src) delete TRAY.out[e.src]; l.k = l.mons.length - 1; }
  function takeParty() {
    const l = curLine();
    l.mons = team.map(m => l.mons.filter(e => e.src === m.uid)[0] || freshEntry(m.uid));
    l.k = 0;
    syncPlan(); autoWeather(false); rerenderCalc();
  }
  // The last battle that was planned with somebody in it
  const lastPlan = () => RUN.plans.slice(1).filter(q => q.opp && lineMons(q.lines[q.cur]).length)[0];
  // Your Pokémon that fit the search, with how they do against the one picked: the real ones, or as they are planned in this line
  function ranked(q, skip) {
    const l = curLine(), nq = norm(q), by = calc.ui.tsort || 'best', B = calc.opp, at = {};
    l.mons.forEach((e, i) => { if (e.src) at[e.src] = i; });
    const list = mine().filter(m => !(skip && skip.indexOf(m.uid) >= 0) && (!nq || norm([monName(m), formName(m)].concat(monTypes(m), m.mv.map(i => MOVES[i][0])).join(' ')).indexOf(nq) >= 0)).map(m => {
      const e = at[m.uid] != null ? l.mons[at[m.uid]] : null, x = e ? entMon(e) : m, d = B ? duel(x, e ? e.st : freshSt(), B.mon, calc.oppSt) : null;
      return { real: m, m: x, e: e, d: d, s: d ? d.v * 1e4 + (d.ko ? 5e3 : 0) + Math.min(400, d.me ? d.me.avg / d.me.hp * 100 : 0) - Math.min(400, d.opp ? d.opp.avg / d.opp.hp * 100 : 0) : 0 };
    });
    return list.sort((a, b) => (by === 'name' ? 0 : by === 'lv' ? b.m.lv - a.m.lv : b.s - a.s) || monName(a.m).localeCompare(monName(b.m)));
  }
  function trayGrid() {
    const list = ranked(TRAY.q), n = 120;
    return list.slice(0, n).map(x => `<button type="button" class="cmini${x.e ? ' in' : ''}" data-pltray="${esc(x.real.uid)}" aria-pressed="${!!x.e}"><img class="px" loading="lazy" src="${monImg(x.m)}" alt="">${x.d ? `<i class="vd ${VERDICT[x.d.v]}"></i>` : ''}` +
      `${x.d && x.d.ko ? '<b class="kob" title="One-hit KO">KO</b>' : ''}${x.e ? `<i class="tray-ok">${ICON.check}</i>` : ''}<span>${esc(monName(x.m))}</span><small>Lv. ${x.m.lv}</small></button>`).join('') +
      (TRAY.q ? '' : `<button type="button" class="cmini" data-pl="any"><span class="plus">${ICON.add}</span><span>Another</span><small>&nbsp;</small></button>`) +
      (list.length > n ? `<div class="pk-note">${list.length - n} more. Search to find them.</div>` : '') + (TRAY.q && !list.length ? '<div class="pk-note">Nobody matches.</div>' : '');
  }
  function trayHtml(p, l) {
    const all = mine().length, old = l.mons.length ? null : lastPlan(), by = calc.ui.tsort || 'best';
    const quick = l.mons.length ? '' : (old ? `<button type="button" class="chip" data-pl="again">Same team as against ${esc(old.opp.label.split(' · ')[0])}</button>` : '') + (team.length ? '<button type="button" class="chip" data-pl="party">The party of my run</button>' : '');
    return `<details class="card tray"${calc.ui.tray === false ? '' : ' open'} data-ui="tray"><summary><b>All your Pokémon</b><small>${all || 'none yet'}</small></summary>` +
      (all > 8 ? `<div class="tray-top">${searchBox('tray-q', 'Name, type or move', TRAY.q)}<div class="tray-by">${TSORT.map(x => `<button type="button" class="chip${by === x[0] ? ' on' : ''}" data-pltsort="${x[0]}">${x[1]}</button>`).join('')}</div></div>` : '') +
      (quick ? `<div class="tray-by">${quick}</div>` : '') + `<div class="tray-g">${trayGrid()}</div></details>`;
  }
  function trayTap(uid) {
    const l = curLine(), i = l.mons.findIndex(e => e.src === uid);
    if (i >= 0) { const m = entMon(l.mons[i]); takeOut(l, i); toast(`${monName(m)} is out. Tap again to bring it back`); }
    else if (l.mons.length >= 6) { toast('Six are the most. Tap one of them to take it out'); return; }
    else { takeIn(l, freshEntry(uid)); TRAY.q = ''; }
    syncPlan(); autoWeather(false); rerenderCalc();
  }
  function battleHtml(p, l, g) {
    const e = curEnt(), strips = stripHtml(p, l, g), x = e ? fight(entMon(e), e.st, calc.opp.mon, calc.oppSt) : null;
    return '<div class="calc-grid">' +
      `<div class="c-mine"><div class="group-h">Your team for this battle <small>${l.mons.length} of 6</small></div>${strips[0]}</div><div class="c-their"><div class="group-h">Their Pokémon</div>${strips[1]}</div><div class="c-tray">${trayHtml(p, l)}</div>` +
      (x ? `<div class="c-speed">${speedHtml(x.A, x.B, x.me, x.opp, x.res)}</div>` : '') +
      `<div class="c-me"><div class="card cside">${e ? mineHtml(p, l, e, x) : '<div class="cempty">Add one of your Pokémon to see what it can do.</div>'}</div></div>` +
      `<div class="c-opp"><div class="card cside them">${theirsHtml(p, x)}</div></div>` +
      `<div class="c-field"><details class="pl-field"${calc.ui.field ? ' open' : ''} data-ui="field"><summary>Weather, screens${GEN3 || GB ? ', Badges' : ''} and more${fieldText()}</summary>${fieldHtml()}</details></div>` +
      `<div class="c-foot mini-note calc-foot">${footText()}</div></div>`;
  }
  function fieldText() {
    const f = calc.field, o = [];
    WEATHERS.forEach(w => { if (w[0] && w[0] === f.weather) o.push(w[1]); });
    if (MODERN) TERRAINS.forEach(w => { if (w[0] && w[0] === f.terrain) o.push(w[1] + ' Terrain'); });
    [['refl', 'Reflect'], ['ls', 'Light Screen'], ['av', 'Aurora Veil']].forEach(x => [0, 1].forEach(i => { if (f[x[0]][i]) o.push((i ? 'their ' : 'your ') + x[1]); }));
    if (f.double) o.push('double battle');
    if (f.trickRoom) o.push('Trick Room');
    if (f.gravity) o.push('Gravity');
    if (f.badges) o.push('Badges: ' + BADGE_STEPS.filter(x => x[0] === f.badges).map(x => x[1])[0]);
    return o.length ? ` <small>${esc(o.join(', '))}</small>` : '';
  }
  function footText() {
    if (GB) return `Damage uses the ${esc(GI.short.replace(' / ', ' and '))} formula, with random rolls from 85 to 100%. ${YEL ? 'It follows the normal mode. In the hard mode even moves with 100% accuracy miss 1 time in 256. ' : GEN1 ? 'Even moves with 100% accuracy miss 1 time in 256. ' : ''}KO chances leave out critical hits and healing. Tap a move for crits and all rolls.`;
    return `Damage uses ${HFG ? 'the Heartfelt Gold' : DP ? 'the Diamond and Pearl' : HG ? 'the HeartGold and SoulSilver' : RS ? 'the Ruby and Sapphire' : B2 ? 'the Black 2 and White 2' : GEN5 ? 'the Black and White' : EM ? 'Emerald’s' : FR ? 'the FireRed and LeafGreen' : 'Platinum’s'} formula${GI.fairy ? ' and the type chart with Fairy' : ''}, with random rolls from 85 to 100%. KO chances leave out critical hits and healing such as Leftovers or Berries. Tap a move for crits and all rolls.`;
  }
  // Every Pokémon of the line against every Pokémon of theirs
  function overviewHtml(p, l, g) {
    if (!l.mons.length) return '<div class="card"><div class="cempty pad">This line is empty. Add your Pokémon in the Battle view.</div></div>';
    const cell = (c, k, i) => `<button type="button" class="ov-c ${VERDICT[c.v]}" data-plcell="${k}:${i}" aria-label="${esc(monName(entMon(l.mons[i])))} against ${esc(monName(planMon(p, k)))}"><b>${pctText(c.me)}</b>${c.ko ? '<b class="kob">KO</b>' : ''}<span class="ov-m">${c.me ? esc(MOVES[c.me.mi][0]) : ''}</span><small>${c.first > 0 ? ICON.bolt : ''}${pctText(c.opp)}</small></button>`;
    const none = g.map((r, k) => [r, k]).filter(x => !x[0].some(c => c.v === 2)).map(x => monName(planMon(p, x[1])));
    return `<div class="card ov" style="--n:${l.mons.length}"><div class="ov-g"><span></span>` +
      l.mons.map((e, i) => `<button type="button" class="ov-h" data-plcol="${i}"><img class="px" src="${monImg(entMon(e))}" alt="${esc(monName(entMon(e)))}"><small>Lv. ${entMon(e).lv}</small></button>`).join('') +
      g.map((r, k) => `<button type="button" class="ov-h" data-copp="${k}" data-tobattle="1"><img class="px" src="${monImg(planMon(p, k))}" alt="${esc(monName(planMon(p, k)))}"><small>Lv. ${planMon(p, k).lv}</small></button>` + r.map((c, i) => cell(c, k, i)).join('')).join('') + '</div></div>' +
      '<div class="ov-key"><span><i class="vd good"></i>You win the exchange with any roll</span><span><i class="vd even"></i>Depends on the rolls</span><span><i class="vd bad"></i>They win it</span><span><b class="kob">KO</b>A move of yours is a one-hit KO</span></div>' +
      `<div class="mini-note">Top: your best hit. Below: their best hit. ${ICON.bolt} means you move first. It only counts damage, one against one from the HP set in the Battle view. Tap a field to open that pair.</div>` +
      `<div class="card pl-sum"><b>${none.length ? `No clear answer yet to ${esc(none.join(', '))}` : 'This line has an answer to everything they have'}</b></div>` +
      (p.lines.length > 1 ? '<div class="group-h">Your lines</div><div class="card pl-cmp">' + p.lines.map((x, i) => { const y = i === p.cur ? g : grid(p, x);
        return `<button type="button" class="row" data-plline="${i}"><span class="pl-cn">${esc(lineName(p, i))}</span><span class="minis">${lineMons(x).map(e => `<img class="px" src="${monImg(entMon(e))}" alt="">`).join('')}</span><b>${covered(y)}/${y.length}</b></button>`; }).join('') + '</div><div class="mini-note">The number says how many of their Pokémon each line has a clear answer to.</div>' : '');
  }
  function renderCalcRoot() {
    syncPlan();
    const v = views.calc, p = curPlan(), l = curLine();
    if (!p.opp) {
      v.innerHTML = `<div class="pl start">${saveHint()}<div class="pl-q">Who do you want to fight?</div><div class="card pl-list">${choiceHtml()}</div>` +
        (team.length || RUN.box.length ? '<div class="mini-note">Then you pick your team from all your Pokémon. Nothing you plan changes your run.</div>' : '<div class="mini-note">You can plan with any Pokémon. With a run, you pick from everyone in it.</div>') + '</div>';
      return;
    }
    const g = grid(p, l), view = calc.ui.view === 'over' || calc.ui.view === 'path' ? calc.ui.view : 'battle', s = p.opp.label.split(' · '), face = oppFace(p.opp), P = pathInfo(p, l);
    const left = P.keys.filter(k => !l.done[k]).length;
    v.innerHTML = '<div class="pl">' + saveHint() +
      `<div class="card pl-opp">${face ? `<img class="px" src="${face}" alt="">` : `<img class="px" src="${monImg(planMon(p, 0))}" alt="">`}<div><b>${esc(s[0])}</b><small>${esc(s.slice(1).concat(planSize(p) > 1 ? planSize(p) + ' Pokémon' : [], `up to Lv. ${topLv(p)}`, capOf(p) ? `level cap ${capOf(p)}` : []).join(' · '))}</small></div>` +
      (p.opp.link && parse(p.opp.link).page ? `<a class="icon-btn" href="${esc(p.opp.link)}" aria-label="Trainer page" title="Trainer page">${ICON.info}</a>` : '') + `<button type="button" class="btn small" data-pl="opps">Change</button></div>` + soloHtml(p) +
      `<div class="pl-lines">${p.lines.map((x, i) => `<button type="button" class="chip${i === p.cur ? ' on' : ''}" data-plline="${i}">${esc(lineName(p, i))}<small>${covered(i === p.cur ? g : grid(p, x))}/${g.length}</small></button>`).join('')}` +
      `<button type="button" class="chip" data-pl="newline">${ICON.add}<span>New line</span></button><button type="button" class="icon-btn" data-pl="linemenu" aria-label="Options for this line">${ICON.more}</button></div>` +
      `<div class="seg pl-seg">${[['battle', 'Battle'], ['over', 'Overview'], ['path', 'Path']].map(x => `<button type="button" data-plview="${x[0]}" class="${view === x[0] ? 'on' : ''}">${x[1]}${x[0] === 'path' && left ? `<small>${left}</small>` : ''}</button>`).join('')}</div>` +
      (view === 'battle' ? battleHtml(p, l, g) : view === 'over' ? overviewHtml(p, l, g) : pathHtml(p, l, P)) + '</div>';
  }
  let calcBlur = false;
  function rerenderCalc() {
    // A field still being typed in (HP %) gets its change event now, not in the middle of the re-render
    const a = document.activeElement;
    if (!calcBlur && a && a !== document.body && views.calc.contains(a) && a.blur) {
      calcBlur = true;
      try { a.blur(); } finally { calcBlur = false; }
    }
    const y = views.calc.scrollTop, xs = $$('.cpick, .pl-lines', views.calc).map(e => e.scrollLeft), tg = $('.tray-g', views.calc), ty = tg ? tg.scrollTop : 0;
    renderCalcRoot();
    if (ty && $('.tray-g', views.calc)) $('.tray-g', views.calc).scrollTop = ty;
    views.calc.scrollTop = y;
    $$('.cpick, .pl-lines', views.calc).forEach((e, i) => { e.scrollLeft = xs[i] || 0; });
    saveCalc();
  }
  // ---- the path: what to do in the game, in order, to have the Pokémon of a line
  const evoItem = t => { const x = /^Use (?:an? |the )?(.+?)(?: \((?:male|female)\)|,|$)/.exec(t) || /holding (?:an? |the )?(.+?)(?: at night| during the day| \(|,|$)/.exec(t); return x ? ITEM_BY_KEY[itemKey(x[1])] || x[1] : ''; };
  const whereOf = n => { const t = D.tms && D.tms[n], w = t ? tmSources(t).slice(0, 3).join(' or ') : D.items && (D.items[n] || D.items[ITEM_BY_KEY[itemKey(n)]]) || ''; return w.length > 150 ? w.slice(0, 145).replace(/[,;]? [^ ]*$/, '') + ' …' : w; };
  const bagCount = n => { if (!RUN.bag) return 99; const k = itemKey(n), f = Object.keys(RUN.bag).filter(x => itemKey(x) === k)[0]; return f ? RUN.bag[f] : 0; };
  const mvName = mi => `<b>${esc(MOVES[mi][0])}</b>`;
  function pathInfo(p, l) {
    const es = lineMons(l), get = [], used = {}, cards = [], keys = [];
    // Takes one from the bag. False when there is none left
    const take = (n, keep) => { const k = itemKey(n); used[k] = used[k] || 0; if (bagCount(n) <= used[k]) return false; if (!keep) used[k]++; return true; };
    const need = (n, what, why) => { const g = get.filter(x => x.n === n)[0]; if (g) { g.c++; g.why.push(why); } else get.push({ n: n, c: 1, what: what, why: [why] }); };
    // Items that come free because a Pokémon of the line gets another one, and those of Pokémon that stay out
    const free = {}, give = es.map(e => { const f = entFrom(e), m = entMon(e); return f && m && m.item !== f.item; });
    es.forEach((e, i) => { const f = entFrom(e); if (give[i] && f.item) (free[itemKey(f.item)] = free[itemKey(f.item)] || []).push(monName(f)); });
    team.concat(RUN.box).forEach(m => { if (m.item && !es.some(e => e.src === m.uid)) (free[itemKey(m.item)] = free[itemKey(m.item)] || []).push(monName(m)); });
    es.forEach((e, i) => {
      const m = entMon(e), real = entReal(e), f = entFrom(e) || m, who = monName(m), steps = [], warn = [];
      const add = (html, sub, mv) => { const k = (e.src || 'n' + i) + ':' + html.replace(/<[^>]*>/g, ''); steps.push({ k: k, h: html, sub: sub || '', mv: mv }); keys.push(k); };
      const r = pathOf(e);
      if (!real && !e.src) add(`Get a <b>${esc(formName(f))}</b>`, (x => (x.length ? 'Found in ' + uniq(x.map(y => y.loc.name)).slice(0, 4).join(', ') : ''))(findOf(mon(f.id), f.fi) || []));
      else if (!real) warn.push('It is no longer in your team or box.');
      else if (RUN.box.indexOf(real) >= 0) add('Take it out of the box');
      r.steps.forEach((s, j) => {
        const out = s.out != null ? ` in place of ${mvName(s.out)}` : '', temp = s.temp ? 'It needs this move to evolve.' : '';
        if (s.k === 'level') add(`Train it to <b>Lv. ${s.lv}</b>`);
        else if (s.k === 'learn') add(`Learn ${mvName(s.mv)}${out}`, [s.evo ? 'Offered when it evolves.' : `Offered at Lv. ${s.lv}.`, temp].filter(Boolean).join(' '), s.mv);
        else if (s.k === 'tm') {
          const have = take(s.key, REUSE_TM || /^HM/.test(s.key));
          if (!have) need(s.key, MOVES[s.mv][0], who);
          add(`Teach it <b>${s.key} ${esc(MOVES[s.mv][0])}</b>${out}`, [RUN.bag ? (have ? 'In your bag.' : 'Not in your bag yet.') : whereOf(s.key), temp].filter(Boolean).join(' '), s.mv);
        } else if (s.k === 'relearn') add(`Let the Move Relearner bring back ${mvName(s.mv)}${out}`, [RELEARN_AT, temp].filter(Boolean).join('. '), s.mv);
        else if (s.k === 'tutor') {
          const t = (D.tutors || []).filter(x => x[2].some(y => y[0] === s.mv))[0], pr = t && t[2].filter(y => y[0] === s.mv)[0][1];
          add(`Let a move tutor teach it ${mvName(s.mv)}${out}`, [t ? t[0] + (pr ? `, ${pr} ${t[1]}${pr > 1 && !/s$|BP/.test(t[1]) ? 's' : ''}` : '') : '', temp].filter(Boolean).join('. '), s.mv);
        } else if (s.k === 'forget') add(GEN1 && !YEL ? `Forget ${mvName(s.mv)}` : `Let the Move Deleter remove ${mvName(s.mv)}`, GEN1 && !YEL ? '' : 'It is the move of an HM.');
        else if (s.k === 'evolve') {
          const it = evoItem(s.t), np = s.e.e, name = formTitle(mon(np.to), s.e.tfi), have = !it || take(it);
          if (!have) need(it, '', who);
          const at = /^Lv\. (\d+)(.*)$/.exec(s.t), how = at ? (s.lv > +at[1] ? 'It evolves when it levels up' : `At Lv. ${at[1]}`) + at[2] + '.' : s.t + '.';
          add(`Evolve it into <b>${esc(name)}</b>`, [how, s.hold ? `Press B when it wants to evolve before Lv. ${s.lv}, or it misses the move above.` : '', it && RUN.bag ? (have ? 'In your bag.' : 'Not in your bag yet.') : ''].filter(Boolean).join(' '));
        }
      });
      r.bad.forEach(b => warn.push(b.k === 'move' ? `It cannot learn ${MOVES[b.mv][0]} in this game. Pick another move.` : b.k === 'need' ? `It has no way to learn ${MOVES[b.mv][0]}, which it needs to evolve.`
        : b.k === 'room' ? `These moves do not fit together: ${MOVES[b.lost][0]} has to go for ${MOVES[b.mv][0]} and cannot come back.` : b.k === 'hm' ? `${MOVES[b.hm][0]} is the move of an HM and cannot be forgotten in this game.` : `${formName(f)} cannot become ${formName(m)}.`));
      if (give[i]) {
        if (!m.item) add(`Take its <b>${esc(f.item)}</b> off`);
        else {
          const k = itemKey(m.item), from = take(m.item) ? 'bag' : (free[k] || []).shift();
          if (!from) need(m.item, '', who);
          add(`Let it hold <b>${esc(m.item)}</b>`, !from ? 'Not in your bag yet.' : from === 'bag' ? (RUN.bag ? 'In your bag.' : whereOf(m.item)) : `${from} has it now.`);
        }
      }
      if (real && (m.nat !== f.nat || (m.ab !== f.ab && m.id === f.id))) warn.push(`You changed its nature or ability here. In the game it stays ${[f.nat, f.ab].filter(Boolean).join(', ')}.`);
      const on = r.skip.filter(x => r.steps.every(s => s.mv !== x.mv));
      cards.push({ e: e, i: i, m: m, f: f, steps: steps, warn: warn, skip: on });
    });
    const line = (html, sub) => { const k = 'x:' + html.replace(/<[^>]*>/g, ''); keys.push(k); return { k: k, h: html, sub: sub || '' }; };
    const first = get.map(g => line(`Get <b>${esc(g.n)}${g.what ? ' ' + esc(g.what) : ''}</b>${g.c > 1 ? ` ×${g.c}` : ''}`, [whereOf(g.n) || 'The app has no place for it.', `For ${uniq(g.why).join(' and ')}.`].filter(Boolean).join('. ').replace(/…\. /, '… ')));
    const stay = team.filter(m => !es.some(e => e.src === m.uid)), fromBox = cards.some(c => entReal(c.e) && RUN.box.indexOf(entReal(c.e)) >= 0 || !c.e.src);
    if (stay.length && fromBox) first.push(line(`Put ${stay.map(m => `<b>${esc(monName(m))}</b>`).join(', ')} into the box`, 'To make room.'));
    return { first: first, cards: cards, keys: keys, lack: get.length };
  }
  function pathHtml(p, l, P) {
    if (!P.cards.length) return '<div class="card"><div class="cempty pad">This line is empty. Add a Pokémon in the Battle view first.</div></div>';
    const step = (s, n) => `<button type="button" class="pt-s${l.done[s.k] ? ' on' : ''}" data-pldone="${esc(s.k)}" aria-pressed="${!!l.done[s.k]}"><i>${l.done[s.k] ? ICON.check : n}</i><span>${s.h}${s.sub ? `<small>${esc(s.sub)}</small>` : ''}</span></button>`;
    const row = (s, n) => (s.mv != null ? withInfo(s.mv, step(s, n)) : step(s, n));
    const done = P.keys.filter(k => l.done[k]).length, all = P.keys.length;
    let h = `<div class="pt">`;
    if (all) h += `<div class="card pt-prog"><div><b>${done === all ? 'All done. Your team is ready.' : `${done} of ${all} steps done`}</b><small>Tick off what you did in the game.</small></div><span class="bar2"><i style="width:${Math.round(done / all * 100)}%"></i></span></div>`;
    if (P.first.length) h += `<div class="group-h">First</div><div class="card pt-c">${P.first.map((s, i) => row(s, i + 1)).join('')}</div>`;
    const go = P.cards.filter(c => c.steps.length || c.warn.length), ready = P.cards.filter(c => go.indexOf(c) < 0);
    if (go.length) h += `<div class="group-h">${P.first.length ? 'Then your Pokémon' : 'Your Pokémon'}</div><div class="pt-grid">`;
    go.forEach(c => {
      const lvs = c.f.lv !== c.m.lv ? `Lv. ${c.f.lv} → ${c.m.lv}` : `Lv. ${c.m.lv}`;
      h += `<div class="card pt-c"><div class="pt-h"><img class="px" src="${monImg(c.f)}" alt="">${c.f.id !== c.m.id ? `<span class="pt-to">${ICON.chev}</span><img class="px" src="${monImg(c.m)}" alt="">` : ''}<div><b>${esc(monName(c.m))}</b><small>${lvs}</small></div>` +
        `<button type="button" class="icon-btn" data-plcol="${c.i}" aria-label="Change the plan of ${esc(monName(c.m))}">${ICON.edit}</button></div>` +
        c.warn.map(w => `<div class="pl-warn">${esc(w)}</div>`).join('') + c.steps.map((s, i) => row(s, i + 1)).join('') +
        (c.skip.length ? `<div class="pt-n">On the way it also wants to learn ${c.skip.map(x => esc(MOVES[x.mv][0]) + ` (Lv. ${x.lv})`).join(', ')}. You can skip ${c.skip.length > 1 ? 'them' : 'it'}.</div>` : '') + '</div>';
    });
    if (go.length) h += '</div>';
    if (ready.length) h += `<div class="group-h">Ready as they are</div><div class="card pt-rdy">${ready.map(c => `<span><img class="px" src="${monImg(c.m)}" alt="">${esc(monName(c.m))}</span>`).join('')}</div>`;
    h += `<div class="group-h">The team at the end</div><div class="card pt-end">${P.cards.map(c => `<div class="pt-e"><img class="px" src="${monImg(c.m)}" alt=""><div><b>${esc(monName(c.m))}</b> <small>Lv. ${c.m.lv}${c.m.item ? ' · ' + esc(c.m.item) : ''}</small><span class="mc-m">${c.m.mv.map(mi => `<button type="button" data-move="${mi}" style="--tc:${TC[MOVES[mi][1]] || '#888'}">${esc(MOVES[mi][0])}</button>`).join('') || '<em>No moves yet</em>'}</span></div></div>`).join('')}</div>`;
    return h + `<div class="pl-pick"><button type="button" class="btn primary" data-pl="apply">${ICON.check}<span>Done in the game, update my run</span></button><button type="button" class="btn" data-pl="copy">${ICON.dex}<span>Copy as text</span></button></div>` +
      '<div class="mini-note">Until you tap that, your team and box in the app stay as they are.</div></div>';
  }
  function pathText(p, l) {
    const P = pathInfo(p, l), t = s => s.h.replace(/<[^>]*>/g, '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&') + (s.sub ? ` (${s.sub.replace(/\.$/, '')})` : '');
    const o = [`Plan for ${p.opp.label}, ${lineName(p, p.lines.indexOf(l))}`];
    if (P.first.length) o.push('', 'First', ...P.first.map((s, i) => `${i + 1}. ${t(s)}`));
    P.cards.forEach(c => o.push('', `${monName(c.m)}, Lv. ${c.f.lv === c.m.lv ? c.m.lv : c.f.lv + ' to ' + c.m.lv}`, ...(c.steps.length ? c.steps.map((s, i) => `${i + 1}. ${t(s)}`) : ['Ready as it is']), ...c.warn));
    o.push('', 'The team at the end', ...P.cards.map(c => `${monName(c.m)}, Lv. ${c.m.lv}${c.m.item ? ', ' + c.m.item : ''}: ${c.m.mv.map(mi => MOVES[mi][0]).join(', ')}`));
    return o.join('\n');
  }
  // The plan was carried out in the game: the run takes it over
  function applyPlan() {
    const p = curPlan(), l = curLine(), es = lineMons(l), before = team.slice();
    openSheet(() => `<h3>Update your run?</h3><div class="prose"><p>Your team becomes ${esc(es.map(e => monName(entMon(e)) + ' Lv. ' + entMon(e).lv).join(', '))}, with the planned moves and items.` +
      (before.some(m => !es.some(e => e.src === m.uid)) ? ' Everyone else goes to the box.' : '') + '</p></div><div class="actions"><button type="button" class="btn" data-act="no">Cancel</button><button type="button" class="btn primary" data-act="yes">Update</button></div>',
    ev => {
      const a = ev.target.closest('[data-act]');
      if (!a) return;
      closeSheet();
      if (a.getAttribute('data-act') !== 'yes') return;
      // What the bag loses and gets is counted together first: an item may go from one Pokémon to the other
      const sums = {}, spend = (n, c) => { if (!n) return; const k = itemKey(n); sums[k] = sums[k] || [n, 0]; sums[k][1] += c; };
      const now = es.map(e => {
        const real = entReal(e), m = entMon(e), f = entFrom(e);
        if (f && e.m) {
          pathOf(e).steps.forEach(s => { if (s.k === 'tm' && !REUSE_TM && !/^HM/.test(s.key)) spend(s.key, -1); else if (s.k === 'evolve') spend(evoItem(s.t), -1); });
          if (m.item !== f.item) { spend(m.item, -1); if (real) spend(f.item, 1); }
        }
        if (!real) { const n = copyMon(m); n.uid = newUid(); e.src = n.uid; return n; }
        if (e.m) { const c = copyMon(e.m), keep = { uid: real.uid, sv: real.sv, met: real.met, metLv: real.metLv }; Object.keys(real).forEach(k => { delete real[k]; }); Object.assign(real, c, keep); Object.keys(keep).forEach(k => { if (keep[k] === undefined) delete real[k]; }); }
        return real;
      });
      const uids = now.map(m => m.uid);
      if (RUN.bag) Object.keys(sums).forEach(k => {
        const n = Object.keys(RUN.bag).filter(x => itemKey(x) === k)[0] || sums[k][0];
        let c = (RUN.bag[n] || 0) + sums[k][1];
        // More than the bag has: somebody outside the line gives theirs
        for (let o; c < 0 && (o = mine().filter(m => m.item && itemKey(m.item) === k && uids.indexOf(m.uid) < 0)[0]); c++) o.item = '';
        if (c > 0) RUN.bag[n] = c; else delete RUN.bag[n];
      });
      const out = team.filter(m => uids.indexOf(m.uid) < 0);
      RUN.box = out.concat(RUN.box.filter(m => uids.indexOf(m.uid) < 0));
      team.splice(0, team.length, ...now);
      l.mons = now.map((m, i) => Object.assign(freshEntry(m.uid), { st: es[i].st }));
      l.done = {};
      saveTeam();
      toast('Your run is up to date');
      calc.ui.view = 'battle';
      rerenderCalc();
    });
  }

  // ---- picking moves, items and Pokémon for the plan
  const tglChip = (k, on, label) => `<button type="button" class="chip${on ? ' on' : ''}" data-tg="${k}">${label}</button>`;
  // A sheet with a search box and switches above its list. Stays open while the switches are used
  function planSheet(o) {
    let q = '';
    openSheet(() => `<h3>${o.title}</h3><div class="pk-search">${searchBox('pk-q', o.placeholder, q)}<div class="pk-tg">${o.toggles()}</div></div><div class="pk-list" id="pk-list">${o.rows(q)}</div>`, ev => {
      if (infoClick(ev)) return;
      const tg = ev.target.closest('[data-tg]');
      if (tg) { o.toggle(tg.getAttribute('data-tg')); $('.pk-tg', sheet).innerHTML = o.toggles(); $('#pk-list', sheet).innerHTML = o.rows(q); return; }
      if (ev.target.closest('[data-savefile]')) { closeSheet(); pickSaveFile(); return; }
      const b = ev.target.closest('[data-pick]');
      if (b) { closeSheet(); o.onPick(b.getAttribute('data-pick'), b); }
    });
    const inp = $('#pk-q', sheet);
    inp.addEventListener('input', () => { q = inp.value; $('#pk-list', sheet).innerHTML = o.rows(q); $('[data-clear="pk-q"]', sheet).hidden = !q; });
    inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') inp.blur(); });
  }
  // A row of a picker with a button next to it that opens the description of the move below it
  const withInfo = (mi, row) => `<div class="pk-w">${row}<button type="button" class="icon-btn" data-minfo="${mi}" aria-expanded="false" aria-label="What ${esc(MOVES[mi][0])} does">${ICON.info}</button></div>`;
  function infoClick(ev) {
    const b = ev.target.closest('[data-minfo]');
    if (!b) return false;
    const w = b.parentNode, d = w.nextElementSibling, on = d && d.classList.contains('pk-desc');
    if (on) d.parentNode.removeChild(d); else { const n = document.createElement('div'); n.className = 'pk-desc'; n.innerHTML = moveDesc(MOVES[+b.getAttribute('data-minfo')]); w.parentNode.insertBefore(n, d); }
    b.setAttribute('aria-expanded', String(!on));
    return true;
  }
  function planMoves(k) {
    const e = curEnt(), m = entMon(e), F = calc.ui.mvf = Object.assign({ tm: false, old: false, tutor: false, best: false }, calc.ui.mvf), P = possibleOf(e), cur = m.mv[k];
    const x = calc.opp ? fight(m, e.st, calc.opp.mon, calc.oppSt) : null, hit = {};
    const dmg = mi => hit[mi] || (hit[mi] = (r => (!r ? { t: '', v: 0 } : r.status ? { t: 'Status', v: -1 } : r.unknown ? { t: '?', v: -0.5 } : r.immune ? { t: '0%', v: 0 }
      : { t: Math.round(r.min / r.maxHP * 100) + '–' + Math.round(r.max / r.maxHP * 100) + '%', v: (r.min + r.max) / 2 * (r.acc && !r.acc.sure ? r.acc.pct / 100 : 1), ko: oneHit(r) }))(x ? x.one(mi) : null));
    const tmFor = {};
    if (!REUSE_TM) curLine().mons.forEach(y => { if (y !== e && y.m && entFrom(y)) pathOf(y).steps.forEach(s => { if (s.k === 'tm') (tmFor[s.key] = tmFor[s.key] || []).push(monName(entMon(y))); }); });
    const as = o => (o.early || (o.id !== m.id) ? ' as ' + formTitle(mon(o.id), o.fi) : '');
    const sub = { now: () => 'Knows it now', level: o => (o.evo ? 'When it evolves into ' + formTitle(mon(o.id), o.fi) : `Lv. ${o.lv}${as(o)}`), later: o => `Lv. ${o.lv}`, have: o => o.key + (RUN.bag && !REUSE_TM && /^TM/.test(o.key) ? ` · you have ${bagCount(o.key)}${tmFor[o.key] ? ', planned for ' + tmFor[o.key].join(', ') : ''}` : '') + as(o),
      lack: o => o.key + ' · ' + whereOf(o.key) + as(o), relearn: o => `From Lv. ${o.lv}${as(o)}`, tutor: o => { const t = (D.tutors || []).filter(y => y[2].some(z => z[0] === o.mv))[0]; return (t ? t[0] : 'Move tutor') + as(o); } };
    const row = (o, g) => { const v = MOVES[o.mv], d = dmg(o.mv);
      return withInfo(o.mv, `<button type="button" class="pk-row pl-mr${d.ko === 1 ? ' ko' : ''}" data-pick="${o.mv}"${g === 'later' ? ` data-lv="${o.lv}"` : ''}><span class="pk-name">${esc(v[0])}<small>${esc(sub[g](o))}</small></span>${typePill(v[1], true)}<span class="cat cat-${v[2]}">${CAT[v[2]] || ''}</span>` +
        `<span class="pl-d"><b>${d.t || (v[3] == null ? '—' : v[3])}</b>${d.ko ? `<small class="ko1${d.ko < 1 ? ' may' : ''}">${d.ko < 1 ? fmtChance(d.ko) + ' KO' : 'One-hit KO'}</small>` : x && v[3] != null ? `<small>Power ${v[3]}</small>` : ''}</span></button>`); };
    const lack = RUN.bag ? P.tm.filter(o => !(o.n > 0)) : [];
    planSheet({
      title: cur != null ? `In place of ${esc(MOVES[cur][0])}` : 'Add a move', placeholder: 'Search a move or a type',
      toggles: () => tglChip('best', F.best, 'Strongest first') + (lack.length ? tglChip('tm', F.tm, `TMs I don’t have <small>${lack.length}</small>`) : '') +
        (P.relearn.length ? tglChip('old', F.old, `Old moves <small>${P.relearn.length}</small>`) : '') + (P.tutor.length ? tglChip('tutor', F.tutor, `Move tutors <small>${P.tutor.length}</small>`) : ''),
      toggle: t => { F[t] = !F[t]; saveCalc(); },
      rows: q => {
        const nq = norm(q), seen = {}, ok = o => !seen[o.mv] && m.mv.indexOf(o.mv) < 0 && (!nq || norm(MOVES[o.mv][0]).indexOf(nq) >= 0 || MOVES[o.mv][1] === nq) && (seen[o.mv] = true);
        const grp = (title, list, g) => { const l = list.filter(ok); if (F.best) l.sort((a, b) => dmg(b.mv).v - dmg(a.mv).v); return l.length ? `<div class="pk-h">${title}</div>` + l.map(o => row(o, g)).join('') : ''; };
        const byKey = (a, b) => tmKey(a.key) - tmKey(b.key);
        let h = cur != null && !nq ? `<button type="button" class="pk-row" data-pick="-1"><span class="pk-name muted">Take ${esc(MOVES[cur][0])} out</span></button>` : '';
        h += grp('Knows now', P.now, 'now') + grp(`Learns by Lv. ${m.lv}`, P.level, 'level') + grp(RUN.bag ? 'TMs in your bag' : 'TMs and HMs', P.tm.filter(o => o.n > 0).sort(byKey), 'have') + grp('Learns later, raises the level', P.later, 'later');
        if (F.tm) h += grp('TMs you don’t have', lack.slice().sort(byKey), 'lack');
        if (F.old) h += grp('Old moves, from the Move Relearner', P.relearn, 'relearn');
        if (F.tutor) h += grp('Move tutors', P.tutor, 'tutor');
        return h || `<div class="pk-note">${nq ? 'No move matches. The switches above show more.' : 'Nothing else it could learn. The switches above show more.'}</div>`;
      },
      onPick: (v, b) => {
        const c = touchEnt(e), mv = c.mv.slice();
        if (+v < 0) mv.splice(k, 1); else mv[Math.min(k, mv.length)] = +v;
        c.mv = mv.slice(0, 4);
        const lv = +b.getAttribute('data-lv');
        if (lv > c.lv) { setLv(e, lv); toast(`Planned level is now ${lv}, where it learns ${MOVES[+v][0]}`); }
        rerenderCalc();
      }
    });
  }
  // The items of the run as the line of e stands: n how many there are, who wears them, line: the other Pokémon of the line with one.
  // Those in the line count with their planned item, all the others with the real one
  function stock(e) {
    const o = { n: {}, name: {}, who: {}, line: {} }, add = (n, c) => { const k = itemKey(n); o.n[k] = (o.n[k] || 0) + c; o.name[k] = o.name[k] || n; };
    const wear = (n, m) => { const k = itemKey(n); (o.who[k] = o.who[k] || []).push(monName(m)); }, es = curLine().mons;
    Object.keys(RUN.bag || {}).forEach(n => add(n, RUN.bag[n]));
    mine().forEach(m => { if (!m.item) return; add(m.item, 1); if (!es.some(x => x.src === m.uid)) wear(m.item, m); });
    es.forEach(x => { const m = entMon(x), k = m && m.item ? itemKey(m.item) : ''; if (!k || x === e) return; wear(m.item, m); (o.line[k] = o.line[k] || []).push(x); });
    const now = entMon(e);
    o.spare = n => { const k = itemKey(n); return Math.max(0, (o.n[k] || 0) - (o.who[k] || []).length - (now.item && itemKey(now.item) === k ? 1 : 0)); };
    return o;
  }
  function planItem() {
    const e = curEnt(), m = entMon(e), F = calc.ui.itf = Object.assign({ all: false }, calc.ui.itf), own = formItems(m);
    let groups = (MODERN ? CALC.BATTLE_ITEMS9 : GEN2 ? CALC.BATTLE_ITEMS2 : GEN5 ? CALC.BATTLE_ITEMS5 : GEN3 ? CALC.BATTLE_ITEMS3 : CALC.BATTLE_ITEMS);
    const all = uniq([].concat.apply(own.map(x => x[0]), groups.map(g => g[1])));
    if (!GB) { const b = Object.keys(D.items || {}).filter(n => / Berry$/.test(n) && !all.some(x => itemKey(x) === itemKey(n))).sort(); if (b.length) { groups = groups.concat([['Other Berries', b]]); all.push(...b); } }
    // Everything you own that can be held for a use, by the name the calculator knows
    const S = stock(e), known = {}, mineAll = [];
    all.forEach(n => { known[itemKey(n)] = n; });
    Object.keys(S.n).forEach(k => { const n = known[k] || S.name[k], fx = ITEMFX[k]; if (known[k] || / Berry$/.test(n) || !/^[TH][MR]\d/.test(n) && fx && /\bhold(er|ing)?\b|\bheld\b/i.test(fx[1])) mineAll.push(n); });
    mineAll.sort();
    const have = n => (S.spare(n) > 0 ? '×' + S.spare(n) : ''), worn = n => { const w = uniq(S.who[itemKey(n)] || []); return w.length ? `<span class="pl-worn">Worn by ${esc(w.slice(0, 3).join(', '))}${w.length > 3 ? ' and others' : ''}</span>` : ''; };
    const row = (n, note) => { const fx = ITEMFX[itemKey(n)], f = own.filter(x => x[0] === n)[0];
      return `<button type="button" class="pk-row pl-ir${n === m.item ? ' on' : ''}" data-pick="${esc(n)}">${itIcon(n, 28) || '<span class="iic"></span>'}<span class="pk-name">${esc(n)}<small>${esc(f ? 'Turns it into ' + mon(m.id).forms[f[1]].name : fx ? fx[1] : '')}</small>${worn(n)}</span>${note ? `<span class="pl-note">${esc(note)}</span>` : ''}</button>`; };
    planSheet({
      title: `Item for ${esc(monName(m))}`, placeholder: 'Search an item or what it does',
      toggles: () => (RUN.bag ? tglChip('all', F.all, 'Items I don’t have') : ''), toggle: t => { F[t] = !F[t]; saveCalc(); },
      rows: q => {
        const nq = norm(q), seen = {}, ok = n => !seen[n] && (!nq || norm(n + ' ' + ((ITEMFX[itemKey(n)] || [])[1] || '')).indexOf(nq) >= 0) && (seen[n] = true);
        const grp = (title, l, note) => { l = l.filter(ok); return l.length ? `<div class="pk-h">${title}</div>` + l.map(n => row(n, note ? note(n) : '')).join('') : ''; };
        let h = m.item && !nq ? `<button type="button" class="pk-row" data-pick=""><span class="pk-name muted">No item</span></button>` : '';
        if (own.length) h += grp('For ' + esc(monName(m)), own.map(x => x[0]), n => (RUN.bag ? have(n) || (S.n[itemKey(n)] ? '' : 'Not yours yet') : ''));
        if (RUN.bag) {
          h += grp('Your items', mineAll, have);
          if (F.all) h += groups.map(g => grp('Not yours yet: ' + esc(g[0].toLowerCase()), g[1])).join('');
        } else h += groups.map(g => grp(esc(g[0]), g[1])).join('');
        return h || `<div class="pk-note">${RUN.bag && !F.all ? 'You have nothing to hold yet. The switch above shows all items.' : 'No item matches.'}</div>`;
      },
      onPick: n => {
        touchEnt(e).item = n;
        // None to spare: it comes off somebody else in this line
        const k = itemKey(n), l = curLine(), o = n && RUN.bag && S.n[k] && S.line[k] && S.line[k].length + 1 > S.n[k] ? S.line[k][0] : null;
        if (o) { touchEnt(o).item = ''; toast(`${monName(entMon(o))} gives its ${n} to ${monName(entMon(e))}`); }
        autoWeather(false); rerenderCalc();
      }
    });
  }
  // A Pokémon you do not have. slot: whose place it takes, null for a new one
  function anyMine(slot) {
    const l = curLine();
    if (slot == null && l.mons.length >= 6) { toast('Six are the most. Tap one of them to take it out'); return; }
    speciesPicker('Any Pokémon', id => {
      const m = newMon(id, calc.opp ? topLv(curPlan()) : defaultLv()), e = freshEntry('', m, copyMon(m));
      if (slot != null) { l.mons[slot] = e; l.k = slot; } else takeIn(l, e);
      syncPlan(); autoWeather(false); rerenderCalc();
    });
  }
  // Somebody else for a place of the line
  function planSwap(slot) {
    const l = curLine(), taken = l.mons.map(e => e.src), any = () => setTimeout(() => anyMine(slot), 230);
    if (!ranked('', taken).length) { anyMine(slot); return; }
    planSheet({
      title: 'Who takes its place?', placeholder: 'Name, type or move', toggles: () => '', toggle: () => {},
      rows: q => {
        const hit = ranked(q, taken), n = 60;
        return hit.slice(0, n).map(x => { const m = x.m, d = x.d;
          return `<button type="button" class="pk-row mon pl-ar" data-pick="${esc(m.uid)}"><img class="px" loading="lazy" src="${monImg(m)}" alt=""><span class="pk-name">${esc(monName(m))} <i>Lv. ${m.lv}</i><small>${esc(m.mv.map(i => MOVES[i][0]).join(', ') || 'No moves yet')}</small></span><span class="types">${monTypes(m).map(t2 => typePill(t2, true)).join('')}</span>${d ? `<i class="vd ${VERDICT[d.v]}"></i>` : ''}</button>`; }).join('') + (hit.length > n ? `<div class="pk-note">${hit.length - n} more. Search to narrow it down.</div>` : '') + (hit.length ? '' : '<div class="pk-note">Nobody matches.</div>') +
          `<button type="button" class="pk-row pl-any" data-pick="*"><span class="trimg ic2">${ICON.dex}</span><span class="pk-name">Any other Pokémon<small>One you do not have yet</small></span></button>`;
      },
      onPick: u => { if (u === '*') { any(); return; } const old = l.mons[slot]; if (old.src) TRAY.out[old.src] = old; l.mons[slot] = TRAY.out[u] || freshEntry(u); delete TRAY.out[u]; l.k = slot; syncPlan(); autoWeather(false); rerenderCalc(); }
    });
  }
  const actSheet = (title, list, pick) => openSheet(() => `<h3>${esc(title)}</h3><div class="sheet-btns">${list.filter(Boolean).map(x => `<button type="button" class="btn block${x[3] ? ' ' + x[3] : ''}" data-act="${x[0]}">${ICON[x[1]]}<span>${esc(x[2])}</span></button>`).join('')}</div>`,
    ev => { const a = ev.target.closest('[data-act]'); if (!a) return; closeSheet(); setTimeout(() => pick(a.getAttribute('data-act')), 230); });
  function entMenu() {
    const l = curLine(), e = curEnt(), m = entMon(e);
    actSheet(monName(m), [['swap', 'swap', 'Put someone else here'], ['lvmv', 'star', `Use its last four moves at Lv. ${m.lv}`], ['edit', 'edit', GB ? 'Edit DVs and stats' : 'Edit nature, IVs and EVs'], ['dex', 'dex', 'Open in the Pokédex'],
      l.k > 0 && ['left', 'up', 'Move to the front'], e.m && entReal(e) && ['undo', 'back', 'Undo all its changes'], ['out', 'trash', 'Take out of this line', 'danger']], k => {
      if (k === 'swap') planSwap(l.k);
      else if (k === 'lvmv') { touchEnt(e).mv = defaultMoves(mon(m.id), m.fi, m.lv); rerenderCalc(); }
      else if (k === 'edit') go('#/calc/me');
      else if (k === 'dex') go(monHref(m));
      else if (k === 'left') { l.mons.unshift(l.mons.splice(l.k, 1)[0]); l.k = 0; rerenderCalc(); }
      else if (k === 'undo') undoEnt(e);
      else if (k === 'out') { takeOut(l, l.k); rerenderCalc(); }
    });
  }
  function undoEnt(e) {
    if (entReal(e)) { e.m = null; e.free = false; } else if (e.from) e.m = copyMon(e.from);
    rerenderCalc();
  }
  const copyLine = (l, name) => cleanPlan({ lines: [JSON.parse(JSON.stringify(l))] }).lines.map(x => Object.assign(x, { name: name, done: {} }))[0];
  function lineMenu() {
    const p = curPlan(), l = curLine(), cap = goalLv(p);
    actSheet(lineName(p, p.cur), [l.mons.some(e => entMon(e).lv < cap) && ['lv', 'up', `Raise everyone to Lv. ${cap}`, 'primary'], ['name', 'edit', 'Rename'], p.lines.length < 12 && ['copy', 'add', 'Make a copy'],
      team.length && ['party', 'person', 'Take the party of my run'], l.mons.length && ['empty', 'back', 'Take everyone out'], p.lines.length > 1 && ['del', 'trash', 'Delete this line', 'danger'], ['plan', 'trash', 'Delete the whole plan', 'danger']], k => {
      if (k === 'lv') { l.mons.forEach(e => { if (entMon(e).lv < cap) setLv(e, cap); }); rerenderCalc(); }
      else if (k === 'name') {
        openSheet(() => '<h3>Name of this line</h3><div class="ns">' + fld('Name', `<input type="text" id="pl-name" maxlength="24" value="${esc(l.name)}" placeholder="${esc(lineName(p, p.cur))}" autocomplete="off">`) + '</div><div class="actions"><button type="button" class="btn" data-act="no">Cancel</button><button type="button" class="btn primary" data-act="yes">Save</button></div>',
          ev => { const a = ev.target.closest('[data-act]'); if (!a) return; const v = $('#pl-name').value.trim(); closeSheet(); if (a.getAttribute('data-act') === 'yes') { l.name = v; rerenderCalc(); } });
      } else if (k === 'copy') newLine(true);
      else if (k === 'party') takeParty();
      else if (k === 'empty') { l.mons = []; l.k = 0; rerenderCalc(); }
      else if (k === 'del') { p.lines.splice(p.cur, 1); p.cur = Math.max(0, p.cur - 1); rerenderCalc(); }
      else if (k === 'plan') { RUN.plans.shift(); RUN.plans.unshift(freshPlan()); rerenderCalc(); }
    });
  }
  function newLine(copy) {
    const p = curPlan(), l = curLine();
    if (p.lines.length >= 12) { toast('12 lines are the most for one plan'); return; }
    p.lines.splice(p.cur + 1, 0, copy ? copyLine(l, l.name ? (l.name + ' copy').slice(0, 24) : '') : freshLine());
    p.cur++;
    rerenderCalc();
  }

  // ---- opponents
  function loadOpp(ctx, k) {
    const i = RUN.plans.findIndex(p => p.opp && (ctx.link ? p.opp.link === ctx.link : !p.opp.link && p.opp.label === ctx.label));
    let opp = { label: ctx.label, link: ctx.link, sets: ctx.sets.slice(), split: ctx.split | 0, who: ctx.who || null, solo: ctx.solo | 0, off: ctx.off | 0 };
    const same = i === 0;
    let p;
    if (i >= 0) {
      p = RUN.plans.splice(i, 1)[0];
      // Planned against one of two trainers before: it stays that way
      if (p.opp.solo && !ctx.solo) { const c = soloCtx(opp, p.opp.solo); if (c.solo) opp = c; }
      if (p.opp.solo === opp.solo && p.opp.sets.join() !== opp.sets.join()) { p.om = {}; p.ost = {}; }
      p.opp = opp;
    } else {
      p = freshPlan(opp);
      if (ctx.mon) p.om[0] = ctx.mon;
    }
    // What was planned before an opponent was picked goes along
    const q = RUN.plans[0];
    if (q && !q.opp) { RUN.plans.shift(); if (i < 0) { p.lines = q.lines; p.cur = q.cur; } }
    p.k = k;
    RUN.plans.unshift(p);
    RUN.plans.length = Math.min(RUN.plans.length, 40);
    if (!same) calc.ui.view = 'battle';
    syncPlan();
    autoWeather(i < 0);
    saveCalc();
  }
  function openPlan(i) {
    const p = RUN.plans[i];
    if (!p) return;
    loadOpp(Object.assign({}, p.opp), p.k);
    rerenderCalc(); views.calc.scrollTop = 0;
  }
  // One plan for both trainers and for each of them alone: the lines stay, only who you face changes
  function soloHtml(p) {
    const ts = soloPair(p.opp.link);
    if (!ts) return '';
    return `<div class="seg pl-solo" role="group" aria-label="Who you face">${['Both'].concat(ownerNames(ts.map(x => x.n))).map((n, i) => `<button type="button" data-plsolo="${i}" class="${(p.opp.solo | 0) === i ? 'on' : ''}">${esc(n)}</button>`).join('')}</div>` +
      `<div class="mini-note pl-solon">${p.opp.solo ? 'A single battle: only this trainer spots you.' : 'A double battle if both spot you at once. Pick one of them to plan the battle against that trainer alone.'}</div>`;
  }
  function setSolo(which) {
    const p = curPlan(), full = ctxOfLink(p.opp.link);
    if (!full || (p.opp.solo | 0) === which) return;
    const at = planAt(p, p.k), c = Object.assign({ solo: 0, off: 0 }, soloCtx(full, which));
    p.opp = c;
    p.k = at >= c.off && at < c.off + c.sets.length ? at - c.off : 0;
    p.field.double = !which;
    syncPlan();
    rerenderCalc();
  }
  function trainerPicker() {
    const items = [];
    BOSSES.forEach(b => items.push({ k: 'b:' + b.id, name: bossName(b), sub: [b.tag, b.place, b.round].filter(Boolean).join(' · '), img: bossImg(b), mons: bossMons(b), text: [bossName(b), b.full, b.place, b.tag, b.round].join(' ') }));
    TR_GROUPS.forEach(g => {
      if (g.boss) return;
      g.list.forEach(t => items.push({ k: 't:' + t.id, name: t.n, sub: [trPlace(t), t.r].filter(Boolean).join(' · '), img: trSprite(t), mons: trMons(t), text: [t.n, trPlace(t), t.r || ''].join(' ') }));
    });
    pickerSheet({
      title: 'Pick a trainer', placeholder: 'Search a trainer, place or Pokémon',
      rows: q => {
        const nq = norm(q), hits = monHits(nq), n = 60;
        const list = items.filter(it => !nq || norm(it.text).indexOf(nq) >= 0 || (hits && it.mons.some(s => hits[s.p])));
        return list.slice(0, n).map(it => trainerRow(`data-pick="${esc(it.k)}"`, it.img, it.name, it.sub, miniImgs(it.mons.slice(0, 6)))).join('') +
          (list.length > n ? `<div class="pk-note">${list.length - n} more. Search to narrow it down.</div>` : '') + (list.length ? '' : '<div class="pk-note">No trainer matches.</div>');
      },
      onPick: k => {
        const b = k.indexOf('b:') === 0 ? BOSS[k.slice(2)] : null;
        loadOpp(b ? bossCtx(b) : trainerCtx(TR[k.slice(2)]), 0);
        if (b && bossVariants(b).list.length > 1) toast('Set your starter in More to get the right team');
        rerenderCalc(); views.calc.scrollTop = 0;
      }
    });
  }
  function anyOpponent() {
    speciesPicker('Any Pokémon', id => {
      const m = newMon(id, myMon() ? myMon().lv : 50);
      m.iv = six(IV_MAX); delete m.ivu;
      loadOpp({ label: mon(id).name, link: '', sets: [], mon: m }, 0);
      rerenderCalc(); views.calc.scrollTop = 0;
    });
  }
  function planAct(k) {
    if (k === 'trainer') trainerPicker();
    else if (k === 'species') anyOpponent();
    else if (k === 'opps') {
      openSheet(() => `<h3>Who do you want to fight?</h3><div class="pl-list">${choiceHtml()}</div>`, ev => {
        const b = ev.target.closest('[data-pl], [data-plboss], [data-plopen]');
        if (!b) return;
        closeSheet();
        const a = b.getAttribute('data-pl');
        if (a) setTimeout(() => planAct(a), 230); else oppClick(b);
      });
    } else if (k === 'any') anyMine(null);
    else if (k === 'party') takeParty();
    else if (k === 'again') { const q = lastPlan(); if (q) { curPlan().lines[curPlan().cur] = Object.assign(copyLine(q.lines[q.cur], curLine().name)); curLine().mons.forEach(e => { e.st = freshSt(); }); curLine().k = 0; syncPlan(); autoWeather(false); rerenderCalc(); } }
    else if (k === 'menu') entMenu();
    else if (k === 'item') planItem();
    else if (k === 'undo') undoEnt(curEnt());
    else if (k === 'newline') newLine(false);
    else if (k === 'linemenu') lineMenu();
    else if (k === 'apply') applyPlan();
    else if (k === 'copy') {
      const ta = document.createElement('textarea');
      ta.value = pathText(curPlan(), curLine()); ta.className = 'pl-ta';
      views.calc.appendChild(ta);
      copyText(ta.value, ta, 'Copied');
      setTimeout(() => ta.replaceWith(), 400);
    }
  }
  function oppClick(b) {
    const id = b.getAttribute('data-plboss');
    if (id) { loadOpp(bossCtx(BOSS[id]), 0); rerenderCalc(); views.calc.scrollTop = 0; } else openPlan(+b.getAttribute('data-plopen'));
  }
  function planEvolve(v) {
    const e = curEnt(), c = touchEnt(e), had = c.lv;
    if (v === 'back') {
      const ch = chainOf(entFrom(e), c), b = copyMon(entFrom(e));
      ch.slice(0, -1).forEach(x => evolveMon(b, x.to, x.e.tf));
      b.lv = c.lv; b.mv = c.mv; b.item = c.item; b.uid = c.uid;
      if (b.st && b.lv !== entFrom(e).lv) { const f = ivFitAuto(entFrom(e), b.st, false); if (f) useFit(b, f); b.st = null; }
      e.m = b;
    } else { const x = v.split(':'); evolveMon(c, +x[0], x[1]); }
    const low = lowLv(e);
    if (e.m.lv < low) setLv(e, low);
    if (e.m.lv !== had) toast(`Planned level is now ${e.m.lv}, the first at which it can be ${formName(e.m)}`);
    autoWeather(false);
    rerenderCalc();
  }
  function onCalcClick(ev) {
    const t = ev.target, on = a => t.closest('[' + a + ']'), val = (b, a) => b.getAttribute(a);
    let b;
    if (on('data-savefile')) { pickSaveFile(); return; }
    if (infoClick(ev)) return;
    if ((b = on('data-pl'))) { planAct(val(b, 'data-pl')); return; }
    if ((b = on('data-plboss') || on('data-plopen'))) { oppClick(b); return; }
    if ((b = on('data-plsolo'))) { setSolo(+val(b, 'data-plsolo')); return; }
    if ((b = on('data-plview'))) { calc.ui.view = val(b, 'data-plview'); rerenderCalc(); return; }
    if ((b = on('data-plline'))) { curPlan().cur = +val(b, 'data-plline'); rerenderCalc(); return; }
    if ((b = on('data-pltray'))) { trayTap(val(b, 'data-pltray')); return; }
    if ((b = on('data-pltsort'))) { calc.ui.tsort = val(b, 'data-pltsort'); rerenderCalc(); const g = $('.tray-g', views.calc); if (g) g.scrollTop = 0; return; }
    if ((b = on('data-plme'))) { curLine().k = +val(b, 'data-plme'); syncPlan(); autoWeather(false); rerenderCalc(); return; }
    if ((b = on('data-plcol'))) { curLine().k = +val(b, 'data-plcol'); calc.ui.view = 'battle'; rerenderCalc(); return; }
    if ((b = on('data-plcell'))) { const x = val(b, 'data-plcell').split(':'); curPlan().k = +x[0]; curLine().k = +x[1]; calc.ui.view = 'battle'; syncPlan(); autoWeather(false); rerenderCalc(); return; }
    if ((b = on('data-copp'))) { curPlan().k = +val(b, 'data-copp'); if (b.hasAttribute('data-tobattle')) calc.ui.view = 'battle'; syncPlan(); autoWeather(false); rerenderCalc(); return; }
    if ((b = on('data-plmove'))) { ev.preventDefault(); planMoves(+val(b, 'data-plmove')); return; }
    if ((b = on('data-pllv'))) { const e = curEnt(), to = entMon(e).lv + +val(b, 'data-pllv'), low = setLv(e, to); if (to < low) toast(`${formName(entMon(e))} is possible from Lv. ${low}`); rerenderCalc(); return; }
    if ((b = on('data-pllvto'))) { const e = curEnt(), to = +val(b, 'data-pllvto'), low = setLv(e, to); if (to < low) toast(`${formName(entMon(e))} is possible from Lv. ${low}`); rerenderCalc(); return; }
    if ((b = on('data-plevo'))) { planEvolve(val(b, 'data-plevo')); return; }
    if ((b = on('data-pldone'))) { const k = val(b, 'data-pldone'), d = curLine().done; if (d[k]) delete d[k]; else d[k] = 1; rerenderCalc(); return; }
    const f = calc.field, st = s => (s === 'me' ? calc.meSt : calc.oppSt);
    if ((b = on('data-cw'))) { f.weather = val(b, 'data-cw'); rerenderCalc(); return; }
    if ((b = on('data-cter'))) { f.terrain = val(b, 'data-cter'); rerenderCalc(); return; }
    if ((b = on('data-cform'))) { const k = val(b, 'data-cform').split(':'); st(k[0]).form = k[1]; autoWeather(false); rerenderCalc(); return; }
    if ((b = on('data-ct'))) {
      const k = val(b, 'data-ct'), x = /^(refl|ls|av)([01])$/.exec(k);
      if (x) f[x[1]][+x[2]] = !f[x[1]][+x[2]]; else f[k] = !f[k];
      rerenderCalc(); return;
    }
    if ((b = on('data-cst'))) { const k = val(b, 'data-cst').split(':'); st(k[0]).status = k[1]; calc.ui[k[0]] = true; rerenderCalc(); return; }
    if ((b = on('data-cb'))) { const k = val(b, 'data-cb').split(':'), s = st(k[0]); s.boosts[+k[1]] = Math.max(-6, Math.min(6, s.boosts[+k[1]] + (+k[2]))); calc.ui[k[0]] = true; rerenderCalc(); return; }
    if ((b = on('data-cbadge'))) { f.badges = +val(b, 'data-cbadge'); rerenderCalc(); return; }
    if ((b = on('data-creset'))) { Object.assign(st(val(b, 'data-creset')), freshSt()); rerenderCalc(); return; }
    const sm = t.closest('details[data-ui] > summary');
    if (sm) { const d = sm.parentNode; calc.ui[d.getAttribute('data-ui')] = !d.open; saveCalc(); return; }
    if ((b = on('data-move'))) { moveSheet(+val(b, 'data-move')); return; }
    if (itemClick(ev)) return;
    if ((b = on('data-ability'))) abilitySheet(val(b, 'data-ability'));
  }
  function onCalcChange(ev) {
    const el = ev.target;
    if (el.hasAttribute('data-chp')) { (el.getAttribute('data-chp') === 'me' ? calc.meSt : calc.oppSt).hp = clampInt(el.value, 1, 100, 100); rerenderCalc(); }
    else if (el.hasAttribute('data-pllvin')) { const e = curEnt(), to = clampInt(el.value, 1, 100, entMon(e).lv), low = setLv(e, to); if (to < low) toast(`${formName(entMon(e))} is possible from Lv. ${low}`); rerenderCalc(); }
  }

  // ---------------------------------------------------------------- More tab
  const TM_LINE = '<p>Pokémon and all related names are trademarks of Nintendo, Game Freak and The Pokémon Company. This is a free fan project, not affiliated with them';
  const ART_LINE = '<p>Pictures of the games: box covers from the <a href="https://github.com/libretro-thumbnails">libretro-thumbnails</a> project, and fan-made covers of the ROM hacks from the <a href="https://gamesdb.launchbox-app.com">LaunchBox Games Database</a>.</p>';
  // ---- texts of the games that came later: sources, help and the notes page
  const ABOUT_SRC = {
    dp: { t: 'Diamond / Pearl', g: '<i>Pokémon Diamond</i> and <i>Pokémon Pearl</i>', rom: 'Diamond', other: 'Pearl', src: 'pret/pokediamond', both: 'pret/pokeplatinum',
      a: 'Pokémon, moves, learnsets, wild Pokémon, trainers, items, shops, TMs, sprites and the item map' },
    hgss: { t: 'HeartGold / SoulSilver', g: '<i>Pokémon HeartGold</i> and <i>Pokémon SoulSilver</i>', rom: 'SoulSilver', other: 'HeartGold', src: 'pret/pokeheartgold',
      a: 'Pokémon, moves, learnsets, wild Pokémon, trainers, items, shops, TMs, move tutors, sprites and the item map' },
    rs: { t: 'Ruby / Sapphire', g: '<i>Pokémon Ruby</i> and <i>Pokémon Sapphire</i>', src: 'pret/pokeruby', a: 'Pokémon, moves, learnsets, wild Pokémon, trainers, items, shops, sprites and the item map' },
    gs: { t: 'Gold / Silver', g: '<i>Pokémon Gold</i> and <i>Pokémon Silver</i>', src: 'pret/pokegold', a: 'Pokémon, moves, learnsets, wild Pokémon, trainers, items, shops, sprites and the item map' },
    cr: { t: 'Crystal', g: '<i>Pokémon Crystal</i>', src: 'pret/pokecrystal', a: 'Pokémon, moves, learnsets, wild Pokémon, trainers, items, shops, sprites and the item map' },
    rb: { t: 'Red / Blue', g: '<i>Pokémon Red</i> and <i>Pokémon Blue</i>', src: 'pret/pokered', a: 'Pokémon, moves, learnsets, wild Pokémon, trainers, items, shops, sprites and the item map' },
    ye: { t: 'Yellow', g: '<i>Pokémon Yellow</i>', src: 'pret/pokeyellow', a: 'Pokémon, moves, learnsets, wild Pokémon, trainers, items, shops, sprites and the item map' }
  };
  function aboutNew(x) {
    const gh = r => `<a href="https://github.com/${r}">${r}</a>`;
    return `<p><b>${x.t} mode</b> covers the original ${x.g}, English version${VERSIONS.length ? 's' : ''}. It works without internet.</p><p><b>Data sources</b></p><ul>` +
      `<li>${x.a} from the files of the ${x.rom || GI.short.replace(' / ', ' and ')} cartridge${!x.rom && VERSIONS.length ? 's' : ''}.</li>` +
      `<li>${x.other ? `What is different in ${x.other}, the names` : 'The names'} of places and people, story events, gifts and the battle rules from the ${gh(x.src)}${x.both ? ` and ${gh(x.both)} decompilations` : GB ? ' disassembly' : ' decompilation'}.</li>` +
      '<li>Spelling of names, evolution texts and item texts from <a href="https://pokeapi.co/">PokéAPI</a>.</li></ul>' + ART_LINE + TM_LINE + '.</p>';
  }
  const LEGACY_SRC = {
    yel: ['Yellow', 'cRz-Shadows/Pokemon_Yellow_Legacy', 'pret/pokeyellow'],
    crl: ['Crystal', 'cRz-Shadows/Pokemon_Crystal_Legacy', 'pret/pokecrystal']
  };
  function aboutLegacy(x) {
    const gh = r => `<a href="https://github.com/${r}">${r}</a>`;
    return `<p><b>${esc(GAME_NAME)} mode</b> covers <i>Pokémon ${esc(GAME_NAME)}</i>, a ROM hack of ${x[0]} by TheSmithPlays and cRz Shadows. It works without internet.</p><p><b>Data sources</b></p><ul>` +
      `<li>Pokémon, moves, learnsets, wild Pokémon, trainers, items, shops, sprites, the map and the battle rules from the public source of the hack, ${gh(x[1])}, and from a ROM built from it.</li>` +
      `<li>The comparison with ${x[0]} uses ${gh(x[2])}, the disassembly the hack is based on.</li>` +
      '<li>Spelling of names, evolution texts and item texts from <a href="https://pokeapi.co/">PokéAPI</a>.</li></ul>' + ART_LINE + TM_LINE + ', or with TheSmithPlays and cRz Shadows.</p>';
  }
  // Hacks read by rom-wiki. docs: the wiki with the documents of the hack
  const WIKI_SRC = {
    bb2: ['Drayano’s <i>Pokémon Blaze Black 2</i> and <i>Volt White 2</i>, version 1.1, complete', ''],
    bb2r: ['<i>Blaze Black 2</i> and <i>Volt White 2 Redux</i> 1.4.1 by AphexCubed and Drayano, in the Complete version', 'zhenga8533/bbvw2-redux-wiki'],
    sgss: ['Drayano’s <i>Pokémon Sacred Gold</i> and <i>Storm Silver</i>, version 1.05, complete', 'zhenga8533/sgss-wiki'],
    fro: ['Drayano’s <i>Pokémon Fire Red Omega</i>', '']
  };
  function aboutWiki(x) {
    const gh = r => `<a href="https://github.com/${r}">${r}</a>`, b = ABOUT_SRC[GI.base] || { src: 'pret/pokefirered' };
    return `<p><b>${esc(gameName(GAME))} mode</b> covers ${x[0]}. It works without internet.</p><p><b>Data sources</b></p><ul>` +
      `<li>Pokémon, moves, learnsets, wild Pokémon, trainers, items, shops and TMs of the hack from the datasets of ${gh('pokelitee/rom-wiki')}, which reads them from the ROM.</li>` +
      (x[1] ? `<li>Events, gifts, trades and names from the documents of the hack, collected in ${gh(x[1])}.</li>` : '') +
      `<li>What the hack left alone, the sprites and the map pictures from the files of ${esc(BASE_SHORT.replace(' / ', ' and '))}${GEN5 ? '' : `, with the names of places from ${gh(b.src)}`}.</li>` +
      `<li>The teams were compared with hzla’s ${gh('hzla/Dynamic-Calc')}${GAME === 'fro' ? ', which also fills in moves the dataset leaves out' : ''}.</li>` +
      '<li>Spelling of names, evolution texts and item texts from <a href="https://pokeapi.co/">PokéAPI</a>.</li></ul>' + ART_LINE + TM_LINE + (BY === 'Drayano' ? ' or with Drayano.</p>' : ', with Drayano or with AphexCubed.</p>');
  }
  // What depends on the version, and the line of the notes menu
  const SIDE_TEXT = { fr: 'Some wild Pokémon, gifts and trades', b2w2: 'Some wild Pokémon, legendaries, gifts and trades', rs: 'Some wild Pokémon, legendaries and the evil team', rb: 'Some wild Pokémon and Game Corner prizes',
    gs: 'Some wild Pokémon and Game Corner prizes', dp: 'Some wild Pokémon, legendaries and held items', hgss: 'Some wild Pokémon and Game Corner prizes' }[KIN] || 'Some wild Pokémon, events, trainers and the last Gym Leader';
  const NOTES_LINE = { em: 'Tides, outbreaks, Feebas, fishing, rematches', fr: 'Versions, fishing, hidden items, the Sevii Islands', b2w2: 'Seasons, versions, Challenge Mode, Hidden Grottoes, move tutors',
    pt: 'Times of day, swarms, dual-slot, Honey Trees', rp: 'Times of day, fishing, Honey Trees, Poké Radar', dp: 'Times of day, versions, swarms, dual-slot, Honey Trees', hgss: 'Times of day, versions, Headbutt, radio, Safari Zone, move tutors', hfg: 'Level cap, Mega Evolution, battle rules, rematches, move tutors',
    rs: 'Versions, tides, outbreaks, Feebas, fishing', gs: 'Times of day, versions, Headbutt, swarms, DVs', cr: 'Times of day, Headbutt, swarms, DVs', rb: 'Versions, fishing, DVs, old battle rules', ye: 'Pikachu, the rival’s Eevee, DVs, old battle rules',
    bb2: 'What the hack changes, seasons, versions, Challenge Mode, Hidden Grottoes', bb2r: 'What the hack changes, difficulty, seasons, Hidden Grottoes, move tutors', sgss: 'What the hack changes, times of day, Headbutt, Safari Zone, move tutors', fro: 'What the hack changes, new places, starters, fishing',
    yel: 'What the hack changes, hard mode, fishing, battle rules, DVs', crl: 'What the hack changes, hard mode, level caps, Headbutt, swarms, DVs' }[GAME] ||
    'Seasons, versions, rustling grass, dust clouds, ripples';

  const ABOUT = '<p><b>RunDex</b> is an unofficial Pokédex, team and Nuzlocke tracker and battle planner for your runs.</p>' + ({
    pt: '<p><b>Platinum mode</b> covers the original <i>Pokémon Platinum</i>, English version. It works without internet.</p>' +
      '<p><b>Data sources</b></p><ul>' +
      '<li>Wild Pokémon, trainers, items, TMs, gifts and events from the <a href="https://github.com/pret/pokeplatinum">pret/pokeplatinum</a> decompilation of the game.</li>' +
      '<li>Base data such as abilities, types, base stats, learnsets, evolutions, catch rates and weights from <a href="https://pokeapi.co/">PokéAPI</a>.</li>' +
      '<li>Sprites from FredericDlugi\'s <a href="https://github.com/FredericDlugi/platinum-renegade-wiki">Platinum Renegade wiki</a>.</li></ul>' +
      ART_LINE + TM_LINE + '.</p>',
    rp: '<p><b>Renegade Platinum mode</b> covers Drayano\'s <i>Pokémon Renegade Platinum</i> v1.3.0. It works without internet.</p>' +
      '<p><b>Data sources</b></p><ul>' +
      '<li>Drayano\'s official Renegade Platinum documentation of special events, trades, honey trees, item places, the Classic version and what changed, from the <a href="https://github.com/zhenga8533-archive/renegade-platinum-wiki">renegade-platinum-wiki archive</a> by zhenga8533.</li>' +
      '<li>The files of Renegade Platinum itself, Complete version, for trainer teams, wild Pokémon with rates and levels, held items, learnsets, TMs, tutors, catch rates, move values and the spots on the item map.</li>' +
      '<li>Pokémon and trainer sprites and move descriptions from FredericDlugi\'s <a href="https://github.com/FredericDlugi/platinum-renegade-wiki">Platinum Renegade wiki</a>.</li>' +
      '<li>Evolution chains and weights from <a href="https://pokeapi.co/">PokéAPI</a>.</li>' +
      '<li>Battle mechanics, move effects and Pokémon Center trainer days from the <a href="https://github.com/pret/pokeplatinum">pret/pokeplatinum</a> decompilation.</li></ul>' +
      ART_LINE + TM_LINE + ' or with Drayano.</p>',
    bw: '<p><b>Black / White mode</b> covers the original <i>Pokémon Black</i> and <i>Pokémon White</i>, English versions. It works without internet.</p>' +
      '<p><b>Data sources</b></p><ul>' +
      '<li>Pokémon, moves, learnsets, wild Pokémon, mass outbreaks, trainers with natures and abilities, items, shops, TMs and the item map from the files of the Black and White cartridges.</li>' +
      '<li>The place of a few trainers from hzla\'s <a href="https://github.com/hzla/Dynamic-Calc">Dynamic Calc</a>.</li>' +
      '<li>English names, tutor moves, gift and trade Pokémon and item texts from <a href="https://pokeapi.co/">PokéAPI</a>.</li>' +
      '<li>Pokémon, trainer and encounter sprites from zhenga8533\'s <a href="https://github.com/zhenga8533/bbvw-wiki">Blaze Black / Volt White wiki</a>, MIT license.</li>' +
      '<li>The battle calculator uses the Black and White damage rules as the <a href="https://github.com/smogon/damage-calc">Smogon damage calculator</a> and <a href="https://github.com/smogon/pokemon-showdown">Pokémon Showdown</a> write them.</li></ul>' +
      ART_LINE + TM_LINE + '.</p>',
    b2w2: '<p><b>Black 2 / White 2 mode</b> covers the original <i>Pokémon Black 2</i> and <i>Pokémon White 2</i>, English versions. It works without internet.</p>' +
      '<p><b>Data sources</b></p><ul>' +
      '<li>Pokémon, moves, learnsets, wild Pokémon, mass outbreaks, Hidden Grottoes, trainers with natures and abilities, trainer sprites, items, shops, TMs, move tutors and the item map from the files of the Black 2 and White 2 cartridges.</li>' +
      '<li>English names, gift and trade Pokémon and item texts from <a href="https://pokeapi.co/">PokéAPI</a>.</li>' +
      '<li>Trainer teams checked against hzla\'s <a href="https://github.com/hzla/Dynamic-Calc">Dynamic Calc</a>.</li>' +
      '<li>Pokémon and encounter sprites from zhenga8533\'s <a href="https://github.com/zhenga8533/bbvw-wiki">Blaze Black / Volt White wiki</a>, MIT license.</li>' +
      '<li>The battle calculator uses the Generation 5 damage rules as the <a href="https://github.com/smogon/damage-calc">Smogon damage calculator</a> and <a href="https://github.com/smogon/pokemon-showdown">Pokémon Showdown</a> write them.</li></ul>' +
      ART_LINE + TM_LINE + '.</p>',
    em: '<p><b>Emerald mode</b> covers the original <i>Pokémon Emerald</i>, English version. It works without internet.</p>' +
      '<p><b>Data sources</b></p><ul>' +
      '<li>Pokémon, moves, learnsets, wild Pokémon, trainers, items, shops, sprites and the item map from the files of the Emerald cartridge.</li>' +
      '<li>The names of places and people, story events, gifts and the battle rules from the <a href="https://github.com/pret/pokeemerald">pret/pokeemerald</a> decompilation of the game.</li>' +
      '<li>Spelling of names and evolution texts from <a href="https://pokeapi.co/">PokéAPI</a>.</li></ul>' +
      ART_LINE + TM_LINE + '.</p>',
    fr: '<p><b>FireRed / LeafGreen mode</b> covers the original <i>Pokémon FireRed</i> and <i>Pokémon LeafGreen</i>, English versions. It works without internet.</p>' +
      '<p><b>Data sources</b></p><ul>' +
      '<li>Pokémon, moves, learnsets, wild Pokémon, trainers, items, shops, sprites and the item map from the files of the FireRed cartridge, revision 1.</li>' +
      '<li>What is different in LeafGreen, the names of places and people, story events, gifts and the battle rules from the <a href="https://github.com/pret/pokefirered">pret/pokefirered</a> decompilation, which covers both versions.</li>' +
      '<li>Spelling of names and evolution texts from <a href="https://pokeapi.co/">PokéAPI</a>.</li></ul>' +
      ART_LINE + TM_LINE + '.</p>',
    bbvw: '<p><b>Blaze Black / Volt White mode</b> covers Drayano\'s <i>Pokémon Blaze Black</i> and <i>Volt White</i>. It follows the full version of the hack, not the “clean” one. It works without internet.</p>' +
      '<p><b>Data sources</b></p><ul>' +
      '<li>The places of items and trainers on the map from the datasets of <a href="https://github.com/pokelitee/rom-wiki">pokelitee/rom-wiki</a>, on map pictures drawn from Black and White.</li>' +
      '<li>Drayano\'s documentation of the hack, with its Pokémon changes, wild Pokémon, item and trade changes and trainer rosters, and the Pokémon, trainer and encounter sprites, from zhenga8533\'s <a href="https://github.com/zhenga8533/bbvw-wiki">Blaze Black / Volt White wiki</a>, MIT license.</li>' +
      '<li>Base stats, types, level-up moves, TMs and every trainer team with natures, abilities, items and moves from hzla\'s <a href="https://github.com/hzla/Dynamic-Calc">Dynamic Calc</a>.</li>' +
      '<li>Maps, events, wild levels and the places of trainers from the Black and White game files in the <a href="https://github.com/squiddonaut/pokeblack">squiddonaut/pokeblack</a> disassembly.</li>' +
      '<li>English names and item texts from <a href="https://pokeapi.co/">PokéAPI</a>.</li>' +
      '<li>The battle calculator uses the Black and White damage rules as the <a href="https://github.com/smogon/damage-calc">Smogon damage calculator</a> and <a href="https://github.com/smogon/pokemon-showdown">Pokémon Showdown</a> write them.</li></ul>' +
      ART_LINE + TM_LINE + ' or with Drayano.</p>',
    hfg: '<p><b>Heartfelt Gold mode</b> covers Trinsic64\'s <i>Pokémon Heartfelt Gold</i> v1.0.15, a ROM hack of HeartGold with Pokémon of all nine generations. It works without internet.</p>' +
      '<p><b>Data sources</b></p><ul>' +
      '<li>Pokémon, forms, moves, learnsets, wild Pokémon, trainers, items, shops, TMs, move tutors, sprites and the item map from the files of Heartfelt Gold itself.</li>' +
      '<li>The names of places and people, story events and gifts from the <a href="https://github.com/pret/pokeheartgold">pret/pokeheartgold</a> decompilation and the scripts of the hack. Everything was compared with Trinsic64\'s <a href="https://github.com/Trinsic64/Heartfelt-Gold">player guide</a>.</li>' +
      '<li>The battle rules from <a href="https://github.com/BluRosie/hg-engine">hg-engine</a>, the engine of the hack, whose authors also collected the sprites of the newer Pokémon. The calculator was tested against the code in the ROM.</li>' +
      '<li>Spelling of names, weights and some texts from <a href="https://github.com/smogon/pokemon-showdown">Pokémon Showdown</a>.</li></ul>' +
      ART_LINE + TM_LINE + ' or with Trinsic64.</p>'
  }[GAME] || (LEG ? aboutLegacy(LEGACY_SRC[GAME]) : WIKI_SRC[GAME] ? aboutWiki(WIKI_SRC[GAME]) : ABOUT_SRC[GAME] ? aboutNew(ABOUT_SRC[GAME]) : ''));
  function menuLink(h, icon, title, sub) {
    return `<a href="${h}">${ICON[icon]}<span class="t">${esc(title)}<small>${esc(sub)}</small></span>${ICON.chev}</a>`;
  }
  function renderMoreRoot() {
    const seg = (k, opts, cls) => `<div class="seg${cls ? ' ' + cls : ''}" data-set="${k}">${opts.map(o => `<button type="button" data-v="${o[0]}" class="${settings[k] === o[0] ? 'on' : ''}">${o[1]}</button>`).join('')}</div>`;
    views.more.innerHTML =
      '<div class="group-h">Game</div><div class="card">' +
      `<button type="button" class="gnow" data-games="1">${gameIcon(GAME)}<span class="gl-t">${esc(gameName(GAME))}<small>${esc(GI.sub)}</small></span><b>Change</b></button>` +
      (RP ? `<div class="setting"><div class="lbl">Renegade Platinum version</div>${seg('ver', [['complete', 'Complete'], ['classic', 'Classic']])}` +
        '<div class="help">Renegade Platinum comes as two patches. <b>Complete</b> is the standard one. <b>Classic</b> leaves out the base stat changes and the new type changes. Wild Pokémon, items and events are the same in both.</div></div>' : '') +
      (BASE ? `<div class="setting"><div class="lbl">Changes from ${esc(BASE_SHORT)} on Pokémon pages</div>${seg('chg', [['btn', 'On a button'], ['always', 'Always shown']])}` +
        `<div class="help">Pokémon pages show the ${esc(GAME_NAME)} data. The “Compare with ${esc(BASE_SHORT)}” button shows what ${BY === 'Drayano' ? BY : 'the hack'} changed.</div></div>` : '') +
      (VERSIONS.length ? `<div class="setting"><div class="lbl">Your version</div>${seg('side', [['', 'Both']].concat(VERSIONS.map(v => [v[0], esc(v[1])])))}` +
        '<div class="help">' + SIDE_TEXT + ' depend on the version. Pick yours to hide what only the other version has.</div></div>' : '') +
      (PICK_STARTER || HEROES.length ? `<div class="setting"><div class="lbl">Your starter</div>${seg('starter', STARTERS.map(x => [x[0], x[2]]))}` +
      (HEROES.length ? `<div class="lbl sp">You play as</div>${seg('hero', HEROES)}` : '') +
      `<div class="help">${B2 ? 'Trainers uses this to show Hugh’s teams in your game.' : GEN5 ? 'Trainers uses this to show the teams of Cheren, Bianca and the first Gym Leader in your game.' : GEN3 || GB || HG ? 'Trainers uses this to show the teams of your rival in your game.' : `Trainers uses this to show the teams ${DP ? 'Barry uses' : 'Barry, Dawn and Lucas use'} in your game.`}</div></div>` : '') +
      `<div class="setting"><div class="lbl">Theme</div>${seg('theme', [['auto', 'System'], ['light', 'Light'], ['dark', 'Dark']])}</div>` +
      '</div>' +
      '<div class="group-h">Runs</div><div class="card menu">' +
      menuLink('#/more/backup', 'download', 'Backup', 'Export or import your runs, to move them between the app and the website') +
      '</div>' +
      '<div class="group-h">Guides</div><div class="card menu">' +
      menuLink('#/more/events', 'gift', 'Gifts & events', 'Gift Pokémon, legendaries, trades') +
      menuLink('#/more/items', 'bag', 'Item locations', GEN1 ? 'Evolution stones' : PT || TABLES && !GEN5 ? 'Evolution items, held items and more' : 'Evolution stones, held items and more') +
      menuLink('#/more/tms', 'disc', 'TMs & HMs', 'Where to get every TM and HM') +
      (ORIG ? menuLink('#/more/hack', 'swap', 'Hack changes', SPLIT ? 'What this hack changed itself, without the changes of newer generations' : 'Everything this hack changed') : '') +
      menuLink('#/more/notes', 'info', 'Game notes', NOTES_LINE) +
      '</div>' +
      '<div class="group-h">Your progress</div><div class="card"><div class="setting">' +
      `<div class="lbl">${caught.size} of ${MON.length} caught</div><div class="progress"><i style="width:${(caught.size / MON.length * 100).toFixed(1)}%"></i></div>` +
      '<div class="help">Tap “Mark as caught” on a Pokémon’s page. The Pokédex filter can then show only the ones you still need.</div>' +
      (caught.size ? '<button type="button" class="btn small" id="reset-caught">Clear caught list</button>' : '') +
      '</div></div>' +
      `<div class="group-h">About</div><div class="card"><div class="prose">${ABOUT}</div></div>` +
      `<div class="version">${esc(DATA_LINE)} · app version ${APP_VERSION}</div>`;
  }
  function onMoreClick(ev) {
    const b = ev.target.closest('[data-set] button');
    if (b) {
      const k = b.parentNode.getAttribute('data-set'), v = b.getAttribute('data-v');
      if (settings[k] === v) return;
      if (k === 'side') { setSide(v); return; }
      settings[k] = v;
      saveSettings();
      if (k === 'theme') applyTheme();
      if (k === 'ver') { rendered.dex = false; rendered.boss = false; toast(`Showing ${v === 'classic' ? 'Classic' : 'Complete'} version data`); }
      if (k === 'starter' || k === 'hero') rendered.boss = false;
      renderMoreRoot();
      updateBar(parse(cur().h));
      return;
    }
    if (ev.target.closest('#reset-caught')) {
      openSheet(() => `<h3>Clear caught list?</h3><div class="prose"><p>This removes the “caught” mark from all ${caught.size} Pokémon in ${GAME_NAME}.</p></div>` +
        '<div class="actions"><button type="button" class="btn" data-act="no">Cancel</button><button type="button" class="btn primary" data-act="yes">Clear</button></div>',
      e2 => {
        const a = e2.target.closest('[data-act]');
        if (!a) return;
        if (a.getAttribute('data-act') === 'yes') {
          caught.clear(); saveCaught();
          rendered.dex = false; rendered.loc = false;
          renderMoreRoot();
          toast('Caught list cleared');
        }
        closeSheet();
      });
    }
  }

  // ---------------------------------------------------------------- backup: move runs between the app and the website
  function backupText() {
    const c = {};
    GAMES.order.forEach(g => { const a = g === GAME ? Array.from(caught) : store.get(gkOf(g, 'caught'), null); if (Array.isArray(a) && a.length) c[g] = a; });
    return JSON.stringify({ app: 'rpdex', v: 1, date: new Date().toISOString(), active: hasRun() ? RUN.id : '', runs: runs, caught: c });
  }
  function renderBackup() {
    const nm = runs.reduce((n, r) => n + r.team.length + r.box.length + r.dead.length, 0);
    return '<div class="card"><h2>Export</h2><div class="prose"><p>' +
      `All your runs (${runs.length}, with ${nm} Pokémon) and caught lists, as text. On the other device open More → Backup and import it there.</p></div>` +
      `<div class="bk"><textarea id="bk-out" readonly rows="4">${esc(backupText())}</textarea><div class="ed-row">` +
      `<button type="button" class="btn" data-bk="copy">${ICON.dex}<span>Copy</span></button>` +
      (ANDROID ? '' : `<button type="button" class="btn" data-bk="dl">${ICON.download}<span>Download file</span></button>`) + '</div></div></div>' +
      '<div class="card"><h2>Import</h2><div class="prose"><p>Paste a backup or open a backup file. Its runs are added here; a run that is already here is replaced if the backup has the newer copy. Caught lists are merged.</p></div>' +
      '<div class="bk"><textarea id="bk-in" rows="4" placeholder="Paste the backup text here" spellcheck="false"></textarea>' +
      '<input type="file" id="bk-file" accept=".json,.txt,application/json,text/plain" hidden>' +
      `<div class="ed-row"><button type="button" class="btn" data-bk="file">${ICON.upload}<span>Open file</span></button>` +
      `<button type="button" class="btn primary" data-bk="import">${ICON.download}<span>Import</span></button></div></div></div>`;
  }
  function copyText(text, ta, msg) {
    const done = () => toast(msg || 'Copied. Paste it on the other device.');
    const fallback = () => {
      try { ta.focus(); ta.select(); ta.setSelectionRange(0, text.length); if (document.execCommand('copy')) { done(); return; } } catch (e) { /* ignore */ }
      toast('Select the text and copy it');
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
      else fallback();
    } catch (e) { fallback(); }
  }
  function importBackup(text) {
    let d = null;
    try { d = JSON.parse(String(text || '').trim()); } catch (e) { d = null; }
    if (!d || d.app !== 'rpdex' || !Array.isArray(d.runs)) { toast('That is not a backup of this app'); return; }
    let added = 0, updated = 0;
    d.runs.map(looseRun).filter(r => r && !emptyRun(r)).forEach(r => {
      const i = runs.map(x => x.id).indexOf(r.id);
      if (i < 0) { runs.push(r); added++; } else if (r.used > runs[i].used) { runs[i] = r; updated++; }
    });
    if (d.caught && typeof d.caught === 'object') {
      Object.keys(d.caught).forEach(g => {
        if (!GAMES[g] || !Array.isArray(d.caught[g])) return;
        const ids = d.caught[g].filter(n => typeof n === 'number');
        if (g === GAME) { ids.forEach(n => caught.add(n)); saveCaught(); }
        else store.set(gkOf(g, 'caught'), uniq((store.get(gkOf(g, 'caught'), []) || []).concat(ids)));
      });
    }
    // Without a run of its own, the app goes on with the one that was active in the backup
    const act = runs.filter(r => r.id === d.active)[0], none = emptyRun(RUN);
    const msg = `Backup imported: ${added} new run${added === 1 ? '' : 's'}, ${updated} updated`;
    store.set('runs', runs);
    if (none && act) { store.set('activeRun', act.id); switchTo(act.game, { run: act, hash: ROOTS.team, flash: msg }); } else switchTo(GAME, { flash: msg });
  }
  function onBackupClick(ev) {
    const b = ev.target.closest('[data-bk]');
    if (!b) return false;
    const k = b.getAttribute('data-bk');
    if (k === 'copy') { const ta = $('#bk-out'); copyText(ta.value, ta); }
    else if (k === 'dl') {
      try {
        const url = URL.createObjectURL(new Blob([backupText()], { type: 'application/json' }));
        const a = document.createElement('a');
        a.href = url; a.download = `pokedex-runs-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      } catch (e) { toast('Download not possible here. Use Copy instead.'); }
    } else if (k === 'file') {
      const f = $('#bk-file');
      f.onchange = () => {
        const file = f.files && f.files[0];
        if (!file) return;
        const rd = new FileReader();
        rd.onload = () => { $('#bk-in').value = String(rd.result || ''); importBackup(rd.result); };
        rd.readAsText(file);
      };
      f.click();
    } else if (k === 'import') {
      const v = $('#bk-in').value;
      if (!v.trim()) { toast('Paste a backup first'); return true; }
      importBackup(v);
    }
    return true;
  }

  // ---------------------------------------------------------------- Pokémon page
  function mrow(icon, label, lvl, val) {
    return `<div class="where-m">${icon}<span class="ml">${label}${lvl ? `<small>${lvl}</small>` : ''}</span><span class="mv">${val}</span></div>`;
  }
  const encMi = m => { const i = encIcon(m); return i.indexOf('<span') === 0 ? i : `<span class="mi">${i}</span>`; };
  // Games with times of day: one row per method and version, with the rate at each time
  function timeRows(ar) {
    const rows = {}, now = zNow(), vr = v => (v ? VERSIONS.map(x => x[0]).indexOf(v) + 1 : 0);
    Object.keys(ar.r).forEach(k => {
      const x = rateKey(k), lv = ar.lv[k], c = ar.c[k] || '', id = [x.m, x.v, c].join('|');
      const o = rows[id] = rows[id] || { m: x.m, v: x.v, c: c, r: [0, 0, 0], lv: null, on: {} };
      TIMES.forEach((z, i) => { if (!x.z || x.z.indexOf(z) >= 0) { o.r[i] += ar.r[k]; o.on[z] = 1; } });
      if (lv) o.lv = o.lv ? [Math.min(o.lv[0], lv[0]), Math.max(o.lv[1], lv[1])] : lv.slice();
    });
    // The same in both versions: one row
    Object.keys(rows).forEach(k => {
      const o = rows[k];
      if (!o || !o.v || o.v !== VERSIONS[0][0]) return;
      const k2 = [o.m, VERSIONS[1][0], o.c].join('|'), t = rows[k2], tag = x => JSON.stringify([x.r, x.lv, x.on]);
      if (t && tag(t) === tag(o)) { o.v = ''; delete rows[k2]; }
    });
    return Object.keys(rows).map(k => rows[k]).sort((a, b) => methodRank(a.m) - methodRank(b.m) || vr(a.v) - vr(b.v)).map(o => {
      const M = METHOD[o.m] || [o.m], on = TIMES.filter(z => o.on[z]), w = o.r, none = !sum(w);
      const val = none ? (o.c ? '' : '<span class="muted">daily</span>')
        : w[0] === w[1] && w[1] === w[2] ? `<b>${w[0]}%</b>`
          : `<span class="rates">${TIMES.map((z, i) => `<span class="${w[i] ? '' : 'off'}${z === now && w[i] ? ' now' : ''}" title="${zName(z)}">${EMOJI[TIME[z]]}&nbsp;${w[i] ? w[i] + '%' : '–'}</span>`).join('')}</span>`;
      const sub = [lvText(o.lv), o.c, none && on.length < 3 ? on.map(zName).join(', ') : ''].filter(Boolean).join(' · ');
      return mrow(encMi(o.m), esc(M[0]) + (o.v && !settings.side ? ' ' + verTag(o.v) : ''), esc(sub), val);
    }).join('');
  }
  // Gen 3 and 5: one row per method, version and seasons
  function tableRows(ar) {
    if (TIMED) return timeRows(ar);
    const own = ar.lv || {}, now = zNow();
    // Seasons with the same rate and levels make one row (Deerling: a table per season, one look each)
    const rows = [];
    Object.keys(ar.r).forEach(k => {
      const x = rateKey(k), lv = own[k] || null, r = ar.r[k];
      const same = rows.filter(o => o.m === x.m && o.v === x.v && o.r === r && String(o.lv) === String(lv))[0];
      if (same) same.z = same.z && x.z ? uniq(same.z.concat(x.z)) : null;
      else rows.push({ m: x.m, v: x.v, z: x.z ? x.z.slice() : null, r: r, lv: lv });
    });
    rows.forEach(o => { if (o.z) o.z = o.z.length >= ZS.length ? null : ZS.filter(z => o.z.indexOf(z) >= 0); });
    const vr = v => (v ? VERSIONS.map(x => x[0]).indexOf(v) + 1 : 0);
    return rows.sort((a, b) => methodRank(a.m) - methodRank(b.m) || vr(a.v) - vr(b.v)).map(o => {
      const M = METHOD[o.m] || [o.m, 'grass', ''];
      const sub = [lvText(o.lv), zText(o.z)].filter(Boolean).join(' · ');
      const isNow = !!(o.z && o.z.indexOf(now) >= 0);
      return mrow(encMi(o.m), esc(M[0]) + (o.v && !settings.side ? ' ' + verTag(o.v) : ''), esc(sub),
        `<b>${o.r}%</b>${isNow ? ' <span class="badge b-now">Now</span>' : ''}`);
    }).join('');
  }
  function methodRows(ar) {
    if (TABLES) return tableRows(ar);
    const r = ar.r, lv = ar.a.lv || {}, own = ar.lv || {};
    const L = (k, fallback) => lvText(own[k] || fallback);
    let h = '';
    const w = WALK.map(m => r[m] || 0);
    if (w[0] || w[1] || w[2]) {
      const now = nowPeriod();
      const same = w[0] === w[1] && w[1] === w[2];
      const val = same ? `<b>${w[0]}%</b> <span class="muted">all day</span>`
        : `<span class="rates">${WALK.map((m, i) => `<span class="${w[i] ? '' : 'off'}${m === now && w[i] ? ' now' : ''}" title="${PERIOD[m]}">${EMOJI[m]}&nbsp;${w[i] ? w[i] + '%' : '–'}</span>`).join('')}</span>`;
      h += mrow(`<span class="mi grass">${ICON.grass}</span>`, 'Walking', L('walk', lv.walk), val);
    }
    if (r.swarm) h += mrow('<span class="mi kind">📺</span>', 'Swarm', L('swarm', lv.walk), `<b>${r.swarm}%</b>`);
    if (r.radar) h += mrow(itemIcon('poke-radar'), 'Poké Radar', L('radar', lv.walk), `<b>${r.radar}%</b>`);
    DUAL.forEach(m => { if (r[m]) h += mrow(GBA_ICON, 'Dual-slot: ' + DUAL_NAME[m], L(m, lv.walk), `<b>${r[m]}%</b>`); });
    Object.keys(DAILY).forEach(m => { if (r[m] != null) h += mrow('<span class="mi kind">📅</span>', DAILY[m][0], L(m, lv.walk), '<span class="muted">daily</span>'); });
    if (r.honey) h += mrow(itemIcon('honey'), 'Honey Tree', L('honey', lv.honey), `<b>${r.honey}%</b>`);
    if (r.surf) h += mrow(`<span class="mi surf">${ICON.surf}</span>`, 'Surfing', L('surf', lv.surf), `<b>${r.surf}%</b>`);
    RODS.forEach(m => { if (r[m]) h += mrow(itemIcon(m + '-rod'), ROD_NAME[m], L(m, lv[m] || lv.rods || ROD_LV[m]), `<b>${r[m]}%</b>`); });
    return h;
  }
  function specialRow(s) {
    const k = KIND[s.kind] || KIND.gift;
    let val = '';
    if (s.kind === 'trade') val = s.give ? `for your ${monLink(s.give)}` : 'by trade';
    else if (s.kind === 'egg') val = 'random';
    else if (s.mons.length > 1) val = `1 of ${s.mons.length}`;
    const sub = [s.level ? 'Lv. ' + s.level : '', s.spot || ''].filter(Boolean).map(esc).join(' · ');
    const notes = s.notes || [];
    return `<div class="where-sp">${mrow(`<span class="mi kind">${ICON[k.icon]}</span>`, k.label + (s.v && !settings.side ? ' ' + verTag(s.v) : ''), sub, val)}` +
      (notes.length ? `<details><summary>${s.kind === 'trade' ? 'Trade details' : 'How to get it'}</summary><ul>${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul></details>` : '') +
      '</div>';
  }
  // The form whose evolutions and places count (only Heartfelt Gold keeps them apart)
  const pageKey = (p, fi) => (HFG && fi ? p.forms[fi].key : '');
  function evoOnlyHtml(p, fi) {
    const steps = [];
    let id = p.id, key = pageKey(p, fi), guard = 0;
    while (evoTo(id, key).length && guard++ < 4) {
      const e = evoTo(id, key)[0];
      steps.unshift(e);
      id = e.from; key = e.ff || '';
      if (findOf(mon(id), formIdx(mon(id), key)).length) break;
    }
    if (!steps.length) return '<div class="evo-hint">Not obtainable in this game.</div>';
    let h = '<div class="evo-hint"><p>Not found in the wild. Get it by evolution:</p><ul>';
    steps.forEach(e => { h += `<li>${evoLink(e, 0)} → ${evoLink(e, 1)}: ${esc(e.methods.join(' or '))}</li>`; });
    h += '</ul>';
    const ri = formIdx(mon(id), key), rf = findOf(mon(id), ri);
    if (rf.length) {
      h += `<p>${monLink(id, ri)} is found at ${rf.slice(0, 4).map(x => locLink(x.loc)).join(', ')}` +
        (rf.length > 4 ? ` and ${rf.length - 4} more place${rf.length - 4 === 1 ? '' : 's'}` : '') + '.</p>';
    } else if (HFG) h += `<p>${monLink(id, ri)} cannot be found in this game either, so you cannot get this one.</p>`;
    return h + '</div>';
  }
  // How a Pokémon gets a form that is not met as such: a Mega Stone, a nectar, a battle ({item}: f.item)
  const howHtml = f => `<div class="where-how">${ICON.swap}<div>${esc(f.how).replace('{item}', f.item ? itemLink(f.item) : '')}${f.item ? itemsWhere({ methods: [f.item] }) : ''}</div></div>`;
  function whereHtml(p, fi) {
    const f = findOf(p, fi), fm = HFG && p.forms ? p.forms[fi] : null, key = pageKey(p, fi);
    let h = fm && fm.how ? howHtml(fm) : '';
    f.forEach(e => {
      const many = e.loc.areas.length > 1;
      let rows = '';
      e.areas.forEach(ar => {
        if (many && ar.a.name) rows += `<div class="where-area">${esc(ar.a.name)}</div>`;
        rows += methodRows(ar);
      });
      e.sp.forEach(s => { rows += specialRow(s); });
      h += `<div class="where"><a class="where-loc" href="#/loc/${e.loc.id}"><span class="ln">${esc(e.loc.name)}</span>${ICON.chev}</a>${rows}</div>`;
    });
    const pre = evoTo(p.id, key)[0];
    if (!f.length) h += fm && fm.how && !pre ? '' : evoOnlyHtml(p, fi);
    else if (pre) h += `<div class="where-foot">You can also evolve ${evoLink(pre, 0)} (${esc(pre.methods.join(' or '))}).</div>`;
    // Heartfelt Gold: where the other forms are
    const other = HFG && p.forms ? p.forms.map((x, i) => i).filter(i => i !== fi && findOf(p, i).length) : [];
    if (other.length) h += `<div class="where-foot">Other forms you can find: ${other.map(i => `${monLink(p.id, i)} in ${findOf(p, i).length} place${findOf(p, i).length === 1 ? '' : 's'}`).join(', ')}.</div>`;
    return h;
  }
  function itemsWhere(e) {
    const txt = e.methods.join(' ');
    const found = [];
    ITEM_NAMES.forEach(n => { if (txt.indexOf(n) >= 0 && !found.some(f => f.indexOf(n) >= 0)) found.push(n); });
    return found.map(n => `<details class="iw"><summary>Where to find ${esc(n)}</summary><div>${esc(D.items[n])} <button type="button" class="ab-link" data-item="${esc(n)}">What it does</button></div></details>`).join('');
  }
  function evoHtml(p, fi) {
    let root = p.id, key = pageKey(p, fi), g = 0;
    // A form that has no evolutions of its own, such as a Mega Evolution: those of the first form
    if (key && !evoTo(root, key).length && !evoFrom(root, key).length) key = '';
    const mine = key;
    while (evoTo(root, key).length && g++ < 4) { const e = evoTo(root, key)[0]; root = e.from; key = e.ff || ''; }
    if (!evoFrom(root, key).length) return '';
    const node = (id, k, depth) => {
      const m = mon(id), i = formIdx(m, k), kids = depth < 4 ? evoFrom(id, k) : [];
      let h = `<a class="evo-node${id === p.id && k === mine ? ' cur' : ''}" href="${dexHref(id, k)}"><img class="px" loading="lazy" src="${spr(id, k)}" alt="">` +
        `<span class="en">${esc(formTitle(m, i))}${caught.has(id) ? `<span class="got-dot" title="Caught">${ICON.check}</span>` : ''}</span>` +
        `<span class="types">${look(m, i).types.map(t => typePill(t, true)).join('')}</span></a>`;
      if (kids.length) {
        h += '<div class="evo-kids">' + kids.map(e =>
          `<div class="evo-m"><span class="arrow">↳</span><span>${esc(e.methods.join(' or '))}</span>` +
          (e.rp && !ORIG ? `<span class="badge b-rp" title="Changed in ${esc(GAME_NAME)}">${esc(HACK_TAG)} change</span>` : '') +
          (evoOrig(e)[0] === 'H' ? `${origTag('H')}<small class="evo-off">${OFFIC}: ${esc(evoOrig(e)[1].join(' or '))}</small>` : '') +
          itemsWhere(e) + '</div>' + node(e.to, e.tf || '', depth + 1)).join('') + '</div>';
      }
      return h;
    };
    return `<div class="evo">${node(root, key, 0)}</div>`;
  }
  function statsHtml(stats) {
    const total = sum(STAT_IDX.map(k => stats[k]));
    return '<div class="stats">' + perStat(i => { const s = stats[i]; return (
      `<div class="stat"><span class="sl">${STAT_NAMES[i]}</span><span class="sv">${s}</span><span class="sb"><i style="width:${Math.min(100, s / 1.8).toFixed(1)}%;background:${statColor(s)}"></i></span></div>`); }) +
      `<div class="stat total"><span class="sl">Total</span><span class="sv">${total}</span><span class="sb"></span></div></div>`;
  }
  function defensesHtml(types, abilities, ha) {
    const mult = {};
    TYPES.forEach(a => { let m = 1; types.forEach(d => { m *= CHART[a][d]; }); mult[a] = m; });
    const notes = [];
    const fx = abilities.filter(a => AB_FX[a]);
    if (fx.length && abilities.length === 1) {
      const f = AB_FX[abilities[0]];
      if (f.wg) TYPES.forEach(a => { if (mult[a] < 2) mult[a] = 0; });
      else Object.keys(f.m).forEach(t => { mult[t] *= f.m[t]; });
      notes.push(`${abilities[0]}: ${f.text} (already counted above).`);
    } else {
      fx.forEach(a => notes.push(`With ${a}: ${AB_FX[a].text}.`));
    }
    if (ha && AB_FX[ha] && abilities.indexOf(ha) < 0) notes.push(`With the hidden ability ${ha}: ${AB_FX[ha].text}.`);
    const LABEL = { 8: '×8', 4: '×4', 2.5: '×2.5', 2: '×2', 1.25: '×1.25', 0.625: '×⅝', 0.5: '×½', 0.25: '×¼', 0.125: '×⅛', 0: '×0' };
    const vals = uniq(TYPES.map(t => mult[t]).filter(v => v !== 1)).sort((a, b) => b - a);
    let h = '<div class="mu">';
    vals.forEach(v => {
      const cls = v > 1 ? 'weak' : (v === 0 ? 'immune' : 'resist');
      h += `<div class="mu-row"><span class="ml ${cls}">${LABEL[v] || '×' + v}</span><span class="types">${TYPES.filter(t => mult[t] === v).map(t => typePill(t, true)).join('')}</span></div>`;
    });
    h += '</div>';
    h += '<div class="mini-note">×2 / ×4: takes extra damage. ×½ / ×¼: resists. ×0: immune.' + (notes.length ? '<br>' + notes.map(esc).join('<br>') : '') + '</div>';
    return h;
  }
  function movesCard(p, lk, e) {
    const tab = GB && e.mtab === 'tu' && !lk.tutor.length ? 'lv' : e.mtab || 'lv';
    const from = lvOrig(p, lk.form && p.forms ? p.forms.indexOf(lk.form) : 0);
    const lv = lk.levelup.map((x, i) => [x[0] === 0 ? 'Evo' : String(x[0]), x[1], '', from[i] === 'H']);
    const tm = lk.tm.slice().sort((a, b) => tmKey(a[0]) - tmKey(b[0])).map(x => {
      const t = D.tms[x[0]];
      return [x[0], x[1], t ? `<div class="tmwhere">${x[0]}: ${esc(t.where || 'the place is not known')}${t.how ? ' · ' + esc(t.how) : ''}</div>` : ''];
    });
    const tu = lk.tutor.map(mi => ['', mi, '']);
    const rows = list => list.map(x => {
      const m = MOVES[x[1]];
      return `<tr class="mrow"><td>${esc(x[0])}</td><td><span class="mn">${esc(m[0])}${x[3] ? ' ' + origTag('H') : ''}</span><span class="mt">${typePill(m[1], true)}<span class="cat cat-${m[2]}">${CAT[m[2]] || m[2]}</span></span></td>` +
        [['power', 3], ['acc', 4], ['pp', 5]].map(f => `<td${ownValue(x[1], f[0]) ? ' class="hv" title="Changed by the hack"' : ''}>${m[f[1]] == null ? '—' : m[f[1]]}</td>`).join('') + '</tr>' +
        `<tr class="mdesc" hidden><td colspan="5">${esc(m[6] || '')}${x[2]}${moveHist(x[1])}</td></tr>`;
    }).join('');
    const tbl = (id, first, list) => `<table class="moves" data-mt="${id}"${tab === id ? '' : ' hidden'}><thead><tr><th>${first}</th><th>Move</th><th>Pow</th><th>Acc</th><th>PP</th></tr></thead><tbody>` +
      (list.length ? rows(list) : '<tr><td colspan="5" class="none">None</td></tr>') + '</tbody></table>';
    return '<div class="card" id="moves"><h2>Moves</h2><div class="seg mtabs">' +
      [['lv', 'Level-up', lv.length], ['tm', 'TM / HM', tm.length], ['tu', 'Tutor', tu.length]].filter(t => t[0] !== 'tu' || !GB || tu.length).map(t =>
        `<button type="button" data-mtab="${t[0]}" class="${tab === t[0] ? 'on' : ''}">${t[1]} <small>${t[2]}</small></button>`).join('') +
      '</div>' + tbl('lv', 'Lv.', lv) + tbl('tm', 'TM', tm) + tbl('tu', '', tu) +
      '<div class="mini-note">Tap a move to see what it does.</div></div>';
  }
  // What the hack changed (Renegade Platinum, Blaze Black / Volt White), from Drayano's Pokémon Changes document.
  // p.rp entries: [kind, version ('' = both), form key ('' = all forms), old, new]; level-up moves add
  // [.., level, move, star] where star 0 means the base game could already learn that move
  const VER_NAME = { complete: 'Complete', classic: 'Classic' };
  const CHG_KINDS = { type: ['type', 'gtype'], stats: ['stats', 'gstats'], ab: ['ab'], evo: ['evo'], moves: ['lv', 'tm', 'tutor'] };
  const CHG_NAME = {
    type: 'type', gtype: 'type', ab: 'abilities', stats: 'base stats', gstats: 'base stats', evo: 'evolution', lv: 'level-up moves',
    tm: 'TM moves', tutor: 'tutor moves', catch: 'catch rate', gender: 'gender ratio', happy: 'friendship', evs: 'EV yield', exp: 'base experience', held: 'held item', note: 'notes'
  };
  const OTHER_CHG = [['catch', 'Catch rate'], ['gender', 'Gender'], ['happy', 'Base friendship'], ['evs', 'EV yield'], ['exp', 'Base experience'], ['held', 'Held item']];
  function rpEntries(p, fkey, ver) {
    const v = ver || settings.ver;
    return (p.rp || []).filter(e => (!e[1] || e[1] === v) && (fkey == null || !e[2] || e[2] === fkey) &&
      !(e[0] === 'ab' && uniq(e[3]).join() === uniq(e[4]).join()));
  }
  // Was this form in the original game? Heartfelt Gold adds 532 Pokémon and many forms to HeartGold
  const inBase = (p, fi) => !D.old || (p.id <= D.old && (!fi || !!((window.BASEMV || {})[GAME] || {})[p.id + ':' + p.forms[fi].key]));
  const rpChanged = (p, k) => rpEntries(p).some(e => (k === 'any' ? e[0] !== 'note' : CHG_KINDS[k].indexOf(e[0]) >= 0));
  function statDiff(o, n) {
    const d = (a, b) => `<span class="${b > a ? 'up' : 'down'}">${b > a ? '+' : '−'}${Math.abs(b - a)}</span>`;
    let h = '';
    o.forEach((x, i) => { if (x !== n[i]) h += `<span class="sd"><span class="sk">${STAT_SHORT[i]}</span>${x} → <b>${n[i]}</b> ${d(x, n[i])}</span>`; });
    const to = sum(o), tn = sum(n);
    if (to !== tn) h += `<span class="sd tot"><span class="sk">Total</span>${to} → <b>${tn}</b> ${d(to, tn)}</span>`;
    return `<div class="sds">${h}</div>`;
  }
  const typesDiff = (o, n) => `<span class="types">${o.map(t => typePill(t, true)).join('')}</span><span class="arr">→</span><span class="types">${n.map(t => typePill(t, true)).join('')}</span>`;
  function abDiff(o, n) {
    const oo = uniq(o), nn = uniq(n);
    const fmt = (list, other, cls) => list.map(a => `<button type="button" class="ab-link${other.indexOf(a) < 0 ? ' ' + cls : ''}" data-ability="${esc(a)}">${esc(a)}</button>`).join('<span class="sl">/</span>');
    return `<span class="abs">${fmt(oo, nn, 'gone')}</span><span class="arr">→</span><span class="abs">${fmt(nn, oo, 'added')}</span>`;
  }
  // The level-up moves in the order the hack teaches them, next to the level in the original game (base_moves.js).
  // Returns null when nothing changed. A move that is listed twice is paired with the nearest listing of the original.
  function levelupDiff(p, fi) {
    const all = (window.BASEMV || {})[GAME] || {}, b = all[p.forms ? `${p.id}:${p.forms[fi].key}` : p.id] || (fi ? null : all[p.id]);
    if (!b) return null;
    const now = look(p, fi).levelup.map((x, i) => ({ lv: x[0], m: x[1], was: null, o: lvOrig(p, fi)[i] })).sort((x, y) => x.lv - y.lv);
    const left = b.l.map(x => ({ lv: x[0], m: x[1] }));
    const pair = same => now.forEach(r => {
      if (r.was) return;
      const c = left.filter(x => x.m === r.m && (!same || x.lv === r.lv)).sort((x, y) => Math.abs(x.lv - r.lv) - Math.abs(y.lv - r.lv))[0];
      if (c) { r.was = [c.lv]; left.splice(left.indexOf(c), 1); }
    });
    pair(true); pair(false);
    // the original teaches the move once more: show those levels in the same row
    const gone = left.filter(x => {
      const r = now.find(n => n.m === x.m && n.was);
      if (r) r.was.push(x.lv);
      return !r;
    });
    now.forEach(r => {
      r.kind = r.was ? (r.was.indexOf(r.lv) >= 0 ? (r.was.length > 1 ? 'less' : 'same') : 'moved') : b.l.some(x => x[1] === r.m) ? 'more' : 'new';
      r.via = b.v && b.v[r.m];
      if (r.was) r.was.sort((x, y) => x - y);
    });
    return { now: now, gone: gone };
  }
  function levelupHtml(d) {
    const L = n => (n ? 'Lv. ' + n : 'Evo');
    const n = k => d.now.filter(r => r.kind === k).length;
    const sum = [[n('new'), 'new'], [n('moved'), 'at another level'], [d.gone.length, 'gone']].filter(x => x[0]).map(x => x.join(' ')).join(' · ');
    const tag = r => {
      if (r.kind === 'new') return '<i class="lt new">New</i>';
      if (r.kind === 'more') return '<i class="lt new">Once more</i>';
      if (r.kind !== 'moved' || r.was.length > 1 || !r.lv || !r.was[0]) return '';
      const k = r.was[0] - r.lv;
      return `<i class="lt ${k > 0 ? 'up' : 'down'}">${Math.abs(k)} ${k > 0 ? 'earlier' : 'later'}</i>`;
    };
    const was = r => (r.was ? r.was.map((x, i) => (i ? (x || 'Evo') : L(x))).join(', ') : r.via ? (r.via === 'tutor' ? 'Tutor' : r.via) : '—');
    return (sum ? `<div class="lvd-sum">${sum}${SPLIT && !HFG && d.now.some(r => r.kind !== 'same' && r.kind !== 'less' && r.o > GENNOW && r.o < 'H') ? `<br>A tag like “Gen ${Math.min(7, ORIG.last)}” means that this generation has the move at this level too.` : ''}</div>` : '') +
      `<div class="lvd"><div class="lvd-r lvd-h"><span>Now</span><span>Move</span><span>${esc(BASE_SHORT)}</span></div>` +
      d.now.map(r => `<button type="button" class="lvd-r k-${r.kind}" data-move="${r.m}"><span>${L(r.lv)}</span><span class="lvd-m" style="--tc:${TC[MOVES[r.m][1]] || '#888'}">${esc(MOVES[r.m][0])}</span><span>${was(r)}${tag(r)}${r.kind !== 'same' && r.kind !== 'less' && r.o && r.o !== String(GI.gen) && (HFG || r.o > GENNOW && r.o < 'H') ? ' ' + origTag(r.o) : ''}</span></button>`).join('') + '</div>' +
      (d.gone.length ? `<div class="lvd-gone"><div class="lvd-sum">No longer learned by level</div><div class="mvcs">${d.gone.map(x => moveChip(x.m, { pre: L(x.lv) })).join('')}</div></div>` : '');
  }
  // ---- Hacks: which changes are their own, and which come from official games that were out before (origin_*.js, tools/build_origin.py)
  // Heartfelt Gold is compared with every official game. Renegade Platinum has an origin for every entry of its list of changes
  // (ORIG.entries), so have Redux and Sacred Gold, up to the newest games of their time (ORIG.last). In the others every change is their own (ORIG.all)
  // An origin is the generation that had it first, 'C' for Pokémon Champions, 'N' for a newer game, 'H' for none: only this hack
  const GENNOW = String(GI.gen), NEWGEN = SPLIT && !HFG ? (ORIG.last > GI.gen + 1 ? `Generation ${GI.gen + 1} to ${ORIG.last}` : `Generation ${ORIG.last}`) : '';
  const origName = o => (o === 'H' ? 'Hack' : o === 'C' ? 'Champions' : o === 'N' ? 'Newer games' : 'Gen ' + o);
  const origTag = o => `<span class="tag ${o === 'H' ? 'tag-hack' : 'tag-new'}">${origName(o)}</span>`;
  const origOf = (p, fi) => (ORIG && ORIG.mon[fi > 0 ? p.id + ':' + p.forms[fi].key : p.id]) || {};
  const lvOrig = (p, fi) => (fi > 0 && p.forms[fi].levelup ? origOf(p, fi) : origOf(p, 0)).lv || '';
  const evoOrig = e => (ORIG && ORIG.evo[`${e.from}${e.ff ? ':' + e.ff : ''}>${e.to}${e.tf ? ':' + e.tf : ''}`]) || [];
  const entOrig = (p, o, e) => (ORIG.entries ? (origOf(p, 0).rp || '')[p.rp.indexOf(e)] : (o.rp || {})[e[0]]) || '';
  const evoOfEntry = (p, key, e) => evoFrom(p.id, key).filter(x => String(e[4]).indexOf(`Evolves into ${mon(x.to).name}:`) === 0)[0];
  const genSpan = (a, b) => (a === 'C' ? 'in Champions' : b == null ? `since Gen ${a}` : a === b ? `in Gen ${a}` : `in Gen ${a} to ${b}`);
  // The values a move had over the generations, and whose value this hack uses
  function moveHist(k) {
    const list = ORIG && ORIG.move[k];
    if (!list) return '';
    const NAME = { type: 'Type', cat: 'Category', power: 'Power', acc: 'Accuracy', pp: 'PP' };
    return '<div class="mhist">' + list.map(([f, hist, here, o]) => {
      const v = x => (f === 'acc' ? (x ? x + '%' : 'never misses') : f === 'type' || f === 'cat' ? cap(x) : x);
      const main = hist.filter(h => h[0] !== 'C');
      const span = i => genSpan(hist[i][0], hist[i][0] !== 'C' && main[i + 1] ? main[i + 1][0] - 1 : null);
      const i = hist.map(h => h[0]).indexOf(o);
      if (!HFG && o === 'H' && hist.length === 1) return `<div>${origTag('H')}<b>${NAME[f]}</b> ${esc(v(hist[0][1]))} → <b>${esc(v(here))}</b></div>`;
      return `<div>${o === 'H' ? origTag('H') : ''}<b>${NAME[f]}</b> ${hist.map((h, j) => `${esc(v(h[1]))} ${span(j)}`).join(', ')}. ` +
        `${esc(GAME_NAME)} uses ${esc(v(here))}${o === 'H' ? (HFG ? ', as no official game does' : ', changed by the hack') : i === main.length - 1 ? '' : `, the value ${o === 'C' ? 'of Champions' : span(i).replace(/^in /, 'of ')}`}.</div>`;
    }).join('') + '</div>';
  }
  const ownValue = (k, f) => !!ORIG && (ORIG.move[k] || []).some(x => x[0] === f && x[3] === 'H');
  // Level-up moves that no official game teaches at that level
  const ownLevels = rows => `<div class="lvd-box"><div class="lvd"><div class="lvd-r lvd-h"><span>Here</span><span>Move</span><span>Officially</span></div>` +
    rows.map(([lv, m, w]) => `<button type="button" class="lvd-r" data-move="${m}"><span>${lv ? 'Lv. ' + lv : 'Evo'}</span><span class="lvd-m" style="--tc:${TC[MOVES[m][1]] || '#888'}">${esc(MOVES[m][0])}</span>` +
      `<span>${typeof w === 'number' ? (w ? 'Lv. ' + w : 'On evolving') : w === 'never' ? 'Cannot learn it' : w === 'Champions' ? 'Only in Champions' : 'Not by level'}</span></button>`).join('') + '</div></div>';
  // The rows of the card: [label, tag, html, kind]. Its own changes against the official games, the others against HeartGold
  function hackRows(p, fi) {
    const o = origOf(p, fi), key = pageKey(p, fi), fkey = p.forms ? p.forms[fi].key : null, rows = [];
    (o.own || []).forEach(x => {
      if (x[0] === 'type') rows.push(['Type', '', typesDiff(x[2], x[1]), 'type']);
      if (x[0] === 'ab') rows.push(['Abilities', '', abDiff(x[2], x[1]), 'ab']);
      if (x[0] === 'stats') rows.push(['Base stats', '', statDiff(x[2], x[1]), 'stats']);
    });
    evoFrom(p.id, key).forEach(e => {
      const v = evoOrig(e);
      if (v[0] === 'H') rows.push([`Evolution into ${esc(formTitle(mon(e.to), formIdx(mon(e.to), e.tf)))}`, '', `<span class="old">${esc(v[1].join(' or '))}</span><span class="arr">→</span><b>${esc(e.methods.join(' or '))}</b>`, 'evo']);
    });
    (o.own || []).filter(x => x[0] === 'lv').forEach(x => rows.push(['Level-up moves', '', ownLevels(x[1]), 'moves']));
    if (!HFG) {
      const r = entryRows(p, fi, o => o === 'H');
      return r.slice(0, r.top).concat(rows, r.slice(r.top));
    }
    if (inBase(p, fi)) OTHER_CHG.forEach(k => rpEntries(p, fkey).filter(e => e[0] === k[0] && (o.rp || {})[k[0]] === 'H').forEach(e =>
      rows.push([k[1], '', `<span class="old">${esc(e[3] == null ? '—' : e[3])}</span><span class="arr">→</span><b>${esc(e[4])}</b>`, k[0]])));
    return rows;
  }
  // Renegade Platinum and Blaze Black / Volt White: the rows of the changes whose origin fits
  function entryRows(p, fi, fits) {
    const fkey = p.forms ? p.forms[fi].key : null, rows = [];
    const list = rpEntries(p, fkey).filter(e => fits(ORIG.all ? 'H' : entOrig(p, null, e)));
    const by = k => list.filter(e => e[0] === k || e[0] === 'g' + k);
    const tag = e => (e[1] ? `<span class="tag tag-ver">${VER_NAME[e[1]]} only</span>` : '') + (ORIG.all || entOrig(p, null, e) === 'H' || entOrig(p, null, e) === GENNOW ? '' : origTag(entOrig(p, null, e)));
    by('type').forEach(e => rows.push(['Type', tag(e), typesDiff(e[3], e[4]), 'type']));
    by('ab').forEach(e => rows.push(['Abilities', tag(e), abDiff(e[3], e[4]), 'ab']));
    by('stats').forEach(e => rows.push(['Base stats', tag(e), statDiff(e[3], e[4]), 'stats']));
    rows.top = rows.length;
    const tm = by('tm').sort((a, b) => tmKey(a[3]) - tmKey(b[3])), tu = by('tutor');
    if (tm.length) rows.push(['New TM / HM moves', '', `<div class="mvcs">${tm.map(e => moveChip(e[4][0], { pre: e[3], star: !!e[4][1] })).join('')}</div>`, 'moves']);
    if (tu.length) rows.push(['New tutor moves', tu[0][1] ? tag(tu[0]) : '', `<div class="mvcs">${tu.map(e => moveChip(e[4][0], { star: !!e[4][1] })).join('')}</div>`, 'moves']);
    OTHER_CHG.forEach(k => by(k[0]).forEach(e => rows.push([k[1], tag(e), `<span class="old">${esc(e[3] == null ? '—' : e[3])}</span><span class="arr">→</span><b>${esc(e[4])}</b>`, k[0]])));
    by('note').forEach(e => rows.push(['Note', tag(e), `<span>${esc(e[4])}</span>`, 'note']));
    // One table for the level-up moves: with the hack's own changes if it has any, or else with the official ones
    const ld = levelupDiff(p, fi), s = lvOrig(p, fi), own = /[Hh]/.test(s);
    if (ld && fits('H') === own && (ld.gone.length || ld.now.some(r => r.kind !== 'same'))) rows.push(['Level-up moves', '', `<div class="lvd-box">${levelupHtml(ld)}</div>`, !own || /H/.test(s) ? 'moves' : 'level']);
    return rows;
  }
  function newerRows(p, fi) {
    if (!inBase(p, fi) || ORIG.all) return [];
    if (ORIG.entries) return entryRows(p, fi, o => o !== 'H');
    const o = origOf(p, fi), key = pageKey(p, fi), fkey = p.forms ? p.forms[fi].key : null, list = rpEntries(p, fkey), rows = [];
    const by = k => list.filter(e => e[0] === k && (o.rp || {})[k] !== 'H');
    const tag = k => { const g = (o.rp || {})[k]; return g ? origTag(g) : ''; };
    by('type').forEach(e => rows.push(['Type', tag('type'), typesDiff(e[3], e[4]), 'type']));
    by('ab').forEach(e => rows.push(['Abilities', tag('ab'), abDiff(e[3], e[4]), 'ab']));
    by('stats').forEach(e => rows.push(['Base stats', tag('stats'), statDiff(e[3], e[4]), 'stats']));
    by('evo').forEach(e => {
      const x = evoOfEntry(p, key, e), g = x ? evoOrig(x)[0] : 0;
      if (g !== 'H') rows.push(['Evolution', g > 4 ? origTag(g) : '', `<span>${esc(e[4])}</span>`, 'evo']);
    });
    const tm = by('tm').sort((a, b) => tmKey(a[3]) - tmKey(b[3])), tu = by('tutor');
    if (tm.length) rows.push(['New TM / HM moves', '', `<div class="mvcs">${tm.map(e => moveChip(e[4][0], { pre: e[3], star: !!e[4][1] })).join('')}</div>`, 'moves']);
    if (tu.length) rows.push(['New tutor moves', '', `<div class="mvcs">${tu.map(e => moveChip(e[4][0], { star: !!e[4][1] })).join('')}</div>`, 'moves']);
    OTHER_CHG.forEach(k => by(k[0]).forEach(e => rows.push([k[1], tag(k[0]), `<span class="old">${esc(e[3] == null ? '—' : e[3])}</span><span class="arr">→</span><b>${esc(e[4])}</b>`, k[0]])));
    const ld = levelupDiff(p, fi);
    if (ld && (ld.gone.length || ld.now.some(r => r.kind !== 'same' && r.o !== 'H'))) rows.push(['Level-up moves', '', `<div class="lvd-box">${levelupHtml(ld)}</div>`, 'moves']);
    return rows;
  }
  // Kinds of changes of a Pokémon with all its forms, for the filter: { evo: { H: 1, N: 1 } }
  const sides = {};
  function chgSides(p) {
    const at = settings.ver + p.id;
    if (sides[at]) return sides[at];
    const r = sides[at] = {}, set = (k, s) => { (r[k] = r[k] || {})[s] = 1; };
    (p.forms || [null]).forEach((f, i) => {
      hackRows(p, i).forEach(x => set(x[3], 'H'));
      newerRows(p, i).forEach(x => set(x[3], 'N'));
    });
    return r;
  }
  function chgFits(p, k, org) {
    const r = chgSides(p);
    return (CHG_KINDS[k] ? [k] : Object.keys(CHG_KINDS)).some(x => r[x] && (org === 'all' || r[x][org]));
  }
  // Every change of the hack's own, on one page
  function renderHack() {
    const num = n => (n === 1 ? '' : 's'), own = [], lev = [];
    MON.forEach(p => (p.forms || [null]).forEach((f, i) => hackRows(p, i).forEach(x => {
      if (HFG && x[3] === 'moves') lev.push([p, i, origOf(p, i).own.filter(y => y[0] === 'lv')[0][1].length]);
      else if (x[3] === 'type' || x[3] === 'ab' || x[3] === 'stats') own.push([p, i, x]);
    })));
    if (!HFG) MON.forEach(p => (p.forms || [null]).forEach((f, i) => {
      if (!i || f.levelup) { const n = lvOrig(p, i).split('H').length - 1; if (n) lev.push([p, i, n]); }
    }));
    const evo = D.evolutions.filter(e => evoOrig(e)[0] === 'H').slice().sort((a, b) => a.from - b.from || a.to - b.to);
    const pic = (id, k) => `<img class="px" loading="lazy" src="${spr(id, k || '')}" alt="">`;
    const mv = Object.keys(ORIG.move).filter(k => ORIG.move[k].some(x => x[3] === 'H')), old = !HFG ? [] : Object.keys(ORIG.move).filter(k => ORIG.move[k].some(x => x[3] !== 'H' && x[3] !== 'C' && x[3] !== x[1].filter(h => h[0] !== 'C').pop()[0]));
    const card = (t, n, body, note) => (!HFG && parseInt(n, 10) > 60 ?
      `<details class="card hk-d"><summary><h2>${t}<span class="meta">${n}</span></h2></summary>${note ? `<div class="mini-note">${note}</div>` : ''}${body}</details>` : '') || `<div class="card"><h2>${t}<span class="meta">${n}</span></h2>${note ? `<div class="mini-note">${note}</div>` : ''}${body}</div>`;
    const evoRow = e => `<a class="hk-r" href="${dexHref(e.to, e.tf || '')}"><span class="hk-p">${pic(e.from, e.ff)}<span class="arr">→</span>${pic(e.to, e.tf)}</span>` +
      `<span class="hk-t"><b>${esc(formTitle(mon(e.to), formIdx(mon(e.to), e.tf)))}</b><span>${esc(e.methods.join(' or '))}</span><small>${OFFIC}: ${esc(evoOrig(e)[1].join(' or '))}</small></span></a>`;
    const chip = (p, i, n) => `<a class="hk-c" href="${dexHref(p.id, i ? p.forms[i].key : '')}">${pic(p.id, i ? p.forms[i].key : '')}<span>${esc(formTitle(p, i))}</span>${n ? `<b>${n}</b>` : ''}</a>`;
    const ownRow = ([p, i, x]) => `<div class="chg"><div class="chg-h"><a href="${dexHref(p.id, i ? p.forms[i].key : '')}">${esc(formTitle(p, i))}</a>${x[1]}</div><div class="chg-v">${x[2]}</div></div>`;
    const moveRow = k => `<div class="chg"><div class="chg-h"><button type="button" class="ab-link" data-move="${k}">${esc(MOVES[k][0])}</button></div>${moveHist(k)}</div>`;
    if (!HFG) {
      const kind = k => own.filter(x => x[2][3] === k), part = (t, k) => !kind(k).length ? '' : card(t, kind(k).length, `<div class="hk-w">${kind(k).map(ownRow).join('')}</div>`, `Left ${esc(BASE_SHORT)}${ORIG.all || k !== 'stats' ? '' : ', or the newer official values if there are any'}, right this hack.`);
      const newer = Object.keys(ORIG.move).filter(k => ORIG.move[k].some(x => x[3] !== 'H' && x[3] > GI.gen));
      return '<div class="card"><h2>Hack changes</h2><div class="prose">' + (ORIG.all ?
        `<p>Every change counts as the hack’s own here, even where a later official game did the same. This page compares it with ${esc(BASE_SHORT)}.</p>` :
        `<p>This page lists only what ${esc(GAME_NAME)} changed itself. Types, stats, abilities and moves it took from ${NEWGEN} are not in these lists. ${ORIG.last < 9 ? 'Later games do not count, because the hack is older. ' : ''}A Pokémon’s page shows both kinds, each with its own mark.</p>` + (RP || GAME === 'bb2r' ? '<p>In general: the hack also moved most level-up moves to other levels.</p>' : '') + (RP ? `<p>The lists are for the ${VER_NAME[settings.ver]} version.</p>` : '')) + '</div></div>' +
        card('Evolutions', evo.length, `<div class="hk-g">${evo.map(evoRow).join('')}</div>`) +
        card('Moves', mv.length, mv.map(moveRow).join('')) +
        (newer.length ? card('Moves with newer official values', newer.length, newer.map(moveRow).join(''), `These values come from ${NEWGEN}, not from the hack.`) : '') +
        part('Types', 'type') + part('Base stats', 'stats') + part('Abilities', 'ab') +
        card('Level-up moves', `${lev.length} Pokémon`, `<div class="hk-cs">${lev.map(x => chip(x[0], x[1], x[2])).join('')}</div>`, `The number says how many moves it learns by level here but ${ORIG.all ? 'not in ' + esc(BASE_SHORT) : 'in no official game up to Generation ' + ORIG.last}.`);
    }
    return '<div class="card"><h2>Hack changes</h2><div class="prose"><p>This page lists only what Heartfelt Gold changed itself. Types, stats, abilities, moves and evolutions that come from a newer official game, up to Generation 9 and Pokémon Champions, are not here. A Pokémon’s page shows both kinds, each with its own mark.</p>' +
      `<p>In general: every Pokémon of HeartGold gives other Experience, and most wild Pokémon hold other items.</p></div></div>` +
      card('Evolutions', evo.length, `<div class="hk-g">${evo.map(evoRow).join('')}</div>`) +
      card('Level-up moves', `${lev.length} Pokémon`, `<div class="hk-cs">${lev.map(x => chip(x[0], x[1], x[2])).join('')}</div>`, 'The number says how many moves are at a level no official game has.') +
      card('Base stats and abilities', own.length, own.map(([p, i, x]) => `<div class="chg"><div class="chg-h"><a href="${dexHref(p.id, i ? p.forms[i].key : '')}">${esc(formTitle(p, i))}</a>&nbsp;· ${x[0]}</div><div class="chg-v">${x[2]}</div></div>`).join(''), 'Left the newest official values, right this hack. Most of them are new Mega Evolutions, whose values the hack probably took from an early source.') +
      card('Moves', mv.length + old.length, mv.concat(old).map(k => `<div class="chg"><div class="chg-h"><button type="button" class="ab-link" data-move="${k}">${esc(MOVES[k][0])}</button></div>${moveHist(k)}</div>`).join(''), 'Values no official game has, and values an older generation had.');
  }
  function originCard(p, fi) {
    const hack = hackRows(p, fi), newer = newerRows(p, fi), cmp = inBase(p, fi);
    const out = l => l.map(x => `<div class="chg"><div class="chg-h">${x[0]}${x[1]}</div><div class="chg-v">${x[2]}</div></div>`).join('');
    let h = `<div class="card origin" id="changes"><h2>${esc(GAME_NAME)} changes</h2>` +
      `<div class="og-h og-hack">${origTag('H')}<span>Only in this hack<small>${ORIG.entries ? 'not in the official games up to Generation ' + ORIG.last : 'compared with every official game'}</small></span></div>` +
      (hack.length ? out(hack) : '<div class="chg-none">Nothing. This Pokémon is as in the official games.</div>');
    if (cmp) {
      h += `<div class="og-h og-new">${origTag('N').replace('Newer games', 'Official')}<span>From newer official games<small>compared with ${esc(BASE_SHORT)}</small></span></div>` +
        (newer.length ? out(newer) : `<div class="chg-none">Nothing. The rest is as in ${esc(BASE_SHORT)}.</div>`);
      if (rpEntries(p, p.forms ? p.forms[fi].key : null).some(e => (e[0] === 'tm' || e[0] === 'tutor') && e[4][1])) h += `<div class="mini-note">★ = it could not learn this move at all in ${esc(BASE_SHORT)}.</div>`;
    }
    return h + verNotes(p, fi) + '</div>';
  }
  // Other forms with changes, and what differs between the Complete and Classic version of Renegade Platinum
  function verNotes(p, fi) {
    if (!RP) return '';
    const fkey = p.forms ? p.forms[fi].key : null, other = isClassic() ? 'complete' : 'classic';
    const diff = uniq(rpEntries(p, fkey, other).filter(e => e[1] === other).concat(rpEntries(p, fkey).filter(e => e[1] === settings.ver)).map(e => CHG_NAME[e[0]] || e[0]));
    const forms = p.forms ? p.forms.filter(f => f.key !== fkey && (p.rp || []).some(e => e[2] === f.key)) : [];
    return (forms.length ? `<div class="mini-note">Other forms have their own changes: ${esc(forms.map(f => f.name).join(', '))}.</div>` : '') +
      (diff.length ? `<button type="button" class="ver-note" data-ver="1">${ICON.swap}<span>The ${VER_NAME[other]} version differs: ${esc(diff.join(', '))}. <b>Show ${VER_NAME[other]}</b></span></button>` : '');
  }
  function changesCard(p, fi) {
    if (SPLIT) return originCard(p, fi);
    const fkey = p.forms ? p.forms[fi].key : null;
    const list = rpEntries(p, fkey);
    const by = k => list.filter(e => e[0] === k);
    const rows = [];
    const row = (label, tag, body) => rows.push(`<div class="chg"><div class="chg-h">${label}${tag}</div><div class="chg-v">${body}</div></div>`);
    const vt = e => (e[1] ? `<span class="tag tag-ver">${VER_NAME[e[1]]} only</span>` : '');
    const gen = '<span class="tag tag-gen">Gen 6+ update</span>';
    by('gtype').forEach(e => row('Type', gen, typesDiff(e[3], e[4])));
    by('type').forEach(e => row('Type', vt(e), typesDiff(e[3], e[4])));
    by('ab').forEach(e => row('Abilities', vt(e), abDiff(e[3], e[4])));
    by('gstats').forEach(e => row('Base stats', gen, statDiff(e[3], e[4])));
    by('stats').forEach(e => row('Base stats', vt(e), statDiff(e[3], e[4])));
    by('evo').forEach(e => row('Evolution', vt(e), `<span>${esc(e[4])}</span>`));
    const tm = by('tm').sort((a, b) => tmKey(a[3]) - tmKey(b[3]));
    const tu = by('tutor');
    if (tm.length) row('New TM / HM moves', '', `<div class="mvcs">${tm.map(e => moveChip(e[4][0], { pre: e[3], star: !!e[4][1] })).join('')}</div>`);
    if (tu.length) row('New tutor moves', vt(tu[0]), `<div class="mvcs">${tu.map(e => moveChip(e[4][0], { star: !!e[4][1] })).join('')}</div>`);
    OTHER_CHG.forEach(k => by(k[0]).forEach(e => row(k[1], vt(e), `<span class="old">${esc(e[3] == null ? '—' : e[3])}</span><span class="arr">→</span><b>${esc(e[4])}</b>`)));
    by('note').forEach(e => row('Note', vt(e), `<span>${esc(e[4])}</span>`));
    const ld = levelupDiff(p, fi);
    if (ld) row('Level-up moves', '', `<div class="lvd-box">${levelupHtml(ld)}</div>`);

    const other = isClassic() ? 'complete' : 'classic';
    const otherOnly = rpEntries(p, fkey, other).filter(e => e[1] === other);
    const mineOnly = list.filter(e => e[1] === settings.ver);
    const verDiff = uniq(otherOnly.concat(mineOnly).map(e => CHG_NAME[e[0]] || e[0]));
    const formsChanged = p.forms ? p.forms.map(f => f.key).filter(k => k !== fkey && (p.rp || []).some(e => e[2] === k)) : [];
    let h = `<div class="card" id="changes"><h2>${esc(GAME_NAME)} changes</h2>`;
    h += rows.length ? rows.join('') : `<div class="chg-none">${otherOnly.length ? `No changes in the ${VER_NAME[settings.ver]} version.` : `No changes from ${esc(BASE_NAME)}.`}</div>`;
    const notes = [];
    if (tm.some(e => e[4][1]) || tu.some(e => e[4][1])) notes.push(`★ = it could not learn this move at all in ${BASE_SHORT}.`);
    if (by('gtype').length || by('gstats').length) notes.push('Gen 6+ update: Renegade Platinum uses the newer official types and base stats, like the Fairy type.');
    if (formsChanged.length) notes.push(`Other forms have their own changes: ${formsChanged.map(k => p.forms.filter(f => f.key === k)[0].name).join(', ')}.`);
    if (notes.length) h += `<div class="mini-note">${notes.map(esc).join('<br>')}</div>`;
    if (verDiff.length) {
      h += `<button type="button" class="ver-note" data-ver="1">${ICON.swap}<span>The ${VER_NAME[other]} version differs: ${esc(verDiff.join(', '))}. <b>Show ${VER_NAME[other]}</b></span></button>`;
    }
    return h + '</div>';
  }

  function heldText(t) {
    const m = /holds an? (.+?) with an? (\d+%) rate/i.exec(t);
    return m ? `Holds ${m[1]} (${m[2]})` : t;
  }
  function renderMon(p, e) {
    const fk = e.form == null && !e.cos && parse(e.h).fk;
    if (fk) { e.form = formIdx(p, fk); if (!e.form && (COSMETIC[p.id] || []).indexOf(fk) > 0) e.cos = fk; }
    const fi = p.forms ? Math.min(e.form || 0, p.forms.length - 1) : 0;
    const lk = look(p, fi);
    const t1 = lk.types[0], t2 = lk.types[1] || lk.types[0];
    const isCaught = caught.has(p.id);
    const art = e.cos ? spr(p.id, e.cos) : formSprite(p, lk.form);
    const cls = hasClassic(p);
    const other = cls ? look(p, fi, isClassic() ? 'complete' : 'classic') : null;
    const otherName = isClassic() ? 'Complete' : 'Classic';
    const held = heldOf(p.id, pageKey(p, fi)), cmp = !!BASE && inBase(p, fi);
    let h = `<div class="hero" style="--h1:${shade(TC[t1], 0.98)};--h2:${shade(TC[t2], 0.68)}">` +
      `<button type="button" class="caught-btn${isCaught ? ' on' : ''}" id="caught-btn">${isCaught ? ICON.check : ICON.circle}<span>${isCaught ? 'Caught' : 'Mark as caught'}</span></button>` +
      `<div class="num">#${pad3(p.id)}</div><div class="name">${esc(formTitle(p, fi))}</div>` +
      `<div class="types">${lk.types.map(t => typePill(t)).join('')}</div>` +
      `<img class="art px" src="${art}" alt="${esc(p.name)}">`;
    if (p.forms) h += `<div class="forms">${p.forms.map((x, i) => `<button type="button" class="chip${i === fi ? ' on' : ''}" data-form="${i}">${esc(x.name)}</button>`).join('')}</div>`;
    if (COSMETIC[p.id]) {
      h += `<div class="cosmetic">${COSMETIC[p.id].map(k => `<button type="button" class="cos${e.cos === k ? ' on' : ''}" data-cos="${k}" title="${esc(cosmeticName(p.id, k))}"><img class="px" loading="lazy" src="${spr(p.id, k)}" alt="${esc(cosmeticName(p.id, k))}"></button>`).join('')}</div>`;
    }
    h += `<div class="facts"><span>Catch rate <b>${lk.catchRate}</b></span>${lk.gender == null ? '' : `<span>${genderText(lk.gender)}</span>`}${held.length ? `<span class="f-held">Holds ${held.map(x => itemLink(x[0]) + ' ' + x[1] + '%').join(', ')}</span>` : p.held ? `<span>${esc(heldText(p.held))}</span>` : ''}${lk.kg ? `<span>${lk.kg} kg</span>` : ''}</div>`;
    if (cls) h += `<button type="button" class="vchip" data-ver="1">${ICON.swap}<span>${isClassic() ? 'Classic' : 'Complete'} version · tap for ${otherName}</span></button>`;
    // Team and comparison buttons
    const inTeam = team.map((m, i) => [m, i]).filter(x => x[0].id === p.id);
    const nHack = SPLIT ? hackRows(p, fi).filter(x => x[3] !== 'exp' && x[3] !== 'note').length : 0, nNew = SPLIT ? newerRows(p, fi).length : 0;
    const nChg = !cmp ? 0 : rpEntries(p, p.forms ? p.forms[fi].key : null).filter(x => x[0] !== 'note').length;
    const showChg = (cmp || nHack > 0) && (settings.chg === 'always' || e.cmp);
    h += '<div class="hero-acts">' +
      (inTeam.length ? `<a class="hbtn on" href="#/team/${inTeam[0][1]}">${ICON.ball}<span>In your team</span></a>`
        : `<button type="button" class="hbtn" data-addteam="${p.id}" data-addfi="${fi}">${ICON.add}<span>${team.length >= 6 ? 'Add to box' : 'Add to team'}</span></button>`) +
      (!(cmp || nHack) || settings.chg === 'always' ? '' : `<button type="button" class="hbtn${showChg ? ' on' : ''}" data-cmp="1">${ICON.swap}<span>${showChg ? 'Hide changes' : SPLIT ? 'Changes' : 'Compare with ' + esc(BASE_SHORT)}` +
        `${SPLIT ? (nHack ? ` <b class="n nh">${nHack} hack</b>` : '') + (nNew ? ` <b class="n no">${nNew} official</b>` : '') : nChg ? ` <b class="n">${nChg}</b>` : ''}</span></button>`) +
      '</div>';
    h += '</div>';

    // What the hack changed (on request)
    if (showChg) h += changesCard(p, fi);

    // Where to find
    const f = findOf(p, fi);
    let h2 = `<div class="card"><h2>Where to find${f.length ? `<span class="meta">${f.length} place${f.length === 1 ? '' : 's'}</span>` : ''}</h2>${whereHtml(p, fi)}</div>`;

    // Evolution
    const evo = evoHtml(p, fi);
    h2 += `<div class="card"><h2>Evolution</h2>${evo || '<div class="pad muted">This Pokémon does not evolve.</div>'}</div>`;
    // Big screen: two columns (the Pokémon, its stats and matchups | where to find it, evolution, moves)
    if (!WIDE) { h += h2; h2 = ''; }

    // Stats
    h += `<div class="card"><h2>Base stats${cls ? `<span class="meta">${isClassic() ? 'Classic' : 'Complete'} version</span>` : ''}</h2>${statsHtml(lk.stats)}`;
    if (other && other.stats.join() !== lk.stats.join()) {
      h += `<div class="mini-note">${otherName}: ${other.stats.join(' / ')} (total ${sum(other.stats)})</div>`;
    }
    if (other && other.types.join() !== lk.types.join()) {
      h += `<div class="mini-note">${otherName} type: ${other.types.map(cap).join(' / ')}</div>`;
    }
    h += '</div>';

    // Abilities
    if (!GB) h += '<div class="card"><h2>Abilities</h2>' + lk.abilities.map(a => `<div class="ab"><b>${esc(a)}</b><span>${esc(D.abilities[a] || '')}</span></div>`).join('') +
      (lk.ha ? `<div class="ab ha"><b>${esc(lk.ha)} <small>Hidden ability</small></b><span>${esc(D.abilities[lk.ha] || '')}</span></div>` : '');
    if (other && other.abilities.join() !== lk.abilities.join()) h += `<div class="mini-note">${otherName}: ${other.abilities.map(esc).join(' / ')}</div>`;
    if (!GB) h += '</div>';

    // Type matchups
    h += `<div class="card"><h2>Weaknesses &amp; resistances</h2>${defensesHtml(lk.types, lk.abilities, lk.ha)}</div>`;

    // Moves
    if (!WIDE) return h + movesCard(p, lk, e);
    return `<div class="wgrid"><div class="wc">${h}</div><div class="wc">${h2}${movesCard(p, lk, e)}</div></div>`;
  }

  // ---------------------------------------------------------------- Location page
  // Nuzlocke run: the place page being drawn ({l, fams}); its Pokémon tiles then log an encounter when tapped
  let tileCtx = null;
  const spLv = s => { const m = /(\d+)(?:\D+(\d+))?/.exec(String(s.level || '')); return m ? `${m[1]}-${m[2] && +m[2] >= +m[1] ? m[2] : m[1]}` : ''; };
  function tile(sl, showLv, lvr) {
    const p = mon(sl[0]);
    const rate = sl[1] ? `${sl[1]}%` : '';
    const need = sl[5] ? `<span class="tb">${esc(sl[5])}</span>` : '';
    const key = slotKey(sl), held = heldOf(p.id, HFG ? formKey(p, key) : '');
    const body = `<img class="px" loading="lazy" src="${slotImg(sl)}" alt="">` +
      `<span class="tn">${esc(slotName(sl))}</span>` + (rate ? `<span class="tr">${rate}</span>` : '') + need +
      (showLv && sl.length > 3 ? `<span class="tl">${lvText([sl[2], sl[3]])}</span>` : '') +
      (held.length ? `<span class="th" title="${esc('May hold ' + held.map(x => x[0] + ' (' + x[1] + '%)').join(', '))}">${itIcon(held[held.length - 1][0], 20)}</span>` : '');
    if (tileCtx) {
      const r = sl.length > 3 ? [sl[2], sl[3]] : (Array.isArray(lvr) ? lvr : null);
      const mine = encHas(tileCtx.l.id, p.id, key);
      const dupe = !mine && tileCtx.fams[famRoot(p.id)];
      return `<button type="button" class="tile enc-t${mine ? ' mine' : ''}${dupe ? ' dupe' : ''}" data-enc="${p.id}" data-fk="${esc(key)}" data-lv="${r ? r[0] + '-' + r[1] : ''}">` + body +
        (mine ? `<span class="tick">${ICON.check}</span>` : '') + (dupe ? '<span class="dp">Dupe</span>' : '') + '</button>';
    }
    return `<a class="tile${caught.has(p.id) ? ' got' : ''}" href="${dexHref(p.id, key)}">` + body +
      (caught.has(p.id) ? `<span class="tick">${ICON.check}</span>` : '') + '</a>';
  }
  // Level range of a list of slots ([id, %, lo, hi]); null if the slots carry no levels
  function slotsLv(slots) {
    if (!slots.length || slots[0].length < 4) return null;
    let lo = 999, hi = 0;
    slots.forEach(x => { if (x[2] < lo) lo = x[2]; if (x[3] > hi) hi = x[3]; });
    return [lo, hi];
  }
  function block(icon, label, sub, lvl, slots, now) {
    if (!slots.length) return ''; // a method the documentation names without any Pokémon (Poké Radar on Routes 221, 224)
    // Show each Pokémon's level when they differ within the block (Platinum data)
    const lvs = slots.length && slots[0].length > 3 ? uniq(slots.map(x => x[2] + '-' + x[3])) : [];
    // lvl: the level range of the table ([lo, hi]) when the slots carry no levels (Renegade Platinum data)
    const range = slotsLv(slots);
    const lvShown = range ? lvText(range) : (Array.isArray(lvl) ? lvText(lvl) : lvl || '');
    return `<div class="blk${now ? ' now' : ''}"><div class="blk-h"><span class="bi">${icon}</span><span class="bl">${label}${sub ? ` <small>${sub}</small>` : ''}</span>` +
      (now ? '<span class="badge b-now">Now</span>' : '') + `<span class="lv">${lvShown}</span></div><div class="tiles">${slots.map(x => tile(x, lvs.length > 1, lvl)).join('')}</div></div>`;
  }
  const GBA_ICON = '<span class="mi gba">GBA</span>';
  // Gen 3 and 5: a block per table, with its method, version and seasons; the table of the current season is marked
  function tableBlocks(a) {
    const lv = a.lv || {}, now = zNow();
    const tables = a.t.filter(t => sideOk(t.v)).map((t, i) => [t, i]).sort((x, y) => methodRank(x[0].m) - methodRank(y[0].m) || x[1] - y[1]).map(x => x[0]);
    let h = '';
    tables.forEach(t => {
      const M = METHOD[t.m] || [t.m, 'grass', ''];
      const part = !!(t.z && t.z.length < ZS.length), z = part && TIMED;
      const sub = [M[2], z ? '' : zText(t.z), z && t.z.length === 1 ? TIME_HOURS[t.z[0]] : ''].filter(Boolean).join(' · ');
      const isNow = part && t.z.indexOf(now) >= 0;
      h += block(encIcon(t.m), esc(M[0]) + (z ? `, ${t.z.map(x => zName(x).toLowerCase()).join(' and ')} ${t.z.map(x => EMOJI[TIME[x]]).join('')}` : '') + (t.v && !settings.side ? ' ' + verTag(t.v) : ''), esc(sub), lv[t.m], t.s, isNow);
    });
    if (a.notes && a.notes.length) h += `<div class="area-note">${ICON.info}<span>${a.notes.map(esc).join('<br>')}</span></div>`;
    return h;
  }
  function areaBlocks(a) {
    if (TABLES) return tableBlocks(a);
    const T = {};
    a.t.forEach(t => { T[t.m] = t.s; });
    const lv = a.lv || {};
    let h = '';
    const w = WALK.map(m => T[m]);
    if (w[0] || w[1] || w[2]) {
      const same = w.every(x => x && JSON.stringify(x) === JSON.stringify(w[0]));
      if (same) h += block('<span class="emo">🌅🌞🌙</span>', 'Morning, Day &amp; Night', '', lv.walk, w[0], false);
      else {
        const now = nowPeriod();
        WALK.forEach((m, i) => { if (w[i]) h += block(`<span class="emo">${EMOJI[m]}</span>`, PERIOD[m], PERIOD_TIME[m], lv.walk, w[i], m === now); });
      }
    }
    if (T.swarm) h += block('<span class="emo">📺</span>', 'Swarm', 'when the TV news reports one here', lv.walk, T.swarm, false);
    if (T.radar) h += block(`<img class="px" src="img/items/poke-radar.png" alt="">`, 'Poké Radar', PT ? 'after the National Pokédex' : '', lv.walk, T.radar, false);
    DUAL.forEach(m => {
      if (T[m]) h += block(GBA_ICON, 'Dual-slot: ' + DUAL_NAME[m], (m === 'gba' ? 'with a Pokémon GBA game in the DS' : 'with Pokémon ' + DUAL_NAME[m] + ' in the DS'), lv.walk, T[m], false);
    });
    Object.keys(DAILY).forEach(m => {
      if (T[m]) h += block('<span class="emo">📅</span>', DAILY[m][0], DAILY[m][1], lv.walk, T[m], false);
    });
    if (T.honey) h += block(`<img class="px" src="img/items/honey.png" alt="">`, 'Honey Tree', '', lv.honey, T.honey, false);
    if (T.surf) h += block(`<span class="mi surf">${ICON.surf}</span>`, 'Surfing', '', lv.surf, T.surf, false);
    RODS.forEach(m => {
      if (T[m]) h += block(`<img class="px" src="img/items/${m}-rod.png" alt="">`, ROD_NAME[m], '', lv[m] || lv.rods || ROD_LV[m], T[m], false);
    });
    if (a.notes && a.notes.length) h += `<div class="area-note">${ICON.info}<span>${a.notes.map(esc).join('<br>')}</span></div>`;
    return h;
  }
  function renderLoc(l) {
    tileCtx = NUZ && hasWild(l) ? { l: l, fams: RUN.opts.dupes !== false ? ownedFams() : {} } : null;
    if (tileCtx) encKeys(l.id).forEach(k => { delete tileCtx.fams[famRoot(RUN.enc[k].p)]; });
    try { return renderLocInner(l); } finally { tileCtx = null; }
  }
  function renderLocInner(l) {
    const got = l.mons.filter(id => caught.has(id)).length;
    const sp = l.specials || [];
    const trs = locTrainers(l);
    let h = '<div class="card loc-head">' +
      `<div class="lh-top"><span class="ic">${ICON[LOC_KIND[l.kind].icon]}</span><div><div class="lh-name">${esc(l.name)}</div>` +
      `<div class="lh-sub">${esc([LOC_KIND[l.kind].one, locLevel(l)].filter(Boolean).join(' · '))}</div></div></div>` +
      (l.mons.length ? `<div class="lh-stats">${l.mons.length} Pokémon here · ${got} caught</div>` : '') +
      (l.note ? `<div class="lh-note">${ICON.info}<span>${esc(l.note)}</span></div>` : '') + '</div>';
    if (NUZ) h += encCard(l);
    const jumps = l.areas.map((a, i) => [`area-${i}`, a.name || 'Wild Pokémon']);
    const held = locHeld(l);
    if (held.length) jumps.push(['area-held', 'Held items']);
    const itc = OW ? placeItemsCard(l) : '';
    if (itc) jumps.push(['area-items', 'Items']);
    if (sp.length) jumps.push(['area-sp', 'Gifts &amp; events']);
    if (trs) jumps.push(['area-tr', 'Trainers']);
    if (jumps.length > 1) {
      h += '<div class="chips jump">' + jumps.map(j => `<button type="button" class="chip" data-jump="${j[0]}">${j[1].indexOf('&amp;') >= 0 ? j[1] : esc(j[1])}</button>`).join('') + '</div>';
    }
    h += '<div class="areas">';
    l.areas.forEach((a, i) => {
      h += `<div class="area" id="area-${i}">` + (a.name ? `<div class="area-h">${esc(a.name)}</div>` : '') +
        `<div class="card">${areaBlocks(a)}</div></div>`;
    });
    if (held.length) h += heldCard(held);
    h += itc;
    if (sp.length) {
      h += `<div class="area" id="area-sp"><div class="area-h">Gifts &amp; special encounters</div>${sp.map(x => `<div class="card">${specialBlock(x, null)}</div>`).join('')}</div>`;
    }
    h += trs + '</div>';
    if (!l.areas.length && !sp.length && !trs) h += '<div class="empty">No Pokémon here.</div>';
    return h;
  }

  // ---------------------------------------------------------------- guides
  function renderItems() {
    const names = Object.keys(D.items).sort((a, b) => a.localeCompare(b));
    return `<div class="search-wrap">${searchBox('it-q', 'Search an item or a place', '')}</div>` +
      `<div class="count" id="it-count">${names.length} items</div><div class="card" id="it-list">` +
      names.map(n => `<button type="button" class="kv kv-item" data-item="${esc(n)}" data-n="${esc(norm(n) + ' ' + norm(D.items[n]))}"><div class="k">${itIcon(n, 24)}<span>${esc(n)}</span></div><div class="v">${esc(D.items[n])}</div></button>`).join('') +
      '</div><div class="mini-note">' + ({
        rp: 'Tap an item to see what it does. “Hidden” items need the Dowsing Machine, a Pokétch app. From Drayano’s Item Changes document.',
        pt: 'Tap an item to see what it does. “Hidden” items need the Dowsing Machine, a Pokétch app.',
        bw: 'Tap an item to see what it does. It lists item balls, hidden items, gifts, Battle Subway prizes and shop items, all from the game files.',
        b2w2: 'Tap an item to see what it does. It lists item balls, hidden items, gifts, Battle Subway and World Tournament prizes, Hidden Grottoes and shop items, all from the game files.',
        bbvw: 'Tap an item to see what it does. Black and White’s item balls and gifts, with Drayano’s Item Changes on top. Prices are those of Black and White.',
        bb2: 'Tap an item to see what it does. It lists item balls, hidden items, gifts, Hidden Grottoes and shop items of the hack.',
        bb2r: 'Tap an item to see what it does. It lists item balls, hidden items, gifts, Hidden Grottoes and shop items of the hack.',
        em: 'Tap an item to see what it does. Hidden items need the Itemfinder, or you press A on the spot. From the game files.',
        fr: 'Tap an item to see what it does. Hidden items need the Itemfinder, or you press A on the spot. From the game files.',
        dp: 'Tap an item to see what it does. “Hidden” items need the Dowsing Machine, a Pokétch app. From the game files.',
        hgss: 'Tap an item to see what it does. Hidden items need the Dowsing Machine, or you press A on the spot. From the game files.',
        hfg: 'Tap an item to see what it does and which wild Pokémon hold it. Hidden items need the Dowsing Machine, or you press A on the spot. Berries, medicine and Poké Balls are only on the map. From the files of the hack.'
      }[GAME] || (HG ? 'Tap an item to see what it does. Hidden items need the Dowsing Machine, or you press A on the spot.' : FR && WIKI ? 'Tap an item to see what it does. Hidden items need the Itemfinder, or you press A on the spot.' : '') || (GEN3 || GB ? 'Tap an item to see what it does. Hidden items need the Itemfinder, or you press A on the spot. From the game files. ' + (GB ? 'This list has the items that make Pokémon stronger or evolve them. The map has every item.' : '') : '') || 'Tap an item to see what it does.') + '</div>';
  }
  // Every source of a TM with the way to get it there
  const tmSources = t => { if (!t.where) return ['The place is not known']; const a = t.where.split('; '), b = (t.how || '').split('; '); return a.length > 1 && a.length === b.length ? a.map((x, i) => x + ' · ' + b[i]) : [t.where + (t.how ? ' · ' + t.how : '')]; };
  function renderTms() {
    const keys = Object.keys(D.tms).sort((a, b) => tmKey(a) - tmKey(b));
    return `<div class="search-wrap">${searchBox('tm-q', 'Search TM, move or place', '')}</div>` +
      `<div class="count" id="tm-count">${keys.length} TMs and HMs</div><div class="card${HFG ? ' tm-3' : ''}" id="tm-list">` +
      keys.map(k => {
        const t = D.tms[k], mi = MOVE_BY_NAME[t.move], m = mi != null ? MOVES[mi] : null;
        return `<div class="tm-row" data-n="${esc(norm(k + ' ' + t.move + ' ' + t.where + ' ' + (m ? m[1] : '')))}"><span class="tm-no">${k}</span><div class="tm-mid">` +
          `<div class="tm-name"><b>${esc(t.move)}</b>${m ? ' ' + typePill(m[1], true) + ` <span class="cat cat-${m[2]}">${CAT[m[2]]}</span>` : ''}</div>` +
          tmSources(t).map(x => `<div class="tm-where">${esc(x)}</div>`).join('') +
          (m ? `<div class="tm-stats">Power ${m[3] == null ? '—' : m[3]} · Accuracy ${m[4] == null ? '—' : m[4]} · PP ${m[5]}</div>` : '') +
          '</div></div>';
      }).join('') + '</div>';
  }
  // What a hack changes, in front of the notes of its base game
  const whyNoSpot = () => { const l = Object.keys(D.tms).filter(k => !D.tms[k].where); return l.length ? [`The app knows no place for ${l.map(k => `${k} ${esc(D.tms[k].move)}`).join(', ')}.`] : []; };
  function hackNotes() {
    const cmp = `Pokémon pages show the stats, types, abilities and moves of the hack. “Compare with ${esc(BASE_SHORT)}” shows what is different.`;
    const from = `Items, trainers and wild Pokémon come from a dataset that was read from the hack’s own ROM. The map pictures are those of ${esc(BASE_SHORT.replace(' / ', ' and '))}.`;
    return noteCard(`What ${esc(gameName(GAME))} changes`, ({
      bb2: [cmp, 'All 649 Pokémon are in the game.', 'Nobody has to trade. Most trade evolutions use a Covenant Ore, Leafeon needs a Woodland Ore and Glaceon a Frozen Ore.',
        'The Gym Leaders of Hoenn are on Unova’s routes and in its towns. Challenge Mode gives important trainers another team.', 'The app follows version 1.1, the complete one.'],
      bb2r: [cmp, 'Redux has the Fairy type, and Steel no longer resists Ghost and Dark. 26 old moves were replaced by newer ones such as Moonblast and Play Rough.',
        'Trade evolutions use a Link Cable, or the item the Pokémon had to hold. You use it like a stone.', 'Eevee evolves with the Leaf, Ice, Sun and Moon Stone.',
        'The app follows the Complete version. Classic leaves out the changes that no official game made.', 'The shiny rate is 1/512.'],
      sgss: [cmp, 'All 493 Pokémon are in the game.', 'Trade evolutions also work with a Covenant Orb, or with the item the Pokémon had to hold. Eevee evolves with the Woodland Ore, Chilled Ore, Aubade Orb and Serenade Orb.',
        'Some roads in Johto are closed for longer, so you visit Cianwood City before Mahogany Town.', 'The documents of the hack warn that the Super Rod can bring up a broken “MissingNo.” at night.',
        'The documents do not say what Headbutt brings. Those lists are still the ones of HeartGold and SoulSilver.', 'The app follows version 1.05, the complete one.'],
      fro: [cmp, 'All 386 Pokémon are in the game.', 'You start with Magby, Elekid or Smoochum. The other starters are gifts on the way.',
        'Kadabra evolves at Lv. 36, Graveler and Haunter at Lv. 38 and Machoke at Lv. 40. Eevee becomes Espeon with a Sun Stone and Umbreon with a Moon Stone.',
        'New places hold the legendaries: three sanctuaries, the Ancient Labyrinth, the nine floors of the Chronum Tower and the Yggdrasill Forest. They have no picture on the map. What is in them is marked at the way in.'],
      crl: [cmp, 'All 251 Pokémon are in the game and nobody has to trade. Kadabra and Haunter evolve at Lv. 42, Machoke and Graveler at Lv. 38. Use a King’s Rock, Metal Coat, Dragon Scale or Up-Grade on a Pokémon like an evolution stone.',
        'Tyrogue becomes Hitmontop with a Brick Piece.', 'The puzzles in the Ruins of Alph give you fossils. The research center next to them brings the fossils back to life.',
        'The legendary Pokémon of Kanto and Celebi are in the game. Place pages list them under Special Pokémon.', 'The Move Deleter in Blackthorn City also brings back moves a Pokémon forgot, for free.',
        'Ghost moves are special and Dark moves are physical.'],
      yel: [cmp, 'All 151 Pokémon are in the game and nobody has to trade. Kadabra and Haunter evolve at Lv. 42, Machoke and Graveler at Lv. 38.',
        'Mew waits in the basement of the Pokémon Mansion after you show Professor Oak a full Pokédex and beat him there.', 'The people in the fossil room of the Pokémon Lab on Cinnabar Island delete a move, or bring one back for $1000.',
        'Ghost moves are special and super effective on Psychic Pokémon.']
    }[GAME] || [cmp]).concat(LEG ? 'Everything in the app was read from a ROM built from the public source of the hack.' : from, whyNoSpot())) + (LEG ? modeNotes() : '');
  }
  // The difficulties of the two Legacy hacks
  const modeNotes = () => CRL ? noteCard('Classic, Hard and Hardcore', ['You pick one at the start of the game.', '<b>Classic</b> has the rules of Crystal.',
      '<b>Hard</b> has level caps and the battle style “Set”, and you cannot use items in Trainer battles.', '<b>Hardcore</b> adds that fainted Pokémon cannot be revived. If your whole team faints, the game goes back to your last save.', 'The teams are the same in all three.']) +
    noteCard('Level caps in Hard and Hardcore', ['Your Pokémon get no more Exp. at the cap. It starts at 10 and goes up when you win.', 'Falkner 16, Bugsy 21, Whitney 25, Morty 31',
      'The next three Gym Leaders of Johto, in any order: 36, 38, 45', 'Clair 50, after the Dragon Shrine', 'Will 52, Koga 54, Bruno 55, the Champion 60',
      'Each Badge of Kanto: 62, 63, 64, 66, 66, 67, 69, 69', 'The Champion again 77, Red 100']) :
    noteCard('Normal and hard mode', ['In the <b>hard mode</b> your Pokémon stop at a level cap, the battle style is “Set”, and you cannot use items in Trainer battles.',
      'The level cap is 12 at the start. Each Badge raises it: 21, 24, 35, 43, 50, 53, 55 and 65. There is none after the Hall of Fame.',
      'Only the hard mode keeps an old quirk: every move can miss 1 time in 256.', 'The teams are the same in both.']);
  function renderNotes() { return (WIKI || LEG ? hackNotes() : '') + baseNotes(); }
  function baseNotes() {
    if (GEN5) return renderNotes5();
    if (DP || HG || RS || GB) return renderNotesNew();
    if (GEN3) return renderNotes3();
    const now = nowPeriod();
    const time = '<div class="card"><h2>Time of day</h2><div class="prose"><p>Many routes have different Pokémon in the morning, during the day and at night. The game uses the clock of your DS or emulator.</p><ul>' +
      WALK.map(m => `<li>${EMOJI[m]} <b>${PERIOD[m]}</b>: ${PERIOD_TIME[m]}${m === now ? ' <span class="badge b-now">Now</span>' : ''}</li>`).join('') +
      '</ul><p>The “Now” label on route pages uses your phone’s clock.</p></div></div>';
    if (PT) {
      return time +
        '<div class="card"><h2>Fishing</h2><div class="prose"><ul>' +
        '<li>Levels depend on the place and the rod. Each place page lists them.</li>' +
        '<li>Not every cast gets a bite.</li>' +
        '<li>Old Rod: a Fisherman in the gate between Jubilife City and Route 218. Good Rod: Route 209. Super Rod: Fight Area, after the Elite Four.</li></ul></div></div>' +
        '<div class="card"><h2>Honey Trees</h2><div class="prose"><ul>' +
        '<li>Put Honey on a golden tree and come back after 6 hours. The Pokémon stays for up to a day.</li>' +
        '<li>Four of the trees can also have Munchlax (1% chance). Which four depends on your Trainer ID.</li>' +
        '<li>The Honey Tree list on a route page shows what each tree can have.</li></ul></div></div>' +
        '<div class="card"><h2>Swarms</h2><div class="prose"><p>After you get the National Pokédex, one place has a swarm each day. The TV news tells you where. Pokémon marked “Swarm” on a place page only appear during its swarm.</p></div></div>' +
        '<div class="card"><h2>Poké Radar</h2><div class="prose"><p>Professor Rowan gives you the Poké Radar in Sandgem Town once you have seen every Pokémon of the Sinnoh Pokédex. Pokémon listed under “Poké Radar” only appear in grass patches it shakes.</p></div></div>' +
        '<div class="card"><h2>Dual-slot</h2><div class="prose"><p>With Pokémon Ruby, Sapphire, Emerald, FireRed or LeafGreen in the Game Boy Advance slot of a DS or DS Lite, extra Pokémon appear on some routes after you get the National Pokédex. They are listed under “Dual-slot” on the place pages.</p></div></div>' +
        '<div class="card"><h2>Great Marsh and Trophy Garden</h2><div class="prose"><ul>' +
        '<li>Some Great Marsh Pokémon change every day. The list is different before and after the National Pokédex.</li>' +
        '<li>Trophy Garden: after the National Pokédex, Mr. Backlot tells you about a Pokémon that appears in his garden that day.</li></ul></div></div>' +
        '<div class="card"><h2>Levels and rates</h2><div class="prose"><ul>' +
        '<li>Encounter rates and levels come from the game’s own data.</li>' +
        '<li>A level range is the lowest and highest level you can meet.</li>' +
        '<li>The shiny rate is 1/8192.</li>' +
        '<li>Trade evolutions need a trade. Each Pokémon’s evolution section says how it evolves.</li></ul></div></div>';
    }
    return time +
      '<div class="card"><h2>Fishing</h2><div class="prose"><ul>' +
      '<li>Fishing levels are fixed: Old Rod Lv. 10, Good Rod Lv. 25, Super Rod Lv. 50. On Routes 225 to 230 the Super Rod gives Lv. 65.</li>' +
      '<li>Every cast gets a bite.</li>' +
      '<li>Old Rod: Route 218 (gift from a Fisherman). Good Rod: Route 209. Super Rod: Snowpoint City.</li>' +
      '<li>Resort Area: surfing and fishing give a Magikarp of any level from 1 to 100.</li></ul></div></div>' +
      '<div class="card"><h2>Honey Trees</h2><div class="prose"><p>Honey Trees give an encounter straight away after you put Honey on them. The Honey Tree list on a route page shows what you can find there.</p></div></div>' +
      '<div class="card"><h2>Poké Radar</h2><div class="prose"><p>Professor Rowan gives you the Poké Radar early, in Sandgem Town. Pokémon listed under “Poké Radar” only show up in grass patches with yellow sparkles (not the shiny sparkles).</p></div></div>' +
      '<div class="card"><h2>Levels and rates</h2><div class="prose"><ul>' +
      '<li>A level range is the lowest and highest level you can meet. Many Pokémon only appear at one level.</li>' +
      '<li>Encounter rates and levels come from the files of Renegade Platinum itself.</li>' +
      '<li>The shiny rate is 1/512 unless you used the normal shiny rate patch.</li></ul></div></div>' +
      '<div class="card"><h2>Evolution changes</h2><div class="prose"><p>Every trade evolution also works with an item or a level-up now, and a few other evolutions changed. They are marked “RP change” in each Pokémon’s evolution section, with where to find the item.</p></div></div>' +
      '<div class="card"><h2>Complete and Classic</h2><div class="prose"><p>Complete is the standard patch, with Drayano’s base stat buffs and new type changes. Classic leaves those out. Switch in More, or on any Pokémon page that differs.</p></div></div>';
  }

  const noteCard = (title, items) => `<div class="card"><h2>${title}</h2><div class="prose">` +
    (Array.isArray(items) ? `<ul>${items.map(x => `<li>${x}</li>`).join('')}</ul>` : `<p>${items}</p>`) + '</div></div>';
  function renderNotes3() {
    const rates = ['Encounter rates and levels come from the game’s own data.', 'A level range is the lowest and highest level you can meet.',
      'The shiny rate is 1/8192.', 'Trade evolutions need a trade. Each Pokémon’s evolution section says how it evolves.'];
    const moves = 'In these games the type decides if a move is physical or special. Normal, Fighting, Flying, Poison, Ground, Rock, Bug, Ghost and Steel moves are physical. All others are special.';
    if (EM) {
      return noteCard('The clock', ['Wild Pokémon are the same at any time of day.',
        'Eevee evolves into Espeon from 12:00 to 23:59 and into Umbreon from 0:00 to 11:59.',
        'Shoal Cave has high tide from 9:00 to 14:59 and from 21:00 to 2:59. The rest of the time it has low tide.',
        'If the battery in your cartridge is empty, the clock stands still. An emulator has its own clock.']) +
        noteCard('Fishing', [`${encIcon('old')} Old Rod: a Fisherman in Dewford Town.`, `${encIcon('good')} Good Rod: a Fisherman on Route 118.`, `${encIcon('super')} Super Rod: a house in Mossdeep City.`]
          .map(x => x.replace(/<\/span> /, '</span><span>') + '</span>')) +
        noteCard('Feebas', 'Feebas only bites on six water tiles of Route 119, with any rod. On those tiles every second bite is a Feebas. The tiles change when the trendy phrase in Dewford Town changes.') +
        noteCard('Mass outbreaks', 'Some days the TV reports an outbreak. On that route every second wild Pokémon in the grass is then the outbreak Pokémon. Place pages list it as “Mass outbreak”.') +
        noteCard('Places that come and go', ['Mirage Tower on Route 111 is only there on some visits. It falls down for good once you take a fossil.',
          'Mirage Island on Route 130 is only there on some days.', 'Marine Cave and Terra Cave move to another place each time. The Weather Institute on Route 119 tells you where.']) +
        noteCard('Trainers', ['Many trainers want a rematch later in the story, with stronger teams. Their page lists each team.',
          'Gym Leaders have rematches after you beat the Champion. Their teams are under Trainers → Gym Leaders.',
          'Two trainers who see you at the same time fight you together in a double battle. The app does not mark those pairs.']) +
        noteCard('Physical and special', moves) + noteCard('Levels and rates', rates);
    }
    const v = VERSIONS.map(x => esc(x[1])), O = GAME === 'fro';
    return (O ? '' : noteCard(`${v[0]} and ${v[1]}`, [`Some wild Pokémon only appear in one version. Place pages mark them “${v[0]}” or “${v[1]}”.`,
      'The prizes of the Game Corner and three trades differ too.', 'Deoxys has its Attack Forme in FireRed and its Defense Forme in LeafGreen.',
      'Trainers, items and maps are the same in both.', 'Pick your version in More or on the Trainers page. The app then hides what only the other version has.'])) +
      noteCard('Fishing', ['Old Rod: a house in Vermilion City.', 'Good Rod: a house in Fuchsia City.', 'Super Rod: a house on Route 12.'].map((x, i) => `${encIcon(['old', 'good', 'super'][i])}<span>${x}</span>`)) +
      noteCard('Hidden items', ['An aide in the gate east of Vermilion City gives you the Itemfinder once you have caught 30 Pokémon.',
        'Some items only the Itemfinder can find, when you stand right on them. The map says so.']) +
      (O ? '' : noteCard('No clock', 'FireRed and LeafGreen have no clock. Wild Pokémon are always the same, and Eevee cannot evolve into Espeon or Umbreon there.') +
      noteCard('Sevii Islands', ['You go to the first three islands after you beat the Gym in Cinnabar.', 'The other islands open after the Hall of Fame, once you have the National Pokédex.',
        'Navel Rock and Birth Island need tickets that Nintendo gave out at events.'])) +
      noteCard('Rematches', 'With the Vs. Seeker from Vermilion City you can battle many trainers again. Their page lists each team.') +
      noteCard('Physical and special', moves) + noteCard('Levels and rates', rates);
  }

  // Diamond / Pearl, HeartGold / SoulSilver, Ruby / Sapphire and the Game Boy games
  const li = (k, t) => `${encIcon(k)}<span>${t}</span>`;
  const versionNote = extra => (VERSIONS.length ? noteCard(`${esc(VERSIONS[0][1])} and ${esc(VERSIONS[1][1])}`, [`Some wild Pokémon only appear in one version. Place pages mark them “${esc(VERSIONS[0][1])}” or “${esc(VERSIONS[1][1])}”.`].concat(extra,
    'Pick your version in More or on the Trainers page. The app then hides what only the other version has.')) : '');
  const timeNote = () => { const now = zNow(); return noteCard('Time of day', TIMES.map(z => `${EMOJI[TIME[z]]} <b>${zName(z)}</b>: ${TIME_HOURS[z]}${z === now ? ' <span class="badge b-now">Now</span>' : ''}`)
    .concat(`Many places have different Pokémon at each time. The game uses ${GEN2 ? 'its own clock' : 'the clock of your DS or emulator'}, the “Now” label your phone’s clock.`)); };
  const ratesNote = odds => noteCard('Levels and rates', ['Encounter rates and levels come from the game’s own data.', 'A level range is the lowest and highest level you can meet.']
    .concat(odds ? ['The shiny rate is 1/8192.'] : [], (LEG ? 'Nobody has to trade.' : 'Trade evolutions need a trade.') + ' Each Pokémon’s evolution section says how it evolves.'));
  const splitNote = () => noteCard('Physical and special', YEL ? 'The type decides if a move is physical or special. Normal, Fighting, Flying, Poison, Ground, Rock and Bug moves are physical. All others use the Special stat, Ghost moves too. In Yellow they were physical.'
    : CRL ? 'The type decides if a move is physical or special. Normal, Fighting, Flying, Poison, Ground, Rock, Bug, Steel and Dark moves are physical. All others are special. In Crystal it was the other way round for Dark and Ghost.'
    : GEN1 ? 'The type decides if a move is physical or special. Normal, Fighting, Flying, Poison, Ground, Rock, Bug and Ghost moves are physical. All others use the Special stat.'
    : 'In these games the type decides if a move is physical or special. Normal, Fighting, Flying, Poison, Ground, Rock, Bug, Ghost and Steel moves are physical. All others are special.');
  const dvNote = () => noteCard('DVs and Stat Exp.', ['Pokémon have DVs from 0 to 15 in place of IVs. The HP DV follows from the other four, and there are no natures or abilities.',
    GEN1 ? 'There is one Special stat for attack and defense.' : 'Sp. Atk and Sp. Def share one DV.',
    'Every battle adds the base stats of the beaten Pokémon to your Pokémon’s Stat Exp., up to 65535 for each stat. There is no limit for all stats together.',
    `When you add a Pokémon to a run, type in its level and stats. The app works out the DVs.`]);
  // Heartfelt Gold: HeartGold's world with the rules of the newest games
  function notesHfg() {
    const undone = uniq([].concat.apply([], D.tutors.map(t => t[2].map(x => x[0])))).filter(i => /undone/.test(MOVES[i][8] || '')).map(i => MOVES[i][0]);
    return noteCard('Level cap', ['Your Pokémon cannot grow past the level cap. It starts at 18, and a win raises it to the number behind the name.',
      '<b>Johto</b>: Falkner 24, Bugsy 29, Whitney 34, Morty 38, Chuck 42, Jasmine 45, Pryce 50, Clair 65.', '<b>Pokémon League</b>: Will 67, Koga 68, Bruno 70, the Champion 72.',
      '<b>Kanto</b>: Lt. Surge 74, Sabrina 76, Misty 78, Erika 80, Janine 82, Brock 84, Blaine 86, Blue 94.', '<b>League again</b>: Karen 98, the Champion 100.',
      'An assistant in most Pokémon Centers tells you the cap and can lower it, raise it or switch it off.', 'The upper floor of Professor Elm’s lab has 999 Rare Candies.']) +
      noteCard('Mega Evolution', ['Mr. Pokémon on Route 30 gives you the Mega Ring. A Pokémon of yours that holds its Mega Stone can then Mega Evolve, one in each battle.',
        'Many trainers do it too, with the first such Pokémon that moves. Their pages show the Mega form and its stats.',
        'The calculator uses the Mega form when the stone is held. Tap the other name there to see the Pokémon without it.']) +
      noteCard('Forms', ['Regional forms have their own places, stats, moves and evolutions. Tap a form on a Pokémon’s page to see them.', 'A few forms cannot be had in this version of the game. Their pages say so.',
        'Deerling and Sawsbuck look like the season, and it changes every month. January is spring, February summer, March autumn, April winter, then it starts again.']) +
      noteCard('Battle rules', ['Battles follow the rules of the newest games, with the Fairy type, terrain and snow. The calculator also knows where the hack differs.',
        'Your Pokémon with full friendship are harder to hit. Moves have 10 points less accuracy against them, unless they never miss.', 'Wide Lens raises accuracy by 21%, not by 10%. Tinted Lens raises the damage of resisted hits by 25%, not by 100%.',
        'Assurance, Avalanche, Barb Barrage, Fickle Beam, Infernal Parade and Revenge never do double damage. Rage Fist always has 50 power.', 'Raging Bull and Revelation Dance are always Normal-type moves.',
        `Some moves do not work yet in this version of the game. Pokémon do not learn them by level and battles refuse to use them. Move tutors still offer ${undone.slice(0, -1).join(', ')} and ${undone[undone.length - 1]}.`]) +
      noteCard('More battles', ['Every Gym Leader, the Elite Four and the Champion offer a second, harder battle right after the first one.', 'Gym Leaders battle you again in the Fighting Dojo in Saffron City, with teams at Lv. 90.',
        'Many trainers give you their number and call you for a rematch, with stronger teams. Their page lists each team.']) +
      timeNote() + noteCard('Fishing', [li('old', 'Old Rod: the Pokémon Center on Route 32.'), li('good', 'Good Rod: a house in Olivine City.'), li('super', 'Super Rod: a house on Route 12.')]) +
      noteCard('Headbutt', ['A tutor in Ilex Forest teaches Headbutt. Use it on the trees next to the path.', 'Which trees hold common, rare or no Pokémon depends on your Trainer ID. A tree stays the way it is for the whole game.', 'Special trees are few and grow in places you can only reach later.']) +
      noteCard('Empty spots in the game’s lists', ['At night the Good Rod and the Super Rod have empty spots in New Bark Town, Cherrygrove City, Ecruteak City, Celadon City, Union Cave, Ilex Forest, Dragon’s Den, the Lake of Rage and on Routes 34 and 35.',
        'The Hoenn Sound and the Sinnoh Sound on the radio, and mass outbreaks, only bring Pokémon to Violet City. In all other places their spots are empty.', 'The app leaves the empty spots out, so those rates add up to less than 100%.']) +
      noteCard('Safari Zone', ['You pick six areas. Each has its usual Pokémon and more that need blocks you place there.', 'Under “with blocks” each Pokémon shows the blocks it needs. The blocks count for more the longer an area stands.']) +
      noteCard('TMs and HMs', 'TMs can be used again and again, and Pokémon can forget HM moves.') + tutorsCard() +
      noteCard('Levels and rates', ['Encounter rates and levels come from the game’s own data.', 'A level range is the lowest and highest level you can meet.', 'The shiny rate is 1/8192.', 'No evolution needs a trade. Each Pokémon’s evolution section says how it evolves.']);
  }
  function renderNotesNew() {
    if (HFG) return notesHfg();
    if (DP) {
      return timeNote() + versionNote(['The Pokémon of Mt. Coronet’s Spear Pillar is Dialga in Diamond and Palkia in Pearl.', 'Electabuzz, Magmar and their families hold their evolution items at other rates in each version.', 'Trainers, items and maps are the same in both.']) +
        noteCard('Fishing', [li('old', 'Old Rod: a Fisherman in the gate between Jubilife City and Route 218.'), li('good', 'Good Rod: Route 209.'), li('super', 'Super Rod: Fight Area, after the Elite Four.')]) +
        noteCard('Honey Trees', ['Put Honey on a golden tree and come back after 6 hours. The Pokémon stays for up to a day.', 'Four of the trees can also have Munchlax. Which four depends on your Trainer ID.']) +
        noteCard('After the National Pokédex', ['<b>Swarms</b>: each day one place has a swarm. The TV news tells you where.', '<b>Poké Radar</b>: Professor Rowan gives it to you in Sandgem Town. Pokémon listed under it only appear in grass patches it shakes.',
          '<b>Dual-slot</b>: a Pokémon GBA game in the second slot of a DS or DS Lite brings extra Pokémon to some routes.', '<b>Trophy Garden</b>: Mr. Backlot tells you about a Pokémon that appears in his garden that day.']) +
        noteCard('Great Marsh', 'Some of its Pokémon change every day. The list is different before and after the National Pokédex.') + ratesNote(true);
    }
    if (HG) {
      const SG = GAME === 'sgss';
      return timeNote() + versionNote(['Ho-Oh and Lugia are in both versions. The one on the cover comes in the story at Lv. ' + (SG ? 50 : 45) + ', the other one later at Lv. 70.'].concat(SG ? [] : ['Voltorb Flip prizes differ too: Ekans in HeartGold, Sandshrew in SoulSilver.', 'Trainers and maps are the same in both. Rock Smash finds other items in the Cliff Cave and the Ruins of Alph.'])) +
        noteCard('Fishing', [li('old', 'Old Rod: the Pokémon Center on Route 32.'), li('good', 'Good Rod: a house in Olivine City.'), li('super', 'Super Rod: a house on Route 12.')]) +
        noteCard('Headbutt', ['A tutor in Ilex Forest teaches Headbutt. Use it on the trees next to the path.', 'Which trees hold common, rare or no Pokémon depends on your Trainer ID. A tree stays the way it is for the whole game.', 'Special trees are few and grow in places you can only reach later.']) +
        noteCard('Swarms and the radio', ['Some days a place has a swarm. The Pokégear radio or a phone call tells you where.', 'After the National Pokédex, the Pokémon Music channel plays the Hoenn Sound on Wednesday and the Sinnoh Sound on Thursday. They replace some of the wild Pokémon in the grass.',
          'Place pages list only the Pokémon that come on top.']) +
        noteCard('Safari Zone', ['You pick six areas. Each has its usual Pokémon and more that need blocks you place there.', 'Under “with blocks” each Pokémon shows the blocks it needs. The blocks count for more the longer an area stands.']) +
        noteCard('Rematches', ['Many trainers give you their number and call you for a rematch, with stronger teams. Their page lists each team.', 'Gym Leaders battle you again in the Fighting Dojo in Saffron City. Their teams are under Trainers → Gym Leaders.']) +
        noteCard('Pokéwalker', 'The Pokémon of the Pokéwalker courses are not in the app.') + tutorsCard() + ratesNote(true);
    }
    if (RS) {
      return versionNote(['You face Team Magma in Ruby and Team Aqua in Sapphire.', 'Groudon is in Ruby, Kyogre in Sapphire. Latios roams Hoenn in Ruby, Latias in Sapphire.', 'Items and most trainers are the same in both.']) +
        noteCard('The clock', ['Wild Pokémon are the same at any time of day.', 'Eevee evolves into Espeon from 12:00 to 23:59 and into Umbreon from 0:00 to 11:59.', 'Shoal Cave has high tide from 9:00 to 14:59 and from 21:00 to 2:59. The rest of the time it has low tide.',
          'If the battery in your cartridge is empty, the clock stands still. An emulator has its own clock.']) +
        noteCard('Fishing', [li('old', 'Old Rod: a Fisherman in Dewford Town.'), li('good', 'Good Rod: a Fisherman on Route 118.'), li('super', 'Super Rod: a house in Mossdeep City.')]) +
        noteCard('Feebas', 'Feebas only bites on six water tiles of Route 119, with any rod. On those tiles every second bite is a Feebas. The tiles change when the trendy phrase in Dewford Town changes.') +
        noteCard('Mass outbreaks', 'Some days the TV reports an outbreak. On that route every second wild Pokémon in the grass is then the outbreak Pokémon. Place pages list it as “Mass outbreak”.') +
        noteCard('Mirage Island', 'Mirage Island on Route 130 is only there on some days.') +
        noteCard('Rematches', 'Many trainers want a rematch later in the story, with stronger teams. Their page lists each team.') + splitNote() + ratesNote(true);
    }
    if (GEN2) {
      return timeNote() + versionNote(['Ho-Oh and Lugia are in both versions. The one on the cover comes in the story at Lv. 40, the other one later at Lv. 70.', 'The Game Corner in Goldenrod City has Ekans in Gold and Sandshrew in Silver.', 'Trainers, items and maps are the same in both.']) +
        noteCard('Fishing', [li('old', 'Old Rod: the Pokémon Center on Route 32.'), li('good', 'Good Rod: a house in Olivine City.'), li('super', 'Super Rod: a house on Route 12.')]) +
        noteCard('Headbutt', 'A man in Ilex Forest gives you TM02 Headbutt. Which trees hold common, rare or no Pokémon depends on your Trainer ID.') +
        noteCard('Swarms', 'Some trainers whose phone number you have call you when a place has a swarm. The swarm lists only count until the end of that day.') +
        noteCard('Weekdays', ['The Bug-Catching Contest is on Tuesday, Thursday and Saturday.', 'Some gifts, people and shops are only there on one day of the week. The map says so.']) +
        noteCard('Rematches', 'Trainers with your phone number call you for a rematch, with stronger teams. Their page lists each team.') +
        dvNote() + noteCard('Shiny Pokémon', 'A Pokémon is shiny if its Defense, Speed and Special DVs are 10 and its Attack DV is 2, 3, 6, 7, 10, 11, 14 or 15. That is 1 in 8192.') + splitNote() + ratesNote(false);
    }
    return versionNote(['The Game Corner in Celadon City has other prizes in each version.', 'Trainers, items and maps are the same in both.']) +
      (YE ? noteCard('Pikachu', ['Pikachu walks behind you and does not want to evolve. A Thunder Stone has no effect on it.', 'Bulbasaur, Charmander and Squirtle are gifts later in the story. Place pages list them.']) +
        noteCard('Your rival’s Eevee', ['It evolves by how your first two battles against him went.', 'Jolteon if you won both, Flareon if you won one of them or skipped the one on Route 22, Vaporeon if you lost both or lost the first and skipped the second.']) : '') +
      (YEL ? noteCard('Fishing', [li('old', 'Old Rod: the Poké Mart in Viridian City.'), li('good', 'Good Rod: a house in Vermilion City.'), li('super', 'Super Rod: a house on Route 12.')]) : '') +
      (YEL ? '' : noteCard('Fishing', [li('old', 'Old Rod: a house in Vermilion City. It only catches Magikarp at Lv. 5.'), li('good', 'Good Rod: a house in Fuchsia City. It catches Goldeen and Poliwag at Lv. 10.'), li('super', 'Super Rod: a house on Route 12. Its Pokémon depend on the place.')])) +
      noteCard('Hidden items', 'An aide on the upper floor of the gate on Route 11 gives you the Itemfinder once you have caught 30 Pokémon.') +
      (YEL ? noteCard('Battle rules', ['Ghost moves are super effective on Psychic Pokémon. Poison is super effective on Bug, but Bug no longer on Poison.',
        'The faster a Pokémon’s species, the more often it lands critical hits. Slash, Razor Leaf, Karate Chop and Crabhammer are eight times as likely to.',
        'Focus Energy and Dire Hit now work. They make critical hits four times as likely.', 'Razor Wind and Skull Bash hit at once, and the user rests in the next turn. Sky Attack hits at once.', 'Self-Destruct has power 200, Explosion 250.',
        'The stat moves of your opponents no longer miss 1 time in 4.', 'There are no held items and no weather.']) : '') +
      (YEL ? '' : noteCard('Old battle rules', ['Ghost moves have no effect on Psychic Pokémon. Bug and Poison are super effective against each other.', 'The faster a Pokémon’s species, the more often it lands critical hits. Slash, Razor Leaf, Karate Chop and Crabhammer almost always do with a fast Pokémon.',
        'Moves with 100% accuracy can still miss, 1 time in 256.', 'There are no held items and no weather.'])) +
      dvNote() + splitNote() + ratesNote(false);
  }

  // Black 2 / White 2: difficulty, Hidden Grottoes, tutors
  function notesB2() {
    const card = (t, a) => `<div class="card"><h2>${t}</h2><div class="prose"><ul>${a.map(x => `<li>${x}</li>`).join('')}</ul></div></div>`;
    const R = GAME === 'bb2r', H = GAME === 'bb2';
    return card('Easy Mode and Challenge Mode', R ? [
      'You pick a difficulty at the start of the game. The key bearer next to your home gives you all the keys.',
      '<b>Easy Mode</b> has the teams of Normal Mode at lower levels.',
      'In <b>Challenge Mode</b> every Gym Leader has six Pokémon, and important battles can be double or triple battles. Trainers lists those teams as “Challenge Mode”.',
      'Other trainers are up to 7 levels higher in Challenge Mode. The app shows them for Normal Mode.'] : H ? [
      'The hack gives you both keys near the start. Save the game once before you get them, or they are not kept.',
      'In Normal Mode the Gym Leaders have three to five Pokémon, in Challenge Mode six. Trainers lists those teams as “Challenge Mode”.',
      'The app shows the other trainers for Normal Mode.'] : [
      'You unlock a mode with a key from the Unova Link menu. White 2 gets the Easy Key and Black 2 the Challenge Key, after you beat the Champion. You can send a key to another game.',
      'In Challenge Mode the Gym Leaders, the Elite Four and the Champion have other teams. Trainers lists them as “Challenge Mode”.',
      'The levels of the other trainers are a little higher in Challenge Mode and a little lower in Easy Mode. The app shows them for Normal Mode.']) +
    card('Hidden Grottoes', [
      'A Hidden Grotto is a small clearing behind trees that you enter from a route. It holds a Pokémon, an item or nothing.',
      'Pokémon from a grotto have their hidden ability. Place pages list them under Special Pokémon.',
      'After you take what is inside, the grotto can fill up again. The chance goes up the more you walk.']) +
    tutorsCard();
  }
  // Move tutors with prices: shards in Black 2 / White 2, Battle Points in HeartGold / SoulSilver
  const tutorsCard = () => `<div class="card"><h2>Move tutors</h2><div class="prose">${D.tutors.map(t => `<p><b>${esc(t[0])}</b>, for ${t[1] === 'BP' ? 'Battle Points' : t[1] ? esc(t[1]) + 's' : 'free'}</p>` +
      (t[1] ? `<ul>${t[2].map(x => `<li>${esc(MOVES[x[0]][0])} <small class="muted">${x[1]}</small></li>`).join('')}</ul>` : `<p class="muted">${t[2].map(x => esc(MOVES[x[0]][0])).sort().join(', ')}</p>`)).join('')}</div></div>`;

  function renderNotes5() {
    const now = nowSeason();
    const BB = GAME === 'bbvw';
    const v = VERSIONS.map(x => x[1]);
    let h = '<div class="card"><h2>Seasons</h2><div class="prose"><p>The season changes at the start of every month. Some places have other wild Pokémon in some seasons, and Deerling and Sawsbuck change their look.</p><ul>' +
      SEASONS.map(z => `<li>${SEASON_EMOJI[z]} <b>${SEASON[z]}</b>: ${SEASON_MONTHS[z]}${z === now ? ' <span class="badge b-now">Now</span>' : ''}</li>`).join('') +
      '</ul><p>Place pages list a season under the table it applies to. The “Now” label uses your phone’s calendar.</p></div></div>';
    h += `<div class="card"><h2>${esc(v[0])} and ${esc(v[1])}</h2><div class="prose"><ul>` +
      `<li>Some wild Pokémon only appear in one version. Place pages mark them “${esc(v[0])}” or “${esc(v[1])}”.</li>` +
      (B2 ? '<li>The Black Tower is in Black 2 and the White Treehollow in White 2. N has Zekrom in Black 2 and Reshiram in White 2.</li>'
        : `<li>The Opelucid City Gym Leader is Drayden in ${esc(v[0])} and Iris in ${esc(v[1])}, and N’s last team differs too.</li>`) +
      `<li>Black City is only in ${esc(v[0])}, White Forest only in ${esc(v[1])}.</li>` +
      '<li>Pick your version in More or on the Trainers page. The app then hides what only the other version has.</li></ul></div></div>';
    h += '<div class="card"><h2>Rustling grass, dust clouds and ripples</h2><div class="prose"><ul>' +
      `<li>${encIcon('shake')} <b>Rustling grass</b>: grass that shakes while you walk. Walk into it for a Pokémon from the “Rustling grass” list.</li>` +
      `<li>${encIcon('dust')} <b>Dust clouds</b>: in caves. They hold a wild Pokémon or an item.</li>` +
      `<li>${encIcon('shadow')} <b>Flying shadows</b>: shadows on the bridges. Walk into one for a flying Pokémon.</li>` +
      `<li>${encIcon('surf2')} <b>Rippling water</b>: surf or fish into the ripples for the “Rippling water” and “Fishing in ripples” lists.</li>` +
      `<li>${encIcon('dark')} <b>Dark grass</b>: tall, dark grass that can start a double battle.</li></ul></div></div>`;
    if (B2) h += notesB2();
    if (!HACK) {
      h += '<div class="card"><h2>Mass outbreaks</h2><div class="prose"><ul>' +
        '<li>After you get the National Pokédex, the signs in the route gates tell you when a route has an outbreak.</li>' +
        '<li>On that route, 40% of the wild Pokémon in the grass are the outbreak Pokémon, at Lv. ' + (B2 ? 40 : 15) + ' to 55.</li>' +
        '<li>Place pages list it as “Mass outbreak”. Four routes have a different Pokémon in ' + esc(v[0]) + ' and in ' + esc(v[1]) + '.</li></ul></div></div>';
    }
    h += '<div class="card"><h2>Fishing</h2><div class="prose"><p>There is one rod, the Super Rod. Fishing in rippling water has its own list.</p></div></div>';
    h += '<div class="card"><h2>Levels and rates</h2><div class="prose"><ul>' +
      '<li>A level range is the lowest and highest level you can meet.</li>' +
      (BB ? '<li>Species and rates come from Drayano’s Wild Pokémon document. It does not list levels, so the levels are those of Black and White.</li>' +
        '<li>A few lists in the document do not add up to 100%: Chargestone Cave B2F, Victory Road outside and the rustling grass on Route 12.</li>'
        : '<li>Encounter rates and levels come from the game’s own data.</li>' + (HACK ? '' : '<li>The shiny rate is 1/8192.</li>')) +
      (HACK && !BB ? '' : '<li>Trade evolutions need a trade unless the evolution section says otherwise.</li>') + '</ul></div></div>';
    if (BB) {
      h += '<div class="card"><h2>Changes in Blaze Black and Volt White</h2><div class="prose"><ul>' +
        '<li>Pokémon pages show the hack’s base stats, types, abilities and moves. The “Compare with Black / White” button shows what Drayano changed.</li>' +
        '<li>Trade evolutions and some other evolutions work another way. Each one is marked “BBVW change” in the evolution section.</li>' +
        '<li>Gym Leaders can be fought again after the Hall of Fame. Their teams are under Trainers → Gym Leaders.</li>' +
        '<li>The hack comes as a full and a “clean” patch. The app follows the full one.</li></ul></div></div>';
    }
    return h;
  }

  // ---------------------------------------------------------------- item map
  // Top-down pictures of the maps (tiles from tools/build_map.py) with every item ball and hidden item.
  // Only games whose own ROM the map was drawn from have one (games.js: map)
  const MAPD = (GI.map && window.MAPDATA) || null;
  const REGION = (MAPD && MAPD.region) || 'Sinnoh';
  const MAPS = MAPD ? MAPD.maps : [];
  const MAP_BY_ID = {};
  // The map also shows the trainers. Maps with trainers only (tro) belong to that view alone.
  // Platinum shares its map with Renegade Platinum and has its own marks there (tp)
  const trList = m => (PT ? m.tp : m.tr) || [];
  const TRV = MAPS.some(m => trList(m).length);
  MAPS.forEach((m, i) => { m.i = i; if (!m.tro || TRV) MAP_BY_ID[m.id] = m; });
  const OW = (MAPD && MAP_BY_ID[MAPD.main || 'sinnoh']) || null;
  // Gold, Silver and Crystal have a second region with a map of its own
  const isOW = m => m === OW || (GEN2 && m.id === 'kanto');
  const OW_LONG = GEN2 ? 'Johto (cities, routes)' : TABLES ? REGION + ' (cities, routes, sea)' : REGION + ' (towns, routes, lakes)';
  // Black City and the White Forest: only one of them is in the player's version
  const mapsNow = () => MAPS.filter(m => sideOk(m.v) && !m.tro);
  const doorTo = d => { const a = [].concat(d[2]), b = a.filter(i => sideOk(MAPS[i].v)); return b.length ? b : a; };
  const money = n => '$' + String(n).replace(/\B(?=(\d{3})+$)/g, ',');
  const itemPrice = (e, x) => x[2] == null ? '' : e.ex.g === 'bp' ? x[2] + ' BP' : e.ex.g === 'coin' ? x[2] + ' Coins' : e.ex.g === 'powder' ? x[2] + ' Berry Powder' : e.ex.g === 'buena' ? x[2] + ` point${x[2] === 1 ? '' : 's'}` : money(x[2]) + (x[3] ? ` with ${x[3]} Badge${x[3] === 1 ? '' : 's'}` : '');
  const tmName = n => { const t = /^[TH]M\d\d\d?$/.test(n) && D.tms && D.tms[n]; return t ? `${n} ${t.move}` : n; };
  // Markers of the open game, both read from the games' own files. kind: 0 item ball, 1 hidden item,
  // 2 a person gives it, 3 a story event, 4 a person sells it, 5 a Type Master (Renegade Platinum), 6 a Berry tree (Emerald).
  // items: [[name, quantity], ...]; was: Platinum's item at this spot; room: the house or cave without a
  // map of its own that a mark at a door stands for (k: number in the row under the door, n: its length).
  // For sale: [name, quantity, price, Badges needed]; ex: { g: kind of shop or gift, t: a note, v: version }
  const MK_BALL = 0, MK_HIDDEN = 1, MK_GIFT = 2, MK_EVENT = 3, MK_SELL = 4, MK_BATTLE = 5, MK_BERRY = 6;
  const TREE = HG || GEN2 ? 'Fruit tree' : 'Berry tree', TREES = RS || EM || HG || GEN2;
  const MK_NAME = ['item ball', 'hidden', 'gift', 'story event', 'for sale', 'Type Master', TREE.toLowerCase()];
  function mapMarks(m) {
    if (m.marks) return m.marks;
    m.marks = PT ? m.items.map((it, i) => ({ m: m, i: i, x: it[0], z: it[1], kind: it[2], h: !!it[2], ex: {}, items: [[it[3], it[4]]], name: it[3], q: it[4], p: it[5] }))
      : m.rp.map((it, i) => ({ m: m, i: i, x: it[0], z: it[1], kind: it[2], h: it[2] === MK_HIDDEN, items: it[3], name: it[3][0][0], q: it[3][0][1], p: it[4],
        ex: it[9] || {}, was: it[5] || null, row: !!it[6], room: it[6] || '', k: it[7], n: it[8] })).filter(e => sideOk(e.ex.v));
    return m.marks;
  }
  let ALLMARKS = null;
  const allMarks = () => ALLMARKS || (ALLMARKS = mapsNow().reduce((a, m) => a.concat(mapMarks(m)), []));
  const markKeys = e => e.items.map(x => itemKey(x[0]));
  const markLabel = e => tmName(e.name) + (e.items.length > 1 ? ` + ${e.items.length - 1} more` : '');
  const markWhere = e => isOW(e.m) ? (LOC[e.p] ? LOC[e.p].name : e.m === OW ? REGION : e.m.name) : e.m.name;
  const markHref = e => `#/map/${e.m.id}/${e.who ? 't' : ''}${e.i}`;
  // Does the mark match the search (a key from norm())?
  function markHit(e, q) {
    if (e.who) return e.who.some(w => norm(whoName(w)).indexOf(q) >= 0 || norm(w.t.n).indexOf(q) >= 0 || (q.length > 1 && whoMons(w).some(s => norm(mon(s.p).name).indexOf(q) >= 0)));
    return e.items.some(x => norm(tmName(x[0])).indexOf(q) >= 0);
  }
  // The map that shows a place best: the overworld when the place has its name there
  function placeMap(pid) {
    const L = mapsNow(), ow = OW && L.filter(m => isOW(m) && m.labels.some(lb => lb[3] === pid))[0];
    if (ow) return ow;
    return L.find(m => m.places.indexOf(pid) >= 0 && mapMarks(m).length) || L.find(m => m.places.indexOf(pid) >= 0) || null;
  }
  const placeMarks = pid => allMarks().filter(e => e.p === pid);

  // ---- the trainer view
  // m.tr (Platinum: m.tp): [x, z, [trainer ids], place, 1 for a scene of the story, and at a door: the room, number in its row, its length]
  const TR_GROUP = {};
  if (TRV) {
    TR_GROUPS.forEach(g => g.list.forEach(t => { TR_GROUP[t.id] = g; }));
    Object.keys(TR_MATE).forEach(id => { if (!TR_GROUP[id]) TR_GROUP[id] = TR_GROUP[TR_MATE[id].t.id]; });
  }
  const trMarkCache = new Map();
  function trMarks(m) {
    if (!trMarkCache.has(m)) {
      trMarkCache.set(m, trList(m).map((a, i) => {
        const who = [], seen = {};
        a[2].forEach(id => {
          const t = TR[id], g = TR_GROUP[id], b = t && t.b && BOSS[t.b], k = b ? b.id : g && g.list[0].id;
          if (!g || seen[k]) return;
          seen[k] = 1;
          who.push({ t: t, b: b, g: g });
        });
        return who.length ? { m: m, i: i, x: a[0], z: a[1], who: who, p: a[3], h: !!a[4], boss: who.some(w => w.b), row: !!a[5], room: a[5] || '', k: a[6], n: a[7] } : null;
      }).filter(Boolean));
    }
    return trMarkCache.get(m);
  }
  const whoName = w => (w.b ? bossName(w.b) : w.t.n);
  const whoImg = w => (w.b ? bossImg(w.b) : trSprite(w.t));
  const whoHref = w => (w.b ? '#/boss/' + w.b.id : '#/trainer/' + encodeURIComponent(w.g.list[0].id));
  const whoMons = w => (w.b ? bossMons(w.b) : trMons(w.t));
  const trMaps = () => MAPS.filter(m => sideOk(m.v));
  // Where a trainer or a boss stands on the map (null: not on it)
  function trSpot(id, bid) {
    if (!TRV) return null;
    for (const m of trMaps()) {
      const e = trMarks(m).find(x => x.who.some(w => (bid ? w.b && w.b.id === bid : w.t.id === id || (!w.b && w.g.list[0].id === id))));
      if (e) return e;
    }
    return null;
  }
  const spotLink = e => (e ? `<a class="bh-map" href="${markHref(e)}">${ICON.map}Show on the map</a>` : '');
  const trMode = k => TRV && (k || MV.mode) === 'tr';
  const mapModeOf = (m, r) => (m.tro ? 'tr' : r.mode || MV.mode);
  // What the map shows now: items or trainers
  const viewMarks = m => (trMode() ? trMarks(m) : mapMarks(m));
  const viewMaps = () => (trMode() ? trMaps().filter(m => m === OW || trMarks(m).length) : mapsNow());
  const viewAll = () => (trMode() ? trMaps().reduce((a, m) => a.concat(trMarks(m)), []) : allMarks());
  const viewDoors = m => (trMode() && m.td) || m.doors;
  const viewCount = (n, tr) => `${n} ${(tr == null ? trMode() : tr) ? 'trainer' : 'item'}${n === 1 ? '' : 's'}`;
  const markCount = (m, tr) => ((tr == null ? trMode() : tr) ? trMarks(m).reduce((n, e) => n + e.who.length, 0) : mapMarks(m).length);

  const MV = { mode: (TRV && store.get(gk('mapmode'), '')) || 'item', m: null, el: null, cv: null, ctx: null, entry: null, w: 0, h: 0, dpr: 1, s: 1, x: 0, y: 0, raf: 0,
    frame: 0, tiles: new Map(), ptr: new Map(), down: null, moved: false, pinch: null, sel: null, q: '', qk: '',
    lboxes: [], lastTap: null, ro: null };
  const MAP_BG = '#0f151c';
  const MARK_COL = ['#e53935', '#8e6cf0', '#43a047', '#00897b', '#f9a825', '#3949ab', '#d81b60'];
  const S_BIG = 0.45, S_MAX = 4;
  const DOOR_PATH = typeof Path2D === 'function' ? new Path2D('M9.5 6.5l6 5.5-6 5.5z') : null;
  let ATLAS = null;
  function atlas() {
    if (!ATLAS) {
      ATLAS = ICON_SETS.map(a => {
        const g = new Image();
        g.onload = mapDirty; g.src = a[1];
        return [a[0], g];
      });
    }
    return ATLAS;
  }
  const tileSrc = (m, lv, x, y) => `${MAPD.dir || 'map'}/${m.t || m.id}/${lv}/${x}_${y}.webp` + (location.protocol === 'file:' ? '' : '?v=' + MAPD.v);
  function tileSet(m) {
    if (!m.ts) {
      m.ts = new Set();
      m.ch.forEach(c => { for (let l = 0; l <= m.lv; l++) m.ts.add(l + '/' + (c[0] >> l) + '_' + (c[1] >> l)); });
    }
    return m.ts;
  }
  function mapTile(m, lv, x, y, load) {
    const k = (m.t || m.id) + '/' + lv + '/' + x + '_' + y; // t: the map that has the same pictures
    let t = MV.tiles.get(k);
    if (!t && load) {
      t = { img: new Image(), ok: false, use: 0, top: lv === m.lv };
      t.img.onload = () => { t.ok = true; mapDirty(); };
      t.img.src = tileSrc(m, lv, x, y);
      MV.tiles.set(k, t);
      if (MV.tiles.size > 240) {
        const old = [...MV.tiles.entries()].filter(a => !a[1].top && a[1].use < MV.frame).sort((a, b) => a[1].use - b[1].use);
        old.slice(0, MV.tiles.size - 180).forEach(a => MV.tiles.delete(a[0]));
      }
    }
    if (t) t.use = MV.frame;
    return t;
  }
  function mapDirty() { if (!MV.raf && MV.cv) MV.raf = requestAnimationFrame(mapDraw); }
  // the open map's view, for the tests: level-0 pixels at the top left, zoom
  window.rpMapView = () => MV.m && !MV.pending ? { id: MV.m.id, x: MV.x, y: MV.y, s: MV.s, w: MV.w, h: MV.h } : null;
  window.rpMapMarks = () => MV.m && !MV.pending ? viewMarks(MV.m).map(e => markXY(e).concat(e.i)) : null; // (for tests)

  function renderMap(r) {
    const m = MAP_BY_ID[r.id];
    const k = mapModeOf(m, r);
    if (k !== MV.mode) { MV.mode = k; MV.q = ''; }
    const tr = trMode();
    return `<div class="mapv${TRV ? ' two' : ''}" id="mapv">` +
      `<canvas class="map-cv" tabindex="0" aria-label="${esc(m.name)}: map with ${viewCount(markCount(m))}. Drag to move, pinch or scroll to zoom."></canvas>` +
      '<div class="map-top">' +
      `<button type="button" class="map-pick" data-mpick aria-label="Choose a map">${ICON.map}<span>${esc(m === OW ? REGION : m.name)}</span>${ICON.down}</button>` +
      `<div class="map-q">${searchBox('map-q', tr ? 'Find a trainer or Pokémon' : 'Find an item', MV.q)}</div>` +
      (TRV ? `<i class="map-brk"></i><div class="seg map-mode">${[['item', 'Items'], ['tr', 'Trainers']].map(x => `<button type="button" data-mmode="${x[0]}" aria-pressed="${MV.mode === x[0]}" class="${MV.mode === x[0] ? 'on' : ''}">${x[1]}</button>`).join('')}</div>` : '') + '</div>' +
      '<button type="button" class="map-hits" id="map-hits" hidden></button>' +
      '<div class="map-zoom"><button type="button" data-mz="in" aria-label="Zoom in">' + ICON.add + '</button>' +
      '<button type="button" data-mz="out" aria-label="Zoom out"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 13H5v-2h14v2z"/></svg></button>' +
      '<button type="button" data-mz="fit" aria-label="Show the whole map"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 15H3v4a2 2 0 0 0 2 2h4v-2H5v-4zM5 5h4V3H5a2 2 0 0 0-2 2v4h2V5zm14-2h-4v2h4v4h2V5a2 2 0 0 0-2-2zm0 16h-4v2h4a2 2 0 0 0 2-2v-4h-2v4z"/></svg></button></div>' +
      `<button type="button" class="map-legend" data-mlegend>${(tr ? [['tr', 'Trainer'], ['boss', 'Boss'], ['scene', 'Story battle'], ['door', 'Entrance']] : [['ball', 'Item ball'], ['hid', 'Hidden']].concat(PT ? [] : [['gift', 'Gift'], ['event', 'Event']], !PT && TABLES ? [['sell', 'Sale']] : [], !PT && TREES ? [['berry', HG || GEN2 ? 'Tree' : 'Berry']] : []))
        .map(x => `<span><i class="lg-${x[0]}"></i>${x[1]}</span>`).join('')}</button>` +
      '</div>';
  }

  // Only the games whose files the maps could be drawn from have one
  function renderNoMap() {
    const near = GAMES.order.filter(g => GAMES[g].map && GAMES[g].region === GI.region && g === GI.base)[0];
    return `<div class="empty-state">${ICON.map}<p class="es-t">No map for ${esc(gameName(GAME))}</p>` +
      '<p>The maps are drawn from the files of the games, and those of this one were not at hand. Its items are listed with their places.</p>' +
      `<a class="btn primary" href="#/more/items">${ICON.bag}<span>Item locations</span></a>` +
      (near ? `<p class="muted small">The places are the same as in ${esc(gameName(near))}, but the items differ. <button type="button" class="linkbtn" data-game="${near}">Open that map</button></p>` : '') + '</div>';
  }

  function mapMount(r, e) {
    const m = MAP_BY_ID[r.id], el = $('#mapv');
    if (!el || !m) return;
    MV.m = m; MV.el = el; MV.entry = e; MV.cv = $('canvas', el); MV.ctx = MV.cv.getContext('2d');
    MV.ptr.clear(); MV.pinch = null; MV.sel = null; MV.lastTap = null; MV.w = MV.h = 0;
    MV.pending = { r: r, e: e };
    const cv = MV.cv;
    ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, mapPointer));
    cv.addEventListener('wheel', mapWheel, { passive: false });
    cv.addEventListener('dblclick', ev => { ev.preventDefault(); const p = mapXY(ev); mapZoomAt(p.x, p.y, 2); });
    cv.addEventListener('keydown', mapKey);
    cv.addEventListener('contextmenu', ev => ev.preventDefault());
    el.addEventListener('click', mapUiClick);
    const q = $('#map-q', el);
    q.addEventListener('input', () => { MV.q = q.value; mapSearch(); });
    if (MV.ro) MV.ro.disconnect();
    if (window.ResizeObserver) { MV.ro = new ResizeObserver(mapLayout); MV.ro.observe(el); }
    else window.addEventListener('resize', mapLayout);
    mapSearch();
    mapLayout();
  }
  // Size the canvas to its box; the first time it has a size, set up the view
  function mapLayout() {
    if (!MV.el || !MV.el.isConnected) return;
    const changed = mapSize();
    if (!MV.w || !MV.h) { if (MV.pending) requestAnimationFrame(mapLayout); return; }
    if (MV.pending) { const p = MV.pending; MV.pending = null; mapInitView(p.r, p.e); }
    else if (changed) mapClamp();
    mapDirty();
  }
  function mapInitView(r, e) {
    const m = MV.m, marks = viewMarks(m), f = r.f || '', mv = e.mv; // (mapCenter and mapFit write e.mv)
    let mm;
    const spot = /^t?(\d+)$/.exec(f), at = spot && marks.find(e => e.i === +spot[1]);
    if (at) {
      MV.sel = at;
      mapCenter((MV.sel.x + 0.5) * MAPD.px, (MV.sel.z + 0.5) * MAPD.px, Math.max(1, mv && mv.id === m.id ? mv.s : 0));
    } else if ((mm = /^@(\d+),(\d+)$/.exec(f))) {
      mapCenter((+mm[1] + 0.5) * MAPD.px, (+mm[2] + 0.5) * MAPD.px, 0.9);
    } else if (f && LOC[f]) {
      const pts = marks.filter(x => x.p === f).map(x => [x.x, x.z]).concat(m.labels.filter(lb => lb[3] === f).map(lb => [lb[0], lb[1]]));
      mapFit(pts.length ? ptsBox(pts, 7) : null);
    } else mapFit(null);
    if (mv && mv.id === m.id && !spot) { MV.s = clampS(mv.s); MV.x = mv.x; MV.y = mv.y; mapClamp(); }
  }
  function mapUnmount() {
    if (MV.raf) cancelAnimationFrame(MV.raf);
    MV.raf = 0;
    if (MV.ro) { MV.ro.disconnect(); MV.ro = null; } else window.removeEventListener('resize', mapLayout);
    MV.cv = null; MV.ctx = null; MV.el = null; MV.m = null; MV.entry = null; MV.pending = null;
  }
  // canvas size = the box it is in; true if it changed
  function mapSize() {
    const el = MV.el, w = el.clientWidth, h = el.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 3);
    if (!w || !h || (w === MV.w && h === MV.h && dpr === MV.dpr && MV.cv.width > 1)) return false;
    MV.w = w; MV.h = h; MV.dpr = dpr;
    MV.cv.width = Math.max(1, Math.round(w * dpr)); MV.cv.height = Math.max(1, Math.round(h * dpr));
    return true;
  }
  const ptsBox = (pts, pad) => {
    const px = MAPD.px;
    let b = [1e9, 1e9, -1e9, -1e9];
    pts.forEach(p => { b = [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0] + 1), Math.max(b[3], p[1] + 1)]; });
    return [(b[0] - pad) * px, (b[1] - pad) * px, (b[2] + pad) * px, (b[3] + pad) * px];
  };
  // smallest zoom: the whole map fits
  const mapMinS = () => { const b = MV.m.box; return Math.min(MV.w / (b[2] - b[0]), MV.h / (b[3] - b[1])) * 0.9; };
  const clampS = s => Math.max(Math.min(mapMinS(), 0.5), Math.min(S_MAX, s));
  function mapFit(box) {
    const m = MV.m;
    if (!box) {
      if (m === OW || m.tro) box = m.box;
      else {
        const pts = viewMarks(m).map(x => [x.x, x.z]).concat(viewDoors(m).map(d => [d[0], d[1]]));
        box = pts.length ? ptsBox(pts, 6) : m.box;
      }
    }
    const b = [Math.max(box[0], m.box[0]), Math.max(box[1], m.box[1]), Math.min(box[2], m.box[2]), Math.min(box[3], m.box[3])];
    const s = Math.min(MV.w / Math.max(64, b[2] - b[0]), MV.h / Math.max(64, b[3] - b[1])) * (box === m.box ? 0.94 : 1);
    mapCenter((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, Math.min(s, 2));
  }
  function mapCenter(x, y, s) {
    if (s) MV.s = clampS(s);
    MV.x = x - MV.w / 2 / MV.s; MV.y = y - MV.h / 2 / MV.s;
    mapClamp();
  }
  // keep the middle of the screen on the map
  function mapClamp() {
    if (!MV.w || !MV.h) return;
    const b = MV.m.box, vw = MV.w / MV.s, vh = MV.h / MV.s;
    const cx = Math.min(Math.max(MV.x + vw / 2, b[0]), b[2]), cy = Math.min(Math.max(MV.y + vh / 2, b[1]), b[3]);
    MV.x = cx - vw / 2; MV.y = cy - vh / 2;
    if (MV.entry) MV.entry.mv = { id: MV.m.id, x: Math.round(MV.x), y: Math.round(MV.y), s: +MV.s.toFixed(4) };
  }
  function mapZoomAt(cx, cy, k) {
    const s = clampS(MV.s * k);
    const wx = MV.x + cx / MV.s, wy = MV.y + cy / MV.s;
    MV.s = s; MV.x = wx - cx / s; MV.y = wy - cy / s;
    mapClamp(); mapDirty();
  }

  function mapDraw() {
    MV.raf = 0;
    const cv = MV.cv, m = MV.m;
    if (!cv || !cv.isConnected) { mapUnmount(); return; }
    if (MV.pending || !MV.w) return;
    MV.frame++;
    const ctx = MV.ctx, dpr = MV.dpr, s = MV.s, w = MV.w, h = MV.h, px = MAPD.px;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = MAP_BG;
    ctx.fillRect(0, 0, cv.width, cv.height);
    // tiles: the level whose pixels are closest to (and not smaller than) the screen's
    const ts = tileSet(m);
    const lv = Math.max(0, Math.min(m.lv, Math.floor(-Math.log2(s * dpr) + 1e-6)));
    const T = MAPD.tile << lv, k = s * dpr;
    ctx.imageSmoothingEnabled = (s * dpr) * (1 << lv) < 2;
    const x0 = Math.max(0, Math.floor(MV.x / T)), y0 = Math.max(0, Math.floor(MV.y / T));
    const x1 = Math.floor((MV.x + w / s) / T), y1 = Math.floor((MV.y + h / s) / T);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (!ts.has(lv + '/' + tx + '_' + ty)) continue;
        const dx = Math.round((tx * T - MV.x) * k), dy = Math.round((ty * T - MV.y) * k);
        const dw = Math.round(((tx + 1) * T - MV.x) * k) - dx, dh = Math.round(((ty + 1) * T - MV.y) * k) - dy;
        const t = mapTile(m, lv, tx, ty, true);
        if (t.ok) { ctx.drawImage(t.img, dx, dy, dw, dh); continue; }
        for (let l = lv + 1; l <= m.lv; l++) { // a coarser tile that is there already
          const d = l - lv, ax = tx >> d, ay = ty >> d, a = mapTile(m, l, ax, ay, l === m.lv);
          if (a && a.ok) {
            const sub = MAPD.tile >> d;
            ctx.drawImage(a.img, (tx - (ax << d)) * sub, (ty - (ay << d)) * sub, sub, sub, dx, dy, dw, dh);
            break;
          }
        }
      }
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sx = x => ((x + 0.5) * px - MV.x) * s, sy = z => ((z + 0.5) * px - MV.y) * s;
    if (m.labels.length) mapLabels(ctx, m, sx, sy);
    const big = s >= S_BIG;
    if (s >= 0.3) {
      const taken = MV.lboxes.slice(); // labels don't cover the place names or each other
      viewDoors(m).forEach(d => {
        const x = sx(d[0]), y = sy(d[1]);
        if (x < -40 || y < -40 || x > w + 40 || y > h + 40) return;
        ctx.fillStyle = 'rgba(16,24,34,.9)'; ctx.strokeStyle = '#4fc3f7'; ctx.lineWidth = 2;
        rrect(ctx, x - 9, y - 9, 18, 18, 5); ctx.fill(); ctx.stroke();
        if (DOOR_PATH) { ctx.save(); ctx.translate(x - 12, y - 12); ctx.fillStyle = '#fff'; ctx.fill(DOOR_PATH); ctx.restore(); }
        if (s >= 0.8) {
          const t = doorLabel(m, d);
          ctx.font = '600 11px Roboto, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
          const tw = ctx.measureText(t).width / 2 + 3, bx = [x - tw, y + 10, x + tw, y + 25];
          if (taken.some(o => bx[0] < o[2] && bx[2] > o[0] && bx[1] < o[3] && bx[3] > o[1])) return;
          taken.push(bx);
          ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,14,20,.85)'; ctx.fillStyle = '#b3e5fc';
          ctx.strokeText(t, x, y + 11); ctx.fillText(t, x, y + 11);
        }
      });
    }
    const tr = trMode(), atl = tr ? null : atlas(), q = MV.qk;
    const marks = viewMarks(m);
    const order = q ? marks.filter(e => !markHit(e, q)).concat(marks.filter(e => markHit(e, q))) : marks;
    order.forEach(e => {
      const [x, y] = markXY(e);
      if (x < -30 || y < -30 || x > w + 30 || y > h + 30) return;
      (tr ? drawTrainer : drawMark)(ctx, e, x, y, big, !q || markHit(e, q), atl);
    });
    if (tr && s >= 0.8) trainerNames(ctx, order, q, w, h);
    if (MV.sel && MV.sel.m === m) {
      const [x, y] = markXY(MV.sel);
      ctx.beginPath(); ctx.arc(x, y, big ? 19 : 9, 0, 6.2832);
      ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, big ? 22 : 12, 0, 6.2832);
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.stroke();
    }
    if (MV.entry && !MV.pending) MV.entry.mv = { id: m.id, x: Math.round(MV.x), y: Math.round(MV.y), s: +MV.s.toFixed(4) };
  }
  // Screen position of a mark; items inside a house sit in rows under its door
  function markXY(e) {
    const px = MAPD.px, x = ((e.x + 0.5) * px - MV.x) * MV.s, y = ((e.z + 0.5) * px - MV.y) * MV.s;
    if (!e.row) return [x, y];
    const big = MV.s >= S_BIG, per = Math.min(e.n, 6), gap = big ? 32 : 11, row = Math.floor(e.k / per);
    const cnt = Math.min(per, e.n - row * per);
    return [x + (e.k % per - (cnt - 1) / 2) * gap, y + (big ? 28 : 11) + row * gap];
  }
  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function drawMark(ctx, e, x, y, big, hit, atl) {
    ctx.globalAlpha = hit ? 1 : 0.25;
    const col = MARK_COL[e.kind];
    if (!big) {
      ctx.beginPath(); ctx.arc(x, y, 4, 0, 6.2832);
      ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.globalAlpha = 1;
      return;
    }
    ctx.beginPath(); ctx.arc(x, y, 14, 0, 6.2832);
    ctx.fillStyle = e.h ? 'rgba(244,240,255,.9)' : '#fff'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = col;
    if (e.h) ctx.setLineDash([4.4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
    const ik = iconKey(e.name);
    const at = atl.find(a => a[0].i[ik] != null), c = at && at[0].i[ik], n = at && at[0].n;
    if (at && at[1].complete && at[1].naturalWidth) ctx.drawImage(at[1], (c % n) * 32, Math.floor(c / n) * 32, 32, 32, x - 12, y - 12, 24, 24);
    else {
      ctx.fillStyle = '#5d6470'; ctx.font = '700 15px Roboto, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('?', x, y + 1);
    }
    if (e.q > 1 || e.items.length > 1) {
      const t = e.items.length > 1 ? '+' + (e.items.length - 1) : '×' + e.q;
      ctx.font = '700 10px Roboto, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const tw = ctx.measureText(t).width + 7;
      ctx.fillStyle = '#263238'; rrect(ctx, x + 6, y + 5, tw, 13, 6.5); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(t, x + 6 + tw / 2, y + 11.5);
    }
    ctx.globalAlpha = 1;
  }
  // A trainer: the picture of the game in a ring (gold: a boss, dashed: a battle in a scene of the story)
  const TR_PICS = {};
  function trPic(src) {
    if (!TR_PICS[src]) { const g = TR_PICS[src] = new Image(); g.onload = mapDirty; g.src = src; }
    return TR_PICS[src];
  }
  const TR_COL = ['#1e88e5', '#ffb300'];
  function drawTrainer(ctx, e, x, y, big, hit) {
    ctx.globalAlpha = hit ? 1 : 0.25;
    const col = TR_COL[e.boss ? 1 : 0];
    if (!big) {
      ctx.beginPath(); ctx.arc(x, y, e.boss ? 5 : 4, 0, 6.2832);
      ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.globalAlpha = 1;
      return;
    }
    const src = whoImg(e.who[0]), g = src && trPic(src), R = 15;
    ctx.beginPath(); ctx.arc(x, y, R, 0, 6.2832); ctx.fillStyle = '#eef3f8'; ctx.fill();
    if (g && g.complete && g.naturalWidth) {
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, R, 0, 6.2832); ctx.clip();
      const n = g.naturalWidth, c = n > 70 ? 42 : n > 60 ? 36 : 32;    // pictures of 80, 64 and 56 pixels
      const hd = (MAPD.heads || {})[src.replace(/^img\/trainer\d?\/|\.png$/g, '').replace((LEG ? GAME : KIN) + '/', '')] || [n / 2, n / 14];
      ctx.drawImage(g, hd[0] - c / 2, hd[1] - 4, c, c, x - R, y - R, 2 * R, 2 * R); // head and shoulders
      ctx.restore();
    }
    ctx.lineWidth = 3; ctx.strokeStyle = col;
    if (e.h) ctx.setLineDash([4.4, 3]);
    ctx.beginPath(); ctx.arc(x, y, R, 0, 6.2832); ctx.stroke();
    ctx.setLineDash([]);
    if (e.who.length > 1) {
      const t = '+' + (e.who.length - 1);
      ctx.font = '700 10px Roboto, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const tw = ctx.measureText(t).width + 7;
      ctx.fillStyle = '#263238'; rrect(ctx, x + 6, y + 5, tw, 13, 6.5); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(t, x + 6 + tw / 2, y + 11.5);
    }
    ctx.globalAlpha = 1;
  }
  // Their names, where there is room for them
  function trainerNames(ctx, marks, q, w, h) {
    const taken = MV.lboxes.slice();
    marks.forEach(e => { const [x, y] = markXY(e); taken.push([x - 16, y - 16, x + 16, y + 16]); });
    ctx.font = '600 11px Roboto, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.lineJoin = 'round';
    marks.slice().reverse().forEach(e => {
      if (q && !markHit(e, q)) return;
      const p = markXY(e), x = p[0], y = p[1] + (e === MV.sel ? 7 : 0), t = whoName(e.who[0]) + (e.who.length > 1 ? ` + ${e.who.length - 1} more` : '');
      if (x < -60 || y < -30 || x > w + 60 || y > h + 10) return;
      const tw = ctx.measureText(t).width / 2 + 3, bx = [x - tw, y + 17, x + tw, y + 31];
      if (taken.some(o => bx[0] < o[2] && bx[2] > o[0] && bx[1] < o[3] && bx[3] > o[1])) return;
      taken.push(bx);
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,14,20,.85)'; ctx.strokeText(t, x, y + 18);
      ctx.fillStyle = e.boss ? '#ffe082' : '#fff'; ctx.fillText(t, x, y + 18);
    });
  }
  // place names (the overworld): towns first, none on top of another
  function mapLabels(ctx, m, sx, sy) {
    if (!m.lsort) {
      const rank = lb => { const l = LOC[lb[3]]; return l && (l.kind === 'town' || l.kind === 'city') ? 0 : /^Route/.test(lb[2]) ? 2 : 1; };
      m.lsort = m.labels.slice().sort((a, b) => rank(a) - rank(b));
      m.lrank = m.lsort.map(rank);
    }
    const boxes = [], small = MV.s < 0.06;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    m.lsort.forEach((lb, i) => {
      const r = m.lrank[i];
      if (MAPS.some(t => t.v && t.name === lb[2] && !sideOk(t.v))) return;
      if (small && r === 2) return;
      let x = sx(lb[0]);
      const y = sy(lb[1]);
      if (x < -120 || x > MV.w + 120 || y < -30 || y > MV.h + 30) return;
      ctx.font = r === 0 ? '700 13px Roboto, system-ui, sans-serif' : '600 11.5px Roboto, system-ui, sans-serif';
      const tw = ctx.measureText(lb[2]).width + 8;
      // a name at the edge of the screen moves in to be read whole, while its place is on screen
      if (x >= 0 && x <= MV.w) x = Math.min(Math.max(x, tw / 2), MV.w - tw / 2);
      const bx = [x - tw / 2, y - 9, x + tw / 2, y + 9, lb];
      if (boxes.some(b => b[0] < bx[2] && bx[0] < b[2] && b[1] < bx[3] && bx[1] < b[3])) return;
      boxes.push(bx);
      ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(8,12,18,.85)'; ctx.strokeText(lb[2], x, y);
      ctx.fillStyle = r === 0 ? '#fff' : '#e3f2fd'; ctx.fillText(lb[2], x, y);
    });
    MV.lboxes = boxes;
  }

  // ---- input
  function mapXY(ev) { const r = MV.cv.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
  function mapPointer(ev) {
    if (!MV.cv) return;
    const p = mapXY(ev);
    if (ev.type === 'pointerdown') {
      if (ev.button > 0) return;
      try { MV.cv.setPointerCapture(ev.pointerId); } catch (x) { /* ignore */ }
      MV.ptr.set(ev.pointerId, p);
      if (MV.ptr.size === 1) { MV.down = p; MV.moved = false; }
      if (MV.ptr.size === 2) { MV.pinch = pinchNow(); MV.moved = true; }
      return;
    }
    const old = MV.ptr.get(ev.pointerId);
    if (!old) return;
    if (ev.type === 'pointermove') {
      if (MV.ptr.size >= 2) {
        MV.ptr.set(ev.pointerId, p);
        const n = pinchNow(), o = MV.pinch;
        if (o && o.d > 0) {
          mapZoomAt(o.x, o.y, n.d / o.d);
          MV.x -= (n.x - o.x) / MV.s; MV.y -= (n.y - o.y) / MV.s;
          mapClamp(); mapDirty();
        }
        MV.pinch = n;
        return;
      }
      if (!MV.moved && Math.hypot(p.x - MV.down.x, p.y - MV.down.y) < 7) return;
      MV.moved = true;
      MV.x -= (p.x - old.x) / MV.s; MV.y -= (p.y - old.y) / MV.s;
      MV.ptr.set(ev.pointerId, p);
      mapClamp(); mapDirty();
      return;
    }
    MV.ptr.delete(ev.pointerId);
    if (MV.ptr.size < 2) MV.pinch = null;
    if (ev.type === 'pointerup' && !MV.moved && !MV.ptr.size) mapTap(p.x, p.y, ev.pointerType);
  }
  function pinchNow() {
    const v = [...MV.ptr.values()], a = v[0], b = v[1];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) };
  }
  function mapWheel(ev) {
    ev.preventDefault();
    const p = mapXY(ev), d = ev.deltaMode === 1 ? ev.deltaY * 33 : ev.deltaMode === 2 ? ev.deltaY * 400 : ev.deltaY;
    mapZoomAt(p.x, p.y, Math.exp(-Math.max(-300, Math.min(300, d)) * (ev.ctrlKey ? 0.01 : 0.0022)));
  }
  function mapKey(ev) {
    const step = 90 / MV.s, k = ev.key;
    if (k === 'ArrowLeft') MV.x -= step; else if (k === 'ArrowRight') MV.x += step;
    else if (k === 'ArrowUp') MV.y -= step; else if (k === 'ArrowDown') MV.y += step;
    else if (k === '+' || k === '=') { mapZoomAt(MV.w / 2, MV.h / 2, 1.5); ev.preventDefault(); ev.stopPropagation(); return; }
    else if (k === '-' || k === '_') { mapZoomAt(MV.w / 2, MV.h / 2, 1 / 1.5); ev.preventDefault(); ev.stopPropagation(); return; }
    else return;
    ev.preventDefault(); ev.stopPropagation();
    mapClamp(); mapDirty();
  }
  function mapHit(x, y) {
    const m = MV.m, s = MV.s, px = MAPD.px, R = s >= S_BIG ? 17 : 11, q = MV.qk;
    let best = null, bd = R * R, near = 0;
    viewMarks(m).forEach(e => {
      if (q && !markHit(e, q)) return;
      const p = markXY(e), dx = p[0] - x, dy = p[1] - y, d2 = dx * dx + dy * dy;
      if (d2 < R * R) near++;
      if (d2 < bd) { bd = d2; best = { mark: e }; }
    });
    if (best) { best.near = near; return best; }
    if (s >= 0.3) {
      bd = 14 * 14;
      viewDoors(m).forEach(d => {
        const dx = ((d[0] + 0.5) * px - MV.x) * s - x, dy = ((d[1] + 0.5) * px - MV.y) * s - y, d2 = dx * dx + dy * dy;
        if (d2 < bd) { bd = d2; best = { door: d }; }
      });
      if (best) return best;
    }
    const lb = MV.lboxes.find(b => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]);
    return lb && lb[4][3] && LOC[lb[4][3]] ? { label: lb[4] } : null;
  }
  function mapTap(x, y) {
    const hit = mapHit(x, y);
    if (hit && hit.mark && hit.mark.who) {
      // small dots close together: closer first, so you can tell them apart
      if (MV.s < S_BIG && hit.near > 1) { mapZoomAt(x, y, 0.6 / MV.s); return; }
      if (hit.mark.who.length > 1) { MV.sel = hit.mark; mapDirty(); whoSheet(hit.mark); } else go(whoHref(hit.mark.who[0]));
      return;
    }
    if (hit && hit.mark) { MV.sel = hit.mark; mapDirty(); spotSheet(hit.mark); return; }
    if (hit && hit.door) {
      const d = hit.door;
      const to = doorTo(d);
      if (to.length > 1) { doorSheet(d); return; }
      go(`#/map/${MAPS[to[0]].id}` + (d.length > 3 ? `/@${d[3]},${d[4]}` : ''));
      return;
    }
    if (hit && hit.label) { go('#/loc/' + hit.label[3]); return; }
    const now = Date.now(), lt = MV.lastTap;
    if (lt && now - lt.t < 350 && Math.hypot(x - lt.x, y - lt.y) < 30) { MV.lastTap = null; mapZoomAt(x, y, 2); return; }
    MV.lastTap = { t: now, x: x, y: y };
    if (MV.sel) { MV.sel = null; mapDirty(); }
  }
  // A door leads to one map, or to several (a lake at low water, a cave that grows): [x, z, [maps]].
  function doorName(d) {
    const to = doorTo(d);
    if (to.length === 1) return MAPS[to[0]] === OW ? REGION + ' map' : MAPS[to[0]].name;
    const ns = to.map(i => MAPS[i] === OW ? REGION : MAPS[i].name.split(' · ')[0]);
    // Trick House on Route 110: a door on the route, with one map per puzzle
    if (/^Route/.test(ns[0]) && ns.every(n => n === ns[0])) return MAPS[to[0]].name.split(' · ').pop().split(',')[0];
    if ((GEN3 || GB) && uniq(ns).length > 3) return 'Boat';
    return ns.every(n => n === ns[0]) ? ns[0] : ns.filter((n, i) => ns.indexOf(n) === i).join(' / ');
  }
  // The short label of a door on map m: from outside, the place it leads into ("Hotel Grand Lake");
  // within one place, the part of it ("B1F (underground lake)")
  function doorLabel(m, d) {
    const to = doorTo(d);
    if (to.length > 1 || MAPS[to[0]] === OW) return doorName(d);
    const t = MAPS[to[0]].name.split(' · '), here = m.name.split(' · ')[0];
    return t.length > 1 && t[0] === here ? t.slice(1).join(' · ') : t[0];
  }
  function doorSheet(d) {
    const rows = doorTo(d).map(i => {
      const t = MAPS[i], n = markCount(t);
      return `<button type="button" class="map-row" data-door="${i}"><span>${esc(t === OW ? OW_LONG : t.name)}</span><small>${viewCount(n)}</small></button>`;
    }).join('');
    const name = doorName(d), versions = !TABLES && d[2].some(i => MAPS[i].name === name);
    const why = doorTo(d).some(i => MAPS[i].v) ? (!GEN5 ? 'This place is different in each version. Pick the one to open.' : B2 ? 'This place is different in Black 2 and in White 2. Pick the one to open.' : 'Black City is in Black, the White Forest is in White.') : versions ? 'This place changes during the game. Pick the one to open.' : 'This entrance leads to more than one map. Pick the one to open.';
    const why3 = !GEN3 ? why : name === 'Boat' ? 'The boat goes to these places. Some need a ticket or come later in the story.' : name === 'Shoal Cave' ? 'The cave looks different at high tide and at low tide.' : why;
    openSheet(() => `<h3>${esc(name)}</h3><div class="sheet-info"><p>${why3}</p><div class="map-list">${rows}</div></div>` +
      '<div class="actions"><button type="button" class="btn primary" data-act="close">Close</button></div>',
    ev => {
      const r = ev.target.closest('[data-door]');
      if (r) { closeSheet(); go('#/map/' + MAPS[+r.getAttribute('data-door')].id); return; }
      if (ev.target.closest('[data-act]')) closeSheet();
    });
  }
  function mapUiClick(ev) {
    const z = ev.target.closest('[data-mz]');
    if (z) {
      const a = z.getAttribute('data-mz');
      if (a === 'fit') { mapFit(null); mapDirty(); }
      else mapZoomAt(MV.w / 2, MV.h / 2, a === 'in' ? 2 : 0.5);
      return;
    }
    const mode = ev.target.closest('[data-mmode]');
    if (mode) { setMapMode(mode.getAttribute('data-mmode')); return; }
    if (ev.target.closest('[data-mpick]')) { mapPicker(); return; }
    if (ev.target.closest('[data-mlegend]')) { mapLegend(); return; }
    if (ev.target.closest('#map-hits')) { mapResults(); return; }
  }

  // Items or trainers: the same map at the same spot
  function setMapMode(k) {
    if (k === MV.mode) return;
    const m = MV.m, e = cur();
    MV.mode = k; MV.q = '';
    store.set(gk('mapmode'), k);
    if (m.tro && k === 'item') { go('#/map/' + OW.id); return; }
    if (parse(e.h).f) e.h = '#/map/' + m.id;
    show();
  }
  // Several trainers in one spot
  function whoSheet(e) {
    const rows = uniq(e.who.map(w => w.g)).map(g => trRow(g, null, false)).join('');
    openSheet(() => `<h3>${esc(e.room || markWhere(e))} <small>${e.who.length} trainers</small></h3><div class="sheet-info"><div class="list map-who">${rows}</div></div>` +
      '<div class="actions"><button type="button" class="btn primary" data-act="close">Close</button></div>',
    ev => { if (ev.target.closest('[data-act], a')) closeSheet(); });
  }

  // ---- search
  function mapSearch() {
    MV.qk = norm(MV.q);
    const b = MV.el && $('#map-hits', MV.el);
    if (b) {
      if (!MV.qk) b.hidden = true;
      else {
        const here = viewMarks(MV.m).filter(e => markHit(e, MV.qk)).length;
        const all = viewAll().filter(e => markHit(e, MV.qk)).length;
        b.hidden = false;
        b.innerHTML = all ? `<b>${here}</b> here · ${all} on all maps <span>Show</span>` : trMode() ? 'No trainer matches' : 'No item ball or hidden item matches';
      }
    }
    mapDirty();
  }
  function mapResults() {
    const q = MV.qk;
    if (!q) return;
    const hits = viewAll().filter(e => markHit(e, q));
    const by = new Map();
    hits.forEach(e => { if (!by.has(e.m)) by.set(e.m, []); by.get(e.m).push(e); });
    const hitItem = e => e.items.map(x => x[0]).find(n => norm(tmName(n)).indexOf(q) >= 0);
    const rows = [...by.entries()].map(([m, list]) =>
      `<div class="si-h">${esc(m === OW ? REGION : m.name)}</div><ul class="si-list map-res">` + list.map(e => e.who ?
        `<li><button type="button" class="linkbtn" data-go="${markHref(e)}"><img class="px tr-mini" src="${whoImg(e.who[0]) || ''}" alt=""><span>${esc(e.who.map(whoName).filter((n, i) => i < 3).join(', ') + (e.who.length > 3 ? ` + ${e.who.length - 3} more` : ''))}</span></button> ` +
        `<small class="muted">${esc([e.m === OW ? markWhere(e) : '', e.room].filter(Boolean).join(' · '))}</small></li>` :
        `<li><button type="button" class="linkbtn" data-go="${markHref(e)}">${itIcon(hitItem(e), 24)}<span>${esc(tmName(hitItem(e)))}</span></button> ` +
        `<small class="muted">${esc([e.m === OW ? markWhere(e) : '', e.room, e.kind ? MK_NAME[e.kind] : ''].filter(Boolean).join(' · '))}</small></li>`).join('') + '</ul>').join('');
    openSheet(() => `<h3>“${esc(MV.q)}” on the map</h3><div class="sheet-info">${rows}</div>` +
      '<div class="actions"><button type="button" class="btn primary" data-act="close">Close</button></div>',
    ev => { if (ev.target.closest('[data-act], [data-go]')) closeSheet(); });
  }

  // ---- sheets
  function mapPicker() {
    const order = {};
    LOCS.forEach((l, i) => { order[l.id] = i; });
    const rank = m => m === OW ? -2 : isOW(m) ? -1 : Math.min(...m.places.map(p => order[p] != null ? order[p] : 999).concat([999]));
    const list = viewMaps().sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
    let lastP = null, h = '';
    list.forEach(m => {
      const p = isOW(m) ? null : m.places[0] || '';
      if (p !== lastP || !h) { h += (h ? '</div>' : '') + `<div class="si-h">${esc(isOW(m) ? 'Overworld' : LOC[p] ? LOC[p].name : 'Other')}</div><div class="map-list">`; lastP = p; }
      const n = markCount(m);
      h += `<button type="button" class="map-row${m === MV.m ? ' on' : ''}" data-go="#/map/${m.id}"><span>${esc(m === OW ? OW_LONG : isOW(m) ? m.name + ' (cities, routes)' : m.name)}</span><small>${viewCount(n)}</small></button>`;
    });
    h += '</div>';
    openSheet(() => `<h3>Maps</h3><div class="sheet-info">${h}</div>` +
      '<div class="actions"><button type="button" class="btn primary" data-act="close">Close</button></div>',
    ev => { if (ev.target.closest('[data-act], [data-go]')) closeSheet(); });
    const on = $('.map-row.on', sheet);
    if (on && on.scrollIntoView) on.scrollIntoView({ block: 'center' });
  }
  const OWN_FILES = HACK && !RP && !HFG ? 'the hack' : { dp: 'Diamond itself', hgss: 'SoulSilver itself', hfg: 'Heartfelt Gold itself', rs: 'Ruby and Sapphire themselves', gs: 'Gold and Silver themselves', cr: 'Crystal itself', rb: 'Red and Blue themselves', ye: 'Yellow itself' }[GAME] || (PT ? 'Platinum itself' : B2 ? 'Black 2 and White 2 themselves' : GAME === 'bw' ? 'Black and White themselves' : EM ? 'Emerald itself' : FR ? 'FireRed itself' : 'Renegade Platinum itself');
  const HACK_MAP = HACK && `The pictures are those of ${esc(BASE_SHORT.replace(' / ', ' and '))}. The spots come from a dataset that was read from the hack’s own ROM, so a place the hack rebuilt can look different in the game.`;
  function trLegend() {
    return `<h3>About the map</h3><div class="sheet-info"><p>${viewAll().reduce((n, e) => n + e.who.length, 0)} trainers of ${GAME_NAME.replace(' / ', ' and ')}, where they stand in the game. ` +
      'Drag to move, pinch, scroll or double-tap to zoom. Tap a trainer to open their page.</p>' +
      '<ul class="si-list map-leg"><li><i class="lg-tr"></i>Trainer: spots you, or battles you when you talk to them</li>' +
      '<li><i class="lg-boss"></i>Boss: Gym Leaders, rivals and others with a boss page</li>' +
      '<li><i class="lg-scene"></i>Story battle: starts in a scene when you walk here</li>' +
      '<li><i class="lg-door"></i>Entrance: tap it to open the map inside</li></ul>' +
      `<p>${WIKI || GAME === 'bbvw' ? HACK_MAP : `All spots come from the files of ${OWN_FILES}.`} Trainers in a building without its own map are marked at its door${RP || PT || DP ? ', and so are those of the Canalave Gym, whose floors lie above each other' : ''}. Some trainers only appear later in the story. Rematches are on the trainer’s page.` +
      `${RP || PT || DP ? ' Trainers who only fight at your side are not on the map.' : GAME === 'fr' ? ' LeafGreen has the same trainers.' : ''}</p>`;
  }
  function mapLegend() {
    const n = allMarks().length, BW = GEN5;
    let h = trMode() ? trLegend() : `<h3>About the map</h3><div class="sheet-info"><p>${n} spots: every item ball and hidden item of ${PT ? 'Pokémon Platinum' : (TABLES ? GAME_NAME.replace(' / ', ' and ') : 'Renegade Platinum') + ', and the items people give you or sell you' + (TREES ? `, and every ${TREE.replace('Fruit', 'fruit')}` : '')}, on the maps of the game seen from above. ` +
      'Drag to move, pinch, scroll or double-tap to zoom. Tap an item to see what it is.</p>' +
      '<ul class="si-list map-leg"><li><i class="lg-ball"></i>Item ball: a Poké Ball on the ground</li>' +
      `<li><i class="lg-hid"></i>Hidden item: find it with the ${BW || HG ? 'Dowsing Machine' : GEN3 || GB ? 'Itemfinder' : 'Dowsing MCHN'}, or press A on the spot</li>` +
      (PT ? '' : '<li><i class="lg-gift"></i>Gift: someone here gives it to you</li>' +
        '<li><i class="lg-event"></i>Story event: you get it in a scene, or by checking something here</li>' +
        (RP ? '<li><i class="lg-battle"></i>Type Master: beat them for their Plate</li>' : '') +
        (TREES ? `<li><i class="lg-berry"></i>${TREE}: ${HG ? 'an Apricorn tree, one Apricorn a day' : GEN2 ? 'one Berry or Apricorn a day' : 'the Berry that grows there when you start the game'}</li>` : '') +
        '<li><i class="lg-sell"></i>Someone here sells it</li>') +
      '<li><i class="lg-door"></i>Entrance: tap it to open the map inside</li></ul>' +
      (PT ? '' : `<p>${WIKI || GAME === 'bbvw' ? HACK_MAP : `All spots come from the files of ${OWN_FILES}.`} Items inside a house are marked at its door. Some people and events only appear later in the story.${BW ? ' The harbor of Castelia City and Skyarrow Bridge have no picture, because the game only shows them from the side.' : GAME === 'fr' ? ' LeafGreen has the same maps and items.' : DP ? ' Pearl has the same maps and items.' : HFG ? ' The hack redrew its world, so many places look different from HeartGold.' : GAME === 'hgss' ? ' HeartGold has the same maps and items.' : ''}</p>`);
    if (CAN_SAVE_MAP) {
      h += `<p>The website keeps the map pictures you have looked at for offline use. To keep all of them:</p>` +
        `<button type="button" class="btn small" data-msave>${ICON.download}Save all map pictures (${((MAPD.bytes - (TRV ? 0 : MAPD.tbytes || 0)) / 1048576).toFixed(1)} MB)</button>`;
    }
    h += (trMode() && RP ? '<p class="muted">Map pictures: drawn from the pret/pokeplatinum decompilation.</p></div>' : BW || DP || HG ? '<p class="muted">Map pictures: drawn from the 3D maps in the game files.</p></div>'
      : TABLES ? '<p class="muted">Map pictures: drawn from the maps in the game files.</p></div>'
      : `<p class="muted">Map pictures${PT ? ' and spots' : ''}: drawn from the pret/pokeplatinum decompilation.</p></div>`);
    openSheet(() => h + '<div class="actions"><button type="button" class="btn primary" data-act="close">Close</button></div>',
      ev => {
        const b = ev.target.closest('[data-msave]');
        if (b) { mapSaveAll(b); return; }
        if (ev.target.closest('[data-act]')) closeSheet();
      });
  }
  // Website: store every map picture in the cache the service worker reads them from
  const CAN_SAVE_MAP = !ANDROID && /^https?:$/.test(location.protocol) && 'caches' in window && !!MAPD;
  async function mapSaveAll(btn) {
    const urls = [];
    MAPS.filter(m => MAP_BY_ID[m.id]).forEach(m => tileSet(m).forEach(k => { const a = k.split('/'), xy = a[1].split('_'); urls.push(tileSrc(m, +a[0], +xy[0], +xy[1])); }));
    btn.disabled = true;
    urls.splice(0, urls.length, ...uniq(urls)); // rooms that look the same share pictures
    let i = 0, done = 0, failed = 0;
    try {
      const c = await caches.open('rpdexmap-' + MAPD.v);
      const have = new Set((await c.keys()).map(r => new URL(r.url).pathname));
      const todo = urls.filter(u => !have.has(new URL(u, location.href).pathname));
      const one = () => {
        if (i >= todo.length) return null;
        const u = todo[i++];
        return c.add(u).catch(() => { failed++; }).then(() => { done++; btn.textContent = `Saving… ${Math.round(done / todo.length * 100)} %`; return one(); });
      };
      await Promise.all([0, 1, 2, 3, 4, 5].map(one));
    } catch (x) { failed = failed || 1; }
    btn.textContent = failed ? 'Some pictures could not be saved: try again when online' : 'All map pictures are saved for offline use';
    btn.disabled = !failed;
  }
  // The sheet of one item on the map
  function spotSheet(e) {
    const where = markWhere(e), l = LOC[e.p];
    const one = e.items.length === 1;
    let h = `<h3>${['Item ball', 'Hidden item', 'Gift', 'Story event', 'For sale', 'Type Master', TREE][e.kind]}${e.ex.v && !e.m.v && !settings.side ? ' ' + verTag(e.ex.v) : ''}</h3><div class="sheet-info">`;
    if (one) h += `<div class="si-name si-item">${itIcon(e.name, 32)}<span>${esc(tmName(e.name))}${e.q > 1 ? ' ×' + e.q : ''}</span></div>`;
    h += `<p class="si-spot">${esc((!e.room ? where : e.room.indexOf(where) >= 0 ? e.room : e.room + ', ' + where) + (!isOW(e.m) && l && e.m.name.indexOf(l.name) < 0 ? ' (' + l.name + ')' : ''))}</p>`;
    const it = one ? 'it' : 'these items', at = e.room ? 'Someone inside' : 'Someone here';
    if (e.ex.t) h += `<p class="si-rp">${esc(e.ex.t)}</p>`;
    const seen = /^seen(\d+)$/.exec(e.ex.g || '');
    if (seen) h += `<p class="si-rp">Professor Juniper gives you this TM once you have seen ${seen[1]} Pokémon.</p>`;
    else if (e.ex.g === 'forest') h += '<p class="si-rp">Each person who lives in the White Forest leaves one of these items. The list shows the item of every person who can live there.</p>';
    else if (e.ex.g === 'mart') h += '<p class="si-rp">Every Poké Mart sells these. You can buy more once you have more Badges.</p>';
    else if (e.ex.g === 'market') h += '<p class="si-rp">The Black Market. What it sells depends on who lives in Black City.</p>';
    else if (e.ex.g === 'bp') h += `<p class="si-rp">You trade Battle Points from the ${EM ? 'Battle Frontier' : 'Battle Subway'} for these.</p>`;
    else if (e.ex.g === 'coin') h += '<p class="si-rp">You trade Coins from the Game Corner for these.</p>';
    else if (e.ex.g === 'powder') h += '<p class="si-rp">You trade Berry Powder from Berry Crush for these.</p>';
    else if (e.ex.g === 'buena') h += '<p class="si-rp">You trade the points of Buena’s Password, a show on the radio in the evening, for these.</p>';
    else if (e.kind === MK_BERRY && (HG || GEN2)) h += `<p class="si-rp">You can pick one ${/Apricorn/.test(e.name) ? 'Apricorn' : 'item'} from this tree each day.${/Apricorn/.test(e.name) ? ' Kurt in Azalea Town makes a Poké Ball from it.' : ''}</p>`;
    else if (e.kind === MK_BERRY) h += '<p class="si-rp">This Berry grows here when you start the game. You can plant any other Berry after you picked it.</p>';
    else if (e.kind === MK_GIFT) h += `<p class="si-rp">${at} ${one ? 'gives you this item' : 'gives you one or more of these items'}.</p>`;
    else if (e.kind === MK_SELL) h += `<p class="si-rp">${at} sells ${it}${one && itemPrice(e, e.items[0]) ? ' for ' + itemPrice(e, e.items[0]) : ''}.</p>`;
    else if (e.kind === MK_BATTLE) h += `<p class="si-rp">Beat the Type Master ${e.room ? 'inside' : 'here'} to get this Plate.</p>`;
    else if (e.kind === MK_EVENT) h += `<p class="si-rp">You get ${it} in a scene of the story ${e.room ? 'inside' : 'here'}, or by checking something ${e.room ? 'there' : 'on this spot'}.</p>`;
    else if (!one) h += '<p class="si-rp">You get one of these items here.</p>';
    if (e.was) h += `<p class="si-rp">In Platinum: ${esc(tmName(e.was))}.</p>`;
    if (one) h += itemInfo(e.name, true);
    else h += `<div class="hl-items">${e.items.map(x => `<button type="button" class="hl-item" data-item="${esc(x[0])}">${itIcon(x[0], 24)}<span>${esc(tmName(x[0]))}${x[1] > 1 ? ' ×' + x[1] : ''}</span>${itemPrice(e, x) ? `<b>${itemPrice(e, x)}</b>` : ''}</button>`).join('')}</div>`;
    h += '</div><div class="actions">' + (l ? `<a class="btn" href="#/loc/${e.p}">${esc(l.name)}</a>` : '') +
      '<button type="button" class="btn primary" data-act="close">Close</button></div>';
    openSheet(() => h, ev => {
      if (ev.target.closest('[data-item]')) { itemClick(ev); return; }
      if (ev.target.closest('[data-act], a')) closeSheet();
    });
  }
  // Places: the item balls and hidden items of a place
  function placeItemsCard(l) {
    const marks = placeMarks(l.id);
    const pm = placeMap(l.id);
    if (!marks.length && !pm) return '';
    const chip = e => `<a class="hl-item" href="${markHref(e)}">${itIcon(e.name, 24)}<span>${esc(markLabel(e))}</span>` +
      (e.h ? '<b class="hid">hidden</b>' : e.kind > MK_GIFT ? `<b>${MK_NAME[e.kind]}</b>` : '') + '</a>';
    const vis = marks.filter(e => e.kind === MK_BALL), hid = marks.filter(e => e.h), ppl = marks.filter(e => e.kind > MK_HIDDEN && e.kind !== MK_BERRY), bry = marks.filter(e => e.kind === MK_BERRY);
    let h = `<div class="area" id="area-items"><div class="area-h">Items <small class="muted">&nbsp;${marks.length} on the map</small></div><div class="card it-card">`;
    if (vis.length) h += `<div class="it-h">Item balls</div><div class="hl-items">${vis.map(chip).join('')}</div>`;
    if (hid.length) h += `<div class="it-h">Hidden items</div><div class="hl-items">${hid.map(chip).join('')}</div>`;
    if (ppl.length) h += `<div class="it-h">From people and events</div><div class="hl-items">${ppl.map(chip).join('')}</div>`;
    if (bry.length) {
      const seen = {};                       // one chip per kind of Berry
      bry.forEach(e => { (seen[e.name] = seen[e.name] || []).push(e); });
      h += `<div class="it-h">${TREE}s</div><div class="hl-items">${Object.keys(seen).map(n => `<a class="hl-item" href="${markHref(seen[n][0])}">${itIcon(n, 24)}<span>${esc(n)}</span>${seen[n].length > 1 ? `<b>×${seen[n].length}</b>` : ''}</a>`).join('')}</div>`;
    }
    if (!marks.length) h += '<div class="it-h">No item balls or hidden items here.</div>';
    if (pm) h += `<a class="btn small it-map" href="#/map/${pm.id}/${l.id}${TRV ? ',item' : ''}">${ICON.map}Show on the map</a>`;
    h += '</div></div>';
    return h;
  }
  // Item sheet: where the item is on the map
  function itemSpots(n) {
    const k = itemKey(n), list = allMarks().filter(e => markKeys(e).indexOf(k) >= 0);
    if (!list.length) return '';
    return '<div class="si-h">On the map</div><ul class="si-list">' + list.slice(0, 12).map(e =>
      `<li><a href="${markHref(e)}">${esc(markWhere(e))}</a> <small class="muted">${esc([e.room, MK_NAME[e.kind]].filter(Boolean).join(' · '))}</small></li>`).join('') +
      (list.length > 12 ? `<li class="muted">and ${list.length - 12} more</li>` : '') + '</ul>';
  }

  function renderDetail(r, e) {
    let html = '';
    if (r.root) html = WIDE ? startPage(r.root) : '';
    else if (r.page === 'mon') html = renderMon(mon(r.id), e);
    else if (r.page === 'loc') html = renderLoc(LOC[r.id]);
    else if (r.page === 'boss') html = renderBoss(BOSS[r.id], e);
    else if (r.page === 'trainer') html = renderTrainer(TR[r.id]);
    else if (r.page === 'edit') html = renderEdit(r);
    else if (r.page === 'events') html = renderEvents();
    else if (r.page === 'items') html = renderItems();
    else if (r.page === 'tms') html = renderTms();
    else if (r.page === 'notes') html = renderNotes();
    else if (r.page === 'hack') html = ORIG ? renderHack() : renderNotes();
    else if (r.page === 'run') html = renderRun();
    else if (r.page === 'backup') html = renderBackup();
    else if (r.page === 'map') html = renderMap(r);
    else if (r.page === 'nomap') html = renderNoMap();
    if (MV.cv) mapUnmount();
    views.detail.innerHTML = html;
    views.detail.classList.toggle('v-map', r.page === 'map');
    if (r.page === 'map') mapMount(r, e);
  }

  function filterRows(listSel, countSel, q, noun) {
    const n = norm(q);
    let c = 0;
    $$(listSel + ' > [data-n]').forEach(el => {
      const ok = !n || el.getAttribute('data-n').indexOf(n) >= 0;
      el.hidden = !ok;
      if (ok) c++;
    });
    $(countSel).textContent = `${c} ${noun}`;
  }

  function toggleCaught(id) {
    const on = !caught.has(id);
    if (on) caught.add(id); else caught.delete(id);
    saveCaught();
    if (dexRows && dexRows[id]) {
      const tmp = document.createElement('div');
      tmp.innerHTML = dexRow(mon(id));
      const el = dexRows[id], nn = tmp.firstChild;
      nn.hidden = el.hidden;
      el.parentNode.replaceChild(nn, el);
      dexRows[id] = nn;
      if (dexF.caught !== 'all') applyDex();
    }
    rendered.loc = false; rendered.events = false; rendered.more = false;
    if (WIDE && views[state.tab]) markSel(views[state.tab]);
    return on;
  }

  function onDetailClick(ev) {
    const t = ev.target;
    const r0 = parse(cur().h);
    if ((r0.page === 'run' || r0.root === 'team') && onRunClick(ev)) return;
    const og = t.closest('[data-game]');
    if (og) { switchTo(og.getAttribute('data-game')); return; }
    if (r0.page === 'backup' && onBackupClick(ev)) return;
    const en = t.closest('[data-enc]');
    if (en && r0.page === 'loc') { onEncTap(en); return; }
    if (t.closest('[data-encother]')) {
      const l = LOC[r0.id];
      speciesPicker(`Encounter on ${l.name}`, id => openEncounter(l, id, null));
      return;
    }
    const ecl = t.closest('[data-encclear]');
    if (ecl) { clearEncounter(ecl.getAttribute('data-encclear')); return; }
    if (r0.page === 'edit') {
      if (onEditClick(ev, r0)) return;
      const cm = t.closest('[data-calcme]');
      if (cm) { useInCalc(+cm.getAttribute('data-calcme')); return; }
    }
    const cc = t.closest('[data-calc]');
    if (cc && pageCalc) {
      loadOpp(pageCalc, +cc.getAttribute('data-calc'));
      openCalc();
      return;
    }
    const at = t.closest('[data-addteam]');
    if (at) {
      const id = +at.getAttribute('data-addteam');
      openAdd(id, +at.getAttribute('data-addfi') || 0);
      return;
    }
    if (t.closest('[data-cmp]')) { const e = cur(); e.cmp = !e.cmp; rerenderDetail(); return; }
    const trb = t.closest('[data-tr]');
    if (trb) { replaceTop('#/trainer/' + encodeURIComponent(trb.getAttribute('data-tr'))); return; }
    const evk = t.closest('[data-evkind]');
    if (evk) { evF.kind = evk.getAttribute('data-evkind'); rerenderDetail(); return; }
    const cb = t.closest('#caught-btn');
    if (cb) {
      const r = parse(cur().h);
      const on = toggleCaught(r.id);
      cb.classList.toggle('on', on);
      cb.innerHTML = (on ? ICON.check : ICON.circle) + `<span>${on ? 'Caught' : 'Mark as caught'}</span>`;
      toast(on ? `${mon(r.id).name} marked as caught` : `${mon(r.id).name} unmarked`);
      return;
    }
    const mvb = t.closest('[data-move]');
    if (mvb) { moveSheet(+mvb.getAttribute('data-move')); return; }
    const abb = t.closest('[data-ability]');
    if (abb) { abilitySheet(abb.getAttribute('data-ability')); return; }
    if (itemClick(ev)) return;
    if (pickGame(ev)) return;
    const tb = t.closest('[data-team]');
    if (tb) {
      cur().team = +tb.getAttribute('data-team');
      rerenderDetail();
      return;
    }
    const fb = t.closest('[data-form]');
    if (fb) { const e = cur(); e.form = +fb.getAttribute('data-form'); e.cos = null; rerenderDetail(); return; }
    const cos = t.closest('[data-cos]');
    if (cos) {
      const e = cur(), k = cos.getAttribute('data-cos');
      e.cos = e.cos === k ? null : k;
      const p = mon(parse(e.h).id);
      $('.hero .art', views.detail).src = e.cos ? spr(p.id, e.cos) : formSprite(p, look(p, e.form || 0).form);
      $$('.cosmetic .cos', views.detail).forEach(b => b.classList.toggle('on', b === cos && !!e.cos));
      return;
    }
    if (t.closest('[data-ver]')) {
      settings.ver = isClassic() ? 'complete' : 'classic';
      saveSettings();
      rendered.dex = false; rendered.more = false;
      rerenderDetail();
      toast(`Showing ${isClassic() ? 'Classic' : 'Complete'} version data`);
      return;
    }
    const mt = t.closest('[data-mtab]');
    if (mt) {
      const k = mt.getAttribute('data-mtab');
      cur().mtab = k;
      $$('.mtabs button', views.detail).forEach(b => b.classList.toggle('on', b === mt));
      $$('table.moves', views.detail).forEach(tb => { tb.hidden = tb.getAttribute('data-mt') !== k; });
      return;
    }
    const row = t.closest('tr.mrow');
    if (row && !t.closest('a')) {
      const d = row.nextElementSibling;
      if (d) { d.hidden = !d.hidden; row.classList.toggle('open', !d.hidden); }
      return;
    }
    const j = t.closest('[data-jump]');
    if (j) {
      const el = document.getElementById(j.getAttribute('data-jump'));
      const bar = $('.chips.jump', views.detail);
      if (el) views.detail.scrollTop = el.offsetTop - (bar ? bar.offsetHeight : 0) - 4;
    }
  }
  function rerenderDetail() {
    const y = views.detail.scrollTop;
    renderDetail(parse(cur().h), cur());
    views.detail.scrollTop = y;
    refreshList();
    updateBar(parse(cur().h));
  }

  // ---------------------------------------------------------------- theme
  let sysNight = BOOT.carry ? BOOT.carry.night : /[?&]night=1/.test(location.search) ? true : (/[?&]night=0/.test(location.search) ? false : null);
  function applyTheme() {
    let dark = settings.theme === 'dark';
    if (settings.theme === 'auto') dark = sysNight != null ? sysNight : !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', dark);
    try { if (window.RPAndroid && window.RPAndroid.setDark) window.RPAndroid.setDark(dark); } catch (e) { /* ignore */ }
  }
  window.rpSetNight = n => { sysNight = !!n; applyTheme(); };

  // ---------------------------------------------------------------- startup
  const RENDER_ROOT = { dex: renderDexRoot, loc: renderLocRoot, boss: renderBossRoot, team: renderTeamRoot, calc: renderCalcRoot, more: renderMoreRoot };

  function restoreNav() {
    const h = location.hash;
    if (!h || h.length < 3) return;
    const r = parse(h);
    if (r.root && ROOTS[r.root] !== h) { state.tab = tabOf(h); return; } // a page that no longer exists (or a Pokémon no longer in the team): its list
    const saved = store.get(gk('nav'), null);
    try {
      if (saved && saved.stacks && ROOTS[saved.tab] && Object.keys(ROOTS).every(k => Array.isArray(saved.stacks[k]) && saved.stacks[k].length)) {
        const s = saved.stacks[saved.tab];
        if (s[s.length - 1].h === h) { state = saved; return; }
      }
    } catch (e) { /* ignore broken state */ }
    state = { tab: tabOf(h), stacks: freshStacks() };
    if (h !== ROOTS[state.tab]) state.stacks[state.tab].push({ h: h, y: 0 });
  }

  function init() {
    applyTheme();
    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const fn = () => { if (sysNight == null) applyTheme(); };
      if (mq.addEventListener) on(mq, 'change', fn); else if (mq.addListener) { mq.addListener(fn); STOP.push(() => mq.removeListener(fn)); }
    }
    $('#back').innerHTML = ICON.back;
    on($('#back'), 'click', () => back());
    const WIDE_TAB = { calc: 'Battle planner' };
    $('#tabs').innerHTML = TABS.map(t => `<a href="${ROOTS[t[0]]}" data-tab="${t[0]}">${ICON[t[2]]}<span class="tl">${t[1]}</span><span class="tw">${WIDE_TAB[t[0]] || t[1]}</span></a>`).join('');
    // Top bar of the website on a big screen
    on($('#top'), 'click', ev => {
      if (ev.target.closest('#brand')) { ev.preventDefault(); switchTab('dex'); return; }
      if (ev.target.closest('[data-runs]')) {
        saveScroll();
        state.tab = 'team'; state.stacks.team = [{ h: ROOTS.team, y: 0 }];
        show();
        return;
      }
      if (ev.target.closest('[data-theme]')) {
        settings.theme = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
        saveSettings(); applyTheme(); rendered.more = false; topKey = '';
        updateTop();
        if (state.tab === 'more') show();
      }
    });
    on(document, 'click', ev => {
      listClick = WIDE && !!ev.target.closest('.view.pane-l');
      setTimeout(() => { listClick = false; }, 0);
    }, true);
    on(document, 'mousedown', ev => {
      if (ev.target.closest('.view.pane-l')) keyPane = 'l'; else if (ev.target.closest('.view.pane-r, .view.pane-f')) keyPane = 'r';
    });
    on($('#tabs'), 'click', ev => {
      const a = ev.target.closest('a[data-tab]');
      if (!a) return;
      ev.preventDefault();
      switchTab(a.getAttribute('data-tab'));
    });
    on(document, 'click', ev => {
      if (ev.defaultPrevented) return;
      if (ev.target.closest('[data-games]')) { gameSheet(); return; }
      if (ev.target.closest('[data-paste]')) { pasteSheet(); return; }
      if (ev.target.closest('[data-share]')) { shareSheet(); return; }
      const clr = ev.target.closest('[data-clear]');
      if (clr) {
        const inp = document.getElementById(clr.getAttribute('data-clear'));
        if (inp) { inp.value = ''; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.focus(); }
        return;
      }
      const g = ev.target.closest('[data-go]');
      if (g) { replaceTop(g.getAttribute('data-go')); return; }
      const a = ev.target.closest('a[href]');
      if (!a) return;
      const href = a.getAttribute('href');
      if (href.charAt(0) === '#') { ev.preventDefault(); if (href.charAt(1) === '/') go(href); }
    });
    on(views.detail, 'click', onDetailClick);
    on(views.detail, 'input', ev => {
      const id = ev.target.id;
      if (id === 'it-q') filterRows('#it-list', '#it-count', ev.target.value, 'items');
      else if (id === 'tm-q') filterRows('#tm-list', '#tm-count', ev.target.value, 'TMs and HMs');
      const clr = $(`[data-clear="${id}"]`);
      if (clr) clr.hidden = !ev.target.value;
    });
    on(views.detail, 'keydown', ev => { if (ev.key === 'Enter' && ev.target.tagName === 'INPUT') ev.target.blur(); });
    on(views.detail, 'change', onEditInput);
    on(views.detail, 'input', onEditInput);
    on(views.more, 'click', onMoreClick);
    on(views.boss, 'click', onBossRootClick);
    on(views.team, 'click', onTeamClick);
    on(views.calc, 'click', onCalcClick);
    on(views.calc, 'change', onCalcChange);
    on(views.calc, 'input', ev => {
      if (ev.target.id !== 'tray-q') return;
      TRAY.q = ev.target.value;
      $('.tray-g', views.calc).innerHTML = trayGrid();
      $('[data-clear="tray-q"]', views.calc).hidden = !TRAY.q;
    });
    on(views.calc, 'keydown', ev => { if (ev.key === 'Enter' && ev.target.tagName === 'INPUT') ev.target.blur(); });
    on(scrim, 'click', closeSheet);
    // Hide the keyboard when the list is scrolled
    Object.keys(views).forEach(k => on(views[k], 'touchmove', () => {
      const a = document.activeElement;
      if (a && a.tagName === 'INPUT') a.blur();
    }, { passive: true }));
    on(document, 'keydown', ev => {
      if (ev.key === 'Escape') { back(); return; }
      if (!WIDE || sheetOpen || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      const a = document.activeElement;
      if (a && (a.tagName === 'INPUT' || a.tagName === 'SELECT' || a.tagName === 'TEXTAREA')) return;
      const lv = $('.view.pane-l');
      if (ev.key === '/') {
        const inp = lv && $('input[type=search]', lv);
        if (inp) { ev.preventDefault(); inp.focus(); inp.select(); }
        return;
      }
      const r = parse(cur().h);
      if ((ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') && r.page === 'mon') {
        const n = r.id + (ev.key === 'ArrowLeft' ? -1 : 1);
        if (n >= 1 && n <= MON.length) { ev.preventDefault(); replaceTop('#/dex/' + n); }
        return;
      }
      if ((ev.key === 'ArrowDown' || ev.key === 'ArrowUp') && lv && keyPane === 'l') {
        const rows = $$('a.row[href^="#/"]', lv).filter(x => x.offsetParent !== null);
        if (!rows.length) return;
        ev.preventDefault();
        let i = rows.indexOf($('a.row.sel', lv));
        i = i < 0 ? 0 : Math.max(0, Math.min(rows.length - 1, i + (ev.key === 'ArrowDown' ? 1 : -1)));
        listClick = true;
        try { go(rows[i].getAttribute('href')); } finally { listClick = false; }
      }
    });
    // Hide the bottom tabs while the on-screen keyboard is open
    let baseW = window.innerWidth, maxH = window.innerHeight;
    on(window, 'resize', () => {
      if (wideNow() !== WIDE) setWide(!WIDE);
      if (WIDE) { fitTop(); return; }
      const w = window.innerWidth, h = window.innerHeight;
      if (w !== baseW) { baseW = w; maxH = h; }
      if (h > maxH) maxH = h;
      document.body.classList.toggle('kb', h < maxH * 0.75);
    });
    applySave();
    // A link with Pokémon in it (share.js): shown after the start, and not kept in the address
    const IMPORT = /^#\/import\//, came = BOOT.first && IMPORT.test(location.hash) ? location.hash : '';
    if (came) { try { history.replaceState(history.state, '', location.pathname + location.search + '#/team'); } catch (e) { /* ignore */ } }
    if (BOOT.carry) {
      dexQ = BOOT.carry.dexQ; MV.q = BOOT.carry.mapQ;
      carriedNav(BOOT.carry, BOOT.hash);
      const rest = location.search.replace(/^\?/, '').split('&').filter(x => x && !/^game=/.test(x)).join('&');
      try { history.replaceState(history.state, '', location.pathname + (rest ? '?' + rest : '') + cur().h); } catch (e) { /* ignore */ }
    } else restoreNav();
    if (WIDE) setWide(true); else show();
    // Website: the browser's back button (and the back gesture or mouse button) works like the app's.
    // One extra history entry is kept; going back to it runs back() and puts the entry back.
    if (!ANDROID) {
      try {
        if (BOOT.first) {
          history.replaceState({ rp: 'base' }, '', cur().h);
          history.pushState({ rp: 'top' }, '', cur().h);
        }
        on(window, 'popstate', ev => {
          if (ev.state && ev.state.rp === 'top') return;
          if (IMPORT.test(location.hash)) { const h = location.hash; history.replaceState({ rp: 'top' }, '', cur().h); takeText(h); return; }
          if (back()) { history.pushState({ rp: 'top' }, '', cur().h); return; }
          store.set(gk('nav'), null);
          history.back();
        });
      } catch (e) { /* ignore */ }
      // Installable, offline website (only where it is served over http(s))
      if (BOOT.first && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
        window.addEventListener('load', updates);
      }
    }
    document.title = `${APP_TITLE} · ${GAME_NAME}`;
    if (BOOT.flash) toast(BOOT.flash);
    if (came) takeText(came);
    if (BOOT.newRun) newRunSheet(BOOT.newRun);
  }

  // Website: a small bar with a "Reload" button once a new version is stored and ready (sw.js). It is set up once and
  // stays when the game changes, so it uses nothing that unmount() takes away.
  function updates() {
    const sw = navigator.serviceWorker, bar = document.getElementById('upd');
    let reg = null, had = !!sw.controller, asked = false, last = Date.now();
    const ready = () => {
      if (asked || !bar.hidden) return;
      bar.innerHTML = `<span>A new version is ready</span><button class="upd-go">Reload</button><button class="upd-x" aria-label="Later">${ICON.close}</button>`;
      bar.hidden = false;
    };
    bar.onclick = ev => {
      if (ev.target.closest('.upd-x')) { bar.hidden = true; return; }
      if (!ev.target.closest('.upd-go') || asked) return;
      asked = true;
      ev.target.closest('.upd-go').textContent = 'Loading…';
      if (!reg || !reg.waiting) { location.reload(); return; }
      reg.waiting.postMessage('take over'); // then "controllerchange" loads the page again
      setTimeout(() => location.reload(), 4000);
    };
    sw.addEventListener('controllerchange', () => {
      if (asked) location.reload();
      else if (had) ready(); // another tab has loaded it
      had = true;
    });
    sw.register('sw.js').then(r => {
      reg = r;
      const watch = w => { if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && r.active && r.active !== w) ready(); }); };
      if (r.waiting && r.active) ready();
      watch(r.installing);
      r.addEventListener('updatefound', () => watch(r.installing));
      // A page that stays open looks again when you come back to it, and every half hour
      const look = min => { if (document.visibilityState === 'visible' && Date.now() - last > min * 60000) { last = Date.now(); r.update().catch(() => {}); } };
      document.addEventListener('visibilitychange', () => look(2));
      setInterval(() => look(30), 60000);
    }).catch(() => {});
  }

  // Called by the Android app when the back button is pressed. Returns true if handled.
  window.rpBack = () => {
    const handled = back();
    if (!handled) store.set(gk('nav'), null);
    return handled;
  };

  init();
};
window.RPAPP({ first: true });
