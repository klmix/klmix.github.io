/* The logic of the battle planner: which moves a Pokémon can still get, and the steps from the Pokémon you have to the one
   you planned. Knows nothing about the page. RPPLAN(env) gives the functions for one game:

   env.look(id, fi)   -> { levelup: [[level, move], ...], tm: [[key, move], ...], tutor: [move, ...] }
   env.evos(id, fi)   -> [{ to, tfi, methods: [text, ...], e: the entry of the data file }]
   env.moveId(name)   -> number of a move, -1 if the game does not have it
   env.relearn        true if the game has a Move Relearner
   env.has(key)       how many of this TM or HM the player owns
   env.hm             'never': HM moves stay for good, 'deleter': only the Move Deleter takes them away, 'free': like any move

   A Pokémon here is { id, fi, lv, mv }. Levels: the Pokémon has passed the moves of its current level already. */
(function () {
  'use strict';
  window.RPPLAN = function (env) {
    const MAX = 100;
    // How an evolution works: now (stone, trade), lvup (a level-up under some condition, from level lv on), never
    const kinds = new Map();
    function kindOf(ev) {
      if (kinds.has(ev.e)) return kinds.get(ev.e);
      let best = null;
      ev.methods.forEach(t => {
        if (/not possible in these games/i.test(t)) return;
        const n = /^Lv\. (\d+)/.exec(t), know = /^Level up knowing (.+?)(?:,|$)/.exec(t);
        const k = n ? { k: 'lvup', lv: +n[1], t } : /^Level up/.test(t) ? { k: 'lvup', lv: 2, t, mv: know ? env.moveId(know[1]) : -1 } : { k: 'now', lv: 1, t };
        // The player can choose: an item or a trade needs no level, a plain level is the simplest of all
        const rank = x => (x.k === 'lvup' && /^Lv\./.test(x.t) ? 0 : x.k === 'now' ? (/^Use/.test(x.t) ? 1 : 2) : 3);
        if (!best || rank(k) < rank(best)) best = k;
      });
      if (!best) best = { k: 'never', lv: 1, t: ev.methods.join(' or ') };
      kinds.set(ev.e, best);
      return best;
    }
    const evos = (id, fi) => env.evos(id, fi).filter(x => kindOf(x).k !== 'never');
    const same = (a, b) => a.id === b.id && (a.fi || 0) === (b.fi || 0);
    // The evolutions that lead from one Pokémon to another, [] if it is the same one, null if there is no way
    function chain(from, to) {
      const walk = (x, left) => {
        if (same(x, to)) return [];
        if (!left) return null;
        const list = evos(x.id, x.fi || 0);
        for (let i = 0; i < list.length; i++) {
          const r = walk({ id: list[i].to, fi: list[i].tfi }, left - 1);
          if (r) return [list[i]].concat(r);
        }
        return null;
      };
      return walk(from, 3);
    }
    // The lowest level at which each evolution of the chain can happen
    function earliest(lv, ch) {
      let at = lv;
      return ch.map(x => { const k = kindOf(x); at = k.k === 'now' ? at : Math.min(MAX, Math.max(k.lv, at + 1)); return at; });
    }
    const minLevel = (from, to) => { const ch = chain(from, to); return ch && ch.length ? earliest(from.lv, ch).pop() : from.lv; };
    // The species on the way, with the time it is each of them: from its first to its last possible level
    function stages(from, to) {
      const ch = chain(from, to) || [], min = earliest(from.lv, ch), top = Math.max(to.lv, from.lv, min.length ? min[min.length - 1] : 1);
      const last = [];
      last[ch.length] = top;
      for (let i = ch.length - 1, end = top; i >= 0; i--) { last[i] = Math.max(min[i], end); if (kindOf(ch[i]).k !== 'now') end--; }
      return { ch, min, top, list: [from].concat(ch.map(x => ({ id: x.to, fi: x.tfi }))).map((x, s) => ({ id: x.id, fi: x.fi || 0, lk: env.look(x.id, x.fi || 0), from: s ? min[s - 1] : from.lv, to: last[s] })) };
    }
    // Does a stage learn the move by level while it lasts from a to b? Level 0 stands for the moment it evolves
    const byLevel = (st, s, mv, a, b) => {
      let hit = -1;
      st.lk.levelup.forEach(x => {
        if (x[1] !== mv || hit >= 0) return;
        if (x[0] === 0 ? s > 0 : (s ? x[0] >= a : x[0] > a) && x[0] <= b) hit = x[0];
      });
      return hit;
    };
    const tmOf = (st, mv) => { const l = st.lk.tm.filter(x => x[1] === mv).sort((a, b) => (env.has(b[0]) > 0) - (env.has(a[0]) > 0)); return l.length ? l[0][0] : ''; };

    // ---------------------------------------------------------------- all moves it can have
    // [{ mv, k, lv, key }] sorted into groups: now, level (on the way), later (needs a higher level), tm, tutor, relearn
    function possible(from, to) {
      const S = stages(from, to), seen = {}, out = { now: [], level: [], later: [], tm: [], tutor: [], relearn: [] }, end = S.list[S.list.length - 1];
      const add = (g, mv, o) => { const k = g + mv; if (seen[k]) return; seen[k] = 1; out[g].push(Object.assign({ mv, k: g }, o)); };
      from.mv.forEach(mv => add('now', mv, {}));
      S.list.forEach((st, s) => st.lk.levelup.forEach(x => {
        const at = byLevel(st, s, x[1], st.from, st.to);
        if (at >= 0) add('level', x[1], { lv: at || st.from, evo: !at, stage: s, id: st.id, fi: st.fi });
      }));
      end.lk.levelup.forEach(x => { if (x[0] > end.to && !seen['level' + x[1]]) add('later', x[1], { lv: x[0], stage: S.list.length - 1, id: end.id, fi: end.fi }); });
      S.list.slice().reverse().forEach((st, i) => {
        const s = S.list.length - 1 - i;
        st.lk.tm.forEach(x => add('tm', x[1], { key: x[0], stage: s, early: i > 0, n: env.has(x[0]), id: st.id, fi: st.fi }));
        st.lk.tutor.forEach(mv => add('tutor', mv, { stage: s, early: i > 0, id: st.id, fi: st.fi }));
      });
      // A move can be in two machines (Gen 5 and the hack): the one you have counts
      out.tm.forEach(x => { const k = tmOf(S.list[x.stage], x.mv); if (k) { x.key = k; x.n = env.has(k); } });
      if (env.relearn) {
        S.list.slice().reverse().forEach((st, i) => st.lk.levelup.forEach(x => {
          if (x[0] <= st.to && !seen['level' + x[1]] && !seen['now' + x[1]]) add('relearn', x[1], { lv: x[0], stage: S.list.length - 1 - i, early: i > 0, id: st.id, fi: st.fi });
        }));
      }
      out.level.sort((a, b) => a.lv - b.lv);
      out.later.sort((a, b) => a.lv - b.lv);
      return out;
    }

    // ---------------------------------------------------------------- the steps
    // The best way to a move, if the evolutions happen at the levels at[]: { k, cost, s: stage, lv, key }
    function way(S, at, mv, known, before, once) {
      if (known.indexOf(mv) >= 0) return { k: 'now', cost: 0, s: 0 };
      const ways = [], n = S.list.length, top = before == null ? n - 1 : before;
      S.list.forEach((st, s) => {
        if (s > top) return;
        const a = s ? at[s - 1] : st.from, b = s < n - 1 ? at[s] : S.top, late = n - 1 - s, x = byLevel(st, s, mv, a, b);
        if (x >= 0 && !once) ways.push({ k: 'level', cost: 0.01 * (late + 1), s, lv: x || a, evo: !x });
        const key = tmOf(st, mv);
        if (key) ways.push({ k: 'tm', cost: (env.has(key) > 0 ? 1 : 3) + 0.1 * late, s, key });
        if (env.relearn && st.lk.levelup.some(y => y[1] === mv && y[0] <= b)) ways.push({ k: 'relearn', cost: 5 + 0.1 * late, s, lv: Math.min.apply(null, st.lk.levelup.filter(y => y[1] === mv).map(y => y[0])) });
        if (st.lk.tutor.indexOf(mv) >= 0) ways.push({ k: 'tutor', cost: 4 + 0.1 * late, s });
      });
      ways.sort((x, y) => x.cost - y.cost);
      return ways[0] || { k: 'none', cost: 1000, s: top };
    }
    function path(from, to) {
      const ch = chain(from, to);
      if (!ch) return { steps: [], skip: [], bad: [{ k: 'evo' }], lv: to.lv, ways: {}, at: [] };
      const S = stages(from, to), want = to.mv.filter((x, i, a) => a.indexOf(x) === i), n = ch.length;
      const need = ch.map(x => { const k = kindOf(x); return k.mv != null && k.mv >= 0 ? k.mv : -1; });
      // When to evolve: as early as possible, or later for a move that only the earlier form learns
      const pick = ch.map((x, s) => {
        const a = [S.min[s]];
        S.list.slice(0, s + 1).forEach(st => st.lk.levelup.forEach(y => { if ((want.indexOf(y[1]) >= 0 || need[s] === y[1]) && y[0] > S.min[s] && y[0] <= S.top && a.indexOf(y[0]) < 0) a.push(y[0]); }));
        if (s) a.slice().forEach(v => { if (v + 1 <= S.top && a.indexOf(v + 1) < 0) a.push(v + 1); });
        return a;
      });
      let best = null;
      const tryAt = at => {
        const s = at.length;
        if (s === n) {
          const ways = {}, temp = [];
          let cost = 0;
          at.forEach((v, i) => { cost += v * 0.0001; });
          want.forEach(mv => { ways[mv] = way(S, at, mv, from.mv); cost += ways[mv].cost; });
          need.forEach((mv, i) => { if (mv < 0) return; const w = way(S, at, mv, from.mv, i); temp[i] = w; cost += w.cost; });
          if (!best || cost < best.cost - 1e-9) best = { cost, at: at.slice(), ways, temp };
          return;
        }
        const up = kindOf(ch[s]).k !== 'now', prev = s ? at[s - 1] : from.lv;
        pick[s].forEach(v => { if (v >= (up ? Math.min(MAX, prev + 1) : prev) && v <= S.top) tryAt(at.concat(v)); });
      };
      tryAt([]);
      if (!best) return { steps: [], skip: [], bad: [{ k: 'evo' }], lv: S.top, ways: {}, at: [] };

      const steps = [], bad = [], at = best.at;
      // ahead: moves it needs to know for an evolution to come
      let cur = from.mv.slice(), lv = from.lv, ahead = [];
      const isHM = (stage, mv) => S.list[stage].lk.tm.some(x => /^HM/.test(x[0]) && x[1] === mv);
      const level = v => { if (v > lv) { steps.push({ k: 'level', from: lv, lv: v }); lv = v; } };
      // A free place for a new move: one that is not part of the plan goes
      const learn = (o, keep) => {
        if (cur.indexOf(o.mv) >= 0) return;
        keep = (keep || []).concat(ahead);
        if (cur.length >= 4) {
          const spare = cur.filter(x => want.indexOf(x) < 0 && keep.indexOf(x) < 0);
          const easy = env.hm === 'free' ? spare : spare.filter(x => !isHM(o.s || 0, x));
          let out = easy.length ? easy[0] : spare[0];
          if (out == null) {                            // five moves at once: one of the plan goes and comes back later
            const again = cur.filter(x => keep.indexOf(x) < 0).map(x => ({ x, w: way(S, at, x, [], null, true) })).sort((a, b) => a.w.cost - b.w.cost)[0];
            out = again.x;
            if (again.w.cost >= 1000) bad.push({ k: 'room', mv: o.mv, lost: out }); else back.push({ mv: out, w: again.w });
          } else if (!easy.length) {
            if (env.hm === 'never') bad.push({ k: 'hm', mv: o.mv, hm: out });
            steps.push({ k: 'forget', mv: out });
            cur.splice(cur.indexOf(out), 1);
            out = null;
          }
          if (out != null) { o.out = out; cur.splice(cur.indexOf(out), 1); }
        }
        cur.push(o.mv);
        steps.push(o);
      };
      const back = [], todo = want.filter(mv => cur.indexOf(mv) < 0).map(mv => ({ mv, w: best.ways[mv] }));
      todo.filter(x => x.w.k === 'none').forEach(x => bad.push({ k: 'move', mv: x.mv }));
      const other = (s, keep) => todo.filter(x => x.w.s === s && (x.w.k === 'tm' || x.w.k === 'tutor' || x.w.k === 'relearn')).forEach(x => learn({ k: x.w.k, mv: x.mv, key: x.w.key, s, lv: x.w.lv }, keep));
      for (let s = 0; s <= n; s++) {
        const a = s ? at[s - 1] : from.lv, b = s < n ? at[s] : S.top;
        ahead = need.slice(s).filter(x => x >= 0);
        // Level by level, with the move the next evolution needs in its place
        const byLv = todo.filter(x => x.w.k === 'level' && x.w.s === s);
        if (s < n && need[s] >= 0 && cur.indexOf(need[s]) < 0 && best.temp[s].k === 'level' && !byLv.some(x => x.mv === need[s])) byLv.push({ mv: need[s], w: best.temp[s], temp: want.indexOf(need[s]) < 0 });
        byLv.sort((x, y) => x.w.lv - y.w.lv).forEach(x => {
          level(Math.max(a, x.w.lv));
          learn({ k: 'learn', mv: x.mv, lv: x.w.lv, evo: x.w.evo, s, temp: !!x.temp });
        });
        if (s === n) { other(s); break; }
        const keep = [];
        if (need[s] >= 0 && cur.indexOf(need[s]) < 0) {
          const w = best.temp[s];
          keep.push(need[s]);
          if (w.k === 'none') bad.push({ k: 'need', mv: need[s], e: ch[s] });
          else learn({ k: w.k, mv: need[s], key: w.key, lv: w.lv, s, temp: want.indexOf(need[s]) < 0 }, keep);
        } else if (need[s] >= 0) keep.push(need[s]);
        other(s, keep);
        const k = kindOf(ch[s]);
        // Evolving later than it could: the player has to stop it with B
        level(k.k === 'now' ? b : Math.max(b, a));
        steps.push({ k: 'evolve', lv: b, e: ch[s], t: k.t, hold: b > S.min[s] && k.k !== 'now' && b > Math.max(k.lv, a + 1), now: k.k === 'now' });
      }
      level(S.top);
      back.forEach(x => learn({ k: x.w.k, mv: x.mv, key: x.w.key, s: n, lv: x.w.lv }));
      // Moves it offers to learn on the way that are not part of the plan
      const skip = [], had = from.mv.concat(want);
      S.list.forEach((st, s) => st.lk.levelup.forEach(y => {
        const a = s ? at[s - 1] : from.lv, b = s < n ? at[s] : S.top;
        if (byLevel({ lk: { levelup: [y] } }, s, y[1], a, b) >= 0 && had.indexOf(y[1]) < 0 && !skip.some(z => z.mv === y[1]) && !steps.some(z => z.mv === y[1])) skip.push({ mv: y[1], lv: y[0] || a });
      }));
      return { steps, skip, bad, lv: S.top, ways: best.ways, at, mv: cur };
    }
    return { kindOf, evos, chain, minLevel, possible, path, stages };
  };
})();
