/* Skyscrapers: the rules, the solver, and the next step with its reason. Works on the page and in Node. */
(function (root) {
"use strict";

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

const api = { countVisible, validateSolution, solve, solveAll, nextBuilding };
if (typeof module !== "undefined" && module.exports) module.exports = api;
else root.SkyscrapersSolver = api;
})(typeof window !== "undefined" ? window : this);
