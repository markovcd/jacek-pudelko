/** English voices cannot read Polish names, so phonetic spelling helps. Subtitles keep the real text. */
export const spoken = (text) => text.replace(/Jacek Pudełko/g, 'Yahtsek Poodehwko').replace(/Jacek/g, 'Yahtsek');
