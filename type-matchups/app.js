"use strict";
const $ = id => document.getElementById(id);

const MODES = {
  rateSingle: { kind: "rate", def: "single", name: "Single type", art: ["Fire", "Grass"] },
  rateDuo:    { kind: "rate", def: "duo",    name: "Dual type",   art: ["Electric", "Water", "Flying"] },
  pickSingle: { kind: "pick", def: "single", name: "Single type", art: [null, "Dragon"] },
  pickDuo:    { kind: "pick", def: "duo",    name: "Dual type",   art: [null, "Ghost", "Steel"] }
};
const ASK = { rate: "How effective is the attack?", pick: "Pick the best attack" };
const RULES = {
  practice: { name: "Practice", note: "No clock. Questions you miss come back." },
  time: { name: "60 seconds", note: "Answer as many as you can. A mistake costs 3 seconds." },
  lives: { name: "3 lives", note: "Keep going until your third mistake." }
};
const MULTS = [[0, "0×", "No effect"], [0.25, "¼×", "Barely"], [0.5, "½×", "Not very"], [1, "1×", "Normal"], [2, "2×", "Super"], [4, "4×", "Double super"]];
const TAP = window.matchMedia("(hover: hover)").matches ? "Click" : "Tap";
const esc = text => text.replace(/[&<>"]/g, c => "&#" + c.charCodeAt(0) + ";"); // for text the player wrote
const label = m => MULTS.find(x => x[0] === m)[1];

/* ---------- Building blocks ---------- */

const svg = (view, body, cls) => '<svg class="' + (cls || "") + '" viewBox="' + view + '" aria-hidden="true">' + body + "</svg>";
const line = d => svg("0 0 24 24", '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>');
const solid = (d, cls) => svg("0 0 24 24", '<path d="' + d + '" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>', cls);
const CROSS = line("M6 6l12 12M18 6L6 18"), CHECK = line("M5 12.5l4.6 4.6L19 7.4"), NEXT = line("M9 5l7 7-7 7");
const SLIDERS = svg("0 0 24 24", '<g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M3.5 7.5h8M20.5 7.5h-1M3.5 16.5h1M20.5 16.5h-8"/><circle cx="15.5" cy="7.5" r="3"/><circle cx="8.5" cy="16.5" r="3"/></g>');
const HEART = solid("M12 20C6 15.4 3.6 12.4 3.6 9.1 3.6 6.5 5.5 4.6 7.9 4.6c1.7 0 3.2.9 4.1 2.4.9-1.5 2.4-2.4 4.1-2.4 2.4 0 4.3 1.9 4.3 4.5 0 3.3-2.4 6.3-8.4 10.9z", "heart");
const CROWN = solid("M4.5 18.5h15L21.5 7l-5.6 4L12 4.5 8.1 11 2.5 7z");

function luminance(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ink = colour => 1.05 / (luminance(colour) + 0.05) >= 4 ? "#fff" : "#14161a";
const paint = type => "--c:" + CHART[type][0] + ";color:" + ink(CHART[type][0]);
const icon = type => svg("42 42 172 172", ICONS[type], "icon");
const chip = (type, extra) => "<span class='chip' style='" + paint(type) + "'" + (extra || "") + ">" + icon(type) + type + "</span>";
const panel = types => '<div class="panel">' + types.map(t => '<div class="half" style="' + paint(t) + '">' + icon(t) + t + "</div>").join("") + "</div>";
const bar = (cls, share) => '<div class="bar ' + cls + '"><i style="transform:scaleX(' + share + ')"></i></div>';
const setBar = (el, share) => { el.firstElementChild.style.transform = "scaleX(" + Math.max(0, Math.min(1, share)) + ")"; };
const PEN = line("M4.5 19.5l1-4.2L16.2 4.6a1.6 1.6 0 0 1 2.3 0l.9.9a1.6 1.6 0 0 1 0 2.3L8.7 18.5z");
const plural = (n, word) => n + " " + word + (n === 1 ? "" : "s");

/* Badges and the level shield are cut octagons, lit from the top left. */
const RIMS = {
  silver: ["#f5f8fc", "#c3ccd9", "#8a95a8", "#5f6a7e"], gold: ["#fff1b8", "#ffd257", "#d99a1c", "#9a6510"],
  off: ["#4d5a79", "#3b465f", "#2e374c", "#252d3f"], level: ["#d4edff", "#7cc8ff", "#2f86d6", "#1b5a9c"]
};
const corner = (r, i) => { const a = Math.PI / 8 + i * Math.PI / 4; return (50 + r * Math.cos(a)).toFixed(1) + "," + (50 + r * Math.sin(a)).toFixed(1); };
function octagon(rim, fill, inside) {
  const sides = [0, 1, 2, 3, 4, 5, 6, 7];
  const edge = sides.map(i => {
    const light = Math.cos((i + 1) * Math.PI / 4 + 3 * Math.PI / 4); // 1 faces the light, -1 faces away
    return '<polygon fill="' + RIMS[rim][light > 0.7 ? 0 : light > 0 ? 1 : light > -0.7 ? 2 : 3] + '" points="' +
      [corner(49, i), corner(49, i + 1), corner(39, i + 1), corner(39, i)].join(" ") + '"/>';
  }).join("");
  const shine = rim === "off" ? "" : '<polygon fill="#fff" opacity=".16" points="66.5,15.2 40.9,86.3 35,86.3 13.7,65 13.7,35 35,13.7 65,13.7"/>';
  const star = rim !== "gold" ? "" : '<path d="M50 77.5l3.6 7.4 8.1 1.1-5.9 5.7 1.4 8L50 95.9l-7.2 3.8 1.4-8-5.9-5.7 8.1-1.1z" fill="#fff6d0" stroke="#7a4d08" stroke-width="2.6" stroke-linejoin="round"/>';
  return svg("0 0 100 101", edge + '<polygon fill="' + fill + '" points="' + sides.map(i => corner(39.3, i)).join(" ") + '"/>' + shine + inside + star, "badge");
}
function badge(type, state) { // state: 0 = not won, 1 = won, 2 = gold
  const fill = state ? CHART[type][0] : "#161b26";
  return octagon(["off", "silver", "gold"][state || 0], fill,
    '<svg x="25" y="25" width="50" height="50" viewBox="42 42 172 172" style="--c:' + fill + ";color:" + (state ? ink(fill) : "#66728d") + '">' + ICONS[type] + "</svg>");
}
const crest = state => octagon(["off", "silver", "gold"][state || 0], state ? "#3a2d78" : "#161b26",
  '<svg x="24" y="23" width="52" height="52" viewBox="0 0 24 24" style="color:' + (state ? "#ffd257" : "#66728d") + '">' + CROWN + "</svg>");
const shield = level => octagon("level", "#1d4f8a", '<text x="50" y="' + (level > 99 ? 62 : 65) + '" font-size="' + (level > 99 ? 34 : 42) + '">' + level + "</text>");

/* Today's share of the daily goal around the number of days in a row. */
function dayRing(now) {
  const round = 2 * Math.PI * 19, part = Math.min(rightToday(game, now) / DAILY_GOAL, 1);
  return svg("0 0 46 46", '<circle cx="23" cy="23" r="19"/>' + (part ? '<circle class="' + (part === 1 ? "full" : "part") + '" cx="23" cy="23" r="19" transform="rotate(-90 23 23)" stroke-dasharray="' + part * round + " " + round + '"/>' : "") +
    '<text x="23" y="29.5">' + daysInRow(game, now) + "</text>", "ring");
}

const wonGyms = () => TYPES.filter(t => game.gyms[t]);
/* The gym to suggest next: the open one with the fewest matchups to know. */
const nextGym = () => TYPES.filter(t => !game.gyms[t]).sort((a, b) => pairsOf(a).special.length - pairsOf(b).special.length)[0];
const title = () => game.champion ? "Champion" : rankOf(levelOf(game.exp));

/* ---------- Tabs ---------- */

const TABS = {
  play: ["Play", solid("M7.5 5v14l11-7z")],
  gyms: ["Gyms", svg("0 0 24 24", '<path d="M8.3 3h7.4L21 8.3v7.4L15.7 21H8.3L3 15.7V8.3z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/>')],
  lookup: ["Look up", svg("0 0 24 24", '<g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.2"/><path d="M15.3 15.3l5.2 5.2"/></g>')],
  stats: ["Stats", solid("M4 19.5l1-6h3l-1 6zM10.3 19.5l2.3-14h3l-2.3 14zM16.9 19.5l1.6-10h3l-1.6 10z")]
};
const draw = { play: drawPlay, gyms: drawGyms, lookup: drawLookup, stats: drawStats };
let tab = "play", run = null, fresh = null; // fresh: the gym badge that was just won

function showTab(name) {
  const same = name === tab, at = $("tabs").scrollTop;
  clearTimeout(timer);
  stopConfetti();
  run = null;
  tab = name;
  $("quiz").hidden = $("result").hidden = true;
  $("tabs").hidden = $("nav").hidden = false;
  Object.keys(TABS).forEach(t => { $(t).hidden = t !== name; });
  $("nav").innerHTML = Object.keys(TABS).map(t => '<button data-do="tab" data-tab="' + t + '"' + (t === name ? ' aria-current="page"' : "") + ">" + TABS[t][1] + TABS[t][0] + "</button>").join("");
  draw[name]();
  $("tabs").scrollTop = same ? at : 0;
}

let shownExp = game.exp; // what the EXP bar showed last, so it can grow from there

function drawPlay() {
  const now = new Date(), lv = levelPart(game.exp), before = levelPart(shownExp);
  const today = rightToday(game, now), days = daysInRow(game, now), won = wonGyms().length, next = nextGym();
  const from = before.level === lv.level ? before.share : 0;
  shownExp = game.exp;

  const record = id => {
    if (game.rules === "practice") return stats.modes[id] ? "Best streak " + best(id) : "Not played yet";
    return game[game.rules][id] ? "Record " + game[game.rules][id] : "No record yet";
  };
  const tile = id => '<button class="tile key" data-do="play" data-mode="' + id + '"><div class="art" aria-hidden="true">' +
    MODES[id].art.map(t => t ? '<div class="half" style="' + paint(t) + '">' + icon(t) + "</div>" : '<div class="half unknown">?</div>').join("") +
    "</div><b>" + MODES[id].name + "</b><span>" + record(id) + "</span></button>";

  const goal = next ? { look: paint(next), art: icon(next), name: next + " Gym is next", note: won + " of " + TYPES.length + " badges", type: next }
    : { look: "--c:#3a2d78;color:#ffd257", art: CROWN, name: "Champion battle", note: game.champion ? "Won. Play it again any time" : "You have all " + TYPES.length + " badges", type: "Champion" };

  $("play").innerHTML =
    '<div class="me"><div class="shield" role="img" aria-label="Level ' + lv.level + '">' + shield(lv.level) + "</div>" +
      '<div class="who"><b>' + title() + "</b>" + bar("exp", from) + "<span>" + lv.have + " of " + lv.need + " EXP</span></div>" +
      '<button class="days" data-do="days" aria-label="Day streak ' + days + ", " + today + " of " + DAILY_GOAL + ' right answers today">' + dayRing(now) + "<span>" + (days === 1 ? "day" : "days") + "</span></button>" +
      '<button class="square" data-do="settings" aria-label="Settings">' + SLIDERS + "</button></div>" +
    '<button class="hero key" data-do="gym" data-type="' + goal.type + '"><div class="lead" style="' + goal.look + '">' + goal.art + '</div><div class="say"><b>' + goal.name + "</b>" +
      bar("gold", won / TYPES.length) + "<span>" + goal.note + "</span></div>" + NEXT + "</button>" +
    '<div class="seg">' + Object.keys(RULES).map(r => '<button data-do="rules" data-rules="' + r + '" aria-pressed="' + (r === game.rules) + '">' + RULES[r].name + "</button>").join("") + "</div>" +
    '<p class="note">' + RULES[game.rules].note + (game.old ? " Type chart of generations 2 to 5." : "") + "</p>" +
    ["rate", "pick"].map(kind => "<h2>" + ASK[kind] + '</h2><div class="tiles">' + Object.keys(MODES).filter(id => MODES[id].kind === kind).map(tile).join("") + "</div>").join("");

  requestAnimationFrame(() => requestAnimationFrame(() => { const b = $("play").querySelector(".bar.exp"); if (b) setBar(b, lv.share); }));
}

const STATE = ["not won yet", "won", "won, gold"];

function drawGyms() {
  const won = wonGyms(), gold = won.filter(t => game.gyms[t] === 2).length, next = nextGym(), open = won.length === TYPES.length;
  $("gyms").innerHTML = "<h1>Gyms</h1>" +
    '<div class="count"><span><b>' + won.length + "</b> of " + TYPES.length + " badges</span><span>" + (gold ? "<b>" + gold + "</b> gold" : "") + "</span></div>" + bar("gold", won.length / TYPES.length) +
    '<div class="case">' + TYPES.map(t => '<button data-do="gym" data-type="' + t + '" aria-label="' + t + " Gym, " + STATE[game.gyms[t] || 0] + '"' + (t === next ? ' class="next"' : t === fresh ? ' class="fresh"' : "") + ">" +
      badge(t, game.gyms[t]) + "<b>" + t + "</b>" + (t === next ? "<i>Next</i>" : "") + "</button>").join("") + "</div>" +
    '<button class="goal key" data-do="gym" data-type="Champion">' + crest(game.champion) + "<div><b>Champion battle</b><span>" +
      (game.champion ? "Won" + (game.champion === 2 ? ", gold" : "") : open ? "Open now" : "Opens when you have all " + TYPES.length + " badges") + "</span></div>" + NEXT + "</button>";
  fresh = null;
}

/* ---------- Look up: what hits one or two types hard, or what up to four attacks hit ---------- */

let side = "def", looked = [], moves = [], allPairs = false; // the types chosen for each side, oldest first
const chosen = () => side === "def" ? looked : moves;
const choose = list => { if (side === "def") looked = list; else moves = list; allPairs = false; drawFound(); };

function drawLookup() {
  $("lookup").innerHTML = '<div class="lookhead"><h1>Look up</h1><div class="seg two">' + [["def", "Defending"], ["atk", "Attacking"]].map(x =>
    '<button data-do="side" data-side="' + x[0] + '" aria-pressed="' + (x[0] === side) + '">' + x[1] + "</button>").join("") + '</div></div><div class="lookgrid">' + TYPES.map(t =>
    '<button data-do="look" data-type="' + t + '" style="' + paint(t) + '">' + icon(t) + "<b>" + t + "</b></button>").join("") + '</div><div id="found"></div>';
  // large system text: fewer, wider buttons
  const grid = $("lookup").querySelector(".lookgrid");
  if (Array.from(grid.querySelectorAll("b")).some(b => b.offsetWidth > b.parentNode.clientWidth - 2)) grid.classList.add("wide");
  drawFound();
}

/* Only this part changes on a tap, so the type buttons never move. */
function drawFound() {
  const picked = chosen(), hit = defs => side === "def" ? 0 : Math.max.apply(null, moves.map(a => effect(a, defs))); // by the best of the attacks
  document.querySelectorAll(".lookgrid button").forEach(b => b.setAttribute("aria-pressed", picked.indexOf(b.dataset.type) >= 0));
  if (!picked.length) {
    $("found").innerHTML = '<p class="empty">' + (side === "def" ? "Choose one or two types to see what they are weak to." : "Choose up to four attacking types to see what they hit hard.") + "</p>";
    return;
  }
  const line = (m, items) => !items.length ? "" : '<div class="vs"><b>' + label(m) + "</b><div>" + items.join("") + "</div></div>";
  const row = m => line(m, TYPES.filter(t => (side === "def" ? effect(t, looked) : hit([t])) === m).map(t => '<button data-do="because" data-type="' + t + '">' + chip(t) + "</button>"));
  const group = (name, mults) => { const rows = mults.map(row).join(""); return rows && "<h2>" + name + "</h2>" + rows; };
  let html = '<div class="looked' + (picked.length > 2 ? " many" : "") + '">' + panel(picked) + '<button class="square" data-do="unlook" aria-label="Clear">' + CROSS + "</button></div>";
  if (side === "def") {
    html += (group("Weak to", [4, 2]) || '<h2>No weakness</h2><p class="note">Nothing does more than normal damage.</p>') + group("Resists", [0.5, 0.25]) + group("Takes no damage from", [0]) +
      '<p class="note">All other types do normal damage. ' + TAP + " a type to see why.</p>";
  } else {
    const safe = PAIRS.filter(p => hit(p) < 1), it = moves.length === 1 ? "it" : "all of them";
    html += group("Hits hard", [2]) + group("Resisted by", [0.5, 0]) + '<p class="note">All other types take normal damage. ' + TAP + " a type to see why.</p>" +
      "<h2>" + (safe.length ? plural(safe.length, "dual type") + (safe.length === 1 ? " resists " : " resist ") + it : "No dual type resists " + it) + "</h2>" +
      (safe.length > 12 && !allPairs ? '<button class="plain" data-do="pairs">Show all ' + safe.length + "</button>"
        : [0.5, 0.25, 0].map(m => line(m, safe.filter(p => hit(p) === m).map(p => '<span class="both">' + p.map(t => chip(t)).join("") + "</span>"))).join(""));
  }
  $("found").innerHTML = html;
}

const percent = r => Math.round(100 * r[1] / r[0]) + "%";
const list = (items, word) => items.length < 2 ? items.join("") : items.slice(0, -1).join(", ") + " " + word + " " + items[items.length - 1];

function drawStats() {
  const ids = Object.keys(MODES), all = ids.reduce((s, id) => stats.modes[id] ? [s[0] + stats.modes[id][0], s[1] + stats.modes[id][1]] : s, [0, 0]);
  if (!all[0]) {
    $("stats").innerHTML = '<h1>Stats</h1><p class="empty">Answer a few questions and your results show up here.</p>';
    return;
  }
  const figure = (n, text) => "<div><b>" + n + "</b><span>" + text + "</span></div>";
  const cell = n => "<td>" + (n || "<i>-</i>") + "</td>";
  let html = '<h1>Stats</h1><div class="figures">' + figure(percent(all), "right") + figure(all[0], all[0] === 1 ? "answer" : "answers") +
    figure(Math.max.apply(null, ids.map(best).concat(game.longest)), "best streak") + "</div>";

  html += '<h2>Records</h2><table class="records"><tr><th>Mode</th><th>Right</th><th>Streak</th><th>60 s</th><th>3 lives</th></tr>' + ids.map(id =>
    "<tr><td>" + (MODES[id].kind === "rate" ? "How effective" : "Best attack") + "<small class='under'>" + MODES[id].name + "</small></td><td>" +
    (stats.modes[id] ? percent(stats.modes[id]) : "<i>-</i>") + "</td>" + cell(best(id)) + cell(game.time[id]) + cell(game.lives[id]) + "</tr>").join("") + "</table>";

  const missed = Object.keys(stats.questions).map(k => ({ k: k, r: stats.questions[k] })).filter(x => x.r[0] > x.r[1] && (!game.old || x.k.indexOf("Fairy") < 0))
    .sort((a, b) => (b.r[0] - b.r[1]) - (a.r[0] - a.r[1]) || a.r[1] / a.r[0] - b.r[1] / b.r[0]).slice(0, 8);
  if (missed.length) {
    html += "<h2>Missed most</h2><ul class='missed'>" + missed.map(x => {
      const atk = x.k.split(">")[0], defs = x.k.split(">")[1].split("/"), top = atk ? null : bestAttackers(defs);
      return "<li><div>" + (atk ? chip(atk) : "<span>Best</span>") + "<span>on</span>" + defs.map(d => chip(d)).join("") + "</div><p>" +
        (atk ? label(effect(atk, defs)) : list(top.types, "or") + ", " + label(top.max)) + ". Missed " + (x.r[0] - x.r[1]) + " of " + x.r[0] + ".</p></li>";
    }).join("") + "</ul>";
  }

  const sum = t => [stats.atk[t], stats.def[t]].reduce((s, r) => r ? [s[0] + r[0], s[1] + r[1]] : s, [0, 0]);
  const rate = t => { const s = sum(t); return s[0] ? s[1] / s[0] : 2; };
  const share = r => r ? "<td>" + percent(r) + " <small>of " + r[0] + "</small>" + bar("thin", r[1] / r[0]) + "</td>" : "<td><small>none yet</small></td>";
  html += "<h2>By type, weakest first</h2><table><tr><th>Type</th><th>Attacking</th><th>Defending</th></tr>" +
    TYPES.slice().sort((a, b) => rate(a) - rate(b) || sum(b)[0] - sum(a)[0]).map(t => "<tr><td>" + chip(t) + "</td>" + share(stats.atk[t]) + share(stats.def[t]) + "</tr>").join("") +
    '</table><button class="plain" data-do="erase" id="erase">Erase all progress</button>';
  $("stats").innerHTML = html;
}

/* ---------- Sheets ---------- */

let sheetTimer, sheetClosed = null, sheetBack = null; // sheetBack: returns to the sheet below this one

function openSheet(html, closed) {
  clearTimeout(sheetTimer);
  $("card").innerHTML = html;
  $("sheet").hidden = false;
  sheetClosed = closed || null;
  sheetBack = null;
  $("card").scrollTop = 0;
  $("card").getBoundingClientRect(); // so the slide-in starts from the closed position
  $("sheet").classList.add("in");
  $("card").focus({ preventScroll: true });
}
function closeSheet() {
  if (sheetBack) { const f = sheetBack; sheetBack = null; return f(); }
  const f = sheetClosed;
  sheetClosed = null;
  $("sheet").classList.remove("in");
  clearTimeout(sheetTimer);
  sheetTimer = setTimeout(() => { $("sheet").hidden = true; }, 200);
  if (f) f();
}
const sheetOpen = () => $("sheet").classList.contains("in");

function gymSheet(type) {
  if (type === "Champion") {
    const left = TYPES.length - wonGyms().length;
    openSheet('<div class="intro">' + crest(game.champion) + "<div><h2>Champion battle</h2><p>" +
      (left ? "Win all " + TYPES.length + " gyms to open it. " + left + " to go." : "20 dual-type questions. Get them all right before your third mistake.") + "</p></div></div>" +
      (left ? '<button class="main" data-do="close">OK</button>' : '<button class="main" data-do="battle" data-type="Champion">Start battle</button>'));
    return;
  }
  const row = (m, attacking) => {
    const types = TYPES.filter(t => (attacking ? single(type, t) : single(t, type)) === m);
    return !types.length ? "" : '<div class="vs"><b>' + label(m) + "</b><div>" + types.map(t =>
      '<button data-do="why" data-atk="' + (attacking ? type : t) + '" data-def="' + (attacking ? t : type) + '">' + chip(t) + "</button>").join("") + "</div></div>";
  };
  const state = game.gyms[type] || 0;
  openSheet('<div class="intro">' + badge(type, state) + "<div><h2>" + type + " Gym</h2><p>" +
    (state === 2 ? "You have the gold badge. Play it again any time." : state ? "You have the badge. Win without a mistake to turn it gold." : "Land 12 hits before your third mistake. A win without any mistake makes the badge gold.") + "</p></div></div>" +
    '<div class="study"><h3>' + type + " attacks</h3>" + [2, 0.5, 0].map(m => row(m, true)).join("") +
    "<h3>" + type + " defends</h3>" + [2, 0.5, 0].map(m => row(m, false)).join("") + "</div>" +
    '<p class="hook" id="hook">' + TAP + " a type to see why.</p>" +
    '<button class="main" data-do="battle" data-type="' + type + '">Start battle</button>');
}

function settingsSheet() {
  const more = (what, name, note) => '<button class="switch" data-do="' + what + '"><div><b>' + name + "</b><span>" + note + "</span></div>" + NEXT + "</button>";
  const row = (key, name, note) => '<button class="switch" role="switch" data-do="toggle" data-key="' + key + '" aria-checked="' + game[key] + '"><div><b>' + name + "</b><span>" + note + "</span></div><i></i></button>";
  openSheet("<h2>Settings</h2>" + (window.Native ? row("sound", "Sound", "Stays quiet while your phone is on silent") + row("buzz", "Vibration", "A short buzz when you answer")
    : row("sound", "Sound", "Plays when you answer")) +
    row("old", "Older games", "Type chart of generations 2 to 5. No Fairy, and Steel resists Ghost and Dark.") +
    more("hints", "Hints", "Read them all and write your own") + more("transfer", "Move progress", "Between the app and the website") +
    '<button class="main" data-do="close">Done</button>');
}

/* ---------- Your own hints ---------- */

function hintsSheet() {
  const row = (a, d) => '<button class="hintrow" data-do="edit" data-atk="' + a + '" data-def="' + d + '">' + chip(d) + "<b>" + label(single(a, d)) + '</b><span data-hint="' + a + ">" + d + '">' + esc(hint(a, d)) + "</span>" + PEN + "</button>";
  openSheet("<h2>Hints</h2><p>" + TAP + ' one to write your own.</p><div class="hints" tabindex="-1">' + TYPES.map(a => "<h3>" + a + " attacks</h3>" +
    [2, 0.5, 0].map(m => TYPES.filter(d => single(a, d) === m).map(d => row(a, d)).join("")).join("")).join("") + '</div><button class="main" data-do="close">Done</button>');
}

let editing; // [attack, defender] of the hint in the open editor

/* Opens above the quiz, the result or another sheet, and goes back to it. */
function editHint(atk, def) {
  const below = sheetOpen() ? Array.from($("card").childNodes) : null;
  const scrolls = below && below.concat($("card")).map(e => [e, e.scrollTop]), asked = run && !run.over ? q : null;
  if (asked) hold();
  editing = [atk, def];
  const own = hints[atk + ">" + def] !== undefined;
  openSheet('<h2>Change hint</h2><div class="matchup">' + chip(atk) + "<span>on</span>" + chip(def) + "<b>" + label(single(atk, def)) + "</b></div>" +
    '<textarea id="text" rows="3" maxlength="' + HINT_LENGTH + '" aria-label="Hint" enterkeyhint="done">' + esc(hint(atk, def)) + "</textarea>" +
    (own ? '<p class="was">Original: ' + original(atk, def) + "</p>" : "") +
    '<button class="main" data-do="save">Save</button>' +
    (own ? '<button class="plain" data-do="original">Use the original</button>' : '<button class="plain" data-do="close">Cancel</button>'),
    asked && (() => { if (run && !run.over && q === asked) { fitFeedback(); linger(); } }));
  if (below) sheetBack = () => {
    $("card").textContent = "";
    below.forEach(e => $("card").appendChild(e));
    scrolls.forEach(x => { x[0].scrollTop = x[1]; });
    showHint(atk, def);
    $("card").focus({ preventScroll: true });
  };
  const t = $("text");
  t.focus();
  t.setSelectionRange(t.value.length, t.value.length);
  t.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); e.stopPropagation(); actions.save(); } });
}
function saveHint(text) {
  const key = editing.join(">");
  text = text.replace(/\s+/g, " ").trim().slice(0, HINT_LENGTH);
  if (text && text !== original(editing[0], editing[1])) hints[key] = text; else delete hints[key];
  saveHints();
  showHint(editing[0], editing[1]);
  closeSheet();
}
/* Puts the hint into every place on the page that shows it. */
function showHint(atk, def) {
  document.querySelectorAll("[data-hint]").forEach(e => { if (e.dataset.hint === atk + ">" + def) e.textContent = hint(atk, def); });
}

/* ---------- Progress from another device ---------- */

function transferSheet() {
  openSheet("<h2>Move progress</h2><p>Copy the code here, send it to your other device and paste it there. It holds your level, badges, stats and own hints.</p>" +
    '<textarea id="code" rows="2" readonly aria-label="Your code">' + packProgress(progress()) + '</textarea><button class="main" data-do="copy">Copy code</button>' +
    '<h3>Add a code from your other device</h3><textarea id="text" rows="2" placeholder="Paste it here" aria-label="Code from your other device" autocapitalize="off" autocomplete="off" spellcheck="false"></textarea>' +
    '<p id="error" role="status">Nothing here gets lost. The higher level, record or badge stays.</p><button class="main" data-do="add">Add progress</button><button class="plain" data-do="close">Close</button>');
}
function copyText(box) {
  if (window.Native && Native.copy) { Native.copy(box.value); return true; }
  box.focus();
  box.select();
  box.setSelectionRange(0, box.value.length);
  try { return document.execCommand("copy"); } catch (e) { return false; }
}

/* ---------- Quiz ---------- */

// After an answer the quiz moves on by itself; a tap anywhere skips the wait.
const AFTER_RIGHT = 400, AFTER_RIGHT_CLOCK = 220, AFTER_WRONG_CLOCK = 1100, AFTER_LAST_HIT = 750; // ms
const readTime = text => Math.min(12000, 3000 + 55 * text.length);
const SKIP_GUARD = 300;  // ignore an accidental double tap on the answer
const READ_GUARD = 120;  // nobody answers a new question this fast, so that tap was meant for the last one

let q, answered = false, answeredAt = 0, askedAt = 0, timer;

/* options: { rules: "practice" | "time" | "lives", mode } or { rules: "gym", type } */
function startRun(options) {
  stopConfetti();
  const gym = options.rules === "gym", m = MODES[options.mode];
  run = Object.assign({
    options: options, deck: gym ? (options.type === "Champion" ? championBattle() : gymBattle(options.type)) : makeDeck(m.kind, m.def),
    right: 0, total: 0, streak: 0, longest: 0, hits: 0, exp: 0, from: game.exp, misses: [], news: [],
    lives: gym || options.rules === "lives" ? LIVES : Infinity, left: CLOCK, begun: false, paused: false, due: false, over: false
  }, options);
  $("tabs").hidden = $("nav").hidden = $("result").hidden = true;
  $("quiz").hidden = false;
  $("quiz").className = run.rules;
  $("quiz").style.cssText = gym && run.type !== "Champion" ? "--arena:" + CHART[run.type][0] : "--arena:#7b5cff";
  drawMeter();
  ask();
  if (run.rules === "time") { run.last = performance.now(); requestAnimationFrame(clock); }
}

const hearts = () => '<div class="hearts" role="img">' + HEART + HEART + HEART + "</div>";

function drawMeter() {
  const lv = levelPart(game.exp);
  $("meter").innerHTML = {
    practice: () => '<b id="level">Level ' + lv.level + "</b>" + bar("exp", lv.share),
    time: () => '<b class="clock" id="seconds">' + CLOCK / 1000 + "</b>" + bar("clockbar", 1),
    lives: () => hearts() + "<span>" + (game.lives[run.mode] ? "Record " + game.lives[run.mode] : "") + "</span>",
    gym: () => '<div class="foe"><b>' + (run.type === "Champion" ? "Champion battle" : run.type + " Gym") + "</b>" + bar("hp", 1) + "</div>"
  }[run.rules]();
  updateTally();
}

function updateTally() {
  $("tally").innerHTML = run.rules === "gym" ? hearts()
    : run.rules === "practice" ? (run.streak > 1 ? "<b class='" + (run.streak >= 10 ? "hot" : run.streak >= 5 ? "warm" : "") + "'>" + run.streak + "</b> in a row" : "")
    : "<b>" + run.right + "</b> right";
  const box = $("quiz").querySelector(".hearts");
  if (!box) return;
  box.setAttribute("aria-label", run.lives + (run.lives === 1 ? " life left" : " lives left"));
  box.querySelectorAll(".heart").forEach((h, i) => h.classList.toggle("lost", i >= run.lives));
}

/* The EXP bar fills to the end before it starts over on a new level. */
function growExp(before) {
  const b = $("meter").querySelector(".bar.exp"), a = levelPart(before), now = levelPart(game.exp);
  if (a.level === now.level) return setBar(b, now.share);
  setBar(b, 1);
  setTimeout(() => {
    b.classList.add("jump");
    setBar(b, 0);
    b.getBoundingClientRect();
    b.classList.remove("jump");
    setBar(b, now.share);
    if ($("level")) $("level").textContent = "Level " + now.level;
  }, 260);
}

function clock(now) {
  if (!run || run.rules !== "time" || run.over) return;
  if (run.begun && !run.paused) run.left -= Math.min(Math.max(now - run.last, 0), 250); // a hidden app doesn't lose time
  run.last = now;
  const s = Math.max(0, Math.ceil(run.left / 1000)), el = $("seconds");
  if (+el.textContent !== s) {
    el.textContent = s;
    if (s <= 5 && s > 0) Sound.tick();
    $("quiz").classList.toggle("hurry", s <= 10);
  }
  setBar($("meter").querySelector(".bar"), run.left / CLOCK);
  if (run.left <= 0) return finish();
  requestAnimationFrame(clock);
}

function drawAnswers(kind, duo) {
  const sort = kind === "pick" ? "grid" : duo ? "six" : "four", box = $("answers");
  if (box.className !== sort) {
    box.className = sort;
    box.innerHTML = kind === "rate"
      ? MULTS.filter(x => duo || (x[0] !== 0.25 && x[0] !== 4)).map(x => '<button class="mult key" data-a="' + x[0] + '"><b>' + x[1] + "</b><span>" + x[2] + "</span></button>").join("")
      : TYPES.map(t => '<button class="type key" data-a="' + t + '" style="' + paint(t) + '">' + icon(t) + "<span>" + t + "</span></button>").join("");
    return;
  }
  Array.from(box.children).forEach(b => {
    b.classList.remove("right", "chosen");
    const mark = b.querySelector(".mark");
    if (mark) mark.remove();
    if (kind === "pick") b.children[1].textContent = b.dataset.a;
  });
}

function ask() {
  clearTimeout(timer);
  q = run.deck.next();
  answered = false;
  askedAt = performance.now();
  $("quiz").classList.remove("good", "wrong");
  $("board").className = q.defs.length > 1 ? "duo" : "";
  $("board").innerHTML = (q.kind === "rate" ? "<span>Attack</span>" + panel([q.atk]) : "") + "<span>Defender</span>" + panel(q.defs);
  drawAnswers(q.kind, q.defs.length > 1);
  $("feedback").innerHTML = run.rules === "time" && !run.begun ? "The clock starts with your first answer."
    : q.kind === "rate" ? "How much damage does it do?" : "Choose a type that hits hardest.";
  $("feedback").scrollTop = $("quiz").scrollTop = 0;
}

/* One line per type pair: what it does and the memory hook for it. */
const original = (atk, def) => (game.old && (OLD_REASONS[atk] || {})[def]) || (REASONS[atk] || {})[def] || "";
const hint = (atk, def) => typeof hints[atk + ">" + def] === "string" ? hints[atk + ">" + def] : original(atk, def);
const reason = (atk, def) => single(atk, def) === 1 ? "No special link, so normal damage."
  : '<span data-hint="' + atk + ">" + def + '">' + esc(hint(atk, def)) + '</span>&nbsp;<button class="pen" data-do="edit" data-atk="' + atk + '" data-def="' + def + '" aria-label="Change this hint">' + PEN + "</button>";
const why = (atk, def) => '<p><span class="pair">' + atk + " on " + def + " " + label(single(atk, def)) + "</span> " + reason(atk, def) + "</p>";

/* What the right answer was, and why. */
function explain(q, a) {
  if (q.kind === "rate") return { head: "It's " + label(effect(q.atk, q.defs)), body: q.defs.map(d => why(q.atk, d)).join("") };
  // Explain one best attack, then why the chosen one is weak if it is.
  const top = bestAttackers(q.defs), b = top.types[0], n = top.types.length - 1;
  const worst = q.defs.slice().sort((x, y) => single(a, x) - single(a, y))[0];
  return {
    head: "Best is " + b + (n ? " or " + plural(n, "other") : "") + ", " + label(top.max),
    body: q.defs.filter(d => single(b, d) !== 1).map(d => why(b, d)).join("") + (single(a, worst) < 1 ? why(a, worst) : "") +
      (top.max === 1 ? "<p>These two types cover each other, so nothing does more than normal damage.</p>" : "")
  };
}

/* Level-ups and the daily goal: shown at once in practice, on the result page otherwise. */
function news(art, name, text) {
  if (run.rules !== "practice") { run.news.push([art, name, text]); return; }
  banner(art, name, text);
  setTimeout(Sound.level, 160); // after the sound of the answer
  buzz(2);
}

function addExp(n) {
  const before = levelOf(game.exp);
  game.exp += n;
  run.exp += n;
  const after = levelOf(game.exp);
  if (after > before) news(shield(after), "You reached level " + after, rankOf(after) === rankOf(before) ? "" : "New rank: " + rankOf(after));
}

function answer(button) {
  if (answered || run.over || performance.now() - askedAt < READ_GUARD) return;
  const a = button.dataset.a, rate = q.kind === "rate", duo = q.defs.length > 1, quick = run.rules === "time";
  const power = effect(rate ? q.atk : a, q.defs), top = rate ? null : bestAttackers(q.defs);
  const ok = rate ? +a === power : power === top.max;
  answered = true;
  answeredAt = performance.now();
  run.begun = true;
  run.total++;
  recordAnswer(q, ok);
  buzz(ok ? 0 : 1); // comes first, so that a level-up can replace it with a stronger one

  const before = game.exp;
  if (ok) {
    run.right++;
    run.hits++;
    run.streak++;
    run.longest = Math.max(run.longest, run.streak);
    game.longest = Math.max(game.longest, run.streak);
    if (run.mode && run.streak > best(run.mode)) saveBest(run.mode, run.streak);
    const gain = expFor(run.streak, duo);
    addExp(gain);
    if (countToday(game, new Date())) {
      addExp(BONUS.day);
      news(dayRing(new Date()), "Daily goal reached", plural(daysInRow(game, new Date()), "day") + " in a row, +" + BONUS.day + " EXP");
    }
    rise("+" + gain, button, quick);
    Sound.right(run.streak);
  } else {
    run.streak = 0;
    run.misses.push([q, a]);
    run.deck.miss(q);
    if (run.lives !== Infinity) { run.lives--; $("hurt").className = ""; $("hurt").getBoundingClientRect(); $("hurt").className = "on"; }
    if (quick) run.left -= PENALTY;
    Sound.wrong();
  }
  saveGame();
  updateTally();
  if (run.rules === "practice") growExp(before);
  if (run.rules === "gym") {
    const left = 1 - run.hits / run.deck.size, hp = $("meter").querySelector(".bar");
    setBar(hp, left);
    hp.className = "bar hp" + (left <= 0.25 ? " low" : left <= 0.5 ? " mid" : "");
  }

  const panels = $("board").querySelectorAll(".panel");
  strike(rate ? panels[0].querySelector(".icon") : button.querySelector(".icon"), panels[panels.length - 1], rate ? q.atk : a, power, quick);
  if (duo) { // on each of the two types: what it adds to the result, unless that is 1x
    const by = rate ? q.atk : ok ? a : top.types[0]; // the attack the explanation is about
    panels[panels.length - 1].querySelectorAll(".half").forEach((half, i) => {
      const m = single(by, q.defs[i]);
      if (m !== 1) half.insertAdjacentHTML("beforeend", '<i class="factor"' + (rate ? ">" : ' style="' + paint(by) + '">' + icon(by)) + label(m) + "</i>");
    });
  }

  const mark = (b, good) => { b.classList.add(good ? "right" : "chosen"); b.insertAdjacentHTML("beforeend", '<i class="mark">' + (good ? CHECK : CROSS) + "</i>"); };
  $("quiz").classList.add(ok ? "good" : "wrong");
  if (ok) {
    mark(button, true);
    timer = setTimeout(move, quick ? AFTER_RIGHT_CLOCK : run.rules === "gym" && run.hits === run.deck.size ? AFTER_LAST_HIT : AFTER_RIGHT);
    return;
  }
  Array.from($("answers").children).forEach(b => {
    const v = b.dataset.a;
    if (rate ? +v === power : top.types.indexOf(v) >= 0) mark(b, true);
    else if (v === a) mark(b, false);
    if (!rate) b.children[1].innerHTML = v + "<small>" + label(effect(v, q.defs)) + "</small>";
  });
  const x = explain(q, a);
  $("feedback").innerHTML = "<div><b>" + x.head + "</b><span>" + TAP + " to go on</span></div>" + (quick ? "" : x.body);
  fitFeedback();
  linger();
}
/* Leaves the explanation up long enough to read it, then moves on. */
function linger() {
  const ms = run.rules === "time" ? AFTER_WRONG_CLOCK : readTime($("feedback").textContent), drain = $("wait").firstElementChild;
  hold();
  drain.getBoundingClientRect();
  drain.style.animation = "drain " + ms + "ms linear forwards";
  timer = setTimeout(move, ms);
}
function hold() {
  clearTimeout(timer);
  $("wait").firstElementChild.style.animation = "none";
}

/* A long explanation gets smaller print instead of running off the screen. */
function fitFeedback() {
  const f = $("feedback");
  for (let size = 100; size >= 76; size -= 4) {
    f.style.setProperty("--print", size + "%");
    if (f.scrollHeight <= f.clientHeight) return;
  }
}

/* On to the next question, or to the result if that was the last one. */
function move() {
  clearTimeout(timer);
  if (run.paused) { run.due = true; return; }
  if (run.lives === 0 || (run.rules === "gym" && run.hits === run.deck.size)) finish();
  else ask();
}

function quit() {
  if (run.rules === "practice" || !run.total) return leave();
  run.paused = true;
  openSheet("<h2>Leave this round?</h2><p>You keep your EXP, but the round won't count.</p>" +
    '<button class="main" data-do="close">Keep playing</button><button class="plain" data-do="leave">Leave</button>', () => {
    if (!run) return;
    run.paused = false;
    if (run.due) { run.due = false; move(); }
  });
}
const leave = () => showTab(run && run.rules === "gym" ? "gyms" : "play");

/* ---------- Result ---------- */

function finish() {
  clearTimeout(timer);
  run.over = true;
  if (sheetOpen()) closeSheet();
  const champion = run.type === "Champion", clean = !run.misses.length;
  let art = "", head, text, party = false, buttons;

  if (run.rules === "gym") {
    const won = run.hits === run.deck.size, had = champion ? game.champion : game.gyms[run.type] || 0, now = won ? (clean ? 2 : Math.max(1, had)) : had;
    if (champion) game.champion = now; else game.gyms[run.type] = now;
    if (!now && !champion) delete game.gyms[run.type];
    if (won) addExp((had ? BONUS.rematch : champion ? BONUS.champion : BONUS.gym) + (now === 2 && had < 2 ? BONUS.gold : 0));
    party = now > had;
    if (party) fresh = run.type;
    art = champion ? crest(now) : badge(run.type, now);
    head = !won ? "Not this time" : champion ? "You are the Champion" : now > had ? run.type + " Badge" : "You won again";
    text = !won ? "You landed " + run.hits + " of " + run.deck.size + " hits." + (had ? " You keep your badge." : "")
      : clean ? "Not a single mistake" + (now > had ? ", so it's gold." : ".")
      : had ? "Win without a mistake to turn it gold." : "You won with " + plural(run.misses.length, "mistake") + ". Win without one to turn it gold.";
    const next = nextGym(), offer = won && !champion ? next || (game.champion ? null : "Champion") : null;
    buttons = (offer ? '<button class="main" data-do="gym" data-type="' + offer + '">' + (offer === "Champion" ? "Go to the Champion battle" : "Next: " + offer + " Gym") + "</button>"
      : '<button class="main" data-do="again">' + (won ? "Play again" : "Try again") + "</button>") + '<button class="plain" data-do="leave">Back to gyms</button>';
  } else {
    const records = game[run.rules], old = records[run.mode] || 0;
    party = run.right > old;
    if (party) { records[run.mode] = run.right; if (old) addExp(BONUS.record); }
    head = '<span id="score">' + run.right + "</span>";
    text = (run.rules === "time" ? "right in 60 seconds" : "right before your third mistake") + "<em>" + (party ? "New record" : "Record " + old) + "</em>";
    buttons = '<button class="main" data-do="again">Play again</button><button class="plain" data-do="leave">Done</button>';
  }
  saveGame();

  const seen = {}, misses = run.misses.filter(x => { const k = questionKey(x[0]); return seen[k] ? false : (seen[k] = true); });
  const from = levelPart(run.from), now = levelPart(game.exp);
  const figure = (n, name) => "<div><b>" + n + "</b><span>" + name + "</span></div>";
  $("result").className = (run.rules === "gym" ? "battle" : "score") + (party ? " party" : "");
  $("result").innerHTML = '<div class="scroll"><div class="top">' + art + "<h1>" + head + "</h1><p>" + text + "</p></div>" +
    '<div class="figures">' + figure(run.total ? percent([run.total, run.right]) : "0%", "right") + figure(run.longest, "in a row") + figure("+" + run.exp, "EXP") + "</div>" +
    '<div class="grow"><b>Level ' + now.level + "</b>" + bar("exp", from.level === now.level ? from.share : 0) + "</div>" +
    run.news.map(n => '<div class="news">' + n[0] + "<div><b>" + n[1] + "</b>" + (n[2] ? "<span>" + n[2] + "</span>" : "") + "</div></div>").join("") +
    (misses.length ? "<h2>" + (misses.length === 1 ? "Your mistake" : "Your mistakes") + "</h2><ul class='missed'>" + misses.map(x => {
      const m = x[0], e = explain(m, x[1]), one = m.atk && m.defs.length === 1;
      return "<li><div>" + (m.atk ? chip(m.atk) : "<span>Best</span>") + "<span>on</span>" + m.defs.map(d => chip(d)).join("") +
        (m.atk ? "<b>" + label(effect(m.atk, m.defs)) + "</b>" : "") + "</div>" + (m.atk ? "" : "<p><b>" + e.head + "</b></p>") +
        (one ? "<p>" + reason(m.atk, m.defs[0]) + "</p>" : e.body) + "</li>";
    }).join("") + "</ul>" : "") + '</div><div class="buttons">' + buttons + "</div>";
  $("quiz").hidden = true;
  $("result").hidden = false;

  // The round can end under a moving finger, so the buttons wait a moment.
  $("result").classList.add("locked");
  setTimeout(() => $("result").classList.remove("locked"), 500);
  requestAnimationFrame(() => requestAnimationFrame(() => { const b = $("result").querySelector(".bar.exp"); if (b) setBar(b, now.share); }));
  if ($("score")) countUp($("score"), run.right);
  if (party) { confetti(); Sound.win(); buzz(2); }
  else if (run.rules === "gym" && run.hits < run.deck.size) Sound.lose();
  else Sound.level();
}

/* ---------- Input ---------- */

const actions = {
  tab: b => showTab(b.dataset.tab),
  rules: b => { game.rules = b.dataset.rules; saveGame(); drawPlay(); },
  play: b => startRun({ rules: game.rules, mode: b.dataset.mode }),
  days: () => {
    const now = new Date(), n = rightToday(game, now);
    if (n < DAILY_GOAL) banner(dayRing(now), n + " of " + DAILY_GOAL + " right answers today", "Get " + DAILY_GOAL + " every day to build a streak");
    else banner(dayRing(now), "Daily goal reached", plural(daysInRow(game, now), "day") + " in a row. Come back tomorrow.");
  },
  settings: settingsSheet,
  hints: hintsSheet,
  edit: b => editHint(b.dataset.atk, b.dataset.def),
  save: () => saveHint($("text").value),
  original: () => saveHint(""),
  transfer: transferSheet,
  copy: b => { b.textContent = copyText($("code")) ? "Copied" : "Hold the code to copy it"; },
  add: () => {
    const other = unpackProgress($("text").value);
    if (!other) { $("error").textContent = $("text").value.trim() ? "That isn't a complete code. Copy it again and paste all of it." : "Paste a code first."; return; }
    addProgress(other);
    closeSheet();
    draw[tab]();
    const n = Object.keys(stats.modes).reduce((s, id) => s + stats.modes[id][0], 0);
    banner(shield(levelOf(game.exp)), "Progress added", "Level " + levelOf(game.exp) + ", " + plural(wonGyms().length, "badge") + ", " + plural(n, "answer"));
  },
  toggle: b => { const k = b.dataset.key; game[k] = !game[k]; saveGame(); b.setAttribute("aria-checked", game[k]); if (k === "old") { useChart(); drawPlay(); } else if (k === "sound") Sound.right(3); else buzz(1); },
  gym: b => { const t = b.dataset.type; if (run) showTab("gyms"); gymSheet(t); },
  why: b => {
    document.querySelectorAll(".study .on").forEach(x => x.classList.remove("on"));
    b.classList.add("on");
    $("hook").outerHTML = why(b.dataset.atk, b.dataset.def).replace("<p>", '<p class="hook" id="hook">');
  },
  side: b => { side = b.dataset.side; allPairs = false; drawLookup(); },
  look: b => {
    const t = b.dataset.type, list = chosen();
    choose(list.indexOf(t) >= 0 ? list.filter(x => x !== t) : list.concat(t).slice(side === "def" ? -2 : -4)); // one too many replaces the oldest
  },
  unlook: () => choose([]),
  pairs: () => { allPairs = true; drawFound(); },
  because: b => {
    const was = b.classList.contains("on"), old = $("found").querySelector(".because"), t = b.dataset.type;
    if (old) { old.remove(); $("found").querySelector(".on").classList.remove("on"); }
    if (was) return;
    b.classList.add("on");
    const strong = moves.some(a => single(a, t) === 2); // then only the attacks that hit hard matter
    const lines = side === "def" ? looked.filter(d => single(t, d) !== 1).map(d => why(t, d)) : moves.filter(a => strong ? single(a, t) === 2 : single(a, t) !== 1).map(a => why(a, t));
    b.closest(".vs").insertAdjacentHTML("afterend", '<div class="because">' + lines.join("") + "</div>");
  },
  battle: b => { const t = b.dataset.type; closeSheet(); startRun({ rules: "gym", type: t }); },
  close: closeSheet,
  quit: quit,
  leave: () => { sheetClosed = null; if (sheetOpen()) closeSheet(); leave(); },
  again: () => startRun(run.options),
  erase: b => {
    if (b.dataset.sure) { eraseAll(); shownExp = 0; return drawStats(); }
    b.dataset.sure = "1";
    b.textContent = TAP + " again to erase levels, badges and stats";
  }
};

// Runs before everything else, so a tap that skips the wait never answers the next question.
document.addEventListener("click", e => {
  if (!run || run.over || !answered || sheetOpen() || e.target.closest("#quit, .pen")) return;
  e.stopPropagation();
  if (performance.now() - answeredAt >= SKIP_GUARD) move();
}, true);
document.addEventListener("click", e => {
  const a = e.target.closest("[data-a]"), b = e.target.closest("[data-do]");
  if (a) answer(a);
  else if (b) actions[b.dataset.do](b);
});

/* Called by the Android back button. Returns true if it was handled here. */
window.goBack = function () {
  if (sheetOpen()) closeSheet();
  else if (run && !run.over) quit();
  else if (run) leave();
  else if (tab !== "play") showTab("play");
  else return false;
  return true;
};

document.addEventListener("visibilitychange", () => {
  if (document.hidden) Sound.rest();
  else if (!run && tab === "play") drawPlay(); // the day may have changed
});

/* Switches to the chart from the settings. */
function useChart() {
  setChart(game.old);
  looked = looked.filter(t => TYPES.indexOf(t) >= 0);
  moves = moves.filter(t => TYPES.indexOf(t) >= 0);
  $("answers").className = $("answers").innerHTML = ""; // the buttons are kept between questions
}

$("quit").innerHTML = CROSS;
useChart();
showTab("play");
