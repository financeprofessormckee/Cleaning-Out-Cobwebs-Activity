/* Local SVG views; all numeric results also appear in tables and text. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var COLORS = { supply: '#1a5a9e', demand: '#9a4a00', baseline: '#5c0025', speculation: '#1d6b35', consumer: '#595959', axis: '#595959' };
  function el(tag, attrs, content) {
    var node = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (key) { node.setAttribute(key, attrs[key]); });
    if (content !== undefined) node.textContent = content;
    return node;
  }
  function number(n) { return n.toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  function tick(n) { return n >= 1000000 ? number(n / 1000000) + 'm' : n >= 10000 ? number(n / 1000) + 'k' : number(n); }
  function top(n) { return Math.max(1, Math.ceil(n * 1.05 / 10) * 10); }
  function frame(id, xmax, ymax, xlabel, ylabel, summary) {
    var svg = document.getElementById(id), title = svg.querySelector('title'), desc = svg.querySelector('desc');
    desc.textContent = summary;
    svg.replaceChildren(title, desc);
    var plot = el('g'); svg.appendChild(plot);
    var left = 62, right = 502, upper = 30, bottom = 298;
    var x = function (v) { return left + v / xmax * (right - left); };
    var y = function (v) { return bottom - v / ymax * (bottom - upper); };
    for (var i = 0; i <= 4; i++) {
      var xv = xmax * i / 4, yv = ymax * i / 4;
      plot.appendChild(el('line', { x1: left, x2: right, y1: y(yv), y2: y(yv), stroke: '#ddd' }));
      plot.appendChild(el('text', { x: x(xv), y: bottom + 21, 'text-anchor': 'middle' }, number(xv)));
      plot.appendChild(el('text', { x: left - 9, y: y(yv) + 4, 'text-anchor': 'end' }, tick(yv)));
    }
    plot.appendChild(el('path', { d: 'M' + left + ',' + upper + 'V' + bottom + 'H' + right, fill: 'none', stroke: COLORS.axis }));
    plot.appendChild(el('text', { x: (left + right) / 2, y: 344, 'text-anchor': 'middle' }, xlabel));
    plot.appendChild(el('text', { x: left, y: 17 }, ylabel));
    return { svg: svg, plot: plot, x: x, y: y };
  }
  function line(f, points, color, dash, name, width) {
    f.plot.appendChild(el('polyline', { points: points.map(function (p) { return f.x(p[0]) + ',' + f.y(p[1]); }).join(' '),
      fill: 'none', stroke: color, 'stroke-width': width || 2.5, 'stroke-dasharray': dash || '', 'data-series': name }));
  }
  function dot(f, q, p, color, hollow) { f.plot.appendChild(el('circle', { cx: f.x(q), cy: f.y(p), r: 4, fill: hollow ? '#fff' : color, stroke: color, 'stroke-width': 2 })); }
  function latest(run) { return run.history[run.history.length - 1]; }
  function runSummary(run) {
    var row = latest(run), text = run.speculation ? 'With speculation. ' : 'Without speculation. ';
    if (!row.year) text += 'Starting prior price $' + number(row.price) + '; no valid production year has run.';
    else text += 'Year ' + row.year + ': price $' + number(row.price) + ', output ' + number(row.production) + ', consumer purchases ' + number(row.consumption) + ' units.';
    if (run.speculation) text += ' Cash $' + number(row.cash) + ', inventory ' + number(row.inventory) + ' units; inventory valuation $' + number(row.valuation) + '; wealth $' + number(row.wealth) + '.';
    if (run.stop) text += ' Stopped before year ' + run.stop.year + ': ' + run.stop.reason.toLowerCase() + ' (attempted output ' + number(run.stop.production) + ' units; pre-trade price $' + number(run.stop.preTradePrice) + '). Invalid results are not plotted.';
    return text;
  }
  function cobweb(id, run, p, eq, xmax, ymax) {
    var summary = runSummary(run), f = frame(id, xmax, ymax, 'Quantity (units)', 'Price ($)', summary);
    line(f, [[0, p.A / p.B], [p.A, 0]], COLORS.demand, '8 5', 'demand');
    var supplyP = Math.min(ymax, (xmax - p.C) / p.D);
    line(f, [[p.C, 0], [p.C + p.D * supplyP, supplyP]], COLORS.supply, '', 'supply');
    dot(f, eq.quantity, eq.price, COLORS.axis, true);
    f.plot.appendChild(el('text', { x: 502, y: 17, 'text-anchor': 'end' }, '○ = equilibrium'));
    if (run.speculation) {
      [[p.buy, 'Buy below'], [p.sell, 'Sell above']].forEach(function (threshold) {
        line(f, [[0, threshold[0]], [xmax, threshold[0]]], '#66796b', '2 8', 'policy-threshold', 1);
        f.plot.appendChild(el('text', { x: 498, y: f.y(threshold[0]) - 5, 'text-anchor': 'end', 'class': 'chart-label' }, threshold[1] + ' $' + number(threshold[0])));
      });
    }
    var path = [[0, p.initialPrice]], lastQ = 0;
    var traded = run.history.filter(function (r) { return Math.abs(r.trade) > CobwebModel.EPS; });
    var lastTrade = traded[traded.length - 1];
    run.history.slice(1).forEach(function (row) {
      path.push([lastQ, row.previousPrice], [row.production, row.previousPrice], [row.production, row.price]);
      lastQ = row.production;
    });
    var color = run.speculation ? COLORS.speculation : COLORS.baseline;
    if (run.history.length > 1) line(f, path, color, run.speculation ? '7 4' : '', 'cobweb', 2);
    traded.forEach(function (row) {
      line(f, [[row.production, row.price], [row.consumption, row.price]], COLORS.consumer, '2 4', 'inventory-trade', 3);
      dot(f, row.consumption, row.price, COLORS.consumer, true);
      if (row === lastTrade) {
        f.plot.appendChild(el('text', { x: Math.max(108, Math.min(435, f.x((row.production + row.consumption) / 2))), y: f.y(row.price) - 8, 'text-anchor': 'middle', 'class': 'chart-label' }, (row.trade > 0 ? 'Buy ' : 'Sell ') + number(Math.abs(row.trade))));
      }
    });
    var row = latest(run);
    if (row.year) dot(f, row.production, row.price, color, false);
    document.getElementById(id === 'baseline-plot' ? 'baseline-summary' : 'speculation-summary').textContent = summary;
  }
  function render(state, axisState) {
    var p = state.params, eq = CobwebModel.equilibrium(p), both = state.baseline.history.concat(state.speculation.history);
    axisState = axisState || state;
    both = axisState.baseline.history.concat(axisState.speculation.history);
    var qmax = top(Math.max.apply(null, [p.A, eq.quantity].concat(both.map(function (r) { return Math.max(r.production || 0, r.consumption || 0); }))));
    var pmax = top(Math.max.apply(null, [p.A / p.B, p.initialPrice, eq.price].concat(both.map(function (r) { return r.price; }))));
    cobweb('baseline-plot', state.baseline, p, eq, qmax, pmax);
    cobweb('speculation-plot', state.speculation, p, eq, qmax, pmax);
    var timeMax = Math.max(8, Math.ceil(axisState.year / 4) * 4), b = latest(state.baseline), s = latest(state.speculation);
    var priceSummary = 'Latest baseline price: $' + number(b.price) + ' at year ' + b.year + '; latest speculative price: $' + number(s.price) + ' at year ' + s.year + '. Equilibrium: $' + number(eq.price) + '. Stopped runs end at their last valid year.';
    var f = frame('price-plot', timeMax, top(Math.max.apply(null, [eq.price].concat(both.map(function (r) { return r.price; })))), 'Year', 'Price ($)', priceSummary);
    line(f, [[0, eq.price], [timeMax, eq.price]], COLORS.axis, '3 4', 'equilibrium', 1.5);
    [state.baseline, state.speculation].forEach(function (run) {
      var color = run.speculation ? COLORS.speculation : COLORS.baseline;
      line(f, run.history.map(function (r) { return [r.year, r.price]; }), color, run.speculation ? '8 4' : '', run.speculation ? 'speculation' : 'baseline');
      var r = latest(run); dot(f, r.year, r.price, color, false);
    });
    document.getElementById('price-summary').textContent = priceSummary;
    var quantitySummary = state.year === 0 ? 'No production years yet. Equilibrium quantity: ' + number(eq.quantity) + ' units.' : 'Latest baseline output: ' + (b.production === null ? 'not available' : number(b.production)) + ' at year ' + b.year + '; speculative output: ' + (s.production === null ? 'not available' : number(s.production)) + ' and consumer purchases: ' + (s.consumption === null ? 'not available' : number(s.consumption)) + ' at year ' + s.year + '. Quantities are absent in year zero.';
    var fq = frame('quantity-plot', timeMax, top(Math.max.apply(null, [eq.quantity].concat(both.map(function (r) { return Math.max(r.production || 0, r.consumption || 0); })))), 'Year', 'Quantity (units)', quantitySummary);
    line(fq, [[0, eq.quantity], [timeMax, eq.quantity]], COLORS.axis, '3 4', 'equilibrium', 1.5);
    [[state.baseline, 'production', COLORS.baseline, '', 'baseline'], [state.speculation, 'production', COLORS.speculation, '8 4', 'speculation'], [state.speculation, 'consumption', COLORS.consumer, '2 4', 'consumer']].forEach(function (series) {
      var rows = series[0].history.slice(1);
      if (!rows.length) return;
      line(fq, rows.map(function (r) { return [r.year, r[series[1]]]; }), series[2], series[3], series[4]);
      var r = rows[rows.length - 1]; dot(fq, r.year, r[series[1]], series[2], series[1] === 'consumption');
    });
    document.getElementById('quantity-summary').textContent = quantitySummary;
    var wealthSummary = 'Year ' + s.year + ': cash $' + number(s.cash) + '; inventory valuation $' + number(s.valuation) + '; wealth $' + number(s.wealth) + '. Wealth is not guaranteed liquidation proceeds.';
    if (state.speculation.stop) wealthSummary += ' Stopped before year ' + state.speculation.stop.year + '; no later observations.';
    var wf = frame('wealth-plot', timeMax, top(Math.max.apply(null, axisState.speculation.history.map(function (row) { return Math.max(row.cash, row.wealth); }))), 'Year', 'Value ($)', wealthSummary);
    [['wealth', COLORS.speculation, ''], ['cash', COLORS.baseline, '8 4']].forEach(function (series) {
      line(wf, state.speculation.history.map(function (row) { return [row.year, row[series[0]]]; }), series[1], series[2], series[0]);
      dot(wf, s.year, s[series[0]], series[1], series[0] === 'cash');
    });
    document.getElementById('wealth-summary').textContent = wealthSummary;
  }
  // Speculator 1 keeps the speculation color. Dash patterns and end numbers also tell the lines apart.
  var SPECULATORS = [[COLORS.speculation, ''], [COLORS.supply, '8 4'], [COLORS.demand, '2 4'], [COLORS.baseline, '12 4 2 4']];
  function renderRivals(run, alone, priceSummary, gainSummary) {
    var eq = CobwebModel.equilibrium(run.params).price, end = latest(run), timeMax = Math.max(8, Math.ceil(run.params.years / 4) * 4);
    function plot(id, values, label, summary) {
      var high = top(Math.max.apply(null, values)), f = frame(id, timeMax, high, 'Year', label, summary);
      run.traders.forEach(function (t, i) { if (i && t.enter <= end.year) line(f, [[t.enter, 0], [t.enter, high]], COLORS.axis, '2 3', 'entry', 1); });
      return f;
    }
    function label(f, x, y, text, anchor) { f.plot.appendChild(el('text', { x: x, y: y, 'text-anchor': anchor, 'class': 'chart-label' }, text)); }
    var f = plot('rival-price-plot', run.history.concat(alone.history).map(function (r) { return r.price; }).concat(eq), 'Price ($)', priceSummary);
    line(f, [[0, eq], [timeMax, eq]], COLORS.axis, '3 4', 'equilibrium', 1.5);
    [[alone, COLORS.speculation, '8 4', 'alone', 1.5], [run, '#2a2a2a', '', 'rivals', 2.5]].forEach(function (series) {
      var r = latest(series[0]);
      line(f, series[0].history.map(function (row) { return [row.year, row.price]; }), series[1], series[2], series[3], series[4]);
      dot(f, r.year, r.price, series[1], false);
    });
    var gains = plot('rival-gain-plot', end.accounts.map(function (a) { return a.gain; }), 'Realized gain ($)', gainSummary);
    run.traders.forEach(function (t, i) {
      if (t.enter > end.year) return;
      var late = t.enter > timeMax * 0.85;
      if (i) label(f, f.x(t.enter) + (late ? -5 : 5), f.y(0) - 14 * i, (i + 1) + ' enters', late ? 'end' : 'start');
      line(gains, run.history.slice(t.enter - 1).map(function (row) { return [row.year, row.accounts[i].gain]; }), SPECULATORS[i][0], SPECULATORS[i][1], 'speculator-' + (i + 1));
      // Stagger the numbers so they stay apart when gains are equal.
      var year = Math.max(t.enter, end.year - (run.traders.length - 1 - i) * Math.ceil(timeMax / 20));
      label(gains, gains.x(year), gains.y(run.history[year].accounts[i].gain) - 6, i + 1, 'middle');
    });
  }
  window.CobwebGraph = { render: render, runSummary: runSummary, renderRivals: renderRivals };
})();
