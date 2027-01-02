"use strict";
/* Keyboard control for the website. Everything else is the app's own code. */
{
  const HANDLED = new Set(); // keys whose release must not press a focused button as well
  const WAYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

  /* Moves the focus to the nearest button in that direction. */
  const walk = (box, way) => {
    const all = Array.from(box.querySelectorAll("button")), now = document.activeElement;
    if (!all.length) return;
    if (!box.contains(now)) return all[0].focus();
    const from = middle(now);
    let best = null, least = Infinity;
    all.forEach(b => {
      const to = middle(b), dx = to[0] - from[0], dy = to[1] - from[1], ahead = dx * way[0] + dy * way[1], aside = Math.abs(dx * way[1]) + Math.abs(dy * way[0]);
      if (b !== now && ahead > 4 && ahead + 3 * aside < least) { least = ahead + 3 * aside; best = b; }
    });
    if (best) best.focus();
  };

  document.addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const playing = run && !run.over && !sheetOpen(), at = document.activeElement, go = e.key === " " || e.key === "Enter";
    const take = () => { e.preventDefault(); HANDLED.add(e.key); };
    if (e.key === "Escape") { if (!e.repeat) goBack(); return; }
    if (WAYS[e.key]) {
      const box = sheetOpen() ? null : playing ? $("answers") : at.closest(".case, .lookgrid, .tiles, .seg, #nav");
      if (box) { take(); walk(box, WAYS[e.key]); }
      return;
    }
    if (playing) {
      if (go && answered && !at.closest("#quit, .pen")) {
        take();
        if (!e.repeat && performance.now() - answeredAt >= SKIP_GUARD) move();
      } else if (!answered && !e.repeat && q.kind === "rate" && /^[1-9]$/.test(e.key)) {
        const b = $("answers").children[e.key - 1];
        if (b) { take(); answer(b); }
      } else if (go && e.repeat) take();
    } else if (go && !sheetOpen() && run && at.tagName !== "BUTTON") { // result page
      take();
      if (!e.repeat && !$("result").classList.contains("locked")) $("result").querySelector(".main").click();
    }
  });
  document.addEventListener("keyup", e => { if (HANDLED.delete(e.key)) e.preventDefault(); });

  // When the page is updated while it is open, come back to the same tab.
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot && hot.ready) {
    hot.snapshot(() => ({ tab: tab, looked: looked }));
    hot.ready(d => { if (d && TABS[d.tab] && !run) { looked = (d.looked || []).filter(t => CHART[t]); showTab(d.tab); } });
  }
}
