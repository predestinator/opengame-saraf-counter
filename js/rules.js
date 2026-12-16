// Rules for Saraf Counter: customers, tests, haggling, days, upgrades, saves.
// No canvas or DOM in here, so node can run it for tests and balance checks.
(function (root) {
  'use strict';

  const DAYS = 7;
  const OPEN_MIN = 10 * 60;
  const CLOSE_MIN = 18 * 60;
  const START_CASH = 600000;
  const MELT_CUT = 0.02; // the refiner's cut when the day's gold is melted down
  const START_REP = 50;
  const SAVE_KEY = 'saraf-counter-save-v1';
  const DEV = '०१२३४५६७८९';

  // Game numbers, not market rates. Rupees per 10 g of 24K.
  const RATES = [72400, 73150, 72700, 73900, 74650, 74100, 75300];

  const PIECES = {
    chain:    { mr: 'साखळी',   en: 'chain',    w: [6, 18] },
    bangle:   { mr: 'बांगडी',  en: 'bangle',   w: [8, 24] },
    ring:     { mr: 'अंगठी',   en: 'ring',     w: [2, 7] },
    coin:     { mr: 'गिनी',    en: 'coin',     w: [4, 16] },
    earrings: { mr: 'कुडी',    en: 'earrings', w: [3, 9] },
    haar:     { mr: 'हार',     en: 'haar',     w: [15, 32] },
    mangalsutra: { mr: 'मंगळसूत्र', en: 'mangalsutra', w: [8, 20] }
  };

  const NAMES = [
    ['सुनीता ताई', 'f'], ['रमेश पाटील', 'm'], ['अनिल जोशी', 'm'], ['मीना देशमुख', 'f'],
    ['प्रकाश शिंदे', 'm'], ['वैशाली कुलकर्णी', 'f'], ['संजय गायकवाड', 'm'], ['अश्विनी पवार', 'f'],
    ['दत्तात्रय काळे', 'm'], ['मंगल आजी', 'f'], ['नितीन वाघ', 'm'], ['शोभा मोरे', 'f'],
    ['विकास जाधव', 'm'], ['अर्चना सावंत', 'f'], ['गणेश भोसले', 'm'], ['लता कदम', 'f'],
    ['सचिन चव्हाण', 'm'], ['रूपाली निकम', 'f'], ['भाऊराव सोनवणे', 'm'], ['किरण आहेर', 'm'],
    ['माधुरी ठाकरे', 'f'], ['योगेश बोरसे', 'm']
  ];

  const SHOPS = ['श्री गणेश ज्वेलर्स', 'लक्ष्मी सराफ', 'ओमकार अलंकार', 'महालक्ष्मी ज्वेलर्स', 'नवीन सराफ पेढी'];

  // What each test costs in shop minutes, and how it changes with upgrades.
  const TESTS = {
    scale:  { key: 'scale',  label: 'Weigh',        cost: 4 },
    stone:  { key: 'stone',  label: 'Touchstone',   cost: 7 },
    acid:   { key: 'acid',   label: 'Acid test',    cost: 12 },
    loupe:  { key: 'loupe',  label: 'Loupe',        cost: 5 },
    back:   { key: 'back',   label: 'Look at the back', cost: 3 },
    bill:   { key: 'bill',   label: 'Read bill',    cost: 4 }
  };

  const UPGRADES = [
    { id: 'scale',  name: 'Electronic scale',  price: 18000,
      text: 'Weight to 0.01 g, and weighing takes 2 minutes instead of 4.' },
    { id: 'loupe',  name: 'Jeweller\'s loupe', price: 12000,
      text: '10x glass. Finds stones, lac and a brass core, and touchstone readings get tighter.' },
    { id: 'board',  name: 'Rate board',        price: 9000,
      text: 'A board at the door with fair prices. Honest customers accept a little less.' },
    { id: 'apprentice', name: 'Apprentice',    price: 22000,
      text: 'Checks the bill for you and marks anything on it that does not add up.' }
  ];

  // Tricks that can show up, by the first day they appear.
  const TRICK_DAYS = {
    plated: 1,
    making: 3,
    wastage: 4,
    purity: 5,
    stones: 6,
    lac: 7,
    dupatta: 6,
    core: 7
  };

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const between = (r, lo, hi) => lo + r() * (hi - lo);
  const intBetween = (r, lo, hi) => Math.floor(between(r, lo, hi + 1));
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  const round = (x, d = 0) => { const m = 10 ** d; return Math.round(x * m) / m; };
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

  function devDigits(s) {
    return String(s).replace(/[0-9]/g, d => DEV[d]);
  }

  function inr(n) {
    const neg = n < 0;
    const s = String(Math.round(Math.abs(n)));
    let out;
    if (s.length <= 3) out = s;
    else {
      const last3 = s.slice(-3);
      let rest = s.slice(0, -3);
      const parts = [];
      while (rest.length > 2) { parts.unshift(rest.slice(-2)); rest = rest.slice(0, -2); }
      if (rest) parts.unshift(rest);
      out = parts.join(',') + ',' + last3;
    }
    return (neg ? '-' : '') + '₹' + out;
  }

  function clock(min) {
    const h = Math.floor(min / 60), m = Math.floor(min % 60);
    const hh = h > 12 ? h - 12 : h;
    return hh + ':' + String(m).padStart(2, '0') + (h >= 12 ? ' pm' : ' am');
  }

  function ratePerGram(rate10g, karat) {
    return rate10g / 10 * karat / 24;
  }

  // ---------- customers ----------

  function newGame(seed) {
    seed = seed == null ? Math.floor(Math.random() * 1e9) : seed;
    return {
      v: 1, seed,
      day: 1, cash: START_CASH, rep: START_REP,
      upgrades: [],
      phase: 'morning',
      margin: 8,
      history: [],      // one entry per finished day
      regulars: [],     // names of honest people who liked the deal and may come back
      misread: 0,
      totals: { bought: 0, paid: 0, profit: 0, served: 0, refused: 0, left: 0 },
      dayState: null,
      tutorialDone: false
    };
  }

  function customersForDay(day) {
    return [5, 6, 6, 7, 7, 8, 9][day - 1];
  }

  function trickChance(day) {
    return [0.1, 0.18, 0.3, 0.36, 0.4, 0.45, 0.5][day - 1];
  }

  function availableTricks(day) {
    return Object.keys(TRICK_DAYS).filter(t => TRICK_DAYS[t] <= day);
  }

  function makePiece(r, kind, karat) {
    const p = PIECES[kind];
    return { kind, gross: round(between(r, p.w[0], p.w[1]), 2), karat, stones: 0, filler: 0, core: 0 };
  }

  function goldWeight(piece) {
    return piece.gross - piece.stones - piece.filler - piece.core;
  }

  function trueValue(piece, rate) {
    if (piece.karat === 0) return goldWeight(piece) * rate / 10 * 0.02; // brass, scrap value
    return goldWeight(piece) * ratePerGram(rate, piece.karat);
  }

  function makeBill(r, piece, rate, opts = {}) {
    const karat = opts.karat || piece.karat;
    const weight = opts.weight != null ? opts.weight : piece.gross;
    const gold = weight * ratePerGram(rate * between(r, 0.9, 0.98), karat);
    const makingPct = opts.makingPct != null ? opts.makingPct : round(between(r, 8, 16), 1);
    const wastagePct = opts.wastagePct || 0;
    const making = gold * makingPct / 100;
    const wastage = gold * wastagePct / 100;
    const sub = gold + making + wastage;
    const gst = sub * 0.03;
    return {
      shop: pick(r, SHOPS),
      no: intBetween(r, 1000, 9999),
      karat, weight: round(weight, 2),
      gold: Math.round(gold), makingPct, making: Math.round(making),
      wastagePct, wastage: Math.round(wastage),
      gst: Math.round(gst), total: Math.round(sub + gst)
    };
  }

  function makeCustomer(r, day, rate, idx, regularName) {
    const [name, gender] = regularName
      ? (NAMES.find(n => n[0] === regularName) || pick(r, NAMES))
      : pick(r, NAMES);
    const kind = pick(r, Object.keys(PIECES));
    const karat = pick(r, day >= 5 ? [18, 20, 22, 22, 22] : [20, 22, 22, 22, 24]);
    const piece = makePiece(r, kind, karat);
    const c = {
      id: 'd' + day + 'c' + idx,
      name, gender, piece,
      trick: null, hasBill: false, bill: null,
      patience: intBetween(r, 34, 52),
      regular: !!regularName,
      mood: 'waiting',
      tests: {},
      offers: 0,
      line: ''
    };

    let trick = null;
    const tricks = availableTricks(day);
    if (!regularName && tricks.length && r() < trickChance(day)) {
      // Weight newer tricks a bit more so each day feels different.
      const weights = tricks.map(t => TRICK_DAYS[t] === day ? 3 : 1);
      let x = r() * weights.reduce((a, b) => a + b, 0);
      trick = tricks[tricks.length - 1];
      for (let i = 0; i < tricks.length; i++) { x -= weights[i]; if (x <= 0) { trick = tricks[i]; break; } }
    }
    // Bangles hold lac and have a core; chains and rings get stones more easily.
    if (trick === 'lac' && kind !== 'bangle') piece.kind = 'bangle';
    if (trick === 'core' && !['bangle', 'chain', 'haar'].includes(kind)) piece.kind = 'chain';
    if (trick === 'dupatta' && !['haar', 'mangalsutra', 'chain'].includes(kind)) piece.kind = 'mangalsutra';

    c.trick = trick;
    applyTrick(r, c, rate);

    const value = trueValue(c.piece, rate);
    const claimed = claimedValue(c, rate);
    if (trick && trick !== 'dupatta') {
      c.ask = Math.round(claimed * between(r, 0.93, 1.0) / 10) * 10;
      c.floor = Math.round(value * between(r, 0.55, 0.72));
      c.hasBill = c.hasBill || r() < 0.3;
    } else {
      c.ask = Math.round(value * between(r, 0.97, 1.04) / 10) * 10;
      c.floor = Math.round(value * between(r, 0.89, 0.93));
      c.hasBill = c.hasBill || r() < 0.45;
    }
    if (c.hasBill && !c.bill) c.bill = makeBill(r, c.piece, rate);
    c.line = greeting(r, c);
    return c;
  }

  function applyTrick(r, c, rate) {
    const p = c.piece;
    switch (c.trick) {
      case 'plated':
        p.karat = 0;
        c.hasBill = r() < 0.5;
        if (c.hasBill) c.bill = makeBill(r, p, rate, { karat: 22 });
        p.claimedKarat = 22;
        break;
      case 'making':
        c.hasBill = true;
        c.bill = makeBill(r, p, rate, { makingPct: round(between(r, 12, 18), 1) });
        c.wantsBillTotal = true;
        break;
      case 'wastage':
        c.hasBill = true;
        c.bill = makeBill(r, p, rate, { wastagePct: round(between(r, 6, 10), 1) });
        c.wantsBillTotal = true;
        break;
      case 'purity':
        c.hasBill = true;
        p.karat = pick(r, [18, 20]);
        c.bill = makeBill(r, p, rate, { karat: 22 });
        break;
      case 'stones': {
        p.stones = round(p.gross * between(r, 0.15, 0.3), 2);
        p.gross = round(p.gross + p.stones, 2);
        c.hasBill = r() < 0.6;
        if (c.hasBill) c.bill = makeBill(r, p, rate, { weight: p.gross });
        break;
      }
      case 'lac': {
        p.filler = round(p.gross * between(r, 0.18, 0.32), 2);
        p.gross = round(p.gross + p.filler, 2);
        break;
      }
      case 'core': {
        p.core = round(p.gross * between(r, 0.25, 0.4), 2);
        p.gross = round(p.gross + p.core, 2);
        break;
      }
      case 'dupatta':
        c.dupatta = true;
        c.patience = intBetween(r, 14, 20);
        break;
    }
  }

  // What the customer says the piece is worth, which the ask is built from.
  function claimedValue(c, rate) {
    const p = c.piece;
    if (c.wantsBillTotal && c.bill) return c.bill.total;
    if (c.trick === 'plated') return p.gross * ratePerGram(rate, 22);
    if (c.trick === 'purity' && c.bill) return p.gross * ratePerGram(rate, c.bill.karat);
    return p.gross * ratePerGram(rate, p.karat || 22);
  }

  function greeting(r, c) {
    if (c.regular) return pick(r, [
      'You gave me a fair price last time, so I came back.',
      'My sister sent me. She said you weigh properly.'
    ]);
    if (c.dupatta) return 'I need cash for the wedding dupatta by tonight. Please, don\'t test it too much.';
    if (c.trick === 'making') return 'Here is the bill. I paid making charges, so I want the bill amount back.';
    if (c.trick === 'wastage') return 'The bill has everything on it. Pay what the bill says.';
    if (c.trick === 'plated') return 'Pure 22 carat, bought last year. Just weigh it and pay.';
    if (c.trick === 'purity') return 'See the bill, 22 carat. No need to rub it on the stone.';
    const honest = [
      'Old gold from my mother. What will you give?',
      'I want to sell this and buy a new set for the wedding.',
      'Check it properly, I am not in a hurry.',
      'Tell me the weight first, then the price.',
      'My son\'s wedding is next month. I need the money for the hall.'
    ];
    return pick(r, honest);
  }

  // Tutorial customers for day 1 are fixed, so the first minute always teaches the same things.
  function tutorialCustomers(rate) {
    const r = rng(7);
    const mk = (id, name, gender, kind, gross, karat, hasBill, askMul, line) => {
      const piece = { kind, gross, karat, stones: 0, filler: 0, core: 0 };
      const c = { id, name, gender, piece, trick: null, hasBill, bill: null, patience: 60,
        regular: false, mood: 'waiting', tests: {}, offers: 0, line };
      if (hasBill) c.bill = makeBill(r, piece, rate);
      const v = trueValue(piece, rate);
      c.ask = Math.round(v * askMul / 10) * 10;
      c.floor = Math.round(v * 0.9);
      return c;
    };
    return [
      mk('t1', 'सुनीता ताई', 'f', 'bangle', 12.4, 22, false, 1.0,
        'My old bangle. Weigh it, check it, and tell me your price.'),
      mk('t2', 'रमेश पाटील', 'm', 'chain', 9.8, 22, true, 1.02,
        'I have the bill too. Read it if you like.'),
      mk('t3', 'अनिल जोशी', 'm', 'ring', 5.6, 0, true, 0, 'Pure gold ring. I am in a bit of a hurry.')
    ].map((c, i) => {
      if (i === 2) {
        c.trick = 'plated';
        c.piece.claimedKarat = 22;
        c.bill = makeBill(r, c.piece, rate, { karat: 22 });
        const claimed = c.piece.gross * ratePerGram(rate, 22);
        c.ask = Math.round(claimed * 0.95 / 10) * 10;
        c.floor = Math.round(trueValue(c.piece, rate) * 0.6);
        c.patience = 50;
      }
      return c;
    });
  }

  // ---------- day flow ----------

  function startDay(g) {
    const r = rng(g.seed * 31 + g.day * 977);
    const rate = RATES[g.day - 1];
    let queue;
    if (g.day === 1) {
      queue = tutorialCustomers(rate);
      const extra = customersForDay(1) - queue.length;
      for (let i = 0; i < extra; i++) queue.push(makeCustomer(r, 1, rate, i + 3));
    } else {
      const n = customersForDay(g.day) + (g.upgrades.includes('board') && g.rep >= 55 ? 1 : 0);
      queue = [];
      const regs = g.regulars.slice(0, 2);
      for (let i = 0; i < n; i++) {
        const reg = i > 0 && regs.length && r() < 0.5 ? regs.shift() : null;
        queue.push(makeCustomer(r, g.day, rate, i, reg));
      }
    }
    g.dayState = {
      rate, margin: g.margin, time: OPEN_MIN,
      queue, idx: -1, current: null,
      ledger: [], cashStart: g.cash, repStart: g.rep,
      tutorial: g.day === 1 && !g.tutorialDone
    };
    g.phase = 'counter';
    nextCustomer(g);
  }

  function nextCustomer(g) {
    const d = g.dayState;
    d.idx++;
    if (d.idx >= d.queue.length || d.time >= CLOSE_MIN) {
      closeDay(g);
      return null;
    }
    const c = d.queue[d.idx];
    c.arrived = d.time;
    c.spent = 0;
    c.tests = {};
    c.offers = 0;
    c.mood = 'waiting';
    d.current = c;
    return c;
  }

  function has(g, up) { return g.upgrades.includes(up); }

  function testCost(g, key) {
    if (key === 'scale' && has(g, 'scale')) return 2;
    return TESTS[key].cost;
  }

  function canTest(g, key) {
    const c = g.dayState && g.dayState.current;
    if (!c || g.phase !== 'counter') return false;
    if (key === 'bill' && !c.hasBill) return false;
    if (key === 'loupe' && !has(g, 'loupe')) return false;
    if (key === 'back' && has(g, 'loupe')) return false;
    return !c.tests[key];
  }

  // Runs a test and returns what the player sees. Readings carry error from the tool.
  function runTest(g, key) {
    if (!canTest(g, key)) return null;
    const d = g.dayState, c = d.current, p = c.piece;
    const r = rng(hash(c.id + key + g.seed));
    const res = { key };
    const noise = (spread) => (r() * 2 - 1) * spread;

    if (key === 'scale') {
      const precise = has(g, 'scale');
      res.reading = round(p.gross + noise(precise ? 0.01 : 0.15), precise ? 2 : 1);
      res.precise = precise;
    } else if (key === 'stone') {
      const spread = has(g, 'loupe') ? 0.35 : 0.9;
      if (p.karat === 0) {
        res.karat = null;
        res.plated = true;
      } else {
        res.karat = round(clamp(p.karat + noise(spread), 14, 24), 1);
      }
    } else if (key === 'acid') {
      if (p.karat === 0) { res.karat = null; res.plated = true; }
      else res.karat = round(clamp(p.karat + noise(0.3), 14, 24), 1);
    } else if (key === 'loupe') {
      res.stones = p.stones;
      res.filler = p.filler;
      res.core = p.core;
      res.plated = p.karat === 0;
    } else if (key === 'back') {
      // A naked eye sees stones set in the back. Lac and a brass core need the loupe.
      res.stones = p.stones;
    } else if (key === 'bill') {
      res.bill = c.bill;
      if (has(g, 'apprentice')) res.flags = billFlags(c);
    }
    const cost = testCost(g, key);
    res.cost = cost;
    c.tests[key] = res;
    spend(g, cost);
    return res;
  }

  function billFlags(c) {
    const flags = [];
    const b = c.bill;
    if (!b) return flags;
    if (b.making > 0 && c.ask > b.gold * 1.03)
      flags.push('They are asking about ' + inr(c.ask) + ', close to the bill total. The gold on this bill is only ' + inr(b.gold) + '.');
    else if (b.making > 0) flags.push('Making charges of ' + inr(b.making) + ' are on the bill. Old gold does not get those back.');
    if (b.wastage > 0) flags.push('There is a wastage line of ' + b.wastagePct + '%. That is for making new jewellery, not buying old.');
    if (b.karat !== c.piece.karat) flags.push('The karat stamp on the bill does not match the shop\'s usual stamp.');
    if (b.weight > c.piece.gross - c.piece.stones - c.piece.filler - c.piece.core + 0.05)
      flags.push('The bill weight counts more than the gold in the piece.');
    return flags;
  }

  function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  function spend(g, minutes) {
    const d = g.dayState, c = d.current;
    d.time += minutes;
    if (c) c.spent += minutes;
  }

  function patienceLeft(c) {
    return c.patience - c.spent;
  }

  // The player's best guess at gold value from the tests done so far.
  function estimate(g, c) {
    const d = g.dayState;
    const scale = c.tests.scale;
    if (!scale) return null;
    let weight = scale.reading;
    let notes = [];
    const loupe = c.tests.loupe;
    if (loupe) {
      weight -= (loupe.stones || 0) + (loupe.filler || 0) + (loupe.core || 0);
    } else if (c.tests.back) {
      weight -= c.tests.back.stones || 0;
    }
    let karat = null, sure = false, plated = false;
    if (c.tests.acid) { karat = c.tests.acid.karat; sure = true; plated = !!c.tests.acid.plated; }
    else if (c.tests.stone) { karat = c.tests.stone.karat; plated = !!c.tests.stone.plated; }
    if (loupe && loupe.plated) plated = true;
    if (plated) return { value: Math.round(weight * d.rate / 10 * 0.02), karat: 0, plated: true, weight, sure: true, notes };
    let assumed = false;
    if (karat == null) {
      if (c.tests.bill && c.bill) { karat = c.bill.karat; notes.push('karat from the bill'); }
      else { karat = 22; notes.push('assuming 22K'); }
      assumed = true;
    }
    const value = weight * ratePerGram(d.rate, karat);
    return { value: Math.round(value), karat, assumed, weight, sure, notes };
  }

  function suggestedOffer(g, c) {
    const est = estimate(g, c);
    const base = est ? est.value : c.ask;
    return Math.round(base * (1 - g.dayState.margin / 100) / 10) * 10;
  }

  // action: 'accept' pays the ask, 'offer' pays amount, 'refuse' sends them away.
  function decide(g, action, amount) {
    const d = g.dayState, c = d.current;
    if (!c || g.phase !== 'counter') return null;
    const value = trueValue(c.piece, d.rate);
    const out = { action };

    if (action === 'refuse') {
      spend(g, 1);
      finish(g, c, 'refused', 0, value);
      out.result = 'refused';
      return out;
    }

    const price = action === 'accept' ? c.ask : Math.round(amount);
    if (price > g.cash) {
      out.result = 'nocash';
      return out;
    }
    spend(g, 2);

    let floor = c.floor;
    const shown = c.tests.scale && (c.tests.stone || c.tests.acid);
    if (shown && (!c.trick || c.trick === 'dupatta')) floor *= 0.965;
    if (has(g, 'board') && !c.trick) floor *= 0.97;
    if (c.dupatta) floor *= 0.96;

    if (price >= floor) {
      g.cash -= price;
      finish(g, c, 'bought', price, value);
      out.result = 'bought';
      out.price = price;
      return out;
    }

    c.offers++;
    const insult = price < floor * 0.8;
    if (c.offers >= 2 || insult || patienceLeft(c) <= 0) {
      finish(g, c, 'walked', 0, value);
      out.result = 'walked';
      return out;
    }
    c.mood = 'annoyed';
    out.result = 'countered';
    out.reply = c.trick
      ? 'That is too low. I can go a little down, not that much.'
      : pick(rng(hash(c.id + 'reply')), [
        'I know what gold costs today. Come up a bit.',
        'At that price I will try the next shop.',
        'Add some more and it is yours.'
      ]);
    return out;
  }

  function finish(g, c, outcome, price, value) {
    const d = g.dayState;
    const honest = !c.trick;
    let rep = 0;
    let misread = false;

    if (outcome === 'bought') {
      const ratio = price / Math.max(value, 1);
      if (honest) {
        if (ratio >= 0.96) rep = 3;
        else if (ratio >= 0.92) rep = 2;
        else if (ratio >= 0.88) rep = 0;
        else rep = -3;
        if (ratio >= 0.93 && !g.regulars.includes(c.name)) g.regulars.push(c.name);
      } else if (c.trick === 'dupatta') {
        rep = ratio >= 0.9 ? 2 : -4;
      } else {
        // Overpaying a trickster is a money mistake; paying near true value means you caught it.
        rep = ratio > 1.08 ? -1 : 2;
        if (ratio > 1.08 && c.hasBill) misread = true;
        if (ratio > 1.08 && !c.hasBill) misread = false;
      }
      g.totals.bought++;
      g.totals.paid += price;
    } else if (outcome === 'refused' || outcome === 'walked') {
      if (honest || c.trick === 'dupatta') {
        rep = outcome === 'refused' ? -3 : -2;
        if (c.regular) rep -= 1;
      } else {
        rep = 1;
      }
      if (outcome === 'refused') g.totals.refused++; else g.totals.left++;
    } else if (outcome === 'impatient') {
      rep = -2;
      g.totals.left++;
    }

    if (misread) g.misread++;
    g.rep = clamp(g.rep + rep, 0, 100);
    g.totals.served++;

    const entry = {
      id: c.id, name: c.name, piece: c.piece.kind, trick: c.trick,
      outcome, price, value: Math.round(value),
      profit: outcome === 'bought' ? Math.round(value * (1 - MELT_CUT) - price) : 0,
      rep, misread, tests: Object.keys(c.tests),
      billTrick: !!(c.hasBill && c.trick && c.trick !== 'dupatta')
    };
    if (outcome === 'bought') g.totals.profit += entry.profit;
    d.ledger.push(entry);
    c.outcome = outcome;
    d.lastEntry = entry;
    g.phase = 'reaction';
  }

  // Called after the reaction is shown. Checks patience and closing time first.
  function advance(g) {
    if (g.phase !== 'reaction') return;
    g.phase = 'counter';
    const d = g.dayState;
    if (d.time >= CLOSE_MIN) { closeDay(g); return; }
    nextCustomer(g);
  }

  // A customer who runs out of patience while being tested leaves.
  function checkPatience(g) {
    const d = g.dayState, c = d && d.current;
    if (!c || g.phase !== 'counter') return false;
    if (patienceLeft(c) > 0) return false;
    finish(g, c, 'impatient', 0, trueValue(c.piece, d.rate));
    return true;
  }

  function closeDay(g) {
    const d = g.dayState;
    const unserved = d.queue.length - d.ledger.length;
    d.unserved = Math.max(0, unserved);
    // Anyone still outside at 6 pm goes to another shop.
    if (d.unserved > 0) g.rep = clamp(g.rep - d.unserved, 0, 100);
    if (d.tutorial) g.tutorialDone = true;
    // Bought pieces go to the melter overnight, so the till gets their gold value back.
    const melted = d.ledger.filter(e => e.outcome === 'bought').reduce((a, e) => a + e.value, 0);
    d.melted = Math.round(melted * (1 - MELT_CUT));
    g.cash += d.melted;
    g.phase = g.day >= DAYS ? 'season' : 'evening';
    g.history.push(daySummary(g));
  }

  function buyUpgrade(g, id) {
    const up = UPGRADES.find(u => u.id === id);
    if (!up || has(g, id) || g.cash < up.price || g.phase !== 'evening') return false;
    if (g.dayState.boughtUpgrade) return false;
    g.cash -= up.price;
    g.upgrades.push(id);
    g.dayState.boughtUpgrade = id;
    return true;
  }

  function endEvening(g) {
    if (g.phase !== 'evening') return;
    g.regulars = g.regulars.slice(-4);
    g.day++;
    g.phase = 'morning';
    g.dayState = null;
  }

  function upgradeSpend(d) {
    const up = UPGRADES.find(u => u.id === d.boughtUpgrade);
    return up ? up.price : 0;
  }

  function daySummary(g) {
    const d = g.dayState;
    const bought = d.ledger.filter(e => e.outcome === 'bought');
    return {
      day: g.day,
      profit: g.cash - d.cashStart + upgradeSpend(d),
      bought: bought.length,
      wrong: d.ledger.filter(isWrongCall).length,
      rep: g.rep, cash: g.cash,
      upgrade: d.boughtUpgrade || null
    };
  }

  function isWrongCall(e) {
    if (e.outcome === 'bought') {
      if (e.trick && e.trick !== 'dupatta') return e.price > e.value * 1.08;
      return e.price > e.value * 1.03;
    }
    return !e.trick && (e.outcome === 'refused' || e.outcome === 'walked' || e.outcome === 'impatient');
  }

  function seasonResult(g) {
    const profit = g.cash - START_CASH;
    const wrong = g.history.reduce((a, h) => a + h.wrong, 0);
    const score = profit + (g.rep - START_REP) * 400 - g.misread * 800;
    let title;
    if (g.rep < 25 || g.cash < START_CASH * 0.6) title = 'The shutter stays half down';
    else if (score >= 60000 && g.rep >= 70) title = 'The counter people trust';
    else if (score >= 35000) title = 'A good wedding season';
    else if (score >= 15000) title = 'Kept the shop standing';
    else title = 'A thin season';
    return { cash: g.cash, profit, rep: g.rep, wrong, misread: g.misread, score: Math.round(score), title,
      bought: g.totals.bought };
  }

  // ---------- saving ----------

  function save(g, storage) {
    storage = storage || root.localStorage;
    try { storage.setItem(SAVE_KEY, JSON.stringify(g)); return true; } catch (e) { return false; }
  }

  function load(storage) {
    storage = storage || root.localStorage;
    try {
      const raw = storage.getItem(SAVE_KEY);
      if (!raw) return null;
      const g = JSON.parse(raw);
      if (!g || g.v !== 1 || typeof g.day !== 'number') return null;
      return g;
    } catch (e) { return null; }
  }

  function clearSave(storage) {
    storage = storage || root.localStorage;
    try { storage.removeItem(SAVE_KEY); } catch (e) { /* private mode */ }
  }

  const api = {
    DAYS, OPEN_MIN, CLOSE_MIN, START_CASH, START_REP, SAVE_KEY, RATES, PIECES, TESTS, UPGRADES,
    TRICK_DAYS, MELT_CUT,
    rng, devDigits, inr, clock, ratePerGram,
    newGame, startDay, nextCustomer, runTest, canTest, testCost, decide, advance, checkPatience,
    closeDay, buyUpgrade, endEvening, seasonResult, estimate, suggestedOffer, patienceLeft,
    trueValue, goldWeight, isWrongCall, billFlags, customersForDay,
    save, load, clearSave
  };
  root.Saraf = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
