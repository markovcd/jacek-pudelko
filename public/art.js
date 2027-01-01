// Every picture in the game is drawn here, once, for the big screen and the phones alike.
export const INK = '#1b1410';
export const KRAFT = { light: '#eabf85', mid: '#d09a58', dark: '#a8713a', deep: '#6d4320', tape: '#f4e3b8' };

const shade = (id, light, dark, mid) => `<radialGradient id="${id}" cx=".36" cy=".26" r=".85"><stop offset="0" stop-color="${light}"/>${mid ? `<stop offset=".5" stop-color="${mid}"/>` : ''}<stop offset="1" stop-color="${dark}"/></radialGradient>`;
const eye = (x, y, r) => `<g class="eye"><circle cx="${x}" cy="${y}" r="${r}" stroke="none"/><circle cx="${x + r * 0.34}" cy="${y - r * 0.36}" r="${r * 0.4}" fill="#fff" stroke="none"/><circle cx="${x - r * 0.36}" cy="${y + r * 0.4}" r="${r * 0.18}" fill="#fff" stroke="none" opacity=".8"/></g>`;
const eyes = (x1, x2, y, r = 7) => eye(x1, y, r) + eye(x2, y, r);
const blush = (x1, x2, y, color = '#ff5d5d') => `<g fill="${color}" stroke="none" opacity=".38"><ellipse cx="${x1}" cy="${y}" rx="8" ry="5"/><ellipse cx="${x2}" cy="${y}" rx="8" ry="5"/></g>`;
const shine = (x, y, rx = 11, ry = 5, turn = -28) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${turn} ${x} ${y})" fill="#fff" stroke="none" opacity=".42"/>`;

/** Eight thieves. Each has its own shape as well as its own colour. */
export const ANIMALS = [
  { name: 'Cat', color: '#ff8b2b', tones: ['#ffc06a', '#e25f12', '#ff8b2b'], art: (f) => `<path d="M16 46 L12 7 Q14 4 18 7 L40 23 H60 L82 7 Q86 4 88 7 L84 46 Q92 92 50 93 Q8 92 16 46 Z" fill="${f}"/><path d="M19 15 L21 33 L33 25 Z M81 15 L79 33 L67 25 Z" fill="#ffb3a0" stroke-width="3"/><path d="M43 25 v11 M50 23 v16 M57 25 v11" fill="none" stroke="#9c3d06" stroke-width="5"/>${shine(30, 37)}${eyes(33, 67, 53, 8)}${blush(24, 76, 67)}<ellipse cx="50" cy="74" rx="17" ry="12" fill="#ffe9cf" stroke="none"/><path d="M45 65 h10 l-5 6 Z" fill="#c33a4d" stroke-width="3"/><path d="M50 71 q-7 9 -13 3 M50 71 q7 9 13 3" fill="none" stroke-width="4"/><path d="M4 60 l17 4 M5 75 l17 -3 M96 60 l-17 4 M95 75 l-17 -3" fill="none" stroke-width="3"/>` },
  { name: 'Frog', color: '#6cc43c', tones: ['#b9ef72', '#3c9426', '#6cc43c'], art: (f) => `<path d="M8 62 Q6 34 22 31 Q15 7 34 7 Q47 7 47 27 H53 Q53 7 66 7 Q85 7 78 31 Q94 34 92 62 Q88 93 50 93 Q12 93 8 62 Z" fill="${f}"/><circle cx="33" cy="24" r="12" fill="#fff" stroke-width="4"/><circle cx="67" cy="24" r="12" fill="#fff" stroke-width="4"/>${eyes(35, 65, 25, 6.5)}<path d="M26 79 Q50 92 74 79 Q66 89 50 90 Q34 89 26 79 Z" fill="#e3f7b0" stroke="none"/>${shine(22, 46)}<path d="M19 58 Q50 86 81 58" fill="none" stroke-width="5"/><path d="M15 55 q3 4 6 4 M85 55 q-3 4 -6 4" fill="none" stroke-width="4"/>${blush(23, 77, 72)}<circle cx="45" cy="50" r="1.6"/><circle cx="55" cy="50" r="1.6"/>` },
  { name: 'Pig', color: '#ff9dbb', tones: ['#ffd0dd', '#ee6f97', '#ff9dbb'], art: (f) => `<path d="M17 32 L9 11 Q9 7 14 8 L38 18 Q50 15 62 18 L86 8 Q91 7 91 11 L83 32 Q97 52 88 72 Q78 93 50 93 Q22 93 12 72 Q3 52 17 32 Z" fill="${f}"/><path d="M16 15 L22 29 L32 21 Z M84 15 L78 29 L68 21 Z" fill="#e0507f" stroke="none"/>${shine(30, 31)}${eyes(30, 70, 45, 7.5)}${blush(18, 82, 62, '#e8225f')}<ellipse cx="50" cy="63" rx="20" ry="14.5" fill="#ff7da4"/><ellipse cx="45" cy="57" rx="9" ry="3" fill="#fff" stroke="none" opacity=".4"/><ellipse cx="43" cy="64" rx="3.6" ry="5.6" stroke="none"/><ellipse cx="57" cy="64" rx="3.6" ry="5.6" stroke="none"/><path d="M40 83 q10 6 20 0" fill="none" stroke-width="4"/>` },
  { name: 'Goose', color: '#f7f7f2', tones: ['#ffffff', '#c6cfd6', '#f4f5f2'], art: (f) => `<path d="M24 93 V36 Q24 7 50 7 Q76 7 76 36 V93 Z" fill="${f}"/><path d="M44 9 Q40 -1 47 2 Q50 -3 54 3 Q61 0 56 9" fill="#fff" stroke-width="4"/>${shine(37, 22)}${eyes(37, 63, 35, 7.5)}<path d="M37 24 l-9 4 M63 24 l9 4" fill="none" stroke-width="5"/><path d="M27 50 Q50 38 73 50 L67 64 Q50 73 33 64 Z" fill="#ff9a24"/><path d="M32 51 Q50 42 62 47" fill="none" stroke="#ffd08a" stroke-width="4"/><path d="M30 57 Q50 62 70 57" fill="none" stroke-width="4"/><path d="M28 84 q11 7 22 0 q11 7 22 0" fill="none" stroke="#9fabb4" stroke-width="4"/>` },
  { name: 'Crab', color: '#ef3e2f', tones: ['#ff8c6c', '#b81c1c', '#ef3e2f'], art: (f) => `<path d="M35 46 V22 M65 46 V22" fill="none" stroke-width="7"/><circle cx="34" cy="17" r="11" fill="#fff" stroke-width="4"/><circle cx="66" cy="17" r="11" fill="#fff" stroke-width="4"/>${eyes(36, 64, 18, 6)}<path d="M21 54 Q-4 55 3 28 Q5 25 8 29 L15 40 L20 25 Q23 21 25 26 Q33 44 21 54 Z M79 54 Q104 55 97 28 Q95 25 92 29 L85 40 L80 25 Q77 21 75 26 Q67 44 79 54 Z" fill="${f}"/><path d="M10 69 Q13 42 50 42 Q87 42 90 69 Q83 93 50 93 Q17 93 10 69 Z" fill="${f}"/>${shine(30, 54, 13, 5, -18)}<g fill="#ffb199" stroke="none" opacity=".8"><circle cx="62" cy="52" r="3"/><circle cx="71" cy="57" r="2.3"/><circle cx="55" cy="50" r="2"/></g><path d="M34 70 Q50 86 66 70 Z" fill="#6b0f14" stroke-width="4"/><path d="M41 77 q9 -5 18 0 q-9 7 -18 0" fill="#ff8f8f" stroke="none"/>` },
  { name: 'Rabbit', color: '#b79cff', tones: ['#e0d3ff', '#8362dc', '#b79cff'], art: (f) => `<path d="M28 45 Q10 3 30 3 Q45 3 45 36 H55 Q55 3 70 3 Q90 3 72 45 Q87 55 83 73 Q76 93 50 93 Q24 93 17 73 Q13 55 28 45 Z" fill="${f}"/><path d="M31 11 Q39 12 39 34 Q28 24 31 11 Z M69 11 Q61 12 61 34 Q72 24 69 11 Z" fill="#ffc4dd" stroke="none"/>${shine(31, 50)}${eyes(35, 65, 57, 7.5)}${blush(25, 75, 70, '#ff3f95')}<ellipse cx="42" cy="73" rx="10" ry="7.5" fill="#f3edff" stroke="none"/><ellipse cx="58" cy="73" rx="10" ry="7.5" fill="#f3edff" stroke="none"/><path d="M45 65 h10 l-5 6 Z" fill="#e0457f" stroke-width="3"/><path d="M43 77 h14 v11 q-7 3 -14 0 Z M50 77 v11" fill="#fff" stroke-width="3.5"/>` },
  { name: 'Bear', color: '#3fa4e8', tones: ['#93d3ff', '#1b69b3', '#3fa4e8'], art: (f) => `<circle cx="21" cy="23" r="15" fill="${f}"/><circle cx="79" cy="23" r="15" fill="${f}"/><circle cx="21" cy="23" r="7" fill="#bfe5ff" stroke="none"/><circle cx="79" cy="23" r="7" fill="#bfe5ff" stroke="none"/><path d="M9 55 Q9 16 50 16 Q91 16 91 55 Q91 93 50 93 Q9 93 9 55 Z" fill="${f}"/>${shine(31, 31, 14, 6)}${eyes(31, 69, 47, 7.5)}${blush(20, 80, 61)}<ellipse cx="50" cy="69" rx="21" ry="17" fill="#e4f4ff" stroke-width="4"/><path d="M41 60 Q50 55 59 60 Q57 69 50 70 Q43 69 41 60 Z" stroke-width="3"/><ellipse cx="47" cy="61" rx="3" ry="1.5" fill="#fff" stroke="none" opacity=".7"/><path d="M50 70 v5 q-6 7 -11 2 M50 75 q6 7 11 2" fill="none" stroke-width="4"/>` },
  { name: 'Chick', color: '#ffd23a', tones: ['#fff0a0', '#f0a512', '#ffd23a'], art: (f) => `<path d="M48 17 Q38 2 33 8 M50 16 Q49 -2 56 1 M52 17 Q61 4 67 10" fill="none" stroke-width="5"/><path d="M14 60 Q0 62 3 74 Q12 78 18 72 M86 60 Q100 62 97 74 Q88 78 82 72" fill="#f5b21f"/><circle cx="50" cy="54" r="39" fill="${f}"/>${shine(33, 31, 13, 6)}${eyes(32, 68, 49, 8)}${blush(20, 80, 64, '#ff7a2b')}<path d="M36 60 Q50 46 64 60 Q50 66 36 60 Z" fill="#ff9a24" stroke-width="4"/><path d="M39 62 Q50 78 61 62 Q50 67 39 62 Z" fill="#e0641a" stroke-width="4"/>` },
];

const LINE = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" fill="${INK}"`;
const animalDefs = (i) => `<defs>${shade(`an${i}`, ANIMALS[i].tones[0], ANIMALS[i].tones[1], ANIMALS[i].tones[2])}</defs>`;
const animalArt = (i) => ANIMALS[i].art(`url(#an${i})`);
export const animal = (i, cls = '') => `<svg class="animal ${cls}" xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="-5 -5 110 104" aria-hidden="true">${animalDefs(i)}<g ${LINE}>${animalArt(i)}</g></svg>`;

/** What there is to steal, in the order of the stations. */
export const SNACKS = [
  { name: 'Pickles', art: `<path d="M24 30 H76 Q83 36 82 48 V82 Q82 94 70 94 H30 Q18 94 18 82 V48 Q17 36 24 30 Z" fill="#d9f2e4"/><g stroke-width="4"><path d="M31 46 q10 -5 12 4 l2 30 q-5 9 -13 3 Z" fill="#7fb52d"/><path d="M50 42 q11 -2 10 8 l-3 32 q-7 7 -12 0 Z" fill="#5c9a22"/><path d="M66 47 q9 1 7 10 l-4 24 q-6 6 -11 0 Z" fill="#8fc63a"/></g><g stroke="none" fill="#c8ea7a"><circle cx="37" cy="56" r="2.2"/><circle cx="38" cy="68" r="2.2"/><circle cx="53" cy="53" r="2.2"/><circle cx="51" cy="66" r="2.2"/><circle cx="67" cy="60" r="2.2"/></g><path d="M20 15 H80 V31 H20 Z" fill="#f2b21d"/><path d="M28 16 v14 M40 16 v14 M52 16 v14 M64 16 v14" stroke="#b87a06" stroke-width="3"/><path d="M26 48 V78" stroke="#fff" stroke-width="5" opacity=".9"/>` },
  { name: 'Cheese', art: `<path d="M6 54 L62 16 Q90 20 95 46 V54 Z" fill="#ffe27a"/><path d="M6 54 H95 V86 Q50 92 6 86 Z" fill="#ffc62e"/><path d="M12 53 L62 20 Q74 22 82 29" fill="none" stroke="#fff6c9" stroke-width="5"/><g fill="#e59a0c" stroke-width="4"><ellipse cx="28" cy="70" rx="9" ry="8"/><ellipse cx="57" cy="76" rx="6" ry="5"/><ellipse cx="78" cy="66" rx="8" ry="7"/><ellipse cx="62" cy="38" rx="9" ry="5"/></g>` },
  { name: 'Donuts', art: `<path d="M5 54 Q5 90 50 92 Q95 90 95 54 Z" fill="#c9843c"/><path d="M5 50 Q5 14 50 14 Q95 14 95 50 Q95 62 86 62 Q80 72 72 64 Q64 74 55 66 Q46 78 37 66 Q28 72 23 63 Q5 66 5 50 Z" fill="#ff86b4"/><ellipse cx="50" cy="43" rx="16" ry="9" fill="#7d4716"/><path d="M36 42 Q50 30 64 42" fill="none" stroke="#ffd6e6" stroke-width="4"/><g stroke-width="5.5"><path d="M20 38 l6 -5" stroke="#fff"/><path d="M33 24 l7 2" stroke="#ffe14d"/><path d="M58 22 l7 3" stroke="#5fd0ff"/><path d="M76 34 l3 6" stroke="#fff"/><path d="M74 52 l7 -2" stroke="#ffe14d"/><path d="M26 54 l6 2" stroke="#5fd0ff"/><path d="M48 58 l6 1" stroke="#fff"/></g>` },
  { name: 'Bananas', art: `<path d="M44 12 L56 9 L60 22 Q96 50 78 88 Q72 94 68 88 Q68 50 48 28 Z" fill="#ffc71f"/><path d="M44 13 L54 11 L57 24 Q74 62 48 92 Q40 96 38 89 Q54 56 42 28 Z" fill="#ffdc42"/><path d="M43 13 L52 12 L50 27 Q48 66 14 80 Q6 80 8 73 Q32 54 38 26 Z" fill="#ffe873"/><path d="M42 12 L57 8 L58 20 L41 23 Z" fill="#7a5a16"/><path d="M9 74 l6 6 M39 90 l9 2 M69 89 l9 0" stroke-width="7"/><path d="M41 34 Q36 56 22 68" fill="none" stroke="#fff8cf" stroke-width="4"/>` },
  { name: 'Pretzels', art: `<g fill="none"><path d="M26 86 Q50 60 72 34 Q86 14 64 13 Q50 13 50 32 Q50 13 36 13 Q14 14 28 34 Q50 60 74 86 M28 84 Q2 58 12 34 Q18 18 34 14 M72 84 Q98 58 88 34 Q82 18 66 14 M28 84 Q50 96 72 84" stroke-width="21"/><path d="M26 86 Q50 60 72 34 Q86 14 64 13 Q50 13 50 32 Q50 13 36 13 Q14 14 28 34 Q50 60 74 86 M28 84 Q2 58 12 34 Q18 18 34 14 M72 84 Q98 58 88 34 Q82 18 66 14 M28 84 Q50 96 72 84" stroke="#b5651d" stroke-width="12"/><path d="M14 52 Q9 38 18 26 M84 24 Q92 36 87 50 M56 50 Q66 40 72 30 M36 86 Q50 91 62 87" stroke="#eaa052" stroke-width="4"/></g><g fill="#fff" stroke="none"><circle cx="13" cy="60" r="2.8"/><circle cx="87" cy="62" r="2.8"/><circle cx="40" cy="48" r="2.8"/><circle cx="62" cy="68" r="2.8"/><circle cx="34" cy="76" r="2.8"/><circle cx="70" cy="18" r="2.8"/><circle cx="28" cy="18" r="2.8"/><circle cx="50" cy="60" r="2.8"/></g>` },
  { name: 'Pizza', art: `<path d="M8 28 Q50 2 92 28 L54 94 Q50 99 46 94 Z" fill="#ffd257"/><path d="M5 30 Q2 20 12 15 Q50 -6 88 15 Q98 20 95 30 Q92 36 84 32 Q50 14 16 32 Q8 36 5 30 Z" fill="#d48a3a"/><path d="M14 22 Q50 2 82 19" fill="none" stroke="#f6c583" stroke-width="5"/><g fill="#d9341f" stroke-width="4"><circle cx="34" cy="42" r="9"/><circle cx="62" cy="38" r="9"/><circle cx="50" cy="66" r="9"/></g><g stroke="none" fill="#ff8165"><circle cx="31" cy="39" r="2.6"/><circle cx="59" cy="35" r="2.6"/><circle cx="47" cy="63" r="2.6"/></g><path d="M45 49 q5 -5 8 1 M70 50 q3 5 -3 7" stroke="#3b8a2a" stroke-width="5" fill="none"/><path d="M34 74 q-3 9 2 11 q5 -3 2 -7" fill="#ffd257" stroke-width="4"/>` },
];
export const snack = (i, cls = '') => `<svg class="snack ${cls}" xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="-5 -5 110 110" aria-hidden="true"><g ${LINE}>${SNACKS[i].art}</g></svg>`;

const boxDefs = `<defs><linearGradient id="bxf" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#e2b074"/><stop offset="1" stop-color="#c08646"/></linearGradient></defs>`;
/** A box for the page, optionally with an animal looking out of it. */
export const peeking = (i, cls = '') => `
<svg class="peek ${cls}" viewBox="0 0 130 146" aria-hidden="true">${i === null ? '' : animalDefs(i)}${boxDefs}<g ${LINE}>
  <path d="M18 78 L30 62 H100 L112 78 Z" fill="${KRAFT.deep}"/>
  ${i === null ? '' : `<g class="head"><g transform="translate(21 2) scale(.88)">${animalArt(i)}</g></g>`}
  <path class="flap l" d="M18 78 L3 60 L18 50 L31 64 Z" fill="${KRAFT.dark}"/><path class="flap r" d="M112 78 L127 60 L112 50 L99 64 Z" fill="${KRAFT.dark}"/>
  <path d="M18 78 H112 V140 H18 Z" fill="url(#bxf)"/><path d="M104 80 h6 v58 h-6 Z" fill="${KRAFT.dark}" stroke="none"/>
  <path d="M56 78 h18 v24 l-4.500 -4 l-4.500 4 l-4.500 -4 l-4.500 4 Z" fill="${KRAFT.tape}" stroke-width="3"/>
  <g fill="none" stroke="${KRAFT.deep}" stroke-width="3.500"><path d="M84 130 v-14 m-5 5 l5 -6 l5 6 M97 130 v-14 m-5 5 l5 -6 l5 6 M78 133 h25"/></g></g></svg>`;
export const closedBox = (cls = '') => `
<svg class="boxart ${cls}" viewBox="-44 -70 88 78" aria-hidden="true">${boxDefs}<g stroke="${INK}" stroke-width="3.500" stroke-linejoin="round" fill="${INK}"><ellipse cx="-13" cy="0" rx="8" ry="5"/><ellipse cx="13" cy="0" rx="8" ry="5"/>
  <path d="M-34 -48 H18 L31 -61 H-21 Z" fill="#f0cb96"/><path d="M-13 -48 h10 l13 -13 h-10 Z" fill="${KRAFT.tape}" stroke-width="2"/><path d="M18 -4 L31 -17 V-61 L18 -48 Z" fill="${KRAFT.dark}"/><path d="M-34 -48 H18 V-4 H-34 Z" fill="url(#bxf)"/>
  <rect x="-25" y="-37" width="34" height="13" rx="6"/><g class="glint" fill="#fff" stroke="none"><circle cx="-15" cy="-30.500" r="3.400"/><circle cx="0" cy="-30.500" r="3.400"/></g></g></svg>`;

const PARTS = ['body', 'helmet', 'eyes', 'brows', 'mouth', 'tash'];
/** Jacek, or only some layers of him. */
export const jacek = (parts = PARTS) => {
  const on = (p, svg) => (parts.includes(p) ? svg : '');
  return `
<svg class="jacek" viewBox="0 0 240 232" aria-label="Jacek Pudełko"><defs>
  <linearGradient id="jkb" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#ecc084"/><stop offset="1" stop-color="#bd8242"/></linearGradient>
  ${shade('jkh', '#fff0a0', '#e9a100', '#ffd023')}<linearGradient id="jkv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8f2e"/><stop offset="1" stop-color="#e85a0c"/></linearGradient></defs>
  <g stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
  ${on('body', `<path d="M184 90 L204 78 V204 L184 220 Z" fill="${KRAFT.dark}"/>
  <path d="M28 88 H184 V220 H28 Z" fill="url(#jkb)"/>
  <path d="M28 188 H184 V220 H28 Z" fill="url(#jkv)"/><path d="M31 199 h150 v9 h-150 Z" fill="#f4ffb0" stroke="none"/><path d="M184 190 L204 176 V204 L184 220 Z" fill="#c84a08"/>`)}
  ${on('helmet', `<g class="helmet"><path d="M34 86 Q32 24 108 22 Q184 24 182 86 Z" fill="url(#jkh)"/><path d="M92 25 Q108 12 124 25 V84 H92 Z" fill="#ffe873"/><path d="M52 62 Q56 42 76 35" fill="none" stroke="#fff" stroke-width="7" opacity=".75"/><path d="M12 84 Q108 68 204 84 Q206 95 198 95 Q108 82 18 95 Q10 95 12 84 Z" fill="#f2b00a"/>
    <circle cx="108" cy="52" r="15" fill="#4d5a5e"/><circle class="lamp" cx="108" cy="52" r="9.500" fill="#fffbe0" stroke-width="3"/></g>`)}
  ${on('eyes', `<g class="lids"><circle cx="74" cy="128" r="22" fill="#fff"/><circle cx="142" cy="128" r="22" fill="#fff"/><g class="pupils" stroke="none" fill="${INK}"><circle cx="78" cy="131" r="10"/><circle cx="138" cy="131" r="10"/><g fill="#fff"><circle cx="82" cy="127" r="3.500"/><circle cx="142" cy="127" r="3.500"/></g></g></g>`)}
  ${on('brows', `<path class="brow bl" d="M46 104 Q70 96 98 110" fill="none" stroke-width="12"/><path class="brow br" d="M170 104 Q146 96 118 110" fill="none" stroke-width="12"/>`)}
  ${on('mouth', `<g class="mouth"><ellipse cx="108" cy="180" rx="21" ry="14" fill="#7d1020"/><ellipse cx="108" cy="187" rx="12" ry="5" fill="#ff7c7c" stroke="none"/></g>`)}
  ${on('tash', `<g class="tash"><path d="M108 154 Q84 138 52 158 Q36 170 26 160 Q34 186 66 182 Q96 178 108 164 Q120 178 150 182 Q182 186 190 160 Q180 170 164 158 Q132 138 108 154 Z" fill="#3a2112"/><path d="M62 164 Q84 152 100 160 M154 164 Q132 152 116 160" fill="none" stroke="#7a4c2b" stroke-width="4"/></g>`)}</g></svg>`;
};

export const cutter = (used) => `<svg class="cutter ${used ? 'used' : ''}" viewBox="0 0 60 24" aria-hidden="true"><g stroke="${INK}" stroke-width="3" stroke-linejoin="round"><path class="blade" d="M36 6 H49 L58 13 V19 H36 Z" fill="#e8f0f2"/><path d="M43 6 v13 M50 7 v12" stroke="#8d9ca1" stroke-width="2"/><rect x="2" y="3" width="38" height="18" rx="5" fill="#ef3e2f"/><path d="M8 8 h22" stroke="#ff9a86" stroke-width="3"/><rect x="14" y="11" width="13" height="5" rx="2.500" fill="${INK}" stroke="none"/></g></svg>`;

export const megaphone = () => `<svg class="mega" viewBox="0 0 100 90" aria-hidden="true"><g ${LINE}><path d="M30 34 L82 8 V78 L30 54 Z" fill="#ef3e2f"/><path d="M12 32 H32 V56 H12 Q6 44 12 32 Z" fill="#fff"/><ellipse cx="82" cy="43" rx="9" ry="35" fill="#ffd023"/><path d="M22 56 L28 78 H40 L34 57" fill="#4d5a5e"/><path d="M40 36 L70 21" stroke="#ff9a86" stroke-width="4"/></g></svg>`;

/** A picture ready for a canvas. It is turned into pixels once, because drawing an SVG anew each frame is slow. */
/** The claw of Jacek's crane, open or closed. Its cable goes on far above the picture. */
export const claw = (closed = false) => {
  const arm = (side) => `<g transform="rotate(${side * (closed ? -4 : 24)} ${100 + side * 24} 74)"><path d="M${100 + side * 24} 74 Q${100 + side * 92} 104 ${100 + side * 62} 168 L${100 + side * 30} 186 L${100 + side * 44} 158 Q${100 + side * 62} 116 ${100 + side * 14} 94 Z" fill="#c3ced2"/><path d="M${100 + side * 34} 84 Q${100 + side * 82} 110 ${100 + side * 56} 160" fill="none" stroke="#fff" stroke-width="5" opacity=".7"/></g>`;
  return `<svg class="claw" viewBox="0 0 200 200" overflow="visible" aria-hidden="true"><g ${LINE}><path d="M100 -1400 V30" fill="none" stroke-width="16"/><path d="M100 -1400 V30" fill="none" stroke="#8d9ca1" stroke-width="7"/>${arm(-1)}${arm(1)}<path d="M66 26 H134 L146 76 H54 Z" fill="#ffd023"/><path d="M64 60 l14 -20 h18 l-14 20 Z M100 60 l14 -20 h16 l-14 20 Z" stroke="none"/><circle cx="100" cy="80" r="15" fill="#ef3e2f"/></g></svg>`;
};

export const asImage = (svg) => {
  const sheet = document.createElement('canvas');
  sheet.width = 0;
  const img = new Image();
  img.onload = () => {
    sheet.width = img.naturalWidth;
    sheet.height = img.naturalHeight;
    sheet.getContext('2d').drawImage(img, 0, 0);
  };
  img.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  return sheet;
};
