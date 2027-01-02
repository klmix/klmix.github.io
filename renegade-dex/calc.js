/* Battle calculator for the Renegade Platinum Dex.
   Generation 4 rules, following the order of operations of Pokémon Platinum's own
   damage code (pret/pokeplatinum: BattleSystem_CalcMoveDamage, BattleSystem_ApplyTypeChart,
   BattleControllerPlayer_CheckMoveHitAccuracy, BattleSystem_CompareBattlerSpeed).
   Generation 5 rules (Black / White, Blaze Black / Volt White, Black 2 / White 2) for charts made with makeChart('bw', 'bbvw' or 'b2w2'):
   modifiers in 4096ths, chained and rounded as in the games, in the order of the Smogon damage
   calculator's Black / White mechanics.
   Generation 1 and 2 rules (Red / Blue, Yellow, Gold / Silver, Crystal): from the disassemblies, see calcMoveGB.
   Generation 9 rules with the differences of HG-Engine (Heartfelt Gold), see calcMove9.
   Generation 3 rules (Ruby / Sapphire, Emerald, FireRed / LeafGreen) for charts made with makeChart('rs', 'em' or 'fr'): the order of
   CalculateBaseDamage, Cmd_typecalc and Cmd_adjustnormaldamage in the pret/pokeemerald decompilation.
   Pure functions, no DOM. Exposed as window.RPCalc. */
(function (root) {
  'use strict';

  const floor = Math.floor;
  const STAT_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];

  // ---------------------------------------------------------------- natures
  // In game order. [raised stat, lowered stat] as indexes into STAT_KEYS; neutral natures have none.
  const NATURES = ['Hardy', 'Lonely', 'Brave', 'Adamant', 'Naughty', 'Bold', 'Docile', 'Relaxed', 'Impish', 'Lax',
    'Timid', 'Hasty', 'Serious', 'Jolly', 'Naive', 'Modest', 'Mild', 'Quiet', 'Bashful', 'Rash',
    'Calm', 'Gentle', 'Sassy', 'Careful', 'Quirky'];
  const NAT_ORDER = [1, 2, 5, 3, 4]; // Atk, Def, Spe, SpA, SpD
  const NATURE = {};
  NATURES.forEach((n, i) => {
    const up = NAT_ORDER[floor(i / 5)], down = NAT_ORDER[i % 5];
    NATURE[n] = up === down ? null : [up, down];
  });

  function calcStats(base, lv, iv, ev, nature, speciesId) {
    const n = NATURE[nature] || null;
    return base.map((b, i) => {
      const core = floor((2 * b + (iv[i] || 0) + floor((ev[i] || 0) / 4)) * lv / 100);
      if (i === 0) return speciesId === 292 ? 1 : core + lv + 10;
      let v = core + 5;
      if (n && n[0] === i) v = floor(v * 110 / 100);
      else if (n && n[1] === i) v = floor(v * 90 / 100);
      return v;
    });
  }

  // ---------------------------------------------------------------- type chart
  // Platinum's matchup table, in the order the game applies it (src/battle/battle_lib.c).
  // 2 = super effective, 5 = not very effective (x0.5), 0 = no effect.
  const PT_TABLE = 'normal rock 5|normal steel 5|fire fire 5|fire water 5|fire grass 2|fire ice 2|fire bug 2|fire rock 5|fire dragon 5|fire steel 2|' +
    'water fire 2|water water 5|water grass 5|water ground 2|water rock 2|water dragon 5|electric water 2|electric electric 5|electric grass 5|' +
    'electric ground 0|electric flying 2|electric dragon 5|grass fire 5|grass water 2|grass grass 5|grass poison 5|grass ground 2|grass flying 5|' +
    'grass bug 5|grass rock 2|grass dragon 5|grass steel 5|ice water 5|ice grass 2|ice ice 5|ice ground 2|ice flying 2|ice dragon 2|ice steel 5|' +
    'ice fire 5|fighting normal 2|fighting ice 2|fighting poison 5|fighting flying 5|fighting psychic 5|fighting bug 5|fighting rock 2|' +
    'fighting dark 2|fighting steel 2|poison grass 2|poison poison 5|poison ground 5|poison rock 5|poison ghost 5|poison steel 0|ground fire 2|' +
    'ground electric 2|ground grass 5|ground poison 2|ground flying 0|ground bug 5|ground rock 2|ground steel 2|flying electric 5|flying grass 2|' +
    'flying fighting 2|flying bug 2|flying rock 5|flying steel 5|psychic fighting 2|psychic poison 2|psychic psychic 5|psychic dark 0|' +
    'psychic steel 5|bug fire 5|bug grass 2|bug fighting 5|bug poison 5|bug flying 5|bug psychic 2|bug ghost 5|bug dark 2|bug steel 5|' +
    'rock fire 2|rock ice 2|rock fighting 5|rock ground 5|rock flying 2|rock bug 2|rock steel 5|ghost normal 0|ghost psychic 2|ghost dark 5|' +
    'ghost steel 5|ghost ghost 2|dragon dragon 2|dragon steel 5|dark fighting 5|dark psychic 2|dark ghost 2|dark dark 5|dark steel 5|' +
    'steel fire 5|steel water 5|steel electric 5|steel ice 2|steel rock 2|steel steel 5';
  // Red, Blue and Yellow (data/types/type_matchups.asm); Gold, Silver and Crystal have the same list as Platinum
  const RB_TABLE = 'water fire 2|fire grass 2|fire ice 2|grass water 2|electric water 2|water rock 2|ground flying 0|water water 5|' +
    'fire fire 5|electric electric 5|ice ice 5|grass grass 5|psychic psychic 5|fire water 5|grass fire 5|water grass 5|' +
    'electric grass 5|normal rock 5|normal ghost 0|ghost ghost 2|fire bug 2|fire rock 5|water ground 2|electric ground 0|' +
    'electric flying 2|grass ground 2|grass bug 5|grass poison 5|grass rock 2|grass flying 5|ice water 5|ice grass 2|' +
    'ice ground 2|ice flying 2|fighting normal 2|fighting poison 5|fighting flying 5|fighting psychic 5|fighting bug 5|fighting rock 2|' +
    'fighting ice 2|fighting ghost 0|poison grass 2|poison poison 5|poison ground 5|poison bug 2|poison rock 5|poison ghost 5|' +
    'ground fire 2|ground electric 2|ground grass 5|ground bug 5|ground rock 2|ground poison 2|flying electric 5|flying fighting 2|' +
    'flying bug 2|flying grass 2|flying rock 5|psychic fighting 2|psychic poison 2|bug fire 5|bug grass 2|bug fighting 5|' +
    'bug flying 5|bug psychic 2|bug ghost 5|bug poison 2|rock fire 2|rock fighting 5|rock ground 5|rock flying 2|' +
    'rock bug 2|rock ice 2|ghost normal 0|ghost psychic 0|fire dragon 5|water dragon 5|electric dragon 5|grass dragon 5|' +
    'ice dragon 2|dragon dragon 2';
  // Removed by Foresight and Scrappy
  const GHOST_IMMUNE = 'normal ghost 0|fighting ghost 0';
  // Renegade Platinum and Heartfelt Gold: Fairy added; Steel no longer resists Ghost and Dark (as from Gen 6 on).
  const RP_FAIRY = 'fighting fairy 5|poison fairy 2|bug fairy 5|steel fairy 2|dragon fairy 0|dark fairy 5|' +
    'fairy fighting 2|fairy dragon 2|fairy dark 2|fairy fire 5|fairy poison 5|fairy steel 5';
  const parseTable = s => s.split('|').map(x => { const p = x.split(' '); return [p[0], p[1], +p[2]]; });

  // A hack plays by the rules of the game it changes (games.js: like). fairy: it also has the type chart of Renegade Platinum
  function makeChart(name) {
    const info = (root.RPGAMES || {})[name] || {}, game = info.like || name;
    const gen = game === 'hfg' ? 9 : game === 'bw' || game === 'bbvw' || game === 'b2w2' ? 5 : game === 'em' || game === 'fr' || game === 'rs' ? 3 : game === 'rb' || game === 'ye' ? 1 : game === 'gs' || game === 'cr' ? 2 : 4;
    let list = parseTable(gen === 1 ? RB_TABLE : PT_TABLE);
    // Yellow Legacy corrects two entries of the chart
    if (name === 'yel') list = list.filter(e => !(e[0] === 'bug' && e[1] === 'poison')).map(e => (e[0] === 'ghost' && e[1] === 'psychic' ? [e[0], e[1], 2] : e));
    if (game === 'rp' || game === 'hfg' || info.fairy) {
      list = list.filter(e => !((e[0] === 'ghost' || e[0] === 'dark') && e[1] === 'steel'));
      list = list.concat(parseTable(RP_FAIRY));
    }
    const ghost = gen === 1 ? [] : parseTable(GHOST_IMMUNE);
    const all = list.concat(ghost);
    // Plain multiplier, for overviews: mult(attacking type, [defending types])
    const mult = (atk, defTypes) => {
      let m = 1;
      uniqTypes(defTypes).forEach(d => all.forEach(e => {
        if (e[0] === atk && e[1] === d) m *= e[2] === 2 ? 2 : (e[2] === 5 ? 0.5 : 0);
      }));
      return m;
    };
    // phys: the types of physical moves before Generation 4. The two Legacy hacks made Ghost special, and Crystal Legacy made Dark physical
    const legacy = name === 'yel' || name === 'crl', phys = legacy ? PHYS3.filter(t => t !== 'ghost').concat(name === 'crl' ? 'dark' : []) : PHYS3;
    return { list: list, ghost: ghost, mult: mult, game: game, gen: gen, own: name, legacy: legacy, phys: phys };
  }
  const uniqTypes = t => t.filter((x, i) => x && t.indexOf(x) === i);

  // ---------------------------------------------------------------- items
  const TYPE_ITEMS = {
    'Silk Scarf': 'normal', 'Black Belt': 'fighting', 'Sharp Beak': 'flying', 'Poison Barb': 'poison', 'Soft Sand': 'ground',
    'Hard Stone': 'rock', 'SilverPowder': 'bug', 'Silver Powder': 'bug', 'Spell Tag': 'ghost', 'Metal Coat': 'steel', 'Charcoal': 'fire',
    'Mystic Water': 'water', 'Miracle Seed': 'grass', 'Magnet': 'electric', 'TwistedSpoon': 'psychic', 'Twisted Spoon': 'psychic',
    'NeverMeltIce': 'ice', 'Never-Melt Ice': 'ice', 'Dragon Fang': 'dragon', 'BlackGlasses': 'dark', 'Black Glasses': 'dark',
    'Sea Incense': 'water', 'Wave Incense': 'water', 'Odd Incense': 'psychic', 'Rock Incense': 'rock', 'Rose Incense': 'grass',
    'Flame Plate': 'fire', 'Splash Plate': 'water', 'Zap Plate': 'electric', 'Meadow Plate': 'grass', 'Icicle Plate': 'ice',
    'Fist Plate': 'fighting', 'Toxic Plate': 'poison', 'Earth Plate': 'ground', 'Sky Plate': 'flying', 'Mind Plate': 'psychic',
    'Insect Plate': 'bug', 'Stone Plate': 'rock', 'Spooky Plate': 'ghost', 'Draco Plate': 'dragon', 'Dread Plate': 'dark',
    'Iron Plate': 'steel', 'Pixie Plate': 'fairy'
  };
  const PLATE_TYPE = {};
  Object.keys(TYPE_ITEMS).forEach(k => { if (/ Plate$/.test(k)) PLATE_TYPE[k] = TYPE_ITEMS[k]; });
  const RESIST_BERRY = {
    'Occa Berry': 'fire', 'Passho Berry': 'water', 'Wacan Berry': 'electric', 'Rindo Berry': 'grass', 'Yache Berry': 'ice',
    'Chople Berry': 'fighting', 'Kebia Berry': 'poison', 'Shuca Berry': 'ground', 'Coba Berry': 'flying', 'Payapa Berry': 'psychic',
    'Tanga Berry': 'bug', 'Charti Berry': 'rock', 'Kasib Berry': 'ghost', 'Haban Berry': 'dragon', 'Colbur Berry': 'dark',
    'Babiri Berry': 'steel', 'Chilan Berry': 'normal', 'Roseli Berry': 'fairy'
  };
  const SPEED_HALF_ITEMS = ['Macho Brace', 'Iron Ball', 'Power Weight', 'Power Bracer', 'Power Belt', 'Power Lens', 'Power Band', 'Power Anklet'];
  // Battle-relevant held items, grouped for pickers
  const BATTLE_ITEMS = [
    ['Power', ['Choice Band', 'Choice Specs', 'Choice Scarf', 'Life Orb', 'Expert Belt', 'Muscle Band', 'Wise Glasses']],
    ['Type boost', ['Silk Scarf', 'Black Belt', 'Sharp Beak', 'Poison Barb', 'Soft Sand', 'Hard Stone', 'SilverPowder', 'Spell Tag',
      'Metal Coat', 'Charcoal', 'Mystic Water', 'Miracle Seed', 'Magnet', 'TwistedSpoon', 'NeverMeltIce', 'Dragon Fang', 'BlackGlasses',
      'Sea Incense', 'Wave Incense', 'Odd Incense', 'Rock Incense', 'Rose Incense']],
    ['Plates', ['Flame Plate', 'Splash Plate', 'Zap Plate', 'Meadow Plate', 'Icicle Plate', 'Fist Plate', 'Toxic Plate', 'Earth Plate',
      'Sky Plate', 'Mind Plate', 'Insect Plate', 'Stone Plate', 'Spooky Plate', 'Draco Plate', 'Dread Plate', 'Iron Plate']],
    ['Defence & healing', ['Leftovers', 'Black Sludge', 'Sitrus Berry', 'Oran Berry', 'Lum Berry', 'Focus Sash', 'Focus Band', 'Shell Bell']],
    ['Resist berries', Object.keys(RESIST_BERRY).filter(k => k !== 'Roseli Berry')],
    ['Accuracy, crits & speed', ['Scope Lens', 'Razor Claw', 'Wide Lens', 'Zoom Lens', 'BrightPowder', 'Lax Incense', 'Quick Claw',
      'Lagging Tail', 'Full Incense', 'King\'s Rock', 'Razor Fang', 'Iron Ball', 'Macho Brace']],
    ['Pokémon-specific', ['Light Ball', 'Thick Club', 'DeepSeaTooth', 'DeepSeaScale', 'Metal Powder', 'Quick Powder', 'Soul Dew',
      'Adamant Orb', 'Lustrous Orb', 'Griseous Orb', 'Lucky Punch', 'Stick']],
    ['Other', ['Flame Orb', 'Toxic Orb', 'Light Clay', 'Big Root', 'Damp Rock', 'Heat Rock', 'Smooth Rock', 'Icy Rock', 'Metronome']]
  ];
  // Gen 5: gems power up the first move of their type by 1.5x, then they are used up
  const GEMS = {};
  ['normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel', 'fire', 'water', 'grass', 'electric', 'psychic', 'ice',
    'dragon', 'dark'].forEach(t => { GEMS[t.charAt(0).toUpperCase() + t.slice(1) + ' Gem'] = t; });
  const DRIVE_TYPE = { 'Douse Drive': 'water', 'Shock Drive': 'electric', 'Burn Drive': 'fire', 'Chill Drive': 'ice' };
  // The item groups of the Gen 5 games: the Gen 4 ones and the new items
  const BATTLE_ITEMS5 = BATTLE_ITEMS.map(g => {
    if (g[0] === 'Defence & healing') return [g[0], g[1].concat(['Eviolite', 'Air Balloon', 'Rocky Helmet'])];
    if (g[0] === 'Other') return [g[0], g[1].concat(['Float Stone', 'Ring Target'])];
    return g;
  });
  BATTLE_ITEMS5.splice(2, 0, ['Gems', Object.keys(GEMS)]);
  const NAME5 = { SilverPowder: 'Silver Powder', TwistedSpoon: 'Twisted Spoon', NeverMeltIce: 'Never-Melt Ice', BlackGlasses: 'Black Glasses',
    BrightPowder: 'Bright Powder', DeepSeaTooth: 'Deep Sea Tooth', DeepSeaScale: 'Deep Sea Scale', Stick: 'Leek' };
  BATTLE_ITEMS5.forEach(g => { g[1] = g[1].map(n => NAME5[n] || n); });
  // Gen 3: the type of a move decides if it is physical or special. Type items raise the stat by 10%, Sea Incense by 5%.
  const PHYS3 = ['normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel'];
  const TYPE_ITEMS3 = {};
  ['Silk Scarf', 'Black Belt', 'Sharp Beak', 'Poison Barb', 'Soft Sand', 'Hard Stone', 'SilverPowder', 'Spell Tag', 'Metal Coat', 'Charcoal',
    'Mystic Water', 'Sea Incense', 'Miracle Seed', 'Magnet', 'TwistedSpoon', 'NeverMeltIce', 'Dragon Fang', 'BlackGlasses'].forEach(n => { TYPE_ITEMS3[n] = TYPE_ITEMS[n]; });
  const BATTLE_ITEMS3 = [
    ['Power', ['Choice Band'].concat(Object.keys(TYPE_ITEMS3))],
    ['Healing & defense', ['Leftovers', 'Sitrus Berry', 'Oran Berry', 'Lum Berry', 'Chesto Berry', 'White Herb', 'Mental Herb', 'Focus Band', 'Shell Bell']],
    ['Accuracy, crits & speed', ['Scope Lens', 'BrightPowder', 'Lax Incense', 'Quick Claw', 'King’s Rock', 'Macho Brace']],
    ['Stat berries', ['Liechi Berry', 'Ganlon Berry', 'Salac Berry', 'Petaya Berry', 'Apicot Berry', 'Lansat Berry', 'Starf Berry']],
    ['Pokémon-specific', ['Light Ball', 'Thick Club', 'DeepSeaTooth', 'DeepSeaScale', 'Metal Powder', 'Soul Dew', 'Lucky Punch', 'Stick']],
    ['Other', ['Exp. Share', 'Amulet Coin', 'Everstone', 'Soothe Bell', 'Smoke Ball', 'Cleanse Tag', 'Lucky Egg']]
  ];
  const itemIs = (item, list) => !!item && list.indexOf(item) >= 0;
  // Klutz: the held item does nothing, except the EV items (and, in Gen 4, the Iron Ball)
  const EV_ITEMS = ['Macho Brace', 'Power Anklet', 'Power Band', 'Power Belt', 'Power Bracer', 'Power Lens', 'Power Weight'];
  function itemsOn(m, gen) {
    if (!m || m.ability !== 'Klutz' || !m.item || EV_ITEMS.indexOf(m.item) >= 0 || (gen !== 5 && m.item === 'Iron Ball')) return m;
    return Object.assign({}, m, { item: '' });
  }
  const normItem = s => String(s || '').replace(/^Bright Powder$/, 'BrightPowder').replace(/^Deep Sea Tooth$/, 'DeepSeaTooth')
    .replace(/^Deep Sea Scale$/, 'DeepSeaScale').replace(/^Leek$/, 'Stick');

  // ---------------------------------------------------------------- abilities
  const WEATHER_ABILITY = { 'Drizzle': 'rain', 'Drought': 'sun', 'Sand Stream': 'sand', 'Snow Warning': 'hail' };
  // Abilities that Mold Breaker ignores (only those the calculator uses)
  const IGNORABLE = ['Levitate', 'Flash Fire', 'Water Absorb', 'Volt Absorb', 'Motor Drive', 'Dry Skin', 'Wonder Guard', 'Soundproof',
    'Thick Fat', 'Heatproof', 'Marvel Scale', 'Filter', 'Solid Rock', 'Simple', 'Unaware', 'Battle Armor', 'Shell Armor', 'Sand Veil',
    'Snow Cloak', 'Tangled Feet', 'Sturdy', 'Damp', 'Flower Gift'];
  // and the Gen 5 ones
  IGNORABLE.push('Sap Sipper', 'Storm Drain', 'Lightning Rod', 'Multiscale', 'Wonder Skin', 'Friend Guard', 'Telepathy', 'Heavy Metal', 'Light Metal');
  const MOLD = ['Mold Breaker', 'Teravolt', 'Turboblaze'];
  const defAbility = (att, def) => (MOLD.indexOf(att.ability) >= 0 && IGNORABLE.indexOf(def.ability) >= 0 ? '' : def.ability);

  // ---------------------------------------------------------------- fractions
  const STAGE = [[10, 40], [10, 35], [10, 30], [10, 25], [10, 20], [10, 15], [10, 10], [15, 10], [20, 10], [25, 10], [30, 10], [35, 10], [40, 10]];
  const HIT_STAGE = [[33, 100], [36, 100], [43, 100], [50, 100], [60, 100], [75, 100], [1, 1], [133, 100], [166, 100], [2, 1], [233, 100], [133, 50], [3, 1]];
  const CRIT_RATE = [16, 8, 4, 3, 2];
  const clampStage = s => Math.max(-6, Math.min(6, s));
  const applyStage = (v, s) => floor(v * STAGE[s + 6][0] / STAGE[s + 6][1]);
  const divide = (a, b) => { if (a === 0) return 0; const r = floor(a / b); return r === 0 ? 1 : r; };

  // ---------------------------------------------------------------- helpers
  const fxOf = mv => (mv[8] || '').split(' ').filter(Boolean);
  const hasFx = (fx, k) => fx.indexOf(k) >= 0;
  const fxValue = (fx, k) => { for (const f of fx) if (f.indexOf(k + ':') === 0) return +f.slice(k.length + 1); return null; };
  const isStatused = m => !!m.status && m.status !== '';
  const weatherOn = (field, a, b) => {
    if (!field.weather) return '';
    if ([a.ability, b.ability].some(x => x === 'Cloud Nine' || x === 'Air Lock')) return '';
    return field.weather;
  };

  // Hidden Power (Gen 3-5): type and power from the IVs
  const HP_TYPES = ['fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel', 'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark'];
  function hiddenPower(iv) {
    const ord = [0, 1, 2, 5, 3, 4]; // HP, Atk, Def, Spe, SpA, SpD
    let t = 0, p = 0;
    ord.forEach((s, k) => { const v = iv[s] || 0; t += (v & 1) << k; p += ((v >> 1) & 1) << k; });
    return { type: HP_TYPES[floor(t * 15 / 63)], bp: floor(p * 40 / 63) + 30 };
  }

  // Forms that do not weigh the same as the usual one, by number and form
  const FORM_KG = { '487-origin': 650, '492-sky': 5.2 };
  // Gen 4 counts exactly 10, 25, 50, 100 and 200 kg to the lighter Pokémon, the other games to the heavier ones
  function weightPower(kg, gen) {
    const at = [10, 25, 50, 100, 200];
    let i = 0;
    while (i < 5 && (gen === 4 ? kg > at[i] : kg >= at[i])) i++;
    return 20 + 20 * i;
  }
  function flailPower(hp, max) {
    const p = floor(64 * hp / max);
    return p <= 1 ? 200 : p <= 5 ? 150 : p <= 12 ? 100 : p <= 21 ? 80 : p <= 42 ? 40 : 20;
  }

  // ---------------------------------------------------------------- speed
  function speedOf(m, field, foe) {                    // with foe its Cloud Nine and Air Lock count too
    if (m.gen < 3) return statGB(m, 5);
    if (foe && field.weather && !weatherOn(field, m, foe)) field = Object.assign({}, field, { weather: '' });
    if (m.gen === 3) return speedOf3(m, field);
    if (m.gen === 9) return speedOf9(m, field);
    m = itemsOn(m, m.gen === 5 ? 5 : 4);
    const w = field.weather || '';
    let st = m.boosts ? m.boosts[4] || 0 : 0;
    if (m.ability === 'Simple' && m.gen !== 5) st = clampStage(st * 2);
    let s = applyStage(m.stats[5], st);
    if (m.gen === 5) {                                 // all changes are combined before they are rounded once
      const mods = [];
      if (m.tailwind) mods.push(8192);
      if ((m.ability === 'Unburden' && m.unburden) || (m.ability === 'Swift Swim' && w === 'rain') || (m.ability === 'Chlorophyll' && w === 'sun') || (m.ability === 'Sand Rush' && w === 'sand')) mods.push(8192);
      if (m.ability === 'Quick Feet' && isStatused(m)) mods.push(6144);
      if (m.ability === 'Slow Start' && m.slowStart) mods.push(2048);
      if (itemIs(m.item, SPEED_HALF_ITEMS)) mods.push(2048);
      if (m.item === 'Choice Scarf') mods.push(6144);
      if (m.item === 'Quick Powder' && m.id === 132) mods.push(8192);
      s = pokeRound(s * chainMods(mods) / 4096);
      return Math.min(10000, m.status === 'par' && m.ability !== 'Quick Feet' ? floor(s / 4) : s);
    }
    if ((m.ability === 'Swift Swim' && w === 'rain') || (m.ability === 'Chlorophyll' && w === 'sun')) s *= 2;
    if (itemIs(m.item, SPEED_HALF_ITEMS)) s = floor(s / 2);
    if (m.item === 'Choice Scarf') s = floor(s * 15 / 10);
    if (m.item === 'Quick Powder' && m.id === 132) s *= 2;
    if (m.ability === 'Quick Feet' && isStatused(m)) s = floor(s * 15 / 10);
    else if (m.status === 'par') s = floor(s / 4);
    if (m.ability === 'Slow Start' && m.slowStart) s = floor(s / 2);
    if (m.ability === 'Unburden' && m.unburden) s *= 2;
    if (m.tailwind) s *= 2;
    return s;
  }
  // Gen 3 (GetWhoStrikesFirst). badges: the player's Badges; the third raises Speed by 10%.
  function speedOf3(m, field) {
    const w = field.weather || '';
    let s = m.stats[5];
    if ((m.ability === 'Swift Swim' && w === 'rain') || (m.ability === 'Chlorophyll' && w === 'sun')) s *= 2;
    s = applyStage(s, m.boosts ? m.boosts[4] || 0 : 0);
    if (m.badges >= 3) s = floor(s * 110 / 100);
    if (m.item === 'Macho Brace') s = floor(s / 2);
    if (m.status === 'par') s = floor(s / 4);
    return s;
  }
  // Who moves first: 1 = a, -1 = b, 0 = tie (random)
  function order(a, b, ma, mb, field) {
    if (a.gen === 9) return order9(a, b, ma, mb, field);
    const pa = ma ? (ma[7] || 0) : 0, pb = mb ? (mb[7] || 0) : 0;
    if (pa !== pb) return pa > pb ? 1 : -1;
    const sa = speedOf(a, field, b), sb = speedOf(b, field, a);
    // Lagging Tail and Full Incense, then Stall: last. When both have it, Gen 4 lets the slower one go first
    for (const late of [m => itemIs(itemsOn(m, m.gen).item, ['Lagging Tail', 'Full Incense']), m => m.ability === 'Stall']) {
      const la = late(a), lb = late(b);
      if (la !== lb) return la ? -1 : 1;
      if (la && a.gen === 4) return sa === sb ? 0 : sa > sb ? -1 : 1;
    }
    if (sa === sb) return 0;
    return (sa > sb) !== !!field.trickRoom ? 1 : -1;
  }

  // ---------------------------------------------------------------- distributions
  // A distribution is an array of [value, probability] with distinct values.
  function distFrom(values) {
    const m = new Map();
    values.forEach(v => m.set(v, (m.get(v) || 0) + 1 / values.length));
    return Array.from(m.entries()).sort((x, y) => x[0] - y[0]);
  }
  function mix(parts) { // parts: [[dist, weight]]
    const m = new Map();
    parts.forEach(pw => pw[0].forEach(e => m.set(e[0], (m.get(e[0]) || 0) + e[1] * pw[1])));
    return Array.from(m.entries()).sort((x, y) => x[0] - y[0]);
  }
  function conv(a, b, cap) {
    const m = new Map();
    a.forEach(x => b.forEach(y => {
      let v = x[0] + y[0];
      if (cap && v > cap) v = cap;
      m.set(v, (m.get(v) || 0) + x[1] * y[1]);
    }));
    return Array.from(m.entries()).sort((x, y) => x[0] - y[0]);
  }
  const pAtLeast = (d, v) => d.reduce((s, e) => s + (e[0] >= v ? e[1] : 0), 0);
  const dMin = d => (d.length ? d[0][0] : 0);
  const dMax = d => (d.length ? d[d.length - 1][0] : 0);

  // ---------------------------------------------------------------- damage
  /* att / def: { id, name, types, lv, stats[6], hp (current), ability, item, status, boosts [atk,def,spa,spd,spe,acc,eva], kg, iv[6], gender }
     mv: move row [name, type, category, power, accuracy, pp, description, priority, fx]
     field: { weather, double, reflect, lightScreen (defender's side), gravity, trickRoom, attackerFirst } */
  // Castform with Forecast has the type of the weather
  const FORECAST = { sun: 'fire', rain: 'water', hail: 'ice' };
  const forecast = (m, w) => (m.id === 351 && m.ability === 'Forecast' && FORECAST[w] ? Object.assign({}, m, { types: [FORECAST[w]] }) : m);
  function calcMove(att, def, mv, field, chart) {
    if (chart.gen < 3) return calcMoveGB(att, def, mv, field, chart);
    if (chart.gen === 9) return calcMove9(att, def, mv, field, chart);
    const w = weatherOn(field, att, def);
    att = forecast(att, w); def = forecast(def, w);
    if (chart.gen === 3) return calcMove3(att, def, mv, field, chart);
    att = itemsOn(att, chart.gen); def = itemsOn(def, chart.gen);
    if (chart.gen === 5) return calcMove5(att, def, mv, field, chart);
    const fx = fxOf(mv);
    const res = { name: mv[0], type: mv[1], cat: mv[2], bp: mv[3], status: false, immune: '', eff: 1, notes: [], fx: fx };
    const dAb = defAbility(att, def);
    const maxHP = def.stats[0], hp = Math.max(1, Math.min(def.hp == null ? maxHP : def.hp, maxHP));
    const attMax = att.stats[0], attHP = Math.max(1, Math.min(att.hp == null ? attMax : att.hp, attMax));
    res.acc = accuracy(att, def, mv, field, chart, dAb, w, fx);
    res.crit = hasFx(fx, 'future') ? 0 : critChance(att, def, fx, dAb);

    if (mv[2] === 'status') { res.status = true; return res; }

    // Type
    let type = mv[1];
    let bp = mv[3] || 0;
    if (hasFx(fx, 'hp')) { const h = hiddenPower(att.iv || [31, 31, 31, 31, 31, 31]); type = h.type; bp = h.bp; }
    if (hasFx(fx, 'wball') && w) { type = { sun: 'fire', rain: 'water', sand: 'rock', hail: 'ice' }[w]; bp = 100; }
    if (hasFx(fx, 'judgment') && PLATE_TYPE[att.item]) type = PLATE_TYPE[att.item];
    if (att.ability === 'Normalize') type = 'normal';
    if (hasFx(fx, 'struggle')) type = '';
    res.type = type || 'normal';

    // Moves without the usual formula
    const fixed = fixedDamage(att, def, mv, fx, hp, attHP);
    if (fixed) res.crit = 0;
    let bpList = null;     // mixtures of base power: [[bp, probability]]
    if (!fixed) {
      if (hasFx(fx, 'weight')) bp = weightPower(def.kg || 0, 4);
      else if (hasFx(fx, 'gyro')) bp = Math.min(150, 1 + floor(25 * speedOf(def, field, att) / Math.max(1, speedOf(att, field, def))));
      else if (hasFx(fx, 'eruption')) bp = Math.max(1, floor(150 * attHP / attMax));
      else if (hasFx(fx, 'flail')) bp = flailPower(attHP, attMax);
      else if (hasFx(fx, 'return') || hasFx(fx, 'frustration')) bp = 102;
      else if (hasFx(fx, 'punish')) bp = Math.min(200, 60 + 20 * (def.boosts || []).slice(0, 7).reduce((s, x) => s + Math.max(0, x || 0), 0));
      else if (hasFx(fx, 'wring')) bp = 1 + floor(120 * hp / maxHP);
      else if (hasFx(fx, 'magnitude')) bpList = [[10, 0.05], [30, 0.1], [50, 0.2], [70, 0.3], [90, 0.2], [110, 0.1], [150, 0.05]];
      else if (hasFx(fx, 'present')) bpList = [[40, 102 / 256], [80, 76 / 256], [120, 26 / 256]];
      else if (hasFx(fx, 'spitup')) { bp = 100; res.notes.push('Power with one Stockpile (×2 or ×3 with more).'); }
      else if (hasFx(fx, 'trump')) bp = 40;
      else if (hasFx(fx, 'ngift')) { res.notes.push('Power and type depend on the held Berry.'); }
      else if (hasFx(fx, 'fling')) { res.notes.push('Power depends on the held item.'); }
      else if (hasFx(fx, 'beatup')) { res.notes.push('Damage depends on the whole party.'); }
      if (!bp && !bpList) { res.unknown = true; return res; }
    }
    res.bp = bpList ? null : bp;

    // Immunities
    const eff = typeEffect(att, def, res.type, chart, fx, field);
    res.eff = eff.mult;
    const imm = immunity(att, def, mv, fx, res.type, eff, dAb, field);
    if (imm) { res.immune = imm; return res; }

    if (fixed) {
      res.fixed = true;
      res.dist = fixed.dist; res.critDist = fixed.dist;
      if (fixed.note) res.notes.push(fixed.note);
      return finish(res, att, def, mv, fx, hp, maxHP, field);
    }

    // Power doubled by the situation (powerMul in the game)
    let mul = 10;
    if (hasFx(fx, 'facade') && ['brn', 'psn', 'tox', 'par'].indexOf(att.status) >= 0) mul = 20;
    if (hasFx(fx, 'salt') && def.status === 'par') mul = 20;
    if (hasFx(fx, 'wake') && def.status === 'slp') mul = 20;
    if (hasFx(fx, 'brine') && hp <= floor(maxHP / 2)) mul = 20;
    if (hasFx(fx, 'payback') && field.attackerFirst === false) mul = 20;
    if (att.ability === 'Reckless' && (hasFx(fx, 'recoil') || hasFx(fx, 'crash'))) mul = mul * 12 / 10;
    if (hasFx(fx, 'revenge')) res.notes.push('Power doubles if the user was hit first this turn.');
    if (hasFx(fx, 'assurance')) res.notes.push('Power doubles if the target was already hurt this turn.');
    if (hasFx(fx, 'pursuit')) res.notes.push('Power doubles if the target switches out.');
    if (hasFx(fx, 'payback') && field.attackerFirst !== false) res.notes.push('Power doubles if the user moves after the target.');
    if (hasFx(fx, 'fury') || hasFx(fx, 'rollout')) res.notes.push('Power for the first use; it grows each turn.');
    if (hasFx(fx, 'trump')) res.notes.push('Power for when the move has plenty of PP left.');

    // Number of hits
    let hits = [[1, 1]];
    if (hasFx(fx, 'multi')) hits = att.ability === 'Skill Link' ? [[5, 1]] : [[2, 3 / 8], [3, 3 / 8], [4, 1 / 8], [5, 1 / 8]];
    else if (hasFx(fx, 'hit2')) hits = [[2, 1]];
    res.hits = hits;
    if (hasFx(fx, 'hit3')) res.hitText = '3 hits (10, 20, 30 power)';
    else if (hits.length > 1) res.hitText = '2–5 hits';
    else if (hits[0][0] > 1) res.hitText = hits[0][0] + ' hits';

    const one = (power, crit) => hitRolls(att, def, mv, fx, res.type, power * mul / 10, crit, field, w, dAb, hp, maxHP, attHP, attMax, chart);
    const useDist = crit => {
      if (hasFx(fx, 'hit3')) return conv(conv(one(10, crit), one(20, crit)), one(30, crit));
      if (bpList) return mix(bpList.map(b => [one(b[0], crit), b[1]]).concat(hasFx(fx, 'present') ? [[[[0, 1]], 1 - bpList.reduce((s, b) => s + b[1], 0)]] : []));
      const single = one(bp, crit);
      if (hits.length === 1 && hits[0][0] === 1) return single;
      const parts = [];
      let acc = single;
      for (let n = 1; n <= 5; n++) {
        hits.forEach(h => { if (h[0] === n) parts.push([acc, h[1]]); });
        if (n < 5) acc = conv(acc, single);
      }
      return mix(parts);
    };
    res.dist = useDist(false);
    res.critDist = useDist(true);
    return finish(res, att, def, mv, fx, hp, maxHP, field);
  }

  function finish(res, att, def, mv, fx, hp, maxHP, field) {
    res.min = dMin(res.dist); res.max = dMax(res.dist);
    res.critMin = dMin(res.critDist); res.critMax = dMax(res.critDist);
    res.maxHP = maxHP; res.hp = hp;
    res.ko = koChance(res, def, hp, maxHP);
    if (hasFx(fx, 'charge') && !(hasFx(fx, 'solar') && field.weather === 'sun')) res.notes.push('Takes two turns (charges first).');
    if (hasFx(fx, 'solar') && field.weather && field.weather !== 'sun') res.notes.push('Power is halved in rain, sandstorm and hail.');
    if (hasFx(fx, 'selfko')) res.notes.push('The user faints.');
    if (hasFx(fx, 'recoil')) res.notes.push('The user takes recoil damage.');
    if (hasFx(fx, 'crash')) res.notes.push('The user gets hurt if it misses.');
    if (hasFx(fx, 'drain')) res.notes.push('Heals the user by half the damage dealt.');
    if (hasFx(fx, 'future')) res.notes.push('Hits two turns later.');
    if (hasFx(fx, 'falseswipe')) res.notes.push('Always leaves the target with at least 1 HP.');
    return res;
  }

  function fixedDamage(att, def, mv, fx, hp, attHP) {
    const v = fxValue(fx, 'fixed');
    if (v != null) return { dist: [[v, 1]] };
    if (hasFx(fx, 'level')) return { dist: [[att.lv, 1]] };
    if (hasFx(fx, 'half')) return { dist: [[Math.max(1, floor(hp / 2)), 1]] };
    if (hasFx(fx, 'endeavor')) return { dist: [[Math.max(0, hp - attHP), 1]], note: 'Cuts the target down to the user’s HP.' };
    if (hasFx(fx, 'psywave')) {
      const vals = [];
      for (let r = 0; r <= 10; r++) vals.push(Math.max(1, floor(att.lv * (r * 10 + 50) / 100)));
      return { dist: distFrom(vals) };
    }
    if (hasFx(fx, 'ohko')) return { dist: [[hp, 1]], note: 'One-hit KO if it hits.' };
    if (hasFx(fx, 'counter') || hasFx(fx, 'mcoat') || hasFx(fx, 'mburst') || hasFx(fx, 'bide')) {
      return { dist: [[0, 1]], note: 'Damage depends on the damage the user takes.' };
    }
    return null;
  }

  // Type effectiveness, in the game's table order. Returns {mult, se, nve, steps: [[mul10]] }
  function typeEffect(att, def, type, chart, fx, field) {
    const out = { mult: 1, steps: [] };
    if (!type || hasFx(fx, 'struggle') || (hasFx(fx, 'future') && chart.gen < 5) || hasFx(fx, 'beatup')) return out;
    const t1 = def.types[0], t2 = def.types[1] && def.types[1] !== def.types[0] ? def.types[1] : null;
    // Gen 5: Ring Target takes away the holder's immunities. Gravity grounds Flying types
    const ring = chart.gen === 5 && def.item === 'Ring Target';
    const apply = e => {
      if (e[0] !== type) return;
      if (ring && e[2] === 0) return;
      if (e[1] === t1) out.steps.push(e[2]);
      if (t2 && e[1] === t2) out.steps.push(e[2]);
    };
    chart.list.forEach(e => {
      if (e[1] === 'flying' && e[2] === 0 && (def.item === 'Iron Ball' || (field && field.gravity))) return;
      apply(e);
    });
    if (att.ability !== 'Scrappy' && !def.foresight) chart.ghost.forEach(apply);
    // Gen 5: a Flying type with an Iron Ball takes neutral damage from Ground moves, whatever its other type
    if (chart.gen === 5 && type === 'ground' && def.item === 'Iron Ball' && def.types.indexOf('flying') >= 0 && !(field && field.gravity)) out.steps = [];
    out.steps.forEach(s => { out.mult *= s === 2 ? 2 : (s === 5 ? 0.5 : 0); });
    return out;
  }

  function immunity(att, def, mv, fx, type, eff, dAb, field) {
    if (eff.mult === 0) return 'No effect (type)';
    if (dAb === 'Levitate' && type === 'ground' && def.item !== 'Iron Ball' && !(field && field.gravity)) return 'No effect (Levitate)';
    if (dAb === 'Flash Fire' && type === 'fire') return 'No effect (Flash Fire)';
    if ((dAb === 'Water Absorb' || dAb === 'Dry Skin') && type === 'water') return `No effect (${dAb})`;
    if ((dAb === 'Volt Absorb' || dAb === 'Motor Drive') && type === 'electric') return `No effect (${dAb})`;
    if (dAb === 'Soundproof' && hasFx(fx, 'sound')) return 'No effect (Soundproof)';
    if (dAb === 'Damp' && hasFx(fx, 'explode')) return 'Fails (Damp)';
    if (dAb === 'Sturdy' && hasFx(fx, 'ohko')) return 'Fails (Sturdy)';
    if (hasFx(fx, 'ohko') && def.lv > att.lv) return 'Fails (target has a higher level)';
    if (mv[0] === 'Dream Eater' && def.status !== 'slp') return 'Fails (the target is not asleep)';
    if (dAb === 'Wonder Guard' && eff.mult <= 1 && !hasFx(fx, 'struggle') && !hasFx(fx, 'future') &&
      !(att.gen === 4 && mv[0] === 'Fire Fang')) return 'No effect (Wonder Guard)';     // Fire Fang: a bug of the Gen 4 games
    return '';
  }

  // The 16 damage rolls of one hit, as a distribution. power is the move's power after powerMul.
  function hitRolls(att, def, mv, fx, type, power, crit, field, w, dAb, hp, maxHP, attHP, attMax, chart) {
    const lv = att.lv;
    const phys = mv[2] === 'physical';
    let movePower = floor(power);
    let atkStat = att.stats[1], defStat = def.stats[2], spaStat = att.stats[3], spdStat = def.stats[4];
    const ab = att.ability, item = normItem(att.item), dItem = normItem(def.item);
    let aB = att.boosts || [], dB = def.boosts || [];
    let atkStage = aB[0] || 0, spaStage = aB[2] || 0, defStage = dB[1] || 0, spdStage = dB[3] || 0;

    if (ab === 'Technician' && !hasFx(fx, 'struggle') && movePower <= 60) movePower = floor(movePower * 15 / 10);
    if (ab === 'Huge Power' || ab === 'Pure Power') atkStat *= 2;
    if (ab === 'Slow Start' && att.slowStart) atkStat = floor(atkStat / 2);
    if (TYPE_ITEMS[item] && TYPE_ITEMS[item] === type) movePower = floor(movePower * 120 / 100);
    if (item === 'Choice Band') atkStat = floor(atkStat * 150 / 100);
    if (item === 'Choice Specs') spaStat = floor(spaStat * 150 / 100);
    if (item === 'Soul Dew' && (att.id === 380 || att.id === 381)) spaStat = floor(spaStat * 150 / 100);
    if (dItem === 'Soul Dew' && (def.id === 380 || def.id === 381)) spdStat = floor(spdStat * 150 / 100);
    if (item === 'DeepSeaTooth' && att.id === 366) spaStat *= 2;
    if (dItem === 'DeepSeaScale' && def.id === 366) spdStat *= 2;
    if (item === 'Light Ball' && att.id === 25) movePower *= 2;
    if (dItem === 'Metal Powder' && def.id === 132) defStat *= 2;
    if (item === 'Thick Club' && (att.id === 104 || att.id === 105)) atkStat *= 2;
    if (item === 'Adamant Orb' && att.id === 483 && (type === 'dragon' || type === 'steel')) movePower = floor(movePower * 120 / 100);
    if (item === 'Lustrous Orb' && att.id === 484 && (type === 'dragon' || type === 'water')) movePower = floor(movePower * 120 / 100);
    if (item === 'Griseous Orb' && att.id === 487 && (type === 'dragon' || type === 'ghost')) movePower = floor(movePower * 120 / 100);
    if (item === 'Muscle Band' && phys) movePower = floor(movePower * 110 / 100);
    if (item === 'Wise Glasses' && mv[2] === 'special') movePower = floor(movePower * 110 / 100);
    if (dAb === 'Thick Fat' && (type === 'fire' || type === 'ice')) movePower = floor(movePower / 2);
    if (ab === 'Hustle') atkStat = floor(atkStat * 150 / 100);
    if (ab === 'Guts' && isStatused(att)) atkStat = floor(atkStat * 150 / 100);
    if (dAb === 'Marvel Scale' && isStatused(def)) defStat = floor(defStat * 150 / 100);
    const pinch = attHP <= floor(attMax / 3);
    if (pinch && ((type === 'grass' && ab === 'Overgrow') || (type === 'fire' && ab === 'Blaze') ||
      (type === 'water' && ab === 'Torrent') || (type === 'bug' && ab === 'Swarm'))) movePower = floor(movePower * 150 / 100);
    if (type === 'fire' && dAb === 'Heatproof') movePower = floor(movePower / 2);
    if (type === 'fire' && dAb === 'Dry Skin') movePower = floor(movePower * 125 / 100);
    if (ab === 'Simple') { atkStage = clampStage(atkStage * 2); spaStage = clampStage(spaStage * 2); }
    if (dAb === 'Simple') { defStage = clampStage(defStage * 2); spdStage = clampStage(spdStage * 2); }
    if (dAb === 'Unaware') { atkStage = 0; spaStage = 0; }
    if (ab === 'Unaware') { defStage = 0; spdStage = 0; }
    if (ab === 'Iron Fist' && hasFx(fx, 'punch')) movePower = floor(movePower * 12 / 10);
    if (w === 'sun' && ab === 'Solar Power') spaStat = floor(spaStat * 15 / 10);
    if (w === 'sand' && def.types.indexOf('rock') >= 0) spdStat = floor(spdStat * 15 / 10);
    if (w === 'sun' && ab === 'Flower Gift') atkStat = floor(atkStat * 15 / 10);
    if (w === 'sun' && dAb === 'Flower Gift') spdStat = floor(spdStat * 15 / 10);
    if (hasFx(fx, 'explode')) defStat = floor(defStat / 2);

    const critMul = crit ? (ab === 'Sniper' ? 3 : 2) : 1;
    let A, Dv;
    if (phys) {
      A = critMul > 1 && atkStage <= 0 ? atkStat : applyStage(atkStat, atkStage);
      Dv = critMul > 1 && defStage >= 0 ? defStat : applyStage(defStat, defStage);
    } else {
      A = critMul > 1 && spaStage <= 0 ? spaStat : applyStage(spaStat, spaStage);
      Dv = critMul > 1 && spdStage >= 0 ? spdStat : applyStage(spdStat, spdStage);
    }
    let dmg = A * movePower;
    dmg *= floor(lv * 2 / 5) + 2;
    dmg = floor(dmg / Math.max(1, Dv));
    dmg = floor(dmg / 50);
    if (phys && att.status === 'brn' && ab !== 'Guts') dmg = floor(dmg / 2);
    const screen = phys ? field.reflect : (mv[2] === 'special' && field.lightScreen);
    if (screen && critMul === 1 && mv[0] !== 'Brick Break') dmg = field.double ? floor(dmg * 2 / 3) : floor(dmg / 2);
    if (field.double && hasFx(fx, 'spread')) dmg = floor(dmg * 3 / 4);
    if (w === 'rain') { if (type === 'fire') dmg = floor(dmg / 2); else if (type === 'water') dmg = floor(dmg * 15 / 10); }
    if ((w === 'rain' || w === 'sand' || w === 'hail') && hasFx(fx, 'solar')) dmg = floor(dmg / 2);
    if (w === 'sun') { if (type === 'fire') dmg = floor(dmg * 15 / 10); else if (type === 'water') dmg = floor(dmg / 2); }
    if (att.flashFire && type === 'fire') dmg = floor(dmg * 15 / 10);
    dmg += 2;
    dmg *= critMul;
    if (item === 'Life Orb') dmg = floor(dmg * 130 / 100);

    const eff = typeEffect(att, def, type, chart, fx, field);
    const stab = type && att.types.indexOf(type) >= 0 && !hasFx(fx, 'struggle') && !hasFx(fx, 'future') && !hasFx(fx, 'beatup');
    const se = eff.mult > 1, nve = eff.mult > 0 && eff.mult < 1;
    const berry = RESIST_BERRY[dItem];
    const vals = [];
    for (let r = 85; r <= 100; r++) {
      let d = floor(dmg * r / 100);
      if (d === 0) d = 1;
      if (stab) d = ab === 'Adaptability' ? d * 2 : floor(d * 15 / 10);
      eff.steps.forEach(s => { d = divide(d * (s === 2 ? 20 : (s === 5 ? 5 : 0)), 10); });
      if (se) {
        if (dAb === 'Filter' || dAb === 'Solid Rock') d = divide(d * 3, 4);
        if (item === 'Expert Belt') d = floor(d * 120 / 100);
      }
      if (nve && ab === 'Tinted Lens') d *= 2;
      if (berry && berry === type && (se || type === 'normal')) d = Math.max(1, floor(d / 2));
      vals.push(d);
    }
    return distFrom(vals);
  }

  function accuracy(att, def, mv, field, chart, dAb, w, fx) {
    const acc = mv[4];
    if (att.ability === 'No Guard' || def.ability === 'No Guard') return { pct: 100, sure: true, why: 'No Guard' };
    if (hasFx(fx, 'ohko')) {
      if (def.lv > att.lv) return { pct: 0, sure: false };
      return { pct: Math.min(100, att.lv - def.lv + 30), sure: false };
    }
    if (hasFx(fx, 'thunder') && w === 'rain') return { pct: 100, sure: true, why: 'rain' };
    if (hasFx(fx, 'blizzard') && w === 'hail') return { pct: 100, sure: true, why: 'hail' };
    if (acc == null || acc === 0 || hasFx(fx, 'nomiss')) return { pct: 100, sure: true };
    let accSt = (att.boosts || [])[5] || 0, evaSt = (def.boosts || [])[6] || 0;
    let a = accSt, e = -evaSt;
    if (att.ability === 'Simple') a *= 2;
    if (dAb === 'Simple') e *= 2;
    if (dAb === 'Unaware') a = 0;
    if (att.ability === 'Unaware') e = 0;
    if (def.foresight && e < 0) e = 0;
    const sum = Math.max(0, Math.min(12, 6 + e + a));
    let hit = acc;
    if (w === 'sun' && hasFx(fx, 'thunder')) hit = 50;
    hit = floor(hit * HIT_STAGE[sum][0] / HIT_STAGE[sum][1]);
    if (att.ability === 'Compound Eyes' || att.ability === 'Compoundeyes') hit = floor(hit * 130 / 100);
    if (w === 'sand' && dAb === 'Sand Veil') hit = floor(hit * 80 / 100);
    if (w === 'hail' && dAb === 'Snow Cloak') hit = floor(hit * 80 / 100);
    if (att.ability === 'Hustle' && mv[2] === 'physical') hit = floor(hit * 80 / 100);
    if (dAb === 'Tangled Feet' && def.confused) hit = floor(hit * 50 / 100);
    const dItem = normItem(def.item), item = normItem(att.item);
    if (dItem === 'BrightPowder' || dItem === 'Lax Incense') hit = floor(hit * 90 / 100);
    if (item === 'Wide Lens') hit = floor(hit * 110 / 100);
    if (item === 'Zoom Lens' && field.attackerFirst === false) hit = floor(hit * 120 / 100);
    if (field.gravity) hit = floor(hit * 10 / 6);
    return { pct: Math.max(0, Math.min(100, hit)), sure: false };
  }

  function critChance(att, def, fx, dAb) {
    if (dAb === 'Battle Armor' || dAb === 'Shell Armor') return 0;
    if (hasFx(fx, 'fixed') || hasFx(fx, 'level') || hasFx(fx, 'half') || hasFx(fx, 'ohko') || hasFx(fx, 'psywave') || hasFx(fx, 'endeavor') || hasFx(fx, 'gambit')) return 0;
    if (hasFx(fx, 'alwayscrit')) return 1;
    const item = normItem(att.item);
    let st = (att.focusEnergy ? 2 : 0) + (item === 'Scope Lens' || item === 'Razor Claw' ? 1 : 0) + (hasFx(fx, 'crit') ? 1 : 0) +
      (att.ability === 'Super Luck' ? 1 : 0) + (item === 'Lucky Punch' && att.id === 113 ? 2 : 0) + (item === 'Stick' && att.id === 83 ? 2 : 0);
    st = Math.min(4, st);
    return 1 / CRIT_RATE[st];
  }

  // Chance to knock out within 1-4 uses (no crits, all hits land)
  function koChance(res, def, hp, maxHP) {
    if (!res.dist || res.max <= 0) return null;
    const sash = (def.item === 'Focus Sash' || !!res.sturdy) && hp === maxHP && !(res.hits && res.hits.some(h => h[0] > 1));
    let d = res.dist;
    for (let n = 1; n <= 4; n++) {
      if (n > 1) d = conv(d, res.dist, hp);
      let p = pAtLeast(d, hp);
      if (n === 1 && sash) p = 0;
      if (p > 0) return { n: n, p: p, sash: sash && n === 2, why: res.sturdy && def.item !== 'Focus Sash' ? 'Sturdy' : 'Focus Sash' };
    }
    const avg = res.dist.reduce((s, e) => s + e[0] * e[1], 0);
    return { n: avg > 0 ? Math.ceil(hp / avg) : 0, p: 0, far: true };
  }


  // ---------------------------------------------------------------- Gen 3
  // Ruby / Sapphire, Emerald and FireRed / LeafGreen. field.badges / att.badges: the player's Pokémon get +10% from Badges
  // 1 (Attack), 3 (Speed), 5 (Defense) and 7 (Sp. Atk and Sp. Def).
  function calcMove3(att, def, mv, field, chart) {
    const fx = fxOf(mv);
    const res = { name: mv[0], type: mv[1], cat: mv[2], bp: mv[3], status: false, immune: '', eff: 1, notes: [], fx: fx };
    const dAb = def.ability, w = weatherOn(field, att, def);
    const maxHP = def.stats[0], hp = Math.max(1, Math.min(def.hp == null ? maxHP : def.hp, maxHP));
    const attMax = att.stats[0], attHP = Math.max(1, Math.min(att.hp == null ? attMax : att.hp, attMax));
    res.crit = hasFx(fx, 'future') || hasFx(fx, 'spitup') ? 0 : critChance(att, def, fx, dAb);
    let type = mv[1], bp = mv[3] || 0;
    if (hasFx(fx, 'hp')) { const h = hiddenPower(att.iv || [31, 31, 31, 31, 31, 31]); type = h.type; bp = h.bp; }
    let mult = 1;                                      // dmgMultiplier in the game
    if (hasFx(fx, 'wball') && w) { type = { sun: 'fire', rain: 'water', sand: 'rock', hail: 'ice' }[w]; mult = 2; }
    if (mv[2] !== 'status') res.cat = PHYS3.indexOf(type) >= 0 ? 'physical' : 'special';
    res.acc = accuracy3(att, def, mv, field, dAb, w, fx, type);
    if (mv[2] === 'status') { res.status = true; return res; }
    if (hasFx(fx, 'struggle')) type = '';
    res.type = type || 'normal';

    const fixed = fixedDamage(att, def, mv, fx, hp, attHP);
    if (fixed) res.crit = 0;
    let bpList = null;
    if (!fixed) {
      if (hasFx(fx, 'weight')) bp = weightPower(def.kg || 0);
      else if (hasFx(fx, 'eruption')) bp = Math.max(1, floor(150 * attHP / attMax));
      else if (hasFx(fx, 'flail')) { const p = Math.max(1, floor(48 * attHP / attMax)); bp = p <= 1 ? 200 : p <= 4 ? 150 : p <= 9 ? 100 : p <= 16 ? 80 : p <= 32 ? 40 : 20; }
      else if (hasFx(fx, 'return') || hasFx(fx, 'frustration')) bp = 102;
      else if (hasFx(fx, 'magnitude')) bpList = [[10, 0.05], [30, 0.1], [50, 0.2], [70, 0.3], [90, 0.2], [110, 0.1], [150, 0.05]];
      else if (hasFx(fx, 'present')) bpList = [[40, 102 / 256], [80, 76 / 256], [120, 26 / 256]];
      else if (hasFx(fx, 'spitup')) { bp = 100; res.notes.push('Damage with one Stockpile (×2 or ×3 with more).'); }
      else if (hasFx(fx, 'beatup')) res.notes.push('Damage depends on the whole party.');
      if ((!bp && !bpList) || hasFx(fx, 'beatup')) { res.unknown = true; return res; }
    }
    res.bp = bpList ? null : bp * mult;
    const eff = typeEffect(att, def, res.type, chart, fx);
    res.eff = eff.mult;
    const imm = immunity(att, def, mv, fx, res.type, eff, dAb);
    if (imm) { res.immune = imm; return res; }
    if (fixed) {
      res.fixed = true; res.crit = 0;
      res.dist = fixed.dist; res.critDist = fixed.dist;
      if (fixed.note) res.notes.push(fixed.note);
      return finish(res, att, def, mv, fx, hp, maxHP, field);
    }
    if (hasFx(fx, 'facade') && ['brn', 'psn', 'tox', 'par'].indexOf(att.status) >= 0) mult = 2;
    if (hasFx(fx, 'salt') && def.status === 'par') mult = 2;
    if (hasFx(fx, 'revenge')) res.notes.push('Power doubles if the user was hit first this turn.');
    if (hasFx(fx, 'pursuit')) res.notes.push('Power doubles if the target switches out.');
    if (hasFx(fx, 'stomp')) res.notes.push('Power doubles if the target used Minimize.');
    if (hasFx(fx, 'fury') || hasFx(fx, 'rollout')) res.notes.push('Power for the first use; it grows each turn.');
    let hits = [[1, 1]];
    if (hasFx(fx, 'multi')) hits = [[2, 3 / 8], [3, 3 / 8], [4, 1 / 8], [5, 1 / 8]];
    else if (hasFx(fx, 'hit2')) hits = [[2, 1]];
    res.hits = hits;
    if (hasFx(fx, 'hit3')) res.hitText = '3 hits (10, 20, 30 power)';
    else if (hits.length > 1) res.hitText = '2–5 hits';
    else if (hits[0][0] > 1) res.hitText = hits[0][0] + ' hits';
    const one = (power, crit) => hitRolls3(att, def, fx, type, power, crit, field, w, dAb, attHP, attMax, eff, mult, res.cat === 'physical', mv[0] === 'Brick Break');
    const useDist = crit => {
      if (hasFx(fx, 'hit3')) return conv(conv(one(10, crit), one(20, crit)), one(30, crit));
      if (bpList) return mix(bpList.map(b => [one(b[0], crit), b[1]]).concat(hasFx(fx, 'present') ? [[[[0, 1]], 52 / 256]] : []));
      const single = one(bp, crit);
      if (hits.length === 1 && hits[0][0] === 1) return single;
      const parts = [];
      let acc = single;
      for (let n = 1; n <= 5; n++) {
        hits.forEach(h => { if (h[0] === n) parts.push([acc, h[1]]); });
        if (n < 5) acc = conv(acc, single);
      }
      return mix(parts);
    };
    res.dist = useDist(false);
    res.critDist = useDist(true);
    return finish(res, att, def, mv, fx, hp, maxHP, field);
  }

  function hitRolls3(att, def, fx, type, power, crit, field, w, dAb, attHP, attMax, eff, mult, phys, breaks) {
    const ab = att.ability, item = normItem(att.item), dItem = normItem(def.item), up = (v, pct) => floor(v * pct / 100);
    let atk = att.stats[1], dfn = def.stats[2], spa = att.stats[3], spd = def.stats[4], bp = power;
    if (ab === 'Huge Power' || ab === 'Pure Power') atk *= 2;
    if (att.badges >= 1) atk = up(atk, 110);
    if (def.badges >= 5) dfn = up(dfn, 110);
    if (att.badges >= 7) spa = up(spa, 110);
    if (def.badges >= 7) spd = up(spd, 110);
    if (TYPE_ITEMS3[item] && TYPE_ITEMS3[item] === (type || 'normal')) {
      const pct = item === 'Sea Incense' ? 105 : 110;
      if (phys) atk = up(atk, pct); else spa = up(spa, pct);
    }
    if (item === 'Choice Band') atk = up(atk, 150);
    if (item === 'Soul Dew' && (att.id === 380 || att.id === 381)) spa = up(spa, 150);
    if (dItem === 'Soul Dew' && (def.id === 380 || def.id === 381)) spd = up(spd, 150);
    if (item === 'DeepSeaTooth' && att.id === 366) spa *= 2;
    if (dItem === 'DeepSeaScale' && def.id === 366) spd *= 2;
    if (item === 'Light Ball' && att.id === 25) spa *= 2;
    if (dItem === 'Metal Powder' && def.id === 132) dfn *= 2;
    if (item === 'Thick Club' && (att.id === 104 || att.id === 105)) atk *= 2;
    if (dAb === 'Thick Fat' && (type === 'fire' || type === 'ice')) spa = floor(spa / 2);
    if (ab === 'Hustle') atk = up(atk, 150);
    if (ab === 'Guts' && isStatused(att)) atk = up(atk, 150);
    if (dAb === 'Marvel Scale' && isStatused(def)) dfn = up(dfn, 150);
    if (attHP <= floor(attMax / 3) && ((type === 'grass' && ab === 'Overgrow') || (type === 'fire' && ab === 'Blaze') ||
      (type === 'water' && ab === 'Torrent') || (type === 'bug' && ab === 'Swarm'))) bp = up(bp, 150);
    if (hasFx(fx, 'explode')) dfn = floor(dfn / 2);

    const aSt = (att.boosts || [])[phys ? 0 : 2] || 0, dSt = (def.boosts || [])[phys ? 1 : 3] || 0;
    const A = phys ? atk : spa, D = phys ? dfn : spd;
    let dmg = (crit && aSt <= 0 ? A : applyStage(A, aSt)) * bp * (floor(2 * att.lv / 5) + 2);
    dmg = floor(floor(dmg / Math.max(1, crit && dSt >= 0 ? D : applyStage(D, dSt))) / 50);
    if (phys && att.status === 'brn' && ab !== 'Guts') dmg = floor(dmg / 2);
    if ((phys ? field.reflect : field.lightScreen) && !crit && !breaks) dmg = field.double ? 2 * floor(dmg / 3) : floor(dmg / 2);
    if (field.double && hasFx(fx, 'spread') && !hasFx(fx, 'all')) dmg = floor(dmg / 2);
    if (phys) dmg = Math.max(1, dmg);
    else {
      if (w === 'rain') { if (type === 'fire') dmg = floor(dmg / 2); else if (type === 'water') dmg = floor(dmg * 15 / 10); }
      if (w && w !== 'sun' && hasFx(fx, 'solar')) dmg = floor(dmg / 2);
      if (w === 'sun') { if (type === 'fire') dmg = floor(dmg * 15 / 10); else if (type === 'water') dmg = floor(dmg / 2); }
      if (att.flashFire && type === 'fire') dmg = floor(dmg * 15 / 10);
    }
    dmg = (dmg + 2) * (crit ? 2 : 1) * mult;
    if (type && att.types.indexOf(type) >= 0 && !hasFx(fx, 'future')) dmg = floor(dmg * 15 / 10);
    eff.steps.forEach(s => { dmg = divide(dmg * (s === 2 ? 20 : s === 5 ? 5 : 0), 10); });
    if (hasFx(fx, 'spitup')) return [[Math.max(1, dmg), 1]];          // no random roll
    const vals = [];
    for (let r = 85; r <= 100; r++) vals.push(Math.max(1, floor(dmg * r / 100)));
    return distFrom(vals);
  }

  function accuracy3(att, def, mv, field, dAb, w, fx, type) {
    if (hasFx(fx, 'ohko')) return { pct: def.lv > att.lv ? 0 : Math.min(100, att.lv - def.lv + 29), sure: false };
    if (hasFx(fx, 'thunder') && w === 'rain') return { pct: 100, sure: true, why: 'rain' };
    if (!mv[4] || hasFx(fx, 'nomiss')) return { pct: 100, sure: true };
    const a = (att.boosts || [])[5] || 0, e = def.foresight ? 0 : -((def.boosts || [])[6] || 0);
    const st = HIT_STAGE[Math.max(0, Math.min(12, 6 + a + e))];
    let hit = w === 'sun' && hasFx(fx, 'thunder') ? 50 : mv[4];
    hit = floor(hit * st[0] / st[1]);
    if (att.ability === 'Compound Eyes' || att.ability === 'Compoundeyes') hit = floor(hit * 130 / 100);
    if (w === 'sand' && dAb === 'Sand Veil') hit = floor(hit * 80 / 100);
    if (att.ability === 'Hustle' && PHYS3.indexOf(type) >= 0) hit = floor(hit * 80 / 100);
    const it = normItem(def.item);
    if (it === 'BrightPowder') hit = floor(hit * 90 / 100);
    if (it === 'Lax Incense') hit = floor(hit * 95 / 100);
    return { pct: Math.min(100, hit), sure: false };
  }

  // ---------------------------------------------------------------- Gen 1 and Gen 2
  // Red / Blue / Yellow and Gold / Silver / Crystal, from their disassemblies (engine/battle/core.asm, effect_commands.asm).
  // stats: [HP, Attack, Defense, Sp. Atk, Sp. Def, Speed]; in Gen 1 both special ones are the one Special stat.
  // iv: DVs (0 to 15), ev: Stat Exp. (0 to 65535)
  function calcStatsGB(base, lv, dv, se) {
    return base.map((b, k) => {
      const e = floor(Math.min(255, Math.ceil(Math.sqrt(se[k] || 0))) / 4);
      return floor(((b + dv[k]) * 2 + e) * lv / 100) + (k === 0 ? lv + 10 : 5);
    });
  }
  // The numbers of the types in Gold and Silver
  const TYPE_NO2 = ['normal', 'fighting', 'flying', 'poison', 'ground', 'rock', '', 'bug', 'ghost', 'steel', '', '', '', '', '', '', '', '', '', '',
    'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark'];
  const TYPE_ITEMS2 = { 'Pink Bow': 'normal', 'Polkadot Bow': 'normal', 'Black Belt': 'fighting', 'Sharp Beak': 'flying', 'Poison Barb': 'poison',
    'Soft Sand': 'ground', 'Hard Stone': 'rock', 'Silver Powder': 'bug', 'Spell Tag': 'ghost', 'Metal Coat': 'steel', 'Charcoal': 'fire',
    'Mystic Water': 'water', 'Miracle Seed': 'grass', 'Magnet': 'electric', 'Twisted Spoon': 'psychic', 'Never-Melt Ice': 'ice',
    'Dragon Scale': 'dragon', 'BlackGlasses': 'dark' };
  const BATTLE_ITEMS2 = [
    ['Power', Object.keys(TYPE_ITEMS2)],
    ['Healing & defense', ['Leftovers', 'Berry', 'Gold Berry', 'MiracleBerry', 'Mint Berry', 'PRZCureBerry', 'PSNCureBerry', 'Bitter Berry', 'Burnt Berry', 'Ice Berry', 'MysteryBerry', 'Focus Band', 'Berserk Gene']],
    ['Accuracy, crits & speed', ['Scope Lens', 'Bright Powder', 'Quick Claw', 'King’s Rock']],
    ['Pokémon-specific', ['Light Ball', 'Thick Club', 'Metal Powder', 'Lucky Punch', 'Stick']],
    ['Other', ['Exp. Share', 'Amulet Coin', 'Everstone', 'Smoke Ball', 'Cleanse Tag', 'Lucky Egg']]
  ];
  const STAGE_GB = [25, 28, 33, 40, 50, 66, 100, 150, 200, 250, 300, 350, 400];
  const HIT_STAGE2 = [33, 36, 43, 50, 60, 75, 100, 133, 166, 200, 233, 266, 300];
  const CRIT2 = [17, 32, 64, 85, 128, 128, 128];
  const stageGB = (v, s) => Math.max(1, Math.min(999, floor(v * STAGE_GB[(s || 0) + 6] / 100)));
  const eighth = v => Math.min(999, v + floor(v / 8));
  const BADGE_TYPES2 = ['flying', 'bug', 'normal', 'ghost', 'fighting', 'steel', 'ice', 'dragon', 'rock', 'water', 'electric', 'grass', 'poison', 'psychic', 'fire', 'ground'];
  // A stat in battle (k as in stats): stage, Badges of the player, burn and paralysis. The Storm and the Mineral Badge
  // count as the 5th and 6th, in the order of the story.
  function statGB(m, k, fixed) {
    const b = m.badges || 0, st = m.boosts || [], stage = m.gen === 1 && k === 4 ? st[2] : st[k - 1];
    let v = stageGB(m.stats[k], stage);
    const at = m.gen === 1 ? { 1: 1, 2: 3, 5: 5, 3: 7, 4: 7 } : { 1: 1, 5: 3, 2: 6, 3: 7 };
    if (at[k] && b >= at[k]) v = eighth(v);
    if (m.gen === 2 && k === 4 && b >= 7) {
      // The Glacier Badge looks at the wrong value: it raises Sp. Def only for some values of Sp. Atk
      const x = eighth(stageGB(m.stats[3], st[2]));
      if (fixed || ((x >> 8) - 3 - ((x & 255) < 231 ? 1 : 0)) & 1) v = eighth(v);
    }
    if (k === 1 && m.status === 'brn') v = Math.max(1, floor(v / 2));
    if (k === 5 && m.status === 'par') v = Math.max(1, floor(v / 4));
    return v;
  }
  function hiddenPower2(dv) {
    const top = [dv[3], dv[5], dv[2], dv[1]].reduce((s, x, i) => s + (x >= 8 ? 1 << i : 0), 0);
    return { type: HP_TYPES[4 * (dv[1] & 3) + (dv[2] & 3)], bp: floor((5 * top + (dv[3] & 3)) / 2) + 31 };
  }
  const pct255 = p => floor(p * 255 / 100);
  function accuracyGB(att, def, mv, fx, w, own) {
    const g1 = att.gen === 1, out = n => ({ pct: Math.round(Math.max(0, Math.min(255, n)) / 256 * 1000) / 10, sure: false });
    if (hasFx(fx, 'ohko')) {
      if (g1) return statGB(att, 5) < statGB(def, 5) ? { pct: 0, sure: false } : out(pct255(30));
      return att.lv < def.lv ? { pct: 0, sure: false } : out(pct255(30) + 2 * (att.lv - def.lv));
    }
    if (!g1 && hasFx(fx, 'thunder') && w === 'rain') return { pct: 100, sure: true, why: 'rain' };
    if (!mv[4] || hasFx(fx, 'nomiss')) return { pct: 100, sure: true };
    const a = (att.boosts || [])[5] || 0, e = def.foresight ? 0 : (def.boosts || [])[6] || 0, T = g1 ? STAGE_GB : HIT_STAGE2;
    let n = !g1 && hasFx(fx, 'thunder') && w === 'sun' ? 128 : pct255(mv[4]);
    n = Math.max(1, Math.min(255, floor(n * T[6 + a] / 100)));
    n = Math.max(1, Math.min(255, floor(n * T[6 - e] / 100)));
    if (!g1 && normItem(def.item) === 'BrightPowder') n = Math.max(0, n - 20);
    if ((!g1 || own === 'yel') && n >= 255) return { pct: 100, sure: false };
    return out(n);
  }
  function critGB(att, fx, own) {
    if (['fixed', 'level', 'half', 'ohko', 'psywave', 'counter', 'mcoat', 'bide', 'future'].some(k => hasFx(fx, k) || fxValue(fx, k) != null)) return 0;
    if (att.gen === 1) {
      let b = floor((att.base || att.stats)[5] / 2);
      if (own === 'yel') {                           // Focus Energy works, and 255 is always a critical hit outside of its hard mode
        b = Math.min(255, (hasFx(fx, 'crit') ? (att.base || att.stats)[5] * 4 : b) * (att.focusEnergy ? 4 : 1));
        return b === 255 ? 1 : b / 256;
      }
      b = att.focusEnergy ? floor(b / 2) : Math.min(255, b * 2);
      b = hasFx(fx, 'crit') ? Math.min(255, Math.min(255, b * 2) * 2) : floor(b / 2);
      return b / 256;
    }
    if (hasFx(fx, 'flail')) return 0;
    if ((att.id === 113 && att.item === 'Lucky Punch') || (att.id === 83 && att.item === 'Stick')) return CRIT2[2] / 256;
    return CRIT2[(att.focusEnergy ? 1 : 0) + (hasFx(fx, 'crit') ? 2 : 0) + (att.item === 'Scope Lens' ? 1 : 0)] / 256;
  }
  function calcMoveGB(att, def, mv, field, chart) {
    const g1 = chart.gen === 1, gs = chart.game === 'gs', fx = g1 ? fxOf(mv).filter(f => f !== 'struggle') : fxOf(mv), w = g1 ? '' : field.weather || '';
    const res = { name: mv[0], type: mv[1], cat: mv[2], bp: mv[3], status: false, immune: '', eff: 1, notes: [], fx: fx };
    const maxHP = def.stats[0], hp = Math.max(1, Math.min(def.hp == null ? maxHP : def.hp, maxHP));
    const attMax = att.stats[0], attHP = Math.max(1, Math.min(att.hp == null ? attMax : att.hp, attMax));
    let type = mv[1], bp = mv[3] || 0;
    if (hasFx(fx, 'hp')) { const h = hiddenPower2(att.iv || [15, 15, 15, 15, 15, 15]); type = h.type; bp = h.bp; }
    if (mv[2] !== 'status') res.cat = chart.phys.indexOf(type) >= 0 ? 'physical' : 'special';
    res.acc = accuracyGB(att, def, mv, fx, w, chart.own);
    if (mv[2] === 'status') { res.status = true; return res; }
    res.type = type;
    res.crit = critGB(att, fx, chart.own);
    let fixed = fixedDamage(att, def, mv, fx, hp, attHP);
    if (hasFx(fx, 'psywave')) {
      const vals = [];
      for (let r = chart.legacy ? att.lv : 1; r < Math.max(chart.legacy ? att.lv + 1 : 2, att.lv + floor(att.lv / 2)); r++) vals.push(r);
      fixed = { dist: distFrom(vals) };
    }
    const eff = typeEffect(att, def, type, chart, fx);
    res.eff = eff.mult;
    // Red, Blue and Yellow do not look at the types for moves with a fixed damage, except for one-hit KO moves
    if (!eff.mult && !(g1 && fixed && !hasFx(fx, 'ohko'))) {
      res.immune = `${def.types.map(t => t.charAt(0).toUpperCase() + t.slice(1)).join('/')} is immune to ${type.charAt(0).toUpperCase() + type.slice(1)}`;
      return res;
    }
    if (hasFx(fx, 'ohko') && !res.acc.pct) { res.immune = g1 ? 'Always misses a faster Pokémon' : 'Always misses a Pokémon of a higher level'; return res; }
    if (fixed) {
      res.fixed = true; res.crit = 0; res.eff = 1;
      res.dist = fixed.dist; res.critDist = fixed.dist;
      if (fixed.note) res.notes.push(fixed.note);
      return finishGB(res, def, fx, hp, maxHP, w, g1);
    }
    let bpList = null;
    if (hasFx(fx, 'flail')) { const p = Math.max(1, floor(48 * attHP / attMax)); bp = p <= 1 ? 200 : p <= 4 ? 150 : p <= 9 ? 100 : p <= 16 ? 80 : p <= 32 ? 40 : 20; }
    else if (hasFx(fx, 'return') || hasFx(fx, 'frustration')) { bp = 102; res.notes.push(`Power 102 at ${hasFx(fx, 'return') ? 'full' : 'no'} friendship.`); }
    else if (hasFx(fx, 'magnitude')) bpList = [[10, 0.05], [30, 0.1], [50, 0.2], [70, 0.3], [90, 0.2], [110, 0.1], [150, 0.05]];
    else if (hasFx(fx, 'present')) bpList = [[40, 102 / 256], [80, 77 / 256], [120, 25 / 256]];
    else if (hasFx(fx, 'beatup')) res.notes.push('Damage depends on the whole party.');
    if ((!bp && !bpList) || hasFx(fx, 'beatup')) { res.unknown = true; return res; }
    res.bp = bpList ? null : bp;
    const phys = res.cat === 'physical', noRoll = hasFx(fx, 'flail'), typeless = hasFx(fx, 'future'), stab = !typeless && !hasFx(fx, 'struggle') && att.types.indexOf(type) >= 0;
    const one = (power, crit, times) => {
      const ka = phys ? 1 : 3, kd = phys ? 2 : 4, bo = m => (m.boosts || [])[(m.gen === 1 && !phys) || m === att ? (phys ? 0 : 2) : (phys ? 1 : 3)] || 0;
      // Crystal Legacy compares the stages of Attack and Defense for most special moves of the opponent too
      const mix2 = chart.own === 'crl' && att.foe && !phys && type !== 'ghost', as = m => (m.boosts || [])[m === att ? 0 : 1] || 0;
      const plain = crit && (g1 || (mix2 ? as(att) <= as(def) : chart.own === 'crl' && att.foe && type === 'dark' ? ((att.boosts || [])[2] || 0) <= ((def.boosts || [])[3] || 0) : bo(att) <= bo(def))); // crits that ignore stages, Badges, burn and screens
      let A = plain ? att.stats[ka] : statGB(att, ka, chart.legacy), D = plain ? def.stats[kd] : statGB(def, kd, chart.legacy) * ((phys ? field.reflect : field.lightScreen) ? 2 : 1);
      if (!g1) {
        if (phys && att.item === 'Thick Club' && (att.id === 104 || att.id === 105)) A *= 2;
        if (!phys && att.item === 'Light Ball' && att.id === 25) A *= 2;
        if (chart.legacy) A = Math.min(999, A);
      }
      if (g1) { if (A > 255 || D > 255) { A = Math.max(1, floor(A / 4) & 255); D = Math.max(1, floor(D / 4) & 255); } }
      else if (gs) { if (A > 255 || D > 255) { A = Math.max(1, floor(A / 4)) & 255; D = Math.max(1, Math.max(1, floor(D / 4)) & 255); } }
      else while (A > 255 || D > 255) { A = Math.max(1, floor(A / 4)); D = Math.max(1, floor(D / 4)); }
      if (!g1 && def.id === 132 && def.item === 'Metal Powder') { D += floor(D / 2); if (D > 255) { D = floor(D / 2); A = Math.max(1, floor(A / 2)); } }
      let lv = g1 && crit ? att.lv * 2 : att.lv;
      // Present in Gold and Silver: the check of the types overwrites the stats and the level
      if (gs && hasFx(fx, 'present')) {
        const last = m => TYPE_NO2.indexOf(m.types[1] || m.types[0]);
        A = floor(10 * eff.mult); D = stab ? 1 : Math.max(1, last(att)); lv = last(def);
      }
      if (hasFx(fx, 'explode')) D = Math.max(1, floor(D / 2));
      let dmg = floor(floor((floor(2 * lv / 5) + 2) * power * A / D) / 50);
      if (!g1) {
        if (TYPE_ITEMS2[att.item] === type) dmg = floor(dmg * 110 / 100);
        if (crit) dmg *= 2;
      }
      dmg = (Math.min(997, dmg) + 2) * (times || 1);
      if (!g1 && !typeless && !hasFx(fx, 'struggle')) {
        const wm = w === 'rain' ? (type === 'water' ? 15 : type === 'fire' ? 5 : 0) : w === 'sun' ? (type === 'fire' ? 15 : type === 'water' ? 5 : 0) : 0;
        if (wm) dmg = Math.max(1, floor(dmg * wm / 10));
        if (w === 'rain' && hasFx(fx, 'solar')) dmg = Math.max(1, floor(dmg * 5 / 10));
        const bi = BADGE_TYPES2.indexOf(type);
        if (bi >= 0 && (att.badges || 0) > bi) dmg += Math.max(1, floor(dmg / 8));
      }
      if (stab) dmg += floor(dmg / 2);
      eff.steps.forEach(s => { dmg = floor(dmg * (s === 2 ? 20 : s === 5 ? 5 : 0) / 10); if (!g1) dmg = Math.max(1, dmg); });
      if (noRoll || dmg < 2) return [[dmg, 1]];
      const vals = [];
      for (let r = 217; r <= 255; r++) vals.push(floor(dmg * r / 255));
      return distFrom(vals);
    };
    let hits = [[1, 1]];
    if (hasFx(fx, 'multi')) hits = [[2, 3 / 8], [3, 3 / 8], [4, 1 / 8], [5, 1 / 8]];
    else if (hasFx(fx, 'hit2')) hits = [[2, 1]];
    res.hits = hits;
    if (hasFx(fx, 'hit3')) res.hitText = '1–3 hits (10, 20, 30 power)';
    else if (hits.length > 1) res.hitText = '2–5 hits';
    else if (hits[0][0] > 1) res.hitText = hits[0][0] + ' hits';
    const useDist = crit => {
      if (hasFx(fx, 'hit3')) {
        const a = one(bp, crit, 1), b = conv(a, one(bp, crit, 2)), c = conv(b, one(bp, crit, 3));
        return mix([[a, 1 / 3], [b, 1 / 3], [c, 1 / 3]]);
      }
      if (bpList) return mix(bpList.map(b => [one(b[0], crit), b[1]]).concat(hasFx(fx, 'present') ? [[[[0, 1]], 52 / 256]] : []));
      const single = one(bp, crit);
      if (hits.length === 1 && hits[0][0] === 1) return single;
      if (g1) return mix(hits.map(h => [single.map(e => [e[0] * h[0], e[1]]), h[1]]));      // every hit does the same damage
      const parts = [];
      let acc = single;
      for (let n = 1; n <= 5; n++) {
        hits.forEach(h => { if (h[0] === n) parts.push([acc, h[1]]); });
        if (n < 5) acc = conv(acc, single);
      }
      return mix(parts);
    };
    res.dist = useDist(false);
    res.critDist = useDist(true);
    if (g1 && !dMax(res.dist)) {
      if (!res.crit || !dMax(res.critDist)) { res.immune = 'Too weak: it counts as a miss'; return res; }
      res.notes.push('Too weak without a critical hit: it counts as a miss.');
    }
    if (hasFx(fx, 'pursuit')) res.notes.push('Power doubles if the target switches out.');
    if (hasFx(fx, 'stomp') && !g1) res.notes.push('Power doubles if the target used Minimize.');
    if (hasFx(fx, 'fury') || hasFx(fx, 'rollout')) res.notes.push('Power for the first use; it grows each turn.');
    if (g1 && hasFx(fx, 'crit')) res.notes.push('High critical hit rate, from the base Speed of the user.');
    return finishGB(res, def, fx, hp, maxHP, w, g1);
  }
  function finishGB(res, def, fx, hp, maxHP, w, g1) {
    res.min = dMin(res.dist); res.max = dMax(res.dist);
    res.critMin = dMin(res.critDist); res.critMax = dMax(res.critDist);
    res.maxHP = maxHP; res.hp = hp;
    res.ko = koChance(res, { item: '' }, hp, maxHP);
    if (hasFx(fx, 'charge') && !(hasFx(fx, 'solar') && w === 'sun')) res.notes.push('Takes two turns.');
    if (hasFx(fx, 'solar') && w === 'rain') res.notes.push('Power is halved in rain.');
    if (hasFx(fx, 'selfko')) res.notes.push('The user faints.');
    if (hasFx(fx, 'recoil')) res.notes.push('The user takes a quarter of the damage dealt.');
    if (hasFx(fx, 'crash')) res.notes.push(g1 ? 'The user loses 1 HP if it misses.' : 'The user gets hurt if it misses.');
    if (hasFx(fx, 'drain')) res.notes.push('Heals the user by half the damage dealt.');
    if (hasFx(fx, 'future')) res.notes.push('Hits two turns later.');
    if (hasFx(fx, 'falseswipe')) res.notes.push('Always leaves the target with at least 1 HP.');
    return res;
  }

  // ---------------------------------------------------------------- Gen 5
  /* Black and White. Modifiers are fractions of 4096: chained (chainMods) and applied with the games' rounding
     (pokeRound rounds halves down), in the order of the Smogon damage calculator's Gen 5 mechanics. */
  const pokeRound = x => (x % 1 > 0.5 ? Math.ceil(x) : floor(x));
  function chainMods(mods) {
    let M = 4096;
    mods.forEach(m => { if (m !== 4096) M = (M * m + 2048) >> 12; });
    return M;
  }
  const posBoosts = m => (m.boosts || []).slice(0, 7).reduce((s, x) => s + Math.max(0, x || 0), 0);
  function weight5(m, ability) {
    let hg = Math.round((m.kg || 0) * 10);             // the games count in whole tenths of a kg
    if (ability === 'Heavy Metal') hg *= 2;
    else if (ability === 'Light Metal') hg = floor(hg / 2);
    if (m.item === 'Float Stone') hg = floor(hg / 2);
    return hg / 10;
  }
  const HIT_STAGE5 = [[3, 9], [3, 8], [3, 7], [3, 6], [3, 5], [3, 4], [3, 3], [4, 3], [5, 3], [6, 3], [7, 3], [8, 3], [9, 3]];

  function calcMove5(att, def, mv, field, chart) {
    const fx = fxOf(mv);
    const res = { name: mv[0], type: mv[1], cat: mv[2], bp: mv[3], status: false, immune: '', eff: 1, notes: [], fx: fx };
    const dAb = defAbility(att, def);
    const w = weatherOn(field, att, def);
    const maxHP = def.stats[0], hp = Math.max(1, Math.min(def.hp == null ? maxHP : def.hp, maxHP));
    const attMax = att.stats[0], attHP = Math.max(1, Math.min(att.hp == null ? attMax : att.hp, attMax));
    const item = normItem(att.item);
    res.acc = accuracy5(att, def, mv, field, dAb, w, fx);
    res.crit = critChance(att, def, fx, dAb);
    if (mv[2] === 'status') { res.status = true; return res; }

    // Type
    let type = mv[1];
    let bp = mv[3] || 0;
    if (hasFx(fx, 'hp')) { const h = hiddenPower(att.iv || [31, 31, 31, 31, 31, 31]); type = h.type; bp = h.bp; }
    if (hasFx(fx, 'wball') && w) { type = { sun: 'fire', rain: 'water', sand: 'rock', hail: 'ice' }[w]; bp = 100; }
    if (hasFx(fx, 'judgment') && PLATE_TYPE[att.item]) type = PLATE_TYPE[att.item];
    if (hasFx(fx, 'techno') && DRIVE_TYPE[att.item]) type = DRIVE_TYPE[att.item];
    if (att.ability === 'Normalize' && mv[1] !== 'normal') type = 'normal';      // not Hidden Power, Weather Ball, Judgment or Techno Blast
    if (hasFx(fx, 'struggle')) type = '';
    res.type = type || 'normal';

    // Power that depends on the battle
    const fixed = fixedDamage5(att, def, mv, fx, hp, attHP);
    if (fixed) res.crit = 0;
    let bpList = null;
    if (!fixed) {
      if (hasFx(fx, 'weight')) bp = weightPower(weight5(def, dAb));
      else if (hasFx(fx, 'heavyslam')) {
        const r = Math.round(weight5(att, att.ability) * 10) / Math.max(1, Math.round(weight5(def, dAb) * 10));
        bp = r >= 5 ? 120 : r >= 4 ? 100 : r >= 3 ? 80 : r >= 2 ? 60 : 40;
      } else if (hasFx(fx, 'gyro')) bp = Math.min(150, floor(25 * speedOf(def, field, att) / Math.max(1, speedOf(att, field, def))) + 1);
      else if (hasFx(fx, 'electroball')) bp = [40, 60, 80, 120, 150][Math.min(4, floor(speedOf(att, field, def) / Math.max(1, speedOf(def, field, att))))];
      else if (hasFx(fx, 'eruption')) bp = Math.max(1, floor(150 * attHP / attMax));
      else if (hasFx(fx, 'flail')) { const p = floor(48 * attHP / attMax); bp = p <= 1 ? 200 : p <= 4 ? 150 : p <= 9 ? 100 : p <= 16 ? 80 : p <= 32 ? 40 : 20; }
      else if (hasFx(fx, 'return') || hasFx(fx, 'frustration')) bp = 102;
      else if (hasFx(fx, 'punish')) bp = Math.min(200, 60 + 20 * posBoosts(def));
      else if (hasFx(fx, 'storedpower')) bp = 20 + 20 * posBoosts(att);
      else if (hasFx(fx, 'wring')) bp = Math.max(1, floor(floor((120 * (100 * floor(hp * 4096 / maxHP)) + 2047) / 4096) / 100));
      else if (hasFx(fx, 'magnitude')) bpList = [[10, 0.05], [30, 0.1], [50, 0.2], [70, 0.3], [90, 0.2], [110, 0.1], [150, 0.05]];
      else if (hasFx(fx, 'present')) bpList = [[40, 0.4], [80, 0.3], [120, 0.1]];
      else if (hasFx(fx, 'spitup')) { bp = 100; res.notes.push('Power with one Stockpile (×2 or ×3 with more).'); }
      else if (hasFx(fx, 'trump')) bp = 40;
      else if (hasFx(fx, 'ngift')) { res.notes.push('Power and type depend on the held Berry.'); }
      else if (hasFx(fx, 'fling')) { res.notes.push('Power depends on the held item.'); }
      else if (hasFx(fx, 'beatup')) { res.notes.push('Damage depends on the whole party.'); }
      if (!bp && !bpList) { res.unknown = true; return res; }
    }
    res.bp = bpList ? null : bp;

    // Immunities
    const eff = typeEffect(att, def, res.type, chart, fx, field);
    res.eff = eff.mult;
    const imm = immunity5(att, def, mv, fx, res.type, eff, dAb, field);
    if (imm) { res.immune = imm; return res; }
    res.sturdy = dAb === 'Sturdy';

    if (fixed) {
      res.fixed = true;
      res.dist = fixed.dist; res.critDist = fixed.dist;
      if (fixed.note) res.notes.push(fixed.note);
      return finish(res, att, def, mv, fx, hp, maxHP, field);
    }

    // Power doubled by the situation
    let mul = 1;
    if (hasFx(fx, 'facade') && ['brn', 'psn', 'tox', 'par'].indexOf(att.status) >= 0) mul = 2;
    if (hasFx(fx, 'salt') && def.status === 'par') mul = 2;
    if (hasFx(fx, 'wake') && def.status === 'slp') mul = 2;
    if (hasFx(fx, 'brine') && hp * 2 <= maxHP) mul = 2;
    if (hasFx(fx, 'payback') && field.attackerFirst === false) mul = 2;
    if (hasFx(fx, 'hex') && def.status) mul = 2;
    if (hasFx(fx, 'venoshock') && (def.status === 'psn' || def.status === 'tox')) mul = 2;
    if (hasFx(fx, 'acrobatics') && (!att.item || att.item === 'Flying Gem')) mul = 2;
    if (hasFx(fx, 'revenge')) res.notes.push('Power doubles if the user was hit first this turn.');
    if (hasFx(fx, 'assurance')) res.notes.push('Power doubles if the target was already hurt this turn.');
    if (hasFx(fx, 'pursuit')) res.notes.push('Power doubles if the target switches out.');
    if (hasFx(fx, 'payback') && field.attackerFirst !== false) res.notes.push('Power doubles if the user moves after the target.');
    if (hasFx(fx, 'fury') || hasFx(fx, 'rollout') || hasFx(fx, 'echoed')) res.notes.push('Power for the first use; it grows each turn.');
    if (hasFx(fx, 'trump')) res.notes.push('Power for when the move has plenty of PP left.');
    if (hasFx(fx, 'acrobatics') && mul === 1) res.notes.push('Power doubles if the user holds no item.');
    if (hasFx(fx, 'retaliate')) res.notes.push('Power doubles if a Pokémon on the user’s side fainted the turn before.');
    if (hasFx(fx, 'round')) res.notes.push('Power doubles if an ally used Round just before.');
    if (hasFx(fx, 'fusion')) res.notes.push('Power doubles right after the other Fusion move.');
    if (hasFx(fx, 'pledge')) res.notes.push('Combined with another Pledge move in a double battle, its power is 150.');
    if (att.ability === 'Rivalry') res.notes.push('Rivalry: ×1.25 against the same gender, ×0.75 against the other, not counted.');

    // Number of hits: the games roll 0 to 99 against 35, 70, 85 and 100. Before Gen 5 it was 3, 3, 1 and 1 out of 8
    let hits = [[1, 1]];
    if (hasFx(fx, 'multi')) hits = att.ability === 'Skill Link' ? [[5, 1]] : [[2, 0.35], [3, 0.35], [4, 0.15], [5, 0.15]];
    else if (hasFx(fx, 'hit2')) hits = [[2, 1]];
    res.hits = hits;
    if (hasFx(fx, 'hit3')) res.hitText = '3 hits (10, 20, 30 power)';
    else if (hits.length > 1) res.hitText = '2–5 hits';
    else if (hits[0][0] > 1) res.hitText = hits[0][0] + ' hits';

    const always = hasFx(fx, 'alwayscrit') && res.crit >= 1;
    const one = (power, crit) => hitRolls5(att, def, mv, fx, type, power * mul, crit, field, w, dAb, hp, maxHP, attHP, attMax, eff);
    const useDist = crit => {
      if (hasFx(fx, 'hit3')) return conv(conv(one(10, crit), one(20, crit)), one(30, crit));
      if (bpList) return mix(bpList.map(b => [one(b[0], crit), b[1]]).concat(hasFx(fx, 'present') ? [[[[0, 1]], 1 - bpList.reduce((s, b) => s + b[1], 0)]] : []));
      const single = one(bp, crit);
      if (hits.length === 1 && hits[0][0] === 1) return single;
      const parts = [];
      let acc = single;
      for (let n = 1; n <= 5; n++) {
        hits.forEach(h => { if (h[0] === n) parts.push([acc, h[1]]); });
        if (n < 5) acc = conv(acc, single);
      }
      return mix(parts);
    };
    res.dist = useDist(always);
    res.critDist = useDist(true);
    if (always) { res.crit = 0; res.notes.push('Always a critical hit.'); }
    if (GEMS[item] && GEMS[item] === type) res.notes.push(`The ${att.item} is used up after the first hit.`);
    if (dAb === 'Multiscale' && hp === maxHP) res.notes.push('Multiscale halves the damage while the target has full HP.');
    if (att.ability === 'Sheer Force' && hasFx(fx, 'sec')) res.notes.push('Sheer Force: no added effect, ×1.3 power' + (item === 'Life Orb' ? ' and no Life Orb recoil.' : '.'));
    if (def.item === 'Air Balloon' && res.type !== 'ground') res.notes.push('The hit pops the target’s Air Balloon.');
    if (hasFx(fx, 'gambit')) res.notes.push('The user faints.');
    return finish(res, att, def, mv, fx, hp, maxHP, field);
  }

  function fixedDamage5(att, def, mv, fx, hp, attHP) {
    if (hasFx(fx, 'gambit')) return { dist: [[attHP, 1]], note: 'Damage equals the user’s HP.' };
    if (hasFx(fx, 'psywave')) {
      const vals = [];
      for (let r = 50; r <= 150; r++) vals.push(Math.max(1, floor(att.lv * r / 100)));
      return { dist: distFrom(vals) };
    }
    return fixedDamage(att, def, mv, fx, hp, attHP);
  }

  function immunity5(att, def, mv, fx, type, eff, dAb, field) {
    if (eff.mult === 0) return 'No effect (type)';
    const grounded = def.item === 'Iron Ball' || field.gravity;
    if (type === 'ground' && !grounded) {
      if (dAb === 'Levitate') return 'No effect (Levitate)';
      if (def.item === 'Air Balloon') return 'No effect (Air Balloon)';
    }
    if (dAb === 'Flash Fire' && type === 'fire') return 'No effect (Flash Fire)';
    if ((dAb === 'Water Absorb' || dAb === 'Dry Skin' || dAb === 'Storm Drain') && type === 'water') return `No effect (${dAb})`;
    if ((dAb === 'Volt Absorb' || dAb === 'Motor Drive' || dAb === 'Lightning Rod') && type === 'electric') return `No effect (${dAb})`;
    if (dAb === 'Sap Sipper' && type === 'grass') return 'No effect (Sap Sipper)';
    if (dAb === 'Soundproof' && hasFx(fx, 'sound')) return 'No effect (Soundproof)';
    if (dAb === 'Damp' && hasFx(fx, 'explode')) return 'Fails (Damp)';
    if (dAb === 'Sturdy' && hasFx(fx, 'ohko')) return 'Fails (Sturdy)';
    if (hasFx(fx, 'ohko') && def.lv > att.lv) return 'Fails (target has a higher level)';
    if (hasFx(fx, 'synchronoise') && !def.types.some(t => t && att.types.indexOf(t) >= 0)) return 'No effect (no type in common)';
    if (mv[0] === 'Dream Eater' && def.status !== 'slp') return 'Fails (the target is not asleep)';
    if (mv[0] === 'Sky Drop') {
      if (def.types.indexOf('flying') >= 0) return 'No effect (Flying type)';
      if (field.gravity) return 'Fails (Gravity)';
    }
    if (dAb === 'Wonder Guard' && eff.mult <= 1 && !hasFx(fx, 'struggle')) return 'No effect (Wonder Guard)';
    return '';
  }

  // The 16 damage rolls of one hit. power is the move's power after the doublings of calcMove5.
  function hitRolls5(att, def, mv, fx, type, power, crit, field, w, dAb, hp, maxHP, attHP, attMax, eff) {
    const ab = att.ability, item = normItem(att.item), dItem = normItem(def.item);
    const physical = mv[2] === 'physical', special = mv[2] === 'special';
    const hitsDef = physical || hasFx(fx, 'usedef');      // Psyshock, Psystrike and Secret Sword hit Defense

    // Base power
    const bpM = [];
    if (hasFx(fx, 'solar') && w && w !== 'sun') bpM.push(2048);
    if ((ab === 'Technician' && power <= 60) || (ab === 'Flare Boost' && att.status === 'brn' && special) ||
      (ab === 'Toxic Boost' && (att.status === 'psn' || att.status === 'tox') && physical)) bpM.push(6144);
    else if (ab === 'Analytic' && field.attackerFirst === false) bpM.push(5325);
    else if (ab === 'Sand Force' && w === 'sand' && (type === 'rock' || type === 'ground' || type === 'steel')) bpM.push(5325);
    else if ((ab === 'Reckless' && (hasFx(fx, 'recoil') || hasFx(fx, 'crash'))) || (ab === 'Iron Fist' && hasFx(fx, 'punch'))) bpM.push(4915);
    if (dAb === 'Heatproof' && type === 'fire') bpM.push(2048);
    else if (dAb === 'Dry Skin' && type === 'fire') bpM.push(5120);
    if (ab === 'Sheer Force' && hasFx(fx, 'sec')) bpM.push(5325);
    if (GEMS[item] && GEMS[item] === type) bpM.push(6144);
    else if ((item === 'Adamant Orb' && att.id === 483 && (type === 'dragon' || type === 'steel')) ||
      (item === 'Lustrous Orb' && att.id === 484 && (type === 'dragon' || type === 'water')) ||
      (item === 'Griseous Orb' && att.id === 487 && (type === 'dragon' || type === 'ghost')) ||
      (TYPE_ITEMS[item] && TYPE_ITEMS[item] === type)) bpM.push(4915);
    else if ((item === 'Muscle Band' && physical) || (item === 'Wise Glasses' && special)) bpM.push(4505);
    const bp = Math.max(1, pokeRound(power * chainMods(bpM) / 4096));

    // Attack: Foul Play uses the target's Attack and its stages
    const src = hasFx(fx, 'foulplay') ? def : att;
    let aSt = (src.boosts || [])[physical ? 0 : 2] || 0;
    if ((crit && aSt < 0) || dAb === 'Unaware') aSt = 0;
    let attack = applyStage(src.stats[physical ? 1 : 3], aSt);
    if (ab === 'Hustle' && physical) attack = pokeRound(attack * 3 / 2);
    const atM = [];
    if ((ab === 'Slow Start' && att.slowStart && physical) || (ab === 'Defeatist' && attHP * 2 <= attMax)) atM.push(2048);
    else if ((ab === 'Solar Power' && w === 'sun' && special) || (ab === 'Flower Gift' && w === 'sun' && physical)) atM.push(6144);
    else if ((ab === 'Guts' && att.status && physical) || (attHP * 3 <= attMax && ((ab === 'Overgrow' && type === 'grass') ||
      (ab === 'Blaze' && type === 'fire') || (ab === 'Torrent' && type === 'water') || (ab === 'Swarm' && type === 'bug')))) atM.push(6144);
    else if (ab === 'Flash Fire' && att.flashFire && type === 'fire') atM.push(6144);
    else if ((ab === 'Huge Power' || ab === 'Pure Power') && physical) atM.push(8192);
    if (dAb === 'Thick Fat' && (type === 'fire' || type === 'ice')) atM.push(2048);
    if ((item === 'Thick Club' && (att.id === 104 || att.id === 105) && physical) || (item === 'DeepSeaTooth' && att.id === 366 && special) ||
      (item === 'Light Ball' && att.id === 25)) atM.push(8192);
    else if (item === 'Soul Dew' && (att.id === 380 || att.id === 381) && special) atM.push(6144);
    else if ((item === 'Choice Band' && physical) || (item === 'Choice Specs' && special)) atM.push(6144);
    attack = Math.max(1, pokeRound(attack * chainMods(atM) / 4096));

    // Defense
    let dSt = (def.boosts || [])[hitsDef ? 1 : 3] || 0;
    if ((crit && dSt > 0) || ab === 'Unaware' || hasFx(fx, 'ignorestat')) dSt = 0;
    let defense = applyStage(def.stats[hitsDef ? 2 : 4], dSt);
    if (w === 'sand' && def.types.indexOf('rock') >= 0 && !hitsDef) defense = pokeRound(defense * 3 / 2);
    const dfM = [];
    if (dAb === 'Marvel Scale' && def.status && hitsDef) dfM.push(6144);
    else if (dAb === 'Flower Gift' && w === 'sun' && !hitsDef) dfM.push(6144);
    if ((dItem === 'DeepSeaScale' && def.id === 366 && !hitsDef) || (dItem === 'Metal Powder' && def.id === 132 && hitsDef)) dfM.push(8192);
    else if ((dItem === 'Soul Dew' && (def.id === 380 || def.id === 381) && !hitsDef) || (dItem === 'Eviolite' && def.nfe)) dfM.push(6144);
    defense = Math.max(1, pokeRound(defense * chainMods(dfM) / 4096));

    // Base damage and its modifiers
    let base = floor(floor(floor(2 * att.lv / 5 + 2) * bp * attack / defense) / 50) + 2;
    if (field.double && hasFx(fx, 'spread')) base = pokeRound(base * 3072 / 4096);
    if ((w === 'sun' && type === 'fire') || (w === 'rain' && type === 'water')) base = pokeRound(base * 6144 / 4096);
    else if ((w === 'sun' && type === 'water') || (w === 'rain' && type === 'fire')) base = pokeRound(base * 2048 / 4096);
    if (crit) base *= 2;
    const stab = type && att.types.indexOf(type) >= 0 && !hasFx(fx, 'struggle') && !hasFx(fx, 'beatup')
      ? (ab === 'Adaptability' ? 8192 : 6144) : 4096;
    const burn = att.status === 'brn' && physical && ab !== 'Guts';
    const fM = [];
    const screen = physical ? field.reflect : (special && field.lightScreen);
    if (screen && !crit && ab !== 'Infiltrator' && mv[0] !== 'Brick Break') fM.push(field.double ? 2703 : 2048);
    if (dAb === 'Multiscale' && hp === maxHP) fM.push(2048);
    if (ab === 'Tinted Lens' && eff.mult < 1) fM.push(8192);
    if (ab === 'Sniper' && crit) fM.push(6144);
    if ((dAb === 'Solid Rock' || dAb === 'Filter') && eff.mult > 1) fM.push(3072);
    if (item === 'Expert Belt' && eff.mult > 1) fM.push(4915);
    else if (item === 'Life Orb') fM.push(5324);
    const berry = RESIST_BERRY[dItem];
    if (berry && berry === type && (eff.mult > 1 || type === 'normal') && ab !== 'Unnerve') fM.push(2048);
    const fmod = chainMods(fM);
    const vals = [];
    for (let r = 85; r <= 100; r++) {
      let d = floor(base * r / 100);
      if (stab !== 4096) d = d * stab / 4096;
      d = floor(pokeRound(d) * eff.mult);
      if (burn) d = floor(d / 2);
      vals.push(pokeRound(Math.max(1, d * fmod / 4096)));
    }
    return distFrom(vals);
  }

  function accuracy5(att, def, mv, field, dAb, w, fx) {
    let acc = mv[4];
    if (att.ability === 'No Guard' || def.ability === 'No Guard') return { pct: 100, sure: true, why: 'No Guard' };
    if (hasFx(fx, 'ohko')) {
      if (def.lv > att.lv) return { pct: 0, sure: false };
      return { pct: Math.min(100, att.lv - def.lv + 30), sure: false };
    }
    if (hasFx(fx, 'thunder') && w === 'rain') return { pct: 100, sure: true, why: 'rain' };
    if (hasFx(fx, 'blizzard') && w === 'hail') return { pct: 100, sure: true, why: 'hail' };
    if (acc == null || acc === 0 || hasFx(fx, 'nomiss')) return { pct: 100, sure: true };
    if (mv[2] === 'status' && dAb === 'Wonder Skin' && acc > 50) acc = 50;
    if (w === 'sun' && hasFx(fx, 'thunder')) acc = 50;
    let a = (att.boosts || [])[5] || 0, e = (def.boosts || [])[6] || 0;
    if (dAb === 'Unaware') a = 0;
    if (att.ability === 'Unaware' || hasFx(fx, 'ignorestat') || (def.foresight && e > 0)) e = 0;
    const st = HIT_STAGE5[Math.max(0, Math.min(12, 6 + a - e))];
    const dItem = normItem(def.item), item = normItem(att.item);
    const mods = [];
    if (att.ability === 'Compound Eyes') mods.push(5325);
    if (att.ability === 'Victory Star') mods.push(4506);
    if (att.ability === 'Hustle' && mv[2] === 'physical') mods.push(3277);
    if ((w === 'sand' && dAb === 'Sand Veil') || (w === 'hail' && dAb === 'Snow Cloak')) mods.push(3277);
    if (dAb === 'Tangled Feet' && def.confused) mods.push(2048);
    if (dItem === 'BrightPowder' || dItem === 'Lax Incense') mods.push(3686);
    if (item === 'Wide Lens') mods.push(4505);
    if (item === 'Zoom Lens' && field.attackerFirst === false) mods.push(4915);
    let hit = floor(floor(acc * st[0] / st[1]) * chainMods(mods) / 4096);
    if (field.gravity) hit = floor(hit * 5 / 3);
    return { pct: Math.max(0, Math.min(100, hit)), sure: false };
  }

  // ---------------------------------------------------------------- Heartfelt Gold
  /* Heartfelt Gold is built on HG-Engine (BluRosie/hg-engine): Generation 9 rules with a few differences. Order, fractions
     of 4096 and rounding follow the engine's CalcBaseDamage, CalcDamageOverall, CalcAccuracy, CalcCritical and CalcSpeed, and
     were compared with the machine code of the ROM itself (tests/calc/rom9.json).
     field.terrain: electric, grassy, misty or psychic. field.weather also has snow, harshsun (Primal Groudon), heavyrain
     (Primal Kyogre) and winds (Mega Rayquaza). att / def also have form (the key of the form). */
  const names = s => s.split('|');
  // Mold Breaker, Teravolt, Turboblaze and Photon Geyser ignore these
  const IGNORABLE9 = names('Battle Armor|Sturdy|Damp|Limber|Sand Veil|Volt Absorb|Water Absorb|Oblivious|Insomnia|Immunity|Flash Fire|Shield Dust|' +
    'Own Tempo|Suction Cups|Wonder Guard|Levitate|Clear Body|Lightning Rod|Illuminate|Inner Focus|Magma Armor|Water Veil|Soundproof|Thick Fat|' +
    'Keen Eye|Hyper Cutter|Sticky Hold|Marvel Scale|Vital Spirit|White Smoke|Shell Armor|Tangled Feet|Motor Drive|Snow Cloak|Heatproof|Simple|' +
    'Dry Skin|Leaf Guard|Unaware|Filter|Storm Drain|Solid Rock|Flower Gift|Contrary|Friend Guard|Heavy Metal|Light Metal|Multiscale|Telepathy|' +
    'Overcoat|Big Pecks|Wonder Skin|Magic Bounce|Sap Sipper|Aroma Veil|Flower Veil|Fur Coat|Bulletproof|Sweet Veil|Grass Pelt|Aura Break|' +
    'Water Bubble|Disguise|Queenly Majesty|Fluffy|Dazzling|Mirror Armor|Punk Rock|Ice Scales|Ice Face|Pastel Veil|Thermal Exchange|' +
    'Purifying Salt|Well-Baked Body|Wind Rider|Guard Dog|Good as Gold|Vessel of Ruin|Sword of Ruin|Tablets of Ruin|Beads of Ruin|Armor Tail|' +
    "Earth Eater|Mind's Eye|Tera Shell|Eelevate");
  const TYPE_ITEMS9 = Object.assign({ 'Blank Plate': 'normal' }, TYPE_ITEMS);
  const gemType = item => { const m = /^(\w+) Gem$/.exec(item || ''); return m ? m[1].toLowerCase() : ''; };
  const SKINS = { Aerilate: 'flying', Pixilate: 'fairy', Galvanize: 'electric', Refrigerate: 'ice', Dragonize: 'dragon' };
  const KEEPS_TYPE = names('Hidden Power|Weather Ball|Natural Gift|Judgment|Techno Blast|Multi-Attack|Terrain Pulse');
  const TERRAIN_TYPE = { electric: 'electric', grassy: 'grass', misty: 'fairy', psychic: 'psychic' };
  const IGNORES_STAGES = names('Chip Away|Sacred Sword|Darkest Lariat');
  const HITS_DEFENSE = names('Psyshock|Psystrike|Secret Sword');
  const BREAKS_SCREENS = names('Brick Break|Psychic Fangs|Raging Bull');
  // Moves that hit only once with Parental Bond, besides those with a charging turn, one-hit KO and self-destructing moves
  const SINGLE_STRIKE = names('Fling|Uproar|Rollout|Ice Ball|Endeavor|Final Gambit|Counter|Mirror Coat|Metal Burst|Comeuppance|Bide|Beat Up|Dynamax Cannon|Genesis Supernova');
  const EXPLODES = names('Self-Destruct|Explosion|Mind Blown|Misty Explosion'), HALF_HP = names('Mind Blown|Steel Beam|Chloroblast');
  // Abilities that bring their weather or terrain
  const WEATHER_ABILITY9 = { 'Drizzle': 'rain', 'Drought': 'sun', 'Orichalcum Pulse': 'sun', 'Sand Stream': 'sand', 'Snow Warning': 'snow',
    'Desolate Land': 'harshsun', 'Primordial Sea': 'heavyrain', 'Delta Stream': 'winds' };
  const TERRAIN_ABILITY9 = { 'Electric Surge': 'electric', 'Hadron Engine': 'electric', 'Grassy Surge': 'grassy', 'Misty Surge': 'misty', 'Psychic Surge': 'psychic' };
  const BATTLE_ITEMS9 = BATTLE_ITEMS5.map(g => {
    const more = { 'Power': 'Punching Glove|Metronome', 'Plates': 'Pixie Plate|Blank Plate', 'Gems': 'Fairy Gem', 'Resist berries': 'Roseli Berry',
      'Defence & healing': 'Assault Vest|Heavy-Duty Boots|Safety Goggles|Ability Shield|Rowap Berry|Jaboca Berry|Weakness Policy',
      'Accuracy, crits & speed': 'Loaded Dice|Power Weight|Power Bracer|Power Belt|Power Lens|Power Band|Power Anklet',
      'Pok\u00e9mon-specific': 'Booster Energy|Rusted Sword|Rusted Shield|Wellspring Mask|Hearthflame Mask|Cornerstone Mask|Red Orb|Blue Orb|Jade Orb',
      'Other': 'Terrain Extender|Electric Seed|Grassy Seed|Misty Seed|Psychic Seed|Throat Spray|Mental Herb|White Herb|Power Herb|Red Card|Eject Button' }[g[0]];
    const gone = ['Bug Gem', 'Float Stone', 'Ring Target', 'Metronome'];
    return [g[0], g[1].filter(i => gone.indexOf(i) < 0).concat(more ? names(more) : [])];
  }).concat([['Drives & memories', Object.keys(DRIVE_TYPE).concat(names('Bug|Dark|Dragon|Electric|Fairy|Fighting|Fire|Flying|Ghost|Grass|Ground|Ice|Poison|Psychic|Rock|Steel|Water').map(t => t + ' Memory'))]]);
  // Plain form of the weather for everything that only asks for sun or rain
  const plainWeather = w => (w === 'harshsun' ? 'sun' : w === 'heavyrain' ? 'rain' : w === 'winds' ? '' : w || '');
  const highest9 = m => {                              // Protosynthesis and Quark Drive raise the highest stat, in this order on a tie
    const v = k => applyStage(m.stats[k], (m.boosts || [])[k - 1] || 0);
    return [1, 2, 3, 4, 5].reduce((best, k) => (v(k) > v(best) ? k : best), 1);
  };
  // sun: whether the plain sun shines, the extremely harsh one does nothing here
  const paradox9 = (m, sun, terrain) => ((m.ability === 'Protosynthesis' && (sun || m.item === 'Booster Energy')) ||
    (m.ability === 'Quark Drive' && (terrain === 'electric' || m.item === 'Booster Energy')) ? highest9(m) : 0);
  // The Booster Energy is used up at once if sun or terrain do not help
  const spent9 = (m, sun, terrain) => m.item === 'Booster Energy' && ((m.ability === 'Protosynthesis' && !sun) || (m.ability === 'Quark Drive' && terrain !== 'electric'));
  // A stage more for one stat, as Simple and Contrary make of it. k: 0 Attack, 1 Defense, 2 Sp. Atk, 3 Sp. Def
  const raised9 = (m, k) => [0, 1, 2, 3, 4, 5, 6].map(i => { const b = (m.boosts || [])[i] || 0; return i === k ? Math.max(-6, Math.min(6, b + (m.ability === 'Simple' ? 2 : m.ability === 'Contrary' ? -1 : 1))) : b; });
  // The Seed that fits the terrain is used up at once
  const SEEDS9 = { 'Electric Seed': ['electric', 1, 'Defense'], 'Grassy Seed': ['grassy', 1, 'Defense'], 'Misty Seed': ['misty', 3, 'Sp. Def'], 'Psychic Seed': ['psychic', 3, 'Sp. Def'] };
  const seeded9 = (m, terrain) => (SEEDS9[m.item] && SEEDS9[m.item][0] === terrain ? Object.assign({}, m, { item: '', seed: m.item, boosts: raised9(m, SEEDS9[m.item][1]) }) : m);
  const grounded9 = (m, ability, field) => m.item === 'Iron Ball' || !!field.gravity ||
    !(m.types.indexOf('flying') >= 0 || ability === 'Levitate' || ability === 'Eelevate' || m.item === 'Air Balloon');
  // Items of both sides as they count in this turn. Neutralizing Gas does nothing in this version
  function active9(a, b) {
    const on = (m, foe) => ((m.ability === 'Klutz' && EV_ITEMS.indexOf(m.item) < 0) || ((foe.ability === 'Unnerve' || foe.ability === 'As One') && / Berry$/.test(m.item || '')) ?
      Object.assign({}, m, { item: '', held: m.item }) : m);
    return [on(a, b), on(b, a)];
  }

  function speedOf9(m, field) {
    const w = plainWeather(field.weather), ab = m.ability, mods = [];
    const s = applyStage(m.stats[5], (m.boosts || [])[4] || 0);
    if ((ab === 'Swift Swim' && w === 'rain') || (ab === 'Chlorophyll' && w === 'sun') || (ab === 'Sand Rush' && w === 'sand') ||
      (ab === 'Slush Rush' && (w === 'hail' || w === 'snow')) || (ab === 'Surge Surfer' && field.terrain === 'electric') || (ab === 'Unburden' && m.unburden)) mods.push(8192);
    if (ab === 'Quick Feet' && isStatused(m)) mods.push(6144);
    if (ab === 'Slow Start' && m.slowStart) mods.push(2048);
    if (paradox9(m, field.weather === 'sun', field.terrain) === 5) mods.push(6144);
    if (m.item === 'Quick Powder' && m.id === 132) mods.push(8192);
    if (m.item === 'Choice Scarf' && ab !== 'Klutz') mods.push(6144);
    if (itemIs(m.item, SPEED_HALF_ITEMS) && !(ab === 'Klutz' && m.item === 'Iron Ball')) mods.push(2048);
    if (m.tailwind) mods.push(8192);
    let v = pokeRound(s * chainMods(mods) / 4096);
    if (m.status === 'par' && ab !== 'Quick Feet') v = (v * 2048 + 2048) >> 12;
    return Math.min(10000, v);
  }
  const TRIAGE9 = names('Absorb|Drain Punch|Draining Kiss|Dream Eater|Floral Healing|Giga Drain|Heal Order|Heal Pulse|Healing Wish|Horn Leech|Leech Life|Lunar Dance|' +
    'Mega Drain|Milk Drink|Moonlight|Morning Sun|Oblivion Wing|Parabolic Charge|Purify|Recover|Rest|Roost|Shore Up|Slack Off|Soft-Boiled|Strength Sap|Swallow|Synthesis|Wish');
  // Priority with everything that changes it
  function priority9(m, mv, field) {
    let p = mv[7] || 0;
    if (mv[0] === 'Grassy Glide' && field.terrain === 'grassy') p++;
    if (m.ability === 'Prankster' && mv[2] === 'status') p++;
    if (m.ability === 'Gale Wings' && mv[1] === 'flying' && (m.hp == null || m.hp === m.stats[0])) p++;
    if (m.ability === 'Triage' && TRIAGE9.indexOf(mv[0]) >= 0) p += 3;
    return p;
  }

  // CalcSpeed. Of two Pokémon with Lagging Tail, Full Incense or Stall the faster one moves last
  function order9(a, b, ma, mb, field) {
    [a, b] = active9(a, b);
    const pa = ma ? priority9(a, ma, field) : 0, pb = mb ? priority9(b, mb, field) : 0;
    if (pa !== pb) return pa > pb ? 1 : -1;
    const v = (m, foe) => { const s = speedOf(m, field, foe); return (field.trickRoom ? 10000 - s : s) % 8192; };
    const sa = v(a, b), sb = v(b, a);
    for (const late of [m => itemIs(m.item, ['Lagging Tail', 'Full Incense']), m => m.ability === 'Stall']) {
      const la = late(a), lb = late(b);
      if (la !== lb) return la ? -1 : 1;
      if (la) return sa === sb ? 0 : sa > sb ? -1 : 1;
    }
    return sa === sb ? 0 : sa > sb ? 1 : -1;
  }

  // Revelation Dance and Raging Bull stay Normal type: the engine only changes their type after it has already settled it
  function moveType9(att, mv, fx, w, terrain, grounded) {
    const n = mv[0], form = att.form || '';
    if (att.ability === 'Normalize') return 'normal';
    let t = mv[1];
    if (n === 'Hidden Power') t = hiddenPower(att.iv || [31, 31, 31, 31, 31, 31]).type;
    else if (n === 'Weather Ball') t = { sun: 'fire', rain: 'water', sand: 'rock', hail: 'ice', snow: 'ice' }[w] || 'normal';
    else if (n === 'Judgment') t = / Plate$/.test(att.item) ? TYPE_ITEMS9[att.item] : 'normal';
    else if (n === 'Techno Blast') t = DRIVE_TYPE[att.item] || 'normal';
    else if (n === 'Multi-Attack') t = / Memory$/.test(att.item) ? att.item.slice(0, -7).toLowerCase() : 'normal';
    else if (n === 'Terrain Pulse') t = terrain && grounded ? TERRAIN_TYPE[terrain] : 'normal';
    else if (n === 'Aura Wheel') t = form === 'hangry' ? 'dark' : 'electric';
    else if (n === 'Ivy Cudgel') t = { wellspring: 'water', hearthflame: 'fire', cornerstone: 'rock' }[form.split('-')[0]] || 'grass';
    if (t === 'normal' && SKINS[att.ability] && KEEPS_TYPE.indexOf(n) < 0) t = SKINS[att.ability];
    if (att.ability === 'Liquid Voice' && hasFx(fx, 'sound')) t = 'water';
    return t;
  }

  function typeEffect9(att, def, type, n, chart, wind, grounded) {
    let m = 1;
    if (n === 'Struggle') return m;
    const one = (atk, t) => {
      let x = n === 'Freeze-Dry' && t === 'water' ? 2 : chart.mult(atk, [t]);
      if (x === 0 && (def.item === 'Ring Target' || (t === 'ghost' && (att.ability === 'Scrappy' || att.ability === "Mind's Eye" || def.foresight)) ||
        (t === 'flying' && (grounded || n === 'Thousand Arrows')))) x = 1;
      return wind && t === 'flying' && x > 1 ? 1 : x;
    };
    uniqTypes(def.types).forEach(t => { m *= one(type, t); if (n === 'Flying Press') m *= one('flying', t); });
    return m;
  }

  function immunity9(c) {
    const { att, def, mv, fx, type, dAb, field, eff } = c, n = mv[0];
    if (hasFx(fx, 'undone')) return 'Does not work in this version of the game';
    if (eff === 0) return 'No effect (type)';
    if (c.w0 === 'harshsun' && type === 'water') return 'Fails (extremely harsh sunlight)';
    if (c.w0 === 'heavyrain' && type === 'fire') return 'Fails (heavy rain)';
    const prio = priority9(att, mv, field);            // the engine also stops moves with negative priority here
    if (prio && field.terrain === 'psychic' && c.defGrounded) return 'Fails (Psychic Terrain)';
    if (prio && ['Dazzling', 'Queenly Majesty', 'Armor Tail'].indexOf(dAb) >= 0) return `Fails (${dAb})`;
    if (type === 'ground' && !c.defGrounded && n !== 'Thousand Arrows') {
      if (dAb === 'Levitate' || dAb === 'Eelevate') return `No effect (${dAb})`;
      if (def.item === 'Air Balloon') return 'No effect (Air Balloon)';
    }
    const soaks = { 'Volt Absorb': 'electric', 'Motor Drive': 'electric', 'Lightning Rod': 'electric', 'Water Absorb': 'water', 'Dry Skin': 'water',
      'Storm Drain': 'water', 'Flash Fire': 'fire', 'Well-Baked Body': 'fire', 'Sap Sipper': 'grass', 'Earth Eater': 'ground' };
    if (soaks[dAb] && soaks[dAb] === type) return `No effect (${dAb})`;
    if ((dAb === 'Soundproof' && hasFx(fx, 'sound')) || (dAb === 'Bulletproof' && hasFx(fx, 'ball')) || (dAb === 'Wind Rider' && hasFx(fx, 'wind'))) return `No effect (${dAb})`;
    if (hasFx(fx, 'powder') && (def.types.indexOf('grass') >= 0 || def.item === 'Safety Goggles' || dAb === 'Overcoat')) return 'No effect (powder move)';
    if (dAb === 'Damp' && EXPLODES.indexOf(n) >= 0) return 'Fails (Damp)';
    if (hasFx(fx, 'ohko')) {
      if (dAb === 'Sturdy') return 'Fails (Sturdy)';
      if (def.lv > att.lv) return 'Fails (target has a higher level)';
      if (n === 'Sheer Cold' && def.types.indexOf('ice') >= 0) return 'No effect (Ice type)';
    }
    if (n === 'Dream Eater' && def.status !== 'slp') return 'Fails (the target is not asleep)';
    if (n === 'Steel Roller' && !field.terrain) return 'Fails (no terrain)';
    if (n === 'Poltergeist' && (!(def.held || def.item) || spent9(def, c.sun, field.terrain))) return 'Fails (the target holds no item)';
    if (dAb === 'Wonder Guard' && eff <= 1) return 'No effect (Wonder Guard)';
    return '';
  }

  // Knock Off is stronger against an item it can take
  const canKnockOff = m => {
    const i = m.held || m.item || '';                  // Klutz and Unnerve do not protect the item
    return !!i && !(/^Rusted /.test(i) && (m.id === 888 || m.id === 889)) && !(DRIVE_TYPE[i] && m.id === 649) && !(/^(Blue|Red) Orb$/.test(i) && (m.id === 382 || m.id === 383)) &&
      !(/^Griseous /.test(i) && m.id === 487) && !(/ Memory$/.test(i) && m.id === 773) && !(/ Mask$/.test(i) && m.id === 1017) && !(/ Plate$/.test(i) && m.id === 493) &&
      !(/ite( [XYZ])?$/.test(i) && m.ownStone) && !/^mega/.test(m.form || '') && !(i === 'Booster Energy' && /^(Protosynthesis|Quark Drive)$/.test(m.ability));
  };

  // Power before the modifiers, or null when it cannot be known
  function power9(c) {
    const { att, def, mv, field, terrain, hp, maxHP, attHP, attMax } = c, n = mv[0];
    const item = att.item || '', late = field.attackerFirst === false, first = field.attackerFirst === true;
    const hurt = floor(48 * attHP / attMax), bp = mv[3] || 0;
    const kg = (m, ab) => Math.round(weight5(m, ab) * 10);
    switch (n) {
      case 'Gyro Ball': return Math.max(1, Math.min(150, floor(25 * speedOf(def, field, att) / Math.max(1, speedOf(att, field, def))) + 1));
      case 'Electro Ball': return [40, 60, 80, 120, 150][Math.min(4, floor(speedOf(att, field, def) / Math.max(1, speedOf(def, field, att))))];
      case 'Low Kick': case 'Grass Knot': { const w = kg(def, c.dAb); return w <= 100 ? 20 : w <= 250 ? 40 : w <= 500 ? 60 : w <= 1000 ? 80 : w <= 2000 ? 100 : 120; }
      case 'Heavy Slam': case 'Heat Crash': return [40, 40, 60, 80, 100, 120][Math.min(5, floor(kg(att, att.ability) / Math.max(1, kg(def, c.dAb))))];
      case 'Eruption': case 'Water Spout': return Math.max(1, floor(150 * attHP / attMax));
      case 'Flail': case 'Reversal': return hurt >= 32 ? 20 : hurt >= 17 ? 40 : hurt >= 10 ? 80 : hurt >= 5 ? 100 : hurt >= 2 ? 150 : 200;
      case 'Wring Out': case 'Crush Grip': return Math.max(1, floor(pokeRound(12000 * floor(hp * 4096 / maxHP) / 4096) / 100));
      case 'Return': case 'Frustration': return 102;
      case 'Punishment': return Math.min(200, 60 + 20 * posBoosts(def));
      case 'Stored Power': case 'Power Trip': return 20 + 20 * posBoosts(att);
      case 'Hidden Power': return 60;
      case 'Spit Up': return 100;
      case 'Acrobatics': return item && !spent9(att, c.sun, terrain) && gemType(item) !== c.type ? bp : bp * 2;      // a Gem is used up before the hit
      case 'Hex': return def.status || def.ability === 'Comatose' ? bp * 2 : bp;
      case 'Payback': return late ? bp * 2 : bp;
      case 'Bolt Beak': case 'Fishious Rend': return first ? bp * 2 : bp;
      case 'Smelling Salts': return def.status === 'par' ? bp * 2 : bp;
      case 'Wake-Up Slap': return def.status === 'slp' || def.ability === 'Comatose' ? bp * 2 : bp;
      case 'Weather Ball': return c.w ? bp * 2 : bp;
      case 'Terrain Pulse': return terrain && c.attGrounded ? bp * 2 : bp;
      case 'Rising Voltage': return terrain === 'electric' && c.defGrounded ? 140 : bp;
      case 'Psyblade': return terrain === 'electric' ? 120 : bp;
      case 'Water Shuriken': return att.id === 658 && att.form === 'ash' ? 20 : bp;
      default: return bp;
    }
  }

  // Damage of one hit, one value for each of the 16 rolls (85 to 100%)
  function rolls9(c, power, crit, second) {
    const { att, def, mv, fx, type, w, w0, field, terrain, dAb, eff, hp, maxHP, attHP, attMax, contact } = c;
    const n = mv[0], ab = att.ability, item = att.item || '', dItem = def.item || '';
    const physical = mv[2] === 'physical', special = mv[2] === 'special', poisoned = m => m.status === 'psn' || m.status === 'tox';
    const fx1 = k => hasFx(fx, k), late = field.attackerFirst === false, anyone = a => ab === a || def.ability === a;

    // Power
    const p = [];
    if (field.helpingHand) p.push(6144);
    if (n === 'Facade' && att.status && att.status !== 'slp' && att.status !== 'frz') p.push(8192);
    if (n === 'Brine' && hp * 2 <= maxHP) p.push(8192);
    if (n === 'Knock Off' && canKnockOff(def) && !(RESIST_BERRY[dItem] === type && (eff > 1 || type === 'normal'))) p.push(6144);
    if (n === 'Venoshock' && poisoned(def)) p.push(8192);
    if (n === 'Grav Apple' && field.gravity) p.push(6144);
    if ((n === 'Expanding Force' && terrain === 'psychic') || (n === 'Misty Explosion' && terrain === 'misty')) p.push(6144);
    if ((n === 'Solar Beam' || n === 'Solar Blade') && ['rain', 'sand', 'hail', 'snow'].indexOf(w) >= 0) p.push(2048);
    if (terrain === 'grassy' && type === 'grass' && c.attGrounded) p.push(5325);
    if (terrain === 'grassy' && c.defGrounded && (n === 'Earthquake' || n === 'Magnitude' || n === 'Bulldoze')) p.push(2048);
    if (((terrain === 'electric' && type === 'electric') || (terrain === 'psychic' && type === 'psychic')) && c.attGrounded) p.push(5325);
    if (terrain === 'misty' && type === 'dragon' && c.defGrounded) p.push(2048);
    if ((type === 'dark' && anyone('Dark Aura')) || (type === 'fairy' && anyone('Fairy Aura'))) p.push(anyone('Aura Break') ? 3072 : 5448);
    if (ab === 'Rivalry' && att.gender && def.gender) p.push(att.gender === def.gender ? 5120 : 3072);
    if ((SKINS[ab] && mv[1] === 'normal' && SKINS[ab] === type && KEEPS_TYPE.indexOf(n) < 0) || (ab === 'Normalize' && type === 'normal' && KEEPS_TYPE.indexOf(n) < 0)) p.push(4915);
    if ((ab === 'Iron Fist' && fx1('punch')) || (ab === 'Reckless' && (fx1('recoil') || fx1('crash') || n === 'Chloroblast'))) p.push(4915);
    if ((ab === 'Sheer Force' && fx1('sec')) || (ab === 'Sand Force' && w === 'sand' && ['rock', 'ground', 'steel'].indexOf(type) >= 0) ||
      (ab === 'Analytic' && late) || (ab === 'Tough Claws' && contact) || (ab === 'Punk Rock' && fx1('sound'))) p.push(5325);
    if ((ab === 'Technician' && power <= 60) || (ab === 'Flare Boost' && att.status === 'brn' && special) || (ab === 'Toxic Boost' && poisoned(att) && physical) ||
      (ab === 'Strong Jaw' && fx1('bite')) || (ab === 'Mega Launcher' && fx1('pulse')) || (ab === 'Sharpness' && fx1('slicing')) || (ab === 'Steely Spirit' && type === 'steel')) p.push(6144);
    if (dAb === 'Dry Skin' && type === 'fire') p.push(5120);
    if ((item === 'Muscle Band' && physical) || (item === 'Wise Glasses' && special)) p.push(4505);
    if (item === 'Punching Glove' && fx1('punch')) p.push(4506);
    if (TYPE_ITEMS9[item] === type) p.push(4915);
    if ((/^Adamant (Orb|Crystal)$/.test(item) && att.id === 483 && (type === 'dragon' || type === 'steel')) ||
      (/^Lustrous (Orb|Globe)$/.test(item) && att.id === 484 && (type === 'dragon' || type === 'water')) ||
      (/^Griseous (Orb|Core)$/.test(item) && att.id === 487 && (type === 'dragon' || type === 'ghost')) ||
      (item === 'Soul Dew' && (att.id === 380 || att.id === 381) && (type === 'dragon' || type === 'psychic'))) p.push(4915);
    if (gemType(item) === type && n !== 'Struggle') p.push(5325);
    const bp = Math.max(1, pokeRound(power * chainMods(p) / 4096));

    // Attack
    const src = n === 'Foul Play' ? def : att, aK = n === 'Body Press' ? 2 : physical ? 1 : 3;
    let aSt = (src.boosts || [])[aK - 1] || 0;
    if ((crit && aSt < 0) || dAb === 'Unaware') aSt = 0;
    let attack = applyStage(src.stats[aK], aSt);
    if (ab === 'Hustle' && physical) attack = pokeRound(attack * 6144 / 4096);
    const a = [], low = attHP * 3 <= attMax, best = paradox9(att, c.sun, terrain);
    if ((ab === 'Slow Start' && att.slowStart && physical) || (ab === 'Defeatist' && attHP * 2 <= attMax)) a.push(2048);
    if ((ab === 'Solar Power' && w === 'sun' && special) || (ab === 'Flower Gift' && w === 'sun' && physical) || (ab === 'Guts' && isStatused(att) && physical) ||
      (low && { Overgrow: 'grass', Blaze: 'fire', Torrent: 'water', Swarm: 'bug' }[ab] === type) || (ab === 'Flash Fire' && att.flashFire && type === 'fire') ||
      (ab === 'Gorilla Tactics' && physical) || ({ Steelworker: 'steel', "Dragon's Maw": 'dragon', 'Rocky Payload': 'rock', 'Fire Mane': 'fire' }[ab] === type)) a.push(6144);
    if ((ab === 'Orichalcum Pulse' && w === 'sun' && physical) || (ab === 'Hadron Engine' && terrain === 'electric' && special)) a.push(5461);
    if (((ab === 'Huge Power' || ab === 'Pure Power') && physical) || (ab === 'Water Bubble' && type === 'water')) a.push(8192);
    if ((ab === 'Transistor' && type === 'electric') || (best === 1 && physical) || (best === 3 && special)) a.push(5325);
    if ((dAb === 'Heatproof' && type === 'fire') || (dAb === 'Thick Fat' && (type === 'fire' || type === 'ice')) || (dAb === 'Water Bubble' && type === 'fire') || (dAb === 'Purifying Salt' && type === 'ghost')) a.push(2048);
    if ((item === 'Choice Band' && physical) || (item === 'Choice Specs' && special)) a.push(6144);
    if ((item === 'Thick Club' && (att.id === 104 || att.id === 105) && physical) || (item === 'Deep Sea Tooth' && att.id === 366 && special) || (item === 'Light Ball' && att.id === 25)) a.push(8192);
    attack = Math.max(1, pokeRound(attack * chainMods(a) / 4096));

    // Defense. Psyshock, Psystrike and Secret Sword use it too
    const hitsDef = physical || HITS_DEFENSE.indexOf(n) >= 0;
    let dSt = (def.boosts || [])[hitsDef ? 1 : 3] || 0;
    if ((crit && dSt > 0) || ab === 'Unaware' || IGNORES_STAGES.indexOf(n) >= 0) dSt = 0;
    let defense = applyStage(def.stats[hitsDef ? 2 : 4], dSt);
    if ((w === 'sand' && def.types.indexOf('rock') >= 0 && !hitsDef) || (w === 'snow' && def.types.indexOf('ice') >= 0 && hitsDef)) defense = pokeRound(defense * 6144 / 4096);
    const d = [], dBest = paradox9(def, c.sun, terrain);
    if ((dAb === 'Flower Gift' && w === 'sun' && !hitsDef) || (dAb === 'Marvel Scale' && isStatused(def) && hitsDef) || (dAb === 'Grass Pelt' && terrain === 'grassy' && hitsDef)) d.push(6144);
    if (dAb === 'Fur Coat' && hitsDef) d.push(8192);
    if ((dBest === 2 && hitsDef) || (dBest === 4 && !hitsDef)) d.push(5325);
    if ((dItem === 'Eviolite' && def.nfe) || (dItem === 'Assault Vest' && !hitsDef)) d.push(6144);
    if ((dItem === 'Deep Sea Scale' && def.id === 366 && !hitsDef) || (dItem === 'Metal Powder' && def.id === 132 && hitsDef)) d.push(8192);
    defense = Math.max(1, pokeRound(defense * chainMods(d) / 4096));

    // Ruin abilities. The engine always asks for the ability of the target, so Tablets and Vessel of Ruin weaken the moves of
    // their own holder and not the moves that hit it
    const ruin = name => anyone(name) && def.ability !== name;
    if (ruin(physical ? 'Tablets of Ruin' : 'Vessel of Ruin')) attack = Math.max(1, pokeRound(attack * 3072 / 4096));
    if (ruin(hitsDef ? 'Sword of Ruin' : 'Beads of Ruin')) defense = Math.max(1, pokeRound(defense * 3072 / 4096));

    // Base damage and what follows it
    let base = floor(floor(floor(2 * att.lv / 5 + 2) * bp * attack / defense) / 50) + 2;
    if (field.double && (fx1('spread') || (n === 'Expanding Force' && terrain === 'psychic' && c.attGrounded))) base = pokeRound(base * 3072 / 4096);
    if (second) base = pokeRound(base * 1024 / 4096);
    if ((w === 'sun' && (type === 'fire' || n === 'Hydro Steam')) || (w === 'rain' && type === 'water')) base = pokeRound(base * 6144 / 4096);
    else if ((w === 'sun' && type === 'water') || (w === 'rain' && type === 'fire')) base = pokeRound(base * 2048 / 4096);
    if (crit) base = floor(base * 3 / 2);
    const f = [];
    const screen = (physical ? field.reflect : field.lightScreen) || field.auroraVeil;
    if ((n === 'Collision Course' || n === 'Electro Drift') && eff > 1) f.push(5461);
    if (screen && !crit && ab !== 'Infiltrator' && BREAKS_SCREENS.indexOf(n) < 0) f.push(field.double ? 2732 : 2048);
    if ((ab === 'Tinted Lens' && eff < 1) || (ab === 'Neuroforce' && eff > 1)) f.push(5120);
    if (['Solid Rock', 'Filter', 'Prism Armor'].indexOf(dAb) >= 0 && eff > 1) f.push(3072);
    if (ab === 'Sniper' && crit) f.push(6144);
    if (dAb === 'Fluffy' && contact) f.push(2048);
    if (dAb === 'Fluffy' && type === 'fire') f.push(8192);
    if (((dAb === 'Multiscale' || dAb === 'Shadow Shield') && hp === maxHP) || (dAb === 'Punk Rock' && fx1('sound')) || (dAb === 'Ice Scales' && special)) f.push(2048);
    if (item === 'Expert Belt' && eff > 1) f.push(4915);
    if (RESIST_BERRY[dItem] && RESIST_BERRY[dItem] === type && (eff > 1 || type === 'normal')) f.push(2048);
    if (item === 'Life Orb') f.push(5324);
    const last = chainMods(f), stab = att.types.indexOf(type) >= 0 ? (ab === 'Adaptability' ? 8192 : 6144) : ab === 'Protean' || ab === 'Libero' ? 6144 : 4096;
    const burn = att.status === 'brn' && physical && ab !== 'Guts' && n !== 'Facade';
    const out = [];
    for (let r = 85; r <= 100; r++) {
      let v = floor(pokeRound(floor(base * r / 100) * stab / 4096) * eff);
      if (burn) v = pokeRound(v / 2);
      out.push(Math.max(1, pokeRound(v * last / 4096)));
    }
    return out;
  }

  function crit9(att, def, mv, fx, dAb) {
    if (dAb === 'Battle Armor' || dAb === 'Shell Armor') return 0;
    if (hasFx(fx, 'alwayscrit') || (att.ability === 'Merciless' && (def.status === 'psn' || def.status === 'tox'))) return 1;
    const st = (att.focusEnergy ? 2 : 0) + (att.item === 'Scope Lens' || att.item === 'Razor Claw' ? 1 : 0) + (hasFx(fx, 'crit') ? 1 : 0) +
      (att.ability === 'Super Luck' ? 1 : 0) + ((att.item === 'Lucky Punch' && att.id === 113) || (att.item === 'Leek' && (att.id === 83 || att.id === 865)) ? 2 : 0);
    return 1 / [24, 8, 2, 1, 1][Math.min(4, st)];
  }

  function accuracy9(att, def, mv, field, dAb, w, fx) {
    const n = mv[0], sure = why => ({ pct: 100, sure: true, why: why });
    if (att.ability === 'No Guard' || def.ability === 'No Guard') return sure('No Guard');
    if (hasFx(fx, 'ohko')) {
      if (def.lv > att.lv) return { pct: 0, sure: false };
      return { pct: Math.min(100, (n === 'Sheer Cold' && att.types.indexOf('ice') < 0 ? 20 : mv[4] || 30) + att.lv - def.lv), sure: false };
    }
    const storm = n === 'Thunder' || n === 'Hurricane';
    if (w === 'rain' && (storm || /^(Bleakwind|Wildbolt|Sandsear) Storm$/.test(n))) return sure('rain');
    if ((w === 'hail' || w === 'snow') && n === 'Blizzard') return sure(w);
    if (n === 'Toxic' && att.types.indexOf('poison') >= 0) return sure('Poison type');
    let acc = mv[4];
    if (!acc || hasFx(fx, 'nomiss')) return sure();
    if (mv[2] === 'status' && dAb === 'Wonder Skin' && acc > 50) acc = 50;
    if (w === 'sun' && storm) acc = 50;
    const m = [];
    if (field.gravity) m.push(6840);
    if (dAb === 'Tangled Feet' && def.confused) m.push(2048);
    if (att.ability === 'Hustle' && mv[2] === 'physical') m.push(3277);
    if ((w === 'sand' && dAb === 'Sand Veil') || ((w === 'hail' || w === 'snow') && dAb === 'Snow Cloak')) m.push(3277);
    if (att.ability === 'Compound Eyes') m.push(5325);
    if (att.ability === 'Victory Star') m.push(4506);
    if (def.item === 'Bright Powder' || def.item === 'Lax Incense') m.push(3686);
    if (att.item === 'Wide Lens') m.push(4505, 4505);    // the engine counts it twice
    if (att.item === 'Zoom Lens' && field.attackerFirst === false) m.push(4915);
    let hit = pokeRound(acc * chainMods(m) / 4096);
    let a = (att.boosts || [])[5] || 0, e = (def.boosts || [])[6] || 0;
    if (dAb === 'Unaware') a = 0;
    if (['Illuminate', 'Keen Eye', "Mind's Eye"].indexOf(att.ability) >= 0 || att.ability === 'Unaware' || IGNORES_STAGES.indexOf(n) >= 0 || (def.foresight && e > 0)) e = 0;
    const st = HIT_STAGE5[Math.max(0, Math.min(12, 6 + a - e))];
    hit = floor(hit * st[0] / st[1]);
    return { pct: Math.max(0, Math.min(100, hit)), sure: false };
  }

  function fixed9(att, def, mv, fx, hp, maxHP, attHP) {
    const n = mv[0], sure = (v, note) => ({ dist: [[v, 1]], note: note });
    if (n === 'Super Fang' || n === "Nature's Madness" || n === 'Ruination') return sure(Math.max(1, floor(hp / 2)));
    if (n === 'Dragon Rage') return sure(40);
    if (n === 'Sonic Boom') return sure(20);
    if (n === 'Seismic Toss' || n === 'Night Shade') return sure(att.lv);
    if (n === 'Endeavor') return sure(Math.max(0, hp - attHP), 'Cuts the target down to the user’s HP.');
    if (n === 'Final Gambit') return sure(attHP, 'Damage equals the user’s HP. The user faints.');
    if (hasFx(fx, 'ohko')) return sure(hp, 'One-hit KO if it hits.');
    if (['Counter', 'Mirror Coat', 'Metal Burst', 'Comeuppance', 'Bide'].indexOf(n) >= 0) return sure(0, 'Damage depends on the damage the user takes.');
    return null;
  }

  // Things a player has to know that the calculator does not count
  const NOTES9 = {
    'Rollout': 'Power for the first use; it grows each turn.', 'Ice Ball': 'Power for the first use; it grows each turn.', 'Fury Cutter': 'Power for the first use; it grows each turn.',
    'Spit Up': 'Power with one Stockpile (×2 or ×3 with more).', 'Pursuit': 'Power doubles if the target switches out.', 'Payback': 'Power doubles if the user moves after the target.',
    'Bolt Beak': 'Power doubles if the user moves before the target.', 'Fishious Rend': 'Power doubles if the user moves before the target.',
    'Acrobatics': 'Power doubles if the user holds no item.', 'Retaliate': 'Power doubles if a Pokémon on the user’s side fainted the turn before.',
    'Lash Out': 'Power doubles if the user’s stats were lowered this turn.', 'Temper Flare': 'Power doubles if the user’s last move failed.', 'Stomping Tantrum': 'Power doubles if the user’s last move failed.',
    'Return': 'Power at full friendship.', 'Frustration': 'Power at the lowest friendship.', 'Beat Up': 'Damage depends on the whole party.', 'Fling': 'Power depends on the held item.',
    'Natural Gift': 'Power and type depend on the held Berry.', 'Fake Out': 'Works only on the first turn.', 'First Impression': 'Works only on the first turn.',
    'Sucker Punch': 'Fails unless the target attacks.', 'Thunderclap': 'Fails unless the target attacks.', 'Focus Punch': 'Fails if the user is hit first.',
    'Last Resort': 'Works only after all other moves were used.', 'Belch': 'Works only after the user ate a Berry.',
    'Revelation Dance': 'Always Normal type in this version.', 'Raging Bull': 'Always Normal type in this version.', 'Dragon Energy': 'Keeps its full power at low HP in this version.',
    'Meteor Beam': 'The Sp. Atk it raises before the hit is counted.', 'Electro Shot': 'The Sp. Atk it raises before the hit is counted.'
  };

  function calcMove9(att, def, mv, field, chart) {
    const fx = fxOf(mv), n = mv[0];
    const res = { name: n, type: mv[1], cat: mv[2], bp: mv[3], status: false, immune: '', eff: 1, notes: [], fx: fx };
    const notes = res.notes;
    [att, def] = active9(att, def);
    const sky = plainWeather(weatherOn(field, att, def));   // Castform does not change in snow
    att = forecast(att, sky); def = forecast(def, sky);
    att = seeded9(att, field.terrain); def = seeded9(def, field.terrain);
    if (n === 'Meteor Beam' || n === 'Electro Shot') att = Object.assign({}, att, { boosts: raised9(att, 2) });
    const mold = MOLD.indexOf(att.ability) >= 0 || n === 'Photon Geyser';
    const dAb = mold && IGNORABLE9.indexOf(def.ability) >= 0 && def.item !== 'Ability Shield' ? '' : def.ability;
    const w0 = att.ability === 'Mega Sol' ? 'sun' : weatherOn(field, att, def), w = plainWeather(w0), terrain = field.terrain || '';
    const maxHP = def.stats[0], hp = Math.max(1, Math.min(def.hp == null ? maxHP : def.hp, maxHP));
    const attMax = att.stats[0], attHP = Math.max(1, Math.min(att.hp == null ? attMax : att.hp, attMax));
    const attGrounded = grounded9(att, att.ability, field), defGrounded = grounded9(def, dAb, field);
    res.acc = accuracy9(att, def, mv, field, dAb, w, fx);
    res.crit = crit9(att, def, mv, fx, dAb);
    res.prio = priority9(att, mv, field);
    if (mv[2] === 'status') {
      res.status = true;
      if (hasFx(fx, 'undone')) notes.push('Does not work in this version of the game.');
      return res;
    }
    const type = moveType9(att, mv, fx, w, terrain, attGrounded);
    res.type = type;
    const twice = att.ability === 'Parental Bond' && !fx.some(k => /^(charge|selfko|ohko|multi|hit\d+)$/.test(k)) && SINGLE_STRIKE.indexOf(n) < 0 &&
      !(field.double && hasFx(fx, 'spread'));
    const fixed = fixed9(att, def, mv, fx, hp, maxHP, attHP);
    const eff = typeEffect9(att, def, type, n, chart, w0 === 'winds', defGrounded);
    res.eff = eff;
    const contact = hasFx(fx, 'contact') && att.ability !== 'Long Reach' && att.item !== 'Protective Pads' && def.item !== 'Protective Pads' &&
      !(att.item === 'Punching Glove' && hasFx(fx, 'punch'));
    const c = { att: att, def: def, mv: mv, fx: fx, type: type, w: w, w0: w0, field: field, terrain: terrain, dAb: dAb, eff: eff, hp: hp, maxHP: maxHP, attHP: attHP, attMax: attMax,
      attGrounded: attGrounded, defGrounded: defGrounded, contact: contact, sun: weatherOn(field, att, def) === 'sun' };
    res.immune = immunity9(c);
    if (res.immune) return res;
    res.sturdy = dAb === 'Sturdy';
    const counted = (n === 'Payback' && field.attackerFirst === false) || ((n === 'Bolt Beak' || n === 'Fishious Rend') && field.attackerFirst === true) || (n === 'Acrobatics' && (!att.item || spent9(att, c.sun, terrain) || gemType(att.item) === type));
    if (NOTES9[n] && !counted) notes.push(NOTES9[n]);
    if ((att.ability === 'Protean' || att.ability === 'Libero') && att.types.indexOf(type) < 0) notes.push(`${att.ability} gives the user the type of its first move after it comes in, and only of that one.`);
    const seedNote = (m, who) => notes.push(`${who} has used its ${m.seed} in this terrain. The change of its ${SEEDS9[m.seed][2]} is counted.`);
    if (def.seed && !fixed && (SEEDS9[def.seed][1] === 1) === (mv[2] === 'physical' || HITS_DEFENSE.indexOf(n) >= 0)) seedNote(def, 'The target');
    if (att.seed && ((n === 'Body Press' && SEEDS9[att.seed][1] === 1) || n === 'Stored Power' || n === 'Power Trip')) seedNote(att, 'The user');
    if (fixed) {
      res.crit = 0; res.fixed = true; res.bp = null;
      if (twice) {                                       // both hits do the full damage
        const v = fixed.dist[0][0], left = hp - v;
        fixed.dist = [[v + (/^(Super Fang|Ruination)$|Madness$/.test(n) ? (left > 0 ? Math.max(1, floor(left / 2)) : 0) : v), 1]];
        res.hitText = '2 hits (Parental Bond)';
      }
      res.dist = res.critDist = fixed.dist;
      if (fixed.note) notes.push(fixed.note);
      return finish9(res, c);
    }

    // Power, or a list of powers with their chances
    const list = n === 'Magnitude' ? [[10, 0.05], [30, 0.1], [50, 0.2], [70, 0.3], [90, 0.2], [110, 0.1], [150, 0.05]] : n === 'Present' ? [[40, 102 / 256], [80, 76 / 256], [120, 26 / 256]] : null;
    const bp = list ? null : power9(c);
    if (!list && !bp) { res.unknown = true; return res; }
    res.bp = bp;

    // Number of hits
    const dice = att.item === 'Loaded Dice', skill = att.ability === 'Skill Link';
    let hits = [[1, 1]];
    if (hasFx(fx, 'multi')) {
      hits = skill ? [[5, 1]] : n === 'Water Shuriken' && att.id === 658 && att.form === 'ash' ? [[3, 1]] : dice ? [[4, 0.5], [5, 0.5]] : [[2, 0.35], [3, 0.35], [4, 0.15], [5, 0.15]];
      res.hitText = hits.length > 1 ? hits[0][0] + '–5 hits' : hits[0][0] + ' hits';
    } else if (hasFx(fx, 'hit2')) hits = [[2, 1]];
    else if (hasFx(fx, 'hit3')) hits = [[3, 1]];
    else if (hasFx(fx, 'hit10')) {                     // every hit has to land, Loaded Dice: 4 to 10 hits without further checks
      const p = res.acc.pct / 100;
      hits = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(k => [k, dice ? (k >= 4 ? 1 / 7 : 0) : res.acc.sure ? (k === 10 ? 1 : 0) : k < 10 ? Math.pow(p, k - 1) * (1 - p) : Math.pow(p, 9)]).filter(h => h[1]);
      res.hitText = hits.length > 1 ? hits[0][0] + '–10 hits' : '10 hits';
    }
    const grows = { 'Triple Kick': [10, 20, 30], 'Triple Axel': [20, 40, 60] }[n];
    if (grows) res.hitText = `3 hits (${grows.join(', ')} power)`;
    else if (!res.hitText && hits[0][0] > 1) res.hitText = hits[0][0] + ' hits';
    const bond = twice;
    if (bond) { res.hitText = '2 hits (Parental Bond, the second with a quarter of the damage)'; hits = [[2, 1]]; }
    res.hits = hits;

    const one = (power, crit, second) => distFrom(rolls9(c, power, crit, second));
    const use = crit => {
      if (grows) return grows.map(p => one(p, crit)).reduce((x, y) => conv(x, y));
      if (list) return mix(list.map(b => [bond ? conv(one(b[0], crit), one(b[0], crit, true)) : one(b[0], crit), b[1]]).concat(n === 'Present' ? [[[[0, 1]], 52 / 256]] : []));
      const single = one(bp, crit);
      if (bond) return conv(single, one(bp, crit, true));
      const parts = [];
      let sum = single;
      for (let k = 1; k <= hits[hits.length - 1][0]; k++) {
        if (k > 1) sum = conv(sum, single);
        hits.forEach(h => { if (h[0] === k) parts.push([sum, h[1]]); });
      }
      return mix(parts);
    };
    const always = res.crit >= 1;
    res.dist = use(always);
    res.critDist = always ? res.dist : use(true);
    if (always) { res.crit = 0; notes.push('Always a critical hit.'); }

    if (dAb === 'Disguise') notes.push('Disguise takes the first hit. These numbers are for the hits after that.');
    if (dAb === 'Ice Face' && mv[2] === 'physical') notes.push('Ice Face takes the first physical hit. These numbers are for the hits after that.');
    if ((dAb === 'Multiscale' || dAb === 'Shadow Shield') && hp === maxHP) notes.push(`${dAb} halves the damage while the target has full HP.`);
    if (att.ability === 'Stakeout') notes.push('Stakeout doubles the power against a target that just switched in.');
    if (att.ability === 'Sheer Force' && hasFx(fx, 'sec')) notes.push('Sheer Force: no added effect, ×1.3 power' + (att.item === 'Life Orb' ? ' and no Life Orb recoil.' : '.'));
    if (att.ability === 'Rivalry' && !(att.gender && def.gender)) notes.push('Rivalry: ×1.25 against the same gender, ×0.75 against the other, not counted.');
    if (gemType(att.item) === type && n !== 'Struggle') notes.push(`The ${att.item} is used up after the first hit.`);
    if (RESIST_BERRY[def.item] === type && (eff > 1 || type === 'normal')) notes.push(`The ${def.item} halves the damage once.`);
    if (def.item === 'Air Balloon' && type !== 'ground') notes.push('The hit pops the target’s Air Balloon.');
    return finish9(res, c);
  }

  function finish9(res, c) {
    const fx = c.fx, notes = res.notes, has = k => hasFx(fx, k);
    res.min = dMin(res.dist); res.max = dMax(res.dist);
    res.critMin = dMin(res.critDist); res.critMax = dMax(res.critDist);
    res.maxHP = c.maxHP; res.hp = c.hp;
    res.ko = koChance(res, c.def, c.hp, c.maxHP);
    if (has('charge') && !(/^Solar /.test(res.name) && c.w === 'sun') && !(res.name === 'Electro Shot' && c.w === 'rain')) notes.push('Takes two turns (charges first).');
    if (/^Solar /.test(res.name) && c.w && c.w !== 'sun') notes.push('Power is halved in rain, sandstorm, hail and snow.');
    if (has('selfko')) notes.push('The user faints.');
    if (has('recoil') && c.att.ability !== 'Rock Head' && c.att.ability !== 'Magic Guard') notes.push('The user takes recoil damage.');
    if (has('crash')) notes.push('The user gets hurt if it misses.');
    if (HALF_HP.indexOf(res.name) >= 0) notes.push('The user loses half of its HP.');
    if (has('drain')) notes.push('Heals the user with a part of the damage.');
    if (res.name === 'Future Sight' || res.name === 'Doom Desire') notes.push('Hits two turns later.');
    if (res.name === 'False Swipe' || res.name === 'Hold Back') notes.push('Always leaves the target with at least 1 HP.');
    return res;
  }

  root.RPCalc = {
    STAT_KEYS: STAT_KEYS, NATURES: NATURES, NATURE: NATURE, BATTLE_ITEMS: BATTLE_ITEMS, BATTLE_ITEMS5: BATTLE_ITEMS5, BATTLE_ITEMS3: BATTLE_ITEMS3, BATTLE_ITEMS2: BATTLE_ITEMS2, TYPE_ITEMS2: TYPE_ITEMS2, calcStatsGB: calcStatsGB, TYPE_ITEMS: TYPE_ITEMS, GEMS: GEMS,
    FORM_KG: FORM_KG, RESIST_BERRY: RESIST_BERRY, WEATHER_ABILITY: WEATHER_ABILITY, WEATHER_ABILITY9: WEATHER_ABILITY9, TERRAIN_ABILITY9: TERRAIN_ABILITY9,
    BATTLE_ITEMS9: BATTLE_ITEMS9,
    calcStats: calcStats, makeChart: makeChart, hiddenPower: hiddenPower, speedOf: speedOf, order: order,
    calcMove: calcMove, applyStage: applyStage, weightPower: weightPower
  };
})(typeof window !== 'undefined' ? window : globalThis);
