/* Reads the team out of a save file of every game of the app but Blaze Black / Volt White: Generation 1 to 5.
   RPSAVE.read(bytes) -> { game, ver, trainer, mons: [...], eggs, bad } or { err: a text for the player }.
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
  function mon3(b, o) {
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
    return { id, form: 0, item: u16(d, 2), mv: moves(d, 12), slot: w >>> 31, iv: ivs(w), ev: evs(d, 24), nat: pid % 25, lv: u8(b, o + 84),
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
    const out = { game, trainer: text3(b, s2, 7), ver: '', mons: [], eggs: 0, bad: 0 }, me = u32(b, s2 + 10);
    collect(out, u8(b, at), i => mon3(b, at + 4 + 100 * i));
    version(out, me);
    return out;
  }
  // Both versions of a pair write the same file: a Pokémon you caught yourself knows which of them it is
  const FROM = { rs: { 1: 's', 2: 'r' }, fr: { 4: 'f', 5: 'l' }, dp: { 10: 'd', 11: 'p' }, hgss: { 7: 'h', 8: 's' } };
  function version(out, me) {
    const f = FROM[out.game] || {};
    out.mons.forEach(m => { if (!out.ver && m.ot === me && f[m.from]) out.ver = f[m.from]; });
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
  function one(b, o, nick, m, id, ot, dv) {
    const mv = [0, 1, 2, 3].map(i => b[o + m + i]).filter(Boolean);
    return { id, form: 0, item: 0, mv, iv: dvs(b, dv), ev: statExp(b, dv - 10), nat: null, nick: text1(b, nick, 11), egg: false, key: 'g' + be(b, ot).toString(16) + '-' + be(b, dv).toString(16), ot: be(b, ot), from: 0 };
  }
  function read1(b) {
    if ((~sum1(b, 0x2598, 0x3523) & 255) !== b[0x3523]) return null;
    const t = team1(b, 0x2F2C, 44, (o, nick, sp) => {
      const id = IDS.sp1[b[o]];
      return id && b[o] === sp ? Object.assign(one(b, o, nick, 8, id, o + 12, o + 27), { lv: b[o + 33] }) : null;
    });
    // Yellow keeps the happiness of Pikachu where Red and Blue have nothing
    return gbOut(b, b[0x271C] ? 'ye' : 'rb', 0x2598, t);
  }
  function read2(b) {
    if (b[0x2008] !== 99) return null;
    const sum = end => sum1(b, 0x2009, end) & 0xFFFF;
    const cr = b[0x2D0F] === 127 && sum(0x2B83) === u16(b, 0x2D0D);
    if (!cr && !(b[0x2D6B] === 127 && sum(0x2D69) === u16(b, 0x2D69))) return null;
    const t = team1(b, cr ? 0x2865 : 0x288A, 48, (o, nick, sp) => {
      const id = b[o];
      return id >= 1 && id <= 251 ? Object.assign(one(b, o, nick, 2, id, o + 6, o + 21), { item: b[o + 1], lv: b[o + 31], egg: sp === 253 }) : null;
    });
    return gbOut(b, cr ? 'cr' : 'gs', 0x200B, t);
  }
  function gbOut(b, game, name, t) {
    const out = { game, trainer: text1(b, name, 11), ver: '', mons: [], eggs: 0, bad: t.bad || 0 };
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
  function mon45(b, o, gen, hack) {
    const pid = u32(b, o), chk = u16(b, o + 6), raw = new Uint8Array(128), d = new Uint8Array(0x90), ord = ORDER[(pid >>> 13 & 31) % 24];
    unlock(b, o + 8, 128, chk, raw, 0);
    let sum = 0;
    for (let i = 0; i < 128; i += 2) sum += u16(raw, i);
    if ((sum & 0xFFFF) !== chk) return null;
    for (let i = 0; i < 4; i++) d.set(raw.subarray(32 * i, 32 * i + 32), 8 + 32 * ord[i]);
    unlock(b, o + 0x88, 8, pid, d, 0x88);
    const w = u32(d, 0x38), id = u16(d, 8), ot = u32(d, 0x0C);
    if (!id) return null;
    // Heartfelt Gold: the ability has a ninth bit in front of the experience points, a mint leaves the new nature in two unused bytes
    const mint = hack ? u16(d, 0x42) >> 1 & 31 : 0, more = hack ? { sex: d[0x40] >> 1 & 3 } : null;
    return Object.assign({ id, form: d[0x40] >> 3, item: u16(d, 0x0A), mv: moves(d, 0x28), ab: d[0x15] | (hack ? d[0x13] >> 7 << 8 : 0), iv: ivs(w), ev: evs(d, 0x18), nat: gen === 5 ? d[0x41] : mint ? mint - 1 : pid % 25,
      lv: d[0x8C], nick: w >>> 31 ? (gen === 5 ? text5 : text4)(d, 0x48, 11) : '', egg: !!(w >>> 30 & 1), key: pid.toString(16) + '-' + ot.toString(16), ot, from: d[0x5F] }, more);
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
    const out = { game: best.k[0], trainer: text4(b, me, 8), ver: '', mons: [], eggs: 0, bad: 0 };
    collect(out, u8(b, at), i => mon45(b, at + 4 + 236 * i, 4, out.game === 'hfg'));
    version(out, u32(b, me + 16));
    return out;
  }
  function read5(b) {
    const foot = (o, main, n) => crc16(b, o + main - 0x100, n) === u16(b, o + main - 0x100 + n + 14);
    // Black 2 and White 2 have a longer save with the team in the same place
    const find = (main, n) => [0, main].filter(x => foot(x, main, n) && crc16(b, x + 0x18E00, 0x534) === u16(b, x + 0x19336))[0];
    const o1 = find(0x24000, 0x8C), o = o1 != null ? o1 : find(0x26000, 0x94);
    if (o == null) return null;
    const v = u8(b, o + 0x1941F), out = { game: o1 != null ? 'bw' : 'b2w2', trainer: text5(b, o + 0x19404, 8), ver: { 20: 'w', 21: 'b', 22: 'w', 23: 'b' }[v] || '', mons: [], eggs: 0, bad: 0 };
    collect(out, u8(b, o + 0x18E04), i => mon45(b, o + 0x18E08 + 220 * i, 5));
    return out;
  }
  function collect(out, n, get) {
    if (n > 6) { out.bad++; return; }
    for (let i = 0; i < n; i++) {
      const m = get(i);
      if (!m) out.bad++; else if (m.egg) out.eggs++; else out.mons.push(m);
    }
  }

  // Item, move and ability names of a Pokémon in the game (Platinum and Renegade Platinum write the same file)
  const LIKE = { rp: 'pt', hgss: 'pt', dp: 'pt', b2w2: 'bw', rs: 'em', gs: 'cr' };
  const itemName = (g, i) => (LIKE[g] && (IDS.it[g] || {})[i]) || (IDS.it[LIKE[g] || g] || [])[i] || '';
  const moveName = (g, i) => (g === 'rp' && IDS.mvrp[i]) || IDS.mv[i] || '';

  // Heartfelt Gold: the species after Arceus stand 50 numbers later, and numbers from 1076 on are forms (SAVEIDS_HFG in items_hfg.js).
  // m.fk is the key of its form, '' for the usual one
  function finish(r) {
    const H = window.SAVEIDS_HFG;
    if (r.game !== 'hfg' || !H) return r;
    r.mons.forEach(m => {
      if (m.fk != null) return;
      let id = m.id, f = m.form;
      if (id > 1075) { const x = H.rc[id - 1076] || 0; id = x >> 6; f = x & 63; } else if (id > 543) id -= 50; else if (id > 493) id = 0;
      m.id = id; m.fk = f ? (H.fm[id] || '').split(',')[f] || '' : '';
    });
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
