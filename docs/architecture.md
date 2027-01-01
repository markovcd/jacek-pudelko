# Architecture

One program decides everything: where each box is, who is hiding, who was caught. Screens and phones only show what they are told and send what people do. This program is the `Host`, and it can run in two places.

```
  npm start                                  GitHub Pages

  ┌───────────── server.js ─────────────┐    ┌──────── the big screen's page ────────┐
  │  Host ── Game ── World              │    │  tv.js ── local.js ── Host ── Game …  │
  └──┬───────────────────────────────┬──┘    └───────────────────┬───────────────────┘
     │ WebSocket                     │ WebSocket                 │ WebRTC, direct
  tv.js (big screen)          phone.js × 8                 phone.js × 8
```

## The parts

| File | What it does |
| --- | --- |
| `src/world.js` | The boxes: walking, hopping, obeying orders. Knows nothing about players' names or points |
| `src/game.js` | The rules: phases, roles, points, robots. Only moves when `tick(dt)` is called |
| `src/twists.js` | What changes from shift to shift |
| `src/lines.js` | Everything Jacek says |
| `src/host.js` | Who is connected, and what each of them is sent |
| `src/qr.js` | QR codes (version 3, up to 53 bytes) |
| `server.js`, `src/ws.js`, `src/speech.js` | Only with `npm start`: pages, WebSockets, and recording lines with names |
| `public/link.js` | Connects a page to the game, in whichever way the site needs |
| `public/local.js`, `public/peer.js`, `public/vendor/` | Only without a server: the host inside the page, and WebRTC by PeerJS |
| `public/tv.*`, `public/phone.*` | The two pages |
| `public/scene.js`, `art.js`, `intro.js` | The warehouse, all drawings, and the opening film |
| `public/audio.js`, `band.js`, `tunes.js`, `filmscore.js` | Playback, instruments, and the music |
| `voice/` | Optional: the neural voice, in a process of its own |
| `scripts/` | Builds the site, records lines, installs the voice |

`src/game.js`, `world.js`, `twists.js`, `lines.js`, `host.js` and `qr.js` run in Node and in browsers, so they use nothing that only one of them has.

## Rules this design follows

**The screen must not know who is who.** Everyone can see it, and a curious player could look into its messages. So `screenView()` never says which box belongs to whom, and a phone is only told about its own box. A test checks this.

**Boxes must not give themselves away.** People, robots and ordinary boxes all move through the same code in `World.step()`: the same speed, acceleration and turning. The screen draws all of them in the same way, blinking included.

**The game only moves by `tick(dt)`.** There are no timers in the rules. That is why the tests can play whole games in about a second.

**Smoothness comes from the receiving end.** The host sends positions about 60 times a second, each with a time stamp. The screen shows them 40 ms late and fills in between two known positions, so that uneven arrival is not visible. A phone moves its own dot at once and lets the host's answer correct it.

## Without a server

GitHub Pages only serves files. `npm run build` copies `public/` and the shared part of `src/` into `site/` and marks the pages with `<meta name="jacek-host" content="browser">`. With that mark:

1. The big screen starts a `Host` inside its own page and picks a room code of five characters.
2. With the PeerJS library, it registers the code with a *broker*, the public one of that project.
3. A phone opens `…/play#CODE` and sends the broker an offer for that code. Both sides exchange what WebRTC needs to find a path.
4. From then on, everything goes directly from phone to screen, encrypted. The phone leaves the broker.

What others can see: the broker and a public STUN server (Google's) learn the IP addresses of screen and phones, as any website does. Names and the game itself do not pass through them. To use a broker of your own, run [peerjs-server](https://github.com/peers/peerjs-server) and build with `JP_BROKER=wss://your.host/path npm run build`.

Limits: the party ends when the page on the big screen is closed, and browsers slow pages down that are not visible. There is no relay (TURN) server, so phones on networks that forbid direct connections cannot join.
