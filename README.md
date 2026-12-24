# Skyscrapers Solver

Skyscrapers is a 5 × 5 Latin square seen from outside: every row and column holds one building of each height from 1 to 5, and each clue around the edge says how many buildings can be seen from there, since a taller building hides every shorter one behind it.

1. Go here: https://bracketdash.github.io/skyscrapers/
2. Type the clues into the boxes around the city, leaving a box empty where your puzzle has no clue. Only 1 to 5 can be typed; a second digit takes the place of the first.
3. The city fills in as soon as the clues fit one, with taller buildings shaded deeper. If the clues fit more than one city, it shows one and says so; if they fit none, the bar turns red.
4. To solve it yourself with a little help, turn on *Show the answer one building at a time*. The city stays empty, and each tap of *Show one building* adds one that can be worked out from what's there, and says how.
5. Or fill in a random puzzle, one with exactly one answer.
6. **Auto** keeps showing buildings until it's solved. With no puzzle in, it starts on a random one. Turn on *Auto goes on to another puzzle* to keep it going, and use the arrow at the top right to speed it up.

Undo takes back the last thing you did (a clue, one more building shown, or the switch), Clear empties every clue box, and the clues are saved in your browser, so a reload brings back the same city.

## How it works

The solver fills the city a square at a time, row by row from the top left, trying each height that isn't already in that row or column. Because rows fill from the left and columns from the top, the left and top clues are checked as it goes: the buildings seen so far can't be more than the clue, and the heights still to come must be able to make up the rest. The right and bottom clues are checked once a row or column is full. Looking for a second answer is how it knows there's more than one. Even a puzzle with no answer takes well under a second.

Showing one step at a time uses plainer rules than the solver, the kind you'd use by hand, and picks the first step they settle. When they settle nothing, it takes the likeliest place to look from the full answer and says that one is harder to see.

## Built with

[Playset](https://bracketdash.github.io/playset/) draws the page: its stylesheet, the Auto button, the help window and the light / dark / system switch. Its utils plugin saves the clues with their undo history and picks the random puzzles. All of it loads from jsDelivr, and the switch for how fast Auto goes comes from [Hatchlings](https://github.com/bracketdash/hatchlings), so the folder is just the page, `app.js` (the page's code and the solver), `puzzles.js` (the random puzzles) and `styles.css`. Open `index.html` straight from disk, or see it live.

Tests: `npm install`, then `npm test`. `tests/solver.test.js` checks counting what can be seen, the solver on known answers and impossible clues, the number of answers it finds against a brute-force search of all 161,280 grids (none, one or more than one, on 120 sets of clues), and that each puzzle in `puzzles.js` has exactly one answer and solves quickly. It also shows every puzzle a step at a time to the end, and checks that a step which gives a reason holds in every answer that fits what's shown, on puzzles with several answers. `tests/page.test.js` checks that `index.html` asks for the newest copy of each file. Run `npm run stamp` after changing one, so nobody's browser mixes the new page with an old file it had saved.
