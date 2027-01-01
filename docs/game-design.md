# Game design

The idea is one sentence: *you are hidden in plain sight, and every mistake you make looks like one.* Everybody looks at the same screen, and the thing to find out is who of the people on the sofa is which box.

## A game

```
lobby → rules → ( card → hide → play → reveal → board ) × each player as inspector
              → card → hide → final → reveal → board → awards → podium → lobby
```

Each phase lasts at least a minimum time, and until Jacek has finished speaking plus 0.9 seconds of silence. If nobody is listening, an estimate of how long the line takes is used.

| Phase | Seconds |
| --- | ---: |
| rules (each of four) | 4.5 or more |
| card, hide | 5, 6 or more |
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

## Roles

**Thief.** 100 points for each snack. The next one is always a different one, which forces movement. The screen shows which snack was taken, which is the inspector's best clue.

**Inspector.** Everybody once, in random order. Two more cuts than there are thieves, and 1.6 seconds to change the blade, so guessing is expensive. 200 for each catch, and 200 more for all of them.

**Bait.** Nobody sits out. A caught thief gets a random new box after 2.5 seconds and now wants to be opened: 150 points, and a wasted blade. So the most suspicious box may be a trap.

**The last shift.** Everyone hides, snacks count double, and Jacek opens each box that breaks an order, animal or not. 300 points for surviving. It is worth enough to change the order on the podium.

## Robots

*Add a robot* fills empty boxes, so the game can be tried alone. A robot thief is an ordinary box that now and then has an errand. A robot inspector picks a thief in 45% of its tries and any other box otherwise. A person who joins a full lobby takes a robot's place.

## When a phone goes to sleep

The box then steers itself and hides its owner until they return, with the same score. If the inspector is gone for 8 seconds, the shift ends.
