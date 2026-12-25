'use strict';
// Several speculators in one market (js/rivals.js). Expected values are worked by hand from
// SPECIFICATION.md's formulas; the clearing rule is also checked against a separate solver.
const M = require('../js/model.js');
const R = require('../js/rivals.js');
let checks = 0;
function ok(value, message) { checks++; if (!value) throw new Error(message); }
function same(a, b, message) { ok(a === b, message + ': ' + a + ' vs ' + b); }
function close(a, b, message) { ok(Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(b)), message + ': ' + a + ' vs ' + b); }
function rival(enter, cash, buy, sell) { return { enter, cash, buy, sell }; }
function alone(p) { return R.simulate(p, []); }
function prices(run, from, to) { return run.history.slice(from, to + 1).map(row => row.price); }
let seed = 2026;
function random() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
function below(n) { return Math.floor(random() * n); }
function market() {
  const A = 50 + below(451), B = (5 + below(46)) / 10, choke = Math.floor(A / B * 10), buy = below(choke);
  return { A, B, C: below(Math.min(A, 101)), D: (1 + below(80)) / 10, initialPrice: below(choke + 1) / 10,
    buy: buy / 10, sell: (buy + 1 + below(choke - buy)) / 10, cash: below(1000001) / 100, years: 1 + below(100) };
}
function rivalFor(p) {
  const choke = Math.floor(p.A / p.B * 10), buy = below(choke);
  return rival(1 + below(p.years), below(1000001) / 100, buy / 10, (buy + 1 + below(choke - buy)) / 10);
}

// 1. With no rivals the result is model.js's speculation run, digit for digit.
for (let trial = 0; trial < 2000; trial++) {
  const p = market();
  let state = M.start(p);
  while (!M.finished(state)) state = M.advance(state);
  const expected = state.speculation, run = alone(p);
  same(run.history.length, expected.history.length, 'Same valid years');
  same(run.stop && run.stop.year, expected.stop && expected.stop.year, 'Same boundary year');
  expected.history.forEach((row, year) => {
    const got = run.history[year], account = got.accounts[0];
    ok(got.price === row.price && got.production === row.production && account.trade === row.trade &&
      account.cash === row.cash && account.inventory === row.inventory, 'Identical year ' + year);
  });
}

// 2. One clearing price for any set of orders, including crossed and equal quotes.
// The separate solver bisects on net demand, which falls as the price rises.
function solve(p, production, traders) {
  let low = 0, high = p.A / p.B;
  for (let i = 0; i < 200; i++) {
    const price = (low + high) / 2;
    let net = p.A - p.B * price - production;
    for (const t of traders) { if (t.cash && t.buy > price) net += t.cash / price; if (t.sell < price) net -= t.inventory; }
    if (net > 0) low = price; else high = price;
  }
  return (low + high) / 2;
}
let shared = 0, crossed = 0;
for (let trial = 0; trial < 20000; trial++) {
  const p = market(), choke = Math.floor(p.A / p.B * 10), quotes = Array.from({ length: 5 }, () => 1 + below(choke - 1));
  const traders = Array.from({ length: 1 + below(4) }, () => {
    const a = quotes[below(5)], b = quotes[below(5)];
    return { buy: Math.min(a, b) / 10, sell: (Math.max(a, b) + (a === b ? 1 : 0)) / 10, cash: random() < 0.2 ? 0 : below(500000) / 100, inventory: random() < 0.3 ? 0 : random() * 200 };
  });
  const production = random() * p.A, { price, trades } = R.clear(p, production, traders);
  close(price, solve(p, production, traders), 'Clearing price');
  close(production - trades.reduce((total, x) => total + x, 0), p.A - p.B * price, 'Goods conservation');
  traders.forEach((t, i) => {
    const x = trades[i], cash = t.cash - x * price, stock = t.inventory + x;
    ok(cash >= -1e-7 && stock >= -1e-7, 'No borrowing or short selling');
    ok(x <= 0 || price <= t.buy + 1e-7, 'Never buys above its quote'); ok(x >= 0 || price >= t.sell - 1e-7, 'Never sells below its quote');
    ok(price >= t.buy - 1e-7 || cash < 1e-6, 'Spends everything below its buying quote'); ok(price <= t.sell + 1e-7 || stock < 1e-6, 'Sells everything above its selling quote');
  });
  if (trades.filter(Boolean).length > 1) shared++;
  if (trades.some(x => x > 0) && trades.some(x => x < 0)) crossed++;
}
ok(shared > 1000 && crossed > 1000, 'Random orders include shared and crossed trades');
// Bare price (200 - 150)/2 = 25. Holding 30 takes 2 x 5 = 10 units, shared by capacity: cash 300 and 100 is 7.5 and 2.5.
const pro = R.clear(M.preset('diverge'), 150, [{ buy: 30, sell: 50, cash: 300, inventory: 0 }, { buy: 30, sell: 60, cash: 100, inventory: 0 }]);
close(pro.price, 30, 'Equal quotes hold one price'); close(pro.trades[0], 7.5, 'Larger share'); close(pro.trades[1], 2.5, 'Smaller share');
// A bare price within 1e-9 of a quote counts as at the quote, as in model.js.
for (const bare of [40 - 5e-10, 60 + 5e-10]) same(R.clear({ A: 400, B: 5 }, 400 - 5 * bare, [{ buy: 40, sell: 60, cash: 1000, inventory: 50 }]).trades[0], 0, 'Threshold tolerance');

// 3. Why the example uses a wider margin: with the default policy the speculator never sells in any preset.
for (const id of ['converge', 'repeat', 'diverge']) ok(R.standings(alone(M.preset(id)))[0].sold === 0, 'Default speculator never sells: ' + id);

// 4. The example market. P* = 200/5 = 40. Speculator 1 (20/60) holds prices at its quotes from year 3:
// at 20, output 60 and bare price 70, so it sells 2 x (70 - 60) = 20 at 60; at 60, output 180 and bare price 10, so it buys 20 at 20.
// A rival at 40 - w and 40 + w trades w units a year, so half the margin means half the cycle and a quarter of the gain.
const example = R.example(), one = alone(example);
ok(!one.stop && prices(one, 3, 40).every((price, i) => Math.abs(price - (i % 2 ? 60 : 20)) < 1e-9), 'Speculator 1 keeps a 20-60 cycle going');
const first = R.standings(one)[0];
close(first.sold, 19 * 20, 'Nineteen sales of 20 units'); close(first.realized, 19 * 20 * 40, 'Forty dollars gained on each');
let rivals = [];
for (const expected of [rival(11, 2000, 30, 50), rival(21, 2000, 35, 45), rival(31, 2000, 37.5, 42.5)]) {
  const next = R.suggest(example, rivals);
  ok(JSON.stringify(next) === JSON.stringify(expected), 'Suggestion halves the margin: ' + JSON.stringify(next));
  rivals = rivals.concat(next);
}
const ladder = R.simulate(example, rivals), rows = R.periods(ladder, one);
[[1, 10, 20, 62.5, 80, 3200], [11, 20, 30, 50, 50, 1000], [21, 30, 35, 45, 25, 250], [31, 40, 37.5, 42.5, 12.5, 62.5]].forEach((expected, i) => {
  const row = rows[i];
  ok(row.from === expected[0] && row.to === expected[1], 'Years between entries');
  ok(row.joining.join() === String(i + 1) && row.trading.join() === String(i + 1), 'Only the newest speculator trades');
  close(row.low, expected[2], 'Lowest price'); close(row.high, expected[3], 'Highest price');
  close(row.sold, expected[4], 'Units sold'); close(row.gain, expected[5], 'Realized gain');
  if (i) { close(row.rms, expected[3] - 40, 'RMS distance is the half-margin'); close(row.aloneRms, 20, 'RMS distance with Speculator 1 alone'); }
});
R.standings(ladder).forEach((s, i) => {
  same(s.lastTrade, 10 * (i + 1), 'Each stops trading when the next enters');
  const t = ladder.traders[i], end = ladder.history[40], account = end.accounts[i];
  close(s.realized + s.unrealized, account.cash + account.inventory * end.price - t.cash, 'Gains add up to the change in wealth');
});
same(R.headline(ladder, one), 'From year 31, 87.5% smaller price deviations than with Speculator 1 alone.', 'Headline');

// 5. A rival with $50 at 30/50 buys 2.5 units at 20 and sells them at 60, tripling its cash to 150, then 450.
const small = R.simulate(example, [rival(11, 50, 30, 50)]);
[0, 150, 0, 450].forEach((cash, i) => close(small.history[11 + i].accounts[1].cash, cash, 'Small rival cash'));
same(R.standings(small)[0].lastTrade, 14, 'Speculator 1 stops trading');
ok(prices(small, 17, 40).every((price, i) => Math.abs(price - (i % 2 ? 50 : 30)) < 1e-9), 'The small rival holds 30-50 from year 17');

// 6. A rival that outbids Speculator 1 but asks more before selling stops a market that otherwise lasts.
// At 67.50 output is 202.5, more than the 200 units demanded at a zero price.
const holdout = R.simulate(example, [rival(11, 2000, 22.5, 67.5)]);
same(holdout.stop.year, 17, 'Holdout rival stops the market'); close(holdout.stop.production, 202.5, 'Attempted output');
same(R.headline(holdout, one), 'The market stopped before year 17. With Speculator 1 alone it ran to year 40.', 'Worse outcome stated');

// 7. In the $100 cash-limits experiment, a rival with cash keeps the market going past year 5.
const limits = M.scenario('limits'), rescued = R.simulate(limits, [rival(3, 2000, 30, 50)]);
same(R.headline(rescued, alone(limits)), 'The market ran to year 40. With Speculator 1 alone it stopped before year 5.', 'Rescue stated');
ok(R.periods(rescued, alone(limits))[1].aloneRms === null, 'No comparison after the lone market stops');
same(R.headline(R.simulate(limits, [rival(11, 2000, 30, 50)]), alone(limits)), 'The market stopped before year 5, before any rival could enter.', 'Late entry');
ok(!R.standings(R.simulate(limits, [rival(11, 2000, 30, 50)]))[1].entered, 'Never entered');
// Suggested rivals there come in year 3, before the last glut. Four budgets of $100 do what one of $400 does.
let pooled = [];
for (const fate of ['stopped before year 5', 'stopped before year 5', 'ran to year 40']) {
  pooled = pooled.concat(R.suggest(limits, pooled));
  ok(pooled[pooled.length - 1].enter === 3 && pooled[pooled.length - 1].cash === 100, 'Suggestion comes while the price can still be steadied');
  ok(R.headline(R.simulate(limits, pooled), alone(limits)).startsWith('The market ' + fate + '.'), pooled.length + ' rivals with $100: ' + fate);
}
ok(!alone(Object.assign({}, limits, { cash: 400 })).stop && alone(Object.assign({}, limits, { cash: 300 })).stop, 'One speculator needs $400');

// 8. The other outcomes a student can reach.
const steady = M.scenario('stabilize');
same(R.headline(R.simulate(example, [rival(11, 2000, 10, 70)]), one), 'From year 11, the same price deviations as with Speculator 1 alone.', 'No effect');
same(R.headline(R.simulate(example, [rival(11, 2000, 20, 65)]), one), 'From year 11, 1.3% larger price deviations than with Speculator 1 alone.', 'Slightly worse');
same(R.headline(R.simulate(steady, [rival(11, 2000, 40, 50)]), alone(steady)), 'From year 11, Speculator 1 alone already kept the price at equilibrium.', 'Nothing left to smooth');
same(R.headline(R.simulate(steady, [rival(11, 2000, 45, 50)]), alone(steady)), 'From year 11, Speculator 1 alone already kept the price at equilibrium. Rivals moved it away.', 'Disturbs equilibrium');
const early = Object.assign(M.initial(), { C: 100, D: 8, initialPrice: 100 }), none = R.simulate(early, [rival(1, 2000, 45, 55)]);
ok(none.stop.year === 1 && none.history.length === 1 && !R.periods(none, alone(early)).length, 'No valid production year');

// 9. Properties that hold for any rivals.
for (let trial = 0; trial < 1500; trial++) {
  const p = market(), team = Array.from({ length: 1 + below(3) }, () => rivalFor(p)), run = R.simulate(p, team), solo = alone(p);
  const before = Math.min(...team.map(r => r.enter)) - 1, shown = Math.min(before, solo.history.length - 1);
  ok(prices(run, 0, shown).join() === prices(solo, 0, shown).join(), 'Nothing changes before the first rival enters');
  run.history.slice(1).forEach((row, i) => {
    const old = run.history[i];
    close(row.production, p.C + p.D * old.price, 'Output follows the previous price');
    close(row.production - row.accounts.reduce((total, a) => total + a.trade, 0), p.A - p.B * row.price, 'Consumers buy the rest');
    row.accounts.forEach((a, k) => {
      ok(a.cash >= 0 && a.inventory >= 0 && a.gain >= old.accounts[k].gain, 'No debt, short stock or realized loss');
      if (row.year < run.traders[k].enter) ok(a.trade === 0, 'No trade before entry');
    });
  });
  R.standings(run).forEach((s, k) => {
    const end = run.history[run.history.length - 1], a = end.accounts[k];
    ok(Math.abs(s.realized + s.unrealized - (a.cash + a.inventory * end.price - run.traders[k].cash)) < 1e-6 * Math.max(1, s.realized + a.cash), 'Realized plus unrealized gain is the change in wealth');
  });
  const suggestion = R.suggest(p, team.slice(0, 2));
  ok(!Object.keys(R.validate(suggestion, p)).length, 'Suggestions can always be added');
}
const idle = R.simulate(example, [rival(1, 0, 30, 50)]);
ok(prices(idle, 0, 40).join() === prices(one, 0, 40).join(), 'A rival with no cash changes nothing');
const halves = R.simulate(Object.assign({}, example, { cash: 1000 }), [rival(1, 1000, 20, 60)]);
prices(one, 0, 40).forEach((price, year) => close(halves.history[year].price, price, 'Two equal halves act as one speculator'));
close(R.standings(halves)[0].realized, first.realized / 2, 'Equal halves share the gain');

// 10. The form's limits.
for (const [change, key] of [[{ enter: 0 }, 'enter'], [{ enter: 41 }, 'enter'], [{ enter: 1.5 }, 'enter'], [{ enter: '' }, 'enter'], [{ cash: -1 }, 'cash'], [{ cash: '' }, 'cash'],
  [{ buy: 100.1 }, 'buy'], [{ sell: 100.1 }, 'sell'], [{ buy: 50 }, 'sell'], [{ sell: 'x' }, 'sell']]) {
  const bad = Object.assign(rival(11, 2000, 30, 50), change), errors = R.validate(bad, example);
  ok(Object.keys(errors).join() === key && errors[key], 'Rejects ' + JSON.stringify(change));
  let rejected = false; try { R.simulate(example, [bad]); } catch (error) { rejected = error instanceof RangeError; } ok(rejected, 'Model guards ' + JSON.stringify(change));
}
ok(!Object.keys(R.validate({ enter: '40', cash: '0', buy: '0', sell: '100' }, example)).length, 'Accepts the limits as typed');
console.log(checks + ' rival checks, 0 failures');
