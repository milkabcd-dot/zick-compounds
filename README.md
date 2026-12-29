# זיק: רובוט התרכובות (3D)

Open `index.html` in a browser. There is no build step and it needs no internet connection.

| Path | What it holds |
| --- | --- |
| `js/content.js` | Questions, answers, explanations for wrong answers, element names and colours |
| `js/onboarding.js` | The swipeable intro pages and their text |
| `js/infographics.js` | Drawn explanations |
| `js/ui.js`, `css/style.css` | Question sheet, HUD, report, end screen |
| `js/game.js` | Rules, controls, camera, transitions |
| `js/models.js`, `js/world.js` | 3D objects and the planet |
| `js/fx.js`, `js/audio.js` | Particles, shake, slow motion, sound |
| `assets/img` | Illustrations rendered from the 3D models by `tools/render.html` |
| `original/index.html` | The 2D version of the game, also used as a fallback when 3D is unavailable |

Third party: three.js (MIT, `vendor/`), Rubik font (SIL OFL 1.1, `assets/fonts`).
