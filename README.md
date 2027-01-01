# 📦 Jacek Pudełko

**A party game for 5 to 8 players. Everybody hides in identical cardboard boxes, on one big screen. Each phone is a controller.**

### [▶ Play it now](https://markovcd.github.io/jacek-pudelko/)

Open the link on a TV or a laptop, click *Start the night shift*, and let everybody scan the code. There is nothing to install.

![The warehouse during a shift](docs/images/shift.jpg)

Night in a warehouse. Thirty boxes shuffle about. Most of them are boxes. Some of them are animals with a serious snack problem, and one of those is you. Jacek Pudełko, the night manager, is also a box. He has a moustache, a megaphone, and no patience.

| The opening film | On your phone |
| --- | --- |
| ![Jacek shouts "Freeze!"](docs/images/film.jpg) | ![The thief's controls](docs/images/phone.jpg) |

## How to play

- **Thieves** see on their phone which box is theirs and which snack to steal. Walk there and stand still for a moment. The screen shows *what* was stolen, never by whom.
- **The inspector** (everybody is, once) aims with a thumb and cuts open boxes that behave like animals. Every wrong box costs a blade.
- **Jacek shouts orders:** freeze, hop, left, right, middle. Real boxes obey. If you do not, everybody will see it.
- **Caught?** You are bait now. You get a new box, and points if the inspector falls for you.
- **Every night is different.** From the second shift on, something is wrong: see below.
- **The last shift** has no inspector. Jacek watches by himself, and whoever disobeys is out. But only orders that begin with “Jacek says” count.

| | Points |
| --- | ---: |
| Steal a snack (late delivery, last shift) | 100 (200) |
| Still hidden at the end of a shift (of the last one) | 100 (300) |
| Inspector: catch a thief | 200 |
| Inspector: catch them all | +200 |
| Bait: get opened | 150 |

### What may go wrong tonight

| | |
| --- | --- |
| **Fresh wax** | The floor is slippery, and every box slides |
| **Power cut** | Only the inspector's torch gives light |
| **Late delivery** | One snack at a time, worth double, and everybody wants it |
| **Moving day** | Now and then, you wake up in a different box |
| **Jacek says** | Only obey orders that begin with “Jacek says” |
| **Opposite night** | Left means right, freeze means hop |
| **No signal** | The phone does not show which box is you |

Each comes at most once per game, and the easier ones come first.

Fewer than five people? *Add a robot* fills the empty boxes. Zasady po polsku: [docs/zasady.md](docs/zasady.md).

## Two ways to run it

**In the browser.** The [link above](https://markovcd.github.io/jacek-pudelko/) is all you need. The game runs inside the page on the big screen, so keep that page open and in front. Phones connect to it directly; the same Wi-Fi works best.

**From your own computer**, for a home network without internet. This needs [Node.js](https://nodejs.org) 22 or newer, and no packages.

```bash
git clone https://github.com/markovcd/jacek-pudelko.git
cd jacek-pudelko
npm start
```

Then open <http://localhost:4242> on the big screen. Phones on the same Wi-Fi scan the code.

Jacek can also say the players' names, with a neural voice that runs on your computer: `npm run voice:install` (about 750 MB).

### If a phone cannot connect

- Both must be on the same network, and not on a guest network, which often keeps devices apart.
- With `npm start`, type the address with `http://`, not `https://`. Allow Node.js if the firewall asks.
- In the browser version, some company and mobile networks block direct connections. Use Wi-Fi, or `npm start`.
- Switch off a VPN on the phone.

## What is inside

Everything is made for this game: the drawings are code, the music is calculated note by note, and the 3D film is painted on a canvas. `npm start` has no dependencies; the browser version uses only PeerJS.

| | |
| --- | --- |
| [Architecture](docs/architecture.md) | How the parts fit together, with and without a server |
| [Game design](docs/game-design.md) | The rules in detail, all the numbers, and the reasons for them |
| [Protocol](docs/protocol.md) | Every message between screen, phones and game |
| [Sound and pictures](docs/sound-and-pictures.md) | The band, the voice, the film and the drawings |
| [Development](docs/development.md) | Tests, settings, publishing, and how to change things |

```bash
npm test              # rules, connections, music, voice, QR codes, the built site
npm run test:browser  # a whole party without a server, in Chrome
```

## Credits

The voice is [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0). In the browser version, screen and phones find each other through [PeerJS](https://peerjs.com) (MIT) and its public broker.
