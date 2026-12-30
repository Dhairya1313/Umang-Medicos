import test from 'node:test';
import assert from 'node:assert/strict';
import { buildList, readDetails, toExpiry, toNumber, toStock, toForm, toSchedule } from '../scripts/clean.mjs';

const H = ['Medicine Name', 'Company', 'Batch No.', 'Expiry', 'MRP', 'Selling Price', 'Purchase Price', 'Stock'];
const run = (rows, opts = {}) => buildList([H, ...rows], { today: '2026-12-28', ...opts });
const ok = ['Good 10 Tab', 'Acme', 'B1', '05-2028', 100, 90, 60, 20];

test('publishes a good row without its purchase price', () => {
  const { medicines, held } = run([ok]);
  assert.equal(held.length, 0);
  assert.equal(medicines[0].batches[0].price, 90);
  assert.ok(!JSON.stringify(medicines).includes('purchase'));
  assert.equal(run([ok], { showPurchasePrice: true }).medicines[0].batches[0].purchase, 60);
});
test('holds back the mistakes seen on the reference sites', () => {
  const { medicines, held } = run([
    ['Superspas Drops', 'X', 'B', '09-2026', 50, 45, 30, 5],
    ['Cefolac 100', 'X', 'B', '05-2028', 77, 773, 1, 5],
    ['Omnacortil Susp', 'X', 'B', '05-2028', 31.39, 31.99, 1, 5],
    ['Ultra D3 Drop', '', '', '', '', '', '', ''],
    ok,
  ]);
  assert.equal(medicines.length, 1);
  assert.deepEqual(held.map((h) => h.line), [2, 3, 4, 5]);
});
test('publishes but flags a missing expiry and near expiry', () => {
  const { medicines, check } = run([['Dom Syp', 'X', 'B', '', 50, 45, 30, 5], ['Dhup Drop', 'X', 'B', '03-2027', 50, 45, 30, 5], ['Near Tab', 'X', 'B', '02-2027', 50, 45, 30, 5]]);
  assert.equal(medicines.length, 3);
  assert.ok(check.some((c) => c.name === 'Dom Syp' && c.why === 'No expiry date'));
  assert.ok(check.some((c) => c.name === 'Near Tab' && c.why.startsWith('Expires soon')));
});
test('groups batches, earliest expiry first, and holds exact repeats', () => {
  const b2 = [...ok]; b2[2] = 'B2'; b2[3] = '01-2028';
  const { medicines, held } = run([ok, b2, ok]);
  assert.equal(medicines.length, 1);
  assert.deepEqual(medicines[0].batches.map((b) => b.batch), ['B2', 'B1']);
  assert.equal(held.length, 1);
});
test('marks a price that is only the MRP', () => {
  const r = [...ok]; r[5] = '';
  assert.equal(run([r]).medicines[0].batches[0].mrpOnly, true);
  assert.equal(run([ok]).medicines[0].batches[0].mrpOnly, false);
});
test('fills details by sheet name and honours a hold', () => {
  const details = readDetails("Sheet name,Shown as,Salt,Category,Form,Pack,Prescription,Hold back\nTAB ZERRODOL SP,Zerodol SP,Aceclofenac,Pain and fever,Tablet,,H,\nOLD TAB,Old,,,,,,Check strength");
  const list = buildList([['PRODUCT', 'PTR', 'MRP', 'QUANTITY'], ['TAB  ZERRODOL SP ', 132, 174.5, 13], ['OLD TAB', 2, 3, 3], ['NEW TAB', 2, 3, 3]], { today: '2026-12-28', details });
  const z = list.medicines.find((m) => m.name === 'Zerodol SP');
  assert.equal(z.generic, 'Aceclofenac'); assert.equal(z.rx, 'rx'); assert.equal(z.batches[0].qty, 13);
  assert.deepEqual(list.held.map((h) => h.why), ['Check strength']);
  assert.ok(list.check.some((c) => c.name === 'NEW TAB' && c.why.startsWith('Not in')));
});
test('holds prices that cannot be right against the purchase price', () => {
  const low = [...ok]; low[4] = 53; low[5] = ''; low[6] = 70; const typo = [...ok]; typo[4] = 4112; typo[5] = ''; typo[6] = 314;
  assert.equal(run([low, typo]).held.length, 2);
});
test('keeps PTR out of the public list and sells at MRP', () => {
  const { medicines } = buildList([['PRODUCT', 'PTR', 'MRP'], ['A TAB', 77.31, 100]], { today: '2026-12-28' });
  assert.equal(medicines[0].batches[0].price, 100);
  assert.ok(!JSON.stringify(medicines).includes('77.31'));
});
test('flags one maker spelled two ways', () => {
  const o = [...ok]; o[0] = 'Other Tab'; o[1] = 'Manikind'; const p = [...ok]; p[1] = 'Mankind';
  assert.ok(run([o, p]).check.some((c) => c.why.includes('also appears as')));
});
test('reads expiry in the usual formats', () => {
  for (const v of ['02-2028', '2/28', 'Feb-28', 'February 2028', '2028-02', new Date(Date.UTC(2028, 1, 1))]) assert.equal(toExpiry(v), '2028-02-29', String(v));
  assert.equal(toExpiry('15/02/2028'), '2028-02-15');
  assert.equal(toExpiry('soon'), null);
  assert.equal(toExpiry('13-2028'), null);
});
test('a medicine is valid through the last day of its expiry month', () => {
  const r = [...ok]; r[3] = '12-2026';
  assert.equal(run([r]).medicines.length, 1);
  assert.equal(buildList([H, r], { today: '2027-01-01' }).medicines.length, 0);
});
test('reads numbers, stock, form and schedule', () => {
  assert.equal(toNumber('₹1,250.50'), 1250.5);
  assert.ok(Number.isNaN(toNumber('abc')));
  assert.equal(toStock(0).status, 'out');
  assert.equal(toStock('In Stock').status, 'in');
  assert.equal(toStock('Out of stock').status, 'out');
  assert.equal(toForm('', 'Dhup Drop'), 'Drops');
  assert.equal(toForm('', 'Omnacortil Susp'), 'Syrup');
  assert.equal(toSchedule('H1'), 'rx');
  assert.equal(toSchedule('OTC'), 'otc');
});
test('finds the heading row below a title and explains a missing one', () => {
  assert.equal(buildList([['Umang Medicose'], [], H, ok], { today: '2026-12-28' }).medicines.length, 1);
  assert.throws(() => buildList([['a', 'b']], { today: '2026-12-28' }), /heading row/);
});
