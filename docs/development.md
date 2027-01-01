# Development

Node.js 22 or newer. There is nothing to install.

```bash
npm start                # the game on http://localhost:4242
npm test                 # everything except the browser test, about 15 seconds
npm run test:browser     # needs Chrome
npm run build            # the serverless version, in site/
```

## Settings

| Variable | |
| --- | --- |
| `PORT` | Port, 4242 by default |
| `JP_URL` | The address in the QR code, if the computer guesses wrong |
| `JP_SPEED=6` | Plays the game six times as fast, for testing |
| `JP_VOICE=off` | Does not start the neural voice |
| `JP_KOKORO=bm_lewis` | Another Kokoro voice. Record all lines again with `npm run voice:record -- --all` |
| `JP_BROKER` | For `npm run build`: a broker of your own |
| `CHROME` | For `npm run test:browser`: where Chrome is |

`/play?seat=2` is a second player in the same browser. Arrow keys and space work as well as fingers.

## Tests

| File | Checks |
| --- | --- |
| `test/game.test.js` | Whole games with 5 to 8 robots, points, orders, roles, sleeping phones, and that the screen never learns who is who |
| `test/twists.test.js` | Each of the seven twists, and the order in which they come |
| `test/host.test.js` | Connections: joining, returning, removing, and what each side is told |
| `test/server.test.js` | Eight phones over the real network address, and broken or hostile messages |
| `test/music.test.js` | Complete bars, playable notes, tuning, no clipping |
| `test/voice.test.js` | Every line is recorded, and Polish is spelled out correctly |
| `test/qr.test.js` | QR codes, read back by a decoder |
| `test/site.test.js` | The built site is complete and works from any folder |
| `test/browser/` | A party without a server: room codes, two phones over WebRTC, a reload, a shift |

## Publishing

Every push to `main` is tested and then published to GitHub Pages by `.github/workflows/ci.yml`. For a fork, choose *GitHub Actions* under Settings → Pages → Source.

A QR code holds 53 characters. If the address of your site is longer, the lobby shows the address and the room code without a QR code.

## Changing things

- **What Jacek says:** `src/lines.js`, then `npm run voice:record`. A test fails if a recording is missing.
- **Rules and points:** the constants at the top of `src/game.js` and `src/world.js`. Please also update [game-design.md](game-design.md).
- **A new twist:** its words in `src/twists.js`, a line `twist_…` in `src/lines.js`, what it does in `src/game.js`, a picture in `twistArt()` in `public/art.js`, and a test.
- **Music:** `public/tunes.js`. Wrong bar lengths are reported at once.
- **Messages:** keep [protocol.md](protocol.md) up to date.
