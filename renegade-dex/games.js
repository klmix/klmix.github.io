/* The games this app knows. To add a game: add an entry here (and to `order`), give it a data file that sets
   window[global] in the same format as data.js, add its type chart to calc.js (makeChart) and its pictures to
   img/games/ (tools/build_game_art.py). Runs (teams and Nuzlockes) store the game id, so runs of every game show up
   on the Runs tab.
   base: the game a ROM hack changes (its Pokémon pages can compare with it), tag: the hack's short name.
   sub: the line under the name where a game is picked. sides: the keys of its two versions (as in its data file).
   gen: 3, 4 or 5 (sprites, starters, damage rules). region: games of one region share place names and maps.
   map: the file with the item map, for games whose ROM the map was drawn from. */
window.RPGAMES = {
  order: ['rp', 'pt', 'bbvw', 'bw', 'b2w2', 'em', 'fr'],
  rp: { name: 'Renegade Platinum', short: 'Renegade', sub: 'Sinnoh · ROM hack of Platinum', file: 'data.js', global: 'RPDEX', gen: 4, region: 'sinnoh', map: 'map_data.js', base: 'pt', tag: 'RP' },
  pt: { name: 'Pokémon Platinum', short: 'Platinum', sub: 'Sinnoh', file: 'data_pt.js', global: 'PTDEX', gen: 4, region: 'sinnoh', map: 'map_data.js' },
  bbvw: { name: 'Blaze Black / Volt White', short: 'Blaze Black', sub: 'Unova · ROM hacks of Black and White', file: 'data_bbvw.js', global: 'BBVWDEX', gen: 5, region: 'unova', sides: ['b', 'w'], base: 'bw', tag: 'BBVW' },
  bw: { name: 'Pokémon Black / White', short: 'Black / White', sub: 'Unova', file: 'data_bw.js', global: 'BWDEX', gen: 5, region: 'unova', sides: ['b', 'w'], map: 'map_bw.js' },
  b2w2: { name: 'Pokémon Black 2 / White 2', short: 'Black 2 / White 2', sub: 'Unova, two years later', file: 'data_b2w2.js', global: 'B2W2DEX', gen: 5, region: 'unova', sides: ['b', 'w'], map: 'map_b2w2.js' },
  em: { name: 'Pokémon Emerald', short: 'Emerald', sub: 'Hoenn', file: 'data_em.js', global: 'EMDEX', gen: 3, region: 'hoenn', map: 'map_em.js' },
  fr: { name: 'Pokémon FireRed / LeafGreen', short: 'FireRed / LeafGreen', sub: 'Kanto', file: 'data_fr.js', global: 'FRDEX', gen: 3, region: 'kanto', sides: ['f', 'l'], map: 'map_fr.js' }
};

/* Loads the files of a game while the page is open (index.html loads those of the first one). They are run again
   for every switch, so the app always starts with fresh data. */
window.RPLOAD = function (id, done, fail) {
  'use strict';
  var G = window.RPGAMES[id], files = [G.file], i = 0;
  if (G.base && !window.BASEMV) files.push('base_moves.js');
  if (G.map) files.push(G.map); else window.MAPDATA = null;
  (function next() {
    if (i === files.length) { done(); return; }
    var s = document.createElement('script');
    s.src = files[i++];
    s.onload = function () { s.remove(); next(); };
    s.onerror = function () { s.remove(); fail(); };
    document.body.appendChild(s);
  })();
};
