# Three Body Problem

A daily science guessing game. Each day has ten Wikipedia science articles, shown only by their categories.

## Files

- `index.html`: the page
- `css/style.css`: the design
- `js/data.js`: 2,000 articles (200 days of puzzles), chosen to be guessable: well-known topics (by Wikipedia page views), answers of three words or fewer, and categories that pin the answer down. Each day starts with the easiest.
- `js/cosmos.js`: the starfield, shooting stars and star bursts
- `js/views.js`: the background images, their credits, and the colour palette taken from each image
- `img/`: Webb and Hubble background images (one per night, rotating)
- `js/today.js`: the "On this night" panel (NASA picture of the day, scientists born that day, science events)
- `js/game.js`: the game, stats, archive and sharing
- `favicon.svg`: the tab icon

## Image credits

Background images are from ESA/Webb (esawebb.org) and ESA/Hubble (esahubble.org), released under Creative Commons Attribution 4.0. Each image's full credit is shown on the page under "Tonight's view" and listed in `js/views.js`.

## NASA picture of the day

`js/today.js` uses NASA's public `DEMO_KEY`, which is limited to a few dozen requests an hour. For a smoother experience, get a free key at https://api.nasa.gov and paste it into `NASA_API_KEY` at the top of `js/today.js`.

## Hosting on GitHub Pages

Upload all of these files to a repository, keeping the `css` and `js` folders, then turn on Pages under Settings > Pages (deploy from the `main` branch, root folder).

Scores are saved in each player's browser. Puzzle No. 1 is 15 December 2026, and sets repeat after 200 days.
