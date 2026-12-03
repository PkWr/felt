# Felt

Felt is a motion tool for the Felt research project (Patrick Walker and Agnete Samdahl). It reads a moving body as wool through the stages of wet felting (card, lay out, wet, rub, full), with free modes alongside, and runs on a laptop, a phone or the six walls of an Igloo immersive room. Its interface follows [Spot](https://github.com/PkWr/spot).

## Open it

| | |
|---|---|
| App (matches your device) | `index.html` |
| Igloo walls (11520 × 1038) | `index.html?stage=igloo` |
| Igloo preview on a laptop | `index.html?stage=igloo&preview` |
| About & credits | `about.html` |

## Using it

- **V** camera · **Z** zoom · **C** controls · **P** pause · **A** run the process · **X** clear · **K** skeleton · **F** fullscreen · **D** info panel · **1–8** stages and modes · **9 / 0 / W / S** Keratin / Lanolin / Shed / Sound (resistances, stackable)
- A bar at the bottom (Camera · Motion file · Process · Clear · Controls · About) appears when you move the mouse or tap.
- **Keep layers** stops all fading; **Cycle dyes** changes colour on a timer without clearing, so passes build up in layers.

## Motion data

- Default: a synthetic performer working in place (steps, sway, arm gestures). It is scripted, not real capture.
- **Device camera (V):** body and hand tracking in the browser with MediaPipe Tasks Vision 0.10.21 (`vendor/mediapipe/`, self-hosted with its pose-lite and hand models, so it also works offline on the Igloo machine). Needs https or localhost, and a local web server rather than opening the file directly.
- **BVH files:** load from the Body tab or drop onto the picture. Nothing is uploaded.
- **Live:** call `felt.push(points)` each frame with joints as `[x, y, z]` in metres, y up, viewer at the origin. A relay from the mocap system is still to be built.

## What's in the folder

| File | What it is |
|---|---|
| `index.html`, `app.js`, `style.css` | The app. `style.css` is Spot's, with a short Felt section at the end |
| `settings.js` | Every control (label, range, default) and the panel builder, in the same shape as Spot's |
| `about.html` | About & credits, also shown in the yellow side strip |
| `vendor/fonts/` | IBM Plex Mono italic (SIL OFL) |
| `vendor/mediapipe/` | MediaPipe Tasks Vision bundle, wasm and models (Apache-2.0) |

No build step: the files are served as they are, for example by GitHub Pages.

## Licence

© 2026 Patrick Walker — all rights reserved. See [LICENSE.md](LICENSE.md).
