// Reads the code back with a small decoder of its own.
import assert from 'node:assert/strict';
import test from 'node:test';
import { qr } from '../src/qr.js';

function read(rows) {
  const N = 29;
  const m = rows.map((r) => [...r].map(Number));
  const fixed = (r, c) => (r < 9 && c < 9) || (r < 9 && c > N - 9) || (r > N - 9 && c < 9) || r === 6 || c === 6 || (Math.abs(r - 22) < 3 && Math.abs(c - 22) < 3);
  let bits = '';
  let up = true;
  for (let col = N - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let n = 0; n < N; n++) { const r = up ? N - 1 - n : n; for (const c of [col, col - 1]) if (!fixed(r, c)) bits += m[r][c] ^ ((r + c) % 2 === 0 ? 1 : 0); }
    up = !up;
  }
  const words = bits.match(/.{8}/g).slice(0, 70).map((b) => parseInt(b, 2));
  // All fifteen syndromes of an undamaged Reed-Solomon word are zero.
  const mul = (a, b) => { let p = 0; for (; b; b >>= 1) { if (b & 1) p ^= a; a = (a << 1) ^ (a & 128 ? 0x11d : 0); } return p; };
  let x = 1;
  for (let i = 0; i < 15; i++) { assert.equal(words.reduce((s, w) => mul(s, x) ^ w, 0), 0, `syndrome ${i}`); x = mul(x, 2); }
  assert.equal(bits.slice(0, 4), '0100');
  const length = parseInt(bits.slice(4, 12), 2);
  return new TextDecoder().decode(Uint8Array.from({ length }, (_, i) => parseInt(bits.slice(12 + i * 8, 20 + i * 8), 2)));
}

test('codes can be read back', () => {
  for (const text of ['http://192.168.0.10:4242/play', 'https://markovcd.github.io/jacek-pudelko/play#ABCDE', 'x', 'ł'.repeat(20)]) assert.equal(read(qr(text)), text);
});
test('too long is refused, not garbled', () => { assert.ok(qr('x'.repeat(53))); assert.equal(qr('x'.repeat(54)), null); });
