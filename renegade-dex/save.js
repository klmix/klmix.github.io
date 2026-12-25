/* Reads the team out of a save file of Emerald, FireRed / LeafGreen, Platinum (and Renegade Platinum), Black / White and
   Black 2 / White 2.
   RPSAVE.read(bytes) -> { game, ver, trainer, mons: [...], eggs, bad } or { err: a text for the player }.
   The file is only read, never changed, and it stays on the device. Numbers become names with web/save_ids.js. */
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
    if (!more) return { err: 'This is a Ruby or Sapphire save. The app does not have those games.' };
    const game = code === 1 ? 'fr' : 'em', at = s1 + (game === 'fr' ? 0x34 : 0x234);
    const out = { game, trainer: text3(b, s2, 7), ver: '', mons: [], eggs: 0, bad: 0 }, me = u32(b, s2 + 10);
    collect(out, u8(b, at), i => mon3(b, at + 4 + 100 * i));
    // FireRed and LeafGreen write the same file: a Pokémon you caught yourself knows which of them it is
    if (game === 'fr') out.mons.forEach(m => { if (!out.ver && m.ot === me && (m.from === 4 || m.from === 5)) out.ver = m.from === 4 ? 'f' : 'l'; });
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
  function mon45(b, o, gen) {
    const pid = u32(b, o), chk = u16(b, o + 6), raw = new Uint8Array(128), d = new Uint8Array(0x90), ord = ORDER[(pid >>> 13 & 31) % 24];
    unlock(b, o + 8, 128, chk, raw, 0);
    let sum = 0;
    for (let i = 0; i < 128; i += 2) sum += u16(raw, i);
    if ((sum & 0xFFFF) !== chk) return null;
    for (let i = 0; i < 4; i++) d.set(raw.subarray(32 * i, 32 * i + 32), 8 + 32 * ord[i]);
    unlock(b, o + 0x88, 8, pid, d, 0x88);
    const w = u32(d, 0x38), id = u16(d, 8), ot = u32(d, 0x0C);
    if (!id) return null;
    return { id, form: d[0x40] >> 3, item: u16(d, 0x0A), mv: moves(d, 0x28), ab: d[0x15], iv: ivs(w), ev: evs(d, 0x18), nat: gen === 5 ? d[0x41] : pid % 25,
      lv: d[0x8C], nick: w >>> 31 ? (gen === 5 ? text5 : text4)(d, 0x48, 11) : '', egg: !!(w >>> 30 & 1), key: pid.toString(16) + '-' + ot.toString(16), ot, from: d[0x5F] };
  }
  function read4(b) {
    const SIZE = 0xCF2C;
    const size = (o, n) => u32(b, o + n - 12) === n;
    let best = null;
    [0, 0x40000].forEach(o => {                         // two copies; the footer counts the saves
      if (!size(o, SIZE) || crc16(b, o, SIZE - 20) !== u16(b, o + SIZE - 2)) return;
      const x = { o, a: u32(b, o + SIZE - 20), b: u32(b, o + SIZE - 16) };
      if (!best || x.a > best.a || x.a === best.a && x.b > best.b) best = x;
    });
    if (!best) {
      if ([0, 0x40000].some(o => size(o, 0xC100))) return { err: 'This is a Diamond or Pearl save. The app does not have those games.' };
      if ([0, 0x40000].some(o => size(o, 0xF628))) return { err: 'This is a HeartGold or SoulSilver save. The app does not have those games.' };
      return null;
    }
    const out = { game: 'pt', trainer: text4(b, best.o + 0x68, 8), ver: '', mons: [], eggs: 0, bad: 0 }, at = best.o + 0x9C;
    collect(out, u8(b, at), i => mon45(b, at + 4 + 236 * i, 4));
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
  const itemName = (g, i) => (g === 'rp' && IDS.it.rp[i]) || (g === 'b2w2' && IDS.it.b2w2[i]) || (IDS.it[{ rp: 'pt', b2w2: 'bw' }[g] || g] || [])[i] || '';
  const moveName = (g, i) => (g === 'rp' && IDS.mvrp[i]) || IDS.mv[i] || '';

  function read(bytes) {
    let r = null;
    // Some tools put 500 bytes in front of a DS save (Action Replay)
    if (bytes.length >= 0x80000) [bytes, bytes.length >= 0x80000 + 500 ? bytes.subarray(500) : null].forEach(b => { if (b && !r) r = read4(b) || read5(b); });
    if (!r && bytes.length >= 0xE000) r = read3(bytes);
    if (!r) return { err: 'No save of these games found in this file. Pick the save file the game writes when you save in the game. It often ends in .sav, .srm or .dsv. A save state of an emulator does not work.' };
    if (!r.err && !r.mons.length) return { err: r.bad ? 'The team in this save file is damaged. Save again in the game and try once more.' : 'There is no Pokémon in the team of this save yet.' };
    return r;
  }
  window.RPSAVE = { read, itemName, moveName, abilityName: i => IDS.ab[i] || '' };
})();
