/* The games this app knows. To add a game: add an entry here (and to `order`), give it a data file that sets
   window[global] in the same format as data.js, add its type chart to calc.js (makeChart) and its pictures to
   img/games/ (tools/build_game_art.py). Runs (teams and Nuzlockes) store the game id, so runs of every game show up
   on the Runs tab.
   base: the game a ROM hack changes (its Pokémon pages can compare with it), tag: the hack's short name.
   sub: the line under the name where a game is picked. sides: the keys of its two versions (as in its data file).
   gen: 1 to 5 (sprites, starters, damage rules). region: games of one region share place names and maps.
   map: the file with the item map, for games whose ROM the map was drawn from. A hack may use the pictures of its base.
   like: the game whose rules, pictures and texts a hack uses wherever it has none of its own. by: who made the hack. */
window.RPGAMES = {
  // Games of one generation in the order they came out, and the hacks of one game too
  order: ['bbvw', 'bw', 'bb2', 'bb2r', 'b2w2', 'rp', 'dp', 'pt', 'sgss', 'hfg', 'hgss', 'rs', 'em', 'fro', 'fr', 'gs', 'crl', 'cr', 'rb', 'yel', 'ye'],
  rp: { name: 'Renegade Platinum', short: 'Renegade', sub: 'Sinnoh · ROM hack of Platinum', file: 'data.js', global: 'RPDEX', gen: 4, region: 'sinnoh', map: 'map_data.js', base: 'pt', tag: 'RP', by: 'Drayano', origin: 'origin_rp.js', originVar: 'ORIGIN_RP' },
  pt: { name: 'Pokémon Platinum', short: 'Platinum', sub: 'Sinnoh', file: 'data_pt.js', global: 'PTDEX', gen: 4, region: 'sinnoh', map: 'map_data.js' },
  bbvw: { name: 'Blaze Black / Volt White', short: 'Blaze Black', sub: 'Unova · ROM hacks of Black and White', file: 'data_bbvw.js', global: 'BBVWDEX', gen: 5, region: 'unova', sides: ['b', 'w'], map: 'map_bbvw.js', base: 'bw', like: 'bw', tag: 'BBVW', by: 'Drayano', origin: 'origin_bbvw.js', originVar: 'ORIGIN_BBVW' },
  bw: { name: 'Pokémon Black / White', short: 'Black / White', sub: 'Unova', file: 'data_bw.js', global: 'BWDEX', gen: 5, region: 'unova', sides: ['b', 'w'], map: 'map_bw.js' },
  b2w2: { name: 'Pokémon Black 2 / White 2', short: 'Black 2 / White 2', sub: 'Unova, two years later', file: 'data_b2w2.js', global: 'B2W2DEX', gen: 5, region: 'unova', sides: ['b', 'w'], map: 'map_b2w2.js' },
  bb2: { name: 'Blaze Black 2 / Volt White 2', short: 'Blaze Black 2', sub: 'Unova, two years later · ROM hacks of Black 2 and White 2', file: 'data_bb2.js', global: 'BB2DEX', gen: 5, region: 'unova', sides: ['b', 'w'], map: 'map_bb2.js', base: 'b2w2', like: 'b2w2', tag: 'BB2', by: 'Drayano', origin: 'origin_bb2.js', originVar: 'ORIGIN_BB2' },
  bb2r: { name: 'Blaze Black 2 / Volt White 2 Redux', short: 'BB2 Redux', sub: 'Unova, two years later · the remake of Blaze Black 2', file: 'data_bb2r.js', global: 'BB2RDEX', gen: 5, region: 'unova', sides: ['b', 'w'], map: 'map_bb2r.js', base: 'b2w2', like: 'b2w2', tag: 'Redux', by: 'AphexCubed and Drayano', fairy: 1, origin: 'origin_bb2r.js', originVar: 'ORIGIN_BB2R' },
  sgss: { name: 'Sacred Gold / Storm Silver', short: 'Sacred Gold', sub: 'Johto and Kanto · ROM hacks of HeartGold and SoulSilver', file: 'data_sgss.js', global: 'SGDEX', gen: 4, region: 'johto', sides: ['h', 's'], map: 'map_sgss.js', base: 'hgss', like: 'hgss', tag: 'SGSS', by: 'Drayano', origin: 'origin_sgss.js', originVar: 'ORIGIN_SGSS' },
  fro: { name: 'Fire Red Omega', short: 'Omega', sub: 'Kanto · ROM hack of FireRed', file: 'data_fro.js', global: 'FRODEX', gen: 3, region: 'kanto', map: 'map_fro.js', base: 'fr', like: 'fr', tag: 'FRO', by: 'Drayano', origin: 'origin_fro.js', originVar: 'ORIGIN_FRO' },
  em: { name: 'Pokémon Emerald', short: 'Emerald', sub: 'Hoenn', file: 'data_em.js', global: 'EMDEX', gen: 3, region: 'hoenn', map: 'map_em.js' },
  fr: { name: 'Pokémon FireRed / LeafGreen', short: 'FireRed / LeafGreen', sub: 'Kanto', file: 'data_fr.js', global: 'FRDEX', gen: 3, region: 'kanto', sides: ['f', 'l'], map: 'map_fr.js' },
  dp: { name: 'Pokémon Diamond / Pearl', short: 'Diamond / Pearl', sub: 'Sinnoh', file: 'data_dp.js', global: 'DPDEX', gen: 4, region: 'sinnoh', sides: ['d', 'p'], map: 'map_dp.js' },
  hgss: { name: 'Pokémon HeartGold / SoulSilver', short: 'HeartGold / SoulSilver', sub: 'Johto and Kanto', file: 'data_hgss.js', global: 'HGDEX', gen: 4, region: 'johto', sides: ['h', 's'], map: 'map_hgss.js' },
  hfg: { name: 'Heartfelt Gold', short: 'Heartfelt', sub: 'Johto and Kanto · ROM hack of HeartGold', file: 'data_hfg.js', global: 'HFGDEX', gen: 4, region: 'johto', map: 'map_hfg.js', base: 'hgss', tag: 'HFG', by: 'Trinsic64', items: 'items_hfg.js', origin: 'origin_hfg.js', originVar: 'ORIGIN_HFG' },
  rs: { name: 'Pokémon Ruby / Sapphire', short: 'Ruby / Sapphire', sub: 'Hoenn', file: 'data_rs.js', global: 'RSDEX', gen: 3, region: 'hoenn', sides: ['r', 's'], map: 'map_rs.js' },
  gs: { name: 'Pokémon Gold / Silver', short: 'Gold / Silver', sub: 'Johto and Kanto', file: 'data_gs.js', global: 'GSDEX', gen: 2, region: 'johto', sides: ['g', 's'], map: 'map_gs.js' },
  cr: { name: 'Pokémon Crystal', short: 'Crystal', sub: 'Johto and Kanto', file: 'data_cr.js', global: 'CRDEX', gen: 2, region: 'johto', map: 'map_cr.js' },
  rb: { name: 'Pokémon Red / Blue', short: 'Red / Blue', sub: 'Kanto', file: 'data_rb.js', global: 'RBDEX', gen: 1, region: 'kanto', sides: ['r', 'b'], map: 'map_rb.js' },
  ye: { name: 'Pokémon Yellow', short: 'Yellow', sub: 'Kanto', file: 'data_ye.js', global: 'YEDEX', gen: 1, region: 'kanto', map: 'map_ye.js' },
  crl: { name: 'Crystal Legacy', short: 'Crystal Legacy', sub: 'Johto and Kanto · ROM hack of Crystal', file: 'data_crl.js', global: 'CRLDEX', gen: 2, region: 'johto', map: 'map_crl.js', base: 'cr', like: 'cr', tag: 'CRL', by: 'TheSmithPlays and cRz Shadows', origin: 'origin_crl.js', originVar: 'ORIGIN_CRL' },
  yel: { name: 'Yellow Legacy', short: 'Yellow Legacy', sub: 'Kanto · ROM hack of Yellow', file: 'data_yel.js', global: 'YELDEX', gen: 1, region: 'kanto', map: 'map_yel.js', base: 'ye', like: 'ye', tag: 'YEL', by: 'TheSmithPlays and cRz Shadows', origin: 'origin_yel.js', originVar: 'ORIGIN_YEL' }
};

/* Loads the files of a game while the page is open (index.html loads those of the first one). They are run again
   for every switch, so the app always starts with fresh data. */
window.RPLOAD = function (id, done, fail) {
  'use strict';
  var G = window.RPGAMES[id], files = [G.file], i = 0;
  if (G.base && !window.BASEMV) files.push('base_moves.js');
  if (G.items && !window.ITEMICON_HFG) files.push(G.items);      // icons and texts of a game with its own items
  if (G.origin && !window[G.originVar]) files.push(G.origin);    // which changes of a hack are its own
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
