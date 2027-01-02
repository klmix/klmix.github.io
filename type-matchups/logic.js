"use strict";
// Type chart, generation 6 onwards (18 types, with Fairy).
// Attacking type: [colour, super effective, not very effective, no effect]
const CHART = {
  Normal:   ["#A3A5A3", "", "Rock Steel", "Ghost"],
  Fire:     ["#DB2B2C", "Grass Ice Bug Steel", "Fire Water Rock Dragon", ""],
  Water:    ["#2472D6", "Fire Ground Rock", "Water Grass Dragon", ""],
  Electric: ["#FAC31E", "Water Flying", "Electric Grass Dragon", "Ground"],
  Grass:    ["#348A22", "Water Ground Rock", "Fire Grass Poison Flying Bug Dragon Steel", ""],
  Ice:      ["#55D0EE", "Grass Ground Flying Dragon", "Fire Water Ice Steel", ""],
  Fighting: ["#FF8A1F", "Normal Ice Rock Dark Steel", "Poison Flying Psychic Bug Fairy", "Ghost"],
  Poison:   ["#9141CB", "Grass Fairy", "Poison Ground Rock Ghost", "Steel"],
  Ground:   ["#8F5226", "Fire Electric Poison Rock Steel", "Grass Bug", "Flying"],
  Flying:   ["#8FC1F2", "Grass Fighting Bug", "Electric Rock Steel", ""],
  Psychic:  ["#DB3470", "Fighting Poison", "Psychic Steel", "Dark"],
  Bug:      ["#A3B42A", "Grass Psychic Dark", "Fire Fighting Poison Flying Ghost Steel Fairy", ""],
  Rock:     ["#BDB486", "Fire Ice Flying Bug", "Fighting Ground Steel", ""],
  Ghost:    ["#6F4379", "Psychic Ghost", "Dark", "Normal"],
  Dragon:   ["#4B5CDB", "Dragon", "Steel", "Fairy"],
  Dark:     ["#57464A", "Psychic Ghost", "Fighting Dark Fairy", ""],
  Steel:    ["#6FAABF", "Ice Rock Fairy", "Fire Water Electric Steel", ""],
  Fairy:    ["#F08AEF", "Fighting Dragon Dark", "Fire Poison Steel", ""]
};
const TYPES = [], PAIRS = []; // the types of the chart in use, and every pair of them

/* Generations 2 to 5 had no Fairy, and Steel also resisted Ghost and Dark. */
function setChart(old) {
  CHART.Ghost[2] = old ? "Dark Steel" : "Dark";
  CHART.Dark[2] = old ? "Fighting Dark Steel" : "Fighting Dark Fairy";
  TYPES.splice.apply(TYPES, [0, TYPES.length].concat(Object.keys(CHART).filter(t => !old || t !== "Fairy")));
  PAIRS.length = 0;
  TYPES.forEach((a, i) => TYPES.slice(i + 1).forEach(b => PAIRS.push([a, b])));
}
setChart(false);

function single(atk, def) {
  const row = CHART[atk];
  if (row[1].split(" ").indexOf(def) >= 0) return 2;
  if (row[2].split(" ").indexOf(def) >= 0) return 0.5;
  if (row[3].split(" ").indexOf(def) >= 0) return 0;
  return 1;
}
function effect(atk, defs) {
  return defs.reduce((m, d) => m * single(atk, d), 1);
}
function bestAttackers(defs) {
  const max = Math.max.apply(null, TYPES.map(t => effect(t, defs)));
  return { max: max, types: TYPES.filter(t => effect(t, defs) === max) };
}

// Most matchups are neutral, so a plain random draw would be mostly 1×.
// Pick the answer first, by these weights, then a matchup that has it.
const WEIGHTS = {
  single: [[0, 15], [0.5, 30], [1, 25], [2, 30]],
  duo: [[0, 10], [0.25, 14], [0.5, 19], [1, 19], [2, 21], [4, 17]]
};
const RETRY_AFTER = 4; // a missed question returns after this many others

const any = list => list[Math.floor(Math.random() * list.length)];

function makeDeck(kind, defender) { // kind: "rate" | "pick"; defender: "single" | "duo"
  const defs = defender === "single" ? TYPES.map(t => [t]) : PAIRS;
  const buckets = {};
  if (kind === "rate") {
    defs.forEach(d => TYPES.forEach(a => {
      const m = effect(a, d);
      (buckets[m] = buckets[m] || []).push({ kind: kind, atk: a, defs: d });
    }));
  }
  const key = q => (q.atk || "") + ">" + q.defs.slice().sort().join("/");
  let recent = [], missed = [], count = 0;

  function draw() {
    if (kind === "pick") return { kind: kind, atk: null, defs: any(defs) };
    const w = WEIGHTS[defender];
    let r = Math.random() * w.reduce((s, x) => s + x[1], 0);
    for (const x of w) { r -= x[1]; if (r < 0) return any(buckets[x[0]]); }
    return any(buckets[1]);
  }
  return {
    next() {
      count++;
      let q;
      const due = missed.findIndex(m => m.at <= count);
      if (due >= 0) q = missed.splice(due, 1)[0].q;
      else do { q = draw(); } while (recent.indexOf(key(q)) >= 0 || missed.some(m => key(m.q) === key(q)));
      recent = recent.concat(key(q)).slice(-6);
      const d = q.defs.slice();
      if (Math.random() < 0.5) d.reverse();
      return { kind: kind, atk: q.atk, defs: d };
    },
    miss(q) { missed.push({ q: q, at: count + RETRY_AFTER + 1 }); }
  };
}

function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1)), t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
}

/* Every [attack, defender] pair with this type in it, split by whether the result is neutral. */
function pairsOf(type) {
  const all = TYPES.map(t => [type, t]).concat(TYPES.filter(t => t !== type).map(t => [t, type]));
  return { special: all.filter(p => single(p[0], p[1]) !== 1), neutral: all.filter(p => single(p[0], p[1]) === 1) };
}

// A battle is a fixed list. A missed question returns three questions later,
// so the list is only empty once every question was answered right.
function makeBattle(questions) {
  const queue = questions.slice();
  return {
    size: questions.length,
    next() { return queue.shift(); },
    miss(q) { queue.splice(Math.min(3, queue.length), 0, q); }
  };
}

/* 12 questions about one type: 9 matchups, then 3 times "pick the best attack". */
function gymBattle(type) {
  const p = pairsOf(type);
  const special = shuffle(p.special).slice(0, 7);
  const pairs = shuffle(special.concat(shuffle(p.neutral).slice(0, 9 - special.length)));
  const partners = shuffle(TYPES.filter(t => t !== type)).slice(0, 2);
  return makeBattle(pairs.map(x => ({ kind: "rate", atk: x[0], defs: [x[1]] }))
    .concat({ kind: "pick", atk: null, defs: [type] }, partners.map(t => ({ kind: "pick", atk: null, defs: [type, t] }))));
}

/* 20 dual-type questions: 12 matchups, then 8 times "pick the best attack". */
function championBattle() {
  const rate = makeDeck("rate", "duo"), pick = makeDeck("pick", "duo"), seen = {}, list = [];
  const take = (deck, n) => {
    while (n > 0) {
      const q = deck.next(), key = q.kind + q.atk + q.defs.slice().sort();
      if (!seen[key]) { seen[key] = true; list.push(q); n--; }
    }
  };
  take(rate, 12);
  take(pick, 8);
  return makeBattle(list);
}

if (typeof module !== "undefined") module.exports = { setChart, TYPES, PAIRS, CHART, single, effect, bestAttackers, makeDeck, pairsOf, gymBattle, championBattle };
