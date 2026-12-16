const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../js/rules.js');

function memoryStorage() {
  const m = new Map();
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: k => m.delete(k)
  };
}

function playSeason(seed, plan) {
  const g = S.newGame(seed);
  let guard = 0;
  while (g.phase !== 'season' && guard++ < 2000) {
    if (g.phase === 'morning') { g.margin = plan.margin || 8; S.startDay(g); }
    while (g.phase === 'counter') {
      plan.serve(g, g.dayState.current);
      if (g.phase === 'counter') S.decide(g, 'refuse');
      S.advance(g);
    }
    if (g.phase === 'evening') {
      if (plan.upgrade) plan.upgrade(g);
      S.endEvening(g);
    }
  }
  return g;
}

const careful = (g, c) => {
  for (const k of ['scale', 'stone', 'bill', g.upgrades.includes('loupe') ? 'loupe' : 'back']) {
    if (S.canTest(g, k)) { S.runTest(g, k); if (S.checkPatience(g)) return; }
  }
  const est = S.estimate(g, c);
  if (est && est.plated) return S.decide(g, 'refuse');
  let r = S.decide(g, 'offer', S.suggestedOffer(g, c));
  if (r && r.result === 'countered') S.decide(g, 'accept');
};

test('a new season starts on the morning of day 1 with the starting till', () => {
  const g = S.newGame(1);
  assert.equal(g.day, 1);
  assert.equal(g.cash, S.START_CASH);
  assert.equal(g.rep, S.START_REP);
});

test('the same seed gives the same customers', () => {
  const a = S.newGame(42), b = S.newGame(42);
  a.day = b.day = 5;
  S.startDay(a); S.startDay(b);
  assert.deepEqual(a.dayState.queue.map(c => [c.name, c.trick, c.ask]), b.dayState.queue.map(c => [c.name, c.trick, c.ask]));
});

test('day 1 opens with the three tutorial customers', () => {
  const g = S.newGame(3);
  S.startDay(g);
  const ids = g.dayState.queue.slice(0, 3).map(c => c.id);
  assert.deepEqual(ids, ['t1', 't2', 't3']);
  assert.equal(g.dayState.queue[2].trick, 'plated');
  assert.equal(g.dayState.tutorial, true);
});

test('each test moves the clock by its cost and cannot be repeated', () => {
  const g = S.newGame(3);
  S.startDay(g);
  const before = g.dayState.time;
  S.runTest(g, 'scale');
  assert.equal(g.dayState.time, before + S.TESTS.scale.cost);
  assert.equal(S.runTest(g, 'scale'), null);
  assert.equal(S.canTest(g, 'bill'), false, 'first customer has no bill');
  assert.equal(S.canTest(g, 'loupe'), false, 'no loupe owned yet');
});

test('the touchstone shows brass on the plated tutorial ring', () => {
  const g = S.newGame(3);
  S.startDay(g);
  S.decide(g, 'refuse'); S.advance(g);
  S.decide(g, 'refuse'); S.advance(g);
  const ring = g.dayState.current;
  assert.equal(ring.id, 't3');
  const res = S.runTest(g, 'stone');
  assert.equal(res.plated, true);
  assert.equal(S.estimate(g, ring), null, 'no estimate before weighing');
  S.runTest(g, 'scale');
  assert.equal(S.estimate(g, ring).plated, true);
});

test('paying the ask buys the piece and takes the cash now', () => {
  const g = S.newGame(3);
  S.startDay(g);
  const c = g.dayState.current;
  const res = S.decide(g, 'accept');
  assert.equal(res.result, 'bought');
  assert.equal(g.cash, S.START_CASH - c.ask);
  assert.equal(g.phase, 'reaction');
});

test('an offer far under the floor sends an honest customer away at once', () => {
  const g = S.newGame(3);
  S.startDay(g);
  const res = S.decide(g, 'offer', 1000);
  assert.equal(res.result, 'walked');
  assert.equal(g.cash, S.START_CASH);
});

test('a customer who runs out of patience leaves', () => {
  const g = S.newGame(3);
  S.startDay(g);
  const c = g.dayState.current;
  c.patience = 5;
  S.runTest(g, 'stone');
  assert.equal(S.checkPatience(g), true);
  assert.equal(c.outcome, 'impatient');
});

test('closing a day melts the bought gold back into the till, less the refiner cut', () => {
  const g = S.newGame(3);
  S.startDay(g);
  const c = g.dayState.current;
  S.decide(g, 'accept');
  const value = S.trueValue(c.piece, g.dayState.rate);
  S.advance(g);
  while (g.phase === 'counter' || g.phase === 'reaction') {
    if (g.phase === 'counter') S.decide(g, 'refuse');
    S.advance(g);
  }
  assert.equal(g.phase, 'evening');
  assert.equal(g.cash, S.START_CASH - c.ask + Math.round(value * (1 - S.MELT_CUT)));
  assert.equal(g.history.length, 1);
});

test('only one upgrade can be bought each evening', () => {
  const g = S.newGame(3);
  S.startDay(g);
  S.closeDay(g);
  assert.equal(S.buyUpgrade(g, 'loupe'), true);
  assert.equal(S.buyUpgrade(g, 'board'), false);
  assert.deepEqual(g.upgrades, ['loupe']);
  assert.equal(g.cash, S.START_CASH - 12000);
});

test('seven days end in a season result', () => {
  const g = playSeason(9, { serve: careful });
  assert.equal(g.phase, 'season');
  assert.equal(g.history.length, 7);
  const r = S.seasonResult(g);
  assert.equal(r.profit, g.cash - S.START_CASH);
  assert.ok(r.title.length > 0);
});

test('testing and pricing carefully beats paying every asking price', () => {
  let good = 0, naive = 0;
  for (let seed = 1; seed <= 20; seed++) {
    good += S.seasonResult(playSeason(seed, { serve: careful })).score;
    naive += S.seasonResult(playSeason(seed, { serve: g => S.decide(g, 'accept') })).score;
  }
  assert.ok(good > naive + 200000, 'careful ' + good + ' vs naive ' + naive);
});

test('tricks arrive over the week, starting with plated brass', () => {
  assert.equal(S.TRICK_DAYS.plated, 1);
  assert.ok(S.TRICK_DAYS.making < S.TRICK_DAYS.lac);
  const seen = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const g = playSeason(seed, { serve: careful });
    for (const h of g.dayState.ledger) seen.add(h.trick);
    for (const c of g.dayState.queue) if (c.trick) seen.add(c.trick);
  }
  assert.ok(seen.has('core') || seen.has('lac'), 'late tricks show up by day 7');
});

test('a saved game loads back the same, and a broken save is ignored', () => {
  const store = memoryStorage();
  const g = S.newGame(5);
  S.startDay(g);
  S.runTest(g, 'scale');
  assert.equal(S.save(g, store), true);
  assert.deepEqual(S.load(store), JSON.parse(JSON.stringify(g)));
  store.setItem(S.SAVE_KEY, '{not json');
  assert.equal(S.load(store), null);
  S.clearSave(store);
  assert.equal(S.load(store), null);
});

test('rupees use Indian grouping and Marathi digits convert', () => {
  assert.equal(S.inr(600000), '₹6,00,000');
  assert.equal(S.inr(72400), '₹72,400');
  assert.equal(S.inr(-1500), '-₹1,500');
  assert.equal(S.devDigits('72,400'), '७२,४००');
});
