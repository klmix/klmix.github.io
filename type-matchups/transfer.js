"use strict";
// Progress as one line of text, to copy from one device to another. No page access here, so node can test it.
// Inside: a list of numbers, 7 bits per byte, then the player's own hints, then 4 bytes to notice a code that was cut off.
const ALL_TYPES = Object.keys(typeof CHART === "undefined" ? require("./logic.js").CHART : CHART); // all 18, whatever chart is set
const MODE_IDS = ["rateSingle", "rateDuo", "pickSingle", "pickDuo"];
const HINT_LENGTH = 120;

/* A number for each question key such as "Fire>Grass" or ">Ghost/Steel". */
const DEFENDERS = 18 + 18 * 18;
function questionId(key) {
  const part = key.split(">"), d = (part[1] || "").split("/").map(t => ALL_TYPES.indexOf(t)).sort((a, b) => a - b);
  const a = part[0] ? ALL_TYPES.indexOf(part[0]) + 1 : 0;
  if ((part[0] && !a) || d[0] < 0 || d.length > 2) return -1;
  return a * DEFENDERS + (d.length === 1 ? d[0] : 18 + d[0] * 18 + d[1]);
}
function questionOf(id) {
  const a = Math.floor(id / DEFENDERS), d = id % DEFENDERS;
  const defs = d < 18 ? [ALL_TYPES[d]] : [ALL_TYPES[Math.floor((d - 18) / 18)], ALL_TYPES[(d - 18) % 18]];
  return (a ? ALL_TYPES[a - 1] : "") + ">" + defs.sort().join("/");
}

const dateNumber = s => +s.replace(/-/g, "") || 0;
const dateText = n => n ? String(n).replace(/^(\d{4})(\d\d)(\d\d)$/, "$1-$2-$3") : "";
function checksum(bytes) {
  let h = 2166136261;
  bytes.forEach(b => { h = Math.imul(h ^ b, 16777619) >>> 0; });
  return [h >>> 24, h >>> 16 & 255, h >>> 8 & 255, h & 255];
}

/* progress: { game, stats, best, hints } */
function packProgress(p) {
  const out = [], g = p.game, s = p.stats;
  const num = n => { n = Math.max(0, Math.floor(+n || 0)); while (n > 127) { out.push(n % 128 + 128); n = Math.floor(n / 128); } out.push(n); };
  const pair = r => { r = r || [0, 0]; num(r[0]); num(r[0] - r[1]); };
  [g.exp, g.longest, g.champion, dateNumber(g.day.date), g.day.right, g.days.count, dateNumber(g.days.last)].forEach(num);
  MODE_IDS.forEach(id => { num(p.best[id]); num(g.time[id]); num(g.lives[id]); pair(s.modes[id]); });
  ALL_TYPES.forEach(t => { num(g.gyms[t]); pair(s.atk[t]); pair(s.def[t]); });
  const asked = Object.keys(s.questions).map(k => [questionId(k), s.questions[k]]).filter(x => x[0] >= 0).sort((a, b) => a[0] - b[0]);
  num(asked.length);
  asked.forEach((x, i) => { num(x[0] - (i ? asked[i - 1][0] : 0)); pair(x[1]); });
  const hints = Object.keys(p.hints).filter(k => questionId(k) >= 0);
  num(hints.length);
  hints.forEach(k => { const text = new TextEncoder().encode(p.hints[k]); num(questionId(k)); num(text.length); text.forEach(b => out.push(b)); });
  const all = out.concat(checksum(out));
  return "TM1-" + btoa(all.map(b => String.fromCharCode(b)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "") + ".";
}

/* Finds the code in whatever was pasted. Returns null if it isn't there or isn't complete. */
function unpackProgress(text) {
  const found = /TM1-([\w-]+)\./.exec(text.replace(/\s+/g, ""));
  if (!found) return null;
  try {
    const all = atob(found[1].replace(/-/g, "+").replace(/_/g, "/")).split("").map(c => c.charCodeAt(0));
    const bytes = all.slice(0, -4);
    if (checksum(bytes).join() !== all.slice(-4).join()) return null;
    let at = 0;
    const byte = () => { if (at >= bytes.length) throw new Error("too short"); return bytes[at++]; };
    const num = () => { let n = 0, unit = 1, b; do { b = byte(); n += b % 128 * unit; unit *= 128; } while (b > 127); return n; };
    const pair = (group, key) => { const n = num(), wrong = num(); if (n) group[key] = [n, n - wrong]; };
    const some = (group, key) => { const n = num(); if (n) group[key] = n; };
    const g = { exp: num(), longest: num(), champion: num(), day: { date: dateText(num()), right: num() }, days: { count: num(), last: dateText(num()) }, time: {}, lives: {}, gyms: {} };
    const s = { modes: {}, atk: {}, def: {}, questions: {} }, best = {}, hints = {};
    MODE_IDS.forEach(id => { some(best, id); some(g.time, id); some(g.lives, id); pair(s.modes, id); });
    ALL_TYPES.forEach(t => { some(g.gyms, t); pair(s.atk, t); pair(s.def, t); });
    let id = 0;
    for (let n = num(); n > 0; n--) { id += num(); pair(s.questions, questionOf(id)); }
    for (let n = num(); n > 0; n--) {
      const key = questionOf(num()), text = [];
      for (let size = num(); size > 0; size--) text.push(byte());
      hints[key] = new TextDecoder().decode(new Uint8Array(text)).slice(0, HINT_LENGTH);
    }
    return { game: g, stats: s, best: best, hints: hints };
  } catch (e) { return null; }
}

/* Puts two devices together. The higher value stays everywhere, so nothing gets lost and a code can be added twice. */
function mergeProgress(a, b) {
  const merge = (x, y, pick) => { const out = Object.assign({}, x); Object.keys(y).forEach(k => { out[k] = k in out ? pick(out[k], y[k]) : y[k]; }); return out; };
  const most = (x, y) => Math.max(x, y), asked = (x, y) => y[0] > x[0] ? y : x;
  const late = (x, y, when, size) => y[when] > x[when] || (y[when] === x[when] && y[size] > x[size]) ? y : x;
  const g = a.game, h = b.game;
  return {
    game: Object.assign({}, g, {
      exp: most(g.exp, h.exp), longest: most(g.longest, h.longest), champion: most(g.champion, h.champion),
      day: late(g.day, h.day, "date", "right"), days: late(g.days, h.days, "last", "count"),
      time: merge(g.time, h.time, most), lives: merge(g.lives, h.lives, most), gyms: merge(g.gyms, h.gyms, most)
    }),
    stats: ["modes", "atk", "def", "questions"].reduce((s, k) => { s[k] = merge(a.stats[k], b.stats[k], asked); return s; }, {}),
    best: merge(a.best, b.best, most),
    hints: Object.assign({}, a.hints, b.hints)
  };
}

if (typeof module !== "undefined") module.exports = { ALL_TYPES, MODE_IDS, HINT_LENGTH, questionId, questionOf, packProgress, unpackProgress, mergeProgress };
