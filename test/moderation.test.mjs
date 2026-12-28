// Run with: npm test   (no dependencies needed)
import assert from 'node:assert/strict';
import { cleanGoal, checkGoal } from '../src/moderation.js';

const ok = [
  'Learn to swim',
  'أتعلم السباحة',
  'Read 12 books',
  'أقرأ ١٢ كتابًا',
  'read Moby Dick',
  'adopt a dog',
  'أتبنى كلب',
  'أكسب مهارة جديدة',
  'save 2027 riyals',
  'Run a marathon',
  'ازور اليابان',
  'Learn assembly language',
  'Pass the class on rapeseed farming',
];
for (const g of ok) assert.equal(checkGoal(g), null, `should allow: ${g}`);

const blocked = [
  ['f u c k', null], // known limit: spaced letters are not caught (the report button covers it)
  ['fuuuck this', 'blocked'],
  ['sh1t year', 'blocked'],
  ['be a b!tch', 'blocked'],
  ['يا ابن الكلب', 'blocked'],
  ['اروح لكسمك', 'blocked'], // one-letter prefix (ل) is stripped before matching
  ['شرموط', 'blocked'],
  ['كـــس', 'blocked'],
  ['call me 0501234567', 'links'],
  ['اتصل ٠٥٠١٢٣٤٥٦٧', 'links'],
  ['follow @someone', 'links'],
  ['visit www.example.com', 'links'],
  ['go to example.com now', 'links'],
  ['https://x.y', 'links'],
  ['I want to die', 'selfharm'],
  ['ابي اموت', 'selfharm'],
  ['انتحار', 'selfharm'],
];
for (const [g, expected] of blocked) assert.equal(checkGoal(g), expected, `${g} -> ${expected}`);

// cleanGoal
assert.equal(cleanGoal('  hello   world  '), 'hello world');
assert.equal(cleanGoal('a'), null);
assert.equal(cleanGoal('x'.repeat(61)), null);
assert.equal(cleanGoal('😀😀😀'), null); // no letters or digits
assert.equal(cleanGoal('aaaaaaaaaaaa'), null); // spam run
assert.equal(cleanGoal(123), null);
assert.equal(cleanGoal('اقرأ‏ كتاب'), 'اقرأ كتاب'); // bidi mark removed
assert.equal([...cleanGoal('أ'.repeat(5) + 'ب'.repeat(5))].length, 10);

console.log('moderation: all checks passed');
