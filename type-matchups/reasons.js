"use strict";
// One memory hook for every matchup that isn't neutral: REASONS[attack][defender].
const REASONS = {
  Normal: {
    Rock: "Punching a boulder mostly hurts your hand.",
    Steel: "A plain tackle bounces off metal armour.",
    Ghost: "You can't hit a ghost. Your fist goes right through."
  },
  Fire: {
    Grass: "Plants burn.",
    Ice: "Fire melts ice.",
    Bug: "Moths fly into the flame and burn up.",
    Steel: "A forge melts metal.",
    Fire: "You can't burn something that's already on fire.",
    Water: "Water puts the fire out.",
    Rock: "Stone doesn't burn. People build fireplaces from it.",
    Dragon: "Dragons breathe fire, so they're used to the heat."
  },
  Water: {
    Fire: "Water puts fires out.",
    Ground: "Rain turns soil to mud and washes it away.",
    Rock: "Rivers carve canyons through rock.",
    Water: "Pouring water into a lake changes nothing.",
    Grass: "Plants drink the water and grow.",
    Dragon: "Sea dragons live in the water."
  },
  Electric: {
    Water: "Never use a hair dryer in the bath.",
    Flying: "Lightning strikes whatever is up in the sky.",
    Electric: "A full battery can't take more charge.",
    Grass: "Wood is a poor conductor.",
    Dragon: "Dragons fly through thunderstorms unharmed.",
    Ground: "The earth grounds the current, so nothing happens."
  },
  Grass: {
    Water: "Roots soak up all the water.",
    Ground: "Roots dig into the soil and drain it.",
    Rock: "Roots grow into cracks and split the stone.",
    Fire: "Leaves burn before they reach the fire.",
    Grass: "One more plant in the meadow bothers nobody.",
    Poison: "Weed killer wins against plants.",
    Flying: "Birds fly above the plants and peck at the seeds.",
    Bug: "Caterpillars eat leaves for breakfast.",
    Dragon: "A dragon tramples the garden without noticing.",
    Steel: "A lawnmower blade doesn't fear grass."
  },
  Ice: {
    Grass: "Frost kills the plants in your garden.",
    Ground: "Permafrost freezes the soil solid.",
    Flying: "Planes with frozen wings crash.",
    Dragon: "Dragons are lizards, and lizards hate the cold.",
    Fire: "The ice melts before it arrives.",
    Water: "An ice cube in the sea just melts.",
    Ice: "You can't freeze what is already frozen.",
    Steel: "A steel freezer doesn't mind the cold."
  },
  Fighting: {
    Normal: "A trained fighter beats an ordinary person.",
    Ice: "One karate chop shatters a block of ice.",
    Rock: "Martial artists break bricks with their hands.",
    Dark: "The honest hero beats the street thug.",
    Steel: "Strong fists dent metal.",
    Poison: "Punch something toxic and you poison your own fist.",
    Flying: "You can't punch a bird that's out of reach.",
    Psychic: "A mind reader knows every punch in advance.",
    Bug: "Try punching a fly. It's too small and too quick.",
    Fairy: "Fairy magic charms the fighter into going easy.",
    Ghost: "Punches go straight through a ghost."
  },
  Poison: {
    Grass: "Weed killer kills plants.",
    Fairy: "Pollution kills the magic forest. Snow White ate the apple.",
    Poison: "A snake is immune to its own venom.",
    Ground: "Soil filters the poison out.",
    Rock: "A stone has no blood to poison.",
    Ghost: "You can't poison someone who's already dead.",
    Steel: "Metal can't get sick, so poison does nothing."
  },
  Ground: {
    Fire: "Throw sand on a campfire and it goes out.",
    Electric: "Earth grounds the current and shuts it down.",
    Poison: "Bury toxic waste and the soil swallows it.",
    Rock: "An earthquake breaks rocks apart.",
    Steel: "An earthquake brings down steel towers.",
    Grass: "Roots hold the soil in place.",
    Bug: "Bugs burrow through the soil all day.",
    Flying: "An earthquake can't reach a bird in the air."
  },
  Flying: {
    Grass: "Birds eat seeds and tear plants apart for nests.",
    Fighting: "A bird dives from above, where no fist can reach.",
    Bug: "The early bird catches the worm.",
    Electric: "A bird that hits a power line gets fried.",
    Rock: "A bird that flies into a cliff loses.",
    Steel: "A beak can't peck through metal."
  },
  Psychic: {
    Fighting: "Brain beats muscle.",
    Poison: "Mind over matter. A clear head resists the toxin.",
    Psychic: "Two mind readers block each other.",
    Steel: "A metal helmet keeps mind control out.",
    Dark: "A mind that dark can't be read at all."
  },
  Bug: {
    Grass: "Locusts strip a field bare.",
    Psychic: "One buzzing mosquito ruins all concentration.",
    Dark: "Bugs swarm at night and aren't afraid of the dark.",
    Fire: "Bugs burn up in the flame.",
    Fighting: "A fighter squashes the bug.",
    Poison: "Bug spray is poison.",
    Flying: "Birds eat bugs.",
    Ghost: "A mosquito finds no blood in a ghost.",
    Steel: "A bug can't bite through metal.",
    Fairy: "Fairies are friends with the forest's bugs."
  },
  Rock: {
    Fire: "Drop a boulder on a campfire and it's out.",
    Ice: "A stone smashes a frozen window.",
    Flying: "Kill two birds with one stone.",
    Bug: "Lift a rock and you find squashed bugs.",
    Fighting: "Martial artists break stones for practice.",
    Ground: "A stone just sinks into the sand.",
    Steel: "A steel pickaxe breaks rock, never the other way round."
  },
  Ghost: {
    Psychic: "Even the smartest mind is scared of ghosts.",
    Ghost: "Only a ghost can touch another ghost.",
    Dark: "Ghosts hide in the dark, so darkness isn't scared of them.",
    Normal: "An ordinary person doesn't believe in ghosts."
  },
  Dragon: {
    Dragon: "Only a dragon is strong enough to beat a dragon.",
    Steel: "A knight's armour holds off dragon claws.",
    Fairy: "In fairy tales the dragon never wins."
  },
  Dark: {
    Psychic: "Dirty tricks work on someone who thinks too much.",
    Ghost: "Darkness swallows ghosts.",
    Fighting: "The martial arts hero isn't fooled by dirty tricks.",
    Dark: "You can't trick another trickster.",
    Fairy: "The fairy's light drives the darkness away."
  },
  Steel: {
    Ice: "An ice pick breaks ice.",
    Rock: "A steel pickaxe breaks rock.",
    Fairy: "In folklore, iron hurts fairies.",
    Fire: "Fire makes the metal soft.",
    Water: "Water makes the metal rust.",
    Electric: "Metal conducts the current straight back to you.",
    Steel: "Metal on metal only makes noise."
  },
  Fairy: {
    Fighting: "You can't punch a magic spell.",
    Dragon: "In fairy tales the dragon always loses.",
    Dark: "Light drives the darkness away.",
    Fire: "Fire burns the fairy's delicate wings.",
    Poison: "The poisoned apple puts the princess to sleep.",
    Steel: "Iron breaks fairy magic."
  }
};
// Only in the chart of generations 2 to 5.
const OLD_REASONS = {
  Ghost: { Steel: "You can't scare a robot." },
  Dark: { Steel: "Dirty tricks don't work on a machine." }
};
if (typeof module !== "undefined") module.exports = { REASONS, OLD_REASONS };
