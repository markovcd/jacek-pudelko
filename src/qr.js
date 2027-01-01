// Minimal QR encoder: version 3, error correction L, byte mode, mask 0.
// That holds 53 bytes, which is plenty for a local network address.
const SIZE = 29;
const DATA = 55;
const ECC = 15;
const FORMAT = '111011111000100'; // level L, mask 0

const EXP = [];
const LOG = [];
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = x;
  LOG[x] = i;
  x <<= 1;
  if (x & 256) x ^= 0x11d;
}
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);

function errorCodewords(data) {
  let gen = [1];
  for (let i = 0; i < ECC; i++) {
    const next = new Array(gen.length + 1).fill(0);
    gen.forEach((c, j) => {
      next[j] ^= c;
      next[j + 1] ^= mul(c, EXP[i]);
    });
    gen = next;
  }
  const rem = [...data, ...new Array(ECC).fill(0)];
  for (let i = 0; i < data.length; i++) {
    const f = rem[i];
    if (f) gen.forEach((c, j) => { rem[i + j] ^= mul(c, f); });
  }
  return rem.slice(data.length);
}

/** Returns rows of '0'/'1' strings, or null when the text is too long. */
export function qr(text) {
  const bytes = [...new TextEncoder().encode(text)];
  if (bytes.length > DATA - 2) return null;
  let bits = '0100' + bytes.length.toString(2).padStart(8, '0');
  for (const b of bytes) bits += b.toString(2).padStart(8, '0');
  bits += '0000';
  const data = bits.match(/.{8}/g).map((b) => parseInt(b, 2));
  for (let pad = 0xec; data.length < DATA; pad ^= 0xec ^ 0x11) data.push(pad);
  const stream = [...data, ...errorCodewords(data)]
    .map((b) => b.toString(2).padStart(8, '0')).join('') + '0000000';

  const m = Array.from({ length: SIZE }, () => new Array(SIZE).fill(null));
  const finder = (r, c) => {
    for (let y = -1; y <= 7; y++) for (let x = -1; x <= 7; x++) {
      if (m[r + y]?.[c + x] === undefined) continue;
      const d = Math.max(Math.abs(y - 3), Math.abs(x - 3));
      m[r + y][c + x] = d !== 2 && d < 4 ? 1 : 0;
    }
  };
  finder(0, 0); finder(0, SIZE - 7); finder(SIZE - 7, 0);
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) {
    m[22 + y][22 + x] = Math.max(Math.abs(y), Math.abs(x)) === 1 ? 0 : 1;
  }
  for (let i = 8; i < SIZE - 8; i++) m[6][i] = m[i][6] = i % 2 ? 0 : 1;
  const a = [[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]];
  for (let i = 0; i < 15; i++) {
    const bit = +FORMAT[i];
    m[a[i][0]][a[i][1]] = bit;
    if (i < 7) m[SIZE - 1 - i][8] = bit;
    else m[8][SIZE - 15 + i] = bit;
  }
  m[SIZE - 8][8] = 1;

  let k = 0;
  let up = true;
  for (let col = SIZE - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let n = 0; n < SIZE; n++) {
      const row = up ? SIZE - 1 - n : n;
      for (const c of [col, col - 1]) {
        if (m[row][c] === null) m[row][c] = +stream[k++] ^ ((row + c) % 2 === 0 ? 1 : 0);
      }
    }
    up = !up;
  }
  return m.map((row) => row.join(''));
}
