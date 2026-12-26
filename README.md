# Passplay

[Play in your browser](https://jere-mie.github.io/game-pigeon-web/)

Passplay is an original collection of two-player games for one shared phone, tablet, or computer. Choose a game to see its controls. Tap the two faces to set names and avatars. Between turns, pass the device to the named player before tapping **I'm ready**.

### Games

| Category | Games                                                                                |
| -------- | ------------------------------------------------------------------------------------ |
| Sports   | 8 Ball, Cup Pong, Basketball, Mini Golf, Darts, Archery, 9 Ball, Shuffleboard        |
| Board    | Four in a Row, Chess, Crazy Eights, Checkers, Mancala, Reversi, Gomoku, Dots & Boxes |
| Arcade   | Tanks, Sea Battle, Color Rush, Ice Knockout                                          |
| Words    | Word Trail, Anagrams, Word Links, 20 Questions                                       |

- In the table games, tap to line up a shot and set power with the slider. Drag backward from the ball to shoot in one gesture.
- In Cup Pong and Basketball, swipe from the ball toward the target. The landing ring previews direction and distance.
- In Archery and Darts, press below the board, drag to guide the sight, and release. Aim into the wind in Archery.
- In the timed word games, both players receive the same puzzle. After both rounds, open the results to compare words and see what you missed.
- Tap the question mark to pause for instructions. The back arrow returns to the library. One unfinished match per game can be resumed. In-flight shots return to the last saved position.

### Data and compatibility

All play runs locally. The static site serves its own art, effects, fonts and English word list. The dictionary loads only for timed word games. This project uses no account, game server, analytics or cross-device synchronization.

This browser's local storage holds player settings, favorites, the last 100 results, and match positions including hidden information. The pass screen keeps the board out of sight during a handoff. Players share access to the same browser storage. Use a made-up answer for 20 Questions. Changing the names relabels the current seats. The scoreboard counts results by seat.

Use a modern browser with JavaScript, Canvas, Pointer Events and dialog support. Audio uses Web Audio after user interaction. Small screens work best in portrait orientation. The rules are designed for quick local matches and include simplified pool, sports, and card rules.

### Development

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

To verify the production build locally, run

```sh
npm run build
npx playwright install chromium firefox webkit
npm test
npm run preview
```

Playwright starts a local preview for tests. To test an existing deployment, set `PLAY_URL` to the full site URL including the trailing slash. Tests cover launch, touch controls, turns, reloads, and endgame positions. The latter use prepared browser saves to reach final moves quickly.

Pushes to `main` build and publish `dist/` using GitHub Actions. The production base in `package.json` is `/game-pigeon-web/`. Change both the build and preview paths if renaming the repository, along with the test URL.

### Credits

The illustrations were made for Passplay with the built-in image generation tool. [Prompts and atlas layout](docs/illustrations.md) are included. The committed WebP covers, generated victory sound, and dictionary are ready for use. To rebuild the dictionary and notices, run `node tools/assets.mjs`. Passing four source atlas paths in order also repacks the cover art.

The boards and playfields use original CSS, SVG and Canvas drawing code. Short interactive effects use Web Audio. Sound generated the victory effect. Passplay uses chess.js, Lucide, Fredoka, Nunito and an-array-of-english-words. See the [third-party notices](public/licenses.txt).
