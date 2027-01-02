"use strict";
// Levels, daily goal and the numbers behind the game modes. No page access here, so node can test it.
const CLOCK = 60000, PENALTY = 3000;      // 60 seconds mode, in ms
const LIVES = 3;                          // 3 lives mode and gyms
const DAILY_GOAL = 20;                    // right answers a day
const BONUS = { record: 50, day: 50, gym: 150, gold: 100, rematch: 50, champion: 500 };
const RANKS = [[1, "Beginner"], [3, "Trainer"], [7, "Ace Trainer"], [12, "Veteran"], [18, "Expert"], [25, "Professor"], [35, "Master"], [50, "Legend"]];

function freshGame() {
  return {
    exp: 0,
    day: { date: "", right: 0 },          // right answers today
    days: { count: 0, last: "" },         // days in a row with the goal reached
    time: {}, lives: {},                  // records per mode
    longest: 0,                           // most right answers in a row, gyms included
    gyms: {}, champion: 0,                // 1 = won, 2 = won without a mistake
    rules: "practice", sound: true, buzz: true,
    old: false                            // type chart of generations 2 to 5
  };
}

/* Level n starts at 50 * n * (n - 1) EXP, so each level takes 100 more than the last. */
const levelStart = n => 50 * n * (n - 1);
const levelOf = exp => Math.floor((1 + Math.sqrt(1 + exp / 12.5)) / 2);
const rankOf = level => RANKS.filter(r => r[0] <= level).pop()[1];
function levelPart(exp) {
  const n = levelOf(exp), from = levelStart(n), size = levelStart(n + 1) - from;
  return { level: n, have: exp - from, need: size, share: (exp - from) / size };
}

/* Each right answer in a row is worth 2 more, up to 20 extra. Dual types start higher. */
const expFor = (streak, duo) => (duo ? 15 : 10) + 2 * Math.min(streak - 1, 10);

const dateKey = d => d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
const dayBefore = d => new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);

const rightToday = (game, now) => game.day.date === dateKey(now) ? game.day.right : 0;
const daysInRow = (game, now) =>
  game.days.last === dateKey(now) || game.days.last === dateKey(dayBefore(now)) ? game.days.count : 0;

/* Counts a right answer for today. Returns true at the moment the daily goal is reached. */
function countToday(game, now) {
  const today = dateKey(now);
  game.day = { date: today, right: rightToday(game, now) + 1 };
  if (game.day.right !== DAILY_GOAL) return false;
  game.days = { count: daysInRow(game, now) + 1, last: today };
  return true;
}

if (typeof module !== "undefined") module.exports = { CLOCK, PENALTY, LIVES, DAILY_GOAL, BONUS, RANKS, freshGame, levelStart, levelOf, levelPart, rankOf, expFor, dateKey, rightToday, daysInRow, countToday };
