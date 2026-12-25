/* Several speculators in one market, as David Friedman's Proposal 25 suggests. DOM-free.
   With no rivals this reproduces the one-speculator run in model.js; tests/rivals-tests.cjs checks that. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./model.js'));
  else root.CobwebRivals = factory(root.CobwebModel);
})(typeof self !== 'undefined' ? self : this, function (M) {
  'use strict';
  var EPS = M.EPS, MAX_RIVALS = 3;
  function zero(n) { return Math.abs(n) < EPS ? 0 : n; }
  function sum(values) { return values.reduce(function (total, n) { return total + n; }, 0); }
  function last(run) { return run.history[run.history.length - 1]; }
  function units(trades, side) { return sum(trades.map(function (x) { return Math.max(0, side * x); })); } // Side 1 counts purchases, -1 sales.

  // A diverging market whose speculator trades at a wide margin, so the cycle carries on and keeps paying.
  function example() { return Object.assign(M.preset('diverge'), { buy: 20, sell: 60 }); }

  // A rival obeys the same limits as the speculator in the main settings, and must enter during the run.
  function validate(rival, p) {
    var errors = {}, found = M.validateParameters(Object.assign({}, p, { cash: rival.cash, buy: rival.buy, sell: rival.sell }));
    var enter = M.validate(rival.enter, 'years') || (Number(rival.enter) > p.years ? 'Enter by year ' + p.years + ', the last year of the run.' : '');
    if (enter) errors.enter = enter;
    ['cash', 'buy', 'sell'].forEach(function (key) { if (found[key]) errors[key] = found[key]; });
    return errors;
  }

  // Suggest half the previous speculator's distance from equilibrium on each side, a quarter of the run later
  // or, if the market would stop, two years before that, while a rival can still steady the price.
  function suggest(p, rivals) {
    var previous = rivals.length ? rivals[rivals.length - 1] : { enter: 1, buy: p.buy, sell: p.sell }, center = M.equilibrium(p).price;
    var stop = simulate(p, rivals).stop, latest = stop ? Math.max(1, stop.year - 2) : p.years;
    function halfway(price) { return Math.round((price + center) * 5) / 10; }
    var buy = halfway(previous.buy), sell = halfway(previous.sell);
    return { enter: Math.min(latest, previous.enter + Math.max(1, Math.floor(p.years / (MAX_RIVALS + 1)))), cash: p.cash,
      buy: buy, sell: sell > buy ? sell : Math.round(buy * 10 + 1) / 10 };
  }

  /* One price clears every order. A speculator spends all its cash below its buying price and sells all its stock above
     its selling price; exactly at its quote it trades only what is left over, and equal quotes share that by capacity.
     Net demand falls as the price rises, so there is one clearing price: at a quote, or between two of them. */
  function clear(p, production, traders) {
    var bare = zero((p.A - production) / p.B), floor = 0, quotes = [], trades = null; // bare: the price if nobody trades.
    var active = traders.some(function (t) { return (t.cash > 0 && bare < t.buy - EPS) || (t.inventory > 0 && bare > t.sell + EPS); });
    if (!active) return { price: bare, trades: traders.map(function () { return 0; }) };
    traders.forEach(function (t) { if (t.cash > 0 && t.buy > 0) quotes.push(t.buy); if (t.inventory > 0) quotes.push(t.sell); });
    quotes.sort(function (a, b) { return a - b; });
    for (var i = 0; i < quotes.length && !trades; i++) {
      var quote = quotes[i];
      var filled = traders.map(function (t) { return t.buy > quote ? t.cash / quote : t.sell < quote ? -t.inventory : 0; });
      var left = p.B * (quote - bare) - sum(filled); // Units without a buyer at this price or, if negative, units still wanted.
      var able = traders.map(function (t) { return left > 0 ? (t.buy === quote ? t.cash / quote : 0) : (t.sell === quote ? -t.inventory : 0); });
      var most = sum(able);
      if (left > 0 && left > most) break;              // Still too many units, so the price is lower.
      if (left < 0 && left < most) floor = quote;      // Still too few, so the price is higher.
      else trades = filled.map(function (trade, n) { return trade + (most ? left * (able[n] / most) : 0); });
    }
    if (!trades) {
      // Between two quotes every order is filled completely or not at all: B P^2 - (A - production - sold) P - spent = 0.
      var spent = sum(traders.map(function (t) { return t.buy > floor ? t.cash : 0; }));
      var sold = sum(traders.map(function (t) { return t.sell <= floor ? t.inventory : 0; }));
      var middle = bare - sold / p.B, root = Math.sqrt(middle * middle + 4 * spent / p.B);
      var bought = spent ? 2 * spent / (root + middle) : 0;
      trades = traders.map(function (t) { return t.buy > floor ? (t.cash ? bought * (t.cash / spent) : 0) : t.sell <= floor ? -t.inventory : 0; });
    }
    trades = trades.map(zero);
    return { price: zero(bare + sum(trades) / p.B), trades: trades };
  }

  // Stock leaves at its average cost, so the realized gain is sale revenue minus what the units sold had cost.
  function settle(old, trade, price) {
    var cost = trade < 0 ? old.cost * -trade / old.inventory : 0;
    return { trade: trade, cash: zero(old.cash - trade * price), inventory: zero(old.inventory + trade),
      cost: zero(trade < 0 ? old.cost - cost : old.cost + trade * price), gain: old.gain + (trade < 0 ? -trade * price - cost : 0) };
  }

  // Speculator 1 is the applied speculator and trades from year 1. Production and the boundary rule are those of model.js.
  function simulate(p, rivals) {
    p = M.parameters(p);
    var traders = [{ enter: 1, cash: p.cash, buy: p.buy, sell: p.sell }].concat(rivals.map(function (rival) {
      if (Object.keys(validate(rival, p)).length) throw new RangeError('Invalid rival speculator.');
      return { enter: Number(rival.enter), cash: Number(rival.cash), buy: Number(rival.buy), sell: Number(rival.sell) };
    }));
    var run = { params: p, traders: traders, stop: null, history: [{ year: 0, price: p.initialPrice, production: null,
      accounts: traders.map(function (t) { return { trade: 0, cash: t.cash, inventory: 0, cost: 0, gain: 0 }; }) }] };
    for (var year = 1; year <= p.years; year++) {
      var old = last(run), production = zero(p.C + p.D * old.price), bare = zero((p.A - production) / p.B);
      if (production < 0 || bare < 0) { run.stop = { year: year, production: production, preTradePrice: bare }; break; }
      var market = clear(p, production, traders.map(function (t, i) {
        return { buy: t.buy, sell: t.sell, cash: year < t.enter ? 0 : old.accounts[i].cash, inventory: old.accounts[i].inventory };
      }));
      run.history.push({ year: year, price: market.price, production: production,
        accounts: market.trades.map(function (trade, i) { return settle(old.accounts[i], trade, market.price); }) });
    }
    return run;
  }

  // One row for each stretch of years between entries, beside the same years with Speculator 1 alone.
  function periods(run, alone) {
    var end = last(run).year, center = M.equilibrium(run.params).price;
    function rms(rows) { return Math.sqrt(sum(rows.map(function (row) { return Math.pow(row.price - center, 2); })) / rows.length); }
    var starts = run.traders.map(function (t) { return t.enter; }).filter(function (year, i, all) { return year <= end && all.indexOf(year) === i; });
    starts.sort(function (a, b) { return a - b; });
    return starts.map(function (from, n) {
      var to = n + 1 < starts.length ? starts[n + 1] - 1 : end, rows = run.history.slice(from, to + 1);
      var prices = rows.map(function (row) { return row.price; });
      function who(test) { return run.traders.map(function (t, i) { return test(t, i) ? i + 1 : 0; }).filter(Boolean); }
      return { from: from, to: to, joining: who(function (t) { return t.enter === from; }),
        trading: who(function (t, i) { return rows.some(function (row) { return row.accounts[i].trade !== 0; }); }),
        low: Math.min.apply(null, prices), high: Math.max.apply(null, prices), rms: rms(rows),
        aloneRms: last(alone).year < to ? null : rms(alone.history.slice(from, to + 1)),
        sold: sum(rows.map(function (row) { return units(row.accounts.map(function (a) { return a.trade; }), -1); })),
        gain: sum(run.history[to].accounts.map(function (a, i) { return a.gain - run.history[from - 1].accounts[i].gain; })) };
    });
  }

  // Each speculator's position in the last valid year. Realized plus unrealized gain is its change in wealth.
  function standings(run) {
    var end = last(run);
    return run.traders.map(function (t, i) {
      var account = end.accounts[i], trades = run.history.map(function (row) { return row.accounts[i].trade; });
      return { entered: t.enter <= end.year, bought: units(trades, 1), sold: units(trades, -1),
        lastTrade: trades.reduce(function (found, x, year) { return x ? year : found; }, 0), unsold: account.inventory,
        realized: account.gain, unrealized: account.inventory * end.price - account.cost };
    });
  }

  // What the latest entry did, stated only as far as the two runs show it.
  function headline(run, alone) {
    var rows = periods(run, alone), row = rows[rows.length - 1];
    function fate(market) { return market.stop ? 'stopped before year ' + market.stop.year : 'ran to year ' + run.params.years; }
    if (!run.traders.some(function (t, i) { return i && t.enter <= last(run).year; })) return 'The market ' + fate(run) + ', before any rival could enter.';
    if (run.stop || alone.stop) return 'The market ' + fate(run) + '. With Speculator 1 alone it ' + fate(alone) + '.';
    if (row.aloneRms <= EPS) return 'From year ' + row.from + ', Speculator 1 alone already kept the price at equilibrium.' + (row.rms > EPS ? ' Rivals moved it away.' : '');
    var change = 100 * (1 - row.rms / row.aloneRms);
    return 'From year ' + row.from + ', ' + (Math.abs(change) < 0.05 ? 'the same price deviations as' :
      Math.abs(change).toFixed(1) + '% ' + (change > 0 ? 'smaller' : 'larger') + ' price deviations than') + ' with Speculator 1 alone.';
  }
  return { MAX_RIVALS: MAX_RIVALS, example: example, validate: validate, suggest: suggest, clear: clear, simulate: simulate,
    periods: periods, standings: standings, headline: headline };
});
