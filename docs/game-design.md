# Game design

The idea is one sentence: *you are hidden in plain sight, and every mistake you make looks like one.* Everybody looks at the same screen, and the thing to find out is who of the people on the sofa is which box.

## A game

```
lobby → rules → ( card → [twist] → hide → play → reveal → board ) × each player as inspector
              → card → twist → hide → final → reveal → board → awards → podium → lobby
```

Each phase lasts at least a minimum time, and until Jacek has finished speaking plus 0.9 seconds of silence. If nobody is listening, an estimate of how long the line takes is used.

| Phase | Seconds |
| --- | ---: |
| rules (each of four) | 4.5 or more |
| card, twist, hide | 5, 5.5, 6 or more |
| play | 70 |
| final | 75 |
| reveal, board | 7, 8.5 or more |
| awards, podium | 9, 13 or more |

## Movement

The floor is 1600 × 900 units; boxes stay within x 60–1540, y 250–850. Every box walks at 170 units a second and reaches that speed, or stops, in a tenth of a second. A hop takes 0.55 seconds; a hop pressed shortly before landing is remembered.

Ordinary boxes wander: mostly to a snack, sometimes anywhere, and then wait for a while. This is the noise in which players hide. A player who walks straight to one snack after another and always stops for 1.2 seconds is easy to find.

## Orders

| Order | Time to obey | |
| --- | ---: | --- |
| Freeze | 5.5 s | Moving after the first 2.4 seconds counts as disobeying |
| Hop | 4.8 s | Hop once |
| Left, right | 10.5 s | Be in that part of the floor at the end |
| Middle | 9 s | The same |

- Boxes react after 0.5 to 2.2 seconds, each at a different moment. So being a little late is normal, and being exact is not suspicious either.
- 6% of ordinary boxes ignore an order (3% in the last shift). Without them, one order would prove everything.
- Between two orders there are at least 10 seconds in a shift, and 6 in the last one. An order never interrupts Jacek, and none comes when there is no time left to follow it.
- The times are long enough for a box to cross the whole floor. A test makes sure of that.

## Twists

The first shift is plain and teaches the game: phones even repeat each order. After that, phones only say that there *is* an order, and every shift has one twist. `planTwists()` in `src/twists.js` picks them: never the same one twice, half of them easy and then the hard ones.

| Twist | Level | Rule |
| --- | :-: | --- |
| Fresh wax | 1 | All boxes need 0.9 seconds to reach full speed or to stop. Sliding past a snack does not count as standing |
| Power cut | 1 | The screen only shows what the torch lights, and eyes. Harder for the inspector, and for anyone who looks for a crowd to hide in |
| Late delivery | 1 | One snack for everybody, 200 points. It moves when somebody takes it, or after 20 seconds. 45% of ordinary boxes go there too, as cover |
| Moving day | 2 | Every 11 to 15 seconds, but never during an order, all hidden players continue in other boxes. All boxes shake, so nobody can see between which ones |
| Jacek says | 2 | Orders without “Jacek says” are traps. The first order never is one, the second always is, later ones half of the time. Ordinary boxes ignore traps, except for the usual 6% |
| Opposite night | 2 | Left and right are swapped, and so are freeze and hop. The floor is not marked, because that would be the answer |
| No signal | 2 | The phone does not know where its box is, only the progress of a theft. Finding yourself means moving in ways that others can see |

The last shift is always played as *Jacek says*, and that twist is in every game, so that everybody has met it before. There, a trap only removes boxes that hopped. Standing still or walking left might be a coincidence.

While Jacek shouts an order he is not interrupted, because on some nights every word counts.

## Roles

**Thief.** 100 points for each snack. The next one is always somewhere else, which forces movement. The screen shows which snack was taken, which is the inspector's best clue.

**Inspector.** Everybody once, in random order. Two more cuts than there are thieves, and 1.6 seconds to change the blade, so guessing is expensive. 200 for each catch, and 200 more for all of them.

**Bait.** Nobody sits out. A caught thief gets a random new box after 2.5 seconds and now wants to be opened: 150 points, and a wasted blade. So the most suspicious box may be a trap.

**The last shift.** Everyone hides, snacks count double, and Jacek opens each box that breaks an order, animal or not. 300 points for surviving. It is worth enough to change the order on the podium.

## Robots

*Add a robot* fills empty boxes, so the game can be tried alone. A robot thief is an ordinary box that now and then has an errand. A robot inspector picks a thief in 45% of its tries and any other box otherwise. A person who joins a full lobby takes a robot's place.

## When a phone goes to sleep

The box then steers itself and hides its owner until they return, with the same score. If the inspector is gone for 8 seconds, the shift ends.
