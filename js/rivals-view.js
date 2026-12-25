/* The rivals section: a form for the next speculator, and the results from rivals.js. */
(function () {
  'use strict';
  var M = CobwebModel, R = CobwebRivals, FIELDS = ['enter', 'cash', 'buy', 'sell'], params = null, rivals = [];
  var $ = function (id) { return document.getElementById(id); };
  var num = function (n) { return n === null || n === undefined ? '—' : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var money = function (n) { return '$' + num(n); };
  function announce(text) { $('announcement').textContent = text; }
  function latest(run) { return run.history[run.history.length - 1]; }
  function names(list) { return list.length > 1 ? list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1] : String(list[0] || 'None'); }
  function span(period) { return period.from + (period.to > period.from ? '–' + period.to : ''); }
  function errors(map) {
    FIELDS.forEach(function (key) {
      $('error-rival-' + key).textContent = map[key] || '';
      if (map[key]) $('rival-' + key).setAttribute('aria-invalid', 'true'); else $('rival-' + key).removeAttribute('aria-invalid');
    });
  }
  function fill(rival) { FIELDS.forEach(function (key) { $('rival-' + key).value = rival[key]; }); errors({}); }
  function table(id, head, rows) {
    function line(values, scope) {
      var tr = document.createElement('tr');
      values.forEach(function (value, i) {
        var cell = document.createElement(scope || !i ? 'th' : 'td');
        if (scope || !i) cell.scope = scope || 'row';
        cell.textContent = value; tr.appendChild(cell);
      });
      return tr;
    }
    $(id).tHead.replaceChildren(line(head, 'col'));
    $(id).tBodies[0].replaceChildren.apply($(id).tBodies[0], rows.map(function (row) { return line(row); }));
  }
  function results(run, alone) {
    var periods = R.periods(run, alone), standings = R.standings(run), end = latest(run), end1 = latest(alone), now = periods[periods.length - 1];
    var priceText = 'With rivals, the price is ' + money(end.price) + ' in year ' + end.year + '. With Speculator 1 alone it is ' + money(end1.price) + ' in year ' + end1.year +
      '. Equilibrium: ' + money(M.equilibrium(params).price) + '. Vertical lines mark each rival’s first year.';
    var gainText = 'By year ' + end.year + ': ' + standings.map(function (s, i) { return 'Speculator ' + (i + 1) + ' ' + (s.entered ? money(s.realized) : 'never entered'); }).join('; ') + '.';
    $('rival-headline').textContent = R.headline(run, alone);
    $('rival-detail').textContent = now ? (now.to > now.from ? 'Years ' : 'Year ') + span(now) + ': prices from ' + money(now.low) + ' to ' + money(now.high) + '. Speculators trading: ' + names(now.trading) + '.' : 'No valid production years.';
    $('rival-price-summary').textContent = priceText; $('rival-gain-summary').textContent = gainText;
    document.querySelectorAll('[data-speculator]').forEach(function (key) { key.hidden = Number(key.dataset.speculator) > run.traders.length; });
    CobwebGraph.renderRivals(run, alone, priceText, gainText);
    table('rival-periods', ['Years', 'Speculator entering', 'Speculators trading', 'Price range ($)', 'RMS distance from equilibrium ($)', 'RMS with Speculator 1 alone ($)', 'Units sold', 'Realized gain ($)'], periods.map(function (row) {
      return [span(row), names(row.joining), names(row.trading), num(row.low) + ' to ' + num(row.high), num(row.rms), row.aloneRms === null ? 'Stopped before year ' + alone.stop.year : num(row.aloneRms), num(row.sold), num(row.gain)];
    }));
    table('rival-standings', ['Speculator', 'First year', 'Starting cash ($)', 'Buys below ($)', 'Sells above ($)', 'Units bought', 'Units sold', 'Last trade', 'Realized gain ($)', 'Unsold units', 'Unrealized gain ($)'], standings.map(function (s, i) {
      var t = run.traders[i];
      return [i + 1, t.enter, num(t.cash), num(t.buy), num(t.sell)].concat(s.entered ? [num(s.bought), num(s.sold), s.lastTrade ? 'Year ' + s.lastTrade : 'None', num(s.realized), num(s.unsold), num(s.unrealized)] : ['Never entered', '—', '—', '—', '—', '—']);
    }));
    var head = ['Year', 'Output (units)', 'Price ($)', 'Price, Speculator 1 alone ($)'], rows = [];
    run.traders.forEach(function (t, i) { head.push('Speculator ' + (i + 1) + ' trade (units)', 'Speculator ' + (i + 1) + ' gain to date ($)'); });
    for (var year = 0; year <= Math.max(end.year, end1.year); year++) {
      var row = run.history[year], other = alone.history[year];
      rows.push(run.traders.reduce(function (cells, t, i) {
        var account = row && year >= t.enter ? row.accounts[i] : null;
        return cells.concat(num(account && account.trade), num(account && account.gain));
      }, [year, num(row && row.production), num(row && row.price), num(other && other.price)]));
    }
    table('rival-years', head, rows);
  }
  function render(note) {
    var alone = R.simulate(params, []), one = R.standings(alone)[0], count = rivals.length + 1, full = rivals.length === R.MAX_RIVALS;
    $('rival-alone').textContent = 'Speculator 1 buys below ' + money(params.buy) + ' and sells above ' + money(params.sell) + '. Alone, it buys ' + num(one.bought) + ' units, sells ' +
      (one.sold ? num(one.sold) : 'none') + ', and realizes a gain of ' + money(one.realized) + (alone.stop ? ' before the market stops.' : ' by year ' + params.years + '.');
    $('rival-legend').textContent = full ? 'All four places are taken' : 'Speculator ' + (count + 1);
    $('rival-help').textContent = note || (full ? 'Remove the last rival to try different prices.' : 'The suggested prices are half as far from equilibrium as Speculator ' + count + '’s. Quote any prices you like.');
    $('rival-enter').max = params.years; $('rival-buy').max = $('rival-sell').max = params.A / params.B;
    $('rival-fields').hidden = $('rival-add').disabled = full;
    $('rival-add').textContent = full ? 'Add speculator' : 'Add speculator ' + (count + 1);
    $('rival-remove').disabled = !rivals.length;
    $('rival-remove').textContent = rivals.length ? 'Remove speculator ' + count : 'Remove last rival';
    $('rival-results').hidden = !rivals.length;
    if (rivals.length) results(R.simulate(params, rivals), alone);
  }
  function outcome() { return rivals.length ? ' ' + $('rival-headline').textContent + ' ' + $('rival-detail').textContent : ''; }
  // A complete example starts without rivals. Otherwise they stay when the applied settings change, unless one no longer fits.
  // Returns that explanation, if any, for the restart announcement.
  function update(applied, fresh) {
    if (!fresh && JSON.stringify(applied) === JSON.stringify(params)) return '';
    params = applied;
    var dropped = !fresh && rivals.some(function (rival) { return Object.keys(R.validate(rival, params)).length; });
    var note = dropped ? 'The rivals were removed because their prices or first years do not fit the new settings.' : '';
    if (fresh || dropped) rivals = [];
    fill(R.suggest(params, rivals)); render(note);
    return note && ' ' + note;
  }
  $('rival-form').addEventListener('submit', function (event) {
    event.preventDefault();
    var rival = {}; FIELDS.forEach(function (key) { rival[key] = $('rival-' + key).value; });
    var invalid = R.validate(rival, params); errors(invalid);
    if (Object.keys(invalid).length) { $('rival-' + Object.keys(invalid)[0]).focus(); announce('Speculator not added. Correct the marked fields.'); return; }
    FIELDS.forEach(function (key) { rival[key] = Number(rival[key]); });
    rivals = rivals.concat(rival); fill(R.suggest(params, rivals)); render();
    // A disabled control cannot keep keyboard focus, so hand it to the button that still works.
    if ($('rival-add').disabled) $('rival-remove').focus();
    announce('Speculator ' + (rivals.length + 1) + ' added.' + outcome());
  });
  $('rival-remove').addEventListener('click', function () {
    var removed = rivals[rivals.length - 1], number = rivals.length + 1;
    rivals = rivals.slice(0, -1); fill(removed); render('These are the prices of the speculator you removed. Change them or add it again.');
    if (this.disabled) $('rival-add').focus();
    announce('Speculator ' + number + ' removed. Its settings are back in the form.' + outcome());
  });
  window.CobwebRivalsView = { update: update };
})();
