/* Pokémon, items and Badges as text: the format of Pokémon Showdown, which most calculators and editors read and write,
   with sections around it for the team, the boxes and the bag. docs/IMPORT.md describes it for other programs.
   RPSHARE.open(text, done): text, a link or a code. done({ text }) or done({ bytes }) for a save file, or done({ err }). game: the one named in a link
   RPSHARE.parse(text) -> { game, trainer, badges, sections, mons, box, bag, bad } with names as they stand in the text
   RPSHARE.write(data) -> text, RPSHARE.pack(text, done): the code of a text */
(function () {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  const MAX = 4 << 20;                                  // no save file is bigger
  const key = s => String(s).replace(/[éÉ]/g, 'e').replace(/♀/g, 'f').replace(/♂/g, 'm').toLowerCase().replace(/[^a-z0-9]/g, '');
  const STAT = { hp: 0, atk: 1, attack: 1, def: 2, defense: 2, spa: 3, spatk: 3, spattack: 3, spc: 3, special: 3, spd: 4, spdef: 4, spdefense: 4, spe: 5, speed: 5 };
  const SHOWN = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'];
  const int = (s, lo, hi, d) => { const n = parseInt(s, 10); return n >= lo && n <= hi ? n : d; };

  // "252 Atk / 4 SpD" or "31/20/5/…" in the order HP, Atk, Def, SpA, SpD, Spe
  function spread(s, rest, hi) {
    const o = [rest, rest, rest, rest, rest, rest], p = s.split(/[\/,]/).map(x => x.trim()).filter(Boolean);
    if (p.length === 6 && p.every(x => /^\d+$/.test(x))) return p.map(x => int(x, 0, hi, rest));
    p.forEach(x => {
      const n = /\d+/.exec(x), k = key(x.replace(/\d+/, '')), i = STAT[k];
      if (!n || i == null) return;
      o[i] = int(n[0], 0, hi, rest);
      if (k === 'spc' || k === 'special') o[4] = o[i];
    });
    return o;
  }
  // "Fighf (Breloom) (M) @ Expert Belt"
  function title(line) {
    const m = { name: '', nick: '', sex: '', item: '', ab: '', lv: 100, nat: '', iv: null, dv: null, ev: null, exp: null, mv: [], id: '' };
    const at = line.lastIndexOf(' @ ');
    let s = line;
    if (at > 0) { m.item = line.slice(at + 3).trim(); s = line.slice(0, at); }
    if (/^(none|no item|\(no item\))$/i.test(m.item)) m.item = '';
    s = s.trim();
    const g = /\s*\((M|F|N)\)$/i.exec(s);
    if (g) { m.sex = g[1].toUpperCase(); s = s.slice(0, g.index); }
    const n = /^(.*?)\s*\(([^()]+)\)$/.exec(s);
    if (n && n[1]) { m.nick = n[1].trim(); m.name = n[2].trim(); } else m.name = s.trim();
    return m;
  }
  // "Expert Belt x1", "3x Potion", "Potion: 3", "Potion"
  function amount(line) {
    let m = /^(.*\S)\s*(?:[x×*]\s*|[:=]\s*|\t\s*)(\d+)$/i.exec(line);
    if (m) return [m[1], +m[2]];
    m = /^(\d+)\s*[x×*]\s*(.+)$/i.exec(line) || /^(\d+)\s+(.+)$/.exec(line);
    return m ? [m[2], +m[1]] : [line, 1];
  }
  function parse(text) {
    const o = { game: '', trainer: '', badges: null, sections: false, mons: [], box: [], bag: null, bad: [] };
    let where = '', m = null, blank = true, head = true;
    String(text).replace(/^\uFEFF/, '').replace(/\u00A0/g, ' ').split(/\r\n|\r|\n/).forEach(raw => {
      const line = raw.trim();
      if (!line) { m = null; blank = true; return; }
      const h = /^={2,}\s*(.*?)\s*={2,}$/.exec(line), was = blank;
      blank = false;
      if (h) {
        const k = h[1].toLowerCase();
        m = null; blank = true;
        head = /^rundex\b/.test(k);
        where = /^(team|party)\b/.test(k) ? 'team' : /^(box|boxes|pc|daycare)\b/.test(k) ? 'box' : /^(bag|items|inventory)\b/.test(k) ? 'bag' : '';
        if (where) o.sections = true;
        if (where === 'bag' && !o.bag) o.bag = {};
        return;
      }
      const f = /^(Game|Version|Trainer|Badges)\s*:\s*(.*)$/i.exec(line);
      if (f && head && !m && where === '') {
        const k = f[1].toLowerCase();
        if (k === 'game') o.game = f[2]; else if (k === 'version') o.game += ' ' + f[2]; else if (k === 'trainer') o.trainer = f[2].slice(0, 20); else o.badges = int(f[2], 0, 16, null);
        return;
      }
      if (where === 'bag') {
        const a = amount(line);
        if (a[1] > 0 && a[1] < 1e5) o.bag[a[0]] = (o.bag[a[0]] || 0) + a[1];
        return;
      }
      // A new Pokémon: after an empty line, or a title line right after the moves of the last one
      if (!m || !was && m.mv.length && / @ /.test(line) && !/^[-~•–]/.test(line)) {
        if (/^[-~•–]\s/.test(line) || /^[\w .]+:\s/.test(line)) { o.bad.push(line.slice(0, 40)); return; }
        m = title(line);
        m.in = where;
        head = false;
        (where === 'box' ? o.box : o.mons).push(m);
        return;
      }
      let x;
      if ((x = /^[-~•–]\s*(.+)$/.exec(line))) {
        const n = x[1].split(' / ')[0].replace(/\s*[\[(][A-Za-z]+[\])]$/, '').trim();
        if (n && m.mv.length < 4 && !/^\(?(none|no move|empty)\)?$/i.test(n)) m.mv.push(n);
      } else if ((x = /^(?:(\S+) Nature|Nature\s*:\s*(\S+))/i.exec(line))) m.nat = x[1] || x[2];
      else if ((x = /^([A-Za-z. ]+?)\s*:\s*(.*)$/.exec(line))) {
        const k = key(x[1]), v = x[2].trim();
        if (k === 'ability') m.ab = v;
        else if (k === 'level' || k === 'lv') m.lv = int(v, 1, 100, 100);
        else if (k === 'ivs') m.iv = spread(v, 31, 31);
        else if (k === 'dvs') m.dv = spread(v, 15, 15);
        else if (k === 'evs') m.ev = spread(v, 0, 255);
        else if (k === 'statexp') m.exp = spread(v, 0, 65535);
        else if (k === 'item') m.item = /^(none|)$/i.test(v) ? '' : v;
        else if (k === 'id' || k === 'pid') m.id = v.toLowerCase().replace(/0x/g, '').replace(/[^0-9a-z-]/g, '').replace(/(^|-)0+(?=[0-9a-f])/g, '$1').slice(0, 20);
      }
    });
    return o;
  }

  const some = (v, keep) => v.map((n, i) => (keep(n) ? n + ' ' + SHOWN[i] : '')).filter(Boolean).join(' / ');
  // m: { name, nick, item, ab, lv, nat, iv, ev, mv, id, gb: DVs and Stat Exp. }. own: with the lines only this app reads
  function writeMon(m, own) {
    const l = [(m.nick ? `${m.nick} (${m.name})` : m.name) + (m.item ? ' @ ' + m.item : '')];
    if (m.ab) l.push('Ability: ' + m.ab);
    l.push('Level: ' + m.lv);
    const iv = m.gb ? m.iv.map(x => 2 * x + (x === 15 ? 1 : 0)) : m.iv, ev = m.gb ? m.ev.map(x => Math.min(252, 4 * Math.floor(Math.min(255, Math.ceil(Math.sqrt(x))) / 4))) : m.ev;
    if (ev.some(Boolean)) l.push('EVs: ' + some(ev, x => x > 0));
    if (m.nat) l.push(m.nat + ' Nature');
    if (iv.some(x => x < 31)) l.push('IVs: ' + some(iv, () => true));
    if (own && m.gb) { l.push('DVs: ' + m.iv.join('/')); if (m.ev.some(Boolean)) l.push('Stat Exp: ' + m.ev.join('/')); }
    if (own && m.id) l.push('ID: ' + m.id);
    return l.concat(m.mv.map(x => '- ' + x)).join('\n');
  }
  // d: { game, trainer, badges, mons, box, bag }. plain: only the Pokémon, for other programs
  function write(d, plain) {
    const list = a => a.map(m => writeMon(m, !plain)).join('\n\n');
    if (plain) return list(d.mons.concat(d.box)) + '\n';
    const o = ['=== RunDex 1 ===\nGame: ' + d.game + (d.trainer ? '\nTrainer: ' + d.trainer : '') + (d.badges != null ? '\nBadges: ' + d.badges : '')];
    o.push('=== Team ===\n\n' + list(d.mons));
    if (d.box.length) o.push('=== Box ===\n\n' + list(d.box));
    if (d.bag) o.push('=== Bag ===\n' + Object.keys(d.bag).map(n => `${n} x${d.bag[n]}`).join('\n'));
    return o.join('\n\n') + '\n';
  }

  // ---- codes: base64 (for links: with - and _) of a text or a save file, both also packed with gzip
  function fromCode(s) {
    let b;
    try { b = atob(s.replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '')); } catch (e) { return null; }
    const o = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i);
    return o;
  }
  function toCode(b) {
    let s = '';
    for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  // All bytes of a stream, but never more than a save file has
  function drain(stream) {
    const r = stream.getReader(), l = [];
    let n = 0;
    const next = () => r.read().then(x => {
      if (x.done) { const o = new Uint8Array(n); let at = 0; l.forEach(c => { o.set(c, at); at += c.length; }); return o; }
      n += x.value.length;
      if (n > MAX) { r.cancel(); throw new Error('big'); }
      l.push(x.value);
      return next();
    });
    return next();
  }
  const through = (b, T) => drain(new Blob([b]).stream().pipeThrough(new T('gzip')));
  // Text or a save file?
  function asText(b) {
    if (b.length > 1 << 20) return null;
    for (let i = 0; i < b.length; i++) if (b[i] < 9 || b[i] > 13 && b[i] < 32) return null;
    try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { return null; }
  }
  function bytes(b, game, done) {
    if (b[0] === 0x1F && b[1] === 0x8B) {
      if (!root.DecompressionStream) { done({ err: 'This browser cannot unpack the code. Update it, or use the text or the save file.' }); return; }
      through(b, root.DecompressionStream).then(x => plain(x, game, done), () => done({ err: 'The code is damaged or incomplete. Copy it again.' }));
    } else plain(b, game, done);
  }
  function plain(b, game, done) {
    const t = asText(b);
    done(t != null ? { text: t, game: game } : { bytes: b, game: game });
  }
  function open(text, done) {
    let s = String(text || '').trim(), game = '';
    const link = /#\/import\/(\S+)/.exec(s);
    if (link) s = link[1];
    try { if (link) s = decodeURIComponent(s); } catch (e) { /* as it is */ }
    if (!s) { done({ err: 'There is no text yet.' }); return; }
    // A code has no words in it: only the 64 letters, in one piece or in even lines. In front of it may stand a game: "rp:"
    const g = /^([a-z0-9]{2,4})[\/:]/.exec(s), c = g ? s.slice(g[0].length) : s, one = c.replace(/\s/g, '');
    if (link || one.length >= 40 && /^[A-Za-z0-9+\/_-]+=*$/.test(one) && c.split(/\s+/)[0].length >= 40) {
      if (g) game = g[1];
      const b = fromCode(one);
      if (b && b.length > 1) { bytes(b, game, done); return; }
      done({ err: 'The code is damaged or incomplete. Copy it again.' });
      return;
    }
    done({ text: s, game: game });
  }
  function pack(text, done) {
    const b = new TextEncoder().encode(text);
    if (!root.CompressionStream) { done(toCode(b)); return; }
    through(b, root.CompressionStream).then(x => done(toCode(x)), () => done(toCode(b)));
  }
  const api = { open, parse, write, pack, bytes, key, toCode };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RPSHARE = api;
})();
