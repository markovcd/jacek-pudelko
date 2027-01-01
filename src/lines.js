const pick = (list) => list[Math.floor(Math.random() * list.length)];

export const LINES = {
  // For the opening film. public/filmscore.js says when each is heard.
  intro: ['Every night, my warehouse goes dark.', 'Every night, somebody steals the snacks.', 'But tonight, one box says no.', 'One of these boxes is you.'],
  filmOrder: ['Freeze!'],
  welcome: [
    'Good evening. I am Jacek Pudełko. I am a box. I run this warehouse at night.',
    'Welcome to the night shift. I am Jacek Pudełko. Please do not lean on me.',
  ],
  again: ['Same warehouse. Same snacks. Same disappointing animals.', 'Back to the start. I have counted the pickles. Twice.'],
  rules: [
    'Here is the situation. Animals are stealing snacks from my warehouse. The animals are you.',
    'You hide inside a cardboard box. All the boxes look the same. Your phone knows which one is yours.',
    'Walk to your snack, and stand still to grab it. But one of you is the inspector, with a box cutter.',
    'And when I shout an order, every real box obeys. So if you do not, everyone will see it.',
  ],
  ready: ['Lights out. Get in your boxes.', 'Lights out. Shuffle, please.', 'Lights out. No squeaking.'],
  go: ['Lights on. Behave like cardboard.', 'Lights on. Be a box.', 'Lights on. Look stackable.'],
  caught: ['That was no box.', 'There is an animal in my packaging!', 'Got one. It had crumbs on it.', 'I knew it. Boxes do not blink.'],
  empty: ['That was an honest box. He had a family.', 'Packing peanuts. Well done. You sweep.', 'Wrong. That box worked here for nine years.', 'Empty. Like your career as an inspector.'],
  bait: ['That one was bait! You have been fooled by an animal.', 'Bait! Wonderful. I almost feel emotions.'],
  allCaught: ['Every animal is caught. The cheese is safe.', 'All of them! Inspector, I may cry. I must not. I am cardboard.'],
  noScans: ['No more blades. The rest of them got away.', 'The box cutter is finished. The thieves are not.'],
  time: ['Time is up. Everybody out of the boxes.', 'The shift is over. Show me your faces.'],
  noThieves: ['That is the end of the shift. I have seen better. I have also been better.'],
  finale: ['Last shift. No inspector. Tonight, I am watching you myself. Snacks are worth double. Disobey me, and you are out.'],
  jacekCaught: ['You! Out!', 'I said what I said. Out!', 'Recycled!', 'That one. Gone!'],
  finalEnd: ['Enough! The sun is up, and my shelves are empty.'],
  awards: ['Before we crown anybody, some awards. They are made of tape.'],
  freeze: ['Freeze! Nobody moves!', 'Stop! I am counting you!', 'Nobody move! Who burped?'],
  hop: ['Hop! All boxes, hop!', 'Jump! Now!', 'Show me a hop!'],
  left: ['Everybody to the left!', 'Left side! All of you!'],
  right: ['Everybody to the right!', 'Right side! Go!'],
  middle: ['Everybody to the middle!', 'Into the middle! Now!'],
  // What is wrong tonight. See src/twists.js.
  twist_ice: ['Somebody waxed my floor. It was me. Enjoy.'],
  twist_dark: ['The power is out. I can see nothing. I like it.'],
  twist_rush: ['The delivery is late. There is only one snack at a time. It is worth double. Please do not fight.'],
  twist_moving: ['It is moving day. From time to time, you will wake up in a different box. So do I.'],
  twist_says: ['Listen carefully. Only obey when I say: Jacek says. Otherwise, do nothing.'],
  twist_opposite: ['Tonight, I mean the opposite. Left is right. Freeze means hop, and hop means freeze. I am very tired.'],
  twist_blind: ['The phones have no signal. Nobody will tell you which box you are. Good luck finding yourself.'],
  twist_final: ['And remember. Only obey when Jacek says.'],
  says_freeze: ['Jacek says: freeze!', 'Jacek says: nobody moves!'],
  says_hop: ['Jacek says: hop!', 'Jacek says: jump!'],
  says_left: ['Jacek says: everybody to the left!'],
  says_right: ['Jacek says: everybody to the right!'],
  says_middle: ['Jacek says: into the middle!'],
  // For when names cannot be recorded. The screen shows who is meant.
  inspector: ['We have an inspector. Everybody else, be cardboard.', 'That one has the box cutter. I am also nervous.', 'Here is the inspector. Look innocent, everyone.'],
  winner: ['The king of the cardboard! Take a bow. Then put back my cheese.', 'We have a winner! Employee of the month. Also, you are fired.'],
  tie: ['A tie! You must all share one box.'],
};

export const say = (key) => pick(LINES[key]);

const inspectorLines = (name) => [
  `The inspector is ${name}. Everybody else, be cardboard.`,
  `${name} has the box cutter. I am also nervous.`,
  `Tonight's inspector: ${name}. Look innocent, everyone.`,
];
export const inspectorLine = (name) => pick(inspectorLines(name));
const winnerLines = (name) => [`The king of the cardboard is ${name}! Take a bow. Then put back my cheese.`, `${name} wins! Employee of the month. Also, you are fired.`];
export const winnerLine = (names) => (names.length === 1
  ? pick(winnerLines(names[0]))
  : `A tie! ${names.slice(0, -1).join(', ')} and ${names.at(-1)} must share one box.`);

/** Every line that never changes. These are recorded in public/voice. */
export const fixedLines = () => Object.values(LINES).flat();

/** Everything Jacek may say about one player, so that it can be recorded as soon as they join. */
export const personalLines = (name) => [...inspectorLines(name), ...winnerLines(name)];

const SHOUTS = new Set(['freeze', 'hop', 'left', 'right', 'middle', 'jacekCaught', 'says_freeze', 'says_hop', 'says_left', 'says_right', 'says_middle'].flatMap((k) => LINES[k]));
const FILM = new Set(LINES.intro);
/** Orders are quick, the film is slow. */
export const speedOf = (text) => (SHOUTS.has(text) ? 1.12 : FILM.has(text) ? 0.88 : 1);
