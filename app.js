/* Skyscrapers: the page. The rules and the solver live in solver.js; play.js has the moves, hints, Auto and saving. */
(() => {
  "use strict";
  const S = window.SkyscrapersSolver;
  const SIZE = 5;

  const inputs = [...document.querySelectorAll(".board input")]; // top, left, right, bottom
  const cityEl = document.getElementById("city"), padEl = document.getElementById("pad");
  cityEl.innerHTML = Array.from({ length: 25 }, (_, i) => `<button type="button" class="ps-plain sq" data-i="${i}"></button>`).join("");
  const squares = [...cityEl.children];

  /** The squares each clue looks along, nearest first: top, left, right and bottom, as the clues go. */
  const LOOKS = [0, 1, 2, 3].flatMap((side) => Array.from({ length: SIZE }, (_, k) => {
    const line = Array.from({ length: SIZE }, (_, j) => (side === 0 || side === 3 ? j * SIZE + k : k * SIZE + j));
    return side > 1 ? line.reverse() : line;
  }));

  /** What breaks a rule on sight: `squares` with a height twice in a line, and `clues` a full line doesn't keep. */
  function wrong(clues, marks) {
    const bad = { squares: new Set(), clues: new Set() };
    LOOKS.forEach((line, k) => {
      const got = line.map((i) => marks[i]);
      line.forEach((i, j) => { if (got[j] && got.indexOf(got[j]) !== got.lastIndexOf(got[j])) bad.squares.add(i); });
      if (clues[k] && got.every(Boolean) && S.countVisible(got) !== clues[k]) bad.clues.add(k);
    });
    return bad;
  }

  function draw(page) {
    const { clues } = page.puzzle, { setup } = page;
    const bad = wrong(clues, setup ? [] : page.marks);
    inputs.forEach((input, k) => {
      if (input.value !== String(clues[k] || "")) input.value = clues[k] || "";
      input.readOnly = !setup;
      input.tabIndex = setup ? 0 : -1;
      input.classList.toggle("is-error", bad.clues.has(k));
    });
    squares.forEach((el, i) => {
      const v = setup ? 0 : page.marks[i], notes = !v && !setup ? page.notes[i] : 0;
      if (notes) el.innerHTML = `<span class="notes">${[1, 2, 3, 4, 5].filter((d) => notes & (1 << d)).map((d) => `<i>${d}</i>`).join("")}</span>`;
      else el.textContent = v || "";
      if (v) el.dataset.height = v; else delete el.dataset.height;
      el.disabled = setup;
      el.classList.toggle("is-selected", !setup && i === page.selected);
      el.classList.toggle("is-new", page.latest.has(i));
      el.classList.toggle("is-found", !!v && !!page.by[i]);
      el.classList.toggle("is-error", bad.squares.has(i));
      el.tabIndex = i === page.selected ? 0 : -1;
      el.setAttribute("aria-label", `Row ${Math.floor(i / SIZE) + 1}, column ${(i % SIZE) + 1}: ${v ? `${v}${page.by[i] ? ", from the answer" : ""}` : notes ? "empty, with notes" : "empty"}`);
    });
  }

  function put(page, i, v) {
    if (page.setup) return;
    if (page.noting && v) page.note(i, v);
    else page.mark([[i, v]]);
  }

  const page = window.PuzzlePage({
    key: "skyscrapers",
    most: SIZE,
    things: "buildings",
    none: "No answer fits these clues.",
    how: {
      play: "Tap a square, then how tall its building is.",
      setup: "Type how many buildings can be seen from each side, and leave a box empty where there's no clue.",
    },
    read: (s) => (Array.isArray(s.clues) && s.clues.length === 20 && s.clues.every((v) => Number.isInteger(v) && v >= 0 && v <= SIZE) ? { size: SIZE, clues: s.clues.slice() } : null),
    random(size, last) {
      const other = SkyscrapersPuzzles.filter((p) => !last || p.some((v, i) => (v || 0) !== last.clues[i]));
      return { size: SIZE, clues: Playset.random.pick(other).map((v) => v || 0) };
    },
    clear: () => ({ size: SIZE, clues: new Array(20).fill(0) }),
    blank: (p) => !p.clues.some(Boolean),
    resize: (p) => p,
    count: () => SIZE * SIZE,
    solve: (p) => S.solveAll(p.clues.map((v) => v || false), 2),
    next(p, marks, answer) {
      const s = marks.every(Boolean) ? null : S.nextBuilding(p.clues, marks, answer);
      return s && { got: [[s.i, s.v]], words: `Row ${Math.floor(s.i / SIZE) + 1}, column ${(s.i % SIZE) + 1} is ${s.v}. ${s.why || "This one is harder to see."}` };
    },
    full: (p, marks) => marks.every(Boolean),
    finished(p, marks) {
      const bad = wrong(p.clues, marks);
      return marks.every(Boolean) && !bad.squares.size && !bad.clues.size;
    },
    pace: () => 480,
    name: (i, v) => `The ${v} at row ${Math.floor(i / SIZE) + 1}, column ${(i % SIZE) + 1}`,
    focus: (i) => { if (cityEl.contains(document.activeElement)) squares[i].focus(); },
    draw,
    key(e, page) {
      if (/^[1-5]$/.test(e.key)) put(page, page.selected, +e.key);
      else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") put(page, page.selected, 0);
    },
  });

  cityEl.addEventListener("click", (e) => {
    const sq = e.target.closest(".sq");
    if (!sq) return;
    page.selected = +sq.dataset.i;
    draw(page);
  });

  // Keep only the last digit typed, and only 1 to 5.
  inputs.forEach((input, k) => input.addEventListener("input", () => {
    const v = +(input.value.replace(/[^1-5]/g, "").slice(-1)) || 0;
    input.value = v || "";
    const clues = page.puzzle.clues.slice();
    clues[k] = v;
    page.change({ size: SIZE, clues });
  }));

  for (let n = 1; n <= SIZE; n++) padEl.insertAdjacentHTML("beforeend", `<button type="button" class="ps-key" data-n="${n}">${n}</button>`);
  padEl.insertAdjacentHTML("beforeend", '<button type="button" class="ps-key" data-n="0" aria-label="Erase"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg></button>');
  padEl.style.setProperty("--ps-keys-cols", SIZE + 1);
  padEl.addEventListener("click", (e) => {
    const k = e.target.closest(".ps-key");
    if (k) put(page, page.selected, +k.dataset.n);
  });
  window.SkyscrapersApp = page;
})();
