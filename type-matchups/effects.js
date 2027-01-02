"use strict";
// Sound, vibration and animation. All of it is decoration: the quiz never waits for it.
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches; // Android's "Remove animations"

const Sound = (function () {
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; // pentatonic, so a run of right answers climbs like a tune
  let ctx, out, idle;

  function open() {
    if (!game.sound || (window.Native && Native.silent())) return false;
    if (!ctx) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return false;
      ctx = new Context();
      out = ctx.createGain();
      out.gain.value = 0.5;
      out.connect(ctx.destination);
    }
    if (ctx.state !== "running") ctx.resume();
    clearTimeout(idle);
    idle = setTimeout(rest, 15000);
    return true;
  }
  function rest() { if (ctx && ctx.state === "running") ctx.suspend(); }

  const pitch = n => 523.25 * Math.pow(2, n / 12); // n half steps above C5
  function note(freq, delay, length, volume, wave, slideTo) {
    const from = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = wave || "triangle";
    o.frequency.setValueAtTime(freq, from);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, from + length);
    g.gain.setValueAtTime(0.0001, from);
    g.gain.exponentialRampToValueAtTime(volume, from + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, from + length);
    o.connect(g);
    g.connect(out);
    o.start(from);
    o.stop(from + length + 0.02);
  }
  const tune = (steps, gap, length) => steps.forEach((n, i) => {
    const last = i === steps.length - 1;
    note(pitch(n), i * gap, last ? length * 2.2 : length, 0.3);
    note(pitch(n + 12), i * gap, last ? length * 2 : length, 0.08, "sine");
  });

  const play = f => function () { if (open()) f.apply(null, arguments); };
  return {
    rest: rest,
    right: play(streak => {
      const n = SCALE[Math.min(streak, SCALE.length) - 1];
      note(pitch(n), 0, 0.16, 0.32);
      note(pitch(n + 7), 0.055, 0.2, 0.2);
    }),
    wrong: play(() => { note(230, 0, 0.2, 0.42, "triangle", 120); note(115, 0.02, 0.24, 0.35, "sine", 70); }),
    tick: play(() => note(1046, 0, 0.05, 0.12, "sine")),
    level: play(() => tune([7, 12, 16], 0.08, 0.2)),
    win: play(() => tune([0, 4, 7, 12, 7, 12], 0.1, 0.22)),
    lose: play(() => { note(pitch(-5), 0, 0.22, 0.3); note(pitch(-8), 0.16, 0.24, 0.3); note(pitch(-12), 0.32, 0.5, 0.3); })
  };
})();

/* 0 = light tap, 1 = mistake, 2 = celebration */
function buzz(kind) { if (game.buzz && window.Native) Native.buzz(kind); }

function overlay(cls, x, y) {
  const el = document.createElement("div");
  el.className = cls;
  el.style.left = x + "px";
  el.style.top = y + "px";
  document.body.appendChild(el);
  return el;
}
const middle = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

/* The attack's symbol flies into the defender. The harder the hit, the harder the shake; 0× fades out on the way. */
function strike(from, panel, type, power, quick) {
  if (calm) return;
  const a = middle(from), b = middle(panel), ms = quick ? 90 : 130;
  const shot = overlay("shot", a[0], a[1]);
  shot.style.cssText += ";" + paint(type);
  shot.innerHTML = icon(type);
  shot.animate([
    { transform: "translate(-50%,-50%) scale(.7)", opacity: 1 },
    { transform: "translate(-50%,-50%) translate(" + (b[0] - a[0]) + "px," + (b[1] - a[1]) + "px) scale(" + (power ? 1.15 : 0.5) + ")", opacity: power ? 1 : 0 }
  ], { duration: ms, easing: "cubic-bezier(.4,0,1,.7)", fill: "forwards" });
  setTimeout(() => {
    shot.remove();
    if (!power) return;
    const push = power >= 4 ? 13 : power >= 2 ? 9 : power >= 1 ? 4 : 2;
    panel.animate([0, 1, -0.8, 0.5, -0.25, 0].map(k => ({ transform: "translateX(" + k * push + "px)" })), { duration: 220 });
    const flash = document.createElement("div");
    flash.className = "flash";
    panel.appendChild(flash);
    flash.animate([{ opacity: power >= 2 ? 0.75 : power >= 1 ? 0.3 : 0.12 }, { opacity: 0 }], { duration: 240, fill: "forwards" });
    if (power >= 2 && !quick) {
      const ring = overlay("burst", b[0], b[1]);
      ring.animate([{ transform: "translate(-50%,-50%) scale(.3)", opacity: 0.9 }, { transform: "translate(-50%,-50%) scale(" + (power >= 4 ? 3.2 : 2.2) + ")", opacity: 0 }], { duration: 320, easing: "ease-out", fill: "forwards" });
      setTimeout(() => ring.remove(), 330);
    }
  }, ms);
}

/* "+12" rising from the button that was pressed. */
function rise(text, from, quick) {
  if (calm) return;
  const r = from.getBoundingClientRect(), el = overlay("rise", r.left + r.width / 2, r.top);
  el.textContent = text;
  el.animate([
    { transform: "translate(-50%,0)", opacity: 0 }, { transform: "translate(-50%,-16px)", opacity: 1, offset: 0.25 },
    { transform: "translate(-50%,-26px)", opacity: 1, offset: 0.7 }, { transform: "translate(-50%,-38px)", opacity: 0 }
  ], { duration: quick ? 380 : 560, easing: "ease-out", fill: "forwards" });
  setTimeout(() => el.remove(), quick ? 380 : 560);
}

/* Messages that slide in over the header without stopping the quiz. */
const banner = (function () {
  const queue = [];
  let showing = false;
  function next() {
    const el = document.getElementById("banner"), x = queue.shift();
    showing = !!x;
    if (!x) return;
    el.innerHTML = x[0] + "<div><b>" + x[1] + "</b>" + (x[2] ? "<span>" + x[2] + "</span>" : "") + "</div>";
    el.classList.add("in");
    setTimeout(() => { el.classList.remove("in"); setTimeout(next, 220); }, 1900);
  }
  return (art, title, text) => { queue.push([art, title, text]); if (!showing) next(); };
})();

function countUp(el, to) {
  if (calm || to < 2) { el.textContent = to; return; }
  const from = performance.now(), ms = 500;
  (function step(now) {
    const t = Math.min(Math.max(now - from, 0) / ms, 1);
    el.textContent = Math.round(to * (1 - Math.pow(1 - t, 3)));
    if (t < 1) requestAnimationFrame(step);
  })(from);
}

/* Slanted paper in the colours of all 18 types, thrown in from both sides. */
let confettiRound = 0;
function stopConfetti() { confettiRound++; document.getElementById("confetti").hidden = true; }
function confetti() {
  if (calm) return;
  const round = ++confettiRound;
  const canvas = document.getElementById("confetti"), g = canvas.getContext("2d");
  const w = innerWidth, h = innerHeight, scale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.hidden = false;
  canvas.width = w * scale;
  canvas.height = h * scale;
  g.scale(scale, scale);
  const bits = TYPES.concat(TYPES, TYPES, TYPES, TYPES).map((t, i) => {
    const side = i % 2 ? 1 : -1;
    return { x: side < 0 ? -12 : w + 12, y: h * 0.5, vx: -side * (90 + Math.random() * w * 1.1), vy: -(h * 0.35 + Math.random() * h * 0.75),
      size: 7 + Math.random() * 7, turn: Math.random() * 6, spin: (Math.random() - 0.5) * 12, colour: CHART[t][0] };
  });
  let last = performance.now(), age = 0;
  requestAnimationFrame(function frame(now) {
    if (round !== confettiRound) return;
    const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05);
    last = now;
    age += dt;
    g.clearRect(0, 0, w, h);
    if (age > 2.4) { canvas.hidden = true; return; }
    g.globalAlpha = Math.min(1, (2.4 - age) * 2);
    bits.forEach(b => {
      b.vy += h * 1.3 * dt;
      b.vx *= 1 - 0.9 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.turn += b.spin * dt;
      g.save();
      g.translate(b.x, b.y);
      g.rotate(b.turn);
      g.transform(1, 0, -0.25, Math.cos(b.turn * 2), 0, 0);
      g.fillStyle = b.colour;
      g.fillRect(-b.size / 2, -b.size / 3, b.size, b.size / 1.5);
      g.restore();
    });
    requestAnimationFrame(frame);
  });
}
