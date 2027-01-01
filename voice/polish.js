// The voice speaks English only, so Polish words are spelled out for it in phonetic symbols.
// Polish is written almost exactly as it is said, which makes this short.
const RULES = [
  ['dzi(?=[aeouóąę])', 'ʥ'], ['dzi', 'ʥi'], ['dź', 'ʥ'], ['dż', 'ʤ'], ['dz', 'ʣ'], ['ch', 'h'], ['cz', 'ʧ'], ['sz', 'ʃ'], ['rz', 'ʒ'],
  ['ci(?=[aeouóąę])', 'ʨ'], ['ci', 'ʨi'], ['si(?=[aeouóąę])', 'ɕ'], ['si', 'ɕi'], ['zi(?=[aeouóąę])', 'ʒ'], ['zi', 'ʒi'], ['ni(?=[aeouóąę])', 'ɲ'], ['ni', 'ɲi'],
  ['i(?=[aeouóąę])', 'j'], ['ć', 'ʨ'], ['ś', 'ɕ'], ['ź', 'ʒ'], ['ż', 'ʒ'], ['ń', 'ɲ'], ['ł', 'w'], ['w(?=$|[ptksfc])', 'f'], ['w', 'v'], ['c', 'ʦ'], ['ę$', 'ɛ'], ['ę', 'ɛn'], ['ą', 'ɔn'],
  ['ó', 'u'], ['y', 'ɨ'], ['e', 'ɛ'], ['o', 'ɔ'], ['r', 'ɾ'], ['g', 'ɡ'], ['x', 'ks'], ['v', 'v'], ['q', 'k'], ['d$', 't'], ['b$', 'p'], ['[abdfhijklmnpstuz]', null],
].map(([re, out]) => [new RegExp(`^(?:${re})`), out, re.endsWith('$')]);

export function polish(word) {
  const text = word.toLowerCase();
  let out = '';
  for (let i = 0; i < text.length;) {
    const rest = text.slice(i);
    const hit = RULES.find(([re]) => re.test(rest));
    if (!hit) { i++; continue; }
    const [took] = rest.match(hit[0]);
    out += hit[1] ?? took;
    i += took.length;
  }
  // The stress falls on the last syllable but one.
  const vowels = [...out.matchAll(/[aɛiɔuɨ]/g)].map((m) => m.index);
  const at = vowels.at(-2) ?? vowels[0] ?? 0;
  return `${out.slice(0, at)}ˈ${out.slice(at)}`;
}

/** Player names are not labelled with a language. These endings and letters are Polish often enough. */
export const looksPolish = (name) => /[ąćęłńóśźż]|sz|cz|rz|dz/i.test(name) || /(?:[sczn]ia|ek|aw|ej|ka|usz|yna|ola|ina)$/i.test(name);
