# Skyscrapers

Skyscrapers is a 5 × 5 Latin square seen from outside: every row and column holds one building of each height from 1 to 5, and each clue around the edge says how many buildings can be seen from there, since a taller building hides every shorter one behind it.

Play it by hand, get the next step with its reason, or put in a puzzle from somewhere else and see the answer.

1. Go here: https://bracketdash.github.io/skyscrapers/
2. There's a city waiting. Tap a square, then a height from 1 to 5; × empties it. With **Notes** on, a number goes in small, for what a square could be. On a keyboard, the arrow keys move, digits fill in and N turns notes on and off. The page says so when you've solved it. Undo takes back a move, *Start over* clears yours, and *New puzzle* brings another, one with exactly one answer.
3. Stuck? *Show one building* gives the next building that can be worked out from what's on the board, and how. If something you put in isn't right, it takes that off first. **Solve** shows the whole answer.
4. **Auto** keeps showing buildings until it's solved. Turn on *Auto goes on to another puzzle* to keep it going, and use the arrow at the top right to speed it up.
5. Turn off *Show hints* to play without any of that. Auto is still there for watching.
6. To copy in a puzzle from a book or a newspaper, pick **Set up**. Type the clues into the boxes around the city, leaving a box empty where your puzzle has none. Then pick **Play** to work it out yourself, or tap **Solve**. If it has more than one answer, it shows one and says so; if it has none, the bar turns red.

What the puzzle gives can't be changed while you play, and what the solver shows is in a different color from what you put in. It's all saved in your browser.

## How it works

The solver fills the city a square at a time, row by row from the top left, trying each height that isn't already in that row or column. Because rows fill from the left and columns from the top, the left and top clues are checked as it goes: the buildings seen so far can't be more than the clue, and the heights still to come must be able to make up the rest. The right and bottom clues are checked once a row or column is full. Looking for a second answer is how it knows there's more than one. Even a puzzle with no answer takes well under a second.

Showing one step at a time uses plainer rules than the solver, the kind you'd use by hand, and picks the first step they settle. When they settle nothing, it takes the likeliest place to look from the full answer and says that one is harder to see.

## Built with

[Playset](https://bracketdash.github.io/playset/) draws the page: its stylesheet, the Auto button, the help window and the light / dark / system switch. Its utils plugin saves the clues with their undo history and picks the puzzles. All of it loads from jsDelivr, and the switch for how fast Auto goes comes from [Hatchlings](https://github.com/bracketdash/hatchlings), so the folder is just the page, `app.js` (the page's code), `play.js` (the moves, hints, Undo and saving, the same in all nine of these puzzle pages), `solver.js` (the rules and the solver), `puzzles.js` (the puzzles) and `styles.css`. Open `index.html` straight from disk, or see it live.

Tests: `npm install`, then `npm test`. `tests/solver.test.js` checks counting what can be seen, the solver on known answers and impossible clues, the number of answers it finds against a brute-force search of all 161,280 grids (none, one or more than one, on 120 sets of clues), and that each puzzle in `puzzles.js` has exactly one answer and solves quickly. It also shows every puzzle a step at a time to the end, and checks that a step which gives a reason holds in every answer that fits what's shown, on puzzles with several answers. `tests/page.test.js` checks that `index.html` asks for the newest copy of each file. Run `npm run stamp` after changing one, so nobody's browser mixes the new page with an old file it had saved.
