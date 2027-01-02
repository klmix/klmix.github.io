/* Reads the team, the PC boxes, the bag and the Badges out of a save file of every game of the app but Blaze Black /
   Volt White: Generation 1 to 5.
   RPSAVE.read(bytes) -> { game, ver, trainer, mons: [...], box: [...], bag: [[item number, how many], ...] or null,
   badges, eggs, bad } or { err: a text for the player }.
   The file is only read, never changed, and it stays on the device. Numbers become names with web/save_ids.js.
   Heartfelt Gold has its own numbers in items_hfg.js: load that file, then finish(result) fills in species and forms. */
(function () {
  'use strict';
  const IDS = window.SAVEIDS;
  const u8 = (b, o) => b[o], u16 = (b, o) => b[o] | b[o + 1] << 8, u32 = (b, o) => (b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24) >>> 0;
  // The four parts of a Pokémon are stored in one of 24 orders: ORDER[n] says which part comes first, second, ...
  const ORDER = [];
  [0, 1, 2, 3].forEach(a => [0, 1, 2, 3].forEach(b => [0, 1, 2, 3].forEach(c => { if (a !== b && a !== c && b !== c) ORDER.push([a, b, c, 6 - a - b - c]); })));
  // IVs and EVs are stored as HP, Atk, Def, Speed, Sp. Atk, Sp. Def; the app keeps Speed last
  const STATS = [0, 1, 2, 4, 5, 3];
  const ivs = w => STATS.map(i => w >>> 5 * i & 31);
  const evs = (b, o) => STATS.map(i => b[o + i]);
  const moves = (b, o) => [0, 1, 2, 3].map(i => u16(b, o + 2 * i)).filter(Boolean);
  // Experience points for a level, by how fast the species grows (IDS.gr). A Pokémon in a PC box stores no level.
  const CURVE = [n => n * n * n,
    n => n * n * n * (n <= 50 ? (100 - n) / 50 : n <= 68 ? (150 - n) / 100 : n <= 98 ? Math.floor((1911 - 10 * n) / 3) / 500 : (160 - n) / 100),
    n => n * n * n * (n <= 15 ? Math.floor((n + 1) / 3) + 24 : n <= 36 ? n + 14 : Math.floor(n / 2) + 32) / 50,
    n => Math.floor(6 * n * n * n / 5) - 15 * n * n + 100 * n - 140,
    n => 4 * n * n * n / 5,
    n => 5 * n * n * n / 4];
  function levelOf(id, exp) {
    const f = CURVE[IDS.gr[id - 1]] || CURVE[0];
    let n = 1;
    while (n < 100 && Math.floor(f(n + 1) + 1e-6) <= exp) n++;
    return n;
  }
  // Pockets of a bag: [place, number of slots, key the amounts are mixed with]. null if it holds what no bag can hold.
  function pockets(b, at, list) {
    const n = {};
    let ok = true;
    list.forEach(p => {
      for (let i = 0; i < p[1]; i++) {
        const o = at + p[0] + 4 * i, id = u16(b, o), c = u16(b, o + 2) ^ (p[2] || 0);
        if (!id || !c) continue;
        if (c > 999 || id > 4000) ok = false;
        n[id] = (n[id] || 0) + c;
      }
    });
    return ok ? Object.keys(n).map(i => [+i, n[i]]) : null;
  }
  const bits = x => { let n = 0; for (; x; x >>= 1) n += x & 1; return n; };
  // The Pokémon of the boxes: get(i) gives the one in place i, null for a broken and 0 for an empty place
  function boxes(out, n, size, get) {
    for (let i = 0; i < n * size; i++) {
      const m = get(i / size | 0, i % size);
      if (m === 0) continue;
      if (!m) out.bad++; else if (m.egg) out.eggs++; else { m.at = i / size | 0; out.box.push(m); }
    }
  }
  function crc16(b, o, n) {                             // CRC-16-CCITT
    let c = 0xFFFF;
    for (let i = o; i < o + n; i++) {
      c ^= b[i] << 8;
      for (let k = 0; k < 8; k++) c = (c & 0x8000 ? c << 1 ^ 0x1021 : c << 1) & 0xFFFF;
    }
    return c;
  }

  // ------------------------------------------------------------------ Gen 3
  const text3 = (b, o, n) => { let s = ''; for (let i = 0; i < n && b[o + i] !== 0xFF; i++) s += IDS.ch3[b[o + i]] || ''; return s.trim(); };
  function mon3(b, o, box) {
    const pid = u32(b, o), ot = u32(b, o + 4), key = (pid ^ ot) >>> 0, d = new Uint8Array(48), ord = ORDER[pid % 24];
    let sum = 0;
    for (let i = 0; i < 12; i++) {
      const w = (u32(b, o + 32 + 4 * i) ^ key) >>> 0, at = 12 * ord[i / 3 | 0] + 4 * (i % 3);
      for (let k = 0; k < 4; k++) d[at + k] = w >>> 8 * k & 255;
      sum += (w & 0xFFFF) + (w >>> 16);
    }
    if ((sum & 0xFFFF) !== u16(b, o + 28)) return null;
    const sp = u16(d, 0), id = sp < 252 ? sp : IDS.sp3[sp - 277], w = u32(d, 40), from = u16(d, 38);
    if (!id) return null;
    return { id, form: 0, item: u16(d, 2), mv: moves(d, 12), slot: w >>> 31, iv: ivs(w), ev: evs(d, 24), nat: pid % 25, lv: box ? levelOf(id, u32(d, 4)) : u8(b, o + 84),
      nick: text3(b, o + 8, 10), egg: !!(w >>> 30 & 1), key: pid.toString(16) + '-' + ot.toString(16), ot, from: from >> 7 & 15 };
  }
  function read3(b) {
    let best = null;
    [0, 14].forEach(s0 => {                             // two save slots, 14 sectors each; the newer whole one counts
      const sec = {};
      let count = -1;
      for (let i = s0; i < s0 + 14; i++) {
        const o = i * 4096;
        if (o + 4096 > b.length || u32(b, o + 4088) !== 0x08012025) continue;
        const id = u16(b, o + 4084);
        if (id < 14) { sec[id] = o; count = u32(b, o + 4092); }
      }
      if (sec[0] == null || sec[1] == null) return;
      const newer = best && (count === 0 && best.count === 0xFFFFFFFF || count > best.count && !(best.count === 0 && count === 0xFFFFFFFF));
      if (!best || newer) best = { sec, count };
    });
    if (!best) return null;
    const s2 = best.sec[0], s1 = best.sec[1], code = u32(b, s2 + 0xAC);
    // Ruby and Sapphire have nothing at this place and stop at 0x890; Emerald writes more
    let more = !!code;
    for (let i = 0x890; i < 0xF2C && !more; i++) more = b[s2 + i] !== 0;
    const game = !more ? 'rs' : code === 1 ? 'fr' : 'em', at = s1 + (game === 'fr' ? 0x34 : 0x234);
    const out = blank(game, text3(b, s2, 7)), me = u32(b, s2 + 10);
    collect(out, u8(b, at), i => mon3(b, at + 4 + 100 * i));
    // The large part with the bag and the boxes are cut into pieces of 3968 bytes, one for each sector
    const join = (from, to) => { const d = new Uint8Array(3968 * (to - from + 1)); for (let i = from; i <= to; i++) if (best.sec[i] != null) d.set(b.subarray(best.sec[i], best.sec[i] + 3968), 3968 * (i - from)); return d; };
    const big = join(1, 4), pc = join(5, 13);
    const key = game === 'em' ? code & 0xFFFF : game === 'fr' ? u16(b, s2 + 0xF20) : 0;
    out.bag = game === 'rs' ? pockets(big, 0x498, [[0, 50], [0xC8, 20], [0x118, 20], [0x168, 16], [0x1A8, 64], [0x2A8, 46]])
      : game === 'em' ? pockets(big, 0x498, [[0, 50], [0xC8, 30, key], [0x140, 30, key], [0x1B8, 16, key], [0x1F8, 64, key], [0x2F8, 46, key]])
        : pockets(big, 0x298, [[0, 30], [0x78, 42, key], [0x120, 30, key], [0x198, 13, key], [0x1CC, 58, key], [0x2B4, 43, key]]);
    const flag = { rs: [0x1220, 0x807], em: [0x1270, 0x867], fr: [0xEE0, 0x820] }[game];
    for (let i = 0; i < 8; i++) { const f = flag[1] + i; out.badges += big[flag[0] + (f >> 3)] >> (f & 7) & 1; }
    boxes(out, 14, 30, (x, i) => { const o = 4 + 80 * (30 * x + i); return pc[o + 19] & 2 ? mon3(pc, o, true) : 0; });
    version(out, me);
    return out;
  }
  // Both versions of a pair write the same file: a Pokémon you caught yourself knows which of them it is
  const FROM = { rs: { 1: 's', 2: 'r' }, fr: { 4: 'f', 5: 'l' }, dp: { 10: 'd', 11: 'p' }, hgss: { 7: 'h', 8: 's' } };
  function version(out, me) {
    const f = FROM[out.game] || {};
    out.mons.concat(out.box).forEach(m => { if (!out.ver && m.ot === me && f[m.from]) out.ver = f[m.from]; });
  }

  // ------------------------------------------------------------------ Gen 1 and 2
  const be = (b, o) => b[o] << 8 | b[o + 1];
  const text1 = (b, o, n) => { let s = ''; for (let i = 0; i < n && b[o + i] !== 0x50; i++) s += b[o + i] === 0x7F ? ' ' : IDS.ch1[b[o + i] - 0x80] || ''; return s.trim(); };
  const sum1 = (b, o, end) => { let s = 0; for (let i = o; i < end; i++) s += b[i]; return s; };
  // DVs: Attack, Defense, Speed, Special with 4 bits each; the HP DV is made of their last bits
  function dvs(b, o) {
    const a = b[o] >> 4, d = b[o] & 15, e = b[o + 1] >> 4, c = b[o + 1] & 15;
    return [(a & 1) << 3 | (d & 1) << 2 | (e & 1) << 1 | c & 1, a, d, c, c, e];
  }
  // Stat Exp. is stored as HP, Attack, Defense, Speed, Special
  const statExp = (b, o) => [0, 1, 2, 4, 4, 3].map(i => be(b, o + 2 * i));
  // A team: the count, six species and an end mark, the Pokémon, their Trainers' names, their nicknames
  function team1(b, at, size, get) {
    const n = b[at];
    if (n < 1 || n > 6 || b[at + 1 + n] !== 0xFF) return n ? { bad: 1 } : { mons: [] };
    return { mons: Array.from({ length: n }, (_, i) => get(at + 8 + size * i, at + 8 + 6 * size + 66 + 11 * i, b[at + 1 + i])) };
  }
  // A box: 20 places, the species, their Pokémon, their Trainers' names, their nicknames
  function box1(out, b, at, k, size, get) {
    const n = b[at];
    if (n > 20 || b[at + 1 + n] !== 0xFF) return;
    for (let i = 0; i < n; i++) {
      const m = get(at + 22 + size * i, at + 22 + 20 * size + 220 + 11 * i, b[at + 1 + i]);
      if (!m) out.bad++; else if (m.egg) out.eggs++; else { m.at = k; out.box.push(m); }
    }
  }
  // Items: the count, then number and amount of each. one: key items have no amount
  function list1(b, at, max, n, single) {
    if (b[at] > max) return;
    for (let i = 0; i < b[at]; i++) { const id = b[at + 1 + (single ? i : 2 * i)], c = single ? 1 : b[at + 2 + 2 * i]; if (id && id !== 255) n[id] = (n[id] || 0) + c; }
  }
  // A list ends with 255 right after its last item
  const isList = (b, at, max, single) => b[at] <= max && b[at + 1 + (single ? 1 : 2) * b[at]] === 255;
  const bagOf = n => Object.keys(n).map(i => [+i, n[i]]);
  function one(b, o, nick, m, id, ot, dv) {
    const mv = [0, 1, 2, 3].map(i => b[o + m + i]).filter(Boolean);
    return { id, form: 0, item: 0, mv, iv: dvs(b, dv), ev: statExp(b, dv - 10), nat: null, nick: text1(b, nick, 11), egg: false, key: 'g' + be(b, ot).toString(16) + '-' + be(b, dv).toString(16), ot: be(b, ot), from: 0 };
  }
  function read1(b) {
    if ((~sum1(b, 0x2598, 0x3523) & 255) !== b[0x3523]) return null;
    const get = lv => (o, nick, sp) => {
      const id = IDS.sp1[b[o]];
      return id && b[o] === sp ? Object.assign(one(b, o, nick, 8, id, o + 12, o + 27), { lv: b[o + lv] }) : null;
    };
    const t = team1(b, 0x2F2C, 44, get(33)), n = {};
    // Yellow Legacy has room for 39 more items in the bag, so what follows stands 78 bytes later
    const yl = isList(b, 0x2834, 50) && (b[0x289A] & 127) < 12 ? 0x4E : 0;
    // Yellow keeps the happiness of Pikachu where Red and Blue have nothing
    const out = gbOut(b, yl ? 'yel' : b[0x271C] ? 'ye' : 'rb', 0x2598, t);
    list1(b, 0x25C9, yl ? 59 : 20, n); list1(b, 0x27E6 + yl, 50, n);
    out.bag = bagOf(n); out.badges = bits(b[0x2602 + yl]);
    // The open box has its own place. The others are only there once the player has changed the box
    const box = b[0x284C + yl], now = box & 127;
    for (let i = 0; i < 12; i++) {
      if (i === now) box1(out, b, 0x30C0, i, 33, get(3));
      else if (box & 128) box1(out, b, (i < 6 ? 0x4000 : 0x6000) + i % 6 * 0x462, i, 33, get(3));
    }
    return out;
  }
  function read2(b) {
    if (b[0x2008] !== 99) return null;
    const sum = end => sum1(b, 0x2009, end) & 0xFFFF;
    const cr = b[0x2D0F] === 127 && sum(0x2B83) === u16(b, 0x2D0D);
    if (!cr && !(b[0x2D6B] === 127 && sum(0x2D69) === u16(b, 0x2D69))) return null;
    const get = (o, nick, sp) => {
      const id = b[o];
      return id >= 1 && id <= 251 ? Object.assign(one(b, o, nick, 2, id, o + 6, o + 21), { item: b[o + 1], lv: b[o + 31], egg: sp === 253 }) : null;
    };
    const t = team1(b, cr ? 0x2865 : 0x288A, 48, get), n = {}, at = cr ? 0x23E7 : 0x23E6;
    // Crystal Legacy has room for 84 items, which moves the lists behind them. Its TM numbers have no gaps
    const cl = cr && isList(b, at + 0xE3, 25, true) && isList(b, at + 0x168, 12), out = gbOut(b, cl ? 'crl' : cr ? 'cr' : 'gs', 0x200B, t);
    // 50 TMs and 7 HMs have a place each, with two gaps in their numbers
    for (let i = 0; i < 57; i++) if (b[at + i]) n[cl ? 0xC1 + i : 0xBF + i + (i > 3 ? 1 : 0) + (i > 27 ? 1 : 0)] = b[at + i];
    (cl ? [[0x39, 84], [0xE3, 25, true], [0x168, 12], [0x1B5, 50]] : [[0x39, 20], [0x63, 26, true], [0x7E, 12], [0x98, 50]]).forEach(l => list1(b, at + l[0], l[1], n, l[2]));
    out.bag = bagOf(n); out.badges = bits(b[at - 2]) + bits(b[at - 1]);
    for (let i = 0; i < 14; i++) box1(out, b, (i < 7 ? 0x4000 : 0x6000) + i % 7 * 0x450, i, 32, get);
    return out;
  }
  function gbOut(b, game, name, t) {
    const out = blank(game, text1(b, name, 11));
    out.bad = t.bad || 0;
    if (t.mons) collect(out, t.mons.length, i => t.mons[i]);
    return out;
  }

  // ------------------------------------------------------------------ Gen 4 and 5
  const text4 = (b, o, n) => { let s = ''; for (let i = 0; i < n; i++) { const c = u16(b, o + 2 * i); if (c === 0xFFFF || !c) break; s += IDS.ch4[c - 0x121] || ''; } return s.trim(); };
  const text5 = (b, o, n) => { let s = ''; for (let i = 0; i < n; i++) { const c = u16(b, o + 2 * i); if (c === 0xFFFF || !c) break; s += c === 0x246D ? '♂' : c === 0x246E ? '♀' : String.fromCharCode(c); } return s.trim(); };
  function unlock(b, o, n, seed, d, to) {               // the game's random numbers, seeded, on top of the data
    for (let i = 0; i < n; i += 2) {
      seed = (Math.imul(seed, 0x41C64E6D) + 0x6073) >>> 0;
      const w = u16(b, o + i) ^ seed >>> 16;
      d[to + i] = w & 255; d[to + i + 1] = w >> 8;
    }
  }
  function mon45(b, o, gen, hack, box) {
    const pid = u32(b, o), chk = u16(b, o + 6), raw = new Uint8Array(128), d = new Uint8Array(0x90), ord = ORDER[(pid >>> 13 & 31) % 24];
    unlock(b, o + 8, 128, chk, raw, 0);
    let sum = 0;
    for (let i = 0; i < 128; i += 2) sum += u16(raw, i);
    if ((sum & 0xFFFF) !== chk) return null;
    for (let i = 0; i < 4; i++) d.set(raw.subarray(32 * i, 32 * i + 32), 8 + 32 * ord[i]);
    if (!box) unlock(b, o + 0x88, 8, pid, d, 0x88);
    const w = u32(d, 0x38), id = u16(d, 8), ot = u32(d, 0x0C);
    if (!id) return null;
    // Heartfelt Gold: the ability has a ninth bit in front of the experience points, a mint leaves the new nature in two unused bytes
    const mint = hack ? u16(d, 0x42) >> 1 & 31 : 0, more = hack ? { sex: d[0x40] >> 1 & 3 } : null;
    return Object.assign({ id, form: d[0x40] >> 3, item: u16(d, 0x0A), mv: moves(d, 0x28), ab: d[0x15] | (hack ? d[0x13] >> 7 << 8 : 0), iv: ivs(w), ev: evs(d, 0x18), nat: gen === 5 ? d[0x41] : mint ? mint - 1 : pid % 25,
      lv: box ? 0 : d[0x8C], exp: u32(d, 0x10) & (hack ? 0x1FFFFF : 0xFFFFFFFF), nick: w >>> 31 ? (gen === 5 ? text5 : text4)(d, 0x48, 11) : '', egg: !!(w >>> 30 & 1), key: pid.toString(16) + '-' + ot.toString(16), ot, from: d[0x5F] }, more);
  }
  const k4 = g => g === 'hgss' || g === 'hfg';
  // A Pokémon in a box, 0 for an empty place. Its level comes from its experience points (finish() for Heartfelt Gold)
  function stored(b, o, gen, hack) {
    if (!u32(b, o) && !u16(b, o + 6) || u32(b, o) === 0xFFFFFFFF && u16(b, o + 6) === 0xFFFF) return 0;
    const d = mon45(b, o, gen, hack, true);
    // A place the game has cleared is an empty Pokémon, not a broken one
    if (!d) { const raw = new Uint8Array(128), chk = u16(b, o + 6); let sum = 0; unlock(b, o + 8, 128, chk, raw, 0); for (let i = 0; i < 128; i += 2) sum += u16(raw, i); return (sum & 0xFFFF) === chk ? 0 : null; }
    if (!hack) d.lv = levelOf(d.id, d.exp);
    return d;
  }
  function read4(b) {
    // Length of the part with the team, of its footer, places of the Trainer and of the team
    const KINDS = [['pt', 0xCF2C, 20, 0x68, 0x9C], ['dp', 0xC100, 20, 0x64, 0x94], ['hgss', 0xF628, 16, 0x64, 0x94], ['hfg', 0xFFA0, 16, 0x64, 0x94]];
    let best = null;
    [0, 0x40000].forEach(o => KINDS.forEach(k => {      // two copies; the footer counts the saves
      const n = k[1], foot = o + n - k[2];
      if (u32(b, o + n - 12) !== n || crc16(b, o, n - k[2]) !== u16(b, o + n - 2)) return;
      const x = { o, k, a: u32(b, foot), b: k[2] === 20 ? u32(b, foot + 4) : 0 };
      if (!best || x.a > best.a || x.a === best.a && x.b > best.b) best = x;
    }));
    if (!best) return null;
    const me = best.o + best.k[3], at = best.o + best.k[4];
    const g = best.k[0], hfg = g === 'hfg', out = blank(g, text4(b, me, 8));
    collect(out, u8(b, at), i => mon45(b, at + 4 + 236 * i, 4, hfg));
    // Items, key items, TMs, mail, medicine, Berries, Balls, battle items. Heartfelt Gold has more room for some of them
    const room = hfg ? [245, 92, 101, 12, 40, 64, 26, 30] : g === 'hgss' ? [165, 50, 101, 12, 40, 64, 24, 30] : [165, 50, 100, 12, 40, 64, 15, 30];
    let p = 0;
    out.bag = pockets(b, best.o + { pt: 0x630, dp: 0x624, hgss: 0x644, hfg: 0x644 }[g], room.map(n => { const x = [p, n]; p += 4 * n; return x; }));
    out.badges = bits(u8(b, me + 0x1A)) + (k4(g) ? bits(u8(b, me + 0x1F)) : 0);
    // The boxes are a part of their own, also in two copies: where it starts, how long it is, the first box, bytes for each box
    const PC = { pt: [0xCF2C, 0x121E4, 4, 0xFF0, 18], dp: [0xC100, 0x121E0, 4, 0xFF0, 18], hgss: [0xF700, 0x12310, 0, 0x1000, 18], hfg: [0x10000, 0x1E4F8, 0, 0x1000, 30] }[g];
    let pc = null;
    [0, 0x40000].forEach(o => {
      const at = o + PC[0], n = PC[1], foot = at + n - best.k[2];
      if (at + n > b.length || u32(b, at + n - 12) !== n) return;
      const x = { at, ok: crc16(b, at, n - best.k[2]) === u16(b, at + n - 2), a: u32(b, foot), b: best.k[2] === 20 ? u32(b, foot + 4) : 0 };
      if (!pc || x.ok > pc.ok || x.ok === pc.ok && (x.a > pc.a || x.a === pc.a && x.b > pc.b)) pc = x;
    });
    if (pc) boxes(out, PC[4], 30, (x, i) => stored(b, pc.at + PC[2] + PC[3] * x + 136 * i, 4, hfg));
    version(out, u32(b, me + 16));
    return out;
  }
  function read5(b) {
    const foot = (o, main, n) => crc16(b, o + main - 0x100, n) === u16(b, o + main - 0x100 + n + 14);
    // Black 2 and White 2 have a longer save with the team in the same place
    const find = (main, n) => [0, main].filter(x => foot(x, main, n) && crc16(b, x + 0x18E00, 0x534) === u16(b, x + 0x19336))[0];
    const o1 = find(0x24000, 0x8C), o = o1 != null ? o1 : find(0x26000, 0x94);
    if (o == null) return null;
    const v = u8(b, o + 0x1941F), bw = o1 != null, out = blank(bw ? 'bw' : 'b2w2', text5(b, o + 0x19404, 8));
    out.ver = { 20: 'w', 21: 'b', 22: 'w', 23: 'b' }[v] || '';
    collect(out, u8(b, o + 0x18E04), i => mon45(b, o + 0x18E08 + 220 * i, 5));
    // Items, key items, TMs, medicine, Berries
    out.bag = pockets(b, o + 0x18400, [[0, 310], [0x4D8, 83], [0x624, 109], [0x7D8, 48], [0x898, 64]]);
    out.badges = bits(u8(b, o + (bw ? 0x21204 : 0x21104)));
    boxes(out, 24, 30, (x, i) => stored(b, o + 0x400 + 0x1000 * x + 136 * i, 5));
    return out;
  }
  const blank = (game, trainer) => ({ game, trainer, ver: '', mons: [], box: [], bag: null, badges: 0, eggs: 0, bad: 0 });
  function collect(out, n, get) {
    if (n > 6) { out.bad++; return; }
    for (let i = 0; i < n; i++) {
      const m = get(i);
      if (!m) out.bad++; else if (m.egg) out.eggs++; else out.mons.push(m);
    }
  }

  // Item, move and ability names of a Pokémon in the game (Platinum and Renegade Platinum write the same file)
  const LIKE = { ye: 'rb', yel: 'rb', crl: 'cr', rp: 'pt', hgss: 'pt', dp: 'pt', b2w2: 'bw', rs: 'em', gs: 'cr', bbvw: 'bw', bb2: 'b2w2', bb2r: 'b2w2', sgss: 'hgss', fro: 'fr' };
  const itemName = (g, i) => (IDS.it[g] || {})[i] || (LIKE[g] ? itemName(LIKE[g], i) : '');
  const moveName = (g, i) => (g === 'rp' && IDS.mvrp[i]) || ((IDS.mvh || {})[g] || {})[i] || IDS.mv[i] || '';

  // Heartfelt Gold: the species after Arceus stand 50 numbers later, and numbers from 1076 on are forms (SAVEIDS_HFG in items_hfg.js).
  // m.fk is the key of its form, '' for the usual one
  function finish(r) {
    const H = window.SAVEIDS_HFG;
    if (r.game !== 'hfg' || !H) return r;
    r.mons.concat(r.box).forEach(m => {
      if (m.fk != null) return;
      let id = m.id, f = m.form;
      if (id > 1075) { const x = H.rc[id - 1076] || 0; id = x >> 6; f = x & 63; } else if (id > 543) id -= 50; else if (id > 493) id = 0;
      m.id = id; m.fk = f ? (H.fm[id] || '').split(',')[f] || '' : '';
      if (!m.lv) m.lv = levelOf(id || 1, m.exp);
    });
    r.box = r.box.filter(m => m.id);
    return r;
  }

  function read(bytes) {
    let r = null;
    // Some tools put 500 bytes in front of a DS save (Action Replay)
    if (bytes.length >= 0x80000) [bytes, bytes.length >= 0x80000 + 500 ? bytes.subarray(500) : null].forEach(b => { if (b && !r) r = read4(b) || read5(b); });
    if (!r && bytes.length >= 0xE000) r = read3(bytes);
    if (!r && bytes.length >= 0x8000) r = read2(bytes) || read1(bytes);
    if (!r) return { err: 'No save of these games found in this file. Pick the save file the game writes when you save in the game. It often ends in .sav, .srm or .dsv. A save state of an emulator does not work.' };
    if (!r.err && !r.mons.length) return { err: r.bad ? 'The team in this save file is damaged. Save again in the game and try once more.' : 'There is no Pokémon in the team of this save yet.' };
    return r;
  }
  window.RPSAVE = { read, finish, itemName, moveName, abilityName: i => IDS.ab[i] || '' };
})();
