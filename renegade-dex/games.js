/* The games this app knows. To add a game: add an entry here (and to `order`), give it a data file that sets
   window[global] in the same format as data.js, and add its type chart to calc.js (makeChart). badge and color make the game's mark on the Runs page. Runs (teams and
   Nuzlockes) store the game id, so runs of every game show up on the Runs page.
   base: the game a ROM hack changes (its Pokémon pages can compare with it), tag: the hack's short name.
   gen: 4 or 5 (sprites, starters, seasons). map: the file with the item map, for games whose ROM the map was drawn from. */
window.RPGAMES = {
  order: ['rp', 'pt', 'bbvw', 'bw'],
  rp: { name: 'Renegade Platinum', short: 'Renegade', app: 'Renegade Platinum Dex', file: 'data.js', global: 'RPDEX', badge: 'RP', color: '#b71c1c', gen: 4, map: 'map_data.js', base: 'pt', tag: 'RP' },
  pt: { name: 'Pokémon Platinum', short: 'Platinum', app: 'Platinum Dex', file: 'data_pt.js', global: 'PTDEX', badge: 'Pt', color: '#546e7a', gen: 4, map: 'map_data.js' },
  bbvw: { name: 'Blaze Black / Volt White', short: 'Blaze Black', app: 'Blaze Black & Volt White Dex', file: 'data_bbvw.js', global: 'BBVWDEX', badge: 'BB', color: '#e65100', gen: 5, base: 'bw', tag: 'BBVW' },
  bw: { name: 'Pokémon Black / White', short: 'Black / White', app: 'Black & White Dex', file: 'data_bw.js', global: 'BWDEX', badge: 'BW', color: '#263238', gen: 5, map: 'map_bw.js' }
};
