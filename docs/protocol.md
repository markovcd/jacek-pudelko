# Protocol

Messages are JSON objects with a type `t`. They are the same over WebSocket (`/ws`) and over a WebRTC data channel. The first message says who is there.

## Big screen

**Sends**

| Message | Meaning |
| --- | --- |
| `{t:'screen'}` | First message. Over WebRTC it is ignored: only the page that hosts the game can be a screen |
| `{t:'ack', id}` | Line `id` has been spoken |
| `{t:'start'}` `{t:'stop'}` `{t:'skip'}` | Start, end the game, skip the rules |
| `{t:'robot'}` `{t:'remove', id}` | Add a robot, remove a player |

**Receives**

| Message | Meaning |
| --- | --- |
| `{t:'hello', stations, field, join, speaksNames, line}` | Once. `join` is a list of `{url, qr, code?}`; `qr` is rows of `0` and `1` |
| `{t:'join', d}` | The addresses have changed |
| `{t:'state', d}` | The whole view, after every change: phase, players, scores, blades, `twist` (`{id, title, text}` or null) and `hot` (the only station with a snack, or null) |
| `{t:'f', s, d:{b, c, t}}` | About 60 times a second. `s`: time in ms. `b`: boxes as `[id, x, y, moving, hop]`, hop from 100 down to 0. `c`: crosshair as `[x, y, targetBox or -1, jammed]` or null. `t`: seconds left or null |
| `{t:'line', d:{id, text, shout, ms}}` | Jacek says something. `shout` means through the megaphone |
| `{t:'order', d:{type, text, zone, time, grace}}` | An order begins. `d` is null when it is over |
| `{t:'open', d:{box, x, y, kind, id}}` | A box is cut open. `kind` is `caught`, `bait` or `empty` |
| `{t:'snack', d}` | The snack with this index was stolen. Not by whom |
| `{t:'reveal', d:[{box, id, role}]}` | The shift is over: who was where |
| `{t:'trap'}` | The order that is just ending was one that nobody should have followed |
| `{t:'shuffle'}` | Moving day: everybody has another box now. Not which |
| `{t:'phase', d}` `{t:'world'}` `{t:'sound', d}` | A phase begins, all boxes are new, a box hops |

## Phone

**Sends**

| Message | Meaning |
| --- | --- |
| `{t:'join', name}` | First message of a new player |
| `{t:'back', token}` | First message of one who returns |
| `{t:'ready'}` | Ready, or not ready after all |
| `{t:'move', a}` | Walk in direction `a` (radians, 0 is right, clockwise), or stop (null). Only sent when it changes |
| `{t:'hop'}` | Hop |
| `{t:'aim', x, y}` `{t:'open'}` | Inspector: move the crosshair by this much, cut |

**Receives**

| Message | Meaning |
| --- | --- |
| `{t:'welcome', token, stations, field}` | Accepted. The token is this player's key for coming back |
| `{t:'error', text}` | Not accepted, and why |
| `{t:'gone'}` | This player no longer exists. Join again |
| `{t:'state', d}` | What this player may know, after every change. `order.type` is null from the second shift on |
| `{t:'w', d:{x, y, d, t, j}}` | 20 times a second while hiding: own position, progress of a theft from 0 to 1, seconds left, blade jammed |
| `{t:'buzz', d}` | Something happened to you: `snack`, `caught`, `bait` or `moved` |

## Safety

Input from phones is never trusted. Numbers must be finite, names are cleaned and cut to 12 characters, messages over 4 KB end the connection or are dropped, and only the inspector's phone can aim. The WebSocket server only accepts pages that it served itself. The broker for WebRTC is described in [architecture.md](architecture.md#without-a-server).
