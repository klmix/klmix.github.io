"use strict";
// Everything that survives a restart. If storage is unavailable the app still works, it just forgets.
// A website that shares its address with other pages sets SAVE_PREFIX, so the names can't clash.
const PREFIX = window.SAVE_PREFIX || "";
const Store = {
  get(key) { try { return localStorage.getItem(PREFIX + key); } catch (e) { return null; } },
  set(key, value) { try { localStorage.setItem(PREFIX + key, value); } catch (e) { /* forgets */ } },
  load(key, empty) { try { return Object.assign(empty, JSON.parse(this.get(key))); } catch (e) { return empty; } }
};

/* Best streak per mode. */
const best = id => +Store.get("best." + id) || 0;
const saveBest = (id, n) => Store.set("best." + id, n);

/* Lifetime answers. Every entry is [asked, right]. */
const emptyStats = () => ({ modes: {}, atk: {}, def: {}, questions: {} });
let stats = Store.load("stats", emptyStats());
const modeOf = q => q.kind + (q.defs.length > 1 ? "Duo" : "Single");
const questionKey = q => (q.atk || "") + ">" + q.defs.slice().sort().join("/");

function recordAnswer(q, ok) {
  const add = (group, k) => { const r = group[k] = group[k] || [0, 0]; r[0]++; if (ok) r[1]++; };
  add(stats.modes, modeOf(q));
  if (q.atk) add(stats.atk, q.atk);
  q.defs.forEach(d => add(stats.def, d));
  add(stats.questions, questionKey(q));
  Store.set("stats", JSON.stringify(stats));
}

/* Levels, records and badges. Answers from before levels existed count as 10 EXP each. */
const firstTime = Store.get("game") === null;
let game = Store.load("game", freshGame());
if (firstTime) game.exp = Object.keys(stats.modes).reduce((n, id) => n + 10 * stats.modes[id][1], 0);
const saveGame = () => Store.set("game", JSON.stringify(game));

/* The player's own memory hooks, by "Attack>Defender". */
let hints = Store.load("hints", {});
const saveHints = () => Store.set("hints", JSON.stringify(hints));

/* Everything that moves to another device. Settings stay where they are. */
const progress = () => ({ game: game, stats: stats, hints: hints, best: MODE_IDS.reduce((b, id) => { b[id] = best(id); return b; }, {}) });
function addProgress(other) {
  const all = mergeProgress(progress(), other);
  game = all.game;
  stats = all.stats;
  hints = all.hints;
  Store.set("stats", JSON.stringify(stats));
  saveGame();
  saveHints();
  MODE_IDS.forEach(id => { if (all.best[id]) saveBest(id, all.best[id]); });
}

function eraseAll() {
  const keep = { sound: game.sound, buzz: game.buzz, old: game.old };
  stats = emptyStats();
  game = Object.assign(freshGame(), keep);
  Store.set("stats", JSON.stringify(stats));
  saveGame();
  MODE_IDS.forEach(id => saveBest(id, 0));
}
