/* The games this app knows. To add a game: add an entry here (and to `order`), give it a data file that sets
   window[global] in the same format as data.js, and add its type chart to calc.js (makeChart). badge and color make the game's mark on the Runs page. Runs (teams and
   Nuzlockes) store the game id, so runs of every game show up on the Runs page. */
window.RPGAMES = {
  order: ['rp', 'pt'],
  rp: { name: 'Renegade Platinum', short: 'Renegade', app: 'Renegade Platinum Dex', file: 'data.js', global: 'RPDEX', badge: 'RP', color: '#b71c1c' },
  pt: { name: 'Pokémon Platinum', short: 'Platinum', app: 'Platinum Dex', file: 'data_pt.js', global: 'PTDEX', badge: 'Pt', color: '#546e7a' }
};
