/* The games this app knows. To add a game: add an entry here (and to `order`), give it a data file that sets
   window[global] in the same format as data.js, and add its type chart to calc.js (makeChart). badge and color make the game's mark on the Runs page. Runs (teams and
   Nuzlockes) store the game id, so runs of every game show up on the Runs page.
   base: the game a ROM hack changes (its Pokémon pages can compare with it), tag: the hack's short name.
   sub: the line under the name where a game is picked.
   gen: 3, 4 or 5 (sprites, starters, damage rules). map: the file with the item map, for games whose ROM the map was drawn from. */
window.RPGAMES = {
  order: ['rp', 'pt', 'bbvw', 'bw', 'b2w2', 'em', 'fr'],
  rp: { name: 'Renegade Platinum', short: 'Renegade', sub: 'Sinnoh · ROM hack of Platinum', file: 'data.js', global: 'RPDEX', badge: 'RP', color: '#b71c1c', gen: 4, map: 'map_data.js', base: 'pt', tag: 'RP' },
  pt: { name: 'Pokémon Platinum', short: 'Platinum', sub: 'Sinnoh', file: 'data_pt.js', global: 'PTDEX', badge: 'Pt', color: '#546e7a', gen: 4, map: 'map_data.js' },
  bbvw: { name: 'Blaze Black / Volt White', short: 'Blaze Black', sub: 'Unova · ROM hacks of Black and White', file: 'data_bbvw.js', global: 'BBVWDEX', badge: 'BB', color: '#e65100', gen: 5, base: 'bw', tag: 'BBVW' },
  bw: { name: 'Pokémon Black / White', short: 'Black / White', sub: 'Unova', file: 'data_bw.js', global: 'BWDEX', badge: 'BW', color: '#263238', gen: 5, map: 'map_bw.js' },
  b2w2: { name: 'Pokémon Black 2 / White 2', short: 'Black 2 / White 2', sub: 'Unova, two years later', file: 'data_b2w2.js', global: 'B2W2DEX', badge: 'B2', color: '#1565c0', gen: 5, map: 'map_b2w2.js' },
  em: { name: 'Pokémon Emerald', short: 'Emerald', sub: 'Hoenn', file: 'data_em.js', global: 'EMDEX', badge: 'E', color: '#00796b', gen: 3, map: 'map_em.js' },
  fr: { name: 'Pokémon FireRed / LeafGreen', short: 'FireRed / LeafGreen', sub: 'Kanto', file: 'data_fr.js', global: 'FRDEX', badge: 'FR', color: '#d84315', gen: 3, map: 'map_fr.js' }
};
