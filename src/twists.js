// From the second shift on, every night has something wrong with it. Each twist is used once per game,
// and the easier ones come first. What they do is in game.js and world.js; what they look like, in public/.
export const TWISTS = {
  ice: { level: 1, title: 'Fresh wax', text: 'The floor is slippery. Every box slides.', hint: 'Slippery floor! Brake early.' },
  dark: { level: 1, title: 'Power cut', text: 'The lamps are off. Only the inspector has a torch.', hint: 'It is dark. Only the torch can see you.' },
  rush: { level: 1, title: 'Late delivery', text: 'There is only one snack at a time. It is worth double, and everybody wants it.', hint: 'One snack for everybody. Double points!' },
  moving: { level: 2, title: 'Moving day', text: 'Now and then, every animal wakes up in a different box.', hint: 'Keep an eye on the map: you may be moved.' },
  says: { level: 2, title: 'Jacek says', text: 'Only obey if the order begins with “Jacek says”. Otherwise, do nothing.', hint: 'Only obey “Jacek says…”' },
  opposite: { level: 2, title: 'Opposite night', text: 'Left means right. Freeze means hop, and hop means freeze.', hint: 'Do the opposite of every order!' },
  blind: { level: 2, title: 'No signal', text: 'The phones have lost the map. Find out by yourself which box is you.', hint: 'Which box is you? Walk, and watch the big screen.' },
};

const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const level = (n) => Object.keys(TWISTS).filter((k) => TWISTS[k].level === n);

/**
 * The twist of each shift: none in the first one, then from easy to hard.
 * "Jacek says" is always among them if there is room for two hard ones, because the last shift is played that way.
 */
export function planTwists(shifts) {
  const n = Math.max(0, Math.min(Object.keys(TWISTS).length, shifts - 1));
  const easy = shuffle(level(1)).slice(0, Math.floor(n / 2));
  const others = shuffle(level(2).filter((k) => k !== 'says'));
  const hard = shuffle(['says', ...others].slice(0, n - easy.length));
  return [null, ...easy, ...hard];
}
export const FINAL_TWIST = 'says';

/** What Jacek shouts on opposite night, and what real boxes do then. */
export const OPPOSITE = { left: 'right', right: 'left', freeze: 'hop', hop: 'freeze' };
