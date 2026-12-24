const inputs = [...document.querySelectorAll(".board input")];
const buildings = document.querySelectorAll(".city div");
const statusBar = document.querySelector(".ps-status-bar");
const said = document.querySelector("#said");
const note = document.querySelector("#note");
const clearButton = document.querySelector("#clear");

function isMissingClue(clue) {
  return clue === 0 || clue === false || clue === null || clue === undefined;
}

function countVisible(line) {
  let maxHeight = 0;
  let count = 0;
  for (let i = 0; i < line.length; i++) {
    if (line[i] > maxHeight) {
      maxHeight = line[i];
      count++;
    }
  }
  return count;
}

function validateSolution(grid, clues) {
  const SIZE = grid.length;
  for (let row = 0; row < SIZE; row++) {
    const leftClue = clues[5 + row];
    if (!isMissingClue(leftClue) && countVisible(grid[row]) !== leftClue) {
      return false;
    }
    const rightClue = clues[10 + row];
    if (
      !isMissingClue(rightClue) &&
      countVisible([...grid[row]].reverse()) !== rightClue
    ) {
      return false;
    }
  }
  for (let col = 0; col < SIZE; col++) {
    const colArray = Array(SIZE)
      .fill()
      .map((_, row) => grid[row][col]);
    const topClue = clues[col];
    if (!isMissingClue(topClue) && countVisible(colArray) !== topClue) {
      return false;
    }
    const bottomClue = clues[15 + col];
    if (
      !isMissingClue(bottomClue) &&
      countVisible([...colArray].reverse()) !== bottomClue
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Can the start of a line (`prefix`, from the clue's side) still be seen as
 * `clue` buildings, once the rest is filled with the heights it hasn't used?
 */
function couldSee(prefix, clue, size) {
  if (isMissingClue(clue)) return true;
  const seen = countVisible(prefix);
  const top = Math.max(...prefix);
  // Each height taller than any so far, not yet used, could still come into view.
  let more = 0;
  for (let h = top + 1; h <= size; h++) if (!prefix.includes(h)) more++;
  more = Math.min(more, size - prefix.length);
  return seen <= clue && seen + more >= clue;
}

function isValid(grid, row, col, value, clues) {
  const SIZE = grid.length;
  const EMPTY = 0;
  for (let c = 0; c < SIZE; c++) {
    if (grid[row][c] === value) return false;
  }
  for (let r = 0; r < SIZE; r++) {
    if (grid[r][col] === value) return false;
  }
  const originalValue = grid[row][col];
  grid[row][col] = value;
  // Rows fill from the left and columns from the top, so the left and top clues
  // can be checked on the part filled so far.
  const rowPrefix = grid[row].slice(0, col + 1);
  const colPrefix = grid.slice(0, row + 1).map((r) => r[col]);
  if (!couldSee(rowPrefix, clues[5 + row], SIZE) || !couldSee(colPrefix, clues[col], SIZE)) {
    grid[row][col] = originalValue;
    return false;
  }
  const rowFilled = grid[row].every((cell) => cell !== EMPTY);
  if (rowFilled) {
    const leftClue = clues[5 + row];
    if (!isMissingClue(leftClue) && countVisible(grid[row]) !== leftClue) {
      grid[row][col] = originalValue;
      return false;
    }
    const rightClue = clues[10 + row];
    if (
      !isMissingClue(rightClue) &&
      countVisible([...grid[row]].reverse()) !== rightClue
    ) {
      grid[row][col] = originalValue;
      return false;
    }
  }
  const colArray = Array(SIZE)
    .fill()
    .map((_, r) => grid[r][col]);
  const colFilled = colArray.every((cell) => cell !== EMPTY);
  if (colFilled) {
    const topClue = clues[col];
    if (!isMissingClue(topClue) && countVisible(colArray) !== topClue) {
      grid[row][col] = originalValue;
      return false;
    }
    const bottomClue = clues[15 + col];
    if (
      !isMissingClue(bottomClue) &&
      countVisible([...colArray].reverse()) !== bottomClue
    ) {
      grid[row][col] = originalValue;
      return false;
    }
  }
  grid[row][col] = originalValue;
  return true;
}

/** Fill the grid square by square from (row, col), adding each answer found to `answers`, up to `limit`. */
function solveLoop(grid, row, col, clues, answers, limit) {
  const SIZE = grid.length;
  const EMPTY = 0;
  if (row === SIZE) {
    if (validateSolution(grid, clues)) answers.push(grid.flat());
    return;
  }
  const nextRow = col === SIZE - 1 ? row + 1 : row;
  const nextCol = col === SIZE - 1 ? 0 : col + 1;
  for (let value = 1; value <= SIZE && answers.length < limit; value++) {
    if (isValid(grid, row, col, value, clues)) {
      grid[row][col] = value;
      solveLoop(grid, nextRow, nextCol, clues, answers, limit);
      grid[row][col] = EMPTY;
    }
  }
}

/** Up to `limit` answers, each the 25 heights row by row. Stop at 2 to learn whether the answer is the only one. */
function solveAll(clues, limit = 2) {
  const SIZE = 5;
  const EMPTY = 0;
  const grid = Array(SIZE)
    .fill()
    .map(() => Array(SIZE).fill(EMPTY));
  const answers = [];
  solveLoop(grid, 0, 0, clues, answers, limit);
  return answers;
}

/** One answer, the 25 heights row by row, or null if none fits. */
function solve(clues) {
  return solveAll(clues, 1)[0] || null;
}

/** Every way to order 1 to 5: what a row or column can be. */
const LINES = (function orders(left) {
  return left.length ? left.flatMap((v) => orders(left.filter((x) => x !== v)).map((rest) => [v, ...rest])) : [[]];
})([1, 2, 3, 4, 5]);

/**
 * The next building to show someone solving a step at a time: { i, v, why }, or
 * null if the city is full. `known` has the 25 heights shown so far (0 for the
 * rest) and `answer` all of them. Each row and column keeps the orders that fit
 * its clues and what its squares can be, and the first square that leaves with
 * one height, or the only place for one in a line, is next; `why` says so. If
 * there's none, it's the square with the fewest heights left, and `why` is empty.
 */
function nextBuilding(clues, known, answer) {
  const can = known.map((v) => (v ? [v] : [1, 2, 3, 4, 5]));
  const lines = [];
  for (let k = 0; k < 5; k++) {
    lines.push({ at: [0, 1, 2, 3, 4].map((j) => k * 5 + j), from: clues[5 + k], to: clues[10 + k], name: `row ${k + 1}` });
    lines.push({ at: [0, 1, 2, 3, 4].map((j) => j * 5 + k), from: clues[k], to: clues[15 + k], name: `column ${k + 1}` });
  }
  for (let changed = true; changed; ) {
    changed = false;
    for (const { at, from, to, name } of lines) {
      const fits = LINES.filter((order) =>
        order.every((v, j) => can[at[j]].includes(v)) &&
        (isMissingClue(from) || countVisible(order) === from) &&
        (isMissingClue(to) || countVisible([...order].reverse()) === to));
      at.forEach((i, j) => {
        const left = can[i].filter((v) => fits.some((order) => order[j] === v));
        if (left.length < can[i].length) {
          can[i] = left;
          changed = true;
        }
      });
      const only = at.find((i) => !known[i] && can[i].length === 1);
      if (only !== undefined) return { i: only, v: can[only][0], why: `Nothing else fits in ${name}.` };
    }
  }
  let best = -1;
  can.forEach((c, i) => {
    if (!known[i] && (best < 0 || c.length < can[best].length)) best = i;
  });
  return best < 0 ? null : { i: best, v: answer[best], why: "" };
}

/* ---------- the page: the clues are saved, with an undo history ---------- */

const STORAGE_KEY = "skyscrapers";
const HISTORY_LIMIT = 200;
const undoButton = document.querySelector("#undo");
const slowly = document.querySelector("#slowly");
const stepButton = document.querySelector("#step");

/**
 * Saved clues, or none: top (left to right), left (top to bottom), right, bottom, with 0 for no clue.
 * `oneByOne` says whether the answer is shown a building at a time.
 */
function normalize(s) {
  const ok = s && Array.isArray(s.clues) && s.clues.length === 20 &&
    s.clues.every((v) => Number.isInteger(v) && v >= 0 && v <= 5);
  // The buildings shown a step at a time so far, 0 for the rest.
  const shown = ok && Array.isArray(s.shown) && s.shown.length === 25 && s.shown.every((v) => Number.isInteger(v) && v >= 0 && v <= 5);
  return { clues: ok ? s.clues.slice() : new Array(20).fill(0), shown: shown ? s.shown.slice() : new Array(25).fill(0), oneByOne: !!s && s.oneByOne === true };
}

let state = normalize(null);
let history = Playset.store.history(HISTORY_LIMIT);

let again = false;    // Auto goes on to another puzzle
let noteHeight = 0;   // the most the words have needed while Auto works
let answer = null;    // the heights found for the clues
let several = false;  // whether they're one of several answers

/** Put heights on the city, 0 for a blank, pointing out the one at `latest`. */
function drawCity(heights, latest = -1) {
  buildings.forEach((building, i) => {
    building.innerHTML = heights[i] || "";
    if (heights[i]) building.dataset.height = heights[i];
    else delete building.dataset.height;
    building.className = i === latest ? "is-new" : "";
  });
}

function clearCity() {
  drawCity([]);
}

let pending = 0; // so an answer for clues since changed is never shown

/** The bar: "" (waiting), "is-busy", "is-done" or "is-error", and any words to go with it. */
function show(how, words) {
  statusBar.className = "ps-status-bar" + (how ? " " + how : "");
  note.hidden = !words && !auto.on; // (it keeps its place while Auto works, so the buttons below stay put)
  note.textContent = words || "";
  note.style.minHeight = "";
  if (auto.on) note.style.minHeight = `${(noteHeight = Math.max(noteHeight, note.offsetHeight))}px`;
  else noteHeight = 0;
  said.textContent = auto.on && !how ? "" : how === "is-done" ? `Solved. ${words || ""}`.trim() : words || "";
}

/** Put the clues in their boxes. */
function draw() {
  inputs.forEach((input, i) => {
    input.value = state.clues[i] || "";
  });
}

function save() {
  undoButton.disabled = !history.canUndo();
  Playset.store.write(STORAGE_KEY, { state, again, history: history.list }, { shrink: () => history.halve() }); // private mode: carry on
}

/** Show the answer found: all of it, or the buildings shown so far. */
function present() {
  const { oneByOne } = state;
  slowly.checked = oneByOne;
  stepButton.hidden = !oneByOne;
  const whole = !!answer && state.shown.every(Boolean);
  stepButton.disabled = !answer || whole;
  if (!answer) return;
  drawCity(oneByOne ? state.shown : answer);
  const more = several ? "This puzzle has more than one answer. Here's one." : "";
  if (!oneByOne || whole) show("is-done", more);
  else show("", state.shown.some(Boolean) ? "" : several ? "There's more than one answer. This will show one of them." : "There's an answer, ready to show.");
}

/** Show the next building, and say how it's known. */
function takeStep() {
  const next = answer && nextBuilding(state.clues, state.shown, answer);
  if (!next) return;
  history.push(normalize(state));
  state.shown[next.i] = next.v;
  present();
  drawCity(state.shown, next.i);
  show(stepButton.disabled ? "is-done" : "",
    `Row ${Math.floor(next.i / 5) + 1}, column ${(next.i % 5) + 1} is ${next.v}. ${next.why || "This one is harder to see."}`);
  save();
}

/** After each change: the buttons and the save, then solve from the clues and show the answer, or that there's none. */
function update(delay = 50) {
  const mine = ++pending;
  const { clues } = state;
  const blank = clues.every((clue) => !clue);
  clearButton.disabled = blank;
  save();
  answer = null;
  present();
  if (blank) {
    show("");
    clearCity();
    return;
  }
  show("is-busy");
  setTimeout(() => {
    if (mine !== pending) return;
    const found = solveAll(clues.map((clue) => clue || false), 2);
    if (found.length) {
      answer = found[0];
      several = found.length > 1;
      present();
    } else {
      clearCity();
      show("is-error", "No answer fits these clues.");
    }
  }, delay);
}

/** Replace the clues, keeping the old ones for Undo. False if nothing changed. */
function change(clues, delay) {
  if (clues.every((clue, i) => clue === state.clues[i])) return false;
  history.push(state);
  state = normalize({ clues, oneByOne: state.oneByOne });
  update(delay);
  return true;
}

/** Keep only the last digit typed, and only 1 to 5. */
function handleInput({ target }) {
  auto.stop();
  let value = target.value.replace(/[^1-5]/g, "");
  value = parseInt(value[value.length - 1], 10);
  if (isNaN(value)) {
    value = "";
  }
  target.value = value;
  const clues = state.clues.slice();
  clues[inputs.indexOf(target)] = value || 0;
  change(clues);
}

let lastPuzzle = null;

/** Fill the clue boxes with one of the puzzles in puzzles.js and solve it. */
function fillRandom() {
  const puzzle = Playset.random.another(SkyscrapersPuzzles, lastPuzzle);
  lastPuzzle = puzzle;
  // The last answer goes at once; the new one shows a moment later.
  if (change(puzzle.map((clue) => clue || 0), 500)) clearCity();
  draw();
}

/** Show the answer a building at a time from here on, or all at once. */
function setOneByOne(on) {
  history.push(state);
  state = normalize({ clues: state.clues, oneByOne: on });
  present();
  save();
}

/* ---------- playing by itself ---------- */

const auto = Playset.autoplay(document.querySelector("#auto"), {
  rate: () => window.AnimationSpeed?.rate() ?? 1,
  step() {
    if (statusBar.classList.contains("is-busy")) return 60;
    if (!answer || state.shown.every(Boolean)) return undefined;
    takeStep();
    return state.shown.every(Boolean) ? undefined : 480;
  },
  again: () => again && !!answer && state.shown.every(Boolean),
  restart: fillRandom,
  pause: 3000,
  onChange(on) {
    // It needs the city empty to build it. With no clues, or with it built already, it starts on a new puzzle.
    if (on && !state.oneByOne) setOneByOne(true);
    if (on && (state.clues.every((clue) => !clue) || state.shown.every(Boolean))) fillRandom();
  },
});

stepButton.addEventListener("click", () => { auto.stop(); takeStep(); });
slowly.addEventListener("change", () => { auto.stop(); setOneByOne(slowly.checked); });
const againSwitch = document.querySelector("#again");
againSwitch.addEventListener("change", () => { again = againSwitch.checked; save(); });

// "input" covers typing on any keyboard, pasting and autofill alike.
inputs.forEach((input) => {
  input.addEventListener("input", handleInput);
});
document.querySelector("#random").addEventListener("click", () => {
  const on = auto.on;
  auto.stop();
  fillRandom();
  if (on) auto.start();
});
undoButton.addEventListener("click", () => {
  if (!history.canUndo()) return;
  auto.stop();
  const was = state;
  state = normalize(history.undo());
  draw();
  if (answer && state.clues.every((clue, i) => clue === was.clues[i])) { // a building or the switch: the answer is the same
    present();
    save();
  } else update();
});
clearButton.addEventListener("click", () => {
  auto.stop();
  change(new Array(20).fill(0));
  draw();
  inputs[0].focus();
});

const saved = Playset.store.read(STORAGE_KEY);
if (saved && typeof saved === "object") {
  // Older saves kept the switch beside the clues.
  state = normalize({ oneByOne: saved.oneByOne, ...saved.state });
  history = Playset.store.history(HISTORY_LIMIT, saved.history, normalize);
  again = againSwitch.checked = saved.again === true;
}
draw();
update();

inputs[0].focus();
