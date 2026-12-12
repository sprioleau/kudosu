![Social Card][social-card-url]

# Kudosu | An ad-free Sudoku game for enthusiasts.

This game was created after playing several games of Killer Sudoku during a flight.

Since my phone was in Airplane mode, I didn't see any ads and it was glorious! I so enjoyed playing with no ads that I decided to build my own version of the game.

This is that game.

## 🎮 Game modes

- **Classic Sudoku** in four difficulties (Easy, Medium, Hard, Expert), generated with [sudoku-core](https://www.npmjs.com/package/sudoku-core). Every puzzle has exactly one solution.
- **Killer Sudoku**: cages with dashed outlines and target sums. Digits in a cage add up to its sum and never repeat. Every layout is checked by a cage-aware solver to have exactly one solution.
- **Daily challenges**, one classic puzzle per day.

## 🔗 Links

- 🚀 Deployed at [kudosu.netlify.app][deployed-url]

## Screenshots

![Screenshot][screenshot-url]

## 💿 Installation

Requires Node.js 22.18 or newer and pnpm (via `corepack enable`).

```bash
git clone https://github.com/sprioleau/kudosu.git
cd kudosu
pnpm install
pnpm dev
```

## 🧪 Scripts

| Command             | What it does                                            |
| :------------------ | :------------------------------------------------------ |
| `pnpm dev`          | Start the dev server on port 3000                       |
| `pnpm build`        | Type-check with TypeScript 7 and build with Vite        |
| `pnpm lint`         | Lint and check formatting with Biome                    |
| `pnpm format`       | Apply Biome formatting and safe fixes                   |
| `pnpm test`         | Run unit and component tests with Vitest                |
| `pnpm test:e2e`     | Build, serve and run the Playwright end-to-end suite    |

Run `pnpm exec playwright install chromium` once before the first end-to-end run.

## 🛠 Built With

| Technology    | Used For                  |
| :------------ | :------------------------ |
| TypeScript 7  | Type checking             |
| React 19      | Interactivity             |
| React Router  | Routing                   |
| sudoku-core   | Puzzle generation         |
| Zustand       | Game state                |
| Vite          | Build tool                |
| Biome         | Linting and formatting    |
| Vitest        | Unit and component tests  |
| Playwright    | End-to-end tests          |
| Netlify       | Hosting                   |

## 👨🏾‍💻 Author

**San'Quan Prioleau**

- [Profile][github-url]
- [Website][website]
- [LinkedIn][linkedin]

## 🎗 Support

Issues, and feature requests are welcome!

Give a ⭐️ if you like this project!

## Acknowledgements

- Inspired by [Killer Sudoku](https://sudoku.com/killer)

<!-- Author Details -->
[github-url]: https://github.com/spriolau "San'Quan Prioleau on Github"
[website]: https://sprioleau.dev "San'Quan Prioleau's personal website"
[linkedin]: https://www.linkedin.com/in/sanquanprioleau/

<!-- Project Details -->
[deployed-url]: https://kudosu.app
[social-card-url]: https://kudosu.app/images/social-card.png "Social Card"
[screenshot-url]: https://kudosu.app/images/gameplay.png "Gameplay Screenshot"
